# Audit nghiên cứu: Bia (Bia/), khóa chu kỳ `beer`

Chế độ chỉ đọc, 11/12/2026. Chi tiết: `Bia.audit.json` (48 nhóm chart/thẻ, 12 bảng, 8 khối chữ, 9 ánh xạ chỉ báo, 18 finding). Phân tích tĩnh, chưa render (chạy máy chủ cục bộ bị từ chối).

## Cấu trúc trang
- mt1 Tổng quan: map (bia-01), model (bia-o1/o2, bia-05), thesis (bia-02, Đánh giá ngành trống).
- mt2 Bức tranh: all (bia-10..13), input (bia-i01..i11), channel (bia-70..76), market (bia-m01..m09), share (bia-77..84), firm (bia-20), policy (Policy Monitor).
- mt14 Tài chính ngành: sector (22 thẻ bia-fin-*), listed (bia-06, so sánh, bia-60, bia-03), valuation (lịch sử, peer, backtest, consensus).
- mt7 Chủ đề nóng (7 chủ đề, 24 sự kiện); mt15 Chu kỳ (mode momentum, 1 view SAB+BHN, 7 chỉ báo).

## Driver map (rút gọn)
Thu nhập/du lịch -> sản lượng (bia-10, IIP) -> giá bán (CPI proxy) -> giá vốn (malt, nhôm, tỷ giá: bia-i01..i06) -> biên gộp (bia-20) -> LNST (bia-06) -> P/E (bia-03, SAB 85% vốn hóa).
- Khoảng trống: giá bán/ASP, tồn kho kênh, công suất; không có chart đặt chỉ số giá đầu vào cạnh biên gộp (mã compQ/corr còn trong beer-input.js:60-63 nhưng không có chart).

## Truy xuất chỉ báo Chu kỳ -> chart gốc (trọng tâm)
| Chỉ báo | Chart gốc | Khớp số | Bằng chứng / hạn chế |
|---|---|---|---|
| beer_output (op) | bia-10, mt2/all | Khớp 0 chênh (2026-11 = 486,8367) | corr quý với doanh thu 0,785 (n 27) -> 0,35 (n 15, từ 2023); không có trong validation |
| tourists | bia-13, mt2/all | LỆCH đơn vị 16 tháng 2018-01..2019-05 (RP 1,43 triệu vs cycle 1.430.242 lượt) | revenue corr 0,545, weak |
| retail_total | KHÔNG có chart | Khớp 106/106 với dữ liệu nạp trong trang | supported cho npat nhưng không bền |
| iip_bev | bia-11 | Khớp (2026-11 = 23,33) | r 0,845/0,741, supported, bền; gồm nước ngọt |
| cpi_bev | bia-12 | Khớp (2026-11 = 4,3044) | weak; gm_chg dấu ngược |
| input_barley | bia-i01/i02 | Khớp 106/106 | gm_chg r -0,26 lag 0 weak; Canada feed-barley |
| input_aluminum | bia-i05 | Khớp | gm_chg r -0,16 weak; chart có thêm chuỗi VND |
| usdvnd | bia-i06 | Khớp 107/107 | dấu ngược 3/6 mục |
- Không chỉ báo nào có `source_chart_id`; tab Chu kỳ không link sang chart gốc.
- Composite SAB+BHN (DT/biên/LNST) không có chart; chart bia-20/bia-06 là từng mã, nguồn khác (Stock Analysis).

## Phát hiện chính (P0 = 1, P1 = 11, P2 = 6)
- **F02 P0** VAT: news.json, thẻ bia-t1 coi "hết giảm 2% VAT 31/12/2026" là catalyst của bia, trong khi exposure.json:63-110 và tax_scenario.json ghi bia (chịu TTĐB) không thuộc diện giảm.
- **F04 P1** LNST Q4 lệch 9-13% giữa company-quarterly (bia-06/20) và beer-financials (cycle, P/E): SAB Q4/2025 931,36 vs 1.062,39; BHN Q4/2021 -37,7 vs +9,7.
- **F03 P1** Ô "9T/2026 SAB 3.761 tỷ" là LNST gồm CĐ không kiểm soát (+8,9%); cổ đông mẹ là 3.584 (+6,6%, 72,6% kế hoạch); số cứng.
- **F05 P1** Sản lượng năm 2022 = 4.765 (production.json) vs 5.055 (cộng tháng), YoY 2023 -4,9% vs -10,4%.
- **F01 P1** Khách quốc tế 2018-01..2019-05 sai bậc x1000 trong retail-public-data; bia-13 hiển thị ~0, YoY 2019-06 ~ +100.000%.
- **F06 P1** "Đồng pha, 0,79" do Covid chi phối; không có mẫu ngoài Covid.
- **F08/F09 P1** Khẳng định "giá vốn trễ 2-3 quý", "CPI đồ uống chuyển được thuế", "giá lúa mạch Úc" (chuỗi là Canada) trái hoặc thiếu bằng chứng.
- **F10 P1** "P/E rổ bia" là SAB, chuỗi từ 2024 (dữ liệu daily có từ 2018); thiếu median 5 năm 17,5.
- **F07/F13 P1** Chu kỳ không liên kết chart gốc; thiếu overlay chi phí đầu vào - biên gộp.
- **F11 P1** bia-20/bia-06 chỉ vẽ 12 quý dù có 23-31 quý.
- P2: link #rf-q-sintax gãy, chart chết (chSinTax, beerTimeline), assessment/catalyst trống, không có forward P/E, Q3/2026 LN giảm không nêu ở thẻ chủ đề.

## Ứng viên tinh gọn (chữ/bảng, không chart)
Insight lặp số ở chBIRaw/Alu/Fx; facts của beerThesis; câu "Kiểm tiếp quý I/2027" lặp; bia-t1 trùng topic sintax; chBeerPlan lặp bảng so sánh.

## Scorecard trước: 54/100
- Dữ liệu nhất quán 10/20: chuỗi khớp tuyệt đối, nhưng đơn vị tourists, sản lượng năm/tháng, LNST Q4, VAT.
- Logic kinh tế 13/20: config trung thực (no_phase, hướng chi phí riêng); insight nhân quả thiếu bằng chứng.
- Insight đầu tư 11/20: giàu kênh/thị phần/thuế; thiếu ASP, tồn kho, forward P/E, catalyst.
- Tích hợp Bức tranh x Chu kỳ 8/20: số khớp nhưng không có liên kết, retail_total không chart.
- Quant 6/10: phương pháp tốt, n nhỏ và Covid. Viz 3/5. Liên tab 3/5.

## Cần xem (giữ nguyên)
bia-01, bia-91 (SAB phân khúc 97/3), peer-valuation/financial-comparison/bia-fin-* (chưa đọc công thức), Policy Monitor 62 thông số, nguồn Euromonitor qua scribd, kế hoạch BHN 234,4 tỷ, số đợt tăng giá SAB.
