"""Unit test engine Sector Intelligence. Fixture tong hop CHI dung trong test nay.
Chay: python tests/sector-intel.test.py
"""
import copy
import importlib.util
import math
import random
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("bsi", ROOT / "scripts" / "build_sector_intel.py")
bsi = importlib.util.module_from_spec(spec)
sys.modules["bsi"] = bsi
spec.loader.exec_module(bsi)


def make_fixture(W=170, nsec=10, nst=6, seed=3, mcap=False, incomplete_last=True):
    rng = random.Random(seed)
    weeks = [{"id": f"w{i:03d}", "start": f"2020-01-{1 + i % 28:02d}", "end": f"{2020 + i // 52}-{1 + (i % 52) // 5:02d}-{1 + i % 27:02d}",
              "last_trading_date": None, "trading_days": 5, "complete": True} for i in range(W)]
    if incomplete_last:
        weeks[-1]["complete"] = False
        weeks[-1]["trading_days"] = 2
    bench = [1000.0]
    for _ in range(W - 1):
        bench.append(bench[-1] * (1 + rng.gauss(0.002, 0.02)))
    sectors, stocks = [], {}
    for s in range(nsec):
        key = f"s{s}"
        tick = []
        drift = (s - nsec / 2) * 0.0008
        for j in range(nst):
            tk = f"S{s}T{j}"
            tick.append(tk)
            p = 20.0
            adc, val, mc = [], [], []
            for t in range(W):
                p *= 1 + rng.gauss(drift + 0.001, 0.03)
                adc.append(p)
                val.append(rng.uniform(5, 8) * 1e9 * 5 * (1 + 0.1 * s))
                mc.append(p * 1e8)
            stocks[tk] = {"primary_sector": key, "sectors": [key], "adc": adc, "c": adc, "val": val, "ptval": [0.0] * W,
                          "days": [5] * W, "sessions_traded": [5] * W, "pe": [10 + rng.random() * 5] * W,
                          "pb": [1 + rng.random()] * W, "mcap": mc if mcap else [None] * W,
                          "fnet": [rng.gauss(0, 1e8) for _ in range(W)]}
        sectors.append({"key": key, "label": f"Nganh {s}", "route_key": key, "tickers": tick})
    # ma thu hai thuoc 2 nganh (khong double count GTGD)
    stocks["S0T0"]["sectors"] = ["s0", "s1"]
    sectors[1]["tickers"].append("S0T0")
    return {"schema": 1, "generated": "x", "weeks": weeks, "sectors": sectors, "stocks": stocks,
            "benchmark": {"VNINDEX": {"c": bench, "val": [None] * W}}}


class TestMath(unittest.TestCase):
    def test_pct_cs_ties_and_none(self):
        r = bsi.pct_cs({"a": 1, "b": 2, "c": 2, "d": None, "e": 5})
        self.assertIsNone(r["d"])
        self.assertEqual(r["a"], 0.0)
        self.assertEqual(r["e"], 100.0)
        self.assertEqual(r["b"], r["c"])  # dong hang nhat quan
        self.assertAlmostEqual(r["b"], 50.0)  # hang TB 2.5 -> (2.5-1)/3*100

    def test_pct_single(self):
        self.assertEqual(bsi.pct_cs({"a": 3})["a"], 50.0)

    def test_rank_desc(self):
        r = bsi.rank_desc({"a": 3, "b": 3, "c": 1, "d": None})
        self.assertEqual((r["a"], r["b"], r["c"], r["d"]), (1, 1, 3, None))

    def test_spearman_pearson(self):
        self.assertAlmostEqual(bsi.spearman([1, 2, 3, 4, 5], [2, 4, 6, 8, 100]), 1.0)
        self.assertIsNone(bsi.spearman([1, 2], [1, 2]))

    def test_hac_and_bootstrap(self):
        rng = random.Random(1)
        x = [rng.gauss(0.5, 1) for _ in range(200)]
        self.assertGreater(bsi.hac_t(x, 4), 3)
        lo, hi = bsi.block_bootstrap_ci(x, 4, 200, 7)
        self.assertLess(lo, 0.5)
        self.assertGreater(hi, 0.5)
        self.assertIsNone(bsi.hac_t([1, 2], 2))


class TestEngine(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.wk = make_fixture()
        cls.eng = bsi.Engine(cls.wk)
        cls.out = cls.eng.run()
        cls.S = cls.out["series"]

    def test_relative_return_formula(self):
        e = self.eng
        k = "s3"
        t = 60
        exp = (e.idx[k][t] / e.idx[k][t - 13]) / (e.bench[t] / e.bench[t - 13]) - 1
        self.assertAlmostEqual(e.rel(e.idx[k], e.bench, t, 13, e.seg[k]), exp)
        self.assertAlmostEqual(self.S["rs_ret"]["13"][k][t], round(exp, 4), places=4)

    def test_rs_ret_null_across_gap_and_no_fake_restart(self):
        wk = make_fixture(W=130, nsec=6, incomplete_last=False)
        # lam ma thanh khoan thap trong 8 tuan => index ngang null (<3 ma dat dieu kien)
        for st in wk["stocks"].values():
            if st["primary_sector"] == "s2":
                for t in range(60, 68):
                    st["val"][t] = 1.0
                    st["adc"][t] = None
        e = bsi.Engine(wk)
        out = e.run()
        k = "s2"
        gap = [t for t in range(e.Lc + 1) if e.ew_ret[k][t] is None and t > 40]
        self.assertTrue(gap)
        for kk in ("1", "4", "13", "26", "52"):
            a = out["series"]["rs_ret"][kk][k]
            n = int(kk)
            for t in range(e.Lc + 1):
                if a[t] is not None:
                    self.assertTrue(all(e.ew_ret[k][j] is not None for j in range(t - n + 1, t + 1)), (kk, t))
        seg = out["series"]["index_seg"][k]
        # moi doan bat dau dung 100, khong co diem gia truoc doan
        for t in range(1, e.Lc + 1):
            if seg[t] is not None and (seg[t - 1] is None or seg[t - 1] != seg[t]):
                self.assertEqual(e.idx[k][t], 100.0)
        # diem ngay truoc tuan bat dau doan moi la null (khong 100 gia)
        t0 = next(t for t in range(61, e.Lc + 1) if seg[t] is not None and seg[t] != seg[t - 1] if seg[t - 1] is None or True)
        if seg[t0 - 1] is None:
            self.assertIsNone(e.idx[k][t0 - 1])

    def test_vnindex_null_for_incomplete_week(self):
        last = len(self.out["weeks"]) - 1
        self.assertIsNone(self.out["market"]["vnindex"][last])
        self.assertIsNone(self.out["market"]["vnindex_ret"][last])

    def test_emerging_leader_and_valuation_stretch_definitions(self):
        for sg in self.out["signals"]:
            v = sg["values"]
            if sg["type"] == "emerging_leader":
                self.assertGreater(v["rs_score"], 75)
                self.assertGreaterEqual(v["rs_rank_chg_4w"], 3)
            if sg["type"] == "valuation_stretch":
                self.assertEqual(v["pct_basis"], "pe")
                self.assertGreater(v["pct_pe"], 90)
            need = 15 if sg["type"] in ("emerging_leader", "triple_confirmation", "valuation_stretch",
                                        "liquidity_first", "liquidity_rotation", "leadership_breakdown",
                                        "emerging_weakness", "fundamental_confirmation", "fundamental_divergence") else 8
            self.assertGreaterEqual(v["n_sectors_scored"], need)

    def test_scores_two_decimals_and_ties_consistent(self):
        for name in ("rs_score", "ms_score"):
            for k, a in self.S[name].items():
                for x in a:
                    if x is not None:
                        self.assertAlmostEqual(x, round(x, 2), places=9)
        t = 120
        for rk, sc in (("ms_rank", "ms_score"), ("rs_rank", "rs_score")):
            ks = [k for k in self.S[sc] if self.S[sc][k][t] is not None]
            for a in ks:
                exp = 1 + sum(1 for b in ks if self.S[sc][b][t] > self.S[sc][a][t])
                self.assertEqual(self.S[rk][a][t], exp)

    def test_equal_weight_return_hand_check(self):
        e = self.eng
        k, t = "s2", 70
        rs = [e.ret[s][t] for s in e.members[k] if e.elig[s][t - 1]]
        self.assertAlmostEqual(e.ew_ret[k][t], sum(rs) / len(rs))

    def test_rs_needs_52_weeks_no_weight_change(self):
        for k in e_keys(self.eng):
            for t in range(0, 52):
                self.assertIsNone(self.S["rs_score"][k][t], (k, t))
        self.assertTrue(any(self.S["rs_score"][k][100] is not None for k in e_keys(self.eng)))
        self.assertAlmostEqual(sum(bsi.PARAMS["rs_weights"].values()), 1.0)

    def test_scores_in_range(self):
        for name in ("rs_score", "mf_score", "br_score", "ms_score", "momentum_4w"):
            for k, a in self.S[name].items():
                for x in a:
                    if x is not None:
                        self.assertTrue(0 <= x <= 100.0001, (name, k, x))
        for name in ("pct_above_ma10", "pct_above_ma40", "pct_out_13"):
            for a in self.S[name].values():
                for x in a:
                    if x is not None:
                        self.assertTrue(0 <= x <= 100)

    def test_liquidity_share_sums_100_and_no_double_count(self):
        sh = self.S["liq_share_4w"]
        n = 0
        for t in range(len(self.out["weeks"])):
            v = [sh[k][t] for k in sh if sh[k][t] is not None]
            if v:
                n += 1
                self.assertAlmostEqual(sum(v), 100.0, places=1)
        self.assertGreater(n, 50)
        # S0T0 thuoc s0 (primary) va s1: GTGD chi cong vao s0
        e = self.eng
        self.assertIn("S0T0", e.primary["s0"])
        self.assertNotIn("S0T0", e.primary["s1"])

    def test_breadth_counts_and_denominator(self):
        B = self.eng.series["breadth"]
        t = 100
        k = "s4"
        ss = [s for s in self.eng.members[k] if self.eng.elig[s][t]]
        self.assertEqual(B["n_breadth"][k][t], len(ss))
        manual = [self.eng.ma_above(self.eng.adc_arr[s], t, 10) for s in ss]
        self.assertAlmostEqual(B["pct_above_ma10"][k][t], 100.0 * sum(manual) / len(manual))
        for k in self.eng.keys:
            self.assertEqual(B["n_adv"][k][t] + B["n_dec"][k][t] <= B["n_breadth"][k][t], True)

    def test_incomplete_week_excluded(self):
        last = len(self.out["weeks"]) - 1
        self.assertFalse(self.out["weeks_meta"][last]["complete"])
        for name in ("rs_score", "ms_score", "mf_score", "br_score", "rs_rank", "ms_rank", "rot_state"):
            for k, a in self.S[name].items():
                self.assertIsNone(a[last], name)
        self.assertTrue(all(e["week"] != self.out["weeks"][last] for e in self.out["signals"]))
        self.assertEqual(self.out["provisional"][0]["week"], self.out["weeks"][last])
        self.assertTrue(self.out["provisional"][0]["provisional"])

    def test_missing_is_null_not_zero(self):
        wk = make_fixture(W=90, nsec=5)
        for st in wk["stocks"].values():
            for f in ("val", "adc"):
                for t in range(10, 20):
                    st[f][t] = None
        out = bsi.Engine(wk).run()
        for k, a in out["series"]["rel_trading_value"].items():
            for x in a:
                self.assertTrue(x is None or x > 0)
        self.assertIsNone(out["series"]["index_ew"]["s0"][15])

    def test_cap_weight_only_with_mcap_and_free_float(self):
        self.assertIsNone(self.S["index_cw"])
        self.assertIsNone(self.S["turnover"])
        self.assertTrue(any("Cap-weight" in x for x in self.out["methodology"]["limitations"]))
        wk = make_fixture(W=100, nsec=5, mcap=True)
        # co mcap nhung khong co free-float: khong dung von hoa toan bo
        o_noff = bsi.Engine(wk).run()
        self.assertIsNone(o_noff["series"]["index_cw"])
        ff = {t: {"ratio": 0.5, "as_of": "2026-12-10"} for t in wk["stocks"]}
        out2 = bsi.Engine(wk, free_float=ff).run()
        self.assertIsNotNone(out2["series"]["index_cw"])
        self.assertIsNotNone(out2["series"]["turnover"])
        self.assertEqual(out2["methodology"]["weighting"]["cap_weight_name"], "Free-float market-cap-weighted")
        self.assertFalse(out2["methodology"]["weighting"]["free_float_coverage"]["point_in_time"])

    def test_cw_excludes_null_ratio_and_predetermined_weights(self):
        wk = make_fixture(W=100, nsec=4, mcap=True, incomplete_last=False)
        ff = {t: {"ratio": 0.4 + 0.1 * (i % 5), "as_of": "2026-12-10"} for i, t in enumerate(wk["stocks"])}
        bad = "S1T0"
        ff[bad] = None  # thieu ratio -> bi loai khoi CW
        e = bsi.Engine(wk, free_float=ff)
        e.run()
        k, t = "s1", 70
        inc = [s for s in e.members[k] if e.elig[s][t - 1] and s in e.ff]
        self.assertNotIn(bad, inc)
        w = {s: wk["stocks"][s]["mcap"][t - 1] * e.ff[s] for s in inc}  # von hoa t-1, khong dung t
        exp = sum(w[s] * e.ret[s][t] for s in inc) / sum(w.values())
        lv = e.idx_cw[k]
        self.assertAlmostEqual(lv[t] / lv[t - 1] - 1, exp, places=9)
        # doi von hoa o tuan t khong lam doi ket qua tuan t (khong look-ahead)
        wk2 = copy.deepcopy(wk)
        for st in wk2["stocks"].values():
            st["mcap"][t] = st["mcap"][t] * 3
        e2 = bsi.Engine(wk2, free_float=ff)
        e2.run()
        self.assertAlmostEqual(e2.idx_cw[k][t], e.idx_cw[k][t], places=9)
        # coverage von hoa < 1 vi co ma thieu ratio; spread EW-CW co gia tri
        cov = e.cw_cov[k][t]
        self.assertTrue(0 < cov < 1)
        self.assertTrue(any(x is not None for x in e.series["breadth"]["ew_cw_spread"][k]))

    def test_turnover_uses_free_float_mcap(self):
        wk = make_fixture(W=100, nsec=4, mcap=True, incomplete_last=False)
        ff = {t: {"ratio": 0.5, "as_of": "x"} for t in wk["stocks"]}
        e1 = bsi.Engine(wk, free_float=ff)
        e1.run()
        e0 = bsi.Engine(wk, free_float={t: {"ratio": 1.0, "as_of": "x"} for t in wk["stocks"]})
        e0.run()
        k, t = "s2", 80
        self.assertAlmostEqual(e1.series["turnover"][k][t], 2 * e0.series["turnover"][k][t])

    def test_no_lookahead_truncation(self):
        """Ket qua tai tuan <= T khong doi khi cat du lieu sau T."""
        T = 140
        wk = copy.deepcopy(self.wk)
        W = len(wk["weeks"])
        short = copy.deepcopy(wk)
        short["weeks"] = short["weeks"][:T + 1]
        for st in short["stocks"].values():
            for f, a in list(st.items()):
                if isinstance(a, list) and len(a) == W:
                    st[f] = a[:T + 1]
        short["benchmark"]["VNINDEX"]["c"] = short["benchmark"]["VNINDEX"]["c"][:T + 1]
        short["benchmark"]["VNINDEX"]["val"] = short["benchmark"]["VNINDEX"]["val"][:T + 1]
        o2 = bsi.Engine(short).run()
        o1 = self.out
        for name in ("rs_score", "mf_score", "br_score", "ms_score", "rs_rank", "liq_share_4w", "rel_trading_value",
                     "rot_state", "state_dur", "pct_out_13"):
            for k in o1["series"][name]:
                self.assertEqual(o1["series"][name][k][:T + 1], o2["series"][name][k][:T + 1], (name, k))
        # chi so dinh gia (percentile) cung khong look-ahead
        for k in o1["valuation"]["pct_pe"]:
            self.assertEqual(o1["valuation"]["pct_pe"][k][:T + 1], o2["valuation"]["pct_pe"][k][:T + 1])

    def test_rotation_states_valid_and_confirmed(self):
        valid = {"L", "I", "W", "G", None}
        for k, a in self.S["rot_state"].items():
            raw = self.S["rot_raw"][k]
            for t, x in enumerate(a):
                self.assertIn(x, valid)
                if x is not None and (t == 0 or a[t - 1] != x):
                    # chuyen trang thai da xac nhan => raw 2 tuan lien tiep trung
                    self.assertEqual(raw[t], x)
                    self.assertEqual(raw[t - 1], x)
            d = self.S["state_dur"][k]
            for t in range(1, len(a)):
                if a[t] is not None and a[t] == a[t - 1] and d[t - 1] is not None:
                    self.assertEqual(d[t], d[t - 1] + 1)

    def test_rotation_quadrants(self):
        e = self.eng
        t = 90
        for k in e.keys:
            x, y = e.series["rot_x"][k][t], e.series["rot_y"][k][t]
            r = e.series["rot_raw"][k][t]
            if r and abs(x) > 0.01 and abs(y) > 0.01:
                self.assertEqual(r, {(True, True): "L", (False, True): "I", (True, False): "W", (False, False): "G"}[(x > 0, y > 0)])

    def test_signals_and_insights(self):
        sigs = self.out["signals"]
        types = {s["type"] for s in sigs}
        self.assertEqual(len(self.out["methodology"]["signal_definitions"]), 14)
        for s in sigs:
            self.assertTrue(s["exploratory"])
            self.assertEqual(set(s["fwd"]), {"1", "4", "13", "26"})
        # fwd cuoi chuoi phai null (khong du du lieu tuong lai)
        lastw = self.out["last_complete_week"]
        for s in sigs:
            if s["week"] == lastw:
                self.assertTrue(all(v is None for v in s["fwd"].values()))
        self.assertGreater(len(types), 0)
        for h in self.out["insights_history"]:
            self.assertLessEqual(len(h["items"]), 5)

    def test_forward_return_matches(self):
        e = self.eng
        k, t = "s1", 50
        exp = (e.idx[k][t + 4] / e.idx[k][t]) / (e.bench[t + 4] / e.bench[t]) - 1
        self.assertAlmostEqual(e.fwd(k, t, 4), exp)
        self.assertIsNone(e.fwd(k, e.Lc, 1))

    def test_composite_weights(self):
        k, t = "s5", 110
        a, b, c = self.S["rs_score"][k][t], self.S["mf_score"][k][t], self.S["br_score"][k][t]
        if None not in (a, b, c):
            self.assertAlmostEqual(self.S["ms_score"][k][t], round(0.45 * a + 0.30 * b + 0.25 * c, 1), delta=0.2)
        m = self.out["factor_corr"]["matrix"]
        self.assertAlmostEqual(m["rs"]["rs"], 1.0, places=3)

    def test_market_modules(self):
        c = self.out["market"]["concentration"]
        t = 100
        self.assertTrue(c["top3"][t] <= c["top5"][t] <= 100.0001)
        self.assertTrue(10000 / 10 - 1e-6 <= c["hhi"][t] <= 10000)

    def test_backtest_short_unavailable_and_long_available(self):
        o = bsi.Engine(make_fixture(W=60, nsec=10)).run()
        self.assertTrue(o["backtest"].get("unavailable"))
        self.assertIn("reason", o["backtest"])
        bt = self.out["backtest"]
        self.assertFalse(bt.get("unavailable"), bt)
        self.assertIn("ic_mean", bt["by_score"]["ms_score"]["4"]["full"])
        self.assertIn("out_of_sample", bt["by_score"]["rs_score"]["1"])

    def test_valuation_excludes_losses(self):
        wk = make_fixture(W=90, nsec=5)
        for st in wk["stocks"].values():
            st["pe"] = [-5.0] * 90
        out = bsi.Engine(wk).run()
        for a in out["valuation"]["pe"].values():
            self.assertTrue(all(x is None for x in a))

    def test_fundamentals_null_reason_without_quarterly(self):
        self.assertIsNone(self.out["fundamentals"])
        self.assertTrue(any("company-quarterly" in x for x in self.out["methodology"]["limitations"]))

    def test_json_no_nan(self):
        import json
        txt = json.dumps(self.out, allow_nan=False)
        self.assertGreater(len(txt), 1000)


def make_fin(wk, quarters=14, nan_ticker=None):
    """File BCTC gia lap cho cac ma s1..s3 (nam 2020-2023 theo fixture)."""
    per = [f"{2020 + i // 4}Q{i % 4 + 1}" for i in range(quarters)]
    data = {}
    for s in ("s1", "s2"):
        for j in range(6):
            tk = f"{s.upper()}T{j}"
            if tk not in wk["stocks"]:
                continue
            data[tk] = {"npat_parent": [10.0 + i for i in range(quarters)], "equity": [100.0 + 5 * i for i in range(quarters)],
                        "nci": [0.0] * quarters, "st_debt": [20.0] * quarters, "lt_debt": [30.0] * quarters}
    if nan_ticker:
        data[nan_ticker]["npat_parent"][-1] = None
    return {"periods": per, "data": data}


class TestFollowup(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.wk = make_fixture()
        W = len(cls.wk["weeks"])
        rng = random.Random(5)
        for st in cls.wk["stocks"].values():
            st["ptval"] = [rng.uniform(1e8, 1e9) for _ in range(W)]
        # tuan 100: ma S3T0 thieu ptval -> ngành s3 phải null (không bằng 0)
        cls.wk["stocks"]["S3T0"]["ptval"][100] = None
        cls.fin = make_fin(cls.wk)
        cls.eng = bsi.Engine(cls.wk, financials=[cls.fin])
        cls.out = cls.eng.run()

    def test_negotiated_null_not_zero_and_share(self):
        n = self.out["series"]["negotiated"]
        self.assertIsNone(n["value_weekly"]["s3"][100])
        for t in range(100, 104):
            self.assertIsNone(n["value_4w"]["s3"][t])
            self.assertIsNone(n["share_4w"]["s3"][t])
        t = 120
        sh = [n["share_4w"][k][t] for k in n["share_4w"] if n["share_4w"][k][t] is not None]
        self.assertAlmostEqual(sum(sh), 100.0, places=0)
        # khong double count: S0T0 chi tinh o s0
        e = self.eng
        self.assertAlmostEqual(n["value_weekly"]["s0"][120],
                               sum(e.stocks[s]["ptval"][120] for s in e.primary["s0"]), delta=1)
        # tuan chua hoan chinh = null
        self.assertIsNone(n["value_weekly"]["s0"][-1])

    def test_negotiated_unavailable_without_ptval(self):
        wk = make_fixture(W=60, nsec=6)
        for st in wk["stocks"].values():
            st["ptval"] = [None] * 60
        out = bsi.Engine(wk).run()
        self.assertIsNone(out["series"]["negotiated"])

    def test_fund_extra_roe_hand_check_and_asof(self):
        fx = self.out["fundamentals_extra"]
        e = self.eng
        # tuan dau tien co BCTC khả dụng: quý index 4 (2021Q1, kết thúc 31/3/2021 + 60 ngày)
        from datetime import date, timedelta
        avail4 = date(2021, 3, 31) + timedelta(days=60)
        roe = fx["roe_pct"]["s1"]
        for t, w in enumerate(e.weeks):
            wend = date.fromisoformat(w["end"])
            if wend < avail4:
                self.assertIsNone(roe[t], (t, w["end"]))
        t = next(i for i, x in enumerate(roe) if x is not None)
        # quý khả dụng cuối tại t
        per = self.fin["periods"]
        last = max(i for i, pid in enumerate(per)
                   if date(int(pid[:4]), int(pid[-1]) * 3, {3: 31, 6: 30, 9: 30, 12: 31}[int(pid[-1]) * 3]) + timedelta(days=60)
                   <= date.fromisoformat(e.weeks[t]["end"]))
        ni = sum(10.0 + i for i in range(last - 3, last + 1))
        eq = ((100.0 + 5 * last) + (100.0 + 5 * (last - 4))) / 2
        self.assertAlmostEqual(roe[t], round(ni / eq * 100, 2), places=2)
        self.assertAlmostEqual(fx["debt_to_equity"]["s1"][t], round(50.0 / (100.0 + 5 * last), 3), places=3)

    def test_fund_extra_unavailable_reason_and_financials_excluded(self):
        fx = self.out["fundamentals_extra"]
        self.assertIn("s5", fx["unavailable_by_sector"])  # khong co BCTC
        self.assertTrue(all(x is None for x in fx["roe_pct"]["s5"]))
        # nganh tai chinh bi loai ngay ca khi co ma
        wk = make_fixture(W=120, nsec=4)
        wk["sectors"][0]["key"] = "bank"
        wk["sectors"][0]["label"] = "Ngan hang"
        for t in wk["sectors"][0]["tickers"]:
            wk["stocks"][t]["primary_sector"] = "bank"
            wk["stocks"][t]["sectors"] = ["bank"]
        fin = make_fin(wk)
        fin["data"].update({t: {"npat_parent": [1.0] * 14, "equity": [10.0] * 14, "nci": [0.0] * 14,
                                "st_debt": [1.0] * 14, "lt_debt": [1.0] * 14} for t in wk["sectors"][0]["tickers"]})
        o = bsi.Engine(wk, financials=[fin]).run()["fundamentals_extra"]
        self.assertIn("bank", o["unavailable_by_sector"])
        self.assertTrue(all(x is None for x in o["roe_pct"]["bank"]))

    def test_fund_extra_missing_net_income_is_null(self):
        wk = copy.deepcopy(self.wk)
        fin = make_fin(wk)
        for tk in fin["data"]:
            fin["data"][tk]["npat_parent"] = [None] * 14
        fx = bsi.Engine(wk, financials=[fin]).run()["fundamentals_extra"]
        self.assertTrue(all(x is None for x in fx["roe_pct"]["s1"]))
        self.assertIsNotNone(fx["debt_to_equity"]["s1"][-2])  # don bay van co (khong phu thuoc LNST)
        self.assertIsNone(bsi.Engine(make_fixture(W=60, nsec=5)).run()["fundamentals_extra"].get("roe_pct"))

    def test_weekly_series_structure(self):
        ws = self.out["backtest"]["weekly_series"]
        n = len(ws["weeks"])
        self.assertGreater(n, 50)
        self.assertEqual(len(ws["signal_weeks"]), n)
        ids = self.out["weeks"]
        lc = ids.index(self.out["last_complete_week"])
        self.assertEqual(ws["weeks"][-1], ids[lc])  # khong co tuan chua hoan chinh
        # tuan thuc hien = tin hieu + 2 tuan
        for i in (0, 10, n - 1):
            self.assertEqual(ids.index(ws["weeks"][i]), ids.index(ws["signal_weeks"][i]) + 2)
        r = ws["by_score"]["rs_score"]
        def walk(d):
            for v in d.values():
                if isinstance(v, dict):
                    walk(v)
                else:
                    self.assertEqual(len(v), n)
        walk(r)
        # cumulative top quartile khop nhan gop tu weekly
        w, qs = 1.0, r["quartile_weekly_excess"]["q1"]
        for i, x in enumerate(qs):
            if x is not None:
                w *= 1 + x
                self.assertAlmostEqual(r["quartile_cum_excess"]["q1"][i], w - 1, delta=3e-3)
        # spread = q1 - q4
        for i in range(n):
            a, b, s = qs[i], r["quartile_weekly_excess"]["q4"][i], r["spread_weekly"][i]
            if s is not None:
                self.assertAlmostEqual(s, a - b, delta=2e-4)
        dd = [x for x in r["drawdown_net"] if x is not None]
        self.assertTrue(dd and all(x <= 1e-9 for x in dd))
        for nm in ("win_rate_roll_26", "win_rate_roll_52"):
            v = [x for x in r[nm] if x is not None]
            self.assertTrue(v and all(0 <= x <= 1 for x in v))
        self.assertIsNone(r["win_rate_roll_52"][0])
        self.assertTrue(all(x is None for x in r["win_rate_roll_52"][:51]))
        self.assertIn("by_score", self.out["backtest"])  # field cu giu nguyen
        self.assertIn("event_study", self.out["backtest"])

    def test_weekly_series_no_lookahead_and_no_zero_fill(self):
        T = 140
        short = copy.deepcopy(self.wk)
        W = len(short["weeks"])
        short["weeks"] = short["weeks"][:T + 1]
        for st in short["stocks"].values():
            for f, a in list(st.items()):
                if isinstance(a, list) and len(a) == W:
                    st[f] = a[:T + 1]
        short["benchmark"]["VNINDEX"]["c"] = short["benchmark"]["VNINDEX"]["c"][:T + 1]
        short["benchmark"]["VNINDEX"]["val"] = short["benchmark"]["VNINDEX"]["val"][:T + 1]
        o2 = bsi.Engine(short, financials=[self.fin]).run()
        a, b = self.out["backtest"]["weekly_series"], o2["backtest"]["weekly_series"]
        n = len(b["weeks"])
        self.assertEqual(a["weeks"][:n], b["weeks"])
        for sc in ("rs_score", "ms_score"):
            for key, v in b["by_score"][sc].items():
                va = a["by_score"][sc][key]
                if isinstance(v, dict):
                    for q in v:
                        self.assertEqual(va[q][:n], v[q], (sc, key, q))
                else:
                    self.assertEqual(va[:n], v, (sc, key))
        for k in ("value_weekly", "value_4w", "share_4w"):
            for s in self.out["series"]["negotiated"][k]:
                self.assertEqual(self.out["series"]["negotiated"][k][s][:T + 1], o2["series"]["negotiated"][k][s][:T + 1])
        for k in ("roe_pct", "debt_to_equity"):
            for s in self.out["fundamentals_extra"][k]:
                self.assertEqual(self.out["fundamentals_extra"][k][s][:T + 1], o2["fundamentals_extra"][k][s][:T + 1])

    def test_weekly_series_gap_is_null_not_zero(self):
        wk = make_fixture(W=260)
        # 3 nganh mat gia 1 tuan -> < 8 nganh co diem trong ~52 tuan sau -> thieu quan sat
        for s in ("s3", "s4", "s5"):
            for st in wk["stocks"].values():
                if st["primary_sector"] == s:
                    st["adc"][200] = None
        o = bsi.Engine(wk).run()["backtest"]["weekly_series"]
        r = o["by_score"]["rs_score"]
        self.assertNotIn(0, [x for x in r["spread_weekly"] if x == 0])
        self.assertTrue(any(x is None for x in r["spread_weekly"]))
        import json
        json.dumps(o, allow_nan=False)


def e_keys(eng):
    return eng.keys


if __name__ == "__main__":
    unittest.main(verbosity=2)
