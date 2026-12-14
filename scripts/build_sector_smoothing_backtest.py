#!/usr/bin/env python3
"""Backtest phuong phap lam muot / chuan hoa xep hang Relative Strength nganh (Sector Intelligence, SPEC2).

Doc  : data/sector-intel/sector-intel.json (series.rs_ret, index_ew, index_seg, benchmark_index) + weekly-stocks.json (metadata)
Ghi  : data/sector-intel/smoothing-backtest.json|js  (window.SECTOR_INTEL_SMB)
Chay : python scripts/build_sector_smoothing_backtest.py [--no-write]

Nguyen tac: tin hieu chi dung thong tin <= t (EMA/SMA/median trailing, Z cat ngang cung tuan); vao lenh som nhat
cuoi tuan t+1; loi suat forward tinh tu cuoi t+1 den cuoi t+1+h; null khong bao gio thanh 0.
"""
import argparse
import importlib.util
import json
import math
import os
import random
import statistics
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "sector-intel"
sys.path.insert(0, str(Path(__file__).resolve().parent))


def _load(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).resolve().parent / f"{name}.py")
    m = importlib.util.module_from_spec(spec)
    sys.modules[name] = m
    spec.loader.exec_module(m)
    return m


bsi = _load("build_sector_intel")      # spearman, hac_t, block_bootstrap_ci, avg_ranks (khong sua file nay)
sid = _load("si_derived")              # ema, sma, rolling_median, xs_zscore, xs_robust_z, composite

PARAMS = {
    "min_sectors": 8,
    "exec_lag_weeks": 1,
    "horizons": [4, 13, 26],
    "cost_bps_per_side": 40,           # 25 phi + 15 truot gia (cung build_sector_intel)
    "composite_weights": {"4": 0.2, "13": 0.5, "26": 0.3},
    "oos_fraction": 0.4,
    "bootstrap_block_min": 4,
    "bootstrap_n": 1000,
    "bootstrap_seed": 7,
    "wf_min_train_weeks": 104,
    "wf_refit_weeks": 13,
    "wf_selection_horizon": 13,
    "persistence_quantile": 0.25,
    "lag_cap_weeks": 13,
    "lag_confirm_weeks": 4,
    "roll_weeks": 26,
    "rep_configs": ["comp_raw", "comp_ema6", "comp_ema13", "z13"],
    "default_config": "comp_ema6",
}

isnum = bsi.isnum
mean = bsi.mean


def r4(x, nd=4):
    return round(x, nd) if isnum(x) else None


def rl(xs, nd=4):
    return [r4(x, nd) for x in xs]


# ------------------------------------------------------------------ cau hinh
def config_list():
    cfgs = []

    def add(cid, label, family, base, smooth, n=None):
        cfgs.append({"id": cid, "label": label, "family": family, "base": base, "smooth": smooth, "n": n})

    for h in (4, 13, 26):
        add(f"z{h}", f"Z {h}W (đơn kỳ, thô)", "single", f"z{h}", "raw")
    smooths = [("sma", 4), ("sma", 8), ("sma", 13), ("ema", 4), ("ema", 6), ("ema", 8), ("ema", 13), ("ema", 26),
               ("med", 4), ("med", 8)]
    for pref, base, fam, name in (("rs13", "z13", "rs13", "RS 13W"), ("comp", "comp", "composite", "Đa kỳ 0.2/0.5/0.3")):
        if pref == "comp":
            add("comp_raw", f"{name} thô", fam, base, "raw")
        for kind, n in smooths:
            lab = {"sma": "SMA", "ema": "EMA", "med": "Trung vị"}[kind]
            add(f"{pref}_{kind}{n}", f"{name} · {lab} {n}W", fam, base, kind, n)
    add("rob_comp", "Đa kỳ Robust Z (thô)", "robust", "robcomp", "raw")
    add("rob_comp_ema6", "Đa kỳ Robust Z · EMA 6W", "robust", "robcomp", "ema", 6)
    return cfgs


REF_OF = {"single": "z13", "rs13": "z13", "composite": "comp_raw", "robust": "comp_raw"}


def smooth_series(series, kind, n):
    if kind == "raw":
        return list(series)
    if kind == "sma":
        return sid.sma(series, n)
    if kind == "med":
        return sid.rolling_median(series, n)
    if kind == "ema":
        out = sid.ema(series, n, 2)
        # burn-in: can >= n quan sat ke tu luc (khoi dong lai) moi cho gia tri; khong dung gia tri sai khi it du lieu
        cnt, gap = 0, 0
        res = []
        for x, o in zip(series, out):
            if not isnum(x):
                gap += 1
                res.append(None)
                continue
            if cnt == 0 or gap > 2:
                cnt = 0
            cnt += 1
            gap = 0
            res.append(o if cnt >= n else None)
        return res
    raise ValueError(kind)


# ------------------------------------------------------------------ du lieu
class Data:
    def __init__(self, si, meta=None):
        S = si["series"]
        self.weeks = [w if isinstance(w, str) else w["id"] for w in si["weeks"]]
        self.W = len(self.weeks)
        self.Lc = self.weeks.index(si["last_complete_week"])
        self.keys = [s["key"] for s in si["sectors"]]
        self.labels = {s["key"]: s.get("label") for s in si["sectors"]}
        self.idx = S["index_ew"]
        self.seg = S["index_seg"]
        self.bench = S["benchmark_index"]
        self.rs = {h: S["rs_ret"][str(h)] for h in (4, 13, 26)}
        self.meta = meta or {}
        self.source_generated = si.get("source_generated") or si.get("generated")

    def fwd(self, k, t, h, lag=1, rel=True):
        """Loi suat tu cuoi tuan t+lag den t+lag+h (tuong doi so voi VN-Index hoac tuyet doi). None neu thieu."""
        s, e = t + lag, t + lag + h
        if s < 0 or e > self.Lc:
            return None
        sg = self.seg[k]
        if sg[s] is None or sg[e] is None or sg[s] != sg[e]:
            return None
        a, b = self.idx[k][e], self.idx[k][s]
        if not (isnum(a) and isnum(b)) or b <= 0:
            return None
        if not rel:
            return a / b - 1
        c, d = self.bench[e], self.bench[s]
        if not (isnum(c) and isnum(d)) or d <= 0:
            return None
        return (a / b) / (c / d) - 1


def build_scores(D, cfgs, min_sectors):
    """score[cid][k] = list theo tuan (None neu thieu). Chi dung thong tin <= t."""
    L = D.W
    rs = {h: {k: [D.rs[h][k][t] if t <= D.Lc else None for t in range(L)] for k in D.keys} for h in D.rs}
    xz = {h: sid.xs_zscore(rs[h], min_sectors) for h in rs}
    rz = {h: sid.xs_robust_z(rs[h], min_sectors) for h in rs}
    wts = {f"{h}W": w for h, w in ((int(k), v) for k, v in PARAMS["composite_weights"].items())}
    comp, rcomp = {}, {}
    for k in D.keys:
        comp[k] = sid.composite({f"{h}W": xz[h][k] for h in (4, 13, 26)}, wts)
        rcomp[k] = sid.composite({f"{h}W": rz[h][k] for h in (4, 13, 26)}, wts)
    bases = {"z4": xz[4], "z13": xz[13], "z26": xz[26], "comp": comp, "robcomp": rcomp}
    out = {}
    for c in cfgs:
        b = bases[c["base"]]
        out[c["id"]] = {k: smooth_series(b[k], c["smooth"], c["n"]) for k in D.keys}
    return out


# ------------------------------------------------------------------ thong ke tren 1 cau hinh
def quint_groups(sc_by_k, ks):
    order = sorted(ks, key=lambda k: -sc_by_k[k])
    n = len(order)
    b = [n * j // 5 for j in range(6)]
    return order[b[0]:b[1]], order[b[4]:b[5]], order


def per_week(D, score, min_sectors, t_list):
    """Voi moi tuan t trong t_list: ic[h], spread[h], ic_abs[13], groups h=1 de tinh turnover/chuoi tuan."""
    res = {"valid": {}, "ic": {h: {} for h in (1, 4, 13, 26)}, "ic_abs": {h: {} for h in (4, 13, 26)},
           "spread": {h: {} for h in (1, 4, 13, 26)}, "top_ret1": {}, "bot_ret1": {}, "grp1": {}}
    for t in t_list:
        sc = {k: score[k][t] for k in D.keys if isnum(score[k][t])}
        if len(sc) < min_sectors:
            continue
        res["valid"][t] = sc
        for h in (1, 4, 13, 26):
            f = {k: D.fwd(k, t, h, PARAMS["exec_lag_weeks"], True) for k in sc}
            ks = [k for k in sc if isnum(f[k])]
            if len(ks) < min_sectors:
                continue
            top, bot, _ = quint_groups(sc, ks)
            res["spread"][h][t] = mean([f[k] for k in top]) - mean([f[k] for k in bot])
            res["ic"][h][t] = bsi.spearman([sc[k] for k in ks], [f[k] for k in ks])
            if h == 1:
                res["top_ret1"][t] = mean([f[k] for k in top])
                res["bot_ret1"][t] = mean([f[k] for k in bot])
                res["grp1"][t] = (set(top), set(bot))
            if h in (4, 13, 26):
                fa = {k: D.fwd(k, t, h, PARAMS["exec_lag_weeks"], False) for k in ks}
                ka = [k for k in ks if isnum(fa[k])]
                if len(ka) >= min_sectors:
                    res["ic_abs"][h][t] = bsi.spearman([sc[k] for k in ka], [fa[k] for k in ka])
    return res


def series_in_order(dct, ts):
    return [dct[t] for t in ts if t in dct and isnum(dct[t])]


def hac_stats(xs, h, block_min, nboot, seed):
    x = [v for v in xs if isnum(v)]
    lag = max(4, h)
    m = mean(x)
    return {"mean": r4(m), "t_hac": r4(bsi.hac_t(x, lag), 2), "n": len(x),
            "ci95": [r4(v) for v in bsi.block_bootstrap_ci(x, max(block_min, h), nboot, seed)]
            if len(x) >= 12 else None}


def weekly_net(D, pw, t_list, cost_side):
    """Chuoi tuan h=1 (long top quintile / short bottom): gross, cost, net, turnover top/bottom. Khoa theo tuan tin hieu t."""
    gross, cost, tt, bt, net = {}, {}, {}, {}, {}
    prev = None
    for t in t_list:
        if t not in pw["grp1"] or t not in pw["spread"][1]:
            prev = None
            continue
        top, bot = pw["grp1"][t]
        gross[t] = pw["spread"][1][t]
        if prev is not None and prev[0] == t - 1:
            a = 1 - len(top & prev[1]) / len(top)
            b = 1 - len(bot & prev[2]) / len(bot)
            tt[t], bt[t] = a, b
            cost[t] = 2 * cost_side * (a + b)
            net[t] = gross[t] - cost[t]
        prev = (t, top, bot)
    return gross, cost, net, tt, bt


def compound_dd(xs):
    w, pk, mdd = 1.0, 1.0, 0.0
    for x in xs:
        if isnum(x):
            w *= 1 + x
            pk = max(pk, w)
            mdd = min(mdd, w / pk - 1)
    return mdd


def rank_turnover(valid):
    ts = sorted(valid)
    vals = []
    prev = None
    for t in ts:
        sc = valid[t]
        order = sorted(sc, key=lambda k: -sc[k])
        n = len(order)
        pr = {k: i / (n - 1) for i, k in enumerate(order)}
        if prev is not None and prev[0] == t - 1:
            common = [k for k in pr if k in prev[1]]
            if len(common) >= 4:
                vals.append(sum(abs(pr[k] - prev[1][k]) for k in common) / len(common))
        prev = (t, pr)
    return mean(vals)


def top_q_sets(valid, q):
    out = {}
    for t, sc in valid.items():
        n = len(sc)
        m = max(1, int(n * q))
        order = sorted(sc, key=lambda k: -sc[k])
        out[t] = set(order[:m])
    return out


def persistence_weeks(topq, keys):
    """Do dai trung binh (tuan) cua cac dot lien tuc mot nganh nam trong top quartile."""
    spells = []
    for k in keys:
        run = 0
        last_t = None
        for t in sorted(topq):
            inn = k in topq[t]
            if last_t is not None and t != last_t + 1:
                if run:
                    spells.append(run)
                run = 0
            if inn:
                run += 1
            else:
                if run:
                    spells.append(run)
                run = 0
            last_t = t
        if run:
            spells.append(run)
    return mean(spells)


def detection_lags(ref_top, cfg_top, keys, cap, confirm):
    """Do tre phat hien dao chieu so voi cau hinh tham chieu (raw): su kien vao/ra top quartile cua raw da xac nhan
    >= `confirm` tuan; do tre = so tuan den khi cau hinh cung o trang thai do (>=0; 0 neu da dung; cap neu khong thay)."""
    ts = sorted(ref_top)
    tset = set(ts)
    res = {"entry": [], "exit": []}
    for k in keys:
        for t in ts:
            if t - 1 not in tset or any((t + j) not in tset for j in range(confirm)):
                continue
            in_t = k in ref_top[t]
            in_p = k in ref_top[t - 1]
            if in_t == in_p:
                continue
            kind = "entry" if in_t else "exit"
            # xac nhan: raw giu trang thai moi >= confirm tuan
            if any((k in ref_top[t + j]) != in_t for j in range(confirm)):
                continue
            lag = cap
            found = False
            for d in range(0, cap + 1):
                if (t + d) not in cfg_top:
                    break
                if (k in cfg_top[t + d]) == in_t:
                    lag, found = d, True
                    break
            res[kind].append((lag, found))
    out = {}
    for kind, v in res.items():
        out[kind] = {"n_events": len(v), "mean_lag": r4(mean([x[0] for x in v]), 2),
                     "share_not_detected": r4(sum(1 for x in v if not x[1]) / len(v), 3) if v else None}
    allv = res["entry"] + res["exit"]
    out["all"] = {"n_events": len(allv), "mean_lag": r4(mean([x[0] for x in allv]), 2),
                  "share_not_detected": r4(sum(1 for x in allv if not x[1]) / len(allv), 3) if allv else None}
    return out


# ------------------------------------------------------------------ chay
def run(si, meta=None, params=None):
    P = dict(PARAMS)
    if params:
        P.update(params)
    D = Data(si, meta)
    cfgs = config_list()
    cid_all = [c["id"] for c in cfgs]
    scores = build_scores(D, cfgs, P["min_sectors"])
    cost_side = P["cost_bps_per_side"] / 1e4

    # mau chung: tuan dau tien ma MOI cau hinh deu co >= min_sectors diem
    firsts = []
    for c in cid_all:
        f = next((t for t in range(D.Lc + 1)
                  if sum(1 for k in D.keys if isnum(scores[c][k][t])) >= P["min_sectors"]), None)
        firsts.append(f)
    t0 = max(f for f in firsts if f is not None)
    t_all = list(range(t0, D.Lc + 1))

    PW = {c: per_week(D, scores[c], P["min_sectors"], t_all) for c in cid_all}

    # tuan tin hieu co ket qua h=13 (da thuc hien xong) de chia IS/OOS theo thoi gian
    t13 = [t for t in t_all if t in PW["comp_raw"]["ic"][13]]
    split_i = int(len(t13) * (1 - P["oos_fraction"]))
    t_split = t13[split_i]
    IS = set(t for t in t_all if t < t_split)
    OOS = set(t for t in t_all if t >= t_split)

    # so cau hinh cho hieu chinh da kiem dinh (Bonferroni 2 phia, 5%)
    m_cfg = len(cid_all)
    z_adj = statistics.NormalDist().inv_cdf(1 - 0.05 / (2 * m_cfg))

    tops = {c: top_q_sets(PW[c]["valid"], P["persistence_quantile"]) for c in cid_all}
    NW = {c: weekly_net(D, PW[c], t_all, cost_side) for c in cid_all}

    summary = []
    for c in cfgs:
        cid = c["id"]
        pw = PW[cid]
        row = {"id": cid, "label": c["label"], "family": c["family"], "smooth": c["smooth"], "n": c["n"]}
        for h in P["horizons"]:
            ts = [t for t in t_all if t in pw["ic"][h]]
            ic = hac_stats([pw["ic"][h][t] for t in ts], h, P["bootstrap_block_min"], P["bootstrap_n"], P["bootstrap_seed"])
            sp = hac_stats([pw["spread"][h][t] for t in ts], h, P["bootstrap_block_min"], P["bootstrap_n"], P["bootstrap_seed"])
            ia = [pw["ic_abs"][h][t] for t in ts if t in pw["ic_abs"][h]]
            sps = [pw["spread"][h][t] for t in ts]
            row[f"h{h}"] = {
                "ic": ic, "ic_abs_mean": r4(mean(ia)),
                "spread": sp, "win_rate": r4(sum(1 for v in sps if v > 0) / len(sps), 3) if sps else None,
                "ic_is": r4(mean([pw["ic"][h][t] for t in ts if t in IS])),
                "ic_oos": r4(mean([pw["ic"][h][t] for t in ts if t in OOS])),
                "spread_is": r4(mean([pw["spread"][h][t] for t in ts if t in IS])),
                "spread_oos": r4(mean([pw["spread"][h][t] for t in ts if t in OOS])),
                "ic_oos_t": r4(bsi.hac_t([pw["ic"][h][t] for t in ts if t in OOS], max(4, h)), 2),
            }
        gross, cost, net, tt, bt = NW[cid]
        g_ts = sorted(net)
        wk = {
            "gross_mean_weekly": r4(mean([gross[t] for t in g_ts]), 5),
            "net_mean_weekly": r4(mean([net[t] for t in g_ts]), 5),
            "gross_annual": r4(mean([gross[t] for t in g_ts]) * 52, 4),
            "net_annual": r4(mean([net[t] for t in g_ts]) * 52, 4),
            "net_t_hac": r4(bsi.hac_t([net[t] for t in g_ts], 4), 2),
            "net_win_rate": r4(sum(1 for t in g_ts if net[t] > 0) / len(g_ts), 3) if g_ts else None,
            "mdd_gross": r4(compound_dd([gross[t] for t in sorted(gross)]), 4),
            "mdd_net": r4(compound_dd([net[t] for t in g_ts]), 4),
            "cost_drag_annual": r4(mean([cost[t] for t in g_ts]) * 52, 4),
            "n_weeks": len(g_ts),
        }
        row["weekly"] = wk
        row["portfolio_turnover"] = {"top": r4(mean(list(tt.values())), 3), "bottom": r4(mean(list(bt.values())), 3),
                                     "mean": r4(mean([(tt[t] + bt[t]) / 2 for t in tt]), 3)}
        row["rank_turnover"] = r4(rank_turnover(PW[cid]["valid"]), 4)
        row["persistence_weeks"] = r4(persistence_weeks(tops[cid], D.keys), 2)
        summary.append(row)

    # do tre phat hien (can tops cua raw cung ho)
    for row, c in zip(summary, cfgs):
        ref = REF_OF[c["family"]]
        if c["id"] == ref:
            row["detection_lag"] = {"reference": True, "all": {"n_events": None, "mean_lag": 0.0, "share_not_detected": 0.0}}
        else:
            lg = detection_lags(tops[ref], tops[c["id"]], D.keys, P["lag_cap_weeks"], P["lag_confirm_weeks"])
            lg["reference"] = ref
            row["detection_lag"] = lg

    # so sanh cap voi raw cung ho (HAC t cua chenh lech)
    byid = {r["id"]: r for r in summary}
    for row, c in zip(summary, cfgs):
        ref = REF_OF[c["family"]]
        if c["id"] == ref:
            row["vs_raw"] = None
            continue
        ts = [t for t in t_all if t in PW[c["id"]]["ic"][13] and t in PW[ref]["ic"][13]]
        d_ic = [PW[c["id"]]["ic"][13][t] - PW[ref]["ic"][13][t] for t in ts]
        nw_c, nw_r = NW[c["id"]][2], NW[ref][2]
        tn = [t for t in sorted(nw_c) if t in nw_r]
        d_net = [nw_c[t] - nw_r[t] for t in tn]
        row["vs_raw"] = {"ref": ref, "d_ic13_mean": r4(mean(d_ic)), "d_ic13_t_hac": r4(bsi.hac_t(d_ic, 13), 2),
                         "d_net_weekly_mean": r4(mean(d_net), 5), "d_net_t_hac": r4(bsi.hac_t(d_net, 4), 2)}

    # ----- walk-forward
    wf = walk_forward(D, cfgs, PW, NW, t_all, P, cost_side)

    # ----- chuoi dai dien
    rep = {}
    G = D.W
    for cid in P["rep_configs"]:
        gross, cost, net, tt, bt = NW[cid]
        pw = PW[cid]

        def place(dct):
            arr = [None] * G
            for t, v in dct.items():
                e = t + P["exec_lag_weeks"] + 1
                if e < G and isnum(v):
                    arr[e] = v
            return arr

        g, n_, top, bot = place(gross), place(net), place(pw["top_ret1"]), place(pw["bot_ret1"])
        tw = place({t: (tt[t] + bt[t]) / 2 for t in tt})
        ic1 = place(pw["ic"][1])

        def cum(xs):
            w, out = 1.0, [None] * G
            for i, x in enumerate(xs):
                if isnum(x):
                    w *= 1 + x
                    out[i] = w - 1
            return out

        def dd(xs):
            w, pk, out = 1.0, 1.0, [None] * G
            for i, x in enumerate(xs):
                if isnum(x):
                    w *= 1 + x
                    pk = max(pk, w)
                    out[i] = w / pk - 1
            return out

        def roll(xs, n, fn):
            out = [None] * G
            for i in range(n - 1, G):
                w = xs[i - n + 1:i + 1]
                if all(isnum(x) for x in w):
                    out[i] = fn(w)
            return out

        rn = P["roll_weeks"]
        rep[cid] = {
            "label": next(c["label"] for c in cfgs if c["id"] == cid),
            "cum_top": rl(cum(top)), "cum_bottom": rl(cum(bot)),
            "cum_spread_gross": rl(cum(g)), "cum_spread_net": rl(cum(n_)),
            "ic_roll_26": rl(roll(ic1, rn, mean)),
            "spread_roll_26": rl(roll(g, rn, mean), 5),
            "win_rate_roll_26": rl(roll(g, rn, lambda w: sum(1 for x in w if x > 0) / len(w)), 3),
            "turnover_roll_26": rl(roll(tw, rn, mean), 3),
            "drawdown_gross": rl(dd(g)), "drawdown_net": rl(dd(n_)),
        }

    conclusion = build_conclusion(summary, wf, P, z_adj, m_cfg, D.weeks[t_split])
    return {
        "schema": "sector-intel-smoothing-backtest/1",
        "generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source_generated": D.source_generated,
        "methodology_version": "2.0",
        "params": {**{k: v for k, v in P.items()}, "z_bonferroni": round(z_adj, 3), "n_configs": m_cfg},
        "weeks": D.weeks,
        "sectors": [{"key": k, "label": D.labels[k]} for k in D.keys],
        "sample": {"first_signal_week": D.weeks[t0], "last_signal_week_h1": D.weeks[D.Lc - 2],
                   "last_complete_week": D.weeks[D.Lc], "n_signal_weeks": len(t_all),
                   "oos_start_week": D.weeks[t_split], "n_sectors_max": len(D.keys)},
        "configs": [{k: c[k] for k in ("id", "label", "family", "smooth", "n")} for c in cfgs],
        "summary": summary,
        "walk_forward": wf,
        "representative": {"configs": P["rep_configs"], "weeks": D.weeks, "series": rep,
                           "note": "Chuỗi dóng theo tuần THỰC HIỆN e = t+2 (lợi suất h=1 kiếm được từ cuối t+1 đến cuối t+2); "
                                   "cum_top/cum_bottom = nhân gộp lợi suất tương đối so với VN-Index của nhóm quintile đầu/cuối."},
        "conclusion": conclusion,
        "limitations": LIMITATIONS,
    }


def walk_forward(D, cfgs, PW, NW, t_all, P, cost_side):
    """Chon cau hinh theo IC13 trung binh trong cua so MO RONG chi gom cac tuan da hien thuc hoa (s+1+13 <= t),
    tai lap moi wf_refit_weeks tuan; danh gia OOS tren tuan ke tiep (h=1, vao lenh t+1)."""
    ids = [c["id"] for c in cfgs]
    sel_h = P["wf_selection_horizon"]
    realize = P["exec_lag_weeks"] + sel_h
    chosen, cur = {}, None
    history = []
    start = None
    for t in t_all:
        train = [s for s in t_all if s + realize <= t and s in PW["comp_raw"]["ic"][sel_h]]
        if len(train) < P["wf_min_train_weeks"]:
            continue
        if start is None:
            start = t
        if cur is None or (t - start) % P["wf_refit_weeks"] == 0:
            best, bv = None, None
            for cid in ids:
                v = mean([PW[cid]["ic"][sel_h][s] for s in train if s in PW[cid]["ic"][sel_h]])
                if isnum(v) and (bv is None or v > bv):
                    best, bv = cid, v
            if best != cur:
                history.append({"week": D.weeks[t], "config": best, "train_ic13": r4(bv), "n_train": len(train)})
            cur = best
        chosen[t] = cur
    ts = sorted(chosen)
    # chuoi tuan cua WF (chuoi tuan theo cau hinh duoc chon tai moi t; turnover so voi nhom tuan truoc)
    gross, net, ic13 = {}, {}, {}
    prev = None
    for t in ts:
        c = chosen[t]
        pw = PW[c]
        if t not in pw["grp1"]:
            prev = None
            continue
        top, bot = pw["grp1"][t]
        gross[t] = pw["spread"][1][t]
        if prev is not None and prev[0] == t - 1:
            a = 1 - len(top & prev[1]) / len(top)
            b = 1 - len(bot & prev[2]) / len(bot)
            net[t] = gross[t] - 2 * cost_side * (a + b)
        prev = (t, top, bot)
        if t in pw["ic"][13]:
            ic13[t] = pw["ic"][13][t]
    nt = sorted(net)

    def line(cid):
        g, n_ = NW[cid][0], NW[cid][2]
        common = [t for t in nt if t in n_]
        ic = [PW[cid]["ic"][13][t] for t in sorted(ic13) if t in PW[cid]["ic"][13]]
        return {"id": cid, "net_mean_weekly": r4(mean([n_[t] for t in common]), 5),
                "net_annual": r4(mean([n_[t] for t in common]) * 52, 4),
                "net_t_hac": r4(bsi.hac_t([n_[t] for t in common], 4), 2),
                "gross_mean_weekly": r4(mean([g[t] for t in nt if t in g]), 5),
                "ic13_mean": r4(mean(ic)), "ic13_t_hac": r4(bsi.hac_t(ic, 13), 2),
                "n_weeks": len(common)}

    wf_line = {"id": "walk_forward", "net_mean_weekly": r4(mean([net[t] for t in nt]), 5),
               "net_annual": r4(mean([net[t] for t in nt]) * 52, 4),
               "net_t_hac": r4(bsi.hac_t([net[t] for t in nt], 4), 2),
               "gross_mean_weekly": r4(mean([gross[t] for t in nt]), 5),
               "ic13_mean": r4(mean(list(ic13.values()))), "ic13_t_hac": r4(bsi.hac_t([ic13[t] for t in sorted(ic13)], 13), 2),
               "n_weeks": len(nt)}
    cnt = Counter(chosen.values())
    return {
        "selection": f"IC Spearman {sel_h}W trung bình trên cửa sổ mở rộng, chỉ gồm tuần đã thực hiện xong; tái chọn mỗi "
                     f"{P['wf_refit_weeks']} tuần; tối thiểu {P['wf_min_train_weeks']} tuần huấn luyện; đánh giá tuần kế tiếp (vào lệnh t+1).",
        "first_eval_week": D.weeks[ts[0]] if ts else None, "n_eval_weeks": len(ts),
        "chosen_counts": {k: v for k, v in cnt.most_common()},
        "n_switches": max(0, len(history) - 1),
        "history": history,
        "results": [wf_line] + [line(c) for c in P["rep_configs"]],
        "note": "Mọi cấu hình so sánh trên đúng cùng các tuần đánh giá OOS của walk-forward.",
    }


LIMITATIONS = [
    "Chỉ ~28 ngành (tối đa), nhiều tuần có ít ngành hơn: mỗi tuần chỉ có ~5-6 ngành mỗi quintile, IC/spread rất nhiễu.",
    "Lợi suất forward 4/13/26 tuần chồng lấn mạnh: dùng t-stat Newey-West (lag max(4,h)) và block bootstrap; số quan sát độc lập hiệu dụng nhỏ hơn nhiều n.",
    "Hiệu chỉnh đa kiểm định (Bonferroni theo số cấu hình) làm ngưỡng t cao; không cấu hình nào được chọn chỉ vì đẹp trong mẫu.",
    "Chỉ số ngành = rổ cổ phiếu hiện tại (survivorship), giá điều chỉnh (adClose, gồm điều chỉnh cổ tức/chia tách của nguồn, không phải price return thuần), free-float không point-in-time; chi phí 40 bps/chiều là giả định, bỏ qua thanh khoản/biên độ ngành (không giao dịch trực tiếp được 'chỉ số ngành').",
    "Spread top-bottom là long-short lý thuyết giữa các chỉ số ngành; nhà đầu tư thực tế khó bán khống ngành.",
    "Độ trễ phát hiện đo so với chính raw (không phải 'đỉnh/đáy thật'): trễ thấp không đồng nghĩa dự báo đúng.",
    "Một chế độ thị trường (2018-2026, vài chu kỳ) — kết quả có thể không bền sang chế độ khác.",
]


def build_conclusion(summary, wf, P, z_adj, m_cfg, oos_start):
    by = {r["id"]: r for r in summary}
    d = by[P["default_config"]]
    raw = by["comp_raw"]
    # ung vien co edge thong ke: IC13 t_hac >= nguong hieu chinh va IC OOS duong
    edge = [r["id"] for r in summary
            if isnum(r["h13"]["ic"]["t_hac"]) and r["h13"]["ic"]["t_hac"] >= z_adj
            and isnum(r["h13"]["ic_oos"]) and r["h13"]["ic_oos"] > 0]
    nominal = [r["id"] for r in summary if isnum(r["h13"]["ic"]["t_hac"]) and r["h13"]["ic"]["t_hac"] >= 1.96]
    d_turn = (1 - d["rank_turnover"] / raw["rank_turnover"]) if raw["rank_turnover"] else None
    d_pt = (1 - d["portfolio_turnover"]["mean"] / raw["portfolio_turnover"]["mean"]) if raw["portfolio_turnover"]["mean"] else None
    vs = d.get("vs_raw") or {}
    wfr = {r["id"]: r for r in wf["results"]}
    return {
        "default_config": P["default_config"],
        "default_status": "provisional",
        "edge_found": bool(edge),
        "edge_configs": edge,
        "nominal_significant_ic13_configs": nominal,
        "bonferroni_t_threshold": round(z_adj, 2),
        "n_configs_tested": m_cfg,
        "default_vs_raw": {
            "rank_turnover_reduction": r4(d_turn, 3), "portfolio_turnover_reduction": r4(d_pt, 3),
            "persistence_weeks": [raw["persistence_weeks"], d["persistence_weeks"]],
            "detection_lag_weeks": d["detection_lag"]["all"]["mean_lag"],
            "d_ic13": vs.get("d_ic13_mean"), "d_ic13_t_hac": vs.get("d_ic13_t_hac"),
            "d_net_weekly": vs.get("d_net_weekly_mean"), "d_net_t_hac": vs.get("d_net_t_hac"),
        },
        "walk_forward_vs_default": {"walk_forward": wfr["walk_forward"], "default": wfr.get(P["default_config"]),
                                    "raw": wfr.get("comp_raw")},
        "oos_start_week": oos_start,
    }


# ------------------------------------------------------------------ IO
def write_outputs(out, outdir=DATA):
    outdir = Path(outdir)
    outdir.mkdir(parents=True, exist_ok=True)
    txt = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    for name, body in (("smoothing-backtest.json", txt), ("smoothing-backtest.js", f"window.SECTOR_INTEL_SMB={txt};\n")):
        tmp = outdir / (name + ".tmp")
        tmp.write_text(body, encoding="utf-8")
        os.replace(tmp, outdir / name)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-write", action="store_true")
    ap.add_argument("--input", default=str(DATA / "sector-intel.json"))
    ap.add_argument("--out-dir", default=str(DATA))
    a = ap.parse_args()
    si = json.loads(Path(a.input).read_text(encoding="utf-8"))
    ws = json.loads((DATA / "weekly-stocks.json").read_text(encoding="utf-8"))
    meta = {"weekly_stocks_generated": ws.get("generated"), "n_stocks": len(ws.get("stocks", {}))}
    out = run(si, meta)
    out["source"] = {"sector_intel": "data/sector-intel/sector-intel.json", "weekly_stocks": "data/sector-intel/weekly-stocks.json",
                     "weekly_stocks_generated": meta["weekly_stocks_generated"],
                     "price_source": "Widata (giá điều chỉnh adClose theo tuần, không phải price return thuần), benchmark VN-Index (chỉ số giá)"}
    if not a.no_write:
        write_outputs(out, a.out_dir)
    print(json.dumps(out["conclusion"], ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
