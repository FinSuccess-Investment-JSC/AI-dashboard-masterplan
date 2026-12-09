# Dược & y tế (pharma) - nghiên cứu chu kỳ và dữ liệu (10/12/2026)

## Chuỗi kinh tế
Economic driver (dân số già, thu nhập, độ phủ BHYT ~99 triệu người, ngân sách quỹ BHYT) → Volume (lượt KCB, đơn thuốc; kênh ETC đấu thầu bệnh viện, kênh OTC/nhà thuốc) / ASP (giá thầu, giá kê khai, đồng chi trả; CPI y tế) / Input cost (API nhập ~80-90%, chủ yếu Trung Quốc, Ấn Độ; tỷ giá USD/VND) → Margin (gross margin generic 40-50%, ETC thấp hơn OTC; chi phí bán hàng) → Earnings → Cash flow (ETC phải thu bệnh viện dài, OTC thu nhanh) → Cổ phiếu (định giá cao theo "phòng thủ + GMP-EU/PIC/S").
Người trả tiền: quỹ BHYT (qua bệnh viện), người dân tự chi (nhà thuốc, thực phẩm chức năng, vắc xin), ngân sách. Giá bán bị quản lý (thầu, Luật Dược/Luật Đấu thầu, thanh toán BHYT) nên ASP ít biến động; sản lượng và cơ cấu (nhóm 1-2 ngoại vs nhóm 3-4 nội) quyết định.
Công suất/tồn kho: không có chu kỳ công suất mạnh; tồn kho phân phối và tiến độ thầu gây dao động doanh thu quý.
Biến đổi trước: nhập API (1-3 tháng trước sản lượng), lịch/kết quả đấu thầu, chính sách (Luật Dược 2024, thanh toán BHYT, quy định thầu); sau cùng mới tới doanh thu/lợi nhuận. Giá cổ phiếu thường đi trước lợi nhuận theo kỳ vọng chính sách và dòng tiền ngoại.
Chu kỳ kinh doanh: yếu (nhu cầu thiết yếu, tương quan thấp với GDP/tín dụng/hàng hóa). Chu kỳ lợi nhuận: do thầu (rơi/thắng gói), giá API/tỷ giá, đợt dịch (2020-2021 IIP biến động mạnh), phân phối. Chu kỳ giá cổ phiếu: chủ yếu chiết khấu (lãi suất, dòng vốn), không bám chu kỳ vận hành.

## Chỉ báo (data/raw/cycle/pharma/series/<id>.json)
| id | vai trò / chiều | trễ | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|
| iip_pharma_yoy | coincident, + | 7 ngày | NSO | 2019-01..2026-11 (95) | actual |
| import_api_usd | leading, + | 15 ngày | Hải quan qua WiData | 2018-01..2026-10 (106) | actual |
| import_api_china_share | leading, - (rủi ro đầu vào) | 15 ngày | Hải quan qua WiData, composite có formula | 2018-01..2026-10 (105) | actual |
| import_drugs_usd | coincident, - (cạnh tranh thuốc ngoại; chiều chưa chắc) | 15 ngày | Hải quan | 2019-01..2026-11 (94) | actual |
| cpi_health_yoy | coincident, + (proxy ASP) | 7 ngày | NSO | 2019-01..2026-11 (93) | proxy |
| bhyt_kcb_visits_ytd | coincident, + | ~15 ngày | BHXH VN qua báo/Bộ TC (chép tay) | mốc thưa 2023-06..2026-11 (18) | partial |
| bhyt_kcb_cost_ytd | coincident, + | ~15 ngày | như trên | 2024-06..2026-11 (9) | partial |
| dav_tender_value_q, dav_tender_vn_share_q | leading (ngữ cảnh) | ~45 ngày | Cục Quản lý Dược | 2025Q3..2026Q3 (5) | partial |
Ghi chú: 2026-11 của chuỗi Hải quan có known = 15/12/2026 (bảo thủ) trong khi WiData đã có số từ 03/12; known dùng lịch bảo thủ, builder cần xử lý asof. Chuỗi YTD chỉ so cùng mốc năm trước (không nội suy mốc thiếu). lower_bound/prelim đã đánh dấu trên từng dòng.

## Chỉ báo điều khiển pha (op) đề xuất
`iip_pharma_yoy` (g = trung bình 3 tháng yoy; d = đổi chiều của g so 3 tháng trước): chuỗi đầy đủ nhất, tháng, từ 2019, là đo sản lượng sản xuất thật; nhưng nhiễu (2020-2021 dịch, tháng Tết) và là đo vĩ mô cả ngành chứ không riêng DN niêm yết. Bổ trợ dẫn dắt: `import_api_usd` yoy3m. KCB/thầu chỉ làm ngữ cảnh vì quá thưa/ngắn.

## Chế độ và phân ngành
Đề xuất `momentum` (tăng trưởng cấu trúc, ít chu kỳ): mô tả động lượng IIP + nhập API, không ép 4 pha; ghi mode_reason. Phân ngành: KHÔNG tách. data/pharma-financials.json có 8 mã: mfg 6 (DHG, IMP, DBD, TRA, DMC, DVN), retail 1 (FRT), hosp 1 (TNH) → bán lẻ/bệnh viện <3 mã. Có thể ghi chú mô hình trong nhóm mfg (DHG/TRA/DMC thiên OTC; IMP/DBD thiên ETC, DVN phân phối/DN nhà nước), nhưng chưa có dữ liệu tách ETC/OTC từng mã. FRT là chuỗi bán lẻ đa ngành (điện máy/ dược Long Châu) nên không đại diện thuần dược. Cần cân nhắc loại FRT khỏi rổ vận hành. Quý tài chính 2019Q1..2026Q3 (31 kỳ) trong data/raw/public/fs_pharma_full_vndirect.json và data/pharma-financials.json đủ cho xác nhận lợi nhuận.

## Lỗ hổng / blocker
- Không có chuỗi doanh thu ETC/OTC theo quý hay thị phần kênh; cơ cấu thầu chỉ từ 05/2025 (5 quý), không đủ làm yoy.
- KCB/BHYT thưa, lũy kế, chép tay từ báo chí; chưa có chuỗi tháng chuẩn. Chi phí thuốc BHYT chỉ năm (2020-2025).
- Không có giá API/giá thuốc kê khai; CPI y tế gồm cả dịch vụ nên ASP chỉ là proxy.
- Doanh thu thực của DN theo tháng không có; xác nhận chỉ ở quý. Thiếu số liệu IQVIA/PMI quy mô thị trường theo kỳ (chỉ ước tính năm).
- Chưa lấy chuỗi mới từ WiData (đủ dữ liệu sẵn có, tiết kiệm token). Chưa chạy nguồn ngoài repo (không cần để đạt 4-8 chỉ báo).

## Câu hỏi phương pháp
1. Với momentum, UI hiển thị "động lượng tăng/giảm" dựa trên g/d của IIP, hay dùng trung bình hợp nhất 2 chỉ báo (IIP, import_api yoy3m)?
2. Chuỗi YTD: builder cần quy tắc so cùng mốc YTD năm trước; có chấp nhận thưa không?
3. Chỉ báo `import_drugs_usd` có chiều dấu không rõ: để validation quyết định (verdict supported/weak) thay vì đặt trước.
4. IIP tháng 1-2 nhiễu do Tết: cân nhắc g trung bình 3 tháng hoặc YTD thay cho tháng đơn.

## Quyết định (agent cấu hình, 10/12/2026)
- Chế độ `momentum`, một view `all` (6 mã sản xuất: DHG, IMP, DBD, TRA, DMC, DVN). FRT (bán lẻ đa ngành) và TNH (bệnh viện, lỗ) loại khỏi rổ vận hành và tổng hợp BCTC; bán lẻ/bệnh viện chỉ 1 mã nên không tách phân ngành.
- Chuỗi điều khiển op: chỉ số liên hoàn IIP thuốc dựng từ yoy NSO (2018 = 100 mỗi tháng, theo tiền lệ construction_materials), g3 = tăng trưởng 3 tháng so cùng kỳ, d so với 3 tháng trước, ngưỡng tăng tốc/chậm lại 5 điểm %. Không dùng tổng yoy% trực tiếp vì cộng/chia phần trăm không có nghĩa.
- Chỉ báo (6): IIP yoy (đồng thời, +), nhập API (dẫn dắt giả thuyết, +, yoy3m), tỷ trọng Trung Quốc trong API (rủi ro đầu vào, -, chỉ kiểm LNST/biên), nhập thuốc thành phẩm (-, chiều để kiểm định quyết định), CPI y tế (proxy ASP), lượt KCB BHYT so cùng mốc YTD (thưa, quá ngắn để kiểm định). Chi phí KCB BHYT YTD (chỉ 2 điểm so được) và trúng thầu DAV (5 quý) chỉ nêu trong ghi chú, không thành chỉ báo.
- As-of: adapter loại điểm có known > hôm nay (hoặc biến môi trường CYCLE_ASOF); nhờ vậy nhập khẩu 2026-11 (known 15/12/2026) chưa vào chuỗi. Các chỉ báo Hải quan dừng ở 2026-10.
- Ngoại lệ: Tết, Covid-19 2020-2021, nền thấp 2019-09 và 2025-10 gắn cờ; không xóa số, không nội suy. IIP 2026-10 (+49,6%) là hiệu ứng nền.
- Kết quả kiểm định: mọi cặp "weak" (n = 25-27 quý); mạnh nhất import_drugs_usd (r ~ -0,56 với doanh thu, p_adj ~ 0,06, dấu đúng giả thuyết cạnh tranh nhưng chưa đạt 0,05). bhyt_kcb_visits_yoy insufficient (n 4-5).
