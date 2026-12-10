#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Chuỗi dẫn xuất RS / Rotation / Price-Liquidity / Money Flow z (AGENT E2).

Đọc data/sector-intel/sector-intel.json (không sửa), dùng công thức chung scripts/si_derived.py,
ghi data/sector-intel/derived.json|js (window.SECTOR_INTEL_DERIVED). Thiếu = null, không look-ahead,
tuần chưa hoàn thành = null (provisional). Phương pháp: data/sector-intel/METHODOLOGY2.md.
"""
from __future__ import annotations

import argparse
import json
import math
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import si_derived as sd  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
SI = ROOT / "data" / "sector-intel"
VERSION = "2.0.0"
SCHEMA = "sector-intel-derived/1"

PARAMS = {
    "min_sectors": 8,
    "comp_weights": {"4W": 0.2, "13W": 0.5, "26W": 0.3},
    "ema_variants": [4, 6, 8, 13, 26],
    "ema_default": 6,
    "ema_gap_restart_weeks": 2,
    "horizons_single": [4, 13, 26, 52],
    "mom_weeks": [4, 13],
    "accel_def": "mom4(t) - mom4(t-4)",
    "rot_buffer_x": 0.25,
    "rot_buffer_y": 0.25,
    "rot_hysteresis_weeks": [2, 3],
    "rot_default": "h2",
    "top_quartile_rule": "rank_smoothed <= ceil(n_eligible/4)",
    "liq_ema_weeks": 5,
    "liq_ts_window": 52,
    "liq_ts_min_obs": 26,
    "mf_weights": {"share_chg": 0.4, "rel_tv": 0.3, "turnover_ts_z": 0.3},
    "mf_ema_weeks": 5,
    "rank_pct": "(n-rank)/(n-1)*100, 100 = hạng 1",
    "top_n_history": 5,
    "states": {"L": "Leading (X>0,Y>0)", "W": "Weakening (X>0,Y<0)", "G": "Lagging (X<0,Y<0)", "I": "Improving (X<0,Y>0)"},
    "pl_states": {"SS": "RS mạnh + thanh khoản mạnh", "SW": "RS mạnh + thanh khoản yếu",
                  "WS": "RS yếu + thanh khoản mạnh", "WW": "RS yếu + thanh khoản yếu"},
}


def _r(x, nd=4):
    return None if x is None else round(x, nd)


def _rl(lst, nd=4):
    return [_r(x, nd) for x in lst]


def _rel_ret(rel, k):
    return [rel[t] / rel[t - k] - 1 if t >= k and rel[t] is not None and rel[t - k] is not None and rel[t - k] != 0 else None
            for t in range(len(rel))]


def _mask(series, complete):
    return [None if not complete[t] else series[t] for t in range(len(series))]


def rot_raw_state(x, y, bx, by):
    """Trạng thái thô với vùng đệm: trong vùng đệm giữ dấu trước đó của trục; chưa có dấu trước -> theo dấu hiện tại."""
    out, px, py = [], None, None
    for xv, yv in zip(x, y):
        if xv is None or yv is None:
            out.append(None); px = py = None
            continue
        if abs(xv) > bx or px is None:
            px = 1 if xv >= 0 else -1
        if abs(yv) > by or py is None:
            py = 1 if yv >= 0 else -1
        out.append({(1, 1): "L", (1, -1): "W", (-1, -1): "G", (-1, 1): "I"}[(px, py)])
    return out


def n_changes(states):
    c, prev = 0, None
    for s in states:
        if s is None:
            prev = None; continue
        if prev is not None and s != prev:
            c += 1
        prev = s
    return c


def valid_weeks(states):
    return sum(1 for s in states if s is not None)


def pearson(a, b):
    p = [(x, y) for x, y in zip(a, b) if x is not None and y is not None]
    if len(p) < 30:
        return None
    mx = sum(x for x, _ in p) / len(p); my = sum(y for _, y in p) / len(p)
    sxy = sum((x - mx) * (y - my) for x, y in p)
    sxx = sum((x - mx) ** 2 for x, _ in p); syy = sum((y - my) ** 2 for _, y in p)
    return None if sxx == 0 or syy == 0 else sxy / math.sqrt(sxx * syy)


def compute(inp):
    """inp = {weeks, complete[], keys[], rel_base100{k:[]}, rs_ret{'4','13','26'}{k:[]},
    liq_share_4w{}, turnover{}, liq_share_chg{}, rel_trading_value{}}. Trả dict kết quả (đã làm tròn)."""
    P = PARAMS
    keys, T, cpl = inp["keys"], len(inp["weeks"]), inp["complete"]
    ms = P["min_sectors"]
    msk = lambda d: {k: _mask(d[k], cpl) for k in keys}

    # --- Z cắt ngang từng kỳ (raw, không smooth)
    rel = {k: inp["rel_base100"][k] for k in keys}
    ret = {h: msk(inp["rs_ret"][str(h)]) for h in (4, 13, 26)}
    ret[52] = {k: _mask(_rel_ret(rel[k], 52), cpl) for k in keys}
    z = {h: sd.xs_zscore(ret[h], ms) for h in (4, 13, 26, 52)}

    # --- composite raw (cần đủ 3 thành phần) -> chuẩn hóa lại = rs_z_raw ; hạng raw
    comp = {k: sd.composite({"4W": z[4][k], "13W": z[13][k], "26W": z[26][k]}, P["comp_weights"]) for k in keys}
    z_raw = sd.xs_zscore(comp, ms)
    rank_raw = per_rank(comp, keys, T, ms)

    # --- EMA trên composite -> Z cắt ngang lại -> hạng từ giá trị đã smooth
    zema, rank_s = {}, {}
    for n in P["ema_variants"]:
        e = {k: sd.ema(comp[k], n) for k in keys}
        zema[n] = sd.xs_zscore(e, ms)
        rank_s[n] = per_rank(zema[n], keys, T, ms)
    D = P["ema_default"]
    S = zema[D]
    n_elig = [sum(1 for k in keys if S[k][t] is not None) for t in range(T)]
    rank_pct = {k: [None if rank_s[D][k][t] is None or n_elig[t] < 2 else (n_elig[t] - rank_s[D][k][t]) / (n_elig[t] - 1) * 100
                    for t in range(T)] for k in keys}

    # --- single-horizon Z có EMA6 (rồi Z lại)
    single = {}
    for h in P["horizons_single"]:
        e = {k: sd.ema(z[h][k], D) for k in keys}
        single[h] = sd.xs_zscore(e, ms)

    # --- momentum / acceleration của RS smoothed
    mom4 = {k: sd.momentum(S[k], 4) for k in keys}
    mom13 = {k: sd.momentum(S[k], 13) for k in keys}
    acc = {k: sd.acceleration(S[k], 4) for k in keys}

    # --- rotation: raw (z_raw, không EMA) vs smoothed; không hysteresis / h2 / h3
    bx, by = P["rot_buffer_x"], P["rot_buffer_y"]
    rot_raw_st, rot_s0, rot_h2, rot_h3, dur2, dur3 = {}, {}, {}, {}, {}, {}
    for k in keys:
        yr = sd.momentum(z_raw[k], 4)
        rot_raw_st[k] = rot_raw_state(z_raw[k], yr, bx, by)
        s0 = rot_raw_state(S[k], mom4[k], bx, by)
        rot_s0[k] = s0
        rot_h2[k], dur2[k] = sd.hysteresis_state(s0, 2)
        rot_h3[k], dur3[k] = sd.hysteresis_state(s0, 3)

    # --- leadership duration (top quartile theo hạng smooth) + top-5 lịch sử
    lead_dur, top_q = {}, {}
    for k in keys:
        out, d = [], 0
        for t in range(T):
            r = rank_s[D][k][t]
            if r is None:
                d = 0; out.append(None); continue
            if r <= math.ceil(n_elig[t] / 4):
                d += 1
            else:
                d = 0
            out.append(d)
        lead_dur[k] = out
    topn = P["top_n_history"]
    top5 = []
    for t in range(T):
        rows = sorted(((rank_s[D][k][t], k) for k in keys if rank_s[D][k][t] is not None))
        top5.append([k for _, k in rows[:topn]] if rows else None)
    last_ok = max((t for t in range(T) if top5[t]), default=None)

    # --- Price-Liquidity
    lshare = {k: sd.ema(sd.log_transform_pos(msk(inp["liq_share_4w"])[k]), P["liq_ema_weeks"]) for k in keys}
    lturn = {k: sd.ema(sd.log_transform_pos(msk(inp["turnover"])[k]), P["liq_ema_weeks"]) for k in keys}
    w, mo = P["liq_ts_window"], P["liq_ts_min_obs"]
    liq_share_z = {k: sd.ts_zscore(lshare[k], w, mo) for k in keys}
    turn_z = {k: sd.ts_zscore(lturn[k], w, mo) for k in keys}
    liq_z = {k: [None if a is None or b is None else (a + b) / 2 for a, b in zip(liq_share_z[k], turn_z[k])] for k in keys}
    pl_state, pl_div = {}, {}
    for k in keys:
        st, dv = [], []
        for x, y in zip(S[k], liq_z[k]):
            if x is None or y is None:
                st.append(None); dv.append(None)
            else:
                st.append(("S" if x >= 0 else "W") + ("S" if y >= 0 else "W")); dv.append(x - y)
        pl_state[k], pl_div[k] = st, dv

    # --- Money Flow Strength z-composite
    c_share = sd.xs_zscore(msk(inp["liq_share_chg"]), ms)
    c_rtv = sd.xs_zscore({k: sd.log_transform_pos(msk(inp["rel_trading_value"])[k]) for k in keys}, ms)
    c_turn = sd.xs_zscore(turn_z, ms)
    mw = P["mf_weights"]
    mf_comp = {k: sd.composite({"a": c_share[k], "b": c_rtv[k], "c": c_turn[k]},
                               {"a": mw["share_chg"], "b": mw["rel_tv"], "c": mw["turnover_ts_z"]}) for k in keys}
    mf_z = sd.xs_zscore({k: sd.ema(mf_comp[k], P["mf_ema_weeks"]) for k in keys}, ms)
    mf_rank = per_rank(mf_z, keys, T, ms)

    flat = lambda m: [v for k in keys for v in m[k]]
    corr = {
        "mf_components": {"share_chg~rel_tv": _r(pearson(flat(c_share), flat(c_rtv)), 3),
                          "share_chg~turnover_ts_z": _r(pearson(flat(c_share), flat(c_turn)), 3),
                          "rel_tv~turnover_ts_z": _r(pearson(flat(c_rtv), flat(c_turn)), 3)},
        "rs_z_vs_mf_z": _r(pearson(flat(S), flat(mf_z)), 3),
        "rs_z_vs_liq_z": _r(pearson(flat(S), flat(liq_z)), 3),
        "rs_z_vs_liq_share_z": _r(pearson(flat(S), flat(liq_share_z)), 3),
        "liq_share_z_vs_turnover_z": _r(pearson(flat(liq_share_z), flat(turn_z)), 3),
        "note": "Pearson gộp (ngành, tuần); thành phần trùng thông tin nếu |r| > 0.7",
    }

    # --- số đo giảm nhiễu
    def avg_abs_rank_chg(rk):
        s, c = 0, 0
        for k in keys:
            for t in range(1, T):
                a, b = rk[k][t], rk[k][t - 1]
                if a is not None and b is not None:
                    s += abs(a - b); c += 1
        return s / c if c else None

    def top5_turn(rk):
        ch, c = 0, 0
        for t in range(1, T):
            cur = {k for k in keys if rk[k][t] is not None and rk[k][t] <= topn}
            pre = {k for k in keys if rk[k][t - 1] is not None and rk[k][t - 1] <= topn}
            if len(cur) == topn and len(pre) == topn:
                ch += len(cur - pre); c += 1
        return ch / c if c else None

    def per_year(sts):
        ch = sum(n_changes(sts[k]) for k in keys); wk = sum(valid_weeks(sts[k]) for k in keys)
        return ch / wk * 52 if wk else None

    nr = {"avg_abs_rank_change_per_week": {"raw": _r(avg_abs_rank_chg(rank_raw)),
                                          **{f"ema{n}": _r(avg_abs_rank_chg(rank_s[n])) for n in P["ema_variants"]}},
          "top5_new_entries_per_week": {"raw": _r(top5_turn(rank_raw)), **{f"ema{n}": _r(top5_turn(rank_s[n])) for n in P["ema_variants"]}},
          "state_changes_per_year_per_sector": {"raw": _r(per_year(rot_raw_st), 2), "smoothed_no_hysteresis": _r(per_year(rot_s0), 2),
                                               "smoothed_h2": _r(per_year(rot_h2), 2), "smoothed_h3": _r(per_year(rot_h3), 2)},
          "note": "Chỉ đo trên tuần có số liệu hợp lệ; raw = composite chưa EMA, Y = thay đổi 4W của Z raw, cùng buffer."}

    series = {
        "rs_z4": z[4], "rs_z13": z[13], "rs_z26": z[26], "rs_z52": z[52],
        "rs_comp_raw": comp, "rs_z_raw": z_raw,
        **{f"rs_z_ema{n}": zema[n] for n in P["ema_variants"]},
        "rs_z4_ema6": single[4], "rs_z13_ema6": single[13], "rs_z26_ema6": single[26], "rs_z52_ema6": single[52],
        "rank_raw": rank_raw, **{f"rank_smoothed_ema{n}": rank_s[n] for n in P["ema_variants"] if n != D},
        "rank_smoothed": rank_s[D], "rank_pct": rank_pct,
        "mom4": mom4, "mom13": mom13, "accel": acc,
        "rot_raw": rot_raw_st, "rot_s0": rot_s0, "rot_h2": rot_h2, "rot_h3": rot_h3,
        "state_dur_h2": dur2, "state_dur_h3": dur3, "leadership_dur": lead_dur,
        "liq_share_z": liq_share_z, "liq_turn_z": turn_z, "liq_z": liq_z, "pl_state": pl_state, "pl_div": pl_div,
        "mf_comp_share_chg": c_share, "mf_comp_rel_tv": c_rtv, "mf_comp_turnover": c_turn,
        "mf_z": mf_z, "mf_rank": mf_rank,
    }
    ints = {"rank_raw", "rank_smoothed", "state_dur_h2", "state_dur_h3", "leadership_dur", "mf_rank"} | {f"rank_smoothed_ema{n}" for n in P["ema_variants"]}
    cats = {"rot_raw", "rot_s0", "rot_h2", "rot_h3", "pl_state"}
    outs = {}
    for name, m in series.items():
        outs[name] = {k: (list(m[k]) if name in ints or name in cats else _rl(m[k], 3 if name == "rank_pct" else 4)) for k in keys}
    return {"series": outs, "n_eligible": n_elig, "top5_by_week": top5,
            "current_leaders": {"week_index": last_ok, "sectors": top5[last_ok] if last_ok is not None else None,
                                "note": "Chỉ để hiển thị; backtest phải dùng top5_by_week (leader tại đúng tuần đó)."},
            "noise_reduction": nr, "correlations": corr}


def per_rank(by_key, keys, T, ms):
    """Hạng (1 = cao nhất, đồng hạng lấy hạng nhỏ) mỗi tuần; null nếu < min_sectors ngành có giá trị."""
    out = {k: [None] * T for k in keys}
    for t in range(T):
        vals = {k: by_key[k][t] for k in keys if by_key[k][t] is not None}
        if len(vals) < ms:
            continue
        rk = sd.xs_rank(vals)
        for k, r in rk.items():
            out[k][t] = r
    return out


def load_input(path):
    d = json.load(open(path, encoding="utf-8"))
    s = d["series"]
    return d, {
        "weeks": d["weeks"], "complete": [bool(m["complete"]) for m in d["weeks_meta"]],
        "keys": [x["key"] for x in d["sectors"]], "rel_base100": s["rel_base100"], "rs_ret": s["rs_ret"],
        "liq_share_4w": s["liq_share_4w"], "turnover": s["turnover"], "liq_share_chg": s["liq_share_chg"],
        "rel_trading_value": s["rel_trading_value"],
    }


def write_atomic(path, text):
    tmp = Path(str(path) + ".tmp")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)


def main(argv=None):
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--input", default=str(SI / "sector-intel.json"))
    ap.add_argument("--out", default=str(SI))
    a = ap.parse_args(argv)
    d, inp = load_input(a.input)
    res = compute(inp)
    out = {"schema": SCHEMA, "generated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
           "methodology_version": VERSION, "source_generated": d.get("generated"), "params": PARAMS,
           "weeks": d["weeks"], "last_complete_week": d.get("last_complete_week"),
           "sectors": [{"key": x["key"], "label": x["label"]} for x in d["sectors"]],
           "provisional_note": "Tuần chưa hoàn thành = null ở mọi chuỗi. Mọi mảng dài = số tuần.", **res}
    txt = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    od = Path(a.out)
    write_atomic(od / "derived.json", txt)
    write_atomic(od / "derived.js", "window.SECTOR_INTEL_DERIVED=" + txt + ";\n")
    print(f"derived.json {len(txt)/1e6:.2f} MB")
    print(json.dumps(res["noise_reduction"], ensure_ascii=False, indent=1))
    print(json.dumps(res["correlations"], ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
