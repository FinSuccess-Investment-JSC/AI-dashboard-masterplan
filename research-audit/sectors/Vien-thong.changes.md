# Vien-thong: kết quả triển khai (đợt 2)

Ghi chú: agent trước bị ngắt giữa chừng; phần đã đúng được giữ (VT-01 yoy/diff có kiểm tra năm liền kề, VT-10 merged() near theo tháng). File dùng chung trong Vien-thong/app (sector-cycle.*, valuation-backtest.js, cycle-link.js) do điều phối viên đồng bộ, không sửa.

## Finding -> trạng thái

| ID | Trạng thái | Chi tiết |
|---|---|---|
| VT-01 | fixed | telecom-dashboard.js: `adj(c,i)` + `yoy(v,c)`/`diff(v,c)` chỉ tính khi hai năm liền kề, ngược lại null. Áp cho vt-gr-yoy, vt-gr-netadd, vt-fx-fox. Trước: fix_bb 2021 +30,4% (2019->2021), net-add +4,5 triệu; sau: điểm 2021 = null (không vẽ). |
| VT-02 | not-fixed | Sửa nằm ở valuation-backtest.js/data (file dùng chung) -> handoff. |
| VT-03 | not-fixed | Thêm view/target nội địa trong telecom.py làm đổi toàn bộ kiểm định; cần điều phối chạy lại research. Handoff. |
| VT-04 | not-fixed | Cần sửa sector-cycle.js (dùng chung). Handoff. |
| VT-05 | fixed (phần config) | Thêm source_chart + transform_note cho 5/6 chỉ báo, builder đã chép (JSON chỉ thêm khóa, validation/views không đổi). Nút "Xem chart gốc" do cycle-link.js (4 liên kết hiện ở tab Chu kỳ). nso_rev_yoy: không có chart gốc cùng tần suất, để trống. Chưa thêm chart quý FOX/CTR mới. |
| VT-06 | partial | Ô số "Thuê bao băng rộng di động" tự thêm chú thích khi lớn hơn thuê bao di động cuối năm (T7/2026 131,7 > 121,3 triệu: khác định nghĩa nguồn, chưa đối chiếu). Giữ số, CONFLICT chưa giải. |
| VT-07 | not-fixed | CONFLICT tenancy 1,03 / 1,045 / 1,05, không đủ căn cứ chọn; không sửa data. |
| VT-08 | fixed | value-chain.json:725 viết lại thành điều kiện kèm số (biên gộp hạ tầng 31,0% -> 28,9%, tenancy ~1,03). Số khớp series ctr_gm_infra, ctr_tenancy. |
| VT-09 | not-fixed | Cần người viết theses/catalysts. |
| VT-10 | fixed | merged() so khoảng cách theo cả tháng (không lấy ngày 15), không lặp 27,2 triệu T8/T9. |
| VT-11 | not-fixed | Quy tắc FRESH do người dùng đặt; cần quyết định ngoại lệ. |
| VT-12 | partial | Note vt-5g-coverage nêu rõ các điểm thực hiện từ nhiều chuỗi, chưa xác minh cùng định nghĩa. Nguồn gốc 26% / 39,52% chưa kiểm (CONFLICT). |
| VT-13 | not-fixed | sector-consensus.js dùng chung nhiều ngành. Handoff. |
| VT-14 | not-fixed | Chip vai trò ở sector-cycle.js (dùng chung). Handoff. |
| VT-15 | not-fixed | Chưa thêm đường ARPU thô (không đủ thời gian xác minh định nghĩa gộp NSO/thuê bao). |
| VT-16 | not-fixed | Chưa đổi trục. |
| VT-17 | fixed | Bỏ ngày cứng ở fiscbar (xem content log). Tin ngành 2026-11-10 chưa cập nhật (không thu thập dữ liệu mới). |
| VT-18 | fixed | Note vt-fx-hh thêm "số hộ năm 2025 là ước tính" (động theo status estimate). |
| VT-19 | partial | Note vt-5g-stations thêm "Mốc toàn quốc 31/12/2025: thực hiện 35.304 / mục tiêu 68.457 = 52%" (tính động). Chuẩn hóa event/status chưa làm; VNPT 55-60% đã ghi "cận trên". |
| VT-20 | fixed | Nhãn series đổi thành "Biên CFO (tỷ lệ, 0,2 = 20%)". |
| VT-21 | not-fixed | Hằng chữ (khóa SIM, quý 4/2026) còn trong JS; chưa chuyển sang data có nguồn. |

## File đã sửa
- Vien-thong/app/telecom-dashboard.js (VT-01, 06, 10, 12, 18, 19), Vien-thong/app/telecom-finance.js (VT-20), Vien-thong/index.html (VT-17), data/telecom/value-chain.json (VT-08)
- scripts/cycle_configs/telecom.py (source_chart, transform_note) -> data/cycle/telecom.json|js (qua builder `python -X utf8 scripts/sector_cycle_build.py telecom`; so với bản trước chỉ thêm 2 khóa mỗi chỉ báo, validation và views giống hệt)
- research-audit/mapping/telecom.json, research-audit/content/Vien-thong.md
- telecom-dashboard.js đã chuyển về LF (khớp index git).

## Kiểm thử
- node --check telecom-dashboard.js, telecom-finance.js: ok.
- pytest tests/test_cycle_telecom.py tests/test_telecom_policy.py: 11 passed.
- Playwright 1440x900 cổng 8948: không có lỗi console/pageerror (trước: 0, sau: 0). Số canvas mỗi tab trước = sau (0/19/41/14/0); svg tăng do icon/liên kết chu kỳ. Ảnh: research-audit/shots/Vien-thong-before-*.png, Vien-thong-after-*.png.
- Chưa chạy lại sector_cycle_research.py (điều phối viên).

## Handoff
- VT-02/VT-03/VT-04/VT-14: valuation-backtest.js, sector-cycle.js, research (P/E bỏ top1 mặc định, cảnh báo rổ = 82% VGI; g3 từng cấu phần FOX/CTR; nhãn vai trò "giả thuyết dẫn"; view nội địa).
- VT-13: sector-consensus.js (P/E forward theo kế hoạch).
- VT-07: CONFLICT tenancy cần người chọn nguồn; VT-09: viết theses/catalysts.

## Scorecard_after (không nâng khi chưa sửa)
- data_consistency 13/20 (+2: VT-01, VT-10 sửa, VT-06/12 gắn cờ; tenancy và độ phủ chưa giải).
- economic_logic 14/20 (+1: VT-08).
- investment_insight 10/20 (không đổi).
- integration 7/20 (+2: source_chart cho 5/6 chỉ báo, liên kết hiện 4; chưa có chart quý mới).
- quant 5/10, viz 3/5 (VT-20 nhưng trục hạng mục chưa đổi: giữ 3), cross_tab 3/5.
- total 55.

## Vòng 3
- VT-21 (một phần, done): câu "gấp 20 lần ngưỡng một giấy phép" viết lại thành "còn toàn quốc hiện có 60.034 trạm (cộng gộp mọi giấy phép, không so trực tiếp với nghĩa vụ một giấy phép)": data/telecom/cs.json và data/telecom-policy.js (sửa cùng nội dung, cs.json là nguồn). Hằng chữ khóa SIM/quý 4/2026 vẫn trong JS (skip: cần nguồn có src).
- VT-16 (một phần, done): note chart vt-tw-towers thêm "trục theo mốc công bố, khoảng cách tháng không đều" và tự liệt kê giá trị lặp (12.000) là số làm tròn trong tin; không đổi trục (Vien-thong/app/telecom-dashboard.js).
- skip: VT-15 ARPU thô (định nghĩa gộp NSO/thuê bao chưa xác minh), VT-07/VT-12 CONFLICT, VT-09/VT-11 cần người, VT-02/03/04/13/14 file chung.
- Kiểm thử: node --check đạt; Playwright cổng 9147, chart 77 -> 77, lỗi 0 -> 0; pytest test_telecom_policy, test_cycle_telecom đạt.
