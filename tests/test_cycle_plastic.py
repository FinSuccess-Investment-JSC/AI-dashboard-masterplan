"""Kiểm thử dữ liệu Chu kỳ ngành Nhựa (data/cycle/plastic.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_plastic.py"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data/cycle/plastic.json').read_text(encoding='utf-8'))
SER = ROOT / 'data/raw/cycle/plastic/series'
FIN = json.loads((ROOT / 'data/plastic-financials.json').read_text(encoding='utf-8'))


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
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'plastic' and D['page'] == 'Nhua' and D['mode'] == 'cycle'
    assert D['meta']['mode_reason']
    assert D['view_order'] == ['all', 'build', 'pack', 'additive']
    assert len(D['views']['all']['tickers']) == 11
    for vk, t in (('build', ['BMP', 'NTP', 'DNP']), ('pack', ['AAA', 'TDP', 'TPP']), ('additive', ['HII', 'PLP', 'HCD'])):
        assert D['views'][vk]['tickers'] == t
    for vk, v in D['views'].items():
        assert v['op']['rows'] and v['fin'] and v['events'] and v['basket'], vk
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
        if r['sum3'] is not None:
            assert r['known'] and r['known'][:7] >= r['p']
    for ind in D['indicators']:
        for r in ind['rows']:
            if r['v'] is not None:
                assert r['known'] and r['known'][:7] >= r['p'], (ind['id'], r['p'])
                assert r['known'] <= '2026-12-10', (ind['id'], r['p'])
    for e in D['views']['all']['events']:
        assert e['signal_known'] > e['first_period']
    assert all(r['p'] <= '2026-11' for ind in D['indicators'] for r in ind['rows'])  # tháng 12/2026 chưa trọn: loại


def test_indicators_documented():
    assert 4 <= len(D['indicators']) <= 8
    for i in D['indicators']:
        assert i['source'] and i['unit'] and i['role'] in ('leading', 'coincident', 'lagging') and i['rows']
        assert i['status'] in ('actual', 'partial', 'proxy')
        if i['status'] == 'proxy':
            assert i.get('formula')
    assert next(i for i in D['indicators'] if i['id'] == 'resin_import_vol')['formula']
    for i in D['indicators']:
        its = [x for x in D['validation']['items'] if x['indicator'] == i['id'] and x['verdict'] == 'supported']
        if i['role'] == 'leading' and its:
            assert any(x['lag_m'] > 0 for x in its), i['id']
        if i['role'] == 'coincident':
            assert not any(x['lag_m'] > 3 for x in its), i['id']


def test_op_matches_source():
    usd, pr = raw('vn_resin_import_usd'), raw('vn_resin_import_price')
    rows = {r['p']: r for r in D['views']['all']['op']['rows']}
    for p in ('2015-01', '2020-04', '2021-12', '2025-11', '2026-03', '2026-11'):
        assert abs(rows[p]['v'] - usd[p]['v'] / pr[p]['v']) < 1e-2, p
    assert abs(rows['2026-11']['v'] - 1435.75728 / 1.58222) < 1e-2
    cur = sum(usd[p]['v'] / pr[p]['v'] for p in ('2026-09', '2026-10', '2026-11'))
    prev = sum(usd[p]['v'] / pr[p]['v'] for p in ('2025-09', '2025-10', '2025-11'))
    assert abs(rows['2026-11']['g3'] - (cur / prev - 1)) < 1e-3
    assert abs(rows['2026-11']['sum3'] - cur) < 1e-2
    # mọi phân ngành dùng chung chuỗi vận hành (đã ghi chú)
    for vk in ('build', 'pack', 'additive'):
        assert D['views'][vk]['op']['rows'][-1]['v'] == rows['2026-11']['v']


def test_indicators_match_source():
    for iid, name in (('iip_rubber_plastic', 'vn_iip_rubber_plastic'), ('resin_import_price', 'vn_resin_import_price'), ('pvc_china', 'pvc_china'),
                      ('pp_china', 'pp_china'), ('hdpe_china', 'hdpe_china'), ('brent', 'brent'), ('us_resin_ppi', 'us_resin_ppi')):
        src = raw(name)
        ind = next(i for i in D['indicators'] if i['id'] == iid)
        n = 0
        for r in ind['rows'][::7]:
            if r['v'] is not None:
                n += 1
                assert abs(r['v'] - src[r['p']]['v']) < 1e-3 * max(1, abs(src[r['p']]['v'])), (iid, r['p'])
        assert n >= 5, iid


def test_flags_not_deleting():
    usd = raw('vn_resin_import_usd')
    rows = {r['p']: r for r in D['views']['all']['op']['rows']}
    assert rows['2021-08']['v'] is not None and 'Covid' in rows['2021-08']['flag']
    assert 'Tết' in rows['2024-02']['flag']
    assert 'Cú sốc 2026' in rows['2026-06']['flag']
    assert len([r for r in rows.values() if r['v'] is not None]) == len(usd)
    pp = next(i for i in D['indicators'] if i['id'] == 'pp_china')
    assert all(r['p'] != '2026-12' for r in pp['rows'])


def test_fin_matches_source():
    P = FIN['periods']
    for vk, v in D['views'].items():
        fq = {r['q']: r for r in v['fin']}
        for q in ('2022Q4', '2024Q2', '2026Q3'):
            i = P.index(q)
            rev = sum(FIN['data'][t]['revenue'][i] for t in v['fin_tickers'])
            npat = sum(FIN['data'][t]['npat_parent'][i] for t in v['fin_tickers'])
            assert abs(fq[q]['revenue'] - rev) < 0.5, (vk, q)
            assert abs(fq[q]['npat'] - npat) < 0.5, (vk, q)


def test_validation_honest():
    for it in D['validation']['items']:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['verdict'] == 'supported':
            assert it['n'] >= 16 and it['p_adj'] < 0.05 and it['ci95'] and not (it['ci95'][0] <= 0 <= it['ci95'][1])
