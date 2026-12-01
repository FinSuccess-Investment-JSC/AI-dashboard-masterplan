#!/usr/bin/env python3
"""Đất cao su chuyển sang KCN cho trang Bat-dong-san-KCN (tab Nguồn cung), 02/12/2026.

  python scripts/build_kcn_rubber_land.py

Đầu vào: data/rubber-map.json (bản đồ ngành Cao su; mục land: dự án chuyển đổi đất cao su đã có văn bản, statuses).
Đầu ra:  data/kcn-rubber-land.js (window.KCN_RUBBER_LAND) — chỉ dự án kind = "kcn", giữ nguyên số và null; không sửa dữ liệu nguồn.
Dữ liệu gốc sửa ở phía Cao su (scripts/build_rubber_map.py); chạy lại script này sau khi Cao su cập nhật.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/rubber-map.json'
OUT = ROOT / 'data/kcn-rubber-land.js'
KEEP = ['project_id', 'project_name', 'companies', 'province_source', 'current_province_name', 'district', 'project_area_ha', 'rubber_area_affected_ha',
        'status', 'status_date', 'decision_no', 'timeline', 'compensation_bvnd', 'compensation_status', 'notes', 'source_name']


def main():
    m = json.loads(SRC.read_text(encoding='utf-8'))
    rows = [{k: p.get(k) for k in KEEP} for p in m['land'] if p.get('kind') == 'kcn']
    out = {'built_from': 'data/rubber-map.json', 'rubber_built': m['meta'].get('built'), 'statuses': m['statuses'], 'projects': rows}
    OUT.write_text('/* Dựng bởi scripts/build_kcn_rubber_land.py từ data/rubber-map.json — không sửa tay. */\nwindow.KCN_RUBBER_LAND=' +
                   json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(f'{OUT.relative_to(ROOT)}: {len(rows)} dự án KCN trên đất cao su')


if __name__ == '__main__':
    main()
