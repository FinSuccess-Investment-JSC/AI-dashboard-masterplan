"""Test dữ liệu Chu kỳ ngành Đường (data/cycle/sugar.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_sugar.py"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import sector_cycle_build as B  # noqa: E402

D = json.loads((ROOT / 'data/cycle/sugar.json').read_text(encoding='utf-8'))
RAW = ROOT / 'data/raw/cycle/sugar/series'


def raw(sid):
    return {x['p']: x for x in json.loads((RAW / f'{sid}.json').read_text(encoding='utf-8'))['rows']}


def walk(o, path=''):
    if isinstance(o, dict):
        for k, v in o.items():
            yield from walk(v, f'{path}.{k}')
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk(v, f'{path}[{i}]')
    else:
        yield path, o


def ind(i):
    return {x['p']: x for x in next(a for a in D['indicators'] if a['id'] == i)['rows']}


def test_schema_keys_for_ui():
    assert not [k for k in B.REQUIRED_TOP if k not in D]
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'sugar' and D['page'] == 'Sugar'
    assert D['mode'] == 'momentum' and D['meta']['mode_reason']
    assert D['view_order'] == ['all'] and 4 <= len(D['indicators']) <= 8 and D['drivers']
    v = D['views']['all']
    for k in ('label', 'tickers', 'fin_tickers', 'op', 'fin', 'basket', 'rebalance', 'events', 'no_phase'):
        assert k in v
    assert v['op']['rows'] and v['fin'] and v['events'] == []
    assert set(v['tickers']) == {'SLS', 'LSS', 'KTS', 'SBT'} and 'QNS' not in v['tickers']
    assert any(r.get('momentum') for r in v['op']['rows'])


def test_no_nan_inf():
    for path, v in walk(D):
        assert not (isinstance(v, float) and (math.isnan(v) or math.isinf(v))), path


def test_indicators_have_source_unit_known():
    for i in D['indicators']:
        assert i['source'] and i['unit'] and i['role'] in ('leading', 'coincident', 'lagging') and i['direction'] in (1, -1)
        if i['status'] == 'proxy' or i['id'] == 'vn_sugar_output_ttm':
            assert i.get('formula'), i['id']
        for x in i['rows']:
            if x['v'] is not None:
                assert x['known'] and x['known'][:7] >= x['p'], (i['id'], x['p'])


def test_no_lookahead_on_main_series():
    for x in D['views']['all']['op']['rows']:
        if x['v'] is not None and x['g3'] is not None:
            assert x['known'] and x['known'] > x['p'] + '-01'
    assert json.loads((ROOT / 'data/raw/cycle/sugar/market.json').read_text(encoding='utf-8'))['prices']


def test_month_end_definition_and_incomplete_month():
    op = {x['p']: x for x in D['views']['all']['op']['rows']}
    assert '2026-12' not in op and '2026-11' in op
    m = raw('ice11_m')
    for p in ('2015-01', '2019-06', '2021-12'):  # trước 2022: cuối tháng từ ice11_m
        assert op[p]['v'] == m[p]['v']
    d = {x['p']: x['v'] for x in json.loads((RAW / 'ice11_d.json').read_text(encoding='utf-8'))['rows']}
    assert op['2022-06']['v'] == d['2022-06-30'] and op['2026-11']['v'] == d['2026-11-30']  # cùng định nghĩa cuối tháng


def test_growth_recomputed_from_source():
    op = {x['p']: x for x in D['views']['all']['op']['rows']}
    a = sum(op[p]['v'] for p in ('2026-09', '2026-10', '2026-11'))
    b = sum(op[p]['v'] for p in ('2025-09', '2025-10', '2025-11'))
    assert abs(op['2026-11']['g3'] - (a / b - 1)) < 1e-3


def test_output_from_2020_only_and_ttm():
    o = ind('vn_sugar_output_ttm')
    assert min(o) >= '2020-12'
    src = raw('vn_sugar_output_m')
    ps = [f'2025-{m:02d}' for m in range(12, 13)] + [f'2026-{m:02d}' for m in range(1, 12)]
    assert abs(o['2026-11']['v'] - sum(src[p]['v'] for p in ps)) < 1e-2
    assert max(ind('vn_sugar_import_m')) == '2021-11'


def test_other_indicators_match_source():
    wb, br, bt = raw('sugar_wb_m'), raw('brlusd_m'), raw('brent_wb')
    for p in ('2015-01', '2026-11'):
        assert ind('sugar_wb_m')[p]['v'] == round(wb[p]['v'], 4)
        assert ind('brlusd_m')[p]['v'] == round(br[p]['v'], 4)
        assert ind('brent_wb')[p]['v'] == round(bt[p]['v'], 4)


def test_fin_matches_source():
    fin = json.loads((ROOT / 'data/sugar-financials.json').read_text(encoding='utf-8'))
    q = '2026Q3'
    i = fin['periods'].index(q)
    ts = ('SLS', 'LSS', 'KTS', 'SBT')
    exp = sum(fin['data'][t]['revenue'][i] for t in ts)
    row = next(r for r in D['views']['all']['fin'] if r['q'] == q)
    assert abs(row['revenue'] - exp) < 0.2 and row['n'] == 4
    assert D['asof']['fin'] == '2026Q3'


def test_validation_honest():
    items = D['validation']['items']
    assert items and all(it['verdict'] in ('supported', 'weak', 'insufficient') for it in items)
    for it in items:
        if it['verdict'] == 'supported':
            assert it['n'] >= D['validation']['method']['min_n'] and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0
    im = [it for it in items if it['indicator'] == 'vn_sugar_import_m']
    assert im and all(it['verdict'] == 'insufficient' for it in im)


def test_research_file():
    r = json.loads((ROOT / 'data/cycle/sugar-research.json').read_text(encoding='utf-8'))
    assert set(r['views']) == {'all'} and r['key'] == 'sugar'
    for path, v in walk(r):
        assert not (isinstance(v, float) and (math.isnan(v) or math.isinf(v))), path
