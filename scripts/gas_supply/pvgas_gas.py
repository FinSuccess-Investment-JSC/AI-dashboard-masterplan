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
from _gas_common import OUT, ob, write_source  # noqa: E402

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
    main_group_press()


# ---- Bổ sung 06/12/2026 (NẠP-2): số PV GAS toàn Tổng công ty / khu vực / công suất, đối chiếu từng dòng với bài báo gốc đã lưu ----
# pvgas.com.vn trả 403 (Cloudflare) cho client tự động -> không vượt chặn; mỗi số được kiểm bằng cách tìm đúng câu trong bản báo chí
# đăng lại nội dung PV GAS (file lưu ở data/raw/gas-supply/external-ai/p4p6/). Khác nguồn/khác định nghĩa nên đặt metric_id riêng,
# KHÔNG cộng và KHÔNG so với: (a) pgv_* (chỉ các NMĐ của PGV), (b) khí khô nội địa NSO, (c) khí về bờ Petrovietnam.
SID2 = 'pvgas_group_via_press'
BPL = 'https://baophapluat.vn/pv-gas-no-luc-cung-cap-khi-cho-san-xuat-dien.html'
BPL_DOC = 'Báo Pháp luật 02/07/2025: PV GAS nỗ lực cung cấp khí cho sản xuất điện (buổi làm việc Bộ Công Thương – PV GAS; bản gốc pvgas.com.vn bị chặn 403)'
SGGP = 'https://www.sggp.org.vn/pv-gas-thiet-lap-nhieu-ky-luc-va-cot-moc-quan-trong-hoan-thanh-toan-dien-vuot-muc-ke-hoach-sxkd-nam-2024-post774743.html'
SGGP_DOC = 'SGGP 25/12/2024: PV GAS thiết lập nhiều kỷ lục và cột mốc quan trọng, hoàn thành toàn diện, vượt mức kế hoạch SXKD năm 2024 (bản gốc pvgas.com.vn bị chặn 403)'
STB = 'https://stockbiz.vn/tin-tuc/gas-tru-cot-khi-cho-tuong-lai-nang-luong-viet-nam/38439233'
STB_DOC = 'StockBiz 21/02/2026: GAS – trụ cột khí cho tương lai năng lượng Việt Nam (tổng kết 2025; bản gốc pvgas.com.vn bị chặn 403)'
VCCI = 'https://www.vcci.com.vn/en/news/6-thang-dau-nam-pv-gas-hoan-thanh-ke-hoach-loi-nhuan-va-nop-ngan-sach-cho-ca-nam'
VCCI_DOC = 'VCCI 24/08/2026: PV GAS hoàn thành kế hoạch lợi nhuận và nộp ngân sách cho cả năm (kết quả 7 tháng 2026)'
PLO = 'https://plo.vn/pv-gas-khang-dinh-vi-the-voi-3-ky-luc-viet-nam-post877303.html'
PLO_DOC = 'PLO 25/10/2025: PV GAS khẳng định vị thế với 3 Kỷ lục Việt Nam'
SC_POWER = 'Khí PV GAS cung cấp cho sản xuất điện theo khu vực (báo cáo PV GAS với Bộ Công Thương); khác chỉ tiêu pgv_* (chỉ NMĐ của PGV) và khác khí về bờ/khí khai thác'
SC_GROUP = 'Toàn Tổng công ty Khí Việt Nam (PV GAS), GỒM LNG tái hóa; không phải khí khô nội địa thuần, không so với NSO/Petrovietnam'


def main_group_press():
    def r(ds, series, asset, metric, name, ps, pe, freq, v, unit, basis, scope, st, url, doc, pubd, note, q=None):
        o = ob(ds, series, asset, metric, name, ps, pe, freq, v, unit, basis, scope, st, SID2, url, doc, pubd, note)
        if q:
            o['value_qualifier'] = q
        return o
    D = 'regional_gas_deliveries'
    rows = [
        r(D, 'pvgas_gas_supplied_to_power.2024', 'region_dong_nam_bo', 'pvgas_gas_supplied_to_power',
          'Khí PV GAS cấp cho sản xuất điện – Đông Nam Bộ', '2024-01-01', '2024-12-31', 'annual', 3018, 'triệu Sm3',
          'cả năm 2024, "đạt sản lượng"', SC_POWER, 'Reported actual', BPL, BPL_DOC, '2025-07-02',
          '"Trong năm 2024, khu vực Đông Nam Bộ (ĐNB) đạt sản lượng 3.018 triệu Sm³"; chưa nêu rõ có gồm LNG tái hóa hay không – không tách'),
        r(D, 'pvgas_gas_supplied_to_power.2024', 'region_tay_nam_bo', 'pvgas_gas_supplied_to_power',
          'Khí PV GAS cấp cho sản xuất điện – Tây Nam Bộ', '2024-01-01', '2024-12-31', 'annual', 1210, 'triệu Sm3',
          'cả năm 2024, "ghi nhận mức tiêu thụ"', SC_POWER, 'Reported actual', BPL, BPL_DOC, '2025-07-02',
          '"khu vực Tây Nam Bộ (TNB) ghi nhận mức tiêu thụ 1.210 triệu Sm³"'),
        r(D, 'pvgas_gas_supplied_to_power.5m2025', 'region_dong_nam_bo', 'pvgas_gas_supplied_to_power',
          'Khí PV GAS cấp cho sản xuất điện – Đông Nam Bộ', '2025-01-01', '2025-05-31', 'cumulative_ytd', 1199, 'triệu Sm3',
          '5 tháng đầu năm 2025, lũy kế; GỒM 150 triệu Sm3 LNG tái hóa', SC_POWER + '; số này gồm LNG tái hóa', 'Reported actual',
          BPL, BPL_DOC, '2025-07-02',
          '"Trong 5 tháng đầu năm 2025, khu vực ĐNB tiêu thụ 1.199 triệu Sm³ (gồm 150 triệu Sm³ LNG tái hóa"; không so trực tiếp với số cả năm 2024'),
        r(D, 'pvgas_gas_supplied_to_power.5m2025', 'region_tay_nam_bo', 'pvgas_gas_supplied_to_power',
          'Khí PV GAS cấp cho sản xuất điện – Tây Nam Bộ', '2025-01-01', '2025-05-31', 'cumulative_ytd', 501, 'triệu Sm3',
          '5 tháng đầu năm 2025, lũy kế', SC_POWER, 'Reported actual', BPL, BPL_DOC, '2025-07-02',
          '"tại khu vực TNB tiêu thụ 501 triệu Sm³"'),
        r(D, 'pvgas_gas_produced_supplied_incl_lng.2024', 'pvgas_group', 'pvgas_gas_produced_supplied_incl_lng',
          'Khí sản xuất và cung cấp (gồm khí tái hóa từ LNG) – PV GAS', '2024-01-01', '2024-12-31', 'annual', 6.4, 'tỷ m3',
          'năm 2024, số DỰ KIẾN công bố 25/12/2024', SC_GROUP, 'Official estimated actual', SGGP, SGGP_DOC, '2024-12-25',
          '"PV GAS dự kiến ... Khí sản xuất và cung cấp (bao gồm khí tái hóa từ LNG) đạt trên 6,4 tỷ m3, bằng 102% kế hoạch"; "trên" = cận dưới; số dự kiến trước khi hết năm', 'more_than'),
        r(D, 'pvgas_gas_received_incl_lng.2024', 'pvgas_group', 'pvgas_gas_received_incl_lng',
          'Khí tiếp nhận (gồm LNG nhập khẩu) – PV GAS', '2024-01-01', '2024-12-31', 'annual', 7, 'tỷ m3',
          'năm 2024, số DỰ KIẾN công bố 25/12/2024', SC_GROUP + '; đây là khí tiếp nhận, khác khí cung cấp', 'Official estimated actual',
          SGGP, SGGP_DOC, '2024-12-25',
          '"khí tiếp nhận (bao gồm LNG nhập khẩu) đạt gần 7 tỷ m3, bằng 102% kế hoạch"; "gần" = cận trên; số dự kiến', 'approx_less_than'),
        r(D, 'pvgas_gas_produced_supplied_incl_lng.2025', 'pvgas_group', 'pvgas_gas_produced_supplied_incl_lng',
          'Khí khô và LNG tái hóa cung cấp – PV GAS', '2025-01-01', '2025-12-31', 'annual', 6.2, 'tỷ m3',
          'năm 2025 (tổng kết, không ghi "ước")', SC_GROUP + '; hai loại khí gộp', 'Reported actual', STB, STB_DOC, '2026-02-21',
          '"cung cấp trên 6,2 tỷ m³ khí khô và LNG tái hóa"; "trên" = cận dưới; khác định nghĩa với 2024 (2024 ghi "khí sản xuất và cung cấp") nên không tính YoY', 'more_than'),
        r(D, 'pvgas_gas_consumption.7m2026', 'pvgas_group', 'pvgas_gas_consumption',
          'Sản lượng khí tiêu thụ – PV GAS', '2026-01-01', '2026-07-31', 'cumulative_ytd', 4.2, 'tỷ Sm3',
          '7 tháng đầu năm 2026, lũy kế', SC_GROUP, 'Official preliminary', VCCI, VCCI_DOC, '2026-08-24',
          '"Trong 7 tháng đầu năm, sản lượng khí tiêu thụ đạt trên 4,2 tỷ Sm³, bằng 105% kế hoạch, tăng 17% so với cùng kỳ"; "trên" = cận dưới', 'more_than'),
        # công suất (không phải sản lượng, không phải khả năng cấp khí khả dụng)
        r('gas_system_capacity', 'plant_nam_con_son.max_capacity', 'plant_nam_con_son', 'plant_max_capacity',
          'Công suất xử lý tối đa – Nhà máy xử lý khí Nam Côn Sơn', None, '2013-12-31', 'point_in_time', 22, 'triệu m3 khí/ngày đêm',
          'công suất tối đa từ năm 2013 theo hồ sơ kỷ lục Việt Nam', 'Công suất xử lý của nhà máy; KHÔNG phải sản lượng thực tế hay khả năng cấp khí khả dụng', 'Reported actual',
          PLO, PLO_DOC, '2025-10-25',
          '"Từ năm 2013, công suất tối đa đạt 22 triệu m³ khí/ngày đêm, tương đương khoảng 8.0 tỷ m³ khí/năm"; period_end = năm đạt mức này'),
        r('gas_system_capacity', 'pipeline_nam_con_son.max_capacity', 'pipeline_nam_con_son', 'pipeline_max_capacity',
          'Công suất vận chuyển tối đa – Đường ống khí Nam Côn Sơn', None, '2025-10-25', 'point_in_time', 23.2, 'triệu m3 khí/ngày đêm',
          'công suất vận chuyển tối đa theo hồ sơ kỷ lục Việt Nam', 'Công suất đường ống 26 inch, 371,09 km; KHÔNG phải lưu lượng thực tế; không cộng với công suất nhà máy xử lý (khác công đoạn)', 'Reported actual',
          PLO, PLO_DOC, '2025-10-25',
          '"công suất vận chuyển tối đa 23,2 triệu m³ khí/ngày đêm"; period_end = ngày bài đăng (không nêu ngày hiệu lực)'),
    ]
    reg = {'registry_file': 'pvgas_group_press', 'source_id': SID2, 'source_name': 'PV GAS – số toàn Tổng công ty, khu vực, công suất (qua báo chí đăng lại)',
           'source_url': 'https://www.pvgas.com.vn/', 'datasets': ['regional_gas_deliveries', 'gas_system_capacity'],
           'expected_frequency': 'năm / lũy kế (hội nghị, tổng kết)', 'historical_start_date': '2024-01-01',
           'latest_observation_date': '2026-07-31',
           'typical_publication_lag_days': {'2024': 'số dự kiến, trước hết năm', '2025': 52, '7M2026': 24},
           'coverage': {'observations': len(rows), 'note': 'điểm lẻ năm/lũy kế; không có chuỗi tháng/quý; định nghĩa đổi giữa các năm'},
           'access_method': 'pvgas.com.vn trả 403 (Cloudflare) – không vượt chặn; nhập tay từ báo chí; mỗi số đã được tìm đúng câu trong bản lưu',
           'license_status': 'thông tin công bố công khai, nguồn thứ cấp',
           'leads_unverified': ['Cửu Long: khí thu gom và vận chuyển lũy kế ~42 tỷ m3 (CSV ngoài, bài pvgas.com.vn 403, không tìm được bản đăng lại)']}
    write_source(SID2, rows, reg)
    import json
    p = OUT / 'gas_system_capacity.json'
    d = json.loads(p.read_text(encoding='utf8'))
    d['notes'] = ['Công suất hệ thống/nhà máy (point_in_time), KHÔNG phải sản lượng và không phải khả năng cấp khí khả dụng.',
                  'Công suất nhà máy xử lý và công suất đường ống là hai công đoạn khác nhau; không cộng.']
    d['source_script'] = 'scripts/gas_supply/pvgas_gas.py'
    p.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding='utf8')
    print('PV GAS group press:', len(rows), 'observations')


if __name__ == '__main__':
    main()
