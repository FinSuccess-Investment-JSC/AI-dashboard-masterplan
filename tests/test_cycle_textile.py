"""Kiểm thử dữ liệu Chu kỳ ngành Dệt may (data/cycle/textile.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_textile.py"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data/cycle/textile.json').read_text(encoding='utf-8'))
SER = ROOT / 'data/raw/cycle/textile/series'
FIN = json.loads((ROOT / 'data/textile-financials.json').read_text(encoding='utf-8'))


def raw(name):
    return {x['p']: x for x in json.loads((SER / f'{name}.json').read_text(encoding='utf-8'))['rows']}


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
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'textile' and D['page'] == 'Det-may' and D['mode'] == 'cycle'
    assert D['meta']['mode_reason']
    assert D['view_order'] == ['all']
    v = D['views']['all']
    assert v['tickers'] == ['STK', 'ADS', 'TCM', 'TNG', 'MSH', 'HTG', 'VGG']
    assert 'GIL' not in v['tickers'] and 'VGT' not in v['tickers']
    assert v['op']['rows'] and v['fin'] and v['events'] and v['basket']
    for k in ('q', 'revenue', 'gross', 'npat', 'gm', 'rev_yoy', 'npat_yoy', 'phase', 'regime', 'known'):
        assert k in v['fin'][-1]
    for k in ('p', 'v', 'sum3', 'g3', 'g1', 'd', 'phase', 'regime', 'signal', 'known'):
        assert k in v['op']['rows'][-1]
    assert {'revenue_yoy', 'npat_yoy', 'gm_chg'} <= set(D['validation']['targets'])
    assert D['validation']['items'] and D['drivers']


def test_no_nan_inf():
    for x in walk(D):
        if isinstance(x, float):
            assert math.isfinite(x)


def test_no_lookahead_and_known():
    for r in D['views']['all']['op']['rows']:
        if r['sum3'] is not None:  # known của chuỗi dẫn xuất = max known 3 tháng cấu thành
            assert r['known'] and r['known'][:7] > r['p']
    for ind in D['indicators']:
        for r in ind['rows']:
            if r['v'] is not None:
                assert r['known'] and r['known'][:7] >= r['p']  # biết không trước tháng quan sát
    ev = D['views']['all']['events']
    for e in ev:
        assert e['signal_known'] > e['first_period']


def test_indicators_documented():
    assert 4 <= len(D['indicators']) <= 8
    for i in D['indicators']:
        assert i['source'] and i['unit'] and i['role'] in ('leading', 'coincident', 'lagging') and i['rows']
        assert i['status'] in ('actual', 'partial', 'proxy')
        if i['status'] == 'proxy' or i['id'] == 'input_imports':
            assert i.get('formula')
    # nhãn dẫn dắt chỉ khi validation không cho thấy đồng pha: các biến kiểm định lag 0 tốt nhất phải là đồng thời
    for i in D['indicators']:
        its = [x for x in D['validation']['items'] if x['indicator'] == i['id'] and x['verdict'] == 'supported']
        if i['role'] == 'leading' and its:
            assert any(x['lag_m'] > 0 for x in its), i['id']
        if i['role'] == 'coincident':
            assert not any(x['lag_m'] > 3 for x in its), i['id']


def test_op_matches_source():
    exp = raw('vn_exp_textile')
    rows = {r['p']: r for r in D['views']['all']['op']['rows']}
    for p in ('2019-01', '2021-08', '2023-06', '2025-04', '2026-11'):
        assert abs(rows[p]['v'] - exp[p]['v']) < 1e-3, p
    # tăng trưởng 3 tháng tính lại từ file gốc
    p = '2026-11'
    s = lambda a: sum(exp[x]['v'] for x in a)
    cur = s(['2026-09', '2026-10', '2026-11'])
    prev = s(['2025-09', '2025-10', '2025-11'])
    assert abs(rows[p]['g3'] - (cur / prev - 1)) < 1e-3
    assert abs(rows[p]['sum3'] - cur) < 1e-2


def test_indicators_match_source():
    for iid, name in (('input_imports', 'vn_textile_input_imports'), ('us_inv_sales', 'us_apparel_is'), ('eu_imports', 'eu_apparel_imp_ext'),
                      ('cotton_price', 'cotton_imf')):
        src = raw(name)
        ind = next(i for i in D['indicators'] if i['id'] == iid)
        for r in ind['rows'][::17]:
            if r['v'] is not None:
                assert abs(r['v'] - src[r['p']]['v']) < 1e-3 * max(1, abs(src[r['p']]['v'])), (iid, r['p'])


def test_flags_not_deleting():
    exp = raw('vn_exp_textile')
    rows = {r['p']: r for r in D['views']['all']['op']['rows']}
    assert rows['2021-08']['v'] is not None and rows['2021-08']['flag']  # Covid giữ số, gắn cờ
    assert 'Tết' in rows['2024-02']['flag']
    assert 'thuế đối ứng' in rows['2025-04']['flag']
    assert len([r for r in rows.values() if r['v'] is not None]) == len(exp)


def test_fin_matches_source():
    fq = {r['q']: r for r in D['views']['all']['fin']}
    P = FIN['periods']
    for q in ('2022Q4', '2024Q2', '2026Q3'):
        i = P.index(q)
        rev = sum(FIN['data'][t]['revenue'][i] for t in D['views']['all']['fin_tickers'])
        npat = sum(FIN['data'][t]['npat_parent'][i] if FIN['data'][t].get('npat_parent') and FIN['data'][t]['npat_parent'][i] is not None
                   else FIN['data'][t]['npat'][i] for t in D['views']['all']['fin_tickers'])
        assert abs(fq[q]['revenue'] - rev) < 0.5, q
        assert abs(fq[q]['npat'] - npat) < 0.5, q


def test_validation_honest():
    for it in D['validation']['items']:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['verdict'] == 'supported':
            assert it['n'] >= 16 and it['p_adj'] < 0.05 and it['ci95'] and not (it['ci95'][0] <= 0 <= it['ci95'][1])
