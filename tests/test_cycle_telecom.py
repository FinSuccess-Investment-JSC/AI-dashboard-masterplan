"""Kiểm thử dữ liệu Chu kỳ ngành Viễn thông (data/cycle/telecom.json, chế độ momentum). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_telecom.py"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data/cycle/telecom.json').read_text(encoding='utf-8'))
R = json.loads((ROOT / 'data/cycle/telecom-research.json').read_text(encoding='utf-8'))
SER = ROOT / 'data/raw/cycle/telecom/series'
FIN = json.loads((ROOT / 'data/telecom-financials.json').read_text(encoding='utf-8'))
V = D['views']['all']


def raw(name):
    return {x['p']: x for x in json.loads((SER / f'{name}.json').read_text(encoding='utf-8'))['rows']}


def qend(q):
    return f'{q[:4]}-{int(q[5]) * 3:02d}'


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
    for k in ['schema', 'key', 'page', 'label', 'benchmark', 'mode', 'built_at', 'config', 'phases', 'vn_index', 'views', 'view_order',
              'indicators', 'drivers', 'validation', 'data_quality', 'weekly_prices', 'ticker_group', 'dividends', 'asof', 'meta']:
        assert k in D, k
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'telecom' and D['page'] == 'Vien-thong' and D['mode'] == 'momentum'
    assert D['meta']['mode_reason'] and D['meta']['momentum_labels'] and D['view_order'] == ['all']
    assert V['tickers'] == ['FOX', 'CTR', 'VGI'] and V['no_phase'] and V['no_phase_reason'] and V['events'] == []
    assert V['op']['rows'] and V['fin'] and V['basket']
    for k in ('q', 'revenue', 'gross', 'npat', 'gm', 'rev_yoy', 'npat_yoy', 'known'):
        assert k in V['fin'][-1]
    for k in ('p', 'v', 'sum3', 'g3', 'g1', 'd', 'phase', 'regime', 'signal', 'known', 'momentum', 'momentum_label'):
        assert k in V['op']['rows'][-1]
    assert all(r['phase'] is None and r['regime'] is None for r in V['op']['rows'])
    assert {'revenue_yoy', 'npat_yoy', 'gm_chg'} <= set(D['validation']['targets'])
    assert [d['stage'] for d in D['drivers']] == ['economic', 'volume', 'cost', 'margin', 'earnings']


def test_no_nan_inf():
    for doc in (D, R):
        for x in walk(doc):
            if isinstance(x, float):
                assert math.isfinite(x)


def test_no_lookahead_and_known():
    for r in V['op']['rows']:
        if r['sum3'] is not None:
            assert r['known'] and r['known'][:7] > r['p']
    for ind in D['indicators']:
        for r in ind['rows']:
            if r['v'] is not None:
                assert r['known'] and r['known'][:7] >= r['p'], (ind['id'], r['p'])
    for r in V['fin']:
        if r['known']:
            assert r['known'] > qend(r['q'])


def test_indicators_documented():
    assert 4 <= len(D['indicators']) <= 8
    for i in D['indicators']:
        assert i['source'] and i['unit'] and i['role'] in ('leading', 'coincident', 'lagging') and i['rows'], i['id']
        assert i['status'] in ('actual', 'partial', 'proxy') and i['known_lag_days'] is not None
        if i['status'] == 'proxy':
            assert i.get('formula')
        its = [x for x in D['validation']['items'] if x['indicator'] == i['id'] and x['verdict'] == 'supported']
        if i['role'] == 'leading' and its:
            assert any(x['lag_m'] > 0 for x in its), i['id']
    assert not any(i['id'].startswith('core3') for i in D['indicators'])  # đồng nhất thức với doanh thu rổ
    assert V['op']['unit'] and 'chia đều' in V['op']['note']


def test_op_matches_source():
    fox, ctr = raw('fox_rev'), raw('ctr_rev')
    rows = {r['p']: r for r in V['op']['rows']}
    for q in ('2018Q1', '2021Q4', '2024Q2', '2025Q3', '2026Q3'):
        exp = (fox[q]['v'] + ctr[q]['v']) / 3
        for k in (-2, -1, 0):
            p = f"{q[:4]}-{int(q[5]) * 3 + k:02d}"
            assert abs(rows[p]['v'] - exp) < 1e-3, p
    # g3 tại tháng cuối quý = tăng trưởng doanh thu quý so cùng quý năm trước
    for q, q0 in (('2026Q3', '2025Q3'), ('2024Q2', '2023Q2')):
        g = (fox[q]['v'] + ctr[q]['v']) / (fox[q0]['v'] + ctr[q0]['v']) - 1
        assert abs(rows[qend(q)]['g3'] - g) < 1e-3
    assert rows['2026-08']['flag'] and 'Giữa quý' in rows['2026-08']['flag']
    assert 'Covid' in rows['2020-04']['flag']  # giữ số thật, chỉ gắn cờ
    assert rows['2020-04']['v'] is not None


def test_indicators_match_source():
    for iid, src in (('fox_rev_yoy', 'fox_rev'), ('ctr_rev_yoy', 'ctr_rev'), ('fox_capex', 'fox_capex'), ('fox_gm', 'fox_gm')):
        s = {qend(p): x for p, x in raw(src).items() if x['v'] is not None}
        ind = next(i for i in D['indicators'] if i['id'] == iid)
        got = {r['p']: r['v'] for r in ind['rows'] if r['v'] is not None}
        assert set(got) == set(s), iid
        for p, v in got.items():
            assert abs(v - s[p]['v']) < 1e-3 * max(1, abs(s[p]['v'])), (iid, p)
    # số gốc từ BCTC
    P = FIN['periods']
    assert abs(raw('fox_rev')['2026Q3']['v'] - FIN['data']['FOX']['revenue'][P.index('2026Q3')]) < 1e-3
    assert abs(raw('ctr_rev')['2024Q2']['v'] - FIN['data']['CTR']['revenue'][P.index('2024Q2')]) < 1e-3
    nso = next(i for i in D['indicators'] if i['id'] == 'nso_rev_yoy')
    assert [r['p'] for r in nso['rows']] == ['2025-03', '2025-09', '2025-12', '2026-03', '2026-06', '2026-09']  # thiếu 2025Q2: không nội suy
    assert [r['v'] for r in nso['rows']] == [5.1, 6.5, 6.7, 6.3, 7.1, 8.0]


def test_fin_matches_source():
    fq = {r['q']: r for r in V['fin']}
    P = FIN['periods']
    assert V['fin_tickers'] == ['FOX', 'CTR', 'VGI'] and V['fin_excluded'] == []
    for q in ('2019Q2', '2023Q4', '2026Q3'):
        i = P.index(q)
        rev = sum(FIN['data'][t]['revenue'][i] for t in V['fin_tickers'])
        assert abs(fq[q]['revenue'] - rev) < 0.15, q


def test_validation_honest():
    items = D['validation']['items']
    assert items
    for it in items:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['verdict'] == 'insufficient':
            assert it['n'] < 16 or it['corr'] is None
        if it['verdict'] == 'supported':
            assert it['n'] >= 16 and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0 and it['direction_ok'] is not False
    for i in ('nso_rev_yoy', 'mob_bb'):
        assert all(x['verdict'] == 'insufficient' for x in items if x['indicator'] == i)


def test_research_momentum():
    pb = R['phase_backtest']
    assert pb['views']['all']['no_phase'] is True
    assert pb['views']['all']['dims'] == {}  # momentum: không backtest theo pha, không win rate
    assert R['survivorship']['rows'] == [] or R['survivorship']['delisted'] == []
