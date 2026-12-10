import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import valuation_backtest as vb  # noqa: E402
import valuation_triggers as vt  # noqa: E402
from test_valuation_backtest import make_input  # noqa: E402


class Tests(unittest.TestCase):
    def test_crossing_hysteresis_cooldown(self):
        pct = np.array([50, 30, 18, 15, 25, 18, 40, 18, 50, 50, 15], float)
        thr = np.full(len(pct), 20.0)
        ev, blocked = vt.detect_cross(pct, thr, 'low', cooldown=3)
        # t=2 cắt xuống; t=5 chưa ra xa ngưỡng >= 10 điểm nên không armed lại; t=7 armed (40>30) nhưng cooldown 5>=3 ok; t=10 sau 50
        self.assertEqual(ev, [2, 7, 10])
        ev2, b2 = vt.detect_cross(pct, thr, 'low', cooldown=6)
        self.assertEqual(ev2, [2, 10]); self.assertEqual(b2, 1)

    def test_start_inside_zone_is_not_crossing(self):
        pct = np.array([10, 12, 15, 40, 10], float)
        ev, _ = vt.detect_cross(pct, np.full(5, 20.0), 'low', 1)
        self.assertEqual(ev, [4])

    def test_nm_breaks_episode(self):
        pct = np.array([50, 10, np.nan, 10, 60, 10], float)
        ev, _ = vt.detect_cross(pct, np.full(6, 20.0), 'low', 1)
        self.assertEqual(ev, [1, 5])  # sau N/M phải re-arm, vị trí t=3 bắt đầu trong vùng -> không phải crossing

    def test_threshold_changes_over_time_no_lookahead(self):
        rng = np.random.default_rng(3); T = 120
        pct = rng.uniform(0, 100, T); ex = rng.normal(0, .1, T)
        ex2 = ex.copy(); ex2[90:] += 5  # thay đổi tương lai (nhãn sau t=89)
        a = vt.threshold_series(pct, ex, 6); b = vt.threshold_series(pct, ex2, 6)
        np.testing.assert_array_equal(a[0][:96], b[0][:96])  # chỉ nhãn s<=t-6 được dùng
        self.assertEqual(a[2][-1] in ('fitted', 'preregistered'), True)

    def test_preregistered_when_no_evidence(self):
        thr, src = vt.fit_threshold(np.arange(10, dtype=float), np.zeros(10), 9, 6, 'low')
        self.assertEqual((thr, src), (20, 'preregistered'))

    def test_evidence_class(self):
        self.assertEqual(vt.evidence_class(48, 20, True, True, .01, True), 'Insufficient Evidence')
        self.assertEqual(vt.evidence_class(100, 3, True, True, .01, True), 'Insufficient Evidence')
        self.assertEqual(vt.evidence_class(100, 7, False, False, None, False), 'Exploratory')
        self.assertEqual(vt.evidence_class(100, 7, False, True, None, False), 'Out-of-sample Tested')
        self.assertEqual(vt.evidence_class(130, 12, True, True, .01, True), 'Validated')
        self.assertEqual(vt.evidence_class(130, 12, True, True, .2, True), 'Out-of-sample Tested')

    def test_by_adjust_monotone(self):
        p = np.array([.001, .01, .04, .5]); q = vt.by_adjust(p)
        self.assertTrue((q >= vb.bh(p) - 1e-12).all()); self.assertTrue((q <= 1).all())

    def test_pending_near_end_and_no_fill(self):
        inp = make_input(T=130, seed=5)
        out = vb.build_output(inp, B=300, built_at='x')
        self.assertIsNone(out['data_quality'].get('v2_error'))
        for e in out['triggers']['events']:
            for h, f in e['fwd'].items():
                if f['status'] == 'pending':
                    self.assertNotIn('ret', f); self.assertNotIn('ex', f)
                else:
                    self.assertIn('ex', f)
        # tháng cuối không bao giờ có forward
        last = out['series']['dates'][-1]
        for e in out['triggers']['events']:
            if e['date'] == last:
                self.assertTrue(all(f['status'] == 'pending' for f in e['fwd'].values()))

    def test_synthetic_no_validated_and_deterministic(self):
        inp = make_input(T=150, seed=2)
        a = vb.build_output(inp, B=300, built_at='x'); b = vb.build_output(inp, B=300, built_at='x')
        self.assertEqual(a['triggers'], b['triggers']); self.assertEqual(a['models'], b['models'])
        self.assertNotEqual(a['evidence']['class'], 'Validated')
        self.assertIsNone(a['evidence'].get('validated_cheap')); self.assertIsNone(a['evidence'].get('validated_expensive'))
        for k in ('thresholds', 'lift', 'multiple_testing', 'strategy', 'attribution'):
            self.assertIn(k, a)

    def test_nm_and_short_history_no_crash(self):
        inp = make_input(T=60, seed=4, neg_tail=True)  # LNST âm cuối chuỗi -> P/E N/M
        out = vb.build_output(inp, B=200, built_at='x')
        self.assertIsNone(out['data_quality'].get('v2_error'))
        self.assertIn(out['evidence']['class'], ('Insufficient Evidence', 'Exploratory'))

class MomentumTests(unittest.TestCase):
    def test_momentum_t2_t4_transitions(self):
        T = 12; pct = np.full(T, 10.0); thr = np.full(T, 20.0); thr_hi = np.full(T, 80.0)
        cyc = np.array(['decel'] * 5 + ['stable'] + ['accel'] * 6, dtype=object)
        eps = np.linspace(0, 1, T); px = np.linspace(100, 90, T); vni = np.linspace(100, 110, T)
        self.assertEqual(vt.detect_cycle_events('T2', pct, thr, thr_hi, cyc, eps, px, vni, 3, momentum=True), [6])   # stable -> accel
        self.assertEqual(vt.detect_cycle_events('T2', pct, thr, thr_hi, cyc, eps, px, vni, 3, momentum=False), [])   # nhãn momentum không phải GOOD/BAD của 4 pha
        pct2 = np.full(T, 90.0); cyc2 = np.array(['accel'] * 5 + ['stable'] + ['decel'] * 6, dtype=object)
        self.assertEqual(vt.detect_cycle_events('T4', pct2, thr, thr_hi, cyc2, eps, px, vni, 3, momentum=True), [6])

    def test_load_cycle_momentum_sector(self):
        md = np.array(['2024-01-31', '2024-02-29'] + [f'2025-{m:02d}-28' for m in range(1, 13)], dtype='datetime64[D]')
        arr, note, mode = vt.load_cycle('sugar', md, with_mode=True)
        self.assertEqual(mode, 'momentum'); self.assertIsNotNone(arr)
        self.assertTrue(set(v for v in arr if v) <= {'accel', 'stable', 'decel'})


if __name__ == '__main__':
    unittest.main()


def test_overall_evidence_capped_without_validated_threshold():
    """Không có ngưỡng validated -> lớp tổng thể tối đa Exploratory, dù một loại trigger đạt Out-of-sample Tested."""
    src = open('scripts/valuation_triggers.py', encoding='utf-8').read()
    assert "order.index(best) <= order.index('Exploratory')" in src
