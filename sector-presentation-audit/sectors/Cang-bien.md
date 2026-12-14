# Cảng & kho bãi (`Cang-bien/`) — báo cáo Phase C (14/12/2026)

Phạm vi: hai tab **Tổng quan ngành** và **Bức tranh ngành**. File sửa: `Cang-bien/index.html` (3 thẻ nạp), thêm `Cang-bien/app/sector-present-config.js` (chỉ selector, nhãn, câu hỏi). Không sửa dữ liệu, `sector-present.*`, `Dien/`, `data/`, `scripts/`, các tab Tài chính / Chu kỳ / Chủ đề nóng / Nhật ký.

Manifest: `sectors/Cang-bien.manifest.json` (125 phần tử: 47 chart, 28 bảng, 37 module/mục, 13 ô số). Ảnh sau: `shots/after/Cang-bien/`. Snapshot sau: `baseline/after/Cang-bien.json`, `Cang-bien.compare.json`.

## 1. Đã chuyển gì

Trang Cảng đã có sẵn khung câu hỏi đánh số (1.1…), mốc chặng (ĐẦU VÀO/…), sub-tab `01…06`; lớp mới chỉ bổ sung phần còn thiếu theo master §4–§6.

**Tổng quan · 00 Bản đồ ngành**
- Đầu pane `.sp-head`: "00 · Toàn cảnh ngành" + câu hỏi trung tính.
- 0.1: ba sơ đồ (chuỗi giá trị logistics, mạng tuyến, vận hành container; nút Xuất/Nhập) giữ nguyên tại chỗ với nhãn "0.1" gốc. Thêm mục liên kết "Từ sơ đồ 0.1 tới chart" (6 link tới chart thật ở Bức tranh: XNK, hàng qua cảng, giá sàn, cước container, kho bãi/thủy nội địa, khung giá và phí cảng).
- 0.2 (mới): selector 2 cấp. 5 phân khúc lấy từ khối "Doanh nghiệp kiếm tiền như thế nào?" cũ: Cảng container nước sâu (GMD PHP SGP), Cảng hạ lưu/địa phương (VSC DVP CDN PDN), Vận tải biển container (HAH), Dịch vụ hàng không (SCS SGN), Kho bãi & logistics (TCL STG). Chặng: nhu cầu → khai thác → đầu ra → định giá → cạnh tranh. Mỗi chặng có ô số chép chữ từ Bức tranh, bản vẽ lại cùng model ("Cùng số với …") và link "Xem ở Bức tranh ngành". Chip mã là nhãn, chưa có link vì chip gốc trong khối cũ không có href.
- 0.3 (mới): mục liên kết "Năng lực và kết quả khai thác": công suất thiết kế vs sản lượng theo cảng, quy theo tỷ lệ sở hữu, công suất sử dụng từng bến, thị phần tàu mẹ. Không tạo chỉ tiêu mới.
- 0.4: toàn bộ `#ov-merge-cluster` (5 cụm cảng, bản đồ luồng, 7 cách tô màu, lọc DN/loại hàng/kỳ/trạng thái, bảng chi tiết, mục 1.1–1.5 cũ) được dời nguyên khối vào mục "0.4 Bản đồ cụm cảng và tài sản". Không clone.

**Tổng quan · 01 Triển vọng**
- Đầu pane "01 · Triển vọng". Khối Đánh giá ngành (`#sectorAssessment`, chưa chấm điểm) giữ nguyên, không điền.
- 1.1 Biến cần theo dõi: 6 ô số chép chữ từ Bức tranh (XNK, tàu container cập cảng, giá dịch vụ bốc xếp, WCI, công suất container mới 2025–2030, chưa khai thác từ 2027), mỗi ô bấm tới chart nguồn.
- 1.2 Những thay đổi phía trước: bảng cung–cầu hai cụm (`#cg-ov-sd`, dời không clone) + link tới công suất mới theo năm (có đường giả định nhu cầu, nhãn giả định giữ nguyên ở chart gốc), công suất mới và vốn đầu tư ở mục 05.
- 1.3 Lịch văn bản: 5 link tới 5 module chính sách (`#cgp-m-1-1 … #cgp-m-2-2`), chữ là đúng tiêu đề module gốc. Không có ngày mới được thêm.
- "Nhận định lưu trữ · 09/10/2026": thẻ "Ngành cảng đang ở đâu trong chu kỳ?" (3 thẻ Phân tích AI, nguyên văn, mở sẵn).

**Bức tranh ngành (01–06)**
- Mỗi pane có `.sp-head` "NN · vai trò" + câu hỏi trung tính + link ngược "Bản đồ ngành". Số thứ tự sub-tab, id, `?sub=` giữ nguyên.
- Giữ nguyên toàn bộ nhóm câu hỏi 1.x–5.x, nhãn chặng sẵn có, thứ tự chart, module HAH (đội tàu, Gantt bàn giao, giá thuê, lịch tái ký) trong 03, dữ liệu cảng vụ và ma trận coverage trong 01.
- Không thêm nhãn nhóm `.sp-grp`: các mốc `pp-stage` sẵn có đã mang vai trò ĐẦU VÀO/NHU CẦU/…; thêm sẽ lặp.
- Không đổi thứ tự chart sang "Kết quả → Nguyên nhân → Kênh truyền dẫn": Cảng đã sắp theo cầu → khai thác → đầu ra, di chuyển node sẽ làm hỏng lưới của `compact-layout`. Ghi là ngoại lệ.

## 2. Chart cũ nằm ở đâu

Tất cả 47 chart/sơ đồ của hai tab nằm đúng route và id cũ (xem manifest). Chuyển chỗ duy nhất: `#cg-ov-sd` (2.2 → mục 1.2 cùng pane `?sub=outlook#mt1`), `#ov-merge-cluster` (vào mục 0.4 cùng pane), `#cg-ov-cycle` (vào khối lưu trữ cùng pane). Bản vẽ lại ở 0.2 là bản chiếu cùng model, không thay chart gốc. Khối "Nội dung khác của bố cục cũ" (`mt1-sub-0..4`) và pane `supply-*` đang ẩn có chủ đích, giữ nguyên, không bật.

## 3. Ngoại lệ

1. Ngoại lệ trình bày nằm trong `sector-present-config.js`: hàm `fixHeads()` đưa `.sp-head` về ngay sau `.pp-head`. Lý do: `sector-assessment.js` chèn `#sectorAssessment` sau `.pp-head` sau khi lớp dựng đầu pane, làm đầu pane Triển vọng rơi xuống dưới các mục. Đề nghị lead đưa việc này vào `sector-present.js` (`orderHeads`) rồi bỏ hàm trong config.
2. Số thứ tự cũ trong 0.4 (1.1–1.5) trùng kiểu với 1.1–1.3 của Triển vọng. Số này sinh từ engine dùng chung (`sector-overview.js`/`port-anatomy.js`), không thuộc phạm vi sở hữu nên không đổi. Pane header cũ của Triển vọng vẫn ghi "02" trong khi sub-tab là "01" (lỗi đánh số cũ).
3. Lùi lịch sử: Back không quay lại tab trước vì trang dùng `replaceState` cho mọi chuyển tab, kể cả bấm tab gốc (đo bằng `history.length`). Ngang với baseline, không do refactor.
4. Phân khúc hàng rời/lỏng/tổng hợp trong blueprint 0.2: không có chart/nội dung riêng, không tạo.

## 4. Lỗi cũ (phân loại master §8; không sửa)

| Nhóm | Phát hiện |
|---|---|
| UI/interaction | `pageerror: e.target.closest is not a function` (có sẵn từ baseline); 404 `journal.json` khi chạy cục bộ; số thứ tự mục 1.1–1.5 trong 0.4 trùng kiểu số Triển vọng; pane header "02 Triển vọng" lệch sub-tab "01"; bảng 1.2 tràn ngang trong thẻ ở 390px (cuộn trong thẻ, không tràn trang) |
| metadata/definition | Chart `#0..#2` ở volume/tariff/freight/logistics là sparkline không tiêu đề (ever_visible=false); tiêu đề thiếu ở một số chart (ghi trong master §8 cho Cảng) |
| missing/stale | Chưa có chart hàng rời/lỏng; giá kho bãi không có chuỗi riêng ngoài PPI; chưa có timeline ngày cho Lịch văn bản (chỉ tiêu đề module) |
| source/quality | Dữ liệu cảng vụ: chỉ tiêu/đơn vị chưa xác minh, phạm vi mẫu khác nhau (cảnh báo gốc giữ nguyên); đường giả định nhu cầu là giả định |
| scope | HAH là exposure liên ngành nằm trong 03; DN trong 0.2 gom theo khối cũ, chưa có coverage theo DN |
| legacy commentary | "Phân tích AI ngày 09/10/2026" (3 thẻ) đã tách thành Nhận định lưu trữ; khối `#sectorAssessment` vẫn chưa chấm điểm |

## 5. Lỗi đã fix (chỉ UI)

- Đầu pane Triển vọng bị đẩy xuống dưới (xem ngoại lệ 1).
- Không có lỗi UI cũ nào được sửa ngoài lớp mới.

## 6. Kết quả kiểm thử

- `compare.py` (cả `--strict`): **PASS**. Chart 134 → 151 (thêm 15 bản vẽ lại ở 0.2 do lớp tạo ra khi bấm chặng), `chart_missing=0`, `dataset_hash_missing=0`, dataset sha 394 → 412 (chỉ thêm), bảng 42 → 42, id 351 → 369, route/sub không mất, `numbers_lost=0`, lỗi console y hệt baseline (4). 3 chart được ánh xạ lại theo sha (`mt1|map|chartjs|#0..#2` → `#9..#11`: chỉ đổi thứ tự).
- `file_hashes.py --owned Cang-bien`: không có file PROTECTED đổi; thư mục Cang-bien chỉ có 4 file (3 file lớp + config, và `index.html`). Dòng FAIL tổng của lệnh là do ngành khác ở worktree chung (OUT_OF_SCOPE).
- `numeric_diff.py Cang-bien`: **PASS**, 0 số bị xóa.
- Playwright, 8 lượt (sáng/tối × 1440/390): `SectorPresent.report()` = `[]`; tràn ngang 390px = 0 (bản đồ, sau đổi chặng, Triển vọng); đổi phân khúc/chặng 0.2 vẽ canvas; ô số 1.1 mở đúng `?sub=volume#mt2` và nháy `#cg-q-trade`; thứ tự đầu pane đúng (`pp-head, sp-head, sa`).
- Deep-link cũ mở đúng: `?sub=volume|tariff|freight|logistics|projects|policy#mt2`, `?sub=plan|price#mt2` (vào Chính sách), `?sub=map|outlook#mt1`, `?sub=cluster#mt1` (về map), `?cum=caimep&sub=map#mt1`, `?sub=companies#mt14`, `?cy=all#mt15`.
- Khoảng trống lớn trong ảnh 390px tối ở sơ đồ 0.1 đo ra giống baseline (cùng chiều cao 2947px), nên không do refactor.

NOT_VERIFIED: Back/Forward (trang dùng `replaceState`); xuất ảnh/Phóng to/Ghép/Chia sẻ, Bảng/Tùy chỉnh và legend của bản vẽ lại ở 0.2 chưa thử từng nút; tổ hợp nhiều bộ lọc cùng lúc; chế độ Analyst. Ảnh đã chụp bằng `capture.py` (1440px) và `v_*` (nháp) nhưng chưa soát từng ảnh sau.

## 7. Điểm analyst cần duyệt

1. Nhãn 5 phân khúc ở 0.2 và việc gom mã (suy từ khối "Doanh nghiệp kiếm tiền" cũ).
2. Câu hỏi mới ở đầu pane và tiêu đề mục 0.x/1.x (đều dạng câu hỏi trung tính).
3. Chọn 6 biến ở 1.1 (không ép đúng ba).
4. Nhóm chính sách ở 1.3: chỉ là link, chưa có ngày/hiệu lực.
5. `#sectorAssessment` chưa chấm điểm, không đụng.

## 8. Backlog (slot không có dữ liệu)

- 0.2: hàng rời/lỏng/tổng hợp; chip mã chưa có link trang doanh nghiệp.
- 0.1: bộ chọn lớp luồng (vật lý/thương mại/quy định) chưa có vì sơ đồ không có thuộc tính lớp theo node.
- 0.3: so sánh công suất vs TEU thực tế đã tách ở cluster, chưa có biểu đồ tổng hợp mới (không tự ghép).
- 1.3: timeline ngày hiệu lực/ban hành (cần dữ liệu ngày từ `port-policy.js`).
- Ô "khai thác thêm" dạng `Chu kỳ ngành` link: chưa gắn vì chưa có node đích ổn định.
- Thứ tự "Kết quả → Nguyên nhân → Kênh truyền dẫn" trong từng pane Bức tranh: cần chủ sở hữu `compact-layout` xem xét.
