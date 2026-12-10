import json
import sys
import unittest
from pathlib import Path
from unittest import mock

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import valuation_models as vm  # noqa: E402
import valuation_policy as vp  # noqa: E402
from test_valuation_models import make_out_inp  # noqa: E402


class PolicyTests(unittest.TestCase):
    def test_episode_needs_observed_off_and_no_overlap(self):
        nan = np.nan
        self.assertEqual(vp.find_episodes(np.array([nan, 1, 1, 0, 1.]), 6), [4])          # on đầu tiên không có off quan sát -> không phải off->on
        s = np.array([0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 1.])
        st = vp.find_episodes(s, 6)
        self.assertEqual(st, [1, 7, 15])                                                   # 3,5 nằm trong kỳ giữ; 10 < 13
        self.assertTrue(all(b - a >= 6 for a, b in zip(st, st[1:])))
        # còn on khi hết kỳ: chỉ vào lại sau off xác nhận rồi on mới
        s2 = np.array([0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1.])
        self.assertEqual(vp.find_episodes(s2, 6), [1, 11])

    def test_signal_na_not_zero_and_pit_median(self):
        a = np.array([np.nan, .1, .2, .3, np.nan]); med = np.array([np.nan, np.nan, .1, .15, .2]); pct = np.array([10, 10, 80, 10, 10.])
        s = vp.signal_series(a, med, pct)
        self.assertTrue(np.isnan(s[0]) and np.isnan(s[1]) and np.isnan(s[4]))
        self.assertEqual(list(s[2:4]), [0.0, 1.0])
        x = np.arange(40, dtype=float); y = x.copy(); y[30:] += 100
        np.testing.assert_array_equal(np.nan_to_num(vp.rs_median_pit(x, 24)[:30]), np.nan_to_num(vp.rs_median_pit(y, 24)[:30]))   # không look-ahead
        self.assertAlmostEqual(vp.rs_median_pit(x, 24)[30], np.median(x[:30]))

    def test_few_episodes_is_insufficient_and_json_pure(self):
        out, inp = make_out_inp(T=150, seed=3); p = vp.build_policy(out, inp)
        json.dumps(p)
        self.assertFalse(p['criteria_locked']); self.assertIsNone(p['vs_all_sectors'])
        self.assertIn('definition', p); self.assertTrue(p['definition']['locked_before_results'])
        if p['summary']['n'] < vp.MIN_EPISODES:
            self.assertEqual(p['ladder_hint'], 'insufficient'); self.assertNotIn('mean_net_excess', p['summary'])

    def test_summary_with_enough_episodes(self):
        out, inp = make_out_inp(T=190, seed=3)
        P = vm.prep_market(out, inp); T = P['T']
        sig = np.full(T, np.nan); sig[40:] = np.tile([0., 1., 1., 1., 1., 1., 1., 0.], T)[:T - 40]   # chu kỳ 8 tháng off/on
        with mock.patch.object(vp, 'signal_series', return_value=sig):
            p = vp.build_policy(out, inp)
        eps = p['episodes']; self.assertGreaterEqual(len(eps), 6)
        done = [e for e in eps if e['status'] == 'done']
        self.assertEqual(p['summary']['n'], len(done)); self.assertEqual(p['ladder_hint'], 'exploratory_retro')
        for a, b in zip(eps, eps[1:]):
            self.assertLessEqual(a['end'], b['start'])                                      # không chồng lấn
        s = p['summary']
        self.assertAlmostEqual(s['mean_net_excess'], np.mean([e['net_excess'] for e in done]), places=4)
        self.assertAlmostEqual(s['p_rel'], np.mean([e['net_excess'] > 0 for e in done]), places=3)
        self.assertEqual(set(s['p_down']), {'10', '15', '20'}); self.assertEqual(len(s['ci95']), 2)
        self.assertIn('mean_net_excess', p['vs_unconditional']); self.assertIsNotNone(p['vs_vnindex'])
        self.assertFalse(p['criteria_locked']); self.assertIsNone(p['vs_all_sectors'])

    def test_open_episode_not_counted(self):
        out, inp = make_out_inp(T=60, seed=3); P = vm.prep_market(out, inp); T = P['T']
        sig = np.full(T, np.nan); sig[10:] = 0.0; sig[T - 3:] = 1.0                        # off ... on ở 3 tháng cuối: chưa đủ 6 tháng
        with mock.patch.object(vp, 'signal_series', return_value=sig):
            p = vp.build_policy(out, inp)
        self.assertEqual([e['status'] for e in p['episodes']], ['open']); self.assertEqual(p['summary']['n'], 0)
        self.assertEqual(p['ladder_hint'], 'insufficient')


if __name__ == '__main__':
    unittest.main()
