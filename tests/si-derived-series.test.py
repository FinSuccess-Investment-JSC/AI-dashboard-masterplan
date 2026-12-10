"""Test chuỗi dẫn xuất RS/rotation (scripts/build_sector_derived.py). Dữ liệu tổng hợp chỉ dùng trong test.
Chạy: python tests/si-derived-series.test.py
"""
import importlib.util
import math
import random
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
spec = importlib.util.spec_from_file_location("bsd", ROOT / "scripts" / "build_sector_derived.py")
bsd = importlib.util.module_from_spec(spec)
sys.modules["bsd"] = bsd
spec.loader.exec_module(bsd)
import si_derived as sd  # noqa: E402


def fixture(T=140, ns=12, seed=5, holes=True):
    rng = random.Random(seed)
    keys = [f"s{i}" for i in range(ns)]
    rel, ls, to, lc, rt = {}, {}, {}, {}, {}
    for k in keys:
        v, r = 100.0, []
        for t in range(T):
            v *= 1 + rng.gauss(0.0, 0.02); r.append(v)
        rel[k] = r
        ls[k] = [20 + rng.gauss(0, 3) for _ in range(T)]
        to[k] = [abs(0.05 + rng.gauss(0, 0.01)) + 0.001 for _ in range(T)]
        lc[k] = [rng.gauss(0, 1) for _ in range(T)]
        rt[k] = [abs(1 + rng.gauss(0, 0.3)) + 0.05 for _ in range(T)]
    ret = {}
    for h in (4, 13, 26):
        ret[str(h)] = {k: [rel[k][t] / rel[k][t - h] - 1 if t >= h else None for t in range(T)] for k in keys}
    if holes:  # ngành s0 thiếu số liệu thanh khoản 20 tuần
        for t in range(60, 80):
            to["s0"][t] = None; ls["s0"][t] = None
    return {"weeks": [f"w{t}" for t in range(T)], "complete": [True] * T, "keys": keys, "rel_base100": rel,
            "rs_ret": ret, "liq_share_4w": ls, "turnover": to, "liq_share_chg": lc, "rel_trading_value": rt}


def cut(inp, T):
    o = dict(inp)
    o["weeks"] = inp["weeks"][:T]; o["complete"] = inp["complete"][:T]
    for f in ("rel_base100", "liq_share_4w", "turnover", "liq_share_chg", "rel_trading_value"):
        o[f] = {k: v[:T] for k, v in inp[f].items()}
    o["rs_ret"] = {h: {k: v[:T] for k, v in m.items()} for h, m in inp["rs_ret"].items()}
    return o


class T(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.inp = fixture()
        cls.res = bsd.compute(cls.inp)
        cls.S = cls.res["series"]

    def test_lengths(self):
        n = len(self.inp["weeks"])
        self.assertEqual(len(self.res["n_eligible"]), n)
        self.assertEqual(len(self.res["top5_by_week"]), n)
        for name, m in self.S.items():
            for k, v in m.items():
                self.assertEqual(len(v), n, f"{name}/{k}")

    def test_null_not_zero(self):
        # 26 tuần đầu không có Z26 -> composite/EMA null, không phải 0
        for k in self.inp["keys"]:
            for t in range(26):
                self.assertIsNone(self.S["rs_comp_raw"][k][t]); self.assertIsNone(self.S["rs_z_ema6"][k][t])
                self.assertIsNone(self.S["rank_smoothed"][k][t]); self.assertIsNone(self.S["rot_h2"][k][t])
        # thanh khoản thiếu -> liq_z, pl_state null tại tuần thiếu
        self.assertIsNone(self.S["liq_z"]["s0"][70]); self.assertIsNone(self.S["pl_state"]["s0"][70])
        self.assertIsNone(self.S["pl_div"]["s0"][70])

    def test_no_lookahead(self):
        for Tc in (60, 100):
            r2 = bsd.compute(cut(self.inp, Tc))["series"]
            for name, m in self.S.items():
                for k in self.inp["keys"]:
                    a, b = m[k][:Tc], r2[name][k]
                    for t, (x, y) in enumerate(zip(a, b)):
                        if x is None or y is None:
                            self.assertEqual(x, y, f"{name}/{k}/{t}")
                        elif isinstance(x, float):
                            self.assertAlmostEqual(x, y, 3, f"{name}/{k}/{t}")
                        else:
                            self.assertEqual(x, y, f"{name}/{k}/{t}")

    def test_rank_from_smoothed_not_ema_of_rank(self):
        keys, S = self.inp["keys"], self.S
        for t in (60, 100, 139):
            vals = {k: S["rs_z_ema6"][k][t] for k in keys}
            exp = sd.xs_rank(vals)
            for k in keys:
                self.assertEqual(S["rank_smoothed"][k][t], exp[k])
        # hạng smooth là số nguyên; EMA trên hạng sẽ cho số lẻ -> khác
        self.assertTrue(all(isinstance(v, int) or v is None for v in S["rank_smoothed"]["s1"]))
        ema_rank = sd.ema([float(v) if v is not None else None for v in S["rank_raw"]["s1"]], 6)
        diff = sum(1 for a, b in zip(ema_rank, S["rank_smoothed"]["s1"]) if a is not None and b is not None and abs(a - b) > 0.5)
        self.assertGreater(diff, 0)

    def test_z_keeps_rank_same_week(self):
        keys, S = self.inp["keys"], self.S
        for t in (50, 120):
            c = {k: S["rs_comp_raw"][k][t] for k in keys}
            z = {k: S["rs_z_raw"][k][t] for k in keys}
            self.assertEqual(sd.xs_rank(c), sd.xs_rank(z))
            self.assertEqual([S["rank_raw"][k][t] for k in keys], list(sd.xs_rank(z).values()))

    def test_z_cross_section_moments(self):
        keys, S = self.inp["keys"], self.S
        v = [S["rs_z_ema6"][k][100] for k in keys]
        m = sum(v) / len(v)
        self.assertAlmostEqual(m, 0, 2)
        self.assertAlmostEqual(math.sqrt(sum((x - m) ** 2 for x in v) / len(v)), 1, 2)

    def test_composite_hand(self):
        keys, S, t = self.inp["keys"], self.S, 90
        k = keys[2]
        exp = 0.2 * S["rs_z4"][k][t] + 0.5 * S["rs_z13"][k][t] + 0.3 * S["rs_z26"][k][t]
        self.assertAlmostEqual(S["rs_comp_raw"][k][t], exp, 3)

    def test_provisional_week_null(self):
        inp = fixture(); inp["complete"][-1] = False
        r = bsd.compute(inp)
        for name, m in r["series"].items():
            for k in inp["keys"]:
                self.assertIsNone(m[k][-1], name)
        self.assertIsNone(r["top5_by_week"][-1])

    def test_hysteresis_reduces_changes(self):
        nr = self.res["noise_reduction"]["state_changes_per_year_per_sector"]
        self.assertLessEqual(nr["smoothed_h2"], nr["smoothed_no_hysteresis"])
        self.assertLessEqual(nr["smoothed_h3"], nr["smoothed_h2"])
        self.assertLess(nr["smoothed_h2"], nr["raw"])
        rk = self.res["noise_reduction"]["avg_abs_rank_change_per_week"]
        self.assertLess(rk["ema6"], rk["raw"])

    def test_hysteresis_unit(self):
        st, _ = sd.hysteresis_state(["L", "L", "W", "L", "W", "W", "W"], 2)
        self.assertEqual(st, ["L", "L", "L", "L", "L", "W", "W"])
        st3, _ = sd.hysteresis_state(["L", "L", "W", "W", "L", "W", "W", "W"], 3)
        self.assertEqual(st3, ["L"] * 7 + ["W"])

    def test_leaders_history_is_per_week(self):
        t1, t2 = 60, 139
        exp = [k for _, k in sorted((self.S['rank_smoothed'][k][t1], k) for k in self.inp['keys'])[:5]]
        self.assertEqual(self.res['top5_by_week'][t1], exp)
        h = self.res["top5_by_week"]
        self.assertTrue(any(h[t] != h[t2] for t in range(40, 139)))
        self.assertEqual(self.res["current_leaders"]["sectors"], h[139])

    def test_rot_buffer_keeps_state(self):
        st = bsd.rot_raw_state([1, 0.1, 0.1, -1], [1, 1, 1, 1], 0.25, 0.25)
        self.assertEqual(st, ["L", "L", "L", "I"])
        self.assertEqual(bsd.rot_raw_state([1, None, 0.1], [1, 1, 1], 0.25, 0.25)[1], None)

    def test_leadership_duration(self):
        S = self.S
        k = "s3"
        for t in range(40, 139):
            r = S["rank_smoothed"][k][t]
            d = S["leadership_dur"][k][t]
            n = self.res["n_eligible"][t]
            if r is not None and r > math.ceil(n / 4):
                self.assertEqual(d, 0)


if __name__ == "__main__":
    unittest.main()
