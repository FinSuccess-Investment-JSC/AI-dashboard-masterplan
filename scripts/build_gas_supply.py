#!/usr/bin/env python3
"""Dựng data/gas-supply.js (window.GAS_SUPPLY) cho Điện › Bức tranh ngành › Nhiệt điện khí › Theo dõi nguồn cung khí (Gas Supply Monitor), 04/12/2026.

Đọc:
  - data/gas/pgv_gas.json         chỉ tiêu cấp khí, tiêu thụ khí, LNG, giá khí từ bản tin PGV (scripts/gas/build_pgv_gas.py)
  - data/power-corp-output.json   sản lượng điện từng nhà máy điện khí khu vực Đông Nam Bộ (Phú Mỹ, Bà Rịa từ PGV; Nhơn Trạch 1, 2, 3&4 từ POW)
Không nội suy, không lấy trung điểm của khoảng, không tính tổng/tỷ trọng khi thiếu một cấu phần. Số quy đổi từ bình quân ngày ghi cờ `derived` ở giao diện.

    python scripts/build_gas_supply.py
"""
import json
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'gas' / 'pgv_gas.json'
CORP = ROOT / 'data' / 'power-corp-output.json'
OUT = ROOT / 'data' / 'gas-supply.js'
# Nhà máy điện khí khu vực Đông Nam Bộ có liên quan hệ thống cấp khí đang theo dõi: (công ty, mã nhà máy, tên)
PLANTS = [('PGV', 'phumy', 'Phú Mỹ'), ('PGV', 'baria', 'Bà Rịa'), ('POW', 'nt1', 'Nhơn Trạch 1'), ('POW', 'nt2', 'Nhơn Trạch 2'), ('POW', 'nt34', 'Nhơn Trạch 3&4')]


def main():
    out = {'schema': 1, 'built': date.today().isoformat(), 'records': [], 'events': [], 'issues': [], 'plants': [], 'output': {}, 'estimated_output': []}
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else SRC
    if src.exists():
        d = json.loads(src.read_text(encoding='utf-8'))
        out['records'] = sorted(d.get('records', []), key=lambda r: r['period'])
        out['events'] = d.get('events', [])
        out['issues'] = d.get('issues', [])
        out['source'] = d.get('source')
        out['source_generated'] = d.get('generated')
    else:
        out['issues'].append({'level': 'error', 'text': 'Chưa có data/gas/pgv_gas.json'})
    if CORP.exists():
        c = json.loads(CORP.read_text(encoding='utf-8'))['companies']
        for co, pid, name in PLANTS:
            comp = c.get(co)
            if not comp or pid not in comp['output']:
                continue
            out['plants'].append({'id': pid, 'name': name, 'company': co})
            out['output'][pid] = {m: v for m, v in zip(comp['months'], comp['output'][pid]) if v is not None}
            if co == 'PGV':
                out['estimated_output'] = comp.get('estimated', [])
    OUT.write_text('window.GAS_SUPPLY=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(len(out['records']), 'tháng chỉ tiêu khí,', len(out['plants']), 'nhà máy,', len(out['events']), 'sự kiện')


if __name__ == '__main__':
    main()
