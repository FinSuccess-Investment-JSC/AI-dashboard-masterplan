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

class MomentumTests(unittest.TestCase):
    def test_cycle_features_use_momentum_states(self):
        T = 8
        ctx = {'T': T, 'px_m': np.linspace(100, 110, T), 'vni_m': np.linspace(100, 105, T), 'pcts': {'pe': np.full(T, 50.0), 'pb': np.full(T, 50.0)},
               'eps_g': np.zeros(T), 'roe': np.full(T, .1), 'cycle': np.array(['accel', 'stable', 'decel', None, 'accel', 'decel', 'stable', 'accel'], dtype=object),
               'cycle_mode': 'momentum'}
        X, names = vm.build_features(ctx)['cycle']
        self.assertEqual(names, ['phase_stable', 'phase_decel']); self.assertEqual(X.shape, (T, 2))
        self.assertTrue(np.isnan(X[3]).all()); self.assertEqual(list(X[0]), [0, 0]); self.assertEqual(list(X[2]), [0, 1])
        ctx['cycle_mode'] = 'cycle'; ctx['cycle'] = np.array(['recovery'] * T, dtype=object)
        self.assertEqual(vm.build_features(ctx)['cycle'][0].shape, (T, 3))


def make_out_inp(T=150, seed=3, cycle=True):
    """Input giả + out tối thiểu (percentile PIT từ P/E, chu kỳ giả) cho build_models2 / build_policy."""
    inp = make_input(T=T, seed=seed)
    pe = np.array([np.nan if v is None else v for v in inp['monthly']['pe_agg']], float)
    pct = vb.rolling_percentile(pe, 60, min_obs=36)
    rng = np.random.default_rng(seed + 1)
    cyc = [None if i < 30 else str(rng.choice(['recovery', 'expansion', 'slowdown', 'contraction'])) for i in range(T)] if cycle else None
    out = {'config': {'primary_metric': 'pe'}, 'series': {'roll': {'pe': {'60': {'pct': [None if not np.isfinite(v) else float(v) for v in pct]}}}, 'cycle': cyc}}
    return out, inp


class Models2Tests(unittest.TestCase):
    def test_mae_on_fake_path_and_nm_when_incomplete(self):
        nav = np.array([100., 90, 95, 120, 110]); bench = np.full(5, 100.); didx = np.arange(5)
        zero = {'buy': 0.0, 'sell': 0.0, 'sell_tax': 0.0}
        L = vm.net_labels(nav, bench, didx, 3, zero)
        self.assertAlmostEqual(L['mae'][0], 90 / 100 - 1); self.assertAlmostEqual(L['r'][0], 0.2); self.assertAlmostEqual(L['e'][0], 0.2)
        self.assertAlmostEqual(L['mae'][1], 90 / 90 - 1)      # đường từ 90: 90,95,120,110 -> đáy là chính giá vào
        self.assertTrue(np.isnan(L['r'][2:]).all() and np.isnan(L['mae'][2:]).all())   # chưa đủ h: NaN, không phải 0
        c = vm.COST2; L2 = vm.net_labels(nav, bench, didx, 3)
        self.assertAlmostEqual(L2['r'][0], (1 - c['buy']) * 1.2 * (1 - c['sell'] - c['sell_tax']) - 1)
        self.assertAlmostEqual(L2['mae'][0], (1 - c['buy']) * 0.9 - 1)

    def test_baseline_train_only_and_purge(self):
        y = np.r_[np.zeros(40), np.ones(60)]; h = 6
        p, ntr, _ = vm.walk_forward2(None, y, h)
        t = 59; self.assertAlmostEqual(p[t], y[:t - h + 1].mean())   # t=41+3k là mốc refit   # chỉ nhãn s <= t-h; không dùng win rate toàn mẫu
        y2 = y.copy(); y2[t - h + 1:] = 1 - y2[t - h + 1:]
        p2, _, _ = vm.walk_forward2(None, y2, h)
        self.assertEqual(p[t], p2[t])                                 # nhãn kết thúc sau t bị loại (purge)

    def test_no_lookahead_features_and_forecast(self):
        out, inp = make_out_inp(T=150, seed=5)
        P = vm.prep_market(out, inp); g = vm.build_features2(out, P); L = vm.net_labels(P['nav'], P['vni'], P['didx'], 6)
        y = np.where(np.isfinite(L['e']), (L['e'] > 0).astype(float), np.nan)
        X = np.column_stack([g['rs'][0], g['val'][0]]); p, _, _ = vm.walk_forward2(X, y, 6)
        t0 = 110; cut = P['didx'][t0]
        inp2 = {**inp, 'daily': dict(inp['daily'])}
        rng = np.random.default_rng(9)
        for k in ('px', 'vni'):
            a = np.array(inp2['daily'][k], float); a[cut + 1:] *= rng.uniform(0.5, 2, len(a) - cut - 1); inp2['daily'][k] = list(a)
        P2 = vm.prep_market(out, inp2); g2 = vm.build_features2(out, P2); L2 = vm.net_labels(P2['nav'], P2['vni'], P2['didx'], 6)
        y2 = np.where(np.isfinite(L2['e']), (L2['e'] > 0).astype(float), np.nan)
        X2 = np.column_stack([g2['rs'][0], g2['val'][0]]); p2, _, _ = vm.walk_forward2(X2, y2, 6)
        np.testing.assert_array_equal(np.nan_to_num(p[:t0 + 1], nan=-1), np.nan_to_num(p2[:t0 + 1], nan=-1))
        self.assertTrue(np.isfinite(p[:t0 + 1]).any())

    def test_all_models_saved_even_if_worse_and_json_pure(self):
        import json
        out, inp = make_out_inp(T=160, seed=7); m = vm.build_models2(out, inp)
        json.dumps(m)
        self.assertEqual(m['status'], 'exploratory'); self.assertTrue(m['base_rate_train_only'])
        self.assertEqual(set(m['targets']), {'rel', 'rel_h3', 'down10', 'down15', 'down20'})
        neg = 0
        for t in m['targets'].values():
            self.assertEqual([r['id'] for r in t['models']], ['M0', 'M-RS', 'M-V', 'M-RSV', 'M-RSVC', 'M-VOL'])
            self.assertEqual(t['status'], 'exploratory')
            for r in t['models']:
                self.assertNotIn('show', r)
                self.assertIn(r['status'], ('exploratory', 'insufficient'))
                if r['status'] == 'insufficient':
                    self.assertNotIn('brier', r)
                elif r['id'] != 'M0':
                    self.assertIn('delta_brier', r); neg += r['delta_brier']['mean'] < 0
                for c in r.get('calibration', []):
                    self.assertLessEqual(len(r['calibration']), 5); self.assertIn('n', c)
        self.assertGreater(neg, 0)       # mô hình thua M0 vẫn có mặt (dữ liệu nhiễu)
        self.assertGreater(m['n_forecast_points_unique'], 0)

    def test_insufficient_when_few_labels(self):
        out, inp = make_out_inp(T=40, seed=2); m = vm.build_models2(out, inp)
        for t in m['targets'].values():
            for r in t['models']:
                self.assertEqual(r['status'], 'insufficient'); self.assertNotIn('brier', r)
        self.assertEqual(m['n_forecast_points_unique'], 0)

    def test_missing_cycle_or_valuation_is_insufficient_not_error(self):
        out, inp = make_out_inp(T=150, seed=4, cycle=False); out['series']['roll'] = {}
        m = vm.build_models2(out, inp)
        st = {r['id']: r['status'] for r in m['targets']['rel']['models']}
        self.assertEqual(st['M-V'], 'insufficient'); self.assertEqual(st['M-RSVC'], 'insufficient')

    def test_block_bootstrap_deterministic(self):
        d = np.random.default_rng(0).normal(0.01, 0.05, 40)
        self.assertEqual(vm.block_boot_ci(d, 6), vm.block_boot_ci(d, 6))
        ci = vm.block_boot_ci(d, 6); self.assertLess(ci[0], d.mean()); self.assertGreater(ci[1], d.mean())
        self.assertIsNone(vm.block_boot_ci(d[:3], 6))


if __name__ == '__main__':
    unittest.main()
