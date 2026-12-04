#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_pgv_gas.py - chuan hoa chi tieu cap khi / tieu thu khi / LNG / gia khi tu
BAN TIN NHA DAU TU EVNGENCO3 (PGV) -> data/gas/pgv_gas.json

Hai che do:
  (a) --from-dir "<IR>"   quet thu muc PDF cuc bo (<IR>/<nam>/*.pdf), doc noi dung de
                          biet ky thuc cua ban tin, GOP voi JSON hien co.
  (b) mac dinh / CI       incremental: doc data/gas/pgv_gas.json, lay danh muc ban tin
                          tren genco3.com, chi tai PDF MOI (chua co trong JSON.bulletins),
                          trich chi tieu, GOP vao JSON. Khong can raw, khong can IR.

Nguyen tac: khong noi suy, khong dung trung diem, khong doi don vi (don vi goc ghi o
original_unit). Khoang (min-max) luu min/max rieng, point = null.

Yeu cau: python >= 3.9, pymupdf (pip install pymupdf). OCR chi chay cuc bo tren Windows voi --ocr.

Ma thoat: 0 ok | 2 loi mang (giu nguyen file cu) | 3 so record giam (khong ghi)
          4 validate schema that bai (khong ghi) | 1 loi khac
"""
from __future__ import annotations

import argparse
import copy
import datetime as dt
import html as htmlmod
import json
import os
import re
import sys
import tempfile
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

try:
    import pymupdf  # type: ignore
except Exception:  # pragma: no cover
    try:
        import fitz as pymupdf  # type: ignore
    except Exception:
        pymupdf = None

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_JSON = os.path.join(ROOT, "data", "gas", "pgv_gas.json")
BASE = "https://www.genco3.com"
CATALOG_URL = BASE + "/quan-he-nha-dau-tu/ban-tin-nha-dau-tu.html"
UA = "pgv-gas-monitor/1.0 (research; contact via repo owner)"
SOURCE_NAME = "EVNGENCO3 (PGV) bản tin nhà đầu tư"
MIN_GAP = 1.1  # giay giua 2 request
_last_req = [0.0]


class NetworkError(Exception):
    pass


# ----------------------------------------------------------------------------
# tien ich chung
# ----------------------------------------------------------------------------
def nfc(s: str) -> str:
    return unicodedata.normalize("NFC", s or "")


def flat(s: str) -> str:
    return re.sub(r"\s+", " ", nfc(s)).strip()


def today_str() -> str:
    return dt.date.today().isoformat()


def http_get(url: str, binary=False, timeout=60, tries=4, max_bytes=60_000_000):
    """GET voi retry/backoff + rate-limit >= 1s. Nem NetworkError neu that bai."""
    last = None
    for k in range(tries):
        gap = time.time() - _last_req[0]
        if gap < MIN_GAP:
            time.sleep(MIN_GAP - gap)
        _last_req[0] = time.time()
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                data = r.read(max_bytes + 1)
                if len(data) > max_bytes:
                    raise NetworkError("file qua lon: " + url)
                return data if binary else data.decode("utf-8", "replace")
        except NetworkError:
            raise
        except urllib.error.HTTPError as e:
            last = e
            if e.code in (404, 410):
                raise NetworkError(f"HTTP {e.code}: {url}")
        except Exception as e:  # timeout, DNS, reset
            last = e
        time.sleep(2 ** (k + 1))
    raise NetworkError(f"{url}: {last}")


def url_abs(href: str) -> str:
    href = htmlmod.unescape(href).strip()
    p = urllib.parse.urlsplit(href)
    if not p.scheme:
        href = urllib.parse.urljoin(BASE + "/", href)
        p = urllib.parse.urlsplit(href)
    path = urllib.parse.quote(urllib.parse.unquote(p.path), safe="/%()-_.~")
    return urllib.parse.urlunsplit((p.scheme, p.netloc, path, p.query, ""))


def url_key(u: str) -> str:
    """khoa so sanh URL (khong phan biet hoa thuong, da giai ma %)."""
    return urllib.parse.unquote(urllib.parse.urlsplit(u).path).lower()


# ----------------------------------------------------------------------------
# so lieu: doc so kieu Viet
# ----------------------------------------------------------------------------
NUM = r"\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?|\d+\.\d+"


def vn_num(tok: str, price=False):
    """'1.420' -> 1420 ; '8,58' -> 8.58 ; '8.58' (price) -> 8.58"""
    t = tok.strip().lstrip("~").strip()
    if not t:
        return None
    if "," in t:
        t = t.replace(".", "").replace(",", ".")
    elif re.fullmatch(r"\d{1,3}(\.\d{3})+", t) and not price:
        t = t.replace(".", "")
    try:
        return float(t)
    except ValueError:
        return None


def ndec(tok: str) -> int:
    t = tok.strip()
    if "," in t:
        return len(t.split(",")[1])
    if "." in t and not re.fullmatch(r"\d{1,3}(\.\d{3})+", t):
        return len(t.split(".")[1])
    return 0


# ----------------------------------------------------------------------------
# danh muc ban tin tren genco3
# ----------------------------------------------------------------------------
BULLETIN_TITLE = re.compile(
    r"(?i)b[ảa]n tin nh[àa] đ[ầa]u t[ưu]|investor bulletin|k[ếe]t qu[ảa] s[ảa]n xu[ấa]t kinh doanh.*th[áa]ng đ[ầa]u n[ăa]m"
)


def parse_catalog(html: str, now_year=None):
    now_year = now_year or dt.date.today().year
    items = []
    for b in html.split('class="sn-new-item"')[1:]:
        href = re.search(r"""href=['"]([^'"]+)['"]""", b)
        title = re.search(r"<span>\s*(.*?)\s*</span>", b, re.S)
        tm = re.search(r'class="time">\s*([^<]+?)\s*<', b)
        if not href or not title:
            continue
        ttl = flat(htmlmod.unescape(title.group(1)))
        if not BULLETIN_TITLE.search(ttl):
            continue
        h = href.group(1)
        listed = None
        if tm:
            m = re.match(r"(\d{1,2})/(\d{1,2})/(\d{4})", tm.group(1).strip())
            if m:
                listed = f"{m.group(3)}-{int(m.group(2)):02d}-{int(m.group(1)):02d}"
        pdate = None
        m = re.search(r"/data/files/(\d{4})(\d{2})(\d{2})/", h, re.I)
        if m:
            pdate = f"{m.group(1)}-{m.group(2)}-{m.group(3)}"
        item = {
            "title": ttl,
            "href": url_abs(h),
            "is_pdf": h.lower().endswith(".pdf"),
            "listed_date": listed,
            "publication_date": pdate or listed,
            "pubdate_from_path": bool(pdate),
        }
        item["title_period"], item["title_kind"], item["title_fix"] = title_period(ttl, listed, now_year)
        items.append(item)
    return items


ROMAN = {"i": 1, "ii": 2, "iii": 3, "iv": 4, "1": 1, "2": 2, "3": 3, "4": 4}


def title_period(ttl: str, listed: str | None, now_year: int):
    """-> (period 'YYYY-MM' | None, kind, fix_note)"""
    t = nfc(ttl).lower()
    fix = ""
    m = re.search(r"q[uú][ýy]\s*(iv|iii|ii|i|[1-4])\s*(?:n[ăa]m|-)?\s*(\d{4})", t)
    if m:
        q = ROMAN[m.group(1)]
        return f"{m.group(2)}-{q * 3:02d}", "quarter", fix
    m = re.search(r"(\d{1,2})\s*th[áa]ng\s*đ[ầa]u\s*n[ăa]m\s*(\d{4})", t)
    if m and "tháng " + m.group(1) not in t.split("năm")[0].replace(m.group(0), ""):
        return f"{m.group(2)}-{int(m.group(1)):02d}", "ytd", fix
    m = re.search(r"th[áa]ng\s*(\d{1,2})\s*(?:v[àa][^0-9]*\d*[^0-9]*)?n[ăa]m\s*(\d{4})", t) or re.search(
        r"th[ảáa]ng\s*(\d{1,2})\s*n[ăa]m\s*(\d{4})", t
    )
    if m:
        y = int(m.group(2))
        if y > now_year + 1 and listed:
            y = int(listed[:4])
            fix = f"nam trong tieu de ({m.group(2)}) sai -> {y} theo ngay dang"
        return f"{y}-{int(m.group(1)):02d}", "month", fix
    return None, "unknown", fix


# ----------------------------------------------------------------------------
# doc PDF
# ----------------------------------------------------------------------------
OCR_PS1 = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_winocr.ps1")


def ocr_png(png_path):
    """Windows OCR (cuc bo). Tra ve chuoi hoac None."""
    import subprocess
    if os.name != "nt" or not os.path.exists(OCR_PS1):
        return None
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", OCR_PS1, "-Path", png_path],
                           capture_output=True, timeout=120)
        return r.stdout.decode("utf-8", "replace") if r.returncode == 0 else None
    except Exception:
        return None


def read_pdf_pages(path: str, ocr=False):
    if pymupdf is None:
        raise RuntimeError("thieu pymupdf (pip install pymupdf)")
    d = pymupdf.open(path)
    pages = []
    for i, p in enumerate(d):
        try:
            txt = p.get_text()
        except Exception:
            txt = ""
        nimg = len(p.get_images())
        used_ocr = False
        if ocr and len(txt.strip()) < 40 and nimg:
            png = os.path.join(tempfile.gettempdir(), f"pgv_ocr_{os.getpid()}_{i}.png")
            try:
                p.get_pixmap(dpi=140).save(png)
                o = ocr_png(png)
                if o:
                    txt, used_ocr = o, True
            finally:
                try:
                    os.remove(png)
                except OSError:
                    pass
        pages.append({"text": nfc(txt), "images": nimg, "ocr": used_ocr})
    d.close()
    return pages


MONTH_EN = {m: i + 1 for i, m in enumerate(
    ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"])}


def detect_bulletin(pages, fallback_period=None, fallback_kind=None):
    """Doc tieu de trang 1 (roi trang 2) de biet ky thuc cua ban tin."""
    NL = chr(10)
    for head in (NL.join(p["text"] for p in pages[:1])[:1500], NL.join(p["text"] for p in pages[:2])[:3000]):
        r = _detect_head(head)
        if r:
            return r
    if fallback_period:
        y, mo = fallback_period.split("-")
        return {"period": fallback_period, "kind": fallback_kind or "month", "label": f"T{int(mo)}/{y}", "how": "fallback"}
    return {"period": None, "kind": "unknown", "label": "?", "how": "none"}


def _detect_head(head):
    up = nfc(head).upper()
    c = []
    for m in re.finditer(r"QU[ÝY]\s*(IV|III|II|I|[1-4])\s*[-–/]?\s*(?:N[ĂA]M\s*)?(20\d\d)", up):
        q = ROMAN[m.group(1).lower()]
        c.append((m.start(), {"period": f"{m.group(2)}-{q * 3:02d}", "kind": "quarter", "label": f"Q{q}/{m.group(2)}", "how": "title"}))
    for m in re.finditer(r"K[ẾE]T QU[ẢA] S[ẢA]N XU[ẤA]T KINH DOANH\s*(\d{1,2})\s*TH[ÁA]NG\s*Đ[ẦA]U N[ĂA]M\s*(20\d\d)", up):
        c.append((m.start(), {"period": f"{m.group(2)}-{int(m.group(1)):02d}", "kind": "ytd", "label": f"{int(m.group(1))}T/{m.group(2)}", "how": "title"}))
    for m in re.finditer(r"(?<![\d ])\s*(\d{1,2})\s*TH[ÁA]NG\s*N[ĂA]M\s*(20\d\d)", up):
        c.append((m.start(), {"period": f"{m.group(2)}-{int(m.group(1)):02d}", "kind": "ytd", "label": f"{int(m.group(1))}T/{m.group(2)}", "how": "title"}))
    for m in re.finditer(r"TH[ÁA]NG\s*(\d{1,2})\b[^\n]{0,40}?(20\d\d)", up):
        if 1 <= int(m.group(1)) <= 12:
            mo, y = int(m.group(1)), m.group(2)
            c.append((m.start(), {"period": f"{y}-{mo:02d}", "kind": "month", "label": f"T{mo}/{y}", "how": "title"}))
    for m in re.finditer(r"(?:WRITTEN IN|BULLETIN[^\n]*?)\s*([A-Z]+)\s*(20\d\d)", up):
        if m.group(1).lower() in MONTH_EN:
            mo = MONTH_EN[m.group(1).lower()]
            c.append((m.start(), {"period": f"{m.group(2)}-{mo:02d}", "kind": "month", "label": f"T{mo}/{m.group(2)}", "how": "title(en)"}))
    if c:
        # uu tien 'THANG x/yyyy' (month) neu co o dau trang; neu khong lay vi tri som nhat
        c.sort(key=lambda x: x[0])
        return c[0][1]
    m = re.search(r"N[ĂA]M\s*(20\d\d)|RESULTS? IN\s*(20\d\d)", up)
    if m and ("TÓM TẮT" in up or "SUMMARY" in up):
        yy = m.group(1) or m.group(2)
        return {"period": f"{yy}-12", "kind": "annual", "label": f"N{yy}", "how": "title"}
    return None


class _RxI:
    """re.search/finditer/match mac dinh khong phan biet hoa thuong"""

    @staticmethod
    def search(p, t, f=0):
        return re.search(p, t, f | re.I)

    @staticmethod
    def finditer(p, t, f=0):
        return re.finditer(p, t, f | re.I)

    @staticmethod
    def match(p, t, f=0):
        return re.match(p, t, f | re.I)


rxi = _RxI()


class Obs(dict):
    """mot quan sat: field, period, page, gia tri..."""


# ---- chi tieu ----------------------------------------------------------------
UNIT_ANY = r"(?:[Tt]r\.?\s?|[Tt]riệu\s?|[Tt]ỷ\s?)S?m3(?:\s*/\s*ngày)?"


def norm_ws(s):
    s = nfc(s).replace("​", "").replace("\xa0", " ")
    s = re.sub(r"\(\*+\)", "", s)
    return re.sub(r"\s+", " ", s)


def _unit_kind(u: str):
    u = (u or "").lower()
    if "ngày" in u:
        return "mcmd"
    if "tỷ" in u:
        return "bcm"
    if "m3" in u:
        return "mcm"
    return None


LAB_SUP = r"Kh[ảa]\s?năng (?:cung )?c[ấa]p kh[íi]"
LAB_PM = r"(?:T[ổo]ng lượng kh[íi] ti[êe]u th[ụu]|Ti[êe]u th[ụu]\s?kh[íi])\s*(?:n[ộo]i đ[ịi]a\s*[-–]?\s*)?(?:c[ác]c\s+)?(?:CTNĐ|NMNĐ|NMĐ)\s*Ph[úu] M[ỹy](?:/GENCO3)?"
LAB_LNG = r"Ti[êe]u th[ụu]\s?kh[íi] LNG(?:\s*T\d+)?\s*[-–]?\s*(?:c[ác]c\s+)?(?:CTNĐ|NMNĐ)\s*Ph[úu] M[ỹy](?:/GENCO3)?"
LAB_SE = r"Ti[êe]u th[ụu]\s?kh[íi] n[ộo]i khu v[ựu]c Đ[ôo]ng Nam B[ộo]"


def _pv(a, b, ut, ap):
    av = vn_num(a)
    bv = vn_num(b) if b else None
    o = {"unit_text": ut, "unit_kind": _unit_kind(ut), "approx": bool(ap), "tok": [a] + ([b] if b else [])}
    if bv is not None:
        o.update(kind="range", lo=min(av, bv), hi=max(av, bv))
    else:
        o.update(kind="point", v=av)
    return o


def table_after(t, lab, header_unit, maxdesc=110, multi=1):
    """nhan -> [mo ta] -> [don vi] -> so/khoang/gach. -> dict | None"""
    for m in rxi.finditer(lab, t):
        rest = t[m.end(): m.end() + maxdesc + 90]
        d = rxi.match(r"(?P<desc>[^0-9~⁓≈]{0,%d}?)(?=\(|%s|~|⁓|≈|(?<![A-Za-z])\d|\s[-–—](?:\s|$))" % (maxdesc, UNIT_ANY), rest)
        if not d:
            continue
        rest = rest[d.end():]
        u = None
        mu = rxi.match(r"\s*\(\s*(?P<u>[^)]*m3[^)]*?)\s*\)\s*", rest)
        if mu:
            u = mu.group("u")
            rest = rest[mu.end():]
        else:
            mu = rxi.match(r"\s*(?P<u>%s)\s*" % UNIT_ANY, rest)
            if mu:
                u = mu.group("u")
                rest = rest[mu.end():]
        ut = norm_ws(u) if u else header_unit
        if rxi.match(r"\s*[-–—](?:\s|$)", rest):
            return {"kind": "dash", "unit_text": ut, "unit_kind": _unit_kind(ut)}
        mm = rxi.match(r"\s*(?P<ap>~|⁓|≈)?\s*(?P<a>%s)(?:\s*(?:[-–÷]|đến)\s*(?P<b>%s))?(?P<more>(?:\s+(?:%s))*)" % (NUM, NUM, NUM), rest)
        if not mm:
            continue
        if multi > 1:
            nums = [mm.group("a")] + re.findall(NUM, mm.group("more") or "")
            if len(nums) >= multi:
                return {"kind": "multi", "nums": nums[:multi], "unit_text": ut, "unit_kind": _unit_kind(ut)}
            continue
        r = _pv(mm.group("a"), mm.group("b"), ut, mm.group("ap"))
        return r
    return None


def table_before(t, lab):
    m = rxi.search(r"(?P<a>%s)\s*(?P<u>%s)\s*(?:ĐVT\s*)?%s" % (NUM, UNIT_ANY, lab), t)
    if m:
        return _pv(m.group("a"), None, norm_ws(m.group("u")), False)
    return None


def is_annual_table(t):
    return bool(rxi.search(r"Nhiên liệu khí", t) and rxi.search(r"ĐVT\s*(?:Năm\s*)?20\d\d\b(?!\s*[-/])|(?<![T\d-])20\d\d\s*ĐVT\s*Nhiên liệu khí", t))


def extract_page(page_no: int, text: str, bperiod: str, kind: str):
    """Trich chi tieu thang (hoac 3 thang voi ban tin quy) tu 1 trang. -> list[Obs]"""
    obs = []
    t = norm_ws(text)
    y, mo = bperiod.split("-")
    cur = bperiod
    if is_annual_table(t):
        return obs  # so lieu ca nam: xu ly rieng o extract_annual

    def add(field, period, **kw):
        o = Obs(field=field, period=period, page=page_no)
        o.update(kw)
        obs.append(o)

    header_unit = None
    if rxi.search(r"(?i)T[ìi]nh h[ìi]nh c[ấa]p kh[íi][^()]{0,60}\(\s*tri[ệe]u m3\s*/\s*ng[àa]y\s*\)", t):
        header_unit = "triệu m3/ngày"
    before = bool(rxi.search(r"(?:%s)\s*(?:%s)\s*(?:ĐVT\s*)?%s" % (NUM, UNIT_ANY, LAB_SUP), t))
    got_table = False
    if kind == "quarter":
        months = [f"{y}-{int(mo) - 2 + i:02d}" for i in range(3)]
        for lab, fld, md in ((LAB_SUP, "supply", 110), (LAB_PM, "pm", 70)):
            r = table_after(t, lab, header_unit, md, multi=3)
            if r and r["kind"] == "multi":
                got_table = True
                for i, tok in enumerate(r["nums"]):
                    add(fld, months[i], kind="point", v=vn_num(tok), unit_text=r["unit_text"], unit_kind=r["unit_kind"], tok=[tok], approx=False, via="table-q")
        if got_table:
            return obs
    if before:
        for lab, fld in ((LAB_SUP, "supply"), (LAB_PM, "pm"), (LAB_LNG, "lng")):
            r = table_before(t, lab)
            if r:
                got_table = True
                add(fld, cur, via="table", **r)
    else:
        for lab, fld, md in ((LAB_SUP, "supply", 110), (LAB_PM, "pm", 70), (LAB_LNG, "lng", 50)):
            r = table_after(t, lab, header_unit, md)
            if r and (r["kind"] == "dash" or r.get("unit_kind") or header_unit):
                got_table = True
                add(fld, cur, via="table", **r)
    if not got_table:
        _prose(t, add, cur, kind, obs)
    return obs


def _prose(t, add, cur, kind, obs):
    """Van xuoi 2020-2023."""
    m = rxi.search(
        r"Kh[ảa]\s?năng (?:cung )?c[ấa]p kh[íi](?P<mid>[^✧•;]{0,110}?)\s*:?\s*(?P<ap>~|⁓)?\s*(?P<a>"
        + NUM + r")(?:\s*(?:[÷–-])\s*(?P<b>" + NUM + r"))?\s*(?P<u>" + UNIT_ANY + r")", t)
    if m and kind == "month" and rxi.search(r"đạt|là", m.group("mid") + " ") and not rxi.search(r"(?i)dự kiến|kế hoạch|từ tháng", m.group("mid")):
        add("supply", cur, via="prose", **_pv(m.group("a"), m.group("b"), m.group("u"), m.group("ap")))
    pats = [
        r"S[ảa]n lượng\s*(?:kh[íi]\s*)?ti[êe]u th[ụu]\s*(?:kh[íi]\s*)?trung b[ìi]nh\s*:?\s*(?:đạt )?(?:kho[ảa]ng )?(?P<ap>~)?\s*(?P<a>" + NUM + r")\s*(?P<u>" + UNIT_ANY + r")",
        r"ti[êe]u th[ụu]\s*(?:kh[íi]\s*)?(?:của\s*)?(?:các\s*)?NMĐ\s*Ph[úu]\s*M[ỹy]\s*trung b[ìi]nh(?: đạt)?(?: kho[ảa]ng)?\s*:?\s*(?P<ap>~)?\s*(?P<a>" + NUM + r")\s*(?P<u>" + UNIT_ANY + r")",
        r"c[ác]c\s*NMĐ\s*Ph[úu]\s*M[ỹy]\s*(?:đạt|~)\s*(?P<ap>~)?\s*(?P<a>" + NUM + r")\s*(?P<u>" + UNIT_ANY + r")",
        r"Kh[íi]\s*c[ấa]p cho c[ác]c nh[àa] m[áa]y\s*Ph[úu]\s*M[ỹy][^.]{0,50}?(?:đạt|kho[ảa]ng)\s*(?:b[ìi]nh qu[âa]n\s*)?(?:ch[ỉi]\s*)?(?:kho[ảa]ng\s*)?(?P<ap>~)?\s*(?P<a>" + NUM + r")\s*(?P<u>" + UNIT_ANY + r")",
    ]
    got = False
    for i, p in enumerate(pats):
        m = rxi.search(p, t)
        if m:
            ctx = t[max(0, m.start() - 60): m.end() + 5].lower()
            if rxi.search(r"th[áa]ng đ[ầa]u n[ăa]m|\d th[áa]ng n[ăa]m", ctx):
                continue
            add("pm", cur, kind="point", v=vn_num(m.group("a")), unit_text=m.group("u"), unit_kind=_unit_kind(m.group("u")),
                approx=bool(m.group("ap")), tok=[m.group("a")], via="prose%d" % i, delivered=(i == 3))
            got = True
            break
    if got:
        mm = {}
        for fld, kw in (("pm_min", r"th[ấa]p nh[ấa]t"), ("pm_max", r"cao nh[ấa]t")):
            m = rxi.search(kw + r"(?: là)?\s*:?\s*(?:~)?\s*(?P<a>" + NUM + r")\s*(?P<u>" + UNIT_ANY + r")", t)
            if m:
                mm[fld] = (vn_num(m.group("a")), m.group("u"), m.group("a"))
        avg = next((o["v"] for o in obs if o["field"] == "pm"), None)
        swapped = False
        if len(mm) == 2 and avg is not None:
            lo, hi = mm["pm_min"][0], mm["pm_max"][0]
            if lo > avg + 1e-9 or hi < avg - 1e-9:
                # thu tu dong trong PDF bi dao: gan min/max theo dinh nghia (min <= trung binh <= max)
                vals = sorted([lo, hi])
                if vals[0] <= avg <= vals[1]:
                    mm["pm_min"] = (vals[0],) + mm["pm_min"][1:]
                    mm["pm_max"] = (vals[1],) + mm["pm_max"][1:]
                    swapped = True
        for fld, (v, u, tok) in mm.items():
            add(fld, cur, kind="point", v=v, unit_text=u, unit_kind=_unit_kind(u), tok=[tok], via="prose", swapped=swapped)
    m = rxi.search(r"ti[êe]u th[ụu][^.;]{0,70}?(?:ĐNB|Đông Nam Bộ)\s*(?:trung b[ìi]nh\s*)?(?:kho[ảa]ng|đạt)\s*(?P<ap>~)?\s*(?P<a>" + NUM + r")(?:\s*[÷-]\s*(?P<b>" + NUM + r"))?\s*(?P<u>" + UNIT_ANY + r")", t)
    if m and kind == "month":
        add("se_cons", cur, via="prose", **_pv(m.group("a"), m.group("b"), m.group("u"), m.group("ap")))
    m = rxi.search(r"Kh[íi] c[ấa]p cho SXĐ khu vực ĐNB[^.]{0,80}?(?:đạt|kho[ảa]ng)\s*(?:trung b[ìi]nh\s*)?(?:ch[ỉi]\s*)?(?P<a>" + NUM + r")\s*(?P<u>" + UNIT_ANY + r")", t)
    if m and kind == "month" and not rxi.search(r"th[áa]ng đ[ầa]u", t[max(0, m.start() - 50): m.start() + 60]):
        add("se_deliv", cur, kind="point", v=vn_num(m.group("a")), unit_text=m.group("u"), unit_kind=_unit_kind(m.group("u")), tok=[m.group("a")], via="prose")


def extract_annual(page_no: int, text: str, year: int):
    """Bang 'Nhien lieu khi' cua ban tin T12 la so CA NAM -> dict hoac None"""
    t = norm_ws(text)
    if not is_annual_table(t):
        return None
    before = bool(rxi.search(r"(?:%s)\s*(?:%s)\s*(?:ĐVT\s*)?%s" % (NUM, UNIT_ANY, LAB_SUP), t))
    items = {}
    for lab, name in ((LAB_SUP, "domestic_gas_supply"), (LAB_SE, "se_region_gas_consumption"), (LAB_PM, "phumy_domestic_gas_consumption"), (LAB_LNG, "phumy_lng_consumption")):
        r = table_before(t, lab) if before else table_after(t, lab, None, 90)
        if r and r.get("kind") == "point":
            items[name] = {"value": r["v"], "unit": r["unit_text"]}
    if not items:
        return None
    return {"year": year, "page": page_no, "items": items}


def extract_annual_prose(page_no: int, text: str, bperiod: str, kind: str):
    """So lieu CA NAM dang van xuoi/bang gia (ban tin T12/tong ket nam). -> list[dict(year, name, value, unit, page)]"""
    t = norm_ws(text)
    out = []
    for m in rxi.finditer(r"Giá khí bình quân năm\s*(20\d\d)\s*:\s*(" + NUM + r")\s*USD\s*/\s*mmBTU", t):
        out.append({"year": int(m.group(1)), "name": "domestic_gas_price_usd_mmbtu", "value": vn_num(m.group(2), True), "unit": "USD/mmBTU", "page": page_no})
    if kind == "annual":
        m = PRICE_LABEL.search(t)
        if m and rxi.search(r"Giá bình quân\s*(20\d\d)\s*Giá bình quân\s*(20\d\d)", t[max(0, m.start() - 200): m.start()]):
            yy = rxi.search(r"Giá bình quân\s*(20\d\d)\s*Giá bình quân\s*(20\d\d)", t[max(0, m.start() - 200): m.start()])
            toks = re.findall(r"(?<![\d.,])\d{1,2}[.,]\d{4,7}", t[m.end(): m.end() + 70])
            for yv, tok in zip((yy.group(1), yy.group(2)), toks[:2]):
                out.append({"year": int(yv), "name": "domestic_gas_price_usd_mmbtu", "value": vn_num(tok, True), "unit": "USD/mmBTU", "page": page_no})
        m = rxi.search(r"Trong năm\s*(20\d\d),?\s*lưu lượng khí tiêu thụ\s*trung bình[^.]{0,60}?(?:ĐNB|Đông Nam Bộ)[^.]{0,20}?đạt\s*(" + NUM + r")\s*(" + UNIT_ANY + r")", t)
        if m:
            out.append({"year": int(m.group(1)), "name": "se_region_gas_consumption_mcmd", "value": vn_num(m.group(2)), "unit": norm_ws(m.group(3)), "page": page_no})
    return out


# --- gia khi ---------------------------------------------------------------------
PRICE_LABEL = re.compile(r"Gi[áa] kh[íi][^()]{0,70}?\(\s*USD\s*/\s*mm?BT\s?U\s*\)", re.I)


def extract_price_table(page_no: int, text: str, bperiod: str, kind: str, year_hint: int):
    """Bang 'Gia khi ... (USD/MMBTU) | thang nay | cung ky nam truoc | %' -> list[Obs]"""
    t = norm_ws(text)
    out = []
    if kind not in ("month",) or not bperiod:
        return out
    m = PRICE_LABEL.search(t)
    if not m:
        return out
    seg = t[m.end(): m.end() + 70]
    toks = re.findall(r"(?<![\d.,])\d{1,2}[.,]\d{4,7}", seg)
    y, mo = int(bperiod[:4]), int(bperiod[5:])
    if not toks:
        return out
    # 2018-2019: cot 1 = thang, cot 2 (%), cot 3 = binh quan luy ke -> chi lay cot 1
    cur_tok = toks[0]
    generic = not re.search(r"Ph[úu]\s*M[ỹy]", m.group(0), re.I)
    out.append(Obs(field="price", period=bperiod, page=page_no, v=vn_num(cur_tok, True), tok=cur_tok, via="price-table", scope="month", generic_label=generic))
    if y >= 2020 and len(toks) >= 2:
        out.append(Obs(field="price", period=f"{y - 1}-{mo:02d}", page=page_no, v=vn_num(toks[1], True), tok=toks[1], via="price-table-yoy", scope="month", generic_label=generic))
    return out


def extract_price_series(page_no: int, text: str):
    """Bieu do gia khi: hang T1..T12 + cac hang nam -> list[Obs] (moi (nam, thang))"""
    lines = [l.strip() for l in nfc(text).split("\n")]
    toks = []
    for l in lines:
        toks.extend(l.split())
    out = []
    # tim moi vi tri USD/mmBTU
    for i, tk in enumerate(toks):
        if not re.fullmatch(r"(?i)USD/mmBTU", tk):
            continue
        # lui lai tim T12 gan nhat
        j = i - 1
        while j >= 0 and toks[j] != "T12":
            j -= 1
            if i - j > 400:
                break
        if j < 0 or toks[j] != "T12":
            continue
        # xac nhan tieu de: 'GIÁ KHÍ' sau USD/mmBTU
        after = " ".join(toks[i + 1: i + 8]).upper()
        if "KHÍ" not in after and "KHI" not in after:
            continue
        seq = toks[j + 1: i]
        # cat o truc: '0' ngay truoc '2'
        for k in range(len(seq) - 1):
            if seq[k] == "0" and seq[k + 1] in ("2", "1"):
                seq = seq[:k]
                break
        cur_year, rows = None, {}
        k = 0
        while k < len(seq):
            s = seq[k]
            if s.lower() == "năm":
                k += 1
                continue
            if re.fullmatch(r"20\d\d", s):
                cur_year = int(s)
                rows.setdefault(cur_year, [])
            elif cur_year is not None and re.fullmatch(r"\d+[.,]\d+", s):
                rows[cur_year].append(s)
            k += 1
        for yr, vals in rows.items():
            for mi, tok in enumerate(vals[:12]):
                v = vn_num(tok, True)
                if v is not None and 3 < v < 20:
                    out.append(Obs(field="price", period=f"{yr}-{mi + 1:02d}", page=page_no, v=v, tok=tok, via="price-chart", scope="month"))
        break
    return out


# --- su kien -----------------------------------------------------------------------
EV_PATTERNS = [
    r"(?:sự ?cố|ngừng|bảo dưỡng|sửa chữa)[^.•✧]{0,70}(?:mỏ ?khí|hệ ?thống ?khí|đường ống|lô 11|Hải Thạch|Nam Côn Sơn|Cửu Long|Thiên Ưng|Sao Vàng)",
    r"sự ?cố\s*mỏ ?khí",
    r"khí tái ?ho[áa]|vận hành[^.•✧]{0,40}khí LNG",
    r"thiếu khí|lưu lượng cấp khí không đáp ứng",
    r"bổ ?sung[^.•✧]{0,25}nguồn khí",
    r"sau khi hoàn thành đường ống",
    r"Lô\s*0?6\.1[^.•✧]{0,40}suy giảm|suy giảm[^.•✧]{0,40}(?:Lô|mỏ)",
    r"hệ ?thống khí thực hiện công tác bảo dưỡng|bảo dưỡng sửa chữa hệ ?thống khí|công tác bảo dưỡng[^.•✧]{0,30}hệ ?thống khí",
]
EV_RE = re.compile("|".join("(?:%s)" % p for p in EV_PATTERNS), re.I)
EV_SKIP = re.compile(r"(?i)long sơn|hiệp phước|nhơn trạch|dự án|quy hoạch|phê duyệt|MOU|chạy khí|nhiệt điện khí huy động|khí nén|chu trình hỗn hợp|phương thức của A0")
DATE_RE = re.compile(r"(\d{1,2})/(\d{1,2})/(20\d\d)|(?<![\d/])(\d{1,2})/(\d{1,2})(?![\d/])|[Tt]háng\s*(\d{1,2})/(20\d\d)")


def _clean_sentence(t, k0, k1):
    """Cat cau chua t[k0:k1] khoi van ban bang/bieu do."""
    left = t[max(0, k0 - 260): k0]
    cut = -1
    for mm in re.finditer(r"\.\s|[•✧❖➢▪:]", left):
        cut = mm.start()
    start = (k0 - len(left)) + cut + 1 if cut >= 0 else k0 - len(left)
    seg = t[start: k0]
    # bo phan bang so lieu o dau cau: sau token so/don vi cuoi cung truoc chu hoa
    mt = None
    for mt in re.finditer(r"(?:Triệu m3|Tr\.m3|mmBTU|\d+[.,]\d+|\bT\d{1,2}\b|KHÍ|ĐVT)\s+(?=[A-ZÀ-Ỹ][a-zà-ỹ])", seg):
        pass
    if mt:
        start = start + mt.end()
    m_end = re.search(r"\.(?:\s|$)", t[k1:])
    end = k1 + (m_end.end() if m_end else min(len(t) - k1, 160))
    s = t[start:end].strip(" •✧❖➢▪:-")
    return s[:400]


def extract_events(page_no, text, bulletin_period, pub_date):
    """Su kien nguon cung khi (bao duong, su co mo khi, LNG tai hoa, bo sung nguon khi) co noi dung ro trong ban tin."""
    t = norm_ws(text)
    out = []
    seen = set()
    for m in EV_RE.finditer(t):
        s = _clean_sentence(t, m.start(), m.end())
        if len(s) < 25 or EV_SKIP.search(s):
            continue
        if len(re.findall(r"\d+[.,]\d+", s)) > 6:
            continue
        key = re.sub(r"\W+", "", s.lower())[:80]
        if key in seen:
            continue
        seen.add(key)
        by = bulletin_period[:4]
        dates = []
        for dm in DATE_RE.finditer(s):
            if dm.group(3):
                dates.append((dm.start(), f"{dm.group(3)}-{int(dm.group(2)):02d}-{int(dm.group(1)):02d}"))
            elif dm.group(4):
                dates.append((dm.start(), f"{by}-{int(dm.group(5)):02d}-{int(dm.group(4)):02d}"))
            else:
                dates.append((dm.start(), f"{dm.group(7)}-{int(dm.group(6)):02d}"))
        if not dates:
            mm = re.search(r"[Tt]háng\s*(\d{1,2})(?:\s*(?:và|,)\s*tháng\s*(\d{1,2}))?(?:\s*năm\s*(20\d\d))?", s)
            if mm:
                yy = mm.group(3) or by
                for g in (mm.group(1), mm.group(2)):
                    if g and 1 <= int(g) <= 12:
                        dates.append((mm.start(), f"{yy}-{int(g):02d}"))
        if not dates:
            continue
        sl = s.lower()
        if "bảo dưỡng" in sl or "sửa chữa" in sl:
            etype = "maintenance"
        elif "tái h" in sl or "lng" in sl:
            etype = "lng"
        elif "sự cố" in sl or "sựcố" in sl or "thiếu khí" in sl or "không đáp ứng" in sl or "ngừng" in sl or "suy giảm" in sl or "bịsuy" in sl:
            etype = "supply_restriction"
        elif "sao vàng" in sl or "đại nguyệt" in sl or "bổ sung" in sl or "đường ống" in sl:
            etype = "supply_source"
        else:
            etype = "other"
        base_planned = bool(re.search(r"dự ?kiến|sẽ ", sl))
        if dates:
            for pos, d in dates:
                pre = sl[max(0, pos - 30): pos]
                planned = bool(re.search(r"dự ?kiến", pre)) or (base_planned and not re.search(r"dự ?kiến", sl) is None and False)
                out.append({"date_occurred": None if planned else d, "date_planned": d if planned else None, "published": pub_date,
                            "type": etype, "text": s, "page": page_no, "status": "planned" if planned else "occurred"})
        else:
            out.append({"date_occurred": None, "date_planned": None, "published": pub_date, "type": etype, "text": s, "page": page_no,
                        "status": "planned" if base_planned else "occurred"})
    return out


# ----------------------------------------------------------------------------
# hop nhat quan sat -> record
# ----------------------------------------------------------------------------
CORE_FIELDS = [
    "domestic_gas_supply_min_mcmd", "domestic_gas_supply_max_mcmd", "domestic_gas_supply_point_mcmd",
    "phumy_domestic_gas_consumption_mcmd", "phumy_domestic_gas_consumption_mcm", "phumy_lng_consumption_mcm",
    "domestic_gas_price_usd_mmbtu", "lng_price_usd_mmbtu",
]
EXTRA_FIELDS = [
    "domestic_gas_supply_mcm",
    "phumy_domestic_gas_consumption_min_mcmd", "phumy_domestic_gas_consumption_max_mcmd",
    "se_region_gas_consumption_min_mcmd", "se_region_gas_consumption_max_mcmd", "se_region_gas_consumption_point_mcmd",
    "se_region_gas_delivered_mcmd",
]
ALL_FIELDS = CORE_FIELDS + EXTRA_FIELDS
# nhom nguon: mot ban tin ghi de ca nhom (khong tron min/max/point tu 2 ban tin)
GROUPS = {
    "supply_mcmd": ["domestic_gas_supply_min_mcmd", "domestic_gas_supply_max_mcmd", "domestic_gas_supply_point_mcmd"],
    "supply_mcm": ["domestic_gas_supply_mcm"],
    "pm_mcmd": ["phumy_domestic_gas_consumption_mcmd"],
    "pm_mcm": ["phumy_domestic_gas_consumption_mcm"],
    "pm_min": ["phumy_domestic_gas_consumption_min_mcmd"],
    "pm_max": ["phumy_domestic_gas_consumption_max_mcmd"],
    "lng": ["phumy_lng_consumption_mcm"],
    "price": ["domestic_gas_price_usd_mmbtu"],
    "se_cons": ["se_region_gas_consumption_min_mcmd", "se_region_gas_consumption_max_mcmd", "se_region_gas_consumption_point_mcmd"],
    "se_deliv": ["se_region_gas_delivered_mcmd"],
    "lng_price": ["lng_price_usd_mmbtu"],
}
FIELD_GROUP = {f: g for g, fs in GROUPS.items() for f in fs}
# khoa don vi goc (original_unit) theo nhom
UNIT_KEY = {
    "supply_mcmd": "supply", "supply_mcm": "supply_monthly_total", "pm_mcmd": "consumption", "pm_mcm": "consumption_monthly_total",
    "pm_min": "consumption_daily_min", "pm_max": "consumption_daily_max", "lng": "lng", "price": "price",
    "se_cons": "se_region_consumption", "se_deliv": "se_region_delivered", "lng_price": "lng_price",
}


def days_in(period: str) -> int:
    y, m = int(period[:4]), int(period[5:])
    nxt = dt.date(y + (m // 12), m % 12 + 1, 1)
    return (nxt - dt.date(y, m, 1)).days


def obs_to_group_values(o: dict, period: str):
    """Chuyen mot Obs -> (group, {field: value}, unit_label, status, note) hoac None"""
    f = o["field"]
    uk, ut = o.get("unit_kind"), norm_ws(o.get("unit_text") or "")
    ap = "~ (bản tin ghi xấp xỉ)" if o.get("approx") else ""
    if f == "supply":
        if o["kind"] == "dash":
            return None
        if uk == "mcm":
            if o["kind"] != "point":
                return None
            return ("supply_mcm", {"domestic_gas_supply_mcm": o["v"]}, ut, "reported", ap)
        if o["kind"] == "range":
            return ("supply_mcmd", {"domestic_gas_supply_min_mcmd": o["lo"], "domestic_gas_supply_max_mcmd": o["hi"],
                                    "domestic_gas_supply_point_mcmd": None}, ut, "range", ap)
        return ("supply_mcmd", {"domestic_gas_supply_point_mcmd": o["v"], "domestic_gas_supply_min_mcmd": None,
                                "domestic_gas_supply_max_mcmd": None}, ut, "reported", ap)
    if f in ("pm", "pm_min", "pm_max"):
        if o["kind"] != "point":
            return None
        deliv = "khí cấp cho các NMĐ Phú Mỹ (bản tin 2020 không dùng chữ 'tiêu thụ')" if o.get("delivered") else ""
        sw = "thứ tự dòng trong PDF bị đảo, gán min/max theo định nghĩa (min ≤ TB ≤ max)" if o.get("swapped") else ""
        note = "; ".join(x for x in (ap, deliv, sw) if x)
        if f == "pm":
            if uk == "mcm":
                return ("pm_mcm", {"phumy_domestic_gas_consumption_mcm": o["v"]}, ut, "reported", note)
            return ("pm_mcmd", {"phumy_domestic_gas_consumption_mcmd": o["v"]}, ut, "reported", note)
        if uk == "mcm":
            return None
        fld = "phumy_domestic_gas_consumption_min_mcmd" if f == "pm_min" else "phumy_domestic_gas_consumption_max_mcmd"
        return (f, {fld: o["v"]}, ut, "reported", note)
    if f == "lng":
        if o["kind"] == "dash":
            return ("lng", {"phumy_lng_consumption_mcm": None}, ut, "missing", "bản tin ghi '-' (không ghi số; không coi là 0)")
        if o["kind"] != "point":
            return None
        return ("lng", {"phumy_lng_consumption_mcm": o["v"]}, ut or "(bảng không nêu đơn vị riêng; tiêu đề bảng: triệu m3/ngày)", "reported",
                "bản tin ghi rõ 0" if o["v"] == 0 else "")
    if f == "price":
        return ("price", {"domestic_gas_price_usd_mmbtu": o["v"]}, "USD/mmBTU", "reported",
                "nhãn gốc chỉ ghi 'Giá khí (USD/MMBTU)', không nêu Phú Mỹ (2018–2019)" if o.get("generic_label") else "")
    if f == "se_cons":
        if o["kind"] == "range":
            return ("se_cons", {"se_region_gas_consumption_min_mcmd": o["lo"], "se_region_gas_consumption_max_mcmd": o["hi"],
                                "se_region_gas_consumption_point_mcmd": None}, ut, "range", ap)
        return ("se_cons", {"se_region_gas_consumption_point_mcmd": o["v"], "se_region_gas_consumption_min_mcmd": None,
                            "se_region_gas_consumption_max_mcmd": None}, ut, "reported", ap)
    if f == "se_deliv":
        return ("se_deliv", {"se_region_gas_delivered_mcmd": o["v"]}, ut, "reported", "")
    return None


def new_record(period):
    r = {
        "period": period, "publication_date": None, "bulletin": None, "source_url": None, "source_page": None,
    }
    for f in ALL_FIELDS:
        r[f] = None
    r.update({
        "original_unit": {}, "geographic_coverage": {"supply": "Đông Nam Bộ", "consumption": "CTNĐ Phú Mỹ"},
        "field_status": {f: "missing" for f in CORE_FIELDS}, "field_source": {}, "group_source": {}, "data_status": "reported", "notes": "",
    })
    return r


def bkey(b: dict):
    """thu tu 'moi hon' cua ban tin: ky ban tin, roi ngay dang."""
    return (b.get("period") or "", b.get("publication_date") or "", b.get("bulletin") or "")


class Merger:
    def __init__(self, records, issues):
        self.rec = {r["period"]: r for r in records}
        self.issues = issues
        self._seen_issue = {i["text"] for i in issues}
        self.diff_count = 0

    def issue(self, level, text):
        if text not in self._seen_issue:
            self._seen_issue.add(text)
            self.issues.append({"level": level, "text": text})

    def apply(self, period, group, vals, unit, status, note, bul):
        """bul: dict(bulletin, period, publication_date, source_url, page). Ban tin moi hon ghi de."""
        r = self.rec.get(period)
        if r is None:
            r = self.rec[period] = new_record(period)
        gkey = group
        src_key = "group:" + gkey
        prev = r.setdefault("group_source", {}).get(src_key)
        newb = {"bulletin": bul["bulletin"], "bulletin_period": bul["period"], "publication_date": bul.get("publication_date"),
                "source_url": bul.get("source_url"), "source_page": bul.get("page")}
        if prev:
            # cung ban tin + cung nhom -> giu cai cu (do uu tien da duoc xu ly truoc khi goi)
            if prev["bulletin"] == newb["bulletin"] and prev.get("source_page") == newb["source_page"]:
                pass
            if (prev.get("bulletin_period") or "", prev.get("publication_date") or "") > (newb["bulletin_period"] or "", newb.get("publication_date") or ""):
                # so cu thuoc ban tin moi hon -> chi ghi nhan chenh lech
                self._compare(period, gkey, prev, r, vals, bul, keep_old=True)
                return
            if prev["bulletin"] == newb["bulletin"]:
                return
            self._compare(period, gkey, prev, r, vals, bul, keep_old=False)
        # ghi de ca nhom
        for f in GROUPS[gkey]:
            r[f] = vals.get(f)
        r["group_source"][src_key] = newb
        for f in GROUPS[gkey]:
            if f in CORE_FIELDS:
                if vals.get(f) is not None:
                    r["field_status"][f] = status if status in ("reported", "range", "derived") else "reported"
                else:
                    r["field_status"][f] = "missing"
        self._set_unit(r, UNIT_KEY[gkey], unit if unit else "(không nêu)")
        if note:
            nk = f"[{gkey}] {note}"
            notes = [n for n in r["notes"].split(" | ") if n and not n.startswith(f"[{gkey}]")]
            notes.append(nk)
            r["notes"] = " | ".join(notes)
        else:
            r["notes"] = " | ".join(n for n in r["notes"].split(" | ") if n and not n.startswith(f"[{gkey}]"))

    def _set_unit(self, r, k, unit):
        r["original_unit"][k] = unit

    def _compare(self, period, gkey, prev, r, vals, bul, keep_old):
        # chi so sanh khi co so cu va so moi cho cung truong
        for f, nv in vals.items():
            ov = r.get(f)
            if nv is None or ov is None:
                continue
            tol = 0.0051 if gkey == "price" else 0.051
            if abs(nv - ov) > tol:
                self.issue("warn", f"[đối chiếu] {period} {f}: {prev['bulletin']} ghi {ov}, {bul['bulletin']} ghi {nv} "
                           f"({'giữ số ' + prev['bulletin'] if keep_old else 'dùng số ' + bul['bulletin'] + ' (mới hơn)'}; không tự sửa)")
            else:
                self.diff_count += 1

    def finalize(self):
        for p, r in self.rec.items():
            gs = r.setdefault("group_source", {})
            main = gs.get("group:supply_mcmd") or gs.get("group:supply_mcm") or gs.get("group:pm_mcmd") or gs.get("group:pm_mcm")
            if main is None and gs:
                main = sorted(gs.values(), key=lambda v: (v.get("bulletin_period") or "", v.get("publication_date") or ""))[-1]
            if main:
                r["bulletin"], r["source_url"], r["source_page"], r["publication_date"] = main["bulletin"], main["source_url"], main["source_page"], main.get("publication_date")
            fs = {}
            for f in ALL_FIELDS:
                g = gs.get("group:" + FIELD_GROUP[f])
                if g and r.get(f) is not None:
                    fs[f] = {"bulletin": g["bulletin"], "page": g["source_page"], "publication_date": g.get("publication_date")}
            r["field_source"] = fs
            r["data_status"] = "reported"
        return [self.rec[k] for k in sorted(self.rec)]


# ----------------------------------------------------------------------------
# xu ly mot ban tin (PDF) -> obs + events
# ----------------------------------------------------------------------------
def process_pdf(path: str, meta: dict, ocr=False):
    """meta: {source_url, publication_date, title_period, title_kind, name}
    -> dict(bulletin dict, obs list, events list, notes list, unreadable bool)"""
    pages = read_pdf_pages(path, ocr=ocr)
    det = detect_bulletin(pages, meta.get("title_period"), meta.get("title_kind"))
    # goi y tu ten file / tieu de danh muc: 'tháng 3 năm 2019' nhung noi dung co chu 'quy I' -> van la ban tin thang
    hint = None
    nm = nfc(meta.get("name") or "").lower().replace("_", " ")
    mh = re.search(r"th[áảa]ng\s*0?(\d{1,2})\s*n[ăa]m\s*(20\d\d)", nm)
    if mh:
        hint = f"{mh.group(2)}-{int(mh.group(1)):02d}"
    if meta.get("title_kind") == "month" and meta.get("title_period"):
        hint = meta["title_period"]
    if hint and det["kind"] == "quarter" and det["period"] == hint:
        det = dict(det, kind="month", label=f"T{int(hint[5:])}/{hint[:4]}", how="title+name")
    b = {"period": det["period"], "kind": det["kind"], "bulletin": det["label"], "source_url": meta.get("source_url"),
         "publication_date": meta.get("publication_date"), "pages": len(pages), "how": det["how"]}
    notes = []
    res = {"bulletin": b, "obs": [], "events": [], "notes": notes, "unreadable": False}
    if not det["period"]:
        notes.append("không xác định được kỳ bản tin")
        res["unreadable"] = True
        return res
    # chenh lech giua tieu de web va noi dung
    tp = meta.get("title_period") or hint
    if tp and tp != det["period"] and det["kind"] == "month" and (meta.get("title_kind") in (None, "month")):
        src = "tiêu đề/danh mục" if meta.get("title_period") else "tên file"
        notes.append(f"kỳ trong nội dung PDF ({det['period']}) khác {src} ({tp}); dùng nội dung PDF")
    textlen = sum(len(p["text"].strip()) for p in pages)
    if any(p.get("ocr") for p in pages):
        notes.append("một số trang được OCR (Windows OCR cục bộ) - số liệu cần kiểm tra lại bằng mắt")
    if textlen < 400:
        res["unreadable"] = True
        notes.append("PDF không có lớp chữ (ảnh); cần chạy cục bộ với --ocr (CI bỏ qua OCR)")
        return res
    kind = det["kind"]
    allobs = []
    for i, p in enumerate(pages, 1):
        txt = p["text"]
        if not re.search(r"(?i)kh[íi]|USD", txt):
            continue
        if kind in ("annual", "ytd"):
            # chi so lieu luy ke/nam: khong ghi thanh so thang
            pass
        allobs += extract_page(i, txt, det["period"], kind)
        an = extract_annual(i, txt, int(det["period"][:4]))
        if an:
            res.setdefault("annual", []).append(an)
        res.setdefault("annual_prose", []).extend(extract_annual_prose(i, txt, det["period"], kind))
        allobs += extract_price_series(i, txt)
        allobs += extract_price_table(i, txt, det["period"], kind, int(det["period"][:4]))
        res["events"] += extract_events(i, txt, det["period"], meta.get("publication_date"))
    # lam sach: moi (period, field) chi giu 1 quan sat - uu tien table > chart (gia), trang dau tien khac
    pri = {"price-table": 0, "price-table-yoy": 0, "table": 0, "table-q": 0, "prose": 1, "price-chart": 2}
    seen = {}
    for o in allobs:
        key = (o["period"], o["field"])
        score = pri.get(o.get("via", ""), 1)
        if o.get("via", "").startswith("prose"):
            score = 1
        if key not in seen or score < seen[key][0]:
            seen[key] = (score, o)
    res["obs"] = [v[1] for v in seen.values()]
    # annual/ytd: chi giu gia khi neu chart; bo chi tieu luy ke
    if kind in ("annual", "ytd"):
        res["obs"] = [o for o in res["obs"] if o["field"] == "price" and o["via"] == "price-chart"]
        if kind == "annual":
            notes.append("bản tin tổng kết năm: số lượng khí là số cả năm, không ghi thành record tháng")
    if res.get("annual"):
        notes.append("bảng nhiên liệu khí là số CẢ NĂM (lưu ở annual_summaries, không ghi vào record tháng)")
    return res


# ----------------------------------------------------------------------------
# validate
# ----------------------------------------------------------------------------
def validate_schema(doc: dict):
    errs = []
    if doc.get("schema") != 1:
        errs.append("schema != 1")
    for k in ("source", "generated", "records", "events", "issues"):
        if k not in doc:
            errs.append("thiếu khóa " + k)
    seen = set()
    for r in doc.get("records", []):
        if not re.fullmatch(r"\d{4}-\d{2}", r.get("period", "")):
            errs.append(f"period sai: {r.get('period')}")
        if r.get("period") in seen:
            errs.append("trùng period " + str(r.get("period")))
        seen.add(r.get("period"))
        for f in ALL_FIELDS:
            if f not in r:
                errs.append(f"{r.get('period')}: thiếu trường {f}")
            elif r[f] is not None and not isinstance(r[f], (int, float)):
                errs.append(f"{r.get('period')}.{f} không phải số")
            elif isinstance(r[f], (int, float)) and r[f] < 0:
                errs.append(f"{r.get('period')}.{f} < 0")
        for k in ("original_unit", "geographic_coverage", "field_status", "data_status", "notes"):
            if k not in r:
                errs.append(f"{r.get('period')}: thiếu {k}")
        pd_ = r.get("publication_date")
        if pd_ is not None and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", pd_):
            errs.append(f"{r.get('period')}: publication_date sai")
    for e in doc.get("events", []):
        for k in ("date_occurred", "date_planned", "published", "type", "text", "bulletin", "page", "status"):
            if k not in e:
                errs.append("event thiếu " + k)
    for i in doc.get("issues", []):
        if i.get("level") not in ("info", "warn"):
            errs.append("issue level sai")
    return errs


def sanity_issues(records, add):
    """Doi chieu hop ly (kiem tra tu dong, tai tao moi lan chay) - chi ghi issues, khong sua so."""
    out_sup, cons_gt, neg, bad_price = [], [], [], []
    for r in records:
        p = r["period"]
        d = days_in(p)
        sup = [r[k] for k in ("domestic_gas_supply_min_mcmd", "domestic_gas_supply_max_mcmd", "domestic_gas_supply_point_mcmd") if r[k] is not None]
        if r["domestic_gas_supply_mcm"] is not None:
            sup.append(r["domestic_gas_supply_mcm"] / d)
        if sup and not all(5 <= v <= 15 for v in sup):
            out_sup.append((p, max(sup) if max(sup) > 15 else min(sup)))
        cons = r["phumy_domestic_gas_consumption_mcmd"]
        if cons is None and r["phumy_domestic_gas_consumption_mcm"] is not None:
            cons = r["phumy_domestic_gas_consumption_mcm"] / d
        smax = r["domestic_gas_supply_max_mcmd"] if r["domestic_gas_supply_max_mcmd"] is not None else r["domestic_gas_supply_point_mcmd"]
        if smax is None and r["domestic_gas_supply_mcm"] is not None:
            smax = r["domestic_gas_supply_mcm"] / d
        if cons is not None and smax is not None and cons > smax + 0.05:
            cons_gt.append((p, round(cons, 2), round(smax, 2)))
        for k in ALL_FIELDS:
            if isinstance(r[k], (int, float)) and r[k] < 0:
                neg.append(f"{p}.{k}")
        pr = r["domestic_gas_price_usd_mmbtu"]
        if pr is not None and not (3 < pr < 15):
            bad_price.append((p, pr))
    if out_sup:
        add("warn", "[kiểm tra] Khả năng cấp khí ngoài ngưỡng hợp lý 5–15 triệu m3/ngày ở %d tháng (giữ nguyên số gốc; phần lớn do khác định nghĩa theo thời kỳ, xem ghi chú): %s"
            % (len(out_sup), "; ".join(f"{p}={round(v, 2)}" for p, v in out_sup)))
    if cons_gt:
        add("warn", "[kiểm tra] Tiêu thụ khí nội địa Phú Mỹ > khả năng cấp khí (triệu m3/ngày) ở: " + "; ".join(f"{p} ({c} > {s})" for p, c, s in cons_gt)
            + " - khác phạm vi định nghĩa; giữ nguyên số gốc")
    if neg:
        add("warn", "[kiểm tra] Có giá trị âm: " + ", ".join(neg))
    if bad_price:
        add("warn", "[kiểm tra] Giá khí ngoài ngưỡng 3–15 USD/mmBTU: " + "; ".join(f"{p}={v}" for p, v in bad_price))


# ----------------------------------------------------------------------------
# I/O
# ----------------------------------------------------------------------------
def load_existing():
    if os.path.exists(OUT_JSON):
        with open(OUT_JSON, encoding="utf-8") as f:
            return json.load(f)
    return None


def write_json(doc):
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    tmp = OUT_JSON + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(doc, f, ensure_ascii=False, indent=1)
        f.write("\n")
    os.replace(tmp, OUT_JSON)


STATIC_ISSUES = [
    ("info", "Giá khí 2018-05..2019-03: bảng gốc chỉ ghi 'Giá khí (USD/MMBTU)' (không nêu Phú Mỹ); từ 2020 ghi 'Giá khí các NMĐ Phú Mỹ'; từ 2024 là biểu đồ 'giá khí thanh toán bình quân các NMNĐ Phú Mỹ' (2 chữ số thập phân từ 2025)."),
    ("info", "Giá khí 2019-04..2019-12: các bản tin tháng 4–12/2019 không đăng giá khí; các tháng này (trừ 2019-12, không có nguồn) lấy từ cột 'cùng kỳ năm trước' của bản tin 2020. Bản tin quý II/III 2018 chỉ có giá bình quân quý nên không tách thành tháng (thiếu 2018-06, 2018-09)."),
    ("info", "Khả năng cấp khí ĐNB: 2021-01 là 'khả năng cung cấp khí ĐNB từ phía thượng nguồn' (khoảng, lưu min/max); 2021-04..2022-01 bản tin không nêu số; 2022-02..2024-09 và 2024-11, từ 2026-01 là triệu m3/ngày; 2024-10 và 2025-02..2025-11 bản tin ghi tổng THÁNG (triệu m3) nên lưu ở domestic_gas_supply_mcm, không quy đổi."),
    ("info", "Số 2021–2023 (13–18 triệu m3/ngày) cao hơn ngưỡng 5–15 vì khi đó bản tin ghi khả năng cấp khí cả khu vực ĐNB; từ 2024 ghi 'khả năng cấp khí nội địa'. Đây là chênh lệch định nghĩa theo thời kỳ, không phải lỗi trích xuất."),
    ("info", "Tiêu thụ khí Phú Mỹ: 2020-08..2020-10 là 'khí cấp cho các NMĐ Phú Mỹ' (mcmd); 2021-03..2021-08 là tiêu thụ trung bình tháng của NMĐ Phú Mỹ; 2021-09..2023-12 và 2024-01 có trung bình + thấp nhất/cao nhất NGÀY (mcmd); 2024-01..2024-10 và 2025-02..2025-11 là tổng lượng tiêu thụ THÁNG (triệu m3, lưu phumy_domestic_gas_consumption_mcm); 2024-11 và từ 2026-01 là bình quân ngày (mcmd)."),
    ("info", "Số liệu khu vực ĐNB (không phải Phú Mỹ) lưu riêng: se_region_gas_delivered_mcmd (khí cấp thực tế cho SXĐ ĐNB, 2020-07) và se_region_gas_consumption_*_mcmd (tiêu thụ các NMĐ ĐNB, 2021-02..2021-08)."),
    ("info", "Số lũy kế/cả năm không ghi thành record tháng: khí cấp ĐNB 4–6 tháng đầu 2020 (16,2/16,01/16,39) và Phú Mỹ (7,8/7,63/7,63), 9 tháng 2020, 9 tháng 2019 (Phú Mỹ 8,7), cả năm 2020 (ĐNB 14,617 triệu m3/ngày) -> annual_summaries hoặc bỏ qua. Bản tin T12/2024 và T12/2025 chỉ có số CẢ NĂM (tỷ/triệu m3) -> annual_summaries; 2024-12 và 2025-12 thiếu số khí tháng."),
    ("info", "Không có bản tin T1/2025, T5/2024 trên danh mục genco3 (danh mục đặt T12/2024 vào 07/02/2025); 2025-01 và 2024-05 thiếu số khí. Q1/2024 là bản tin quý, cho 3 tháng 2024-01..03."),
    ("info", "LNG tại Phú Mỹ: chỉ ghi 0 khi bản tin ghi rõ 0 (2025-07..2025-11 và 2026-01..2026-04, kể cả 2025-06). Bản tin 2024 nêu LNG tái hoá từ 27/4/2024 nhưng không ghi sản lượng -> null. T7/2026, T8/2026 ghi '-' -> null (không coi là 0). 2025-12 chỉ có số cả năm (47 triệu m3)."),
    ("info", "Giá LNG giao tại nhà máy: không bản tin nào ghi -> lng_price_usd_mmbtu = null. Giá FMP không thu."),
    ("info", "File cục bộ trùng/sai tên: 'tháng 06/2025' thực chất là bản T7/2025; 'tháng_07_2025' và 'bản đúng' trùng nội dung nhau; 'tháng 01 2020' (bản tiếng Anh tổng kết 2020) và 'tháng 12 2020' là bản tổng kết cả năm 2020; 'tháng 3 2019' có chữ 'quý I' trong nội dung nhưng là bản tháng 3; 20150722_VN100.pdf không phải bản tin."),
]


def build_doc(merger, bulletins, events, issues, annual, covered=None):
    issues[:] = [i for i in issues if not i["text"].startswith("[kiểm tra]")]
    merger._seen_issue = {i["text"] for i in issues}
    recs = merger.finalize()
    for lv, tx in STATIC_ISSUES:
        merger.issue(lv, tx)
    sanity_issues(recs, lambda lv, tx: merger.issue(lv, tx))
    doc = {
        "schema": 1,
        "source": SOURCE_NAME,
        "generated": today_str(),
        "records": recs,
        "events": events,
        "annual_summaries": annual,
        "catalog_covered": covered or [],
        "bulletins": sorted(bulletins.values(), key=lambda b: (b.get("period") or "", b.get("publication_date") or "", b.get("source_url") or "")),
        "issues": issues,
    }
    return doc


def pick_pdf_for_period(html: str, period: str):
    """Trang chi tiet (html) -> link PDF dung ky (neu co)."""
    y, m = period.split("-")
    mi = int(m)
    cands = re.findall(r"""['"]([^'"]+\.pdf)['"]""", html, re.I)
    pats = [rf"(?:^|[/_-])0?{mi}[-_]{y}[-_.]", rf"[/_-]t0?{mi}[-_]{y}", rf"th[áa]ng[-_]0?{mi}[-_]{y}", rf"t0?{mi}[-_]{y}"]
    if y == "2018":  # ban tin 2018 dat ten khong co nam
        pats += [rf"[-_ ]t0?{mi}\.pdf$", rf"th[áa]ng[-_]0?{mi}\.pdf$"]
    for p in pats:
        for c in cands:
            if re.search(p, urllib.parse.unquote(c).lower()):
                return url_abs(c)
    return None


def merge_annual(annual, res, b):
    """annual_summaries: [{year, items:{name:{value,unit,bulletin,source_url,page,publication_date}}}]; ban tin moi hon ghi de."""
    rows = []
    for a in res.get("annual", []):
        for name, it in a["items"].items():
            rows.append((a["year"], name + ("_mcm" if it["unit"] and "triệu" in it["unit"].lower() else "_bcm" if it["unit"] and "tỷ" in it["unit"].lower() else ""), it["value"], it["unit"], a["page"]))
    for a in res.get("annual_prose", []):
        rows.append((a["year"], a["name"], a["value"], a["unit"], a["page"]))
    for year, name, value, unit, page in rows:
        ent = next((x for x in annual if x["year"] == year), None)
        if ent is None:
            ent = {"year": year, "items": {}}
            annual.append(ent)
        new = {"value": value, "unit": unit, "bulletin": b["bulletin"], "bulletin_period": b["period"], "source_url": b.get("source_url"), "page": page,
               "publication_date": b.get("publication_date")}
        old = ent["items"].get(name)
        if old is None or (old.get("bulletin_period") or "", old.get("publication_date") or "") <= (new["bulletin_period"] or "", new["publication_date"] or ""):
            ent["items"][name] = new
    annual.sort(key=lambda x: x["year"])


def run(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--from-dir", help="thư mục IR cục bộ (<IR>/<năm>/*.pdf)")
    ap.add_argument("--no-catalog", action="store_true", help="--from-dir: không gọi genco3 (không gán source_url)")
    ap.add_argument("--download-missing", action="store_true", help="--from-dir: tải thêm bản tin còn thiếu từ danh mục vào data/raw/gas/pdf")
    ap.add_argument("--raw-dir", default=os.path.join(ROOT, "data", "raw", "gas", "pdf"))
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--ocr", action="store_true", help="(cục bộ) OCR bản tin ảnh bằng Windows OCR")
    ap.add_argument("--rebuild", action="store_true", help="bỏ JSON cũ, dựng lại từ đầu (chỉ với --from-dir)")
    args = ap.parse_args(argv)

    existing = load_existing()
    if args.rebuild:
        existing = None
    records = copy.deepcopy(existing["records"]) if existing else []
    events = copy.deepcopy(existing.get("events", [])) if existing else []
    issues = copy.deepcopy(existing.get("issues", [])) if existing else []
    annual = copy.deepcopy(existing.get("annual_summaries", [])) if existing else []
    bulletins = {}
    for b in (existing or {}).get("bulletins", []):
        bulletins[b.get("source_url") or b.get("file") or b["bulletin"]] = b
    covered = copy.deepcopy(existing.get("catalog_covered", [])) if existing else []
    n_before = len(records)
    merger = Merger(records, issues)

    # ----------------- danh muc -----------------------------------------------
    catalog = []
    net_fail = None
    if not (args.from_dir and args.no_catalog):
        try:
            catalog = parse_catalog(http_get(CATALOG_URL))
        except NetworkError as e:
            net_fail = str(e)
    if not net_fail and not catalog and not (args.from_dir and args.no_catalog):
        net_fail = "danh mục genco3 không có mục bản tin nào (trang đổi cấu trúc?)"
    if net_fail and not args.from_dir:
        print("LOI MANG:", net_fail, file=sys.stderr)
        return 2

    work = []  # (path, meta, is_temp)
    tmpdir = None
    try:
        if args.from_dir:
            cat_by_period = {}
            for it in catalog:
                if it["title_period"] and it["title_kind"] in ("month", "quarter", "ytd"):
                    cat_by_period.setdefault((it["title_period"], it["title_kind"]), []).append(it)
            files = []
            for root, _, fns in os.walk(args.from_dir):
                if os.path.basename(root).lower() == "unknown":
                    continue
                for fn in sorted(fns):
                    if fn.lower().endswith(".pdf"):
                        files.append(os.path.join(root, fn))
            for fp in sorted(files):
                work.append((fp, {"name": os.path.basename(fp), "local": True}, False))
        else:
            known = set()
            for k, v in bulletins.items():
                known.add(url_key(k))
                for kk in ("source_url", "catalog_href"):
                    if v.get(kk):
                        known.add(url_key(v[kk]))
            for c in covered:
                known.add(url_key(c["href"]))
            tmpdir = tempfile.mkdtemp(prefix="pgvgas_")
            for it in catalog:
                if url_key(it["href"]) in known:
                    continue
                url = it["href"]
                if not it["is_pdf"]:
                    # trang chi tiet -> tim PDF dung ky
                    try:
                        html = http_get(url)
                    except NetworkError as e:
                        print("LOI MANG:", e, file=sys.stderr)
                        return 2
                    pu = pick_pdf_for_period(html, it["title_period"]) if it["title_period"] else None
                    if not pu or url_key(pu) in known:
                        if not pu:
                            merger.issue("info", f"danh mục genco3: '{it['title']}' là trang HTML, không tìm thấy PDF đúng kỳ")
                        continue
                    url = pu
                try:
                    data = http_get(url, binary=True)
                except NetworkError as e:
                    print("LOI MANG:", e, file=sys.stderr)
                    return 2
                fp = os.path.join(tmpdir, f"b{len(work):03d}.pdf")
                with open(fp, "wb") as f:
                    f.write(data)
                work.append((fp, {"name": it["title"], "source_url": url, "publication_date": it["publication_date"],
                                  "title_period": it["title_period"], "title_kind": it["title_kind"], "catalog_item": it}, True))
                # luu y: neu bulletin da co qua source_url khac -> van xu ly
        # ------------------- xu ly -----------------------------------------------
        results = []
        for fp, meta, is_tmp in work:
            try:
                res = process_pdf(fp, meta, ocr=args.ocr)
            except Exception as e:  # PDF hong
                res = {"bulletin": {"period": None, "kind": "unknown", "bulletin": "?", "source_url": meta.get("source_url"), "publication_date": meta.get("publication_date"), "pages": 0, "how": "error"},
                       "obs": [], "events": [], "notes": [f"không đọc được PDF: {e}"], "unreadable": True}
            res["meta"] = meta
            res["path"] = fp
            results.append(res)
        # gan source_url (che do --from-dir) theo danh muc: ky noi dung <-> tieu de
        if args.from_dir and catalog:
            used = set()
            by_pk = {}
            for it in catalog:
                if it["title_period"]:
                    by_pk.setdefault((it["title_period"], it["title_kind"]), []).append(it)
            for res in sorted(results, key=lambda r: r["path"]):
                b = res["bulletin"]
                if not b["period"]:
                    continue
                cands = [c for c in by_pk.get((b["period"], b["kind"]), []) if c["href"] not in used]
                if not cands and b["kind"] in ("ytd", "annual", "month"):
                    cands = [c for k, lst in by_pk.items() if k[0] == b["period"] for c in lst if c["href"] not in used]
                cands.sort(key=lambda c: (not c["is_pdf"], c["publication_date"] or ""))
                if cands:
                    # uu tien PDF; neu nhieu -> cai tren cung (sau cung theo ngay dang)
                    pick = sorted([c for c in cands if c["is_pdf"]] or cands, key=lambda c: c["publication_date"] or "")[-1]
                    if not pick["is_pdf"]:
                        pu = None
                        try:
                            pu = pick_pdf_for_period(http_get(pick["href"]), b["period"])
                        except NetworkError:
                            pass
                        pick = dict(pick, href=pu or pick["href"], is_pdf=bool(pu))
                    used.add(pick["href"])
                    b["source_url"] = pick["href"] if pick["is_pdf"] else None
                    b["publication_date"] = pick["publication_date"]
                    res["meta"]["catalog_item"] = pick
                    if pick["title_fix"]:
                        merger.issue("info", f"{b['bulletin']}: {pick['title_fix']}")
        if args.from_dir and args.download_missing and catalog:
            have = {r["bulletin"]["period"] for r in results if r["bulletin"]["period"]}
            os.makedirs(args.raw_dir, exist_ok=True)
            for it in catalog:
                key = it["title_period"]
                if not it["title_period"] or key in have:
                    continue
                url = it["href"]
                if not it["is_pdf"]:
                    try:
                        url = pick_pdf_for_period(http_get(url), it["title_period"]) or ""
                    except NetworkError:
                        url = ""
                    if not url:
                        merger.issue("info", f"danh mục genco3: '{it['title']}' chỉ có trang HTML, không tìm thấy PDF đúng kỳ")
                        continue
                fn = os.path.join(args.raw_dir, re.sub(r"[^0-9A-Za-z_.-]", "_", urllib.parse.unquote(url).rsplit("/", 1)[-1]))
                try:
                    if not os.path.exists(fn):
                        with open(fn, "wb") as f:
                            f.write(http_get(url, binary=True))
                    res = process_pdf(fn, {"name": it["title"], "source_url": url, "publication_date": it["publication_date"],
                                           "title_period": it["title_period"], "title_kind": it["title_kind"]})
                except NetworkError as e:
                    merger.issue("warn", f"không tải được {url}: {e}")
                    continue
                res["meta"] = {"name": it["title"], "catalog_item": it}
                res["path"] = fn
                res["bulletin"]["source_url"] = url
                res["bulletin"]["publication_date"] = it["publication_date"]
                results.append(res)
                have.add(key)

        # --- bulletin con trung noi dung (cung ky/kind): file local trung / sai ten ---
        seen_pk = {}
        for res in sorted(results, key=lambda r: (r["bulletin"].get("period") or "", r["path"])):
            b = res["bulletin"]
            pk = (b["period"], b["kind"])
            if b["period"] and pk in seen_pk:
                # trung noi dung -> so sanh so lieu; neu giong thi bo qua
                res["dup_of"] = seen_pk[pk]["path"]
            elif b["period"]:
                seen_pk[pk] = res

        for res in results:
            b = res["bulletin"]
            name = res["meta"].get("name")
            bid = b.get("source_url") or ("file:" + os.path.basename(res["path"]))
            entry = {"bulletin": b["bulletin"], "period": b["period"], "kind": b["kind"], "source_url": b.get("source_url"),
                     "publication_date": b.get("publication_date"), "pages": b.get("pages"), "file": None if b.get("source_url") else os.path.basename(res["path"]),
                     "status": "ok", "notes": "; ".join(res["notes"])}
            ci = res["meta"].get("catalog_item")
            if ci:
                entry["catalog_href"] = ci["href"]
                entry["catalog_title"] = ci["title"]
                entry["listed_date"] = ci["listed_date"]
                if ci.get("pubdate_from_path") and ci["listed_date"] and abs((dt.date.fromisoformat(ci["publication_date"]) - dt.date.fromisoformat(ci["listed_date"])).days) > 45:
                    merger.issue("info", f"{b['bulletin']}: ngày trong đường dẫn ({ci['publication_date']}) lệch ngày hiển thị trên danh mục ({ci['listed_date']}) > 45 ngày "
                                         "(bản tin tải lại); publication_date dùng ngày trong đường dẫn theo quy ước")
            if res["unreadable"]:
                entry["status"] = "unreadable"
                if b["period"] is None:
                    entry["status"] = "not_bulletin"
                    merger.issue("info", f"bỏ qua file không phải bản tin nhà đầu tư/không xác định được kỳ: {name}")
                else:
                    merger.issue("warn", f"bản tin không đọc được ({name}): " + "; ".join(res["notes"]))
            elif res.get("dup_of"):
                entry["status"] = "duplicate"
                entry["notes"] = (entry["notes"] + "; " if entry["notes"] else "") + "trùng kỳ với file khác (" + os.path.basename(res["dup_of"]) + "): vẫn nạp để đối chiếu"
            bulletins[bid] = entry
            for n in res["notes"]:
                if "khác tiêu đề" in n:
                    merger.issue("info", f"{b['bulletin']} ({name}): {n}")
            if res["unreadable"]:
                continue
            bul = {"bulletin": b["bulletin"], "period": b["period"], "publication_date": b.get("publication_date"), "source_url": b.get("source_url")}
            for o in res["obs"]:
                g = obs_to_group_values(o, o["period"])
                if not g:
                    continue
                grp, vals, unit, status, note = g
                if not vals and grp != "lng":
                    continue
                merger.apply(o["period"], grp, vals, unit, status, note, dict(bul, page=o["page"]))
            fields_seen = {o["field"] for o in res["obs"]}
            if b["kind"] == "month" and not res.get("annual") and not ({"supply", "pm"} & fields_seen) and b["period"] >= "2021-01":
                merger.issue("warn", f"{b['bulletin']}: không trích được số khả năng cấp khí/tiêu thụ khí (bố cục mới? cần kiểm tra thủ công): {b.get('source_url') or res['path']}")
            for ev in res["events"]:
                ev = dict(ev, bulletin=b["bulletin"], source_url=b.get("source_url"), bulletin_period=b["period"],
                          published=b.get("publication_date") or ev.get("published"))
                events.append(ev)
            merge_annual(annual, res, b)
        if args.from_dir and catalog:
            have_p = {r["bulletin"]["period"] for r in results if r["bulletin"]["period"] and not r["unreadable"]}
            cov_keys = {c["href"] for c in covered}
            for it in catalog:
                if it["title_period"] in have_p and it["href"] not in cov_keys:
                    covered.append({"href": it["href"], "title": it["title"], "period": it["title_period"]})
        # --- gop su kien trung (cung ngay/loai/trang thai; giu ban tin som nhat, ghi also_in) ---
        events.sort(key=lambda e: (e.get("bulletin_period") or "", e.get("published") or "", e.get("page") or 0))
        uniq, idx = [], {}
        for e in events:
            k = (e.get("date_occurred"), e.get("date_planned"), e["type"], e["status"])
            if k in idx:
                o = idx[k]
                if e["bulletin"] != o["bulletin"] and e["bulletin"] not in o.setdefault("also_in", []):
                    o["also_in"].append(e["bulletin"])
                continue
            e = dict(e)
            idx[k] = e
            uniq.append(e)
        events = sorted(uniq, key=lambda e: (e.get("date_occurred") or e.get("date_planned") or "9999", e["bulletin"]))
        doc = build_doc(merger, bulletins, events, issues, annual, covered)
        errs = validate_schema(doc)
        if errs:
            print("VALIDATE THAT BAI:\n  " + "\n  ".join(errs[:30]), file=sys.stderr)
            return 4
        if len(doc["records"]) < n_before:
            print(f"Số record giảm ({n_before} -> {len(doc['records'])}); không ghi.", file=sys.stderr)
            return 3
        if args.dry_run:
            print("dry-run: records", len(doc["records"]), "events", len(doc["events"]), "issues", len(doc["issues"]))
            return 0
        write_json(doc)
        print(f"Đã ghi {OUT_JSON}: {len(doc['records'])} record (trước: {n_before}), {len(doc['events'])} sự kiện, "
              f"{len(doc['issues'])} issue, {len(bulletins)} bản tin xử lý, {len(work)} bản tin mới trong lần chạy này.")
        return 0
    finally:
        if tmpdir:
            for fn in os.listdir(tmpdir):
                try:
                    os.remove(os.path.join(tmpdir, fn))
                except OSError:
                    pass
            try:
                os.rmdir(tmpdir)
            except OSError:
                pass


if __name__ == "__main__":
    try:
        sys.exit(run())
    except NetworkError as e:
        print("LOI MANG:", e, file=sys.stderr)
        sys.exit(2)
