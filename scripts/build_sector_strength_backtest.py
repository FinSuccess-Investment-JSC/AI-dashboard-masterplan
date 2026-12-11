# -*- coding: utf-8 -*-
"""Backtest & kiểm định Sector Strength (Agent 6).

Đọc:  data/sector-intel/strength.json (điểm model A/B/C x smoothing, RS...), index-variants.json (return tuần ngành
      & VN-Index), weekly-stocks.json (khối lượng VN-Index cho regime thanh khoản).
Ghi:  data/sector-intel/strength-forward.json  (forward returns, TÁCH RIÊNG, engine không được đọc)
      data/sector-intel/strength-backtest.json (+ strength-backtest.js = window.SI_STRENGTH_BT=)

Quy ước thời gian (không look-ahead):
  * Tín hiệu tuần t được tính từ dữ liệu đến hết tuần t (đóng cửa tuần t).
  * Giá thực hiện giả định = giá đóng cửa tuần t; return tương lai h tuần = tích lũy return các tuần t+1..t+h
    (kỳ t+1 là kỳ đầu tiên không nằm trong thông tin tạo tín hiệu). Có kiểm tra độ nhạy trễ 1 tuần (entry t+1).
  * Chỉ dùng kỳ đã hoàn tất (week_complete); forward thiếu bất kỳ tuần nào -> null.
Chạy: python -X utf8 -I scripts/build_sector_strength_backtest.py
"""
import datetime
import json
import math
import os
import random
import sys
import zlib

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATA = os.path.join(ROOT, "data", "sector-intel")
SRC_STRENGTH = os.path.join(DATA, "strength.json")
SRC_IDX = os.path.join(DATA, "index-variants.json")
SRC_WEEKLY = os.path.join(DATA, "weekly-stocks.json")
OUT_FWD = os.path.join(DATA, "strength-forward.json")
OUT_BT = os.path.join(DATA, "strength-backtest.json")
OUT_BT_JS = os.path.join(DATA, "strength-backtest.js")

METHODOLOGY_VERSION = "strength-backtest-1.0.0"

PARAMS = {
    "horizons": [1, 4, 8, 13, 26],
    "sel_horizons": [4, 13],          # horizon dùng để chọn model (định trước)
    "min_sectors": 8,                 # tối thiểu ngành/tuần cho xếp hạng, IC, quintile
    "n_groups": 5,
    "fee_round_trip": 0.003,          # phí giao dịch 2 chiều 0,3%
    "slippage_round_trip": 0.001,     # trượt giá 2 chiều 0,1%
    "ann": 52,
    "boot_B": 2000,
    "boot_min_block": 8,
    "embargo_weeks": 4,
    "min_train_weeks": 104,
    "val_block_weeks": 26,
    "dev_fraction": 0.75,             # 75% đầu = dev (train+validation, walk-forward); 25% cuối = test OOS giữ kín
    "rolling_windows": [26, 52],
    "rolling_min_frac": 0.75,
    "regime": {"bull_26w": 0.10, "bear_26w": -0.10, "dd_recovery": -0.15, "vol_window": 13,
               "liq_short": 13, "liq_long": 52, "min_hist": 52},
    "seed": 20261210,
}
MODEL_RANK = {"SIMPLE": 0, "A": 1, "B": 2, "C": 3}
BASELINE_ID = "SIMPLE_RS13"
CURRENT_ID = "C_ema3"  # chỉ là fallback; build() ghi đè bằng resolve_current_id(strength.json config)
FALLBACK_CURRENT_ID = "C_ema3"
SMOOTH_LABEL = {"raw": "không làm mượt", "ema2": "EMA2", "ema3": "EMA3", "ema4": "EMA4", "ema6": "EMA6"}
MODEL_LABEL = {"A": "A: 100% RS", "B": "B: RS 70% + Breadth 30%", "C": "C: RS 60% + Breadth 25% + Trading 15%"}


def resolve_current_id(cfg, available_ids=None):
    """Suy ra id candidate "mặc định hiện tại" từ strength.json config (official_model + smoothing_default).
    Trả (id, warning|None). Không map được -> fallback FALLBACK_CURRENT_ID kèm cảnh báo."""
    cfg = cfg or {}
    model = cfg.get("official_model")
    sm = cfg.get("smoothing_default")
    cid = None
    if model in MODEL_LABEL and isinstance(sm, int) and not isinstance(sm, bool) and sm >= 0:
        cid = "%s_%s" % (model, "raw" if sm == 0 else "ema%d" % sm)
    if cid and (available_ids is None or cid in available_ids):
        return cid, None
    why = "official_model=%r, smoothing_default=%r" % (model, sm)
    if cid:
        why += " (id %s không có trong tập candidate)" % cid
    return FALLBACK_CURRENT_ID, "Không suy ra được mặc định hiện tại từ strength.json config (%s); dùng fallback %s." % (why, FALLBACK_CURRENT_ID)


# ------------------------------------------------------------------ tiện ích thống kê
def isnum(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and x == x and x not in (math.inf, -math.inf)


def rnd(x, nd=5):
    return round(x, nd) if isnum(x) else None


def mean(v):
    return sum(v) / len(v) if v else None


def median(v):
    if not v:
        return None
    s = sorted(v)
    n = len(s)
    return s[n // 2] if n % 2 else 0.5 * (s[n // 2 - 1] + s[n // 2])


def std(v):
    n = len(v)
    if n < 2:
        return None
    m = sum(v) / n
    return math.sqrt(sum((x - m) ** 2 for x in v) / (n - 1))


def quantile(v, q):
    if not v:
        return None
    s = sorted(v)
    pos = q * (len(s) - 1)
    lo = int(math.floor(pos))
    hi = min(lo + 1, len(s) - 1)
    return s[lo] + (s[hi] - s[lo]) * (pos - lo)


def rank_avg(v):
    """Hạng trung bình (1..n), ties -> trung bình."""
    idx = sorted(range(len(v)), key=lambda i: v[i])
    r = [0.0] * len(v)
    i = 0
    while i < len(idx):
        j = i
        while j + 1 < len(idx) and v[idx[j + 1]] == v[idx[i]]:
            j += 1
        a = 0.5 * (i + j) + 1.0
        for k in range(i, j + 1):
            r[idx[k]] = a
        i = j + 1
    return r


def pearson(a, b):
    n = len(a)
    if n < 2:
        return None
    ma, mb = sum(a) / n, sum(b) / n
    sa = sum((x - ma) ** 2 for x in a)
    sb = sum((x - mb) ** 2 for x in b)
    if sa <= 0 or sb <= 0:
        return None
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / math.sqrt(sa * sb)


def spearman(a, b):
    if len(a) != len(b) or len(a) < 3:
        return None
    return pearson(rank_avg(a), rank_avg(b))


def norm_two_sided_p(t):
    return math.erfc(abs(t) / math.sqrt(2.0)) if isnum(t) else None


def hac_mean(x, lag):
    """Newey-West (Bartlett) cho trung bình của chuỗi theo thời gian có thể có null (x[t] None).
    Hiệp phương sai chỉ lấy các cặp cách đúng `lag` tuần theo chỉ số thời gian thật.
    Trả {n, mean, se, t, p}. p dùng xấp xỉ chuẩn."""
    obs = [(t, v) for t, v in enumerate(x) if isnum(v)]
    n = len(obs)
    if n < 8:
        return {"n": n, "mean": None, "se": None, "t": None, "p": None}
    m = sum(v for _, v in obs) / n
    d = {t: v - m for t, v in obs}
    g0 = sum(v * v for v in d.values()) / n
    s = g0
    for l in range(1, max(lag, 0) + 1):
        gl = sum(v * d[t - l] for t, v in d.items() if (t - l) in d) / n
        s += 2.0 * (1.0 - l / (lag + 1.0)) * gl
    var = s / n
    if var <= 0:
        var = g0 / n
    se = math.sqrt(var)
    if se <= 0:
        return {"n": n, "mean": m, "se": se, "t": None, "p": None}
    t_ = m / se
    return {"n": n, "mean": m, "se": se, "t": t_, "p": norm_two_sided_p(t_)}


def _seed(*parts):
    return zlib.crc32("|".join(str(p) for p in parts).encode("utf-8")) ^ PARAMS["seed"]


def mbb_mean(x, block, B, seed_key):
    """Moving block bootstrap (khối liên tiếp theo thời gian, resample TUẦN nên giữ nguyên cross-section của từng tuần)
    cho trung bình. Trả {ci_lo, ci_hi, p_centered, block, B}. x: chuỗi đã bỏ null, theo thứ tự thời gian."""
    n = len(x)
    if n < 12:
        return {"ci_lo": None, "ci_hi": None, "p": None, "block": block, "B": 0}
    L = max(1, min(block, n))
    pre = [0.0]
    for v in x:
        pre.append(pre[-1] + v)
    nb = int(math.ceil(n / float(L)))
    rng = random.Random(_seed(*seed_key))
    m0 = pre[n] / n
    means = []
    for _ in range(B):
        tot = 0.0
        for _b in range(nb):
            s = rng.randint(0, n - L)
            tot += pre[s + L] - pre[s]
        means.append(tot / (nb * L))
    means.sort()
    lo = means[int(0.025 * (B - 1))]
    hi = means[int(math.ceil(0.975 * (B - 1)))]
    cnt = sum(1 for m in means if abs(m - m0) >= abs(m0))
    p = (cnt + 1.0) / (B + 1.0)
    return {"ci_lo": lo, "ci_hi": hi, "p": p, "block": L, "B": B}


def holm(pvals):
    """pvals: dict key->p ; trả dict key->p đã hiệu chỉnh Holm."""
    items = sorted(((p, k) for k, p in pvals.items() if isnum(p)))
    m = len(items)
    out, run = {}, 0.0
    for i, (p, k) in enumerate(items):
        run = max(run, min(1.0, (m - i) * p))
        out[k] = run
    return out


def series_stats(x, h, with_boot=True, seed_key=("s",)):
    """x: chuỗi theo tuần (None nếu thiếu). Trả mean/median/std/ICIR/%dương/HAC/bootstrap."""
    v = [a for a in x if isnum(a)]
    out = {"n": len(v), "mean": None, "median": None, "std": None, "icir": None, "pct_pos": None,
           "hac_lag": max(h - 1, 0), "hac_se": None, "hac_t": None, "hac_p": None,
           "boot_ci_lo": None, "boot_ci_hi": None, "boot_p": None, "boot_block": None}
    if len(v) < 8:
        return out
    m, s = mean(v), std(v)
    out.update(mean=m, median=median(v), std=s, icir=(m / s if s else None),
               pct_pos=sum(1 for a in v if a > 0) / len(v))
    hc = hac_mean(x, h - 1)
    out.update(hac_se=hc["se"], hac_t=hc["t"], hac_p=hc["p"])
    if with_boot:
        bb = mbb_mean(v, max(h, PARAMS["boot_min_block"]), PARAMS["boot_B"], seed_key)
        out.update(boot_ci_lo=bb["ci_lo"], boot_ci_hi=bb["ci_hi"], boot_p=bb["p"], boot_block=bb["block"])
    return out


def round_dict(d, nd=5):
    return {k: (rnd(v, nd) if isinstance(v, float) else v) for k, v in d.items()}


# ------------------------------------------------------------------ forward returns
def forward_returns(ret, bench, complete, h):
    """Với mỗi tuần t: abs/excess/MDD/outperform cho kỳ t+1..t+h. Cần mọi tuần trong kỳ hoàn tất và có return.
    Không dùng ret[t] (return của chính tuần t đã nằm trong thông tin tạo tín hiệu)."""
    n = len(ret)
    ab, ex, dd, fl = [None] * n, [None] * n, [None] * n, [None] * n
    for t in range(n):
        if t + h >= n:
            continue
        ok = True
        v, pk, mdd, vb = 1.0, 1.0, 0.0, 1.0
        for s in range(t + 1, t + h + 1):
            r, b = ret[s], bench[s]
            if not complete[s] or not isnum(r) or not isnum(b):
                ok = False
                break
            v *= 1.0 + r
            vb *= 1.0 + b
            pk = max(pk, v)
            mdd = max(mdd, (pk - v) / pk)
        if not ok:
            continue
        ab[t] = v - 1.0
        ex[t] = (v - 1.0) - (vb - 1.0)
        dd[t] = mdd
        fl[t] = 1 if ex[t] > 0 else 0
    return ab, ex, dd, fl


# ------------------------------------------------------------------ nhóm quintile
def assign_groups(scores, n_groups=5, min_n=8):
    """scores: dict sector->score (không None). Trả dict sector->nhóm 1..n (5 = mạnh nhất).
    Quy tắc nhất quán: sắp tăng dần theo (score, key); nhóm = floor(i*G/N)+1 -> kích thước nhóm chênh tối đa 1."""
    n = len(scores)
    if n < min_n:
        return None
    order = sorted(scores, key=lambda k: (scores[k], k))
    return {k: (i * n_groups) // n + 1 for i, k in enumerate(order)}


def group_sizes(n, g=5):
    sz = [0] * g
    for i in range(n):
        sz[(i * g) // n] += 1
    return sz


# ------------------------------------------------------------------ portfolio
def run_portfolio(groups, ret, bench, complete, g, cost_unit, rebalance_every=1, t_from=0, t_to=None, lag=0):
    """Danh mục đều trọng số nhóm g. Tín hiệu cuối tuần t quyết định danh mục nắm giữ trong tuần t+1+lag.
    Trả dict các mảng theo tuần: gross, net, turnover (tổng |Δw|), n, nav_gross, nav_net (base 100)."""
    n = len(bench)
    t_to = n - 1 if t_to is None else t_to
    gross, net, trn, cnt = [None] * n, [None] * n, [None] * n, [None] * n
    cur = {}          # trọng số hiện tại (đã trôi)
    last_rb = None
    missing = 0
    for s in range(t_from + 1 + lag, t_to + 1):
        sig = s - 1 - lag
        if not complete[s] or not isnum(bench[s]):
            continue
        do_rb = last_rb is None or (sig - last_rb) >= rebalance_every
        tr = 0.0
        if do_rb:
            gp = groups[sig] if 0 <= sig < n else None
            members = [k for k, q in gp.items() if q == g] if gp else []
            if members:
                tgt = {k: 1.0 / len(members) for k in members}
                keys = set(tgt) | set(cur)
                tr = sum(abs(tgt.get(k, 0.0) - cur.get(k, 0.0)) for k in keys)
                cur = tgt
                last_rb = sig
            elif last_rb is None:
                continue
        if not cur:
            continue
        rs = {k: ret_s for k, ret_s in ((k, ret[k][s]) for k in cur) if isnum(ret_s)}
        missing += len(cur) - len(rs)
        if not rs:
            continue
        wsum = sum(cur[k] for k in rs)
        rg = sum(cur[k] * rs[k] for k in rs) / wsum
        # trôi trọng số
        nw = {k: cur[k] * (1.0 + (rs[k] if k in rs else 0.0)) for k in cur}
        z = sum(nw.values())
        cur = {k: v / z for k, v in nw.items()}
        gross[s] = rg
        net[s] = rg - cost_unit * tr
        trn[s] = tr
        cnt[s] = len(rs)
    return {"gross": gross, "net": net, "turnover": trn, "n": cnt, "missing": missing}


def nav_from(rets, base=100.0):
    out, v, started = [], base, False
    for r in rets:
        if isnum(r):
            if not started:
                started = True
            v *= 1.0 + r
            out.append(v)
        else:
            out.append(base if started else None)
    # tuần trước khi bắt đầu = None; sau khi bắt đầu mà thiếu = giữ nguyên NAV
    return out


def drawdown_from(nav):
    out, pk = [], None
    for v in nav:
        if not isnum(v):
            out.append(None)
            continue
        pk = v if pk is None else max(pk, v)
        out.append(v / pk - 1.0)
    return out


def perf_stats(rets, bench, turn=None, ann=52, lo=None, hi=None):
    pairs = [(r, bench[t]) for t, r in enumerate(rets)
             if (lo is None or t >= lo) and (hi is None or t < hi) and isnum(r) and isnum(bench[t])]
    if len(pairs) < 8:
        return {"n_weeks": len(pairs)}
    r = [p[0] for p in pairs]
    b = [p[1] for p in pairs]
    act = [x - y for x, y in pairs]
    tot = math.prod(1 + x for x in r) - 1
    totb = math.prod(1 + x for x in b) - 1
    nyr = len(r) / ann
    cagr = (1 + tot) ** (1 / nyr) - 1 if 1 + tot > 0 else None
    cagrb = (1 + totb) ** (1 / nyr) - 1 if 1 + totb > 0 else None
    sd, sa = std(r), std(act)
    v, pk, mdd = 1.0, 1.0, 0.0
    for x in r:
        v *= 1 + x
        pk = max(pk, v)
        mdd = max(mdd, 1 - v / pk)
    vb, pkb, mddb = 1.0, 1.0, 0.0
    for x in b:
        vb *= 1 + x
        pkb = max(pkb, vb)
        mddb = max(mddb, 1 - vb / pkb)
    tt = [turn[t] for t in range(len(turn)) if (lo is None or t >= lo) and (hi is None or t < hi) and isnum(turn[t])] if turn else []
    return {"n_weeks": len(r), "total_return": tot, "cagr": cagr, "vol_ann": sd * math.sqrt(ann) if sd else None,
            "sharpe": (mean(r) / sd * math.sqrt(ann)) if sd else None, "max_drawdown": mdd,
            "bench_total_return": totb, "bench_cagr": cagrb, "bench_max_drawdown": mddb,
            "active_ann": mean(act) * ann, "info_ratio": (mean(act) / sa * math.sqrt(ann)) if sa else None,
            "avg_weekly_trades": mean(tt) if tt else None,
            "avg_turnover_oneway_ann": (mean(tt) * ann / 2.0) if tt else None}


# ------------------------------------------------------------------ rolling (chỉ dùng quan sát đã hoàn tất tại T)
def rolling_completed(series, h, W, minfrac=0.75, agg="mean"):
    """Tại thời điểm T chỉ dùng series[s] với s+h<=T (forward đã hoàn tất tại T), s thuộc (T-h-W, T-h]."""
    n = len(series)
    need = int(math.ceil(minfrac * W))
    out = [None] * n
    for T in range(n):
        hi = T - h
        lo = hi - W + 1
        if hi < 0:
            continue
        w = [series[s] for s in range(max(lo, 0), hi + 1) if isnum(series[s])]
        if len(w) >= need:
            out[T] = mean(w)
    return out


def rolling_ratio(num, den, h, W, minfrac=0.75):
    n = len(num)
    need = int(math.ceil(minfrac * W))
    out = [None] * n
    for T in range(n):
        hi = T - h
        lo = hi - W + 1
        if hi < 0:
            continue
        idx = [s for s in range(max(lo, 0), hi + 1) if isnum(den[s]) and den[s] > 0]
        if len(idx) >= need:
            d = sum(den[s] for s in idx)
            out[T] = sum(num[s] for s in idx) / d if d else None
    return out


# ------------------------------------------------------------------ regime (chỉ thông tin <= t)
def regime_tags(vn_ret, vn_vol, complete):
    P = PARAMS["regime"]
    n = len(vn_ret)
    lvl = [None] * n
    v = None
    for t in range(n):
        if isnum(vn_ret[t]) and complete[t]:
            v = (v or 1.0) * (1 + vn_ret[t])
            lvl[t] = v
        elif v is not None and complete[t]:
            lvl[t] = None
    trend, vol, liq, recov = [None] * n, [None] * n, [None] * n, [None] * n
    rv = [None] * n
    vw = P["vol_window"]
    for t in range(n):
        w = [vn_ret[s] for s in range(t - vw + 1, t + 1) if s >= 0 and isnum(vn_ret[s]) and complete[s]]
        rv[t] = std(w) if len(w) >= vw else None
    for t in range(n):
        if not complete[t] or lvl[t] is None:
            continue
        if t >= 26 and isnum(lvl[t - 26]):
            r26 = lvl[t] / lvl[t - 26] - 1
            trend[t] = "bull" if r26 >= P["bull_26w"] else ("bear" if r26 <= P["bear_26w"] else "sideways")
        # vol: so với trung vị mở rộng của chính rv đến t
        if isnum(rv[t]):
            hist = [x for x in rv[:t + 1] if isnum(x)]
            if len(hist) >= P["min_hist"]:
                vol[t] = "high_vol" if rv[t] > median(hist) else "low_vol"
        # thanh khoản: khối lượng VN-Index TB 13W so với trung vị 52W trước đó
        if vn_vol is not None and t >= P["liq_long"]:
            sh = [vn_vol[s] for s in range(t - P["liq_short"] + 1, t + 1) if isnum(vn_vol[s])]
            lg = [vn_vol[s] for s in range(t - P["liq_long"] + 1, t + 1) if isnum(vn_vol[s])]
            if len(sh) >= P["liq_short"] and len(lg) >= P["min_hist"] // 2:
                liq[t] = "high_liq" if mean(sh) > median(lg) else "low_liq"
        # phục hồi sau drawdown lớn: trong 52 tuần qua đã có drawdown <= -15% và 13W gần nhất > 0, còn dưới đỉnh
        if t >= 52:
            seg = [lvl[s] for s in range(t - 52, t + 1) if isnum(lvl[s])]
            if len(seg) >= 40 and t >= 13 and isnum(lvl[t - 13]):
                pk, mdd = seg[0], 0.0
                for x in seg:
                    pk = max(pk, x)
                    mdd = min(mdd, x / pk - 1)
                recov[t] = "recovery" if (mdd <= P["dd_recovery"] and lvl[t] > lvl[t - 13] and lvl[t] < pk) else "other"
    return {"trend": trend, "vol": vol, "liq": liq, "recovery": recov}


# ------------------------------------------------------------------ nạp dữ liệu
def load_inputs():
    S = json.load(open(SRC_STRENGTH, encoding="utf-8"))
    I = json.load(open(SRC_IDX, encoding="utf-8"))
    vn_vol = None
    try:
        W = json.load(open(SRC_WEEKLY, encoding="utf-8"))
        vn_vol = (W.get("benchmark") or {}).get("VNINDEX", {}).get("vol")
    except Exception:
        vn_vol = None
    return S, I, vn_vol


def build_candidates(S, keys, NW, complete, min_n):
    """Trả (cands, common_mask). cands: id -> {sector: [score|None]*NW} đã giới hạn trên tuần chung."""
    raw = {}
    for cid, mat in S["pct_grid"].items():
        raw[cid] = {k: list(mat[k]) for k in keys}
    pidx = {}
    for cid in raw:
        m, sm = cid.split("_", 1)
        pidx[cid] = (m, sm)
    ex13 = S["series"]["ex_13w"]
    raw[BASELINE_ID] = {k: [ex13[k][t] if complete[t] else None for t in range(NW)] for k in keys}
    mask = [bool(complete[t]) for t in range(NW)]
    for cid, mat in raw.items():
        for t in range(NW):
            if mask[t] and sum(1 for k in keys if isnum(mat[k][t])) < min_n:
                mask[t] = False
    cands = {cid: {k: [mat[k][t] if mask[t] else None for t in range(NW)] for k in keys} for cid, mat in raw.items()}
    meta = []
    for cid in cands:
        if cid == BASELINE_ID:
            meta.append({"id": cid, "model": "SIMPLE", "smoothing": "raw", "kind": "baseline",
                         "label": "Simple momentum: excess return 13W thô so VN-Index (xếp hạng trực tiếp)",
                         "complexity": 0})
        else:
            m, sm = pidx[cid]
            meta.append({"id": cid, "model": m, "smoothing": sm, "kind": "composite",
                         "label": "Model %s, %s" % (MODEL_LABEL[m], SMOOTH_LABEL.get(sm, sm)),
                         "complexity": MODEL_RANK[m] * 10 + (0 if sm == "raw" else 1)})
    meta.sort(key=lambda d: (d["complexity"], d["id"]))
    return cands, mask, meta


# ------------------------------------------------------------------ lõi tính theo candidate
def compute_candidate(cid, score, fw, keys, NW, mask, horizons, min_n, G):
    """Với mỗi horizon h tính theo tuần: IC, spread, win/n theo nhóm, mean excess theo nhóm, danh sách obs."""
    groups = [None] * NW
    for t in range(NW):
        if not mask[t]:
            continue
        sc = {k: score[k][t] for k in keys if isnum(score[k][t])}
        groups[t] = assign_groups(sc, G, min_n)
    res = {"groups": groups, "h": {}}
    for h in horizons:
        ex, dd = fw[h]["ex"], fw[h]["mdd"]
        ic = [None] * NW
        spr = [None] * NW
        gx = [[None] * NW for _ in range(G + 1)]        # danh sách excess theo (nhóm, tuần)
        gd = [[None] * NW for _ in range(G + 1)]
        for t in range(NW):
            gp = groups[t]
            if gp is None:
                continue
            ks = [k for k in gp if isnum(ex[k][t])]
            if len(ks) >= min_n:
                ic[t] = spearman([score[k][t] for k in ks], [ex[k][t] for k in ks])
            for g in range(1, G + 1):
                mem = [k for k in gp if gp[k] == g and isnum(ex[k][t])]
                if mem:
                    gx[g][t] = [ex[k][t] for k in mem]
                    gd[g][t] = [dd[k][t] for k in mem]
            if gx[G][t] and gx[1][t]:
                spr[t] = mean(gx[G][t]) - mean(gx[1][t])
        res["h"][h] = {"ic": ic, "spread": spr, "gx": gx, "gd": gd}
    return res


def seg_filter(h, lo, hi_excl, NW):
    """Tập t hợp lệ của một đoạn [lo, hi_excl) có purge: forward kết thúc t+h < hi_excl."""
    return set(t for t in range(max(lo, 0), min(hi_excl, NW)) if t + h < hi_excl)


def sel_stat(arr, tset):
    v = [arr[t] for t in sorted(tset) if isnum(arr[t])]
    return mean(v) if v else None


def qstats(cres, h, tset, G=5):
    gx, gd = cres["h"][h]["gx"], cres["h"][h]["gd"]
    out = {"groups": {}}
    gm = {}
    for g in range(1, G + 1):
        wk = [mean(gx[g][t]) for t in sorted(tset) if gx[g][t]]
        obs = [x for t in sorted(tset) if gx[g][t] for x in gx[g][t]]
        dds = [x for t in sorted(tset) if gd[g][t] for x in gd[g][t]]
        if not obs:
            out["groups"]["Q%d" % g] = {"n_obs": 0}
            continue
        down = [min(x, 0.0) for x in obs]
        out["groups"]["Q%d" % g] = round_dict({
            "n_obs": len(obs), "n_weeks": len(wk), "mean_excess": mean(wk), "median_excess": median(obs),
            "win_rate": sum(1 for x in obs if x > 0) / len(obs), "dispersion": std(obs),
            "downside_dev": math.sqrt(mean([x * x for x in down])), "p10_excess": quantile(obs, 0.10),
            "mean_fwd_mdd": mean(dds)})
        gm[g] = mean(wk)
    if len(gm) == G:
        out["monotonic_rho"] = rnd(spearman(list(range(1, G + 1)), [gm[g] for g in range(1, G + 1)]), 3)
        out["strictly_increasing"] = all(gm[g] < gm[g + 1] for g in range(1, G))
    else:
        out["monotonic_rho"], out["strictly_increasing"] = None, None
    spr = cres["h"][h]["spread"]
    out["top_minus_bottom"] = round_dict({"mean": mean([spr[t] for t in sorted(tset) if isnum(spr[t])]),
                                          "n_weeks": sum(1 for t in tset if isnum(spr[t])),
                                          "share_positive": (lambda v: (sum(1 for a in v if a > 0) / len(v)) if v else None)(
                                              [spr[t] for t in sorted(tset) if isnum(spr[t])])})
    return out


def ic_block(cres, h, tset, cid, tag, boot=True):
    arr = cres["h"][h]["ic"]
    x = [arr[t] if t in tset else None for t in range(len(arr))]
    st = series_stats(x, h, boot, (cid, h, tag, "ic"))
    sp = cres["h"][h]["spread"]
    xs = [sp[t] if t in tset else None for t in range(len(sp))]
    ss = series_stats(xs, h, boot, (cid, h, tag, "spr"))
    return {"ic": round_dict(st), "spread": round_dict(ss)}


# ------------------------------------------------------------------ chính
def main(verbose=True):
    S, I, vn_vol = load_inputs()
    return build(S, I, vn_vol, verbose)


def build(S, I, vn_vol=None, verbose=False, write=True):
    P = PARAMS
    G = P["n_groups"]
    min_n = P["min_sectors"]
    weeks = S["weeks"]
    NW = len(weeks)
    complete = [bool(x) for x in S["week_complete"]]
    last_c = max(t for t in range(NW) if complete[t])
    keys = [s["key"] for s in S["sectors"]]
    horizons = P["horizons"]
    pidx = "ret_" + S["config"]["primary_index"]
    sec_ret = {k: [r if complete[t] else None for t, r in enumerate(I["series"][pidx][k])] for k in keys}
    bench = [r if complete[t] else None for t, r in enumerate(I["benchmark"]["vnindex_ret"])]

    # benchmark EW toàn bộ ngành (cùng chỉ số primary)
    bench_ew = []
    for t in range(NW):
        xs = [sec_ret[k][t] for k in keys if isnum(sec_ret[k][t])]
        bench_ew.append(sum(xs) / len(xs) if (complete[t] and len(xs) >= min_n) else None)

    # ---- forward returns
    fw = {}
    for h in horizons:
        ab, ex, dd, fl = {}, {}, {}, {}
        for k in keys:
            ab[k], ex[k], dd[k], fl[k] = forward_returns(sec_ret[k], bench, complete, h)
        fw[h] = {"abs": ab, "ex": ex, "mdd": dd, "flag": fl}
    # bảo đảm không có forward cho kỳ chưa hoàn tất
    for h in horizons:
        for k in keys:
            for t in range(NW):
                if fw[h]["ex"][k][t] is not None:
                    assert t + h <= last_c

    cands, mask, meta = build_candidates(S, keys, NW, complete, min_n)
    global CURRENT_ID
    CURRENT_ID, cur_warn = resolve_current_id(S["config"], set(cands))
    if cur_warn:
        print("CANH BAO:", cur_warn)
    R = [t for t in range(NW) if mask[t]]
    r0, rN = R[0], R[-1]
    if verbose:
        print("tuan xep hang chung:", weeks[r0], "->", weeks[rN], "n=", len(R))

    cres = {cid: compute_candidate(cid, cands[cid], fw, keys, NW, mask, horizons, min_n, G) for cid in cands}
    if verbose:
        print("candidate xong:", len(cres))

    # ---- chia đoạn
    ER = P["embargo_weeks"]
    dev_end = r0 + int(len(R) * P["dev_fraction"])                 # test: [dev_end+embargo, hết)
    test_lo = dev_end + ER
    folds = []
    vs = r0 + P["min_train_weeks"] + ER
    while vs + P["val_block_weeks"] // 2 <= dev_end:
        ve = min(vs + P["val_block_weeks"], dev_end)
        folds.append({"train": [r0, vs - ER], "val": [vs, ve]})
        vs += P["val_block_weeks"]
    folds = [f for f in folds if f["val"][1] - f["val"][0] >= P["val_block_weeks"] // 2]
    splits = {"first_ranked_week": weeks[r0], "last_ranked_week": weeks[rN], "n_ranked_weeks": len(R),
              "dev": {"from": weeks[r0], "to": weeks[dev_end - 1]},
              "test": {"from": weeks[min(test_lo, NW - 1)], "to": weeks[rN], "n_weeks": rN - test_lo + 1},
              "embargo_weeks": ER, "purge_rule": "quan sát t chỉ dùng nếu t+h < ranh giới đoạn kế tiếp (forward không chạm đoạn sau)",
              "walk_forward": "expanding; train tối thiểu %dW; validation mỗi fold %dW; model KHÔNG có tham số fit -> 'train' dùng để chọn ứng viên theo quy tắc, validation đo ngoài mẫu" % (P["min_train_weeks"], P["val_block_weeks"]),
              "n_folds": len(folds)}

    sel_h = P["sel_horizons"]

    def score_on(cid, lo, hi, hs=sel_h):
        vals = []
        for h in hs:
            v = sel_stat(cres[cid]["h"][h]["ic"], seg_filter(h, lo, hi, NW))
            if v is not None:
                vals.append(v)
        return mean(vals) if len(vals) == len(hs) else None

    # ---- walk-forward trong dev: mọi kết quả được lưu
    fold_rows = []
    for fi, f in enumerate(folds):
        tr_lo, tr_hi = f["train"]
        va_lo, va_hi = f["val"]
        row = {"fold": fi + 1, "train": [weeks[tr_lo], weeks[tr_hi - 1]], "val": [weeks[va_lo], weeks[min(va_hi, NW) - 1]],
               "scores": {}}
        for cid in cands:
            tr = score_on(cid, tr_lo, tr_hi)
            va = score_on(cid, va_lo, va_hi)
            row["scores"][cid] = {"train": rnd(tr), "val": rnd(va)}
        okc = [c for c in cands if row["scores"][c]["train"] is not None and row["scores"][c]["val"] is not None]
        best_tr = max(okc, key=lambda c: row["scores"][c]["train"]) if okc else None
        row["selected_by_train"] = best_tr   # mô hình không fit: chỉ là ứng viên IC train cao nhất, KHÔNG mang thông tin chọn tham số
        row["selected_val_ic"] = row["scores"][best_tr]["val"] if best_tr else None
        row["baseline_val_ic"] = row["scores"][BASELINE_ID]["val"]
        row["current_default_val_ic"] = row["scores"][CURRENT_ID]["val"]
        fold_rows.append(row)

    # ---- chọn theo validation (dev) với quy tắc 1-SE ưu tiên đơn giản
    cand_val = {}
    for cid in cands:
        vals = [r["scores"][cid]["val"] for r in fold_rows if r["scores"][cid]["val"] is not None]
        cand_val[cid] = {"n_folds": len(vals), "mean_val_ic": mean(vals), "se": (std(vals) / math.sqrt(len(vals))) if len(vals) > 1 else None,
                         "pct_folds_positive": (sum(1 for v in vals if v > 0) / len(vals)) if vals else None}
    ok = [c for c in cand_val if cand_val[c]["mean_val_ic"] is not None]
    best_all = max(ok, key=lambda c: cand_val[c]["mean_val_ic"])
    se_best = cand_val[best_all]["se"] or 0.0
    thr = cand_val[best_all]["mean_val_ic"] - se_best
    cmeta = {m["id"]: m for m in meta}

    def one_se_choice(pool):
        best = max(pool, key=lambda c: cand_val[c]["mean_val_ic"])
        thr_ = cand_val[best]["mean_val_ic"] - (cand_val[best]["se"] or 0.0)
        within = [c for c in pool if cand_val[c]["mean_val_ic"] >= thr_]
        within.sort(key=lambda c: (cmeta[c]["complexity"], -cand_val[c]["mean_val_ic"]))
        return best, within[0], within, thr_

    best_all, chosen_all, within_all, thr_all = one_se_choice(ok)
    eng = [c for c in ok if c != BASELINE_ID]
    best_eng, chosen_eng, within_eng, thr_eng = one_se_choice(eng)

    def paired(c, ref):
        d = [r["scores"][c]["val"] - r["scores"][ref]["val"] for r in fold_rows
             if r["scores"][c]["val"] is not None and r["scores"][ref]["val"] is not None]
        if len(d) < 3:
            return None
        sd_ = std(d)
        se_ = sd_ / math.sqrt(len(d)) if sd_ else None
        return {"n_folds": len(d), "mean_diff": mean(d), "se_paired": se_, "t_paired": (mean(d) / se_) if se_ else None}
    paired_val = {"vs_reference": BASELINE_ID,
                  "note": "hiệu IC validation ghép cặp theo fold (ứng viên - tham chiếu); SE ghép cặp loại phương sai chung giữa fold, nhỏ hơn nhiều SE không ghép cặp của quy tắc 1-SE; mô tả, không hiệu chỉnh đa kiểm định",
                  "by_candidate": {c: round_dict(paired(c, BASELINE_ID) or {}) for c in ok if c != BASELINE_ID}}
    cur_model = CURRENT_ID.split("_")[0]
    cur_ref = "%s_%s" % ("B" if cur_model != "B" else "A", CURRENT_ID.split("_")[1])
    pv_cur_vs_b = paired(CURRENT_ID, cur_ref) if CURRENT_ID in cands and cur_ref in cands and CURRENT_ID != cur_ref else None

    # ---- đầy đủ: toàn mẫu / dev / test cho mọi candidate
    full_t = lambda h: seg_filter(h, r0, rN + 1, NW)
    dev_t = lambda h: seg_filter(h, r0, dev_end, NW)
    test_t = lambda h: set(t for t in range(test_lo, rN + 1) if t + h <= last_c)

    comparison, quint = {}, {}
    pvals = {}
    for cid in cands:
        comparison[cid] = {}
        for h in horizons:
            blk = ic_block(cres[cid], h, full_t(h), cid, "full", True)
            comparison[cid][str(h)] = {"full": blk}
            pvals[(cid, h)] = blk["ic"]["hac_p"]
    hp = holm(pvals)
    for (cid, h), p in hp.items():
        comparison[cid][str(h)]["full"]["ic"]["hac_p_holm"] = rnd(p)
    for cid in cands:
        for h in horizons:
            comparison[cid][str(h)]["dev"] = ic_block(cres[cid], h, dev_t(h), cid, "dev", False)
            comparison[cid][str(h)]["test"] = ic_block(cres[cid], h, test_t(h), cid, "test", True)
        quint[cid] = {str(h): {"full": qstats(cres[cid], h, full_t(h)), "test": qstats(cres[cid], h, test_t(h))} for h in horizons}
    if verbose:
        print("so sanh/quintile xong")

    # ---- ổn định thứ hạng (Spearman p_t vs p_{t-1}) + kích thước nhóm
    stab = {}
    for cid in cands:
        v = []
        for t in R:
            if t >= 1 and mask[t - 1]:
                ks = [k for k in keys if isnum(cands[cid][k][t]) and isnum(cands[cid][k][t - 1])]
                if len(ks) >= min_n:
                    c = spearman([cands[cid][k][t] for k in ks], [cands[cid][k][t - 1] for k in ks])
                    if c is not None:
                        v.append(c)
        stab[cid] = rnd(mean(v), 4)

    # ---- danh mục (weekly rebalance) cho mọi candidate; series đầy đủ chỉ cho 3 model chủ chốt
    cost_unit = (P["fee_round_trip"] + P["slippage_round_trip"]) / 2.0
    perf = {}
    port = {}
    for cid in cands:
        gr = cres[cid]["groups"]
        pr = {}
        for g in range(1, G + 1):
            pr[g] = run_portfolio(gr, sec_ret, bench, complete, g, cost_unit, 1, r0, last_c)
        port[cid] = pr
    # (sec_ret là dict theo ngành: run_portfolio dùng ret[k][s])
    perf_rows = {}
    for cid in cands:
        rows = {}
        for g in range(1, G + 1):
            p = port[cid][g]
            rows["Q%d" % g] = {"gross": round_dict(perf_stats(p["gross"], bench, p["turnover"], P["ann"], r0, NW)),
                               "net": round_dict(perf_stats(p["net"], bench, p["turnover"], P["ann"], r0, NW))}
        ls_g = [(port[cid][G]["gross"][t] - port[cid][1]["gross"][t]) if isnum(port[cid][G]["gross"][t]) and isnum(port[cid][1]["gross"][t]) else None for t in range(NW)]
        ls_n = [(port[cid][G]["net"][t] - port[cid][1]["net"][t]) if isnum(port[cid][G]["net"][t]) and isnum(port[cid][1]["net"][t]) else None for t in range(NW)]
        zero = [0.0] * NW
        rows["vs_ew_universe"] = {
            "note": "Q5 net so với benchmark EW toàn bộ ngành (cùng chỉ số primary); các trường bench_* trong khối này là của EW, không phải VN-Index",
            "full": round_dict(perf_stats(port[cid][G]["net"], bench_ew, port[cid][G]["turnover"], P["ann"], r0, NW)),
            "dev": round_dict(perf_stats(port[cid][G]["net"], bench_ew, port[cid][G]["turnover"], P["ann"], r0, dev_end)),
            "test": round_dict(perf_stats(port[cid][G]["net"], bench_ew, port[cid][G]["turnover"], P["ann"], test_lo, NW))}
        rows["Q5_minus_Q1"] = {"gross": round_dict(perf_stats(ls_g, zero, None, P["ann"], r0, NW)),
                               "net": round_dict(perf_stats(ls_n, zero, None, P["ann"], r0, NW)),
                               "note": "diagnostic: hiệu số return tuần Q5-Q1 (không phải chiến lược khả thi do bán khống ngành)"}
        # đoạn dev / test
        rows["by_segment"] = {
            "dev": {"Q5_net": round_dict(perf_stats(port[cid][G]["net"], bench, port[cid][G]["turnover"], P["ann"], r0, dev_end)),
                    "Q1_net": round_dict(perf_stats(port[cid][1]["net"], bench, port[cid][1]["turnover"], P["ann"], r0, dev_end))},
            "test": {"Q5_net": round_dict(perf_stats(port[cid][G]["net"], bench, port[cid][G]["turnover"], P["ann"], test_lo, NW)),
                     "Q1_net": round_dict(perf_stats(port[cid][1]["net"], bench, port[cid][1]["turnover"], P["ann"], test_lo, NW))}}
        perf_rows[cid] = rows
        perf[cid] = ls_n
    if verbose:
        print("danh muc xong")

    # ---- recommendation
    recommended_id = chosen_eng
    simple_pref = chosen_all == BASELINE_ID
    rec_meta = cmeta[recommended_id]

    # trading có được đưa vào composite chính thức? so C vs B (cùng smoothing) trên walk-forward dev folds + test
    tr_eval = {}
    for sm in ("raw", "ema2", "ema3", "ema4", "ema6"):
        cB, cC = "B_" + sm, "C_" + sm
        dif_f = []
        for r in fold_rows:
            a, b = r["scores"][cC]["val"], r["scores"][cB]["val"]
            if a is not None and b is not None:
                dif_f.append(a - b)
        dev_diff = {h: [(cres[cC]["h"][h]["ic"][t] - cres[cB]["h"][h]["ic"][t]) if isnum(cres[cC]["h"][h]["ic"][t]) and isnum(cres[cB]["h"][h]["ic"][t]) else None for t in range(NW)] for h in sel_h}
        dd = {}
        for h in sel_h:
            x = [dev_diff[h][t] if t in dev_t(h) else None for t in range(NW)]
            st = series_stats(x, h, True, (cB, cC, h, "tr"))
            dd[str(h)] = round_dict(st)
            xt = [dev_diff[h][t] if t in test_t(h) else None for t in range(NW)]
            dd[str(h) + "_test"] = round_dict(series_stats(xt, h, False, (cB, cC, h, "trt")))
        tr_eval[sm] = {"fold_mean_diff_C_minus_B": rnd(mean(dif_f)), "pct_folds_C_better": (sum(1 for a in dif_f if a > 0) / len(dif_f)) if dif_f else None,
                       "n_folds": len(dif_f), "paired_ic_diff": dd}
    # quy tắc: Trading vào composite chính thức nếu cải thiện ổn định: >=60% fold dev C>B VÀ trung bình dương VÀ CI bootstrap ΔIC (h=13, dev) loại trừ 0
    sm_r = rec_meta["smoothing"]
    tev = tr_eval[sm_r]
    trading_ok = bool(tev["pct_folds_C_better"] is not None and tev["pct_folds_C_better"] >= 0.6
                      and (tev["fold_mean_diff_C_minus_B"] or 0) > 0
                      and isnum(tev["paired_ic_diff"]["13"]["boot_ci_lo"]) and tev["paired_ic_diff"]["13"]["boot_ci_lo"] > 0)

    # ---- chi tiết 3 model chủ chốt
    key_ids = []
    for c in (recommended_id, CURRENT_ID, BASELINE_ID):
        if c not in key_ids:
            key_ids.append(c)

    nav_bench = nav_from([bench[t] if t > r0 else None for t in range(NW)])
    nav_ew = nav_from([bench_ew[t] if t > r0 else None for t in range(NW)])
    cum = {"weeks": weeks[r0:last_c + 1], "base": 100,
           "benchmark_vnindex": [rnd(v, 2) for v in nav_bench[r0:last_c + 1]],
           "benchmark_ew_universe": [rnd(v, 2) for v in nav_ew[r0:last_c + 1]],
           "benchmark_ew_universe_label": "EW %d ngành (cùng chỉ số primary)" % len(keys), "models": {}}
    rolling, regimes = {}, {}
    tags = regime_tags(I["benchmark"]["vnindex_ret"], vn_vol, complete)
    cost_sens = [(0.0, 0.0), (0.002, 0.0), (0.003, 0.001), (0.006, 0.002)]
    for cid in key_ids:
        mdl = {"groups": {}}
        for g in range(1, G + 1):
            p = port[cid][g]
            ng, nn = nav_from(p["gross"]), nav_from(p["net"])
            mdl["groups"]["Q%d" % g] = {"gross": [rnd(v, 2) for v in ng[r0:last_c + 1]], "net": [rnd(v, 2) for v in nn[r0:last_c + 1]],
                                        "turnover": [rnd(v, 3) for v in p["turnover"][r0:last_c + 1]]}
        p5 = port[cid][G]
        mdl["drawdown"] = {"Q5_net": [rnd(v, 4) for v in drawdown_from(nav_from(p5["net"]))[r0:last_c + 1]],
                           "Q5_gross": [rnd(v, 4) for v in drawdown_from(nav_from(p5["gross"]))[r0:last_c + 1]],
                           "Q1_net": [rnd(v, 4) for v in drawdown_from(nav_from(port[cid][1]["net"]))[r0:last_c + 1]],
                           "benchmark": [rnd(v, 4) for v in drawdown_from(nav_bench)[r0:last_c + 1]]}
        # độ nhạy chi phí & tần suất rebalance cho Q5
        sens = []
        for fee, slip in cost_sens:
            pp = run_portfolio(cres[cid]["groups"], sec_ret, bench, complete, G, (fee + slip) / 2.0, 1, r0, last_c)
            sens.append({"cost_round_trip": rnd(fee + slip, 4), "rebalance_weeks": 1,
                         "Q5_net": round_dict(perf_stats(pp["net"], bench, pp["turnover"], P["ann"], r0, NW))})
        for k_rb in (4, 13):
            pp = run_portfolio(cres[cid]["groups"], sec_ret, bench, complete, G, cost_unit, k_rb, r0, last_c)
            sens.append({"cost_round_trip": rnd(P["fee_round_trip"] + P["slippage_round_trip"], 4), "rebalance_weeks": k_rb,
                         "Q5_net": round_dict(perf_stats(pp["net"], bench, pp["turnover"], P["ann"], r0, NW))})
        ppl = run_portfolio(cres[cid]["groups"], sec_ret, bench, complete, G, cost_unit, 1, r0, last_c, lag=1)
        sens.append({"cost_round_trip": rnd(P["fee_round_trip"] + P["slippage_round_trip"], 4), "rebalance_weeks": 1, "execution_lag_weeks": 1,
                     "Q5_net": round_dict(perf_stats(ppl["net"], bench, ppl["turnover"], P["ann"], r0, NW))})
        mdl["sensitivity_Q5"] = sens
        # độ nhạy trễ thực hiện cho IC (entry sau 1 tuần): forward h tuần bắt đầu từ t+2
        lagic = {}
        for h in (4, 13):
            ex_lag = {k: [fw[h]["ex"][k][t + 1] if t + 1 < NW else None for t in range(NW)] for k in keys}
            ic_l = []
            for t in range(NW):
                if not mask[t]:
                    ic_l.append(None)
                    continue
                ks = [k for k in keys if isnum(cands[cid][k][t]) and isnum(ex_lag[k][t])]
                ic_l.append(spearman([cands[cid][k][t] for k in ks], [ex_lag[k][t] for k in ks]) if len(ks) >= min_n else None)
            lagic[str(h)] = round_dict(series_stats(ic_l, h, False, (cid, h, "lag")))
        mdl["ic_lag1_sensitivity"] = lagic
        cum["models"][cid] = mdl

        # rolling
        rr = {}
        for h in (4, 13):
            rr[str(h)] = {}
            icarr, sp = cres[cid]["h"][h]["ic"], cres[cid]["h"][h]["spread"]
            win5 = [None] * NW
            n5 = [None] * NW
            win1 = [None] * NW
            n1 = [None] * NW
            for t in range(NW):
                x5 = cres[cid]["h"][h]["gx"][G][t]
                x1 = cres[cid]["h"][h]["gx"][1][t]
                if x5:
                    n5[t] = len(x5)
                    win5[t] = sum(1 for a in x5 if a > 0)
                if x1:
                    n1[t] = len(x1)
                    win1[t] = sum(1 for a in x1 if a > 0)
            for W in P["rolling_windows"]:
                rr[str(h)][str(W)] = {
                    "rank_ic": [rnd(v, 4) for v in rolling_completed(icarr, h, W, P["rolling_min_frac"])],
                    "top_bottom_spread": [rnd(v, 5) for v in rolling_completed(sp, h, W, P["rolling_min_frac"])],
                    "win_rate_Q5": [rnd(v, 4) for v in rolling_ratio(win5, n5, h, W, P["rolling_min_frac"])],
                    "win_rate_Q1": [rnd(v, 4) for v in rolling_ratio(win1, n1, h, W, P["rolling_min_frac"])]}
        rolling[cid] = rr

        # regime
        rg = {}
        for dim in ("trend", "vol", "liq", "recovery"):
            rg[dim] = {}
            labels = sorted(set(x for x in tags[dim] if x))
            for lab in labels:
                rg[dim][lab] = {}
                for h in (4, 13):
                    ts = set(t for t in range(NW) if mask[t] and tags[dim][t] == lab)
                    ic_ = [cres[cid]["h"][h]["ic"][t] for t in sorted(ts) if isnum(cres[cid]["h"][h]["ic"][t])]
                    sp_ = [cres[cid]["h"][h]["spread"][t] for t in sorted(ts) if isnum(cres[cid]["h"][h]["spread"][t])]
                    neff = max(len(ic_) / float(h), 1.0)
                    sdv = std(ic_)
                    rg[dim][lab][str(h)] = round_dict({
                        "n_weeks": len(ic_), "mean_ic": mean(ic_), "t_approx_neff": (mean(ic_) / (sdv / math.sqrt(neff))) if ic_ and sdv else None,
                        "pct_ic_positive": (sum(1 for a in ic_ if a > 0) / len(ic_)) if ic_ else None,
                        "mean_top_bottom_spread": mean(sp_)})
        regimes[cid] = rg

    # ---- forward dataset riêng (không engine nào đọc)
    fwd_doc = {"schema": "si-strength-forward/1", "methodology_version": METHODOLOGY_VERSION,
               "generated": datetime.datetime.now().astimezone().strftime("%Y-%m-%dT%H:%M:%S%z"),
               "data_as_of": S["data_as_of"], "last_complete_week": S["last_complete_week"],
               "warning": "DỮ LIỆU TƯƠNG LAI SO VỚI TÍN HIỆU: chỉ dùng cho backtest/kiểm định. Engine tính điểm (build_sector_strength.py) KHÔNG được đọc file này.",
               "timing": "tín hiệu cuối tuần t; giá thực hiện giả định = đóng cửa tuần t; forward h = tích lũy return tuần t+1..t+h; null nếu thiếu/chưa hoàn tất",
               "horizons": horizons, "weeks": weeks, "sectors": S["sectors"], "primary_index": S["config"]["primary_index"],
               "benchmark": "VN-Index price return (index-variants.benchmark.vnindex_ret)",
               "definitions": {"abs": "tích lũy (1+r)-1 của chỉ số ngành", "excess": "abs ngành - abs VN-Index cùng kỳ",
                               "mdd": "max drawdown của đường tích lũy ngành trong kỳ forward (dương, 0.1 = -10%)", "outperform": "1 nếu excess>0"},
               "fields": {str(h): {f: {k: [rnd(v, 5) if f != "outperf" else v for v in (fw[h]["flag" if f == "outperf" else f][k])] for k in keys}
                                   for f in ("abs", "ex", "mdd", "outperf")} for h in horizons}}
    # đổi tên 'ex' -> 'excess'
    for h in horizons:
        fwd_doc["fields"][str(h)]["excess"] = fwd_doc["fields"][str(h)].pop("ex")

    # ---- kết luận trung thực (tự sinh từ số)
    def g(cid, h, seg="full", f="ic", k="mean"):
        return comparison[cid][str(h)][seg][f][k]

    def fmt(x, nd=3):
        return "n/a" if x is None else ("%.*f" % (nd, x)).replace(".", ",")

    concl = []
    sig_cnt = []
    for cid in cands:
        for h in horizons:
            if isnum(comparison[cid][str(h)]["full"]["ic"].get("hac_p_holm")) and comparison[cid][str(h)]["full"]["ic"]["hac_p_holm"] < 0.05:
                sig_cnt.append((cid, h))
    cid_o = recommended_id
    concl.append("Khuyến nghị theo validation (không dùng OOS): model %s, %s; quy tắc 1-SE ưu tiên đơn giản trên %d fold walk-forward (điểm = rank IC trung bình h=4 và 13). Đây là khuyến nghị tạm thời, chưa tự áp vào engine."
                 % (rec_meta["model"], SMOOTH_LABEL[rec_meta["smoothing"]], len(folds)))
    concl.append("Rank IC toàn mẫu của %s: h=4 %s (t HAC %s), h=13 %s (t HAC %s), h=26 %s (t HAC %s)."
                 % (cid_o, fmt(g(cid_o, 4)), fmt(g(cid_o, 4, k="hac_t"), 2), fmt(g(cid_o, 13)), fmt(g(cid_o, 13, k="hac_t"), 2),
                    fmt(g(cid_o, 26)), fmt(g(cid_o, 26, k="hac_t"), 2)))
    sig = [(c, h) for c, h in sig_cnt]
    if sig:
        concl.append("Sau hiệu chỉnh Holm (%d kiểm định ứng viên x horizon), %d tổ hợp có p<0,05: %s."
                     % (len(cands) * len(horizons), len(sig), ", ".join("%s/h%d" % (c, h) for c, h in sig[:8])))
    else:
        concl.append("Sau hiệu chỉnh Holm cho %d kiểm định, KHÔNG có tổ hợp nào đạt p<0,05: bằng chứng dự báo của điểm sức mạnh không có ý nghĩa thống kê sau khi tính multiple testing." % (len(cands) * len(horizons)))
    sp_o = quint[cid_o]["13"]["full"]["top_minus_bottom"]
    concl.append("Top-bottom (Q5-Q1) forward excess 13W trung bình %s (%s%% tuần dương); monotonic rho giữa nhóm và excess = %s."
                 % (fmt(sp_o["mean"], 4), fmt((sp_o["share_positive"] or 0) * 100, 0), fmt(quint[cid_o]["13"]["full"]["monotonic_rho"], 2)))
    q5n = perf_rows[cid_o]["Q5"]["net"]
    q5e = perf_rows[cid_o]["vs_ew_universe"]
    concl.append("Q5 net (phí+trượt giá %s%% khứ hồi, rebalance tuần): CAGR %s; benchmark chính EW %d ngành CAGR %s (Q5 hơn EW %s/năm, IR so EW %s); VN-Index price CAGR %s chỉ để tham khảo vì khác cấu trúc rổ (cap-weighted, price index) nên chênh so với VN-Index khuếch đại. Sharpe (rf=0) %s, MDD %s." % (
        fmt((P["fee_round_trip"] + P["slippage_round_trip"]) * 100, 1), fmt(q5n.get("cagr"), 3), len(keys), fmt(q5e["full"].get("bench_cagr"), 3),
        fmt(q5e["full"].get("active_ann"), 3), fmt(q5e["full"].get("info_ratio"), 2), fmt(q5n.get("bench_cagr"), 3),
        fmt(q5n.get("sharpe"), 2), fmt(q5n.get("max_drawdown"), 3)))
    simple_dev, rec_dev = cand_val[BASELINE_ID], cand_val[recommended_id]
    pv_rec = paired(recommended_id, BASELINE_ID) or {}
    concl.append("Quy tắc 1-SE dùng SE không ghép cặp (%s, %d/%d ứng viên trong 1-SE; bảo thủ vì gồm phương sai chung giữa fold). Ghép cặp theo fold: %s - Simple momentum = %s (SE cặp %s, t %s, %d fold)%s. Baseline Simple momentum (RS 13W thô) đạt validation IC %s so với %s của %s; %s."
                 % (fmt(cand_val[best_eng]["se"]), len(within_eng), len(eng), recommended_id, fmt(pv_rec.get("mean_diff")), fmt(pv_rec.get("se_paired")), fmt(pv_rec.get("t_paired"), 2), pv_rec.get("n_folds", 0),
                    ("; %s - %s = %s (SE cặp %s, t %s)" % (CURRENT_ID, cur_ref, fmt(pv_cur_vs_b["mean_diff"]), fmt(pv_cur_vs_b["se_paired"]), fmt(pv_cur_vs_b["t_paired"], 2))) if pv_cur_vs_b else "",
                    fmt(simple_dev["mean_val_ic"]), fmt(rec_dev["mean_val_ic"]), recommended_id,
                    "baseline không kém hơn trong 1-SE -> ưu tiên đơn giản (cờ simple_baseline_preferred); model phức tạp (B, C) không chứng minh được giá trị gia tăng" if simple_pref
                    else "model phức tạp vượt baseline ngoài 1-SE"))
    t4, t13 = g(cid_o, 4, "test"), g(cid_o, 13, "test")
    concl.append("Test OOS giữ kín (%s -> %s, %d tuần, báo một lần): IC %s h=4 %s, h=13 %s; baseline h=13 %s; %s (mặc định hiện tại theo strength.json) h=13 %s. %s"
                 % (splits["test"]["from"], splits["test"]["to"], splits["test"]["n_weeks"], cid_o, fmt(t4), fmt(t13), fmt(g(BASELINE_ID, 13, "test")),
                    CURRENT_ID, fmt(g(CURRENT_ID, 13, "test")),
                    "Test OOS KHÔNG xác nhận khả năng dự báo trong mẫu (IC <= 0)." if (isnum(t4) and isnum(t13) and t4 <= 0 and t13 <= 0)
                    else "Test OOS cùng dấu dương với dev."))
    q5t = perf_rows[cid_o]["by_segment"]["test"]["Q5_net"]
    q5te = perf_rows[cid_o]["vs_ew_universe"]["test"]
    concl.append("Danh mục Q5 net trong đoạn test OOS: tổng return %s so với EW %d ngành %s (benchmark chính) và VN-Index %s (tham khảo, khác cấu trúc rổ); Sharpe (rf=0) %s." % (
        fmt(q5t.get("total_return"), 3), len(keys), fmt(q5te.get("bench_total_return"), 3), fmt(q5t.get("bench_total_return"), 3), fmt(q5t.get("sharpe"), 2)))
    d13, t13s = g(cid_o, 13, "dev"), g(cid_o, 13, "test")
    concl.append("Tín hiệu không ổn định theo thời gian: IC h=13 của %s là %s ở đoạn dev (t HAC %s) nhưng %s ở đoạn test (t HAC %s); các p ngoài họ %d kiểm định IC (spread, đoạn, regime, độ nhạy) chỉ mang tính mô tả, p HAC là xấp xỉ chuẩn và nhạy lag."
                 % (cid_o, fmt(d13), fmt(g(cid_o, 13, "dev", k="hac_t"), 2), fmt(t13s), fmt(g(cid_o, 13, "test", k="hac_t"), 2), len(cands) * len(horizons)))
    concl.append("Trading Activity %s composite chính thức: C so với B (smoothing %s) tốt hơn ở %s%% fold validation, ΔIC trung bình %s; điều kiện (>=60%% fold, ΔIC trung bình > 0, CI bootstrap ΔIC h=13 > 0) %s."
                 % ("nên vào" if trading_ok else "KHÔNG nên đưa vào", SMOOTH_LABEL[sm_r],
                    fmt((tev["pct_folds_C_better"] or 0) * 100, 0), fmt(tev["fold_mean_diff_C_minus_B"], 4), "đạt" if trading_ok else "không đạt -> giữ làm indicator xác nhận riêng"))

    rec = {"official_model": rec_meta["model"], "smoothing": rec_meta["smoothing"], "candidate_id": recommended_id,
           "status": "recommended_by_validation_only", "basis": "quy tắc 1-SE trên validation walk-forward (dev), ưu tiên đơn giản; không dùng OOS test",
           "trading_in_composite": trading_ok, "simple_baseline_preferred": simple_pref,
           "best_validation_candidate": best_eng, "within_1se": within_eng, "best_among_all_incl_baseline": best_all, "chosen_among_all_incl_baseline": chosen_all,
           "validation_threshold": rnd(thr_eng), "current_default": CURRENT_ID, "current_default_source": "strength.json config: official_model=%s, smoothing_default=%s (%s)" % (S["config"].get("official_model"), S["config"].get("smoothing_default"), S["config"].get("official_model_status")), "current_default_warning": cur_warn,
           "choice_note": "official_model được chọn trong tập composite (A/B/C, không gồm baseline) theo 1-SE ưu tiên đơn giản: %s là đại diện đơn giản nhất trong nhóm composite. Khi tính cả baseline, quy tắc 1-SE chọn %s (cờ simple_baseline_preferred=%s): hiểu là đề xuất ưu tiên Simple momentum nếu muốn mô hình đơn giản nhất." % (recommended_id, chosen_all, str(simple_pref).lower()),
           "note": "Model là bộ trọng số cố định (không fit); kết luận có hiệu lực nếu kiểm định ý nghĩa thống kê (xem conclusion)."}

    doc = {"schema": "si-strength-backtest/1", "methodology_version": METHODOLOGY_VERSION,
           "generated": datetime.datetime.now().astimezone().strftime("%Y-%m-%dT%H:%M:%S%z"),
           "data_as_of": S["data_as_of"], "last_complete_week": S["last_complete_week"], "weeks": weeks,
           "params": {k: v for k, v in P.items()}, "cost_unit_per_traded_weight": cost_unit,
           "assumptions": [
               "Tín hiệu cuối tuần t, giá thực hiện = đóng cửa tuần t, forward h tuần = tuần t+1..t+h (độ nhạy: trễ 1 tuần xem ic_lag1_sensitivity).",
               "Return ngành = chỉ số primary (%s) từ index-variants; benchmark = VN-Index price return; excess = chênh lệch return tích lũy." % S["config"]["primary_index"],
               "Chi phí: phí 0,3% + trượt giá 0,1% khứ hồi (0,2% mỗi chiều trên phần trọng số giao dịch); sector index không phải sản phẩm giao dịch trực tiếp - chi phí thực của rổ cổ phiếu có thể cao hơn.",
               "Benchmark so sánh chính cho danh mục ngành là EW %d ngành (cùng chỉ số primary, cùng cấu trúc rổ); VN-Index là price index cap-weighted nên chênh CAGR so với VN-Index bị khuếch đại bởi khác biệt cấu trúc rổ, không chỉ do tín hiệu." % len(keys),
               "Sharpe tính với lãi suất phi rủi ro rf=0 (không trừ lãi suất). p HAC là xấp xỉ chuẩn, nhạy lag; p ngoài họ 80 kiểm định IC chỉ mang tính mô tả.",
               "Quintile Q5 = mạnh nhất; kích thước nhóm = floor(i*5/N): chênh tối đa 1 ngành, ngưỡng tối thiểu %d ngành/tuần." % min_n,
               "Không ràng buộc thanh khoản/sức chứa ở cấp danh mục; ngành đã lọc thanh khoản ở cấp chỉ số (ngưỡng ADTV 0,2 tỷ).",
               "Model A/B/C là trọng số cố định (không có tham số fit); walk-forward dùng để chọn ứng viên và đo ổn định, purge + embargo %d tuần." % ER],
           "horizons": horizons, "candidates": meta, "common_sample": {"first_week": weeks[r0], "last_week": weeks[rN], "n_weeks": len(R)},
           "group_sizes": {str(n): group_sizes(n) for n in sorted(set(len(g_) for g_ in (cres[CURRENT_ID]["groups"]) if g_))},
           "splits": splits, "walk_forward": {"folds": fold_rows, "candidate_validation": {c: round_dict(v) for c, v in cand_val.items()}, "paired_validation": paired_val,
                                                 "selected_by_train_note": "selected_by_train chỉ là ứng viên có IC train cao nhất theo quy tắc; mô hình không fit nên không mang thông tin chọn tham số"},
           "recommendation": rec, "trading_inclusion_test": tr_eval,
           "comparison": comparison, "quintiles": quint, "portfolio_stats": perf_rows, "rank_stability_lag1": stab,
           "key_models": key_ids, "cum_performance": cum, "rolling": rolling,
           "regime": {"definition": {"trend": "VN-Index 26W trailing: bull >= +10%, bear <= -10%, còn lại sideways",
                                     "vol": "độ lệch chuẩn return tuần 13W của VN-Index so với trung vị mở rộng đến t (cần >= 52 quan sát)",
                                     "liq": "khối lượng VN-Index TB 13W so với trung vị 52W (proxy thanh khoản; không có giá trị giao dịch VN-Index)",
                                     "recovery": "trong 52W qua có drawdown <= -15%, 13W gần nhất tăng, còn dưới đỉnh"},
                      "by_model": regimes},
           "multiple_testing": {"n_tests_ic_family": len(cands) * len(horizons), "method": "Holm trên p HAC toàn mẫu (ứng viên x horizon)",
                                "note": "Chỉ họ %d IC được hiệu chỉnh Holm; mọi p khác (spread, dev/test, regime, độ nhạy, Trading C-B) là mô tả, không hiệu chỉnh. p HAC theo xấp xỉ chuẩn, có thể lạc quan và nhạy lag; bootstrap là moving block (block >= max(h,8)). Ứng viên tương quan cao nên Holm bảo thủ." % (len(cands) * len(horizons))},
           "conclusion": concl,
           "limitations": [
               "Chỉ ~%d ngành mỗi tuần và %d tuần xếp hạng: cross-section nhỏ, IC mỗi tuần nhiễu; hiệu lực thống kê thấp." % (len(keys), len(R)),
               "Quan sát forward 4W+ chồng lấn -> đã dùng HAC (lag=h-1) và moving block bootstrap; vẫn chỉ ~%d quan sát độc lập ở h=13." % (len(R) // 13),
               "Survivorship (rổ 300 mã hiện tại), free-float không point-in-time, VN-Index là price index: xem strength.json.limitations.",
               "Test OOS ngắn (%d tuần) và chỉ báo một lần; không dùng để chỉnh trọng số." % splits["test"]["n_weeks"],
               "Regime dùng ngưỡng cố định định trước; mẫu theo regime nhỏ, chỉ mang tính mô tả.",
               "Q5-Q1 chỉ là diagnostic (không thể bán khống ngành).",
               "Chỉ số ngành dùng giá điều chỉnh (gần total return) còn VN-Index là price index: CAGR/IR của Q1..Q5 so với VN-Index bị thiên lệch có lợi cho danh mục (cổ tức ~ vài %/năm); so sánh IC/excess giữa các ngành thì không bị ảnh hưởng.",
               "Walk-forward ở đây không fit tham số: 'train' chỉ để chạy quy tắc chọn ứng viên; ~8 fold validation ngắn nên SE lớn."]}
    # trạng thái dữ liệu
    assert OUT_FWD != OUT_BT
    if write:
        for path, d_, js in ((OUT_FWD, fwd_doc, None), (OUT_BT, doc, "window.SI_STRENGTH_BT=")):
            txt = json.dumps(d_, ensure_ascii=False, separators=(",", ":"))
            with open(path, "w", encoding="utf-8", newline="\n") as f:
                f.write(txt)
            if js:
                with open(OUT_BT_JS, "w", encoding="utf-8", newline="\n") as f:
                    f.write(js + txt + ";\n")
            if verbose:
                print("OK", path, "%.1f KB" % (len(txt) / 1024))
    if verbose:
        for c in concl:
            print("-", c)
    return doc, fwd_doc


if __name__ == "__main__":
    main()
