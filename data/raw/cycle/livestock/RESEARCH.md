# Chăn nuôi (livestock): nghiên cứu chu kỳ và dữ liệu (10/12/2026)

## Chuỗi kinh tế
Cầu thịt (hộ gia đình, siêu thị, chế biến) kém co giãn -> giá heo hơi do CUNG quyết định: tổng đàn/đàn nái (độ trễ ~10 tháng từ nái đến heo thịt), dịch tả heo châu Phi (ASF) cắt cung, nhập khẩu thịt (HS 0203) và buôn lậu. Doanh nghiệp: DBC/BAF/HPA bán thức ăn + con giống + heo thịt (khép kín); MML bán thịt mát/chế biến; HAG bán heo thịt + trái cây. Doanh thu = sản lượng heo bán x giá heo (+ thức ăn). Biên = giá heo - chi phí thức ăn (60-70% giá thành, bám ngô/khô đậu nhập khẩu, quy VND qua tỷ giá) - thú y/dịch bệnh. Chu kỳ heo kiểu "cobweb": giá cao -> tái đàn (đàn nái tăng) -> 8-12 tháng sau dư cung -> giá xuống -> loại nái -> thiếu cung. Biến đổi TRƯỚC lợi nhuận: giá heo, spread heo/thức ăn, đàn heo yoy; giá cổ phiếu thường đi trước giá heo 2-4 tháng (kỳ vọng). Phân biệt: chu kỳ kinh doanh = giá heo + spread; chu kỳ lợi nhuận = trễ ~1 quý (tồn kho đàn, giá thức ăn đã mua); chu kỳ cổ phiếu đi trước.

## Chỉ báo đề xuất (data/raw/cycle/livestock/series/)
| id | vai trò | chiều | trễ | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| hog_price | coincident (giá bán) -> OP chính | + | ~1 ngày | Wi/WiData bảng giá hàng hóa | 2018-01..2026-11 M (trước ~2023-08 chỉ 1 điểm cuối tháng) | actual |
| hog_feed_ratio | coincident (biên người nuôi) | + | 3 ngày | tính từ 4 chuỗi dưới | 2020-01..2026-11 | proxy (tỷ trọng 60/40 quy ước) |
| feed_cost_vnd | leading (chi phí) | - | 3 ngày | WB Pink Sheet + NHNN | 2020-01..2026-11 | proxy |
| maize_usd, soymeal_usd | leading (đầu vào) | - | 3 ngày | WB Pink Sheet | 2015-01..2026-11 | actual |
| herd_pig_yoy | leading (cung 6-10 tháng) | - | ~6 ngày | NSO (nhập tay có kiểm) | 2025-01..2026-10 (20 điểm) | partial |
| feed_output | coincident (cầu thức ăn = đàn thực) | + | 6 ngày | NSO | 2018-01..2026-11, nhiều tháng trống | actual |
| imp_corn_q, imp_soy_q | coincident/leading nhẹ (nhu cầu nguyên liệu) | + | 9 ngày | Hải quan biểu 2N | 2019-01..2026-11 | actual |
| fin_all_revenue/gross/gm/npat | lagging (xác nhận) | + | ~40 ngày | VNDirect BCTC | 2021Q1..2026Q3 (DBC+BAF+MML+HAG) | actual |

Có sẵn trong repo nhưng chưa chép: sản lượng thịt heo/gia cầm quý (12 điểm, 2025-2026), ASF (ổ dịch, heo tiêu hủy; 2-3 điểm), nhập khẩu thịt heo HS0203 (22 điểm), giá heo ba miền hằng ngày (từ 27/10/2026), USDA PSD heo/ngô năm.

## Chỉ báo điều khiển pha (op) đề xuất
`hog_price` (g = YoY 3 tháng, d = đổi hướng), vì doanh thu/biên DBC/BAF/MML/HAG bám trực tiếp giá heo; `hog_feed_ratio` làm xác nhận biên khi đủ lịch sử (từ 2020). Lag kiểm định riêng từng chỉ báo (giá heo -> doanh thu 0-1 quý; feed_cost -> biên gộp 1-2 quý).

## Phân ngành, mã, chế độ
Chế độ: `cycle` (giá heo dao động mạnh 32-78 nghìn/kg, rõ chu kỳ 2018-19 ASF, 2021-22, 2025-26). Không đủ mã để phân ngành: data/livestock-financials.json chỉ có DBC, BAF, HPA (nhóm chain, HPA chỉ từ 2025Q1), MML (meat), HAG (mixed, đa ngành chuối/sầu riêng). Mỗi nhóm <3 mã -> đề xuất MỘT view "all" (DBC, BAF, MML, HAG; HPA chỉ làm mã tham chiếu vì thiếu lịch sử). Thức ăn thuần và gà/trứng không có mã riêng (PAN, MPC... không có trong dữ liệu).

## Lỗ hổng / blocker
- Giá heo trước ~2023-08 chỉ 1 điểm/tháng (giá cuối tháng) -> nhiễu; không có giá heo ngày dài hạn; tháng 12/2026 chưa đủ.
- Đàn heo yoy chỉ 20 tháng; chưa có chuỗi đàn nái, tổng đàn quý dài (NSO có trong báo cáo quý, cần nhập tay hoặc Wi). Không đủ để kiểm định lead 10 tháng.
- ASF và nhập khẩu thịt quá ít điểm; không dùng làm chỉ báo pha.
- Chỉ 4 mã có đủ BCTC (23 quý chung, từ 2021Q1 do BAF) -> backtest cổ phiếu yếu, cỡ mẫu chu kỳ độc lập nhỏ (~2-3 chu kỳ); DBC có mảng BĐS, HAG đa ngành làm nhiễu.
- NSO feed thiếu một số tháng (T1/T2 gộp), không nội suy.

## Câu hỏi phương pháp
1. Chấp nhận mốc pha dựa trên giá heo khác định nghĩa trước/sau 2023-08 hay chỉ dùng chuỗi từ 2023-08?
2. Tỷ trọng 60/40 ngô-khô đậu: giữ quy ước hay bỏ composite, chỉ dùng ngô và khô đậu riêng?
3. Cần lấy thêm tổng đàn/đàn nái từ NSO quý (qua Wi) để có lead dài hơn?

## Quyết định (agent cấu hình, 10/12/2026)
- Chế độ `cycle`; MỘT view `all` (DBC, BAF, MML, HAG); HPA chỉ tham chiếu (BCTC từ 2025Q1). Config: scripts/cycle_configs/livestock.py.
- op = `hog_price` (xác nhận bằng `hog_feed_ratio` ở lớp chỉ báo). Pha trên YoY 3 tháng, so với 6 tháng trước (lag 6), xác nhận 2 kỳ, ngưỡng 5%/5%. Thử lag 1-3 cho 10-14 sự kiện nhiễu (đảo chiều liền nhau); lag 6 cho 8 sự kiện phù hợp nhịp heo 2-3 năm.
- Câu hỏi 1: giữ toàn chuỗi 2018+, các tháng trước 2023-08 gắn cờ `flag` (giá chốt cuối tháng), không ghép/nội suy.
- Câu hỏi 2: giữ composite 60/40 nhưng gắn `status: proxy` + `formula` ghi rõ giả định; đưa thêm ngô và khô đậu riêng.
- Câu hỏi 3: chưa lấy thêm đàn nái/tổng đàn NSO quý (lỗ hổng); `herd_pig_yoy` giữ làm chỉ báo partial, validation `insufficient`.
- Validation (n=20-27 quý): chỉ chi phí thức ăn/ngô/khô đậu -> thay đổi biên gộp là `supported` (lag 0-1, ngược chiều); giá heo và spread -> doanh thu/LNST `weak`; đàn heo `insufficient` (n<=6).
