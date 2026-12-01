#!/usr/bin/env python3
"""Kiểm và xuất chuỗi hấp thụ ròng đất KCN theo quý của CBRE (số hóa từ Hình 9, báo cáo Vietcap 03/11/2026).

  python scripts/build_kcn_cbre_absorption.py

Đầu vào: data/kcn/cbre-absorption.json. Đầu ra: data/kcn-cbre-absorption.js (window.KCN_CBRE_ABS) cho thẻ
"Diện tích hấp thụ ròng đất KCN" (Bức tranh ngành › Toàn thị trường). Kiểm: đủ quý từ đầu đến cuối kỳ, không thiếu số,
tổng lũy kế 9T/2026 của số hóa khớp KPI công bố trong sai số số hóa (±3 ha mỗi miền).
"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/kcn/cbre-absorption.json'
OUT = ROOT / 'data/kcn-cbre-absorption.js'


def quarters(a, b):
    y, q = int(a[:4]), int(a[-1]); out = []
    while True:
        out.append(f'{y}Q{q}')
        if out[-1] == b:
            return out
        q += 1
        if q == 5:
            y, q = y + 1, 1


def main():
    d = json.loads(SRC.read_text(encoding='utf-8'))
    err = []
    exp = quarters(*d['horizon'])
    if d['quarters'] != exp:
        err.append(f'quý không liền mạch: {d["quarters"]} ≠ {exp}')
    for r in ('North', 'South'):
        v = d[r]
        if len(v) != len(exp) or any(not isinstance(x, (int, float)) for x in v):
            err.append(f'{r}: cần {len(exp)} số, có {len(v)}')
    for p in d['published']:
        if p['region'] not in ('North', 'South') or not p['period'].endswith('M9'):
            continue
        y = p['period'][:4]
        idx = [d['quarters'].index(f'{y}Q{k}') for k in (1, 2, 3)]
        s = sum(d[p['region']][i] for i in idx)
        if abs(s - p['value']) > 3:
            err.append(f'{p["region"]} 9T/{y}: số hóa {s:.1f} lệch KPI công bố {p["value"]}')
    if err:
        print('\n'.join(err), file=sys.stderr)
        return 1
    OUT.write_text('window.KCN_CBRE_ABS = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(OUT.relative_to(ROOT), len(exp), 'quý × 2 miền')
    return 0


if __name__ == '__main__':
    sys.exit(main())
