"""Tests dữ liệu Chu kỳ ngành Hàng không. Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_aviation.py"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_engine as ce  # noqa: E402
import sector_cycle_build as B  # noqa: E402

OUT = json.loads((ROOT / 'data/cycle/aviation.json').read_text(encoding='utf-8'))
RAW = json.loads((ROOT / 'data/aviation-data.json').read_text(encoding='utf-8'))['blocks']['macro']['series']
FIN = json.loads((ROOT / 'data/aviation-financials.json').read_text(encoding='utf-8'))
V = OUT['views']['all']


def walk(x, path=''):
    if isinstance(x, dict):
        for k, v in x.items():
            yield from walk(v, f'{path}.{k}')
    elif isinstance(x, list):
        for i, v in enumerate(x):
            yield from walk(v, f'{path}[{i}]')
    else:
        yield path, x


def test_schema_top_keys():
    for k in B.REQUIRED_TOP:
        assert k in OUT, k
    assert OUT['schema'] == 'sector-cycle/1' and OUT['key'] == 'aviation' and OUT['page'] == 'Hang-khong'
    assert OUT['mode'] == 'cycle' and OUT['meta']['mode_reason']
    assert OUT['view_order'] == ['all'] and 'all' in OUT['views']
    assert 4 <= len(OUT['indicators']) <= 8
    assert OUT['drivers'] and [d['stage'] for d in OUT['drivers']] == ['economic', 'volume', 'cost', 'margin', 'earnings']
    assert B.check_output(OUT) == []


def test_no_nan_inf():
    for p, x in walk(OUT):
        if isinstance(x, float):
            assert math.isfinite(x), p


def test_view_keys_for_ui():
    for k in ('label', 'tickers', 'fin_tickers', 'fin_excluded', 'op', 'fin', 'basket', 'rebalance', 'events', 'no_phase'):
        assert k in V, k
    assert V['op']['rows'] and V['fin'] and V['basket']
    assert set(V['fin_tickers']) == {'HVN', 'VJC', 'ACV', 'SCS', 'SGN', 'AST', 'SAS'}
    assert V['fin_excluded'] == [{'ticker': 'NCT', 'parent': 'HVN'}]
    for e in V['events']:
        for k in ('type', 'signal_known', 'A', 'B'):
            assert k in e


def test_no_lookahead_op():
    for row in V['op']['rows']:
        if row['g3'] is None:
            continue
        assert row['known'], row['p']
        # chỉ biết sau khi tháng kết thúc
        assert row['known'] > ce.month_end(row['p']), row['p']
    for e in V['events']:
        assert e['signal_known'] > ce.month_end(e['signal_period'])
        assert e['A']['date'] == e['signal_known']


def test_indicators_have_provenance_and_known():
    for ind in OUT['indicators']:
        assert ind['source'] and ind['unit'] and ind['role'] in ('leading', 'coincident', 'lagging') and ind['direction'] in (1, -1)
        assert ind['status'] in ('actual', 'partial', 'proxy')
        if ind['status'] == 'proxy':
            assert ind['formula']
        for r in ind['rows']:
            if r['v'] is not None:
                assert r['known'], (ind['id'], r['p'])
                assert r['known'] > ce.month_end(r['p']) or r['known'] >= r['p'] + '-01'


def test_validation_items_honest():
    items = OUT['validation']['items']
    assert items
    for it in items:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['n'] < OUT['validation']['method'].get('min_n', 16):
            assert it['verdict'] == 'insufficient', it
    ids = {i['id'] for i in OUT['indicators']}
    assert {it['indicator'] for it in items} <= ids
    # tỷ giá chỉ có 23 tháng: không thể có kết luận
    assert all(it['verdict'] == 'insufficient' for it in items if it['indicator'] == 'usdvnd_sbv')


def test_covid_regime_flagged_not_deleted():
    rows = {r['p']: r for r in V['op']['rows']}
    for p in ('2020-04', '2021-07', '2022-03'):
        assert rows[p]['v'] is not None and rows[p]['flag'] and 'Covid' in rows[p]['flag'], p
    assert rows['2022-09']['flag'] and rows['2023-03']['flag']
    assert rows['2023-06']['flag'] is None and rows['2019-06']['flag'] is None
    cfg = B.load_config('aviation')
    assert cfg['regime_flags']['covid_shock']['exclude_from_backtest'] is True


def test_air_pax_2022_09_10_not_duplicate():
    r = {x['date'][:7]: x['value'] for x in RAW['air_pax']['records']}
    assert r['2022-09'] != r['2022-10'] and round(r['2022-09']) == round(r['2022-10']) == 4024
    ind = next(i for i in OUT['indicators'] if i['id'] == 'air_pax')
    got = {x['p']: x['v'] for x in ind['rows']}
    assert abs(got['2022-09'] - 4023.5385) < 1e-3 and abs(got['2022-10'] - 4024.2525) < 1e-3


def test_main_values_match_source():
    paxkm = {x['date'][:7]: x['value'] for x in RAW['air_paxkm']['records']}
    op = {x['p']: x['v'] for x in V['op']['rows']}
    checks = ['2018-01', '2019-12', '2022-09', '2024-06', '2026-11']
    for p in checks:
        assert abs(op[p] - paxkm[p]) < 1e-3, p
    assert '2020-02' not in {k for k, v in op.items() if v is not None}  # điểm âm lỗi nguồn bị bỏ
    pax = {x['date'][:7]: x['value'] for x in RAW['air_pax']['records']}
    ind = {i['id']: {x['p']: x['v'] for x in i['rows']} for i in OUT['indicators']}
    for p in ('2019-12', '2023-07', '2026-11'):
        assert abs(ind['air_pax'][p] - pax[p]) < 1e-3
    vis = {x['date'][:7]: x['value'] for x in RAW['visitors_air']['records']}
    assert abs(ind['visitors_air']['2026-11'] - vis['2026-11']) < 1e-3 or abs(ind['visitors_air']['2026-11'] - vis['2026-11'] * 1000) < 1


def test_fin_matches_source_financials():
    i = FIN['periods'].index('2026Q3')
    row = next(r for r in V['fin'] if r['q'] == '2026Q3')
    rev = sum(FIN['data'][t]['revenue'][i] for t in V['fin_tickers'])
    npat = sum(FIN['data'][t]['npat_parent'][i] for t in V['fin_tickers'])
    assert abs(row['revenue'] - rev) < 0.5
    assert abs(row['npat'] - npat) < 0.5


def test_asof_and_phase_valid():
    assert OUT['asof']['fin'] == '2026Q3' and OUT['asof']['op']['all'] == '2026-11'
    allowed = {'recovery', 'expansion', 'slowdown', 'contraction', 'unclear'}
    assert {r['phase'] for r in V['op']['rows']} <= allowed
