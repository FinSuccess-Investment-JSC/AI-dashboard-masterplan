"""Kiểm thử sửa phương pháp đợt 2 (vbt-3.1): Q-01, Q-03, Q-04, Q-05, Q-08, Q-09, Q-14, Q-17, Q-06."""
import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import sector_cycle_research as sr  # noqa: E402
import valuation_backtest as vb  # noqa: E402
import valuation_models as vm  # noqa: E402
from test_valuation_backtest import make_input  # noqa: E402
from test_valuation_models import make_out_inp  # noqa: E402


class Q01Excess(unittest.TestCase):
    def test_excess_uses_price_both_sides_tr_only_for_absolute(self):
        px = np.array([100., 100, 110, 120]); tr = np.array([100., 105, 120, 140]); bench = np.full(4, 100.); didx = np.arange(4)
        z = {'buy': 0.0, 'sell': 0.0, 'sell_tax': 0.0}
        L = vm.net_labels(tr, bench, didx, 3, z, px=px)
        self.assertAlmostEqual(L['r'][0], 0.40)                  # tuyệt đối theo NAV tổng lợi suất
        self.assertAlmostEqual(L['e'][0], 0.20)                  # excess = giá ngành 1,20 - benchmark 1,0, KHÔNG dùng TR
        self.assertAlmostEqual(L['rp'][0], 0.20)
        L2 = vm.net_labels(tr, bench, didx, 3, z)               # không truyền px: hành vi cũ (NAV)
        self.assertAlmostEqual(L2['e'][0], 0.40)

    def test_models2_declares_price_vs_price(self):
        out, inp = make_out_inp(T=120, seed=2)
        inp['daily']['tr'] = [None if v is None else v * (1 + 0.0004 * i) for i, v in enumerate(inp['daily']['px'])]
        m = vm.build_models2(out, inp)
        self.assertEqual(m['excess_basis'], 'price_vs_price'); self.assertEqual(m['nav_basis'], 'total_return')


class Q17Q09(unittest.TestCase):
    def test_reliability_never_validated_in_sample(self):
        row = {'n': 100, 'ep': 20, 'lift_rel': 0.3, 'med_ex': 0.05, 'med': 0.05, 'win_rel': 0.8, 'p': 0.001, 'p_adj': 0.001, 'half_consistent': 1, 'oos_ok': 1}
        self.assertEqual(vb.reliability(row, 'low'), 'indicative')
        self.assertNotIn('validated', {vb.reliability(dict(row, half_consistent=h), 'low') for h in (0, 1, None)})

    def test_bucket_rows_use_half_consistent_not_oos_ok(self):
        out = vb.build_output(make_input(T=150, seed=3), B=100)
        rows = [r for w in out['buckets']['pe']['60'].values() for r in w['full']]
        self.assertFalse(any('oos_ok' in r for r in rows))

    def test_legacy_model_always_shown_with_baseline_flag(self):
        out = vb.build_output(make_input(T=170, seed=4), B=100); mo = out['oos']['model']
        if mo.get('n'):
            self.assertTrue(mo['show']); self.assertIn('beats_baseline', mo)


class Q14Coverage(unittest.TestCase):
    def test_low_coverage_months_null(self):
        inp = make_input(T=100, seed=1); T = 100
        inp['monthly']['coverage'] = [0.5 if 10 <= i < 14 else 0.95 for i in range(T)]
        g = vb.apply_coverage_gate(inp)
        self.assertTrue(all(g['monthly']['pe_agg'][i] is None and g['monthly']['pb_agg'][i] is None for i in range(10, 14)))
        self.assertIsNotNone(g['monthly']['pe_agg'][9]); self.assertEqual(g['_coverage_gate']['n_months_nulled'], 4)
        self.assertIsNotNone(inp['monthly']['pe_agg'][10])        # input gốc không bị sửa
        self.assertIs(vb.apply_coverage_gate(g), g)               # idempotent
        out = vb.build_output(inp, B=100); self.assertEqual(out['data_quality']['coverage_gate']['n_months_nulled'], 4)
        self.assertTrue(all(v is None for v in out['series']['pe'][10:14]))

    def test_no_coverage_field_unchanged(self):
        inp = make_input(T=60); g = vb.apply_coverage_gate(inp)
        self.assertEqual(g['monthly']['pe_agg'], inp['monthly']['pe_agg']); self.assertFalse(g['_coverage_gate']['applied'])


class Q03Q08Hook(unittest.TestCase):
    def test_cycle_attached_after_hook_reaches_model_and_attrition_from_models2(self):
        out, inp = make_out_inp(T=170, seed=8, cycle=False)
        out['sample_attrition'] = {'split': {'train': 0, 'validation': 0, 'test': 0}, 'oos_points_unique': 0, 'definitions': {}}
        vb.run_models_hook(out, inp)
        rsvc0 = next(m for m in out['models2']['targets']['rel']['models'] if m['id'] == 'M-RSVC')
        self.assertEqual(rsvc0['status'], 'insufficient'); self.assertIn('cycle', rsvc0['why'])
        rng = np.random.default_rng(3)
        out['series']['cycle'] = [None if i < 30 else str(rng.choice(['recovery', 'expansion', 'slowdown', 'contraction'])) for i in range(170)]
        vb.run_models_hook(out, inp)                              # như run_valuation_backtest sau vcj.attach
        rsvc = next(m for m in out['models2']['targets']['rel']['models'] if m['id'] == 'M-RSVC')
        self.assertTrue(any(f.startswith('phase_') for f in rsvc['features']))
        n = out['models2']['targets']['rel']['n_forecast_points_unique']
        self.assertEqual(out['sample_attrition']['oos_points_unique'], n); self.assertEqual(out['sample_attrition']['split']['test'], n)
        self.assertGreater(out['sample_attrition']['split']['train'], 0)


class Q04Q05Cycle(unittest.TestCase):
    def test_t_pvalue_matches_known(self):
        self.assertAlmostEqual(sr.t_two_sided_p(1.0, 1), 0.5, places=6)                 # Cauchy
        self.assertAlmostEqual(sr.t_two_sided_p(2.228, 10), 0.05, places=3)
        self.assertAlmostEqual(sr.t_two_sided_p(0.0, 5), 1.0, places=9)

    def test_overlap_size_controlled_under_null(self):
        rng = np.random.default_rng(21); rej = 0; reps = 400; n, h = 24, 6
        for _ in range(reps):
            r = rng.normal(0, 0.06, n + h); x = [float(r[i:i + h].sum()) for i in range(n)]; mi = list(range(n))
            hac = sr.hac_mean(x, mi, h - 1, df=-(-n // h) - 1); p = max(hac['p'], sr.nonoverlap_p(x, mi, h))
            rej += p < 0.05
        self.assertLess(rej / reps, 0.08)                          # trước sửa (HAC chuẩn): khoảng 27%

    def test_defaults_alpha_and_block(self):
        self.assertEqual(sr.DEFAULTS['alpha'], 0.05)
        self.assertGreaterEqual(sr.boot_block(6, sr.DEFAULTS), 12); self.assertGreaterEqual(sr.boot_block(1, sr.DEFAULTS), 3)
        self.assertEqual(vb.main_block(6), 12); self.assertEqual(vb.main_block(1), 2)

    def _obs(self, excess, cost):
        return [{'state': 'a', 'ep': i // 6, 'entry_i': i, 'exit_i': i + 6, 'entry': f'd{i}', 'excess': e, 'cost': cost, 'ret': e, 'm': i} for i, e in enumerate(excess)]

    def test_walk_forward_sign_only_when_not_significant_or_after_cost(self):
        params = dict(sr.DEFAULTS)
        rng = np.random.default_rng(2)
        noisy = list(rng.normal(0.01, 0.2, 120))                    # trung bình dương nhưng CI chứa 0
        wf = sr.walk_forward(self._obs(noisy, 0.0), params, 6)
        if wf.get('mean_excess_long') is not None and wf['mean_excess_long'] > 0 and (wf.get('mean_excess_not_long') is None or wf['mean_excess_long'] > wf['mean_excess_not_long']):
            self.assertEqual(wf['verdict'], 'sign_only')
        strong = list(rng.normal(0.08, 0.02, 120))
        ok = sr.walk_forward(self._obs(strong, 0.01), params, 6)
        self.assertEqual(ok['verdict'], 'supported'); self.assertLess(ok['mean_excess_long_net'], ok['mean_excess_long'])
        costly = sr.walk_forward(self._obs(strong, 0.2), params, 6)  # chi phí xóa lợi thế
        self.assertEqual(costly['verdict'], 'sign_only')
        nocost = sr.walk_forward(self._obs(strong, None), params, 6)
        self.assertEqual(nocost['verdict'], 'sign_only')


class Q06Informed(unittest.TestCase):
    def test_informed_sector_capped_descriptive(self):
        ev = vb.apply_ladder({'evidence': {'class': 'Exploratory'}}, 1, False, True)
        self.assertEqual(ev['ladder'], 'descriptive')
        self.assertEqual(vb.apply_ladder({'evidence': {'class': 'Exploratory'}}, 1, False, False)['ladder'], 'exploratory_retro')
        self.assertTrue(vb.sector_profile('steel')['informed_by_outcomes']); self.assertFalse(vb.sector_profile('aviation')['informed_by_outcomes'])
        self.assertEqual(vb.METHODOLOGY, 'vbt-3.1')


if __name__ == '__main__':
    unittest.main()
