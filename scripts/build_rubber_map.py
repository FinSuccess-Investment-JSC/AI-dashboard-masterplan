#!/usr/bin/env python3
"""Số liệu cho Bản đồ vùng trồng cao su (Cao-su › Tổng quan › 00 Bản đồ ngành) → data/rubber-map.js (window.RUBBER_MAP).

  python scripts/build_rubber_map_geo.py     # lớp địa lý (khi đổi ranh giới hoặc lớp vệ tinh)
  python scripts/build_rubber_map.py         # mỗi khi sửa file đầu vào dưới đây

Đầu vào (nhập tay có nguồn từng dòng, data/rubber/map/):
  country_statistics.json    số quốc gia: FAOSTAT (diện tích thu hoạch, sản lượng, cờ chất lượng FAO) + Việt Nam (VRA, Cục Thống kê;
                             primary=true là số cả nước của năm)
  region_statistics.json     4 vùng cao su của VRA (2021, 2023)
  province_statistics.json   số cấp tỉnh từ niên giám thống kê tỉnh (63 tỉnh trước 01/07/2025)
  company_plantations.json   nông trường/dự án của doanh nghiệp niêm yết, tỷ lệ sở hữu, diện tích theo nước (không có thì lấy diện tích
                             theo nước từ data/rubber/ops.json)
  land_conversion.json       dự án chuyển đổi đất cao su có văn bản, trạng thái pháp lý
  admin_boundary_crosswalk.json  63 tỉnh cũ → 34 tỉnh từ 2025, vùng
  data_sources.json          danh mục nguồn, giấy phép; gaps: dữ liệu còn thiếu
Quy tắc: số thiếu giữ null (không 0, không nội suy, không phân bổ số vùng/cả nước xuống tỉnh); diện tích nhận diện qua vệ tinh ở file
địa lý, không trộn vào chuỗi thống kê. Kiểm: tổng 4 vùng = số cả nước cùng nguồn (lệch ≤ 0,1%), năng suất vùng ≈ sản lượng ÷ diện tích
không áp dụng (VRA tính trên diện tích thu hoạch, không công bố theo vùng).
"""
import datetime as dt, hashlib, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IN = ROOT / 'data/rubber/map'
OUT = ROOT / 'data/rubber-map.js'
OUT_JSON = ROOT / 'data/rubber-map.json'
GEO = ROOT / 'data/rubber-map-geo.js'

DICT = [
    ('observation_id', 'Mã quan sát duy nhất'), ('year', 'Năm của số liệu (không phải năm công bố)'),
    ('level', 'Cấp: world / country / region / province / subnational'), ('dataset', 'Bộ nguồn: faostat, vra, nso, provincial-yearbook'),
    ('country_code', 'Mã nước ISO 3'), ('region_id', 'Vùng cao su: dnb (Miền Nam), tn (Tây Nguyên), btb_dhmt (Bắc Trung Bộ & DH miền Trung), tdmnpb (TD & MN phía Bắc)'),
    ('province_id', 'Mã tỉnh ISO 3166-2 theo ranh giới 63 tỉnh trước 01/07/2025'), ('historical_province_name', 'Tên tỉnh tại thời điểm số liệu'),
    ('current_province_name', 'Đơn vị cấp tỉnh từ 01/07/2025 (Nghị quyết 202/2025/QH15)'), ('boundary_version', 'Phiên bản ranh giới: vn-63-pre2025'),
    ('planted_area_ha', 'Tổng diện tích cao su hiện có (ha), gồm kiến thiết cơ bản'), ('harvested_area_ha', 'Diện tích cho sản phẩm / thu hoạch (ha)'),
    ('immature_area_ha', 'Diện tích kiến thiết cơ bản (ha)'), ('production_tonnes', 'Sản lượng mủ quy khô (tấn)'),
    ('yield_kg_per_ha', 'Năng suất kg/ha thu hoạch; null khi nguồn không công bố (giao diện tự tính = sản lượng ÷ diện tích thu hoạch và ghi rõ)'),
    ('company_ticker', 'Mã cổ phiếu'), ('ownership_pct', 'Tỷ lệ sở hữu (%)'), ('consolidation', 'direct: trực tiếp quản lý; subsidiary: công ty con hợp nhất; associate: công ty liên kết'),
    ('source_name, source_url', 'Nguồn và đường dẫn đã mở'), ('publication_date', 'Ngày nguồn công bố (nếu có)'), ('last_updated', 'Ngày mở/kiểm nguồn'),
    ('data_status', 'official / preliminary (sơ bộ) / estimate/unofficial (cờ FAO khác A)'), ('confidence_level', 'high / medium theo độ chi tiết, làm tròn và định nghĩa'),
    ('sat ha (file địa lý)', 'Diện tích nhận diện qua vệ tinh ~2020 = số điểm ảnh 10 m × 0,01 ha × cos(vĩ độ); không phải số thống kê'),
]


def load(name, default=None):
    p = IN / name
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else default


def check(obs):
    errs = []
    for y in sorted({o['year'] for o in obs if o['level'] == 'region'}):
        rs = [o for o in obs if o['level'] == 'region' and o['year'] == y]
        tot = next((o for o in obs if o['level'] == 'region_total' and o['year'] == y), None)
        for k in ('planted_area_ha', 'production_tonnes'):
            s = sum(o[k] for o in rs if o[k] is not None)
            if tot and tot.get(k) and abs(s / tot[k] - 1) > 0.001:
                errs.append(f'{y} tổng vùng {k} {s} ≠ cả nước {tot[k]}')
    for o in obs:
        for k in ('planted_area_ha', 'harvested_area_ha', 'production_tonnes', 'yield_kg_per_ha'):
            v = o.get(k)
            if v is not None and (not isinstance(v, (int, float)) or v < 0):
                errs.append(f"{o['observation_id']} {k}={v!r}")
        if o.get('harvested_area_ha') and o.get('planted_area_ha') and o['harvested_area_ha'] > o['planted_area_ha'] * 1.001:
            errs.append(f"{o['observation_id']} thu hoạch > tổng diện tích")
    return errs


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    xw = load('admin_boundary_crosswalk.json')
    obs = []
    for f in ('country_statistics.json', 'region_statistics.json', 'province_statistics.json'):
        obs += (load(f) or {}).get('obs', [])
    for o in obs:
        o.pop('raw', None)
    errs = check(obs)
    if errs:
        sys.exit('Dừng — dữ liệu không qua kiểm:\n  ' + '\n  '.join(errs))

    # doanh nghiệp: file nghiên cứu nếu có; diện tích theo nước lấy từ ops.json đã kiểm của Tài chính ngành
    ops = json.loads((ROOT / 'data/rubber/ops.json').read_text(encoding='utf-8'))
    cp = load('company_plantations.json', {'companies': {}})
    group = {g['ticker']: g for g in ops.get('gvr_group', [])}
    companies = []
    for t in sorted(set(cp['companies']) | set(ops['companies']), key=lambda t: (t != 'GVR', t)):
        c, oc = cp['companies'].get(t, {}), ops['companies'].get(t, {})
        abc = None
        for r in reversed(oc.get('annual', [])):
            a = r.get('area_by_country')
            if a and any(isinstance(v, (int, float)) for v in a.values()):
                vn = a.get('VN'); fo = a.get('foreign_Lao_Cambodia')
                la, kh = a.get('Lao'), a.get('Cambodia')
                foreign = fo if fo is not None else (sum(x for x in (la, kh) if isinstance(x, (int, float))) if any(isinstance(x, (int, float)) for x in (la, kh)) else None)
                abc = {'year': r['period'], 'VN': vn, 'LA': la, 'KH': kh, 'foreign': foreign,
                       'total': r.get('area_total_ha'), 'source_name': 'Báo cáo thường niên / BCTC ' + t, 'source_url': r.get('source_url'), 'locator': r.get('source_locator')}
                break
        g = group.get(t)
        companies.append({'ticker': t, 'name': c.get('name') or oc.get('name') or t, 'exchange': (c.get('listing') or {}).get('exchange'),
                          'listing_status': (c.get('listing') or {}).get('status'),
                          'gvr_ownership_pct': c.get('gvr_ownership_pct') if c.get('gvr_ownership_pct') is not None else (g or {}).get('ownership_pct'),
                          'area_by_country': abc, 'sites': c.get('sites', [])})
    units = set(xw['provinces'])
    geo_ids = set()
    if GEO.exists():
        t = GEO.read_text(encoding='utf-8'); g = json.loads(t[t.index('=') + 1:t.rstrip().rindex(';')]); geo_ids = {u['id'] for u in g['units']}
    for c in companies:
        for s in c['sites']:
            bad = [i for i in s.get('province_ids') or [] if i not in geo_ids]
            if bad:
                sys.exit(f"{c['ticker']} {s.get('name')}: province_ids {bad} không có trong ranh giới")

    land = load('land_conversion.json', {'projects': [], 'statuses': []})
    for p in land['projects']:
        if p.get('province_id') and p['province_id'] not in units:
            sys.exit(f"{p['project_id']}: province_id {p['province_id']} không hợp lệ")
    src = load('data_sources.json', {'sources': [], 'gaps': []})
    # số đã bỏ vì không có nguyên văn trong tài liệu đã mở (giữ tên để bổ sung sau)
    for label, lst in (('Doanh nghiệp', cp.get('unverified_removed') or []), ('Chuyển đổi đất', land.get('unverified_removed') or [])):
        if lst:
            src['gaps'].append(f"{label}: {len(lst)} số chưa có trích dẫn nguyên văn nên để trống — " + '; '.join(lst))
    regions = xw['regions']
    crosswalk = {k: {'region_id': r['region_id'], 'current_province_name': r['current_province_name'], 'historical_province_name': r['historical_province_name']}
                 for k, r in xw['provinces'].items()}
    geo_v = hashlib.sha256(GEO.read_bytes()).hexdigest()[:12] if GEO.exists() else None
    data = {'meta': {'built': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'geo_v': geo_v,
                     'src_line': 'VRA (Danh bạ doanh nghiệp cao su, Thống kê tổng quát) · Cục Thống kê · niên giám thống kê tỉnh · FAOSTAT · tài liệu doanh nghiệp'},
            'regions': regions, 'crosswalk': crosswalk, 'obs': obs, 'companies': companies,
            'land': land['projects'], 'statuses': land['statuses'], 'sources': src['sources'], 'gaps': src['gaps'], 'dictionary': DICT}
    # bản cho trình duyệt bỏ trích dẫn nguyên văn (giữ ở .json và file đầu vào)
    drop = ('quote', 'region_name_source', 'province_note', 'sources', 'gvr_ownership_source')
    slim = {**data, 'obs': [{k: v for k, v in o.items() if k not in drop} for o in obs],
            'companies': [{**c, 'sites': [{k: v for k, v in s.items() if k not in drop} for s in c['sites']]} for c in companies],
            'land': [{k: v for k, v in p.items() if k not in drop} for p in land['projects']]}
    txt = json.dumps(slim, ensure_ascii=False, separators=(',', ':'))
    OUT_JSON.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    OUT.write_text('/* Dựng bởi scripts/build_rubber_map.py — không sửa tay. */\nwindow.RUBBER_MAP=' + txt + ';\n', encoding='utf-8', newline='\n')
    print(f"{OUT.relative_to(ROOT)}: {len(obs)} quan sát, {len(companies)} doanh nghiệp, {sum(len(c['sites']) for c in companies)} nông trường/dự án, "
          f"{len(land['projects'])} dự án chuyển đổi đất, {len(txt) // 1024} KB")


if __name__ == '__main__':
    main()
