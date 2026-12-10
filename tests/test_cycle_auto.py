"""Tests dữ liệu Chu kỳ ngành Ô tô - Xe máy. Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_auto.py"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_engine as ce  # noqa: E402
import sector_cycle_build as B  # noqa: E402

OUT = json.loads((ROOT / 'data/cycle/auto.json').read_text(encoding='utf-8'))
SALES = json.loads((ROOT / 'data/auto-sales.json').read_text(encoding='utf-8'))
FIN = json.loads((ROOT / 'data/auto-financials.json').read_text(encoding='utf-8'))
V = OUT['views']['all']
IND = {i['id']: i for i in OUT['indicators']}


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
    assert OUT['schema'] == 'sector-cycle/1' and OUT['key'] == 'auto' and OUT['page'] == 'O-to-xe-may'
    assert OUT['mode'] == 'cycle' and OUT['meta']['mode_reason']
    assert OUT['view_order'] == ['all'] and 'all' in OUT['views']
    assert 4 <= len(OUT['indicators']) <= 8
    assert [d['stage'] for d in OUT['drivers']] == ['economic', 'volume', 'price', 'cost', 'margin', 'earnings']
    assert B.check_output(OUT) == []


def test_no_nan_inf():
    for p, x in walk(OUT):
        if isinstance(x, float):
            assert math.isfinite(x), p


def test_view_keys_for_ui():
    for k in ('label', 'tickers', 'fin_tickers', 'fin_excluded', 'op', 'fin', 'basket', 'rebalance', 'events', 'no_phase'):
        assert k in V, k
    assert V['op']['rows'] and V['fin'] and V['basket']
    assert set(V['tickers']) == {'HAX', 'SVC', 'CTF', 'TMT', 'VEA'}
    assert V['op']['id'] == 'auto_vama_ckd' and 'VinFast' in V['op']['note'] and 'VinFast' in V['op']['scope'] + V['op']['note']
    for e in V['events']:
        for k in ('type', 'signal_known', 'A', 'B'):
            assert k in e


def test_no_lookahead_op():
    for row in V['op']['rows']:
        if row['g3'] is None:
            continue
        assert row['known'] and row['known'] > ce.month_end(row['p']), row['p']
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
    assert {it['indicator'] for it in items} <= set(IND)
    # lãi suất (30 tháng) và tín dụng (40 tháng) quá ngắn: không thể có kết luận
    assert all(it['verdict'] == 'insufficient' for it in items if it['indicator'] in ('auto_deposit_rate_12m', 'auto_credit_total'))


def test_policy_not_in_op_or_indicators_but_flagged():
    assert 'auto_regfee_cut' not in IND
    rows = {r['p']: r for r in V['op']['rows']}
    for p in ('2020-09', '2022-02', '2023-10', '2024-10'):
        assert rows[p]['v'] is not None and rows[p]['flag'] and 'lệ phí trước bạ' in rows[p]['flag'], p
    for p in ('2019-06', '2021-06', '2023-05', '2025-06'):
        assert rows[p]['flag'] is None, p


def test_vama_total_no_yoy_across_scope_break():
    rows = {r['p']: r for r in IND['auto_vama_total']['rows']}
    assert min(rows) >= '2018-01' and max(rows) == '2025-03'  # không có số 2025-04+ (khác phạm vi) và không có 2015-2017
    assert rows['2025-03']['flag'] and 'phạm vi' in rows['2025-03']['flag']


def test_gaps_not_interpolated():
    op = {r['p']: r for r in V['op']['rows']}
    for p in ('2015-08', '2017-10', '2018-08', '2019-04', '2020-06', '2023-02'):
        assert op[p]['v'] is None and op[p]['g3'] is None, p
    # tháng g3 phụ thuộc cửa sổ chứa tháng khuyết cũng phải trống
    assert op['2023-04']['g3'] is None and op['2024-04']['g3'] is None


def test_main_values_match_source():
    ckd = SALES['vama']['ckd']
    op = {r['p']: r['v'] for r in V['op']['rows'] if r['v'] is not None}
    for p in ('2014-02', '2019-12', '2022-12', '2024-10', '2026-10'):
        assert p in ckd and abs(op[p] - ckd[p]) < 1e-6, p
    assert set(op) == set(ckd)
    tot = SALES['vama']['reported']
    t = {x['p']: x['v'] for x in IND['auto_vama_total']['rows']}
    for p in ('2018-01', '2021-08', '2025-03'):
        assert abs(t[p] - tot[p]) < 1e-6, p


def test_fin_matches_source_financials():
    i = FIN['periods'].index('2026Q3')
    row = next(r for r in V['fin'] if r['q'] == '2026Q3')
    rev = sum(FIN['data'][t]['revenue'][i] for t in V['fin_tickers'])
    npat = sum(FIN['data'][t]['npat_parent'][i] for t in V['fin_tickers'])
    assert abs(row['revenue'] - rev) < 0.5
    assert abs(row['npat'] - npat) < 0.5
    assert {c['ticker'] for c in FIN['companies']} == {'HAX', 'SVC', 'CTF', 'TMT', 'VEA'}


def test_scope_notes_present():
    txt = ' '.join(OUT['data_quality']['notes'] + OUT['meta']['notes'])
    for s in ('VinFast', 'HAX', '2025-04', '2017-01', 'lệ phí trước bạ'):
        assert s in txt, s


def test_asof_and_phase_valid():
    assert OUT['asof']['fin'] == '2026Q3' and OUT['asof']['op']['all'] == '2026-10'
    allowed = {'recovery', 'expansion', 'slowdown', 'contraction', 'unclear', 'stable'}
    assert {r['phase'] for r in V['op']['rows']} <= allowed


def test_research_honest_if_present():
    f = ROOT / 'data/cycle/auto-research.json'
    if not f.exists():
        return
    R = json.loads(f.read_text(encoding='utf-8'))
    for p, x in walk(R):
        if isinstance(x, float):
            assert math.isfinite(x), p
    for vk, vv in R['phase_backtest']['views'].items():
        for dim in vv['dims'].values():
            for st in dim['states'].values():
                for c in st['by_horizon'].values():
                    for cell in (c['ew'], c['liq']):
                        if cell and cell['verdict'] == 'insufficient':
                            assert cell['mean_excess'] is None and cell['win_rel'] is None
