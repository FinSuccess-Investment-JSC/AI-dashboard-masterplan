"""Test dữ liệu Chu kỳ ngành Vật liệu xây dựng (data/cycle/construction_materials.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_construction_materials.py"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data/cycle/construction_materials.json').read_text(encoding='utf-8'))
SER = ROOT / 'data/raw/cycle/construction_materials/series'
FIN = json.loads((ROOT / 'data/construction-financials.json').read_text(encoding='utf-8'))
TICKERS = {'HT1', 'BCC', 'VLB', 'KSB', 'DHA', 'PLC', 'VGC'}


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
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'construction_materials' and D['page'] == 'Vat-lieu-xay-dung'
    assert D['mode'] == 'cycle' and D['meta']['mode_reason']
    assert D['view_order'] == ['all']
    v = D['views']['all']
    for k in ('op', 'fin', 'events', 'basket', 'tickers', 'fin_tickers'):
        assert k in v, k
    assert set(v['tickers']) == TICKERS and set(v['fin_tickers']) == TICKERS
    assert set(D['weekly_prices']) == TICKERS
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
    assert set(D['data_quality']['indicators']) == {i['id'] for i in D['indicators']}


def test_no_lookahead_op():
    v = D['views']['all']
    for r in v['op']['rows']:
        if r['g3'] is not None:
            assert r['known'] and r['known'] >= r['p'] + '-01'
    for e in v['events']:
        assert e['signal_known'] >= e['signal_period'] + '-01'
    assert v['op']['id'] == 'iip_nonmetal'


def test_iip_index_reproduces_source_yoy():
    """g1 của chuỗi liên hoàn phải bằng đúng yoy NSO trong file gốc (spot-check nhiều tháng)."""
    src = series('nso_iip_nonmetal_yoy')
    op = {r['p']: r for r in D['views']['all']['op']['rows']}
    for p in ('2019-07', '2020-04', '2021-09', '2023-01', '2024-10', '2025-06', '2026-01', '2026-10'):
        assert abs(op[p]['g1'] - src[p]['v'] / 100) < 1e-3, p
    assert op['2026-01']['g1'] > 0.47  # T1/2026 +48% (nền Tết)
    # g3 = trung bình gia quyền của yoy ba tháng: nằm trong [min, max] của yoy ba tháng
    for p in ('2022-06', '2025-09', '2026-11'):
        a = [src[q]['v'] / 100 for q in {'2022-06': ('2022-04', '2022-05', '2022-06'), '2025-09': ('2025-07', '2025-08', '2025-09'),
                                         '2026-11': ('2026-09', '2026-10', '2026-11')}[p]]
        assert min(a) - 1e-3 <= op[p]['g3'] <= max(a) + 1e-3


def test_base_rows_flagged():
    op = D['views']['all']['op']['rows']
    base = [r for r in op if r['p'].startswith('2018')]
    assert base and all(r['flag'] and r['g3'] is None for r in base)


def test_raw_values_match_source():
    for iid, name, pairs in (
            ('public_investment', 'nso_public_investment', ('2019-01', '2023-06', '2025-12', '2026-11')),
            ('credit_construction', 'credit_construction', ('2018-01', '2025-12', '2026-09')),
            ('cement_export_usd', 'customs_cement_export_usd', ('2019-03', '2024-09', '2026-10')),
            ('coal_australia', 'wb_coal_australia', ('2016-01', '2022-09', '2026-11')),
            ('cement_output_nso', 'nso_cement_output', ('2019-04', '2024-12', '2025-04'))):
        s, d = series(name), ind(iid)
        for p in pairs:
            if p in s and s[p]['v'] is not None:
                assert abs(d[p]['v'] - s[p]['v']) < 1e-3 * max(1, abs(s[p]['v'])), (iid, p)
                assert d[p]['known'] == s[p]['known'], (iid, p)


def test_cement_break_quarantined():
    c = ind('cement_output_nso')
    src = series('nso_cement_output')
    for p, r in c.items():
        if p >= '2025-05':
            assert r['v'] is None and r['flag'] and f"{src[p]['v']:.2f}" in r['flag']
        else:
            assert r['v'] is not None
    assert next(i for i in D['indicators'] if i['id'] == 'cement_output_nso')['status'] == 'partial'


def test_credit_break_flagged():
    c = ind('credit_construction')
    assert c['2026-09']['flag'] and 'Gãy' in c['2026-09']['flag']
    assert next(i for i in D['indicators'] if i['id'] == 'credit_construction')['status'] == 'partial'


def test_fin_matches_source():
    fin = D['views']['all']['fin']
    P = FIN['periods']
    for q in ('2019Q4', '2022Q2', '2025Q4', '2026Q3'):
        row = next(r for r in fin if r['q'] == q)
        i = P.index(q)
        assert abs(row['revenue'] - sum(FIN['data'][t]['revenue'][i] for t in TICKERS)) < 0.15, q
        assert abs(row['gross'] - sum(FIN['data'][t]['gross'][i] for t in TICKERS)) < 0.15, q
        assert abs(row['npat'] - sum(FIN['data'][t]['npat_parent'][i] for t in TICKERS)) < 0.15, q
        assert row['n'] == 7


def test_validation_honest():
    items = D['validation']['items']
    assert items
    for it in items:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['n'] < D['validation']['method']['min_n']:
            assert it['verdict'] == 'insufficient'
        if it['verdict'] == 'supported':
            assert it['p_adj'] is not None and it['p_adj'] < 0.05 and it['ci95'][0] * it['ci95'][1] > 0


def test_research_consistent_if_present():
    p = ROOT / 'data/cycle/construction_materials-research.json'
    if not p.exists():
        return
    R = json.loads(p.read_text(encoding='utf-8'))
    assert R['key'] == 'construction_materials'
    for x in walk(R):
        if isinstance(x, float):
            assert math.isfinite(x)
    for dim in R['phase_backtest']['views']['all']['dims'].values():
        for st in dim['states'].values():
            for h in st['by_horizon'].values():
                for basket in ('ew', 'liq'):
                    b = h.get(basket)
                    if b and b['verdict'] == 'insufficient':
                        assert b['mean_excess'] is None and b['win_rel'] is None  # không tạo win rate khi chưa đủ bằng chứng
