#!/usr/bin/env python3
"""Petrovietnam / Bộ Công Thương -> domestic_gas_landed (khí về bờ toàn Tập đoàn, số lũy kế).

Nguồn kiểm chứng: bài trên moit.gov.vn trích báo cáo hội nghị Thăm dò - Khai thác 2026 của Petrovietnam.
File gốc đã lưu: data/raw/gas-supply/petrovietnam/moit_pvn_exploration_2026.html (câu chứa số liệu đã kiểm bằng tìm chuỗi).
Chỉ nhận số công bố là số lũy kế (9 tháng 2026; 5 năm 2021-2025). KHÔNG suy ra số tháng/quý từ số lũy kế; KHÔNG gộp với sản lượng
khai thác của Cục Thống kê (khác định nghĩa: 'khí về bờ' khác 'khí thiên nhiên dạng khí' của NSO).
Petrovietnam chưa có bảng số theo tháng công khai: kiểm tra bán tự động các thông cáo tổng kết tháng/quý rồi thêm bản ghi vào
RECORDS (kèm URL + câu trích).
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from _gas_common import ob, write_source  # noqa: E402

SID = 'petrovietnam_via_moit'
URL = 'https://moit.gov.vn/tin-tuc/gia-tang-nguon-cung-dau-khi-cung-co-nen-tang-an-ninh-nang-luong.html'
DOC = 'moit.gov.vn: Gia tăng nguồn cung dầu khí, củng cố nền tảng an ninh năng lượng (hội nghị Thăm dò-Khai thác 2026)'
SC = 'Khí về bờ toàn Petrovietnam (khối Thăm dò-Khai thác); không phải khí khai thác theo NSO, không phải khí cấp cho hộ tiêu thụ'
RECORDS = [
    dict(ps='2026-01-01', pe='2026-09-30', freq='cumulative_ytd', v=4.82, st='Official preliminary',
         note='"4,82 tỷ m3 khí về bờ (đạt 80% Kế hoạch Chính phủ giao)" trong 9 tháng 2026; số lũy kế, không chia ra tháng'),
    dict(ps='2021-01-01', pe='2025-12-31', freq='multi_year_cumulative', v=35.21, st='Reported actual',
         note='"35,21 tỷ m3 khí về bờ" tổng 5 năm 2021-2025, đạt kế hoạch Chính phủ cả 5 năm; không dùng làm số năm'),
]


def main():
    rows = [ob('domestic_gas_landed', f'petrovietnam_gas_landed.{r["freq"]}', 'vn_total', 'petrovietnam_gas_landed',
               'Khí về bờ – Petrovietnam', r['ps'], r['pe'], r['freq'], r['v'], 'tỷ m3',
               'khí về bờ, số lũy kế công bố (Petrovietnam)', SC, r['st'], SID, URL, DOC, '2026-11-10', r['note']) for r in RECORDS]
    reg = {'registry_file': 'petrovietnam', 'source_id': SID, 'source_name': 'Petrovietnam (qua Bộ Công Thương)',
           'source_url': 'https://www.petrovietnam.vn/', 'datasets': ['domestic_gas_landed'],
           'expected_frequency': 'monthly/quarterly (thông cáo tổng kết)',
           'historical_start_date': '2021-01-01', 'latest_observation_date': '2026-09-30',
           'typical_publication_lag_days': {'9M2026': 41, 'note': 'kỳ kết thúc 30/09/2026, bài MOIT ngày 10/11/2026; mẫu 1 điểm'},
           'coverage': {'observations': len(rows), 'note': 'chỉ 2 số lũy kế; chưa có chuỗi tháng/quý khí về bờ công khai đã kiểm chứng'},
           'access_method': 'bán tự động: đọc thông cáo trên petrovietnam.vn / moit.gov.vn (HTTP 200), nhập RECORDS có trích dẫn',
           'license_status': 'thông tin công bố công khai',
           'leads_unverified': ['6T2025 khai thác khí 2,99 tỷ m3 (kết quả tìm kiếm tóm tắt, chưa mở được bài gốc)',
                                'Mục tiêu 2026-2030: khí trong nước 7-11 tỷ m3/năm (MOIT, planned – thuộc gas_project_capacity)']}
    write_source(SID, rows, reg)
    print('Petrovietnam:', len(rows), 'observations')


if __name__ == '__main__':
    main()
