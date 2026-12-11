# Dien: thay đổi đợt 2 (11/12/2026)

Phạm vi: Dien/index.html, Dien/app/{power-consensus,power-picture,sector-runtime,power-cycle-core}.js, scripts/build_power_cycle.py, data/power-cycle.json|js (chạy lại builder offline), mapping/power.json, content/Dien.md. Không sửa power-cycle.js/css (agent cyclelink), không file dùng chung.

## Đo trước/sau
- Chart manifest (Dien/, lazy=0): trước 190 chart / 483 dataset / 67 bảng; sau 190 / 483 / 68 bảng. compare_manifest: 0 mất chart/dataset/điểm, 0 lỗi mới.
- Playwright 1440x900: console/pageerror trước = 0, sau = 0. Ảnh: research-audit/shots/Dien-{before,after}-{tong-quan,buc-tranh,chu-ky}.png.
- node --check: power-consensus.js, power-picture.js, sector-runtime.js, power-cycle-core.js OK. node tests/power-cycle.test.cjs, power-insights.test.cjs pass. pytest test_power_backtest_{bench,evt,nav}, test_power_overview, test_power_policy: 31 passed. tests/test_power_feeds.py không chạy được trên Windows (import fcntl), không liên quan thay đổi.

## Bảng finding
| Finding | Trạng thái | Thay đổi (trước -> sau) |
|---|---|---|
| F-01 consensus POW lỗi thời (P0) | partial | power-consensus.js: gắn cờ khi LNST mẹ lũy kế kỳ BCTC mới nhất (từ POWER_FIN) >= dự phóng cả năm. POW: 6.434 tỷ (9T/2026) >= 5.988,5; ô P/E fwd có dấu * + title, tooltip 2 chart (P/E fwd, LNST 26F), KPI ghi "1 mã có LNST 9T/2026 >= dự phóng". Số không bị sửa/xóa. Chưa sửa builder build_power_consensus.py (lọc báo cáo trước kỳ BCTC) vì cần quyết định phương pháp |
| F-02 rổ định giá 20 mã (P0) | not-fixed | Nằm ở data/valuation-backtest, valuation_*.py, valuation-backtest.js (file dùng chung) -> handoff |
| F-03 P/E percentile 0 trên LNST đỉnh | not-fixed | Cần sửa valuation-backtest.js (dùng chung) -> handoff |
| F-04/F05(cycle)/F04(cycle) phạm vi 29/39 hồ | fixed (phần nhãn) | build_power_cycle.py + data/power-cycle.json: drivers.inflow.label "Nước về 29 hồ EVN đủ số liệu" -> "Nước về 29/39 hồ EVN đủ số liệu (không gồm Hòa Bình, Sơn La, Lai Châu, Tuyên Quang, Thác Bà…)"; thêm drivers.inflow.excluded_reservoirs (10 hồ). power-cycle.js đã hiển thị label này trong sub chart nên không cần sửa UI. Link tới dien-hydro-reservoirs: handoff |
| F-06 hai chuỗi JKM | partial | power-picture.js KPI LNG JKM: "ICE futures" -> "ICE Feb27 (hợp đồng đơn; tab Chu kỳ dùng Yahoo JKM=F liên tục)" (hợp đồng lấy từ S.lng_jkm.symbol). CONFLICT chưa chọn chuỗi (24,774 vs 26,765 USD/MMBtu ngày 08/12/2026 theo audit) |
| F-07 GSO vs EVN ở tab Chu kỳ | not-fixed | Câu ghi chú nằm trong power-cycle.js -> handoff |
| F-08 thủy điện 9T khác nguồn | fixed | index.html, ⓘ Lưu ý dữ liệu của dien-11-sources: thêm đối chiếu bản tin ngày (đã kiểm daily-data: 2026 271/273 ngày, 2025 269/273 ngày): thủy điện 64,98 vs 73,41 (-11,5%) so lũy kế EVN 68,48 vs 75,15 (-8,9%); tổng 264,06 vs 237,74 (+11,1%) so +9,3% EVN. Ghi rõ chưa chọn nguồn chuẩn (CONFLICT) |
| F-09 Pmax kỷ lục | fixed | index.html dien-02 và KPI fallback: 25/06/2026 -> 24/06/2026 (cơ sở thương phẩm). Đối chiếu daily-data: 24/06 pmax_mw 57.536,7 (đầu cực 58.327,9); 25/06 57.098,1. Lưu ý: bài EVN 07/07 được dẫn làm nguồn KPI; ngày trên trang giờ theo dữ liệu bản tin ngày trong repo |
| F-10 chu kỳ pha nhiễu (58 lần đổi pha) | not-fixed | Logic pha giữ nguyên (T03); cần sửa cycle_engine.py/valuation_backtest.py (dùng chung) |
| F-11 nhãn "dẫn dắt" ONI/nước về | not-fixed | Chữ nằm trong power-cycle.js -> handoff. Ghi bằng chứng trong mapping/power.json (đồng thời, không dẫn dắt) |
| F-12 ba rổ "18 doanh nghiệp" | partial | power-consensus.js phương pháp: thêm đoạn nêu rổ 18 mã của Tài chính/Consensus (có GEX, TV2; không PGV, DTK) khác rổ Chu kỳ (có PGV, DTK; không TV2, GEX; đã kiểm power-cycle.json tickers) và rổ định giá lịch sử. Không đổi danh sách mã (cần dữ liệu) |
| F-13 known FMP 2023-24 | not-fixed | power-cycle.js:88 (không được sửa) -> handoff |
| F-14 / F03(cycle) KPI và hero tĩnh | fixed | index.html: ONI "JAS 2026 +2,16" -> "SON 2026 +2,73" (daily-data enso_oni 2026-10-31 = 2,73) ở Đọc nhanh và fallback KPI; sector-runtime.js ghi đè động #rq-oni từ dữ liệu khi có; "Lũy kế 9T/2026" là số EVN công bố, giữ |
| F-15 nhãn "Giảm tốc" | partial | power-cycle-core.js: regimeLabel khi regime=down mà g3>0 -> "giảm tốc (Giảm tốc/Suy giảm; sản lượng 3 tháng vẫn +16,5% so cùng kỳ, chỉ tăng chậm lại)" (số lấy động từ g3). Cũng xử lý F10(cycle) ở thẻ tóm tắt/summary dùng regimeLabel. Chữ regText trong power-cycle.js còn "suy yếu" -> handoff |
| F-16 assessment rỗng | not-fixed | Cần người duyệt luận điểm; không tự viết |
| F-17 đếm chồng liên kết | not-fixed | power-cycle.js -> handoff |
| F-18 consensus mỏng | partial | Tooltip/xám cho n<2 đã có sẵn; thêm title "Chỉ 1 CTCK có LNST dự phóng" ở ô P/E fwd |
| F-19 gió/IIP 2026-11 | not-fixed | Chỉ ghi trong mapping/power.json (cần soát nguồn, không có dữ liệu mới) |
| F-20 câu suy luận EVN | fixed | dien-02: "sẽ dồn" -> "có thể dồn ... (xem phải thu và số ngày thu tiền ở tab Tài chính)" |
| Cycle F01 (P0) kết luận mục 06 | not-fixed | power-backtest*.js ngoài danh sách sở hữu rõ ràng của tôi (chỉ power-cycle-core.js); handoff: thêm câu sinh từ power-backtest-nav/evt: NAV sớm 130,3 < mua-giữ 283,9 < VN-Index 306,6; 14 sự kiện (7/7); downturn +2,15 đ.p. (n=6) vs upturn +4,47 (n=7) |
| Cycle F09 nhãn ONI/known | not-fixed | power-cycle.js -> handoff |
| Cycle F16 tháng dở | not-fixed | UI đã chặn bằng known; không đổi schema JSON |
| Cycle F11, F12, F13, F14, F15, F19 | not-fixed | power-cycle.js hoặc script backtest/nghiên cứu (chưa chạy run_power_cycle_research.py) |

## Logic kinh tế đã hiệu chỉnh
- Dự phóng cả năm đã bị lợi nhuận lũy kế vượt không còn hiển thị như P/E forward "sạch": gắn cờ lỗi thời (tách "dự phóng" khỏi "đã thực hiện").
- Chế độ "suy yếu" khi sản lượng vẫn tăng: hiển thị "giảm tốc" kèm mức tăng thực.
- Nguồn nhiên liệu JKM: nêu rõ hợp đồng đơn, không phải chuỗi liên tục.
- Đọc nhanh: ONI cập nhật theo dữ liệu (SON 2026 +2,73), không còn số đứng yên.

## Mapping
research-audit/mapping/power.json: 17 dòng (14 def id + q-* + valuation); id chart đã kiểm trong index.html (chMonthly dien-08, chPmax dien-09, chMixShare dien-07, chEnso dien-04, chCoalM dien-12, chGasM dien-13, chFmpTrend dien-15). Điện không có validation.items nên verdict/p_adj = null; tương quan từ audit đợt 1 ghi ở trường ref, không tính lại. Không thấy id sai trong bảng SRC_CHART của LINK_DESIGN mục 6. inflow dùng block dien-hydro-reservoirs (tĩnh).

## Handoff
1. [cyclelink agent, Dien/app/power-cycle.js] F-07 ghi chú GSO vs EVN dưới chart output (2026-10: 29,14 vs 31,58 tỷ kWh); F-11 đổi nhãn "dẫn dắt" cho ONI/nước về; F-13/F14 known FMP 2023-24 -> 2025-02-10 và chuyển fmpYears sang data/; F09 nhãn ONI "giữa mùa"; F-17 định lượng đếm chồng; regText "suy yếu" -> "giảm tốc" khi g3>0; chip Bức xạ trỏ dien-solar-potential; chip Mưa/Nguồn cung khí deep-link sang Bức tranh.
2. [Điều phối viên] power-cycle.js đã nhận label nước về mới qua data; chạy lại run_power_cycle_research.py cuối đợt nếu cần đồng bộ power-cycle-research.json (tôi không chạy).
3. [Chủ file dùng chung] F-02/F-03/F-10: valuation-backtest.js, valuation_*.py, cycle_engine.py (rổ 20 mã, pe_norm cạnh P/E, regime xác nhận trong ma trận).
4. Cycle F01 trong power-backtest*.js (thêm câu kết luận động từ nav/evt).
5. data/power-cycle.json sau khi chạy lại builder có thêm khóa phases.stable (do cycle_engine hiện hành), các giá trị khác y hệt (so sánh khóa-theo-khóa: chỉ built_at, phases.stable, drivers.inflow.label/excluded_reservoirs khác).
6. Quyết định người dùng T03: Điện dùng ngưỡng pha cố định 1% (band_g/band_d) khác 25 ngành dùng deadband MAD; không đổi logic.
7. CONFLICT chưa chọn: GSO vs EVN (điện sản xuất), ICE vs Yahoo JKM, VBT vs cycle P/E, thủy điện 9T 68,48 vs 64,98.

## Limitation
Không sửa được power-cycle.js nên phần lớn finding tab Chu kỳ chưa xử lý. Không QA thị giác chi tiết ngoài ảnh chụp và manifest; không chạy test_power_feeds.py (fcntl).

## scorecard_after (Dien, tab Bức tranh/Tài chính)
| Mục | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Nhất quán dữ liệu | 12 | 14 | ONI, Pmax ngày, ghi chú 9T hai nguồn, nhãn JKM, rổ 18 mã được nêu; CONFLICT vẫn chưa chọn |
| Logic kinh tế | 14 | 15 | F-20 "có thể", cờ dự phóng lỗi thời, nhãn giảm tốc |
| Insight đầu tư | 11 | 11 | F-16 chưa làm |
| Tích hợp Bức tranh x Chu kỳ | 9 | 10 | label 29/39 hồ, nhãn JKM; mapping/power.json |
| Quant | 6 | 6 | không đổi |
| Viz | 4 | 4 | không đổi |
| Cross-tab | 3 | 3 | không đổi |
| Tổng | 59 | 63 | |
Cycle (Dien-cycle): 55 -> 57 (label phạm vi hồ, regimeLabel).

## Vòng 3

Rà toàn bộ mục `fix:` trong HANDOFF_BACKLOG: mọi mục còn lại đều thuộc file dùng chung (site-navigation.js, valuation-backtest.js, research-layout.js, sector-cycle*, power-cycle*, power-backtest*, cycle_engine.py), cần dữ liệu mới (Wi ratio_ins, bank-ratios Q3/2026, tín dụng T9), hoặc cần người dùng quyết (CONFLICT nguồn, logic pha Điện T03, nguồn chân lý iframe, luận điểm F-16). Skip: cần người dùng/dữ liệu/file chung. Không sửa file, không đổi chart; không cần đo lại.
