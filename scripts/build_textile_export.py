#!/usr/bin/env python3
"""Build data/textile-export.js từ data/textile/export_markets.json (nhập tay, triệu USD).

Kiểm: năm liên tục, không âm, không thiếu ô; tổng các thị trường ≤ tổng cả nước (phần còn lại
là "Khác", mẫu số luôn là tổng cả nước); tổng năm và lũy kế năm dở khớp data/textile/fdi_export.json.
Tỷ trọng, YoY, CAGR, "Khác" tính ở trình duyệt (Det-may/app/textile-export.js). Không nội suy.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'textile' / 'export_markets.json'
FDI = ROOT / 'data' / 'textile' / 'fdi_export.json'
OUT = ROOT / 'data' / 'textile-export.js'
TOL = 0.15


def num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def validate(d, fdi=None):
    errs = []
    years = [r.get('year') for r in d['annual']]
    if years != list(range(years[0], years[-1] + 1)):
        errs.append('annual: năm phải liên tục, tăng dần')
    tot = {}
    for r in d['annual']:
        if not num(r.get('total')) or r['total'] < 0:
            errs.append(f"{r.get('year')}: tổng thiếu hoặc âm")
        else:
            tot[r['year']] = r['total']
    names = [m['market'] for m in d['markets']]
    if len(set(names)) != len(names):
        errs.append('markets: tên thị trường trùng')
    myears = sorted({int(y) for m in d['markets'] for y in m['values']})
    for y in myears:
        vals = [m['values'].get(str(y)) for m in d['markets']]
        if any(not num(v) or v < 0 for v in vals if v is not None):
            errs.append(f'{y}: giá trị thị trường âm hoặc sai kiểu')
        s = sum(v for v in vals if num(v))
        if y not in tot:
            errs.append(f'{y}: có số thị trường nhưng thiếu tổng cả nước')
        elif s > tot[y] + TOL:
            errs.append(f'{y}: tổng thị trường {s:.1f} > tổng cả nước {tot[y]:.1f}')
    for g in d.get('market_groups', []):
        if g not in names:
            errs.append(f'market_groups: {g} không có trong markets')
    y = d.get('ytd')
    if y:
        if not 1 <= y.get('months', 0) <= 11:
            errs.append('ytd: months phải 1–11')
        if y.get('year') != years[-1] + 1:
            errs.append('ytd: year phải là năm ngay sau năm cuối của annual')
        s = sum(m['value'] for m in y.get('markets', []))
        if s > y['total'] + TOL:
            errs.append(f"ytd: tổng thị trường {s:.1f} > tổng {y['total']:.1f}")
        for m in y.get('markets', []):
            if m['market'] not in names:
                errs.append(f"ytd: {m['market']} không có trong markets")
            if not num(m.get('value')) or m['value'] < 0:
                errs.append(f"ytd: {m['market']} giá trị sai")
    if fdi:
        for r in fdi['annual']:
            if r['year'] in tot and abs(r['total'] - tot[r['year']]) > TOL:
                errs.append(f"{r['year']}: tổng {tot[r['year']]} lệch dataset FDI {r['total']}")
        fy = fdi.get('ytd')
        if y and fy and (fy['period'] != y['period'] or abs(fy['total'] - y['total']) > TOL):
            errs.append('ytd: kỳ hoặc tổng lệch dataset FDI')
    return errs


def main():
    d = json.loads(SRC.read_text(encoding='utf-8'))
    fdi = json.loads(FDI.read_text(encoding='utf-8')) if FDI.exists() else None
    errs = validate(d, fdi)
    if errs:
        print('\n'.join(errs), file=sys.stderr)
        return 1
    OUT.write_text('window.TEXTILE_EXPORT = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n',
                   encoding='utf-8', newline='\n')
    print(f'{OUT.relative_to(ROOT)}: {len(d["annual"])} năm, {len(d["markets"])} thị trường')
    return 0


if __name__ == '__main__':
    sys.exit(main())
