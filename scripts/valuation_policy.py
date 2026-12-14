#!/usr/bin/env python3
"""Policy (quy tắc mua) theo episode - SPEC_METHODOLOGY_V2 mục 10. Thăm dò hồi cứu, tiêu chí CHƯA khóa.

Tín hiệu được KHÓA TRƯỚC khi xem kết quả (tham số trong POLICY_DEF, ghi vào output.definition):
  RS_on  = active 12-1 của chính ngành (so VN-Index, chỉ số giá) > trung vị lịch sử PIT của chính nó (chỉ các tháng s < t, cần >= 24 giá trị).
  VAL_on = percentile PIT 60T của chỉ số chính <= 50 (nửa dưới).
  signal = RS_on AND VAL_on  (1), ngược lại 0; N/A nếu thiếu một trong hai (không coi là 0).
Lý do thay tercile liên ngành bằng "vượt trung vị lịch sử của chính nó": tercile liên ngành cần dữ liệu toàn ngành (phần RS ngành xử lý riêng, vs_all_sectors = null);
bản một-ngành chỉ dùng được dữ liệu của ngành đó, không look-ahead.
Episode: bắt đầu tại t khi signal[t]=1 và tháng trước đó quan sát được off (signal=0); giữ h=6 tháng; không mở episode mới trước khi hết kỳ; nếu còn on khi hết kỳ
thì chỉ vào lại sau một tháng off xác nhận rồi on mới. Vào tại đóng cửa ngày cuối tháng t (cùng quy ước nhãn của models2).
KHÔNG đặt δ, d, π_max thành tiêu chí phê duyệt.
"""
import numpy as np

import valuation_models as vm

H = 6
RS_MIN_HISTORY = 24
VAL_MAX_PCT = 50.0
MIN_EPISODES = 5
POLICY_DEF = {
    'signal': 'RS_on AND VAL_on',
    'rs_on': f'active 12-1 của chính ngành (chỉ số giá ngành so VN-Index) > trung vị lịch sử PIT của chính nó (các tháng < t, cần >= {RS_MIN_HISTORY} giá trị)',
    'val_on': f'percentile PIT 60T của chỉ số chính <= {int(VAL_MAX_PCT)} (nửa dưới)',
    'rs_note': 'Thay cho "RS cao tercile liên ngành": cần dữ liệu toàn ngành nên để phần RS ngành xử lý (vs_all_sectors = null). Tín hiệu khóa trước khi xem kết quả.',
    'episode': f'một episode mỗi ngành; bắt đầu khi tín hiệu chuyển off->on (tháng trước quan sát được off); giữ {H} tháng; không chồng lấn cùng ngành; còn on khi hết kỳ thì chỉ vào lại sau off xác nhận (1 tháng off) rồi on mới',
    'horizon_months': H,
    'entry': 'đóng cửa ngày cuối tháng quyết định (cùng quy ước nhãn models2)',
    'outcome': 'R_net = NAV(h)/NAV(0)-1 (phí mua 0,15%, phí bán 0,15% + thuế 0,1%); E_net = R_net chỉ số GIÁ ngành - R_net VN-Index (chỉ số giá, cùng chi phí; vbt-3.1: không cộng cổ tức vào phía ngành); R_net tuyệt đối và MAE theo NAV tổng lợi suất nếu có; MAE theo NAV hằng ngày (đóng cửa)',
    'locked_before_results': True,
    'min_episodes': MIN_EPISODES,
}


def rs_median_pit(a, min_hist=RS_MIN_HISTORY):
    """Trung vị của a[s], s < t (không gồm t), cần >= min_hist giá trị hữu hạn."""
    T = len(a); m = np.full(T, np.nan)
    for t in range(T):
        v = a[:t]; v = v[np.isfinite(v)]
        if len(v) >= min_hist:
            m[t] = np.median(v)
    return m


def signal_series(active, med, pct100, vmax=VAL_MAX_PCT):
    """1 = on, 0 = off, NaN = thiếu dữ liệu (không coi là 0)."""
    T = len(active); s = np.full(T, np.nan)
    ok = np.isfinite(active) & np.isfinite(med) & np.isfinite(pct100)
    rs_on = active > med; v_on = pct100 <= vmax
    s[ok] = (rs_on & v_on)[ok].astype(float)
    return s


def find_episodes(sig, h=H):
    """Danh sách chỉ số bắt đầu: off->on (tháng trước = 0 quan sát được), không chồng lấn (t >= start_trước + h)."""
    starts = []; nxt = 0
    for t in range(1, len(sig)):
        if t >= nxt and sig[t] == 1.0 and sig[t - 1] == 0.0:
            starts.append(t); nxt = t + h
    return starts


def _stats(r, e, mae):
    r = np.asarray(r, float); e = np.asarray(e, float); mae = np.asarray(mae, float); n = len(e)
    if n == 0:
        return {'n': 0}
    win = r[r > 0]; loss = r[r <= 0]
    return {'n': int(n), 'mean_net_excess': vm._r(e.mean()), 'median_net_excess': vm._r(np.median(e)),
            'p_abs': vm._r((r > 0).mean(), 4), 'p_rel': vm._r((e > 0).mean(), 4),
            'p_down': {str(int(d * 100)): vm._r((mae < -d).mean(), 4) for d in vm.DOWN_LEVELS},
            'mean_win': vm._r(win.mean()) if len(win) else None, 'mean_loss': vm._r(loss.mean()) if len(loss) else None}


def build_policy(out, inp):
    """D.policy (SPEC mục 10). Trả dict thuần JSON."""
    P = vm.prep_market(out, inp); T = P['T']
    lab = vm.net_labels(P['nav'], P['vni'], P['didx'], H, px=P['px'])
    active = vm.rs_active_12_1(P['px_m'], P['vni_m']); med = rs_median_pit(active)
    pct, pm = vm.val_percentile(out)
    base = {'definition': dict(POLICY_DEF, valuation_metric=pm), 'criteria_locked': False, 'vs_all_sectors': None,
            'status': 'exploratory', 'nav_basis': P['nav_basis'], 'excess_basis': 'price_vs_price'}
    if pct is None or len(pct) != T:
        return dict(base, episodes=[], summary={'n': 0}, vs_unconditional=None, vs_vnindex=None, ladder_hint='insufficient',
                    why='thiếu percentile định giá chính')
    sig = signal_series(active, med, pct * 100.0)
    starts = find_episodes(sig)
    eps = []; done = []
    for t in starts:
        end = t + H
        rec = {'start': str(P['mdates'][t]), 'end': str(P['mdates'][end]) if end < T else None}
        if np.isfinite(lab['e'][t]):
            rec.update(status='done', r_net=vm._r(lab['r'][t]), r_vnindex=vm._r(lab['rb'][t]), net_excess=vm._r(lab['e'][t]), mae=vm._r(lab['mae'][t]))
            done.append(t)
        else:
            rec.update(status='open')      # chưa đủ h tháng: chưa hoàn tất, không gán 0
        eps.append(rec)
    n = len(done)
    first = np.where(np.isfinite(sig))[0]
    cur = None
    if len(first):
        t = T - 1
        cur = {'date': str(P['mdates'][t]), 'signal': None if not np.isfinite(sig[t]) else int(sig[t]),
               'active_12_1': vm._r(active[t]), 'rs_median_pit': vm._r(med[t]), 'val_pct60': vm._r(pct[t] * 100, 2) if np.isfinite(pct[t]) else None,
               'note': 'trạng thái tín hiệu mô tả, không phải khuyến nghị'}
    unc_idx = [t for t in range(T) if np.isfinite(sig[t]) and np.isfinite(lab['e'][t])]
    unc = _stats(lab['r'][unc_idx], lab['e'][unc_idx], lab['mae'][unc_idx]) if unc_idx else {'n': 0}
    n_on = int(np.nansum(sig == 1.0))
    base.update(episodes=eps, n_signal_months=int(np.isfinite(sig).sum()), n_on_months=n_on,
                n_episodes_open=len(eps) - n, current=cur)
    if n < MIN_EPISODES:
        return dict(base, summary={'n': n}, vs_unconditional={**unc, 'note': 'mua vô điều kiện cùng ngành mọi tháng có tín hiệu; mẫu chồng lấn, chỉ để mô tả'} if unc_idx else None,
                    vs_vnindex=None, ladder_hint='insufficient',
                    why=f'chỉ {n} episode hoàn tất (< {MIN_EPISODES}): chưa đủ bằng chứng, không báo thống kê')
    r = lab['r'][done]; e = lab['e'][done]; mae = lab['mae'][done]
    summ = _stats(r, e, mae)
    ci = vm.block_boot_ci(e, 1, seed=vm.BOOT_SEED + 7)
    summ['ci95'] = [vm._r(ci[0]), vm._r(ci[1])] if ci else None
    summ['ci_note'] = 'CI 95% bootstrap trung bình net excess theo episode; các cửa sổ không chồng lấn nên khối = 1 episode, n nhỏ nên rộng và chỉ gần đúng'
    summ['mae_median'] = vm._r(np.median(mae))
    vs_u = dict(unc, note='mua vô điều kiện cùng ngành mọi tháng có tín hiệu, h=6T; cửa sổ chồng lấn nên chỉ mô tả (không phải mẫu độc lập)')
    if unc_idx:
        diff = summ['mean_net_excess'] - unc['mean_net_excess']
        vs_u['policy_minus_unconditional_mean_excess'] = vm._r(diff)
        vs_u['diff_ci95'] = [vm._r(ci[0] - unc['mean_net_excess']), vm._r(ci[1] - unc['mean_net_excess'])] if ci else None
        vs_u['diff_ci_note'] = 'CI của trung bình policy trừ hằng số trung bình vô điều kiện; không tính phương sai của phía vô điều kiện'
    vs_v = {'n': n, 'mean_r_net_policy': vm._r(r.mean()), 'mean_r_net_vnindex': vm._r(lab['rb'][done].mean()), 'mean_net_excess': summ['mean_net_excess'],
            'p_rel': summ['p_rel'], 'benchmark': 'VN-Index chỉ số giá (không cổ tức), cùng chi phí mua/bán',
            'note': 'mean_net_excess tính từ chỉ số giá hai phía; mean_r_net_policy theo NAV (tổng lợi suất nếu có) nên hiệu hai số này có thể lệch phần cổ tức'}
    return dict(base, summary=summ, vs_unconditional=vs_u, vs_vnindex=vs_v, ladder_hint='exploratory_retro')
