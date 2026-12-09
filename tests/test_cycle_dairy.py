"""Kiểm thử dữ liệu Chu kỳ ngành Sữa (data/cycle/dairy.json, chế độ momentum). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_dairy.py"""
import json
import math
import statistics as st
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data/cycle/dairy.json').read_text(encoding='utf-8'))
R = json.loads((ROOT / 'data/cycle/dairy-research.json').read_text(encoding='utf-8'))
SER = ROOT / 'data/raw/cycle/dairy/series'
FIN = json.loads((ROOT / 'data/dairy-financials.json').read_text(encoding='utf-8'))


def raw(name):
    return {x['p']: x for x in json.loads((SER / f'{name}.json').read_text(encoding='utf-8'))['rows']}


def walk(o):
    if isinstance(o, dict):
        for v in o.values():
            yield from walk(v)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v)
    else:
        yield o


def idx(name):
    s = raw(name)
    b = st.mean(x['v'] for p, x in s.items() if p.startswith('2019'))
    return {p: x['v'] / b * 100 for p, x in s.items()}


def test_schema_keys():
    for k in ['schema', 'key', 'page', 'label', 'benchmark', 'mode', 'built_at', 'config', 'phases', 'vn_index', 'views', 'view_order',
              'indicators', 'drivers', 'validation', 'data_quality', 'weekly_prices', 'ticker_group', 'dividends', 'asof', 'meta']:
        assert k in D, k
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'dairy' and D['page'] == 'Sua' and D['mode'] == 'momentum'
    assert D['meta']['mode_reason'] and D['meta']['momentum_labels']
    assert D['view_order'] == ['all']
    v = D['views']['all']
    assert v['tickers'] == ['VNM', 'MCM', 'IDP', 'HNM'] and 'QNS' not in v['tickers']
    assert v['no_phase'] and v['no_phase_reason'] and v['events'] == []
    assert v['op']['rows'] and v['fin'] and v['basket']
    for k in ('q', 'revenue', 'gross', 'npat', 'gm', 'rev_yoy', 'npat_yoy', 'known'):
        assert k in v['fin'][-1]
    for k in ('p', 'v', 'sum3', 'g3', 'g1', 'd', 'phase', 'regime', 'signal', 'known', 'momentum', 'momentum_label'):
        assert k in v['op']['rows'][-1]
    assert all(r['phase'] is None and r['regime'] is None for r in v['op']['rows'])
    assert {'revenue_yoy', 'npat_yoy', 'gm_chg'} <= set(D['validation']['targets'])
    assert D['validation']['items'] and D['drivers']
    stages = [d['stage'] for d in D['drivers']]
    assert stages == ['economic', 'volume', 'cost', 'margin', 'earnings']


def test_no_nan_inf():
    for doc in (D, R):
        for x in walk(doc):
            if isinstance(x, float):
                assert math.isfinite(x)


def test_no_lookahead_and_known():
    for r in D['views']['all']['op']['rows']:
        if r['sum3'] is not None:
            assert r['known'] and r['known'][:7] > r['p']
    for ind in D['indicators']:
        for r in ind['rows']:
            if r['v'] is not None:
                assert r['known'] and r['known'][:7] >= r['p']
    for r in D['views']['all']['fin']:
        if r['known']:
            assert r['known'] > r['q'][:4] + '-' + f"{int(r['q'][5]) * 3:02d}"


def test_indicators_documented():
    assert 4 <= len(D['indicators']) <= 8
    for i in D['indicators']:
        assert i['source'] and i['unit'] and i['role'] in ('leading', 'coincident', 'lagging') and i['rows']
        assert i['status'] in ('actual', 'partial', 'proxy') and i['known_lag_days'] is not None
        if i['status'] == 'proxy':
            assert i.get('formula')
    for i in D['indicators']:
        its = [x for x in D['validation']['items'] if x['indicator'] == i['id'] and x['verdict'] == 'supported']
        if i['role'] == 'leading' and its:
            assert any(x['lag_m'] > 0 for x in its), i['id']
        if i['role'] == 'coincident':
            assert not any(x['lag_m'] > 3 for x in its), i['id']
    assert any(i['id'] == 'smp_price' and i['direction'] == -1 for i in D['indicators'])
    assert 'formula' in D['views']['all']['op'] or 'Công thức' in D['views']['all']['op']['note']


def test_op_matches_source():
    ret, milk, pw = idx('retail_goods'), idx('milk_output'), idx('milkpowder_output')
    rows = {r['p']: r for r in D['views']['all']['op']['rows']}
    for p in ('2018-01', '2019-06', '2021-08', '2024-02', '2026-11'):
        exp = 0.5 * ret[p] + 0.25 * milk[p] + 0.25 * pw[p]
        assert abs(rows[p]['v'] - exp) < 1e-3, p
    assert rows['2018-03']['v'] is None  # tháng NSO thiếu: để trống, không nội suy
    p = '2026-11'
    comp = {q: 0.5 * ret[q] + 0.25 * milk[q] + 0.25 * pw[q] for q in ret if q in milk and q in pw}
    cur = sum(comp[q] for q in ('2026-09', '2026-10', '2026-11'))
    prev = sum(comp[q] for q in ('2025-09', '2025-10', '2025-11'))
    assert abs(rows[p]['g3'] - (cur / prev - 1)) < 1e-3


def test_indicators_match_source():
    for iid in ('smp_price', 'wmp_price', 'imp_milk_value', 'milk_output', 'milkpowder_output', 'retail_goods', 'cpi_food_yoy'):
        src = raw(iid)
        ind = next(i for i in D['indicators'] if i['id'] == iid)
        assert len([r for r in ind['rows'] if r['v'] is not None]) == len(src)
        for r in ind['rows'][::13]:
            assert abs(r['v'] - src[r['p']]['v']) < 1e-3 * max(1, abs(src[r['p']]['v'])), (iid, r['p'])
    assert abs(raw('smp_price')['2026-09']['v'] - 3566.91) < 1e-6


def test_flags_not_deleting():
    rows = {r['p']: r for r in D['views']['all']['op']['rows']}
    assert rows['2021-08']['v'] is not None and 'Covid' in rows['2021-08']['flag']
    assert 'Tết' in rows['2024-02']['flag']


def test_fin_matches_source():
    fq = {r['q']: r for r in D['views']['all']['fin']}
    P = FIN['periods']
    ft = D['views']['all']['fin_tickers']
    assert ft == ['VNM', 'IDP', 'HNM'] and D['views']['all']['fin_excluded'] == [{'ticker': 'MCM', 'parent': 'VNM'}]
    for q in ('2022Q4', '2024Q2', '2026Q3'):
        i = P.index(q)
        rev = sum(FIN['data'][t]['revenue'][i] for t in ft)
        assert abs(fq[q]['revenue'] - rev) < 0.15, q
    assert abs(fq['2026Q3']['revenue'] - sum(FIN['data'][t]['revenue'][P.index('2026Q3')] for t in ft)) < 0.15
    # độ nhạy VNM: tỷ trọng VNM trong doanh thu rổ
    i = P.index('2026Q3')
    share = FIN['data']['VNM']['revenue'][i] / fq['2026Q3']['revenue']
    assert share > 0.8


def test_validation_honest():
    for it in D['validation']['items']:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['verdict'] == 'insufficient':
            assert it['n'] < 16 or it['corr'] is None
        if it['verdict'] == 'supported':
            assert it['n'] >= 16 and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0 and it['direction_ok'] is not False


def test_research_momentum():
    pb = R['phase_backtest']
    assert pb['views']['all']['no_phase'] is True
    assert pb['views']['all']['dims'] == {}  # momentum: không backtest theo pha, không win rate
    assert R['survivorship']['delisted'] == []
