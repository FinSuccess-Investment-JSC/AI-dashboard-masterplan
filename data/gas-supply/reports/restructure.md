# Cấu trúc lại: Nguồn cung khí vào Nhiệt điện khí (agent A, 06/12/2026)

- Tab lớn `mtgas` gỡ khỏi `Dien/index.html` (nút + `#pane-mtgas`); `research-layout.js` về bản trước commit tab mới (không còn route `mtgas`).
- `Dien/app/power-picture.js`: tab `gas` (Bức tranh ngành › 04 Nhiệt điện khí) có 2 sub-tab:
  1. **Nhiệt điện khí** — toàn bộ nội dung cũ (Gas Supply Monitor, KPI, chart sản lượng/huy động) chuyển nguyên vào `#mt2-pp-gas-sub-heat`.
  2. **Nguồn cung khí** — `#mt2-pp-gas-sub-supply`, dựng lười khi bấm lần đầu bằng `window.GasSupply.mount(host)`.
- Trong sub-tab 2: 2 phần lồng (cùng kiểu `pane-subtabs`): "Khí trong nước (khí đồng hành & khí mỏ)" (`GasDomestic`) và "LNG nhập khẩu" (`GasLng`).
- Deep-link: `?section=gas#mt2` mở sub-tab 1; `?section=gas&gas=supply#mt2` mở sub-tab 2 (URL cập nhật khi bấm); `#mtgas` cũ chuyển hướng sang sub-tab 2.
- `gas-supply.css`: selector `#pane-mtgas` → `.gas-root` (class gắn vào host khi mount).
- `?v=` đóng dấu sha256[:12] bằng script (stamp.py) cho research-layout.js, power-picture.js, power-gas-supply.js, gas-*.js/css. Phải chạy lại khi file gas khác đổi.

Kiểm tra (preview 8793): sub-tab 1 giữ 32 chart/svg, console sạch, không bảng; sub-tab 2 mở được cả 2 phần (21 và 11 canvas), `#mtgas` chuyển đúng; 375px scrollWidth = 375.

Lưu ý: `?v=` của `power-gas-supply.js` trên main đang lệch hash nội dung (do người khác) — đã cập nhật theo nội dung hiện tại.
