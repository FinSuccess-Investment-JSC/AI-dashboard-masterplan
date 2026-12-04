#!/usr/bin/env python3
"""Lịch sử giá thuê đất KCN (C&W, CBRE) cho tab Giá thuê (Bat-dong-san-KCN), 04/12/2026.

  python scripts/build_kcn_rent_history.py   # data/kcn/rent-raw/*.json → data/kcn-rent-history.js (window.KCN_RENT_HIST)

Nguồn thô (data/kcn/rent-raw/, mỗi dòng có source_url + source_doc, do agent thu thập từ báo cáo/bài đăng công khai của hãng):
  cw-north-history.json   C&W miền Bắc trước Q4/2024 (chỉ vài quý có bài đăng web; PDF MarketBeat bị chặn tải tự động)
  cw-q3-2026-verify.json  C&W Q3/2026 và Q2/2026 (QoQ, YoY, lấp đầy theo tỉnh, cung dự kiến) đối chiếu trang/thông cáo của C&W
  cbre-jll-history.json   CBRE Tier-1 2021Q2→2026Q3 (JLL không dùng: chưa rõ phạm vi đất)
Quy tắc: chỉ giữ dòng data_status = "published" có ít nhất một chỉ tiêu số; không nội suy; không trộn nguồn.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/kcn/rent-raw'
OUT = ROOT / 'data/kcn-rent-history.js'
FILES = ['cw-north-history.json', 'cw-q3-2026-verify.json', 'cbre-jll-history.json']
NUM = ['asking_rent', 'rent_qoq', 'rent_yoy', 'occupancy_rate', 'total_leasable_area_ha', 'vacant_area_ha', 'new_supply_ha',
       'net_absorption_ha', 'net_absorption_ytd_ha', 'future_supply_ha']


def main():
    rows, skipped = [], 0
    for f in FILES:
        d = json.loads((RAW / f).read_text(encoding='utf-8'))
        for r in d['rows']:
            if r.get('data_status') != 'published' or r.get('source') == 'JLL':
                skipped += 1; continue
            if not any(isinstance(r.get(k), (int, float)) for k in NUM):
                skipped += 1; continue
            if not r.get('source_url'):
                skipped += 1; continue
            rows.append({k: r.get(k) for k in ['period', 'source', 'source_doc', 'source_url', 'publication_date', 'market', 'market_level', 'region',
                                               'geographic_scope', 'property_type', 'asking_rent', 'currency', 'rent_unit', 'lease_term_basis', 'rent_qoq',
                                               'rent_yoy', 'occupancy_rate', 'total_leasable_area_ha', 'vacant_area_ha', 'new_supply_ha', 'net_absorption_ha',
                                               'net_absorption_ytd_ha', 'future_supply_ha', 'pipeline_period', 'precision', 'note']})
    rows.sort(key=lambda r: (r['period'], r['source'], r['market_level'] != 'region', r['market']))
    res = {'meta': {'built': max(json.loads((RAW / f).read_text(encoding='utf-8')).get('collected', '') for f in FILES), 'rows': len(rows), 'skipped': skipped,
                    'note': 'Chỉ dòng đã công bố, có link nguồn. Phạm vi và tiền tệ khác nhau theo hãng/quý: không nối chuỗi qua mốc đổi phạm vi.'},
           'rows': rows}
    OUT.write_text('/* Dựng bởi scripts/build_kcn_rent_history.py từ data/kcn/rent-raw — không sửa tay. */\nwindow.KCN_RENT_HIST=' +
                   json.dumps(res, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(OUT.relative_to(ROOT), f'{OUT.stat().st_size / 1024:.0f} KB', len(rows), 'dòng, bỏ', skipped)


if __name__ == '__main__':
    main()
