# Bản đồ vùng trồng cao su — dữ liệu đầu vào

Trang: `Cao-su/` › Tổng quan ngành › 00 Bản đồ ngành (`Cao-su/app/rubber-map.js`). Quy trình chung: `DASHBOARD_WORKFLOW.md` §53, §20.

## Dựng lại

```
python scripts/build_rubber_map.py            # sau khi sửa bất kỳ file .json nào dưới đây → data/rubber-map.js, data/rubber-map.json
python scripts/build_rubber_map_evidence.py   # → data/rubber/evidence.json
python scripts/check_evidence.py              # mọi dòng match có quote chứa số
python -m pytest tests/test_rubber_map.py
python scripts/build_rubber_map_geo.py --fetch   # chỉ khi đổi ranh giới hoặc lớp vệ tinh (cần tifffile, imagecodecs, numpy, pillow)
python scripts/prepare_release.py --version <id>
```

## File

| File | Nội dung | Nguồn chính |
|---|---|---|
| `country_statistics.json` | Số quốc gia: FAOSTAT (diện tích thu hoạch, sản lượng, cờ chất lượng `fao_flags`) và Việt Nam (VRA, Cục Thống kê; `primary=true` là số cả nước dùng cho năm đó) | FAOSTAT QCL 836; VRA; Cục Thống kê PX-Web |
| `region_statistics.json` | 4 vùng cao su của VRA (2021, 2023) và dòng `region_total` để kiểm tổng | Danh bạ doanh nghiệp cao su VRA, tr.156 |
| `province_statistics.json` | Số cấp tỉnh (63 tỉnh trước 01/07/2025), năng suất tự tính | Niên giám thống kê tỉnh |
| `company_plantations.json` | Nông trường, dự án, công ty thành viên; `province_ids` để tô bản đồ (không có tọa độ); `unverified_removed` | BCTN, BCTC doanh nghiệp |
| `land_conversion.json` | Dự án chuyển đổi đất cao su, trạng thái pháp lý; `unverified_removed` | Quyết định, CBTT, BCTC, báo chí trích số quyết định |
| `admin_boundary_crosswalk.json` | 63 tỉnh cũ → 34 tỉnh từ 2025, vùng thống kê | NQ 202/2025/QH15 |
| `data_sources.json` | Danh mục nguồn, giấy phép, dữ liệu còn thiếu | — |
| `sat-*.png` | Lớp vệ tinh đã chiếu Web Mercator (sinh tự động) | Zenodo 21439869 |

## Quy tắc khi thêm số

- Chỉ nhập số đã mở được trang gốc; ghi `source_url`, `last_updated` (ngày mở) và `quote` nguyên văn chứa số. Không có nguyên văn → `null`.
- Giữ đúng định nghĩa: tổng diện tích (gồm kiến thiết cơ bản) ≠ diện tích thu hoạch (FAOSTAT) ≠ diện tích nhận diện qua vệ tinh. Không ghép các chuỗi khác định nghĩa.
- Không phân bổ số vùng/cả nước xuống tỉnh, không phân bổ số lịch sử sang tỉnh mới sau sáp nhập. Số tỉnh mới (34 tỉnh) khi có thì thêm `boundary_version` mới, không ghi đè chuỗi 63 tỉnh.
- Doanh nghiệp: diện tích GVR đã gồm công ty con (PHR, DPR, TRC, HRC, RTB, BRR) — không cộng; DRI là liên kết 45% của DRG.
- Chuyển đổi đất: chỉ dự án có văn bản; mọi trạng thái theo danh sách `statuses`; không coi vườn cây gần KCN là đất sẽ chuyển đổi.
- Tên trường quan sát và ý nghĩa: xem `dictionary` trong `data/rubber-map.json` (cũng hiện trên trang ở mục "Từ điển dữ liệu").
