# UI-A — tab Nguồn cung khí, sub-tab Khí trong nước

Không hiển thị trên dashboard. Kiểm tra bằng trình duyệt tích hợp (desktop 1024px + mobile 375px, không tràn ngang); không chạy QA trình duyệt khác.

## File đã tạo/sửa
- Mới: `Dien/app/gas-core.js`, `gas-domestic.js`, `gas-supply.js`, `gas-lng.js` (stub cho UI-B), `gas-supply.css`; `scripts/gas_supply/build_bundle.py`; `data/gas-supply.js` (sinh ra); `data/gas-supply/reports/ui-core-api.md`.
- Sửa: `Dien/index.html` (nút tab + `#pane-mtgas` + nạp CSS/JS/dữ liệu, `?v=gas7`); `Dien/app/research-layout.js` (thêm route `mtgas` sau "Tài chính ngành"; `pane(key.slice(2))` thay `Number(...)` để nhận khoá chữ). Hai thay đổi này cần re-stamp `?v=` bằng quy trình release (research-layout đang dùng `?v=gas3rl` tạm).

## Chart đã code (tự ẩn nếu thiếu dữ liệu)
KPI 8 thẻ (thiếu số → N/A). B1–B8, C1–C7, D1–D4, E1–E6, F1–F5, G1–G4. Có: bộ lọc thời gian 1Y/3Y/5Y/10Y/All/Tuỳ chọn, chọn tần suất (chỉ tần suất có dữ liệu), selector năm/bể/định nghĩa/chế độ, legend bật/tắt, kéo-để-zoom, toàn màn hình, CSV, PNG, crosshair đồng bộ (E5), nguồn + kỳ cuối + ngày cập nhật.

## Đang hiển thị với dữ liệu thật hiện có (06/12/2026)
KPI khả năng cấp khí ĐNB và PM3–CAA gross; C3, C6, C7 (nhãn riêng "NMĐ Phú Mỹ (PGV)", "NMĐ Đông Nam Bộ (PGV)" — là tiêu thụ của nhà máy PGV, không phải khí giao cho mọi khách hàng), E1–E5, F2–F4, G1 (mốc có ngày), G2, G3.

## Đang ẩn (chưa có dữ liệu) và lý do
B1–B8 + KPI sản lượng (chưa có `gas_production` toàn quốc từ Cục Thống kê), C1/C2 (chưa có khí về bờ theo kỳ chuẩn), C4/KPI Tây Nam Bộ, C5 (cần ≥2 vùng), D1–D4 (chưa có sản lượng bể/mỏ), E6 (chưa có phân bổ VN/Malaysia), F1 (chưa có khí thu gom), F5 (chưa đủ 2 kỳ cùng tần suất), G4 (chưa có mỏ mới có sản lượng thực hiện). B/D đã kiểm tra dựng được bằng dữ liệu giả chỉ trong bộ nhớ trình duyệt (không ghi vào repo).

## Lưu ý
- Sản lượng quý/năm chỉ cộng từ tháng khi đủ kỳ; TTM cần đủ 12 tháng; không nội suy; không nối đường qua tháng thiếu.
- Mốc dự án không có ngày xác minh bị bỏ khỏi Gantt (không tự gán ngày).
- Tab Tổng quan/khác của Điện không đổi.
