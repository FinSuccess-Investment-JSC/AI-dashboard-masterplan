# Audit Thủy sản (Ca-tra + Tom, khóa chu kỳ `seafood`) - 11/12/2026

Chỉ đọc. Chi tiết đầy đủ: `Thuy-san.audit.json`. Không chạy trình duyệt (xem Hạn chế).

## Cấu trúc
- `Thuy-san/index.html` chỉ là trang chọn, chuyển sang `Ca-tra/` hoặc `Tom/`.
- Hai trang dùng chung khung: mt1 Tổng quan, mt2 Bức tranh ngành (Cung-Cầu), mt3 Giá-Chi phí-Margin, mt4 Policy, mt10 Thuế và PVTM, mt14 Tài chính ngành, mt7 Chủ đề nóng, mt15 Chu kỳ ngành (một config, hai view `pang`/`shrimp`).
- Số chart: 80 mục trong inventory, gồm 26 chart lõi, 38 thẻ `pg-*` (module Cá tra), 7 chart Tôm (`shm-*`, policy, FMC), 5 khối chu kỳ, định giá/backtest, consensus và tài chính ngành. Trang không có `<canvas>` tĩnh, chart do JS dựng.

## Truy xuất 10 chỉ báo chu kỳ về chart Bức tranh ngành
| Chỉ báo | Chart gốc | Kết luận |
|---|---|---|
| pang_raw_price | chPang (mt2), chPangSpread, chFeedIdx | LỆCH phiên bản: chart VASEP điểm giữa (2019+), chu kỳ WiData 74384 số nguyên (2016+); 94/95 tháng khác (2026-11: 36,75 vs 35) |
| pang_fry_price | chFryLead | Khớp 42/42; nhưng chPang vẽ cá giống VASEP 54,0 vs 45 (2026-11) |
| pang_export_value | pg-201 | Khớp (223,1 ước tính) |
| us_pang_fillet_value | pg-101 | KHÁC chUsShare (WiData HS0304: 48,26 vs 12,68 triệu USD, 3,8 lần) |
| seafood_export_total | chMkt, KPI | Khớp 95/95 |
| soymeal_usd / fishmeal_usd | chFeed, chFeedIdx, pg-303 | Khớp (làm tròn); Tom shm-feed là CBOT futures, khác |
| shrimp_export_value | shm-vnx | Khớp 35/35 |
| us_shrimp_value_vn | shm-imp | KHÁC (FOSS 0306+1605 54,6 vs 0306 thô 18,7 triệu USD) |
| shrimp_price_camau | chShrimp | Khớp 37/37 (chart từ 2023-11, chu kỳ từ 2022-01) |

Không chỉ báo nào thiếu hoàn toàn chart gốc, nhưng 3/10 khác định nghĩa/phiên bản.

## Findings chính
P0
- TS-01 Giá tôm Đồng Tháp (VASEP) đứng yên 107,5 suốt 12 điểm (2025-12-18..2026-12-04); catalyst "Tôm nguyên liệu rẻ" và câu "từ đỉnh 146 về 107,5" dựa vào chuỗi này, trộn đỉnh Cà Mau. Cà Mau thực 115 vs 132 = -12,9% (sửa an toàn).
- TS-02 Pha view Tôm = pha xuất khẩu toàn ngành (+10,7% yoy3m, "expansion") trong khi kim ngạch tôm +2,3%, Mỹ -8,4%, giá Cà Mau -12,9%.
- TS-03 MPC doanh thu quý 2026 bất thường (5.706 / 1.849 / 4.742 tỷ), chiếm 40-71% doanh thu nhóm tôm, kéo biên nhóm Q2 lên 17,45%; chưa đối chiếu BCTC.

P1
- TS-04 Hai phiên bản giá cá tra/giống giữa chart và chu kỳ.
- TS-05 Insight "25-33 nghìn đ/kg, cung ổn định" lỗi thời (nay 35-36,75) và trái cơ chế chu kỳ.
- TS-06 Thức ăn 84% giá thành (chart/Funan) vs 50-70% (config chu kỳ); rổ thức ăn có bột cá 15% nhưng cơ cấu thức ăn không có.
- TS-07/08/09 Nhãn kỳ hardcode lệch dữ liệu: "Lũy kế 8T" trong khi số tính đến 10T (Mỹ -1,5% vs +1,5% ở 8T); chVasep sub 9T/tiêu đề 10T; đã có số 11T; "ANV biên gộp Q2 16,1%" khi Q3 là 19,5%.
- TS-10 Ba định nghĩa "Mỹ nhập từ VN" cùng nhãn.
- TS-11/12/15 Quant: giá giống chưa kiểm với giá cá tương lai (lag_range [0,6] < 6-8 tháng); giá cá WiData làm tròn bước ≈ band_g 3%; kỳ cuối là số sơ bộ (known 2026-12-25 > ngày build).
- TS-13 Bức tranh ngành không đọc pha từ Chu kỳ; headline "thức ăn đắt ép cá tra" mâu thuẫn validation (soymeal weak, p_adj 1,0) và ANV Q3 biên tăng dù khô đậu +64% YoY.
- TS-14 "Định giá đã hạ" thiếu giới hạn: backtest "Insufficient Evidence", percentile chỉ 49/109 tháng; P/E 6,70x vs 6,94x giữa hai nguồn.

P2: TS-16 forward P/E trống, TS-17 nhãn/phạm vi, TS-18 validation theo từng mã, TS-19 hardcode không ngày.

## Điểm hợp lệ (giữ)
- Validation có HAC, Holm, bootstrap khối, nhãn mẫu nhỏ: pang_raw_price supported (corr 0,75, n=27, p_adj 0,007), seafood_export_total supported với doanh thu.
- Spread cá tra sau thuế theo DN, đếm ngược POR, bảng dữ liệu kèm chart.

## Scorecard trước: 57/100
Data consistency 11/20, Economic logic 13/20, Investment insight 12/20, Integration 9/20, Quant 6/10, Viz 3/5, Cross-tab 3/5 (lý do trong JSON).

## Ứng viên tinh gọn (chỉ chữ)
ts-02 lặp số đã có ở chart; insight chVasep/chMkt2; khối "Thẻ chủ đề bố cục cũ" mt7; bảng nguồn ts-90.

## Review (chưa hiểu giá trị, giữ nguyên)
chMkt2/chMkt2T/chVasep (số tay); nguồn pg-312; 13 chart GMI; chSectorVal có DBC; tập mã P/E sector 238.

## Hạn chế
Không chạy trình duyệt (server HTTP cục bộ bị từ chối): inventory suy ra từ HTML/JS, vị trí sub-tab runtime của `pg-*` chưa xác nhận; chưa đối chiếu từng điểm `pg-*`/GMI; không dùng dữ liệu mới.
