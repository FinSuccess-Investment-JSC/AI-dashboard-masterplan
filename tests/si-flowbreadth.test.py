# -*- coding: utf-8 -*-
import copy
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
import si_derived as D  # noqa: E402
import build_sector_flowbreadth as F  # noqa: E402

W = 70
DAYS = 5


def mk_weeks(n=W, last_complete=True):
    return [{"id": "W%03d" % i, "complete": (i < n - 1) or last_complete} for i in range(n)]


def mk_stock(sector, i, n=W, price0=10.0, drift=0.01, val=1e9, mcap=1e12):
    adc = [price0 * (1 + drift * ((i % 3) - 1)) ** t for t in range(n)]
    return {"primary_sector": sector, "sectors": [sector], "adc": adc, "val": [val * (1 + 0.1 * i)] * n,
            "days": [DAYS] * n, "sessions_traded": [DAYS] * n, "mcap": [mcap * (1 + i)] * n,
            "fnet": [1e7 * (i - 2)] * n, "o": adc, "h": adc, "l": adc, "c": adc}


def mk_wk(sectors=("a", "b"), per=4, n=W):
    stocks = {}
    for k in sectors:
        for i in range(per):
            stocks["%s%d" % (k.upper(), i)] = mk_stock(k, i, n)
    bench = [100 * 1.001 ** t for t in range(n)]
    return {"weeks": mk_weeks(n), "stocks": stocks,
            "sectors": [{"key": k, "tickers": [t for t in stocks if stocks[t]["primary_sector"] == k]} for k in sectors],
            "benchmark": {"VNINDEX": {"c": bench}}}


def mk_ff(wk):
    return {t: {"ratio": 0.5} for t in wk["stocks"]}


def run(wk, **kw):
    fb = F.FlowBreadth(wk, mk_ff(wk), [w["id"] for w in wk["weeks"]], kw.get("params"))
    fb.prepare_stocks()
    fb.money_flow()
    fb.breadth()
    fb.robustness()
    return fb


class T(unittest.TestCase):
    def test_share_sums_to_100(self):
        fb = run(mk_wk(("a", "b", "c")))
        for t in range(fb.Lc + 1):
            tot = sum(fb.mf["share_pct"][k][t] for k in fb.keys)
            self.assertAlmostEqual(tot, 100.0, places=9)

    def test_share_double_count_avoided(self):
        wk = mk_wk()
        # mã thuộc 2 ngành: primary chỉ 'a' -> không cộng vào 'b'
        wk["stocks"]["A0"]["sectors"] = ["a", "b"]
        wk["sectors"][1]["tickers"].append("A0")
        fb = run(wk)
        self.assertAlmostEqual(sum(fb.mf["share_pct"][k][30] for k in fb.keys), 100.0)
        self.assertEqual(sum(1 for k in fb.keys if "A0" in fb.primary[k]), 1)

    def test_null_not_zero(self):
        wk = mk_wk()
        for s in wk["stocks"]:
            if wk["stocks"][s]["primary_sector"] == "b":
                wk["stocks"][s]["val"][40] = None
        fb = run(wk)
        # tuần 40: ngành b không có GTGD -> share null (không 0)
        self.assertIsNone(fb.mf["share_pct"]["b"][40])
        self.assertIsNone(fb.mf["_val_sec"]["b"][40])
        self.assertAlmostEqual(fb.mf["share_pct"]["a"][40], 100.0)  # tổng còn lại 100% (b thiếu)
        # tuần chưa hoàn thành là null
        wk2 = mk_wk()
        wk2["weeks"][-1]["complete"] = False
        fb2 = run(wk2)
        self.assertIsNone(fb2.mf["share_pct"]["a"][W - 1])
        self.assertIsNone(fb2.br["pct"]["pct_out_13"]["a"][W - 1])

    def test_ema_matches_hand_and_lib(self):
        fb = run(mk_wk())
        x = fb.mf["share_pct"]["a"]
        a = 2 / 5
        e = x[0]
        for t in range(1, 20):
            e = a * x[t] + (1 - a) * e
        self.assertAlmostEqual(fb.mf["share_ema4"]["a"][19], e, places=9)
        self.assertEqual(fb.mf["share_ema4"]["a"], D.ema(x, 4))

    def test_no_lookahead(self):
        wk = mk_wk()
        full = run(wk)
        T = 55
        cut = copy.deepcopy(wk)
        for st in cut["stocks"].values():
            for f in ("adc", "val", "days", "sessions_traded", "mcap", "fnet"):
                for t in range(T + 1, W):
                    st[f][t] = None
        for t in range(T + 1, W):
            cut["benchmark"]["VNINDEX"]["c"][t] = None
        part = run(cut)
        for k in full.keys:
            for name in ("share_pct", "share_ema6", "relative_liquidity_strength_pct", "mf_momentum_4w_pp"):
                for t in range(T + 1):
                    self.assertEqual(full.mf[name][k][t], part.mf[name][k][t], (name, k, t))
            for t in range(T + 1):
                self.assertEqual(full.mf["tsz"]["share_52"][k][t], part.mf["tsz"]["share_52"][k][t])
                self.assertEqual(full.br["pct"]["pct_out_13"][k][t], part.br["pct"]["pct_out_13"][k][t])
                self.assertEqual(full.br["pct"]["pct_rs_positive"][k][t], part.br["pct"]["pct_rs_positive"][k][t])
                self.assertEqual(full.rb["R"]["ffcw"][k][t], part.rb["R"]["ffcw"][k][t])

    def test_breadth_denominator_and_scale(self):
        wk = mk_wk(per=5)
        fb = run(wk)
        t = 60
        n = fb.br["n_eligible"]["a"][t]
        self.assertEqual(n, 5)
        for name in ("pct_out_4", "pct_out_13", "pct_out_26", "pct_above_ma10", "pct_above_ma40"):
            v = fb.br["pct"][name]["a"][t]
            d = fb.br["denominator"][name]["a"][t]
            self.assertLessEqual(d, n)
            self.assertAlmostEqual(v * d / 100.0, round(v * d / 100.0), places=6)  # số nguyên mã
            self.assertTrue(0 <= v <= 100)

    def test_breadth_outperform_hand(self):
        wk = mk_wk(per=3)
        t = 40
        # drift i%3-1: -1%,0,+1% mỗi tuần; bench +0.1% -> chỉ mã drift +1% outperform
        fb = run(wk)
        self.assertAlmostEqual(fb.br["pct"]["pct_out_13"]["a"][t], 100.0 / 3, places=6)
        # MA10W: mã giảm giá dưới MA, mã tăng trên MA, mã phẳng (drift 0 -> bằng MA, không > MA)
        self.assertAlmostEqual(fb.br["pct"]["pct_above_ma10"]["a"][t], 100.0 / 3, places=6)

    def test_ineligible_excluded_from_breadth(self):
        wk = mk_wk(per=4)
        wk["stocks"]["A0"]["val"] = [1e6] * W  # ADTV quá thấp
        fb = run(wk)
        self.assertEqual(fb.br["n_eligible"]["a"][50], 3)
        self.assertEqual(fb.br["denominator"]["pct_out_13"]["a"][50], 3)

    def test_breadth_null_below_min_stocks(self):
        wk = mk_wk(per=2)
        fb = run(wk)
        self.assertIsNone(fb.br["pct"]["pct_out_13"]["a"][50])

    def test_cap_weights(self):
        w = F.FlowBreadth.cap_weights([0.6, 0.2, 0.1, 0.1], 0.3)
        self.assertAlmostEqual(sum(w), 1.0)
        self.assertLessEqual(max(w), 0.3 + 1e-9)
        self.assertIsNone(F.FlowBreadth.cap_weights([0.5, 0.5], 0.3))  # 2*0.3<1 -> không khả thi

    def test_index_variants_equal_when_equal_weights(self):
        wk = mk_wk(per=4)
        for s in wk["stocks"].values():
            s["mcap"] = [1e12] * W
        fb = run(wk)
        for t in range(40, 45):
            self.assertAlmostEqual(fb.rb["R"]["ew"]["a"][t], fb.rb["R"]["ffcw"]["a"][t], places=12)
            self.assertAlmostEqual(fb.rb["HHI"]["ffcw"]["a"][t], 2500.0, places=6)

    def test_foreign_separate_and_null(self):
        wk = mk_wk()
        wk["stocks"]["A1"]["fnet"][45] = None
        fb = run(wk)
        self.assertIsNone(fb.fgn["net_value_week_bn_vnd"]["a"][45])
        self.assertIsNotNone(fb.fgn["net_value_week_bn_vnd"]["b"][45])
        self.assertNotIn("fnet", " ".join(fb.mf["share_pct"]))

    def test_abnormal_flagged_kept_in_base(self):
        wk = mk_wk(per=4)
        a = wk["stocks"]["A0"]["adc"]
        for t in range(45, W):
            a[t] *= 1.6  # nhảy +60% tuần 45
        fb = run(wk)
        self.assertGreaterEqual(fb.rb["abn_rows"]["a"]["abnormal_return"], 1)
        self.assertNotEqual(fb.rb["R"]["ew"]["a"][45], fb.rb["R"]["ew_xabn"]["a"][45])

    def test_export_json_safe(self):
        import json
        wk = mk_wk(("a", "b", "c", "d", "e", "f", "g", "h", "i"))
        fb = run(wk)
        json.dumps(fb.export(), allow_nan=False)


if __name__ == "__main__":
    unittest.main()
