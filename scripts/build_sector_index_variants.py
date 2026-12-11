# -*- coding: utf-8 -*-
"""Biến thể chỉ số ngành theo tuần (EW, MCW, FF-MCW, capped FF 20/25/30%) + liquidity eligibility.

Đầu vào : data/sector-intel/weekly-stocks.json, data/sector-intel/free-float.json
Đầu ra  : data/sector-intel/index-variants.json và index-variants.js (window.SI_INDEXVAR=)

Quy ước (không look-ahead):
- Return tuần t của mã = adc[t]/adc[t-1]-1 (giá điều chỉnh). Thiếu giá t hoặc t-1 -> mã không tham gia tuần t.
- Trọng số và điều kiện thanh khoản của return tuần t chỉ dùng thông tin <= t-1 (mcap[t-1], ADTV/phiên/giá 13 tuần t-13..t-1).
- Free-float = mcap[t-1] x ffp (ffp là snapshot hiện tại, KHÔNG point-in-time).
- Cap lặp (redistribute). Nếu n*cap < 1 thì không khả thi -> cap = 1/n (tức EW) và cờ cap_infeasible.
- Thiếu = null, không điền 0, không nội suy. Tuần chưa hoàn thành -> null.
- Mỗi mã chỉ thuộc primary_sector (không double count).
"""
import json
import math
import os
import sys
import time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC = os.path.join(ROOT, "data", "sector-intel", "weekly-stocks.json")
FF = os.path.join(ROOT, "data", "sector-intel", "free-float.json")
OUT = os.path.join(ROOT, "data", "sector-intel", "index-variants.json")
OUT_JS = os.path.join(ROOT, "data", "sector-intel", "index-variants.js")

CFG = {
    "adtv_threshold_bn": 0.2,            # mặc định (tỷ VND)
    "adtv_variants_bn": [0.1, 0.2, 0.5, 1.0],
    "liq_window": 13,                    # tuần trailing t-13..t-1
    "min_history_weeks": 13,
    "min_trade_ratio": 0.8,              # sessions_traded / days
    "max_stale_week_ratio": 0.5,         # tỷ lệ tuần giá không đổi
    "caps": [0.20, 0.25, 0.30],
    "primary_index": "cap25",
    "mcap_carry_weeks": 4,
    "bn": 1e9,
}
EPS = 1e-12


def isnum(x):
    return x is not None and not (isinstance(x, float) and math.isnan(x))


def _mcap_prev(st, t, cfg):
    """Vốn hóa hợp lệ gần nhất tại <= t-1 (không look-ahead). Trả (mcap, carried).
    carried=True nếu phải lấy từ tuần trước t-1 (tuần t-1 thiếu mcap), tối đa mcap_carry_weeks tuần."""
    for j in range(1, cfg.get("mcap_carry_weeks", 4) + 1):
        if t - j < 0:
            break
        v = st["mcap"][t - j]
        if isnum(v) and v > 0:
            return v, j > 1
    return None, False


def cap_weights(base, cap):
    """base: dict ticker->trọng số dương (không cần tổng 1). Trả (weights, infeasible, effective_cap)."""
    n = len(base)
    if n == 0:
        return {}, False, cap
    tot = float(sum(base.values()))
    b = {k: v / tot for k, v in base.items()}
    infeasible = False
    if n * cap < 1 - EPS:
        cap = 1.0 / n
        infeasible = True
    capped = set()
    w = dict(b)
    for _ in range(n + 1):
        over = [k for k in b if k not in capped and w[k] > cap + 1e-15]
        if not over:
            break
        capped.update(over)
        free = [k for k in b if k not in capped]
        remaining = 1.0 - cap * len(capped)
        if not free:
            break
        ft = sum(b[k] for k in free)
        w = {k: (cap if k in capped else b[k] * remaining / ft) for k in b}
    return w, infeasible, cap


def _rnd(x, nd=6):
    return None if x is None else round(x, nd)


def _median(v):
    s = sorted(v)
    m = len(s) // 2
    return s[m] if len(s) % 2 else (s[m - 1] + s[m]) / 2.0


def _stock_gate(st, t, cfg):
    """Điều kiện chỉ dùng dữ liệu <= t-1 + có giá t. Trả (ok_price, adtv_median|None, ok_other)."""
    adc = st["adc"]
    n = len(adc)
    if t < 1 or not (isnum(adc[t]) and isnum(adc[t - 1])) or adc[t - 1] <= 0:
        return False, None, False
    W = cfg["liq_window"]
    lo = t - W
    if lo < 0:
        return True, None, False
    hist = sum(1 for j in range(0, t) if isnum(adc[j]))
    if hist < cfg["min_history_weeks"]:
        return True, None, False
    val, days, sess = st["val"], st["days"], st["sessions_traded"]
    adtv, sd, ss = [], 0, 0
    for j in range(lo, t):
        if isnum(val[j]) and isnum(days[j]) and days[j] > 0:
            adtv.append(val[j] / days[j])
            sd += days[j]
            ss += sess[j] if isnum(sess[j]) else 0
    if len(adtv) < W or sd <= 0:
        return True, None, False
    med = _median(adtv)
    if ss / sd < cfg["min_trade_ratio"] - EPS:
        return True, med, False
    ch = [(adc[j], adc[j - 1]) for j in range(lo + 1, t) if isnum(adc[j]) and isnum(adc[j - 1])]
    if len(ch) < W - 1:
        return True, med, False
    stale = sum(1 for a, b in ch if a == b) / len(ch)
    if stale > cfg["max_stale_week_ratio"] + EPS:
        return True, med, False
    return True, med, True


def compute(weekly, ff, cfg=CFG, debug=False):
    weeks = weekly["weeks"]
    NW = len(weeks)
    sectors = weekly["sectors"]
    stocks = weekly["stocks"]
    ffp = {k: v.get("ratio") for k, v in (ff.get("tickers") or {}).items()}
    thr_list = cfg["adtv_variants_bn"]
    thr_def = cfg["adtv_threshold_bn"]
    members = {s["key"]: [] for s in sectors}
    for tk, st in stocks.items():
        if st.get("primary_sector") in members:
            members[st["primary_sector"]].append(tk)
    for k in members:
        members[k].sort()

    def blank():
        return {s["key"]: [None] * NW for s in sectors}

    names = ["ret_ew", "ret_ew_all", "ret_mcw", "ret_ff"] + ["ret_cap%d" % round(c * 100) for c in cfg["caps"]]
    names += ["cap%d_infeasible" % round(c * 100) for c in cfg["caps"]]
    names += ["ret_ew_thr_%s" % ("%g" % x).replace(".", "p") for x in thr_list]
    names += ["n_eligible_thr_%s" % ("%g" % x).replace(".", "p") for x in thr_list]
    names += ["n_eligible", "n_members_priced", "effective_n", "top1_w", "top3_w", "hhi",
              "effective_n_ff", "top1_w_ff", "top3_w_ff", "hhi_ff", "mcap_coverage", "value_coverage", "mcap_carried_n"]
    S = {n: blank() for n in names}
    bench = {"vnindex_ret": [None] * NW, "ew_universe_ret": [None] * NW, "universe_n_eligible": [None] * NW}
    weights_dbg = {}

    vn = (weekly.get("benchmark") or {}).get("VNINDEX", {}).get("c")
    pm = cfg["primary_index"]

    for t in range(1, NW):
        if not weeks[t].get("complete", True):
            continue
        if vn and isnum(vn[t]) and isnum(vn[t - 1]) and vn[t - 1] > 0:
            bench["vnindex_ret"][t] = _rnd(vn[t] / vn[t - 1] - 1)
        uni = []
        for k in members:
            rows = []  # (tk, ret, med_adtv, ok_other, mcap_prev)
            all_mcap_prev = 0.0
            n_carried = 0
            all_adtv = 0.0
            for tk in members[k]:
                st = stocks[tk]
                okp, med, oko = _stock_gate(st, t, cfg)
                mc, carried = _mcap_prev(st, t, cfg)
                if carried and okp:
                    n_carried += 1
                if mc is not None and mc > 0:
                    all_mcap_prev += mc
                if med is not None:
                    all_adtv += med
                if not okp:
                    continue
                rows.append((tk, st["adc"][t] / st["adc"][t - 1] - 1, med, oko, mc, carried))
            if rows:
                S["n_members_priced"][k][t] = len(rows)
                S["ret_ew_all"][k][t] = _rnd(sum(r[1] for r in rows) / len(rows))
            for x in thr_list:
                key = ("%g" % x).replace(".", "p")
                el = [r for r in rows if r[3] and r[2] is not None and r[2] >= x * cfg["bn"] - EPS]
                S["n_eligible_thr_" + key][k][t] = len(el)
                if el:
                    S["ret_ew_thr_" + key][k][t] = _rnd(sum(r[1] for r in el) / len(el))
                if x == thr_def:
                    elig = el
            S["n_eligible"][k][t] = len(elig)
            S["mcap_carried_n"][k][t] = sum(1 for r in elig if r[5])
            if not elig:
                continue
            uni.extend(r[1] for r in elig)
            n = len(elig)
            ret = {r[0]: r[1] for r in elig}
            S["ret_ew"][k][t] = _rnd(sum(ret.values()) / n)
            mcw_base = {r[0]: r[4] for r in elig if r[4] is not None and r[4] > 0}
            if mcw_base:
                wm = {a: b / sum(mcw_base.values()) for a, b in mcw_base.items()}
                S["ret_mcw"][k][t] = _rnd(sum(wm[a] * ret[a] for a in wm))
                cov = sum(mcw_base.values()) / all_mcap_prev if all_mcap_prev > 0 else None
                S["mcap_coverage"][k][t] = _rnd(cov, 4)
            ff_base = {r[0]: r[4] * ffp[r[0]] for r in elig
                       if r[4] is not None and r[4] > 0 and isnum(ffp.get(r[0])) and ffp[r[0]] > 0}
            sch = {"ew": {a: 1.0 / n for a in ret}}
            if mcw_base:
                sch["mcw"] = wm
            if ff_base:
                wf = {a: b / sum(ff_base.values()) for a, b in ff_base.items()}
                sch["ff"] = wf
                S["ret_ff"][k][t] = _rnd(sum(wf[a] * ret[a] for a in wf))
                srt = sorted(wf.values(), reverse=True)
                h = sum(v * v for v in srt)
                S["hhi_ff"][k][t] = _rnd(h)
                S["effective_n_ff"][k][t] = _rnd(1 / h, 4)
                S["top1_w_ff"][k][t] = _rnd(srt[0])
                S["top3_w_ff"][k][t] = _rnd(sum(srt[:3]))
                for c in cfg["caps"]:
                    cn = round(c * 100)
                    wc, inf, _ = cap_weights(ff_base, c)
                    S["ret_cap%d" % cn][k][t] = _rnd(sum(wc[a] * ret[a] for a in wc))
                    S["cap%d_infeasible" % cn][k][t] = 1 if inf else 0
                    sch["cap%d" % cn] = wc
                pw = sch.get(pm)
                if pw:
                    srt = sorted(pw.values(), reverse=True)
                    h = sum(v * v for v in srt)
                    S["hhi"][k][t] = _rnd(h)
                    S["effective_n"][k][t] = _rnd(1 / h, 4)
                    S["top1_w"][k][t] = _rnd(srt[0])
                    S["top3_w"][k][t] = _rnd(sum(srt[:3]))
            vb = sum(r[2] for r in elig if r[2] is not None)
            if all_adtv > 0:
                S["value_coverage"][k][t] = _rnd(vb / all_adtv, 4)
            if debug:
                weights_dbg[(k, t)] = sch
        if uni:
            bench["ew_universe_ret"][t] = _rnd(sum(uni) / len(uni))
            bench["universe_n_eligible"][t] = len(uni)
    out = {"series": S, "benchmark": bench, "members": members}
    if debug:
        out["_weights"] = weights_dbg
    return out


# ---------- so sánh phương pháp ----------
def _corr(a, b):
    n = len(a)
    if n < 3:
        return None
    ma, mb = sum(a) / n, sum(b) / n
    va = sum((x - ma) ** 2 for x in a)
    vb = sum((x - mb) ** 2 for x in b)
    if va <= 0 or vb <= 0:
        return None
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / math.sqrt(va * vb)


def _std(v):
    n = len(v)
    if n < 2:
        return None
    m = sum(v) / n
    return math.sqrt(sum((x - m) ** 2 for x in v) / (n - 1))


def _rank(v):
    idx = sorted(range(len(v)), key=lambda i: v[i])
    r = [0.0] * len(v)
    i = 0
    while i < len(idx):
        j = i
        while j + 1 < len(idx) and v[idx[j + 1]] == v[idx[i]]:
            j += 1
        for q in range(i, j + 1):
            r[idx[q]] = (i + j) / 2.0 + 1
        i = j + 1
    return r


def build_comparison(res, weeks, cfg=CFG):
    S = res["series"]
    NW = len(weeks)
    complete = [i for i in range(NW) if weeks[i].get("complete", True)]
    ref = "ret_" + cfg["primary_index"]
    variants = ["ret_ew", "ret_mcw", "ret_ff", "ret_cap20", "ret_cap25", "ret_cap30"]
    thr_names = ["ret_ew_thr_%s" % ("%g" % x).replace(".", "p") for x in cfg["adtv_variants_bn"]]
    per = {}
    for k in S["ret_ew"]:
        row = {}
        for v in variants + thr_names + ["ret_ew_all"]:
            if v == ref:
                continue
            ti = [t for t in complete if S[v][k][t] is not None and S[ref][k][t] is not None]
            a = [S[v][k][t] for t in ti]
            b = [S[ref][k][t] for t in ti]
            if len(ti) < 12:
                row[v] = None
                continue
            d = [x - y for x, y in zip(a, b)]
            sd = _std(d)
            row[v] = {"n_weeks": len(ti), "corr": _rnd(_corr(a, b), 4),
                      "mean_diff_ann_pct": _rnd(100 * 52 * sum(d) / len(d), 3),
                      "tracking_error_ann_pct": _rnd(100 * sd * math.sqrt(52), 3) if sd is not None else None,
                      "max_abs_diff_pct": _rnd(100 * max(abs(x) for x in d), 3)}
        valid = lambda f: [S[f][k][t] for t in complete if S[f][k][t] is not None]
        ne = valid("n_eligible")
        row["_availability"] = {f: len(valid(f)) for f in variants}
        row["_avg_n_eligible"] = _rnd(sum(ne) / len(ne), 2) if ne else None
        en = valid("effective_n")
        row["_avg_effective_n"] = _rnd(sum(en) / len(en), 2) if en else None
        inf = {c: sum(1 for t in complete if S["cap%d_infeasible" % c][k][t] == 1) for c in (20, 25, 30)}
        row["_cap_infeasible_weeks"] = inf
        t1 = valid("top1_w")
        row["_avg_top1_w"] = _rnd(sum(t1) / len(t1), 4) if t1 else None
        per[k] = row
    # tổng hợp trung vị toàn ngành
    summ = {}
    for v in variants + thr_names + ["ret_ew_all"]:
        if v == ref:
            continue
        cs = [per[k][v]["corr"] for k in per if per[k].get(v) and per[k][v]["corr"] is not None]
        te = [per[k][v]["tracking_error_ann_pct"] for k in per if per[k].get(v) and per[k][v]["tracking_error_ann_pct"] is not None]
        summ[v] = {"n_sectors": len(cs), "median_corr": _rnd(_median(cs), 4) if cs else None,
                   "min_corr": _rnd(min(cs), 4) if cs else None,
                   "median_tracking_error_ann_pct": _rnd(_median(te), 3) if te else None,
                   "max_tracking_error_ann_pct": _rnd(max(te), 3) if te else None}
    # độ ổn định xếp hạng chéo ngành: Spearman của lợi suất lũy kế 13 tuần giữa phương pháp và primary
    rank_stab = {}
    keys = list(S["ret_ew"])
    for v in ["ret_ew", "ret_mcw", "ret_ff", "ret_cap20", "ret_cap30"]:
        rs = []
        for t in complete:
            if t < 13:
                continue
            ca, cb = [], []
            for k in keys:
                wk = range(t - 12, t + 1)
                if all(S[v][k][j] is not None and S[ref][k][j] is not None for j in wk):
                    pa = pb = 1.0
                    for j in wk:
                        pa *= 1 + S[v][k][j]
                        pb *= 1 + S[ref][k][j]
                    ca.append(pa - 1)
                    cb.append(pb - 1)
            if len(ca) >= 8:
                rs.append(_corr(_rank(ca), _rank(cb)))
        rs = [x for x in rs if x is not None]
        rank_stab[v] = {"n_weeks": len(rs), "mean_spearman_13w": _rnd(sum(rs) / len(rs), 4) if rs else None,
                        "min_spearman_13w": _rnd(min(rs), 4) if rs else None}
    return {"reference": ref, "per_sector_vs_reference": per, "summary_vs_reference": summ,
            "rank_stability_13w_vs_reference": rank_stab,
            "note": "So sánh trên các tuần hoàn thành mà cả hai phương pháp có giá trị. tracking error = độ lệch chuẩn chênh lệch return tuần x sqrt(52)."}


def main():
    weekly = json.load(open(SRC, encoding="utf-8"))
    ff = json.load(open(FF, encoding="utf-8"))
    res = compute(weekly, ff)
    weeks = weekly["weeks"]
    comp = build_comparison(res, weeks)
    complete_ids = [w["id"] for w in weeks if w.get("complete", True)]
    S = res["series"]
    cap_inf = {}
    for k in S["ret_ew"]:
        cap_inf[k] = {"cap%d" % c: sum(1 for x in S["cap%d_infeasible" % c][k] if x == 1) for c in (20, 25, 30)}
    carried_weeks = sorted({weeks[t]["id"] for k in S["mcap_carried_n"] for t, v in enumerate(S["mcap_carried_n"][k]) if v})
    out = {
        "schema": "si-indexvar/1",
        "generated": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "source": {"weekly": "data/sector-intel/weekly-stocks.json", "free_float": "data/sector-intel/free-float.json"},
        "data_as_of": weeks[-1]["last_trading_date"],
        "last_complete_week": complete_ids[-1] if complete_ids else None,
        "weeks": [w["id"] for w in weeks],
        "week_complete": [bool(w.get("complete", True)) for w in weeks],
        "sectors": [{"key": s["key"], "label": s["label"], "route_key": s.get("route_key"), "n_members": len(res["members"][s["key"]])} for s in weekly["sectors"]],
        "config": {
            "primary_index": CFG["primary_index"],
            "liquidity_threshold_bn_vnd": CFG["adtv_threshold_bn"],
            "liquidity_threshold_variants_bn_vnd": CFG["adtv_variants_bn"],
            "eligibility": {
                "adtv": "median(val/days) 13 tuần t-13..t-1 >= ngưỡng (đơn vị VND, ngưỡng tính theo tỷ VND), cần đủ 13 tuần có dữ liệu",
                "trade_ratio": "sum(sessions_traded)/sum(days) 13 tuần t-13..t-1 >= %.2f" % CFG["min_trade_ratio"],
                "stale_weeks": "tỷ lệ tuần giá điều chỉnh không đổi (12 thay đổi tuần trong t-13..t-1) <= %.2f" % CFG["max_stale_week_ratio"],
                "history": "có >= %d tuần giá điều chỉnh trong các tuần <= t-1" % CFG["min_history_weeks"],
                "price": "có adc tại t và t-1",
            },
            "weights": {
                "ew": "bằng nhau trên mã đủ ĐK", "mcw": "mcap[t-1] (lịch sử, point-in-time)",
                "ff": "mcap[t-1] x ffp snapshot hiện tại (not_point_in_time)",
                "cap": "FF-MCW chặn 20/25/30% bằng thuật toán lặp chia lại; n*cap<1 -> cap=1/n (=EW) + cờ capNN_infeasible",
            },
            "concentration_basis": "effective_n, top1_w, top3_w, hhi tính theo trọng số primary (%s); hậu tố _ff tính theo FF-MCW chưa cap" % CFG["primary_index"],
            "coverage_def": {"mcap_coverage": "sum mcap[t-1] mã đủ ĐK có mcap / sum mcap[t-1] mọi mã trong ngành có mcap",
                             "value_coverage": "sum median ADTV mã đủ ĐK / sum median ADTV mọi mã trong ngành có đủ dữ liệu ADTV"},
            "units": "return dạng thập phân (0.01 = 1%)",
            "incomplete_weeks": "tuần chưa hoàn thành = null",
            "flags": {"ff_weights": "not_point_in_time",
                      "mcap_carry": "tuần t-1 thiếu mcap -> dùng mcap hợp lệ gần nhất trong <=%d tuần trước (không look-ahead); số mã bị thay thể hiện ở series mcap_carried_n, tuần có mcap_carried_n>0 là tuần cần hạ độ tin cậy" % CFG["mcap_carry_weeks"]},
            "mcap_carried_weeks": carried_weeks,
        },
        "series": S,
        "benchmark": {
            "vnindex_ret": res["benchmark"]["vnindex_ret"],
            "ew_universe_ret": res["benchmark"]["ew_universe_ret"],
            "universe_n_eligible": res["benchmark"]["universe_n_eligible"],
            "note": "VN-Index là price index (không gồm cổ tức); adc điều chỉnh cổ tức tiền nên chỉ số ngành gần total-return. EW-universe = trung bình đều mọi mã đủ ĐK (primary sector, 28 ngành).",
        },
        "cap_infeasible_weeks": cap_inf,
        "comparison": comp,
        "limitations": [
            "Free-float là snapshot Vietcap IQ hiện tại, áp cho toàn bộ lịch sử (not_point_in_time); FF-MCW và capped FF có thể lệch so với trọng số thực lịch sử.",
            "Rổ mã là danh sách hiện tại (%d mã): mã đã hủy niêm yết không có trong dữ liệu -> survivorship bias; mã niêm yết sau chỉ tham gia khi đủ 13 tuần lịch sử." % len(weekly["stocks"]),
            "Phân ngành primary_sector cố định theo thời gian (không có lịch sử đổi ngành).",
            "adc điều chỉnh cổ tức/thưởng/phát hành theo giá hiện tại; VN-Index là price index nên so sánh benchmark chỉ mang tính tham chiếu.",
            "Không winsorize return mã; mã có biến động lớn (vd. biên độ rộng sau niêm yết) ảnh hưởng EW.",
            "Tuần có vốn hóa thiếu diện rộng trong dữ liệu nguồn (vd. 2024-W13 chỉ 17/292 mã có mcap): trọng số của tuần kế tiếp dùng mcap hợp lệ gần nhất trước đó (cờ mcap_carried_n), không im lặng thay thế.",
            "Ngành ít mã (n*cap<1): capped = EW, cờ capNN_infeasible; ngành n<=4 hầu như không có tác dụng cap 25%.",
            "ADTV tính trên GTGD khớp lệnh (val), không gồm thỏa thuận (ptval).",
        ],
    }
    out = json.loads(json.dumps(out, ensure_ascii=False))
    txt = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(txt)
    with open(OUT_JS, "w", encoding="utf-8", newline="\n") as f:
        f.write("window.SI_INDEXVAR=" + txt + ";\n")
    print("OK", OUT, "%.1f KB" % (len(txt) / 1024))


if __name__ == "__main__":
    main()
