#!/usr/bin/env python3
"""Valuation Backtest engine (vbt-2.0): hàm thuần numpy/scipy/statsmodels, không sklearn, không số mock.

Quy ước: tại tháng t chỉ dùng thông tin <= t (percentile, robust Z, ngưỡng zone, walk-forward). Chuỗi tháng là phiên cuối tháng;
forward return t -> t+h tính trên chỉ số giá ngành (daily.px) tại phiên cuối tháng; excess = ngành - VN-Index cùng cửa sổ.
Cấu hình đăng ký trước nằm trong CONFIG và được ghi vào output (config); mọi thứ đã thử ghi vào tests.tried.
"""
import math
import warnings

import numpy as np
from scipy import stats as sps

METHODOLOGY = 'vbt-2.0'
H_LIST = [1, 3, 6, 12, 24]
WINDOWS = ['36', '60', '120', 'exp']
WIN_MONTHS = {'36': 36, '60': 60, '120': 120, 'exp': None}
MIN_OBS_PCT = {'36': 24, '60': 36, '120': 60, 'exp': 36}
EDGES = [0, 10, 20, 40, 60, 80, 90, 100]
LOW_CANDS = [5, 10, 15, 20, 25, 30]
HIGH_CANDS = [70, 75, 80, 85, 90, 95]
# Chỉ số chính theo ngành (đăng ký trước 09/12/2026, theo PROFILES trong assets/peer-valuation.js: ngành mà profile đặt
# P/B lên đầu hoặc nêu P/E một kỳ không đại diện thì dùng P/B; còn lại P/E). Không chọn theo kết quả backtest.
PRIMARY_PB = {'oil', 're', 'textile', 'steel', 'sugar', 'kcn', 'construction', 'ship', 'bank', 'aviation'}
# Lý do chọn P/B (đăng ký trước, theo độ phủ dữ liệu, KHÔNG theo kết quả backtest). Ghi vào config.primary_metric_reason.
PRIMARY_REASON = {'aviation': 'P/E tổng hợp là N/M (LNST tổng <= 0) ở 38/109 tháng nên percentile/thống kê thiếu mẫu; P/B có 109/109 tháng. '
                              'Chọn vì độ phủ dữ liệu, không vì kết quả backtest.'}
PE_NM_MAX = 200   # P/E chuẩn hóa > 200 coi là N/M (mẫu số < 0,5% vốn hóa); khớp valuation_factors.PE_NM_MAX
CONFIG = {
    'primary_horizon': 6, 'primary_window': 60, 'edges': EDGES, 'horizons': H_LIST, 'windows': WINDOWS,
    'low_candidates': LOW_CANDS, 'high_candidates': HIGH_CANDS, 'bootstrap': {'method': 'stationary (Politis-Romano 1994)', 'B': 5000,
        'block': 'bằng horizon tháng; độ nhạy x0,5 và x2', 'ci': 0.95, 'resample': 'chỉ số tháng đồng thời (valuation, ngành, VN-Index)'},
    'min_obs': 30, 'min_episodes': 10,
    'favorable': {'win_rel_min': 0.65, 'lift_rel_min': 0.10, 'median_ret_gt0': True, 'median_ex_gt0': True, 'holm_p_lt': 0.05, 'oos_same_sign': True,
                  'note': 'Tiêu chí nghiên cứu, không phải khuyến nghị. Vùng cao đối xứng: win_rel <= 35%, lift_rel <= -10đ.p., median excess < 0.'},
    'primary_outcome': 'relative win (excess > 0) và median excess',
    'episode': 'lần đầu vào vùng; tái kích hoạt sau khi rời vùng >= 1 tháng',
    'multiple_testing': 'Holm và BH trên họ giả thuyết chính = chỉ số chính x cửa sổ 60 x mọi horizon x mọi bucket; hàng khác: Bonferroni theo kích thước họ',
    'oos': {'train_min': 60, 'test': 12, 'refit': 'Q', 'purge': 'h tháng'},
    'strategy': {'rule': 'nắm chỉ số ngành khi percentile (60T) của chỉ số chính <= ngưỡng thấp chọn trong train, ngược lại tiền mặt 0%',
                 'threshold_selection': 'max lift_rel trong train, n >= 15 (cố định, không dùng test)', 'cost': 'mua 0,15%, bán 0,15% + thuế 0,1%',
                 'execution': 'quyết định cuối tháng, khớp phiên kế tiếp, hưởng lợi nhuận từ phiên sau đó'},
    'logistic': {'features': 'percentile 60T của P/E và P/B', 'l2_lambda': 1.0, 'target': 'excess 6M > 0'},
    'cost': {'buy': 0.0015, 'sell': 0.0015, 'sell_tax': 0.001},
}
_EP = np.finfo(float).eps


# ---------------------------------------------------------------- horizon đủ kỳ + giai đoạn loại trừ
def _add_months(d, h):
    import calendar
    import datetime as _dt
    d = _dt.date.fromisoformat(str(d)[:10]); m = d.month - 1 + h; y = d.year + m // 12; m = m % 12 + 1
    r = _dt.date(y, m, min(d.day, calendar.monthrange(y, m)[1]))
    while r.weekday() >= 5:      # ngày đích rơi cuối tuần: lùi về thứ Sáu gần nhất (không có phiên cuối tuần)
        r -= _dt.timedelta(days=1)
    return r


def horizon_ok(mdates, h, excluded=None, last_session=None):
    """Bool theo tháng t: forward h tháng chỉ ĐỦ KỲ khi t+h < T và phiên đích mdates[t+h] >= ngày vào + h tháng (lịch); ngày cuối dữ liệu
    không phải cuối tháng (vd 08/12) KHÔNG đủ kỳ cho vào cuối tháng 6. excluded: tập 'YYYY-MM' bị loại khỏi backtest;
    cửa sổ [t, t+h] giao tập này thì không hợp lệ (loại khỏi mẫu)."""
    T = len(mdates); ok = np.zeros(T, bool); ex = set(excluded or ())
    ms = [str(d)[:7] for d in mdates]
    for t in range(T - h):
        if str(mdates[t + h])[:10] < _add_months(mdates[t], h).isoformat():
            continue
        if ex and any(m in ex for m in ms[t:t + h + 1]):
            continue
        ok[t] = True
    return ok


def excl_windows(mdates, h, excluded):
    """Bool: cửa sổ [t, t+h] giao giai đoạn loại (để phân biệt 'excluded' với 'pending')."""
    ex = set(excluded or ()); ms = [str(d)[:7] for d in mdates]
    return np.array([bool(ex) and any(m in ex for m in ms[t:t + h + 1]) for t in range(len(ms))], bool)


def cycle_exclusions(key):
    """(tập 'YYYY-MM' kỳ có excl_bt trong chu kỳ ghép với ngành, ghi chú). Lấy từ regime_flags[exclude_from_backtest] của data/cycle."""
    try:
        import valuation_cycle_join as vcj  # noqa: PLC0415
        ck, view, _ = vcj.resolve_cycle(key)
        cyc, path = vcj.load_cycle(ck)
        if cyc is None:
            return set(), None
        rows = ((cyc.get('views') or {}).get(view) or {}).get('op', {}).get('rows') or []
        ex = {r['p'] for r in rows if r.get('excl_bt')}
        return ex, (f'{path.name}: {len(ex)} kỳ {min(ex)}..{max(ex)} (regime_flags exclude_from_backtest)' if ex else None)
    except Exception:  # noqa: BLE001
        return set(), None


def window_obs(x, window):
    """Số quan sát hữu hạn trong cửa sổ <= t (cùng quy tắc rolling_stats)."""
    x = np.asarray(x, float); out = np.zeros(len(x), int)
    for t in range(len(x)):
        lo = 0 if window is None else max(0, t - window + 1)
        out[t] = int(np.isfinite(x[lo:t + 1]).sum())
    return out


# ---------------------------------------------------------------- tiện ích
def to_arr(x):
    return np.array([np.nan if v is None else float(v) for v in x], float)


def holm(p):
    p = np.asarray(p, float); m = len(p); o = np.argsort(p); adj = np.empty(m)
    run = 0.0
    for r, i in enumerate(o):
        run = max(run, (m - r) * p[i]); adj[i] = min(1.0, run)
    return adj


def bh(p):
    p = np.asarray(p, float); m = len(p); o = np.argsort(p)[::-1]; adj = np.empty(m)
    run = 1.0
    for r, i in enumerate(o):
        k = m - r; run = min(run, p[i] * m / k); adj[i] = min(1.0, run)
    return adj


def rolling_stats(x, window, min_obs, qs=(10, 20, 40, 60, 80, 90)):
    """Percentile (0-100, mid-rank) + trung vị/quantile của x[t] trong cửa sổ <= t. window=None: expanding."""
    x = np.asarray(x, float); T = len(x)
    pct = np.full(T, np.nan); med = np.full(T, np.nan); q = {k: np.full(T, np.nan) for k in qs}
    for t in range(T):
        if not np.isfinite(x[t]):
            continue
        lo = 0 if window is None else max(0, t - window + 1)
        w = x[lo:t + 1]; w = w[np.isfinite(w)]
        if len(w) < min_obs:
            continue
        pct[t] = 100.0 * ((w < x[t]).sum() + 0.5 * (w == x[t]).sum()) / len(w)
        med[t] = np.median(w)
        for k, v in zip(qs, np.percentile(w, qs)):
            q[k][t] = v
    return {'pct': pct, 'med': med, 'q': q}


def rolling_percentile(x, window, min_obs=24):
    return rolling_stats(x, window, min_obs)['pct']


def robust_z(x, window, min_obs=24):
    """Robust Z (median/MAD*1.4826) trên log(x), cửa sổ <= t."""
    x = np.asarray(x, float); lx = np.where(x > 0, np.log(np.where(x > 0, x, 1.0)), np.nan); T = len(x); z = np.full(T, np.nan)
    for t in range(T):
        if not np.isfinite(lx[t]):
            continue
        lo = 0 if window is None else max(0, t - window + 1)
        w = lx[lo:t + 1]; w = w[np.isfinite(w)]
        if len(w) < min_obs:
            continue
        m = np.median(w); mad = 1.4826 * np.median(np.abs(w - m))
        if mad > 1e-12:
            z[t] = (lx[t] - m) / mad
    return z


def zscore(x, window, min_obs=24):
    x = np.asarray(x, float); lx = np.where(x > 0, np.log(np.where(x > 0, x, 1.0)), np.nan); T = len(x); z = np.full(T, np.nan)
    for t in range(T):
        if not np.isfinite(lx[t]):
            continue
        lo = 0 if window is None else max(0, t - window + 1)
        w = lx[lo:t + 1]; w = w[np.isfinite(w)]
        if len(w) >= min_obs and w.std() > 1e-12:
            z[t] = (lx[t] - w.mean()) / w.std()
    return z


def bucket_index(pct, edges=EDGES):
    pct = np.asarray(pct, float); out = np.digitize(np.where(np.isfinite(pct), pct, 0), edges[1:-1]).astype(int)
    out[~np.isfinite(pct)] = -1
    return out


def forward_returns(px, h):
    px = np.asarray(px, float); T = len(px); r = np.full(T, np.nan)
    if T > h:
        r[:T - h] = px[h:] / px[:T - h] - 1
    return r


def forward_excess(px, bench, h):
    return forward_returns(px, h) - forward_returns(bench, h)


def path_metrics(px, didx, h):
    """Theo từng tháng t: entry drawdown (đáy so với giá vào) và MDD peak-to-trough trong (t, t+h], dùng giá ngày."""
    px = np.asarray(px, float); T = len(didx); entry = np.full(T, np.nan); mdd = np.full(T, np.nan)
    for t in range(T - h):
        d0, d1 = didx[t], didx[t + h]
        if d0 < 0 or d1 < 0 or not np.isfinite(px[d0]):
            continue
        seg = px[d0:d1 + 1]; seg = seg[np.isfinite(seg)]
        entry[t] = seg.min() / seg[0] - 1
        mdd[t] = (seg / np.maximum.accumulate(seg) - 1).min()
    return entry, mdd


def hit_times(px, dates, didx, thresholds, maxh=24):
    """Số ngày từ giá vào tới lần đầu giảm >= x% (nan nếu chưa chạm trong cửa sổ <= maxh tháng hoặc hết dữ liệu); cens[h] riêng."""
    px = np.asarray(px, float); T = len(didx); n = len(px)
    out = {x: np.full(T, np.nan) for x in thresholds}
    for t in range(T):
        d0 = didx[t]
        if d0 < 0 or not np.isfinite(px[d0]):
            continue
        d1 = didx[t + maxh] if t + maxh < T else n - 1
        seg = px[d0:d1 + 1]; ok = np.isfinite(seg); pos = np.where(ok)[0]
        dd = seg[ok] / seg[0] - 1
        for x in thresholds:
            hit = np.where(dd <= -x / 100.0)[0]
            if len(hit):
                out[x][t] = float((dates[d0 + pos[hit[0]]] - dates[d0]) / np.timedelta64(1, 'D'))
    return out


def km_curve(time, event):
    """Kaplan-Meier: trả (thời điểm sự kiện, S)."""
    time = np.asarray(time, float); event = np.asarray(event, bool)
    if len(time) == 0:
        return np.array([]), np.array([])
    ts = np.unique(time[event]); S = 1.0; out = []
    for u in ts:
        at_risk = (time >= u).sum(); d = ((time == u) & event).sum()
        S *= 1 - d / at_risk; out.append(S)
    return ts, np.array(out)


def km_median(time, event):
    ts, S = km_curve(time, event)
    k = np.where(S <= 0.5)[0]
    return float(ts[k[0]]) if len(k) else None


def episode_starts(mask):
    """True tại t khi vào vùng (mask[t] và không mask[t-1]) = lần đầu hoặc tái kích hoạt sau >= 1 tháng ngoài vùng."""
    m = np.asarray(mask, bool); prev = np.concatenate([[False], m[:-1]])
    return m & ~prev


def stationary_bootstrap_idx(N, B, L, rng):
    p = 1.0 / max(1.0, L)
    idx = np.empty((B, N), dtype=np.int64); idx[:, 0] = rng.integers(0, N, B)
    new = rng.random((B, N)) < p; st = rng.integers(0, N, (B, N))
    for i in range(1, N):
        idx[:, i] = np.where(new[:, i], st[:, i], (idx[:, i - 1] + 1) % N)
    return idx


def _masked_median(vals, mask):
    """Median theo hàng của vals[mask]; hàng rỗng -> nan."""
    v = np.where(mask, vals, np.inf); v.sort(axis=1); cnt = mask.sum(1)
    lo = np.clip((cnt - 1) // 2, 0, v.shape[1] - 1)[:, None]; hi = np.clip(cnt // 2, 0, v.shape[1] - 1)[:, None]
    m = 0.5 * (np.take_along_axis(v, lo, 1) + np.take_along_axis(v, hi, 1))[:, 0]
    m[cnt == 0] = np.nan
    return m


def _ci(a, lvl=0.95):
    a = a[np.isfinite(a)]
    if len(a) < 20:
        return None
    return [float(np.percentile(a, 100 * (1 - lvl) / 2)), float(np.percentile(a, 100 * (1 + lvl) / 2))]


def _pboot(a):
    a = a[np.isfinite(a)]
    if len(a) < 20:
        return None
    lo = (1 + (a <= 0).sum()) / (len(a) + 1); hi = (1 + (a >= 0).sum()) / (len(a) + 1)
    return float(min(1.0, 2 * min(lo, hi)))


def reliability(row, side, min_n=30, min_ep=10, cfg=CONFIG['favorable']):
    """validated | indicative | insufficient | not_supported. side: 'low' | 'high' | 'mid'."""
    if row.get('n', 0) < min_n or row.get('ep', 0) < min_ep or row.get('lift_rel') is None:
        return 'insufficient'
    lr = row['lift_rel']; ex = row.get('med_ex'); med = row.get('med'); wr = row.get('win_rel')
    padj = row.get('p_adj'); p = row.get('p'); oos = row.get('oos_ok')
    d = 1 if side == 'low' else -1 if side == 'high' else (1 if lr > 0 else -1)
    if side != 'mid':
        crit = (wr >= cfg['win_rel_min'] and lr >= cfg['lift_rel_min'] and med > 0 and ex > 0) if side == 'low' else \
               (wr <= 1 - cfg['win_rel_min'] and lr <= -cfg['lift_rel_min'] and ex < 0)
        if crit and padj is not None and padj < cfg['holm_p_lt'] and oos == 1:
            return 'validated'
    if d * lr > 0 and ex is not None and d * ex > 0 and p is not None and p < 0.05:
        return 'indicative'
    return 'not_supported'


def _side(lo, hi):
    return 'low' if hi <= 40 else 'high' if lo >= 60 else 'mid'


# ---------------------------------------------------------------- thống kê bucket
def bucket_stats(pct, ret, ex, h, B, rng, edges=EDGES, block=None, min_n=30, min_ep=10, boot=True):
    """Trả (rows, info). rows theo bucket; có CI bootstrap đồng thời (cùng chỉ số tháng) cho lift/median/win."""
    pct = np.asarray(pct, float); valid = np.isfinite(pct) & np.isfinite(ret) & np.isfinite(ex)
    ot = np.where(valid)[0]; N = len(ot); nb = len(edges) - 1
    bk_all = bucket_index(pct, edges)
    rows = []
    if N == 0:
        return [dict(b=f'P{edges[k]}-{edges[k+1]}', lo=edges[k], hi=edges[k + 1], n=0, ep=0, rel='insufficient') for k in range(nb)], {'N': 0}
    R = ret[ot]; X = ex[ot]; bk = bk_all[ot]; W = R > 0; WR = X > 0
    base, base_rel = W.mean(), WR.mean()
    half = N // 2
    if boot and N >= 8:
        idx = stationary_bootstrap_idx(N, B, block or h, rng)
        Rb, Xb, Bb = R[idx], X[idx], bk[idx]; bW = Rb > 0; bWR = Xb > 0
        base_b, base_rel_b = bW.mean(1), bWR.mean(1)
    for k in range(nb):
        m = bk == k; n = int(m.sum())
        row = dict(b=f'P{edges[k]}-{edges[k+1]}', lo=edges[k], hi=edges[k + 1], n=n)
        mem = np.zeros(len(pct), bool); mem[ot[m]] = True
        row['ep'] = int(episode_starts(mem).sum())
        if n == 0:
            row['rel'] = 'insufficient'; rows.append(row); continue
        r = R[m]; x = X[m]
        win, win_rel = W[m].mean(), WR[m].mean()
        gains, losses = r[r > 0], r[r < 0]
        k10 = max(1, int(math.ceil(0.1 * n)))
        row.update(mean=r.mean(), med=np.median(r), p10=np.percentile(r, 10), p25=np.percentile(r, 25), p75=np.percentile(r, 75),
                   p90=np.percentile(r, 90), sd=r.std(ddof=1) if n > 1 else None, win=win, win_rel=win_rel, base=base, base_rel=base_rel,
                   lift=win - base, lift_rel=win_rel - base_rel, med_ex=np.median(x),
                   payoff=(gains.mean() / abs(losses.mean())) if len(gains) and len(losses) else None,
                   es10=np.sort(r)[:k10].mean(), pgt={str(c): float((r > c / 100).mean()) for c in (5, 10, 20, 30)})
        # OOS cùng chiều: lift_rel cùng dấu ở cả hai nửa mẫu (mỗi nửa >= 5 quan sát trong bucket)
        hs = []
        for sl in (slice(0, half), slice(half, N)):
            mm = m[sl]
            hs.append((WR[sl][mm].mean() - WR[sl].mean()) if mm.sum() >= 5 else None)
        if None not in hs:
            row['oos_ok'] = int(np.sign(hs[0]) == np.sign(hs[1]) and hs[0] != 0)
        if boot and N >= 8 and n >= 5:
            M = Bb == k; cnt = M.sum(1)
            with np.errstate(invalid='ignore', divide='ignore'):
                winb = (bW & M).sum(1) / cnt; relb = (bWR & M).sum(1) / cnt
            row['win_ci'] = _ci(winb); row['rel_ci'] = _ci(relb)
            lb = winb - base_b; lrb = relb - base_rel_b
            row['lift_ci'] = _ci(lb); row['lift_rel_ci'] = _ci(lrb)
            row['med_ci'] = _ci(_masked_median(Rb, M)); row['med_ex_ci'] = _ci(_masked_median(Xb, M))
            row['p'] = _pboot(lrb)
        rows.append(row)
    return rows, {'N': N, 'base': base, 'base_rel': base_rel}


# ---------------------------------------------------------------- correction / drawdown
def correction_rows(pct, ret, entry, mdd, hit, cens, val, valmed, h, edges=EDGES, thr_entry=(5, 10, 15, 20, 30), thr_hit=(10, 15, 20)):
    pct = np.asarray(pct, float); T = len(pct); bk = bucket_index(pct, edges)
    complete = np.isfinite(pct) & np.isfinite(entry) & np.isfinite(mdd) & np.isfinite(ret)
    allv = np.isfinite(pct) & np.isfinite(cens)

    def pack(sel, selkm, k):
        n = int(sel.sum()); o = {'n': n}
        if n == 0:
            return o
        o['neg'] = float((ret[sel] < 0).mean())
        o['entry'] = {str(x): float((entry[sel] <= -x / 100).mean()) for x in thr_entry}
        o['ptt'] = {str(x): float((mdd[sel] <= -x / 100).mean()) for x in thr_entry}
        o['mdd_med'] = float(np.median(mdd[sel]))
        th = {}
        for x in thr_hit:
            tm = np.where(np.isfinite(hit[x]), np.minimum(hit[x], cens), cens)
            ev = np.isfinite(hit[x]) & (hit[x] <= cens)
            med = km_median(tm[selkm] / 30.4375, ev[selkm]) if selkm.sum() else None
            th[str(x)] = med
        o['t_hit_med'] = th
        if k is not None:
            side = _side(edges[k], edges[k + 1])
            if side in ('low', 'high'):
                ok = []
                for t in np.where(sel)[0]:
                    fut = val[t + 1:t + h + 1]; f = fut[np.isfinite(fut)]
                    if np.isfinite(valmed[t]) and len(f):
                        ok.append((f.max() >= valmed[t]) if side == 'low' else (f.min() <= valmed[t]))
                if ok:
                    o['back_to_median'] = float(np.mean(ok))
        return o

    base = pack(complete, allv, None)
    rows = []
    for k in range(len(edges) - 1):
        r = pack(complete & (bk == k), allv & (bk == k), k)
        r['b'] = f'P{edges[k]}-{edges[k+1]}'; r['base'] = base
        rows.append(r)
    return rows


# ---------------------------------------------------------------- kiểm định thống kê
def ar1_halflife(x):
    x = np.asarray(x, float); x = x[np.isfinite(x)]
    if len(x) < 24:
        return None
    y, z = x[1:], x[:-1]; A = np.column_stack([np.ones(len(z)), z]); b = np.linalg.lstsq(A, y, rcond=None)[0]
    phi = float(b[1]); hl = float(np.log(0.5) / np.log(phi)) if 0 < phi < 1 else None
    return {'phi': phi, 'half_life': hl, 'n': int(len(x))}


def stationarity_tests(x):
    """ADF và KPSS trên log(x) (chỉ phần dương)."""
    from statsmodels.tsa.stattools import adfuller, kpss
    lx = np.log(np.asarray(x, float)[np.asarray(x, float) > 0]); out = {}
    if len(lx) < 30:
        return {'adf': None, 'kpss': None}
    try:
        a = adfuller(lx, autolag='AIC'); out['adf'] = {'stat': a[0], 'p': a[1], 'lags': int(a[2]), 'n': int(a[3])}
    except Exception as e:  # noqa: BLE001
        out['adf'] = {'error': str(e)[:80]}
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            k = kpss(lx, regression='c', nlags='auto'); out['kpss'] = {'stat': k[0], 'p': k[1], 'note': 'p bị chặn trong [0,01; 0,10]'}
    except Exception as e:  # noqa: BLE001
        out['kpss'] = {'error': str(e)[:80]}
    return out


def bai_perron(y, max_breaks=4, trim=0.15):
    """Đa điểm gãy trên trung bình bằng quy hoạch động, chọn số gãy theo BIC. Trả chỉ số bắt đầu đoạn mới."""
    y = np.asarray(y, float); n = len(y)
    m = max(12, int(trim * n))
    if n < 3 * m:
        return []
    c1 = np.concatenate([[0], np.cumsum(y)]); c2 = np.concatenate([[0], np.cumsum(y * y)])

    def cost(i, j):
        s = c1[j] - c1[i]; return (c2[j] - c2[i]) - s * s / (j - i)
    INF = float('inf'); best = {}
    prev = {j: cost(0, j) if j >= m else INF for j in range(n + 1)}  # 0 gãy
    sol = {0: (prev[n], [])}
    back = []
    for k in range(1, max_breaks + 1):
        cur = {}; bp = {}
        for j in range(m * (k + 1), n + 1):
            bestv = INF; bi = None
            for i in range(m * k, j - m + 1):
                v = prev.get(i, INF) + cost(i, j)
                if v < bestv:
                    bestv, bi = v, i
            cur[j] = bestv; bp[j] = bi
        back.append(bp); prev = cur
        if n in cur and np.isfinite(cur[n]):
            br = []; j = n
            for kk in range(k, 0, -1):
                j = back[kk - 1][j]; br.append(j)
            sol[k] = (cur[n], sorted(br))
    bic = {k: n * math.log(max(s, 1e-12) / n) + (2 * k + 1) * math.log(n) for k, (s, _) in sol.items()}
    kb = min(bic, key=bic.get)
    return sol[kb][1]


def hac_ols(y, X, lag):
    import statsmodels.api as sm
    A = sm.add_constant(np.asarray(X, float), has_constant='add')
    res = sm.OLS(np.asarray(y, float), A).fit(cov_type='HAC', cov_kwds={'maxlags': max(1, lag)})
    return {'coef': res.params, 'se': res.bse, 't': res.tvalues, 'p': res.pvalues, 'r2': float(res.rsquared), 'n': int(res.nobs)}


def stambaugh(x, r1):
    """Bias xấp xỉ của hệ số hồi quy dự báo khi regressor dai dẳng: -(1+3phi)/T * cov(u,v)/var(v)."""
    x = np.asarray(x, float); r1 = np.asarray(r1, float)
    ok = np.isfinite(x[:-1]) & np.isfinite(x[1:]) & np.isfinite(r1[:-1])
    xl, xn, rn = x[:-1][ok], x[1:][ok], r1[:-1][ok]
    if len(xl) < 36:
        return None
    A = np.column_stack([np.ones(len(xl)), xl])
    bu = np.linalg.lstsq(A, rn, rcond=None)[0]; u = rn - A @ bu
    bv = np.linalg.lstsq(A, xn, rcond=None)[0]; v = xn - A @ bv
    phi = float(bv[1]); T = len(xl)
    bias = -(1 + 3 * phi) / T * np.cov(u, v)[0, 1] / np.var(v, ddof=1)
    return {'phi': phi, 'bias': float(bias), 'T': int(T), 'slope_1m': float(bu[1]),
            'note': 'Stambaugh (1999): regressor dai dẳng (phi gần 1) làm lệch dương hệ số; Campbell-Yogo (2006): t-stat chuẩn không đáng tin khi phi > 0,95.'}


def reality_check(F, idx, chunk=250):
    """White (2000). F: (N,K) hiệu suất so với benchmark 0. Trả p-value, thống kê, k tốt nhất."""
    N, K = F.shape; fbar = F.mean(0); V = float(np.sqrt(N) * max(0.0, fbar.max()))
    Vb = np.empty(idx.shape[0])
    for s in range(0, idx.shape[0], chunk):
        sub = F[idx[s:s + chunk]].mean(1)  # (c,K)
        Vb[s:s + chunk] = np.sqrt(N) * np.maximum(0.0, (sub - fbar).max(1))
    return {'p': float((1 + (Vb >= V).sum()) / (len(Vb) + 1)), 'stat': V, 'best': int(fbar.argmax())}


# ---------------------------------------------------------------- mô hình dự báo
def logit_fit(X, y, lam=1.0, iters=60):
    X = np.asarray(X, float); y = np.asarray(y, float); A = np.column_stack([np.ones(len(X)), X]); k = A.shape[1]
    w = np.zeros(k); pen = lam * np.eye(k); pen[0, 0] = 0
    for _ in range(iters):
        p = 1 / (1 + np.exp(-np.clip(A @ w, -30, 30)))
        g = A.T @ (y - p) - pen @ w; H = A.T @ (A * (p * (1 - p))[:, None]) + pen + 1e-9 * np.eye(k)
        st = np.linalg.solve(H, g); w += st
        if np.abs(st).max() < 1e-8:
            break
    return w


def logit_predict(w, X):
    A = np.column_stack([np.ones(len(X)), np.asarray(X, float)])
    return 1 / (1 + np.exp(-np.clip(A @ w, -30, 30)))


def auc_score(p, y):
    y = np.asarray(y, bool)
    if y.all() or (~y).all():
        return None
    r = sps.rankdata(p); n1 = y.sum(); n0 = len(y) - n1
    return float((r[y].sum() - n1 * (n1 + 1) / 2) / (n1 * n0))


def calibration(p, y, bins=5):
    out = []
    q = np.quantile(p, np.linspace(0, 1, bins + 1)); q[-1] += 1e-12
    for i in range(bins):
        m = (p >= q[i]) & (p < q[i + 1])
        if m.sum():
            out.append([float(p[m].mean()), float(y[m].mean()), int(m.sum())])
    return out


def walk_forward_model(feats, y, h, train_min=60, refit=3, lam=1.0, roll=None):
    """Logistic L2 walk-forward: tại tháng t chỉ dùng nhãn đã hoàn tất (s <= t-h). Trả predictions p[t] và baseline[t]."""
    T = len(y); p = np.full(T, np.nan); b = np.full(T, np.nan)
    ok = np.isfinite(feats).all(1) & np.isfinite(y)
    start = None; w = None; base = None
    for t in range(T):
        lo = 0 if roll is None else max(0, t - roll)
        tr = np.where(ok & (np.arange(T) <= t - h) & (np.arange(T) > lo - 1 if roll else True))[0]
        if len(tr) < train_min:
            continue
        if start is None:
            start = t
        if (t - start) % refit == 0 or w is None:
            w = logit_fit(feats[tr], y[tr], lam); base = float(y[tr].mean())
        if np.isfinite(feats[t]).all():
            p[t] = logit_predict(w, feats[t:t + 1])[0]; b[t] = base
    return p, b, start


def oos_r2(x, ret, h, train_min=60, refit=3):
    """R2 OOS (Campbell-Thompson/Welch-Goyal) so với trung bình lịch sử, huấn luyện chỉ trên nhãn hoàn tất (purge h)."""
    T = len(x); pred = np.full(T, np.nan); bench = np.full(T, np.nan); start = None; ab = None; mu = None
    ok = np.isfinite(x) & np.isfinite(ret)
    for t in range(T):
        tr = np.where(ok & (np.arange(T) <= t - h))[0]
        if len(tr) < train_min:
            continue
        if start is None:
            start = t
        if (t - start) % refit == 0 or ab is None:
            A = np.column_stack([np.ones(len(tr)), x[tr]]); ab = np.linalg.lstsq(A, ret[tr], rcond=None)[0]; mu = ret[tr].mean()
        if np.isfinite(x[t]):
            pred[t] = ab[0] + ab[1] * x[t]; bench[t] = mu
    ev = np.isfinite(pred) & np.isfinite(ret)
    if ev.sum() < 12:
        return None
    se_m = ((ret[ev] - pred[ev]) ** 2).sum(); se_b = ((ret[ev] - bench[ev]) ** 2).sum()
    return {'r2': float(1 - se_m / se_b), 'n': int(ev.sum()), 'note': 'quan sát chồng lấn, không độc lập'}


def quantreg(pct, ret, qs=(0.1, 0.25, 0.5, 0.75, 0.9)):
    from statsmodels.regression.quantile_regression import QuantReg
    ok = np.isfinite(pct) & np.isfinite(ret)
    if ok.sum() < 30:
        return None
    x = pct[ok]; y = ret[ok]; A = np.column_stack([np.ones(len(x)), x]); out = {}
    for q in qs:
        try:
            with warnings.catch_warnings():
                warnings.simplefilter('ignore')
                b = QuantReg(y, A).fit(q=q, max_iter=2000).params
            out[f'q{int(q*100)}'] = [float(b[0]), float(b[1])]
        except Exception:  # noqa: BLE001
            out[f'q{int(q*100)}'] = None
    out['support'] = [float(pct[ok].min()), float(pct[ok].max())]; out['n'] = int(ok.sum())
    return out


# ---------------------------------------------------------------- ngưỡng kiểm chứng tại t (zone) và chiến lược
def validated_thresholds(pct, ret, ex, t, h, min_n=30, min_ep=10, side='low'):
    """Ngưỡng ứng viên thỏa tiêu chí dùng nhãn hoàn tất tại t (s <= t-h). Kiểm định episode (z), Bonferroni theo số ứng viên."""
    T = len(pct); ar = np.arange(T)
    tr = np.isfinite(pct) & np.isfinite(ret) & np.isfinite(ex) & (ar <= t - h)
    if tr.sum() < min_n:
        return None, 'insufficient'
    base = (ex[tr] > 0).mean(); cands = LOW_CANDS if side == 'low' else HIGH_CANDS
    zc = sps.norm.ppf(1 - 0.05 / len(cands)); best = None; sbest = -1
    for thr in cands:
        mem = np.isfinite(pct) & ((pct <= thr) if side == 'low' else (pct >= thr))
        st = episode_starts(mem) & tr; sel = mem & tr
        n = int(sel.sum()); ep = int(st.sum())
        if n < min_n or ep < min_ep:
            continue
        wr = (ex[sel] > 0).mean(); lift = wr - base; mr = np.median(ret[sel]); mx = np.median(ex[sel])
        ph = (ex[st] > 0).mean(); sd = math.sqrt(max(base * (1 - base), 1e-9) / ep); z = (ph - base) / sd
        if side == 'low':
            good = wr >= 0.65 and lift >= 0.10 and mr > 0 and mx > 0 and z >= zc; s = z
        else:
            good = wr <= 0.35 and lift <= -0.10 and mx < 0 and z <= -zc; s = -z
        if good and s > sbest:
            best, sbest = thr, s
    return best, 'ok'


def zone_series(pct, ret, ex, h=6):
    T = len(pct); z = np.array([None] * T, dtype=object)
    for t in range(T):
        if not np.isfinite(pct[t]):
            continue
        lo, s1 = validated_thresholds(pct, ret, ex, t, h, side='low'); hi, s2 = validated_thresholds(pct, ret, ex, t, h, side='high')
        if s1 == 'insufficient':
            z[t] = None; continue
        if pct[t] <= 50:
            z[t] = 'fav' if (lo is not None and pct[t] <= lo) else ('neutral' if lo is not None else 'unval')
        else:
            z[t] = 'risk' if (hi is not None and pct[t] >= hi) else ('neutral' if hi is not None else 'unval')
    return z


def known_win(pct, ret, h, min_n=30, edges=EDGES):
    """Win rate (ret>0) có điều kiện cùng bucket với tháng t, chỉ dùng nhãn hoàn tất tại t."""
    T = len(pct); bk = bucket_index(pct, edges); out = np.full(T, np.nan); ar = np.arange(T)
    okl = np.isfinite(ret) & (bk >= 0)
    for t in range(T):
        if bk[t] < 0:
            continue
        sel = okl & (bk == bk[t]) & (ar <= t - h)
        if sel.sum() >= min_n:
            out[t] = (ret[sel] > 0).mean()
    return out


def select_threshold(pct, ex, t, h, lo_bound=0, min_n=15):
    T = len(pct); ar = np.arange(T)
    tr = np.isfinite(pct) & np.isfinite(ex) & (ar <= t - h) & (ar >= lo_bound)
    if tr.sum() < 30:
        return None
    base = (ex[tr] > 0).mean(); best = None; bl = -9
    for thr in LOW_CANDS:
        sel = tr & (pct <= thr)
        if sel.sum() < min_n:
            continue
        lift = (ex[sel] > 0).mean() - base
        if lift > bl:
            bl, best = lift, thr
    return best if best is not None and bl > 0 else None


def metrics_from_returns(r, pos=None, cost=None, years=None):
    r = np.asarray(r, float); r = r[np.isfinite(r)]
    if len(r) < 20:
        return None
    w = np.cumprod(1 + r); yrs = years or len(r) / 252.0
    cagr = w[-1] ** (1 / yrs) - 1 if w[-1] > 0 else -1.0
    vol = r.std(ddof=1) * math.sqrt(252); sh = (r.mean() * 252) / vol if vol > 0 else None
    dn = r[r < 0]; dsd = math.sqrt((dn ** 2).sum() / len(r)) * math.sqrt(252) if len(dn) else None
    so = (r.mean() * 252) / dsd if dsd else None
    mdd = float((w / np.maximum.accumulate(w) - 1).min())
    if yrs < 1:
        cagr = None  # không quy năm cho kỳ < 1 năm
    o = {'years': yrs, 'cagr': cagr, 'vol': vol, 'sharpe': sh, 'sortino': so, 'mdd': mdd}
    if pos is not None:
        o['turnover'] = float(np.abs(np.diff(pos)).sum() / yrs)
        o['invested'] = float(np.mean(pos))
    if cost is not None:
        o['cost_bps'] = float(cost.sum() / yrs * 1e4)
    return o


def simulate_strategy(px, didx, signal, start_t, cfg=CONFIG['cost']):
    """signal[m] in {0,1}: quyết định cuối tháng m, khớp phiên kế tiếp (m+1), hưởng lợi nhuận ngày từ m+2. Trả r_strat, pos, cost, d0."""
    px = np.asarray(px, float); n = len(px); T = len(didx); pos = np.zeros(n)
    for m in range(start_t, T):
        d = didx[m]
        if d >= 0 and d + 2 < n:
            pos[d + 2:] = signal[m] if np.isfinite(signal[m]) else 0.0
    d0 = didx[start_t]
    ret = np.zeros(n); ret[1:] = np.where(np.isfinite(px[1:]) & np.isfinite(px[:-1]), px[1:] / px[:-1] - 1, 0.0)
    prev = np.concatenate([[0.0], pos[:-1]]); dp = pos - prev
    cost = np.where(dp > 0, cfg['buy'], np.where(dp < 0, cfg['sell'] + cfg['sell_tax'], 0.0)) * np.abs(dp)
    r = pos * ret - cost
    sl = slice(d0 + 1, n)
    return r[sl], pos[sl], cost[sl], d0


def event_study(pct, px_m, vni_m, regimes, K=12):
    T = len(pct); out = {}
    for name, f in regimes.items():
        mem = np.isfinite(pct) & f(pct); st = np.where(episode_starts(mem))[0]
        P = np.full((len(st), K + 1), np.nan); V = np.full_like(P, np.nan)
        for i, e in enumerate(st):
            for k in range(K + 1):
                if e + k < T:
                    P[i, k] = px_m[e + k] / px_m[e] - 1; V[i, k] = vni_m[e + k] / vni_m[e] - 1
        if len(st) == 0:
            out[name] = {'n_ep': 0}; continue

        def qq(a, q):
            res = []
            for k in range(K + 1):
                c = a[:, k]; c = c[np.isfinite(c)]
                res.append(float(np.percentile(c, q)) if len(c) >= 5 else None)
            return res
        out[name] = {'t': list(range(K + 1)), 'med': qq(P, 50), 'p25': qq(P, 25), 'p75': qq(P, 75), 'p10': qq(P, 10), 'p90': qq(P, 90),
                     'vni_med': qq(V, 50), 'n_ep': int(len(st)), 'n_full': int(np.isfinite(P[:, K]).sum())}
    return out


# ---------------------------------------------------------------- làm sạch đầu ra
def rnd(v):
    if v is None:
        return None
    a = abs(v)
    if a < 0.01:
        return round(v, 6)
    return round(v, 1) if a >= 1000 else round(v, 2) if a >= 10 else round(v, 4)


def clean(o, drop=True):
    if isinstance(o, dict):
        d = {}
        for k, v in o.items():
            c = clean(v, drop)
            if drop and (c is None or c == {} or c == []):
                continue
            d[str(k)] = c
        return d
    if isinstance(o, (list, tuple)):
        return [clean(v, drop) for v in o]
    if isinstance(o, np.ndarray):
        return clean(o.tolist(), drop)
    if isinstance(o, (np.bool_, bool)):
        return bool(o)
    if isinstance(o, (np.integer, int)):
        return int(o)
    if isinstance(o, (np.floating, float)):
        f = float(o)
        return rnd(f) if math.isfinite(f) else None
    return o


def _lst(a, nd=None):
    return [None if not np.isfinite(v) else v for v in np.asarray(a, float)]


# ---------------------------------------------------------------- pipeline
def build_output(inp, B=5000, seed=20261209, built_at=None, quiet=True):
    rng = np.random.default_rng(seed)
    key = inp['key']; mo = inp['monthly']; dd = inp['daily']
    primary = 'pb' if key in PRIMARY_PB else 'pe'
    dates = np.array(dd['dates'], dtype='datetime64[D]'); mdates = np.array(mo['dates'], dtype='datetime64[D]')
    T = len(mdates)
    didx = np.searchsorted(dates, mdates, side='right') - 1
    px = to_arr(dd['px']); vni = to_arr(dd['vni'])
    pxl = to_arr(dd['px_liq']) if dd.get('px_liq') else None
    px_m = px[didx]; vni_m = vni[didx]
    pxl_m = pxl[didx] if pxl is not None else None
    excl, excl_note = cycle_exclusions(key)
    exm = np.array([str(d)[:7] in excl for d in mdates], bool)
    val_raw = {'pe': to_arr(mo['pe_agg']), 'pb': to_arr(mo['pb_agg'])}
    val = {m: np.where(exm, np.nan, v) for m, v in val_raw.items()}     # thống kê dùng chuỗi đã loại giai đoạn loại trừ; hiển thị dùng val_raw
    val_liq = {m: (np.where(exm, np.nan, to_arr(mo[f'{m}_liq'])) if mo.get(f'{m}_liq') else None) for m in ('pe', 'pb')}
    asof = str(mdates[-1])

    h_ok = {h: horizon_ok(mdates, h, excl) for h in H_LIST}              # đủ kỳ (phiên >= vào + h tháng) và không giao giai đoạn loại
    h_excl = {h: excl_windows(mdates, h, excl) for h in H_LIST}
    mk = lambda a, h: np.where(h_ok[h], a, np.nan)  # noqa: E731
    fwd = {h: mk(forward_returns(px_m, h), h) for h in H_LIST}
    fwd_ex = {h: mk(forward_excess(px_m, vni_m, h), h) for h in H_LIST}
    fwd_l = {h: mk(forward_returns(pxl_m, h), h) for h in H_LIST} if pxl_m is not None else None
    fwd_ex_l = {h: mk(forward_excess(pxl_m, vni_m, h), h) for h in H_LIST} if pxl_m is not None else None
    path = {h: tuple(mk(a, h) for a in path_metrics(px, didx, h)) for h in H_LIST}
    hit = hit_times(px, dates, didx, (10, 15, 20))
    n_d = len(px); cens = {}
    for h in H_LIST:
        c = np.full(T, np.nan)
        for t in range(T):
            e = didx[t + h] if t + h < T else n_d - 1
            c[t] = float((dates[e] - dates[didx[t]]) / np.timedelta64(1, 'D'))
        cens[h] = c

    roll = {m: {} for m in ('pe', 'pb')}; pcts = {m: {} for m in ('pe', 'pb')}; pcts_l = {m: {} for m in ('pe', 'pb')}
    for m in ('pe', 'pb'):
        for w in WINDOWS:
            s = rolling_stats(val[m], WIN_MONTHS[w], MIN_OBS_PCT[w]); pcts[m][w] = s['pct']
            roll[m][w] = {'med': s['med'], 'p10': s['q'][10], 'p20': s['q'][20], 'p40': s['q'][40], 'p60': s['q'][60], 'p80': s['q'][80],
                          'p90': s['q'][90], 'pct': s['pct']}
            if val_liq[m] is not None and w == '60':
                pcts_l[m][w] = rolling_stats(val_liq[m], 60, MIN_OBS_PCT[w])['pct']
    rz = {m: robust_z(val[m], 60, 36) for m in ('pe', 'pb')}; zz = {m: zscore(val[m], 60, 36) for m in ('pe', 'pb')}

    # ---- bucket + bootstrap
    buckets = {'pe': {}, 'pb': {}}; all_rows = []
    sens_block = {}
    for m in ('pe', 'pb'):
        for w in WINDOWS:
            hs = H_LIST if w == '60' else [6, 12]
            for h in hs:
                for uni in (['full', 'liquid'] if w == '60' else ['full']):
                    if uni == 'liquid':
                        if fwd_l is None or not len(pcts_l[m]):
                            continue
                        pc, rt, ex = pcts_l[m]['60'], fwd_l[h], fwd_ex_l[h]
                    else:
                        pc, rt, ex = pcts[m][w], fwd[h], fwd_ex[h]
                    rows, info = bucket_stats(pc, rt, ex, h, B, rng)
                    buckets[m].setdefault(w, {}).setdefault(str(h), {})[uni] = rows
                    for r in rows:
                        r['_k'] = (m, w, h, uni)
                        all_rows.append(r)
    # Holm/BH trên họ chính
    fam = [r for r in all_rows if r['_k'][0] == primary and r['_k'][1] == '60' and r['_k'][3] == 'full' and r.get('p') is not None]
    fam_p = np.array([r['p'] for r in fam]); fam_holm = holm(fam_p) if len(fam) else np.array([]); fam_bh = bh(fam_p) if len(fam) else np.array([])
    for r, a, b_ in zip(fam, fam_holm, fam_bh):
        r['p_adj'] = float(a); r['p_bh'] = float(b_)
    mfam = max(1, len(fam))
    for r in all_rows:
        if 'p_adj' not in r and r.get('p') is not None:
            r['p_adj'] = min(1.0, r['p'] * mfam)
        r['rel'] = reliability(r, _side(r['lo'], r['hi']))
    multiple = {'family': f'{primary} x cửa sổ 60 x horizon {H_LIST} x 7 bucket, universe full; n_tests={len(fam)}',
                'primary_metric': primary,
                'rows': [[r['_k'][2], r['b'], r['p'], float(a), float(b_)] for r, a, b_ in zip(fam, fam_holm, fam_bh)],
                'holm': [float(a) for a in fam_holm], 'bh': [float(a) for a in fam_bh],
                'note': 'rows = [horizon, bucket, p bootstrap 2 phía, p Holm, q BH]; hàng ngoài họ chính dùng Bonferroni theo kích thước họ'}
    for r in all_rows:
        r.pop('_k', None)

    # ---- correction
    correction = {'pe': {}, 'pb': {}}
    for m in ('pe', 'pb'):
        for h in H_LIST:
            correction[m][str(h)] = {'rows': correction_rows(pcts[m]['60'], fwd[h], path[h][0], path[h][1], hit, cens[h], val[m],
                                                             roll[m]['60']['med'], h)}
    for m in ('pe', 'pb'):
        for h in H_LIST:
            correction[m][str(h)]['dist'] = {'entry': [v for v in path[h][0] if np.isfinite(v)], 'ptt': [v for v in path[h][1] if np.isfinite(v)]}

    # ---- scatter, qreg, spearman
    scatter = {'pe': {}, 'pb': {}}; qreg = {'pe': {}, 'pb': {}}; spear = {'pe': {}, 'pb': {}}
    for m in ('pe', 'pb'):
        pc = pcts[m]['60']
        for h in H_LIST:
            ok = np.isfinite(pc) & np.isfinite(fwd[h]) & np.isfinite(fwd_ex[h])
            scatter[m][str(h)] = [[round(float(pc[t]), 1), round(float(fwd[h][t]), 3), round(float(fwd_ex[h][t]), 3), str(mdates[t])[:7]]
                                  for t in np.where(ok)[0]]
            qreg[m][str(h)] = quantreg(pc, fwd[h])
            if ok.sum() >= 12:
                rho, p = sps.spearmanr(pc[ok], fwd[h][ok]); rho2, p2 = sps.spearmanr(pc[ok], fwd_ex[h][ok])
                neff = max(4, int(ok.sum() / h))
                tt = lambda r_: r_ * math.sqrt((neff - 2) / max(1e-9, 1 - r_ * r_))
                spear[m][str(h)] = {'rho': rho, 'p': p, 'rho_ex': rho2, 'p_ex': p2, 'n': int(ok.sum()), 'n_eff': neff,
                                    'p_eff': float(2 * sps.t.sf(abs(tt(rho)), neff - 2))}

    # ---- joint P/E x P/B
    joint = {}
    pe60, pb60 = pcts['pe']['60'], pcts['pb']['60']
    qi = lambda p_: np.where(np.isfinite(p_), np.minimum(4, (np.where(np.isfinite(p_), p_, 0) // 20)), -1).astype(int)
    qpe, qpb = qi(pe60), qi(pb60)
    lastj = np.where((qpe >= 0) & (qpb >= 0))[0]
    cur = [int(qpe[lastj[-1]]), int(qpb[lastj[-1]])] if len(lastj) and lastj[-1] == T - 1 else None
    for h in H_LIST:
        v = (qpe >= 0) & (qpb >= 0) & np.isfinite(fwd[h]) & np.isfinite(fwd_ex[h]) & np.isfinite(path[h][0])
        ot = np.where(v)[0]; N = len(ot); cells = [[{'n': 0} for _ in range(5)] for _ in range(5)]
        if N >= 8:
            idx = stationary_bootstrap_idx(N, B, h, rng); cb = (qpe[ot] * 5 + qpb[ot]); Wb = (fwd[h][ot] > 0)[idx]; Cb = cb[idx]
            for i in range(5):
                for j in range(5):
                    sel = ot[(qpe[ot] == i) & (qpb[ot] == j)]; c = {'n': int(len(sel))}
                    if len(sel) >= 5:
                        M = Cb == i * 5 + j; cnt = M.sum(1)
                        with np.errstate(invalid='ignore', divide='ignore'):
                            wb = (Wb & M).sum(1) / cnt
                        c.update(win=(fwd[h][sel] > 0).mean(), win_rel=(fwd_ex[h][sel] > 0).mean(), med=np.median(fwd[h][sel]),
                                 med_ex=np.median(fwd_ex[h][sel]), corr15=(path[h][0][sel] <= -0.15).mean(), mdd=np.median(path[h][1][sel]),
                                 ci_win=_ci(wb))
                    cells[i][j] = c
        joint[str(h)] = {'cells': cells, 'cur': cur}

    # ---- event study
    regimes = {'low10': lambda p_: p_ <= 10, 'low20': lambda p_: p_ <= 20, 'high80': lambda p_: p_ >= 80, 'high90': lambda p_: p_ >= 90}
    event = {m: event_study(pcts[m]['60'], px_m, vni_m, regimes) for m in ('pe', 'pb')}

    # ---- tests
    tests = {}
    tests.update(stationarity_tests(val[primary]))
    tests['ar1'] = ar1_halflife(np.log(np.where(val[primary] > 0, val[primary], np.nan)))
    lv = np.log(np.where(val[primary] > 0, val[primary], np.nan)); okv = np.isfinite(lv)
    bp = bai_perron(lv[okv]); vd = mdates[okv]
    tests['breaks'] = {'dates': [str(vd[i]) for i in bp], 'method': 'Bai-Perron đơn giản: DP trên trung bình log, trim 15%, tối đa 4 gãy, chọn theo BIC; chỉ mô tả lịch sử, không dùng trong tín hiệu'}
    tests['spearman'] = spear
    reg = {'m1': {}, 'm2': {}}
    mom12 = np.full(T, np.nan); mom12[12:] = (px_m[12:] / px_m[:-12] - 1) - (vni_m[12:] / vni_m[:-12] - 1)
    for h in H_LIST:
        for name, y, X in (('m1', fwd[h], [rz[primary]]), ('m2', fwd_ex[h], [rz['pe'], rz['pb'], mom12])):
            Xm = np.column_stack(X); ok = np.isfinite(y) & np.isfinite(Xm).all(1)
            if ok.sum() >= 36 + (0 if name == 'm1' else 0):
                try:
                    r_ = hac_ols(y[ok], Xm[ok], h)
                    reg[name][str(h)] = {'coef': r_['coef'], 't': r_['t'], 'p': r_['p'], 'r2': r_['r2'], 'n': r_['n'], 'hac_lag': h,
                                         'vars': ['const', f'rz_{primary}'] if name == 'm1' else ['const', 'rz_pe', 'rz_pb', 'mom12_ex']}
                except Exception:  # noqa: BLE001
                    pass
    tests['reg'] = reg
    r1 = fwd[1]
    tests['stambaugh_bias'] = stambaugh(rz[primary], r1)

    # reality check
    cols = []; names = []
    for m in ('pe', 'pb'):
        for thr in LOW_CANDS:
            cols.append(('low', m, thr)); names.append(f'{m} <= P{thr}')
        for thr in HIGH_CANDS:
            cols.append(('high', m, thr)); names.append(f'{m} >= P{thr}')
    ex6 = fwd_ex[6]; okr = np.isfinite(ex6) & (np.isfinite(pcts['pe']['60']) | np.isfinite(pcts['pb']['60']))
    rc = None
    if okr.sum() >= 30:
        ot = np.where(okr)[0]; F = np.zeros((len(ot), len(cols)))
        for j, (sd, m, thr) in enumerate(cols):
            pc = pcts[m]['60'][ot]; sig = np.isfinite(pc) & ((pc <= thr) if sd == 'low' else (pc >= thr))
            F[:, j] = sig * (ex6[ot] if sd == 'low' else -ex6[ot])
        idx = stationary_bootstrap_idx(len(ot), B, 6, rng)
        rc = reality_check(F, idx); rc['best'] = names[rc['best']]; rc['n_rules'] = len(cols); rc['n'] = int(len(ot))
        rc['note'] = 'Hiệu suất = tín hiệu x excess 6M (âm cho vùng cao), benchmark 0; H0: không quy tắc nào hơn benchmark'
    tests['reality_check'] = rc

    # block-length sensitivity cho bucket hiện tại (chỉ số chính, horizon 6)
    sens = {}
    for m in ('pe', 'pb'):
        pc = pcts[m]['60']; cur_t = np.where(np.isfinite(pc))[0]
        if not len(cur_t):
            continue
        cb = int(bucket_index(pc[cur_t[-1]:cur_t[-1] + 1])[0])
        for mult in (0.5, 1, 2):
            rows, _ = bucket_stats(pc, fwd[6], fwd_ex[6], 6, B, rng, block=max(1, int(round(6 * mult))))
            r = rows[cb]
            sens.setdefault(m, {})[str(mult)] = {'block': max(1, int(round(6 * mult))), 'lift_ci': r.get('lift_ci'), 'lift_rel_ci': r.get('lift_rel_ci'),
                                                  'med_ci': r.get('med_ci'), 'p': r.get('p')}
    tests['block_sensitivity'] = sens

    # ---- zone, known win
    zone = {m: zone_series(pcts[m]['60'], fwd[6], fwd_ex[6], 6) for m in ('pe', 'pb')}
    known = {m: known_win(pcts[m]['60'], fwd[6], 6) for m in ('pe', 'pb')}

    # ---- OOS: strategy + model
    oos = _oos(key, primary, pcts, rz, fwd, fwd_ex, px, didx, vni, mdates, T)
    tests['oos_r2_by_metric'] = None
    # ---- snapshot
    snap = _snapshot(primary, val, pcts, buckets, correction, sens, asof)

    # ---- fundamental
    roe = to_arr(mo['roe_ttm']) if mo.get('roe_ttm') else np.full(T, np.nan)
    g = to_arr(mo['eps_growth_yoy']) if mo.get('eps_growth_yoy') else np.full(T, np.nan)
    ey = to_arr(mo['ey']) if mo.get('ey') else np.full(T, np.nan)
    ms = rolling_stats(ey, 60, 36)
    norm_ey = ey - ms['med']
    state = np.where(~np.isfinite(g), -1, np.where(g > 0.10, 2, np.where(g < -0.10, 0, 1)))
    cyc = {}
    for s, nm in ((2, 'eps_up'), (1, 'eps_flat'), (0, 'eps_down')):
        sel = (state == s) & np.isfinite(fwd[6]) & np.isfinite(fwd_ex[6]); n = int(sel.sum())
        cyc[nm] = {'n': n}
        if n >= 5:
            cyc[nm].update(med=np.median(fwd[6][sel]), win=(fwd[6][sel] > 0).mean(), med_ex=np.median(fwd_ex[6][sel]), win_rel=(fwd_ex[6][sel] > 0).mean())
    mc = to_arr(mo['mcap']) if mo.get('mcap') else None
    P = mc if mc is not None and np.isfinite(mc).sum() > 12 else px_m
    pe_pos = np.where(val['pe'] > 0, val['pe'], np.nan)
    lP = np.log(P); lpe = np.log(pe_pos); dP = np.diff(lP); dpe = np.diff(lpe)
    okA = np.isfinite(dP) & np.isfinite(dpe); dE = np.where(okA, dP - dpe, 0.0); dR = np.where(okA, dpe, 0.0)
    attr = {'dates': [str(d)[:7] for d in mdates[1:]], 'eps': np.cumsum(dE), 'rerating': np.cumsum(dR),
            'basis': 'log vốn hóa = log P/E + log lợi nhuận TTM; "eps" gồm cả thay đổi số cổ phiếu (phát hành); tháng thiếu P/E tính 0'}
    if dd.get('tr'):
        tr = to_arr(dd['tr'])[didx]; attr['div'] = np.cumsum(np.where(np.isfinite(np.diff(np.log(tr))) & np.isfinite(np.diff(np.log(px_m))), np.diff(np.log(tr)) - np.diff(np.log(px_m)), 0.0))
    fundamental = {'pb_roe': [[roe[t], val['pb'][t], str(mdates[t])[:7]] for t in range(T) if np.isfinite(roe[t]) and np.isfinite(val['pb'][t])],
                   'pe_growth': [[g[t], val['pe'][t], str(mdates[t])[:7]] for t in range(T) if np.isfinite(g[t]) and np.isfinite(val['pe'][t])],
                   'norm_ey': norm_ey, 'cycle': {'state': cyc, 'rule': 'eps_growth_yoy > +10% / trong ±10% / < -10%; thống kê excess 6M'}, 'attribution': attr}

    # ---- data quality + tried
    dq = dict(inp.get('data_quality') or {})
    warns = []
    first_pct = {m: (str(mdates[np.where(np.isfinite(pcts[m]['60']))[0][0]])[:7] if np.isfinite(pcts[m]['60']).any() else None) for m in ('pe', 'pb')}
    warns.append(f'Percentile 60T chỉ có từ {first_pct}; phần lớn bucket quá ít quan sát/episode độc lập nên phân loại insufficient là bình thường.')
    warns.append('Quan sát forward return chồng lấn (tháng liền kề dùng chung cửa sổ): CI bootstrap dừng đồng thời theo khối, không phải mẫu độc lập.')
    warns.append('Lợi nhuận tính trên chỉ số giá (không gồm cổ tức); rổ là danh sách mã hiện tại nếu input ghi survivorship.')
    if tests.get('ar1') and tests['ar1'].get('half_life') is None:
        warns.append('AR(1) của log chỉ số chính có phi ngoài (0,1): không tính half-life.')
    wn = {}
    for m in ('pe', 'pb'):
        oc = window_obs(val[m], 60); pc_ = pcts[m]['60']
        sh = [t for t in range(T) if np.isfinite(pc_[t]) and oc[t] < 60]
        wn[m] = {'n_months_short_window': len(sh), 'min_obs': MIN_OBS_PCT['60'], 'obs_min_max': [int(min(oc[t] for t in sh)), int(max(oc[t] for t in sh))] if sh else None,
                 'first': str(mdates[sh[0]])[:7] if sh else None, 'last': str(mdates[sh[-1]])[:7] if sh else None}
    window_note = (f"Percentile 'cửa sổ 60T' = vị trí trong tối đa 60 tháng gần nhất đến t, yêu cầu tối thiểu {MIN_OBS_PCT['60']} quan sát hữu hạn (không tính tháng N/M hoặc bị loại): "
                   f"{wn['pe']['n_months_short_window']} tháng (P/E) và {wn['pb']['n_months_short_window']} tháng (P/B) có percentile nhưng chỉ dựa trên {MIN_OBS_PCT['60']}-59 quan sát (cửa sổ ngắn hơn 60T).")
    dq['window_note'] = window_note; dq['min_obs_pct'] = dict(MIN_OBS_PCT); dq['short_window'] = wn
    warns.append(window_note)
    if excl:
        warns.append(f'Loại giai đoạn khỏi backtest theo chu kỳ: {len(excl)} tháng ({excl_note}).')
    dq['engine_warnings'] = warns
    tried = [f'window {w}' for w in WINDOWS] + [f'horizon {h}M' for h in H_LIST] + \
        [f'ngưỡng thấp P{x}' for x in LOW_CANDS] + [f'ngưỡng cao P{x}' for x in HIGH_CANDS] + \
        ['bucket edges ' + str(EDGES), f'bootstrap B={B}, block = horizon (x0,5, x2 độ nhạy)', 'universe full và liquid (chỉ cửa sổ 60)',
         'bucket cửa sổ 36/120/exp chỉ horizon 6 và 12 (giảm kích thước)', 'logistic L2 lambda=1 cố định (không dò)',
         'chiến lược: chọn ngưỡng thấp trong train theo max lift_rel, n>=15; expanding (chính) và rolling 120',
         'zone: ngưỡng validated trên dữ liệu đến t, Bonferroni theo số ứng viên', f'chỉ số chính = {primary} (đăng ký trước theo PROFILES)',
         'hồi quy M1 (ret ~ rz chỉ số chính), M2 (excess ~ rz_pe + rz_pb + mom12), HAC lag=h', 'quantile regression 10/25/50/75/90 trên percentile 60T',
         'event study 4 regime: P<=10, P<=20, P>=80, P>=90', 'ma trận P/E x P/B 5x5 theo quintile percentile 60T']
    tests['tried'] = tried
    tests['multiple'] = multiple

    cfg = dict(CONFIG); cfg['primary_metric'] = primary; cfg['default_valuation'] = primary; cfg['units'] = {'prob': 'fraction', 'ret': 'fraction', 'pct': 'percent'}; cfg['bootstrap'] = dict(CONFIG['bootstrap'], B=B)
    cfg['min_obs_pct'] = dict(MIN_OBS_PCT)
    cfg['horizon_rule'] = 'forward h tháng chỉ đủ kỳ khi có phiên >= ngày vào + h tháng (lịch); ngược lại pending, không điền số'
    cfg['win_rel_rule'] = 'win_rel/excess chỉ tính trên quan sát có cả lợi suất ngành lẫn VN-Index; thiếu VN-Index thì loại khỏi mẫu (trigger: status no_benchmark, đếm riêng)'
    cfg['pe_norm_rule'] = f'P/E chuẩn hóa > {PE_NM_MAX} (mẫu số < {100 / PE_NM_MAX:.1f}% vốn hóa) coi là N/M'
    if key in PRIMARY_REASON:
        cfg['primary_metric_reason'] = PRIMARY_REASON[key]
    cfg['excluded_periods'] = {'months': sorted(excl), 'source': excl_note,
                               'rule': 'tháng thuộc giai đoạn loại bị bỏ khỏi percentile gốc (chuỗi hiển thị vẫn giữ); mọi forward có cửa sổ [t, t+h] giao giai đoạn này bị loại khỏi kiểm định/trigger'} if excl else None
    cfg['buckets_scope'] = 'cửa sổ 60: mọi horizon, full + liquid; cửa sổ 36/120/exp: horizon 6 và 12, full'

    series = {'dates': [str(d)[:7] if False else str(d) for d in mdates], 'pe': val_raw['pe'], 'pb': val_raw['pb'],
              'ey': to_arr(mo['ey']) if mo.get('ey') else None, 'pe_pos': to_arr(mo['pe_pos']) if mo.get('pe_pos') else None,
              'pe_median': to_arr(mo['pe_median']) if mo.get('pe_median') else None,
              'roll': {m: {w: {k: (v if k != 'pct' else v) for k, v in roll[m][w].items()} for w in WINDOWS} for m in ('pe', 'pb')},
              'rz': rz, 'z': zz, 'zone': {m: list(zone[m]) for m in zone}, 'known_win6': known,
              'fwd': {str(h): fwd[h] for h in H_LIST}, 'fwd_ex': {str(h): fwd_ex[h] for h in H_LIST}, 'px': px_m, 'vni': vni_m}
    for k in ('loss_ratio', 'loss_mcap_ratio', 'neg_equity_mcap_ratio', 'roe_agg', 'pe_norm', 'pe_norm_cov', 'pb_resid', 'pb_resid_r2', 'pb_just', 'pe_rel', 'pb_rel'):
        if mo.get(k) is not None:
            a = to_arr(mo[k])
            series[k] = np.where(a > PE_NM_MAX, np.nan, a) if k == 'pe_norm' else a
    series['excluded'] = [str(d)[:7] for d, e in zip(mdates, exm) if e]
    out = {'window_note': window_note, 'schema': 1, 'key': key, 'label': inp.get('label'), 'methodology_version': METHODOLOGY, 'built_at': built_at, 'asof': asof, 'config': cfg,
           'sources': inp.get('sources'), 'snapshot': snap, 'series': series, 'buckets': buckets, 'correction': correction, 'scatter': scatter,
           'qreg': qreg, 'joint': joint, 'event_study': event, 'oos': oos, 'tests': tests, 'fundamental': fundamental, 'data_quality': dq}
    for k in ('methods', 'metric_catalog'):
        if inp.get(k) is not None:
            out[k] = inp[k]
    # ---- v2: trigger, ngưỡng, mô hình, chiến lược, attribution (module riêng; lỗi không làm hỏng phần v1)
    try:
        import valuation_triggers as vt
        extra = {}
        for k in ('pe_norm', 'pb_resid', 'pe_rel', 'pb_rel'):
            if mo.get(k) is None:
                continue
            a = to_arr(mo[k])
            if k == 'pe_norm':
                a = np.where(a > PE_NM_MAX, np.nan, a)
            a = np.where(exm, np.nan, a)
            if np.isfinite(a).sum() >= 48:
                extra[k] = a
        pc2 = {'pe': pcts['pe']['60'], 'pb': pcts['pb']['60']}
        for k, a in extra.items():
            pc2[k] = rolling_stats(a, 60, 36)['pct']
        ctx = {'key': key, 'primary': primary, 'mdates': mdates, 'T': T, 'didx': didx, 'dates': dates, 'px': px, 'vni': vni, 'px_m': px_m, 'vni_m': vni_m,
               'tr_m': to_arr(dd['tr'])[didx] if dd.get('tr') else None, 'val': val, 'pcts': pc2, 'fwd': fwd, 'fwd_ex': fwd_ex, 'path': path, 'hit': hit,
               'cens': cens, 'h_ok': h_ok, 'h_excl': h_excl, 'roe': roe, 'eps_g': g, 'mcap': to_arr(mo['mcap']) if mo.get('mcap') else px_m,
               'n_const': to_arr(mo['n_const']) if mo.get('n_const') else None,
               'top1': to_arr(mo['top1_mcap_share']) if mo.get('top1_mcap_share') else None, 'seed': seed, 'B': B}
        out.update(vt.build_v2(ctx))
    except Exception as e:  # noqa: BLE001
        import sys
        import traceback
        traceback.print_exc(file=sys.stderr)
        out['data_quality'] = dict(out['data_quality'], v2_error=f'{type(e).__name__}: {e}')
    return clean(out)


def _snapshot(primary, val, pcts, buckets, correction, sens, asof):
    out = {'window': 60, 'primary_metric': primary}
    for m in ('pe', 'pb'):
        pc = pcts[m]['60']; ok = np.where(np.isfinite(pc))[0]
        d = {}
        if len(ok) and ok[-1] == len(pc) - 1:
            t = ok[-1]; k = int(bucket_index(pc[t:t + 1])[0])
            row = buckets[m]['60']['6']['full'][k]
            crow = correction[m]['6']['rows'][k]
            d = {'v': val[m][t], 'pct': pc[t], 'bucket': row['b'], 'win6': row.get('win'), 'win6_base': row.get('base'), 'win6_ci': row.get('win_ci'),
                 'rel6': row.get('win_rel'), 'rel6_base': row.get('base_rel'), 'med6': row.get('med'), 'med6_ci': row.get('med_ci'),
                 'corr15': (crow.get('entry') or {}).get('15'), 'corr15_base': ((crow.get('base') or {}).get('entry') or {}).get('15'),
                 'n': row.get('n'), 'ep': row.get('ep'), 'reliability': row.get('rel')}
        out[m] = d
    p = out.get(primary) or {}
    out['pe_val'] = (out.get('pe') or {}).get('v'); out['pb_val'] = (out.get('pb') or {}).get('v')
    for k in ('win6', 'win6_base', 'win6_ci', 'rel6', 'rel6_base', 'med6', 'med6_ci', 'corr15', 'corr15_base', 'reliability'):
        out[k] = p.get(k)
    out['pe_pct'] = (out.get('pe') or {}).get('pct'); out['pb_pct'] = (out.get('pb') or {}).get('pct')
    out['bucket_pe'] = (out.get('pe') or {}).get('bucket'); out['bucket_pb'] = (out.get('pb') or {}).get('bucket')
    out['pe'] = out.pop('pe_val'); out['pb'] = out.pop('pb_val')
    out['by_metric'] = {'pe': None, 'pb': None}
    return out


def _oos(key, primary, pcts, rz, fwd, fwd_ex, px, didx, vni, mdates, T, h=6):
    cfg = CONFIG['oos']; out = {'rules': CONFIG['strategy']['rule'], 'scheme': {'train_min': cfg['train_min'], 'test': cfg['test'], 'refit': 'Q', 'purge': h}}
    pc = pcts[primary]['60']; ex = fwd_ex[h]
    res = {}
    for name, roll in (('expanding', None), ('rolling120', 120)):
        sig = np.full(T, np.nan); start = None; thr = None
        for t in range(T):
            lo = 0 if roll is None else max(0, t - roll)
            tr = np.isfinite(pc) & np.isfinite(ex) & (np.arange(T) <= t - h) & (np.arange(T) >= lo)
            if tr.sum() < cfg['train_min']:
                continue
            if start is None:
                start = t
            if (t - start) % 3 == 0:
                thr = select_threshold(pc, ex, t, h, lo)
            sig[t] = 1.0 if (thr is not None and np.isfinite(pc[t]) and pc[t] <= thr) else 0.0
        res[name] = (sig, start)
    start = res['expanding'][1]
    if start is None or start >= T - 3:
        out['note'] = 'Không đủ lịch sử cho walk-forward (train_min 60 quan sát có nhãn hoàn tất + purge); không có số OOS.'
        out['model'] = {'show': False, 'reason': 'insufficient_history'}
        return out
    d0 = didx[start]; vni_d = vni
    r_s, pos, cost, _ = simulate_strategy(px, didx, res['expanding'][0], start)
    px_ret = np.zeros(len(px)); px_ret[1:] = np.where(np.isfinite(px[1:]) & np.isfinite(px[:-1]), px[1:] / px[:-1] - 1, 0.0)
    r_bh = px_ret[d0 + 1:]
    vr = np.zeros(len(vni_d)); vr[1:] = np.where(np.isfinite(vni_d[1:]) & np.isfinite(vni_d[:-1]), vni_d[1:] / vni_d[:-1] - 1, 0.0)
    r_v = vr[d0 + 1:]
    metrics = {'strat': metrics_from_returns(r_s, pos, cost), 'bh': metrics_from_returns(r_bh), 'vni': metrics_from_returns(r_v)}
    if res['rolling120'][1] is not None:
        r2, p2, c2, _ = simulate_strategy(px, didx, res['rolling120'][0], res['rolling120'][1])
        metrics['strat_roll120'] = metrics_from_returns(r2, p2, c2); metrics['strat_roll120']['start'] = str(mdates[res['rolling120'][1]])
    out['metrics'] = metrics
    ms = np.arange(start, T)
    di = didx[ms] - (d0 + 1); di = np.clip(di, 0, len(r_s) - 1)
    ws = np.cumprod(1 + r_s); wb = np.cumprod(1 + r_bh); wv = np.cumprod(1 + r_v)
    out['wealth'] = {'dates': [str(mdates[m]) for m in ms], 'strat': 100 * ws[di], 'bh': 100 * wb[di], 'vni': 100 * wv[di]}
    out['dd'] = {'strat': ws[di] / np.maximum.accumulate(ws[di]) - 1, 'bh': wb[di] / np.maximum.accumulate(wb[di]) - 1}
    rolling = []
    for i in range(len(ms)):
        j = i - 12
        rolling.append(None if j < 0 else (ws[di[i]] / ws[di[j]] - 1) - (wb[di[i]] / wb[di[j]] - 1))
    out['rolling_ex'] = rolling
    out['start'] = str(mdates[start]); out['threshold_last'] = None
    # model logistic
    feats = np.column_stack([pcts['pe']['60'] / 100, pcts['pb']['60'] / 100]); y = np.where(np.isfinite(ex), (ex > 0).astype(float), np.nan)
    p, b, st = walk_forward_model(feats, y, h, cfg['train_min'])
    ev = np.isfinite(p) & np.isfinite(y)
    if ev.sum() >= 12:
        pp = np.clip(p[ev], 1e-4, 1 - 1e-4); bb = np.clip(b[ev], 1e-4, 1 - 1e-4); yy = y[ev]
        br = float(((pp - yy) ** 2).mean()); bbr = float(((bb - yy) ** 2).mean())
        ll = float(-(yy * np.log(pp) + (1 - yy) * np.log(1 - pp)).mean()); bl = float(-(yy * np.log(bb) + (1 - yy) * np.log(1 - bb)).mean())
        out['model'] = {'brier': br, 'logloss': ll, 'auc': auc_score(pp, yy), 'base_brier': bbr, 'base_logloss': bl, 'calib': calibration(pp, yy),
                        'n': int(ev.sum()), 'show': bool(br < bbr and ll < bl)}
    else:
        out['model'] = {'show': False, 'reason': 'insufficient_oos_obs', 'n': int(ev.sum())}
    out['oos_r2'] = {m: oos_r2(rz[m], fwd[h], h, cfg['train_min']) for m in ('pe', 'pb')}
    return out
