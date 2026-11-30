#!/usr/bin/env python3
"""Kho bằng chứng cho Bản đồ vùng trồng cao su: data/rubber/evidence.json (DASHBOARD_WORKFLOW.md §20).

  python scripts/build_rubber_map_evidence.py      # sau khi sửa data/rubber/map/*.json; rồi python scripts/check_evidence.py

Lấy từ trường quote của từng quan sát/dự án/nông trường đã mở (số tài liệu: VRA, Cục Thống kê, niên giám tỉnh, BCTN/BCTC, quyết định).
Không đưa FAOSTAT (tệp dữ liệu tổng, kiểm bằng cờ chất lượng) và lớp vệ tinh (tệp GeoTIFF, kiểm bằng sha256) vào đây.
Dòng thiếu quote (số lấy lại từ data/rubber/ops.json đã có nguồn ở đó) không ghi.
"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IN = ROOT / 'data/rubber/map'
OUT = ROOT / 'data/rubber/evidence.json'
BLOCK = 'cs-map'


def fmt(v):
    if not isinstance(v, (int, float)):
        return str(v)
    s = f'{v:,.2f}'.rstrip('0').rstrip('.') if v != int(v) else f'{int(v):,}'
    return s.replace(',', ' ').replace('.', ',').replace(' ', '.')


sys.path.insert(0, str(ROOT / 'scripts'))
from check_evidence import digits  # noqa: E402


def quoted(nums, quote, fallback):
    """Chỉ giữ các số có nguyên văn trong quote; không có số nào thì ghi nội dung không phải số (vị trí, trạng thái)."""
    qd = ''.join(digits(quote))
    keep = [fmt(v) for v in nums if v is not None and any(d in qd for d in digits(fmt(v)) if len(d) >= 2)]
    return ' / '.join(keep) if keep else fallback


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    rows = []
    for f in ('country_statistics.json', 'region_statistics.json', 'province_statistics.json'):
        for o in json.loads((IN / f).read_text(encoding='utf-8'))['obs']:
            if o.get('dataset') == 'faostat' or not o.get('quote') or not o.get('source_url'):
                continue
            vals = [o.get(k) for k in ('planted_area_ha', 'harvested_area_ha', 'production_tonnes', 'yield_kg_per_ha', 'export_tonnes', 'export_musd') if o.get(k) is not None]
            name = o.get('historical_province_name') or {'dnb': 'Miền Nam', 'tn': 'Tây Nguyên', 'btb_dhmt': 'Bắc Trung Bộ & DH miền Trung', 'tdmnpb': 'TD & MN phía Bắc', 'vn': 'Cả nước'}.get(o.get('region_id'), 'Việt Nam')
            rows.append({'block': BLOCK, 'claim': f"{name} {o['year']}: diện tích / thu hoạch / sản lượng / năng suất ({o['dataset']})",
                         'value': quoted(vals, o['quote'], name), 'url': o['source_url'], 'opened_at': o.get('last_updated') or '2026-11-30',
                         'quote': o['quote'][:600], 'status': 'match', 'correct_value': '', 'note': o.get('note') or ''})
    land = json.loads((IN / 'land_conversion.json').read_text(encoding='utf-8'))
    for p in land['projects']:
        for s in p.get('sources') or []:
            if s.get('quote') and (s.get('url') or '').startswith('http'):
                rows.append({'block': BLOCK, 'claim': f"Chuyển đổi đất: {p['project_name']}", 'value': quoted((p.get('project_area_ha'), p.get('rubber_area_affected_ha'), p.get('compensation_bvnd')), s['quote'], 'trạng thái: ' + p['status'].replace('_', ' ')),
                             'url': s['url'], 'opened_at': s.get('opened_at') or '2026-11-30', 'quote': s['quote'][:600], 'status': 'match', 'correct_value': '', 'note': s.get('locator') or ''})
    cp = json.loads((IN / 'company_plantations.json').read_text(encoding='utf-8'))
    for t, c in cp['companies'].items():
        for s in c['sites']:
            if not s.get('quote') or not s.get('source_url'):
                continue
            nums = [s.get(k) for k in ('rubber_area_ha', 'tapping_area_ha', 'total_land_ha', 'production_t') if s.get(k) is not None]
            rows.append({'block': BLOCK, 'claim': f"{t} · {s['name']}: vị trí{', diện tích/sản lượng' if nums else ''}", 'value': quoted(nums, s['quote'], s.get('province_source') or s['name']),
                         'url': s['source_url'], 'opened_at': '2026-11-30', 'quote': s['quote'][:600], 'status': 'match', 'correct_value': '', 'note': s.get('locator') or ''})
    OUT.write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    print(OUT.relative_to(ROOT), len(rows), 'dòng')


if __name__ == '__main__':
    main()
