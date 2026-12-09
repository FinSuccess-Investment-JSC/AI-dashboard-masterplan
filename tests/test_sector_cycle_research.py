"""Kiểm thử scripts/sector_cycle_research.py và fetch_cycle_market.py bằng dữ liệu TỔNG HỢP (test fixture, không phải số hiển thị).

Chạy: python -X utf8 tests/test_sector_cycle_research.py
"""
import copy
import datetime as dt
import json
import random
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import cycle_research as cr  # noqa: E402
import sector_cycle_research as sc  # noqa: E402
import fetch_cycle_market as fm  # noqa: E402


def sessions(start, n):
    d = dt.date.fromisoformat(start)
    out = []
    while len(out) < n:
        if d.weekday() < 5:
            out.append(d.isoformat())
        d += dt.timedelta(days=1)
    return out


def months_from(start_ym, n):
    y, m = int(start_ym[:4]), int(start_ym[5:])
    out = []
    for _ in range(n):
        out.append(f'{y}-{m:02d}')
        m += 1
        if m > 12:
            y, m = y + 1, 1
    return out


def next_month_day(p, day=5):
    y, m = int(p[:4]), int(p[5:])
    m += 1
    if m > 12:
        y, m = y + 1, 1
    return f'{y}-{m:02d}-{day:02d}'


def walk(n, seed, drift=0.0003, sd=0.012, start=1000.0):
    rnd = random.Random(seed)
    lv = [start]
    for _ in range(n - 1):
        lv.append(lv[-1] * (1 + rnd.gauss(drift, sd)))
    return lv


def make_market(n=1700, seed=3, illiquid=('Z',)):
    cal = sessions('2018-01-01', n)
    market = walk(n, seed, 0.0002, 0.009)
    names = ['A', 'B', 'C', 'D', 'E'] + list(illiquid)
    prices, liq = {}, {}
    for k, t in enumerate(names):
        lv = walk(n, 100 + k, 0.0003, 0.015, 20.0)
        prices[t] = [[d, round(c, 3), round(c, 3)] for d, c in zip(cal, lv)]
        val = 5e8 if t in illiquid else 6e9          # đồng/phiên
        liq[t] = [[d, int(val / (c * 1000)), val, 0, 0] for d, c in zip(cal, lv)]
    shares = {t: [[cal[0], 100_000_000]] for t in names}
    mk = {'prices': prices, 'liquidity': liq, 'events': {t: [] for t in names}, 'implied_shares': shares,
          'index': {'VNINDEX': [[d, v] for d, v in zip(cal, market)]}, 'listing': {}, 'delisted': {}, 'meta': {}}
    return cal, mk, names


def make_cycle(names, phases, first='2018-06'):
    months = months_from(first, len(phases))
    rows = [{'p': p, 'v': 1.0, 'phase': ph, 'regime': 'up' if ph in ('recovery', 'expansion') else 'down', 'known': next_month_day(p)}
            for p, ph in zip(months, phases)]
    return {'schema': 1, 'view_order': ['all'], 'mode': 'cycle', 'config': {},
            'views': {'all': {'label': 'Toàn ngành', 'tickers': names, 'op': {'id': 'x', 'rows': rows}, 'events': [], 'no_phase': False}}}


class StatTests(unittest.TestCase):
    def test_holm_monotone_and_bounded(self):
        a = sc.holm({'a': 0.001, 'b': 0.02, 'c': 0.5, 'd': None})
        self.assertAlmostEqual(a['a'], 0.003)
        self.assertGreaterEqual(a['b'], a['a'])
        self.assertLessEqual(max(a.values()), 1.0)
        self.assertNotIn('d', a)

    def test_hac_matches_plain_se_when_no_overlap(self):
        rnd = random.Random(1)
        x = [rnd.gauss(0, 1) for _ in range(60)]
        h = sc.hac_mean(x, list(range(60)), 0)
        n = len(x)
        m = sum(x) / n
        se = (sum((v - m) ** 2 for v in x) / n / n) ** 0.5
        self.assertAlmostEqual(h['se'], se, places=9)

    def test_bootstrap_reproducible(self):
        x = [0.01 * ((-1) ** k) + 0.02 for k in range(40)]
        a = sc.block_bootstrap_ci(x, 3, 200, 0.95, 'seed')
        b = sc.block_bootstrap_ci(x, 3, 200, 0.95, 'seed')
        self.assertEqual(a, b)
        self.assertLess(a[0], a[1])


class StateTests(unittest.TestCase):
    def test_episode_merges_flicker_and_counts_independent_runs(self):
        phases = ['expansion'] * 4 + ['slowdown'] + ['expansion'] * 3 + ['contraction'] * 5 + ['expansion'] * 2
        rows = make_cycle(['A'], phases)['views']['all']['op']['rows']
        sr = sc.state_rows(rows, 'phase', merge_gap=1)
        exp_eps = {x['ep'] for x in sr if x['state'] == 'expansion'}
        self.assertEqual(len(exp_eps), 2)        # 4+1 nhiễu+3 là một episode, đoạn cuối là episode thứ hai
        sr0 = sc.state_rows(rows, 'phase', merge_gap=0)
        self.assertEqual(len({x['ep'] for x in sr0 if x['state'] == 'expansion'}), 3)

    def test_unclear_and_missing_known_break_and_skipped(self):
        rows = [{'p': '2020-01', 'phase': 'expansion', 'known': '2020-02-05'}, {'p': '2020-02', 'phase': 'unclear', 'known': '2020-03-05'},
                {'p': '2020-03', 'phase': 'expansion', 'known': '2020-04-05'}, {'p': '2020-04', 'phase': 'expansion', 'known': None}]
        sr = sc.state_rows(rows, 'phase')
        self.assertEqual([x['p'] for x in sr], ['2020-01', '2020-03'])
        self.assertEqual(len({x['ep'] for x in sr}), 2)

    def test_nonoverlap_not_greater_than_obs(self):
        cal = sessions('2019-01-01', 800)
        rows = make_cycle(['A'], ['expansion'] * 24)['views']['all']['op']['rows']
        obs = sc.state_observations(cal, sc.state_rows(rows))
        tab = sc.build_obs_table(cal, walk(800, 1), obs, {'ew': walk(800, 2)}, 6)['ew']
        self.assertLessEqual(sc.nonoverlap_count(tab), len(tab))
        self.assertLess(sc.nonoverlap_count(tab), len(tab))     # cửa sổ 6 tháng chồng lấn khi lấy mẫu hàng tháng


class LookAheadTests(unittest.TestCase):
    def test_entry_after_known_and_no_truncated_window(self):
        cal = sessions('2019-01-01', 800)
        rows = make_cycle(['A'], ['expansion'] * 20)['views']['all']['op']['rows']
        obs = sc.state_observations(cal, sc.state_rows(rows))
        for o in obs:
            self.assertGreater(o['entry'], o['known'])
        tab = sc.build_obs_table(cal, walk(800, 1), obs, {'ew': walk(800, 2)}, 12)['ew']
        for o in tab:
            self.assertLessEqual(o['exit'], cal[-1])
            self.assertGreaterEqual(o['exit'], cr_add(o['entry'], 12)[:7])    # cửa sổ đủ 12 tháng (phiên <= mốc)
        # cắt asof sớm hơn: mọi quan sát có exit > asof biến mất, phần còn lại giữ nguyên
        cut = cal[500]
        tab2 = sc.build_obs_table(cal, walk(800, 1), obs, {'ew': walk(800, 2)}, 12, asof=cut)['ew']
        self.assertTrue(all(o['exit'] <= cut for o in tab2))
        self.assertEqual([(o['entry'], o['excess']) for o in tab2], [(o['entry'], o['excess']) for o in tab if o['exit'] <= cut])

    def test_future_rows_do_not_change_past_observations(self):
        cal, mk, names = make_market()
        cyc = make_cycle(names, ['expansion', 'slowdown', 'contraction', 'recovery'] * 12)
        rows = cyc['views']['all']['op']['rows']
        a = sc.state_rows(rows)
        rows2 = copy.deepcopy(rows)
        for x in rows2[30:]:
            x['phase'] = 'contraction'
        b = sc.state_rows(rows2)
        self.assertEqual([(x['p'], x['state']) for x in a[:30]], [(x['p'], x['state']) for x in b[:30]])


def cr_add(d, n):
    import cycle_engine as ce
    return ce.add_months_date(d, n)


class VerdictTests(unittest.TestCase):
    P = dict(sc.DEFAULTS)

    def _obs(self, n_ep, per_ep, mean, noise, seed=1):
        rnd = random.Random(seed)
        out, i = [], 0
        for e in range(n_ep):
            for k in range(per_ep):
                x = mean + rnd.gauss(0, noise)
                out.append({'state': 's', 'ep': e, 'entry_i': i, 'exit_i': i + 3, 'entry': f'{2016 + i // 12}-{i % 12 + 1:02d}-05', 'exit': '', 'm': 2016 * 12 + i,
                            'ret': x + 0.01, 'bench': 0.01, 'excess': x, 'vol': 0.2, 'mdd': -0.05, 'cost': 0.008})
                i += 3 if k == per_ep - 1 else 1     # episode cách nhau
        return out

    def test_planted_edge_supported_noise_not(self):
        obs = self._obs(10, 4, 0.06, 0.02)
        c = sc.cell_stats(obs, 3, self.P, 2016 * 12 + 20, 'a')
        cells = {('s', 3, 'ew'): c}
        sc.apply_verdicts(cells, self.P)
        self.assertEqual(c['verdict'], 'supported')
        self.assertIsNotNone(c['win_rel'])
        noise = self._obs(10, 4, 0.0, 0.05, seed=5)
        c2 = sc.cell_stats(noise, 3, self.P, 2016 * 12 + 20, 'b')
        sc.apply_verdicts({('s', 3, 'ew'): c2}, self.P)
        self.assertNotEqual(c2['verdict'], 'supported')

    def test_insufficient_has_no_numbers(self):
        obs = self._obs(3, 2, 0.5, 0.01)
        c = sc.cell_stats(obs, 6, self.P, 0, 'a')
        self.assertEqual(c['verdict'], 'insufficient')
        for k in ('win_abs', 'win_rel', 'mean_excess', 'mean_ret', 'ci_excess', 'p', 'net_mean_excess'):
            self.assertIsNone(c[k])
        self.assertEqual(c['n_obs'], 6)

    def test_investable_false_when_only_illiquid_names_win(self):
        ew = {'verdict': 'supported', 'mean_excess': 0.08, 'reason': ''}
        liq_weak = {'verdict': 'weak', 'mean_excess': 0.01, 'reason': 'x', 'net_mean_excess': 0.0}
        inv, why = sc.investable_flag(ew, None, liq_weak, self.P)
        self.assertFalse(inv)
        self.assertIn('kém thanh khoản', why)
        liq_ok = {'verdict': 'supported', 'mean_excess': 0.06, 'reason': '', 'net_mean_excess': 0.05}
        self.assertTrue(sc.investable_flag(ew, None, liq_ok, self.P)[0])
        self.assertIsNone(sc.investable_flag(ew, None, {'verdict': 'insufficient', 'mean_excess': None, 'reason': ''}, self.P)[0])
        self.assertIsNone(sc.investable_flag({'verdict': 'weak', 'mean_excess': 0.1, 'reason': ''}, None, liq_ok, self.P)[0])

    def test_walk_forward_uses_only_finished_windows(self):
        obs = self._obs(12, 4, 0.05, 0.01)
        wf = sc.walk_forward(obs, self.P)
        self.assertEqual(wf['verdict'] in ('supported', 'weak', 'insufficient'), True)
        # quan sát đầu tiên không bao giờ nằm trong test (train rỗng)
        self.assertGreater(wf['first_test'], obs[0]['entry'])


class BasketTests(unittest.TestCase):
    def test_liquidity_adjusted_basket_excludes_illiquid_names(self):
        cal, mk, names = make_market()
        P = dict(sc.DEFAULTS)
        tickers, dl, dq = sc.build_tickers(mk, cal)
        mem = lambda d: names  # noqa: E731
        b = cr.build_basket(cal, tickers, mem, 'cap', 'price', 'Q', liq_filter=P['liq_filter'], cap_limit=P['cap_limit'], start=P['cap_start'])
        last = b['rebalances'][-1]
        self.assertNotIn('Z', last['eligible'])
        self.assertIn('Z', last['excluded'])
        self.assertIn('tỷ', last['excluded']['Z'])
        self.assertLessEqual(max(last['weights'].values()), 0.30 + 1e-9)
        ew = cr.build_basket(cal, tickers, mem, 'ew', 'price', 'Q')
        self.assertIn('Z', ew['rebalances'][-1]['eligible'])


class EndToEndTests(unittest.TestCase):
    def setUp(self):
        self.cal, self.mk, self.names = make_market()
        self.cyc = make_cycle(self.names, ['expansion', 'expansion', 'slowdown', 'contraction', 'contraction', 'recovery'] * 10)

    def test_idempotent_and_structure(self):
        with tempfile.TemporaryDirectory() as td:
            a = sc.run(self.cyc, self.mk, 'fix', Path(td) / 'a')
            b = sc.run(self.cyc, self.mk, 'fix', Path(td) / 'b')
            for o in (a, b):
                o.pop('built_at')
            self.assertEqual(json.dumps(a, sort_keys=True), json.dumps(b, sort_keys=True))
            js = (Path(td) / 'a' / 'fix-research.js').read_text(encoding='utf-8')
            self.assertTrue(js.startswith('window.SECTOR_CYCLE_RESEARCH='))
        bt = a['phase_backtest']['views']['all']['dims']['phase']
        self.assertIn('expansion', bt['states'])
        cell = bt['states']['expansion']['by_horizon']['6']
        for k in ('ew', 'liq', 'verdict', 'investable', 'investable_reason'):
            self.assertIn(k, cell)
        self.assertIsNone(cell['ff'])                      # không có dữ liệu free-float -> null, không bịa
        for h, c in ((h, c) for s in bt['states'].values() for h, c in s['by_horizon'].items()):
            if c['ew']['verdict'] == 'insufficient':
                self.assertIsNone(c['ew']['win_rel'])
        self.assertEqual(a['phase_backtest']['views']['all']['dims']['phase']['current']['state'], 'recovery')

    def test_short_history_is_insufficient(self):
        cyc = make_cycle(self.names, ['expansion', 'slowdown', 'contraction'])
        with tempfile.TemporaryDirectory() as td:
            o = sc.run(cyc, self.mk, 'fix', Path(td))
        for s in o['phase_backtest']['views']['all']['dims']['phase']['states'].values():
            for c in s['by_horizon'].values():
                self.assertEqual(c['verdict'], 'insufficient')
                self.assertIsNone(c['ew']['win_abs'])
                self.assertIsNone(c['investable'])

    def test_delisted_ticker_goes_to_survivorship(self):
        mk = copy.deepcopy(self.mk)
        mk['delisted'] = {'Q': {'prices': [r for r in mk['prices']['A'][:900]], 'liquidity': mk['liquidity']['A'][:900], 'events': [],
                                'implied_shares': mk['implied_shares']['A'], 'last_price_date': mk['prices']['A'][899][0], 'first_price_date': mk['prices']['A'][0][0]}}
        with tempfile.TemporaryDirectory() as td:
            o = sc.run(self.cyc, mk, 'fix', Path(td))
        self.assertEqual(o['survivorship']['delisted'], ['Q'])
        self.assertTrue(o['survivorship']['rows'])


class FetchTests(unittest.TestCase):
    def test_acceptable_rejects_empty_and_truncated(self):
        old = [[f'2020-01-{i:02d}', 1, 1] for i in range(1, 29)]
        self.assertFalse(fm.acceptable([], old))
        self.assertFalse(fm.acceptable(old[:10], old))
        self.assertFalse(fm.acceptable(old[:-1] + [['2019-01-01', 1, 1]], old))
        self.assertTrue(fm.acceptable(old + [['2020-02-01', 1, 1]], old))
        self.assertTrue(fm.acceptable(old, []))

    def test_resolve_tickers_cli_and_flatten(self):
        t, d, src = fm.resolve_tickers('nonexistent-key', ['HPG', 'hsg'.upper(), 'HPG'], ['X'])
        self.assertEqual((t, d, src), (['HPG', 'HSG'], ['X'], 'cli'))
        self.assertEqual(fm._flatten({'a': ['X', 'Y'], 'b': {'c': ['Z']}}), ['X', 'Y', 'Z'])


if __name__ == '__main__':
    unittest.main()
