# -*- coding: utf-8 -*-
import os, sys, unittest, math
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
import si_derived as S


class T(unittest.TestCase):
    def test_ema_hand(self):
        a = 2 / 4  # n=3
        o = S.ema([10, 20, 30], 3)
        self.assertEqual(o[0], 10)
        self.assertAlmostEqual(o[1], a * 20 + (1 - a) * 10)
        self.assertAlmostEqual(o[2], a * 30 + (1 - a) * o[1])

    def test_ema_null_and_gap(self):
        o = S.ema([10, None, None, 20], 3)  # gap 2 -> tiếp tục
        self.assertIsNone(o[1]); self.assertIsNone(o[2])
        self.assertAlmostEqual(o[3], 0.5 * 20 + 0.5 * 10)
        o = S.ema([10, None, None, None, 20], 3)  # gap 3 -> khởi động lại
        self.assertEqual(o[4], 20)
        self.assertEqual(S.ema([None, None], 3), [None, None])

    def test_xs_z_hand_and_universe(self):
        m = {chr(97 + i): [float(i)] for i in range(8)}
        z = S.xs_zscore(m)
        mean = 3.5; sd = math.sqrt(sum((i - mean) ** 2 for i in range(8)) / 8)
        self.assertAlmostEqual(z["a"][0], (0 - mean) / sd)
        # chỉ tập con 5 ngành -> null (không tính trên tập hiển thị)
        sub = {k: m[k] for k in "abcde"}
        self.assertIsNone(S.xs_zscore(sub)["a"][0])
        self.assertAlmostEqual(S.xs_zscore(sub, min_sectors=5)["a"][0] is not None, True)

    def test_std_mad_zero(self):
        m = {chr(97 + i): [1.0] for i in range(8)}
        self.assertTrue(all(v[0] is None for v in S.xs_zscore(m).values()))
        self.assertTrue(all(v[0] is None for v in S.xs_robust_z(m).values()))
        self.assertEqual(S.ts_zscore([1.0] * 10, 5, 3)[-1], None)
        self.assertEqual(S.ts_robust_z([1.0] * 10, 5, 3)[-1], None)

    def test_robust_hand(self):
        m = {chr(97 + i): [float(v)] for i, v in enumerate([1, 2, 3, 4, 5, 6, 7, 100])}
        z = S.xs_robust_z(m)
        med = 4.5; mad = S._median([abs(v - med) for v in [1, 2, 3, 4, 5, 6, 7, 100]])
        self.assertAlmostEqual(z["h"][0], 0.67449 * (100 - med) / mad)

    def test_ts_z_hand(self):
        s = [1.0, 2.0, 3.0, 4.0]
        z = S.ts_zscore(s, 3, 3)
        w = [2, 3, 4]; sd = math.sqrt(sum((v - 3) ** 2 for v in w) / 3)
        self.assertIsNone(z[1]); self.assertAlmostEqual(z[3], 1 / sd)

    def test_composite(self):
        w = {"4W": .2, "13W": .5, "26W": .3}
        z = {"4W": [1, 1], "13W": [2, None], "26W": [3, 3]}
        o = S.composite(z, w)
        self.assertAlmostEqual(o[0], .2 + 1.0 + .9)
        self.assertIsNone(o[1])

    def test_rank(self):
        self.assertEqual(S.xs_rank([5, 5, 1, None, 9]), [2, 2, 4, None, 1])
        self.assertEqual(S.xs_rank([5, 5, 1], "avg"), [1.5, 1.5, 3])
        self.assertEqual(S.xs_pct_rank([3, 2, 1]), [1.0, 0.5, 0.0])

    def test_momentum(self):
        self.assertEqual(S.momentum([1, 2, None, 4, 8], 2), [None, None, None, 2, None])
        self.assertEqual(S.acceleration([0, 1, 3, 6, 10, 15], 1), [None, None, 1, 1, 1, 1])

    def test_hysteresis(self):
        st, du = S.hysteresis_state(list("AABBB"), 2)
        self.assertEqual(st, list("AAABB")); self.assertEqual(du, [1, 2, 3, 1, 2])
        st, _ = S.hysteresis_state(["A", None, "B"], 2)
        self.assertEqual(st, ["A", None, "B"])
        self.assertEqual(S.state_duration(list("AABA")), [1, 2, 1, 1])

    def test_z_band(self):
        self.assertEqual([S.z_band(x) for x in (2.5, 1.5, .5, -.5, -1.5, -3, None)],
                         ["Vượt trội", "Mạnh", "Trên trung bình", "Dưới trung bình", "Yếu", "Đặc biệt yếu", None])

    def test_misc(self):
        self.assertEqual(S.log_transform_pos([1, 0, None, -1])[1:], [None, None, None])
        self.assertEqual(S.winsorize([-5, None, 5], -1, 1), [-1, None, 1])
        self.assertEqual(S.sma([1, 2, 3, None, 5], 2), [None, 1.5, 2.5, None, None])
        self.assertEqual(S.rolling_median([1, 9, 2], 3)[2], 2)

    def test_no_lookahead(self):
        import random
        r = random.Random(1)
        s = [r.random() if r.random() > .1 else None for _ in range(80)]
        m = {k: [r.random() for _ in range(80)] for k in "abcdefghij"}
        T0 = 50
        for f in (lambda x: S.ema(x, 6), lambda x: S.ts_zscore(x, 20, 10), lambda x: S.sma(x, 4),
                  lambda x: S.rolling_median(x, 5), lambda x: S.momentum(x, 4), lambda x: S.ts_robust_z(x, 20, 10)):
            self.assertEqual(f(s)[:T0 + 1], f(s[:T0 + 1]))
        full = S.xs_zscore(m); cut = S.xs_zscore({k: v[:T0 + 1] for k, v in m.items()})
        for k in m: self.assertEqual(full[k][:T0 + 1], cut[k])
        raw = [r.choice("ABCD") for _ in range(60)]
        self.assertEqual(S.hysteresis_state(raw, 2)[0][:T0], S.hysteresis_state(raw[:T0], 2)[0])


if __name__ == "__main__":
    unittest.main()
