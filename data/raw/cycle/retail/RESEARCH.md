# Bán lẻ — nghiên cứu chu kỳ và dữ liệu (scout 10/12/2026)

## Chuỗi kinh tế
Thu nhập + việc làm + tín dụng/lãi suất + lạm phát (+ khách quốc tế, giá vàng) -> sức mua hộ gia đình -> volume (lượt mua, same-store sales) + ASP/mix (điện thoại cao cấp, vàng) -> biên gộp (giá nhập, khuyến mãi, mix dịch vụ-nhà thuốc-thực phẩm) -> LNST (chi phí thuê mặt bằng/nhân sự cố định, đòn bẩy hoạt động, đóng/mở cửa hàng, lãi vay vốn lưu động) -> dòng tiền (tồn kho, phải trả nhà cung cấp, capex mở chuỗi) -> cổ phiếu.
Ai trả tiền: hộ gia đình (đa số bằng thu nhập, một phần trả góp). Bán lẻ ít chu kỳ hơn công nghiệp: cầu cơ bản (thực phẩm, thuốc) ổn định; chu kỳ rõ ở hàng lâu bền (điện máy, điện thoại: chu kỳ thay thế 2-4 năm, tín dụng, khuyến mãi) và hàng xa xỉ/vàng. Doanh thu của chuỗi niêm yết do TĂNG THỊ PHẦN và MỞ CỬA HÀNG (Long Châu, Bách Hóa Xanh, WinMart, TopZone) chi phối nhiều hơn tăng trưởng tổng mức bán lẻ. Thực nghiệm (xem dưới) tương quan doanh thu quý nhóm niêm yết với tổng bán lẻ NSO rất yếu.
Biến đổi trước doanh thu: tín dụng/lãi suất (1-3 tháng, với hàng lâu bền), khuyến mãi/chính sách (giảm VAT, hỗ trợ), lạm phát (làm giảm sức mua thực), giá vàng (trang sức). Cổ phiếu thường đi trước lợi nhuận theo kỳ vọng mở rộng chuỗi, thị phần và biên (re-rating khi biên mảng mới cải thiện). Chu kỳ kinh doanh (tổng cầu) khác chu kỳ lợi nhuận (biên, mở cửa hàng, một lần, vàng miếng PNJ) khác chu kỳ giá cổ phiếu (P/E của MWG, FRT).

## Chỉ báo đề xuất (data/raw/cycle/retail/series/<id>.json)
| id | vai trò / chiều | độ trễ | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|
| retail_goods | coincident, +, yoy3m, ĐỀ XUẤT op | 6 ngày | NSO qua WiData | 2015-04..2026-11 (140 tháng) | actual |
| retail_total | coincident, +, yoy3m | 6 ngày | NSO qua WiData | 2015-04..2026-11 | actual |
| retail_goods_real_yoy | coincident, +, level (composite = yoy hàng hóa trừ CPI yoy) | 6 ngày | tính toán | 2016-04..2026-11 | proxy (xấp xỉ) |
| credit_yoy | leading, +, level | ~20 ngày | NHNN qua WiData | 2015-01..2026-08 | actual |
| deposit_rate_12m | leading, - (copy từ ngành ô tô) | ~5 ngày | WiData bảng 42 | 2024-06..2026-11 | proxy, quá ngắn |
| household_deposits_yoy | leading, - (cần kiểm định) | ~20 ngày | NHNN qua WiData | 2015-01..2026-08 | actual |
| cpi_yoy | lagging, - | 6 ngày | NSO | 2015-04..2026-11 | actual |
| income_per_worker | lagging, + (yoy) | ~10 ngày | NSO | 2020Q1..2026Q3 (27 quý) | partial |
| intl_tourists | coincident, + (yoy3m, cho trang sức/khu du lịch) | 6 ngày | NSO | 2018-01..2026-11 (thiếu T3 mỗi năm) | partial |
| gold_ring_price | leading, - (chỉ PNJ) | 0 | WiData | 2024-01..2026-12 | partial, quá ngắn |
| fin_all7_*/fin_core5_* (revenue, npat, gross_margin) | xác nhận lợi nhuận quý | 45 ngày | BCTC hợp nhất VNDirect | 2019Q1..2026Q3 (31 quý) | actual |
Tất cả có `known` theo lịch công bố bảo thủ. Dữ liệu nội bộ của Wi không có số cửa hàng/same-store sales dạng chuỗi (chỉ có `data/retail/manual.json`, rời rạc theo báo cáo thường niên, không đủ làm chỉ báo).

## Kiểm tra sơ bộ (không phải kiểm định chính thức; n nhỏ, nhiễu Covid)
- Tương quan yoy doanh thu quý nhóm core5 với trung bình yoy 3 tháng của retail_goods cùng kỳ: 0,23 (n=27); lệch 3 tháng: -0,37; nhóm all7: 0,07. Tức chỉ báo vĩ mô KHÔNG giải thích được doanh thu chuỗi niêm yết trên mẫu 2019-2026.
- credit_yoy (dẫn 0-3 tháng) so doanh thu quý core5: 0,49 / 0,37 (n=26-27): tín hiệu dẫn khả dĩ nhưng cùng chiều cycle chung 2020-2022; cần kiểm định HAC.
- Doanh thu core5 yoy: 2025Q3 +16%, 2025Q4 +27%, 2026Q1 +40%, 2026Q2 +30%, 2026Q3 +29%; biên gộp ổn định 17-18% suốt 2024-2026; LNST core5 hồi phục mạnh từ 2025Q3 (nền thấp). Tăng trưởng cấu trúc (mở chuỗi, thị phần) lấn át chu kỳ.

## Chỉ báo điều khiển pha (op) đề xuất
retail_goods (yoy3m): gần nhất với doanh thu hàng hóa của chuỗi, đủ 140 tháng, không gap, một vintage; retail_total gộp cả dịch vụ không thuộc doanh nghiệp niêm yết. Gợi ý bổ sung bộ lọc thực (retail_goods_real_yoy) để tách giá khỏi lượng.

## Mode và phân ngành
Đề xuất `momentum` (hoặc cycle nhẹ với op=retail_goods nếu người dùng muốn giữ 4 pha): lý do: tương quan thấp ở trên, nhóm niêm yết tăng trưởng cấu trúc, mẫu tương đối ngắn, chỉ có một chu kỳ lớn (Covid 2020-2022). Không phân ngành: mã trong data/retail-financials.json chỉ có 7: chuỗi hiện đại MWG, FRT (2); phân phối thiết bị công nghệ DGW, PET (2); trang sức PNJ (1); hàng tiêu dùng nhanh MSN, KDC (2). Không nhóm nào >= 3 mã -> một view duy nhất (all7, hoặc core5 để bỏ MSN/KDC vì hỗn hợp: MSN gồm nguyên liệu công nghệ cao và thịt, FRT gồm Long Châu). FRT và MSN đều `mixed` trong file nguồn. Thanh khoản rổ: MWG, FRT, PNJ, MSN tốt; DGW, PET, KDC cần kiểm tra bộ lọc >= 1 tỷ GTGD.

## Lỗ hổng / blocker
- Wi macro cắt ở 2015-04 do limit 140 (có thể kéo dài nếu cần, chưa cần).
- Không có số cửa hàng, same-store sales, tín dụng tiêu dùng riêng, lãi suất cho vay tiêu dùng, niềm tin tiêu dùng, doanh thu điện máy/dược/thực phẩm theo ngành hàng (NSO chỉ có phân nhóm hàng trong biểu chi tiết, chưa trích).
- credit_yoy và household_deposits_yoy dừng ở 2026-08 (Wi chưa cập nhật tới T10/T11); deposit_rate_12m chỉ 2024-06 trở đi; gold_ring_price từ 2024-01; income_per_worker từ 2020Q1.
- Bài học vintage: nso-monthly.json trong repo (lần công bố đầu từng tháng) cho yoy lệch tới ±10 điểm so với chuỗi Wi nhất quán (vd 2024-04: 1,7% so 10,0%); KHÔNG dùng để tính yoy. Đã dùng chuỗi Wi; retail_total tháng 11/2026 trùng NSO (718.011 tỷ).

## Câu hỏi phương pháp
1. Chấp nhận mode `momentum` (không ép 4 pha) cho ngành này? 2. Gộp tháng 1-2 theo Tết (hướng dẫn Wi) hay chỉ dùng yoy3m? 3. Giá trị `known` cho NSO: NSO công bố T11 vào ngày 02/12 (sớm hơn mốc +6 ngày dùng ở đây) — giữ bảo thủ. 4. Mẫu NPAT PNJ âm 2026Q3 (-257 tỷ) cần kiểm tra BCTC trước khi đưa vào composite.

## Quyết định (agent cấu hình, 10/12/2026)
- Mode `momentum`: một chu kỳ lớn duy nhất (Covid 2020-2022) trong mẫu; doanh thu chuỗi niêm yết do mở cửa hàng/thị phần; tương quan yếu với bán lẻ NSO. Không ép 4 pha.
- op = `retail_goods` (yoy 3 tháng, danh nghĩa, 140 tháng, một vintage Wi); không dùng `data/raw/public/nso-monthly.json` để tính yoy (trộn vintage). Gắn cờ Tết và Covid, không xóa số.
- View duy nhất `all` = core5 (MWG, FRT, DGW, PET, PNJ): chuỗi bán lẻ/phân phối hàng hóa khớp với op. MSN, KDC (nhà sản xuất; MSN gồm nguyên liệu công nghệ cao, thịt) bị loại khỏi view; chọn theo logic kinh tế, không theo tương quan. FRT hỗn hợp (Long Châu) giữ nguyên, ghi chú.
- Chỉ báo (6): retail_goods, retail_goods_real_yoy (proxy, có công thức), credit_yoy (dẫn, +), household_deposits_yoy (dẫn, - giả thuyết), cpi_yoy (nền, hai chiều), intl_tourists (cầu khách quốc tế, partial). Nhãn vai trò chỉ là giả thuyết; lag và verdict do builder quyết. Loại: retail_total (trùng op), deposit_rate_12m (30 tháng), gold_ring_price (36 tháng), income_per_worker (quý, 27 quý): quá ngắn/khác tần suất.
- PNJ LNST âm 2026Q2-Q3 đã kiểm: khớp dự phòng vàng miếng đã bán (bài báo 09/2026, kế hoạch 2026 LNST âm 6.271 tỷ; doanh thu, giá vốn, thuế nhất quán trong data/retail-financials.json); là khoản thật, giữ nguyên.
- Validation (n = 26-27 quý): toàn bộ `weak`, không cặp nào `supported`: chỉ báo vĩ mô không giải thích được doanh thu/LNST chuỗi niêm yết (đúng giả thuyết của scout).
