# Thay đổi BĐS KCN (Bat-dong-san-KCN), đợt 2

Worktree wt-research-audit. Kiểm thử: node --check 4 file JS sửa; pytest tests/test_cycle_kcn.py + tests/test_kcn_*.py = 35 passed (cần PYTHONUTF8=1 cho test_kcn_parks, lỗi mã hóa cp1252 có sẵn); node tests/kcn-financials.test.cjs, kcn-insights.test.cjs đạt; builder `sector_cycle_build.py kcn` chạy lại tái lập (chỉ khác ghi chú đã sửa, built_at).
Playwright 1440x900, cổng 8926: console error/pageerror trước = 0, sau = 0. Số canvas/svg/card mỗi tab và sub-tab 01-06 trước = sau (mt1 2/9/2, mt2 gộp 32/99/26, mt14 41/126/45, mt15 17/100/21). Tập block-id mt2 không đổi. Ảnh: research-audit/shots/Bat-dong-san-KCN-{before,after}-{mt2,mt15}.png, ...-after-cbre-q3.png. Số liệu đo: shots/kcn-before.json, kcn-after.json. Công cụ đo: research-audit/tools/kcn_probe.py.

## Finding -> trạng thái
| Finding | Trạng thái | Thay đổi (file: trước -> sau) |
|---|---|---|
| F01 P0 FDI đăng ký toàn nền kinh tế | partial | `scripts/cycle_configs/kcn.py`: label "FDI đăng ký, tổng 12 tháng" -> "FDI đăng ký toàn nền kinh tế, tổng 12 tháng"; note thêm phạm vi (cấp mới + tăng vốn + góp vốn, gồm TP.HCM, dự án siêu lớn). Chưa có chuỗi chế biến chế tạo theo tháng (cần dữ liệu mới); cờ outlier cạnh pill nằm ở sector-cycle.js (handoff) |
| F02 P1 "dẫn 5-6 quý" như kết luận | fixed | kcn.py: note, driver d_fdi_commit, meta_notes, docstring thêm "giả thuyết, kiểm định chưa xác nhận" (không ghi p để khỏi lỗi thời); kcn-charts.js insight chFdiMfg: "chỉ báo cầu sớm 2–6 quý" -> "được giả thuyết... chưa xác nhận độ trễ" |
| F03 P1 truy xuất chỉ báo -> chart | partial | Thêm `source_chart` + `transform_note` cho 4/7 chỉ báo trong CONFIG (xem mapping). 3/7 (fdi_mach_import, fdi_activity_z, pmi_mfg) không có chart gốc, để trống. Builder chưa chép trường, cần build lại sau khi agent cyclelink xong |
| F04 P1 CBRE Q3/2026 | partial | kcn-workspace.js: cột 2026Q3 của kcn-mk-demand và kcn-de-abs vẽ gạch chéo (est), tooltip/bảng/CSV ghi "Ước tính: phần dư 9 tháng đã công bố trừ Q1, Q2", ô KPI ghi "ước tính phần dư 9T", legend ghi chú; kcn.py note chỉ báo hấp thụ. Giá trị KHÔNG đổi: CONFLICT 99,0/40,0 (kcn-cbre-absorption.js, số hóa Hình 9) vs 101/39 (kcn-market.json cbre, LOWER_BOUND/DERIVED_EXACT), không có căn cứ chọn |
| F05 P1 pha lợi nhuận do D2D | not-fixed | Chip "do 1 mã chi phối" nằm ở sector-cycle.js (file dùng chung) -> handoff |
| F06 P1 nhãn hợp nhất | fixed | kcn-finance.js: CSV statement_scope theo c.report ("riêng" cho LHG, NTC, D2D; 2 chỗ); source trong kcn-financials.json/.js + build_kcn_financials.py: "BCTC hợp nhất theo quý" -> "BCTC quý (VNDirect finfo; hợp nhất, riêng LHG, NTC, D2D là BCTC riêng)"; kcn.py notes thêm dòng trộn hợp nhất/riêng. Dòng "Phạm vi BCTC" hiển thị đã có sẵn (kcn-finance.js:88) |
| F07 P1 thiếu phía giá/biên/bàn giao; phân kỳ pha | partial | kcn.py notes: ghi rõ chu kỳ chỉ đo cầu vĩ mô, pha FDI ≠ pha lợi nhuận ≠ giá cổ phiếu. Đoạn diễn giải ở mục 01 và chỉ báo lấp đầy/giá thuê "chỉ hiển thị" cần sector-cycle.js hoặc chỉ báo mới (không thêm để không đổi kiểm định) |
| F08 P1 FDI 2023 39,4 vs 36,6 | fixed (ghi CONFLICT) | kcn-workspace.js hscFdiFlow: tooltip và cột "Loại số" của bảng năm 2023 ghi "Vốn đăng ký 2023 lệch nguồn: HSC 39,4; chuỗi NSO cộng 12 tháng 36,6 tỷ USD, chưa hòa giải". Số nguồn giữ nguyên |
| F09 P1 FDI CBCT 24,19 vs 25,2 | fixed (ghi CONFLICT) | data/kcn/news.json key_figures: thêm "HSC ghi 25,2 tỷ gồm góp vốn cổ phần (cận trên), chưa hòa giải" |
| F10 P1 bằng chứng mỏng | not-fixed | Câu cố định cạnh pha/định giá ở sector-cycle.js (dùng chung) -> handoff. Đã ghi "kiểm định chưa xác nhận" ở note chỉ báo |
| F11 P2 known giả định | fixed | kcn.py note kcn_absorption_ttm: "known là giả định quý + 35 ngày; số từ báo cáo 03/11/2026, có thể đã được CBRE hiệu chỉnh" |
| F12 P2 role | partial | Không sửa file series thu thập; note fdi_realized và fdi_mach_import ghi "đồng pha theo cấu hình; file series ghi leading". CONFLICT giữ nguyên |
| F13 P2 số cứng, ngày cũ | partial | index.html: "25/11/2026" -> "cập nhật 10/12/2026" (fiscbar, footer), tag "Workbook KCN 12/11/2026 · bổ sung HSC 01/12/2026, BCTC 10/12/2026"; kcn-charts.js insight chKcnRent bỏ số cứng 76%/64%/35% (code dự phòng). Giữ dataline Bắc 9T/2026 (có nguồn, kỳ) |
| F14 P2 trục cứng | fixed | kcn-workspace.js: thêm occR/absMax; trục hấp thụ max = max(300, làm tròn 50 lên theo dữ liệu) (2 chart); trục lấp đầy y2 mở rộng khi vượt 50-90 / 40-90 / 60-100 (4 chart). Với dữ liệu hiện tại kết quả y max=300 như cũ |
| F15 P2 pane mồ côi, 3 rổ | not-fixed | Cần xác nhận hiển thị (đã không có nút tab); sourceLine chIpPb đã ghi rổ 7 mã. Hợp nhất rổ là quyết định chủ sở hữu |
| F16 P2 sector-assessment rỗng | not-fixed | Cần chủ sở hữu duyệt luận điểm |
| F17 P2 ngày dữ liệu P/E, số ngày bị ẩn | not-fixed | Ở valuation-history-chart.js (dùng chung) -> handoff |
| F18 P2 ngưỡng minh họa | fixed | kcn-rent.js kcn-re-power unit: thêm "ngưỡng chia ô là quy ước minh họa, chưa kiểm định" |

## Truy xuất chỉ báo (mapping)
research-audit/mapping/kcn.json (schema indicator-mapping/1). source_chart đã ghi vào CONFIG: iip_mfg -> block kcn-de-iip; kcn_absorption_ttm -> kcn-de-roll (phụ kcn-de-abs); fdi_registered_ttm -> kcn-de-fdiflow (phụ kcn-de-fdiprov); fdi_realized -> kcn-de-fdiflow. Tất cả tab mt2, sub `mt2-pp-demand` (xác minh bằng DOM: block-id tồn tại). Chart dựng động nên chỉ có `block` (không có id phần tử cố định). kcn-de-iip nằm trong `<details class="kc-fold">` đóng mặc định, hàm điều hướng dùng chung cần mở details. fdi_registered_ttm/fdi_realized: chart gốc là chuỗi NĂM (cộng 12 tháng khớp), nói rõ trong transform_note. Không có chart: fdi_mach_import, fdi_activity_z, pmi_mfg.

## Logic kinh tế đã hiệu chỉnh
- FDI đăng ký gắn nhãn đúng phạm vi (toàn nền kinh tế, gồm góp vốn, TP.HCM); luận điểm dẫn 5-6 quý hạ xuống giả thuyết.
- Hấp thụ CBRE Q3/2026 là phần dư ước tính, không còn trình bày như số quan sát.
- Chu kỳ chỉ đo cầu vĩ mô; không đồng nhất pha FDI với pha lợi nhuận hay giá cổ phiếu (ghi ở notes).

## Handoff (file dùng chung hoặc ngoài phạm vi)
- `Bat-dong-san-KCN/app/sector-cycle.js` (F05, F07, F10): chip "do 1 mã chi phối" khi |top_share|>0,5 (dữ liệu top, top_share, npat_yoy_ex_top có sẵn); đoạn diễn giải phân kỳ pha FDI vs lợi nhuận; câu cố định "chưa có bằng chứng thống kê; chỉ mô tả" cạnh pha và định giá; cờ outlier TP.HCM cạnh pill fdi_registered_ttm.
- `valuation-history-chart.js` (F17): ghi số ngày P/E bị ẩn (>60 hoặc null) và ngày dữ liệu P/E 30/11.
- Điều phối viên: build lại `python -X utf8 scripts/sector_cycle_build.py kcn` sau khi builder chép source_chart/transform_note (hiện JSON chưa có hai trường này); điều hướng cần mở `details.kc-fold` cho kcn-de-iip.
- Chuỗi FDI chế biến chế tạo theo tháng (F01 dài hạn), chart FDI tháng/PMI/máy móc (F03), chỉ báo lấp đầy/giá thuê (F07): cần dữ liệu/chỉ đạo.

## Limitation
Không mở được ảnh mức pixel để so sánh tinh; chỉ đo số chart và kiểm lập trình dataset (Q3 gạch chéo xác nhận qua Chart.js backgroundColor là pattern). Chưa kiểm tra tay pane mt3/mt4/mt6.

## scorecard_after (thang 100; chỉ nâng khi có sửa)
| Mục | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Nhất quán dữ liệu | 13/20 | 15/20 | F04, F06, F08, F09, F11, F13 gắn nhãn/ghi CONFLICT; số vẫn lệch ở nguồn |
| Logic kinh tế | 13/20 | 14/20 | F01 (nhãn phạm vi), F02 (giả thuyết), F07 (ghi chú); chưa có chuỗi CBCT |
| Insight đầu tư | 9/20 | 9/20 | không đổi (sector-assessment rỗng, không P/E forward) |
| Tích hợp Bức tranh x Chu kỳ | 7/20 | 11/20 | 4/7 chỉ báo có source_chart xác minh DOM; chưa hiện UI vì builder chưa chép |
| Quant | 6/10 | 6/10 | không đổi |
| Viz | 4/5 | 4/5 | trục động (F14), nhưng pane mồ côi chưa xử lý |
| Cross-tab | 3/5 | 3/5 | ba rổ chưa thống nhất |
| Tổng | 55 | 62 | |


## Vòng 3

- Build lại chu kỳ kcn: đã có source_chart/transform_note trong data/cycle/kcn.json; `--check` OK.
- F05, F07, F10, F17, F01 cờ outlier: skip (sector-cycle.js, valuation-history-chart.js dùng chung).
- F12, CBRE Q3/2026, FDI 2023, FDI CBCT: skip CONFLICT, giữ nguyên.
- F15, F16: skip (cần chủ sở hữu quyết). F01 chuỗi chế biến chế tạo theo tháng, F03: skip (cần dữ liệu mới / chart mới).
- File sửa: không có.
