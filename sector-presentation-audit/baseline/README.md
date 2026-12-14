# Baseline & công cụ bảo toàn — refactor trình bày 16 ngành

Chủ sở hữu: Baseline & preservation tooling (`scripts/sector_presentation/`, thư mục này). Agent ngành **chỉ chạy**, không sửa các script và không ghi đè `before/`.

## Nội dung thư mục

| Đường dẫn | Nội dung |
|---|---|
| `before/<Folder>.json` | Snapshot runtime TRƯỚC refactor (snapshot `D:/Github/Repo-phan-tich-nganh/wt-doc-dien`, commit `0f69b37ce`) cho 16 ngành + `Dien` |
| `FILE_HASHES_BEFORE.json` | sha256 mọi file tracked trong 16 thư mục ngành, `Dien/`, `data/`, `scripts/` (trừ `scripts/sector_presentation/`), `assets/`, `Bank/`, `Bao-hiem/`, `Chung-khoan/`, `.gitlab-ci.yml` |
| `capture_before_*.log` | Log chạy baseline (số chart/bảng/anchor từng trang) |
| `vendor/chart-4.4.1.umd.min.js` | Chart.js 4.4.1 cache để capture không phụ thuộc CDN (đừng xóa: before/after phải dùng cùng file) |
| `../shots/before/<Folder>/` | Ảnh mỗi tab lớn (trạng thái mặc định) và mỗi sub-tab/tab lồng |

## Môi trường

Git Bash trên Windows. Luôn đặt trước khi chạy python:

```bash
export PYTHONIOENCODING=utf-8 PYTHONUTF8=1
cd D:/Github/Repo-phan-tich-nganh/wt-sector-present
```

Mỗi agent dùng **port riêng được giao** (baseline dùng 8980–8984). Mỗi trang mất ~1,5–4 phút.

## 1. Snapshot AFTER cho trang của bạn

```bash
python scripts/sector_presentation/capture.py \
  --root D:/Github/Repo-phan-tich-nganh/wt-sector-present \
  --pages Cang-bien \
  --out sector-presentation-audit/baseline/after \
  --shots sector-presentation-audit/shots/after \
  --port <PORT_CUA_BAN>
```

`capture.py` mở `<Folder>/index.html?lazy=0`, ép `content-visibility:visible`, cuộn hết trang, đi qua mọi tab lớn (theo thanh tab đã dựng lại runtime bởi `research-layout.js`), mọi sub-tab/tab lồng. Ở **Tổng quan ngành** và **Bức tranh ngành** nó bấm từng lựa chọn của mọi segment/chip/nút chọn và từng option của mọi `<select>` (mỗi lựa chọn một lần rồi trả về lựa chọn gốc); các tab khác chỉ bấm sub-tab. Không bấm: thanh công cụ chart (Bảng/Tùy chỉnh/Cột/Từ 0/Số liệu/legend), Phóng to/Ghép/Chia sẻ, ⓘ, kéo-thả, link `<a>`; chặn điều hướng sang trang khác và `window.open`.

Ghi cho từng trang:
- `charts`: mỗi instance (Chart.js qua `Chart.instances`, SVG lớn, canvas không phải Chart.js, khối gantt/heatmap DOM). Khóa = `tab|sub-pane|kind|<canvas id | card id | #thứ-tự trong sub-pane>`. Mỗi trạng thái dữ liệu quan sát được: type, `labels_sha` + nhãn đầu/cuối, tiêu đề trục, mỗi dataset `{label, n, nulls, sha(JSON data), hidden}`; `ever_visible`; `titles`.
- `tables`: số dòng/cột, sha nội dung ô theo từng trạng thái.
- `anchors`: `ids`, `subs` (giá trị `data-sub`), `hrefs` nội bộ, `routes` (`?sub=…#mtN` quan sát được sau mỗi lần bấm).
- `text_numbers`: multiset token số trong text của 2 tab mục tiêu (lấy max theo trạng thái).
- `errors`: lỗi console/pageerror/HTTP ≥400/requestfailed; `clicked`, `subtabs_visited`, `stats`.

Tính ổn định: Chart.js vendor, chặn Google Fonts, cố định giờ hệ thống `--fixed-time 2026-12-14T09:00:00+07:00` và `Math.random`, tắt animation. Đã kiểm: chạy 2 lần độc lập Cang-bien và Sua rồi `compare.py --strict` → 0 khác biệt.

**Khi đổi vị trí/tiêu đề card**: khóa có thể đổi; `compare.py` tự ánh xạ theo sha1 dataset (báo `chart_remapped`, chỉ là thông tin). Gán `id` ổn định cho canvas/card mới là cách tốt nhất để giữ khóa.

## 2. So sánh với baseline

```bash
python scripts/sector_presentation/compare.py \
  sector-presentation-audit/baseline/before/Cang-bien.json \
  sector-presentation-audit/baseline/after/Cang-bien.json \
  --json sector-presentation-audit/baseline/after/Cang-bien.compare.json
echo "exit=$?"
```

(So nhiều trang một lúc: truyền hai thư mục `sector-presentation-audit/baseline/before sector-presentation-audit/baseline/after`.)

Exit ≠ 0 (FAIL) khi có: `chart_missing`, `chart_data_changed`, `dataset_hash_missing`, `chart_hidden_now` (trước từng hiển thị, sau không bao giờ hiển thị), `table_missing`, `table_changed`, `route_missing`, `sub_missing`, `numbers_lost` (token số ≥3 chữ số/thập phân/% bị giảm số lần xuất hiện), `capture_truncated`.
Cảnh báo (FAIL chỉ khi `--strict`): `id_missing`, `href_missing`, `numbers_lost_minor` (số 1–2 chữ số, số mục kiểu `1.1`), `new_errors`, `chart_state_changed`, `axis_title_changed`.
Thông tin: `chart_remapped`, `chart_added`, `table_remapped`.

Cách đọc:
- `chart_missing`/`dataset_hash_missing`: chart hoặc chuỗi biến mất → hoàn nguyên phần refactor gây ra.
- `numbers_lost` do đổi số thứ tự mục ("01"→"02") thường rơi vào nhóm minor; nếu token lớn mất do chuyển chữ sang tooltip/khối thu gọn thì vẫn phải còn trong DOM của tab mục tiêu (capture đọc cả text ẩn trong DOM).
- `id_missing`/`route_missing`: deep-link cũ hỏng → thêm alias.
- Chart/bảng chuyển từ Tổng quan/Bức tranh sang tab khác vẫn được ánh xạ vì so khớp theo sha toàn trang.

## 3. Hash file (data/khu vực cấm không bị đụng)

```bash
python scripts/sector_presentation/file_hashes.py \
  --root D:/Github/Repo-phan-tich-nganh/wt-sector-present \
  --check sector-presentation-audit/baseline/FILE_HASHES_BEFORE.json \
  --owned Cang-bien
```

FAIL nếu file trong `Dien/`, `data/`, `scripts/` (trừ `sector_presentation`), `Bank/`, `Bao-hiem/`, `Chung-khoan/`, `.gitlab-ci.yml`, hoặc file dữ liệu trong thư mục ngành (`*.json/*.csv/*.xlsx/*.parquet`, `*data*.js`, `*-data.js`) bị đổi/thêm/xóa; hoặc (khi có `--owned`) thư mục ngành khác bị đổi. `assets/` đổi chỉ cảnh báo (SHARED, thuộc owner shared layer). Lưu ý worktree dùng chung: thay đổi của agent khác cũng hiện ra — đọc nhóm OUT_OF_SCOPE trước khi kết luận.

## 4. Literal số trong source bị xóa/thêm

```bash
python scripts/sector_presentation/numeric_diff.py Cang-bien \
  --root D:/Github/Repo-phan-tich-nganh/wt-sector-present \
  --snapshot D:/Github/Repo-phan-tich-nganh/wt-doc-dien [--all]
```

So mọi file đã đổi của thư mục ngành với bản snapshot; liệt kê literal số bị XÓA (exit 1 → QA phải đối chiếu tay) và, với `--all`, số THÊM và nhóm số thứ tự mục. Bỏ qua file `.css`, `<style>`, `style="…"`, số có đơn vị CSS (px, em, rem, vh, s, ms, deg…), `%` trong ngữ cảnh CSS (`:50%`, `(-50%`), màu hex, `?v=` cache-buster. Số di chuyển trong cùng file không bị báo (multiset); số chuyển sang file khác bị báo xóa ở file cũ và thêm ở file mới — đọc cả hai.

## Quy trình tối thiểu cho agent ngành (sau mỗi lần sửa)

1. `capture.py` AFTER cho trang của mình (port riêng).
2. `compare.py before/<Folder>.json after/<Folder>.json` → phải PASS; xem cả nhóm warn.
3. `file_hashes.py --check … --owned <Folder>` → không có PROTECTED.
4. `numeric_diff.py <Folder>` → mọi số bị xóa phải giải thích được (đã chuyển chỗ, vẫn còn ở file/DOM khác).
5. Xem ảnh `shots/after/<Folder>/` cạnh `shots/before/<Folder>/`.

Giới hạn đã biết: capture không bấm nút trong thanh công cụ chart (Bảng/Tùy chỉnh/kiểu chart/legend) và không thử tổ hợp nhiều bộ lọc cùng lúc (chỉ từng lựa chọn một, từ trạng thái mặc định); không kiểm back/forward, export, theme, responsive — các mục đó cần test tương tác riêng ở Phase D. Ảnh chụp theo bề rộng 1440px.

## Số liệu baseline (snapshot `0f69b37ce`, chạy 14/12/2026)

Số "chart instance" = số khóa khác nhau quan sát được qua mọi tab/sub-tab/lựa chọn (gồm cả instance chỉ hiện khi bấm). Hóa chất = thư mục `Xut-clo`.

| Ngành | Chart instance (Chart.js/SVG/canvas/DOM) | trong Tổng quan + Bức tranh | Trạng thái dữ liệu | Dataset sha | Bảng | id | data-sub | route | href | token số (2 tab) | Lỗi |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Cang-bien | 134 (114/13/7/0) | 47 | 206 | 394 | 42 | 351 | 15 | 20 | 20 | 2544 | 4 |
| Van-tai-bien | 145 (124/14/7/0) | 58 | 175 | 395 | 59 | 386 | 14 | 19 | 34 | 2168 | 4 |
| Hang-khong | 113 (88/18/7/0) | 49 | 157 | 328 | 33 | 317 | 12 | 18 | 44 | 1617 | 4 |
| Nong-nghiep | 157 (139/11/7/0) | 40 | 242 | 581 | 25 | 255 | 9 | 20 | 54 | 1934 | 4 |
| Cao-su | 146 (125/12/9/0) | 57 | 225 | 484 | 12 | 173 | 7 | 18 | 27 | 1318 | 4 |
| Det-may | 129 (94/28/7/0) | 47 | 226 | 354 | 47 | 324 | 11 | 19 | 6 | 3983 | 4 |
| Ca-tra | 143 (130/6/7/0) | 76 | 191 | 458 | 29 | 307 | 11 | 19 | 12 | 1370 | 5 |
| Tom | 104 (85/5/14/0) | 40 | 129 | 267 | 27 | 225 | 9 | 14 | 10 | 3330 | 4 |
| Phan-bon | 149 (114/27/7/1) | 76 | 250 | 350 | 13 | 179 | 7 | 16 | 16 | 2387 | 4 |
| Xut-clo | 114 (93/14/7/0) | 51 | 149 | 285 | 16 | 165 | 5 | 16 | 17 | 1373 | 4 |
| Sugar | 119 (96/16/7/0) | 58 | 164 | 314 | 23 | 287 | 9 | 16 | 16 | 20111 | 4 |
| Sua | 130 (89/23/7/11) | 69 | 181 | 283 | 32 | 270 | 10 | 14 | 24 | 2040 | 4 |
| Bia | 138 (95/25/7/11) | 78 | 202 | 319 | 50 | 322 | 13 | 15 | 35 | 3934 | 4 |
| Chan-nuoi | 105 (83/15/7/0) | 41 | 180 | 408 | 34 | 252 | 9 | 15 | 29 | 12521 | 4 |
| Duoc | 183 (164/12/7/0) | 123 | 558 | 1095 | 24 | 298 | 12 | 21 | 13 | 4785 | 5 |
| Vien-thong | 88 (68/13/7/0) | 30 | 108 | 247 | 20 | 155 | 1 | 16 | 7 | 1462 | 4 |
| Dien (tham chiếu) | 142 (116/12/14/0) | 59 | 271 | 517 | 67 | 363 | 1 | 25 | 28 | 6232 | 4 |

Lỗi có sẵn ở baseline (không do refactor): mọi trang có `journal.json` 404 + `net::ERR_FAILED` (file nhật ký không có khi phục vụ local) và `pageerror: e.target.closest is not a function`; Ca-tra thêm `Cannot read properties of undefined (reading 'last')`; Duoc thêm `requestfailed: /data/pharma/tender/price-index.json`. `compare.py` chuẩn hóa `?t=<timestamp>`.

Kiểm ổn định: Cang-bien, Sua (2 lần, kể cả khi 4 tiến trình chạy song song) và Duoc (2 lần) → `compare.py --strict` 0 khác biệt.
