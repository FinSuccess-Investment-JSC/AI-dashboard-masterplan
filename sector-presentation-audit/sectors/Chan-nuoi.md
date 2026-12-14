# Chăn nuôi · Phase C (Tổng quan ngành + Bức tranh ngành)

Trạng thái 14/12/2026. Worktree `wt-sector-present`, nhánh `sector-presentation-16`. Chỉ trình bày: không đổi dữ liệu, công thức, nguồn, kỳ, default.

## 1. File đã đổi
- `Chan-nuoi/index.html`: thêm 3 thẻ nạp (`sector-present.css`, `sector-present-config.js`, `sector-present.js`). Không đổi gì khác.
- `Chan-nuoi/app/sector-present-config.js` (mới): chỉ selector, nhãn, câu hỏi, link. Không có số liệu.
- `Chan-nuoi/app/sector-present.{css,js}`: bản chép của lead, không sửa.

## 2. Đã chuyển gì
**Tổng quan ngành**
- 00 Bản đồ ngành: đầu pane "00 · Bản đồ ngành" + câu hỏi trung tính. 0.1 giữ nguyên sơ đồ và ma trận footprint (cn-01), thêm hàng link từ từng khâu tới chart Bức tranh (đầu vào → 1.1, thức ăn → 1.5, chăn nuôi → 2.1, heo hơi → 2.4, thịt nhập khẩu → 2.9).
- 0.2 (mới): selector 2 cấp. Phân khúc Thức ăn chăn nuôi (6 chặng) / Chăn nuôi heo (6 chặng) / Chế biến & tiêu thụ (3 chặng). Mỗi chặng có câu hỏi gốc của chart và link tới chart gốc. Chip mã DBC BAF HPA HAG MML lấy đúng theo chip trong sơ đồ 0.1. Nhãn phân khúc lấy từ mô tả pane và nhãn sơ đồ. Thêm link sang Tài chính ngành và Chu kỳ ngành.
- Khối "Mô hình kinh doanh" (cn-05) giữ vị trí cũ, đứng sau 0.2.
- 01 Triển vọng: giữ khối Đánh giá ngành (không điền) và 1.1 của engine (ba biến). Thêm link từ từng biến tới chart nguồn (#rf-q-long, #rf-q-out, #rf-q-input, #rf-q-feed, #rf-q-herd). Ba đoạn "Hàm ý" (viết tay trong `outlook-config.js`, 30/11/2026) đưa vào "Nhận định lưu trữ · 30/11/2026", chữ nguyên văn, mở sẵn như cũ.
- 1.2 Những thay đổi phía trước và 1.3 Lịch văn bản và sự kiện (mới): chỉ link tới thẻ chính sách và USDA PSD "Gồm dự báo" đã có. Không tạo dữ liệu forward.

**Bức tranh ngành**
- Đầu pane NN · vai trò + câu hỏi trung tính cho 01, 02, 03, kèm link ngược Bản đồ ngành (`?sub=map#mt1`).
- Nhãn nhóm driver "Định giá" (trước 2.4) và "Cạnh tranh" (trước 2.9) trong pane Chăn nuôi heo. Thứ tự chart không đổi.
- Chart, số câu hỏi 1.1–1.6 / 2.1–2.10, khâu Đầu vào/Sản xuất/Đầu ra, Chính sách 3 nhóm: giữ nguyên.

## 3. Chart cũ nằm đâu
Không dời chart nào. 105 instance chart của trang (before) = 105 (after), thiếu 0. Phạm vi hai tab: 41 instance (Tổng quan 2, Bức tranh 39). Chi tiết từng khối ở `Chan-nuoi.manifest.json` (43 dòng).

## 4. Ngoại lệ và quyết định
1. **Không vẽ lại chart (twin) ở Tổng quan.** Đã thử twin ở 0.2: bản vẽ lại kéo theo thanh Số kỳ dùng chung và đổi trạng thái Số kỳ của Bức tranh (capture ghi 5 token số mất ở mt2, do thanh Số kỳ ở Tổng quan bị bấm rồi giữ giá trị). Bỏ twin, chỉ dùng link, compare về PASS. Đây là chỗ lead nên xem lại thiết kế twin: Số kỳ là trạng thái toàn trang.
2. **Chưa có pane "01 Toàn ngành" ở Bức tranh.** Lớp chung không tạo được pane/sub-tab mới, còn thêm vào `PKG.tree` (livestock-config.js) là đụng binding. Tổng quan 0.2 đóng vai điểm vào. Blocker cho lead.
3. **0.3 và 0.4 không có module riêng.** 0.3 (tổng đàn, xuất chuồng, thức ăn, nhập khẩu, gia cầm) nằm trong các chặng 0.2. 0.4 là ma trận footprint trong thẻ cn-01.
4. **Thứ tự đọc Kết quả → Nguyên nhân → Truyền dẫn** chưa áp dụng cho Bức tranh vì lớp chung không đổi thứ tự pp-q. Giữ thứ tự chuỗi Đầu vào → Sản xuất → Đầu ra.
5. **Lớp luồng 0.1** (kiểu Điện): không làm, sơ đồ không có lớp. Chip trong sơ đồ là nút ghim/làm nổi, không phải link trang cổ phiếu.
6. **KPI đầu pane Bức tranh** đang bị ẩn có chủ đích trong index.html: không bật, không sao chép giá trị.
7. Nội dung ẩn `details.of-rest` (cn-52 mốc chính sách và dịch bệnh, cn-03 P/E, fsv-heat, supply-*) giữ nguyên, không bật.

## 5. Lỗi cũ (phân loại §8)
- UI/interaction: số "1.1" của khối Mô hình kinh doanh (engine) trùng "1.1" Triển vọng; thanh `sector-overview.js` dùng chung nên không sửa. Pageerror `e.target.closest is not a function` có sẵn ở baseline. 404 `journal.json` có sẵn.
- Metadata/definition: MD snapshot ghi 3 thẻ mô hình kinh doanh, trang thực tế có 5; MD ghi dải đầu pane, trang hiện có thêm Bản tin dữ liệu. Giữ hiện trạng mới.
- Missing/stale: `#rf-sources` (cn-90) không hiển thị (lỗi cũ đã ghi ở BO-CUC). Nhập khẩu thịt heo chỉ đến 8T/2026. Giá ba miền chỉ ~38 ngày. Backlog dữ liệu: xem BO-CUC-BUC-TRANH-NGANH.md §4 (giá giống, đàn nái, giá cám, tỷ lệ heo/cám, HS 0203 theo tháng, tổng đàn gia cầm theo tháng, KPI vận hành doanh nghiệp).
- Source/quality: giá ngày Báo Hà Tĩnh không nối với chuỗi tháng WiData (giữ nhãn gốc).
- Scope: ticker/footprint 5 mã; ô Chưa xác minh giữ nguyên.
- Legacy commentary: "Hàm ý" 30/11/2026 (đã tách thành Nhận định lưu trữ).

## 6. Lỗi đã fix (chỉ UI)
Không có lỗi cũ nào được sửa. Lỗi tự gây trong lúc làm đã sửa: (a) link chính sách nối sai (`#mt2&policy=…` do ghép sau hash) → dùng `?sub=policy&policy=<nhóm>#mt2`; (b) link tới pane chính sách lồng không mở được → trỏ vào `.sp-layout` bên trong pane; (c) link Tài chính/Chu kỳ không chuyển tab → `?sub=dn#mt14`, `?cy=all#mt15`.

## 7. Kết quả test
- `capture.py` after → `baseline/after/Chan-nuoi.json`; ảnh `shots/after/Chan-nuoi/`.
- `compare.py` (cả `--strict`): RESULT PASS. charts 105 → 105, tables 34 → 34, datasets 408 → 408, missing 0, hash dataset đổi 0, route/sub mất 0, id mất 0. Số lỗi console như baseline (4, chỉ khác dấu thời gian URL journal.json).
- `numeric_diff.py Chan-nuoi`: PASS, literal số bị xóa 0 (file config mới chỉ thêm số thứ tự mục và số chart "1.1…2.10" trong nhãn).
- `file_hashes.py --owned Chan-nuoi`: chỉ `index.html` đổi + 3 file thêm trong Chan-nuoi (phần FAIL chung do ngành khác đang sửa song song, ngoài phạm vi).
- `SectorPresent.report()` = `[]` sau khi mở Triển vọng (trước khi mở, 10 thao tác chờ vì engine dựng Triển vọng lúc mở).
- Deep-link: `?sub=heo|feed|policy#mt2`, `?sub=policy&policy=meat#mt2`, `?section=asf`, `#rf-q-pe` (→ Tài chính), `?sub=map#mt1`, `?ov=outlook#mt1` mở đúng. 12/12 link ở Triển vọng và 27 link ở 0.2/0.1 mở đúng pane đích; Back về lại Tổng quan.
- Tràn ngang: 0px ở 1440 và 390, sáng và tối (5 trạng thái × 4 lượt). Đã xem ảnh 1440 sáng (Tổng quan) và 390 tối.

NOT_VERIFIED: chế độ Guest/Analyst (`?edit=1`); trình duyệt thật (chỉ Chromium headless); kiểm mắt toàn bộ ảnh tối 1440 và sáng 390 (chỉ đo tràn ngang, xem mẫu); thao tác Back/Forward sau nhiều link liên tiếp; Phóng to/Ghép/Chia sẻ (không đổi, không chạm).

## 8. Điểm analyst cần duyệt
1. Ba đoạn "Hàm ý" chuyển thành "Nhận định lưu trữ · 30/11/2026" (ngày lấy từ commit tạo `outlook-config.js`, nguồn ghi "Cấu hình Triển vọng · Hàm ý"). Đúng ngày gốc chưa?
2. Câu hỏi đầu pane và 0.2/1.2/1.3 (viết mới, trung tính).
3. Chip mã trong selector lấy từ chip sơ đồ (bao gồm MML ở thức ăn, mức "liên kết").
4. Gộp 0.3 vào 0.2 và chưa có pane Toàn ngành (xem §4).

## 9. Backlog (slot không có dữ liệu, không tạo khung rỗng)
Giá heo giống, đàn nái/đàn theo vùng, giá cám thành phẩm và tỷ lệ heo/cám, nhập heo sống/heo giống, HS 0203 theo tháng/xuất xứ, tổng đàn gia cầm theo tháng, CPI thịt heo, chuỗi ASF nhiều kỳ, KPI vận hành doanh nghiệp (pane 06), lịch sự kiện có ngày xác định cho 1.3 (hiện chỉ link), bản đồ trang trại/tọa độ (0.4 dạng map).

## 10. Vòng sửa sau QA độc lập (14/12/2026)
- Chạy lại capture after (port 8964), compare `--strict` và numeric_diff: PASS. charts 105 -> 105, tables 34 -> 34, datasets 408 -> 408, missing 0, literal số bị xóa 0. Console 4 lỗi như baseline.
- **Blocker giữ nguyên (không thể làm mà vẫn bảo toàn):** (1) pane "01 Toàn ngành" ở Bức tranh: tạo pane mới cần sửa `PKG.tree` trong `livestock-config.js` (file cấu hình dữ liệu, ngoài phạm vi) hoặc lớp chung; (2) thứ tự Kết quả -> Nguyên nhân -> Truyền dẫn: cần dời chart. Không có thay đổi nào được thêm cho hai mục này nên không cần hoàn nguyên; giữ chuỗi Đầu vào -> Sản xuất -> Đầu ra gốc. Cần lead quyết định (đổi lớp chung hoặc cho phép sửa cấu hình pane).
- Số "1.1" trùng của khối Mô hình kinh doanh: do `sector-overview.js` dùng chung, không sửa; ghi nhận là blocker lớp chung.
- Files mới chưa track, tính vào files_changed: `Chan-nuoi/app/sector-present.js`, `Chan-nuoi/app/sector-present.css` (bản chép nguyên văn từ assets/), `Chan-nuoi/app/sector-present-config.js`.
- Vẫn NOT_VERIFIED: vai Guest/Analyst, trình duyệt thật, xem mắt đủ ảnh tối 1440 và sáng 390.

## 11. Vòng 4 (14/12/2026): sub-tab "01 Toàn ngành" ở Bức tranh ngành
- **Đã làm:** `Chan-nuoi/app/livestock-config.js` chỉ thêm khóa `tree.mt2.subs` `{k:'all', t:'Toàn ngành', items:[html div#sp-cn-all]}` đứng đầu (lead cho phép; không đổi số, series, nguồn, binding). `sector-present-config.js` dựng pane: đầu pane 01 · Toàn ngành + 3 mục Kết quả (1), Nguyên nhân (2), Truyền dẫn (3), tổng 14 link "Xem ở …" tới chart gốc (không dời, không vẽ lại). Đánh lại số pane/câu trong nhãn link và head (Thức ăn 02, Heo 03, Chính sách 04).
- **Route cũ:** `?sub=feed|heo|policy#mt2`, `#mt3 #mt4 #mt11` mở đúng pane cũ. `#mt2` không kèm sub nay mở 01 Toàn ngành (như Điện).
- **B3 (thứ tự Kết quả → Nguyên nhân → Truyền dẫn):** thứ tự trong pane Thức ăn/Chăn nuôi heo giữ nguyên chuỗi Đầu vào → Sản xuất → Đầu ra, vì chuyển giá heo lên đầu sẽ tách ASF khỏi tổng đàn và giá heo khỏi nguyên liệu, phá `pp-flow`/`pp-stage`. Thứ tự đọc kết quả trước được thực hiện ở pane 01 Toàn ngành.
- **Twin ở Tổng quan:** không thêm lại (đã chứng minh làm rò trạng thái Số kỳ sang Bức tranh, xem §4.1). Giữ link.
- **Kiểm:** capture pre/post (cổng 9131/9132); `compare --strict`: charts 105 → 105, tables 34 → 34, datasets 408 → 408, chart_missing 0, chart_data_changed 0, table_changed 0, route/sub mất 0, id mất 0. **FAIL còn lại: numbers_lost** chỉ là số thứ tự pane/câu hỏi (`2.10`, `1.1`…`1.6`, `2.2`, `2.7`–`2.9`, `01`, `02`) do `pkg-frame.js` (bản chép dùng chung, không được sửa) đánh số theo vị trí sub-tab: thêm tab đầu làm 1.x → 2.x, 2.x → 3.x. Không có số liệu nào mất.
- **Playwright (cổng 9133):** sáng/tối × 1440/390 tràn ngang 0px; `SectorPresent.report()` không còn mục nào của Toàn ngành (các mục Triển vọng chờ đến khi mở Triển vọng như baseline); 14/14 link mới mở đúng chart đích; console không lỗi mới. Đã xem ảnh 1440 sáng. Chưa xem mắt ảnh tối/390.
- `?v=` cập nhật trong index.html: livestock-config.js `51d022c8541a`, sector-present-config.js `fbf6539f3a5e`.
- **Blocker còn lại:** chỉ số thứ tự câu hỏi dịch +1 (xem trên). Cách hết cờ: lead chấp nhận đổi số thứ tự là hệ quả của sub-tab mới, hoặc cho `compare` map số theo pane.
