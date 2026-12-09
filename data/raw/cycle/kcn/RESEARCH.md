# BĐS khu công nghiệp (kcn) - nghiên cứu chu kỳ và dữ liệu (10/12/2026)

## Chuỗi kinh tế
FDI đăng ký (cam kết) -> thuê đất/MOU tại KCN (hấp thụ ròng, ha) -> nhà đầu tư giải ngân, nhập máy móc, xây nhà máy (FDI thực hiện, nhập khẩu máy móc) -> bàn giao đất, ký hợp đồng chính thức -> doanh thu ghi nhận một lần theo diện tích bàn giao (lumpy, tiền thuê trả trước 1 lần) -> lợi nhuận (biên gộp 50-70% với đất đã giải phóng; lãi vay, chi phí hạ tầng) -> dòng tiền (tiền thu trước, người mua trả cho 50 năm) -> giá cổ phiếu (hướng vào quỹ đất, giá thuê, kỳ vọng FDI, thuế quan Mỹ, lãi suất). Người trả tiền: doanh nghiệp FDI/sản xuất (Hàn, Nhật, Trung Quốc, Đài Loan, Singapore). Sản lượng = ha bàn giao; giá = giá thuê chào (USD/m2/chu kỳ); chi phí = đền bù, san lấp, hạ tầng (thay đổi chậm theo tỉnh); công suất = quỹ đất sạch còn lại (supply-constrained, giá thuê đi lên). Biến đổi TRƯỚC doanh thu: FDI đăng ký (6-18 tháng), MOU/hấp thụ ròng (0-4 quý), nhập khẩu máy móc khối FDI (đồng thời tới 2 quý); trước giá cổ phiếu: FDI đăng ký và kỳ vọng thuế quan/chính sách. Phân biệt: chu kỳ kinh doanh (FDI, hấp thụ), chu kỳ lợi nhuận (bàn giao lumpy, pha 2-3 quý lệch), chu kỳ giá cổ phiếu (định giá theo NAV, trước 1-2 năm).

## Chuỗi đã thu (data/raw/cycle/kcn/series/<id>.json, 12 file)
| id | vai trò / chiều | độ trễ | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|
| fdi_registered_m | leading +1; dùng TTM yoy | 6 ngày | GSO/MOF qua WiData 76952 | 2015-01..2026-11 (143) | actual |
| fdi_realized_m | leading +1; yoy3m | 6 ngày | GSO qua WiData 76951 | 2015-01..2026-11 | actual |
| fdi_mach_import_fdi_m | leading +1; yoy3m | 15 ngày | Hải quan qua WiData 282905 | 2015-01..2026-10 | actual |
| fdi_mach_import_m | leading +1 (toàn nền KT) | 15 ngày | Hải quan WiData 92751 | 2015-01..2026-11 | actual |
| pmi_mfg_m | coincident +1; level | 1 ngày | S&P Global WiData 81621 | 2015-07..2026-11 | actual |
| iip_mfg_yoy_m | coincident +1 | 6 ngày | NSO (nso-monthly.json) | 2019-01..2026-11 | actual |
| kcn_absorption_north_q / _south_q | coincident +1; TTM yoy | 35 ngày | CBRE Tier-1 qua Vietcap 03/11/2026 | 2022Q1..2026Q3 (19) | actual (đọc từ biểu đồ, bỏ MOU) |
| kcn_occupancy_north_q / _south_q | coincident +1 | 30 ngày | C&W (kcn-market.json) | 2024Q4..2026Q3 (8) | partial, địa giới đổi từ 2025Q3 |
| kcn_rent_north_q / _south_q | lagging +1 | 30 ngày | C&W | 2024Q4..2026Q2 (7) | partial |
Lưu ý: fdi_registered_m 2026 có biến động lớn (9,2-9,8 tỷ USD tháng 3, 6, 9) do dự án siêu lớn tại TP.HCM; số tháng mới nhất có thể được điều chỉnh. Số vốn cấp mới 76953 chỉ lấy tới 2026-09, chưa ghi file.

## Đề xuất chỉ báo điều khiển pha (op)
Hai lớp, vì doanh thu KCN lumpy theo bàn giao nên không dùng doanh thu làm chuỗi vận hành:
1. Chuỗi vận hành tháng/quý: tổng hợp (z-score) của FDI thực hiện yoy3m + nhập khẩu máy móc khối FDI yoy3m (cả hai tháng, đủ 2015+). Vai trò dẫn dắt: FDI đăng ký TTM yoy (không vào op, làm chỉ báo dẫn dắt hiển thị).
2. Xác nhận quý: hấp thụ ròng CBRE TTM (Bắc+Nam, từ 2022Q1, chỉ 19 quý nên chỉ dùng xác nhận, không ép pha trước 2023).
Lý do: hấp thụ là chỉ báo ngành tốt nhất nhưng ngắn; FDI thực hiện/nhập máy móc dài và công bố nhanh.

## Kiểm tra sơ bộ (thăm dò, không dùng làm số hiển thị)
Doanh thu TTM yoy của 8 mã KCN thuần (KBC IDC SZC SIP LHG NTC D2D TIP), 2019Q1-2026Q3, so FDI đăng ký TTM yoy trễ k quý: r = 0,50 (k=5, n=19), 0,42 (k=6), ngoài ra yếu/âm (|r|<0,2 ở k=0-3). Nhập khẩu máy móc FDI cùng kỳ r = 0,28 (k=0) nhưng âm ở k=4-7: có thể là hiệu ứng thời kỳ COVID, cần HAC và kiểm định chồng lấn. Mẫu ngắn, chồng lấn: verdict dự kiến "weak/insufficient" ngoại trừ FDI đăng ký (cần kiểm định chính thức).

## Phân ngành và mã (data/kcn-financials.json, đã kiểm)
Mã thật: KBC (north, hỗn hợp có đô thị), IDC, SZC, SIP, LHG, NTC, D2D, TIP (south) ; BCM, VGC (đa ngành). Chỉ miền Nam có 6 mã (>=3); miền Bắc chỉ 1 mã (KBC) -> không đủ để tách Bắc/Nam (một nhóm). Khuyến nghị: một view "KCN thuần" (KBC IDC SZC SIP LHG NTC D2D TIP) cộng view đa ngành (BCM, VGC: 2 mã, chỉ tham khảo). Mã ngoài danh sách: PHR (KCN cao su, mã BĐS trong ngành Cao su), GVR, SNZ, ITA (không có trong kcn-financials; cần kiểm trước khi thêm).

## Mode
`cycle` (không phải momentum): có pha rõ (giả thuyết cần kiểm chứng: 2022-23 chậm lại khi tín dụng thắt chặt, 2024-26 phục hồi theo FDI), nhưng pha chỉ ổn định ở quý/năm. Rủi ro: doanh thu lumpy nên cần pha tính trên TTM hoặc 4 quý.

## Lỗ hổng dữ liệu và blocker
- Hấp thụ CBRE chỉ từ 2022Q1 (số 2020-21 không tìm được; rent-raw ghi not_found), chưa có chuỗi diện tích cho thuê theo quý từng doanh nghiệp (lease-history chỉ theo năm 2023-2025).
- Giá thuê và tỷ lệ lấp đầy C&W chỉ 7-8 quý và đứt địa giới 2025Q3: không dùng làm chỉ báo điều khiển; chưa có chuỗi dài từ Savills/JLL công khai.
- FDI đăng ký/thực hiện theo tỉnh KCN (BN, HP, ĐN, BD, LA, BR-VT) chưa có chuỗi tháng; địa giới đổi 7/2025. Bàn giao thực tế theo quý chỉ có qua BCTC.
- Tín dụng ngành BĐS/công nghiệp (Wi bảng 19) chỉ 15 tháng, chưa có đủ lịch sử.
- Wi capture lưu vào .inbox của repo chính, không phải worktree (hook chạy ở repo chính); file series đã chép chuẩn hóa.

## Câu hỏi phương pháp
1. Doanh thu KCN theo quý lumpy: nên backtest theo TTM hay dùng quý tăng thêm so với trung bình 4 quý?
2. Có tách KBC (đô thị + KCN) khỏi nhóm không?
3. Lag của FDI đăng ký tới doanh thu (5-6 quý) có đủ độ tin cậy từ n=19 quan sát chồng lấn?

## Quyết định (10/12/2026, agent cấu hình)
- Chế độ `cycle`. Chuỗi điều khiển pha (op) = trung bình nhân của FDI thực hiện và nhập khẩu máy móc khối FDI (triệu USD/tháng, 2015-01..2026-10), tăng trưởng 3 tháng so cùng kỳ. Lý do không dùng z-score gộp làm op: z-score có thể âm và builder tính tăng trưởng trên mức; trung bình nhân bất biến theo thang đo nên tương đương trung bình có trọng số bằng nhau của log hai chuỗi. Bản z-score gộp (cuốn chiếu 36 tháng, chỉ dữ liệu đến t) có riêng ở chỉ báo `fdi_activity_z`.
- Tham số pha: gia tốc so với 3 tháng trước (lag 3), xác nhận 4 tháng, band_g 3%, band_d 5 điểm %. Lag 1 và xác nhận 3 tháng cho 13 tín hiệu có đảo chiều giả khi tăng trưởng vẫn +26%.
- BCTC thay bằng TTM 4 quý (doanh thu, lợi nhuận gộp, LNST cổ đông mẹ) trước khi tính YoY, pha tài chính và kiểm định (n = 24 quý, 2020Q4..2026Q3). Chồng lấn 3/4 mẫu: HAC lag 2 của builder có thể đánh giá thấp sai số.
- Chỉ báo (7): FDI đăng ký tổng 12 tháng (giả thuyết dẫn 5-6 quý, lag thử 0-18 tháng), FDI thực hiện, nhập khẩu máy móc khối FDI (đồng pha hoặc trễ, không gắn nhãn dẫn), z-score gộp, IIP chế biến chế tạo, PMI, hấp thụ CBRE Bắc+Nam tổng 4 quý (chỉ có 12 quý tăng trưởng nên chưa đủ n). Giá thuê và tỷ lệ lấp đầy C&W (7-8 quý, đứt địa giới 2025Q3) không dùng.
- Phân ngành: view `all` = KCN thuần 8 mã (KBC IDC SZC SIP LHG NTC D2D TIP); view `ref` = BCM, VGC chỉ tham khảo (no_phase). Không tách Bắc/Nam vì miền Bắc chỉ có KBC. Loại SNZ, SZL, TID (công ty mẹ của SZC, D2D, TIP: trùng lặp), PHR, GVR, DPR (ngành Cao su). ITA, SZG (từ 2021), HPI, IDV, DTD có trong data/raw/public/fs_kcn_explorer_vndirect.json nhưng chưa thêm: nhỏ, ngắn hoặc thuộc nhóm xây lắp.
- Ngoại lệ: cờ Covid 2020-04, 2021-07..09 trên chuỗi FDI thực hiện/nhập máy móc và op; cờ dự án siêu lớn 2026-03/06/09 trên FDI đăng ký; không xóa hay nội suy số.
- Kết quả kiểm định chính thức: mọi cặp đủ n (24 quý) là `weak` do p hiệu chỉnh Holm sau khi nhân số lag thử; FDI đăng ký dẫn doanh thu ở lag 17 tháng với r = 0,41 nhưng p_adj = 1,0, tức giả thuyết 5-6 quý chưa được chứng minh. Hấp thụ CBRE `insufficient`.
