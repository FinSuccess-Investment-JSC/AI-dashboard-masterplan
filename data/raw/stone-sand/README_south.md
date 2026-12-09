# Giá đá và cát theo mỏ ở phía Nam (agent south): Đồng Nai, Bình Dương (cũ)

## Nguồn
- **Sở Xây dựng Đồng Nai**: thông báo giá VLXD đăng ở `https://sxd.dongnai.gov.vn/vi/news/gia-vlxd-nhan-cong-may-thi-cong/`.
  - Phụ lục giá đá theo mỏ có lớp chữ. Giá tính theo đ/tấn hoặc đ/m3, chưa VAT, giao tại mỏ.
  - Từ 7/2025, sau sáp nhập, phụ lục có thêm các mỏ của Bình Phước cũ: Hùng Vương, M&C, Mũi Tàu/Núi Tàu, Đội Cát.
- **Sở Xây dựng Bình Dương** (website đã ngừng sau sáp nhập): công bố giá VLXD được lấy từ bản lưu Wayback Machine.
  - Hầu hết là bản scan, nên số được đọc từ ảnh trang và chép tay vào `south_transcribed.txt`.
- Mỗi văn bản (URL, bản lưu, ngày đăng, sha256, số trang, lớp chữ có hay không) được ghi trong `south_docs.json` và `manifest_south.json`.

## Phương pháp
- **Đồng Nai:** `scripts/stone_sand_south_fetch.py` tải văn bản và đọc bảng mỏ bằng hình học pdfplumber, ra `south_dn_mine_extracted.csv`.
  - Danh sách văn bản theo tháng nằm trong `DN_MINE_DOCS`. Bộ đọc có ghép các ô gộp bị tách qua trang.
- **Bình Dương:** chép từ ảnh trang, theo cú pháp ghi ở đầu `south_transcribed.txt`.
- `scripts/stone_sand_south_build.py` chuẩn hóa tên mỏ và nhà cung cấp, rồi ghi `obs_south.csv` và `manifest_south.json`.
- Mỗi chuỗi được tách riêng theo mỏ, nhà cung cấp, quy cách, đơn vị, điều kiện giao, VAT và nơi công bố.
  - Không đổi tấn↔m3, không nội suy, không ffill, không chia quý thành tháng.
  - Văn bản gộp nhiều tháng được ghi vào tháng đầu, kèm `period_covered` trong notes. Văn bản đúng một quý được ghi với tần suất Q.
  - Khi một tháng có nhiều lần sửa, chỉ bản sửa cuối có `use_in_chain=yes`.
  - Giá trị nằm ngoài khoảng 0,3–3 lần trung vị của chuỗi, hoặc trùng tên nhưng khác số trong cùng văn bản, được ghi đúng như nguồn nhưng để `use_in_chain=no`.
- Bảng giá thường in lại mức giá cũ của nhà cung cấp; ghi chú "Giá áp dụng từ…" của nguồn được giữ trong notes.
  - Bình Dương 2019–2022 lặp gần như nguyên một mức giá qua nhiều kỳ. Đó là do Sở in lại, không phải giá thị trường đứng yên.

## Độ phủ (chuỗi đá 1x2)
- **Đồng Nai:** khoảng 30 mỏ và nhà cung cấp, kỳ 2025-04 → 2026-11, có 14/20 tháng.
  - Thiếu các tháng 2025-06, 07, 09, 11, 12 và 2026-08 vì Sở không đăng phụ lục mỏ.
  - Các mỏ chính: Tân Cang 1/3, Thạnh Phú 1/2, Thiện Tân 2, Soklu 2/5 (VLB, DHA), Gia Canh, Núi Nứa.
- **Bình Dương:**
  - 2019-11 → 2023-10, gồm 2019-11/12, 2020Q1–Q4, 2021-01..04, 2021-05..08, 2021-09, 2021Q4, 2022Q1, 2023-05, 2023-07 và 2023-10.
  - Các mỏ: KSB Phước Vĩnh/Tân Đông Hiệp/Tân Mỹ/Thăng Long, C32 Tân Đông Hiệp, Thường Tân III, Núi Nhỏ (đ/tấn), AHP An Bình, DHA Thường Tân.
  - Có thêm giá cát tại các bãi Định An, Phú Thọ, An Sơn, Bình Thắng.
- Không có chuỗi nào đạt nhóm A (theo tháng, ≥36 kỳ). Các chuỗi mỏ chính của Đồng Nai thuộc nhóm B (14 kỳ tháng).

## Hạn chế
- Bình Dương:
  - Bản lưu Wayback của 10–11/2022, 8/2023, 9/2023 và 2/2024 bị cụt hoặc là trang lỗi.
  - 1/2024, 4/2024 và 6/2024 đã tải về (bd79, bd82, bd84) nhưng chưa chép.
  - 2022Q2–Q3 và các tháng khác không có bản lưu.
  - Với bd72 và bd76, trạng thái VAT lấy theo ghi chú chung "chưa bao gồm thuế GTGT" của các kỳ khác.
- Đồng Nai:
  - 2019–2025-03 là bản scan hoặc ma trận theo huyện. Bảng mỏ chưa được chép (Tân Cang 5, Thành Chí BR-VT).
  - Phụ lục bổ sung 11/2026 (văn bản 9793, mỏ Thiện Tân 5) chưa được chép đầy đủ.
- Bà Rịa–Vũng Tàu (cũ) và Bình Phước (cũ):
  - Website Sở XD BR-VT không truy cập được; Bình Phước chưa được xử lý.
  - Một phần các mỏ của Bình Phước cũ có trong phụ lục Đồng Nai từ 7/2025.

## Cập nhật
```
python -I scripts/stone_sand_south_fetch.py --cache <thư mục tải> --list-new   # liệt kê văn bản mới
# thêm post id vào DN_MINE_DOCS, chạy lại không có --list-new, rồi:
python -I scripts/stone_sand_south_build.py
```
