"""Kiểm thử dữ liệu Chu kỳ ngành Bán lẻ (data/cycle/retail.json, chế độ momentum). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_retail.py"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data/cycle/retail.json').read_text(encoding='utf-8'))
R = json.loads((ROOT / 'data/cycle/retail-research.json').read_text(encoding='utf-8'))
SER = ROOT / 'data/raw/cycle/retail/series'
FIN = json.loads((ROOT / 'data/retail-financials.json').read_text(encoding='utf-8'))
V = D['views']['all']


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
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'retail' and D['page'] == 'Ban-le' and D['mode'] == 'momentum'
    assert D['meta']['mode_reason'] and D['meta']['momentum_labels']
    assert D['view_order'] == ['all']
    assert V['tickers'] == ['MWG', 'FRT', 'DGW', 'PET', 'PNJ'] and not {'MSN', 'KDC'} & set(V['tickers'])
    assert V['no_phase'] and V['no_phase_reason'] and V['events'] == []
    assert V['op']['rows'] and V['fin'] and V['basket']
    for k in ('q', 'revenue', 'gross', 'npat', 'gm', 'rev_yoy', 'npat_yoy', 'known'):
        assert k in V['fin'][-1]
    for k in ('p', 'v', 'sum3', 'g3', 'g1', 'd', 'phase', 'regime', 'signal', 'known', 'momentum', 'momentum_label'):
        assert k in V['op']['rows'][-1]
    assert all(r['phase'] is None and r['regime'] is None for r in V['op']['rows'])
    assert {'revenue_yoy', 'npat_yoy', 'gm_chg'} <= set(D['validation']['targets'])
    assert D['validation']['items'] and D['drivers']
    assert [d['stage'] for d in D['drivers']] == ['economic', 'volume', 'price', 'margin', 'earnings']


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
            assert r['known'] > r['q'][:4] + '-' + f"{int(r['q'][5]) * 3:02d}"


def test_indicators_documented():
    assert 4 <= len(D['indicators']) <= 8
    for i in D['indicators']:
        assert i['source'] and i['unit'] and i['role'] in ('leading', 'coincident', 'lagging') and i['rows']
        assert i['status'] in ('actual', 'partial', 'proxy') and i['known_lag_days'] is not None
        if i['status'] == 'proxy':
            assert i.get('formula')
        its = [x for x in D['validation']['items'] if x['indicator'] == i['id'] and x['verdict'] == 'supported']
        if i['role'] == 'leading' and its:
            assert any(x['lag_m'] > 0 for x in its), i['id']
        if i['role'] == 'coincident':
            assert not any(x['lag_m'] > 3 for x in its), i['id']


def test_op_matches_source():
    s = raw('retail_goods')
    rows = {r['p']: r for r in V['op']['rows']}
    assert len([r for r in V['op']['rows'] if r['v'] is not None]) == len(s) == 140
    for p in ('2015-04', '2019-06', '2021-08', '2024-02', '2026-11'):
        assert abs(rows[p]['v'] - s[p]['v']) < 1e-2, p
    assert abs(s['2026-11']['v'] - 535589.75724) < 1e-3
    cur = sum(s[q]['v'] for q in ('2026-09', '2026-10', '2026-11'))
    prev = sum(s[q]['v'] for q in ('2025-09', '2025-10', '2025-11'))
    assert abs(rows['2026-11']['g3'] - (cur / prev - 1)) < 1e-3


def test_indicators_match_source():
    for ind in D['indicators']:
        src = raw(ind['id'])
        got = [r for r in ind['rows'] if r['v'] is not None]
        assert len(got) == len(src), ind['id']
        for r in ind['rows'][::11]:
            if r['v'] is not None:
                exp = src[r['p']]['v']
                if ind['id'] == 'intl_tourists' and r['p'] >= '2019-06':
                    exp /= 1000.0  # file thô đổi thang sang lượt từ 2019-06; builder chuẩn hóa về nghìn lượt (BL-01)
                assert abs(r['v'] - exp) < 1e-3 * max(1, abs(exp)), (ind['id'], r['p'])
    assert abs(raw('credit_yoy')['2026-08']['v'] - D['indicators'][2]['rows'][-1]['v']) < 1e-3


def test_flags_not_deleting():
    rows = {r['p']: r for r in V['op']['rows']}
    assert rows['2021-08']['v'] is not None and 'Covid' in rows['2021-08']['flag']
    assert rows['2024-02']['v'] is not None and 'Tết' in rows['2024-02']['flag']


def test_fin_matches_source():
    fq = {r['q']: r for r in V['fin']}
    P = FIN['periods']
    ft = V['fin_tickers']
    assert ft == ['MWG', 'FRT', 'DGW', 'PET', 'PNJ']
    for q in ('2022Q4', '2024Q2', '2026Q3'):
        i = P.index(q)
        assert abs(fq[q]['revenue'] - sum(FIN['data'][t]['revenue'][i] for t in ft)) < 0.15, q
        assert abs(fq[q]['npat'] - sum(FIN['data'][t]['npat_parent'][i] for t in ft)) < 0.15, q
    # PNJ âm là số thật (dự phòng vàng miếng): giữ nguyên, không xóa/nội suy
    i = P.index('2026Q3')
    assert FIN['data']['PNJ']['npat_parent'][i] < 0
    assert fq['2026Q3']['contrib']['PNJ'] < 0
    assert fq['2026Q3']['top'] == 'MWG'


def test_validation_honest():
    for it in D['validation']['items']:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['verdict'] == 'insufficient':
            assert it['n'] < 16 or it['corr'] is None
        if it['verdict'] == 'supported':
            assert it['n'] >= 16 and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0 and it['direction_ok'] is not False


def test_research_momentum():
    pb = R['phase_backtest']
    assert pb['views']['all']['no_phase'] is True
    assert pb['views']['all']['dims'] == {}  # momentum: không backtest theo pha, không win rate


def test_intl_tourists_unit_continuous():
    # BL-01: chuỗi khách quốc tế (nghìn lượt) không gãy thang 1000x tại 2019-06; mọi tháng nằm trong 100-5.000 nghìn lượt (trừ Covid thấp hơn)
    ind = next(i for i in D['indicators'] if i['id'] == 'intl_tourists')
    vals = {r['p']: r['v'] for r in ind['rows'] if r['v'] is not None}
    assert 0.5 < vals['2019-06'] / vals['2019-05'] < 2
    assert max(vals.values()) < 5000
    g3 = [r['t'] for r in ind['rows'] if r.get('t') is not None and '2019-06' <= r['p'] <= '2020-05']  # trước đây +32.135%..+132.280% do gãy thang
    assert g3 and max(abs(x) for x in g3) < 5
    hac = [v['hac_se'] for v in D['validation']['items'] if v['indicator'] == 'intl_tourists']
    assert all(h > 0 for h in hac)
