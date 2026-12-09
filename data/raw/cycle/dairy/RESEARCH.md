# Sữa (dairy): nghiên cứu chu kỳ và dữ liệu (10/12/2026)

## Chuỗi kinh tế
Người tiêu dùng (hộ gia đình, trẻ em, người cao tuổi; sữa là hàng thiết yếu, ít co giãn) trả tiền qua kênh GT/MT/xuất khẩu. Doanh thu = sản lượng x giá bán, tăng chậm đều theo dân số/thu nhập/tiêu thụ bình quân (sữa tươi 10,95 kg/người/năm 2024) và mix cao cấp; giá bán điều chỉnh hiếm, biên độ nhỏ. Chi phí đầu vào: sữa bột nguyên liệu (SMP/WMP, USD, nhập từ NZ/Úc/EU/Mỹ; GDT/FAO) chiếm phần lớn giá vốn của sữa hoàn nguyên + sữa tươi nội địa (giá thu mua) + bao bì + tỷ giá. Biên gộp = giá bán ổn định - giá nguyên liệu (độ trễ 1-2 quý do tồn kho/hợp đồng đặt trước) - khuyến mãi. Biến đổi TRƯỚC lợi nhuận: giá SMP/WMP và tỷ giá (dẫn biên gộp 1-3 quý); đổi TRƯỚC doanh thu: ít, doanh thu bám nhu cầu (bán lẻ, dân số). Giá cổ phiếu (VNM) thường đi trước theo kỳ vọng biên và định giá phòng thủ/lãi suất; không đồng pha với chu kỳ kinh doanh. Chuỗi logic: thu nhập/dân số/CPI -> sản lượng + giá bán + chi phí SMP -> biên gộp -> LNST -> dòng tiền/cổ tức -> cổ phiếu. Quan hệ kinh tế: tương quan thấp với chu kỳ tín dụng/đầu tư, phụ thuộc hàng hóa thế giới (sữa bột) và tỷ giá.

## Chỉ báo đề xuất (files: data/raw/cycle/dairy/series/<id>.json)
| id | vai trò | chiều | độ trễ | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| smp_price | dẫn (chi phí) | -1 | 45 ngày | FAO FPMA | 2015-01..2026-09 (141) | actual |
| wmp_price | dẫn (chi phí) | -1 | 45 | FAO FPMA | 2015-01..2026-09 | actual |
| imp_milk_value | trùng (giá x lượng nhập) | -1 | 15 | Hải quan/WiData | 2017-01..2026-10 (118) | actual |
| milk_output | trùng (sản lượng) | +1 | 7 | NSO | 2018-01..2026-11 (106, thiếu vài tháng) | actual, vintage lệch |
| milkpowder_output | trùng | +1 | 7 | NSO | như trên | actual |
| retail_goods | trùng (cầu) | +1 | 7 | NSO | 2018-01..2026-11 | actual |
| cpi_food_yoy | trùng/proxy giá bán | +1 | 7 | NSO | 2019-01..2026-11 | proxy (không có CPI sữa) |
| vnm_revenue_q / vnm_gross_q / vnm_npat_q | xác nhận (trễ) | +1 | 30 | data/dairy-financials.json | 2019Q1..2026Q3 (31) | actual |
Chuỗi tham khảo hằng năm trong repo (không đưa vào chuỗi, tần suất năm): đàn bò, sản lượng sữa tươi FAOSTAT (2005-2024), tiêu thụ OECD-FAO, CBR/TFR (sinh suất) trong data/dairy/*.

## Chỉ báo điều khiển đề xuất (op)
Chế độ momentum: động lượng vận hành = tăng trưởng 3 tháng so cùng kỳ của bán lẻ hàng hóa (retail_goods) kết hợp sản lượng sữa/sữa bột (trung bình), và chi phí đầu vào = SMP yoy3m (chiều -1) làm lớp nền biên. Lý do: cầu ổn định cấu trúc (không có pha mở rộng/suy giảm rõ), biên là biến động chính. Chưa có chuỗi doanh thu/biên sữa theo tháng; xác nhận bằng VNM quý.

## Phân ngành + mã
Một view duy nhất. Nguồn data/dairy-financials.json: VNM (multi), MCM (farm), IDP (brand), HNM (brand), QNS (plant, mixed: chủ yếu đường/đậu nành, đã giữ ở trang Đường). Không nhóm nào đạt >=3 mã (brand 2 mã, còn lại 1) -> không phân ngành. DBC, MLK không có trong danh sách. Rổ thực tế 4-5 mã, VNM chiếm tỷ trọng áp đảo; thanh khoản IDP/HNM/MCM thấp (UPCoM) -> cần kiểm điều kiện thanh khoản; khả năng cao "chưa đủ bằng chứng" khi backtest.

## Chế độ: momentum
Kiểm tra chu kỳ: doanh thu VNM quý tăng đều (13,2 -> 18,5 nghìn tỷ), biên gộp 40-45% dao động theo SMP; không có pha suy giảm doanh thu. Biên theo SMP là chu kỳ chi phí, không đủ làm pha 4 trạng thái.

## Lỗ hổng/blocker
- Không có giá GDT chính thức hằng kỳ (FAO FPMA là chuỗi tháng, trễ ~45 ngày, kết thúc 2026-09); World Bank Pink Sheet repo không có sữa.
- Không có CPI sữa riêng; không có tỷ giá USD/VND tháng trước 2025 (chuỗi SMP quy VND không tái lập được) -> cần nguồn FX khác nếu cần composite.
- NSO sản lượng sữa: vintage lệch giữa số công bố lần đầu (data/agri-wi-data.json) và số hiệu chỉnh (nso-monthly.json); `known` ước lượng +7 ngày (bảo thủ chưa kiểm). 2019-2021 NSO suy ra từ biểu cũ, thiếu một số tháng.
- Doanh thu/biên theo tháng và giá bán thực tế (giá sữa bán lẻ) không có; chỉ quý của 5 mã.
- Nhập khẩu chỉ giá trị USD (không có khối lượng); WiData đã lấy sẵn, không gọi thêm MCP.

## Câu hỏi phương pháp
Dùng số vintage đầu tiên hay hiệu chỉnh cho NSO (look-ahead nhẹ)? Biên VNM yoy3m theo SMP trễ bao nhiêu tháng (validation lag riêng 1-3 quý)? Có dùng VNM đơn lẻ làm benchmark thay rổ 5 mã không?

## Quyết định (10/12/2026, agent cấu hình ngành)
- Chế độ `momentum`, một view `all` (không phân ngành: không nhóm nào đủ 3 mã). Rổ giá/BCTC: VNM, MCM, IDP, HNM. QNS (đa ngành, mixed, thuộc trang Đường) chỉ tham chiếu, KHÔNG vào rổ và tổng hợp BCTC. MCM là công ty con VNM: giá có trong rổ, BCTC không cộng dồn (tổng hợp = VNM + IDP + HNM; VNM ~89% doanh thu 2026Q3).
- Chuỗi điều khiển (op): chỉ số "Động lượng cầu sữa" 2019=100 = 0,5 x bán lẻ hàng hóa + 0,25 x sữa tươi + 0,25 x sữa bột (NSO), tăng trưởng 3 tháng so cùng kỳ; band_d 1,5 điểm % cho nhãn tăng tốc/ổn định/chậm lại. Tháng thiếu bất kỳ vế (2018-03) để trống. Tết (tháng 1-2) và Covid 2020-04, 2021-07..10 gắn cờ, không xóa số.
- Lớp nền biên: SMP/WMP yoy3m chiều -1 (target_directions: doanh thu +1, LNST/biên -1), lag thử 0-6 tháng. Nhãn "dẫn dắt" chỉ là giả thuyết: validation chọn lag riêng (kết quả smp_price -> gm_chg lag 5 tháng, r -0,84; npat_yoy lag 5, r -0,44, p_adj 0,039; wmp_price -> gm_chg lag 5; còn lại weak). SMP và WMP đồng biến mạnh nên không là hai bằng chứng độc lập. n = 24 quý (2020Q4-2026Q3 do cần yoy), tự tương quan mạnh: dùng HAC + bootstrap khối, vẫn thận trọng.
- NSO vintage: dùng số hiệu chỉnh mới nhất (repo không có vintage lịch sử), known ước +7 ngày: cờ look-ahead nhẹ ghi ở op.note, indicator.note và data_quality.notes.
- Độ nhạy khi bỏ VNM (tính từ market.json, EW tái cân bằng ngày, 02/2021-12/2026): rổ 4 mã 2,50 lần; bỏ VNM (MCM, IDP, HNM) 3,35 lần; VNM đơn lẻ 0,76 lần. Kết quả rổ bị chi phối bởi IDP (UPCoM, GTGD trung vị 60 phiên = 0, giao dịch 20% số phiên) và MCM (GTGD ~0,4 tỷ/phiên) => không khả thi đầu tư; chỉ VNM và HNM đạt chuẩn thanh khoản, rổ liq < 3 mã đạt chuẩn = không đại diện.
- Backtest theo pha: không có pha ở momentum nên `phase_backtest.views.all.dims = {}` (không win rate); chỉ có so sánh rổ/VN-Index, công suất, beta. Không mã hủy niêm yết đã tải: thiên lệch sống sót chưa đo.
- Chưa giải quyết: tỷ giá tháng (SMP bằng VNĐ), CPI/giá bán lẻ sữa, giá GDT chính thức, số NSO công bố lần đầu theo vintage, doanh thu/biên theo tháng.
