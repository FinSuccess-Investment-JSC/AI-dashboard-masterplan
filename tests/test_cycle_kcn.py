"""Test dữ liệu Chu kỳ ngành BĐS KCN (data/cycle/kcn.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_kcn.py"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data/cycle/kcn.json').read_text(encoding='utf-8'))
FIN = json.loads((ROOT / 'data/kcn-financials.json').read_text(encoding='utf-8'))
SER = ROOT / 'data/raw/cycle/kcn/series'
PURE = {'KBC', 'IDC', 'SZC', 'SIP', 'LHG', 'NTC', 'D2D', 'TIP'}
REF = {'BCM', 'VGC'}


def series(name):
    return {r['p']: r for r in json.loads((SER / f'{name}.json').read_text(encoding='utf-8'))['rows']}


def walk(o):
    if isinstance(o, dict):
        for v in o.values():
            yield from walk(v)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v)
    else:
        yield o


def ind(i):
    return {r['p']: r for r in next(x for x in D['indicators'] if x['id'] == i)['rows']}


def test_schema_keys():
    for k in ('schema', 'key', 'page', 'label', 'mode', 'config', 'phases', 'views', 'view_order', 'indicators', 'drivers',
              'validation', 'data_quality', 'asof', 'meta', 'weekly_prices', 'vn_index'):
        assert k in D, k
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'kcn' and D['page'] == 'Bat-dong-san-KCN'
    assert D['mode'] == 'cycle' and D['meta']['mode_reason']
    assert D['view_order'] == ['all', 'ref']
    for vk in D['view_order']:
        v = D['views'][vk]
        for k in ('op', 'fin', 'events', 'basket', 'tickers', 'fin_tickers'):
            assert k in v, (vk, k)
    assert set(D['views']['all']['tickers']) == PURE and set(D['views']['ref']['tickers']) == REF
    assert D['views']['ref']['no_phase'] and not D['views']['ref']['events'] and D['views']['ref']['no_phase_reason']
    assert len(D['drivers']) >= 4
    assert not ({'PHR', 'GVR', 'DPR', 'SNZ', 'SZL', 'TID'} & set(D['weekly_prices']))


def test_no_nan_inf():
    for x in walk(D):
        if isinstance(x, float):
            assert math.isfinite(x)


def test_indicator_metadata():
    assert 4 <= len(D['indicators']) <= 8
    for i in D['indicators']:
        assert i['source'] and i['unit'] and i['role'] in ('leading', 'coincident', 'lagging') and i['direction'] in (1, -1)
        assert i['rows'] and all('known' in r for r in i['rows'])
        if i['status'] == 'proxy' or i['id'] in ('fdi_registered_ttm', 'kcn_absorption_ttm'):
            assert i.get('formula')
        for r in i['rows']:
            if r['v'] is not None:
                assert r['known'] and r['known'] > r['p'] + '-01', (i['id'], r['p'])


def test_no_lookahead():
    for vk, v in D['views'].items():
        for r in v['op']['rows']:
            if r['g3'] is not None:
                assert r['known'] and r['known'] >= r['p'] + '-01'
        for e in v['events']:
            assert e['signal_known'] >= e['signal_period'] + '-01'
    # z-score/percentile chỉ dùng dữ liệu đến t: cắt chuỗi tại t không đổi giá trị t
    import sys
    sys.path.insert(0, str(ROOT / 'scripts'))
    import cycle_adapters as A
    rows = [{'p': p, 'v': r['v']} for p, r in sorted(series('fdi_realized_m').items())]
    full = A.rolling_z(rows)
    cut = A.rolling_z(rows[:100])
    assert abs(full[rows[99]['p']] - cut[rows[99]['p']]) < 1e-12


def test_validation_honest():
    assert D['validation']['items']
    for it in D['validation']['items']:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['verdict'] == 'supported':
            assert it['n'] >= 16 and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0
        if it['n'] < 16:
            assert it['verdict'] == 'insufficient'
    # hấp thụ CBRE chỉ có 12 quý có tăng trưởng 4 quý: luôn chưa đủ bằng chứng
    assert all(it['verdict'] == 'insufficient' for it in D['validation']['items'] if it['indicator'] == 'kcn_absorption_ttm')


def test_op_is_geometric_mean_of_sources():
    a, b = series('fdi_realized_m'), series('fdi_mach_import_fdi_m')
    rows = {r['p']: r for r in D['views']['all']['op']['rows']}
    for p in ('2016-03', '2020-04', '2022-10', '2024-05', '2025-09', '2026-10'):
        assert abs(rows[p]['v'] - math.sqrt(a[p]['v'] * b[p]['v'])) < 1e-2, p
    assert rows['2026-10']['v'] is not None and D['asof']['op']['all'] == '2026-10'
    assert rows['2020-04']['flag'] and rows['2021-08']['flag']  # cờ Covid, số vẫn giữ
    assert rows['2026-11']['v'] is None if '2026-11' in rows else True


def test_indicators_match_source():
    r = series('fdi_realized_m')
    for p in ('2015-01', '2020-06', '2024-12', '2026-11'):
        assert abs(ind('fdi_realized')[p]['v'] - r[p]['v']) < 1e-3, p
    reg = series('fdi_registered_m')
    ps = sorted(reg)
    for p in ('2016-12', '2021-06', '2026-11'):
        i = ps.index(p)
        assert abs(ind('fdi_registered_ttm')[p]['v'] - sum(reg[q]['v'] for q in ps[i - 11:i + 1])) < 1e-2, p
    pm, ii = series('pmi_mfg_m'), series('iip_mfg_yoy_m')
    assert abs(ind('pmi_mfg')['2023-05']['v'] - pm['2023-05']['v']) < 1e-6
    assert abs(ind('iip_mfg')['2026-11']['v'] - ii['2026-11']['v']) < 1e-6
    n, s = series('kcn_absorption_north_q'), series('kcn_absorption_south_q')
    ab = ind('kcn_absorption_ttm')['2026-09']['v']
    qs = ['2025Q4', '2026Q1', '2026Q2', '2026Q3']
    assert abs(ab - sum(n[q]['v'] + s[q]['v'] for q in qs)) < 1e-6


def test_fin_is_ttm_of_source():
    P = FIN['periods']
    fin = {r['q']: r for r in D['views']['all']['fin']}
    for q in ('2021Q3', '2023Q4', '2026Q3'):
        i = P.index(q)
        tot = sum(sum(FIN['data'][t]['revenue'][j] for j in range(i - 3, i + 1)) for t in PURE)
        assert abs(fin[q]['revenue'] - tot) < 1.0, q
    assert D['views']['all']['fin'][0]['revenue'] is None  # chưa đủ 4 quý
    assert any(r.get('rev_yoy') is not None for r in D['views']['all']['fin'])
    assert D['views']['all']['fin_tickers'] and set(D['views']['all']['fin_tickers']) == PURE


def test_research_if_present():
    p = ROOT / 'data/cycle/kcn-research.json'
    if not p.exists():
        return
    R = json.loads(p.read_text(encoding='utf-8'))
    assert R['key'] == 'kcn'
    for x in walk(R):
        if isinstance(x, float):
            assert math.isfinite(x)
    for v in R['phase_backtest']['views'].values():
        for dim in v.get('dims', {}).values():
            for s in dim['states'].values():
                for c in s['by_horizon'].values():
                    if c['verdict'] == 'insufficient':
                        assert c['ew'].get('win_rel') is None
