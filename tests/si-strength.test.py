# -*- coding: utf-8 -*-
"""Test build_sector_strength: percentile, robust Z, RS, gate trading, composite, smoothing, rotation,
không look-ahead, null không thành 0. Chạy: python -X utf8 -I tests/si-strength.test.py"""
import copy
import json
import math
import os
import random
import sys
import unittest

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import build_sector_strength as B  # noqa: E402
import build_sector_index_variants as IV  # noqa: E402
import si_derived as D  # noqa: E402

CFG = B.CFG


# ---------------------------------------------------------------- dữ liệu giả lập
def synth(n=130, nsec=9, per=4, seed=7, incomplete_last=True):
    rnd = random.Random(seed)
    weeks = [{"id": "W%03d" % t, "complete": True, "last_trading_date": "d%d" % t} for t in range(n)]
    if incomplete_last:
        weeks[-1]["complete"] = False
    sectors, stocks, ffr = [], {}, {}
    for s in range(nsec):
        key = "s%d" % s
        sectors.append({"key": key, "label": key.upper(), "route_key": key, "tickers": []})
        drift = (s - nsec / 2) * 0.0008
        for i in range(per):
            tk = "%s_%d" % (key, i)
            p, adc = 20.0, []
            for t in range(n):
                p *= 1 + drift + rnd.gauss(0, 0.03)
                adc.append(round(p, 4))
            stocks[tk] = {"primary_sector": key, "sectors": [key], "adc": adc, "c": adc,
                          "val": [rnd.uniform(5e9, 3e10) * (1 + 0.1 * (s % 3)) for _ in range(n)],
                          "days": [5] * n, "sessions_traded": [5] * n,
                          "mcap": [rnd.uniform(1e12, 8e12) * (i + 1) for _ in range(n)]}
            ffr[tk] = {"ratio": 0.4 + 0.1 * (i % 4)}
    vn, v = [], 1000.0
    for t in range(n):
        v *= 1 + rnd.gauss(0.0005, 0.02)
        vn.append(v)
    weekly = {"weeks": weeks, "sectors": sectors, "stocks": stocks, "benchmark": {"VNINDEX": {"c": vn}}}
    return weekly, {"tickers": ffr}


def idx_of(weekly, ff):
    res = IV.compute(weekly, ff)
    return {"series": res["series"], "benchmark": res["benchmark"],
            "sectors": [{"key": s["key"], "label": s["label"], "route_key": s["key"]} for s in weekly["sectors"]]}


# ---------------------------------------------------------------- percentile
class TestPercentile(unittest.TestCase):
    def test_formula_and_range(self):
        p = B.percentile({"a": 5.0, "b": 3.0, "c": 1.0, "d": 4.0})
        self.assertEqual(p["a"], 100.0)
        self.assertEqual(p["c"], 0.0)
        self.assertAlmostEqual(p["d"], 100 * (4 - 2) / 3)
        self.assertAlmostEqual(p["b"], 100 * (4 - 3) / 3)
        for v in p.values():
            self.assertTrue(0 <= v <= 100)

    def test_ties_average_rank(self):
        p = B.percentile({"a": 2.0, "b": 2.0, "c": 1.0})
        self.assertAlmostEqual(p["a"], 75.0)   # hạng TB 1.5 -> 100*(3-1.5)/2
        self.assertEqual(p["a"], p["b"])
        self.assertEqual(p["c"], 0.0)

    def test_n_less_than_2_is_null(self):
        self.assertEqual(B.percentile({"a": 1.0}), {"a": None})
        self.assertEqual(B.percentile({"a": 1.0, "b": None}), {"a": None, "b": None})
        self.assertIsNotNone(B.percentile({"a": 1.0, "b": 2.0})["a"])

    def test_missing_not_ranked_as_zero(self):
        p = B.percentile({"a": -5.0, "b": None, "c": 1.0})
        self.assertIsNone(p["b"])
        self.assertEqual(p["a"], 0.0)
        self.assertEqual(p["c"], 100.0)

    def test_min_n(self):
        self.assertEqual(B.percentile({"a": 1.0, "b": 2.0, "c": 3.0}, min_n=8), {"a": None, "b": None, "c": None})


# ---------------------------------------------------------------- robust z
class TestRobustZ(unittest.TestCase):
    def test_known_value(self):
        vals = {"a": 1.0, "b": 2.0, "c": 3.0, "d": 4.0, "e": 5.0, "f": 6.0, "g": 7.0, "h": 8.0, "i": 9.0}
        z, m = B.robust_z(vals, 8)
        self.assertEqual(m, "robust")
        self.assertAlmostEqual(z["e"], 0.0)
        self.assertAlmostEqual(z["i"], (9 - 5) / (1.4826 * 2.0), places=3)

    def test_clip(self):
        vals = {k: float(i) for i, k in enumerate("abcdefghi")}
        vals["j"] = 1e6
        z, _ = B.robust_z(vals, 8)
        self.assertEqual(z["j"], 3.0)
        vals["j"] = -1e6
        z, _ = B.robust_z(vals, 8)
        self.assertEqual(z["j"], -3.0)

    def test_mad_zero_falls_back_to_rank(self):
        vals = {k: 1.0 for k in "abcdefgh"}
        vals["i"] = 5.0
        vals["j"] = -4.0
        z, m = B.robust_z(vals, 8)
        self.assertEqual(m, "rank")
        self.assertGreater(z["i"], z["a"])
        self.assertLess(z["j"], z["a"])
        self.assertTrue(all(abs(v) <= 3 for v in z.values()))
        self.assertAlmostEqual(z["i"], -z["j"], places=6)   # đối xứng

    def test_too_few_sectors_or_none(self):
        z, m = B.robust_z({"a": 1.0, "b": 2.0, "c": None}, 8)
        self.assertIsNone(m)
        self.assertTrue(all(v is None for v in z.values()))
        vals = {k: float(i) for i, k in enumerate("abcdefghi")}
        vals["x"] = None
        z, m = B.robust_z(vals, 8)
        self.assertIsNone(z["x"])            # null không thành 0


# ---------------------------------------------------------------- RS
class TestRS(unittest.TestCase):
    def test_ra_rs_hand_calc(self):
        rnd = random.Random(1)
        s = [rnd.gauss(0.004, 0.03) for _ in range(30)]
        b = [rnd.gauss(0.002, 0.02) for _ in range(30)]
        r = B.rs_layer(s, b, CFG)
        t, k = 29, 13
        e = [math.log(1 + s[j]) - math.log(1 + b[j]) for j in range(t - k + 1, t + 1)]
        m = sum(e) / k
        sd = math.sqrt(sum((x - m) ** 2 for x in e) / (k - 1))
        self.assertAlmostEqual(r["ex_log_13w"][t], sum(e))
        self.assertAlmostEqual(r["ra_rs_13w"][t], sum(e) / (sd * math.sqrt(k)))
        self.assertIsNone(r["ra_rs_26w"][24])           # chưa đủ 26 tuần
        self.assertIsNotNone(r["ra_rs_26w"][29])

    def test_zero_vol_is_null(self):
        s = [0.01] * 20
        b = [0.01] * 20
        r = B.rs_layer(s, b, CFG)
        self.assertIsNone(r["ra_rs_13w"][19])

    def test_missing_week_blocks_window_not_zero(self):
        rnd = random.Random(2)
        s = [rnd.gauss(0.003, 0.03) for _ in range(40)]
        b = [rnd.gauss(0.002, 0.02) for _ in range(40)]
        s2 = list(s)
        s2[30] = None
        r = B.rs_layer(s2, b, CFG)
        for t in range(30, 43):
            if t < 40:
                self.assertIsNone(r["ra_rs_13w"][t], t)
        self.assertIsNotNone(r["ra_rs_13w"][29])
        self.assertIsNotNone(r["ra_rs_4w"][34])

    def test_beta_known(self):
        rnd = random.Random(3)
        b = [rnd.gauss(0.002, 0.02) for _ in range(80)]
        s = [0.001 + 1.5 * x for x in b]          # beta ~ 1.5 (log-return xấp xỉ)
        r = B.rs_layer(s, b, CFG)
        self.assertAlmostEqual(r["beta_52w"][79], 1.5, delta=0.1)
        self.assertIsNone(r["beta_52w"][20])      # < 26 quan sát

    def test_beta_uses_only_past(self):
        rnd = random.Random(4)
        s = [rnd.gauss(0, 0.03) for _ in range(90)]
        b = [rnd.gauss(0, 0.02) for _ in range(90)]
        r1 = B.rs_layer(s, b, CFG)
        s2 = s[:60] + [x * 5 for x in s[60:]]
        r2 = B.rs_layer(s2, b, CFG)
        for f in ("beta_52w", "ra_rs_13w", "ra_rs_26w", "ra_rs_msci", "ra_rs_beta13"):
            self.assertEqual(r1[f][:60], r2[f][:60], f)

    def test_rs_ratio_rebase_on_gap(self):
        s = [0.01] * 5 + [None] + [0.02] * 4
        b = [0.0] * 10
        lvl, seg = B.rs_ratio_chain(s, b)
        self.assertIsNone(lvl[5])
        self.assertEqual(seg[4], 0)
        self.assertEqual(seg[6], 1)
        self.assertAlmostEqual(lvl[6], 100 * 1.02)


# ---------------------------------------------------------------- composite / gate / smoothing
class TestScore(unittest.TestCase):
    keys = ["a", "b", "c"]

    def test_combine_null_when_missing_no_reweight(self):
        z = {"rs": {"a": [1.0, 1.0], "b": [1.0, 1.0], "c": [1.0, 1.0]},
             "breadth": {"a": [1.0, None], "b": [1.0, 1.0], "c": [1.0, 1.0]},
             "trading": {"a": [1.0, 1.0], "b": [1.0, 1.0], "c": [1.0, 1.0]}}
        c = B.combine(z, CFG["models"]["C"], self.keys, 2)
        self.assertAlmostEqual(c["a"][0], 1.0)
        self.assertIsNone(c["a"][1])
        cb = B.combine(z, CFG["models"]["B"], self.keys, 2)   # B không dùng trading
        self.assertAlmostEqual(cb["b"][0], 1.0)
        ca = B.combine(z, CFG["models"]["A"], self.keys, 2)   # A chỉ RS: thiếu breadth không ảnh hưởng
        self.assertAlmostEqual(ca["a"][1], 1.0)

    def test_model_weights_sum_one(self):
        for m, w in CFG["models"].items():
            self.assertAlmostEqual(sum(w.values()), 1.0)

    def test_trading_direction_lock(self):
        keys = ["k%d" % i for i in range(10)]
        NW = 1
        rs_raw = {k: [float(i)] for i, k in enumerate(keys)}
        # k9 và k8: excess âm nhưng thanh khoản đột biến; k0: excess dương, thanh khoản thấp
        ex = {k: [(-0.1 if k in ("k8", "k9") else 0.1)] for k in keys}
        SF = {f: {k: [0.0] for k in keys} for f in ["out4_pct", "out13_pct", "ma10_pct", "ma26_pct",
                                                    "val_share_chg4", "val_share_chg13", "rel_volume26",
                                                    "outperf_val_share"]}
        for i, k in enumerate(keys):
            for f in ("val_share_chg4", "val_share_chg13", "outperf_val_share", "rel_volume26"):
                SF[f][k] = [float(i) + (1.0 if f == "rel_volume26" else 0.0)]
            for f in ("out4_pct", "out13_pct", "ma10_pct", "ma26_pct"):
                SF[f][k] = [float(i * 10)]
        G = B.groups_z(rs_raw, ex, SF, CFG, keys, NW, [True])
        self.assertGreater(G["z_trading_ungated"]["k9"][0], 1.0)
        self.assertLessEqual(G["z"]["trading"]["k9"][0], 0.0)     # không được cộng điểm
        self.assertLessEqual(G["z"]["trading"]["k8"][0], 0.0)
        self.assertEqual(G["z"]["trading"]["k7"][0], G["z_trading_ungated"]["k7"][0])
        self.assertEqual(G["gated"]["k9"][0], 1)
        # excess âm + thanh khoản cạn: vẫn bị trừ
        ex2 = dict(ex)
        ex2["k0"] = [-0.1]
        G2 = B.groups_z(rs_raw, ex2, SF, CFG, keys, NW, [True])
        self.assertLess(G2["z"]["trading"]["k0"][0], 0.0)

    def test_gate_null_when_excess_missing(self):
        keys = ["k%d" % i for i in range(9)]
        SF = {f: {k: [float(i)] for i, k in enumerate(keys)} for f in
              ["out4_pct", "out13_pct", "ma10_pct", "ma26_pct", "val_share_chg4", "val_share_chg13",
               "rel_volume26", "outperf_val_share"]}
        for k in keys:
            SF["rel_volume26"][k] = [1.0 + 0.1 * keys.index(k)]
        ex = {k: [0.1] for k in keys}
        ex["k3"] = [None]
        G = B.groups_z({k: [float(i)] for i, k in enumerate(keys)}, ex, SF, CFG, keys, 1, [True])
        self.assertIsNone(G["z"]["trading"]["k3"][0])

    def test_ema_before_rank(self):
        keys = ["a", "b"]
        comp = {"a": [0.0, 0.0, 3.0], "b": [1.0, 1.0, 1.0]}
        sm = B.smooth_matrix(comp, 3, keys)
        self.assertAlmostEqual(sm["a"][2], 0.5 * 3.0 + 0.5 * 0.0)
        p_raw = B.percentile({k: comp[k][2] for k in keys})
        p_sm = B.percentile({k: sm[k][2] for k in keys})
        self.assertEqual(p_raw["a"], 100.0)
        self.assertEqual(p_sm["a"], 100.0)
        sm2 = B.smooth_matrix(comp, 6, keys)      # EMA6 chậm hơn: a=3/7 < b=1
        self.assertEqual(B.percentile({k: sm2[k][2] for k in keys})["a"], 0.0)
        self.assertEqual(B.smooth_matrix(comp, 0, keys)["a"], comp["a"])

    def test_ema_none_stays_none(self):
        sm = B.smooth_matrix({"a": [1.0, None, 2.0]}, 3, ["a"])
        self.assertIsNone(sm["a"][1])


class TestHistRotation(unittest.TestCase):
    def test_hist_pct_min_obs_and_trailing(self):
        rnd = random.Random(5)
        a = [rnd.random() for _ in range(300)]
        h = B.hist_pct(a, 156, 52)
        self.assertIsNone(h[50])
        self.assertIsNotNone(h[51])
        a2 = a[:200] + [x + 10 for x in a[200:]]
        h2 = B.hist_pct(a2, 156, 52)
        self.assertEqual(h[:200], h2[:200])
        self.assertEqual(B.hist_pct([1.0] * 60, 156, 52)[59], 50.0)   # ties -> trung vị
        top = [0.0] * 60 + [5.0]
        self.assertGreater(B.hist_pct(top, 156, 52)[60], 98.0)

    def test_hist_missing_not_counted(self):
        a = [None] * 30 + [float(i) for i in range(30)]
        self.assertIsNone(B.hist_pct(a, 156, 52)[59])

    def test_rotation_rules(self):
        pct = [80, 80, 30, 30, 60, 60, None, 55]
        d4 = [10, -10, -10, 10, 3, -4.9, 5, None]
        r = B.rotation_raw(pct, d4, 5.0)
        self.assertEqual(r, ["leading", "weakening", "lagging", "improving", "stable", "stable", None, None])
        self.assertEqual(B.rotation_raw([50], [5.0], 5.0), ["leading"])   # |d|=5 không < 5

    def test_confirmation_two_weeks(self):
        st, _ = D.hysteresis_state(["leading", "weakening", "leading", "weakening", "weakening"], 2)
        self.assertEqual(st, ["leading", "leading", "leading", "leading", "weakening"])

    def test_delta(self):
        d = B.delta([1.0, None, 3.0, 4.0, 10.0], 2)
        self.assertEqual(d, [None, None, 2.0, None, 7.0])


# ---------------------------------------------------------------- pipeline: không look-ahead, null
class TestPipeline(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.weekly, cls.ff = synth()
        cls.idx = idx_of(cls.weekly, cls.ff)
        cls.R = B.build(cls.weekly, cls.ff, cls.idx)

    def test_incomplete_week_null(self):
        out = self.R["out"]
        n = len(self.R["weeks"]) - 1
        for f in ("pct_xs", "composite_raw", "composite_smoothed", "rotation_state", "ra_rs_13w", "out4_pct",
                  "val_share", "reliability", "model_pct_iqr", "d_pct_4w"):
            for k in self.R["keys"]:
                self.assertIsNone(out[f][k][n], (f, k))

    def test_percentile_valid_and_matches_formula(self):
        out = self.R["out"]
        keys = self.R["keys"]
        t = max(t for t, c in enumerate(self.R["complete"]) if c)
        vals = {k: out["composite_smoothed"][k][t] for k in keys}
        ref = B.percentile(vals, CFG["min_sectors"])
        got = {k: out["pct_xs"][k][t] for k in keys}
        for k in keys:
            if ref[k] is None:
                self.assertIsNone(got[k])
            else:
                self.assertAlmostEqual(ref[k], got[k])
                self.assertTrue(0 <= got[k] <= 100)
        self.assertGreaterEqual(sum(1 for v in got.values() if v is not None), CFG["min_sectors"])

    def test_composite_equals_sum_of_contributions(self):
        out = self.R["out"]
        n = 0
        for k in self.R["keys"]:
            for t in range(len(self.R["weeks"])):
                c = out["composite_raw"][k][t]
                if c is None:
                    for g in CFG["groups"]:
                        self.assertIsNone(out["contrib_" + g][k][t])
                    continue
                n += 1
                s = sum(out["contrib_" + g][k][t] for g in CFG["groups"])
                self.assertAlmostEqual(c, s, places=9)
        self.assertGreater(n, 100)

    def test_composite_null_when_component_missing(self):
        out = self.R["out"]
        for k in self.R["keys"]:
            for t in range(len(self.R["weeks"])):
                if out["composite_raw"][k][t] is not None:
                    for g in CFG["groups"]:
                        if CFG["models"][CFG["official_model"]][g] > 0:
                            self.assertIsNotNone(out["z_" + g][k][t])
                for g in CFG["groups"]:
                    if CFG["models"][CFG["official_model"]][g] > 0 and out["z_" + g][k][t] is None:
                        self.assertIsNone(out["composite_raw"][k][t])

    def test_z_clipped(self):
        for g in ("z_rs", "z_breadth", "z_trading"):
            for k in self.R["keys"]:
                for v in self.R["out"][g][k]:
                    if v is not None:
                        self.assertLessEqual(abs(v), 3.0 + 1e-9)

    def test_breadth_ranges(self):
        out = self.R["out"]
        for f in ("out4_pct", "out13_pct", "ma10_pct", "ma26_pct", "new_high26_pct", "new_low26_pct"):
            for k in self.R["keys"]:
                for v in out[f][k]:
                    if v is not None:
                        self.assertTrue(0 <= v <= 100, f)

    def test_trading_lock_in_pipeline(self):
        out = self.R["out"]
        for k in self.R["keys"]:
            for t in range(len(self.R["weeks"])):
                ex, z = out["ex_log_13w"][k][t], out["z_trading"][k][t]
                if z is not None and ex is not None and ex <= 0:
                    self.assertLessEqual(z, 0.0)

    def test_stability_fields(self):
        out = self.R["out"]
        k = 0
        for key in self.R["keys"]:
            for t in range(len(self.R["weeks"])):
                lo, hi, md = out["model_pct_min"][key][t], out["model_pct_max"][key][t], out["model_pct_median"][key][t]
                if lo is not None:
                    k += 1
                    self.assertLessEqual(lo, md)
                    self.assertLessEqual(md, hi)
                    self.assertGreaterEqual(out["model_pct_iqr"][key][t], 0)
                    self.assertIn(out["reliability"][key][t], ("high", "medium", "low", "insufficient"))
        self.assertGreater(k, 50)
        self.assertEqual(len(self.R["variants"]), 11)

    def test_no_lookahead(self):
        """Sửa mọi dữ liệu từ tuần T+1 trở đi không được đổi kết quả tại các tuần <= T."""
        T = 95
        w2 = copy.deepcopy(self.weekly)
        rnd = random.Random(99)
        for st in w2["stocks"].values():
            for t in range(T + 1, len(st["adc"])):
                st["adc"][t] *= 1 + rnd.uniform(-0.3, 0.3)
                st["c"][t] = st["adc"][t]
                st["val"][t] *= rnd.uniform(0.1, 9)
                st["mcap"][t] *= rnd.uniform(0.2, 5)
        for t in range(T + 1, len(w2["benchmark"]["VNINDEX"]["c"])):
            w2["benchmark"]["VNINDEX"]["c"][t] *= rnd.uniform(0.7, 1.4)
        R2 = B.build(w2, self.ff, idx_of(w2, self.ff))
        o1, o2 = self.R["out"], R2["out"]
        bad = []
        for f in o1:
            for k in self.R["keys"]:
                a, b = o1[f][k][:T + 1], o2[f][k][:T + 1]
                if f in ("rotation_state", "state_confirmed", "reliability", "reliability_flags") or True:
                    if a != b:
                        # chấp nhận sai số số thực rất nhỏ
                        for x, y in zip(a, b):
                            if (x is None) != (y is None) or (isinstance(x, float) and abs(x - y) > 1e-9) \
                                    or (not isinstance(x, float) and x != y):
                                bad.append((f, k))
                                break
        self.assertEqual(bad, [])
        # pct_grid cũng không đổi
        for g in self.R["pct_grid"]:
            for k in self.R["keys"]:
                for x, y in zip(self.R["pct_grid"][g][k][:T + 1], R2["pct_grid"][g][k][:T + 1]):
                    self.assertTrue((x is None and y is None) or abs(x - y) < 1e-9, g)
        # và dữ liệu thật sự khác ở tương lai
        self.assertNotEqual(o1["pct_xs"][self.R["keys"][0]][T + 5:], o2["pct_xs"][self.R["keys"][0]][T + 5:])

    def test_missing_price_gives_null_not_zero(self):
        w2 = copy.deepcopy(self.weekly)
        for tk, st in w2["stocks"].items():
            if st["primary_sector"] == "s0":
                for t in range(60, 70):
                    st["adc"][t] = None
        R2 = B.build(w2, self.ff, idx_of(w2, self.ff))
        o = R2["out"]
        for t in range(61, 70):
            self.assertIsNone(o["pct_xs"]["s0"][t])         # hoặc không có mã -> không xếp hạng
            self.assertIsNone(o["composite_raw"]["s0"][t])
        self.assertTrue(all(x is None for x in o["ra_rs_4w"]["s0"][61:65]))
        for t in range(61, 70):
            for f in ("ra_rs_13w", "out4_pct", "ma10_pct"):
                self.assertNotEqual(o[f]["s0"][t], 0.0)

    def test_n_eligible_consistent_with_index_variants(self):
        o = self.R["out"]
        for k in self.R["keys"]:
            for t in range(len(self.R["weeks"])):
                if self.R["complete"][t] and o["eligible_n"][k][t] is not None:
                    self.assertEqual(o["n_eligible_check"][k][t], o["eligible_n"][k][t])

    def test_events_and_streaks(self):
        types = {e["type"] for e in self.R["events"]}
        self.assertTrue(types <= {"enter_top_quintile", "exit_top_quintile", "new_high26", "new_low26"})
        for k, s in self.R["streaks"].items():
            self.assertGreaterEqual(s["weeks_in_top_q"], 0)


# ---------------------------------------------------------------- file thật
REAL = os.path.join(ROOT, "data", "sector-intel", "strength.json")


@unittest.skipUnless(os.path.exists(REAL), "chưa build strength.json")
class TestRealFile(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = json.load(open(REAL, encoding="utf-8"))

    def test_shape(self):
        d = self.d
        self.assertEqual(d["schema"], "si-strength/1")
        n = len(d["weeks"])
        self.assertEqual(len(d["sectors"]), 28)
        for f in ("pct_xs", "composite_raw", "composite_smoothed", "ra_rs_13w", "out4_pct", "reliability",
                  "rotation_state", "contrib_rs", "model_pct_iqr"):
            self.assertEqual(set(d["series"][f]), {s["key"] for s in d["sectors"]}, f)
            for k, a in d["series"][f].items():
                self.assertEqual(len(a), n, (f, k))
        self.assertEqual(set(d["series"]["metric_pct"]), {"strength", "momentum", "breadth", "trading"})
        self.assertEqual(d["config"]["official_model_status"], "provisional")

    def test_last_incomplete_week_null_and_ranges(self):
        d = self.d
        if not d["week_complete"][-1]:
            for k, a in d["series"]["pct_xs"].items():
                self.assertIsNone(a[-1])
        for k, a in d["series"]["pct_xs"].items():
            for v in a:
                self.assertTrue(v is None or 0 <= v <= 100)

    def test_percentile_recomputed_last_week(self):
        d = self.d
        t = d["weeks"].index(d["last_complete_week"])
        vals = {k: d["series"]["composite_smoothed"][k][t] for k in d["series"]["pct_xs"]}
        ref = B.percentile(vals, 8)
        for k, v in ref.items():
            g = d["series"]["pct_xs"][k][t]
            self.assertTrue((v is None and g is None) or abs(v - g) < 0.006)

    def test_no_eligible_mismatch(self):
        self.assertEqual(self.d["data_quality"]["n_eligible_mismatch_vs_index_variants"], 0)

    def test_metric_pct_same_scale(self):
        for m, mat in self.d["series"]["metric_pct"].items():
            for k, a in mat.items():
                for v in a:
                    self.assertTrue(v is None or 0 <= v <= 100, m)


if __name__ == "__main__":
    unittest.main(verbosity=1)
