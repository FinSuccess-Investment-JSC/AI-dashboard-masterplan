# Cao su: thay đổi đợt 2 (11/12/2026)

## Trạng thái finding
| Finding | Trạng thái | Ghi chú |
|---|---|---|
| CS-01 P/E đứt gãy rổ | not-fixed | builder/asset valuation dùng chung, handoff |
| CS-02 DPR ex-right trong consensus | not-fixed | cần dữ liệu mới, không thu thập; data/consensus-rubber.js do builder consensus dùng chung, handoff |
| CS-03 xác nhận LNST nhiễu đất GVR | not-fixed | cần đổi metric trong scripts/sector_cycle_build.py (dòng 217, ngoài phạm vi); dữ liệu gross_yoy, npat_yoy_ex_top, top_share đã có sẵn trong JSON |
| CS-04 truy xuất chỉ báo | partial | đã ghi source_chart + transform_note cho 7/8 chỉ báo (builder đã chép, build lại xong); ONI không có chart gốc (thêm chart là nội dung mới); UI link do cycle-link.js (agent khác) |
| CS-05 hai định nghĩa TQ nhập | fixed | chart-sub cs-34 nêu phạm vi HS 4001 và ngày dừng (động), nêu khác cs-33 |
| CS-06 role tsr20 | partial | giữ role (là giả thuyết), ghi kết quả kiểm định lag vào transform_note; không đổi role vì ảnh hưởng UI dùng chung |
| CS-07 pha chỉ giá | partial | thêm meta note "pha chỉ dựa giá, đọc cùng export_qty"; hiển thị divergence cần sửa sector-cycle.js (handoff) |
| CS-08 phiếu kho SHFE | not-fixed | cần dữ liệu mới |
| CS-09 cs-43 ước tính | fixed | chart-sub động: "cả 2 năm là ước tính/dự báo, kỳ phát hành 2026-09, chưa có số thực" |
| CS-10 đếm đôi nhân tố giá | partial | transform_note của export_uv, tsr20_cost ghi cùng nhân tố giá với tsr20; bảng kiểm định (shared UI) chưa đổi |
| CS-11 nhận định nhân quả | fixed | outlook-config.js: gắn "giả thuyết, chưa kiểm định" (xem content log) |
| CS-12 sector-assessment rỗng | not-fixed | cần người phân tích duyệt |
| CS-13 cs-60 nhãn LNST | fixed | sub: "LNST hợp nhất (cộng 4 quý)"; info: khác LNST cổ đông mẹ, dòng tiền quý có khoảng trống 2019-2023 |
| CS-14 backtest định giá | not-fixed | asset/builder valuation dùng chung |
| CS-15 MTD | fixed (trước đó) | rubber.js mtdYoy: MTD so cùng số ngày đầu tháng năm trước, ghi "(n ngày đầu tháng)" |
| CS-16 VAT RU | fixed (trước đó) | cs-16 sub thêm "RU gồm VAT 13%, SVR 10 và TSR 20 là FOB chưa thuế" |
| CS-17 cs-52 hardcode | not-fixed | cần chuyển ghi chú sang data/rubber/ops.json, chưa làm |
| CS-18 nguồn dừng | partial | cs-34 hiện ngày cuối động; các chart khác chưa |
| CS-19 RESEARCH.md | fixed | data/raw/cycle/rubber/RESEARCH.md: ghi cấu hình chạy hiện hành confirm=3, 9 sự kiện |
| CS-20 mẫu 9 sự kiện | not-fixed | sector-cycle.js dùng chung, handoff |

## Thay đổi cụ thể
- scripts/cycle_configs/rubber.py: thêm source_chart/transform_note cho tsr20 (cs-10), export_uv (cs-21), export_qty (cs-20), cn_import (cs-33), tsr20_cost (cs-10), brent (cs-19), cn_tire_export (cs-31); oni chỉ transform_note (không chart gốc); thêm 1 meta_note. Đã xác minh id/block tồn tại trong DOM bằng Playwright (sub price/export/demand của mt2).
- data/cycle/rubber.json|js: build lại bằng scripts/sector_cycle_build.py rubber; so với bản trước chỉ thêm khóa source_chart/transform_note, meta.notes +1, built_at đổi; validation không đổi.
- Cao-su/app/rubber-more.js (cs-34, cs-43, cs-60), Cao-su/app/outlook-config.js, Cao-su/app/rubber.js (từ trước), data/raw/cycle/rubber/RESEARCH.md.
- research-audit/mapping/rubber.json (8 chỉ báo; verdict/lag/p_adj sao chép), research-audit/content/Cao-su.md.
- Không sửa số liệu nào; không cần đối chiếu trước→sau.

## Kiểm thử
- node --check rubber.js, rubber-more.js, outlook-config.js: ok.
- pytest test_cycle_rubber, test_rubber, test_rubber_map: pass (27 pass). test_rubber_policy::test_build_ok_and_matches FAIL do bản build lại cho float khác bản commit (3442.5999999 vs 3442.6000000001), không liên quan thay đổi này; test ghi đè data/rubber-policy.js nên đã khôi phục về HEAD.
- Playwright 1440x900, cổng 8949: errors [] trước và sau. Chart (canvas/svg) trước = sau: Tổng quan 10/3, Bức tranh 14/0, Tài chính 54/1, Chu kỳ 16/1, Chủ đề nóng 0/0. Ảnh: research-audit/shots/Cao-su-before-*.png, Cao-su-after-*.png. Bản "before" đo lúc đầu phiên tiếp nối, trước các sửa của phiên này.

## Handoff
- scripts/sector_cycle_build.py: metric_kind xác nhận lợi nhuận (CS-03), thêm cột "không gồm lợi nhuận khác"; sector-cycle.js: hiển thị divergence lượng XK (CS-07), ghi chú mẫu 9 sự kiện (CS-20), cột "cùng nhân tố giá" (CS-10).
- valuation_*.py / assets/valuation-backtest.js: cờ basket_break và GVR chi phối (CS-01, CS-14).
- data/consensus-rubber.js, data/company-valuation.js: DPR ex-right (CS-02), cần dữ liệu.
- data/rubber-data.json (shfe_ru_stock) và data/sector-assessment/rubber.json (CS-08, CS-12).
- Điều phối viên: chạy lại sector_cycle_research.py; chạy test_rubber_policy trên máy gốc.

## Limitation
Chưa thêm chart ONI. cycle-link.js chưa được nạp vào Cao-su/index.html (ngoài phạm vi), nên chưa kiểm tra link hiển thị.

## scorecard_after
Trước 58/100. Sau: 60/100. Data consistency 15/20 (CS-05, 09, 13, 15, 16 sửa; CS-01/02 còn). Economic logic 14/20 (chưa đổi, CS-03/07 chưa). Investment insight 10/20. Integration 8/20 (source_chart 7/8 có trong config, chưa kiểm UI link). Quant 6/10. Viz 4/5. Cross-tab 3/5.

## Vòng 3 (11/12/2026)
| Mục | Kết quả | Chi tiết |
|---|---|---|
| CS-17 | done | rubber-more.js: info cs-52 bỏ cứng "T4/2026: 52,14 / 71,72" và "T8/2026 641,47"; thay bằng hàm aspGapNote() đọc từ dữ liệu: tháng chênh lớn nhất (nay T4/2026, 52,14 công bố, 71,72 tự tính, +38%) và tháng công bố để trống (T8/2026) kèm trỏ mục gaps của data/rubber/dpr-monthly.json (bản data/rubber-data.json không mang gaps, không đổi dữ liệu) |
| CS-18 | partial | sub của cs-44 (FAOSTAT, đến 2024), cs-42 (Malaysia, đến T9/2026), cs-41 (tồn kho, đến T9/2026) nay ghi kỳ cuối đọc từ chuỗi; cs-34 đã có từ trước. Tin ngành/ANRPC chưa |
| CS-02, CS-08 | skip | cần dữ liệu mới |
| CS-12 | skip | cần người dùng |
| CS-01, CS-03, CS-14, CS-20, CS-07, CS-10 | skip | file chung/builder chung |
Tệp: Cao-su/app/rubber-more.js.
Kiểm thử: node --check ok; pytest rubber + cycle rubber pass (trừ test_rubber_policy float, lỗi sẵn có, đã khôi phục data/rubber-policy.js về HEAD); Playwright (cổng 9142): 0 lỗi; canvas mt1 7, mt2 38, mt14 66, mt15 16.
Content log: info cs-52 cũ "...khác số công bố ở một số tháng (vd T4/2026: 52,14 công bố, 71,72 tự tính) do khác phạm vi doanh thu ... T8/2026 số in 641,47 là lỗi in, để trống." Nội dung tương đương nay sinh từ dữ liệu (số 641,47 không còn trên trang, vẫn ở dpr-monthly.json gaps). Khôi phục: git diff HEAD -- Cao-su/app/rubber-more.js.
