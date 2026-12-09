"""Kiểm thử dữ liệu Chu kỳ ngành Bia (data/cycle/beer.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_beer.py"""
import json
import math
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
OUT = json.loads((ROOT / 'data/cycle/beer.json').read_text(encoding='utf-8'))
SER = ROOT / 'data/raw/cycle/beer/series'
FIN = json.loads((ROOT / 'data/beer-financials.json').read_text(encoding='utf-8'))
REQUIRED = ['schema', 'key', 'page', 'label', 'benchmark', 'mode', 'built_at', 'config', 'phases', 'vn_index', 'views', 'view_order',
            'indicators', 'drivers', 'validation', 'data_quality', 'weekly_prices', 'ticker_group', 'dividends', 'asof', 'meta']


def walk(o):
    if isinstance(o, dict):
        for v in o.values():
            yield from walk(v)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v)
    else:
        yield o


def raw(name):
    return {x['p']: x['v'] for x in json.loads((SER / f'{name}.json').read_text(encoding='utf-8'))['rows']}


def test_schema_keys():
    assert all(k in OUT for k in REQUIRED)
    assert OUT['schema'] == 'sector-cycle/1' and OUT['key'] == 'beer' and OUT['page'] == 'Bia' and OUT['mode'] == 'momentum'
    assert OUT['meta']['mode_reason']
    assert OUT['view_order'] == ['all'] and set(OUT['views']) == {'all'}
    v = OUT['views']['all']
    assert {'op', 'fin', 'tickers', 'fin_tickers', 'events', 'basket'} <= set(v)
    assert v['events'] == [] and all(r['phase'] is None for r in v['op']['rows'])
    assert 4 <= len(OUT['indicators']) <= 8 and OUT['drivers'] and OUT['validation']['items']


def test_no_nan_inf():
    assert not [x for x in walk(OUT) if isinstance(x, float) and not math.isfinite(x)]
    assert (ROOT / 'data/cycle/beer.js').read_text(encoding='utf-8').startswith('window.SECTOR_CYCLE=')


def test_indicators_documented():
    for i in OUT['indicators']:
        assert i['source'] and i['unit'] and i['rows'] and i['status'] in ('actual', 'partial', 'proxy')
        if i['status'] == 'proxy':
            assert i.get('formula')
        assert all(r['known'] for r in i['rows'] if r['v'] is not None), i['id']
        assert OUT['data_quality']['indicators'][i['id']]['n'] > 0


def test_no_lookahead_on_main_series():
    for r in OUT['views']['all']['op']['rows']:
        if r['v'] is None or r['sum3'] is None:
            continue
        assert r['known'] and r['known'] > r['p'] + '-01'


def test_output_matches_source():
    src = raw('beer_output')
    rows = {r['p']: r for r in OUT['views']['all']['op']['rows']}
    for p in ('2018-01', '2020-05', '2023-07', '2025-12', '2026-11'):
        assert rows[p]['v'] == pytest.approx(src[p], abs=1e-3)
    s = sum(src[p] for p in ('2026-09', '2026-10', '2026-11'))
    b = sum(src[p] for p in ('2025-09', '2025-10', '2025-11'))
    assert rows['2026-11']['g3'] == pytest.approx(s / b - 1, abs=1e-3)
    assert rows['2018-03']['v'] is None


def test_indicator_rows_match_source():
    inds = {i['id']: {r['p']: r['v'] for r in i['rows']} for i in OUT['indicators']}
    for name, ps in (('input_barley', ('2018-01', '2026-10')), ('usdvnd', ('2022-06', '2026-11')), ('tourists', ('2019-12', '2026-11'))):
        src = raw(name)
        for p in ps:
            assert inds[name][p] == pytest.approx(src[p], rel=1e-6)


def test_financials_match_source_and_no_double_count():
    v = OUT['views']['all']
    assert set(v['fin_tickers']) == {'SAB', 'BHN'}
    P = FIN['periods']
    q = '2026Q3'
    i = P.index(q)
    rev = FIN['data']['SAB']['revenue'][i] + FIN['data']['BHN']['revenue'][i]
    row = next(r for r in v['fin'] if r['q'] == q)
    assert row['revenue'] == pytest.approx(rev / 1e9 if rev > 1e7 else rev, rel=1e-3)
    assert row['known'] and row['known'] > '2026-09-30'


def test_validation_honest():
    for it in OUT['validation']['items']:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['verdict'] == 'supported':
            assert it['n'] >= 16 and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0
