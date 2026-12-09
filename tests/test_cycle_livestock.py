"""Test dữ liệu Chu kỳ ngành Chăn nuôi (data/cycle/livestock.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_livestock.py"""
import json
import math
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
D = json.loads((ROOT / 'data/cycle/livestock.json').read_text(encoding='utf-8'))
JS = (ROOT / 'data/cycle/livestock.js').read_text(encoding='utf-8')
TOP = ['schema', 'key', 'page', 'label', 'benchmark', 'mode', 'config', 'phases', 'views', 'view_order', 'indicators', 'drivers',
       'validation', 'data_quality', 'asof', 'meta']
IND_KEYS = ['id', 'label', 'unit', 'freq', 'source', 'role', 'direction', 'transform', 'status', 'known_lag_days', 'rows', 'views', 'note']


def _walk(x):
    if isinstance(x, dict):
        for v in x.values():
            yield from _walk(v)
    elif isinstance(x, list):
        for v in x:
            yield from _walk(v)
    else:
        yield x


def test_schema_and_top_keys():
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'livestock' and D['page'] == 'Chan-nuoi'
    for k in TOP:
        assert k in D, k
    assert D['mode'] == 'cycle' and D['meta']['mode_reason']
    assert D['view_order'] == ['all'] and list(D['views']) == ['all']
    assert JS.startswith('window.SECTOR_CYCLE') and 'SECTOR_CYCLE["livestock"]' in JS


def test_no_nan_inf():
    for x in _walk(D):
        if isinstance(x, float):
            assert math.isfinite(x)
    assert 'NaN' not in JS and 'Infinity' not in JS


def test_view_tickers_exclude_hpa():
    v = D['views']['all']
    assert sorted(v['tickers']) == ['BAF', 'DBC', 'HAG', 'MML']
    assert 'HPA' not in v['fin_tickers']
    assert v['op']['id'] == 'hog_price' and len(v['op']['rows']) >= 100 and v['events']


def test_indicators_have_source_unit_known():
    ids = [i['id'] for i in D['indicators']]
    assert 4 <= len(ids) <= 8 and 'hog_price' in ids
    for i in D['indicators']:
        for k in IND_KEYS:
            assert k in i, (i['id'], k)
        assert i['source'] and i['unit'] and i['status'] in ('actual', 'partial', 'proxy')
        if i['status'] == 'proxy':
            assert i.get('formula')
        for r in i['rows']:
            if r['v'] is not None:
                assert r['known'], (i['id'], r['p'])
    proxies = {i['id'] for i in D['indicators'] if i['status'] == 'proxy'}
    assert {'hog_feed_ratio', 'feed_cost_vnd'} <= proxies
    fc = next(i for i in D['indicators'] if i['id'] == 'feed_cost_vnd')
    assert '60' in fc['formula'] and 'giả định' in fc['formula']


def test_no_lookahead():
    for i in D['indicators']:
        for r in i['rows']:
            if r['v'] is not None:
                assert r['known'] > r['p'] + '-28'  # biết sau khi tháng kết thúc
    for r in D['views']['all']['op']['rows']:
        if r['sum3'] is not None:
            assert r['known'] > r['p'] + '-28'
        if r['signal']:
                assert r['phase'] is not None
    for e in D['views']['all']['events']:
        assert e['signal_known'] >= e['signal_period'] + '-01'
        assert e['A']['date'] == e['signal_known']
    for q in D['views']['all']['fin']:
        if q['known']:
            y, n = int(q['q'][:4]), int(q['q'][-1])
            assert q['known'] > f"{y}-{n * 3:02d}-01"


def test_hog_definition_flag():
    rows = {r['p']: r for r in D['indicators'][0]['rows']}
    assert rows['2023-07']['flag'] and not rows['2023-08'].get('flag')
    assert rows['2018-01']['flag']


def test_validation_honest():
    items = D['validation']['items']
    assert items
    for it in items:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['n'] < D['validation']['method']['min_n']:
            assert it['verdict'] == 'insufficient'
    herd = [it for it in items if it['indicator'] == 'herd_pig_yoy']
    assert herd and all(it['verdict'] == 'insufficient' for it in herd)


def test_values_match_source():
    rows = {r['p']: r['v'] for r in D['indicators'][0]['rows']}
    # giá heo cuối tháng (nguồn cmd-prices.json) và bình quân tháng sau 2023-08
    h = json.loads((ROOT / 'data/raw/public/cmd-prices.json').read_text(encoding='utf-8'))['items']['hog']
    by = {}
    for d_, v in zip(h['d'], h['v']):
        by.setdefault(d_[:7], []).append(v)
    assert rows['2021-06'] == pytest.approx(by['2021-06'][-1], abs=1e-3)
    assert rows['2023-09'] == pytest.approx(sum(by['2023-09']) / len(by['2023-09']), abs=1e-3)
    assert rows['2026-10'] == pytest.approx(sum(by['2026-10']) / len(by['2026-10']), abs=1e-3)
    # ngô và khô đậu: World Bank Pink Sheet
    ps = json.loads((ROOT / 'data/raw/public/pinksheet-feed.json').read_text(encoding='utf-8'))['series']
    mz = dict(map(tuple, ps['maize']['points']))
    m = {r['p']: r['v'] for r in next(i for i in D['indicators'] if i['id'] == 'maize_usd')['rows']}
    assert m['2026-11'] == pytest.approx(mz['2026-11'], abs=0.1) and m['2021-05'] == pytest.approx(mz['2021-05'], abs=0.1)
    # chi phí thức ăn quy VND
    fcost = {r['p']: r['v'] for r in next(i for i in D['indicators'] if i['id'] == 'feed_cost_vnd')['rows']}
    sm = {r['p']: r['v'] for r in next(i for i in D['indicators'] if i['id'] == 'soymeal_usd')['rows']}
    fx = {r['p']: r['v'] for r in json.loads((ROOT / 'data/raw/cycle/livestock/series/usdvnd.json').read_text(encoding='utf-8'))['rows']}
    assert fcost['2026-11'] == pytest.approx((0.6 * m['2026-11'] + 0.4 * sm['2026-11']) * fx['2026-11'] / 1e6, abs=2e-3)
    # BCTC: tổng doanh thu 4 mã quý 2026Q3 so với data/livestock-financials.json
    f = json.loads((ROOT / 'data/livestock-financials.json').read_text(encoding='utf-8'))
    i = f['periods'].index('2026Q3')
    tot = sum(f['data'][t]['revenue'][i] for t in ('DBC', 'BAF', 'MML', 'HAG'))
    row = next(q for q in D['views']['all']['fin'] if q['q'] == '2026Q3')
    assert row['revenue'] == pytest.approx(tot, abs=1.0)
    assert row['sample'] == ['DBC', 'BAF', 'MML', 'HAG'] or sorted(row['sample']) == ['BAF', 'DBC', 'HAG', 'MML']


def test_research_if_present():
    p = ROOT / 'data/cycle/livestock-research.json'
    if not p.exists():
        pytest.skip('chưa chạy research')
    R = json.loads(p.read_text(encoding='utf-8'))
    for x in _walk(R):
        if isinstance(x, float):
            assert math.isfinite(x)
    for dv in R['phase_backtest']['views']['all']['dims'].values():
        for sv in dv['states'].values():
            for hv in sv['by_horizon'].values():
                if hv['verdict'] == 'insufficient':
                    assert hv['ew']['mean_excess'] is None
