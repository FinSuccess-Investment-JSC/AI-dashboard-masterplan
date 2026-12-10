import datetime as dt
import json
import random
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import power_backtest_nav as P  # noqa: E402


def synth(n=900, seed=3):
    random.seed(seed)
    d0, dates = dt.date(2018, 1, 1), []
    d = d0
    while len(dates) < n:
        if d.weekday() < 5:
            dates.append(d.isoformat())
        d += dt.timedelta(days=1)
    lv, b, x, y = [], [], 100.0, 100.0
    for _ in dates:
        x *= 1 + random.gauss(0.0004, 0.012)
        y *= 1 + random.gauss(0.0002, 0.009)
        lv.append(x)
        b.append(y)
    sigs = [{'id': 'u1', 'date': dates[100], 'direction': 'up'}, {'id': 'd1', 'date': dates[300], 'direction': 'down'},
            {'id': 'u2', 'date': dates[450], 'direction': 'up'}, {'id': 'd2', 'date': dates[700], 'direction': 'down'}]
    return dates, lv, b, sigs


def run(dates, lv, b, sigs, hi, cost=0.002):
    widx = P.weekly_index(dates, 0, hi)
    tr = P.trades_for(dates, lv, b, sigs, 'signal', hi)
    nav, pos = P.sim_daily(lv, tr, lambda i: cost, lambda i: cost, hi=hi)
    return P.to_weekly(nav, widx, widx[0]), [dates[i] for i in widx], tr


def test_weekly_last_session_of_week():
    dates, *_ = synth(900)
    w = P.weekly_index(dates)
    assert all(dt.date.fromisoformat(dates[i]).weekday() == 4 for i in w[:-1])


def test_entry_is_next_session_after_signal_and_cost_applied():
    dates, lv, b, sigs = synth()
    tr = P.trades_for(dates, lv, b, sigs, 'signal')
    assert dates[tr[0]['entry_i']] > sigs[0]['date']
    assert tr[0]['entry_i'] == 101

    assert tr[0]['exit_i'] == 233  # hết hạn 6 tháng trước tín hiệu giảm (index 300)
    g, _ = P.sim_daily(lv, tr)
    n, _ = P.sim_daily(lv, tr, lambda i: 0.002, lambda i: 0.002)
    assert n[-1] < g[-1]
    assert g[233] == pytest.approx(lv[233] / lv[101])
    assert g[50] == 1.0  # tiền mặt lãi 0%


def test_no_lookahead_truncation():
    dates, lv, b, sigs = synth()
    full, fd, _ = run(dates, lv, b, sigs, len(dates))
    for cut in (150, 320, 500, 720):
        part, pd_, _ = run(dates, lv, b, sigs, cut)
        k = len(part)
        assert pd_ == fd[:k]
        # tuần cuối của bản cắt có thể chưa đủ tuần; so tới tuần áp chót
        assert part[:k - 1] == pytest.approx(full[:k - 1])


def test_rolling_excess_compounded_not_additive():
    dates = ['2020-01-03', '2020-04-03', '2020-07-03']
    nav = [100, 150, 150]
    bench = [100, 120, 120]
    r = P.rolling_excess(nav, bench, dates, 3)
    assert r[0] is None
    assert r[1] == pytest.approx(1.5 / 1.2 - 1, abs=1e-4)


def test_drawdown_and_episodes():
    dates = [f'2020-01-{d:02d}' for d in range(1, 11)]
    nav = [100, 110, 90, 80, 95, 111, 100, 105, 90, 95]
    dd = P.drawdown(nav)
    assert dd[3] == pytest.approx(80 / 110 - 1, abs=1e-4)
    eps = P.episodes(nav, dates, 'x', 0.1)
    assert eps[0]['trough'] == dates[3] and eps[0]['recovered'] == dates[5]
    assert eps[0]['weeks_peak_to_trough'] == 2 and eps[0]['weeks_to_recover'] == 2
    assert eps[1]['recovered'] is None  # 111 -> 90 chưa phục hồi


def test_b_before_a_dropped():
    ev = [{'type': 'downturn', 'signal_period': '2022-06', 'A': {'date': '2022-08-10'}, 'B': {'date': '2022-07-18'}},
          {'type': 'upturn', 'signal_period': '2022-09', 'A': {'date': '2022-10-06'}, 'B': {'date': '2023-01-30'}}]
    a, b = P.signals_from_events(ev)
    assert len(a) == 2 and [s['date'] for s in b] == ['2023-01-30']


DATA = ROOT / 'data/power-backtest-nav.json'


@pytest.mark.skipif(not DATA.exists(), reason='chưa sinh data')
def test_output_schema():
    d = json.loads(DATA.read_text(encoding='utf-8'))
    n = len(d['dates'])
    assert d['schema'] == 'power-bt-nav/1' and set(d['views']) == {'all', 'hydro', 'coal', 'gas', 're'}
    assert len(d['bench']['vnindex']['nav']) == n and d['bench']['vnindex']['basis'] == 'price'
    for v in d['views'].values():
        for s in v['strategies'].values():
            if s:
                assert len(s['nav']) == len(s['pos']) == n
        for var in (v['liquidity'] or {}).get('variants', {}).values():
            assert len(var['nav']) == n
    assert d['views']['re']['strategies']['early'] is None and 'early' in d['views']['re']['unavailable']


@pytest.mark.skipif(not DATA.exists(), reason='chưa sinh data')
def test_reconcile_with_research_trades():
    res, cyc = P.load_js(ROOT / 'data/power-cycle-research.js'), P.load_js(ROOT / 'data/power-cycle.js')
    cal, bl = res['daily_dates'], res['daily_vnindex']
    sa, _ = P.signals_from_events(cyc['views']['all']['events'])
    tr = P.trades_for(cal, res['views']['all']['daily']['p'], bl, sa, 'signal')
    ref = [t for t in res['views']['all']['strategies']['after_A']['trades'] if 'entry' in t]
    assert [(cal[t['entry_i']], cal[t['exit_i']]) for t in tr] == [(t['entry'], t['exit']) for t in ref]
    assert [round(t['gross'], 3) for t in tr] == pytest.approx([t['gross'] for t in ref], abs=2e-3)
