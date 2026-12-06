#!/usr/bin/env python3
"""PV GAS (Chi nhánh Khí Tây Nam Bộ - KTN) -> domestic_gas_landed + regional_gas_deliveries (Tây Nam Bộ).

pvgas.com.vn chặn truy cập tự động (HTTP 403 Cloudflare) -> KHÔNG vượt chặn. Số liệu lấy từ bài báo trích báo cáo của KTN
(nguoiquansat.vn 10/06/2026); file gốc: data/raw/gas-supply/pvgas/nguoiquansat_ktn_2026h1.html (đã kiểm câu chứa 883/841).
Nhãn 'Official estimated actual' vì bài ghi "ước đạt" (khí vào bờ) / "khoảng" (khí cấp) và là nguồn thứ cấp.
Khí vào bờ KTN và khí cấp hộ tiêu thụ là hai chỉ tiêu riêng; không cộng, không so trực tiếp với số Petrovietnam.
Cập nhật: bán tự động (thêm bản ghi khi PV GAS/KTN công bố số mới).
Đồng thời tạo file rỗng gas_field_production / gas_basin_production nếu chưa có (chưa có số thực hiện cấp mỏ/bể đã kiểm chứng).
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from _gas_common import ob, write_source  # noqa: E402

SID = 'pvgas_ktn_via_press'
URL = 'https://nguoiquansat.vn/pv-gas-lan-dau-neu-moc-thoi-gian-nguy-co-thieu-khi-de-xuat-phuong-an-gui-pvn-296930.html'
DOC = 'Người Quan Sát 10/06/2026: PV GAS lần đầu nêu mốc thời gian nguy cơ thiếu khí (trích báo cáo KTN)'
SC = 'Chi nhánh Khí Tây Nam Bộ (PV GAS); không đại diện toàn bộ khí cấp Tây Nam Bộ từ mọi nguồn'


def main():
    rows = [
        ob('domestic_gas_landed', 'pvgas_ktn_gas_landed.semiannual', 'region_tay_nam_bo', 'pvgas_ktn_gas_landed',
           'Khí vào bờ – Chi nhánh Khí Tây Nam Bộ', '2026-01-01', '2026-06-30', 'semiannual', 883, 'triệu Sm3',
           '6 tháng đầu năm 2026, ước đạt (KTN)', SC, 'Official estimated actual', SID, URL, DOC, '2026-06-10',
           '"sản lượng khí vào bờ ước đạt 883 triệu Sm³"; báo đăng 10/06 nên 6 tháng gồm phần ước'),
        ob('regional_gas_deliveries', 'pvgas_ktn_gas_delivered_consumers.semiannual', 'region_tay_nam_bo',
           'pvgas_ktn_gas_delivered_consumers', 'Khí cấp cho hộ tiêu thụ – Chi nhánh Khí Tây Nam Bộ', '2026-01-01', '2026-06-30',
           'semiannual', 841, 'triệu Sm3', '6 tháng đầu năm 2026, khoảng (KTN)', SC, 'Official estimated actual', SID, URL, DOC,
           '2026-06-10', '"lượng khí cấp cho các hộ tiêu thụ đạt khoảng 841 triệu Sm³"'),
    ]
    reg = {'registry_file': 'pvgas', 'source_id': SID, 'source_name': 'PV GAS – Chi nhánh Khí Tây Nam Bộ (qua báo chí)',
           'source_url': 'https://www.pvgas.com.vn/', 'datasets': ['domestic_gas_landed', 'regional_gas_deliveries'],
           'expected_frequency': 'không định kỳ (báo cáo/hội nghị)', 'historical_start_date': '2026-01-01',
           'latest_observation_date': '2026-06-30',
           'typical_publication_lag_days': {'H1-2026': 'báo 10/06/2026, trước hết kỳ (số ước)'},
           'coverage': {'observations': len(rows), 'note': 'một điểm bán niên; chưa có chuỗi tháng/quý'},
           'access_method': 'pvgas.com.vn trả 403 (Cloudflare) cho client tự động – không vượt chặn; nhập tay từ báo chí trích báo cáo gốc',
           'license_status': 'số liệu công bố công khai, nguồn thứ cấp',
           'leads_unverified': ['PV GAS 2025: cung cấp >6,2 tỷ m3 khí khô + LNG tái hóa (gộp hai loại, không dùng cho series khí khô)']}
    write_source(SID, rows, reg, empty_datasets=('gas_field_production', 'gas_basin_production'))
    print('PV GAS:', len(rows), 'observations')


if __name__ == '__main__':
    main()
