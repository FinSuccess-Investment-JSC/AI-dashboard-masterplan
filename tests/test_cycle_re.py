"""Test dữ liệu Chu kỳ ngành Bất động sản dân cư (data/cycle/re.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_re.py"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data/cycle/re.json').read_text(encoding='utf-8'))
RAW = ROOT / 'data/raw/cycle/re/series'
FIN = json.loads((ROOT / 'data/re-financials.json').read_text(encoding='utf-8'))
TICK = ['VHM', 'NVL', 'KDH', 'NLG', 'DXG', 'AGG', 'PDR', 'DIG', 'CEO', 'TCH', 'NTL']


def raw(name):
    return {x['p']: x['v'] for x in json.loads((RAW / f'{name}.json').read_text(encoding='utf-8'))['rows']}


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
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 're' and D['page'] == 'Bat-dong-san'
    assert D['mode'] == 'cycle' and D['meta']['mode_reason']
    assert D['view_order'] == ['all']
    v = D['views']['all']
    for k in ('op', 'fin', 'events', 'basket', 'tickers', 'fin_tickers'):
        assert k in v, k
    assert len(D['drivers']) >= 4


def test_scope_11_tickers_excludes_vre_dxs():
    v = D['views']['all']
    assert sorted(v['tickers']) == sorted(TICK) and sorted(v['fin_tickers']) == sorted(TICK)
    assert not ({'VRE', 'DXS'} & set(D['weekly_prices']))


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


def test_no_lookahead_op():
    v = D['views']['all']
    for r in v['op']['rows']:
        if r['g3'] is not None:
            assert r['known'] and r['known'] >= r['p'] + '-01'
    for e in v['events']:
        assert e['signal_known'] >= e['signal_period'] + '-01'


def test_validation_honest():
    for it in D['validation']['items']:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['verdict'] == 'supported':
            assert it['n'] >= 16 and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0
        if it['n'] < 16:
            assert it['verdict'] == 'insufficient'
    by = {(i['indicator'], i['target']): i for i in D['validation']['items']}
    assert by[('yield10y', 'npat_yoy')]['verdict'] == 'insufficient'
    assert by[('txn', 'revenue_yoy')]['verdict'] == 'insufficient'


def test_op_matches_source():
    src = raw('re_credit_other_level')
    rows = {r['p']: r['v'] for r in D['views']['all']['op']['rows']}
    for p in ('2015-01', '2019-06', '2022-03', '2024-12', '2026-09'):
        assert abs(rows[p] - src[p]) < 1e-2, p
    assert D['views']['all']['op']['rows'][-1]['p'] == '2026-09'


def test_outliers_excluded_and_documented():
    txn = ind('txn')
    assert all(p >= '2021-09' for p in txn)
    # 11/12/2026: Q3/2023, Q3/2024 (141.363) và Q3/2026 (92.004) bổ sung từ moc_quarterly; Q3/2024 bản WiData 121.000 là số trùng Q3/2023.
    assert txn['2023-09']['v'] == 121000 and txn['2024-09']['v'] == 141363 and txn['2026-09']['v'] == 92004
    assert max(raw('re_permit_q')) < '2026Q2' if 're_permit_q' else True
    notes = ' '.join(D['data_quality']['notes'])
    assert '121.000' in notes and '103.205' in notes
    for t in ('NVL', 'PDR'):
        assert t in notes


def test_indicators_match_source():
    b = raw('re_bond_issuance')
    c = ind('bond_issuance')
    for p in ('2018-01', '2022-06', '2026-09'):
        assert abs(c[p]['v'] - b[p]) < 1e-3, p
    assert '2026-10' not in c and '2025-01' not in c
    e = raw('re_eligible_q')
    c = ind('eligible')
    for q in ('2019Q3', '2024Q2', '2026Q2'):
        assert abs(c[f"{q[:4]}-{int(q[5]) * 3:02d}"]['v'] - e[q]) < 1e-3, q
    y = ind('yield10y')
    assert abs(y['2026-09']['v'] - 4.501) < 1e-6


def test_adv_customers_matches_financials():
    per = FIN['periods']
    c = ind('adv_customers')
    for q in ('2019Q2', '2023Q4', '2026Q3'):
        i = per.index(q)
        s = sum(FIN['data'][t]['adv_customers'][i] for t in TICK)
        assert abs(c[f"{q[:4]}-{int(q[5]) * 3:02d}"]['v'] - s) < 1.0, q
    assert '2019-03' not in c  # AGG thiếu 2019Q1


def test_fin_matches_financials():
    v = D['views']['all']
    per = FIN['periods']
    for q in ('2023Q4', '2025Q4', '2026Q3'):
        row = next(r for r in v['fin'] if r['q'] == q)
        i = per.index(q)
        assert abs(row['revenue'] - sum(FIN['data'][t]['revenue'][i] for t in TICK)) < 1.0
        assert abs(row['npat'] - sum(FIN['data'][t]['npat_parent'][i] for t in TICK)) < 1.0


def test_source_chart_ids_exist_in_page():
    """Mỗi source_chart.el / block phải có trong index.html, hoặc là chart dựng động (re-finance.js)."""
    html = (ROOT / 'Bat-dong-san/index.html').read_text(encoding='utf-8')
    js = (ROOT / 'Bat-dong-san/app/re-finance.js').read_text(encoding='utf-8')
    cfg = (ROOT / 'scripts/cycle_configs/re.py').read_text(encoding='utf-8')
    for el in ('chMocTx', 'chBondIssuance', 'chGdpRe', 'chBondLate'):
        assert f'id="{el}"' in html, el
        assert f"'el': '{el}'" in cfg, el
    for card in ('re-fin-advance',):
        assert f"card('{card}'" in js and f"'block': '{card}'" in cfg


def test_fin_exceptions_cover_kdh_tch():
    cfg = (ROOT / 'scripts/cycle_configs/re.py').read_text(encoding='utf-8')
    assert "'KDH':" in cfg and "'TCH':" in cfg
