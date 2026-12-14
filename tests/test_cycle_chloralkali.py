"""Kiểm thử dữ liệu Chu kỳ ngành Hóa chất xút-clo (data/cycle/chloralkali.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_chloralkali.py"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data/cycle/chloralkali.json').read_text(encoding='utf-8'))
R = json.loads((ROOT / 'data/cycle/chloralkali-research.json').read_text(encoding='utf-8'))
SER = ROOT / 'data/raw/cycle/chloralkali/series'
FS = json.loads((ROOT / 'data/raw/public/fs_chloralkali_full_vndirect.json').read_text(encoding='utf-8'))
NAOH = json.loads((ROOT / 'data/chloralkali/naoh-price.json').read_text(encoding='utf-8'))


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
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'chloralkali' and D['page'] == 'Xut-clo' and D['mode'] == 'cycle'
    assert 'GIÁ' in D['meta']['mode_reason'] and 'sản lượng' in D['meta']['mode_reason']
    assert D['view_order'] == ['all']
    v = D['views']['all']
    assert v['tickers'] == ['CSV', 'HVT', 'DGC'] and v['label'] == 'Hóa chất cơ bản'
    assert v['op']['rows'] and v['fin'] and v['events'] and v['basket']
    assert 'GIÁ' in v['op']['label'] and v['op']['phase_note']
    for k in ('q', 'revenue', 'gross', 'npat', 'gm', 'rev_yoy', 'npat_yoy', 'phase', 'regime', 'known'):
        assert k in v['fin'][-1]
    for k in ('p', 'v', 'sum3', 'g3', 'g1', 'd', 'phase', 'regime', 'signal', 'known'):
        assert k in v['op']['rows'][-1]
    assert {'revenue_yoy', 'npat_yoy', 'gm_chg'} <= set(D['validation']['targets'])
    assert D['validation']['items'] and D['drivers']
    assert {d['stage'] for d in D['drivers']} >= {'economic', 'price', 'volume', 'cost', 'margin', 'earnings'}


def test_no_nan_inf():
    for doc in (D, R):
        for x in walk(doc):
            if isinstance(x, float):
                assert math.isfinite(x)


def test_no_lookahead_and_known():
    for r in D['views']['all']['op']['rows']:
        if r['sum3'] is not None:
            assert r['known'] and r['known'][:7] > r['p']
    for ind in D['indicators']:
        for r in ind['rows']:
            if r['v'] is not None:
                assert r['known'] and r['known'][:7] >= r['p']
    for e in D['views']['all']['events']:
        assert e['signal_known'] > e['first_period']


def test_indicators_documented():
    assert 4 <= len(D['indicators']) <= 8
    ids = {i['id'] for i in D['indicators']}
    assert {'naoh_cn_spot', 'p4_cn_spot'} <= ids
    assert not ({'imp_materials', 'iip_nonmetal'} & ids)  # loại: đơn vị chưa rõ / liên hệ yếu
    for i in D['indicators']:
        assert i['source'] and i['unit'] and i['role'] in ('leading', 'coincident', 'lagging') and i['rows']
        assert i['status'] in ('actual', 'partial', 'proxy')
        if i['status'] == 'proxy':
            assert i.get('formula')
    tariff = next(i for i in D['indicators'] if i['id'] == 'evn_tariff')
    assert max(r['p'] for r in tariff['rows']) <= '2026-10'  # QĐ 2892/2026 chưa xác minh: không đưa vào
    assert all(r['v'] != 2159.9037 for r in tariff['rows'])
    for i in D['indicators']:
        its = [x for x in D['validation']['items'] if x['indicator'] == i['id'] and x['verdict'] == 'supported']
        if i['role'] == 'leading' and its:
            assert any(x['lag_m'] > 0 for x in its), i['id']


def test_op_matches_source():
    src = raw('naoh_cn_spot')
    rows = {r['p']: r for r in D['views']['all']['op']['rows']}
    for p in ('2016-01', '2018-03', '2021-10', '2023-09', '2026-11'):
        assert rows[p]['v'] == src[p]['v'], p
    assert rows['2021-10']['flag'] and rows['2021-12']['v'] is None  # nhiễu gắn cờ; tháng thiếu để trống, không nội suy
    p = '2026-11'
    s = lambda a: sum(src[x]['v'] for x in a)
    cur, prev = s(['2026-09', '2026-10', '2026-11']), s(['2025-09', '2025-10', '2025-11'])
    assert abs(rows[p]['g3'] - (cur / prev - 1)) < 1e-3 and abs(rows[p]['sum3'] - cur) < 1e-2
    # đối chiếu nguồn thứ hai (hook lưu file): điểm cuối quý 2018-2023
    for x in NAOH['quarterly']:
        if '2018' <= x['date'][:4] <= '2023' and x['date'][:7] in src and x['date'][:4] != '2024':
            assert src[x['date'][:7]]['v'] == x['value'], x['date']


def test_indicators_match_source():
    for iid in ('p4_cn_spot', 'iip_mfg', 'iip_textile', 'naoh_import_vn'):
        src = raw(iid)
        ind = next(i for i in D['indicators'] if i['id'] == iid)
        for r in ind['rows'][::7]:
            if r['v'] is not None:
                assert abs(r['v'] - src[r['p']]['v']) < 1e-3 * max(1, abs(src[r['p']]['v'])), (iid, r['p'])
    assert next(i for i in D['indicators'] if i['id'] == 'naoh_import_vn')['rows'][-1]['p'] == '2023-12'


def test_fin_matches_source():
    fq = {r['q']: r for r in D['views']['all']['fin']}
    for q in ('2019Q1', '2022Q4', '2026Q3'):
        rev = sum(FS['quarter'][t][q]['21001'] for t in ('CSV', 'HVT', 'DGC')) / 1e9
        npat = sum(FS['quarter'][t][q]['23000'] for t in ('CSV', 'HVT', 'DGC')) / 1e9  # 23000 = LNST cổ đông mẹ (nhãn 'npat' của builder)
        assert abs(fq[q]['revenue'] - rev) < 0.5, q
        assert abs(fq[q]['npat'] - npat) < 0.5, q


def test_validation_honest():
    for it in D['validation']['items']:
        assert it['verdict'] in ('supported', 'weak', 'insufficient')
        if it['verdict'] == 'supported':
            assert it['n'] >= 16 and it['p_adj'] < 0.05 and it['ci95'] and not (it['ci95'][0] <= 0 <= it['ci95'][1])
    assert any('2021Q2-2023Q1' in n for n in D['data_quality']['notes'])  # cảnh báo kiểm định do một giai đoạn chi phối


def test_research_no_overclaim():
    assert R['key'] == 'chloralkali'
    pb = R['phase_backtest']['views']['all']
    for dim in pb['dims'].values():
        for sv in dim['states'].values():
            for c in sv['by_horizon'].values():
                assert c['verdict'] in ('weak', 'insufficient')  # 3 mã: không được supported/contrary
                assert c['investable'] is not True
                if c['verdict'] == 'insufficient':
                    assert c['ew']['mean_ret'] is None
