# -*- coding: utf-8 -*-
"""Tách trùng + revision. Cùng khóa kỳ → nhiều phiên bản; giữ lịch sử, không ghi đè mất số cũ."""
from __future__ import annotations

import collections

from .common import now_iso
from .qc import QC


def version_key(r) -> str:
    return "|".join([r["geography_id"], r.get("customer_segment_id") or "NONE", r["geography_scope_version"],
                     r["frequency"], r["period_end"] if r["period_type"] == "YTD" else r["period_start"], r["period_type"], r["metric_type"]])


def _order(r):
    return (r.get("publication_date") or "", r.get("revision_id") or 0, r.get("retrieved_at") or "")


def _vkey(r):
    return (r["uid"], round(r["normalized_value"], 6), r.get("revision_id") or 0)


def _compact(r, current):
    return {
        "record_id": r["uid"], "publication_date": r.get("publication_date"), "revision_id": r.get("revision_id"),
        "original_value": r.get("original_value"), "original_unit": r.get("original_unit"),
        "normalized_value": r["normalized_value"], "data_status": r.get("data_status"),
        "source_url": r.get("source_url"), "source_file": r.get("source_file"),
        "retrieved_at": r.get("retrieved_at"), "current": current,
    }


def upsert(accepted, prev_revisions, qc: QC):
    """Trả (current_records, versions_by_key, revisions_doc).

    current_records: mỗi khóa một bản (mới nhất theo publication_date/revision_id/retrieved_at).
    versions_by_key: khóa → danh sách giá trị chuẩn hóa khác nhau (để derive biết điều chỉnh chưa đối chiếu).
    """
    # 1) bỏ trùng thuần túy (cùng id, cùng số) từ nhiều file
    seen = {}
    unique = []
    dup_dropped = 0
    for r in accepted:
        k = _vkey(r)
        if k in seen:
            dup_dropped += 1
            first = seen[k]
            if first["source_file"] != r["source_file"]:
                qc.add("info", "duplicate_source",
                       f"{r['uid']}: cùng số ở {first['source_file']} và {r['source_file']}; giữ một bản",
                       id=r["id"])
            continue
        seen[k] = r
        unique.append(r)
    qc.stats["records_duplicate_dropped"] = dup_dropped

    # 2) cùng id nhưng khác số → xung đột nguồn (lưu cả hai như revision)
    by_id = collections.defaultdict(list)
    for r in unique:
        by_id[r["uid"]].append(r)
    for rid, rs in by_id.items():
        vals = {round(x["normalized_value"], 6) for x in rs}
        if len(rs) > 1 and len(vals) > 1:
            qc.add("error", "duplicate_source",
                   f"{rid}: cùng id nhưng khác số ({', '.join(str(round(v, 3)) for v in sorted(vals))}) "
                   f"ở {', '.join(sorted({x['source_file'] for x in rs}))}; giữ cả hai trong revisions.json, "
                   f"dùng bản có retrieved_at/revision_id mới hơn", id=rid)

    # 3) nhóm theo khóa kỳ
    groups = collections.defaultdict(list)
    unmapped = 0
    for r in unique:
        if not r.get("customer_segment_id"):
            unmapped += 1
            qc.add("info", "unmapped_segment",
                   f"{r['id']}: nhóm gốc {r.get('customer_segment_original')!r} chưa map chuẩn, không đưa vào chuỗi",
                   id=r["id"])
            continue
        groups[version_key(r)].append(r)
    qc.stats["records_unmapped_segment"] = unmapped

    current, versions_by_key = [], {}
    rev_doc_keys = (prev_revisions or {}).get("keys", {}) if isinstance(prev_revisions, dict) else {}
    out_keys = {}
    for k in sorted(groups):
        rs = sorted(groups[k], key=_order)
        cur = rs[-1]
        current.append(cur)
        distinct = sorted({round(x["normalized_value"], 6) for x in rs})
        versions_by_key[k] = distinct
        # hợp lịch sử cũ + hiện tại; giữ cả số cũ đã biến mất khỏi raw
        merged = {}
        for v in rev_doc_keys.get(k, {}).get("versions", []):
            mk = (v.get("record_id"), round(v.get("normalized_value", 0), 6), v.get("revision_id") or 0)
            v = dict(v)
            v["current"] = False
            v["in_raw"] = False
            merged[mk] = v
        for x in rs:
            c = _compact(x, x is cur)
            c["in_raw"] = True
            merged[_vkey(x)] = c
        versions = sorted(merged.values(), key=lambda v: (v.get("publication_date") or "", v.get("revision_id") or 0,
                                                          v.get("retrieved_at") or ""))
        distinct_all = {round(v["normalized_value"], 6) for v in versions}
        out_keys[k] = {"versions": versions, "changed": len(distinct_all) > 1}
        if len(distinct_all) > 1:
            old, new = versions[-2]["normalized_value"], versions[-1]["normalized_value"]
            pct = (new / old - 1) * 100 if old else None
            qc.add("warning" if (pct is None or abs(pct) > 2) else "info", "revision",
                   f"{k}: có {len(versions)} phiên bản, số mới nhất {new:g} so với trước đó {old:g}"
                   + (f" ({pct:+.2f}%)" if pct is not None else ""), key=k)
    # khóa chỉ còn trong lịch sử cũ (raw không còn): vẫn giữ
    for k, v in rev_doc_keys.items():
        if k not in out_keys:
            vv = [dict(x, current=False, in_raw=False) for x in v.get("versions", [])]
            out_keys[k] = {"versions": vv, "changed": v.get("changed", False)}
    qc.stats["keys_with_revision"] = sum(1 for v in out_keys.values() if v["changed"])
    doc = {"schema": 1, "updated_at": now_iso(), "keys": out_keys}
    return current, versions_by_key, doc
