"""NAV TUẦN cho Điện › Chu kỳ ngành › mục 06 (Historical Backtest). Hợp đồng: SPEC_POWER_BACKTEST.md mục 1.

Đọc : data/power-cycle.js (sự kiện A/B, pha, VN-Index), data/power-cycle-research.js (lịch ngày, VN-Index ngày, danh sách mã từng view,
      strategies để đối chiếu) và data/raw/public/power-cycle-market.json (giá/GTGD từng mã: cần cho biến thể thanh khoản theo mã).
Ghi : data/power-backtest-nav.json + .js (window.POWER_BT_NAV).  Không tải mạng.  Chạy: python -X utf8 scripts/power_backtest_nav.py

Tái dùng logic cũ: cycle_research.run_strategy (quy tắc vào lệnh/thoát) và build_basket (rổ), COSTS/half_spread (chi phí).
Khác với engine cũ (xem notes): rổ gốc theo tỷ trọng thanh khoản, lợi suất total, tái cân bằng THÁNG; chi phí tính theo tỷ trọng rổ tại ngày giao dịch.
"""
from __future__ import annotations

import bisect
import datetime as dt
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_engine as ce  # noqa: E402
import cycle_research as cr  # noqa: E402

OUT = ROOT / 'data/power-backtest-nav.json'
OUT_JS = ROOT / 'data/power-backtest-nav.js'
START = '2016-01-29'          # phiên đầu tiên mọi rổ đã có (>= 20 phiên niêm yết)
HOLD_MONTHS = 6
ADV_LEVELS = (1, 3, 5)         # tỷ đồng/phiên, trung vị GTGD 60 phiên
ADV_WINDOW = 60
ROLL_MONTHS = (3, 6, 12, 24)
EPISODE_MIN_DEPTH = 0.10
VIEW_ORDER = ('all', 'hydro', 'coal', 'gas', 're')
ZERO_COST = {'buy': 0.0, 'sell': 0.0}


def load_js(path):
    s = Path(path).read_text(encoding='utf-8')
    return json.loads(s[s.index('=') + 1:].strip().rstrip(';'))


def rnd(x, n=2):
    return None if x is None else round(x, n)


# ----------------------------------------------------------------------
# lịch tuần
def weekly_index(dates, start_i=0, hi=None):
    """Chỉ số ngày của phiên cuối mỗi tuần ISO (từ start_i). hi: số phiên dùng (cắt dữ liệu)."""
    hi = len(dates) if hi is None else hi
    out, last_key = [], None
    for i in range(start_i, hi):
        d = dt.date.fromisoformat(dates[i])
        key = d.isocalendar()[:2]
        if key == last_key:
            out[-1] = i
        else:
            out.append(i)
            last_key = key
    return out


# ----------------------------------------------------------------------
# lệnh và NAV ngày
def signals_from_events(events):
    """A: ngày signal_known (A.date); B: ngày công bố BCTC thực tế B.date (chỉ khi có)."""
    sig_a, sig_b = [], []
    for e in events or []:
        d = 'up' if e['type'] == 'upturn' else 'down'
        eid = f"{e['signal_period']}-{e['type']}"
        a, b = (e.get('A') or {}).get('date'), (e.get('B') or {}).get('date')
        if a:
            sig_a.append({'id': eid, 'date': a, 'direction': d})
        if b and a and b <= a:
            continue            # B_before_A: không có xác nhận riêng (xem notes); không đưa vào chiến lược confirm
        if b:
            sig_b.append({'id': eid + '-B', 'date': b, 'direction': d})
    return sig_a, sig_b


def trades_for(dates, level, bench, signals, rule, hi=None):
    """Danh sách lệnh [{entry_i, exit_i, open, signal}] từ chính run_strategy của engine cũ (không phí) hoặc mua-giữ."""
    hi = len(dates) if hi is None else hi
    D, L = dates[:hi], level[:hi]
    if rule == 'buy_hold':
        i0 = next((i for i, v in enumerate(L) if v is not None), None)
        return [] if i0 is None else [{'entry_i': i0, 'exit_i': hi - 1, 'open': True, 'signal': None}]
    res = cr.run_strategy(D, L, bench[:hi], signals, rule, hold_months=HOLD_MONTHS, trade_cost=ZERO_COST)
    if res is None:
        return []
    pos = {d: i for i, d in enumerate(D)}
    return [{'entry_i': pos[t['entry']], 'exit_i': pos[t['exit']], 'open': t['open'], 'signal': t['signal'],
             'gross': t['gross']} for t in res['trades'] if 'entry' in t]


def sim_daily(level, trades, cost_buy=None, cost_sell=None, hi=None):
    """NAV ngày (gốc 1.0) + pos. Mua ở đóng cửa phiên entry_i (lợi suất tính từ entry_i+1), bán ở đóng cửa exit_i.
    cost_buy(i)/cost_sell(i) trả tỷ lệ chi phí tại phiên i (None = không phí). Tiền mặt lãi 0%."""
    hi = len(level) if hi is None else hi
    held, pos = [False] * hi, [0] * hi
    entry, exitd = {}, {}
    for tr in trades:
        for t in range(tr['entry_i'] + 1, tr['exit_i'] + 1):
            held[t] = True
        for t in range(tr['entry_i'], tr['exit_i'] + (1 if tr['open'] else 0)):
            pos[t] = 1
        entry[tr['entry_i']] = tr
        if not tr['open']:
            exitd[tr['exit_i']] = tr
    v, nav = 1.0, [None] * hi
    for t in range(hi):
        if held[t] and t > 0 and level[t] is not None and level[t - 1] is not None:
            v *= level[t] / level[t - 1]
        if t in entry and cost_buy:
            v *= 1 - cost_buy(t)
        if t in exitd and cost_sell:
            v *= 1 - cost_sell(t)
        nav[t] = v
    return nav, pos


def to_weekly(daily, widx, base_i, scale=100.0):
    """Chuẩn hóa 100 tại phiên base_i rồi lấy phiên cuối tuần; None nếu chưa có dữ liệu."""
    b = daily[base_i]
    return [None if daily[i] is None or b in (None, 0) else daily[i] / b * scale for i in widx]


# ----------------------------------------------------------------------
# chỉ số trên chuỗi tuần
def rolling_excess(nav, bench, dates, months):
    """(1+R)/(1+Rb) − 1 trên cửa sổ thực `months` tháng (lợi suất nhân, không cộng đơn giản); null đến khi đủ cửa sổ."""
    out = []
    for t, d in enumerate(dates):
        k = bisect.bisect_right(dates, ce.add_months_date(d, -months)) - 1
        if k < 0 or nav[t] is None or nav[k] is None or bench[t] is None or bench[k] is None:
            out.append(None)
            continue
        R, Rb = nav[t] / nav[k] - 1, bench[t] / bench[k] - 1
        out.append(rnd((1 + R) / (1 + Rb) - 1, 4))
    return out


def drawdown(nav):
    dd, peak = [], None
    for v in nav:
        if v is None:
            dd.append(None)
            continue
        peak = v if peak is None or v > peak else peak
        dd.append(rnd(v / peak - 1, 4))
    return dd


def episodes(nav, dates, series, min_depth=EPISODE_MIN_DEPTH):
    out, peak, peak_i, trough, trough_i, in_dd = [], None, None, None, None, False

    def close(rec_i):
        depth = trough / peak - 1
        if depth <= -min_depth:
            out.append({'series': series, 'peak': dates[peak_i], 'trough': dates[trough_i],
                        'recovered': None if rec_i is None else dates[rec_i], 'depth': rnd(depth, 4),
                        'weeks_peak_to_trough': trough_i - peak_i,
                        'weeks_to_recover': None if rec_i is None else rec_i - trough_i})
    for i, v in enumerate(nav):
        if v is None:
            continue
        if peak is None or v >= peak:
            if in_dd:
                close(i)
                in_dd = False
            peak, peak_i = v, i
        elif not in_dd:
            in_dd, trough, trough_i = True, v, i
        elif v < trough:
            trough, trough_i = v, i
    if in_dd:
        close(None)
    return out


def phase_segments(op_rows, first, last):
    """Pha hiệu lực từ ngày dữ liệu tháng được biết (known) tới known kế tiếp: point-in-time."""
    rows = sorted((r for r in op_rows or [] if r.get('known') and r.get('phase')), key=lambda r: r['known'])
    segs = []
    for k, r in enumerate(rows):
        end = rows[k + 1]['known'] if k + 1 < len(rows) else last
        if segs and segs[-1]['phase'] == r['phase'] and segs[-1]['end'] == r['known']:
            segs[-1]['end'] = end
        else:
            segs.append({'start': r['known'], 'end': end, 'phase': r['phase']})
    segs = [s for s in segs if s['end'] >= first]
    for s in segs:
        s['start'] = max(s['start'], first)
        s['end'] = min(s['end'], last)
    return [s for s in segs if s['start'] < s['end']]


# ----------------------------------------------------------------------
# rổ + chi phí theo tỷ trọng
def basket_weights(bk, TK, i):
    hs = bk['holdings']
    k = bisect.bisect_right([h['i'] for h in hs], i) - 1
    if k < 0:
        return {}
    h = hs[k]
    vals = {t: u * TK[t].lv_t[i] for t, u in h['units'].items() if TK[t].lv_t[i] is not None}
    tot = h['cash'] + sum(vals.values())
    return {t: v / tot for t, v in vals.items()} if tot > 0 else {}


def make_costs(bk, TK):
    """Chi phí mua/bán = Σ w_i × (phí + [thuế bán] + nửa spread theo nhóm GTGD 60 phiên tại phiên QUYẾT ĐỊNH i−1).
    Tác động giá theo quy mô lệnh không tính (chưa có AUM)."""
    c = cr.COSTS

    def part(i, sell):
        w = basket_weights(bk, TK, i)
        j = max(i - 1, 0)
        return sum(x * (c['fee'] + (c['sell_tax'] if sell else 0.0) + cr.half_spread(TK[t], j)) for t, x in w.items())
    return (lambda i: part(i, False)), (lambda i: part(i, True))


def month_members(cal, TK, tickers, min_value=None):
    """Thành viên mỗi tháng. Lọc thanh khoản: trung vị GTGD ADV_WINDOW phiên NGAY TRƯỚC ngày chọn mã (phiên i−1 trở về)."""
    def mem(d):
        if min_value is None:
            return tickers
        i = bisect.bisect_left(cal, d)
        out = []
        for t in tickers:
            tk = TK.get(t)
            if tk is None or tk.first_i is None or i - 1 < tk.first_i or (tk.delist_i is not None and i > tk.delist_i):
                continue
            lo = max(tk.first_i, i - ADV_WINDOW)
            vals = tk.value[lo:i]
            if len(vals) < ADV_WINDOW or any(v is None for v in vals):
                continue
            if cr._median(vals) >= min_value:
                out.append(t)
        return out
    return mem


def universe_series(bk, cal, widx):
    reb = bk['rebalances']
    ds = [r['date'] for r in reb]
    out = []
    for i in widx:
        k = bisect.bisect_right(ds, cal[i]) - 1
        out.append(0 if k < 0 else reb[k]['n_eligible'])
    return out


# ----------------------------------------------------------------------
def build_strategy(dates, bk_nav, bench, signals, rule, widx, base_i, costs=None, hi=None):
    """Trả (nav_net_w, nav_gross_w, pos_w, trades). costs=(cost_buy, cost_sell) hoặc None."""
    tr = trades_for(dates, bk_nav, bench, signals, rule, hi)
    if not tr:
        return None
    g, pos = sim_daily(bk_nav, tr, hi=hi)
    n = sim_daily(bk_nav, tr, *(costs or (None, None)), hi=hi)[0]
    return to_weekly(n, widx, base_i), to_weekly(g, widx, base_i), [pos[i] for i in widx], tr


def build(asof=None, views=None, cyc=None, res=None, mk=None):
    cyc = cyc or load_js(ROOT / 'data/power-cycle.js')
    res = res or load_js(ROOT / 'data/power-cycle-research.js')
    mk = mk or json.loads((ROOT / 'data/raw/public/power-cycle-market.json').read_text(encoding='utf-8'))
    import run_power_cycle_research as rpc  # noqa: E402

    surv_all = None
    cal_full = res['daily_dates']
    hi = cr._cut(cal_full, asof)
    cal, bl = cal_full[:hi], res['daily_vnindex'][:hi]
    start_i = bisect.bisect_left(cal, START)
    widx = weekly_index(cal, start_i, hi)
    dates = [cal[i] for i in widx]
    base_i = widx[0]
    last = cal[-1]

    tickers_all = {t: rpc.make_ticker(cal, t, rows, mk['liquidity'].get(t), mk['events'].get(t), mk['implied_shares'].get(t))[0]
                   for t, rows in mk['prices'].items()}
    bench_w = to_weekly(bl, widx, base_i)
    out_views = {}
    for vk in views or VIEW_ORDER:
        cv, rv = cyc['views'][vk], res['views'][vk]
        tick = [t for t in rv['tickers'] if t in tickers_all]
        TK = {t: tickers_all[t] for t in tick}
        sig_a, sig_b = signals_from_events(cv['events'])
        sig_a = [s for s in sig_a if s['date'] <= last]
        sig_b = [s for s in sig_b if s['date'] <= last]
        una = {}

        def basket(min_value=None):
            return cr.build_basket(cal, TK, month_members(cal, TK, tick, min_value), 'liqw', 'total', rebalance='M',
                                   liq_filter=None)
        b0 = basket()
        nav0 = b0['nav']
        first_i = next((i for i, v in enumerate(nav0) if v is not None), None)
        if first_i is None:
            out_views[vk] = {'label': cv['label'], 'unavailable': {'all': 'Rổ không có dữ liệu giá'}}
            continue
        vbase = max(base_i, first_i)           # view bắt đầu muộn hơn trục chung → null trước đó
        costs0 = make_costs(b0, TK)

        strat, trades = {}, {}
        for key, sigs, rule, lab in (('early', sig_a, 'signal', 'Mua sớm (tín hiệu sản lượng A)'),
                                     ('confirm', sig_b, 'signal', 'Chờ xác nhận (công bố BCTC B)')):
            r_ = build_strategy(cal, nav0, bl, sigs, rule, widx, vbase, costs0, hi) if sigs else None
            if r_ is None:
                strat[key] = None
                una[key] = ('Không có tín hiệu A' if key == 'early' else 'Không có ngày công bố BCTC (B) để xác nhận') + \
                    (' trong view này' if not sigs else ' dẫn tới lệnh')
                continue
            net, gross, pos, trades[key] = r_
            strat[key] = {'label': lab, 'basis': 'total', 'nav': [rnd(x) for x in net], 'nav_gross': [rnd(x) for x in gross], 'pos': pos}
        bh = build_strategy(cal, nav0, bl, [], 'buy_hold', widx, vbase, costs0, hi)
        net, gross, pos, trades['buyhold'] = bh
        strat['buyhold'] = {'label': 'Mua & giữ rổ', 'basis': 'total', 'nav': [rnd(x) for x in net], 'nav_gross': [rnd(x) for x in gross],
                            'pos': pos}
        strat['sector_bh'] = None   # điền sau từ view all

        # thanh khoản (chiến lược early)
        liq = None
        if strat['early'] is not None:
            variants, un_n = {}, {}
            variants['none'] = {'nav': strat['early']['nav_gross']}
            variants['none_net'] = {'nav': strat['early']['nav']}
            un_n['none'] = universe_series(b0, cal, widx)
            for k in ADV_LEVELS:
                bk = basket(k * 1e9)
                r_ = build_strategy(cal, bk['nav'], bl, sig_a, 'signal', widx, vbase, make_costs(bk, TK), hi)
                if r_ is None:
                    una[f'adv{k}'] = f'Không có mã đạt ≥ {k} tỷ/phiên khi có lệnh'
                    continue
                variants[f'adv{k}'] = {'nav': [rnd(x) for x in r_[1]]}
                if k in (1, 3, 5):
                    variants[f'adv{k}_net'] = {'nav': [rnd(x) for x in r_[0]]}
                un_n[f'adv{k}'] = universe_series(bk, cal, widx)
            liq = {'variants': variants, 'universe_n': un_n,
                   'note': (f'Chiến lược mua sớm (A) trên rổ tỷ trọng thanh khoản; thành viên mỗi tháng = mã có trung vị GTGD {ADV_WINDOW} phiên '
                            'NGAY TRƯỚC ngày chọn ≥ ngưỡng (1/3/5 tỷ đồng/phiên); universe_n = số mã đủ chuẩn theo tuần. '
                            'Biến thể _net trừ phí+thuế+slippage theo nhóm GTGD của từng mã; không áp thanh khoản hiện tại ngược về quá khứ.')}
        else:
            una['liquidity'] = una.get('early', 'Không có chiến lược early')

        # rolling
        rolling = {}
        for m in ROLL_MONTHS:
            rolling[str(m)] = {k: (rolling_excess(strat[k]['nav'], bench_w, dates, m) if strat[k] else None)
                               for k in ('early', 'confirm', 'buyhold')}
        dd = {k: (drawdown(strat[k]['nav']) if strat[k] else None) for k in ('early', 'confirm', 'buyhold')}
        dd['vnindex'] = drawdown(bench_w)
        eps = []
        for k in ('early', 'confirm', 'buyhold'):
            if strat[k]:
                eps += episodes(strat[k]['nav'], dates, k)
        eps += episodes(bench_w, dates, 'vnindex')
        dd['episodes'] = eps

        # đánh dấu
        markers = []
        for e in cv['events']:
            eid = f"{e['signal_period']}-{e['type']}"
            up = e['type'] == 'upturn'
            a = (e.get('A') or {}).get('date')
            if a and dates[0] <= a <= last:
                j = cr._after(cal, a)
                markers.append({'date': a, 'kind': 'A_up' if up else 'A_down', 'event_id': eid, 'entry': cal[j] if j is not None else None})
            b = (e.get('B') or {}).get('date')
            if b and dates[0] <= b <= last:
                j = cr._after(cal, b)
                mk_ = {'date': b, 'kind': 'B_up' if up else 'B_down', 'event_id': eid, 'entry': cal[j] if j is not None else None}
                if a and b <= a:
                    mk_['B_before_A'] = True
                markers.append(mk_)
        for key in ('early', 'confirm'):
            for t in trades.get(key, []):
                markers.append({'date': cal[t['entry_i']], 'kind': 'buy', 'event_id': t['signal'], 'entry': cal[t['entry_i']], 'strategy': key})
                if not t['open']:
                    markers.append({'date': cal[t['exit_i']], 'kind': 'sell', 'event_id': t['signal'], 'entry': cal[t['entry_i']], 'strategy': key})
        markers.sort(key=lambda m: (m['date'], m['kind']))

        phases = phase_segments((cv.get('op') or {}).get('rows'), dates[0], last)
        if not phases:
            una['phases'] = 'Chưa có pha vận hành đủ dữ liệu'
        if vbase > base_i:
            una['pre_start'] = f'Rổ view bắt đầu {cal[vbase]} (đủ ≥ 20 phiên niêm yết); NAV null trước đó, chuẩn hóa 100 tại {cal[vbase]}'
        if vk == 'all' and mk.get('delisted'):
            dl = {t: rpc.make_ticker(cal, t, x['prices'], x.get('liquidity'), x.get('events'), x.get('implied_shares'),
                                     delisted=x.get('last_price_date'))[0] for t, x in mk['delisted'].items() if x.get('prices')}
            U = {**TK, **dl}
            bu = cr.build_basket(cal, U, lambda d: list(U), 'liqw', 'total', rebalance='M')
            surv = {'delisted_with_prices': sorted(dl), 'buyhold_final_without': rnd(strat['buyhold']['nav'][-1]),
                    'buyhold_final_with_delisted': rnd(to_weekly(bu['nav'], widx, vbase)[-1])}
            if strat['early']:
                ru = build_strategy(cal, bu['nav'], bl, sig_a, 'signal', widx, vbase, make_costs(bu, U), hi)
                surv['early_final_without'] = rnd(strat['early']['nav'][-1])
                surv['early_final_with_delisted'] = rnd(ru[0][-1]) if ru else None
            surv_all = surv
        elif vk != 'all':
            una['survivorship'] = 'Chỉ chạy biến thể có mã đã hủy niêm yết cho view all (mã hủy không gắn nhóm con)'
        una['max_adv_pct'] = 'Giới hạn lệnh theo %ADV cần quy mô vốn (AUM) giả định; chưa mô hình hóa. Xem capacity trong power-cycle-research.'
        out_views[vk] = {'label': cv['label'], 'tickers': tick, 'phases': phases, 'markers': markers, 'strategies': strat,
                         'rolling': rolling, 'drawdown': dd, 'liquidity': liq, 'unavailable': una,
                         '_trades': {k: [{kk: t[kk] for kk in ('signal', 'open')} | {'entry': cal[t['entry_i']], 'exit': cal[t['exit_i']],
                                                                                       'gross': t.get('gross')} for t in v] for k, v in trades.items()}}
    # sector_bh = Buy & Hold rổ ngành (view all)
    if 'all' in out_views:
        sbh = out_views['all']['strategies']['buyhold']
        for v in out_views.values():
            if 'strategies' in v:
                v['strategies']['sector_bh'] = {'label': 'Buy & Hold rổ ngành (toàn ngành)', **{k: sbh[k] for k in ('basis', 'nav', 'nav_gross', 'pos')}}
    if surv_all:
        notes_surv = ('Thiên lệch sống sót (view all, NAV cuối chuẩn hóa 100): mua-giữ %s → %s khi thêm mã đã hủy niêm yết có giá (về giá cuối, không haircut thêm); '
                      'mua sớm %s → %s. Mã không có giá (NLC, RHC) không thể đưa vào; DTV có chuỗi giá đáng ngờ (+5187%%).'
                      % (surv_all['buyhold_final_without'], surv_all['buyhold_final_with_delisted'],
                         surv_all.get('early_final_without'), surv_all.get('early_final_with_delisted')))
    else:
        notes_surv = 'Biến thể có mã đã hủy niêm yết: không có dữ liệu giá trong data/raw nên không chạy.'

    notes = [
        notes_surv,
        'benchmark_mismatch: NAV chiến lược/rổ là total return, VN-Index chỉ là price; relative nghiêng có lợi cho rổ.',
        'b_date_basis: createdDate VNDirect/ngày WiData nạp BCTC, xấp xỉ (cận trên ngày thị trường biết). Khi B ≤ A (B_before_A: all downturn A=2026-11-06/B=2026-10-31; coal downturn A=2022-08-10/B=2022-07-18) bỏ B khỏi chiến lược confirm, gắn cờ B_before_A trên marker.',
        'Lệnh đang mở (open) không có exit nên không đưa vào thống kê thắng/thua; file này không xuất thống kê thắng/thua.',
        'Dữ liệu chưa có: chi phí tái cân bằng hằng tháng trong rổ (chỉ tính phí tại lệnh vào/ra).',
        'NAV tuần = phiên cuối tuần ISO của chuỗi ngày; vào lệnh ở đóng cửa phiên KHẢ THI KẾ TIẾP sau ngày tín hiệu được biết (A: signal_known; B: ngày công bố BCTC thực tế events[].B.date); tiền mặt lãi 0%, không đòn bẩy, không bán khống.',
        f'Quy tắc lệnh dùng lại engine cũ cycle_research.run_strategy: giữ tối đa {HOLD_MONTHS} tháng hoặc đến phiên sau tín hiệu ngược chiều kế tiếp (đã biết tại thời điểm đó).',
        'Rổ gốc: tỷ trọng theo trung vị GTGD 60 phiên, lợi suất total (gồm cổ tức), tái cân bằng đầu tháng, danh sách mã hiện tại (thiên lệch sống sót). Khác engine cũ (EW price, tái cân bằng quý).',
        'Chi phí (nav, nav_gross không phí): phí 0,15%/chiều + thuế bán 0,1% + nửa spread theo nhóm GTGD của từng mã, trọng số theo tỷ trọng rổ tại ngày giao dịch. Không tính: tác động giá theo quy mô lệnh (chưa có AUM), chi phí tái cân bằng nội bộ rổ hằng tháng.',
        'VN-Index là chỉ số giá (price), không gồm cổ tức; NAV rổ là total return → so sánh nghiêng có lợi cho rổ khoảng bằng tỷ suất cổ tức. rel_def: (1+R_chiến lược)/(1+R_VNIndex) − 1 trên cửa sổ thực.',
        'Lỗi/rủi ro nhìn thấy trong logic cũ: (1) rổ liqw/lọc thanh khoản tại phiên i dùng GTGD tới hết phiên i rồi khớp ở đóng cửa i (lạc quan nhẹ); ở file này thành viên lọc thanh khoản dùng 60 phiên TRƯỚC ngày chọn. (2) Với tín hiệu B xảy ra trước A (coal 2022-08, all 2026-11) chiến lược chờ trùng mua sớm. (3) Chiến lược mua sớm engine cũ chạy trên rổ EW price (không gồm cổ tức) còn so VN-Index price: nhất quán, nhưng không phải cơ sở total.',
        'Không phát hiện look-ahead trong quyết định vào/ra lệnh: vào ở phiên sau ngày tín hiệu, tín hiệu ngược chiều chỉ làm thoát sau ngày của nó; ngày công bố B là cận trên ngày thị trường biết (WiData nạp lần đầu).',
    ]
    return {'schema': 'power-bt-nav/1', 'asof': last, 'freq': 'weekly', 'dates': dates,
            'bench': {'vnindex': {'label': 'VN-Index (price return, không gồm cổ tức)', 'basis': 'price', 'nav': [rnd(x) for x in bench_w]}},
            'params': {'cost': {'fee_per_side': cr.COSTS['fee'], 'sell_tax': cr.COSTS['sell_tax'],
                                'spread_tiers_vnd_median60': cr.COSTS['spread_tiers'], 'spread_unknown': cr.COSTS['spread_unknown'],
                                'note': cr.COST_NOTE, 'impact': 'không tính (chưa có AUM)'},
                       'adv_levels_bn': list(ADV_LEVELS), 'adv_window': ADV_WINDOW, 'max_adv_pct': None, 'rebalance': 'monthly',
                       'weights': 'liq-weighted (trung vị GTGD 60 phiên, như rổ liqw hiện có), total return', 'hold_months': HOLD_MONTHS,
                       'rel_def': '(1+R_chiến lược)/(1+R_VNIndex price) − 1 trên cửa sổ thực; cơ sở lệch: chiến lược total, VN-Index price',
                       'episode_min_depth': EPISODE_MIN_DEPTH},
            'views': out_views, 'notes': notes}


def write(doc):
    for v in doc['views'].values():
        v.pop('_trades', None)
    txt = json.dumps(doc, ensure_ascii=False, separators=(',', ':'))
    OUT.write_text(txt, encoding='utf-8')
    OUT_JS.write_text('window.POWER_BT_NAV=' + txt + ';\n', encoding='utf-8')
    print('wrote', OUT, f'{len(txt.encode()) / 1024:.0f} KB')


if __name__ == '__main__':
    write(build())
