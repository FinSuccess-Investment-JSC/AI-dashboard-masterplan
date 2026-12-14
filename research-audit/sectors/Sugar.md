# Audit ngành Đường (Sugar) - Phase 1-3, chỉ đọc (10/12/2026)

Trang: `Sugar/`. Thư mục `duong/` chỉ là trang chuyển hướng tới `../Sugar/`, không có nội dung riêng. Khóa chu kỳ `sugar`, chế độ **momentum** (không có 4 pha). Chi tiết: `Sugar.audit.json`.

## Cấu trúc
- mt1 Tổng quan (00 Bản đồ ngành: sugar-vc, sugar-vc-co) · mt2 Bức tranh (01 Toàn ngành, 02 Thế giới, 03 Việt Nam, 04 Chính sách) · mt14 Tài chính ngành (Tài chính 22 chart, Doanh nghiệp niêm yết, Định giá + backtest) · mt7 Chủ đề nóng · mt15 Chu kỳ (5 khu).
- Inventory: 85 mục chart/khối chart, 14 nhóm bảng, 8 khối chữ lớn. Không chạy được trình duyệt, nên visible/hidden suy từ mã.

## Scorecard trước: 53/100
| Mục | Điểm | Lý do |
|---|---|---|
| Nhất quán dữ liệu | 9/20 | KPI PSD cũ (426 vs 376), 3 rổ "toàn ngành", HFCS/giá mía/diện tích lệch giữa tab, chữ dệt may rơi vào Tài chính |
| Logic kinh tế | 13/20 | Chuỗi ICE -> giá -> biên đúng ngành; thiếu chuỗi giá VN và giá mía |
| Insight đầu tư | 12/20 | Chính sách/TRQ/HFCS tốt; thiếu catalyst/assessment; kết luận dư cung dựa số cũ |
| Tích hợp Bức tranh x Chu kỳ | 8/20 | 2/6 chỉ báo có chart gốc; nhãn "Tăng tốc" trái Bức tranh |
| Quant | 6/10 | Kiểm định trung thực nhưng n=27 chồng lấn, outlier 2020Q2, SBT chi phối |
| Viz | 3/5 | HFCS trộn 7T, trục bỏ 2024, fallback tĩnh lỗi thời |
| Cross-tab | 2/5 | Chu kỳ / Tài chính / Định giá / tin dùng các rổ và vintage khác nhau |

## Driver map (rút gọn)
Driver kinh tế (ENSO, BRL, Brent, ICE) -> Cung/Cầu (PSD, mía ép, nhập, lậu, HFCS) -> Volume/ASP -> Doanh thu (sugar-fin-pnl) -> Chi phí/Biên -> LNST -> Định giá (vbt) -> Cổ phiếu (cy-px).
- Pricing: fast-price, ch-sugar-cycle-price, chVnPrice. Cost: chCanePrice (chỉ 8 điểm/niên vụ, định nghĩa lẫn). Margin: chSgFinMargin, sugar-fin-margin.
- Không có chart: công suất/utilization, chi phí mía chuỗi liên tục, giá bán nội địa liên tục.

## Truy xuất chỉ báo Chu kỳ -> chart Bức tranh
| Chỉ báo | Chart gốc | Kết quả đối chiếu |
|---|---|---|
| ice11_m (leading) | fast-price | KHỚP: 2026-11 18,68; 2026-10 19,36 (cuối tháng, SB=F). File ice11_m gốc là trung bình tháng (2023-12 22,22 vs 20,58) |
| sugar_wb_m | chWorldRecent/Long, ch-sugar-cycle-price | KHỚP (2026-11 0,39; 2026-10 0,43). Fallback tĩnh dừng T7/26 |
| brlusd_m | không có | Không có chart; 2026-11 nhảy +10,4% m/m, cần kiểm |
| brent_wb | không có | Không có chart Brent ở Sugar |
| vn_sugar_output_ttm | không cùng chuỗi | NSO 1668,6 vs PSD 25/26 1350; NSO 2020-12 1925 vs PSD 20/21 750 |
| vn_sugar_import_m | chImports (khác chuỗi) | Comtrade 2020 = 1119 vs PSD 19/20 = 1312; dừng 2021-11 |
Kiểm định: 14/14 weak/insufficient, p_adj = 1,0, n=27 quý (output n=19, import n=8). Vai trò "leading" chưa có bằng chứng.

## Phát hiện (18). P0/P1 chính
- **P0 SUG-01** KPI Tồn kho/Nhập khẩu hardcode lỗi thời: KPI 426k (+2,2%, "cao nhất 16 vụ") vs PSD sống 25/26 = 376 (chStocks cùng trang vẽ 376); sugar-02 kết luận "dư cung" từ số cũ. auto_fixable.
- **P0 SUG-02** 3 rổ "toàn ngành": Chu kỳ 4 mã (loại QNS) vs Tài chính/chSgFinMargin/Định giá 5 mã. TTM 2026Q3 biên gộp 9,2% vs 15,9%; QNS = 67% LNST 5 mã.
- P1 SUG-03 `sugar-finance.js:185` còn chữ dệt may ("giá bông, giá xơ, giá gia công"). auto_fixable.
- P1 SUG-04 Chu kỳ ghi "Tăng tốc" (YoY +21,7%) khi ICE m/m -3,5% và news nói "đà hồi chững" (hiệu ứng nền).
- P1 SUG-05 Chỉ 2/6 chỉ báo có chart gốc; ENSO/tồn kho TG có chart nhưng không là chỉ báo.
- P1 SUG-06 npat_yoy 2020Q2 = +9094% (nền 3,2 tỷ) vào tương quan; SBT = 87,5% DT, 81,6% LNST rổ 4 mã.
- P1 SUG-08 chHfcs trộn 7T với năm đủ (2025 7T 126,0 vs policy 2025 = 229,6). auto_fixable.
- P1 SUG-09/10/11 giá mía KPI -20,7% vs chart -14,4%; diện tích 189,36 vs 192,66, 20/21* 152 vs 128,7; dự báo ISO/Green Pool cũ so với news 28/11.
- P1 SUG-12 Định giá: percentile 60T chỉ 49/109 tháng, "Insufficient Evidence", P/B chọn theo kết quả; rổ QNS tới 60%.
- P1 SUG-13 Không nạp catalyst-board; sector-assessment/sugar.json trống (score null).
- P2 SUG-14..16 trục smuggled bỏ 2024; bảng Vietcap 01/2024 lỗi thời; tham chiếu tab cũ.

## Ứng viên tinh gọn (chỉ chữ/bảng)
sugar-02 lặp số KPI; sugar-17 trùng module policy 2.1/2.2; mt7 legacy 3 đoạn định tính; sugar-03 trùng sugar-vc-co; chart-insight khái quát.

## Cần người xem (không đề xuất bỏ)
sugar-world-share-prod (ẩn), chRegional (4 điểm), chMarginCompare/chMargin (legacy), sugar-fin-levdist/map/pool (mẫu nhỏ), vbt OOS/v2-models, v2-rs/v2-policy.

## Giới hạn
Không chạy trình duyệt; không đối chiếu nguồn gốc PSD/VSSA; engine chung (company-trend, valuation-backtest) chưa soi từng series; Chu kỳ ở chế độ momentum.
