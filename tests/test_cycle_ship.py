"""Test dữ liệu Chu kỳ ngành Vận tải biển (data/cycle/ship.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_ship.py"""
import json
import math
import statistics as st
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data/cycle/ship.json').read_text(encoding='utf-8'))
SER = ROOT / 'data/raw/cycle/ship/series'
FIN = json.loads((ROOT / 'data/ship-financials.json').read_text(encoding='utf-8'))


def ser(sid):
    return json.loads((SER / f'{sid}.json').read_text(encoding='utf-8'))['rows']


def walk(o):
    if isinstance(o, dict):
        for v in o.values():
            yield from walk(v)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v)
    else:
        yield o


def month_mean(sid, p):
    xs = [x['v'] for x in ser(sid) if x['p'][:7] == p]
    return st.mean(xs)


def test_schema_keys():
    for k in ('schema', 'key', 'page', 'label', 'mode', 'config', 'phases', 'views', 'view_order', 'indicators', 'drivers',
              'validation', 'data_quality', 'asof', 'meta', 'weekly_prices', 'vn_index'):
        assert k in D, k
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'ship' and D['page'] == 'Van-tai-bien'
    assert D['mode'] == 'cycle' and D['meta']['mode_reason']
    assert D['view_order'] == ['all', 'tanker']
    for vk in D['view_order']:
        v = D['views'][vk]
        for k in ('op', 'fin', 'events', 'basket', 'tickers', 'fin_tickers'):
            assert k in v, k
        assert len(v['fin_tickers']) >= 3
    assert 'PVP' not in D['views']['tanker']['fin_tickers'] and 'PVP' not in D['views']['all']['fin_tickers']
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


def test_no_lookahead():
    for vk, v in D['views'].items():
        for r in v['op']['rows']:
            if r['g3'] is not None:
                assert r['known'] and r['known'] >= r['p'] + '-01'
        for e in v['events']:
            assert e['signal_known'] >= e['signal_period'] + '-01'


def test_hormuz_flagged_not_removed():
    rows = {r['p']: r for r in D['views']['tanker']['op']['rows']}
    for p in ('2026-03', '2026-06', '2026-10'):
        assert rows[p]['v'] is not None and rows[p]['flag'] and 'Hormuz' in rows[p]['flag']
    assert rows['2026-02']['flag'] is None


def test_validation_honest():
    for it in D['validation']['items']:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['verdict'] == 'supported':
            assert it['n'] >= 16 and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0


def test_op_matches_source():
    """tanker_rates = trung bình tháng BDTI + BCTI; bdi = trung bình tháng BDI (đọc lại từ chuỗi thô)."""
    tk = {r['p']: r['v'] for r in D['views']['tanker']['op']['rows']}
    bd = {r['p']: r['v'] for r in D['views']['all']['op']['rows']}
    for p in ('2016-05', '2019-10', '2021-03', '2023-08', '2026-03', '2026-10'):
        assert abs(tk[p] - (month_mean('bdti', p) + month_mean('bcti', p))) < 1e-2, p
        assert abs(bd[p] - month_mean('bdi', p)) < 1e-2, p


def test_indicator_rows_match_source():
    by = {i['id']: {r['p']: r['v'] for r in i['rows']} for i in D['indicators']}
    for x in ser('pw_hormuz_tanker_dwt'):
        if x['p'] in ('2019-01', '2025-12', '2026-03', '2026-11'):
            assert by['pw_hormuz_tanker'][x['p']] == x['v']
    for x in ser('vn_overseas_freight'):
        if x['p'] in ('2018-05', '2022-06', '2026-11'):
            assert abs(by['vn_overseas_freight'][x['p']] - x['v']) < 1e-3
    assert abs(by['bsi']['2024-06'] - month_mean('bsi', '2024-06')) < 1e-2


def test_fin_matches_source():
    """Quý cuối view Tàu dầu: doanh thu = tổng PVT+VTO+VIP+GSP (đã loại PVP) trong data/ship-financials.json."""
    q = '2026Q3'
    i = FIN['periods'].index(q)
    exp = sum(FIN['data'][t]['revenue'][i] for t in ('PVT', 'VTO', 'VIP', 'GSP'))
    row = next(r for r in D['views']['tanker']['fin'] if r['q'] == q)
    assert abs(row['revenue'] - exp) < 0.5
