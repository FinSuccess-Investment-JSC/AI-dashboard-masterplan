# Phân bón (Phan-bon/) — Phase C: Tổng quan ngành + Bức tranh ngành

Trạng thái 14/12/2026. Chỉ đổi trình bày. Không sửa dữ liệu, không sửa `fertilizer.js` / `fert-overview.js` / `sector-overview.js`.

## 1. Đã chuyển gì
File đổi/thêm (đều trong phạm vi sở hữu):
- `Phan-bon/index.html`: thêm 3 thẻ nạp (`sector-present.css`, `sector-present-config.js`, `sector-present.js`).
- `Phan-bon/app/sector-present-config.js` (mới): chỉ selector, nhãn, câu hỏi, link. Không có số liệu.
- `Phan-bon/app/sector-present-pb.css` (mới, 14/12 sửa theo QA): `.sp-kpi[hidden],.sp-kpis[hidden]{display:none!important}`. Lý do: lớp chung đặt `hidden` cho ô số khi chưa có chữ nguồn, nhưng `.sp-kpi{display:flex}` đè nên ô rỗng vẫn hiện (QA major empty-card). Nay ô/khối ô số chỉ hiện khi pane Bức tranh tương ứng đã dựng `.tr-recap`; sau khi mở pane thì lớp chung tự điền khi bấm tab. Không tự điền số.

Nội dung đã dựng trên lớp chung (`SectorPresent.report()` = `[]` ở 7/8 lượt, xem mục 5):
- **Đầu pane `.sp-head`** (NN · vai trò + câu hỏi trung tính): 00 Bản đồ ngành, 01 Triển vọng, và 5 pane Bức tranh (01 Toàn ngành, 02 Phân đạm, 03 Nguồn khí, 04 Phân lân & DAP, 05 NPK & kali). Pane 01–05 có link ngược "← Bản đồ ngành" (`?ov=map#mt1`).
- **0.1** giữ nguyên sơ đồ chuỗi giá trị; thêm 5 link "Xem ở Bức tranh ngành ›" tới chuỗi sản xuất urê/DAP/NPK, bản đồ khí, cân đối cung cầu.
- **0.2** giữ nguyên bản đồ nhà máy + 3 bộ lọc; thêm link sang bản đồ hệ thống khí (03).
- **0.3 mới (selector 2 cấp)** "Chuỗi giá trị theo loại phân": Urê từ khí (DPM, DCM) · Urê từ than (DHB) · DAP & lân (DDV, LAS, VAF, NFC) · NPK & kali (BFC, SFG) × chặng Đầu vào / Sản xuất / Đầu ra. Mỗi chặng có câu hỏi (lấy nguyên câu hỏi của nhóm chart đã có), ô số chép chữ từ ô tóm tắt của Bức tranh, và link tới chart thật (chọn theo `data-block-id`). Không có chart nào bị vẽ lại hay sao chép.
- **1.1 Năng lực** giữ nguyên; thêm 3 link tới chart công suất ở 02, 04, 05.
- **Triển vọng 1.1**: thêm hàng 6 ô số (giá urê, khí châu Âu, Brent, DAP, kali, sản lượng NPK) chép chữ từ Bức tranh, mỗi ô bấm mở đúng sub-tab và cuộn tới chart (đã thử: ô DAP mở 04, nháy viền chart).
- **Bức tranh 01** có thêm link sang Chu kỳ ngành (`?ov=outlook&cy=all#mt15`).

## 2. Chart cũ nằm đâu
Không chart nào bị dời. 149/149 instance còn nguyên ở vị trí cũ (compare PASS, strict). Chi tiết từng phần tử: `Phan-bon.manifest.json` (91 phần tử: 76 chart Tổng quan + Bức tranh và 15 module/khối). Link mới chỉ là liên kết, không phải instance chart.

## 3. Ngoại lệ và quyết định
- **Không dùng `twin`**: `ChartTypes.model` không tồn tại ở Phân bón, và chart Bức tranh là Chart.js thuần/SVG. Chỉ link.
- **Không thêm nhãn nhóm `.sp-grp`**: các mốc `.pp-stage` (Đầu vào / Sản xuất / Đầu ra; Thị trường / Công thức giá / Cung cấp) đã đóng vai nhãn nhóm. Thêm sẽ lặp.
- **Không đảo thứ tự Kết quả → Nguyên nhân → Truyền dẫn**: pane đang theo chiều chuỗi (Đầu vào → Sản xuất → Đầu ra) do `fertilizer.js` sinh; đảo cần dời node do engine dựng. Cần analyst/lead duyệt.
- **Không đánh số lại UI**: nhãn 01–06 ở Toàn ngành, "01 / 1.1" ở khối Năng lực (trong pane 00) và "1.1" ở Triển vọng do engine sinh nên trùng 1.1 giữa hai nơi; 0.3 mới đặt sau 0.2 để không trùng. Số mục 2.5 nay đã tồn tại (Công suất urê); MD cũ ghi "không có 2.5" (source mới hơn, giữ nguyên).
- **Không bật header pane cũ** (`.pp-head`, `.ov-head`) theo quyết định L1.
- **Không có pane Chính sách** (đúng blueprint, không dữ liệu chính sách hiện hữu); không thêm.
- **Không gập "Dữ liệu & phương pháp"**: nguồn, ghi chú và câu tương quan (`.fb-insight`) nằm trong thẻ và đang hiện; không gập để khỏi ẩn mặc định.
- **Chip mã** ở 0.3 là chip tĩnh (không link): chip hiện có là `.pv-chip` mở popup định giá, không phải href.
- **Nhận định lưu trữ**: không có nhận định cũ nằm ngoài popover. "Hàm ý" trong thẻ Ba biến (từ `outlook-config.js`) giữ nguyên tại chỗ, chưa bọc `archives` (thẻ do engine dựng lại mỗi lần mở).
- Capture chạy ở cổng 8910 (cổng 8909 đang giữ server kiểm tay).

## 4. Lỗi cũ (phân loại §8, không sửa)
- UI/interaction: số mục "1.1" xuất hiện ở hai nơi (Năng lực trong pane 00 và Ba biến); khối Năng lực mang nhãn "01".
- missing/stale: thẻ "Ba biến" ghi "Chưa đọc được số mới nhất trên trang" (2–3/3 thẻ); Comtrade Trung Quốc dừng T12/2024.
- source/quality: công suất nhà máy nhập tay, nhiều số 2012–2018; tuyến ống là sơ đồ minh họa; số km lệch nguồn đã có chú thích.
- scope: giá urê/DAP trong nước chưa có; mã niêm yết header 9 mã.
- legacy commentary: "Hàm ý" trong Ba biến; Đánh giá ngành "Chưa chấm điểm" (analyst).
- Console có sẵn: 404 `journal.json`, `net::ERR_FAILED`, `e.target.closest is not a function` (4 lỗi, giống baseline).

## 5. Lỗi đã fix (chỉ UI)
Không sửa lỗi cũ nào. Lỗi mới do lớp trình bày: không phát sinh lỗi console mới.

## 6. Kết quả test
- `capture.py` after: 149 chart, 250 trạng thái, 13 bảng, 350 dataset sha; ids 179 → 192 (thêm id `sp-*`), routes 16, errors 4 (đồng baseline).
- `compare.py --strict`: **PASS** (missing=0, dataset hash đổi=0, số liệu đổi=0, không lỗi mới).
- `file_hashes.py --owned Phan-bon`: không có nhóm PROTECTED; chỉ 4 file SECTOR (config, css, js, index.html). OUT_OF_SCOPE là file của agent ngành khác.
- `numeric_diff.py Phan-bon`: PASS (số bị xóa = 0).
- Playwright sáng/tối × 1440/390: không tràn ngang (scrollWidth − innerWidth = 0), 7 `.sp-head`, 0.3 dựng, 18 ô số hiện, chỉ lỗi 404 `journal.json`. Selector 0.3 đổi phân khúc/chặng hoạt động; link trong 0.3 và ô số 1.1 mở đúng tab con. Deep-link `?sub=urea|gas|npk#mt2` mở đúng.
- `report()`: `[]` ở sáng-1440, sáng-390, tối-390; tối-1440 từng báo thiếu nút neo `pb-08` (chưa render kịp lúc chụp, thoáng qua).
- **Rủi ro chưa xử lý (nằm ở lớp chung, không sửa được ở ngành)**: `?ov=outlook#mt1` mở pane Triển vọng ở baseline 6/6 lần, nhưng ở bản mới 1/6 lần rơi về "00 Bản đồ ngành". Nghi do `FsCompact.refresh()` được `after()` gọi lại khi có config, chạy đua với `sector-overview.js`. Báo lead.
- NOT_VERIFIED: ảnh sáng/tối đủ mọi pane (chỉ chụp pane 00 và 0.3 ở 390px); Back/forward; export/Phóng to/Ghép của chart.

## 7. Điểm analyst cần duyệt
- Nhãn câu hỏi trong 7 `.sp-head` và 12 câu hỏi chặng 0.3.
- Gán chart cho từng chặng (ví dụ "Sản lượng urê" dùng chung cho urê khí và urê than vì dữ liệu chỉ có tổng).
- Có đảo thứ tự đọc Kết quả → Nguyên nhân → Truyền dẫn ở 02, 04, 05 hay giữ chiều chuỗi.
- Có thêm nhãn nhóm "Nhu cầu / Định giá" ở Toàn ngành không (hiện bỏ vì 02 và 06 gồm nhiều loại chỉ báo).

## 8. Backlog (slot không có dữ liệu, không tạo khung rỗng)
- 0.3 DAP & lân chặng Sản xuất: không có ô số (chỉ có công suất; không có sản lượng phân lân tháng).
- 0.3 NPK chặng Đầu ra/Đầu vào: không có ô số đã hiển thị.
- Lớp luồng 3 lớp cho 0.1 (không có thuộc tính lớp trên node sơ đồ).
- Chính sách, lịch văn bản, mốc dự án/nguồn khí cho Triển vọng 1.2/1.3: chưa có dữ liệu hiện hữu.
- Giá urê/DAP trong nước; công suất vs sản lượng theo cùng phạm vi (0.3 kiểu Điện): chưa có sản lượng theo sản phẩm cùng phạm vi.

## 9. Sửa theo QA độc lập (14/12/2026)
- Major empty-card: đã sửa bằng `sector-present-pb.css`. Kiểm `?ov=outlook#mt1` và `#mt1` mới tải: 0 ô số rỗng đang hiện (trước: 18 ô rỗng). `report()` còn 13 mục `kpi: không thấy ...` là các ô đang ẩn đúng thiết kế, không phải ô rỗng hiển thị.
- Minor flaky-deeplink (lớp chung): không phải phạm vi Phan-bon; QA chạy lại 4/4 đúng; giữ ghi chú cho lead.
- Chạy lại capture after (cổng 8959): 149 chart, 250 trạng thái, 13 bảng, ids 192, errors 4. compare --strict PASS; numeric_diff PASS (số bị xóa = 0). `file_hashes` chỉ liệt kê file Phan-bon thêm/đổi (config, css x3, js, index.html), không nhóm PROTECTED.
