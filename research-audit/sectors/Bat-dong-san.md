# Audit nghiên cứu: Bất động sản dân cư (Bat-dong-san, khóa chu kỳ `re`)

Phạm vi: toàn trang (mt1, mt2 gồm 6 sub-tab, mt14, mt7, mt15 Chu kỳ). Chỉ đọc, dữ liệu trong repo ngày 10/12/2026. Chi tiết: `Bat-dong-san.audit.json`.
Chưa chạy trình duyệt: chart sinh bằng JS (vbt, explorer, peer-valuation, fsv-heat) liệt kê theo mã nguồn.

## Quy mô
- 88 mục chart (tính cả nhóm: Tài chính 22, explorer ~12, vbt ~18, peer-valuation 10, Chu kỳ 18), 9 nhóm bảng, 7 khối chữ lớn.
- Tab Chu kỳ: 8 chỉ báo, 1 chuỗi điều khiển pha, 11 sự kiện chuyển pha, 24 cặp kiểm định.

## Scorecard trước: 56/100
| Mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 12/20 | 3 chỉ tiêu có 2 phiên bản số; hợp nhất vs cổ đông mẹ; bds-02/35 gõ tay. Nhưng số bds-02 khớp data |
| Logic kinh tế | 13/20 | Chuỗi bán hàng -> bàn giao -> LNST rõ; pha điều khiển bằng proxy 47% tổng tín dụng |
| Insight đầu tư | 13/20 | Triển vọng, backlog cover, đáo hạn TPDN tốt; thiếu giá thứ cấp, hấp thụ cả nước, lãi vay tháng |
| Bức tranh x Chu kỳ | 6/20 | 1-2/8 chỉ báo khớp chart gốc; bằng chứng chu kỳ thật nằm ngoài tab Chu kỳ |
| Quant | 5/10 | Holm/HAC/bootstrap/PIT đủ; 0/24 supported, 16/24 mẫu nhỏ, VHM 73% |
| Viz | 4/5 | Nhất quán FISC; vài chart 2 điểm |
| Cross-tab | 3/5 | Deep-link tốt; tên tab cũ trong chữ |

## Truy xuất chỉ báo Chu kỳ -> chart gốc (8 chỉ báo)
| Chỉ báo | Chart gốc trong Bức tranh | Kết quả so sánh |
|---|---|---|
| credit_other (điều khiển pha) | Không có | Proxy = 46,7% tổng tín dụng (9.702.497/20.769.227) vs NHNN: BĐS 25,73%, kinh doanh BĐS ~12%; tăng 26% vs xây dựng +2,1% YTD |
| yield10y | Không có | +217 điểm cơ bản (2,326% -> 4,501%) chỉ hiện ở Chu kỳ; Bức tranh chỉ có refi phẳng 4,5% |
| adv_customers | re-fin-advance, chBacklogCover, bds-02 | Khớp một phần: 125,5 + 55,5 = 181,0 nghìn tỷ = 181.005. Lệch định nghĩa st vs st+lt (182.818) |
| eligible | Không có | 59.073 (2026Q2) cao nhất chuỗi, gấp 5,1 lần cùng kỳ; không chart nào hiển thị |
| txn | chMocTx | Lệch phiên bản: Q3/2024 cycle loại, chart 141.363; thiếu Q3/2026 = 92.004; Q2/2024 150.876 vs 150.785 |
| bond_issuance | chBondIssuance | Lệch: 2026-06 59.901 vs 62.401; 2026-11 2.110 vs 5.250 |
| gdp_re | chGdpRe | Lệch: 2026Q2 113.078,7 vs 112.646,3; chart 11 quý vs 60 quý |
| bond_late | chBondLate | Khớp: 68.680,2 (2026-10). Validation dấu ngược kỳ vọng ở cả 3 mục tiêu |

## Findings (20; P0 3, P1 10, P2 7)
P0
- RE-01 Chuỗi điều khiển pha là proxy rộng (dịch vụ khác), không có chart gốc, tăng 26% trong khi tín dụng xây dựng +2,1% YTD; 0/24 cặp supported.
- RE-02 Bằng chứng chu kỳ thật (giao dịch -33% YoY, tồn kho 51.950, giá HN 95 -> 86, hấp thụ HN 79% -> 63%) chỉ ở bảng gõ tay bds-02, không có trong tab Chu kỳ; hai tab nói hai điều khác nhau.
- RE-03 Cycle loại Q3/2024 "121.000 trùng" trong khi moc_quarterly có 141.363; thiếu Q3/2026 92.004. Sửa được bằng dữ liệu đã có.

P1
- RE-04, RE-05 Hai phiên bản số cho phát hành TPDN và GDP BĐS.
- RE-06 LNST hợp nhất (Tài chính) vs cổ đông mẹ (Chu kỳ): Q3/2025 4.715 vs 4.287.
- RE-07 "Mốc đỉnh" giao dịch 157.021 (Q2/2025) trong cửa sổ ngắn; đỉnh 2022Q2 là 282.097.
- RE-08 "Giá lần giảm đầu tiên của chu kỳ" mâu thuẫn Q4/2025 78 (từ 90) và nhạy mix dự án; so cùng kỳ -4%.
- RE-09 Chu kỳ thiếu chỉ báo tồn kho, hấp thụ, giá, giá đất, lãi vay mua nhà dù Bức tranh đã có chart.
- RE-10 B xác nhận có lag âm 3/11 sự kiện; 4/11 ngoài phạm vi BCTC; survivorship; VHM chi phối.
- RE-11 Tên tab cũ trong bds-03 và insight chCpiHousing.
- RE-12 Tổng gộp bị VHM chi phối (91,3% thay đổi LNST Q3/2026; GM 58,1% vs 25,0%).
- RE-13 P/E 4,97 (08/12) vs 5,04 (09/12); trailing bị VHM kéo; percentile 60T chỉ 49/109 tháng.

P2: RE-14 kết luận chung chung (FDI, thép, lãi vay mua nhà); RE-15 chart 2 điểm (FDI, xi măng, refi phẳng); RE-16 số gõ cứng trong JS; RE-17 số báo chí lệch dataset (11,59% vs 11,69%); RE-18 tin trễ 12 ngày, CSS catalyst thừa; RE-19 thiếu KDH/TCH trong fin_exceptions; RE-20 p nhỏ với n=12.

## Có thể sửa an toàn (auto_fixable, chỉ chữ/cấu hình, không đụng chart)
RE-07, RE-08, RE-11, RE-14, RE-17 (index.html, realestate-dashboard.js), RE-19 (scripts/cycle_configs/re.py).

## Ứng viên tinh gọn (chỉ chữ/bảng)
Hàm ý bds-02; ba insight trái phiếu lặp ý; 3 lớp chữ nguồn/phương pháp/insight dưới mỗi chart; dòng nguồn bds-35.

## Cần người dùng xem (không đề xuất bỏ)
Thông điệp VHM trả trước giảm 13%; dual-axis chCbrePriceAll; bản đồ 110 dự án chưa có tọa độ; fsv-heat khi chuỗi 2-4 điểm; ~28 chart vbt/peer-valuation chưa kiểm hết.

## Giới hạn
Không chạy trình duyệt; không tải dữ liệu mới; chưa đối chiếu từng số trong 10 module chính sách, tin ngành, bản đồ với nguồn gốc.
