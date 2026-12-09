# Chu kỳ ngành Hàng không (aviation) — nghiên cứu + dữ liệu (10/12/2026)

## Chuỗi kinh tế
Cầu (GDP/thu nhập, du lịch, khách quốc tế, FDI/công tác) -> Volume (HK, HK.km; load factor) x Yield/ASP (giá vé, mix quốc tế/nội địa, hàng hóa) -> Chi phí (nhiên liệu ~25-35% theo USD/Jet A1, thuê/khấu hao tàu bay & lãi vay USD, phí sân bay) -> Biên (đòn bẩy hoạt động cao: tổng chi phí cố định lớn) -> LNST (rất nhạy: +/-5% doanh thu hoặc +/-20% giá dầu làm đảo lợi nhuận; HVN còn gánh lỗ/lãi tỷ giá do nợ USD) -> Dòng tiền -> Cổ phiếu (giá đi trước LN 2-3 quý, phản ứng mạnh với giá dầu, tỷ giá, tin mở đường bay/Long Thanh).
Ai trả tiền: hành khách (nội địa nhạy thu nhập/du lịch; quốc tế nhạy khách đến + mùa lịch bay), chủ hàng (cargo). Cung bị chặn bởi đội tàu bay (thiếu tàu bay/động cơ Pratt toàn cầu) và slot/cảng, nên cung khó phản ứng nhanh -> giá vé do cung hạn chế hỗ trợ yield.
Phân biệt: chu kỳ kinh doanh (traffic) vs chu kỳ lợi nhuận (nhiên liệu, tỷ giá, giá vé) vs giá cổ phiếu (kỳ vọng, đi trước).

## Chỉ báo (data/raw/cycle/aviation/series/*.json)
| id | vai trò | chiều | trễ | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| air_pax | coincident | + | ~6 ngày (NSO) | NSO | 2018-02..2026-11, n=101 | actual |
| air_paxkm | coincident (đề xuất op) | + | 6 | NSO | 2018-01..2026-11, n=104 | actual |
| air_freight | coincident | + | 6 | NSO | 2018-05..2026-11, n=93, nhiều lỗ | partial |
| visitors_air | leading | + | 6 | NSO | 2018-01..2026-11, n=106 | actual |
| visitors_total | leading | + | 6 | NSO | 2018-01..2026-11 | actual |
| jetfuel_usgc | leading (chi phí) | - | ~3 | EIA | 2015-01..2026-11, n=143 | proxy (Gulf Coast, không phải giá hãng VN mua) |
| brent | leading (chi phí) | - | ~3 | FRED/EIA | 2015-01..2026-11, n=143 | actual |
| usdvnd_sbv | leading (chi phí tài chính) | - | 1 | NHNN | chỉ 2025-01..2026-11, n=23 | partial |
| airline_revenue / airline_npat_parent | lagging (xác nhận) | + | 30-45 | BCTC HVN+VJC | 2018Q1..2026Q3 | actual (composite, formula trong file) |
| npat_hvn/vjc/acv | lagging | + | 30-45 | BCTC | 2018Q1..2026Q3 | actual |
Chuẩn hóa/QC (đã ghi trong từng file, trường "qc"): NSO đổi đơn vị nghìn->lượt ở visitors_air (trước 2019-04) và tourists (trước 2019-06) -> đã nhân 1000; bỏ điểm lỗi nguồn air_pax 2018-01/2018-12/2019-01/2020-02, air_paxkm 2020-02, air_freight 2020-02/2021-01. Nghi vấn chưa loại: air_pax 2022-09 = 2022-10 = 4024 (trùng giá trị, cần kiểm lại với biểu NSO gốc).

## Đề xuất cấu hình
- Mode: `cycle` (lợi nhuận hãng bay rất chu kỳ: Covid, sốc dầu 2022, 2026 dầu ~95-99 USD). Traffic có xu hướng cấu trúc tăng nên dùng YoY 3 tháng và so sánh với đỉnh 2019; COVID (2020-2022) làm méo pha, cần ghi chú/loại khỏi backtest hoặc đánh dấu regime.
- op (điều khiển pha): air_paxkm (hoặc air_pax) yoy3m -> g; d = đổi hướng g. Lý do: phủ đầy 2018+ , độc lập khỏi giá, ít lỗ hổng. Lớp dẫn dắt: visitors_air yoy (quốc tế), jetfuel/brent yoy (nghịch) để cảnh báo biên; xác nhận: airline_npat_parent.
- Độ trễ kiểm định gợi ý: dầu -> LNST 1-2 quý (tồn kho nhiên liệu/hedge ngắn), khách quốc tế -> doanh thu 0-1 quý.
- Phân ngành: KHÔNG tách (data/aviation-financials.json: airline HVN,VJC =2; airport ACV =1; cargo SCS,NCT =2; service SGN,AST,SAS =3; mỗi nhóm <3 trừ service). Dùng 1 view toàn ngành 8 mã, ticker_group để gắn nhãn; có thể view "Hãng bay" HVN+VJC chỉ để xem, không backtest riêng (n quá nhỏ).

## Lỗ hổng/blocker
- Không có load factor, yield, doanh thu/ghế-km, đội tàu bay theo tháng dạng chuỗi (chỉ năm/điểm trong obs: caa_*, dom_share, fleet_operating_shs). CAA theo hãng (caa_flights/otp/cancel) chỉ 6 tháng T3..T9/2026.
- Chưa có số khách theo hãng HVN/VJC theo tháng (công bố ở bản tin công ty, chưa thu).
- Tỷ giá USD/VND dài hạn (2015+) chưa có nguồn công khai tải được (FRED không có VND); hiện chỉ 2025+.
- Jet A1 Singapore (chuẩn châu Á) chưa có chuỗi lịch sử; IATA fuel monitor chỉ có điểm tuần 20/11/2026 (global 154,76 USD/bbl).
- Lợi nhuận quý HVN/VJC có khoản bất thường (lãi tỷ giá, thanh lý, bán lại tàu bay) -> dùng thêm doanh thu và LN trước thuế khi xác nhận.
- Hedge nhiên liệu và đội tàu không có chuỗi.

## Câu hỏi phương pháp
1. Loại hay đánh dấu 2020-02..2022-03 trong backtest pha (n chu kỳ độc lập chỉ ~1,5 sau 2022)? 2. Dùng air_paxkm hay air_pax cho op (paxkm nhạy quốc tế nhưng gồm cả hãng ngoài?). 3. Có nên đặt jet fuel làm chỉ báo "biên" (không điều khiển pha) thay vì tham gia g? 4. Có đủ bằng chứng backtest (có thể chỉ "insufficient" do n nhỏ).

## Quyết định (agent cấu hình, 10/12/2026)
- Mode `cycle`; op = air_paxkm (HK.km NSO) YoY 3 tháng, lag 1, confirm 3, band_g 5%, band_d 2%. Một view `all` (8 mã, NCT hợp nhất vào HVN nên 7 mã trong tổng hợp BCTC): không tách phân ngành vì hãng bay chỉ 2 mã, cảng 1.
- 7 chỉ báo: air_paxkm, air_pax, visitors_air, air_freight (partial), jetfuel_usgc (proxy), brent, usdvnd_sbv (23 tháng, chỉ để xem). Nhiên liệu/Brent chỉ kiểm định với LNST và biên gộp, tỷ giá với LNST. Nhãn leading/coincident là giả thuyết; verdict do builder quyết.
- Covid: 2020-02..2022-03 (cờ "Covid-19") và 2022-04..2023-03 (cờ "Hậu Covid", nền thấp) gắn `rows[].flag` và `CONFIG.regime_flags` (exclude_from_backtest/validation = true). Builder và research hiện CHƯA đọc cờ này: cần điều phối viên bổ sung để loại khỏi kiểm định/backtest.
- air_pax 2022-09 = 4.023,5385 và 2022-10 = 4.024,2525 trong data/aviation-data.json (nguồn NSO): hai số khác nhau, chỉ trùng khi làm tròn; không phải điểm lặp, giữ nguyên.
- Kiểm tra phụ ngoài builder (loại quý 2020Q1-2023Q1): lượng khách -> doanh thu chỉ r 0,23-0,30; nhiên liệu phản lực -> biên gộp r -0,76 (n 18); cặp với LNST n 12-14 quý: chưa đủ bằng chứng. Verdict "supported" toàn mẫu của lượng khách -> doanh thu là do Covid.
