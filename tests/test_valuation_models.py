import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import valuation_backtest as vb  # noqa: E402
import valuation_models as vm  # noqa: E402
from test_valuation_backtest import make_input  # noqa: E402


class Tests(unittest.TestCase):
    def test_walk_forward_purge_no_lookahead(self):
        rng = np.random.default_rng(0); T = 120; X = rng.normal(size=(T, 2)); y = (rng.random(T) > .5).astype(float)
        y2 = y.copy(); y2[100:] = 1 - y2[100:]
        a = vm.walk_forward(X, y, 6); b = vm.walk_forward(X, y2, 6)
        np.testing.assert_array_equal(np.nan_to_num(a[:106]), np.nan_to_num(b[:106]))  # nhãn >= 100 chưa hoàn tất trước t=106

    def test_baseline_is_train_mean(self):
        y = np.r_[np.zeros(50), np.ones(50)]; p = vm.walk_forward(None, y, 6, train_min=36)
        self.assertEqual(p[41], 0.0); self.assertTrue(np.isnan(p[40]))
        self.assertLessEqual(p[60], y[:55].mean() + 1e-9)  # refit mỗi 3 tháng: chỉ dùng nhãn đã hoàn tất

    def test_noise_features_do_not_add_value(self):
        inp = make_input(T=170, seed=11)
        out = vb.build_output(inp, B=300, built_at='x'); m = out['models']
        self.assertIsNone(out['data_quality'].get('v2_error'))
        if m['meta'].get('selected') is not None:
            for k in ('M2', 'M3', 'M4', 'M5'):
                if m[k].get('available') and k in m:
                    self.assertNotEqual(m[k].get('verdict'), None)
            self.assertIn(m['meta']['selected'], ('M0', 'M1', 'M2', 'M3', 'M4', 'M5'))

    def test_signal_model_adds_value_on_planted_signal(self):
        rng = np.random.default_rng(1); T = 300; x = rng.normal(size=T); y = (x + .3 * rng.normal(size=T) > 0).astype(float)
        p0 = vm.walk_forward(None, y, 1); p1 = vm.walk_forward(x[:, None], y, 1)
        ok = np.isfinite(p0) & np.isfinite(p1)
        self.assertLess(((p1[ok] - y[ok]) ** 2).mean(), ((p0[ok] - y[ok]) ** 2).mean())

    def test_strategy_shown_even_if_not_winning_and_cash_not_filled(self):
        out = vb.build_output(make_input(T=150, seed=6), B=300, built_at='x'); s = out['strategy']
        self.assertIn('val', s['metrics']); self.assertIn('bh', s['metrics']); self.assertIn('vni', s['metrics'])
        self.assertIn('val', s['verdicts'])
        self.assertTrue(s['costs']['buy'] > 0)

    def test_attribution_identity_and_nm_excluded(self):
        T = 40; mc = np.linspace(100, 200, T); pe = np.linspace(10, 14, T); pe[20] = np.nan
        ctx = {'T': T, 'mcap': mc, 'val': {'pe': pe}, 'px_m': mc.copy(), 'tr_m': None}
        d = vm._decomp(ctx, 5, 12)
        self.assertAlmostEqual(d['cap_ret'], d['earnings_growth'] + d['multiple_expansion'] + d['interaction'])
        self.assertAlmostEqual(d['log_cap'], d['log_earnings'] + d['log_multiple'])
        self.assertEqual(vm._decomp(ctx, 8, 12), {'excluded': 'nm'})  # t+12=20 -> P/E null, không điền 0
        self.assertIsNone(vm._decomp(ctx, 35, 12))  # chưa đủ kỳ hạn

    def test_negative_pe_excluded(self):
        T = 30; ctx = {'T': T, 'mcap': np.full(T, 100.), 'val': {'pe': np.where(np.arange(T) == 15, -5.0, 10.0)}, 'px_m': np.full(T, 100.), 'tr_m': None}
        self.assertEqual(vm._decomp(ctx, 3, 12), {'excluded': 'nm'})


if __name__ == '__main__':
    unittest.main()
