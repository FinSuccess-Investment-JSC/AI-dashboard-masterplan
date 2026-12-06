#!/usr/bin/env python3
"""LNG nhập khẩu Việt Nam theo NGUỒN THỨ BA (GIIGNL Annual Report) -> data/gas-supply/lng_imports_thirdparty.json.

Dùng khi nguồn do Việt Nam báo (Comtrade/Hải quan) không có số (Comtrade không có LNG VN từ 2024).
KHÔNG trộn vào lng_imports_monthly (cơ sở hải quan, tháng): đây là series riêng, tần suất năm, độ chính xác 0,1 triệu tấn do GIIGNL làm tròn.
Số liệu đọc trực tiếp từ PDF GIIGNL Annual Report 2025 (data/raw/gas-supply/giignl/), trang 13: "Vietnam imported 0.3 MT (+0.2 MT vs 2023)".
Thêm kỳ mới: bổ sung vào FACTS khi GIIGNL phát hành báo cáo mới (thường tháng 5-6 hằng năm).

    python scripts/gas_supply/lng_thirdparty.py
"""
import datetime as dt, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'data/gas-supply/lng_imports_thirdparty.json'
REG = ROOT / 'data/gas-supply/registry/giignl.json'
NOW = dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()
URL = 'https://www.connaissancedesenergies.org/sites/connaissancedesenergies.org/files/pdf-actualites/GIIGNL-Livre-2025-20250610.pdf'

URL26 = 'https://giignl-documents.s3.fr-par.scw.cloud/public/giignl-2026-annual-report.pdf'
FACTS = [  # (năm, triệu tấn, trang PDF, nguyên văn rút gọn, url, báo cáo, ngày công bố, revision)
    (2024, 0.3, 13, 'Vietnam imported 0.3 MT (+0.2 MT vs 2023)', URL, 'GIIGNL Annual Report 2025 (dữ liệu 2024)', '2025-06-10', 'giignl-2025-report'),
    # Báo cáo 2026, bảng nhập LNG theo nước (PDF trang 9, trang in 15): hàng Vietnam = 0,5 Mt, thay đổi +0,2 Mt so với 2024 (khớp 0,3 của 2024).
    (2025, 0.5, 9, 'Vietnam | 0.5 | 0% | 0.2 | 59%', URL26, 'GIIGNL Annual Report 2026 (dữ liệu 2025)', None, 'giignl-2026-report'),
]
# Ma trận "LNG Trade in 2025" (PDF trang 11, trang in 18-19): hàng Vietnam, cột theo toạ độ trong PDF (đã đối chiếu tiêu đề cột):
# Qatar 0,1 | Middle East Basin 0,1 (nhóm của Qatar, không cộng thêm) | Brunei 0,1 | Malaysia 0,2 | Russia Asia 0,1 | Asia Pacific Basin 0,4 (=Brunei+Malaysia+Russia Asia) | Net Received 0,5.
ORIGINS = [  # (asset_id, tên nước nguồn, triệu tấn)
    ('partner_qat', 'Qatar', 0.1), ('partner_brn', 'Brunei', 0.1), ('partner_mys', 'Malaysia', 0.2), ('partner_rus', 'Russia (Asia)', 0.1),
]


def obs(y, mt, page, quote, url=URL, doc='GIIGNL Annual Report 2025 (dữ liệu 2024)', pub='2025-06-10', rev='giignl-2025-report'):
    return {
        'series_id': 'giignl.vn_import.annual.vn_total.lng_import_volume_giignl', 'asset_id': 'vn_total', 'metric_id': 'lng_import_volume_giignl',
        'observation_date': f'{y}-12-31', 'period_start': f'{y}-01-01', 'period_end': f'{y}-12-31', 'original_fiscal_period': None, 'frequency': 'annual',
        'value': round(mt * 1000, 1), 'original_value': mt, 'unit': 'kt', 'original_unit': 'Mt',
        'measurement_basis': 'GIIGNL: LNG nhập khẩu theo nước nhập (làm tròn 0,1 triệu tấn), không phải cơ sở hải quan; không cộng với series hải quan/mirror',
        'scope': 'Vietnam LNG imports, all origins, calendar year', 'data_status': 'Reported actual',
        'source_id': 'giignl_annual_report', 'source_url': url, 'source_document': doc + '; trích: ' + quote,
        'source_page': page, 'publication_date': pub, 'publication_date_basis': ('tên file PDF công khai (20250610)' if pub else 'báo cáo 2026 không nêu ngày trong tên file; chưa xác định'),
        'retrieved_at': NOW, 'revision_id': rev,
    }


def obs_origin(asset, name, mt):
    o = obs(2025, mt, 11, f'LNG Trade in 2025, hàng Vietnam, cột {name}: {mt}', URL26, 'GIIGNL Annual Report 2026 (dữ liệu 2025), ma trận thương mại LNG', None, 'giignl-2026-report')
    o.update(series_id=f'giignl.vn_import.annual.{asset}.lng_import_volume_giignl_by_origin', asset_id=asset, metric_id='lng_import_volume_giignl_by_origin', partner_name=name,
             scope=f'Vietnam LNG received from {name}, GIIGNL trade matrix, calendar year',
             measurement_basis='GIIGNL: ma trận LNG theo nguồn cung (làm tròn 0,1 triệu tấn); không phải HS/hải quan, không phải mirror; không cộng với series khác')
    return o


def main():
    o = [obs(*f) for f in FACTS] + [obs_origin(*x) for x in ORIGINS]
    OUT.write_text(json.dumps({'dataset': 'lng_imports_thirdparty', 'generated_at': NOW, 'source_script': 'scripts/gas_supply/lng_thirdparty.py',
                               'notes': ['Nguồn thứ ba (GIIGNL), năm, làm tròn 0,1 Mt. Không gộp với lng_imports_monthly (hải quan, tháng).',
                                         '2025 (0,5 Mt) và cơ cấu theo nguồn 2025 lấy từ GIIGNL Annual Report 2026 (đã tải và đọc đúng trang/cột trong PDF). Số ước của nhà cung cấp dữ liệu thương mại (Kpler…) không đưa vào (Vendor estimated).',
                                         'Cơ cấu theo nguồn: Qatar 0,1; Brunei 0,1; Malaysia 0,2; Russia (Asia) 0,1 = 0,5 Mt, làm tròn 0,1 nên chỉ so tương đối; dòng Middle East Basin (0,1) là nhóm của Qatar, không cộng thêm.'],
                               'observations': o}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    REG.write_text(json.dumps({
        'source_name': 'GIIGNL Annual Report (LNG nhập khẩu theo nước, nguồn thứ ba)', 'source_url': 'https://giignl.org/', 'dataset': 'lng_imports_thirdparty',
        'expected_frequency': 'annual', 'historical_start_date': '2024', 'latest_observation_date': '2025-12-31', 'last_successful_retrieval': NOW,
        'typical_publication_lag': '~5-6 tháng sau cuối năm (báo cáo 2025 phát hành 06/2025)', 'coverage': '2 năm (2024, 2025) + cơ cấu theo nguồn 2025; bản 2024 (dữ liệu 2023) không tải được từ giignl.org',
        'access_method': 'Bán tự động: tải PDF công khai, nhập số theo FACTS', 'license_status': 'PDF công khai, chỉ dùng trích số liệu có dẫn nguồn'}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()
