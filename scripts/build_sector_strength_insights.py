# -*- coding: utf-8 -*-
"""Sector Strength Insights: insight tự động, ma trận Market Strength x Fundamental Cycle, liên kết dashboard ngành.

Đầu vào : data/sector-intel/strength.json (chỉ đọc), data/cycle/<key>.json + data/power-cycle.json (chu kỳ ngành),
          data/sector-intel/sector-intel.json (điểm cơ bản cross-section, chỉ làm thông tin phụ), assets/site-navigation.js
          (bảng route), <Thư mục ngành>/index.html (tìm anchor tab Tổng quan / Chu kỳ ngành).
Đầu ra  : data/sector-intel/strength-insights.json (+ .js  window.SI_STRENGTH_INS=).

Nguyên tắc: dữ liệu thật, thiếu = null, không nội suy, không look-ahead (mỗi tuần t chỉ dùng dữ liệu <= t; chỉ báo chu kỳ
chỉ dùng kỳ có ngày `known` <= cuối tuần t).  Percentile là thứ hạng tương đối giữa các ngành, KHÔNG phải xác suất tăng giá.
Fundamental Cycle KHÔNG trộn vào Sector Strength; ma trận chỉ diễn giải trung tính, không kết luận cơ hội.

Chạy: python -X utf8 -I scripts/build_sector_strength_insights.py          (dựng + tự kiểm)
      python -X utf8 -I scripts/build_sector_strength_insights.py --test   (chỉ kiểm file đã dựng so với strength.json)
"""
import datetime as dt
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SI = os.path.join(ROOT, "data", "sector-intel")
P_STRENGTH = os.path.join(SI, "strength.json")
P_INTEL = os.path.join(SI, "sector-intel.json")
P_OUT = os.path.join(SI, "strength-insights.json")
P_OUT_JS = os.path.join(SI, "strength-insights.js")
SCHEMA = "si-strength-insights/1"

# Khóa ngành strength -> file chu kỳ
CYCLE_FILE = {"power": "data/power-cycle.json", "materials": "data/cycle/construction_materials.json"}
CYCLE_NONE = {"securities", "insurance"}  # chưa có chu kỳ ngành riêng trong repo

TOP_Q = 80.0            # Top Quintile (khớp events của strength.json)
DEADBAND = 5.0          # điểm percentile: |Δ13W| <= 5 coi là đi ngang (giả định FinSuccess, chưa kiểm định)
STALE_DAYS = 180        # chỉ báo chu kỳ đã công bố quá 180 ngày so với cuối tuần -> không dùng
MAX_PER_TYPE = 3
HISTORY_WEEKS = 8
LOOKBACK_REPEAT = 2     # tuần: cùng (loại, ngành) đã chọn trong 2 tuần trước -> bỏ qua (chống lặp)
SIM_WEEKS = HISTORY_WEEKS + LOOKBACK_REPEAT

REL_VI = {"high": "cao", "medium": "trung bình", "low": "thấp", "insufficient": "không đủ dữ liệu"}
FLAG_VI = {
    "model_sensitive": "xếp hạng nhạy với phương pháp (IQR > 30 điểm)",
    "model_moderate": "xếp hạng khá nhạy với phương pháp",
    "few_constituents": "ít mã đủ điều kiện",
    "limited_constituents": "số mã đủ điều kiện hạn chế",
    "low_effective_n": "Effective N thấp",
    "moderate_effective_n": "Effective N vừa phải",
    "high_top1_weight": "một mã chiếm trọng số lớn",
    "low_mcap_coverage": "độ phủ vốn hóa thấp",
    "cap_infeasible": "trần trọng số không khả thi",
}
TYPE_LABEL = {
    "sustained_leader": "Dẫn dắt bền vững",
    "fast_improving": "Cải thiện nhanh",
    "new_top_quintile": "Mới vào Top Quintile",
    "lost_position": "Mất vị thế dẫn dắt",
    "price_strong_breadth_weak": "Giá mạnh, breadth yếu",
    "breadth_improving_index_lag": "Breadth cải thiện, chỉ số chưa phản ánh",
    "liquidity_up_rs_weak": "Thanh khoản tăng, RS suy yếu",
    "high_pct_low_reliability": "Percentile cao, độ tin cậy thấp",
    "fundamental_divergence": "Lệch pha giữa giá và chu kỳ ngành",
}
TYPE_ORDER = list(TYPE_LABEL)

MATRIX_DEF = {
    "improving|improving": ("Cải thiện / Cải thiện", "Giá và chỉ báo chu kỳ cùng cải thiện: thị trường đang xác nhận chiều cải thiện của chỉ báo cơ bản."),
    "improving|weakening": ("Cải thiện / Suy yếu", "Giá cải thiện trong khi chỉ báo chu kỳ suy yếu: có thể là kỳ vọng phục hồi sớm hoặc đầu cơ; dữ liệu hiện có chưa đủ để phân biệt."),
    "weakening|improving": ("Suy yếu / Cải thiện", "Chỉ báo chu kỳ cải thiện nhưng giá chưa phản ánh (lệch pha giá và fundamentals); chỉ là điểm cần theo dõi, chưa phải kết luận về cơ hội."),
    "weakening|weakening": ("Suy yếu / Suy yếu", "Giá và chỉ báo chu kỳ cùng suy yếu."),
}
MOM_VI = {"accel": "Tăng tốc", "decel": "Chậm lại"}
STATUS_VI = {"improving": "Cải thiện", "weakening": "Suy yếu", "neutral": "Đi ngang", "mixed": "Lẫn lộn", "no_data": "Không có dữ liệu"}


# ---------- tiện ích ----------
def num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and x == x


def fm(x, dp=0, sign=False):
    """Số kiểu Việt Nam (dấu phẩy thập phân)."""
    s = f"{x:+.{dp}f}" if sign else f"{x:.{dp}f}"
    if dp == 0 and s in ("-0", "+0"):
        s = s[1:] if s[0] == "-" else s
    return s.replace(".", ",")


def week_end(wid):
    y, w = wid.split("-W")
    return dt.date.fromisocalendar(int(y), int(w), 7)


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


# ---------- chu kỳ ngành (Fundamental Cycle) ----------
def phase_status(row):
    """Trả (status, nhãn gốc). Cải thiện = tốc độ tăng trưởng (d) đang tăng; suy yếu = d giảm."""
    ph, mo = row.get("phase"), row.get("momentum")
    if ph in ("recovery", "expansion"):
        return "improving", ph
    if ph in ("slowdown", "contraction"):
        return "weakening", ph
    if ph == "stable":
        return "neutral", ph
    if ph is None and mo in ("accel", "decel", "stable"):
        return {"accel": "improving", "decel": "weakening", "stable": "neutral"}[mo], mo
    return "no_data", ph or mo


def phase_is_none(row):
    return row.get("phase") is None


def load_cycle(key):
    if key in CYCLE_NONE:
        return None, "Chưa có mô hình chu kỳ ngành riêng cho ngành này trong repo."
    rel = CYCLE_FILE.get(key, f"data/cycle/{key}.json")
    p = os.path.join(ROOT, rel)
    if not os.path.exists(p):
        return None, f"Không tìm thấy {rel}."
    c = load(p)
    views = c.get("views") or {}
    order = c.get("view_order") or list(views)
    use = ["all"] if "all" in views else order
    out = {"file": rel, "built_at": c.get("built_at"), "mode": c.get("mode", "cycle"), "phases": c.get("phases") or {},
           "views": {}}
    for vk in use:
        v = views.get(vk)
        if not v:
            continue
        op = v.get("op") or {}
        rows = [r for r in (op.get("rows") or []) if r.get("known")]
        fin = [r for r in (v.get("fin") or []) if r.get("known")]
        out["views"][vk] = {"label": v.get("label") or vk, "indicator": op.get("label"), "source": op.get("source"),
                            "unit": op.get("unit"), "rows": rows, "fin": fin}
    if not out["views"]:
        return None, f"{rel} không có view dùng được."
    return out, None


def fund_status(cyc, d):
    """Trạng thái Fundamental Cycle tại ngày d (chỉ dùng kỳ có known <= d)."""
    if cyc is None:
        return {"status": "no_data", "reason": "no_cycle_model", "views": []}
    vs = []
    for vk, v in cyc["views"].items():
        cand = [r for r in v["rows"] if r["known"] <= d.isoformat()]
        if not cand:
            vs.append({"view": vk, "view_label": v["label"], "status": "no_data", "reason": "no_period_known_yet"})
            continue
        r = cand[-1]
        age = (d - dt.date.fromisoformat(r["known"])).days
        st, raw = phase_status(r)
        item = {"view": vk, "view_label": v["label"], "period": r["p"], "known": r["known"], "age_days": age,
                "phase": raw, "phase_label": MOM_VI.get(raw) or (cyc["phases"].get(raw) if cyc["phases"] else None) or raw, "is_momentum": raw in MOM_VI and phase_is_none(r),
                "g3": r.get("g3"), "d": r.get("d"), "indicator": v["indicator"], "source": v["source"]}
        if age > STALE_DAYS:
            st, item["reason"] = "no_data", "stale"
        item["status"] = st
        fc = [f for f in v["fin"] if f["known"] <= d.isoformat()]
        if fc:
            f = fc[-1]
            item["fin"] = {"q": f.get("q"), "known": f.get("known"), "rev_yoy": f.get("rev_yoy"),
                           "npat_yoy": f.get("npat_yoy"), "n": f.get("n"), "n_total": f.get("n_total")}
        vs.append(item)
    sts = {x["status"] for x in vs}
    if sts == {"no_data"}:
        status = "no_data"
    elif len(sts - {"no_data"}) == 1:
        status = next(iter(sts - {"no_data"}))
    else:
        status = "mixed"
    return {"status": status, "views": vs}


# ---------- liên kết ----------
def read_routes():
    txt = open(os.path.join(ROOT, "assets", "site-navigation.js"), encoding="utf-8").read()
    return {m.group(1): {"path": m.group(2), "label": m.group(3)}
            for m in re.finditer(r"^\s{4}(\w+):\s*\{path:\s*'([^']*)',\s*label:\s*'([^']*)'\}", txt, re.M)}


def page_anchors(path):
    p = os.path.join(ROOT, path, "index.html")
    if not os.path.exists(p):
        return {"overview": None, "cycle": None}
    t = open(p, encoding="utf-8", errors="replace").read()
    ov = "#mt1" if re.search(r'data-tab="mt1"', t) else None
    m = re.search(r"SECTOR_CYCLE_TAB\s*=\s*'([^']+)'", t)
    cy = "#" + m.group(1) if m else ("#mt15" if re.search(r'data-tab="mt15"', t) else None)
    return {"overview": ov, "cycle": cy}


# ---------- insight ----------
class Ctx:
    def __init__(self, S):
        self.S = S
        self.ser = S["series"]
        self.weeks = S["weeks"]
        self.keys = [s["key"] for s in S["sectors"]]
        self.label = {s["key"]: s["label"] for s in S["sectors"]}
        self.ev = {}
        for e in S["events"]:
            self.ev.setdefault((e["week"], e["type"]), []).append(e)

    def g(self, f, k, i):
        a = self.ser[f].get(k)
        return a[i] if a is not None and 0 <= i < len(a) else None

    def mp(self, m, k, i):
        a = (self.ser["metric_pct"].get(m) or {}).get(k)
        return a[i] if a is not None and 0 <= i < len(a) else None

    def rank(self, k, i):
        p = self.g("pct_xs", k, i)
        if not num(p):
            return None, 0
        allp = [self.g("pct_xs", q, i) for q in self.keys]
        allp = [x for x in allp if num(x)]
        return 1 + sum(1 for x in allp if x > p), len(allp)

    def top_streak(self, k, i):
        n = 0
        while i - n >= 0 and num(self.g("pct_xs", k, i - n)) and self.g("pct_xs", k, i - n) >= TOP_Q:
            n += 1
        return n


def market_status(d13):
    if not num(d13):
        return "no_data"
    return "improving" if d13 >= DEADBAND else "weakening" if d13 <= -DEADBAND else "neutral"


def candidates(cx, i, fund_at):
    """Danh sách ứng viên insight cho tuần chỉ số i. Mỗi ứng viên: type, sector, score, metrics, text."""
    out = []
    wk = cx.weeks[i]
    for k in cx.keys:
        pct, d4, d13 = cx.g("pct_xs", k, i), cx.g("d_pct_4w", k, i), cx.g("d_pct_13w", k, i)
        if not num(pct):
            continue
        lab = cx.label[k]
        rel = cx.g("reliability", k, i)
        rk, nn = cx.rank(k, i)
        ex13, ex4, out13 = cx.g("ex_13w", k, i), cx.g("ex_4w", k, i), cx.g("out13_pct", k, i)
        base = {"pct": pct, "rank": rk, "n_ranked": nn, "d_pct_4w": d4, "d_pct_13w": d13, "reliability": rel}

        def add(t, score, metrics, text):
            out.append({"type": t, "sector": k, "week": wk, "score": score, "metrics": {**base, **metrics}, "text": text})

        n_top = cx.top_streak(k, i)
        if n_top >= 4 and num(ex13) and num(out13):
            add("sustained_leader", n_top, {"weeks_top_q": n_top, "ex_13w": ex13, "out13_pct": out13},
                f"{lab}: percentile ≥80 liên tiếp {n_top} tuần, hiện {fm(pct)} (hạng {rk}/{nn}); lợi suất 13W chênh VN-Index "
                f"{fm(ex13 * 100, 1, True)} điểm %, {fm(out13)}% mã outperform 13W. Độ tin cậy: {REL_VI.get(rel, 'không rõ')}.")
        if num(d13) and d13 >= 25 and (not num(d4) or d4 > 0):
            add("fast_improving", d13, {"pct_13w_ago": round(pct - d13, 2)},
                f"{lab}: percentile tăng từ {fm(pct - d13)} lên {fm(pct)} sau 13 tuần ({fm(d13, 0, True)} điểm; 4 tuần "
                f"{fm(d4, 0, True) if num(d4) else 'n/a'} điểm), hạng {rk}/{nn}. Độ tin cậy: {REL_VI.get(rel, 'không rõ')}.")
        mom, brd = cx.mp("momentum", k, i), cx.mp("breadth", k, i)
        o4, ma10, t3 = cx.g("out4_pct", k, i), cx.g("ma10_pct", k, i), cx.g("top3_contrib", k, i)
        if num(mom) and num(brd) and mom >= 70 and brd <= 40 and num(out13) and num(ma10):
            add("price_strong_breadth_weak", mom - brd, {"momentum_pct": mom, "breadth_pct": brd, "out13_pct": out13, "ma10_pct": ma10},
                f"{lab}: percentile động lượng giá {fm(mom)} nhưng percentile breadth chỉ {fm(brd)}; {fm(out13)}% mã outperform 13W, "
                f"{fm(ma10)}% mã trên MA10W, nên mức tăng chưa lan tỏa đều.")
        bprev = cx.mp("breadth", k, i - 4)
        if num(brd) and num(bprev) and brd - bprev >= 25 and num(ex13) and ex13 <= 0 and num(o4):
            add("breadth_improving_index_lag", brd - bprev, {"breadth_pct_4w_ago": bprev, "breadth_pct": brd, "ex_13w": ex13, "out4_pct": o4},
                f"{lab}: percentile breadth tăng từ {fm(bprev)} lên {fm(brd)} trong 4 tuần ({fm(o4)}% mã outperform 4W), "
                f"trong khi chỉ số ngành 13W chưa vượt VN-Index ({fm(ex13 * 100, 1, True)} điểm %).")
        rv, vs4, vsh = cx.g("rel_volume26", k, i), cx.g("val_share_chg4", k, i), cx.g("val_share", k, i)
        if num(rv) and num(vs4) and rv >= 1.15 and vs4 > 0 and num(ex13) and ex13 < 0 and pct < 50:
            add("liquidity_up_rs_weak", rv, {"rel_volume26": rv, "val_share_chg4": vs4, "val_share": vsh, "ex_13w": ex13},
                f"{lab}: GTGD 26W gấp {fm(rv, 2)} lần trung vị, thị phần GTGD {fm(vs4, 1, True)} điểm % trong 4 tuần, nhưng lợi suất 13W "
                f"chênh VN-Index {fm(ex13 * 100, 1, True)} điểm % (percentile {fm(pct)}). GTGD tăng không đồng nghĩa dòng tiền mua ròng.")
        if pct >= TOP_Q and rel in ("low", "insufficient"):
            en, t1 = cx.g("effective_n", k, i), cx.g("top1_w", k, i)
            fl = [FLAG_VI.get(f, f) for f in (cx.g("reliability_flags", k, i) or [])]
            if num(en) and num(t1):
                add("high_pct_low_reliability", pct, {"effective_n": en, "top1_w": t1, "flags": cx.g("reliability_flags", k, i) or []},
                    f"{lab}: percentile {fm(pct)} nhưng độ tin cậy {REL_VI.get(rel)}; Effective N {fm(en, 1)}, mã lớn nhất chiếm "
                    f"{fm(t1 * 100)}% trọng số" + (f" ({'; '.join(fl[:2])})." if fl else "."))
        # lệch pha giá - chu kỳ
        fs = fund_at(k, cx.weeks[i])
        ms = market_status(d13)
        if (ms, fs["status"]) in (("improving", "weakening"), ("weakening", "improving")):
            v0 = next((v for v in fs["views"] if v["status"] == fs["status"]), {})
            gd = f"; tăng trưởng 3 tháng YoY {fm(v0['g3'] * 100, 1)}%" if num(v0.get("g3")) else ""
            dtxt = (f"percentile {'tăng' if ms == 'improving' else 'giảm'} {fm(abs(d13), 0)} điểm trong 13 tuần, hiện {fm(pct)}"
                    + (" (vẫn ở nhóm cao, giảm là so với 13 tuần trước)" if ms == 'weakening' and pct >= 60 else ""))
            ptxt = f"{'trạng thái' if v0.get('is_momentum') else 'pha'} {v0.get('phase_label')} (kỳ {v0.get('period')}{gd})"
            add("fundamental_divergence", abs(d13), {"market_status": ms, "fund_status": fs["status"], "fund_phase": v0.get("phase"), "fund_period": v0.get("period"),
                                                      "fund_known": v0.get("known")},
                f"{lab}: {dtxt} trong khi chu kỳ ngành ở {ptxt} "
                f"({'suy yếu' if fs['status'] == 'weakening' else 'cải thiện'}). Hai chiều lệch nhau; chưa đủ căn cứ kết luận.")
    # sự kiện vào/rời Top Quintile (tuần i)
    for e in cx.ev.get((cx.weeks[i], "enter_top_quintile"), []):
        k = e["sector"]
        prev = cx.g("pct_xs", k, i - 1)
        pct, rel = cx.g("pct_xs", k, i), cx.g("reliability", k, i)
        rk, nn = cx.rank(k, i)
        out.append({"type": "new_top_quintile", "sector": k, "week": cx.weeks[i], "score": e["value"],
                    "metrics": {"pct": pct, "pct_prev_week": prev, "rank": rk, "n_ranked": nn, "reliability": rel, "d_pct_4w": cx.g("d_pct_4w", k, i), "d_pct_13w": cx.g("d_pct_13w", k, i)},
                    "text": f"{cx.label[k]}: vào Top Quintile (≥80) với percentile {fm(pct)}"
                            + (f", tuần trước {fm(prev)}" if num(prev) else "")
                            + f"; hạng {rk}/{nn}, độ tin cậy {REL_VI.get(rel, 'không rõ')}."})
    for e in cx.ev.get((cx.weeks[i], "exit_top_quintile"), []):
        k = e["sector"]
        prev = cx.g("pct_xs", k, i - 1)
        pct, rel = cx.g("pct_xs", k, i), cx.g("reliability", k, i)
        rk, nn = cx.rank(k, i)
        out.append({"type": "lost_position", "sector": k, "week": cx.weeks[i], "score": (prev or 0) - (pct or 0),
                    "metrics": {"pct": pct, "pct_prev_week": prev, "rank": rk, "n_ranked": nn, "reliability": rel, "d_pct_4w": cx.g("d_pct_4w", k, i), "d_pct_13w": cx.g("d_pct_13w", k, i)},
                    "text": f"{cx.label[k]}: rời Top Quintile, percentile {fm(pct)}"
                            + (f" (tuần trước {fm(prev)})" if num(prev) else "")
                            + f"; hạng {rk}/{nn}."})
    return out


def select(cands, hist):
    """Chọn tối đa MAX_PER_TYPE/loại, bỏ (loại, ngành) đã chọn trong LOOKBACK_REPEAT tuần trước. Trả (chosen, suppressed)."""
    recent = set()
    for h in hist[-LOOKBACK_REPEAT:]:
        recent |= {(x["type"], x["sector"]) for x in h}
    chosen, supp = [], []
    for t in TYPE_ORDER:
        cs = sorted([c for c in cands if c["type"] == t], key=lambda c: (-c["score"], c["sector"]))
        n = 0
        for c in cs:
            top_warn = t == "high_pct_low_reliability" and (c["metrics"].get("rank") or 99) <= 3  # cảnh báo độ tin cậy ngành top-3 luôn hiển thị
            if (t, c["sector"]) in recent and not top_warn:
                supp.append({"type": t, "sector": c["sector"]})
            elif n < MAX_PER_TYPE:
                chosen.append(c)
                n += 1
    return chosen, supp


# ---------- dựng ----------
def build():
    S = load(P_STRENGTH)
    cx = Ctx(S)
    L = cx.weeks.index(S["last_complete_week"])
    assert S["week_complete"][L], "last_complete_week phải là tuần hoàn tất"
    routes = read_routes()
    cyc, cyc_err = {}, {}
    for k in cx.keys:
        cyc[k], cyc_err[k] = load_cycle(k)
    fcache = {}

    def fund_at(k, wid):
        if (k, wid) not in fcache:
            fcache[(k, wid)] = fund_status(cyc[k], week_end(wid))
        return fcache[(k, wid)]

    # mô phỏng 10 tuần liền để chống lặp
    hist, hist_out, latest_supp, latest_sel = [], [], [], []
    for i in range(L - SIM_WEEKS + 1, L + 1):
        sel, supp = select(candidates(cx, i, fund_at), hist)
        hist.append([{"type": c["type"], "sector": c["sector"]} for c in sel])
        if i > L - HISTORY_WEEKS:
            hist_out.append({"week": cx.weeks[i], "items": [{"type": c["type"], "sector": c["sector"], "score": round(c["score"], 2)} for c in sel],
                             "n_suppressed_repeat": len(supp)})
        if i == L:
            latest_sel, latest_supp = sel, supp
    ins = []
    for n, c in enumerate(latest_sel, 1):
        ins.append({"id": f"{c['week']}:{c['type']}:{c['sector']}", "type": c["type"], "type_label": TYPE_LABEL[c["type"]], "sector": c["sector"],
                    "sector_label": cx.label[c["sector"]], "route_key": next(s["route_key"] for s in S["sectors"] if s["key"] == c["sector"]),
                    "week": c["week"], "text": c["text"], "metrics": c["metrics"]})

    # ma trận + trạng thái từng ngành
    intel = load(P_INTEL) if os.path.exists(P_INTEL) else None
    iw = intel["weeks"].index(cx.weeks[L]) if intel and cx.weeks[L] in intel["weeks"] else None
    sectors, cells = {}, {k: [] for k in MATRIX_DEF}
    unclassified = {"market_neutral": [], "fund_neutral_or_mixed": [], "no_fund_data": [], "no_market_data": []}
    for s in S["sectors"]:
        k = s["key"]
        pct, d4, d13 = cx.g("pct_xs", k, L), cx.g("d_pct_4w", k, L), cx.g("d_pct_13w", k, L)
        fs = fund_at(k, cx.weeks[L])
        ms = market_status(d13)
        rt = routes.get(s["route_key"])
        anc = page_anchors(rt["path"]) if rt else {"overview": None, "cycle": None}
        aux = None
        if intel and iw is not None and k in intel["fundamentals"]["score"]:
            sc = intel["fundamentals"]["score"][k]
            if num(sc[iw]):
                aux = {"score": sc[iw], "score_13w_ago": sc[iw - 13] if iw >= 13 and num(sc[iw - 13]) else None,
                       "note": "Điểm cơ bản cross-section (sector-intel.json, BCTC quý, giả định công bố cuối quý + 60 ngày); thông tin phụ, không dùng để xếp trạng thái chu kỳ."}
        links = {"dashboard": {"route_key": s["route_key"], "path": rt["path"] if rt else None, "label": rt["label"] if rt else None},
                 "overview": {"hash": anc["overview"], "label": "Bức tranh ngành"} if anc["overview"] else None,
                 "cycle": {"hash": anc["cycle"], "label": "Chu kỳ ngành"} if anc["cycle"] and cyc[k] else None}
        cell = None
        if ms in ("improving", "weakening") and fs["status"] in ("improving", "weakening"):
            cell = f"{ms}|{fs['status']}"
            cells[cell].append(k)
        elif ms == "no_data":
            unclassified["no_market_data"].append(k)
        elif fs["status"] == "no_data":
            unclassified["no_fund_data"].append(k)
        elif ms == "neutral":
            unclassified["market_neutral"].append(k)
        else:
            unclassified["fund_neutral_or_mixed"].append(k)
        primary = next((v for v in fs["views"] if v["status"] != "no_data"), fs["views"][0] if fs["views"] else {})
        sectors[k] = {
            "label": s["label"], "route_key": s["route_key"], "links": links,
            "market": {"pct": pct, "rank": cx.rank(k, L)[0], "d_pct_4w": d4, "d_pct_13w": d13, "rotation_state": cx.g("rotation_state", k, L),
                       "reliability": cx.g("reliability", k, L), "status": ms, "status_label": STATUS_VI[ms],
                       "status_rule": f"Δ13W percentile >= +{DEADBAND:g} cải thiện, <= -{DEADBAND:g} suy yếu, còn lại đi ngang"},
            "fundamental": {"status": fs["status"], "status_label": STATUS_VI[fs["status"]], "views": fs["views"],
                            "as_of_period": primary.get("period"), "known": primary.get("known"), "phase_label": primary.get("phase_label"),
                            "source": primary.get("source"), "indicator": primary.get("indicator"),
                            "source_file": cyc[k]["file"] if cyc[k] else None, "cycle_built_at": cyc[k]["built_at"] if cyc[k] else None,
                            "mode": cyc[k]["mode"] if cyc[k] else None, "reason": cyc_err[k] or fs.get("reason") or primary.get("reason"),
                            "aux_fundamental_score": aux},
            "matrix_cell": cell,
        }
    matrix = {"as_of_week": cx.weeks[L],
              "axes": {"market": "Market Strength: chiều Δ13W của percentile composite (cross-section ngành)",
                       "fundamental": "Fundamental Cycle: chiều tốc độ tăng trưởng chỉ báo vận hành chính của ngành (pha Phục hồi/Mở rộng = cải thiện, Giảm tốc/Suy giảm = suy yếu; "
                                      "ngành momentum: tăng tốc/chậm lại). Chỉ dùng kỳ đã công bố tại cuối tuần."},
              "cells": {k: {"label": MATRIX_DEF[k][0], "interpretation": MATRIX_DEF[k][1], "sectors": cells[k]} for k in MATRIX_DEF},
              "unclassified": unclassified,
              "note": "Ma trận mô tả chiều của hai chuỗi độc lập, không cộng điểm, không kết luận cơ hội đầu tư; ngưỡng deadband là giả định FinSuccess chưa kiểm định."}
    doc = {
        "schema": SCHEMA, "methodology_version": S["methodology_version"], "generated": dt.datetime.now().astimezone().strftime("%Y-%m-%dT%H:%M:%S%z"),
        "data_as_of": S["data_as_of"], "week": cx.weeks[L], "strength_generated": S["generated"],
        "config": {"top_quintile": TOP_Q, "deadband_pct_points": DEADBAND, "stale_days": STALE_DAYS, "max_per_type": MAX_PER_TYPE,
                   "history_weeks": HISTORY_WEEKS, "repeat_lookback_weeks": LOOKBACK_REPEAT, "type_label": TYPE_LABEL},
        "insights": ins, "history": hist_out, "suppressed_repeats": latest_supp, "matrix": matrix, "sectors": sectors,
        "sources": ["data/sector-intel/strength.json", "data/cycle/*.json", "data/power-cycle.json", "data/sector-intel/sector-intel.json (thông tin phụ)", "assets/site-navigation.js (route)"],
        "limitations": [
            "Percentile là thứ hạng tương đối giữa các ngành tại một tuần, không phải xác suất tăng giá; insight chỉ mô tả trạng thái đo được.",
            "Lịch sử insight 8 tuần được dựng lại tất định từ strength.json (không phải bản lưu của các lần chạy cũ); chống lặp dùng 2 tuần trước đó, nên tuần đầu cửa sổ lưu trữ đã có ngữ cảnh 2 tuần dựng thêm.",
            "Chu kỳ ngành lấy từ data/cycle/*.json (pha theo YoY 3 tháng của chỉ báo vận hành chính); mỗi ngành chỉ phản ánh một chỉ báo chính, tần suất tháng, có độ trễ công bố. Ngành chưa có mô hình (Chứng khoán, Bảo hiểm) = không có dữ liệu. Link 'Chu kỳ ngành' chỉ có khi trang ngành đã gắn tab chu kỳ (hiện Ngân hàng có dữ liệu chu kỳ nhưng trang chưa có tab).",
            "Ngưỡng deadband 5 điểm percentile cho trục thị trường và quy ước cải thiện/suy yếu của trục chu kỳ là giả định FinSuccess, chưa kiểm định trên dữ liệu.",
            "Ngành nhiều phân ngành không có view 'all' (vd Thủy sản: cá tra, tôm) được gộp: chỉ gán cải thiện/suy yếu khi mọi phân ngành cùng chiều, ngược lại là 'Lẫn lộn'.",
            "Điểm cơ bản cross-section trong sector-intel.json (thông tin phụ) dùng ngày công bố giả định = cuối quý + 60 ngày.",
        ],
    }
    return doc, S


# ---------- test ----------
class T:
    def __init__(self):
        self.p = self.f = 0

    def ok(self, cond, msg):
        if cond:
            self.p += 1
        else:
            self.f += 1
            print("FAIL:", msg)


def selftest(doc, S):
    t = T()
    cx = Ctx(S)
    L = cx.weeks.index(doc["week"])
    t.ok(doc["week"] == S["last_complete_week"], "week = last_complete_week")
    t.ok(S["week_complete"][L] is True, "tuần là tuần hoàn tất")
    t.ok(set(doc["sectors"]) == set(cx.keys), "đủ mọi ngành")
    keys = ("pct", "d_pct_4w", "d_pct_13w")
    fld = {"pct": "pct_xs", "d_pct_4w": "d_pct_4w", "d_pct_13w": "d_pct_13w"}
    for k, s in doc["sectors"].items():
        for m in keys:
            t.ok(s["market"][m] == cx.g(fld[m], k, L), f"{k}.{m} khớp strength.json")
        t.ok(s["market"]["reliability"] == cx.g("reliability", k, L), f"{k} reliability khớp")
        t.ok(s["links"]["dashboard"]["path"] is not None, f"{k} có route dashboard")
        t.ok(s["fundamental"]["status"] in STATUS_VI, f"{k} status hợp lệ")
        if s["fundamental"]["status"] in ("improving", "weakening"):
            t.ok(bool(s["fundamental"]["source"]) and bool(s["fundamental"]["known"]), f"{k} có nguồn + ngày")
            t.ok(s["fundamental"]["known"] <= week_end(doc["week"]).isoformat(), f"{k} known <= cuối tuần (không look-ahead)")
        t.ok(s["matrix_cell"] is None or s["matrix_cell"] in MATRIX_DEF, f"{k} matrix_cell hợp lệ")
    seen = set()
    for c in doc["matrix"]["cells"].values():
        for k in c["sectors"]:
            t.ok(k not in seen, f"{k} chỉ trong một ô ma trận")
            seen.add(k)
    for k in seen:
        t.ok(doc["sectors"][k]["matrix_cell"] is not None, f"{k} có matrix_cell")
    cnt = {}
    banned = ("xác suất", "cơ hội", "mua ròng")
    for it in doc["insights"]:
        m, k = it["metrics"], it["sector"]
        cnt[it["type"]] = cnt.get(it["type"], 0) + 1
        t.ok(it["week"] == doc["week"], f"{it['id']} tuần")
        t.ok(m["pct"] == cx.g("pct_xs", k, L), f"{it['id']} pct khớp")
        t.ok(m["d_pct_13w"] == cx.g("d_pct_13w", k, L) and m["d_pct_4w"] == cx.g("d_pct_4w", k, L), f"{it['id']} Δ khớp")
        t.ok(m["reliability"] == cx.g("reliability", k, L), f"{it['id']} reliability khớp")
        for mk, sf in (("ex_13w", "ex_13w"), ("out13_pct", "out13_pct"), ("ma10_pct", "ma10_pct"), ("rel_volume26", "rel_volume26"),
                       ("val_share_chg4", "val_share_chg4"), ("effective_n", "effective_n"), ("top1_w", "top1_w")):
            if mk in m:
                t.ok(m[mk] == cx.g(sf, k, L), f"{it['id']} {mk} khớp")
        if "momentum_pct" in m:
            t.ok(m["momentum_pct"] == cx.mp("momentum", k, L) and m["breadth_pct"] == cx.mp("breadth", k, L), f"{it['id']} metric_pct khớp")
        if it["type"] == "sustained_leader":
            t.ok(m["weeks_top_q"] == cx.top_streak(k, L) and m["weeks_top_q"] >= 4, f"{it['id']} streak khớp")
            t.ok(all(cx.g("pct_xs", k, L - j) >= TOP_Q for j in range(m["weeks_top_q"])), f"{it['id']} streak đúng ≥80")
        if it["type"] in ("new_top_quintile", "lost_position"):
            ety = "enter_top_quintile" if it["type"] == "new_top_quintile" else "exit_top_quintile"
            t.ok(any(e["sector"] == k for e in cx.ev.get((doc["week"], ety), [])), f"{it['id']} có trong events")
        if it["type"] == "fundamental_divergence":
            t.ok({m["market_status"], m["fund_status"]} == {"improving", "weakening"}, f"{it['id']} đối nghịch")
        t.ok(not any(b in it["text"].lower() for b in banned) or it["type"] == "liquidity_up_rs_weak", f"{it['id']} không dùng từ cấm")
        t.ok(re.search(r"\d", it["text"]) is not None, f"{it['id']} có số")
        t.ok(len(re.findall(r"\.\s|\.$", it["text"])) <= 2, f"{it['id']} ngắn gọn")
    t.ok(all(v <= MAX_PER_TYPE for v in cnt.values()), "tối đa vài ngành mỗi loại")
    ids = [it["id"] for it in doc["insights"]]
    t.ok(len(ids) == len(set(ids)), "id duy nhất")
    # chống lặp (trừ cảnh báo độ tin cậy thấp của ngành top-3): không (loại, ngành) nào trùng với 2 tuần trước trong lịch sử
    h = doc["history"]
    t.ok(len(h) == HISTORY_WEEKS and h[-1]["week"] == doc["week"], "lịch sử đủ 8 tuần, kết thúc ở tuần mới nhất")
    for j in range(1, len(h)):
        prev = set()
        for q in h[max(0, j - LOOKBACK_REPEAT):j]:
            prev |= {(x["type"], x["sector"]) for x in q["items"]}
        t.ok(all((x["type"], x["sector"]) not in prev for x in h[j]["items"] if x["type"] != "high_pct_low_reliability"), f"không lặp insight tuần {h[j]['week']}")
    t.ok({(x["type"], x["sector"]) for x in h[-1]["items"]} == {(i["type"], i["sector"]) for i in doc["insights"]}, "history[-1] = insights")
    # ma trận nhất quán với trạng thái
    for ck, c in doc["matrix"]["cells"].items():
        for k in c["sectors"]:
            ms, fs = ck.split("|")
            t.ok(doc["sectors"][k]["market"]["status"] == ms and doc["sectors"][k]["fundamental"]["status"] == fs, f"{k} ô {ck} nhất quán")
    print(f"selftest: {t.p} pass, {t.f} fail")
    return t.f == 0


def main():
    if "--test" in sys.argv:
        ok = selftest(load(P_OUT), load(P_STRENGTH))
        sys.exit(0 if ok else 1)
    doc, S = build()
    if not selftest(doc, S):
        sys.exit("selftest thất bại, không ghi file")
    txt = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
    with open(P_OUT, "w", encoding="utf-8") as f:
        f.write(txt)
    with open(P_OUT_JS, "w", encoding="utf-8") as f:
        f.write("window.SI_STRENGTH_INS=" + txt + ";\n")
    byt = {}
    for it in doc["insights"]:
        byt[it["type"]] = byt.get(it["type"], 0) + 1
    print("week", doc["week"], "| insights", len(doc["insights"]), byt)
    print("matrix", {k: v["sectors"] for k, v in doc["matrix"]["cells"].items()})
    print("unclassified", {k: len(v) for k, v in doc["matrix"]["unclassified"].items()})
    print("fund status", {st: sum(1 for s in doc["sectors"].values() if s["fundamental"]["status"] == st) for st in STATUS_VI})


if __name__ == "__main__":
    main()
