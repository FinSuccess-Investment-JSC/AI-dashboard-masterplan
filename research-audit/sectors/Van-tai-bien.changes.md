# Van-tai-bien: thay đổi đợt 2 (11/12/2026)

Phạm vi: Van-tai-bien/index.html, app/shipping-dashboard.js, app/ship-finance.js, scripts/cycle_configs/ship.py, data/cycle/ship.json|js (qua builder), research-audit/mapping/ship.json, content/Van-tai-bien.md. Không commit, không chạy prepare_release, không chạy sector_cycle_research.py.

## Finding -> trạng thái
| ID | Trạng thái | Thay đổi |
|---|---|---|
| VT-01 P0 | fixed | insight chTanker và catalyst hàng 1 sinh từ dữ liệu: BDTI 5.198 (09/12/2026) = 3,9 lần cùng kỳ, 74% đỉnh 7.019 (30/10/2026); bỏ "gấp hơn 5 lần" và "cao nhất chuỗi" |
| VT-02 P0 | partial | không sửa được UI Chu kỳ (file dùng chung). Thêm meta_notes ship.py: pha Toàn ngành điều khiển bằng BDI, LNST do tàu dầu, hai pha có thể khác nhau; trỏ npat_yoy_ex_top. Hiển thị cạnh nhau: handoff |
| VT-03 | fixed | chTrade: "trên 25%" -> lũy kế XNK tính động (11T/2026 +46%) |
| VT-04 | fixed | chSea: nhãn "9T/2026" -> nhãn kỳ động (11T/2026); tấn-km có nhãn kỳ riêng |
| VT-05 | fixed | ship.py label/note/driver vn_overseas_freight: "ngoài nước, mọi phương thức" (đúng chart chSea) |
| VT-06 | fixed | ghi phép gộp (cuối tháng vs trung bình ngày) ở sourceLine chTanker, chBdi, mode_reason và transform_note |
| VT-07 | partial | source_chart cho 5/8 chỉ báo (bdti, bcti, bdi, bsi, vn_overseas_freight); pw_hormuz_tanker, vn_imports, gscpi để trống có lý do (mapping/ship.json). Chart mới GSCPI/NK/BSI lịch sử chưa làm (cần người dùng quyết) |
| VT-08 | not-fixed | cần kiểm định trên sai phân trong sector_cycle_build.py (file dùng chung); handoff |
| VT-09 | partial | bảng vt-60: giữ số cũ, thêm dòng "VNDirect (hợp nhất)" 6T, 9T, cổ đông mẹ, %KH 9T cho 8 mã từ ship-financials.json; PVT 1.066 vs 1.093,8 và VTO 79,6 vs 109,4 là CONFLICT (không chọn). Các cột khác (KH, đội tàu) không đổi |
| VT-10 | fixed | tab Tài chính: "LNST hợp nhất" + dòng giải thích khác cổ đông mẹ (Q3/2026: 997,1 vs 845,4); Chu kỳ vốn ghi "cổ đông mẹ" |
| VT-11 | fixed | vt-02 và insight chChoke: "cùng lúc", BDTI T3 3.705, T6 1.914, T10 7.019 (cuối tháng) không đơn điệu; Biển Đỏ ~35% mức 2023, giảm từ ~35 xuống ~27 từ T8 |
| VT-12 | fixed | pw_hormuz_tanker direction +1 -> -1 theo cơ chế; mô tả DWT sửa (0,2-8,6 triệu DWT 03-11/2026, không "<1 triệu"); ghi là biến regime |
| VT-13 | fixed | chBdi, chOrderbook, vt-02: nêu 14% (Clarksons giữa 2026) và Breakwave 11,0% -> 16,1%; bỏ "cung chặt nhất" |
| VT-14 | partial | KPI/chart ghi "P/E trailing", chú thích PVP tính trùng và trailing tại đỉnh lợi nhuận; catalyst đổi thành "P/E trailing thấp khi lợi nhuận ở đỉnh". Chưa hiện P/E chuẩn hóa/P/B cạnh nhau, chưa thống nhất PVP với Chu kỳ (builder dùng chung): handoff |
| VT-15 | partial | fiscbar/footer 11/12/2026; catalyst BDI tính động; TC Aframax ghi ACBS 8/2026. Các số snapshot 10/10/2026 khác (bảng TC, vt-82) giữ vì đã có nguồn/ngày |
| VT-16 | fixed | meta_notes sửa đúng cách dùng ngày công bố (report_date; hạn 45/90 ngày 2018-19); ghi B có thể trước A |
| VT-17 | not-fixed | đồng bộ app/ với assets/ là việc quy trình sync (file dùng chung) |

## Số liệu (trước -> sau)
- BDTI: "gấp >5 lần, cao nhất chuỗi" -> 3,9 lần, 74% đỉnh; BCTI "gần 4 lần" -> 3,8 lần.
- XNK lũy kế: "trên 25%" -> +46% (11T/2026). Lũy kế vận chuyển: 9T -> 11T (+15%).
- Hardcode thêm ngày/nguồn; không thay số nguồn nào khác.

## Chu kỳ (builder ship chạy lại, offline)
Kết quả: validation pw_hormuz_tanker (3 target) đổi lag/corr/p do direction -1; verdict vẫn weak, direction_ok True; p_adj npat bdti 1,0 -> 0,994 do Holm cùng họ. Không verdict nào đổi. Thêm source_chart, transform_note cho 5 chỉ báo (builder đã chép trường). Direction -1 đặt theo cơ chế đã có trong note cũ, không theo kết quả; ghi trong mapping.

## Kiểm thử
- node --check shipping-dashboard.js, ship-finance.js: ok.
- pytest tests/test_cycle_ship.py test_ship_fleet.py test_shipping_policy.py test_sector_cycle_build.py: 29 passed.
- Playwright 1440x900, cổng 8933: 0 console error/pageerror trước và sau. Số canvas/svg: mt1 5/1, mt2 42/10, mt14 67/8, mt15 16/13 (trước = sau). Ảnh: research-audit/shots/Van-tai-bien-{before,after}-{mt1,mt2,mt15}.png.
- Không có kiểm tra thị giác kỹ từng pixel; chưa mở chuột hover tooltip "i".

## Handoff
- Điều phối viên: chạy lại sector_cycle_research.py + prepare_release.py (cập nhật ?v= cho shipping-dashboard.js, ship-finance.js, index.html); builder chu kỳ ship đã chạy.
- VT-02: hiển thị pha vận hành cạnh pha lợi nhuận trong sector-cycle.js (dùng chung).
- VT-08: thêm kiểm định sai phân/bỏ giai đoạn Hormuz trong sector_cycle_build.py.
- VT-14: hiển thị P/E chuẩn hóa/P/B; thống nhất loại PVP trong scripts/build_valuation_backtest.py.
- VT-17: sync app/ với assets/ (peer-valuation.js và 14 file khác).
- VT-07: quyết định thêm chart GSCPI, nhập khẩu riêng, BSI lịch sử.
- CONFLICT: VTO 6T LNST 79,6 (CafeF) vs 109,4 (VNDirect); PVT 1.066 vs 1.093,8; chưa có căn cứ chọn.

## Limitation
Chưa đối chiếu số BIMCO/Clarksons hardcode; vtb-policy, vt-80/81/82/90 không đổi; Breakwave 16,1%/11,0% lấy từ data/raw/cycle/ship/series/drybulk_orderbook_fleet_pct.json (2 điểm).

## scorecard_after (thận trọng)
- data_consistency 15/20 (VT-01,03,04,13 sửa; 09, 15 một phần)
- economic_logic 15/20 (nhân quả Hormuz-cước và Biển Đỏ sửa; pha Toàn ngành chưa hiển thị cạnh nhau)
- investment_insight 12/20 (trailing tại đỉnh ghi rõ; chưa nối cước -> TCE -> EPS, chưa P/E chuẩn hóa)
- integration 12/20 (5/8 chỉ báo có source_chart; 3 chưa có chart)
- quant 6/10 (không đổi; VT-08 chưa làm)
- viz 3/5 (không đổi)
- cross_tab 4/5 (nhãn hợp nhất/cổ đông mẹ, ghi phép gộp)
Tổng 67/100 (trước 56).

## Vòng 3
| Mục | Trạng thái | Lý do |
|---|---|---|
| VT-07 chart GSCPI/NK/BSI lịch sử | skip: cần người dùng/dữ liệu | |
| VT-09 VTO 79,6 vs 109,4; PVT 1.066 vs 1.093,8 | skip: CONFLICT | giữ cả hai |
| VT-15 số snapshot 10/10/2026 | skip | đã có nguồn/ngày, không căn cứ đổi |
| VT-02, VT-08, VT-14, VT-17 | skip | sector-cycle.js, sector_cycle_build.py, build_valuation_backtest.py, sync assets (chung) |
| Tinh gọn chữ C1-C3 | skip | chữ mang số liệu độc nhất |
Không thay đổi file Van-tai-bien. Không chạy Playwright (quyền).
