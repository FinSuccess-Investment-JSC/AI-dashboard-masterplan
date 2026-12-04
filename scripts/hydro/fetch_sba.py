#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""SBA (CTCP Song Ba) - thu thap + chuan hoa san luong thuy dien (Khe Dien, Krong H'Nang).

Nguon: https://www.songba.vn/tinh-hinh-san-xuat  (form POST + CSRF token + cookie, cong khai, khong dang nhap)
  - thsx=day   : date_day=dd/mm/yyyy          -> the 2 nha may: cong suat van hanh/lap dat, san luong ngay/thang/nam (+ ke hoach nam),
                                                muc nuoc ho, luong mua  (lich su tu 2011-01-01)
  - thsx=month : factory_id=1|2, date_month=mm/yyyy -> bang tung ngay (cong suat, san luong, mua) + tong thang + luy ke nam / ke hoach
  - GET /tinh-hinh-san-xuat-chart              -> JSON 15 ngay gan nhat (truc ghi "triet kWh")

Cach dung:
  python scripts/hydro/fetch_sba.py [--backfill] [--no-days] [--normalize-only]
    mac dinh (incremental): tai lai thang hien tai + thang truoc, 7 ngay gan nhat, ngay/thang chua co.
    --backfill : tai toan bo 2011-01 -> nay (resume: bo qua file da co).
Bao ve: nguon loi -> giu nguyen data/hydro/sba.json cu, thoat ma 2 (loi mang) / 3 (schema/validation).
KHONG tu nhan/chia 1000 - xem phan issues ve don vi.
"""
import argparse, datetime as dt, html as htmllib, json, os, re, sys, time
from collections import defaultdict

import requests

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RAW = os.path.join(ROOT, "data", "raw", "hydro", "sba")
OUT = os.path.join(ROOT, "data", "hydro", "sba.json")
URL = "https://www.songba.vn/tinh-hinh-san-xuat"
CHART_URL = "https://www.songba.vn/tinh-hinh-san-xuat-chart"
START = dt.date(2011, 1, 1)           # thang som nhat co du lieu (2010-12 tro ve truoc rong)
UA = "Mozilla/5.0 (compatible; hydro-monitor/1.0; research, polite 1 req/s)"
RATE = 1.1
PLANTS = {1: ("sba-khe-dien", "NMTĐ Khe Diên"), 2: ("sba-krong-hnang", "NMTĐ Krông H'Năng")}
KIND = {"sba-khe-dien": "generated", "sba-krong-hnang": "commercial"}   # suy ra tu doi chieu BCTN 2025 (xem issues)
TITLE2PID = {"KHE DIÊN": "sba-khe-dien", "KRÔNG HNĂNG": "sba-krong-hnang"}


class FetchError(Exception):
    pass


# ----------------------------------------------------------------- HTTP
class Client:
    def __init__(self):
        self.s = requests.Session()
        self.s.headers["User-Agent"] = UA
        self.token = None
        self.last = 0.0
        self.n = 0

    def _wait(self):
        d = RATE - (time.time() - self.last)
        if d > 0:
            time.sleep(d)

    def _req(self, method, url, **kw):
        err = None
        for att in range(5):
            self._wait()
            try:
                r = self.s.request(method, url, timeout=40, **kw)
                self.last = time.time()
                self.n += 1
                if r.status_code == 419:       # token het han
                    self.token = None
                    kw = self._refresh(kw)
                    continue
                if r.status_code == 200:
                    return r
                err = "HTTP %s" % r.status_code
            except requests.RequestException as e:
                self.last = time.time()
                err = repr(e)
            time.sleep(2 ** (att + 1))
        raise FetchError("%s %s: %s" % (method, url, err))

    def _refresh(self, kw):
        self.get_token()
        if "data" in kw:
            kw["data"]["_token"] = self.token
        return kw

    def get_token(self):
        r = self._req("GET", URL)
        m = re.search(r'name="_token" value="([^"]+)"', r.text)
        if not m:
            raise FetchError("khong tim thay _token")
        self.token = m.group(1)

    def post(self, data):
        if not self.token:
            self.get_token()
        d = dict(data, _token=self.token)
        return self._req("POST", URL, data=d).text

    def chart(self):
        return self._req("GET", CHART_URL).text


# ----------------------------------------------------------------- raw extract
def day_fragment(h):
    i = h.find('<div class="row mt-3">')
    j = h.find("<hr>", i)
    if i < 0 or j < 0:
        raise FetchError("khong tim thay khoi the ngay")
    return h[i:j]


def month_fragment(h):
    i = h.find("Tổng sản lượng</h6>")
    if i < 0:
        return None
    a = h.rfind('<div class="card">', 0, i)
    b = h.find("</table>", i)
    if a < 0 or b < 0:
        raise FetchError("khong tim thay bang thang")
    return h[a:b + 8]


def read(p):
    with open(p, encoding="utf8") as f:
        return f.read()


def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    tmp = p + ".tmp"
    with open(tmp, "w", encoding="utf8", newline="\n") as f:
        f.write(s)
    os.replace(tmp, p)


DAY_BLOCK = re.compile(r"<!--SBA-DAY (\d{4}-\d\d-\d\d) retrieved=(\S+)-->\n(.*?)\n<!--/SBA-DAY-->", re.S)


def day_file(y, m):
    return os.path.join(RAW, "day", "%04d-%02d.html" % (y, m))


def month_file(fid, y, m):
    return os.path.join(RAW, "month", "f%d_%04d-%02d.html" % (fid, y, m))


def load_day_blocks(y, m):
    p = day_file(y, m)
    if not os.path.exists(p):
        return {}
    out = {}
    for d, ts, body in DAY_BLOCK.findall(read(p)):
        out[d] = (ts, body)         # khoi sau cung thang
    return out


def now_iso():
    return dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def months(a, b):
    y, m = a.year, a.month
    while (y, m) <= (b.year, b.month):
        yield y, m
        m += 1
        if m == 13:
            y, m = y + 1, 1


def fetch_all(cli, backfill, with_days, today, d_from=None, d_to=None, days_only=False):
    n_new = 0
    # ---- thang
    for y, m in ([] if days_only else months(START if backfill else dt.date(today.year, today.month, 1) - dt.timedelta(days=40), today)):
        if (y, m) < (START.year, START.month):
            continue
        recent = (y, m) >= ((today.replace(day=1) - dt.timedelta(days=1)).year, (today.replace(day=1) - dt.timedelta(days=1)).month)
        for fid in (1, 2):
            p = month_file(fid, y, m)
            if os.path.exists(p) and not recent:
                continue
            h = cli.post({"factory_id": str(fid), "date_month": "%02d/%04d" % (m, y), "thsx": "month"})
            frag = month_fragment(h)
            if frag is None:
                write(p, "<!--empty retrieved=%s-->\n" % now_iso())
            else:
                write(p, "<!--retrieved=%s-->\n%s\n" % (now_iso(), frag))
            n_new += 1
        if n_new and n_new % 20 == 0:
            print("  thang: %04d-%02d (%d request)" % (y, m, cli.n), flush=True)
    if not with_days:
        return
    # ---- ngay
    d0 = START if backfill else today - dt.timedelta(days=10)
    cur = max(d_from or d0, START)
    end = min(d_to or today, today)
    blocks_cache = {}
    cnt = 0
    while cur <= end:
        key = (cur.year, cur.month)
        if key not in blocks_cache:
            blocks_cache = {key: load_day_blocks(*key)}
        have = blocks_cache[key]
        iso = cur.isoformat()
        stale = (today - cur).days <= 6
        if iso in have and not stale:
            cur += dt.timedelta(days=1)
            continue
        h = cli.post({"date_day": cur.strftime("%d/%m/%Y"), "thsx": "day"})
        frag = day_fragment(h)
        ts = now_iso()
        with open(day_file(*key), "a", encoding="utf8", newline="\n") if os.path.isdir(os.path.dirname(day_file(*key))) else _mk(day_file(*key)) as f:
            f.write("<!--SBA-DAY %s retrieved=%s-->\n%s\n<!--/SBA-DAY-->\n" % (iso, ts, frag.strip()))
        have[iso] = (ts, frag)
        cnt += 1
        if cnt % 100 == 0:
            print("  ngay: %s (%d request)" % (iso, cli.n), flush=True)
        cur += dt.timedelta(days=1)
    # bieu do 15 ngay (snapshot)
    if days_only:
        return
    ch = cli.chart()
    write(os.path.join(RAW, "chart", "chart_%s.json" % today.isoformat()), ch)


def _mk(p):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    return open(p, "a", encoding="utf8", newline="\n")


# ----------------------------------------------------------------- parse
def num(s):
    """'0,0828' -> 0.0828 ; '40.0000' -> 40.0 ; '---' / '' -> None. Dinh dang tron dau phay/cham (ghi issues)."""
    s = htmllib.unescape(s).replace("\xa0", " ").strip()
    if s in ("", "-", "--", "---"):
        return None
    if "," in s and "." in s:
        s = s.replace(".", "").replace(",", ".")
    elif "," in s:
        s = s.replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return None


def clean(c):
    return re.sub(r"\s+", " ", htmllib.unescape(re.sub(r"<[^>]+>", " ", c))).strip()


def parse_day_fragment(frag):
    """-> {plant_id: dict} ; gia tri None neu trong."""
    out = {}
    for card in frag.split('<h6 class="card-title')[1:]:
        title = clean(card.split(">", 1)[1].split("</h6>")[0]).upper()
        pid = None
        for k, v in TITLE2PID.items():
            if k in title:
                pid = v
        if not pid:
            raise FetchError("khong nhan ra nha may: %s" % title)
        rec = {}
        for row in re.findall(r"<tr>(.*?)</tr>", card, re.S):
            cells = [clean(c) for c in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
            if len(cells) < 2:
                continue
            lab, val = cells[0], cells[1]
            if lab.startswith("Công suất"):
                a = [num(x) for x in val.split("/")] + [None, None]
                rec["cap_op"], rec["cap_inst"] = a[0], a[1]
            elif "trong ngày" in lab:
                rec["day"] = num(val)
            elif "trong tháng" in lab:
                rec["mtd"] = num(val)
            elif "trong năm" in lab:
                a = [num(x) for x in val.split("/")] + [None, None]
                rec["ytd"], rec["plan_year"] = a[0], a[1]
            elif lab.startswith("Mực nước"):
                rec["level"] = num(val)
            elif lab.startswith("Lượng mưa"):
                rec["rain"] = num(val)
        out[pid] = rec
    return out


def parse_month_fragment(frag):
    """-> {'month_total','ytd','plan_year','rows':[(date, cap, gen, rain)], 'unit_label'}"""
    r = {"rows": []}
    m = re.search(r"Sản lượng tháng:\s*</span>\s*<span[^>]*>(.*?)</span>\s*<span>\((.*?)\)</span>", frag, re.S)
    if m:
        r["month_total"], r["unit_label_month"] = num(clean(m.group(1))), clean(m.group(2))
    m = re.search(r"Sản lượng năm:\s*</span>\s*<span[^>]*>(.*?)</span>\s*<span>\s*/\s*</span>\s*<span[^>]*>(.*?)</span>\s*<span>\((.*?)\)</span>", frag, re.S)
    if m:
        r["ytd"], r["plan_year"], r["unit_label_year"] = num(clean(m.group(1))), num(clean(m.group(2))), clean(m.group(3))
    hdr = re.search(r"<thead.*?</thead>", frag, re.S)
    r["header"] = [clean(x) for x in re.findall(r"<th[^>]*>(.*?)</th>", hdr.group(0), re.S)] if hdr else []
    for row in re.findall(r"<tr>(.*?)</tr>", frag.split("<tbody>")[-1], re.S):
        c = [clean(x) for x in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
        if len(c) == 4 and re.fullmatch(r"\d\d/\d\d/\d{4}", c[0]):
            d = dt.datetime.strptime(c[0], "%d/%m/%Y").date()
            r["rows"].append((d, num(c[1]), num(c[2]), num(c[3])))
    return r


# ----------------------------------------------------------------- normalize
def load_months():
    out = {}   # (pid, y, m) -> parsed
    for fid, (pid, _) in PLANTS.items():
        for y, m in months(START, dt.date.today()):
            p = month_file(fid, y, m)
            if not os.path.exists(p):
                continue
            t = read(p)
            if t.startswith("<!--empty"):
                continue
            out[(pid, y, m)] = parse_month_fragment(t)
    return out


def load_days():
    out = {}   # (pid, date) -> rec
    blank = defaultdict(list)
    d = os.path.join(RAW, "day")
    if not os.path.isdir(d):
        return out, blank
    for fn in sorted(os.listdir(d)):
        for iso, (ts, body) in load_day_blocks(int(fn[:4]), int(fn[5:7])).items():
            recs = parse_day_fragment(body)
            date = dt.date.fromisoformat(iso)
            for pid, r in recs.items():
                if all(r.get(k) is None for k in ("day", "mtd", "ytd", "cap_op", "level", "rain")):
                    blank[pid].append(iso)
                else:
                    r["retrieved"] = ts
                    out[(pid, date)] = r
    return out, blank


def close(a, b, rel=0.005, ab=0.0015):
    return abs(a - b) <= max(ab, rel * max(abs(a), abs(b)))


def coverage(gen, hyd):
    cov = []
    for pid in (p[0] for p in PLANTS.values()):
        for fr in ("day", "month", "year"):
            rows = [g for g in gen if g["plant_id"] == pid and g["frequency"] == fr]
            if not rows:
                continue
            ps = sorted(g["period_start"] for g in rows)
            miss = []
            if fr == "day":
                a, b = dt.date.fromisoformat(ps[0]), dt.date.fromisoformat(ps[-1])
                have = set(ps)
                allmiss = [(a + dt.timedelta(days=i)).isoformat() for i in range((b - a).days + 1) if (a + dt.timedelta(days=i)).isoformat() not in have]
                miss = allmiss[:200]
                if len(allmiss) > 200:
                    miss.append("... +%d" % (len(allmiss) - 200))
            cov.append({"plant_id": pid, "frequency": fr, "first": ps[0], "last": max(g["period_end"] for g in rows), "n_obs": len(rows), "missing_periods": miss})
        hh = [h for h in hyd if h["plant_id"] == pid and h["upstream_level_m"] is not None]
        if hh:
            cov.append({"plant_id": pid, "frequency": "hydrology:upstream_level_m", "first": min(h["observation_date"] for h in hh), "last": max(h["observation_date"] for h in hh), "n_obs": len(hh), "missing_periods": []})
    return cov


def build(mon, days, blank, full=True):
    """Dung doi tuong sba.json tu du lieu da parse (mon, days). full=False: chi cua so gan day (CI)."""
    now = now_iso()
    issues, gen, hyd, plan_rows = [], [], [], []
    srcs = [
        {"source_id": "s_month", "url": URL, "document": "Tình hình sản xuất - thông tin theo tháng (POST thsx=month, factory_id, date_month)",
         "page": None, "extraction_method": "form_post", "publication_date": None, "retrieved_at": now, "raw_file": "data/raw/hydro/sba/month/f{1|2}_YYYY-MM.html"},
        {"source_id": "s_day", "url": URL, "document": "Tình hình sản xuất - thông tin theo ngày (POST thsx=day, date_day)",
         "page": None, "extraction_method": "form_post", "publication_date": None, "retrieved_at": now, "raw_file": "data/raw/hydro/sba/day/YYYY-MM.html (khối thẻ nhà máy từng ngày, đã bỏ form/token)"},
        {"source_id": "s_chart", "url": CHART_URL, "document": "Biểu đồ 15 ngày gần nhất (trục ghi 'triệu KWh')", "page": None,
         "extraction_method": "api_json", "publication_date": None, "retrieved_at": now, "raw_file": "data/raw/hydro/sba/chart/chart_YYYY-MM-DD.json"},
        {"source_id": "s_plants", "url": "https://www.songba.vn/gioi-thieu/cac-nha-may", "document": "Giới thiệu các nhà máy (thông số thiết kế)", "page": None,
         "extraction_method": "html_parser", "publication_date": None, "retrieved_at": now, "raw_file": "data/raw/hydro/sba/pages/cac-nha-may.html"},
        {"source_id": "s_ar2025", "url": "https://www.songba.vn/quan-he-co-dong/bao-cao-thuong-nien/1042-bao-cao-thuong-nien-nam-2025-annual-report-2025", "document": "Báo cáo thường niên 2025 SBA (PDF Google Drive), dùng đối chiếu đơn vị/sản lượng thương phẩm", "page": 18,
         "extraction_method": "pdf_table", "publication_date": "2026-03-24", "retrieved_at": now, "raw_file": "data/raw/hydro/sba/pages/ar2025.pdf"},
    ]
    # ---------- ngay (bang thang la nguon chinh)
    daily = {}      # (pid,date) -> (cap,gen,rain)
    for (pid, y, m), r in sorted(mon.items()):
        seen = {}
        for d, cap, g, rain in r["rows"]:
            if d in seen:
                if seen[d] != (cap, g, rain):
                    issues.append({"level": "warn", "text": "%s %s: dòng ngày trùng với giá trị khác nhau trong bảng tháng %02d/%d %s vs %s - giữ dòng đầu" % (pid, d, m, y, seen[d], (cap, g, rain))})
                else:
                    issues.append({"level": "info", "text": "%s %s: dòng ngày trùng y hệt trong bảng tháng %02d/%d - dedupe" % (pid, d, m, y)})
                continue
            if (d.year, d.month) != (y, m):
                issues.append({"level": "warn", "text": "%s: dòng ngày %s nằm ngoài tháng yêu cầu %02d/%d - bỏ qua" % (pid, d, m, y)})
                continue
            seen[d] = (cap, g, rain)
            daily[(pid, d)] = (cap, g, rain)
    keys = sorted(set(daily) | set(days))
    cap_hist = defaultdict(lambda: defaultdict(set))
    mism_day = []
    for pid, d in keys:
        dr = days.get((pid, d))
        mr = daily.get((pid, d))
        if mr and mr[1] is not None:
            g, src = mr[1], "s_month"
        elif dr and dr.get("day") is not None:
            g, src = dr["day"], "s_day"
        else:
            continue
        if mr and dr and dr.get("day") is not None and mr[1] is not None and not close(mr[1], dr["day"], 0.0, 0.00005):
            mism_day.append((pid, d.isoformat(), mr[1], dr["day"]))
        gen.append({"plant_id": pid, "frequency": "day", "period_start": d.isoformat(), "period_end": d.isoformat(),
                    "generation_gwh": g, "kind": KIND[pid], "status": "actual",
                    "mtd_gwh": None, "qtd_gwh": None, "ytd_gwh": None,
                    "plan_gwh": None, "qc_gwh": None, "orig_value": g, "orig_unit": "triệu kWh", "source_id": src})
        if dr and dr.get("cap_inst") is not None:
            cap_hist[pid][d.year].add(dr["cap_inst"])
    if mism_day:
        issues.append({"level": "warn", "text": "%d ngày có sản lượng bảng tháng ≠ thẻ ngày (>0.00005); ví dụ %s" % (len(mism_day), mism_day[:5])})
    # ---------- thuy van
    for pid, d in keys:
        dr = days.get((pid, d)) or {}
        mr = daily.get((pid, d))
        lvl = dr.get("level")
        rain = mr[2] if mr and mr[2] is not None else dr.get("rain")
        cap = mr[0] if mr and mr[0] is not None else dr.get("cap_op")
        if lvl is None and rain is None and cap is None:
            continue
        hyd.append({"plant_id": pid, "observation_date": d.isoformat(), "upstream_level_m": lvl, "downstream_level_m": None, "inflow_m3s": None,
                    "turbine_flow_m3s": None, "spill_flow_m3s": None, "total_discharge_m3s": None, "rainfall_mm": rain,
                    "operating_capacity_mw": cap, "source_id": "s_day" if lvl is not None else "s_month"})
    # ---------- thang
    today = dt.date.today()
    sum_bad, ytd_bad, mtd_bad = [], [], []
    for (pid, y, m), r in sorted(mon.items()):
        if r.get("month_total") is None:
            continue
        last = (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1))
        complete = last < today - dt.timedelta(days=1)
        ds = [daily[(pid, d)][1] for d in (dt.date(y, m, i) for i in range(1, last.day + 1)) if (pid, d) in daily and daily[(pid, d)][1] is not None]
        nd = len(ds)
        if complete and nd == last.day and not close(sum(ds), r["month_total"], 0.003, 0.002):
            sum_bad.append((pid, "%d-%02d" % (y, m), round(sum(ds), 4), r["month_total"]))
        if complete and nd != last.day:
            issues.append({"level": "warn", "text": "%s %d-%02d: bảng tháng thiếu %d/%d ngày" % (pid, y, m, last.day - nd, last.day)})
        dl = days.get((pid, last))
        if complete and dl and dl.get("mtd") is not None and not close(dl["mtd"], r["month_total"], 0.003, 0.002):
            mtd_bad.append((pid, "%d-%02d" % (y, m), r["month_total"], dl["mtd"]))
        gen.append({"plant_id": pid, "frequency": "month", "period_start": "%d-%02d-01" % (y, m), "period_end": last.isoformat(),
                    "generation_gwh": r["month_total"], "kind": KIND[pid],
                    "status": "actual" if complete else "partial_mtd", "mtd_gwh": None if complete else r["month_total"],
                    "qtd_gwh": None, "ytd_gwh": None, "plan_gwh": None, "qc_gwh": None,
                    "orig_value": r["month_total"], "orig_unit": "triệu kWh", "source_id": "s_month"})
    if sum_bad:
        issues.append({"level": "warn", "text": "%d tháng có tổng tháng công bố ≠ tổng các ngày (>0.3%%); ví dụ %s" % (len(sum_bad), sum_bad[:8])})
    if mtd_bad:
        issues.append({"level": "warn", "text": "%d tháng có tổng tháng ≠ lũy kế tháng ở thẻ ngày cuối tháng; ví dụ %s" % (len(mtd_bad), mtd_bad[:8])})
    # ---------- nam: luy ke tai 31/12 (the ngay) hoac bang thang 12 ; ke hoach
    plan_obs = defaultdict(lambda: defaultdict(int))
    for (pid, y, m), r in mon.items():
        if r.get("plan_year") is not None:
            plan_obs[(pid, y)][r["plan_year"]] += 1
    for (pid, d), r in days.items():
        if r.get("plan_year") is not None:
            plan_obs[(pid, d.year)][r["plan_year"]] += 1
    for pid in (p[0] for p in PLANTS.values()):
        for y in range(START.year, today.year + 1):
            obs = defaultdict(int)
            for m in range(1, 13):
                r = mon.get((pid, y, m))
                if r and r.get("ytd") is not None:
                    obs[r["ytd"]] += 1
            for (p2, d), r in days.items():
                if p2 == pid and d.year == y and r.get("ytd") is not None:
                    obs[r["ytd"]] += 1
            if not obs:
                continue
            if len(obs) > 1:
                issues.append({"level": "warn", "text": "%s %d: 'sản lượng năm' hiển thị nhiều giá trị khác nhau %s - lấy giá trị phổ biến nhất" % (pid, y, dict(obs))})
            v = max(obs.items(), key=lambda kv: kv[1])[0]
            if y < today.year:
                ms = [mon[(pid, y, m)]["month_total"] for m in range(1, 13) if (pid, y, m) in mon and mon[(pid, y, m)].get("month_total") is not None]
                if len(ms) == 12 and not close(sum(ms), v, 0.005, 0.01):
                    ytd_bad.append((pid, y, round(sum(ms), 4), v))
                if len(ms) < 12:
                    issues.append({"level": "warn", "text": "%s %d: chỉ có %d/12 tháng; sản lượng năm vẫn lấy từ số công bố" % (pid, y, len(ms))})
                gen.append({"plant_id": pid, "frequency": "year", "period_start": "%d-01-01" % y, "period_end": "%d-12-31" % y,
                            "generation_gwh": v, "kind": KIND[pid], "status": "actual", "mtd_gwh": None, "qtd_gwh": None, "ytd_gwh": v,
                            "plan_gwh": None, "qc_gwh": None, "orig_value": v, "orig_unit": "triệu kWh", "source_id": "s_month"})
            else:
                ld = max([d for (p2, d) in days if p2 == pid and d.year == y] or [today])
                gen.append({"plant_id": pid, "frequency": "year", "period_start": "%d-01-01" % y, "period_end": ld.isoformat(),
                            "generation_gwh": v, "kind": KIND[pid], "status": "partial_ytd", "mtd_gwh": None, "qtd_gwh": None, "ytd_gwh": v,
                            "plan_gwh": None, "qc_gwh": None, "orig_value": v, "orig_unit": "triệu kWh", "source_id": "s_month"})
    if ytd_bad:
        issues.append({"level": "warn", "text": "%d năm có lũy kế năm công bố ≠ tổng 12 tháng (>0.5%%): %s" % (len(ytd_bad), ytd_bad)})
    for (pid, y), c in sorted(plan_obs.items()):
        best = max(c.items(), key=lambda kv: kv[1])[0]
        plan_rows.append({"plant_id": pid, "year": y, "plan_gwh": best, "plan_revenue_vnd": None, "version": "không rõ", "source_id": "s_day"})
        if len(c) > 1:
            issues.append({"level": "info", "text": "%s %d: kế hoạch năm hiển thị nhiều giá trị %s (số lần quan sát) - lấy giá trị phổ biến nhất; có thể là kế hoạch điều chỉnh giữa năm" % (pid, y, dict(c))})
    # ---------- kiem tra cong suat <-> san luong
    inst = {"sba-khe-dien": 15.0, "sba-krong-hnang": 64.0}
    over = []
    maxgen = defaultdict(float)
    for g in gen:
        if g["frequency"] != "day":
            continue
        pid = g["plant_id"]
        d = dt.date.fromisoformat(g["period_start"])
        dr = days.get((pid, d)) or {}
        mw = dr.get("cap_inst") or inst[pid]
        lim = mw * 24 / 1000.0
        maxgen[pid] = max(maxgen[pid], g["generation_gwh"])
        if g["generation_gwh"] > lim * 1.01:
            over.append((pid, g["period_start"], g["generation_gwh"], round(lim, 4)))
    if over:
        issues.append({"level": "warn", "text": "%d ngày có sản lượng > công suất lắp đặt×24h (+1%%) khi đọc giá trị như triệu kWh=GWh; ví dụ %s" % (len(over), over[:10])})
    for pid, v in maxgen.items():
        issues.append({"level": "info", "text": "%s: sản lượng ngày lớn nhất %.4f (đơn vị gốc); giới hạn lý thuyết %.3f GWh/ngày (%.0f MW×24h)" % (pid, v, inst[pid] * 0.024, inst[pid])})
    zs = defaultdict(list)
    for g in gen:
        if g["frequency"] == "day" and g["generation_gwh"] == 0:
            zs[g["period_start"]].append(g["plant_id"])
    zero_both = sorted(d for d, p in zs.items() if len(p) == 2)
    nz = sum(len(p) for p in zs.values())
    issues.append({"level": "info", "text": "%d ngày-nhà máy sản lượng = 0 (giữ số gốc 0 vì nguồn công bố 0; có thể ngừng máy hoặc chưa cập nhật); %d ngày cả hai nhà máy cùng = 0 (ví dụ %s)" % (nz, len(zero_both), zero_both[:6])})
    zc = [(g["plant_id"], g["period_start"]) for g in gen if g["frequency"] == "day" and g["generation_gwh"] == 0 and (days.get((g["plant_id"], dt.date.fromisoformat(g["period_start"]))) or {}).get("cap_op")]
    if zc:
        issues.append({"level": "warn", "text": "%d ngày sản lượng = 0 nhưng công suất vận hành > 0 (nghi chưa cập nhật); ví dụ %s" % (len(zc), zc[:6])})
    for pid, lst in blank.items():
        issues.append({"level": "info", "text": "%s: %d ngày thẻ ngày rỗng (chưa công bố, KHÔNG coi là 0); ví dụ %s" % (pid, len(lst), sorted(lst)[:5])})
    for pid, hy in cap_hist.items():
        issues.append({"level": "info", "text": "%s: công suất lắp đặt hiển thị theo năm (MW): %s" % (pid, {y: sorted(v) for y, v in sorted(hy.items())})})
    issues.insert(0, {"level": "warn", "text": "ĐƠN VỊ: trang songba.vn ghi nhãn 'Sản lượng (MWh)' ở thẻ ngày và bảng tháng, nhưng ghi '(triệu kWh)' ở tổng tháng/năm trên trang tháng và trên trục biểu đồ 15 ngày (GET /tinh-hinh-san-xuat-chart). Giá trị số giống nhau ở các nơi. Nhãn 'MWh' nhiều khả năng sai; đơn vị gốc được xác định là triệu kWh (=GWh). Cơ sở: (1) Khe Diên 15 MW x 24h = 0.36 GWh/ngày, ngày lớn nhất ~0.36 (nếu là MWh thì chỉ 0.1% công suất, bất khả thi); (2) điện lượng thiết kế bình quân năm Khe Diên Eo = 40,64 triệu kWh, Krông H'Năng Eo = 247,72 triệu kWh (trang Các nhà máy) cùng bậc với lũy kế năm công bố; (3) kế hoạch năm hiển thị cùng bậc. Không nhân/chia 1000: orig_unit='triệu kWh', generation_gwh = giá trị gốc. ĐÃ ĐỐI CHIẾU Báo cáo thường niên 2025 (p.18, bảng 'Tình hình hoạt động SXKD', sản lượng điện THƯƠNG PHẨM, triệu kWh): Khe Diên 2024 = 50,72 / 2025 = 69,84 (KH 2025 = 40,00); Krông H'Năng 2024 = 142,16 / 2025 = 238,58 (KH 2025 = 150,00); tổng 2025 = 308,42. Website: Khe Diên 50,9826 / 70,1992 (kế hoạch 40); Krông H'Năng 142,1932 / 238,5856 (kế hoạch 150). Cùng đơn vị triệu kWh, chênh Khe Diên +0,5%, Krông H'Năng ~0% - xác nhận đơn vị triệu kWh, không có lỗi hệ số 1.000. BCTN ghi công suất Khe Diên mở rộng từ 9 MW lên 15 MW (p.8, p.61) - giải thích con số 15 MW."})
    issues.append({"level": "warn", "text": "NGỮ NGHĨA LŨY KẾ: 'tổng sản lượng trong tháng/năm' ở thẻ ngày và 'sản lượng năm' ở trang tháng KHÔNG phải lũy kế tới ngày được chọn mà là tổng của cả tháng/năm chứa ngày đó tại thời điểm truy cập (vd. thẻ ngày 01/01/2020 đã hiện tổng cả tháng 1/2020 và tổng cả năm 2020). Vì vậy không dùng làm mtd/ytd theo ngày: mtd_gwh/ytd_gwh ở dòng ngày để null; chỉ dùng làm tổng tháng/năm và để đối chiếu."})
    nd_days = len({d for (p, d) in days if p == "sba-khe-dien"})
    expected = (today - START).days
    if full and nd_days < expected - 10:
        have = sorted(d for (p, d) in days if p == "sba-khe-dien")
        issues.append({"level": "warn", "text": "MỰC NƯỚC HỒ (chỉ có ở thẻ ngày, Khe Diên): mới tải %d/%d ngày thẻ ngày (cửa sổ gần đây từ 2024-10-01 + một phần 2011-2012). Mực nước hồ các ngày chưa tải (2011 → 2024-09, trừ phần đã có) chưa tải, không dùng cho dashboard (dashboard chỉ cần ~800 ngày cuối). Tải bổ sung nếu cần: `python scripts/hydro/fetch_sba.py --days-only --from YYYY-MM-DD --to YYYY-MM-DD` (resume, ~2.5s/request) rồi `--normalize-only`. Sản lượng/công suất/mưa đã đủ từ bảng tháng." % (nd_days, expected)})
    issues.append({"level": "info", "text": "Dấu thập phân trộn: thẻ ngày/bảng tháng dùng dấu phẩy (0,0828) nhưng kế hoạch năm ở trang tháng dùng dấu chấm (40.0000); đã parse đúng. Nguồn không có: lưu lượng về, lưu lượng xả, mực nước hạ lưu, doanh thu. Mực nước hồ chỉ có Khe Diên (Krông H'Năng hiển thị '---'). Không có trường 'mức hoàn thành kế hoạch' riêng; chỉ có lũy kế năm / kế hoạch năm (ytd/plan)."})
    issues.append({"level": "info", "text": "kind suy luận từ đối chiếu BCTN 2025 (thương phẩm): Krông H'Năng website ≈ thương phẩm (chênh <0,01%) nên kind='commercial'; Khe Diên website cao hơn thương phẩm ~0,5% (điện tự dùng/tổn thất) nên kind='generated'. Nguồn web không nêu rõ, đây là suy luận - cần xác minh nếu dùng so sánh chéo. Khe Diên: trang giới thiệu ghi công suất lắp máy 9 MW (2x4.5) là bản cũ; đã mở rộng lên 15 MW (BCTN 2025 p.8/p.61, vay OCB 2019); thẻ ngày hiển thị 9 MW tới khoảng 2019-2020 rồi 15 MW (xem công suất theo năm). Ngày COD mở rộng chưa rõ."})
    plants = [
        {"plant_id": "sba-khe-dien", "name": "NMTĐ Khe Diên", "aliases": ["Khe Diên"], "owner_ticker": "SBA", "economic_ownership_pct": None,
         "installed_capacity_mw": 15.0, "capacity_source": "s_day", "province": "Đà Nẵng (xã Quế Phước; trước đây Quảng Nam)", "river_basin": "Khe Diên", "cod": "2007-05-28", "status": "operating"},
        {"plant_id": "sba-krong-hnang", "name": "NMTĐ Krông H'Năng", "aliases": ["Krông H'năng", "Krông HNăng"], "owner_ticker": "SBA", "economic_ownership_pct": None,
         "installed_capacity_mw": 64.0, "capacity_source": "s_plants", "province": "Đắk Lắk (xã Ea Ly)", "river_basin": "Krông H'Năng (bậc thang Sông Ba)", "cod": None, "status": "operating"},
    ]
    cov = coverage(gen, hyd)
    last_date = max(g["period_end"] for g in gen if g["frequency"] == "day")
    obj = {"schema": 1, "source": "sba", "tickers": ["SBA"], "retrieved_at": now, "last_data_date": last_date,
           "plants": plants, "generation": gen, "hydrology": hyd, "revenue": [], "plan": plan_rows, "sources": srcs, "coverage": cov, "issues": issues}
    return obj


def dumps_compact(o):
    """JSON gon: moi ban ghi 1 dong, khong thut le (giam ~50% dung luong, van diff duoc theo dong)."""
    def d(x):
        return json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    parts = []
    for k, v in o.items():
        if isinstance(v, list) and v and isinstance(v[0], dict):
            parts.append(d(k) + ":[\n" + ",\n".join(d(i) for i in v) + "\n]")
        else:
            parts.append(d(k) + ":" + d(v))
    return "{\n" + ",\n".join(parts) + "\n}\n"


def save(obj):
    errs = validate(obj)
    if errs:
        print("SCHEMA LOI:\n  " + "\n  ".join(errs[:20]), file=sys.stderr)
        return 3
    write(OUT, dumps_compact(obj))
    print("ghi %s: %d generation, %d hydrology, %d plan, %d issues, last=%s" % (OUT, len(obj["generation"]), len(obj["hydrology"]), len(obj["plan"]), len(obj["issues"]), obj["last_data_date"]))
    return 0


def normalize_main():
    """Dung lai TOAN BO tu data/raw (--backfill / --offline / --normalize-only)."""
    mon = load_months()
    days, blank = load_days()
    if not mon:
        print("khong co du lieu thang trong raw -> khong ghi", file=sys.stderr)
        return 3
    obj = build(mon, days, blank, full=True)
    if os.path.exists(OUT):
        old = json.load(open(OUT, encoding="utf8"))
        for k in ("generation", "hydrology", "plan"):
            if len(obj[k]) < len(old[k]):
                print("so dong %s giam %d -> %d: khong ghi" % (k, len(old[k]), len(obj[k])), file=sys.stderr)
                return 3
    return save(obj)


# ----------------------------------------------------------------- incremental (CI): khong can data/raw
KEYS = {"generation": lambda r: (r["plant_id"], r["frequency"], r["period_start"], r["kind"]),
        "hydrology": lambda r: (r["plant_id"], r["observation_date"]),
        "plan": lambda r: (r["plant_id"], r["year"])}


def merge(old, new):
    """Gop new vao old theo khoa; so moi ghi de so cu; hydrology: truong None cua ban moi khong xoa so cu."""
    for tbl, kf in KEYS.items():
        idx = {kf(r): i for i, r in enumerate(old[tbl])}
        for r in new[tbl]:
            k = kf(r)
            if k in idx:
                o = old[tbl][idx[k]]
                if tbl == "hydrology":
                    for f, v in r.items():
                        if v is not None:
                            o[f] = v
                else:
                    old[tbl][idx[k]] = r
            else:
                idx[k] = len(old[tbl])
                old[tbl].append(r)
        old[tbl].sort(key=lambda r: tuple(str(x) for x in kf(r)))
    for s_ in new["sources"]:
        hit = [o for o in old["sources"] if o["source_id"] == s_["source_id"]]
        if hit:
            hit[0]["retrieved_at"] = s_["retrieved_at"]
        else:
            old["sources"].append(s_)
    old["retrieved_at"] = new["retrieved_at"]
    old["last_data_date"] = max(g["period_end"] for g in old["generation"] if g["frequency"] == "day")
    old["coverage"] = coverage(old["generation"], old["hydrology"])
    return old


def skip_raw():
    return os.environ.get("CI") not in (None, "", "0") or os.environ.get("HYDRO_NO_RAW") not in (None, "", "0")


def incremental(cli, today):
    """Tai thang hien tai + thang truoc (2 nha may) va 9 ngay gan nhat; parse trong bo nho."""
    mon, days, blank = {}, {}, defaultdict(list)
    prev = today.replace(day=1) - dt.timedelta(days=1)
    for y, m in ((prev.year, prev.month), (today.year, today.month)):
        for fid, (pid, _) in PLANTS.items():
            h = cli.post({"factory_id": str(fid), "date_month": "%02d/%04d" % (m, y), "thsx": "month"})
            frag = month_fragment(h)
            if frag is None:
                continue
            if not skip_raw():
                write(month_file(fid, y, m), "<!--retrieved=%s-->\n%s\n" % (now_iso(), frag))
            mon[(pid, y, m)] = parse_month_fragment(frag)
    for i in range(8, -1, -1):
        d = today - dt.timedelta(days=i)
        h = cli.post({"date_day": d.strftime("%d/%m/%Y"), "thsx": "day"})
        frag = day_fragment(h)
        if not skip_raw():
            with _mk(day_file(d.year, d.month)) as f:
                f.write("<!--SBA-DAY %s retrieved=%s-->\n%s\n<!--/SBA-DAY-->\n" % (d.isoformat(), now_iso(), frag.strip()))
        for pid, r in parse_day_fragment(frag).items():
            if all(r.get(k) is None for k in ("day", "mtd", "ytd", "cap_op", "level", "rain")):
                blank[pid].append(d.isoformat())
            else:
                days[(pid, d)] = r
    return mon, days, blank


def incremental_main():
    if not os.path.exists(OUT):
        print("chua co %s - chay --backfill truoc" % OUT, file=sys.stderr)
        return 3
    old = json.load(open(OUT, encoding="utf8"))
    before = {k: len(old[k]) for k in KEYS}
    cli = Client()
    try:
        mon, days, blank = incremental(cli, dt.date.today())
    except FetchError as e:
        print("LOI MANG/NGUON: %s - giu nguyen du lieu cu" % e, file=sys.stderr)
        return 2
    if not mon:
        print("trang thang rong - giu nguyen du lieu cu", file=sys.stderr)
        return 2
    new = build(mon, days, blank, full=False)
    merged = merge(old, new)
    after = {k: len(merged[k]) for k in KEYS}
    if any(after[k] < before[k] for k in KEYS):
        print("so dong giam %s -> %s: khong ghi" % (before, after), file=sys.stderr)
        return 3
    print("incremental (%d request): truoc %s sau %s" % (cli.n, before, after))
    return save(merged)


def validate(o):
    e = []
    for k in ("schema", "source", "tickers", "retrieved_at", "last_data_date", "plants", "generation", "hydrology", "revenue", "plan", "sources", "coverage", "issues"):
        if k not in o:
            e.append("thieu khoa " + k)
    if e:
        return e
    pids = {p["plant_id"] for p in o["plants"]}
    sids = {s["source_id"] for s in o["sources"]}
    seen = set()
    for g in o["generation"]:
        k = (g["plant_id"], g["frequency"], g["period_start"], g["period_end"], g["kind"], g["status"])
        if k in seen:
            e.append("trung " + str(k))
        seen.add(k)
        if g["plant_id"] not in pids or g["source_id"] not in sids:
            e.append("tham chieu sai " + str(k))
        if not isinstance(g["generation_gwh"], (int, float)) or g["generation_gwh"] < 0:
            e.append("gia tri sai " + str(k))
        if g["orig_value"] is None or not g["orig_unit"]:
            e.append("thieu orig " + str(k))
        dt.date.fromisoformat(g["period_start"]); dt.date.fromisoformat(g["period_end"])
    for h in o["hydrology"]:
        if h["plant_id"] not in pids:
            e.append("hydro plant " + str(h))
        dt.date.fromisoformat(h["observation_date"])
    return e


# ----------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--backfill", action="store_true")
    ap.add_argument("--no-days", action="store_true")
    ap.add_argument("--normalize-only", action="store_true")
    ap.add_argument("--offline", action="store_true", help="dung lai tu data/raw (nhu --normalize-only)")
    ap.add_argument("--days-only", action="store_true", help="chi tai the ngay (cho chay song song theo khoang)")
    ap.add_argument("--from", dest="dfrom", help="YYYY-MM-DD (the ngay)")
    ap.add_argument("--to", dest="dto", help="YYYY-MM-DD (the ngay)")
    a = ap.parse_args()
    today = dt.date.today()
    if not (a.backfill or a.normalize_only or a.offline or a.days_only or a.no_days or a.dfrom or a.dto):
        return incremental_main()
    if not (a.normalize_only or a.offline):
        cli = Client()
        try:
            fetch_all(cli, a.backfill, not a.no_days, today, dt.date.fromisoformat(a.dfrom) if a.dfrom else None, dt.date.fromisoformat(a.dto) if a.dto else None, a.days_only)
        except FetchError as e:
            print("LOI MANG/NGUON: %s - giu nguyen du lieu cu" % e, file=sys.stderr)
            return 2
        print("da tai xong (%d request)" % cli.n)
        if a.days_only:
            return 0
    return normalize_main()


if __name__ == "__main__":
    sys.exit(main())
