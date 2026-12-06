#!/usr/bin/env python3
"""Gộp data/gas-supply/registry/<source>.json (mỗi agent nguồn ghi 1 file: object hoặc list, hoặc {"sources":[...]})
thành data/gas-supply/source_registry.json (mục 3.4). Backend/admin only — không đưa lên giao diện."""
import json, datetime as dt
from pathlib import Path
D = Path(__file__).resolve().parents[2] / 'data/gas-supply'
FIELDS = ['source_name', 'source_url', 'dataset', 'expected_frequency', 'historical_start_date', 'latest_observation_date',
          'last_successful_retrieval', 'typical_publication_lag', 'coverage', 'access_method', 'license_status']
own = [
    dict(source_name='Global Energy Monitor – GOGET', source_url='https://globalenergymonitor.org/projects/global-oil-gas-extraction-tracker/',
         dataset='assets', expected_frequency='semiannual', access_method='Tải thủ công qua form (không có link trực tiếp)',
         license_status='Cần xác nhận trên trang tải', coverage='Asset master; không phải sản lượng tháng'),
    dict(source_name='Hồ sơ dự án khí (PVN/PVEP/MOIT, qua báo chí)', source_url='https://www.petrovietnam.vn/',
         dataset='gas_project_milestones, gas_project_capacity', expected_frequency='weekly check', access_method='Bán tự động',
         license_status='Công khai', coverage='Lô B–Ô Môn, Sư Tử Trắng 2B; Cá Voi Xanh, Kình Ngư Trắng chưa có mốc xác minh'),
]
for n, u in [('Rystad UCube', 'https://www.rystadenergy.com/'), ('S&P Global EDIN', 'https://www.spglobal.com/'),
             ('Wood Mackenzie Lens', 'https://www.woodmac.com/'), ('Kpler', 'https://www.kpler.com/'),
             ('LSEG', 'https://www.lseg.com/'), ('ICIS', 'https://www.icis.com/explore/commodities/energy/lng/')]:
    own.append(dict(source_name=n, source_url=u, dataset='vendor (optional)', access_method='API có license',
                    license_status='Chưa có quyền truy cập — adapter tắt'))
rows = list(own)
for f in sorted((D / 'registry').glob('*.json')):
    j = json.load(open(f, encoding='utf-8'))
    rows += j if isinstance(j, list) else j.get('sources', [j])
rows = [{**{k: r.get(k) for k in FIELDS}, **{k: v for k, v in r.items() if k not in FIELDS}} for r in rows]
json.dump(dict(dataset='source_registry', generated_at=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'), sources=rows),
          open(D / 'source_registry.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(rows), 'sources')
