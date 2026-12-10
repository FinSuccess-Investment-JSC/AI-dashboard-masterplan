"""Unit test backtest smoothing Sector Intelligence (fixture tong hop CHI dung trong test nay).
Chay: python tests/si-smoothing-backtest.test.py
"""
import copy
import importlib.util
import math
import random
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("sbt", ROOT / "scripts" / "build_sector_smoothing_backtest.py")
sbt = importlib.util.module_from_spec(spec)
sys.modules["sbt"] = sbt
spec.loader.exec_module(sbt)


def make_si(W=130, nsec=10, seed=5, hole=None):
    rng = random.Random(seed)
    weeks = [f"2020-W{i:03d}" for i in range(W)]
    bench = [100.0]
    for _ in range(W - 1):
        bench.append(bench[-1] * (1 + rng.gauss(0.002, 0.02)))
    keys = [f"s{i}" for i in range(nsec)]
    idx = {}
    for k in keys:
        lv = [100.0]
        for _ in range(W - 1):
            lv.append(lv[-1] * (1 + rng.gauss(0.002, 0.03)))
        idx[k] = lv
    if hole:
        k, a, b = hole
        for t in range(a, b):
            idx[k][t] = None
    seg = {k: [None if idx[k][t] is None else 1 for t in range(W)] for k in keys}
    rs = {}
    for h in (4, 13, 26):
        rs[str(h)] = {}
        for k in keys:
            rs[str(h)][k] = [None if t < h or idx[k][t] is None or idx[k][t - h] is None
                             else (idx[k][t] / idx[k][t - h]) / (bench[t] / bench[t - h]) - 1 for t in range(W)]
    return {"weeks": weeks, "last_complete_week": weeks[-1], "sectors": [{"key": k, "label": k} for k in keys],
            "series": {"index_ew": idx, "index_seg": seg, "benchmark_index": bench, "rs_ret": rs}}


def truncate(si, T):
    s = copy.deepcopy(si)
    n = T + 1
    s["weeks"] = s["weeks"][:n]
    s["last_complete_week"] = s["weeks"][-1]
    S = s["series"]
    S["benchmark_index"] = S["benchmark_index"][:n]
    for n_ in ("index_ew", "index_seg"):
        S[n_] = {k: v[:n] for k, v in S[n_].items()}
    for h in S["rs_ret"]:
        S["rs_ret"][h] = {k: v[:n] for k, v in S["rs_ret"][h].items()}
    return s


class TestSmoothing(unittest.TestCase):
    def test_ema_hand_calc(self):
        out = sbt.smooth_series([1.0, 2.0, 3.0, 4.0, 5.0, 6.0], "ema", 3)
        a = 2 / 4
        e = [1.0]
        for x in [2.0, 3.0, 4.0, 5.0, 6.0]:
            e.append(a * x + (1 - a) * e[-1])
        self.assertEqual(out[:2], [None, None])           # burn-in n=3 quan sat
        for i in range(2, 6):
            self.assertAlmostEqual(out[i], e[i], places=12)

    def test_null_not_zero(self):
        s = [1.0, 2.0, None, 4.0, 5.0, 6.0]
        for kind in ("ema", "sma", "med"):
            out = sbt.smooth_series(s, kind, 2)
            self.assertIsNone(out[2], kind)
        self.assertIsNone(sbt.smooth_series([None] * 5, "ema", 2)[4])
        # sma can du so quan sat hop le trong cua so
        self.assertIsNone(sbt.smooth_series([1.0, None, 3.0], "sma", 3)[2])

    def test_ema_restart_after_gap(self):
        s = [1.0, 2.0, 3.0, None, None, None, 10.0, 11.0, 12.0]
        out = sbt.smooth_series(s, "ema", 2)
        self.assertIsNone(out[6])                          # khoi dong lai -> burn-in lai
        self.assertAlmostEqual(out[7], 2 / 3 * 11 + 1 / 3 * 10)

    def test_scores_null_when_input_null(self):
        si = make_si(hole=("s3", 40, 60))
        D = sbt.Data(si)
        sc = sbt.build_scores(D, sbt.config_list(), 8)
        for cid in sc:
            self.assertTrue(all(sc[cid]["s3"][t] is None for t in range(45, 60)), cid)

    def test_next_week_execution(self):
        si = make_si()
        D = sbt.Data(si)
        k, t = "s2", 60
        # tuan t+1 bien dong cuc lon khong duoc anh huong forward tai tin hieu t
        si2 = copy.deepcopy(si)
        si2["series"]["index_ew"][k][t + 1] *= 5.0
        si2["series"]["index_ew"][k][t + 2] = si2["series"]["index_ew"][k][t + 1] * 1.01
        D2 = sbt.Data(si2)
        f = D2.fwd(k, t, 1, 1, False)
        self.assertAlmostEqual(f, 0.01, places=9)
        i = si["series"]["index_ew"][k]
        b = si["series"]["benchmark_index"]
        self.assertAlmostEqual(D.fwd(k, t, 4, 1, True), (i[t + 5] / i[t + 1]) / (b[t + 5] / b[t + 1]) - 1, places=12)
        self.assertIsNone(D.fwd(k, len(si["weeks"]) - 3, 4, 1, True))   # chua hien thuc hoa -> None

    def test_no_lookahead_truncation(self):
        si = make_si(W=150)
        T = 110
        full = sbt.build_scores(sbt.Data(si), sbt.config_list(), 8)
        cut = sbt.build_scores(sbt.Data(truncate(si, T)), sbt.config_list(), 8)
        for cid in full:
            for k in full[cid]:
                for t in range(T + 1):
                    a, b = full[cid][k][t], cut[cid][k][t]
                    self.assertTrue((a is None and b is None) or abs(a - b) < 1e-12, (cid, k, t))

    def test_per_week_stats_stable_under_truncation(self):
        si = make_si(W=150)
        T = 120
        Df, Dc = sbt.Data(si), sbt.Data(truncate(si, T))
        scf = sbt.build_scores(Df, sbt.config_list(), 8)
        scc = sbt.build_scores(Dc, sbt.config_list(), 8)
        ts = range(60, T - 2 - 26)
        for cid in ("comp_ema6", "z13"):
            a = sbt.per_week(Df, scf[cid], 8, ts)
            b = sbt.per_week(Dc, scc[cid], 8, ts)
            for h in (1, 4, 13, 26):
                self.assertEqual(a["ic"][h], b["ic"][h])
                self.assertEqual(a["spread"][h], b["spread"][h])

    def test_full_run_smoke(self):
        out = sbt.run(make_si(W=200, nsec=12), {})
        self.assertEqual(out["conclusion"]["default_status"], "provisional")
        self.assertEqual(len(out["weeks"]), 200)
        for cid, s in out["representative"]["series"].items():
            for k, v in s.items():
                if k != "label":
                    self.assertEqual(len(v), 200, (cid, k))
        ids = {r["id"] for r in out["summary"]}
        self.assertTrue({"comp_raw", "comp_ema6", "z13", "rob_comp"} <= ids)


if __name__ == "__main__":
    unittest.main()
