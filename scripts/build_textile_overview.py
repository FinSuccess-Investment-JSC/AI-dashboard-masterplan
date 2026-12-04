#!/usr/bin/env python3
"""Build data/textile-overview.js từ data/textile/overview.json (Dệt may · Tổng quan › Bản đồ ngành 0.1–0.4).

Kiểm: công đoạn của lane nhập/xuất có trong chain.stages; ma trận mô hình đủ cột;
doanh nghiệp: cột công đoạn hợp lệ, kiểu chỉ direct/subsidiary/associate, mỗi mã có ít nhất một nguồn.
Phạm vi hoạt động chỉ nhập khi đã xác minh qua báo cáo thường niên, BCTC, website doanh nghiệp.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'textile' / 'overview.json'
OUT = ROOT / 'data' / 'textile-overview.js'
TYPES = {'direct', 'subsidiary', 'associate'}


def validate(d):
    errs = []
    ch = d['chain']
    keys = {s['k'] for s in ch['stages']}
    for b in ch.get('imports', []):
        if b['to'] not in keys:
            errs.append(f"imports {b['k']}: công đoạn {b['to']} không có")
    for b in ch.get('exports', []):
        if b['from'] not in keys:
            errs.append(f"exports {b['k']}: công đoạn {b['from']} không có")
    m = d['models']
    for r in m['rows']:
        if len(r['on']) != len(m['cols']):
            errs.append(f"models {r['k']}: số ô khác số cột")
    ex = d['exposure']
    cols = {c['k'] for c in ex['cols']}
    seen = set()
    for co in ex['companies']:
        t = co.get('ticker')
        if t in seen:
            errs.append(f'{t}: trùng mã')
        seen.add(t)
        if not co.get('sources'):
            errs.append(f'{t}: thiếu nguồn')
        st = co.get('stages') or {}
        if not any(st.values()):
            errs.append(f'{t}: không có công đoạn nào')
        for k, v in st.items():
            if k not in cols:
                errs.append(f'{t}: cột {k} không có')
            elif v is not None and v.get('type') not in TYPES:
                errs.append(f"{t}.{k}: kiểu {v.get('type')} không hợp lệ")
    return errs


def main():
    d = json.loads(SRC.read_text(encoding='utf-8'))
    errs = validate(d)
    if errs:
        print('\n'.join(errs), file=sys.stderr)
        return 1
    OUT.write_text('window.TEXTILE_OVERVIEW = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n',
                   encoding='utf-8', newline='\n')
    print(f"{OUT.relative_to(ROOT)}: {len(d['chain']['stages'])} công đoạn, {len(d['exposure']['companies'])} doanh nghiệp")
    return 0


if __name__ == '__main__':
    sys.exit(main())
