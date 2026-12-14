# Hàng không (`Hang-khong/`) — báo cáo Phase C (14/12/2026, đã sửa theo QA)

Phạm vi: hai tab **Tổng quan ngành** và **Bức tranh ngành**. File đổi: `Hang-khong/index.html` (4 thẻ nạp), thêm `Hang-khong/app/sector-present-config.js` (chỉ selector, nhãn, câu hỏi; không số liệu) và `Hang-khong/app/sector-present-hk.css` (một quy tắc, xem ngoại lệ 1). Hai file `sector-present.css/.js` là bản chép nguyên văn của lớp dùng chung, không sửa. Không sửa dữ liệu, `Dien/`, `data/`, `scripts/`, tab Tài chính / Chu kỳ / Chủ đề nóng / Nhật ký.

Manifest: `sectors/Hang-khong.manifest.json` (185 phần tử, 185 `old_id` duy nhất: 114 giữ tại chỗ, 64 ngoài phạm vi giữ nguyên, 7 mục mới chỉ-tham-chiếu, nay đánh `old_id` riêng "(mới) …"). Snapshot sau: `baseline/after/Hang-khong.json`, `Hang-khong.compare.json`, `Hang-khong.numeric.json`.

## 1. Đã chuyển gì

**Tổng quan · 00 Bản đồ ngành**
- Đầu pane `.sp-head` "00 · Toàn cảnh ngành" + câu hỏi trung tính.
- 0.2: ma trận 7 mô hình kiếm tiền cũ (`#ov-merge-model`) được dời nguyên khối vào mục "0.2 Chuỗi giá trị theo mô hình" (không clone). Phía trên là selector 2 cấp: 6 mô hình (HVN, VJC, ACV, SGN, SCS·NCT, SAS·AST) x chặng; mỗi chặng có ô số chép chữ từ ô số gốc, bản vẽ lại "Cùng số với …" (từ `ChartTypes.model`) và link "Xem ở Bức tranh ngành".
- 0.3: selector "Năng lực & kết quả" (đội tàu bay, khách-km, thị phần, lượt khách qua cảng), cùng cơ chế.
- 0.4: link tới 4.3 Bản đồ cảng hàng không.
- Link "Xem chuỗi giá trị theo mô hình kinh doanh ›" ở mục câu hỏi gốc.

**Tổng quan · 01 Triển vọng**
- Đầu pane; 1.1 hàng 8 ô số chép chữ từ ô số Bức tranh, mỗi ô bấm tới chart nguồn; 1.2 ô số Long Thành + tàu bay + 3 link; 1.3 3 link tới 3 pane Chính sách (chữ là tiêu đề pane gốc, không thêm ngày).
- Pane Triển vọng dựng lười (engine đổ lại khi mở), nên mục 1.2/1.3 chỉ xuất hiện sau khi mở sub-tab này; xem mục 5.

**Bức tranh ngành (01–06)**: mỗi pane có `.sp-head` "NN · vai trò" + câu hỏi trung tính + link ngược "Bản đồ ngành". Thứ tự chart, id, `?sub=` giữ nguyên.

## 2. Chart cũ nằm ở đâu

Cả 113 khóa chart/sơ đồ trong baseline còn nguyên (`chart_missing=0`), cùng route và id. Chuyển chỗ duy nhất: `#ov-merge-model` vào mục 0.2 cùng pane. Chart mới (+24 khóa `mt1|map>sp-stage`) là bản chiếu cùng model của chart Bức tranh, không thay chart gốc. Các tab Tài chính / Chu kỳ / Chủ đề nóng / Nhật ký không đổi.

## 3. Ngoại lệ

1. **Ẩn hàng "Số kỳ" chung ở Tổng quan** (`sector-present-hk.css`, `#pane-mt1 .cl-tools .cl-period {display:none}`). Lý do: các bản vẽ lại ở 0.2 mang bộ chọn số kỳ riêng, khiến `compact-layout.js` hiện thêm hàng "Số kỳ" cho cả tab Tổng quan, vốn gốc không có. Hàng này lưu lựa chọn vào `sessionStorage` và áp cho MỌI chart, kể cả Bức tranh ngành. Bấm "3" ở Tổng quan rồi mở Bức tranh thì chart Bức tranh bị cắt còn 3 kỳ và ô tóm tắt `.tr-recap` (tính từ chart đang hiển thị) đổi từ "−3,3% so cùng kỳ" sang "−10,9% so kỳ trước". Ẩn hàng chung này đưa Tổng quan về đúng như bản gốc (không có hàng này); bộ chọn số kỳ riêng của từng chart vẫn dùng được; hàng "Số kỳ" ở Bức tranh ngành không đổi. Đề nghị lead xem lại: nên sửa ở `compact-layout.js` (không áp lựa chọn của tab này sang tab khác), không thuộc phạm vi ngành.
2. Mô hình "Suất ăn hàng không (NCS · MAS)" không có chart nên không có segment trong selector 0.2 (thanh còn 6 mô hình). Nội dung và ghi chú của mô hình vẫn hiển thị ở ma trận `#ov-merge-model` (đã kiểm: chứa "Suất ăn"). Không tạo chart rỗng.
3. Đoạn "Hàm ý / Kiểm tiếp" ở Triển vọng 1.1 giữ nguyên tại chỗ (đã kiểm: còn trong `#mt1-ov-outlook`), chưa chuyển vào khối "Nhận định lưu trữ" vì đó là nhận định của chuyên viên gốc, cần người duyệt quyết định.

## 4. Lỗi cũ (phân loại master §8; không sửa)

| Nhóm | Phát hiện |
|---|---|
| UI/interaction | `pageerror` có sẵn từ baseline; 404 `journal.json` khi chạy cục bộ (4 lỗi console y hệt baseline, chỉ khác tham số `?t=`) |
| metadata/definition | Chart `#0..#n` dạng sparkline không tiêu đề (ever_visible=false); tiêu đề thiếu ở một số chart |
| missing/stale | Mô hình suất ăn hàng không không có chart; chưa có timeline ngày cho Lịch văn bản |
| source/quality | Cảnh báo phạm vi/đơn vị của nguồn gốc giữ nguyên |
| scope | Phân khúc dịch vụ hàng không gom theo khối cũ, chưa coverage theo DN |
| legacy commentary | "Hàm ý / Kiểm tiếp" ở 1.1 và `#sectorAssessment` (chưa chấm điểm) giữ nguyên |

## 5. Lỗi đã fix

- QA major `numbers_lost` (mt2 `+3,3%`, `-3,3%` 1→0): nguyên nhân tìm ra và xử lý ở ngoại lệ 1. Không phải mất số liệu: trạng thái mặc định trước/sau đều có đủ −3,3% và +3,3% ở ô tóm tắt. Capture cũ đi vào hàng "Số kỳ" mới của Tổng quan nên để lại "Số kỳ = 3" khi mở Bức tranh.
- `SectorPresent.report()` ngay sau khi tải báo "chưa thấy `#mt1-ov-outlook .ov-ol-wrap` / `#sp-hk-12`" vì pane Triển vọng dựng lười. Đã kiểm: sau khi mở sub-tab Triển vọng, `report()` = `[]` ở 1440px và 390px, `#sp-hk-12` có mặt. Chỉ là thông báo chưa đến lượt dựng, không phải lỗi.

## 6. Kết quả kiểm thử

- `capture.py` after chạy lại 2 lần độc lập, `compare.py` và `compare.py --strict`: **PASS** cả hai. Chart 113 → 137 (+24 chỉ thêm), `chart_missing=0`, dataset sha 328 → 328, bảng 33 → 33, id 317 → 351 (chỉ thêm), `numbers_lost=0`, lỗi console 4 = baseline.
- `numeric_diff.py Hang-khong`: **PASS**, 0 số bị xóa (config thêm 10 số, JS dùng chung 56).
- `file_hashes.py --check … --owned Hang-khong`: chỉ có 5 file dự kiến (config, hk.css, hai file lớp dùng chung, index.html). Dòng FAIL tổng là do ngành khác ở worktree chung.
- Playwright 1440px và 390px: tràn ngang = 0; hàng "Số kỳ" ở Tổng quan `display:none`; sau khi mở Triển vọng `report()` rỗng.

NOT_VERIFIED: chế độ tối, Back/Forward, xuất ảnh/Phóng to/Ghép/Chia sẻ, Bảng/Tùy chỉnh/legend của bản vẽ lại ở 0.2 chưa thử từng nút; ảnh chụp chưa soát từng ảnh.

## 7. Điểm chuyên viên cần duyệt

1. Nhãn 6 mô hình ở 0.2 và việc gom mã (suy từ ma trận cũ).
2. Câu hỏi mới ở đầu pane và tiêu đề mục (dạng câu hỏi trung tính).
3. Chọn 8 biến ở 1.1.
4. Nhóm chính sách ở 1.3: chỉ là link, chưa có ngày/hiệu lực.
5. Có chuyển "Hàm ý / Kiểm tiếp" vào "Nhận định lưu trữ" không.
6. Có giữ ẩn hàng "Số kỳ" chung ở Tổng quan không.

## 8. Backlog

- 0.2: mô hình suất ăn (NCS · MAS) chưa có chart, chưa có segment (segment 0.2 còn thiếu).
- 1.3: timeline ngày ban hành/hiệu lực.
- Sửa `compact-layout.js` để lựa chọn "Số kỳ" không rò sang tab khác (lead).
