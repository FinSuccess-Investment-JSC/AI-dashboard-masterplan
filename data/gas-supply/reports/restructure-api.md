# API mount (agent A)

- `window.GasSupply.mount(host)` (gas-supply.js): gắn class `gas-root` vào `host`, dựng 2 phần lồng và gọi `window.GasDomestic.mount(pane)` / `window.GasLng.mount(pane)` như trước. Gọi một lần; bỏ qua lần sau.
- Không còn `#pane-mtgas`; mọi CSS tracker scope theo `.gas-root`. Module khác không được tham chiếu `#pane-mtgas`.
- Host nằm trong `#mt2-pp-gas-sub-supply` (ẩn cho tới khi chọn sub-tab 2) — chart đo kích thước khi mount, sau khi pane đã hiện.
