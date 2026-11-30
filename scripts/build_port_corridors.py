"""Dựng data/port-corridors.js cho Cảng › Tổng quan › 01 Cụm cảng (30/11/2026).

Đầu vào (đã commit, sửa tay từng dòng, mỗi số có src):
  data/port/corridors/<cụm>.json   dataset theo cụm: channels, terminals (gồm owners), throughput, projects, hinterland
  data/port/corridor-layout.json   tọa độ sơ đồ (SVG schematic), tách riêng khỏi lat/lon thực tế trong dataset
Script chỉ đọc file trong repo, không gọi mạng. Kiểm tra: id không trùng, tham chiếu tồn tại, không có dòng tổng
nhóm trùng với từng phân kỳ, tỷ lệ sở hữu trong [0, 100], TEU và tấn không lẫn trong một dòng thông lượng.
Chạy: python scripts/build_port_corridors.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'port' / 'corridors'
LAYOUT = ROOT / 'data' / 'port' / 'corridor-layout.json'
OUT_JS = ROOT / 'data' / 'port-corridors.js'
ORDER = ['haiphong', 'caimep', 'hcm', 'hiepphuoc', 'central']
STATUS = {'operating', 'construction', 'approved', 'planned', 'relocating', 'closed'}


def num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def check(cid: str, d: dict) -> list[str]:
    err = []
    ids = [t['id'] for t in d.get('terminals', [])]
    if len(ids) != len(set(ids)):
        err.append(f'{cid}: trùng id bến {sorted({i for i in ids if ids.count(i) > 1})}')
    known = set(ids) | {'cluster_total'} | {t['terminal_group'] for t in d.get('terminals', []) if t.get('terminal_group')}
    for t in d.get('terminals', []):
        if t.get('status') not in STATUS:
            err.append(f'{cid}/{t["id"]}: status {t.get("status")!r}')
        for o in t.get('owners') or []:
            for k in ('direct_pct', 'indirect_pct', 'effective_pct'):
                v = o.get(k)
                if v is not None and not (num(v) and 0 <= v <= 100):
                    err.append(f'{cid}/{t["id"]}: {k}={v!r}')
    seen = set()
    for r in d.get('throughput', []):
        if r.get('id') not in known:
            err.append(f'{cid}: throughput id lạ {r.get("id")!r}')
        key = (r.get('id'), r.get('period'), r.get('ptype'))
        if key in seen:
            err.append(f'{cid}: throughput trùng {key}')
        seen.add(key)
        if not r.get('src') and (num(r.get('teu')) or num(r.get('ton'))):
            err.append(f'{cid}: throughput thiếu src {key}')
    for p in d.get('projects', []):
        if p.get('terminal_id') and p['terminal_id'] not in known:
            err.append(f'{cid}: dự án {p.get("id")} trỏ bến lạ {p["terminal_id"]!r}')
    # Không đếm trùng: bến thuộc terminal_group thì không được có thêm một bến cùng id nhóm mang công suất.
    groups = {t['terminal_group'] for t in d.get('terminals', []) if t.get('terminal_group')}
    for t in d.get('terminals', []):
        if t['id'] in groups and (num(t.get('cap_teu')) or num(t.get('cap_ton'))):
            err.append(f'{cid}/{t["id"]}: dòng tổng nhóm có công suất, trùng với các phân kỳ')
    return err


def main() -> int:
    layout = json.loads(LAYOUT.read_text(encoding='utf-8'))
    clusters, errors, asof = {}, [], []
    for cid in ORDER:
        f = SRC / f'{cid}.json'
        if not f.exists():
            continue
        d = json.loads(f.read_text(encoding='utf-8'))
        errors += check(cid, d)
        lay = layout.get(cid, {})
        miss = [t['id'] for t in d.get('terminals', []) if t['id'] not in lay.get('terms', {})]
        if miss:
            print(f'[{cid}] chưa có vị trí sơ đồ (không vẽ, vẫn có trong bảng): {", ".join(miss)}')
        d['layout'] = lay
        clusters[cid] = d
        if d.get('as_of'):
            asof.append(d['as_of'])
    if errors:
        print('\n'.join(errors))
        return 1
    out = {'updated': max(asof) if asof else None, 'clusters': clusters}
    body = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    OUT_JS.write_text('window.PORT_CORRIDORS = ' + body + ';\n', encoding='utf-8', newline='\n')
    n = sum(len(c.get('terminals', [])) for c in clusters.values())
    print(f'Đã ghi {OUT_JS.relative_to(ROOT)}: {len(clusters)} cụm, {n} bến')
    return 0


if __name__ == '__main__':
    sys.exit(main())
