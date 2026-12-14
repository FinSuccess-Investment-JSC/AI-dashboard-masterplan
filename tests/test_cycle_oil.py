"""Test dữ liệu Chu kỳ ngành Dầu khí (data/cycle/oil.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_oil.py"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import sector_cycle_build as B  # noqa: E402

D = json.loads((ROOT / 'data/cycle/oil.json').read_text(encoding='utf-8'))
RAW = ROOT / 'data/raw/cycle/oil/series'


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


def test_schema_keys_for_ui():
    assert not [k for k in B.REQUIRED_TOP if k not in D]
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'oil' and D['page'] == 'Dau-khi'
    assert D['mode'] == 'cycle' and D['meta']['mode_reason']
    assert D['view_order'] == ['all', 'upstream', 'downstream']
    assert 4 <= len(D['indicators']) <= 8 and D['drivers']
    for vk in D['view_order']:
        v = D['views'][vk]
        for k in ('label', 'tickers', 'fin_tickers', 'op', 'fin', 'basket', 'rebalance', 'events', 'no_phase'):
            assert k in v
        assert v['op']['rows'] and v['fin']
    assert set(D['views']['upstream']['tickers']) == {'PVS', 'PVD', 'PVB'}
    assert set(D['views']['downstream']['tickers']) == {'BSR', 'PLX', 'OIL', 'PLC', 'PET'}
    assert len(D['views']['all']['tickers']) == 12


def test_no_nan_inf():
    for path, v in walk(D):
        assert not (isinstance(v, float) and (math.isnan(v) or math.isinf(v))), path


def test_indicators_have_source_unit_known():
    for ind in D['indicators']:
        assert ind['source'] and ind['unit'] and ind['role'] in ('leading', 'coincident', 'lagging') and ind['direction'] in (1, -1)
        if ind['status'] == 'proxy':
            assert ind.get('formula'), ind['id']
        for x in ind['rows']:
            if x['v'] is not None:
                assert x['known'], (ind['id'], x['p'])
                assert x['known'][:7] > x['p'] or x['known'][:7] == x['p'], (ind['id'], x['p'])  # công bố không trước kỳ đo


def test_no_lookahead_on_main_series():
    for vk in D['view_order']:
        rows = D['views'][vk]['op']['rows']
        for x in rows:
            if x['v'] is not None and x['g3'] is not None:
                assert x['known'] and x['known'] > x['p'] + '-01'
        for e in D['views'][vk]['events']:
            assert e['signal_known'] > e['first_period'] + '-01'
            assert e['signal_period'] >= e['first_period']
            assert e['A']['date'] == e['signal_known']
    mk = json.loads((ROOT / 'data/raw/cycle/oil/market.json').read_text(encoding='utf-8'))
    assert mk['prices']  # có giá để tính A/B


def test_shock_flagged_not_removed():
    b = {x['p']: x for x in next(i for i in D['indicators'] if i['id'] == 'brent_usd')['rows']}
    # Brent = EIA bình quân tháng (bản thắng theo DECISIONS 3); Pink Sheet 125,0/95,3/23,3 (4/2020) giữ làm đối chiếu
    assert b['2026-10']['v'] == 123.927 and b['2026-11']['v'] == 95.662 and b['2020-04']['v'] == 18.378
    assert b['2026-10']['flag'] and 'Hormuz' in b['2026-10']['flag'] and b['2020-04']['flag']
    ops = {x['p']: x for x in D['views']['all']['op']['rows']}
    assert ops['2026-10']['v'] == 123.927 and ops['2026-10']['flag']


def test_spot_check_against_source_files():
    brent, rigs, crack, crude = raw('brent_usd'), raw('us_oil_rigs'), raw('sg_crack_usd'), raw('vn_crude_output')
    ind = {i['id']: {x['p']: x['v'] for x in i['rows']} for i in D['indicators']}
    for p in ('2015-01', '2020-04', '2022-06', '2026-03', '2026-10'):
        assert ind['brent_usd'][p] == round(brent[p]['v'], 4)
    for p in ('2015-01', '2020-08', '2026-10'):
        assert ind['us_oil_rigs'][p] == rigs[p]['v']
    for p in ('2015-01', '2026-04'):
        assert abs(ind['sg_crack'][p] - crack[p]['v']) < 1e-3
    assert ind['vn_crude_output']['2015-07'] == round(crude['2015-07']['v'], 4)
    # nguồn gốc ngoài chuỗi scout: Brent 2026-10 = 125,0 trong data/oil-crude (Pink Sheet) nếu có
    up = {x['p']: x for x in D['views']['upstream']['op']['rows']}
    assert up['2026-10']['v'] == 460.0 and up['2026-09']['v'] == 452.0
    # tăng trưởng 3 tháng của Brent tính lại từ số gốc
    a = sum(brent[m]['v'] for m in ('2026-08', '2026-09', '2026-10'))
    b = sum(brent[m]['v'] for m in ('2025-08', '2025-09', '2025-10'))
    row = {x['p']: x for x in D['views']['all']['op']['rows']}['2026-10']
    assert abs(row['g3'] - (a / b - 1)) < 1e-3


def test_fin_matches_source():
    fin = json.loads((ROOT / 'data/oil-financials.json').read_text(encoding='utf-8'))
    q = '2026Q3'
    i = fin['periods'].index(q)
    exp = sum(fin['data'][t]['revenue'][i] for t in ('PVS', 'PVD', 'PVB'))
    row = next(r for r in D['views']['upstream']['fin'] if r['q'] == q)
    assert abs(row['revenue'] - exp) < 0.2
    assert D['asof']['fin'] == '2026Q3'
    ex = {e['ticker'] for e in D['views']['all']['fin_excluded']}
    assert ex == {'CNG', 'PVP', 'PLC'}  # không tính trùng công ty con


def test_validation_honest():
    items = D['validation']['items']
    assert items and all(it['verdict'] in ('supported', 'weak', 'insufficient') for it in items)
    for it in items:
        if it['verdict'] == 'supported':
            assert it['n'] >= D['validation']['method']['min_n'] and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0
    # Brent không được gắn nhãn dẫn dắt nếu kiểm định cho lag 0 ở mọi view: ghi nhận để UI không tô đẹp
    br = [it for it in items if it['indicator'] == 'brent_usd' and it['target'] == 'revenue_yoy']
    assert br and all(it['lag_m'] is not None for it in br)


def test_research_file_if_present():
    p = ROOT / 'data/cycle/oil-research.json'
    if not p.exists():
        return
    r = json.loads(p.read_text(encoding='utf-8'))
    assert set(r['views']) == {'all', 'upstream', 'downstream'}
    vs = r['phase_backtest']['verdict_values']
    for vk, v in r['phase_backtest']['views'].items():
        for dim in v['dims'].values():
            for st in dim['states'].values():
                for hv in st['by_horizon'].values():
                    assert hv['ew']['verdict'] in vs
                    if hv['ew']['verdict'] == 'insufficient':
                        assert hv['ew'].get('mean_excess') is None
