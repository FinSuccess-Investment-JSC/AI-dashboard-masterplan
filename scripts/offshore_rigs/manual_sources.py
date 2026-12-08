"""Phần chung cho các nguồn KHÔNG tự tải được (S&P Global Petrodata, Baker Hughes, nguồn bổ sung).

Mỗi collector làm hai việc:
1. probe(): gửi một request thường (không giả trình duyệt, không vượt chặn) để ghi nhận nguồn có truy cập được không.
   403/CAPTCHA/Cloudflare → SOURCE_UNAVAILABLE, lưu vào trạng thái; không thử lách.
2. load_manual(): đọc observation nhập tay có trích dẫn trong data/offshore-rigs/raw/<nguồn>/manual/*.json.
   Chỉ nhập số khi đã MỞ trang gốc (không dùng đoạn trích tìm kiếm, không đọc số từ ảnh biểu đồ). File có dạng
     {"observations": [{...đủ trường common.SCHEMA..., "source_url": "...", "source_excerpt": "đoạn văn/bảng gốc chứa số"}]}
   Dòng thiếu source_url hoặc source_excerpt bị loại và ghi vào ghi chú rà soát.
"""
from __future__ import annotations

import re
from pathlib import Path

from common import RAW, SCHEMA, fetch, log, now_iso, read_json

BLOCK_MARKERS = ('Access Denied', 'Just a moment', 'Enable JavaScript and cookies', 'captcha', 'cf-chl')


def probe(urls: list[str]) -> dict:
    res = {}
    for u in urls:
        code, text, err = fetch(u)
        blocked = code in (401, 403, 429) or (text is not None and any(m.lower() in text[:5000].lower() for m in BLOCK_MARKERS))
        res[u] = {'http_status': code, 'ok': code == 200 and not blocked, 'blocked': blocked, 'error': err, 'checked_at': now_iso(),
                  'bytes': len(text) if text else 0}
        log.info('probe %s → %s%s', u, code, ' (bị chặn, ghi SOURCE_UNAVAILABLE)' if blocked else '')
        res[u]['_text'] = text if res[u]['ok'] else None
    return res


def load_manual(source_dir: str) -> tuple[list[dict], list[dict]]:
    out, review = [], []
    for p in sorted((RAW / source_dir / 'manual').glob('*.json')):
        data = read_json(p, {}) or {}
        for i, o in enumerate(data.get('observations', [])):
            if not o.get('source_url') or not o.get('source_excerpt'):
                review.append({'file': str(p.name), 'row': i, 'issue': 'thiếu source_url hoặc source_excerpt — bỏ qua'})
                continue
            if not re.search(re.escape(str(o.get('value')).rstrip('0').rstrip('.')), o['source_excerpt'].replace(',', '')):
                review.append({'file': str(p.name), 'row': i, 'issue': 'giá trị không thấy trong đoạn trích gốc — cần kiểm lại'})
            out.append({k: o.get(k) for k in SCHEMA})
    return out, review


def manual_dir(source_dir: str) -> Path:
    d = RAW / source_dir / 'manual'
    d.mkdir(parents=True, exist_ok=True)
    return d
