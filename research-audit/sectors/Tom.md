# Audit nghiên cứu: Tôm (Tom/, khóa chu kỳ seafood, view shrimp)

Ngày 2026-12-11. Audit chỉ đọc, tĩnh (không chạy trình duyệt). Chi tiết: `Tom.audit.json`.

## Cấu trúc trang
- 5 tab lớn: mt1 Tổng quan (Bản đồ ngành, Triển vọng) · mt2 Bức tranh ngành (Thị trường thế giới, Thị trường Việt Nam, Sản lượng doanh nghiệp FMC, Chính sách) · mt14 Tài chính ngành (Tài chính ngành, Doanh nghiệp niêm yết, Định giá) · mt7 Chủ đề nóng · mt15 Chu kỳ ngành (gắn động).
- Inventory: 50 mục chart/nhóm chart (11 chart Bức tranh ngành, 6 FMC, 6 chính sách mới + khối cũ, ~22 chart tài chính, 5 định giá, 8 chu kỳ), 9 bảng, 7 khối chữ lớn.
- Bốn chart tôm 10T/2026, 2T/2026 là số hardcode VASEP (ts-12, ts-21, ts-23).

## Điểm trước (53/100)
| Mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 11/20 | 2 bản số FMC Q1-Q2, MPC loại khỏi ts-06, khô đậu IMF 2 tháng cuối nghi sai, hardcode lỗi thời |
| Logic kinh tế | 11/20 | Pha Tôm theo toàn ngành; mode cycle trái khuyến nghị RESEARCH |
| Insight đầu tư | 9/20 | Đánh giá ngành rỗng, thiếu tồn kho và cung tôm |
| Tích hợp Bức tranh x Chu kỳ | 9/20 | 2/6 chỉ báo khớp chart gốc, 2 khớp một phần, 2 không |
| Quant | 6/10 | Phương pháp chặt, mẫu 3 mã nên phần lớn insufficient |
| Viz | 4/5 | Có phân biệt số sơ bộ ở ts-72; nhãn kỳ lỗi thời |
| Cross-tab | 3/5 | Link tốt ở ts-05; Chu kỳ lộ view Cá tra |

## Chu kỳ ngành
- Op view Tôm = kim ngạch XK thủy sản cả nước (proxy), tôm chỉ 37-43% (2024-06 41%, 2026-10 37%).
- yoy3m 2026-10: tôm +2,0% vs toàn ngành +8,6%; 2026-11: +2,3% vs +10,7%. Pha 2026-11 "expansion" là của cả ngành.
- Kiểm định Tôm: chỉ 1 cặp supported (seafood_export_total -> doanh thu, r 0,796, n=27). Chỉ báo chi phí dấu ngược (fishmeal -> LNST r +0,281). Backtest pha: mọi ô insufficient.

## Truy xuất 6 chỉ báo view Tôm
| Chỉ báo | Chart gốc | Kết quả |
|---|---|---|
| seafood_export_total | chMkt (ts-10), mt2 > Việt Nam | KHỚP 95/95 tháng |
| shrimp_export_value | ts-72 | Khớp giá trị, mất cờ digitized/preliminary |
| us_shrimp_value_vn | ts-70 một phần | LỆCH: 40,72 vs 12,66 tr USD (2023-01), thêm HTS 1605 |
| shrimp_price_camau | chShrimp (ts-20) | Khớp từ 2023-11 (chart ngắn hơn chỉ báo) |
| soymeal_usd | ts-74 (CBOT) | LỆCH chuỗi và số (2026-09: 488 vs 355) |
| fishmeal_usd | không có | Không chart gốc |

## Phát hiện chính
**P0**
- T01 Pha Tôm bởi chuỗi toàn ngành, tôm chậm hơn ngành 6-8 đ.p. (ghi trên). Cần cờ divergence.
- T02 Khô đậu IMF 2026-09/10 = 488,27/488,26 (+33%, gần bằng nhau) trong khi CBOT 355/348.
- T03 ts-06 biên gộp Tôm bỏ MPC (57% doanh thu Q3/2026): Q3/2026 16,26% vs cả nhóm 13,25%; chiều thay đổi YoY ngược nhau (+0,9 vs -2,4 đ.p.).

**P1**
- T04 FMC Q1/Q2/2026 hai bản số (doanh thu 1.391,5 vs 1.398,5; lãi gộp 93,7 vs 100,7).
- T05 ts-60 lệch consensus/BCTC: MPC LNST 6T 415 vs 422,9/407,9; kế hoạch MPC 974 vs 1.104,5; CMX có kế hoạch 140. Auto-fix được.
- T06 LNST hợp nhất (finance) vs cổ đông mẹ (chu kỳ): Q2/2026 414,6 vs 375,0.
- T07 Đồng Tháp 107,5 lặp 8 quan sát; Cà Mau +21% từ 6/2026.
- T08 Nhãn "8T", "9T", "VHC +56% tháng 8" lỗi thời trong khi dữ liệu tới 10-11/2026; ts-12 "1,315 tỷ +13,5%" vs 1.263,6 tr (+7,7%).
- T09-T11 Truy xuất: định nghĩa tôm Mỹ, cờ chất lượng, bột cá không chart.
- T12-T13 Quant và logic chu kỳ: 3 mã, MPC chi phối; mode cycle trái RESEARCH; Ecuador/Ấn Độ chưa thành chỉ báo.
- T14 Đánh giá ngành rỗng, catalyst-board không nạp.
- T15 Định giá dùng rổ 7 mã Thủy sản (tôm chỉ 30,4% vốn hóa) trên dashboard Tôm; bằng chứng insufficient.

**P2** T16 hai số cho cùng 10T (+12,1% vs +11,0%); T17 kết luận tĩnh/chung chung; T18 cột "Khác" ghép hai nguồn; T19 Chu kỳ lộ view Cá tra.

## Sửa an toàn (auto_fixable)
T05, T06, T07, T08, T15, T16, T17, T18: sửa nhãn/văn bản/ghi chú trong `Tom/index.html`, `seafood-dashboard.js`, `seafood-finance.js`, không đụng chart, không cần dữ liệu mới.

## Cần người dùng xem (không bỏ)
- Vị trí ts-41..44, 50 sau khi shrimp-policy.js dựng ts-cs-01..06.
- ts-fin-pool, ts-fin-map, ts-fin-levdist, ts-fin-breadth với nhóm chỉ 3 mã.
- Nhãn đơn vị CBOT bã đậu nành ở ts-74.

## Ứng viên tinh gọn (chỉ chữ/bảng)
ts-t1/t2/t4 (đã thu gọn), ts-02 cũ, chart-insight lặp số, ts-42/ts-44 bảng, ghi chú ts-12 lỗi thời.

## Hạn chế
- Không mở trình duyệt (máy chủ cục bộ bị từ chối): bố cục suy ra từ code.
- Không tải dữ liệu mới, chưa đối chiếu BCTC gốc; 4 chỉ báo cá tra ngoài phạm vi.
