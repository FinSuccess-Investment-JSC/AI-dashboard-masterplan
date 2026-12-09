# INDUSTRY CYCLE — Báo cáo QA (10/12/2026)

## Kiểm thử tự động
- `pytest tests/test_cycle_*.py tests/test_sector_cycle_*.py`: **338 passed** (schema, không NaN/inf, không look-ahead, nguồn/đơn vị/known, khớp số gốc ≥5 điểm/ngành, validation trung thực).
- `node tests/*.test.cjs`: pass (gồm `sector-cycle.test.cjs` 7 test, `power-cycle.test.cjs`).
- `python scripts/sector_cycle_build.py <ngành> --check`: CHECK OK cho 25 cấu hình.

## QA trình duyệt (Playwright headless, 1440 sáng/tối + 390)
- 3 nhóm agent kiểm 25 trang (mọi nút phân ngành/khoảng/horizon/ngày/"Mới nhất", tab mt1/mt2 còn mở): **không pageerror, không NaN/undefined, không tràn ngang**.
- Lỗi tìm thấy và đã sửa: chữ "null" ở chân Nông nghiệp (`parent:null`), chữ "free-float = null" ở 51 file, deep-link `#mt15` rơi về mt1 (Xây dựng/VLXD), mặc định view Tôm bị bỏ qua và `?cy=` bị ghi đè, thông báo mục 03 rỗng ở phân ngành không có chỉ báo, Viễn thông thiếu TABS (`[SectorBoot] TypeError`).
- Sugar: kiểm tay (mở #mt15, không lỗi). Điện: giữ nguyên, không gắn lại.
- **Chưa làm:** nhìn từng ảnh chụp bằng mắt; bật chế độ tối bằng nút thật của trang (chỉ đặt `data-theme`); chạy trên thiết bị thật.

## Còn mở
- **Bank:** trang `Bank/index.html` nhúng iframe bank-dashboard (`?cu=1` mới là nội dung cũ) nên KHÔNG gắn tab chu kỳ; dữ liệu `data/cycle/bank.*` đã xong, cần đặt UI ở repo bank-dashboard (blocker, đã ghi).
- Bảng "Hiệu suất rổ theo kỳ" mục 05: cột cuối bị cuộn ngang khi thẻ hẹp.
- Hàng không: `regime_flags` (Covid) chưa được builder/research đọc.
- Builder vẫn lỗi `TypeError` nếu `gross` null (Phân bón xử lý tạm ở config).
