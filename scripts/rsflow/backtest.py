"""Backtest RS & Flow (chỉ nghiên cứu, không lên UI). Mọi hàm thuần numpy/scipy.
Quy ước: tín hiệu đo cuối tuần t (đã đủ tuần), vào lệnh cuối tuần t+1 (trễ 1 tuần), thoát cuối tuần t+1+h.
Trọng số kết hợp cố định trước (z-score trọng số bằng nhau), KHÔNG tối ưu."""
from __future__ import annotations
import math
import numpy as np
from scipy import stats

HORIZONS = [1, 4, 13, 26]
COST_SIDE = 0.0040            # 25 bps phí + 15 bps trượt giá mỗi chiều
IS_YEARS = (2019, 2022)       # in-sample, chốt trước khi xem kết quả
OOS_FROM = 2023               # out-of-sample từ 2023 đến tuần mới nhất
SEED = 20261211
NBOOT = 2000
MODELS = ['M1', 'M2', 'M3', 'M4']
MODEL_NAMES = {'M1': 'RS thô so VN100', 'M2': 'Động lượng phần dư', 'M3': 'M2 + thị phần GTGD tương đối (RTS)', 'M4': 'M3 + CMF20'}


# ---------- thống kê cơ bản ----------
def nw_t(x, lag):
    """(mean, t-stat Newey-West Bartlett) của chuỗi x (bỏ NaN)."""
    x = np.asarray(x, float); x = x[~np.isnan(x)]
    n = len(x)
    if n < 8:
        return (float(np.mean(x)) if n else float('nan')), float('nan')
    m = x.mean(); e = x - m
    L = min(int(lag), n - 2)
    s = e @ e / n
    for l in range(1, L + 1):
        s += 2 * (1 - l / (L + 1)) * (e[l:] @ e[:-l]) / n
    v = s / n
    return float(m), (float(m / math.sqrt(v)) if v > 0 else float('nan'))


def p_from_t(t, n, h):
    """p hai phía; df bảo thủ = số quan sát độc lập xấp xỉ (n/h) - 1, tối thiểu 3."""
    if t is None or not np.isfinite(t):
        return float('nan')
    df = max(3, int(n // max(1, h)) - 1)
    return float(2 * stats.t.sf(abs(t), df))


def bh_adjust(p):
    """Benjamini-Hochberg: trả q-value cùng thứ tự (NaN giữ NaN)."""
    p = np.asarray(p, float); q = np.full(len(p), np.nan)
    ok = np.where(~np.isnan(p))[0]
    if not len(ok):
        return q
    o = ok[np.argsort(p[ok])]; m = len(o)
    adj = p[o] * m / (np.arange(m) + 1)
    adj = np.minimum.accumulate(adj[::-1])[::-1]
    q[o] = np.minimum(adj, 1.0)
    return q


def block_boot_mean(x, block, rng, nboot=NBOOT):
    """CI 95% của trung bình bằng bootstrap khối vòng tròn."""
    x = np.asarray(x, float); x = x[~np.isnan(x)]
    n = len(x)
    if n < 8:
        return [float('nan'), float('nan')]
    b = max(1, min(int(block), n))
    nb = int(math.ceil(n / b))
    st = rng.integers(0, n, size=(nboot, nb))
    idx = (st[:, :, None] + np.arange(b)[None, None, :]) % n
    m = x[idx.reshape(nboot, -1)[:, :n]].mean(1)
    return [float(np.percentile(m, 2.5)), float(np.percentile(m, 97.5))]


def spearman(a, b, min_n=8):
    ok = ~(np.isnan(a) | np.isnan(b))
    if ok.sum() < min_n:
        return float('nan')
    ra = stats.rankdata(a[ok]); rb = stats.rankdata(b[ok])
    if ra.std() == 0 or rb.std() == 0:
        return float('nan')
    return float(np.corrcoef(ra, rb)[0, 1])


def xsz(x, mask, clip=3.0):
    """z-score cắt ngang trong mask, winsorize ±clip."""
    out = np.full(x.shape, np.nan)
    for t in range(x.shape[0]):
        m = mask[t] & ~np.isnan(x[t])
        if m.sum() < 3:
            continue
        v = x[t, m]; s = v.std(ddof=1)
        if s == 0:
            continue
        out[t, m] = np.clip((v - v.mean()) / s, -clip, clip)
    return out


# ---------- nạp dữ liệu ----------
def _mat(dct, tick, W):
    return np.array([[np.nan if v is None else float(v) for v in dct[t]] for t in tick], float).T  # (W,N)


def load_panel(d):
    tick = [r['t'] for r in d['tickers']]
    W = len(d['weeks'])
    comp = np.array([w['complete'] for w in d['weeks']], bool)
    P = {'tick': tick, 'W': W, 'N': len(tick), 'comp': comp,
         'Lc': int(np.where(comp)[0].max()),
         'year': np.array([int(w['start'][:4]) for w in d['weeks']]),
         'start': [w['start'] for w in d['weeks']],
         'px': _mat(d['px'], tick, W),
         'vn100': np.array([np.nan if v is None else v for v in d['bench']['VN100']], float),
         'loo': _mat(d['index']['loo'], tick, W),
         'elig': np.array([d['eligible'][t] for t in tick], float).T == 1,
         'raw': {
             'M1': _mat(d['rank']['rs_market']['VN100']['score'], tick, W),
             'M2': _mat(d['rank']['resid']['VN100']['score'], tick, W),
             'rts': _mat(d['flow']['rts_ema3'], tick, W),
             'cmf': _mat(d['pressure']['cmf20'], tick, W)},
         'states': np.array([[(s or '') for s in d['states'][t]] for t in tick], object).T}
    return P


def build_models(P):
    """Mẫu chung: mã đủ điều kiện thanh khoản tại t và có đủ 4 biến. Trả (mask, {model: score})."""
    r = P['raw']
    mask = P['elig'] & P['comp'][:, None]
    for k in ['M1', 'M2', 'rts', 'cmf']:
        mask = mask & ~np.isnan(r[k])
    z2 = xsz(r['M2'], mask); zr = xsz(r['rts'], mask); zc = xsz(r['cmf'], mask)
    S = {'M1': np.where(mask, r['M1'], np.nan), 'M2': z2, 'M3': (z2 + zr) / 2, 'M4': (z2 + zr + zc) / 3}
    return mask, S, {'M2': z2, 'rts': zr, 'cmf': zc}


def forward_excess(P, h, bench):
    """F[t,i] = lợi suất mã - lợi suất benchmark từ cuối tuần t+1 đến t+1+h. Cần t+1+h <= tuần đủ cuối."""
    W = P['W']; F = np.full((W, P['N']), np.nan)
    px = P['px']; Lc = P['Lc']
    for t in range(W):
        a, b = t + 1, t + 1 + h
        if b > Lc:
            break
        r = px[b] / px[a] - 1
        if bench == 'VN100':
            br = P['vn100'][b] / P['vn100'][a] - 1
        else:
            br = P['loo'][b] / P['loo'][a] - 1
        F[t] = r - br
    return F


def period_masks(P):
    y = P['year']
    return {'ALL': y >= IS_YEARS[0], 'IS': (y >= IS_YEARS[0]) & (y <= IS_YEARS[1]), 'OOS': y >= OOS_FROM}


def ic_series(S, F):
    return np.array([spearman(S[t], F[t]) for t in range(S.shape[0])])


def ic_stats(ic, h, pmask, rng):
    x = ic[pmask]; x = x[~np.isnan(x)]
    lag = max(4, h)
    m, t = nw_t(x, lag)
    return {'n': int(len(x)), 'ic': _r(m), 't_nw': _r(t), 'p': _r(p_from_t(t, len(x), h)),
            'hit': _r(float((x > 0).mean()) if len(x) else float('nan')),
            'ci95': [_r(v) for v in block_boot_mean(x, lag, rng)]}


def _r(v, nd=4):
    return None if v is None or (isinstance(v, float) and not np.isfinite(v)) else round(float(v), nd)


# ---------- danh mục tercile ----------
def terciles(score_row, ok):
    idx = np.where(ok)[0]
    n = len(idx)
    k = max(1, int(round(n / 3)))
    o = idx[np.argsort(-score_row[idx], kind='stable')]
    return o[:k], o[n - k:], o[k:n - k]


def portfolio(S, Fs, h, grid_step=None):
    """Tái cân bằng không chồng lấn mỗi h tuần. Fs = {bench: F}. Trả danh sách kỳ."""
    W = S.shape[0]; rows = []
    prev_top = prev_bot = None
    t = 0
    step = grid_step or h
    first = True
    while t < W:
        F = Fs['VN100']
        ok = ~np.isnan(S[t]) & ~np.isnan(F[t]) & ~np.isnan(Fs['LOO'][t])
        if ok.sum() >= 6:
            top, bot, mid = terciles(S[t], ok)
            tw = np.zeros(S.shape[1]); tw[top] = 1 / len(top)
            bw = np.zeros(S.shape[1]); bw[bot] = 1 / len(bot)
            tt = 1.0 if prev_top is None else float(np.abs(tw - prev_top).sum())
            tb = 1.0 if prev_bot is None else float(np.abs(bw - prev_bot).sum())
            row = {'t': t, 'trade_top': tt, 'trade_bot': tb, 'n': int(ok.sum())}
            for b, Fb in Fs.items():
                row[b] = {'top': float(Fb[t, top].mean()), 'mid': float(Fb[t, mid].mean()) if len(mid) else float('nan'),
                          'bot': float(Fb[t, bot].mean())}
            rows.append(row); prev_top, prev_bot = tw, bw
        t += step
    return rows


def _maxdd(r):
    c = np.cumprod(1 + np.asarray(r)); pk = np.maximum.accumulate(c)
    return float((c / pk - 1).min()) if len(c) else float('nan')


def port_stats(rows, h, bench, pmask, P):
    rr = [x for x in rows if pmask[x['t']]]
    if len(rr) < 3:
        return {'n': len(rr)}
    top = np.array([x[bench]['top'] for x in rr]); bot = np.array([x[bench]['bot'] for x in rr])
    mid = np.array([x[bench]['mid'] for x in rr])
    tt = np.array([x['trade_top'] for x in rr]); tb = np.array([x['trade_bot'] for x in rr])
    tmb = top - bot
    tmb_net = tmb - COST_SIDE * (tt + tb)
    top_net = top - COST_SIDE * tt
    ann = 52.0 / h

    def tt_(x):
        m = x.mean(); s = x.std(ddof=1)
        return float(m / (s / math.sqrt(len(x)))) if s > 0 else float('nan')
    return {'n': len(rr), 'top': _r(top.mean()), 'mid': _r(np.nanmean(mid)), 'bot': _r(bot.mean()),
            'tmb_gross': _r(tmb.mean()), 'tmb_net': _r(tmb_net.mean()), 'tmb_net_ann': _r(tmb_net.mean() * ann),
            'tmb_net_t': _r(tt_(tmb_net)), 'tmb_hit': _r((tmb > 0).mean()),
            'top_hit_vs_bench': _r((top > 0).mean()),
            'top_net': _r(top_net.mean()), 'top_net_ann': _r(top_net.mean() * ann), 'top_net_t': _r(tt_(top_net)),
            'turnover_oneway_per_rebal': _r(0.5 * tt[1:].mean()) if len(tt) > 1 else None,
            'maxdd_tmb_net': _r(_maxdd(tmb_net), 3), 'maxdd_tmb_gross': _r(_maxdd(tmb), 3)}


# ---------- Fama-MacBeth ----------
def fama_macbeth(Z, F, h, pmask, rng, names=('M2', 'rts', 'cmf')):
    """Hồi quy cắt ngang tuần: F ~ 1 + z(M2) + z(RTS) + z(CMF20). Trả hệ số TB + t NW (lag max(4,h))."""
    W = F.shape[0]; B = np.full((W, len(names) + 1), np.nan)
    for t in range(W):
        cols = [Z[k][t] for k in names]
        ok = ~np.isnan(F[t])
        for c in cols:
            ok &= ~np.isnan(c)
        if ok.sum() < 8:
            continue
        X = np.column_stack([np.ones(ok.sum())] + [c[ok] for c in cols])
        B[t] = np.linalg.lstsq(X, F[t, ok], rcond=None)[0]
    out = {}
    lag = max(4, h)
    for j, nm in enumerate(('const',) + tuple(names)):
        x = B[pmask, j]; x = x[~np.isnan(x)]
        m, t = nw_t(x, lag)
        out[nm] = {'n': int(len(x)), 'coef': _r(m, 5), 't_nw': _r(t), 'p': _r(p_from_t(t, len(x), h))}
    return out


# ---------- chế độ thị trường ----------
def regime_masks(P, w=26):
    b = P['vn100']; r = np.full(P['W'], np.nan)
    r[w:] = b[w:] / b[:-w] - 1
    return {'VN100_up': r > 0, 'VN100_down': r <= 0}


# ---------- trạng thái A–D ----------
def event_study(P, states_arr, F_by_h, rng):
    """Sự kiện = tuần đầu của một chuỗi trạng thái; phần bù = vượt LOO ngành trừ trung bình các mã đủ điều kiện cùng tuần."""
    pm = period_masks(P); res = {}
    elig = P['elig'] & P['comp'][:, None]
    for s in 'ABCD':
        res[s] = {}
        for h, F in F_by_h.items():
            lag = max(4, h)
            Fm = np.where(elig, F, np.nan)
            wk_mean = np.array([np.nanmean(Fm[t]) if (~np.isnan(Fm[t])).sum() >= 5 else np.nan for t in range(P['W'])])
            ev = []
            for i in range(P['N']):
                for t in range(1, P['W']):
                    if states_arr[t, i] == s and states_arr[t - 1, i] != s and elig[t, i] and not np.isnan(F[t, i]) and not np.isnan(wk_mean[t]):
                        ev.append((t, F[t, i], F[t, i] - wk_mean[t]))
            res[s][h] = {}
            for pn, mk in pm.items():
                e = [x for x in ev if mk[x[0]]]
                if not e:
                    res[s][h][pn] = {'n': 0}
                    continue
                wk = np.array([x[0] for x in e]); raw = np.array([x[1] for x in e]); ab = np.array([x[2] for x in e])
                # bootstrap theo khối tuần (gom sự kiện cùng tuần để tính tương quan chéo mã)
                lo, hi = np.where(mk)[0].min(), np.where(mk)[0].max()
                nwk = hi - lo + 1
                sums = np.zeros(nwk); cnt = np.zeros(nwk)
                np.add.at(sums, wk - lo, ab); np.add.at(cnt, wk - lo, 1)
                b = max(1, min(lag, nwk)); nb = int(math.ceil(nwk / b))
                st = rng.integers(0, nwk, size=(NBOOT, nb))
                idx = ((st[:, :, None] + np.arange(b)[None, None, :]) % nwk).reshape(NBOOT, -1)[:, :nwk]
                num = sums[idx].sum(1); den = cnt[idx].sum(1)
                bm = num[den > 0] / den[den > 0]
                ci = [float(np.percentile(bm, 2.5)), float(np.percentile(bm, 97.5))]
                p = float(min(1.0, 2 * min((bm <= 0).mean(), (bm >= 0).mean())))
                res[s][h][pn] = {'n': int(len(e)), 'n_weeks': int(len(set(wk.tolist()))), 'mean_excess_loo': _r(raw.mean()),
                                 'mean_abnormal': _r(ab.mean()), 'ci95': [_r(ci[0]), _r(ci[1])], 'p_boot': _r(p),
                                 'hit': _r((ab > 0).mean())}
    return res


EXPECTED = {'A': 1, 'B': 1, 'C': -1, 'D': -1}


def state_verdict(res):
    """Gọi là 'tín hiệu' chỉ khi OOS: n>=30 ở cả h=4 và h=13, CI 95% loại trừ 0 đúng chiều kỳ vọng ở cả hai."""
    v = {}
    for s, sign in EXPECTED.items():
        okk = True; why = []
        for h in (4, 13):
            r = res[s][h]['OOS']
            if r.get('n', 0) < 30:
                okk = False; why.append(f'h={h}: n={r.get("n", 0)}<30')
                continue
            lo, hi = r['ci95']
            good = (lo is not None and lo > 0) if sign > 0 else (hi is not None and hi < 0)
            if not good:
                okk = False; why.append(f'h={h}: CI [{lo},{hi}] không loại trừ 0 đúng chiều')
        v[s] = {'signal': okk, 'reason': '; '.join(why) if why else 'OOS đúng chiều, CI loại trừ 0 ở h=4 và 13'}
    return v


# ---------- chạy đầy đủ cho một panel ----------
def analyse_ic(P, rng, horizons=HORIZONS, benches=('VN100', 'LOO')):
    mask, S, Z = build_models(P)
    pm = period_masks(P); out = {}
    for b in benches:
        for h in horizons:
            F = forward_excess(P, h, b)
            Fm = np.where(mask, F, np.nan)
            for m in MODELS:
                ic = ic_series(S[m], Fm)
                out[(m, b, h)] = {pn: ic_stats(ic, h, mk, rng) for pn, mk in pm.items()}
                out[(m, b, h)]['_ic'] = ic
    return out, mask, S, Z
