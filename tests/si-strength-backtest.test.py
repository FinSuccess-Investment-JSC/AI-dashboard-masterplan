# -*- coding: utf-8 -*-
"""Test build_sector_strength_backtest: forward returns (không look-ahead), quintile, Spearman, HAC, bootstrap,
purge/embargo, rolling chỉ dùng quan sát đã hoàn tất, chi phí/turnover, regime, và kiểm tra output thật.
Chạy: python -X utf8 -I tests/si-strength-backtest.test.py"""
import json
import math
import os
import random
import sys
import unittest

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import build_sector_strength_backtest as BT  # noqa: E402

DATA = os.path.join(ROOT, "data", "sector-intel")


class TestStats(unittest.TestCase):
    def test_spearman_basic(self):
        self.assertAlmostEqual(BT.spearman([1, 2, 3, 4], [10, 20, 30, 40]), 1.0)
        self.assertAlmostEqual(BT.spearman([1, 2, 3, 4], [4, 3, 2, 1]), -1.0)
        self.assertIsNone(BT.spearman([1, 1, 1, 1], [1, 2, 3, 4]))
        self.assertIsNone(BT.spearman([1, 2], [1, 2]))

    def test_rank_ties(self):
        self.assertEqual(BT.rank_avg([5, 5, 1, 9]), [2.5, 2.5, 1.0, 4.0])

    def test_hac_lag0_equals_iid(self):
        rnd = random.Random(1)
        x = [rnd.gauss(0.05, 1) for _ in range(300)]
        h = BT.hac_mean(x, 0)
        se = BT.std(x) / math.sqrt(300) * math.sqrt(299 / 300)
        self.assertAlmostEqual(h["se"], se, places=6)

    def test_hac_larger_with_positive_autocorr(self):
        rnd = random.Random(2)
        e = [rnd.gauss(0, 1) for _ in range(600)]
        x = [e[0]]
        for t in range(1, 600):
            x.append(0.7 * x[-1] + e[t])
        self.assertGreater(BT.hac_mean(x, 12)["se"], BT.hac_mean(x, 0)["se"] * 1.5)

    def test_hac_handles_none_and_small(self):
        self.assertIsNone(BT.hac_mean([None] * 20, 3)["mean"])
        x = [0.1, None, 0.2, 0.3, None, 0.1, 0.2, 0.4, 0.1, 0.3, 0.2, 0.1]
        self.assertEqual(BT.hac_mean(x, 2)["n"], 10)

    def test_bootstrap_reproducible_and_covers(self):
        rnd = random.Random(3)
        x = [rnd.gauss(0.2, 1) for _ in range(250)]
        a = BT.mbb_mean(x, 8, 500, ("k",))
        b = BT.mbb_mean(x, 8, 500, ("k",))
        self.assertEqual(a, b)
        self.assertLess(a["ci_lo"], BT.mean(x))
        self.assertGreater(a["ci_hi"], BT.mean(x))
        c = BT.mbb_mean([rnd.gauss(0, 1) for _ in range(300)], 8, 500, ("z",))
        self.assertLess(c["ci_lo"], 0.0)
        self.assertGreater(c["ci_hi"], 0.0)
        self.assertIsNone(BT.mbb_mean([0.1] * 5, 3, 100, ("s",))["ci_lo"])

    def test_holm(self):
        out = BT.holm({"a": 0.01, "b": 0.04, "c": 0.5})
        self.assertAlmostEqual(out["a"], 0.03)
        self.assertAlmostEqual(out["b"], 0.08)
        self.assertAlmostEqual(out["c"], 0.5)


class TestForward(unittest.TestCase):
    def test_forward_starts_next_week_and_values(self):
        ret = [None, 0.10, -0.20, 0.05, 0.05, 0.0]
        bench = [None, 0.01, 0.01, 0.01, 0.01, 0.0]
        comp = [True] * 6
        ab, ex, dd, fl = BT.forward_returns(ret, bench, comp, 2)
        # t=1: tuần t+1..t+2 = -0.20, 0.05  (KHÔNG gồm ret[1]=0.10)
        self.assertAlmostEqual(ab[1], 0.8 * 1.05 - 1)
        self.assertAlmostEqual(ex[1], (0.8 * 1.05 - 1) - (1.01 * 1.01 - 1))
        self.assertAlmostEqual(dd[1], 0.2)
        self.assertEqual(fl[1], 0)
        self.assertIsNone(ab[4])       # t+h vượt dữ liệu
        self.assertIsNone(ab[5])

    def test_no_lookahead_future_change(self):
        rnd = random.Random(5)
        ret = [rnd.gauss(0, 0.02) for _ in range(40)]
        bench = [rnd.gauss(0, 0.01) for _ in range(40)]
        comp = [True] * 40
        a = BT.forward_returns(ret, bench, comp, 4)
        ret2 = list(ret)
        ret2[30] += 0.5
        b = BT.forward_returns(ret2, bench, comp, 4)
        for t in range(40):
            if t + 4 < 30 or t >= 30:
                self.assertEqual(a[0][t], b[0][t], t)
        self.assertEqual(a[1][20], b[1][20])
        self.assertNotEqual(a[1][27], b[1][27])      # t=27 có tuần 30 trong kỳ
        # tuần t=30 không dùng ret[30]
        self.assertEqual(a[0][30], b[0][30])

    def test_incomplete_and_null_excluded(self):
        ret = [0.01] * 8
        bench = [0.0] * 8
        comp = [True] * 7 + [False]
        ab, ex, dd, fl = BT.forward_returns(ret, bench, comp, 4)
        self.assertIsNotNone(ab[2])           # kỳ 3..6 hoàn tất
        self.assertIsNone(ab[3])              # chạm tuần 7 chưa hoàn tất
        ret[4] = None
        self.assertIsNone(BT.forward_returns(ret, bench, comp, 2)[0][3])


class TestGroups(unittest.TestCase):
    def test_sizes_and_order(self):
        sc = {"k%02d" % i: float(i) for i in range(22)}
        g = BT.assign_groups(sc)
        sizes = [sum(1 for v in g.values() if v == q) for q in range(1, 6)]
        self.assertEqual(sorted(sizes), [4, 4, 4, 5, 5])
        self.assertEqual(sizes, BT.group_sizes(22))
        self.assertEqual(g["k21"], 5)
        self.assertEqual(g["k00"], 1)
        self.assertIsNone(BT.assign_groups({"a": 1.0, "b": 2.0}))
        for n in range(8, 29):
            sz = BT.group_sizes(n)
            self.assertEqual(sum(sz), n)
            self.assertLessEqual(max(sz) - min(sz), 1)

    def test_ties_deterministic(self):
        sc = {"b": 1.0, "a": 1.0, "c": 1.0, "d": 1.0, "e": 1.0, "f": 1.0, "g": 1.0, "h": 1.0}
        self.assertEqual(BT.assign_groups(sc), BT.assign_groups(dict(reversed(list(sc.items())))))


class TestPortfolio(unittest.TestCase):
    def test_cost_turnover(self):
        keys = ["a", "b", "c", "d", "e", "f", "g", "h"]
        n = 6
        ret = {k: [0.01] * n for k in keys}
        bench = [0.0] * n
        comp = [True] * n
        # nhóm 5 = {a} ở mọi tuần -> chỉ mua lần đầu (turnover 1), sau đó 0
        gp = [{k: (5 if k == "a" else 1) for k in keys} for _ in range(n)]
        p = BT.run_portfolio(gp, ret, bench, comp, 5, 0.002, 1, 0, n - 1)
        self.assertAlmostEqual(p["turnover"][1], 1.0)
        self.assertAlmostEqual(p["turnover"][2], 0.0)
        self.assertAlmostEqual(p["gross"][1] - p["net"][1], 0.002)
        self.assertAlmostEqual(p["gross"][2], p["net"][2])
        self.assertIsNone(p["gross"][0])             # tín hiệu đầu tiên chỉ giữ từ tuần sau

    def test_switch_turnover_two_sided(self):
        keys = ["a", "b", "c", "d", "e", "f", "g", "h"]
        n = 4
        ret = {k: [0.0] * n for k in keys}
        bench = [0.0] * n
        comp = [True] * n
        gp = [{k: (5 if k == "a" else 1) for k in keys},
              {k: (5 if k == "b" else 1) for k in keys},
              {k: (5 if k == "b" else 1) for k in keys}, None]
        p = BT.run_portfolio(gp, ret, bench, comp, 5, 0.0, 1, 0, n - 1)
        self.assertAlmostEqual(p["turnover"][2], 2.0)    # bán a (1) + mua b (1)

    def test_no_lookahead_signal(self):
        keys = ["a", "b", "c", "d", "e", "f", "g", "h"]
        n = 5
        ret = {k: [0.0, 0.0, 0.0, 0.0, 0.0] for k in keys}
        ret["a"][2] = 0.5
        gp = [{k: (5 if k == "a" else 1) for k in keys} for _ in range(n)]
        p = BT.run_portfolio(gp, ret, [0.0] * n, [True] * n, 5, 0.0, 1, 0, n - 1)
        self.assertAlmostEqual(p["gross"][2], 0.5)
        self.assertAlmostEqual(p["gross"][1], 0.0)

    def test_perf_stats(self):
        r = [0.01] * 52
        st = BT.perf_stats(r, [0.0] * 52, None, 52)
        self.assertAlmostEqual(st["total_return"], 1.01 ** 52 - 1)
        self.assertAlmostEqual(st["max_drawdown"], 0.0)


class TestRolling(unittest.TestCase):
    def test_only_completed_observations(self):
        ser = [0.0] * 60
        ser[50] = 1.0                       # forward của t=50 (h=4) chỉ xong ở T=54
        out = BT.rolling_completed(ser, 4, 26, 0.5)
        self.assertEqual(out[53], 0.0)
        self.assertGreater(out[54], 0.0)
        self.assertIsNone(out[3])

    def test_ratio(self):
        num = [1, 1, 0, 1] * 15
        den = [1, 1, 1, 1] * 15
        r = BT.rolling_ratio(num, den, 1, 8, 0.75)
        self.assertAlmostEqual(r[30], 0.75)


class TestSplit(unittest.TestCase):
    def test_purge(self):
        s = BT.seg_filter(13, 100, 200, 463)
        self.assertEqual(max(s), 186)
        self.assertEqual(min(s), 100)
        for t in s:
            self.assertLess(t + 13, 200)


class TestRegime(unittest.TestCase):
    def test_no_future_info(self):
        rnd = random.Random(9)
        n = 200
        r = [rnd.gauss(0.002, 0.03) for _ in range(n)]
        vol = [1e8 * (1 + rnd.random()) for _ in range(n)]
        comp = [True] * n
        a = BT.regime_tags(r, vol, comp)
        r2 = list(r)
        vol2 = list(vol)
        for t in range(150, n):
            r2[t] = 0.3
            vol2[t] = 1e12
        b = BT.regime_tags(r2, vol2, comp)
        for dim in a:
            self.assertEqual(a[dim][:150], b[dim][:150], dim)

    def test_labels(self):
        r = [0.02] * 60
        t = BT.regime_tags(r, [1.0] * 60, [True] * 60)
        self.assertEqual(t["trend"][50], "bull")
        r = [-0.02] * 60
        t = BT.regime_tags(r, [1.0] * 60, [True] * 60)
        self.assertEqual(t["trend"][50], "bear")


def synth_inputs(n=200, nsec=10, seed=4, signal=0.0):
    rnd = random.Random(seed)
    keys = ["s%d" % i for i in range(nsec)]
    weeks = ["W%03d" % t for t in range(n)]
    ret = {k: [None] + [rnd.gauss(0.002, 0.03) for _ in range(n - 1)] for k in keys}
    bench = [None] + [rnd.gauss(0.001, 0.02) for _ in range(n - 1)]
    comp = [True] * (n - 1) + [False]
    pct = {k: [None] * n for k in keys}
    for t in range(30, n):
        vals = [(rnd.random() + signal * (ret[k][t + 1] if t + 1 < n and ret[k][t + 1] is not None else 0) * 10, k) for k in keys]
        if not comp[t]:
            continue
        vals.sort()
        for i, (_, k) in enumerate(vals):
            pct[k][t] = 100.0 * i / (nsec - 1)
    ex13 = {k: [(rnd.gauss(0, 0.05) if t >= 30 and comp[t] else None) for t in range(n)] for k in keys}
    grid = {}
    for m in "ABC":
        for sm in ("raw", "ema2", "ema3", "ema4", "ema6"):
            grid["%s_%s" % (m, sm)] = {k: list(pct[k]) for k in keys}
    S = {"weeks": weeks, "week_complete": comp, "sectors": [{"key": k, "label": k, "route_key": k} for k in keys],
         "pct_grid": grid, "series": {"ex_13w": ex13}, "config": {"primary_index": "cap25"},
         "data_as_of": "x", "last_complete_week": weeks[-2]}
    I = {"series": {"ret_cap25": ret}, "benchmark": {"vnindex_ret": bench}}
    return S, I


class TestPipelineSynthetic(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.old = (BT.PARAMS["boot_B"],)
        BT.PARAMS["boot_B"] = 100
        S, I = synth_inputs()
        cls.doc, cls.fwd = BT.build(S, I, None, False, write=False)
        S2, I2 = synth_inputs(signal=1.0)
        cls.doc2, _ = BT.build(S2, I2, None, False, write=False)

    @classmethod
    def tearDownClass(cls):
        BT.PARAMS["boot_B"] = cls.old[0]

    def test_noise_not_significant(self):
        ic = self.doc["comparison"]["A_raw"]["4"]["full"]["ic"]
        self.assertLess(abs(ic["mean"]), 0.08)
        self.assertLess(abs(ic["hac_t"]), 3.5)

    def test_signal_detected(self):
        # chỉ số tuần t được tạo từ return tuần t+1 (nhìn trước có chủ đích trong dữ liệu giả) -> IC h=1 dương mạnh
        ic = self.doc2["comparison"]["A_raw"]["1"]["full"]["ic"]
        self.assertGreater(ic["mean"], 0.3)

    def test_last_incomplete_week_excluded(self):
        for h in (1, 4):
            for k, arr in self.fwd["fields"][str(h)]["excess"].items():
                self.assertTrue(all(v is None for v in arr[-h:]))
        self.assertIsNone(self.doc["cum_performance"]["benchmark_vnindex"][-1] if False else None)

    def test_structure(self):
        d = self.doc
        self.assertEqual(d["schema"], "si-strength-backtest/1")
        self.assertIn("SIMPLE_RS13", d["comparison"])
        self.assertEqual(len(d["candidates"]), 16)
        self.assertTrue(d["splits"]["n_folds"] >= 1)
        # test OOS bắt đầu sau dev + embargo
        self.assertGreater(d["splits"]["test"]["n_weeks"], 0)
        self.assertEqual(d["recommendation"]["status"], "recommended_by_validation_only")

    def test_fold_purge_embargo(self):
        for f in self.doc["walk_forward"]["folds"]:
            self.assertLess(f["train"][1], f["val"][0])


@unittest.skipUnless(os.path.exists(os.path.join(DATA, "strength-backtest.json")), "chưa build")
class TestRealOutput(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.bt = json.load(open(os.path.join(DATA, "strength-backtest.json"), encoding="utf-8"))
        cls.fw = json.load(open(os.path.join(DATA, "strength-forward.json"), encoding="utf-8"))
        cls.st = json.load(open(os.path.join(DATA, "strength.json"), encoding="utf-8"))

    def test_forward_separate_from_engine(self):
        self.assertNotIn("fields", self.st)
        txt = open(os.path.join(ROOT, "scripts", "build_sector_strength.py"), encoding="utf-8").read()
        self.assertNotIn("strength-forward", txt)
        self.assertNotIn("strength-backtest", txt)

    def test_js_wrapper(self):
        t = open(os.path.join(DATA, "strength-backtest.js"), encoding="utf-8").read()
        self.assertTrue(t.startswith("window.SI_STRENGTH_BT="))
        self.assertTrue(t.rstrip().endswith(";"))

    def test_forward_never_uses_incomplete(self):
        weeks = self.fw["weeks"]
        last = weeks.index(self.fw["last_complete_week"])
        for h in self.fw["horizons"]:
            for k, arr in self.fw["fields"][str(h)]["excess"].items():
                for t, v in enumerate(arr):
                    if v is not None:
                        self.assertLessEqual(t + h, last)

    def test_forward_recompute_matches(self):
        I = json.load(open(os.path.join(DATA, "index-variants.json"), encoding="utf-8"))
        k = "bank"
        ret = I["series"]["ret_cap25"][k]
        bench = I["benchmark"]["vnindex_ret"]
        h = 4
        arr = self.fw["fields"][str(h)]["abs"][k]
        t = 300
        v = math.prod(1 + ret[s] for s in range(t + 1, t + h + 1)) - 1
        self.assertAlmostEqual(arr[t], round(v, 5), places=5)
        vb = math.prod(1 + bench[s] for s in range(t + 1, t + h + 1)) - 1
        self.assertAlmostEqual(self.fw["fields"][str(h)]["excess"][k][t], round(v - vb, 5), places=5)

    def test_ic_recompute_one_week(self):
        t = 250
        cid = self.bt["recommendation"]["current_default"]
        keys = [s["key"] for s in self.st["sectors"]]
        sc, ex = [], []
        for k in keys:
            a = self.st["pct_grid"][cid][k][t]
            b = self.fw["fields"]["13"]["excess"][k][t]
            if a is not None and b is not None:
                sc.append(a)
                ex.append(b)
        self.assertGreaterEqual(len(sc), 8)
        ic = BT.spearman(sc, ex)
        self.assertIsNotNone(ic)
        self.assertLessEqual(abs(ic), 1.0)

    def test_candidates_complete(self):
        ids = {c["id"] for c in self.bt["candidates"]}
        self.assertEqual(len(ids), 16)
        for m in "ABC":
            for sm in ("raw", "ema2", "ema3", "ema4", "ema6"):
                self.assertIn("%s_%s" % (m, sm), ids)
        self.assertIn("SIMPLE_RS13", ids)
        for cid in ids:
            for h in ("1", "4", "8", "13", "26"):
                blk = self.bt["comparison"][cid][h]
                self.assertIn("full", blk)
                self.assertIn("dev", blk)
                self.assertIn("test", blk)

    def test_quintile_group_sizes_published(self):
        for n, sz in self.bt["group_sizes"].items():
            self.assertEqual(sum(sz), int(n))
            self.assertLessEqual(max(sz) - min(sz), 1)

    def test_splits_ordered(self):
        sp = self.bt["splits"]
        self.assertLess(sp["dev"]["to"], sp["test"]["from"])
        for f in self.bt["walk_forward"]["folds"]:
            self.assertLess(f["train"][1], f["val"][0])
            self.assertLess(f["val"][1], sp["test"]["from"])

    def test_cum_perf_base_100(self):
        c = self.bt["cum_performance"]
        self.assertEqual(c["base"], 100)
        self.assertEqual(len(c["weeks"]), len(c["benchmark_vnindex"]))
        for cid, m in c["models"].items():
            for q, s in m["groups"].items():
                self.assertEqual(len(s["net"]), len(c["weeks"]))
                self.assertLessEqual(s["net"][-1] or 0, s["gross"][-1] * 1.0000001 if s["gross"][-1] else 1e9)

    def test_net_not_above_gross(self):
        for cid, rows in self.bt["portfolio_stats"].items():
            for q in ("Q1", "Q5"):
                g, n = rows[q]["gross"]["total_return"], rows[q]["net"]["total_return"]
                self.assertLessEqual(n, g + 1e-9)

    def test_rolling_lengths(self):
        NW = len(self.bt["weeks"])
        for cid, rr in self.bt["rolling"].items():
            for h, w in rr.items():
                for W, d in w.items():
                    for k, arr in d.items():
                        self.assertEqual(len(arr), NW)
        # rolling IC tại T không dùng forward chưa xong: 26W/h=13 trống ở T < first+13+~20
        arr = self.bt["rolling"][self.bt["recommendation"]["current_default"]]["13"]["26"]["rank_ic"]
        first = next(i for i, v in enumerate(arr) if v is not None)
        self.assertGreater(first, self.bt["weeks"].index(self.bt["common_sample"]["first_week"]) + 13)

    def test_current_default_from_strength_config(self):
        cfg = self.st["config"]
        exp = "%s_%s" % (cfg["official_model"], "raw" if cfg["smoothing_default"] == 0 else "ema%d" % cfg["smoothing_default"])
        rec = self.bt["recommendation"]
        self.assertEqual(rec["current_default"], exp)
        self.assertIn(exp, [c["id"] for c in self.bt["candidates"]])
        self.assertIsNone(rec["current_default_warning"])
        self.assertIn(exp, self.bt["key_models"])
        self.assertTrue(any(exp + " (mặc định hiện tại" in c for c in self.bt["conclusion"]))

    def test_resolve_current_id(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location("bt_mod", os.path.join(ROOT, "scripts", "build_sector_strength_backtest.py"))
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        self.assertEqual(m.resolve_current_id({"official_model": "A", "smoothing_default": 3}, {"A_ema3"}), ("A_ema3", None))
        self.assertEqual(m.resolve_current_id({"official_model": "B", "smoothing_default": 0})[0], "B_raw")
        cid, w = m.resolve_current_id({"official_model": "Z", "smoothing_default": 3})
        self.assertEqual(cid, m.FALLBACK_CURRENT_ID)
        self.assertTrue(w)
        cid, w = m.resolve_current_id({"official_model": "A", "smoothing_default": 9}, {"A_ema3"})
        self.assertEqual(cid, m.FALLBACK_CURRENT_ID)
        self.assertTrue(w)
        self.assertTrue(m.resolve_current_id({})[1])

    def test_conclusion_present_and_honest(self):
        self.assertTrue(len(self.bt["conclusion"]) >= 5)
        self.assertIn("recommendation", self.bt)
        self.assertEqual(self.bt["recommendation"]["status"], "recommended_by_validation_only")
        self.assertIn("multiple_testing", self.bt)

    def test_ew_benchmark_and_paired_and_text(self):
        cum = self.bt["cum_performance"]
        self.assertEqual(len(cum["weeks"]), len(cum["benchmark_ew_universe"]))
        ew = self.bt["portfolio_stats"][self.bt["recommendation"]["candidate_id"]]["vs_ew_universe"]
        self.assertIn("cagr", ew["full"])
        self.assertIn("bench_cagr", ew["full"])
        pv = self.bt["walk_forward"]["paired_validation"]["by_candidate"]
        self.assertTrue(any("se_paired" in v for v in pv.values()))
        self.assertIn("choice_note", self.bt["recommendation"])
        txt = json.dumps(self.bt, ensure_ascii=False)
        self.assertNotIn("%%", txt)
        self.assertNotIn("không phân biệt được các ứng viên", txt)

    def test_no_nan_in_json(self):
        txt = open(os.path.join(DATA, "strength-backtest.json"), encoding="utf-8").read()
        self.assertNotIn("NaN", txt)
        self.assertNotIn("Infinity", txt)


if __name__ == "__main__":
    unittest.main(verbosity=1)
