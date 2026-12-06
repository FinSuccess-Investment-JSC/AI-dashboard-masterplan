#!/usr/bin/env python3
"""DATA-6: lng_regasified_volume + lng_terminal_throughput. Chỉ số liệu tái hóa/sendout do PV GAS/Petrovietnam công bố. Không suy từ lượng nhập."""
from lng_receipts import obs, write_dataset

ZN = 'https://znews.vn/pv-gas-kien-nghi-uu-tien-khi-noi-dia-thuc-day-tieu-thu-lng-tai-hoa-post1564439.html'


def build():
    return [obs('lng_regas_se_region', 'terminal_thi_vai', 'lng_regasified_volume', '2025-05-31', '2025-01-01', '2025-05-31', 'ytd',
                150, 'million Sm3', 'regasified_lng_consumed_by_southeast_region', 'Đông Nam Bộ (PV GAS báo cáo Bộ Công Thương)',
                'Reported actual', 'pvgas_press', ZN, 'znews.vn 28/06/2025 (PV GAS làm việc với Bộ Công Thương)', '2025-06-28',
                original_value=150, original_unit='triệu Sm3', event_id='regas_se_5m_2025',
                total_se_region_consumption_mm3sm3=1199,
                note='5 tháng đầu 2025 khu vực Đông Nam Bộ tiêu thụ 1.199 triệu Sm3 (gồm 150 triệu Sm3 LNG tái hóa). Số lũy kế 5 tháng, không phải từng tháng.')]


NOTES = ('Chỉ 1 điểm LNG tái hóa công khai xác minh được (5T/2025, lũy kế). PV GAS nêu "LNG tái hóa tăng trên 10%" năm 2025 không kèm số. '
         'Số "gần 400 triệu m3 tái hóa 6T/2025" chỉ thấy ở một bản tóm tắt tìm kiếm, không tải lại được nên KHÔNG dùng. '
         'Không có số theo tháng/quý công khai; cần báo cáo PV GAS quý/năm hoặc Petrovietnam để mở rộng (bán tự động).')
NOTES_TP = ('Không có throughput/sendout từng terminal công bố theo kỳ (chỉ có công suất và lô tiếp nhận). Dataset để trống có chủ đích; chart F3/F4 phải ẩn. '
            'Khi có dữ liệu phải phân biệt throughput nhập kho (receipt) với sendout (tái hóa).')

if __name__ == '__main__':
    print('lng_regasified_volume', write_dataset('lng_regasified_volume', build(), NOTES))
    print('lng_terminal_throughput', write_dataset('lng_terminal_throughput', [], NOTES_TP))
