# REGRESSION TEST REPORT (11/12/2026)

Trước: `CHART_MANIFEST_BEFORE.json` (commit 8de77263a). Sau: `CHART_MANIFEST_AFTER.json` (commit 9e92e0d4a, trước bước prepare_release). Công cụ: `scripts/research_audit/chart_manifest.py` (Playwright, mọi trang × tab × sub-tab, `?lazy=0`), so sánh thô `compare_manifest.py`, so sánh chuẩn hóa `research-audit/tools/regress_norm.py` (bỏ ký hiệu ⓘ/i cuối tiêu đề, ghép theo id → tiêu đề → vị trí). Kết quả thô: `_compare.txt`; chuẩn hóa: `_regress.txt`.

## Tổng

| | Trước | Sau |
|---|---:|---:|
| Trang | 34 | 34 |
| Chart | 2.993 | 3.005 |
| Chart.js / SVG | 2.853 / 140 | 2.865 / 140 |
| Dataset | 7.916 | 7.960 |
| Bảng | 1.018 | 1.022 |

**Chart bị mất: 0.** Bộ so thô báo 59 "mất" vì khóa theo tiêu đề card: card có thêm nút ghi chú nguồn/liên kết "ⓘ" (56) hoặc được sửa tiêu đề cho đúng định nghĩa (14, danh sách `retitled` trong `_regress.txt`).

## Thay đổi đã đối chiếu từng mục (không phải hồi quy)

| Nhóm | Số | Giải thích |
|---|---:|---|
| Dataset đổi nhãn | 38 | Sửa nhãn theo định nghĩa thật: "VN-Index" → "VN-Index (giá)" (18 tab Chu kỳ, T02/Q-02); "Biên CFO (%) ÷ 100" → "Biên CFO (tỷ lệ)"; "Giá heo hơi bình quân tháng" → "cuối tháng" (đúng cách tính); "P/B Nhân thọ (BVH)" → "BVH hợp nhất"; nhãn nền p_rel đổi số do chạy lại vbt-3.1. Không series nào biến mất. |
| KCN: dataset "T4" và 1 nút trigger | 2 | Trigger T4 không còn kích hoạt sau Q-14 (P/E/P/B = null khi độ phủ vốn hóa < 70%): kết quả dữ liệu, không phải cắt chart. |
| Điểm giảm ở chart backtest định giá | 45 | BĐS 49→45, KCN 49→33, Chăn nuôi 26→24 tháng: đầu chuỗi muộn hơn vì các tháng độ phủ thấp không còn tạo P/E (Q-14). Đây là sửa phương pháp có căn cứ; dữ liệu gốc không bị xóa. |
| Điểm giảm do cửa sổ 1 năm trượt | 5 | Cao su (Brent, giá cao su ngày): cửa sổ 12 tháng tính theo ngày chạy (10/12 → 11/12). |
| Viễn thông | 6 | (1) YoY năm 2017 tính qua hai năm không liền kề → null (VT-01). (2) Thuê bao 5G: một quan sát đếm hai lần (cùng số, hai nguồn lệch 46 ngày) bị gộp (VT-10). |
| Lịch sử dài hơn | 8 | Bông Cotlook A từ T1/2015 (trước T1/2023), nhiên liệu bay từ T1/2018, tín dụng xây dựng từ T10/2023, Bia biên/kết quả từ Q1/2021, FDI BĐS từ 2018: dùng dữ liệu đã có trong repo nhưng trước đó bị cắt. |
| Lỗi mới | 2 | Hub `/`: `requestfailed` của tài nguyên bị hủy khi trang tự chuyển sang `Dien/` (đã ghi là flaky ở MANIFEST_TOOL_NOTES). Không có console error/pageerror mới. |

## Test tự động

- Python: `pytest tests` (bỏ `tests/platform` và 4 file import `fcntl` không chạy được trên Windows): **1.118 pass**, 3 fail + 10 error **đều có sẵn trên HEAD gốc** (test_bank_wi, test_fertilizer::news_dataset, test_kcn_parks::build_check, test_re_map::build_check, test_re_explorer cần dữ liệu ngoài) — đã chạy lại trên bản sạch `wt-ra-head` để xác nhận. test_rubber_policy chập chờn (pass lần 2).
- Node: 19/19 file `tests/*.test.cjs` đạt, gồm `cycle-link.test.cjs` (mới, 7 test), `sector-cycle.test.cjs`, `power-cycle.test.cjs`.
- Mới: `tests/test_cycle_links.py` (mọi `source_chart` trỏ tới id/`data-block-id` có thật), `tests/test_valuation_quant_fix.py`.
- Tái lập pipeline: 25/25 `sector_cycle_build.py` tái tạo đúng bản commit trước khi sửa; `sector_cycle_research.py` chỉ khác `built_at`.

## Trình duyệt

- Agent cyclelink: Playwright thật trên Thép (#mtcy), Cảng biển, Điện (#mt15): liên kết 2 chiều, tải lạnh `?chart=`, Back/Forward, 1440 và 390 px, sáng/tối, không tràn ngang.
- Mỗi agent ngành: mở trang trước/sau, đếm canvas/svg mỗi tab, không lỗi console mới; ảnh trước/sau ở `research-audit/shots/` (không commit, 29 MB).
- Chưa kiểm bằng mắt toàn bộ 30 trang sau bước prepare_release; Chứng khoán, Bảo hiểm (iframe Vercel ngoài) không đo được bằng manifest.

## Đo lại sau merge origin/main + bản phát hành (11/12/2026)

`chart_manifest.py --workers 3 --vendor-chartjs <Chart.js local>` (bỏ nhiễu CDN cdnjs/Google Fonts; hai lần đo trước dùng CDN báo 580–692 chart "mất" do timeout). So bằng `research-audit/tools/regress_norm.py`.

- **MISSING 1:** Sector-Intelligence OV01 "Hạng sức mạnh các ngành" — do commit `ce212c354` trên main (đồng nghiệp thay OV01/RS02 bằng heatmap phân vị), không thuộc nhánh audit.
- **controls_reduced 6:** kiểm tay bằng Playwright trên baseline `32dd3b2d8` và HEAD: 4 card BĐS mt14 và card drawdown có số nút giống hệt (Phóng to, Ghép, Chia sẻ ảnh, ⠿) — manifest đếm thiếu do nút kéo gắn trễ. KCN "Sau khi trigger" mất nút T4 là chủ đích (Q-14 cắt mẫu, T4 không còn tín hiệu).
- **new_errors 1:** Bank `ERR_NETWORK_IO_SUSPENDED` (iframe ngoài, mạng).
- ds_missing / points_reduced / x_first_changed / retitled / added: cùng danh sách đã đối chiếu ở mục trên (đổi nhãn "VN-Index (giá)", Q-14, sửa đơn vị/nhãn theo từng ngành, lịch sử dài hơn).

Kết luận: không chart nào của nhánh audit bị mất. Manifest sau: `CHART_MANIFEST_AFTER.json`.

## Vòng 3 + CONFLICT + merge main (11/12/2026, bản 20261211-research-audit-r3)

Manifest (Chart.js local, 4 luồng): {'pages': 34, 'pages_redirected': 1, 'charts': 3010, 'chartjs': 2871, 'svg': 139, 'datasets': 7964, 'tables': 1024, 'pages_with_errors': 1}.
- So baseline: MISSING 1 (Sector Intelligence OV01, do commit main ce212c354), controls_reduced 1 (KCN nút T4, chủ đích Q-14), new_errors 0. Các nhóm còn lại như mục trên.
- So bản sau đợt 2: 4 chart "mất" ở Dược và Thép tab 02 là bản trùng (đợt 2 dựng hai lần); nay mỗi chart còn 1 bản như baseline. Thêm 13 chart (5 chart nhóm phân ngành so ngành điện từ main, BĐS người mua trả trước theo nhóm, Xây dựng phải thu/ứng trước/tồn kho, giá khí Phú Mỹ).
- pytest: 1.161 pass; lỗi còn lại đã có từ trước (bank_wi, fertilizer news, kcn_parks, re_map, re_explorer; 4 file import fcntl không chạy trên Windows). node tests đều pass. sync_cycle_link 0 lệch.
