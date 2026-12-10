# -*- coding: utf-8 -*-
"""Sector Intelligence: Money flow / thanh khoản, Breadth và độ bền chỉ số ngành.

Đọc  : data/sector-intel/weekly-stocks.json, free-float.json, sector-intel.json (chỉ lấy weeks)
Ghi  : data/sector-intel/flowbreadth.json và flowbreadth.js (window.SECTOR_INTEL_FB)
Công thức chung (EMA, Z, xếp hạng) lấy từ scripts/si_derived.py. Không sửa build_sector_intel.py.

A. money_flow  : share GTGD ngành/tổng GTGD (primary_sector, tổng=100%), EMA4/6, TS-Z 26/52/104/156,
                 robust Z, relative liquidity strength, momentum, hạng smooth, tương quan thành phần,
                 khối ngoại (fnet) tách riêng.
B. breadth     : % mã outperform VN-Index 4/13/26W, % trên MA10W/MA40W, % RS dương, % momentum cải thiện,
                 EMA4; luôn kèm mẫu số.
C. liquidity_robustness: so sánh các biến thể chỉ số ngành (EW, FF-CW, capped, liquidity-adjusted...).
Mọi giá trị chỉ dùng dữ liệu <= tuần t; thiếu = null (không 0). Tuần chưa hoàn thành = null.
Nguồn giá/GTGD/vốn hóa/khối ngoại: Widata; free-float: Vietcap IQ (snapshot, không point-in-time).
"""
import argparse
import json
import math
import os
import statistics
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import si_derived as D  # noqa: E402

ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, "data", "sector-intel")
VERSION = "2.0.0"

PARAMS = {
    "min_history_weeks": 26, "min_median_adtv_vnd": 200000000, "adtv_window_weeks": 13,
    "min_session_ratio": 0.8, "min_stocks_index": 3, "min_stocks_breadth": 3,
    "ema_share": [4, 6], "ema_breadth": 4, "tsz_windows": [26, 52, 104, 156], "tsz_default": 52,
    "rls_base_weeks": 52, "rls_min_obs": 26, "mom_weeks": 4,
    "rs_weights": {"4W": 0.2, "13W": 0.5, "26W": 0.3}, "rs_smooth": 6, "min_stocks_xs": 8,
    "ma_short": 10, "ma_long": 40,
    "cap_levels": [0.15, 0.30], "adtv_thresholds_bn": [0.2, 0.5, 1.0],
    "abnormal_week_return": 0.40, "min_sectors_rank": 8, "rank_window_weeks": 13,
}

ISNUM = D._ok


def isnum(x):
    return D._ok(x)


def r4(x, nd=4):
    return None if not isnum(x) else round(float(x), nd)


def rl(xs, nd=4):
    return [r4(x, nd) for x in xs]


def pearson(a, b):
    pr = [(x, y) for x, y in zip(a, b) if isnum(x) and isnum(y)]
    if len(pr) < 10:
        return None
    mx = sum(p[0] for p in pr) / len(pr)
    my = sum(p[1] for p in pr) / len(pr)
    sxx = sum((p[0] - mx) ** 2 for p in pr)
    syy = sum((p[1] - my) ** 2 for p in pr)
    if sxx <= 0 or syy <= 0:
        return None
    return sum((p[0] - mx) * (p[1] - my) for p in pr) / math.sqrt(sxx * syy)


def spearman(a, b):
    pr = [(x, y) for x, y in zip(a, b) if isnum(x) and isnum(y)]
    if len(pr) < 3:
        return None
    return pearson_raw(_avg_ranks([p[0] for p in pr]), _avg_ranks([p[1] for p in pr]))


def _avg_ranks(v):
    """Hạng trung bình tăng dần, O(n log n) (dùng cho mẫu lớn)."""
    idx = sorted(range(len(v)), key=lambda i: v[i])
    r = [0.0] * len(v)
    i = 0
    while i < len(idx):
        j = i
        while j + 1 < len(idx) and v[idx[j + 1]] == v[idx[i]]:
            j += 1
        for q in range(i, j + 1):
            r[idx[q]] = (i + j) / 2.0 + 1
        i = j + 1
    return r


def pearson_raw(a, b):
    n = len(a)
    mx = sum(a) / n
    my = sum(b) / n
    sxx = sum((x - mx) ** 2 for x in a)
    syy = sum((y - my) ** 2 for y in b)
    if sxx <= 0 or syy <= 0:
        return None
    return sum((x - mx) * (y - my) for x, y in zip(a, b)) / math.sqrt(sxx * syy)


def mean(xs):
    xs = [x for x in xs if isnum(x)]
    return sum(xs) / len(xs) if xs else None


def stdev0(xs):
    xs = [x for x in xs if isnum(x)]
    if len(xs) < 2:
        return None
    m = sum(xs) / len(xs)
    return math.sqrt(sum((x - m) ** 2 for x in xs) / len(xs))


def quantile(xs, q):
    xs = sorted(x for x in xs if isnum(x))
    if not xs:
        return None
    i = q * (len(xs) - 1)
    lo, hi = int(math.floor(i)), int(math.ceil(i))
    return xs[lo] + (xs[hi] - xs[lo]) * (i - lo)


# ------------------------------------------------------------------ cốt lõi
class FlowBreadth:
    def __init__(self, wk, ff, weeks_ids, params=None):
        self.p = dict(PARAMS)
        if params:
            self.p.update(params)
        self.wk = wk
        self.weeks = wk["weeks"]
        self.W = len(self.weeks)
        self.ids = weeks_ids or [w["id"] for w in self.weeks]
        comp = [i for i, w in enumerate(self.weeks) if w.get("complete")]
        self.Lc = comp[-1] if comp else -1
        self.stocks = wk["stocks"]
        self.keys = [s["key"] for s in wk["sectors"]]
        self.label = {s["key"]: s.get("label", s["key"]) for s in wk["sectors"]}
        self.members = {s["key"]: [t for t in s.get("tickers", []) if t in self.stocks] for s in wk["sectors"]}
        self.primary = {k: [t for t, st in self.stocks.items() if st.get("primary_sector") == k] for k in self.keys}
        self.ff = {}
        for t, v in (ff or {}).items():
            r = v.get("ratio") if isinstance(v, dict) else v
            if isnum(r) and 0 < r <= 1:
                self.ff[t] = float(r)
        self.ff_asof = sorted({v.get("as_of") for v in (ff or {}).values() if isinstance(v, dict) and v.get("as_of")})
        self.ff_asof = self.ff_asof[-1] if self.ff_asof else None
        self.bench = self._bench()
        self.none = [None] * self.W

    def _bench(self):
        c = (self.wk.get("benchmark", {}).get("VNINDEX") or {}).get("c") or [None] * self.W
        return [x if isnum(x) else None for x in c]

    def arr(self, s, f):
        a = self.stocks[s].get(f)
        return list(a) if a is not None and len(a) == self.W else [None] * self.W

    # ---- điều kiện mã (giống build_sector_intel.compute_eligibility), tách ngưỡng ADTV ra riêng
    def prepare_stocks(self):
        p = self.p
        nW = p["adtv_window_weeks"]
        self.adc, self.val, self.mcap, self.fnet, self.sess, self.days = {}, {}, {}, {}, {}, {}
        self.ret, self.adtv, self.base_ok = {}, {}, {}
        for s in self.stocks:
            adc, val, days = self.arr(s, "adc"), self.arr(s, "val"), self.arr(s, "days")
            sess = self.arr(s, "sessions_traded")
            self.adc[s], self.val[s], self.days[s], self.sess[s] = adc, val, days, sess
            self.mcap[s], self.fnet[s] = self.arr(s, "mcap"), self.arr(s, "fnet")
            r = [None] * self.W
            for t in range(1, self.W):
                if isnum(adc[t]) and isnum(adc[t - 1]) and adc[t - 1] > 0:
                    r[t] = adc[t] / adc[t - 1] - 1
            self.ret[s] = r
            has_sess = any(isnum(x) for x in sess)
            ad = [None] * self.W
            ok = [False] * self.W
            cnt = 0
            for t in range(self.W):
                if isnum(adc[t]):
                    cnt += 1
                if t > self.Lc:
                    continue
                lo = max(0, t - nW + 1)
                a = [val[j] / days[j] for j in range(lo, t + 1)
                     if isnum(val[j]) and isnum(days[j]) and days[j] > 0]
                if len(a) < min(10, nW):
                    continue
                ad[t] = statistics.median(a)
                if cnt < p["min_history_weeks"]:
                    continue
                if has_sess:
                    sd = sum(sess[j] for j in range(lo, t + 1) if isnum(sess[j]))
                    dd = sum(days[j] for j in range(lo, t + 1) if isnum(days[j]) and isnum(sess[j]))
                    if dd <= 0 or sd / dd < p["min_session_ratio"]:
                        continue
                ok[t] = True
            self.adtv[s], self.base_ok[s] = ad, ok

    def elig(self, s, t, thr_bn):
        return self.base_ok[s][t] and isnum(self.adtv[s][t]) and self.adtv[s][t] >= thr_bn * 1e9

    # ================================================================ A. money flow
    def money_flow(self):
        p = self.p
        W, Lc = self.W, self.Lc
        val_sec = {k: [None] * W for k in self.keys}
        nval = {k: [None] * W for k in self.keys}
        for k in self.keys:
            for t in range(W):
                if t > Lc:
                    continue
                vs = [self.val[s][t] for s in self.primary[k] if isnum(self.val[s][t])]
                if vs:
                    val_sec[k][t] = sum(vs)
                    nval[k][t] = len(vs)
        total = [None] * W
        for t in range(W):
            vs = [val_sec[k][t] for k in self.keys if isnum(val_sec[k][t])]
            if vs and t <= Lc:
                total[t] = sum(vs)
        share = {k: [None] * W for k in self.keys}
        for k in self.keys:
            for t in range(W):
                if isnum(val_sec[k][t]) and isnum(total[t]) and total[t] > 0:
                    share[k][t] = 100.0 * val_sec[k][t] / total[t]
        # turnover tuần = GTGD tuần / vốn hóa free-float (các mã có đủ val, mcap, free-float)
        turn = {k: [None] * W for k in self.keys}
        for k in self.keys:
            for t in range(W):
                if t > Lc:
                    continue
                num = den = 0.0
                for s in self.primary[k]:
                    v, mc = self.val[s][t], self.mcap[s][t]
                    if s in self.ff and isnum(v) and isnum(mc) and mc > 0:
                        num += v
                        den += mc * self.ff[s]
                if den > 0:
                    turn[k][t] = num / den
        mf = {}
        e4, e6 = p["ema_share"]
        mf["share_pct"] = share
        mf["share_ema4"] = {k: D.ema(share[k], e4) for k in self.keys}
        mf["share_ema6"] = {k: D.ema(share[k], e6) for k in self.keys}
        logv = {k: D.log_transform_pos(val_sec[k]) for k in self.keys}
        tsz = {}

        def minobs(w):
            return min(w, max(26, w // 2))
        for w in p["tsz_windows"]:
            tsz["share_%d" % w] = {k: D.ts_zscore(share[k], w, minobs(w)) for k in self.keys}
            tsz["turnover_%d" % w] = {k: D.ts_zscore(turn[k], w, minobs(w)) for k in self.keys}
            tsz["value_log_%d" % w] = {k: D.ts_zscore(logv[k], w, minobs(w)) for k in self.keys}
        d = p["tsz_default"]
        mf["tsz"] = tsz
        mf["value_robust_z_%d" % d] = {k: D.ts_robust_z(logv[k], d, minobs(d)) for k in self.keys}
        mf["share_tsz%d_ema6" % d] = {k: D.ema(tsz["share_%d" % d][k], e6) for k in self.keys}
        mf["turnover_tsz%d_ema6" % d] = {k: D.ema(tsz["turnover_%d" % d][k], e6) for k in self.keys}
        mf["value_tsz%d_ema6" % d] = {k: D.ema(tsz["value_log_%d" % d][k], e6) for k in self.keys}
        mf["turnover_week"] = turn
        # relative liquidity strength: share EMA4 hiện tại / trung bình share EMA4 52 tuần trước đó (t-52..t-1) - 1
        B, mo = p["rls_base_weeks"], p["rls_min_obs"]
        rls = {k: [None] * W for k in self.keys}
        for k in self.keys:
            x = mf["share_ema4"][k]
            for t in range(W):
                if not isnum(x[t]):
                    continue
                w = [v for v in x[max(0, t - B):t] if isnum(v)]
                if len(w) >= mo and sum(w) > 0:
                    rls[k][t] = 100.0 * (x[t] / (sum(w) / len(w)) - 1)
        mf["relative_liquidity_strength_pct"] = rls
        mf["mf_momentum_4w_pp"] = {k: D.momentum(mf["share_ema4"][k], p["mom_weeks"]) for k in self.keys}
        # hạng thanh khoản đã smooth (hạng tính SAU khi smooth; không smooth trực tiếp trên hạng)
        for name, src in (("rank_share_ema6", mf["share_ema6"]),
                          ("rank_tsz%d_ema6" % d, mf["share_tsz%d_ema6" % d])):
            rk = {k: [None] * W for k in self.keys}
            for t in range(W):
                col = {k: src[k][t] for k in self.keys}
                r = D.xs_rank(col, "min")
                n = sum(1 for v in col.values() if isnum(v))
                if n >= p["min_sectors_rank"]:
                    for k in self.keys:
                        rk[k][t] = r[k]
            mf[name] = rk
        mf["_val_sec"] = val_sec
        mf["_nval"] = nval
        mf["_total"] = total
        self.mf = mf
        self.foreign()
        self.component_corr()

    def foreign(self):
        """Khối ngoại tách riêng. fnet(ngành)=tổng fnet các mã primary có GTGD; yêu cầu mọi mã có GTGD đều có fnet."""
        W, Lc = self.W, self.Lc
        net = {k: [None] * W for k in self.keys}
        ratio = {k: [None] * W for k in self.keys}
        cov = {k: [None] * W for k in self.keys}
        for k in self.keys:
            for t in range(W):
                if t > Lc:
                    continue
                sv = [s for s in self.primary[k] if isnum(self.val[s][t]) and self.val[s][t] > 0]
                if not sv:
                    continue
                fn = [self.fnet[s][t] for s in sv if isnum(self.fnet[s][t])]
                cov[k][t] = len(fn) / len(sv)
                if len(fn) == len(sv):
                    net[k][t] = sum(fn)
                    tv = sum(self.val[s][t] for s in sv)
                    if tv > 0:
                        ratio[k][t] = 100.0 * net[k][t] / tv
        cum4 = {k: [None] * W for k in self.keys}
        for k in self.keys:
            for t in range(3, W):
                w = net[k][t - 3:t + 1]
                if all(isnum(x) for x in w):
                    cum4[k][t] = sum(w)
        self.fgn = {"net_value_week_bn_vnd": {k: [None if x is None else x / 1e9 for x in net[k]] for k in self.keys},
                    "net_cum4w_bn_vnd": {k: [None if x is None else x / 1e9 for x in cum4[k]] for k in self.keys},
                    "net_pct_of_value": ratio,
                    "net_pct_of_value_ema4": {k: D.ema(ratio[k], 4) for k in self.keys},
                    "coverage_fnet": cov}

    def component_corr(self):
        d = self.p["tsz_default"]
        comps = {
            "share_tsz%d" % d: self.mf["tsz"]["share_%d" % d],
            "turnover_tsz%d" % d: self.mf["tsz"]["turnover_%d" % d],
            "value_log_tsz%d" % d: self.mf["tsz"]["value_log_%d" % d],
            "relative_liquidity_strength": self.mf["relative_liquidity_strength_pct"],
            "mf_momentum_4w": self.mf["mf_momentum_4w_pp"],
        }
        names = list(comps)
        out = {"components": names, "pearson": {}, "spearman": {}, "n_pairs": {}, "mean_within_sector_pearson": {}}
        for i, a in enumerate(names):
            for b in names[i + 1:]:
                xa, xb = [], []
                for k in self.keys:
                    for t in range(self.Lc + 1):
                        u, v = comps[a][k][t], comps[b][k][t]
                        if isnum(u) and isnum(v):
                            xa.append(u)
                            xb.append(v)
                key = a + "|" + b
                out["pearson"][key] = r4(pearson(xa, xb), 3)
                out["spearman"][key] = r4(spearman(xa, xb), 3)
                out["n_pairs"][key] = len(xa)
                ws = [pearson(comps[a][k], comps[b][k]) for k in self.keys]
                out["mean_within_sector_pearson"][key] = r4(mean(ws), 3)
        hi = [k for k, v in out["pearson"].items() if isnum(v) and abs(v) >= 0.8]
        out["redundant_pairs_abs_ge_0.8"] = hi
        out["note"] = ("Pearson/Spearman gộp theo (ngành, tuần); cặp |r| >= 0.8 mang thông tin trùng nhau, "
                       "không nên cộng điểm cùng lúc. Value_log_tsz chứa cả xu hướng chung của toàn thị trường, "
                       "share_tsz đã loại phần này.")
        self.corr = out

    # ================================================================ B. breadth
    def stock_rs(self):
        """RS cổ phiếu: Z cắt ngang (mọi mã đủ điều kiện, mọi ngành) của relative return 4/13/26W so với VN-Index;
        composite 0.2/0.5/0.3 (cần đủ 3 thành phần) -> EMA6; momentum 4W = S(t)-S(t-4)."""
        p, W, Lc = self.p, self.W, self.Lc
        ks = {"4W": 4, "13W": 13, "26W": 26}
        elig_any = {s: [self.elig(s, t, p["adtv_thresholds_bn"][0]) for t in range(W)] for s in self.stocks}
        rel = {h: {s: [None] * W for s in self.stocks} for h in ks}
        for h, n in ks.items():
            for s in self.stocks:
                a = self.adc[s]
                for t in range(n, Lc + 1):
                    if elig_any[s][t] and isnum(a[t]) and isnum(a[t - n]) and a[t - n] > 0 \
                            and isnum(self.bench[t]) and isnum(self.bench[t - n]) and self.bench[t - n] > 0:
                        rel[h][s][t] = (a[t] / a[t - n]) / (self.bench[t] / self.bench[t - n]) - 1
        zs = {h: D.xs_zscore(rel[h], p["min_stocks_xs"]) for h in ks}
        self.rel_stock = rel
        self.rs_sm, self.rs_mom = {}, {}
        for s in self.stocks:
            comp = D.composite({h: zs[h][s] for h in ks}, p["rs_weights"])
            sm = D.ema(comp, p["rs_smooth"])
            self.rs_sm[s] = sm
            self.rs_mom[s] = D.momentum(sm, p["mom_weeks"])
        self.elig_any = elig_any

    def breadth(self):
        p, W, Lc = self.p, self.W, self.Lc
        self.stock_rs()
        names = ["pct_out_4", "pct_out_13", "pct_out_26", "pct_above_ma10", "pct_above_ma40",
                 "pct_rs_positive", "pct_momentum_improving"]
        pct = {n: {k: [None] * W for k in self.keys} for n in names}
        den = {n: {k: [None] * W for k in self.keys} for n in names}
        nel = {k: [None] * W for k in self.keys}
        mn = p["min_stocks_breadth"]
        for k in self.keys:
            for t in range(Lc + 1):
                ss = [s for s in self.members[k] if self.elig_any[s][t]]
                nel[k][t] = len(ss)
                if len(ss) < mn:
                    continue
                for n, h in (("pct_out_4", 4), ("pct_out_13", 13), ("pct_out_26", 26)):
                    if t - h < 0 or not isnum(self.bench[t]) or not isnum(self.bench[t - h]):
                        continue
                    b = self.bench[t] / self.bench[t - h] - 1
                    fl = [self.adc[s][t] / self.adc[s][t - h] - 1 > b for s in ss
                          if isnum(self.adc[s][t]) and isnum(self.adc[s][t - h]) and self.adc[s][t - h] > 0]
                    self._put(pct, den, n, k, t, fl, mn)
                for n, w in (("pct_above_ma10", p["ma_short"]), ("pct_above_ma40", p["ma_long"])):
                    fl = []
                    for s in ss:
                        if t - w + 1 < 0:
                            continue
                        win = self.adc[s][t - w + 1:t + 1]
                        if all(isnum(x) for x in win):
                            fl.append(self.adc[s][t] > sum(win) / w)
                    self._put(pct, den, n, k, t, fl, mn)
                fl = [self.rs_sm[s][t] > 0 for s in ss if isnum(self.rs_sm[s][t])]
                self._put(pct, den, "pct_rs_positive", k, t, fl, mn)
                fl = [self.rs_mom[s][t] > 0 for s in ss if isnum(self.rs_mom[s][t])]
                self._put(pct, den, "pct_momentum_improving", k, t, fl, mn)
        ema4 = {n: {k: D.ema(pct[n][k], p["ema_breadth"]) for k in self.keys} for n in names}
        self.br = {"pct": pct, "denominator": den, "ema4": ema4, "n_eligible": nel}

    @staticmethod
    def _put(pct, den, n, k, t, fl, mn):
        if len(fl) >= mn:
            pct[n][k][t] = 100.0 * sum(1 for x in fl if x) / len(fl)
            den[n][k][t] = len(fl)

    # ================================================================ C. độ bền chỉ số
    @staticmethod
    def cap_weights(w, cap):
        """w: list trọng số chuẩn hóa (tổng 1). Trần cap, phần dư chia theo tỷ lệ cho mã chưa chạm trần.
        Nếu n*cap < 1 (không khả thi) -> trả về None (người gọi dùng trọng số bằng nhau)."""
        n = len(w)
        if n * cap < 1 - 1e-12:
            return None
        w = list(w)
        capped = [False] * n
        for _ in range(n + 1):
            over = [i for i in range(n) if not capped[i] and w[i] > cap + 1e-12]
            if not over:
                break
            for i in over:
                capped[i] = True
                w[i] = cap
            rest = 1.0 - sum(w[i] for i in range(n) if capped[i])
            free = [i for i in range(n) if not capped[i]]
            tot = sum(w[i] for i in free)
            if not free or tot <= 0:
                break
            for i in free:
                w[i] = w[i] / tot * rest
        return w

    VARIANTS = [
        ("ew", "Equal-weight (ADTV >= 0.2 tỷ)", "base"),
        ("ffcw", "Free-float cap-weighted (ADTV >= 0.2 tỷ)", "base"),
        ("cap15", "FF cap-weighted, trần 15%/mã", "base"),
        ("cap30", "FF cap-weighted, trần 30%/mã", "base"),
        ("ffcw_liq05", "FF-CW, loại mã ADTV < 0.5 tỷ", "liq"),
        ("ffcw_liq1", "FF-CW, loại mã ADTV < 1 tỷ", "liq"),
        ("ew_liq05", "EW, loại mã ADTV < 0.5 tỷ", "liq"),
        ("ew_liq1", "EW, loại mã ADTV < 1 tỷ", "liq"),
        ("ffcw_scaled1", "FF-CW, giảm trọng số theo min(1, ADTV/1 tỷ)", "liq"),
        ("ffcw_xtop1", "FF-CW bỏ mã trọng số lớn nhất (độ nhạy)", "sens"),
        ("ew_xabn", "EW, bỏ mã-tuần bất thường (|tuần|>40% hoặc 0 phiên giao dịch)", "sens"),
        ("ffcw_xabn", "FF-CW, bỏ mã-tuần bất thường", "sens"),
    ]

    def robustness(self):
        p, W, Lc = self.p, self.W, self.Lc
        mn = p["min_stocks_index"]
        thr = p["adtv_thresholds_bn"]
        vk = [v[0] for v in self.VARIANTS]
        R = {v: {k: [None] * W for k in self.keys} for v in vk}
        HHI = {v: {k: [None] * W for k in self.keys} for v in vk}
        TOP1 = {v: {k: [None] * W for k in self.keys} for v in vk}
        TOP3 = {v: {k: [None] * W for k in self.keys} for v in vk}
        NEL = {str(x): {k: [None] * W for k in self.keys} for x in thr}
        LOWW = {k: [None] * W for k in self.keys}
        TOPSTK = {k: [None] * W for k in self.keys}
        abn_rows = {k: {"abnormal_return": 0, "zero_sessions": 0, "stock_weeks": 0} for k in self.keys}
        abn_list = []
        cap_fallback = {c: 0 for c in p["cap_levels"]}
        ab_thr = p["abnormal_week_return"]
        for k in self.keys:
            for t in range(1, Lc + 1):
                for x in thr:
                    NEL[str(x)][k][t] = sum(1 for s in self.members[k] if self.elig(s, t, x))
                rows = []
                for s in self.members[k]:
                    if not self.elig(s, t - 1, thr[0]):
                        continue
                    r = self.ret[s][t]
                    mc = self.mcap[s][t - 1]
                    if not isnum(r) or s not in self.ff or not isnum(mc) or mc <= 0:
                        continue
                    sess = self.sess[s][t]
                    zero = isnum(sess) and sess == 0 and isnum(self.days[s][t]) and self.days[s][t] > 0
                    ab = abs(r) > ab_thr
                    rows.append({"s": s, "r": r, "w": mc * self.ff[s], "adtv": self.adtv[s][t - 1],
                                 "abn": ab or zero})
                    abn_rows[k]["stock_weeks"] += 1
                    if ab:
                        abn_rows[k]["abnormal_return"] += 1
                        abn_list.append((k, s, self.ids[t], round(r, 4)))
                    if zero:
                        abn_rows[k]["zero_sessions"] += 1
                if len(rows) < mn:
                    continue
                self._variants_week(rows, k, t, R, HHI, TOP1, TOP3, LOWW, TOPSTK, cap_fallback)
        self.rb = {"R": R, "HHI": HHI, "TOP1": TOP1, "TOP3": TOP3, "NEL": NEL, "LOWW": LOWW, "TOPSTK": TOPSTK,
                   "abn_rows": abn_rows, "abn_list": abn_list, "cap_fallback": cap_fallback}
        self._robust_summary()

    def _variants_week(self, rows, k, t, R, HHI, TOP1, TOP3, LOWW, TOPSTK, cap_fallback):
        mn = self.p["min_stocks_index"]

        def wret(sub, wts):
            tot = sum(wts)
            if tot <= 0 or len(sub) < mn:
                return None, None
            nw = [x / tot for x in wts]
            return sum(a["r"] * b for a, b in zip(sub, nw)), nw

        def put(v, ret, nw):
            if ret is None:
                return
            R[v][k][t] = ret
            sw = sorted(nw, reverse=True)
            HHI[v][k][t] = sum(x * x for x in nw) * 10000
            TOP1[v][k][t] = sw[0]
            TOP3[v][k][t] = sum(sw[:3])

        base = rows
        eq = [1.0] * len(base)
        put("ew", *wret(base, eq))
        ret, nw = wret(base, [a["w"] for a in base])
        put("ffcw", ret, nw)
        if nw is not None:
            LOWW[k][t] = sum(b for a, b in zip(base, nw) if a["adtv"] < 0.5e9)
            i = max(range(len(nw)), key=lambda j: nw[j])
            TOPSTK[k][t] = base[i]["s"]
            sub = base[:i] + base[i + 1:]
            ret2, nw2 = wret(sub, [a["w"] for a in sub])
            put("ffcw_xtop1", ret2, nw2)
            for name, cap in (("cap15", 0.15), ("cap30", 0.30)):
                cw = self.cap_weights(nw, cap)
                if cw is None:
                    cap_fallback[cap] += 1
                    cw = [1.0 / len(nw)] * len(nw)
                put(name, sum(a["r"] * b for a, b in zip(base, cw)), cw)
            wscal = [a["w"] * min(1.0, a["adtv"] / 1e9) for a in base]
            put("ffcw_scaled1", *wret(base, wscal))
        for name_f, name_e, th in (("ffcw_liq05", "ew_liq05", 0.5e9), ("ffcw_liq1", "ew_liq1", 1e9)):
            sub = [a for a in base if a["adtv"] >= th]
            put(name_f, *wret(sub, [a["w"] for a in sub]))
            put(name_e, *wret(sub, [1.0] * len(sub)))
        sub = [a for a in base if not a["abn"]]
        put("ew_xabn", *wret(sub, [1.0] * len(sub)))
        put("ffcw_xabn", *wret(sub, [a["w"] for a in sub]))

    def _cum(self, r, t, n):
        if t - n + 1 < 1:
            return None
        w = r[t - n + 1:t + 1]
        if not all(isnum(x) for x in w):
            return None
        pr = 1.0
        for x in w:
            pr *= 1 + x
        return pr - 1

    def _robust_summary(self):
        p, W, Lc = self.p, self.W, self.Lc
        R = self.rb["R"]
        vk = [v[0] for v in self.VARIANTS]
        nr = p["rank_window_weeks"]
        mins = p["min_sectors_rank"]
        # 13W cumulative return, theo biến thể
        cum = {v: {k: [self._cum(R[v][k], t, nr) for t in range(W)] for k in self.keys} for v in vk}
        pr = {v: {k: [None] * W for k in self.keys} for v in vk}
        for v in vk:
            for t in range(W):
                col = {k: cum[v][k][t] for k in self.keys}
                n = sum(1 for x in col.values() if isnum(x))
                if n >= mins:
                    pc = D.xs_pct_rank(col)
                    for k in self.keys:
                        pr[v][k][t] = pc[k]
        self.rb["rank_pct"] = pr
        # ổn định xếp hạng: độ lệch chuẩn đổi phân vị hạng tuần-sang-tuần (thang 0..100)
        stab = {}
        for v in vk:
            ch = []
            for k in self.keys:
                for t in range(1, W):
                    a, b = pr[v][k][t], pr[v][k][t - 1]
                    if isnum(a) and isnum(b):
                        ch.append(100.0 * (a - b))
            stab[v] = {"rank_change_std": r4(stdev0(ch), 3), "rank_change_mean_abs": r4(mean([abs(x) for x in ch]), 3),
                       "n_obs": len(ch)}
        self.rb["stability"] = stab
        # Spearman xếp hạng ngành theo từng tuần giữa các cấu hình
        sens = {"mean": {}, "p10": {}, "min": {}, "n_weeks": {}}
        for a in vk:
            for b in vk:
                if a >= b:
                    continue
                xs = []
                for t in range(W):
                    ca = [cum[a][k][t] for k in self.keys]
                    cb = [cum[b][k][t] for k in self.keys]
                    ok = [(x, y) for x, y in zip(ca, cb) if isnum(x) and isnum(y)]
                    if len(ok) >= mins:
                        s = spearman([o[0] for o in ok], [o[1] for o in ok])
                        if isnum(s):
                            xs.append(s)
                key = a + "|" + b
                sens["mean"][key] = r4(mean(xs), 3)
                sens["p10"][key] = r4(quantile(xs, 0.10), 3)
                sens["min"][key] = r4(min(xs), 3) if xs else None
                sens["n_weeks"][key] = len(xs)
        self.rb["rank_sensitivity"] = sens
        # tóm tắt từng (ngành, biến thể)
        per = {}
        for k in self.keys:
            per[k] = {}
            for v in vk:
                rv = R[v][k]
                n = sum(1 for t in range(1, Lc + 1) if isnum(rv[t]))
                ent = {"valid_weeks": n}
                for ref in ("ew", "ffcw"):
                    pairs = [(rv[t], R[ref][k][t]) for t in range(1, Lc + 1) if isnum(rv[t]) and isnum(R[ref][k][t])]
                    if len(pairs) >= 26:
                        a = [x[0] for x in pairs]
                        b = [x[1] for x in pairs]
                        diff = [x - y for x, y in pairs]
                        ent["corr_" + ref] = r4(pearson(a, b), 4)
                        ent["td_ann_" + ref] = r4(52 * sum(diff) / len(diff), 4)
                        ent["te_ann_" + ref] = r4(math.sqrt(52) * stdev0(diff), 4)
                ent["vol_ann"] = r4(math.sqrt(52) * stdev0([x for x in rv[1:Lc + 1]]), 4) if n >= 26 else None
                ent["mean_hhi"] = r4(mean(self.rb["HHI"][v][k][1:Lc + 1]), 1)
                ent["mean_top1"] = r4(mean(self.rb["TOP1"][v][k][1:Lc + 1]), 4)
                ent["mean_top3"] = r4(mean(self.rb["TOP3"][v][k][1:Lc + 1]), 4)
                per[k][v] = ent
            lw = self.rb["LOWW"][k][1:Lc + 1]
            per[k]["_lowliq_weight_ffcw_mean"] = r4(mean(lw), 4)
            per[k]["_lowliq_weight_ffcw_p90"] = r4(quantile(lw, 0.9), 4)
            t1 = self.rb["TOP1"]["ffcw"][k][1:Lc + 1]
            ok = [x for x in t1 if isnum(x)]
            per[k]["_ffcw_top1_gt_15pct_share_weeks"] = r4(sum(1 for x in ok if x > 0.15) / len(ok), 3) if ok else None
            per[k]["_ffcw_top1_gt_30pct_share_weeks"] = r4(sum(1 for x in ok if x > 0.30) / len(ok), 3) if ok else None
            per[k]["n_primary"] = len(self.primary[k])
        self.rb["per_sector"] = per
        # scorecard (trung bình theo ngành)
        sc = {}
        tot_sw = len(self.keys) * Lc
        for v in vk:
            def avg(f):
                return r4(mean([per[k][v].get(f) for k in self.keys]), 4)
            valid = sum(per[k][v]["valid_weeks"] for k in self.keys)
            sc[v] = {"coverage_sector_weeks": r4(valid / tot_sw, 4), "corr_ew_mean": avg("corr_ew"),
                     "corr_ffcw_mean": avg("corr_ffcw"), "te_ann_ffcw_mean": avg("te_ann_ffcw"),
                     "te_ann_ew_mean": avg("te_ann_ew"), "td_ann_ffcw_mean": avg("td_ann_ffcw"),
                     "mean_hhi": avg("mean_hhi"), "mean_top1": avg("mean_top1"), "mean_top3": avg("mean_top3"),
                     "rank_change_std": stab[v]["rank_change_std"]}
        self.rb["scorecard"] = sc

    # ================================================================ xuất
    def run(self):
        self.prepare_stocks()
        self.money_flow()
        self.breadth()
        self.robustness()
        return self.export()

    def export(self):
        p = self.p
        keys = self.keys
        Lc = self.Lc

        def pack(d, nd=4):
            return {k: rl(d[k], nd) for k in keys}

        mf = self.mf
        d = p["tsz_default"]
        mfo = {
            "default_window_weeks": d,
            "basis": ("share = GTGD khớp lệnh tuần của các mã có primary_sector = ngành / tổng GTGD khớp lệnh của rổ "
                      "%d mã theo dõi; mỗi mã chỉ tính 1 ngành nên tổng 28 ngành = 100%%/tuần. Đây là thị phần thanh "
                      "khoản trong rổ, KHÔNG phải dòng tiền mua ròng." % len(self.stocks)),
            "value_bn_vnd": {k: rl([None if x is None else x / 1e9 for x in mf["_val_sec"][k]], 3) for k in keys},
            "market_total_bn_vnd": rl([None if x is None else x / 1e9 for x in mf["_total"]], 3),
            "n_stocks_with_value": mf["_nval"],
            "raw": {"share_pct": pack(mf["share_pct"], 4), "turnover_week_pct_ff_mcap":
                    {k: rl([None if x is None else 100 * x for x in mf["turnover_week"][k]], 4) for k in keys}},
            "smoothed": {"share_ema4": pack(mf["share_ema4"]), "share_ema6": pack(mf["share_ema6"])},
            "standardized": {
                "ts_z": {name: pack(v, 3) for name, v in mf["tsz"].items()},
                "value_robust_z_%d" % d: pack(mf["value_robust_z_%d" % d], 3),
                "share_tsz%d_ema6" % d: pack(mf["share_tsz%d_ema6" % d], 3),
                "turnover_tsz%d_ema6" % d: pack(mf["turnover_tsz%d_ema6" % d], 3),
                "value_tsz%d_ema6" % d: pack(mf["value_tsz%d_ema6" % d], 3)},
            "relative_liquidity_strength_pct": pack(mf["relative_liquidity_strength_pct"], 2),
            "mf_momentum_4w_pp": pack(mf["mf_momentum_4w_pp"], 3),
            "ranking": {"rank_share_ema6": mf["rank_share_ema6"], "rank_tsz%d_ema6" % d: mf["rank_tsz%d_ema6" % d]},
            "component_correlation": self.corr,
            "foreign": {"note": ("Khối ngoại tách riêng: fnet = giá trị mua ròng của NĐTNN (Widata) cộng theo mã primary "
                                 "có GTGD; null nếu có mã thiếu fnet. Không cộng vào GTGD/share."),
                        **{n: pack(v, 3 if n != "coverage_fnet" else 3) for n, v in self.fgn.items()}},
        }
        br = self.br
        bro = {
            "scale": "% gốc (0-100), không chuẩn hóa Z",
            "universe": ("mã thuộc rổ ngành (gồm mã thuộc nhiều ngành, như build_sector_intel) và đủ điều kiện tại tuần t: "
                         "lịch sử >= 26 tuần, median ADTV 13W >= 0.2 tỷ, tỷ lệ phiên >= 80%"),
            "min_denominator": p["min_stocks_breadth"],
            "ma_note": ("MA10W ≈ MA50 phiên, MA40W ≈ MA200 phiên (tuần = 5 phiên); trung bình đóng cửa điều chỉnh "
                        "của n tuần gần nhất gồm tuần t, cần đủ n tuần"),
            "rs_note": ("RS cổ phiếu = composite 0.2·Z4W + 0.5·Z13W + 0.3·Z26W của relative return so VN-Index "
                        "(Z cắt ngang trên mọi mã đủ điều kiện), EMA6; % RS dương = RS đã smooth > 0 (trên trung bình "
                        "cả rổ); % momentum cải thiện = RS smooth(t) - RS smooth(t-4) > 0"),
            "n_eligible": br["n_eligible"],
            "pct": {n: pack(v, 2) for n, v in br["pct"].items()},
            "denominator": br["denominator"],
            "ema4": {n: pack(v, 2) for n, v in br["ema4"].items()},
        }
        rb = self.rb
        vk = [v[0] for v in self.VARIANTS]
        nsw = len(keys) * Lc
        abn_total = sum(a["abnormal_return"] for a in rb["abn_rows"].values())
        zero_total = sum(a["zero_sessions"] for a in rb["abn_rows"].values())
        swtot = sum(a["stock_weeks"] for a in rb["abn_rows"].values())
        lr = {
            "variants": [{"key": v[0], "label": v[1], "group": v[2]} for v in self.VARIANTS],
            "params": {"cap_levels": p["cap_levels"], "adtv_thresholds_bn_vnd": p["adtv_thresholds_bn"],
                       "abnormal_week_return": p["abnormal_week_return"], "rank_window_weeks": p["rank_window_weeks"],
                       "min_stocks_index": p["min_stocks_index"]},
            "limitations": [
                "Survivorship: rổ là danh sách mã niêm yết hiện tại (300 mã), mã hủy niêm yết/đình chỉ vĩnh viễn không có; "
                "mọi biến thể cùng chịu thiên lệch này nên so sánh giữa các biến thể vẫn hợp lệ nhưng mức tuyệt đối chưa chuẩn.",
                "Free-float hiện tại (Vietcap IQ, snapshot %s) áp cho toàn lịch sử, không point-in-time; trọng số FF-CW/capped "
                "trước đây có thể lệch." % self.ff_asof,
                "Giá/GTGD/vốn hóa từ Widata; vốn hóa tuần t-1 x free-float là trọng số (xác định trước kỳ, không look-ahead).",
                "Mã không có vốn hóa hoặc free-float bị loại khỏi các biến thể trọng số vốn hóa (không điền ngầm).",
                "Ngưỡng ADTV 0.5/1 tỷ thu hẹp mạnh số mã ở các ngành nhỏ: chỉ số là null khi còn < 3 mã.",
            ],
            "eligible_counts_by_week": {t: {k: rl(v[k], 0) for k in keys} for t, v in rb["NEL"].items()},
            "concentration": {v: {"hhi": pack(rb["HHI"][v], 1), "top1_weight": pack(rb["TOP1"][v], 4),
                                  "top3_weight": pack(rb["TOP3"][v], 4)} for v in ("ffcw", "cap15", "ffcw_liq05")},
            "lowliq_weight_ffcw": pack(rb["LOWW"], 4),
            "top_weight_stock_ffcw": rb["TOPSTK"],
            "abnormal": {
                "rule": ("mã-tuần bất thường: |lợi suất tuần| > 40% hoặc 0 phiên giao dịch trong tuần có ngày giao dịch "
                         "(đình chỉ). Cơ sở (mọi biến thể trừ *_xabn) GIỮ các quan sát này vì là dữ liệu thật; "
                         "*_xabn loại để đo độ nhạy."),
                "stock_weeks_total": swtot, "abnormal_return_count": abn_total, "zero_sessions_count": zero_total,
                "share_of_stock_weeks": r4((abn_total + zero_total) / swtot, 5) if swtot else None,
                "by_sector": rb["abn_rows"],
                "abnormal_return_events": [{"sector": a, "ticker": b, "week": c, "return": d_} for a, b, c, d_ in rb["abn_list"]],
            },
            "cap_infeasible_weeks": {str(c): n for c, n in rb["cap_fallback"].items()},
            "per_sector": rb["per_sector"],
            "rank_stability": rb["stability"],
            "rank_sensitivity_spearman": rb["rank_sensitivity"],
            "scorecard": rb["scorecard"],
        }
        out = {
            "schema": 1, "generated": None, "methodology_version": VERSION,
            "source": {"prices_value_mcap_foreign": "Widata", "free_float": "Vietcap IQ (snapshot %s, không point-in-time)" % self.ff_asof},
            "params": p, "weeks": self.ids, "last_complete_week": self.ids[Lc] if Lc >= 0 else None,
            "sectors": [{"key": k, "label": self.label[k], "n_primary": len(self.primary[k])} for k in keys],
            "money_flow": mfo, "breadth": bro, "liquidity_robustness": lr,
        }
        return out


# ------------------------------------------------------------------ I/O
def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def atomic_write(path, text):
    d = os.path.dirname(path)
    fd, tmp = tempfile.mkstemp(dir=d, suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as f:
            f.write(text)
        os.replace(tmp, path)
    except Exception:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise


def build(data_dir=DATA, params=None):
    wk = load_json(os.path.join(data_dir, "weekly-stocks.json"))
    ffp = os.path.join(data_dir, "free-float.json")
    ff = load_json(ffp).get("tickers", {}) if os.path.exists(ffp) else {}
    si = load_json(os.path.join(data_dir, "sector-intel.json"))
    ids = si.get("weeks")
    if ids and isinstance(ids[0], dict):
        ids = [w["id"] for w in ids]
    fb = FlowBreadth(wk, ff, ids, params)
    out = fb.run()
    import datetime
    out["generated"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--data-dir", default=DATA)
    a = ap.parse_args()
    out = build(a.data_dir)
    txt = json.dumps(out, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    atomic_write(os.path.join(a.data_dir, "flowbreadth.json"), txt)
    atomic_write(os.path.join(a.data_dir, "flowbreadth.js"), "window.SECTOR_INTEL_FB=" + txt + ";\n")
    print("flowbreadth.json: %.2f MB" % (len(txt.encode("utf-8")) / 1e6))


if __name__ == "__main__":
    main()
