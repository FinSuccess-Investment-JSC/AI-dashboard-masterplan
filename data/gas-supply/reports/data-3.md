# DATA-3 — Hibiscus PM3–CAA và Vietsovpetro (báo cáo kỹ thuật, không hiển thị trên dashboard)

Cập nhật 06/12/2026. Scripts: `scripts/gas_supply/hibiscus_pm3.py`, `scripts/gas_supply/vietsovpetro_gas.py`.

## Hibiscus PM3–CAA (tự động, hằng quý)
- Nguồn: danh sách CBU trong iframe của trang IR (`ir2.chartnexus.com/hibiscuspetroleum/corporate-business-updates.php`); 34 PDF gốc lưu tại `data/raw/gas-supply/hibiscus/` (18 PDF có bảng PM3 CAA, từ Q3 FY2022 đến Q1 FY2027).
- Datasets: `pm3_caa_quarterly` (gross/net gas export rate boe/day, total gas sold MMscf, realised gas price USD/Mscf) = 264 obs; `gas_field_operational_uptime` (average uptime %) = 66 obs. Tổng 330 obs gồm mọi phiên bản (revision); 95 obs `is_current=true` (19 kỳ × 5 chỉ tiêu).
- Kỳ: 02–03/2022 (partial, 2 tháng, không phải quý) rồi 18 quý liên tục 2022-Q2 → 2026-Q3 (Q4 FY2022 → Q1 FY2027). Không có khoảng trống.
- Lag công bố lần đầu: 47–60 ngày sau cuối quý (TB 54,7; n=17). Quý Jul–Sep 2023 không có CBU riêng trên trang IR, chỉ lấy được từ cột so sánh của CBU Q2 FY2024 (20/02/2024).
- Fiscal→calendar: Q1 FY = Jul–Sep; giữ `original_fiscal_period` và thêm tách `period_start/end`.
- Revision: số quý bị chỉnh nhẹ ở CBU sau (vd Q4 FY2022 gross gas 33,447 → 33,491). Chart dùng `is_current=true`.
- Định nghĩa: gross gas export rate = cấp tài sản (100%); net gas export rate và total gas sold = phần lợi ích kinh tế 35% PI của Hibiscus (sau PSC). Không so/cộng với nhau, không dùng đại diện tổng sản lượng mỏ.
- Không có: gross gas sales, phân bổ khí Việt Nam/Malaysia (chart E6 không triển khai). Lịch sử trước 02/2022 không có (Hibiscus mua tài sản Repsol hoàn tất 24/01/2022; CBU trước đó không có PM3 CAA).

## Vietsovpetro (bán tự động, rất thưa)
- Kiểm tra truy cập: `gas.vietsov.com.vn` công khai chỉ có giới thiệu/tin. Các mục "Báo cáo sản lượng khí / tổng hợp sản xuất / khí hàng ngày" trỏ tới `svodka.vsp` (mạng nội bộ) và Google Sheets nội bộ. Không truy cập các hệ thống này → KHÔNG có daily pipeline. `www.vietsov.com.vn` không đăng số liệu khí định kỳ.
- Dataset `vsp_gas`: 6 obs, trích nguyên văn từ báo chí dẫn số liệu Vietsovpetro (bài lưu ở `data/raw/gas-supply/vietsovpetro/`; script chỉ phát hành khi chuỗi kiểm chứng còn trong bản lưu):
  - Khí cung cấp về bờ: 2024 = 701,4; 2025 = 696 (ước, hội nghị tổng kết 14/12/2025); Q1/2026 = "hơn 210" triệu m³ (sơ bộ, `value_qualifier=more_than`).
  - Khí thiên nhiên khai thác: 2025 = 49,7 (ước); Q1/2026 = "hơn 10" triệu m³.
  - Khí đồng hành Lô 09-1 về bờ: 2024 = 149,5 (tập con của 701,4, không cộng).
- Không có: khí thu gom, khí nén/gaslift, khí đồng hành các năm khác → F1 không triển khai; F2/F3/F5 quá thưa (2–3 điểm, khác tần suất năm/quý): chỉ phù hợp KPI/điểm số liệu có ghi nguồn hoặc ẩn.
- Tự động hóa: không. Cập nhật thủ công mỗi cuối năm / khi có báo cáo quý (thêm dòng vào `RECORDS`).

## Chart khả thi
E1, E2, E3, E4, E5 triển khai được (quarterly, 18 quý). E6 không (không có dữ liệu phân bổ). F: chỉ KPI/điểm; F1, F4 (chuỗi), F5 (YoY chỉ 2025 vs 2024 cho khí về bờ: −0,8%) không đủ chuỗi.

## File tạo/sửa
scripts/gas_supply/{hibiscus_pm3,vietsovpetro_gas}.py; data/gas-supply/{pm3_caa_quarterly,gas_field_operational_uptime,vsp_gas}.json; data/gas-supply/registry/{hibiscus,vietsovpetro}.json; data/gas-supply/reports/data-3.md; data/raw/gas-supply/{hibiscus,vietsovpetro}/.
