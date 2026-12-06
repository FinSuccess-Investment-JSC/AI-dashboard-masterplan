# UI-B — sub-tab LNG nhập khẩu (kỹ thuật, không hiển thị trên dashboard)

File: `Dien/app/gas-lng.js` (viết mới), `Dien/index.html` (chỉ tăng `?v=gas9` cho gas-lng.js). Không sửa gas-supply.css.

## Metric/dataset mà chart đọc
- Nhập khẩu hải quan: `lng_imports_monthly` (asset `vn_total`) và `lng_imports_by_origin` (asset `partner_<iso3>`, tên nước ở `partner_name`); metric `lng_import_volume` (kt), `lng_import_value` (musd), `lng_import_unit_value` (usd/t). Khớp script `lng_trade.py` của DATA-5.
- Mirror: `lng_mirror_exports`, tháng; tự nhận metric tên chứa volume/quantity/weight/net, đổi t/kg→kt (hệ số chính xác). D2 chỉ lấy `source_id=eia`.
- Tiếp nhận: `lng_confirmed_receipts` / `lng_cargo_received_tonnes` (event). Nhãn "Confirmed Receipts".
- Tái hóa: `lng_regasified_volume`; terminal: `lng_terminal_throughput`, `lng_terminal_capacity`, `lng_terminal_project_milestones`.
- G: `gas_supply_derived_metrics` (`lng_share_of_gas_supplied_pct`; **G1/G2/G4/G6 cần thêm** `domestic_gas_supplied`, `lng_regasified_supplied`, `total_gas_supplied` cùng asset/tần suất/đơn vị) và `lng_replacement_metrics` (metric tên chứa "ratio").

## Trạng thái với dữ liệu hiện có (06/12/2026)
Hiện: KPI tái hóa (150 triệu Sm³, lũy kế 5T/2025), KPI tỷ trọng LNG (12,5%, lũy kế 5T/2025), E1–E4 (Confirmed Receipts, 5 lô Thị Vải), F5 (Gantt terminal).
N/A: KPI nhập khẩu tháng/YTD/TTM/đơn giá (chưa có `lng_imports_*.json` do DATA-5 chưa ghi), KPI tiếp nhận 30 ngày (lô cuối 2026-06-07 quá 30 ngày → không đưa số 0), KPI Replacement Ratio.
Ẩn: B1–B8, C1–C6, D1–D3 (chờ lng_imports_*, lng_mirror_exports); E5 (1 terminal); F1 (1 điểm lũy kế), F2 (cần ≥2 chỉ tiêu có chuỗi), F3/F4 (không có throughput), G1–G6 (thiếu chuỗi cùng phạm vi/kỳ; G3, G5 chờ ≥2 điểm).

## Kiểm tra
Dữ liệu thật: console không lỗi, 0 bảng. Dữ liệu giả chỉ nạp trong bộ nhớ trình duyệt (không ghi repo): B1–B8, C1–C6, D1, D3, F2 dựng được, KPI nhập khẩu tính đúng; 375px không tràn ngang, mọi thẻ hiện đều có canvas/svg. Không chụp được ảnh (cửa sổ ẩn).
