# Sugar: thay đổi đợt 2 (11/12/2026)

Worktree `wt-research-audit`. Không commit. Chưa chạy prepare_release nên tham số `?v=` của file đã sửa chưa đổi (cần điều phối viên).

## Finding -> trạng thái
| ID | Trạng thái | Thay đổi |
|---|---|---|
| SUG-01 P0 | fixed | KPI Tồn kho/Sản lượng/Nhập khẩu + sparkline + câu sugar-02 lấy động từ `SECTOR_DAILY.sugar_vn_balance` (`Sugar/app/sector-layout.js`). Tồn kho 426k -> 376k (▲2,2% -> ▼9,8%); nhập khẩu 820k -> 816k (▼2,5% -> ▼16,1%, vụ trước 973); bỏ "cao nhất 16 vụ", thay bằng tồn/tiêu thụ 17,9% vs 19,9% (417/2099). Fallback tĩnh trong index.html cùng số. Kịch bản cơ sở sửa tương ứng. Lưu ý: audit ghi tiêu thụ 24/25 = 2022, PSD sống = 2099 nên tỉ lệ là 19,9%, không phải 20,6% |
| SUG-02 P0 | partial | `sugar-finance.js` foot(): mọi chart Tài chính ghi rổ đang vẽ và "tab Chu kỳ dùng 4 mã, không có QNS" khi rổ có QNS. Chưa làm: caption ở Định giá/backtest (valuation-backtest.js dùng chung), không đổi rổ mặc định |
| SUG-03 P1 | fixed | `sugar-finance.js:185` thay chữ dệt may |
| SUG-04 P1 | not-fixed | Cần sửa sector-cycle.js (dùng chung): handoff |
| SUG-05 P1 | partial | Thêm `source_chart` + `transform_note` cho ice11_m, sugar_wb_m (builder đã chép: JSON có trường). 4 chỉ báo còn lại không có chart cùng chuỗi, ghi lý do trong `mapping/sugar.json`. Chưa thêm ENSO/tồn kho TG làm chỉ báo (đổi kiểm định, ngoài phạm vi an toàn) |
| SUG-06 P1 | not-fixed | min_base nằm ở sector_cycle_build.py (dùng chung): handoff |
| SUG-07 P1 | partial | Driver d_margin ghi "chưa được kiểm định ủng hộ". Giữ role (đổi nhãn role cần sửa UI dùng chung) |
| SUG-08 P1 | fixed | chHfcs: 2025 (7T)* 126,024 -> 229,588 (năm đủ, policy.json 3.2); thêm 2026 (10T)* 205,885 (news.json), giữ 2026 (7T)* 131,4; confArr/note cập nhật. 2023* 247,2 vs 231,9 (policy): CONFLICT, giữ nguyên và ghi chú |
| SUG-09 P1 | fixed | KPI giá mía: delta -20,7% -> ▼14,4% so 24/25, ghi khác phạm vi (1 nhà máy so BQ toàn quốc) |
| SUG-10 P1 | partial | Ghi chú dưới chCaneArea nêu 189,36 vs 192,66 và 152 vs 128,7 (CONFLICT, không đổi số) |
| SUG-11 P1 | fixed | FC: ISO -0,2 -> -1,0 (11/2026), Green Pool -3,2 -> -6,9 (27/11, 6,91; bản trước 6,28), thêm 2 link ChiniMandi. Chưa ghi evidence.json (chưa mở trang gốc) |
| SUG-12 P1 | not-fixed | valuation-backtest.js dùng chung: handoff |
| SUG-13 P1 | not-fixed | Cần nạp catalyst-board hoặc điền sector-assessment/sugar.json (nội dung phân tích mới): để điều phối viên |
| SUG-14 P2 | partial | chSmuggled thêm cột 2024 = null ("chưa có" trong bảng). Chưa vẽ khoảng 500-600 |
| SUG-15 P2 | fixed | Bảng Vietcap cũ ghi "Số liệu lưu trữ 01/2024, không cập nhật" |
| SUG-16 P2 | fixed | Tên tab cũ -> tên hiện hành; footer bỏ ngày 09/11/2026 |
| SUG-17 P1 | not-fixed | builder/adapters dùng chung: handoff |
| SUG-18 P1 | partial | Ghi chú "chưa dùng cho kiểm định ở tab Chu kỳ" ở chart giá mía |

## File đã sửa
`Sugar/index.html`, `Sugar/app/sector-layout.js`, `Sugar/app/sugar-finance.js`, `scripts/cycle_configs/sugar.py`, `data/cycle/sugar.json|js` (qua builder; chỉ khác built_at, 2 chỉ báo có source_chart/transform_note, driver d_margin), `research-audit/mapping/sugar.json`, `research-audit/content/Sugar.md`.

## Logic kinh tế hiệu chỉnh
Bỏ kết luận "dư cung" dựng trên tồn kho cũ; thay bằng tồn/tiêu thụ nội địa giảm 19,9% -> 17,9%. Bỏ câu "giá thế giới hồi đỡ giá trong nước" vì không có chuỗi giá nội địa; nêu rõ giới hạn đó.

## Kiểm thử
- node --check: sector-layout.js, sugar-finance.js OK.
- pytest tests/test_cycle_sugar.py tests/test_sugar_policy.py: 15 passed. tests/test_sugar_feeds.py không chạy được trên Windows (`import fcntl`, có từ trước).
- `sector_cycle_build.py sugar --check`: CHECK OK.
- Playwright 1440x900 (cổng 8922): không console error, không pageerror, không request lỗi, cả trước và sau. Số canvas toàn trang 68/88/88/102 (mt1/mt2/mt14,mt7/mt15 tích lũy) trước = sau; chart đã sửa (chHfcs, chSmuggled) render. Ảnh: `shots/Sugar-before-*.png`, `Sugar-after-*.png`. Chart FC (sugar-11) chỉ kiểm bằng nạp trang không lỗi, chưa chụp.

## Handoff
- sector-cycle.js (SUG-04): thêm m/m và so đỉnh 3 tháng cạnh nhãn "Tăng tốc" (ICE m/m -3,5% khi YoY +21,7%).
- sector_cycle_build.py / cycle_engine.py (SUG-06, SUG-17): min_base cho npat_yoy (2020Q2 +9094%); thống nhất ngày known 2026Q3.
- valuation-backtest.js (SUG-02, SUG-12): caption rổ 5 mã và nhãn "chỉ mô tả".
- catalyst-board.js / sector-assessment/sugar.json (SUG-13).
- data/daily-data.js: `sugar_vn_balance` 24/25 đã đổi (nhập 841 -> 973, tiêu thụ 2022 -> 2099) so các số cứng cũ trong repo.
- `sector-runtime.js:420` (chung với Dau-khi) còn "426 nghìn tấn" nhưng khối monitor không hiển thị (không có tab mt5).
- Chạy prepare_release để cập nhật `?v=`.

## Limitation
Không đối chiếu nguồn gốc PSD/VSSA; Green Pool 6,3 (sg3) và 6,91 (sg10) là hai kỳ khác nhau, đã dùng 6,91 (mới nhất, tài liệu ghi "trước 6,28"); ISO không có ngày công bố riêng, dùng ngày bài 26/11.

## Scorecard sau (chỉ nâng khi có sửa)
| Mục | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Nhất quán dữ liệu | 9 | 13 | SUG-01/03/08/09/11/16 đã sửa; SUG-02 mới partial, rổ vẫn 3 định nghĩa |
| Logic kinh tế | 13 | 14 | bỏ kết luận dư cung từ số cũ; thiếu chuỗi giá VN vẫn còn |
| Insight đầu tư | 12 | 12 | chưa có catalyst/assessment |
| Tích hợp Bức tranh x Chu kỳ | 8 | 10 | 2/6 chỉ báo có source_chart; SUG-04 chưa sửa |
| Quant | 6 | 6 | chưa động tới kiểm định |
| Viz | 3 | 4 | HFCS năm đủ, cột 2024 smuggled |
| Cross-tab | 2 | 3 | caption rổ trong Tài chính; Định giá chưa |
Tổng 53 -> 62.

## Vòng 3

Kết quả: không có mục nào còn lại nằm trọn trong phạm vi sở hữu và không cần người dùng/dữ liệu mới/file chung. Không sửa file nào của trang.

| Mục | Trạng thái |
|---|---|
| SUG-04, SUG-06, SUG-12, SUG-17, SUG-02 (caption Định giá) | skip: sector-cycle.js, sector_cycle_build.py, valuation-backtest.js, adapters là file chung |
| SUG-13 | skip: catalyst-board.js chung; sector-assessment cần analyst |
| SUG-14 (khoảng 500-600), ENSO/tồn kho TG | skip: cần dữ liệu mới / đổi kiểm định |
| CONFLICT HFCS 247,2 vs 231,9; diện tích mía | skip: không có căn cứ chọn |
| sector-runtime.js:420 '426 nghìn tấn' | skip: khối monitor không hiển thị, không có nguồn số trong repo để thay động; ghi nhận |
| Tinh gọn chữ | skip: giữ nguyên, đã ghi lý do ở content log |

File trước -> sau: không đổi.
Kiểm thử: không có thay đổi mã nên không cần node --check/pytest/Playwright mới.
