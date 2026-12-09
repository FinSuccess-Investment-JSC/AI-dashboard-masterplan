"""Kiểm thử dữ liệu Chu kỳ ngành Dược & y tế (data/cycle/pharma.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_pharma.py"""
import json
import math
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
OUT = json.loads((ROOT / 'data/cycle/pharma.json').read_text(encoding='utf-8'))
SER = ROOT / 'data/raw/cycle/pharma/series'
FIN = json.loads((ROOT / 'data/pharma-financials.json').read_text(encoding='utf-8'))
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


def raw(name):
    return {x['p']: x for x in json.loads((SER / f'{name}.json').read_text(encoding='utf-8'))['rows']}


def test_schema_keys():
    assert all(k in OUT for k in REQUIRED)
    assert OUT['schema'] == 'sector-cycle/1' and OUT['key'] == 'pharma' and OUT['page'] == 'Duoc' and OUT['mode'] == 'momentum'
    assert OUT['meta']['mode_reason']
    assert OUT['view_order'] == ['all'] and set(OUT['views']) == {'all'}
    v = OUT['views']['all']
    assert {'op', 'fin', 'tickers', 'fin_tickers', 'events', 'basket'} <= set(v)
    assert v['no_phase'] is True and v['no_phase_reason'] and v['events'] == []
    assert set(v['tickers']) == {'DHG', 'IMP', 'DBD', 'TRA', 'DMC', 'DVN'} and 'FRT' not in v['tickers']
    assert 4 <= len(OUT['indicators']) <= 8
    assert OUT['drivers'] and OUT['validation']['items']
    assert all(r.get('momentum') in ('accel', 'stable', 'decel', None) and r['phase'] is None for r in v['op']['rows'])


def test_no_nan_inf():
    assert not [x for x in walk(OUT) if isinstance(x, float) and not math.isfinite(x)]
    assert (ROOT / 'data/cycle/pharma.js').read_text(encoding='utf-8').startswith('window.SECTOR_CYCLE=')


def test_indicators_documented():
    for i in OUT['indicators']:
        assert i['source'] and i['unit'] and i['rows'] and i['status'] in ('actual', 'partial', 'proxy')
        if i['status'] == 'proxy':
            assert i.get('formula')
        assert all(r['known'] for r in i['rows'] if r['v'] is not None), i['id']
        assert OUT['data_quality']['indicators'][i['id']]['n'] > 0


def test_no_lookahead():
    built = OUT['built_at'][:10]
    for r in OUT['views']['all']['op']['rows']:
        if r['v'] is None or r['sum3'] is None:
            continue
        assert r['known'] and r['known'] > r['p'] + '-01' and r['known'] <= built
    for i in OUT['indicators']:
        for r in i['rows']:
            assert r['known'] <= built, (i['id'], r['p'], r['known'])
    # nhập khẩu 2026-11 (known 15/12/2026) không được vào chuỗi khi dựng trước ngày đó
    if built < '2026-12-15':
        for iid in ('import_api_usd', 'import_drugs_usd'):
            assert OUT['asof']['indicators'][iid] <= '2026-10'


def test_iip_matches_source():
    src = raw('iip_pharma_yoy')
    rows = {r['p']: r for r in OUT['views']['all']['op']['rows']}
    # chỉ số liên hoàn: yoy tháng (g1) khớp đúng số NSO gốc
    for p in ('2019-06', '2020-09', '2021-08', '2024-01', '2026-10'):
        assert rows[p]['g1'] == pytest.approx(src[p]['v'] / 100, abs=1e-3)
    ind = {r['p']: r for r in next(i for i in OUT['indicators'] if i['id'] == 'iip_pharma_yoy')['rows']}
    assert ind['2026-11']['v'] == pytest.approx(10.64, abs=1e-3)
    assert rows['2026-11']['known'] == '2026-12-07'


def test_other_indicators_match_source():
    for iid, name, ps in (('import_api_usd', 'import_api_usd', ('2018-01', '2023-05', '2026-10')),
                          ('import_api_china_share', 'import_api_china_share', ('2018-01', '2026-10')),
                          ('cpi_health_yoy', 'cpi_health_yoy', ('2019-01', '2026-11'))):
        s = raw(name)
        rows = {r['p']: r for r in next(i for i in OUT['indicators'] if i['id'] == iid)['rows']}
        for p in ps:
            assert rows[p]['v'] == pytest.approx(s[p]['v'], abs=1e-3)
    vis = raw('bhyt_kcb_visits_ytd')
    rows = {r['p']: r for r in next(i for i in OUT['indicators'] if i['id'] == 'bhyt_kcb_visits_yoy')['rows']}
    assert rows['2026-11']['v'] == pytest.approx((vis['2026-11']['v'] / vis['2025-11']['v'] - 1) * 100, abs=1e-2)


def test_financials_match_source():
    P = FIN['periods']
    v = OUT['views']['all']
    assert set(v['fin_tickers']) == {'DHG', 'IMP', 'DBD', 'TRA', 'DMC', 'DVN'}
    row = next(r for r in v['fin'] if r['q'] == '2026Q3')
    i = P.index('2026Q3')
    assert row['revenue'] == pytest.approx(sum(FIN['data'][t]['revenue'][i] for t in v['fin_tickers']), abs=0.2)
    assert row['npat'] == pytest.approx(sum(FIN['data'][t]['npat_parent'][i] for t in v['fin_tickers']), abs=0.2)
    assert row['n'] == 6
