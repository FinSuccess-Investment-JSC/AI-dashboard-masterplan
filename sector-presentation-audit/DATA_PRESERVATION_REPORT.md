# DATA_PRESERVATION_REPORT: bằng chứng bảo toàn dữ liệu (16 ngành + Điện)

Ngày 14/12/2026. Worktree `wt-sector-present` (nhánh `sector-presentation-16`, chưa commit) so với snapshot chỉ đọc `wt-doc-dien` (commit `0f69b37ce`). Mọi số dưới đây lấy từ lần chạy thật của Phase D, không ước lượng.

## 1. Công cụ và cách đo

| Lớp bằng chứng | Công cụ | File kết quả |
|---|---|---|
| Hash file | `scripts/sector_presentation/file_hashes.py`, sha256 mọi file tracked + file mới trong 16 thư mục ngành, `Dien/`, `data/`, `scripts/` (trừ `sector_presentation`), `assets/`, `Bank/`, `Bao-hiem/`, `Chung-khoan/`, `.gitlab-ci.yml` | `baseline/FILE_HASHES_BEFORE.json`, `baseline/FILE_HASHES_AFTER.json` (5.107 file) |
| Payload runtime | `capture.py`: Chart.js vendor cố định, giờ cố định `2026-12-14T09:00:00+07:00`, `Math.random` cố định, `?lazy=0`, ép `content-visibility`, đi mọi tab/sub-tab, bấm từng lựa chọn selector/chip/select ở Tổng quan và Bức tranh | `baseline/before/*.json`, `baseline/after/*.json` |
| So sánh | `compare.py` (thường và `--strict`): sha1 từng dataset, số điểm, số null, sha nhãn, tiêu đề trục, bảng, anchor/route/href/`data-sub`, token số trong chữ 2 tab mục tiêu, lỗi console | `baseline/after/<F>.compare.json`, `.compare.txt`, `.compare_strict.txt`, tổng hợp `baseline/after/_FINAL_SUMMARY.json` |
| Literal số trong source | `numeric_diff.py <F>` (mọi file đã đổi của ngành so với snapshot) | `baseline/after/<F>.numeric_final.txt` |
| Tích hợp runtime | `baseline/integration/integ.py` (link `.sp-*`, đích, thuật ngữ, `report()`, thanh Số kỳ) | `baseline/integration/integration_after.json` |

Capture after chạy trên cổng 8990–8995 lúc 12:28–12:34. Sua chạy lại lúc 12:45 và Chan-nuoi lúc 12:50, sau các sửa tích hợp ở §5.

## 2. Hash file: vùng cấm không đổi

`file_hashes.py --check FILE_HASHES_BEFORE.json` (toàn repo, không `--owned`): **RESULT: PASS**, không có file dữ liệu hay vùng bảo vệ nào bị đổi.

| Nhóm | Đổi/thêm/xóa |
|---|---|
| `data/` | 0 |
| `Dien/` | 0 |
| `Bank/`, `Bao-hiem/`, `Chung-khoan/` | 0 |
| `scripts/` (trừ `scripts/sector_presentation/`) | 0 |
| `.gitlab-ci.yml` | 0 |
| File dữ liệu trong 16 thư mục ngành (`*.json/*.csv/*.xlsx/*.parquet`, `*data*.js`, `*-data.js`) | 0 |
| `assets/` (SHARED) | 2 thêm: `assets/sector-present.css`, `assets/sector-present.js` (lớp trình bày, không có số liệu) |
| File trình bày trong 16 ngành (SECTOR) | 75 (20 sửa, 55 thêm), xem §5 |

`git diff --stat -- data Dien Bank Bao-hiem Chung-khoan scripts .gitlab-ci.yml` cho ra rỗng.

## 3. Payload, series, filter, chart count

Chart, bảng và dataset tính theo `capture.py`. Dataset sha là sha1 của từng dataset ở mỗi trạng thái quan sát được, kể cả trạng thái sau khi bấm từng lựa chọn bộ lọc. "Đổi dữ liệu" gồm `chart_data_changed` + `dataset_hash_missing` + `table_changed`.

| Ngành | Chart trước → sau | Thiếu | Thêm (tham chiếu) | Ánh xạ lại | Dataset sha trước → sau | Đổi dữ liệu | Bảng trước → sau (đổi) | Ẩn mới | Token số mất (lớn/nhỏ) | Lỗi console trước → sau (mới) | compare / strict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Cang-bien | 134 → 151 | 0 | 15 | 3 | 394 → 412 | 0 | 42 → 42 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS |
| Van-tai-bien | 145 → 156 | 0 | 11 | 0 | 395 → 395 | 0 | 59 → 59 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS |
| Hang-khong | 113 → 137 | 0 | 24 | 0 | 328 → 328 | 0 | 33 → 33 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS |
| Nong-nghiep | 157 → 157 | 0 | 0 | 0 | 581 → 581 | 0 | 25 → 25 (0) | 0 | 0/2 (`2.1`, `2.2`: nhãn số mục đổi thành 1.4/1.3) | 4 → 4 (0) | PASS / FAIL (chỉ minor) |
| Cao-su | 146 → 146 | 0 | 0 | 0 | 484 → 484 | 0 | 12 → 12 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS |
| Det-may | 129 → 129 | 0 | 0 | 8 | 354 → 354 | 0 | 47 → 47 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS |
| Ca-tra | 143 → 143 | 0 | 0 | 0 | 458 → 458 | 1 (đồng hồ, xem §4) | 29 → 29 (0) | 0 | 0/0 | 5 → 5 (0) | FAIL / FAIL (chỉ mục §4) |
| Tom | 104 → 104 | 0 | 0 | 0 | 267 → 267 | 0 | 27 → 27 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS |
| Phan-bon | 149 → 149 | 0 | 0 | 0 | 350 → 350 | 0 | 13 → 13 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS |
| Xut-clo | 114 → 118 | 0 | 4 | 0 | 285 → 303 | 0 | 16 → 16 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS |
| Sugar | 119 → 135 | 0 | 16 | 0 | 314 → 377 | 0 | 23 → 23 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS |
| Sua | 130 → 147 | 0 | 17 | 0 | 283 → 283 | 0 | 32 → 32 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS |
| Bia | 138 → 138 | 0 | 0 | 0 | 319 → 319 | 0 | 50 → 50 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS |
| Chan-nuoi | 105 → 105 | 0 | 0 | 0 | 408 → 408 | 0 | 34 → 34 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS |
| Duoc | 183 → 183 | 0 | 0 | 0 | 1.095 → 1.095 | 0 | 24 → 24 (0) | 0 | 0/0 | 5 → 5 (0) | PASS / PASS |
| Vien-thong | 88 → 88 | 0 | 0 | 0 | 247 → 247 | 0 | 20 → 20 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS |
| **Tổng 16 ngành** | **2.097 → 2.184** | **0** | **87** | 11 | | **0** | **486 → 486 (0)** | **0** | 0 lớn | 0 mới | |
| **Dien** (chỉ đọc) | 142 → 142 | 0 | 0 | 0 | 517 → 517 | 0 | 67 → 67 (0) | 0 | 0/0 | 4 → 4 (0) | PASS / PASS: **giống hệt** |

Cách đọc các cột:
- **Dataset sha tăng** ở Cang-bien, Xut-clo và Sugar: đó là trạng thái của bản vẽ lại ở Tổng quan, dùng cùng model và cùng binding với chart gốc. Không sha nào của trước bị mất. Hang-khong, Van-tai-bien và Sua có thêm instance nhưng tập sha không đổi, vì bản vẽ lại cho đúng sha của chart gốc.
- **Ánh xạ lại:** khóa đổi do đổi vị trí. Dữ liệu tìm thấy nguyên ở instance khác (Cang-bien: 3 sparkline đổi thứ tự; Det-may: 8 do đổi thứ tự pane 03).
- **Series, nulls, số điểm, nhãn trục, đơn vị:** `compare.py` so theo từng dataset, nên mọi mục `chart_data_changed`, `axis_title_changed` và `chart_state_changed` đều rỗng, trừ Ca-tra (§4).
- **Bộ lọc/period:** mỗi lựa chọn của mọi selector, chip và `<select>` ở hai tab mục tiêu đều được bấm từ trạng thái mặc định. Trạng thái dữ liệu trước nào cũng có ở sau, nên default và kết quả lọc không đổi.
- **Link cũ:** route, id, href nội bộ và `data-sub` cũ đều còn 100% ở 16 ngành và Điện. Danh sách đầy đủ ở bảng nghiệm thu của `SECTOR_REFACTOR_REPORT.md` §1.

## 4. Ngoại lệ đã xác minh: Ca-tra, hash IUU

`compare.py` báo `chart_data_changed` và `dataset_hash_missing` cho `mt2|policy>sf-mt2-iuu|chartjs|#0`, dataset 'Thời gian chịu thẻ vàng' (n=2).
- **Nguyên nhân:** điểm cuối thanh lấy `Date.now()` (`Ca-tra/app/pang-policy.js` dòng 284, file không đổi). Đồng hồ giả lập của `capture.py` vẫn chạy, nên giá trị trôi theo giờ chạy.
- **Xác minh độc lập ở Phase D** (`baseline/integration/iuu.py`): đóng băng giờ bằng `page.clock.set_fixed_time("2026-12-14T09:00:00+07:00")`, mở `?sub=policy&pol=iuu#mt2` trên cả hai root.
  - Trước (`wt-doc-dien`) và sau (`wt-sector-present`) đều cho `[{"x":1508716800000,"y":0},{"x":1797213600000,"y":0}]`, tức **GIỐNG HỆT**.
  - Dữ liệu không đổi. Đây là nhiễu đồng hồ của công cụ (blocker B5).

## 5. File đã đổi (`git status`, phân loại)

Mọi file đổi nằm trong 16 thư mục ngành (chỉ file trình bày), `assets/` (2 file lớp chung mới), `scripts/sector_presentation/` và `sector-presentation-audit/`.

**Sửa (tracked):**

| File | Loại thay đổi |
|---|---|
| `Bia`, `Ca-tra`, `Cang-bien`, `Cao-su`, `Chan-nuoi`, `Duoc`, `Hang-khong`, `Nong-nghiep`, `Phan-bon`, `Sua`, `Sugar`, `Tom`, `Vien-thong`, `Xut-clo` `/index.html` | Chỉ thêm thẻ `<link>/<script>` nạp lớp trình bày và cập nhật `?v=` |
| `Van-tai-bien/index.html` | Thẻ nạp + 1 luật CSS ẩn thanh Số kỳ chung ở `#pane-mt1` + `?v=` của `ship-frame.js` |
| `Van-tai-bien/app/ship-frame.js` | Thêm thuộc tính hiển thị `num` (ẩn số mục của 2 thẻ). Không đụng số liệu |
| `Det-may/index.html` | Thẻ nạp; thêm mục rỗng `#tov-sel` (khung selector 0.2); đổi số hiển thị 0.2 → 0.3 → 0.4; bỏ nhãn "0.4" của thẻ mô hình (thẻ dời vào chặng May) |
| `Det-may/app/textile-frame.js` | Thêm `#tov-sel` vào danh sách `take`; đổi thứ tự 3 nhóm của pane 03 (id `tx-q-*` và nội dung giữ nguyên) |
| `Det-may/app/textile-overview.css`, `textile-policy.css` | CSS trình bày (khóa xung đột `.sp-chip`) |

**Thêm (untracked):**
- 16 × `app/sector-present-config.js`: chỉ selector, nhãn, câu hỏi, link; không có số liệu.
- 16 × `app/sector-present.{js,css}`: bản chép nguyên văn `assets/`, trùng md5 với `assets/`.
- Phần bổ sung riêng ngành:
  - `Hang-khong/app/sector-present-hk.css`;
  - `Phan-bon/app/sector-present-pb.css`;
  - `Duoc/app/sector-present-duoc.css`;
  - `Sua/app/sector-present-sua.css` (Phase D);
  - `Nong-nghiep/app/nn-present.js`;
  - `Det-may/app/textile-present-nav.js`;
  - `Xut-clo/app/sector-present-prebuild.js`.
- `assets/sector-present.{js,css}`.
- `scripts/sector_presentation/` (công cụ capture/compare/hash).
- `sector-presentation-audit/` (tài liệu, baseline, ảnh).
- **Không commit:** `scratchpad/` ở gốc worktree (file nháp của agent: ảnh, script QA).

`numeric_diff.py`: 16/16 PASS, 0 literal số bị xóa ở mọi file đã đổi. Số thêm chỉ là số mục, id/khóa chart, kích thước và hash `?v=`.

## 6. Sửa trong Phase D và kiểm lại

| Sửa | File | Kiểm lại |
|---|---|---|
| Selector khối lưu trữ Chăn nuôi khớp trôi sang đoạn "Kiểm tiếp" sau mỗi lần áp lại (6 khối, `report()` 3 mục). Sửa thành `… p:not(.ov-ol-num):not(.ov-ol-next)` | `Chan-nuoi/app/sector-present-config.js` (+ `?v=` trong `index.html`) | 7 lượt đổi tab: luôn 3 khối, `report()=[]`, "Hàm ý" 6 lần (= trước sửa ở trạng thái đúng). Capture 12:50 + compare `--strict` PASS, numeric PASS |
| Luật ẩn Số kỳ của Sữa nằm trong bản chép lớp chung. Chuyển nguyên văn sang file riêng; bản chép trả về trùng `assets/` | `Sua/app/sector-present-sua.css` (mới), `Sua/app/sector-present.css`, `Sua/index.html` | Capture 12:45 + compare `--strict` PASS |
| `?v=` của config không khớp nội dung | `Nong-nghiep/index.html`, `Tom/index.html` | Mọi `app/*?v=` ở 16 trang khớp sha256[:12] |

Không có file dữ liệu, engine hay file ngoài phạm vi nào bị sửa trong Phase D.

## 7. NOT_VERIFIED (chưa kiểm được, không báo PASS)

- **Back/Forward trình duyệt** sau link `SectorPresent.go()`: chưa kiểm hệ thống ở cả 16 ngành. Cang-bien đo được trang dùng `replaceState`, giống baseline.
- **Export/Phóng to/Ghép/Chia sẻ ảnh, Bảng/Tùy chỉnh, legend** trên bản vẽ lại ở Tổng quan: chưa bấm từng nút. `capture.py` không bấm thanh công cụ chart.
- **Tổ hợp nhiều bộ lọc cùng lúc:** capture chỉ bấm từng lựa chọn một, xuất phát từ mặc định.
- **Vai Guest/Analyst** (`?edit=1`): chưa kiểm ở 16/16.
- **Theme tối và 390px:**
  - Agent ngành đo tràn ngang = 0 và `report()=[]`, nhưng chưa soi mắt đủ mọi ảnh. Phase D không xem lại ảnh; chỉ kiểm cấu trúc DOM bằng script.
  - Ảnh after mới nhất (1440px, sáng) ở `shots/after/<Folder>/`.
- **Tile bản đồ Leaflet (CDN):** bị chặn trong môi trường test (Cao-su 0.4, Cảng 0.4).
- **Trình duyệt thật của người dùng:** mọi kiểm thử dùng Chromium headless (Playwright).
- **Ca-tra:** deep-link cũ chưa có test riêng. Route vẫn được capture quan sát đủ (19/19).
- **Det-may:** đổi thứ tự pane 02 bị hoàn nguyên. Chưa xác định cảnh báo của capture lúc thử là hạn chế công cụ hay mất trạng thái thật.
