# Vật liệu xây dựng (construction_materials) - nghiên cứu chu kỳ và dữ liệu (scout 10/12/2026)

## Chuỗi kinh tế
Đầu tư công + xây dựng nhà ở/BĐS (tín dụng xây dựng, giải ngân NSNN) + xuất khẩu clinker/xi măng -> sản lượng tiêu thụ -> ASP: giá bán theo vùng (cung vượt cầu: công suất xi măng ~120 triệu tấn/năm so tiêu thụ nội địa ~65-70 triệu, nên giá thiếu sức định giá, xuất khẩu là van xả) -> giá vốn (than, điện, vận chuyển với xi măng; khí/soda ash với kính; khí/LNG với gạch ốp lát; xăng dầu/bitum với nhựa đường) -> biên gộp (đòn bẩy hoạt động cao do khấu hao cố định: sản lượng +10% làm lợi nhuận tăng mạnh hơn) -> LNST (cộng lãi vay công suất mới, thoái vốn/BĐS ở VGC, KSB) -> dòng tiền (capex lò nung) -> cổ phiếu.
Ai trả tiền: nhà thầu/chủ đầu tư công (nhựa đường, đá, xi măng), chủ đầu tư BĐS (kính, gạch ốp lát, sứ), đại lý xây dựng dân dụng; nước ngoài (clinker).
Biến đổi TRƯỚC doanh thu: tín dụng xây dựng, giải ngân vốn đầu tư công, FDI/KCN khởi công (dẫn 1-3 quý), căn hộ khởi công/hoàn thành (dẫn nhóm hoàn thiện ~2-4 quý); giá than (dẫn biên 1-2 quý). Đồng thời: sản lượng xi măng NSO, IIP khoáng phi kim, kim ngạch xuất clinker. Chậm: BCTC quý. Giá cổ phiếu đi trước vì giá kỳ vọng đầu tư công/cầu BĐS và chu kỳ công suất; chu kỳ kinh doanh (sản lượng) khác chu kỳ lợi nhuận (còn phụ thuộc giá than, thoái vốn, một lần) và chu kỳ giá cổ phiếu (định giá).
Cấu trúc: ngành chu kỳ theo đầu tư xây dựng, không tăng trưởng cấu trúc; đề xuất `cycle`.

## Chỉ báo đề xuất (data/raw/cycle/construction_materials/series/*.json)
| id | vai trò | chiều | trễ | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| nso_cement_output | coincident (op) | + | ~6 ngày | NSO (qua Wi 82101 = repo) | 2015-01..2026-11 | partial (gãy mức 05/2025, nghi lệch T12/25, T1/26, T3/26, mẫu cuối quý) |
| nso_iip_nonmetal_yoy | coincident (op phụ, sạch hơn) | + | ~6 | NSO (repo) | 2019-01..2026-11 | actual |
| customs_cement_export_usd | coincident | + | ~15 | Hải quan qua Wi 83511 | 2015-01..2026-11 | actual (kim ngạch, không có lượng) |
| nso_public_investment | leading | + | ~6 | NSO (repo; Wi lệch nhẹ do điều chỉnh) | 2019-01..2026-11 | actual |
| credit_construction | leading | + | ~45 | NHNN qua Wi 75926 | 2015-01..2026-09 | partial (gãy 2026-08/09) |
| wb_coal_australia | leading (chi phí) | - | 3 | World Bank Pink Sheet | 2015-01..2026-11 | actual |
| wb_lng_japan | leading (chi phí kính/gạch) | - | 3 | World Bank | 2015-01..2026-11 | actual (tham chiếu quốc tế) |
| nso_gdp_construction_real | coincident | + | ~6 | NSO (repo) | 2019Q2..2026Q3, 22 quý | partial |
| apartments_completed | lagging (cầu hoàn thiện) | + | ~45 | Wi 74977 | 2019Q3..2026Q2, thiếu 2025Q2/Q4 | partial |
| fin_{cement2,stone3,vlxd7}_{revenue,gross,npat_parent} | lagging (xác nhận LN) | + | 30 (Q4: 45) | VNDirect (repo) | 2019Q1..2026Q3 (31 quý) | actual |

## Chỉ báo điều khiển pha (op) đề xuất
op = nso_iip_nonmetal_yoy (3 tháng bình quân; đã là yoy, phủ 2019+, bao cả xi măng/gạch/kính) làm chuỗi chính; nso_cement_output (tổng 3 tháng yoy) làm chuỗi xác nhận chỉ khi loại các điểm nghi lệch. Lý do: chuỗi xi măng NSO có mẫu mùa/cuối quý và gãy mức 2025-05 nên g/d dễ nhiễu và có thể tạo pha giả. Leading: nso_public_investment, credit_construction (yoy), wb_coal_australia (đảo dấu). Xác nhận LN: fin_*_gross margin, npat.

## Phân ngành và mã
Mã có BCTC+giá trong repo (data/construction-financials.json nhóm materials, data/valuation-daily/construction.json): xi măng HT1, BCC; đá VLB, KSB, DHA; nhựa đường PLC; kính-gạch VGC.
- Không đủ >=3 mã/nhóm cho tách xi măng (2 mã) hay kính-gạch (VGC; VIT là công ty con VGC, trùng; DSG/TCR/TVA/CVT/VHL/TTC có BCTC trong data/glass-tile-fin.json nhưng chưa có giá/thanh khoản trong repo). Đá có 3 mã nhưng KSB hỗn hợp KCN/BĐS, VLB, DHA thanh khoản thấp.
- Đề xuất MỘT view "Vật liệu xây dựng" rổ lõi 7 mã: HT1, BCC, VLB, KSB, DHA, PLC, VGC (chú thích hỗn hợp: VGC, KSB, PLC). BTS, HOM, HVX (xi măng Vicem, UPCoM/HNX) và CVT, DSG, TCR có trong data/vlxd-assets.json nhưng thiếu BCTC chuẩn + giá: chỉ thêm nếu fetch được. Không có mã VCS (đá thạch anh nhập khẩu, mô hình khác), CTI, VCG (thuộc Xây dựng): không đưa vào.
- Nếu backtest ít hơn 3 chu kỳ độc lập (pha khó xác định vì chuỗi op ngắn 2019+): phương án dự phòng `momentum`.

## Lỗ hổng và blocker
1. Không có chuỗi tiêu thụ xi măng nội địa/xuất khẩu theo lượng (VNCA, Bộ Xây dựng) và công suất: chỉ có báo chí rời rạc (7T/2026: sản xuất 70,25 triệu tấn, nội địa 49,74, xuất khẩu 22,5). NSO cement_output cần xác minh: bản gốc (xlsx NSO) để sửa parse (Jan = Dec trùng ở 2020/21/22/25; T1/2026 17,36 > T2 11,33).
2. Giá xi măng/đá/cát/thép: data/material-prices.json chỉ có quý 2022Q1..2025Q4 (chỉ số xi măng từ 2024Q1); giá nhựa đường tháng chỉ từ 2026; giá kính nổi không có. Chưa đưa vào chuỗi.
3. Nhập khẩu HS theo tháng (kính, gạch, nhựa đường, soda ash) chỉ đến 2023-12 (Comtrade VN); mirror partner không phải số VN. Kim ngạch nhập thủy tinh Wi 92792 (2019+) có sẵn nhưng chưa chép (nhập khẩu, không phải cầu).
4. Giá clinker/than nội địa, giá điện: không có chuỗi công khai.
5. Thép xây dựng (steel_bar/steel_rolled NSO, rebar SHFE) có trong repo nhưng thuộc trang Thép: không dùng để tránh trùng; có thể làm kiểm chéo cầu xây dựng.
6. Tín dụng xây dựng: gãy chuỗi tháng 8->9/2026; cần xác minh trước khi dùng yoy kỳ này.
7. VNDirect: số liệu quý Q4 là hiệu lũy kế (đã xử lý trong repo); chưa xác minh quý mới nhất 2026Q3 chéo công bố.

## Câu hỏi phương pháp
- Chuỗi xi măng NSO gãy mức 2025-05: loại op hay điều chỉnh bằng chuỗi 3 tháng yoy sau khi xác minh với nguồn gốc?
- Gộp tín dụng xây dựng cùng IIP nonmetal: độ trễ riêng (kỳ vọng 3-6 tháng) cần kiểm định, nhiều biến chung xu thế (kiểm soát bằng yoy).
- Cho phép chia nhóm mã (cement2/stone3/vlxd7) chỉ làm chuỗi xác nhận LN, không làm view riêng.

Script tái lập: extract_series.py (cùng thư mục; cần biến môi trường WI_INBOX trỏ file capture Wi và CMO_XLSX là file World Bank Pink Sheet).

## Quyết định (agent cấu hình, 10/12/2026)
- Chế độ `cycle`, MỘT view "Vật liệu xây dựng" (rổ lõi 7 mã HT1, BCC, VLB, KSB, DHA, PLC, VGC; VGC/KSB/PLC hỗn hợp). Không tách phân ngành (xi măng 2 mã, kính-gạch 1 mã). VCG thuộc Xây dựng, không đưa vào.
- Op = IIP khoáng phi kim loại (NSO). Vì builder cần mức, dựng chỉ số liên hoàn từ yoy: chỉ số(m, Y) = chỉ số(m, Y-1) x (1 + yoy), cơ sở 2018 = 100 mỗi tháng (flag "mức cơ sở"). Kiểm tra: yoy của chỉ số = yoy NSO (test). g3 = trung bình gia quyền của yoy 3 tháng (khử hiệu ứng Tết). Phase lag 1, confirm 3, band 2%/2%.
- Sản lượng xi măng NSO: đối chiếu với IIP cho thấy gãy định nghĩa/mức từ 2025-05 (yoy 3 tháng -30% trong khi IIP +20%; tương quan 0,57 chỉ trước 2025-05; 12/2025, 01/2026, 03/2026 ~17-18 triệu tấn trong khi các tháng khác ~10,3, đi ngang bất thường). Không dùng làm op; đưa vào chỉ báo `cement_output_nso` chỉ đến 2025-04, từ 2025-05 v=None và số công bố giữ trong cờ từng tháng. Không ghép hai định nghĩa.
- Tín dụng xây dựng: giữ nguyên số, cờ gãy 2026-08/09 (-10% trong một tháng), status partial; tháng 10-11/2026 chưa công bố.
- Chỉ báo (8): iip_nonmetal (op, đồng thời), public_investment (dẫn), credit_construction (dẫn), cement_export_usd (đồng thời), coal_australia và lng_japan (chi phí, dẫn; chiều lên doanh thu không giả định), apartments_completed (trễ; quý đặt ở tháng cuối quý, transform yoy), cement_output_nso (cách ly). Không dùng GDP xây dựng quý (22 quý, chồng lấn đầu tư công).
- Nhãn vai trò chỉ là giả thuyết; builder chọn lag trong [0,6] (đồng thời [0,3]) và hiệu chỉnh Holm.
- Kết quả: 10 sự kiện (5 upturn, 5 downturn; nhiều đảo chiều ngắn 2022), pha hiện tại Mở rộng (g3 11%, tăng tốc, tín hiệu upturn 2026-11). Kiểm định: 0/24 supported (tất cả weak, n 21-27); backtest: contraction/recovery insufficient, expansion/slowdown và regime weak, không rổ nào khả thi đầu tư.
