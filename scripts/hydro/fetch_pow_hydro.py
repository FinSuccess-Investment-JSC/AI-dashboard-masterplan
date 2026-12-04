#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Nguồn pow_hydro: thủy điện thuộc PV Power (POW) - Hủa Na (HNA), Đakđrinh (DHC), Nậm Nơn (qua HNA).

Nguồn: thông cáo nhà đầu tư (PDF) tháng / quý / 6T / 9T / năm trên pvpower.vn
(tag "Thông tin/Tài liệu cổ đông"), báo cáo thường niên (quyền sở hữu, doanh thu kế toán).
Đối chiếu: workbook POW-Fisc.xlsx sheet "Volume tracking" của người dùng (nếu có trên máy).

Cách dùng:
  python scripts/hydro/fetch_pow_hydro.py [--backfill] [--offline] [--no-xlsx]
    mặc định: quét vài trang đầu của thẻ để tìm thông cáo mới (incremental), tải PDF còn thiếu, dựng lại JSON
    --backfill: quét toàn bộ các trang của thẻ (lịch sử từ 2018)
    --offline : chỉ phân tích PDF đã có trong data/raw/hydro/pow_hydro/
Nếu nguồn lỗi tạm thời, giữ nguyên data/hydro/pow_hydro.json cũ và thoát mã 2.
"""
import argparse
import datetime as dt
import json
import os
import re
import sys
import time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RAW = os.path.join(ROOT, "data", "raw", "hydro", "pow_hydro")
OUT = os.path.join(ROOT, "data", "hydro", "pow_hydro.json")
BASE = "https://pvpower.vn"
TAG = "thong-tin-tai-lieu-co-dong-20"
UA = {"User-Agent": "Mozilla/5.0 (compatible; research-bot; public-data)"}
XLSX = r"C:/Users/bomap/OneDrive/FISC_Research/Báo cáo cổ phiếu/Nhóm ngành điện/POW + NT2/POW-Fisc.xlsx"

# --------------------------------------------------------------------------- HTTP
def _get(url, binary=False, tries=3, timeout=60):
    import requests
    last = None
    for i in range(tries):
        try:
            # 302 tự trỏ về chính nó nhưng vẫn trả thân trang -> không theo redirect
            r = requests.get(url, headers=UA, timeout=timeout, allow_redirects=False)
            if r.status_code in (200, 301, 302) and (r.text if not binary else r.content):
                return r.content if binary else r.text
            last = "HTTP %s" % r.status_code
        except Exception as e:  # noqa
            last = repr(e)
        time.sleep(2 * (i + 1))
    raise RuntimeError("GET %s: %s" % (url, last))


# --------------------------------------------------------------------------- discovery
LEGACY_COLLIDE = ("thong-cao-thang-7-tv.pdf", "thong-cao-thang-10-tv.pdf")
BULLETIN_RE = re.compile(r"thong-cao-(nha-dau-tu|tinh-hinh-s|ndt)|thong-cao-tinh-hinh-sxkd")


def load_index():
    p = os.path.join(RAW, "_index.json")
    if os.path.exists(p):
        return json.load(open(p, encoding="utf-8"))
    idx = {"posts": {}}
    # khởi tạo từ file tạm (_manifest.json / _posts.json) nếu có
    mp = os.path.join(RAW, "_manifest.json")
    if os.path.exists(mp):
        for k, v in json.load(open(mp, encoding="utf-8")).items():
            if BULLETIN_RE.search(k):
                idx["posts"][k] = v
    pp = os.path.join(RAW, "_posts.json")
    if os.path.exists(pp):
        for k in json.load(open(pp, encoding="utf-8")):
            if BULLETIN_RE.search(k):
                idx["posts"].setdefault(k, None)
    return idx


def save_index(idx):
    json.dump(idx, open(os.path.join(RAW, "_index.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)


def discover(idx, backfill):
    known = set(idx["posts"])
    max_pages = 80 if backfill else 4
    for p in range(0, max_pages):
        u = "%s/vi/tag/%s.htm" % (BASE, TAG) if p == 0 else "%s/vi/tag/%s/page-%d" % (BASE, TAG, p)
        html = _get(u)
        links = set(re.findall(r'href="(/vi/post/[^"]+)"', html))
        bl = {l for l in links if BULLETIN_RE.search(l)}
        new = bl - known
        for l in bl:
            idx["posts"].setdefault(l, None)
        known |= bl
        print("  tag page %d: %d bulletin links, %d new" % (p, len(bl), len(new)))
        if not links:
            break
        if not backfill and p >= 2 and not new:
            break
        time.sleep(1)


def local_name(u):
    """Tên file cục bộ duy nhất: thư mục uploads/YYYY/MM/ được ghép vào tên (có hai file trùng tên khác năm)."""
    m = re.search(r"/uploads/(\d{4})/(\d{2})/([^/]+)$", u)
    if m:
        return "%s-%s_%s" % (m.group(1), m.group(2), m.group(3))
    return os.path.basename(u)


def fetch_pdfs(idx):
    os.makedirs(RAW, exist_ok=True)
    for post in sorted(idx["posts"]):
        pdfs = idx["posts"][post]
        if pdfs is None:
            html = _get(BASE + post)
            pdfs = sorted(set(re.findall(r'(?:href|src)="([^"]*\.pdf)"', html)))
            idx["posts"][post] = pdfs
            time.sleep(1)
        for u in pdfs:
            fn = local_name(u)
            fp = os.path.join(RAW, fn)
            legacy = os.path.join(RAW, os.path.basename(u))
            if not os.path.exists(fp) and fn != os.path.basename(u) and os.path.exists(legacy) and os.path.basename(u) not in LEGACY_COLLIDE:
                os.rename(legacy, fp)  # chuyển tên file tải trước đây
            if os.path.exists(fp):
                continue
            data = _get(BASE + u if u.startswith("/") else u, binary=True, timeout=120)
            if data[:4] != b"%PDF":
                print("  !! không phải PDF:", u)
                continue
            open(fp, "wb").write(data)
            print("  tải", fn)
            time.sleep(1)
        save_index(idx)


# --------------------------------------------------------------------------- period from slug
def slug_period(post):
    """Trả về (kind, year, month_or_n) từ slug bài đăng."""
    s = post.split("/")[-1].rsplit("-", 1)[0]  # bỏ id
    m = re.search(r"(\d+)-thang-dau-nam-(\d{4})", s) or re.search(r"(\d+)-thang-dau-nam", s)
    y = re.findall(r"20\d\d", s)
    if m and ("thang-dau" in s):
        n = int(m.group(1))
        yy = int(m.group(2)) if m.lastindex and m.lastindex >= 2 else int(y[0])
        return ("ytd", yy, n)
    if "thang-dau-nam" in s:
        mm = re.search(r"(\d+)-thang-dau", s)
        n = int(mm.group(1)) if mm else None
        return ("ytd", int(y[0]), n) if n else (None, None, None)
    m = re.search(r"quy-(\d+|i)\b", s)
    if m and "ke-hoach-quy" not in s.split("quy-")[0]:
        q = {"i": 1}.get(m.group(1)) or int(m.group(1))
        return ("quarter", int(y[0]), q)
    if re.search(r"nha-dau-tu-nam-20\d\d|san-xuat-kinh-doanh-nam-20\d\d|sxkd-nam-20\d\d", s):
        return ("year", int(y[0]), None)
    m = re.search(r"thang-(\d{1,2})", s)
    if m and y:
        mo = int(m.group(1))
        mm = re.search(r"thang-%s(?:-nam)?-(\d{4})" % m.group(1), s)
        year = int(mm.group(1)) if mm else int(y[0])
        return ("month", year, mo)
    return (None, None, None)


# --------------------------------------------------------------------------- number parsing
NUM_RE = re.compile(r"^-?\d{1,3}(?:\.\d{3})*(?:,\d+)?$|^-?\d+(?:,\d+)?$")


def parse_num(tok, allow_thousand_comma=False):
    """Số kiểu Việt Nam: '1.194,0' -> 1194.0 ; '492' -> 492 ; '0,4' -> 0.4. Dấu '-' đơn lẻ -> None."""
    t = tok.strip()
    if t in ("-", "–", "—", ""):
        return None
    if allow_thousand_comma and re.match(r"^\d{1,3}(,\d{3})+$", t):
        return float(t.replace(",", ""))
    if re.match(r"^\d{1,3}(\.\d{3})+(,\d+)?$", t):
        return float(t.replace(".", "").replace(",", "."))
    if re.match(r"^\d+(,\d+)?$", t):
        return float(t.replace(",", "."))
    if re.match(r"^\d+\.\d+$", t):
        return float(t)
    return None


def is_num(tok):
    return tok.strip() in ("-", "–") or parse_num(tok, True) is not None


# --------------------------------------------------------------------------- PDF row extraction
ENT = {
    "hua_na": ("pow-hua-na", "Hủa Na"),
    "dakdrinh": ("pow-dakdrinh", "Đakđrinh"),
    "nam_non": ("pow-nam-non", "Nậm Nơn"),
}
PLANT_KEYS = [
    ("hua_na", re.compile(r"^(Hủa|HỦA|Hua)$")),
    ("dakdrinh", re.compile(r"^(Đakđrinh|Đăkđrinh|ĐAKĐRINH|Dakdrinh|Đakdrinh|ĐĂKĐRINH)$")),
    ("nam_non", re.compile(r"^(Nậm|NẬM)$")),
    ("other", re.compile(r"^(Mau|Áng|Trạch|ĐLDK|NLTT|Mau1&2|Cà|Tĩnh|Vũng|Nhơn|NhơnTrạch)$")),
]


def visual_lines(page):
    ws = [w for w in page.get_text("words") if w[4].strip()]
    ws.sort(key=lambda w: ((w[1] + w[3]) / 2, w[0]))
    lines = []
    for w in ws:
        yc = (w[1] + w[3]) / 2
        if lines and abs(lines[-1]["y"] - yc) <= 4.5:
            lines[-1]["w"].append(w)
            n = len(lines[-1]["w"])
            lines[-1]["y"] = (lines[-1]["y"] * (n - 1) + yc) / n
        else:
            lines.append({"y": yc, "w": [w]})
    for l in lines:
        l["w"].sort(key=lambda w: w[0])
    return lines


def plant_rows(page, max_dy=17):
    """{plant: [row,...]} ; row = list of numeric words; gán dòng số cho nhãn nhà máy gần nhất theo trục y."""
    lines = visual_lines(page)
    anchors = []
    for l in lines:
        for w in l["w"]:
            for key, rx in PLANT_KEYS:
                if rx.match(w[4]):
                    anchors.append((key, l["y"], l))
                    break
    rows = {}
    for l in lines:
        nums = [w for w in l["w"] if is_num(w[4])]
        if not nums:
            continue
        best = None
        for a in anchors:
            dy = abs(a[1] - l["y"])
            if dy <= max_dy and (best is None or dy < best[0]):
                best = (dy, a)
        if not best:
            continue
        key, ay, aline = best[1]
        right = 0
        for ii, w in enumerate(aline["w"]):
            if any(rx.match(w[4]) for k2, rx in PLANT_KEYS if k2 == key):
                right = w[2]
                if key in ("hua_na", "nam_non") and ii + 1 < len(aline["w"]) and re.match(r"^(Na|NA|Nơn|NƠN)$", aline["w"][ii + 1][4]):
                    right = aline["w"][ii + 1][2]
                break
        sel = [w for w in nums if w[0] > right - 2]
        if not sel:
            continue
        rows.setdefault(key, []).append((l["y"], sel))
    return rows


def align_rows(rows):
    """Gán số vào cột theo cụm cạnh phải (x1) trên cả trang. Trả (hydro_rows_aligned, centers)."""
    xs = sorted(w[2] for rs in rows.values() for _, r in rs for w in r)
    cols = []
    for x in xs:
        if cols and x - cols[-1][-1] <= 22:
            cols[-1].append(x)
        else:
            cols.append([x])
    centers = [sum(c) / len(c) for c in cols]
    out = {}
    for pl, rs in rows.items():
        if pl == "other":
            continue
        out[pl] = []
        for y, r in sorted(rs):
            merged = [None] * len(centers)
            for w in r:
                j = min(range(len(centers)), key=lambda k: abs(centers[k] - w[2]))
                if merged[j] is None:
                    merged[j] = w[4]
            out[pl].append(merged)
    # bỏ cột không có số nào của nhà máy thủy điện
    keep = [j for j in range(len(centers)) if any(r[j] is not None for rs in out.values() for r in rs)]
    for pl in out:
        out[pl] = [[r[j] for j in keep] for r in out[pl]]
    return out, [centers[j] for j in keep]


def header_roles(page, centers):
    """Xác định thứ tự cột gen/qc/rev/price của bảng thị trường điện theo thứ tự từ khóa tiêu đề từ trái sang phải."""
    ws = page.get_text("words")
    ev = []
    for i, w in enumerate(ws):
        t = w[4]
        xc = (w[0] + w[2]) / 2
        ctx = " ".join(x[4] for x in ws[i:i + 7])
        if t in ("Sản", "SẢN") and i + 1 < len(ws) and ws[i + 1][4] in ("lượng", "LƯỢNG"):
            near = " ".join(x[4] for x in ws[i:i + 6])
            if re.search(r"hợp|Qc", near):
                ev.append((xc, "qc", w[1]))
            else:
                ev.append((xc, "gen", w[1]))
        elif t in ("Doanh",) and re.search(r"thu", ctx):
            ev.append((xc, "rev", w[1]))
        elif t in ("Giá",) and "bán" in ctx:
            ev.append((xc, "price", w[1]))
    qy = [e[2] for e in ev if e[1] == "qc"]
    if qy:
        ev = [e for e in ev if abs(e[2] - qy[0]) < 60]
    ev = [(a, b) for a, b, c in ev]
    # chỉ giữ phần tử đầu tiên cho từng vai trò, xếp theo x
    seen = {}
    for xc, r in sorted(ev):
        seen.setdefault(r, xc)
    order = [r for r, _ in sorted(seen.items(), key=lambda kv: kv[1])]
    n = len(centers)
    if n == 4 and set(order) == {"gen", "qc", "rev", "price"}:
        return {j: order[j] for j in range(4)}
    if n == 3 and set(order) >= {"gen", "qc", "rev"}:
        o3 = [r for r in order if r != "price"]
        return {j: o3[j] for j in range(3)}
    base = ["gen", "qc", "rev", "price"]
    return {j: base[j] for j in range(min(n, 4))}


# --------------------------------------------------------------------------- charts
def _label_instances(words):
    """Các nhãn nhà máy thủy điện (chart) trong trang: [{key, scope, xc, y0, y1}]."""
    ents = []
    for i, w in enumerate(words):
        t = w[4]
        key = None
        scope = "plant"
        span = [w]
        if re.match(r"^(Hủa|HỦA)$", t):
            key = "hua_na"
            nxt = words[i + 1] if i + 1 < len(words) else None
            if nxt and nxt[4] in ("Na", "NA"):
                span = [w, nxt]
                if i + 4 < len(words) and words[i + 2][4] == "&" and re.match(r"^(Nậm|NẬM)$", words[i + 3][4]):
                    scope = "hua_na+nam_non"
                    span = words[i:i + 5]
        elif re.match(r"^(Đakđrinh|ĐAKĐRINH|Đăkđrinh)$", t):
            key = "dakdrinh"
        elif re.match(r"^(Nậm|NẬM)$", t) and not (i > 0 and words[i - 1][4] == "&"):
            key = "nam_non"
            if i + 1 < len(words) and words[i + 1][4] in ("Nơn", "NƠN"):
                span = [w, words[i + 1]]
        elif t == "HHC":
            key, scope = "hua_na", "company_hhc"
        elif t == "DHC":
            key, scope = "dakdrinh", "company_dhc"
        if key:
            ents.append({"key": key, "scope": scope, "xc": sum((x[0] + x[2]) / 2 for x in span) / len(span),
                         "y0": min(x[1] for x in span), "y1": max(x[3] for x in span), "x1": max(x[2] for x in span)})
    return ents


def parse_charts(page):
    """Biểu đồ cột (Kế hoạch tháng | Thực hiện tháng | Lũy kế): gom 3 cột số ngay phía trên nhãn trục hoành theo vị trí x.
    Hai biểu đồ (sản lượng / doanh thu) xếp trên-dưới: biểu đồ trên = nhóm nhãn có y nhỏ hơn."""
    words = page.get_text("words")
    # tiêu đề (chữ xoay): lấy thứ tự trên-dưới của SẢN LƯỢNG và DOANH THU
    titles = []
    for i, w in enumerate(words[:-1]):
        nx = words[i + 1]
        if w[4] in ("SẢN",) and nx[4] == "LƯỢNG":
            titles.append(("gen", (w[1] + w[3]) / 2))
        if w[4] in ("DOANH",) and nx[4] == "THU":
            titles.append(("rev", (w[1] + w[3]) / 2))
    if not titles:
        for i, w in enumerate(words[:-1]):
            nx = words[i + 1]
            if w[4] in ("Sản",) and nx[4] == "lượng" and w[0] < 80:
                titles.append(("gen", (w[1] + w[3]) / 2))
            if w[4] in ("Doanh",) and nx[4] == "thu" and w[0] < 80:
                titles.append(("rev", (w[1] + w[3]) / 2))
    if not titles:
        return []
    titles.sort(key=lambda t: t[1])
    metrics = []
    for m, _ in titles:
        if m not in metrics:
            metrics.append(m)
    ents = _label_instances(words)
    # loại nhãn nằm ở bảng (có >=2 số ngay bên phải cùng dòng)
    keep = []
    for e in ents:
        ymid = (e["y0"] + e["y1"]) / 2
        right = [w for w in words if is_num(w[4]) and w[0] > e["x1"] + 5 and abs((w[1] + w[3]) / 2 - ymid) < 9 and w[4] != "-"]
        if len(right) >= 2:
            continue
        keep.append(e)
    ents = keep
    if not ents:
        return []
    # nhãn khác (mốc để ước bước cột)
    other = [((w[0] + w[2]) / 2, w[1]) for w in words if re.match(r"^(Mau|Áng|Trạch|ĐLDK|NLTT|Cà|Vũng|Nhơn|Mau1&2)$", w[4])]
    # tách nhóm theo y: các nhãn có y gần nhau thuộc cùng một biểu đồ
    ents.sort(key=lambda e: e["y0"])
    bands = []
    for e in ents:
        if bands and abs(bands[-1][0]["y0"] - e["y0"]) < 45:
            bands[-1].append(e)
        else:
            bands.append([e])
    out = []
    if len(bands) == len(metrics):
        pass
    elif len(bands) > len(metrics):
        bands = bands[-len(metrics):] if len(metrics) else bands
    for bi, band in enumerate(bands):
        if bi >= len(metrics):
            break
        metric = metrics[bi]
        ytop_label = min(e["y0"] for e in band)
        ylo = 0 if bi == 0 else (bands[bi - 1][0]["y1"] + 2)
        xs = sorted([e["xc"] for e in band] + [x for x, y in other if abs(y - ytop_label) < 28])
        xs = sorted(set(round(x) for x in xs))
        gaps = [b - a for a, b in zip(xs, xs[1:]) if b - a > 25]
        pitch = sorted(gaps)[len(gaps) // 2] if gaps else 90
        for e in band:
            cand = [w for w in words if is_num(w[4]) and ylo < w[1] and w[3] < e["y0"] - 0.5 and w[0] > 90 - 0 and w[4] != ""]
            cand.sort(key=lambda w: abs((w[0] + w[2]) / 2 - e["xc"]))
            trio = cand[:3]
            if len(trio) < 3 or any(abs((w[0] + w[2]) / 2 - e["xc"]) > 0.62 * pitch for w in trio):
                continue
            trio.sort(key=lambda w: w[0])
            vals = [parse_num(w[4], True) for w in trio]
            out.append({"metric": metric, "entity": e["key"], "scope": e["scope"], "plan": vals[0], "actual": vals[1],
                        "ytd": vals[2], "raw": [w[4] for w in trio], "page": page.number + 1})
    return out


# --------------------------------------------------------------------------- doc parser
def classify_page(txt):
    t = txt.replace(chr(10), " ")
    I = re.I
    flags = set()
    has_hydro = re.search(r"Hủa|Đakđrinh|Đăkđrinh|Dakdrinh", t, I)
    if has_hydro and re.search(r"Sản\s*lượng\s*(phát|điện)", t, I) and re.search(r"hợp\s*đồng", t, I) and re.search(r"tạm\s*tính", t, I):
        flags.add("market")
    plan_hdr = (re.search(r"CHỈ\s*TIÊU", t) and re.search(r"KẾ\s*HOẠCH", t)) or re.search(r"theo\s*kế\s*hoạch\s*SXKD", t, I)
    if has_hydro and re.search(r"Đạt\s*(kế\s*hoạch|KH)", t, I) and re.search(r"Lũy\s*kế|Luỹ\s*kế", t, I):
        flags.add("main_month")
    elif has_hydro and plan_hdr and re.search(r"Doanh\s*thu", t, I) and not re.search(r"tạm\s*tính", t, I) \
            and not re.search(r"Tỷ\s*lệ\s*so|Tỷlệso", t, I):
        flags.add("plan")
    if has_hydro and re.search(r"Tỷ\s*lệ\s*so\s*sánh|Tỷlệso\s*sánh", t):
        flags.add("summary")
    if re.search(r"Kế\s*hoạch\s*tháng", t) and re.search(r"Thực\s*hiện\s*tháng", t):
        flags.add("chart")
    if re.search(r"Cà\s*Mau\s*1&2\s*Vũng\s*Áng", t) and re.search(r"Sản\s*lượng\s*phát", t):
        flags.add("market_transposed")
    return flags


def num(s, thousand_comma=False):
    return parse_num(s, thousand_comma) if s is not None else None


def parse_doc(pdf_path, post):
    import fitz
    kind, year, n = slug_period(post)
    res = {"file": os.path.basename(pdf_path), "post": post, "kind": kind, "year": year, "n": n,
           "market": {}, "plan_next": {}, "main": {}, "summary": {}, "charts": [], "notes": []}
    try:
        doc = fitz.open(pdf_path)
    except Exception as e:  # noqa
        res["notes"].append("không mở được PDF: %r" % e)
        return res
    ptxt = []
    for p in doc:
        txt = p.get_text()
        ptxt.append(txt)
        fl = classify_page(txt)
        if "market" in fl and "market_transposed" not in fl:
            rows = plant_rows(p)
            cols, centers = align_rows(rows)
            roles = header_roles(p, centers)
            for pl, rr in cols.items():
                cells = rr[0]
                d = {"page": p.number + 1, "roles": {}}
                for j, v in enumerate(cells):
                    r = roles.get(j)
                    if r:
                        d["roles"][r] = v
                res["market"][pl] = d
        if "plan" in fl:
            rows = plant_rows(p)
            cols, centers = align_rows(rows)
            for pl, rr in cols.items():
                res["plan_next"][pl] = {"page": p.number + 1, "cells": rr[0]}
        if "main_month" in fl:
            rows = plant_rows(p)
            cols, centers = align_rows(rows)
            for pl, rr in cols.items():
                res["main"][pl] = {"page": p.number + 1, "rows": rr}
        if "summary" in fl:
            rows = plant_rows(p)
            cols, centers = align_rows(rows)
            for pl, rr in cols.items():
                d0 = res["summary"].setdefault(pl, {"page": p.number + 1, "rows": [], "pages": []})
                d0["rows"].extend(rr)
                d0["pages"].extend([p.number + 1] * len(rr))
        if "chart" in fl and "main_month" not in fl:
            res["charts"].extend(parse_charts(p))
        if "market_transposed" in fl:
            tr = parse_transposed(p)
            for pl, d in tr.items():
                res["market"].setdefault(pl, d)
    if not res["market"] and kind in ("quarter", "ytd", "year"):
        for pi, txt in enumerate(ptxt):
            ex = parse_stream_extra(txt)
            if ex:
                for k, d in ex.items():
                    d["page"] = pi + 1
                    res["market"][k] = d
                break
    if not res["market"] and not res["summary"] and kind in ("quarter", "ytd", "year"):
        for pi, txt in enumerate(ptxt):
            if re.search(r"Ước\s*TH", txt) and re.search(r"Hủa\s*Na", txt):
                pc = parse_prior_cur_chart(txt)
                if pc:
                    res["prior_cur_chart"] = dict(pc, page=pi + 1)
                    break
    res["_text_head"] = " ".join(ptxt[:2]).replace("\n", " ")[:400]
    return res


def parse_transposed(page):
    """Bảng thị trường điện dạng nhà máy nằm ở cột (2022-2023): hàng Sản lượng phát / Qc / Doanh thu / Giá."""
    lines = visual_lines(page)
    hdr = {}
    for l in lines:
        for w in l["w"]:
            t = w[4]
            xc = (w[0] + w[2]) / 2
            if re.match(r"^(Hủa|HỦA)$", t):
                hdr.setdefault("hua_na", xc)
            if re.match(r"^(Đakđrinh|Đăkđrinh)$", t):
                hdr.setdefault("dakdrinh", xc)
    if not hdr:
        return {}
    ws = page.get_text("words")
    # nhãn hàng
    row_defs = [("gen", r"^Sản$"), ("qc", r"^hợp$"), ("rev", r"^Doanh$"), ("price", r"^Giá$")]
    # tìm y của hàng: dùng từ khóa đầu hàng; số của hàng = số có y trong ±22 của từ khóa (hàng nhiều dòng)
    anchors = {}
    for i, w in enumerate(ws):
        if w[4] == "Sản" and i + 1 < len(ws) and ws[i + 1][4] == "lượng" and "phát" in " ".join(x[4] for x in ws[i:i + 4]):
            anchors["gen"] = (w[1] + w[3]) / 2
        if w[4] == "hợp" and "Qc" in " ".join(x[4] for x in ws[i:i + 4]):
            anchors["qc"] = (w[1] + w[3]) / 2
        if w[4] == "Doanh" and "tạm" in " ".join(x[4] for x in ws[i:i + 6]) and "rev" not in anchors:
            anchors["rev"] = (w[1] + w[3]) / 2
        if w[4] == "Giá" and "bán" in " ".join(x[4] for x in ws[i:i + 3]):
            anchors["price"] = (w[1] + w[3]) / 2
    res = {}
    nums = [w for w in ws if is_num(w[4]) and w[4] != "-"]
    for pl, hx in hdr.items():
        d = {"page": page.number + 1, "roles": {}}
        for role, ay in anchors.items():
            cand = [w for w in nums if abs((w[1] + w[3]) / 2 - ay) <= 20]
            if not cand:
                continue
            cand.sort(key=lambda w: abs((w[0] + w[2]) / 2 - hx))
            w = cand[0]
            if abs((w[0] + w[2]) / 2 - hx) < 45:
                d["roles"][role] = w[4]
        if d["roles"]:
            res[pl] = d
    return res


def parse_stream_extra(txt):
    """Bảng 'kết quả vận hành thị trường điện lũy kế' dạng nhà máy ở cột + 4 khối 6 số (Q1/2024)."""
    if not re.search(r"Hủa\s*Na", txt) or "VNĐ/kWh" not in txt:
        return {}
    toks = [t.strip() for t in txt.split(chr(10))]
    try:
        i0 = max(i for i, t in enumerate(toks) if "VNĐ/kWh" in t)
        i1 = next(i for i, t in enumerate(toks) if i > i0 and t.startswith("Ghi chú"))
    except (ValueError, StopIteration):
        return {}
    nums = [t for t in toks[i0 + 1:i1] if is_num(t)]
    if len(nums) != 24:
        return {}
    order = ["gen", "qc", "rev", "price"]
    out = {}
    for key, idx in (("hua_na", 4), ("dakdrinh", 5)):
        out[key] = {"page": None, "roles": {order[b]: nums[b * 6 + idx] for b in range(4)}}
    return out


def parse_prior_cur_chart(txt):
    """Biểu đồ 'TH kỳ trước | Ước TH kỳ này' (9T/2024): K số kỳ trước rồi K số kỳ này; thứ tự nhãn theo văn bản."""
    toks = [t.strip() for t in txt.split(chr(10))]
    nums = []
    for t in toks:
        if "%" in t:
            break
        if is_num(t) and t != "-":
            nums.append(t)
    names = []
    for t in toks:
        for nm, key in (("Cà Mau", "cm"), ("Nhơn Trạch 1", "nt1"), ("Nhơn Trạch 2", "nt2"), ("NLTT", "nltt"), ("Hủa Na", "hua_na"),
                        ("Đakđrinh", "dakdrinh"), ("Vũng Áng", "va")):
            if t.startswith(nm) and key not in names:
                names.append(key)
    K = len(names)
    if K < 5 or len(nums) != 2 * K or "hua_na" not in names or "dakdrinh" not in names:
        return {}
    out = {}
    for key in ("hua_na", "dakdrinh"):
        i = names.index(key)
        out[key] = {"prior": nums[i], "cur": nums[K + i]}
    return out
# --------------------------------------------------------------------------- build
import calendar

PLANTS = [
    {"plant_id": "pow-hua-na", "name": "Nhà máy thủy điện Hủa Na", "aliases": ["Hủa Na", "NMTĐ Hủa Na", "TĐ Hủa Na", "HNA (nhà máy)"],
     "owner_ticker": "HNA", "parent_ticker": "POW", "economic_ownership_pct": 80.72, "installed_capacity_mw": 180,
     "capacity_source": "bctn2025", "province": "Nghệ An (xã Đồng Văn, huyện Quế Phong cũ)", "river_basin": "Sông Chu (Sông Cả)",
     "cod": None, "cod_note": "Tổ máy 1 cuối 12/2012, tổ máy 2 quý I/2013 (huana.com.vn - Lịch sử phát triển); thương mại hóa 2013 theo BCTN",
     "status": "operating", "operator_entity": "CTCP Thủy điện Hủa Na (PV Power HHC)"},
    {"plant_id": "pow-nam-non", "name": "Nhà máy thủy điện Nậm Nơn", "aliases": ["Nậm Nơn"],
     "owner_ticker": "HNA", "parent_ticker": "POW", "economic_ownership_pct": 80.72, "installed_capacity_mw": 20,
     "capacity_source": "bctn2025", "province": "Nghệ An (xã Xá Lượng / Tương Dương)", "river_basin": "Sông Nậm Nơn (Sông Cả)",
     "cod": None, "cod_note": "Vận hành thương mại 2014; HNA ký hợp đồng nhận chuyển nhượng 18/10/2024, tiếp nhận nhà máy 12/2024 (BCTN 2025)",
     "status": "operating", "operator_entity": "CTCP Thủy điện Hủa Na (PV Power HHC)"},
    {"plant_id": "pow-dakdrinh", "name": "Nhà máy thủy điện Đakđrinh", "aliases": ["Đakđrinh", "Đăkđrinh", "TĐ Đakđrinh", "DHC"],
     "owner_ticker": "DHC (CTCP Thủy điện Đakđrinh, chưa niêm yết)", "parent_ticker": "POW", "economic_ownership_pct": 95.27,
     "installed_capacity_mw": 125, "capacity_source": "bctn2024", "province": "Quảng Ngãi", "river_basin": "Sông Đakđrinh (Trà Khúc)",
     "cod": None, "cod_note": "Vận hành thương mại 2014 (BCTN 2024)", "status": "operating",
     "operator_entity": "CTCP Thủy điện Đakđrinh (PV Power DHC)"},
    {"plant_id": "pow-hhc", "name": "CTCP Thủy điện Hủa Na (PV Power HHC) - tổng hợp Hủa Na + Nậm Nơn", "aliases": ["HHC", "HNA", "Hủa Na & Nậm Nơn"],
     "owner_ticker": "HNA", "parent_ticker": "POW", "economic_ownership_pct": 80.72, "installed_capacity_mw": 200,
     "capacity_source": "huana.com.vn", "province": "Nghệ An", "river_basin": "", "cod": None, "status": "operating",
     "aggregate_of": ["pow-hua-na", "pow-nam-non"], "note": "Thực thể tổng hợp: KHÔNG cộng với hai nhà máy thành phần"},
]

OWNERSHIP = [
    {"entity": "CTCP Thủy điện Hủa Na (HNA / PV Power HHC)", "ticker": "HNA", "parent": "POW", "pow_pct": 80.72,
     "voting_pct": 80.72, "plants": ["pow-hua-na", "pow-nam-non"], "relationship": "công ty con (hợp nhất)",
     "valid_from": None, "valid_to": None, "evidence": ["bctn2024:p19 (80,72%)", "bctn2025:p17,p72 (80,72%)", "huana.com.vn/lich-su-phat-trien (80,72% vốn điều lệ)"],
     "history_note": "Các nguồn tìm được chỉ nêu 80,72% (báo cáo thường niên 2024 và 2025); chưa truy xuất được tỷ lệ các giai đoạn trước. Tin cũ (2017) nêu ~84% - chưa xác minh.",
     "consolidation_from": None,
     "consolidation_note": "HNA là công ty con của POW (hợp nhất BCTC). Chưa tìm thấy văn bản nêu ngày bắt đầu hợp nhất trong phạm vi nguồn đã tải; cần xác minh từ BCTN các năm trước 2024."},
    {"entity": "CTCP Thủy điện Đakđrinh (PV Power DHC)", "ticker": None, "parent": "POW", "pow_pct": 95.27, "voting_pct": 95.27,
     "plants": ["pow-dakdrinh"], "relationship": "công ty con (hợp nhất)", "valid_from": None, "valid_to": None,
     "evidence": ["bctn2024:p18 (95,27%)", "bctn2025:p72 (95,27%)"],
     "history_note": "PVN project page cũ nêu 93,32% (chưa xác minh thời điểm).", "consolidation_from": None,
     "consolidation_note": "Chưa tìm thấy ngày bắt đầu hợp nhất trong nguồn đã tải."},
    {"entity": "Nhà máy thủy điện Nậm Nơn", "ticker": "HNA", "parent": "POW", "pow_pct": 80.72, "voting_pct": 80.72, "plants": ["pow-nam-non"],
     "relationship": "tài sản của HNA (nhận chuyển nhượng 100% nhà máy, 640 tỷ đồng trước thuế)", "valid_from": "2024-12-01", "valid_to": None,
     "evidence": ["bctn2025:p8, p17 (hợp đồng 18/10/2024; tiếp nhận 12/2024)", "bctn2025:p37 (sản lượng 2024 = 2,67 triệu kWh)"],
     "consolidation_note": "Sản lượng/doanh thu Nậm Nơn nằm trong số HNA từ 12/2024."},
]
OWNERSHIP_RULES = [
    "KHÔNG cộng HNA với POW: sản lượng/doanh thu của Hủa Na, Nậm Nơn, Đakđrinh đã nằm trong số hợp nhất của POW (thông cáo POW công bố đủ 100% sản lượng nhà máy).",
    "Sản lượng/doanh thu của Hủa Na (nhà máy) trong thông cáo POW = nhà máy Hủa Na thuần (không gồm Nậm Nơn): khớp BCTN 2025 (Hủa Na 966,3-966,4 triệu kWh; HHC tổng 1.050,8 gồm Nậm Nơn 84,4).",
    "Số HNA (công ty) từ 12/2024 = Hủa Na + Nậm Nơn; khi so với POW phải dùng plant_id pow-hua-na hoặc pow-nam-non, hoặc pow-hhc (tổng hợp) - chỉ chọn một mức.",
    "Phần sở hữu kinh tế của POW: Hủa Na/Nậm Nơn 80,72% (qua HNA), Đakđrinh 95,27% (qua DHC). Chưa nhân phần lợi ích cổ đông thiểu số vào bất kỳ số liệu nào.",
]

SRC_CACHE = {}


def month_range(y, m):
    return "%04d-%02d-01" % (y, m), "%04d-%02d-%02d" % (y, m, calendar.monthrange(y, m)[1])


def vnum(s, tc=True):
    if s is None:
        return None
    return parse_num(str(s), tc)


def pid_of(key, scope="plant"):
    if scope in ("hua_na+nam_non", "company_hhc"):
        return "pow-hhc"
    return {"hua_na": "pow-hua-na", "dakdrinh": "pow-dakdrinh", "nam_non": "pow-nam-non"}[key]


class Store:
    def __init__(self):
        self.gen = {}
        self.rev = {}
        self.sources = []
        self.srcmap = {}
        self.issues = []

    def source(self, post, pdf, page, method, extra=None):
        k = (pdf, page, method)
        if k in self.srcmap:
            return self.srcmap[k]
        sid = "s%d" % (len(self.sources) + 1 + getattr(self, "off", 0))
        self.srcmap[k] = sid
        self.sources.append({"source_id": sid, "url": BASE + post, "document": pdf, "page": page, "extraction_method": method,
                             "publication_date": None, "retrieved_at": None, "raw_file": "data/raw/hydro/pow_hydro/" + pdf,
                             "pdf_url": None})
        return sid

    def g(self, pid, freq, start, end, kind="generated"):
        k = (pid, freq, start, end, kind)
        if k not in self.gen:
            self.gen[k] = {"plant_id": pid, "frequency": freq, "period_start": start, "period_end": end, "generation_gwh": None,
                           "kind": kind, "status": None, "mtd_gwh": None, "qtd_gwh": None, "ytd_gwh": None, "plan_gwh": None,
                           "qc_gwh": None, "orig_value": None, "orig_unit": "triệu kWh", "source_id": None, "field_sources": {},
                           "accuracy": {}}
        return self.gen[k]

    def setf(self, row, field, val, sid, prio, accuracy=None):
        """prio nhỏ hơn = ưu tiên hơn; không ghi đè trường đã có từ nguồn ưu tiên cao hơn."""
        if val is None:
            return
        cur = row["field_sources"].get(field)
        if cur and cur[1] <= prio:
            return
        row[field] = val
        row["field_sources"][field] = (sid, prio)
        if accuracy:
            row["accuracy"][field] = accuracy
        elif field in row["accuracy"]:
            del row["accuracy"][field]

    def r(self, pid, freq, start, end, definition, **kw):
        k = (pid, freq, start, definition)
        if k not in self.rev:
            self.rev[k] = {"plant_id": pid, "period_start": start, "period_end": end, "frequency": freq, "revenue_vnd": None,
                           "definition": definition, "vat_basis": "chưa VAT", "status": "provisional", "orig_value": None,
                           "orig_unit": "tỷ VNĐ", "source_id": None}
            self.rev[k].update(kw)
        return self.rev[k]


DEF_MKT = "doanh thu bán điện tạm tính thị trường điện (chưa VAT, chưa thuế/phí tài nguyên; không gồm sản lượng/doanh thu ngoài thị trường)"
DEF_CHART = "doanh thu ước tính theo biểu đồ thông cáo (cả nhà máy/đơn vị; làm tròn theo nhãn biểu đồ; không phải doanh thu kế toán)"
DEF_MAIN = "doanh thu ước tính theo bảng kết quả kinh doanh tháng của thông cáo (không phải doanh thu kế toán)"
DEF_SUM = "doanh thu đơn vị thành viên ước thực hiện kỳ (bảng tỷ lệ so sánh trong thông cáo; không phải doanh thu thị trường điện)"
DEF_ACC = "doanh thu kế toán năm (báo cáo thường niên, đơn vị/công ty)"


def next_month(y, m):
    return (y + 1, 1) if m == 12 else (y, m + 1)


def fill_doc(st, r, pdf):
    kind, year, n, post = r["kind"], r["year"], r["n"], r["post"]
    if not kind or not year:
        return
    # khoảng kỳ của bảng "kết quả thị trường điện / bảng chính"
    if kind == "month":
        s, e = month_range(year, n)
        freq = "month"
    elif kind == "quarter":
        s = "%04d-%02d-01" % (year, 3 * (n - 1) + 1)
        e = month_range(year, 3 * n)[1]
        freq = "quarter"
    elif kind == "ytd":
        s = "%04d-01-01" % year
        e = month_range(year, n)[1]
        freq = "year"
    else:
        s, e = "%04d-01-01" % year, "%04d-12-31" % year
        freq = "year"
    partial = "partial_ytd" if kind == "ytd" else "provisional"
    # --- bảng thị trường điện
    for key, d in r["market"].items():
        pid = pid_of(key)
        ro = d["roles"]
        sid = st.source(post, pdf, d["page"], "pdf_table")
        gen, qc, rev, price = (vnum(ro.get(k)) for k in ("gen", "qc", "rev", "price"))
        if gen is not None and rev is not None and price is not None and gen > 0:
            implied = rev / gen * 1000
            if abs(implied - price) / price > 0.12:
                st.issues.append({"level": "warn", "text": "%s %s: giá bán TB công bố (%s) lệch >12%% so với doanh thu/sản lượng (%.0f) - bỏ giá, giữ số gốc trong source %s" % (pid, s, ro.get("price"), implied, sid)})
                price = None
        row = st.g(pid, freq, s, e)
        row["status"] = row["status"] or partial
        st.setf(row, "generation_gwh", gen, sid, 1)
        st.setf(row, "qc_gwh", qc, sid, 1)
        if gen is not None:
            row["orig_value"] = ro.get("gen")
            row["source_id"] = sid
            if kind == "ytd":
                row["ytd_gwh"] = gen
            if kind == "quarter":
                row["qtd_gwh"] = gen
        if price is not None:
            row["avg_price_vnd_kwh_published"] = price
        if rev is not None:
            rr = st.r(pid, freq, s, e, DEF_MKT, source_id=sid, orig_value=ro.get("rev"))
            rr["revenue_vnd"] = rev * 1e9
            rr["status"] = partial
        if kind in ("ytd", "year", "quarter") and ro.get("gen") and "," not in ro["gen"] and "." not in ro["gen"]:
            row["accuracy"]["generation_gwh"] = "làm tròn đến 1 triệu kWh (bảng lũy kế)"
    # --- bảng chính 2018-2023 (kế hoạch tháng | thực hiện | lũy kế)
    if kind == "month":
        for key, d in r["main"].items():
            pid = pid_of(key)
            if key == "nam_non":
                continue
            rows = d["rows"]
            sid = st.source(post, pdf, d["page"], "pdf_table")
            for idx, rr in enumerate(rows[:2]):
                vals = [vnum(x) for x in rr if x is not None]
                if len(vals) != 3:
                    st.issues.append({"level": "info", "text": "%s %s: dòng bảng chính không đủ 3 cột (plan/actual/ytd) - bỏ qua (source %s)" % (pid, s, sid)})
                    continue
                plan, act, ytd = vals
                row = st.g(pid, "month", s, e)
                row["status"] = row["status"] or "provisional"
                if idx == 0:
                    st.setf(row, "plan_gwh", plan, sid, 2)
                    st.setf(row, "generation_gwh", act, sid, 2)
                    st.setf(row, "ytd_gwh", ytd, sid, 2)
                    if row["source_id"] is None:
                        row["source_id"] = sid
                        row["orig_value"] = [x for x in rr if x is not None][1]
                else:
                    row["plan_revenue_vnd"] = plan * 1e9
                    rv = st.r(pid, "month", s, e, DEF_MAIN, source_id=sid, orig_value=[x for x in rr if x is not None][1])
                    rv["revenue_vnd"] = act * 1e9
                    rv["ytd_revenue_vnd"] = ytd * 1e9
    # --- tóm tắt kỳ (6T/9T/quý/năm 2019-2023)
    if kind in ("ytd", "quarter", "year"):
        for key, d in r["summary"].items():
            pid = pid_of(key)
            if key == "nam_non":
                continue
            for idx, rr in enumerate(d["rows"][:2]):
                sid = st.source(post, pdf, d["pages"][idx], "pdf_table")
                vals = [vnum(x) for x in rr if x is not None]
                if len(vals) < 4:
                    continue
                prior, plan_y, plan_p, act = vals[:4]
                if idx == 0:
                    row = st.g(pid, freq, s, e)
                    row["status"] = row["status"] or partial
                    st.setf(row, "generation_gwh", act, sid, 3)
                    st.setf(row, "plan_gwh", plan_p, sid, 3)
                    row["plan_year_gwh"] = plan_y
                    row["prior_year_same_period_gwh"] = prior
                    if row["source_id"] is None:
                        row["source_id"] = sid
                        row["orig_value"] = [x for x in rr if x is not None][3]
                else:
                    rv = st.r(pid, freq, s, e, DEF_SUM, source_id=sid, orig_value=[x for x in rr if x is not None][3])
                    rv["revenue_vnd"] = act * 1e9
    # --- biểu đồ tháng
    if kind == "month":
        for c in r["charts"]:
            key, scope = c["entity"], c["scope"]
            pid = pid_of(key, scope)
            sid = st.source(post, pdf, c["page"], "pdf_table")  # nhãn số liệu của biểu đồ vector (văn bản trong PDF)
            if c["metric"] == "gen":
                row = st.g(pid, "month", s, e)
                row["status"] = row["status"] or "provisional"
                acc = "nhãn biểu đồ làm tròn (số nguyên triệu kWh)" if all("," not in x for x in c["raw"]) else "nhãn biểu đồ (1 chữ số thập phân)"
                st.setf(row, "plan_gwh", c["plan"], sid, 5, acc + "; kế hoạch tháng")
                st.setf(row, "ytd_gwh", c["ytd"], sid, 5, acc + "; lũy kế năm")
                st.setf(row, "generation_gwh", c["actual"], sid, 5, acc + "; thực hiện tháng")
                if scope == "hua_na+nam_non":
                    row["scope_note"] = "tổng Hủa Na + Nậm Nơn (HNA) theo biểu đồ thông cáo"
                if row["source_id"] is None:
                    row["source_id"] = sid
                    row["orig_value"] = c["raw"][1]
            else:
                rv = st.r(pid, "month", s, e, DEF_CHART, source_id=sid, orig_value=c["raw"][1])
                if scope in ("hua_na+nam_non", "company_hhc"):
                    rv["scope_note"] = "CTCP Thủy điện Hủa Na (HNA): gồm Hủa Na + Nậm Nơn"
                if scope == "company_dhc":
                    rv["scope_note"] = "CTCP Thủy điện Đakđrinh (DHC)"
                rv["revenue_vnd"] = c["actual"] * 1e9
                rv["plan_revenue_vnd"] = c["plan"] * 1e9
                rv["ytd_revenue_vnd"] = c["ytd"] * 1e9
                rv["accuracy"] = "nhãn biểu đồ làm tròn tỷ đồng"
        # kế hoạch tháng sau (bảng chính xác thập phân)
        ny, nm = next_month(year, n)
        ns, ne = month_range(ny, nm)
        for key, d in r["plan_next"].items():
            pid = pid_of(key)
            sid = st.source(post, pdf, d["page"], "pdf_table")
            vals = [vnum(x) for x in d["cells"]]
            row = st.g(pid, "month", ns, ne)
            if row["status"] is None:
                row["status"] = "plan"
            st.setf(row, "plan_gwh", vals[0] if vals else None, sid, 1)
            if len(vals) > 1 and vals[1] is not None:
                row["plan_revenue_vnd"] = vals[1] * 1e9
                row["field_sources"]["plan_revenue_vnd"] = (sid, 1)
            row["plan_source_id"] = sid


def fill_extra(st, r, pdf):
    """Quý/9T chỉ có biểu đồ 'kỳ trước | ước kỳ này' (làm tròn)."""
    pc = r.get("prior_cur_chart")
    if not pc or not r["year"]:
        return
    kind, year, n = r["kind"], r["year"], r["n"]
    if kind == "ytd":
        s, e, freq = "%04d-01-01" % year, month_range(year, n)[1], "year"
    elif kind == "quarter":
        s, e, freq = "%04d-%02d-01" % (year, 3 * (n - 1) + 1), month_range(year, 3 * n)[1], "quarter"
    else:
        s, e, freq = "%04d-01-01" % year, "%04d-12-31" % year, "year"
    sid = st.source(r["post"], pdf, pc["page"], "pdf_table")
    for key in ("hua_na", "dakdrinh"):
        row = st.g(pid_of(key), freq, s, e)
        row["status"] = row["status"] or ("partial_ytd" if kind == "ytd" else "provisional")
        st.setf(row, "generation_gwh", vnum(pc[key]["cur"]), sid, 4, "nhãn biểu đồ làm tròn (số nguyên triệu kWh); ước thực hiện kỳ")
        if row["source_id"] is None:
            row["source_id"] = sid
            row["orig_value"] = pc[key]["cur"]
        row["prior_year_same_period_gwh"] = vnum(pc[key]["prior"])
        if kind == "ytd":
            row["ytd_gwh"] = row["generation_gwh"]


# --------------------------------------------------------------------------- xlsx reference
def load_xlsx():
    """Đọc sheet Volume tracking: {(year, month, key, field): value}; field gen|qc|rev|price. None nếu không có file."""
    if not os.path.exists(XLSX):
        return None
    try:
        import openpyxl
        wb = openpyxl.load_workbook(XLSX, data_only=True, read_only=True)
        ws = wb["Volume tracking"]
        rows = list(ws.iter_rows(values_only=True))
    except Exception as e:  # noqa
        print("  không đọc được xlsx:", e)
        return None
    out = {}
    year = None
    field = None
    for r in rows:
        b = r[1] if len(r) > 1 else None
        if isinstance(b, (int, float)) and 2000 < b < 2100:
            year = int(b)
            field = None
            continue
        if isinstance(b, str):
            t = b.strip().lower()
            if t.startswith("sản lượng qc"):
                field = "qc"
                continue
            if t.startswith("sản lượng phát") or t.startswith("sản lượng điện"):
                field = "gen"
                continue
            if t == "doanh thu":
                field = "rev"
                continue
            if t == "giá bán tb":
                field = "price"
                continue
            if t.startswith(("tỷ lệ", "tổng", "trung bình", "giá bán tb 20", "giá điện")):
                field = None
                continue
            key = "hua_na" if "hủa na" in t else ("dakdrinh" if "đakđrinh" in t else None)
            if key and field and year:
                for m in range(12):
                    v = r[2 + m]
                    if isinstance(v, (int, float)):
                        out[(year, m + 1, key, field)] = float(v)
    return out


def reconcile(st, xl):
    rec = {"compared": 0, "within_tolerance": 0, "diffs": [], "xlsx_only_months": []}
    if not xl:
        return rec
    tol = {"gen": 0.06, "qc": 0.06, "rev": 0.15}
    for (y, m, key, fld), v in sorted(xl.items()):
        if fld == "price":
            continue
        pid = pid_of(key)
        s, e = month_range(y, m)
        row = st.gen.get((pid, "month", s, e, "generated"))
        tl = tol[fld]
        if fld in ("gen", "qc"):
            f = "generation_gwh" if fld == "gen" else "qc_gwh"
            pv = row.get(f) if row else None
            if pv is not None and row["field_sources"].get(f, (None, 0))[1] >= 5:
                tl = 0.6  # nhãn biểu đồ làm tròn
        else:
            rv = st.rev.get((pid, "month", s, DEF_MKT))
            pv = (rv["revenue_vnd"] / 1e9) if rv and rv["revenue_vnd"] is not None else None
        if pv is None:
            rec["xlsx_only_months"].append({"plant": pid, "month": "%04d-%02d" % (y, m), "field": fld, "xlsx": v})
            continue
        rec["compared"] += 1
        if abs(pv - v) <= tl:
            rec["within_tolerance"] += 1
        else:
            rec["diffs"].append({"plant": pid, "month": "%04d-%02d" % (y, m), "field": fld, "pdf": pv, "xlsx": v, "delta": round(pv - v, 3)})
    return rec


def add_xlsx_gap_rows(st, xl):
    """Tháng chưa có số từ PDF -> lấy từ workbook người dùng, đánh dấu nguồn riêng (không trộn lẫn)."""
    if not xl:
        return 0
    sid = "x1"
    st.sources.append({"source_id": sid, "url": None, "document": "POW-Fisc.xlsx / Volume tracking (workbook của người dùng)", "page": None,
                       "extraction_method": "manual_chart_read", "publication_date": None, "retrieved_at": None,
                       "raw_file": None, "note": "số tham chiếu nội bộ do người dùng nhập từ thông cáo/BCTC; chỉ dùng cho tháng không có số trong PDF đã tải"})
    n = 0
    for (y, m, key, fld), v in sorted(xl.items()):
        if fld not in ("gen", "qc", "rev"):
            continue
        pid = pid_of(key)
        s, e = month_range(y, m)
        row = st.gen.get((pid, "month", s, e, "generated"))
        if fld in ("gen", "qc"):
            f = "generation_gwh" if fld == "gen" else "qc_gwh"
            have = row is not None and row.get(f) is not None
            if not have:
                row = st.g(pid, "month", s, e)
                if row["status"] in (None, "plan"):
                    row["status"] = "provisional"
                st.setf(row, f, v, sid, 8)
                if fld == "gen" and row["source_id"] is None:
                    row["source_id"] = sid
                    row["orig_value"] = v
                row.setdefault("accuracy", {})[f] = "số từ workbook người dùng (không có PDF tương ứng đã tải)"
                n += 1
        else:
            if (pid, "month", s, DEF_MKT) not in st.rev:
                rv = st.r(pid, "month", s, e, DEF_MKT, source_id=sid, orig_value=v)
                rv["revenue_vnd"] = v * 1e9
                rv["accuracy"] = "số từ workbook người dùng"
                n += 1
    return n


# --------------------------------------------------------------------------- annual reports (BCTN)
def annual_reports(st):
    """Sản lượng thương mại / doanh thu kế toán / kế hoạch năm từ báo cáo thường niên (trích bằng regex từ văn bản PDF)."""
    import fitz
    out = {"plan": []}
    f25 = os.path.join(RAW, "ref_POW_BCTN-2025-TV---6-4-26.pdf")
    f24 = os.path.join(RAW, "ref_18-4-25---BCTN-2024---VIET.pdf")

    def page_text(fp, pg):
        d = fitz.open(fp)
        return d[pg - 1].get_text().replace(chr(10), " ")

    def yrow(pid, year, gwh, doc, pg, kind="commercial", note=None, orig=None):
        sid = st.source("/vi/post/bao-cao-thuong-nien-nam-%d" % (2025 if "2025" in doc else 2024), os.path.basename(doc), pg, "pdf_table")
        row = st.g(pid, "year", "%04d-01-01" % year, "%04d-12-31" % year, kind)
        row["status"] = "actual"
        row["generation_gwh"] = gwh
        row["orig_value"] = orig if orig is not None else gwh
        row["source_id"] = sid
        row["field_sources"]["generation_gwh"] = (sid, 0)
        if note:
            row["note"] = note
        return sid

    def acc(pid, year, label, val, sid, scope=None):
        rv = st.r(pid, "year", "%04d-01-01" % year, "%04d-12-31" % year, label, source_id=sid, orig_value=val)
        rv["revenue_vnd"] = (vnum(val) if isinstance(val, str) else val) * 1e9
        rv["status"] = "actual"
        rv["vat_basis"] = "không rõ"
        if scope:
            rv["scope_note"] = scope

    if os.path.exists(f25):
        t37 = page_text(f25, 37)
        t31 = page_text(f31 := f25, 31)
        m = re.search(r"Nhà máy thủy điện Hủa Na:\s*([\d.,]+) triệu kWh.*?năm 2024 \(([\d.,]+) triệu kWh\)", t37)
        if m:
            yrow("pow-hua-na", 2025, vnum(m.group(1)), f25, 37, note="sản lượng điện thương mại 2025 (BCTN 2025)")
            yrow("pow-hua-na", 2024, vnum(m.group(2)), f25, 37, note="sản lượng điện thương mại 2024 theo BCTN 2025 (BCTN 2024 ghi HHC 637,80 gồm Nậm Nơn 2,67)")
        else:
            st.issues.append({"level": "warn", "text": "BCTN 2025 p37: không trích được sản lượng Hủa Na"})
        m = re.search(r"Nhà máy thủy điện Nậm Nơn:\s*([\d.,]+) triệu kWh.*?năm 2024 \(([\d.,]+) triệu kWh\)", t37)
        if m:
            yrow("pow-nam-non", 2025, vnum(m.group(1)), f25, 37, note="sản lượng điện thương mại 2025 (BCTN 2025)")
            yrow("pow-nam-non", 2024, vnum(m.group(2)), f25, 37, note="2024 (tiếp nhận nhà máy 12/2024)")
        else:
            st.issues.append({"level": "warn", "text": "BCTN 2025 p37: không trích được sản lượng Nậm Nơn"})
        m = re.search(r"Sản lượng điện thương mại đạt\s*([\d.,]+) triệu kWh", t37)
        if m:
            yrow("pow-dakdrinh", 2025, vnum(m.group(1)), f25, 37, note="sản lượng điện thương mại 2025 (BCTN 2025, mục PV Power DHC)")
        sid = st.source("/vi/post/bao-cao-thuong-nien-nam-2025", os.path.basename(f25), 37, "pdf_table")
        m = re.search(r"Tổng doanh thu năm 2025 đạt ([\d.,]+) tỷ đồng.*?năm 2024 \(([\d.,]+)\s*tỷ đồng\)", t37)
        if m:
            for yy, g in ((2025, m.group(1)), (2024, m.group(2))):
                acc("pow-hhc", yy, DEF_ACC + " - tổng doanh thu HHC (gồm bán điện, tài chính, khác)", g, sid, "HHC gồm Hủa Na + Nậm Nơn (Nậm Nơn từ 12/2024)")
        mb = re.search(r"Doanh thu từ hoạt động\s*bán điện:\s*([\d.,]+) tỷ.*?năm 2024 \(([\d.,]+) tỷ", t37)
        if mb:
            for yy, g in ((2025, mb.group(1)), (2024, mb.group(2))):
                acc("pow-hhc", yy, DEF_ACC + " - doanh thu bán điện HHC", g, sid, "HHC gồm Hủa Na + Nậm Nơn (Nậm Nơn từ 12/2024)")
        md = re.search(r"Doanh thu đạt\s*([\d.,]+)\s*tỷ\s*đồng", t37)
        if md:
            acc("pow-dakdrinh", 2025, DEF_ACC + " - DHC", md.group(1), sid)
        sid31 = st.source("/vi/post/bao-cao-thuong-nien-nam-2025", os.path.basename(f25), 31, "pdf_table")
        for nm, key in (("Hủa Na", "pow-hua-na"), ("Đakđrinh", "pow-dakdrinh"), (r"Nậm\s*Nơn?", "pow-nam-non")):
            mp = re.search((nm if "Nậm" in nm else re.escape(nm)) + r"\s*Kế hoạch 2025\s*Thực hiện 2025\s*[\d.,]+%\s*([\d.,]+)\s*([\d.,]+)", t31)
            if mp:
                out["plan"].append({"plant_id": key, "year": 2025, "plan_gwh": vnum(mp.group(1)), "plan_revenue_vnd": None,
                                    "version": "không rõ (BCTN 2025: kế hoạch 2025)", "source_id": sid31})
            else:
                st.issues.append({"level": "warn", "text": "BCTN 2025 p31: không trích được kế hoạch 2025 cho %s" % nm})
    if os.path.exists(f24):
        t = page_text(f24, 39)
        sid = st.source("/vi/post/bao-cao-thuong-nien-nam-2024", os.path.basename(f24), 39, "pdf_table")
        if "641,87" in t and "637,80" in t and "800,57" in t:
            yrow("pow-hhc", 2024, 637.80, f24, 39, note="HHC (Hủa Na + Nậm Nơn): sản lượng điện 2024 theo BCTN 2024 (kế hoạch 641,87)", orig="637,80")
            out["plan"].append({"plant_id": "pow-hhc", "year": 2024, "plan_gwh": 641.87, "plan_revenue_vnd": 773.69e9,
                                "version": "không rõ (BCTN 2024)", "source_id": sid})
            acc("pow-hhc", 2024, DEF_ACC + " - tổng doanh thu HHC (BCTN 2024)", "800,57", sid, "HHC gồm Hủa Na + Nậm Nơn (Nậm Nơn từ 12/2024)")
        else:
            st.issues.append({"level": "warn", "text": "BCTN 2024 p39: không khớp mẫu số HHC"})
        if "566,30" in t and "627,40" in t and "591,50" in t:
            yrow("pow-dakdrinh", 2024, 566.30, f24, 39, note="DHC: sản lượng điện 2024 theo BCTN 2024 (kế hoạch 527)", orig="566,30")
            out["plan"].append({"plant_id": "pow-dakdrinh", "year": 2024, "plan_gwh": 527.0, "plan_revenue_vnd": 591.50e9,
                                "version": "không rõ (BCTN 2024)", "source_id": sid})
            acc("pow-dakdrinh", 2024, DEF_ACC + " - DHC (BCTN 2024)", "627,40", sid)
        else:
            st.issues.append({"level": "warn", "text": "BCTN 2024 p39: không khớp mẫu số DHC"})
    return out


# --------------------------------------------------------------------------- finalize / validate
CAP = {"pow-hua-na": 180, "pow-nam-non": 20, "pow-dakdrinh": 125, "pow-hhc": 200}


def finalize(st):
    for k, row in st.gen.items():
        if row["status"] == "plan" and row["generation_gwh"] is not None:
            row["status"] = "provisional"
        if row["status"] is None:
            row["status"] = "provisional" if row["generation_gwh"] is not None else "plan"
        row["field_sources"] = {fld: (v[0] if isinstance(v, tuple) else v) for fld, v in row["field_sources"].items()}
        if not row["accuracy"]:
            row.pop("accuracy")
        if row["generation_gwh"] is None and row.get("source_id") is None:
            row["source_id"] = row.get("plan_source_id")
    for k, row in st.gen.items():
        v = row.get("generation_gwh")
        if v is None:
            continue
        ps = dt.date.fromisoformat(row["period_start"])
        pe = dt.date.fromisoformat(row["period_end"])
        hours = ((pe - ps).days + 1) * 24
        mx = CAP.get(row["plant_id"], 0) * hours / 1000.0
        if mx and v > mx + 1e-9:
            st.issues.append({"level": "warn", "text": "%s %s..%s: sản lượng %.1f GWh vượt MW x giờ (%.1f GWh); giữ số gốc (có thể do công suất phát tạm thời cao hơn công suất đặt, sản lượng gồm cả ngoài thị trường, hoặc làm tròn)" % (row["plant_id"], row["period_start"], row["period_end"], v, mx)})
    bykey = {}
    for (pid, freq, s, _e, _k), row in st.gen.items():
        if freq == "month" and row.get("generation_gwh") is not None:
            bykey.setdefault((pid, int(s[:4])), {})[int(s[5:7])] = row
    for (pid, y), months in sorted(bykey.items()):
        for m, row in sorted(months.items()):
            ytd = row.get("ytd_gwh")
            if ytd is None or m == 1:
                continue
            if all(mm in months for mm in range(1, m + 1)):
                ssum = sum(months[mm]["generation_gwh"] for mm in range(1, m + 1))
                if abs(ssum - ytd) > max(1.5, 0.012 * ytd):
                    st.issues.append({"level": "warn", "text": "%s %04d-%02d: lũy kế công bố %.1f khác tổng các tháng %.1f (lệch %.1f)" % (pid, y, m, ytd, ssum, ytd - ssum)})
    for (pid, freq, s, _e, _k), row in sorted(st.gen.items()):
        if freq in ("quarter", "year") and row.get("generation_gwh") is not None:
            y = int(s[:4])
            ms = bykey.get((pid, y), {})
            ps = dt.date.fromisoformat(row["period_start"])
            pe = dt.date.fromisoformat(row["period_end"])
            need = list(range(ps.month, pe.month + 1))
            if all(mm in ms for mm in need):
                ssum = sum(ms[mm]["generation_gwh"] for mm in need)
                tol = max(1.5, 0.012 * row["generation_gwh"])
                if row["kind"] == "commercial":
                    tol = max(tol, 3)
                if abs(ssum - row["generation_gwh"]) > tol:
                    st.issues.append({"level": "warn", "text": "%s %s..%s: số kỳ %.1f khác tổng %d tháng %.1f (lệch %.1f)" % (pid, row["period_start"], row["period_end"], row["generation_gwh"], len(need), ssum, row["generation_gwh"] - ssum)})


def coverage(st):
    out = []
    groups = {}
    for (pid, freq, s, _e, _k), row in st.gen.items():
        if row.get("generation_gwh") is None:
            continue
        groups.setdefault((pid, freq), []).append(row)
    for (pid, freq), rows in sorted(groups.items()):
        rows.sort(key=lambda r: r["period_start"])
        missing = []
        if freq == "month":
            have = {r["period_start"][:7] for r in rows}
            y, m = int(rows[0]["period_start"][:4]), int(rows[0]["period_start"][5:7])
            ey, em = int(rows[-1]["period_start"][:4]), int(rows[-1]["period_start"][5:7])
            while (y, m) <= (ey, em):
                k = "%04d-%02d" % (y, m)
                if k not in have:
                    missing.append(k)
                y, m = next_month(y, m)
        out.append({"plant_id": pid, "frequency": freq, "first": rows[0]["period_start"], "last": rows[-1]["period_end"],
                    "n_obs": len(rows), "missing_periods": missing})
    return out


def validate_schema(doc):
    for k in ("schema", "source", "tickers", "retrieved_at", "last_data_date", "plants", "generation", "revenue", "sources", "coverage", "issues"):
        assert k in doc, "thiếu khóa " + k
    sids = {s["source_id"] for s in doc["sources"]}
    pids = {p["plant_id"] for p in doc["plants"]}
    for g in doc["generation"]:
        assert g["plant_id"] in pids, g
        assert g["frequency"] in ("day", "month", "quarter", "year")
        assert g["kind"] in ("generated", "commercial")
        assert g["source_id"] in sids or g["source_id"] is None, g
        if g["generation_gwh"] is not None:
            assert g["generation_gwh"] >= 0
    for r in doc["revenue"]:
        assert r["plant_id"] in pids and r["source_id"] in sids, r
    assert len(doc["generation"]) > 50


def main_full(a):
    os.makedirs(RAW, exist_ok=True)
    idx = load_index()
    if not a.offline:
        try:
            discover(idx, a.backfill)
            fetch_pdfs(idx)
        except Exception as e:  # noqa
            print("LỖI mạng/nguồn:", e, file=sys.stderr)
            print("Giữ nguyên dữ liệu cũ", OUT, file=sys.stderr)
            return 2
        save_index(idx)
    st = Store()
    docs = []
    for post in sorted(idx["posts"]):
        for u in idx["posts"][post] or []:
            fn = local_name(u)
            fp = os.path.join(RAW, fn)
            if os.path.exists(fp) and BULLETIN_RE.search(post):
                docs.append((parse_doc(fp, post), fn))
    docs.sort(key=lambda x: ((x[0]["year"] or 0), {"month": 1, "quarter": 2, "ytd": 3, "year": 4}.get(x[0]["kind"], 9), x[0]["n"] or 0))
    unparsed = []
    parsed_docs = []
    for r, fn in docs:
        fill_doc(st, r, fn)
        fill_extra(st, r, fn)
        parsed_docs.append({"file": fn, "post": r["post"], "period_kind": r["kind"], "year": r["year"], "n": r["n"],
                            "found": {"market": sorted(r["market"]), "main": sorted(r["main"]), "plan_next": sorted(r["plan_next"]),
                                      "summary": sorted(r["summary"]), "charts": len(r["charts"]),
                                      "prior_cur_chart": bool(r.get("prior_cur_chart"))}})
        if not (r["market"] or r["main"] or r["charts"] or r["summary"] or r.get("prior_cur_chart")):
            unparsed.append({"file": fn, "post": r["post"], "period": [r["kind"], r["year"], r["n"]]})
    ann = annual_reports(st)
    xl = None if a.no_xlsx else load_xlsx()
    rec = reconcile(st, xl)
    gap_n = add_xlsx_gap_rows(st, xl)
    finalize(st)
    for u in unparsed:
        st.issues.append({"level": "warn", "text": "Chưa trích được số thủy điện từ %s (kỳ %s) - định dạng/ảnh không thuộc bộ phân tích" % (u["file"], u["period"])})
    now = dt.datetime.now(dt.timezone.utc).astimezone().isoformat(timespec="seconds")
    for s in st.sources:
        if s.get("document", "").endswith(".pdf"):
            s["retrieved_at"] = now
    gen = []
    for k, row in sorted(st.gen.items(), key=lambda kv: kv[0]):
        row.pop("plan_source_id", None)
        gen.append(row)
    rev = [v for k, v in sorted(st.rev.items(), key=lambda kv: kv[0])]
    last = max((g["period_end"] for g in gen if g["generation_gwh"] is not None and g["status"] != "plan"), default=None)
    issues = list(st.issues) + STATIC_ISSUES
    doc = {
        "schema": 1, "source": "pow_hydro", "tickers": ["POW", "HNA"], "retrieved_at": now, "last_data_date": last,
        "plants": PLANTS, "ownership": OWNERSHIP, "ownership_rules": OWNERSHIP_RULES,
        "generation": gen, "hydrology": [], "revenue": rev, "plan": ann["plan"],
        "sources": st.sources, "coverage": coverage(st), "documents": parsed_docs, "reconciliation": rec,
        "xlsx_gap_rows_added": gap_n, "issues": issues,
    }
    validate_schema(doc)
    tmp = OUT + ".tmp"
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=1)
    os.replace(tmp, OUT)
    print("OK ghi %s: %d generation, %d revenue, %d sources, %d issues; last=%s" % (OUT, len(gen), len(rev), len(st.sources), len(issues), last))
    return 0


STATIC_ISSUES = [
    {"level": "info", "text": "Mở rộng trường so với SCHEMA.md: generation[].field_sources/accuracy/avg_price_vnd_kwh_published/plan_year_gwh/prior_year_same_period_gwh/plan_revenue_vnd/scope_note; revenue[].ytd_revenue_vnd/plan_revenue_vnd/scope_note/accuracy; khối ownership, ownership_rules, reconciliation, documents; plant pow-hhc là thực thể tổng hợp (không cộng với hai nhà máy thành phần)."},
    {"level": "info", "text": "Phân biệt doanh thu: (1) 'doanh thu bán điện tạm tính' = ước kết quả tham gia thị trường điện (chưa VAT, chưa thuế/phí tài nguyên, không gồm ngoài thị trường); (2) 'doanh thu ước tính theo biểu đồ/bảng thông cáo' = số công bố của nhà máy/đơn vị, KHÁC (1) (ví dụ T10/2026 HHC 127 tỷ so với Hủa Na thị trường 104,0); (3) doanh thu kế toán năm = BCTN (HHC/DHC). Không cộng hay so trực tiếp giữa các loại."},
    {"level": "info", "text": "Sản lượng 'phát' (kind=generated) trong thông cáo POW là sản lượng phát ước tính tham gia thị trường điện; BCTN ghi 'sản lượng điện thương mại' (kind=commercial, status=actual) - các dòng năm lấy từ BCTN."},
    {"level": "info", "text": "Giá bán TB (VNĐ/kWh) công bố trong thông cáo 2022-2025; từ 04/2026 thông cáo bỏ cột giá. Chỉ lưu khi khớp doanh thu/sản lượng (sai số <12%)."},
    {"level": "info", "text": "Thông cáo 2018-2020: bảng kế hoạch/ước thực hiện tháng/lũy kế (sản lượng, doanh thu ước tính); 2021-2023: bảng tương tự, có bảng thị trường điện (Qc, giá) từ 05/2022; 2024-2026: biểu đồ + bảng thị trường điện. Qc không có trong thông cáo trước 05/2022."},
    {"level": "info", "text": "Không có dữ liệu thủy văn (mực nước, lưu lượng) dạng bảng trong thông cáo POW (chỉ mô tả chữ) -> hydrology để trống."},
    {"level": "info", "text": "Nậm Nơn: bảng thị trường không có dòng Nậm Nơn; chỉ có kế hoạch tháng (từ 2025), biểu đồ T10/2026 (làm tròn) và sản lượng năm 2024 = 2,67, 2025 = 84,4 triệu kWh (BCTN 2025). 2025 biểu đồ gộp 'Hủa Na & Nậm Nơn' (plant_id pow-hhc, scope_note)."},
    {"level": "info", "text": "BCTN: Hủa Na 2024 = 635,13 (BCTN 2025) + Nậm Nơn 2,67 = 637,80 = HHC theo BCTN 2024 (khớp)."},
    {"level": "warn", "text": "Tháng 3, 6, 9, 12 không có thông cáo riêng (thay bằng thông cáo quý/6T/9T/năm): các tháng này chỉ có từ workbook tham chiếu (source x1) hoặc để trống - xem coverage.missing_periods. Không suy ra từ lũy kế trong file."},
    {"level": "warn", "text": "Thông cáo T9/2026 / 9T/2026 chưa thấy trên pvpower.vn (thẻ Thông tin/Tài liệu cổ đông); bài tin 'sản lượng điện 9 tháng tăng 55,3%' không phải thông cáo chuẩn. T9/2026 chỉ có từ workbook."},
    {"level": "warn", "text": "huana.com.vn: chỉ có báo cáo tài chính/công bố thông tin, không có bản tin sản lượng tháng; bản tin tổng kết 2025 nêu HHC thương phẩm 1.047,44 triệu kWh (gồm Nậm Nơn) và doanh thu 1.166,26 tỷ (số liệu tại hội nghị 17/12/2025, ước). Trang Giới thiệu hiển thị 0 do JS - không dùng."},
    {"level": "warn", "text": "Quyền sở hữu theo thời kỳ: chỉ tìm được 80,72% (HNA) và 95,27% (DHC) từ BCTN 2024/2025; chưa có tỷ lệ các năm trước và ngày bắt đầu hợp nhất -> cần xác minh bằng BCTN 2018-2023."},
]


def _gk(g):
    return (g["plant_id"], g["frequency"], g["period_start"], g["period_end"], g["kind"])


def _rk(r):
    return (r["plant_id"], r["frequency"], r["period_start"], r["definition"])


def main_incremental(a):
    """CI: lấy pow_hydro.json hiện có làm nền; chỉ tải/parse thông cáo mới; gộp; không làm giảm lịch sử."""
    import tempfile
    global RAW
    old = json.load(open(OUT, encoding="utf-8"))
    known_docs = {d["file"] for d in old.get("documents", [])}
    known_posts = {d["post"] for d in old.get("documents", [])}
    if os.environ.get("CI") == "1" or os.environ.get("HYDRO_NO_RAW") == "1":
        RAW = tempfile.mkdtemp(prefix="pow_hydro_")
    os.makedirs(RAW, exist_ok=True)
    idx = {"posts": {}}
    try:
        discover(idx, False)
        new_posts = [p for p in sorted(idx["posts"]) if p not in known_posts]
        for post in new_posts:
            html = _get(BASE + post)
            pdfs = sorted(set(re.findall(r'(?:href|src)="([^"]*\.pdf)"', html)))
            idx["posts"][post] = [u for u in pdfs if local_name(u) not in known_docs]
            time.sleep(1)
        idx["posts"] = {k: v for k, v in idx["posts"].items() if v}
        fetch_pdfs(idx)
    except Exception as e:  # noqa
        print("LỖI mạng/nguồn:", e, file=sys.stderr)
        print("Giữ nguyên dữ liệu cũ", OUT, file=sys.stderr)
        return 2
    st = Store()
    st.off = max([int(x["source_id"][1:]) for x in old["sources"] if re.match(r"^s\d+$", x["source_id"])] or [0])
    docs = []
    for post in sorted(idx["posts"]):
        for u in idx["posts"][post]:
            fp = os.path.join(RAW, local_name(u))
            if os.path.exists(fp):
                docs.append((parse_doc(fp, post), local_name(u)))
    docs.sort(key=lambda x: ((x[0]["year"] or 0), {"month": 1, "quarter": 2, "ytd": 3, "year": 4}.get(x[0]["kind"], 9), x[0]["n"] or 0))
    newdocs = []
    for r, fn in docs:
        fill_doc(st, r, fn)
        fill_extra(st, r, fn)
        newdocs.append({"file": fn, "post": r["post"], "period_kind": r["kind"], "year": r["year"], "n": r["n"],
                        "found": {"market": sorted(r["market"]), "main": sorted(r["main"]), "plan_next": sorted(r["plan_next"]),
                                  "summary": sorted(r["summary"]), "charts": len(r["charts"]),
                                  "prior_cur_chart": bool(r.get("prior_cur_chart"))}})
    finalize(st)
    now = dt.datetime.now(dt.timezone.utc).astimezone().isoformat(timespec="seconds")
    for x in st.sources:
        x["retrieved_at"] = now
    before = len(old["generation"]) + len(old["revenue"])
    gmap = {_gk(g): g for g in old["generation"]}
    for k, row in st.gen.items():
        row.pop("plan_source_id", None)
        cur = gmap.get(k)
        if cur is None:
            gmap[(row["plant_id"], row["frequency"], row["period_start"], row["period_end"], row["kind"])] = row
            continue
        for f, v in row.items():
            if f in ("field_sources", "accuracy"):
                cur.setdefault(f, {}).update(v)
            elif v is not None:
                cur[f] = v
    rmap = {_rk(r): r for r in old["revenue"]}
    for k, r in st.rev.items():
        cur = rmap.get(_rk(r))
        if cur is None:
            rmap[_rk(r)] = r
        else:
            cur.update({f: v for f, v in r.items() if v is not None})
    doc = dict(old)
    doc["generation"] = [gmap[k] for k in sorted(gmap)]
    doc["revenue"] = [rmap[k] for k in sorted(rmap)]
    doc["sources"] = old["sources"] + st.sources
    doc["documents"] = old.get("documents", []) + newdocs
    seen = {i["text"] for i in old["issues"]}
    doc["issues"] = old["issues"] + [i for i in st.issues if i["text"] not in seen]
    after = len(doc["generation"]) + len(doc["revenue"])
    if after < before:
        print("Số dòng giảm (%d -> %d): không ghi" % (before, after), file=sys.stderr)
        return 3
    doc["retrieved_at"] = now
    last = max((g["period_end"] for g in doc["generation"] if g["generation_gwh"] is not None and g["status"] != "plan"), default=None)
    doc["last_data_date"] = last
    class _S:  # dựng lại coverage từ dữ liệu đã gộp
        pass
    cs = _S()
    cs.gen = {(g["plant_id"], g["frequency"], g["period_start"], g["period_end"], g["kind"]): g for g in doc["generation"]}
    doc["coverage"] = coverage(cs)
    validate_schema(doc)
    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=1)
    os.replace(tmp, OUT)
    print("OK incremental: %d tài liệu mới; dòng %d -> %d; last=%s" % (len(newdocs), before, after, last))
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--backfill", action="store_true")
    ap.add_argument("--offline", action="store_true")
    ap.add_argument("--no-xlsx", action="store_true")
    a = ap.parse_args()
    if a.backfill or a.offline or not os.path.exists(OUT):
        return main_full(a)
    return main_incremental(a)


if __name__ == "__main__":
    sys.exit(main())
