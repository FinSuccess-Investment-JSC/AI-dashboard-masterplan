# Det-may: thay đổi đợt 2 (11/12/2026)

Worktree `wt-research-audit`, nhánh `research-audit-2026-12`. Không commit, không chạy prepare_release, không thu thập dữ liệu mới. Chữ bị đổi: xem `research-audit/content/Det-may.md`. Mapping chỉ báo: `research-audit/mapping/textile.json`.

## 1. Trạng thái finding

| ID | Mức | Trạng thái | Việc đã làm / lý do |
|---|---|---|---|
| TX-01 | P0 | partial (CONFLICT giữ nguyên) | dm-02 ghi nhãn phạm vi cạnh từng bộ số: dòng đầu lấy động từ chuỗi Hải quan ("11T/2026 36,85 tỷ USD, +2,4%"), số VITAS 35,72 tỷ (+3,3%) kèm câu "phạm vi chưa đối chiếu được". news ev6/ev7 gắn nhãn VITAS và số Hải quan tương ứng. CONFLICT: 35,72 (VITAS) so 30,26 (Hải quan, 9T) chưa có căn cứ chọn; mục tiêu 48 tỷ vẫn nền VITAS |
| TX-02 | P0 | partial | config: note chỉ báo vn_garment_vol "KHÔNG dùng làm tín hiệu" + gắn cờ `rows[].flag` cho 12 tháng 2023 (nghi gãy chuỗi NSO), builder đã chạy. insight chGarment viết lại theo số động. Chưa làm: ẩn percentile 100% trên UI Chu kỳ (shared), xác minh biểu NSO 2023 (cần nguồn) |
| TX-03 | P0 | fixed | chImpYoy thêm đường "Vải + bông + xơ sợi (3 nhóm, như chỉ báo Chu kỳ)", đổi nhãn "Tổng 4 nhóm (gồm nguyên phụ liệu)", tooltip thêm kim ngạch 3 nhóm, chú thích chân chart. Kiểm trên trang: cuối chuỗi YoY tháng 3 nhóm +13,2% so 4 nhóm +8,6% (đúng định nghĩa hai tab) |
| TX-04 | P1 | not-fixed (handoff) | tên khu "Chỉ báo dẫn dắt" nằm trong `sector-cycle.js` dùng chung |
| TX-05 | P1 | not-fixed (handoff) | hiển thị g3 cạnh pha nằm trong `sector-cycle.js` dùng chung |
| TX-06 | P1 | fixed (trừ news) | insight chExportMkt và chUsRetail tính tỷ trọng Mỹ từ data (46%, 12 tháng đến T10/26; 2025: 45,1%); config note us_retail "~50%" thành "~45% (2025 45,1%)". news "khoảng 40%" giữ nguyên: trích bài, nền VITAS (CONFLICT, không chọn) |
| TX-07 | P1 | fixed | insight chUsIS tính từ chuỗi: T9/26 2,01 lần, chỉ 9/93 tháng từ 2019 thấp hơn (thấp nhất 1,78, T6/21). Bỏ mảng fallback gõ tay |
| TX-08 | P1 | fixed | dm-35 đổi tiêu đề bỏ "dẫn trước", thêm lưu ý không ổn định và nhãn đồng thời. Hằng số 2,3 (độ dịch trục) giữ vì đổi sẽ đổi hình chart |
| TX-09 | P1 | partial | KPI "LNST TTM" ghi "hợp nhất, gồm cổ đông thiểu số"; mục Phương pháp thêm dòng đối chiếu với LNST cổ đông mẹ, rổ 7 mã của Chu kỳ. Không thêm lựa chọn chỉ tiêu npat_parent (cần dữ liệu cột mới, ngoài phạm vi an toàn) |
| TX-10 | P1 | partial | code đã loại trùng VGT-HTG khi cùng trong rổ (ghi ở foot và Phương pháp). Chỉ thêm giải thích rổ khác nhau giữa hai tab; không đổi rổ mặc định |
| TX-11 | P1 | partial | dm-13 chart-sub nêu rõ rổ May có GIL, khác rổ 7 mã; hero ghi "P/E rổ May (VNDirect, gồm GIL)". Chưa thêm liên kết tới P/E rổ Chu kỳ (cần sửa shared) |
| TX-12 | P1 | not-fixed (handoff) | nhãn "Chưa đủ bằng chứng" thuộc `valuation-backtest.js` dùng chung |
| TX-13 | P1 | partial | dm-02 cập nhật số động (11T), thêm đề xuất Mục 301 35% 25/11/2026 và mốc 11/03/2027 (từ news.json). `data/sector-assessment/textile.json` (luận điểm, catalyst) KHÔNG điền: cần người dùng xác nhận luận điểm; catalyst-board là shared |
| TX-14 | P1 | fixed (cần chạy research) | config khai `regime_flags.covid_shock` 2020-04..2021-10 (stress, không loại khỏi kết quả chính); builder gắn `stress` cho 19 dòng pha. Bản độ nhạy loại Covid chỉ có sau khi điều phối viên chạy `sector_cycle_research.py` |
| TX-15 | P1 | not-fixed | PSF/PTA/MEG cần kiểm với STK/ADS, nhóm sợi chỉ 2 mã (<3 mã/phân ngành) và `views` chỉ có `all`: cần quyết định thiết kế, không tự thêm |
| TX-16 | P1 | fixed | `cfNote` (foot chart LCTT, CAPEX, vốn lưu động) nối thêm danh sách mã lệch số năm (ADS, TNG, VGT, STK, MSH, VGG, GIL; 26 cặp mã-năm) và nêu năm lệch không dùng số quý |
| TX-17 | P2 | partial | tên series và chú thích chân chart ghi rõ IIP vẽ ×10 và số thật ở bảng. Trục phụ thật cần ChartTypes (shared) |
| TX-18 | P2 | fixed | chCotton nối 96 tháng 2015-2022 từ `SECTOR_CYCLE.textile` (IMF Cotlook A) vào 46 tháng sẵn có: 46 thành 142 điểm, số từ 2023 không đổi; dm-02 và hero hết "bông ICE". Dời thẻ script `data/cycle/textile.js` lên trước `textile-dashboard.js` |
| TX-19 | P2 | not-fixed (handoff) | quy tắc cờ trong `scripts/sector_cycle_build.py` |
| TX-20 | P2 | not-fixed (handoff) | nhãn vintage ở khu 03 thuộc `sector-cycle.js`; đã ghi vào `transform_note`/`note` cho khi UI hiển thị |

## 2. Thay đổi cụ thể (file, trước thành sau)
- `Det-may/index.html`: dm-02 (xem content log C1-C4); dm-35 tiêu đề + lưu ý (C8); dm-13 chart-sub (C9); thẻ `<script data/cycle/textile.js>` chuyển từ cuối trang lên ngay trước `app/textile-dashboard.js`. Hash `?v=` chưa cập nhật (prepare_release do điều phối viên).
- `Det-may/app/textile-dashboard.js`: helper `usShare12()`; insight chExportMkt, chUsRetail, chUsIS, chGarment; chCotton 46 thành 142 điểm (bảng tbl-cotton 143 dòng gồm tiêu đề); bỏ mảng `isr` gõ tay; hero "Bông Cotlook A (IMF)", "P/E rổ May"; điền `#dm02-live`, `#dm02-cost`.
- `Det-may/app/textile-inputs.js`: chImpYoy thêm đường 3 nhóm (đối chiếu 11/2026: 3 nhóm 1.895,5 triệu USD ở Chu kỳ).
- `Det-may/app/textile-finance.js`: `cfNote` thêm mã lệch LCTT; KPI LNST nhãn; mục Phương pháp thêm dòng LNST hợp nhất so với cổ đông mẹ.
- `data/textile/news.json` + `data/textile-news.js` (dựng bằng `scripts/build_textile_news.py`): ev6, ev7 gắn nhãn phạm vi.
- `scripts/cycle_configs/textile.py`: `source_chart` + `transform_note` cho 7/7 chỉ báo; `garment_output` (cờ 2023); `regime_flags`; note us_retail, vn_garment_vol. Đã chạy `python -X utf8 scripts/sector_cycle_build.py textile`: `data/cycle/textile.json|js` đổi đúng các trường mới (source_chart, transform_note, note 2 chỉ báo, flag 12 dòng garment, stress 19 dòng pha, regime_flags, built_at). Số `rows`, `validation` KHÔNG đổi (so từng khóa).
- `research-audit/mapping/textile.json` (mới), `research-audit/tools/dm_measure.py` (công cụ đo), `research-audit/shots/Det-may-*.png|json`, `research-audit/content/Det-may.md`.

source_chart đã gắn (id kiểm tồn tại trên trang bằng DOM): input_imports gắn chImpYoy/dm-48; us_inv_sales gắn chUsIS/dm-32; us_retail gắn chUsRetail/dm-27; eu_imports gắn txEuDemand/dm-58; us_imp_6204 gắn chUsHsShare/dm-36 (dự phòng chUsHsVn/dm-37); vn_garment_vol gắn chGarment/dm-06; cotton_price gắn chCotton/dm-10. Chỉ báo không chart gốc: không có (op textile_exports có txAnnual/dm-42 nhưng không nằm trong `indicators[]`, ghi ở mapping). Chart chi phí (chMinWage, chCostIdx, chPoly, chPsfSpread, chYarnSpread) không có chỉ báo: ghi ở `charts_without_indicator`.

## 3. Logic kinh tế đã hiệu chỉnh
- Phân biệt phạm vi số xuất khẩu (VITAS so nhóm Hải quan) thay vì đặt cạnh nhau như cùng một số.
- Bỏ khẳng định "tồn kho Mỹ dẫn trước 1-2 quý/6 tháng" và "sản lượng nhanh hơn kim ngạch = đơn giá gia công giảm": kiểm định chu kỳ cho độ trễ 0 và sản lượng dấu ngược.
- Insight dưới chart nay là "quan sát có số, có kỳ" lấy từ data; không còn câu cứng dễ lỗi thời (2,1 lần, "một nửa").
- Giữ ranh giới: số này nói về kim ngạch/vận hành; P/E và pha cổ phiếu không được suy từ nó.

## 4. Kiểm thử
- `node --check`: textile-dashboard.js, textile-inputs.js, textile-finance.js: OK. `node tests/textile-inputs.test.cjs`: PASS.
- `pytest tests/test_cycle_textile.py tests/test_textile_*.py`: 38 passed (trước và sau).
- `python -X utf8 scripts/sector_cycle_build.py textile --check` OK trước khi ghi; ghi thật xong.
- Playwright Chromium 1440x900, `http.server` cổng 8927, `research-audit/tools/dm_measure.py`: console/pageerror/requestfailed = 0 trước và sau. Chart (canvas / svg lớn) theo tab trước = sau: mt1 0/1, mt2 21/4, mt14 64/1, mt15 15/0, mt4 0/0, mt7 0/0. Đã xem ảnh chImpYoy (đường 3 nhóm vẽ), dm-02 (tile 36,85 tỷ USD theo Hải quan và 35,72 tỷ USD theo VITAS). Ảnh: `research-audit/shots/Det-may-before-mt2|mt15.png`, `Det-may-after-*.png`.
- Không kiểm: rendering chCotton dài 142 điểm bằng mắt (chỉ kiểm số dòng bảng và không lỗi console).

## 5. Handoff
- `assets/sector-cycle.js` (+ bản chép trong 25 gói): TX-04 đổi tên khu 03 cho Dệt may hoặc thêm dòng "6/7 chỉ báo đồng thời"; TX-05 hiển thị g3 cạnh pha; TX-20 nhãn vintage; ẩn percentile/điểm cuối chỉ báo có cờ "không dùng làm tín hiệu" (vn_garment_vol); hiển thị `source_chart`/`transform_note` (builder đã mang theo).
- `assets/valuation-backtest.js`: TX-12 nhãn "Chưa đủ bằng chứng; 1 episode" cạnh percentile.
- `assets/catalyst-board.js` + `data/sector-assessment/textile.json`: TX-13 cần người dùng xác nhận luận điểm; catalyst có lịch từ news topics: điều trần 25/01/2027, quyết định Mục 301 muộn nhất 11/03/2027, kết luận sở hữu trí tuệ 28/02/2027.
- `scripts/sector_cycle_build.py`: TX-19 (cờ lặp số cho chuỗi làm tròn 2 chữ số, kiểm gãy chuỗi theo YoY).
- `scripts/sector_cycle_research.py` (điều phối viên chạy lại): để có `sensitivity.no_covid` cho textile sau TX-14.
- `assets/chart-types.js`: trục phụ cho chGarment (TX-17).
- `scripts/prepare_release.py`: cập nhật `?v=` cho index.html và các file app đã sửa; đồng bộ `Det-may/app/` nếu có bản gốc trong `assets/` (không có đối với các file textile-*).
- Điều phối viên: các file khác trong worktree (sector-cycle.js/css đang bị sửa bởi agent khác).

## 6. Limitation
- CONFLICT còn mở: phạm vi số VITAS (9T 35,72 tỷ) so chuỗi Hải quan (30,26 tỷ); "Mỹ khoảng 40%" (VITAS) so 45-46% (Hải quan); P/E rổ May (gồm GIL) so rổ 7 mã Chu kỳ.
- Không xác minh nguồn ngoài (VITAS, OTEXA, NSO 2023). Không đọc đủ peer-valuation.js, financial-comparison.js.
- chGarment vẫn vẽ IIP ×10 cùng trục.
- Số "Mỹ 46%" tính trên 12 tháng đến T10/26 (T11/26 chưa có chuỗi sang Mỹ), khác 45,1% của năm 2025.

## 7. scorecard_after
Chỉ nâng khi đã sửa và có bằng chứng.

| Tiêu chí | Trước | Sau | Bằng chứng |
|---|---|---|---|
| data_consistency (20) | 10 | 13 | TX-03 (3 nhóm cùng định nghĩa Chu kỳ), TX-06, TX-07, TX-18 sửa; TX-01, 09, 11 mới ghi nhãn, CONFLICT còn |
| economic_logic (20) | 13 | 14 | TX-08, bỏ suy luận đơn giá gia công; vẫn thiếu driver biên (TX-15) và tên khu 03 (TX-04) |
| investment_insight (20) | 9 | 10 | dm-02 nay có số 11T và mốc Mục 301 từ data; vẫn chưa có luận điểm/catalyst board |
| integration (20) | 9 | 11 | `source_chart` cho 7/7 chỉ báo đã nằm trong data/cycle/textile.json, mapping/textile.json; input_imports đối chiếu được trên chart; chưa có liên kết UI hai chiều |
| quant (10) | 7 | 7 | regime_flags đã khai nhưng độ nhạy loại Covid chưa sinh (chờ research); TX-19 chưa sửa |
| viz (5) | 3 | 3 | chGarment vẫn ×10 cùng trục |
| cross_tab (5) | 3 | 3 | nhãn rổ P/E; chưa có đối chiếu số liệu tự động giữa tab |
| Tổng | 54 | 61 | |

## Vòng 3 (11/12/2026)
Không có mục nào nằm hoàn toàn trong phạm vi sở hữu còn làm được: không đổi file.
| Mục | Kết quả | Lý do |
|---|---|---|
| TX-04, 05, 20 (sector-cycle.js), TX-12 (valuation-backtest.js), TX-13 catalyst (catalyst-board), TX-17 trục phụ (chart-types.js), TX-19 (sector_cycle_build.py) | skip | file chung |
| TX-09, TX-15 | skip | cần cột dữ liệu mới / quyết định thiết kế |
| TX-13 luận điểm, CC-02, CC-03 | skip | cần người dùng |
| CONFLICT VITAS 35,72 vs Hải quan 30,26; Mỹ 40% vs 45-46%; P/E rổ May vs 7 mã | skip | giữ nguyên, không có căn cứ chọn |
| Tinh gọn chữ | skip | không còn ứng viên chắc chắn |
Kiểm thử: Playwright (cổng 9140): 0 lỗi; canvas mt1 0 (svg 1), mt2 21, mt14 62, mt15 15.
