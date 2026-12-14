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


def _boot_ci(diff, h, B, rng, overlap=True):
    """CI bootstrap dừng của trung bình. overlap=True: quan sát là nhãn h tháng chồng lấn -> khối 2h (vbt-3.1); False: chuỗi lợi suất tháng không chồng lấn (chiến lược) -> khối = h như trước."""
    d = diff[np.isfinite(diff)]
    if len(d) < 12:
        return None, None
    idx = vb.stationary_bootstrap_idx(len(d), B, vb.main_block(h) if overlap else h, rng)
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
        m = metrics[k]; ci, md = _boot_ci(mret[k] - mret['bh'], 6, min(ctx['B'], 2000), rng, overlap=False)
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


# =====================================================================================================================
# v3 (SPEC_METHODOLOGY_V2 muc 9): mo hinh xac suat M0 / M-RS / M-V / M-RSV / M-RSVC / M-VOL tren nhan net (chi phi) + MAE theo NAV.
# Moi ket qua la 'exploratory'. LUU MOI mo hinh (ke ca thua M0). Khong co co 'show'.
# Tham so co dinh (khoa truoc khi xem ket qua):
#   MIN_TRAIN=36 nhan hoan tat va >= MIN_MINORITY=5 bien co cua lop it hon moi lan fit; MIN_TEST2=12 diem OOS ghep cap voi M0.
#   Thieu dieu kien -> status 'insufficient' (khong co brier/logloss/calibration).
# =====================================================================================================================
MIN_TRAIN = 36
MIN_MINORITY = 5
MIN_TEST2 = 12
REFIT2 = 3
LAMBDA_GRID = (0.3, 3.0, 30.0)     # luoi ridge co dinh, chon bang train/validation theo thoi gian (30% nhan cuoi cua train, purge theo interval)
LAMBDA_DEFAULT = 3.0
VAL_FRAC = 0.3
MIN_SUBTRAIN = 20
BOOT_B = 2000
BOOT_SEED = 20261211
COST2 = {'buy': 0.0015, 'sell': 0.0015, 'sell_tax': 0.001}
DOWN_LEVELS = (0.10, 0.15, 0.20)
VOL_WINDOW = 63                    # phien
M2_MODELS = [
    ('M0', 'Baseline vô điều kiện (tần suất train-only)', []),
    ('M-RS', 'Sức mạnh tương đối ngành (active 12-1 so VN-Index)', ['rs']),
    ('M-V', 'Định giá chính (percentile 60T)', ['val']),
    ('M-RSV', 'M-RS + định giá', ['rs', 'val']),
    ('M-RSVC', 'M-RSV + pha chu kỳ PIT', ['rs', 'val', 'cycle']),
    ('M-VOL', 'Chỉ biến động quá khứ (63 phiên)', ['vol']),
]
CYCLE_DUMMIES = ('expansion', 'slowdown', 'contraction', 'stable', 'accel', 'decel')   # phan chuan: recovery; 'unclear'/None = thieu


def _arr(x):
    return np.array([np.nan if v is None else float(v) for v in x], float)


def _r(v, nd=5):
    return None if v is None or not np.isfinite(v) else round(float(v), nd)


def primary_metric(out):
    c = out.get('config') or {}
    return c.get('primary_metric') or c.get('default_valuation') or (out.get('snapshot') or {}).get('primary_metric')


def prep_market(out, inp, cost=None):
    """Dựng đường NAV (tổng lợi suất nếu có), VN-Index (chỉ số giá), chỉ số tháng. Chỉ dùng dữ liệu trong inp."""
    mo = inp['monthly']; dd = inp['daily']
    mdates = np.array(mo['dates'], dtype='datetime64[D]'); dates = np.array(dd['dates'], dtype='datetime64[D]')
    didx = np.searchsorted(dates, mdates, side='right') - 1
    px = _arr(dd['px']); vni = _arr(dd['vni'])
    tr = _arr(dd['tr']) if dd.get('tr') else None
    use_tr = tr is not None and np.isfinite(tr).mean() >= 0.99
    nav = tr if use_tr else px
    return {'T': len(mdates), 'mdates': mdates, 'dates': dates, 'didx': didx, 'px': px, 'vni': vni, 'nav': nav,
            'nav_basis': 'total_return' if use_tr else 'price_return', 'cost': dict(cost or COST2),
            'px_m': np.where(didx >= 0, px[np.clip(didx, 0, None)], np.nan), 'vni_m': np.where(didx >= 0, vni[np.clip(didx, 0, None)], np.nan)}


def net_labels(nav, bench, didx, h, cost=None, px=None):
    """Theo tháng t (vào tại đóng cửa ngày cuối tháng): R_net (NAV; tổng lợi suất nếu có), R_net benchmark, E_net, MAE theo NAV hằng ngày trong [0,h].
    NAV có phí mua; phí bán trừ tại h. Đường chưa đủ h tháng = NaN (không gán 0).
    vbt-3.1 (Q-01): E_net = R_net của chỉ số GIÁ ngành (px) trừ R_net benchmark (VN-Index chỉ số giá): cùng cơ sở giá hai phía, không cộng cổ tức vào phía ngành.
    px=None -> dùng nav (giữ hành vi cũ, chỉ đúng khi nav đã là chỉ số giá). r (tuyệt đối) và mae vẫn theo NAV tổng lợi suất; rp = R_net theo giá."""
    c = cost or COST2; cb = c['buy']; cs = c['sell'] + c['sell_tax']
    nav = np.asarray(nav, float); bench = np.asarray(bench, float); T = len(didx)
    pxa = nav if px is None else np.asarray(px, float)
    r = np.full(T, np.nan); rb = np.full(T, np.nan); mae = np.full(T, np.nan); rp = np.full(T, np.nan)
    for t in range(T - h):
        d0, d1 = int(didx[t]), int(didx[t + h])
        if d0 < 0 or d1 <= d0 or not (np.isfinite(nav[d0]) and np.isfinite(nav[d1]) and np.isfinite(bench[d0]) and np.isfinite(bench[d1])
                                      and np.isfinite(pxa[d0]) and np.isfinite(pxa[d1])):
            continue
        seg = nav[d0:d1 + 1]; seg = seg[np.isfinite(seg)]
        w = (1 - cb) * seg / nav[d0]
        mae[t] = w.min() - 1.0
        r[t] = w[-1] * (1 - cs) - 1.0 if np.isfinite(nav[d1]) else np.nan
        rb[t] = (1 - cb) * bench[d1] / bench[d0] * (1 - cs) - 1.0
        rp[t] = (1 - cb) * pxa[d1] / pxa[d0] * (1 - cs) - 1.0
    return {'r': r, 'rb': rb, 'rp': rp, 'e': rp - rb, 'mae': mae}


def rs_active_12_1(px_m, vni_m):
    """M12_1 = ln(P[t-1]/P[t-12]) - ln(B[t-1]/B[t-12]) trên chỉ số GIÁ (bỏ tháng vừa kết thúc). Cần t >= 12."""
    T = len(px_m); a = np.full(T, np.nan)
    with np.errstate(invalid='ignore', divide='ignore'):
        a[12:] = np.log(px_m[11:T - 1] / px_m[:T - 12]) - np.log(vni_m[11:T - 1] / vni_m[:T - 12])
    a[~np.isfinite(a)] = np.nan
    return a


def past_vol(px, didx, window=VOL_WINDOW):
    """Độ lệch chuẩn log-return ngày (quy năm) trong `window` phiên kết thúc tại ngày cuối tháng t (chỉ dữ liệu <= t)."""
    px = np.asarray(px, float); T = len(didx); v = np.full(T, np.nan)
    with np.errstate(invalid='ignore', divide='ignore'):
        lr = np.log(px[1:] / px[:-1])
    for t in range(T):
        d = int(didx[t])
        if d < window:
            continue
        seg = lr[d - window:d]; seg = seg[np.isfinite(seg)]
        if len(seg) >= int(0.7 * window):
            v[t] = seg.std() * math.sqrt(252)
    return v


def val_percentile(out):
    """Percentile PIT của chỉ số chính (0-1) lấy từ out['series']['roll'][chính]['60']['pct'] (đã dựng PIT bởi engine)."""
    try:
        pm = primary_metric(out); p = _arr(out['series']['roll'][pm]['60']['pct']) / 100.0
        return p, pm
    except (KeyError, TypeError):
        return None, None


def cycle_dummies(out, T):
    cyc = (out.get('series') or {}).get('cycle')
    if not cyc or len(cyc) != T:
        return None, []
    D = np.full((T, len(CYCLE_DUMMIES)), np.nan)
    for t, c in enumerate(cyc):
        if c == 'recovery':
            D[t] = 0.0
        elif c in CYCLE_DUMMIES:
            D[t] = [float(c == k) for k in CYCLE_DUMMIES]
    keep = [j for j in range(D.shape[1]) if np.nanmax(D[:, j]) > 0] if np.isfinite(D).any() else []
    if not keep:
        return None, []
    return D[:, keep], [f'phase_{CYCLE_DUMMIES[j]}' for j in keep]


def build_features2(out, P):
    T = P['T']; g = {}
    g['rs'] = (rs_active_12_1(P['px_m'], P['vni_m'])[:, None], ['active_12_1'])
    g['vol'] = (past_vol(P['px'], P['didx'])[:, None], ['vol_63d'])
    pct, pm = val_percentile(out)
    if pct is not None and len(pct) == T and np.isfinite(pct).any():
        g['val'] = (pct[:, None], [f'{pm}_pct60'])
    D, names = cycle_dummies(out, T)
    if D is not None:
        g['cycle'] = (D, names)
    return g


def _logit_fit2(X, y, lam, iters=60):
    A = np.column_stack([np.ones(len(X)), X]); k = A.shape[1]; w = np.zeros(k)
    pen = lam * np.eye(k); pen[0, 0] = 0
    for _ in range(iters):
        p = 1 / (1 + np.exp(-np.clip(A @ w, -30, 30)))
        g = A.T @ (y - p) - pen @ w; H = A.T @ (A * (p * (1 - p))[:, None]) + pen + 1e-9 * np.eye(k)
        st = np.linalg.solve(H, g); w += st
        if np.abs(st).max() < 1e-8:
            break
    return w


def _fit_std(X, y, lam):
    mu = X.mean(0); sd = X.std(0); sd = np.where(sd < 1e-9, 1.0, sd)
    return mu, sd, _logit_fit2((X - mu) / sd, y, lam)


def _pred_std(m, x):
    mu, sd, w = m
    return float(1 / (1 + np.exp(-np.clip(w[0] + ((x - mu) / sd) @ w[1:], -30, 30))))


def _choose_lambda(X, y, idx, h):
    """Train/validation theo thời gian: validation = 30% nhãn cuối của train; phần fit chỉ gồm nhãn kết thúc trước điểm đầu validation (purge)."""
    n = len(idx); nv = max(8, int(round(VAL_FRAC * n))); v = idx[-nv:]; tr = idx[:-nv]
    tr = tr[tr + h <= v[0]]
    if len(tr) < MIN_SUBTRAIN or min(y[tr].sum(), len(tr) - y[tr].sum()) < 3:
        return LAMBDA_DEFAULT
    best = None
    for lam in LAMBDA_GRID:
        m = _fit_std(X[tr], y[tr], lam)
        pv = 1 / (1 + np.exp(-np.clip(m[2][0] + ((X[v] - m[0]) / m[1]) @ m[2][1:], -30, 30)))
        b = float(np.mean((pv - y[v]) ** 2))
        if best is None or b <= best[0] + 1e-12:
            best = (b, lam)      # hoà -> lambda lớn hơn (lưới tăng dần)
    return best[1]


def walk_forward2(X, y, h, refit=REFIT2):
    """Expanding, tại t chỉ dùng nhãn s với s+h <= t (interval nhãn kết thúc không sau thời điểm dự báo). X None = baseline (tần suất train).
    Trả (p, n_train, lam)."""
    y = np.asarray(y, float); T = len(y); p = np.full(T, np.nan); ntr = np.zeros(T, int); lam_t = np.full(T, np.nan)
    ar = np.arange(T)
    ok = np.isfinite(y) if X is None else (np.isfinite(y) & np.isfinite(X).all(1))
    model = None; last = None; lam = None
    for t in range(T):
        idx = ar[ok & (ar <= t - h)]
        ntr[t] = len(idx)
        if len(idx) < MIN_TRAIN or min(y[idx].sum(), len(idx) - y[idx].sum()) < MIN_MINORITY:
            continue
        if model is None or t - last >= refit:
            if X is None:
                model = float(y[idx].mean())
            else:
                lam = _choose_lambda(X, y, idx, h); model = _fit_std(X[idx], y[idx], lam)
            last = t
        if X is None:
            p[t] = model
        elif np.isfinite(X[t]).all():
            p[t] = _pred_std(model, X[t]); lam_t[t] = lam
    return p, ntr, lam_t


def block_boot_ci(d, L, B=BOOT_B, seed=BOOT_SEED, lvl=0.95):
    """CI bootstrap theo khối thời gian liên tiếp (moving block, độ dài L) cho trung bình của chuỗi d (theo thứ tự thời gian)."""
    d = np.asarray(d, float); d = d[np.isfinite(d)]; N = len(d)
    if N < 5:
        return None
    L = int(max(1, min(L, N))); rng = np.random.default_rng(seed)
    nb = -(-N // L); starts = rng.integers(0, N - L + 1, (B, nb))
    idx = (starts[:, :, None] + np.arange(L)[None, None, :]).reshape(B, -1)[:, :N]
    m = d[idx].mean(1)
    return [float(np.percentile(m, 100 * (1 - lvl) / 2)), float(np.percentile(m, 100 * (1 + lvl) / 2))]


def _calibration(p, y, nbins=5):
    n = len(p); k = min(nbins, n // 6)
    if k < 2:
        return []
    order = np.argsort(p, kind='stable'); rows = []
    for i, ch in enumerate(np.array_split(order, k)):
        rows.append({'bin': i + 1, 'n': int(len(ch)), 'pred': _r(p[ch].mean(), 4), 'obs': _r(y[ch].mean(), 4)})
    return rows


def _loss(p, y):
    pp = np.clip(p, 1e-4, 1 - 1e-4)
    return (pp - y) ** 2, -(y * np.log(pp) + (1 - y) * np.log(1 - pp))


def run_target(groups, y, h, seed):
    """Chạy mọi mô hình cho một nhãn nhị phân y (NaN = chưa hoàn tất). Trả (dict kết quả, tập chỉ số t OOS duy nhất)."""
    T = len(y); preds = {}; info = {}
    for mid, label, gs in M2_MODELS:
        miss = [g for g in gs if g not in groups]
        if miss:
            info[mid] = {'why': 'thiếu dữ liệu: ' + ','.join(miss)}
            continue
        X = None if not gs else np.column_stack([groups[g][0] for g in gs])
        preds[mid] = walk_forward2(X, y, h)
    fin = np.isfinite(y)
    models = []; used = set(); vol_p = preds.get('M-VOL', (None,))[0]
    p0 = preds['M0'][0]
    for mid, label, gs in M2_MODELS:
        feats = sum((groups[g][1] for g in gs if g in groups), [])
        rec = {'id': mid, 'label': label, 'features': feats, 'status': 'exploratory'}
        if mid not in preds:
            models.append(dict(rec, status='insufficient', why=info[mid]['why'])); continue
        p, ntr, lam = preds[mid]
        pair = fin & np.isfinite(p) & np.isfinite(p0); n = int(pair.sum())
        yy = y[pair]; minority = int(min(yy.sum(), n - yy.sum())) if n else 0
        if n < MIN_TEST2 or minority < 1:
            why = (f'chưa đủ nhãn: số điểm dự báo ngoài mẫu ghép cặp với M0 = {n} (< {MIN_TEST2}); điều kiện fit: >= {MIN_TRAIN} nhãn hoàn tất và >= {MIN_MINORITY} biến cố lớp ít hơn'
                   if n < MIN_TEST2 else 'nhãn ngoài mẫu chỉ có một lớp')
            models.append(dict(rec, status='insufficient', why=why, n_test=n, n_train_last=int(ntr[-1]))); continue
        used |= set(np.where(pair)[0].tolist())
        bs, ll = _loss(p[pair], yy); b0, l0 = _loss(p0[pair], yy)
        rec.update(n_test=n, n_events_test=int(yy.sum()), brier=_r(bs.mean()), logloss=_r(ll.mean()),
                   calibration=_calibration(p[pair], yy), lambda_median=_r(np.nanmedian(lam[pair]), 2) if mid != 'M0' else None,
                   n_train_first=int(ntr[np.where(pair)[0][0]]), n_train_last=int(ntr[np.where(pair)[0][-1]]),
                   test_window=[int(np.where(pair)[0][0]), int(np.where(pair)[0][-1])])
        if mid != 'M0':
            d = b0 - bs; dl = l0 - ll
            rec['brier_m0_same_points'] = _r(b0.mean())
            ci = block_boot_ci(d, vb.main_block(h), seed=seed)
            rec['delta_brier'] = {'mean': _r(d.mean()), 'ci95': [_r(ci[0]), _r(ci[1])] if ci else None,
                                  'note': 'd = Brier(M0) - Brier(Mk) trên cùng điểm dự báo; dương = mô hình tốt hơn M0; CI bootstrap khối thời gian dài 2h tháng'}
            cl = block_boot_ci(dl, vb.main_block(h), seed=seed + 1)
            rec['delta_logloss'] = {'mean': _r(dl.mean()), 'ci95': [_r(cl[0]), _r(cl[1])] if cl else None}
            rec['vs_m0'] = ('better' if ci and ci[0] > 0 else 'worse' if ci and ci[1] < 0 else 'inconclusive') if ci else 'inconclusive'
            if vol_p is not None and mid != 'M-VOL':
                pv = pair & np.isfinite(vol_p)
                if pv.sum() >= MIN_TEST2:
                    bv, _ = _loss(vol_p[pv], y[pv]); bk, _ = _loss(p[pv], y[pv]); dv = bv - bk; cv = block_boot_ci(dv, vb.main_block(h), seed=seed + 2)
                    rec['delta_brier_vs_vol'] = {'mean': _r(dv.mean()), 'ci95': [_r(cv[0]), _r(cv[1])] if cv else None, 'n': int(pv.sum()),
                                                  'note': 'd = Brier(M-VOL) - Brier(Mk): mô hình có tốt hơn khi chỉ biết biến động quá khứ không'}
        models.append(rec)
    return {'models': models, 'base_rate_train_only': True, 'status': 'exploratory'}, used


def build_models2(out, inp):
    """D.models2 (SPEC mục 9 + hợp đồng dữ liệu D). Trả dict thuần JSON."""
    P = prep_market(out, inp); T = P['T']; groups = build_features2(out, P)
    lab = {h: net_labels(P['nav'], P['vni'], P['didx'], h, px=P['px']) for h in (6, 3)}
    mk = lambda cond, a: np.where(np.isfinite(a), cond.astype(float), np.nan)  # noqa: E731
    specs = [('rel', 6, 'E_net > 0 (chênh lợi suất net so VN-Index, h=6T)', mk(lab[6]['e'] > 0, lab[6]['e'])),
             ('rel_h3', 3, 'E_net > 0 (h=3T, phụ)', mk(lab[3]['e'] > 0, lab[3]['e']))]
    for dl in DOWN_LEVELS:
        specs.append((f'down{int(round(dl * 100))}', 6, f'MAE theo NAV hằng ngày < -{int(round(dl * 100))}% trong 6T', mk(lab[6]['mae'] < -dl, lab[6]['mae'])))
    targets = {}; uniq = set()
    for i, (name, h, desc, y) in enumerate(specs):
        res, used = run_target(groups, y, h, BOOT_SEED + 100 * i)
        res.update(h=h, event=desc, n_labeled=int(np.isfinite(y).sum()), n_events_labeled=int(np.nansum(y)), n_forecast_points_unique=len(used))
        if used:
            res['test_dates'] = [str(P['mdates'][min(used)]), str(P['mdates'][max(used)])]
        for m in res['models']:
            m.pop('test_window', None)
        targets[name] = res
        uniq |= {(h, t) for t in used}
    uniq6 = {t for (h, t) in uniq if h == 6}
    return {'horizon': 6, 'status': 'exploratory', 'base_rate_train_only': True, 'targets': targets,
            'n_forecast_points_unique': len(uniq6), 'nav_basis': P['nav_basis'], 'excess_basis': 'price_vs_price', 'methodology_version': vb.METHODOLOGY,
            'method': {
                'estimator': f'Logistic ridge, chuẩn hóa trong train, expanding, refit mỗi {REFIT2} tháng; penalty chọn trong lưới {list(LAMBDA_GRID)} bằng train/validation theo thời gian (validation = {int(VAL_FRAC * 100)}% nhãn cuối, purge theo interval nhãn); không winsorize.',
                'purge': 'tại thời điểm dự báo t chỉ dùng nhãn có s + h <= t (nhãn kết thúc sau t bị loại)',
                'labels': 'R_net = NAV(h)/NAV(0)-1 với phí mua 0,15%, phí bán 0,15% + thuế 0,1% trừ tại h; NAV = ' + ('tổng lợi suất' if P['nav_basis'] == 'total_return' else 'chỉ số giá') + ' ngành (dùng cho R_net tuyệt đối và MAE); E_net = R_net của CHỈ SỐ GIÁ ngành trừ R_net VN-Index (chỉ số giá), cùng cơ sở giá hai phía và cùng chi phí, không cộng cổ tức vào phía ngành; MAE = min NAV hằng ngày trong [0,h] so với NAV(0) (theo đóng cửa); vào tại đóng cửa ngày cuối tháng t.',
                'features': {'rs': 'active 12-1 = ln(P[t-1]/P[t-12]) - ln(B[t-1]/B[t-12]) trên chỉ số giá ngành và VN-Index', 'val': 'percentile PIT 60T của chỉ số chính do engine dựng (out.series.roll[chính][60].pct, tối thiểu số quan sát do engine quy định)',
                             'cycle': 'pha chu kỳ PIT (out.series.cycle), dummy; pha unclear/thiếu = N/A', 'vol': 'độ lệch chuẩn log-return ngày 63 phiên (quy năm), chỉ dữ liệu đến t'},
                'sufficiency': f'mỗi lần fit cần >= {MIN_TRAIN} nhãn hoàn tất và >= {MIN_MINORITY} biến cố của lớp ít hơn; mô hình cần >= {MIN_TEST2} điểm dự báo ngoài mẫu ghép cặp với M0, nếu không status=insufficient và không có số',
                'comparison': 'delta_brier = Brier(M0) - Brier(Mk) trên cùng điểm dự báo ghép cặp (khác mô hình có thể khác tập điểm vì cần feature); CI 95% bootstrap khối thời gian liên tiếp, độ dài = 2 x h tháng (vbt-3.1), B=' + str(BOOT_B) + ', seed cố định; log loss là phụ',
                'caveat': 'Thăm dò hồi cứu: điểm dự báo chồng lấn nên CI chỉ gần đúng, mẫu ngoài mẫu nhỏ; mô hình thua M0 vẫn được lưu và hiển thị; không dùng SPA chuẩn cho mô hình nested.'}}
