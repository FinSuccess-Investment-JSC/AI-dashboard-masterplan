# UI-C — thay đổi `gas-core.js` (nhỏ, chỉ thêm)

1. **Chuẩn hóa quan sát** (`all()`): dòng không có `value` nhưng có `value_min` và `value_max` (khoảng công suất công bố, vd. Cá Voi Xanh 7–11 tỷ m³/năm) lấy `v = value_min`; cận trên đọc ở `row.raw.value_max`. Chỉ `gas_project_capacity` có dòng loại này; chart nào dùng `v` của dataset khác không bị ảnh hưởng.
2. **Tooltip chart** (`NS.chart`): hai cờ mới trên dataset — `notip: true` (ẩn khỏi tooltip, dùng cho thanh nền trong suốt của thanh nổi) và `tiponly: true` (tooltip chỉ hiện `tip[i]`, không hiện giá trị số của dataset, dùng để hiện "7–11 tỷ m³/năm (khoảng công bố)").
3. **`NS.gantt`**: mốc có `end` vẽ thêm thanh mờ từ `date` đến `end` (mốc theo quý/năm); mốc `old: true` (kế hoạch đã được thay) vẽ thoi nhỏ mờ nét đứt, không nối vào thanh tiến độ, không có nhãn chữ; nhãn đếm xen kẽ trên/dưới chỉ trên các mốc có nhãn; tooltip dùng `m.txt` (thời điểm theo độ chính xác công bố) và ghi "Kế hoạch đã được thay bằng mốc mới hơn".

`gas-domestic.js` mới: G1 (mốc `superseded`, `date_precision`, tách hàng Ô Môn IV), G2 (khoảng công suất), G5 (công suất hệ thống Nam Côn Sơn), C8/C9 (ô số PV GAS gồm LNG và khí cấp cho điện theo khu vực), D5 (mốc lũy kế khí đồng hành/khí mỏ/không phân loại), nhãn tiếng Việt cho asset mới (`Object.assign(D.viAsset, …)`).
