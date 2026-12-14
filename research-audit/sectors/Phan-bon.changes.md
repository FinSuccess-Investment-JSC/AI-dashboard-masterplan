# Phan-bon: thay đổi đợt 2 (11/12/2026)

Tiếp nối agent bị ngắt: trước đó chỉ có ảnh/số đo "before" (0 lỗi console), chưa sửa gì trong phạm vi sở hữu. File chung (sector-cycle.js/css, valuation-backtest.js, cycle-link.js, data/cycle/fertilizer-research.*, data/valuation-backtest/fertilizer*) do agent/điều phối viên khác sửa, không đụng.

## Bảng finding
| ID | Trạng thái | Ghi chú |
|---|---|---|
| PB-F01 | partial | Thêm chú thích động (khi giá vốn nguồn trống và thu nhập khác >500 tỷ) ở foot pb-fin-pnl và pb-fin-returns: "DHB Q4/2023: giá vốn nguồn trống, LNST gồm khoản thu nhập khác ~1,8 nghìn tỷ ghi nhận một lần ... tab Chu kỳ loại quý này". Config chu kỳ: ghi rõ DHB loại khỏi tổng hợp và tab Tài chính khác chu kỳ. Chưa chuẩn hóa số (cần thuyết minh BCTC). pb-04/ListedCompare chưa gắn cờ |
| PB-F02 | not-fixed | Khối Định giá dùng peer-valuation.js/valuation-history-chart.js (file chung) và data/valuation-backtest do agent khác sửa. Handoff |
| PB-F03 | not-fixed | Cờ "g trong vùng chết" nằm ở sector-cycle.js (chung). Handoff |
| PB-F04 | fixed (phần dữ liệu) | source_chart cho 7/8 chỉ báo trong config + chu kỳ build lại. UI link do cycle-link.js |
| PB-F05 | fixed (chú thích) | phase_note price_index nêu khác WB Fertilizers Index (gốc 2010 = 100 vs TB 2015-19 = 100). Chưa thêm chế độ thứ ba cho pb-all-61 |
| PB-F06 | partial | Note dap_spread ghi hệ số 1,7 là giả định, không có chart gốc. Không đổi role (enum UI) |
| PB-F07 | partial | Note brent_wb, rice5 nêu "nếu r ngược hướng kỳ vọng thì chưa ủng hộ giả thuyết". Câu tĩnh theo direction và nhãn role ở sector-cycle.js: handoff |
| PB-F08 | fixed (chú thích) | note urea_output/npk_output + transform_note: NSO điều chỉnh sau công bố, chuỗi dùng là bản hiện hành |
| PB-F09 | fixed | Sửa text driver d_volume và note urea_output (log content). Chưa thêm chỉ báo xuất/nhập khẩu vào kiểm định (cần chạy lại engine kiểm định, ngoài phạm vi) |
| PB-F10 | partial | Thêm dòng notes "chưa đưa vào kiểm định" liệt kê các chuỗi có sẵn |
| PB-F11 | fixed | fertilizer-cost.js: nhãn "tương quan mức", nêu mẫu ~20 quý, bỏ câu diễn giải dấu |
| PB-F12 | not-fixed | sector-consensus.js là bản chép chung 25 trang. Handoff |
| PB-F13 | fixed | news.json related_data: 01 -> 02 Phân đạm, 04 -> 03 Nguồn khí, 02 -> 04 Phân lân & DAP; "05 Ma trận" -> "01 Toàn ngành" (?sub=all, khớp nơi link vốn rơi). Đã chạy build_fertilizer_news.py. Chủ đề "Xuất nhập khẩu" chỉ đổi nhãn (chart pb-all-64 ở 01 Toàn ngành, link ?sub=urea giữ nguyên) |
| PB-F14 | fixed | Note pb-all-21 thêm "Urê dùng làm nguyên liệu NPK bị tính hai lần" |
| PB-F15 | not-fixed | Dòng verdict đầu tab 05 ở sector-cycle.js. Handoff |
| PB-F16 | fixed | Bỏ "xem 3.2", "(2A.2)"; outlook-config lab "Sản lượng NPK 10 tháng" -> "Sản lượng NPK" (khớp startsWith, không cứng số tháng). Dead code (matrix/npkIn, sources()) để nguyên |
| PB-F17 | fixed | Sub-title, tên series ("Biên CFO (tỷ lệ)"), đơn vị trục "lần hoặc tỷ lệ" cho pb-fin-conversion |
| PB-F18 | not-fixed | Đổi cửa sổ lịch sử chart Brent là đổi chart; để điều phối viên quyết |
| PB-F19 | not-fixed | Cờ lặp số chart cần sửa chart.js/ fertilizer.js; để lại |
| PB-F20 | not-fixed | sector-assessment/fertilizer.json rỗng có chủ ý (status illustration); không viết luận điểm khi chưa có bằng chứng và quyết định của người dùng |
| PB-F21 | fixed (đã có) | pb-04 đã ghi "LNST cổ đông mẹ" (fertilizer.js:134); news.json dùng LNST hợp nhất: chưa sửa nội dung bài |
| PB-F22 | fixed | notes ghi mẫu hiệu dụng ~2 chu kỳ |

## Thay đổi cụ thể
- scripts/cycle_configs/fertilizer.py: source_chart (mảng) + transform_note cho urea_wb (pb-10, pb-13), urea_zce (pb-11), dap_wb (pb-15, pb-16), brent_wb (pb-u-brent), urea_output (pb-30, pb-32), npk_output (pb-33, pb-34), rice5 (pb-all-42). dap_spread không có chart gốc: để trống. Sửa note/phase_note/drivers/notes như bảng.
- data/cycle/fertilizer.json (+ .js) build lại: so với HEAD chỉ khác built_at, source_chart, transform_note, note/text, phase_note, data_quality.notes. views.rows, phases, validation giống hệt (đã so).
- Phan-bon/app: fert-overview.js, fertilizer-cost.js, fertilizer-finance.js, outlook-config.js (chữ/nhãn/đơn vị, không đổi dữ liệu).
- data/fertilizer/news.json + data/fertilizer-news.js: nhãn related_data.
- research-audit/mapping/fertilizer.json: 8 chỉ báo, verdict/lag/p_adj sao chép từ validation.items.
- Số liệu: không sửa số nào (giá trị trước = sau).

## Logic kinh tế đã hiệu chỉnh
Sản lượng nội địa không còn bị mô tả "ít biến động"; tương quan mức giá-biên không được diễn giải như quan hệ nhân quả; tiêu thụ biểu kiến nêu đếm trùng urê; Brent/rice5/dap_spread ghi rõ là giả thuyết, giả định.

## Kiểm thử
- node --check: 4 file JS sửa OK.
- pytest tests/test_cycle_fertilizer.py tests/test_fertilizer.py: 16 passed khi PYTHONUTF8=1 (không có cờ, test_news_dataset lỗi vì builder in tiếng Việt trên cp1252: lỗi môi trường có sẵn).
- Playwright 1440x900 cổng 8946: before và after 0 lỗi console/pageerror. Số chart/tab trước = sau: mt1 5+2, mt2 7+17, mt14 50+1, mt15 17+1, mt7 0 (canvas+svg). Ảnh: shots/Phan-bon-after-*.png, Phan-bon-after.json.
- Builder: `sector_cycle_build.py fertilizer` chạy lại cho kết quả "unchanged" (tái lập).

## Handoff
- Điều phối viên: chạy lại sector_cycle_research.py; prepare_release.py để cập nhật ?v= (index.html còn hash cũ của fertilizer.js/news).
- cycle-link agent: UI đọc source_chart (mảng, mục đầu tồn tại trong DOM; sub dùng id sub-pane fb-pp-*; block pb-13/16/32/34 không có host id nên chỉ có block).
- sector-cycle.js (F03, F07, F15), peer-valuation/valuation (F02), sector-consensus.js (F12): file chung.
- Shared data: plastic/oil Henry Hub lệch, phosrock lặp 30 tháng (DATA_CONSISTENCY): không sửa.

## Limitation
Không QA thị giác chi tiết ngoài ảnh chụp; dữ liệu Brent WB vs EIA (CONFLICT liên ngành) giữ nguyên.

## scorecard_after
Nhất quán dữ liệu 13/20 (DHB chỉ thêm cờ, chưa chuẩn hóa); Logic kinh tế 14/20 (sửa nhận định sản lượng, tương quan mức, đếm trùng); Insight 11/20 (không đổi); Tích hợp 11/20 (source_chart khai báo cho 7/8, chờ UI); Quant 6/10; Viz 4/5; Cross-tab 4/5 (nhãn nav đúng). Tổng 63/100 (trước 58).

## Vòng 3 (11/12/2026)
| Mục | Kết quả | Chi tiết |
|---|---|---|
| PB-F19 | done (nhánh sản lượng) | fertilizer.js output(): info của pb-30 và pb-33 nối động danh sách tháng có số bằng đúng tháng liền trước (urê: T10/2023, T11/2023; NPK: T1/2021, T1/2022), "chưa xác minh với nguồn". Không đổi dữ liệu, không đổi hình. Cờ giá WB (urea_wb ...) chưa gắn: cần sửa chart.js dùng chung |
| PB-F21 | done | data/fertilizer/news.json: bullet DPM ghi "LNST hợp nhất khoảng 45 tỷ ... dashboard dùng LNST cổ đông mẹ nên số quý có thể khác"; rebuild build_fertilizer_news.py |
| PB-F18 | skip | đổi cửa sổ lịch sử Brent là đổi chart, cần người quyết |
| PB-F02, F03, F12, F15 | skip | file chung |
| PB-F20 | skip | cần người dùng |
Tệp: Phan-bon/app/fertilizer.js, data/fertilizer/news.json, data/fertilizer-news.js.
Kiểm thử: node --check ok; pytest fertilizer (cycle + build) pass; Playwright (cổng 9143): 0 lỗi; canvas mt1 5, mt2 46, mt14 49, mt15 17; ghi chú lặp số hiện ở pb-30 và pb-33.
Content log: chỉ thêm chữ; bullet news cũ "DPM: LNST khoảng 45 tỷ đồng (-81,2%)" khôi phục bằng git show HEAD:data/fertilizer/news.json.
