# -*- coding: utf-8 -*-
"""Vòng cập nhật tự động: discover → ingest → extract (adapter) → ghi raw/auto_<key>.json.

Tài liệu gốc lưu độc lập dưới data/electricity-consumption/documents/:
  index.json            url → {sha256, bytes, fetched_at, publication_date, status, text_file, ...}
  text/<sha16>.txt      bản trích text (chỉ bài liên quan, tránh phình repo)
  pdf/<sha16>.pdf       PDF gốc, chỉ khi < 3 MB
Kỳ lấy theo NỘI DUNG. Không rõ → pending_review.json (không nạp).
"""
from __future__ import annotations

import hashlib
import os

from .common import Paths, now_iso, read_json, write_json, write_text
from .fetch import Fetcher, NetworkError
from .qc import QC
from .sources.base import SourceAdapter

PDF_KEEP_MAX = 3 * 1024 * 1024


def _load_docs(paths):
    d = read_json(os.path.join(paths.documents_dir, "index.json"), None)
    return d if isinstance(d, dict) and "documents" in d else {"schema": 1, "documents": {}}


def _load_pending(paths):
    d = read_json(paths.pending, None)
    return d if isinstance(d, dict) and "items" in d else {"schema": 1, "items": []}


def _merge_raw(path, key, new_records):
    """Thêm bản ghi mới vào raw/auto_<key>.json; không xóa/ghi đè bản cũ; số khác cùng id → revision_id+1."""
    doc = read_json(path, None)
    if not isinstance(doc, dict) or not isinstance(doc.get("records"), list):
        doc = {"source_key": f"auto_{key}", "schema": 1, "retrieved_at": None, "records": []}
    existing = {}
    for r in doc["records"]:
        existing.setdefault(r["id"], []).append(r)
    added = 0
    for r in new_records:
        olds = existing.get(r["id"], [])
        if any(o.get("original_value") == r.get("original_value") and o.get("original_unit") == r.get("original_unit")
               for o in olds):
            continue
        if olds:
            r = dict(r, revision_id=max(o.get("revision_id") or 1 for o in olds) + 1)
        doc["records"].append(r)
        existing.setdefault(r["id"], []).append(r)
        added += 1
    if added:
        doc["retrieved_at"] = now_iso()
        write_json(path, doc)
    return added


def run_adapter(adapter: SourceAdapter, paths: Paths, fetcher: Fetcher, qc: QC, max_docs=12, recheck=False):
    """Trả dict thống kê. Raise NetworkError chỉ khi mọi trang chỉ mục đều lỗi."""
    docs = _load_docs(paths)
    pending = _load_pending(paths)
    stats = {"source": adapter.key, "index_ok": 0, "candidates": 0, "fetched": 0, "extracted_docs": 0,
             "records_added": 0, "pending_added": 0, "errors": 0}

    # 1) discover
    refs = []
    for page in adapter.index_pages:
        try:
            html, _raw, _ct = fetcher.get_text(page.url)
        except NetworkError as e:
            qc.add("warning", "adapter", f"{adapter.key}: không tải được trang chỉ mục {page.label or page.url}: {e}")
            continue
        stats["index_ok"] += 1
        refs += adapter.list_articles(html, page)
    if stats["index_ok"] == 0:
        raise NetworkError(f"{adapter.key}: mọi trang chỉ mục đều lỗi")
    uniq = {}
    for r in refs:
        uniq.setdefault(r.url, r)
    new = [r for r in uniq.values()
           if adapter.is_candidate(r) and (recheck or docs["documents"].get(r.url, {}).get("status") in (None, "error"))]
    stats["candidates"] = len(new)

    # 2) ingest + 3) extract
    all_records = []
    for ref in new[:max_docs]:
        entry = {"url": ref.url, "title": ref.title, "status": "error", "fetched_at": now_iso()}
        try:
            html, raw, ctype = fetcher.get_text(ref.url)
            doc = adapter.parse_document(ref, html, raw, ctype)
        except Exception as e:   # noqa: BLE001 — một bài lỗi không chặn cả lượt
            stats["errors"] += 1
            entry["error"] = str(e)[:200]
            docs["documents"][ref.url] = entry
            qc.add("warning", "adapter", f"{adapter.key}: lỗi bài {ref.url}: {e}")
            continue
        stats["fetched"] += 1
        sha16 = doc.sha256[:16]
        entry.update({"title": doc.title, "sha256": doc.sha256, "bytes": len(raw), "content_type": ctype,
                      "publication_date": doc.publication_date, "source_key": adapter.key})
        if "pdf" in (ctype or "").lower() and len(raw) < PDF_KEEP_MAX:
            p = os.path.join(paths.documents_dir, "pdf", sha16 + ".pdf")
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, "wb") as f:
                f.write(raw)
            entry["pdf_file"] = f"pdf/{sha16}.pdf"
        if not adapter.is_relevant(doc):
            entry["status"] = "irrelevant"
            docs["documents"][ref.url] = entry
            continue
        write_text(os.path.join(paths.documents_dir, "text", sha16 + ".txt"), doc.text)
        entry["text_file"] = f"text/{sha16}.txt"
        res = adapter.extract(doc)
        entry["n_records"] = len(res.records)
        entry["status"] = "extracted" if res.records else ("pending_review" if res.pending else "no_data")
        entry["notes"] = res.notes[:10]
        docs["documents"][ref.url] = entry
        all_records += res.records
        if res.records:
            stats["extracted_docs"] += 1
        known = {(i["url"], i["snippet"]) for i in pending["items"]}
        for p in res.pending:
            if (doc.url, p["snippet"]) in known:
                continue
            pending["items"].append({"url": doc.url, "title": doc.title, "publication_date": doc.publication_date,
                                     "reason": p["reason"], "snippet": p["snippet"], "detected_at": now_iso(),
                                     "status": "pending_review"})
            stats["pending_added"] += 1
    if all_records:
        stats["records_added"] = _merge_raw(os.path.join(paths.raw_dir, f"auto_{adapter.key}.json"),
                                            adapter.key, all_records)
    if stats["fetched"] or stats["errors"]:
        docs["updated_at"] = now_iso()
        write_json(os.path.join(paths.documents_dir, "index.json"), docs)
    if stats["pending_added"]:
        pending["updated_at"] = now_iso()
        write_json(paths.pending, pending)
    return stats
