#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Hydropower Generation Monitor - nguon "others_a": TBC, SEB, VPD, AVC, CHP.

Chay:  python scripts/hydro/fetch_others_a.py [--backfill] [--only TBC,SEB,...] [--no-pdf] [--build-only]

 * fetch  : tai trang/PDF cong khai vao data/raw/hydro/others_a/<ma>/ (resume: khong tai lai file da co,
            rate limit >=1s/request, timeout, retry backoff, UA trung tinh, khong vuot xac thuc).
 * build  : doc ban goc da tai -> data/hydro/others_a.json (SCHEMA.md). Kiem tra schema truoc khi ghi.
 Neu nguon loi tam thoi: giu nguyen du lieu cu, thoat ma 2.
Chi dung requests + bs4 (da co) va pdftotext (poppler) neu co.
"""
import argparse, datetime as dt, hashlib, json, os, re, subprocess, sys, time, html, unicodedata
from pathlib import Path
import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw" / "hydro" / "others_a"
OUT = ROOT / "data" / "hydro" / "others_a.json"
UA = {"User-Agent": "Mozilla/5.0 (compatible; research-bot; +public-data)"}
RATE = 1.1
_last = [0.0]
SESSION = requests.Session()
SESSION.headers.update(UA)
ERRORS = []


def _wait():
    d = time.time() - _last[0]
    if d < RATE:
        time.sleep(RATE - d)
    _last[0] = time.time()


def http(method, url, retries=3, **kw):
    kw.setdefault("timeout", 40)
    for i in range(retries):
        try:
            _wait()
            r = SESSION.request(method, url, **kw)
            if r.status_code in (429, 500, 502, 503, 504):
                raise requests.HTTPError(str(r.status_code))
            return r
        except Exception as e:  # noqa
            if i == retries - 1:
                ERRORS.append(f"{method} {url}: {e}")
                return None
            time.sleep(2 ** (i + 1))


def save(path: Path, content: bytes):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content)


def _pruned():
    f = RAW / "_pruned.json"
    return set(json.loads(f.read_text(encoding="utf8"))) if f.exists() else set()


PRUNED = _pruned()


def fetch_file(url, path: Path, min_size=200, **kw):
    """Tai neu chua co. Tra ve path hoac None. File da duoc don (prune) khong tai lai tru khi xoa _pruned.json."""
    if path.exists() and path.stat().st_size >= min_size:
        return path
    if str(path.relative_to(ROOT)).replace("\\", "/") in PRUNED:
        return None
    r = http("GET", url, **kw)
    if r is None or r.status_code != 200 or len(r.content) < min_size:
        return None
    save(path, r.content)
    return path


def slug(s, n=70):
    s = re.sub(r"[^0-9A-Za-z]+", "-", s)
    return s.strip("-")[:n]


def pdf_text(pdf: Path):
    """Van ban lop chu cua PDF (pymupdf; luu <pdf>.pm.txt, moi trang bat dau bang '=== PAGE n ===')."""
    txt = pdf.with_suffix(".pm.txt")
    if txt.exists():
        return txt.read_text(encoding="utf8", errors="ignore")
    try:
        import pymupdf
        doc = pymupdf.open(str(pdf))
        out = chr(10).join(f"=== PAGE {i + 1} ===" + chr(10) + pg.get_text() for i, pg in enumerate(doc))
    except Exception:
        try:
            subprocess.run(["pdftotext", "-layout", str(pdf), str(pdf.with_suffix(".txt"))], check=True, timeout=120,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            out = pdf.with_suffix(".txt").read_text(encoding="utf8", errors="ignore")
        except Exception:
            return ""
    txt.write_text(out, encoding="utf8")
    return out


_OCR_PS = r'''
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Media.Ocr.OcrEngine,Windows.Media.Ocr,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op,$type){ $t=$asTask.MakeGenericMethod($type).Invoke($null,@($op)); $t.Wait(-1)|Out-Null; $t.Result }
$engine=[Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
foreach($f in ($env:OCR_FILES -split '\|')){
  $out=[IO.Path]::ChangeExtension($f,'.ocr.txt')
  if(Test-Path $out){continue}
  $file=Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync((Resolve-Path $f).Path)) ([Windows.Storage.StorageFile])
  $stream=Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  $dec=Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bmp=Await ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $res=Await ($engine.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])
  $lines=@(); foreach($l in $res.Lines){ $lines+=$l.Text }
  [IO.File]::WriteAllText($out,($lines -join "`n"),[Text.Encoding]::UTF8)
}
'''


def ocr_pdf(pdf: Path, pages=None, dpi=150):
    """PDF anh quet -> van ban bang Windows OCR (en-US; mat dau tieng Viet, so lieu giu nguyen).
    Luu <pdf>.ocr.txt (ngan cach trang bang dong '=== PAGE n ==='). Chi chay tren Windows; khong co -> tra ve ''."""
    out = pdf.with_suffix(".ocr.txt")
    if out.exists():
        return out.read_text(encoding="utf8", errors="ignore")
    if os.name != "nt" or NO_OCR or os.environ.get("CI") or os.environ.get("HYDRO_NO_RAW"):
        return ""
    try:
        import pymupdf
    except Exception:
        return ""
    tmp = pdf.parent / ("_ocr_" + pdf.stem[-20:])
    tmp.mkdir(exist_ok=True)
    doc = pymupdf.open(str(pdf))
    idx = list(range(len(doc))) if pages is None else [p for p in pages if p < len(doc)]
    files = []
    for i in idx:
        fp = tmp / f"p{i + 1:03d}.png"
        if not fp.exists():
            doc[i].get_pixmap(dpi=dpi).save(str(fp))
        files.append(fp)
    env = dict(os.environ, OCR_FILES="|".join(str(f) for f in files))
    subprocess.run(["powershell", "-NoProfile", "-Command", _OCR_PS], env=env, capture_output=True, timeout=1800)
    parts = []
    for i, fp in zip(idx, files):
        t = fp.with_suffix(".ocr.txt")
        parts.append(f"=== PAGE {i + 1} ===\n" + (t.read_text(encoding="utf-8-sig", errors="ignore") if t.exists() else ""))
    out.write_text("\n".join(parts), encoding="utf8")
    for f in tmp.glob("*"):
        f.unlink()
    tmp.rmdir()
    return out.read_text(encoding="utf8", errors="ignore")


def doc_text(pdf: Path, ocr=True):
    """pdftotext; neu gan nhu rong (PDF quet) -> OCR."""
    t = pdf_text(pdf)
    n = max(1, t.count("=== PAGE "))
    if len(t.strip()) / n > 200 or not ocr:   # co lop chu -> dung luon; PDF quet (it chu/trang) -> OCR
        return t
    return ocr_pdf(pdf)


# ------------------------------------------------------------------ SEB
SEB_URL = "http://mientrungpid.com.vn/san-luong-thang"
SEB_F = "dnn$ctr553$ShowSanLuongThang$"


def seb_fetch(backfill):
    d = RAW / "SEB"
    today = dt.date.today()
    s = requests.Session(); s.headers.update(UA)
    first = http("GET", SEB_URL)
    if first is None:
        return
    save(d / "snapshots" / f"san-luong-thang_{today}.html", first.content)   # trang mac dinh = thang hien tai + luy ke nam
    b = BeautifulSoup(first.text, "html.parser")
    base = {i["name"]: i.get("value", "") for i in b.find_all("input") if i.get("name") and i.get("type") != "submit"}
    years = [int(o["value"]) for o in b.select(f'select[id$="ddlNam"] option')]
    ym = []
    for y in sorted(set(years + [today.year])):
        for m in range(1, 13):
            if dt.date(y, m, 1) <= today:
                ym.append((y, m))
    ym = [x for x in ym if x[0] in years]      # form chi cho chon nam co trong danh sach (hien den 2025); thang hien tai lay tu trang mac dinh
    if not backfill:
        ym = ym[-3:]
    for y, m in ym:
        f = d / f"eakrongrou_{y}-{m:02d}.html"
        # thang hien tai & thang truoc luon tai lai (so lieu ngay cap nhat)
        stale = (y, m) >= ((today.replace(day=1) - dt.timedelta(days=1)).year, (today.replace(day=1) - dt.timedelta(days=1)).month)
        if f.exists() and not stale:
            continue
        data = dict(base)
        data[SEB_F + "ddlThang"] = str(m)
        data[SEB_F + "ddlNam"] = str(y)
        data[SEB_F + "btnView"] = "Xem"
        r = http("POST", SEB_URL, data=data)
        if r is not None and r.status_code == 200 and "listView" in r.text:
            save(f, r.content)


def seb_parse():
    rows = []
    for f in sorted((RAW / "SEB").glob("eakrongrou_*.html")):
        b = BeautifulSoup(f.read_text(encoding="utf8", errors="ignore"), "html.parser")
        for tr in b.select("table.listView tr"):
            td = [x.get_text(strip=True) for x in tr.find_all("td")]
            if len(td) == 2 and re.match(r"\d\d-\d\d-\d{4}$", td[0]) and td[1].replace(".", "").isdigit():
                d, m, y = td[0].split("-")
                rows.append((f"{y}-{m}-{d}", int(td[1].replace(".", "")), f.name))
        # tong thang / nam / mua
    return rows


# ------------------------------------------------------------------ TBC
TBC = "https://thacba.vn"


def tbc_postback_pages(url, out_dir, prefix):
    """Tai trang danh sach + cac trang phan trang (ASP.NET __doPostBack)."""
    pages = []
    r = http("GET", url)
    if r is None:
        return pages
    save(out_dir / f"{prefix}_p1.html", r.content)
    pages.append(r.text)
    targets = re.findall(r"__doPostBack\(&#39;([^&]*Paging\$rptPaging\$ctl\d+\$lnkPaging)&#39;", r.text)
    for i, tg in enumerate(targets, start=2):
        f = out_dir / f"{prefix}_p{i}.html"
        if f.exists():
            pages.append(f.read_text(encoding="utf8", errors="ignore")); continue
        b = BeautifulSoup(r.text, "html.parser")
        data = {x["name"]: x.get("value", "") for x in b.find_all("input", {"type": "hidden"}) if x.get("name")}
        data["__EVENTTARGET"] = tg; data["__EVENTARGUMENT"] = ""
        rr = http("POST", url, data=data)
        if rr is not None and rr.status_code == 200:
            save(f, rr.content); pages.append(rr.text)
    return pages


def tbc_fetch(no_pdf):
    d = RAW / "TBC"
    lists = {"bctc": "/c3/pages-t/Bao-cao-tai-chinh-8-138.aspx", "bctn": "/c3/pages-t/Bao-cao-thuong-nien-8-140.aspx",
             "dhcd": "/c3/pages-c/Dai-hoi-co-dong-8-139.aspx", "tbcd": "/c3/pages-c/Thong-bao-co-dong-8-136.aspx"}
    news = {}
    for k, p in lists.items():
        for t in tbc_postback_pages(TBC + p, d / "lists", k):
            for h in re.findall(r'href=["\'](/d4/news/[^"\']+)', t):
                news[h] = k
    (d / "news_index.json").write_text(json.dumps(news, ensure_ascii=False, indent=0), encoding="utf8")
    # snapshot trang chu (san luong ngay/thang/quy/nam hien tai) - luu theo ngay
    r = http("GET", TBC + "/")
    if r is not None and r.status_code == 200:
        save(d / "snapshots" / f"home_{dt.date.today()}.html", r.content)
    # PDF BCTC TBC la anh quet (khong co lop chu) va khong chua san luong -> chi tai bao cao thuong nien + tai lieu DHCD
    for h in sorted(news, key=lambda x: (news[x] not in ("bctn", "dhcd"), x)):
        if news[h] not in ("bctn", "dhcd"):
            continue
        f = d / "news" / (h.rsplit("/", 1)[1])
        r = fetch_file(TBC + h, f)
        if not r or no_pdf:
            continue
        t = f.read_text(encoding="utf8", errors="ignore")
        for u in dict.fromkeys(re.findall(r"(?i)(/userfile/[^\"'\s<>]+?\.(?:pdf|xlsx?|docx?))", t)):
            if re.search(r"(?i)(quater|quarter|separate|consolidated|annual-report|english|-EN-|tieng-anh)", u):
                continue
            fetch_file(TBC + requests.utils.quote(u, safe="/:%-_.~"), d / "pdf" / (h.rsplit("/", 1)[1].split(".")[0][-12:] + "__" + u.rsplit("/", 1)[1]), min_size=1000)


# ------------------------------------------------------------------ CHP
CHP = "https://chp.vn"


def chp_ir_items():
    f = RAW / "CHP" / "QuanHeCoDong.aspx"
    t = f.read_text(encoding="utf8", errors="ignore")
    tabs = [(m.group(1), m.start()) for m in re.finditer(r'id="(tab3-\d)"', t)] + [("end", len(t))]
    names = {"tab3-2": "cbtt", "tab3-3": "nghiquyet", "tab3-4": "dhcd", "tab3-5": "baocao", "tab3-6": "bieumau"}
    out = []
    for (n, a), (_, b) in zip(tabs, tabs[1:]):
        for m in re.finditer(r"<a href='([^']+)'[^>]*>.*?<h5>(.*?)</h5>\s*<i>(.*?)</i>", t[a:b], re.S):
            dd = re.search(r"(\d\d)/(\d\d)/(\d{4})", m.group(3))
            out.append({"tab": names.get(n, n), "date": f"{dd.group(3)}-{dd.group(2)}-{dd.group(1)}" if dd else None,
                        "title": html.unescape(re.sub(r"\s+", " ", m.group(2))).strip(), "href": m.group(1).replace("../", "/")})
    return out


def chp_fetch(no_pdf):
    d = RAW / "CHP"
    fetch_file(CHP + "/QuanHeCoDong.aspx", d / "QuanHeCoDong.aspx", min_size=1000) if not (d / "QuanHeCoDong.aspx").exists() else None
    # QuanHeCoDong luon tai lai de lay muc moi
    r = http("GET", CHP + "/QuanHeCoDong.aspx")
    if r is not None and r.status_code == 200:
        save(d / "QuanHeCoDong.aspx", r.content)
    # snapshot san xuat
    r = http("GET", CHP + "/SanXuat.aspx")
    if r is not None and r.status_code == 200:
        save(d / "snapshots" / f"SanXuat_{dt.date.today()}.html", r.content)
    items = chp_ir_items()
    (d / "ir_index.json").write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding="utf8")
    if no_pdf:
        return
    for it in items:
        if it["tab"] not in ("baocao", "dhcd", "cbtt"):
            continue
        if re.search(r"(?i)(tiếng anh|english|giấy|cổ tức|nhân sự|ứng cử|bầu|điều lệ|chốt|đăng ký)", it["title"]) and not re.search(r"(?i)(báo cáo|tài liệu)", it["title"]):
            continue
        fn = f'{it["date"]}_{slug(it["title"], 50)}_{it["href"].rsplit("/",1)[1][:8]}.pdf'
        fetch_file(CHP + it["href"], d / "pdf" / fn, min_size=1000)
    # tin tuc san xuat kinh doanh
    for page in range(1, 40):
        break  # danh sach tin phan trang bang postback; xu ly rieng neu can


# ------------------------------------------------------------------ VPD
VPD_API = "https://api.vnpd.vn/api/services/app/Slug/SearchNews"
VPD_CATS = {793: "bao-cao-thuong-nien", 795: "dhcd", 797: "cbtt", 803: "bctc-nam-giuaniendo", 804: "bctc-quy"}


def vpd_fetch(no_pdf):
    d = RAW / "VPD"
    H = {"Accept-Language": "vi"}
    allitems = {}
    for cid, nm in VPD_CATS.items():
        skip = 0
        while True:
            r = http("POST", VPD_API, headers=H, json={"categoryInfoId": cid, "listCategoryInfoId": [], "categorySlug": "", "filter": "",
                                                       "sorting": "", "skipCount": skip, "maxResultCount": 50})
            if r is None or r.status_code != 200:
                break
            j = (r.json() or {}).get("result") or {}
            its = j.get("items") or []
            for it in its:
                n = it["newsInfo"]
                allitems[it["id"]] = {"id": it["id"], "cat": nm, "date": (n.get("postDate") or "")[:10], "title": (n.get("title") or "").strip(),
                                      "html": n.get("fullDescribe") or ""}
            skip += 50
            if skip >= j.get("totalCount", 0) or not its:
                break
    save(d / "news_index.json", json.dumps(list(allitems.values()), ensure_ascii=False, indent=1).encode("utf8"))
    if no_pdf:
        return
    for it in allitems.values():
        if it["cat"] not in ("bao-cao-thuong-nien", "bctc-nam-giuaniendo", "dhcd"):
            continue
        for a in BeautifulSoup(it["html"], "html.parser").find_all("a", href=True):
            u = a["href"]; label = a.get_text(strip=True)
            if re.search(r"(?i)english|tiếng anh|\bEN\b", label):
                continue
            m = re.search(r"drive\.google\.com/file/d/([\w-]+)", u)
            if m:
                u = f"https://drive.google.com/uc?export=download&id={m.group(1)}"
                fn = f'{it["date"]}_{it["id"]}_{m.group(1)[:8]}.pdf'
            elif re.search(r"\.(pdf|docx?|xlsx?)($|\?)", u, re.I):
                fn = f'{it["date"]}_{it["id"]}_{slug(u.rsplit("/",1)[1].split("?")[0],40)}'
            else:
                continue
            p = fetch_file(u, d / "pdf" / fn, min_size=2000)
            if p and p.read_bytes()[:5] != b"%PDF-" and p.read_bytes()[:4] != b"Rar!" and b"<html" in p.read_bytes()[:500].lower():
                p.unlink()  # trang xac nhan cua Drive (file lon) -> thu duong tai truc tiep
                p = None
            if p is None and "drive.google.com" in u:
                gid = re.search(r"id=([\w-]+)", u).group(1)
                p = fetch_file(f"https://drive.usercontent.google.com/download?id={gid}&export=download&confirm=t", d / "pdf" / fn, min_size=2000)
            if p and p.read_bytes()[:5] != b"%PDF-" and not fn.endswith((".docx", ".xlsx", ".doc", ".xls")):
                p.rename(p.with_suffix(".bad"))


# ------------------------------------------------------------------ AVC
AVC = "https://avuong.com/wp-json/wp/v2/posts"


def avc_fetch(no_pdf):
    d = RAW / "AVC"
    posts = {}
    for cat in (267, 8):
        p = 1
        while True:
            r = http("GET", AVC, params={"categories": cat, "per_page": 100, "page": p})
            if r is None or r.status_code != 200:
                break
            j = r.json()
            for x in j:
                posts[x["id"]] = x
            if len(j) < 100:
                break
            p += 1
    # bai viet nhac toi san luong (hoat dong dieu hanh / tin don vi)
    for q in ("sản lượng", "sản xuất kinh doanh", "kết quả", "tổng kết"):
        r = http("GET", AVC, params={"search": q, "per_page": 100})
        if r is not None and r.status_code == 200:
            for x in r.json():
                posts[x["id"]] = x
    save(d / "wp_posts.json", json.dumps(sorted(posts.values(), key=lambda x: x["date"]), ensure_ascii=False).encode("utf8"))
    if no_pdf:
        return
    from urllib.parse import urljoin, unquote
    for x in sorted(posts.values(), key=lambda x: x["date"]):
        title = html.unescape(re.sub(r"<[^>]+>", "", x["title"]["rendered"]))
        if re.search(r"(?i)(cổ tức|chi trả|điều lệ|quy chế|thay đổi|nhân sự|mời họp|chốt danh sách|đăng ký|Đảng|tuyên truyền|Nghị định|hiến máu)", title) and not re.search(r"(?i)(báo cáo|tài liệu|giải trình|tình hình hoạt động)", title):
            continue
        for u in re.findall(r"href=[\"']([^\"']+\.(?:pdf|PDF|docx?|xlsx?))", x["content"]["rendered"]):
            u = urljoin("https://avuong.com/", u)
            fetch_file(u, d / "pdf" / f'{x["date"][:10]}_{x["id"]}_{slug(unquote(u.rsplit("/",1)[1]),50)}', min_size=1000)


# ================================================================== BUILD
# Chuan hoa -> data/hydro/others_a.json (SCHEMA.md). Moi so lieu "thu cong" (curated) deu duoc KIEM TRA lai bang cach
# tim cac chuoi so goc trong van ban (lop chu PDF hoac OCR) cua tai lieu da tai; khong khop -> bo dong + ghi issues.

NOW = dt.datetime.now(dt.timezone(dt.timedelta(hours=7))).isoformat(timespec="seconds")
_TXT = {}


class Ctx:
    def __init__(self):
        self.sources, self.plants, self.gen, self.hyd, self.plan, self.issues = [], {}, [], [], [], []
        self._sid = {}

    def src(self, url, document, method, page=None, pub=None, raw=None):
        key = (url, document, page, raw)
        if key not in self._sid:
            sid = f"s{len(self.sources) + 1}"
            self._sid[key] = sid
            self.sources.append({"source_id": sid, "url": url, "document": document, "page": page, "extraction_method": method,
                                 "publication_date": pub, "retrieved_at": NOW, "raw_file": raw})
        return self._sid[key]

    def plant(self, pid, name, owner, mw, cap_src, prov="", river="", cod=None, status="operating", own=None, aliases=None):
        self.plants[pid] = {"plant_id": pid, "name": name, "aliases": aliases or [], "owner_ticker": owner, "economic_ownership_pct": own,
                            "installed_capacity_mw": mw, "capacity_source": cap_src, "province": prov, "river_basin": river, "cod": cod, "status": status}

    def issue(self, level, text):
        self.issues.append({"level": level, "text": text})

    def add(self, pid, freq, a, b, gwh, kind, status, ov, ou, sid, plan=None, ytd=None, mtd=None, qtd=None):
        self.gen.append({"plant_id": pid, "frequency": freq, "period_start": a, "period_end": b,
                         "generation_gwh": None if gwh is None else round(gwh, 6), "kind": kind, "status": status,
                         "mtd_gwh": None if mtd is None else round(mtd, 6), "qtd_gwh": None if qtd is None else round(qtd, 6),
                         "ytd_gwh": None if ytd is None else round(ytd, 6), "plan_gwh": plan, "qc_gwh": None,
                         "orig_value": ov, "orig_unit": ou, "source_id": sid})


def rel(p):
    return str(Path(p).resolve().relative_to(ROOT)).replace("\\", "/")


def find_doc(d: Path, sub):
    c = [p for p in d.glob("*") if sub in p.name and p.is_file() and not p.name.endswith((".txt", ".bad", ".png"))]
    return sorted(c, key=lambda p: len(p.name))[0] if c else None


def pages_of(p: Path):
    if p in _TXT:
        return _TXT[p]
    pg = {}
    texts = [pdf_text(p)]
    oc = p.with_suffix(".ocr.txt")
    if oc.exists():
        texts.append(oc.read_text(encoding="utf8", errors="ignore"))      # gop lop chu + OCR (trang quet lan trang co chu)
    elif is_scanned(p):
        texts.append(doc_text(p))                                          # PDF quet chua OCR -> OCR
    for t_ in texts:
        parts = re.split(r"=== PAGE (\d+) ===", t_)
        for i in range(1, len(parts), 2):
            pg[int(parts[i])] = pg.get(int(parts[i]), "") + chr(10) + parts[i + 1]
        if len(parts) == 1 and t_.strip():
            pg[1] = pg.get(1, "") + chr(10) + t_
    _TXT[p] = pg or {1: ""}
    return _TXT[p]


def is_scanned(p: Path):
    t = pdf_text(p)
    return len(t.strip()) / max(1, t.count("=== PAGE ")) <= 200


def verify(p, tokens):
    """Trang dau tien chua DU cac chuoi so goc; None neu khong co."""
    if p is None:
        return None
    for n, t in pages_of(p).items():
        flat = unicodedata.normalize("NFC", re.sub(r"\s+", " ", t))
        if all(unicodedata.normalize("NFC", tok) in flat for tok in tokens):
            return n
    return None


def num(s):
    """Doi so theo quy uoc VN/ban dich: '1.038,622' '341,77' '12.952.030' '341.77'."""
    s = s.strip()
    if "," in s and "." in s:
        return float(s.replace(".", "").replace(",", "."))
    if "," in s:
        return float(s.replace(",", "."))
    if s.count(".") > 1:
        return float(s.replace(".", ""))
    return float(s)


def curated(cx, ticker, d, doc_sub, tokens, rows, url, docname, pub):
    """rows: (plant_id, year, kind, status, value_str, unit, freq). Chi ghi khi chuoi so goc co trong tai lieu."""
    p = find_doc(d, doc_sub)
    pg = verify(p, tokens)
    if p is None or pg is None:
        cx.issue("error", f"[{ticker}] bo qua {docname}: " + ("khong thay file " + doc_sub if p is None else f"khong khop chuoi so goc {tokens}"))
        return
    method = "ocr" if is_scanned(p) else "pdf_table"
    sid = cx.src(url, docname, method, pg, pub, rel(p))
    for pid, y, kind, st, v, unit, freq in rows:
        val = num(v)
        gwh = val / 1e6 if unit == "kWh" else val
        ov = int(val) if unit == "kWh" else val
        cx.add(pid, freq, f"{y}-01-01", f"{y}-12-31", gwh, kind, st, ov, unit, sid)


# ------------------------------------------------------------------ SEB build
def seb_build(cx):
    d = RAW / "SEB"
    pid = "seb-ea-krong-rou"
    gt = d / "du-an-dau-tu_nmtd-EaKrong-Rou.html"
    sid_gt = cx.src("http://mientrungpid.com.vn/du-an-dau-tu/nmtd-EaKrong-Rou", "Trang giới thiệu NMTĐ Ea Krông Rou / Trà Xom (mientrungpid.com.vn)",
                    "html_parser", None, None, rel(gt) if gt.exists() else None)
    cx.plant(pid, "Thủy điện Ea Krông Rou", "SEB", 28, sid_gt, "Khánh Hòa (xã Ninh Tây, Ninh Hòa)", "", "2007-05-10", own=100.0, aliases=["Ea-Krông Rou"])
    cx.plant("seb-tra-xom", "Thủy điện Trà Xom", "SEB", 20, sid_gt, "Bình Định (xã Vĩnh Sơn, Vĩnh Thạnh)", "", None, own=None, aliases=["Trà Xom"])
    cx.issue("info", "[SEB] CTCP Đầu tư và Phát triển Điện Miền Trung (HNX: SEB), website mientrungpid.com.vn. Ea Krông Rou 2x14 MW (tổ máy 1 hòa lưới 10/05/2007, tổ máy 2 06/06/2007); Trà Xom 2x10 MW do CTCP Thủy điện Trà Xom (công ty CON) quản lý. Tỷ lệ sở hữu Trà Xom ~69,8% chỉ thấy trên Simplize (web), CHƯA có tài liệu gốc -> economic_ownership_pct=null, cần xác minh bằng BCTC hợp nhất SEB (HNX). COD Trà Xom và tên sông/lưu vực: trang công ty không ghi -> null/để trống.")
    cx.issue("info", "[SEB] Sản lượng Trà Xom KHÔNG có trên website (trang 'Sản lượng tháng' chỉ có NMTĐ Ea Krông Rou); số Trà Xom chỉ có trong BCTC/báo cáo thường niên đăng trên HNX (chưa truy xuất). Trang IR của công ty chỉ có BCTC tới quý 3/2020.")
    daily, monthly = {}, {}
    snap = None
    files = sorted(d.glob("eakrongrou_*.html")) + sorted((d / "snapshots").glob("san-luong-thang_*.html"))
    for f in files:
        t = f.read_text(encoding="utf8", errors="ignore")
        b = BeautifulSoup(t, "html.parser")
        ym = re.search(r"eakrongrou_(\d{4})-(\d\d)", f.name)
        y, m = (int(ym.group(1)), int(ym.group(2))) if ym else (None, None)
        sid = cx.src(SEB_URL, "Sản lượng tháng NMTĐ Ea Krông Rou (form POST tháng/năm)", "form_post", None, None, rel(f))
        rows = []
        for tr in b.select("table.listView tr"):
            td = [x.get_text(strip=True) for x in tr.find_all("td")]
            if len(td) == 2 and re.match(r"\d\d-\d\d-\d{4}$", td[0]) and td[1].replace(".", "").isdigit():
                dd, mm, yy = td[0].split("-")
                rows.append((int(yy), int(mm), int(dd), int(td[1].replace(".", ""))))
        if y is None and rows:
            y, m = rows[0][0], rows[0][1]
        rows = [r for r in rows if (r[0], r[1]) == (y, m)]   # thang chua co du lieu -> form tra ve trang mac dinh (thang hien tai) -> loai
        txt = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t))
        mt = re.search(r"T.ng s.n l..ng th.ng:\s*([\d.,]+)", txt)
        yt = re.search(r"T.ng s.n l..ng n.m:\s*([\d.,]+)", txt)
        mtd_pub = int(re.sub(r"[.,]", "", mt.group(1))) if mt else None
        ytd_pub = int(re.sub(r"[.,]", "", yt.group(1))) if yt else None
        if not rows:
            continue
        last_day = (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)).day
        nz = [r for r in rows if r[3] > 0]
        if len(nz) == 1 and mtd_pub == nz[0][3] and nz[0][3] > 2_000_000:
            # thang chi co 1 so lon (= tong thang) o ngay cuoi thang, cac ngay khac = 0 hoac vang -> la tong thang, khong phai so ngay
            rows = nz
            if len(rows) != 1 or len(b.select("table.listView tr")) > 3:
                cx.issue("warn", f"[SEB] {y}-{m:02d}: các ngày khác = 0 và số ngày cuối tháng ({nz[0][3]:,} kWh) = tổng tháng -> coi là chỉ có tổng tháng (frequency=month), KHÔNG dùng các số 0 làm số ngày.")
            if (y, m) == (2015, 9):
                cx.issue("warn", f"[SEB] 09/2015: trang chỉ có 1 bản ghi 30-09-2015 = {rows[0][3]:,} kWh (43,3 GWh) trong khi 10/2015 = 8,1 GWh và 'tổng năm 2015' = đúng tổng 4 tháng 9-12 (64,4 GWh): nghi là lũy kế nhiều tháng chứ không phải riêng tháng 9 -> KHÔNG ghi vào generation, cần xác minh kỳ/đơn vị.")
                continue
            monthly[(y, m)] = (rows[0][3], sid, "single")
            continue
        for yy, mm, dd, v in rows:
            daily[(yy, mm, dd)] = (v, sid)
        s_days = sum(r[3] for r in rows)
        if mtd_pub is not None and mtd_pub != s_days:
            cx.issue("warn", f"[SEB] {y}-{m:02d}: tổng tháng trang công bố {mtd_pub:,} kWh khác tổng các ngày {s_days:,} kWh.")
        cur = not ym
        monthly[(y, m)] = (mtd_pub if mtd_pub is not None else s_days, sid, "current" if cur else "full", rows[-1][2])
        if cur:
            snap = (y, m, rows[-1][2], ytd_pub, sid)
            rain = re.search(r"L..ng m.a \(mm\) Ng.y ([\d ]+?) Th.ng ([\d ]+?) N.m ([\d ]+?) ", txt)
            if rain:
                cx.hyd.append({"plant_id": pid, "observation_date": f"{y}-{m:02d}-{rows[-1][2]:02d}", "upstream_level_m": None, "downstream_level_m": None,
                               "inflow_m3s": None, "turbine_flow_m3s": None, "spill_flow_m3s": None, "total_discharge_m3s": None,
                               "rainfall_mm": float(rain.group(1).replace(" ", "")), "operating_capacity_mw": None, "source_id": sid})
                cx.issue("info", f"[SEB] Trang ghi lượng mưa tại Ea Krông Rou: ngày={rain.group(1)} mm, tháng={rain.group(2)} mm, năm={rain.group(3).replace(' ', '')} mm (chỉ snapshot hiện tại; chỉ lưu mưa ngày vào hydrology, không có lịch sử mưa).")
    bad = []
    for (yy, mm, dd), (v, sid) in sorted(daily.items()):
        ds = f"{yy}-{mm:02d}-{dd:02d}"
        over = v / 1e6 > 28 * 24 / 1000 * 1.02          # > 102% cong suat lap may x 24h: khong kha thi cho 1 ngay
        if over:
            bad.append((ds, v))
        cx.add(pid, "day", ds, ds, v / 1e6, "generated", "provisional" if over else "actual", v, "kWh", sid)
    if bad:
        cx.issue("warn", "[SEB] Ngày có sản lượng vượt công suất khả thi (28 MW x 24h = 672.000 kWh; ngưỡng 102%) -> giữ số gốc, đánh status=provisional, có thể là số dồn nhiều ngày nhập một lần: " + "; ".join(f"{a}={b:,} kWh" for a, b in bad) + ". Một số tháng khô có chuỗi ngày = 0 liên tiếp rồi một ngày dồn (vd 01/2021: 11 ngày đầu = 0, 12/01 = 3.447.720 kWh) -> số 0 là 'chưa cập nhật' hoặc dừng máy, không xác định được; KHÔNG sửa. Tổng THÁNG vẫn khớp tổng các ngày.")
    for (y, m), val in sorted(monthly.items()):
        v, sid = val[0], val[1]
        a = f"{y}-{m:02d}-01"
        e = (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)).isoformat()
        if val[2] == "current":
            cx.add(pid, "month", a, f"{y}-{m:02d}-{val[3]:02d}", v / 1e6, "generated", "partial_mtd", v, "kWh", sid, mtd=v / 1e6)
        else:
            cx.add(pid, "month", a, e, v / 1e6, "generated", "actual", v, "kWh", sid)
    if snap and snap[3]:
        y, m, dd, ytd, sid = snap
        cx.add(pid, "year", f"{y}-01-01", f"{y}-{m:02d}-{dd:02d}", ytd / 1e6, "generated", "partial_ytd", ytd, "kWh", sid, ytd=ytd / 1e6)
        cx.issue("warn", f"[SEB] 2026: form chỉ cho chọn năm tới 2025 nên KHÔNG truy xuất được tháng 01-11/2026; chỉ có lũy kế năm {ytd:,} kWh tới {y}-{m:02d}-{dd:02d} (partial_ytd) và tháng hiện tại. Không chia lũy kế ra tháng. Chạy script định kỳ để lưu snapshot hằng ngày.")
    cx.issue("info", "[SEB] Ea Krông Rou: số NGÀY từ 11/2015 tới 12/2025 (+ tháng hiện tại); 10/2015, 01/2016, 02/2016 chỉ có 1 bản ghi tổng tháng -> ghi frequency=month; đã đối chiếu tổng tháng trang công bố = tổng các ngày. Kind = 'generated' (trang ghi 'Sản lượng', không nói rõ phát hay thương phẩm -> cần xác minh).")
    cx.issue("info", "[SEB] Kiểm tra công suất: ngày lớn nhất ~0,6 GWh < 28 MW x 24h = 0,672 GWh (khả thi).")


# ------------------------------------------------------------------ TBC build
def tbc_build(cx):
    d = RAW / "TBC" / "pdf"
    U = "https://thacba.vn"
    base = U + "/c3/pages-t/Bao-cao-thuong-nien-8-140.aspx"
    cap = find_doc(d, "VN%5D-TBC_BCTN-2025")
    sid_cap = cx.src(base, "Báo cáo thường niên TBC 2025 (thông tin chung, công ty con/liên kết)", "pdf_table", 12, "2026-04-01", rel(cap) if cap else None)
    cx.plant("tbc-thac-ba", "Thủy điện Thác Bà", "TBC", 120, sid_cap, "Lào Cai (xã Thác Bà; trước 07/2025 thuộc Yên Bái)", "Sông Chảy", None, own=100.0, aliases=["Thac Ba"])
    cx.plant("mhp-muong-hum-ban-xeo", "Cụm thủy điện Mường Hum - Bản Xèo (MHP)", "TBC", 34.8, sid_cap, "Lào Cai (xã Bản Xèo, Bát Xát)", "", None, own=50.94, aliases=["Mường Hum", "Bản Xèo", "MHP"])
    cx.plant("tbc-thac-ba-2", "Thủy điện Thác Bà 2", "TBC", 18.9, sid_cap, "Lào Cai (xã Thác Bà)", "Sông Chảy", "2025-04-03", own=49.0, aliases=["TBC2"])
    cx.issue("info", "[TBC] CTCP Thủy điện Thác Bà, niêm yết HOSE (mã TBC, từ 10/2009), website thacba.vn. Công suất Mường Hum 32 MW + Bản Xèo 2,8 MW = 34,8 MW; báo cáo chỉ công bố sản lượng GỘP cụm MHP -> một plant 'mhp-muong-hum-ban-xeo'. COD Thác Bà: tháng 10/1971 (tổ máy 1; chỉ có tháng) -> cod=null; COD Mường Hum/Bản Xèo và sông của cụm MHP: AR không ghi -> null/để trống. Thác Bà 2: phát điện thương mại 03/04/2025, công suất thiết kế 18,9 MW (AR 2025).")
    cx.issue("warn", "[TBC] QUYỀN SỞ HỮU / KHÔNG CỘNG TRÙNG: TBC (Thác Bà 120 MW) có công ty CON CTCP Thủy điện Mường Hum (MHP; 50,94% biểu quyết = vốn góp 258,9/508,2 tỷ; AR 2025). Sản lượng 'hợp nhất' của TBC = Thác Bà + MHP (2025: 484,04 + 175,86 = 659,90 GWh): dashboard phải dùng số TỪNG NHÀ MÁY, không cộng thêm MHP lần nữa. MHP chỉ được hợp nhất từ T11/2019 (AR 2019: T11-T12/2019 = 11,20 GWh sản xuất / 11,01 giao nhận; không ghi thành năm). CTCP Đầu tư Thủy điện Thác Bà 2 là công ty LIÊN KẾT (49%), KHÔNG hợp nhất sản lượng; chưa tìm thấy số sản lượng riêng (AR 2025 chỉ nói vượt 37% kế hoạch).")
    cx.issue("info", "[TBC] THÁC BÀ / PLEIKRONG: đã quét toàn bộ báo cáo thường niên 2014-2025 và tài liệu ĐHĐCĐ đã tải: KHÔNG có chuỗi 'Pleikrong'; TBC chỉ có công ty con MHP và liên kết Thác Bà 2 -> TBC không liên quan Pleikrong (kết luận từ tài liệu công ty, chưa đối chiếu nguồn ngoài).")
    TB, MH = "tbc-thac-ba", "mhp-muong-hum-ban-xeo"

    def R(pid, y, kind, v):
        return (pid, y, kind, "actual", v, "triệu kWh", "year")
    T = [
        ("10042015150716", ["390,3", "385,7", "391,5", "384,9"], [R(TB, 2013, "generated", "390,3"), R(TB, 2013, "commercial", "385,7"), R(TB, 2014, "generated", "391,5"), R(TB, 2014, "commercial", "384,9")], "BCTN 2014 (1 số lẻ)", "2015-04"),
        ("2016-8-2177__Bao%20cao%20thuong%20nien", ["341.77", "336.71", "304.40", "299.95"], [R(TB, 2015, "generated", "341.77"), R(TB, 2015, "commercial", "336.71"), R(TB, 2016, "generated", "304.40"), R(TB, 2016, "commercial", "299.95")], "BCTN 2016", "2017-03"),
        ("2017--8-2252__Bao%20cao%20thuong%20nien%202017", ["490,98", "485,33"], [R(TB, 2017, "generated", "490,98"), R(TB, 2017, "commercial", "485,33")], "BCTN 2017", "2018-03"),
        ("2018-8-2316__Bao-cao-thuong-nien-TBC-2018", ["tr.kWh", "445", "440", "395"], [R(TB, 2018, "generated", "445"), R(TB, 2018, "commercial", "440")], "BCTN 2018 (bảng in số nguyên)", "2019-03"),
        ("2019-8-2372__Bao-cao-thuong-nien-nam-2019", ["319,71", "316,27", "11,20", "11,01"], [R(TB, 2019, "generated", "319,71"), R(TB, 2019, "commercial", "316,27")], "BCTN 2019", "2020-03"),
        ("2020-8-3423__TBC-BCTN-07", ["388,94", "385,09", "163,03", "160,22"], [R(TB, 2020, "generated", "388,94"), R(TB, 2020, "commercial", "385,09"), R(MH, 2020, "generated", "163,03"), R(MH, 2020, "commercial", "160,22")], "BCTN 2020", "2021-04"),
        ("2021-8-3473__BCTN_TBC-2021", ["340,81", "337,32", "164,71", "160,19"], [R(TB, 2021, "generated", "340,81"), R(TB, 2021, "commercial", "337,32"), R(MH, 2021, "generated", "164,71"), R(MH, 2021, "commercial", "160,19")], "BCTN 2021", "2022-03"),
        ("2022-8-3523__BCTN-TBC-2022", ["408,83", "404,99", "185,94", "180,91"], [R(TB, 2022, "generated", "408,83"), R(TB, 2022, "commercial", "404,99"), R(MH, 2022, "generated", "185,94"), R(MH, 2022, "commercial", "180,91")], "BCTN 2022", "2023-04"),
        ("2023-8-3579__20240328---TBC---Bao-cao-thuong-nien-2023", ["306,33", "303,14", "137,18", "133,42"], [R(TB, 2023, "generated", "306,33"), R(TB, 2023, "commercial", "303,14"), R(MH, 2023, "generated", "137,18"), R(MH, 2023, "commercial", "133,42")], "BCTN 2023", "2024-03"),
        ("2024-8-3658__2-20250408083028240", ["413,61", "409,61", "152,36", "148,19"], [R(TB, 2024, "generated", "413,61"), R(TB, 2024, "commercial", "409,61"), R(MH, 2024, "generated", "152,36"), R(MH, 2024, "commercial", "148,19")], "BCTN 2024", "2025-04"),
        ("VN%5D-TBC_BCTN-2025", ["484,04", "479,76", "175,86", "170,78"], [R(TB, 2025, "generated", "484,04"), R(TB, 2025, "commercial", "479,76"), R(MH, 2025, "generated", "175,86"), R(MH, 2025, "commercial", "170,78")], "BCTN 2025", "2026-04"),
    ]
    for sub, tokens, rows, name, pub in T:
        curated(cx, "TBC", d, sub, tokens, rows, base, "Báo cáo thường niên TBC - " + name, pub)
    PL = [("2020-8-3423__TBC-BCTN-07", ["142,46", "532,46"], [(TB, 2021, "390"), (MH, 2021, "142,46")], "kế hoạch 2021 (BCTN 2020)"),
          ("2021-8-3473__BCTN_TBC-2021", ["345,00", "165,00", "510,00"], [(TB, 2022, "345,00"), (MH, 2022, "165,00")], "kế hoạch 2022 (BCTN 2021)"),
          ("2022-8-3523__BCTN-TBC-2022", ["401,00", "166,00", "567,00"], [(TB, 2023, "401,00"), (MH, 2023, "166,00")], "kế hoạch 2023 (BCTN 2022)"),
          ("2023-8-3579__20240328---TBC---Bao-cao-thuong-nien-2023", ["357,00", "155,00", "512,00"], [(TB, 2024, "357,00"), (MH, 2024, "155,00")], "kế hoạch 2024 (BCTN 2023)"),
          ("2024-8-3658__2-20250408083028240", ["375,00", "155,00", "530,00"], [(TB, 2025, "375,00"), (MH, 2025, "155,00")], "kế hoạch 2025 (BCTN 2024)")]
    for sub, tokens, rows, name in PL:
        p = find_doc(d, sub)
        pg = verify(p, tokens)
        if pg is None:
            cx.issue("error", f"[TBC] bỏ {name}: không khớp chuỗi số gốc")
            continue
        sid = cx.src(base, "Báo cáo thường niên TBC - " + name, "pdf_table", pg, None, rel(p))
        for pid, y, v in rows:
            cx.plan.append({"plant_id": pid, "year": y, "plan_gwh": num(v), "plan_revenue_vnd": None, "version": "đầu năm (điện sản xuất)", "source_id": sid})
    cx.issue("info", "[TBC] 'generated' = điện sản xuất (đầu cực); 'commercial' = điện giao nhận. Chỉ có số NĂM (BCTN 2014-2025). Chưa tìm thấy số tháng/quý: BCTC TBC là PDF ảnh quét (đã kiểm tra) và không chứa sản lượng; trang web chỉ có snapshot hiện tại; BCTN 2010-2013 không có tệp đính kèm trên website.")
    snaps = sorted((RAW / "TBC" / "snapshots").glob("home_*.html"))
    if snaps:
        f = snaps[-1]
        t = f.read_text(encoding="utf8", errors="ignore")
        m = re.findall(r'<span class="counter">([\d,]*)</span>\s*<h4>S.n l..ng <br/>\s*<i>([^<]+)</i>', t)
        yr = re.search(r"Tình hình sản xuất năm (\d{4})", t)
        vals = {lab.strip(): int(v.replace(",", "")) for v, lab in m if v}
        day = next((k for k in vals if k.startswith("ngày")), None)
        if yr and day:
            yr = int(yr.group(1))
            sid = cx.src(U + "/", "Trang chủ thacba.vn - khối 'Tình hình sản xuất' (snapshot)", "html_parser", None, f.stem[-10:], rel(f))
            dd, mm = [int(x) for x in re.search(r"(\d+)/(\d+)", day).groups()]
            ds = f"{yr}-{mm:02d}-{dd:02d}"
            mlab = next(k for k in vals if k.startswith("tháng"))
            qlab = next(k for k in vals if k.startswith("quý"))
            ylab = next(k for k in vals if k.startswith("năm"))
            q = {"I": 1, "II": 2, "III": 3, "IV": 4}[qlab.split()[-1]]
            cx.add(TB, "day", ds, ds, vals[day] / 1e6, "generated", "actual", vals[day], "kWh", sid)
            cx.add(TB, "month", f"{yr}-{mm:02d}-01", ds, vals[mlab] / 1e6, "generated", "partial_mtd", vals[mlab], "kWh", sid, mtd=vals[mlab] / 1e6)
            cx.add(TB, "quarter", f"{yr}-{3 * q - 2:02d}-01", ds, vals[qlab] / 1e6, "generated", "partial_qtd", vals[qlab], "kWh", sid, qtd=vals[qlab] / 1e6)
            cx.add(TB, "year", f"{yr}-01-01", ds, vals[ylab] / 1e6, "generated", "partial_ytd", vals[ylab], "kWh", sid, ytd=vals[ylab] / 1e6)
            cx.issue("info", f"[TBC] Snapshot trang chủ (tải {f.stem[-10:]}): số liệu NMTĐ Thác Bà tới {ds} (trang cập nhật chậm 1-2 ngày); trang không nói rõ điện sản xuất hay giao nhận -> kind=generated, cần xác minh. Trang chỉ có số hiện tại (không API/lịch sử); script lưu snapshot mỗi lần chạy -> chạy hằng ngày để tích lũy chuỗi ngày.")
    cx.issue("warn", "[TBC] Website thacba.vn bị chèn nội dung spam (liên kết cờ bạc ở chân trang) -> chỉ dùng số liệu trong PDF/BCTN công bố và khối 'Tình hình sản xuất'.")


# ------------------------------------------------------------------ VPD build
def vpd_build(cx):
    d = RAW / "VPD" / "pdf"
    vs = RAW / "VPD" / "vietstock"
    U = "https://vnpd.com.vn"
    cap = find_doc(d, "2026-03-30_341762")
    sid_cap = cx.src(U, "Báo cáo thường niên VPD 2025 + BCTN 2021-2022 (thông tin nhà máy)", "pdf_table", None, "2026-03-30", rel(cap) if cap else None)
    cx.plant("vpd-khe-bo", "Thủy điện Khe Bố", "VPD", 100, sid_cap, "Nghệ An (xã Tam Quang, Tương Dương)", "Sông Cả (Lam)", "2013-05-08", own=100.0, aliases=["Khe Bo"])
    cx.plant("vpd-bac-binh", "Thủy điện Bắc Bình", "VPD", 33, sid_cap, "Bình Thuận (xã Sông Lũy, Bắc Bình)", "Sông Lũy", "2009-10-27", own=100.0, aliases=["Bac Binh"])
    cx.plant("vpd-nam-ma", "Thủy điện Nậm Má", "VPD", 3.2, sid_cap, "Hà Giang (xã Cao Bồ, Vị Xuyên)", "Suối Nậm Má", None, own=100.0, aliases=["Nam Ma"])
    cx.issue("info", "[VPD] CTCP Phát triển Điện lực Việt Nam (VNPD), niêm yết HOSE (QĐ niêm yết 482/QĐ-SGDHCM năm 2017). 3 nhà máy trực tiếp: Khe Bố 100 MW (tổ máy 1 phát điện 08/05/2013, tổ máy 2 24/08/2013), Bắc Bình 33 MW (phát điện 27/10/2009), Nậm Má 3,2 MW (xây 1988-89, mua lại -> COD null). AR 2025: 'Công ty không có công ty con, công ty liên kết' -> không có nguy cơ cộng trùng. Cổ đông: EVNGENCO1 36,65%, Tepco Renewable Power Singapore 30,05%, CTCP Nhiệt điện Phả Lại 10,61% (không hợp nhất).")

    def R(y, n, b, k, unit="kWh"):
        return [("vpd-nam-ma", y, "commercial", "actual", n, unit, "year"), ("vpd-bac-binh", y, "commercial", "actual", b, unit, "year"), ("vpd-khe-bo", y, "commercial", "actual", k, unit, "year")]
    S = [
        (d, "2015-04-20_985", ["12.283.649", "109.236.373", "409.269.440"], R(2014, "12.283.649", "109.236.373", "409.269.440"), "BCTN 2014", "2015-04-20"),
        (d, "2016-04-12_1053", ["11.858.198", "77.400.618", "343.785.600"], R(2015, "11.858.198", "77.400.618", "343.785.600"), "BCTN 2015 (PDF ảnh, OCR)", "2016-04-12"),
        (d, "2017-03-20_1102", ["10.858.641", "90.808.894", "359.933.092"], R(2016, "10.858.641", "90.808.894", "359.933.092"), "BCTN 2016 (PDF ảnh, OCR)", "2017-03-20"),
        (d, "2018-04-10_2151", ["11.275.780", "181.000.179", "418.578.244"], R(2017, "11.275.780", "181.000.179", "418.578.244"), "BCTN 2017 (PDF ảnh, OCR)", "2018-04-10"),
        (d, "2019-04-05_4216", ["10.974.537", "92.919.272", "449.196.461"], R(2018, "10.974.537", "92.919.272", "449.196.461"), "BCTN 2018", "2019-04-05"),
        (vs, "VPD_Baocaothuongnien_2020", ["12.952.030", "83.667.499", "309.826.590"], R(2019, "12.952.030", "83.667.499", "309.826.590"), "BCTN 2020 (cột thực hiện 2019)", "2021-03-24"),
        (vs, "VPD_Baocaothuongnien_2020", ["10.686.414", "87.901.849", "320.552.842"], R(2020, "10.686.414", "87.901.849", "320.552.842"), "BCTN 2020", "2021-03-24"),
        (d, "2022-04-08_4419", ["13.371.441", "129.300.096", "364.933.449"], R(2021, "13.371.441", "129.300.096", "364.933.449"), "BCTN 2021", "2022-04-08"),
        (d, "2023-03-28_6476", ["16.013.059", "119.429.500", "427.172.837"], R(2022, "16.013.059", "119.429.500", "427.172.837"), "BCTN 2022", "2023-03-28"),
        (d, "2024-04-08_10605", ["14.198.903", "103.880.326", "351.985.707"], R(2023, "14.198.903", "103.880.326", "351.985.707"), "BCTN 2023", "2024-04-08"),
        (d, "2025-04-16_11712_1MAwYKdU", ["15,456", "96,460", "408,408"], R(2024, "15,456", "96,460", "408,408", "triệu kWh"), "BCTN 2024 (đơn vị Tr. kWh, 3 số lẻ)", "2025-04-16"),
        (d, "2026-03-30_341762", ["14,800", "117,541", "506,139"], R(2025, "14,800", "117,541", "506,139", "triệu kWh"), "BCTN 2025 (đơn vị Tr. kWh, 3 số lẻ)", "2026-03-30"),
    ]
    for dd, sub, tokens, rows, name, pub in S:
        curated(cx, "VPD", dd, sub, tokens, rows, U, "Báo cáo thường niên VPD - " + name, pub)

    def PLN(y, n, b, k, ver):
        return [("vpd-nam-ma", y, n, ver), ("vpd-bac-binh", y, b, ver), ("vpd-khe-bo", y, k, ver)]
    P = [(d, "2026-03-30_341762", ["13,500", "82,310", "365,569"], PLN(2025, "13,500", "82,310", "365,569", "đầu năm (NQ 08)"), 1e3),
         (d, "2026-03-30_341762", ["13,958", "95,979", "468,764"], PLN(2025, "13,958", "95,979", "468,764", "điều chỉnh (NQ 14)"), 1e3),
         (d, "2025-04-16_11712_1MAwYKdU", ["13,367", "85,711", "352,986"], PLN(2024, "13,367", "85,711", "352,986", "đầu năm (ĐHĐCĐ giao)"), 1e3),
         (d, "2024-04-08_10605", ["13.000.000", "82.156.622", "363.489.474"], PLN(2023, "13.000.000", "82.156.622", "363.489.474", "đầu năm (ĐHĐCĐ duyệt)"), 1e6),
         (d, "2023-03-28_6476", ["13.000.000", "72.694.600", "348.185.000"], PLN(2022, "13.000.000", "72.694.600", "348.185.000", "đầu năm (ĐHĐCĐ duyệt)"), 1e6),
         (d, "2022-04-08_4419", ["76.541.000", "340.017.000"], PLN(2021, "12.000.000", "76.541.000", "340.017.000", "đầu năm (ĐHĐCĐ duyệt)"), 1e6),
         (d, "2019-04-05_4216", ["11.000.000", "111.141.760", "407.343.850"], PLN(2018, "11.000.000", "111.141.760", "407.343.850", "đầu năm"), 1e6)]
    for dd, sub, tokens, rows, div in P:
        p = find_doc(dd, sub)
        pg = verify(p, tokens)
        if pg is None:
            cx.issue("error", f"[VPD] bỏ kế hoạch {rows[0][1]} {rows[0][3]}: không khớp chuỗi số gốc")
            continue
        sid = cx.src(U, f"Báo cáo thường niên VPD - kế hoạch {rows[0][1]} ({rows[0][3]})", "pdf_table", pg, None, rel(p))
        for pid, y, v, ver in rows:
            cx.plan.append({"plant_id": pid, "year": y, "plan_gwh": num(v) / div, "plan_revenue_vnd": None, "version": ver, "source_id": sid})
    cx.issue("info", "[VPD] Chỉ có số NĂM theo từng nhà máy (điện thương phẩm), BCTN 2014-2025; năm 2013 chỉ có tổng công ty 421.198.143 kWh (BCTN 2014) nên không ghi (không có plant-level). Chưa tìm thấy số tháng/quý: BCTC quý trên website là PDF/Google Drive không chứa sản lượng và VPD không có bản tin SXKD tháng công khai. BCTN 2015-2017 là PDF ảnh -> số lấy bằng Windows OCR, đã đối chiếu tổng 3 nhà máy = tổng công ty. Tổng công ty = cộng 3 nhà máy (đã kiểm: 2019 406.446.119; 2020 419.141.105; 2022 562.615.396; 2023 470.064.936 kWh).")
    cx.issue("info", "[VPD] Nguồn: vnpd.com.vn (API công khai api.vnpd.vn Slug/SearchNews, header Accept-Language: vi; danh mục BCTN 793, ĐHĐCĐ 795, CBTT 797, BCTC năm 803, BCTC quý 804). BCTN 2019 & 2020 trên Google Drive đã bị gỡ (404) -> BCTN 2020 lấy từ bản công bố HOSE lưu ở static2.vietstock.vn (số 2019 ở cột so sánh của BCTN 2020); BCTN 2019 không truy xuất được.")

# ------------------------------------------------------------------ CHP build
def chp_build(cx):
    d = RAW / "CHP" / "pdf"
    vs = RAW / "CHP" / "vietstock"
    U = "https://chp.vn/QuanHeCoDong.aspx"
    pid = "chp-a-luoi"
    cx.plant(pid, "Thủy điện A Lưới", "CHP", 170, None, "Thừa Thiên Huế (nay TP Huế), huyện A Lưới", "", "2012-05-20", own=100.0, aliases=["A Luoi", "EVNCHP A Lưới"])
    cx.issue("info", "[CHP] CTCP Thủy điện miền Trung (EVNCHP, mã CHP) niêm yết HOSE (tài liệu công bố gửi SGDCK TP.HCM; trước đó từng niêm yết HNX 2014-2016, chuyển HOSE 29/09/2016; 01/2026 có Quyết định thay đổi đăng ký niêm yết do tăng vốn cổ phiếu thưởng). Trụ sở KCN Đà Nẵng, website chp.vn. NMTĐ A Lưới 170 MW (2 tổ máy), phát điện thương mại 20/05/2012 (nguồn: tapchicongthuong.vn, chưa đối chiếu tài liệu công ty -> cần xác minh); công suất 170 MW từ tapchicongthuong.vn + AR 2016; tên sông/lưu vực không có trong tài liệu đã đọc -> để trống.")
    cx.issue("warn", "[CHP] KHÔNG CỘNG TRÙNG / KHÔNG PHẢI THỦY ĐIỆN: website chp.vn mục 'Sản xuất điện' hiển thị 2 nhà máy 'A Lưới' và 'Cư Jut'. Cư Jút là ĐIỆN MẶT TRỜI 50 MWac (Đắk Nông, COD 20/04/2019) + 'DA điện áp mái' -> KHÔNG đưa vào bảng thủy điện (báo cáo ghi riêng: Cư Jút TP 2021 79,131; 2022 79,910; 2023 77,930; 2024 81,612; 2025 75,308 triệu kWh). CHP không có công ty con/liên kết thủy điện nào trong tài liệu đã đọc; cổ đông chi phối là EVNCPC (Tổng công ty Điện lực miền Trung) -> không có chồng lấn với mã khác trong nguồn này.")
    rows_done = []

    def tbl(sub, tokens, rows, name, pub, dd=d):
        p = find_doc(dd, sub)
        pg = verify(p, tokens)
        if p is None or pg is None:
            cx.issue("error", f"[CHP] bỏ {name}: " + ("không thấy file" if p is None else f"không khớp chuỗi số gốc {tokens}"))
            return None
        sid = cx.src(U, "CHP - " + name, "ocr" if is_scanned(p) else "pdf_table", pg, pub, rel(p))
        return sid
    # --- số năm (điện thương phẩm, A Lưới) từ tài liệu ĐHĐCĐ
    Y = [("2023-03-30_T-i-li-u-H-C-th-ng-ni-n-n-m-2023_bcd8ca79", ["637,779", "558,406", "79,131"], 2021, "558,406", "tài liệu ĐHĐCĐ 2023 (cột thực hiện 2021)", "2023-03-30"),
         ("2023-03-30_T-i-li-u-H-C-th-ng-ni-n-n-m-2023_bcd8ca79", ["925,740", "845,580", "79,910"], 2022, "845,580", "tài liệu ĐHĐCĐ 2023", "2023-03-30"),
         ("2024-04-25_Ngh-quy-t-v-bi-n-b-n-cu-c-h-p", ["800,774", "722,600", "77,930"], 2023, "722,600", "biên bản/tài liệu ĐHĐCĐ 2024", "2024-04-25"),
         ("2025-03-28_T-i-li-u-H-C-th-ng-ni-n-n-m-2025_bede90f7", ["758,316", "676,456", "81,612"], 2024, "676,456", "tài liệu ĐHĐCĐ 2025", "2025-03-28"),
         ("2026-04-07_T-i-li-u-i-h-i-c-ng-th-ng-ni-n-n-m-2026", ["940,203", "75,308"], 2025, "940,203", "tài liệu ĐHĐCĐ 2026", "2026-04-07")]
    for sub, tokens, y, v, name, pub in Y:
        sid = tbl(sub, tokens, None, name, pub)
        if sid:
            cx.add(pid, "year", f"{y}-01-01", f"{y}-12-31", num(v), "commercial", "actual", num(v), "triệu kWh", sid)
    # --- kế hoạch
    PL = [("2023-03-30_T-i-li-u-H-C-th-ng-ni-n-n-m-2023_bcd8ca79", ["651,099", "571,17", "79,68"], 2022, "571,17", "kế hoạch 2022 (ĐHĐCĐ 2023)", "2023-03-30"),
          ("2023-03-30_T-i-li-u-H-C-th-ng-ni-n-n-m-2023_bcd8ca79", ["719,288", "638,28", "80,77"], 2023, "638,28", "kế hoạch 2023 (ĐHĐCĐ 2023)", "2023-03-30"),
          ("2025-03-28_T-i-li-u-H-C-th-ng-ni-n-n-m-2025_bede90f7", ["714,29", "637,24", "76,82"], 2024, "637,24", "kế hoạch 2024 (ĐHĐCĐ 2025)", "2025-03-28"),
          ("2025-03-28_T-i-li-u-H-C-th-ng-ni-n-n-m-2025_bede90f7", ["713,507", "635,15", "78,107"], 2025, "635,15", "kế hoạch 2025 (ĐHĐCĐ 2025)", "2025-03-28"),
          ("2026-04-07_T-i-li-u-i-h-i-c-ng-th-ng-ni-n-n-m-2026", ["645,772", "73,657"], 2026, "645,772", "kế hoạch 2026 (ĐHĐCĐ 2026)", "2026-04-07")]
    for sub, tokens, y, v, name, pub in PL:
        sid = tbl(sub, tokens, None, name, pub)
        if sid:
            cx.plan.append({"plant_id": pid, "year": y, "plan_gwh": num(v), "plan_revenue_vnd": None, "version": "đầu năm (điện thương phẩm)", "source_id": sid})
    # --- số QUÝ 2015-2016 + năm 2016 (BCTN 2016, bản công bố HOSE lưu ở vietstock)
    ORIG16 = {1: 3, 2: 31, 3: 37, 4: 41}     # trang trong ban trich -> trang goc
    p16 = find_doc(vs, "CHP_Baocaothuongnien_2016")
    if p16 is not None and p16.stat().st_size > 1000:
        toks = ["154,2", "115,2", "111,7", "272,7", "79,8", "68,9", "126,5", "355,9"]
        pg = verify(p16, toks)
        if pg:
            sid = cx.src("https://static2.vietstock.vn/data/HOSE/2016/BCTN/VN/CHP_Baocaothuongnien_2016.pdf", "CHP - BCTN 2016, mục phân tích BCTC 'Nhà máy A Lưới' (sản lượng theo quý 2015-2016); tệp lưu là bản TRÍCH trang gốc 3,31,37,41 của PDF 102 MB", "pdf_table", ORIG16.get(pg, pg), "2017", rel(p16))
            q15 = ["154,2", "115,2", "111,7", "272,7"]
            q16 = ["79,8", "68,9", "126,5", "355,9"]
            for yr, qs in ((2015, q15), (2016, q16)):
                for i, v in enumerate(qs, start=1):
                    e = {1: "03-31", 2: "06-30", 3: "09-30", 4: "12-31"}[i]
                    cx.add(pid, "quarter", f"{yr}-{3 * i - 2:02d}-01", f"{yr}-{e}", num(v), "commercial", "actual", num(v), "triệu kWh", sid)
            cx.issue("warn", "[CHP] Số quý 2015-2016 (BCTN 2016, bảng 'Sản lượng điện (triệu kWh)' theo quý của NM A Lưới): tổng 2016 = 631,1 vs điện thương phẩm cả năm 630,465 và điện sản xuất 634,435 (BCTN 2016) -> không khớp tuyệt đối với cả hai; ghi kind=commercial, cần xác minh. Tổng 2015 = 653,8.")
        pg2 = verify(p16, ["634,435", "630,465", "598,012", "592,032"])
        if pg2:
            sid = cx.src("https://static2.vietstock.vn/data/HOSE/2016/BCTN/VN/CHP_Baocaothuongnien_2016.pdf", "CHP - BCTN 2016, kết quả SXKD năm 2016 (toàn công ty = A Lưới); tệp lưu là bản TRÍCH trang gốc 3,31,37,41", "pdf_table", ORIG16.get(pg2, pg2), "2017", rel(p16))
            cx.add(pid, "year", "2016-01-01", "2016-12-31", 634.435, "generated", "actual", 634.435, "triệu kWh", sid, plan=598.012)
            cx.add(pid, "year", "2016-01-01", "2016-12-31", 630.465, "commercial", "actual", 630.465, "triệu kWh", sid, plan=592.032)
    # --- số quý / nửa năm từ văn bản giải trình biến động LNST (câu chữ trong giải trình)
    G = [("2023-10-18_B-o-c-o-t-i-ch-nh-qu-3-n-m-2023", ["80,026"], "quarter", "2023-07-01", "2023-09-30", "80,026", "generated", "actual", "Giải trình biến động LNST quý 3/2023: sản lượng điện sản xuất quý 3/2023 của NM thủy điện A Lưới chỉ đạt 80,026 triệu kWh, giảm 51% so cùng kỳ (OCR)", "2023-10-18"),
         ("2025-04-21_Gi-i-tr-nh-bi-n-ng-LNST-Qu-I-n-m-2025", ["171 tri"], "quarter", "2025-01-01", "2025-03-31", "171", "generated", "actual", "Giải trình biến động LNST quý 1/2025: sản lượng điện sản xuất quý 1/2025 của NM thủy điện A Lưới đạt 171 triệu kWh, 193% cùng kỳ (OCR; làm tròn nguyên)", "2025-04-21"),
         ("2022-08-04_B-o-c-o-t-i-ch-nh-6-th-ng", ["340 triệu kWh"], "year", "2022-01-01", "2022-06-30", "340", "generated", "partial_ytd", "Giải trình biến động LNST 6 tháng đầu 2022: sản lượng điện sản xuất của NMTĐ A Lưới 6 tháng đầu năm 2022 đạt 340 triệu kWh (làm tròn nguyên)", "2022-08-04"),
         ("2021-10-19_B-o-c-o-t-i-ch-nh-Qu-III-n-m-2021", ["129,9"], "quarter", "2021-07-01", "2021-09-30", "129,9", "commercial", "actual", "Giải trình biến động LNST quý 3/2021: sản lượng điện thương phẩm quý 3/2021 của NMTĐ A Lưới đạt 129,9 triệu kWh", "2021-10-19"),
         ("2026-07-20_B-o-c-o-t-i-ch-nh-qu-2-n-m-2026", ["63,7"], "quarter", "2026-04-01", "2026-06-30", "63,7", "commercial", "actual", "Giải trình biến động LNST quý 2/2026: sản lượng điện thương phẩm quý 2/2026 của NM A Lưới đạt 63,7 triệu kWh (OCR)", "2026-07-20"),
         ("2026-08-14_B-o-c-o-t-i-ch-nh-gi-a-ni-n-c-so-t-x-t", ["202 tri"], "year", "2026-01-01", "2026-06-30", "202", "generated", "partial_ytd", "Giải trình biến động LNST 6 tháng đầu 2026: sản lượng điện thực hiện 6 tháng đầu 2026 của NM A Lưới 202 triệu kWh (OCR; làm tròn nguyên; không nói rõ phát/thương phẩm)", "2026-08-14"),
         ("2026-10-20_B-o-c-o-t-i-ch-nh-qu-3-n-m-2026", ["113 tri"], "quarter", "2026-07-01", "2026-09-30", "113", "generated", "actual", "Giải trình biến động LNST quý 3/2026: sản lượng điện sản xuất quý 3/2026 của NM A Lưới 113 triệu kWh (đã đọc trực tiếp ảnh trang; làm tròn nguyên)", "2026-10-20")]
    for sub, tokens, freq, a, b, v, kind, st, name, pub in G:
        sid = tbl(sub, tokens, None, name, pub)
        if sid:
            val = num(v)
            cx.add(pid, freq, a, b, val, kind, st, val, "triệu kWh", sid, ytd=val if st == "partial_ytd" else None)
    cx.issue("info", "[CHP] Chưa ghi: giải trình BCTC bán niên 2024 nêu 'tổng sản lượng điện sản xuất đạt 158 triệu kWh, bằng 58% cùng kỳ 2023' (6 tháng đầu 2024) nhưng câu chữ nói 'tổng' (có thể gồm cả điện mặt trời Cư Jút) -> không gán cho A Lưới; cần xác minh.")
    cx.issue("info", "[CHP] Số quý/nửa năm lấy từ câu chữ trong văn bản giải trình biến động LNST (PDF ảnh quét -> Windows OCR; bản Q3/2026 đã đối chiếu bằng mắt trên ảnh trang): chỉ một số kỳ có nêu sản lượng, các quý khác chưa nêu hoặc chưa OCR/trích được -> KHÔNG nội suy. Năm 2012-2014, 2017-2020: BCTN không còn trên website (mục 'Các báo cáo' chỉ từ 2021) và bản HOSE 2017/2019 chỉ là trang liên kết -> chưa truy xuất được.")
    cx.issue("info", "[CHP] Website chp.vn mục 'Sản xuất điện' chỉ hiển thị SNAPSHOT (ngày / lũy kế tháng / lũy kế năm) cho A Lưới và Cư Jút; script lưu snapshot mỗi lần chạy (chp/snapshots). Chưa parse thành generation vì chưa xác định điện sản xuất hay thương phẩm; ví dụ 02/12/2026: A Lưới ngày 4.052.740 kWh, lũy kế tháng 12 8.105.610 kWh, lũy kế năm 552.279.510 kWh.")
    # snapshot
    snaps = sorted((RAW / "CHP" / "snapshots").glob("SanXuat_*.html"))
    if snaps:
        f = snaps[-1]
        t = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", f.read_text(encoding="utf8", errors="ignore")))
        m = re.search(r"Nhà máy A Lưới.*?Ngày (\d\d)/(\d\d)/(\d{4}): ([\d ]+) kWh Lũy kế tháng \d+/\d{4}: ([\d ]+) kWh Lũy kế năm (\d{4}): ([\d ]+) kWh", t)
        if m:
            dd, mm, yy = int(m.group(1)), int(m.group(2)), int(m.group(3))
            day_v, mtd_v, ytd_v = [int(x.replace(" ", "")) for x in (m.group(4), m.group(5), m.group(7))]
            sid = cx.src("https://chp.vn/SanXuat.aspx", "chp.vn - Tình hình sản xuất điện (snapshot nhà máy A Lưới)", "html_parser", None, f.stem[-10:], rel(f))
            ds = f"{yy}-{mm:02d}-{dd:02d}"
            cx.add(pid, "day", ds, ds, day_v / 1e6, "generated", "actual", day_v, "kWh", sid)
            cx.add(pid, "month", f"{yy}-{mm:02d}-01", ds, mtd_v / 1e6, "generated", "partial_mtd", mtd_v, "kWh", sid, mtd=mtd_v / 1e6)
            cx.add(pid, "year", f"{yy}-01-01", ds, ytd_v / 1e6, "generated", "partial_ytd", ytd_v, "kWh", sid, ytd=ytd_v / 1e6)
            cx.issue("info", f"[CHP] Đã ghi snapshot A Lưới tới {ds} (kind=generated, chưa xác minh phát hay thương phẩm). Lũy kế năm 552,28 GWh khá cao so với 202 GWh (6T) + 113 GWh (Q3 sản xuất): cần đối chiếu khi có số Q4.")


# ------------------------------------------------------------------ AVC build
def avc_build(cx):
    d = RAW / "AVC" / "pdf"
    pg_ = RAW / "AVC" / "archives_1916.html"
    sid_cap = cx.src("https://avuong.com/archives/1916", "Trang 'Công trình Thủy điện A Vương' (avuong.com)", "html_parser", None, "2016-10-05", rel(pg_) if pg_.exists() else None)
    pid = "avc-a-vuong"
    cx.plant(pid, "Thủy điện A Vương", "AVC", 210, sid_cap, "Quảng Nam (Đông Giang & Tây Giang; nay thuộc TP Đà Nẵng)", "Sông A Vương - hệ thống Vu Gia - Thu Bồn", "2008-10-11", own=100.0, aliases=["A Vuong", "AVHPC"])
    cx.issue("info", "[AVC] CTCP Thủy điện A Vương (AVHPC), UPCoM (đăng ký giao dịch HNX/UPCoM, giao dịch phiên đầu 29/12/2017; từng rút đăng ký công ty đại chúng 11/2011 rồi đăng ký lại); do Tổng công ty Phát điện 2 (EVNGENCO2) nắm cổ phần chi phối. 1 nhà máy: A Vương 210 MW (2x105), tổ máy 1 phát điện 11/10/2008, tổ máy 2 28/12/2008, điện lượng bình quân thiết kế 737,35 triệu kWh. Không có công ty con/liên kết thủy điện trong tài liệu đã đọc -> không cộng trùng.")
    A = "avc-a-vuong"

    def tbl(sub, tokens, name, pub):
        p = find_doc(d, sub)
        pg = verify(p, tokens)
        if p is None or pg is None:
            cx.issue("error", f"[AVC] bỏ {name}: " + ("không thấy file" if p is None else f"không khớp chuỗi số gốc {tokens}"))
            return None
        return cx.src("https://avuong.com/3/quanhecodong/thong-tin-cong-bo", "AVC - " + name, "pdf_table", pg, pub, rel(p))
    Y = [("2023-06-07_18633", ["1038,622", "621,000"], 2022, "generated", "1038,622", "actual", "621,000", "tài liệu ĐHĐCĐ 2023 - phụ lục 1: kết quả SXKD 2022 (điện sản xuất)", "2023-06-07"),
         ("2023-06-07_18633", ["1033,32"], 2022, "commercial", "1033,32", "actual", "617,088", "tài liệu ĐHĐCĐ 2023: điện thương phẩm 2022 (câu chữ báo cáo)", "2023-06-07"),
         ("2024-04-12_19376", ["827,805", "824,090", "792,000", "787,010"], 2023, "generated", "827,805", "provisional", "792,000", "tài liệu ĐHĐCĐ 2024 - phụ lục 1: SXKD 2023 (trước kiểm toán)", "2024-04-12"),
         ("2024-04-12_19376", ["827,805", "824,090", "792,000", "787,010"], 2023, "commercial", "824,090", "provisional", "787,010", "tài liệu ĐHĐCĐ 2024 - phụ lục 1: SXKD 2023 (trước kiểm toán)", "2024-04-12"),
         ("2026-05-29_25831", ["997,005", "993,988"], 2025, "generated", "997,005", "actual", "739", "tài liệu ĐHĐCĐ 2026 - phụ lục 1: SXKD 2025", "2026-05-29"),
         ("2026-05-29_25831", ["997,005", "993,988"], 2025, "commercial", "993,988", "actual", "734", "tài liệu ĐHĐCĐ 2026 - phụ lục 1: SXKD 2025 (điện giao nhận)", "2026-05-29")]
    for sub, tokens, y, kind, v, st, plan, name, pub in Y:
        sid = tbl(sub, tokens, name, pub)
        if sid:
            cx.add(A, "year", f"{y}-01-01", f"{y}-12-31", num(v), kind, st, num(v), "triệu kWh", sid, plan=num(plan))
    PL = [("2024-04-12_19376", ["621,000", "480.365"], 2024, "621,000", "kế hoạch 2024 (ĐHĐCĐ 2024)", "2024-04-12"),
          ("2026-05-29_25831", ["787,000", "601.353"], 2026, "787,000", "kế hoạch 2026 (ĐHĐCĐ 2026)", "2026-05-29")]
    for sub, tokens, y, v, name, pub in PL:
        sid = tbl(sub, tokens, name, pub)
        if sid:
            cx.plan.append({"plant_id": A, "year": y, "plan_gwh": num(v), "plan_revenue_vnd": None, "version": "đầu năm (điện sản xuất)", "source_id": sid})
    cx.issue("info", "[AVC] Chỉ có SỐ NĂM 2022, 2023, 2025 (+ kế hoạch 2022-2026) từ tài liệu ĐHĐCĐ; năm 2024 và ≤2021 chưa truy xuất được: tài liệu ĐHĐCĐ 2025/2022 không đăng kèm trên website, các liên kết cũ '/download/Avuong2018|2019/...' (BCTN 2017, BCTC 2018-2019) đã chết (404), BCTC quý/báo cáo quản trị trên web là PDF ảnh không chứa sản lượng. Trang web không có bản tin SXKD tháng; hệ thống số liệu thời gian thực xhq.avuong.com yêu cầu đăng nhập (không truy cập). Số 2023 là 'trước kiểm toán' -> status=provisional. AVC biến động rất mạnh (2022: 1.038,6 GWh = 167% KH).")
    cx.issue("warn", "[AVC] Đơn vị/kỳ: 'Điện SX' = điện sản xuất (đầu cực), 'TP'/'giao nhận' = điện thương phẩm. Công suất kiểm tra: 1.038,6 GWh / (210 MW x 8,76) = 56% hệ số tải (khả thi).")


# ------------------------------------------------------------------ assembly
def coverage(cx):
    out = []
    by = {}
    for g in cx.gen:
        by.setdefault((g["plant_id"], g["frequency"]), []).append(g)
    for (pid, fr), rows in sorted(by.items()):
        full = [r for r in rows if not str(r["status"]).startswith("partial")]
        use = full or rows
        use = sorted(use, key=lambda r: r["period_start"])
        miss = []
        if fr == "day" and len(use) > 1:
            have = {r["period_start"] for r in use}
            mons = sorted({h[:7] for h in have})
            y, m = int(mons[0][:4]), int(mons[0][5:7])
            ly, lm = int(mons[-1][:4]), int(mons[-1][5:7])
            while (y, m) <= (ly, lm):
                k = f"{y}-{m:02d}"
                if k not in mons:
                    miss.append(k + " (cả tháng, không có số ngày)")
                else:
                    nd = (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)).day
                    miss += [f"{k}-{dd:02d}" for dd in range(1, nd + 1) if f"{k}-{dd:02d}" not in have]
                m += 1
                if m == 13:
                    y, m = y + 1, 1
        elif fr == "month" and len(use) > 1:
            have = {r["period_start"][:7] for r in use}
            y, m = int(use[0]["period_start"][:4]), int(use[0]["period_start"][5:7])
            ly, lm = int(use[-1]["period_start"][:4]), int(use[-1]["period_start"][5:7])
            while (y, m) <= (ly, lm):
                if f"{y}-{m:02d}" not in have:
                    miss.append(f"{y}-{m:02d}")
                m += 1
                if m == 13:
                    y, m = y + 1, 1
        elif fr in ("year", "quarter") and len(use) > 1:
            if fr == "year":
                have = {r["period_start"][:4] for r in use}
                miss = [str(y) for y in range(int(use[0]["period_start"][:4]), int(use[-1]["period_start"][:4]) + 1) if str(y) not in have]
            else:
                have = {r["period_start"][:7] for r in use}
                y, q = int(use[0]["period_start"][:4]), (int(use[0]["period_start"][5:7]) - 1) // 3 + 1
                ly, lq = int(use[-1]["period_start"][:4]), (int(use[-1]["period_start"][5:7]) - 1) // 3 + 1
                while (y, q) <= (ly, lq):
                    k = f"{y}-{3 * q - 2:02d}"
                    if k not in have:
                        miss.append(f"{y}Q{q}")
                    q += 1
                    if q == 5:
                        y, q = y + 1, 1
        kinds = sorted({r["kind"] for r in rows})
        out.append({"plant_id": pid, "frequency": fr, "first": rows and min(r["period_start"] for r in rows), "last": max(r["period_end"] for r in rows),
                    "n_obs": len(rows), "missing_periods": miss, "kinds": kinds})
    return out


def validate(cx):
    """Kiem tra schema + kha thi cong suat (GWh <= MW x gio / 1000) + so sanh thang/ngay."""
    errs = []
    pid_ok = set(cx.plants)
    sid_ok = {s["source_id"] for s in cx.sources}
    for g in cx.gen:
        if g["plant_id"] not in pid_ok or g["source_id"] not in sid_ok:
            errs.append(f"tham chieu sai {g['plant_id']} {g['source_id']}")
        if g["frequency"] not in ("day", "month", "quarter", "year") or g["kind"] not in ("generated", "commercial"):
            errs.append(f"gia tri enum sai {g}")
        a, b = dt.date.fromisoformat(g["period_start"]), dt.date.fromisoformat(g["period_end"])
        hours = ((b - a).days + 1) * 24
        cap = cx.plants[g["plant_id"]]["installed_capacity_mw"]
        if g["generation_gwh"] is not None and cap and g["generation_gwh"] > cap * hours / 1000 * 1.0001 and g["plant_id"] != "seb-ea-krong-rou":
            cx.issue("warn", f"vuot cong suat: {g['plant_id']} {g['period_start']}..{g['period_end']} {g['generation_gwh']} GWh > {cap}MW x {hours}h = {cap * hours / 1000:.1f} GWh (giu so goc).")
    for p in cx.plan:
        if p["plant_id"] not in pid_ok or p["source_id"] not in sid_ok:
            errs.append(f"plan tham chieu sai {p}")
    # trung ky
    seen = {}
    for g in cx.gen:
        k = (g["plant_id"], g["frequency"], g["period_start"], g["period_end"], g["kind"], g["status"])
        if k in seen:
            errs.append(f"trung ban ghi {k}")
        seen[k] = 1
    return errs


def ticker_status(cx):
    return {
        "TBC": {"legal_name": "Công ty cổ phần Thủy điện Thác Bà", "website": "https://thacba.vn/", "listing": "HOSE (TBC, từ 10/2009)",
                "status": "có lịch sử (năm 2014-2025, từng nhà máy Thác Bà + cụm MHP; không có tháng/quý) + snapshot hiện tại (ngày/tháng/quý/lũy kế năm) trang chủ",
                "plants": ["tbc-thac-ba", "mhp-muong-hum-ban-xeo (công ty con 50,94%)", "tbc-thac-ba-2 (liên kết 49%, chưa có số)"],
                "pleikrong": "không có liên quan (không có trong tài liệu)"},
        "SEB": {"legal_name": "Công ty cổ phần Đầu tư và Phát triển Điện Miền Trung", "website": "http://mientrungpid.com.vn/", "listing": "HNX (SEB)",
                "status": "có lịch sử NGÀY cho Ea Krông Rou (11/2015-12/2025) + snapshot tháng hiện tại/lũy kế năm; Trà Xom (công ty con): chưa tìm được nguồn sản lượng; tháng 01-11/2026: chưa truy xuất được",
                "plants": ["seb-ea-krong-rou", "seb-tra-xom (công ty con CTCP Thủy điện Trà Xom, sở hữu cần xác minh)"]},
        "VPD": {"legal_name": "Công ty cổ phần Phát triển Điện lực Việt Nam (VNPD)", "website": "https://vnpd.com.vn/", "listing": "HOSE (VPD)",
                "status": "có lịch sử NĂM (2014-2025) từng nhà máy (Khe Bố, Bắc Bình, Nậm Má); chưa có tháng/quý (nguồn chưa công bố)",
                "plants": ["vpd-khe-bo", "vpd-bac-binh", "vpd-nam-ma"]},
        "AVC": {"legal_name": "Công ty cổ phần Thủy điện A Vương", "website": "https://avuong.com/", "listing": "UPCoM (AVC, từ 12/2017-01/2018)",
                "status": "có nguồn chưa truy xuất đầy đủ: chỉ có năm 2022, 2023 (trước kiểm toán), 2025 + kế hoạch; thiếu 2024 và ≤2021; không có tháng/quý",
                "plants": ["avc-a-vuong"]},
        "CHP": {"legal_name": "Công ty cổ phần Thủy điện miền Trung (EVNCHP)", "website": "https://chp.vn/", "listing": "HOSE (CHP)",
                "status": "có lịch sử năm 2021-2025 (NM A Lưới) + quý 2015-2016 + một số quý/nửa năm từ giải trình + snapshot hiện tại; thiếu nhiều năm/quý khác. Cư Jút là điện mặt trời (loại khỏi bảng thủy điện)",
                "plants": ["chp-a-luoi"]},
    }


def build():
    cx = Ctx()
    for fn in (seb_build, tbc_build, vpd_build, chp_build, avc_build):
        try:
            fn(cx)
        except Exception as e:   # khong de 1 ma loi lam hong ca file
            cx.issue("error", f"build {fn.__name__} loi: {type(e).__name__}: {e}")
            print("BUILD LOI", fn.__name__, e, file=sys.stderr)
    errs = validate(cx)
    cov = coverage(cx)
    last = max([g["period_end"] for g in cx.gen] or ["1970-01-01"])
    doc = {"schema": 1, "source": "others_a", "tickers": ["TBC", "SEB", "VPD", "AVC", "CHP"], "retrieved_at": NOW, "last_data_date": last,
           "plants": list(cx.plants.values()), "generation": cx.gen, "hydrology": cx.hyd, "revenue": [], "plan": cx.plan, "sources": cx.sources,
           "coverage": cov, "issues": cx.issues, "ticker_status": ticker_status(cx)}
    cx.issue("info", "Khóa 'ticker_status' (mở rộng ngoài SCHEMA.md) tóm tắt từng mã: tên pháp nhân, website, sàn, trạng thái dữ liệu. Bảng 'revenue' để trống: chưa trích doanh thu theo nhà máy.")
    if errs:
        print("VALIDATION LOI:", *errs[:20], sep="\n  ", file=sys.stderr)
        return 3
    if OUT.exists():
        o = json.loads(OUT.read_text(encoding="utf8"))
        if len(cx.gen) < len(o["generation"]):
            print(f"build: {len(cx.gen)} < {len(o['generation'])} dong cu (raw thieu?) -> khong ghi", file=sys.stderr)
            return 3
    OUT.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUT.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf8")
    os.replace(tmp, OUT)
    print(f"ghi {OUT}: {len(cx.gen)} generation, {len(cx.plan)} plan, {len(cx.hyd)} hydrology, {len(cx.plants)} plants, {len(cx.sources)} sources, {len(cx.issues)} issues")
    return 0



def prune():
    """Giu lai cac tai lieu da dung lam nguon (sources[].raw_file) + chi muc/HTML; xoa PDF/DOCX khac (hang tram MB BCTC quet)
    de thu muc raw gon. Ten file bi xoa ghi vao data/raw/hydro/others_a/_pruned.json (fetch khong tai lai)."""
    if not OUT.exists():
        print("chua co others_a.json - chay build truoc"); return 1
    keep = {x["raw_file"] for x in json.loads(OUT.read_text(encoding="utf8"))["sources"] if x.get("raw_file")}
    keepp = {ROOT / k for k in keep}
    for k in list(keepp):                                   # giu ca cache van ban (pm/ocr) cua tai lieu nguon
        keepp |= {k.with_suffix(".pm.txt"), k.with_suffix(".ocr.txt"), k.with_suffix(".txt")}
    gone = sorted(_pruned())
    freed = 0
    for sub in ("TBC", "SEB", "VPD", "AVC", "CHP"):
        for d in [RAW / sub / "pdf", RAW / sub / "vietstock"]:
            if not d.exists():
                continue
            for f in d.iterdir():
                if not f.is_file():
                    continue
                if f in keepp:
                    continue
                if f.name.endswith(".txt"):
                    f.unlink(); continue          # cache van ban cua file khong giu
                freed += f.stat().st_size
                gone.append(str(f.relative_to(ROOT)).replace("\\", "/"))
                f.unlink()
    (RAW / "_pruned.json").write_text(json.dumps(sorted(set(gone)), ensure_ascii=False, indent=0), encoding="utf8")
    print(f"da don {freed / 1e6:.0f} MB; giu {len(keepp)} tai lieu nguon")
    return 0


# ------------------------------------------------------------------ INCREMENTAL (mac dinh, chay duoc tren CI sach)
NO_OCR = False
SNAP_DIR = ROOT / "data" / "hydro" / "snapshots"


def light_fetch():
    """Chi tai nhung gi nhe: SEB 2 thang gan nhat + trang mac dinh, trang chu TBC, trang san xuat CHP. Khong PDF."""
    seb_fetch(False)
    r = http("GET", "https://thacba.vn/")
    if r is not None and r.status_code == 200:
        save(RAW / "TBC" / "snapshots" / f"home_{dt.date.today()}.html", r.content)
    r = http("GET", CHP + "/SanXuat.aspx")
    if r is not None and r.status_code == 200:
        save(RAW / "CHP" / "snapshots" / f"SanXuat_{dt.date.today()}.html", r.content)


def _key(g):
    return (g["plant_id"], g["frequency"], g["period_start"], g["kind"], g["status"].startswith("partial"))


def incremental():
    global NO_OCR
    NO_OCR = True
    if not OUT.exists():
        print("chua co others_a.json: chay --backfill tren may co raw", file=sys.stderr)
        return 3
    old = json.loads(OUT.read_text(encoding="utf8"))
    light_fetch()
    cx = Ctx()
    for fn in (seb_build, tbc_build, chp_build):        # thieu PDF -> cac dong curated bi bo (khong anh huong), chi giu so moi
        try:
            fn(cx)
        except Exception as e:
            print("incremental", fn.__name__, e, file=sys.stderr)
    # chi lay dong tu HTML/snapshot (bo dong "curated" tu PDF vi khong co raw)
    sid_ok = {s["source_id"] for s in cx.sources if s["extraction_method"] in ("form_post", "html_parser")}
    new_gen = [g for g in cx.gen if g["source_id"] in sid_ok]
    new_hyd = [h for h in cx.hyd if h["source_id"] in sid_ok]
    srcs = {s["source_id"]: s for s in cx.sources if s["source_id"] in sid_ok}
    # remap source_id
    existing = {(s["url"], s["document"], s["raw_file"]): s["source_id"] for s in old["sources"]}
    nxt = max([int(s["source_id"][1:]) for s in old["sources"]] or [0]) + 1
    remap = {}
    for sid, s in srcs.items():
        k = (s["url"], s["document"], s["raw_file"])
        if k in existing:
            remap[sid] = existing[k]
        else:
            remap[sid] = f"s{nxt}"; nxt += 1
            s2 = dict(s); s2["source_id"] = remap[sid]
            old["sources"].append(s2)
    gmap = {_key(g): i for i, g in enumerate(old["generation"])}
    n_new = n_upd = 0
    for g in new_gen:
        g = dict(g); g["source_id"] = remap[g["source_id"]]
        k = _key(g)
        if k in gmap:
            # khong ghi de so cu bang so moi neu so cu la actual va so moi la partial (khac key nen khong xay ra)
            old["generation"][gmap[k]] = g; n_upd += 1
        else:
            old["generation"].append(g); gmap[k] = len(old["generation"]) - 1; n_new += 1
    hm = {(h["plant_id"], h["observation_date"]): i for i, h in enumerate(old["hydrology"])}
    for h in new_hyd:
        h = dict(h); h["source_id"] = remap[h["source_id"]]
        k = (h["plant_id"], h["observation_date"])
        if k in hm:
            old["hydrology"][hm[k]] = h
        else:
            old["hydrology"].append(h); hm[k] = len(old["hydrology"]) - 1
    for pid, p in cx.plants.items():
        if pid not in {x["plant_id"] for x in old["plants"]}:
            old["plants"].append(p)
    # snapshot gon de commit
    today = str(dt.date.today())
    for tk, pref in (("seb", "seb-"), ("tbc", "tbc-"), ("chp", "chp-")):
        rows = [g for g in new_gen if g["plant_id"].startswith(pref) and (g["status"].startswith("partial") or g["frequency"] == "day")]
        if tk == "seb":
            rows = [g for g in rows if g["period_start"] >= (dt.date.today() - dt.timedelta(days=40)).isoformat()]
        if rows:
            d = SNAP_DIR / tk
            d.mkdir(parents=True, exist_ok=True)
            (d / f"{today}.json").write_text(json.dumps({"ticker": tk.upper(), "retrieved_at": NOW, "generation": rows}, ensure_ascii=False, indent=0), encoding="utf8")
    n_before = len(json.loads(OUT.read_text(encoding="utf8"))["generation"])
    if len(old["generation"]) < n_before or len(old["hydrology"]) < len(json.loads(OUT.read_text(encoding="utf8"))["hydrology"]):
        print("GIAM LICH SU - khong ghi", file=sys.stderr)
        return 3
    old["retrieved_at"] = NOW
    old["last_data_date"] = max(g["period_end"] for g in old["generation"])
    class _C: pass
    c = _C(); c.gen = old["generation"]
    old["coverage"] = coverage(c)
    tmp = OUT.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(old, ensure_ascii=False, indent=1), encoding="utf8")
    os.replace(tmp, OUT)
    print(f"incremental: +{n_new} moi, {n_upd} cap nhat; generation {n_before} -> {len(old['generation'])}")
    return 0



def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--backfill", action="store_true")
    ap.add_argument("--only", default="")
    ap.add_argument("--no-pdf", action="store_true")
    ap.add_argument("--build-only", action="store_true")
    ap.add_argument("--fetch-only", action="store_true")
    ap.add_argument("--prune", action="store_true", help="xoa PDF khong dung lam nguon (giu raw_file trong others_a.json)")
    a = ap.parse_args()
    if a.prune:
        return prune()
    if not (a.backfill or a.build_only or a.only or a.fetch_only or a.no_pdf):
        return incremental()          # mac dinh (CI): gop so moi vao others_a.json, khong PDF/OCR/raw
    only = [x.strip().upper() for x in a.only.split(",") if x.strip()] or ["SEB", "TBC", "CHP", "VPD", "AVC"]
    if not a.build_only:
        fn = {"SEB": lambda: seb_fetch(a.backfill), "TBC": lambda: tbc_fetch(a.no_pdf), "CHP": lambda: chp_fetch(a.no_pdf),
              "VPD": lambda: vpd_fetch(a.no_pdf), "AVC": lambda: avc_fetch(a.no_pdf)}
        for k in only:
            print("fetch", k, flush=True)
            fn[k]()
    if ERRORS:
        print("LOI:", *ERRORS[:20], sep="\n  ")
    if a.fetch_only:
        return 1 if ERRORS and not any(RAW.glob("**/*")) else 0
    return build()


if __name__ == "__main__":
    sys.exit(main() or 0)
