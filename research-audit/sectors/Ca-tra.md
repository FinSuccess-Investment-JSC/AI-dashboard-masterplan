# Audit Cá tra (chỉ đọc, 11/12/2026)

Phạm vi: `Ca-tra/` mọi tab (mt1 Tổng quan, mt2 Bức tranh, mt14 Tài chính ngành, mt7 Chủ đề nóng, mt15 Chu kỳ ngành), `data/cycle/seafood*.json`, `scripts/cycle_configs/seafood.py`, `data/pangasius/*`, `data/valuation-backtest/seafood.json`.
Chi tiết: `Ca-tra.audit.json`. Chưa mở trình duyệt (môi trường từ chối chạy máy chủ tĩnh), chưa QA UI.

## Điểm trước sửa: 55/100
| Hạng mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 11/20 | Xuất khẩu, Mỹ, kim ngạch ngành khớp tuyệt đối; khô đậu lệch ~27%, giá cá 4 định nghĩa, ts-60 trộn hợp nhất/mẹ |
| Logic kinh tế | 14/20 | Cơ chế thả giống 6-8 tháng, khép kín vs mua ngoài đúng; hai luận điểm thiếu bằng chứng |
| Insight đầu tư | 11/20 | Tab chu kỳ trung thực nhưng không có câu kết luận; không nêu phân kỳ giá cá vs LNST |
| Tích hợp Bức tranh x Chu kỳ | 7/20 | Không liên kết ngược; 4/10 chỉ báo ngoài trang; chip biên, lợi nhuận trống |
| Quant | 6/10 | Known date, HAC, Holm tốt; 7/33 supported, n<=27, chuỗi bậc thang, rổ 3 mã |
| Viz | 4/5 | Theme FISC đồng nhất; chưa QA trình duyệt |
| Cross-tab | 2/5 | Định giá (7 mã) tách khỏi chu kỳ (3 mã); CBPG không vào chu kỳ |

## Kiến trúc
Trang tách riêng từ Thủy sản (26/11/2026). Cây hiển thị do `seafood-frame.js` dựng; các module `pang-*.js` (card `pg-*`) thay card cũ `ts-*` khi có dữ liệu. 103 mục chart/nhóm chart trong JSON (22 chart `ts-fin-*`, 11 chart chu kỳ lõi + 6 thẻ chỉ báo, GMI theo nhóm). Chu kỳ dùng `sector-cycle.js` (khóa seafood, mặc định view Cá tra, nút Tôm vẫn hiện).
Chu kỳ chạy trên GIÁ cá tra nguyên liệu (YoY 3 tháng, 131 tháng); pha hiện "Mở rộng" (g3 +13,3%, 2026-11).

## Chuỗi driver
Cầu Mỹ/TQ/EU + CBPG/Mục 301 -> XK (pg-101, 201, 512) -> giá cá (pg-312) và giá phi lê (pg-321) -> doanh thu -> chi phí thức ăn (pg-302/303/322) và spread -> biên (pg-513, ts-06) -> LNST -> P/E (ts-03) -> rổ VHC, ANV, IDI.
Thiếu: tồn đàn/diện tích thả, công suất (chỉ chữ gõ tay), tồn kho cá nuôi. Chip Biên và Lợi nhuận của tab chu kỳ không có chỉ báo.

## Truy xuất chỉ báo chu kỳ (10 chỉ báo; view Cá tra 6)
| Chỉ báo | Chart gốc | So sánh số | Kết quả |
|---|---|---|---|
| pang_raw_price | pg-312 (tuần), pg-321/322/511, pg-513 | 2026-10: cycle 35 vs TB tháng 32,0; g3 11/2026 +13,3% vs +10,6%; Dec-2025 chain.js trống | một phần |
| pang_fry_price | pg-301 | 7/37 tháng lệch (2026-03: 75 vs 55) | một phần |
| pang_export_value | pg-201 | 43/43 tháng khớp | khớp |
| us_pang_fillet_value | pg-101 | 69/69 tháng khớp | khớp |
| seafood_export_total | ts-10 (card cũ) | 95/95 khớp; proxy toàn ngành | một phần |
| soymeal_usd | pg-302/322 | 2026-10: IMF 488,26 vs CBOT 348,04 st (383,6/t); YoY +64% vs +20% | LỆCH |
| fishmeal_usd (Tôm) | pg-303 | 95/95 khớp | khớp |
| shrimp_export_value, us_shrimp_value_vn, shrimp_price_camau | không có trên trang Cá tra | - | không có chart gốc |
Kiểm định: 33 cặp, 7 supported (pang_raw_price x3 với doanh thu/LNST/biên r=0,75/0,58/0,76; seafood_export_total x4), 15 mẫu nhỏ, còn lại weak/insufficient. Phase backtest Cá tra: 0/11 ô supported.

## Findings chính
- **F01 P0** Khô đậu: chu kỳ dùng IMF 488,26 USD/t (+64% YoY), chart pg-302 dùng CBOT 348,04 USD/short ton (+20%); IMF 09 và 10/2026 gần trùng sau nhảy +33% m/m. Câu hero ts-02 lấy IMF.
- **F02 P0** ts-60 trộn LNST hợp nhất và cổ đông mẹ: ASM 215 (+170%) là hợp nhất, mẹ là 137,7 (+310%); VHC 779 không khớp 783,8 hay 741,3; còn dừng 6T trong khi Q3 đã có (VHC 9T mẹ 954,4 = 59,7% kế hoạch). Sửa an toàn từ data.
- **F03 P0** Chu kỳ báo "Mở rộng" nhưng backtest 0/11 supported; downturn 6M abnormal +4,2% (n=3) vs upturn +18,4% (n=3); LNST Q3 -41,4%; rổ 1 năm -34,2% vs VN-Index -4,3%. Thiếu câu kết luận bằng chứng.
- F04 P1 Giá cá có 4 định nghĩa (cuối tháng thấp 35; TB tháng 32,0; VASEP giữa 36,75; news 38-38,5).
- F05 P1 44/131 tháng giá "lặp"; 2026-11 lặp nhưng vẫn kích tín hiệu.
- F06 P1 Không có liên kết chỉ báo -> chart gốc; chip biên, lợi nhuận trống.
- F07 P1 "Supported" của view Cá tra dựa vào proxy toàn ngành (cá tra ~18,9% kim ngạch).
- F08 P1 "VHC, ANV bán nhiều sang Trung Quốc": VHC TQ 10,3% doanh thu T8, Mỹ 54,2% (2023); ANV không có số; IDI TQ-HK ~30%. Sửa an toàn.
- F09 P1 Luận điểm "giá cá cao ép biên" trái kiểm định (r=+0,76); Q3 giá cá +2,6% nhưng biên -2,4 đ.p.
- F10 P1 Rổ 3 mã: Q2 LNST rổ -24,4%, ANV đóng góp 92,6%; VHC 41% vốn hóa.
- F11 P1 P/E 6,94 là rổ 7 mã gồm tôm và ASM+IDI (trùng); chứng cứ "Insufficient".
- F12 P1 Ghi chú chỉ báo Mỹ nói "mọi nước", dữ liệu là xuất xứ Việt Nam. Sửa an toàn.
- F13 P1 Điểm 2026-11 kim ngạch là ước tính, vào chu kỳ như số thực.
- F14 P1 pg-541 so DN và toàn ngành khác năm/phạm vi Trung Quốc.
- F15 P1 Trang Cá tra hiện cả view Tôm; MPC doanh thu quý bất thường.
- F16-F19 P2 card cũ số gõ tay lỗi thời, fiscbar cũ, SEAFOOD_BRIEF là mã chết, GMI chưa QA.

## Ứng viên tinh gọn (chỉ chữ/bảng)
ts-02, ts-05, ts-t1..t3 lặp news.json (XK 10T +12,1%, Mục 301, CBPG 0,84, ANV 16,1% xuất hiện 4 nơi); ts-04 lặp ts-01.

## Review (không hiểu giá trị, giữ nguyên)
Card cũ ts-10..ts-23 có hiển thị hay không; GMI chEvent/chParams; pg-206 (4 kỳ lẻ); 22 chart ts-fin-*; valuation-backtest/peer-valuation.

## Hạn chế
Không QA trình duyệt; không xác nhận được điểm IMF 2026-09/10 (cần FRED/WiData); chưa đọc hết GMI và ts-fin-*.
