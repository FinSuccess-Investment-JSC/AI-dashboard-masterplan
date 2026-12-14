# Cập nhật Sector Intelligence (hàng tuần)

## Chạy tay
- macOS/Linux: `sh scripts/update_sector_intel.sh`
- Windows: `powershell -File scripts\update_sector_intel.ps1`
- Chỉ dựng lại từ cache, không gọi API: thêm `--no-fetch`; bỏ test: `--skip-tests`.
- Chạy ở máy/runner **ở Việt Nam**: API Widata (hostname kỹ thuật `api-finfo.vndirect.com.vn`, `dchart-api`) có thể chặn IP nước ngoài (giống hồ EVN), nên không đưa vào GitHub/GitLab runner cloud.

## Các bước (`scripts/update_sector_intel.py`)
1. `build_sector_weekly.py` – tải gia tăng giá/khối ngoại/vốn hóa/chỉ số, ghi `weekly-stocks.json`, `coverage.json`.
2. `build_sector_valuation_extra.py` – chỉ chạy nếu file tồn tại.
3. `build_sector_intel.py` – ghi `sector-intel.json|js`.
4. `tests/sector-intel.test.py` (25 test).
5. `build_sector_index_variants.py` – chỉ số ngành EW/MCW/FF/capped FF + liquidity eligibility -> `index-variants.json|js`.
6. `build_sector_strength.py` – factor, composite, percentile, rotation, reliability -> `strength.json|js`.
7. `build_sector_strength_backtest.py` – forward return, quintile, IC, HAC/bootstrap, walk-forward -> `strength-forward.json`, `strength-backtest.json|js`.
8. `build_sector_strength_insights.py` -> `strength-insights.json|js`.
9. Test: `tests/si-index-variants.test.py`, `tests/si-strength.test.py`, `tests/si-strength-backtest.test.py` (bỏ bằng `--skip-tests`). Bước 5-8 chỉ đọc file đã có trong `data/sector-intel/`, không gọi API (cờ `--no-fetch` chỉ ảnh hưởng bước 1).
10. Sanity: ≥100 tuần, không giảm so với trước, danh sách tuần engine = weekly, `last_complete_week` đúng và không cũ quá 14 ngày, không NaN/Inf, độ dài mảng = số tuần, ≥10 ngành; thêm: đủ 9 file Strength (`index-variants`, `strength`, `strength-forward`, `strength-backtest`, `strength-insights`, kèm `.js`), `last_complete_week` của 4 file chính khớp weekly, không NaN/Inf.
11. Ghi `data/sector-intel/data-quality.json` (ngày tải cuối, phiên mới nhất, tuần hoàn chỉnh cuối, coverage, mã stale/không có giá, lỗi tải).

Phương pháp Sector Strength: `data/sector-intel/STRENGTH-METHODOLOGY.md`. Mô hình chính thức hiện là A (100% RS) + EMA3 tạm thời; kết quả backtest không đạt ý nghĩa thống kê sau Holm và OOS không xác nhận, nên dashboard phải giữ nhãn exploratory.

Lỗi ở bất kỳ bước nào: khôi phục toàn bộ `data/sector-intel/` (gồm mọi file `strength*`, `index-variants.*`) từ bản sao lưu trong thư mục tạm (đường dẫn in ra), mã thoát 1. Script **không chạy git**; commit/publish theo quy trình GitLab (nhánh riêng + MR, `pull --rebase` trước khi push).

## Lịch (sau phiên giao dịch cuối tuần)
VN = UTC+7. Chạy thứ Sáu sau 16:00 và thứ Bảy sáng (bù nếu thứ Sáu API lỗi). Tuần hiện tại luôn `complete=false` cho tới khi sang tuần mới; bảng xếp hạng dùng tuần hoàn chỉnh cuối.

Cron mẫu (Mac/Linux ở VN, giờ máy = giờ VN):
```
15 16 * * 5  cd ~/FinSuccess-runner/AI-dashboard-masterplan && sh scripts/update_sector_intel.sh >> ~/FinSuccess-runner/sector-intel.log 2>&1
30 8  * * 6  cd ~/FinSuccess-runner/AI-dashboard-masterplan && sh scripts/update_sector_intel.sh >> ~/FinSuccess-runner/sector-intel.log 2>&1
```
launchd (runner Mac hiện có `com.finsuccess.sector.vn-runner`): thêm `StartCalendarInterval` Weekday=5 Hour=16 Minute=15 và Weekday=6 Hour=8 Minute=30 cho một plist mới trỏ tới `scripts/update_sector_intel.sh`, hoặc gọi script này từ `scripts/hydro_capture_run.sh` (chưa sửa file đó). Windows: Task Scheduler, trigger thứ Sáu 16:15 + thứ Bảy 08:30, hành động `powershell -File ...\update_sector_intel.ps1`.

Sau khi chạy OK: kiểm tra `git status data/sector-intel`, mở trang `Sector-Intelligence/`, rồi commit trên nhánh riêng và tạo MR.

## Kiểm tra / xử lý lỗi
- `data-quality.json`: `last_complete_week`, `stale_tickers`, `fetch_errors`. Mã stale (không có phiên mới nhất) là bình thường nếu mã bị tạm ngừng/hủy niêm yết.
- Lỗi mạng/timeout: chạy lại (tải gia tăng, chỉ tải phần thiếu). `--no-fetch` để dựng lại từ cache.
- "sanity thất bại": đọc danh sách lỗi; dữ liệu cũ đã được khôi phục, không cần dọn.
- Cache thô: `data/raw/sector-intel/*.json` (theo loại/mã). Xóa file của một mã để tải lại toàn bộ lịch sử mã đó.
- Ngày/tuần lễ: tuần lễ nghỉ dài không có phiên bị loại (`holiday_weeks_dropped` trong coverage).

## Rổ mã mở rộng theo ICB (11/12/2026)

- `scripts/fetch_sector_icb.py` tải phân ngành ICB cấp 2–4 và danh sách mã niêm yết từ Widata (API VND) vào `data/raw/sector-intel/icb/`.
- `data/sector-intel/icb-map/*.json`: mã ICB đã xếp vào 28 ngành (theo tên công ty + ICB, có lý do và danh sách mã bỏ qua). `build_sector_weekly.py` nối các mã này vào sau rổ dashboard, không bỏ mã nào của rổ gốc. Rổ tăng từ 300 lên 867 mã; bộ lọc thanh khoản (median GTGD 13 tuần ≥ 0,2 tỷ) quyết định mã nào vào chỉ số.
- Free-float (Vietcap IQ, snapshot) đã lấy cho mọi mã từng đạt ngưỡng thanh khoản (617/867); 250 mã chưa từng đạt ngưỡng chưa có free-float.
- Phiên thị trường: ngày có chỉ số sàn hoặc ít nhất 10 mã có khối lượng > 0 (tránh dòng giá lẻ ngày nghỉ tạo tuần giả, vd BCF 31/01/2022).
- Khi cần cập nhật phân ngành: chạy lại `fetch_sector_icb.py`, xếp mã mới vào `icb-map`, lấy free-float cho mã mới đủ ngưỡng, rồi chạy `update_sector_intel.py`.
