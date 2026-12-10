# -*- coding: utf-8 -*-
"""Sinh tests/si-derive-vectors.json (vector cố định + kết quả Python) để JS đối chiếu."""
import json, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
import si_derived as S

r = random.Random(20261210)
series = [None if r.random() < .12 else round(r.gauss(0, 1), 6) for _ in range(120)]
series[30:34] = [None] * 4  # khoảng trống > 2 -> khởi động lại
matrix = {"s%02d" % i: [None if r.random() < .1 else round(r.gauss(i * .1, 1), 6) for _ in range(60)] for i in range(12)}
for k in list(matrix)[:5]:
    matrix[k][5] = None  # tuần thiếu ngành (<8 -> null) không xảy ra với 12; ép thêm
for k in list(matrix)[:8]:
    matrix[k][6] = None
for k in matrix:
    matrix[k][7] = 1.0  # std=0
zh = {h: S.ts_zscore(series, 20, 10) for h in ("4W", "13W", "26W")}
zh["13W"] = S.ema(series, 4)
w = {"4W": .2, "13W": .5, "26W": .3}
raw = [r.choice(["Leading", "Weakening", "Lagging", "Improving", None]) for _ in range(80)]
rk = [None if r.random() < .15 else round(r.gauss(0, 1), 1) for _ in range(30)]
v = {
    "series": series, "matrix": matrix, "zh": zh, "weights": w, "raw_states": raw, "rank_values": rk,
    "expected": {
        "ema6": S.ema(series, 6), "ema13_gap0": S.ema(series, 13, 0),
        "xsz": S.xs_zscore(matrix, 8), "tsz": S.ts_zscore(series, 20, 10),
        "composite": S.composite(zh, w),
        "rank_min": S.xs_rank(rk, "min"), "rank_avg": S.xs_rank(rk, "avg"),
        "hyst2": list(S.hysteresis_state(raw, 2)), "hyst3": list(S.hysteresis_state(raw, 3)),
    },
}
out = os.path.join(os.path.dirname(__file__), "..", "tests", "si-derive-vectors.json")
open(out, "w", encoding="utf-8").write(json.dumps(v, ensure_ascii=False))
print("ok", out)
