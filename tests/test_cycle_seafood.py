"""Test dữ liệu Chu kỳ ngành Thủy sản (data/cycle/seafood.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_seafood.py"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import sector_cycle_build as B  # noqa: E402

D = json.loads((ROOT / 'data/cycle/seafood.json').read_text(encoding='utf-8'))
RAW = ROOT / 'data/raw/cycle/seafood/series'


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
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'seafood' and D['page'] == 'Ca-tra và Tom'
    assert D['mode'] == 'cycle' and D['meta']['mode_reason']
    assert D['view_order'] == ['pang', 'shrimp']
    assert 4 <= len(D['indicators']) <= 10 and D['drivers']
    for vk in D['view_order']:
        v = D['views'][vk]
        for k in ('label', 'tickers', 'fin_tickers', 'op', 'fin', 'basket', 'rebalance', 'events', 'no_phase'):
            assert k in v
        assert v['op']['rows'] and v['fin']
    assert set(D['views']['pang']['tickers']) == {'VHC', 'ANV', 'IDI'}
    assert set(D['views']['shrimp']['tickers']) == {'FMC', 'CMX', 'MPC'}
    for i in D['indicators']:
        assert set(i['views']) <= {'pang', 'shrimp'}


def test_no_nan_inf():
    for path, v in walk(D):
        assert not (isinstance(v, float) and (math.isnan(v) or math.isinf(v))), path


def test_indicators_have_source_unit_known():
    for i in D['indicators']:
        assert i['source'] and i['unit'] and i['role'] in ('leading', 'coincident', 'lagging') and i['direction'] in (1, -1)
        if i['status'] == 'proxy':
            assert i.get('formula'), i['id']
        for x in i['rows']:
            if x['v'] is not None:
                assert x['known'] and x['known'][:7] >= x['p'], (i['id'], x['p'])


def test_no_lookahead_on_main_series():
    for vk in D['view_order']:
        for x in D['views'][vk]['op']['rows']:
            if x['v'] is not None and x['g3'] is not None:
                assert x['known'] and x['known'] > x['p'] + '-01'
        for e in D['views'][vk]['events']:
            assert e['signal_known'] > e['first_period'] + '-01'
            assert e['A']['date'] == e['signal_known']


def test_gaps_not_filled_and_spot_check_raw():
    pe = ind('pang_export_value')
    assert not any(p in pe for p in ('2023-03', '2023-04', '2023-07', '2024-12'))  # tháng thiếu không nội suy
    for sid, ps in (('pang_raw_price', ('2016-01', '2022-06', '2026-11')), ('seafood_export_total', ('2019-01', '2026-11')),
                    ('soymeal_usd', ('2015-01', '2026-10')), ('us_shrimp_value_vn', ('2023-01', '2026-09'))):
        for p in ps:
            assert ind(sid)[p]['v'] == round(raw(sid)[p]['v'], 4), (sid, p)
    pr = raw('pang_raw_price')
    a = sum(pr[m]['v'] for m in ('2026-09', '2026-10', '2026-11'))
    b = sum(pr[m]['v'] for m in ('2025-09', '2025-10', '2025-11'))
    row = {x['p']: x for x in D['views']['pang']['op']['rows']}['2026-11']
    assert abs(row['g3'] - (a / b - 1)) < 1e-3


def test_fin_matches_source_and_mpc_flagged():
    fin = json.loads((ROOT / 'data/seafood-financials.json').read_text(encoding='utf-8'))
    q = '2026Q3'
    i = fin['periods'].index(q)
    exp = sum(fin['data'][t]['revenue'][i] for t in ('FMC', 'CMX', 'MPC'))
    row = next(r for r in D['views']['shrimp']['fin'] if r['q'] == q)
    assert abs(row['revenue'] - exp) < 0.2 and row['n'] == 3
    assert D['asof']['fin'] == q
    assert any('MPC' in n and 'lệch' in n for n in D['data_quality']['notes'])


def test_validation_honest():
    items = D['validation']['items']
    assert items and all(it['verdict'] in ('supported', 'weak', 'insufficient') for it in items)
    for it in items:
        if it['verdict'] == 'supported':
            assert it['n'] >= D['validation']['method']['min_n'] and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0
        if it['n'] < D['validation']['method']['min_n']:
            assert it['verdict'] == 'insufficient'
    pr = [it for it in items if it['indicator'] == 'pang_raw_price' and it['target'] == 'revenue_yoy']
    assert pr and pr[0]['lag_m'] == 0  # giá cá tra đồng pha, không gắn nhãn dẫn dắt


def test_research_file_if_present():
    p = ROOT / 'data/cycle/seafood-research.json'
    if not p.exists():
        return
    r = json.loads(p.read_text(encoding='utf-8'))
    assert set(r['views']) == {'pang', 'shrimp'}
    vs = r['phase_backtest']['verdict_values']
    for v in r['phase_backtest']['views'].values():
        for dim in v['dims'].values():
            for st in dim['states'].values():
                for hv in st['by_horizon'].values():
                    assert hv['ew']['verdict'] in vs
                    if hv['ew']['verdict'] == 'insufficient':
                        assert hv['ew'].get('mean_excess') is None
