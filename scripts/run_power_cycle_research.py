"""Chạy engine nghiên cứu (cycle_research.py) trên dữ liệu thật của Điện › Chu kỳ ngành.

Đọc: data/raw/public/power-cycle-market.json (giá, thanh khoản, sự kiện, số cp ngầm định, mã hủy niêm yết)
     data/power-cycle.json (danh sách mã từng góc nhìn, sự kiện A/B, rổ EW adClose hiện tại, chuỗi vận hành)
Ghi: data/power-cycle-research.json + .js (window.POWER_CYCLE_RESEARCH). Chuỗi cho chart theo THÁNG (giá trị cuối tháng).

Không tải mạng. Chạy: python -X utf8 scripts/run_power_cycle_research.py
"""
from __future__ import annotations

import datetime as dt
import bisect
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_engine as ce  # noqa: E402
import cycle_research as cr  # noqa: E402

PRICE_START = '2016-01-01'
CAP_START = '2018-01-02'        # số cp ngầm định chỉ có từ 12/2017: rổ vốn hóa/thanh khoản bắt đầu 2018
DECOMP = ('2026-09-08', '2026-12-08')
CAP_WIN = ('2026-06-08', '2026-09-08')   # capacity: còn ~3 tháng sau ngày thoát để mô phỏng lệnh bán
SENS_VIEWS = ('hydro', 'all')
OUT = ROOT / 'data/power-cycle-research.json'
OUT_JS = ROOT / 'data/power-cycle-research.js'


def r(x, n=4):
    if x is None:
        return None
    if isinstance(x, float):
        return round(x, n)
    return x


def rr(obj, n=4):
    """Làm tròn đệ quy để file gọn."""
    if isinstance(obj, float):
        return round(obj, n)
    if isinstance(obj, dict):
        return {k: rr(v, n) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [rr(v, n) for v in obj]
    return obj


def make_ticker(cal, t, prices, liq, events, shares, delisted=None):
    """Bar = [ngày, close, KL khớp lệnh, GTGD khớp lệnh]; thỏa thuận không tính vào thanh khoản đầu tư được."""
    lq = {row[0]: row for row in liq or []}
    bars = []
    for d, c, _ad in prices:
        x = lq.get(d)
        bars.append([d, c, x[1], x[2]] if x else [d, c])
    acts, inferred, unexpl = cr.infer_actions_from_adclose(prices, cr.normalize_vnd_events(events))
    sh = [[d, s] for d, s, *_ in (shares or [])]
    tk = cr.Ticker(cal, bars, acts, shares=sh, delisted=delisted, shares_source='implied: marketcap/close (VNDirect)', name=t)
    cc = cr.crosscheck_adclose(tk, [[d, ad] for d, _c, ad in prices if d >= cal[0]])
    q = {'n_known_events': len(acts) - len(inferred), 'n_inferred': len(inferred),
         'n_inferred_cash': sum(1 for a in inferred if a['kind'] == 'cash'),
         'n_inferred_bonus': sum(1 for a in inferred if a['kind'] == 'bonus'),
         'unexplained': [rr(u, 4) for u in unexpl],
         'crosscheck': {k: r(cc.get(k), 5) for k in ('n', 'max_abs_diff', 'mean_abs_diff', 'n_over_tol', 'cum_total', 'cum_adclose', 'cum_diff_pp')},
         'crosscheck_top': rr(cc.get('over_tol', [])[:5], 5)}
    return tk, q


def table(rows, drop=()):
    """list dict -> {'cols', 'rows'} cho gọn."""
    if not rows:
        return None
    cols = [k for k in rows[0] if k not in drop]
    return {'cols': cols, 'rows': [[x.get(k) for k in cols] for x in rows]}


def month_series(cal, vals):
    out = {}
    for d, v in zip(cal, vals):
        if v is not None:
            out[d[:7]] = v
    return out


TICK_DAILY_START = '2022-12-01'


def tickers_daily(cal, tickers, pc):
    i0 = bisect.bisect_left(cal, TICK_DAILY_START)
    out = {}
    for t in pc['views']['all']['tickers']:
        tk = tickers.get(t)
        if tk is None:
            continue
        row = {}
        for k, lv in (('p', tk.lv_p), ('t', tk.lv_t)):
            seg = lv[i0:]
            b = next((x for x in seg if x), None)
            row[k] = [None if x is None or not b else round(x / b * 100, 2) for x in seg]
        out[t] = row
    return out


def weights_at(bk, tickers, d):
    cal, nav = bk['dates'], bk['nav']
    i = cr._on_or_before(cal, d)
    if i is None or nav[i] is None:
        return {}
    h = [x for x in bk['holdings'] if x['i'] <= i]
    if not h:
        return {}
    lv = lambda t: tickers[t].level(bk['basis'])[i]  # noqa: E731
    return {t: u * lv(t) / nav[i] for t, u in h[-1]['units'].items() if lv(t) is not None}


def window_ret(cal, vals, a, b):
    """Lợi suất từ phiên <= a (chuỗi bắt đầu sau a thì lấy phiên đầu có số) tới phiên có số cuối cùng <= b
    (lùi tối đa 5 phiên: rổ cũ có thể chưa có phiên mới nhất)."""
    i0, i1 = cr._on_or_before(cal, a), cr._on_or_before(cal, b)
    if i1 is None:
        return None
    i0 = 0 if i0 is None else i0
    while i0 < i1 and vals[i0] is None:
        i0 += 1
    k = i1
    while k > max(i0, i1 - 5) and vals[k] is None:
        k -= 1
    if vals[i0] is None or vals[k] is None or k <= i0:
        return None
    return vals[k] / vals[i0] - 1


def liq_flags(bk, a, b):
    """Số mã đạt chuẩn và tỷ lệ tiền mặt của rổ thanh khoản trong cửa sổ (kể cả lần tái cân bằng ngay trước a)."""
    rbs = bk['rebalances']
    prev = [x for x in rbs if x['date'] <= a]
    sel = (prev[-1:] if prev else []) + [x for x in rbs if a < x['date'] <= b]
    if not sel:
        return {'liq_n_eligible_min': None, 'liq_cash_max': None, 'liq_not_representative': True}
    return {'liq_n_eligible_min': min(x['n_eligible'] for x in sel), 'liq_cash_max': max(x['cash'] for x in sel),
            'liq_not_representative': any(x['not_representative'] for x in sel)}


def phase_totals(view):
    """Tổng sản lượng tháng thực: GSO = số tháng; EVN báo cáo = v_report × số ngày (v_report = tổng tháng / ngày);
    EVN bản tin ngày chỉ nhận tháng đủ mọi ngày (bình quân × số ngày = tổng các ngày)."""
    tot, known = {}, {}
    for row in view['op']['rows']:
        p = row['p']
        if view['op']['id'] == 'gso_output':
            v = row.get('v')
        elif row.get('v_report') is not None:
            v = row['v_report'] * row['cal']
        elif row.get('src') == 'daily' and row.get('days') == row.get('cal') and row.get('v') is not None:
            v = row['v'] * row['cal']
        else:
            v = None
        tot[p] = v
        known[p] = row.get('known')
    return tot, known


def valuation_monthly(cal, TK, fin, mk, agg):
    """P/E TTM và P/B nhóm theo tháng, point-in-time: vốn hóa = giá thô × số cp ngầm định tại phiên cuối tháng;
    LNST cổ đông mẹ TTM = 4 quý liên tiếp gần nhất đã biết (createdDate <= ngày; bỏ quý bulk_load);
    VCSH cổ đông mẹ = equity - nci của quý gần nhất đã biết. Nhóm = tổng vốn hóa / tổng mẫu số (bỏ công ty con khi mẹ cùng mẫu)."""
    P, D = fin['periods'], fin['data']
    def known(t, q):
        rd = mk['report_dates'].get(t, {}).get(q)
        return None if not rd or rd.get('bulk_load') else rd.get('createdDate')
    last_i = {}
    for i, d in enumerate(cal):
        last_i[d[:7]] = i
    out = {'months': [], 'pe': [], 'pb': [], 'n': [], 'n_total': len(agg)}
    for m in sorted(last_i):
        if m < '2019-12':
            continue
        i = last_i[m]; d = cal[i]
        cap = e_sum = cap_e = n_sum = cap_n = 0.0; n_ok = 0
        for t in agg:
            tk = TK.get(t); x = D.get(t)
            if tk is None or x is None or tk.close[i] is None:
                continue
            sh = tk.shares_at(d)
            if not sh:
                continue
            kq = [k for k, q in enumerate(P) if (known(t, q) or '9999') <= d]
            if not kq:
                continue
            k = kq[-1]
            c = tk.close[i] * tk.price_unit * sh / 1e9  # tỷ đồng
            ttm = None
            if k >= 3 and all(j in kq for j in range(k - 3, k + 1)):
                v = [(x.get('npat_parent') or [None] * len(P))[j] for j in range(k - 3, k + 1)]
                ttm = None if any(y is None for y in v) else sum(v)
            eq = (x.get('equity') or [None] * len(P))[k]
            nci = (x.get('nci') or [None] * len(P))[k] or 0.0
            if ttm is not None:
                n_sum += ttm; cap_n += c; n_ok += 1
            if eq is not None:
                e_sum += eq - nci; cap_e += c
        need = max(2, -(-len(agg) * 7 // 10))
        out['months'].append(m)
        out['pe'].append(r(cap_n / n_sum, 2) if n_ok >= need and n_sum > 0 else None)
        out['pb'].append(r(cap_e / e_sum, 2) if n_ok >= need and e_sum > 0 else None)
        out['n'].append(n_ok)
    return out


def main():
    mk = json.loads((ROOT / 'data/raw/public/power-cycle-market.json').read_text(encoding='utf-8'))
    pc = json.loads((ROOT / 'data/power-cycle.json').read_text(encoding='utf-8'))
    fin = json.loads((ROOT / 'data/power-financials.json').read_text(encoding='utf-8'))
    vn = dict(mk['index']['VNINDEX'])
    cal = [d for d in sorted(vn) if d >= PRICE_START]
    bl = [vn[d] for d in cal]
    asof = cal[-1]

    tickers, dq = {}, {}
    for t, rows in mk['prices'].items():
        tickers[t], dq[t] = make_ticker(cal, t, rows, mk['liquidity'].get(t), mk['events'].get(t), mk['implied_shares'].get(t))
    dl = {}
    for t, x in (mk.get('delisted') or {}).items():
        dl[t], _ = make_ticker(cal, t, x['prices'], x.get('liquidity'), x.get('events'), x.get('implied_shares'),
                               delisted=x.get('last_price_date'))
    liq_now = {t: rr(cr.liquidity(tk, len(cal) - 1), 4) for t, tk in tickers.items()}

    out_views = {}
    for vk in pc['view_order']:
        v = pc['views'][vk]
        tick = [t for t in v['tickers'] if t in tickers]
        mem = (lambda tt: (lambda d: tt))(tick)
        TK = {t: tickers[t] for t in tick}
        print('view', vk, tick, flush=True)
        B = {
            'ew_price': cr.build_basket(cal, TK, mem, 'ew', 'price'),
            'ew_total': cr.build_basket(cal, TK, mem, 'ew', 'total'),
            'cap_price': cr.basket_preset(cal, TK, mem, 'cap_weighted', basis='price', start=CAP_START),
            'cap_total': cr.basket_preset(cal, TK, mem, 'cap_weighted', basis='total', start=CAP_START),
            'liq_price': cr.basket_preset(cal, TK, mem, 'liquidity_adjusted', basis='price', start=CAP_START),
            'liq_total': cr.basket_preset(cal, TK, mem, 'liquidity_adjusted', basis='total', start=CAP_START),
            'liqw_price': cr.build_basket(cal, TK, mem, 'liqw', 'price'),
            'liqw_total': cr.build_basket(cal, TK, mem, 'liqw', 'total'),
        }
        old = dict((d, x) for d, x in v['basket'])
        old_l = [old.get(d) for d in cal]
        series = {k: month_series(cal, b['nav']) for k, b in B.items()}
        series['old_ew_adclose'] = month_series(cal, old_l)
        series['vnindex'] = month_series(cal, bl)
        months = sorted(series['vnindex'])
        chart = {'months': months, **{k: [r(s.get(m), 2) for m in months] for k, s in series.items()}}

        rb_sum = {}
        for k, b in B.items():
            if not k.endswith('_price'):
                continue
            rbs = [x for x in b['rebalances'] if x['date'] >= CAP_START]
            last = b['rebalances'][-1] if b['rebalances'] else None
            rb_sum[k] = {'formula': b['formula'], 'n_rebalances': len(rbs),
                         'fallback_share': r(sum(1 for x in rbs if x['fallback']) / len(rbs)) if rbs else None,
                         'not_representative_share': r(sum(1 for x in rbs if x['not_representative']) / len(rbs)) if rbs else None,
                         'cap_basis_last': last['cap_basis'] if last else None,
                         'last': rr({'date': last['date'], 'weights': last['weights'], 'n_eligible': last['n_eligible'],
                                     'cash': last['cash'], 'excluded': last['excluded'],
                                     'not_representative': last['not_representative']}) if last else None,
                         'n_eligible_by_rebalance': [[x['date'], x['n_eligible']] for x in rbs]}

        wins = {'3M_to_2026-12-08': DECOMP, '1Y': (ce.add_months_date(asof, -12), asof),
                '3Y': (ce.add_months_date(asof, -36), asof), 'since_2018': (CAP_START, asof)}
        compare = []
        for wn, (a, b) in wins.items():
            bm = window_ret(cal, bl, a, b)
            row = {'window': wn, 'start': a, 'end': b, 'vnindex': r(bm)}
            for k, bk in B.items():
                x = window_ret(cal, bk['nav'], a, b)
                row[k] = r(x)
                if k.endswith('_price'):
                    row[k + '_excess_pp'] = None if x is None or bm is None else r((x - bm) * 100, 2)
            row['old_ew_adclose'] = r(window_ret(cal, old_l, a, b))
            row.update(rr(liq_flags(B['liq_price'], a, b)))
            if row['liq_not_representative']:
                row['liq_note'] = 'Rổ thanh khoản < 3 mã đạt chuẩn (phần còn lại tiền mặt 0%): không đại diện, không dùng để kết luận.'
            compare.append(row)

        # sự kiện A/B
        evs = v['events']
        ev_in = [{'id': f"{e['signal_period']}-{e['type']}", 'A': e['A']['date'],
                  'direction': 'up' if e['type'] == 'upturn' else 'down'} for e in evs if e.get('A', {}).get('date')]
        sig_a = [{'id': x['id'], 'date': x['A'], 'direction': x['direction']} for x in ev_in]
        sig_b = [{'id': f"{e['signal_period']}-{e['type']}-B", 'date': e['B']['date'],
                  'direction': 'up' if e['type'] == 'upturn' else 'down'} for e in evs if (e.get('B') or {}).get('date')]
        es = cr.event_study(cal, B['ew_price']['nav'], bl, ev_in, total_level=B['ew_total']['nav'])
        es_liq = cr.event_study(cal, B['liq_price']['nav'], bl, ev_in)
        es_rows = [{'id': x['id'], 'A': x['A'], 'direction': x['direction'], 'entry': x.get('entry'), 'beta': r(x.get('beta')),
                    'w': {k: (None if w is None else {kk: (r(w[kk]) if kk != 'raw_relative_pp' else r(w[kk], 2))
                                                     for kk in ('absolute', 'benchmark', 'raw_relative_pp', 'abnormal', 'net', 'total_return')}
                              | ({'overlaps': w['overlaps']} if w and w.get('overlaps') else {}))
                          for k, w in x['windows'].items()}} for x in es['rows']]
        beta_effect = {k: {'raw_relative_pp': rr(s['raw_relative_pp']), 'abnormal': rr(s['abnormal']),
                           'n_overlapping': s['n_overlapping']} for k, s in es['summary'].items()}

        agg_val = cr.aggregate_value(TK, mem, cal)
        strat = cr.strategy_suite(cal, bl, B['ew_price']['nav'], sig_a, sig_b, level_liq=B['liq_price']['nav'],
                                  basket_value=agg_val) if ev_in else {}
        strat_out = {k: {'metrics': rr(s['metrics']) if s else None,
                         'trades': rr([{kk: t.get(kk) for kk in ('signal', 'entry', 'exit', 'open', 'gross', 'bench', 'relative_pp', 'abnormal', 'net', 'skipped')
                                        if t.get(kk) is not None} for t in s['trades']]) if s else None,
                         'nav_monthly': rr([[m, x] for m, x in month_series([d for d, _ in s['nav']], [x for _, x in s['nav']]).items()]) if s else None}
                     for k, s in strat.items()}

        old_new = []
        for e, row in zip([e for e in evs if e.get('A', {}).get('date')], es['rows']):
            o6 = (e['A'] or {}).get('post6') or {}
            w6 = row['windows'].get(6)
            l6 = next((x['windows'].get(6) for x in es_liq['rows'] if x['id'] == row['id']), None)
            old_new.append(rr({'id': row['id'], 'A': row['A'], 'type': e['type'],
                               'old_ret_adclose': o6.get('ret'), 'old_excess_pp': o6.get('excess_pp'),
                               'new_price_ret': w6 and w6['absolute'], 'new_total_ret': w6 and w6['total_return'],
                               'new_raw_relative_pp': w6 and w6['raw_relative_pp'], 'new_abnormal': w6 and w6['abnormal'],
                               'new_net': w6 and w6['net'], 'liq_price_ret': l6 and l6['absolute']}))

        cap_rows, cap_flags = [], set()
        for bn in ('ew_price', 'liq_price'):
            w = weights_at(B[bn], TK, CAP_WIN[0])
            if w:
                for c in cr.capacity(TK, w, CAP_WIN[0], CAP_WIN[1], basis='price'):
                    c.pop('note', None)
                    cap_flags.update(c.pop('flags'))
                    cp = c.pop('cost_pct')
                    cap_rows.append(rr({'basket': bn, **c, **{'cost_' + k: x for k, x in cp.items()}}))

        pt, pk = phase_totals(v)
        ps = None
        if not v.get('no_phase') and sum(1 for x in pt.values() if x is not None) > 24:
            ps = cr.phase_sensitivity(pt, pk)
            for x in ps['rows']:
                x.pop('signals', None)
            ps = rr(ps)

        sens = None
        if vk in SENS_VIEWS:
            print('  sensitivity', vk, flush=True)
            sens = table(rr(cr.basket_sensitivity(cal, TK, mem, bl, DECOMP[0], DECOMP[1])), drop=('formula', 'aum'))
            sens['window'], sens['aum'] = list(DECOMP), 5e9

        # --- bổ sung cho giao diện 05 (09/12/2026): chuỗi ngày, phân rã 3 tháng, đóng góp, định giá ---
        daily = {'p': [r(x, 2) for x in B['ew_price']['nav']], 't': [r(x, 2) for x in B['ew_total']['nav']],
                 'v': [None if x is None else r(x / 1e9, 2) for x in agg_val],
                 # rổ tỷ trọng theo thanh khoản (trung vị GTGD 60 phiên, không trần) theo ngày: chỉ số nhóm/ngành điện (12/2026)
                 'l': [r(x, 2) for x in B['liqw_price']['nav']], 'lt': [r(x, 2) for x in B['liqw_total']['nav']]}
        dk = cr.decompose_excess(cal, TK, mem, bl, *DECOMP)
        dkd = cr.decompose_excess(cal, TK, mem, bl, *DECOMP, beta_method='dimson')
        bw = cr.beta_weekly(cal, B['ew_price']['nav'], bl, DECOMP[0], 104)
        decomp = rr({'start': dk['start'], 'end': dk['end'], 'bench_ret': dk['bench_ret'], 'returns': dk['returns'],
                     'betas': {'daily': dk['beta'], 'dimson': dkd['beta'], 'weekly': bw},
                     'components': dk['components'], 'components_dimson': dkd['components'],
                     'by_ticker': dk['by_ticker'], 'stale': dk['stale']})
        contrib = {}
        for wn, (a, b) in {'3M': DECOMP, '1Y': (ce.add_months_date(asof, -12), asof), '3Y': (ce.add_months_date(asof, -36), asof),
                           '5Y': (ce.add_months_date(asof, -60), asof)}.items():
            cb = cr.contributions(B['ew_price'], TK, a, b)
            if not cb:
                continue
            i0, i1 = cr._on_or_before(cal, a), cr._on_or_before(cal, b)
            tr = {t: (None if TK[t].lv_p[i0] is None or TK[t].lv_p[i1] is None else TK[t].lv_p[i1] / TK[t].lv_p[i0] - 1) for t in tick}
            cl = cr.contributions(B['liqw_price'], TK, a, b)
            wl = weights_at(B['liqw_price'], TK, cl['start']) if cl else None
            contrib[wn] = rr({'start': cb['start'], 'end': cb['end'], 'basket_ret': cb['basket_ret'], 'by_ticker': cb['by_ticker'], 'ticker_ret': tr,
                              'liqw': cl and {'basket_ret': cl['basket_ret'], 'by_ticker': cl['by_ticker'], 'w_start': wl}})
        excl = {x['ticker'] for x in v.get('fin_excluded') or []}
        agg_t = [t for t in (v.get('fin_tickers') or tick) if t not in excl and t in tickers]
        valuation = valuation_monthly(cal, tickers, fin, mk, agg_t)
        valuation['tickers'] = agg_t
        out_views[vk] = {'label': v['label'], 'tickers': tick, 'chart': chart, 'rebalance_summary': rb_sum,
                         'compare': compare, 'event_study': {'rows': es_rows, 'summary': rr(es['summary']),
                                                             'by_direction': rr(es['summary_by_direction']),
                                                             'liq_summary': rr(es_liq['summary']), 'cost': es['cost']},
                         'beta_effect': beta_effect, 'strategies': strat_out, 'old_vs_new': old_new,
                         'capacity': table(cap_rows), 'capacity_flags': sorted(cap_flags), 'phase_sensitivity': ps, 'sensitivity': sens,
                         'daily': daily, 'decomp_3m': decomp, 'contrib': contrib, 'valuation': valuation}

    # phân rã rổ thủy điện 3 tháng
    hv = [t for t in pc['views']['hydro']['tickers'] if t in tickers]
    dec = cr.decompose_excess(cal, {t: tickers[t] for t in hv}, lambda d: hv, bl, *DECOMP)
    dd = cr.decompose_excess(cal, {t: tickers[t] for t in hv}, lambda d: hv, bl, *DECOMP, beta_method='dimson')
    dec['components_dimson'], dec['beta_dimson'] = dd['components'], dd['beta']
    dec['beta_weekly_104'] = cr.beta_weekly(cal, cr.build_basket(cal, {t: tickers[t] for t in hv}, lambda d: hv, 'ew', 'price')['nav'], bl, DECOMP[0], 104)
    old_h = dict((d, x) for d, x in pc['views']['hydro']['basket'])
    dec['old_ew_adclose_ret'] = window_ret(cal, [old_h.get(d) for d in cal], *DECOMP)
    dec['old_excess_pp'] = None if dec['old_ew_adclose_ret'] is None else (dec['old_ew_adclose_ret'] - dec['bench_ret']) * 100
    dec.pop('formulas', None)

    # thiên lệch sống sót: Toàn ngành có/không gồm mã đã hủy niêm yết (EW price)
    surv = None
    if dl:
        at = [t for t in pc['views']['all']['tickers'] if t in tickers]
        U = {**{t: tickers[t] for t in at}, **dl}
        b_no = cr.build_basket(cal, {t: tickers[t] for t in at}, lambda d: at, 'ew', 'price')
        b_yes = cr.build_basket(cal, U, lambda d: list(U), 'ew', 'price')
        l_no = cr.build_basket(cal, {t: tickers[t] for t in at}, lambda d: at, 'ew', 'price', liq_filter=cr.LIQ_DEFAULT)
        l_yes = cr.build_basket(cal, U, lambda d: list(U), 'ew', 'price', liq_filter=cr.LIQ_DEFAULT)
        surv = {'delisted': sorted(dl), 'rows': [], 'per_ticker': {}}
        for t, tk in dl.items():
            lv = [x for x in tk.lv_p if x]
            trd = [x for x in tk.traded if x is not None][tk.first_i or 0:] if tk.first_i is not None else []
            surv['per_ticker'][t] = rr({'first': cal[tk.first_i] if tk.first_i is not None else None,
                                        'last': cal[tk.delist_i] if tk.delist_i is not None else None,
                                        'price_ret_in_calendar': (lv[-1] / lv[0] - 1) if len(lv) > 1 else None})
        for wn, (a, b) in {'since_2016': (PRICE_START, asof), 'since_2018': (CAP_START, asof),
                           '3Y': (ce.add_months_date(asof, -36), asof)}.items():
            x0, x1 = window_ret(cal, b_no['nav'], a, b), window_ret(cal, b_yes['nav'], a, b)
            y0, y1 = window_ret(cal, l_no['nav'], a, b), window_ret(cal, l_yes['nav'], a, b)
            surv['rows'].append(rr({'window': wn, 'without_delisted': x0, 'with_delisted': x1,
                                    'diff_pp': None if None in (x0, x1) else (x0 - x1) * 100,
                                    'liq_filtered_without': y0, 'liq_filtered_with': y1,
                                    'liq_filtered_diff_pp': None if None in (y0, y1) else (y0 - y1) * 100}))
        surv['chart'] = {'months': sorted(month_series(cal, b_no['nav'])),
                         'without': [r(x, 2) for x in month_series(cal, b_no['nav']).values()],
                         'with': [r(x, 2) for x in month_series(cal, b_yes['nav']).values()]}
        surv['note'] = ('Mã hủy niêm yết chưa có BCTC trong mẫu; chỉ dùng để đo thiên lệch sống sót của rổ giá. '
                        'Một số mã UPCoM rất kém thanh khoản (ví dụ DTV, EAD có phiên ±40%) chi phối rổ tỷ trọng đều; xem thêm bản lọc thanh khoản. '
                        'Sau ngày giao dịch cuối, phần vốn ở mã đó chuyển tiền mặt 0% tới lần tái cân bằng kế tiếp.')

    out = {'schema': 1, 'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'asof': asof,
           'assumptions': cr.ASSUMPTIONS, 'cost_note': cr.COST_NOTE,
           'notes': ['Thanh khoản = khối lượng/GTGD khớp lệnh (không gồm thỏa thuận).',
                     'Số cổ phiếu = số ngầm định vốn hóa/giá của VNDirect, có từ 12/2017; rổ vốn hóa và rổ thanh khoản bắt đầu ' + CAP_START + '.',
                     'Không có free-float lịch sử: rổ vốn hóa là vốn hóa thường (room nước ngoài không phải free-float).',
                     'Events VNDirect chỉ phủ khoảng 2022 trở đi; trước đó sự kiện suy ra từ bước nhảy adClose/close (loại tiền/cổ phiếu là suy luận).',
                     'Rổ theo danh sách mã hiện tại (thiên lệch sống sót); xem survivorship.'],
           'data_quality': {'tickers': dq, 'liquidity_now': liq_now},
           'daily_dates': cal, 'daily_vnindex': [r(x, 2) for x in bl],
           # giá từng mã theo ngày (price/total return, gốc 100 tại TICK_DAILY_START) cho card "cổ phiếu so ngành"
           'tickers_daily': tickers_daily(cal, tickers, pc), 'tickers_daily_start': TICK_DAILY_START,
           'views': out_views, 'decomposition_hydro_3m': rr(dec), 'survivorship': surv}
    out = rr(out)
    txt = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    OUT.write_text(txt, encoding='utf-8')
    OUT_JS.write_text('window.POWER_CYCLE_RESEARCH=' + txt + ';\n', encoding='utf-8')
    print('wrote', OUT, f'{len(txt.encode()) / 1024:.0f} KB')


if __name__ == '__main__':
    main()
