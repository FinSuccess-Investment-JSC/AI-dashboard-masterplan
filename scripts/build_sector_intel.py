#!/usr/bin/env python3
"""Sector Intelligence engine (AGENT B).

Doc data/sector-intel/weekly-stocks.json (do build_sector_weekly.py tao) va xuat
data/sector-intel/sector-intel.json + sector-intel.js (window.SECTOR_INTEL).

Nguyen tac: thieu du lieu = None (JSON null), khong bao gio 0; chi dung thong tin
den thoi diem t (khong look-ahead); tuan chua hoan thanh chi cho provisional.
Phuong phap chi tiet: data/sector-intel/METHODOLOGY.md.
"""
from __future__ import annotations

import argparse
import json
import math
import random
import statistics
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
SI = DATA / "sector-intel"

VERSION = "1.1.0"

PARAMS = {
    "min_history_weeks": 26,
    "min_median_adtv_vnd": 200_000_000,
    "adtv_window_weeks": 13,
    "min_session_ratio": 0.8,
    "min_stocks_index": 3,
    "low_coverage_below": 5,
    "min_stocks_breadth": 3,
    "rel_ret_windows": [4, 13, 26, 52],
    "rs_weights": {"4": 0.25, "13": 0.35, "26": 0.25, "52": 0.15},
    "mf_weights": {"share_chg_4w": 0.40, "rel_tv": 0.25, "turnover_pct": 0.20, "persistence": 0.15},
    "br_weights": {"pct_ma10": 0.30, "pct_ma40": 0.20, "pct_out_13": 0.30, "median_rel_13": 0.20},
    "ms_weights": {"rs": 0.45, "mf": 0.30, "br": 0.25},
    "persistence_weeks": 13,
    "persistence_top_quantile": 0.25,
    "risk_adj_weeks": 26,
    "risk_adj_min_obs": 20,
    "rotation_buffer_x": 0.01,
    "rotation_buffer_y": 0.01,
    "rotation_confirm_weeks": 2,
    "top_k": 5,
    "valuation_window_weeks": 260,
    "valuation_min_obs": 104,
    "fundamental_publication_lag_days": 60,
    "signal_cooldown_weeks": 4,
    "signal_min_sectors_percentile": 15,
    "max_insights_per_week": 5,
    "insights_history_weeks": 104,
    "backtest_min_weeks": 52,
    "backtest_min_sectors": 8,
    "backtest_exec_lag_weeks": 1,
    "backtest_horizons": [1, 4, 13, 26],
    "cost_bps_per_side": 25,
    "slippage_bps_per_side": 15,
    "oos_fraction": 0.4,
    "bootstrap_block": 4,
    "bootstrap_n": 500,
    "bootstrap_seed": 7,
}

PALETTE = ["#1D2678", "#0E7C86", "#C2410C", "#7C3AED", "#15803D", "#B91C1C", "#0369A1", "#A16207",
           "#BE185D", "#4D7C0F", "#6D28D9", "#0F766E", "#9A3412", "#1E40AF", "#86198F", "#166534",
           "#B45309", "#334155", "#DC2626", "#0891B2", "#65A30D", "#7E22CE", "#475569", "#CA8A04"]

NO_OPMARGIN_RE = ("bank", "ngan-hang", "ngan_hang", "chung-khoan", "securities", "insurance", "bao-hiem")


# ---------------------------------------------------------------- tien ich so hoc
def isnum(x):
    return x is not None and not (isinstance(x, float) and math.isnan(x))


def clean(xs):
    return [x for x in xs if isnum(x)]


def mean(xs):
    xs = clean(xs)
    return sum(xs) / len(xs) if xs else None


def median(xs):
    xs = clean(xs)
    return statistics.median(xs) if xs else None


def stdev(xs):
    xs = clean(xs)
    return statistics.stdev(xs) if len(xs) >= 2 else None


def avg_ranks(vals):
    """Hang trung binh (1..n) cho dong hang nhat quan."""
    order = sorted(range(len(vals)), key=lambda i: vals[i])
    ranks = [0.0] * len(vals)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and vals[order[j + 1]] == vals[order[i]]:
            j += 1
        r = (i + j) / 2 + 1
        for k in range(i, j + 1):
            ranks[order[k]] = r
        i = j + 1
    return ranks


def pct_cs(d):
    """Percentile 0-100 cross-section tren dict key->value (None bo qua). n=1 -> 50."""
    keys = [k for k, v in d.items() if isnum(v)]
    out = {k: None for k in d}
    if not keys:
        return out
    if len(keys) == 1:
        out[keys[0]] = 50.0
        return out
    r = avg_ranks([d[k] for k in keys])
    n = len(keys)
    for k, rk in zip(keys, r):
        out[k] = (rk - 1) / (n - 1) * 100.0
    return out


def pct_of_last(window, value):
    """Percentile cua value trong window (gom ca value), 0-100, dong hang trung binh."""
    w = clean(window)
    if not isnum(value) or not w:
        return None
    less = sum(1 for x in w if x < value)
    eq = sum(1 for x in w if x == value)
    n = len(w)
    if n == 1:
        return 50.0
    return ((less + (eq - 1) / 2) / (n - 1)) * 100.0


def rank_desc(d):
    """Hang 1 = tot nhat; dong hang cung hang (min)."""
    keys = [k for k, v in d.items() if isnum(v)]
    out = {k: None for k in d}
    for k in keys:
        out[k] = 1 + sum(1 for o in keys if d[o] > d[k])
    return out


def pearson(a, b):
    pairs = [(x, y) for x, y in zip(a, b) if isnum(x) and isnum(y)]
    if len(pairs) < 3:
        return None
    mx = sum(p[0] for p in pairs) / len(pairs)
    my = sum(p[1] for p in pairs) / len(pairs)
    sxx = sum((p[0] - mx) ** 2 for p in pairs)
    syy = sum((p[1] - my) ** 2 for p in pairs)
    if sxx <= 0 or syy <= 0:
        return None
    return sum((p[0] - mx) * (p[1] - my) for p in pairs) / math.sqrt(sxx * syy)


def spearman(a, b):
    pairs = [(x, y) for x, y in zip(a, b) if isnum(x) and isnum(y)]
    if len(pairs) < 4:
        return None
    return pearson(avg_ranks([p[0] for p in pairs]), avg_ranks([p[1] for p in pairs]))


def hac_t(xs, lag):
    """t-stat cua trung binh voi Newey-West (Bartlett)."""
    x = clean(xs)
    n = len(x)
    if n < 8:
        return None
    m = sum(x) / n
    u = [v - m for v in x]
    var = sum(v * v for v in u) / n
    for l in range(1, min(lag, n - 1) + 1):
        g = sum(u[i] * u[i - l] for i in range(l, n)) / n
        var += 2 * (1 - l / (lag + 1)) * g
    if var <= 0:
        return None
    return m / math.sqrt(var / n)


def block_bootstrap_ci(xs, block, nboot, seed):
    x = clean(xs)
    n = len(x)
    if n < 12:
        return None
    rng = random.Random(seed)
    means = []
    nb = max(1, n // block)
    for _ in range(nboot):
        s = []
        for _b in range(nb):
            st = rng.randrange(0, n - block + 1) if n >= block else 0
            s.extend(x[st:st + block])
        means.append(sum(s) / len(s))
    means.sort()
    return [means[int(0.025 * nboot)], means[int(0.975 * nboot) - 1]]


def r4(x, nd=4):
    return round(x, nd) if isnum(x) else None


def rl(xs, nd=4):
    return [r4(x, nd) for x in xs]


# ---------------------------------------------------------------- nap du lieu
def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def sector_excluded_fundamentals(key, label):
    s = f"{key} {label}".lower()
    return any(t in s for t in NO_OPMARGIN_RE)


# ---------------------------------------------------------------- loi
class Engine:
    def __init__(self, wk, params=None, quarterly=None, free_float=None, financials=None):
        self.p = dict(PARAMS)
        if params:
            self.p.update(params)
        self.wk = wk
        self.weeks = wk["weeks"]
        self.W = len(self.weeks)
        self.ids = [w["id"] for w in self.weeks]
        comp = [i for i, w in enumerate(self.weeks) if w.get("complete")]
        self.Lc = comp[-1] if comp else -1  # tuan hoan thanh cuoi cung
        self.stocks = wk["stocks"]
        self.sectors = wk["sectors"]
        self.keys = [s["key"] for s in self.sectors]
        self.label = {s["key"]: s.get("label", s["key"]) for s in self.sectors}
        self.members = {s["key"]: [t for t in s.get("tickers", []) if t in self.stocks] for s in self.sectors}
        self.primary = {s["key"]: [t for t, st in self.stocks.items() if st.get("primary_sector") == s["key"]]
                        for s in self.sectors}
        self.bench_name = "VNINDEX"
        self.quarterly = quarterly
        self.financials = financials  # list cac file *-financials.json da nap
        self.ff = {t: (v['ratio'] if isinstance(v, dict) else v) for t, v in (free_float or {}).items()
                   if isnum(v['ratio'] if isinstance(v, dict) else v) and 0 < (v['ratio'] if isinstance(v, dict) else v) <= 1}
        self.ff_raw = free_float or {}
        self.limitations = []
        self.series = {}
        self.notes = []

    # --- tien ich mang theo tuan
    def nones(self):
        return [None] * self.W

    def arr(self, st, field):
        a = self.stocks[st].get(field)
        if a is None or len(a) != self.W:
            return self.nones()
        return list(a)

    # --- bo loc, tra ve elig[st][t] (chi dung thong tin <= t)
    def compute_eligibility(self):
        p = self.p
        nW = p["adtv_window_weeks"]
        self.elig = {}
        self.ret = {}
        self.adc_arr = {}
        self.has_sessions = False
        for st in self.stocks:
            adc = self.arr(st, "adc")
            val = self.arr(st, "val")
            days = self.arr(st, "days")
            sess = self.arr(st, "sessions_traded")
            if any(isnum(x) for x in sess):
                self.has_sessions = True
            self.adc_arr[st] = adc
            r = self.nones()
            for t in range(1, self.W):
                if isnum(adc[t]) and isnum(adc[t - 1]) and adc[t - 1] > 0:
                    r[t] = adc[t] / adc[t - 1] - 1
            self.ret[st] = r
            el = [False] * self.W
            cnt = 0
            for t in range(self.W):
                if isnum(adc[t]):
                    cnt += 1
                if t > self.Lc or cnt < p["min_history_weeks"]:
                    continue
                lo = max(0, t - nW + 1)
                adtvs = []
                for j in range(lo, t + 1):
                    if isnum(val[j]) and isnum(days[j]) and days[j] > 0:
                        adtvs.append(val[j] / days[j])
                if len(adtvs) < min(10, nW) or statistics.median(adtvs) < p["min_median_adtv_vnd"]:
                    continue
                if self.has_sessions:
                    sd = sum(sess[j] for j in range(lo, t + 1) if isnum(sess[j]))
                    dd = sum(days[j] for j in range(lo, t + 1) if isnum(days[j]) and isnum(sess[j]))
                    if dd <= 0 or sd / dd < p["min_session_ratio"]:
                        continue
                el[t] = True
            self.elig[st] = el
        if not self.has_sessions:
            self.limitations.append("Thiếu trường sessions_traded: bộ lọc tỷ lệ phiên có giao dịch không áp dụng.")

    # --- benchmark
    def compute_benchmark(self):
        b = self.wk.get("benchmark", {}).get(self.bench_name)
        c = (b or {}).get("c") or self.nones()
        c = [x if isnum(x) else None for x in c] if len(c) == self.W else self.nones()
        self.bench = c
        self.bench_ret = self.nones()
        for t in range(1, self.W):
            if isnum(c[t]) and isnum(c[t - 1]) and c[t - 1] > 0:
                self.bench_ret[t] = c[t] / c[t - 1] - 1
        if not any(isnum(x) for x in c):
            raise ValueError("Thieu benchmark VNINDEX trong weekly-stocks.json")

    # --- index ngang trong so
    def build_levels(self, rets):
        """Chuoi chi so theo doan lien tuc: loi suat null cat doan; doan moi bat dau o 100 tai tuan dau tien co
        loi suat (khong tao diem gia truoc do). Tra ve (levels, seg_id)."""
        lv = self.nones()
        seg = self.nones()
        sid = 0
        for t in range(self.W):
            r = rets[t]
            if t > self.Lc or not isnum(r):
                continue
            if t == 0 or lv[t - 1] is None:
                sid += 1
                lv[t] = 100.0
            else:
                lv[t] = lv[t - 1] * (1 + r)
            seg[t] = sid
        return lv, seg

    @staticmethod
    def same_seg(seg, t, s):
        return s >= 0 and seg[t] is not None and seg[s] is not None and seg[t] == seg[s]

    def _ff_asof(self):
        d = sorted({v.get('as_of') for v in self.ff_raw.values() if isinstance(v, dict) and v.get('as_of')})
        return d[-1] if d else 'không rõ ngày'

    def compute_indices(self):
        p = self.p
        self.ew_ret = {}
        self.n_elig = {}
        self.lowcov = {}
        for k in self.keys:
            rets = self.nones()
            ne = [0] * self.W
            for t in range(1, self.W):
                if t > self.Lc:
                    continue
                rs = [self.ret[s][t] for s in self.members[k]
                      if self.elig[s][t - 1] and isnum(self.ret[s][t])]
                ne[t] = sum(1 for s in self.members[k] if self.elig[s][t])
                if len(rs) >= p["min_stocks_index"]:
                    rets[t] = sum(rs) / len(rs)
            if self.Lc >= 0:
                ne[0] = sum(1 for s in self.members[k] if self.elig[s][0])
            self.ew_ret[k] = rets
            self.n_elig[k] = ne
            self.lowcov[k] = [(ne[t] < p["low_coverage_below"]) if t <= self.Lc else None for t in range(self.W)]
        self.idx, self.seg = {}, {}
        for k in self.keys:
            self.idx[k], self.seg[k] = self.build_levels(self.ew_ret[k])
        # Free-float market-cap-weighted: can mcap that VA ty le free-float that; ma thieu ratio bi loai khoi CW
        has_mcap = any(any(isnum(x) for x in (st.get("mcap") or [])) for st in self.stocks.values())
        self.idx_cw = None
        self.cw_cov = None
        if has_mcap and self.ff:
            self.idx_cw = {}
            self.cw_seg = {}
            self.cw_cov = {}
            for k in self.keys:
                rets = self.nones()
                cov = self.nones()
                for t in range(1, self.Lc + 1):
                    num = den = tot = 0.0
                    n = 0
                    for s in self.members[k]:
                        mc = self.arr(s, "mcap")
                        if not (self.elig[s][t - 1] and isnum(mc[t - 1]) and mc[t - 1] > 0):
                            continue
                        tot += mc[t - 1]
                        if s in self.ff and isnum(self.ret[s][t]):
                            w = mc[t - 1] * self.ff[s]  # trong so xac dinh truoc ky (t-1)
                            num += w * self.ret[s][t]
                            den += w
                            n += 1
                    if n >= p["min_stocks_index"] and den > 0:
                        rets[t] = num / den
                    # coverage von hoa: von hoa cac ma co ratio / tong von hoa ma du dieu kien
                    if tot > 0:
                        c_ok = sum(self.arr(s, "mcap")[t - 1] for s in self.members[k]
                                   if self.elig[s][t - 1] and s in self.ff and isnum(self.arr(s, "mcap")[t - 1]))
                        cov[t] = c_ok / tot
                self.idx_cw[k], self.cw_seg[k] = self.build_levels(rets)
                self.cw_cov[k] = cov
            miss = [t for t in self.stocks if t not in self.ff]
            self.limitations.append(
                "Free-float market-cap-weighted: trọng số = vốn hóa tuần t-1 x tỷ lệ free-float (Vietcap IQ, snapshot "
                f"{self._ff_asof()}, KHÔNG point-in-time: tỷ lệ hiện tại áp cho toàn lịch sử; thay đổi free-float trong quá khứ không được phản ánh). "
                f"Mã thiếu tỷ lệ ({len(miss)}/{len(self.stocks)}) bị loại khỏi CW, không điền ngầm; xem series.cw_mcap_coverage.")
        elif has_mcap:
            self.limitations.append(
                "Có vốn hóa nhưng không có free-float.json: không tính Cap-weight (null), không dùng vốn hóa toàn bộ, "
                "không giả định free-float; turnover dùng vốn hóa toàn bộ; EW vs CW spread = null.")
        else:
            self.limitations.append(
                "Không có vốn hóa thật trong dữ liệu tuần: không tính Cap-weight (null), không giả định free-float; "
                "turnover theo vốn hóa = null; EW vs CW spread = null.")
        # rebase = 100 tai diem bat dau chung cua time series hien thi
        self.bench_lvl, self.bench_seg = self.build_levels(self.bench_ret)

    # --- relative return
    def rel(self, lvl, bench, t, k, seg=None):
        """RelRet_k; null neu cua so (t-k, t] co tuan loi suat null (khac doan)."""
        if t - k < 0 or t > self.Lc:
            return None
        if seg is not None and not (self.same_seg(seg, t, t - k) and self.same_seg(self.bench_seg, t, t - k)):
            return None
        a, b, c, d = lvl[t], lvl[t - k], bench[t], bench[t - k]
        if not (isnum(a) and isnum(b) and isnum(c) and isnum(d)) or b <= 0 or d <= 0:
            return None
        return (a / b) / (c / d) - 1

    def compute_rs(self):
        p = self.p
        ks = p["rel_ret_windows"]
        S = self.series
        S["rs_ret"] = {str(k): {} for k in [1] + ks}
        for k in self.keys:
            for kk in [1] + ks:
                S["rs_ret"][str(kk)][k] = [self.rel(self.idx[k], self.bench, t, kk, self.seg[k]) for t in range(self.W)]
        S["rel_base100"] = {}
        for k in self.keys:
            out = self.nones()
            for t in range(self.Lc + 1):
                if self.seg[k][t] is None:
                    continue
                if t > 0 and self.same_seg(self.seg[k], t, t - 1) and isnum(out[t - 1]) and isnum(self.bench_ret[t]):
                    out[t] = out[t - 1] * (1 + self.ew_ret[k][t]) / (1 + self.bench_ret[t])
                else:
                    out[t] = 100.0  # doan moi: khong noi xuyen cho trong
            S["rel_base100"][k] = out
        S["index_seg"] = {k: list(self.seg[k]) for k in self.keys}
        S["index_ew"] = {k: [r4(x) for x in self.idx[k]] for k in self.keys}
        S["index_cw"] = ({k: [r4(x) for x in self.idx_cw[k]] for k in self.keys} if self.idx_cw else None)
        S["cw_mcap_coverage"] = ({k: rl(v, 3) for k, v in self.cw_cov.items()} if self.cw_cov else None)
        S["benchmark_index"] = [r4(x) for x in self.bench_lvl]
        sc = {k: self.nones() for k in self.keys}
        rk = {k: self.nones() for k in self.keys}
        for t in range(self.Lc + 1):
            pcts = {}
            for kk in ks:
                pcts[kk] = pct_cs({k: S["rs_ret"][str(kk)][k][t] for k in self.keys})
            for k in self.keys:
                vals = [pcts[kk][k] for kk in ks]
                if all(isnum(v) for v in vals):  # thieu 52W -> null, khong doi trong so
                    sc[k][t] = round(sum(p["rs_weights"][str(kk)] * pcts[kk][k] for kk in ks), 2)
            r = rank_desc({k: sc[k][t] for k in self.keys})
            for k in self.keys:
                rk[k][t] = r[k]
        S["rs_score"] = sc
        S["rs_rank"] = rk
        S["rs_rank_chg"] = {str(n): {k: self.rank_chg(rk[k], n) for k in self.keys} for n in (1, 4, 13)}
        # momentum 4W
        mom = {k: self.nones() for k in self.keys}
        for t in range(4, self.Lc + 1):
            d = {k: (sc[k][t] - sc[k][t - 4]) if isnum(sc[k][t]) and isnum(sc[k][t - 4]) else None for k in self.keys}
            pc = pct_cs(d)
            for k in self.keys:
                mom[k][t] = round(pc[k], 2) if isnum(pc[k]) else None
        S["momentum_4w"] = mom
        # risk-adjusted relative performance
        ra = {k: self.nones() for k in self.keys}
        n = p["risk_adj_weeks"]
        for k in self.keys:
            ex = self.nones()
            for t in range(1, self.Lc + 1):
                if isnum(self.ew_ret[k][t]) and isnum(self.bench_ret[t]):
                    ex[t] = self.ew_ret[k][t] - self.bench_ret[t]
            for t in range(n, self.Lc + 1):
                w = clean(ex[t - n + 1:t + 1])
                if len(w) >= p["risk_adj_min_obs"]:
                    sd = statistics.stdev(w)
                    if sd > 0:
                        ra[k][t] = (sum(w) / len(w)) / sd
        S["risk_adj_rel"] = ra
        # top-quartile persistence
        per = {k: self.nones() for k in self.keys}
        pw = p["persistence_weeks"]
        for t in range(pw - 1, self.Lc + 1):
            for k in self.keys:
                hits = obs = 0
                for j in range(t - pw + 1, t + 1):
                    r = rk[k][j]
                    nvalid = sum(1 for kk in self.keys if isnum(rk[kk][j]))
                    if isnum(r) and nvalid >= 4:
                        obs += 1
                        if r <= math.ceil(nvalid * p["persistence_top_quantile"]):
                            hits += 1
                if obs >= pw * 0.6:
                    per[k][t] = hits / obs
        S["top_quartile_persistence"] = per

    @staticmethod
    def rank_chg(rk, n):
        out = [None] * len(rk)
        for t in range(n, len(rk)):
            if isnum(rk[t]) and isnum(rk[t - n]):
                out[t] = rk[t - n] - rk[t]  # duong = len hang
        return out

    # --- dong tien (chi primary sector)
    def compute_money_flow(self):
        p = self.p
        S = self.series
        val_w = {k: self.nones() for k in self.keys}
        day_w = {k: self.nones() for k in self.keys}
        for k in self.keys:
            for t in range(self.Lc + 1):
                tot = 0.0
                got = 0
                for s in self.primary[k]:
                    v = self._val[s][t]
                    if isnum(v):
                        tot += v
                        got += 1
                if got:
                    val_w[k][t] = tot
                d = self.weeks[t].get("trading_days")
                if isnum(d):
                    day_w[k][t] = d
        self.val_w = val_w
        v4 = {k: self.nones() for k in self.keys}
        for k in self.keys:
            for t in range(3, self.Lc + 1):
                w = val_w[k][t - 3:t + 1]
                if all(isnum(x) for x in w):
                    v4[k][t] = sum(w)
        share = {k: self.nones() for k in self.keys}
        for t in range(3, self.Lc + 1):
            tot = sum(v4[k][t] for k in self.keys if isnum(v4[k][t]))
            nvalid = sum(1 for k in self.keys if isnum(v4[k][t]))
            if tot > 0 and nvalid >= 3:
                for k in self.keys:
                    if isnum(v4[k][t]):
                        share[k][t] = v4[k][t] / tot * 100.0
        S["liq_share_4w"] = share
        chg = {k: self.nones() for k in self.keys}
        for k in self.keys:
            for t in range(4, self.Lc + 1):
                if isnum(share[k][t]) and isnum(share[k][t - 4]):
                    chg[k][t] = share[k][t] - share[k][t - 4]
        S["liq_share_chg"] = chg
        self._negotiated(val_w, v4)
        # relative trading value: ADTV4W / ADTV13W lien truoc (t-16..t-4), dieu chinh so phien
        rtv = {k: self.nones() for k in self.keys}
        for k in self.keys:
            for t in range(16, self.Lc + 1):
                cur = val_w[k][t - 3:t + 1]
                prev = val_w[k][t - 16:t - 3]
                dc = [self.weeks[j].get("trading_days") for j in range(t - 3, t + 1)]
                dp = [self.weeks[j].get("trading_days") for j in range(t - 16, t - 3)]
                if all(isnum(x) for x in cur) and all(isnum(x) for x in prev) \
                        and all(isnum(x) and x > 0 for x in dc + dp):
                    a4 = sum(cur) / sum(dc)
                    a13 = sum(prev) / sum(dp)
                    if a13 > 0:
                        rtv[k][t] = a4 / a13
        S["rel_trading_value"] = rtv
        # turnover / foreign: can von hoa / khoi ngoai that
        has_mcap = any(any(isnum(x) for x in (st.get("mcap") or [])) for st in self.stocks.values())
        S["turnover"] = None if not has_mcap else self._turnover()
        S["turnover_pct_52w"] = None
        if S["turnover"]:
            S["turnover_pct_52w"] = {k: [None if not isnum(S["turnover"][k][t]) else
                                         pct_of_last(S["turnover"][k][max(0, t - 51):t + 1], S["turnover"][k][t])
                                         if len(clean(S["turnover"][k][max(0, t - 51):t + 1])) >= 26 else None
                                         for t in range(self.W)] for k in self.keys}
        else:
            self.limitations.append("Turnover theo vốn hóa: null do không có vốn hóa thật.")
        fkey = next((f for f in ("fnet", "foreign_net") if any(any(isnum(x) for x in (st.get(f) or []))
                                                              for st in self.stocks.values())), None)
        S["foreign"] = None
        if not fkey:
            self.limitations.append("Dòng tiền khối ngoại: null (weekly-stocks không có fnet/foreign_net).")
        else:
            fn = {k: self.nones() for k in self.keys}
            f4 = {k: self.nones() for k in self.keys}
            fp = {k: self.nones() for k in self.keys}
            for k in self.keys:
                for t in range(self.Lc + 1):
                    vs = clean([self.arr(s, fkey)[t] for s in self.primary[k]])
                    if vs:
                        fn[k][t] = sum(vs)
                for t in range(3, self.Lc + 1):
                    w = fn[k][t - 3:t + 1]
                    if all(isnum(x) for x in w):
                        f4[k][t] = sum(w)
                        if isnum(v4[k][t]) and v4[k][t] > 0:
                            fp[k][t] = sum(w) / v4[k][t] * 100.0
            S["foreign"] = {"net_value_weekly": fn, "net_value_4w": f4, "net_pct_of_value_4w": fp,
                            "note": "Khối ngoại ròng (mua - bán) các mã primary; không đưa vào Money Flow Score (theo spec)."}
        # persistence (8 tuan gan nhat co share tang so voi 4 tuan truoc)
        pers = {k: self.nones() for k in self.keys}
        for k in self.keys:
            for t in range(11, self.Lc + 1):
                w = chg[k][t - 7:t + 1]
                if sum(1 for x in w if isnum(x)) >= 6:
                    pers[k][t] = sum(1 for x in w if isnum(x) and x > 0) / sum(1 for x in w if isnum(x))
        S["mf_persistence"] = pers
        wts = p["mf_weights"]
        use = {"share_chg_4w": True, "rel_tv": True,
               "turnover_pct": S["turnover_pct_52w"] is not None, "persistence": True}
        wsum = sum(w for c, w in wts.items() if use[c])
        self.mf_eff = {c: (w / wsum if use[c] else None) for c, w in wts.items()}
        if not use["turnover_pct"]:
            self.limitations.append(
                "Money Flow Score: thành phần turnover không có nên trọng số được chuẩn hóa lại trên các thành phần có "
                "dữ liệu (xem methodology.params.mf_weights_effective).")
        sc = {k: self.nones() for k in self.keys}
        rk = {k: self.nones() for k in self.keys}
        for t in range(self.Lc + 1):
            comps = {
                "share_chg_4w": pct_cs({k: chg[k][t] for k in self.keys}),
                "rel_tv": pct_cs({k: rtv[k][t] for k in self.keys}),
                "persistence": pct_cs({k: pers[k][t] for k in self.keys}),
                "turnover_pct": pct_cs({k: S["turnover_pct_52w"][k][t] for k in self.keys}) if use["turnover_pct"]
                else {k: None for k in self.keys},
            }
            for k in self.keys:
                vals = {c: comps[c][k] for c in wts if use[c]}
                if all(isnum(v) for v in vals.values()):
                    sc[k][t] = round(sum(self.mf_eff[c] * v for c, v in vals.items()), 2)
            r = rank_desc({k: sc[k][t] for k in self.keys})
            for k in self.keys:
                rk[k][t] = r[k]
        S["mf_score"] = sc
        S["mf_rank"] = rk
        S["mf_rank_chg"] = {str(n): {k: self.rank_chg(rk[k], n) for k in self.keys} for n in (1, 4, 13)}

    def _negotiated(self, val_w, v4):
        """MF12: GTGD thoa thuan (ptval) theo primary_sector. Tuan t chi co gia tri khi MOI ma primary co GTGD khop lenh
        (val) tai t deu co ptval (thieu = null, khong coi la 0). Khong vao Money Flow Score."""
        S = self.series
        has = any(any(isnum(x) for x in (st.get("ptval") or [])) for st in self.stocks.values())
        if not has:
            S["negotiated"] = None
            self.limitations.append("GTGD thỏa thuận (MF12): null do weekly-stocks không có ptval.")
            return
        pw = {k: self.nones() for k in self.keys}
        for k in self.keys:
            for t in range(self.Lc + 1):
                tot, ok, n = 0.0, True, 0
                for s in self.primary[k]:
                    if not isnum(self._val[s][t]):
                        continue
                    pv = self.arr(s, "ptval")[t]
                    if not isnum(pv):
                        ok = False
                        break
                    tot += pv
                    n += 1
                if ok and n:
                    pw[k][t] = tot
        p4 = {k: self.nones() for k in self.keys}
        for k in self.keys:
            for t in range(3, self.Lc + 1):
                w = pw[k][t - 3:t + 1]
                if all(isnum(x) for x in w):
                    p4[k][t] = sum(w)
        share = {k: self.nones() for k in self.keys}
        pct = {k: self.nones() for k in self.keys}
        for t in range(3, self.Lc + 1):
            tot = sum(p4[k][t] for k in self.keys if isnum(p4[k][t]))
            nvalid = sum(1 for k in self.keys if isnum(p4[k][t]))
            if tot > 0 and nvalid >= 3:
                for k in self.keys:
                    if isnum(p4[k][t]):
                        share[k][t] = p4[k][t] / tot * 100.0
            for k in self.keys:
                if isnum(p4[k][t]) and isnum(v4[k][t]) and v4[k][t] + p4[k][t] > 0:
                    pct[k][t] = p4[k][t] / (v4[k][t] + p4[k][t]) * 100.0
        S["negotiated"] = {
            "value_weekly": pw, "value_4w": p4, "share_4w": share, "pct_of_sector_trading_4w": pct,
            "note": "GTGD thỏa thuận (ptval) các mã primary_sector. share_4w = tỷ trọng ngành trong tổng thỏa thuận 4W các ngành "
                    "(tổng 100%); pct_of_sector_trading_4w = thỏa thuận / (khớp lệnh + thỏa thuận) của ngành. null khi thiếu "
                    "ptval của bất kỳ mã có GTGD khớp lệnh trong tuần, hoặc tuần chưa hoàn chỉnh. Không vào Money Flow Score. "
                    "Thỏa thuận thường là giao dịch lớn rời rạc (block), một tuần có thể bị chi phối bởi vài thương vụ.",
        }

    def _turnover(self):
        """GTGD 4W / von hoa free-float (cac ma co ty le) khi co free-float; neu khong thi von hoa toan bo."""
        out = {k: self.nones() for k in self.keys}
        use_ff = bool(self.ff)
        for k in self.keys:
            for t in range(3, self.Lc + 1):
                num = den = 0.0
                for s in self.primary[k]:
                    if use_ff and s not in self.ff:
                        continue
                    mc = self.arr(s, "mcap")
                    w = [self._val[s][j] for j in range(t - 3, t + 1)]
                    if all(isnum(x) for x in w) and isnum(mc[t]) and mc[t] > 0:
                        num += sum(w)
                        den += mc[t] * (self.ff[s] if use_ff else 1.0)
                if den > 0:
                    out[k][t] = num / den
        return out

    # --- breadth
    def ma_above(self, adc, t, n):
        if t - n + 1 < 0:
            return None
        w = adc[t - n + 1:t + 1]
        if not all(isnum(x) for x in w):
            return None
        return adc[t] > sum(w) / n

    def compute_breadth(self):
        p = self.p
        S = self.series
        names = ["pct_above_ma4", "pct_above_ma10", "pct_above_ma20", "pct_above_ma40", "pct_out_4", "pct_out_13",
                 "median_stock_ret_13", "median_rel_13", "adv_dec_line", "n_adv", "n_dec", "new_highs_52w",
                 "new_lows_52w", "top3_contrib_13w", "ew_cw_spread", "n_breadth"]
        B = {n: {k: self.nones() for k in self.keys} for n in names}
        for k in self.keys:
            adl = 0.0
            for t in range(self.Lc + 1):
                ss = [s for s in self.members[k] if self.elig[s][t]]
                n = len(ss)
                if n < p["min_stocks_breadth"]:
                    continue
                B["n_breadth"][k][t] = n
                for key, w in (("pct_above_ma4", 4), ("pct_above_ma10", 10), ("pct_above_ma20", 20),
                               ("pct_above_ma40", 40)):
                    fl = [self.ma_above(self.adc_arr[s], t, w) for s in ss]
                    fl = [x for x in fl if x is not None]
                    if len(fl) >= p["min_stocks_breadth"]:
                        B[key][k][t] = 100.0 * sum(fl) / len(fl)
                for key, w in (("pct_out_4", 4), ("pct_out_13", 13)):
                    if t - w < 0 or not isnum(self.bench[t]) or not isnum(self.bench[t - w]):
                        continue
                    br = self.bench[t] / self.bench[t - w] - 1
                    rets = [self.adc_arr[s][t] / self.adc_arr[s][t - w] - 1 for s in ss
                            if isnum(self.adc_arr[s][t]) and isnum(self.adc_arr[s][t - w]) and self.adc_arr[s][t - w] > 0]
                    if len(rets) >= p["min_stocks_breadth"]:
                        B[key][k][t] = 100.0 * sum(1 for r in rets if r > br) / len(rets)
                        if w == 13:
                            B["median_stock_ret_13"][k][t] = statistics.median(rets)
                            B["median_rel_13"][k][t] = statistics.median(rets) - br
                            pos = sorted([r for r in rets if r > 0], reverse=True)
                            if pos and sum(pos) > 0:
                                B["top3_contrib_13w"][k][t] = sum(pos[:3]) / sum(pos)
                rr = [self.ret[s][t] for s in ss if isnum(self.ret[s][t])]
                if len(rr) >= p["min_stocks_breadth"]:
                    a = sum(1 for r in rr if r > 0)
                    d = sum(1 for r in rr if r < 0)
                    B["n_adv"][k][t] = a
                    B["n_dec"][k][t] = d
                    adl += a - d
                    B["adv_dec_line"][k][t] = adl
                hi = lo = tot = 0
                for s in ss:
                    w = self.adc_arr[s][max(0, t - 51):t + 1]
                    if len(clean(w)) >= 40 and isnum(self.adc_arr[s][t]):
                        tot += 1
                        if self.adc_arr[s][t] >= max(clean(w)):
                            hi += 1
                        if self.adc_arr[s][t] <= min(clean(w)):
                            lo += 1
                if tot >= p["min_stocks_breadth"]:
                    B["new_highs_52w"][k][t] = hi
                    B["new_lows_52w"][k][t] = lo
                if self.idx_cw and t >= 13 and self.same_seg(self.seg[k], t, t - 13) \
                        and self.same_seg(self.cw_seg[k], t, t - 13):
                    B["ew_cw_spread"][k][t] = (self.idx[k][t] / self.idx[k][t - 13]
                                               - self.idx_cw[k][t] / self.idx_cw[k][t - 13])
        S["breadth"] = B
        sc = {k: self.nones() for k in self.keys}
        rk = {k: self.nones() for k in self.keys}
        w = p["br_weights"]
        for t in range(self.Lc + 1):
            c = {n: pct_cs({k: B[n][k][t] for k in self.keys})
                 for n in ("pct_above_ma10", "pct_above_ma40", "pct_out_13", "median_rel_13")}
            for k in self.keys:
                vals = {"pct_ma10": c["pct_above_ma10"][k], "pct_ma40": c["pct_above_ma40"][k],
                        "pct_out_13": c["pct_out_13"][k], "median_rel_13": c["median_rel_13"][k]}
                if all(isnum(v) for v in vals.values()):
                    sc[k][t] = round(sum(w[n] * v for n, v in vals.items()), 2)
            r = rank_desc({k: sc[k][t] for k in self.keys})
            for k in self.keys:
                rk[k][t] = r[k]
        S["br_score"] = sc
        S["br_rank"] = rk
        S["pct_above_ma10"] = B["pct_above_ma10"]
        S["pct_above_ma40"] = B["pct_above_ma40"]
        S["pct_out_13"] = B["pct_out_13"]
        if not self.idx_cw:
            self.limitations.append("EW vs CW spread: null (không có Free-float market-cap-weighted index).")

    # --- composite
    def compute_composite(self):
        p = self.p
        S = self.series
        w = p["ms_weights"]
        sc = {k: self.nones() for k in self.keys}
        rk = {k: self.nones() for k in self.keys}
        for t in range(self.Lc + 1):
            for k in self.keys:
                a, b, c = S["rs_score"][k][t], S["mf_score"][k][t], S["br_score"][k][t]
                if isnum(a) and isnum(b) and isnum(c):
                    sc[k][t] = round(w["rs"] * a + w["mf"] * b + w["br"] * c, 2)
            r = rank_desc({k: sc[k][t] for k in self.keys})
            for k in self.keys:
                rk[k][t] = r[k]
        S["ms_score"] = sc
        S["ms_rank"] = rk
        S["ms_rank_chg"] = {str(n): {k: self.rank_chg(rk[k], n) for k in self.keys} for n in (1, 4, 13)}
        facs = {"rs": S["rs_score"], "mf": S["mf_score"], "br": S["br_score"]}
        names = list(facs)
        mat = {}
        for a in names:
            mat[a] = {}
            for b in names:
                xa, xb = [], []
                for k in self.keys:
                    xa += facs[a][k]
                    xb += facs[b][k]
                v = pearson(xa, xb)
                mat[a][b] = r4(v)
        S["factor_corr"] = {"method": "Pearson gộp (ngành, tuần) trên điểm số 0-100", "factors": names, "matrix": mat}

    # --- rotation
    def compute_rotation(self):
        p = self.p
        S = self.series
        bx, by = p["rotation_buffer_x"], p["rotation_buffer_y"]
        X = S["rs_ret"]["13"]
        raw = {k: self.nones() for k in self.keys}
        conf = {k: self.nones() for k in self.keys}
        dur = {k: self.nones() for k in self.keys}
        Y = {k: self.nones() for k in self.keys}
        events = []
        for k in self.keys:
            sx = sy = None
            for t in range(self.Lc + 1):
                x = X[k][t]
                y = (x - X[k][t - 4]) if t >= 4 and isnum(x) and isnum(X[k][t - 4]) else None
                Y[k][t] = y
                if not isnum(x) or not isnum(y):
                    continue
                if x > bx:
                    sx = 1
                elif x < -bx:
                    sx = -1
                if y > by:
                    sy = 1
                elif y < -by:
                    sy = -1
                if sx is None or sy is None:
                    continue
                raw[k][t] = {(1, 1): "L", (-1, 1): "I", (1, -1): "W", (-1, -1): "G"}[(sx, sy)]
            prev_conf = None
            d = 0
            n = p["rotation_confirm_weeks"]
            for t in range(self.Lc + 1):
                r = raw[k][t]
                if r is None:
                    prev_conf = None
                    d = 0
                    continue
                window = raw[k][max(0, t - n + 1):t + 1]
                if len(window) == n and all(w == r for w in window):
                    c = r
                else:
                    c = prev_conf
                if c is not None:
                    d = d + 1 if c == prev_conf else 1
                    if prev_conf is not None and c != prev_conf:
                        events.append({"sector": k, "week": self.ids[t], "from": prev_conf, "to": c})
                prev_conf = c
                conf[k][t] = c
                dur[k][t] = d if c is not None else None
        S["rot_x"] = X
        S["rot_y"] = Y
        S["rot_raw"] = raw
        S["rot_state"] = conf
        S["state_dur"] = dur
        S["rot_transitions"] = events
        # leadership turnover top-K theo ms_rank
        K = p["top_k"]
        lt = self.nones()
        for t in range(4, self.Lc + 1):
            def top(tt):
                return {k for k in self.keys if isnum(S["ms_rank"][k][tt]) and S["ms_rank"][k][tt] <= K}
            a, b = top(t), top(t - 4)
            if len(a) >= K and len(b) >= K:
                lt[t] = len(a - b) / K
        S["leadership_turnover_4w"] = lt
        li = self.nones()
        for t in range(self.Lc + 1):
            st = [conf[k][t] for k in self.keys if conf[k][t] is not None]
            if st:
                li[t] = 100.0 * sum(1 for x in st if x in ("L", "I")) / len(st)
        S["pct_leading_improving"] = li

    # --- thi truong
    def compute_market(self):
        S = self.series
        M = {"vnindex": [r4(x) if t <= self.Lc else None for t, x in enumerate(self.bench)],
             "vnindex_ret": [r4(x) if t <= self.Lc else None for t, x in enumerate(self.bench_ret)]}
        bs = {n: self.nones() for n in ("out_4", "out_13", "abs_pos_13", "above_ma10", "above_ma40", "n_sectors")}
        conc = {n: self.nones() for n in ("top3", "top5", "hhi", "dispersion_std", "dispersion_iqr")}
        for t in range(self.Lc + 1):
            r4v = [S["rs_ret"]["4"][k][t] for k in self.keys]
            r13 = [S["rs_ret"]["13"][k][t] for k in self.keys]
            c4, c13 = clean(r4v), clean(r13)
            if c13:
                bs["n_sectors"][t] = len(c13)
                bs["out_13"][t] = 100 * sum(1 for x in c13 if x > 0) / len(c13)
            if c4:
                bs["out_4"][t] = 100 * sum(1 for x in c4 if x > 0) / len(c4)
            ab = [self.idx[k][t] / self.idx[k][t - 13] - 1 for k in self.keys
                  if t >= 13 and self.same_seg(self.seg[k], t, t - 13)]
            if ab:
                bs["abs_pos_13"][t] = 100 * sum(1 for x in ab if x > 0) / len(ab)
            for key, n in (("above_ma10", 10), ("above_ma40", 40)):
                fl = []
                for k in self.keys:
                    if t - n + 1 >= 0:
                        w = self.idx[k][t - n + 1:t + 1]
                        if all(isnum(x) for x in w) and self.same_seg(self.seg[k], t, t - n + 1):
                            fl.append(w[-1] > sum(w) / n)
                if fl:
                    bs[key][t] = 100 * sum(fl) / len(fl)
            sh = sorted([S["liq_share_4w"][k][t] for k in self.keys if isnum(S["liq_share_4w"][k][t])], reverse=True)
            if len(sh) >= 5:
                conc["top3"][t] = sum(sh[:3])
                conc["top5"][t] = sum(sh[:5])
                conc["hhi"][t] = sum(x * x for x in sh)
            if len(c13) >= 4:
                conc["dispersion_std"][t] = statistics.stdev(c13)
                q = statistics.quantiles(c13, n=4)
                conc["dispersion_iqr"][t] = q[2] - q[0]
        M["breadth_sector"] = {n: rl(v, 2) if n != "dispersion" else v for n, v in bs.items()}
        M["concentration"] = {n: rl(v, 4) for n, v in conc.items()}
        M["pct_leading_improving"] = rl(S["pct_leading_improving"], 2)
        M["leadership_turnover_4w"] = rl(S["leadership_turnover_4w"], 3)
        self.market = M

    # --- dinh gia
    def compute_valuation(self):
        p = self.p
        out = {"pe": {}, "pb": {}, "pct_pe": {}, "pct_pb": {}, "coverage_pe": {}, "coverage_pb": {}}
        any_val = any(any(isnum(x) for x in (st.get("pe") or [])) for st in self.stocks.values())
        if not any_val:
            self.valuation = None
            self.limitations.append("Không có P/E, P/B trong weekly-stocks: valuation = null.")
            return
        win, mino = p["valuation_window_weeks"], p["valuation_min_obs"]
        for fld, name in (("pe", "pe"), ("pb", "pb")):
            for k in self.keys:
                agg = self.nones()
                cov = self.nones()
                for t in range(self.Lc + 1):
                    ss = [s for s in self.members[k] if self.elig[s][t]]
                    xs = []
                    for s in ss:
                        a = self.stocks[s].get(fld)
                        v = a[t] if a and len(a) == self.W else None
                        if isnum(v) and v > 0:  # loai lo / gia tri am
                            xs.append(v)
                    if len(xs) >= self.p["min_stocks_breadth"]:
                        agg[t] = len(xs) / sum(1.0 / v for v in xs)  # trung binh dieu hoa (EW)
                        cov[t] = len(xs) / len(ss)
                out[name][k] = agg
                out["coverage_" + name][k] = cov
                pc = self.nones()
                for t in range(self.Lc + 1):
                    if isnum(agg[t]):
                        w = agg[max(0, t - win + 1):t + 1]
                        if len(clean(w)) >= mino:
                            pc[t] = pct_of_last(w, agg[t])
                out["pct_" + name][k] = pc
        self.valuation = {
            "method": "Trung bình điều hòa (equal-weight) P/E, P/B các mã đủ điều kiện có giá trị dương; percentile lịch sử "
                      "5 năm (260 tuần) chỉ dùng dữ liệu đến t.",
            "pe": {k: rl(v, 2) for k, v in out["pe"].items()}, "pb": {k: rl(v, 2) for k, v in out["pb"].items()},
            "pct_pe": {k: rl(v, 2) for k, v in out["pct_pe"].items()},
            "pct_pb": {k: rl(v, 2) for k, v in out["pct_pb"].items()},
            "coverage_pe": {k: rl(v, 3) for k, v in out["coverage_pe"].items()},
            "coverage_pb": {k: rl(v, 3) for k, v in out["coverage_pb"].items()},
            "market_cap_coverage": None,
        }
        self.limitations.append(
            "P/E, P/B ngành là trung bình điều hòa equal-weight (chưa dùng vốn hóa để tính aggregate); tập mã thay đổi "
            "theo thời gian có thể làm lệch percentile lịch sử.")

    # --- co ban
    def compute_fundamentals(self):
        p = self.p
        q = self.quarterly
        self.fund = None
        if not q or not q.get("companies") or not q.get("quarters"):
            self.limitations.append("Không đọc được company-quarterly.json: fundamentals = null.")
            self.fund_reason = "Không có company-quarterly.json"
            return
        quarters = q["quarters"]
        qend = []
        for s in quarters:
            qn, yr = s.replace("Q", "").split("/")
            m = int(qn) * 3
            d = {3: 31, 6: 30, 9: 30, 12: 31}[m]
            qend.append(datetime(int(yr), m, d).date())
        lag = p["fundamental_publication_lag_days"]
        from datetime import timedelta
        avail = [e + timedelta(days=lag) for e in qend]
        bysym = {c["symbol"]: c for c in q["companies"]}
        wend = [datetime.fromisoformat(w["end"]).date() for w in self.weeks]
        names = ("rev_yoy", "ni_yoy", "gm_chg")
        F = {n: {k: self.nones() for k in self.keys} for n in names}
        cov = {k: self.nones() for k in self.keys}
        n_with = {}
        for k in self.keys:
            tick = [t for t in self.members[k] if t in bysym]
            n_with[k] = len(tick)
            if len(tick) < 2:
                continue
            for t in range(self.Lc + 1):
                last = None
                for qi in range(len(quarters)):
                    if avail[qi] <= wend[t]:
                        last = qi
                if last is None or last < 4:
                    continue
                cov[k][t] = len(tick) / max(1, len(self.members[k]))
                rev_c = rev_p = ni_c = ni_p = gp_c = gp_p = rv_c2 = rv_p2 = 0.0
                nr = nn = ng = 0
                for s in tick:
                    c = bysym[s]
                    g = lambda f, i: (c.get(f) or [None] * len(quarters))[i]
                    a, b = g("revenue", last), g("revenue", last - 4)
                    if isnum(a) and isnum(b):
                        rev_c += a
                        rev_p += b
                        nr += 1
                    a, b = g("net_income", last), g("net_income", last - 4)
                    if isnum(a) and isnum(b):
                        ni_c += a
                        ni_p += b
                        nn += 1
                    ga, gb, ra_, rb_ = g("gross_profit", last), g("gross_profit", last - 4), g("revenue", last), g("revenue", last - 4)
                    if all(isnum(x) for x in (ga, gb, ra_, rb_)) and ra_ > 0 and rb_ > 0:
                        gp_c += ga
                        rv_c2 += ra_
                        gp_p += gb
                        rv_p2 += rb_
                        ng += 1
                if nr >= 2 and rev_p > 0:
                    F["rev_yoy"][k][t] = rev_c / rev_p - 1
                if nn >= 2 and ni_p > 0:  # co so am/0 -> null
                    F["ni_yoy"][k][t] = ni_c / ni_p - 1
                if ng >= 2 and rv_c2 > 0 and rv_p2 > 0 and not sector_excluded_fundamentals(k, self.label[k]):
                    F["gm_chg"][k][t] = (gp_c / rv_c2 - gp_p / rv_p2) * 100.0
        sc = {k: self.nones() for k in self.keys}
        for t in range(self.Lc + 1):
            pc = {n: pct_cs({k: F[n][k][t] for k in self.keys}) for n in names}
            for k in self.keys:
                v = [pc[n][k] for n in names if isnum(pc[n][k])]
                if len(v) >= 2:
                    sc[k][t] = round(sum(v) / len(v), 2)
        if not any(isnum(x) for k in self.keys for x in sc[k]):
            self.fund = None
            self.fund_reason = "Không đủ mã có BCTC quý trong các ngành"
            self.limitations.append("Fundamentals: null (thiếu dữ liệu BCTC quý).")
            return
        self.fund = {
            "method": "Điểm cơ bản = trung bình percentile cross-section của tăng trưởng doanh thu YoY, tăng trưởng LNST YoY "
                      "(chỉ khi cơ sở dương), thay đổi biên gộp YoY (điểm %), tổng hợp từ BCTC quý các mã có dữ liệu; "
                      f"quý khả dụng sau {lag} ngày kể từ cuối quý (giả định bảo thủ, KHÔNG phải ngày công bố thực). "
                      "Ngân hàng/chứng khoán/bảo hiểm không tính biên gộp, ROIC, op margin.",
            "publication_date_source": "assumed_lag", "lag_days": lag,
            "score": {k: rl(v, 2) for k, v in sc.items()},
            "rev_yoy": {k: rl(v, 4) for k, v in F["rev_yoy"].items()},
            "ni_yoy": {k: rl(v, 4) for k, v in F["ni_yoy"].items()},
            "gm_chg_pp": {k: rl(v, 2) for k, v in F["gm_chg"].items()},
            "ticker_coverage": {k: rl(v, 3) for k, v in cov.items()},
            "n_tickers_with_quarterly": n_with,
        }
        self.fund_score = sc
        self.limitations.append(
            f"Fundamentals dùng ngày khả dụng giả định = cuối quý + {lag} ngày vì company-quarterly.json không có ngày công bố thực.")

    # --- FV15: ROE, don bay tai chinh theo nganh
    def compute_fund_extra(self):
        """ROE (TTM LNST cong ty me / von chu so huu binh quan, khong gom NCI) va No vay / Von chu (ca NCI) theo nganh,
        tu BCTC quy trong data/*-financials.json. Chi co cho nganh co file BCTC; ngan hang/chung khoan/bao hiem:
        unavailable (ROE/don bay khong so sanh duoc voi doanh nghiep phi tai chinh, va khong co BCTC trong nguon)."""
        from datetime import timedelta
        lag = self.p["fundamental_publication_lag_days"]
        unav = {}
        fins = self.financials or []
        if not fins:
            self.fund_extra = {"unavailable": True, "reason": "Không đọc được data/*-financials.json."}
            self.limitations.append("ROE và nợ/vốn chủ (FV15): unavailable do không đọc được data/*-financials.json.")
            return
        # ticker -> (periods, series) ; lay ban dau tien neu trung
        tk = {}
        for f in fins:
            per = f.get("periods") or []
            for t, d in (f.get("data") or {}).items():
                tk.setdefault(t, (per, d))
        wend = [datetime.fromisoformat(w["end"]).date() for w in self.weeks]

        def pend(pid):
            yr, q = int(pid[:4]), int(pid[-1])
            m = q * 3
            return datetime(yr, m, {3: 31, 6: 30, 9: 30, 12: 31}[m]).date()

        roe = {k: self.nones() for k in self.keys}
        de = {k: self.nones() for k in self.keys}
        ntk = {k: 0 for k in self.keys}
        for k in self.keys:
            if sector_excluded_fundamentals(k, self.label[k]):
                unav[k] = ("Ngân hàng/chứng khoán/bảo hiểm: ROE và nợ/vốn chủ không so sánh được với doanh nghiệp phi tài chính "
                           "(đòn bẩy đặc thù ngành) và không có BCTC trong nguồn; không tính ROIC/op margin.")
                continue
            names = [t for t in self.primary[k] if t in tk]
            ntk[k] = len(names)
            if len(names) < 2:
                unav[k] = f"Chỉ {len(names)} mã primary có BCTC quý trong data/*-financials.json (cần >= 2)."
                continue
            for t in range(self.Lc + 1):
                ni_s = eq_s = eq_p = debt = eq_d = 0.0
                n_roe = n_de = 0
                for s in names:
                    per, d = tk[s]
                    last = None
                    for qi, pid in enumerate(per):
                        if pend(pid) + timedelta(days=lag) <= wend[t]:
                            last = qi
                    if last is None or last < 4:
                        continue
                    g = lambda f, i: (d.get(f) or [None] * len(per))[i]
                    nis = [g("npat_parent", i) for i in range(last - 3, last + 1)]
                    e1, e0, nc1, nc0 = g("equity", last), g("equity", last - 4), g("nci", last), g("nci", last - 4)
                    if all(isnum(x) for x in nis) and all(isnum(x) for x in (e1, e0)):
                        o1 = e1 - (nc1 if isnum(nc1) else 0.0)
                        o0 = e0 - (nc0 if isnum(nc0) else 0.0)
                        if o1 > 0 and o0 > 0:  # von chu am: loai
                            ni_s += sum(nis)
                            eq_s += (o1 + o0) / 2
                            n_roe += 1
                    sd, ld = g("st_debt", last), g("lt_debt", last)
                    if isnum(sd) and isnum(ld) and isnum(e1) and e1 > 0:
                        debt += sd + ld
                        eq_d += e1
                        n_de += 1
                if n_roe >= 2 and eq_s > 0:
                    roe[k][t] = ni_s / eq_s * 100.0
                if n_de >= 2 and eq_d > 0:
                    de[k][t] = debt / eq_d
        for k in self.keys:
            if k not in unav and not any(isnum(x) for x in roe[k] + de[k]):
                unav[k] = "Chưa đủ lịch sử BCTC quý khả dụng (cần >= 5 quý)."
        if all(k in unav for k in self.keys):
            self.fund_extra = {"unavailable": True, "reason": "Không ngành nào đủ dữ liệu ROE/nợ vốn chủ.", "by_sector": unav}
            return
        self.fund_extra = {
            "method": "ROE = tổng LNST thuộc cổ đông công ty mẹ 4 quý gần nhất / vốn chủ sở hữu bình quân (cuối kỳ và cùng kỳ năm "
                      "trước, đã trừ lợi ích CĐ không kiểm soát), cộng gộp các mã primary có đủ dữ liệu (pooled, không phải "
                      "trung bình ROE từng mã), đơn vị %. Nợ vay/vốn chủ = (vay ngắn hạn + dài hạn) / vốn chủ cuối kỳ (gồm NCI), lần. "
                      "Loại mã có vốn chủ <= 0; cần >= 2 mã. Quý khả dụng sau "
                      f"{lag} ngày kể từ cuối quý (giả định, không phải ngày công bố thực). Chỉ mã primary_sector trong từng ngành.",
            "publication_date_source": "assumed_lag", "lag_days": lag,
            "roe_pct": {k: rl(v, 2) for k, v in roe.items()},
            "debt_to_equity": {k: rl(v, 3) for k, v in de.items()},
            "n_tickers": ntk,
            "unavailable_by_sector": unav,
        }
        self.limitations.append(
            "ROE và nợ/vốn chủ (FV15) chỉ có cho ngành có BCTC trong data/*-financials.json (không gồm ngân hàng/chứng khoán/bảo hiểm); "
            "ngày khả dụng giả định = cuối quý + %d ngày; chỉ gồm mã primary_sector nên có thể lệch so với rổ đầy đủ." % lag)

    # --- forward returns
    def fwd(self, k, t, h, lag=0):
        s = t + lag
        e = s + h
        if e > self.Lc:
            return None
        if not (self.same_seg(self.seg[k], e, s) and self.same_seg(self.bench_seg, e, s)):
            return None
        a, b, c, d = self.idx[k][e], self.idx[k][s], self.bench[e], self.bench[s]
        if not all(isnum(x) for x in (a, b, c, d)) or b <= 0 or d <= 0:
            return None
        return (a / b) / (c / d) - 1

    # --- signals
    def compute_signals(self):
        p = self.p
        S = self.series
        g = lambda name, k, t: S[name][k][t] if S.get(name) and S[name].get(k) else None
        fs = getattr(self, "fund_score", None)
        rules = {}

        def add(tid, label, desc, fn):
            rules[tid] = (label, desc, fn)

        def rs(k, t): return S["rs_score"][k][t]
        def mf(k, t): return S["mf_score"][k][t]
        def br(k, t): return S["br_score"][k][t]
        def rr(n, k, t): return S["rs_ret"][str(n)][k][t]
        def fsc(k, t): return fs[k][t] if fs else None

        def ge(x, v): return isnum(x) and x >= v
        def le(x, v): return isnum(x) and x <= v

        def emerging_leader(k, t):
            c = S["rs_rank_chg"]["4"][k][t]
            return isnum(rs(k, t)) and rs(k, t) > 75 and isnum(c) and c >= 3

        def breakout(k, t):
            x = rr(13, k, t)
            prior = clean(S["rs_ret"]["13"][k][max(0, t - 26):t])
            return isnum(x) and x > 0 and len(prior) >= 13 and x > max(prior)

        def persistent(k, t):
            return ge(S["top_quartile_persistence"][k][t], 0.75) and S["rot_state"][k][t] == "L"

        def liq_rot(k, t):
            c = S["liq_share_chg"][k][t]
            r = S["rel_trading_value"][k][t]
            return ge(c, 1.0) and ge(r, 1.2) and S["mf_rank"][k][t] is not None and S["mf_rank"][k][t] <= 3

        def broad(k, t):
            return ge(S["pct_above_ma10"][k][t], 70) and ge(S["pct_out_13"][k][t], 60) and isnum(rr(13, k, t)) and rr(13, k, t) > 0

        def triple(k, t):
            return ge(rs(k, t), 70) and ge(mf(k, t), 70) and ge(br(k, t), 70)

        def liq_first(k, t):
            return ge(mf(k, t), 70) and isnum(rs(k, t)) and rs(k, t) < 50

        def pl_div(k, t):
            x, r = rr(4, k, t), S["rel_trading_value"][k][t]
            return isnum(x) and x > 0 and le(r, 0.8)

        def narrow(k, t):
            x = rr(13, k, t)
            return isnum(x) and x > 0 and (le(S["pct_out_13"][k][t], 40) or ge(S["breadth"]["top3_contrib_13w"][k][t], 0.6))

        def fund_conf(k, t):
            return ge(rs(k, t), 70) and ge(fsc(k, t), 60)

        def fund_div(k, t):
            return (ge(rs(k, t), 70) and le(fsc(k, t), 30)) or (le(rs(k, t), 30) and ge(fsc(k, t), 70))

        def val_stretch(k, t):
            v = self.valuation
            if not v:
                return False
            pc = v["pct_pe"][k][t]  # chi P/E; P/E null thi khong sinh tin hieu (khong roi sang P/B)
            return isnum(pc) and pc > 90 and ge(rs(k, t), 70)

        def breakdown(k, t):
            if t < 4 or S["rot_state"][k][t] not in ("W", "G"):
                return False
            was = [S["rot_state"][k][j] for j in range(max(0, t - 8), t)]
            rk, rk0 = S["ms_rank"][k][t], S["ms_rank"][k][t - 4]
            return "L" in was and isnum(rk) and isnum(rk0) and rk - rk0 >= 4

        def weakness(k, t):
            a, b = rs(k, t), rs(k, t - 4) if t >= 4 else None
            return isnum(a) and isnum(b) and a - b <= -20 and le(br(k, t), 40)

        add("emerging_leader", "Emerging Leader", "RS Score > 75 và hạng RS cải thiện >= 3 bậc trong 4W", emerging_leader)
        add("leadership_breakout", "Leadership Breakout", "RelRet 13W > 0 và vượt đỉnh 26 tuần trước", breakout)
        add("persistent_leader", "Persistent Leader", "Top quartile >= 75% số tuần trong 13W và trạng thái Leading đã xác nhận", persistent)
        add("liquidity_rotation", "Liquidity Rotation", "Thị phần thanh khoản tăng >= 1 điểm %/4W, RelTV >= 1.2, hạng MF <= 3", liq_rot)
        add("broad_based_strength", "Broad-based Strength", "%>MA10W >= 70, %outperform 13W >= 60, RelRet 13W > 0", broad)
        add("triple_confirmation", "Triple Confirmation", "RS, Money Flow, Breadth đều >= 70", triple)
        add("liquidity_first", "Liquidity First", "Money Flow Score >= 70 nhưng RS Score < 50", liq_first)
        add("price_liquidity_divergence", "Price-Liquidity Divergence", "RelRet 4W > 0 trong khi RelTV <= 0.8", pl_div)
        add("narrow_leadership", "Narrow Leadership", "RelRet 13W > 0 nhưng %outperform 13W <= 40 hoặc top3 đóng góp >= 60%", narrow)
        add("fundamental_confirmation", "Fundamental Confirmation", "RS >= 70 và Fundamental Score >= 60", fund_conf)
        add("fundamental_divergence", "Fundamental Divergence", "RS >= 70 và Fundamental <= 30, hoặc RS <= 30 và Fundamental >= 70", fund_div)
        add("valuation_stretch", "Valuation Stretch", "Percentile P/E 5 năm > 90 (chỉ P/E, không thay bằng P/B) và RS >= 70", val_stretch)
        add("leadership_breakdown", "Leadership Breakdown", "Từ Leading (trong 8 tuần trước) xuống Weakening/Lagging đã xác nhận, hạng tổng hợp tụt >= 4 bậc/4W", breakdown)
        add("emerging_weakness", "Emerging Weakness", "RS Score giảm >= 20 điểm/4W và Breadth Score <= 40", weakness)
        self.signal_defs = {t: {"label": r[0], "rule": r[1]} for t, r in rules.items()}
        events = []
        cd = p["signal_cooldown_weeks"]
        nscored = [sum(1 for kk in self.keys if isnum(S["ms_score"][kk][t])) for t in range(self.W)]
        first_ok = next((t for t in range(self.Lc + 1) if nscored[t] >= p["backtest_min_sectors"]), None)
        self.signal_first_week = self.ids[first_ok] if first_ok is not None else None
        pct_based = {"emerging_leader", "liquidity_rotation", "triple_confirmation", "liquidity_first",
                     "fundamental_confirmation", "fundamental_divergence", "valuation_stretch",
                     "leadership_breakdown", "emerging_weakness"}
        for tid, (_, _, fn) in rules.items():
            need = p["signal_min_sectors_percentile"] if tid in pct_based else p["backtest_min_sectors"]
            for k in self.keys:
                last = -10 ** 6
                for t in range(self.Lc + 1):
                    if first_ok is None or t < first_ok or nscored[t] < need:
                        continue  # mat cat chua du day: khong sinh tin hieu
                    try:
                        hit = bool(fn(k, t))
                    except (TypeError, IndexError, KeyError):
                        hit = False
                    if hit and t - last > cd:
                        events.append(self._event(tid, k, t))
                    if hit:
                        last = t
        events.sort(key=lambda e: (e["week_index"], e["sector"], e["type"]))
        for i, e in enumerate(events):
            e["id"] = f"{e['type']}:{e['sector']}:{e['week']}"
            e["status"] = "active" if e["week_index"] == self.Lc else "closed"
            e["exploratory"] = True
        self.signals = events

    def _event(self, tid, k, t):
        S = self.series
        vals = {
            "rs_score": r4(S["rs_score"][k][t], 2), "mf_score": r4(S["mf_score"][k][t], 2),
            "br_score": r4(S["br_score"][k][t], 2), "ms_score": r4(S["ms_score"][k][t], 2),
            "rs_rank_chg_4w": S["rs_rank_chg"]["4"][k][t],
            "n_sectors_scored": sum(1 for kk in self.keys if isnum(S["ms_score"][kk][t])),
            "pct_pe": r4(self.valuation["pct_pe"][k][t], 2) if self.valuation else None,
            "pct_pb": r4(self.valuation["pct_pb"][k][t], 2) if self.valuation else None,
            "pct_basis": "pe" if tid == "valuation_stretch" else None,
            "relret_4w": r4(S["rs_ret"]["4"][k][t]), "relret_13w": r4(S["rs_ret"]["13"][k][t]),
            "rel_trading_value": r4(S["rel_trading_value"][k][t], 2),
            "liq_share_chg": r4(S["liq_share_chg"][k][t], 2), "state": S["rot_state"][k][t],
        }
        return {
            "type": tid, "sector": k, "week": self.ids[t], "week_index": t, "values": vals,
            "fwd": {str(h): r4(self.fwd(k, t, h, 0)) for h in (1, 4, 13, 26)},
            "fwd_exec": {str(h): r4(self.fwd(k, t, h, self.p["backtest_exec_lag_weeks"])) for h in (1, 4, 13, 26)},
        }

    # --- insights
    def compute_insights(self):
        S = self.series
        mx = self.p["max_insights_per_week"]
        by_week = {}
        for e in self.signals:
            by_week.setdefault(e["week_index"], []).append(e)
        trans = {}
        for e in S["rot_transitions"]:
            trans.setdefault(self.ids.index(e["week"]), []).append(e)
        names = {"L": "Leading", "I": "Improving", "W": "Weakening", "G": "Lagging"}
        hist = []
        t0 = max(1, self.Lc + 1 - self.p["insights_history_weeks"])
        for t in range(t0, self.Lc + 1):
            cand = []
            for k in self.keys:
                lab = self.label[k]
                c1 = S["ms_rank_chg"]["1"][k][t]
                c4 = S["ms_rank_chg"]["4"][k][t]
                if isnum(c1) and abs(c1) >= 3:
                    cand.append((abs(c1) + 1, k, f"{lab}: hạng tổng hợp {'tăng' if c1 > 0 else 'giảm'} {abs(int(c1))} bậc so với tuần trước "
                                 f"(hiện hạng {S['ms_rank'][k][t]}).", {"ms_rank": S["ms_rank"][k][t], "ms_rank_chg_1w": c1}))
                elif isnum(c4) and abs(c4) >= 5:
                    cand.append((abs(c4) * 0.7, k, f"{lab}: hạng tổng hợp {'tăng' if c4 > 0 else 'giảm'} {abs(int(c4))} bậc trong 4 tuần.",
                                 {"ms_rank": S["ms_rank"][k][t], "ms_rank_chg_4w": c4}))
                sc = S["liq_share_chg"][k][t]
                if isnum(sc) and abs(sc) >= 1.5:
                    cand.append((abs(sc) * 2, k, f"{lab}: thị phần thanh khoản 4W {'tăng' if sc > 0 else 'giảm'} {abs(sc):.1f} điểm % so với 4 tuần trước.",
                                 {"liq_share_4w": r4(S["liq_share_4w"][k][t], 2), "liq_share_chg": r4(sc, 2)}))
            for e in trans.get(t, []):
                cand.append((6, e["sector"], f"{self.label[e['sector']]}: chuyển trạng thái {names[e['from']]} -> {names[e['to']]} (đã xác nhận 2 tuần).",
                             {"from": e["from"], "to": e["to"]}))
            for e in by_week.get(t, []):
                cand.append((5, e["sector"], f"{self.label[e['sector']]}: tín hiệu {self.signal_defs[e['type']]['label']} (thử nghiệm).",
                             {"type": e["type"]}))
            cand.sort(key=lambda x: -x[0])
            seen, items = {}, []
            for pr, k, text, met in cand:
                if seen.get(k, 0) >= 2:
                    continue
                seen[k] = seen.get(k, 0) + 1
                items.append({"sector": k, "text": text, "metrics": met})
                if len(items) >= mx:
                    break
            hist.append({"week": self.ids[t], "items": items})
        self.insights_history = hist
        self.insights = hist[-1] if hist else None

    # --- backtest
    def compute_backtest(self):
        p = self.p
        S = self.series
        lag = p["backtest_exec_lag_weeks"]
        valid_t = [t for t in range(self.Lc + 1)
                   if sum(1 for k in self.keys if isnum(S["ms_score"][k][t])) >= p["backtest_min_sectors"]]
        if len(valid_t) < p["backtest_min_weeks"]:
            self.backtest = {"unavailable": True,
                             "reason": f"Chỉ có {len(valid_t)} tuần hoàn chỉnh có đủ >= {p['backtest_min_sectors']} ngành có điểm tổng hợp "
                                       f"(cần >= {p['backtest_min_weeks']} tuần)."}
            return
        rt = 2 * (p["cost_bps_per_side"] + p["slippage_bps_per_side"]) / 1e4  # khu hoi 1 chan
        res = {"params": {"exec_lag_weeks": lag, "round_trip_cost_one_leg": rt,
                          "note": "Tín hiệu chốt cuối tuần t, vào lệnh cuối tuần t+lag; lợi nhuận tương đối so với VNINDEX. "
                                  "Trọng số các yếu tố cố định theo spec, không tối ưu trên mẫu: OOS là hold-out theo thời gian."},
               "n_weeks": len(valid_t), "first_week": self.ids[valid_t[0]], "last_week": self.ids[valid_t[-1]],
               "by_score": {}, "event_study": {}}
        split = int(len(valid_t) * (1 - p["oos_fraction"]))
        res["split_week"] = self.ids[valid_t[split]]

        def evaluate(score, h, tlist):
            ics, spreads, prev_top = [], [], None
            tops_turn = []
            for t in tlist:
                sc = {k: S[score][k][t] for k in self.keys}
                f = {k: self.fwd(k, t, h, lag) for k in self.keys}
                ks = [k for k in self.keys if isnum(sc[k]) and isnum(f[k])]
                if len(ks) < p["backtest_min_sectors"]:
                    continue
                ic = spearman([sc[k] for k in ks], [f[k] for k in ks])
                if ic is not None:
                    ics.append(ic)
                order = sorted(ks, key=lambda k: -sc[k])
                q = max(1, len(ks) // 4)
                top, bot = order[:q], order[-q:]
                spreads.append((t, mean([f[k] for k in top]) - mean([f[k] for k in bot]), mean([f[k] for k in top]),
                                mean([f[k] for k in bot])))
                if prev_top is not None:
                    tops_turn.append(1 - len(set(top) & prev_top) / len(top))
                prev_top = set(top)
            sp = [s[1] for s in spreads]
            top_ret = [s[2] for s in spreads]
            if len(sp) < 12:
                return {"unavailable": True, "reason": f"Chi {len(sp)} quan sat (can >= 12)."}
            net = [x - 2 * rt for x in sp]  # chi phi 2 chan (long + short), 1 khu hoi moi chu ky giu h tuan
            step = h
            nonov = sp[::step]
            return {
                "n_obs": len(sp), "ic_mean": r4(mean(ics)), "ic_t_hac": r4(hac_t(ics, max(4, h))),
                "ic_ir": r4(mean(ics) / stdev(ics)) if stdev(ics) else None,
                "spread_gross_mean": r4(mean(sp)), "spread_net_mean": r4(mean(net)),
                "spread_t_hac": r4(hac_t(sp, max(4, h))),
                "spread_boot_ci95": [r4(x) for x in (block_bootstrap_ci(sp, p["bootstrap_block"], p["bootstrap_n"], p["bootstrap_seed"]) or [])] or None,
                "top_quartile_mean": r4(mean(top_ret)), "hit_rate": r4(sum(1 for x in sp if x > 0) / len(sp), 3),
                "mean_weekly_top_turnover": r4(mean(tops_turn), 3),
                "non_overlapping_mean": r4(mean(nonov)), "n_non_overlapping": len(nonov),
            }

        for score in ("rs_score", "ms_score"):
            res["by_score"][score] = {}
            for h in p["backtest_horizons"]:
                res["by_score"][score][str(h)] = {
                    "full": evaluate(score, h, valid_t),
                    "in_sample": evaluate(score, h, valid_t[:split]),
                    "out_of_sample": evaluate(score, h, valid_t[split:]),
                }
        # walk-forward theo nam (diem tinh san, khong tuning): IC trung binh tung nam, h=4
        wf = {}
        for t in valid_t:
            yr = self.weeks[t]["end"][:4]
            wf.setdefault(yr, []).append(t)
        res["walk_forward_by_year_h4"] = {yr: {"ms_score": evaluate("ms_score", 4, ts), "rs_score": evaluate("rs_score", 4, ts)}
                                          for yr, ts in wf.items() if len(ts) >= 20}
        res["rs_vs_composite_h4"] = {
            "rs_ic": res["by_score"]["rs_score"]["4"]["full"].get("ic_mean"),
            "composite_ic": res["by_score"]["ms_score"]["4"]["full"].get("ic_mean"),
        }
        # event study
        by_type = {}
        for e in self.signals:
            by_type.setdefault(e["type"], []).append(e)
        for tid, evs in by_type.items():
            row = {"n_events": len(evs), "exploratory": True}
            for h in (1, 4, 13, 26):
                xs = [e["fwd_exec"][str(h)] for e in evs if isnum(e["fwd_exec"][str(h)])]
                row[str(h)] = {
                    "n": len(xs), "mean": r4(mean(xs)), "median": r4(median(xs)),
                    "hit_rate": r4(sum(1 for x in xs if x > 0) / len(xs), 3) if xs else None,
                    "boot_ci95": [r4(x) for x in (block_bootstrap_ci(xs, p["bootstrap_block"], p["bootstrap_n"], p["bootstrap_seed"]) or [])] or None,
                } if xs else {"n": 0, "mean": None}
            res["event_study"][tid] = row
        res["weekly_series"] = {
            "note": "Chuỗi tuần cho UI. Mảng song song theo `weeks` (= tuần THỰC HIỆN: lợi suất kiếm được trong tuần đó; "
                    "tín hiệu lấy ở `signal_weeks` = trước 2 tuần, vào lệnh cuối tuần t+1). Mỗi giá trị tại tuần e chỉ dùng "
                    "tín hiệu và lợi suất đến hết e (không look-ahead). Tuần thiếu quan sát = null (đường cong nối tiếp, "
                    "không điền 0); các chỉ số rolling chỉ có khi đủ cửa sổ liên tiếp. Chỉ tuần hoàn chỉnh. "
                    "Lợi suất = tương đối so với VNINDEX, tuần (h=1), cộng dồn bằng nhân gộp (xấp xỉ, không tái cân bằng danh mục).",
            "params": {"horizon_weeks": 1, "exec_lag_weeks": lag, "cost_per_side": rt / 2,
                       "turnover_cost": "chi phí tuần = 2 x (cost+slippage một chiều) x (tỷ lệ mã mới vào top + tỷ lệ mã mới vào bottom)"},
            "by_score": {},
        }
        for score in ("rs_score", "ms_score"):
            ws = self._weekly_series(score, valid_t, lag, rt / 2)
            res["weekly_series"]["by_score"][score] = ws.pop("series")
            if "weeks" not in res["weekly_series"]:
                res["weekly_series"]["weeks"] = ws["weeks"]
                res["weekly_series"]["signal_weeks"] = ws["signal_weeks"]
        self.backtest = res

    def _weekly_series(self, score, valid_t, lag, cost_side):
        """Chuoi tuan (h=1) theo luoi tuan thuc hien e = t + lag + 1."""
        S = self.series
        p = self.p
        e0 = valid_t[0] + lag + 1
        G = max(0, self.Lc - e0 + 1)
        N = lambda: [None] * G
        names = ["q1", "q2", "q3", "q4"]
        qret = {n: N() for n in names}
        spread, ic, tturn, bturn, cost = N(), N(), N(), N(), N()
        prev = None
        c_one = cost_side
        for t in valid_t:
            e = t + lag + 1
            if e > self.Lc:
                prev = None
                continue
            sc = {k: S[score][k][t] for k in self.keys}
            f = {k: self.fwd(k, t, 1, lag) for k in self.keys}
            ks = [k for k in self.keys if isnum(sc[k]) and isnum(f[k])]
            i = e - e0
            if len(ks) < self.p["backtest_min_sectors"]:
                prev = None
                continue
            order = sorted(ks, key=lambda k: -sc[k])
            n = len(order)
            b = [n * j // 4 for j in range(5)]
            groups = [order[b[j]:b[j + 1]] for j in range(4)]
            for nm, g in zip(names, groups):
                qret[nm][i] = mean([f[k] for k in g])
            top, bot = set(groups[0]), set(groups[3])
            spread[i] = qret["q1"][i] - qret["q4"][i]
            ic[i] = spearman([sc[k] for k in ks], [f[k] for k in ks])
            if prev is not None and prev[0] == t - 1:
                tt = 1 - len(top & prev[1]) / len(top)
                bt = 1 - len(bot & prev[2]) / len(bot)
                tturn[i], bturn[i] = tt, bt
                cost[i] = 2 * c_one * (tt + bt)
            prev = (t, top, bot)
        net = [spread[i] - cost[i] if isnum(spread[i]) and isnum(cost[i]) else None for i in range(G)]

        def cum(xs):
            w, out = 1.0, N()
            for i, x in enumerate(xs):
                if isnum(x):
                    w *= 1 + x
                    out[i] = w - 1
            return out

        def dd(xs):
            w, pk, out = 1.0, 1.0, N()
            for i, x in enumerate(xs):
                if isnum(x):
                    w *= 1 + x
                    pk = max(pk, w)
                    out[i] = w / pk - 1
            return out

        def roll(xs, n, fn):
            out = N()
            for i in range(n - 1, G):
                w = xs[i - n + 1:i + 1]
                if all(isnum(x) for x in w):
                    out[i] = fn(w)
            return out

        def ir(w, ann=1.0):
            sd = stdev(w)
            return mean(w) / sd * ann if sd else None

        gross_c, net_c = cum(spread), cum(net)
        # chi phi tich luy tren cung tap tuan co net (de gross-net nhat quan)
        both = [spread[i] if isnum(net[i]) else None for i in range(G)]
        gross_cmp = cum(both)
        cost_drag = [gross_cmp[i] - net_c[i] if isnum(gross_cmp[i]) and isnum(net_c[i]) else None for i in range(G)]
        rl4 = lambda a: rl(a, 4)
        series = {
            "quartile_cum_excess": {n: rl4(cum(qret[n])) for n in names},          # BT01 (q1 = top, q4 = bottom)
            "quartile_weekly_excess": {n: rl4(qret[n]) for n in names},
            "spread_weekly": rl4(spread),                                         # BT02 top - bottom
            "spread_cum_gross": rl4(gross_c),
            "spread_cum_net": rl4(net_c),                                         # sau chi phi (tu tuan co turnover)
            "win_rate_roll_26": rl(roll(spread, 26, lambda w: sum(1 for x in w if x > 0) / len(w)), 3),   # BT03
            "win_rate_roll_52": rl(roll(spread, 52, lambda w: sum(1 for x in w if x > 0) / len(w)), 3),   # BT04
            "ic_weekly": rl4(ic),
            "ic_roll_26": rl4(roll(ic, 26, mean)),                                # BT05
            "ic_roll_52": rl4(roll(ic, 52, mean)),
            "ic_ir_roll_26": rl4(roll(ic, 26, ir)),                               # BT06 (mean IC / std IC)
            "spread_ir_roll_26_ann": rl4(roll(spread, 26, lambda w: ir(w, math.sqrt(52)))),
            "drawdown_gross": rl4(dd(spread)),                                    # BT07
            "drawdown_net": rl4(dd(net)),
            "turnover_top": rl(tturn, 3), "turnover_bottom": rl(bturn, 3),        # BT08
            "cost_weekly": rl(cost, 5), "cost_cum_drag": rl4(cost_drag),          # BT09
        }
        return {"weeks": self.ids[e0:e0 + G], "signal_weeks": self.ids[valid_t[0]:valid_t[0] + G], "series": series}

    # --- quality
    def compute_quality(self):
        S = self.series
        metrics = ["rs_score", "mf_score", "br_score", "ms_score", "liq_share_4w", "rel_trading_value", "rot_state"]
        cov = {}
        for k in self.keys:
            c = {}
            for m in metrics:
                a = S[m][k][: self.Lc + 1]
                c[m] = r4(sum(1 for x in a if x is not None) / len(a), 3) if a else None
            c["index_ew"] = r4(sum(1 for x in self.idx[k][: self.Lc + 1] if isnum(x)) / (self.Lc + 1), 3) if self.Lc >= 0 else None
            c["pe"] = (r4(sum(1 for x in self.valuation["pe"][k][: self.Lc + 1] if isnum(x)) / (self.Lc + 1), 3)
                       if self.valuation else None)
            c["fundamental"] = (r4(sum(1 for x in self.fund["score"][k][: self.Lc + 1] if isnum(x)) / (self.Lc + 1), 3)
                                if self.fund else None)
            c["n_stocks"] = len(self.members[k])
            c["n_primary"] = len(self.primary[k])
            c["n_eligible_latest"] = self.n_elig[k][self.Lc] if self.Lc >= 0 else None
            c["low_coverage_latest"] = self.lowcov[k][self.Lc] if self.Lc >= 0 else None
            cov[k] = c
        self.quality = {"coverage_by_sector": cov,
                        "weeks_total": self.W, "weeks_complete": self.Lc + 1,
                        "provisional_weeks": [self.ids[t] for t in range(self.Lc + 1, self.W)],
                        "notes": self.notes}

    def provisional(self):
        out = []
        for t in range(self.Lc + 1, self.W):
            ew = {}
            for k in self.keys:
                rs = []
                for s in self.members[k]:
                    a, b = self.adc_arr[s][t], self.adc_arr[s][t - 1] if t >= 1 else None
                    if t - 1 >= 0 and self.elig[s][min(t - 1, self.Lc)] and isnum(a) and isnum(b) and b > 0 and t - 1 <= self.Lc:
                        rs.append(a / b - 1)
                ew[k] = r4(sum(rs) / len(rs)) if len(rs) >= self.p["min_stocks_index"] else None
            br = None
            if t >= 1 and isnum(self.bench[t]) and isnum(self.bench[t - 1]):
                br = self.bench[t] / self.bench[t - 1] - 1
            out.append({"week": self.ids[t], "provisional": True, "bench_return": r4(br),
                        "ew_return": ew,
                        "rel_return": {k: (r4((1 + ew[k]) / (1 + br) - 1) if isnum(ew[k]) and isnum(br) else None) for k in self.keys},
                        "note": "Tuần chưa hoàn thành: chỉ để tham khảo, không đưa vào hạng, tín hiệu, backtest."})
        return out

    # --- chay tat ca
    def run(self):
        self._val = {s: self.arr(s, "val") for s in self.stocks}
        self.compute_benchmark()
        self.compute_eligibility()
        self.compute_indices()
        self.compute_rs()
        self.compute_money_flow()
        self.compute_breadth()
        self.compute_composite()
        self.compute_rotation()
        self.compute_market()
        self.compute_valuation()
        self.compute_fundamentals()
        self.compute_fund_extra()
        self.compute_signals()
        self.compute_insights()
        self.compute_backtest()
        self.compute_quality()
        return self.export()

    def export(self):
        S = self.series
        keep2 = lambda d, nd=2: {k: rl(v, nd) for k, v in d.items()}
        series = {
            "benchmark_index": S["benchmark_index"],
            "index_ew": S["index_ew"], "index_cw": S["index_cw"], "cw_mcap_coverage": S["cw_mcap_coverage"],
            "rel_base100": keep2(S["rel_base100"], 3),
            "rs_ret": {n: keep2(d, 4) for n, d in S["rs_ret"].items()},
            "rs_score": keep2(S["rs_score"], 2), "rs_rank": S["rs_rank"], "rs_rank_chg": S["rs_rank_chg"],
            "momentum_4w": keep2(S["momentum_4w"], 2), "risk_adj_rel": keep2(S["risk_adj_rel"], 3),
            "top_quartile_persistence": keep2(S["top_quartile_persistence"], 3),
            "mf_score": keep2(S["mf_score"], 2), "mf_rank": S["mf_rank"], "mf_rank_chg": S["mf_rank_chg"],
            "liq_share_4w": keep2(S["liq_share_4w"], 3), "liq_share_chg": keep2(S["liq_share_chg"], 3),
            "rel_trading_value": keep2(S["rel_trading_value"], 3),
            "turnover": (keep2(S["turnover"], 5) if S["turnover"] else None),
            "turnover_pct_52w": (keep2(S["turnover_pct_52w"], 1) if S["turnover_pct_52w"] else None),
            "negotiated": ({k: (keep2(v, 3) if k != "note" else v) for k, v in S["negotiated"].items()}
                           if S.get("negotiated") else None),
            "foreign": ({k: (keep2(v, 2) if k != "note" else v) for k, v in S["foreign"].items()} if S["foreign"] else None),
            "br_score": keep2(S["br_score"], 2), "br_rank": S["br_rank"],
            "pct_above_ma10": keep2(S["pct_above_ma10"], 2), "pct_above_ma40": keep2(S["pct_above_ma40"], 2),
            "pct_out_13": keep2(S["pct_out_13"], 2),
            "index_seg": S["index_seg"],
            "breadth": {n: keep2(d, 3) for n, d in S["breadth"].items()},
            "ms_score": keep2(S["ms_score"], 2), "ms_rank": S["ms_rank"], "ms_rank_chg": S["ms_rank_chg"],
            "rot_x": keep2(S["rot_x"], 4), "rot_y": keep2(S["rot_y"], 4),
            "rot_raw": S["rot_raw"], "rot_state": S["rot_state"], "state_dur": S["state_dur"],
            "low_coverage": self.lowcov,
        }
        sectors = []
        for i, s in enumerate(self.sectors):
            k = s["key"]
            sectors.append({"key": k, "label": s.get("label", k), "route_key": s.get("route_key"),
                            "color": PALETTE[i % len(PALETTE)], "n_stocks": len(self.members[k]),
                            "n_primary": len(self.primary[k]), "eligible_by_week": self.n_elig[k]})
        params = dict(self.p)
        params["mf_weights_effective"] = self.mf_eff
        return {
            "schema": 1,
            "generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "source_generated": self.wk.get("generated"),
            "methodology": {"version": VERSION, "params": params, "benchmark": self.bench_name,
                            "return_basis": "giá điều chỉnh (adClose, gồm điều chỉnh cổ tức/chia tách của nguồn) theo tuần, không phải price return thuần; benchmark VNINDEX là chỉ số giá",
                            "weighting": {"equal_weight": True, "cap_weight": bool(self.idx_cw),
                                          "cap_weight_name": "Free-float market-cap-weighted" if self.idx_cw else None,
                                          "free_float_coverage": {"n_with_ratio": len(self.ff), "n_stocks": len(self.stocks),
                                                                   "as_of": self._ff_asof() if self.ff else None,
                                                                   "point_in_time": False}},
                            "limitations": list(dict.fromkeys(self.limitations)),
                            "signal_definitions": self.signal_defs,
                            "doc": "data/sector-intel/METHODOLOGY.md"},
            "weeks": self.ids,
            "weeks_meta": [{"id": w["id"], "start": w.get("start"), "end": w.get("end"), "complete": bool(w.get("complete"))}
                           for w in self.weeks],
            "last_complete_week": self.ids[self.Lc] if self.Lc >= 0 else None,
            "sectors": sectors, "series": series,
            "factor_corr": S["factor_corr"],
            "rotation": {"transitions": S["rot_transitions"],
                         "leadership_turnover_4w": rl(S["leadership_turnover_4w"], 3),
                         "pct_leading_improving": rl(S["pct_leading_improving"], 2)},
            "market": self.market,
            "signals": [{k: v for k, v in e.items() if k != "week_index"} for e in self.signals],
            "insights": self.insights, "insights_history": self.insights_history,
            "fundamentals": self.fund, "fundamentals_extra": self.fund_extra, "valuation": self.valuation,
            "backtest": self.backtest, "provisional": self.provisional(),
            "quality": self.quality,
        }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", default=str(SI / "weekly-stocks.json"))
    ap.add_argument("--output-dir", default=str(SI))
    ap.add_argument("--free-float", default=str(SI / "free-float.json"))
    ap.add_argument("--quarterly", default=str(DATA / "company-quarterly.json"))
    a = ap.parse_args()
    wk = load_json(a.input)
    q = load_json(a.quarterly) if Path(a.quarterly).exists() else None
    ffp = Path(a.free_float)
    ff = load_json(ffp).get("tickers") if ffp.exists() else None
    fins = [load_json(f) for f in sorted(DATA.glob("*-financials.json"))]
    out = Engine(wk, quarterly=q, free_float=ff, financials=fins).run()
    od = Path(a.output_dir)
    od.mkdir(parents=True, exist_ok=True)
    txt = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    (od / "sector-intel.json").write_text(txt, encoding="utf-8")
    (od / "sector-intel.js").write_text("window.SECTOR_INTEL=" + txt + ";\n", encoding="utf-8")
    print(f"OK: {len(out['weeks'])} tuan, {len(out['sectors'])} nganh, {len(out['signals'])} tin hieu, "
          f"{len(txt) // 1024} KB -> {od}")


if __name__ == "__main__":
    main()
