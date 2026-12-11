"""Test dữ liệu Chu kỳ ngành Xây dựng - Đầu tư công (data/cycle/construction.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_construction.py"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data/cycle/construction.json').read_text(encoding='utf-8'))
PUB = json.loads((ROOT / 'data/construction-public-data.json').read_text(encoding='utf-8'))['blocks']['macro']['series']
WI = json.loads((ROOT / 'data/construction-wi-data.json').read_text(encoding='utf-8'))['blocks']['macro']['series']
FIN = json.loads((ROOT / 'data/construction-financials.json').read_text(encoding='utf-8'))
ALLOWED = {'CTD', 'HBC', 'VCG', 'FCN', 'DPG', 'C4G', 'LCG', 'HHV', 'CII', 'HUT'}


def walk(o):
    if isinstance(o, dict):
        for v in o.values():
            yield from walk(v)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v)
    else:
        yield o


def ind(i):
    return {r['p']: r for r in next(x for x in D['indicators'] if x['id'] == i)['rows']}


def test_schema_keys():
    for k in ('schema', 'key', 'page', 'label', 'mode', 'config', 'phases', 'views', 'view_order', 'indicators', 'drivers',
              'validation', 'data_quality', 'asof', 'meta', 'weekly_prices', 'vn_index'):
        assert k in D, k
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'construction' and D['page'] == 'Xay-dung'
    assert D['mode'] == 'cycle' and D['meta']['mode_reason']
    assert D['view_order'][0] == 'all'
    for vk in D['view_order']:
        v = D['views'][vk]
        for k in ('op', 'fin', 'events', 'basket', 'tickers', 'fin_tickers'):
            assert k in v, (vk, k)
        assert len(v['fin_tickers']) >= 3
    assert len(D['drivers']) >= 4


def test_scope_excludes_materials():
    for v in D['views'].values():
        assert set(v['tickers']) <= ALLOWED and set(v['fin_tickers']) <= ALLOWED
    assert set(D['ticker_group']) >= {'CTD', 'VCG'}
    assert not ({'HT1', 'BCC', 'VLB', 'KSB', 'DHA', 'PLC', 'VGC'} & set(D['weekly_prices']))


def test_no_nan_inf():
    for x in walk(D):
        if isinstance(x, float):
            assert math.isfinite(x)


def test_indicator_metadata():
    assert 4 <= len(D['indicators']) <= 8
    for i in D['indicators']:
        assert i['source'] and i['unit'] and i['role'] and i['direction'] in (1, -1)
        assert i['rows'] and all('known' in r for r in i['rows'])
        if i['status'] == 'proxy':
            assert i.get('formula')
        for r in i['rows']:
            if r['v'] is not None:
                assert r['known'] and r['known'] > r['p'] + '-01'


def test_no_lookahead_op():
    for vk, v in D['views'].items():
        for r in v['op']['rows']:
            if r['g3'] is not None:
                assert r['known'] and r['known'] >= r['p'] + '-01'
        for e in v['events']:
            assert e['signal_known'] >= e['signal_period'] + '-01'
    assert not D['views']['bot']['events'] and D['views']['bot']['no_phase']


def test_validation_honest():
    for it in D['validation']['items']:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['verdict'] == 'supported':
            assert it['n'] >= 16 and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0
        if it['n'] < 16:
            assert it['verdict'] == 'insufficient'


def test_op_matches_source():
    """pub_inv = vốn NSNN thực hiện trong data/construction-public-data.json (spot-check 6 tháng)."""
    src = {r['date'][:7]: r['value'] for r in PUB['pub_inv']['records']}
    rows = {r['p']: r['v'] for r in D['views']['all']['op']['rows']}
    for p in ('2019-06', '2021-03', '2022-10', '2024-05', '2025-09', '2026-11'):
        assert abs(rows[p] - src[p]) < 1e-2, p
    assert D['views']['all']['op']['rows'][-1]['p'] == '2026-11'


def test_other_indicators_match_source():
    cem = {r['date'][:7]: r['value'] for r in PUB['cement_output']['records']}
    c = ind('cement_output')
    for p in ('2018-01', '2020-07', '2023-03', '2026-10'):
        assert abs(c[p]['v'] - cem[p]) < 1e-3, p
    cr = {r['date'][:7]: r['value'] for r in WI['credit_construction']['records']}
    c = ind('credit_construction')
    for p in ('2019-01', '2022-12', '2026-08'):
        assert abs(c[p]['v'] - cr[p]) < 1, p


def test_gdp_decumulated():
    """GDP xây dựng quý lẻ = lũy kế - lũy kế quý trước (đọc lại nguồn Wi)."""
    cum = {r['date'][:7]: r['value'] for r in WI['gdp_construction_real']['records']}
    g = ind('gdp_construction')
    for y, q in (('2023', 3), ('2025', 2)):
        end, prev = f'{y}-{q * 3:02d}', f'{y}-{(q - 1) * 3:02d}'
        if end in cum and prev in cum:
            assert abs(g[end]['v'] - (cum[end] - cum[prev])) < 1e-3
    for q1 in ('2024-03',):
        if q1 in cum:
            assert abs(g[q1]['v'] - cum[q1]) < 1e-3


def test_gdp_real_2026_base_break_is_blank():
    """Lũy kế Wi 2026 sang năm gốc mới (YoY ~+58-64% nhân tạo): quý 2026 để trống (None), không 0, có cờ giải thích."""
    g = ind('gdp_construction')
    for p in ('2026-03', '2026-06', '2026-09'):
        assert g[p]['v'] is None and g[p].get('t') is None, p
        assert 'năm gốc' in (g[p].get('flag') or ''), p
    assert next(x for x in D['indicators'] if x['id'] == 'gdp_construction')['status'] == 'partial'


def test_backlog_matches_financials():
    per = FIN['periods']
    b = ind('contractor_backlog_adv')
    for q in ('2021Q4', '2024Q2', '2026Q3'):
        i = per.index(q)
        s = 0.0
        for t in ('CTD', 'HBC', 'VCG', 'FCN', 'DPG', 'C4G', 'LCG'):
            for it in ('adv_customers', 'adv_customers_lt'):
                s += (FIN['data'][t].get(it) or [None] * len(per))[i] or 0.0
        p = f"{q[:4]}-{int(q[5]) * 3:02d}"
        assert abs(b[p]['v'] - s) < 1.0, q


def test_fin_revenue_matches_financials():
    v = D['views']['contractor']
    per = FIN['periods']
    row = next(r for r in v['fin'] if r['q'] == '2025Q4')
    s = sum((FIN['data'][t]['revenue'][per.index('2025Q4')] or 0) for t in v['fin_tickers'])
    assert abs(row['revenue'] - s) < 1.0
