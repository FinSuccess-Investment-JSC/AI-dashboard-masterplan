# Cá tra — báo cáo Phase C (Tổng quan ngành + Bức tranh ngành)

Ngày: 14/12/2026. Phạm vi sở hữu: `Ca-tra/index.html`, `Ca-tra/app/sector-present-config.js` (mới). Không sửa file dữ liệu, không sửa engine (`pang-*.js`, `seafood-frame.js`, ...), không sửa bản chép `sector-present.*`.

## 1. Đã chuyển / thêm gì (chỉ trình bày)

Trang Cá tra đã có sẵn: đánh số mục 0.x / 1.x / 1–5.x, nhãn nhóm Bức tranh, thanh chặng 04 Chuỗi, ô số tóm tắt (tab-recap), subtitle tab Tổng quan. Vì vậy chỉ bổ sung các phần còn thiếu so với chuẩn Điện, bằng `SP_CONFIG` (không chứa số liệu):

| Khối | Nội dung |
|---|---|
| Đầu pane `.sp-head` (7 pane) | "NN · vai trò" + câu hỏi trung tính: 00 Toàn cảnh ngành, 01 Nguồn mới/sự kiện sắp tới, Bức tranh 01–05 (kèm link ngược "← Bản đồ ngành"). Phân định 01 (cầu nhập khẩu + cá thịt trắng cạnh tranh) và 03 (từng thị trường nhập khẩu) bằng câu hỏi. `header.pp-head` vẫn ẩn như cũ (quyết định 01/12, 26/11). |
| 0.4 "Từng chặng của chuỗi" (mới, chỉ điều hướng) | Selector 1 cấp 4 chặng khớp 4 khâu sơ đồ 0.1 (Đầu vào / Nuôi trồng / Chế biến / Thị trường); mỗi chặng có câu hỏi, link tới chart thật ở Bức tranh (04, 02, 01, 03) và 3 ô số chép chữ từ thẻ 0.3 (cá giống, cá nguyên liệu, tỷ trọng thức ăn). Chỉ 1 phân khúc nên không có hàng cấp 1. |
| Nhãn nhóm Triển vọng | Định giá (1.1), Nhu cầu (1.2), Hiệu quả (1.3). |
| 1.4 "Lịch rà soát và mốc chính sách" (mới, chỉ link) | 6 link tới Gantt POR, thời gian POR, CBPG sơ bộ POR22, IUU, MMPA, văn bản 12 tháng (giữ `?sub=policy&pol=…#mt2`). |
| Link Bức tranh | cuối 01 → "Kim ngạch xuất khẩu theo tháng" (chỉ báo Việt Nam); cuối 02 → 03 Thị trường xuất khẩu. |

## 2. Chart cũ nằm đâu
Không chart nào bị dời hay sửa. 143/143 instance, 458/458 dataset hash còn nguyên vị trí cũ (chỉ 1 hash lệch do đồng hồ, xem 4). Manifest: `sectors/Ca-tra.manifest.json` (89 phần tử: 76 chart trong Tổng quan + Bức tranh, 13 module/khối). Id/anchor/`?sub=`/`?pol=` cũ không đổi, không cần alias.

## 3. Ngoại lệ so với blueprint
- **Không vẽ lại chart ở 0.2/0.4 (twin):** chart Cá tra là Chart.js thuần, `ChartTypes.model()` không có. Dùng link, không nhân bản.
- **Số 0.2/0.3 giữ nguyên:** hai donut (cơ cấu thị trường XK, cơ cấu giá thành) mang số do engine `pang-structure.js` sinh; selector chặng đặt sau thành **0.4** (không đổi số cũ). Chuỗi 0.2 theo blueprint ↔ nằm ở 0.4 (analyst duyệt nếu muốn đổi thứ tự).
- **0.4 doanh nghiệp:** chip VHC/ANV/IDI/ACL nằm trong node "Nhà máy chế biến" của sơ đồ 0.1 (nút mở trang mã). Không tạo ma trận/tỷ lệ tự chủ mới.
- **0.1 lớp luồng:** chưa có bộ chọn 3 lớp (sơ đồ không có thuộc tính lớp từng node; ghi ở SHARED_LAYER).
- **Thứ tự "Kết quả → Nguyên nhân → Truyền dẫn" ở 04:** giữ thứ tự chuỗi (Đầu vào → Sản xuất → Đầu ra) cùng thanh `pp-flow`; đổi thứ tự cần dời card, chưa làm (analyst duyệt).
- **Khối gập "Dữ liệu & phương pháp" / "Nhận định lưu trữ":** không tạo. Các ghi chú trên card đều là ghi chú phạm vi/nguồn (không được gập). Khối Đánh giá chưa có luận điểm; nhận định lưu trong popover ⓘ do `dashboard-ui.js` giữ.
- **Dòng "Dữ liệu mới nhất" các pane Bức tranh:** không khai `asofFrom` (không có node ngày chung đáng tin; từng KPI/chart giữ kỳ riêng).
- Triển vọng chưa có dữ liệu forward riêng (dự án/công suất): không tạo 1.2 rỗng.

## 4. Kết quả test
- `capture.py` + `compare.py`: chart 143→143, bảng 29→29, dataset 458→458; missing 0; route/sub/id không mất; không `numbers_lost`; không lỗi console mới (5 lỗi có sẵn: journal.json 404, `closest`, `reading 'last'`).
- **1 dataset hash lệch (`mt2|policy>sf-mt2-iuu|#0`, 'Thời gian chịu thẻ vàng')**: điểm cuối của thanh lấy `Date.now()` trong `pang-policy.js` dòng 284, đồng hồ giả lập của capture vẫn chạy nên hash trôi theo giờ chạy. Kiểm bằng cách khóa `Date.now()` rồi so snapshot gốc `wt-doc-dien` với bản mới: dữ liệu giống hệt. Không phải thay đổi dữ liệu; compare báo FAIL vì lý do này.
- `numeric_diff Ca-tra`: PASS, số bị xóa 0. `file_hashes`: không có PROTECTED (chỉ 4 file của Ca-tra, SHARED 2 file do lead).
- Playwright 1440/390 × sáng/tối: `SectorPresent.report()=[]`, tràn ngang 0, không lỗi console mới.
- Bấm toàn bộ 15 link chặng 0.4 và 6 link 1.4: đều mở đúng tab con, đúng chart (hiển thị). Deep-link cũ `?sub=…#mtN`: NOT_VERIFIED toàn bộ bằng test riêng (script hết thời gian do máy tải); đã được capture bấm từng tab/sub-tab nên route không mất.
- Back/forward, export, Analyst/Guest: NOT_VERIFIED.

## 5. Lỗi cũ phát hiện (không sửa)
- scope: bản đồ 0.1 có chữ về tôm/Ecuador/Ấn Độ (giữ nguyên).
- missing/stale: thị phần doanh nghiệp XK đến 10T/2024 (chart 2.5; theo thị trường có kỳ 9T/2023).
- UI/interaction: `e.target.closest is not a function`, `Cannot read properties of undefined (reading 'last')` (có sẵn); journal.json 404 khi chạy local.
- metadata/definition: chart sub-tab 03 giữ tên tiếng Anh; số mục Chính sách không liên tục (5.1, 5.4, 5.7, 5.9, 5.11) và "5.1" … có mục không id.
- legacy commentary: khối Đánh giá ngành trống ("MINH HỌA", chưa chấm điểm).
- UI: dataBrief ẩn, giữ nguyên.

## 6. Lỗi đã fix (chỉ UI)
Không có lỗi cũ nào được sửa (không cần).

## 7. Điểm analyst cần duyệt
1. Chuỗi chặng đặt ở 0.4 thay vì 0.2.
2. Câu hỏi đầu pane (7) và nhãn nhóm Định giá/Nhu cầu/Hiệu quả.
3. Có đổi thứ tự 04 theo Kết quả → Nguyên nhân → Truyền dẫn không.
4. Nhãn ô số trong 0.4 chép nguyên văn nhãn thẻ 0.3 (có chứa quy cách "30–35 con/kg", "0,7–1 kg/con").

## 8. Backlog (slot không có dữ liệu)
- Bộ chọn 3 lớp luồng cho 0.1 (cần dữ liệu lớp từng node).
- Vẽ lại chart ở chặng (cần `ChartTypes` hoặc model chart cho Chart.js thuần).
- 1.2 "Những thay đổi phía trước" (dự án/công suất/mùa vụ): chưa có dữ liệu forward riêng.
- Ma trận doanh nghiệp × mắt xích / tỷ lệ tự chủ: chưa có số liệu.
- Heatmap/hộp "Dữ liệu & phương pháp" cho 0.2: không có nội dung phương pháp riêng.
