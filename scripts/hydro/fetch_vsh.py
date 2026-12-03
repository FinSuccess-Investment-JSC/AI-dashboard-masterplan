#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""VSH (CTCP Thuy dien Vinh Son - Song Hinh) - thu thap + chuan hoa san luong.

Nguon: https://vshpc.evn.com.vn/vi-VN  (ASP.NET, render phia may chu, khong co API)

Cac lop du lieu:
  1. SNAPSHOT trang chu "Tinh hinh san xuat nam <Y>": san luong ngay / thang / quy / nam (kWh,
     luy ke) cua 3 nha may. Trang KHONG co tham so lich su (da thu ?date=, ?month=... deu bi bo qua)
     => moi lan chay luu 1 snapshot theo NGAY DU LIEU vao data/raw/hydro/vsh/snapshots/, khong ghi de.
  2. BAO CAO THUONG NIEN (PDF, co lop chu) -> san luong nam (phat / thuong pham) theo cum
     "Vinh Son - Song Hinh" va "Thuong Kon Tum", ke hoach nam.
  3. CBTT "Giai trinh bien dong loi nhuan" (PDF scan) -> san luong dien thuong pham theo QUY/6 thang/nam
     toan cong ty (OCR bang Windows.Media.Ocr, cache o data/raw/hydro/vsh/ocr/). Chi tin so khi
     (hien tai, cung ky, chenh lech) khop nhau.

Cach chay:
  python scripts/hydro/fetch_vsh.py              # snapshot hom nay + cap nhat tai lieu moi + dung lai vsh.json
  python scripts/hydro/fetch_vsh.py --backfill   # + quet toan bo muc CBTT / Bao cao thuong nien, tai PDF, OCR
  python scripts/hydro/fetch_vsh.py --rebuild    # chi dung lai vsh.json tu raw (khong goi mang)
Thoat: 0 = ok, 2 = nguon loi tam thoi (giu nguyen vsh.json cu), 3 = kiem tra schema that bai.
"""
import argparse
import datetime as dt
import glob
import hashlib
import html as htmlmod
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
RAW = os.path.join(ROOT, "data", "raw", "hydro", "vsh")
SNAP = os.path.join(RAW, "snapshots")
DOCS = os.path.join(RAW, "docs")
BCTN = os.path.join(RAW, "bctn")
OCR = os.path.join(RAW, "ocr")
OUT = os.path.join(ROOT, "data", "hydro", "vsh.json")
SNAPJ = os.path.join(ROOT, "data", "hydro", "snapshots", "vsh")  # snapshot gon, duoc commit
NO_RAW = os.environ.get("CI") == "1" or os.environ.get("HYDRO_NO_RAW") == "1"
BASE = "https://vshpc.evn.com.vn"
HOME = BASE + "/vi-VN"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) hydro-monitor/1.0"
RATE = 1.2
_last = [0.0]

CATS = {  # muc -> (duong dan, id muc con)
    "cbtt": ("/c3/vi-VN/news-tl/Cong-bo-thong-tin-9-843", "9-843"),
    "bctn": ("/c3/vi-VN/news-tl/Bao-cao-thuong-nien-9-859", "9-859"),
}

PLANTS = [
    {"plant_id": "vsh-vinh-son", "name": "Thủy điện Vĩnh Sơn", "aliases": ["NMTĐ Vĩnh Sơn"], "owner_ticker": "VSH", "economic_ownership_pct": None,
     "installed_capacity_mw": 66, "capacity_source": "bctn-7561", "design_generation_gwh": 305, "province": "Gia Lai", "river_basin": "", "cod": None, "status": "operating"},
    {"plant_id": "vsh-song-hinh", "name": "Thủy điện Sông Hinh", "aliases": ["NMTĐ Sông Hinh"], "owner_ticker": "VSH", "economic_ownership_pct": None,
     "installed_capacity_mw": 70, "capacity_source": "bctn-7561", "design_generation_gwh": 354, "province": "Đắk Lắk", "river_basin": "", "cod": None, "status": "operating"},
    {"plant_id": "vsh-thuong-kon-tum", "name": "Thủy điện Thượng Kon Tum", "aliases": ["NMTĐ Thượng Kon Tum", "TKT"], "owner_ticker": "VSH", "economic_ownership_pct": None,
     "installed_capacity_mw": 220, "capacity_source": "bctn-7561", "design_generation_gwh": 814, "province": "Quảng Ngãi", "river_basin": "", "cod": "2021-03-24", "status": "operating"},
    {"plant_id": "vsh-vs-sh", "name": "Cụm Vĩnh Sơn + Sông Hinh (số công bố gộp)", "aliases": ["Nhà máy Vĩnh Sơn - Sông Hinh"], "owner_ticker": "VSH", "economic_ownership_pct": None,
     "installed_capacity_mw": 136, "capacity_source": "bctn-7561", "province": "", "river_basin": "", "cod": None, "status": "operating", "aggregate_of": ["vsh-vinh-son", "vsh-song-hinh"],
     "note": "BCTN công bố gộp 2 nhà máy. Dòng tổng hợp: KHÔNG cộng với 2 nhà máy riêng."},
    {"plant_id": "vsh-total", "name": "VSH toàn công ty (3 nhà máy)", "aliases": [], "owner_ticker": "VSH", "economic_ownership_pct": None,
     "installed_capacity_mw": 356, "capacity_source": "bctn-7561", "province": "", "river_basin": "", "cod": None, "status": "operating", "aggregate_of": ["vsh-vs-sh", "vsh-thuong-kon-tum"],
     "note": "Dòng tổng hợp: KHÔNG cộng với các dòng nhà máy."},
]
LIVE_NAMES = {"NMTĐ Vĩnh Sơn": "vsh-vinh-son", "NMTĐ Sông Hinh": "vsh-song-hinh", "NMTĐ Thượng Kon Tum": "vsh-thuong-kon-tum"}


# ----------------------------------------------------------------------------- http
class SourceDown(Exception):
    pass


def http(url, binary=False, tries=4, timeout=40):
    wait = RATE - (time.time() - _last[0])
    if wait > 0:
        time.sleep(wait)
    err = None
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "vi,en;q=0.5"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                data = r.read()
            _last[0] = time.time()
            return data if binary else data.decode("utf-8", "ignore")
        except urllib.error.HTTPError as e:
            err = e
            if e.code in (400, 401, 403, 404, 410):
                break
        except Exception as e:  # noqa
            err = e
        time.sleep(2 * (2 ** k))
    _last[0] = time.time()
    raise SourceDown("%s: %s" % (url, err))


def now_iso():
    return dt.datetime.now(dt.timezone(dt.timedelta(hours=7))).isoformat(timespec="seconds")


def rel(p):
    return os.path.relpath(p, ROOT).replace("\\", "/")


# ----------------------------------------------------------------------------- 1. snapshot
def parse_home(t):
    """-> {'rows': {plant_id: [day, month, quarter, year] (kWh int)}, 'labels': {...}} hoac None"""
    i = t.find("ttsx-production-table")
    if i < 0:
        return None
    j = t.find("</table>", i)
    seg = t[i:j]
    title = re.search(r"T[ìi]nh h[ìi]nh s[ảa]n xu[ấa]t n[ăa]m (\d{4})", htmlmod.unescape(t[i - 600:i + 600]))
    rows = {}
    labels = []
    for tr in re.findall(r"<tr>(.*?)</tr>", seg, re.S):
        name = re.search(r'ttsx-lake-name">(.*?)</td>', tr, re.S)
        if not name:
            continue
        name = " ".join(htmlmod.unescape(re.sub(r"<[^>]+>", "", name.group(1))).split())
        vals = [int(v.replace(",", "")) for v in re.findall(r'ttsx-value">\s*([\d,]+)\s*<', tr)]
        labs = [" ".join(htmlmod.unescape(re.sub(r"<[^>]+>", " ", x)).split()) for x in re.findall(r'ttsx-label">(.*?)</span>', tr, re.S)]
        if name in LIVE_NAMES and len(vals) == 4:
            rows[LIVE_NAMES[name]] = vals
        if any(labs):
            labels = labs
    if len(rows) != 3 or len(labels) != 4:
        return None
    m = re.search(r"ngày (\d\d)/(\d\d)/(\d{4})", labels[0])
    mm = re.search(r"tháng (\d\d)/(\d{4})", labels[1])
    mq = re.search(r"quý (I{1,3}|IV)/(\d{4})", labels[2])
    my = re.search(r"năm (\d{4})", labels[3])
    if not (m and mm and mq and my):
        return None
    day = dt.date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
    q = {"I": 1, "II": 2, "III": 3, "IV": 4}[mq.group(1)]
    if (int(mm.group(2)), int(mm.group(1))) != (day.year, day.month) or int(mq.group(2)) != day.year \
            or q != (day.month - 1) // 3 + 1 or int(my.group(1)) != day.year:
        return None  # nhan ky khong nhat quan -> khong tin
    return {"rows": rows, "labels": labels, "date": day.isoformat(), "fragment": t[i - 250:j + 8]}


def _write_snapshot_json(p, retrieved_at):
    os.makedirs(SNAPJ, exist_ok=True)
    fn = os.path.join(SNAPJ, p["date"] + ".json")
    if os.path.exists(fn):
        old = json.load(open(fn, encoding="utf-8"))
        if old.get("rows") == p["rows"]:
            return fn, False
        fn = os.path.join(SNAPJ, "%s__%s.json" % (p["date"], dt.datetime.now().strftime("%H%M%S")))
    doc = {"source": HOME, "retrieved_at": retrieved_at, "data_date": p["date"], "unit": "kWh", "labels": p["labels"],
           "columns": ["day", "month", "quarter", "year"], "rows": p["rows"]}
    with open(fn, "w", encoding="utf-8", newline="\n") as f:
        json.dump(doc, f, ensure_ascii=False, indent=1)
    return fn, True


def take_snapshot():
    t = http(HOME)
    p = parse_home(t)
    if not p:
        raise SourceDown("không parse được bảng 'Tình hình sản xuất' trên trang chủ (cấu trúc đổi?)")
    ts = now_iso()
    fj, newj = _write_snapshot_json(p, ts)
    if not NO_RAW:  # ban HTML nguyen van chi la cache cuc bo
        os.makedirs(SNAP, exist_ok=True)
        fh = os.path.join(SNAP, p["date"] + ".html")
        body = ('<!-- source: %s ; retrieved_at: %s ; data_date: %s -->\n'
                '<table class="ttsx-production-table" data-fragment="1">\n%s\n')
        new = body % (HOME, ts, p["date"], p["fragment"])
        write = True
        if os.path.exists(fh):
            old = parse_home(open(fh, encoding="utf-8").read())
            if old is not None and old["rows"] == p["rows"]:
                write = False
            else:  # cung ngay du lieu nhung so doi: giu ca hai, khong ghi de
                fh = os.path.join(SNAP, "%s__%s.html" % (p["date"], dt.datetime.now().strftime("%H%M%S")))
        if write:
            with open(fh, "w", encoding="utf-8", newline="\n") as f:
                f.write(new)
    return fj, newj, p


def load_snapshots():
    """Doc snapshot gon (data/hydro/snapshots/vsh/*.json, commit) + ban HTML raw cuc bo (neu co).
    -> list dict(date, rows, file, retrieved_at). Cung ngay: lay ban moi nhat."""
    out = {}
    for fn in sorted(glob.glob(os.path.join(SNAPJ, "*.json"))):
        d = json.load(open(fn, encoding="utf-8"))
        rec = {"date": d["data_date"], "rows": {k: [int(x) for x in v] for k, v in d["rows"].items()}, "file": fn, "retrieved_at": d.get("retrieved_at")}
        k = rec["date"]
        if k not in out or (rec["retrieved_at"] or "") >= (out[k]["retrieved_at"] or ""):
            out[k] = rec
    for fn in sorted(glob.glob(os.path.join(SNAP, "*.html"))):
        txt = open(fn, encoding="utf-8").read()
        p = parse_home(txt)
        if p and p["date"] not in out:  # snapshot raw cu chua co ban gon -> di tru sang ban gon
            m = re.search(r"retrieved_at: (\S+)", txt)
            ts = m.group(1) if m else None
            fj, _ = _write_snapshot_json(p, ts)
            out[p["date"]] = {"date": p["date"], "rows": p["rows"], "file": fj, "retrieved_at": ts}
    return [out[k] for k in sorted(out)]


# ----------------------------------------------------------------------------- 2. danh sach bai + tai PDF
def list_category(path, maxpages=80):
    seen = {}
    for pg in range(1, maxpages + 1):
        t = http("%s%s?page=%d" % (BASE, path, pg))
        got = 0
        for m in re.finditer(r'href="(/d6/vi-VN/news(?:-pdf)?/[^"]+)"[^>]*>(.*?)</a>', t, re.S):
            title = " ".join(htmlmod.unescape(re.sub(r"<[^>]+>", "", m.group(2))).split())
            aid = int(m.group(1).rsplit("-", 1)[-1])
            if title and title != "Xem thêm" and aid not in seen:
                seen[aid] = {"id": aid, "title": title, "href": m.group(1)}
                got += 1
        if not got:
            break
    return seen


ENG = re.compile(r"(?i)explanation|english|annual-report|annual-general|minutes-and|resolution|documents-of|additions-to|"
                 r"(?:^|[-_ /])(?:EN|TA)(?:[-_.]|$)|variances|GTBD-LN-TA")


def article_files(aid, sub):
    pg = http("%s/d6/vi-VN/news/x-%s-%d" % (BASE, sub, aid))
    date = None
    m = re.search(r"(\d\d:\d\d) \| (\d\d)/(\d\d)/(\d{4})", htmlmod.unescape(pg))
    if m:
        date = "%s-%s-%s" % (m.group(4), m.group(3), m.group(2))
    files = []
    for u in re.findall(r'(?:href|src|value)=["\']([^"\']*userfile[^"\']*)["\']', pg, re.I):
        u = htmlmod.unescape(u)
        if not re.search(r"\.(pdf|docx?|xlsx?)$", u, re.I):
            continue
        u = urllib.parse.urljoin(BASE + "/", u.replace("//userfile", "/userfile"))
        u = urllib.parse.quote(u, safe=":/%()-._~")
        if u not in files:
            files.append(u)
    gdrive = re.findall(r"https://drive\.google\.com/[^\"'<> ]+", pg)
    return date, files, list(dict.fromkeys(gdrive))


def want_title(cat, title):
    if cat == "bctn":
        return True
    return bool(re.search(r"(?i)giải trình.*lợi nhuận|giai trinh.*loi nhuan", title))


def sync_docs(cat, backfill, log):
    """tai PDF tieng Viet cua cac bai can thiet; tra ve index (list)."""
    path, sub = CATS[cat]
    folder = BCTN if cat == "bctn" else DOCS
    os.makedirs(folder, exist_ok=True)
    idx_fn = os.path.join(folder, "_index.json")
    idx = json.load(open(idx_fn, encoding="utf-8")) if os.path.exists(idx_fn) else {}
    arts = list_category(path, maxpages=80 if backfill else 2)
    for aid, a in sorted(arts.items(), reverse=True):
        if not want_title(cat, a["title"]):
            continue
        if str(aid) in idx and idx[str(aid)].get("files"):
            continue
        try:
            date, files, gd = article_files(aid, sub)
        except SourceDown as e:
            log("warn", "bỏ qua bài %d: %s" % (aid, e))
            continue
        vi = [u for u in files if not ENG.search(os.path.basename(urllib.parse.unquote(u)))]
        rec = {"id": aid, "title": a["title"], "date": date, "files": [], "gdrive": gd, "url": BASE + a["href"]}
        for u in vi[:3]:
            fn = "%d_%s" % (aid, re.sub(r"[^\w.\-]+", "_", urllib.parse.unquote(os.path.basename(u))))
            p = os.path.join(folder, fn)
            if not os.path.exists(p):
                try:
                    data = http(u, binary=True, timeout=120)
                except SourceDown as e:
                    log("warn", "không tải được %s" % u)
                    continue
                with open(p, "wb") as f:
                    f.write(data)
            rec["files"].append({"file": fn, "url": u})
        idx[str(aid)] = rec
        json.dump(idx, open(idx_fn, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return idx


# ----------------------------------------------------------------------------- 3. OCR (Windows.Media.Ocr)
PS_OCR = r"""
param([string]$Dir)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder,Windows.Foundation,ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime] | Out-Null
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | ? { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op,$t){ $m=$asTask.MakeGenericMethod($t); $x=$m.Invoke($null,@($op)); $x.Wait(-1)|Out-Null; $x.Result }
$eng=[Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
foreach($f in (Get-ChildItem $Dir -Filter *.png | Sort-Object Name)){
  $sf=Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($f.FullName)) ([Windows.Storage.StorageFile])
  $st=Await ($sf.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  $dec=Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($st)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bmp=Await ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $r=Await ($eng.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])
  "=== $($f.Name)"
  foreach($l in $r.Lines){ $l.Text }
}
"""


def pdf_text(path):
    try:
        import fitz  # PyMuPDF
    except Exception:
        return ""
    try:
        d = fitz.open(path)
        return "\n".join(p.get_text() for p in d)
    except Exception:
        return ""


def ocr_pdf(path, log, max_pages=4, dpi=200):
    """Tra ve text OCR (cache). Chi chay tren Windows co Windows.Media.Ocr; khong thi tra None."""
    os.makedirs(OCR, exist_ok=True)
    cache = os.path.join(OCR, os.path.basename(path) + ".txt")
    if os.path.exists(cache):
        return open(cache, encoding="utf-8").read()
    if os.name != "nt":
        return None
    try:
        import fitz
    except Exception:
        return None
    tmp = os.path.join(OCR, "_tmp_" + hashlib.md5(path.encode()).hexdigest()[:8])
    os.makedirs(tmp, exist_ok=True)
    try:
        d = fitz.open(path)
        for i, p in enumerate(d):
            if i >= max_pages:
                break
            p.get_pixmap(dpi=dpi).save(os.path.join(tmp, "p%03d.png" % (i + 1)))
        r = subprocess.run(["powershell", "-NoProfile", "-Command",
                            "& ([scriptblock]::Create($env:VSH_PS)) -Dir '%s'" % tmp],
                           env=dict(os.environ, VSH_PS=PS_OCR), capture_output=True, timeout=300)
        txt = r.stdout.decode("utf-8", "ignore")
        if "===" not in txt:
            log("warn", "OCR không ra kết quả: " + os.path.basename(path))
            return None
        with open(cache, "w", encoding="utf-8", newline="\n") as f:
            f.write(txt)
        return txt
    except Exception as e:  # noqa
        log("warn", "OCR lỗi %s: %s" % (os.path.basename(path), e))
        return None
    finally:
        for fn in glob.glob(os.path.join(tmp, "*")):
            os.remove(fn)
        os.rmdir(tmp)


# ----------------------------------------------------------------------------- 4. parse bao cao thuong nien
NUM = re.compile(r"(?<![\d.,])-?\d{1,3}(?:\.\d{3})*(?:,\d+)?(?![\d,%]|\.\d)(?!\s*%)")


def vn_num(s):
    s = s.strip()
    if s in ("-", ""):
        return None
    return float(s.replace(".", "").replace(",", "."))


def nums_in(text):
    out = []
    for m in NUM.finditer(text):
        end = m.end()
        if text[end:end + 1] == "%":
            continue
        out.append(vn_num(m.group(0)))
    return out


ROW_LABELS = [("gen_total", r"Điện sản xuất"), ("gen_vssh", r"Nhà máy Vĩnh Sơn\s*[-–]\s*Sông Hinh"), ("gen_tkt", r"Nhà máy Thượng\s*Kon\s*Tum"),
              ("com_total", r"Điện thương phẩm"), ("com_vssh", r"Nhà máy Vĩnh Sơn\s*[-–]\s*Sông Hinh"), ("com_tkt", r"Nhà máy Thượng\s*Kon\s*Tum"),
              ("rev", r"Doanh thu")]


def parse_result_table(text):
    """Bang 'TH nam N-1 | KH nam N | TH nam N' -> {key: [prev, plan, cur]}; None neu khong khop."""
    pos = 0
    res = {}
    spans = []
    for key, pat in ROW_LABELS:
        m = re.compile(pat).search(text, pos)
        if not m:
            return None
        spans.append((key, m.start(), m.end()))
        pos = m.end()
    for k, (key, s, e) in enumerate(spans[:-1]):
        seg = text[e:spans[k + 1][1]]
        seg = re.sub(r"(?i)tri[ệe]u\s*kwh|tr\.?\s*kwh", " ", seg)
        seg = re.sub(r"\b[12]\.[12]\b|\b[12]\b\s*$", " ", seg)  # so thu tu dong 1.1 / 2.2 / 2
        v = [x for x in nums_in(seg)]
        if len(v) < 3:
            return None
        res[key] = v[:3]
    return res


def parse_plan_table(text, year):
    """Bang ke hoach nam: cot (VSSH, TKT, Tong). Tra ve {key: [vssh, tkt, total]}."""
    out = {}
    for key, pat in (("gen", r"Điện sản xuất"), ("com", r"Điện thương phẩm"), ("qc", r"Sản lượng điện\s*hợp\s*đồng\s*Qc")):
        m = re.search(pat + r"\s*(?:Tr\.?\s*kWh)?", text)
        if not m:
            continue
        seg = text[m.end():m.end() + 160]
        v = nums_in(seg)
        if len(v) >= 3:
            out[key] = v[:3]
    return out


def bctn_records(log):
    """Doc cac PDF BCTN -> (annual list, plan list, issues)."""
    annual, plans = [], []
    idx_fn = os.path.join(BCTN, "_index.json")
    if not os.path.exists(idx_fn):
        return annual, plans
    idx = json.load(open(idx_fn, encoding="utf-8"))
    for aid, rec in sorted(idx.items(), key=lambda kv: int(kv[0])):
        for f in rec["files"]:
            path = os.path.join(BCTN, f["file"])
            if not os.path.exists(path):
                continue
            try:
                import fitz
                doc = fitz.open(path)
            except Exception:
                log("warn", "không mở được PDF " + f["file"])
                continue
            for pn, page in enumerate(doc, 1):
                t = page.get_text()
                if "Điện sản xuất" in t and "Điện thương phẩm" in t and "Thượng" in t and "Doanh thu" in t:
                    m = re.search(r"TH năm\s*(\d{4})\s*KH năm\s*(\d{4})\s*TH năm\s*(\d{4})", re.sub(r"\s+", " ", t))
                    if m:
                        r = parse_result_table(t)
                        if r:
                            annual.append({"report_id": aid, "file": f["file"], "url": f["url"], "page": pn,
                                           "prev_year": int(m.group(1)), "plan_year": int(m.group(2)), "cur_year": int(m.group(3)), "rows": r,
                                           "title": rec["title"], "date": rec.get("date")})
                m = re.search(r"[Kk]ế hoạch sản xuất kinh doanh năm\s*(\d{4})", t)
                if m and "Điện thương phẩm" in t and ("Tr.kWh" in t or "Tr. kWh" in t) and "Thượng" in t and "hợp đồng Qc" in t or \
                        (m and "Điện thương phẩm" in t and re.search(r"Tr\.? ?kWh", t) and "Nhà máy Vĩnh Sơn" in t and "Doanh thu từ sản xuất" in t):
                    p = parse_plan_table(t, int(m.group(1)))
                    if p.get("gen") and p.get("com"):
                        plans.append({"report_id": aid, "file": f["file"], "url": f["url"], "page": pn, "year": int(m.group(1)), "rows": p,
                                      "date": rec.get("date")})
    return annual, plans


# ----------------------------------------------------------------------------- 5. parse CBTT "Giai trinh bien dong loi nhuan" (OCR)
DEC2 = re.compile(r"(?<![\d.,])-?(?:\d{1,3}(?:[.,]\d{3})+|\d{1,4})[.,]\d{2}(?![\d.,]\d)(?!\d)")
BARE = re.compile(r"(?<![\d.,])\d{5,6}(?![\d.,])")


def ocr_num(tok):
    """'1.698,97' | '800.83' | '1,698.97' -> float ; dau thap phan = dau phan cach cuoi (2 chu so)."""
    neg = tok.startswith("-")
    t = tok.lstrip("-")
    digits = re.sub(r"[.,]", "", t)
    v = int(digits) / 100.0
    return -v if neg else v


def title_period(title, pub_date):
    """-> (kind, year, quarter) ; kind in q|h1|fy ; None neu khong hieu."""
    t = title
    ym = re.findall(r"(20\d\d)", t)
    year = int(ym[-1]) if ym else None
    m = re.search(r"(?i)qu[ýy]\s*(IV|III|II|I|[1-4])(?![A-Za-z0-9])", t) or re.search(r"(?i)\bQ(IV|III|II|I|[1-4])(?![A-Za-z0-9])", t)
    if m:
        q = {"I": 1, "II": 2, "III": 3, "IV": 4}.get(m.group(1).upper()) or int(m.group(1))
        if year is None and pub_date:
            y = int(pub_date[:4])
            year = y - 1 if q == 4 and int(pub_date[5:7]) <= 3 else y
        return ("q", year, q) if year else None
    if re.search(r"(?i)6 tháng", t):
        return ("h1", year, 2) if year else None
    if re.search(r"(?i)năm\s*20\d\d", t) and re.search(r"(?i)BCTC|báo cáo tài chính|kiểm toán|soát xét", t):
        return ("fy", year, 4)
    return None


def parse_giai_trinh(txt):
    """Lay (hien_tai, cung_ky, chenh_lech) cua dong 'San luong dien' trong bang BCTC rieng.
    Thu tu 2 cot/khoi (nam truoc / nam sau) doc tu nhan nam 'Qx.YYYY' | '6T.YYYY' | 'YYYY' ngay sau 'Dvt'.
    Chi chap nhan khi |cur-prev| == chenh_lech (kiem tra cheo chong loi OCR, ke ca loi mat dau phan cach)."""
    if not txt:
        return None
    k = txt.find("Dvt")
    k = k if k >= 0 else max(0, txt.find("Tr.kWh") - 150)
    yrs = []
    for m in re.finditer(r"(?<!\d)(20\d\d)(?!\d)", txt[k:k + 1500]):
        if m.group(1) not in yrs:
            yrs.append(m.group(1))
    if len(yrs) < 2:
        return None
    first_is_prev = int(yrs[0]) < int(yrs[1])
    seg = txt[k:]
    toks = [(m.start(), ocr_num(m.group(0))) for m in DEC2.finditer(seg)] + [(m.start(), int(m.group(0)) / 100.0) for m in BARE.finditer(seg)]
    vals = [v for _, v in sorted(toks)]
    if len(vals) < 6:
        return None
    x = vals[0]
    for j in range(1, min(len(vals), 40)):
        y = vals[j]
        d = abs(y - x)
        if d > 0.0 and any(abs(abs(n) - d) < 0.0151 for n in vals[j + 1:j + 40]):
            cur, prev = (y, x) if first_is_prev else (x, y)
            if min(cur, prev) < 20.0:  # san luong ky (quy/6T/nam) toan cong ty khong the < 20 trieu kWh -> OCR rac
                return None
            return {"cur": cur, "prev": prev, "diff": round(cur - prev, 2)}
    return None


def gt_records(log, do_ocr):
    idx_fn = os.path.join(DOCS, "_index.json")
    out, issues = [], []
    if not os.path.exists(idx_fn):
        return out, issues
    idx = json.load(open(idx_fn, encoding="utf-8"))
    for aid, rec in sorted(idx.items(), key=lambda kv: int(kv[0])):
        per = title_period(rec["title"], rec.get("date"))
        if not per:
            issues.append({"level": "warn", "text": "CBTT %s '%s': không xác định được kỳ từ tiêu đề" % (aid, rec["title"])})
            continue
        for f in rec["files"]:
            path = os.path.join(DOCS, f["file"])
            if not os.path.exists(path):
                continue
            txt = pdf_text(path)
            how = "pdf_table"
            if len(txt.strip()) < 400 or "kWh" not in txt:
                cache = os.path.join(OCR, os.path.basename(path) + ".txt")
                if os.path.exists(cache) or do_ocr:
                    txt = ocr_pdf(path, log)
                    how = "ocr"
                else:
                    txt = None
            r = parse_giai_trinh(txt)
            if not r:
                issues.append({"level": "warn", "text": "CBTT %s '%s' (%s): không đọc được dòng Sản lượng điện%s" % (
                    aid, rec["title"], f["file"], "" if txt else " (chưa OCR)")})
                continue
            out.append({"id": int(aid), "title": rec["title"], "date": rec.get("date"), "period": per, "file": f["file"], "url": f["url"],
                        "method": how, **r})
            break  # 1 file/bai la du
    return out, issues


# ----------------------------------------------------------------------------- 6. dung vsh.json
PID = {"vssh": "vsh-vs-sh", "tkt": "vsh-thuong-kon-tum", "total": "vsh-total"}
EVNGENCO3 = {"holder": "Tổng công ty Phát điện 3 - CTCP (EVNGENCO3 / PGV)", "holder_ticker": "PGV", "pct": 30.55, "shares": 72183049,
             "as_of": "2025-11-19", "source_id": "bctn-7561", "page": 24,
             "note": "PGV nắm 30,55% vốn VSH (công ty liên kết của PGV). Sản lượng VSH chỉ là của VSH, KHÔNG cộng vào PGV (tránh trùng)."}
REE_HOLDER = {"holder": "Công ty TNHH Năng lượng REE (công ty con của REE)", "holder_ticker": "REE", "pct": 52.58, "shares": 124212978,
              "as_of": "2025-11-19", "source_id": "bctn-7561", "page": 24}


def month_end(d):
    n = dt.date(d.year + (d.month == 12), d.month % 12 + 1, 1)
    return n - dt.timedelta(days=1)


def quarter_bounds(d):
    q = (d.month - 1) // 3
    s = dt.date(d.year, q * 3 + 1, 1)
    return s, month_end(dt.date(d.year, q * 3 + 3, 1))


def q_bounds(y, q):
    s = dt.date(y, (q - 1) * 3 + 1, 1)
    return s, month_end(dt.date(y, q * 3, 1))


def compute_coverage(gen):
    cov = []
    keys = {}
    for r in gen:
        keys.setdefault((r["plant_id"], r["frequency"], r["kind"]), []).append(r)
    for (pid, fr, kd), rows in sorted(keys.items()):
        ps = sorted({r["period_start"] for r in rows})
        miss = []
        if fr == "day" and len(ps) > 1:
            d0, d1 = dt.date.fromisoformat(ps[0]), dt.date.fromisoformat(ps[-1])
            have = set(ps)
            d = d0
            while d <= d1:
                if d.isoformat() not in have:
                    miss.append(d.isoformat())
                d += dt.timedelta(days=1)
        if fr == "quarter":
            qs = {(int(p[:4]), (int(p[5:7]) - 1) // 3 + 1) for p in ps}
            y, q = min(qs)
            while (y, q) <= max(qs):
                if (y, q) not in qs:
                    miss.append("%dQ%d" % (y, q))
                q += 1
                if q > 4:
                    y, q = y + 1, 1
        if fr == "year":
            ys = sorted(int(p[:4]) for p in ps)
            miss = [str(y) for y in range(ys[0], ys[-1] + 1) if y not in ys]
        cov.append({"plant_id": pid, "frequency": fr, "kind": kd, "first": ps[0], "last": max(r["period_end"] for r in rows), "n_obs": len(rows), "missing_periods": miss})
    return cov


def build(log, do_ocr=False):
    issues, sources, gen, plan = [], [], [], []
    src_ids = set()

    def add_src(sid, **kw):
        if sid not in src_ids:
            src_ids.add(sid)
            sources.append({"source_id": sid, **kw})

    # ---- (1) snapshots
    snaps = load_snapshots()
    for k, s in enumerate(snaps):
        D = dt.date.fromisoformat(s["date"])
        bn = os.path.basename(s["file"])
        sid = "snap-" + os.path.splitext(bn)[0].replace("__", "-")
        add_src(sid, url=HOME, document="Trang chủ - Tình hình sản xuất năm %d (snapshot)" % D.year, page=None, extraction_method="html_parser",
                publication_date=s["date"], retrieved_at=s["retrieved_at"], raw_file=rel(s["file"]))
        latest = k == len(snaps) - 1
        g = lambda v: round(v / 1e6, 6)
        for pid, (d_, m_, q_, y_) in s["rows"].items():
            gen.append({"plant_id": pid, "frequency": "day", "period_start": s["date"], "period_end": s["date"], "generation_gwh": g(d_), "kind": "generated",
                        "status": "actual", "mtd_gwh": g(m_), "qtd_gwh": g(q_), "ytd_gwh": g(y_), "plan_gwh": None, "qc_gwh": None,
                        "orig_value": d_, "orig_unit": "kWh", "source_id": sid})
            for freq, val, (ps, pe), field, openst in (
                    ("month", m_, (dt.date(D.year, D.month, 1), month_end(D)), "mtd_gwh", "partial_mtd"),
                    ("quarter", q_, quarter_bounds(D), "qtd_gwh", "partial_qtd"),
                    ("year", y_, (dt.date(D.year, 1, 1), dt.date(D.year, 12, 31)), "ytd_gwh", "partial_ytd")):
                closed = D == pe
                if not (closed or latest):
                    continue
                gen.append({"plant_id": pid, "frequency": freq, "period_start": ps.isoformat(), "period_end": pe.isoformat() if closed else D.isoformat(),
                            "generation_gwh": g(val), "kind": "generated", "status": "provisional" if closed else openst,
                            "mtd_gwh": g(m_) if field == "mtd_gwh" else None, "qtd_gwh": g(q_) if field == "qtd_gwh" else None,
                            "ytd_gwh": g(y_) if field == "ytd_gwh" else None, "plan_gwh": None, "qc_gwh": None,
                            "orig_value": val, "orig_unit": "kWh", "source_id": sid})
            if not (d_ <= m_ <= q_ <= y_):
                issues.append({"level": "warn", "text": "Snapshot %s %s: ngày/tháng/quý/năm không đơn điệu %s" % (s["date"], pid, [d_, m_, q_, y_])})
    issues.append({"level": "warn", "text": "Trang chủ ghi 'Sản lượng ngày/tháng/quý/năm (kWh)' không nói rõ sản xuất (đầu cực) hay thương phẩm; tạm gắn kind=generated, CẦN XÁC MINH định nghĩa với IR. "
                   "Nhãn kỳ chỉ in ở dòng Thượng Kon Tum; hai dòng còn lại cùng cột nên được hiểu cùng kỳ."})

    # ---- (2) BCTN
    annual, plans = bctn_records(log)
    best = {}  # (pid, kind, year) -> (own, value, sid)
    plan_raw = []
    for a in annual:
        sid = "bctn-%s" % a["report_id"]
        add_src(sid, url=a["url"], document="Báo cáo thường niên (%s)" % a["title"], page=a["page"], extraction_method="pdf_table",
                publication_date=a.get("date"), retrieved_at=now_iso(), raw_file="data/raw/hydro/vsh/bctn/" + a["file"])
        for key, v in a["rows"].items():
            if key == "rev":
                continue
            kind = "generated" if key.startswith("gen") else "commercial"
            pid = PID[key.split("_")[1]]
            for yr, val, own in ((a["prev_year"], v[0], 0), (a["cur_year"], v[2], 1)):
                k = (pid, kind, yr)
                if k in best:
                    bo, bv, _ = best[k]
                    if abs(bv - val) > 0.0051:
                        issues.append({"level": "info", "text": "%s %s %d: các báo cáo ghi %.2f và %.2f (làm tròn/hiệu chỉnh); giữ số báo cáo của chính năm đó." % (pid, kind, yr, bv, val)})
                    if bo >= own:
                        continue
                best[k] = (own, val, sid)
            plan_raw.append({"plant_id": pid, "year": a["plan_year"], "kind": kind, "plan_gwh": v[1], "plan_revenue_vnd": None, "version": "không rõ",
                             "source_id": sid, "_prio": 0})
    for p in plans:
        sid = "bctn-%s" % p["report_id"]
        add_src(sid, url=p["url"], document="Báo cáo thường niên - kế hoạch SXKD", page=p["page"], extraction_method="pdf_table",
                publication_date=p.get("date"), retrieved_at=now_iso(), raw_file="data/raw/hydro/vsh/bctn/" + p["file"])
        for key, kind in (("gen", "generated"), ("com", "commercial"), ("qc", "contract_qc")):
            if key in p["rows"]:
                for pid, v in zip(("vsh-vs-sh", "vsh-thuong-kon-tum", "vsh-total"), p["rows"][key]):
                    plan_raw.append({"plant_id": pid, "year": p["year"], "kind": kind, "plan_gwh": v, "plan_revenue_vnd": None, "version": "đầu năm",
                                     "source_id": sid, "_prio": 1})
    pm = {}
    for r in plan_raw:
        k = (r["plant_id"], r["year"], r["kind"])
        if k not in pm or r["_prio"] > pm[k]["_prio"]:
            pm[k] = r
    for k, r in pm.items():
        o = [x for x in plan_raw if (x["plant_id"], x["year"], x["kind"]) == k and x is not r and abs(x["plan_gwh"] - r["plan_gwh"]) > 0.0051]
        if o:
            issues.append({"level": "info", "text": "Kế hoạch %s %d %s: bảng KH %.2f khác cột KH trong bảng kết quả %.2f" % (k[0], k[1], k[2], r["plan_gwh"], o[0]["plan_gwh"])})
    for r in sorted(pm.values(), key=lambda r: (r["year"], r["plant_id"], r["kind"])):
        r = dict(r)
        r.pop("_prio")
        plan.append(r)
    for (pid, kind, yr), (own, val, sid) in sorted(best.items(), key=lambda kv: (kv[0][2], kv[0][0], kv[0][1])):
        pr = pm.get((pid, yr, kind))
        gen.append({"plant_id": pid, "frequency": "year", "period_start": "%d-01-01" % yr, "period_end": "%d-12-31" % yr, "generation_gwh": val, "kind": kind,
                    "status": "actual", "mtd_gwh": None, "qtd_gwh": None, "ytd_gwh": None, "plan_gwh": pr["plan_gwh"] if pr else None,
                    "qc_gwh": pm[(pid, yr, "contract_qc")]["plan_gwh"] if (pid, yr, "contract_qc") in pm and kind == "commercial" else None,
                    "orig_value": val, "orig_unit": "triệu kWh", "source_id": sid})
    byk = {k: v[1] for k, v in best.items()}
    for (pid, kind, yr), val in byk.items():
        if pid == "vsh-total" and ("vsh-vs-sh", kind, yr) in byk and ("vsh-thuong-kon-tum", kind, yr) in byk:
            ssum = byk[("vsh-vs-sh", kind, yr)] + byk[("vsh-thuong-kon-tum", kind, yr)]
            if abs(ssum - val) > 0.02:
                issues.append({"level": "warn", "text": "BCTN %d %s: tổng %.2f khác cụm VS-SH + TKT = %.2f" % (yr, kind, val, ssum)})
    for yr in sorted({k[2] for k in byk}):
        for pid in ("vsh-vs-sh", "vsh-thuong-kon-tum", "vsh-total"):
            g_, c_ = byk.get((pid, "generated", yr)), byk.get((pid, "commercial", yr))
            if g_ and c_ and c_ > g_:
                issues.append({"level": "warn", "text": "%s %d: thương phẩm %.2f > sản xuất %.2f (bất thường)" % (pid, yr, c_, g_)})
            cap = {"vsh-vs-sh": 136, "vsh-thuong-kon-tum": 220, "vsh-total": 356}[pid]
            if g_ and g_ > cap * 8.76 + 1e-9:
                issues.append({"level": "warn", "text": "%s %d: %.2f GWh vượt công suất x 8760h" % (pid, yr, g_)})

    # ---- (2b) BCTN scan 2008-2015: so lieu doc tay tu ban OCR (data/raw/hydro/vsh/annual_ocr_manual.json)
    mfn = os.path.join(RAW, "annual_ocr_manual.json")
    if os.path.exists(mfn):
        man = json.load(open(mfn, encoding="utf-8"))
        for r in man["records"]:
            sid = "bctn-%s" % r["report_id"]
            if r["report_id"] not in {s.get("_rid") for s in sources}:
                add_src(sid, url=r["url"], document=r["document"], page=r["page"], extraction_method="ocr", publication_date=None,
                        retrieved_at=man.get("read_at"), raw_file="data/raw/hydro/vsh/bctn/" + r["file"])
            key = (r["plant_id"], r["kind"], r["year"])
            if key in byk:
                continue  # uu tien bang PDF co lop chu
            gen.append({"plant_id": r["plant_id"], "frequency": "year", "period_start": "%d-01-01" % r["year"], "period_end": "%d-12-31" % r["year"],
                        "generation_gwh": r["value"], "kind": r["kind"], "status": "actual", "mtd_gwh": None, "qtd_gwh": None, "ytd_gwh": None,
                        "plan_gwh": r.get("plan"), "qc_gwh": None, "orig_value": r["value"], "orig_unit": r.get("orig_unit", "triệu kWh"), "source_id": sid})
            byk[key] = r["value"]
            if r.get("plan") is not None:
                plan.append({"plant_id": r["plant_id"], "year": r["year"], "kind": r["kind"], "plan_gwh": r["plan"], "plan_revenue_vnd": None,
                             "version": "không rõ", "source_id": sid})
        for note in man.get("notes", []):
            issues.append({"level": "info", "text": note})

    # ---- (3) giai trinh (OCR) -> quy / 6T / nam toan cong ty
    gts, gi = gt_records(log, do_ocr)
    issues.extend(gi)
    cand = {"q": {}, "h1": {}, "fy": {}}
    skipped_old = 0
    for r in gts:
        sid = "gt-%d" % r["id"]
        add_src(sid, url=r["url"], document=r["title"], page=1, extraction_method="ocr" if r["method"] == "ocr" else "pdf_table",
                publication_date=r.get("date"), retrieved_at=now_iso(), raw_file="data/raw/hydro/vsh/docs/" + r["file"])
        kind, y, q = r["period"]
        if y < 2018:
            skipped_old += 1
            continue
        for yy, val, own in ((y, r["cur"], 1), (y - 1, r["prev"], 0)):
            key = (yy, q) if kind == "q" else (yy,)
            cand[kind].setdefault(key, []).append((own, val, sid))
    if skipped_old:
        issues.append({"level": "warn", "text": "%d giải trình CBTT của kỳ trước 2018 (OCR) KHÔNG dùng: thứ tự cột năm không xác định được, tổng 4 quý không khớp số năm BCTN (VD 2014: Σ4 quý 940,7 ≠ 674,52). File gốc vẫn lưu ở data/raw/hydro/vsh/docs." % skipped_old})
    qv, h1, fyv = {}, {}, {}
    for kind, tgt in (("q", qv), ("h1", h1), ("fy", fyv)):
        for key, cs in sorted(cand[kind].items()):
            vals = [c[1] for c in cs]
            if kind == "fy":
                tgt[key] = sorted(cs, key=lambda c: -c[0])[0]  # xac thuc bang tong 4 quy / BCTN o buoc sau
                continue
            if max(vals) - min(vals) > 0.02:
                if kind != "fy":
                    issues.append({"level": "warn", "text": "Giải trình %s %s: các nguồn OCR/công bố xung đột %s -> KHÔNG dùng (giữ trống, cần đọc tay)" % (
                        kind, key, ", ".join("%.2f(%s%s)" % (c[1], c[2], "" if c[0] else ",cùng kỳ") for c in cs))})
                continue
            best_c = sorted(cs, key=lambda c: -c[0])[0]
            tgt[key] = best_c
    for (y, q), (own, val, sid) in sorted(qv.items()):
        ps, pe = q_bounds(y, q)
        hv = h1.get((y,)) if q == 2 else None
        gen.append({"plant_id": "vsh-total", "frequency": "quarter", "period_start": ps.isoformat(), "period_end": pe.isoformat(), "generation_gwh": val,
                    "kind": "commercial", "status": "actual", "mtd_gwh": None, "qtd_gwh": None, "ytd_gwh": hv[1] if hv else None, "plan_gwh": None, "qc_gwh": None,
                    "orig_value": val, "orig_unit": "triệu kWh", "source_id": sid})
    for (y,), (own, val, sid) in sorted(fyv.items()):
        if ("vsh-total", "commercial", y) in byk:
            if abs(byk[("vsh-total", "commercial", y)] - val) > 0.02:
                issues.append({"level": "info", "text": "Năm %d: giải trình CBTT (OCR) %.2f khác BCTN thương phẩm %.2f; giữ số BCTN" % (y, val, byk[("vsh-total", "commercial", y)])})
            continue
        qs = [qv.get((y, q)) for q in (1, 2, 3, 4)]
        if all(qs) and abs(sum(x[1] for x in qs) - val) <= 0.15:
            gen.append({"plant_id": "vsh-total", "frequency": "year", "period_start": "%d-01-01" % y, "period_end": "%d-12-31" % y, "generation_gwh": val,
                        "kind": "commercial", "status": "actual", "mtd_gwh": None, "qtd_gwh": None, "ytd_gwh": None, "plan_gwh": None, "qc_gwh": None,
                        "orig_value": val, "orig_unit": "triệu kWh", "source_id": sid})
            byk[("vsh-total", "commercial", y)] = val
        else:
            issues.append({"level": "info", "text": "Năm %d: số năm đọc OCR từ giải trình (%.2f, %s) không khớp tổng 4 quý/không đủ quý -> không dùng" % (y, val, sid)})
    for y in sorted({k[0] for k in qv}):
        qs = [qv.get((y, q)) for q in (1, 2, 3, 4)]
        if all(qs):
            ssum = sum(x[1] for x in qs)
            ref = byk.get(("vsh-total", "commercial", y))
            refg = byk.get(("vsh-total", "generated", y))
            if ref is not None:
                dd = ssum - ref
                issues.append({"level": "info" if abs(dd) < 0.5 else "warn",
                               "text": "Đối chiếu %d: tổng 4 quý (giải trình CBTT) = %.2f; BCTN thương phẩm = %.2f (lệch %.2f)%s" % (
                                   y, ssum, ref, dd, "; BCTN sản xuất = %.2f" % refg if refg else "")})
        if (y,) in h1 and qv.get((y, 1)) and qv.get((y, 2)):
            ssum = qv[(y, 1)][1] + qv[(y, 2)][1]
            if abs(ssum - h1[(y,)][1]) > 0.03:
                issues.append({"level": "warn", "text": "%d: Q1+Q2 = %.2f khác 6 tháng %.2f" % (y, ssum, h1[(y,)][1])})
    for (y,), (own, val, sid) in sorted(h1.items()):
        if (y, 2) not in qv:
            issues.append({"level": "info", "text": "%d: có số 6 tháng đầu năm %.2f (%s) nhưng thiếu Q2 riêng -> không ghi dòng quý" % (y, val, sid)})

    cov = compute_coverage(gen)

    meta_issues = [
        {"level": "info", "text": "Sở hữu: PGV (EVNGENCO3) giữ 30,55% VSH (BCTN 2025, chốt 19/11/2025); REE (qua Cty TNHH Năng lượng REE) 52,58%. VSH là công ty liên kết của PGV: không cộng sản lượng VSH vào PGV."},
        {"level": "info", "text": "BCTN công bố sản lượng năm theo cụm 'Vĩnh Sơn - Sông Hinh' (gộp) và Thượng Kon Tum; sản lượng riêng Vĩnh Sơn/Sông Hinh chỉ có từ snapshot trang chủ. Các dòng vsh-vs-sh và vsh-total là tổng hợp, không cộng với dòng nhà máy."},
        {"level": "info", "text": "Mở rộng schema: plan[].kind (generated|commercial|contract_qc), plants[].aggregate_of / design_generation_gwh / note, coverage[].kind, ownership[]."},
        {"level": "warn", "text": "BCTN trước 2023 (2006-2022) chỉ đăng bằng liên kết Google Drive (không tải: nguồn ngoài website doanh nghiệp). Giải trình Q1/2025 đăng dạng .rar, không giải nén. Số 2022 lấy từ cột 'TH năm 2022' của BCTN 2023."},
        {"level": "warn", "text": "Số quý/6 tháng từ PDF scan đọc bằng OCR (Windows.Media.Ocr), chỉ nhận khi (hiện tại, cùng kỳ, chênh lệch) khớp nhau; cần đối chiếu tay nếu dùng làm kết luận."},
        {"level": "info", "text": "Không có doanh thu theo tháng/quý theo nhà máy, thủy văn (mực nước, lưu lượng), Qc theo tháng trên website; BCTN có doanh thu năm theo cụm nhưng chưa trích (định nghĩa có/không thuế phí thay đổi giữa các năm)."},
    ]
    gen.sort(key=lambda r: (r["plant_id"], r["frequency"], r["kind"], r["period_start"], r["period_end"]))
    days = [r["period_end"] for r in gen if r["frequency"] == "day"]
    doc = {"schema": 1, "source": "vsh", "tickers": ["VSH"], "retrieved_at": now_iso(), "last_data_date": max(days) if days else None,
           "plants": PLANTS, "generation": gen, "hydrology": [], "revenue": [], "plan": plan, "ownership": [EVNGENCO3, REE_HOLDER],
           "sources": sources, "coverage": cov, "issues": meta_issues + issues}
    return doc


def validate(doc):
    errs = []
    pids = {p["plant_id"] for p in doc["plants"]}
    sids = {s["source_id"] for s in doc["sources"]}
    for k in ("schema", "source", "tickers", "retrieved_at", "plants", "generation", "sources", "coverage", "issues"):
        if k not in doc:
            errs.append("thiếu khóa " + k)
    seen = set()
    for r in doc["generation"]:
        if r["plant_id"] not in pids:
            errs.append("plant lạ " + r["plant_id"])
        if r["source_id"] not in sids:
            errs.append("source lạ " + r["source_id"])
        if r["frequency"] not in ("day", "month", "quarter", "year") or r["kind"] not in ("generated", "commercial"):
            errs.append("enum sai %s" % r)
        if r["status"] not in ("actual", "plan", "provisional", "calculated_from_cumulative", "partial_mtd", "partial_qtd", "partial_ytd"):
            errs.append("status sai %s" % r["status"])
        if not isinstance(r["generation_gwh"], (int, float)) or r["generation_gwh"] < 0:
            errs.append("giá trị sai %s" % r)
        try:
            a, b = dt.date.fromisoformat(r["period_start"]), dt.date.fromisoformat(r["period_end"])
            if b < a:
                errs.append("kỳ ngược " + str(r))
        except Exception:
            errs.append("ngày sai %s" % r)
        k = (r["plant_id"], r["frequency"], r["kind"], r["period_start"], r["period_end"], r["source_id"])
        if k in seen:
            errs.append("trùng " + str(k))
        seen.add(k)
    for r in doc["plan"]:
        if r["plant_id"] not in pids or r["source_id"] not in sids:
            errs.append("plan tham chiếu sai %s" % r)
    return errs


def merge_docs(base, new, new_has_docs):
    """Gop `new` vao `base` (khong xoa lich su). Khoa: generation (plant_id, frequency, kind, period_start);
    plan (plant_id, year, kind); sources theo source_id. So moi ghi de so cu cung khoa."""
    if not base:
        return new
    out = dict(base)
    gen = {(r["plant_id"], r["frequency"], r["kind"], r["period_start"]): r for r in base.get("generation", [])}
    for r in new["generation"]:
        gen[(r["plant_id"], r["frequency"], r["kind"], r["period_start"])] = r
    out["generation"] = sorted(gen.values(), key=lambda r: (r["plant_id"], r["frequency"], r["kind"], r["period_start"], r["period_end"]))
    pl = {(r["plant_id"], r["year"], r.get("kind")): r for r in base.get("plan", [])}
    for r in new["plan"]:
        pl[(r["plant_id"], r["year"], r.get("kind"))] = r
    out["plan"] = sorted(pl.values(), key=lambda r: (r["year"], r["plant_id"], r.get("kind") or ""))
    src = {r["source_id"]: r for r in base.get("sources", [])}
    for r in new["sources"]:
        src[r["source_id"]] = r
    out["sources"] = sorted(src.values(), key=lambda r: r["source_id"])
    pls = {r["plant_id"]: r for r in base.get("plants", [])}
    for r in new["plants"]:
        pls[r["plant_id"]] = r
    out["plants"] = list(pls.values())
    out["ownership"] = new.get("ownership") or base.get("ownership", [])
    # issues: neu lan chay nay co day du tai lieu (raw) thi issues moi la chuan; neu khong giu issues cu
    if new_has_docs:
        out["issues"] = new["issues"]
    else:
        seen = {i["text"] for i in base.get("issues", [])}
        out["issues"] = list(base.get("issues", [])) + [i for i in new["issues"] if i["text"] not in seen]
    out["hydrology"] = base.get("hydrology", [])
    out["revenue"] = base.get("revenue", [])
    out["retrieved_at"] = new["retrieved_at"]
    return out


def postprocess(doc):
    """Phan phu thuoc toan bo lich su: coverage, last_data_date, canh bao cong suat/ngay."""
    doc["coverage"] = compute_coverage(doc["generation"])
    days = [r["period_end"] for r in doc["generation"] if r["frequency"] == "day"]
    doc["last_data_date"] = max(days) if days else None
    doc["issues"] = [i for i in doc["issues"] if not i["text"].startswith("[auto]")]
    cap = {p["plant_id"]: p["installed_capacity_mw"] for p in doc["plants"]}
    for pid in ("vsh-vinh-son", "vsh-song-hinh", "vsh-thuong-kon-tum"):
        over = [(r["generation_gwh"] / (cap[pid] * 24 / 1000.0), r["period_start"], r["generation_gwh"]) for r in doc["generation"]
                if r["plant_id"] == pid and r["frequency"] == "day" and r["generation_gwh"] > cap[pid] * 24 / 1000.0 * 1.0005]
        if over:
            mx = max(over)
            doc["issues"].append({"level": "warn", "text": "[auto] %s: %d ngày có sản lượng > công suất lắp đặt %d MW x 24h; lớn nhất %.3f GWh ngày %s (%.1f%% công suất). "
                                  "Giữ số gốc; có thể công suất công bố thấp hơn thực tế/đo đầu cực." % (pid, len(over), cap[pid], mx[2], mx[1], mx[0] * 100)})
    if days:
        d0 = min(days)
        doc["issues"].append({"level": "info", "text": "[auto] Trang chủ chỉ hiển thị 1 ngày gần nhất (trễ ~1 ngày), không có tham số lịch sử (?date/?thang/?nam bị bỏ qua). "
                              "Lịch sử ngày/tháng chỉ tích lũy từ snapshot hằng ngày (bắt đầu %s); ngày chưa chạy crawler = THIẾU, không nội suy." % d0})
    return doc


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--backfill", action="store_true", help="quét toàn bộ mục CBTT/Báo cáo thường niên, tải PDF, OCR (cần Windows, dùng raw cục bộ)")
    ap.add_argument("--rebuild", "--offline", dest="rebuild", action="store_true", help="không gọi mạng, dựng lại từ raw/snapshot cục bộ rồi gộp vào vsh.json")
    ap.add_argument("--no-ocr", action="store_true")
    ap.add_argument("--ocr-bctn", action="store_true", help="OCR toàn bộ BCTN scan 2008-2015 (chậm, cache)")
    a = ap.parse_args()

    def log(level, text):
        print("[%s] %s" % (level, text), file=sys.stderr)

    try:
        if not a.rebuild:
            fn, new, p = take_snapshot()
            print("snapshot %s (%s) dữ liệu ngày %s" % (rel(fn), "mới" if new else "đã có, bỏ qua", p["date"]))
            if not NO_RAW:  # CI: bo qua PDF/OCR; chi snapshot
                for cat in ("cbtt", "bctn"):
                    sync_docs(cat, a.backfill, log)
    except SourceDown as e:
        print("LỖI NGUỒN (giữ nguyên vsh.json cũ): %s" % e, file=sys.stderr)
        return 2
    if a.ocr_bctn and not NO_RAW:
        for f in sorted(glob.glob(os.path.join(BCTN, "*.pdf"))):
            if len(pdf_text(f).strip()) < 400:
                ocr_pdf(f, log, max_pages=200, dpi=150)
    base = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else None
    try:  # raw day du (da backfill) -> issues cua lan dung nay la chuan; raw thieu/chua day du -> giu issues cu
        has_docs = len(json.load(open(os.path.join(DOCS, "_index.json"), encoding="utf-8"))) >= 50
    except Exception:
        has_docs = False
    doc = build(log, do_ocr=(not a.no_ocr) and (not NO_RAW))
    doc = merge_docs(base, doc, has_docs)
    doc = postprocess(doc)
    errs = validate(doc)
    if errs:
        print("Kiểm tra schema thất bại:\n  " + "\n  ".join(errs[:30]), file=sys.stderr)
        return 3
    if base and (len(doc["generation"]) < len(base["generation"]) or len(doc["plan"]) < len(base.get("plan", []))):
        print("Số dòng giảm sau gộp (generation %d -> %d, plan %d -> %d): KHÔNG ghi." % (
            len(base["generation"]), len(doc["generation"]), len(base.get("plan", [])), len(doc["plan"])), file=sys.stderr)
        return 3
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(doc, f, ensure_ascii=False, indent=1)
    os.replace(tmp, OUT)
    print("đã ghi %s: %d dòng generation (trước: %s), %d plan, %d nguồn" % (
        rel(OUT), len(doc["generation"]), len(base["generation"]) if base else 0, len(doc["plan"]), len(doc["sources"])))
    return 0


if __name__ == "__main__":
    sys.exit(main())
