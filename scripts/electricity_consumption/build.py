#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
electricity_consumption — CLI của pipeline "Nhu cầu sử dụng điện".

  python scripts/electricity_consumption/build.py              # cập nhật nguồn (adapter) rồi dựng lại mọi bảng
  python scripts/electricity_consumption/build.py --offline    # chỉ dựng lại từ raw/*.json
  python scripts/electricity_consumption/build.py --sources evn_news --max-docs 20

Luồng: discover → ingest → extract (adapter, sources/) → normalize → validate → upsert → derive → bundle.
Đầu ra: geography.json (đọc, không ghi), timeseries.json, coverage.json, revisions.json, QC.md, qc.json,
data/electricity-consumption.js. Hợp đồng: data/electricity-consumption/SCHEMA.md; mô tả: PIPELINE.md.

Mã thoát: 0 ok | 2 lỗi mạng ở bước cập nhật nguồn (vẫn dựng lại từ raw hiện có)
          3 số bản ghi nạp giảm so với lần trước (không ghi, dùng --force để ép)
          4 bảng đầu ra không qua kiểm schema (không ghi) | 1 lỗi khác
"""
from __future__ import annotations

import argparse
import json
import os
import sys

if __package__ in (None, ""):          # chạy trực tiếp: python scripts/electricity_consumption/build.py
    sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
    __package__ = "electricity_consumption"

from electricity_consumption import bundle as bundle_mod                      # noqa: E402
from electricity_consumption.common import (Paths, now_iso, read_json, write_json,  # noqa: E402
                                            write_text)
from electricity_consumption.coverage import build_coverage                     # noqa: E402
from electricity_consumption.derive import Derivation                           # noqa: E402
from electricity_consumption.geography import Geography                         # noqa: E402
from electricity_consumption.ingest import load_raw                             # noqa: E402
from electricity_consumption.qc import QC                                       # noqa: E402
from electricity_consumption.upsert import upsert                               # noqa: E402

TS_KEYS = ["period", "frequency", "geography_id", "geography_scope_version", "customer_segment_id",
           "consumption_gwh", "consumption_gwh_per_day", "yoy_pct", "mom_pct", "qoq_pct", "rolling_3m_yoy_pct",
           "rolling_12m_gwh", "share_pct", "yoy_ytd_pct", "share_ytd_pct", "absolute_contribution_gwh", "contribution_pp", "calculation_method",
           "data_status", "completeness_status", "source_record_ids", "updated_at"]
COV_KEYS = ["geography_id", "customer_segment_id", "frequency", "first_available_period", "latest_available_period",
            "expected_period_count", "available_period_count", "missing_period_count", "coverage_pct",
            "latest_publication_date", "primary_source"]


# ------------------------------------------------------------------ ghi file chỉ khi nội dung đổi
def _strip(o, drop):
    if isinstance(o, dict):
        return {k: _strip(v, drop) for k, v in o.items() if k not in drop}
    if isinstance(o, list):
        return [_strip(x, drop) for x in o]
    return o


def write_json_if_changed(path, obj, drop=("updated_at", "built_at"), indent=2):
    old = read_json(path, None)
    if old is not None and _strip(old, drop) == _strip(obj, drop):
        return False
    write_json(path, obj, indent=indent)
    return True


def write_lines_json(path, rows):
    """Mỗi điểm một dòng (diff gọn)."""
    old = read_json(path, None)
    if old is not None and old == rows:
        return False
    text = "[\n" + ",\n".join("  " + json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows) + "\n]\n" \
        if rows else "[]\n"
    write_text(path, text)
    return True


def _check_outputs(ts, cov, b):
    errs = []
    for p in ts:
        if list(p.keys()) != TS_KEYS:
            errs.append(f"timeseries sai khóa: {p.get('period')}")
            break
        if p["consumption_gwh"] is not None and p["consumption_gwh"] < 0:
            errs.append("consumption_gwh âm")
        if p["consumption_gwh"] == 0:
            errs.append(f"consumption_gwh = 0 ({p['geography_id']}/{p['customer_segment_id']}/{p['period']}): không được thay thiếu bằng 0")
    for c in cov:
        if list(c.keys()) != COV_KEYS:
            errs.append("coverage sai khóa")
            break
    errs += bundle_mod.validate_bundle(b)
    return errs


def compute(paths: Paths, qc: QC, built_at: str):
    """Dựng toàn bộ bảng từ raw. Không ghi file. Trả dict kết quả."""
    geo = Geography.load(paths.geography)
    accepted = load_raw(paths, geo, qc)
    prev_rev = read_json(paths.revisions, None)
    current, versions_by_key, rev_doc = upsert(accepted, prev_rev, qc)
    d = Derivation(current, versions_by_key, geo, qc)
    d.build_bases()
    rec_by_id = {x["uid"]: x for x in current}

    def updated_at_of(ids):
        vals = [rec_by_id[i].get("retrieved_at") for i in ids if i in rec_by_id and rec_by_id[i].get("retrieved_at")]
        return max(vals) if vals else None

    d.build_points(updated_at_of)
    points = d.series_points()
    iip = d.iip_points()
    cov = build_coverage(points, iip, rec_by_id)
    b = bundle_mod.build_bundle(points, iip, cov, rec_by_id, geo, current, built_at)

    # --- QC bổ sung
    qc.stats["series_points"] = len(points)
    qc.stats["series"] = len(b["series"])
    qc.stats["iip_points"] = sum(len(x["points"]) for x in iip)
    scopes = {}
    for p in points:
        scopes.setdefault(p["geography_id"], set()).add(p["geography_scope_version"])
    for g, sc in sorted(scopes.items()):
        if len(sc) > 1:
            qc.add("warning", "scope", f"{g}: dữ liệu có {len(sc)} scope_version ({', '.join(sorted(sc))}); "
                   f"mỗi scope là một chuỗi riêng, không nối/tính tăng trưởng xuyên mốc")
        if g != "TRACKED_SUM" and not geo.known(g):
            qc.add("info", "geography", f"{g}: có dữ liệu nhưng chưa có trong geography.json")
    rows = {}
    for p in points:
        if p["frequency"] == "MONTHLY" and p["consumption_gwh"] is not None:
            y = p["period"][:4]
            row = rows.setdefault((p["geography_id"], y), {"geography": p["geography_id"], "year": y,
                                                           "TOTAL": 0, "groups_all5": 0, "_g": {}})
            if p["customer_segment_id"] == "TOTAL":
                row["TOTAL"] += 1
            else:
                row["_g"].setdefault(p["period"], set()).add(p["customer_segment_id"])
    table = []
    for k in sorted(rows):
        row = rows[k]
        row["groups_all5"] = sum(1 for s in row["_g"].values() if len(s) == 5)
        row.pop("_g")
        table.append(row)
    qc.tables["Số tháng có sản lượng theo đơn vị × năm (TOTAL; đủ 5 nhóm)"] = table
    pend = read_json(paths.pending, {"items": []})
    n_pend = sum(1 for i in pend.get("items", []) if i.get("status") == "pending_review")
    if n_pend:
        qc.add("info", "pending_review", f"{n_pend} mục chờ review trong pending_review.json (adapter không chắc kỳ/phạm vi; không nạp)")
    return {"geo": geo, "accepted": accepted, "current": current, "rev_doc": rev_doc, "points": points,
            "iip": iip, "coverage": cov, "bundle": b}


def run_build(paths: Paths, force=False, quiet=False):
    """Trả mã thoát."""
    built_at = now_iso()
    qc = QC()
    res = compute(paths, qc, built_at)
    ts, cov, b = res["points"], res["coverage"], res["bundle"]
    errs = _check_outputs(ts, cov, b)
    if errs:
        qc.add("error", "record_warning", "Kiểm schema đầu ra thất bại: " + "; ".join(errs[:5]))
        qc.write(paths, built_at)
        print("LỖI schema đầu ra, không ghi bảng:", errs[:5], file=sys.stderr)
        return 4
    state = read_json(paths.state, {}) or {}
    n = len(res["accepted"])
    if not force and state.get("records_accepted", 0) > n:
        msg = f"số bản ghi nạp giảm ({state.get('records_accepted')} → {n}); không ghi (dùng --force để ép)"
        qc.add("error", "record_warning", msg)
        qc.write(paths, built_at)
        print("CẢNH BÁO:", msg, file=sys.stderr)
        return 3
    changed = []
    if write_lines_json(paths.timeseries, ts):
        changed.append("timeseries.json")
    if write_json_if_changed(paths.coverage, cov, drop=()):
        changed.append("coverage.json")
    if write_json_if_changed(paths.revisions, res["rev_doc"]):
        changed.append("revisions.json")
    old_b = bundle_mod.parse_js(open(paths.bundle_path, encoding="utf-8").read()) if os.path.exists(paths.bundle_path) else None
    if old_b is None or _strip(old_b, ("built_at",)) != _strip(b, ("built_at",)):
        write_text(paths.bundle_path, bundle_mod.render_js(b))
        changed.append(os.path.basename(paths.bundle_path))
    if state.get("records_accepted") != n:
        write_json(paths.state, {"records_accepted": n, "updated_at": built_at})
    # QC.md: ghi lại chỉ khi nội dung (không kể dòng thời điểm) đổi
    def _no_ts(t):
        return "\n".join(ln for ln in t.splitlines() if not ln.startswith("Dựng lúc:"))
    old_md = open(paths.qc_md, encoding="utf-8").read() if os.path.exists(paths.qc_md) else None
    if old_md is None or _no_ts(old_md) != _no_ts(qc.to_markdown(built_at)):
        qc.write(paths, built_at)
        changed.append("QC.md")
    if not quiet:
        s = qc.stats
        print(f"[electricity_consumption] raw={s.get('raw_files', 0)} file, đọc {s.get('records_read', 0)}, "
              f"nạp {s.get('records_accepted', 0)}, loại {s.get('records_rejected', 0)}, "
              f"bản ghi trùng bỏ {s.get('records_duplicate_dropped', 0)}, khóa có revision {s.get('keys_with_revision', 0)}; "
              f"điểm chuỗi {s.get('series_points', 0)}, series {s.get('series', 0)}, IIP {s.get('iip_points', 0)}; "
              f"lỗi QC {qc.count('error')}, cảnh báo {qc.count('warning')}. Đã ghi: {', '.join(changed) or 'không đổi'}")
    return 0


def run_update(paths: Paths, only=None, max_docs=12, recheck=False):
    """Cập nhật từ nguồn (adapter). Trả (mã thoát, thống kê)."""
    from electricity_consumption.fetch import Fetcher, NetworkError
    from electricity_consumption.sources import ADAPTERS
    from electricity_consumption.update import run_adapter
    qc = QC()
    fetcher = Fetcher()
    code, out = 0, []
    for key, cls in ADAPTERS.items():
        if only and key not in only:
            continue
        try:
            st = run_adapter(cls(), paths, fetcher, qc, max_docs=max_docs, recheck=recheck)
            out.append(st)
            print(f"[update:{key}] {json.dumps(st, ensure_ascii=False)}")
        except NetworkError as e:
            print(f"[update:{key}] lỗi mạng, giữ dữ liệu cũ: {e}", file=sys.stderr)
            code = 2
    for i in qc.issues:
        print(f"  {i['level']}: {i['msg']}", file=sys.stderr)
    return code, out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--offline", action="store_true", help="không tải nguồn, chỉ dựng lại từ raw/")
    ap.add_argument("--no-build", action="store_true", help="chỉ cập nhật nguồn, không dựng bảng")
    ap.add_argument("--sources", default="", help="danh sách adapter, cách nhau dấu phẩy (mặc định: tất cả)")
    ap.add_argument("--max-docs", type=int, default=12, help="số bài tải tối đa mỗi nguồn mỗi lượt")
    ap.add_argument("--recheck", action="store_true", help="tải lại cả bài đã xử lý")
    ap.add_argument("--force", action="store_true", help="ghi dù số bản ghi nạp giảm")
    ap.add_argument("--data-dir", default="", help="thư mục data/electricity-consumption thay thế (dùng cho thử nghiệm)")
    a = ap.parse_args(argv)
    if a.data_dir:
        base = os.path.abspath(a.data_dir)
        paths = Paths(base, os.path.join(os.path.dirname(base), "electricity-consumption.js"))
    else:
        paths = Paths.default()
    code = 0
    try:
        if not a.offline:
            code, _ = run_update(paths, [s for s in a.sources.split(",") if s], a.max_docs, a.recheck)
        if not a.no_build:
            bc = run_build(paths, force=a.force)
            code = bc or code
    except Exception as e:  # noqa: BLE001
        print(f"LỖI: {type(e).__name__}: {e}", file=sys.stderr)
        raise
    return code


if __name__ == "__main__":
    sys.exit(main())
