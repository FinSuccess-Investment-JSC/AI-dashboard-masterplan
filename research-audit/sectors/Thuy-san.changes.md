# Thuy-san: thay đổi đợt 2 (11/12/2026)

## Kết quả ngắn
Chưa sửa finding nào. Hai lý do: (1) `Thuy-san/index.html` chỉ là trang chọn; mọi finding nằm ở `Ca-tra/`, `Tom/`, `data/seafood-*`, `data/cycle/seafood*`, `scripts/cycle_configs/seafood.py` (ngoài phạm vi sở hữu hoặc dùng chung 3 trang). (2) Không chạy được Playwright: lệnh khởi động `python -m http.server 8930` bị bộ phân loại quyền từ chối (giống đợt 1), nên không đo console/chart trước-sau và không chụp ảnh. Không sửa file nào của trang.

File đã tạo: `research-audit/mapping/seafood.Thuy-san.json` (10 chỉ báo, schema LINK_DESIGN mục 5, verdict/lag/p_adj sao chép từ `data/cycle/seafood.json validation.items`, không tính lại; mỗi chỉ báo có `source_chart` kèm `"page":"Thuy-san"` và `actual_page` Ca-tra/Tom vì Thuy-san không có chart), `research-audit/content/Thuy-san.md`, file này.

## Bảng finding
| ID | Trạng thái | Lý do / việc cần làm |
|---|---|---|
| TS-01 | not-fixed (handoff) | `Ca-tra/app/seafood-dashboard.js:330`, `Tom/app/seafood-dashboard.js`: catalyst YoY tôm dùng Cà Mau (115 vs 132 = -12,9%) thay shrimp50 Đồng Tháp; mốc đỉnh 146 là của Cà Mau; thêm cảnh báo "shrimp50 đứng yên 107,5 từ 2025-12-18, nghi không cập nhật" cạnh chShrimp. |
| TS-02 | not-fixed (handoff) | Sửa ở sector-cycle.js (dùng chung, cấm) + `scripts/cycle_configs/seafood.py` (cấm). Đề xuất: hiển thị đường shrimp_export_value yoy3m cạnh op, nhãn pha "pha thủy sản chung (proxy)". |
| TS-03 | not-fixed (CONFLICT) | MPC doanh thu Q1-Q3/2026 (5.706/1.849/4.742 tỷ) cần BCTC; không có căn cứ chọn. Giữ nguyên `data/seafood-financials.json`. Gợi ý: chGroupGM gắn cờ, thêm biên nhóm tôm loại MPC. |
| TS-04 | not-fixed (CONFLICT) | Hai phiên bản giá cá tra/giống (VASEP vs WiData), chưa có nguồn chuẩn. Chỉ ghi nguồn từng đường ở chart. |
| TS-05..TS-09, TS-14, TS-17, TS-19 | not-fixed (handoff Ca-tra/Tom) | Toàn bộ auto_fixable nhưng trong `Ca-tra/app/seafood-dashboard.js`, `Ca-tra/index.html`, `Tom/*`: nhãn kỳ dựng từ bản ghi cuối (8T/9T/10T), insight "25-33" sinh từ min/max 36 tháng, ANV biên Q3 19,5% từ seafood-financials.json, nhãn "mô tả, chưa đủ bằng chứng" cho hàng Định giá, nhãn chFeed/chPang theo nguồn thật. |
| TS-06 | not-fixed (handoff) | Đồng bộ text config 50-70% sang 84% nằm ở `scripts/cycle_configs/seafood.py` (cấm). |
| TS-10 | not-fixed (handoff) | Ghi định nghĩa HS trong chart-sub (Ca-tra/Tom) và `transform_note` (đã soạn trong mapping JSON). |
| TS-11, 12, 15, 18 | not-fixed | Cần sửa config/builder chu kỳ (cấm); điều phối viên rebuild. |
| TS-13 | not-fixed | Cần `window.SECTOR_CYCLE` trong ts-02 (Ca-tra) và sector-cycle.js (cấm). |
| TS-16 | not-fixed | Dữ liệu chưa có (consensus-seafood.js dùng chung Ca-tra/Tom). |

## Logic kinh tế đã hiệu chỉnh
Không có (chưa sửa).

## Kiểm thử
Không chạy: không sửa file nào; Playwright không khởi động được máy chủ (quyền bị từ chối). Mapping JSON đã kiểm: 10/10 `cycle_indicator` có trong `data/cycle/seafood.json`; `p_adj`/verdict sao chép từ validation. Chưa đếm chart trước/sau, chưa chụp ảnh `shots/Thuy-san-before-*`.

## Handoff
- Agent Ca-tra và Tom: toàn bộ finding TS-01, 05, 07, 08, 09, 14, 17, 19 (xem bảng).
- Điều phối viên: gộp `research-audit/mapping/seafood.Thuy-san.json` (source_chart cho page Thuy-san/Ca-tra/Tom, transform_note) vào `scripts/cycle_configs/seafood.py`; TS-02, 06, 11, 12, 15, 18 trong config/builder; chạy lại `sector_cycle_research.py`.
- Người dùng: cho phép chạy http.server cổng 8930 nếu cần QA trình duyệt.

## Limitation
Không QA trình duyệt. Thuy-san không có chart nên mapping dùng `actual_page`.

## scorecard_after (không đổi vì chưa sửa)
Data consistency 11/20, Economic logic 13/20, Investment insight 12/20, Integration 9/20 (mapping đã soạn nhưng chưa vào UI), Quant 6/10, Viz 3/5, Cross-tab 3/5. Tổng 57/100.

## Vòng 3
- Thuy-san/index.html chỉ là trang chọn, không có app/. TS-01,05,07,08,09,14,17,19 đã xử lý ở Ca-tra/Tom (xem hai file đó). Vòng này chỉ thêm sửa data/seafood/news.json (feed_cost, F09 Ca-tra). TS-03/04 CONFLICT giữ; TS-02,06,11,12,15,18 là config/chung: skip. Không đo trình duyệt (xem Ca-tra.changes.md).
