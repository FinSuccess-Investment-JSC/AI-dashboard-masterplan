# -*- coding: utf-8 -*-
"""Đọc mọi raw/*.json, validate từng bản ghi (bỏ file không có/rỗng/hỏng)."""
from __future__ import annotations

import collections
import glob
import json
import os

from .aliases import apply_aliases
from .common import Paths
from .geography import Geography
from .qc import QC
from .validate import validate_record


def _load_file(path):
    with open(path, "r", encoding="utf-8") as f:
        txt = f.read()
    if not txt.strip():
        return None
    return json.loads(txt)


def load_raw(paths: Paths, geo: Geography, qc: QC):
    """Trả (accepted_records, stats). Mỗi record có thêm `source_file`, `source_key`."""
    accepted = []
    per_file = collections.OrderedDict()
    read_total = 0
    alias_n = {}
    agg = collections.OrderedDict()     # (file, cảnh báo) -> [id] — gộp để QC không dài hàng trăm dòng giống nhau
    for path in sorted(glob.glob(os.path.join(paths.raw_dir, "*.json"))):
        name = os.path.basename(path)
        try:
            doc = _load_file(path)
        except (ValueError, OSError) as e:
            qc.add("error", "record_warning", f"{name}: không đọc được JSON ({e}); bỏ qua file")
            continue
        if doc is None:
            continue
        recs = doc.get("records") if isinstance(doc, dict) else doc
        if not isinstance(recs, list) or not recs:
            continue
        skey = doc.get("source_key") if isinstance(doc, dict) else None
        d = per_file.setdefault(name, {"read": 0, "accepted": 0, "rejected": 0})
        for i, rec in enumerate(recs):
            d["read"] += 1
            read_total += 1
            rec, ali = apply_aliases(rec)
            for c in ali:
                alias_n[c] = alias_n.get(c, 0) + 1
            r, errs, warns = validate_record(rec, geo)
            rid = rec.get("id") if isinstance(rec, dict) else None
            if r is None:
                d["rejected"] += 1
                qc.rejected.append({"file": name, "index": i, "id": rid, "reasons": errs})
                continue
            for w in warns:
                agg.setdefault((name, w), []).append(r["id"])
            r["source_file"] = name
            r["source_key"] = skey or os.path.splitext(name)[0]
            accepted.append(r)
            d["accepted"] += 1
    for c, n in sorted(alias_n.items()):
        qc.add("info", "alias", f"quy đổi nhãn nguồn ngoài về nhãn chuẩn: {c} ({n} bản ghi)")
    for (name, w), ids in agg.items():
        qc.add("warning", "record_warning", f"{name}: {len(ids)} bản ghi — {w} (vd {ids[0]}" +
               (f"; {ids[1]}" if len(ids) > 1 else "") + ")", file=name, n=len(ids), ids=ids[:20])
    qc.stats["raw_files"] = len(per_file)
    qc.stats["records_read"] = read_total
    qc.stats["records_accepted"] = len(accepted)
    qc.stats["records_rejected"] = len(qc.rejected)
    qc.stats["per_file"] = per_file
    return accepted
