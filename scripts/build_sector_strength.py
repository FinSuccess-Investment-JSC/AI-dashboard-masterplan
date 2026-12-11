# -*- coding: utf-8 -*-
"""Sector Strength Percentile: factors (RS rủi ro điều chỉnh, breadth, trading) + composite + percentile
+ rotation + độ ổn định mô hình + reliability.  Đầu ra: data/sector-intel/strength.json (+ .js SI_STRENGTH).

Nguyên tắc: dữ liệu thật; thiếu = None (không 0, không nội suy); mọi giá trị tại tuần t chỉ dùng dữ liệu <= t;
tuần chưa hoàn thành (complete=false) không vào lịch sử chính thức (null).  Tái dùng scripts/si_derived.py
(ema, rank, hysteresis, median/MAD) và build_sector_index_variants (cổng thanh khoản từng mã).
Chạy:  python -X utf8 -I scripts/build_sector_strength.py
"""
import json
import math
import os
import statistics
import sys
import time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import si_derived as D  # noqa: E402
import build_sector_index_variants as IV  # noqa: E402

DATA = os.path.join(ROOT, "data", "sector-intel")
SRC_WEEKLY = os.path.join(DATA, "weekly-stocks.json")
SRC_FF = os.path.join(DATA, "free-float.json")
SRC_IDX = os.path.join(DATA, "index-variants.json")
OUT = os.path.join(DATA, "strength.json")
OUT_JS = os.path.join(DATA, "strength.js")

METHODOLOGY_VERSION = "strength-1.0.0"

CFG = {
    "groups": ["rs", "breadth", "trading"],
    "models": {
        "A": {"rs": 1.0, "breadth": 0.0, "trading": 0.0},
        "B": {"rs": 0.7, "breadth": 0.3, "trading": 0.0},
        "C": {"rs": 0.6, "breadth": 0.25, "trading": 0.15},
    },
    "official_model": "A",
    "official_model_status": "provisional",   # A = 100% RS (khong Trading) theo khuyen nghi validation backtest; chua dat y nghia thong ke (Holm)
    "rs_horizons": {4: 0.2, 13: 0.4, 26: 0.4},
    "breadth_w": {"out4_pct": 0.3, "out13_pct": 0.3, "ma10_pct": 0.2, "ma26_pct": 0.2},
    "trading_components": ["val_share_chg4", "val_share_chg13", "ln_rel_volume26", "outperf_val_share"],
    "trading_gate_horizon": 13,
    "smoothing_default": 3,                    # EMA3 (provisional)
    "smoothing_status": "provisional",
    "smoothing_grid": [0, 2, 3, 4, 6],
    "primary_index": "cap25",
    "liq_thr_bn": 0.2,
    "min_sectors": 8,                          # số ngành tối thiểu để chuẩn hóa/xếp hạng
    "z_clip": 3.0,
    "mad_eps": 1e-12,
    "vol_eps": 1e-9,
    "beta_window": 52,
    "beta_min_obs": 26,
    "msci_skip": 4,
    "hist_windows": [156, 260],
    "hist_min_obs": 52,
    "min_breadth_n": 3,
    "deadband": 5.0,
    "confirm_weeks": 2,
    "top_q": 80.0,
    "rank_precision": 2,
    "reliability": {
        "iqr_stable": 15.0, "iqr_sensitive": 30.0,
        "min_n_insufficient": 3, "min_n_low": 5, "min_n_medium": 8,
        "eff_n_low": 3.0, "eff_n_medium": 5.0,
        "top1_high": 0.40,
        "mcap_cov_min": 0.70, "value_cov_min": 0.50,
        "min_variants": 6,
    },
}


# ---------------------------------------------------------------- tiện ích
def isnum(x):
    return D._ok(x)


def rnd(x, nd=4):
    return None if x is None else round(x, nd)


def blank(keys, n):
    return {k: [None] * n for k in keys}


def window_all(a, lo, hi):
    """a[lo..hi] (bao gồm hi) nếu mọi phần tử hợp lệ; ngược lại None."""
    if lo < 0:
        return None
    w = a[lo:hi + 1]
    if len(w) != hi - lo + 1 or any(not isnum(x) for x in w):
        return None
    return w


def sample_std(w):
    n = len(w)
    if n < 2:
        return None
    m = sum(w) / n
    return math.sqrt(sum((x - m) ** 2 for x in w) / (n - 1))


def pop_std(w):
    n = len(w)
    if n < 1:
        return None
    m = sum(w) / n
    return math.sqrt(sum((x - m) ** 2 for x in w) / n)


def ln1p(r):
    return math.log(1.0 + r) if isnum(r) and r > -1.0 else None


# ---------------------------------------------------------------- percentile / z
def percentile(values, min_n=2):
    """values: dict key->giá trị|None. 100*(N-rank)/(N-1), rank 1 = mạnh nhất, ties = hạng trung bình.
    N (số giá trị hợp lệ) < min_n hoặc < 2 -> toàn None. Giữ full precision."""
    n = sum(1 for v in values.values() if isnum(v))
    if n < max(2, min_n):
        return {k: None for k in values}
    p = D.xs_pct_rank(values)
    return {k: (None if v is None else 100.0 * v) for k, v in p.items()}


def robust_z(values, min_sectors=8, clip=3.0, mad_eps=1e-12):
    """Robust Z = (x - median)/(1.4826*MAD), clip [-clip, clip]. MAD ~ 0 -> fallback rank-normalization
    (z = Phi^-1((rank_avg - 0.5)/N), hạng tăng dần), method='rank'. N < min_sectors -> (None..., None).
    Trả (dict z, method) với method in {'robust','rank',None}."""
    ok = {k: v for k, v in values.items() if isnum(v)}
    out = {k: None for k in values}
    if len(ok) < max(2, min_sectors):
        return out, None
    w = list(ok.values())
    med = D._median(w)
    mad = D._mad(w, med)
    if mad > mad_eps:
        for k, v in ok.items():
            out[k] = max(-clip, min(clip, D.ROBUST_K * (v - med) / mad))
        return out, "robust"
    n = len(ok)
    nd = statistics.NormalDist()
    # hạng tăng dần trung bình: 1 = nhỏ nhất
    desc = D.xs_rank(ok, "avg")
    for k in ok:
        asc = n + 1 - desc[k]
        out[k] = max(-clip, min(clip, nd.inv_cdf((asc - 0.5) / n)))
    return out, "rank"


def standardize(matrix, keys, n_weeks, cfg, mask=None):
    """matrix: {key:[...]}; chuẩn hóa chéo từng tuần. Trả (z matrix, methods list theo tuần)."""
    z = blank(keys, n_weeks)
    methods = [None] * n_weeks
    for t in range(n_weeks):
        if mask is not None and not mask[t]:
            continue
        vals = {k: matrix[k][t] for k in keys}
        if not any(isnum(v) for v in vals.values()):
            continue
        zz, m = robust_z(vals, cfg["min_sectors"], cfg["z_clip"], cfg["mad_eps"])
        methods[t] = m
        for k in keys:
            z[k][t] = zz[k]
    return z, methods


def combine(z_by_group, weights, keys, n_weeks):
    """Composite = sum w*z; chỉ các nhóm có w>0 phải có mặt, thiếu -> None (không phân bổ lại)."""
    gs = [g for g, w in weights.items() if w > 0]
    out = blank(keys, n_weeks)
    for k in keys:
        for t in range(n_weeks):
            vs = [z_by_group[g][k][t] for g in gs]
            if any(not isnum(v) for v in vs):
                continue
            out[k][t] = sum(weights[g] * v for g, v in zip(gs, vs))
    return out


# ---------------------------------------------------------------- RS layer (mục 3.1)
def rs_layer(sec_ret, bench_ret, cfg, horizons=(4, 13, 26), want_beta=True):
    """sec_ret/bench_ret: list return tuần (thập phân) hoặc None. Chỉ dùng dữ liệu <= t.
    ra_rs_k = Sum excess log return k tuần / (active vol tuần * sqrt(k)) trên cùng cửa sổ (vol mẫu, ddof=1)."""
    n = len(sec_ret)
    s = [ln1p(x) for x in sec_ret]
    b = [ln1p(x) for x in bench_ret]
    e = [s[t] - b[t] if isnum(s[t]) and isnum(b[t]) else None for t in range(n)]
    out = {}
    for k in horizons:
        ex = [None] * n
        vol = [None] * n
        ra = [None] * n
        ret = [None] * n
        exs = [None] * n
        for t in range(n):
            w = window_all(e, t - k + 1, t)
            if w is None:
                continue
            cum = sum(w)
            ex[t] = cum
            sd = sample_std(w)
            vol[t] = sd
            if sd is not None and sd > cfg["vol_eps"]:
                ra[t] = cum / (sd * math.sqrt(k))
            sw = window_all(sec_ret, t - k + 1, t)
            bw = window_all(bench_ret, t - k + 1, t)
            if sw is not None and bw is not None:
                ps, pb = 1.0, 1.0
                for x in sw:
                    ps *= 1.0 + x
                for x in bw:
                    pb *= 1.0 + x
                ret[t] = ps - 1.0
                exs[t] = (ps - 1.0) - (pb - 1.0)
        out["ex_log_%dw" % k] = ex
        out["active_vol_%dw" % k] = vol
        out["ra_rs_%dw" % k] = ra
        out["ret_%dw" % k] = ret
        out["ex_%dw" % k] = exs
    # MSCI-like: 26W loại 4W gần nhất  (cửa sổ t-29..t-4)
    skip, L = cfg["msci_skip"], 26
    msci = [None] * n
    for t in range(n):
        w = window_all(e, t - skip - L + 1, t - skip)
        if w is None:
            continue
        sd = sample_std(w)
        if sd is not None and sd > cfg["vol_eps"]:
            msci[t] = sum(w) / (sd * math.sqrt(L))
    out["ra_rs_msci"] = msci
    # beta trailing 52W (chỉ dữ liệu <= t) và momentum điều chỉnh beta 13W
    beta = [None] * n
    bam = [None] * n
    rsb = [None] * n
    if want_beta:
        for t in range(n):
            lo = max(0, t - cfg["beta_window"] + 1)
            pr = [(s[j], b[j]) for j in range(lo, t + 1) if isnum(s[j]) and isnum(b[j])]
            if len(pr) < cfg["beta_min_obs"]:
                continue
            mb = sum(p[1] for p in pr) / len(pr)
            ms = sum(p[0] for p in pr) / len(pr)
            var = sum((p[1] - mb) ** 2 for p in pr) / len(pr)
            if var < 1e-12:
                continue
            bt = sum((p[0] - ms) * (p[1] - mb) for p in pr) / len(pr) / var
            beta[t] = bt
            sw = window_all(s, t - 12, t)
            bw = window_all(b, t - 12, t)
            if sw is None or bw is None:
                continue
            res = [x - bt * y for x, y in zip(sw, bw)]
            bam[t] = sum(res)
            sd = sample_std(res)
            if sd is not None and sd > cfg["vol_eps"]:
                rsb[t] = bam[t] / (sd * math.sqrt(13))
    out["beta_52w"] = beta
    out["beta_adj_mom"] = bam
    out["ra_rs_beta13"] = rsb
    return out


def rs_ratio_chain(sec_ret, bench_ret):
    """Mức RS (base 100) = exp(cộng dồn excess log return). Tuần thiếu return làm đứt chuỗi: không điền 0;
    chuỗi được rebase 100 ở đoạn kế tiếp, seg = số đoạn (UI ngắt đường theo seg)."""
    n = len(sec_ret)
    lvl, seg = [None] * n, [None] * n
    cum, sid, started = 0.0, 0, False
    broken = False
    for t in range(n):
        s, b = ln1p(sec_ret[t]), ln1p(bench_ret[t])
        if not (isnum(s) and isnum(b)):
            if started:
                broken = True
            continue
        if broken:
            sid += 1
            cum = 0.0
            broken = False
        if not started:
            started = True
        cum += s - b
        lvl[t] = 100.0 * math.exp(cum)
        seg[t] = sid
    return lvl, seg


# ---------------------------------------------------------------- stock layer (breadth + trading)
def prep_stocks(weekly, ffp, cfg_iv=IV.CFG):
    """Cổng thanh khoản từng mã (<= t-1) một lần: gates[tk][t] = (okp, med_adtv, ok_other)."""
    weeks = weekly["weeks"]
    NW = len(weeks)
    S = {}
    for tk, st in weekly["stocks"].items():
        g = [(False, None, False)] * NW
        for t in range(1, NW):
            if weeks[t].get("complete", True):
                g[t] = IV._stock_gate(st, t, cfg_iv)
        clean = lambda a: [x if isnum(x) else None for x in a]
        S[tk] = {"sector": st.get("primary_sector"), "adc": clean(st["adc"]), "val": clean(st["val"]),
                 "mcap": clean(st["mcap"]), "ffp": ffp.get(tk), "gate": g}
    return S


def eligible_sets(P, members, NW, thr_bn, bn=1e9):
    """el[sector][t] = [tk,...] đủ ĐK (cùng định nghĩa index-variants) tại ngưỡng ADTV thr_bn."""
    el = {k: [[] for _ in range(NW)] for k in members}
    for k, tks in members.items():
        for t in range(1, NW):
            lst = []
            for tk in tks:
                okp, med, oko = P[tk]["gate"][t]
                if okp and oko and med is not None and med >= thr_bn * bn - 1e-12:
                    lst.append(tk)
            el[k][t] = lst
    return el


def stock_layer(P, el, members, vn_c, sec_ret, complete, cfg):
    """Breadth + Trading cho tập đủ ĐK `el`. Mọi tính toán tại t chỉ dùng dữ liệu <= t."""
    keys = list(members)
    NW = len(complete)
    mn = cfg["min_breadth_n"]
    F = {n: blank(keys, NW) for n in [
        "out4_pct", "out13_pct", "ma10_pct", "ma26_pct", "median_ret", "dispersion",
        "new_high26_pct", "new_low26_pct", "top3_contrib", "n_stock_elig",
        "val_share", "val_share_chg4", "val_share_chg13", "rel_volume26", "turnover_ff",
        "up_week_val_share", "outperf_val_share"]}
    V = blank(keys, NW)      # GTGD tuần ngành (tập đủ ĐK)
    TO = blank(keys, NW)     # turnover tuần theo free-float (%)

    def bret(t, k):
        a, b = (vn_c[t] if t < len(vn_c) else None), (vn_c[t - k] if t - k >= 0 else None)
        return a / b - 1.0 if isnum(a) and isnum(b) and b > 0 else None

    for t in range(1, NW):
        if not complete[t]:
            continue
        b4, b13 = bret(t, 4), bret(t, 13)
        for k in keys:
            E = el[k][t]
            F["n_stock_elig"][k][t] = len(E)
            if not E:
                continue
            r4, r13 = [], []
            o4 = o13 = n4 = n13 = 0
            m10 = n10 = m26 = n26 = hi = lo = nh = 0
            vsum, vn_ok = 0.0, 0
            tnum = tden = 0.0
            ov = tv = 0.0
            wts = []
            for tk in E:
                st = P[tk]
                adc, val, mc = st["adc"], st["val"], st["mcap"]
                if isnum(val[t]):
                    vsum += val[t]
                    vn_ok += 1
                    if isnum(mc[t - 1]) and mc[t - 1] > 0 and isnum(st["ffp"]) and st["ffp"] > 0:
                        tnum += val[t]
                        tden += mc[t - 1] * st["ffp"]
                a0 = adc[t]
                if not isnum(a0):
                    continue
                c4 = a0 / adc[t - 4] - 1.0 if t >= 4 and isnum(adc[t - 4]) and adc[t - 4] > 0 else None
                c13 = a0 / adc[t - 13] - 1.0 if t >= 13 and isnum(adc[t - 13]) and adc[t - 13] > 0 else None
                if c4 is not None:
                    r4.append(c4)
                    if b4 is not None:
                        n4 += 1
                        o4 += c4 > b4
                        v4 = window_all(val, t - 3, t)
                        if v4 is not None:
                            tv += sum(v4)
                            if c4 > b4:
                                ov += sum(v4)
                    if (t >= 4 and isnum(mc[t - 4]) and mc[t - 4] > 0 and isnum(st["ffp"]) and st["ffp"] > 0):
                        wts.append((mc[t - 4] * st["ffp"], c4))
                if c13 is not None and b13 is not None:
                    n13 += 1
                    o13 += c13 > b13
                w10 = window_all(adc, t - 9, t)
                if w10 is not None:
                    n10 += 1
                    m10 += a0 > sum(w10) / 10.0
                w26 = window_all(adc, t - 25, t)
                if w26 is not None:
                    n26 += 1
                    m26 += a0 > sum(w26) / 26.0
                    nh += 1
                    hi += a0 >= max(w26)
                    lo += a0 <= min(w26)
            if n4 >= mn:
                F["out4_pct"][k][t] = 100.0 * o4 / n4
            if n13 >= mn:
                F["out13_pct"][k][t] = 100.0 * o13 / n13
            if n10 >= mn:
                F["ma10_pct"][k][t] = 100.0 * m10 / n10
            if n26 >= mn:
                F["ma26_pct"][k][t] = 100.0 * m26 / n26
            if nh >= mn:
                F["new_high26_pct"][k][t] = 100.0 * hi / nh
                F["new_low26_pct"][k][t] = 100.0 * lo / nh
            if len(r4) >= mn:
                F["median_ret"][k][t] = D._median(r4)
                F["dispersion"][k][t] = pop_std(r4)
            if len(wts) >= 3:
                tot = sum(w for w, _ in wts)
                top = sorted(wts, key=lambda x: -x[0])[:3]
                F["top3_contrib"][k][t] = sum(w / tot * r for w, r in top)
            if vn_ok:
                V[k][t] = vsum
            if tden > 0:
                TO[k][t] = 100.0 * tnum / tden
            if tv > 0:
                F["outperf_val_share"][k][t] = 100.0 * ov / tv
    # --- cửa sổ GTGD
    UV = [None] * NW
    for t in range(NW):
        vs = [V[k][t] for k in keys if isnum(V[k][t])]
        UV[t] = sum(vs) if vs else None
    share = blank(keys, NW)
    for t in range(3, NW):
        if not complete[t]:
            continue
        uw = window_all(UV, t - 3, t)
        if uw is None or sum(uw) <= 0:
            continue
        for k in keys:
            kw = window_all(V[k], t - 3, t)
            if kw is None:
                continue
            share[k][t] = 100.0 * sum(kw) / sum(uw)
            F["val_share"][k][t] = share[k][t]
    for k in keys:
        for t in range(NW):
            if not complete[t]:
                continue
            if t >= 4 and isnum(share[k][t]) and isnum(share[k][t - 4]):
                F["val_share_chg4"][k][t] = share[k][t] - share[k][t - 4]
            if t >= 13 and isnum(share[k][t]) and isnum(share[k][t - 13]):
                F["val_share_chg13"][k][t] = share[k][t] - share[k][t - 13]
            w4 = window_all(V[k], t - 3, t)
            base = window_all(V[k], t - 29, t - 4)
            if w4 is not None and base is not None:
                mb = D._median(base)
                if mb > 0:
                    F["rel_volume26"][k][t] = (sum(w4) / 4.0) / mb
            tw = window_all(TO[k], t - 3, t)
            if tw is not None:
                F["turnover_ff"][k][t] = sum(tw) / 4.0
            vw = window_all(V[k], t - 12, t)
            rw = window_all(sec_ret[k], t - 12, t)
            if vw is not None and rw is not None and sum(vw) > 0:
                F["up_week_val_share"][k][t] = 100.0 * sum(v for v, r in zip(vw, rw) if r > 0) / sum(vw)
    return F


# ---------------------------------------------------------------- score layer
def groups_z(rs_raw, ex_gate, SF, cfg, keys, NW, complete, rs_w=None):
    """Từ rs_raw (đã gộp horizon), ex_gate (excess log 13W làm khóa chiều), stock features -> z từng nhóm.
    Trả dict {raw:{...}, z:{rs,breadth,trading}, method:{...}, z_trading_ungated}."""
    z_rs, m_rs = standardize(rs_raw, keys, NW, cfg, complete)
    bw = cfg["breadth_w"]
    breadth_raw = blank(keys, NW)
    for k in keys:
        for t in range(NW):
            vs = [SF[f][k][t] for f in bw]
            if all(isnum(v) for v in vs):
                breadth_raw[k][t] = sum(bw[f] * v for f, v in zip(bw, vs))
    z_b, m_b = standardize(breadth_raw, keys, NW, cfg, complete)
    comps, tmeth = {}, []
    for c in cfg["trading_components"]:
        if c == "ln_rel_volume26":
            src = {k: [math.log(x) if isnum(x) and x > 0 else None for x in SF["rel_volume26"][k]] for k in keys}
        else:
            src = SF[c]
        comps[c], mm = standardize(src, keys, NW, cfg, complete)
        tmeth.append(mm)
    act_raw = blank(keys, NW)
    for k in keys:
        for t in range(NW):
            vs = [comps[c][k][t] for c in comps]
            if all(isnum(v) for v in vs):
                act_raw[k][t] = sum(vs) / len(vs)
    z_act, m_t = standardize(act_raw, keys, NW, cfg, complete)
    z_t = blank(keys, NW)
    gated = blank(keys, NW)
    for k in keys:
        for t in range(NW):
            za, ex = z_act[k][t], ex_gate[k][t]
            if not (isnum(za) and isnum(ex)):
                continue
            # khóa chiều: ngành có excess <= 0 chỉ nhận phần phủ nhận (z<=0), không nhận điểm vì thanh khoản đột biến
            gated[k][t] = 0 if ex > 0 else 1
            z_t[k][t] = za if ex > 0 else min(za, 0.0)
    return {"raw": {"rs": rs_raw, "breadth": breadth_raw, "trading": act_raw},
            "z": {"rs": z_rs, "breadth": z_b, "trading": z_t}, "z_trading_ungated": z_act,
            "method": {"rs": m_rs, "breadth": m_b, "trading": m_t}, "gated": gated}


def smooth_matrix(comp, n, keys):
    return {k: (list(comp[k]) if not n else D.ema(comp[k], n)) for k in keys}


def pct_matrix(mat, keys, NW, mask, min_n):
    out = blank(keys, NW)
    for t in range(NW):
        if not mask[t]:
            continue
        vals = {k: mat[k][t] for k in keys}
        p = percentile(vals, min_n)
        for k in keys:
            out[k][t] = p[k]
    return out


def hist_pct(series, W, min_obs):
    """Phân vị lịch sử của chính ngành trong cửa sổ trailing W tuần (gồm t): 100*(#<x + 0.5*#==x)/n."""
    n = len(series)
    out = [None] * n
    for t in range(n):
        x = series[t]
        if not isnum(x):
            continue
        w = [v for v in series[max(0, t - W + 1):t + 1] if isnum(v)]
        if len(w) < min_obs:
            continue
        lt = sum(1 for v in w if v < x)
        eq = sum(1 for v in w if v == x)
        out[t] = 100.0 * (lt + 0.5 * eq) / len(w)
    return out


def delta(a, k):
    return [a[t] - a[t - k] if t >= k and isnum(a[t]) and isnum(a[t - k]) else None for t in range(len(a))]


def rotation_raw(pct, d4, deadband):
    out = []
    for p, d in zip(pct, d4):
        if not (isnum(p) and isnum(d)):
            out.append(None)
        elif abs(d) < deadband:
            out.append("stable")
        elif p >= 50:
            out.append("leading" if d > 0 else "weakening")
        else:
            out.append("improving" if d > 0 else "lagging")
    return out


def quantile(sorted_vals, q):
    n = len(sorted_vals)
    if n == 0:
        return None
    pos = (n - 1) * q
    lo = int(math.floor(pos))
    hi = min(lo + 1, n - 1)
    return sorted_vals[lo] + (sorted_vals[hi] - sorted_vals[lo]) * (pos - lo)


def stability(primary, alts, keys, NW, cfg):
    """primary: {k:[pct]}, alts: {id:{k:[pct]}} -> median/min/max/IQR/top-quintile agreement của alternative."""
    S = {n: blank(keys, NW) for n in ["model_pct_median", "model_pct_min", "model_pct_max", "model_pct_iqr",
                                      "top_quintile_agree", "n_variants"]}
    tq = cfg["top_q"]
    for k in keys:
        for t in range(NW):
            p = primary[k][t]
            if not isnum(p):
                continue
            vs = [alts[a][k][t] for a in alts if isnum(alts[a][k][t])]
            S["n_variants"][k][t] = len(vs)
            if len(vs) < cfg["reliability"]["min_variants"]:
                continue
            sv = sorted(vs)
            S["model_pct_median"][k][t] = quantile(sv, 0.5)
            S["model_pct_min"][k][t] = sv[0]
            S["model_pct_max"][k][t] = sv[-1]
            S["model_pct_iqr"][k][t] = quantile(sv, 0.75) - quantile(sv, 0.25)
            S["top_quintile_agree"][k][t] = sum(1 for v in vs if (v >= tq) == (p >= tq)) / len(vs)
    return S


def reliability(SR, cfg, keys, NW):
    """Độ tin cậy tín hiệu (độc lập với score). Trả (reliability, flags) theo ngành × tuần."""
    R = cfg["reliability"]
    rel = blank(keys, NW)
    flg = {k: [None] * NW for k in keys}
    for k in keys:
        for t in range(NW):
            if not isnum(SR["pct"][k][t]):
                continue
            n, en = SR["eligible_n"][k][t], SR["effective_n"][k][t]
            t1 = SR["top1_w"][k][t]
            mc, vc = SR["mcap_coverage"][k][t], SR["value_coverage"][k][t]
            iq = SR["model_pct_iqr"][k][t]
            flags, level = [], 0     # level: 0 high, 1 medium, 2 low
            insufficient = False
            if not isnum(n) or n < R["min_n_insufficient"]:
                insufficient = True
                flags.append("insufficient_constituents")
            elif n < R["min_n_low"]:
                level = max(level, 2)
                flags.append("few_constituents")
            elif n < R["min_n_medium"]:
                level = max(level, 1)
                flags.append("limited_constituents")
            if not isnum(en):
                insufficient = True
                flags.append("no_concentration_data")
            else:
                if en < R["eff_n_low"]:
                    level = max(level, 2)
                    flags.append("low_effective_n")
                elif en < R["eff_n_medium"]:
                    level = max(level, 1)
                    flags.append("moderate_effective_n")
            if isnum(t1) and t1 >= R["top1_high"]:
                level = max(level, 1)
                flags.append("high_top1_weight")
            if SR["cap_infeasible"][k][t] == 1:
                flags.append("cap_infeasible")
            if isnum(mc) and mc < R["mcap_cov_min"]:
                level = max(level, 1)
                flags.append("low_mcap_coverage")
            if isnum(vc) and vc < R["value_cov_min"]:
                level = max(level, 1)
                flags.append("low_value_coverage")
            if not isnum(iq):
                insufficient = True
                flags.append("no_model_stability")
            elif iq > R["iqr_sensitive"]:
                level = max(level, 2)
                flags.append("model_sensitive")
            elif iq > R["iqr_stable"]:
                level = max(level, 1)
                flags.append("model_moderate")
            rel[k][t] = "insufficient" if insufficient else ("high", "medium", "low")[level]
            flg[k][t] = flags
    return rel, flg


def spearman_week(a, b):
    ks = [k for k in a if isnum(a[k]) and isnum(b.get(k))]
    if len(ks) < 5:
        return None
    ra = D.xs_rank({k: a[k] for k in ks}, "avg")
    rb = D.xs_rank({k: b[k] for k in ks}, "avg")
    x, y = [ra[k] for k in ks], [rb[k] for k in ks]
    mx, my = sum(x) / len(x), sum(y) / len(y)
    sx = math.sqrt(sum((v - mx) ** 2 for v in x))
    sy = math.sqrt(sum((v - my) ** 2 for v in y))
    return None if sx == 0 or sy == 0 else sum((p - mx) * (q - my) for p, q in zip(x, y)) / (sx * sy)


def mean_xs_spearman(m1, m2, keys, NW, mask):
    vals = []
    for t in range(NW):
        if not mask[t]:
            continue
        r = spearman_week({k: m1[k][t] for k in keys}, {k: m2[k][t] for k in keys})
        if r is not None:
            vals.append(r)
    return (round(sum(vals) / len(vals), 3), len(vals)) if vals else (None, 0)


# ---------------------------------------------------------------- pipeline đầy đủ
def rs_inputs_from(rl, w):
    """Gộp ra_rs theo trọng số horizon w (dict k->w; w=0 bỏ qua)."""
    return rl, w


def rs_raw_from(rl_by_sector, keys, NW, w, field="ra_rs_%dw"):
    out = blank(keys, NW)
    hs = [h for h, x in w.items() if x > 0]
    for k in keys:
        for t in range(NW):
            vs = [rl_by_sector[k][field % h][t] for h in hs]
            if all(isnum(v) for v in vs):
                out[k][t] = sum(w[h] * v for h, v in zip(hs, vs))
    return out


def single_rs(rl_by_sector, keys, NW, field):
    return {k: list(rl_by_sector[k][field]) for k in keys}


def ex_gate_of(rl_by_sector, keys, h):
    return {k: rl_by_sector[k]["ex_log_%dw" % h] for k in keys}


def score(inp, cfg, keys, NW, complete, model, smooth_n):
    """inp: {'rs_raw','ex_gate','SF'} -> dict kết quả cho 1 cấu hình (model, EMA)."""
    G = groups_z(inp["rs_raw"], inp["ex_gate"], inp["SF"], cfg, keys, NW, complete)
    comp = combine(G["z"], cfg["models"][model], keys, NW)
    comp = {k: [x if complete[t] else None for t, x in enumerate(comp[k])] for k in keys}
    sm = smooth_matrix(comp, smooth_n, keys)
    sm = {k: [x if complete[t] else None for t, x in enumerate(sm[k])] for k in keys}
    return G, comp, sm


def build(weekly, ff, idxv, cfg=CFG, verbose=False):
    weeks = weekly["weeks"]
    NW = len(weeks)
    complete = [bool(w.get("complete", True)) for w in weeks]
    sectors = weekly["sectors"]
    keys = [s["key"] for s in sectors]
    ffp = {k: v.get("ratio") for k, v in (ff.get("tickers") or {}).items()}
    members = {k: [] for k in keys}
    for tk, st in weekly["stocks"].items():
        if st.get("primary_sector") in members:
            members[st["primary_sector"]].append(tk)
    for k in members:
        members[k].sort()
    vn_c = (weekly.get("benchmark") or {}).get("VNINDEX", {}).get("c") or [None] * NW
    ISR = idxv["series"]
    bench_ret = idxv["benchmark"]["vnindex_ret"]
    ewu_ret = idxv["benchmark"]["ew_universe_ret"]
    pidx = "ret_" + cfg["primary_index"]
    sec_ret = {k: ISR[pidx][k] for k in keys}
    sec_ret_ew = {k: ISR["ret_ew"][k] for k in keys}
    t0 = time.time()

    # --- RS layer: primary + biến thể
    RL = {k: rs_layer(sec_ret[k], bench_ret, cfg) for k in keys}
    RL_ew = {k: rs_layer(sec_ret_ew[k], bench_ret, cfg, want_beta=False) for k in keys}
    RL_ewu = {k: rs_layer(sec_ret[k], ewu_ret, cfg, want_beta=False) for k in keys}
    thr_keys = {0.1: "0p1", 0.5: "0p5"}
    RL_thr = {x: {k: rs_layer(ISR["ret_ew_thr_" + sk][k], bench_ret, cfg, want_beta=False) for k in keys}
              for x, sk in thr_keys.items()}

    # --- stock layer theo ngưỡng thanh khoản
    P = prep_stocks(weekly, ffp)
    EL = {x: eligible_sets(P, members, NW, x) for x in (cfg["liq_thr_bn"], 0.1, 0.5)}
    SFs = {x: stock_layer(P, EL[x], members, vn_c, sec_ret if x == cfg["liq_thr_bn"] else
                          {k: ISR["ret_ew_thr_" + thr_keys[x]][k] for k in keys}, complete, cfg)
           for x in EL}
    SF = SFs[cfg["liq_thr_bn"]]
    if verbose:
        print("stock layers done %.1fs" % (time.time() - t0))

    hw = cfg["rs_horizons"]
    gh = cfg["trading_gate_horizon"]
    official, sm_n = cfg["official_model"], cfg["smoothing_default"]
    base_inp = {"rs_raw": rs_raw_from(RL, keys, NW, hw), "ex_gate": ex_gate_of(RL, keys, gh), "SF": SF}
    G, comp_raw, comp_sm = score(base_inp, cfg, keys, NW, complete, official, sm_n)
    mn = cfg["min_sectors"]
    pct_xs = pct_matrix(comp_sm, keys, NW, complete, mn)

    # --- lưới model × smoothing (pct) để backtest + model scores
    pct_grid, comp_models = {}, {}
    for m in cfg["models"]:
        comp_m = combine(G["z"], cfg["models"][m], keys, NW)
        comp_m = {k: [x if complete[t] else None for t, x in enumerate(comp_m[k])] for k in keys}
        comp_models[m] = comp_m
        for n in cfg["smoothing_grid"]:
            sm = smooth_matrix(comp_m, n, keys)
            sm = {k: [x if complete[t] else None for t, x in enumerate(sm[k])] for k in keys}
            pg = pct_matrix(sm, keys, NW, complete, mn)
            pct_grid["%s_ema%d" % (m, n) if n else "%s_raw" % m] = pg

    # --- biến thể đối chứng (mục 6.1)
    def variant(rs_raw, ex_gate, SFv, model=official, n=sm_n):
        _, _, sm = score({"rs_raw": rs_raw, "ex_gate": ex_gate, "SF": SFv}, cfg, keys, NW, complete, model, n)
        return pct_matrix(sm, keys, NW, complete, mn)

    alt_model = {"C": "B", "B": "C", "A": "C"}[official]
    raw_w = {k: [None] * NW for k in keys}
    for k in keys:
        for t in range(NW):
            vs = [RL[k]["ex_log_%dw" % h][t] for h in hw]
            if all(isnum(v) for v in vs):
                raw_w[k][t] = sum(hw[h] * v for h, v in zip(hw, vs))
    V = {}
    V["equal_weight_index"] = variant(rs_raw_from(RL_ew, keys, NW, hw), ex_gate_of(RL_ew, keys, gh), SF)
    V["raw_excess_rs"] = variant(raw_w, ex_gate_of(RL, keys, gh), SF)
    V["short_lookback"] = variant(rs_raw_from(RL, keys, NW, {4: .5, 13: .5, 26: 0}), ex_gate_of(RL, keys, gh), SF)
    V["long_lookback"] = variant(rs_raw_from(RL, keys, NW, {4: 0, 13: .3, 26: .7}), ex_gate_of(RL, keys, gh), SF)
    V["unsmoothed"] = variant(base_inp["rs_raw"], base_inp["ex_gate"], SF, n=0)
    V["toggle_trading"] = variant(base_inp["rs_raw"], base_inp["ex_gate"], SF, model=alt_model)
    for x in (0.1, 0.5):
        V["liquidity_%s_bn" % thr_keys[x]] = variant(rs_raw_from(RL_thr[x], keys, NW, hw),
                                                   ex_gate_of(RL_thr[x], keys, gh), SFs[x])
    V["msci_like_26w_skip4"] = variant(single_rs(RL, keys, NW, "ra_rs_msci"), ex_gate_of(RL, keys, gh), SF)
    V["beta_adjusted_13w"] = variant(single_rs(RL, keys, NW, "ra_rs_beta13"), ex_gate_of(RL, keys, gh), SF)
    V["benchmark_ew_universe"] = variant(rs_raw_from(RL_ewu, keys, NW, hw), ex_gate_of(RL_ewu, keys, gh), SF)
    if verbose:
        print("variants done %.1fs" % (time.time() - t0))

    ST = stability(pct_xs, V, keys, NW, cfg)
    SR = {"pct": pct_xs, "eligible_n": ISR["n_eligible"], "effective_n": ISR["effective_n"],
          "top1_w": ISR["top1_w"], "mcap_coverage": ISR["mcap_coverage"], "value_coverage": ISR["value_coverage"],
          "cap_infeasible": ISR["cap" + str(round(float(cfg["primary_index"][3:]))) + "_infeasible"],
          "model_pct_iqr": ST["model_pct_iqr"]}
    rel, rflags = reliability(SR, cfg, keys, NW)

    # --- series đầu ra
    out = {}
    cmask = lambda m: {k: [x if complete[t] else None for t, x in enumerate(m[k])] for k in keys}
    out["eligible_n"] = cmask({k: ISR["n_eligible"][k] for k in keys})
    for f in ["effective_n", "top1_w", "top3_w", "hhi", "mcap_coverage", "value_coverage"]:
        out[f] = cmask({k: ISR[f][k] for k in keys})
    out["n_members_priced"] = cmask({k: ISR["n_members_priced"][k] for k in keys})
    out["cap_infeasible"] = cmask(SR["cap_infeasible"])
    out["n_eligible_check"] = cmask({k: SF["n_stock_elig"][k] for k in keys})
    for h in (4, 13, 26):
        for pre in ("ret_%dw", "ex_%dw", "ex_log_%dw", "active_vol_%dw", "ra_rs_%dw"):
            out[pre % h] = cmask({k: RL[k][pre % h] for k in keys})
    out["ra_rs_13w_ew_universe"] = cmask({k: RL_ewu[k]["ra_rs_13w"] for k in keys})
    out["ra_rs_msci"] = cmask({k: RL[k]["ra_rs_msci"] for k in keys})
    out["ra_rs_beta13"] = cmask({k: RL[k]["ra_rs_beta13"] for k in keys})
    out["beta_52w"] = cmask({k: RL[k]["beta_52w"] for k in keys})
    out["beta_adj_mom"] = cmask({k: RL[k]["beta_adj_mom"] for k in keys})
    rr = {k: rs_ratio_chain(sec_ret[k], bench_ret) for k in keys}
    out["rs_ratio"] = cmask({k: rr[k][0] for k in keys})
    out["rs_ratio_seg"] = cmask({k: rr[k][1] for k in keys})
    for f in ["out4_pct", "out13_pct", "ma10_pct", "ma26_pct", "median_ret", "dispersion", "new_high26_pct",
              "new_low26_pct", "top3_contrib", "val_share", "val_share_chg4", "val_share_chg13", "rel_volume26",
              "turnover_ff", "up_week_val_share", "outperf_val_share"]:
        out[f] = SF[f]
    # EW vs primary 4W (diagnostic)
    ewsp = blank(keys, NW)
    for k in keys:
        for t in range(NW):
            a = window_all(sec_ret_ew[k], t - 3, t)
            b = window_all(sec_ret[k], t - 3, t)
            if a is not None and b is not None and complete[t]:
                pa = pb = 1.0
                for x in a:
                    pa *= 1 + x
                for x in b:
                    pb *= 1 + x
                ewsp[k][t] = pa - pb
    out["ew_vs_primary_spread_4w"] = ewsp
    out["rs_raw"], out["breadth_raw"], out["trading_raw"] = G["raw"]["rs"], G["raw"]["breadth"], G["raw"]["trading"]
    out["z_rs"], out["z_breadth"], out["z_trading"] = G["z"]["rs"], G["z"]["breadth"], G["z"]["trading"]
    out["z_trading_ungated"] = G["z_trading_ungated"]
    out["trading_gated"] = G["gated"]
    out["composite_raw"] = comp_raw
    out["composite_smoothed"] = comp_sm
    for m in cfg["models"]:
        out["composite_raw_" + m] = comp_models[m]
    out["pct_xs"] = pct_xs
    out["pct_hist_156"] = cmask({k: hist_pct(RL[k]["ra_rs_13w"], 156, cfg["hist_min_obs"]) for k in keys})
    out["pct_hist_260"] = cmask({k: hist_pct(RL[k]["ra_rs_13w"], 260, cfg["hist_min_obs"]) for k in keys})
    out["d_pct_4w"] = {k: delta(pct_xs[k], 4) for k in keys}
    out["d_pct_13w"] = {k: delta(pct_xs[k], 13) for k in keys}
    rot = {k: rotation_raw(pct_xs[k], out["d_pct_4w"][k], cfg["deadband"]) for k in keys}
    out["rotation_state"] = rot
    out["state_confirmed"] = {k: D.hysteresis_state(rot[k], cfg["confirm_weeks"])[0] for k in keys}
    for f in ["model_pct_median", "model_pct_min", "model_pct_max", "model_pct_iqr", "top_quintile_agree",
              "n_variants"]:
        out[f] = ST[f]
    out["reliability"] = rel
    out["reliability_flags"] = rflags
    wt = cfg["models"][official]
    for g in cfg["groups"]:
        # nhóm trọng số 0 (vd Trading ở model A) đóng góp đúng 0 khi composite có giá trị
        out["contrib_" + g] = {k: [(0.0 if wt[g] == 0 else wt[g] * G["z"][g][k][t])
                                   if isnum(comp_raw[k][t]) and (wt[g] == 0 or isnum(G["z"][g][k][t]))
                                   else None for t in range(NW)] for k in keys}
    mp = {
        "strength": pct_xs,
        "momentum": pct_matrix(G["raw"]["rs"], keys, NW, complete, mn),
        "breadth": pct_matrix(G["raw"]["breadth"], keys, NW, complete, mn),
        "trading": pct_matrix(G["raw"]["trading"], keys, NW, complete, mn),
    }

    # --- sự kiện + streaks
    events, streaks = [], {}
    tq = cfg["top_q"]
    for k in keys:
        p = pct_xs[k]
        sm = comp_sm[k]
        for t in range(1, NW):
            if not isnum(p[t]):
                continue
            if isnum(p[t - 1]):
                if p[t] >= tq > p[t - 1]:
                    events.append({"week": weeks[t]["id"], "sector": k, "type": "enter_top_quintile", "value": rnd(p[t], 2)})
                elif p[t] < tq <= p[t - 1]:
                    events.append({"week": weeks[t]["id"], "sector": k, "type": "exit_top_quintile", "value": rnd(p[t], 2)})
            w = window_all(sm, t - 25, t)
            if w is not None:
                if sm[t] >= max(w) and sm[t] > min(w):
                    events.append({"week": weeks[t]["id"], "sector": k, "type": "new_high26", "value": rnd(p[t], 2)})
                elif sm[t] <= min(w) and sm[t] < max(w):
                    events.append({"week": weeks[t]["id"], "sector": k, "type": "new_low26", "value": rnd(p[t], 2)})
        last = max([t for t in range(NW) if isnum(p[t])] or [-1])
        wq = wi = 0
        if last >= 0:
            t = last
            while t >= 0 and isnum(p[t]) and p[t] >= tq:
                wq += 1
                t -= 1
            t = last
            while t >= 1 and isnum(p[t]) and isnum(p[t - 1]) and p[t] > p[t - 1]:
                wi += 1
                t -= 1
        streaks[k] = {"weeks_in_top_q": wq, "weeks_improving": wi, "as_of_week": weeks[last]["id"] if last >= 0 else None}

    # --- chất lượng dữ liệu & tương quan
    nr = [sum(1 for k in keys if isnum(pct_xs[k][t])) for t in range(NW)]
    ncheck = sum(1 for k in keys for t in range(NW) if complete[t] and isnum(ISR["n_eligible"][k][t])
                 and SF["n_stock_elig"][k][t] != ISR["n_eligible"][k][t])
    m_rs_corr = {}
    pairs = {"ra_vs_raw_excess": (G["raw"]["rs"], raw_w), "ra_vs_msci": (G["raw"]["rs"], out["ra_rs_msci"]),
             "ra_vs_beta13": (G["raw"]["rs"], out["ra_rs_beta13"])}
    for nm, (a, b) in pairs.items():
        m_rs_corr[nm] = dict(zip(("mean_xs_spearman", "n_weeks"), mean_xs_spearman(a, b, keys, NW, complete)))
    fc = {}
    for nm, (a, b) in {"rs_vs_breadth": (G["z"]["rs"], G["z"]["breadth"]),
                       "rs_vs_trading": (G["z"]["rs"], G["z"]["trading"]),
                       "breadth_vs_trading": (G["z"]["breadth"], G["z"]["trading"])}.items():
        fc[nm] = dict(zip(("mean_xs_spearman", "n_weeks"), mean_xs_spearman(a, b, keys, NW, complete)))
    vc = {}
    for vn_, pm in V.items():
        vc[vn_] = dict(zip(("mean_xs_spearman", "n_weeks"), mean_xs_spearman(pct_xs, pm, keys, NW, complete)))
    fb = {"rs": sum(1 for m in G["method"]["rs"] if m == "rank"), "breadth": sum(1 for m in G["method"]["breadth"] if m == "rank"),
          "trading": sum(1 for m in G["method"]["trading"] if m == "rank")}
    seg_breaks = {k: max([s for s in rr[k][1] if s is not None] or [0]) for k in keys}
    first_pct = next((weeks[t]["id"] for t in range(NW) if nr[t] >= mn), None)
    fi = next((t for t in range(NW) if nr[t] >= mn), None)
    cells = [(k, t) for t in range(fi, NW) if complete[t] for k in keys] if fi is not None else []
    nullrate = round(sum(1 for k, t in cells if not isnum(pct_xs[k][t])) / len(cells), 4) if cells else None
    dq = {
        "n_weeks": NW, "n_complete": sum(complete), "first_ranked_week": first_pct,
        "sectors_ranked_last_week": nr[max(t for t in range(NW) if complete[t])],
        "n_eligible_mismatch_vs_index_variants": ncheck,
        "z_rank_fallback_weeks": fb,
        "rs_ratio_rebased_sectors": {k: v for k, v in seg_breaks.items() if v > 0},
        "rs_variant_correlation": m_rs_corr, "factor_correlation": fc, "variant_vs_primary_pct_spearman": vc,
        "null_rate_pct_xs_after_first_ranked": nullrate,
    }
    return {"keys": keys, "weeks": weeks, "complete": complete, "out": out, "pct_grid": pct_grid, "metric_pct": mp,
            "events": events, "streaks": streaks, "dq": dq, "n_ranked": nr, "variants": list(V),
            "alt_model": alt_model, "members": members, "universe_size": idxv["benchmark"]["universe_n_eligible"],
            "std_method": G["method"]}


# ---------------------------------------------------------------- xuất file
ROUND = {"pct_xs": 2, "pct_hist_156": 2, "pct_hist_260": 2, "d_pct_4w": 2, "d_pct_13w": 2, "model_pct_median": 2,
         "model_pct_min": 2, "model_pct_max": 2, "model_pct_iqr": 2, "top_quintile_agree": 3,
         "out4_pct": 2, "out13_pct": 2, "ma10_pct": 2, "ma26_pct": 2, "new_high26_pct": 2, "new_low26_pct": 2,
         "val_share": 3, "val_share_chg4": 3, "val_share_chg13": 3, "rel_volume26": 3, "turnover_ff": 4,
         "up_week_val_share": 2, "outperf_val_share": 2, "rs_ratio": 3, "rs_raw": 4, "breadth_raw": 3,
         "trading_raw": 4}
SKIP_OUT = {"n_eligible_check"}


def package(R, cfg=CFG, idxv=None):
    keys, weeks, out = R["keys"], R["weeks"], R["out"]
    last_complete = max(t for t in range(len(weeks)) if R["complete"][t])

    def fix(name, m):
        nd = ROUND.get(name, 4)
        res = {}
        for k in keys:
            res[k] = [rnd(x, nd) if isinstance(x, float) else x for x in m[k]]
        return res

    series = {n: fix(n, m) for n, m in out.items() if n not in SKIP_OUT}
    series["metric_pct"] = {n: fix("pct_xs", m) for n, m in R["metric_pct"].items()}
    pg = {n: fix("pct_xs", m) for n, m in R["pct_grid"].items()}
    sector_meta = [{"key": s["key"], "label": s["label"], "route_key": s.get("route_key", s["key"])}
                   for s in (idxv["sectors"] if idxv else [])]
    c = cfg
    config = {
        "weights": c["models"][c["official_model"]],
        "rs_horizons": {str(k): v for k, v in c["rs_horizons"].items()},
        "breadth_w": c["breadth_w"],
        "std": "robust_z_mad_1.4826_clip3 (MAD~0 -> rank-normalization, cờ std_method theo tuần)",
        "smoothing": "EMA%d trên composite trước khi xếp hạng (%s)" % (c["smoothing_default"], c["smoothing_status"]),
        "smoothing_default": c["smoothing_default"], "smoothing_status": c["smoothing_status"],
        "smoothing_grid": c["smoothing_grid"],
        "primary_index": c["primary_index"], "liquidity_threshold": c["liq_thr_bn"],
        "models": c["models"], "official_model": c["official_model"], "official_model_status": c["official_model_status"],
        "min_sectors": c["min_sectors"], "top_quintile_pct": c["top_q"],
        "rotation": {"deadband_pct_pts": c["deadband"], "confirm_weeks": c["confirm_weeks"],
                     "rule": "pct>=50 & d4>0 leading; pct>=50 & d4<0 weakening; pct<50 & d4<0 lagging; pct<50 & d4>0 improving; |d4|<deadband stable; state_confirmed = hysteresis 2 tuần"},
        "rs_definition": "ra_rs_k = cộng dồn excess log return k tuần so VN-Index / (độ lệch chuẩn mẫu của excess log return tuần trong cùng cửa sổ x sqrt(k)); cửa sổ phải đủ k tuần, vol~0 -> null",
        "breadth_definition": "out4/out13 = %% mã đủ ĐK có return tích lũy 4/13 tuần > VN-Index cùng kỳ; ma10/ma26 = %% mã có giá điều chỉnh > SMA 10/26 tuần; cần >= %d mã" % c["min_breadth_n"],
        "trading_definition": "tín hiệu xác nhận (không phải dòng tiền mua ròng): trung bình robust-Z của {Δ tỷ trọng GTGD 4W, Δ 13W, ln(GTGD tuần TB 4W / trung vị 26W trước đó), % GTGD của mã outperform 4W}",
        "trading_direction_lock": "z_trading = z_activity nếu excess log return 13W so VN-Index > 0; ngược lại min(z_activity,0): ngành yếu có thanh khoản đột biến KHÔNG được cộng điểm, chỉ bị trừ khi thanh khoản cạn",
        "historical_percentile": "phân vị của ra_rs_13w của chính ngành trong cửa sổ trailing 156/260 tuần (gồm tuần t), tối thiểu %d quan sát" % c["hist_min_obs"],
        "stability_variants": R["variants"], "toggle_trading_alt_model": R["alt_model"],
        "stability_note": "min-max/IQR là phạm vi nhạy cảm theo mô hình, KHÔNG phải khoảng tin cậy",
        "reliability_thresholds": c["reliability"],
        "reliability_note": "Reliability độc lập với score; không phải độ chính xác dự báo",
        "units": "return thập phân (0.01=1%); pct 0-100; share/turnover/outperf/% breadth tính theo %",
    }
    n_last = R["n_ranked"][last_complete]
    return {
        "schema": "si-strength/1", "methodology_version": METHODOLOGY_VERSION,
        "generated": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "data_as_of": weeks[-1]["last_trading_date"], "last_complete_week": weeks[last_complete]["id"],
        "weeks": [w["id"] for w in weeks], "week_complete": R["complete"], "sectors": sector_meta,
        "universe_size": R["universe_size"], "n_sectors_ranked": R["n_ranked"],
        "std_method": R["std_method"],
        "config": config, "series": series, "pct_grid": pg,
        "events": R["events"], "streaks": R["streaks"],
        "alternatives": [{"id": v, "label": ALT_LABELS.get(v, v), "desc": ALT_DESC.get(v, "")} for v in R["variants"]],
        "data_quality": dict(R["dq"], sectors_ranked_last_complete_week=n_last),
        "limitations": LIMITATIONS,
    }


ALT_LABELS = {
    "equal_weight_index": "Chỉ số EW thay cho capped FF 25%", "raw_excess_rs": "RS thô (excess return, không chia vol)",
    "short_lookback": "Lookback ngắn (4W/13W)", "long_lookback": "Lookback dài (13W/26W)",
    "unsmoothed": "Không làm mượt EMA", "toggle_trading": "Bật/tắt Trading trong composite",
    "liquidity_0p1_bn": "Ngưỡng thanh khoản 0,1 tỷ", "liquidity_0p5_bn": "Ngưỡng thanh khoản 0,5 tỷ",
    "msci_like_26w_skip4": "RS kiểu MSCI (26W loại 4W gần nhất)", "beta_adjusted_13w": "RS điều chỉnh beta (13W)",
    "benchmark_ew_universe": "Benchmark EW toàn universe thay VN-Index"}
ALT_DESC = {k: "Biến thể đối chứng; giữ nguyên các thành phần còn lại của mô hình chính." for k in ALT_LABELS}
LIMITATIONS = [
    "Free-float là snapshot Vietcap IQ hiện tại áp cho toàn bộ lịch sử (not_point_in_time): chỉ số capped FF và turnover FF có thể lệch trọng số thực trong quá khứ.",
    "Rổ 300 mã là danh sách hiện tại: mã đã hủy niêm yết không có trong dữ liệu (survivorship bias); phân ngành primary cố định theo thời gian.",
    "VN-Index là price index; giá điều chỉnh của mã có cổ tức tiền nên chỉ số ngành gần total-return: so sánh benchmark chỉ mang tính tham chiếu (có biến thể benchmark EW-universe).",
    "Model chính thức tạm thời là A (100% RS, không Trading) theo khuyến nghị validation của backtest; Trading Activity chỉ là indicator xác nhận riêng, không vào composite. Kiểm chứng chưa có tổ hợp nào đạt p<0,05 sau Holm; EMA3 là provisional; kết luận official model thuộc bước backtest.",
    "GTGD là giá trị khớp lệnh (không gồm thỏa thuận); không phải dòng tiền mua ròng; ngành yếu có thanh khoản đột biến không được cộng điểm.",
    "Breadth/trading dùng tập mã đủ ĐK thanh khoản (ngưỡng 0,2 tỷ VND ADTV 13W) nên số mã thay đổi theo tuần; ngành ít mã có breadth rời rạc (cần >= 3 mã).",
    "min-max/IQR giữa các mô hình là phạm vi nhạy cảm, không phải khoảng tin cậy 95%; reliability không phải độ chính xác dự báo.",
    "Một số tuần ngành thiếu return primary (thiếu dữ liệu FF/vốn hóa) -> chỉ số RS và cửa sổ liên quan là null; rs_ratio được rebase theo đoạn (rs_ratio_seg).",
    "Tuần chưa hoàn thành không vào lịch sử chính thức; lịch sử xếp hạng bắt đầu khi đủ cửa sổ 26W và >= 8 ngành có điểm.",
]


def main():
    weekly = json.load(open(SRC_WEEKLY, encoding="utf-8"))
    ff = json.load(open(SRC_FF, encoding="utf-8"))
    idxv = json.load(open(SRC_IDX, encoding="utf-8"))
    R = build(weekly, ff, idxv, verbose=True)
    doc = package(R, idxv=idxv)
    txt = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(txt)
    with open(OUT_JS, "w", encoding="utf-8", newline="\n") as f:
        f.write("window.SI_STRENGTH=" + txt + ";\n")
    print("OK", OUT, "%.1f KB" % (len(txt) / 1024))
    summary(doc)


def summary(doc):
    keys = [s["key"] for s in doc["sectors"]]
    lab = {s["key"]: s["label"] for s in doc["sectors"]}
    t = doc["weeks"].index(doc["last_complete_week"])
    S = doc["series"]
    rows = [(S["pct_xs"][k][t], k) for k in keys if S["pct_xs"][k][t] is not None]
    rows.sort(reverse=True)
    print("Tuan cuoi complete:", doc["last_complete_week"], "| model", doc["config"]["official_model"],
          "(%s) EMA%d" % (doc["config"]["official_model_status"], doc["config"]["smoothing_default"]),
          "| N xep hang:", len(rows))

    def line(p, k):
        return "  %-22s pct=%6.1f  d4=%s  n=%s effN=%s  rel=%s %s  IQR=%s  rot=%s" % (
            lab[k], p, S["d_pct_4w"][k][t], S["eligible_n"][k][t], S["effective_n"][k][t], S["reliability"][k][t],
            S["reliability_flags"][k][t], S["model_pct_iqr"][k][t], S["state_confirmed"][k][t])
    print("Top 5:")
    for p, k in rows[:5]:
        print(line(p, k))
    print("Bottom 5:")
    for p, k in rows[-5:]:
        print(line(p, k))
    from collections import Counter
    print("Reliability phan bo:", dict(Counter(S["reliability"][k][t] for k, _ in [(r[1], 0) for r in rows])))
    dq = doc["data_quality"]
    print("DQ:", json.dumps({x: dq[x] for x in ("first_ranked_week", "n_eligible_mismatch_vs_index_variants",
                                                  "z_rank_fallback_weeks", "rs_variant_correlation",
                                                  "factor_correlation")}, ensure_ascii=False))
    print("Variant vs primary:", json.dumps(dq["variant_vs_primary_pct_spearman"], ensure_ascii=False))


if __name__ == "__main__":
    main()
