#!/usr/bin/env python3
"""Nghiên cứu cổ phiếu + backtest theo pha/trạng thái cho tab Chu kỳ ngành (mọi ngành).

  python -X utf8 scripts/sector_cycle_research.py <key> [--cycle PATH] [--market PATH] [--out-dir DIR]

Đọc : data/cycle/<key>.json (views[vk]: tickers, op.rows[{p,known,phase,regime}], events A/B, rebalance[{date,tickers}] nếu có)
      data/raw/cycle/<key>/market.json (scripts/fetch_cycle_market.py)
Ghi : data/cycle/<key>-research.json + .js (window.SECTOR_CYCLE_RESEARCH[key]); cùng cấu trúc POWER_CYCLE_RESEARCH
      (daily_dates, daily_vnindex, views[vk]{chart, rebalance_summary, compare, event_study, strategies, capacity, ...},
      assumptions, cost_note, data_quality, survivorship) + khóa mới `phase_backtest`.

Không tải mạng. Idempotent (trừ built_at). Hàm thuần của backtest (state_observations, cell_stats, ...) không đọc file.

NGUYÊN TẮC backtest theo pha: trạng thái chỉ dùng từ ngày `known` (ngày thông tin thực sự công bố); vào lệnh ở phiên
ĐẦU TIÊN SAU `known`; lợi suất tương lai 1/3/6/12 tháng chỉ tính nếu cửa sổ đã kết thúc <= asof (không cắt ngắn);
rổ liquidity-adjusted dùng chuẩn thanh khoản tại từng ngày tái cân bằng (cr.build_basket), thành viên theo thời điểm
(views[vk].rebalance) khi có; chưa đủ bằng chứng -> verdict "insufficient" và mọi số thống kê là null.
"""
from __future__ import annotations

import bisect
import datetime as dt
import json
import math
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_engine as ce  # noqa: E402
import cycle_research as cr  # noqa: E402
import run_power_cycle_research as rp  # noqa: E402  (tái dùng make_ticker, window_ret, liq_flags, weights_at, month_series, rr, r)

r, rr = rp.r, rp.rr

DEFAULTS = {
    'price_start': '2016-01-01',
    'cap_start': '2018-01-02',         # số cp ngầm định chỉ có từ 12/2017
    'horizons_m': (1, 3, 6, 12),
    'min_episodes': 5,                 # số lượt trạng thái (episode) tối thiểu có cửa sổ tương lai đầy đủ
    'min_obs': 12,                     # số quan sát hàng tháng tối thiểu
    'min_nonoverlap': 3,               # số cửa sổ không chồng lấn tối thiểu để được 'supported'/'contrary'
    'alpha': 0.05,                     # ngưỡng p đã hiệu chỉnh Holm (thống nhất 0,05 như engine định giá; trước 0,10)
    'boot_reps': 800,
    'boot_block_mult': 2,              # khối bootstrap = max(boot_block_mult x horizon, boot_block_min) tháng (Q-04: khối = h quá ngắn cho quan sát chồng lấn)
    'boot_block_min': 3,
    'boot_ci': 0.95,
    'wf_min_train_obs': 12,
    'wf_min_train_episodes': 3,
    'state_skip': ('unclear',),
    'merge_gap': 2,                    # gộp nhiễu: chuỗi cùng trạng thái cách nhau <= 2 tháng thuộc một episode
    'liq_filter': dict(cr.LIQ_DEFAULT),   # GTGD trung vị 60 phiên >= 1 tỷ, >=95% ngày giao dịch, >=120 phiên niêm yết
    'cap_limit': 0.30,                 # trần 30%/mã
    'min_names': 4,                    # rổ liq: trần 30%/mã cần >= 4 mã đủ điều kiện để phân bổ đủ 100% (3 mã chỉ phủ 90%)
    'participations': (0.05, 0.10, 0.15),   # giới hạn lệnh theo % GTGD phiên
    'rebalance': 'Q',
    'investable_ratio': 0.5,           # rổ liquidity-adjusted phải giữ >= 50% lợi thế vượt trội của rổ EW
}


# ======================================================================
# A. thống kê thuần
# ======================================================================
def _mean(x):
    return sum(x) / len(x) if x else None


def _sd(x):
    if len(x) < 2:
        return None
    m = _mean(x)
    return math.sqrt(sum((v - m) ** 2 for v in x) / (len(x) - 1))


EXCL_STATE = '_excl'


def month_index(d):
    return int(d[:4]) * 12 + int(d[5:7])


def _betainc(a, b, x):
    """Hàm beta không đầy đủ chính quy I_x(a, b) (liên phân số Lentz); chỉ dùng stdlib."""
    if x <= 0.0:
        return 0.0
    if x >= 1.0:
        return 1.0
    lbeta = math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b)
    front = math.exp(lbeta + a * math.log(x) + b * math.log(1.0 - x))
    if x > (a + 1.0) / (a + b + 2.0):
        return 1.0 - _betainc(b, a, 1.0 - x)
    tiny = 1e-300
    f, c, d = 1.0, 1.0, 0.0
    for i in range(0, 400):
        m = i // 2
        if i == 0:
            num = 1.0
        elif i % 2 == 0:
            num = (m * (b - m) * x) / ((a + 2.0 * m - 1.0) * (a + 2.0 * m))
        else:
            num = -((a + m) * (a + b + m) * x) / ((a + 2.0 * m) * (a + 2.0 * m + 1.0))
        d = 1.0 + num * d
        d = tiny if abs(d) < tiny else d
        d = 1.0 / d
        c = 1.0 + num / c
        c = tiny if abs(c) < tiny else c
        cd = c * d
        f *= cd
        if abs(1.0 - cd) < 1e-12:
            break
    return front * (f - 1.0) / a


def t_two_sided_p(t, df):
    """p hai phía của phân phối Student t với df bậc tự do (df >= 1)."""
    x = df / (df + t * t)
    return min(1.0, _betainc(df / 2.0, 0.5, x))


def hac_mean(x, mi, lag, df=None):
    """Trung bình mẫu + sai số chuẩn Newey-West (Bartlett) cho quan sát lấy mẫu hàng tháng, chồng lấn tới `lag` tháng.
    mi = chỉ số tháng của từng quan sát (khoảng cách thời gian thật giữa các quan sát, kể cả không liên tiếp).
    df=None: p theo phân phối chuẩn (hành vi cũ); df >= 1: p theo Student t(df) (vbt-3.1 Q-04: df = số cửa sổ không chồng lấn - 1, vì n quan sát chồng lấn chỉ có ~n/h thông tin độc lập)."""
    n = len(x)
    if n < 3:
        return None
    m = sum(x) / n
    e = [v - m for v in x]
    s = sum(v * v for v in e)
    for a in range(n):
        for b in range(a + 1, n):
            k = mi[b] - mi[a]
            if k > lag:
                break
            s += 2 * (1 - k / (lag + 1)) * e[a] * e[b]
    var = max(s, 0.0) / n / n
    se = math.sqrt(var)
    if se <= 0:
        return {'mean': m, 'se': None, 't': None, 'p': None, 'lag': lag, 'df': None if df is None else max(1, int(df))}
    t = m / se
    p = math.erfc(abs(t) / math.sqrt(2)) if df is None else t_two_sided_p(t, max(1, int(df)))
    return {'mean': m, 'se': se, 't': t, 'p': p, 'lag': lag, 'df': None if df is None else max(1, int(df))}


def nonoverlap_p(x, mi, h):
    """p hai phía (Student t, n-1 bậc) của trung bình trên tập quan sát KHÔNG chồng lấn (hai quan sát liên tiếp cách >= h tháng), lấy trung vị p qua
    các điểm xuất phát (h điểm đầu tiên) để không phụ thuộc điểm bắt đầu. Bảo thủ: mô phỏng H0 cho sai số loại I <= 5% (HAC t(n_eff-1) vẫn 8-12%).
    Trả None nếu mọi tập con < 3 quan sát hoặc không có phương sai."""
    ps = []
    for j in range(min(max(h, 1), len(x))):
        sel, last = [x[j]], mi[j]
        for a in range(j + 1, len(x)):
            if mi[a] - last >= h:
                sel.append(x[a])
                last = mi[a]
        m = len(sel)
        if m < 3:
            continue
        sd = _sd(sel)
        if not sd or sd <= 0:
            continue
        ps.append(t_two_sided_p(_mean(sel) / (sd / math.sqrt(m)), m - 1))
    if not ps:
        return None
    ps.sort()
    k = len(ps)
    return ps[k // 2] if k % 2 else (ps[k // 2 - 1] + ps[k // 2]) / 2


def block_bootstrap_ci(x, block, reps, ci, seed):
    """CI bootstrap khối vòng (circular) của trung bình, theo thứ tự thời gian; seed cố định (tái lập)."""
    n = len(x)
    if n < 3:
        return None
    rnd = random.Random(seed)
    b = max(1, min(block, n))
    k = math.ceil(n / b)
    means = []
    for _ in range(reps):
        s = 0.0
        cnt = 0
        for _j in range(k):
            st = rnd.randrange(n)
            for q in range(b):
                s += x[(st + q) % n]
                cnt += 1
        means.append(s / cnt)
    means.sort()
    lo = means[int((1 - ci) / 2 * (reps - 1))]
    hi = means[int((1 + ci) / 2 * (reps - 1))]
    return [lo, hi]


def boot_block(h, params):
    """Độ dài khối bootstrap (tháng): max(boot_block_mult x h, boot_block_min). Quan sát hàng tháng chồng lấn h tháng cần khối >= 2h."""
    return int(max(params.get('boot_block_mult', 2) * h, params.get('boot_block_min', 3)))


def holm(pvals):
    """Hiệu chỉnh Holm-Bonferroni. pvals: dict key -> p (None bỏ qua). Trả key -> p đã hiệu chỉnh."""
    items = sorted(((p, k) for k, p in pvals.items() if p is not None))
    m = len(items)
    out, run = {}, 0.0
    for i, (p, k) in enumerate(items):
        run = max(run, min(1.0, (m - i) * p))
        out[k] = run
    return out


def nonoverlap_count(obs):
    """Số cửa sổ [entry, exit] không chồng lấn (greedy theo thời gian)."""
    last, n = None, 0
    for o in sorted(obs, key=lambda o: o['entry_i']):
        if last is None or o['entry_i'] >= last:
            n += 1
            last = o['exit_i']
    return n


# ======================================================================
# B. trạng thái -> quan sát (không look-ahead)
# ======================================================================
def state_rows(rows, field='phase', skip=('unclear',), merge_gap=2):
    """Dòng chuỗi vận hành -> [{'p','known','state','ep'}] theo thứ tự ngày biết. Episode = chuỗi dòng liên tiếp cùng trạng thái;
    dòng thiếu known hoặc trạng thái bị bỏ (None/unclear) ngắt episode. Hai chuỗi cùng trạng thái cách nhau <= merge_gap
    dòng trạng thái khác (nhiễu 1-2 tháng) được gộp thành một episode để không đếm nhiễu là đợt trạng thái.
    Không dùng bất kỳ giá trị nào sau `known`."""
    seq = sorted((x for x in rows if x.get('known')), key=lambda x: (x['known'], x['p']))
    out, ep, prev = [], -1, object()
    runs = []   # [state, ep, n_rows]
    last_run = {}   # state -> index trong runs
    for x in seq:
        s = x.get(field)
        if s == EXCL_STATE:   # giai đoạn bị loại (cờ regime): ngắt hẳn, không gộp episode hai bên
            prev = object()
            last_run.clear()
            continue
        if s is None or s in skip:
            prev = object()
            continue
        if s != prev:
            k = last_run.get(s)
            if k is not None and sum(r_[2] for r_ in runs[k + 1:]) <= merge_gap and runs[k + 1:]:
                runs.append([s, runs[k][1], 0])
            else:
                ep += 1
                runs.append([s, ep, 0])
            last_run[s] = len(runs) - 1
            prev = s
        runs[-1][2] += 1
        out.append({'p': x['p'], 'known': x['known'], 'state': s, 'ep': runs[-1][1]})
    return out


def state_observations(cal, srows, asof=None):
    """Mỗi dòng trạng thái -> quan sát với phiên vào lệnh = phiên đầu tiên SAU ngày known."""
    out = []
    asof = asof or cal[-1]
    for s in srows:
        i = bisect.bisect_right(cal, s['known'])
        if i >= len(cal) or cal[i] > asof:
            continue
        out.append({**s, 'entry_i': i, 'entry': cal[i], 'm': month_index(cal[i])})
    return out


def forward_window(cal, i, h, asof=None):
    """Phiên thoát cho cửa sổ h tháng từ phiên i; None nếu chưa đủ dữ liệu tới asof (không cắt ngắn)."""
    target = ce.add_months_date(cal[i], h)
    asof = asof or cal[-1]
    if target > asof or target > cal[-1]:
        return None
    j = cr._on_or_before(cal, target)
    return j if j is not None and j > i else None


def _vol_mdd(nav, i, j):
    seg = nav[i:j + 1]
    if any(v is None for v in seg):
        return None, None
    rets = [seg[k] / seg[k - 1] - 1 for k in range(1, len(seg))]
    sd = _sd(rets)
    return (sd * math.sqrt(252) if sd is not None else None), cr.max_drawdown(seg)


def build_obs_table(cal, bench, obs, basket_navs, h, asof=None, rep_ok=None, cost_fn=None):
    """Quan sát hợp lệ cho từng rổ ở horizon h. basket_navs: {tên: nav list}. rep_ok[tên](entry_i) -> False thì bỏ quan sát.
    Trả {tên: [{... entry_i, exit_i, ret, bench, excess, vol, mdd, cost}]}."""
    res = {k: [] for k in basket_navs}
    for o in obs:
        j = forward_window(cal, o['entry_i'], h, asof)
        if j is None:
            continue
        i = o['entry_i']
        b = bench[j] / bench[i] - 1
        for k, nav in basket_navs.items():
            if nav[i] is None or nav[j] is None or nav[i] <= 0:
                continue
            if rep_ok and rep_ok.get(k) and not rep_ok[k](i):
                continue
            ret = nav[j] / nav[i] - 1
            vol, mdd = _vol_mdd(nav, i, j)
            res[k].append({'state': o['state'], 'ep': o['ep'], 'entry_i': i, 'exit_i': j, 'entry': cal[i], 'exit': cal[j], 'm': o['m'],
                           'ret': ret, 'bench': b, 'excess': ret - b, 'vol': vol, 'mdd': mdd,
                           'cost': cost_fn(k, i) if cost_fn else None})
    return res


def halves_check(obs_state, cut_m):
    """Dấu và cỡ mẫu của trung bình excess ở nửa đầu / nửa sau (cắt theo tháng trung vị của mọi quan sát)."""
    a = [o['excess'] for o in obs_state if o['m'] <= cut_m]
    b = [o['excess'] for o in obs_state if o['m'] > cut_m]
    out = {'first': {'n': len(a), 'mean_excess': _mean(a)}, 'second': {'n': len(b), 'mean_excess': _mean(b)}}
    out['same_sign'] = None if (not a or not b) else ((_mean(a) > 0) == (_mean(b) > 0))
    return out


def cell_stats(obs_state, h, params, cut_m, seed):
    """Thống kê một ô (trạng thái x horizon x rổ). Không đủ bằng chứng -> chỉ trả số đếm + verdict 'insufficient'."""
    n = len(obs_state)
    eps = {}
    for o in obs_state:
        eps.setdefault(o['ep'], []).append(o)
    n_ep = len(eps)
    n_no = nonoverlap_count(obs_state) if n else 0
    base = {'n_obs': n, 'n_episodes': n_ep, 'n_nonoverlap': n_no, 'horizon_m': h}
    nulls = {k: None for k in ('mean_ret', 'median_ret', 'mean_excess', 'median_excess', 'win_abs', 'win_rel', 'mdd_mean', 'mdd_worst',
                               'vol_mean', 'return_risk', 'ep_mean_excess', 'ep_win_rel', 'ci_excess', 'hac', 'p', 'halves',
                               'cost_roundtrip', 'net_mean_excess')}
    if n < params['min_obs'] or n_ep < params['min_episodes']:
        why = []
        if n < params['min_obs']:
            why.append(f"{n} quan sát < {params['min_obs']}")
        if n_ep < params['min_episodes']:
            why.append(f"{n_ep} episode < {params['min_episodes']}")
        return {**base, **nulls, 'verdict': 'insufficient', 'reason': 'Chưa đủ bằng chứng: ' + '; '.join(why)}
    x = [o['excess'] for o in obs_state]
    rt = [o['ret'] for o in obs_state]
    mi = [o['m'] for o in obs_state]
    order = sorted(range(n), key=lambda k: obs_state[k]['entry_i'])
    xs = [x[k] for k in order]
    mis = [mi[k] for k in order]
    hac = hac_mean(xs, mis, max(h - 1, 0), df=max(1, n_no - 1))
    p_nov = nonoverlap_p(xs, mis, max(h, 1))
    p_fin = None if (hac is None or hac['p'] is None or p_nov is None) else max(hac['p'], p_nov)   # bảo thủ: lớn hơn của HAC t(n_eff-1) và t trên tập không chồng lấn
    if hac is not None:
        hac = {**hac, 'p_hac_t': hac['p'], 'p_nonoverlap': p_nov}
    ci = block_bootstrap_ci(xs, boot_block(h, params), params['boot_reps'], params['boot_ci'], seed)
    ep_means = [_mean([o['excess'] for o in v]) for v in eps.values()]
    vols = [o['vol'] for o in obs_state if o['vol'] is not None]
    mdds = [o['mdd'] for o in obs_state if o['mdd'] is not None]
    costs = [o['cost'] for o in obs_state if o.get('cost') is not None]
    mean_x = _mean(x)
    vol_h = (_mean(vols) * math.sqrt(h / 12)) if vols else None
    cost = _mean(costs) if costs else None
    return {**base,
            'mean_ret': _mean(rt), 'median_ret': cr._median(rt), 'mean_excess': mean_x, 'median_excess': cr._median(x),
            'win_abs': sum(1 for v in rt if v > 0) / n, 'win_rel': sum(1 for v in x if v > 0) / n,
            'mdd_mean': _mean(mdds), 'mdd_worst': min(mdds) if mdds else None, 'vol_mean': _mean(vols),
            'return_risk': (_mean(rt) / vol_h) if vol_h else None,
            'ep_mean_excess': _mean(ep_means), 'ep_win_rel': sum(1 for v in ep_means if v > 0) / len(ep_means),
            'ci_excess': ci, 'hac': hac, 'p': p_fin, 'halves': halves_check(obs_state, cut_m),
            'cost_roundtrip': cost, 'net_mean_excess': None if cost is None else mean_x - cost,
            'verdict': None, 'reason': None}


def apply_verdicts(cells, params):
    """cells: {key: stats}. Hiệu chỉnh Holm trên toàn bộ p của họ kiểm định rồi gán verdict. Sửa tại chỗ."""
    adj = holm({k: c['p'] for k, c in cells.items() if c.get('p') is not None})
    for k, c in cells.items():
        if c['verdict'] == 'insufficient':
            c['p_adj'] = None
            continue
        c['p_adj'] = adj.get(k)
        ci = c['ci_excess']
        same = c['halves']['same_sign']
        pos = c['mean_excess'] > 0
        sig = c['p_adj'] is not None and c['p_adj'] < params['alpha'] and ci is not None
        stable = same is True and c['n_nonoverlap'] >= params['min_nonoverlap']
        if sig and pos and ci[0] > 0 and c['ep_win_rel'] >= 0.5 and stable:
            c['verdict'], c['reason'] = 'supported', 'Vượt VN-Index có ý nghĩa sau hiệu chỉnh bội, ổn định giữa hai nửa mẫu'
        elif sig and (not pos) and ci[1] < 0 and c['ep_win_rel'] <= 0.5 and stable:
            c['verdict'], c['reason'] = 'contrary', 'Kém VN-Index có ý nghĩa sau hiệu chỉnh bội, ổn định giữa hai nửa mẫu'
        else:
            bits = []
            if not sig:
                bits.append('p đã hiệu chỉnh/CI không đạt')
            if same is not True:
                bits.append('không ổn định giữa hai nửa mẫu' if same is False else 'một nửa mẫu không có quan sát')
            if c['n_nonoverlap'] < params['min_nonoverlap']:
                bits.append(f"chỉ {c['n_nonoverlap']} cửa sổ không chồng lấn")
            c['verdict'], c['reason'] = 'weak', 'Bằng chứng yếu: ' + '; '.join(bits or ['dấu hiệu không nhất quán'])


def walk_forward(obs_all, params, h=None):
    """Train mở rộng, test ngoài mẫu: tại mỗi quan sát k, chỉ dùng các quan sát CÙNG trạng thái có cửa sổ đã KẾT THÚC trước ngày vào lệnh k.
    Train đủ lớn và trung bình excess > 0 -> 'nắm giữ rổ'; ngược lại giữ VN-Index (excess 0).
    vbt-3.1 (Q-05): 'supported' chỉ khi excess net (trừ cost_roundtrip từng quan sát) trung bình > 0, > nhóm không nắm giữ VÀ CI bootstrap khối (>= 2h tháng) của excess net loại 0;
    dấu dương mà không đạt CI/chi phí (hoặc thiếu chi phí) -> 'sign_only' ("Dấu dương, chưa kiểm định")."""
    obs = sorted(obs_all, key=lambda o: o['entry_i'])
    test = []
    for k, o in enumerate(obs):
        tr = [q for q in obs if q['state'] == o['state'] and q['exit_i'] <= o['entry_i']]
        if len(tr) < params['wf_min_train_obs'] or len({q['ep'] for q in tr}) < params['wf_min_train_episodes']:
            continue
        test.append((o, _mean([q['excess'] for q in tr]) > 0))
    if not test:
        return {'n_test': 0, 'verdict': 'insufficient', 'reason': 'Không đủ dữ liệu train mở rộng', 'by_state': {}}
    lg = [o['excess'] for o, f in test if f]
    nl = [o['excess'] for o, f in test if not f]
    by = {}
    for s in sorted({o['state'] for o, _ in test}):
        l = [o['excess'] for o, f in test if f and o['state'] == s]
        by[s] = {'n_test': sum(1 for o, _ in test if o['state'] == s), 'n_long': len(l), 'mean_excess_long': _mean(l)}
    ne = len({o['ep'] for o, f in test if f})
    out = {'n_test': len(test), 'n_long': len(lg), 'n_long_episodes': ne, 'mean_excess_long': _mean(lg), 'mean_excess_not_long': _mean(nl),
           'win_rel_long': (sum(1 for v in lg if v > 0) / len(lg)) if lg else None,
           'strategy_mean_excess': sum(lg) / len(test), 'by_state': by,
           'first_test': min(o['entry'] for o, _ in test), 'last_test': max(o['entry'] for o, _ in test)}
    if len(test) < params['min_obs'] or len(lg) < params['min_obs'] or ne < params['min_episodes']:
        out['verdict'], out['reason'] = 'insufficient', 'Ngoài mẫu quá ít quan sát/episode để kết luận'
        for k in ('mean_excess_long', 'mean_excess_not_long', 'win_rel_long', 'strategy_mean_excess'):
            out[k] = None
        for v in by.values():
            v['mean_excess_long'] = None
    elif out['mean_excess_long'] > 0 and (out['mean_excess_not_long'] is None or out['mean_excess_long'] > out['mean_excess_not_long']):
        long_obs = [o for o, f in test if f]
        costs = [o.get('cost') for o in long_obs]
        net = [o['excess'] - c for o, c in zip(long_obs, costs)] if all(c is not None for c in costs) else None
        basis = net if net is not None else [o['excess'] for o in long_obs]
        ci = block_bootstrap_ci(basis, boot_block(h or 6, params), params['boot_reps'], params['boot_ci'], f'wf|{h}|{len(basis)}')
        out['mean_excess_long_net'] = _mean(net) if net is not None else None
        out['cost_mean_long'] = _mean(costs) if net is not None else None
        out['ci_long'] = ci
        out['ci_basis'] = 'net (trừ cost_roundtrip)' if net is not None else 'gross (thiếu chi phí từng quan sát)'
        if net is not None and ci is not None and ci[0] > 0 and out['mean_excess_long_net'] > 0:
            out['verdict'], out['reason'] = 'supported', 'Excess net ngoài mẫu dương, CI bootstrap khối loại 0 và hơn nhóm không nắm giữ'
        else:
            out['verdict'] = 'sign_only'
            out['reason'] = 'Dấu dương, chưa kiểm định: ' + ('thiếu chi phí để tính excess net' if net is None else 'CI khối/excess net không loại được 0')
    else:
        out['verdict'], out['reason'] = 'weak', 'Ngoài mẫu không giữ được lợi thế'
    return out


def investable_flag(ew, ff, liq, params):
    """Cờ khả thi đầu tư của một ô. True/False/None (None = không có lợi thế headline hoặc chưa kiểm chứng được)."""
    heads = [c for c in (ew, ff) if c and c['verdict'] == 'supported']
    if not heads:
        return None, 'Không có lợi thế thống kê trên rổ nghiên cứu'
    head = max(heads, key=lambda c: c['mean_excess'])
    if liq is None or liq['verdict'] == 'insufficient':
        return None, 'Chưa kiểm chứng được trên rổ liquidity-adjusted (thiếu dữ liệu/episode)'
    if liq['verdict'] != 'supported':
        return False, ('Vượt VN-Index chủ yếu nhờ mã kém thanh khoản: rổ liquidity-adjusted không còn bằng chứng ('
                       + (liq['reason'] or '') + ')')
    if liq['mean_excess'] < params['investable_ratio'] * head['mean_excess']:
        return False, (f"Rổ liquidity-adjusted giữ <{params['investable_ratio']:.0%} lợi thế vượt trội của rổ nghiên cứu: "
                       'lợi thế tập trung ở mã kém thanh khoản')
    if liq['net_mean_excess'] is not None and liq['net_mean_excess'] <= 0:
        return False, 'Chi phí giao dịch (phí, thuế, spread proxy) xóa lợi thế trên rổ liquidity-adjusted'
    return True, 'Lợi thế còn trên rổ liquidity-adjusted và sau chi phí proxy'


# ======================================================================
# C. backtest một góc nhìn
# ======================================================================
def rep_checker(bk):
    """rep_ok(entry_i): rổ tại phiên đó có đại diện (>= min_names mã đạt chuẩn) theo lần tái cân bằng gần nhất <= phiên."""
    dates = [x['date'] for x in bk['rebalances']]
    cal = bk['dates']

    def f(i):
        k = bisect.bisect_right(dates, cal[i]) - 1
        return k >= 0 and not bk['rebalances'][k]['not_representative']
    return f


def run_phase_backtest(cal, bench, rows_by_dim, baskets, tickers, params, key='x', asof=None):
    """rows_by_dim: {dim: [row]}; baskets: {'ew': bk, 'ff': bk|None, 'liq': bk} (dict của build_basket).
    Trả {dim: {...}}. Thuần (không đọc file)."""
    asof = asof or cal[-1]
    navs = {k: b['nav'] for k, b in baskets.items() if b}
    rep = {k: rep_checker(b) for k, b in baskets.items() if b and k != 'ew'}

    def cost_fn(k, i):
        b = baskets[k]
        w = rp.weights_at(b, tickers, cal[i])
        if not w:
            return None
        inv = sum(w.values())
        hs = sum(x * cr.half_spread(tickers[t], i) for t, x in w.items())
        c = cr.COSTS
        return 2 * c['fee'] * inv + c['sell_tax'] * inv + 2 * hs

    out = {}
    for dim, rows in rows_by_dim.items():
        srows = state_rows(rows, dim, params['state_skip'], params['merge_gap'])
        obs = state_observations(cal, srows, asof)
        states = sorted({s['state'] for s in srows})
        eps_all = {}
        for s in srows:
            e = eps_all.setdefault(s['ep'], {'state': s['state'], 'start_known': s['known'], 'end_known': s['known'], 'n_months': 0})
            e['end_known'] = s['known']
            e['n_months'] += 1
        if not obs:
            out[dim] = {'states': {}, 'episodes': list(eps_all.values()), 'timeline': [[s['known'], s['p'], s['state']] for s in srows],
                        'verdict': 'insufficient', 'reason': 'Không có quan sát trạng thái'}
            continue
        cut_m = sorted(o['m'] for o in obs)[len(obs) // 2]
        cells, tables = {}, {}
        for h in params['horizons_m']:
            tab = build_obs_table(cal, bench, obs, navs, h, asof, rep, cost_fn)
            tables[h] = tab
            for bk_name, lst in tab.items():
                for s in states:
                    sub = [o for o in lst if o['state'] == s]
                    cells[(s, h, bk_name)] = cell_stats(sub, h, params, cut_m, f'{key}|{dim}|{s}|{h}|{bk_name}')
                cells[('*', h, bk_name)] = cell_stats(lst, h, params, cut_m, f'{key}|{dim}|*|{h}|{bk_name}')
        # hiệu chỉnh bội riêng từng rổ (họ = mọi trạng thái x horizon của rổ đó)
        for bk_name in navs:
            apply_verdicts({k: c for k, c in cells.items() if k[2] == bk_name}, params)   # họ Holm = mọi trạng thái x horizon + ô toàn mẫu của rổ trong góc nhìn/chiều (trước đây tách ô toàn mẫu)
        out_states = {}
        for s in states:
            n_ep = len({x['ep'] for x in srows if x['state'] == s})
            by_h = {}
            for h in params['horizons_m']:
                ew, ff, liq = cells.get((s, h, 'ew')), cells.get((s, h, 'ff')), cells.get((s, h, 'liq'))
                inv, why = investable_flag(ew, ff, liq, params)
                by_h[str(h)] = {'ew': ew, 'ff': ff, 'liq': liq, 'verdict': ew['verdict'] if ew else 'insufficient',
                                'verdict_liq': liq['verdict'] if liq else 'insufficient', 'investable': inv, 'investable_reason': why}
            out_states[s] = {'n_months': sum(1 for x in srows if x['state'] == s), 'n_episodes_total': n_ep, 'by_horizon': by_h}
        baseline = {str(h): {k: cells[('*', h, k)] for k in navs} for h in params['horizons_m']}
        wf = {}
        for h in params['horizons_m']:
            wf[str(h)] = {k: walk_forward(tables[h][k], params, h) for k in navs}
        cur = srows[-1]
        out[dim] = {'states': out_states, 'baseline': baseline, 'walk_forward': wf,
                    'episodes': list(eps_all.values()), 'timeline': [[s['known'], s['p'], s['state']] for s in srows],
                    'current': {'state': cur['state'], 'known': cur['known'], 'period': cur['p'],
                                'since_known': min(e['start_known'] for e in eps_all.values() if e['end_known'] == cur['known'] and e['state'] == cur['state'])},
                    'split_month': f'{(cut_m - 1) // 12}-{(cut_m - 1) % 12 + 1:02d}'}
    return out


# ======================================================================
# D. dữ liệu -> rổ, nghiên cứu (giống run_power_cycle_research, cấu hình theo ngành)
# ======================================================================
def load_params(cycle):
    p = dict(DEFAULTS)
    p['liq_filter'] = dict(cr.LIQ_DEFAULT)
    cfg = ((cycle.get('config') or {}).get('research') or {})
    for k, v in cfg.items():
        if k == 'liq_filter':
            p['liq_filter'].update(v)
        elif k in p:
            p[k] = v
    return p


def members_fn(view, tick):
    hist = sorted(view.get('rebalance') or [], key=lambda x: x['date'])
    if not hist:
        return lambda d: tick
    dates = [x['date'] for x in hist]

    def f(d):
        k = bisect.bisect_right(dates, d) - 1
        return [t for t in hist[k]['tickers']] if k >= 0 else []
    return f


def build_tickers(mk, cal):
    tickers, dq, dl = {}, {}, {}
    last = cal[-1]
    for t, rows in mk['prices'].items():
        lst = (mk.get('listing') or {}).get(t) or {}
        stale_delist = lst.get('status') == 'delisted' and rows[-1][0] < last
        tk, q = rp.make_ticker(cal, t, rows, (mk.get('liquidity') or {}).get(t), (mk.get('events') or {}).get(t),
                               (mk.get('implied_shares') or {}).get(t), delisted=rows[-1][0] if stale_delist else None)
        tickers[t], dq[t] = tk, q
        q['last_price'] = rows[-1][0]
        q['first_price'] = rows[0][0]
    for t, x in (mk.get('delisted') or {}).items():
        dl[t], q = rp.make_ticker(cal, t, x['prices'], x.get('liquidity'), x.get('events'), x.get('implied_shares'), delisted=x.get('last_price_date'))
        dq[t] = {**q, 'delisted': True, 'last_price': x.get('last_price_date'), 'first_price': x.get('first_price_date')}
    ff = (mk.get('free_float') or {})
    for t, rows in ff.items():
        if t in tickers:
            tickers[t].free_float = sorted(rows)
    return tickers, dl, dq


def basket_set(cal, TK, mem, P, with_ff):
    """Các rổ chuẩn của một góc nhìn: EW (price/total), cap/ff, liquidity-adjusted, liqw."""
    reb = P['rebalance']
    cs = P['cap_start']
    B = {
        'ew_price': cr.build_basket(cal, TK, mem, 'ew', 'price', reb),
        'ew_total': cr.build_basket(cal, TK, mem, 'ew', 'total', reb),
        'cap_price': cr.build_basket(cal, TK, mem, 'cap', 'price', reb, use_free_float=False, start=cs),
        'cap_total': cr.build_basket(cal, TK, mem, 'cap', 'total', reb, use_free_float=False, start=cs),
        'liq_price': cr.build_basket(cal, TK, mem, 'cap', 'price', reb, liq_filter=P['liq_filter'], cap_limit=P['cap_limit'], min_names=P['min_names'], start=cs),
        'liq_total': cr.build_basket(cal, TK, mem, 'cap', 'total', reb, liq_filter=P['liq_filter'], cap_limit=P['cap_limit'], min_names=P['min_names'], start=cs),
        'liqw_price': cr.build_basket(cal, TK, mem, 'liqw', 'price', reb),
        'liqw_total': cr.build_basket(cal, TK, mem, 'liqw', 'total', reb),
    }
    if with_ff:
        B['ff_price'] = cr.build_basket(cal, TK, mem, 'cap', 'price', reb, use_free_float=True, start=cs)
        B['ff_total'] = cr.build_basket(cal, TK, mem, 'cap', 'total', reb, use_free_float=True, start=cs)
    return B


def _tick_daily(cal, tk):
    i0 = bisect.bisect_left(cal, rp.TICK_DAILY_START)
    row = {}
    for k, lv in (('p', tk.lv_p), ('t', tk.lv_t)):
        seg = lv[i0:]
        b = next((x for x in seg if x), None)
        row[k] = [None if x is None or not b else round(x / b * 100, 2) for x in seg]
    return row


def run(cycle, mk, key, out_dir):
    P = load_params(cycle)
    vn = dict(mk['index']['VNINDEX'])
    cal = [d for d in sorted(vn) if d >= P['price_start']]
    bl = [vn[d] for d in cal]
    asof = cal[-1]
    tickers, dl, dq = build_tickers(mk, cal)
    liq_now = {t: rr(cr.liquidity(tk, len(cal) - 1), 4) for t, tk in tickers.items()}
    ff_available = sorted(t for t, tk in tickers.items() if tk.free_float)
    # free-float chỉ được gọi là PIT khi có chuỗi tỷ lệ lịch sử (ngày biết) phủ từ cap_start; một ảnh chụp hiện tại kéo ngược thì KHÔNG phải free-float PIT
    ff_pit = sorted(t for t in ff_available if tickers[t].free_float[0][0] <= P['cap_start'] and len(tickers[t].free_float) >= 2)
    ff_snapshot_only = sorted(set(ff_available) - set(ff_pit))

    out_views, bt_views, sens_views = {}, {}, {}
    used = set()
    for vk in cycle['view_order']:
        v = cycle['views'][vk]
        tick = [t for t in v['tickers'] if t in tickers]
        hist = {t for x in (v.get('rebalance') or []) for t in x['tickers']}
        pool = sorted(set(tick) | (hist & set(tickers)))
        used |= set(pool)
        missing = [t for t in v['tickers'] if t not in tickers]
        mem = members_fn(v, tick)
        TK = {t: tickers[t] for t in pool}
        if not pool:
            out_views[vk] = {'label': v.get('label'), 'tickers': [], 'missing': missing, 'chart': None}
            continue
        has_ff = bool(pool) and all(t in ff_pit for t in pool)
        print('view', vk, len(pool), 'mã', flush=True)
        B = basket_set(cal, TK, mem, P, has_ff)
        series = {k: rp.month_series(cal, b['nav']) for k, b in B.items()}
        series['vnindex'] = rp.month_series(cal, bl)
        months = sorted(series['vnindex'])
        chart = {'months': months, **{k: [r(s.get(m), 2) for m in months] for k, s in series.items()}}
        rb_sum = {}
        for k, b in B.items():
            if not k.endswith('_price'):
                continue
            rbs = [x for x in b['rebalances'] if x['date'] >= P['cap_start']] if k not in ('ew_price', 'liqw_price') else b['rebalances']
            last = b['rebalances'][-1] if b['rebalances'] else None
            rb_sum[k] = {'formula': b['formula'], 'n_rebalances': len(rbs),
                         'fallback_share': r(sum(1 for x in rbs if x['fallback']) / len(rbs)) if rbs else None,
                         'not_representative_share': r(sum(1 for x in rbs if x['not_representative']) / len(rbs)) if rbs else None,
                         'cap_basis_last': last['cap_basis'] if last else None,
                         'last': rr({'date': last['date'], 'weights': last['weights'], 'n_eligible': last['n_eligible'], 'cash': last['cash'],
                                     'excluded': last['excluded'], 'not_representative': last['not_representative']}) if last else None,
                         'n_eligible_by_rebalance': [[x['date'], x['n_eligible']] for x in rbs]}
        wins = {'3M': (ce.add_months_date(asof, -3), asof), '1Y': (ce.add_months_date(asof, -12), asof),
                '3Y': (ce.add_months_date(asof, -36), asof), 'since_2018': (P['cap_start'], asof)}
        compare = []
        for wn, (a, b) in wins.items():
            bm = rp.window_ret(cal, bl, a, b)
            row = {'window': wn, 'start': a, 'end': b, 'vnindex': r(bm)}
            for k, bk in B.items():
                x = rp.window_ret(cal, bk['nav'], a, b)
                row[k] = r(x)
                if k.endswith('_price'):
                    row[k + '_excess_pp'] = None if x is None or bm is None else r((x - bm) * 100, 2)
            row.update(rr(rp.liq_flags(B['liq_price'], a, b)))
            if row['liq_not_representative']:
                row['liq_note'] = (f"Rổ thanh khoản < {P['min_names']} mã đạt chuẩn: trần {P['cap_limit']:.0%}/mã không phân bổ đủ 100% (phần còn lại là tiền mặt 0%): "
                                   'không đại diện, không nhận quan sát backtest và không dùng để kết luận.')
            compare.append(row)

        evs = v.get('events') or []
        ev_in = [{'id': f"{e['signal_period']}-{e['type']}", 'A': e['A']['date'], 'direction': 'up' if e['type'] == 'upturn' else 'down'}
                 for e in evs if (e.get('A') or {}).get('date')]
        sig_b = [{'id': f"{e['signal_period']}-{e['type']}-B", 'date': e['B']['date'], 'direction': 'up' if e['type'] == 'upturn' else 'down'}
                 for e in evs if (e.get('B') or {}).get('date')]
        es_out, strat_out, beta_effect, es_liq_sum = None, {}, None, None
        if ev_in:
            es = cr.event_study(cal, B['ew_price']['nav'], bl, ev_in, total_level=B['ew_total']['nav'])
            es_liq = cr.event_study(cal, B['liq_price']['nav'], bl, ev_in)
            es_rows = [{'id': x['id'], 'A': x['A'], 'direction': x['direction'], 'entry': x.get('entry'), 'beta': r(x.get('beta')),
                        'w': {k: (None if w is None else {kk: (r(w[kk]) if kk != 'raw_relative_pp' else r(w[kk], 2))
                                                         for kk in ('absolute', 'benchmark', 'raw_relative_pp', 'abnormal', 'net', 'total_return')}
                                  | ({'overlaps': w['overlaps']} if w and w.get('overlaps') else {}))
                              for k, w in x['windows'].items()}} for x in es['rows']]
            es_out = {'rows': es_rows, 'summary': rr(es['summary']), 'by_direction': rr(es['summary_by_direction']),
                      'liq_summary': rr(es_liq['summary']), 'cost': es['cost']}
            beta_effect = {k: {'raw_relative_pp': rr(s['raw_relative_pp']), 'abnormal': rr(s['abnormal']), 'n_overlapping': s['n_overlapping']}
                           for k, s in es['summary'].items()}
            sig_a = [{'id': x['id'], 'date': x['A'], 'direction': x['direction']} for x in ev_in]
            strat = cr.strategy_suite(cal, bl, B['ew_price']['nav'], sig_a, sig_b, level_liq=B['liq_price']['nav'],
                                      basket_value=cr.aggregate_value(TK, mem, cal))
            strat_out = {k: {'metrics': rr(s['metrics']) if s else None,
                             'trades': rr([{kk: t.get(kk) for kk in ('signal', 'entry', 'exit', 'open', 'gross', 'bench', 'relative_pp', 'abnormal', 'net', 'skipped')
                                            if t.get(kk) is not None} for t in s['trades']]) if s else None,
                             'nav_monthly': rr([[m, x] for m, x in rp.month_series([d for d, _ in s['nav']], [x for _, x in s['nav']]).items()]) if s else None}
                         for k, s in strat.items()}

        cw = (ce.add_months_date(asof, -6), ce.add_months_date(asof, -3))
        cap_rows, cap_flags = [], set()
        for bn in ('ew_price', 'liq_price'):
            w = rp.weights_at(B[bn], TK, cw[0])
            if w:
                for c in cr.capacity(TK, w, cw[0], cw[1], basis='price', participations=tuple(P['participations'])):
                    c.pop('note', None)
                    cap_flags.update(c.pop('flags'))
                    cp = c.pop('cost_pct')
                    cap_rows.append(rr({'basket': bn, **c, **{'cost_' + k: x for k, x in cp.items()}}))
        dwin = (ce.add_months_date(asof, -3), asof)
        dk = cr.decompose_excess(cal, TK, mem, bl, *dwin)
        beta_rep = cr.beta_report(cal, B['ew_price']['nav'], bl, asof)
        decomp = rr({'start': dk['start'], 'end': dk['end'], 'bench_ret': dk['bench_ret'], 'returns': dk['returns'], 'betas': {'recommended': beta_rep['beta']},
                     'components': dk['components'], 'by_ticker': dk['by_ticker'], 'stale': dk['stale']})
        contrib = {}
        for wn, (a, b) in {'3M': dwin, '1Y': (ce.add_months_date(asof, -12), asof), '3Y': (ce.add_months_date(asof, -36), asof)}.items():
            cb = cr.contributions(B['ew_price'], TK, a, b)
            if not cb:
                continue
            i0, i1 = cr._on_or_before(cal, a), cr._on_or_before(cal, b)
            tr = {t: (None if TK[t].lv_p[i0] is None or TK[t].lv_p[i1] is None else TK[t].lv_p[i1] / TK[t].lv_p[i0] - 1) for t in tick if t in TK}
            cl = cr.contributions(B['liqw_price'], TK, a, b)
            wl = rp.weights_at(B['liqw_price'], TK, cl['start']) if cl else None
            contrib[wn] = rr({'start': cb['start'], 'end': cb['end'], 'basket_ret': cb['basket_ret'], 'by_ticker': cb['by_ticker'], 'ticker_ret': tr,
                              'liqw': cl and {'basket_ret': cl['basket_ret'], 'by_ticker': cl['by_ticker'], 'w_start': wl}})
        daily = {'p': [r(x, 2) for x in B['ew_price']['nav']], 't': [r(x, 2) for x in B['ew_total']['nav']],
                 'v': [None if x is None else r(x / 1e9, 2) for x in cr.aggregate_value(TK, mem, cal)],
                 'l': [r(x, 2) for x in B['liqw_price']['nav']], 'lt': [r(x, 2) for x in B['liqw_total']['nav']]}

        # ---- backtest theo pha/trạng thái ----
        raw_rows = (v.get('op') or {}).get('rows') or []
        rows = raw_rows
        # giai đoạn bị cờ exclude_from_backtest (mặc định KHÔNG có: stress/Covid nằm trong kết quả chính) bị loại: che trạng thái, episode bị ngắt
        rows = [{**x, 'phase': EXCL_STATE, 'regime': EXCL_STATE} if x.get('excl_bt') else x for x in rows]
        dims = [d for d in ('phase', 'regime') if sum(1 for x in rows if x.get(d)) >= max(1, len(rows) // 2)]
        if cycle.get('mode') == 'momentum' and 'phase' in dims and not any(x.get('phase') not in (None, 'unclear') for x in rows):
            dims.remove('phase')
        baskets = {'ew': B['ew_price'], 'liq': B['liq_price'], 'ff': B.get('ff_price')}
        bt = run_phase_backtest(cal, bl, {d: rows for d in dims}, baskets, TK, P, key=f'{key}|{vk}', asof=asof) if dims else {}
        bt_views[vk] = {'label': v.get('label'), 'n_tickers': len(pool), 'dims': bt, 'no_phase': bool(v.get('no_phase')),
                        'free_float': 'available' if has_ff else None, 'missing_tickers': missing}
        # độ nhạy KHÔNG Covid: chỉ chỉ số chính (rổ ew), h = 6 (chính) và 3 (phụ), tính lại khi loại tháng có cờ stress
        stress = sorted(x['p'] for x in raw_rows if x.get('stress') or x.get('excl_bt'))
        if stress and dims:
            sm = set(stress)
            rows_nc = [{**x, 'phase': EXCL_STATE, 'regime': EXCL_STATE} if x['p'] in sm else x for x in raw_rows]
            P_nc = {**P, 'horizons_m': (6, 3)}
            snc = run_phase_backtest(cal, bl, {d: rows_nc for d in dims}, {'ew': B['ew_price'], 'liq': None, 'ff': None}, TK, P_nc, key=f'{key}|{vk}|nocovid', asof=asof)
            sens_views[vk] = {'label': v.get('label'), 'basket': 'ew_price', 'excluded_months': stress, 'n_excluded_months': len(stress), 'dims': snc}
        # độ nhạy thiên lệch sống sót của backtest (rổ EW, có/không mã đã hủy niêm yết) cho góc nhìn đầu tiên
        out_views[vk] = {'label': v.get('label'), 'tickers': pool, 'missing': missing, 'chart': chart, 'rebalance_summary': rb_sum, 'compare': compare,
                         'event_study': es_out, 'beta_effect': beta_effect, 'strategies': strat_out,
                         'capacity': rp.table(cap_rows), 'capacity_flags': sorted(cap_flags), 'capacity_window': list(cw), 'beta': rr(beta_rep),
                         'daily': daily, 'decomp_3m': decomp, 'contrib': contrib, 'valuation': None}

    # sống sót: rổ view đầu có/không mã hủy niêm yết (EW và liquidity filter)
    surv = None
    first_vk = next((k for k in cycle['view_order'] if out_views.get(k, {}).get('chart')), None)
    if dl and first_vk:
        at = out_views[first_vk]['tickers']
        U = {**{t: tickers[t] for t in at}, **dl}
        b_no = cr.build_basket(cal, {t: tickers[t] for t in at}, lambda d: at, 'ew', 'price')
        b_yes = cr.build_basket(cal, U, lambda d: list(U), 'ew', 'price')
        l_no = cr.build_basket(cal, {t: tickers[t] for t in at}, lambda d: at, 'ew', 'price', liq_filter=P['liq_filter'])
        l_yes = cr.build_basket(cal, U, lambda d: list(U), 'ew', 'price', liq_filter=P['liq_filter'])
        surv = {'view': first_vk, 'delisted': sorted(dl), 'rows': [], 'per_ticker': {}}
        for t, tk in dl.items():
            lv = [x for x in tk.lv_p if x]
            surv['per_ticker'][t] = rr({'first': cal[tk.first_i] if tk.first_i is not None else None,
                                        'last': cal[tk.delist_i] if tk.delist_i is not None else None,
                                        'price_ret_in_calendar': (lv[-1] / lv[0] - 1) if len(lv) > 1 else None})
        for wn, (a, b) in {'since_start': (P['price_start'], asof), 'since_2018': (P['cap_start'], asof), '3Y': (ce.add_months_date(asof, -36), asof)}.items():
            x0, x1 = rp.window_ret(cal, b_no['nav'], a, b), rp.window_ret(cal, b_yes['nav'], a, b)
            y0, y1 = rp.window_ret(cal, l_no['nav'], a, b), rp.window_ret(cal, l_yes['nav'], a, b)
            surv['rows'].append(rr({'window': wn, 'without_delisted': x0, 'with_delisted': x1, 'diff_pp': None if None in (x0, x1) else (x0 - x1) * 100,
                                    'liq_filtered_without': y0, 'liq_filtered_with': y1,
                                    'liq_filtered_diff_pp': None if None in (y0, y1) else (y0 - y1) * 100}))
        surv['chart'] = {'months': sorted(rp.month_series(cal, b_no['nav'])), 'without': [r(x, 2) for x in rp.month_series(cal, b_no['nav']).values()],
                         'with': [r(x, 2) for x in rp.month_series(cal, b_yes['nav']).values()]}
        surv['note'] = ('Mã hủy niêm yết có giá finfo nhưng thường chưa có BCTC trong mẫu; dùng để đo thiên lệch sống sót của rổ giá. '
                        'Sau ngày giao dịch cuối, phần vốn ở mã đó chuyển tiền mặt 0% tới lần tái cân bằng kế tiếp.')
    elif not dl:
        surv = {'view': first_vk, 'delisted': [], 'rows': [], 'note': 'Chưa có mã hủy niêm yết nào được tải (fetch_cycle_market.py --delisted hoặc CONFIG["delisted"]): thiên lệch sống sót CHƯA được đo, rổ theo danh sách mã hiện tại.'}

    notes = ['Thanh khoản = khối lượng/GTGD khớp lệnh (không gồm thỏa thuận).',
             'Số cổ phiếu = số ngầm định vốn hóa/giá của VNDirect, có từ 12/2017; rổ vốn hóa và liquidity-adjusted bắt đầu ' + P['cap_start'] + '.',
             ('Free-float PIT: chỉ dựng rổ ff_* khi MỌI mã của góc nhìn có chuỗi tỷ lệ free-float lịch sử (có ngày biết, từ ' + P['cap_start'] + ') ; góc nhìn khác để null.' if ff_pit else
              'Không có free-float lịch sử point-in-time: chưa có rổ free-float; rổ vốn hóa là vốn hóa thường (số cổ phiếu ngầm định). '
              'Tỷ lệ free-float hiện tại KHÔNG được kéo ngược để gọi là free-float PIT.'),
             'Events VNDirect chỉ phủ khoảng 2022 trở đi; trước đó sự kiện suy ra từ bước nhảy adClose/close (loại tiền/cổ phiếu là suy luận).',
             'Thành viên rổ theo views[vk].rebalance (point-in-time) khi có, nếu không là danh sách mã hiện tại (thiên lệch sống sót; xem survivorship).']
    assumptions = {**cr.ASSUMPTIONS,
                   'basket_ew': 'Rổ equal-weight price/total return, tái cân bằng đầu quý.',
                   'basket_liq': (f"Rổ liquidity-adjusted: trọng số vốn hóa, chỉ mã trung vị GTGD khớp lệnh {P['liq_filter']['lookback']} phiên ≥ "
                                  f"{P['liq_filter']['min_value'] / 1e9:g} tỷ, tần suất giao dịch ≥ {P['liq_filter']['min_freq']:.0%}, niêm yết ≥ {P['liq_filter']['min_listed']} phiên, "
                                  f"trần {P['cap_limit']:.0%}/mã, tái cân bằng quý; giới hạn lệnh khi mô phỏng capacity {', '.join(f'{x:.0%}' for x in P['participations'])} GTGD phiên."),
                   'phase_backtest': ('Trạng thái chỉ dùng từ ngày known; vào lệnh phiên đầu tiên sau known; lợi suất tương lai 1/3/6/12 tháng; '
                                      f"episode = chuỗi tháng liên tiếp cùng trạng thái; verdict 'insufficient' nếu < {P['min_obs']} quan sát hoặc < {P['min_episodes']} episode; "
                                      f"supported cần p Holm < {P['alpha']} (p = max của HAC Student t(n_nonoverlap - 1) và t-test tập không chồng lấn; Holm trong họ trạng thái x horizon + toàn mẫu của từng rổ, không qua góc nhìn/ngành), "
                                      f"CI bootstrap khối ({P['boot_reps']} lần, {P['boot_ci']:.0%}, khối = max({P['boot_block_mult']} x horizon, {P['boot_block_min']}) tháng) loại 0, dấu giống nhau ở hai nửa mẫu, ≥ {P['min_nonoverlap']} cửa sổ không chồng lấn. "
                                      "Walk-forward: 'supported' chỉ khi excess net (trừ chi phí) có CI khối loại 0; dấu dương không đạt kiểm định ghi 'sign_only' (dấu dương, chưa kiểm định)."),
                   'params': rr({k: (list(v) if isinstance(v, tuple) else v) for k, v in P.items()})}
    bt = {'params': assumptions['params'], 'horizons_m': list(P['horizons_m']), 'asof': asof, 'views': bt_views,
          'verdict_values': ['supported', 'weak', 'contrary', 'insufficient'], 'walk_forward_verdict_values': ['supported', 'sign_only', 'weak', 'insufficient'],
          'investable_values': {'true': 'còn lợi thế trên rổ liquidity-adjusted sau chi phí', 'false': 'lợi thế dồn ở mã kém thanh khoản hoặc bị chi phí xóa',
                                'null': 'không có lợi thế thống kê hoặc chưa kiểm chứng được'},
          'notes': ['Quan sát hàng tháng (một dòng trạng thái/tháng) chồng lấn ở horizon > 1 tháng: HAC Newey-West lag = horizon-1, p = max(p HAC theo Student t với n_nonoverlap - 1 bậc tự do, p của t-test trên tập quan sát không chồng lấn lấy trung vị qua điểm xuất phát) thay cho phân phối chuẩn; n_episodes và n_nonoverlap là số cửa sổ không chồng lấn hiệu dụng. Mô phỏng H0 cho thấy kiểm định trước vbt-3.1 bác bỏ quá 5% danh nghĩa.',
                    'excess = lợi suất rổ - lợi suất VN-Index (chỉ số giá) cùng cửa sổ; rổ price return, không gồm cổ tức.',
                    f"Rổ liq chỉ nhận quan sát khi lần tái cân bằng gần nhất có >= {P['min_names']} mã đạt chuẩn (trần {P['cap_limit']:.0%}/mã cần tối thiểu {P['min_names']} mã để phân bổ đủ 100%); rổ ít mã hơn bị bỏ quan sát (không giữ tiền mặt để tính lợi suất). Rổ ff chỉ nhận quan sát khi có >= 3 mã (không có trần).",
                    'cost_roundtrip = phí + thuế bán + 2 x nửa spread proxy theo GTGD (cr.COSTS) tại phiên vào lệnh; net_mean_excess = mean_excess - cost_roundtrip (một vòng mua-bán mỗi quan sát).',
                    'Giai đoạn stress (Covid) nằm trong kết quả chính; bản loại tháng có cờ nằm ở sensitivity.no_covid (chỉ rổ ew, h = 6 và 3).',
                    'Dữ liệu từ 2016 nên số đợt trạng thái thường nhỏ: ô nhiều khả năng ghi "Chưa đủ bằng chứng", không điền số giả.']}
    out = {'schema': 'sector-cycle-research/1', 'key': key, 'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'asof': asof,
           'assumptions': assumptions, 'cost_note': cr.COST_NOTE, 'notes': notes,
           'data_quality': {'tickers': dq, 'liquidity_now': liq_now, 'free_float_tickers': ff_available,
                            'free_float_pit_tickers': ff_pit, 'free_float_snapshot_only_tickers': ff_snapshot_only,
                            'fetch_errors': (mk.get('meta') or {}).get('errors') or [],
                            'unused_tickers': sorted(set(tickers) - used)},
           'daily_dates': cal, 'daily_vnindex': [r(x, 2) for x in bl],
           'tickers_daily': {t: _tick_daily(cal, tickers[t]) for t in sorted(used)},
           'tickers_daily_start': rp.TICK_DAILY_START,
           'views': out_views, 'survivorship': surv, 'phase_backtest': bt,
           'sensitivity': {'no_covid': ({'definition': ('phase_backtest chỉ chỉ số chính (rổ tỷ trọng đều, price return), h = 6 (chính) và 3 (phụ), tính lại khi che trạng thái các tháng có cờ stress '
                                                        '(op.rows[].stress hoặc excl_bt) và ngắt đợt trạng thái hai bên; KHÔNG phải kết quả chính, chỉ để xem kết quả có phụ thuộc giai đoạn stress không'),
                                        'horizons_m': [6, 3], 'primary_horizon_m': 6, 'views': sens_views} if sens_views else None),
                           'note': None if sens_views else 'Ngành không khai cờ stress (regime_flags[].stress): không có bản độ nhạy loại Covid.'}}
    out = rr(out)
    txt = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / f'{key}-research.json').write_text(txt, encoding='utf-8')
    (out_dir / f'{key}-research.js').write_text(f'window.SECTOR_CYCLE_RESEARCH=window.SECTOR_CYCLE_RESEARCH||{{}};window.SECTOR_CYCLE_RESEARCH[{json.dumps(key)}]={txt};\n', encoding='utf-8')
    print('wrote', out_dir / f'{key}-research.json', f'{len(txt.encode()) / 1024:.0f} KB')
    return out


def main(argv):
    if not argv or argv[0].startswith('-'):
        raise SystemExit(__doc__)
    key = argv[0]
    arg = lambda n, d=None: (argv[argv.index(n) + 1] if n in argv else d)  # noqa: E731
    cyc = Path(arg('--cycle', ROOT / 'data/cycle' / f'{key}.json'))
    mkp = Path(arg('--market', ROOT / 'data/raw/cycle' / key / 'market.json'))
    out_dir = Path(arg('--out-dir', ROOT / 'data/cycle'))
    if not cyc.exists() or not mkp.exists():
        print('thiếu', cyc if not cyc.exists() else mkp, file=sys.stderr)
        return 1
    cycle = json.loads(cyc.read_text(encoding='utf-8'))
    mk = json.loads(mkp.read_text(encoding='utf-8'))
    if not (mk.get('prices') and (mk.get('index') or {}).get('VNINDEX')):
        print('market rỗng: không ghi', file=sys.stderr)
        return 1
    run(cycle, mk, key, out_dir)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
