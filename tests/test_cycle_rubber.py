"""Kiểm thử dữ liệu Chu kỳ ngành Cao su (data/cycle/rubber.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_rubber.py"""
import json
import math
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
OUT = json.loads((ROOT / 'data/cycle/rubber.json').read_text(encoding='utf-8'))
SRC = json.loads((ROOT / 'data/rubber-data.json').read_text(encoding='utf-8'))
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


def test_schema_keys():
    assert all(k in OUT for k in REQUIRED)
    assert OUT['schema'] == 'sector-cycle/1' and OUT['key'] == 'rubber' and OUT['page'] == 'Cao-su' and OUT['mode'] == 'cycle'
    assert OUT['meta']['mode_reason']
    assert OUT['view_order'][0] == 'all' and set(OUT['view_order']) == set(OUT['views'])
    for v in OUT['views'].values():
        assert {'op', 'fin', 'tickers', 'fin_tickers', 'events', 'basket'} <= set(v)
        assert v['no_phase'] is False or v['no_phase_reason']
    assert 4 <= len(OUT['indicators']) <= 8
    assert OUT['drivers'] and OUT['validation']['items']


def test_no_nan_inf():
    bad = [x for x in walk(OUT) if isinstance(x, float) and not math.isfinite(x)]
    assert not bad
    assert (ROOT / 'data/cycle/rubber.js').read_text(encoding='utf-8').startswith('window.SECTOR_CYCLE=')


def test_indicators_documented():
    for i in OUT['indicators']:
        assert i['source'] and i['unit'] and i['rows'] and i['status'] in ('actual', 'partial', 'proxy')
        if i['status'] == 'proxy':
            assert i.get('formula')
        assert all(r['known'] for r in i['rows'] if r['v'] is not None), i['id']
        assert OUT['data_quality']['indicators'][i['id']]['n'] > 0


def test_no_lookahead_on_main_series():
    for vk in ('all',):
        rows = OUT['views'][vk]['op']['rows']
        for r in rows:
            if r['v'] is None or r['sum3'] is None:
                continue
            assert r['known'] and r['known'] > r['p'] + '-01'
        for e in OUT['views'][vk]['events']:
            assert e['signal_known'] > e['signal_period'] + '-01'
            if e['A'].get('date'):
                assert e['A']['date'] >= e['signal_known']


def test_tsr20_matches_source():
    recs = {x['date']: x['value'] for x in SRC['series']['wb_tsr20']['records']}
    rows = {r['p']: r for r in OUT['views']['all']['op']['rows']}
    for p in ('2015-01', '2019-06', '2022-03', '2025-08', '2026-11'):
        assert rows[p]['v'] == pytest.approx(recs[p], abs=1e-3)
    s = sum(recs[p] for p in ('2026-09', '2026-10', '2026-11'))
    b = sum(recs[p] for p in ('2025-09', '2025-10', '2025-11'))
    assert rows['2026-11']['g3'] == pytest.approx(s / b - 1, abs=1e-3)


def test_financials_match_source_and_no_double_count():
    fin = SRC['fin']
    P = fin['periods']
    view = OUT['views']['all']
    assert set(view['fin_tickers']) == {'GVR', 'DRI', 'TNC', 'DRG'}
    assert {x['ticker'] for x in view['fin_excluded']} == {'PHR', 'DPR', 'TRC', 'HRC', 'BRR', 'RTB'}
    q = '2026Q3'
    row = next(x for x in view['fin'] if x['q'] == q)
    i = P.index(q)
    assert row['revenue'] == pytest.approx(sum(fin['data'][t]['revenue'][i] for t in view['fin_tickers']), abs=0.2)
    assert row['npat'] == pytest.approx(sum(fin['data'][t]['npat_parent'][i] for t in view['fin_tickers']), abs=0.2)
    tire = next(x for x in OUT['views']['tire']['fin'] if x['q'] == q)
    assert tire['gross'] == pytest.approx(sum(fin['data'][t]['gross'][i] for t in ('DRC', 'CSM', 'SRC')), abs=0.2)


def test_export_series_match_raw():
    raw = json.loads((ROOT / 'data/raw/cycle/rubber/series/vn_rubber_export_qty.json').read_text(encoding='utf-8'))['rows']
    by = {r['p']: r['v'] for r in raw}
    ind = next(i for i in OUT['indicators'] if i['id'] == 'export_qty')
    for r in ind['rows']:
        if r['v'] is not None:
            assert r['v'] == pytest.approx(by[r['p']], abs=1e-3)
    assert by['2019-01'] == pytest.approx(157.41)


def test_validation_honest():
    for it in OUT['validation']['items']:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['n'] < OUT['validation']['method']['min_n']:
            assert it['verdict'] == 'insufficient'
        if it['verdict'] == 'supported':
            assert it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0 and it['direction_ok'] is not False


def test_research_no_fake_stats():
    R = json.loads((ROOT / 'data/cycle/rubber-research.json').read_text(encoding='utf-8'))
    assert R['key'] == 'rubber'
    for vk, v in R['phase_backtest']['views'].items():
        for dim in v['dims'].values():
            for s in dim['states'].values():
                for h in s['by_horizon'].values():
                    for k in ('ew', 'liq'):
                        c = h.get(k)
                        if c and c.get('verdict') == 'insufficient':
                            assert c.get('win_rel') is None
