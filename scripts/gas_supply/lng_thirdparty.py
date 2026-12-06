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

FACTS = [  # (năm, triệu tấn, trang, nguyên văn rút gọn)
    (2024, 0.3, 13, 'Vietnam imported 0.3 MT (+0.2 MT vs 2023)'),
]


def obs(y, mt, page, quote):
    return {
        'series_id': 'giignl.vn_import.annual.vn_total.lng_import_volume_giignl', 'asset_id': 'vn_total', 'metric_id': 'lng_import_volume_giignl',
        'observation_date': f'{y}-12-31', 'period_start': f'{y}-01-01', 'period_end': f'{y}-12-31', 'original_fiscal_period': None, 'frequency': 'annual',
        'value': round(mt * 1000, 1), 'original_value': mt, 'unit': 'kt', 'original_unit': 'Mt',
        'measurement_basis': 'GIIGNL: LNG nhập khẩu theo nước nhập (làm tròn 0,1 triệu tấn), không phải cơ sở hải quan; không cộng với series hải quan/mirror',
        'scope': 'Vietnam LNG imports, all origins, calendar year', 'data_status': 'Reported actual',
        'source_id': 'giignl_annual_report', 'source_url': URL, 'source_document': 'GIIGNL Annual Report 2025 (dữ liệu 2024); trích: ' + quote,
        'source_page': page, 'publication_date': '2025-06-10', 'publication_date_basis': 'tên file PDF công khai (20250610)',
        'retrieved_at': NOW, 'revision_id': 'giignl-2025-report',
    }


def main():
    o = [obs(*f) for f in FACTS]
    OUT.write_text(json.dumps({'dataset': 'lng_imports_thirdparty', 'generated_at': NOW, 'source_script': 'scripts/gas_supply/lng_thirdparty.py',
                               'notes': ['Nguồn thứ ba (GIIGNL), năm, làm tròn 0,1 Mt. Không gộp với lng_imports_monthly (hải quan, tháng).',
                                         'Số 2025 chưa có số công bố chính thức; số ước từ nhà cung cấp dữ liệu thương mại không đưa vào (Vendor estimated).'],
                               'observations': o}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    REG.write_text(json.dumps({
        'source_name': 'GIIGNL Annual Report (LNG nhập khẩu theo nước, nguồn thứ ba)', 'source_url': 'https://giignl.org/', 'dataset': 'lng_imports_thirdparty',
        'expected_frequency': 'annual', 'historical_start_date': '2024', 'latest_observation_date': '2024-12-31', 'last_successful_retrieval': NOW,
        'typical_publication_lag': '~5-6 tháng sau cuối năm (báo cáo 2025 phát hành 06/2025)', 'coverage': '1 năm (2024); bản 2024 (dữ liệu 2023) không tải được từ giignl.org',
        'access_method': 'Bán tự động: tải PDF công khai, nhập số theo FACTS', 'license_status': 'PDF công khai, chỉ dùng trích số liệu có dẫn nguồn'}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()
