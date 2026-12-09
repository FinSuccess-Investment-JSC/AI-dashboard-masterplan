# Viễn thông — nghiên cứu chu kỳ và dữ liệu (10/12/2026)

## Chuỗi kinh tế
Dân số/thu nhập/số hóa -> thuê bao + ARPU + giá cước -> doanh thu dịch vụ (trả trước/sau, băng rộng cố định, B2B) -> biên (chi phí cố định cao: khấu hao mạng, thuê trạm, bản quyền tần số) -> LNST -> dòng tiền (capex lớn: 5G, cáp quang) -> cổ phiếu. Khách trả tiền: hộ gia đình/doanh nghiệp theo thuê bao định kỳ nên doanh thu ít phụ thuộc chu kỳ kinh tế; nhà mạng nội địa gần như độc quyền nhóm (Viettel/VNPT/MobiFone, không niêm yết). Biến đổi trước doanh thu: chính sách (chuẩn hóa thuê bao TT08/2026 làm giảm thuê bao rác, phí tần số, giá sàn 5G), vòng đầu tư mạng (capex, trạm BTS, TowerCo), thương mại hóa 5G (10/2024). Lợi nhuận niêm yết biến động chủ yếu do mô hình riêng: FOX (cáp quang cố định, tăng đều), CTR (thầu xây lắp phụ thuộc ngân sách capex Viettel + TowerCo), VGI (nhà mạng nước ngoài, tỷ giá, đang chuyển từ lỗ sang lãi). Chu kỳ giá cổ phiếu chủ yếu là re-rating (kỳ vọng 5G, cổ tức, định giá) chứ không theo pha doanh thu.

## Chỉ báo (data/raw/cycle/telecom/series/)
| id | vai trò | chiều | độ trễ | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| nso_rev_yoy | đồng thời | + | ~6 ngày sau quý | NSO báo cáo quý (lần đầu) | 2025Q1-2026Q3, thiếu 2025Q2 | partial |
| fin_core3_rev / fox_rev / ctr_rev / vgi_rev | đồng thời/dẫn (CTR) | + | 45-90 ngày | BCTC quý (VNDirect) | 2018Q1-2026Q3 | actual |
| fox_capex, vgi_capex | dẫn | + | 45-90 | BCTC quý | 2018Q1 (FOX), 2020Q1 (VGI) - 2026Q3 | actual |
| fox_gm, fox_npat, vgi_npat, ctr_npat, fin_core3_npat | trễ/xác nhận | + | 45-90 | BCTC quý | 2018Q1-2026Q3 | actual |
| mob_bb | dẫn | + | ~30 | Bộ TT&TT / Bộ KH&CN | 10 điểm tháng, 2020-06..2026-07 | partial |
| mob_traffic_subs | đồng thời | + | ~30 | Bộ TT&TT | 7 điểm, 2019-06..2024-04 | partial |
| ctr_towers, subs_5g, bts_5g | dẫn (số trạm/5G) | + | ~30 | CTR công bố, Bộ KH&CN | rải rác | partial |
| *_annual (5 chuỗi) | đối chiếu | + | năm | NSO, Bộ | 2015-2025 | partial |

Chỉ báo điều khiển đề xuất (op): chưa có chuỗi tháng/quý liên tục cấp ngành. Tạm đề xuất `fin_core3_rev` (hoặc fox_rev) yoy 4 quý như chuỗi vận hành cấp doanh nghiệp, cộng nso_rev_yoy làm đối chiếu khi đủ lịch sử.

## Phân ngành và mã (data/telecom-financials.json)
Có dữ liệu quý: FOX, CTR, VGI, TTN, VTC, ABC, SGT, ELC, ICT, POT; MFS gần như trống (1 kỳ). Nhóm file: cố định (FOX), hạ tầng (CTR), quốc tế (VGI), dịch vụ (TTN, VTC, ABC, SGT, MFS), thiết bị (ELC, ICT, POT). Chỉ nhóm dịch vụ và thiết bị có >=3 mã nhưng đều nhỏ, doanh thu bất thường (SGT/ELC/ICT/POT lệch pha theo dự án), thanh khoản thấp. FPT, CMG là CNTT, ngoài danh sách Viễn thông. Không nên tách view theo nhóm; một view "Viễn thông niêm yết" hoặc 2 view (Nhà mạng/hạ tầng: FOX, CTR, VGI; Dịch vụ & thiết bị).

## Đề xuất chế độ: `momentum`
Doanh thu NSO tăng 5-8% mỗi quý không có quý giảm; thuê bao đã bão hòa (~mobile 128/100 dân), tăng trưởng cấu trúc từ băng rộng/5G/B2B. Không có đủ pha hồi phục/suy giảm để ép 4 pha. Động lượng: yoy doanh thu NSO và FOX, kèm capex, biên.

## Lỗ hổng/blocker
- Không có chuỗi tháng doanh thu/ARPU/thuê bao liên tục cấp ngành (Bộ chỉ công bố rải rác; NSO chỉ công bố quý). nso_rev_yoy mới có 6 quý 2025-26, cần thu thêm 2018-2024 (báo cáo KT-XH quý từ nso.gov.vn) và Q2/2025.
- Mức doanh thu NSO bị hiệu chỉnh giữa các vintage (Q1/2025 94,7 công bố lần đầu nhưng suy ra ~96,7 từ yoy sau): chỉ dùng yoy lần đầu, tránh ghép mức.
- mob_bb: nhảy 110,5 (2026-04) -> 131,7 (2026-07) khả nghi khác định nghĩa; chưa kiểm. Thuê bao di động giảm ~8% yoy từ T9/2026 do chuẩn hóa TT08: nhiễu cấu trúc, không phải cầu.
- Số quý NSO lấy qua tìm kiếm báo chí, chưa mở bản gốc nso.gov.vn: cần đối chiếu. Một nguồn ghi 9T/2026 là 380,3 (nhiều khả năng lỗi, đúng 308,3).
- ARPU, capex toàn ngành, giá cước: không có nguồn công khai dạng chuỗi; chưa lấy WiData (tốn token).
- Nhà mạng chính (Viettel, VNPT, MobiFone) không niêm yết: chỉ có số năm (op_rev_* trong telecom-industry.json).
- MFS thiếu BCTC quý.

## Câu hỏi phương pháp
1. Chấp nhận chu kỳ ở cấp "doanh nghiệp niêm yết" thay cho cấp ngành khi thiếu chuỗi tháng? 2. Có dùng yoy theo vintage đầu như dữ liệu chính, kèm cảnh báo hiệu chỉnh? 3. VGI (ngoài nước) nên loại khỏi chỉ báo trong nước?

## Quyết định (agent cấu hình, 10/12/2026)
- Chế độ `momentum`; một view "Viễn thông niêm yết" (FOX, CTR, VGI), không tách phân ngành (dịch vụ/thiết bị nhỏ, lệch pha dự án, thanh khoản thấp).
- Chuỗi vận hành (op) = doanh thu quý FOX + CTR (loại VGI vì doanh thu ở nước ngoài/tỷ giá), chia đều 3 tháng của quý (builder nhận chuỗi tháng); chỉ tháng cuối quý là số quý thật, tháng 1-2 gắn cờ pha trộn.
- Chỉ báo: fox_rev_yoy, ctr_rev_yoy, fox_capex, fox_gm (quý, đặt tại tháng cuối quý, không nội suy); nso_rev_yoy (6 quý) và mob_bb (10 điểm) chỉ đối chiếu. Bỏ tổng FOX+CTR+VGI khỏi chỉ báo vì đồng nhất thức với doanh thu rổ (r = 1).
- Nhãn vai trò là giả thuyết; verdict do kiểm định quyết định. Covid gắn cờ, không xóa số.
