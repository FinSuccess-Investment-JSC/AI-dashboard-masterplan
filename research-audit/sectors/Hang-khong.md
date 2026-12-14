# Audit Hàng không (Hang-khong, cycle key `aviation`)

Audit chỉ đọc, 11/12/2026. Chi tiết: `Hang-khong.audit.json`. Chưa chạy trình duyệt.

## Cấu trúc trang
- mt1 Tổng quan: bản đồ chuỗi giá trị, 7 mô hình kiếm tiền.
- mt2 Bức tranh ngành: demand, supply, cost, airport, cargo, policy (28 chart/thẻ tĩnh hk-*).
- mt14 Tài chính ngành: 1.1-1.6 (23 chart hk-fin-*), 2.1-2.3 (hk-co-*), Định giá/Consensus (runtime).
- mt7 Chủ đề nóng: tin + 3 thẻ hk-t1..t3 (số hardcode trong index.html).
- mt15 Chu kỳ ngành (sector-cycle.js): 7 chỉ báo, pha điều khiển bởi HK.km (NSO).

## Scorecard trước: 51/100
| Hạng mục | Điểm | Lý do |
|---|---|---|
| Nhất quán dữ liệu | 11/20 | LNST mẹ vs hợp nhất lệch; hardcode sai; số lỗi thời; policy mâu thuẫn hk-t3 |
| Logic kinh tế | 12/20 | Chuỗi rõ nhưng pha khối lượng không bắt chu kỳ biên 2026 |
| Insight đầu tư | 11/20 | Thiếu yield/load factor/chi phí nhiên liệu trên ghế; kết luận chưa lượng hóa |
| Tích hợp Bức tranh x Chu kỳ | 6/20 | Chu kỳ không link chart; Brent không có chart gốc |
| Quant | 5/10 | Covid chi phối, backtest insufficient, survivorship chưa đo |
| Viz | 4/5 | Mất lịch sử fuel/FX, RPK và khách chung trục |
| Cross-tab | 2/5 | Chủ đề nóng/Policy/Tài chính lệch số, khác định nghĩa LNST |

## P0 (ảnh hưởng quyết định)
1. HK-01 Long Thành mâu thuẫn: policy 2.1 "khai thác 0h 24/12/2026, ~86%" vs hk-t3 "không thể hoàn thành 2026, chưa có ngày khai thác thương mại" (88,63%, 25/11).
2. HK-02 hk-t2 ghi thị phần QT hãng Việt "41,4% năm 2025": thực tế 19,4/46,6 = 41,6% (41,4 là khách QT toàn thị trường 2024). Lại so cả năm với Q1; cùng kỳ 6T: 41,7% -> 36,6%.
3. HK-03 hk-t1 "nhiên liệu gấp đôi" lỗi thời: T10 2,08x nhưng T11 +68% (3,799 vs 2,258), ngày 08/12 = 2,958 USD/gal (-34% so TB T10); policy 1.1 còn IATA 190,18 vs hk-t1 154,76.
4. HK-04 "LNST" hai định nghĩa: Chu kỳ dùng cổ đông mẹ, Tài chính ngành dùng hợp nhất. Q3/2026: -21,3% vs -30,0% (3.215,7 vs 3.296,6; Q3/2025 4.088,3 vs 4.706,6).

## P1
- HK-05 Bubble ROE (hợp nhất, VCSH gồm NCI) ghép P/B (mẹ): HVN ROE 55,4% do VCSH mới dương từ 2025Q3.
- HK-06 HVN P/B median 5N = 14,77 (hiện 7,22) méo do VCSH âm; P/B ngành nhảy 3,222 -> 4,818 (2025-07-18 -> 07-25) khi số mã 7 -> 8; percentile "P0-10" không dùng làm tín hiệu (evidence Insufficient).
- HK-07 Chu kỳ không có link sang chart gốc; Brent không có chart.
- HK-08 Raw NSO trên trang còn 7 điểm lỗi (số âm, 37,9...) và đơn vị trộn nghìn/lượt trước 2019-04; cycle đã làm sạch.
- HK-09 Kiểm định có Covid: volume -> doanh thu r 0,85-0,90, ngoài Covid chỉ 0,23-0,30; jet fuel -> gm ngược chiều (+0,37) vs ngoài Covid -0,76; nhãn leading không được ủng hộ.
- HK-10 Phân kỳ pha: HK.km +8,7% "Ổn định" trong khi gm rổ 22,8% -> 11,0%, LNST mẹ -21%. Regime "down" = dấu gia tốc (75/107 tháng).
- HK-11 Backtest pha: 0 supported, 10 insufficient, 10 weak; 3 sự kiện; survivorship chưa đo.
- HK-12 LNST rổ gộp bị HVN chi phối (Q1/2026: 48-52%).
- HK-13 Consensus LNST 2026F HVN 1.130-8.660 (7,7 lần), trung vị trộn báo cáo cũ/mới.
- HK-14 ACV 2026Q3 npat_parent 2.206 > hợp nhất 2.083; HVN Q2/2026 có 3 số (-606, -663, -792).
- HK-15 Chart nhiên liệu/tỷ giá chỉ từ 2025-01 (fuel có từ 2015); NSO chỉ 36 tháng.

## P2
HK-16 vintage NSO; HK-17 RPK và khách chung trục, thiếu cự ly bình quân; HK-18 rổ 8 vs 7 mã (NCT), as_of lệch 1 ngày; HK-19 "so bình quân năm trước" vs IATA yoy.

## Truy xuất chỉ báo Chu kỳ -> chart gốc
| Chỉ báo | Chart gốc | So giá trị | Kết quả |
|---|---|---|---|
| air_paxkm | hk-21 hkRpk (mt2/supply) | 2026-11 = 8263,8969 | Khớp |
| air_pax | hk-21 (đường) | 2026-11 = 4954,1618 | Khớp; raw còn 4 điểm lỗi |
| visitors_air | hk-14 hkVisAir (mt2/demand) | 2026-11 = 1.653.446 | Khớp; raw nghìn/lượt trước 2019-04 |
| air_freight | hk-51 (mt2/cargo) | 2026-11 = 43,0308 | Khớp; raw còn -56,5 và 105,8 |
| jetfuel_usgc | hk-30 hkFuel (mt2/cost) | 2026-10 = 4,483 | Khớp; chart chỉ từ 2025-01 |
| usdvnd_sbv | hk-30 hkFx | 2026-10 = 25634,48 | Khớp; chart thêm 2026-12 (tháng chưa đủ) |
| brent | KHÔNG CÓ | - | Chỉ ở cycle (IATA Brent 92,48 là chuỗi khác) |

## Tinh gọn (chỉ chữ/bảng)
hk-t1..t3 lặp số KPI; insight policy lặp số chart; method-note dài; hk-90 và hk-62 dạng chữ.

## Review (không đề xuất bỏ)
hkChain/hkModels (định tính); hkOtpHeat cột Tổng lệch; hkShare nối nguồn; hk-62; ACV Q3/2026; IATA +71,9%; runtime Định giá/Consensus chưa duyệt từng chart.

## Hạn chế
Chưa xem trình duyệt; chart runtime ở mức nhóm; không kiểm chứng nguồn web; catalyst-board.js không nạp trên trang này.

## Auto-fixable (an toàn, không cần dữ liệu mới, không đụng chart)
HK-02, HK-03 (số hardcode trong index.html), HK-07 (chart_ref trong config), HK-08 (làm sạch ở builder), HK-19 (wording).
