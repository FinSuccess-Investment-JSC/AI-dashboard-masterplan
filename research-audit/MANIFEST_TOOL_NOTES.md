# Công cụ manifest chart (regression TRƯỚC/SAU)

## Lệnh
```
python scripts/research_audit/chart_manifest.py --workers 6 --port 8800 --out research-audit/CHART_MANIFEST_AFTER.json   # ~5 phút
python scripts/research_audit/compare_manifest.py research-audit/CHART_MANIFEST_BEFORE.json research-audit/CHART_MANIFEST_AFTER.json   # exit 1 nếu mất chart/dataset/điểm/lịch sử
python scripts/research_audit/chart_manifest.py --pages Dau-khi/,Bank/ --out x.json   # chạy một phần ('/' = hub)
```
Cổng: mỗi worker dùng port, port+1, ... (đừng chạy hai lần song song trên cùng dải cổng).

## Cách đếm
- Duyệt mọi `.majorpane[data-tab]` (gọi `showMajorTab`), bấm mọi nút `[role=tab]`, `.tabbtn`, `.pane-subtabs button`, `.supply-tabs/.inventory-tabs button`, `[data-sub]`, `.cy-cm-row[data-view]`, cuộn hết trang, gom chart sau mỗi lần bấm (gộp theo khóa, giữ bản nhiều điểm nhất).
- Mặc định tắt chart-lazy bằng `?lazy=0` (kết quả không phụ thuộc cuộn/timing). `--lazy` để chạy đúng hành vi thật.
- Khóa: `trang|tab|subtab|id` (id canvas, rồi id card, rồi `tiêu đề#`), SVG thêm `~svg`; canvas trùng id trong cùng subtab thêm `~dupN` theo thứ tự DOM.
- Chart.js: type, dataset (label, điểm, null, hidden), x đầu/cuối, controls trong card. SVG: path/rect/circle/text.

## Độ ổn định
Hai lần chạy liên tiếp (commit 8de77263a): 2993 chart, 0 khác biệt (cùng khóa, cùng số điểm, cùng nhãn x đầu). Flaky duy nhất: lỗi `requestfailed` của tài nguyên bị hủy khi chuyển trang/tab (vd `/assets/site-tidy.js`, `/data/pharma/tender/price-index.json`), tự nhiên theo timing; compare chỉ báo, không làm exit 1 (trừ `--strict-errors`).

## Giới hạn
- Hub `/` tự chuyển sang `Dien/` (redirected_to) nên bị loại khỏi tổng chart (tránh đếm đôi).
- `Chung-khoan/`, `Bao-hiem/`: chỉ nhúng iframe Vercel ngoài (cross-origin, không đếm được); `Thuy-san/` chuyển hướng; `Masterplan/` không có chart. `Bao-hiem/cu.html` (bản cũ) được thêm vào danh sách (EXTRA_PAGES).
- Id canvas bị trùng trong DOM (khóa `~dupN`) và chart không id (khóa theo tiêu đề) nhạy với thứ tự DOM: nếu đổi thứ tự thì compare báo mất/thêm giả, kiểm tay.
- Chưa bấm các nút chỉ đổi dữ liệu tại chỗ không phải tab (bộ lọc/select); chart chỉ hiện sau lọc có thể không thấy.
