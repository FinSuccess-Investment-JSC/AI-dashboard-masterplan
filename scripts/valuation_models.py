#!/usr/bin/env python3
"""Valuation Backtest v2 - mô hình M0..M5 (walk-forward), mô phỏng chiến lược, phân rã lợi suất.

Nguyên tắc: mọi tham số chỉ fit trên nhãn đã hoàn tất (s <= t-h, tức purge nhãn chồng lấn); so sánh các mô hình trên CÙNG mẫu test;
mô hình phức tạp chỉ được giữ khi giảm Brier ngoài mẫu so với mô hình cha một cách có ý nghĩa (CI bootstrap dừng của chênh lệch loss).
Kết luận 'không có khả năng dự báo' là kết quả hợp lệ.
"""
import math

import numpy as np

import valuation_backtest as vb

TRAIN_MIN = 36          # nhãn hoàn tất tối thiểu để fit (percentile 60T chỉ có từ ~tháng 36 nên 60 sẽ không còn mẫu test với lịch sử Điện)
REFIT = 3
LAMBDA = 1.0
MIN_TEST = 24
PHASES = ('recovery', 'expansion', 'slowdown', 'contraction')
MOM_PHASES = ('accel', 'stable', 'decel')   # chế độ momentum (dummy gốc = accel); ngành momentum không có 4 pha


def cycle_states(ctx):
    return MOM_PHASES if ctx.get('cycle_mode') == 'momentum' else PHASES
MODEL_DEF = {
    'M0': ('Baseline vô điều kiện', []),
    'M1': ('Định giá (percentile 60T P/E, P/B)', ['val']),
    'M2': ('M1 + chu kỳ (pha PIT)', ['val', 'cycle']),
    'M3': ('M1 + động lượng cơ bản (EPS yoy, thay đổi ROE 6T)', ['val', 'fund']),
    'M4': ('M1 + động lượng giá (6T/12T excess so VN-Index)', ['val', 'price']),
    'M5': ('Tất cả: M1 + chu kỳ + cơ bản + giá', ['val', 'cycle', 'fund', 'price']),
}
PARENT = {'M1': 'M0', 'M2': 'M1', 'M3': 'M1', 'M4': 'M1'}


# ---------------------------------------------------------------- đặc trưng PIT
def build_features(ctx):
    T = ctx['T']; px = ctx['px_m']; vn = ctx['vni_m']
    pe = ctx['pcts']['pe']; pb = ctx['pcts']['pb']
    groups = {'val': (np.column_stack([pe / 100, pb / 100]), ['pe_pct', 'pb_pct'])}
    eps = np.clip(ctx['eps_g'], -1.0, 2.0); roe = ctx['roe']; droe = np.full(T, np.nan); droe[6:] = roe[6:] - roe[:-6]
    groups['fund'] = (np.column_stack([eps, droe]), ['eps_yoy', 'd_roe_6m'])
    m6 = np.full(T, np.nan); m12 = np.full(T, np.nan)
    with np.errstate(invalid='ignore', divide='ignore'):
        m6[6:] = (px[6:] / px[:-6] - 1) - (vn[6:] / vn[:-6] - 1)
        m12[12:] = (px[12:] / px[:-12] - 1) - (vn[12:] / vn[:-12] - 1)
    groups['price'] = (np.column_stack([m6, m12]), ['ex_mom_6m', 'ex_mom_12m'])
    cyc = ctx.get('cycle'); st = cycle_states(ctx)
    if cyc is not None:
        D = np.full((T, len(st) - 1), np.nan)
        for t in range(T):
            if cyc[t] in st:
                D[t] = [float(cyc[t] == p) for p in st[1:]]
        groups['cycle'] = (D, [f'phase_{p}' for p in st[1:]])
    return groups


def walk_forward(X, y, h, train_min=TRAIN_MIN, refit=REFIT, lam=LAMBDA):
    """Logistic ridge expanding; chuẩn hóa theo train; tại t chỉ dùng nhãn s <= t-h. X None = baseline (tần suất train)."""
    T = len(y); p = np.full(T, np.nan); ar = np.arange(T)
    ok = np.isfinite(y) if X is None else (np.isfinite(y) & np.isfinite(X).all(1))
    w = None; start = None
    for t in range(T):
        tr = np.where(ok & (ar <= t - h))[0]
        if len(tr) < train_min:
            continue
        if start is None:
            start = t
        if w is None or (t - start) % refit == 0:
            if X is None:
                w = float(y[tr].mean())
            else:
                mu = X[tr].mean(0); sd = X[tr].std(0); sd[sd < 1e-9] = 1.0
                w = (mu, sd, vb.logit_fit((X[tr] - mu) / sd, y[tr], lam))
        if X is None:
            p[t] = w
        elif np.isfinite(X[t]).all():
            mu, sd, b = w; p[t] = vb.logit_predict(b, ((X[t] - mu) / sd)[None, :])[0]
    return p


def _boot_ci(diff, h, B, rng):
    d = diff[np.isfinite(diff)]
    if len(d) < 12:
        return None, None
    idx = vb.stationary_bootstrap_idx(len(d), B, h, rng)
    m = d[idx].mean(1)
    return vb._ci(m), float(d.mean())


def _evaluate(preds, y, h, B, rng):
    """preds: {name: p}; trả metrics trên mẫu chung."""
    names = list(preds)
    common = np.isfinite(y)
    for n in names:
        common &= np.isfinite(preds[n])
    nt = int(common.sum()); out = {'n_test': nt, 'models': {}}
    if nt < MIN_TEST:
        return out, common
    yy = y[common]; loss = {}
    for n in names:
        pp = np.clip(preds[n][common], 1e-4, 1 - 1e-4); loss[n] = (pp - yy) ** 2
        out['models'][n] = {'brier': float(loss[n].mean()), 'auc': vb.auc_score(pp, yy), 'calibration': vb.calibration(pp, yy) if nt >= 25 else None,
                            'oos_hit': float(((pp >= 0.5) == (yy > 0.5)).mean()), 'n_test': nt}
    out['loss'] = loss
    return out, common


def _models_for_target(ctx, y, groups, h, B, rng, label):
    preds = {}; avail = {}
    for name, (title, gs) in MODEL_DEF.items():
        miss = [g for g in gs if g not in groups]
        if miss:
            avail[name] = {'available': False, 'why': 'cycle chưa sẵn sàng' if 'cycle' in miss else f'thiếu nhóm {miss}'}
            continue
        X = None if not gs else np.column_stack([groups[g][0] for g in gs])
        preds[name] = walk_forward(X, y, h); avail[name] = {'available': True}
    res, common = _evaluate(preds, y, h, B, rng)
    out = {}
    for name, (title, gs) in MODEL_DEF.items():
        d = {'title': title, 'features': sum((groups[g][1] for g in gs if g in groups), []), **avail[name]}
        if avail[name]['available'] and name in res['models']:
            d.update(res['models'][name])
        elif avail[name]['available']:
            d.update(n_test=res['n_test'], verdict='insufficient', why=f'mẫu test chung {res["n_test"]} < {MIN_TEST}')
        out[name] = d
    if res['n_test'] < MIN_TEST:
        for n in out:
            out[n].setdefault('verdict', 'insufficient' if out[n].get('available') else 'unavailable')
        out['meta'] = {'target': label, 'n_test': res['n_test'], 'train_min': TRAIN_MIN, 'selected': None,
                       'note': f'Mẫu test chung {res["n_test"]} < {MIN_TEST}: không đủ để so sánh mô hình; không kết luận.'}
        return out
    loss = res['loss']; b0 = out['M0']['brier']
    best_simple = 'M0'
    for n in ('M0', 'M1', 'M2', 'M3', 'M4', 'M5'):
        if n not in loss:
            continue
        d = out[n]; d['brier_skill'] = 1 - d['brier'] / b0 if b0 > 0 else None
        if n == 'M0':
            d['verdict'] = 'baseline'; continue
        par = PARENT.get(n)
        if n == 'M5':
            cands = [k for k in ('M1', 'M2', 'M3', 'M4') if k in loss]
            par = min(cands, key=lambda k: out[k]['brier']) if cands else 'M0'
        ci, md = _boot_ci(loss[n] - loss[par], h, B, rng)
        d['vs'] = par; d['brier_diff_vs_parent'] = md; d['diff_ci'] = ci
        d['verdict'] = 'adds_value' if (ci and ci[1] < 0) else ('worse' if (ci and ci[0] > 0) else 'no_significant_gain')
    # chọn: mô hình đơn giản nhất mà mọi mô hình phức tạp hơn không thêm giá trị so với nó (đi theo chuỗi cha)
    sel = 'M0'
    for n in ('M1', 'M2', 'M3', 'M4', 'M5'):
        if n in loss and out[n]['verdict'] == 'adds_value' and (PARENT.get(n, '') == sel or n == 'M5' or sel == 'M0' or PARENT.get(n) == 'M1'):
            if out[n]['brier'] < out[sel]['brier']:
                sel = n
    out['meta'] = {'target': label, 'n_test': res['n_test'], 'train_min': TRAIN_MIN, 'purge_months': h, 'refit_months': REFIT, 'selected': sel,
                   'test_window': [str(ctx['mdates'][np.where(common)[0][0]]), str(ctx['mdates'][np.where(common)[0][-1]])],
                   'note': 'Walk-forward expanding, logistic ridge (lambda=1, chuẩn hóa theo train), nhãn s<=t-h; cùng mẫu test cho mọi mô hình; quan sát test chồng lấn nên CI bootstrap dừng block=h. '
                           'verdict: adds_value nếu CI 95% của (Brier mô hình - Brier mô hình cha) < 0; mô hình phức tạp chỉ giữ khi adds_value. selected = mô hình tốt nhất trong số mô hình được giữ (M0 nếu không có).'}
    return out


def build_models(ctx):
    rng = np.random.default_rng(ctx['seed'] + 104729); B = min(ctx['B'], 2000); h = 6
    groups = build_features(ctx); ex = ctx['fwd_ex'][h]; entry = ctx['path'][h][0]
    y = np.where(np.isfinite(ex), (ex > 0).astype(float), np.nan)
    out = _models_for_target(ctx, y, groups, h, B, rng, 'win_rel_6m: excess 6T > 0')
    y2 = np.where(np.isfinite(entry), (entry <= -0.15).astype(float), np.nan)
    out['alt_targets'] = {'correction15_6m': _models_for_target(ctx, y2, groups, h, B, rng, 'correction_6m: đáy <= -15% so với giá vào trong 6T')}
    return out


# ---------------------------------------------------------------- chiến lược
STRAT_RULES = {
    'bh': 'Mua và nắm giữ chỉ số giá ngành từ ngày bắt đầu chung',
    'val': 'Nắm ngành khi percentile 60T chỉ số chính <= P50 (rẻ hơn trung vị của chính nó), ngược lại tiền mặt',
    'val_cycle': 'val và pha chu kỳ PIT khác contraction (ngành momentum: khác decel)',
    'val_cycle_mom': 'val_cycle và lợi suất giá ngành 6T > 0',
}


def build_strategy(ctx):
    primary = ctx['primary']; pct = ctx['pcts'][primary]; T = ctx['T']; didx = ctx['didx']; px = ctx['px']; vni = ctx['vni']
    cyc = ctx.get('cycle'); px_m = ctx['px_m']
    first = next((i for i in range(T) if np.isfinite(pct[i])), None)
    cost_cfg = vb.CONFIG['cost']
    base = {'rules': dict(STRAT_RULES), 'costs': dict(cost_cfg, note='mua 0,15%, bán 0,15% + thuế 0,1%; khớp phiên kế tiếp sau quyết định cuối tháng; tiền mặt lãi 0%'),
            'sizing': '100% hoặc 0% (nhị phân), không đòn bẩy; quy tắc đăng ký trước, không tối ưu hóa tham số',
            'benchmark_note': 'Benchmark nhất quán: ngành là chỉ số GIÁ, VN-Index chỉ có giá; chênh lệch cổ tức xem attribution.'}
    if first is None:
        return dict(base, verdict='insufficient', why='không có percentile')
    start = first
    if cyc is not None:
        fc = next((i for i in range(T) if cyc[i] in cycle_states(ctx)), None)
        start = max(start, fc) if fc is not None else start
    if start >= T - 12:
        return dict(base, verdict='insufficient', why='lịch sử sau ngày bắt đầu chung quá ngắn')
    sig = {'bh': np.where(np.arange(T) >= start, 1.0, np.nan)}
    cheap = np.where(np.isfinite(pct), (pct <= 50).astype(float), 0.0)
    sig['val'] = np.where(np.arange(T) >= start, cheap, np.nan)
    if cyc is not None:
        bad = 'decel' if ctx.get('cycle_mode') == 'momentum' else 'contraction'   # momentum: loại tháng decel
        noc = np.array([0.0 if c == bad or c is None else 1.0 for c in cyc])
        mom = np.zeros(T); mom[6:] = (px_m[6:] > px_m[:-6]).astype(float)
        sig['val_cycle'] = np.where(np.arange(T) >= start, cheap * noc, np.nan)
        sig['val_cycle_mom'] = np.where(np.arange(T) >= start, cheap * noc * mom, np.nan)
    else:
        base['unavailable'] = {'val_cycle': 'cycle chưa sẵn sàng', 'val_cycle_mom': 'cycle chưa sẵn sàng'}
    rets = {}; metrics = {}; d0 = None
    for k, s in sig.items():
        r, pos, cost, d0 = vb.simulate_strategy(px, didx, s, start)
        rets[k] = r; metrics[k] = vb.metrics_from_returns(r, pos, cost)
    vr = np.zeros(len(vni)); vr[1:] = np.where(np.isfinite(vni[1:]) & np.isfinite(vni[:-1]), vni[1:] / vni[:-1] - 1, 0.0)
    rets['vni'] = vr[d0 + 1:]; metrics['vni'] = vb.metrics_from_returns(rets['vni'])
    ms = np.arange(start, T); di = np.clip(didx[ms] - (d0 + 1), 0, len(rets['bh']) - 1)
    wealth = {k: np.cumprod(1 + r) for k, r in rets.items()}
    series = {'dates': [str(ctx['mdates'][m]) for m in ms]}
    dd = {}
    for k, w in wealth.items():
        s = 100 * w[di]; series[k] = s; dd[k] = s / np.maximum.accumulate(s) - 1
    series['dd'] = dd
    # chênh lệch lợi suất tháng so với bh (CI bootstrap dừng)
    rng = np.random.default_rng(ctx['seed'] + 15485863); verdicts = {}
    mret = {k: np.diff(np.concatenate([[100.0], series[k]])) / np.concatenate([[100.0], series[k][:-1]]) for k in ('bh', 'val', 'val_cycle', 'val_cycle_mom') if k in series}
    bh_m = metrics['bh']
    for k in sig:
        if k == 'bh':
            continue
        m = metrics[k]; ci, md = _boot_ci(mret[k] - mret['bh'], 6, min(ctx['B'], 2000), rng)
        m['monthly_excess_vs_bh'] = {'mean': md, 'ci': ci, 'note': 'chênh lợi suất tháng so với buy&hold, bootstrap dừng block 6; quan sát tự tương quan'}
        better = m['cagr'] is not None and bh_m['cagr'] is not None and m['cagr'] > bh_m['cagr'] and (m['sharpe'] or -9) > (bh_m['sharpe'] or -9)
        riskred = m['mdd'] > bh_m['mdd'] + 0.02
        sig_ok = bool(ci and ci[0] > 0)
        verdicts[k] = ('outperforms_bh' if better and sig_ok else 'outperforms_bh_not_significant' if better else
                       'lower_risk_lower_return' if riskred else 'no_improvement')
    note = {'outperforms_bh': 'vượt buy&hold cả CAGR và Sharpe, chênh lệch tháng có ý nghĩa',
            'outperforms_bh_not_significant': 'cao hơn buy&hold nhưng chênh lệch không có ý nghĩa thống kê (một đường lịch sử duy nhất)',
            'lower_risk_lower_return': 'giảm MDD nhưng lợi suất/Sharpe không vượt buy&hold',
            'no_improvement': 'không cải thiện so với buy&hold'}
    return dict(base, series=series, metrics=metrics, start=str(ctx['mdates'][start]), verdicts=verdicts,
                verdict={k: note[v] for k, v in verdicts.items()} or 'insufficient',
                caveat='Quy tắc cố định (không fit) nên toàn bộ đường là out-of-sample theo thiết kế, nhưng chỉ là MỘT quỹ đạo lịch sử; không thay cho kiểm định đa mẫu. Kết quả hiển thị đúng kể cả khi không thắng.')


# ---------------------------------------------------------------- attribution
def _decomp(ctx, t, h):
    """Phân rã vốn hóa tổng hợp t -> t+h: (1+r) = (1+g)(1+m); r = g + m + g*m. g = thay đổi LNST TTM tổng hợp (gồm số cổ phiếu/rổ), m = thay đổi P/E."""
    T = ctx['T']
    if t + h >= T or (ctx.get('h_ok') is not None and not ctx['h_ok'][h][t]):
        return None
    mc0, mc1 = ctx['mcap'][t], ctx['mcap'][t + h]; pe0, pe1 = ctx['val']['pe'][t], ctx['val']['pe'][t + h]
    if not all(np.isfinite(v) and v > 0 for v in (mc0, mc1, pe0, pe1)):
        return {'excluded': 'nm'}
    g = (mc1 / pe1) / (mc0 / pe0) - 1; m = pe1 / pe0 - 1; r = mc1 / mc0 - 1
    pr = ctx['px_m'][t + h] / ctx['px_m'][t] - 1 if ctx['px_m'][t] > 0 else np.nan
    div = np.nan
    if ctx.get('tr_m') is not None and np.isfinite(ctx['tr_m'][t]) and np.isfinite(ctx['tr_m'][t + h]) and ctx['tr_m'][t] > 0:
        div = (ctx['tr_m'][t + h] / ctx['tr_m'][t] - 1) - pr
    return {'price_ret': pr, 'cap_ret': r, 'earnings_growth': g, 'multiple_expansion': m, 'interaction': g * m, 'dividend': div,
            'basket_effect': r - pr, 'log_earnings': math.log1p(g), 'log_multiple': math.log1p(m), 'log_cap': math.log1p(r)}


def _agg(rows, top1=None):
    ok = [r for r in rows if r and 'excluded' not in r]
    out = {'n': len(ok), 'n_excluded_nm': sum(1 for r in rows if r and r.get('excluded'))}
    if not ok:
        return out
    for k in ('price_ret', 'cap_ret', 'earnings_growth', 'multiple_expansion', 'interaction', 'dividend', 'basket_effect', 'log_earnings', 'log_multiple', 'log_cap'):
        v = np.array([r[k] for r in ok], float); v = v[np.isfinite(v)]
        out[k] = float(np.mean(v)) if len(v) else None
        out[k + '_median'] = float(np.median(v)) if len(v) else None
    if top1 is not None:
        t1 = top1[np.isfinite(top1)]
        out['concentration_top1'] = float(np.median(t1)) if len(t1) else None
    return out


def build_attribution(ctx, events_by_t, h=12):
    primary = ctx['primary']; pct = ctx['pcts'][primary]; T = ctx['T']
    top1 = ctx.get('top1')
    groups = {'cheap_le_20': lambda p: p <= 20, 'neutral_20_80': lambda p: (p > 20) & (p < 80), 'expensive_ge_80': lambda p: p >= 80}
    by_zone = {}
    for nm, f in groups.items():
        idx = [t for t in range(T - h) if np.isfinite(pct[t]) and f(pct[t])]
        by_zone[nm] = _agg([_decomp(ctx, t, h) for t in idx], top1[idx] if top1 is not None and idx else None)
    by_zone['all'] = _agg([_decomp(ctx, t, h) for t in range(T - h) if np.isfinite(pct[t])], top1[[t for t in range(T - h) if np.isfinite(pct[t])]] if top1 is not None else None)
    by_trigger = {}
    for k, ev in (events_by_t or {}).items():
        idx = [t for t in sorted(ev) if t + h < T and (ctx.get('h_ok') is None or ctx['h_ok'][h][t])]
        by_trigger[k] = _agg([_decomp(ctx, t, h) for t in idx], top1[idx] if top1 is not None and idx else None)
        by_trigger[k]['n_pending'] = len(ev) - len(idx)
    nc = ctx.get('n_const')
    chg = []
    if nc is not None:
        for t in range(1, T):
            if np.isfinite(nc[t]) and np.isfinite(nc[t - 1]) and nc[t] != nc[t - 1]:
                chg.append([str(ctx['mdates'][t])[:7], int(nc[t - 1]), int(nc[t])])
    return {'h': h, 'by_zone': by_zone, 'by_trigger': by_trigger, 'basket_changes': chg,
            'concentration_top1_available': top1 is not None,
            'method_note': f'Cửa sổ {h} tháng bắt đầu tại t (chỉ t có nhãn đủ). Vốn hóa tổng hợp = P/E x LNST TTM tổng hợp: r = g + m + g*m (g = LNST TTM tổng hợp, m = P/E, g*m = interaction); '
                           'phiên bản log: ln(1+r) = ln(1+g) + ln(1+m), chỉ khi P/E và vốn hóa > 0 ở cả hai đầu (ngược lại loại và đếm vào n_excluded_nm, không điền 0). '
                           'g gồm thay đổi số cổ phiếu và thành phần rổ (basket_effect = lợi suất vốn hóa - lợi suất chỉ số giá). dividend = lợi suất tổng - lợi suất giá của chỉ số (khi có chuỗi tr). '
                           'Cửa sổ chồng lấn nên là mô tả, không phải mẫu độc lập. ' +
                           ('' if top1 is not None else 'Tỷ trọng mã lớn nhất (concentration_top1) chưa có trong input nên chưa đo. ') +
                           f'Thành phần rổ đổi {len(chg)} lần (xem basket_changes: [tháng, số mã trước, sau]); số liệu qua các thời điểm đổi rổ không thuần nhất.'}
