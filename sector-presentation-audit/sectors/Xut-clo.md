# Hóa chất (Xut-clo) — báo cáo Phase C: Tổng quan ngành và Bức tranh ngành

Ngày: 14/12/2026. Nhánh `sector-presentation-16`, commit gốc `0f69b37ce`. Manifest: `sectors/Xut-clo.manifest.json` (73 phần tử).
Chưa kiểm bằng trình duyệt thật của người dùng; kiểm bằng Playwright (Chromium headless) sáng/tối × 1440/390px.

## 1. File đã sửa/thêm (chỉ trong phạm vi sở hữu)
- Sửa `Xut-clo/index.html`: thêm 1 thẻ `<link>` CSS và 3 thẻ `<script>` (prebuild, config, sector-present.js). Không đổi gì khác.
- Thêm `Xut-clo/app/sector-present-config.js` (chỉ selector, nhãn, câu hỏi; không có số liệu).
- Thêm `Xut-clo/app/sector-present-prebuild.js` (xem mục 5, ngoại lệ 1).
- Bản chép `sector-present.css/.js` do lead đặt sẵn, không sửa.
- Không đụng `data/`, `chloralkali.js`, `outlook-config.js`, engine hay bất kỳ file dữ liệu nào.

## 2. Đã chuyển gì
**Tổng quan ngành**
- 00 Bản đồ ngành: đầu pane mới "00 · Toàn cảnh ngành" + câu hỏi trung tính. 0.1 giữ nguyên sơ đồ (chip DGC/CSV/HVT, nút Toàn ngành/P4/Xút–Clo), thêm 3 link ngay dưới sơ đồ tới Bức tranh 01/02/03.
- 0.2 (mới): selector 2 cấp P4 – Phospho / Xút / Clo & gốc clo, mỗi dòng 2–3 chặng (Đầu vào, Sản xuất, Đầu ra, theo thanh luồng có sẵn). Mỗi chặng có câu hỏi, ô số chép chữ từ KPI sẵn có (không gõ số), link "Xem ở Bức tranh ngành › …" tới chart thật (target theo `data-block-id`), chip mã đã có trong sơ đồ.
- 0.3 (mới): "Công suất thiết kế đã thành bao nhiêu sản lượng và bán ra?": vẽ lại xc-58 (công suất P4 theo doanh nghiệp) và xc-60 (cơ cấu doanh thu DGC), link tới xc-22, xc-32, xc-62, xc-34. Không ghép hai mẫu khác phạm vi.
- 0.4: không tạo (xem backlog).
- 01 Triển vọng: giữ nguyên khối Đánh giá ngành (MINH HỌA, Chưa chấm điểm) và 1.1 "Ba biến"; thêm link từng thẻ tới chart nguồn (xc-11/12, xc-32, xc-51/xc-41). Ba đoạn "Hàm ý" (nhận định viết sẵn trong `outlook-config.js`) đưa vào "Nhận định lưu trữ · 30/11/2026" nguyên văn, mở sẵn (ngày = commit đầu của file). 1.2 (mới) "Dự án Nghi Sơn đang ở giai đoạn nào?" (link xc-32, xc-62, xc-33). 1.3 (mới) "Mốc chính sách": 5 link tới vp-m-1-1, 1-2, 1-3, 2-2, 2-3.

**Bức tranh ngành**
- Mỗi sub-tab (01 P4, 02 Xút, 03 Clo, 04 Chính sách) có đầu pane `.sp-head` "NN · vai trò" + câu hỏi trung tính + link ngược "← Bản đồ ngành".
- Giữ nguyên: thanh tab, nhóm câu hỏi 1.1–1.11 / 2.1–2.11 / 3.1–3.3, các khâu Đầu vào/Sản xuất/Đầu ra (`pp-stage`), mọi chart/thẻ/dòng nguồn, thứ tự đọc cũ. Chính sách giữ nguyên hai nhóm và 6 module.

## 3. Chart cũ nằm đâu
Toàn bộ 114 instance cũ vẫn ở vị trí cũ trong Bức tranh ngành (hoặc Tổng quan với sơ đồ 0.1). Tổng quan chỉ tham chiếu: 4 bản vẽ lại (xc-58, xc-59, xc-60, xc-43, cùng model, ghi "Cùng số với …") và các link. Chi tiết từng chart xem manifest (`new_section`, `related_existing_chart_ids`, `legacy_anchor`).

## 4. Kết quả test (số liệu thật từ `compare.py --strict`, `capture.py` cổng 18910)
| Chỉ số | Kết quả |
|---|---|
| Chart instance cũ / giữ / thiếu | 114 / 114 / 0 |
| Instance tham chiếu mới | 4 (các bản vẽ lại ở 0.2/0.3), dataset sha 285 → 303, không sha nào mất |
| Bảng | 16 / 16 |
| Giá trị dữ liệu bị đổi, công thức bị đổi | 0, 0 (`compare`: không chart_data_changed, numbers_lost, route_missing, sub_missing, new_errors) |
| `compare.py --strict` | PASS |
| `file_hashes.py --owned Xut-clo` | Không có PROTECTED và không có file dữ liệu bị đổi trong Hóa chất. Kết quả FAIL chung chỉ do nhóm OUT_OF_SCOPE (thư mục ngành khác do agent khác sửa trên cùng worktree) |
| `numeric_diff.py Xut-clo` | Số bị xóa = 0 ở mọi file (index.html: 0 thêm, 0 xóa) |
| Lỗi console | Chỉ 4 lỗi baseline (journal.json 404, ERR_FAILED, `closest is not a function`) |
| `SectorPresent.report()` | `[]` sau khi mở cả hai sub-tab Tổng quan |
| Tràn ngang 390px | 0 (sáng và tối), 1440px sáng/tối không tràn |
| Deep-link cũ | `?sub=import|capacity|cost` → xút, `?sub=nghison` → clo, `?sub=chinh-sach` → policy, `?sub=policy|xut|clo`, `?ov=outlook#mt1`, `#mt3` → mt14, `?sub=sector|valuation#mt14`: đều mở đúng. Link 0.1 → sub-tab xút, thẻ 1.1 → xc-11, mốc 1.3 → `#vp-m-2-3` (mở cả tab lồng "rules"), nút "← Bản đồ ngành": đều đúng |
| Ảnh | `shots/after/Xut-clo/` (1440px, trạng thái mặc định và từng tab con); ảnh sáng/tối 390px chỉ xem tạm trong scratchpad, không lưu vào repo |

Không kiểm được (NOT_VERIFIED): back/forward qua nhiều bước; export/Phóng to/Ghép/Chia sẻ của bản vẽ lại; Guest/Analyst; kiểm bằng mắt từng ảnh tối 1440px (chỉ chạy script, không có lỗi tràn).

## 5. Ngoại lệ và quyết định
1. **Dựng sẵn sub-tab Xút/Clo**: `chloralkali.js` chỉ dựng pane khi bấm tab, nên "vẽ lại cùng số" ở Tổng quan không có model. `sector-present-prebuild.js` bấm các nút tab có sẵn lúc tải rồi trả về tab và URL ban đầu (không đổi dữ liệu/mặc định).
2. **Bản vẽ lại chỉ dùng cho chart không có thanh Chu kỳ/Số kỳ** (xc-58, 59, 60, 43). Phát hiện khi test: vẽ lại chart theo thời gian (xc-51, xc-53, xc-15, xc-11, xc-22, xc-32...) làm capture bấm vào bộ chọn Số kỳ của bản sao, và sau khi "trả về" thì dải tab-recap của chart gốc ở sub-tab 01 đổi ("so cùng kỳ" thành "so kỳ trước", mất ô "Lượng xuất khẩu 53,2"). Trạng thái chu kỳ dùng chung giữa bản vẽ lại và chart gốc. Các chart đó chỉ có link. **Lead cần biết** để xử lý ở lớp dùng chung (cô lập trạng thái chu kỳ của twin).
3. **Không tạo pane "01 Toàn ngành" (reference-only)** như blueprint 7.10: cần thêm khóa sub-tab vào `PIC` của `chloralkali.js` (engine, ngoài phạm vi). Đã thay bằng 0.2/0.3 ở Tổng quan, đọc chéo theo từng sản phẩm, không cộng sản lượng khác đơn vị.
4. **Không thêm phụ đề cho thanh sub-tab Bức tranh**: `.pp-tab small` chưa có CSS chung, và phụ đề `.ov-tab small` đang bị `compact-layout` ẩn.
5. **Không tạo nhóm nhãn `.sp-grp`**: các khâu Đầu vào/Sản xuất/Đầu ra (`pp-stage`) đã là nhóm cùng vai trò.
6. **Không gập "Dữ liệu & phương pháp"**: không có đoạn phương pháp dài nằm ngoài thẻ chart. Dòng nguồn, ghi chú xc-33 (3 ghi chú HCl) giữ hiển thị.
7. **0.1 chưa có lớp luồng** (vật lý/thương mại/quy định): sơ đồ không có thuộc tính lớp cho từng node. Click node → chart chưa làm vì cần sửa `chem-flow.js`.
8. Ô số 0.2 chỉ lấy KPI có nhãn không chứa kỳ (kỳ nằm trong nhãn gốc, không gõ tay). Các KPI còn lại hiển thị ở dải tab-recap như cũ.
9. Cổng 8910 đang bị tiến trình agent Phan-bon dùng cùng lúc; đã chạy capture/test của Hóa chất ở cổng 18910 (cùng root, cùng Chart.js vendor). Capture lần đầu trên 8910 cho cùng nhận xét.

## 6. Lỗi cũ ghi nhận (phân loại master §8)
- **UI/interaction**: header pane cũ `.pp-head`/`.ov-head` và `.pp-kpis`, `.pp-flow` của Bức tranh bị ẩn có chủ đích (giữ nguyên); link thẻ Triển vọng `?sub=import|nghison|cost` là route cũ, chạy nhờ `SUB_ALIAS`; `pageerror: e.target.closest is not a function` có sẵn; Chart đang bị ẩn dải 4 thẻ `#dataBrief`.
- **metadata/definition**: thẻ Triển vọng 1 và 2 hiện "Chưa đọc được số mới nhất trên trang" (cả sau refactor); Hạn mức dữ liệu xút VN báo cáo dừng 2023, đối tác 2025 (Đài Loan không báo cáo).
- **missing/stale**: MD cũ ghi nhãn chart bắt đầu 1.7/2.6; trang hiện đã đánh số 1.1–1.11 / 2.1–2.11 (chênh snapshot, giữ hiện trạng). Ô "HVT · Sản xuất" trong recap hiện có giá trị 56.041.
- **source/quality**: một phần nội dung trùng giữa sơ đồ 0.1 và chuỗi xút–clo 3.1; hai chart Nghi Sơn dựa báo cáo Yuanta/báo chí; số công suất xút theo nồng độ khác nhau.
- **scope**: DGC, CSV, HVT là BCTC toàn doanh nghiệp, không riêng mảng xút/P4; 3 mã.
- **legacy commentary**: "Hàm ý" ×3 (đã vào Nhận định lưu trữ · 30/11/2026), Luận điểm chính trống, Đánh giá ngành "Chưa chấm điểm".

## 7. Lỗi đã fix (chỉ UI)
Không có lỗi cũ nào được sửa. Chỉ thêm khung trình bày và link; sửa trong lúc làm: lớp chọn bị chép lại khi pane Triển vọng dựng lại (selector `p:not([class])` ổn định), link đặt trong thẻ sơ đồ bị engine chặn nên đặt ngoài thẻ.

## 8. Điểm analyst cần duyệt
- Câu hỏi đầu pane và nhãn vai trò (00/01 và 01–04).
- Nhãn chặng 0.2 và việc chọn chart đại diện ở 0.3 (xc-58, xc-60).
- Ngày gốc "30/11/2026" của các "Hàm ý" (lấy từ lịch sử git của `outlook-config.js`, không phải ngày soạn nội dung).
- Chấp nhận dùng link thay bản vẽ lại cho chart theo thời gian (mục 5.2), hoặc yêu cầu lead sửa lớp chung.

## 9. Backlog (slot không có dữ liệu sẵn)
- 01 Toàn ngành reference-only (cần khóa sub-tab trong engine).
- 0.4 bản đồ tài sản: không có tọa độ nhà máy. Danh mục tài sản theo chuỗi chỉ có ở chip trong sơ đồ 0.1 và bảng công suất xc-21; chưa có ma trận doanh nghiệp × mắt xích.
- 0.1 ba lớp luồng, click node → chart.
- 0.2 chặng "Đầu vào" của dòng Clo (điện phân muối): trang đã có `stage 'in'` nhưng không có chart, nên bỏ.
- Chart xút P4 không có ChartTypes.model: xc-56, xc-57, xc-21, xc-41, xc-62, xc-33, xc-34 chỉ link.
- 1.2 chỉ có Nghi Sơn; chưa có dự báo giá P4/xút hay công suất tương lai khác. 1.3 chỉ là danh mục link tới Chính sách, chưa có timeline mới.


## 10. Bổ sung vòng 2 (14/12/2026): 01 Toàn ngành, 0.4, node 0.1 → chart
- **Sub-tab "01 Toàn ngành"** (khóa `all`, `?sub=all#mt2`): thêm khóa `all` vào `PIC` trong `chloralkali.js`; 8 thẻ "Xem chart ở …" (dùng `xlink` có sẵn) nhóm P4 / Xút / Clo tới xc-59, 52, 53, 21, 15, 11, 33, 34. Không dời node, không số mới. Bốn tab cũ thành 02 P4, 03 Xút, 04 Clo, 05 Chính sách (nút tab, `pp-k`, tham số `finish`, nhãn link và đầu pane trong config). Mọi route cũ (`?sub=p4|xut|clo|policy|import|capacity|cost|nghison|chinh-sach`) vẫn mở đúng pane. **Mặc định vẫn là P4** nên `?sub=p4#mt1` không đổi.
- **numbers_lost của `compare --strict` (FAIL, đã kiểm từng token, chỉ là số nhãn)**: mt2 `1.1`–`1.11` giảm và `3.4`–`3.11`, `4.1`–`4.3` tăng: nhãn panel P4 1.x thành 2.x, Xút 2.x thành 3.x, Clo 3.x thành 4.x (số panel mỗi tab không đổi). `1.1`–`1.3` còn 2 lần là nhãn module Chính sách. mt1 `01`/`02`/`03`/`05` chỉ là số tab/số mục trong chữ link "Xem ở Bức tranh ngành › 0N …" đã dời một bậc. Không có giá trị dữ liệu bị mất: 0 chart_missing, 0 chart_data_changed, 0 table_changed, 118 chart/16 bảng/303 dataset y nguyên; `numeric_diff.py` chỉ có 1 số bị xóa trong `chloralkali.js` là đối số `finish(p, 1)` (số mục, nay 2). Token `2026` bị mất ở lần chạy đầu (94→93) không lặp lại ở lần chạy sau (chỉ 2 lần numbers_lost: `1.10`, `1.11`), nên không phải do thay đổi này (không có nội dung chứa năm bị sửa).
- **0.4** (`sector-present-xc.js` + `.css`, file riêng): danh sách theo mã DGC/CSV/HVT; mỗi dòng gồm chặng (tiêu đề cột sơ đồ 0.1), mắt xích, trạng thái. Chép chữ từ chip của sơ đồ 0.1 lúc chạy. Không có tọa độ nhà máy nên không dựng bản đồ; có ghi chú dưới danh sách.
- **Click node 0.1 → chart**: sửa `chloralkali-chain.js` (đã so assets/: không có bản chép). Khi chọn node, thẻ chi tiết thêm link "Xem chart ở Bức tranh ngành" cho 7 node trùng tên chart: Điện năng (P4) → xc-56, Phospho vàng → xc-52, P4 thương phẩm → xc-53, Muối → xc-44, Điện năng (xút) → xc-41, Điện phân màng → xc-21, Xút → xc-15. Node khác giữ nguyên hành vi cũ; bấm mã doanh nghiệp vẫn hiện tên công ty như trước. Link mở đúng sub-tab và cuộn tới chart (đã thử với Xút → xc-15).
- **Blocker còn lại**: twin dùng chung trạng thái chu kỳ (lớp chu kỳ dùng chung, không cô lập được bằng file riêng); vẫn chỉ vẽ lại 4 chart không có thanh chu kỳ.
- **Kiểm**: Playwright sáng/tối × 1440/390 không tràn ngang, không pageerror; link node đúng đích; `SectorPresent.report()` rỗng khi đã mở Triển vọng. Chưa kiểm bằng mắt ảnh chụp.
