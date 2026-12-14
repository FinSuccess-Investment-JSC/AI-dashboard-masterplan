# Bia: thay đổi đợt 2 (11/12/2026)

Tiếp nối agent bị ngắt giữa chừng: phần sửa dở đã rà lại bằng `git diff`, kiểm thử, hoàn thiện mapping, content log, báo cáo.

## Finding -> trạng thái
| ID | Mức | Trạng thái | Thay đổi |
|---|---|---|---|
| F01 | P1 | fixed (cục bộ) | `Bia/app/beer-config.js`: chuẩn hóa x1000 cho giá trị <10 trước 2019-06 của chuỗi tourists tại trang (2018-01: 1,4302 -> 1.430,2 nghìn lượt = 1,43 triệu, khớp cycle 1.430.242 lượt). File dữ liệu dùng chung `data/retail-public-data.*` và `scripts/build_sector_public.py` KHÔNG sửa (handoff) |
| F02 | P0 | fixed | `data/beer/news.json` e1 + `data/beer-news.js`, `Bia/index.html` thẻ bia-t1, timeline trong beer-config.js: bia chịu TTĐB không thuộc diện giảm 2% VAT, VAT bia giữ 10% (đối chiếu `data/beer/policy/exposure.json`, `data/beer/input/tax_scenario.json`) |
| F03 | P1 | fixed | `chBeerPlan` đọc BEER_FIN: 9T/2026 SAB LNST gộp 3.760,6 (+8,9%, 76% KH) và cổ đông mẹ 3.583,9 (+6,6%, 73%); số cứng cũ giữ làm dự phòng |
| F04 | P1 | not-fixed (CONFLICT) | LNST Q4 lệch 9-13% giữa `company-quarterly.json` (Stock Analysis) và `beer-financials.json` (VNDirect); không có căn cứ chọn nguồn. Handoff |
| F05 | P1 | not-fixed (CONFLICT) | Sản lượng năm 2022: 4.765 (production.json) vs 5.055 (cộng tháng NSO). Không có căn cứ chọn; giữ nguyên. Handoff |
| F06 | P1 | partial | Sửa diễn đạt note `beer_output` trong `scripts/cycle_configs/beer.py`: "0,79 (n 27, Covid chi phối) -> 0,35 (n 15, từ 2023Q1)", ghi rõ chưa nằm trong validation. Chưa thêm kiểm định beer_output vào builder (file dùng chung) |
| F07 | P1 | partial | `source_chart` + `transform_note` cho 6/7 chỉ báo (xem `research-audit/mapping/beer.json`); `retail_total` không có chart gốc, ghi lý do. Chưa thêm chart retail_total (dữ liệu dùng chung họ Bán lẻ) |
| F08 | P1 | fixed | Driver d_cost, d_margin, note input_*, hero index.html, insight cơ cấu chi phí: từ khẳng định thành giả thuyết, nêu độ dẫn chưa kiểm chứng. Builder `beer` đã chạy lại (data/cycle/beer.json|js) |
| F09 | P1 | fixed | Insight chBIMaltPx/chBIMalt/chBIFx/chBIRaw, CPI: bỏ "malt trễ vì hợp đồng", "giá lúa mạch Úc" (chuỗi là Canada), "chuyển được thuế" |
| F10 | P1 | fixed | KPI/chart đổi nhãn "P/E SAB (đại diện ngành)"; insight đọc P/E và trung vị 5 năm từ COMPANY_VALUATION (12,16x vs 17,5x). Không nối dài chuỗi 2024 -> 2018 (cần dữ liệu valuation-daily dùng chung) |
| F11 | P1 | fixed | `quarters: 23` cho chBeerGM, chBeerRev (không bỏ series) |
| F12 | P2 | partial | Link `#rf-q-sintax` -> `?sub=policy#mt2` (beer-config.js, beer-market.js). Chart chết (chSinTax, beerTimeline), khai báo bia-52/53, bia-91 giữ nguyên chờ chủ trang xác nhận |
| F13 | P1 | fixed | Thêm chart bia-i08 (chBICompIn + chBICompGm) trong sub-tab Đầu vào: chỉ số giá đầu vào tổng hợp cạnh biên gộp SAB/BHN theo quý; Q3/2026: đầu vào +12,1% YoY, biên SAB +1,0 điểm; tương quan thay đổi năm SAB 0,01, BHN 0,26 (n 16), kèm cảnh báo mẫu nhỏ. Dùng hàm compQ/gmQ/corr sẵn có |
| F14 | P2 | fixed | Thẻ bia-t1 thêm dòng Q3/2026 (DT +6%, lãi ròng -11%, từ news e15) và nêu nguồn đợt tăng giá chưa thống nhất |
| F15 | P2 | not-fixed | Không có dự phóng forward trong repo; không bịa. P/E theo kế hoạch cần quyết định chủ trang |
| F16 | P2 | not-fixed | `data/sector-assessment/beer.json` giữ trống (cần nội dung catalyst được duyệt) |
| F17 | P2 | not-fixed | Giữ nhãn giới hạn sẵn có |
| F18 | P2 | no_change_needed | Giữ nguyên theo audit |

## Logic kinh tế đã hiệu chỉnh
- VAT không còn là catalyst của bia; catalyst thuế duy nhất là TTĐB 70% từ 1/1/2027.
- Chi phí đầu vào -> biên gộp: từ "quyết định" thành giả thuyết chưa kiểm chứng (corr gm_chg barley -0,26, nhôm -0,16, p_adj 1; usdvnd dấu ngược).
- P/E ngành thực chất là P/E một mã SAB (trailing), tách khỏi nhận định về lợi nhuận.
- Lợi nhuận SAB tách LNST gộp và cổ đông mẹ.

## Kiểm thử
- node --check beer-config.js, beer-input.js, beer-market.js, pkg-dashboard.js: ok.
- pytest tests/test_beer_demand.py test_beer_input.py test_cycle_beer.py: 17 passed, 189 subtests.
- Playwright (Chromium, cổng 8943, 1440x900): HEAD (git archive) và worktree đều 0 console error/warning, 0 pageerror, 0 requestfailed. Đếm chart toàn trang sau khi cuộn: mt1/mt2/mt7 canvas 68->70, svg 271->274; mt14 88->90, 332->335; mt15 82->84, 348->351 (tăng do bia-i08; không giảm).
- Ảnh: research-audit/shots/Bia-before-*.png, Bia-after-mt1/mt2/mt15.png, Bia-after-i08.png. Chỉ chụp 1440x900 bằng Chromium headless, chưa so thị giác từng pixel.
- Builder `sector_cycle_build.py beer` chạy lại: data/cycle/beer.json|js đổi (note/driver text). Builder chưa chép `source_chart`/`transform_note` (điều phối viên build lại sau khi cyclelink xong). Không chạy sector_cycle_research.py.

## Handoff
- `scripts/build_sector_public.py` + `data/retail-public-data.*`: sửa đơn vị tourists 2018-01..2019-05 ở nguồn (F01, dùng chung họ Bán lẻ).
- `data/company-quarterly.json` vs `data/beer-financials.json`: chọn một nguồn LNST quý (F04 CONFLICT); chart bia-06/bia-20 ghi nguồn "VNDirect finfo" nhưng dữ liệu Stock Analysis.
- `data/beer/demand/production.json` vs NSO tháng (F05 CONFLICT).
- `scripts/sector_cycle_build.py`: thêm kiểm định beer_output (F06), chép source_chart/transform_note.
- Bổ sung chart retail_total (F07), nối dài chuỗi P/E SAB từ valuation-daily (F10), điền sector-assessment/beer.json (F16): cần chủ trang.
- `Bia/app/sector-cycle.js`, `valuation-backtest.js`, `cycle-link.js` trong thư mục Bia/app là bản chép dùng chung do điều phối viên; không sửa.

## Limitation
Không chạy trình duyệt thật ngoài Chromium headless. Insight động trả chuỗi rỗng nếu thiếu dữ liệu (không in số cũ). Chart đếm bằng canvas + svg trong .card/.chart/[id^=ch], đo thô.

## scorecard_after (không nâng điểm khi chưa sửa)
- Dữ liệu nhất quán 12/20 (trước 10): sửa tourists, VAT, LNST gộp/mẹ; còn F04, F05 CONFLICT.
- Logic kinh tế 15/20 (trước 13): hạ khẳng định thành giả thuyết, nhãn P/E; bằng chứng: content log mục 3, 8, 11, 12, 14, 15.
- Insight đầu tư 12/20 (trước 11): thêm bia-i08, Q3/2026, số cổ đông mẹ; vẫn thiếu ASP, forward P/E, catalyst.
- Tích hợp Bức tranh x Chu kỳ 12/20 (trước 8): source_chart cho 6/7 chỉ báo (chưa hiển thị đến khi build lại); retail_total chưa có chart.
- Quant 6/10, Viz 4/5 (+1: chart 23 quý, bia-i08), Liên tab 3/5: không đổi.
- Tổng 64/100 (trước 54).

## Vòng 3

Kết quả: không có mục nào còn lại nằm trọn trong phạm vi sở hữu và không cần người dùng/dữ liệu mới/file chung. Không sửa file nào của trang.

| Mục | Trạng thái |
|---|---|
| F04, F05 | skip: CONFLICT nguồn, giữ nguyên |
| F06 kiểm định beer_output | skip: sector_cycle_build.py chung |
| F07 retail_total | skip: không có chart gốc, dữ liệu chung họ Bán lẻ |
| F12 chart chết chSinTax, beerTimeline | skip: chờ chủ trang xác nhận, không xóa chart |
| F15 forward P/E, F16 sector-assessment | skip: cần dữ liệu/analyst |
| F01 sửa tận nguồn | skip: data/retail-public-data.* và build_sector_public.py chung |

File trước -> sau: không đổi.
Kiểm thử: không có thay đổi mã nên không cần node --check/pytest/Playwright mới.
