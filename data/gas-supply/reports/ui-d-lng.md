# UI-D — cập nhật sub-tab LNG cho dữ liệu mới (06/12/2026)

Chỉ sửa `Dien/app/gas-lng.js` (không đụng gas-core.js; không cần `ui-d-core-changes.md`).

- **l-b9** (GIIGNL theo năm): tự hiện 2024 (0,3) và 2025 (0,5 triệu tấn) từ `lng_imports_thirdparty`.
- **l-b10** (mới): cơ cấu nguồn LNG năm 2025 theo ma trận GIIGNL (Qatar, Brunei, Malaysia, Nga) — nhãn "không phải số hải quan", làm tròn 0,1 triệu tấn, không cộng nhóm Trung Đông.
- **l-d4** (mới): xuất khẩu LNG sang Việt Nam theo năm, chỉ `wits_comtrade_annual`, xếp chồng theo nước; năm thiếu hàng của nước nào để trống (không phải 0); ghi chú lệch kỳ/khai báo. D1 (tháng) chốt metric `lng_mirror_export_volume` để không lẫn series EIA (MMcf).
- **E1–E5**: tooltip chuyến tàu có "nguồn nêu gần/khoảng"; rolling 30/90 ngày chỉ có giá trị tại tháng có lô xác nhận trong cửa sổ (trước đó điền 0 ở các tháng không có lô — sai quy tắc Missing ≠ 0). E5 vẫn ẩn (1 kho cảng).
- **F5** (Gantt): vẽ 11 mốc có ngày xảy ra (period_end/start); mốc không có ngày (Cái Mép mở rộng 6 Mtpa, Sơn Mỹ) KHÔNG đặt lên trục — liệt kê trong ghi chú "chưa có ngày công bố". Mốc `superseded` không vẽ. Mốc có độ chính xác thấp ghi "(theo quý/năm/tháng/khoảng thời gian)". Cái Mép vận hành: hiển thị cả hai (GIIGNL 06/2025, AG&P Q3/2025). Công suất thiết kế KHÔNG đặt lên trục (ngày quan sát = ngày đăng, không phải ngày hiệu lực): ghi chú liệt kê từng nguồn (Thị Vải kế hoạch 2 Mt/năm theo QĐ 338 và 3 theo PV GAS; Cái Mép 3 → 6; Vũng Áng 3; Sơn Mỹ 3,6 và 6, kế hoạch cũ 3 đã được thay). Bồn chứa 220.000 m³ chưa đưa vào chart (dữ liệu 120.000 m³ của GIIGNL chưa được nạp).
- Nhãn tiếng Việt: LNG Sơn Mỹ, LNG Vũng Áng (qua `D.viAsset`).
- Kiểm tra: desktop và 375px (scrollWidth = clientWidth), console sạch, không bảng, 21 chart hiện ở sub-tab LNG.
