# Đồng bộ kiểu chữ tab Nguồn cung khí (agent TYPOGRAPHY, 07/12/2026)

Ghi cho agent cấu trúc (B):
- `#pane-mt2 .pp-kpis{display:none!important}` (ẩn dải KPI cũ của Bức tranh ngành) làm ẩn luôn `.gas-kpis` vì B thêm class `pp-kpis`. Trong gas-supply.css đã bật lại bằng `#pane-mt2 .gas-root .gas-kpis{display:grid!important}`. Nếu B bỏ class `pp-kpis` khỏi gas-core.js thì có thể xóa dòng đó.
- Không cần class mới: CSS tracker dựa vào `.pp-panel/.pp-ph/.pp-num`, `.card`, `.chart-title`, `.chart-sub`, `.kpi .l/.v/.s/.delta` của theme.
