"""Kiểm thử scripts/cycle_engine.py bằng dữ liệu nhỏ, giá trị kỳ vọng tính tay."""
import datetime as dt
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import cycle_engine as ce  # noqa: E402


def sessions(start, n):
    """n ngày làm việc liên tiếp từ start (YYYY-MM-DD)."""
    d = dt.date.fromisoformat(start)
    out = []
    while len(out) < n:
        if d.weekday() < 5:
            out.append(d.isoformat())
        d += dt.timedelta(days=1)
    return out


def px(rows):
    return ce.Prices(rows)


class GrowthTests(unittest.TestCase):
    def test_basic(self):
        self.assertAlmostEqual(ce.growth(110, 100), 0.10)
        self.assertAlmostEqual(ce.growth(50, 100), -0.50)

    def test_none_zero_negative_base(self):
        self.assertIsNone(ce.growth(None, 100))
        self.assertIsNone(ce.growth(100, None))
        self.assertIsNone(ce.growth(100, 0))
        self.assertIsNone(ce.growth(100, -5))
        self.assertIsNone(ce.growth(-3, -5))

    def test_min_base(self):
        self.assertIsNone(ce.growth(10, 4, min_base=5))
        self.assertAlmostEqual(ce.growth(10, 5, min_base=5), 1.0)

    def test_zero_cur_is_valid(self):
        self.assertAlmostEqual(ce.growth(0, 100), -1.0)


class RollSumTests(unittest.TestCase):
    def test_sum_and_gap(self):
        s = {'2020-01': 1, '2020-02': 2, '2020-03': 3, '2020-05': 5, '2020-06': 6}
        out = ce.roll_sum(s, 3, ce.month_add)
        self.assertIsNone(out['2020-01'])       # thiếu 2019-11, 2019-12
        self.assertIsNone(out['2020-02'])
        self.assertEqual(out['2020-03'], 6)
        self.assertIsNone(out['2020-05'])       # thiếu 2020-04: không bắc cầu
        self.assertIsNone(out['2020-06'])       # cửa sổ 06,05,04: thiếu 04

    def test_explicit_none_value(self):
        s = {'2020-01': 1, '2020-02': None, '2020-03': 3, '2020-04': 4, '2020-05': 5}
        out = ce.roll_sum(s, 3, ce.month_add)
        self.assertIsNone(out['2020-03'])
        self.assertIsNone(out['2020-04'])
        self.assertEqual(out['2020-05'], 12)

    def test_quarter_step(self):
        s = {'2020Q1': 1, '2020Q2': 2, '2020Q3': 3}
        self.assertEqual(ce.roll_sum(s, 2, ce.q_add)['2020Q3'], 5)

    def test_yoy(self):
        s = {'2019-03': 100, '2020-03': 120}
        y = ce.yoy(s, 12, ce.month_add)
        self.assertIsNone(y['2019-03'])
        self.assertAlmostEqual(y['2020-03'], 0.2)


class PeriodTests(unittest.TestCase):
    def test_periods(self):
        self.assertEqual(ce.month_add('2020-01', -1), '2019-12')
        self.assertEqual(ce.month_add('2020-11', 3), '2021-02')
        self.assertEqual(ce.q_add('2020Q1', -1), '2019Q4')
        self.assertEqual(ce.q_end('2020Q2'), '2020-06-30')
        self.assertEqual(ce.month_end('2020-02'), '2020-02-29')
        self.assertEqual(ce.add_months_date('2020-01-31', 1), '2020-02-29')
        self.assertEqual(ce.add_months_date('2020-03-15', -3), '2019-12-15')


class ClassifyTests(unittest.TestCase):
    def test_four_phases(self):
        self.assertEqual(ce.classify(0.05, 0.02), 'expansion')
        self.assertEqual(ce.classify(0.05, -0.02), 'slowdown')
        self.assertEqual(ce.classify(-0.05, 0.02), 'recovery')
        self.assertEqual(ce.classify(-0.05, -0.02), 'contraction')

    def test_dead_band(self):
        self.assertEqual(ce.classify(0.005, 0.005), 'unclear')
        self.assertEqual(ce.classify(-0.005, -0.009), 'unclear')
        self.assertEqual(ce.classify(0.0, 0.0), 'unclear')
        # chỉ cần một trong hai vượt ngưỡng là có pha
        self.assertEqual(ce.classify(0.005, 0.02), 'expansion')
        self.assertEqual(ce.classify(0.02, 0.005), 'expansion')
        self.assertEqual(ce.classify(0.02, -0.005), 'slowdown')

    def test_missing(self):
        self.assertEqual(ce.classify(None, 0.1), 'unclear')
        self.assertEqual(ce.classify(0.1, None), 'unclear')

    def test_regime(self):
        self.assertEqual(ce.regime('recovery'), 'up')
        self.assertEqual(ce.regime('expansion'), 'up')
        self.assertEqual(ce.regime('slowdown'), 'down')
        self.assertEqual(ce.regime('contraction'), 'down')
        self.assertIsNone(ce.regime('unclear'))


def months(n, start='2020-01'):
    return [ce.month_add(start, i) for i in range(n)]


class PhasePathTests(unittest.TestCase):
    def run_path(self, gl, confirm=2):
        ps = months(len(gl))
        g = dict(zip(ps, gl))
        known = {p: 'K' + p for p in ps}
        rows, ev = ce.phase_path(ps, g, 1, ce.month_add, known, confirm)
        return ps, rows, ev

    def test_confirm_two_and_signal_known(self):
        # g: m0 -.10 | m1 -.05 rec | m2 -.02 rec -> upturn | m3 +.03 exp | m4 +.01 slow | m5 -.04 contr -> downturn
        ps, rows, ev = self.run_path([-0.10, -0.05, -0.02, 0.03, 0.01, -0.04])
        self.assertEqual([r['phase'] for r in rows],
                         ['unclear', 'recovery', 'recovery', 'expansion', 'slowdown', 'contraction'])
        self.assertEqual(len(ev), 2)
        self.assertEqual((ev[0]['type'], ev[0]['first_period'], ev[0]['signal_period']),
                         ('upturn', ps[1], ps[2]))
        self.assertEqual(ev[0]['signal_known'], 'K' + ps[2])   # ngày biết của kỳ xác nhận, không phải kỳ đầu
        self.assertIsNone(ev[0]['from'])
        self.assertEqual((ev[1]['type'], ev[1]['first_period'], ev[1]['signal_period']),
                         ('downturn', ps[4], ps[5]))
        self.assertEqual(ev[1]['from'], 'up')
        self.assertEqual(ev[1]['signal_known'], 'K' + ps[5])
        self.assertEqual([r['signal'] for r in rows], [False, False, True, False, False, True])
        self.assertEqual([r['regime'] for r in rows], [None, None, 'up', 'up', 'up', 'down'])

    def test_consecutive_months_single_event(self):
        # 5 tháng liên tiếp cùng chế độ up -> đúng 1 sự kiện
        _, _, ev = self.run_path([-0.10, -0.06, -0.03, 0.02, 0.05, 0.09])
        self.assertEqual(len(ev), 1)

    def test_single_month_blip_no_event(self):
        # up 1 tháng rồi down: không đủ confirm=2 -> chỉ down xác nhận được ở cuối
        _, rows, ev = self.run_path([0.10, 0.05, 0.08, 0.02, 0.01])
        # m1 slowdown(down), m2 expansion(up) blip, m3 slowdown, m4 slowdown(d=-0.01 -> down)
        self.assertEqual([r['phase'] for r in rows][1:3], ['slowdown', 'expansion'])
        self.assertEqual([e['type'] for e in ev], ['downturn'])
        self.assertEqual(ev[0]['signal_period'], '2020-05')  # m1 down, m2 up (reset), m3 down, m4 down -> signal m4
    def test_stable_is_neutral_between_same_regime(self):
        dbs = {'method': 'fixed', 'g': 0.0, 'd': 0.015}
        ps = months(5)
        # g: m0 .10 | m1 .13 exp(d .03) | m2 .135 stable(d .005) | m3 .17 exp(d .035)
        g = dict(zip(ps, [0.10, 0.13, 0.135, 0.17, 0.18]))
        known = {p: 'K' + p for p in ps}
        rows, ev = ce.phase_path(ps, g, 1, ce.month_add, known, 2, deadband=dbs)
        self.assertEqual([r['phase'] for r in rows][1:4], ['expansion', 'stable', 'expansion'])
        self.assertEqual(len(ev), 1)
        self.assertEqual((ev[0]['first_period'], ev[0]['signal_period']), (ps[1], ps[3]))

    def test_stable_between_opposite_regimes_resets(self):
        dbs = {'method': 'fixed', 'g': 0.0, 'd': 0.015}
        ps = months(5)
        # m1 exp(up), m2 stable, m3 slowdown(down), m4 slowdown(down): up bị reset -> chỉ downturn ở m4
        g = dict(zip(ps, [0.10, 0.13, 0.135, 0.10, 0.07]))
        rows, ev = ce.phase_path(ps, g, 1, ce.month_add, {p: 'K' for p in ps}, 2, deadband=dbs)
        self.assertEqual([e['type'] for e in ev], ['downturn'])
        self.assertEqual(ev[0]['signal_period'], ps[4])

    def test_none_breaks_run(self):
        ps, rows, ev = self.run_path([-0.10, -0.05, None, -0.02, 0.0])
        # m1 recovery, m2 None (unclear, resets), m3 d=None unclear, m4 d=None? prev m3 None -> unclear
        self.assertEqual(ev, [])

    def test_confirm_three(self):
        _, _, ev = self.run_path([-0.10, -0.06, -0.03, -0.01, 0.02], confirm=3)
        self.assertEqual(len(ev), 1)
        self.assertEqual(ev[0]['first_period'], '2020-02')
        self.assertEqual(ev[0]['signal_period'], '2020-04')


class BasketTests(unittest.TestCase):
    def setUp(self):
        self.cal = sessions('2019-12-02', 90)   # tới đầu tháng 4/2020
        self.i = {d: k for k, d in enumerate(self.cal)}

    def series(self, f, start=0):
        return px([(d, f(d)) for k, d in enumerate(self.cal) if k >= start])

    def test_equal_weight_drift_and_quarterly(self):
        def pa(d):
            return 10 if d < '2019-12-30' else 20 if d < '2020-01-03' else 40
        prices = {'A': self.series(pa), 'B': self.series(lambda d: 10)}
        basket, log = ce.equal_weight_basket(self.cal, prices, lambda d: ['A', 'B'])
        nav = dict(basket)
        # phiên thứ 20 = 2019-12-27: lần dựng rổ đầu, NAV = 100, mỗi mã 50
        self.assertEqual(self.cal[19], '2019-12-27')
        self.assertEqual(basket[0][0], '2019-12-27')
        self.assertAlmostEqual(nav['2019-12-27'], 100.0)
        self.assertAlmostEqual(nav['2019-12-30'], 150.0)    # 5*20 + 5*10
        # 2020-01-01 (phiên đầu tháng 1): tái cân bằng, NAV bảo toàn = 150 -> A 3.75 cp, B 7.5 cp
        self.assertAlmostEqual(nav['2020-01-01'], 150.0)
        # 2020-01-03: A=40 -> 3.75*40 + 7.5*10 = 225 (không tái cân bằng giữa kỳ; buy&hold cũ cho 250)
        self.assertAlmostEqual(nav['2020-01-03'], 225.0)
        self.assertEqual([x['date'] for x in log][:3], ['2019-12-27', '2020-01-01', '2020-04-01'])
        # tháng 2, 3 không tái cân bằng
        self.assertEqual(len(log), 3)
        self.assertAlmostEqual(nav['2020-03-31'], 225.0)
        self.assertAlmostEqual(nav['2020-04-01'], 225.0)

    def test_equal_weights_at_rebalance(self):
        # sau tái cân bằng 2020-01-01 hai mã có giá trị bằng nhau: A=20, B=10 giữ nguyên -> NAV không đổi
        prices = {'A': self.series(lambda d: 10 if d < '2019-12-30' else 20),
                  'B': self.series(lambda d: 10)}
        basket, _ = ce.equal_weight_basket(self.cal, prices, lambda d: ['A', 'B'])
        nav = dict(basket)
        # B tăng gấp đôi sau 01-01 -> 3.75*20 + 7.5*20 = 225  (khẳng định 7.5 cp B, 3.75 cp A)
        prices['B'] = self.series(lambda d: 10 if d < '2020-01-03' else 20)
        nav2 = dict(ce.equal_weight_basket(self.cal, prices, lambda d: ['A', 'B'])[0])
        self.assertAlmostEqual(nav2['2020-01-03'], 225.0)
        self.assertAlmostEqual(nav['2020-01-03'], 150.0)

    def test_suspended_ticker_keeps_last_price(self):
        pb = px([(d, 10 if d < '2019-12-30' else 8) for d in self.cal if d not in ('2019-12-30',)])
        prices = {'A': self.series(lambda d: 10 if d < '2019-12-30' else 12), 'B': pb}
        nav = dict(ce.equal_weight_basket(self.cal, prices, lambda d: ['A', 'B'])[0])
        self.assertAlmostEqual(nav['2019-12-30'], 5 * 12 + 5 * 10)   # B giữ 10
        self.assertAlmostEqual(nav['2019-12-31'], 5 * 12 + 5 * 8)

    def test_join_after_20_sessions(self):
        def run(start_c):
            prices = {'A': self.series(lambda d: 10), 'B': self.series(lambda d: 10),
                      'C': self.series(lambda d: 10, start=start_c)}
            return ce.equal_weight_basket(self.cal, prices, lambda d: ['A', 'B', 'C'])[1]
        # 2020-01-01 là phiên chỉ số 22 -> C bắt đầu ở 3 có đúng 20 phiên; bắt đầu ở 4 chỉ 19
        self.assertEqual(self.cal[22], '2020-01-01')
        log = run(3)
        self.assertEqual(log[0]['tickers'], ['A', 'B'])     # 2019-12-27: C mới 17 phiên
        self.assertEqual(log[1]['date'], '2020-01-01')
        self.assertEqual(log[1]['tickers'], ['A', 'B', 'C'])
        log = run(4)
        self.assertEqual(log[1]['tickers'], ['A', 'B'])
        self.assertEqual(log[2]['date'], '2020-04-01')
        self.assertEqual(log[2]['tickers'], ['A', 'B', 'C'])

    def test_no_eligible_no_output(self):
        prices = {'A': self.series(lambda d: 10)}
        basket, _ = ce.equal_weight_basket(self.cal, prices, lambda d: ['A'])
        self.assertEqual(basket[0][0], self.cal[19])
        self.assertEqual(len(basket), len(self.cal) - 19)


class PathStatsTests(unittest.TestCase):
    def setUp(self):
        self.idx = px([('2020-01-02', 90), ('2020-01-03', 100), ('2020-01-15', 120),
                       ('2020-02-01', 80), ('2020-02-03', 110)])
        self.bench = px([('2020-01-02', 900), ('2020-01-03', 1000), ('2020-02-03', 1050)])

    def test_entry_after_signal_and_stats(self):
        s = ce.path_stats(self.idx, self.bench, '2020-01-02', 1)
        self.assertEqual(s['entry'], '2020-01-03')        # phiên SAU ngày tín hiệu (01-02 là phiên giao dịch)
        self.assertEqual(s['end'], '2020-02-03')
        self.assertAlmostEqual(s['ret'], 0.10)
        self.assertAlmostEqual(s['bench'], 0.05)
        self.assertAlmostEqual(s['excess_pp'], 5.0)
        self.assertAlmostEqual(s['mdd'], 80 / 120 - 1)    # đỉnh 120 -> đáy 80

    def test_signal_on_non_session_date(self):
        s = ce.path_stats(self.idx, self.bench, '2020-01-01', 1)
        self.assertEqual(s['entry'], '2020-01-02')

    def test_incomplete_holding_returns_none(self):
        self.assertIsNone(ce.path_stats(self.idx, self.bench, '2020-01-02', 3))
        self.assertIsNone(ce.path_stats(self.idx, self.bench, '2020-02-03', 1))   # không còn phiên sau

    def test_end_on_or_before(self):
        idx = px([('2020-01-03', 100), ('2020-02-02', 105), ('2020-02-05', 200)])
        s = ce.path_stats(idx, self.bench, '2020-01-02', 1)   # end_d = 2020-02-03 -> phiên 02-02
        self.assertEqual(s['end'], '2020-02-02')
        self.assertAlmostEqual(s['ret'], 0.05)

    def test_mdd_monotone_up_is_zero(self):
        idx = px([('2020-01-03', 100), ('2020-01-20', 110), ('2020-02-03', 120)])
        self.assertEqual(ce.path_stats(idx, self.bench, '2020-01-02', 1)['mdd'], 0.0)

    def test_max_drawdown_helper(self):
        self.assertAlmostEqual(ce.max_drawdown([100, 120, 90, 130, 104]), 90 / 120 - 1)
        self.assertEqual(ce.max_drawdown([1, 2, 3]), 0.0)


class EarlyVsWaitTests(unittest.TestCase):
    def setUp(self):
        self.idx = px([('2020-01-02', 100), ('2020-02-03', 120), ('2020-03-02', 150),
                       ('2020-07-02', 180), ('2020-07-20', 200)])

    def test_b_inside_window(self):
        r = ce.early_vs_wait(self.idx, '2020-01-01', '2020-02-03', 6)
        self.assertEqual(r['entry'], '2020-01-02')
        self.assertEqual(r['end'], '2020-07-02')
        self.assertEqual(r['wait_entry'], '2020-03-02')       # phiên đầu tiên SAU B
        self.assertAlmostEqual(r['early'], 0.80)
        self.assertAlmostEqual(r['wait'], 0.20)
        self.assertAlmostEqual(r['diff_pp'], 60.0)

    def test_b_after_end_stays_cash(self):
        r = ce.early_vs_wait(self.idx, '2020-01-01', '2020-07-10', 6)
        self.assertIsNone(r['wait_entry'])
        self.assertAlmostEqual(r['wait'], 0.0)
        self.assertAlmostEqual(r['diff_pp'], 80.0)
        r = ce.early_vs_wait(self.idx, '2020-01-01', '2021-01-01', 6)
        self.assertIsNone(r['wait_entry'])

    def test_b_on_end_date_has_no_session_inside(self):
        # B = 2020-07-02 (= ngày kết thúc): phiên sau B là 07-20 > end -> chờ giữ tiền
        r = ce.early_vs_wait(self.idx, '2020-01-01', '2020-07-02', 6)
        self.assertIsNone(r['wait_entry'])

    def test_b_before_a_same_as_early(self):
        r = ce.early_vs_wait(self.idx, '2020-01-01', '2019-12-01', 6)
        self.assertEqual(r['wait_entry'], r['entry'])
        self.assertAlmostEqual(r['diff_pp'], 0.0)

    def test_b_none(self):
        r = ce.early_vs_wait(self.idx, '2020-01-01', None, 6)
        self.assertIsNone(r['wait_entry'])
        self.assertAlmostEqual(r['wait'], 0.0)

    def test_incomplete_horizon(self):
        self.assertIsNone(ce.early_vs_wait(self.idx, '2020-02-01', None, 6))
        self.assertIsNone(ce.early_vs_wait(self.idx, '2020-07-20', None, 6))

    def test_cash_rate(self):
        r = ce.early_vs_wait(self.idx, '2020-01-01', None, 6, cash_rate=0.10)
        days = (dt.date(2020, 7, 2) - dt.date(2020, 1, 2)).days
        self.assertAlmostEqual(r['wait'], 1.10 ** (days / 365) - 1)


class PreReturnTests(unittest.TestCase):
    def test_pre_return(self):
        idx = px([('2019-10-01', 100), ('2019-12-30', 110), ('2020-01-02', 121)])
        bench = px([('2019-10-01', 1000), ('2020-01-02', 900)])
        r = ce.pre_return(idx, bench, '2020-01-02', 3)
        self.assertAlmostEqual(r['ret'], 0.21)
        self.assertAlmostEqual(r['bench'], -0.10)
        self.assertAlmostEqual(r['excess_pp'], 31.0)

    def test_none_when_no_history(self):
        idx = px([('2020-01-02', 100), ('2020-02-03', 110)])
        bench = px([('2020-01-02', 1000)])
        self.assertIsNone(ce.pre_return(idx, bench, '2020-02-03', 3))   # i0 = None
        self.assertIsNone(ce.pre_return(idx, bench, '2019-12-01', 3))

    def test_uses_last_session_on_or_before_signal(self):
        idx = px([('2019-10-01', 100), ('2020-01-02', 110), ('2020-01-10', 500)])
        bench = px([('2019-10-01', 1000), ('2020-01-02', 1000)])
        r = ce.pre_return(idx, bench, '2020-01-05', 3)    # không dùng giá 01-10 (sau tín hiệu)
        self.assertAlmostEqual(r['ret'], 0.10)


class SummarizeTests(unittest.TestCase):
    def test_summarize(self):
        self.assertEqual(ce.summarize([None]), {'n': 0})
        self.assertEqual(ce.summarize([3, 1, None, 2, 10]),
                         {'n': 4, 'median': 2.5, 'min': 1, 'max': 10})


if __name__ == '__main__':
    unittest.main()
