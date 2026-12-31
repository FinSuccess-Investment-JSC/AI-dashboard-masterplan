# QC — electricity_consumption (sinh tự động, không sửa tay)

Dựng lúc: 2026-12-31T13:29:39+07:00. Chi tiết đầy đủ: `data/electricity-consumption/qc.json`.

## 1. Tổng quan

| Chỉ số | Giá trị |
|---|---|
| raw_files | 9 |
| records_read | 2238 |
| records_accepted | 2238 |
| records_rejected | 0 |
| records_duplicate_dropped | 0 |
| records_unmapped_segment | 32 |
| keys_with_revision | 189 |
| series_points | 803 |
| series | 72 |
| iip_points | 190 |
| ytd_growth_records_unused | 0 |
| lỗi (error) | 0 |
| cảnh báo (warning) | 192 |
| thông tin (info) | 207 |

## 2. Theo file thô

| File | Đọc | Nạp | Loại |
|---|---|---|---|
| ai_supplement_20261207.json | 427 | 427 | 0 |
| auto_evn_news.json | 1 | 1 | 0 |
| evn_national.json | 243 | 243 | 0 |
| evncpc.json | 59 | 59 | 0 |
| evnhanoi.json | 8 | 8 | 0 |
| evnhcmc.json | 76 | 76 | 0 |
| evnnpc.json | 554 | 554 | 0 |
| evnspc.json | 680 | 680 | 0 |
| iip_nso.json | 190 | 190 | 0 |

## 4. Kiểm tra theo loại

### alias — info (11)

- quy đổi nhãn nguồn ngoài về nhãn chuẩn: loại COUNTRY → NATIONAL (138 bản ghi)
- quy đổi nhãn nguồn ngoài về nhãn chuẩn: loại DISTRIBUTION_UTILITY → UTILITY (275 bản ghi)
- quy đổi nhãn nguồn ngoài về nhãn chuẩn: loại UTILITY_GROUP → UTILITY (14 bản ghi)
- quy đổi nhãn nguồn ngoài về nhãn chuẩn: scope EVNHANOI_CONTINUOUS → BASELINE (1 bản ghi)
- quy đổi nhãn nguồn ngoài về nhãn chuẩn: scope EVN_GROUP → EVN-GROUP-COMMERCIAL (14 bản ghi)
- quy đổi nhãn nguồn ngoài về nhãn chuẩn: scope POST_2025_07 → 2025-07 (78 bản ghi)
- quy đổi nhãn nguồn ngoài về nhãn chuẩn: scope PRE_2025_07 → 2019-01 (120 bản ghi)
- quy đổi nhãn nguồn ngoài về nhãn chuẩn: scope PRE_2025_07 → BASELINE (7 bản ghi)
- quy đổi nhãn nguồn ngoài về nhãn chuẩn: scope TRANSITION_2025_AS_PUBLISHED → 2025-07 (54 bản ghi)
- quy đổi nhãn nguồn ngoài về nhãn chuẩn: scope TRANSITION_2025_UNSPECIFIED → 2025-07 (15 bản ghi)
- quy đổi nhãn nguồn ngoài về nhãn chuẩn: scope VN_NATIONAL → null (138 bản ghi)

### Cảnh báo bản ghi — warning (1)

- evnhcmc.json: 1 bản ghi — kỳ 2025-07-01 nằm ngoài hiệu lực của scope 'BASELINE' cho EVNHCMC (vd EVNHCMC|TOTAL|MONTHLY|2025-07-01|SINGLE_PERIOD|VOLUME|2025-08-14|legacy-HCMC-area)

### Nhóm khách hàng chưa map — info (32)

- EVN:EVN_GROUP:None:ANNUAL:SINGLE_PERIOD:2023-01-01:2023-12-31:VOLUME:điện cấp cho công nghiệp:r1: nhóm gốc 'điện cấp cho công nghiệp' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_CAP_CHO_CONG_NGHIEP|ANNUAL|2023-01-01|SINGLE_PERIOD|SHARE|2024-01-18: nhóm gốc 'Điện cấp cho công nghiệp' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_CAP_CHO_CONG_NGHIEP|ANNUAL|2023-01-01|SINGLE_PERIOD|VOLUME|2024-01-18: nhóm gốc 'Điện cấp cho công nghiệp' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_THANH_PHAN_SINH_HOAT|MONTHLY|2020-01-01|YTD|YOY_GROWTH|2020-08-07: nhóm gốc 'Thành phần sinh hoạt' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_CAP_CHO_CONG_NGHIEP|MONTHLY|2020-01-01|YTD|YOY_GROWTH|2020-09-10: nhóm gốc 'Điện cấp cho công nghiệp' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_THANH_PHAN_SINH_HOAT|MONTHLY|2020-07-01|SINGLE_PERIOD|YOY_GROWTH|2020-08-07: nhóm gốc 'Thành phần sinh hoạt' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_THANH_PHAN_SINH_HOAT_CHIEM_37_SAN_LUONG_DIEN_THUONG_PHAM_THANG_7_2020|MONTHLY|2020-07-01|SINGLE_PERIOD|SHARE|2020-08-07: nhóm gốc 'Thành phần sinh hoạt (chiếm 37% sản lượng điện thương phẩm tháng 7/2020)' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_CAP_CHO_DICH_VU_THUONG_MAI|MONTHLY|2020-09-01|SINGLE_PERIOD|YOY_GROWTH|2020-10-17: nhóm gốc 'Điện cấp cho dịch vụ thương mại' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_CAP_CHO_CONG_NGHIEP|MONTHLY|2020-10-01|SINGLE_PERIOD|YOY_GROWTH|2020-11-19: nhóm gốc 'Điện cấp cho công nghiệp' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_CAP_CHO_KINH_DOANH_DICH_VU_THUONG_MAI|MONTHLY|2020-10-01|SINGLE_PERIOD|YOY_GROWTH|2020-11-19: nhóm gốc 'Điện cấp cho kinh doanh dịch vụ thương mại' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_CAP_CHO_CONG_NGHIEP|MONTHLY|2021-01-01|YTD|YOY_GROWTH|2021-03-16: nhóm gốc 'Điện cấp cho công nghiệp' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_CAP_CHO_KINH_DOANH_DICH_VU|MONTHLY|2021-01-01|YTD|YOY_GROWTH|2021-03-16: nhóm gốc 'Điện cấp cho kinh doanh dịch vụ' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_NANG_CHO_CONG_NGHIEP_SAN_XUAT|MONTHLY|2024-01-01|YTD|YOY_GROWTH|2024-06-09: nhóm gốc 'Điện năng cho công nghiệp - sản xuất' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_NANG_CHO_NONG_NGHIEP|MONTHLY|2024-01-01|YTD|YOY_GROWTH|2024-07-10: nhóm gốc 'Điện năng cho nông nghiệp' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_NANG_CHO_NONG_NGHIEP|MONTHLY|2024-01-01|YTD|YOY_GROWTH|2024-08-06: nhóm gốc 'Điện năng cho nông nghiệp' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_NANG_CHO_NONG_NGHIEP|MONTHLY|2024-01-01|YTD|YOY_GROWTH|2024-10-04: nhóm gốc 'Điện năng cho nông nghiệp' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_NANG_CHO_SINH_HOAT|MONTHLY|2024-01-01|YTD|YOY_GROWTH|2024-06-09: nhóm gốc 'Điện năng cho sinh hoạt' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_NANG_CHO_SINH_HOAT|MONTHLY|2024-01-01|YTD|YOY_GROWTH|2024-07-10: nhóm gốc 'Điện năng cho sinh hoạt' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_NANG_CHO_SINH_HOAT|MONTHLY|2024-01-01|YTD|YOY_GROWTH|2024-08-06: nhóm gốc 'Điện năng cho sinh hoạt' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_NANG_CHO_SINH_HOAT|MONTHLY|2024-01-01|YTD|YOY_GROWTH|2024-10-04: nhóm gốc 'Điện năng cho sinh hoạt' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_NANG_CHO_SINH_HOAT|MONTHLY|2024-01-01|YTD|YOY_GROWTH|2024-11-08: nhóm gốc 'Điện năng cho sinh hoạt' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_NANG_CHO_THUONG_MAI_DICH_VU|MONTHLY|2024-01-01|YTD|YOY_GROWTH|2024-06-09: nhóm gốc 'Điện năng cho thương mại - dịch vụ' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_NANG_CHO_THUONG_MAI_DICH_VU|MONTHLY|2024-01-01|YTD|YOY_GROWTH|2024-11-08: nhóm gốc 'Điện năng cho thương mại - dịch vụ' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_NANG_CHO_THUONG_MAI_DICH_VU|MONTHLY|2024-01-01|YTD|YOY_GROWTH|2024-07-10: nhóm gốc 'Điện năng cho thương mại-dịch vụ' chưa map chuẩn, không đưa vào chuỗi
- EVN|ORIG_DIEN_NANG_CHO_THUONG_MAI_DICH_VU|MONTHLY|2024-01-01|YTD|YOY_GROWTH|2024-08-06: nhóm gốc 'Điện năng cho thương mại-dịch vụ' chưa map chuẩn, không đưa vào chuỗi
- … còn 7 mục (xem qc.json)

### Revision (số mới khác số cũ) — info (73)

- EVNCPC|TOTAL|BASELINE|ANNUAL|2024-01-01|SINGLE_PERIOD|VOLUME: có 2 phiên bản, số mới nhất 25450 so với trước đó 25451.5 (-0.01%)
- EVNHCMC|TOTAL|2025-07|ANNUAL|2025-01-01|SINGLE_PERIOD|VOLUME: có 3 phiên bản, số mới nhất 43600 so với trước đó 43400 (+0.46%)
- EVNHCMC|TOTAL|2025-07|MONTHLY|2026-06-30|YTD|VOLUME: có 3 phiên bản, số mới nhất 29358.4 so với trước đó 29360 (-0.01%)
- EVNHCMC|TOTAL|2025-07|MONTHLY|2026-07-01|SINGLE_PERIOD|VOLUME: có 2 phiên bản, số mới nhất 5352 so với trước đó 5357.2 (-0.10%)
- EVNHCMC|TOTAL|2025-07|MONTHLY|2026-09-30|YTD|VOLUME: có 2 phiên bản, số mới nhất 45068 so với trước đó 45060 (+0.02%)
- EVNHCMC|TOTAL|BASELINE|ANNUAL|2023-01-01|SINGLE_PERIOD|VOLUME: có 2 phiên bản, số mới nhất 28560 so với trước đó 28530 (+0.11%)
- EVNHCMC|TOTAL|BASELINE|ANNUAL|2023-01-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 5.15 so với trước đó 5.05 (+1.98%)
- EVNHCMC|TOTAL|BASELINE|MONTHLY|2025-03-01|SINGLE_PERIOD|VOLUME: có 2 phiên bản, số mới nhất 2665.67 so với trước đó 2696 (-1.12%)
- EVNNPC|TOTAL|2019-01|ANNUAL|2024-01-01|SINGLE_PERIOD|VOLUME: có 2 phiên bản, số mới nhất 99146.5 so với trước đó 99140 (+0.01%)
- EVNNPC|TOTAL|2025-07|MONTHLY|2026-08-31|YTD|YOY_GROWTH: có 2 phiên bản, số mới nhất 12.04 so với trước đó 12.05 (-0.08%)
- EVNNPC|TOTAL|2025-07|MONTHLY|2026-09-30|YTD|VOLUME: có 2 phiên bản, số mới nhất 89390 so với trước đó 89310 (+0.09%)
- EVNSPC|AGRICULTURE|2025-07|MONTHLY|2026-06-30|YTD|SHARE: có 3 phiên bản, số mới nhất 8.57 so với trước đó 8.57 (+0.00%)
- EVNSPC|COMMERCIAL_SERVICES|2025-07|MONTHLY|2026-06-30|YTD|SHARE: có 3 phiên bản, số mới nhất 4.14 so với trước đó 4.14 (+0.00%)
- EVNSPC|INDUSTRY_CONSTRUCTION|2025-07|MONTHLY|2025-09-30|YTD|SHARE: có 3 phiên bản, số mới nhất 57.05 so với trước đó 57.06 (-0.02%)
- EVNSPC|INDUSTRY_CONSTRUCTION|2025-07|MONTHLY|2026-06-30|YTD|SHARE: có 2 phiên bản, số mới nhất 51.72 so với trước đó 51.75 (-0.06%)
- EVNSPC|OTHER|2025-07|MONTHLY|2026-06-30|YTD|SHARE: có 3 phiên bản, số mới nhất 3.6 so với trước đó 3.6 (+0.00%)
- EVNSPC|RESIDENTIAL_ADMIN|2025-07|MONTHLY|2026-06-30|YTD|SHARE: có 3 phiên bản, số mới nhất 31.97 so với trước đó 31.97 (+0.00%)
- EVNSPC|TOTAL|2019-01|MONTHLY|2019-03-31|YTD|VOLUME: có 2 phiên bản, số mới nhất 16593 so với trước đó 16670 (-0.46%)
- EVNSPC|TOTAL|2019-01|MONTHLY|2019-06-30|YTD|VOLUME: có 2 phiên bản, số mới nhất 35544 so với trước đó 35540 (+0.01%)
- EVNSPC|TOTAL|2019-01|MONTHLY|2019-09-30|YTD|VOLUME: có 2 phiên bản, số mới nhất 54062 so với trước đó 54060 (+0.00%)
- EVNSPC|TOTAL|2019-01|MONTHLY|2020-06-30|YTD|VOLUME: có 2 phiên bản, số mới nhất 36398 so với trước đó 36400 (-0.01%)
- EVNSPC|TOTAL|2019-01|MONTHLY|2020-09-30|YTD|VOLUME: có 2 phiên bản, số mới nhất 55582 so với trước đó 55580 (+0.00%)
- EVNSPC|TOTAL|2019-01|MONTHLY|2021-03-31|YTD|VOLUME: có 2 phiên bản, số mới nhất 18185.4 so với trước đó 18190 (-0.03%)
- EVNSPC|TOTAL|2019-01|MONTHLY|2021-06-30|YTD|VOLUME: có 2 phiên bản, số mới nhất 39666 so với trước đó 39670 (-0.01%)
- EVNSPC|TOTAL|2019-01|MONTHLY|2021-09-30|YTD|VOLUME: có 2 phiên bản, số mới nhất 56898.2 so với trước đó 56900 (-0.00%)
- … còn 48 mục (xem qc.json)

### Revision (số mới khác số cũ) — warning (111)

- EVNHCMC|TOTAL|2025-07|ANNUAL|2025-01-01|SINGLE_PERIOD|YOY_GROWTH: có 3 phiên bản, số mới nhất 1.23 so với trước đó 0.77 (+59.74%)
- EVNHCMC|TOTAL|2025-07|MONTHLY|2026-06-30|YTD|YOY_GROWTH: có 3 phiên bản, số mới nhất 7.4 so với trước đó 7.68 (-3.65%)
- EVNHCMC|TOTAL|BASELINE|MONTHLY|2025-03-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 1.6 so với trước đó 2.77 (-42.24%)
- EVN|TOTAL|EVN-GROUP-COMMERCIAL|ANNUAL|2024-01-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 9.05 so với trước đó 9.24 (-2.06%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2019-02-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 12.8 so với trước đó 12.26 (+4.40%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2019-04-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 10.5 so với trước đó 10.02 (+4.79%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2020-01-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất -4.8 so với trước đó -7.82 (-38.62%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2020-02-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 26.4 so với trước đó 24.6 (+7.32%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2020-04-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất -11.3 so với trước đó -9.61 (+17.59%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2020-05-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất -2.4 so với trước đó 1.4 (-271.43%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2020-07-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 2.1 so với trước đó 2.05 (+2.44%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2020-08-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất -0.1 so với trước đó 0.24 (-141.67%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2020-10-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 8.3 so với trước đó 5.91 (+40.44%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2020-11-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 11.9 so với trước đó 8.37 (+42.17%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2021-02-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất -5.8 so với trước đó -7.77 (-25.35%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2021-04-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 29.1 so với trước đó 26.36 (+10.39%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2021-07-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 2.9 so với trước đó 0.7 (+314.29%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2021-10-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất -1.6 so với trước đó -0.78 (+105.13%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2021-11-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 6.4 so với trước đó 8.55 (-25.15%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2022-01-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 2.8 so với trước đó 2.89 (-3.11%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2022-02-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 10 so với trước đó 9.68 (+3.31%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2022-04-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 11.3 so với trước đó 11.75 (-3.83%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2022-05-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 12.1 so với trước đó 11 (+10.00%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2022-07-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 12.8 so với trước đó 11.05 (+15.84%)
- VN|IIP_MANUFACTURING|NA|MONTHLY|2022-08-01|SINGLE_PERIOD|YOY_GROWTH: có 2 phiên bản, số mới nhất 16.2 so với trước đó 14.1 (+14.89%)
- … còn 86 mục (xem qc.json)

### Lũy kế (YTD) — info (62)

- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2017-05: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2018-04: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2019-02: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2019-04: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2019-08: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2020-04: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2021-02: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2021-06: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2023-08: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2024-06: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2026-03: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2026-06: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2026-09: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVNCPC/TOTAL/2025-07/2026-06: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVNCPC/TOTAL/BASELINE/2019-04: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVNCPC/TOTAL/BASELINE/2019-09: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVNCPC/TOTAL/BASELINE/2020-02: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVNCPC/TOTAL/BASELINE/2020-05: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVNCPC/TOTAL/BASELINE/2025-05: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVNHANOI/TOTAL/BASELINE/2022-06: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVNHCMC/TOTAL/2025-07/2026-03: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVNHCMC/TOTAL/2025-07/2026-06: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVNHCMC/TOTAL/2025-07/2026-09: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVNHCMC/TOTAL/BASELINE/2023-08: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- EVNHCMC/TOTAL/BASELINE/2024-03: có lũy kế nhưng thiếu lũy kế kỳ liền trước, để trống (không chia cho kỳ thiếu)
- … còn 37 mục (xem qc.json)

### Số trực tiếp so với số tự suy (lũy kế/quý) — warning (38)

- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2017-07: số công bố 15100 khác số suy từ lũy kế 15200 GWh; giữ số công bố
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2017-10: số công bố 15100 khác số suy từ lũy kế 15300 GWh; giữ số công bố
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2017-11: số công bố 14790 khác số suy từ lũy kế 15000 GWh; giữ số công bố
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2018-05: số công bố 16020 khác số suy từ lũy kế 16080 GWh; giữ số công bố
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2018-07: số công bố 17150 khác số suy từ lũy kế 17140 GWh; giữ số công bố
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2018-08: số công bố 17050 khác số suy từ lũy kế 17130 GWh; giữ số công bố
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2018-10: số công bố 16270 khác số suy từ lũy kế 16300 GWh; giữ số công bố
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2018-11: số công bố 16680 khác số suy từ lũy kế 16900 GWh; giữ số công bố
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2019-05: số công bố 17520 khác số suy từ lũy kế 17500 GWh; giữ số công bố
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2020-07: số công bố 19530 khác số suy từ lũy kế 19520 GWh; giữ số công bố
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2020-08: số công bố 19730 khác số suy từ lũy kế 19690 GWh; giữ số công bố
- EVNHCMC/TOTAL/2025-07/2026-10: số công bố 5314.7 khác số suy từ lũy kế 5292 GWh; giữ số công bố
- EVNNPC/TOTAL/2019-01/2019-11: số công bố 5840 khác số suy từ lũy kế 5851 GWh; giữ số công bố
- EVNNPC/TOTAL/2019-01/2020-07: số công bố 7276 khác số suy từ lũy kế 7271.74 GWh; giữ số công bố
- EVNNPC/TOTAL/2019-01/2021-08: số công bố 7950 khác số suy từ lũy kế 7954.04 GWh; giữ số công bố
- EVNNPC/TOTAL/2019-01/2022-08: số công bố 8120 khác số suy từ lũy kế 8150 GWh; giữ số công bố
- EVNNPC/TOTAL/2019-01/2022-09: số công bố 8030 khác số suy từ lũy kế 8005 GWh; giữ số công bố
- EVNNPC/TOTAL/2019-01/2023-09: số công bố 8083 khác số suy từ lũy kế 8090 GWh; giữ số công bố
- EVNNPC/TOTAL/2019-01/2024-08: số công bố 9480 khác số suy từ lũy kế 9485 GWh; giữ số công bố
- EVNNPC/TOTAL/2019-01/2024-11: số công bố 8120 khác số suy từ lũy kế 8125 GWh; giữ số công bố
- EVNNPC/TOTAL/2025-07/2025-10: số công bố 9190 khác số suy từ lũy kế 9247 GWh; giữ số công bố
- EVNNPC/TOTAL/2025-07/2025-11: số công bố 8500 khác số suy từ lũy kế 8493 GWh; giữ số công bố
- EVNNPC/TOTAL/2025-07/2026-07: số công bố 11116 khác số suy từ lũy kế 11700 GWh; giữ số công bố
- EVNSPC/TOTAL/2019-01/2019-05: số công bố 6133 khác số suy từ lũy kế 6129 GWh; giữ số công bố
- EVNSPC/TOTAL/2019-01/2019-06: số công bố 6265 khác số suy từ lũy kế 6362 GWh; giữ số công bố
- … còn 13 mục (xem qc.json)

### Lũy kế (YTD) — warning (13)

- EVNHCMC/TOTAL/2025-07/2026-07: lũy kế có điều chỉnh 90 GWh (nhiều phiên bản khác số) chưa đối chiếu; không trừ
- EVNNPC/TOTAL/2025-07/2026-09: lũy kế có điều chỉnh 80 GWh (nhiều phiên bản khác số) chưa đối chiếu; không trừ
- EVNNPC/TOTAL/2025-07/2026-10: lũy kế có điều chỉnh 80 GWh (nhiều phiên bản khác số) chưa đối chiếu; không trừ
- EVNSPC/TOTAL/2019-01/2019-03: lũy kế có điều chỉnh 77 GWh (nhiều phiên bản khác số) chưa đối chiếu; không trừ
- EVNSPC/TOTAL/2019-01/2019-04: lũy kế có điều chỉnh 77 GWh (nhiều phiên bản khác số) chưa đối chiếu; không trừ
- EVNSPC/TOTAL/2019-01/2022-06: lũy kế có điều chỉnh 48.7 GWh (nhiều phiên bản khác số) chưa đối chiếu; không trừ
- EVNSPC/TOTAL/2019-01/2022-07: lũy kế có điều chỉnh 48.7 GWh (nhiều phiên bản khác số) chưa đối chiếu; không trừ
- EVNSPC/TOTAL/2019-01/2023-09: lũy kế có điều chỉnh 60.4 GWh (nhiều phiên bản khác số) chưa đối chiếu; không trừ
- EVNSPC/TOTAL/2019-01/2024-06: lũy kế có điều chỉnh 40 GWh (nhiều phiên bản khác số) chưa đối chiếu; không trừ
- EVNSPC/TOTAL/2019-01/2024-07: lũy kế có điều chỉnh 40 GWh (nhiều phiên bản khác số) chưa đối chiếu; không trừ
- EVNSPC/TOTAL/2019-01/2025-03: lũy kế có điều chỉnh 88 GWh (nhiều phiên bản khác số) chưa đối chiếu; không trừ
- EVNSPC/TOTAL/2019-01/2025-04: lũy kế có điều chỉnh 88 GWh (nhiều phiên bản khác số) chưa đối chiếu; không trừ
- EVNSPC/TOTAL/2025-07/2026-03: lũy kế có điều chỉnh 10 GWh (nhiều phiên bản khác số) chưa đối chiếu; không trừ

### Tổng các đơn vị theo dõi (TRACKED_SUM) — info (28)

- TRACKED_SUM chưa tổng hợp được kỳ nào: thiếu đủ 5 tổng công ty cùng kỳ/nhóm
- INDUSTRY_CONSTRUCTION/MONTHLY: 2 kỳ không tổng hợp được vì thiếu EVNSPC, EVNCPC, EVNHCMC, EVNHANOI
- RESIDENTIAL_ADMIN/MONTHLY: 2 kỳ không tổng hợp được vì thiếu EVNSPC, EVNCPC, EVNHCMC, EVNHANOI
- TOTAL/MONTHLY: 32 kỳ không tổng hợp được vì thiếu EVNCPC, EVNHCMC, EVNHANOI
- TOTAL/MONTHLY: 13 kỳ không tổng hợp được vì thiếu EVNHCMC, EVNHANOI
- TOTAL/MONTHLY: 14 kỳ không tổng hợp được vì thiếu EVNNPC, EVNCPC, EVNHCMC, EVNHANOI
- TOTAL/MONTHLY: 1 kỳ không tổng hợp được vì thiếu EVNNPC, EVNHCMC, EVNHANOI
- TOTAL/MONTHLY: 4 kỳ không tổng hợp được vì thiếu EVNSPC, EVNCPC, EVNHCMC, EVNHANOI
- TOTAL/MONTHLY: 15 kỳ không tổng hợp được vì thiếu EVNCPC, EVNHANOI
- TOTAL/MONTHLY: 3 kỳ không tổng hợp được vì thiếu EVNNPC, EVNCPC, EVNHANOI
- TOTAL/MONTHLY: 2 kỳ không tổng hợp được vì thiếu EVNSPC, EVNCPC, EVNHANOI
- TOTAL/MONTHLY: 1 kỳ không tổng hợp được vì thiếu EVNNPC, EVNSPC, EVNCPC, EVNHANOI
- TOTAL/MONTHLY: 2 kỳ không tổng hợp được vì thiếu EVNHANOI
- TOTAL/MONTHLY: 1 kỳ không tổng hợp được vì thiếu EVNNPC, EVNHANOI
- TOTAL/QUARTERLY: 4 kỳ không tổng hợp được vì thiếu EVNHCMC, EVNHANOI
- TOTAL/QUARTERLY: 7 kỳ không tổng hợp được vì thiếu EVNNPC, EVNCPC, EVNHCMC, EVNHANOI
- TOTAL/QUARTERLY: 1 kỳ không tổng hợp được vì thiếu EVNSPC, EVNHCMC, EVNHANOI
- TOTAL/QUARTERLY: 8 kỳ không tổng hợp được vì thiếu EVNCPC, EVNHCMC, EVNHANOI
- TOTAL/QUARTERLY: 5 kỳ không tổng hợp được vì thiếu EVNSPC, EVNCPC, EVNHCMC, EVNHANOI
- TOTAL/QUARTERLY: 1 kỳ không tổng hợp được vì thiếu EVNSPC, EVNCPC, EVNHANOI
- TOTAL/QUARTERLY: 1 kỳ không tổng hợp được vì thiếu EVNCPC, EVNHANOI
- TOTAL/QUARTERLY: 1 kỳ không tổng hợp được vì thiếu EVNNPC, EVNHANOI
- TOTAL/ANNUAL: 1 kỳ không tổng hợp được vì thiếu EVNNPC, EVNHCMC, EVNHANOI
- TOTAL/ANNUAL: 2 kỳ không tổng hợp được vì thiếu EVNCPC, EVNHCMC
- TOTAL/ANNUAL: 1 kỳ không tổng hợp được vì thiếu EVNNPC, EVNSPC, EVNCPC, EVNHANOI
- … còn 3 mục (xem qc.json)

### YoY công bố so với tự tính — warning (17)

- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2018-05: YoY công bố 10.06% khác tự tính 10.48% (lệch 0.42pp)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2019-04: YoY công bố 10.50% khác tự tính 11.02% (lệch 0.52pp)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2019-05: YoY công bố 11.30% khác tự tính 9.36% (lệch 1.94pp)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2019-06: YoY công bố 9.00% khác tự tính 11.12% (lệch 2.12pp)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2020-05: YoY công bố -4.19% khác tự tính -2.71% (lệch 1.48pp)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2021-04: YoY công bố 16.51% khác tự tính 16.84% (lệch 0.33pp)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2021: YoY công bố 3.85% khác tự tính 4.69% (lệch 0.84pp)
- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2025: YoY công bố 4.90% khác tự tính 4.16% (lệch 0.74pp)
- EVNHCMC/TOTAL/BASELINE/2023: YoY công bố 5.15% khác tự tính 5.78% (lệch 0.63pp)
- EVNHCMC/TOTAL/BASELINE/2024: YoY công bố 7.59% khác tự tính 5.32% (lệch 2.27pp)
- EVNSPC/TOTAL/2019-01/2020-05: YoY công bố -5.04% khác tự tính -3.55% (lệch 1.49pp)
- EVNSPC/TOTAL/2019-01/2020-08: YoY công bố 3.22% khác tự tính 2.48% (lệch 0.74pp)
- EVNSPC/TOTAL/2019-01/2021-04: YoY công bố 16.50% khác tự tính 15.70% (lệch 0.80pp)
- EVNSPC/TOTAL/2019-01/2024-06: YoY công bố 10.87% khác tự tính 10.17% (lệch 0.70pp)
- EVNSPC/TOTAL/2019-01/2025-02: YoY công bố 9.97% khác tự tính 12.75% (lệch 2.78pp)
- EVNSPC/TOTAL/2025-07/2026-07: YoY công bố 9.30% khác tự tính 7.76% (lệch 1.54pp)
- VN/RESIDENTIAL_ADMIN/NSO-2026-01-EVN-DATA-LABELLED-NATIONAL/2025: YoY công bố 1.10% khác tự tính -0.07% (lệch 1.17pp)

### yoy_ytd_published_vs_computed — warning (7)

- EVN/TOTAL/EVN-GROUP-COMMERCIAL/2020-05: YoY lũy kế công bố 1.80% khác tự tính từ lũy kế 2.14% (nền năm trước có thể đã điều chỉnh); giữ số công bố
- EVNSPC/TOTAL/2019-01/2020-05: YoY lũy kế công bố 2.58% khác tự tính từ lũy kế 2.92% (nền năm trước có thể đã điều chỉnh); giữ số công bố
- EVNSPC/TOTAL/2019-01/2025-02: YoY lũy kế công bố 0.04% khác tự tính từ lũy kế 1.18% (nền năm trước có thể đã điều chỉnh); giữ số công bố
- EVNSPC/TOTAL/2025-07/2026-07: YoY lũy kế công bố 7.23% khác tự tính từ lũy kế -18.13% (nền năm trước có thể đã điều chỉnh); giữ số công bố
- EVNSPC/TOTAL/2025-07/2026-08: YoY lũy kế công bố 7.03% khác tự tính từ lũy kế -15.71% (nền năm trước có thể đã điều chỉnh); giữ số công bố
- EVNSPC/TOTAL/2025-07/2026-09: YoY lũy kế công bố 7.10% khác tự tính từ lũy kế -13.66% (nền năm trước có thể đã điều chỉnh); giữ số công bố
- EVNSPC/TOTAL/2025-07/2026-10: YoY lũy kế công bố 7.16% khác tự tính từ lũy kế -11.83% (nền năm trước có thể đã điều chỉnh); giữ số công bố

### Đổi phạm vi / scope_version — warning (5)

- EVNCPC: dữ liệu có 2 scope_version (2025-07, BASELINE); mỗi scope là một chuỗi riêng, không nối/tính tăng trưởng xuyên mốc
- EVNHCMC: dữ liệu có 2 scope_version (2025-07, BASELINE); mỗi scope là một chuỗi riêng, không nối/tính tăng trưởng xuyên mốc
- EVNNPC: dữ liệu có 2 scope_version (2019-01, 2025-07); mỗi scope là một chuỗi riêng, không nối/tính tăng trưởng xuyên mốc
- EVNSPC: dữ liệu có 2 scope_version (2019-01, 2025-07); mỗi scope là một chuỗi riêng, không nối/tính tăng trưởng xuyên mốc
- VN: dữ liệu có 3 scope_version (EVN-RELEASE-LABELLED-NATIONAL, MOIT-PDP8-REVIEW-LABELLED-NATIONAL, NSO-2026-01-EVN-DATA-LABELLED-NATIONAL); mỗi scope là một chuỗi riêng, không nối/tính tăng trưởng xuyên mốc

### Hàng chờ review (adapter) — info (1)

- 2 mục chờ review trong pending_review.json (adapter không chắc kỳ/phạm vi; không nạp)

## Bảng: Số tháng có sản lượng theo đơn vị × năm (TOTAL; đủ 5 nhóm)

| geography | year | TOTAL | groups_all5 |
|---|---|---|---|
| EVN | 2017 | 7 | 0 |
| EVN | 2018 | 9 | 0 |
| EVN | 2019 | 5 | 0 |
| EVN | 2020 | 8 | 0 |
| EVN | 2021 | 7 | 0 |
| EVN | 2022 | 4 | 0 |
| EVN | 2024 | 1 | 0 |
| EVNCPC | 2019 | 7 | 0 |
| EVNCPC | 2020 | 6 | 0 |
| EVNCPC | 2025 | 1 | 0 |
| EVNCPC | 2026 | 3 | 0 |
| EVNHCMC | 2024 | 8 | 0 |
| EVNHCMC | 2025 | 9 | 0 |
| EVNHCMC | 2026 | 8 | 0 |
| EVNNPC | 2019 | 9 | 0 |
| EVNNPC | 2020 | 8 | 0 |
| EVNNPC | 2021 | 9 | 0 |
| EVNNPC | 2022 | 6 | 0 |
| EVNNPC | 2023 | 10 | 0 |
| EVNNPC | 2024 | 9 | 0 |
| EVNNPC | 2025 | 10 | 0 |
| EVNNPC | 2026 | 7 | 0 |
| EVNSPC | 2019 | 12 | 0 |
| EVNSPC | 2020 | 12 | 0 |
| EVNSPC | 2021 | 9 | 0 |
| EVNSPC | 2022 | 7 | 0 |
| EVNSPC | 2023 | 11 | 0 |
| EVNSPC | 2024 | 9 | 0 |
| EVNSPC | 2025 | 12 | 0 |
| EVNSPC | 2026 | 9 | 0 |

