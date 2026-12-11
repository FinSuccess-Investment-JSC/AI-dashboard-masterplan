# Bank · thay đổi đợt 2 · 11/12/2026

Phạm vi sửa: `Bank/app/bank-wi.js`, `scripts/cycle_configs/bank.py`, `data/cycle/bank.json|js` (qua `sector_cycle_build.py bank`), `research-audit/mapping/bank.json`, `research-audit/content/Bank.md`, `research-audit/tools/bank_pw.py`. Không động `Bank/index.html`, file dùng chung, `data/bank-wi-data.js`.

## Finding -> trạng thái

| Finding | Trạng thái | Thay đổi (trước -> sau) |
|---|---|---|
| BANK-01 tab Chu kỳ | not-fixed | Cần gắn `sector-cycle.js` (file dùng chung, ngoài phạm vi) + quyết định iframe/Vercel. Handoff |
| BANK-02 nhãn kỳ macro | fixed | `bank-wi.js` insight/KPI macro: "GDP Q2/2026, 8T, 6T" -> nhãn từ điểm cuối (GDP Q3/2026 9,95%; FDI/đầu tư công 10T; thu NS 9T). Cán cân cùng kỳ 2025 lấy từ chuỗi (bỏ "20 tỷ USD" cứng). Block macro vẫn không render (BANK-05) |
| BANK-03 nhãn tháng | fixed | Đọc nhanh: "(T7/2026)/(T6/2026)" -> T8/2026 cho cả hai (17,4% và 13,6%); funding "Tín dụng tháng 7/2026" -> `mo(cr[0])`; deposit-rates: câu "tăng ... lên 5,40% (T7/2026)" -> "4,67% (T9/2025) -> đỉnh 5,90% (T4–T9/2026) -> 5,40% (T11/2026)" |
| BANK-04 hằng số lỗi thời | fixed | ON min 0,75% -> 0,48% (từ dữ liệu); "1T gần trần 5%" -> "1T 6,80% so cho vay qua đêm NHNN 5,00%"; OMO đỉnh "~300" -> 255 nghìn tỷ (09/09/2026); FX bỏ "DXY về vùng 101" (DXY 104,7 là đỉnh mẫu); TPCP 10Y "4,43% từ 4,35%" -> hai mốc đấu thầu từ dữ liệu; limitation trái phiếu "tháng 9 snapshot 11/09" -> tháng cuối + ngày quan sát (25/11) |
| BANK-05 5 block không host | not-fixed (chữ đã sửa nhưng không hiển thị) | Đã sửa mã chữ ở hero, global-gap, #coverage-count; nhưng trên DOM hiện tại (sau research-layout.js) ba phần tử này không còn nên không thấy trên trang (kiểm Playwright: `.global-gap`, `.hero-aside`, `#coverage-count` = null). Mã sửa: hero "20/20 nhóm đã nối" -> "20 nhóm đã nối, 15 đang hiển thị"; global-gap liệt kê omo, bonds-macro, macro, forecast, news. Thêm host = đổi cấu trúc (người dùng bỏ tab 5 ngày 25/11): handoff quyết định |
| BANK-06 hai định nghĩa NPL | partial | `asset-quality` method nêu cả hai (2,037% mẫu phân loại 1–5; 2,020% npl_ratio Wi); KPI ghi "NPL (npl_ratio Wi)"; note sector_npl trong cycle. Methodology (`research-layout.js:178`) là file dùng chung: handoff |
| BANK-07 định giá lệch ngày | fixed | Caption bảng: "P/B giá 10/09/2026" -> `price_date` (01/12/2026); method/gap nêu chuỗi ngành đến 08/10/2026, 282 phiên; P/E ≤0 -> "n/m" (SGB −146x). P/E dương lớn (EIB 148x, STB 88x) giữ nguyên số |
| BANK-08 ba nguồn ROE | partial | Thêm dòng cảnh báo kỳ dưới bảng so sánh (Stock Analysis FY/quý vs Wi TTM). `financial-comparison.js` là bản chép chung 24 trang nên không sửa |
| BANK-09 trace cycle-page | partial | `source_chart` + `transform_note` cho 7/7 chỉ báo; mapping/bank.json. Mở rộng lịch sử chart từ data/cycle: không làm (đổi chart) |
| BANK-10 pha Giảm tốc | partial | Thêm note vào `CONFIG.notes` (pha = đạo hàm, không phải mức/lợi nhuận; 4 view chung 1 chuỗi). Hiển thị g3/phân vị cạnh nhãn = UI chung: handoff |
| BANK-11 bằng chứng yếu | partial | Note "bằng chứng yếu, không dùng làm tín hiệu mua/bán" trong cycle; số validation giữ nguyên |
| BANK-12 note không bằng chứng | fixed | bank.py: "dẫn trước nợ xấu 4-8 quý", "tăng sau 4-8 quý" -> "giả thuyết kinh tế, chưa kiểm định"; deposits_total ghi kiểm định chỉ so với doanh thu/LNST; đã build lại, chỉ khác note/source_chart/transform_note/built_at, validation y nguyên |
| BANK-13 thiếu chỉ báo, driver Earnings rỗng | not-fixed | Thêm chỉ báo đổi họ kiểm định Holm của các cặp hiện có (p_adj) và cần chuỗi mới: không an toàn. Ghi nhận |
| BANK-14 VCB bất thường | fixed | Card bank-ratios thêm data-gap: VCB Q2 LNST mẹ 14.542 tỷ (Q1 9.457; Q3 9.033) chưa xác minh, chưa loại khỏi ROE TTM ngành; Đọc nhanh nêu ROE "gồm khoản VCB Q2 chưa loại" |
| BANK-15 dấu thời gian | partial | "TTM Q2/2026" hardcode -> `PQ` từ `sector_ttm` (7 vị trí); pill hero sửa trong mã nhưng không hiển thị (hero không còn trong DOM); tiền tố insight "AI · khung 11/09/2026, số tính lại ... kiểm 02/12/2026". Wi bank-ratios Q3 cần dữ liệu mới: handoff |
| BANK-16 định giá lịch sử | partial | Cảnh báo "chuỗi chỉ 282 phiên, chưa đủ percentile/ngưỡng rẻ-đắt" trong card valuation; backtest định giá thuộc `valuation_*` (dùng chung) |
| BANK-17 SOBs 12T phẳng | partial | Gap tự tính: giữ gần như một giá trị 9 tháng liên tiếp (đến T11/2025), chưa xác nhận niêm yết giữ nguyên hay điền tiếp. Không đổi chart/marker |
| BANK-18 ngưỡng monitor | fixed | "ngưỡng do AI đề xuất" -> thêm "chưa backtest" ở cả 5 monitor |
| BANK-19 evidence TT14/TT25 | not-fixed | Cần mở nguồn pháp lý (không thu thập mới) |

## Logic kinh tế đã hiệu chỉnh
- Tách fundamentals / giá / định giá: Đọc nhanh và insight valuation không còn viết "P/B đang chiết khấu biên nén và nợ sớm"; ghi P/B ngành 1,41x (08/10/2026) vs 1,64x (03/09/2025), ROE TTM 17,6% kèm cờ VCB, "chưa đủ dữ liệu để gán nguyên nhân".
- Lãi suất: câu "LS tăng ~120 bps đi thẳng vào COF" thành "COF TTM trễ so lãi niêm yết đã hạ khỏi đỉnh".
- Tỷ giá: DXY ở đỉnh mẫu nên diễn giải theo hướng hạn chế dư địa hạ ON/bơm OMO (có điều kiện), không còn "áp lực dịu".
- Trạng thái ngành "tăng trưởng có điều kiện" sinh từ ba điều kiện dữ liệu thay vì câu cố định.
- Cycle: note giả thuyết (npl dẫn sau tín dụng 4-8 quý) hạ thành "chưa kiểm định".

## Kiểm thử
- `node --check Bank/app/bank-wi.js` OK.
- `PYTHONUTF8=1 pytest tests/test_bank_wi.py tests/test_cycle_bank.py tests/test_company_comparison.py`: 20 + 16 passed (không có PYTHONUTF8, test_bank_wi lỗi cp1252 sẵn có trên Windows; `test_bank_update.py` lỗi `fcntl` sẵn có trên Windows, không chạy được).
- Playwright 1440x900 cổng 8923 (`research-audit/tools/bank_pw.py`): trước và sau đều 0 console error, 0 pageerror. Số chart (canvas/svg) mt1 1/17 -> 1/17, mt2 23/48 -> 23/48, mt4/mt7/mt9 0/0 không đổi.
- Ảnh: `research-audit/shots/Bank-before-mt1|mt2.png`, `Bank-after-mt1|mt2.png`.
- Builder: `python -X utf8 scripts/sector_cycle_build.py bank` -> chỉ khác note chỉ báo, `source_chart`, `transform_note`, data_quality.notes (+1), built_at.

## Handoff
- `research-layout.js` (dùng chung): Methodology dòng ~178 "NPL = nhóm 3–5/dư nợ cho vay" cần ghi 2 định nghĩa; câu "tháng 9/2026 và cơ cấu ngành..." (gap trái phiếu) đã lỗi thời.
- `financial-comparison.js` (dùng chung): thêm nhãn kỳ ngay trong bảng nếu muốn thay cho dòng cảnh báo JS của Bank.
- Tab Chu kỳ cho Bank (BANK-01/10/11): gắn `sector-cycle.js`; `data/cycle/bank*` chưa trang nào nạp; hiển thị g3 và phân vị cạnh nhãn pha. `data/cycle/bank-research.*` đang bị sửa bởi tiến trình khác trong worktree, không phải của agent này.
- Quyết định sản phẩm: có thêm host cho 5 block Wi (omo, bonds-macro, macro, forecast, news) không (người dùng đã bỏ tab 5 ngày 25/11/2026).
- Dữ liệu cần làm mới (không thu thập ở đợt này): Wi bank-ratios Q3/2026 (cycle đã có 2026Q3 cho 24 bank), tín dụng/huy động T9, `sector_daily` định giá sau 08/10/2026 (script `build_bank_wi.py`).
- Chưa kiểm: trang nhúng Vercel (repo bank-dashboard) không thuộc repo này.

## Limitation
- Block macro/omo/bonds-macro/forecast/news không render nên các sửa insight trong macro/bonds-macro chỉ kiểm bằng đọc mã (omo, bonds-macro có insight đọc trong research-source). Macro không kiểm được trên DOM.
- Chưa sửa các hằng số cứng còn lại trong insight (ví dụ "413 -> 574 nghìn tỷ" KBNN, "EIB tháng 1–7/2026" trong HTML/bank-dashboard.js) vì cần đối chiếu riêng.
- Ảnh after chưa so mắt từng pixel; kiểm bằng số chart và văn bản DOM.

## scorecard_after (không nâng điểm khi chưa sửa)
| Tiêu chí | Trước | Sau | Bằng chứng |
|---|---|---|---|
| data_consistency /20 | 11 | 15 | BANK-02,03,04,07,14 sửa nhãn kỳ và hằng số (kiểm DOM: T8/2026, price_date 01/12/2026, PQ động); BANK-06,08 chỉ gắn nhãn, chưa hợp nhất định nghĩa/nguồn; macro không render |
| economic_logic /20 | 12 | 14 | Bỏ các kết luận ngược số (DXY, SOBs "tăng", 1T gần trần, OMO 300); tách định giá khỏi fundamentals; pha chu kỳ vẫn dựa 1 chuỗi |
| investment_insight /20 | 10 | 10 | Chưa thêm CAR/room/định giá lịch sử (cần dữ liệu); chu kỳ vẫn chưa tới người dùng |
| integration /20 | 3 | 4 | source_chart+transform_note 7/7 và mapping/bank.json; chưa có tab Chu kỳ, 5 block chưa host |
| quant /10 | 6 | 6 | Giữ số validation; note giả thuyết "chưa kiểm định"; không đổi phương pháp |
| viz /5 | 3 | 3 | Không đổi chart; 0 lỗi console |
| crosstab /5 | 2 | 3 | Nhãn kỳ thống nhất qua PQ, cảnh báo kỳ ROE; ROE vẫn hai nguồn |
| total /100 | 47 | 55 | |

## Vòng 3

Rà toàn bộ mục `fix:` trong HANDOFF_BACKLOG: mọi mục còn lại đều thuộc file dùng chung (site-navigation.js, valuation-backtest.js, research-layout.js, sector-cycle*, power-cycle*, power-backtest*, cycle_engine.py), cần dữ liệu mới (Wi ratio_ins, bank-ratios Q3/2026, tín dụng T9), hoặc cần người dùng quyết (CONFLICT nguồn, logic pha Điện T03, nguồn chân lý iframe, luận điểm F-16). Skip: cần người dùng/dữ liệu/file chung. Không sửa file, không đổi chart; không cần đo lại.
