#!/usr/bin/env python
"""SBH (Thuy dien Song Ba Ha) - tinh hinh san xuat theo ngay.

Nguon: https://www.sbh.vn/vi-VN/san-xuat/Tinh-hinh-san-xuat-60-1300 (ASP.NET WebForms, POST + __VIEWSTATE,
chon nha may / thang / nam; cac nam 2010-nay). Khong can dang nhap.

Dung:  python scripts/hydro/fetch_sbh.py [--backfill] [--from-year 2010] [--offline]
  mac dinh: chi tai 'thang hien tai' va 'thang truoc' + cac thang con thieu raw (resume).
  --backfill: tai toan bo 2010..nay (bo qua thang da co raw, tru 2 thang gan nhat).
  --offline: khong goi mang, chi parse lai raw da co.
Ghi: data/raw/hydro/sbh/YYYY-MM.html (nguyen van), data/hydro/sbh.json (chuan hoa theo SCHEMA.md).
Loi mang: giu nguyen sbh.json cu, thoat ma 2.
"""
import argparse, datetime as dt, os, http.cookiejar, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data/raw/hydro/sbh"
OUT = ROOT / "data/hydro/sbh.json"
URL = "https://www.sbh.vn/vi-VN/san-xuat/Tinh-hinh-san-xuat-60-1300"
PFX = "ctl00$ContentPlaceHolder1$ctl00$12097$"
UA = "Mozilla/5.0 (compatible; FinSuccessResearchBot/1.0)"
PLANT = "sbh-ba-ha"
RATE = 1.2


def log(*a):
    print(*a, file=sys.stderr, flush=True)


class Client:
    def __init__(self):
        cj = http.cookiejar.CookieJar()
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
        self.op.addheaders = [("User-Agent", UA)]
        self.state = None
        self.last = 0.0

    def _req(self, data=None):
        for i in range(4):
            wait = RATE - (time.time() - self.last)
            if wait > 0:
                time.sleep(wait)
            try:
                rq = urllib.request.Request(URL, data=data)
                r = self.op.open(rq, timeout=40).read().decode("utf-8", "replace")
                self.last = time.time()
                return r
            except Exception as e:  # noqa
                self.last = time.time()
                log("retry", i, e)
                time.sleep(2 ** (i + 1))
        raise RuntimeError("network failure")

    def init(self):
        h = self._req()
        self.state = {k: re.search(r'name="%s"[^>]*value="([^"]*)"' % k, h).group(1)
                      for k in ("__VIEWSTATE", "__VIEWSTATEGENERATOR")}

    def month(self, y, m):
        if not self.state:
            self.init()
        d = dict(self.state)
        d.update({PFX + "dropLake": "2", PFX + "dropThang": str(m), PFX + "dropNam": str(y), PFX + "btnExcel": "Xem"})
        h = self._req(urllib.parse.urlencode(d).encode())
        if "gridheader" not in h:
            raise RuntimeError("no table in response")
        return h


def num(s):
    s = re.sub(r"<[^>]+>", "", s).replace("&nbsp;", " ").strip()
    if s == "":
        return None
    return float(s.replace(",", ""))


def parse_month(html):
    """-> list of dict rows (raw strings preserved as floats/None)."""
    rows = []
    for tr in re.findall(r"<tr style=.*?</tr>", html, flags=re.S):
        tds = re.findall(r"<td[^>]*>(.*?)</td>", tr, flags=re.S)
        if len(tds) < 10:
            continue
        dtxt = re.sub(r"<[^>]+>", "", tds[0])
        m = re.search(r"(\d{2})/(\d{2})/(\d{4})", dtxt)
        if not m:
            continue
        d = dt.date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
        v = [num(x) for x in tds[1:10]]
        rows.append(dict(date=d, up=v[0], down=v[1], inflow=v[2], disch=v[3], day=v[4], mtd=v[5], qtd=v[6], ytd=v[7], pmax=v[8]))
    return rows


def months(y0, today):
    y, m = y0, 1
    while (y, m) <= (today.year, today.month):
        yield y, m
        m += 1
        if m == 13:
            y, m = y + 1, 1


NO_RAW = bool(os.environ.get("CI") or os.environ.get("HYDRO_NO_RAW"))


def download(args, today):
    """Tra ve list (ym, html, retrieved_iso) cac trang vua tai. Raw la cache cuc bo (bo qua neu CI/HYDRO_NO_RAW)."""
    cur = (today.year, today.month)
    prev = (today.year, today.month - 1) if today.month > 1 else (today.year - 1, 12)
    c = Client()
    todo = []
    start = args.from_year if args.backfill else prev[0]
    for y, m in months(start, today):
        if not args.backfill and (y, m) < prev:
            continue
        f = RAW / f"{y}-{m:02d}.html"
        if (y, m) in (cur, prev) or (args.backfill and not f.exists()):
            todo.append((y, m, f))
    out, n = [], 0
    save = args.backfill or not NO_RAW
    if todo and save:
        RAW.mkdir(parents=True, exist_ok=True)
    for y, m, f in todo:
        h = c.month(y, m)
        if save:
            f.write_text(h, encoding="utf-8")
        out.append((f"{y}-{m:02d}", h, dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")))
        n += 1
        if n % 20 == 0:
            log("downloaded", n, "/", len(todo), y, m)
    log("downloaded months:", n)
    return out


PLANT_INFO = {
    "plant_id": PLANT, "name": "Thủy điện Sông Ba Hạ", "aliases": ["Sông Ba Hạ", "SBH"], "owner_ticker": "SBH",
    "economic_ownership_pct": None, "installed_capacity_mw": 220, "capacity_source": "s_site",
    "province": "Phú Yên (nay Đắk Lắk)", "river_basin": "Sông Ba", "cod": None, "status": "operating",
}


def quarter_start(d):
    q = (d.month - 1) // 3
    return dt.date(d.year, q * 3 + 1, 1)


def month_end(y, m):
    return dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)


def build(today, pages=None, base_months=None):
    gen, hyd, issues, sources = [], [], [], []
    seen = set()
    unpub, zero_hyd, bad_scale_hyd, skipped_months, month_only = [], [], [], [], []
    cap = PLANT_INFO["installed_capacity_mw"]
    month_rows = dict(base_months or {})  # tháng đã có trong sbh.json (chỉ để kiểm tra quý/năm)
    new_months = set()
    last_row = {}
    over_cap = []
    if pages is None:
        pages = [(f.name[:7], f.read_text(encoding="utf-8"),
                  dt.datetime.fromtimestamp(f.stat().st_mtime, dt.timezone.utc).isoformat(timespec="seconds"))
                 for f in sorted(RAW.glob("20??-??.html"))]
    for ym, html, got_at in pages:
        y, m = int(ym[:4]), int(ym[5:7])
        month_rows.pop(ym, None)
        new_months.add(ym)
        sid = f"s_{y}{m:02d}"
        sources.append({"source_id": sid, "url": URL + " (POST form: nha may=Song Ba Ha, thang=%d, nam=%d)" % (m, y),
                        "document": f"Tình hình sản xuất tháng {m}/{y}", "page": None, "extraction_method": "form_post",
                        "publication_date": None,
                        "retrieved_at": got_at, "raw_file": f"data/raw/hydro/sbh/{ym}.html"})
        rows = [r for r in parse_month(html) if r["date"] <= today]
        for r in rows:
            if r["date"] in seen:
                issues.append({"level": "warn", "text": f"Trùng ngày {r['date']}, giữ dòng đầu"})
            seen.add(r["date"])
        pos = [r for r in rows if r["day"] and r["day"] > 0]
        daily_ok = len(pos) >= 10
        if not daily_ok and ym >= "2017-06" and pos:
            # tháng đang diễn ra / ngắn: chấp nhận nếu tổng SL ngày khớp lũy kế tháng ở dòng cuối
            lp = [r for r in rows if r["day"] is not None and r["mtd"]]
            if lp and abs(sum(r["day"] for r in rows if r["day"]) - lp[-1]["mtd"]) <= max(1000.0, 0.002 * lp[-1]["mtd"]):
                daily_ok = True
        small = [r for r in rows if r["day"] is not None and 0 < r["day"] < 1000]
        if not daily_ok:
            if small:
                skipped_months.append((ym, [(str(r["date"]), r["day"]) for r in small]))
            else:
                tot = [r for r in rows if r["day"] and r["day"] >= 1000 and r["day"] == r["mtd"]]
                if tot:
                    r = tot[-1]
                    month_rows[ym] = dict(plant_id=PLANT, frequency="month", period_start=f"{ym}-01", period_end=r["date"].isoformat(),
                                          generation_gwh=round(r["day"] / 1e6, 9), kind="generated",
                                          status="actual" if r["date"] == month_end(y, m) else "partial_mtd",
                                          mtd_gwh=round(r["day"] / 1e6, 9), qtd_gwh=None, ytd_gwh=None, plan_gwh=None, qc_gwh=None,
                                          orig_value=r["day"], orig_unit="kWh", source_id=sid)
                    month_only.append(ym)
                elif pos:
                    skipped_months.append((ym, "chỉ %d ngày có sản lượng, thưa" % len(pos)))
        for r in rows:
            iso = r["date"].isoformat()
            up, dn, inf, ds, pm = r["up"], r["down"], r["inflow"], r["disch"], r["pmax"]
            has_gen = r["day"] is not None
            if (up and up > 1000) or (inf and inf > 20000):
                bad_scale_hyd.append(r["date"])
                up = dn = inf = ds = None
            elif not has_gen and not any((up, dn, inf, ds)):
                unpub.append(r["date"])
                up = dn = inf = ds = None
            else:
                if up == 0:
                    up = None
                if dn == 0:
                    dn = None
                if inf == 0 and ds == 0 and up is None and dn is None:
                    inf = ds = None
                    zero_hyd.append(r["date"])
            if pm == 0:
                pm = None
            if any(x is not None for x in (up, dn, inf, ds, pm)):
                hyd.append({"plant_id": PLANT, "observation_date": iso, "upstream_level_m": up, "downstream_level_m": dn,
                            "inflow_m3s": inf, "turbine_flow_m3s": None, "spill_flow_m3s": None, "total_discharge_m3s": ds,
                            "rainfall_mm": None, "operating_capacity_mw": pm, "source_id": sid})
            if not daily_ok or r["day"] is None or r["mtd"] is None:
                continue
            g = r["day"] / 1e6
            if g > cap * 24 / 1000 * 1.001:
                over_cap.append((iso, r["day"]))
            gen.append({"plant_id": PLANT, "frequency": "day", "period_start": iso, "period_end": iso,
                        "generation_gwh": round(g, 9), "kind": "generated", "status": "actual",
                        "mtd_gwh": round(r["mtd"] / 1e6, 9), "qtd_gwh": None if r["qtd"] is None else round(r["qtd"] / 1e6, 9),
                        "ytd_gwh": None if r["ytd"] is None else round(r["ytd"] / 1e6, 9), "plan_gwh": None, "qc_gwh": None,
                        "orig_value": r["day"], "orig_unit": "kWh", "source_id": sid})
        if daily_ok:
            lst = [r for r in rows if r["day"] is not None and r["mtd"] is not None]
            last = lst[-1]
            sd = sum(r["day"] for r in lst)
            full = last["date"] == month_end(y, m)
            if abs(sd - last["mtd"]) > max(1000.0, 0.002 * last["mtd"]):
                issues.append({"level": "warn", "text": f"{ym}: tổng SL ngày {sd/1e6:.4f} GWh khác SL lũy kế tháng ngày cuối {last['mtd']/1e6:.4f} GWh; giữ cả hai"})
            n_expected = (last["date"] - dt.date(y, m, 1)).days + 1
            if len(lst) != n_expected:
                issues.append({"level": "warn", "text": f"{ym}: thiếu {n_expected - len(lst)} ngày có sản lượng trước {last['date']} (ô trống), không nội suy"})
            month_rows[ym] = dict(plant_id=PLANT, frequency="month", period_start=f"{ym}-01", period_end=last["date"].isoformat(),
                                  generation_gwh=round(last["mtd"] / 1e6, 9), kind="generated",
                                  status="actual" if full else "partial_mtd", mtd_gwh=round(last["mtd"] / 1e6, 9),
                                  qtd_gwh=None, ytd_gwh=None, plan_gwh=None, qc_gwh=None,
                                  orig_value=last["mtd"], orig_unit="kWh", source_id=sid)
            last_row[ym] = last
    qrows, yrows = [], []
    for freq, fld, out in (("quarter", "qtd", qrows), ("year", "ytd", yrows)):
        grp = {}
        for ym in last_row:
            y, m = int(ym[:4]), int(ym[5:])
            k = (y, (m - 1) // 3) if freq == "quarter" else (y,)
            grp.setdefault(k, []).append(ym)
        for k, yms in sorted(grp.items()):
            ym = max(yms)
            lr = last_row[ym]
            v = lr[fld]
            if v is None:
                continue
            y = k[0]
            if freq == "quarter":
                s0, e0 = dt.date(y, k[1] * 3 + 1, 1), month_end(y, k[1] * 3 + 3)
                need = [f"{y}-{mm:02d}" for mm in range(k[1] * 3 + 1, k[1] * 3 + 4)]
            else:
                s0, e0 = dt.date(y, 1, 1), dt.date(y, 12, 31)
                need = [f"{y}-{mm:02d}" for mm in range(1, 13)]
            full = lr["date"] >= e0
            if not all(x in month_rows for x in need):
                if full:
                    issues.append({"level": "info", "text": f"{freq} {k}: thiếu tháng trong dữ liệu nên không ghi dòng {freq}; SL lũy kế cuối kỳ site công bố {v/1e6:.3f} GWh nằm ở cột qtd/ytd dòng ngày"})
                continue
            summ = sum(month_rows[x]["orig_value"] for x in need)
            if full and abs(summ - v) > 0.005 * v:
                issues.append({"level": "warn", "text": f"{freq} {k}: SL lũy kế site công bố {v/1e6:.3f} GWh khác tổng các tháng {summ/1e6:.3f} GWh; không ghi dòng {freq}"})
                continue
            out.append(dict(plant_id=PLANT, frequency=freq, period_start=s0.isoformat(), period_end=lr["date"].isoformat(),
                            generation_gwh=round(v / 1e6, 9), kind="generated",
                            status="actual" if full else ("partial_qtd" if freq == "quarter" else "partial_ytd"),
                            mtd_gwh=None, qtd_gwh=round(v / 1e6, 9) if freq == "quarter" else None,
                            ytd_gwh=round(v / 1e6, 9) if freq == "year" else None, plan_gwh=None, qc_gwh=None,
                            orig_value=v, orig_unit="kWh", source_id="s_" + ym.replace("-", "")))
    gen_all = gen + [month_rows[k] for k in sorted(month_rows) if k in new_months] + qrows + yrows

    def rng(ds):
        ds = sorted(ds)
        return f"{len(ds)} ngày, {ds[0]}..{ds[-1]}" if ds else "0 ngày"
    issues.append({"level": "info", "text": "Dòng ngày chưa công bố (SL Ngày trống; site trả 0.00 cho mực nước/lưu lượng) bị bỏ, KHÔNG coi là 0: " + rng(unpub)})
    if over_cap:
        issues.append({"level": "warn", "text": "SL ngày vượt công suất lắp đặt 220 MW x 24h = 5,28 GWh (khớp cột Công suất Max 342 MW của site năm 2017; giữ số gốc, cần xác minh công suất/đơn vị): %d ngày, %s..%s, max %.3f GWh" % (len(over_cap), over_cap[0][0], over_cap[-1][0], max(v for _, v in over_cap) / 1e6)})
    if zero_hyd:
        issues.append({"level": "warn", "text": "Ngày có sản lượng nhưng mực nước/lưu lượng toàn 0.00 -> thủy văn để null: " + rng(zero_hyd)})
    if bad_scale_hyd:
        issues.append({"level": "warn", "text": "Thủy văn sai thang đo (mực nước > 1000 m, vd 102420 thay vì 102,42; lưu lượng cũng x1000) -> để null, KHÔNG tự chia 1000; số gốc còn trong raw: " + rng(bad_scale_hyd)})
    if skipped_months:
        issues.append({"level": "warn", "text": "Không ghi sản lượng các tháng " + ", ".join(ym for ym, _ in skipped_months) + ": site chỉ có một số tổng nhỏ (0.17-1.61) ở ngày cuối tháng, không rõ đơn vị (triệu kWh/GWh?) và không khớp quy mô nhà máy (~100-250 GWh/tháng) -> cần xác minh; không tự nhân/chia; số gốc trong raw"})
    if month_only:
        issues.append({"level": "info", "text": "Các tháng chỉ có tổng tháng (không có SL ngày; site đặt vào dòng ngày cuối tháng), ghi frequency=month, đơn vị gốc kWh: " + ", ".join(month_only)})
    issues.append({"level": "info", "text": "Cột 'Lưu lượng xả' lưu vào total_discharge_m3s (tên cột không rõ gồm hay không gồm lưu lượng qua turbine; không có cột turbine/xả tràn riêng). Thường 0.00 trước 2019-06 và nhiều tháng mùa khô."})
    issues.append({"level": "info", "text": "Cột 'Công suất Max' (MW) lưu vào operating_capacity_mw: công suất cực đại trong ngày theo site, không phải công suất khả dụng. Năm 2017 site ghi 342 MW (khác 220 MW từ 2018), giữ số gốc."})
    issues.append({"level": "info", "text": "Đơn vị sản lượng của site là kWh (đã chia 1e6 ra GWh). Mực nước m, lưu lượng m3/s. Site chỉ có 1 nhà máy; không có doanh thu, kế hoạch, Qc, lưu lượng qua turbine, công suất khả dụng."})
    issues.append({"level": "info", "text": "Công suất lắp đặt 220 MW (2 tổ máy x 110 MW) theo cột Công suất Max của site từ 2018; CHƯA đối chiếu BCTN/trang giới thiệu (cần xác minh); COD chưa xác minh."})
    issues.append({"level": "info", "text": "Lịch sử site: dropdown từ 2010 nhưng 2010-2013 rỗng; 2014..2016-04 chỉ có số tổng nhỏ không rõ đơn vị; 2016-05..12 rỗng; 2017-01..05 chỉ tổng tháng; chuỗi ngày từ 2017-06."})
    sources.insert(0, {"source_id": "s_site", "url": URL, "document": "Cột Công suất Max (MW) trên trang Tình hình sản xuất",
                       "page": None, "extraction_method": "html_parser", "publication_date": None,
                       "retrieved_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
                       "raw_file": "data/raw/hydro/sbh/2026-12.html"})
    return {"schema": 1, "source": "sbh", "tickers": ["SBH"],
            "retrieved_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
            "last_data_date": None, "plants": [PLANT_INFO], "generation": gen_all, "hydrology": hyd,
            "sources": sources, "coverage": [], "issues": issues}


def coverage(gen_all, hyd):
    cov = []
    gd = sorted(g["period_start"] for g in gen_all if g["frequency"] == "day")
    if gd:
        have = {dt.date.fromisoformat(x) for x in gd}
        first, last = dt.date.fromisoformat(gd[0]), dt.date.fromisoformat(gd[-1])
        runs, d = [], first
        while d <= last:
            if d not in have:
                if runs and (d - runs[-1][1]).days == 1:
                    runs[-1][1] = d
                else:
                    runs.append([d, d])
            d += dt.timedelta(days=1)
        cov.append({"plant_id": PLANT, "frequency": "day", "first": gd[0], "last": gd[-1], "n_obs": len(gd),
                    "missing_periods": [f"{a}..{b}" if a != b else str(a) for a, b in runs]})
    for nm in ("month", "quarter", "year"):
        lst = sorted((g for g in gen_all if g["frequency"] == nm), key=lambda g: g["period_start"])
        if lst:
            cov.append({"plant_id": PLANT, "frequency": nm, "first": lst[0]["period_start"], "last": lst[-1]["period_end"],
                        "n_obs": len(lst), "missing_periods": []})
    hd = sorted(h["observation_date"] for h in hyd)
    if hd:
        cov.append({"plant_id": PLANT, "frequency": "hydrology_day", "first": hd[0], "last": hd[-1], "n_obs": len(hd), "missing_periods": []})
    return cov, (gd[-1] if gd else None)


def validate(o):
    assert o["schema"] == 1 and o["source"] == "sbh"
    sids = {s["source_id"] for s in o["sources"]}
    for g in o["generation"]:
        assert g["plant_id"] == PLANT and g["source_id"] in sids
        assert g["frequency"] in ("day", "month", "quarter", "year")
        assert g["generation_gwh"] is not None and g["generation_gwh"] >= 0
        assert g["orig_unit"] == "kWh"
    for h in o["hydrology"]:
        assert h["source_id"] in sids
    assert o["generation"], "empty"


def merge(old, new, new_yms):
    """Gop new vao old theo khoa; so moi ghi de so cu cung khoa; khong xoa lich su."""
    gk = lambda g: (g["plant_id"], g["frequency"], g["period_start"])
    G = {gk(g): g for g in old["generation"]}
    G.update({gk(g): g for g in new["generation"]})
    H = {(h["plant_id"], h["observation_date"]): h for h in old["hydrology"]}
    H.update({(h["plant_id"], h["observation_date"]): h for h in new["hydrology"]})
    S = {x["source_id"]: x for x in old["sources"]}
    S.update({x["source_id"]: x for x in new["sources"]})
    iss = list(old["issues"])
    have = {i["text"] for i in iss}
    for i in new["issues"]:
        t = i["text"]
        if t not in have and (t[:7] in new_yms or t.startswith(("quarter", "year"))):
            iss.append(i)
    o = dict(old)
    order = ["day", "month", "quarter", "year"]
    o["generation"] = sorted(G.values(), key=lambda g: (g["period_start"], order.index(g["frequency"])))
    o["hydrology"] = sorted(H.values(), key=lambda h: h["observation_date"])
    o["sources"] = list(S.values())
    o["issues"] = iss
    return o


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--backfill", action="store_true")
    ap.add_argument("--from-year", type=int, default=2010)
    ap.add_argument("--offline", action="store_true")
    args = ap.parse_args()
    today = dt.date.today()
    old = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else None
    pages = None
    if not args.offline:
        try:
            pages = download(args, today)
        except Exception as e:  # noqa
            log("NGUON LOI, giu nguyen du lieu cu:", e)
            return 2
    if args.backfill or args.offline or old is None:
        if args.offline and not RAW.exists():
            log("khong co raw de parse offline")
            return 2
        o = build(today)
    else:
        base = {g["period_start"][:7]: g for g in old["generation"] if g["frequency"] == "month"}
        nb = build(today, pages=pages, base_months=base)
        o = merge(old, nb, {p[0] for p in pages})
    o["coverage"], o["last_data_date"] = coverage(o["generation"], o["hydrology"])
    o["retrieved_at"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    validate(o)
    if old is not None and (len(o["generation"]) < len(old["generation"]) or len(o["hydrology"]) < len(old["hydrology"])):
        log("so dong giam (gen %d->%d, hyd %d->%d), khong ghi" % (len(old["generation"]), len(o["generation"]), len(old["hydrology"]), len(o["hydrology"])))
        return 3
    OUT.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps(o, ensure_ascii=False, indent=1), encoding="utf-8")
    tmp.replace(OUT)
    log("wrote", OUT, "gen rows", len(o["generation"]), "hyd rows", len(o["hydrology"]), "last", o["last_data_date"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
