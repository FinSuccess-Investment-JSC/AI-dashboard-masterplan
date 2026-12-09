# Xây dựng - Đầu tư công: nghiên cứu chu kỳ (10/12/2026)

## Chuỗi kinh tế
Vốn đầu tư công (NSNN, giải ngân) + đầu tư tư nhân/FDI/BĐS -> hợp đồng mới và tạm ứng khách hàng (backlog) -> khối lượng thi công (doanh thu ghi nhận theo tiến độ) -> biên gộp (giá vật liệu: nhựa đường, thép, xi măng; chi phí nhân công, lãi vay) -> LNST và dòng tiền (vốn lưu động lớn: phải thu chủ đầu tư, tạm ứng) -> cổ phiếu. Người trả tiền: Nhà nước (hạ tầng giao thông, ~70-80% hợp đồng nhóm hạ tầng), chủ đầu tư BĐS/KCN (nhà thầu dân dụng/nhà xưởng). Doanh thu trễ so với giải ngân/hợp đồng 2-6 quý; cổ phiếu thường đi trước lợi nhuận (kỳ vọng giải ngân, luật/chính sách). Chu kỳ lợi nhuận != chu kỳ giá cổ phiếu: giá phản ứng với tin giải ngân/dự án lớn (cao tốc, sân bay Long Thành, đường sắt) trước số liệu.

## Chuỗi đã chép (data/raw/cycle/construction/series/)
| id | vai trò / chiều | tần suất, phủ | lag | trạng thái |
|---|---|---|---|---|
| pub_inv (vốn NSNN thực hiện) | leading, + | M, 2018-01..2026-11 (96 dòng, thiếu 2018 rải rác) | 6 ngày | actual (NSO) |
| credit_construction (dư nợ XD) | leading, + | M, 2019-01..2026-09 | 45 ngày | actual (NHNN qua Wi) |
| contractor_backlog_adv (người mua trả trước 7 nhà thầu) | leading, + | Q, 2019Q1..2026Q3 | 45 ngày | actual, composite có formula |
| cement_output | coincident, + | M, 2018-01..2026-11 | 6 ngày | actual (NSO); dùng chung VLXD |
| gdp_construction_real (lũy kế, cần tách lẻ) | coincident, + | Q, 2019Q1..2026Q3 | 6 ngày | actual (NSO qua Wi) |
| asphalt_shfe (nhựa đường) | coincident, - (chi phí) | M, 2023-10..2026-11 | 0 | proxy (giá TQ, ngắn) |
| contractor_revenue (7 nhà thầu) | lagging, + | Q, 2019Q1..2026Q3 | 45 ngày | actual; biến mục tiêu |

## Đề xuất op (chỉ báo điều khiển pha)
Chuỗi vận hành tháng: pub_inv (yoy 3 tháng) là ứng viên chính vì dẫn doanh thu hạ tầng và có lịch sử dài tháng; chuỗi quý contractor_backlog_adv + credit làm chỉ báo dẫn xác nhận; contractor_revenue/LNST làm xác nhận lợi nhuận quý (không điều khiển pha). Lý do: pub_inv tháng, công bố sớm, độ phủ 2019+; backlog/BCTC chỉ quý và trễ.

## Phân ngành và mã (từ data/construction-financials.json)
Thuộc trang Xây dựng: civil = CTD, HBC (2 mã, <3, gộp); infra = VCG, FCN, DPG, C4G, LCG (5); bot = HHV, CII, HUT (3, nhưng mô hình thu phí khác: doanh thu theo lưu lượng, mixed). Đề xuất: 1 view chính "Nhà thầu" = civil+infra (7 mã, panel đầy đủ 2019Q1+), view phụ "BOT & thu phí" (3 mã, thiếu dữ liệu lưu lượng/giá vé, chỉ chạy nếu có chuỗi doanh thu riêng; HHV thiếu 2019Q1-Q2). Không tách "nhựa đường" thành nhóm: chỉ là chi phí đầu vào, không có mã.
Thuộc trang VLXD (không dùng ở Xây dựng, tránh trùng): materials = HT1, BCC, VLB, KSB, DHA, PLC, VGC (cùng khóa valuation `construction`). cement_output và asphalt_shfe có thể dùng chung nhưng cần agent VLXD biết.

## Chế độ: `cycle` (khuyến nghị)
Doanh thu nhà thầu theo ngân sách đầu tư công và chu kỳ BĐS có biên độ rõ (2019-2026: giảm 2022-2023, hồi phục 2024-2026, CTD/FCN/LCG backlog tăng mạnh 2025-2026); không phải ngành tăng trưởng cấu trúc đều. Rủi ro: khung 7 mã nhỏ, có thể thiên lệch bởi CTD (backlog ~9,5 nghìn tỷ ở 2026Q3).

## Lỗ hổng, blocker
- Giải ngân đầu tư công % kế hoạch (Bộ Tài chính): chỉ có vài điểm trong data/construction/hub.json (62,9% đến 30/9; 74,37% đến 05/11/2026), chưa có chuỗi lịch sử; cần agent khác tìm báo cáo Bộ Tài chính/tháng. 
- Giấy phép xây dựng/vốn FDI giải ngân, PMI xây dựng, hợp đồng mới công bố: chưa có trong repo; chưa tải thêm (ưu tiên dữ liệu sẵn có).
- Giá nhựa đường nội địa, thép xây dựng (rebar_hpg có từ 2024-08 trong Wi, rất ngắn): chưa chép.
- asphalt chỉ 38 tháng; gdp_construction_real bản NSO công khai (từ 2024) lệch bản Wi 0,7-1,6%: không ghép.
- pub_inv là bản hiện hành (có thể bị điều chỉnh sau); known chỉ là ngày công bố lần đầu.
- Dữ liệu BCTC mixed (VCG, DPG, LCG): doanh thu gồm BĐS, thủy điện, năng lượng.

## Câu hỏi phương pháp
1. pub_inv mùa vụ mạnh (Tết, dồn Q4): dùng yoy 3 tháng hay tổng lũy kế 12 tháng? 2. Có nên bỏ CTD khỏi composite để kiểm tra độ nhạy? 3. gdp_construction_real cần tách lẻ quý trước khi tính g. 4. Lag kiểm định pub_inv -> doanh thu composite quý nên quét 0-4 quý.

## Quyết định (10/12/2026, agent cấu hình)
- Chế độ `cycle`. op = pub_inv (vốn NSNN thực hiện), yoy 3 tháng, lag 3, confirm 3, band_g 5%, band_d 3 điểm: tăng trưởng danh nghĩa luôn dương nên pha chủ yếu là Mở rộng/Giảm tốc; chỉ 2021 (Covid) và giữa 2024 âm/gần 0.
- Views: all (10 mã civil+infra+bot), contractor (7 mã, khớp composite backlog), infra (5 mã), bot (3 mã, no_phase vì doanh thu theo lưu lượng, không theo giải ngân). civil 2 mã nên không tách. Vật liệu (HT1...VGC) loại, thuộc construction_materials.
- 6 chỉ báo: pub_inv, credit_construction (partial; điểm 2026-09 giảm 10,4% giữ nguyên + cờ), contractor_backlog_adv (proxy, quý đặt ở tháng cuối quý), cement_output, gdp_construction (tách lẻ từ lũy kế), asphalt_shfe (proxy, 38 tháng, insufficient). Nhãn leading/coincident chỉ là giả thuyết; kiểm định lag 0-12 tháng cho kết quả `weak` toàn bộ (không có cặp supported).
- contractor_revenue không làm chỉ báo (trùng bảng fin quý). Covid 2020-04, 2021-07..09 gắn cờ trên pub_inv.
- Độ nhạy bỏ CTD: sensitivity_ex_ctd.json. Pha/sự kiện không đổi, nhưng backlog YoY 2026Q3 49,3% -> 31,1%, doanh thu 29,3% -> 11,5%.
- Chưa tải thêm: giải ngân % kế hoạch lịch sử (Bộ Tài chính), giấy phép xây dựng, giá nhựa đường/thép nội địa.
