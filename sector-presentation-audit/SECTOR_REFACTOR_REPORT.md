# SECTOR_REFACTOR_REPORT: trình bày Tổng quan ngành + Bức tranh ngành của 16 ngành theo chuẩn Điện

Trạng thái 14/12/2026 (Phase D: hồi quy và tích hợp). Nhánh `sector-presentation-16`, worktree `wt-sector-present`, commit gốc `0f69b37ce` (snapshot chỉ đọc `wt-doc-dien`). Chưa commit.

Tài liệu đi kèm:
- `POWER_REFERENCE_SPEC.md`: chuẩn Điện.
- `SHARED_LAYER.md`: lớp dùng chung `sector-present.*`.
- `SECTOR_PRESENTATION_MANIFEST.json`: 1.489 phần tử old→new của 16 ngành.
- `DATA_PRESERVATION_REPORT.md`: bằng chứng bảo toàn.
- `sectors/<Folder>.md`: báo cáo chi tiết từng ngành, là nguồn của các mục tóm tắt dưới đây.

Số liệu trong bảng lấy từ lượt chạy cuối của Phase D:
- `capture.py` after cho 16 ngành và Điện chạy trên cổng 8990–8995, 14/12/2026 12:28–12:34. Sua chạy lại lúc 12:45 và Chan-nuoi lúc 12:50, sau khi sửa tích hợp.
- `compare.py` so với `baseline/before`. Kết quả máy đọc nằm ở `baseline/after/_FINAL_SUMMARY.json`, `<Folder>.compare.json`, `.compare.txt` và `.compare_strict.txt`.

## 1. Bảng nghiệm thu

"Old chart instances" là số khóa chart của cả trang trong baseline (gồm cả instance chỉ hiện khi bấm, ở mọi tab). "New reference instances" là `chart_added`: bản vẽ lại "Cùng số với …" ở Tổng quan, dùng cùng model và cùng data binding, không phải dữ liệu mới. "Old links preserved" gồm route `?sub=…#mtN`, id/anchor, href nội bộ và `data-sub`, tính theo dạng còn/trước.

| Ngành | Old chart instances | Preserved instances | New reference instances | Missing instances | Changed original data values | Changed formulas | Old links preserved (route · id · href · sub) | UI regression | Blockers | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|---|
| Cảng & kho bãi (Cang-bien) | 134 | 134 (3 ánh xạ lại theo sha) | 15 | 0 | 0 | 0 | 20/20 · 351/351 · 20/20 · 15/15 | 0 lỗi mới; strict PASS | `fixHeads()` tạm trong config; Back/Forward = baseline (replaceState) | PASS |
| Vận tải biển (Van-tai-bien) | 145 | 145 | 11 | 0 | 0 | 0 | 19/19 · 386/386 · 34/34 · 14/14 | 0; strict PASS | Nhãn chặng cước ở "Sản xuất" chờ analyst; chưa có lớp luồng 0.1 | PASS |
| Hàng không (Hang-khong) | 113 | 113 | 24 | 0 | 0 | 0 | 18/18 · 317/317 · 44/44 · 12/12 | 0; strict PASS | Số kỳ rò giữa tab (`compact-layout.js`, lead); NCS·MAS không có segment | PASS |
| Nông nghiệp (Nong-nghiep) | 157 | 157 | 0 | 0 | 0 | 0 | 20/20 · 255/255 · 54/54 · 9/9 | 0; strict chỉ cảnh báo minor `2.1`, `2.2` (đổi nhãn số mục thành 1.4/1.3) | Không có twin (thiếu `ChartTypes.model`) | PASS |
| Cao su (Cao-su) | 146 | 146 | 0 | 0 | 0 | 0 | route theo khóa còn đủ (`?sub=price` mở 02 Giá cao su) | 0 | Toàn ngành chỉ gồm link (không có `ChartTypes.model`); lớp luồng 0.1 chờ dữ liệu lớp | PASS (Phase C2) |
| Dệt may (Det-may) | 129 | 129 (8 ánh xạ lại do đổi thứ tự pane 03) | 0 | 0 | 0 | 0 | 19/19 · 324/324 · 6/6 · 11/11 | 0; strict PASS | Pane 02 giữ thứ tự cũ (đổi làm capture báo mất) | PASS |
| Cá tra (Ca-tra) | 143 | 143 | 0 | 0 | 0 | 0 | 19/19 · route cũ kiểm riêng từng URL | 0; strict PASS (capture khóa đồng hồ) | B3 giữ chuỗi Đầu vào → Đầu ra (có lý do) | PASS (Phase C2) |
| Tôm (Tom) | 104 | 104 | 0 | 0 | 0 | 0 | 14/14 · 225/225 · 10/10 · 9/9 | 0; strict PASS | Ô số dính đơn vị ("1.118triệu USD") ở lớp chung | PASS |
| Phân bón (Phan-bon) | 149 | 149 | 0 | 0 | 0 | 0 | 16/16 · 179/179 · 16/16 · 7/7 | 0; strict PASS | Deep-link `?ov=outlook` từng rơi về 00 (1/6 lần, lớp chung) | PASS |
| Hóa chất (Xut-clo) | 114 | 114 | 4 | 0 | 0 | 0 | route theo khóa còn đủ, mặc định vẫn P4 | 0 | Twin dùng chung trạng thái chu kỳ (B2, lớp dùng chung) | PASS (Phase C2) |
| Đường (Sugar) | 119 | 119 | 16 | 0 | 0 | 0 | 16/16 · 287/287 · 16/16 · 9/9 | 0; strict PASS | Chưa có bộ lớp luồng 0.1 | PASS |
| Sữa (Sua) | 130 | 130 | 17 | 0 | 0 | 0 | 14/14 · 270/270 · 24/24 · 10/10 | 0; strict PASS | Thứ tự Kết quả → Nguyên nhân chưa đảo (cần sửa engine) | PASS |
| Bia (Bia) | 138 | 138 | 0 | 0 | 0 | 0 | 15/15 · 322/322 · 35/35 · 13/13 | 0; strict PASS | Đánh số Tổng quan không liền (engine, `beer-config.js`) | PASS |
| Chăn nuôi (Chan-nuoi) | 105 | 105 | 0 | 0 | 0 | 0 | route theo khóa còn đủ; `#mt2` không `?sub=` nay mở 01 Toàn ngành | 0 | B3 giữ chuỗi trong pane, thứ tự KQ→NN→TD ở pane 01 | PASS (Phase C2) |
| Dược & y tế (Duoc) | 183 | 183 | 0 | 0 | 0 | 0 | 21/21 · 298/298 · 13/13 · 12/12 | 0; strict PASS | Pane 04 dựng lười nên 0.2 Nhà thuốc/Tiêm chủng/Bệnh viện chỉ có link | PASS |
| Viễn thông (Vien-thong) | 88 | 88 | 0 | 0 | 0 | 0 | 16/16 · 155/155 · 7/7 · 1/1 | 0; strict PASS | Số cũ 0.2/2.1 do engine; KPI Bức tranh ẩn nên 1.1 chỉ có link | PASS |
| **Tổng 16 ngành** | **2.097** | **2.097** | **87** | **0** | **0** | **0** | 100% | 1 lỗi mới đã sửa | xem §4 | 16 PASS |
| Điện (Dien, tham chiếu, chỉ đọc) | 142 | 142 | 0 | 0 | 0 | 0 | 25/25 · 363/363 · 28/28 · 1/1 | `compare --strict` PASS: giống hệt | — | Không đổi |

Bảng (old/after) không đổi ở cả 16 ngành, tổng 486/486. Mọi lượt capture có số lỗi console bằng baseline: 4/4, riêng Ca-tra và Duoc 5/5. Các lỗi này có sẵn từ trước: `journal.json` 404, `e.target.closest is not a function`, cộng `reading 'last'` (Ca-tra) và `price-index.json` (Duoc). `numeric_diff.py`: 16/16 PASS, không literal số nào bị xóa.

PARTIAL nghĩa là dữ liệu và chart được bảo toàn đủ nhưng một phần blueprint (master §4/§5) chưa làm được mà không vi phạm bảo toàn. Không ngành nào có missing > 0 hoặc giá trị dữ liệu đổi.

## 2. Việc Phase D đã làm (integration reviewer)

1. Hồi quy toàn cục: kết quả `FILE_HASHES_AFTER.json` và `--check` là PASS, không file PROTECTED/dữ liệu nào đổi. Xem DATA_PRESERVATION_REPORT §2–3.
2. Capture after 17 trang và compare. Điện giống hệt baseline.
3. Kiểm tích hợp runtime 17 trang bằng Playwright (`baseline/integration/integ.py`, cổng 8991; kết quả `baseline/integration/integration_after.json`, chạy trước khi sửa Chan-nuoi): mở mọi sub-tab của Tổng quan và Bức tranh rồi đọc `.sp-head`, mọi link `.sp-*`, `data-sp-target`, thuật ngữ, thanh "Số kỳ" ở Tổng quan, `SectorPresent.report()` và console.
   - 839 link `.sp-*` (333 đích `data-sp-target`), 0 đích chết, 0 link sang thư mục ngành khác.
   - `report()` = `[]` ở 16/16 ngành, sau khi sửa Chan-nuoi.
   - Thanh "Số kỳ" chung không hiện ở Tổng quan ở cả 17 trang (giống hiện trạng cũ).
4. Lỗi tích hợp đã sửa (chỉ trình bày, không đụng dữ liệu):
   - **Chan-nuoi: khối "Nhận định lưu trữ" bọc nhầm và nhân đôi.** Selector `.ov-ol:nth-child(n) > p:nth-of-type(2)` khớp sang đoạn kế tiếp sau mỗi lần lớp chung áp lại (mỗi lần đổi tab). Kết quả là đoạn "Kiểm tiếp" (`.ov-ol-next`, không phải nhận định) cũng bị đóng khung "Nhận định lưu trữ", số khối lên 6 và `report()` báo 3 mục.
     - Sửa: đổi selector thành `… .ov-ol:nth-child(n) p:not(.ov-ol-num):not(.ov-ol-next)`, cùng mẫu với Sữa.
     - Kiểm lại 7 lượt đổi tab: luôn 3 khối, `report()=[]`. Capture và compare `--strict` PASS.
   - **Sua: bản chép `Sua/app/sector-present.css` lệch `assets/`** vì có thêm luật ẩn "Số kỳ" ở Tổng quan. Luật được chuyển nguyên văn sang `Sua/app/sector-present-sua.css`, cùng mẫu `sector-present-hk.css` của Hàng không, và bản chép đã trả về trùng `assets/`. Nếu không làm vậy, lần đồng bộ lớp chung sau sẽ xóa mất bản sửa của Sữa. Capture và compare `--strict` PASS.
   - **Cache-buster cũ.** `?v=` của `sector-present-config.js` ở Nong-nghiep và Tom không khớp nội dung, do sửa sau QA. Đã cập nhật `?v=` theo sha256[:12] như quy ước repo. Chan-nuoi và Sua cũng đã cập nhật `?v=` sau khi sửa. Mọi `app/*?v=` của 16 trang hiện khớp nội dung.
   - Sau các sửa trên, 16/16 bản chép `sector-present.js` và `sector-present.css` trùng `assets/` (md5 `8526b98a…` và `23a2420b…`).
5. Gộp manifest thành `SECTOR_PRESENTATION_MANIFEST.json`. Mỗi phần tử được thêm trường `preservation_class` (chuẩn hóa) từ `preservation_status` tự do. Tổng 1.489 phần tử:
   - 1.196 giữ tại chỗ;
   - 111 ẩn như cũ;
   - 6 dời nguyên node;
   - 3 chuyển vào khối lưu trữ;
   - 42 tham chiếu mới;
   - 131 ngoài phạm vi (tab Tài chính/Chu kỳ, không đụng).

## 3. Nhất quán liên ngành (so với Điện và giữa 16 ngành)

Đã nhất quán:
- **Thanh tab:** hàng sub-tab Tổng quan có dạng `00 Bản đồ ngành · <phụ đề>` / `01 Triển vọng · <phụ đề>` ở 17/17 trang, giống Điện. Sub-tab Bức tranh có dạng `NN Tên` ở 16/16.
- **Đầu pane:** `.sp-head` có dạng `NN · vai trò` + câu hỏi trung tính ở 16/16 ngành (5–10 đầu pane mỗi ngành). Không đầu pane nào lệch mẫu số `NN · `.
- **Link về Bản đồ:** "← Bản đồ ngành" có ở mọi pane Bức tranh (3–8 mỗi ngành).
- **Link sang Bức tranh:** nhãn "Xem ở Bức tranh ngành ›" thống nhất, 7–41 mỗi ngành; không có biến thể "Xem Bức tranh ngành" hay "Xem tại…". Duoc có thêm "Xem cùng chỉ tiêu ở …" cho link giữa hai pane Bức tranh, đúng ngữ cảnh.
- **Bản vẽ lại:** chart vẽ lại ghi "Cùng số với …" ở 6 ngành có twin.
- **Khối lưu trữ:** nhận định cũ được bọc trong "Nhận định lưu trữ · <ngày gốc>" ở 10 ngành, mẫu chữ thống nhất từ lớp chung: Cang-bien, Van-tai-bien, Nong-nghiep, Det-may, Tom, Xut-clo, Sua, Bia, Chan-nuoi, Duoc.

Chưa nhất quán, cần lead/analyst quyết. Phase D không sửa vì không phải lỗi link/console:
1. **Nhãn vai trò đầu pane 00/01 khác nhau:**
   - 00: "Toàn cảnh ngành" ở 12 ngành; "Bản đồ ngành" ở Nong-nghiep, Bia, Chan-nuoi; "Toàn cảnh" ở Tom.
   - 01: "Triển vọng" ở 12 ngành; "Nguồn mới, sự kiện sắp tới" ở Ca-tra; "Theo dõi" ở Tom; "Biến cần theo dõi" ở Sugar.
   - Đề xuất thống nhất thành "00 · Toàn cảnh ngành" và "01 · Triển vọng" (chỉ đổi chuỗi trong `sector-present-config.js`).
2. **"Dữ liệu & phương pháp":** 0/16 ngành dùng khối gập này, trong khi Điện có 8. Các agent đều ghi rằng ghi chú phương pháp đã nằm trong popover ⓘ, hoặc là ghi chú phạm vi/nguồn không được gập. Thuật ngữ lớp chung đã sẵn, chưa ngành nào dùng.
3. **Ngành chưa tách nhận định cũ:**
   - Hang-khong, Cao-su, Phan-bon, Sugar, Vien-thong còn "Hàm ý / Kiểm tiếp / Ba điểm kiểm chứng" tại chỗ, chưa vào "Nhận định lưu trữ". Phần này do `outlook-config.js`/`sector-overview.js`/engine sinh, hoặc không có ngày gốc.
   - Ca-tra không có nhận định ngoài popover.
4. **Thứ tự đọc chart:** "Kết quả → Nguyên nhân → Truyền dẫn" mới áp ở Det-may (pane 03) và Nong-nghiep (vốn đã đúng). Các ngành khác giữ chiều chuỗi Đầu vào → Sản xuất → Đầu ra do engine dựng kèm thanh chặng.
5. **Nhãn nhóm:** `.sp-grp` có ở Bia, Sua, Duoc, Tom, Chan-nuoi, Ca-tra (Triển vọng). Các ngành còn lại dùng `pp-stage` sẵn có. Hai cách này hiển thị khác nhau.
6. **Bản vẽ lại ở Tổng quan:** 6 ngành có twin (Cang-bien, Van-tai-bien, Hang-khong, Xut-clo, Sugar, Sua). 10 ngành chỉ có link + ô số vì thiếu `ChartTypes.model`.
7. **Ẩn thanh "Số kỳ" chung ở Tổng quan đặt ở 3 nơi khác nhau:**
   - `Van-tai-bien/index.html` (`<style>`);
   - `Hang-khong/app/sector-present-hk.css`;
   - `Sua/app/sector-present-sua.css`.
   - Gốc rễ nằm ở `compact-layout.js`: lựa chọn Số kỳ là trạng thái toàn trang. Nên sửa một lần ở lớp chung.
8. **Đánh số trùng do engine:**
   - "1.1" ở khối Mô hình/Năng lực trùng với Triển vọng 1.1: Cang-bien (0.4 có 1.1–1.5), Phan-bon, Chan-nuoi.
   - Bia (0.1, 01, 1.1, 2.1).
   - Vien-thong (0.2 cũ, Triển vọng 2.1).

## 4. Blocker tổng hợp

| # | Blocker | Ngành | Chủ sở hữu |
|---|---|---|---|
| B1 | Chưa có pane "01 Toàn ngành" ở Bức tranh. Cần thêm khóa sub-tab vào cấu hình engine (`PKG.tree` ở `livestock-config.js`, `PIC` ở `chloralkali.js`) hoặc lớp chung dựng pane mới; sub-tab mới còn làm đổi số `?sub=` | Chan-nuoi, Xut-clo, Cao-su | lead/analyst |
| B2 | Trạng thái "Số kỳ"/chu kỳ dùng chung toàn trang (`compact-layout.js`). Twin ở Tổng quan làm hiện thanh Số kỳ, và lựa chọn rò sang Bức tranh (đổi `.tr-recap`). Hiện vá bằng CSS ở 3 ngành; Xut-clo hạn chế twin, Chan-nuoi bỏ twin | toàn bộ ngành có twin | lead |
| B3 | Thứ tự Kết quả → Nguyên nhân → Truyền dẫn cần dời node do engine dựng (`pkg-frame.js`, `fertilizer.js`, …) | Cang-bien, Sua, Phan-bon, Sugar, Ca-tra, Chan-nuoi, Det-may (02) | lead/analyst |
| B4 | `fixHeads()` (Cang-bien) và `nn-present.js` / `textile-present-nav.js` cùng sửa thứ tự đầu pane bị `sector-assessment.js` chèn sau. Nên gộp vào `orderHeads` của `assets/sector-present.js` | Cang-bien, Nong-nghiep, Det-may | lead |
| B5 | `capture.py` không khóa `Date.now()` cho mọi đường (hash IUU Ca-tra trôi) | Ca-tra | baseline tooling |
| B6 | Chưa có lớp luồng (vật lý/thương mại/quy định) cho sơ đồ 0.1 ở 16/16 ngành, vì sơ đồ không có thuộc tính lớp theo node. Gán lớp là tạo quan hệ mới | 16 ngành | analyst (dữ liệu lớp) |
| B7 | Deep-link `?ov=outlook#mt1` thỉnh thoảng rơi về 00 (1/6 lần, nghi đua `FsCompact.refresh()`); QA chạy lại 4/4 đúng | Phan-bon (lớp chung) | lead |
| B8 | Ô số chép chữ dính đơn vị khi node gốc thiếu khoảng trắng ("1.118triệu USD") | Tom (lớp chung) | lead |
| B9 | Thư mục `scratchpad/` ở gốc worktree chứa file nháp của agent (ảnh, script QA). Không được commit | — | người commit |

## 5. Từng ngành

Mỗi ngành tóm tắt việc đã chuyển, nơi giữ chart cũ, ngoại lệ, lỗi cũ (§8), lỗi mới đã sửa, test, điểm cần analyst duyệt và backlog. Chi tiết đầy đủ nằm ở `sectors/<Folder>.md`.

### 5.01 Cảng & kho bãi (Cang-bien): PASS
- **Đã chuyển:**
  - `.sp-head` cho 00/01 và 01–06.
  - 0.1: giữ 3 sơ đồ và thêm 6 link.
  - 0.2: selector 5 phân khúc × chặng, có 15 twin.
  - 0.3: link năng lực ↔ kết quả.
  - 0.4: dời nguyên khối `#ov-merge-cluster`.
  - Triển vọng: 1.1 có 6 ô số; 1.2 dời `#cg-ov-sd`; 1.3 có 5 link chính sách; thêm "Nhận định lưu trữ · 09/10/2026".
- **Chart cũ:** cả 134 ở route/id cũ. Chỉ dời node cùng pane (`#cg-ov-sd`, `#ov-merge-cluster`, `#cg-ov-cycle`).
- **Ngoại lệ:**
  - `fixHeads()` (B4).
  - Không thêm `.sp-grp`.
  - Không đảo thứ tự đọc.
  - Thiếu phân khúc hàng rời/lỏng.
- **Lỗi cũ:**
  - UI: số 1.1–1.5 trùng; header Triển vọng ghi "02" lệch với sub-tab "01".
  - metadata: sparkline không tiêu đề.
  - source: cảng vụ chưa xác minh đơn vị.
  - scope: HAH liên ngành.
  - legacy: AI 09/10/2026.
- **Lỗi mới đã sửa:** đầu pane Triển vọng bị đẩy xuống.
- **Test:** strict PASS; Playwright 8 lượt `report()=[]`; tràn 390px = 0.
- **Chưa kiểm (NOT_VERIFIED):** Back/Forward; export/Phóng to trên twin; Analyst.
- **Analyst duyệt:** nhãn 5 phân khúc, 6 biến 1.1, câu hỏi.

### 5.02 Vận tải biển (Van-tai-bien): PASS
- **Đã chuyển:**
  - 10 `.sp-head`.
  - 0.1: 4 link.
  - 0.2: selector 4 phân khúc với 13 twin; dời thẻ Mô hình khai thác tàu vào mục.
  - 0.3: 5 link.
  - 0.4: link sang Tài chính.
  - Triển vọng: 1.1 có 8 ô số; 1.3 có 6 link chính sách; thêm "Nhận định lưu trữ · 10/10/2026".
  - `ship-frame.js`: thêm `num` tùy chọn để chỉ đổi số hiển thị.
- **Chart cũ:** giữ tại chỗ; +11 tham chiếu.
- **Ngoại lệ:**
  - Không có lớp luồng.
  - Không có pane Vận hành DN.
  - FBX chỉ có link.
  - Ẩn thanh Số kỳ ở `#pane-mt1`.
- **Lỗi cũ:**
  - missing: HARPEX, Suez/Cape.
  - metadata: TCE thiếu dòng nguồn.
  - scope: ngày AI lệch (10/10 so với 28/10).
- **Lỗi mới đã sửa:** thanh Số kỳ ở Tổng quan làm mất token recap.
- **Test:** strict PASS.
- **Chưa kiểm (NOT_VERIFIED):** chip 0.2 cuộn; twin export; Guest/Analyst.
- **Analyst duyệt:** nhãn chặng cước ở "Sản xuất"; ngày gốc nhận định.

### 5.03 Hàng không (Hang-khong): PASS
- **Đã chuyển:**
  - 0.2: dời ma trận 7 mô hình vào mục; selector 6 mô hình có twin.
  - 0.3: selector Năng lực & kết quả.
  - 0.4: link Bản đồ cảng.
  - Triển vọng: 1.1 có 8 ô số; 1.2 Long Thành/tàu bay; 1.3 có 3 link.
  - `.sp-head` cho 01–06.
- **Chart cũ:** 113/113 tại chỗ; +24 twin.
- **Ngoại lệ:**
  - Ẩn Số kỳ chung ở Tổng quan (`sector-present-hk.css`, B2).
  - NCS·MAS không có segment.
  - "Hàm ý/Kiểm tiếp" để tại chỗ.
- **Lỗi mới đã sửa:** `numbers_lost` do Số kỳ rò.
- **Test:** strict PASS (chạy 2 lần).
- **Chưa kiểm (NOT_VERIFIED):** chế độ tối, Back/Forward, export.
- **Analyst duyệt:** 6 mô hình, 8 biến, có chuyển Hàm ý vào khối lưu trữ không.

### 5.04 Nông nghiệp (Nong-nghiep): PASS
- **Đã chuyển:**
  - Giữ 0.1–0.3 (selector 3 chế độ sẵn có).
  - Thêm 0.4 Cơ cấu & kết quả (5 ô số, 7 link) và 0.5 Vùng & doanh nghiệp.
  - Triển vọng: 1.1 và 1.2 mới; đổi nhãn 2.2 thành 1.3 và 2.1 thành 1.4; thêm "Nhận định lưu trữ · 30/11/2026".
  - `nn-present.js` xếp đầu pane.
- **Chart cũ:** 157/157 tại chỗ; chỉ dùng link (không có model).
- **Ngoại lệ:**
  - Không thêm phụ đề/`.sp-grp`.
  - Không có bản đồ tọa độ.
  - Luận điểm AI để trong `#sectorAssessment`.
- **Lỗi cũ:**
  - metadata: số Triển vọng gốc 2.x.
  - source: 5/6 tỉnh "chưa có số".
  - scope: cây chưa có mã thuần ngành.
- **Lỗi mới đã sửa:**
  - 2 href ô số sai pane (QA).
  - Cache-buster config (Phase D).
- **Test:** compare PASS; strict chỉ cảnh báo minor `2.1`/`2.2` (đổi nhãn có chủ đích).
- **Analyst duyệt:** đổi nhãn số, khối lưu trữ.

### 5.05 Cao su (Cao-su): PARTIAL
- **Đã chuyển:**
  - 7 `.sp-head`.
  - 7 link "Xem ở Bức tranh ngành" ở 0.1–0.4.
  - Triển vọng 1.1: 3 ô số giá.
- **Chart cũ:** 146/146 tại chỗ.
- **Ngoại lệ (blocker):**
  - Chưa có pane 01 Toàn ngành (B1).
  - Chưa có selector 0.2, vì 0.1–0.3 là SVG tĩnh.
  - Chỉ 3 ô số, vì các pane khác dựng lười.
- **Lỗi cũ:**
  - missing: 2 thẻ Ba biến hiện "Chưa đọc được số"; Comtrade cũ.
  - legacy: Hàm ý chưa đóng khung.
  - scope: tile Leaflet CDN.
- **Test:** strict PASS.
- **Chưa kiểm (NOT_VERIFIED):** ảnh tối/390; Guest/Analyst; tile bản đồ.
- **Analyst duyệt:** có dựng 01 Toàn ngành (đổi `?sub=`) không.

### 5.06 Dệt may (Det-may): PASS
- **Đã chuyển:**
  - 0.1: thêm link theo khâu; click khâu sẽ chọn 0.2 (`textile-present-nav.js`).
  - 0.2 mới (selector 4 khâu): dời bảng CMT/FOB/ODM/OBM vào chặng May.
  - Đổi số: 0.3 là XNK (cũ 0.2); 0.4 là Vị trí DN (cũ 0.3).
  - Triển vọng: 1.1 (2 ô số + 4 link), 1.3; thêm "Nhận định lưu trữ · 08/10/2026".
  - Pane 03 đổi thứ tự thành Sản xuất → Đầu vào → Đầu ra (`textile-frame.js`, id giữ nguyên).
- **Chart cũ:** 129/129; 8 khóa ánh xạ lại.
- **Ngoại lệ:**
  - Pane 02 giữ thứ tự cũ.
  - Không có twin.
  - Không có chip theo phân khúc.
- **Lỗi cũ:**
  - metadata: ngày dm-02 lệch (08/10 so với 28/10).
  - missing: sub-tab 02–04 không có ô số.
  - scope: 12 DN so với 8 mã.
- **Lỗi mới đã sửa:**
  - Trùng `.sp-chip` ở khung chính sách.
  - Đầu pane Triển vọng bị đè.
- **Test:** strict PASS.
- **Chưa kiểm (NOT_VERIFIED):** 390px Tổng quan/Bức tranh, tối Bức tranh.

### 5.07 Cá tra (Ca-tra): PARTIAL
- **Đã chuyển:**
  - 7 `.sp-head`.
  - 0.4 mới: chặng chuỗi (4 chặng, 3 ô số, link).
  - Nhãn nhóm Triển vọng.
  - 1.4: 6 link mốc chính sách.
  - Link chỉ báo VN.
- **Chart cũ:** 143/143 tại chỗ.
- **Ngoại lệ:**
  - Không có twin.
  - Số 0.2/0.3 cũ giữ nguyên, nên chuỗi chặng nằm ở 0.4.
  - Không có khối lưu trữ, vì nhận định nằm trong ⓘ.
  - Không có 1.2.
- **Lỗi cũ:**
  - scope: sơ đồ nhắc tôm.
  - missing: thị phần đến 10T/2024.
  - metadata: số mục Chính sách không liên tục; 03 giữ tên tiếng Anh.
  - UI: lỗi `reading 'last'` có sẵn.
- **Test:**
  - compare báo 1 hash IUU trôi theo `Date.now()`; Phase D xác minh độc lập (khóa giờ, so `wt-doc-dien` với worktree) là giống hệt.
  - Chưa kiểm (NOT_VERIFIED): deep-link bằng test riêng, Back/Forward, export.
- **Analyst duyệt:** đặt chuỗi ở 0.4; thứ tự pane 04.

### 5.08 Tôm (Tom): PASS
- **Đã chuyển:**
  - 0.2: selector 3 tuyến × chặng (link + ô số).
  - 0.3: ô số + 4 link.
  - 0.4: chip FMC/MPC/CMX.
  - Triển vọng: 1.1 có 5 ô số; 1.2 có link Kế hoạch; 1.3 có 5 link; thêm "Nhận định lưu trữ · 09/10/2026".
  - Bức tranh 03 FMC chia thành 3.1–3.4 (dời node cùng pane).
- **Chart cũ:** 104/104.
- **Ngoại lệ:**
  - Không có lớp luồng, không có twin.
  - Ô số dính đơn vị (B8).
  - Không gập ghi chú.
- **Lỗi cũ:**
  - missing: Ba biến hiện "—".
  - metadata: chart thị trường xuất hiện 2 lần.
  - scope: số XK là toàn thủy sản.
- **Lỗi mới đã sửa:**
  - Selector archive.
  - Ô Cà Mau.
  - Cache-buster (Phase D).
- **Test:** strict PASS.

### 5.09 Phân bón (Phan-bon): PASS
- **Đã chuyển:**
  - 7 `.sp-head`.
  - 0.1 và 0.2: thêm link.
  - 0.3 mới: selector 4 loại phân × 3 chặng (ô số + link).
  - Năng lực 1.1: thêm 3 link.
  - Triển vọng: 6 ô số.
  - `sector-present-pb.css` ẩn ô số rỗng (sửa theo QA).
- **Chart cũ:** 149/149.
- **Ngoại lệ:**
  - Không có twin, không có `.sp-grp`, không đảo thứ tự.
  - Không có pane Chính sách (đúng blueprint).
  - Hàm ý để tại chỗ.
- **Lỗi cũ:**
  - UI: 1.1 trùng.
  - missing: Ba biến "Chưa đọc được số"; Comtrade TQ dừng T12/2024.
  - source: công suất nhập tay.
- **Test:** strict PASS.
- **Rủi ro:** B7.

### 5.10 Hóa chất (Xut-clo): PARTIAL
- **Đã chuyển:**
  - 0.2 mới: selector P4/Xút/Clo × chặng.
  - 0.3 mới: twin xc-58, xc-60 + link.
  - Triển vọng: link từng thẻ; Hàm ý ×3 vào "Nhận định lưu trữ · 30/11/2026"; 1.2 Nghi Sơn; 1.3 có 5 link.
  - `sector-present-prebuild.js` dựng sẵn sub-tab rồi trả về trạng thái ban đầu.
- **Chart cũ:** 114/114; +4 twin.
- **Blocker:**
  - Không có pane 01 Toàn ngành (B1).
  - Không có 0.4 (không có tọa độ).
  - Twin chart theo thời gian bị hạn chế (B2).
  - Không có phụ đề sub-tab.
- **Lỗi cũ:**
  - metadata: thẻ 1/2 "Chưa đọc được số".
  - scope: BCTC toàn DN.
  - source: Nghi Sơn dựa báo cáo môi giới/báo chí.
- **Test:** strict PASS.
- **Analyst duyệt:** ngày gốc 30/11/2026 (lấy từ git).

### 5.11 Đường (Sugar): PASS
- **Đã chuyển:**
  - 0.1: dời `sugar-vc` vào mục + link.
  - 0.2: selector 4 tuyến × chặng (twin/link, chip mã).
  - 0.3: cân đối và giá.
  - 0.4: dời ma trận `sugar-vc-co`.
  - Triển vọng: link biến; 1.2 dự báo niên vụ (twin); 1.3 link chính sách.
- **Chart cũ:** 119/119; +16 twin.
- **Ngoại lệ:**
  - Không đảo thứ tự, không có lớp luồng.
  - `of-rest` để ẩn.
  - Hàm ý để tại chỗ.
- **Lỗi cũ:**
  - missing: giá mía chỉ có 1 nhà máy; nhiều ô "—".
  - source: Yahoo SB=F, ước tính lậu VCBS.
  - legacy: AI 18/11/2026 (ẩn).
- **Test:** strict PASS.

### 5.12 Sữa (Sua): PASS
- **Đã chuyển:**
  - 7 `.sp-head`.
  - Nhãn nhóm 01.
  - 0.1: "Đọc tiếp từ sơ đồ" (8 link).
  - 0.2: selector 4 tuyến (twin + ô số).
  - 0.3: 4 chặng phạm vi.
  - 0.4: đàn bò trang trại.
  - Triển vọng: 1.2, 1.3; Hàm ý vào "Nhận định lưu trữ · 30/11/2026".
- **Chart cũ:** 130/130; +17 twin.
- **Ngoại lệ:**
  - Chưa đảo thứ tự.
  - Không có chip href.
  - Thanh Số kỳ chung ẩn ở Tổng quan; luật này Phase D chuyển sang `sector-present-sua.css`.
- **Lỗi cũ:**
  - metadata: nhãn KPI lặp.
  - missing: 2.3–2.4 "Chưa có nguồn thay thế Wi".
  - scope: ticker dùng chung với Bia.
- **Test:** strict PASS (chạy lại sau Phase D).

### 5.13 Bia (Bia): PASS
- **Đã chuyển:**
  - 9 `.sp-head`.
  - 0.2: 5 link chặng.
  - 0.3: 3 ô số cơ cấu.
  - 0.4: link thị phần.
  - Triển vọng: 1.1 có 7 ô số; 1.2/1.3 link; 4 thẻ luận điểm vào "Nhận định lưu trữ · 27/11/2026".
  - Nhãn nhóm 01; link Chu kỳ/Tài chính.
- **Chart cũ:** 138/138 tại chỗ.
- **Ngoại lệ:**
  - Không có twin, không có selector 2 cấp, không có lớp luồng.
  - Đánh số engine không liền.
- **Lỗi cũ:**
  - missing: malt/XNK đến 2023.
  - source: "Chưa có nguồn thay thế Wi".
  - scope: số SAB 2023.
- **Test:** strict PASS.
- **Analyst duyệt:** ngày gốc 27/11/2026 (lấy từ git).

### 5.14 Chăn nuôi (Chan-nuoi): PARTIAL
- **Đã chuyển:**
  - 0.1: link theo khâu.
  - 0.2: selector 3 phân khúc × chặng (link, chip).
  - Triển vọng: link biến; Hàm ý ×3 vào "Nhận định lưu trữ · 30/11/2026"; 1.2/1.3 link.
  - Bức tranh: nhãn nhóm Định giá/Cạnh tranh.
- **Chart cũ:** 105/105 tại chỗ.
- **Blocker:**
  - B1 (pane 01 Toàn ngành).
  - B3 (thứ tự đọc).
  - Đã bỏ twin vì B2.
- **Lỗi cũ:**
  - UI: 1.1 trùng.
  - missing: `#rf-sources` không hiện; nhập khẩu đến 8T/2026; giá ba miền ~38 ngày.
  - source: giá ngày Báo Hà Tĩnh.
- **Lỗi mới đã sửa (Phase D):** khối lưu trữ bọc nhầm "Kiểm tiếp" và nhân đôi (xem §2).
- **Test:** strict PASS sau sửa.

### 5.15 Dược & y tế (Duoc): PASS
- **Đã chuyển:**
  - 0.1: dời `duoc-01` + 5 link.
  - 0.2: selector 5 phân khúc.
  - 0.3: 5 ô số.
  - 0.4: dời chuỗi GMP (`duoc-gmp`).
  - Triển vọng: 1.1 có 6 ô số; 1.2 link; 1.3 dời Lịch 12 tháng; "Nhận định lưu trữ · 12/10/2026".
  - Nhãn nhóm Bức tranh; 4 link "Xem cùng chỉ tiêu ở …".
- **Chart cũ:** 183/183.
- **Ngoại lệ:**
  - Không có twin.
  - 3 phân khúc chỉ có link.
  - Không có pane Vận hành DN.
- **Lỗi cũ:**
  - UI: `price-index.json` request failed.
  - missing: ghi chú "chưa xác nhận".
  - scope: mẫu DN nhỏ.
- **Lỗi mới đã sửa:**
  - `.sp-chip` trùng tên lớp.
  - Khung vỡ lưới 2 cột.
- **Test:** compare PASS (strict PASS).

### 5.16 Viễn thông (Vien-thong): PASS
- **Đã chuyển:**
  - 7 `.sp-head`.
  - 0.3 mới: selector 3 phân khúc (link).
  - 0.4 Quy mô & kết quả (5 link).
  - Triển vọng: 1.1 (5 link) và 1.2 Lịch văn bản (6 link).
  - Link Tài chính/Chu kỳ.
  - Glue `SectorPresent.go()` cho nhóm lồng Chính sách.
- **Chart cũ:** 88/88.
- **Ngoại lệ:**
  - Không có twin; KPI ẩn nên chỉ có link.
  - Không có "Dịch vụ ứng dụng".
  - Số cũ 0.2/2.1 do engine.
  - Không có khối lưu trữ.
- **Lỗi cũ:**
  - missing: không có ARPU.
  - source: báo chí.
  - metadata: 3 phạm vi doanh thu FOX.
  - legacy: Ba điểm kiểm chứng.
- **Test:** strict PASS.

## 6. Điểm analyst cần duyệt (chung)

1. Câu hỏi trung tính ở mọi `.sp-head` và mục mới 0.x/1.x. Toàn bộ do agent viết từ nhãn sẵn có.
2. Nhãn phân khúc/chặng và cách gom mã ở các selector 0.2/0.3: Cang-bien, Van-tai-bien, Hang-khong, Det-may, Ca-tra, Tom, Phan-bon, Xut-clo, Sugar, Sua, Chan-nuoi, Duoc, Vien-thong.
3. Ngày gốc của "Nhận định lưu trữ". Một số ngày suy từ git hoặc chú thích code chứ không phải ngày hiển thị:
   - Bia 27/11/2026;
   - Xut-clo, Sua, Chan-nuoi, Nong-nghiep 30/11/2026;
   - Van-tai-bien 10/10 hay 28/10/2026;
   - Det-may 08/10 hay 28/10/2026.
4. Có chuyển các "Hàm ý / Kiểm tiếp / Ba điểm kiểm chứng" còn tại chỗ vào khối lưu trữ không (Hang-khong, Cao-su, Phan-bon, Sugar, Vien-thong).
5. Thống nhất nhãn vai trò đầu pane 00/01 (§3.1).
6. Khối Đánh giá ngành vẫn "Chưa chấm điểm" ở 16/16 ngành. Không ngành nào tự điền.

## 7. Backlog (slot không có dữ liệu, không tạo khung rỗng)

- **Lớp luồng 0.1:** cần dữ liệu lớp theo node (16 ngành).
- **Twin ở Tổng quan:** cần `ChartTypes.model` cho 10 ngành chưa có (Nong-nghiep, Cao-su, Det-may, Ca-tra, Tom, Phan-bon, Bia, Chan-nuoi, Duoc, Vien-thong).
- **Bản đồ tài sản 0.4 có tọa độ:** chưa ngành nào trong 16 có dữ liệu ngoài Cảng và Hàng không.
- **Dữ liệu forward cho 1.2:** dự án, công suất, đơn hàng. Thiếu ở Det-may, Ca-tra, Tom, Phan-bon, Bia, Chan-nuoi. Timeline ngày hiệu lực cho 1.3 ở hầu hết ngành hiện chỉ là link tới module Chính sách.
- **Dữ liệu cụ thể từng ngành:**
  - Vận tải biển: HARPEX, Suez/Cape, tấn-dặm.
  - Đường: RE–đường thô, giá HFCS.
  - Sữa: kênh phân phối.
  - Viễn thông: ARPU.
  - Chăn nuôi: giá heo giống, đàn nái.
  - Hàng không: suất ăn NCS·MAS.
  - Cảng: hàng rời/lỏng.
  - Chi tiết từng ngành ở `sectors/<Folder>.md` §Backlog.


## 6. Phase C2 (14/12/2026): hoàn thiện 4 ngành PARTIAL

Lead cho phép thêm khóa sub-tab vào file cấu hình/engine riêng của ngành (không phải bản chép file dùng chung) để dựng pane "01 Toàn ngành", với điều kiện pane chỉ gồm chart/KPI đã có và route `?sub=<khóa>` cũ vẫn mở đúng pane.

- Cao su: thêm 01 Toàn ngành (link tới chart gốc), selector 0.2 Chuỗi mủ / Chế biến và tiêu thụ / Giá trị tài sản đất, đóng khung 3 đoạn "Hàm ý" vào Nhận định lưu trữ (30/11/2026). Mặc định Bức tranh mở 01 Toàn ngành.
- Cá tra: chuỗi chặng lên 0.2 (hai donut thành 0.3/0.4, giữ node); `capture.py` khóa đồng hồ bằng `clock.set_fixed_time` (B5 xong).
- Hóa chất: thêm 01 Toàn ngành (tab cũ 02–05), 0.4 dạng danh sách DGC/CSV/HVT chép từ chip sơ đồ 0.1 (không có tọa độ nên không dựng bản đồ), click 7 node sơ đồ 0.1 mở chart gốc trùng tên.
- Chăn nuôi: thêm 01 Toàn ngành đọc theo Kết quả → Nguyên nhân → Truyền dẫn (14 link tới chart gốc).

Kiểm độc lập của lead: capture HEAD 138c2db53 và bản sửa bằng cùng `capture.py`, `compare --strict`: 0 chart_missing, 0 chart_data_changed, 0 table_changed ở cả 4 ngành. Cá tra strict PASS. `numbers_lost` còn lại ở Cao su/Hóa chất/Chăn nuôi chỉ là số thứ tự mục/tab dịch +1 do thêm sub-tab đầu (1.10, 1.11, 2.10…) và dòng ngày của pane Giá cao su không còn hiện ở trạng thái mặc định (vẫn có khi mở `?sub=price`). `route_missing` của Cao su là URL trạng thái mặc định cũ; đã mở lại thủ công và đúng pane 02 Giá cao su.
