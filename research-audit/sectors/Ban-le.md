# Audit Bán lẻ & tiêu dùng (Ban-le) — 11/12/2026

File chi tiết: `research-audit/sectors/Ban-le.audit.json` (64 mục chart, 19 bảng, 17 finding). Chỉ đọc code + dữ liệu trong repo, chưa QA trình duyệt.

## Cấu trúc
- Tab: mt1 Tổng quan (Bản đồ, Chuỗi giá trị, Triển vọng) · mt2 Bức tranh ngành (01 Toàn ngành, 02 Bán lẻ hiện đại, 03 Trang sức, 04 FMCG, 05 Mạng lưới, 06 Chính sách) · mt14 Tài chính ngành (01 Tài chính, 02 DN niêm yết, 03 Định giá) · mt15 Chu kỳ (chế độ động lượng, không gán pha) · mt7 Chủ đề nóng.
- Chart tĩnh trong HTML/JS: ~64 (gồm 22 thẻ bl-fin-*, 5 chart đã bị người dùng gỡ còn code chết).
- Tab Chu kỳ: `data/cycle/retail.json`, 6 chỉ báo, 3 driver trong 5 không có chỉ báo, 18 cặp kiểm định, 0 cặp supported.

## Truy xuất chỉ báo Chu kỳ → chart Bức tranh ngành (tab mt2/01 Toàn ngành)
| Chỉ báo | Chart gốc | Kết quả đối chiếu |
|---|---|---|
| retail_goods | chRetail, chRetailYoY | Cùng định nghĩa, LỆCH vintage: 90/106 tháng khác (2025-11: 457.138 vs 463.384); YoY T11/2026 17,2% vs 15,6% |
| retail_goods_real_yoy | không có | Proxy yoy−CPI = 12,4%; NSO 9T loại giá +7,8% (trang tự ghi) |
| credit_yoy | chCredit | KHỚP (2026-08 17,383 = 17,383) |
| household_deposits_yoy | chCredit | LỆCH 46,55% vs 12,97% (NHNN đổi phương pháp 10/2025) |
| cpi_yoy | chCpi | KHỚP (≤0,01 điểm) |
| intl_tourists | chTourist | LỆCH thang: cycle 2.019.439 (lượt) khai "nghìn"; gãy 1000x tại 2019-06 |

## Finding chính
**P0**
- BL-01 Khách quốc tế (cycle): gãy thang 1000x 2019-06, g3 lên +132.280%; validation gm_chg corr 0,361 p=0,000 hac_se=0 bị bẩn. Sửa được (chuẩn hóa đơn vị + build lại).
- BL-02 chCredit vẽ tiền gửi dân cư +44–46% YoY do đổi phương pháp NHNN (7,83→10,19 triệu tỷ), trong khi Chu kỳ 12,97%; hàng score dùng +47% kết luận "hộ gửi tiết kiệm nhiều hơn".
- BL-03 PNJ "Q2 lỗ 283 tỷ" (index.html:184, 397) mâu thuẫn data −738,9 và chính ô đó ghi 6T mẹ 729.

**P1**
- BL-04 Tết Đinh Mùi 2027 ghi 17/02, đúng là 06/02/2027 (retail-dashboard.js:95, 352).
- BL-05 P/E PNJ 3,35x là trailing khi KH 2026 lỗ 6.271 tỷ; chart ẩn P/E≥60 (136/726 phiên) không ghi ngưỡng.
- BL-06/07 Hai vintage bán lẻ hàng hóa; chỉ báo real không có chart gốc, note cycle mâu thuẫn trang.
- BL-08 Bốn rổ khác nhau cùng gọi "ngành" (8 DN / 7 / 5 / 2+2+1 mã).
- BL-09 Nhãn "LNST hợp nhất" nhưng dữ liệu là cổ đông mẹ; PNJ Q4/2025 981 vs 1.218.
- BL-10 Chu kỳ chỉ là động lượng cầu vĩ mô: corr với DT niêm yết 0,224; LNST Q2/2026 +38,8% nhưng bỏ MWG −102,7%.
- BL-11 RETAIL_BRIEF/catalyst: thiếu thẻ script catalyst-board.js, ngưỡng hardcode, "mạnh nhất từ 2022" không chứng minh.
- BL-12 Số hardcode lỗi thời (vàng 144,8 ngày 11/10 vs SJC 130,0 ngày 02/12).
- BL-13/14 Bằng chứng định giá yếu (vbt n_test=0, Insufficient Evidence); driver Giá/Biên/LNST không có chỉ báo Chu kỳ.

**P2**: BL-15 code chết cho chart đã gỡ; BL-16 trục chCredit; BL-17 tag ngày nghiên cứu cũ.

## Driver map (tóm tắt)
Cầu: chRetail, chRetailYoY, chCpi, chTourist, chCredit. Cung: chStores, chStoreRev, mạng lưới Bizmap. Giá/chi phí: chGold, chGoldGap, chInputs. Biên: chMarginQ, chFinMargin, bl-fin-margin. Lợi nhuận: chFinRev, bl-fin-pnl, bl-60/61. Định giá: chSectorVal, peer-valuation, valuation-backtest. Chính sách: Policy Monitor. Thiếu: ASP/mix/SSSG (đã gỡ), tín dụng tiêu dùng, tồn kho, RS ngành.

## Scorecard trước: 55/100
Dữ liệu 10/20 · Logic kinh tế 13/20 · Insight đầu tư 12/20 · Tích hợp Bức tranh×Chu kỳ 8/20 · Quant 5/10 · Viz 4/5 · Chéo tab 3/5.

## Ứng viên tinh gọn (chỉ chữ/bảng)
bl-t2 và bl-t1 lặp số của bl-14/bl-60; câu "Kiểm tiếp ..." lặp ~20 chart; cột Nguồn bl-60/61 có thể gập.

## Danh sách review (không đề xuất bỏ)
5 chart đã gỡ (không khôi phục); catalyst có hiển thị không; số CTCK hardcode (blIct, chChannelMix, chain); mốc pháp lý Policy Monitor; peer-valuation và financial-comparison chạy động chưa đối chiếu; PNJ Q4/2025 hai nguồn.

## Giới hạn
Chưa chạy trình duyệt; không tải dữ liệu mới; chart từ assets chung không liệt kê từng id; ngày Tết 2027 dựa lịch âm.
