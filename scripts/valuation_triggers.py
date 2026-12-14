#!/usr/bin/env python3
"""Valuation Backtest v2 - trigger, bảng ngưỡng lân cận, lift, đa kiểm định, phân loại bằng chứng.

Hàm thuần numpy/scipy; KHÔNG số giả. Mọi ngưỡng tại thời điểm t chỉ fit từ nhãn đã hoàn tất (s <= t-h);
kết quả forward chưa đủ kỳ hạn = status 'pending' (không điền). Gọi từ valuation_backtest.build_output qua build_v2(ctx).

Trigger (chỉ số chính, percentile 60T):
  T1 Deep Value Entry          : percentile cắt xuống <= ngưỡng thấp (fit PIT, mặc định P20) sau khi đã 'armed'.
  T2 Confirmed Recovery        : vừa rẻ gần đây + pha chu kỳ chuyển từ slowdown/contraction sang recovery/expansion + EPS yoy cải thiện.
  T3 Extreme Valuation Risk    : percentile cắt lên >= ngưỡng cao (fit PIT, mặc định P80).
  T4 Deterioration Confirmation: vừa đắt gần đây + pha chu kỳ chuyển từ recovery/expansion sang slowdown/contraction + giá ngành yếu hơn VN-Index 3T.
Episode: sau khi bắn, trigger chỉ 'armed' lại khi percentile ra xa ngưỡng >= HYST điểm (hysteresis); cooldown tối thiểu giữa 2 sự kiện cùng loại;
mỗi sự kiện có expiry. Status (active/expired/resolved/invalidated) là nhãn hậu kiểm, không dùng để ra quyết định.
"""
import math

import numpy as np
from scipy import stats as sps

import valuation_backtest as vb

H_LIST = vb.H_LIST
LOW_CANDS, HIGH_CANDS = vb.LOW_CANDS, vb.HIGH_CANDS
PRE = {'low': 20, 'high': 80}              # ngưỡng đăng ký trước khi chưa fit được
HYST = 10                                  # điểm percentile
COOLDOWN = {'T1': 3, 'T2': 6, 'T3': 3, 'T4': 6}
EXPIRY = {'T1': 6, 'T2': 6, 'T3': 6, 'T4': 6}
FAV = {'T1': 1, 'T2': 1, 'T3': -1, 'T4': -1}  # chiều kỳ vọng của excess
GOOD = {'recovery', 'expansion'}
BAD = {'slowdown', 'contraction'}
# Chế độ momentum (đăng ký trước): accel ~ cải thiện, decel ~ xấu đi, stable trung tính.
# T2 = (decel|stable) -> accel; T4 = (accel|stable) -> decel.
MOM_FROM = {'T2': {'decel', 'stable'}, 'T4': {'accel', 'stable'}}
MOM_TO = {'T2': {'accel'}, 'T4': {'decel'}}
KEY_H = (6, 12)
MIN_MONTHS_EXPL, MIN_MONTHS_ROBUST = 60, 120
MIN_EP_EXPL, MIN_EP_ROBUST = 5, 10
FIT_MIN_N, FIT_MIN_EP, FIT_MIN_LIFT = 15, 3, 0.10
LOSS_PCTS = (10, 15, 20)

TYPE_NAMES = {'T1': 'Deep Value Entry', 'T2': 'Confirmed Recovery', 'T3': 'Extreme Valuation Risk', 'T4': 'Deterioration Confirmation'}


# ---------------------------------------------------------------- tiện ích
def by_adjust(p):
    """Benjamini-Yekutieli (phụ thuộc bất kỳ)."""
    p = np.asarray(p, float); m = len(p)
    if m == 0:
        return np.array([])
    c = (1.0 / np.arange(1, m + 1)).sum()
    return np.minimum(1.0, vb.bh(p) * c)


def load_cycle(key, mdates, with_mode=False):
    """Nhãn chu kỳ PIT theo tháng từ valuation_cycle_join (ghép khóa/view theo CYCLE_MAP, known <= ngày định giá từng tháng).
    Trả (mảng str|None, ghi chú) hoặc (None, lý do); with_mode=True trả thêm chế độ ('cycle'|'momentum'|None) ở phần tử thứ 3."""
    def ret(a, n, m=None):
        return (a, n, m) if with_mode else (a, n)
    try:
        import valuation_cycle_join as vcj  # noqa: PLC0415
    except ImportError:
        return ret(None, 'cycle chưa sẵn sàng (chưa có scripts/valuation_cycle_join.py)')
    try:
        meta = vcj.cycle_meta(key, [str(d) for d in mdates])
    except Exception as e:  # noqa: BLE001
        return ret(None, f'cycle lỗi: {type(e).__name__}: {e}')
    lab = meta.get('labels')
    if not lab:
        return ret(None, f"cycle chưa sẵn sàng ({meta.get('note') or 'không có nhãn cho ngành này'})")
    arr = np.array([lab.get(str(d)[:7]) for d in mdates], dtype=object)
    arr = np.array([str(v).lower() if v is not None else None for v in arr], dtype=object)
    if sum(v is not None for v in arr) < 12:
        return ret(None, 'cycle chưa sẵn sàng (quá ít nhãn)')
    return ret(arr, f"valuation_cycle_join: {meta.get('cycle_key')}/{meta.get('view')} (mode={meta.get('mode')})", meta.get('mode'))


def months_between(a, b):
    return int(b - a)


# ---------------------------------------------------------------- ngưỡng tại thời điểm t
def fit_threshold(pct, ex, t, h, side, rule=None):
    """Ngưỡng ứng viên tốt nhất chỉ dùng nhãn hoàn tất tại t. Trả (thr, 'fitted'|'preregistered')."""
    T = len(pct); ar = np.arange(T)
    tr = np.isfinite(pct) & np.isfinite(ex) & (ar <= t - h)
    if tr.sum() < 30:
        return PRE[side], 'preregistered'
    base = (ex[tr] > 0).mean(); best = None; bl = FIT_MIN_LIFT - 1e-12
    for thr in (LOW_CANDS if side == 'low' else HIGH_CANDS):
        mem = np.isfinite(pct) & ((pct <= thr) if side == 'low' else (pct >= thr))
        sel = mem & tr; n = int(sel.sum()); ep = int((vb.episode_starts(mem) & tr).sum())
        if n < FIT_MIN_N or ep < FIT_MIN_EP:
            continue
        lift = (ex[sel] > 0).mean() - base; fav = lift if side == 'low' else -lift
        if fav > bl:
            bl, best = fav, thr
    if best is None:
        return PRE[side], 'preregistered'
    return best, 'fitted'


def threshold_series(pct, ex, h=6, refit=3):
    """Chuỗi ngưỡng theo thời gian (đổi mỗi `refit` tháng, chỉ dữ liệu <= t)."""
    T = len(pct); lo = np.full(T, np.nan); hi = np.full(T, np.nan); src_lo = [None] * T; src_hi = [None] * T
    first = next((i for i in range(T) if np.isfinite(pct[i])), None)
    if first is None:
        return lo, hi, src_lo, src_hi
    cur = None
    for t in range(first, T):
        if cur is None or (t - first) % refit == 0:
            cur = (fit_threshold(pct, ex, t, h, 'low'), fit_threshold(pct, ex, t, h, 'high'))
        lo[t], src_lo[t] = cur[0]; hi[t], src_hi[t] = cur[1]
    return lo, hi, src_lo, src_hi


# ---------------------------------------------------------------- phát hiện sự kiện
def detect_cross(pct, thr, side, cooldown, hyst=HYST):
    """Threshold crossing + hysteresis + cooldown. Trả (chỉ số sự kiện, số lần bị cooldown chặn).
    armed ban đầu = đang ở phía an toàn; sau khi bắn chỉ armed lại khi ra xa ngưỡng >= hyst; N/M (pct nan) ngắt chuỗi và buộc armed lại."""
    T = len(pct); armed = False; seen = False; last = -10 ** 6; ev = []; blocked = 0
    for t in range(T):
        p = pct[t]
        if not np.isfinite(p) or not np.isfinite(thr[t]):
            seen = False; armed = False
            continue
        th = thr[t]
        inside = p <= th if side == 'low' else p >= th
        safe = p > th + hyst if side == 'low' else p < th - hyst
        if not seen:
            seen = True; armed = not inside
        if inside:
            if armed:
                if t - last >= cooldown:
                    ev.append(t); last = t
                else:
                    blocked += 1
            armed = False
        elif safe:
            armed = True
    return ev, blocked


def detect_cycle_events(kind, pct, thr_lo, thr_hi, cycle, eps_g, px_m, vni_m, cooldown, momentum=False):
    """T2/T4: chuyển pha chu kỳ + điều kiện định giá gần đây + xác nhận cơ bản/giá. Cần nhãn chu kỳ PIT."""
    T = len(pct); ev = []; last = -10 ** 6
    for t in range(3, T):
        c0, c1 = cycle[t - 1], cycle[t]
        if c0 is None or c1 is None:
            continue
        w = pct[max(0, t - 6):t + 1]; w = w[np.isfinite(w)]
        if not len(w):
            continue
        frm, to = (MOM_FROM[kind], MOM_TO[kind]) if momentum else ((BAD, GOOD) if kind == 'T2' else (GOOD, BAD))
        if kind == 'T2':
            if not (c0 in frm and c1 in to) or not np.isfinite(thr_lo[t]) or w.min() > thr_lo[t] + HYST:
                continue
            ok = np.isfinite(eps_g[t]) and np.isfinite(eps_g[t - 3]) and eps_g[t] > eps_g[t - 3]
        else:
            if not (c0 in frm and c1 in to) or not np.isfinite(thr_hi[t]) or w.max() < thr_hi[t] - HYST:
                continue
            a = px_m[t] / px_m[t - 3] - 1 if px_m[t - 3] > 0 else np.nan; b = vni_m[t] / vni_m[t - 3] - 1 if vni_m[t - 3] > 0 else np.nan
            ok = np.isfinite(a) and np.isfinite(b) and a < b
        if ok and t - last >= cooldown:
            ev.append(t); last = t
    return ev


def _status(kind, t, pct, thr, px_m, T):
    """Nhãn hậu kiểm của sự kiện (không dùng để quyết định)."""
    ex_m = EXPIRY[kind]
    if t + ex_m >= T:
        return 'active'
    seg = px_m[t:t + ex_m + 1]
    if kind in ('T1', 'T2') and np.isfinite(seg).any() and np.nanmin(seg) / seg[0] - 1 <= -0.20:
        return 'invalidated'
    w = pct[t + 1:t + ex_m + 1]
    if kind in ('T1', 'T2') and np.isfinite(thr[t]) and (w > thr[t] + HYST).any():
        return 'resolved'
    if kind in ('T3', 'T4') and np.isfinite(thr[t]) and (w < thr[t] - HYST).any():
        return 'resolved'
    return 'expired'


def make_event(kind, t, ctx, thr_lo, thr_hi, src_lo, src_hi, pct):
    T = ctx['T']; mdates = ctx['mdates']; primary = ctx['primary']; val = ctx['val'][primary]
    low = kind in ('T1', 'T2')
    thr = thr_lo[t] if low else thr_hi[t]; src = src_lo[t] if low else src_hi[t]
    fwd = {}
    for h in H_LIST:
        hx = ctx.get('h_excl', {}).get(h)
        if hx is not None and hx[t]:
            fwd[str(h)] = {'status': 'excluded'}      # cửa sổ giao giai đoạn loại khỏi backtest (cờ exclude_from_backtest của chu kỳ)
            continue
        if t + h >= T or not np.isfinite(ctx['fwd'][h][t]):
            fwd[str(h)] = {'status': 'pending'}       # chưa đủ kỳ: cần phiên >= ngày vào + h tháng
            continue
        if not np.isfinite(ctx['fwd_ex'][h][t]):
            fwd[str(h)] = {'ret': float(ctx['fwd'][h][t]), 'ex': None, 'mdd': _f(ctx['path'][h][1][t]), 'entry_dd': _f(ctx['path'][h][0][t]),
                           'status': 'no_benchmark'}  # thiếu VN-Index: loại khỏi mẫu win_rel/excess, đếm riêng (n_no_benchmark)
            continue
        fwd[str(h)] = {'ret': float(ctx['fwd'][h][t]), 'ex': float(ctx['fwd_ex'][h][t]), 'mdd': _f(ctx['path'][h][1][t]), 'entry_dd': _f(ctx['path'][h][0][t]),
                       'status': 'ok'}
    ttd = {}
    for x in LOSS_PCTS:
        d = ctx['hit'][x][t]
        if np.isfinite(d):
            ttd[str(x)] = {'days': float(d), 'status': 'hit'}
        else:
            ttd[str(x)] = {'status': 'not_hit' if t + 24 < T else 'pending'}
    px_mom = ctx['px_m'][t] / ctx['px_m'][t - 6] - 1 if t >= 6 and ctx['px_m'][t - 6] > 0 else None
    return {'id': f'{kind}-{str(mdates[t])[:7]}', 'type': kind, 'date': str(mdates[t]), 'metric': primary, 'value': _f(val[t]), 'pct': _f(pct[t]),
            'threshold': _f(thr), 'threshold_source': src, 'cycle': ctx['cycle'][t] if ctx['cycle'] is not None else None, 'roe': _f(ctx['roe'][t]),
            'eps_mom': _f(ctx['eps_g'][t]), 'px_mom': _f(px_mom), 'fwd': fwd, 'time_to_dd': ttd,
            'status': _status(kind, t, pct, thr_lo if low else thr_hi, ctx['px_m'], T), 'evidence': None}


def _f(v):
    return None if v is None or not np.isfinite(v) else float(v)


# ---------------------------------------------------------------- thống kê theo loại trigger
def independent(idx, gap):
    out = []
    for t in idx:
        if not out or t - out[-1] >= gap:
            out.append(t)
    return out


def evidence_class(months, n_ep, ci_excl, oos_tested, p_adj, halves_ok):
    """Phân loại theo spec: Insufficient / Exploratory / Out-of-sample Tested / Validated (Descriptive Only dành cho vùng mô tả, không phải trigger)."""
    if months < MIN_MONTHS_EXPL or n_ep < MIN_EP_EXPL:
        return 'Insufficient Evidence'
    if n_ep >= MIN_EP_ROBUST and months >= MIN_MONTHS_ROBUST and oos_tested and ci_excl and halves_ok and p_adj is not None and p_adj < 0.05:
        return 'Validated'
    if oos_tested:
        return 'Out-of-sample Tested'
    return 'Exploratory'


def type_stats(kind, ev_t, events_by_t, ctx, months, rng, B):
    """Thống kê chính theo loại trigger cho từng horizon KEY_H. ev_t: chỉ số tháng sự kiện."""
    T = ctx['T']; d = FAV[kind]; out = {'n': len(ev_t), 'n_pending': 0, 'by_h': {}}
    out['n_pending'] = sum(1 for t in ev_t if events_by_t[t]['fwd']['6']['status'] == 'pending')
    srcs = [events_by_t[t]['threshold_source'] for t in ev_t]
    pit_all = bool(ev_t) and all(s in ('fitted', 'preregistered') for s in srcs)
    out['threshold_source'] = {s: srcs.count(s) for s in sorted(set(srcs) - {None})}
    pvals = []
    for h in KEY_H:
        ok_t = [t for t in ev_t if events_by_t[t]['fwd'][str(h)]['status'] == 'ok']
        ind = independent(ok_t, h)
        exs = np.array([events_by_t[t]['fwd'][str(h)]['ex'] for t in ind]); allex = np.array([events_by_t[t]['fwd'][str(h)]['ex'] for t in ok_t])
        valid = np.isfinite(ctx['fwd_ex'][h]); base = float((d * ctx['fwd_ex'][h][valid] > 0).mean()) if valid.any() else None
        row = {'n_ok': len(ok_t), 'n_episodes': len(ind), 'base_win': base,
               'n_no_benchmark': sum(1 for t in ev_t if events_by_t[t]['fwd'][str(h)]['status'] == 'no_benchmark'),
               'n_excluded': sum(1 for t in ev_t if events_by_t[t]['fwd'][str(h)]['status'] == 'excluded')}
        if len(ok_t):
            row['median_ex'] = float(np.median(allex)); row['mean_ex'] = float(allex.mean())
            row['win_rel'] = float((d * allex > 0).mean())
            row['median_ret'] = float(np.median([events_by_t[t]['fwd'][str(h)]['ret'] for t in ok_t]))
            row['mdd_median'] = float(np.median([events_by_t[t]['fwd'][str(h)]['mdd'] for t in ok_t if events_by_t[t]['fwd'][str(h)]['mdd'] is not None] or [np.nan]))
            row['lift'] = row['win_rel'] - base if base is not None else None
        ci = None; p = None; halves = False
        if len(ind) >= 8:
            idx = rng.integers(0, len(ind), (B, len(ind)))
            wb = (d * exs[idx] > 0).mean(1); ci = vb._ci(wb)
            k = int((d * exs > 0).sum())
            if base is not None and 0 < base < 1:
                p = float(sps.binomtest(k, len(ind), base).pvalue)
            hh = len(ind) // 2
            halves = hh >= 3 and np.sign(np.median(d * exs[:hh])) == np.sign(np.median(d * exs[hh:])) and np.median(d * exs[:hh]) > 0
        row['ci'] = ci; row['p_binom'] = p; row['halves_ok'] = bool(halves)
        out['by_h'][str(h)] = row
        pvals.append(p)
    r6 = out['by_h']['6']
    out['n_episodes'] = r6['n_episodes']; out['median_ex'] = r6.get('median_ex'); out['win_rel'] = r6.get('win_rel'); out['ci'] = r6.get('ci')
    ci_excl = bool(r6['ci'] and r6.get('base_win') is not None and r6['ci'][0] > r6['base_win'])
    # p chưa hiệu chỉnh; hiệu chỉnh BH/BY thực hiện ở cấp họ trong build_v2
    out['_p'] = {str(h): out['by_h'][str(h)]['p_binom'] for h in KEY_H}
    out['_ci_excl'] = ci_excl; out['_pit'] = pit_all
    out['months'] = months
    return out


def event_paths(kind, ev_t, ctx, K=24):
    T = ctx['T']; px = ctx['px_m']; vn = ctx['vni_m']; S = np.full((len(ev_t), K + 1), np.nan); V = np.full_like(S, np.nan)
    for i, t in enumerate(ev_t):
        for k in range(K + 1):
            if t + k < T and px[t] > 0 and np.isfinite(px[t + k]) and np.isfinite(vn[t + k]) and vn[t] > 0:
                S[i, k] = px[t + k] / px[t] - 1; V[i, k] = vn[t + k] / vn[t] - 1
    if not len(ev_t):
        return None
    n = np.isfinite(S).sum(0); ex = S - V

    def q(a, p):
        return [float(np.nanpercentile(a[:, k], p)) if n[k] else None for k in range(K + 1)]
    return {'months': list(range(K + 1)), 'median': q(ex, 50), 'p25': q(ex, 25), 'p75': q(ex, 75),
            'sector': [float(np.nanmedian(S[:, k])) if n[k] else None for k in range(K + 1)],
            'bench': [float(np.nanmedian(V[:, k])) if n[k] else None for k in range(K + 1)], 'n': [int(v) for v in n],
            'note': 'median/p25/p75 = excess (ngành - VN-Index chỉ số giá) tích lũy từ tháng sự kiện; sector/bench = trung vị lợi suất tích lũy; n = số sự kiện còn dữ liệu tại tháng k'}


# ---------------------------------------------------------------- bảng ngưỡng ứng viên + ổn định lân cận
def candidate_table(pct, ret, ex, entry, h, B, rng, edges_info=True):
    """Bảng P5..P30 (vùng rẻ) và P70..P95 (vùng đắt) cho một chuỗi percentile. Trả (rows, N, tests) với tests = [(row, p)]."""
    valid = np.isfinite(pct) & np.isfinite(ex) & np.isfinite(ret) & np.isfinite(entry)
    ot = np.where(valid)[0]; N = len(ot); rows = []
    if N < 24:
        return rows, N, None
    WR = ex[ot] > 0; base = WR.mean()
    dd = {x: entry[ot] <= -x / 100.0 for x in LOSS_PCTS}; ddb = {x: dd[x].mean() for x in LOSS_PCTS}
    idx = vb.stationary_bootstrap_idx(N, B, vb.main_block(h), rng); WRb = WR[idx]; baseb = WRb.mean(1); half = N // 2
    for side, cands in (('low', LOW_CANDS), ('high', HIGH_CANDS)):
        d = 1 if side == 'low' else -1
        for thr in cands:
            memf = np.isfinite(pct) & ((pct <= thr) if side == 'low' else (pct >= thr)); mem = memf[ot]
            n = int(mem.sum()); ep = int((vb.episode_starts(memf) & valid).sum())
            row = {'side': side, 'thr': thr, 'h': h, 'n': n, 'episodes': ep}
            if n >= 5:
                win = WR[mem].mean(); row.update(win_rel=win, lift_rel=win - base, mean_ex=ex[ot][mem].mean(), median_ex=np.median(ex[ot][mem]),
                                                 dd={str(x): dd[x][mem].mean() for x in LOSS_PCTS}, dd_lift={str(x): dd[x][mem].mean() - ddb[x] for x in LOSS_PCTS})
                Mb = mem[idx]; cnt = Mb.sum(1)
                with np.errstate(invalid='ignore', divide='ignore'):
                    lb = (WRb & Mb).sum(1) / cnt - baseb
                row['ci_lift'] = vb._ci(lb); row['p'] = vb._pboot(lb)
                hl = []
                for sl in (slice(0, half), slice(half, N)):
                    mm = mem[sl]
                    hl.append(float(WR[sl][mm].mean() - WR[sl].mean()) if mm.sum() >= 5 else None)
                row['half_lift'] = hl
            rows.append(row)
    # ổn định lân cận
    for side, cands in (('low', LOW_CANDS), ('high', HIGH_CANDS)):
        d = 1 if side == 'low' else -1
        sr = [r for r in rows if r['side'] == side]
        for i, r in enumerate(sr):
            reason = []
            if r['n'] < FIT_MIN_N or r['episodes'] < FIT_MIN_EP:
                reason.append('n/episode nhỏ')
            elif d * r['lift_rel'] <= 0:
                reason.append('lift ngược chiều')
            hl = r.get('half_lift') or [None, None]
            if None in hl:
                reason.append('nửa mẫu thiếu quan sát')
            elif not all(d * v > 0 for v in hl):
                reason.append('nửa mẫu không cùng chiều')
            for j in (i - 1, i + 1):
                if 0 <= j < len(sr):
                    nb = sr[j]
                    if nb['n'] < FIT_MIN_N or nb.get('lift_rel') is None or d * nb['lift_rel'] <= 0:
                        reason.append(f"lân cận P{nb['thr']} không cùng chiều/đủ mẫu")
            r['verdict'] = 'stable' if not reason else 'unstable'
            if reason:
                r['reason'] = '; '.join(reason)
    tests = [(r, r['p']) for r in rows if r.get('p') is not None]
    return rows, N, tests


def reality_check_family(pcts, fwd_ex, h, B, rng):
    """White Reality Check trên mọi (chỉ số x ngưỡng x chiều) ở horizon h; hiệu suất = tín hiệu x excess (đảo dấu cho vùng đắt)."""
    ex = fwd_ex[h]; names = []; cols = []
    for m, pc in pcts.items():
        for thr in LOW_CANDS:
            cols.append((pc, 'low', thr)); names.append(f'{m} <= P{thr}')
        for thr in HIGH_CANDS:
            cols.append((pc, 'high', thr)); names.append(f'{m} >= P{thr}')
    okr = np.isfinite(ex) & np.any([np.isfinite(pc) for pc in pcts.values()], axis=0)
    if okr.sum() < 30 or not cols:
        return None
    ot = np.where(okr)[0]; F = np.zeros((len(ot), len(cols)))
    for j, (pc, sd, thr) in enumerate(cols):
        p = pc[ot]; sig = np.isfinite(p) & ((p <= thr) if sd == 'low' else (p >= thr))
        F[:, j] = sig * (ex[ot] if sd == 'low' else -ex[ot])
    idx = vb.stationary_bootstrap_idx(len(ot), B, vb.main_block(h), rng)
    rc = vb.reality_check(F, idx)
    return {'p': float(rc['p']), 'best': names[rc['best']], 'n_rules': len(cols), 'n': int(len(ot)), 'h': h}


# ---------------------------------------------------------------- lift theo vùng
def zone_lift(pct, ret, ex, entry, hit, cens24, h):
    valid = np.isfinite(pct) & np.isfinite(ex) & np.isfinite(ret) & np.isfinite(entry)
    if valid.sum() < 12:
        return None
    bk = vb.bucket_index(pct); base = (ex[valid] > 0).mean(); ddb = {x: float((entry[valid] <= -x / 100).mean()) for x in LOSS_PCTS}
    rows = []
    for k in range(len(vb.EDGES) - 1):
        m = valid & (bk == k); n = int(m.sum())
        r = {'b': f'P{vb.EDGES[k]}-{vb.EDGES[k + 1]}', 'h': h, 'n': n, 'episodes': int((vb.episode_starts(np.isfinite(pct) & (bk == k)) & valid).sum())}
        if n >= 5:
            r.update(win_rel=(ex[m] > 0).mean(), win_rel_lift=(ex[m] > 0).mean() - base, mean_ex=ex[m].mean(), median_ex=np.median(ex[m]),
                     dd={str(x): float((entry[m] <= -x / 100).mean()) for x in LOSS_PCTS},
                     correction_lift={str(x): float((entry[m] <= -x / 100).mean()) - ddb[x] for x in LOSS_PCTS})
            tm = np.where(np.isfinite(hit[10][m]), hit[10][m], cens24[m]); evn = np.isfinite(hit[10][m])
            if evn.sum() >= 3:
                r['median_days_to_dd10'] = vb.km_median(tm, evn)
        else:
            r['rel'] = 'insufficient'
        rows.append(r)
    return {'h': h, 'base_win_rel': base, 'base_dd': {str(x): ddb[x] for x in LOSS_PCTS}, 'rows': rows,
            'note': 'win_rel_lift = win-rate tương đối (excess>0) của vùng - vô điều kiện; correction_lift = P(đáy <= -x% so với giá vào trong h tháng) vùng - vô điều kiện; cùng mẫu có nhãn hoàn tất'}


# ---------------------------------------------------------------- điều phối
def build_v2(ctx):
    """ctx: xem valuation_backtest.build_output. Trả dict các khóa v2 (triggers, thresholds, evidence, lift, multiple_testing, models, strategy, attribution)."""
    import valuation_models as vm  # noqa: PLC0415
    rng = np.random.default_rng(ctx['seed'] + 7919); B = ctx['B']; T = ctx['T']; primary = ctx['primary']
    pct = ctx['pcts'][primary]; ex6 = ctx['fwd_ex'][6]
    cyc, cyc_note, cyc_mode = load_cycle(ctx['key'], ctx['mdates'], with_mode=True); ctx['cycle'] = cyc; ctx['cycle_mode'] = cyc_mode
    months = int(np.isfinite(pct).sum())
    thr_lo, thr_hi, src_lo, src_hi = threshold_series(pct, ex6, 6)

    ev1, b1 = detect_cross(pct, thr_lo, 'low', COOLDOWN['T1']); ev3, b3 = detect_cross(pct, thr_hi, 'high', COOLDOWN['T3'])
    ev2 = detect_cycle_events('T2', pct, thr_lo, thr_hi, cyc, ctx['eps_g'], ctx['px_m'], ctx['vni_m'], COOLDOWN['T2'], cyc_mode == 'momentum') if cyc is not None else []
    ev4 = detect_cycle_events('T4', pct, thr_lo, thr_hi, cyc, ctx['eps_g'], ctx['px_m'], ctx['vni_m'], COOLDOWN['T4'], cyc_mode == 'momentum') if cyc is not None else []
    idx_by = {'T1': ev1, 'T2': ev2, 'T3': ev3, 'T4': ev4}
    events = []; by_t = {}
    for kind, idxs in idx_by.items():
        by_t[kind] = {}
        for t in idxs:
            e = make_event(kind, t, ctx, thr_lo, thr_hi, src_lo, src_hi, pct); by_t[kind][t] = e; events.append(e)
    events.sort(key=lambda e: (e['date'], e['type']))

    stats = {}; paths = {}
    for kind, idxs in idx_by.items():
        if kind in ('T2', 'T4') and cyc is None:
            stats[kind] = {'n': 0, 'n_episodes': 0, 'class': 'Insufficient Evidence', 'note': cyc_note}
            continue
        s = type_stats(kind, idxs, by_t[kind], ctx, months, rng, B); stats[kind] = s
        p = event_paths(kind, [t for t in idxs], ctx)
        if p:
            paths[kind] = p

    # ---- bảng ngưỡng ứng viên, mọi chỉ số định giá có sẵn
    metrics = {m: ctx['pcts'][m] for m in ctx['pcts']}
    tables = {}; all_tests = []
    for m, pc in metrics.items():
        for h in (KEY_H if m == primary else (6,)):  # chỉ số phụ chỉ horizon 6 để giữ kích thước file
            rows, N, tests = candidate_table(pc, ctx['fwd'][h], ctx['fwd_ex'][h], ctx['path'][h][0], h, B, rng)
            tables.setdefault(m, {})[str(h)] = {'n_obs': N, 'rows': rows, 'note': None if rows else 'quá ít quan sát có percentile và nhãn hoàn tất'}
            for r, p in (tests or []):
                all_tests.append((m, h, r, p))
    pv = np.array([p for *_, p in all_tests], float)
    if len(pv):
        hol, bhq, byq = vb.holm(pv), vb.bh(pv), by_adjust(pv)
        for (m, h, r, p), a, b_, c in zip(all_tests, hol, bhq, byq):
            r['p_holm'] = float(a); r['p_bh'] = float(b_); r['p_by'] = float(c)
    rc = {str(h): reality_check_family(metrics, ctx['fwd_ex'], h, B, rng) for h in KEY_H}

    # họ trigger: BH/BY trên p nhị thức của các loại có đủ cửa sổ không chồng lấn
    tp = [(k, h, stats[k]['_p'][str(h)]) for k in stats if '_p' in stats[k] for h in KEY_H if stats[k]['_p'][str(h)] is not None]
    if tp:
        arr = np.array([x[2] for x in tp]); a1, a2, a3 = vb.holm(arr), vb.bh(arr), by_adjust(arr)
        for (k, h, _), x1, x2, x3 in zip(tp, a1, a2, a3):
            stats[k]['by_h'][str(h)].update(p_holm=float(x1), p_bh=float(x2), p_by=float(x3))
    for kind, s in stats.items():
        if '_p' not in s:
            continue
        r6 = s['by_h']['6']
        s['class'] = evidence_class(s['months'], s['n_episodes'], s['_ci_excl'], s['_pit'] and s['n_episodes'] >= MIN_EP_EXPL, r6.get('p_bh'), r6.get('halves_ok'))
        for k in ('_p', '_ci_excl', '_pit'):
            s.pop(k, None)
    for e in events:
        e['evidence'] = stats[e['type']].get('class')

    # ---- ngưỡng validated (rất nghiêm): ổn định + BH<0.05 + Reality Check p<0.05 + đủ mẫu/episode + win_rel đạt tiêu chí
    valid_cand = {'low': None, 'high': None}
    fav = vb.CONFIG['favorable']
    for m, h, r, p in all_tests:
        if h != 6 or r.get('verdict') != 'stable' or (r.get('p_bh') or 1) >= 0.05 or not rc.get('6') or rc['6']['p'] >= 0.05:
            continue
        if r['n'] < 30 or r['episodes'] < MIN_EP_ROBUST or months < MIN_MONTHS_ROBUST:
            continue
        good = (r['win_rel'] >= fav['win_rel_min'] and r['lift_rel'] >= fav['lift_rel_min'] and r['median_ex'] > 0) if r['side'] == 'low' else \
               (r['win_rel'] <= 1 - fav['win_rel_min'] and r['lift_rel'] <= -fav['lift_rel_min'] and r['median_ex'] < 0)
        if good:
            key = 'low' if r['side'] == 'low' else 'high'
            valid_cand[key] = {'metric': m, 'pct': r['thr']}
    nvalid = sum(1 for v in valid_cand.values() if v)

    # ---- evidence tổng
    order = ['Insufficient Evidence', 'Exploratory', 'Out-of-sample Tested', 'Validated']
    best = max((stats[k].get('class', 'Insufficient Evidence') for k in stats), key=order.index)
    # không có ngưỡng nào được xác nhận (BH + Reality Check + ổn định lân cận) -> tổng thể không vượt 'Exploratory' (một loại trigger riêng lẻ
    # có thể 'Out-of-sample Tested' nhưng vùng định giá vẫn chỉ mô tả); lớp từng loại nằm ở by_type
    cls = best if nvalid else (best if order.index(best) <= order.index('Exploratory') else 'Exploratory')
    reasons = [f'Chuỗi percentile 60T chỉ có {months} tháng (ưu tiên >= {MIN_MONTHS_ROBUST} cho kết luận bền; >= {MIN_MONTHS_EXPL} cho exploratory).']
    for k in ('T1', 'T2', 'T3', 'T4'):
        s = stats[k]
        reasons.append(f"{k} ({TYPE_NAMES[k]}): {s.get('n', 0)} sự kiện, {s.get('n_episodes', 0)} cửa sổ không chồng lấn (cần >= {MIN_EP_ROBUST}); lớp {s.get('class')}" + (f"; {s['note']}" if s.get('note') else ''))
    if not nvalid:
        reasons.append('Không ngưỡng nào đồng thời ổn định lân cận, qua BH (q<0,05) và White Reality Check, đủ mẫu/episode: không có vùng rẻ/đắt được xác nhận; vùng chỉ mang tính mô tả.')
    if cyc is None:
        reasons.append(cyc_note + ': T2/T4 và mô hình M2/M5 chưa tính.')
    evidence = {'class': cls, 'reasons': reasons, 'validated_cheap': valid_cand['low'], 'validated_expensive': valid_cand['high'],
                'classes': order + ['Descriptive Only'], 'months': months}

    rules = {k: {'name': TYPE_NAMES[k], 'metric': primary, 'hysteresis_pts': HYST, 'cooldown_months': COOLDOWN[k], 'expiry_months': EXPIRY[k]} for k in COOLDOWN}
    rules['T1'].update(definition=f'percentile 60T của chỉ số chính cắt xuống <= ngưỡng thấp (fit từ dữ liệu đến t theo lift_rel nếu đạt n>={FIT_MIN_N}, episode>={FIT_MIN_EP}, lift>={FIT_MIN_LIFT}; không thì P{PRE["low"]} đăng ký trước); armed lại khi percentile > ngưỡng+{HYST}', thr_candidates=LOW_CANDS, blocked_by_cooldown=b1)
    rules['T3'].update(definition=f'percentile 60T cắt lên >= ngưỡng cao (fit tương tự, mặc định P{PRE["high"]}); armed lại khi percentile < ngưỡng-{HYST}', thr_candidates=HIGH_CANDS, blocked_by_cooldown=b3)
    rules['T2'].update(definition='trong 6 tháng gần nhất percentile <= ngưỡng thấp+hysteresis, pha chu kỳ PIT chuyển từ slowdown/contraction sang recovery/expansion, EPS yoy cao hơn 3 tháng trước',
                       requires='cycle PIT', available=cyc is not None, momentum_rule='chế độ momentum: chuyển (decel|stable) -> accel')
    rules['T4'].update(definition='trong 6 tháng gần nhất percentile >= ngưỡng cao-hysteresis, pha chu kỳ chuyển từ recovery/expansion sang slowdown/contraction, giá ngành 3T yếu hơn VN-Index (chỉ số giá)',
                       requires='cycle PIT', available=cyc is not None, momentum_rule='chế độ momentum: chuyển (accel|stable) -> decel')
    thr_hist = [[str(ctx['mdates'][t])[:7], thr_lo[t], src_lo[t], thr_hi[t], src_hi[t]] for t in range(T) if np.isfinite(thr_lo[t]) and (t == 0 or not np.isfinite(thr_lo[t - 1]) or (thr_lo[t], thr_hi[t]) != (thr_lo[t - 1], thr_hi[t - 1]))]
    triggers = {'rules': rules, 'events': events, 'by_type': stats, 'event_paths': paths, 'threshold_history': thr_hist,
                'cycle_source': cyc_note,
                'notes': ['Ngưỡng tại mỗi tháng t chỉ fit từ nhãn forward 6T đã hoàn tất (s <= t-6); threshold_history = [tháng, ngưỡng thấp, nguồn, ngưỡng cao, nguồn] mỗi khi đổi.',
                          'fwd.status = pending khi chưa có phiên >= ngày vào + h tháng (không điền số); excluded khi cửa sổ giao giai đoạn loại khỏi backtest (cờ chu kỳ, vd Covid hàng không); no_benchmark khi thiếu VN-Index: loại khỏi mẫu win_rel/excess và đếm riêng ở by_h.n_no_benchmark. status của sự kiện là nhãn hậu kiểm.',
                          'win_rel trong by_type = tỷ lệ sự kiện (cửa sổ không chồng lấn, cách >= h tháng) đi đúng chiều kỳ vọng (T1/T2: excess>0; T3/T4: excess<0); base_win = tần suất vô điều kiện cùng chiều; excess = chênh tuyệt đối đ.p. với VN-Index chỉ số giá.',
                          'class: Insufficient (<60 tháng hoặc <5 episode) / Exploratory / Out-of-sample Tested (ngưỡng PIT, >=5 episode) / Validated (>=120 tháng, >=10 episode, CI>baseline, BH<0,05, hai nửa cùng chiều).']}
    thresholds = {'primary_metric': primary, 'primary_h': 6, 'tables': tables,
                  'candidates': {'low': LOW_CANDS, 'high': HIGH_CANDS},
                  'note': 'Bảng toàn mẫu (mô tả): mỗi ngưỡng P5..P30 / P70..P95 với lift win-rate tương đối, lift tương quan (drawdown 10/15/20), CI bootstrap dừng, ổn định nửa mẫu và lân cận. '
                          'verdict stable = lift cùng chiều ở chính nó, hai ngưỡng lân cận và cả hai nửa mẫu; không phải bằng chứng kiểm chứng. p_holm/p_bh/p_by theo họ toàn bộ chỉ số x ngưỡng x horizon.'}
    ntest = len(all_tests)
    mt = {'family': f'chỉ số {sorted(metrics)} x ngưỡng {LOW_CANDS}+{HIGH_CANDS} x horizon (chính {list(KEY_H)}, phụ [6]); n_tests={ntest}; khai báo trước khi chạy',
          'n_tests': ntest, 'alpha': 0.05,
          'holm': {'n_reject': int(sum(1 for *_, r, p in all_tests if r.get('p_holm', 1) < 0.05)), 'min_q': _min(r.get('p_holm') for *_, r, p in all_tests)},
          'bh': {'n_reject': int(sum(1 for *_, r, p in all_tests if r.get('p_bh', 1) < 0.05)), 'min_q': _min(r.get('p_bh') for *_, r, p in all_tests)},
          'by': {'n_reject': int(sum(1 for *_, r, p in all_tests if r.get('p_by', 1) < 0.05)), 'min_q': _min(r.get('p_by') for *_, r, p in all_tests)},
          'reality_check': rc,
          'triggers': {'n_tests': len(tp), 'rows': [[k, h, p, stats[k]['by_h'][str(h)].get('p_bh'), stats[k]['by_h'][str(h)].get('p_by')] for k, h, p in tp],
                       'note': 'rows = [loại, horizon, p nhị thức vs tần suất vô điều kiện (cửa sổ không chồng lấn), q BH, q BY]; chỉ loại có >= 8 cửa sổ không chồng lấn'},
          'note': 'Reality Check: H0 không quy tắc nào hơn benchmark 0 trên excess; bootstrap dừng, block = horizon.'}
    lift = {'primary_metric': primary, 'by_zone': {str(h): zone_lift(pct, ctx['fwd'][h], ctx['fwd_ex'][h], ctx['path'][h][0], ctx['hit'], ctx['cens'][24], h) for h in KEY_H}}

    out = {'triggers': triggers, 'thresholds': thresholds, 'evidence': evidence, 'lift': lift, 'multiple_testing': mt}
    ctx['_events_by_t'] = by_t
    out['models'] = vm.build_models(ctx)
    out['strategy'] = vm.build_strategy(ctx)
    out['attribution'] = vm.build_attribution(ctx, by_t)
    return out


def _min(it):
    v = [x for x in it if x is not None]
    return float(min(v)) if v else None
