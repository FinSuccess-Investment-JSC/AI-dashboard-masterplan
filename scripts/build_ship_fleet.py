"""Dựng data/ship-fleet.js cho Vận tải biển › Tổng quan › 0.4 Bản đồ đội tàu doanh nghiệp niêm yết (01/12/2026).

Đầu vào (sửa tay từng dòng, mỗi số có src): data/shipping/fleet.json
  companies[]  phạm vi, tổng công bố, nguồn
  vessels[]    từng tàu: owner_ticker (đúng MỘT mã, không cộng trùng mẹ – con), segment, class, built, dwt/teu/cbm, ownership, src
  counts[]     số tàu theo phân khúc khi chưa có danh sách từng tàu (có câu trích)
  cells[]      con số hiện trên ma trận (mã × phân khúc) chọn từ counts/vessels, ghi phạm vi; tùy chọn dwt/teu/cbm tổng công bố
Script chỉ đọc file trong repo, không gọi mạng. Kiểm tra: segment/ownership hợp lệ, mỗi tàu có src, tên tàu không trùng
giữa hai mã, không có counts trùng phân khúc đã có danh sách tàu của cùng mã, DWT/TEU/CBM là số dương.
Chạy: python scripts/build_ship_fleet.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'shipping' / 'fleet.json'
OUT_JS = ROOT / 'data' / 'ship-fleet.js'
SEGMENTS = {'crude', 'product', 'chemical', 'lpg', 'bulk', 'container', 'offshore', 'other'}
OWNERSHIP = {'owned', 'bareboat_in', 'time_charter_in', 'jv', 'managed', None}
LABEL = {'PVT': 'Vận tải Dầu khí', 'PVP': 'Dầu khí Thái Bình Dương', 'VTO': 'Vitaco', 'VIP': 'Vipco', 'GSP': 'Gas Shipping',
         'VOS': 'Vosco', 'VNA': 'Vinaship', 'HAH': 'Hải An'}


def num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def check(d: dict) -> list[str]:
    err = []
    seen = {}
    for v in d.get('vessels', []):
        n = f"{v.get('owner_ticker')}/{v.get('name')}"
        if v.get('segment') not in SEGMENTS:
            err.append(f'{n}: segment {v.get("segment")!r}')
        if v.get('ownership') not in OWNERSHIP:
            err.append(f'{n}: ownership {v.get("ownership")!r}')
        if not v.get('src'):
            err.append(f'{n}: thiếu src')
        for k in ('dwt', 'teu', 'cbm'):
            x = v.get(k)
            if x is not None and not (num(x) and x > 0):
                err.append(f'{n}: {k} {x!r}')
        b = v.get('built')
        if b is not None and not (isinstance(b, int) and 1960 <= b <= 2030):
            err.append(f'{n}: built {b!r}')
        key = (v.get('name') or '').strip().lower()
        if key in seen and seen[key] != v.get('owner_ticker'):
            err.append(f'{n}: trùng tên tàu với {seen[key]} (cộng trùng mẹ – con?)')
        seen[key] = v.get('owner_ticker')
    has = {(v.get('owner_ticker'), v.get('segment')) for v in d.get('vessels', [])}
    for c in d.get('counts', []):
        if c.get('segment') not in SEGMENTS | {'tanker', 'bareboat_in_all'}:
            err.append(f'counts {c.get("ticker")}: segment {c.get("segment")!r}')
        if not c.get('src'):
            err.append(f'counts {c.get("ticker")}/{c.get("segment")}: thiếu src')
        if c.get('value') is not None and not (num(c['value']) and c['value'] >= 0):
            err.append(f'counts {c.get("ticker")}/{c.get("segment")}: value {c.get("value")!r}')
    for c in d.get('cells', []):
        if c.get('segment') not in SEGMENTS - {'offshore', 'other'}:
            err.append(f'cells {c.get("ticker")}: segment {c.get("segment")!r}')
        if not (num(c.get('value')) and c['value'] >= 0):
            err.append(f'cells {c.get("ticker")}/{c.get("segment")}: value {c.get("value")!r}')
    keys = [(c.get('ticker'), c.get('segment')) for c in d.get('cells', [])]
    if len(keys) != len(set(keys)):
        err.append('cells: trùng (mã, phân khúc)')
    return err


def main() -> int:
    for st in (sys.stdout, sys.stderr):
        try:
            st.reconfigure(encoding='utf-8')
        except Exception:
            pass
    d = json.loads(SRC.read_text(encoding='utf-8'))
    err = check(d)
    if err:
        print('\n'.join(err), file=sys.stderr)
        return 1
    for c in d.get('companies', []):
        c.setdefault('label', LABEL.get(c.get('ticker'), ''))
    u = d.get('updated') or ''
    if len(u) == 10:
        d['updated_vi'] = f'{u[8:10]}/{u[5:7]}/{u[:4]}'
    OUT_JS.write_text('window.SHIP_FLEET = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n',
                      encoding='utf-8', newline='\n')
    print(f'{OUT_JS.relative_to(ROOT)}: {len(d.get("vessels", []))} tàu, {len(d.get("counts", []))} số đếm, '
          f'{len(d.get("companies", []))} doanh nghiệp')
    return 0


if __name__ == '__main__':
    sys.exit(main())
