"""Tests builder Chu kỳ ngành chung (scripts/sector_cycle_build.py). Chạy: PYTHONUTF8=1 python -m pytest tests/test_sector_cycle_build.py"""
import copy
import json
import math
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402
import cycle_engine as ce  # noqa: E402
import sector_cycle_build as B  # noqa: E402


def months(start='2016-01', n=96):
    out, p = [], start
    for _ in range(n):
        out.append(p)
        p = ce.month_add(p, 1)
    return out


def make_series(n=96, seed=1, amp=0.3, period=36):
    """Chuỗi tháng có chu kỳ + nhiễu; known = ngày 6 tháng sau."""
    rng = random.Random(seed)
    kn = A.known_day(6)
    return [{'p': p, 'v': 100 * (1 + amp * math.sin(2 * math.pi * i / period)) * (1 + 0.003 * i) + rng.uniform(-2, 2), 'known': kn(p)}
            for i, p in enumerate(months(n=n))]


def make_fin(rows, n_q=32):
    """BCTC giả: doanh thu/LNST bám chỉ báo (có độ trễ 1 quý) để kiểm định có tín hiệu thật."""
    qs, p = [], '2017Q1'
    for _ in range(n_q):
        qs.append(p)
        p = ce.q_add(p, 1)
    by = {x['p']: x['v'] for x in rows}
    data = {}
    for t, k in (('AAA', 1.0), ('BBB', 0.6)):
        rev, gross, npat = [], [], []
        for q in qs:
            em = f"{q[:4]}-{int(q[5]) * 3:02d}"
            v = by.get(ce.month_add(em, -1)) or 100
            rev.append(k * v * 10)
            gross.append(k * v * 1.2)
            npat.append(k * v * 0.5)
        data[t] = {'revenue': rev, 'gross': gross, 'npat_parent': npat}
    return {'companies': [{'ticker': 'AAA', 'group': 'g1'}, {'ticker': 'BBB', 'group': 'g1'}], 'consolidation': [],
            'periods': qs, 'data': data}


def cfg_for(series, mode='cycle', fin=True, extra=None):
    c = {
        'key': 'demo', 'page': 'Demo', 'label': 'Demo', 'mode': mode, 'mode_reason': 'test',
        'phase': {'lag': 1, 'confirm': 2, 'band_g': 0.01, 'band_d': 0.01},
        'ops': {'o1': {'label': 'Op', 'unit': 'u', 'source': 's', 'adapter': lambda: series}},
        'views': {'all': {'label': 'Toàn ngành', 'groups': ['g1'], 'op': 'o1'}}, 'view_order': ['all'],
        'indicators': [{'id': 'i1', 'label': 'I1', 'unit': 'u', 'role': 'leading', 'direction': 1, 'transform': 'yoy3m',
                        'status': 'actual', 'views': ['all'], 'adapter': lambda: series, 'lag_range': [0, 3]}],
        'drivers': [], 'validation': {'min_n': 16},
    }
    if fin:
        c['fin'] = {'obj': make_fin(series)}
    if extra:
        c.update(extra)
    return c


def test_schema_keys_for_ui():
    out = B.build(cfg_for(make_series()))
    assert not B.check_output(out)
    for k in B.REQUIRED_TOP:
        assert k in out
    assert out['schema'] == 'sector-cycle/1'
    v = out['views']['all']
    for k in ('no_phase', 'label', 'tickers', 'fin_tickers', 'op', 'fin', 'basket', 'events'):
        assert k in v
    for k in ('p', 'v', 'sum3', 'g3', 'g1', 'd', 'phase', 'regime', 'signal', 'known'):
        assert k in v['op']['rows'][0]
    ind = out['indicators'][0]
    for k in ('id', 'label', 'unit', 'freq', 'role', 'direction', 'transform', 'status', 'rows', 'views'):
        assert k in ind
    assert set(ind['rows'][-1]) >= {'p', 'v', 'known', 't', 'z', 'pct'}
    json.dumps(out)  # JSON-able


def test_missing_data_is_null_not_zero():
    s = make_series()
    holes = [dict(x, v=None) if x['p'] in ('2020-05', '2020-06') else x for x in s]
    out = B.build(cfg_for(holes, fin=False))
    rows = {x['p']: x for x in out['views']['all']['op']['rows']}
    assert rows['2020-05']['v'] is None and rows['2020-06']['sum3'] is None
    assert rows['2020-07']['g3'] is None  # cửa sổ 3 tháng chứa tháng thiếu
    assert rows['2021-05']['g3'] is None  # nền năm trước thiếu
    assert out['validation']['items'] == [] or all(i['verdict'] == 'insufficient' for i in out['validation']['items'])
    assert out['views']['all']['fin'] == []
    assert out['views']['all']['basket'] == []
    assert any('Thiếu file BCTC' in n for n in out['data_quality']['notes'])


def test_no_lookahead_as_of():
    """Cắt dữ liệu tại ngày T (as_of) cho cùng pha với bản đầy đủ ở mọi tháng đã biết trước T."""
    s = make_series()
    full = B.build(cfg_for(s, fin=False))
    t = '2021-06-30'
    part = B.build(cfg_for(s, fin=False), as_of=t)
    fr = {x['p']: x for x in full['views']['all']['op']['rows']}
    for x in part['views']['all']['op']['rows']:
        assert x['known'] is None or x['known'] <= t
        for k in ('phase', 'regime', 'g3', 'signal'):
            assert x[k] == fr[x['p']][k], (x['p'], k)
    fe = [e for e in full['views']['all']['events'] if e['signal_known'] <= t]
    pe = part['views']['all']['events']
    assert [(e['type'], e['signal_period']) for e in fe] == [(e['type'], e['signal_period']) for e in pe]


def test_delaying_known_never_moves_signal_earlier():
    s = make_series()
    base = B.build(cfg_for(s, fin=False))['views']['all']['events']
    late = [dict(x, known=(A.known_day(20, 2)(x['p']))) for x in s]
    lev = B.build(cfg_for(late, fin=False))['views']['all']['events']
    assert [(e['type'], e['signal_period']) for e in base] == [(e['type'], e['signal_period']) for e in lev]
    for a, b in zip(base, lev):
        assert b['signal_known'] > a['signal_known']  # đổi known chỉ làm ngày muộn hơn, pha không đổi sớm hơn


def test_known_of_window_is_max_of_components():
    s = make_series()
    rows = B.build(cfg_for(s, fin=False))['views']['all']['op']['rows']
    kn = {x['p']: x['known'] for x in s}
    for x in rows[3:20]:
        want = max(kn[ce.month_add(x['p'], -i)] for i in range(3))
        assert x['known'] == want


def test_idempotent_write(tmp_path):
    out = B.build(cfg_for(make_series()), now='2026-01-01T00:00:00Z')
    (tmp_path / 'data' / 'cycle').mkdir(parents=True)
    assert B.write_output('demo', out, root=tmp_path) == 'written'
    p = tmp_path / 'data/cycle/demo.json'
    b1 = p.read_bytes()
    again = B.build(cfg_for(make_series()), now='2027-05-05T00:00:00Z')
    assert B.write_output('demo', again, root=tmp_path) == 'unchanged'
    assert p.read_bytes() == b1
    js = (tmp_path / 'data/cycle/demo.js').read_text(encoding='utf-8')
    assert js.startswith('window.SECTOR_CYCLE=window.SECTOR_CYCLE||{};window.SECTOR_CYCLE["demo"]=')


def test_empty_data_does_not_overwrite(tmp_path):
    good = B.build(cfg_for(make_series()))
    (tmp_path / 'data' / 'cycle').mkdir(parents=True)
    B.write_output('demo', good, root=tmp_path)
    before = (tmp_path / 'data/cycle/demo.json').read_bytes()
    empty = B.build(cfg_for([], fin=False))
    try:
        B.write_output('demo', empty, root=tmp_path)
        raise AssertionError('phải từ chối ghi')
    except SystemExit:
        pass
    assert (tmp_path / 'data/cycle/demo.json').read_bytes() == before
    short = B.build(cfg_for(make_series()[:20], fin=False))  # co hẹp > 50% -> từ chối
    try:
        B.write_output('demo', short, root=tmp_path)
        raise AssertionError('phải từ chối ghi')
    except SystemExit:
        pass


def test_momentum_mode_has_no_phase():
    out = B.build(cfg_for(make_series(), mode='momentum'))
    assert out['mode'] == 'momentum'
    v = out['views']['all']
    assert v['no_phase'] and v['events'] == []
    rows = v['op']['rows']
    assert all(x['phase'] is None and x['regime'] is None and not x['signal'] for x in rows)
    labs = {x.get('momentum_label') for x in rows}
    assert labs >= {'Tăng tốc', 'Chậm lại'} and labs <= {'Tăng tốc', 'Ổn định', 'Chậm lại', None}
    assert out['meta']['momentum_labels']['accel'] == 'Tăng tốc'


def test_cycle_phases_and_events_a_then_b():
    out = B.build(cfg_for(make_series()))
    v = out['views']['all']
    assert {x['phase'] for x in v['op']['rows']} >= {'expansion', 'slowdown', 'contraction', 'recovery'}
    assert v['events'], 'chu kỳ tổng hợp phải có sự kiện'
    for e in v['events']:
        assert e['type'] in ('upturn', 'downturn') and e['signal_known'] and 'A' in e and 'B' in e
        assert e['B']['status']  # luôn có trạng thái B (xác nhận / chờ / không xác nhận)


def test_validation_small_n_never_supported():
    s = make_series()
    c = cfg_for(s)
    c['fin']['obj'] = make_fin(s, n_q=10)  # chỉ 10 quý -> n nhỏ
    items = B.build(c)['validation']['items']
    assert items and all(i['verdict'] != 'supported' for i in items)
    assert all(i['verdict'] == 'insufficient' for i in items if i['corr'] is not None)


def test_validation_finds_real_lead_and_rejects_noise():
    s = make_series(n=130)
    c = cfg_for(s)
    c['fin']['obj'] = make_fin(s, n_q=40)
    c['validation'] = {'min_n': 16}
    good = [i for i in B.build(c)['validation']['items'] if i['target'] == 'revenue_yoy'][0]
    assert good['n'] >= 16 and good['corr'] > 0.8 and good['lag_m'] in (0, 1, 2) and good['verdict'] == 'supported'
    assert good['ci95'][0] > 0 and good['p_adj'] < 0.05
    rng = random.Random(5)
    noise = [dict(x, v=rng.uniform(50, 150)) for x in s]
    c2 = cfg_for(s)
    c2['fin']['obj'] = make_fin(s, n_q=40)
    c2['indicators'][0]['adapter'] = lambda: noise
    bad = [i for i in B.build(c2)['validation']['items']]
    assert all(i['verdict'] != 'supported' for i in bad)


def test_stats_helpers():
    assert abs(B.t_pvalue(2.0, 30) - 0.0546) < 0.002
    assert abs(B.t_pvalue(0.0, 10) - 1.0) < 1e-9
    assert B.holm([0.01, 0.04, None, 0.03]) == [0.03, 0.06, None, 0.06]
    x = [float(i) for i in range(20)]
    assert abs(B.pearson(x, [2 * v + 1 for v in x]) - 1) < 1e-12


def test_rolling_percentile_uses_only_past():
    rows = [{'p': p, 'v': float(i % 7), 'known': None} for i, p in enumerate(months(n=60))]
    a = A.rolling_percentile(rows)
    rows2 = rows[:40] + [dict(x, v=1000.0) for x in rows[40:]]
    b = A.rolling_percentile(rows2)
    for p in months(n=40):
        assert a[p] == b[p]
    z1, z2 = A.rolling_z(rows), A.rolling_z(rows2)
    for p in months(n=40):
        assert z1[p] == z2[p]


def test_outlier_flag_keeps_values():
    s = make_series()
    s[60] = dict(s[60], v=5000.0)
    ind, dq, _ = B.build_indicator({'id': 'x', 'label': 'x', 'unit': 'u', 'adapter': lambda: s, 'transform': 'level', 'status': 'actual'})
    row = next(r for r in ind['rows'] if r['p'] == s[60]['p'])
    assert row['v'] == 5000.0 and row['flag']  # gắn cờ, không xóa
    assert any(o['p'] == s[60]['p'] for o in dq['outliers'])


def test_steel_pilot_builds_and_is_valid():
    p = ROOT / 'data/cycle/steel.json'
    if not p.exists():
        return
    d = json.loads(p.read_text(encoding='utf-8'))
    assert not B.check_output(d)
    assert d['mode'] == 'cycle' and 4 <= len(d['indicators']) <= 8
    for i in d['indicators']:
        assert i['source'] and i['unit'] and (i['status'] != 'proxy' or i.get('formula'))
    assert all(it['verdict'] in ('supported', 'weak', 'insufficient') for it in d['validation']['items'])
    for it in d['validation']['items']:
        if it['n'] < d['validation']['method']['min_n']:
            assert it['verdict'] != 'supported'
