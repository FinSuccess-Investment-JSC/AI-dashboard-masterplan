#!/usr/bin/env python3
"""Tiến độ dự án dầu khí thượng nguồn (Dầu khí › Thượng nguồn VN › 1.1): kiểm data/oil-projects/projects.json, ghi data/oil-projects.js.

Dữ liệu nhập tay có trích dẫn (xem "note" trong projects.json). Script chỉ kiểm và xuất bản gọn cho dashboard:
  * ngày đúng định dạng theo độ chính xác (YYYY-MM-DD | YYYY-MM | YYYY-Qn | YYYY | YYYY/YYYY), không tự đổi quý/năm thành ngày;
  * state, status, product trong danh mục; mỗi mốc có nguồn trong "sources";
  * lịch sử điều chỉnh (revisions) giữ nguyên, không ghi đè.
Lỗi thì dừng và không ghi file (giữ bản cũ).

    python scripts/build_oil_projects.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/oil-projects/projects.json'
OUT = ROOT / 'data/oil-projects.js'
DATE = re.compile(r'^(\d{4}-\d{2}-\d{2}|\d{4}-\d{2}|\d{4}-Q[1-4]|\d{4}|\d{4}/\d{4})$')
STATE = {'done', 'ongoing', 'plan', 'unconfirmed', 'indicative'}
STATUS = {'done', 'ongoing', 'planned', 'undetermined'}
PRODUCT = {'oil', 'gas'}


def main():
    d = json.loads(SRC.read_text(encoding='utf-8'))
    err = []
    for p in d['projects']:
        if p['status'] not in STATUS: err.append(f"{p['id']}: status {p['status']}")
        if p['product'] not in PRODUCT: err.append(f"{p['id']}: product {p['product']}")
        for m in p['milestones']:
            for k in ('date', 'from', 'to'):
                if k in m and not DATE.match(m[k]): err.append(f"{p['id']}: {k} {m[k]}")
            if 'date' not in m and not ('from' in m and 'to' in m): err.append(f"{p['id']}: mốc thiếu ngày")
            if m['state'] not in STATE: err.append(f"{p['id']}: state {m['state']}")
            if m['src'] not in d['sources']: err.append(f"{p['id']}: nguồn {m['src']}")
        for r in p.get('revisions', []):
            if r['src'] not in d['sources']: err.append(f"{p['id']}: nguồn revision {r['src']}")
    if err:
        sys.exit('Lỗi dữ liệu dự án:\n  ' + '\n  '.join(err))
    OUT.write_bytes(('window.OIL_PROJECTS=' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n').encode('utf-8'))
    print(f"oil-projects: {len(d['projects'])} dự án, ghi {OUT.relative_to(ROOT)}")


if __name__ == '__main__':
    main()
