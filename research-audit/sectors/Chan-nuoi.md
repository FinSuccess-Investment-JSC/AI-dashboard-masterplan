# Audit nghiên cứu: Chăn nuôi (livestock) - 11/12/2026

Phạm vi: Chan-nuoi/ (mt1 Tổng quan, mt2 Bức tranh ngành, mt14 Tài chính ngành, mt15 Chu kỳ ngành, mt7 Chủ đề nóng). Chỉ đọc; chi tiết ở `Chan-nuoi.audit.json`.
Không QA trình duyệt: inventory suy ra từ code và dữ liệu.

## Điểm trước (57/100)
| Mục | Điểm | Lý do |
|---|---|---|
| Nhất quán dữ liệu | 10/20 | Giá heo 2 định nghĩa (76/107 tháng lệch), khô đậu 2 nguồn, hardcode HAG/BAF lệch |
| Logic kinh tế | 14/20 | Cơ chế cung/chi phí đúng; pha "Ổn định" che đáy giá; one-off HAG |
| Insight đầu tư | 11/20 | Thiếu ASP thực nhận, đàn nái, nối giá heo -> LNST |
| Tích hợp Bức tranh x Chu kỳ | 9/20 | 4/7 chỉ báo khớp chart; hog_price lệch; 2 chỉ báo không có chart gốc |
| Quant | 6/10 | Kiểm định chặt, nhưng hog_price không được ủng hộ, HAG chi phối |
| Viz | 4/5 | Nhãn "bình quân tháng" sai |
| Cross-tab | 3/5 | Rổ mã 3/4/5 mã khác nhau |

## Truy xuất 7 chỉ báo Chu kỳ -> chart Bức tranh
| Chỉ báo | Chart gốc | Kết quả đối chiếu |
|---|---|---|
| hog_price | cn-10 chHog (+cn-h10, cn-41, cn-d2) | LỆCH: cycle = BQ các điểm trong tháng, Bức tranh = giá cuối tháng. 2026-10: 50,678 vs 44,5; 2026-11: 49,911 vs 54,333 (ngược chiều MoM) |
| hog_feed_ratio | KHÔNG có | Công thức 60/40 tái tính khớp (6,338), nhưng chưa có chart |
| feed_cost_vnd | cn-h2 (một phần) | Chỉ số 60/40 chưa có chart gốc |
| maize_usd | cn-h2 | KHỚP 143/143 tháng |
| soymeal_usd | cn-h2 | KHỚP với cn-h2; LỆCH với KPI spk-soy (IMF: 488,26 vs PS 453 tháng 10/2026; 319 vs 411 tháng 11/2025) |
| herd_pig_yoy | cn-21h, cn-f1 | KHỚP 20/20 (thiếu 2025-09, 2025-12) |
| feed_output | cn-11, cn-f1 | KHỚP 106/106 |

Chart Bức tranh chưa thành chỉ báo: cn-22h xuất chuồng, cn-30 nhập khẩu thịt, breadth tỉnh cn-h7, ASF.
Validation (21 cặp): chỉ chi phí supported (feed_cost->gm -0,85; maize -0,74; soymeal -0,77, n 23-27). hog_price weak ở cả 3 mục tiêu (p_adj 0,69-1,0); đàn heo insufficient.

## Findings chính
- **F1 P0** Giá heo hơi: 2 định nghĩa cho cùng chuỗi (xem trên). Chart cn-10 ghi "bình quân tháng" nhưng là giá cuối tháng. Chu kỳ không thấy cú hồi 44,5 -> 54,3 cuối T11.
- **F4 P0** Kết quả tài chính rổ 4 mã bị HAG chi phối: 57-62% LNST 2026Q1-Q3, khoản khác +1.530 tỷ ở 2026Q2. Pha "Suy giảm" và validation npat/gm nhiễu bởi HAG và mix (GM HAG 35-52% vs DBC 11-17%).
- **F5 P1** Pha "Ổn định" 10 tháng (2026-01..11) trong khi giá heo giảm 71,7 -> 49,9 (-30%) và đàn +5,1% YoY. YoY che việc giá sát đáy.
- **F3 P1** KPI khô đậu (IMF/FRED) mâu thuẫn chart và Chu kỳ (Pink Sheet): YoY +53% vs +9,5%.
- **F7 P1** Ô hardcode kế hoạch/kết quả: HAG 6T doanh thu 3.707 vs BCTC 3.039; BAF 3.899 vs 3.889.
- **F8 P1** Chủ đề nóng hardcode 23/10 (46-51 nghìn); giá đã +22% từ đáy.
- **F9 P1** P/E tổng hợp 8,26 (phân vị 1,67) vs P/E chuẩn hóa 15,15; HAG 54% TTM LNST gồm khoản bất thường. Evidence: Insufficient Evidence.
- **F6/F15 P1** hog_price không được kiểm định ủng hộ; backtest pha chỉ có 1 trạng thái đủ mẫu.
- **F2, F10, F11, F14 P1; F12, F13 P2** HOG_DEF_CHANGE sai thực tế, rổ mã khác nhau giữa tab, chỉ báo thiếu chart gốc, đàn heo thiếu tháng, nhãn giá heo quý, tháng chưa hết.

Auto-fix an toàn (chữ/nhãn): F2, F6, F8, F10, F12, F14, F15. Các mục còn lại cần quyết định định nghĩa/dữ liệu.

## Driver map (rút gọn)
Ngô/khô đậu + tỷ giá (cn-h2, cn-f3) -> chi phí thức ăn -> cung (đàn cn-21h, xuất chuồng cn-22h, ASF cn-41, NK cn-30) -> giá heo (cn-h1, cn-10) -> doanh thu x biên (cn-d2, cn-h10) -> LNST (cn-fin-pnl) -> định giá (peer-valuation) -> cổ phiếu (cy-events).
Chưa có chart: ASP thực nhận/sản lượng bán, đàn nái, giá heo giống, tiêu thụ thịt, tồn kho, công suất.

## Ứng viên tinh gọn (chỉ chữ)
cn-90 (khối nguồn kỹ thuật), cn-t1 (lặp số giá, lỗi thời), khối chữ chính sách, tile cn-60.

## Danh sách review (không đề xuất bỏ)
cn-h8, bộ cn-h6/h7/h9 (cùng dữ liệu 13 tỉnh), cn-fin-levdist/map/pool (5 mã), cn-32, cn-24, footprint/mô hình DN, cn-03 (ẩn).

## Hạn chế
Không QA trình duyệt; chưa đọc hết livestock-finance/chain/policy/news; tab Chu kỳ liệt kê chart ở mức chung; không tải dữ liệu mới.
