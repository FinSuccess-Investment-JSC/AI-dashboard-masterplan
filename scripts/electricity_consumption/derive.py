# -*- coding: utf-8 -*-
"""Tính chuỗi thời gian theo SCHEMA mục 5. Pipeline là nơi duy nhất tính; giao diện chỉ đọc.

Nguyên tắc: thiếu → None (không bao giờ 0), không nội suy, không suy sản lượng từ tỷ trọng/YoY,
không tạo tháng từ quý/năm, không nối chuỗi/tính tăng trưởng xuyên scope_version (mỗi scope là một chuỗi riêng).
"""
from __future__ import annotations

import collections

from .common import (FREQUENCIES, GROUP_SEGMENTS, IIP_SEGMENTS, PER_YEAR, SEGMENT_IDS, TRACKED_SUM_COMPONENTS,
                     TRACKED_SUM_ID, days_in_period, fmt_period, idx_of, r)
from .geography import Geography
from .qc import QC
from .upsert import version_key

FREQS = ("MONTHLY", "QUARTERLY", "ANNUAL")
# sai số làm tròn cho phép khi so tổng nhóm / đóng góp với TOTAL
ROUND_ABS_GWH = 1.0
ROUND_REL = 0.0005          # 0,05% của mẫu số
YOY_TOL_PP = 0.3            # chênh lệch YoY công bố vs tự tính cho phép (điểm %)
GROUP_SUM_TOL = 0.005       # 0,5% chênh tổng nhóm so với TOTAL


def _tol(base):
    return max(ROUND_ABS_GWH, abs(base) * ROUND_REL)


def _status_flags(statuses):
    fl = []
    if "PRELIMINARY" in statuses:
        fl.append("INPUT_PRELIMINARY")
    if "ESTIMATED_BY_SOURCE" in statuses:
        fl.append("INPUT_ESTIMATED_BY_SOURCE")
    return fl


def _base_from_rec(rec, method="PUBLISHED"):
    return {"value": rec["normalized_value"], "ids": [rec["uid"]], "status": rec["data_status"], "method": method,
            "flags": [], "labels": {rec["seg_label_norm"]} if rec.get("seg_label_norm") else set(),
            "in_status": {rec["data_status"]}, "pubs": [rec.get("publication_date")]}


def _derived(value, comps, method, extra_flags=()):
    ids, labels, in_status, pubs = [], set(), set(), []
    for c in comps:
        ids += c["ids"]
        labels |= c["labels"]
        in_status |= c["in_status"]
        pubs += c["pubs"]
    return {"value": value, "ids": ids, "status": "DERIVED", "method": method,
            "flags": list(extra_flags) + _status_flags(in_status), "labels": labels,
            "in_status": in_status, "pubs": pubs}


class Derivation:
    def __init__(self, current, versions_by_key, geo: Geography, qc: QC):
        self.geo, self.qc = geo, qc
        self.versions_by_key = versions_by_key
        self.rec_by_id = {x["uid"]: x for x in current}
        # (geo,seg,scope,freq,ptype) -> {idx: rec}
        self.vol = collections.defaultdict(dict)
        self.yoy_pub = collections.defaultdict(dict)    # (geo,seg,scope,freq) -> {idx: rec}
        self.share_pub = collections.defaultdict(dict)
        self.yoy_ytd = collections.defaultdict(dict)    # YoY lũy kế công bố, đặt ở kỳ kết thúc lũy kế
        self.share_ytd = collections.defaultdict(dict)  # tỷ trọng lũy kế công bố
        self.iip = collections.defaultdict(dict)        # (seg,freq) -> {idx: rec}
        ytd_growth = 0
        for x in current:
            seg, f, m = x["customer_segment_id"], x["frequency"], x["metric_type"]
            if seg in IIP_SEGMENTS:
                if x["period_type"] == "SINGLE_PERIOD" and f in ("MONTHLY", "QUARTERLY"):
                    self.iip[(seg, f)][idx_of(f, _d(x["period_start"]))] = x
                else:
                    ytd_growth += 1
                continue
            idx = idx_of(f, _d(x["period_start"] if x["period_type"] == "SINGLE_PERIOD" else x["period_end"]))
            g, sc = x["geography_id"], x["geography_scope_version"]
            if m == "VOLUME":
                self.vol[(g, seg, sc, f, x["period_type"])][idx] = x
            elif x["period_type"] == "SINGLE_PERIOD":
                tgt = self.yoy_pub if m == "YOY_GROWTH" else self.share_pub
                tgt[(g, seg, sc, f)][idx] = x
            else:
                (self.yoy_ytd if m == "YOY_GROWTH" else self.share_ytd)[(g, seg, sc, f)][idx] = x
        qc.stats["ytd_growth_records_unused"] = ytd_growth
        self.base = {}      # (geo,seg,scope) -> {freq: {idx: B}}
        self.points = {}    # (geo,seg,scope,freq) -> {idx: point}

    # ------------------------------------------------------------------ nền
    def _ytd_derive(self, g, seg, sc, freq, base):
        ytd = self.vol.get((g, seg, sc, freq, "YTD"), {})
        py = PER_YEAR[freq]
        out = {}
        for idx in sorted(ytd):
            rec = ytd[idx]
            label = f"{g}/{seg}/{sc}/{fmt_period(freq, idx)}"
            if idx % py == 0:
                out[idx] = _derived(rec["normalized_value"], [_base_from_rec(rec, "YTD")],
                                    "DERIVED_FROM_YTD", ["YTD_FIRST_PERIOD"])
                continue
            prev = ytd.get(idx - 1)
            if prev is None:
                self.qc.add("info", "ytd", f"{label}: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)")
                continue
            if seg != "TOTAL" and rec["seg_label_norm"] != prev["seg_label_norm"]:
                self.qc.add("warning", "ytd", f"{label}: định nghĩa nhóm khách hàng đổi giữa hai kỳ lũy kế "
                            f"({prev['customer_segment_original']!r} → {rec['customer_segment_original']!r}); không trừ")
                continue
            ka, kb = version_key(rec), version_key(prev)
            va, vb = self.versions_by_key.get(ka, []), self.versions_by_key.get(kb, [])
            flags = []
            if len(va) > 1 or len(vb) > 1:
                # điều chỉnh nhỏ hơn sai số làm tròn: vẫn trừ (dùng bản mới nhất), có cờ; lớn hơn: chưa đối chiếu → không trừ
                spread = max([max(v) - min(v) for v in (va, vb) if len(v) > 1] or [0.0])
                if spread > _tol(max(va + vb)):
                    self.qc.add("warning", "ytd", f"{label}: lũy kế có điều chỉnh {spread:g} GWh (nhiều phiên bản khác số) "
                                "chưa đối chiếu; không trừ")
                    continue
                flags.append("YTD_REVISION_WITHIN_ROUNDING")
            diff = rec["normalized_value"] - prev["normalized_value"]
            if diff < 0:
                self.qc.add("error", "ytd", f"{label}: lũy kế giảm ({prev['normalized_value']:g} → "
                            f"{rec['normalized_value']:g} GWh); không suy ra kỳ đơn")
                continue
            out[idx] = _derived(round(diff, 6), [_base_from_rec(rec, "YTD"), _base_from_rec(prev, "YTD")],
                                "DERIVED_FROM_YTD", flags)
        # so khớp với số công bố trực tiếp, trực tiếp ưu tiên
        for idx, b in out.items():
            if idx in base:
                d, p = base[idx]["value"], b["value"]
                if abs(d - p) > _tol(d):
                    self.qc.add("warning", "derive_conflict",
                                f"{g}/{seg}/{sc}/{fmt_period(freq, idx)}: số công bố {d:g} khác số suy từ lũy kế {p:g} GWh; giữ số công bố")
            else:
                base[idx] = b

    def _build_base(self, g, seg, sc):
        B = {f: {} for f in FREQS}
        for f in FREQS:
            for idx, rec in self.vol.get((g, seg, sc, f, "SINGLE_PERIOD"), {}).items():
                B[f][idx] = _base_from_rec(rec)
        for f in ("MONTHLY", "QUARTERLY"):
            self._ytd_derive(g, seg, sc, f, B[f])
        # quý = tổng 3 tháng khi đủ; thiếu thì giữ số quý công bố/derive từ lũy kế quý
        M, Q, A = B["MONTHLY"], B["QUARTERLY"], B["ANNUAL"]
        qidx = {(m // 12) * 4 + (m % 12) // 3 for m in M}
        for q in sorted(qidx):
            ms = [(q // 4) * 12 + (q % 4) * 3 + k for k in range(3)]
            if all(m in M for m in ms):
                s = _derived(round(sum(M[m]["value"] for m in ms), 6), [M[m] for m in ms], "SUM_OF_MONTHS")
                if q in Q and abs(Q[q]["value"] - s["value"]) > _tol(Q[q]["value"]):
                    self.qc.add("warning", "derive_conflict",
                                f"{g}/{seg}/{sc}/{fmt_period('QUARTERLY', q)}: số quý công bố {Q[q]['value']:g} "
                                f"khác tổng 3 tháng {s['value']:g} GWh; dùng tổng 3 tháng theo quy tắc")
                Q[q] = s
        for y in sorted({m // 12 for m in M}):
            ms = [y * 12 + k for k in range(12)]
            if all(m in M for m in ms):
                s = _derived(round(sum(M[m]["value"] for m in ms), 6), [M[m] for m in ms], "SUM_OF_MONTHS")
                if y in A and abs(A[y]["value"] - s["value"]) > _tol(A[y]["value"]):
                    self.qc.add("warning", "derive_conflict",
                                f"{g}/{seg}/{sc}/{y}: số năm công bố {A[y]['value']:g} khác tổng 12 tháng "
                                f"{s['value']:g} GWh; dùng tổng 12 tháng theo quy tắc")
                A[y] = s
        return B

    def build_bases(self):
        keys = {(k[0], k[1], k[2]) for k in self.vol} | {(k[0], k[1], k[2]) for k in self.yoy_pub} \
            | {(k[0], k[1], k[2]) for k in self.share_pub} | {(k[0], k[1], k[2]) for k in self.yoy_ytd}             | {(k[0], k[1], k[2]) for k in self.share_ytd}
        for g, seg, sc in sorted(keys):
            self.base[(g, seg, sc)] = self._build_base(g, seg, sc)
        self._tracked_sum()

    def _tracked_sum(self):
        comps = TRACKED_SUM_COMPONENTS
        present = {g for (g, _s, _c) in self.base}
        if not (set(comps) & present):
            return
        if self.geo.overlapping(comps):
            self.qc.add("warning", "tracked_sum", "Các đơn vị TRACKED_SUM chồng lấn theo geography.json; không tổng hợp")
            return
        miss_units = collections.Counter()
        built = 0
        for seg in SEGMENT_IDS:
            for f in FREQS:
                per_unit = {}
                for g in comps:
                    d = collections.defaultdict(list)
                    for (gg, ss, sc), B in self.base.items():
                        if gg == g and ss == seg:
                            for idx, b in B[f].items():
                                d[idx].append((sc, b))
                    per_unit[g] = d
                all_idx = set().union(*[set(d) for d in per_unit.values()])
                for idx in sorted(all_idx):
                    missing = [g for g in comps if idx not in per_unit[g]]
                    if missing:
                        miss_units[(seg, f, tuple(missing))] += 1
                        continue
                    if any(len(per_unit[g][idx]) > 1 for g in comps):
                        self.qc.add("info", "tracked_sum", f"{seg}/{fmt_period(f, idx)}: một đơn vị có số ở nhiều scope; bỏ qua")
                        continue
                    scopes = {g: per_unit[g][idx][0][0] for g in comps}
                    bs = [per_unit[g][idx][0][1] for g in comps]
                    uniq = sorted(set(scopes.values()))
                    label = uniq[0] if len(uniq) == 1 else "+".join(f"{g}:{scopes[g]}" for g in comps)
                    flags = []
                    labs = [b["labels"] for b in bs if b["labels"]]
                    if len({frozenset(x) for x in labs}) > 1:
                        flags.append("CLASSIFICATION_LABELS_DIFFER")
                    b = _derived(round(sum(x["value"] for x in bs), 6), bs, "TRACKED_SUM", flags)
                    self.base.setdefault((TRACKED_SUM_ID, seg, label), {ff: {} for ff in FREQS})[f][idx] = b
                    built += 1
        self.qc.stats["tracked_sum_points"] = built
        if built == 0 and miss_units:
            self.qc.add("info", "tracked_sum", "TRACKED_SUM chưa tổng hợp được kỳ nào: thiếu đủ 5 tổng công ty cùng kỳ/nhóm")
        for (seg, f, miss), n in list(miss_units.items())[:30]:
            self.qc.add("info", "tracked_sum", f"{seg}/{f}: {n} kỳ không tổng hợp được vì thiếu {', '.join(miss)}")

    # --------------------------------------------------------------- chỉ số
    def build_points(self, updated_at_of):
        for (g, seg, sc), B in self.base.items():
            Tb = self.base.get((g, "TOTAL", sc))
            for f in FREQS:
                base = B[f]
                ypub = self.yoy_pub.get((g, seg, sc, f), {})
                spub = self.share_pub.get((g, seg, sc, f), {})
                yy_pub = self.yoy_ytd.get((g, seg, sc, f), {})
                sy_pub = self.share_ytd.get((g, seg, sc, f), {})
                ytdv = self.vol.get((g, seg, sc, f, "YTD"), {})
                idxs = sorted(set(base) | set(ypub) | set(spub) | set(yy_pub) | set(sy_pub))
                if not idxs:
                    continue
                py = PER_YEAR[f]
                T = Tb[f] if Tb else {}
                pts = {}
                for idx in idxs:
                    b = base.get(idx)
                    v = b["value"] if b else None
                    flags = list(b["flags"]) if b else []
                    ids = list(b["ids"]) if b else []
                    prev = base.get(idx - py)
                    yoy = None
                    if v is not None and prev is not None and prev["value"] > 0:
                        yoy = (v / prev["value"] - 1) * 100
                    yrec = ypub.get(idx)
                    if yrec is not None:
                        if yoy is None:
                            yoy = yrec["normalized_value"]
                            flags.append("YOY=PUBLISHED")
                            ids.append(yrec["uid"])
                        elif abs(yoy - yrec["normalized_value"]) > YOY_TOL_PP:
                            self.qc.add("warning", "yoy_published_vs_computed",
                                        f"{g}/{seg}/{sc}/{fmt_period(f, idx)}: YoY công bố {yrec['normalized_value']:.2f}% "
                                        f"khác tự tính {yoy:.2f}% (lệch {abs(yoy - yrec['normalized_value']):.2f}pp)",
                                        record=yrec["uid"])
                    mom = qoq = None
                    pp = base.get(idx - 1)
                    if v is not None and pp is not None and pp["value"] > 0:
                        step = (v / pp["value"] - 1) * 100
                        if f == "MONTHLY":
                            mom = step
                        elif f == "QUARTERLY":
                            qoq = step
                    r3 = r12 = None
                    if f == "MONTHLY" and v is not None:
                        cur = [base.get(idx - k) for k in range(3)]
                        old = [base.get(idx - 12 - k) for k in range(3)]
                        if all(cur) and all(old):
                            so = sum(x["value"] for x in old)
                            if so > 0:
                                r3 = (sum(x["value"] for x in cur) / so - 1) * 100
                        win = [base.get(idx - k) for k in range(12)]
                        if all(win):
                            r12 = sum(x["value"] for x in win)
                    sh = None
                    if seg != "TOTAL" and v is not None and idx in T and T[idx]["value"] > 0:
                        sh = v / T[idx]["value"] * 100
                        if sh > 100 + 1e-6:
                            self.qc.add("warning", "share", f"{g}/{seg}/{sc}/{fmt_period(f, idx)}: tỷ trọng {sh:.2f}% > 100%")
                    elif seg != "TOTAL" and idx in spub:
                        sh = spub[idx]["normalized_value"]
                        flags.append("SHARE=PUBLISHED")
                        ids.append(spub[idx]["uid"])
                    yy = shy = None
                    if idx in yy_pub:
                        yy = yy_pub[idx]["normalized_value"]
                        ids.append(yy_pub[idx]["uid"])
                        cur_y, old_y = ytdv.get(idx), ytdv.get(idx - py)
                        if cur_y is not None and old_y is not None and old_y["normalized_value"] > 0:
                            comp = (cur_y["normalized_value"] / old_y["normalized_value"] - 1) * 100
                            if abs(comp - yy) > YOY_TOL_PP:
                                self.qc.add("warning", "yoy_ytd_published_vs_computed",
                                            f"{g}/{seg}/{sc}/{fmt_period(f, idx)}: YoY lũy kế công bố {yy:.2f}% khác tự tính "
                                            f"từ lũy kế {comp:.2f}% (nền năm trước có thể đã điều chỉnh); giữ số công bố")
                    if idx in sy_pub:
                        shy = sy_pub[idx]["normalized_value"]
                        ids.append(sy_pub[idx]["uid"])
                    if v is None and yoy is None and sh is None and yy is None and shy is None:
                        continue
                    if v is not None:
                        status = b["status"]
                        method = b["method"]
                        cs = "COMPLETE" if yoy is not None else "PARTIAL"
                    elif yoy is not None:
                        status = yrec["data_status"] if yrec is not None else "ACTUAL"
                        method = "PUBLISHED_GROWTH_ONLY"
                        cs = "PUBLISHED_GROWTH_ONLY"
                    elif sh is not None:
                        status = spub[idx]["data_status"]
                        method = "PUBLISHED_SHARE_ONLY"
                        cs = "PARTIAL"
                    else:
                        status = (yy_pub.get(idx) or sy_pub[idx])["data_status"]
                        method = "PUBLISHED_YTD_ONLY"
                        cs = "PUBLISHED_GROWTH_ONLY"
                    pts[idx] = {
                        "period": fmt_period(f, idx), "frequency": f, "geography_id": g, "geography_scope_version": sc,
                        "customer_segment_id": seg,
                        "consumption_gwh": r(v), "consumption_gwh_per_day": r(v / days_in_period(f, idx)) if v is not None else None,
                        "yoy_pct": r(yoy), "mom_pct": r(mom), "qoq_pct": r(qoq),
                        "rolling_3m_yoy_pct": r(r3), "rolling_12m_gwh": r(r12), "share_pct": r(sh),
                        "yoy_ytd_pct": r(yy), "share_ytd_pct": r(shy),
                        "absolute_contribution_gwh": None, "contribution_pp": None,
                        "calculation_method": ";".join([method] + flags),
                        "data_status": status, "completeness_status": cs,
                        "source_record_ids": list(dict.fromkeys(ids)), "updated_at": None,
                        "_v": v, "_idx": idx,
                    }
                self.points[(g, seg, sc, f)] = pts
        self._contributions()
        # updated_at tất định: retrieved_at lớn nhất của bản ghi nguồn
        for pts in self.points.values():
            for p in pts.values():
                p["updated_at"] = updated_at_of(p["source_record_ids"])

    def _contributions(self):
        cache_group_check = set()
        for (g, seg, sc, f), pts in self.points.items():
            py = PER_YEAR[f]
            Tp = self.points.get((g, "TOTAL", sc, f), {})
            if seg == "TOTAL":
                for idx, p in pts.items():
                    prev = Tp.get(idx - py)
                    if p["_v"] is not None and prev is not None and prev["_v"] is not None and prev["_v"] > 0:
                        p["absolute_contribution_gwh"] = r(p["_v"] - prev["_v"])
                        p["contribution_pp"] = r((p["_v"] - prev["_v"]) / prev["_v"] * 100)
                continue
            if seg not in GROUP_SEGMENTS:
                continue
            gk = (g, sc, f)
            if gk in cache_group_check:
                continue
            cache_group_check.add(gk)
            groups = {s: self.points.get((g, s, sc, f), {}) for s in GROUP_SEGMENTS}
            all_idx = set().union(*[set(d) for d in groups.values()])
            for idx in sorted(all_idx):
                T0, T1 = Tp.get(idx - py), Tp.get(idx)
                cur = {s: groups[s].get(idx) for s in GROUP_SEGMENTS}
                old = {s: groups[s].get(idx - py) for s in GROUP_SEGMENTS}
                # tổng 5 nhóm so với TOTAL cùng kỳ (kiểm tra chất lượng)
                if T1 is not None and T1["_v"] and all(cur[s] is not None and cur[s]["_v"] is not None for s in GROUP_SEGMENTS):
                    ssum = sum(cur[s]["_v"] for s in GROUP_SEGMENTS)
                    diff = ssum - T1["_v"]
                    if abs(diff) > max(_tol(T1["_v"]), T1["_v"] * GROUP_SUM_TOL):
                        self.qc.add("warning", "group_sum_vs_total",
                                    f"{g}/{sc}/{T1['period']}: tổng 5 nhóm {ssum:.1f} khác TOTAL {T1['_v']:.1f} GWh "
                                    f"({diff:+.1f}, {diff / T1['_v'] * 100:+.2f}%)")
                need = (all(cur[s] is not None and cur[s]["_v"] is not None for s in GROUP_SEGMENTS)
                        and all(old[s] is not None and old[s]["_v"] is not None for s in GROUP_SEGMENTS)
                        and T0 is not None and T1 is not None and T0["_v"] and T1["_v"] is not None)
                if not need:
                    continue
                acs = {s: cur[s]["_v"] - old[s]["_v"] for s in GROUP_SEGMENTS}
                dT = T1["_v"] - T0["_v"]
                gap = sum(acs.values()) - dT
                tol = _tol(T0["_v"])
                if abs(gap) > tol:
                    self.qc.add("error", "contribution",
                                f"{g}/{sc}/{T1['period']}: tổng đóng góp 5 nhóm {sum(acs.values()):.1f} GWh khác tăng TOTAL "
                                f"{dT:.1f} GWh (lệch {gap:+.1f} > sai số làm tròn {tol:.1f}); không công bố breakdown đóng góp")
                    continue
                for s in GROUP_SEGMENTS:
                    p = cur[s]
                    p["absolute_contribution_gwh"] = r(acs[s])
                    p["contribution_pp"] = r(acs[s] / T0["_v"] * 100)
                    if abs(gap) > 1e-6:
                        p["calculation_method"] += f";CONTRIB_ROUNDING_DIFF={gap:+.3f}GWh"

    # ---------------------------------------------------------------- xuất
    def series_points(self):
        """Danh sách điểm phẳng, sắp xếp ổn định (bỏ trường nội bộ)."""
        order = {s: i for i, s in enumerate(SEGMENT_IDS)}
        forder = {f: i for i, f in enumerate(FREQS)}
        out = []
        for (g, seg, sc, f) in sorted(self.points, key=lambda k: (k[0], order[k[1]], k[2], forder[k[3]])):
            for idx in sorted(self.points[(g, seg, sc, f)]):
                p = {k: v for k, v in self.points[(g, seg, sc, f)][idx].items() if not k.startswith("_")}
                out.append(p)
        return out

    def iip_points(self):
        out = []
        for (seg, f) in sorted(self.iip):
            pts = []
            for idx in sorted(self.iip[(seg, f)]):
                x = self.iip[(seg, f)][idx]
                pts.append({"p": fmt_period(f, idx), "yoy": r(x["normalized_value"]),
                            "st": x["data_status"], "rec": x["uid"]})
            out.append({"seg": seg, "freq": f, "points": pts})
        return out


def _d(s):
    import datetime as dt
    return dt.date.fromisoformat(s)
