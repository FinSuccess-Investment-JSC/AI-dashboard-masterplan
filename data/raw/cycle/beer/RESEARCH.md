# Bia (key beer) — nghiên cứu chu kỳ và dữ liệu (10/12/2026)

## 1. Chuỗi kinh tế
Cầu bia = thu nhập khả dụng + du lịch/ăn uống ngoài nhà (kênh on-trade ~ phần lớn sản lượng, Euromonitor) → sản lượng (volume) → giá bán (ASP, nâng giá thường mỗi 1-2 năm, nhạy với thuế TTĐB) → giá vốn (malt/lúa mạch, nhôm lon, giấy, tỷ giá, thường mua kỳ hạn nên trễ 2-3 quý) → biên gộp → LNST → dòng tiền (vốn lưu động nhỏ, cổ tức cao) → cổ phiếu. Doanh thu do người tiêu dùng trả; SAB/BHN gần như không phụ thuộc tín dụng hay đầu tư.
Cú sốc chính là chính sách, không phải chu kỳ hàng hóa: Nghị định 100 (xử phạt nồng độ cồn, 01/2020), COVID 2020-22, tiêu dùng yếu 2023-24 (sản lượng 2020 -14%, 2023 -10%, 2024 -2% yoy), thuế TTĐB bia lộ trình 2026→2031 từ 65% lên 90% (Luật 66/2025; tham số `tt-beer-span` trong data/beer/policy). Sản lượng NSO: 2018 ~4,6 tỷ lít (thiếu T3), 2019 5,09, 2020 4,35, 2021 4,51, 2022 5,06, 2023 4,53, 2024 4,43, 2025 4,63; 2026 11 tháng tăng ~+15% yoy từ Q1.
Phân biệt: chu kỳ kinh doanh = sản lượng/doanh thu; chu kỳ lợi nhuận = biên (giá nâng, malt, nhôm, tỷ giá; biên gộp SAB+BHN 27,9% Q1/2024 → 35,8% Q4/2025); giá cổ phiếu thường đi trước, phản ứng với tin chính sách/TTĐB hơn là sản lượng.

## 2. Chỉ báo (data/raw/cycle/beer/series/*.json)
| id | vai trò | chiều | trễ công bố | nguồn | phủ | status |
|---|---|---|---|---|---|---|
| beer_output | coincident | + | ~35 ngày (NSO 6 hàng tháng sau) | NSO | 2018-01..2026-11 (thiếu 2018-03) | actual |
| iip_bev | coincident | + | 35 | NSO (IIP đồ uống %YoY, gồm cả nước ngọt) | 2019-01..2026-11 | actual |
| retail_total | coincident | + | 35 | NSO (bán lẻ + dịch vụ danh nghĩa) | 2018-01..2026-11 | proxy |
| tourists | leading (cầu on-trade) | + | 35 | NSO; đã chuẩn hóa đơn vị nghìn→lượt trước 2019-06 | 2018-01..2026-11 | actual |
| cpi_bev | coincident (ASP proxy) | + | 35 | NSO CPI đồ uống & thuốc lá | 2019-01..2026-11 (thiếu 2019-03, 2020-03) | proxy |
| input_barley | leading biên | - | ~38 | IMF/FRED PBARLUSDM | 2018-01..2026-10 | actual |
| input_aluminum | leading biên | - | ~38 | IMF/FRED (LME) | 2018-01..2026-10 | actual |
| usdvnd | leading biên | - | 1 | NHNN tỷ giá trung tâm | 2018-01..2026-11 | actual |
| rev_sab_bhn | lagging (xác nhận) | + | 30 | BCTC (composite, có formula) | 2019Q1..2026Q3 | actual |
| gm_sab_bhn | lagging (xác nhận) | + | 30 | BCTC (composite, có formula) | 2019Q1..2026Q3 | actual |
Kiểm tra sơ bộ: tương quan yoy sản lượng quý với yoy doanh thu SAB+BHN cùng quý 0,79 (n=27); lag 1-2 quý ~0 (không có độ dẫn trước ở mức doanh thu). Nghĩa là sản lượng là chỉ báo đồng thời, giá đầu vào mới là biến dẫn dắt biên (chưa kiểm định, cần builder kiểm tra lag).

## 3. Đề xuất
- Mode: `momentum` (động lượng sản lượng beer_output yoy3m + hướng thay đổi). Lý do: nhu cầu cấu trúc, ít chu kỳ; biến động chủ yếu do cú sốc chính sách/COVID, 4 pha kinh tế không ổn định (chỉ ~2 lần suy giảm trong 2018-2026, n quá ít cho backtest theo pha). Chu kỳ hàng hóa thuộc về biên, không về volume.
- op đề xuất: `beer_output` (yoy3m, mùa vụ mạnh: Tết, hè), thay thế/kết hợp `iip_bev` nếu cần chuỗi sạch từ 2019. Hiển thị phụ: biên gộp và cost index (barley, aluminum, usdvnd).
- Phân ngành: không tách theo mô hình; mã thật trong data/beer-financials.json: SAB, BHN (brand); SMB, BSQ, BSL, WSB, BSP, BSH, SBL, HAD, THB (plant); HAT (trade). Chỉ SAB, BHN là mã đại diện cho cổ phiếu; plant là công ty con/liên kết (SAB: SMB, BSQ, BSL, WSB, BSP, BSH; BHN: HAD, THB, HAT), thanh khoản thấp, nhiều mã UPCoM, tương quan cao với mẹ. Một view duy nhất "Bia" (SAB, BHN, rổ plant tách riêng không tính độc lập). THB trong danh sách là Bia Thanh Hóa thuộc Habeco, không phải THACO.

## 4. Lỗ hổng và blocker
- Không có chuỗi tiêu thụ bia hàng tháng; NSO chỉ có sản lượng sản xuất (gồm xuất khẩu ít, không tính nhập khẩu). Kirin chỉ có năm (tiêu thụ 2014-2024), HS 2203 Comtrade tới 2023.
- Không có chuỗi giá bán/ASP (CPI đồ uống & thuốc lá là proxy kém, lẫn thuốc lá); không có chuỗi giấy; nhập malt chỉ hàng năm (Comtrade HS 1107).
- Chưa có giá bia từng hãng; sản lượng/thị phần SAB, BHN do công ty công bố thủ công (data/beer-manual.js còn thiếu vol/shr/rnav).
- Chỉ ~8 năm dữ liệu, 31 quý lợi nhuận: validation yếu, nhiều khả năng verdict `insufficient`.
- Quy tắc `known` NSO ước bảo thủ ngày 6 tháng sau; thực tế đợt 2018-2019 công bố sớm hơn.

## 5. Câu hỏi phương pháp
1. Dùng beer_output yoy3m (coincident) làm op có chấp nhận được khi nó đồng thời với doanh thu, nên cần chỉ báo dẫn từ input cost cho biên?
2. Mask COVID (2020-2022) cho tourists/retail?
3. Hiệu chỉnh mùa vụ Tết (tháng 1-2) trong yoy3m?
4. Cú sốc TTĐB 2026-2031 là chế độ mới: bắt đầu cửa sổ validation riêng?

## Quyết định (agent cấu hình 10/12/2026)
- Mode `momentum`; op = `beer_output` (NSO, yoy3m), một view "Bia" (SAB, BHN); plant/công ty con không vào rổ (thanh khoản thấp, tương quan cao với mẹ).
- 7 chỉ báo: tourists (leading, giả thuyết), retail_total, iip_bev, cpi_bev (coincident), input_barley, input_aluminum, usdvnd (cost, hướng -1 cho LNST/biên, +1 cho doanh thu). rev/gm_sab_bhn là chuỗi BCTC để đối chiếu, không dùng làm chỉ báo (vòng tròn với mục tiêu).
- Covid, Tết, Nghị định 100 gắn cờ `flag` từng tháng, giữ số thật; không mask, không cửa sổ riêng (mẫu quá ngắn). Thuế TTĐB 2026-2031 chỉ ghi chú (chưa đủ quan sát sau thay đổi).
- Kết quả validation (n=27 quý): chỉ iip_bev lag 0 supported với doanh thu và LNST (đồng pha, gồm nước ngọt); các chỉ báo còn lại weak; chi phí đầu vào không cho thấy độ dẫn biên rõ.
