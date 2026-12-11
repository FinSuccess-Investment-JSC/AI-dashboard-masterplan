# Chung-khoan: thay đổi đợt 2

Kết luận: không sửa file nào. Trang là stub (`Chung-khoan/index.html`, 1 đoạn chữ + iframe nhúng bank-dashboard trên Vercel); không có `Chung-khoan/app/`, không có data/script/test riêng của ngành.

## Đo trước/sau (Playwright 1440x900, cổng 8924)
- Trước = sau: 0 canvas, 39 svg (icon điều hướng dùng chung), 1 iframe. Không có console error / pageerror.
- Ảnh: `research-audit/shots/Chung-khoan-before-overview.png`, `Chung-khoan-after-overview.png` (không có tab Chu kỳ; không có thay đổi nên ảnh after trùng before).
- Số chart mỗi tab: không đổi.

## Finding -> trạng thái
| ID | Trạng thái | Lý do |
|---|---|---|
| CK-01 stub | not-fixed | nội dung ở repo ngoài; không có gì trong phạm vi sở hữu để audit/sửa |
| CK-02 không có tab Chu kỳ | not-fixed | cần dữ liệu CTCK mới + cấu hình chu kỳ (điều phối viên/đợt sau); cấm thu thập dữ liệu mới và đổi cấu trúc tab |
| CK-03 lệch phạm vi 10 CTCK vs 43 mã | not-fixed | 10 mã nằm trong `assets/site-navigation.js` (file dùng chung); sector-intel dùng chung |
| CK-04 P/E 16.49 vs P/B 0.87 (ROE ngầm ~5.3%) | not-fixed | chuỗi sector-intel dùng chung nhiều ngành; chỉ ghi handoff, không có căn cứ chọn |
| CK-05 khung P/B-ROE thiếu ROE/backtest | not-fixed | `assets/valuation-backtest.js` dùng chung; không có data/valuation-backtest/securities.* |
| CK-06 fundamental score rỗng | not-fixed | cần dữ liệu cơ bản CTCK, không có trong repo |
| CK-07 URL Vercel + 10 mã hardcode | not-fixed | nằm trong site-navigation.js (dùng chung) |
| CK-08 thiếu doanh thu/LN toàn ngành CTCK | not-fixed | không có dữ liệu trong repo; research-layout.js dùng chung |

## Mapping
`research-audit/mapping/Chung-khoan.json`: indicators rỗng (không có chu kỳ, không có chart nội bộ).

## Kiểm thử
node --check: không có JS để kiểm. pytest: không có tests/test_securities* hoặc test_chung*. Playwright: như trên, sạch lỗi.

## Handoff
- `assets/site-navigation.js:161-181`: URL Vercel, 10 CK_CODES hardcode, nhúng iframe (điều phối viên).
- `data/sector-intel/sector-intel.json`: kiểm cách gộp P/E vs P/B CTCK (CK-04), chia sẻ nhiều ngành.
- Audit chart ck.html/dn.html cần làm ở repo bank-dashboard.
- Muốn có tab Chu kỳ/ROE: cần nguồn dữ liệu CTCK được duyệt, ngoài phạm vi đợt này.

## Limitation
Không đánh giá được nội dung iframe (ngoài repo, có thể không tải offline).

## scorecard_after
26/100 (không đổi; không sửa gì nên không nâng điểm). Data 8, Logic 6, Insight 4, Tích hợp 0, Quant 4, Viz 2, Cross-tab 2.

## Vòng 3

Rà toàn bộ mục `fix:` trong HANDOFF_BACKLOG: mọi mục còn lại đều thuộc file dùng chung (site-navigation.js, valuation-backtest.js, research-layout.js, sector-cycle*, power-cycle*, power-backtest*, cycle_engine.py), cần dữ liệu mới (Wi ratio_ins, bank-ratios Q3/2026, tín dụng T9), hoặc cần người dùng quyết (CONFLICT nguồn, logic pha Điện T03, nguồn chân lý iframe, luận điểm F-16). Skip: cần người dùng/dữ liệu/file chung. Không sửa file, không đổi chart; không cần đo lại.
