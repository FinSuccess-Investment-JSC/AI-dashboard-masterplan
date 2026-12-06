#!/usr/bin/env python3
"""DATA-6: lng_terminal_capacity + lng_terminal_project_milestones (existing / approved / planned; không dự đoán ngày hoàn thành)."""
from lng_receipts import obs, write_dataset

SV = 'https://vietstock.vn/2026/04/pv-gas-nhap-khau-bo-sung-gan-60000-tan-lng-chu-dong-dam-bao-nguon-khi-cho-mua-kho-34-1426486.htm'
CF = 'https://cafef.vn/mot-tau-vang-long-se-duoc-dua-ve-kho-cang-300-trieu-usd-thi-vai-trong-thang-nay-188250413130602473.chn'
TI = 'https://theinvestor.vn/petrovietnam-asks-pv-gas-to-triple-lng-thi-vai-terminal-to-3-mln-tons-d14411.html'
PLO = 'https://plo.vn/pv-gas-vuot-ke-hoach-6-thang-dau-nam-2025-tang-toc-cho-giai-doan-cuoi-nam-post858845.html'
VN = 'https://vnbusiness.vn/pv-gas-hoan-thanh-tiep-nhan-gan-70000-tan-lng-dau-tien-ve-kho-thi-vai.html'
HT = 'https://stockbiz.vn/tin-tuc/ha-tinh-phe-duyet-quy-hoach-chi-tiet-du-an-kho-lng-bac-trung-bo-gan-53-ha-tai-khu-kinh-te-vung-ang/41388768'


def cap(sid, metric, d0, val, unit, ou, status, basis, url, doc, pub, note):
    return obs(sid, 'terminal_thi_vai', metric, d0 or pub, d0, None, 'point_in_time', val, unit, basis,
               'terminal design/certified capacity', status, 'pvgas_press', url, doc, pub,
               original_value=val, original_unit=ou, note=note)


def ms(mid, label, stage, date, status, url, doc, pub, note, asset='terminal_thi_vai', precision='day'):
    return obs('lng_terminal_milestone', asset, 'milestone:' + mid, date or pub, date, date, 'event', None, 'date',
               'official_milestone', 'LNG terminal project', status, 'pvgas_press', url, doc, pub,
               original_value=label, original_unit='text', milestone=mid, label=label, stage=stage,
               date_known=bool(date), date_precision=precision if date else None, note=note)


def build():
    c = [
        cap('lng_terminal_storage', 'storage_capacity_m3', '2023-10-01', 180000, 'm3', 'm3', 'Reported actual', 'existing_storage',
            CF, 'cafef.vn 13/04/2025', '2025-04-13', 'Bồn chứa 180.000 m3 (Thị Vải). Existing capacity; ngày = khánh thành 10/2023.'),
        cap('lng_terminal_throughput_design', 'design_throughput_mtpa', '2023-10-01', 1.0, 'Mt/year', 'triệu tấn/năm',
            'Reported actual', 'existing_design_throughput', TI, 'theinvestor.vn (khánh thành 10/2023)', '2023-10-01',
            'Existing capacity: công suất qua kho thiết kế 1 triệu tấn/năm.'),
        cap('lng_terminal_regas_capacity', 'regas_capacity_mm3sm3_per_day', '2025-03-06', 7.7, 'million Sm3/day', 'triệu Sm3/ngày',
            'Reported actual', 'certified_regas_capacity', CF, 'cafef.vn 13/04/2025 (5,7→7,7 triệu Sm3/ngày, chứng nhận từ 6/3/2025)', '2025-04-13',
            'Một bản tin PV GAS ghi "sm3/h" (lỗi đơn vị); bản cafef nêu triệu Sm3/ngày. Bị thay bằng mốc 2026.'),
        cap('lng_terminal_regas_capacity', 'regas_capacity_mm3sm3_per_day', '2026-04-10', 9.5, 'million Sm3/day', 'triệu Sm3/ngày (288 tấn/giờ)',
            'Reported actual', 'certified_regas_capacity', SV, 'vietstock.vn 10/04/2026 (288 t/h ≈ 9,5 triệu Sm3/ngày, +68% so với thiết kế)', '2026-04-10',
            'Existing capacity hiện hành.'),
        cap('lng_terminal_regas_capacity_tph', 'regas_capacity_t_per_hour', '2026-04-10', 288, 't/hour', 'tấn/giờ',
            'Reported actual', 'certified_regas_capacity', SV, 'vietstock.vn 10/04/2026', '2026-04-10', ''),
        cap('lng_terminal_throughput_planned', 'design_throughput_mtpa', None, 3.0, 'Mt/year', 'triệu tấn/năm',
            'Planned capacity', 'planned_design_throughput', TI, 'theinvestor.vn; plo.vn 2025 (mở rộng lên 3 triệu tấn/năm)', '2025-07-01',
            'Giai đoạn 2 Thị Vải; chưa có năm vận hành chính thức nên không dự đoán.'),
    ]
    m = [
        ms('construction_start', 'Khởi công kho 1 triệu tấn', 'Under construction', '2019-01-01', 'Reported actual', CF,
           'cafef.vn 13/04/2025 (khởi công năm 2019)', '2025-04-13', 'Chỉ biết năm 2019.', precision='year'),
        ms('first_lng_cargo', 'Chuyến LNG đầu tiên (Maran Gas Achilles)', 'Commissioning', '2023-07-10', 'Reported actual', VN,
           'vnbusiness.vn 20/07/2023', '2023-07-20', ''),
        ms('inauguration', 'Khánh thành kho cảng LNG Thị Vải', 'Commercial operation', '2023-10-01', 'Reported actual', TI,
           'theinvestor.vn (khánh thành 10/2023)', '2023-10-01', 'Chỉ biết tháng.', precision='month'),
        ms('regas_upgrade_7_7', 'Nâng công suất tái hóa 7,7 triệu Sm3/ngày (chứng nhận)', 'Commercial operation', '2025-03-06',
           'Reported actual', CF, 'cafef.vn 13/04/2025', '2025-04-13', ''),
        ms('regas_upgrade_288tph', 'Nâng công suất tái hóa 288 tấn/giờ', 'Commercial operation', '2026-04-10', 'Reported actual', SV,
           'vietstock.vn 10/04/2026', '2026-04-10', 'Ngày = ngày đăng tin hoàn thành; ngày hoàn tất thực tế không nêu.'),
        ms('phase2_3mtpa', 'Giai đoạn 2: mở rộng lên 3 triệu tấn/năm', 'Planned capacity', None, 'Planned milestone', PLO,
           'plo.vn 2025; theinvestor.vn', '2025-07-01', 'Chưa có FID/ngày vận hành công bố; ngày để trống, không dự báo.'),
        ms('detail_plan_approved', 'Hà Tĩnh duyệt quy hoạch chi tiết Kho LNG Bắc Trung Bộ (Vũng Áng, ~53 ha)', 'Approved expansion',
           '2026-08-12', 'Reported actual', HT, 'stockbiz.vn 12/08/2026 (chỉ xác minh theo tiêu đề)', '2026-08-12',
           'Chỉ xác minh theo tiêu đề tin; chưa đọc công suất. Chưa vận hành.', asset='terminal_vung_ang_planned'),
    ]
    return c, m


NOTES_C = ('Công suất đã công bố, tách khỏi sản lượng thực hiện. Existing = Reported actual; kế hoạch = Planned capacity. '
           'Cái Mép (Hải Linh/AG&P), Sơn Mỹ, Liên Chiểu, Cà Ná: chưa xác minh được hồ sơ chính thức trong phiên này nên không đưa vào.')
NOTES_M = ('Gantt: stage thuộc {Under construction, Commissioning, Commercial operation, Planned capacity, Approved expansion}. '
           'Mốc date=null là mốc kế hoạch chưa có ngày chính thức (không vẽ thanh). date_precision=year/month nghĩa là ngày chỉ là mốc đặt trên trục.')

if __name__ == '__main__':
    c, m = build()
    print('lng_terminal_capacity', write_dataset('lng_terminal_capacity', c, NOTES_C))
    print('lng_terminal_project_milestones', write_dataset('lng_terminal_project_milestones', m, NOTES_M))
