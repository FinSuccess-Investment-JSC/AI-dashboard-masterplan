# Sua: thay đổi đợt 2 (11/12/2026)

Phạm vi: Sua/index.html, Sua/app/dairy-config.js, dairy-market.js, outlook-config.js, scripts/cycle_configs/dairy.py, data/cycle/dairy.* (build lại), data/raw/cycle/dairy/series/cpi_food_yoy.json, research-audit/mapping/dairy.json, content/Sua.md. Không dữ liệu mới, không xóa chart/series.

## Finding -> trạng thái
| ID | Trạng thái | Ghi chú |
|---|---|---|
| SUA-01 | partial | `data/company-quarterly.js` dùng chung 20 trang: KHÔNG sửa; CONFLICT Stock Analysis vs VNDirect giữ nguyên. Thêm cảnh báo hiển thị ở method chDairyGM (VNM Q1/2026 1.891 vs 2.429). Handoff |
| SUA-02 | fixed | Thẻ chDairyPlan và sua-t1: 6T -> 9T (LNST 8.605 tỷ +30,6%, 87,6% KH; nước ngoài 12.148 +27,9%; nội địa 41.313 +11,1%; nguồn news.json d2). Số 55% bỏ |
| SUA-03 | partial | Thêm phase_note/ghi chú: động lượng cầu danh nghĩa chưa kiểm định riêng. Không đổi trọng số; nhãn thứ hai cho chu kỳ chi phí cần sửa sector-cycle.js (dùng chung) -> handoff |
| SUA-04 | partial | Phân tích: 2023 = 1.999,7 là điểm bất thường (2019-2022 và 2025 quanh 1.680-1.750), không phải 2024 giảm; ghi vào data_quality.notes. Không đổi số. Cần bản NSO gốc |
| SUA-05 | partial | Mô tả sub-tab nêu QNS và rổ chu kỳ không gồm QNS/MCM. Không đổi default nhóm plant (builder + hiển thị số) |
| SUA-06 | not-fixed | Cần sửa sector-cycle.js, dairy-finance.js (hiển thị VNM thuần/ngoại trừ nền âm); dairy-finance.js thuộc ngành nhưng thêm chỉ số mới là đổi chart: để đợt sau |
| SUA-07 | partial | source_chart + transform_note cho 6/7 chỉ báo trong config và data/cycle/dairy.json (builder đã chép); retail_goods và dairy_demand không có chart gốc (lý do trong mapping). Nút liên kết UI thuộc sector-cycle.js/cycle-link.js (dùng chung) |
| SUA-08 | fixed | Nhãn cycle thống nhất "CPI hàng ăn và dịch vụ ăn uống" theo nhãn nguồn dựng series (build_sector_public.py:52). Mức tin cậy: trung bình (chưa mở bảng NSO gốc) |
| SUA-09 | fixed | Đổi nhãn KPI/chart/method thành P/E VNM, nêu lý do nhiều mức P/E. Số không đổi |
| SUA-10 | fixed | Bỏ luận điểm "sữa bột biên cao" ở Triển vọng và insight chMilkPowder |
| SUA-11 | fixed (nhãn) | Nhãn nguồn Triển vọng -> FAO FPMA; chú thích FAO trễ ~45 ngày ở chDairyInput. Dữ liệu cập nhật để đợt sau |
| SUA-12 | fixed | Method sua-22 dẫn kiểm định chu kỳ kèm hạn chế (số lấy từ validation: lag 5T, r SMP/biên -0,84, p_adj 0) |
| SUA-13 | partial | Giữ số; ghi chú không ghi năm / khác chart 2025. CONFLICT: 28% vs 30,5% NZ, 18% vs 8,8% Mỹ, 40-50% vs 40%, 350.000 vs FAO 330.000 con: không có căn cứ chọn |
| SUA-14 | not-fixed | data/sector-assessment/dairy.json cần analyst (quy trình §52); không bịa luận điểm/catalyst. Handoff |
| SUA-15 | not-fixed | Cần dữ liệu xuất khẩu mới |
| SUA-16 | not-fixed | scripts/run_valuation_backtest.py dùng chung (valuation_*): handoff note 74 vs 49 tháng |
| SUA-17 | fixed (chữ) | Ghi chú trong data_quality.notes cycle |
| SUA-18 | not-fixed | Cần sector-cycle.js (dùng chung) |
| SUA-19 | not-fixed | Mở rộng lịch sử chart 2015+ là đổi chart; chú thích ngày cuối đã thêm ở chữ chung |
| SUA-20 | not-fixed | Cần xem render trình duyệt; không xóa |
| SUA-21 | fixed | Câu kết luận chDMMkt điều kiện hóa, số lấy động |

## Giá trị trước -> sau
- LNST thẻ: 5.643 (6T, "55% KH") -> 8.605 (9T, 8.605/9.828 = 87,6%); nước ngoài 4.990 (+42%) -> 12.148 (+27,9%), nội địa +12,6% -> +11,1% (nguồn news.json d2).
- Chuỗi chu kỳ: không đổi số; diff JSON chỉ có source_chart, transform_note, label CPI, phase_note, 2 notes (đã so sánh từng khóa).

## Logic kinh tế đã hiệu chỉnh
Bỏ khẳng định "sữa bột biên cao" (không có biên theo mảng); tách kiểm định chi phí (SMP/WMP -> biên, có ý nghĩa) khỏi cầu (weak); P/E gọi đúng là P/E VNM; fundamentals (9T LNST) không nói thành định giá.

## Kiểm thử
node --check dairy-config.js, dairy-market.js, outlook-config.js: ok. pytest tests/test_cycle_dairy.py test_dairy_market.py test_dairy_supply.py: 20 passed. Builder `sector_cycle_build.py dairy` chạy lại, diff chỉ phần mong muốn. Playwright cổng 8942, 1440x900: lỗi console/pageerror trước 0, sau 0. Số chart (canvas/svg) mỗi tab trước = sau (Tổng quan 4/2, Bức tranh 33/0, Tài chính 44/1, Chu kỳ 14/1, Chủ đề nóng 0/0). Ảnh: research-audit/shots/Sua-before-*.png, Sua-after-*.png.

## Handoff
- data/company-quarterly.js + scripts/update_company_comparison.py: LNST VNM/MCM nguồn "sa" lệch VNDirect (SUA-01).
- sector-cycle.js/cycle-link.js: hiển thị liên kết source_chart; nhãn chu kỳ chi phí thứ hai; ẩn nhãn pha fin[] (SUA-03/07/18).
- scripts/run_valuation_backtest.py: note 74 -> 49 tháng (SUA-16).
- data/sector-assessment/dairy.json: analyst điền Đánh giá/catalyst (SUA-14).
- Điều phối viên: build lại cycle sau khi sector-cycle.js cập nhật; chạy sector_cycle_research.py.

## Limitation
Chưa mở bảng NSO gốc để xác nhận nhãn CPI; số hardcode chuỗi giá trị chưa đối chiếu; không QA thị giác ngoài chụp ảnh.

## scorecard_after (không nâng điểm khi chưa sửa)
| Mục | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Nhất quán dữ liệu | 11/20 | 13 | SUA-02/08/09/11/21 sửa; SUA-01/04/05/13 còn CONFLICT/ghi chú |
| Logic kinh tế | 14/20 | 16 | SUA-10, 12, 21 sửa; phân biệt chi phí vs cầu |
| Insight | 11/20 | 11 | Đánh giá/catalyst vẫn rỗng |
| Tích hợp | 9/20 | 12 | source_chart/transform_note + mapping/dairy.json; UI liên kết chưa có |
| Quant | 6/10 | 6 | Chỉ thêm giới hạn |
| Viz | 3/5 | 3 | Không đổi |
| Cross-tab | 3/5 | 4 | Nhãn P/E, CPI, 9T thống nhất |
| Tổng | 57 | 65 | |

## Vòng 3

Kết quả: không có mục nào còn lại nằm trọn trong phạm vi sở hữu và không cần người dùng/dữ liệu mới/file chung. Không sửa file nào của trang.

| Mục | Trạng thái |
|---|---|
| SUA-01, SUA-13 | skip: CONFLICT nguồn, giữ nguyên |
| SUA-03/07/18, SUA-16 | skip: sector-cycle.js, cycle-link.js, valuation_*.py chung |
| SUA-06, SUA-19 | skip: thêm chỉ số/mở lịch sử là đổi chart, chưa được duyệt |
| SUA-14 | skip: cần analyst |
| SUA-15 | skip: cần dữ liệu mới (xuất khẩu) |
| SUA-20 chart mồ côi | skip: cần duyệt, không xóa |

File trước -> sau: không đổi.
Kiểm thử: không có thay đổi mã nên không cần node --check/pytest/Playwright mới.
