# Dệt may · Bức tranh ngành: bố cục và nguồn dữ liệu

Cập nhật 08/12/2026, nhánh `det-may-buc-tranh-nganh`. Bố cục do `PICT` trong `app/textile-frame.js` dựng. Mỗi sub-tab có các khâu, mỗi khâu có các câu hỏi, mỗi câu hỏi có một chart chính. Thẻ không có trong `PICT` nằm ở mục "Xem thêm" cuối tab (`details.of-rest`). Thẻ không bị xóa và dữ liệu vẫn giữ.

## 1. Bố cục hiện tại

| Sub-tab | Khâu | Câu hỏi → chart |
|---|---|---|
| 01 Toàn ngành | Quy mô | Kim ngạch tăng bao nhiêu? → **dm-42** (tháng/quý/năm/lũy kế) · Phân bổ trong năm? → **dm-53** (mùa vụ) |
| | Cơ cấu | FDI hay trong nước? → dm-41 · Khối nào đóng góp vào tăng trưởng? → **dm-54** |
| 02 Sợi & xơ | Đầu vào | Giá bông thế giới → dm-10 (Cotlook A) · Nhập bông, xơ sợi: lượng và giá → **dm-56** · Xơ polyester, PTA, MEG → dm-12 |
| | Sản xuất | Chênh lệch PSF − PTA/MEG → dm-17 · Chênh lệch sợi − bông (ZCE) → dm-11 |
| | Đầu ra | Xuất khẩu xơ, sợi tăng nhờ lượng hay giá? → **dm-57** (thay dm-08) |
| 03 Dệt nhuộm – May | Đầu vào | Nhập nguyên liệu → dm-07 + dm-48 · Chi phí sản xuất → dm-49…52 |
| | Sản xuất | Vải → dm-09 · Quần áo → dm-06 |
| | Đầu ra | Mỹ nhập mặt hàng nào từ Việt Nam → dm-37 |
| 04 Thị trường & nhãn hàng | Nhu cầu tiêu dùng | Bán lẻ quần áo Mỹ → dm-27 |
| | Tồn kho | Tồn kho / doanh số Mỹ → dm-32 · Nhãn hàng → dm-28 |
| | Nhu cầu nhập khẩu | EU nhập thêm hay bớt? → **dm-58** |
| | Vị thế Việt Nam | Theo thị trường → **dm-55** · Thị phần Mỹ → dm-20 (+ dm-36) · Thị phần EU → **dm-59** · EU, Nhật, Hàn → dm-34 · Khách hàng → dm-33 |
| 05 Chính sách | | giữ nguyên |

Chữ **đậm** là chart mới hoặc chart gộp. Chart mới vẽ bằng SVG trong `app/textile-picture.js`, dùng chung lớp `.txf-*` và tooltip với `textile-export.js`. Phép tính nằm ở `app/textile-picture-calc.js` và được kiểm bằng `tests/textile-picture.test.cjs`.

## 2. Thay đổi

### Gộp

| Trước | Sau | Kiểm tra |
|---|---|---|
| dm-04 (tháng) + dm-42 (năm) | dm-42: Tháng / Quý / Năm / Lũy kế | Năm cộng từ tháng khớp số năm 2019–2025 (sai số ≤ 1 triệu USD) |
| dm-43, dm-05, dm-22, dm-23 | dm-55: tần suất × Kim ngạch / Tỷ trọng / So cùng kỳ / Đóng góp, chọn thị trường | Tháng của từng thị trường cộng lại khớp số năm (≤ 5 triệu USD) |
| dm-08 (kim ngạch xơ sợi) | dm-57: Kim ngạch / Lượng & đơn giá / Lượng – giá | Trị giá đọc cùng dòng biểu với lượng |

### Bỏ khỏi bố cục (chuyển xuống "Xem thêm")

- Bản thứ hai (Twin) của dm-09.
- Bảng dm-29, bản Twin dm-30, heatmap `.fsv-heat`.
- dm-04, dm-05, dm-08, dm-22, dm-23, dm-43: đã gộp, xem bảng trên.
- dm-35: quan hệ không ổn định, xem phần kiểm định bên dưới.

### Đổi tên cho đúng dữ liệu

- dm-10: dữ liệu là chỉ số Cotlook A của IMF, không phải giá ICE.
- dm-11, dm-17: là chênh lệch giá, không phải biên lợi nhuận. PSF − (0,86 × PTA + 0,34 × MEG) dùng hệ số quen dùng trong ngành. Hệ số theo hóa học là 0,865 / 0,323.

### Kiểm định dm-35: tồn kho Mỹ dẫn trước xuất khẩu Việt Nam?

Tương quan giữa tồn kho/doanh số Mỹ (đảo chiều) và tăng trưởng xuất khẩu sang Mỹ, độ trễ 0–12 tháng:

| Giai đoạn | Tương quan ở độ trễ 6 tháng | Các độ trễ khác |
|---|---|---|
| 2022–2023 | −0,86 | |
| 2024–2026 | +0,06 | khoảng 0 đến +0,34 |
| Toàn mẫu | −0,07 | |
| Bỏ 2020–2021 | −0,75 | |

Dấu và độ lớn đổi theo giai đoạn, nên chart này không được dùng làm chỉ báo dẫn trước và được đưa xuống "Xem thêm".

## 3. Nguồn dữ liệu của chart mới

| Chart | Nguồn | Phạm vi | Cập nhật |
|---|---|---|---|
| dm-42, dm-53 | Cục Hải quan, biểu 2X (tháng). Số năm 2010–2018 lấy từ `TEXTILE_EXPORT` | tháng 2019-01 → 2026-11; năm 2010 → | Tự động: `fetch_customs.py --recent 45` trong CI |
| dm-54 | `TEXTILE_FDI_EXPORT` (Hải quan, theo loại hình) | năm 2015–2025 | Theo bộ dữ liệu năm hiện có |
| dm-55 | Hải quan: biểu 5X (tháng, 4 thị trường) và bộ năm (16 thị trường) | tháng 2019 →; năm 2015–2025 | Tự động (tháng) |
| dm-56, dm-57 | Cục Hải quan, biểu 2N/2X, dòng "Bông các loại" và "Xơ, sợi dệt các loại": trị giá và **lượng (tấn)** | 2019-01 → 2026-11. Bông và xơ sợi nhập 94/94 tháng. Xơ sợi xuất 94/95 tháng, thiếu 2019-02 vì file 2X của Hải quan báo lỗi 404 | Tự động: cùng lệnh CI với khóa mới `imp_cotton_q`, `imp_yarn_q`, `exp_yarn_q` |
| dm-58, dm-59 | Eurostat Comext DS-059341: EU27 nhập từ ngoài EU và từ 7 nước (VN, CN, BD, TR, IN, KH, PK), HS 61 + 62, trị giá EUR và khối lượng kg | 2018-01 → 2026-09, đủ 105/105 tháng mỗi chuỗi | Tự động: `fetch_eurostat_apparel.py` trong `ci_public_feeds.sh` và `refresh-data.yml` |

Quy tắc tính:

- Đơn giá = tổng trị giá ÷ tổng lượng của kỳ. Không lấy bình quân các đơn giá tháng, không suy lượng từ giá.
- Quý, năm và lũy kế chỉ được tính khi có đủ tháng. Kỳ thiếu số để trống, không tính là 0, không nội suy.
- Phân rã dùng công thức đối xứng: tăng trưởng trị giá = hiệu ứng lượng + hiệu ứng giá (dm-57, dm-58), hoặc = hiệu ứng nhu cầu + hiệu ứng thị phần (dm-59). Hai phần cộng lại đúng bằng tăng trưởng; test kiểm tra điều này trên số liệu thật.
- Đơn giá là bình quân cả nhóm hàng, nên đổi cơ cấu mặt hàng cũng làm đơn giá thay đổi. Mỗi chart ghi chú điều này ở dòng nguồn.

Đối chiếu:

- Lượng tháng 11/2026 khớp biểu chính thức: bông 143.327 t, xơ sợi nhập 114.288 t, xơ sợi xuất 173.329 t.
- Ở cả 282 tháng-dòng, trị giá đọc cùng dòng với lượng bằng đúng trị giá đã lưu.
- Không tháng nào có đơn giá lệch quá 20% so với các tháng lân cận.

## 4. Trạng thái theo tiêu chuẩn

| Nhóm | Chart |
|---|---|
| Đã triển khai, có dữ liệu, tự cập nhật | dm-42, dm-53, dm-55, dm-56, dm-57, dm-58, dm-59 |
| Đã triển khai, dữ liệu theo năm, chưa có cập nhật tự động riêng | dm-54 (theo `TEXTILE_FDI_EXPORT`) |
| Có dữ liệu nhưng chưa đạt chuẩn | dm-34: số từ báo cáo, EU 2026 chỉ có 5 tháng. Phần EU nay trùng một phần với dm-59 (Eurostat, đến 9/2026); nên cân nhắc chỉ giữ Nhật, Hàn |
| Chưa có nguồn dùng được | Xem mục 5 |

## 5. Nguồn chưa dùng được

| Mục tiêu | Lý do |
|---|---|
| Nhập khẩu may mặc Mỹ theo nước, theo tháng (US Census) | API trả 403 từ máy chạy; trang OTEXA dựng bằng Power BI, không có file tải |
| Nhập khẩu may mặc Nhật, Hàn theo tháng | API e-Stat, K-stat cần khóa đăng ký |
| Tỷ trọng sợi Việt Nam trong nhập khẩu sợi của Trung Quốc | Bảng WiData 318 không có dòng tổng; UN Comtrade chỉ có đến 12/2024 |
| Mỹ nhập may mặc theo mã HS4 (WiData) | Khoảng 33 mã × nhiều đối tác, chưa làm |
| Đơn giá bông, sợi từ WiData (93003, 92105) | Đã thử rồi bỏ: lệch so với trị giá ÷ lượng của Hải quan (11/2026: 2,04 so với 1,92 USD/kg); chuỗi sợi có điểm bất thường ở 5/2026 |

Có thể thêm sau: FRED IZ315 (chỉ số giá nhập khẩu quần áo của Mỹ), USDA PSD (cung cầu bông), World Bank Pink Sheet (bông).

## 6. File

- Giao diện: `app/textile-picture.js`, `app/textile-picture-calc.js` (mới); `textile-frame.js` (PICT); `textile-export.js` (bỏ module năm, đã gộp vào dm-42); `textile-dashboard.js` (đổi chữ "biên" thành "chênh lệch"); `textile-export.css`; `index.html` (thẻ dm-53…59, tên chart, `?v=`).
- Dữ liệu:
  - `scripts/fetch_customs.py`: đọc lượng bằng `pdftotext -raw`, chỉ cho 3 khóa mới; thêm `--keys` để nạp lùi từ đúng file đã ghi.
  - `scripts/fetch_eurostat_apparel.py` (mới).
  - `scripts/build_sector_public.py`: chuỗi lượng, đơn giá, `eu_apparel()`.
  - `data/raw/public/customs-monthly.json`, `data/raw/public/eurostat-apparel.json`, `data/textile-public-data.*`: chỉ thêm 22 chuỗi, không sửa chuỗi cũ.
- Kiểm tra: `tests/textile-picture.test.cjs` (mới, chạy tay bằng `node tests/textile-picture.test.cjs`); `tests/test_textile_export.py` (thứ tự mới: dm-42 → dm-41 → dm-55).
