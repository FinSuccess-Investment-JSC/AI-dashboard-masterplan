#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""SHP (Thuy dien Mien Nam) - san luong thuong pham + doanh thu phat dien theo thang.

Nguon: https://www.shp.vn/chuyen-muc/thong-tin-shp/san-luong-doanh-thu.aspx (?page=N, 6 bai/trang)
       https://www.shp.vn/thong-ke-san-luong-dien-va-doanh-thu-hang-nam.aspx (bang nam 2011-nay)
Ghi: data/hydro/shp.json (SCHEMA.md) + data/raw/hydro/shp/ (HTML goc).

Chay:  python scripts/hydro/fetch_shp.py            # incremental: lam moi trang danh sach 0-1, tai bai moi
       python scripts/hydro/fetch_shp.py --backfill # duyet toan bo phan trang
       python scripts/hydro/fetch_shp.py --offline  # chi parse lai du lieu goc da tai
       python scripts/hydro/fetch_shp.py --force    # tai lai ca bai chi tiet da co
Thoat: 0 ok | 2 loi nguon (giu nguyen json cu) | 3 loi validate schema.
Chi dung thu vien chuan.
"""
import argparse, datetime as dt, json, os, re, sys, time, urllib.request, urllib.error
from html import unescape

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RAW = os.path.join(ROOT, "data", "raw", "hydro", "shp")
OUT = os.path.join(ROOT, "data", "hydro", "shp.json")
BASE = "https://www.shp.vn"
LIST_URL = BASE + "/chuyen-muc/thong-tin-shp/san-luong-doanh-thu.aspx"
ANNUAL_URL = BASE + "/thong-ke-san-luong-dien-va-doanh-thu-hang-nam.aspx"
PLANT_PAGES = {"shp-da-siat": "/thong-tin-nha-may-da-siat.aspx", "shp-da-dang-2": "/thong-tin-nha-may-da-dang-2.aspx",
               "shp-da-mbri": "/thong-tin-nha-may-da-mbri.aspx"}
UA = "Mozilla/5.0 (compatible; hydro-monitor-data/1.0)"
DELAY = 1.2

PLANTS = [
    {"plant_id": "shp-da-siat", "name": "Đa Siat", "aliases": ["Da Siat", "ĐaSiat"], "owner_ticker": "SHP",
     "economic_ownership_pct": None, "installed_capacity_mw": 13.5, "capacity_source": "p1", "province": "Lâm Đồng",
     "river_basin": "Suối Đa Siat (nhánh sông Đồng Nai)", "cod": None, "status": "operating", "design_gwh_per_year": 60},
    {"plant_id": "shp-da-dang-2", "name": "Đa Dâng 2", "aliases": ["Da Dang 2"], "owner_ticker": "SHP",
     "economic_ownership_pct": None, "installed_capacity_mw": 34.0, "capacity_source": "p2", "province": "Lâm Đồng",
     "river_basin": "Sông Đa Dâng (sông Đồng Nai)", "cod": None, "status": "operating", "design_gwh_per_year": 152.11},
    {"plant_id": "shp-da-mbri", "name": "Đa M'bri", "aliases": ["Da M'bri", "Đa M’bri"], "owner_ticker": "SHP",
     "economic_ownership_pct": None, "installed_capacity_mw": 75.0, "capacity_source": "p3", "province": "Lâm Đồng",
     "river_basin": "Suối Đa M'bri (sông Đa Huoai, sông Đồng Nai)", "cod": None, "status": "operating", "design_gwh_per_year": 338.2},
    {"plant_id": "shp-total", "name": "Tổng 3 nhà máy SHP (dòng tổng hợp, KHÔNG cộng thêm vào tổng)", "aliases": [],
     "owner_ticker": "SHP", "economic_ownership_pct": None, "installed_capacity_mw": 122.5, "capacity_source": "p1",
     "province": "Lâm Đồng", "river_basin": "", "cod": None, "status": "operating", "aggregate": True},
]
PID = {"Đa Siat": "shp-da-siat", "Đa Dâng 2": "shp-da-dang-2", "Đa M'bri": "shp-da-mbri", "Tổng": "shp-total"}
CAP = {p["plant_id"]: p["installed_capacity_mw"] for p in PLANTS}


# ---------------------------------------------------------------- http
def http_get(url, retries=4, timeout=30):
    last = None
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "vi,en;q=0.5"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                data = r.read()
            time.sleep(DELAY)
            return data.decode("utf-8", errors="replace")
        except Exception as e:  # noqa
            last = e
            time.sleep(DELAY * (2 ** (i + 1)))
    raise RuntimeError("GET %s lỗi: %r" % (url, last))


def save(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def load(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


# ---------------------------------------------------------------- parse helpers
def strip(x):
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", "", x))).strip().replace("\xa0", " ")


def num(s, issues, ctx):
    """'9,348' -> 9.348 (dấu phẩy thập phân). '' -> None. Dấu chấm => nghi ngờ, ghi issue."""
    s = s.strip()
    if s in ("", "-"):
        return None
    if "." in s:
        issues.append({"level": "warn", "text": "%s: số có dấu chấm '%s', đọc dấu chấm là thập phân" % (ctx, s)})
        s = s.replace(",", "")
    else:
        s = s.replace(",", ".")
    s = s.replace("(", "-").replace(")", "")
    try:
        return float(s)
    except ValueError:
        issues.append({"level": "error", "text": "%s: không đọc được số '%s'" % (ctx, s)})
        return None


def table_rows(html):
    out = []
    for r in re.findall(r"<tr.*?</tr>", html, re.S):
        out.append([strip(x) for x in re.findall(r"<t[hd][^>]*>(.*?)</t[hd]>", r, re.S)])
    return out


def plant_of(label):
    l = label.replace("’", "'")
    if "Đa Siat" in l: return "Đa Siat"
    if "Đa Dâng" in l: return "Đa Dâng 2"
    if "M'bri" in l: return "Đa M'bri"
    if l.lower().startswith("tổng"): return "Tổng"
    return None


def parse_post(html, issues):
    m = re.search(r'lblTitle">(.*?)</span>', html, re.S)
    title = strip(m.group(1)) if m else ""
    tm = re.search(r"tháng\s+(\d{1,2})/(\d{4})", title)
    if not tm:
        raise ValueError("không đọc được tháng từ tiêu đề: %r" % title)
    mo, yr = int(tm.group(1)), int(tm.group(2))
    dm = re.search(r'lblDate">.*?(\d{2})/(\d{2})/(\d{4})', html)
    pub = "%s-%s-%s" % (dm.group(3), dm.group(2), dm.group(1)) if dm else None
    c = re.search(r'lblContent">(.*?)</article>', html, re.S)
    content = c.group(1) if c else html
    rows = table_rows(content)
    ctx = "%04d-%02d" % (yr, mo)
    # kiểm tra đầu bảng
    hdr = [r for r in rows if r and r[0].startswith("TT")]
    yh = re.findall(r"Năm (\d{4})", " ".join(hdr[0])) if hdr else []
    if yh != [str(yr - 1), str(yr)]:
        issues.append({"level": "error", "text": "%s: tiêu đề cột năm bất thường %s" % (ctx, yh)})
    mh = [r for r in rows if r and r[0].startswith("Tháng")]
    if mh and not all(("tháng %d" % mo) in x.lower() for x in mh[0][:2]):
        issues.append({"level": "error", "text": "%s: tiêu đề cột tháng khác tiêu đề bài: %s" % (ctx, mh[0][:2])})
    cur = None
    data = {}
    for r in rows:
        if len(r) >= 2 and r[0] in ("A", "B", "C", "D"):
            cur = plant_of(r[1])
            continue
        if cur is None or len(r) < 9:
            continue
        lab = r[1].lower()
        if "sản lượng" in lab:
            met, unit = "gen", r[2]
        elif "doanh thu" in lab:
            met, unit = "rev", r[2]
        else:
            continue
        vals = [num(x, issues, "%s %s %s" % (ctx, cur, met)) for x in r[3:7]]  # cùng kỳ T, cùng kỳ LK, T, LK
        data[(cur, met)] = {"unit": unit, "py_m": vals[0], "py_ytd": vals[1], "m": vals[2], "ytd": vals[3],
                            "raw": r[3:7]}
    for p in ("Đa Siat", "Đa Dâng 2", "Đa M'bri", "Tổng"):
        for met in ("gen", "rev"):
            if (p, met) not in data:
                issues.append({"level": "error", "text": "%s: thiếu dòng %s %s" % (ctx, p, met)})
    return {"year": yr, "month": mo, "title": title, "pub": pub, "data": data}


def parse_annual(html, issues):
    c = html[html.find("div_print"):] if "div_print" in html else html
    m = re.search(r"<table[^>]*>.*?</table>", c, re.S)
    rows = table_rows(m.group(0))
    out = {}
    key = None
    for r in rows:
        if len(r) == 7 and re.fullmatch(r"(\d{4}|\d{1,2}/\d{4})", r[0]):
            key, rest = r[0], r[1:]
        elif len(r) == 6 and key:
            rest = r
        else:
            continue
        met = "gen" if "sản lượng" in rest[0].lower() else "rev" if "doanh thu" in rest[0].lower() else None
        if not met:
            continue
        v = [num(x, issues, "annual %s %s" % (key, met)) for x in rest[2:6]]
        out[(key, met)] = {"unit": rest[1], "Đa Siat": v[0], "Đa Dâng 2": v[1], "Đa M'bri": v[2], "Tổng": v[3]}
    return out


# ---------------------------------------------------------------- fetch
def list_posts(html):
    items = re.findall(r'href="(/tin-tuc/(\d+)/[^"]+)"[^>]*>\s*(S[^<]{5,150})<', html)
    res = {}
    for href, pid, title in items:
        tm = re.search(r"tháng\s+(\d{1,2})/(\d{4})", unescape(title))
        if tm and "doanh thu phát điện" in unescape(title):
            res[pid] = (href, int(tm.group(2)), int(tm.group(1)))
    return res


def crawl_full(backfill, force):
    os.makedirs(RAW, exist_ok=True)
    found = {}
    page = 0
    while True:
        path = os.path.join(RAW, "list_p%02d.html" % page)
        must = backfill and not os.path.exists(path) or page <= 1 or force
        if os.path.exists(path) and not must:
            html = load(path)
        else:
            url = LIST_URL if page == 0 else "%s?page=%d" % (LIST_URL, page)
            html = http_get(url)
            save(path, html)
        items = list_posts(html)
        for pid, v in items.items():
            found[pid] = v
        if not items:
            break
        if not backfill and page >= 1:
            break
        page += 1
        if page > 60:
            break
    new = 0
    for pid, (href, yr, mo) in sorted(found.items(), key=lambda kv: (kv[1][1], kv[1][2])):
        path = os.path.join(RAW, "%04d-%02d_%s.html" % (yr, mo, pid))
        if os.path.exists(path) and not force:
            continue
        save(path, http_get(BASE + href))
        new += 1
    save(os.path.join(RAW, "annual.html"), http_get(ANNUAL_URL))
    for k, p in PLANT_PAGES.items():
        path = os.path.join(RAW, "plant_%s.html" % k)
        if not os.path.exists(path):
            save(path, http_get(BASE + p))
    return new


NO_RAW = os.environ.get("CI") == "1" or os.environ.get("HYDRO_NO_RAW") == "1"


def crawl_incremental(base):
    """Không cần data/raw: lấy trang danh sách 0-1, chỉ tải bài chưa có trong json hoặc 2 tháng gần nhất."""
    have = {s["source_id"] for s in base["sources"]}
    last = base.get("last_data_date") or ""
    cut = None
    if last:
        ly, lm = int(last[:4]), int(last[5:7])
        cut = (ly * 12 + lm - 1) - 1  # tháng cuối và tháng trước nó có thể được sửa
    found = {}
    for page in (0, 1):
        url = LIST_URL if page == 0 else "%s?page=%d" % (LIST_URL, page)
        html = http_get(url)
        if not NO_RAW:
            save(os.path.join(RAW, "list_p%02d.html" % page), html)
        found.update(list_posts(html))
    if not found:
        raise RuntimeError("trang danh sách không có bài nào (đổi cấu trúc?)")
    posts = {}
    for pid, (href, yr, mo) in sorted(found.items(), key=lambda kv: (kv[1][1], kv[1][2])):
        sid = "m%04d%02d" % (yr, mo)
        recent = cut is not None and (yr * 12 + mo - 1) >= cut
        if sid in have and not recent:
            continue
        html = http_get(BASE + href)
        if not NO_RAW:
            save(os.path.join(RAW, "%04d-%02d_%s.html" % (yr, mo, pid)), html)
        posts[(yr, mo)] = (pid, "%04d-%02d_%s.html" % (yr, mo, pid), html)
    ahtml = http_get(ANNUAL_URL)
    if not NO_RAW:
        save(os.path.join(RAW, "annual.html"), ahtml)
    return posts, ahtml


# ---------------------------------------------------------------- build
def eom(y, m):
    return (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1))


def r6(x):
    return None if x is None else round(x, 6)


def build(now, post_html, annual_html, base=None):
    """post_html: {(y,m): (pid, filename, html)}; base: json cũ để gộp (None = dựng lại từ post_html)."""
    issues, sources = [], []
    posts = {}
    for (y0, m0), (pid0, f, html) in sorted(post_html.items()):
        try:
            p = parse_post(html, issues)
        except Exception as e:  # noqa
            issues.append({"level": "error", "text": "%s: %r" % (f, e)})
            continue
        k = (p["year"], p["month"])
        if k in posts:
            issues.append({"level": "warn", "text": "trùng bài tháng %s: %s và %s" % (k, posts[k]["file"], f)})
        p["file"] = f
        p["pid"] = pid0
        posts[k] = p
    annual = parse_annual(annual_html, issues)
    sid = {"p1": "p1", }
    sources.append({"source_id": "list", "url": LIST_URL, "document": "Danh sách bài Sản lượng & doanh thu (phân trang ?page=N)",
                    "page": None, "extraction_method": "html_parser", "publication_date": None, "retrieved_at": now,
                    "raw_file": "data/raw/hydro/shp/list_pNN.html"})
    sources.append({"source_id": "annual", "url": ANNUAL_URL, "document": "Thống kê sản lượng điện & doanh thu theo từng năm",
                    "page": None, "extraction_method": "html_parser", "publication_date": None, "retrieved_at": now,
                    "raw_file": "data/raw/hydro/shp/annual.html"})
    for i, (k, pg) in enumerate(PLANT_PAGES.items(), 1):
        sources.append({"source_id": "p%d" % (4 - i if False else ["shp-da-siat", "shp-da-dang-2", "shp-da-mbri"].index(k) + 1),
                        "url": BASE + pg, "document": "Thông tin nhà máy (công suất lắp máy)", "page": None,
                        "extraction_method": "html_parser", "publication_date": None, "retrieved_at": now,
                        "raw_file": "data/raw/hydro/shp/plant_%s.html" % k})
    gen, rev = [], []
    for (y, m) in sorted(posts):
        p = posts[(y, m)]
        s = "m%04d%02d" % (y, m)
        sources.append({"source_id": s, "url": BASE + "/tin-tuc/" + p["pid"] + "/san-luong-dien-thuong-pham-va-doanh-thu-phat-dien.aspx",
                        "document": p["title"], "page": None, "extraction_method": "html_parser",
                        "publication_date": p["pub"], "retrieved_at": now, "raw_file": "data/raw/hydro/shp/" + p["file"]})
        ps, pe = dt.date(y, m, 1), eom(y, m)
        for pl in ("Đa Siat", "Đa Dâng 2", "Đa M'bri", "Tổng"):
            g, r = p["data"].get((pl, "gen")), p["data"].get((pl, "rev"))
            pid = PID[pl]
            if g and g["m"] is not None:
                gen.append({"plant_id": pid, "frequency": "month", "period_start": ps.isoformat(), "period_end": pe.isoformat(),
                            "generation_gwh": r6(g["m"]), "kind": "commercial", "status": "actual",
                            "mtd_gwh": None, "qtd_gwh": None, "ytd_gwh": r6(g["ytd"]), "plan_gwh": None, "qc_gwh": None,
                            "prev_year_gwh": r6(g["py_m"]), "prev_year_ytd_gwh": r6(g["py_ytd"]),
                            "orig_value": g["m"], "orig_unit": "triệu kWh" if "triệu" in g["unit"].lower() else g["unit"],
                            "source_id": s})
            if r and r["m"] is not None:
                f = lambda x: None if x is None else int(round(x * 1e9))
                rev.append({"plant_id": pid, "period_start": ps.isoformat(), "period_end": pe.isoformat(), "frequency": "month",
                            "revenue_vnd": f(r["m"]), "ytd_revenue_vnd": f(r["ytd"]),
                            "prev_year_revenue_vnd": f(r["py_m"]), "prev_year_ytd_revenue_vnd": f(r["py_ytd"]),
                            "definition": "Doanh thu phát điện theo bản tin SHP (không nêu rõ phạm vi)", "vat_basis": "không rõ",
                            "status": "actual", "orig_value": r["m"], "orig_unit": r["unit"], "source_id": s})
    # annual rows from annual page (năm trọn vẹn)
    for (key, met), v in sorted(annual.items()):
        if not re.fullmatch(r"\d{4}", key):
            continue
        y = int(key)
        for pl in ("Đa Siat", "Đa Dâng 2", "Đa M'bri", "Tổng"):
            x = v[pl]
            if x is None:
                continue
            if met == "gen":
                gen.append({"plant_id": PID[pl], "frequency": "year", "period_start": "%d-01-01" % y, "period_end": "%d-12-31" % y,
                            "generation_gwh": r6(x), "kind": "commercial", "status": "actual", "mtd_gwh": None, "qtd_gwh": None,
                            "ytd_gwh": None, "plan_gwh": None, "qc_gwh": None, "orig_value": x, "orig_unit": "triệu kWh",
                            "source_id": "annual"})
            else:
                rev.append({"plant_id": PID[pl], "period_start": "%d-01-01" % y, "period_end": "%d-12-31" % y, "frequency": "year",
                            "revenue_vnd": int(round(x * 1e9)), "definition": "Doanh thu phát điện theo bản tin SHP (không nêu rõ phạm vi)",
                            "vat_basis": "không rõ", "status": "actual", "orig_value": x, "orig_unit": "Tỷ đồng", "source_id": "annual"})

    if base:
        def mrg(old, new, kf):
            dd = {kf(x): x for x in old}
            dd.update({kf(x): x for x in new})
            return list(dd.values())
        kf = lambda x: (x["plant_id"], x["frequency"], x["period_start"])
        gen = mrg(base["generation"], gen, kf)
        rev = mrg(base["revenue"], rev, kf)
        sources = mrg(base["sources"], sources, lambda x: x["source_id"])
    srt = lambda x: (x["frequency"] != "month", x["period_start"], x["plant_id"])
    gen.sort(key=srt)
    rev.sort(key=srt)

    # ------------------------------------------------ validation
    TOL = 0.0015
    mo_gen = {(g["plant_id"], g["period_start"][:7]): g for g in gen if g["frequency"] == "month"}
    mo_rev = {(r["plant_id"], r["period_start"][:7]): r for r in rev if r["frequency"] == "month"}
    # 1) đủ tháng
    pm = sorted({(int(k[1][:4]), int(k[1][5:])) for k in mo_gen})
    ks = pm
    posts = set(pm)
    miss = []
    if ks:
        y, m = ks[0]
        while (y, m) <= ks[-1]:
            if (y, m) not in posts:
                miss.append("%04d-%02d" % (y, m))
            y, m = (y + 1, 1) if m == 12 else (y, m + 1)
    for x in miss:
        issues.append({"level": "warn", "text": "thiếu bài tháng %s" % x})
    # 2) tổng 3 NM = dòng tổng
    for ym in sorted({k[1] for k in mo_gen}):
        for tag, tab, fld in (("gen", mo_gen, "generation_gwh"), ("rev", mo_rev, "revenue_vnd")):
            parts = [tab.get((p, ym)) for p in ("shp-da-siat", "shp-da-dang-2", "shp-da-mbri")]
            tot = tab.get(("shp-total", ym))
            if tot and all(parts):
                sm = sum(p[fld] for p in parts)
                tol = TOL if tag == "gen" else 3e6
                if abs(sm - tot[fld]) > tol * (1 if tag == "gen" else 1) + (0 if tag == "gen" else 0):
                    issues.append({"level": "warn", "text": "%s %s: tổng 3 NM %s ≠ dòng tổng %s (%s)" % (
                        ym, tag, sm, tot[fld], "GWh" if tag == "gen" else "VND")})
    # 3) lũy kế: ytd(m) − ytd(m−1) = tháng ; tháng 1 ytd phải bằng tháng (nếu có)
    for (pid, ym), g in sorted(mo_gen.items()):
        y, m = int(ym[:4]), int(ym[5:])
        if g["ytd_gwh"] is None:
            if m != 1:
                issues.append({"level": "warn", "text": "%s %s: thiếu lũy kế sản lượng" % (ym, pid)})
            continue
        if m == 1:
            if abs(g["ytd_gwh"] - g["generation_gwh"]) > TOL:
                issues.append({"level": "warn", "text": "%s %s: lũy kế T1 ≠ tháng" % (ym, pid)})
            continue
        pv = mo_gen.get((pid, "%04d-%02d" % (y, m - 1)))
        if pv and pv["ytd_gwh"] is not None and abs(pv["ytd_gwh"] + g["generation_gwh"] - g["ytd_gwh"]) > TOL * 2:
            issues.append({"level": "warn", "text": "%s %s: lũy kế sản lượng lệch %.3f GWh so với (LK tháng trước + tháng)" % (
                ym, pid, g["ytd_gwh"] - pv["ytd_gwh"] - g["generation_gwh"])})
    for (pid, ym), r in sorted(mo_rev.items()):
        y, m = int(ym[:4]), int(ym[5:])
        if r["ytd_revenue_vnd"] is None:
            if m != 1:
                issues.append({"level": "warn", "text": "%s %s: thiếu lũy kế doanh thu" % (ym, pid)})
            continue
        if m == 1:
            continue
        pv = mo_rev.get((pid, "%04d-%02d" % (y, m - 1)))
        if pv and pv["ytd_revenue_vnd"] is not None:
            d = r["ytd_revenue_vnd"] - pv["ytd_revenue_vnd"] - r["revenue_vnd"]
            if abs(d) > 3e6:
                issues.append({"level": "warn", "text": "%s %s: lũy kế doanh thu lệch %.3f tỷ so với (LK tháng trước + tháng)" % (ym, pid, d / 1e9)})
    # 4) cùng kỳ năm sau = số công bố năm trước
    for (pid, ym), g in sorted(mo_gen.items()):
        y, m = int(ym[:4]), int(ym[5:])
        prev = mo_gen.get((pid, "%04d-%02d" % (y - 1, m)))
        if g["prev_year_gwh"] is not None and prev and abs(prev["generation_gwh"] - g["prev_year_gwh"]) > TOL:
            issues.append({"level": "warn", "text": "%s %s: 'cùng kỳ' %.3f ≠ số công bố tháng đó năm trước %.3f (bản tin gốc sửa số?)" % (
                ym, pid, g["prev_year_gwh"], prev["generation_gwh"])})
        if g["prev_year_ytd_gwh"] is not None and prev and prev["ytd_gwh"] is not None and abs(prev["ytd_gwh"] - g["prev_year_ytd_gwh"]) > TOL:
            issues.append({"level": "warn", "text": "%s %s: LK cùng kỳ %.3f ≠ LK công bố năm trước %.3f" % (
                ym, pid, g["prev_year_ytd_gwh"], prev["ytd_gwh"])})
    for (pid, ym), r in sorted(mo_rev.items()):
        y, m = int(ym[:4]), int(ym[5:])
        prev = mo_rev.get((pid, "%04d-%02d" % (y - 1, m)))
        if r["prev_year_revenue_vnd"] is not None and prev and abs(prev["revenue_vnd"] - r["prev_year_revenue_vnd"]) > 3e6:
            issues.append({"level": "warn", "text": "%s %s: doanh thu 'cùng kỳ' %.3f tỷ ≠ số công bố năm trước %.3f tỷ" % (
                ym, pid, r["prev_year_revenue_vnd"] / 1e9, prev["revenue_vnd"] / 1e9)})
    # 5) công suất ⇄ sản lượng
    for (pid, ym), g in mo_gen.items():
        y, m = int(ym[:4]), int(ym[5:])
        hrs = eom(y, m).day * 24
        cap = CAP[pid] * hrs / 1000
        if g["generation_gwh"] > cap:
            ex = g["generation_gwh"] / cap - 1
            issues.append({"level": "warn" if ex <= 0.06 else "error",
                           "text": "%s %s: %.3f GWh vượt công suất lắp máy×giờ %.3f GWh (+%.1f%%; giữ số gốc, cần xác minh công suất thực/quá tải)" % (ym, pid, g["generation_gwh"], cap, ex * 100)})
        elif g["generation_gwh"] > 0.95 * cap:
            issues.append({"level": "warn", "text": "%s %s: %.3f GWh > 95%% công suất×giờ (%.3f)" % (ym, pid, g["generation_gwh"], cap)})
        if g["generation_gwh"] == 0:
            issues.append({"level": "warn", "text": "%s %s: sản lượng = 0 (cần xác minh có phải chưa phát)" % (ym, pid)})
    # 6) năm: Σ12 tháng so với bảng năm
    for (key, met), v in sorted(annual.items()):
        if not re.fullmatch(r"\d{4}", key):
            continue
        y = int(key)
        for pl in ("Đa Siat", "Đa Dâng 2", "Đa M'bri", "Tổng"):
            pid = PID[pl]
            tab, fld = (mo_gen, "generation_gwh") if met == "gen" else (mo_rev, "revenue_vnd")
            ms = [tab.get((pid, "%04d-%02d" % (y, m))) for m in range(1, 13)]
            if all(ms) and v[pl] is not None:
                sm = sum(x[fld] for x in ms)
                cmp_ = v[pl] if met == "gen" else v[pl] * 1e9
                tol = 0.02 if met == "gen" else 20e6
                if abs(sm - cmp_) > tol:
                    issues.append({"level": "warn", "text": "năm %d %s %s: Σ12 tháng %.3f ≠ bảng năm %.3f %s" % (
                        y, pl, met, sm if met == "gen" else sm / 1e9, v[pl], "GWh" if met == "gen" else "tỷ")})
    # YTD 10/2026 hàng cuối bảng năm vs bài
    for key in [k for k in {k for k, _ in annual} if "/" in k]:
        mm, yy = key.split("/")
        for met in ("gen", "rev"):
            for pl in ("Đa Siat", "Đa Dâng 2", "Đa M'bri", "Tổng"):
                row = annual.get((key, met))
                if not row or row[pl] is None:
                    continue
                if met == "gen":
                    g = mo_gen.get((PID[pl], "%s-%02d" % (yy, int(mm))))
                    if g and g["ytd_gwh"] is not None and abs(g["ytd_gwh"] - row[pl]) > TOL:
                        issues.append({"level": "warn", "text": "bảng năm %s %s gen LK %.3f ≠ bài %.3f" % (key, pl, row[pl], g["ytd_gwh"])})
                else:
                    r = mo_rev.get((PID[pl], "%s-%02d" % (yy, int(mm))))
                    if r and r["ytd_revenue_vnd"] is not None and abs(r["ytd_revenue_vnd"] - row[pl] * 1e9) > 3e6:
                        issues.append({"level": "warn", "text": "bảng năm %s %s rev LK %.3f ≠ bài %.3f" % (key, pl, row[pl], r["ytd_revenue_vnd"] / 1e9)})

    # ------------------------------------------------ giá bán bình quân (tính toán)
    avg = []

    def price(pid, frequency, label, start, end, months):
        gs = [mo_gen.get((pid, x)) for x in months]
        rs = [mo_rev.get((pid, x)) for x in months]
        if not all(gs) or not all(rs):
            return
        G = sum(g["generation_gwh"] for g in gs)
        R = sum(r["revenue_vnd"] for r in rs)
        avg.append({"plant_id": pid, "frequency": frequency, "period": label, "period_start": start, "period_end": end,
                    "n_months": len(months), "revenue_vnd": R, "generation_gwh": r6(G),
                    "avg_price_vnd_per_kwh": round(R / (G * 1e6), 1) if G > 0 else None,
                    "status": "calculated"})

    yms = sorted({k[1] for k in mo_gen})
    for pid in [p["plant_id"] for p in PLANTS]:
        for ym in yms:
            y, m = int(ym[:4]), int(ym[5:])
            price(pid, "month", ym, "%s-01" % ym, eom(y, m).isoformat(), [ym])
        for y in sorted({int(x[:4]) for x in yms}):
            for q in range(1, 5):
                ms = ["%04d-%02d" % (y, mm) for mm in range(3 * q - 2, 3 * q + 1)]
                price(pid, "quarter", "%dQ%d" % (y, q), "%d-%02d-01" % (y, 3 * q - 2), eom(y, 3 * q).isoformat(), ms)
            price(pid, "year", str(y), "%d-01-01" % y, "%d-12-31" % y, ["%04d-%02d" % (y, mm) for mm in range(1, 13)])
    # giá bán từ bảng năm (2011–2020 chưa có bài tháng)
    have_y = {(a["plant_id"], a["period"]) for a in avg if a["frequency"] == "year"}
    for key in sorted({k for k, _ in annual if re.fullmatch(r"\d{4}", k)}):
        gv, rv = annual.get((key, "gen")), annual.get((key, "rev"))
        if not gv or not rv:
            continue
        for pl in ("Đa Siat", "Đa Dâng 2", "Đa M'bri", "Tổng"):
            if (PID[pl], key) in have_y or gv[pl] is None or rv[pl] is None or gv[pl] <= 0:
                continue
            avg.append({"plant_id": PID[pl], "frequency": "year", "period": key, "period_start": key + "-01-01",
                        "period_end": key + "-12-31", "n_months": None, "revenue_vnd": int(round(rv[pl] * 1e9)),
                        "generation_gwh": gv[pl], "avg_price_vnd_per_kwh": round(rv[pl] * 1e9 / (gv[pl] * 1e6), 1),
                        "status": "calculated_from_annual_table"})
    # nội dung phụ: khoảng giá bất thường
    for a in avg:
        if a["frequency"] == "month" and a["avg_price_vnd_per_kwh"] and not (400 <= a["avg_price_vnd_per_kwh"] <= 3000):
            issues.append({"level": "warn", "text": "giá bình quân tháng %s %s = %.0f đ/kWh ngoài khoảng 400–3.000 (cần xác minh)" % (
                a["period"], a["plant_id"], a["avg_price_vnd_per_kwh"])})

    # ------------------------------------------------ coverage
    coverage = []
    for pid in [p["plant_id"] for p in PLANTS]:
        ms = sorted(k[1] for k in mo_gen if k[0] == pid)
        if ms:
            coverage.append({"plant_id": pid, "frequency": "month", "first": ms[0], "last": ms[-1], "n_obs": len(ms),
                             "missing_periods": miss})
        ys = sorted(int(g["period_start"][:4]) for g in gen if g["plant_id"] == pid and g["frequency"] == "year")
        if ys:
            coverage.append({"plant_id": pid, "frequency": "year", "first": str(ys[0]), "last": str(ys[-1]), "n_obs": len(ys),
                             "missing_periods": [str(y) for y in range(ys[0], ys[-1] + 1) if y not in ys]})
    issues[0:0] = [
        {"level": "info", "text": "Đơn vị gốc: sản lượng 'Triệu Kwh' (= GWh, hệ số 1), doanh thu 'Tỷ đồng' (×1e9 → VND). Số dùng dấu phẩy thập phân."},
        {"level": "info", "text": "Trường mở rộng ngoài SCHEMA: generation.prev_year_gwh/prev_year_ytd_gwh (cùng kỳ, lũy kế cùng kỳ); "
                                  "revenue.ytd_revenue_vnd/prev_year_revenue_vnd/prev_year_ytd_revenue_vnd; bảng avg_price (tính toán); plants.design_gwh_per_year; plants.aggregate."},
        {"level": "info", "text": "plant_id 'shp-total' là dòng 'Tổng các nhà máy' do SHP công bố (aggregate=true) — không cộng thêm khi tổng hợp; đã đối chiếu = Σ 3 nhà máy."},
        {"level": "info", "text": "Sản lượng là 'thương phẩm' (kind=commercial); bản tin không công bố sản lượng phát, kế hoạch sản lượng/doanh thu, thủy văn hay Qc → không có bảng plan/hydrology."},
        {"level": "info", "text": "Bài 01–04/2021 (và 05–10/2021 đăng cùng ngày 04/12/2021) không có số năm 2020 (cột cùng kỳ trống); tháng 1 không có lũy kế (để null, bằng chính tháng)."},
        {"level": "info", "text": "Lịch sử theo tháng: 01/2021→hiện tại. Trước 2021 chỉ có bảng NĂM 2011–2025 (Đa M'bri vận hành từ 2014; 2011–2013 để trống, không coi là 0). Không có số tháng trước 2021 trên website."},
        {"level": "info", "text": "avg_price = doanh thu (VND) / sản lượng thương phẩm (kWh) của cùng kỳ; quý/năm = Σ doanh thu / Σ sản lượng các tháng (chỉ khi đủ tháng); dòng tổng = tổng doanh thu / tổng sản lượng, không phải bình quân giá các nhà máy."},
        {"level": "warn", "text": "Nghi lỗi nhập liệu của nguồn: bài 03/2022 ghi 'cùng kỳ' Đa M'bri sản lượng T3/2021 = '886' (đúng ra 0,886; bài 03/2021 công bố 0,886); bài 06/2022 dòng Tổng sản lượng tháng = 62,292 trùng số T6/2021 nhưng Σ3 nhà máy = 62,128 (và bài 06/2021 ghi tổng 62,292 vs Σ 60,692). Giữ nguyên số gốc."},
        {"level": "warn", "text": "Giá bình quân Đa Siat tháng 3–4 hằng năm ~2.600–2.850 đ/kWh (cao bất thường so với ~1.190 bình quân năm): sản lượng mùa khô thấp nhưng doanh thu vẫn cao, có thể gồm khoản không theo sản lượng (vd. công suất) – chưa xác minh được."},
        {"level": "warn", "text": "Phạm vi doanh thu: nguồn chỉ ghi 'Doanh thu phát điện', không nói rõ gồm/không VAT hay ngoài phát điện → vat_basis='không rõ'. Xem ghi chú đối chiếu BCTC ở báo cáo."},
    ]
    return {
        "schema": 1, "source": "shp", "tickers": ["SHP"], "retrieved_at": now,
        "last_data_date": max([g["period_end"] for g in gen if g["frequency"] == "month"] or [""]),
        "plants": PLANTS, "generation": gen, "hydrology": [], "revenue": rev, "plan": [],
        "avg_price": avg, "sources": sources, "coverage": coverage, "issues": issues,
    }


def check_schema(d):
    for k in ("schema", "source", "tickers", "retrieved_at", "last_data_date", "plants", "generation", "hydrology",
              "revenue", "plan", "sources", "coverage", "issues"):
        assert k in d, "thiếu khóa " + k
    ids = {p["plant_id"] for p in d["plants"]}
    sids = {s["source_id"] for s in d["sources"]}
    for g in d["generation"]:
        assert g["plant_id"] in ids and g["source_id"] in sids and g["frequency"] in ("day", "month", "quarter", "year")
        assert g["generation_gwh"] is not None and g["kind"] in ("generated", "commercial")
        assert g["orig_value"] is not None and g["orig_unit"]
    for r in d["revenue"]:
        assert r["plant_id"] in ids and r["source_id"] in sids and r["revenue_vnd"] is not None and r["vat_basis"]
    assert d["generation"], "không có quan sát"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--backfill", action="store_true")
    ap.add_argument("--offline", action="store_true")
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    base = None
    if os.path.exists(OUT):
        base = json.load(open(OUT, encoding="utf-8"))
    incremental = not a.backfill and not a.offline and base is not None
    try:
        if incremental:
            ph, ah = crawl_incremental(base)
            print("incremental: tải %d bài (mới/gần đây): %s" % (len(ph), sorted(ph)))
        else:
            if not a.offline:
                n = crawl_full(a.backfill, a.force)
                print("bài chi tiết mới tải: %d" % n)
            files = sorted(f for f in os.listdir(RAW) if re.match(r"\d{4}-\d{2}_\d+\.html$", f))
            ph = {}
            for f in files:
                m = re.match(r"(\d{4})-(\d{2})_(\d+)\.html$", f)
                ph[(int(m.group(1)), int(m.group(2)))] = (m.group(3), f, load(os.path.join(RAW, f)))
            ah = load(os.path.join(RAW, "annual.html"))
            base = None
    except Exception as e:  # noqa
        print("LỖI nguồn, giữ nguyên dữ liệu cũ:", e, file=sys.stderr)
        return 2
    now = dt.datetime.now(dt.timezone(dt.timedelta(hours=7))).isoformat(timespec="seconds")
    oldbase = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else None
    d = build(now, ph, ah, base)
    try:
        check_schema(d)
    except AssertionError as e:
        print("LỖI schema:", e, file=sys.stderr)
        return 3
    if oldbase:
        if len(d["generation"]) < len(oldbase["generation"]) or len(d["revenue"]) < len(oldbase["revenue"]):
            print("LỖI: số dòng giảm (gen %d→%d, rev %d→%d), không ghi đè" % (
                len(oldbase["generation"]), len(d["generation"]), len(oldbase["revenue"]), len(d["revenue"])), file=sys.stderr)
            return 3
    tmp = OUT + ".tmp"
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
    os.replace(tmp, OUT)
    c = {}
    for i in d["issues"]:
        c[i["level"]] = c.get(i["level"], 0) + 1
    print("ghi %s | gen=%d rev=%d avg=%d | issues %s | last=%s" % (OUT, len(d["generation"]), len(d["revenue"]), len(d["avg_price"]), c, d["last_data_date"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
