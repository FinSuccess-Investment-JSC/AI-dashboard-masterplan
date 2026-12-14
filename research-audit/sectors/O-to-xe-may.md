# Audit nghiên cứu: Ô tô - Xe máy (khóa chu kỳ `auto`)

Phạm vi: `O-to-xe-may/` (5 tab: Tổng quan, Bức tranh, Tài chính, Chủ đề nóng, Chu kỳ), dữ liệu `data/auto-*.json`, `data/moto.json`, `data/cycle/auto*.json`, `data/valuation-backtest/auto.json`. Audit tĩnh, chưa chạy trình duyệt. Chi tiết: `O-to-xe-may.audit.json`.

## Điểm trước sửa: 52/100
| Mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 11/20 | Cycle khớp auto-sales 100%, nhưng KPI LNST lệch 73%, 2 bộ BCTC quý lệch 31 ô |
| Logic kinh tế | 12/20 | Chuỗi driver rõ; pha CKD bỏ 44% thị trường; insight chung chung |
| Insight đầu tư | 10/20 | Không ASP/chi phí; đánh giá ngành, catalyst, consensus rỗng |
| Tích hợp Bức tranh x Chu kỳ | 6/20 | Không liên kết chart gốc; 5/8 chỉ báo không có chart gốc |
| Quant | 6/10 | PIT, Holm, bootstrap đúng; n=23, VEA chi phối, backtest weak |
| Viz | 4/5 | Chưa chạy trình duyệt |
| Cross-tab | 3/5 | Lệch nhập khẩu, VinFast 9T, KPI |

## Cấu trúc
86 mục chart (gồm thẻ gộp): mt2 (Ô tô 12, Xe máy 13, Biên đại lý, Chính sách), mt14 (22 thẻ oto-fin-*, listed, định giá, vbt), mt15 (cy-*). Tab con: mt2 = all/moto/margin/policy; mt14 = sector/listed/03 Định giá.

## Driver map (rút gọn)
Thu nhập, tín dụng, chính sách -> doanh số (asHero, asGrowth) và nguồn cung (asSupply, asOrigin, asImport) -> doanh thu (oto-06, oto-113) -> biên (oto-20, oto-fin-margin) -> LNST (oto-fin-pnl, cy-q-npat) -> định giá (oto-03, vbt) -> cổ phiếu (cy-s5-*).
Không có chart: ASP/khuyến mãi, chi phí linh kiện/tỷ giá, công suất, tồn kho ngành, lãi suất vay mua xe.

## Truy xuất chỉ báo Chu kỳ (8)
| Chỉ báo | Chart gốc Bức tranh | Khớp dữ liệu |
|---|---|---|
| auto_vama_ckd | Gián tiếp: oto-105, oto-109 (không vẽ YoY 3T) | 145/145 khớp `auto-sales.json vama.ckd` |
| auto_vama_total | asHero, asGrowth | 86/86 khớp; dừng 2025-03 |
| auto_car_output | asSupply (oto-108) | 106/106 khớp |
| auto_car_import_usd | asImport (chỉ tổng quý theo nước) | KPI dùng chuỗi Hải quan KHÁC: lệch 12 tháng, mới nhất 392,4 (T11) vs 437,2 (T10) |
| auto_moto_output | mProd (oto-128) | 106/106 khớp |
| auto_retail_goods | Không có | chart đã bỏ 02/12/2026 |
| auto_credit_total | Không có | n=9 quý, insufficient |
| auto_deposit_rate_12m | Không có | n=10 quý, insufficient |

## Phát hiện chính (22; chi tiết trong JSON)
**P0**
- F01 Pha CKD "Suy giảm" (g3 -17,5% T10) trái headline: 3T đến 2026-09 VAMA reported +6,6%, VinFast +80,5%, tổng 3 nguồn +24,8%; CKD -12,3%. VinFast+Hyundai = 44,6% khối lượng. Không đối chiếu giữa hai tab.
- F02 P/E aggregate 5,68x (percentile 1,67 "rẻ") là VEA: 89,8% vốn hóa, P/E 5,24x; trung vị 5 mã 13,05x; rổ HAX+SVC 13,68x (chAutoPE).
- F03 KPI LNST đại lý TTM 333,7 tỷ (hợp nhất, gồm NCI) vs 192,5 tỷ cổ đông mẹ; sửa an toàn trong `auto-config.js` (auto_fixable).

**P1**
- F04 `company-quarterly` vs `auto-financials` lệch 31 ô (CTF 2025Q2 +2,743 vs -0,34); nhãn nguồn "Stock Analysis" sai.
- F05 Mục tiêu LNST của Chu kỳ 84-97% là VEA: validation không đo đại lý.
- F06 Nhãn "Ổn định" khi YoY -10,1% (2026-07) và -12,3% (2026-09); nhãn nhảy stable/contraction.
- F07 Chu kỳ không liên kết chart Bức tranh.
- F08 Nhãn "leading" nhưng lag tối ưu 0 ở 21/24 cặp; không có Covid sensitivity.
- F09 Backtest pha: toàn weak/insufficient; chưa đo survivorship.
- F10 Hardcode lỗi thời: oto-t1 "VinFast 9T 177.697" vs 181.482 trong data; chAutoPlan 6T vs 9T đã có.
- F11 "▲ HAX" không số: PBT 9T 57,0 tỷ (28-32% kế hoạch), tồn kho +161%, lãi vay x3.
- F12 Hai insight chung chung, trái/không khớp số.
- F13 Hai chuỗi nhập khẩu cùng nhãn.
- F14 Đánh giá ngành, catalyst, consensus rỗng; không P/E forward.
- F15 Timeline nói chưa có TTĐB xe điện, trong khi policy.json đã có.

**P2**: F16 tin ev1 trộn MoM/YoY; F17 cộng trùng Hyundai; F18 chuỗi thưa; F19 mã chuỗi giá trị không có số; F20 chỉ báo dừng; F21 HAX scope break chưa gắn cờ; F22 nhảy P/B ngành.

## Ứng viên tinh gọn (chỉ chữ)
Câu "Kiểm tiếp quý IV..." dưới 3 chart; 3 thẻ "imp" trong `outlook-config.js`; khối nguồn oto-90; tile phụ đề tổng hợp.

## Cần người xem (không đề xuất bỏ)
asBubble, asWaterfall, mScatter, oto-fin-levdist/pool/map, mEv, mVfGlobal, thẻ vbt v1, render thực tế tab Chu kỳ.

## Giới hạn
Chưa kiểm hiển thị (trục, tooltip, dual-axis); không tải dữ liệu mới; thẻ oto-fin-*, vbt, cy-* gộp theo thẻ.
