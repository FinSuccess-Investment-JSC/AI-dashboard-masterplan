# Audit Hóa chất (Xút-clo) - Phase 1-3, chỉ đọc

Ngày 11/12/2026. Trang `Xut-clo/`, khóa chu kỳ `chloralkali`. Chi tiết: `Xut-clo.audit.json`.
Chưa mở trình duyệt; mọi nhận định dựa trên đọc code và đối chiếu file dữ liệu trong repo.

## Cấu trúc
- mt1 Tổng quan: bản tin dữ liệu (4 tile) + chuỗi giá trị P4/xút/clo (sơ đồ).
- mt2 Bức tranh ngành: 01 P4, 02 Xút, 03 Clo, 04 Chính sách (6 module). Khoảng 36 chart/KPI.
- mt14 Tài chính ngành: 01 Tài chính (22 chart), 02 DN niêm yết, 03 Định giá (engine vbt).
- mt15 Chu kỳ (chèn động): 1 view "Hóa chất cơ bản" (CSV, HVT, DGC), 6 chỉ báo. mt7 Chủ đề nóng: tin, không chart.
- Tổng 71 mục chart/nhóm chart trong JSON.

## Điểm trước (51/100)
| Hạng mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 12/20 | Giá khớp 33/34 điểm; LNST hợp nhất/mẹ lẫn, giá điện 2 phiên bản, Q1/2024 hai giá |
| Logic kinh tế | 11/20 | Cơ chế điện-muối-quặng đúng; pha "Ổn định" ở yoy −27%, DGC (P4) trộn xút |
| Insight đầu tư | 8/20 | Assessment rỗng, news impact chỉ liệt kê biến số, không forward earnings |
| Tích hợp Bức tranh x Chu kỳ | 7/20 | 2/6 chỉ báo có chart gốc đầy đủ |
| Quant | 6/10 | Phương pháp chặt; aggregate DGC chi phối, n=5 sự kiện |
| Viz | 4/5 | Khung nhất quán, nguồn rõ |
| Cross-tab | 3/5 | Số điện/cơ cấu chi phí/XK DGC không đồng nhất |

## Truy xuất chỉ báo Chu kỳ -> chart Bức tranh ngành
| Chỉ báo | Chart gốc | Kết quả đối chiếu |
|---|---|---|
| naoh_cn_spot | xc-15, xc-16 (mt2 › 02) | Khớp 33/34 điểm; Q1/2024 782 (quý) vs 852 (tháng); 17/25 điểm quý ghi ngày mùng 1 |
| p4_cn_spot | xc-51, xc-52 (mt2 › 01) | Khớp; Q1/2024 24.260 vs 22.660 (7%); role "coincident" nhưng kiểm định ở lag 2-3 |
| iip_mfg, iip_textile | KHÔNG có | weak (r 0,24 / 0,06) |
| naoh_import_vn | xc-11/13 (chỉ tách rắn/dung dịch) | Khớp số; tháng 2019 lệch năm +5,7%, 2020 +4,9%; dừng 12/2023 |
| evn_tariff | xc-41, KPI, xc-cs-01 | Chart 2.159,9 (QĐ 2892) vs Chu kỳ 2.204,07 |

## Phát hiện chính
**P0**
- XC-01: cấu hình Chu kỳ đảo mã 23000/23003, nên "LNST cổ đông mẹ" thực là hợp nhất (Q3/2026 631,3 vs mẹ 591,9; +6,7%). Sửa an toàn, chạy lại builder.
- XC-02: pha "Ổn định" khi giá xút −27% so cùng kỳ suốt 8 tháng; "Phục hồi" khi LNST −30%. Nhãn mô tả gia tốc, không mô tả mức.
- XC-03: kiểm định xút-P4 -> lợi nhuận chạy trên tổng hợp mà DGC chiếm 80-90% LNST; xút và P4 tương quan 0,71. Ex-DGC LNST +78% (Q2/2026) khi giá xút −24%.

**P1**
- XC-04 nhãn "cuối quý" sai cho 17/25 điểm; XC-05 giá điện hai phiên bản; XC-06 số/ngày gõ cứng lỗi thời (Nghi Sơn Q4/2026, "80% XK" vs 69%).
- XC-07 điện 30/35/48/50% chi phí và 2.216 vs 3.360 kWh/t không hòa giải; XC-08 nhóm DGC gắn nhãn "Dự án Nghi Sơn".
- XC-09 LNST mỗi nơi một cơ sở (CSV mẹ, DGC hợp nhất trong news/policy); XC-10 IIP không chart.
- XC-12 tín hiệu chậm hơn LNST ở 2/4 sự kiện (gần nhất −104 ngày); XC-13 rổ 3 mã (DGC 82% vốn hóa), 3 bucket định giá khác nhau, "Insufficient Evidence".
- XC-14 thiếu spread xút−điện/utilization/tồn kho/forward; XC-15 KPI P4 so cùng kỳ lệch 11 tháng; XC-16 công suất/cầu ba mức; XC-17 impact chung chung.

**P2**: XC-18..24 (nhãn role, trùng giá điện 3 nơi, 7,2 vs 7,3, cảnh báo dòng tiền, độ tươi tin, upside 1 CTCK, nồng độ xút).

## Tự sửa được (không cần dữ liệu mới, không đụng chart)
XC-01 (+ rebuild), XC-04, XC-06, XC-08, XC-15, XC-18, XC-21, XC-24.

## Ứng viên tinh gọn (chỉ chữ)
Insight module Chính sách lặp số chart; foot công thức lặp ở xc-fin-*; lead xc-00; notes Chu kỳ lặp.

## Cần người dùng xem
Giữ nguyên, không đề xuất bỏ: xc-34 (chỉ HVT), ảnh chụp FPTS 2024 (xc-43/58/59/60), chart tuần, xc-fin-levdist/map/pool với 3 mã, nồng độ Sunsirs.

## Giới hạn
Chưa kiểm tra hiển thị trình duyệt; chưa chạy lại builder; tỷ giá 7,1 CNY/USD là ước tính.
