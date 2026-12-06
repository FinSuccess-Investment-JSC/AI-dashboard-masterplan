# DATA-2 – PGV / Petrovietnam / PV GAS (báo cáo kỹ thuật, không hiển thị trên dashboard)

## Dataset đã ghi
| dataset | source_id | observations | kỳ đầu → kỳ cuối |
|---|---|---|---|
| regional_gas_availability | pgv_investor_bulletin | 101 (53 tháng gốc + 11 perday-derived + 36 perday gốc/annual…) | 2021-01 → 2026-10 (+ năm 2025) |
| regional_gas_deliveries | pgv_investor_bulletin | 179 | 2020-07 → 2026-10 |
| domestic_gas_landed | petrovietnam_via_moit | 2 (lũy kế) | 2021-2025; 9T2026 |
| domestic_gas_landed / regional_gas_deliveries | pvgas_ktn_via_press | 1 + 1 (bán niên) | H1/2026 |
| gas_field_production, gas_basin_production | – | 0 (file rỗng) | chưa có số thực hiện cấp mỏ/bể đã kiểm chứng |

## PGV (nguồn chính, bán tự động)
- 109 PDF bản tin trên genco3.com đã tải (data/raw/gas-supply/pgv/pdf, ~279 MB – cân nhắc gitignore). 69 bản tin có số khí.
- Chỉ tiêu: khả năng cấp khí nội địa ĐNB **cho sản xuất điện** (không phải tổng khí ĐNB); tiêu thụ khí nội địa & LNG tái hóa NMĐ Phú Mỹ; tiêu thụ khí NMĐ ĐNB (2020-21).
- Đơn vị gốc đổi theo thời kỳ: triệu m3/ngày (≤2024-09, 2024-11, 2026) và triệu m3/tháng (2024-10, 2025-02→2025-11). Series `*_perday` là chuỗi thống nhất (số gốc hoặc tổng tháng / số ngày thực tế, nhãn Derived).
- Khoảng công bố (vd 16,8 ÷ 18,5) lưu value=null + value_low/high. Số "dự kiến" không nhập.
- Coverage availability (tháng): 2021-01..03; 2022-02..2023-12; 2024-04,06..11; 2025-02..11; 2026-01..10. Thiếu: 2021-04..12, 2022-01, 2024-01..03, 2024-05, 2024-12, 2025-01, 2025-12 (chỉ số năm). 2025 năm: ~2,6 tỷ m3 (BCTN 2025 tr.63).
- Lag (ngày đăng file – cuối kỳ): trung vị 22, min 14, max 144.
- Bản tin 2020-2021 chỉ có tiêu thụ, không có availability ngoài 2021-01..03.

## Petrovietnam / MOIT
- Chỉ có 2 số lũy kế kiểm chứng trên moit.gov.vn: khí về bờ 9T2026 = 4,82 tỷ m3 (80% KH); 2021-25 = 35,21 tỷ m3. Không có chuỗi tháng/quý công khai → không dùng làm so sánh với NSO.
- Lead chưa kiểm chứng: 6T2025 khai thác khí 2,99 tỷ m3.
- Mục tiêu 2026-2030 khí trong nước 7–11 tỷ m3/năm (planned) → giao DATA project/capacity.

## PV GAS
- pvgas.com.vn: HTTP 403 (Cloudflare) → không vượt chặn. KTN H1/2026: khí vào bờ ~883 triệu Sm3 (ước), cấp hộ tiêu thụ ~841 triệu Sm3 (báo Người Quan Sát 10/06/2026). Nguồn thứ cấp.

## Không có / lý do
- Khí cấp Đông Nam Bộ "kế hoạch" vs "thực tế": bản tin PGV chỉ công bố một số; không có tách kế hoạch/thực tế.
- Khí vào bờ theo tháng, sản lượng theo mỏ/bể, Nam Côn Sơn/ĐNB system throughput: không tìm được nguồn công khai truy cập được.
- WiData: chỉ có SLSX khí đốt thiên nhiên dạng khí (NSO, table 41, id 82080) và EIA hằng năm – thuộc agent NSO, không dùng ở đây.

## Cập nhật
- Tự động: `python scripts/gas_supply/pgv_gas.py` (tải PDF mới + parse, hằng tháng ~22 ngày sau kỳ).
- Bán tự động: Petrovietnam, PV GAS KTN (nhập RECORDS khi có thông cáo).

## File
scripts/gas_supply/{pgv_gas,petrovietnam_gas,pvgas_gas,_gas_common}.py; data/gas-supply/{regional_gas_availability,regional_gas_deliveries,domestic_gas_landed,gas_field_production,gas_basin_production}.json; data/gas-supply/registry/{pgv,petrovietnam,pvgas}.json; data/raw/gas-supply/{pgv,petrovietnam,pvgas}/.
