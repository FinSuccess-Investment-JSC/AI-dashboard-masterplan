# Đường: nghiên cứu chu kỳ và dữ liệu (10/12/2026)

## Chuỗi kinh tế
Người trồng mía (giá mía thu mua theo niên vụ T10-T4) -> nhà máy ép/luyện -> đường bán cho khách công nghiệp (nước giải khát, bánh kẹo, sữa) và bán lẻ/đại lý. Cầu nội địa ổn định, ít co giãn (~1,9-2,0 triệu tấn/năm, mía nội địa ~1,0-1,2 triệu tấn; phần còn lại nhập khẩu, thuế ATIGA 5% + thuế CBPG/CTC với đường Thái Lan đến 15/06/2031) -> sản lượng gần như cố định theo diện tích mía; biến động chủ yếu là GIÁ BÁN (ASP) và CHI PHÍ MÍA (giá thu mua, chốt đầu vụ).
Chuỗi: giá đường thế giới (ICE#11: Brazil/Ấn Độ/Thái, USD/BRL, parity ethanol-dầu) + chính sách nhập/phòng vệ + đường lậu -> giá bán nội địa -> biên gộp = ASP - giá mía/giá thô nhập (SBT luyện thô nhập) -> LNST (tồn kho trễ 1-2 quý; vụ ép dồn T11-T3 nên doanh thu/lãi quý dồn vào Q4-Q1-Q2, mùa vụ mạnh) -> dòng tiền (vốn lưu động tồn kho, vay) -> cổ phiếu (đi trước lợi nhuận 1-2 quý, theo kỳ vọng giá ICE và chính sách chống lậu/TRQ).
Phân biệt: chu kỳ kinh doanh = giá ICE/giá nội địa vs giá mía (chu kỳ mía 3-5 năm của nông dân: giá đường cao -> mở rộng diện tích -> dư cung); chu kỳ lợi nhuận = trễ tồn kho + giá mía chốt đầu vụ; chu kỳ cổ phiếu = đi trước, nhạy tin chính sách (CBPG, chống buôn lậu).

## Chỉ báo đề xuất (data/raw/cycle/sugar/series/)
| id | vai trò | chiều | trễ công bố | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| ice11_m (+ice11_d) | leading (giá thế giới) | + | 0 | ICE #11 (Wi/Yahoo) | 2015-01..2026-11 (M, 2015-2021 chỉ 1 quan sát cuối tháng); D 2022-01..2026-12-08 | actual |
| sugar_wb_m | đối chiếu ICE | + | ~3 | World Bank Pink Sheet | 2015-01..2026-11 | actual (làm tròn 0,01 USD/kg, thô) |
| brlusd_m | leading ICE | - | ~2 | BCB SGS 3698 | 2015-01..2026-11 | actual |
| brent_wb | leading ICE (parity ethanol) | + | ~3 | WB | 2015-01..2026-11 | proxy |
| vn_sugar_output_m | coincident (sản lượng VN) | + | ~30 | NSO qua WiData 82085 | 2015-01..2026-11 | partial (xem gap) |
| vn_sugar_import_m / vn_sugar_import_usd_m | coincident/lagging (cạnh tranh nhập, TRQ/lậu) | - | ~45 (ước) | UN Comtrade HS1701 | 2015-01..2021-11 (82 tháng; 2022-2026 chưa lấy được) | partial, KHÔNG dùng được cho pha hiện tại |
| fin_gm_q | lagging xác nhận biên | + | 45/90 | VNDirect finfo (BCTC) | 2019Q1..2026Q3 | actual |
| fin_rev_q_pure, fin_np_q | lagging xác nhận | + | 45/90 | BCTC | 2019Q1..2026Q3 | actual |

Chỉ báo điều khiển pha (op) đề xuất: chuỗi vận hành = ICE#11 YoY 3 tháng (g, hướng d từ thay đổi g), vì giá bán/biên là biến quyết định lợi nhuận và đi trước 1-2 quý. Lý do không dùng sản lượng NSO: gần cố định theo mùa/diện tích, không có tín hiệu chu kỳ. Xác nhận: biên gộp 4 mã (fin_gm_q) và LNST quý YoY. Cần nhớ ICE là giá thế giới, giá nội địa còn do thuế/CBPG/lậu nên tương quan có thể thấp -> validate, nếu yếu ghi "chưa đủ bằng chứng".

## Phân ngành, mã, mode
Chỉ 5 mã: SBT, QNS, LSS, SLS, KTS (data/sugar-financials.json; SLS/LSS/KTS = nhà máy thuần, SBT = tích hợp + thương mại, QNS = đa ngành sữa đậu nành/bia nên không đại diện đường). Không đủ >=3 mã/nhóm sau khi tách -> KHÔNG tách phân ngành; một view "all" (4-5 mã). Đề xuất: loại QNS khỏi rổ tài chính (hoặc ghi chú đa ngành), giữ chỉ 4 mã -> rổ rất nhỏ, thanh khoản kém (SLS, KTS, LSS thấp) nên backtest rổ khả thi nhiều khả năng "chưa đủ bằng chứng".
Mode: `cycle` (ngành hàng hóa, giá bán theo giá thế giới + mùa vụ mía), nhưng cảnh báo: bằng chứng có thể yếu vì số mã ít và chính sách nhập khẩu chi phối. Nếu validation yếu -> hạ về `momentum` (động lượng giá ICE + biên).

## Lỗ hổng / blocker
- Giá đường bán nội địa (VSSA, đ/kg ex-factory; giá bán buôn): không có chuỗi lịch sử công khai dạng bảng; chỉ có tin báo. Thiếu chỉ báo nội địa quan trọng nhất. FAO FPMA không theo dõi đường VN.
- Nhập khẩu/TRQ/lậu: Hải quan VN (biểu 2N) trong repo không tách HS1701; lấy từ Comtrade preview nhưng hết quota API sau T11/2021 (mỗi lệnh 1 tháng, ~1 lệnh/17 giây); cần chạy lại sau khi quota phục hồi (~1 giờ) hoặc dùng API key để lấy 2022-2026. Hạn ngạch TRQ (theo năm) và đường lậu (ước 20-30%, không có số có thể kiểm) không có chuỗi.
- vn_sugar_output_m: chuỗi NSO có dịch chuyển cấu trúc 2019->2020 (năm 2018 tổng ~5,0 triệu tấn, 2023 ~1,1 triệu tấn, không khớp sản lượng đường mía thực tế); nghi đổi phạm vi báo cáo. Chỉ dùng tăng trưởng trong 2020+, dùng tổng niên vụ.
- Dữ liệu vụ mía (diện tích, giá thu mua, sản lượng mía VSSA/niên vụ): không có chuỗi số, chỉ có trong báo cáo/tin; giá mía thu mua niên vụ (đ/tấn) là chi phí đầu vào chính, nên tìm thêm (VSSA, báo cáo thường niên QNS/SBT).
- ICE 2015-2021 chỉ giá cuối tháng (không có trung bình tháng) -> khác định nghĩa với 2022+: không ghép nếu tính YoY qua ranh giới; ghi n_obs.
- Hiệu chỉnh: BCTC quý đã công bố tới 2026Q3 (known = hạn BCTC ước 45/90 ngày, bảo thủ).

## Câu hỏi phương pháp
1. Dùng mùa vụ (niên vụ T10-T9) cho doanh thu/lợi nhuận hay YoY quý (mùa vụ lệch quý)? Đề xuất YoY quý + TTM.
2. Có chấp nhận ICE làm op khi giá nội địa không có lịch sử? Hay thêm proxy từ giá vốn/biên gộp (lagging)?
3. Rổ 4 mã: có đủ thanh khoản để backtest có ý nghĩa không (thanh khoản SLS/KTS thấp)?

## Quyết định (10/12/2026, agent cấu hình)
- op = ICE #11 đóng cửa CUỐI THÁNG, YoY 3 tháng. Chuỗi ice11_m gốc đổi định nghĩa (2015-2023-07: 1 quan sát/tháng; từ 2023-08: ngày dày, trung bình tháng) nên mọi tháng đều lấy quan sát cuối tháng (2015-2021 từ ice11_m, 2022+ từ ice11_d); không ghép trung bình với cuối tháng; tháng 2026-12 chưa trọn bị loại.
- Chế độ: thử `cycle` rồi hạ xuống `momentum`. Kết quả cycle: 13 sự kiện (nhiều cặp đảo chiều <= 6 tháng), 14/14 kiểm định weak/insufficient (ICE vs doanh thu r=0,36 lag 0, vs LNST r=0,07, vs biên r=0,22; p_adj = 1), backtest pha weak mọi ô. Giá nội địa bị thuế/CBPG/lậu chi phối.
- Một view (4 mã SLS, LSS, KTS, SBT); QNS loại khỏi rổ tài chính và rổ giá.
- Sản lượng NSO: chỉ từ 2020-01, tổng 12 tháng trượt (n=19 quý). Nhập khẩu Comtrade chỉ đến 2021-11: ngữ cảnh, insufficient.
- Không bổ sung dữ liệu mới: giá nội địa và giá mía vẫn thiếu.
