# Audit nghiên cứu: Dầu khí (Dau-khi, khóa chu kỳ `oil`)

Phạm vi: audit chỉ đọc, worktree `wt-research-audit`, ngày 10/12/2026. Chi tiết đầy đủ: `Dau-khi.audit.json`.
Không chạy trình duyệt, không tải dữ liệu mới; số liệu lấy từ file trong repo.

## 1. Cấu trúc trang

| Tab | Nội dung | Số chart (ước, gộp nhóm) |
|---|---|---|
| mt1 Tổng quan | 00 Bản đồ ngành, 01 Hệ thống khí, 02 Hệ thống dầu, 03 Triển vọng (3 biến) | 5 |
| mt2 Bức tranh ngành | 01 Thượng nguồn, 02 Khí & LNG, 03 Dầu thô toàn cầu, 04 Lọc dầu, 05 Phân phối, 06 Vận tải, 07 Dòng chảy (Geo) | ~75 (Geo ~30 chart) |
| mt4 Chính sách | Luật Dầu khí 2026, giá, thuế, E10, quy hoạch, mới duyệt | ~5 |
| mt14 Tài chính ngành | 01 Tài chính (21 chart dk-fin-*), 02 Doanh nghiệp, 03 Định giá (peer + backtest) | ~27 |
| mt7 Chủ đề nóng | tin/catalyst | 1 |
| mt15 Chu kỳ ngành | s1 vị trí, s2 động lực, s3 chỉ báo, s4 kiểm định, s5 cổ phiếu/backtest; 3 view | 5 nhóm |

Có thẻ legacy trong `details.of-rest` (ẩn, không xóa): dau-khi-02, 14, 16, 17, 23-26, 30-41.

## 2. Chuỗi driver (tóm tắt)

OPEC+/địa chính trị -> cung-cầu và tồn kho (oc-*, dau-khi-12) -> Brent, crack, giá khí (oc-price, chRfCrack, chGasBench) -> volume và ASP từng khâu -> doanh thu -> margin (crack, tồn kho, cước, giá thuê giàn) -> LNST (BSR chiếm 72-99%) -> định giá (P/B chính) -> cổ phiếu.
Khoảng trống tự khai: giá thuê giàn Đông Nam Á theo thời gian, tiêu thụ xăng dầu thực theo tháng, cấu thành giá lịch sử.

## 3. Truy xuất 7 chỉ báo chu kỳ về Bức tranh ngành

| Chỉ báo | Chart gốc (tab/sub-tab) | Khớp? |
|---|---|---|
| brent_usd | `#chRfBrentDubai` (mt2/Lọc dầu) | Khớp file (Pink Sheet); lệch `#oc-price` (EIA ngày): 09/2026 116,8 vs 114,16 |
| us_oil_rigs | `#oc-us` (mt2/Dầu thô) | Khớp file `data/oil-crude.json` (2026-10 = 460) |
| sg_crack | `#chRfCrack` (mt2/Lọc dầu) | LỆCH định nghĩa: cycle gasoil 0,05%S, chart 0,001%S |
| vn_crude_output | `#up-oil` (mt2/Thượng nguồn) | Khớp (cùng `oil-output.json`) |
| vn_fuel_output | `#chRfVnOutput` (mt2/Lọc dầu) | Khớp |
| lng_japan | `#chGasBench` (mt2/Khí & LNG) | Khớp (`oil-gas.json` wb) |
| pgv_gas_price | không có chart | Không chart gốc; nhãn khác định nghĩa nguồn; look-ahead |

Bằng chứng kiểm định (39 cặp, 8 supported): Brent->revenue toàn ngành r=0,79 (p_adj 0,044) nhưng Brent->upstream revenue r=-0,005; Brent->npat toàn ngành r=0,58, p_adj 0,055 (weak). Crack->revenue r=0,85, crack->npat r=0,65 (supported). Mọi cặp us_oil_rigs và vn_fuel_output đều weak.

## 4. Phát hiện chính (18 mục trong JSON)

P0
- DK-01 Crack cycle dùng `gasoil_005` bình quân với RON92; chart dùng `gasoil_001`, hai sản phẩm tách riêng (`oil-refinery.js:48` so với `extract_series.py`). 09/2026: 39,41 vs 43,20; 04/2026: 48,29 vs 55,97.
- DK-02 Dubai hai nguồn lệch: 03/2026 KNOC 128,5 vs Pink Sheet 91,9; 09/2026 113,7 vs 93,3. Cờ cycle "Brent-Dubai nới 12-28 USD" không khớp số (06/2026 7,7; 11/2026 5,1).
- DK-03 "Hàm ý" ở Triển vọng (`oil-frame.js:1061`): "rủi ro giảm giá dầu cho GAS, PVS, PVD" ngược với kiểm định nội bộ (upstream r=-0,005) và LNST upstream Q3/2026 -35,8% YoY.
- DK-04 Backtest pha: 0/84 ô supported; rổ giá 12 mã gồm CNG, PLC, PVP cùng mẹ (tính trùng) trong khi LNST đã loại con; không no_covid, không đo survivorship.

P1
- DK-05 Pha Brent 11/2026 vẫn "Mở rộng" sau khi giá giảm 24% (125,0 -> 95,3); EIA STEO 2027 dư cung +3,80 tr thùng/ngày và WTI 2028-06 chỉ 68,9 không có trong tab Chu kỳ.
- DK-06 "Supported" nghiêng về revenue (6/8, pass-through giá); npat chỉ 2/8; BSR chiếm 72-99% LNST toàn ngành.
- DK-07 pgv_gas_price: không chart, nhãn sai phạm vi (Phú Mỹ, không phải PV GAS), 68 tháng known sớm hơn ngày phát hành thật (~34 ngày).
- DK-08 Brent hai định nghĩa tháng (Pink Sheet vs EIA) cùng gọi "bình quân tháng".
- DK-09 "LNST" hợp nhất (Tài chính ngành) vs cổ đông mẹ (Chu kỳ, định giá): PLX Q3/2026 1.363,1 vs 1.240,9.
- DK-10 P/E ngành 7,36 (percentile 0) ở đỉnh lợi nhuận; EPS tăng >10% (n=37) lợi suất 6T median -0,4%; snapshot "insufficient".
- DK-11 Note cấu hình "sản lượng dầu thô giảm cấu trúc" lỗi thời: T1-T11 = 7.430 (2024), 7.468 (2025), 8.176 (2026, +9,5%).
- DK-12 Chưa dùng chuỗi sẵn có cho PVT/PVS/PLX (BDTI, PVD cover, tồn kho sản phẩm); d_earn trống.
- DK-13 KPI "Khai thác PVN 6T/2026" gõ cứng; mảng `brent24` trộn spot 01/09 với bình quân tháng.
- DK-14 7/35 quý dùng hạn luật định thay ngày công bố.

P2: DK-15 (mt15 chưa có trong ROUTES), DK-16 (snapshot AI cũ trong of-rest), DK-17 ("Sáu doanh nghiệp" nhưng 12 mã), DK-18 (ghi chú nguồn).

## 5. Ứng viên tinh gọn (chỉ chữ/bảng)

hero "Đọc nhanh" (lặp số của chart); dau-khi-02 và dau-khi-14 (AI snapshot 28/10 lặp số tồn kho, OPEC, đường cong); phần số của ol3 Triển vọng; dòng sub lặp số mới nhất trên chart.

## 6. Scorecard trước (57/100)

| Mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 10/20 | 2/7 chỉ báo lệch định nghĩa, Dubai hai nguồn, nhãn LNST trộn |
| Logic kinh tế | 13/20 | Khung theo khâu tốt; Hàm ý ngược validation, note sản lượng lỗi thời |
| Insight đầu tư | 12/20 | Biến trung gian từng mã rõ; thiếu BSR 72-99% LNST, P/E đỉnh lợi nhuận |
| Tích hợp Bức tranh x Chu kỳ | 9/20 | 5/7 chỉ báo có chart gốc, 1 không có, 1 lệch |
| Quant | 5/10 | Holm, HAC, PIT tốt; 0/84 pha supported, rổ trùng, look-ahead PGV |
| Trình bày | 4/5 | Chưa kiểm trực quan |
| Cross-tab | 4/5 | Link tốt; lệch Brent/crack giữa tab |

## 7. Cần người xem (không đề xuất bỏ)

Geo §1-§6 chưa kiểm series; `oc-revision`; GAS npat_parent > npat (2026Q3); rig-perf đọc từ ảnh; mt7 Chủ đề nóng và `catalyst-board.js` (không được nạp); hiển thị trục/tooltip chưa nhìn trên trình duyệt.
