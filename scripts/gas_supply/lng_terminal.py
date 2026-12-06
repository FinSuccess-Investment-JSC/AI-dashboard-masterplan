#!/usr/bin/env python3
"""DATA-6: lng_terminal_capacity + lng_terminal_project_milestones (existing / approved / planned; không dự đoán ngày hoàn thành)."""
from lng_receipts import obs, write_dataset

SV = 'https://vietstock.vn/2026/04/pv-gas-nhap-khau-bo-sung-gan-60000-tan-lng-chu-dong-dam-bao-nguon-khi-cho-mua-kho-34-1426486.htm'
CF = 'https://cafef.vn/mot-tau-vang-long-se-duoc-dua-ve-kho-cang-300-trieu-usd-thi-vai-trong-thang-nay-188250413130602473.chn'
TI = 'https://theinvestor.vn/petrovietnam-asks-pv-gas-to-triple-lng-thi-vai-terminal-to-3-mln-tons-d14411.html'
PLO = 'https://plo.vn/pv-gas-vuot-ke-hoach-6-thang-dau-nam-2025-tang-toc-cho-giai-doan-cuoi-nam-post858845.html'
VN = 'https://vnbusiness.vn/pv-gas-hoan-thanh-tiep-nhan-gan-70000-tan-lng-dau-tien-ve-kho-thi-vai.html'
PVG_PAGE = 'https://www.pvgas.com.vn/bai-viet/nhap-khau-khi-1'
GII26 = 'https://giignl-documents.s3.fr-par.scw.cloud/public/giignl-2026-annual-report.pdf'
AGP = 'https://agplng.com/wp-content/uploads/2026/04/CMLNG-Press-Release-Acquisition-21-Apr-2026FL-3.pdf'
QD338 = 'https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2024/4/41815/49967-1-2024605-606338-qd-ttg.pdf'
PVN_SM = 'https://petrovietnam.vn/pv-gas-va-tap-doan-aes-ky-thoa-thuan-cac-dieu-khoan-chinh-cua-hop-dong-lien-doanh-du-an-kho-cang-lng-son-my-15382'
HT = 'https://stockbiz.vn/tin-tuc/ha-tinh-phe-duyet-quy-hoach-chi-tiet-du-an-kho-lng-bac-trung-bo-gan-53-ha-tai-khu-kinh-te-vung-ang/41388768'


def cap(sid, metric, d0, val, unit, ou, status, basis, url, doc, pub, note, **extra):
    return obs(sid, 'terminal_thi_vai', metric, d0 or pub, d0, None, 'point_in_time', val, unit, basis,
               'terminal design/certified capacity', status, 'pvgas_press', url, doc, pub,
               original_value=val, original_unit=ou, note=note)


def cap2(asset, sid, metric, d0, val, unit, ou, status, basis, url, doc, pub, note, **extra):
    return obs(sid, asset, metric, d0 or pub, d0, None, 'point_in_time', val, unit, basis,
               'terminal design/certified capacity', status, 'pvgas_press', url, doc, pub,
               original_value=val, original_unit=ou, note=note, verification='Đã đối chiếu với trang/tài liệu gốc (NẠP-3, 06/12/2026)', **extra)


def ms(mid, label, stage, date, status, url, doc, pub, note, asset='terminal_thi_vai', precision='day', **extra):
    return obs('lng_terminal_milestone', asset, 'milestone:' + mid, date or pub, date, date, 'event', None, 'date',
               'official_milestone', 'LNG terminal project', status, 'pvgas_press', url, doc, pub,
               original_value=label, original_unit='text', milestone=mid, label=label, stage=stage,
               date_known=bool(date), date_precision=precision if date else None, note=note, **extra)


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
            'Planned capacity', 'planned_design_throughput', PVG_PAGE, 'PV GAS "Nhập khẩu khí" mục 3 (nâng từ 1 lên 3 triệu tấn/năm, kế hoạch hoàn thành 2030); GIIGNL 2026 tr.in 48: "expansion to triple capacity to 3 MTPA is currently underway"', '2026-08-01',
            'Giai đoạn 2 Thị Vải. Trang PV GAS có metadata đăng 08/03/2018 nhưng nội dung cập nhật 2026 (nêu số liệu 7 tháng 2026). Quy hoạch QĐ 338/QĐ-TTg ghi 2 triệu tấn/năm (xem dòng riêng); không chọn hộ.',
            target_year=2030),
        cap('lng_terminal_throughput_planned_qd338', 'design_throughput_mtpa', None, 2.0, 'Mt/year', 'triệu tấn/năm',
            'Planned capacity', 'planned_design_throughput_national_plan', QD338, 'QĐ 338/QĐ-TTg, Bảng 4 (trang PDF 14): "Mở rộng, nâng công suất kho LNG Thị Vải — 2 triệu tấn/năm, giai đoạn 2021–2030"', '2024-04-24',
            'Quy hoạch quốc gia ghi 2; chưa rõ là công suất sau mở rộng hay phần tăng thêm; khác 3 triệu tấn/năm của PV GAS. Không chọn hộ.'),
        # Cái Mép (Hải Linh / AG&P LNG)
        cap2('terminal_cai_mep', 'lng_terminal_throughput_design', 'design_throughput_mtpa', '2025-06-01', 3.0, 'Mt/year', 'MTPA', 'Reported actual',
             'existing_design_throughput', GII26, 'GIIGNL Annual Report 2026, tr.in 48 (PDF 26): "The terminal has a capacity of 3 MTPA, expandable to 6 MTPA"', None,
             'Công suất, không phải lưu lượng thực tế; ngày = tháng bắt đầu vận hành thương mại theo GIIGNL (AG&P ghi Q3/2025).'),
        cap2('terminal_cai_mep', 'lng_terminal_throughput_planned', 'design_throughput_mtpa', None, 6.0, 'Mt/year', 'MTPA', 'Planned capacity',
             'planned_design_throughput', GII26, 'GIIGNL Annual Report 2026, tr.in 48; AG&P LNG press release 21/04/2026 ("initial capacity of 3 MTPA, expandable to 6 MTPA")', '2026-04-21',
             'Khả năng mở rộng, chưa có FID/ngày công bố.'),
        cap2('terminal_cai_mep', 'lng_terminal_storage', 'storage_capacity_m3', '2025-06-01', 220000, 'm3', 'm³', 'Reported actual',
             'existing_storage', AGP, 'AG&P LNG press release 21/04/2026: "three onshore tanks with a total LNG storage capacity of 220,000 m³"', '2026-04-21',
             'Số do chủ đầu tư công bố. GIIGNL 2026 (bảng terminal, 1 bồn 120.000 m³) lệch cơ sở/thời điểm; không tự hòa giải.'),
        # Sơn Mỹ (PV GAS – AES), kế hoạch
        cap2('terminal_son_my', 'lng_terminal_throughput_planned', 'design_throughput_mtpa', None, 3.6, 'Mt/year', 'triệu tấn/năm', 'Planned capacity',
             'planned_design_throughput', PVG_PAGE, 'PV GAS "Nhập khẩu khí" mục 2: "công suất giai đoạn 1 khoảng 3,6 triệu tấn LNG/năm"', '2026-08-01',
             'Kế hoạch; "khoảng 3,6". Trang PV GAS có metadata đăng 2018 nhưng nội dung 2026.'),
        cap2('terminal_son_my', 'lng_terminal_throughput_planned_next', 'design_throughput_mtpa', None, 6.0, 'Mt/year', 'triệu tấn/năm', 'Planned capacity',
             'planned_design_throughput_next_phase', PVG_PAGE, 'PV GAS "Nhập khẩu khí" mục 2: "dự kiến nâng lên 6 triệu tấn/năm ở giai đoạn tiếp theo"', '2026-08-01',
             'Kế hoạch giai đoạn sau; chưa có ngày.'),
        cap2('terminal_son_my', 'lng_terminal_throughput_planned_old', 'design_throughput_mtpa', None, 3.0, 'Mt/year', 'triệu tấn/năm', 'Planned capacity',
             'planned_design_throughput_superseded', PVN_SM, 'Petrovietnam: "công suất kho cảng là 3 triệu tấn/năm (cho giai đoạn 1 và lên đến 6 triệu tấn vào giai đoạn tiếp theo)"', None,
             'Công bố cũ (kế hoạch vận hành từ 2024); đã bị số ~3,6 triệu tấn/năm của PV GAS thay; giữ để đối chiếu.', superseded=True),
        # Vũng Áng, kế hoạch
        cap2('terminal_vung_ang', 'lng_terminal_throughput_planned', 'design_throughput_mtpa', None, 3.0, 'Mt/year', 'triệu tấn/năm', 'Planned capacity',
             'planned_design_throughput', PVG_PAGE, 'PV GAS "Nhập khẩu khí" mục 4: "quy mô giai đoạn 1 khoảng 3 triệu tấn LNG/năm"', '2026-08-01',
             'Kế hoạch; dự kiến vận hành 2029–2030 theo PV GAS.'),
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
        ms('phase2_3mtpa', 'Giai đoạn 2: mở rộng lên 3 triệu tấn/năm (kế hoạch hoàn thành năm 2030)', 'Planned capacity', '2030', 'Planned milestone', PVG_PAGE,
           'PV GAS "Nhập khẩu khí" mục 3: "Theo kế hoạch Dự án dự kiến hoàn thành năm 2030"; GIIGNL 2026 tr.in 48: "currently underway"', '2026-08-01',
           'Chỉ biết năm; ngày chỉ để đặt trên trục (precision=year). Trang PV GAS có metadata đăng 2018, nội dung 2026. GIIGNL ghi mở rộng "đang triển khai" nhưng không xác nhận khởi công.',
           precision='year', verification='Đã đối chiếu với trang/tài liệu gốc (NẠP-3, 06/12/2026)'),
        ms('cai_mep_ops_giignl', 'Cái Mép: bắt đầu vận hành thương mại (GIIGNL: tháng 06/2025)', 'Commercial operation', '2025-06', 'Reported actual', GII26,
           'GIIGNL Annual Report 2026, tr.in 48 (PDF 26): "commenced commercial operations in June 2025 following the receipt of its first commissioning cargo"', None,
           'Lệch với AG&P LNG (Q3/2025); lưu cả hai, không chọn hộ.', asset='terminal_cai_mep', precision='month',
           verification='Đã đối chiếu với trang/tài liệu gốc (NẠP-3, 06/12/2026)'),
        ms('cai_mep_ops_agp', 'Cái Mép: vận hành từ quý III/2025 (AG&P LNG)', 'Commercial operation', '2025-07', 'Reported actual', AGP,
           'AG&P LNG press release 21/04/2026: "The Cai Mep LNG Terminal has been operational since Q3 2025"', '2026-04-21',
           'Chỉ biết quý (07–09/2025); ngày chỉ để đặt trên trục. Lệch với GIIGNL (06/2025).', asset='terminal_cai_mep', precision='quarter',
           verification='Đã đối chiếu với trang/tài liệu gốc (NẠP-3, 06/12/2026)'),
        ms('cai_mep_expand_6mtpa', 'Cái Mép: khả năng mở rộng 3 → 6 MTPA (chưa có FID/ngày)', 'Planned capacity', None, 'Planned milestone', GII26,
           'GIIGNL 2026 tr.in 48; AG&P LNG 21/04/2026: "expandable to 6 MTPA"', '2026-04-21', 'Chưa có FID/ngày; không dự báo.', asset='terminal_cai_mep',
           verification='Đã đối chiếu với trang/tài liệu gốc (NẠP-3, 06/12/2026)'),
        ms('son_my_planned', 'Sơn Mỹ: giai đoạn 1 ~3,6 Mtpa, nâng 6 Mtpa giai đoạn sau (chưa có ngày)', 'Planned capacity', None, 'Planned milestone', PVG_PAGE,
           'PV GAS "Nhập khẩu khí" mục 2', '2026-08-01', 'Công bố cũ của Petrovietnam nêu vận hành từ 2024; hiện chưa có ngày. Không dự báo.', asset='terminal_son_my',
           verification='Đã đối chiếu với trang/tài liệu gốc (NẠP-3, 06/12/2026)'),
        ms('vung_ang_investment_policy', 'Vũng Áng: UBND Hà Tĩnh chấp thuận chủ trương đầu tư (QĐ 41/QĐ-UBND)', 'Approved expansion', '2025-09-18', 'Reported actual', PVG_PAGE,
           'PV GAS "Nhập khẩu khí" mục 4: "chấp thuận chủ trương đầu tư tại Quyết định số 41/QĐ-UBND ngày 18/9/2025"', '2026-08-01',
           'Giai đoạn 1 ~3 triệu tấn/năm; PV GAS đã phê duyệt dự án, bước vào thiết kế–mua sắm–thi công (chưa nêu ngày khởi công).', asset='terminal_vung_ang',
           verification='Đã đối chiếu với trang/tài liệu gốc (NẠP-3, 06/12/2026)'),
        ms('vung_ang_cod_planned', 'Vũng Áng: dự kiến hoàn thành và vận hành giai đoạn 2029–2030', 'Planned capacity', '2029', 'Planned milestone', PVG_PAGE,
           'PV GAS "Nhập khẩu khí" mục 4: "dự kiến hoàn thành và đưa vào vận hành trong giai đoạn 2029–2030"', '2026-08-01',
           'Khoảng năm 2029–2030 (date_end=2030); ngày chỉ để đặt trên trục.', asset='terminal_vung_ang', precision='range', date_end='2030',
           verification='Đã đối chiếu với trang/tài liệu gốc (NẠP-3, 06/12/2026)'),
        ms('detail_plan_approved', 'Hà Tĩnh duyệt quy hoạch chi tiết Kho LNG Bắc Trung Bộ (Vũng Áng, ~53 ha)', 'Approved expansion',
           '2026-08-12', 'Reported actual', HT, 'stockbiz.vn 12/08/2026 (chỉ xác minh theo tiêu đề)', '2026-08-12',
           'Chỉ xác minh theo tiêu đề tin (stockbiz.vn); chưa đối chiếu nội dung.', asset='terminal_vung_ang'),
    ]
    return c, m


NOTES_C = ('Công suất đã công bố, tách khỏi sản lượng thực hiện. Existing = Reported actual; kế hoạch = Planned capacity. '
           'Đã bổ sung (NẠP-3, 06/12/2026, đối chiếu trang gốc): Cái Mép (GIIGNL 2026, AG&P LNG 21/04/2026), Sơn Mỹ và Vũng Áng (PV GAS "Nhập khẩu khí"), quy hoạch QĐ 338/QĐ-TTg. Liên Chiểu, Cà Ná, Hải Phòng: chưa mở được trang gốc nên không đưa vào.')
NOTES_M = ('Gantt: stage thuộc {Under construction, Commissioning, Commercial operation, Planned capacity, Approved expansion}. '
           'Mốc date=null là mốc kế hoạch chưa có ngày chính thức (không vẽ thanh). date_precision=year/month nghĩa là ngày chỉ là mốc đặt trên trục.')

if __name__ == '__main__':
    c, m = build()
    print('lng_terminal_capacity', write_dataset('lng_terminal_capacity', c, NOTES_C))
    print('lng_terminal_project_milestones', write_dataset('lng_terminal_project_milestones', m, NOTES_M))
