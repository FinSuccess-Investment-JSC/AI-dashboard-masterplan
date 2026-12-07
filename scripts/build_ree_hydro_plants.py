#!/usr/bin/env python3
"""Danh mục thủy điện hệ sinh thái REE (07/12/2026) — nguồn sự thật cấp nhà máy.

Đầu vào : data/raw/ree-hydro/ree_hydro_dataset_user_2026-12-07.csv  (dataset do người dùng cung cấp; ree_effective_ownership_pct là
          tỷ lệ lợi ích kinh tế cuối cùng của REE, không phải quyền biểu quyết). CSV gốc bị cắt ở dòng 'REE_HYD_019,' (trống): không bịa.
Đầu ra  : data/power/ree-hydro-plants.json   (tracked, có thể dựng lại)
          data/corp-map-hydro.js             (vá thêm trường p.ree cho từng nhà máy và khối d.ree_ecosystem; không đổi dữ liệu khác)

Không viết pipeline song song: bản đồ nhà máy thủy điện (Điện › 06 Sản lượng doanh nghiệp) vẫn đọc data/corp-map-hydro.js; script này chỉ gắn
thông tin hệ sinh thái REE vào đúng nhà máy đã có (hoặc thêm nhà máy chưa có, tọa độ để null nếu chưa tra được). Chạy lại được nhiều lần.

    python scripts/build_ree_hydro_plants.py
"""
import csv, json, math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CSV = ROOT / 'data/raw/ree-hydro/ree_hydro_dataset_user_2026-12-07.csv'
OUT = ROOT / 'data/power/ree-hydro-plants.json'
MAP = ROOT / 'data/corp-map-hydro.js'
COORDS = ROOT / 'data/power/ree-hydro-coords.json'
CONFLICTS = ROOT / 'data/power/reports/ree-hydro-coords-conflicts.md'
CONFLICT_KM = 0.5  # lệch hơn ngưỡng này (km) giữa tọa độ bản đồ và tọa độ tra mới → ghi báo cáo, KHÔNG dời marker
PREFIX = 'window.CORP_MAP_DATA.hydro = '
UPDATED = '2026-12-07'
SOURCE = 'Dataset do người dùng cung cấp 07/12/2026'

# plant_id (dataset) -> id nhà máy trong data/corp-map-hydro.js
MAP_ID = {
    'REE_HYD_001': 'thuy-dien-vinh-son-hydro', 'REE_HYD_002': 'thuy-dien-song-hinh-hydro', 'REE_HYD_003': 'thuy-dien-thuong-kon-tum-hydro',
    'REE_HYD_004': 'dap-thuy-dien-thac-ba-hydro', 'REE_HYD_005': 'thuy-dien-muong-hum-hydro', 'REE_HYD_006': 'thuy-dien-ban-xeo-hydro',
    'REE_HYD_007': 'thuy-dien-thac-ba-2-hydro', 'REE_HYD_008': 'thuy-dien-nam-ban-2-hydro', 'REE_HYD_009': 'thuy-dien-dak-nghe-hydro',
    'REE_HYD_010': 'thuy-dien-thac-mo-hydro', 'REE_HYD_011': 'thuy-dien-dai-nga-hydro',
    'REE_HYD_012': 'thuy-dien-cua-ctcp-thuy-dien-dakrosa-ten-nha-may-hydro', 'REE_HYD_013': 'thuy-dien-dak-ro-sa-2-hydro',
    'REE_HYD_014': 'thuy-dien-srok-phu-mieng-hydro', 'REE_HYD_015': 'thuy-dien-song-ba-ha-hydro', 'REE_HYD_016': 'thuy-dien-binh-dien-hydro',
    'REE_HYD_017': 'thuy-dien-a-luoi-hydro', 'REE_HYD_018': 'nha-may-thuy-dien-da-siat-hydro',
}
# từ vựng quan hệ sẵn có trong holders của bản đồ: subsidiary | associate | indirect
HOLDER_TYPE = {'subsidiary': 'subsidiary', 'associate': 'associate', 'indirect_associate': 'indirect', 'minority_investment': 'indirect'}
OWN_VI = {'subsidiary': 'Công ty con', 'associate': 'Công ty liên kết', 'indirect_associate': 'Sở hữu gián tiếp qua công ty liên kết',
          'minority_investment': 'Đầu tư tài chính thiểu số'}
# nhà máy REE đang có trong dữ liệu bản đồ nhưng KHÔNG có trong dataset người dùng: giữ nguyên, gắn cờ in_user_dataset=False
EXTRA_IDS = ['su-pan-2', 'thuy-dien-tra-khuc-2-hydro']
EXTRA_BY_HOLDER = ["Thủy điện Đa Dâng 2", "Thủy điện Đa M'bri"]  # SHP: REE 11,09% gián tiếp (cùng cụm với Đa Siat)


def num(x):
    return float(x) if x not in (None, '') else None


def read_rows():
    rows, truncated = [], []
    with CSV.open(encoding='utf8', newline='') as f:
        for r in csv.DictReader(f):
            if not r.get('plant_name'):
                truncated.append(r.get('plant_id'))
                continue
            rows.append(r)
    return rows, truncated


def load_map():
    s = MAP.read_text(encoding='utf8')
    i = s.index(PREFIX)
    return s[:i], json.loads(s[i + len(PREFIX):].rstrip().rstrip(';'))


def km(a, b):
    (la1, lo1), (la2, lo2) = a, b
    p1, p2 = math.radians(la1), math.radians(la2)
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lo2 - lo1) / 2) ** 2
    return 2 * 6371.0088 * math.asin(math.sqrt(h))


def load_coords():
    if not COORDS.exists():
        return {}
    return {r['plant_id']: r for r in json.loads(COORDS.read_text(encoding='utf8'))['rows']}


def prov_label(cur, leg):
    return cur if not leg or leg == cur else f'{cur} (trước đây {leg})'


def main():
    rows, truncated = read_rows()
    plants = []
    for r in rows:
        cap, pct = num(r['capacity_mw']), num(r['ree_effective_ownership_pct'])
        plants.append({
            'plant_id': r['plant_id'], 'plant_name': r['plant_name'], 'company_code': r['company_code'], 'asset_owner': r['asset_owner'],
            'province_current': r['province_current'], 'province_legacy': r['province_legacy'], 'locality_reference': r['locality_reference'],
            'capacity_mw': cap, 'ree_effective_ownership_pct': pct, 'ownership_type': r['ownership_type'], 'status': r['status'],
            'attributable_mw': round(cap * pct / 100, 3), 'source': SOURCE, 'updated_at': UPDATED,
        })
    tot = sum(p['capacity_mw'] for p in plants)
    att = sum(p['attributable_mw'] for p in plants)
    by_type = {}
    for p in plants:
        o = by_type.setdefault(p['ownership_type'], {'plants': 0, 'capacity_mw': 0.0, 'attributable_mw': 0.0})
        o['plants'] += 1; o['capacity_mw'] = round(o['capacity_mw'] + p['capacity_mw'], 3); o['attributable_mw'] = round(o['attributable_mw'] + p['attributable_mw'], 3)
    OUT.write_text(json.dumps({
        'schema': 1, 'updated_at': UPDATED, 'source': SOURCE, 'scope': 'Thủy điện thuộc hệ sinh thái REE, cấp từng nhà máy (không gộp công ty)',
        'ownership_note': 'ree_effective_ownership_pct = tỷ lệ lợi ích kinh tế cuối cùng của REE (không phải quyền biểu quyết); attributable_mw = capacity_mw × pct / 100.',
        'status_values': ['operating', 'under_construction', 'divested'],
        'dataset_truncated': {'last_complete_row': plants[-1]['plant_id'], 'incomplete_rows': truncated,
                              'note': 'CSV người dùng gửi bị cắt ở dòng REE_HYD_019 (trống). Không bịa dòng này; bổ sung khi nhận bản đầy đủ.'},
        'totals': {'plants': len(plants), 'capacity_mw_100pct': round(tot, 3), 'attributable_mw': round(att, 3), 'by_ownership_type': by_type},
        'plants': plants,
    }, ensure_ascii=False, indent=1) + '\n', encoding='utf8')

    head, d = load_map()
    coords, conflicts, alts = load_coords(), [], []
    byid = {p['id']: p for p in d['plants']}
    diffs = []
    for p in plants:
        mid = MAP_ID[p['plant_id']]
        mp = byid.get(mid)
        if mp is None:  # nhà máy chưa có trên bản đồ: thêm, tọa độ null (không đoán)
            base = byid['thuy-dien-cua-ctcp-thuy-dien-dakrosa-ten-nha-may-hydro']
            mp = {k: None for k in base}
            mp.update({'id': mid, 'company': base['company'], 'lat': None, 'lon': None, 'status': 'op', 'approx': True, 'holders': [], 'parents': base.get('parents'),
                       'src': [], 'coord': {'verdict': 'none', 'note': 'Chưa tra được tọa độ riêng; cùng khu vực Ngọk Tụ với Đắk Rơ Sa', 'checks': [], 'maxkm': None},
                       'basin': base.get('basin'), 'river': base.get('river')})
            d['plants'].append(mp); byid[mid] = mp
        if mid.startswith('thuy-dien-cua-ctcp-thuy-dien-dakrosa'):  # tên nhà máy nay do dataset xác nhận
            mp['coord'] = dict(mp.get('coord') or {}, note='Tọa độ OSM way 1466065800 (cụm Đăkrơsa); chưa đối chiếu độc lập với tên nhà máy Đắk Rơ Sa')
        if mp.get('mw') != p['capacity_mw']:
            diffs.append((p['plant_name'], 'mw', mp.get('mw'), p['capacity_mw']))
        old_pct = next((h[1] for h in mp['holders'] if h[0] == 'REE'), None)
        if old_pct is not None and abs(old_pct - p['ree_effective_ownership_pct']) > 0.01:
            diffs.append((p['plant_name'], 'ree_pct', old_pct, p['ree_effective_ownership_pct']))
        mp['name'] = 'Thủy điện ' + p['plant_name']; mp['mw'] = p['capacity_mw']
        mp['prov'] = prov_label(p['province_current'], p['province_legacy'])
        hs = [h for h in mp['holders'] if h[0] != 'REE']
        hs.insert(0, ['REE', p['ree_effective_ownership_pct'], HOLDER_TYPE[p['ownership_type']], 'Dataset người dùng 07/12/2026'])
        mp['holders'] = hs
        mp['ree'] = {'plant_id': p['plant_id'], 'company_code': p['company_code'], 'asset_owner': p['asset_owner'], 'province_current': p['province_current'],
                     'province_legacy': p['province_legacy'], 'locality_reference': p['locality_reference'], 'capacity_mw': p['capacity_mw'],
                     'effective_pct': p['ree_effective_ownership_pct'], 'ownership_type': p['ownership_type'], 'ownership_vi': OWN_VI[p['ownership_type']],
                     'status': p['status'], 'attributable_mw': p['attributable_mw'], 'in_user_dataset': True, 'updated_at': UPDATED}
        c = coords.get(p['plant_id'])
        if c and c.get('lat') is not None:
            if mp.get('lat') is None:  # chưa có tọa độ trên bản đồ → điền từ tra cứu mới
                mp['lat'], mp['lon'] = c['lat'], c['lon']
                mp['approx'] = c['precision'] != 'exact'
                mp['coord'] = {'verdict': 'ree-coords', 'note': c.get('note') or 'Tọa độ tra cứu 07/12/2026', 'checks': [[c.get('source'), c['lat'], c['lon']]], 'maxkm': None}
                dist, kept = None, False
            else:  # đã có tọa độ → GIỮ NGUYÊN, chỉ ghi bất đồng
                dist, kept = round(km((mp['lat'], mp['lon']), (c['lat'], c['lon'])), 2), True
                if dist > CONFLICT_KM:
                    conflicts.append((p['plant_name'], (mp['lat'], mp['lon']), (c['lat'], c['lon']), dist, c.get('source'), c.get('source_url'), c.get('precision'), c.get('note') or ''))
            prec = 'approx' if (mp.get('approx') or (c['precision'] != 'exact' and (dist is None or dist <= CONFLICT_KM))) else 'exact'
            for alt in c.get('alternatives') or []:  # điểm thay thế từ nguồn khác (không dùng để dời marker)
                dk = round(km((mp['lat'], mp['lon']), (alt['lat'], alt['lon'])), 2)
                if dk > CONFLICT_KM:
                    alts.append((p['plant_name'], (mp['lat'], mp['lon']), (alt['lat'], alt['lon']), dk, alt.get('source')))
            mp['ree'].update({'coord_precision': prec, 'coord_source': c.get('source'), 'coord_needs_verification': bool(c.get('needs_verification')),
                              'coord_alt_km': dist, 'coord_kept_existing': kept})
    extra = list(EXTRA_IDS) + [q['id'] for q in d['plants'] if q['name'] in EXTRA_BY_HOLDER]
    for mid in extra:
        mp = byid.get(mid)
        if not mp: continue
        h = next((h for h in mp['holders'] if h[0] == 'REE'), None)
        mp['ree'] = {'plant_id': None, 'asset_owner': mp.get('company'), 'capacity_mw': mp.get('mw'), 'effective_pct': h[1] if h else None,
                     'ownership_type': h[2] if h else None, 'status': mp.get('status'), 'in_user_dataset': False, 'updated_at': UPDATED,
                     'note': 'Có trong dữ liệu bản đồ (BCTN/BCTC) nhưng không có trong dataset người dùng 07/12/2026; giữ nguyên, chờ xác nhận.'}
    d['ree_ecosystem'] = {'updated': UPDATED, 'source': SOURCE, 'dataset_plants': [MAP_ID[p['plant_id']] for p in plants], 'extra_plants': extra,
                          'truncated_after': plants[-1]['plant_id'], 'file': 'data/power/ree-hydro-plants.json',
                          'note': 'Bộ lọc REE trên bản đồ nên chọn theo p.ree (hệ sinh thái), không theo p.company (chủ tài sản).'}
    NL = chr(10)
    lines = ['# Bất đồng tọa độ nhà máy thủy điện REE (07/12/2026)', '',
             f'Tọa độ đã có trên bản đồ được GIỮ NGUYÊN; danh sách dưới đây là điểm do tra cứu mới đề xuất lệch hơn {CONFLICT_KM} km, để người dùng quyết dời hay không. Sinh tự động bởi `scripts/build_ree_hydro_plants.py`.', '']
    for n, a, b, k, src, url, pr, note in sorted(conflicts, key=lambda x: -x[3]):
        lines.append(f'- **{n}** — bản đồ {a[0]:.4f}, {a[1]:.4f}; tra mới {b[0]:.4f}, {b[1]:.4f} (lệch **{k} km**, độ chính xác {pr}). Nguồn: {src} {url}. {note}')
    if not conflicts:
        lines.append('(không có)')
    lines += ['', '## Điểm thay thế từ nguồn khác (marker giữ nguyên điểm trên bản đồ)', '']
    for n, a, b, k, src in sorted(alts, key=lambda x: -x[3]):
        lines.append(f'- **{n}** — bản đồ {a[0]:.4f}, {a[1]:.4f}; {src} đề xuất {b[0]:.4f}, {b[1]:.4f} (lệch **{k} km**)')
    if not alts:
        lines.append('(không có)')
    CONFLICTS.write_text(NL.join(lines) + NL, encoding='utf8')
    MAP.write_text(head + PREFIX + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf8')
    print(f'tọa độ: {sum(1 for q in d["plants"] if q.get("ree") and q["ree"].get("in_user_dataset") and q.get("lat") is not None)}/18 có · bất đồng >{CONFLICT_KM} km: {len(conflicts)}')
    print(f'{len(plants)} nhà máy · {tot:.1f} MW (100%) · {att:.1f} MW quy đổi theo sở hữu REE · bản đồ: {len(d["plants"])} nhà máy · extra: {extra}')
    for x in diffs: print('LỆCH', x)


if __name__ == '__main__':
    main()
