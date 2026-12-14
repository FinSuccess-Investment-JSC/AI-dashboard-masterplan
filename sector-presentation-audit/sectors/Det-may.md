# Dệt may — báo cáo trình bày Tổng quan ngành và Bức tranh ngành (14/12/2026)

Phạm vi sửa: `Det-may/index.html`, `Det-may/app/sector-present-config.js` (mới), `textile-present-nav.js` (mới), `textile-frame.js` (layout), `textile-overview.css`, `textile-policy.css`. Không sửa dữ liệu, không sửa `sector-present.*`. Manifest: `sectors/Det-may.manifest.json` (61 phần tử).

## 1. Đã chuyển gì

Tổng quan ngành
- Đầu pane mới (`.sp-head`): `00 · Toàn cảnh ngành` và `01 · Triển vọng`, mỗi pane một câu hỏi trung tính. Header cũ vẫn ẩn như quyết định trước.
- 0.1 Chuỗi giá trị: giữ SVG; thêm 4 link "Xem ở Bức tranh ngành ›" theo khâu (01 Toàn ngành, 02 Sợi & xơ, 03 Dệt nhuộm – May, 04 Thị trường & nhãn hàng). Bấm hoặc Enter/Space trên một khâu của sơ đồ sẽ chọn phân khúc tương ứng ở 0.2 (`textile-present-nav.js`). Rê chuột/focus làm nổi luồng giữ nguyên.
- 0.2 (mới) Chuỗi giá trị theo phân khúc: chọn Sợi & xơ / Dệt nhuộm / May / Thị trường & nhãn hàng, rồi chọn chặng (tên chặng lấy từ `PICT` của trang). Mỗi chặng có câu hỏi và link tới chart thật ở Bức tranh ngành. Bảng 4 mô hình CMT/FOB/ODM/OBM (cũ 0.4, `#tov-04`, dm-47) dời nguyên khối vào chặng "Mô hình" của khâu May.
- 0.3 = Cấu trúc xuất nhập khẩu (cũ 0.2, `#tov-02`); 0.4 = Vị trí doanh nghiệp niêm yết (cũ 0.3, `#tov-03`). Mỗi mục có link sang Bức tranh ngành/Tài chính ngành.
- 01 Triển vọng: khung Đánh giá ngành giữ nguyên (chưa chấm điểm). 1.1 "Các biến cần theo dõi": 2 ô số chép chữ từ dải ô số 01 Toàn ngành (kim ngạch XK 2025, tỷ trọng FDI 2025) và 4 link (giá bông/xơ, bán lẻ Mỹ, cầu EU, sản lượng quần áo). 1.3 "Lịch văn bản / sự kiện": link tới module Thuế Mỹ, Mốc chính sách sắp tới (05 Chính sách) và Chu kỳ ngành. Thẻ AI 08/10/2026 (dm-02) nằm trong "Nhận định lưu trữ · 08/10/2026", nguyên văn, mở sẵn.

Bức tranh ngành
- Đầu pane `NN · vai trò` + câu hỏi cho 5 sub-tab, kèm link "← Bản đồ ngành".
- 01 Toàn ngành: thêm link Chu kỳ ngành. 04: thêm link Tài chính ngành › Doanh nghiệp niêm yết.
- 03 Dệt nhuộm – May: đổi thứ tự đọc thành Sản xuất (kết quả) → Đầu vào (nguyên nhân) → Đầu ra. Id `tx-q-*` giữ nguyên, số thứ tự UI đổi (3.1 vải, 3.2 quần áo, 3.3 nhập khẩu, 3.4 chi phí, 3.5 mặt hàng).
- Giữ pp-stage, pp-panel và 3 nhóm Chính sách như hiện có.

## 2. Chart cũ nằm đâu

Toàn bộ 129 instance cũ vẫn ở đúng sub-tab. Tổng quan chỉ tham chiếu bằng link (chart Dệt may không có `ChartTypes.model` nên không vẽ lại được). Bản đồ chi tiết xem manifest. `compare.py` báo `chart_remapped: 8` (khóa đổi do đổi thứ tự pane 03), không có `chart_added`, không có `chart_missing`.

## 3. Ngoại lệ / không làm

- Không có chart "Cùng số với" ở 0.2: `ChartTypes.model` không có ở trang này. Dùng link.
- Chưa có lớp luồng cho sơ đồ 0.1 (SVG không có thuộc tính lớp).
- Không có chip mã theo phân khúc ở 0.2: ma trận 0.4 có phân loại Trực tiếp/Công ty con/Liên kết, copy sang chip sẽ mất phân loại. Link tới ma trận thay thế.
- Pane 02 Sợi & xơ giữ thứ tự cũ (Đầu vào → Sản xuất → Đầu ra). Đổi sang Đầu ra → Đầu vào → Sản xuất làm `capture.py` báo `chart_missing` (dm-57) và `numbers_lost` vì công cụ bấm theo thứ tự chart; đã hoàn nguyên để bảo toàn. Ghi NOT_VERIFIED: chưa xác định đó là hạn chế của công cụ hay mất trạng thái thật.
- Giữ ẩn: dm-04, dm-05, dm-08, dm-22, dm-23, dm-35, dm-43, dm-15, dm-16, dm-18, dm-21, dm-24–26 (ẩn có chủ đích từ trước).

## 4. Lỗi cũ phát hiện (không sửa)

| Loại | Nội dung |
|---|---|
| UI/interaction | Lỗi console có sẵn `e.target.closest is not a function`; 404 `journal.json` (local). Trong policy, `.sp-chip` trùng tên với `.sp-chip` của `sector-present.css` (đã khóa bằng 1 luật trong `textile-policy.css`, hiển thị như cũ). Module chính sách không có `id`, TOC trỏ `#sp-m-*` không có đích; link dùng `[data-mod]` |
| metadata/definition | `source-note` thẻ dm-02 ghi "28/10/2026", caption ghi "08/10/2026". Nhãn badge cập nhật "undefined · hằng tháng" ở dm-53/dm-54 (ẩn) |
| missing/stale | Sub-tab 02–04 không có dải ô số ở runtime (MD mô tả có) |
| source/quality | dm-28 nhãn hàng lớn và dm-33 khách hàng ghi nguồn không đầy đủ trên thẻ |
| scope | 12 doanh nghiệp ở ma trận 0.4 so với 8 mã ở header (không sửa); caption "dệt may" phạm vi hàng dệt, may không gồm xơ sợi, vải, phụ liệu (giữ) |
| legacy commentary | Thẻ AI 08/10/2026 (số 35,72 tỷ USD, 48 tỷ USD, 12,5%, +7,2%) là nhận định lưu trữ |

## 5. Lỗi đã fix (chỉ UI)

- Đầu pane Triển vọng bị khung Đánh giá dựng sau chèn lên trên: `textile-present-nav.js` đưa đầu pane lên đầu.
- Trùng `.sp-chip` ở khung chính sách.

## 6. Kết quả test

- `capture.py` after → `baseline/after/Det-may.json`; `compare.py`: PASS, 0 missing, 0 dataset hash đổi, 0 cảnh báo, 129/129 chart, 47/47 bảng, 226 trạng thái.
- `file_hashes.py --owned Det-may`: không có file dữ liệu/PROTECTED của Dệt may bị đổi (các mục OUT_OF_SCOPE là việc của agent khác).
- `numeric_diff.py Det-may --all`: PASS, 0 số bị xóa.
- Lỗi console: giữ 4 lỗi baseline, không có lỗi mới.
- Sáng/tối × 1440/390 (Triển vọng): `SectorPresent.report() = []`, tràn ngang 0. Đã xem ảnh 1440 sáng (Tổng quan, Triển vọng, 02), 390 tối.
- Link: ô 0→0.2 (bấm khâu May mở chặng, bảng mô hình hiển thị), link sang `#tx-q-usretail`, link sang Mốc chính sách (mở nhóm Chi phí), deep-link `?sub=yarn|garment|policy&policy=trade#mt2` đúng tab.
- NOT_VERIFIED: back/forward trình duyệt; 390px cho Tổng quan 0.2 và Bức tranh (chỉ kiểm 390 ở Triển vọng); theme tối cho Bức tranh; Analyst/Guest.

## 7. Điểm cần analyst duyệt

- Câu hỏi đầu pane và câu hỏi chặng ở 0.2 (neutral, do tôi viết theo nhãn có sẵn).
- Đổi thứ tự pane 03 và số thứ tự 3.x.
- Bỏ số "0.4" trên tiêu đề bảng Mô hình khi nằm trong chặng May.
- Ngày gốc "08/10/2026" của nhận định lưu trữ (source-note ghi 28/10/2026).

## 8. Backlog (không có dữ liệu)

- 1.2 "Những thay đổi phía trước" (dự án, công suất, đơn hàng): không có dữ liệu forward ngoài thẻ AI cũ.
- Lớp luồng thương mại/tiếp cận thị trường cho 0.1; chip mã theo phân khúc; KPI cho chặng 0.2 (sub-tab 02–04 không có ô số).
- Đổi thứ tự Kết quả → Nguyên nhân → Truyền dẫn cho 02 Sợi & xơ (cần công cụ capture chịu được đổi thứ tự).
