#!/usr/bin/env python3
"""Dựng data/vlxd-assets.(json|js) cho Bản đồ tài sản ngành Vật liệu xây dựng (Vat-lieu-xay-dung/app/vlxd-assetmap.js).

Đầu vào: data/vlxd/assets/{cement,aggregate,asphalt,finishing}.json (nhập tay có nguồn; xem quy tắc trong từng file).
Kiểm: trường bắt buộc, loại tài sản theo nhóm, tọa độ trong lãnh thổ đất liền Việt Nam, độ chính xác tọa độ,
trạng thái, mã tài sản không trùng, mỗi tài sản có nguồn. Chỉ tiêu thiếu số (null/rỗng) bị bỏ, không thay bằng 0.
Không quy đổi đơn vị, không cộng số: việc gộp do giao diện làm theo đơn vị gốc.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/vlxd/assets'
TYPES = {'cement': {'integrated', 'clinker', 'grinding', 'project'},
         'aggregate': {'stone_quarry', 'construction_sand', 'fill_sand'},
         'asphalt': {'port', 'storage', 'blending', 'distribution'},
         'finishing': {'glass', 'ceramic', 'granite', 'sanitary'}}
STATUS = {'operating', 'construction', 'expansion', 'planned', 'licensing', 'expired', 'suspended'}
ACC = {'exact', 'approx_commune', 'approx_district'}
REGION = {'Bắc', 'Trung', 'Nam'}
REQ = ['asset_id', 'asset_name', 'industry', 'asset_type', 'company_id', 'province', 'region', 'latitude', 'longitude',
       'coordinate_accuracy', 'operational_status', 'source_document']
KEEP = REQ + ['ticker', 'legal_owner', 'operator', 'ultimate_parent', 'economic_ownership_pct', 'brands', 'province_old', 'district',
              'address', 'coordinate_basis', 'metrics', 'source_url', 'source_page', 'reporting_date', 'publication_date', 'last_verified', 'notes']


def blank(v):
    return v is None or (isinstance(v, str) and not v.strip())


def build():
    assets, companies, errors, warn, verified = [], {}, [], [], []
    for f in sorted(SRC.glob('*.json')):
        d = json.loads(f.read_text(encoding='utf-8'))
        for c in d.get('companies', []):
            companies.setdefault(c['company_id'], c)
        for a in d.get('assets', []):
            aid = a.get('asset_id', '?')
            miss = [k for k in REQ if blank(a.get(k))]
            if blank(a.get('source_url')) and blank(a.get('source_document')):
                miss.append('nguồn')
            if miss:
                errors.append(f'{f.name}:{aid}: thiếu {miss}'); continue
            if a['asset_type'] not in TYPES.get(a['industry'], ()):
                errors.append(f'{aid}: loại {a["asset_type"]} không thuộc {a["industry"]}'); continue
            if not (8.3 <= a['latitude'] <= 23.5 and 102.1 <= a['longitude'] <= 109.6):
                errors.append(f'{aid}: tọa độ ngoài Việt Nam {a["latitude"]},{a["longitude"]}'); continue
            if a['coordinate_accuracy'] not in ACC or a['operational_status'] not in STATUS or a['region'] not in REGION:
                errors.append(f'{aid}: độ chính xác/trạng thái/miền không hợp lệ'); continue
            pct = a.get('economic_ownership_pct')
            if pct is not None and not (0 < pct <= 100):
                errors.append(f'{aid}: tỷ lệ sở hữu {pct}'); continue
            m = {}
            for k, v in (a.get('metrics') or {}).items():
                if not isinstance(v, dict) or blank(v.get('value')):
                    continue
                if isinstance(v['value'], (int, float)) and v['value'] == 0:
                    warn.append(f'{aid}: {k} = 0 (kiểm lại, thiếu số phải để null)'); continue
                m[k] = {x: v.get(x) for x in ('value', 'unit', 'as_of', 'note', 'source_url', 'source_doc') if not blank(v.get(x))}
            row = {k: a.get(k) for k in KEEP if not blank(a.get(k))}
            row['metrics'] = m
            assets.append(row)
            if a.get('last_verified'):
                verified.append(a['last_verified'])
            companies.setdefault(a['company_id'], {'company_id': a['company_id'], 'ticker': a.get('ticker'), 'name': a.get('legal_owner') or a['company_id']})
    ids = [a['asset_id'] for a in assets]
    dup = {i for i in ids if ids.count(i) > 1}
    if dup:
        errors.append(f'trùng asset_id: {sorted(dup)}')
    # Hai tài sản cùng doanh nghiệp, cùng loại, gần như cùng tọa độ: có thể là một tài sản ghi hai lần.
    for i, x in enumerate(assets):
        for y in assets[i + 1:]:
            if x['company_id'] == y['company_id'] and x['asset_type'] == y['asset_type'] and abs(x['latitude'] - y['latitude']) < .003 and abs(x['longitude'] - y['longitude']) < .003:
                warn.append(f'gần trùng: {x["asset_id"]} ~ {y["asset_id"]}')
    used = {a['company_id'] for a in assets}
    cos = [{k: v for k, v in c.items() if not blank(v)} for cid, c in sorted(companies.items()) if cid in used]
    payload = {'schema': 1, 'last_verified': max(verified) if verified else None,
               'source_note': 'Báo cáo thường niên, BCTC và thuyết minh, giấy phép khai thác, website doanh nghiệp, cổng thông tin địa phương; FinSuccess tổng hợp',
               'companies': cos, 'assets': assets}
    return payload, errors, warn


def main():
    payload, errors, warn = build()
    for w in warn:
        print('CẢNH BÁO', w)
    if errors:
        for e in errors:
            print('LỖI', e)
        sys.exit(1)
    text = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
    (ROOT / 'data/vlxd-assets.json').write_bytes((text + '\n').encode('utf-8'))
    (ROOT / 'data/vlxd-assets.js').write_bytes(('window.VLXD_ASSETS=' + text + ';\n').encode('utf-8'))
    by = {}
    for a in payload['assets']:
        by[a['industry']] = by.get(a['industry'], 0) + 1
    print('tài sản', len(payload['assets']), by, '· doanh nghiệp', len(payload['companies']))


if __name__ == '__main__':
    main()
