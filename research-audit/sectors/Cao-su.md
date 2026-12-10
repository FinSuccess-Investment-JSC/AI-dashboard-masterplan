# Audit nghiên cứu: Cao su (Phase 1-3, chỉ đọc, 11/12/2026)

Chi tiết đầy đủ: `research-audit/sectors/Cao-su.audit.json` (80 mục chart tĩnh, 8 chỉ báo, 20 finding).

## Cấu trúc trang
- Tab: mt1 Tổng quan (00 Bản đồ ngành) · mt2 Bức tranh (01 Giá, 02 Xuất khẩu, 03 Cầu TQ, 04 Cung & tồn kho, 05 Chính sách) · mt14 Tài chính ngành (01 Tài chính, 02 DN niêm yết, 03 Định giá + Consensus) · mt15 Chu kỳ (JS tự gắn) · mt7 Chủ đề nóng.
- Dữ liệu: `data/rubber-data.json` (nguồn chung), `data/cycle/rubber.json`, `data/valuation-backtest/rubber(.json|_wi.json)`.
- Chu kỳ: key `rubber`, chế độ cycle, op = TSR20 World Bank YoY3m; view "Lốp xe" no_phase.

## Chuỗi driver
Cầu lốp + ENSO → cung/cầu NR → giá TSR20/SVR10 (+BR/Brent) → đơn giá XK → doanh thu mủ → biên gộp (chi phí khai thác gần cố định) → LNST (+ thu nhập đất/KCN) → P/E, P/B → cổ phiếu.
Thiếu chart: giá thành khai thác, ENSO/thời tiết, cầu lốp toàn cầu, XK VN theo nước, tồn kho DN, công suất chế biến.

## Truy xuất chỉ báo Chu kỳ (6/8 truy được)
| Chỉ báo | Chart gốc | Khớp | Ghi chú |
|---|---|---|---|
| tsr20 | cs-10/12 (mt2 › Giá) | 143/143 tháng | chart YoY 1T, pha YoY3m; best lag 0 nên không "leading" |
| export_uv | cs-21/26 | 95/95 (lệch 0,1 do làm tròn) | cùng nhân tố giá với tsr20 |
| export_qty | cs-20/24/25 | 95/95 | Nov-26 YoY −20,9% |
| cn_import | cs-33 (mt2 › Cầu TQ) | 58/58 | n=14-15 insufficient; khác định nghĩa với cs-34 |
| cn_tire_export | cs-31 | 58/58 | insufficient |
| brent | cs-19 chỉ vẽ EIA/BZ=F ngày | số khớp (95,3 vs 95,66) | khác nguồn/tần suất |
| tsr20_cost | = tsr20 | 100% trùng | đếm đôi |
| oni | KHÔNG CÓ chart gốc | - | lag tối ưu 13-15 chạm biên, weak |

Chu kỳ không có link `source_chart`; mọi truy xuất ở trên phải đối chiếu file thủ công.

## Finding chính
**P0**
- CS-01 P/E ngành 09/12 = 8,65, percentile 0 (bucket "rẻ nhất") là hệ quả đứt gãy rổ 13→9 mã, GVR (~82% vốn hóa) rơi khỏi top-1 (RTB 19%). Tháng 11: 11,52; GVR 13,88; WiData 11,88 (percentile 5).
- CS-02 DPR ex-right 09/12 (33,25→16,8) nhưng consensus (01/12) vẫn giá 33,5, mục tiêu 46,1, upside +37,6%; vốn hóa −24% so với giá −49%.
- CS-03 LNST quý 3/2026 +74% do bồi thường đất GVR (1.779 tỷ; lợi nhuận khác 1.998 vs 459 tỷ; top_share 97,8%); lợi nhuận gộp chỉ +10,5%, doanh thu +2,3% khi TSR20 +41,5%. "Xác nhận lợi nhuận B" của pha Mở rộng bị nhiễu.

**P1**
- CS-04 Chu kỳ ↔ Bức tranh không có liên kết; ONI không chart.
- CS-05 Hai "TQ nhập cao su" ở mt2 › Cầu TQ: cs-33 (800 nghìn tấn 12/2024) vs cs-34 (256,7; Comtrade dừng 12/2024, ghi "độ trễ").
- CS-06/10 role "leading" của tsr20 lệch bằng chứng (lag 0); 4/24 cặp supported, tsr20/export_uv/tsr20_cost cùng nhân tố giá.
- CS-07 Pha chỉ dựa giá: lượng XK −20,9%, trị giá +11,6%.
- CS-08 Phiếu kho SHFE RU 20/11: 142.830 → 26.460, rồi dừng 3 tuần.
- CS-09 cs-43 ANRPC chỉ 2 điểm ước tính/dự báo, cùng màu số thực.
- CS-11 Triển vọng nêu nhân quả chưa kiểm định ("cầu Trung Quốc quyết định lượng hàng Việt Nam bán được").
- CS-12 sector-assessment rỗng (theses/catalysts []).
- CS-13 CFO quý khuyết 2019-2023 (45 cặp mã-năm), cs-60 dùng LNST hợp nhất.
- CS-14 Định giá backtest "Insufficient Evidence", GVR chi phối 105/109 tháng, P/E thấp ở đỉnh chu kỳ giá.

**P2** CS-15..20: MTD 7 ngày so cả tháng, VAT 13% của RU, cs-52 hardcode số tháng, nguồn dừng (tin 26/11, Comtrade 12/2024, FAO 2024), tài liệu lệch config (19 vs 9 sự kiện), event n=9.

## Auto-fixable (chỉ chữ/chú thích, không đụng chart)
CS-05, CS-09, CS-11, CS-13, CS-15, CS-16.

## Scorecard trước: 58/100
Data consistency 14/20 · Economic logic 14/20 · Investment insight 10/20 · Integration 7/20 · Quant 6/10 · Viz 4/5 · Cross-tab 3/5.

## Danh sách review (không đề xuất bỏ)
cs-17 (OI), cs-11, cs-14, cs-24/25 (lặp cs-20), cs-31/32, cs-map lớp vệ tinh, cs-fin-levdist/map/pool, sector-assessment.

## Hạn chế
Không chạy trình duyệt; không rõ nguyên nhân GVR rơi khỏi rổ; chart Chu kỳ và valuation ghi mức nhóm; số dòng là gần đúng.
