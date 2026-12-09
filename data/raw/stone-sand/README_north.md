# Đá & cát – nhóm tỉnh phía Bắc (agent north)

**Nguồn:** công bố giá VLXD hằng tháng của Sở Xây dựng Ninh Bình, đều là giá chưa VAT.
- Giai đoạn 2020-01 → 2025-05 (Ninh Bình cũ): 71 PDF có trong `data/raw/vlxd-prices/manifest_ninhbinh_hist.json`.
- Năm 2026, tháng 01 → 09 (Ninh Bình mới, đã gồm Hà Nam và Nam Định cũ): bản mirror media.vatlieuxaydung.org.vn, có trong `data/raw/vlxd-prices/manifest.json`.

**Cách lấy dữ liệu**
- Trước 2024-07 và các bản scan: đọc bằng mắt trên ảnh trang. Số liệu chép tay nằm trong `readings_north_ninhbinh.txt`.
- Từ 2024-07 đến 2025-05: lấy từ lớp chữ của PDF.
- Năm 2026: `scripts/stone_sand_north_nb2026.py` tách các ô theo vị trí cột và đường kẻ bảng, kết quả ra `parsed_north_nb2026.csv`. Đã đối chiếu với ảnh các trang tháng 01, 04 và 09.
- `scripts/stone_sand_north_emit.py` gộp cả hai phần trên thành `obs_north.csv` và `manifest_north.json`.

**Phạm vi dữ liệu**
- Đá tại mỏ, chi tiết theo mỏ và doanh nghiệp: 2020-01 → 2025-05 (59/65 kỳ).
- Cát theo khu vực (TP Ninh Bình/Hoa Lư, Tam Điệp):
  - 2020-01 → 2021-12;
  - 2024-07 → 2025-05.
- Năm 2026: đá và cát theo mỏ/bãi/nhà máy, cùng giá cát khảo sát tại 6 khu vực KV1–KV6.
- Tổng cộng 4115 dòng, 415 series.

**Giới hạn**
- Các kỳ không có file:
  - 2020-08, 2021-01;
  - 2024-01 → 03 (chỉ có bản công bố quý I);
  - 2025-04, 2025-06 → 2025-12.
- Cát Ninh Bình 2022-01 → 2024-06 chưa đọc. Số liệu có trong Phụ lục I, nhưng bản là ảnh scan.
- Không nối series Ninh Bình cũ với Ninh Bình mới vì địa giới khác nhau.
- Từ 2026-04, giá in theo cả đơn vị m3 và tấn. Hai đơn vị là hai series riêng.
- Cột `published_at` còn trống vì số và ngày văn bản nằm ở trang bìa scan.

**Cập nhật:** tải PDF tháng mới của Sở XD Ninh Bình về thư mục có tên `nb26-MM.pdf`, sau đó chạy:
```
python scripts/stone_sand_north_nb2026.py --pdf-dir DIR
python scripts/stone_sand_north_emit.py
```
