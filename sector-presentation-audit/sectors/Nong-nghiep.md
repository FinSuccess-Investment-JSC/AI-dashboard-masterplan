# Nông nghiệp · Tổng quan ngành và Bức tranh ngành (Phase C, 14/12/2026)

Phạm vi sửa: `Nong-nghiep/index.html` (4 thẻ nạp), `Nong-nghiep/app/sector-present-config.js` (mới, chỉ selector/nhãn/câu hỏi/link, không số liệu), `Nong-nghiep/app/nn-present.js` (mới, đánh số lại và sắp thứ tự khối Triển vọng, xếp đầu pane). Bản chép `sector-present.css/.js` đã có sẵn, không sửa. Không đụng `agri.js`, dữ liệu, `Dien/`, các tab Tài chính, Chu kỳ, Chủ đề nóng, Nhật ký.

Manifest: `sectors/Nong-nghiep.manifest.json` (109 phần tử; trường chuẩn master §6, thêm `baseline_chart_keys`). Mọi 157 khóa chart baseline của 2 tab đều có ánh xạ.

## 1. Đã chuyển gì
Trang gốc đã có khung kiểu Điện (ov-sec 0.x, pp-panel 1.1…, pp-stage, tr-recap). Vì vậy chỉ bổ sung phần còn thiếu, không dựng lại.

Tổng quan
- Đầu pane `.sp-head` cho 00 và 01: "NN · vai trò" + câu hỏi trung tính.
- Giữ nguyên 0.1 (chuỗi giá trị 9 nông sản, 3 chế độ Tổng quan/Theo doanh nghiệp/Theo biến số, mã niêm yết), 0.2 (nn-03), 0.3 (6 thẻ ngành con) và công tắc Phạm vi. Công tắc và 3 chế độ chính là selector 2 cấp sẵn có, nên không dựng thêm selector (tránh nhân bản).
- Link "Xem ở Bức tranh ngành ›" dưới 0.1 (tới 02/03/04/05 và Tài chính › Doanh nghiệp niêm yết) và dưới 0.2.
- Thêm 0.4 "Cơ cấu & kết quả sản xuất" (5 ô số chép chữ + 7 link tới nn-20/21/22/11/14/44/52) và 0.5 "Vùng & doanh nghiệp theo cây" (link tới bảng tỉnh nn-25, 0.1, Tài chính).
- Triển vọng: Đánh giá ngành giữ nguyên ở đầu. 1.1 Các biến cần theo dõi (3 ô số chép chữ từ dải ô số + 4 link chart), 1.2 Những thay đổi phía trước (4 link: cân đối gạo 2026/27 dự báo, cà phê PSD, phân rã lúa, EUDR). 2.2 Lịch dữ liệu đổi nhãn thành 1.3; 2.1 Giả thuyết đổi thành 1.4 và bọc "Nhận định lưu trữ · 30/11/2026" (nguyên văn, mở sẵn như gốc).

Bức tranh ngành
- Đầu pane `.sp-head` cho 7 sub-tab + link ngược "Bản đồ ngành".
- Pane 01: link tới Chu kỳ ngành và Tài chính ngành (chỉ link).
- Thứ tự pane và chart đã khớp blueprint §7.04 (Kết quả → nguyên nhân → truyền dẫn; 03 đầu vào → benchmark → gạo; 04 lượng/giá → cầu nối → thị trường → nhập đầu vào). Không đổi thứ tự, không đổi số mục 1.1…7.x.

## 2. Chart cũ nằm đâu
Tất cả giữ tại vị trí cũ (PRESERVED_IN_PLACE). Không dời, không nhân bản chart. Tổng quan tham chiếu chart bằng link (`?sub=…#mt2` + `#nn-xx`), vì `chart-types.js` của ngành không có `ChartTypes.model` nên không vẽ lại được (twin). 4 khối mới 0.4/0.5/1.1/1.2 là NEW_REFERENCE (không có chart).

## 3. Ngoại lệ so với master
- Phụ đề sub-tab không thêm: `fs-compact` (01/12) đã ẩn `small` ở hàng tab; giữ quyết định người dùng.
- Nhãn nhóm `sp-grp` không thêm: `.pp-stage` gốc đã làm vai trò này (Cơ cấu/Mặt hàng/Sản xuất/Chi phí…).
- 0.1–0.3 gốc giữ số cũ (0.3 là "ngành con"); khối mới đánh tiếp 0.4, 0.5. Không có 0.4 kiểu bản đồ (không có tọa độ). Bảng tỉnh nn-25 làm lối vào thay.
- Chuỗi giá trị: không chia selector phân khúc thứ hai; 9 cây × 4 công đoạn giữ trong widget gốc.
- `pp-kpis` Bức tranh vẫn ẩn (index.html, có chủ đích); không bật lại.
- Ô số Triển vọng chỉ chép từ dải ô số Tổng quan vì các pane Bức tranh khác chỉ dựng khi mở (`showPic`); ô tự ẩn nếu hết node (phạm vi Nông–lâm–thủy sản, hoặc mở thẳng `?sub=<khác>`). `SectorPresent.report()` = `[]` ở lần mở mặc định; khi mở thẳng `?sub=trade/prod/policy#mt2` báo 5 ô 0.4 chưa có nguồn (hành vi dự kiến, không tạo ô rỗng).
- Khối Đánh giá ngành và 3 thẻ luận điểm AI nằm trong `#sectorAssessment` (analyst quản lý): không tách sang lưu trữ.

## 4. Lỗi cũ phát hiện (không sửa dữ liệu)
- UI/interaction: `pageerror e.target.closest is not a function` và 404 `journal.json` (có sẵn baseline). Click link `?…` bị hai handler (agri.js và sector-present) cùng xử lý, kết quả vẫn đúng (đã thử).
- metadata/definition: số mục Triển vọng gốc là 2.1/2.2 (lẽ ra 1.x); đã đổi nhãn UI. 0.1 mô tả "Ngành trồng trọt" nhưng phạm vi công tắc có Nông–lâm–thủy sản (chỉ có chuỗi cho trồng trọt).
- missing/stale: 5 chart Chart.js không có id (pane price #0–#3, trade #0): ánh xạ thẻ cụ thể NOT_VERIFIED (compare xác nhận còn nguyên). 5.5 chỉ một kỳ FAO.
- source/quality: 2.5 chỉ Đắk Lắk có số, 5/6 tỉnh "chưa có số"; một số ô tỷ trọng "—".
- scope: nhiều nông sản (cà phê, điều, tiêu, sắn, chè) chưa có mã niêm yết thuần ngành; LTG "hủy ĐKGD"; Cao su/Đường/Chăn nuôi/Phân bón/Sữa là ngành con riêng.
- legacy commentary: bảng 2.1 và 3 luận điểm do AI dựng 30/11/2026, chưa phải quan điểm analyst.

## 5. Lỗi đã fix (chỉ UI)
Không có lỗi cũ nào cần fix. Trong lúc làm: sửa thứ tự đầu pane Triển vọng (đầu pane bị đứng dưới khối Đánh giá do `sector-assessment.js` chèn sau) bằng `nn-present.js`; sửa selector archive không còn khớp sau khi bọc.

## 6. Kết quả kiểm
Capture after (port 8904) → `baseline/after/Nong-nghiep.json`, ảnh `shots/after/Nong-nghiep/`; ảnh dev 1440/390, sáng/tối `shots/after/Nong-nghiep-dev/`.
- compare.py: PASS. chart 157 → 157, bảng 25 → 25, dataset sha 581 → 581; chart_missing = 0, dataset_hash_missing = 0, route/sub/id/href missing = 0, new_errors = 0. Cảnh báo duy nhất: `numbers_lost_minor` '2.1', '2.2' (đổi nhãn số mục thành 1.4/1.3).
- numeric_diff: PASS, 0 số bị xóa (số thêm chỉ trong file cấu hình mới: mã chart `nn-xx`, số mục).
- file_hashes: không có PROTECTED; FAIL tổng chỉ do `OUT_OF_SCOPE` của các agent ngành khác (Det-may, Van-tai-bien, … ). Nong-nghiep chỉ đổi file được giao.
- Tương tác: sáng/tối × 1440/390 không tràn ngang (scrollWidth − innerWidth = 0), `report()` = `[]`, không lỗi console mới. Deep-link `?sub=trade#mt2`, `?sub=prod#mt2`, `?sub=policy&policy=market#mt2`, `?ov=outlook#mt1`, `?sub=listed#mt14` mở đúng pane. Link Triển vọng → nn-41 / EUDR ap-m-3-1 / nn-50 mở đúng tab con, cuộn tới thẻ.
- NOT_VERIFIED: back/forward sau link, export/Phóng to/Ghép trên chart (không đổi), kiểm bằng mắt từng ảnh 390px tối, Guest/Analyst.

## 7. Điểm analyst cần duyệt
- Câu hỏi trung tính ở 9 đầu pane và 0.4/0.5/1.1/1.2; chọn 3 ô số ở 1.1 và danh sách link 1.1/1.2.
- Đổi nhãn 2.1/2.2 → 1.4/1.3 và đưa bảng giả thuyết AI vào "Nhận định lưu trữ · 30/11/2026".
- Khối Đánh giá ngành còn "Minh họa · Chưa chấm điểm"; 3 luận điểm AI vẫn nằm trong khối này.

## 8. Backlog (slot không có dữ liệu, không tạo khung rỗng)
- Bộ lớp luồng 3 tầng cho 0.1 (widget AgriChain không có thuộc tính lớp theo node).
- Chart "so cơ cấu diện tích/sản lượng theo vùng" ở 0.4 bản đồ: không có tọa độ/bản đồ; chỉ có bảng tỉnh (1/6 tỉnh có số).
- Twin chart trong Tổng quan: cần `ChartTypes.model` (chưa có ở ngành này).
- Lịch mốc vụ mùa/Gantt: không có dữ liệu riêng (chỉ lịch công bố 1.3 và tiến độ vụ trong bảng 2.4).
- Ô số Triển vọng cho cà phê/gạo giá/tồn kho (nguồn ở pane lazy): cần engine dựng sớm, ngoài phạm vi UI.

## 9. Sửa sau QA độc lập (14/12/2026)
- `sector-present-config.js`: ô 'GTTT NLTS 2025' đổi href `?sub=all#mt2` thành `?ov=map#mt1` (target `#nn-03` nằm ở Tổng quan); ô 'Giá NNVL sản phẩm NLTS 9T/2026' đổi `?sub=price#mt2` thành `?sub=all#mt2` (target `#nn-15` nằm ở pane 01). Đo lại bằng Playwright: nn-03 width 1114, nn-15 width 1114 (trước: 0 / null).
- Minor cuộn lệch tới nn-44/nn-43 (pane trade): chưa xác minh, nghi hành vi cuộn cũ khi chart dựng muộn; không sửa.
- Chạy lại capture after (port 8954), compare PASS (157/157 chart, 25/25 bảng, 581/581 dataset, chỉ cảnh báo minor 2.1/2.2), numeric_diff PASS (0 số bị xóa), file_hashes: chỉ file được giao thay đổi.
