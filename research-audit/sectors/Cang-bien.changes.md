# Cang-bien: thay đổi đợt 2 (11/12/2026)

Phạm vi: `Cang-bien/index.html`, `Cang-bien/app/port-dashboard.js`, `scripts/cycle_configs/port.py`, `data/cycle/port.json|js` (qua builder), `research-audit/mapping/port.json`, `research-audit/content/Cang-bien.md`. Không commit. `data/cycle/port-research.*` chỉ đổi `built_at` (không do tôi chủ động chạy research).

## Finding -> trạng thái
| ID | Trạng thái | Thay đổi |
|---|---|---|
| F01 thiếu NK 01/2025 | not-fixed | Cần dữ liệu mới (không được thu thập). Đã ghi gap vào `meta_notes` của config, không nội suy |
| F02 pha theo USD | partial | Thêm meta_note "pha đo gia tốc kim ngạch USD, không đo TEU; chưa có chuỗi TEU". Hiển thị cạnh pha cần sửa `sector-cycle.js` (dùng chung) -> handoff |
| F03 "lũy kế khoảng 30%" | fixed | Insight chTrade tính động. Số tính lại: **+34,8% (10 tháng đủ hai vế: 02-11/2026)**, tự kiểm độc lập +34,75%. Số 46,2% (11T) trong audit đợt 1 không tái lập được, vì NK 01/2025 thiếu nên tháng 1 bị loại |
| F04 tradeYtd không ghép cặp | fixed | `pairedYtd()` chỉ cộng tháng đủ X và N ở cả hai năm; cùng hàm dùng cho "Đọc nhanh" và catalyst. Trước: cộng hết (phình mẫu số lệch) -> sau: +34,8% |
| F05 TEU +14% lỗi thời | fixed | chThroughput thêm 9T (+9%), 11T (+8%), giữ 2025, 5T; bảng thêm 2 hàng; cg-02 đoạn 1 viết lại; insight động từ mảng `THR`. Hàng hóa 9T (+18%), 11T (+15%) chỉ ở bảng, ghi "gồm cảng thủy nội địa" (phạm vi có thể khác 5T) |
| F06 ba P/E | partial | Nhãn KPI "P/E rổ 7 mã cảng", catalyst "P/E rổ 7 mã cảng". Đổi nhãn backtest 12 mã nằm ở file dùng chung -> handoff. Ba số vẫn CONFLICT về rổ: 10,54x (7 mã), 9,22x (12 mã backtest), 9,26x (consensus), không chọn |
| F07 "đã chiết khấu" | partial | Bỏ chữ "đã chiết khấu", ghi "chưa loại lãi chuyển nhượng một lần của GMD (~612 tỷ, port-news ev19)". Không tự tính P/E loại một lần (cần quyết định phương pháp); percentile n=0 nằm ở valuation-backtest (dùng chung) |
| F08 bảng cg-30 | partial | Không đổi số (nguồn 6T giữ nguyên). Thêm chú thích: chỉ tiêu khác nhau theo dòng, CONFLICT SGP "LN 481" vs plan LNST 385,12 và DVP LNTT 460 vs LNST 273,6; trỏ sang số 9T ở tab Chủ đề nóng |
| F09 Cần Giờ 10/2026 | fixed | Catalyst, ghi chú chNewCap, cg-02, cg-09: "khởi công đã lùi sang 2027" (port-news ev11). Cột 2030 ở chNewCap giữ, nay gắn nhãn "kế hoạch cũ" |
| F10 truy xuất chỉ báo | partial | `source_chart` + `transform_note` cho cả 5 chỉ báo (id/block kiểm tồn tại trong DOM); scope `overseas_freight` sửa theo tên NSO "Vận chuyển hàng hóa ngoài nước"; nhãn chart chSea đổi thành "Vận chuyển hàng hóa ngoài nước (NSO)". Chưa thêm đường tổng/YoY vào chTrade (chart xếp chồng, thêm tổng sẽ đếm đôi) |
| F11 PortWatch "mọi cảng" | fixed | Nhãn và insight chPwMonthly: "các cảng PortWatch theo dõi, phủ không đầy đủ, chỉ đối chiếu"; `d_volume` ghi lại tương ứng |
| F12 role leading | fixed | `customs_trade`, `customs_exports` đổi thành coincident, note đã nêu lag 0 và 1 tháng. Build lại: chỉ role, note, drivers[1].text, meta.notes đổi; mọi số pha, validation, events giống hệt |
| F13 regime "down" | partial | Thêm meta_note giải thích regime là gia tốc. Đổi nhãn UI ở `sector-cycle.js` (dùng chung) -> handoff |
| F14 phân kỳ vận hành vs lợi nhuận | not-fixed | Cần sửa `sector-cycle.js` (dùng chung) -> handoff |
| F15 Đánh giá ngành/Catalyst | partial | Bỏ câu "dẫn trước TEU" chưa kiểm định khỏi PORT_BRIEF, insight chPortCalls. Không điền luận điểm `data/sector-assessment/port.json` (không đủ căn cứ số, tránh bịa). `PORT_BRIEF` vẫn chưa hiển thị: nạp `catalyst-board.js` là thay đổi bố cục, để điều phối viên quyết |
| F16 XNK Q3 29,6% vs 35,7% | not-fixed | CONFLICT chưa có căn cứ chọn (X hay X+N, sơ bộ hay chính thức) |
| F17 WCI hardcode | partial | Khi thiếu feed, KPI WCI ghi "ảnh chụp, chưa có feed". Giá trị 4.429/-3% trong HTML vẫn là placeholder bị JS ghi đè khi có `B.wci` (hiện có) |
| F18 mẫu pha nhỏ | not-fixed | `port-research.json` do sector_cycle_research.py (điều phối viên) |
| F19 ngưỡng sử dụng bến | fixed | Ghi "ngưỡng minh họa của dashboard"; ghi giả định mức sàn cả năm trong method chTariffIdx |
| F20 chBdi, ngày rà soát | partial | Ngày rà soát -> 11/12/2026 (2 chỗ). Mã chBdi chết giữ nguyên (không ảnh hưởng, KPI vẫn dùng `bdi`) |

## Logic kinh tế đã hiệu chỉnh
- Phân biệt: XNK tính USD (gộp giá) khác container TEU; kim ngạch lũy kế +34,8% so với TEU +8% (11T) chỉ là quan sát chênh, không suy ra cơ cấu hàng.
- Đồng pha thay vì dẫn dắt (kiểm định lag 0-1).
- Lượt tàu, PortWatch: chỉ đối chiếu, không khẳng định dẫn trước hay đo sản lượng.
- Cung mới Cần Giờ: mốc cũ nhãn "kế hoạch cũ", khởi công 2027.

## Kiểm thử
- `node --check Cang-bien/app/port-dashboard.js`: OK.
- `python -X utf8 scripts/sector_cycle_build.py port` (--check OK trước và sau): diff JSON so với HEAD chỉ gồm built_at, role x2, note x3, drivers[1].text, meta.notes.
- `pytest tests/test_cycle_port.py test_port_authority test_port_corridors test_port_feeds test_port_hah test_port_policy`: 41 passed, 142 subtests.
- Playwright 1440x900, cổng 8928: trước và sau đều 0 console error, 0 pageerror. Số chart (canvas / svg lớn) mỗi tab trước = sau: Tổng quan 7/2, Bức tranh 29/0, Tài chính 70/1, Chu kỳ 14/1, Chủ đề nóng 0/0. Đã đọc DOM: insight chTrade, chThroughput hiển thị đúng số mới. Ảnh: `shots/Cang-bien-before|after-buc-tranh|chu-ky.png` ("before" chụp bằng route HEAD của 3 file đổi; chưa xem kỹ từng ảnh).
- Mapping: `research-audit/mapping/port.json` (5 chỉ báo, 3 khoảng trống). Lưu ý bảng mẫu LINK_DESIGN gắn `overseas_freight` với `chFbx`/`cg-15` là sai (đó là cước FBX); đúng là `chSea`/`cg-14`. Sub-pane runtime thực là `of-mt2-volume` (chTrade, chPwMonthly) và `of-mt2-freight` (chSea), không phải `supply-*`.

## Handoff
1. `sector-cycle.js`: nhãn regime "down" thành "Chậm lại so kỳ trước" kèm tăng trưởng 3T còn dương (F13); dòng divergence vận hành vs lợi nhuận (F14); cảnh báo "pha theo USD" cạnh pha (F02); link "Xem chart gốc" đọc `source_chart` (builder chưa chép trường này; điều phối viên build lại).
2. `data/valuation-backtest/port.json`, `valuation-backtest.js`: nhãn "Cảng và kho bãi 12 mã", n=0 ở bucket P0-10 (F06, F07).
3. `data/port-public-data.json` (file dùng chung với tab Chu kỳ, builder public): bổ sung NK 01/2025 khi có dữ liệu (F01). Audit F03 đợt 1 ghi 46,2%, số tái lập là 34,8%.
4. `catalyst-board.js` chưa nạp trên Cang-bien: quyết định có hiển thị PORT_BRIEF không (F15); `data/sector-assessment/port.json` còn rỗng.
5. `data/consensus-port.js` vs bảng cg-30 (SGP, DVP), port-news ev24 vs port-public-data Q3 (F16): CONFLICT.

## Limitation
Chưa xem ảnh chụp bằng mắt từng chart; chart chThroughput có giá trị null (hàng hóa 9T, 11T) vẽ bằng ChartTypes, đã kiểm không lỗi console nhưng chưa kiểm hiển thị cột trống.

## scorecard_after (/100; trước 45)
| Mục | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Nhất quán dữ liệu (20) | 8 | 12 | F03, F04, F05, F09 sửa động từ data; F01, F06, F08, F16 còn |
| Logic kinh tế (20) | 11 | 14 | role đồng pha, nhãn PortWatch, bỏ câu dẫn trước; pha vẫn theo USD, regime nhãn chưa đổi |
| Insight đầu tư (20) | 9 | 10 | insight có số kỳ và hàm ý; Đánh giá ngành vẫn rỗng |
| Tích hợp Bức tranh x Chu kỳ (20) | 5 | 8 | source_chart, transform_note, mapping; UI chưa link |
| Định lượng (10) | 6 | 6 | không đổi |
| Trình bày (5) | 4 | 4 | không đổi |
| Liên tab (5) | 2 | 3 | TEU 14% -> chuỗi 14/9/8 đồng bộ cg-02, chart, catalyst; kế hoạch 6T vs 9T còn |
| Tổng | 45 | 57 | |

## Vòng 3
| Mục | Trạng thái | Lý do |
|---|---|---|
| F01 NK 01/2025 | skip: cần dữ liệu mới | không nội suy |
| F08, F16 | skip: CONFLICT | SGP 481/385,12; DVP 460/273,6; XNK Q3 29,6% vs 35,7%: đã có chú thích, không chọn |
| F15 catalyst-board / sector-assessment port.json | skip: cần người dùng | duyệt luận điểm |
| F20 chBdi mã chết, chTrade thêm tổng/YoY | skip | thêm tổng vào chart xếp chồng sẽ đếm đôi; mã chết vô hại |
| F02, F13, F14, F06, F07, F18 | skip | file chung (sector-cycle.js, valuation-backtest, research) |
Không thay đổi file Cang-bien. Mapping port.json đã đúng chSea/cg-14 (lỗi nằm ở bảng mẫu LINK_DESIGN, ngoài phạm vi). Không chạy Playwright (quyền).
