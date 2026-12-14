# Bia — báo cáo Phase C (Tổng quan ngành + Bức tranh ngành)

Ngày: 14/12/2026. Nhánh `sector-presentation-16`. Phạm vi sửa: `Bia/index.html` (3 thẻ nạp) và file mới `Bia/app/sector-present-config.js`. Không sửa dữ liệu, `beer-config.js` hay file engine.

## 1. Đã chuyển gì

Cách làm: dùng lớp chung `sector-present.*` qua `SP_CONFIG`, không dời và không nhân bản chart nào. Mọi chart cũ giữ nguyên vị trí DOM; chỉ thêm khung `.sp-*` và link.

| Khu | Thay đổi |
|---|---|
| Đầu 9 pane | `.sp-head` "NN · vai trò" + câu hỏi trung tính: 00 Bản đồ ngành, 01 Triển vọng; Bức tranh 01–07 (kèm link ngược "Bản đồ ngành" ở Bức tranh) |
| Tổng quan 00 · 0.1 | Sơ đồ 5 khâu `#chBeerChain` giữ nguyên |
| 0.2 (mới, link) | Chuỗi giá trị theo khâu: 5 link tới chart Bức tranh (Đầu vào, Sản xuất theo chủng loại, Thương hiệu, Mang về/tại chỗ, Thuế trong giá) |
| "01 Mô hình kiếm tiền" / 1.1 | Giữ nguyên vị trí và nhãn gốc (`#ov-merge-model`, `#chBO1`, `#chBO2`) |
| 0.3 (mới) | Cơ cấu thực tế: 3 ô số chép chữ từ KPI ẩn (Tỷ trọng mua mang về, CR2, CR4), mỗi ô trỏ chart |
| 0.4 (mới, link) | Hãng và thương hiệu: link tới Thị phần theo hãng/thương hiệu và Biên gộp/ròng |
| Triển vọng | Đánh giá ngành giữ nguyên (Analyst Input, chưa chấm điểm); thêm 1.1 (7 ô số trỏ chart), 1.2 (link thuế TTĐB và cơ cấu giá minh họa 2026–2031), 1.3 (link Lộ trình hiệu lực và danh mục văn bản) |
| Luận điểm đầu tư (4 thẻ) | Bọc trong "Nhận định lưu trữ · 27/11/2026", mở sẵn, nội dung nguyên văn, link "Xem chart →" giữ nguyên |
| Bức tranh 01 | 3 nhãn nhóm Sản xuất / Định giá / Nhu cầu; link "Xem ở Chu kỳ ngành ›" (`?cy=all#mt15`) |
| Bức tranh 06 | Link "Xem ở Tài chính ngành › Doanh nghiệp niêm yết" (`?sub=listed#mt14`) |

## 2. Chart cũ nằm đâu

Toàn bộ nằm ở vị trí cũ (xem `Bia.manifest.json`, 53 mục). Tổng quan: `chBeerChain`, `chBO1`, `chBO2`, 4 thẻ luận điểm. Bức tranh: 01 (4 chart + heatmap), 02 (8), 03 (thẻ số + 5), 04 (9), 05 (6), 06 (1), 07 (toàn bộ `pm-*`). Khối ẩn (`.pp-kpis` của Bức tranh, `chBeerSabSeg`, "Nội dung khác của bố cục cũ", `supply-*`) giữ trạng thái ẩn.

## 3. Ngoại lệ / không làm

- Không có twin (chart vẽ lại): `ChartTypes.model(id)` trả về false cho mọi chart Bia, nên Tổng quan chỉ dùng link.
- Không có selector 2 cấp 0.2 (Đầu vào / Sản xuất / Thương hiệu / Kênh): source không có chart nhúng được. Chỉ dùng link, không tạo khung giả.
- Không có lớp luồng 0.1 (sơ đồ HTML tĩnh, không có thuộc tính lớp): không gán lớp để khỏi tạo quan hệ mới.
- Không dùng `methods`: ghi chú phương pháp nằm sẵn trong popover ⓘ và bảng "Chi tiết dữ liệu" (đã gập), nên không gói thêm.
- Không chỉnh số thứ tự cũ trong khối engine (0.1, "01 Mô hình kiếm tiền", 1.1, 2.1 của luận điểm). Không đổi `beer-config.js` (có chứa cấu hình chart).

## 4. Lỗi cũ (phân loại §8)

| Nhóm | Ghi nhận |
|---|---|
| UI/interaction | `pageerror: e.target.closest is not a function` có sẵn ở baseline. Đánh số Tổng quan không liền (0.1, 01, 1.1, 2.1); chưa sửa vì nằm trong engine/`beer-config.js` |
| metadata/definition | Dải chạy hàng hóa trùng trang Sữa (SMP, WMP, đường, dầu cọ, khô đậu, ngô) |
| missing/stale | Malt và XNK bia, đơn giá malt chỉ đến 2023 (UN Comtrade); KPI Đầu vào ghi 2023. Giữ nguyên |
| source/quality | Chart "Cơ cấu chi phí trên 100 đồng" và cầu nối còn dòng "Chưa có nguồn thay thế Wi"; 404 `journal.json` có sẵn |
| scope | Số liệu SAB (26 nhà máy, 97% trung cấp) chỉ riêng SAB 2023; sub-tab 06 chỉ 4 mã; Ticker chung với Sữa |
| legacy commentary | 4 thẻ luận điểm: nay ở khối lưu trữ. Ngày gốc 27/11/2026 lấy từ commit tạo thẻ (`git log -S`), không có ngày hiển thị gốc trên trang: analyst cần xác nhận |

## 5. Lỗi đã fix (chỉ UI)

Không có lỗi cũ nào được sửa. Thay đổi là bổ sung khung trình bày.

## 6. Kết quả test

- `capture.py` after (cổng 8913) rồi `compare.py` với before: RESULT PASS. Chart 138 → 138, bảng 50 → 50, dataset 319 → 319; `chart_added`, `route_missing`, `sub_missing`, `href_missing`, `id_missing`, `new_errors` đều rỗng.
- `numeric_diff.py Bia`: PASS. `index.html` không xóa/thêm literal số nào; chỉ file mới (config, sector-present.*) có số thêm (số thứ tự, version, hash).
- `file_hashes.py --owned Bia`: phần `[SECTOR]` chỉ có 4 file dự kiến (config + 2 chép chung mới, `index.html` đổi). Lệnh tổng báo FAIL do `OUT_OF_SCOPE` chứa file của các ngành khác (agent khác đang sửa); không có file `data/` nào của Bia đổi.
- Chạy tay Playwright: 8 lượt (sáng/tối x 1440/390) x 5 route (`?sub=map|thesis#mt1`, `?sub=all|policy|firm#mt2`): tràn ngang 0, `SectorPresent.report()` = [] ở cả 40 lần, deep-link mở đúng tab lớn và tab con. Bấm ô số 1.1 "Tỷ trọng mua mang về" mở `?sub=channel#mt2` và cuộn tới `#rf-q-channel`. Console chỉ 404 có sẵn (`journal.json`, tài nguyên ngoài). Ảnh: `shots/after/Bia/qa_*.png`.
- Không kiểm được: Guest/Analyst (không đổi), Back/Forward ngoài một lượt click, share ảnh/export (không đụng). Ghi `NOT_VERIFIED`.

## 7. Điểm analyst cần duyệt

1. Ngày gốc "27/11/2026" của khối lưu trữ luận điểm (suy từ lịch sử git).
2. Câu hỏi trung tính ở 9 đầu pane, 0.2/0.3/0.4 và 1.1–1.3.
3. Đặt 0.3/0.4 là ô số + link (không có chart nhúng).
4. Khối Đánh giá ngành vẫn "Chưa chấm điểm" (không điền).

## 8. Backlog (slot không có dữ liệu sẵn)

- 0.2 selector Đầu vào/Sản xuất/Thương hiệu/Kênh với chart nhúng: cần `ChartTypes` model hoặc dữ liệu chặng.
- 0.3 "sản lượng so lịch sử" cùng cơ cấu: chỉ có sẵn cơ cấu kênh và thị phần.
- 0.4 ma trận thương hiệu–hãng–mã: chỉ có treemap thị phần; chưa có map mã–thương hiệu.
- 1.2 forward: không có dự án/công suất/đơn hàng; chỉ có thuế TTĐB 2026–2031 và cơ cấu giá minh họa.
- Lớp luồng sản phẩm/thương mại/thuế cho 0.1; bố cục lại pane Chính sách theo cơ chế (module `pm-*` đã có thứ tự câu hỏi → thay đổi → phạm vi → lộ trình → dữ liệu → văn bản).
- Số thứ tự Tổng quan liền mạch (cần sửa `beer-config.js`/engine, ngoài phạm vi).

