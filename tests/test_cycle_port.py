"""Test dữ liệu Chu kỳ ngành Cảng biển (data/cycle/port.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_port.py"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data/cycle/port.json').read_text(encoding='utf-8'))
PUB = json.loads((ROOT / 'data/port-public-data.json').read_text(encoding='utf-8'))['blocks']['macro']['series']
FIN = json.loads((ROOT / 'data/port-financials.json').read_text(encoding='utf-8'))


def walk(o):
    if isinstance(o, dict):
        for v in o.values():
            yield from walk(v)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v)
    else:
        yield o


def test_schema_keys():
    for k in ('schema', 'key', 'page', 'label', 'mode', 'config', 'phases', 'views', 'view_order', 'indicators', 'drivers',
              'validation', 'data_quality', 'asof', 'meta', 'weekly_prices', 'vn_index'):
        assert k in D, k
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'port' and D['page'] == 'Cang-bien'
    assert D['mode'] in ('cycle', 'momentum') and D['meta']['mode_reason']
    assert D['view_order'][0] in D['views']
    v = D['views']['all']
    for k in ('op', 'fin', 'events', 'basket', 'tickers', 'fin_tickers'):
        assert k in v, k
    assert len(v['fin_tickers']) >= 3
    assert len(D['drivers']) >= 4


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
    for r in D['views']['all']['op']['rows']:
        if r['g3'] is None:
            assert r['regime'] in (None,) or r['phase'] == 'unclear'
            continue
        assert r['known'] and r['known'] >= r['p'] + '-01'
    for e in D['views']['all']['events']:
        assert e['signal_known'] >= e['signal_period'] + '-01'


def test_validation_honest():
    for it in D['validation']['items']:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['verdict'] == 'supported':
            assert it['n'] >= 16 and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0


def test_op_matches_source():
    """customs_trade = xuất + nhập khẩu trong data/port-public-data.json (kiểm ≥5 tháng)."""
    ex = {r['date'][:7]: r['value'] for r in PUB['exports']['records']}
    im = {r['date'][:7]: r['value'] for r in PUB['imports']['records']}
    rows = {r['p']: r['v'] for r in D['views']['all']['op']['rows']}
    n = 0
    for p in ('2019-06', '2021-03', '2022-10', '2024-05', '2025-09', '2026-10'):
        assert abs(rows[p] - (ex[p] + im[p])) < 1e-3, p
        n += 1
    assert n >= 5


def test_indicator_matches_source():
    ind = {i['id']: {r['p']: r['v'] for r in i['rows']} for i in D['indicators']}
    of = {r['date'][:7]: r['value'] for r in PUB['overseas_freight']['records']}
    for p in ('2019-06', '2022-05', '2024-08', '2026-09'):
        assert abs(ind['overseas_freight'][p] - of[p]) < 1e-3, p


def test_financials_match_series():
    """Doanh thu 7 mã cảng quý 2024Q2 = tổng revenue 7 mã trong port-financials."""
    series = json.loads((ROOT / 'data/raw/cycle/port/series/fin_port7_revenue.json').read_text(encoding='utf-8'))
    got = {r['p']: r['v'] for r in series['rows']}
    i = FIN['periods'].index('2024Q2')
    tot = sum(FIN['data'][t]['revenue'][i] for t in D['views']['all']['fin_tickers'])
    assert abs(got['2024Q2'] - tot) < 0.01
    fin = {r['q']: r for r in D['views']['all']['fin']}
    assert abs(fin['2024Q2']['revenue'] - tot) < 0.5
