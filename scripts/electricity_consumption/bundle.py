# -*- coding: utf-8 -*-
"""Bản nhúng web: window.ELEC_CONSUMPTION (SCHEMA mục 8)."""
from __future__ import annotations

import collections
import hashlib
import json

from .common import (COMPLETE_SHORT, FREQ_SHORT, SEGMENTS, SEGMENT_IDS, STATUS_SHORT, TRACKED_SUM_COMPONENTS,
                     TRACKED_SUM_ID)

PREFIX = "window.ELEC_CONSUMPTION = "
HEADER = ("/* data/electricity-consumption.js — SINH TỰ ĐỘNG bởi scripts/electricity_consumption/build.py. "
          "Không sửa tay. Hợp đồng: data/electricity-consumption/SCHEMA.md */\n")


def source_id(rec) -> str:
    key = f"{rec.get('source_url')}|{rec.get('source_document')}|{rec.get('source_page')}"
    return "s" + hashlib.sha1(key.encode("utf-8")).hexdigest()[:8]


def build_bundle(points, iip_blocks, coverage_rows, rec_by_id, geo, current, built_at):
    sources = {}

    def src(rid):
        rec = rec_by_id.get(rid)
        if rec is None:
            return None
        sid = source_id(rec)
        if sid not in sources:
            sources[sid] = {"org": rec.get("source_organization"), "doc": rec.get("source_document"),
                            "url": rec.get("source_url"), "page": rec.get("source_page"),
                            "published_at": rec.get("publication_date")}
        return sid

    order = {s: i for i, s in enumerate(SEGMENT_IDS)}
    by_series = collections.OrderedDict()
    avail = set()
    for p in points:
        key = (p["geography_id"], p["customer_segment_id"], p["frequency"], p["geography_scope_version"])
        if p["consumption_gwh"] is not None or p["yoy_pct"] is not None:
            avail.add((p["geography_id"], p["geography_scope_version"]))
        by_series.setdefault(key, []).append(p)
    series = []
    for key in sorted(by_series, key=lambda k: (k[0], order[k[1]], "MQA".index(FREQ_SHORT[k[2]]), k[3])):
        g, seg, f, sc = key
        pts = []
        for p in by_series[key]:
            ids = [i for i in (src(x) for x in p["source_record_ids"]) if i]
            pts.append({
                "p": p["period"], "gwh": p["consumption_gwh"], "gpd": p["consumption_gwh_per_day"],
                "yoy": p["yoy_pct"], "mom": p["mom_pct"], "qoq": p["qoq_pct"],
                "r3": p["rolling_3m_yoy_pct"], "r12": p["rolling_12m_gwh"], "sh": p["share_pct"], "yy": p["yoy_ytd_pct"], "shy": p["share_ytd_pct"],
                "ac": p["absolute_contribution_gwh"], "cpp": p["contribution_pp"],
                "st": STATUS_SHORT[p["data_status"]], "cs": COMPLETE_SHORT[p["completeness_status"]],
                "src": list(dict.fromkeys(ids)),
            })
        series.append({"geo": g, "seg": seg, "freq": FREQ_SHORT[f], "scope": sc, "points": pts})

    iip = []
    for blk in iip_blocks:
        pts = []
        for p in blk["points"]:
            sid = src(p["rec"])
            pts.append({"p": p["p"], "yoy": p["yoy"], "st": STATUS_SHORT[p["st"]], "src": [sid] if sid else []})
        iip.append({"seg": blk["seg"], "freq": FREQ_SHORT[blk["freq"]], "points": pts})

    geographies = []
    seen = set()
    for row in geo.rows:
        gid, sc = row["geography_id"], row.get("scope_version")
        seen.add((gid, sc))
        a = (gid, sc) in avail
        geographies.append({
            "id": gid, "name_vi": row.get("geography_name"), "type": row.get("geography_type"),
            "scope_version": sc, "effective_from": row.get("effective_from"), "effective_to": row.get("effective_to"),
            "available": a,
            "note": row.get("note") or (None if a else "Chưa có số liệu điện thương phẩm đạt chuẩn nguồn cho đơn vị này"),
        })
    # đơn vị xuất hiện trong dữ liệu nhưng chưa có trong geography.json (vd công ty điện lực tỉnh)
    first_rec = {}
    for x in current:
        if str(x.get("customer_segment_id", "")).startswith("IIP_"):
            continue            # IIP là chỉ số kinh tế, không phải đơn vị điện
        first_rec.setdefault((x["geography_id"], x["geography_scope_version"]), x)
    for (gid, sc), x in sorted(first_rec.items()):
        if (gid, sc) in seen or gid == TRACKED_SUM_ID:
            continue
        if any(g == gid and s == sc for (g, s) in seen):
            continue
        seen.add((gid, sc))
        geographies.append({
            "id": gid, "name_vi": x.get("geography_name"), "type": x.get("geography_type"), "scope_version": sc,
            "effective_from": None, "effective_to": None, "available": (gid, sc) in avail,
            "note": "Chưa có trong geography.json; thông tin lấy từ bản ghi nguồn",
        })
    # tổng các đơn vị theo dõi: chỉ do pipeline tính
    ts_scopes = sorted({sc for (g, sc) in avail if g == TRACKED_SUM_ID})
    names = {g: geo.display_name(g) or g for g in TRACKED_SUM_COMPONENTS}
    note = ("Tổng " + ", ".join(TRACKED_SUM_COMPONENTS) + " do pipeline tính khi đủ cả năm đơn vị cùng kỳ; "
            "không thay thế EVN hay VN")
    if ts_scopes:
        for sc in ts_scopes:
            geographies.append({"id": TRACKED_SUM_ID, "name_vi": "Tổng các đơn vị đang theo dõi", "type": "AGGREGATE",
                                "scope_version": sc, "effective_from": None, "effective_to": None,
                                "available": True, "note": note})
    else:
        geographies.append({"id": TRACKED_SUM_ID, "name_vi": "Tổng các đơn vị đang theo dõi", "type": "AGGREGATE",
                            "scope_version": None, "effective_from": None, "effective_to": None, "available": False,
                            "note": note + "; chưa đủ dữ liệu để tổng hợp"})

    cov = []
    for c in coverage_rows:
        cov.append({"geo": c["geography_id"], "seg": c["customer_segment_id"], "freq": FREQ_SHORT[c["frequency"]],
                    "first": c["first_available_period"], "last": c["latest_available_period"],
                    "expected": c["expected_period_count"], "available": c["available_period_count"],
                    "missing": c["missing_period_count"], "pct": c["coverage_pct"],
                    "latest_pub": c["latest_publication_date"], "primary_source": c["primary_source"]})
    return {
        "schema": 1, "built_at": built_at, "unit": "GWh",
        "segments": [{"id": i, "name_vi": n, "color": c} for i, n, c in SEGMENTS],
        "geographies": geographies, "sources": dict(sorted(sources.items())),
        "series": series, "iip": iip, "coverage": cov,
    }


def render_js(bundle) -> str:
    return HEADER + PREFIX + json.dumps(bundle, ensure_ascii=False, separators=(",", ":")) + ";\n"


def parse_js(text):
    i = text.find(PREFIX)
    if i < 0:
        return None
    body = text[i + len(PREFIX):].strip()
    if body.endswith(";"):
        body = body[:-1]
    try:
        return json.loads(body)
    except ValueError:
        return None


def validate_bundle(b):
    """Kiểm bản nhúng trước khi ghi; trả danh sách lỗi (rỗng = hợp lệ)."""
    errs = []
    for k in ("schema", "built_at", "unit", "segments", "geographies", "sources", "series", "iip", "coverage"):
        if k not in b:
            errs.append(f"thiếu khóa {k}")
    if errs:
        return errs
    if [s["id"] for s in b["segments"]] != SEGMENT_IDS:
        errs.append("segments sai thứ tự/thiếu")
    colors = {i: c for i, _n, c in SEGMENTS}
    for s in b["segments"]:
        if s["color"] != colors[s["id"]]:
            errs.append(f"màu nhóm {s['id']} sai")
    gids = {(g["id"], g["scope_version"]) for g in b["geographies"]}
    for s in b["series"]:
        if s["freq"] not in ("M", "Q", "A"):
            errs.append("freq sai")
        if s["seg"] not in SEGMENT_IDS:
            errs.append(f"seg sai {s['seg']}")
        if not s["points"]:
            errs.append("series rỗng")
        for p in s["points"]:
            for k in ("gwh", "gpd", "r12"):
                if p[k] is not None and p[k] < 0:
                    errs.append(f"giá trị âm {s['geo']}/{s['seg']}/{p['p']}")
            for sid in p["src"]:
                if sid not in b["sources"]:
                    errs.append(f"nguồn {sid} không có trong sources")
    return errs[:50]
