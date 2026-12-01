#!/usr/bin/env python3
"""Build data/textile-fdi-export.js from data/textile/fdi_export.json (nhập tay, triệu USD).

Kiểm: FDI + trong nước = tổng (sai số làm tròn 0,15 triệu USD), không âm, không thiếu năm,
không tự điền/nội suy. Tỷ trọng và YoY tính ở trình duyệt (Det-may/app/textile-fdi.js).
Năm chưa đủ 12 tháng để ở "ytd", chỉ so với cùng kỳ; đủ 12 tháng thì chuyển vào "annual".
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'textile' / 'fdi_export.json'
OUT = ROOT / 'data' / 'textile-fdi-export.js'
TOL = 0.15


def check_row(r, label):
    errs = []
    for k in ('total', 'fdi', 'domestic'):
        v = r.get(k)
        if not isinstance(v, (int, float)):
            errs.append(f'{label}: thiếu {k}')
        elif v < 0:
            errs.append(f'{label}: {k} âm')
    if not errs and abs(r['fdi'] + r['domestic'] - r['total']) > TOL:
        errs.append(f"{label}: FDI + trong nước = {r['fdi'] + r['domestic']:.1f} ≠ tổng {r['total']:.1f}")
    return errs


def validate(d):
    errs = []
    years = [r.get('year') for r in d['annual']]
    if years != sorted(years) or len(set(years)) != len(years):
        errs.append('annual: năm phải tăng dần, không trùng')
    if years and years != list(range(years[0], years[-1] + 1)):
        errs.append('annual: thiếu năm ở giữa chuỗi')
    for r in d['annual']:
        errs += check_row(r, str(r.get('year')))
    y = d.get('ytd')
    if y:
        errs += check_row(y, y.get('period', 'ytd'))
        if not 1 <= y.get('months', 0) <= 11:
            errs.append('ytd: months phải 1–11 (đủ 12 tháng thì đưa vào annual)')
        if years and y.get('year') != years[-1] + 1:
            errs.append('ytd: year phải là năm ngay sau năm cuối của annual')
    return errs


def main():
    d = json.loads(SRC.read_text(encoding='utf-8'))
    errs = validate(d)
    if errs:
        print('\n'.join(errs), file=sys.stderr)
        return 1
    OUT.write_text('window.TEXTILE_FDI_EXPORT = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n',
                   encoding='utf-8', newline='\n')
    print(f'{OUT.relative_to(ROOT)}: {len(d["annual"])} năm' + (f' + {d["ytd"]["period"]}' if d.get('ytd') else ''))
    return 0


if __name__ == '__main__':
    sys.exit(main())
