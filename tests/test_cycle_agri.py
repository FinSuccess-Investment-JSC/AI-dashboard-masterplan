"""Test dữ liệu Chu kỳ ngành Nông nghiệp (data/cycle/agri.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_agri.py"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import sector_cycle_build as B  # noqa: E402

D = json.loads((ROOT / 'data/cycle/agri.json').read_text(encoding='utf-8'))
RAW = ROOT / 'data/raw/cycle/agri/series'
SRC = json.loads((ROOT / 'data/agri-data.json').read_text(encoding='utf-8'))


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
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'agri' and D['page'] == 'Nong-nghiep'
    assert D['mode'] == 'momentum' and D['meta']['mode_reason'] and D['meta']['momentum_labels']
    assert D['view_order'] == ['all']
    assert 4 <= len(D['indicators']) <= 8 and D['drivers']
    v = D['views']['all']
    for k in ('label', 'tickers', 'fin_tickers', 'fin_excluded', 'op', 'fin', 'basket', 'rebalance', 'events', 'no_phase'):
        assert k in v
    assert v['no_phase'] and v['events'] == [] and v['op']['rows'] and v['fin']
    assert v['tickers'] == ['NSC', 'SSC', 'TAR', 'LTG', 'VSF', 'HAG', 'HNG', 'PAN', 'CAP']
    assert v['fin_tickers'] == ['NSC', 'SSC', 'TAR', 'VSF', 'HAG', 'HNG', 'PAN']
    assert {x['ticker'] for x in v['fin_excluded']} == {'LTG', 'CAP'}
    assert all(r['phase'] is None and r['regime'] is None for r in v['op']['rows'])
    assert {r['momentum'] for r in v['op']['rows']} <= {'accel', 'stable', 'decel', None}


def test_no_nan_inf():
    for path, v in walk(D):
        assert not (isinstance(v, float) and (math.isnan(v) or math.isinf(v))), path


def test_indicators_have_source_unit_known():
    for i in D['indicators']:
        assert i['source'] and i['unit'] and i['role'] in ('leading', 'coincident', 'lagging') and i['direction'] in (1, -1)
        assert i['status'] in ('actual', 'partial', 'proxy')
        if i['status'] == 'proxy' or i['id'] == 'exp_agri_core_usd':
            assert i.get('formula'), i['id']
        for x in i['rows']:
            if x['v'] is not None:
                assert x['known'], (i['id'], x['p'])
                assert x['known'][:7] >= x['p'], (i['id'], x['p'])  # công bố không trước kỳ đo
    ids = {i['id'] for i in D['indicators']}
    assert {'rice_vn5_wb', 'exp_rice_usd'} <= ids
    assert any('Phân bón' in n for n in D['data_quality']['notes'])  # ghi rõ chỉ báo trùng bộ Phân bón


def test_no_lookahead_on_main_series():
    for x in D['views']['all']['op']['rows']:
        if x['v'] is not None and x['g3'] is not None:
            assert x['known'] and x['known'] > x['p'] + '-01'


def test_covid_flagged_not_removed():
    rows = {x['p']: x for x in D['views']['all']['op']['rows']}
    for p in ('2020-04', '2021-08'):
        assert rows[p]['flag'] and 'Covid' in rows[p]['flag'] and rows[p]['v'] is not None


def test_spot_check_against_source_files():
    comps = ['exp_rice_usd', 'exp_coffee_usd', 'exp_pepper_usd', 'exp_cashew_usd', 'exp_tea_usd', 'exp_fruit_usd']
    parts = {c: raw(c) for c in comps}
    core = {x['p']: x for x in D['views']['all']['op']['rows']}
    for p in ('2019-01', '2023-06', '2026-11'):
        assert abs(core[p]['v'] - sum(parts[c][p]['v'] for c in comps)) < 1e-2, p
    rice = {r['date']: r['value'] for r in SRC['series']['wb_rice_vn5']['records']}
    for p in ('2015-01', '2022-07', '2026-11'):
        assert ind('rice_vn5_wb')[p]['v'] == round(rice[p], 4)
    oni = raw('noaa_oni')
    assert ind('noaa_oni')['2026-10']['v'] == round(oni['2026-10']['v'], 4)
    # tăng trưởng 3 tháng tính lại từ số gốc
    s = raw('exp_agri_core_usd')
    a = sum(s[m]['v'] for m in ('2026-09', '2026-10', '2026-11'))
    b = sum(s[m]['v'] for m in ('2025-09', '2025-10', '2025-11'))
    assert abs(core['2026-11']['g3'] - (a / b - 1)) < 1e-3


def test_fin_matches_source():
    fin = SRC['fin']
    q = '2026Q3'
    i = fin['periods'].index(q)
    ts = ('NSC', 'SSC', 'TAR', 'VSF', 'HAG', 'HNG', 'PAN')
    exp = sum(fin['data'][t]['revenue'][i] for t in ts)
    row = next(r for r in D['views']['all']['fin'] if r['q'] == q)
    assert abs(row['revenue'] - exp) < 0.2 and row['n'] == 7 and row['n_total'] == 7
    assert abs(row['npat'] - sum(fin['data'][t]['npat_parent'][i] for t in ts)) < 0.2
    assert D['asof']['fin'] == '2026Q3'
    # LTG, CAP không vào tổng hợp dù có BCTC một phần
    assert 'LTG' not in row['sample'] and 'CAP' not in row['sample']


def test_validation_honest():
    items = D['validation']['items']
    assert items and all(it['verdict'] in ('supported', 'weak', 'insufficient') for it in items)
    for it in items:
        if it['n'] < D['validation']['method']['min_n']:
            assert it['verdict'] == 'insufficient'
    assert {it['indicator'] for it in items} == {i['id'] for i in D['indicators']}
    assert not any(it['verdict'] == 'supported' and it['direction_ok'] is False for it in items)


def test_research_no_fake_stats():
    r = json.loads((ROOT / 'data/cycle/agri-research.json').read_text(encoding='utf-8'))
    assert r['key'] == 'agri' and 'all' in r['views']
    v = r['phase_backtest']['views']['all']
    assert v['no_phase'] and v['dims'] == {}  # momentum: không có backtest theo pha, không số giả
    for path, x in walk(r):
        assert not (isinstance(x, float) and (math.isnan(x) or math.isinf(x))), path
