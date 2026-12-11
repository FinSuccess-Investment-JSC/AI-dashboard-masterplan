# -*- coding: utf-8 -*-
import copy
import json
import math
import os
import sys
import unittest

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import build_sector_index_variants as B  # noqa: E402

NW = 40


def mk_stock(sector, i, n=NW, mcap=1e12, val=1e10, start=0):
    adc = [None] * start + [10.0 * (1 + 0.01 * ((i % 3) - 1) + 0.003 * ((t * (i + 1)) % 5 - 2)) ** 1 * (1 + 0.002 * t)
                            for t in range(n - start)]
    # giá thay đổi mỗi tuần để không bị coi là stale
    adc = [None if a is None else a + 0.01 * ((t * 7 + i) % 11) for t, a in enumerate(adc)]
    f = lambda v: [None] * start + [v] * (n - start)
    return {"primary_sector": sector, "sectors": [sector], "adc": adc, "c": adc, "val": f(val), "days": f(5),
            "sessions_traded": f(5), "mcap": f(mcap)}


def mk_data(sizes=None, n=NW):
    sizes = sizes or {"a": [8e12, 4e12, 2e12, 1e12, 1e12, 5e11], "b": [1e12, 1e12], "c": [1e12]}
    weeks = [{"id": "W%02d" % t, "complete": True} for t in range(n)]
    weeks[-1]["complete"] = False
    stocks, ffr = {}, {}
    for k, caps in sizes.items():
        for i, m in enumerate(caps):
            tk = "%s%d" % (k.upper(), i)
            stocks[tk] = mk_stock(k, i, n, mcap=m)
            ffr[tk] = {"ratio": 0.5 if i % 2 else 0.8}
    vn = [1000 + 3 * t + (t % 4) for t in range(n)]
    return ({"weeks": weeks, "sectors": [{"key": k, "label": k, "route_key": k, "tickers": []} for k in sizes],
             "stocks": stocks, "benchmark": {"VNINDEX": {"c": vn}}}, {"tickers": ffr})


class CapTests(unittest.TestCase):
    def test_sum_and_cap(self):
        base = {"x": 70, "y": 20, "z": 5, "w": 3, "v": 2}
        for cap in (0.2, 0.25, 0.3, 0.5):
            w, inf, _ = B.cap_weights(base, cap)
            self.assertFalse(inf)
            self.assertAlmostEqual(sum(w.values()), 1.0, places=12)
            self.assertTrue(all(v <= cap + 1e-9 for v in w.values()))

    def test_iterative_redistribution(self):
        # sau khi chặn x, phần dư đẩy y lên vượt cap -> phải chặn tiếp
        base = {"x": 0.5, "y": 0.3, "z": 0.1, "w": 0.1}
        w, inf, _ = B.cap_weights(base, 0.3)
        self.assertAlmostEqual(w["x"], 0.3)
        self.assertAlmostEqual(w["y"], 0.3)
        self.assertAlmostEqual(w["z"], 0.2)
        self.assertAlmostEqual(w["w"], 0.2)

    def test_infeasible_uses_equal_weight(self):
        base = {"x": 0.6, "y": 0.3, "z": 0.1}
        w, inf, c = B.cap_weights(base, 0.25)
        self.assertTrue(inf)
        self.assertAlmostEqual(c, 1 / 3)
        for v in w.values():
            self.assertAlmostEqual(v, 1 / 3)

    def test_exact_boundary_equals_ew(self):
        w, inf, _ = B.cap_weights({"a": 5, "b": 1, "c": 1, "d": 1}, 0.25)
        self.assertFalse(inf)
        for v in w.values():
            self.assertAlmostEqual(v, 0.25)

    def test_single_stock(self):
        w, inf, _ = B.cap_weights({"a": 3}, 0.25)
        self.assertTrue(inf)
        self.assertAlmostEqual(w["a"], 1.0)


class ComputeTests(unittest.TestCase):
    def setUp(self):
        self.weekly, self.ff = mk_data()

    def run_c(self, weekly=None):
        return B.compute(weekly or self.weekly, self.ff, debug=True)

    def test_weights_sum_to_one_and_cap_respected(self):
        r = self.run_c()
        self.assertTrue(r["_weights"])
        for (k, t), sch in r["_weights"].items():
            for name, w in sch.items():
                self.assertAlmostEqual(sum(w.values()), 1.0, places=9, msg="%s %s %s" % (k, t, name))
            for c in (20, 25, 30):
                n = len(sch["ew"])
                eff = max(c / 100.0, 1.0 / n)
                self.assertTrue(all(v <= eff + 1e-9 for v in sch["cap%d" % c].values()), (k, t, c))
        # ngành a (6 mã) khả thi, ngành c (1 mã) và b (2 mã) không khả thi
        S = r["series"]
        self.assertEqual(S["cap25_infeasible"]["a"][20], 0)
        self.assertEqual(S["cap25_infeasible"]["b"][20], 1)
        self.assertEqual(S["cap25_infeasible"]["c"][20], 1)
        # không khả thi -> ret_cap == ret_ew
        self.assertAlmostEqual(S["ret_cap25"]["b"][20], S["ret_ew"]["b"][20], places=6)
        self.assertAlmostEqual(S["ret_cap25"]["c"][20], S["ret_ew"]["c"][20], places=6)

    def test_return_matches_manual(self):
        r = self.run_c()
        t = 20
        st = self.weekly["stocks"]
        rets = {tk: st[tk]["adc"][t] / st[tk]["adc"][t - 1] - 1 for tk in st if tk.startswith("A")}
        self.assertAlmostEqual(r["series"]["ret_ew"]["a"][t], sum(rets.values()) / 6, places=5)
        tot = sum(st[tk]["mcap"][t - 1] for tk in rets)
        mcw = sum(rets[tk] * st[tk]["mcap"][t - 1] / tot for tk in rets)
        self.assertAlmostEqual(r["series"]["ret_mcw"]["a"][t], mcw, places=5)

    def test_primary_stats(self):
        r = self.run_c()
        w = r["_weights"][("a", 20)]["cap25"]
        h = sum(v * v for v in w.values())
        S = r["series"]
        self.assertAlmostEqual(S["hhi"]["a"][20], h, places=5)
        self.assertAlmostEqual(S["effective_n"]["a"][20], 1 / h, places=3)
        self.assertAlmostEqual(S["top1_w"]["a"][20], max(w.values()), places=5)
        self.assertAlmostEqual(S["top3_w"]["a"][20], sum(sorted(w.values(), reverse=True)[:3]), places=5)

    def test_no_look_ahead_future_data(self):
        base = self.run_c()["series"]
        T = 25
        w2 = copy.deepcopy(self.weekly)
        for st in w2["stocks"].values():
            for f in ("adc", "c", "val", "days", "sessions_traded", "mcap"):
                for j in range(T + 1, NW):
                    if st[f][j] is not None:
                        st[f][j] = st[f][j] * 7.3 + 1
            st["val"][T + 1] = None
        w2["benchmark"]["VNINDEX"]["c"][T + 1] = 9999
        alt = self.run_c(w2)["series"]
        for f in base:
            for k in base[f]:
                self.assertEqual(base[f][k][:T + 1], alt[f][k][:T + 1], (f, k))

    def test_weights_use_previous_week_info(self):
        # đổi mcap/val/days tuần t (không đổi giá) không được đổi return tuần t
        t = 22
        base = self.run_c()["series"]
        w2 = copy.deepcopy(self.weekly)
        for st in w2["stocks"].values():
            st["mcap"][t] *= 5
            st["val"][t] = 1.0
            st["sessions_traded"][t] = 0
        alt = self.run_c(w2)["series"]
        for f in ("ret_ew", "ret_mcw", "ret_ff", "ret_cap25", "n_eligible", "effective_n", "top1_w"):
            for k in base[f]:
                self.assertEqual(base[f][k][t], alt[f][k][t], (f, k))

    def test_incomplete_week_is_null_and_nulls_stay_null(self):
        S = self.run_c()["series"]
        for f in S:
            for k in S[f]:
                self.assertIsNone(S[f][k][NW - 1], f)
                self.assertIsNone(S[f][k][0], f)
        # trước đủ 13 tuần lịch sử: không có chỉ số
        for k in S["ret_ew"]:
            self.assertTrue(all(v is None for v in S["ret_ew"][k][:B.CFG["liq_window"]]))
            self.assertTrue(all(v is None for v in S["ret_cap25"][k][:B.CFG["liq_window"]]))
            self.assertTrue(all(v == 0 or v is None for v in S["n_eligible"][k][:13]))

    def test_missing_price_excludes_stock_not_zero(self):
        t = 20
        w2 = copy.deepcopy(self.weekly)
        w2["stocks"]["A0"]["adc"][t] = None
        r = self.run_c(w2)
        self.assertEqual(r["series"]["n_eligible"]["a"][t], 5)
        self.assertNotIn("A0", r["_weights"][("a", t)]["ew"])
        # tuần kế (t+1) cũng thiếu giá t -> không có return (cần adc t và t-1)
        self.assertNotIn("A0", r["_weights"][("a", t + 1)]["ew"])
        # sector chỉ có 1 mã, mất giá -> null, không phải 0
        w3 = copy.deepcopy(self.weekly)
        w3["stocks"]["C0"]["adc"][t] = None
        r3 = self.run_c(w3)
        for f in ("ret_ew", "ret_mcw", "ret_ff", "ret_cap25", "effective_n"):
            self.assertIsNone(r3["series"][f]["c"][t], f)
        self.assertEqual(r3["series"]["n_eligible"]["c"][t], 0)

    def test_single_missing_mcap_week_is_carried_and_flagged(self):
        t = 20
        base = self.run_c()["series"]
        w2 = copy.deepcopy(self.weekly)
        for st in w2["stocks"].values():
            st["mcap"][t - 1] = None  # thiếu diện rộng như 2024-W13
        S = self.run_c(w2)["series"]
        for k in ("a", "b", "c"):
            self.assertEqual(S["ret_cap25"][k][t], base["ret_cap25"][k][t])
            self.assertEqual(S["mcap_carried_n"][k][t], S["n_eligible"][k][t])
            self.assertEqual(base["mcap_carried_n"][k][t], 0)
            self.assertEqual(S["mcap_carried_n"][k][t + 1], 0)
        # không look-ahead: thay mcap tuần t (tương lai so với trọng số) không đổi kết quả
        w3 = copy.deepcopy(w2)
        for st in w3["stocks"].values():
            st["mcap"][t] *= 9
        S3 = self.run_c(w3)["series"]
        self.assertEqual(S3["ret_cap25"]["a"][t], S["ret_cap25"]["a"][t])

    def test_missing_mcap_gives_null_cw_but_keeps_ew(self):
        t = 20
        w2 = copy.deepcopy(self.weekly)
        for j in range(1, B.CFG["mcap_carry_weeks"] + 1):
            w2["stocks"]["C0"]["mcap"][t - j] = None
        S = self.run_c(w2)["series"]
        self.assertIsNotNone(S["ret_ew"]["c"][t])
        for f in ("ret_mcw", "ret_ff", "ret_cap25", "effective_n", "mcap_coverage"):
            self.assertIsNone(S[f]["c"][t], f)

    def test_liquidity_filters(self):
        t = 25
        W = B.CFG["liq_window"]
        # 1) ADTV thấp
        w = copy.deepcopy(self.weekly)
        w["stocks"]["A1"]["val"] = [1e7 * 5] * NW  # ADTV 1e7 < 2e8
        S = self.run_c(w)["series"]
        self.assertEqual(S["n_eligible"]["a"][t], 5)
        self.assertEqual(S["n_members_priced"]["a"][t], 6)
        # biến thể ngưỡng 0.1 tỷ = 1e8 vẫn loại; stock có ADTV 1.5e8 chỉ vào ở ngưỡng 0.1
        w["stocks"]["A2"]["val"] = [1.5e8 * 5] * NW
        S = self.run_c(w)["series"]
        self.assertEqual(S["n_eligible_thr_0p1"]["a"][t], 5)
        self.assertEqual(S["n_eligible_thr_0p2"]["a"][t], 4)
        # 2) tỷ lệ phiên giao dịch
        w = copy.deepcopy(self.weekly)
        w["stocks"]["A3"]["sessions_traded"] = [3] * NW  # 0.6 < 0.8
        self.assertEqual(self.run_c(w)["series"]["n_eligible"]["a"][t], 5)
        w["stocks"]["A3"]["sessions_traded"] = [4] * NW  # đúng 0.8
        self.assertEqual(self.run_c(w)["series"]["n_eligible"]["a"][t], 6)
        # 3) giá không đổi > 50% tuần
        w = copy.deepcopy(self.weekly)
        w["stocks"]["A4"]["adc"] = [10.0] * NW
        w["stocks"]["A4"]["c"] = [10.0] * NW
        self.assertEqual(self.run_c(w)["series"]["n_eligible"]["a"][t], 5)
        # 4) lịch sử < 13 tuần: niêm yết muộn
        w = copy.deepcopy(self.weekly)
        w["stocks"]["A5"] = mk_stock("a", 5, NW, start=15)
        S = self.run_c(w)["series"]
        self.assertEqual(S["n_eligible"]["a"][15], 5)      # mới có giá, chưa đủ lịch sử
        self.assertEqual(S["n_eligible"]["a"][27], 5)      # 12 tuần giá <= t-1
        self.assertEqual(S["n_eligible"]["a"][29], 6)      # đủ 13 tuần (15..27) + giá thay đổi
        self.assertEqual(S["n_members_priced"]["a"][16], 6)

    def test_universe_benchmark(self):
        r = self.run_c()
        t = 20
        st = self.weekly["stocks"]
        rets = [st[tk]["adc"][t] / st[tk]["adc"][t - 1] - 1 for tk in st]
        self.assertAlmostEqual(r["benchmark"]["ew_universe_ret"][t], sum(rets) / len(rets), places=5)
        self.assertEqual(r["benchmark"]["universe_n_eligible"][t], len(rets))
        vn = self.weekly["benchmark"]["VNINDEX"]["c"]
        self.assertAlmostEqual(r["benchmark"]["vnindex_ret"][t], vn[t] / vn[t - 1] - 1, places=5)

    def test_coverage_in_range(self):
        S = self.run_c()["series"]
        for f in ("mcap_coverage", "value_coverage"):
            for k in S[f]:
                for v in S[f][k]:
                    self.assertTrue(v is None or 0 <= v <= 1.0000001)
        self.assertAlmostEqual(S["mcap_coverage"]["a"][20], 1.0)


class RealDataTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        p = os.path.join(ROOT, "data", "sector-intel", "index-variants.json")
        if not os.path.exists(p):
            raise unittest.SkipTest("chưa build index-variants.json")
        with open(p, encoding="utf-8") as fh:
            cls.d = json.load(fh)

    def test_shapes(self):
        d = self.d
        NWk = len(d["weeks"])
        self.assertEqual(NWk, 463)
        for f, m in d["series"].items():
            self.assertEqual(len(m), len(d["sectors"]), f)
            for k, arr in m.items():
                self.assertEqual(len(arr), NWk, (f, k))
        self.assertIn("comparison", d)
        self.assertEqual(d["config"]["flags"]["ff_weights"], "not_point_in_time")

    def test_invariants(self):
        S = self.d["series"]
        for k in S["ret_ew"]:
            for t in range(len(self.d["weeks"])):
                if not self.d["week_complete"][t]:
                    self.assertIsNone(S["ret_ew"][k][t])
                n = S["n_eligible"][k][t]
                if S["ret_ew"][k][t] is not None:
                    self.assertGreater(n, 0)
                    self.assertGreater(S["effective_n"][k][t] or 1, 0.99)
                    self.assertLessEqual(S["effective_n"][k][t] or 1, n + 1e-6)
                for c in (20, 25, 30):
                    if S["cap%d_infeasible" % c][k][t] == 0 and S["ret_cap%d" % c][k][t] is not None:
                        self.assertIsNotNone(S["ret_ff"][k][t])
                if S["top1_w"][k][t] is not None:
                    if S["cap25_infeasible"][k][t] == 0:
                        self.assertLessEqual(S["top1_w"][k][t], 0.25 + 1e-5)
                    else:  # không khả thi -> EW trên các mã có mcap & ffp
                        self.assertAlmostEqual(S["top1_w"][k][t], 1.0 / S["effective_n"][k][t], places=3)
                    self.assertGreaterEqual(S["top3_w"][k][t], S["top1_w"][k][t] - 1e-9)
                # nới ngưỡng ADTV chỉ thêm mã
                self.assertLessEqual(S["n_eligible_thr_1"][k][t] or 0, S["n_eligible_thr_0p5"][k][t] or 0)
                self.assertLessEqual(S["n_eligible_thr_0p5"][k][t] or 0, S["n_eligible_thr_0p2"][k][t] or 0)
                self.assertLessEqual(S["n_eligible_thr_0p2"][k][t] or 0, S["n_eligible_thr_0p1"][k][t] or 0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
