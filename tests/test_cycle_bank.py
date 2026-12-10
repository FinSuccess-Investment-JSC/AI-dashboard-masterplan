"""Test dữ liệu Chu kỳ ngành Ngân hàng (data/cycle/bank.json). Chạy: PYTHONUTF8=1 python -m pytest tests/test_cycle_bank.py"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import sector_cycle_build as B  # noqa: E402

D = json.loads((ROOT / 'data/cycle/bank.json').read_text(encoding='utf-8'))
RAW = ROOT / 'data/raw/cycle/bank'
FS = json.loads((RAW / 'fs_bank_vndirect.json').read_text(encoding='utf-8'))['quarter']


def raw(sid):
    return {x['p']: x for x in json.loads((RAW / 'series' / f'{sid}.json').read_text(encoding='utf-8'))['rows']}


def walk(o, path=''):
    if isinstance(o, dict):
        for k, v in o.items():
            yield from walk(v, f'{path}.{k}')
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk(v, f'{path}[{i}]')
    else:
        yield path, o


def test_schema_keys_for_ui():
    assert not [k for k in B.REQUIRED_TOP if k not in D]
    assert D['schema'] == 'sector-cycle/1' and D['key'] == 'bank' and D['page'] == 'Bank' and D['mode'] == 'cycle'
    assert D['meta']['mode_reason']
    assert D['view_order'] == ['all', 'sob', 'priv_large', 'priv_small']
    assert 4 <= len(D['indicators']) <= 8 and D['drivers']
    for vk in D['view_order']:
        v = D[ 'views'][vk]
        for k in ('label', 'tickers', 'fin_tickers', 'fin_excluded', 'op', 'fin', 'basket', 'rebalance', 'events', 'no_phase'):
            assert k in v
        assert v['op']['rows'] and v['fin'] and len(v['tickers']) >= 3
    assert D['views']['sob']['tickers'] == ['VCB', 'BID', 'CTG']
    assert len(D['views']['priv_large']['tickers']) == 8 and len(D['views']['priv_small']['tickers']) == 13


def test_no_nan_inf():
    for path, v in walk(D):
        assert not (isinstance(v, float) and (math.isnan(v) or math.isinf(v))), path


def test_indicators_have_source_unit_known():
    for i in D['indicators']:
        assert i['source'] and i['unit'] and i['role'] in ('leading', 'coincident', 'lagging') and i['direction'] in (1, -1)
        assert i['status'] in ('actual', 'partial', 'proxy')
        for x in i['rows']:
            if x['v'] is not None:
                assert x['known'] and x['known'][:7] >= x['p'], (i['id'], x['p'])
    for sid in ('sector_nim', 'sector_casa', 'sector_npl', 'interbank_on'):
        assert next(i for i in D['indicators'] if i['id'] == sid)['status'] == 'partial'


def test_no_lookahead_on_main_series():
    for x in D['views']['all']['op']['rows']:
        if x['v'] is not None and x['g3'] is not None:
            assert x['known'] and x['known'] > x['p'] + '-01'
    for v in D['views'].values():
        for ev in v['events']:
            assert ev['signal_known'] >= ev['signal_period'] + '-01'


def test_op_matches_source():
    src = raw('credit_total_level')
    rows = {x['p']: x for x in D['views']['all']['op']['rows']}
    for p, expect in (('2014-12', 3970548), ('2017-12', 6512018), ('2020-12', 9192566), ('2023-12', 13568977.92), ('2026-09', 20769227)):
        assert src[p]['v'] == expect                                   # chuỗi thô khớp số WiData đối chiếu 10/12/2026
        assert abs(rows[p]['v'] - expect / 1000) < 1e-3, p              # op = nghìn tỷ
    g = rows['2026-09']['g3']
    s = [raw('credit_total_level')[p]['v'] for p in ('2026-07', '2026-08', '2026-09')]
    b = [raw('credit_total_level')[p]['v'] for p in ('2025-07', '2025-08', '2025-09')]
    assert abs(g - (sum(s) / sum(b) - 1)) < 1e-3


def test_fin_matches_vndirect_and_wi():
    fq = {r['q']: r for r in D['views']['sob']['fin']}
    for q, fd in (('2026Q3', '2026-09-30'), ('2025Q3', '2025-09-30'), ('2026Q2', '2026-06-30')):
        tot = sum(FS[t][fd]['23000'] for t in ('VCB', 'BID', 'CTG')) / 1e9
        assert abs(fq[q]['npat'] - tot) < 0.5, q
        assert abs(fq[q]['revenue'] - sum(FS[t][fd]['421701'] for t in ('VCB', 'BID', 'CTG')) / 1e9) < 0.5
    # đối chiếu WiData isx02 (LNST công ty mẹ, VND) VCB/ACB đã lấy trực tiếp 10/12/2026
    assert FS['VCB']['2026-09-30']['23000'] == 9033302000000 and FS['VCB']['2026-06-30']['23000'] == 14542276000000
    assert FS['ACB']['2026-06-30']['23000'] == 4292478000000 and FS['VCB']['2025-09-30']['421900'] == 14657240000000


def test_vcb_2026q2_flagged():
    assert any('VCB 2026Q2' in n for n in D['data_quality']['notes'])
    q = {r['q']: r for r in D['views']['sob']['fin']}['2026Q2']
    assert q['top'] == 'VCB' and 'npat_yoy_ex_top' in q


def test_validation_honest():
    items = D['validation']['items']
    assert items
    for it in items:
        if it['indicator'] in ('sector_nim', 'sector_casa', 'sector_npl', 'interbank_on'):
            assert it['verdict'] == 'insufficient'
        if it['verdict'] == 'supported':
            assert it['n'] >= 16 and it['direction_ok'] is not False


def test_only_two_phases_when_credit_never_negative():
    ph = {r['phase'] for r in D['views']['all']['op']['rows']} - {None}
    assert ph <= {'expansion', 'slowdown', 'unclear', 'stable'}
    assert all(r['g3'] > 0 for r in D['views']['all']['op']['rows'] if r['g3'] is not None)


def test_research_no_fake_stats():
    R = json.loads((ROOT / 'data/cycle/bank-research.json').read_text(encoding='utf-8'))
    assert R['key'] == 'bank'
    for v in R['phase_backtest']['views'].values():
        for dim in v['dims'].values():
            for s in dim['states'].values():
                for c in s['by_horizon'].values():
                    for k in ('ew', 'liq'):
                        if c[k] and c[k].get('verdict') == 'insufficient':
                            assert c[k].get('win_rel') is None and c[k].get('mean_excess') is None
