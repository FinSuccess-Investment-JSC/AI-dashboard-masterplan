# Audit nghiên cứu: Phân bón (chỉ đọc, 11/12/2026)

File đầy đủ: `research-audit/sectors/Phan-bon.audit.json` (97 mục chart, 22 finding, 9 dòng ánh xạ chỉ báo).
Phạm vi: Phan-bon/ (mt1, mt2, mt14, mt7, mt15), data/fertilizer-data.json, data/cycle/fertilizer*.json, consensus, valuation-backtest, news.

## Cấu trúc
- mt1 Tổng quan ngành: 00 Bản đồ ngành, 01 Năng lực sản xuất
- mt2 Bức tranh ngành: 01 Toàn ngành, 02 Phân đạm urê, 03 Nguồn khí, 04 Phân lân & DAP, 05 NPK & kali
- mt14 Tài chính ngành: 01 Tài chính ngành (22 chart pb-fin-*), 02 Doanh nghiệp niêm yết, 03 Định giá
- mt7 Chủ đề nóng (42 bài, 6 chủ đề)
- mt15 Chu kỳ ngành (có): 8 chỉ báo, 3 view (all/dam/lan), 9 mã

## Scorecard trước: 58/100
| Hạng mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 13/20 | Chuỗi cycle khớp 100% fertilizer-data; trừ DHB 2023Q4, nhãn lỗi thời, ngày consensus lệch |
| Logic kinh tế | 13/20 | Cơ chế giá-biên rõ; trừ nhận định "sản lượng ít biến động" sai 2026, tương quan mức |
| Insight đầu tư | 11/20 | Thiếu giá nội địa, giá khí thực, tồn kho, forecast; P/E trailing tại đỉnh; catalyst rỗng |
| Tích hợp Bức tranh x Chu kỳ | 8/20 | Không liên kết chart gốc; price_index, dap_spread không có chart |
| Quant | 6/10 | Phương pháp mạnh; lag tối đa r, mâu thuẫn dấu, mẫu nhỏ, backtest không supported |
| Viz | 4/5 | Thống nhất theme; lỗi trục pb-fin-conversion, cửa sổ Brent |
| Cross-tab | 3/5 | DHB 2023Q4 hai số, nhãn nav cũ, LNST mẹ vs hợp nhất |

## Truy xuất chỉ báo (7/8 có chart gốc)
Chuỗi cycle so với FERT_DATA: urea_wb, dap_wb, brent_wb, urea_output, npk_output, rice5, urea_zce khớp tuyệt đối (0 lệch).
| Chỉ báo | Chart gốc | Kiểm định (r, lag) |
|---|---|---|
| urea_wb | pb-10, pb-13, pb-all-61 (mt2) | dam doanh thu lag 2, r 0,889, supported bền |
| urea_zce | pb-11 (chỉ 1 năm ngày) | lag 5, r 0,70-0,77, không bền |
| dap_wb | pb-15, pb-16, pb-c-phos-px | all doanh thu lag 4, r 0,737 bền |
| dap_spread | KHÔNG có | r 0,32-0,38, p_adj 1,0 |
| brent_wb | pb-u-brent, pb-c-gas-brent | r +0,32 ngược dấu, lag 6 |
| urea_output | pb-30/31/32 | r 0,005-0,046 |
| npk_output | pb-33/34/35 | r 0,07-0,38 |
| rice5 | pb-all-42 | all r -0,22 ngược dấu, lag 6 |
Chuỗi price_index (50% urê + 50% DAP) điều khiển pha view all nhưng không có chart; khác pb-all-61: T11/2026 YoY 1T +6,01% vs -0,43%.

## Findings P0
- PB-F01: DHB 2023Q4 doanh thu 65,16, giá vốn trống, LNST mẹ +1.649 tỷ (một lần). Cycle loại (all 800,9), tab Tài chính cộng vào (2.450,1); không có cờ.
- PB-F02: P/E ngành 6,16x là trailing tại đỉnh (Q2/26 2.866 tỷ); Q3/26 759 tỷ x4 -> ~13,2x. Forward null.
- PB-F03: Pha giá "Mở rộng" T11/2026 với g3 +2,58% trong deadband 10,21%, chỉ số thấp hơn đỉnh T4 30,2%, trong khi pha LNST Q3 là "Suy giảm".

## Findings P1
- F04 Cycle không liên kết về chart gốc. F05 price_index khác WB index. F06 dap_spread hệ số 1,7 giả định, trái nguyên tắc trang.
- F07 Lag chọn theo r lớn nhất, ZCE "dẫn" 5 tháng trong khi WB coincident; dấu ngược ở brent, rice5.
- F08 NSO/Hải quan số đã điều chỉnh gán known +7 ngày.
- F09 "Sản lượng ít biến động" sai: urê Q3/26 +19,6%; doanh thu đạm +52,6% khi giá TB quý -18,2%.
- F10 Chuỗi có sẵn nhưng cycle không dùng: Trung Quốc xuất, Ấn Độ nhập, TTF (9,5 -> 28,4), kali, xuất/nhập khẩu.
- F11 Tương quan mức ~20 quý ở fertilizer-cost.js (auto_fixable).
- F12 Kế hoạch LNST lỗi thời (DPM 9T = 1,98x kế hoạch; DHB 5,11x); ngày consensus 12/01 vs backtest 12/09; pb_series rỗng.
- F13 Nhãn related_data trong news.json theo thứ tự tab cũ (auto_fixable).
- F14 pb-all-21 đếm trùng urê trong NPK (auto_fixable).
- F15 Backtest pha: không pha nào supported; giá cổ phiếu đi trước tín hiệu (pre3 -11,8 điểm %).
- F20 sector-assessment/catalyst rỗng.

## Findings P2
F16 tham chiếu cũ ("xem 3.2", "2A.2", "10 tháng" cứng) và mã chết; F17 pb-fin-conversion trộn biên CFO/100 trên trục "lần"; F18 cửa sổ Brent/khí khác nhau; F19 giá trị lặp/thiếu không cờ; F21 LNST mẹ vs hợp nhất, DPM -82,9% bị che bởi nhóm; F22 mẫu hiệu dụng ~2 chu kỳ.

## Driver map (tóm tắt)
Cầu: pb-all-31/41/42/44, pb-all-21, pb-30/33. Giá: pb-all-61/62, pb-10/15/11. Chi phí: khí, Brent, than, quặng, kali. Biên: pb-c-*-gm. Lợi nhuận: pb-04, pb-fin-*. Định giá: valuation-history, sector-cs-*, vbt-*.
Thiếu: công suất sử dụng, tồn kho ngành, giá bán nội địa, giá khí thực, amoniac/lưu huỳnh, forecast CTCK.

## Ứng viên tinh gọn (chỉ chữ)
fo-pulse 3 đoạn, db-lead, c.ins() dưới chart, corrNote, note dài dưới chart.

## Review list (không đề xuất bỏ)
pb-all-41/44, 51/52, 31 Gantt, 3 chart Brent twin, Leaflet maps, sector-cs-pb (series rỗng), peer-valuation mặc định, outlook, dead code matrix, sector-assessment rỗng, known_basis deadline.

## Hạn chế
Chỉ đọc mã/dữ liệu, không chạy trình duyệt; không kiểm chứng ngoài repo; không đọc AI_WORKSPACE, không đọc DASHBOARD_WORKFLOW.md đầy đủ; kiểm định đọc từ file, không tính lại.
