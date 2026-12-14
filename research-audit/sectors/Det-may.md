# Audit nghiên cứu: Dệt may (Det-may, khóa chu kỳ textile)

Ngày audit 10/12/2026. Chỉ đọc code và dữ liệu có sẵn; không chạy trình duyệt. Chi tiết đầy đủ: `Det-may.audit.json`.

## 1. Cấu trúc trang
- mt1 Tổng quan ngành: 00 Bản đồ ngành (4 thẻ chuỗi giá trị), 02 Triển vọng (dm-02, chữ AI 28/10).
- mt2 Bức tranh ngành: 01 Toàn ngành, 02 Sợi & xơ, 03 Dệt nhuộm - May, 04 Thị trường & nhãn hàng, 05 Chính sách.
- mt14 Tài chính ngành: 01 Tài chính ngành (~20 chart dm-fin-*), 02 DN niêm yết (kèm P/E dm-13), 03 Định giá (4 chart peer).
- mt7 Chủ đề nóng (27 sự kiện, 7 chủ đề). mt15 Chu kỳ ngành (6 khu, gắn bởi `sector-cycle.js`).
- Inventory: 65 dòng chart/khối trong JSON (một số dòng gộp nhiều chart dm-fin-*), 7 chart đã bị đưa vào `details.of-rest` (ẩn).
- Không có bảng Catalyst/Risk: `catalyst-board.js` đòi pane `mt5`, trang không có; `sector-assessment/textile.json` rỗng.

## 2. Chuỗi driver (có chart)
Tiêu dùng/tồn kho Mỹ-EU (dm-27, dm-32, dm-28, dm-58) -> nhập vải/bông/xơ (dm-07, dm-48, dm-56) -> sản lượng + xuất khẩu (dm-42, dm-55, dm-06) -> chi phí (dm-10, dm-12, dm-17, dm-11, dm-49..52) -> biên/LNST (dm-fin-margin, dm-fin-pnl) -> định giá (dm-13, peer-valuation, valuation-backtest).
Khoảng trống: tỷ giá, lấp đầy chuyền, đơn hàng thật; driver margin/earnings trong Chu kỳ không có chỉ báo.

## 3. Truy xuất chỉ báo Chu kỳ -> Bức tranh ngành
Chuỗi tháng khớp 0 lệch ở 7/7 chỉ báo và chuỗi điều khiển pha (so file raw cycle với `textile-public-data.json`).

| Chỉ báo | Chart gốc (tab/sub-tab) | Kết quả đối chiếu |
|---|---|---|
| textile_exports (pha) | dm-42 / dm-04 (mt2, 01) | Khớp tháng. Lệch 10T: 33.735,2 (file FDI) vs 33.664,2 (tổng tháng) |
| input_imports | dm-07, dm-48 (mt2, 03) | Số khớp, định nghĩa LỆCH: Chu kỳ 3 nhóm, chart 4 nhóm (11/2026: 3T YoY +11,61% vs +7,86%) |
| us_inv_sales | dm-32 (mt2, 04) | Khớp; dm-35 nói dẫn trước +6 tháng, Chu kỳ lag 0 |
| us_retail | dm-27 (mt2, 04) | Khớp (chart thiếu 48 tháng 2015-18) |
| eu_imports | dm-58 (mt2, 04) | Khớp, r=0,86 với doanh thu |
| us_imp_6204 | dm-36/37 (mt2, 04) | Khớp, chỉ 1 nhóm HS |
| vn_garment_vol | dm-06 (mt2, 03) | Khớp số, nhưng cả 3 kiểm định ngược dấu; nghi gãy chuỗi NSO 2023 (+28,5% khi XK -11,4%) |
| cotton_price | dm-10 (mt2, 02) | Khớp; chart chỉ từ 2023, nhãn "ICE" sai (là Cotlook A IMF) |
Không có chỉ báo cho: PSF/PTA/MEG/ZCE (raw `cm_*` có sẵn), lương, tỷ giá, XK sang Mỹ, XK xơ sợi, sản lượng vải.
Kiểm định: 21 cặp, 8 supported (n=27 quý). Dẫn dắt thật sự: chỉ cotton -> doanh thu lag 3; còn lại đồng thời.

## 4. Phát hiện chính (20 mục trong JSON: 3 P0, 13 P1, 4 P2)
P0
- TX-01: Hai phạm vi xuất khẩu không ghi nhãn. dm-02 "9T 35,72 tỷ (+3,3%)", news "10T 39,8 tỷ (+3,9%)" vs chuỗi Hải quan 9T 30,26 (+1,71%), 10T 33,66 (+2,03%), 11T 36,85 (+2,39%). Mục tiêu 48 tỷ so nền 39,6 tỷ.
- TX-02: vn_garment_vol sai dấu cả 3 mục tiêu, chuỗi 2023 bất thường, vẫn hiện percentile 100%.
- TX-03: input_imports 3 nhóm (Chu kỳ) khác chart 4 nhóm (cộng imp_materials 24,4%): +11,6% vs +7,9%.
P1 (rút gọn)
- Khu 03 Chu kỳ tên "Chỉ báo dẫn dắt" nhưng 6/7 là đồng thời (TX-04); nhãn pha nhấp nháy stable/expansion 4 tháng liền khi g3 tăng đều (TX-05).
- Số gõ tay lỗi thời: tỷ trọng Mỹ "một nửa"/"40%" vs 45,1% dữ liệu (TX-06); chUsIS "2,1 lần" vs 2,01 (TX-07).
- dm-35 vẫn ghi "dẫn trước +6 tháng" dù tài liệu nội bộ đã bác (TX-08).
- LNST Tài chính (gồm thiểu số) 646,2 vs cổ đông mẹ 630,7 tỷ 2026Q3 (TX-09); rổ mặc định có VGT+HTG đếm đôi, doanh thu 17.022,7 vs 11.397,6 (TX-10).
- P/E rổ May (có GIL) khác rổ Chu kỳ, lịch sử chỉ từ 2024 (TX-11); backtest định giá "Insufficient Evidence" nhưng percentile = 0 (TX-12).
- dm-02 lỗi thời, thiếu đề xuất thuế 35% (25/11), thiếu Catalyst/luận điểm (TX-13).
- Covid chưa khai stress, survivorship chưa đo (TX-14); driver margin không có chỉ báo (TX-15); LCTT quý lệch năm (TX-16).
P2: IIP x10 cùng trục (TX-17), nhãn bông ICE/Cotlook (TX-18), cờ dữ liệu nhiễu (TX-19), vintage us_retail (TX-20).

Tự sửa an toàn (auto_fixable): TX-04, 05, 06, 07, 08, 11, 16, 18, 20 (chỉ chữ/nhãn, không đụng chart, không cần dữ liệu mới).

## 5. Scorecard trước (54/100)
- Nhất quán dữ liệu 10/20: chuỗi khớp 7/7 nhưng 2 phạm vi XK, định nghĩa nhập khẩu, LNST, rổ P/E lệch nhau.
- Logic kinh tế 13/20: chuỗi nhân quả rõ, tự hạ nhãn leading theo bằng chứng; còn tiêu đề dẫn trước ở dm-35 và khu 03.
- Insight đầu tư 9/20: dm-02 cũ, assessment rỗng, không có Catalyst board.
- Tích hợp Bức tranh x Chu kỳ 9/20: truy được 7/7 nhưng 2 lệch, không có link chart-chỉ báo.
- Quant 7/10: HAC, bootstrap, Holm, known date đủ; mẫu nhỏ, Covid chưa tách.
- Viz 3/5; Cross-tab 3/5 (chưa render trình duyệt; P/E và XK không đối chiếu giữa các tab).

## 6. Danh sách review (giữ nguyên, cần người xem)
dm-28, dm-20, dm-34, dm-33 (chưa đọc nguồn); dm-fin-* và peer-valuation (chưa kiểm công thức); dm-21 chỗ hiển thị; imp_materials có trùng vải/xơ sợi không; phạm vi chính xác của 35,72 tỷ; rổ của valuation-backtest.

## 7. Giới hạn
Không chạy trình duyệt, không tải dữ liệu mới, không kiểm nguồn ngoài (VITAS, OTEXA). Không đề xuất xóa/ẩn/gộp chart nào.
