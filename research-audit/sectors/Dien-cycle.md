# Audit Điện – Chu kỳ ngành + backtest (chỉ đọc, 11/12/2026)

Phạm vi: `Dien/` tab `#mt15` (power-cycle.js, power-cycle-core.js, power-backtest*.js), `data/power-cycle*.json`, `data/power-backtest-*.json`, `scripts/build_power_cycle.py`, `run_power_cycle_research.py`, `cycle_research.py`, `data/valuation-backtest/power.json`.
Chi tiết: `Dien-cycle.audit.json`. Chưa chạy trình duyệt, chưa QA UI.

## Điểm trước sửa: 55/100
| Hạng mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 11/20 | 9T/2026 có 3 số; JKM 2 nguồn; P/E 2 bộ; hero ONI cũ; nước về 29/39 hồ |
| Logic kinh tế | 13/20 | Cơ chế Qc/FMP/PPA tốt; pha thuần động lượng, nhãn "suy yếu" cho +13,6% |
| Insight đầu tư | 11/20 | Backtest trung thực nhưng thiếu câu kết luận bằng chứng |
| Tích hợp Bức tranh x Chu kỳ | 9/20 | Chip chưa nối mưa, nguồn cung khí, spread; IIP không có chart gốc |
| Quant | 5/10 | Known date tốt; n=14, đếm lặp B, sống sót |
| Viz | 4/5 | Theme FISC đồng nhất |
| Cross-tab | 2/5 | Không đọc giá bán lẻ, spread, policy |

## Kiến trúc
Tab Chu kỳ ngành của Điện là engine riêng (`window.POWER_CYCLE`), không dùng `assets/sector-cycle.js` và không có `indicators[]` kiểu `data/cycle/<key>.json`. Có 6 mục + phương pháp: 01 Vị trí, 02 Động lực (sơ đồ chip), 03 Chỉ báo dẫn dắt (14 chỉ báo), 04 Lợi nhuận, 05 Cổ phiếu/định giá, 06 Backtest (8 chart + win rate). Tổng 42 chart tĩnh.
Truy xuất: 16 nhóm chỉ báo: 6 khớp, 6 khớp một phần với chart gốc, 3 lệch (output all, JKM, P/E), 1 không có chart gốc (IIP).

## Chuỗi driver
Driver (IIP, ENSO) -> Cầu (Pmax, điện sản xuất) / Cung (nước về, nhiên liệu) -> Volume x ASP (FMP, Qc) -> Doanh thu -> Biên (than, LNG) -> LNST -> P/E, P/B -> Rổ vs VN-Index.
Thiếu trong chu kỳ: tồn kho/hồ chứa (mực nước), capex/công suất, policy/giá bán lẻ, spread giá điện trừ chi phí nhiên liệu.

## Truy xuất, số cụ thể
- Điện sản xuất toàn ngành: tab dùng GSO, Bức tranh dùng EVN. Nov-2026 27,636 vs 28,951 tỷ kWh. 9T/2026: GSO 251,29 (+10,05%), EVN công bố 265,79 (+9,3%), EVN cộng ngày 264,06. g3 Nov: +16,45% vs +14,51%.
- Pmax, FMP, giá than/LNG Nhật (World Bank), mix thủy điện: khớp dataset. Gas: 11,39% (không dầu) vs 11,73% (gồm dầu).
- Nước về: tab cộng 29/39 hồ, thiếu Sơn La, Hòa Bình, Lai Châu (45% nước về Nov-2026). Tổng g3 -43,8% vs trung vị từng hồ -52,8%.
- JKM: ICE 24,774 vs Yahoo 26,765 (08/12/2026, +8%).
- P/E: valuation-backtest 7,26 vs cycle 6,50 (2026-11); 8,33 vs 7,43 (2026-09); 2025-12 chỉ 15,31 vs 15,21.
- BCTC: Σ LNST mẹ Q3/2026 4.762,14 (power-financials) = 4.762,1 (cycle). Khớp.

## Findings (P0 / P1 chọn lọc)
- **F01 P0** Tín hiệu A/B không phân biệt hướng: downturn có excess 6M +2,15 đ.p. (n=6), upturn +4,47 (n=7); hydro upturn -9,73 (n=3). NAV mua sớm 130 vs mua-giữ 284 vs VN-Index 307. Chỉ 14 sự kiện. Thiếu câu kết luận bằng chứng ở mục 06.
- F02 P1 Ba số sản lượng 9T cùng trang, tab không giải thích GSO vs EVN.
- F03 P1 Hero "ONI JAS +2,16" lỗi thời; mới nhất SON +2,73 (sửa an toàn).
- F04 P1 Chỉ báo nước về thiếu 10 hồ lớn; ghi rõ phạm vi.
- F05 P1 Sơ đồ động lực nói "chưa có chuỗi" cho mưa, nguồn cung khí dù Bức tranh có; chip Bức xạ trỏ nhầm.
- F06 P1 JKM hai nguồn. F07 P1 P/E hai bộ, lệch từ 2026-06.
- F09 P1 ONI đặt tháng giữa mùa nhưng nhãn "cuối mùa"; known lộ sớm ~5 tuần.
- F10 P1 Nhãn "suy yếu/downturn" khi sản lượng +13,6% đến +16,5%; pha thuần động lượng, không cơ chế riêng ngành.
- F11 P1 Hydro: hai sự kiện dùng chung một mốc B; sự kiện B trước A vẫn vào event study.
- F12 P1 Sống sót: since_2016 +90% (không hủy) vs +277% (có hủy) ở research; nav.json báo không đáng kể.
- F13 P1 Định giá không gắn pha; bằng chứng định giá x chu kỳ "Chưa đủ" nhưng tab không nêu; đường trung vị 5 năm nhìn trước.
- F14 P1 FMP hardcode trong HTML, known cố định theo năm. F15 P1 Rủi ro vintage GSO.
- P2: F08 bảng độ nhạy pha (không có UI) tự so, 11 vs 14 tín hiệu; F16 tháng dở trong JSON; F17 định nghĩa gas; F18 chữ lặp; F19 thiếu liên kết chéo tab.

Sửa tự động an toàn (không cần dữ liệu mới, không đụng chart): F03, F04 (ghi chú phạm vi), F09 (nhãn), F10 (nhãn), F17.

## Ứng viên tinh gọn (chỉ chữ/bảng)
insight1 lặp KPI; 5 ô độ rộng LNST lặp insight s4; cột "Quy ước engine" lặp công thức pha; bảng mốc 2030 lặp chart dien-11.

## Danh sách review (giữ nguyên)
cy-s5-baskets/contrib/dec2; cy-business legacy; bt-04B; chart RE khi chưa có pha; phase_sensitivity chưa lên UI.

## Hạn chế
Không QA trình duyệt; chưa đọc hết power-finance.js, peer-valuation.js, catalyst-board.js; chưa so output typeCards với cycle op; không đối chiếu GSO với nguồn gốc.
