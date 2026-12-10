# Audit nghiên cứu: Dược & y tế (Duoc, khóa chu kỳ pharma)

Ngày dữ liệu: 2026-12-10. Chỉ đọc, không sửa file ứng dụng. Chi tiết: `Duoc.audit.json`.
Không chạy trình duyệt (server cục bộ bị từ chối): phần hiển thị chỉ dựa vào đọc mã.

## Cấu trúc trang
- mt1 Tổng quan (00 Bản đồ, 01 Triển vọng) · mt2 Bức tranh ngành (01 Toàn ngành, 02 Sản xuất, 03 Thầu/bệnh viện, 04 Nhà thuốc & DV y tế, 05 An sinh xã hội, 06 Chính sách) · mt14 Tài chính ngành (01 Tài chính, 02 Doanh nghiệp, 03 Định giá) · mt15 Chu kỳ (chế độ momentum, không gán pha) · mt7 Chủ đề nóng.
- Chart dựng động bằng JS: 68 mục inventory (nhiều id gộp nhóm), ước ~110-130 chart tĩnh, 7 bảng, 8 khối chữ lớn.
- Chu kỳ: 6 chỉ báo (IIP, nhập API, tỷ trọng TQ trong API, nhập thuốc, CPI y tế, lượt KCB BHYT); 17 cặp kiểm định, 0 supported.

## Truy xuất chỉ báo chu kỳ -> chart gốc
| Chỉ báo | Chart gốc | Khớp? |
|---|---|---|
| iip_pharma_yoy | duoc-m-131 (mt2/01), duoc-p-iip (mt2/02), duoc-m-151 | Khớp 95/95 với NSO; duoc-p-iip lệch 2026-10: 43,30 vs 49,63 |
| import_api_usd | duoc-p-api (mt2/02), duoc-m-142 (mt2/01) | Khớp duoc-p-api 106/106; duoc-m-142 lệch 27/94 tháng (2020-01 25,69 vs 23,3) |
| import_api_china_share | duoc-p-origin (mt2/02, chế độ Tỷ trọng) | Khớp 105/105 |
| import_drugs_usd | duoc-m-141, duoc-p-drugs | Khớp m-141; p-drugs lệch nhỏ 3 tháng |
| cpi_health_yoy | duoc-m-151 hàng 4 (chỉ ô nhiệt) | Khớp 93/93; không có chart yoy riêng |
| bhyt_kcb_visits_yoy | duoc-s-504 (mt2/05) | Số khớp (4,02%, 5,17%); chart không hiển thị yoy cùng mốc |

Không có liên kết hiển thị từ Chu kỳ về chart gốc (PH-08). Thầu ETC, bán lẻ, TNH, định giá không có chỉ báo.

## Driver map (rút gọn)
Dân số già + BHYT -> lượt KCB/chi BHYT/thầu (ETC) + nhà thuốc (OTC) -> IIP x giá thầu (bị quản lý) -> doanh thu -> giá vốn (API, tỷ giá) -> biên gộp -> LNST -> P/E -> cổ phiếu.
Thiếu: chart giá API, tỷ giá riêng, doanh thu ETC/OTC theo quý, định giá so LNST TTM.

## Findings ưu tiên
P0
- PH-01 Bảng Key players gõ tay lệch BCTC: TRA "Q2 58 (+38%)" nhưng BCTC Q2 52,1 (-24,7%); DVN "263 (+22%)" nhưng 6T 282,6 (+31,5%). (index.html:271-285)
- PH-02 "Lợi nhuận sản xuất phục hồi" dựa 6T, trong khi Q3/2026 LNST 6 mã -6,9% (479,6 tỷ), DHG -53%, pha fin = contraction. (index.html:171-176)
- PH-03 Thẻ "Nhà máy chạy" chấm good từ TB3 IIP 20,8% do hiệu ứng nền (2025-10 = -19,16%); cycle đã cờ. (pharma-dashboard.js:100-130)
- PH-04 IIP 2026-10 có 2 giá trị: 43,30 (WiData, sub-tab 02) vs 49,63 (NSO, sub-tab 01, Chu kỳ).
- PH-05 "Định giá thấp": P/E rổ 6 mã 10,4x (chỉ lịch sử 2,9 năm; DVN lãi bất thường kéo P/E) vs valuation-backtest 14,36x (gồm FRT), pe_norm 19,88x; backtest xếp Insufficient Evidence.

P1
- PH-06 BHYT 2025 có 3 giá trị (161.628 / 166.000 / 166.4k tỷ); care dừng 8T/2026 trong khi social có 11T/2026.
- PH-07 Nhập API: duoc-m-142 vs duoc-p-api lệch 27/94 tháng; 2025-01 thiếu ở một bên.
- PH-08 Chu kỳ không liên kết chart gốc.
- PH-09 Nhãn "leading" của nhập API không được dữ liệu ủng hộ: corr với g3 IIP lag 1/2/3 = -0,045/-0,070/-0,071.
- PH-10 Tổng 6 mã bị DHG/DVN chi phối (top_share 1,3 đến 3,1); ex-top đổi dấu (2026Q3: -6,9% so +24,8%).
- PH-11 BHYT visits chỉ 8 điểm, n=4-5 insufficient, trộn nguồn BHXH/Bộ Tài chính.
- PH-12 CPI y tế nhảy 5,32% -> 14,14% (2025-01) do biểu giá dịch vụ/đổi kỳ gốc, không phải giá thuốc.
- PH-13 Tài chính ngành dùng npat gộp NCI và nhóm mặc định gồm FRT (Q3 FRT 559 > mfg 503); Chu kỳ dùng cổ đông mẹ (479,6).
- PH-14 Hero/driver nói biên do giá API, "API ~80-90%": không có chuỗi giá hay tỷ lệ trong repo; biên gộp thực 33,1% (Q3/2026).

P2
- PH-15 P/B x10 trên trục P/E; PH-16 heatmap bão hòa 40%, tooltip không cờ nền; PH-17 thầu dừng 2026-10-02, lịch ghi "hằng tuần"; PH-18 giới hạn mẫu rổ giá, thẻ đánh giá ngành rỗng; PH-19 hardcode Long Châu và chart lặp.

Sửa tự động an toàn (auto_fixable): PH-01, 02, 05, 06, 14, 17 (chỉ chữ/nhãn, dữ liệu đã có trong repo, không đụng chart).

## Ứng viên tinh gọn (chỉ chữ/bảng)
duoc-02 (lặp số, lỗi thời), duoc-05 (số lặp duoc-s-50x), duoc-60 (lặp duoc-fin-pnl), thẻ chủ đề cũ ẩn trong DOM.

## Scorecard trước (48/100)
- Nhất quán dữ liệu 8/20: IIP, nhập API, BHYT, P/E, LNST lệch giữa tab/file.
- Logic kinh tế 12/20: momentum đúng cơ chế giá bị quản lý; nhãn leading, CPI proxy, text lỗi thời kéo điểm xuống.
- Insight đầu tư 11/20: chuỗi ETC/OTC/BHYT/TNH đầy đủ; thiếu giá API, định giá gắn chu kỳ.
- Tích hợp Bức tranh x Chu kỳ 7/20: không link, 5/6 chỉ báo truy được thủ công.
- Quant 5/10: kiểm định trung thực nhưng mẫu nhỏ, tổng bị một mã chi phối.
- Viz 3/5; Cross-tab 2/5.

## Review list (chưa hiểu giá trị, giữ nguyên)
TNH 12 chart (duoc-c-143..14h); duoc-s-507/508/509/511/514/520; duoc-fin-* công thức; policy module 1.2/3.2/2.1; phạm vi nhóm Hải quan "nguyên phụ liệu" (33,9 triệu USD/tháng); thẻ sector-assessment rỗng; Explorer thầu; cách dựng chỉ số liên hoàn IIP.
