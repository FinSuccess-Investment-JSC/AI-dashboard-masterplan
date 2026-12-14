# Viễn thông: báo cáo Phase C (14/12/2026)

## Đã chuyển gì
Chỉ thêm lớp trình bày; không dời, không xóa, không sửa node nào của trang.
- `Vien-thong/index.html`: thêm 3 thẻ nạp (`sector-present.css`, `sector-present-config.js`, `sector-present.js`). Không sửa dòng nào khác.
- `Vien-thong/app/sector-present-config.js` (mới, không chứa số liệu): 7 đầu pane `.sp-head`, 4 mục mới, 1 selector, 3 link lẻ, 1 đoạn glue điều hướng.
- Tổng quan · 00 Bản đồ ngành: giữ 0.1 (sơ đồ chuỗi 4 cột, 11 chip mã) và 0.2 (ma trận 11 mã × 9 yếu tố, click ô). Thêm link 0.1 → 0.3; thêm **0.3 Chuỗi giá trị theo phân khúc** (selector 3 phân khúc: Di động & 5G / Internet cố định / TowerCo & hạ tầng; mỗi chặng đầu tư → sử dụng → doanh thu hoặc hạ tầng → thuê bao → FOX hoặc trạm → doanh thu, chỉ có link tới chart/pane thật) và **0.4 Quy mô & kết quả thực tế** (5 link).
- Tổng quan · 01 Triển vọng: đầu pane; **1.1 Các biến cần theo dõi** (5 link tới chart: trạm/độ phủ 5G, thuê bao 5G, trạm CTR, doanh thu CTR theo mảng, tắt 2G/900 MHz); **1.2 Lịch văn bản & sự kiện** (6 link tới module Chính sách 1.1, 1.2, 1.3, 2.1, 2.2, 2.3). Khối Đánh giá ngành, Ba điểm kiểm chứng, bảng "Mốc phía trước đã có nguồn" giữ nguyên (mục cũ vẫn mang số 2.1).
- Bức tranh ngành: 5 đầu pane `NN · vai trò` + câu hỏi trung tính + link ngược "← Bản đồ ngành" (01 Toàn thị trường, 02 Di động & 5G, 03 Internet cố định, 04 TowerCo & hạ tầng, 05 Chính sách); ở pane 01 thêm 2 link đọc-chỉ tới Tài chính ngành (`?fin=fin#mt14`) và Chu kỳ ngành (`?cy=all#mt15`).
- Trang vốn đã có cấu trúc kiểu Điện (pp-panel 1.1–4.2 có nhãn chặng QUY MÔ/KHÁCH HÀNG/CẠNH TRANH/ĐẦU TƯ/SỬ DỤNG/HẠ TẦNG/DOANH NGHIỆP/DOANH THU, hàng tab con có số thứ tự + tên + phụ đề). Vì vậy không đổi số thứ tự, tên tab hay route.

## Chart cũ nằm đâu
Mọi chart, bảng, module giữ nguyên vị trí và id (xem `Vien-thong.manifest.json`, 123 mục: 88 chart instance + 20 bảng + 11 module + 4 khối tham chiếu mới). Tổng quan chỉ dùng link; chart đầy đủ vẫn ở Bức tranh. 58 mục thuộc Tổng quan/Bức tranh được ánh xạ chi tiết; 66 mục Tài chính/Chu kỳ ghi `untouched_out_of_scope`.

## Ngoại lệ (không làm)
1. Không vẽ lại chart ở Tổng quan (twin): `ChartTypes.model(id)` = false cho mọi host Viễn thông. Chỉ dùng link.
2. Không có ô số tham chiếu ở Triển vọng 1.1: `.pp-kpis` của Bức tranh bị ẩn có chủ đích (`#pane-mt2 .pp-kpis{display:none}`), chép ra sẽ là bật lại module ẩn. Dùng link thay.
3. Không có selector "Dịch vụ ứng dụng" ở 0.3: Bức tranh không có chart cho phân khúc này (chỉ nhãn trong sơ đồ 0.1).
4. Ma trận 11 mã × 9 yếu tố (blueprint 0.4) giữ số 0.2 cũ; đổi số cần sửa `telecom-valuechain.js` (ngoài phạm vi). Mục 0.3/0.4 mới đánh số tiếp. Tương tự mục Triển vọng cũ giữ số 2.1 (sinh bởi `telecom-dashboard.js`), nên 1.1, 1.2 mới đứng trước nó.
5. Không bọc `.vt-sublead` (pane 02, 04) vào khối gập: là giới hạn dữ liệu hiển thị (chưa có ARPU, số CTR đại diện doanh nghiệp), giữ hiển thị.
6. Không có khối "Nhận định lưu trữ": trang không có nhận định cũ nằm ngoài popover; `.vt-lead` (câu dẫn động) vốn ẩn.
7. Không bật lớp luồng cho 0.1 (sơ đồ không có thuộc tính lớp); header cũ `pp-head/ov-head` vẫn ẩn (quyết định L1).
8. Không thêm header số mã/vốn hóa/P/E (không có binding).
9. Không dựng nested tab trong 0.3 theo `param` (route giữ nguyên).

## Lỗi cũ (phân loại master §8, không sửa)
- UI/interaction: `pageerror: e.target.closest is not a function` và 404 `journal.json` có sẵn ở baseline. Ở 390px chế độ tối, tiêu đề "Đọc sơ đồ" của sơ đồ 0.1 vẫn xuất hiện ở vị trí tuyệt đối y hệt baseline khi mở Triển vọng (rò rỉ từ pane Bản đồ; baseline và after cùng tọa độ).
- missing/stale: mục tiêu T12/2026–T12/2030 ở 02 Di động & 5G là mục tiêu, không phải thực hiện (nhãn gốc giữ); không có ARPU/doanh thu dịch vụ di động theo kỳ ("chưa có nguồn công bố định kỳ").
- source/quality: nguồn nhiều chart là báo chí; Viettel/VNPT chưa niêm yết; hai nguồn hai định nghĩa thuê bao cố định (không cộng).
- scope: số CTR chỉ đại diện doanh nghiệp, không đại diện thị trường; mục 4.2 nhắc "tập trung khách hàng" nhưng chưa có chart tương ứng; mô tả D16 nói Tổng quan Triển vọng đánh số 2.1 (số UI không liên tục).
- metadata/definition: ba phạm vi doanh thu FOX khác nhau (không cộng); từ 2026 FPT ghi nhận FOX theo phương pháp vốn chủ sở hữu.
- legacy commentary: Ba điểm kiểm chứng và các câu dẫn `.vt-lead` là chữ sinh từ dữ liệu, chưa đóng khung "Nhận định lưu trữ"; khối Đánh giá ngành vẫn "Chưa chấm điểm" (không điền).

## Lỗi đã fix (chỉ UI)
Lỗi lớp chung do lead sửa ở Phase B. Riêng Viễn thông: link từ Tổng quan sang nhóm lồng "2. Khung pháp lý" của Chính sách ban đầu chỉ mở tab con mà không chuyển nhóm lồng (engine chính sách đặt lại về nhóm 1); đã thêm glue gọi lại `SectorPresent.go()` trong file config (chỉ điều hướng).

## Kết quả test (cổng 8916, lazy=0, giờ cố định)
- capture after: 88 chart, 108 trạng thái, 20 bảng, 247 dataset (đúng bằng before). `compare.py` PASS cả khi `--strict`: chart_missing/data_changed/dataset_hash_missing/table_missing/route_missing/sub_missing/href_missing/id_missing/new_errors đều 0, chart_added 0.
- Anchor id: 155 → 163 (không mất id nào; thêm `sp-vt-*`). Route 16/16 giữ.
- `numeric_diff Vien-thong`: số bị xóa = 0; `index.html` không thêm số. Config và `sector-present.js` chỉ thêm token số của id/kích thước/năm nhãn.
- `file_hashes`: không có thay đổi PROTECTED do Viễn thông (thư mục Vien-thong chỉ có 1 file đổi + 3 file mới); nhóm OUT_OF_SCOPE do agent ngành khác dùng chung worktree.
- `SectorPresent.report()` = `[]` ở mọi tab. Chart instance cuối trang 54 (không thêm twin).
- Sáng/tối × 1440/390: không tràn ngang (scrollWidth − innerWidth = 0) ở các lượt kiểm; ảnh Toàn thị trường sáng 1440 và Triển vọng sáng 1440, tối 390 đã xem.
- Deep-link cũ `?section=fixed|tower|market|mobile|policy#mt2`, `?section=policy&policy=law#mt2`, `?ov=map|outlook#mt1`, `#mt14` mở đúng pane. Link mới: 0.4 → `#mt2-mobile-network` mở tab và thấy chart; 1.2 → `#vp-m-1-1…#vp-m-2-3` mở đúng nhóm lồng; đổi phân khúc selector chạy.
- Lỗi console: giữ y như before (4 mục).
- NOT_VERIFIED: soi mắt toàn bộ ảnh 390px/tối của 5 pane Bức tranh (chỉ kiểm số đo); Back/Forward của link `go`; chuyển Guest/Analyst; chart export/Phóng to/Ghép của Bức tranh (không bị đụng, không kiểm lại).

## Điểm analyst cần duyệt
1. Câu hỏi trung tính ở 7 đầu pane và 4 mục mới (0.3, 0.4, 1.1, 1.2).
2. Có muốn đổi số ma trận 0.2 → 0.4 và mục 2.1 → 1.3 (cần sửa file engine ngoài phạm vi).
3. Có bật hàng ô số `.pp-kpis` của Bức tranh (đang ẩn) để Triển vọng 1.1 hiển thị giá trị.
4. Đóng khung Ba điểm kiểm chứng/`.vt-lead` thành nhận định lưu trữ.
5. Khối Đánh giá ngành vẫn chưa chấm điểm.

## Backlog (slot không có dữ liệu)
- Phân khúc "Dịch vụ ứng dụng" (0.2 theo blueprint): chưa có chart/KPI.
- ARPU, tenancy theo giá thuê, tập trung khách hàng: chưa có nguồn công bố.
- Chart twin ở Tổng quan: cần `ChartTypes.model` cho host `vt-*`.
- Lớp luồng dịch vụ/thanh toán/quy định cho 0.1 theo node.
- Timeline `.sp-tl` cho mốc 5G/900 MHz/CAPEX: các mốc đã nằm trong bảng Mốc phía trước và module Chính sách; chưa gom.
