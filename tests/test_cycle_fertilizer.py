"""Test dữ liệu Chu kỳ ngành Phân bón (data/cycle/fertilizer.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_fertilizer.py"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import sector_cycle_build as B  # noqa: E402

D = json.loads((ROOT / 'data/cycle/fertilizer.json').read_text(encoding='utf-8'))
RAW = ROOT / 'data/raw/cycle/fertilizer/series'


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
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'fertilizer' and D['page'] == 'Phan-bon'
    assert D['mode'] == 'cycle' and D['meta']['mode_reason']
    assert D['view_order'] == ['all', 'dam', 'lan']
    assert 4 <= len(D['indicators']) <= 8 and D['drivers']
    for vk in D['view_order']:
        v = D['views'][vk]
        for k in ('label', 'tickers', 'fin_tickers', 'op', 'fin', 'basket', 'rebalance', 'events', 'no_phase'):
            assert k in v
        assert v['op']['rows'] and v['fin']
    assert set(D['views']['dam']['tickers']) == {'DPM', 'DCM', 'DHB'}
    assert set(D['views']['lan']['tickers']) == {'DDV', 'LAS', 'VAF', 'NFC', 'BFC', 'SFG'}
    assert len(D['views']['all']['tickers']) == 9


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
                assert x['known'], (i['id'], x['p'])
                assert x['known'][:7] >= x['p'], (i['id'], x['p'])  # công bố không trước kỳ đo


def test_no_lookahead_on_main_series():
    for vk in D['view_order']:
        for x in D['views'][vk]['op']['rows']:
            if x['v'] is not None and x['g3'] is not None:
                assert x['known'] and x['known'] > x['p'] + '-01'
        for e in D['views'][vk]['events']:
            assert e['signal_known'] > e['first_period'] + '-01'
            assert e['A']['date'] == e['signal_known']
    mk = json.loads((ROOT / 'data/raw/cycle/fertilizer/market.json').read_text(encoding='utf-8'))
    assert mk['prices']


def test_incomplete_month_dropped_and_shock_kept():
    z = ind('urea_zce')
    assert '2026-12' not in z and '2026-11' in z  # tháng đang chạy bị loại
    u = ind('urea_wb')
    assert u['2026-04']['v'] == 856.9 and u['2026-06']['v'] == 453.1  # cú sốc 2026 giữ nguyên số thật


def test_spot_check_against_source_files():
    urea, dap, rock, rice, uo = raw('urea_wb'), raw('dap_wb'), raw('phosrock_wb'), raw('rice5_angiang'), raw('urea_output')
    for p in ('2015-01', '2022-04', '2026-11'):
        assert ind('urea_wb')[p]['v'] == round(urea[p]['v'], 4)
    for p in ('2015-01', '2021-12', '2026-11'):
        assert ind('dap_wb')[p]['v'] == round(dap[p]['v'], 4)
    assert abs(ind('dap_spread')['2026-11']['v'] - (dap['2026-11']['v'] - 1.7 * rock['2026-11']['v'])) < 1e-3
    assert ind('rice5')['2026-11']['v'] == 12000.0 and ind('urea_output')['2026-10']['v'] == round(uo['2026-10']['v'], 4)
    # tăng trưởng 3 tháng của urê tính lại từ số gốc
    a = sum(urea[m]['v'] for m in ('2026-08', '2026-09', '2026-10'))
    b = sum(urea[m]['v'] for m in ('2025-08', '2025-09', '2025-10'))
    row = {x['p']: x for x in D['views']['dam']['op']['rows']}['2026-10']
    assert abs(row['g3'] - (a / b - 1)) < 1e-3
    # chỉ số giá: gốc TB 2015-2019 = 100 cho từng nửa
    bu = sum(urea[m]['v'] for m in urea if '2015-01' <= m <= '2019-12') / 60
    bd = sum(dap[m]['v'] for m in dap if '2015-01' <= m <= '2019-12') / 60
    exp = 50 * urea['2026-11']['v'] / bu + 50 * dap['2026-11']['v'] / bd
    assert abs({x['p']: x for x in D['views']['all']['op']['rows']}['2026-11']['v'] - exp) < 1e-2


def test_fin_matches_source():
    fin = json.loads((ROOT / 'data/fertilizer-data.json').read_text(encoding='utf-8'))['fin']
    q = '2026Q3'
    i = fin['periods'].index(q)
    exp = sum(fin['data'][t]['revenue'][i] for t in ('DPM', 'DCM', 'DHB'))
    row = next(r for r in D['views']['dam']['fin'] if r['q'] == q)
    assert abs(row['revenue'] - exp) < 0.2 and row['n'] == 3
    assert D['asof']['fin'] == '2026Q3'
    # DHB 2023Q4 thiếu giá vốn: quý đó chỉ tổng hợp 2 mã, không bịa số
    r4 = next(r for r in D['views']['dam']['fin'] if r['q'] == '2023Q4')
    assert r4['n'] == 2 and r4['n_total'] == 3


def test_validation_honest():
    items = D['validation']['items']
    assert items and all(it['verdict'] in ('supported', 'weak', 'insufficient') for it in items)
    for it in items:
        if it['verdict'] == 'supported':
            assert it['n'] >= D['validation']['method']['min_n'] and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0
    # giá urê không được ghi dẫn dắt: lag tốt nhất của doanh thu <= 2 tháng
    ur = [it for it in items if it['indicator'] == 'urea_wb' and it['target'] == 'revenue_yoy']
    assert ur and all(it['lag_m'] is not None and it['lag_m'] <= 2 for it in ur)


def test_research_file_if_present():
    p = ROOT / 'data/cycle/fertilizer-research.json'
    if not p.exists():
        return
    r = json.loads(p.read_text(encoding='utf-8'))
    assert set(r['views']) == {'all', 'dam', 'lan'}
    vs = r['phase_backtest']['verdict_values']
    for v in r['phase_backtest']['views'].values():
        for dim in v['dims'].values():
            for st in dim['states'].values():
                for hv in st['by_horizon'].values():
                    assert hv['ew']['verdict'] in vs
                    if hv['ew']['verdict'] == 'insufficient':
                        assert hv['ew'].get('mean_excess') is None
