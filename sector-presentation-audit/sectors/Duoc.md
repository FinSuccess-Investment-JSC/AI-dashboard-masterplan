# Dược & y tế: báo cáo Phase C (14/12/2026)

## Đã chuyển gì
Chỉ thêm lớp trình bày; không xóa, ẩn hay đổi node dữ liệu nào.
- `Duoc/index.html`: thêm 4 thẻ nạp (`sector-present.css`, `sector-present-duoc.css`, `sector-present-config.js`, `sector-present.js`). Không sửa dòng nào khác.
- `Duoc/app/sector-present-config.js` (mới, không chứa số liệu) và `Duoc/app/sector-present-duoc.css` (mới, chỉ bố cục: cho khung `.sp-*` trải hết lưới 2 cột; giữ kiểu inline cho chip `.sp-chip` của module Chính sách vì trùng tên lớp).
- Tổng quan, 00 Bản đồ ngành: đầu pane; 0.1 dời nguyên khối sơ đồ hệ sinh thái (`duoc-01`) vào mục, kèm 5 link tới 02-06 của Bức tranh; 0.2 selector 5 phân khúc (Sản xuất dược / Kênh bệnh viện – đấu thầu / Nhà thuốc / Tiêm chủng / Bệnh viện) với chặng, ô số chép chữ từ Bức tranh 01 và 03, link tới chart gốc, chip mã đã có trên trang; 0.3 năm ô số tham chiếu (IIP, nhập khẩu dược phẩm, tỷ trọng thuốc trong nước, nhóm generic 1-2, bao phủ BHYT); 0.4 dời nguyên khối chuỗi GMP → đăng ký → nhóm thầu (`duoc-gmp`, gồm 2 chart trúng thầu) kèm link.
- Tổng quan, 01 Triển vọng: giữ Đánh giá ngành ở đầu; 1.1 sáu ô số tham chiếu bấm tới chart gốc; 1.2 link tới mốc pháp lý, gói thầu chờ kết quả, BHYT ngoại trú trong 06 Chính sách; 1.3 dời nguyên bảng Lịch 12 tháng; nhãn trung tính "Nền cầu dài hạn" trước chart dân số 65+; Phân tích AI ngày 12/10/2026 (caption + ba thẻ luận điểm) đưa vào "Nhận định lưu trữ · 12/10/2026" nguyên văn.
- Bức tranh: 6 đầu pane "NN · vai trò" + câu hỏi trung tính + link ngược Bản đồ ngành; nhãn nhóm (Nhu cầu, Nguồn cung, Tiếp cận thị trường, Cạnh tranh, Định giá, Đầu vào, Sản xuất, Hiệu quả); 4 link "Xem cùng chỉ tiêu ở …" giữa 01 và 02/04; link sang Chu kỳ ngành ở 01. Đánh số 1.1-6.x, `?sub=`, id chart giữ nguyên.

## Chart cũ nằm đâu
Mọi chart giữ nguyên vị trí và id host. Manifest `Duoc.manifest.json`: 146 mục (123 chart instance của hai tab, 19 module/KPI/bảng/nội dung, 4 mục tham chiếu mới). Chart ẩn của tab cũ (khối gập "Nội dung khác của tab cũ", dataBrief) giữ trạng thái ẩn.

## Ngoại lệ (không làm)
1. Không dùng slot `twin`: `ChartTypes.model` không tồn tại ở trang này; Tổng quan dùng link và ô số chép chữ.
2. 0.2 các phân khúc Nhà thuốc / Tiêm chủng / Bệnh viện chỉ có link (nội dung Bức tranh 02 và 04 dựng lười khi mở tab nên ô số không đọc được lúc tải trang).
3. Tiêu đề chart "Vị trí trong chu kỳ (% tổng dân số)" do engine dùng chung sinh; không đổi (đề nghị analyst quyết đổi nhãn trung tính).
4. Header cũ `pp-head/ov-head` vẫn ẩn (quyết định L1); không lớp luồng cho 0.1 (sơ đồ có sẵn 5 nút lọc dòng riêng của trang, giữ nguyên).
5. Không dựng pane "Vận hành doanh nghiệp" riêng: dữ liệu doanh nghiệp nằm ở 02 (2.3), 04 và Tài chính; chỉ có link.

## Lỗi cũ (phân loại §8, không sửa)
- UI/interaction: `pageerror e.target.closest is not a function`, 404 `journal.json`, `requestfailed price-index.json` (có sẵn baseline).
- missing/stale: ghi chú trong Lịch 12 tháng "chưa xác nhận" (T12/2026, Q1/2027) giữ nguyên; ngày kết quả thầu 02/10/2026.
- legacy commentary: ba thẻ luận điểm 12/10/2026 (nay trong mục lưu trữ); các mục "Hàm ý/Mã chịu tác động" ở tab Chủ đề nóng ngoài phạm vi.
- scope: mẫu doanh nghiệp nhỏ (6 DN sản xuất; TNH một bệnh viện); Pharmacity không niêm yết.
- metadata: một số tooltip sơ đồ nhắc "mục 02", giữ vì tiêu đề engine vẫn mang số 01/02.

## Lỗi đã fix (chỉ UI)
Chip `.sp-chip` của module Chính sách trùng tên lớp với lớp chung: thêm reset trong `sector-present-duoc.css`; khung `.sp-*` vỡ trong lưới 2 cột: thêm `grid-column:1/-1`.

## Kết quả test (cổng 8915, lazy=0)
- capture after: 183 chart, 558 trạng thái, 24 bảng, 1095 dataset (bằng before). `compare.py`: PASS; chart_added/route_missing/sub_missing/href_missing/id_missing/new_errors đều rỗng. Id 298 → 314 (thêm id `sp-dc-*`).
- `numeric_diff Duoc`: PASS, số bị xóa = 0.
- `file_hashes --owned Duoc`: không có PROTECTED; Duoc chỉ thêm 4 file và sửa index.html (FAIL tổng do file ngành khác của agent khác).
- `SectorPresent.report()`: `[]` sau khi mở đủ các tab; lúc tải trang còn 3 nhãn nhóm của 02 Sản xuất dược chờ pane dựng lười (tự áp khi mở tab).
- Sáng/tối × 1440/390 × 8 pane: không tràn ngang (0), `report()` rỗng, không lỗi console mới.
- Deep-link `?sub=outlook|map#mt1`, `?sub=etc|social#mt2`, `?sub=policy&policy=bhyt#mt2` mở đúng pane; link "Xem ở Bức tranh ngành" và ô số 0.3 mở đúng tab và cuộn tới đích.
- NOT_VERIFIED: soi mắt từng ảnh 390px/tối (chỉ xem một phần); Guest/Analyst; Back/Forward của link `go`; chart export/Phóng to trong khung mới.

## Điểm analyst cần duyệt
Câu hỏi trung tính ở 8 đầu pane và 7 mục 0.x/1.x; tên phân khúc 0.2; việc xếp chuỗi GMP vào 0.4; nhãn "Vị trí trong chu kỳ" của chart 65+; Đánh giá ngành vẫn chưa chấm điểm (không điền).

## Backlog (slot không có dữ liệu)
- Lớp luồng thanh toán BHYT / pháp lý cho 0.1 dạng chọn lớp (sơ đồ không có thuộc tính lớp theo node).
- 0.3: năng lực giường / điểm bán dạng ô số đọc được lúc tải; 1.2 dự án nhà máy / công suất dạng Gantt (chưa có dữ liệu dạng đó).
- Selector 0.2 cho Nhà thuốc / Tiêm chủng / Bệnh viện với ô số (cần dựng sớm pane 04).
