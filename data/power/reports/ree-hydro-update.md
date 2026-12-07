# Cập nhật danh mục thủy điện hệ sinh thái REE (07/12/2026)

Nội bộ, ngoài giao diện. Đầu vào: `data/raw/ree-hydro/ree_hydro_dataset_user_2026-12-07.csv` (18 dòng hoàn chỉnh, **bị cắt ở `REE_HYD_019,`** — không bịa dòng này).
Đối chiếu độc lập: `data/power/reports/ree-hydro-verification.md` (agent đối chiếu).

## 1. Vì sao bản đồ chỉ thấy 5 nhà máy REE
- Bản đồ thủy điện (`Dien/app/corp-map.js`, dữ liệu `data/corp-map-hydro.js`) lọc bằng `S.co.has(p.company)`: mỗi nhà máy chỉ có **một** `company` = chủ tài sản.
- Nhóm "REE" chỉ gồm 6 nhà máy có `company='REE'`: Srok Phu Miêng, Bình Điền, Nậm Ban 2, Đăk Nghé, Trà Khúc 2 (đang xây, thường bị bộ lọc trạng thái ẩn → còn 5) và Sử Pán 2.
- 12 nhà máy khác mà REE nắm lợi ích (Vĩnh Sơn, Sông Hinh, Thượng Kon Tum – VSH; Thác Bà, Thác Bà 2, Mường Hum, Bản Xèo – TBC; Thác Mơ, Đại Nga, Đắk Rơ Sa – TMP; Sông Ba Hạ – SBH; A Lưới – CHP; Đa Siat – SHP) nằm dưới mã công ty khác và đã có `holders` chứa REE nhưng bộ lọc **không đọc `holders`**.
- Hai nhà máy Đắk Rơ Sa chỉ có một dòng "tên chưa xác minh", không có công suất.
- Nguyên nhân là logic lọc + thiếu dữ liệu, không phải số sai trong từng dòng: tỷ lệ và công suất 16/18 dòng đã khớp dữ liệu có sẵn.

## 2. Thay đổi dữ liệu (chạy lại: `python scripts/build_ree_hydro_plants.py`)
- Mới `data/power/ree-hydro-plants.json` (nguồn sự thật cấp nhà máy): 18 nhà máy, 1.227,1 MW (100%), **522,1 MW quy đổi theo sở hữu REE**. Mỗi dòng có `attributable_mw = capacity_mw × pct / 100`, `source`, `updated_at`, `status` (hỗ trợ operating | under_construction | divested; hiện đều operating).
- `data/corp-map-hydro.js` (vá, không đổi dữ liệu khác): mỗi nhà máy trong dataset có `p.ree = {plant_id, company_code, asset_owner, province_current, province_legacy, locality_reference, capacity_mw, effective_pct, ownership_type, ownership_vi, status, attributable_mw, in_user_dataset, updated_at}`; `holders` có dòng REE với tỷ lệ của dataset; `p.prov` dạng "Tỉnh hiện tại (trước đây tỉnh cũ)"; thêm khối `d.ree_ecosystem` (danh sách id, nhà máy ngoài dataset, ghi chú).
- Thêm nhà máy mới trên bản đồ: **Đắk Rơ Sa 2** (2,4 MW). Đổi tên "tên nhà máy chưa xác minh" thành **Đắk Rơ Sa** (7,5 MW).
- `data/power/plants/ownership.json`: hai dòng placeholder (Mỹ Hưng Tây Nguyên → **Thủy điện Đại Nga 10 MW**, Đăkrơsa → **Đắk Rơ Sa 7,5 MW** + dòng **Đắk Rơ Sa 2 2,4 MW**) cho cả REE và TMP; stake REE Đại Nga 42,595896, Đắk Rơ Sa 26,076771. `overrides.json` đổi tên khớp, bỏ override dup không còn cần. `data/power-plants.json/.js` và `power-plant-summary.js` dựng lại bằng `scripts/build_power_plants.py` (504 nhà máy; chỉ các dòng trên đổi).
- Khớp tổng: TMP 150 + Đại Nga 10 + Đắk Rơ Sa 7,5 + Đắk Rơ Sa 2 2,4 = 169,9 ≈ 170 MW của model REE.

## 3. Nhà máy REE trong dữ liệu có sẵn nhưng KHÔNG có trong dataset người dùng (giữ nguyên, `ree.in_user_dataset=false`)
Sử Pán 2 (34,5 MW, 35%, liên kết), Trà Khúc 2 (30 MW, đang xây, 99,99%), Đa Dâng 2 (34 MW) và Đa M'bri (75 MW) (SHP, REE 11,09% gián tiếp, cùng cụm với Đa Siat). Cần quyết: đưa vào danh mục hay loại; đáng chú ý Sử Pán 2 và Trà Khúc 2 có thể là phần của dòng 019 bị cắt (không khẳng định).

## 4. Lệch dataset – dữ liệu có sẵn (không tự sửa các bảng đo cái khác)
- Thác Bà 2: dataset 35,60% "subsidiary"; chuỗi TBC 60,42% × 49% = 29,6% — cần xác nhận (BCTN REE sơ đồ ghi 35,6% theo agent đối chiếu).
- Thác Mơ: dataset 150 MW; model REE 170 MW (gồm Đại Nga + Đắk Rơ Sa); map giữ 150 MW.
- Đắk Rơ Sa / Đắk Rơ Sa 2: tỷ lệ 26,076771% = 42,63% × 61,17% chưa có nguồn công bố độc lập (agent đối chiếu: chưa xác minh).
- VSH 52,58% là REE Energy; PGV 30,55% ở cùng nhà máy là liên kết khác, không cộng trùng.
- Đại Nga 42,595896 vs 42,6 (làm tròn), Đắk Rơ Sa 26,076771 vs 26,08.
- Tỉnh: dataset dùng tỉnh hiện tại sau sáp nhập (Gia Lai, Quảng Ngãi, Đắk Lắk, Lâm Đồng, Đồng Nai, Huế…) + `province_legacy`; bản đồ hiển thị cả hai.

## 5. Tọa độ
- Đắk Rơ Sa và Đắk Rơ Sa 2 dùng chung tọa độ OSM way 1466065800 (cụm Đăkrơsa, 14,7471; 107,8358), **chưa xác định tổ máy nào**; ghi chú tại `coord.note` và override. Không đoán thêm.
- `data/power/ree-hydro-coords.json` (agent tọa độ) chưa có lúc chạy; nếu có, nạp vào `corp-map-hydro.js` qua script này (mở rộng bước vá).

## 6. UI cần đọc (không sửa trong lượt này)
- Bộ lọc REE trên bản đồ (`Dien/app/corp-map.js`, `corp-map-hydro.js`): chọn nhà máy bằng `p.ree` (hoặc `d.ree_ecosystem.dataset_plants` + `extra_plants`) thay vì `p.company === 'REE'`; giữ màu theo chủ tài sản hoặc theo `ownership_type`.
- Popup: hiển thị `ree.ownership_vi`, `effective_pct`, `attributable_mw`, `province_current`/`province_legacy`, `locality_reference`; bỏ nhà máy không có `lat/lon` khỏi bản đồ nhưng đếm trong tổng (hiện không còn nhà máy nào thiếu tọa độ).
- Tổng REE: 18 nhà máy, 1.227,1 MW (100%), 522,1 MW quy đổi (công ty con 9 nhà máy, liên kết 5, gián tiếp 3, thiểu số 1: xem `totals.by_ownership_type`).
- `Dien/app/power-ree-detail.js` đọc `data/hydro-ree.js` (model REE, 13 nhóm theo mã công ty): không đổi, vẫn "số 100% nhà máy, không cộng với VSH/TBC…".

## Tọa độ (gộp 07/12/2026, `scripts/build_ree_hydro_plants.py` đọc `data/power/ree-hydro-coords.json`)

- Quy tắc: nhà máy chưa có tọa độ → điền từ tra cứu mới (chỉ Đắk Rơ Sa 2: 14.7135, 107.8211, xấp xỉ). Nhà máy đã có tọa độ → GIỮ NGUYÊN, không dời marker. Cả 18 nhà máy đều có lat/lon trên bản đồ (bản đồ chung 50 nhà máy, không đổi số lượng).
- Schema UI đọc (trong `p.ree` của từng nhà máy trong `data/corp-map-hydro.js`, chỉ có với dòng `in_user_dataset=true`):
  - `coord_precision`: `'exact'` | `'approx'` (UI nên chú thích "vị trí xấp xỉ" khi `approx`; hiện 11 approx, 7 exact)
  - `coord_needs_verification` (bool, 10 nhà máy), `coord_source` (chuỗi nguồn), `coord_alt_km` (lệch km giữa tọa độ bản đồ và điểm tra mới; null nếu vừa điền), `coord_kept_existing` (bool)
  - `p.lat/p.lon/p.approx/p.coord` vẫn là chỗ bản đồ đọc như cũ.
- Bất đồng cần người dùng quyết (không dời marker): `data/power/reports/ree-hydro-coords-conflicts.md` — tọa độ lệch >0,5 km (chỉ Sông Ba Hạ, 4,85 km) và các điểm thay thế từ nguồn khác (A Lưới 22,9 km, Thượng Kon Tum 21 km, Đại Nga 10,5 km, Sông Hinh 8 km, Mường Hum 3,7 km…).
- Ghi chú: C chọn Sông Ba Hạ 13.0226, 108.9039 nhưng bản đồ đang giữ 13.0653, 108.9129 (lệch 4,85 km); Đắk Nghé: dataset ghi xã Măng Cành, bản đồ đặt theo tâm xã Đăk Kôi (cách khoảng 13 km), chỉ có tọa độ xấp xỉ.
