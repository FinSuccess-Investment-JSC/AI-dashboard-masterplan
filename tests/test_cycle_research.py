"""Kiểm thử scripts/cycle_research.py bằng dữ liệu tổng hợp (giá trị kỳ vọng biết trước).

Chạy: python -X utf8 tests/test_cycle_research.py
"""
import copy
import datetime as dt
import math
import random
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import cycle_research as cr  # noqa: E402


def sessions(start, n):
    d = dt.date.fromisoformat(start)
    out = []
    while len(out) < n:
        if d.weekday() < 5:
            out.append(d.isoformat())
        d += dt.timedelta(days=1)
    return out


def market(n, seed=1, sd=0.01, drift=0.0003):
    rnd = random.Random(seed)
    rm = [None] + [rnd.gauss(drift, sd) for _ in range(n - 1)]
    lv = [1000.0]
    for r in rm[1:]:
        lv.append(lv[-1] * (1 + r))
    return rm, lv


def levels(rets, start=20.0):
    lv = [start]
    for r in rets[1:]:
        lv.append(lv[-1] * (1 + r))
    return lv


def bars(cal, closes, value=2e9, skip=()):
    """[ngày, close, volume, value]; ngày trong skip không có bar (không giao dịch)."""
    return [[d, c, value / (c * 1000), value] for k, (d, c) in enumerate(zip(cal, closes)) if k not in skip]


class BetaTests(unittest.TestCase):
    def setUp(self):
        self.cal = sessions('2020-01-01', 700)
        self.rm, self.lm = market(700)
        rnd = random.Random(7)
        self.ri = [None] + [0.0002 + 1.5 * r + rnd.gauss(0, 0.002) for r in self.rm[1:]]
        self.li = levels(self.ri)

    def test_daily_beta_known(self):
        b = cr.beta_daily(self.cal, self.ri, self.rm, self.cal[600], 252)
        self.assertAlmostEqual(b['beta'], 1.5, delta=0.05)
        self.assertEqual(b['n'], 252)
        self.assertLess(b['end'], self.cal[600])           # chỉ phiên trước ngày đánh giá
        b126 = cr.beta_daily(self.cal, self.ri, self.rm, self.cal[600], 126)
        self.assertAlmostEqual(b126['beta'], 1.5, delta=0.07)

    def test_weekly_beta_known(self):
        for w in (52, 104):
            b = cr.beta_weekly(self.cal, self.li, self.lm, self.cal[650], w)
            self.assertIsNotNone(b, w)
            self.assertAlmostEqual(b['beta'], 1.5, delta=0.1)

    def test_dimson_recovers_lagged_beta(self):
        # mã phản ứng trễ: 0,5 cùng ngày + 0,7 trễ một phiên -> beta thật 1,2; OLS ngày thấy ~0,5
        ri = [None, None] + [0.5 * self.rm[t] + 0.7 * self.rm[t - 1] for t in range(2, 700)]
        d = cr.beta_dimson(self.cal, ri, self.rm, self.cal[650], 252)
        o = cr.beta_daily(self.cal, ri, self.rm, self.cal[650], 252)
        self.assertAlmostEqual(d['beta'], 1.2, delta=0.02)
        self.assertAlmostEqual(o['beta'], 0.5, delta=0.1)
        self.assertAlmostEqual(d['parts']['lag'], 0.7, delta=0.02)

    def test_no_future_data_in_beta(self):
        asof = self.cal[500]
        base = [cr.beta_daily(self.cal, self.ri, self.rm, asof, 252)['beta'],
                cr.beta_dimson(self.cal, self.ri, self.rm, asof, 252)['beta'],
                cr.beta_weekly(self.cal, self.li, self.lm, asof, 52)['beta']]
        ri2, rm2 = list(self.ri), list(self.rm)
        for t in range(500, 700):          # đổi dữ liệu từ chính ngày đánh giá trở đi
            ri2[t], rm2[t] = 0.5, -0.3
        li2, lm2 = list(self.li), list(self.lm)
        for t in range(500, 700):
            li2[t], lm2[t] = 99.0, 5.0
        new = [cr.beta_daily(self.cal, ri2, rm2, asof, 252)['beta'],
               cr.beta_dimson(self.cal, ri2, rm2, asof, 252)['beta'],
               cr.beta_weekly(self.cal, li2, lm2, asof, 52)['beta']]
        for a, b in zip(base, new):
            self.assertAlmostEqual(a, b, places=12)

    def test_report_prefers_dimson_when_illiquid(self):
        traded = [True] * 700
        for t in range(0, 700, 10):
            traded[t] = False                 # 90% phiên có giao dịch
        rep = cr.beta_report(self.cal, self.li, self.lm, self.cal[650], traded)
        self.assertEqual(rep['recommended'], 'dimson_252')
        rep2 = cr.beta_report(self.cal, self.li, self.lm, self.cal[650], [True] * 700)
        self.assertEqual(rep2['recommended'], 'daily_252')
        self.assertIn('Rf = 0', rep2['assumption'])

    def test_abnormal_before_after_beta(self):
        # mã = 2 × thị trường, không nhiễu: chênh thô dương khi thị trường tăng, abnormal sau beta ≈ 0
        ri = [None] + [2 * r for r in self.rm[1:]]
        b = cr.beta_daily(self.cal, ri, self.rm, self.cal[400], 252)['beta']
        self.assertAlmostEqual(b, 2.0, places=9)
        car, n = cr.abnormal(ri, self.rm, b, 400, 460)
        self.assertAlmostEqual(car, 0.0, places=9)
        self.assertEqual(n, 60)
        raw = sum(ri[t] - self.rm[t] for t in range(401, 461))
        self.assertAlmostEqual(raw, sum(self.rm[401:461]), places=9)


class ReturnTests(unittest.TestCase):
    def setUp(self):
        self.cal = sessions('2021-01-04', 8)

    def test_normalize_vnd_events(self):
        raw = [{'type': 'DIVIDEND', 'effectiveDate': '2021-01-06', 'dividend': 1000.0, 'ratio': 10.0},
               {'type': 'KINDDIV', 'effectiveDate': '2021-01-07', 'ratio': 7.32},
               {'type': 'STOCKDIV', 'effectiveDate': '2021-01-08', 'ratio': 5.0},
               {'type': 'ISSUE', 'effectiveDate': '2021-01-11', 'ratio': 12.0, 'price': 10000.0},
               {'type': 'ADPAYDATE', 'effectiveDate': '2021-01-05', 'dividend': 2000.0},
               {'type': 'LISTED', 'effectiveDate': '2021-01-05', 'numberOfShares': 1e6},
               {'type': 'DIVIDEND', 'effectiveDate': '2021-01-06', 'dividend': 1000.0, 'ratio': 10.0}]
        a = cr.normalize_vnd_events(raw)
        self.assertEqual([x['kind'] for x in a], ['cash', 'bonus', 'bonus', 'rights'])
        self.assertAlmostEqual(a[0]['cash'], 1.0)            # nghìn đồng
        self.assertAlmostEqual(a[1]['ratio'], 0.0732)
        self.assertAlmostEqual(a[3]['price'], 10.0)

    def test_cash_dividend_price_vs_total(self):
        closes = [10, 10, 9, 9, 9.9, 9.9, 9.9, 9.9]   # GDKHQ phiên 2, cổ tức 1
        tk = cr.Ticker(self.cal, bars(self.cal, closes), [{'ex_date': self.cal[2], 'kind': 'cash', 'cash': 1.0}])
        self.assertAlmostEqual(tk.lv_p[2] / tk.lv_p[1] - 1, -0.10)
        self.assertAlmostEqual(tk.lv_t[2] / tk.lv_t[1] - 1, 0.0)
        self.assertAlmostEqual(tk.lv_t[4] / tk.lv_t[0] - 1, 0.10)    # 9 -> 9,9 sau khi tái đầu tư
        self.assertAlmostEqual(tk.lv_p[4] / tk.lv_p[0] - 1, -0.01)

    def test_bonus_split_and_rights(self):
        closes = [10, 10, 5, 5, 5, 4, 4, 4]
        acts = [{'ex_date': self.cal[2], 'kind': 'bonus', 'ratio': 1.0},          # 1:1 -> giá lý thuyết 5
                {'ex_date': self.cal[5], 'kind': 'rights', 'ratio': 0.5, 'price': 2.0}]  # TERP=(5+1)/1,5=4
        tk = cr.Ticker(self.cal, bars(self.cal, closes), acts)
        self.assertAlmostEqual(tk.lv_p[-1], tk.lv_p[0])
        self.assertAlmostEqual(tk.lv_t[-1], tk.lv_t[0])
        self.assertEqual(len(tk.applied), 2)

    def test_rights_above_market_not_positive(self):
        closes = [10, 10, 10, 10, 10, 10, 10, 10]
        tk = cr.Ticker(self.cal, bars(self.cal, closes), [{'ex_date': self.cal[3], 'kind': 'rights', 'ratio': 0.5, 'price': 20.0}])
        self.assertAlmostEqual(tk.lv_p[-1], tk.lv_p[0])        # hệ số không vượt 1

    def test_event_on_non_trading_day_applies_next_bar(self):
        closes = [10, 10, 10, 9, 9, 9, 9, 9]
        tk = cr.Ticker(self.cal, bars(self.cal, closes, skip={2}),
                       [{'ex_date': self.cal[2], 'kind': 'cash', 'cash': 1.0}])
        self.assertFalse(tk.traded[2])
        self.assertEqual(tk.value[2], 0.0)
        self.assertEqual(tk.close[2], 10)                       # giá giữ nguyên
        self.assertAlmostEqual(tk.lv_t[2], tk.lv_t[1])
        self.assertAlmostEqual(tk.lv_t[3], tk.lv_t[1])          # áp cổ tức ở phiên có bar kế tiếp
        self.assertAlmostEqual(tk.lv_p[3] / tk.lv_p[1] - 1, -0.10)

    def test_crosscheck_adclose(self):
        closes = [10, 10, 9, 9, 9.9, 9.9, 9.9, 9.9]
        tk = cr.Ticker(self.cal, bars(self.cal, closes), [{'ex_date': self.cal[2], 'kind': 'cash', 'cash': 1.0}])
        ad = [[d, v] for d, v in zip(self.cal, tk.lv_t)]
        cc = cr.crosscheck_adclose(tk, ad)
        self.assertLess(cc['max_abs_diff'], 1e-12)
        self.assertAlmostEqual(cc['cum_diff_pp'], 0.0)
        # adClose kiểu VNDirect (P-D)/P: ngày GDKHQ lệch nhỏ, được báo
        ad2 = [[d, c * (0.9 if k < 2 else 1.0)] for k, (d, c) in enumerate(zip(self.cal, closes))]
        cc2 = cr.crosscheck_adclose(tk, ad2, tol=1e-6)
        self.assertEqual(cc2['n_over_tol'], 0)                   # 9/(10×0,9) = 1 khớp đúng
        ad3 = [[d, c] for d, c in zip(self.cal, closes)]          # adClose quên cổ tức
        self.assertGreater(cr.crosscheck_adclose(tk, ad3)['n_over_tol'], 0)

    def test_infer_actions_from_adclose(self):
        # adClose kiểu VNDirect: thưởng 1:1 ở phiên 2 (f=2), cổ tức tiền 5% ở phiên 5 (f=1/0,95); sự kiện phiên 6 đã biết
        closes = [10, 10, 5, 5, 5, 4.75, 4.5, 4.5]
        fac = [1 / (2 * (1 / 0.95) * 1.1)] * 2 + [1 / ((1 / 0.95) * 1.1)] * 3 + [1 / 1.1] + [1.0] * 2
        rows = [[d, c, c * f] for d, c, f in zip(self.cal, closes, fac)]
        known = [{'ex_date': self.cal[6], 'kind': 'bonus', 'ratio': 0.1}]
        acts, inf, un = cr.infer_actions_from_adclose(rows, known, match_sessions=0)
        self.assertEqual([(a['ex_date'], a['kind']) for a in inf], [(self.cal[2], 'bonus'), (self.cal[5], 'cash')])
        self.assertAlmostEqual(inf[0]['ratio'], 1.0)
        self.assertAlmostEqual(inf[1]['cash'], 5 * 0.05)
        self.assertEqual(len(acts), 3)
        self.assertEqual(un, [])
        tk = cr.Ticker(self.cal, bars(self.cal, closes), acts)
        cc = cr.crosscheck_adclose(tk, [[d, a] for d, _c, a in rows])
        self.assertLess(cc['max_abs_diff'], 0.003)

    def test_compare_to_index_flags(self):
        p = [100, 110]
        t = [100, 115]
        b = [100, 105]
        r = cr.compare_to_index(self.cal[:2], p, t, b, self.cal[0], self.cal[1])
        self.assertAlmostEqual(r['excess_pp_price'], 5.0)
        self.assertAlmostEqual(r['dividend_pp'], 5.0)
        self.assertTrue(r['benchmark_mismatch_total'])
        self.assertNotIn('excess_pp_total', r)


class LiquidityTests(unittest.TestCase):
    def test_stats_and_stale(self):
        cal = sessions('2021-01-04', 150)
        closes = [10.0] * 150
        skip = set(range(100, 150, 5))                           # 10/50 phiên cuối không giao dịch
        tk = cr.Ticker(cal, bars(cal, closes, value=2e9, skip=skip))
        q = tk and cr.liquidity(tk, 149, (20, 60, 120))
        self.assertEqual(q['listed_sessions'], 150)
        self.assertAlmostEqual(q['trade_freq'][20], 16 / 20)
        self.assertAlmostEqual(q['stale_share'][60], 10 / 60)
        self.assertEqual(q['median_value'][60], 2e9)
        self.assertTrue(q['complete'][120])
        q2 = cr.liquidity(tk, 50, (120,))
        self.assertFalse(q2['complete'][120])

    def test_unknown_liquidity(self):
        cal = sessions('2021-01-04', 30)
        tk = cr.Ticker(cal, [[d, 10.0] for d in cal])            # chưa có khối lượng
        q = cr.liquidity(tk, 29, (20,))
        self.assertIsNone(q['median_value'][20])
        self.assertFalse(q['known'])


def universe(cal, specs, seed=3):
    """specs: {mã: (gtgd/phiên, số cp, skip set)}; giá đi ngẫu nhiên nhẹ."""
    rnd = random.Random(seed)
    out = {}
    for t, (val, sh, skip) in specs.items():
        c = [10.0]
        for _ in cal[1:]:
            c.append(round(c[-1] * (1 + rnd.gauss(0.0003, 0.01)), 4))
        out[t] = cr.Ticker(cal, bars(cal, c, value=val, skip=skip), shares=[[cal[0], sh]] if sh else None, name=t)
    return out


class BasketTests(unittest.TestCase):
    def setUp(self):
        self.cal = sessions('2021-01-04', 300)

    def test_not_enough_liquid_names(self):
        tk = universe(self.cal, {'A': (3e9, 1e8, ()), 'B': (2e9, 1e8, ()), 'C': (0.4e9, 1e8, ()),
                                 'D': (5e9, 1e8, set(range(0, 300, 7)))})   # D giao dịch ~86% phiên
        bk = cr.basket_preset(self.cal, tk, lambda d: ['A', 'B', 'C', 'D'], 'liquidity_adjusted', start=self.cal[200])
        r = bk['rebalances'][0]
        self.assertEqual(r['eligible'], ['A', 'B'])
        self.assertEqual(r['n_eligible'], 2)
        self.assertTrue(r['not_representative'])
        self.assertIn('< 1 tỷ', r['excluded']['C'])
        self.assertIn('tần suất', r['excluded']['D'])
        self.assertAlmostEqual(r['cash'], 0.4)                   # 2 mã × trần 30%
        self.assertIn('trần 30%', bk['formula'])

    def test_cap_limit_and_cash(self):
        tk = universe(self.cal, {'A': (5e9, 7e8, ()), 'B': (5e9, 1e8, ()), 'C': (5e9, 1e8, ()), 'D': (5e9, 1e8, ())})
        bk = cr.basket_preset(self.cal, tk, lambda d: ['A', 'B', 'C', 'D'], 'liquidity_adjusted', start=self.cal[200])
        r = bk['rebalances'][0]
        self.assertAlmostEqual(r['weights']['A'], 0.30)
        self.assertLess(r['weights']['B'], 0.30)
        self.assertAlmostEqual(r['cash'], 1 - sum(r['weights'].values()))
        self.assertGreater(r['cash'], 0.2)
        self.assertFalse(r['not_representative'])
        self.assertEqual(r['cap_basis'], 'total_shares')
        self.assertIn('không phải free-float', bk['formula'])
        # NAV phiên đầu = 100 và phần tiền mặt giữ nguyên giá trị
        self.assertAlmostEqual(bk['nav'][200], 100.0)

    def test_cap_falls_back_to_ew_and_free_float_label(self):
        tk = universe(self.cal, {'A': (5e9, 7e8, ()), 'B': (5e9, None, ()), 'C': (5e9, 1e8, ())})
        bk = cr.basket_preset(self.cal, tk, lambda d: ['A', 'B', 'C'], 'cap_weighted', start=self.cal[200])
        r = bk['rebalances'][0]
        self.assertEqual(r['fallback'], 'ew_missing_shares')
        self.assertAlmostEqual(r['weights']['A'], 1 / 3)
        tk2 = universe(self.cal, {'A': (5e9, 1e8, ()), 'B': (5e9, 1e8, ())})
        for t in tk2.values():
            t.free_float = [[self.cal[0], 0.5]]
        tk2['A'].free_float = [[self.cal[0], 0.9]]
        bk2 = cr.basket_preset(self.cal, tk2, lambda d: ['A', 'B'], 'cap_weighted', start=self.cal[200])
        self.assertEqual(bk2['rebalances'][0]['cap_basis'], 'free_float')
        self.assertIn('free-float', bk2['formula'])

    def test_no_future_information_in_weights(self):
        specs = {'A': (3e9, 1e8, ()), 'B': (2e9, 2e8, ()), 'C': (1.5e9, 1e8, ())}
        tk = universe(self.cal, specs)
        bk = cr.basket_preset(self.cal, tk, lambda d: list(specs), 'liquidity_adjusted', start=self.cal[130])
        cut = 250
        tk2 = universe(self.cal, specs)
        for t in tk2.values():                                    # đổi giá, GTGD, số cp sau ngày cut
            raw = [[d, (c * 3 if k > cut else c), 1, (1e6 if k > cut else 2e9)] for k, (d, c) in enumerate(zip(self.cal, t.close))]
            t.__init__(self.cal, raw, shares=[[self.cal[0], 1e8], [self.cal[cut + 1], 9e9]], name=t.name)
        bk2 = cr.basket_preset(self.cal, tk2, lambda d: list(specs), 'liquidity_adjusted', start=self.cal[130])
        r1 = [r for r in bk['rebalances'] if r['date'] <= self.cal[cut]]
        r2 = [r for r in bk2['rebalances'] if r['date'] <= self.cal[cut]]
        self.assertEqual([r['eligible'] for r in r1], [r['eligible'] for r in r2])
        # NAV tới ngày cut chỉ phụ thuộc dữ liệu tới ngày đó (giá đã đổi theo cùng cách nên so trên bản gốc)
        tk3 = universe(self.cal, specs)
        for t in tk3.values():
            raw = [[d, c, 1, (2e9 if k <= cut else 1e6)] for k, (d, c) in enumerate(zip(self.cal, t.close))]
            t.__init__(self.cal, raw, shares=[[self.cal[0], 1e8]], name=t.name)
        tk4 = universe(self.cal, specs)
        for t in tk4.values():
            raw = [[d, c, 1, 2e9] for d, c in zip(self.cal, t.close)]
            t.__init__(self.cal, raw, shares=[[self.cal[0], 1e8]], name=t.name)
        n3 = cr.basket_preset(self.cal, tk3, lambda d: list(specs), 'liquidity_adjusted', start=self.cal[130])['nav']
        n4 = cr.basket_preset(self.cal, tk4, lambda d: list(specs), 'liquidity_adjusted', start=self.cal[130])['nav']
        self.assertEqual(n3[:cut + 1], n4[:cut + 1])

    def test_contributions_sum_to_return(self):
        tk = universe(self.cal, {'A': (3e9, 1e8, ()), 'B': (2e9, 2e8, ()), 'C': (1.5e9, 1e8, ())})
        bk = cr.build_basket(self.cal, tk, lambda d: ['A', 'B', 'C'], 'ew', 'total', 'M')
        c = cr.contributions(bk, tk, self.cal[30], self.cal[250])    # qua nhiều lần tái cân bằng
        self.assertAlmostEqual(c['sum'], c['basket_ret'], places=10)

    def test_delisted_goes_to_cash(self):
        tk = universe(self.cal, {'A': (3e9, 1e8, ()), 'B': (2e9, 2e8, ())})
        rows = [[d, c, 1, 2e9] for d, c in zip(self.cal, tk['B'].close)]
        tk['B'] = cr.Ticker(self.cal, rows, delisted=self.cal[100], name='B')
        bk = cr.build_basket(self.cal, tk, lambda d: ['A', 'B'], 'ew', 'price', 'Q')
        ev = [h for h in bk['holdings'] if 'hủy niêm yết' in h.get('event', '')]
        self.assertEqual(len(ev), 1)
        self.assertGreater(ev[0]['cash'], 0)


class ExecutionTests(unittest.TestCase):
    def setUp(self):
        self.cal = sessions('2021-01-04', 400)

    def flat(self, value=1e9, skip=()):
        return {'X': cr.Ticker(self.cal, bars(self.cal, [20.0] * 400, value=value, skip=skip), name='X')}

    def test_capacity_sessions_and_costs(self):
        tk = self.flat()
        res = cr.capacity(tk, {'X': 1.0}, self.cal[100], self.cal[250], aums=(1e9, 5e9), participations=(0.10,))
        r1, r5 = res
        self.assertEqual(r1['sessions_to_complete_buy'], 10)     # 1 tỷ / (10% × 1 tỷ)
        self.assertEqual(r5['sessions_to_complete_buy'], 50)
        self.assertAlmostEqual(r1['fill_ratio_buy'], 1.0)
        self.assertAlmostEqual(r1['gross'], 0.0)
        self.assertLess(r1['net'], 0)                             # giá phẳng: chỉ còn chi phí
        self.assertAlmostEqual(r1['turnover'], 2.0, delta=0.02)
        self.assertGreater(r1['cost_pct']['spread'], 0)
        self.assertAlmostEqual(r1['cost_pct']['tax'], 0.001, delta=1e-4)
        # spread nhóm 1–5 tỷ: 0,35% (nửa bước giá 50đ/20.000đ = 0,125% thấp hơn)
        o = cr.simulate_order(tk['X'], 'buy', 100, 0.10, amount=1e8)
        self.assertAlmostEqual(o['half_spread'], 0.0035)

    def test_fill_only_on_trading_sessions(self):
        tk = self.flat(skip=set(range(101, 121, 2)))              # 10 phiên lẻ không giao dịch
        o = cr.simulate_order(tk['X'], 'buy', 100, 0.10, amount=1e9)
        self.assertTrue(o['complete'])
        self.assertEqual(o['sessions_to_complete'], 20)          # 10 phiên khớp xen 10 phiên đứng
        tk2 = self.flat(value=1e9)
        o2 = cr.simulate_order(tk2['X'], 'buy', 100, 0.05, amount=1e9, max_sessions=10)
        self.assertFalse(o2['complete'])
        self.assertAlmostEqual(o2['fill_ratio'], 0.5)

    def test_participation_and_impact(self):
        rnd = random.Random(2)
        c = [20.0]
        for _ in range(399):
            c.append(c[-1] * (1 + rnd.gauss(0, 0.015)))
        tk = {'X': cr.Ticker(self.cal, bars(self.cal, c, value=10e9), name='X')}
        a = cr.simulate_order(tk['X'], 'buy', 100, 0.05, amount=4.5e9)
        b = cr.simulate_order(tk['X'], 'buy', 100, 0.15, amount=4.5e9)
        self.assertGreater(a['sessions_to_complete'], b['sessions_to_complete'])
        self.assertLess(a['costs']['impact'], b['costs']['impact'])   # căn bậc hai tỷ lệ tham gia
        self.assertAlmostEqual(b['costs']['impact'] / a['costs']['impact'], math.sqrt(3), delta=0.01)

    def test_unknown_liquidity_does_not_fill(self):
        tk = {'X': cr.Ticker(self.cal, [[d, 20.0] for d in self.cal])}
        o = cr.simulate_order(tk['X'], 'buy', 100, 0.1, amount=1e9, max_sessions=5)
        self.assertEqual(o['filled'], 0)
        self.assertEqual(o['unknown_liquidity_sessions'], 5)


class EventStrategyTests(unittest.TestCase):
    def setUp(self):
        self.cal = sessions('2019-01-01', 1000)
        self.rm, self.lm = market(1000, seed=11)
        self.lp = levels([None] + [1.3 * r for r in self.rm[1:]], 50.0)
        self.events = [{'id': 'e1', 'A': self.cal[400], 'direction': 'up'},
                       {'id': 'e2', 'A': self.cal[430], 'direction': 'down'},
                       {'id': 'e3', 'A': self.cal[700], 'direction': 'up'}]

    def test_event_windows_and_overlap(self):
        es = cr.event_study(self.cal, self.lp, self.lm, self.events)
        r1 = es['rows'][0]
        self.assertEqual(r1['entry'], self.cal[401])               # phiên đầu tiên sau A
        self.assertAlmostEqual(r1['beta'], 1.3, places=6)
        w = r1['windows'][3]
        self.assertAlmostEqual(w['abnormal'], 0.0, places=9)       # mã = 1,3 × thị trường
        self.assertIn('e2', w['overlaps'])
        self.assertLess(w['net'], w['absolute'])
        self.assertIsNotNone(r1['windows'][-6])
        self.assertEqual(r1['windows'][-1]['end'], self.cal[400])

    def test_event_no_lookahead(self):
        asof = self.cal[560]
        es = cr.event_study(self.cal, self.lp, self.lm, self.events, asof=asof)
        lp2, lm2 = list(self.lp), list(self.lm)
        for t in range(561, 1000):
            lp2[t] *= 3
            lm2[t] *= 0.5
        es2 = cr.event_study(self.cal, lp2, lm2, self.events, asof=asof)
        self.assertEqual(es['rows'], es2['rows'])
        self.assertIsNone(es['rows'][0]['windows'][12])            # chưa đủ 12 tháng tại asof: không cắt ngắn
        self.assertIsNotNone(es['rows'][0]['windows'][6])
        self.assertIsNone(es['rows'][2]['windows'][1])             # A sau asof

    def test_strategy_rules(self):
        cost = {'buy': 0.002, 'sell': 0.003}
        sig = [{'id': 'e1', 'date': self.cal[400], 'direction': 'up'},
               {'id': 'e2', 'date': self.cal[430], 'direction': 'down'},
               {'id': 'e3', 'date': self.cal[700], 'direction': 'up'}]
        s = cr.run_strategy(self.cal, self.lp, self.lm, sig, 'signal', trade_cost=cost)
        t1, t2 = [t for t in s['trades'] if 'gross' in t]
        self.assertEqual(t1['entry'], self.cal[401])
        self.assertEqual(t1['exit'], self.cal[431])                # tín hiệu ngược trước 6 tháng
        self.assertAlmostEqual(t1['net'], (1 - 0.002) * (1 + t1['gross']) * (1 - 0.003) - 1)
        self.assertLessEqual(t2['exit'], cr.ce.add_months_date(self.cal[701], 6))
        nav = dict((d, v) for d, v in s['nav'])
        self.assertEqual(nav[self.cal[380]], nav[self.cal[390]])   # tiền mặt 0%
        self.assertAlmostEqual(s['metrics']['abnormal']['mean'], 0.0, places=8)
        bh = cr.run_strategy(self.cal, self.lp, self.lm, rule='buy_hold', trade_cost=cost)
        self.assertEqual(bh['metrics']['n_trades'], 1)
        self.assertIsNotNone(bh['metrics']['sharpe'])

    def test_strategy_no_lookahead_and_confirm(self):
        sig = [{'id': 'e1', 'date': self.cal[400], 'direction': 'up'}]
        val = [1e9] * 1000
        for t in range(380, 1000):
            val[t] = 3e9                                            # thanh khoản tăng trước tín hiệu
        s = cr.run_strategy(self.cal, self.lp, self.lm, sig, 'signal_confirm', basket_value=val, asof=self.cal[600])
        lp2 = list(self.lp)
        for t in range(601, 1000):
            lp2[t] = 1.0
        s2 = cr.run_strategy(self.cal, lp2, self.lm, sig, 'signal_confirm', basket_value=val, asof=self.cal[600])
        self.assertEqual(s['trades'], s2['trades'])
        tr = [t for t in s['trades'] if 'gross' in t]
        if tr:
            k = self.cal.index(tr[0]['entry']) - 1               # phiên xác nhận
            self.assertGreater(self.lp[k], sum(self.lp[k - 59:k + 1]) / 60)
        flat_val = [1e9] * 1000
        s3 = cr.run_strategy(self.cal, self.lp, self.lm, sig, 'signal_confirm', basket_value=flat_val)
        self.assertEqual(s3['metrics']['n_trades'], 0)              # GTGD 20 phiên không > trung vị 120
        self.assertEqual(s3['metrics']['n_skipped'], 1)


class DecomposeSensitivityTests(unittest.TestCase):
    def test_decompose_identity(self):
        cal = sessions('2020-01-01', 500)
        rm, lm = market(500, seed=5)
        rnd = random.Random(9)
        tk = {}
        for k, t in enumerate(['A', 'B', 'C', 'D']):
            beta = 0.6 + 0.3 * k
            lv = levels([None] + [beta * r + rnd.gauss(0.0004, 0.006) for r in rm[1:]], 20.0)
            rows = [[d, round(c, 4), 1, 3e9] for d, c in zip(cal, lv)]
            acts = [{'ex_date': cal[450], 'kind': 'cash', 'cash': 0.5}]
            tk[t] = cr.Ticker(cal, rows, acts, shares=[[cal[0], 1e8 * (k + 1)]], name=t)
        out = cr.decompose_excess(cal, tk, lambda d: list(tk), lm, cal[430], cal[490])
        c = out['components']
        self.assertAlmostEqual(c['check_sum_pp'], c['headline_excess_pp'], places=9)
        self.assertGreater(c['dividend_pp'], 0)
        self.assertAlmostEqual(sum(out['by_ticker'].values()), out['returns']['ew_total'], places=10)
        self.assertIsNotNone(out['weighting_pp']['ew_minus_cap'])
        self.assertEqual(out['stale']['weighted'], 0.0)

    def test_sensitivity_grid_all_rows(self):
        cal = sessions('2021-01-04', 330)
        tk = universe(cal, {'A': (4e9, 1e8, ()), 'B': (2e9, 1e8, ()), 'C': (0.8e9, 1e8, ())})
        _, lm = market(330)
        rows = cr.basket_sensitivity(cal, tk, lambda d: ['A', 'B', 'C'], lm, cal[200], cal[300], aum=1e9)
        self.assertEqual(len(rows), 4 * 3 * 3 * 2 * 2)
        self.assertNotIn('best', rows[0])
        hi = [r for r in rows if r['threshold'] == 5e9]
        self.assertTrue(all(r['n_eligible_avg'] == 0 for r in hi))
        lo = [r for r in rows if r['threshold'] == 0.5e9 and r['weighting'] == 'ew' and r['rebalance'] == 'Q' and r['lookback'] == 60]
        self.assertEqual(len(lo), 3)
        self.assertGreater(lo[0]['sessions_buy'], lo[2]['sessions_buy'])   # 5% chậm hơn 15%
        g = cr.grid_run(lambda a, b: {'s': a + b}, a=[1, 2], b=[10, 20])
        self.assertEqual([r['s'] for r in g], [11, 21, 12, 22])


class PhaseSensitivityTests(unittest.TestCase):
    def setUp(self):
        self.totals = {}
        p = '2017-01'
        for k in range(96):
            # chu kỳ ~4 năm quanh xu hướng tăng
            self.totals[p] = 100 * (1.05 ** (k / 12)) * (1 + 0.08 * math.sin(2 * math.pi * k / 48))
            p = cr.ce.month_add(p, 1)
        self.known = {m: cr.ce.month_end(m) for m in self.totals}

    def test_default_row_agrees_with_itself(self):
        out = cr.phase_sensitivity(self.totals, self.known)
        self.assertEqual(len(out['rows']), 3 * 3 * 3)
        d = next(r for r in out['rows'] if r['is_default'])
        self.assertEqual(d['regime_agreement'], 1.0)
        self.assertEqual(d['default_signal_match'], 1.0)
        self.assertGreater(out['n_default_signals'], 0)
        c1 = next(r for r in out['rows'] if (r['window'], r['band'], r['confirm']) == (3, 0.01, 1))
        self.assertGreaterEqual(c1['n_signals'], d['n_signals'])

    def test_requires_totals(self):
        with self.assertRaises(ValueError):
            cr.phase_sensitivity(self.totals, self.known, unit='daily_avg')

    def test_totals_from_daily_sum_not_average(self):
        recs = []
        for m, days in (('2021-02', 28), ('2021-03', 31)):
            for dd in range(1, days + 1):
                recs.append({'date': f'{m}-{dd:02d}', 'v': 10.0})
        recs.append({'date': '2021-04-01', 'v': 10.0})
        t = cr.totals_from_daily(recs, 'v')
        self.assertEqual(t['2021-02']['total'], 280.0)
        self.assertEqual(t['2021-03']['total'], 310.0)
        self.assertIsNone(t['2021-04']['total'])                   # tháng thiếu ngày: không ngoại suy
        g = cr.growth_window({'2020-03': 300.0, '2021-03': 310.0, '2020-02': 290.0, '2021-02': 280.0,
                              '2020-01': 310.0, '2021-01': 310.0}, 3)
        self.assertAlmostEqual(g['2021-03'], 900 / 900 - 1)


if __name__ == '__main__':
    unittest.main(verbosity=1)


def test_excl_state_breaks_episodes():
    import importlib
    R = importlib.import_module('sector_cycle_research')
    rows = [{'p': f'2020-{m:02d}', 'known': f'2020-{m:02d}-06', 'phase': ph}
            for m, ph in [(1, 'slowdown'), (2, 'expansion'), (3, '_excl'), (4, '_excl'), (5, 'slowdown')]]
    out = R.state_rows(rows, 'phase', ('unclear',), 2)
    assert [x['ep'] for x in out] == [0, 1, 2]   # slowdown sau đoạn bị loại là episode mới, không gộp với trước đó
