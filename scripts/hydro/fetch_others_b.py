#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Nguon 'others_b' - Hydropower Generation Monitor.

Cac ma thuy dien (ngoai nhom da co agent khac lo): TMP, DNH (website dhd.com.vn), DRL, TDB, ... ;
rà soát thêm HJS, NTH, BHA, GHC, S4A, HPD, ISH, BSA, SP2, NED, ND2, TTE (+ HLC khong phai thuy dien).

Chay:  python scripts/hydro/fetch_others_b.py [--backfill] [--only drl,tdb,tmp,ar] [--offline]
  - mac dinh: incremental (bo qua file raw da co; tai trang moi nhat cua DRL/TDB + sitemap).
  - --backfill: duyet toan bo lich su co the truy cap (sitemap DRL, danh muc TDB, bao cao thuong nien Vietstock static, tai lieu TMP).
  - --offline: chi dung data/raw/hydro/others_b da co, khong goi mang (dung de dung lai file json).
Ket qua: data/hydro/others_b.json (nhieu ticker), raw: data/raw/hydro/others_b/.
Neu nguon loi tam thoi: giu nguyen file cu va thoat ma loi (2). Schema: data/hydro/SCHEMA.md.
"""
import argparse
import datetime as dt
import html
import json
import os
import re
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

sys.stdout.reconfigure(encoding="utf-8") if hasattr(sys.stdout, "reconfigure") else None

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RAW = os.path.join(ROOT, "data", "raw", "hydro", "others_b")
OUT = os.path.join(ROOT, "data", "hydro", "others_b.json")
UA = "Mozilla/5.0 (compatible; FinSuccessHydroMonitor/1.0; public-disclosure-reader)"
CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE
RATE = 1.0
_last = [0.0]
OFFLINE = [False]
NET_ERRORS = []


# --------------------------------------------------------------------------- http
def fetch(url, dest, binary=False, retries=3, force=False):
    """Tai url ve dest (cache). Tra ve noi dung (str|bytes) hoac None neu loi/offline."""
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    if os.path.exists(dest) and not force:
        with open(dest, "rb") as f:
            d = f.read()
        return d if binary else d.decode("utf-8", "ignore")
    if OFFLINE[0]:
        return None
    for i in range(retries):
        wait = RATE - (time.time() - _last[0])
        if wait > 0:
            time.sleep(wait)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "vi,en;q=0.8"})
            d = urllib.request.urlopen(req, timeout=45, context=CTX).read()
            _last[0] = time.time()
            with open(dest, "wb") as f:
                f.write(d)
            return d if binary else d.decode("utf-8", "ignore")
        except urllib.error.HTTPError as e:
            _last[0] = time.time()
            if e.code in (403, 404, 410):
                NET_ERRORS.append((url, e.code))
                return None
            time.sleep(2 ** (i + 1))
        except Exception:  # noqa
            _last[0] = time.time()
            time.sleep(2 ** (i + 1))
    NET_ERRORS.append((url, "fail"))
    return None


def now_iso():
    return dt.datetime.now(dt.timezone(dt.timedelta(hours=7))).isoformat(timespec="seconds")


def num(s):
    """'4,82' / '37 , 08' / '9.477' -> float (dau , hoac . deu la dau thap phan trong cac thong bao nay)."""
    s = re.sub(r"\s+", "", s)
    if s.count(",") + s.count(".") > 1:  # 1.234,56 | 1,234.56
        if s.rfind(",") > s.rfind("."):
            s = s.replace(".", "").replace(",", ".")
        else:
            s = s.replace(",", "")
    else:
        s = s.replace(",", ".")
    return float(s)


def month_end(y, m):
    nxt = dt.date(y + (m == 12), m % 12 + 1, 1)
    return nxt - dt.timedelta(days=1)


def iso(d):
    return d.isoformat()


def text_of(h):
    h = re.sub(r"<(script|style)[^>]*>.*?</\1>", "", h, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", h))).strip()


class Out:
    def __init__(self):
        self.plants, self.generation, self.revenue, self.plan = [], [], [], []
        self.sources, self.issues, self.hydrology = [], [], []
        self.status = {}
        self._sid = {}
        self._byud = {}

    def seed(self, old):
        for k in ("plants", "generation", "revenue", "plan", "sources", "issues"):
            getattr(self, k).extend(old.get(k, []))
        for sx in self.sources:
            self._byud[(sx["url"], sx["document"], sx.get("page"))] = sx["source_id"]

    def new_sid(self):
        return "s%d" % (1 + max([int(x["source_id"][1:]) for x in self.sources] or [0]))

    def src(self, key, url, document, method, raw_file, pub=None, page=None):
        if key not in self._sid and (url, document, page) in self._byud:
            self._sid[key] = self._byud[(url, document, page)]
        if key not in self._sid:
            self._sid[key] = self.new_sid()
            self._byud[(url, document, page)] = self._sid[key]
            self._sid[key] = "s%d" % (len(self._sid) + 1)
            self.sources.append({"source_id": self._sid[key], "url": url, "document": document, "page": page,
                                 "extraction_method": method, "publication_date": pub,
                                 "retrieved_at": file_time(raw_file), "raw_file": rel(raw_file)})
        return self._sid[key]

    def gen(self, **k):
        r = {"plant_id": "", "frequency": "", "period_start": "", "period_end": "", "generation_gwh": None,
             "kind": "commercial", "status": "actual", "mtd_gwh": None, "qtd_gwh": None, "ytd_gwh": None,
             "plan_gwh": None, "qc_gwh": None, "orig_value": None, "orig_unit": "triệu kWh", "source_id": ""}
        r.update(k)
        self.generation.append(r)

    def issue(self, level, text):
        self.issues.append({"level": level, "text": text})


def rel(p):
    if not p:
        return None
    return os.path.relpath(p, ROOT).replace("\\", "/")


def file_time(p):
    try:
        return dt.datetime.fromtimestamp(os.path.getmtime(p), dt.timezone(dt.timedelta(hours=7))).isoformat(timespec="seconds")
    except Exception:  # noqa
        return now_iso()


def add_plant(o, **k):
    p = {"plant_id": "", "name": "", "aliases": [], "owner_ticker": "", "economic_ownership_pct": None,
         "installed_capacity_mw": None, "capacity_source": None, "province": "", "river_basin": "",
         "cod": None, "status": "operating"}
    p.update(k)
    if not any(x["plant_id"] == p["plant_id"] for x in o.plants):
        o.plants.append(p)


# --------------------------------------------------------------------------- DRL (monthly, pc3hp.com.vn)
DRL_BASE = "https://pc3hp.com.vn"


INCR = [False]
KNOWN_URLS = set()
KNOWN_DRL = set()


def drl(o, backfill):
    d = os.path.join(RAW, "drl")
    sm = fetch(DRL_BASE + "/post-sitemap.xml", os.path.join(RAW, "drl_post-sitemap.xml"), force=not OFFLINE[0])
    if sm is None:
        sm = open(os.path.join(RAW, "drl_post-sitemap.xml"), encoding="utf8").read() if os.path.exists(os.path.join(RAW, "drl_post-sitemap.xml")) else ""
    urls = [u for u in re.findall(r"<loc>([^<]+)</loc>", sm) if "san-luong-va-doanh-thu" in u]
    home = fetch(DRL_BASE + "/", os.path.join(RAW, "home_pc3hp_com_vn.html"), force=False) or ""
    for u in re.findall(r'href="(https://pc3hp\.com\.vn/tin-hoat-dong/drl-san-luong-va-doanh-thu[^"]+)"', home):
        if u not in urls:
            urls.append(u)
    add_plant(o, plant_id="drl-dray-hlinh-2", name="Đrây H'Linh 2", aliases=["Dray H'Linh 2"], owner_ticker="DRL")
    n = 0
    for u in sorted(set(urls)):
        slug = u.rstrip("/").split("/")[-1].replace(".html", "")
        fn = os.path.join(d, slug + ".html")
        recent = False
        if INCR[0]:
            ms = re.search(r"thang-0?(\d{1,2})-nam-(\d{4})", slug)
            if ms:
                ym = (int(ms.group(2)), int(ms.group(1)))
                t0 = dt.date.today()
                lim = (t0.year, t0.month - 2) if t0.month > 2 else (t0.year - 1, t0.month + 10)
                recent = ym >= lim
                if ym in KNOWN_DRL and not recent:
                    continue
            elif (u, ) and any(x[0] == u for x in o._byud):
                continue
        h = fetch(u, fn, force=(recent and not OFFLINE[0]))
        if h is None:
            continue
        m = re.search(r"thang-0?(\d{1,2})-nam-(\d{4})", slug)
        body = re.search(r'itemprop="text"[^>]*>(.*?)</div>\s*(?:<div class="fl-post|<footer|<!--)', h, re.S)
        tx = text_of(body.group(1) if body else h)
        tx = re.sub(r"(\d)\s*,\s*(\d)", r"\1,\2", tx)
        mm = re.search(r"tháng\s*(\d{1,2})\s*năm\s*(\d{4})", tx, re.I)
        if m and mm and (int(m.group(1)), int(m.group(2))) != (int(mm.group(1)), int(mm.group(2))):
            o.issue("warn", "DRL: slug %s khong khop tháng/năm trong nội dung (%s/%s); dùng nội dung." % (slug, mm.group(1), mm.group(2)))
        if mm:
            mo, yr = int(mm.group(1)), int(mm.group(2))
        elif m:
            mo, yr = int(m.group(1)), int(m.group(2))
        else:
            continue
        kv = [(m.start(), num(m.group(1))) for m in re.finditer(r"(\d+(?:,\d+)?)\s*triệu\s*kWh", tx, re.I)]
        sx = kv[0] if kv and re.search(r"tháng", tx[:kv[0][0]], re.I) else None
        sy = next(((p_, v_) for p_, v_ in kv[1:] if re.search(r"lũy\s*kế", tx[max(0, p_ - 60):p_], re.I)), None)
        rv = [(m.start(), num(m.group(1)), m.group(2).lower()) for m in re.finditer(r"(\d+(?:,\d+)?)\s*(tỷ|tỉ|triệu)\s*đồng", tx, re.I)]
        rm = rv[0] if rv and re.search(r"doanh thu", tx[max(0, rv[0][0] - 60):rv[0][0]], re.I) else None
        ry = next((x for x in rv[1:] if re.search(r"lũy\s*kế", tx[max(0, x[0] - 60):x[0]], re.I)), None)
        if not sx:
            o.issue("warn", "DRL: không đọc được sản lượng tháng %02d/%d (%s)" % (mo, yr, slug))
            continue
        sid = o.src("drl:" + slug, u, "DRL - Sản lượng và doanh thu tháng %02d/%d" % (mo, yr), "html_parser", fn)
        v = sx[1]
        ytd = sy[1] if sy else None
        o.gen(plant_id="drl-dray-hlinh-2", frequency="month", period_start=iso(dt.date(yr, mo, 1)),
              period_end=iso(month_end(yr, mo)), generation_gwh=round(v, 4), kind="commercial", status="actual",
              mtd_gwh=round(v, 4), ytd_gwh=round(ytd, 4) if ytd is not None else None,
              orig_value=v, orig_unit="triệu kWh", source_id=sid)
        if ytd is not None:
            pass  # ytd da luu trong cung dong thang
        if rm:
            vnd = rm[1] * (1e9 if rm[2] in ("tỷ", "tỉ") else 1e6)
            o.revenue.append({"plant_id": "drl-dray-hlinh-2", "period_start": iso(dt.date(yr, mo, 1)), "period_end": iso(month_end(yr, mo)),
                              "frequency": "month", "revenue_vnd": round(vnd), "definition": "doanh thu tiền điện (thương phẩm) theo thông báo DRL",
                              "vat_basis": "không rõ", "status": "actual", "orig_value": rm[1], "orig_unit": rm[2] + " đồng", "source_id": sid})
        n += 1
    o.status["DRL"] = None
    return n


# --------------------------------------------------------------------------- TDB (quarterly/annual, thuydiendinhbinh.com)
TDB_BASE = "https://thuydiendinhbinh.com"
TDB_CAT = TDB_BASE + "/category/thong-tin-moi/san-luong-dien/"
Q_ROMAN = {"I": 1, "II": 2, "III": 3, "IV": 4, "1": 1, "2": 2, "3": 3, "4": 4}
WORDNUM = {"một": 1, "hai": 2, "ba": 3, "bốn": 4, "năm": 5, "sáu": 6, "bảy": 7, "tám": 8, "chín": 9, "mười": 10}

SCOPE_RE = re.compile(
    r"(?P<month>tháng\s*(?P<mm>\d{1,2})\s*/\s*(?P<my>\d{4}))"
    r"|(?P<q1>qu[ýíy]\s*(?P<qn>IV|III|II|I|[1-4])\s*(?:/|\s*năm\s*|\s*-\s*)?\s*(?P<qy>\d{4})?)"
    r"|(?P<ytd>(?:lũy\s*kế|tổng\s*hợp|tính\s*đến\s*hết)?\s*(?:(?P<n>\d{1,2}|sáu|chín)\s*tháng(?:\s*đầu)?\s*(?:(?:của\s*)?năm)?\s*(?P<yy>\d{4})?))"
    r"|(?P<year>(?:cả\s*năm|tính\s*cả\s*năm|tính\s*đến\s*hết\s*năm|năm)\s*(?P<ay>\d{4}))",
    re.I)


def tdb_scopes(tx, title_year):
    """Tra ve list (pos, scope) trong van ban."""
    res = []
    for m in SCOPE_RE.finditer(tx):
        if m.group("month"):
            res.append((m.start(), ("month", int(m.group("my")), int(m.group("mm")))))
        elif m.group("q1"):
            qn = Q_ROMAN[m.group("qn").upper()]
            y = int(m.group("qy")) if m.group("qy") else None
            res.append((m.start(), ("quarter", y, qn)))
        elif m.group("ytd") and m.group("n"):
            n = m.group("n").lower()
            n = WORDNUM.get(n) or int(n)
            y = int(m.group("yy")) if m.group("yy") else None
            res.append((m.start(), ("ytd", y, n)))
        elif m.group("year"):
            res.append((m.start(), ("year", int(m.group("ay")), None)))
    return res


def tdb_parse(tx, title_year):
    vals = []
    scopes = tdb_scopes(tx, title_year)
    for m in re.finditer(r"(?:được|đạt|là|:)\s*([\d]+(?:[.,]\d+)?)\s*triệu\s*kWh", tx, re.I):
        cur = None
        for pos, sc in scopes:
            if pos < m.start():
                cur = sc
        if not cur:
            continue
        kind, y, n = cur
        if y is None:
            y = title_year
        vals.append((kind, y, n, num(m.group(1)), m.group(0)))
    return vals


def tdb(o, backfill):
    d = os.path.join(RAW, "tdb")
    posts = {}
    for p in range(1, 3 if INCR[0] else 12):
        u = TDB_CAT if p == 1 else TDB_CAT + "page/%d/" % p
        fn = os.path.join(RAW, "tdb_cat_p%d.html" % p)
        h = fetch(u, fn, force=(p <= 2 and not OFFLINE[0] and not backfill))
        if h is None:
            break
        found = 0
        for m in re.finditer(r'href="(https://thuydiendinhbinh\.com/[^"]+/)"[^>]*>([^<]*)<', h):
            x = html.unescape(m.group(2)).strip()
            if re.search(r"sản lượng|sản xuất kinh doanh|kết quả|SXKD", x, re.I) and "/category/" not in m.group(1):
                if m.group(1) not in posts:
                    found += 1
                posts[m.group(1)] = x
        if h and 'rel="next"' not in h and "/page/%d/" % (p + 1) not in h:
            break
    add_plant(o, plant_id="tdb-dinh-binh", name="Định Bình", owner_ticker="TDB")
    n = 0
    parsed = []
    for u, title in posts.items():
        if INCR[0] and any(k[0] == u for k in o._byud):
            continue
        slug = u.rstrip("/").split("/")[-1]
        fn = os.path.join(d, slug + ".html")
        h = fetch(u, fn)
        if h is None:
            continue
        mb = re.search(r'class="[^"]*entry-content[^"]*"(.*?)THÔNG BÁO MỚI NHẤT', h, re.S)
        tx = text_of(mb.group(1)) if mb else ""
        dd = re.search(r'datetime="([^"]+)"', h)
        pub = dd.group(1)[:10] if dd else None
        ty = re.search(r"(20\d{2})", title) or re.search(r"(20\d{2})", tx)
        title_year = int(ty.group(1)) if ty else None
        if not title_year:
            continue
        tx = tx.replace("Qúy", "Quý").replace("Qúi", "Quý").replace("Quí", "Quý").replace("quí", "quý").replace("qúy", "quý")
        vals = tdb_parse(tx, title_year)
        mt = re.search(r"Sản lượng điện\s+[Tt]riệu\s*kwh\s+(\d+(?:[.,]\d+)?)", tx)
        if mt and not any(k == "year" for k, *_ in vals):  # bang chi tieu nam (vd. ket qua kinh doanh nam 2021)
            vals.append(("year", title_year, 0, num(mt.group(1)), mt.group(0)))
        if re.search(r"9 tháng|chín tháng", title, re.I):  # post 9 thang 2019: noi dung ghi 'quy II' nhung la quy III (YTD9-YTD6 = 3,095)
            fixed = []
            for kind, y, nn, v, raw in vals:
                if kind == "quarter" and nn == 2:
                    o.issue("warn", "TDB: bài '%s' ghi 'quý II' cho %.3f tr.kWh nhưng tiêu đề là 9 tháng và lũy kế 9T − 6T khớp giá trị này; ghi nhận là quý III (giữ nguyên số)." % (title, v))
                    nn = 3
                fixed.append((kind, y, nn, v, raw))
            vals = fixed
        parsed.append((u, title, pub, tx, vals))
    # ghi quan sat
    seen = {}
    for u, title, pub, tx, vals in parsed:
        slug = u.rstrip("/").split("/")[-1]
        fn = os.path.join(d, slug + ".html")
        sid = o.src("tdb:" + slug, u, "Định Bình - " + title, "html_parser", fn, pub)
        for kind, y, nn, v, raw in vals:
            if kind == "month":
                key = ("month", y, nn)
            elif kind == "quarter":
                key = ("quarter", y, nn)
            elif kind == "ytd":
                key = ("ytd", y, nn)
            else:
                key = ("year", y, 0)
            if key in seen and abs(seen[key][0] - v) > 1e-9:
                o.issue("warn", "TDB: %s %s có hai giá trị khác nhau (%s vs %s tr.kWh); giữ cả hai theo nguồn." % (key, slug, seen[key][0], v))
            seen.setdefault(key, (v, sid, slug))
            o_period = None
            if kind == "month":
                ps, pe, fr = dt.date(y, nn, 1), month_end(y, nn), "month"
                o.gen(plant_id="tdb-dinh-binh", frequency=fr, period_start=iso(ps), period_end=iso(pe), generation_gwh=v,
                      mtd_gwh=v, orig_value=v, source_id=sid)
            elif kind == "quarter":
                ps, pe = dt.date(y, 3 * nn - 2, 1), month_end(y, 3 * nn)
                o.gen(plant_id="tdb-dinh-binh", frequency="quarter", period_start=iso(ps), period_end=iso(pe), generation_gwh=v,
                      qtd_gwh=v, orig_value=v, source_id=sid)
            elif kind == "year":
                o.gen(plant_id="tdb-dinh-binh", frequency="year", period_start=iso(dt.date(y, 1, 1)), period_end=iso(dt.date(y, 12, 31)),
                      generation_gwh=v, ytd_gwh=v, orig_value=v, source_id=sid)
            else:  # luy ke n thang: dong 'month' (thang cuoi) khong co san luong thang, chi co ytd
                if nn == 12:
                    o.gen(plant_id="tdb-dinh-binh", frequency="year", period_start=iso(dt.date(y, 1, 1)), period_end=iso(dt.date(y, 12, 31)),
                          generation_gwh=v, ytd_gwh=v, orig_value=v, source_id=sid)
                else:
                    o.gen(plant_id="tdb-dinh-binh", frequency="month", period_start=iso(dt.date(y, nn, 1)), period_end=iso(month_end(y, nn)),
                          generation_gwh=None, status="partial_ytd", ytd_gwh=v, orig_value=v, source_id=sid)
            n += 1
    return n, len(posts)



# --------------------------------------------------------------------------- TMP (cong bo thong tin tmhpp.com.vn)
TMP_BASE = "https://tmhpp.com.vn/"
TMP_PAGES = ["co-dong/bao-cao-tai-chinh", "co-dong/thong-tin-co-dong", "co-dong/bao-cao-thuong-nien", "co-dong/nghi-quyet-dhcd", "co-dong/thong-tin-dn-cong-bo"]
TMP_WANT = re.compile(r"giải trình|SXKD|sản xuất kinh doanh|sản lượng|giữa niên độ", re.I)
TMP_C, TMP_S = "tmp-company-consolidated", "tmp-company-separate"


def tmp_index(backfill):
    """Doc danh muc tai lieu co dong cua TMP (ca danh sach nam trong HTML, loc o client). Tai pdf lien quan SXKD khi --backfill."""
    idx = []
    for pg in TMP_PAGES:
        fn = os.path.join(RAW, "tmp_" + pg.replace("/", "_") + ".html")
        h = fetch(TMP_BASE + pg, fn, force=(backfill and not OFFLINE[0]))
        if not h:
            continue
        for blk in re.split(r'<div class="Items jItemsShow">', h)[1:]:
            d = re.search(r'class="iDay">([^<]*)', blk)
            t = re.search(r'class="iTitle">([^<]*)', blk)
            fl = sorted(set(re.findall(r'<a href="(\./upload/[^"]+)"', blk)))
            idx.append({"page": pg, "date": d.group(1).strip() if d else "", "title": html.unescape(t.group(1)).strip() if t else "", "files": fl})
    os.makedirs(RAW, exist_ok=True)
    with open(os.path.join(RAW, "tmp_index.json"), "w", encoding="utf8") as f:
        json.dump(idx, f, ensure_ascii=False, indent=0)
    if backfill and not OFFLINE[0]:
        for it in idx:
            if TMP_WANT.search(it["title"]):
                for u in it["files"]:
                    if u.lower().endswith(".pdf"):
                        fetch(TMP_BASE + u[2:], os.path.join(RAW, "tmp_docs", u.split("/")[-1]), binary=True)
    return idx


def tmp_doc(idx, date, substr, nth=0):
    c = [it for it in idx if it["date"] == date and substr.lower() in it["title"].lower()]
    if not c:
        return None
    it = c[0]
    u = [x for x in it["files"] if x.lower().endswith(".pdf")]
    if not u:
        return None
    u = u[min(nth, len(u) - 1)]
    return {"title": it["title"], "url": TMP_BASE + u[2:], "file": os.path.join(RAW, "tmp_docs", u.split("/")[-1]), "date": date}


# (ngay, tieu de chua, [(plant, loai, nam, chi_so, trieu_kWh, ghi_chu)]) - doc tu lop OCR cua PDF quet
TMP_DOCS = [
    ("22-10-2021", "Giải trình kết quả kinh doanh hợp nhất quý III năm 2021", [(TMP_C, "quarter", 2021, 3, 232.05, ""), (TMP_C, "quarter", 2020, 3, 178.14, "số so sánh cùng kỳ nêu trong giải trình")]),
    ("22-10-2021", "Giải trình kết quả kinh doanh quý III năm 2021", [(TMP_S, "quarter", 2021, 3, 195.33, ""), (TMP_S, "quarter", 2020, 3, 148.6, "số so sánh cùng kỳ nêu trong giải trình")]),
    ("22-10-2021", "Giải trình kết quả kinh doanh hợp nhất 6 tháng đầu năm 2021", [(TMP_C, "h1", 2021, 6, 276.001, "")]),
    ("22-10-2021", "Giải trình kết quả kinh doanh 6 tháng đầu năm 2021", [(TMP_S, "h1", 2021, 6, 253.01, ""), (TMP_S, "h1", 2020, 6, 251.90, "số so sánh cùng kỳ")]),
    ("30-01-2023", "Giải trình kết quả kinh doanh hợp nhất quý II năm 2022", [(TMP_C, "quarter", 2022, 2, 223.22, "chênh lệch 68,36 nêu trong văn bản khớp"), (TMP_C, "quarter", 2021, 2, 154.86, "so sánh cùng kỳ; chênh lệch 68,36 khớp")]),
    ("30-01-2023", "Giải trình kết quả kinh doanh riêng quý II năm 2022", [(TMP_S, "quarter", 2022, 2, 199.92, "chênh lệch 60,88 nêu trong văn bản khớp"), (TMP_S, "quarter", 2021, 2, 139.04, "so sánh cùng kỳ; chênh lệch 60,88 khớp")]),
    ("20-10-2020", "Giải trình kết quả kinh doanh hợp nhất quý III năm 2020", [(TMP_C, "quarter", 2020, 3, 176.86, ""), (TMP_C, "quarter", 2019, 3, 228.12, "so sánh cùng kỳ")]),
    ("20-10-2020", "Giải trình kết quả kinh doanh quý III năm 2020", [(TMP_S, "quarter", 2020, 3, 147.33, ""), (TMP_S, "quarter", 2019, 3, 190.17, "so sánh cùng kỳ")]),
    ("15-08-2019", "Giải trình kết quả kinh doanh hợp nhất 6 tháng đầu năm 2019", [(TMP_C, "h1", 2019, 6, 262.912, ""), (TMP_C, "h1", 2018, 6, 411.265, "so sánh cùng kỳ")]),
    ("15-08-2019", "Giải trình kết quả kinh doanh  6 tháng đầu năm 2019", [(TMP_S, "h1", 2019, 6, 246.459, ""), (TMP_S, "h1", 2018, 6, 388.042, "so sánh cùng kỳ")]),
    ("18-07-2019", "Giải trình kết quả kinh doanh hợp nhất quý II năm 2019", [(TMP_C, "quarter", 2019, 2, 137.902, ""), (TMP_C, "quarter", 2018, 2, 244.515, "so sánh cùng kỳ")]),
    ("18-07-2019", "Giải trình kết quả kinh doanh quý II năm 2019", [(TMP_S, "quarter", 2019, 2, 126.353, ""), (TMP_S, "quarter", 2018, 2, 229.545, "so sánh cùng kỳ (văn bản ghi nhầm năm 2017)")]),
    ("19-10-2018", "Giải trình kết quả kinh doanh hợp nhất quý III năm 2018", [(TMP_C, "quarter", 2018, 3, 284.1, ""), (TMP_C, "quarter", 2017, 3, 247.9, "so sánh cùng kỳ")]),
    ("19-10-2018", "Giải trình kết quả kinh doanh quý III năm 2018", [(TMP_S, "quarter", 2018, 3, 244.0, "")]),
    ("21-08-2014", "Giải trình SXKD hợp nhất quý 2 năm 2014", [(TMP_C, "quarter", 2014, 2, 248.7, ""), (TMP_C, "quarter", 2013, 2, 198.9, "so sánh cùng kỳ")]),
    ("21-08-2014", "Giải trình SXKD quý 2 năm 2014", [(TMP_S, "quarter", 2014, 2, 238.4, "")]),
]
# van ban co lop chu tot: luy ke 6 thang, 'san luong dien khai thac'
TMP_CLEAN = [
    ("28-08-2026", "Báo cáo tài chính hợp nhất giữa niên độ 2026", 0, [(TMP_C, "h1", 2026, 6, 381.204), (TMP_C, "h1", 2025, 6, 367.25)]),
    ("28-08-2026", "Báo cáo tài chính riêng giữa niên độ 2026", 0, [(TMP_S, "h1", 2026, 6, 360.148), (TMP_S, "h1", 2025, 6, 341.08)]),
]


def add_tmp(o, idx):
    add_plant(o, plant_id=TMP_S, name="TMP - toàn công ty (báo cáo riêng: thủy điện Thác Mơ + điện mặt trời Thác Mơ)", owner_ticker="TMP", status="aggregate")
    add_plant(o, plant_id=TMP_C, name="TMP - hợp nhất (gồm công ty con Thủy điện Đăkrơsa 61,17%, Mỹ Hưng Tây Nguyên)", owner_ticker="TMP", status="aggregate")
    add_plant(o, plant_id="tmp-thac-mo", name="Thủy điện Thác Mơ", owner_ticker="TMP", installed_capacity_mw=150, capacity_source="tmhpp.com.vn/gioi-thieu/gioi-thieu-chung",
              province="Đồng Nai (trước đây Bình Phước)", river_basin="Sông Bé", cod="1995-01-01", status="operating")
    add_plant(o, plant_id="tmp-solar-thac-mo", name="Điện mặt trời Thác Mơ", owner_ticker="TMP", installed_capacity_mw=50, capacity_source="TMP giải trình Q3/2021 (50 MWp)",
              cod="2020-12-10", status="operating")
    n = 0
    for date, sub, recs in TMP_DOCS:
        d = tmp_doc(idx, date, sub)
        if not d or not os.path.exists(d["file"]):
            o.issue("warn", "TMP: không tìm thấy file '%s' (%s) - chạy --backfill." % (sub, date))
            continue
        sid = o.src("tmp:" + os.path.basename(d["file"]), d["url"], "TMP - " + d["title"], "ocr", d["file"], date)
        for pid, kind, y, i, v, note in recs:
            nt = "OCR từ PDF quét" + ("; " + note if note else "")
            if kind == "quarter":
                o.gen(plant_id=pid, frequency="quarter", period_start=iso(dt.date(y, 3 * i - 2, 1)), period_end=iso(month_end(y, 3 * i)), generation_gwh=v,
                      kind="generated", status="actual", qtd_gwh=v, orig_value=v, source_id=sid, note=nt)
            else:
                o.gen(plant_id=pid, frequency="month", period_start=iso(dt.date(y, 6, 1)), period_end=iso(dt.date(y, 6, 30)), generation_gwh=None,
                      kind="generated", status="partial_ytd", ytd_gwh=v, orig_value=v, source_id=sid, note="lũy kế 6 tháng; " + nt)
            n += 1
    for date, sub, nth, recs in TMP_CLEAN:
        d = tmp_doc(idx, date, sub, nth)
        if not d or not os.path.exists(d["file"]):
            o.issue("warn", "TMP: không tìm thấy file '%s' (%s) - chạy --backfill." % (sub, date))
            continue
        sid = o.src("tmp:" + os.path.basename(d["file"]), d["url"], "TMP - " + d["title"] + " (giải trình)", "pdf_table", d["file"], date)
        for pid, kind, y, i, v in recs:
            o.gen(plant_id=pid, frequency="month", period_start=iso(dt.date(y, 6, 1)), period_end=iso(dt.date(y, 6, 30)), generation_gwh=None,
                  kind="generated", status="partial_ytd", ytd_gwh=v, orig_value=v, source_id=sid, note="lũy kế 6 tháng, 'sản lượng điện khai thác' (giải trình BCTC)")
            n += 1
    return n


def add_tmp_plans(o, idx):
    d = tmp_doc(idx, "15-06-2026", "Kế hoạch sản xuất kinh doanh năm 2026", 0)
    if d and os.path.exists(d["file"]):
        sid = o.src("tmp:" + os.path.basename(d["file"]), d["url"], "TMP - " + d["title"], "pdf_table", d["file"], "2026-06-15")
        plan_row(o, TMP_S, 2026, 762.0, sid, "đầu năm", "sản lượng điện sản xuất kế hoạch 762 (thương phẩm 757)")
    d2 = tmp_doc(idx, "07-11-2026", "Quyết định HĐQT Công ty phê duyệt điều chỉnh", 0)
    if d2 and os.path.exists(d2["file"]):
        sid = o.src("tmp:" + os.path.basename(d2["file"]), d2["url"], "TMP - " + d2["title"], "pdf_table", d2["file"], "2026-11-07")
        plan_row(o, "tmp-thac-mo", 2026, 693.0, sid, "đầu năm", "thủy điện: kế hoạch 693; ước thực hiện 734")
        plan_row(o, "tmp-solar-thac-mo", 2026, 69.0, sid, "đầu năm", "điện mặt trời: kế hoạch 69; ước thực hiện 72")
        plan_row(o, TMP_S, 2026, 806.0, sid, "điều chỉnh", "ước thực hiện cả năm sau điều chỉnh bổ sung = 734 thủy điện + 72 điện mặt trời (ước tính, không phải thực tế)")


# --------------------------------------------------------------------------- bao cao thuong nien (Vietstock static)
AR_EX = {"TMP": "HOSE", "DRL": "HOSE", "S4A": "HOSE", "GHC": "HNX", "TTE": "HOSE", "HJS": "HNX", "NTH": "HNX", "DNH": "HNX", "BHA": "UPCOM",
         "HPD": "HNX", "ISH": "HNX", "BSA": "HNX", "SP2": "UPCOM", "NED": "HNX", "ND2": "HNX", "TDB": "HNX"}


def ar_download(backfill):
    """Tai bao cao thuong nien (pdf) tu static2.vietstock.vn; khong co thi ghi .none. Mac dinh chi nam 2024-2025; --backfill: tu 2012."""
    d = os.path.join(RAW, "ar")
    os.makedirs(d, exist_ok=True)
    got = 0
    for y in range(2025, 2011 if backfill else 2023, -1):
        for t in AR_EX:
            fn = os.path.join(d, "%s_%d.pdf" % (t, y))
            if os.path.exists(fn) or os.path.exists(fn + ".none") or OFFLINE[0]:
                continue
            ok = False
            for ex in [AR_EX[t]] + [e for e in ("HNX", "UPCOM") if e != AR_EX[t]][:1]:
                u = "https://static2.vietstock.vn/data/%s/%d/BCTN/VN/%s_Baocaothuongnien_%d.pdf" % (ex, y, t, y)
                b = fetch(u, fn + ".tmp", binary=True, retries=1)
                if b and b[:4] == b"%PDF" and len(b) > 50000:
                    os.replace(fn + ".tmp", fn)
                    ok, got = True, got + 1
                    break
                if os.path.exists(fn + ".tmp"):
                    os.remove(fn + ".tmp")
            if not ok:
                open(fn + ".none", "w").write("không có trên static2.vietstock.vn (%s)" % now_iso())
    return got


def ar_url(t, y):
    return "https://static2.vietstock.vn/data/%s/%d/BCTN/VN/%s_Baocaothuongnien_%d.pdf" % (AR_EX[t], y, t, y)


def ar_src(o, t, y, page, method="pdf_table"):
    f = os.path.join(RAW, "ar", "%s_%d.pdf" % (t, y))
    return o.src("ar:%s:%d:%s" % (t, y, page), ar_url(t, y), "%s - Báo cáo thường niên %d" % (t, y), method, f, None, page)


def year_row(o, plant, y, gwh, orig, unit, kind, sid, plan=None, note=None, status="actual"):
    r = dict(plant_id=plant, frequency="year", period_start=iso(dt.date(y, 1, 1)), period_end=iso(dt.date(y, 12, 31)), generation_gwh=round(gwh, 6),
             kind=kind, status=status, ytd_gwh=round(gwh, 6), plan_gwh=plan, orig_value=orig, orig_unit=unit, source_id=sid)
    if note:
        r["note"] = note
    o.gen(**r)


def plan_row(o, plant, y, gwh, sid, version="không rõ", note=None):
    r = {"plant_id": plant, "year": y, "plan_gwh": gwh, "plan_revenue_vnd": None, "version": version, "source_id": sid}
    if note:
        r["note"] = note
    o.plan.append(r)


# --------------------------------------------------------------------------- so lieu nam tu BCTN (doc tay tu bang trong PDF; trang ghi trong sources.page)
def curated_annual(o):
    A = ar_src
    # DRL
    P = "drl-dray-hlinh-2"
    for y, v, unit, orig, doc_y, pg in [(2018, 68.25, "triệu kWh", 68.25, 2019, 22), (2019, 66.57, "triệu kWh", 66.57, 2019, 22), (2020, 80.370603, "kWh", 80370603, 2020, 31),
                                          (2021, 79.401738, "kWh", 79401738, 2021, 31), (2022, 96.893024, "kWh", 96893024, 2022, 36), (2023, 90.535545, "kWh", 90535545, 2023, 35),
                                          (2024, 75.637224, "kWh", 75637224, 2025, 13), (2025, 86.261492, "kWh", 86261492, 2025, 13)]:
        year_row(o, P, y, v, orig, unit, "commercial", A(o, "DRL", doc_y, pg), note="BCTN: 'Sản lượng điện thương phẩm'")
    for y, v, doc_y, pg in [(2020, 65.0, 2019, 42), (2021, 71.0, 2020, 31), (2022, 72.5, 2021, 31), (2023, 75.0, 2022, 36), (2024, 75.0, 2023, 35), (2025, 75.3, 2025, 32), (2026, 75.76, 2025, 32)]:
        plan_row(o, P, y, v, A(o, "DRL", doc_y, pg), "đầu năm", "kế hoạch sản lượng thương phẩm theo BCTN")
    # DNH
    for pid, name, cap, cs in [("dnh-da-nhim", "Đa Nhim", 160, "DNH BCTN 2023: 160 MW"), ("dnh-song-pha", "Sông Pha", None, None), ("dnh-da-nhim-mr", "Đa Nhim mở rộng", 80, "DNH BCTN 2023: tổ máy H5 80 MW"),
                               ("dnh-ham-thuan", "Hàm Thuận", None, None), ("dnh-da-mi", "Đa Mi", None, None), ("dnh-da-mi-solar", "Điện mặt trời Đa Mi", 47.5, "DNH BCTN 2023: 47,5 MWp")]:
        add_plant(o, plant_id=pid, name=name, owner_ticker="DNH", installed_capacity_mw=cap, capacity_source=cs)
    add_plant(o, plant_id="dnh-company", name="DNH - toàn công ty (hợp nhất)", owner_ticker="DNH", status="aggregate")
    s20, s21 = A(o, "DNH", 2020, 25), A(o, "DNH", 2021, 27)
    for pid, v20, v21 in [("dnh-da-nhim", 907631130, 1003476928), ("dnh-song-pha", 44612841, 47722199), ("dnh-da-nhim-mr", 239735621, 310109401),
                          ("dnh-ham-thuan", 779692498, 1017469250), ("dnh-da-mi", 472513267, 608361254), ("dnh-da-mi-solar", 71497809, 63071214)]:
        year_row(o, pid, 2020, v20 / 1e6, v20, "kWh", "generated", s20, note="BCTN: sản lượng điện sản xuất từng nhà máy")
        year_row(o, pid, 2021, v21 / 1e6, v21, "kWh", "generated", s21, note="BCTN: sản lượng điện sản xuất từng nhà máy")
    year_row(o, "dnh-company", 2020, 2515.683166, 2515683166, "kWh", "generated", s20)
    year_row(o, "dnh-company", 2021, 3050.210246, 3050210246, "kWh", "generated", s21)
    year_row(o, "dnh-company", 2022, 3105.5, 3105.5, "triệu kWh", "generated", A(o, "DNH", 2022, 16), note="BCTN 2022 (hợp nhất)")
    s23 = A(o, "DNH", 2023, 23)
    year_row(o, "dnh-company", 2023, 3099.98, 3099.98, "Tr.kWh", "generated", s23, plan=2884.28)
    year_row(o, "dnh-company", 2023, 3077.39, 3077.39, "Tr.kWh", "commercial", s23, plan=2860.49)
    plan_row(o, "dnh-company", 2023, 2884.28, s23, "đầu năm", "sản lượng sản xuất (thương phẩm 2.860,49)")
    s24 = o.src("dnh:ar2024", "https://static2.vietstock.vn/vietstock/2025/4/21/3_dnh_2025_4_21_c54ec6a_en_annualreport_2024.pdf", "DNH - Annual Report 2024 (EN)", "pdf_table",
                os.path.join(RAW, "dnh", "3_dnh_2025_4_21_c54ec6a_en_annualreport_2024.pdf"), "2025-04-21", 23)
    year_row(o, "dnh-company", 2024, 2745.52, 2745.52, "million kWh", "generated", s24, plan=3111.0)
    year_row(o, "dnh-company", 2024, 2728.08, 2728.08, "million kWh", "commercial", s24, plan=3086.0)
    plan_row(o, "dnh-company", 2024, 3111.0, s24, "đầu năm", "sản lượng sản xuất (thương phẩm 3.086)")
    s25 = o.src("dnh:news2025", "https://baolamdong.vn/cong-ty-dhd-hoan-thanh-xuat-sac-nhiem-vu-nam-2025-418210.html", "Báo Lâm Đồng 13/01/2026 - Công ty DHD hoàn thành xuất sắc nhiệm vụ năm 2025",
                "html_parser", os.path.join(RAW, "dnh", "baolamdong_2026-01-13_dhd_2025.html"), "2026-01-13")
    year_row(o, "dnh-company", 2025, 3202.7, 3202.7, "triệu kWh", "generated", s25, note="báo chí dẫn họp tổng kết ngày 12/01/2026: 'sản lượng điện thực hiện', vượt chỉ tiêu 11,22%; chưa đối chiếu BCTN 2025")
    # BSA
    add_plant(o, plant_id="bsa-srepok-4a", name="Srêpôk 4A", owner_ticker="BSA", installed_capacity_mw=64, capacity_source="BSA BCTN 2023 tr.7 (64 MW, 2 tổ máy)", river_basin="Srêpôk")
    for y, v, pg in [(2021, 265.37, 12), (2022, 322.94, 14), (2023, 280.91, 14)]:
        sid = A(o, "BSA", y, pg)
        year_row(o, "bsa-srepok-4a", y, v, v, "triệu kWh", "commercial", sid, plan=230.0, note="BCTN: 'Sản lượng điện thương mại'")
        plan_row(o, "bsa-srepok-4a", y, 230.0, sid, "đầu năm")
    # S4A
    add_plant(o, plant_id="s4a-se-san-4a", name="Sê San 4A", owner_ticker="S4A", river_basin="Sê San", province="Gia Lai")
    for y, v, pg in [(2020, 263.752, 8), (2021, 325.220, 6), (2022, 355.618, 6), (2023, 328.246, 6)]:
        sid = A(o, "S4A", y, pg)
        year_row(o, "s4a-se-san-4a", y, v, v, "triệu kWh", "commercial", sid, plan=331.0)
        plan_row(o, "s4a-se-san-4a", y, 331.0, sid, "đầu năm")
    # BHA
    add_plant(o, plant_id="bha-bac-ha", name="Bắc Hà", owner_ticker="BHA", province="Lào Cai")
    for y, v, doc_y, pg in [(2020, 326.21, 2021, 7), (2021, 263.27, 2021, 7), (2022, 343.90, 2023, 17), (2023, 301.40, 2023, 17)]:
        year_row(o, "bha-bac-ha", y, v, v, "Triệu kWh", "commercial", A(o, "BHA", doc_y, pg), note="bảng BCTN ghi 'sản lượng điện thương phẩm'; phần lời ghi 'sản lượng điện sản xuất'")
    # NTH (lop OCR; chi nhan so khop ty le trong bang)
    add_plant(o, plant_id="nth-nuoc-trong", name="Nước Trong", owner_ticker="NTH", province="Quảng Ngãi")
    for y, v, kh, doc_y, pg in [(2019, 76.34, None, 2020, 7), (2020, 77.12, 49.07, 2020, 7), (2021, 82.42, 63.13, 2021, 7), (2022, 112.65, 67.77, 2022, 7), (2023, 96.27, 67.83, 2023, 7)]:
        sid = A(o, "NTH", doc_y, pg, method="ocr")
        year_row(o, "nth-nuoc-trong", y, v, v, "Tr.kwh", "commercial", sid, plan=kh, note="OCR PDF; số khớp tỷ lệ TH/KH và TH/năm trước trong bảng")
        if kh:
            plan_row(o, "nth-nuoc-trong", y, kh, sid, "đầu năm")
    plan_row(o, "nth-nuoc-trong", 2024, 68.31, A(o, "NTH", 2023, 20, method="ocr"), "đầu năm")
    # GHC
    add_plant(o, plant_id="ghc-company", name="GHC - toàn công ty (thủy điện + điện mặt trời Hàm Phú 2)", owner_ticker="GHC", installed_capacity_mw=72, capacity_source="GHC BCTN 2023 tr.23: 72 MW vận hành", status="aggregate")
    year_row(o, "ghc-company", 2023, 209.0, 209, "triệu kWh", "commercial", A(o, "GHC", 2023, 30), note="BCTN 2023: 'Sản lượng điện bán ra 209 triệu kWh' (làm tròn); cộng dồn 2010-2023: 2.016 triệu kWh")
    # TMP nam
    t24 = o.src("tmp:ar2024", "https://tmhpp.com.vn/upload/shareholderrelations/20250417---TMP---Bao-cao-thuong-nien-nam-2024.pdf", "TMP - Báo cáo thường niên 2024", "pdf_table",
                os.path.join(RAW, "tmp_ar", "TMP_AR2024_tmhpp.pdf"), "2025-04-17", 17)
    year_row(o, TMP_S, 2020, 486.0, 486, "triệu kWh", "generated", A(o, "TMP", 2020, 16, method="ocr"), plan=630.0, note="BCTN 2020 (OCR): công ty mẹ 486 (kế hoạch 630); BCTN 2021 ghi cột TH 2020 = 491")
    year_row(o, TMP_S, 2020, 482.0, 482, "triệu kWh", "commercial", A(o, "TMP", 2020, 16, method="ocr"), plan=624.0)
    s21t = A(o, "TMP", 2021, 7)
    year_row(o, TMP_S, 2021, 734.0, 734, "triệu kWh", "generated", s21t, plan=681.0)
    year_row(o, TMP_S, 2021, 729.0, 729, "triệu kWh", "commercial", s21t, plan=675.0)
    s22t = A(o, "TMP", 2022, 7)
    year_row(o, TMP_S, 2022, 939.0, 939, "triệu kWh", "generated", s22t, plan=739.0)
    year_row(o, TMP_S, 2022, 932.0, 932, "triệu kWh", "commercial", s22t, plan=734.0)
    s23t = A(o, "TMP", 2023, 7)
    year_row(o, TMP_S, 2023, 808.0, 808, "triệu kWh", "generated", s23t, plan=801.0)
    year_row(o, TMP_S, 2023, 802.0, 802, "triệu kWh", "commercial", s23t, plan=795.0)
    year_row(o, TMP_S, 2024, 820.0, 820, "triệu kWh", "generated", t24, plan=723.0)
    year_row(o, TMP_S, 2024, 815.0, 815, "triệu kWh", "commercial", t24, plan=718.0)
    s23c = A(o, "TMP", 2023, 18)
    for y, g, c, sid in [(2022, 1041.0, 1035.0, s23c), (2023, 898.0, 892.0, s23c), (2024, 903.0, 898.0, t24)]:
        year_row(o, TMP_C, y, g, g, "triệu kWh", "generated", sid, note="bảng hợp nhất trong BCTN")
        year_row(o, TMP_C, y, c, c, "triệu kWh", "commercial", sid, note="bảng hợp nhất trong BCTN")
    plan_row(o, TMP_S, 2025, 732.0, t24, "đầu năm", "sản xuất: thủy điện Thác Mơ 663 + điện mặt trời 69 (BCTN 2024 tr.23)")


# --------------------------------------------------------------------------- tong hop: derive, validate, coverage, status
def derive(o):
    """Quy tinh tu luy ke (calculated_from_cumulative) cho TDB, chi khi hai moc lien tiep cung nam va chua co so cong bo truc tiep."""
    added = 0
    rows = [r for r in o.generation if r["plant_id"] == "tdb-dinh-binh"]
    ytd, dq = {}, {}
    for r in rows:
        y, mm = int(r["period_end"][:4]), int(r["period_end"][5:7])
        if r["frequency"] == "quarter" and r["status"] == "actual" and r["generation_gwh"] is not None:
            dq[(y, mm // 3)] = r["generation_gwh"]
            if mm == 3:
                ytd[(y, 3)] = (r["generation_gwh"], r["source_id"])
        if r["frequency"] == "month" and r["status"] == "partial_ytd":
            ytd[(y, mm)] = (r["ytd_gwh"], r["source_id"])
        if r["frequency"] == "year" and r["status"] == "actual":
            ytd[(y, 12)] = (r["generation_gwh"], r["source_id"])
    for (y, mm), (v, sid) in sorted(ytd.items()):
        prev = {6: 3, 9: 6, 12: 9}.get(mm)
        if not prev or (y, prev) not in ytd:
            continue
        q = mm // 3
        dv = v - ytd[(y, prev)][0]
        if (y, q) in dq:
            if abs(dq[(y, q)] - dv) > max(0.06, 0.02 * abs(dv)):
                o.issue("warn", "TDB: quý %d/%d số công bố trực tiếp %.3f lệch (lũy kế − lũy kế kỳ trước) %.3f > 2%%." % (q, y, dq[(y, q)], dv))
        else:
            o.gen(plant_id="tdb-dinh-binh", frequency="quarter", period_start=iso(dt.date(y, 3 * q - 2, 1)), period_end=iso(month_end(y, 3 * q)), generation_gwh=round(dv, 4),
                  kind="commercial", status="calculated_from_cumulative", qtd_gwh=round(dv, 4), orig_value=round(dv, 4), orig_unit="triệu kWh", source_id=sid,
                  note="= lũy kế %d tháng − lũy kế %d tháng" % (mm, prev))
            added += 1
    return added


def validate(o):
    cap = {p["plant_id"]: p["installed_capacity_mw"] for p in o.plants if p.get("installed_capacity_mw")}
    for r in o.generation:
        c = cap.get(r["plant_id"])
        if not c or r["generation_gwh"] is None:
            continue
        ps, pe = dt.date.fromisoformat(r["period_start"]), dt.date.fromisoformat(r["period_end"])
        mx = c * (((pe - ps).days + 1) * 24) / 1000.0
        if r["generation_gwh"] > mx * 1.0001:
            o.issue("error", "%s %s..%s: %.3f GWh vượt công suất×giờ (%.1f GWh với %s MW)." % (r["plant_id"], r["period_start"], r["period_end"], r["generation_gwh"], mx, c))
        elif r["generation_gwh"] > 0.85 * mx and r["frequency"] != "month":
            o.issue("info", "%s %s..%s: %.1f GWh = %.0f%% công suất×giờ (cao, cần xác minh công suất)." % (r["plant_id"], r["period_start"], r["period_end"], r["generation_gwh"], 100 * r["generation_gwh"] / mx))
    ann = {(r["plant_id"], int(r["period_start"][:4])): r["generation_gwh"] for r in o.generation if r["frequency"] == "year" and r["status"] == "actual" and r["kind"] == "commercial"}
    months = {}
    ytdm = {}
    for r in o.generation:
        if r["frequency"] == "month" and r["status"] == "actual" and r["generation_gwh"] is not None:
            k = (r["plant_id"], int(r["period_start"][:4]))
            months.setdefault(k, {})[int(r["period_start"][5:7])] = r["generation_gwh"]
            if r.get("ytd_gwh") is not None:
                ytdm.setdefault(k, {})[int(r["period_start"][5:7])] = r["ytd_gwh"]
    for (pid, y), mm in sorted(months.items()):
        if pid.startswith("tdb"):
            continue
        if len(mm) == 12 and (pid, y) in ann:
            s = sum(mm.values())
            diff = (s - ann[(pid, y)]) / ann[(pid, y)] * 100
            o.issue("info" if abs(diff) <= 1 else "warn", "%s %d: tổng 12 tháng thông báo = %.3f GWh vs BCTN %.3f GWh (%+.2f%%)." % (pid, y, s, ann[(pid, y)], diff))
        elif (pid, y) in ann and len(mm) < 12:
            o.issue("info", "%s %d: thiếu tháng %s trong thông báo tháng (không tự điền); BCTN năm = %.3f GWh." % (pid, y, [m for m in range(1, 13) if m not in mm], ann[(pid, y)]))
        for m, yv in sorted(ytdm.get((pid, y), {}).items()):
            if all(k in mm for k in range(1, m + 1)):
                s = sum(mm[k] for k in range(1, m + 1))
                if abs(s - yv) > max(0.06, 0.01 * yv):
                    o.issue("warn", "%s %d: lũy kế công bố đến tháng %d = %.3f ≠ tổng các tháng công bố %.3f (giữ số gốc)." % (pid, y, m, yv, s))
    o.issue("warn", "TDB: bài 'TB kết quả kinh doanh 6 tháng đầu năm 2023' (quý II/2023 = 21,549 tr.kWh; doanh thu 26,872 tỷ; LNST 16,243 tỷ) trùng từng số với quý I/2022 và ghi 'so với cùng kỳ năm 2021' - nghi sao chép nhầm; giữ số gốc, cần xác minh với BCTC quý II/2023 (lũy kế 6T/2023 không có trong nguồn).")
    o.issue("info", "NTH: kế hoạch 2022 là 67,77 tr.kWh theo BCTN 2022 nhưng BCTN 2021 (kế hoạch năm sau) ghi 71,26 - hai phiên bản kế hoạch; plan ghi 67,77 (OCR).")
    o.issue("info", "TMP: sản lượng quý/6 tháng trước 2022 đọc từ lớp OCR của PDF quét; Q3/2020 hợp nhất 176,86 (giải trình 2020) khác 178,14 (số so sánh trong giải trình Q3/2021) - có thể số điều chỉnh, giữ cả hai.")
    o.issue("info", "TMP: giải trình KQKD các kỳ 2011-2017 và một số kỳ 2018-2022 là PDF quét không có lớp chữ hoặc OCR hỏng nên chưa nhập (danh sách đầy đủ trong data/raw/hydro/others_b/tmp_index.json).")
    o.issue("info", "DNH: BCTN 2020 ghi sản lượng 239,7 tr.kWh cho 'Đa Nhim MR' nhưng BCTN 2023 nêu tổ máy H5 (80 MW) hòa lưới 08/2021 - giữ số gốc, cần xác minh định nghĩa 'Đa Nhim MR' năm 2020.")
    o.issue("info", "Mở rộng schema: mỗi dòng generation/plan có thêm khóa tùy chọn 'note'; file có thêm khóa 'ticker_status' (trạng thái từng mã); plant status='aggregate' dùng cho tổng công ty (không phải nhà máy).")
    o.issue("info", "Sản lượng năm của BCTN dùng kind: 'commercial' khi nhãn 'thương phẩm/thương mại/bán ra', 'generated' khi nhãn 'sản xuất/khai thác'. DRL/TDB/BSA/S4A/BHA/NTH/GHC chỉ công bố thương phẩm.")


def build_coverage(gen):
    cov = {}
    for r in gen:
        if r["generation_gwh"] is None:
            continue
        k = (r["plant_id"], r["frequency"])
        c = cov.setdefault(k, {"first": r["period_start"], "last": r["period_end"], "n": 0, "per": set()})
        c["first"], c["last"] = min(c["first"], r["period_start"]), max(c["last"], r["period_end"])
        c["n"] += 1
        y, m = int(r["period_start"][:4]), int(r["period_start"][5:7])
        c["per"].add({"month": "%04d-%02d" % (y, m), "quarter": "%dQ%d" % (y, (m - 1) // 3 + 1), "year": str(y)}.get(r["frequency"], r["period_start"]))
    out = []
    for (pid, fr), c in sorted(cov.items()):
        miss = []
        y, m = int(c["first"][:4]), int(c["first"][5:7])
        ey, em = int(c["last"][:4]), int(c["last"][5:7])
        if fr == "month":
            while (y, m) <= (ey, em):
                if "%04d-%02d" % (y, m) not in c["per"]:
                    miss.append("%04d-%02d" % (y, m))
                y, m = (y + 1, 1) if m == 12 else (y, m + 1)
        elif fr == "quarter":
            q, eq = (m - 1) // 3 + 1, (em - 1) // 3 + 1
            while (y, q) <= (ey, eq):
                if "%dQ%d" % (y, q) not in c["per"]:
                    miss.append("%dQ%d" % (y, q))
                y, q = (y + 1, 1) if q == 4 else (y, q + 1)
        elif fr == "year":
            miss = [str(yy) for yy in range(y, ey + 1) if str(yy) not in c["per"]]
        out.append({"plant_id": pid, "frequency": fr, "first": c["first"], "last": c["last"], "n_obs": c["n"], "missing_periods": miss})
    return out


STATUS = {
    "DRL": {"company": "CTCP Thủy điện - Điện lực 3", "exchange": "HOSE", "website": "https://pc3hp.com.vn", "plants": ["Đrây H'Linh 2 (Cư Jút, Đắk Nông; sông Srêpôk)"],
            "status": "có lịch sử", "frequency": "tháng (từ 01/2019; kèm lũy kế và doanh thu) + năm (BCTN 2018-2025) + kế hoạch năm",
            "notes": "Thông báo 'Sản lượng và doanh thu tháng' trên website WordPress; danh sách lấy qua post-sitemap.xml (mục /tin-hoat-dong và wp-json trả 403). Sản lượng thương phẩm; công suất chưa xác minh trong tài liệu nguồn nên chưa kiểm tra công suất×giờ."},
    "TDB": {"company": "CTCP Thủy điện Định Bình", "exchange": "UPCoM", "website": "https://thuydiendinhbinh.com", "plants": ["Định Bình (Vĩnh Hiệp, Vĩnh Thạnh, Bình Định; sông Kôn)"],
            "status": "có lịch sử", "frequency": "quý/lũy kế/năm 2014-2025 (+ tháng rời rạc 2014, tháng 6/2016), thương phẩm",
            "notes": "HTML tĩnh (mục 'Sản lượng điện' và 'Tình hình SXKD'); phân tích bằng regex theo phạm vi kỳ; quý tính từ lũy kế gắn calculated_from_cumulative. Công suất 6,6+3,3 MW theo BCTN (hệ số công suất cao, cần xác minh)."},
    "TMP": {"company": "CTCP Thủy điện Thác Mơ", "exchange": "HOSE", "website": "https://tmhpp.com.vn", "plants": ["Thủy điện Thác Mơ 150 MW (sông Bé)", "Điện mặt trời Thác Mơ 50 MWp"],
            "status": "có lịch sử (năm; quý/6 tháng rời rạc từ PDF quét)", "frequency": "năm 2020-2024 (riêng + hợp nhất), quý/6 tháng rời rạc 2013-2026 (giải trình), kế hoạch 2025-2026",
            "notes": "Danh mục tài liệu cổ đông nằm đủ trong HTML (353 mục) nhưng không có sản lượng tháng. Giải trình KQKD trước 2022 là PDF quét (OCR), chỉ nhận số đọc được và đối chiếu bằng chênh lệch nêu trong văn bản."},
    "DNH": {"company": "CTCP Thủy điện Đa Nhim - Hàm Thuận - Đa Mi", "exchange": "UPCoM theo WiData; thông báo 16/01/2026: không còn đáp ứng điều kiện công ty đại chúng (1 cổ đông nắm 99,93%)", "website": "https://dhd.com.vn",
            "plants": ["Đa Nhim 160 MW", "Sông Pha", "Đa Nhim mở rộng 80 MW", "Hàm Thuận", "Đa Mi", "ĐMT Đa Mi 47,5 MWp"],
            "status": "có lịch sử (năm); mã là DNH, không phải DHD (DHD = CTCP Dược Vật tư Y tế Hải Dương)",
            "frequency": "năm 2020-2025 (từng nhà máy chỉ 2020-2021)", "notes": "Website không đăng sản lượng tháng/quý; giải trình quý chỉ nêu lợi nhuận. Giải trình/BCTC quý nằm ở static2.vietstock.vn với URL có hash không đoán được."},
    "BSA": {"company": "CTCP Thủy điện Buôn Đôn", "exchange": "UPCoM", "website": "https://thuydienbuondon.vn", "plants": ["Srêpôk 4A 64 MW"], "status": "có lịch sử (năm 2021-2023)",
            "frequency": "năm", "notes": "BCTN 2020 là PDF quét; biểu đồ sản lượng 2014-2021 là hình, chưa đọc số."},
    "S4A": {"company": "CTCP Thủy điện Sê San 4A", "exchange": "HOSE", "website": "https://sesan4a.com.vn (không truy cập được lúc rà soát)", "plants": ["Sê San 4A"], "status": "có lịch sử (năm 2020-2023)",
            "frequency": "năm", "notes": "BCTN 2024, 2025 là PDF quét (có nguồn chưa truy xuất)."},
    "BHA": {"company": "CTCP Thủy điện Bắc Hà", "exchange": "UPCoM", "website": "https://thuydienbacha.vn", "plants": ["Bắc Hà (Lào Cai)"], "status": "có lịch sử (năm 2020-2023)", "frequency": "năm",
            "notes": "BCTN 2024+ chưa có trên Vietstock static; website chỉ đăng tin."},
    "NTH": {"company": "CTCP Thủy điện Nước Trong", "exchange": "HNX", "website": "https://thuydiennuoctrong.com.vn (trang đăng nhập, không có nội dung công khai)", "plants": ["Nước Trong (Quảng Ngãi)"],
            "status": "có lịch sử (năm 2019-2023, OCR)", "frequency": "năm", "notes": "Số lấy từ lớp OCR của PDF; chỉ nhận số khớp tỷ lệ TH/KH nêu trong bảng (OCR đọc nhầm 82,42 thành 84,42 ở BCTN 2022)."},
    "GHC": {"company": "CTCP Thủy điện Gia Lai", "exchange": "HOSE", "website": "https://ghc.vn", "plants": ["TTC H'Chan 12 MW", "TTC H'Mun 16,2 MW", "ĐMT TTC Hàm Phú 2 49 MWp", "..."],
            "status": "chỉ snapshot (năm 2023 tổng 209 triệu kWh)", "frequency": "năm 2023", "notes": "Biểu đồ sản lượng/doanh thu từng nhà máy 2021-2023 là nhãn số rời, không ghép được nhà máy-năm chắc chắn nên không nhập; BCTN 2020-2022 gần như không có lớp chữ."},
    "HJS": {"company": "CTCP Thủy điện Nậm Mu", "exchange": "HNX", "website": "https://thuydiennammu.com.vn", "plants": ["Nậm Mu (Hà Giang)"], "status": "chưa tìm được nguồn sản lượng (BCTN 2024 xem trực quan: chỉ có chỉ tiêu tài chính; các BCTN khác là PDF quét)",
            "frequency": "-", "notes": "Website chỉ có tin và tài liệu ĐHĐCĐ."},
    "HPD": {"company": "CTCP Thủy điện ĐăK Đoa", "exchange": "UPCoM", "website": "https://thuydiendakdoa.vn", "plants": [], "status": "có nguồn chưa truy xuất (BCTN là PDF quét)", "frequency": "-",
            "notes": "Website có mục 'Thông tin cổ đông' (BCTC quý/bán niên, nghị quyết)."},
    "ISH": {"company": "CTCP Thủy điện Srok Phu Miêng IDICO", "exchange": "UPCoM", "website": "https://idico-shp.vn", "plants": [], "status": "có nguồn chưa truy xuất (BCTN là PDF quét; trang 'Báo cáo số liệu thủy văn' không có nội dung công khai)",
            "frequency": "-", "notes": ""},
    "SP2": {"company": "CTCP Thủy điện Sử Pán 2", "exchange": "UPCoM", "website": "https://supan2.net (HTTP 403)", "plants": [], "status": "có nguồn chưa truy xuất (BCTN là PDF quét; website chặn 403)", "frequency": "-", "notes": ""},
    "NED": {"company": "CTCP Đầu tư và Phát triển Điện Tây Bắc", "exchange": "UPCoM", "website": "https://ned.vn", "plants": ["Nậm Sọi", "Nậm Công 4"], "status": "có nguồn chưa truy xuất (BCTN là PDF quét)", "frequency": "-", "notes": ""},
    "ND2": {"company": "CTCP Đầu tư và Phát triển Điện Miền Bắc 2 (NEDI2)", "exchange": "UPCoM", "website": "https://nedi2.com.vn", "plants": [], "status": "có nguồn chưa truy xuất (BCTN là PDF quét)", "frequency": "-", "notes": ""},
    "TTE": {"company": "CTCP Đầu tư Năng lượng Trường Thịnh", "exchange": "HOSE", "website": "https://dientruongthinh.vn", "plants": ["Tà Vi", "Đăk Bla 1"], "status": "có nguồn chưa truy xuất (BCTN là PDF quét)", "frequency": "-", "notes": "Có thủy điện + điện mặt trời."},
    "HLC": {"company": "CTCP Than Hà Lầm - Vinacomin", "exchange": "HNX", "website": "https://halamcoal.com.vn", "plants": [], "status": "không phải doanh nghiệp thủy điện (khai khoáng - than)", "frequency": "-", "notes": "Loại khỏi phạm vi."},
    "DHD": {"company": "dhd.com.vn thuộc mã DNH; mã DHD trên sàn = CTCP Dược Vật tư Y tế Hải Dương (UPCoM, hdpharma.vn) - không phải thủy điện", "exchange": "", "website": "https://dhd.com.vn",
            "plants": [], "status": "xem DNH", "frequency": "-", "notes": "Đối chiếu WiData companies: DNH.website = dhd.com.vn."},
}


def write_out(o):
    seen, uniq = set(), []
    for r in o.generation:
        k = (r["plant_id"], r["frequency"], r["period_start"], r["period_end"], r["kind"], r["status"], r["generation_gwh"], r["ytd_gwh"], r["source_id"])
        if k not in seen:
            seen.add(k)
            uniq.append(r)
    uniq.sort(key=lambda r: (r["plant_id"], r["frequency"], r["period_start"], r["period_end"], r["kind"], r["status"]))
    grp = {}
    for r in uniq:
        if r["generation_gwh"] is not None and r["status"] == "actual":
            grp.setdefault((r["plant_id"], r["frequency"], r["period_start"], r["period_end"], r["kind"]), set()).add(round(r["generation_gwh"], 3))
    for k, v in sorted(grp.items()):
        if len(v) > 1:
            o.issue("warn", "Cùng kỳ có nhiều giá trị khác nhau: %s %s %s..%s (%s): %s - giữ tất cả theo nguồn." % (k[0], k[1], k[2], k[3], k[4], sorted(v)))
    last = max([r["period_end"] for r in uniq if r["generation_gwh"] is not None or r["ytd_gwh"] is not None] or ["1970-01-01"])
    doc = {"schema": 1, "source": "others_b", "tickers": ["TMP", "DNH", "DRL", "TDB", "BSA", "S4A", "BHA", "NTH", "GHC"], "retrieved_at": now_iso(), "last_data_date": last,
           "plants": o.plants, "generation": uniq, "hydrology": [], "revenue": o.revenue, "plan": o.plan, "sources": o.sources,
           "coverage": build_coverage(uniq), "issues": o.issues, "ticker_status": STATUS}
    pids, sids = {p["plant_id"] for p in o.plants}, {s["source_id"] for s in o.sources}
    for r in uniq:
        assert r["plant_id"] in pids and r["source_id"] in sids and r["frequency"] in ("day", "month", "quarter", "year"), r
        assert r["generation_gwh"] is None or isinstance(r["generation_gwh"], (int, float)), r
        assert r["kind"] in ("generated", "commercial") and r["status"] in ("actual", "plan", "provisional", "calculated_from_cumulative", "partial_mtd", "partial_qtd", "partial_ytd"), r
    for r in o.plan + o.revenue:
        assert r["plant_id"] in pids and r["source_id"] in sids, r
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=1)
    os.replace(tmp, OUT)
    return doc


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--backfill", action="store_true", help="duyệt toàn bộ lịch sử (sitemap DRL, danh mục TDB, BCTN Vietstock từ 2012, tài liệu TMP)")
    ap.add_argument("--offline", action="store_true", help="chỉ dùng raw đã có")
    ap.add_argument("--only", default="", help="drl,tdb,tmp,ar")
    a = ap.parse_args()
    OFFLINE[0] = a.offline
    only = set(x for x in a.only.split(",") if x)
    o = Out()
    stats = {}
    old = None
    if os.path.exists(OUT):
        try:
            old = json.load(open(OUT, encoding="utf8"))
        except Exception:  # noqa
            old = None
    incr = not a.backfill and not a.offline
    INCR[0] = incr
    nold = 0
    if incr:
        if not old:
            print("Chế độ incremental cần data/hydro/others_b.json; chạy --backfill/--offline trước.", file=sys.stderr)
            return 2
        o.seed(old)
        nold = len(o.generation)
        nrev, nplan = len(o.revenue), len(o.plan)
        KNOWN_URLS.update(x["url"] for x in o.sources)
    try:
        if not only or "drl" in only:
            if incr:
                for r in o.generation:
                    if r["plant_id"] == "drl-dray-hlinh-2" and r["frequency"] == "month" and r["generation_gwh"] is not None:
                        KNOWN_DRL.add((int(r["period_start"][:4]), int(r["period_start"][5:7])))
            stats["drl_months"] = drl(o, a.backfill)
        if not only or "tdb" in only:
            stats["tdb_obs"], stats["tdb_posts"] = tdb(o, a.backfill)
        if not incr and (not only or "ar" in only):
            stats["ar_downloaded"] = ar_download(a.backfill)
        if not only or "tmp" in only:
            idx = tmp_index(a.backfill)
            stats["tmp_index"] = len(idx)
            if incr:
                new_docs = [it for it in idx if TMP_WANT.search(it["title"]) and not any(TMP_BASE + u[2:] in KNOWN_URLS for u in it["files"])
                            and not any(x.get("note_doc") == it["title"] for x in o.issues)]
                for it in new_docs:
                    if re.search(r"20(2[6-9])", it["date"] + it["title"]):
                        o.issues.append({"level": "info", "text": "TMP: tài liệu mới chưa phân tích sản lượng: %s - %s" % (it["date"], it["title"][:120]), "note_doc": it["title"]})
                stats["tmp_new_docs"] = len(new_docs)
            else:
                stats["tmp_obs"] = add_tmp(o, idx)
                add_tmp_plans(o, idx)
        if not incr:
            curated_annual(o)
        if incr:
            newg = o.generation[nold:]
            gk = lambda r: (r["plant_id"], r["frequency"], r["period_start"], r["period_end"], r["kind"], r["status"])
            nk = {gk(r) for r in newg}
            nstart = {(r["plant_id"], r["frequency"], r["period_start"]) for r in newg if r["status"] == "actual"}
            o.generation = [r for i_, r in enumerate(o.generation) if i_ >= nold or (gk(r) not in nk and not (r["status"] == "calculated_from_cumulative" and (r["plant_id"], r["frequency"], r["period_start"]) in nstart))]
            rk = lambda r: (r["plant_id"], r["frequency"], r["period_start"])
            nr = {rk(r) for r in o.revenue[nrev:]}
            o.revenue = [r for i_, r in enumerate(o.revenue) if i_ >= nrev or rk(r) not in nr]
            stats["new_rows"] = len(newg)
        stats["derived"] = derive(o)
        validate(o)
    except Exception as e:  # noqa
        print("LOI:", repr(e), file=sys.stderr)
        return 2
    seen_t = set()
    o.issues = [x for x in o.issues if not (x["text"] in seen_t or seen_t.add(x["text"]))]
    if not o.generation:
        print("Không có dữ liệu - giữ nguyên file cũ.", file=sys.stderr)
        return 2
    if NET_ERRORS and not OFFLINE[0]:
        print("Cảnh báo mạng (bỏ qua):", NET_ERRORS[:5], file=sys.stderr)
    if old:
        okey = lambda r: (r["plant_id"], r["frequency"], r["period_start"], r["period_end"], r["kind"], r["status"])
        if incr and len({okey(r) for r in o.generation}) < len({okey(r) for r in old["generation"]}):
            print("Số dòng sau gộp ít hơn trước - không ghi.", file=sys.stderr)
            return 3
        if not incr and len(o.generation) < 0.5 * len(old["generation"]):
            print("Dữ liệu mới ít bất thường - giữ nguyên file cũ.", file=sys.stderr)
            return 3
    doc = write_out(o)
    print(json.dumps(stats, ensure_ascii=False), "gen rows:", len(doc["generation"]), "issues:", len(doc["issues"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
