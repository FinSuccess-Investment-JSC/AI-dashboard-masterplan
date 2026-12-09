# Sản lượng đá & cát (agent `volume`)

File: `obs_volume.csv` (observation), `manifest_volume.json` (tài liệu nguồn, sha256, số trang). Tạo lại bằng
`python scripts/stone_sand_volume_build.py --fetch --pdf-dir <thư mục tạm>` (PDF không commit).

## Nguồn và chuỗi

| Chuỗi | Nguồn | Tần suất | Kỳ | Ghi chú |
|---|---|---|---|---|
| Đá khai thác, toàn quốc (triệu m³ → `thousand_m3`) | NSO/GSO Niên giám thống kê (tóm tắt 2020, đầy đủ 2022, 2024, 2025, tóm tắt 2025), biểu "Một số sản phẩm công nghiệp chủ yếu" | Y | 2015, 2017–2025 (2025 sơ bộ) | 2016 không có trong các ấn phẩm đã tải. 2020 sơ bộ 163,2 bị sửa thành 129,2 ở các niên giám sau |
| Cát các loại, toàn quốc (nghìn m³) | như trên | Y | 2015, 2017–2025 | 2024 sơ bộ 37.725 sửa thành 19.770 trong NGTK 2025, giữ cả hai bản |
| Sỏi, đá cuội, toàn quốc (nghìn m³) | như trên | Y | 2015, 2017–2025 | |
| Đá khai thác, Đồng Nai (cũ) (nghìn m³) | Niên giám Đồng Nai 2019, 2023, 2024 | Y | 2010, 2015, 2017–2024 | |
| Đá các loại, Bình Phước (cũ) (nghìn m³) | Niên giám Bình Phước 2024 | Y | 2020–2024 | Phạm vi khác chuỗi tháng bên dưới (~0,5 triệu m³/năm so với ~2,4 triệu m³/năm): không nối |
| Đá xây dựng khác, Bình Phước (cũ) (m³), tháng | Cục Thống kê Bình Phước, bảng "Sản lượng một số sản phẩm công nghiệp chủ yếu" hằng tháng, bản lưu web.archive.org (cổng binhphuoc.gov.vn đã ngừng sau sáp nhập 7/2025) | M | 2018-01 → 2024-12; 57/60 tháng trong 2020–2024 (thiếu 2020-06, 2024-09, 2024-10) | Mỗi báo cáo có: Thực hiện tháng m-1 (`revised_actual`), Ước tính tháng m (`preliminary_actual`), Lũy kế (`production_volume_ytd`). Chuỗi dùng số thực hiện khi có, nếu không thì số ước tính |

Mọi số đưa vào chuỗi đã đọc trên ảnh trang (`verification=image`). Lớp chữ của một số PDF bị lệch (ví dụ báo cáo tháng 12/2023 và tháng 12/2024); số đã được sửa theo ảnh và ghi trong `notes`.
Ở 3 báo cáo, nhãn cột ghi "Thực hiện N tháng" nhưng độ lớn số không khớp với số lũy kế (tháng 1/2020, tháng 4/2020): các số này ghi `unverified`, `use_in_chain=no`. Ở các báo cáo năm 2018, nhãn này chứa số lũy kế và được ghi vào metric `_ytd`.
`published_at` của chuỗi tháng là tháng của thư mục upload trên cổng tỉnh, vì ngày đăng không được ghi.

## Không có / không lấy được
- WiData: không có chỉ tiêu sản lượng đá hoặc cát (bảng 41 "Khối lượng SPCN" của GSO chỉ có 33 sản phẩm, không có đá/cát).
- GSO không công bố sản lượng đá/cát theo tháng ở cấp toàn quốc (không có trong báo cáo KT-XH tháng); chỉ có số năm trong niên giám.
- Bình Phước 2025-01 → 06 (trước sáp nhập): không có bản lưu. Sau 7/2025 tỉnh mới (Đồng Nai mới) không nối với chuỗi cũ.
- Chưa tìm thấy kho lưu báo cáo tháng có bảng số đá xây dựng của Đồng Nai, Bình Dương, BR-VT, Tây Ninh, Ninh Bình và các tỉnh khác. Các cổng `thongke<tỉnh>.nso.gov.vn` mới (từ 2025) phần lớn chỉ đưa % tăng giảm trong lời văn và lưu trữ ngắn. Theo yêu cầu tiết kiệm của người dùng, phần này dừng ở đây.
- Cát nghiền và công suất cấp phép: không tìm thấy chuỗi thời gian có nguồn.

## Cập nhật
- Niên giám: thêm biểu mới vào `NATIONAL_YEARBOOK` / `PROVINCE_YEARBOOK` trong script mỗi năm (khoảng tháng 6–9), sau khi đọc số trên ảnh trang.
- Chuỗi tháng Bình Phước đã đóng (tỉnh không còn từ 7/2025). Script có `--fetch` để tải lại từ web.archive.org. File mới chưa có trong `stone_sand_volume_bp_periods.json` chỉ được parse từ lớp chữ (`verification=text`) và cần kiểm ảnh trước khi dùng.
