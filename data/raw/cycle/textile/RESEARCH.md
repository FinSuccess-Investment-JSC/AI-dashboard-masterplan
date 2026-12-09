# Dệt may (textile) - nghiên cứu chu kỳ và dữ liệu (10/12/2026)

## 1. Chuỗi kinh tế
Người mua cuối (người tiêu dùng Mỹ/EU/Nhật/Hàn) -> thương hiệu/bán lẻ (Nike, H&M, Gap, Inditex...) đặt đơn theo ngân sách và tồn kho -> nhà máy may VN (gia công/FOB) -> vải, sợi, bông/PSF nhập khẩu. Doanh nghiệp kiếm tiền bằng chênh lệch giá bán (USD/sản phẩm, gần như cố định theo đơn hàng 3-6 tháng) trừ chi phí nguyên liệu, lao động (lương tối thiểu vùng, đổi theo ngày hiệu lực) và khấu hao; biên được quyết định bởi tỷ lệ lấp đầy chuyền, cơ cấu đơn (CMT vs FOB/ODM), tỷ giá USD/VND, thuế quan Mỹ.
Chuỗi: tiêu dùng/tồn kho bán lẻ Mỹ-EU -> đơn đặt hàng -> nhập vải/sợi/bông (dẫn trước) -> sản lượng + xuất khẩu (trùng) -> doanh thu quý -> biên (giá bông/PSF, lương, tỷ giá) -> LNST -> cổ phiếu (giá cổ phiếu thường đi trước 2-3 quý theo kỳ vọng đơn hàng và thuế quan).
Phân biệt: chu kỳ kinh doanh = đơn hàng/xuất khẩu theo tháng; chu kỳ lợi nhuận = đơn hàng x biên (độ trễ 1-2 quý do hàng tồn nguyên liệu); chu kỳ giá cổ phiếu = kỳ vọng, nhạy với chính sách thuế Mỹ.

## 2. Chuỗi đã chuẩn hóa (data/raw/cycle/textile/series/*.json, 26 file, tới kỳ mới nhất đã công bố)
| id | vai trò | chiều | độ trễ (ngày) | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| vn_exp_textile (+_us, vn_exp_yarn) | trùng | + | 6 | Hải quan/NSO qua Wi | 2019-01..2026-11 (US: ..10) | actual |
| vn_textile_input_imports (vải+bông+xơ sợi; formula trong file) | dẫn | + | 6 | Hải quan qua Wi | 2015-01..2026-11 | actual |
| vn_imp_fabric/cotton/yarn/materials | dẫn | + | 6 | Hải quan qua Wi | 2015-01..2026-11 | actual |
| vn_garment_output, vn_fabric_output, vn_iip_apparel, vn_iip_textile | trùng | + | 5 | NSO qua Wi | 2018/2019-01..2026-11 (thiếu 2018-03) | actual |
| us_apparel_retail (RSCCAS) | trùng | + | 16 | Census/FRED | 2015-01..2026-10 | actual (vintage hiện hành) |
| us_apparel_is (tồn kho/doanh số), us_apparel_inventory | dẫn | - | 45 | Census/FRED | 2015-01..2026-09 | actual |
| us_cpi_apparel | trùng | + | 15 | BLS/FRED | 2015-01..2026-10 (thiếu 2025-10 do BLS không công bố) | actual |
| us_imp_apparel_6204_total, us_imp_vn_apparel_3hs | trùng | + | 40 | Census qua Wi | 2019-01..2026-09 | partial (chỉ vài HS) |
| eu_apparel_imp_ext, eu_apparel_imp_vn (HS61+62) | trùng | + | 45 | Eurostat Comext | 2018-01..2026-09 | actual |
| cotton_imf | chi phí | - | 10 | IMF/FRED | 2015-01..2026-10 | actual |
| cm_psf/pta/meg/cotton_cn/yarn_cn | chi phí | - (yarn_cn: giá bán sợi, +) | 0 | Sina (tương lai TQ), giá cuối tháng | 2022-01..2026-11 | partial |

Ghi chú định nghĩa: số xuất nhập khẩu VN là số sơ bộ, có thể bị điều chỉnh; không có vintage lịch sử, `known` là ước lượng bảo thủ theo lịch công bố.

## 3. Chỉ báo đề xuất (4-8) và chỉ báo điều khiển pha
Điều khiển pha (op): `vn_exp_textile` (xuất khẩu hàng dệt may VN, tháng, yoy 3 tháng + hướng d) - trùng với doanh thu, độ trễ công bố ngắn nhất, phủ từ 2019 (đủ chu kỳ Covid 2020-21 bùng nổ -> 2023 suy giảm -> phục hồi 2024-26). Doanh thu quý doanh nghiệp là mục tiêu xác nhận.
Dẫn dắt: `vn_textile_input_imports` (+), `us_apparel_is` (-, ngưỡng so với trung vị 2015-19), `cotton_imf` (-, tác động biên). Trùng: `eu_apparel_imp_ext`, `us_imp_apparel_6204_total` (partial), `us_apparel_retail`, `vn_garment_output`. Kiểm tra sơ bộ (tương quan yoy 3 tháng với xuất khẩu VN, 2019+): đồng thời EU 0,75; Mỹ HS 6204 0,77; nhập đầu vào VN 0,76 (giảm dần khi lag tăng: 0,65 ở +1 tháng, 0,52 ở +2); tức các biến này chủ yếu TRÙNG pha, chưa chứng minh được tính dẫn trước trên yoy 3 tháng; us_apparel_retail 0,50 đồng thời, ~0 ở +3-5 tháng. Cần để builder chạy kiểm định lag riêng/HAC trước khi gắn nhãn "dẫn".
Xác nhận quý: doanh thu, biên gộp, LNST (data/textile-financials.json, 31 quý 2019Q1..2026Q3, 9 mã).

## 4. Phân ngành và mã
data/textile-financials.json: yarn (STK, ADS), garment (TCM, TNG, MSH, HTG, VGG), holding (GIL, VGT; hỗn hợp: GIL có BĐS KCN, VGT là mẹ Vinatex). Chỉ nhóm may mặc có đủ 5 mã; sợi chỉ 2 mã (<3), holding bị méo -> KHÔNG tách phân ngành riêng. Đề xuất: 1 view chính "Dệt may" = may mặc xuất khẩu (TNG, MSH, TCM, VGG, HTG) + sợi (STK, ADS) làm rổ chung 7 mã; GIL, VGT loại khỏi tính pha lợi nhuận (hoặc để làm tham chiếu). Mã M10 không có trong file tài chính; chưa có dữ liệu, bỏ.

## 5. Chế độ: `cycle`
Ngành phụ thuộc đơn hàng nhập khẩu của Mỹ/EU và có chu kỳ rõ (2021 đỉnh, 2023 đáy, 2024-26 hồi phục), giá cổ phiếu nhạy chính sách thuế. Không phải ngành tăng trưởng cấu trúc ổn định -> dùng cycle; mức tăng trưởng rộng (6-7%/năm) chỉ làm xu hướng nền.

## 6. Lỗ hổng, blocker, câu hỏi phương pháp
- Không có chuỗi đơn hàng (order book) thật; data/textile/orders.json chỉ có tồn kho 7 thương hiệu theo quý thưa (không thành chuỗi). Chỉ báo "đơn hàng" phải suy gián tiếp qua tồn kho bán lẻ và nhập khẩu đầu vào.
- Tổng nhập khẩu may mặc Mỹ (OTEXA) không có chuỗi tháng; chỉ có 5 HS qua Wi -> partial. data/textile/trade.json chỉ số năm/ nửa năm từ báo chí. Cần nguồn tốt hơn nếu có (OTEXA/USITC DataWeb cần đăng nhập).
- Xuất khẩu VN chỉ từ 2019 (trước đó chưa có trong repo); nhập khẩu từ 2015. Chuỗi hàng hóa TQ chỉ từ 2022.
- Chưa có tỷ giá USD/VND chuỗi tháng dài (macro_fx_daily chỉ tới 09/2026, cửa sổ ngắn) và chưa chuẩn hóa chuỗi lương tối thiểu (data/textile/inputs.json: bậc thang theo ngày hiệu lực).
- Giá bông ICE (Wi, 2023+) không dùng vì ngắn hơn IMF 2015+; IMF Cotlook A khác định nghĩa ICE No.2, không ghép.
- Câu hỏi: (1) bù mùa vụ Tết bằng yoy 3 tháng hay tổng hai tháng 1-2? (2) xử lý Covid 2020-21 trong thang pha (ngoại lai) hay đặt nhãn sự kiện; (3) có để thuế đối ứng Mỹ 2025-26 làm chỉ báo sự kiện riêng không.

## 7. Quyết định (agent cấu hình, 10/12/2026) - scripts/cycle_configs/textile.py
- Chế độ `cycle`; một view `all` = 7 mã (TNG, MSH, TCM, VGG, HTG, STK, ADS); GIL, VGT loại khỏi tính pha; không tách sợi (2 mã). HTG nằm trong rổ, VGT (mẹ, hợp nhất HTG) bị loại để không trùng.
- Op điều khiển pha: `vn_exp_textile` (yoy 3 tháng, lag 1, confirm 3, band g 3%, band d 2%). Tết (8 tháng), Covid 2020-04/05 và 2021-07..10, thuế đối ứng Mỹ 2025-04/08 gắn cờ `flag` trên op và chỉ báo xuất khẩu/sản lượng; không xóa, không nội suy.
- Vai trò chỉ báo do validation quyết: nhập khẩu đầu vào, tồn kho/doanh số Mỹ, bán lẻ Mỹ, EU nhập khẩu, Mỹ HS 6204, sản lượng may đều có độ trễ tốt nhất 0 -> nhãn `coincident`. Chỉ `cotton_price` giữ `leading` (lag 3 chỉ với doanh thu; không đạt với biên/LNST).
- Kết quả: input_imports -> doanh thu r 0,67 và LNST r 0,82 (supported, lag 0); eu_imports -> doanh thu r 0,86; us_imp_6204 -> doanh thu r 0,80; us_inv_sales -> LNST r -0,50 và biên r -0,41 (supported, lag 0). Chưa có chỉ báo nào dẫn trước đáng tin trên chuỗi 27 quý.
- Chưa đưa vào: tỷ giá USD/VND, lương tối thiểu vùng, đơn hàng thật (không có chuỗi tháng đủ dài).
