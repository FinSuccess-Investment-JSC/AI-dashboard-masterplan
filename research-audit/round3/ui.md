# Vòng 3: Cycle UI owner (assets/sector-cycle*.js, cycle-link.js, Dien/app/power-cycle*.js, power-backtest*.js)

Cổng Playwright 9101. Không commit, không chạy prepare_release.py, không chạy sector_cycle_research.py. Bản chép */app/ đã đồng bộ bằng `scripts/sync_cycle_link.py` (`--check`: 26 gói, 0 lệch).

## Mục backlog
| Mục | Trạng thái | Thay đổi |
|---|---|---|
| Điện F-07 ghi chú GSO vs EVN | done | `power-cycle.js` `gsoNote()`: dưới chart output (toàn ngành), số lấy động: GSO lệch tổng điện sản xuất EVN (bản tin ngày, chỉ tháng đủ ngày, 12 tháng gần nhất) từ -1,6% đến +7,7%, tháng gần nhất 27,64 so 28,95 tỷ kWh. Ghi "chưa chọn nguồn chuẩn" (CONFLICT giữ nguyên) |
| Điện F-11 nhãn ONI/nước về | done | Tiêu đề mục 03 "Chỉ báo dẫn dắt" thành "Chỉ báo vận hành và động lực"; bỏ câu "thường trễ vài tháng"; thêm `lagNote()` tính Pearson tại lúc chạy (ONI và nước về so g3 thủy điện, cùng tháng / trước 3 / trước 6 tháng): ONI -0,56 / -0,49 / 0,05; nước về 0,63 / 0,02 / -0,19, kết luận "đồng thời, chưa thấy dẫn dắt" (khớp audit) |
| Điện F-13/F14 known FMP | partial | known FMP 2023-24 từ 2024-12-31 thành 2025-02-10 (ngày đăng PGV IR T12/2024). Chuyển `fmpYears` sang data/: skip, cần sửa Dien/index.html + data/ (ngoài phạm vi), xem handoff |
| Điện Cycle F09 ONI | done | Nhãn "tháng cuối mùa" thành "tháng giữa mùa" (3 chỗ); known ONI = cuối tháng cuối mùa + 7 ngày (trước: +1 ngày sau tháng giữa mùa, lộ sớm ~5 tuần). Chỉ ảnh hưởng chart ONI ở chế độ "Tại thời điểm", không đổi pha |
| Điện F-17 đếm chồng | done | `overlapNote()` ở mục 07 Giới hạn: REE giữ TMP 42,63%, CHP 24,25%, PPC 20,12% cùng mẫu; ước tính tỷ đồng và % trên LNST mẹ 4 quý gần nhất, tính từ `POWER_FIN.associates` và `npat_parent` (không hardcode) |
| Điện regText "giảm tốc" khi g3>0 | done | `regText(rg, g3)`: chế độ down mà g3>0 thành "giảm tốc (sản lượng vẫn tăng so cùng kỳ, chỉ chậm lại)" ở thẻ trạng thái |
| Điện chip Bức xạ / Mưa / Nguồn cung khí | done | Chip mục 02 thành nút deep-link sang Bức tranh ngành: Bức xạ -> `dien-solar-potential`, Mưa -> `dien-hydro-rainfall` (CycleLink.reveal, có history), Nguồn cung khí -> sub-tab `mt2-pp-gas-sub-supply` (focusCard mở tab cha). Đã bấm thử cả ba. Chip Bức xạ trước trỏ chart sản lượng mặt trời nội bộ, nay trỏ bức xạ (chart sản lượng vẫn ở mục 03) |
| Điện T05 | skip | Điện không có pha "Ổn định" hay chế độ động lượng nên không có nhãn trùng tên; nhãn "giảm tốc" đã làm rõ ở regText |
| Điện T08 | done | Tiêu đề cột "Rổ lọc thanh khoản" ghi ngưỡng "(trung vị GTGD 60 phiên >= 1 tỷ)"; chart rổ đã ghi ngưỡng từ trước |
| Điện T12 | done | Cờ "Số cuối MM/YYYY, cũ N tháng" cạnh chỉ báo khi kỳ cuối cũ hơn 4 tháng so với tháng đang xem (hiện chưa chỉ báo nào vượt ngưỡng) |
| Điện T13 | done | Bảng "kết quả nhìn lại": ghi giá điều chỉnh, mốc vào là phiên cuối <= ngày chọn, chưa trừ phí, VN-Index là chỉ số giá |
| Điện T03 logic pha | skip: cần người dùng | Không đổi |
| Điện Cycle F01 câu kết luận mục 06 | done | `power-backtest.js` `conclText()`: câu sinh từ NAV và event study của nhóm đang chọn. Toàn ngành: Mua sớm 130,3 thấp hơn Mua & giữ 283,9 và VN-Index 306,6; sau 26 tuần (trung vị): xuống +5,57 đ.p. (n=6), lên -1,26 đ.p. (n=7), "A chưa phân biệt được hướng"; 14 sự kiện (mẫu nhỏ). Ẩn khi xem "tại thời điểm" (số cả mẫu nhìn trước). Lưu ý: dùng trung vị theo `power-backtest-evt.json`; audit ghi trung bình (+2,15 / +4,47), hai thống kê khác nhau, hướng kết luận giống nhau |
| Dược PH-10 ex-top cạnh pha | done | `sector-cycle.js` `exTop()`: KPI "LNST quý" và dải verdict thêm "bỏ DHG: +24,8%, một mã chi phối" (quy tắc `breadth()` có sẵn). Áp dụng cho mọi ngành có `contrib`/`top` |
| Dược PH-16 cờ nền tooltip | done | Tooltip chart pha chính và heatmap pha thêm dòng "Lưu ý" từ `op.rows.flag`. Phần heatmap `duoc-m-151` trong pharma-market.js: ngoài phạm vi, xem handoff |
| Liên kết chart dựng lười (shared:cyclelink) | done | `cycle-link.js`: spec có `tab` và (`dynamic` hoặc `sub` trỏ tới sub-pane đã có trong DOM) coi là đích hợp lệ nên liên kết hiện ngay; `reveal()` mở thêm sub-tab (`#<sub>-tab`/`[aria-controls]`) rồi chờ chart; đếm lại liên kết sau mỗi lần bấm nút tab (500/1800/4000 ms). Đã bấm thử Dược: `import_api_china_share` (chart `duoc-p-origin` dựng lười) trước ẩn, nay hiện 6/6 và dẫn tới chart |
| Hiển thị verdict mới `sign_only` | done | CSS `.cy-vd-sign_only` (sáng/tối) cho nhãn "Dấu dương, chưa kiểm định" ở bảng backtest, dải verdict; core đã có nhãn từ trước, thiếu style |
| Thủy sản TS-02 / Tôm T01 (pha theo chuỗi thay thế) | done (phần UI) | `proxyNote()`: khi chuỗi phân pha có `status=proxy` nêu phạm vi ("Pha tính trên kim ngạch XK thủy sản cả nước ... không phải chuỗi riêng của tôm"). Hỗ trợ trường tùy chọn `views.<v>.op.own_indicator` để so tăng trưởng 3 tháng chuỗi riêng với chuỗi phân pha (cờ khi lệch > 5 đ.p.); config chưa khai trường này, xem handoff |
| Cá tra F05, F13, TS-15, Tôm T10 (cờ lặp/ước tính) | done (phần UI) | `indSeries` giữ `flag` từng điểm; tooltip chart mức hiện "Cờ dữ liệu" (flag hoặc ngoại lệ `data_quality`), thẻ chỉ báo hiện chip "kỳ cuối: <cờ>". Cờ "ước tính", "sơ bộ" đã hiện (dữ liệu rebuild mới có) |
| Cá tra F07 / Tôm T12 (supported nhờ proxy; dấu ngược) | done | Chip trên thẻ chỉ báo: "được ủng hộ nhờ chuỗi thay thế toàn ngành" khi chỉ báo proxy có kiểm định supported; "kiểm định: dấu ngược kỳ vọng (<mục tiêu>)" khi `direction_ok=false` |
| Cá tra F10 / Tôm T12 (rổ nhỏ, một mã chi phối) | done | `concNote()` dưới chart LNST quý: "Mẫu chỉ 3 mã (...), số gộp không phải trung vị ngành" và, khi một mã chi phối, đóng góp của mã đó và LNST bỏ mã |
| Cá tra F15 / Tôm T19 (view Tôm trên trang Cá tra) | done (giữ view) | `crossPageNote()`: xem phân ngành không thuộc trang (`SECTOR_CYCLE_VIEW`) thì ghi chart gốc ở dashboard khác và liên kết sang tab Chu kỳ trang đó. Không ẩn nút view (không đổi cấu trúc) |
| Cá tra F06 nút "xem chart gốc" | skip | UI đã có từ trước (`data-cl-fwd`); phần còn lại là mapping/config |
| TS-06, 11, 12, 18 | skip | Thuộc config/builder seafood (ngoài phạm vi) |
| Dien F-13/14 `fmpYears` sang data | skip | cần data/ và Dien/index.html |
| Các mục sector-cycle.js khác trong backlog (Sugar SUG-04, Agri F03/F07/F16, Cảng biển F13/F14, KCN F05/F07/F10, Bank BANK-01, Dệt may TX-04/05/20, Thép TH-02/19, VT-02, Nhựa NH-06/16/17, Dầu khí DK-05/06, Vật liệu XD F05/F06/F12, Xây dựng XD-03/04/05, Ô tô F09/F20, Bán lẻ, Chăn nuôi F4/F5, BĐS RE-10/12/20, Sữa SUA-03/07/18, Phân bón PB-F03/07/15, Viễn thông VT-03/04) | skip (ngoài danh sách việc của vòng này) | Không làm vì cần dữ liệu/engine hoặc quyết định riêng. Phần chung đã làm gián tiếp: ex-top cạnh LNST (Agri/Vật liệu/Chăn nuôi/Xây dựng được lợi), cờ dữ liệu tooltip, chip proxy, nhãn sign_only |

## File đổi (trước -> sau, tóm tắt)
- `assets/cycle-link.js`: `dyn()` nhận spec `sub`; `openSub()`; đếm lại khi bấm tab. (+ 25 gói */app/, Dien/app/cycle-link.js qua sync)
- `assets/sector-cycle-core.js`: `indSeries` giữ `flag`.
- `assets/sector-cycle.js`: `exTop`, `dqMap/flagOf/wrapTip`, `proxyNote`, `crossPageNote`, `concNote`; tooltip pha, heatmap, chỉ báo; chip cờ kỳ cuối/dấu ngược/proxy. (+ 26 gói */app/ qua sync)
- `assets/sector-cycle.css`: `.cy-vd-sign_only` (sáng/tối).
- `Dien/app/power-cycle.js`, `power-cycle.css` (`.cy-stale`, `.bt-concl`), `power-backtest.js` (`conclText`).
- `tests/cycle-link.test.cjs` (+1 test lười), `tests/sector-cycle.test.cjs` (+1 test flag/sign_only).
- Công cụ đo: `research-audit/round3/ui_measure.py`, `ui_edit*.py`, `ui_probe*.py`, kết quả `ui_before.json`, `ui_after.json`.

## Kiểm thử
- `node --check`: cycle-link.js, sector-cycle.js, sector-cycle-core.js, power-cycle.js, power-cycle-core.js, power-backtest.js, power-backtest-evt-ui.js: OK.
- `node tests/cycle-link.test.cjs` 8 đạt; `sector-cycle.test.cjs` 8 đạt; `power-cycle.test.cjs` ok.
- pytest: test_cycle_links, test_power_backtest_{bench,evt,nav}, test_power_overview: 51 passed, 1 skipped.
- Playwright (Chromium, http.server 9101, 1440x900), đo trước/sau trên 5 trang, đếm canvas từng tab sau khi cuộn:
  - Dien 6/35/45/28/1 trước và sau; Duoc 6/47/43/14/0 trước và sau; Ca-tra 9/30/46/17/0 trước và sau; Tom (sau) 4/27/44/17/0; Thep (sau) 4/32/42/17/0. Số chart mỗi tab không giảm.
  - Lỗi console/pageerror: 0 trước, 0 sau trên cả 5 trang.
  - Dược: `import_api_china_share` liên kết thuận hiện sẵn (6/6) và bấm dẫn tới chart dựng lười; mở sub-tab mfg thêm liên kết nghịch (4 -> 6).
  - Điện: bấm 3 chip deep-link (mưa, nguồn cung khí, bức xạ) mở đúng tab/sub-tab; câu kết luận mục 06 và các ghi chú hiện đúng số.
- Chưa chụp so sánh thị giác từng chart (chỉ kiểm bằng DOM và ảnh chụp mục 02/06 của Điện, ảnh `ui_dien_s2.png`, `ui_dien_s6.png`).

## Handoff còn lại
1. Điều phối viên: chạy `scripts/prepare_release.py` (cập nhật `?v=` cho sector-cycle.js/css, cycle-link.js, sector-cycle-core.js ở 26 trang và power-cycle.js/css, power-backtest.js ở Dien). Không chạy ở đây.
2. Config seafood (`scripts/cycle_configs/seafood.py`): thêm `own_indicator: 'shrimp_export_value'` vào `views.shrimp.op` (UI đã sẵn so sánh); nên thêm cờ `flag='ước tính'` cho tháng chưa chốt (UI hiển thị flag tự động).
3. Config chart dựng lười (steel, construction_materials, kcn...): thêm `dynamic: true` + `tab` cho `source_chart` không có sẵn trong DOM; UI đã hỗ trợ và đã có test.
4. `Dien/index.html` + data/: chuyển `fmpRows`/`fmpYears` sang data/ kèm ngày công bố từng tháng (F-13/F14 phần còn lại).
5. `Duoc/app/pharma-market.js` (heatmap duoc-m-151): thêm cờ nền vào tooltip từ `data/cycle/pharma.json op.rows.flag` (PH-16 phần chart gốc).
6. CONFLICT giữ nguyên: GSO vs EVN (chỉ ghi chú, không chọn), Điện T03 (ngưỡng pha cố định 1%).
7. `tests/test_power_feeds.py` không chạy trên Windows (fcntl), có sẵn từ trước.
