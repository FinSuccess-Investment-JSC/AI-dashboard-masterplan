# Chăn nuôi · Bức tranh ngành: bố cục và nguồn dữ liệu

Cập nhật 08/12/2026, nhánh `chan-nuoi-buc-tranh-nganh`.

Bố cục do `PKG.tree` trong `app/livestock-config.js` dựng. Mỗi sub-tab chia theo khâu, mỗi khâu gồm các câu hỏi, mỗi câu hỏi có một chart chính. Thẻ không có trong cây được ẩn trong `details.of-rest`, không bị xóa khỏi DOM.

Chart mới nằm ở hai file:
- `app/livestock-picture-feed.js`: tab Thức ăn.
- `app/livestock-picture-hog.js`: tab Heo.

Phép tính thuần nằm ở `app/livestock-picture-calc.js`, được kiểm bằng `tests/livestock-picture.test.cjs` và `tests/livestock-picture-feed.test.cjs`.

## 1. Bố cục mới

| Sub-tab | Khâu | Câu hỏi | Chart |
|---|---|---|---|
| 01 Thức ăn chăn nuôi | Đầu vào | 1.1 Giá ngô, khô đậu, đậu tương, lúa mì thế giới | **cn-h2** |
| | | 1.2 Nhập khẩu tăng về lượng hay về tiền | **cn-12** |
| | | 1.3 Giá nhập về Việt Nam so với giá thế giới | **cn-f3** (chính), **cn-f4** (phụ) |
| | | 1.4 Cung cầu thế giới dư hay thiếu | **cn-f5** |
| | Sản xuất | 1.5 Sản lượng thức ăn | **cn-11** |
| | Đầu ra | 1.6 Thức ăn so với tổng đàn heo | **cn-f1** |
| 02 Chăn nuôi heo | Sản xuất | 2.1 Tổng đàn | cn-21h |
| | | 2.2 Xuất chuồng | cn-22h |
| | | 2.3 ASF 2025 | cn-41 |
| | Đầu ra | 2.4 Giá ba miền | cn-h1 |
| | | 2.5 Chênh lệch giữa các miền | **cn-h9** |
| | | 2.6 Độ rộng | **cn-h7** (chính), cn-h6 heatmap (phụ) |
| | | 2.7 Giá nhiều năm và mùa vụ | **cn-10** |
| | | 2.8 Giá heo so với nguyên liệu thức ăn | **cn-h10** |
| | | 2.9 Thịt nhập khẩu HS 0203 | cn-30, cn-31, cn-32 |
| | | 2.10 Gia cầm | cn-24 |
| 03 Chính sách | | | giữ cấu trúc 3 nhóm; bỏ module 2.1 (số heo tiêu hủy do ASF, là số dịch bệnh) |

Ghi chú về bố cục:
- Chữ **đậm** là chart mới hoặc chart nâng cấp.
- Dưới câu 2.4 có mục thu gọn "Kiểm tra dữ liệu", chứa cn-h8 (đối chiếu các nguồn báo giá cùng ngày).
- Số câu hỏi hiển thị do khung tự đánh. Mã 1.1–1.9 và 2.1–2.17 của đề bài được ghi trong bảng ở mục 3.

## 2. Thay đổi so với trước

### Bỏ khỏi trang

| Thẻ | Lý do | Link cũ |
|---|---|---|
| cn-h3, cn-h4 | Bản rút gọn của cn-21h, cn-22h, cùng số NSO. Xóa cả thẻ và lời gọi trong `hog-dashboard.js` | |
| cn-f2 | Cơ cấu chi phí VCBS 2023 (3 cột lịch sử). Thông tin cơ cấu chi phí đã có trong bản đồ chuỗi giá trị | `#rf-q-feed-cost` → Tổng quan › Bản đồ ngành |
| cn-42 | Ma trận cơ chế từng loại dịch theo WOAH, là nội dung lý thuyết | `#rf-q-asf` → câu ASF 2025 |
| Ô nhận định (`.chart-insight`) | Đề bài không cho dùng ô nhận định | |

### Thẻ cn-03 (P/E rổ VNDirect, mỗi 5 phiên)

- Trùng với 03 Định giá (P/E, P/B từng mã theo ngày, WiData), nên cn-03 không còn trong bố cục.
- Ô P/E được bỏ khỏi dải số của sub-tab Thức ăn.
- Link `#rf-q-pe` dẫn về So sánh doanh nghiệp.

### Chuyển chỗ

- **cn-41 (ASF):** từ nhóm "Rủi ro dịch bệnh" cuối tab về khâu Sản xuất. Thẻ có thêm dòng số heo tiêu hủy theo kỳ công bố (2019, 2020, 2025, 2T/2026), lấy từ module Chính sách 2.1. Không vẽ chart từ các điểm rời này.
- **Chính sách 2.1:** dời ra khỏi tab. Số liệu vẫn nằm trong `data/livestock/policy.json`, khóa `moved`; build bỏ qua khóa này.
- **cn-h8:** chuyển thành mục "Kiểm tra dữ liệu" dưới 2.4. Khối `#rf-sources` của khung (chứa cả cn-90) không hiển thị trên trang Chăn nuôi, ở bản gốc cũng vậy. Đây là lỗi có từ trước, chưa sửa.
- **ASOF Chính sách:** lấy từ `LIVESTOCK_POLICY.as_of`, không còn lấy từ mốc dịch bệnh.

### Link cũ vẫn chạy

Đã kiểm trên trình duyệt headless:
- `#rf-q-feed-cost`, `#rf-q-asf`, `#rf-q-pe`, `#rf-q-ref`
- `?section=asf`, `?section=feed`
- `#mt3`, `#mt11`
- `?sub=heo#mt2`, `?sub=policy#mt2`

Các id cũ được giữ bằng mốc neo `span.rf-anchor` trong câu hỏi thay thế.

## 3. Chart mới và nâng cấp: nguồn, phạm vi, cập nhật

| Mã đề bài | Thẻ | Nội dung, nút | Nguồn | Phạm vi, kỳ mới nhất | Cập nhật |
|---|---|---|---|---|---|
| 1.1 | cn-h2 | 4 mặt hàng. USD/tấn, VND/kg, Chỉ số 100. Giá, MoM, YoY. BQ 12 tháng. 3N, 5N, 10N, Từ 2010 | World Bank Pink Sheet (maize, soybean meal, soybeans, wheat US HRW) | 2010-01 → 2026-11. VND/kg chỉ từ 2023-01 (tỷ giá) | Tháng, CI `fetch_pinksheet.py` |
| 1.2 | cn-12 | Lượng (cột chồng), kim ngạch (cột chồng, gồm "Thức ăn gia súc & NL"), YoY lượng, lũy kế cùng kỳ, 12 tháng trượt | Hải quan, biểu 2N: dòng ngô, đậu tương, lúa mì, có lượng | 2019-01 → 2026-11, 94/94 tháng | Tháng, CI `fetch_customs.py` |
| 1.3 | cn-f3 | Đơn giá nhập = trị giá ÷ lượng. USD/tấn, VND/kg | Hải quan, NHNN | 2019-01 → 2026-11 | Tháng |
| 1.4 | cn-f4 | Chọn mặt hàng. Giá thế giới so với đơn giá nhập. USD/tấn, Chỉ số 100 | Pink Sheet, Hải quan | 2019-01 → 2026-11 | Tháng |
| 1.6 | cn-f5 | Mặt hàng × khu vực (Thế giới, Mỹ, Brazil, Argentina, Trung Quốc, Việt Nam). Sản xuất và tiêu thụ, tồn kho cuối kỳ, tồn kho/tiêu thụ. Mặc định không gồm dự báo | USDA FAS PSD (CSV, không cần khóa). Thế giới = tổng các nước, bỏ khối cũ EU-15 và Liên Xô | Niên vụ 2010 → 2025 ước tính. 2026 dự báo chỉ hiện khi bật. Bản phát hành 11/2026 | Tháng, CI `fetch_usda_psd_feed.py` (mới) |
| 1.7 | cn-11 | Tháng, YoY, mùa vụ 5 năm, lũy kế, 12 tháng trượt | Cục Thống kê (NSO) | 2018-01 → 2026-11 | Tháng |
| 1.9 | cn-f1 | Sản lượng thức ăn YoY và tổng đàn heo YoY | NSO | Thức ăn từ 2024-01, tổng đàn 2025-01 → 2026-10 | Tháng |
| 2.8 | cn-h9 | Bắc − Nam, Trung − Nam, Bắc − Trung, có mốc 0. Giá ngày, BQ 7 ngày | Báo Hà Tĩnh | 27/10 → 04/12/2026, 38 ngày | Ngày |
| 2.9 | cn-h7 | Cột chồng 100%: tăng, đi ngang, giảm so với 7 ngày trước. Số tỉnh ở nhãn và bảng. Heatmap là chart phụ | Báo Hà Tĩnh, 16 khóa giá | 03/11 → 04/12/2026 | Ngày |
| 2.10 | cn-10 | Nhiều năm có BQ 12 tháng. Mùa vụ: P25, trung vị, P75 của 2018–2025, thêm năm trước và năm nay | WiData heo hơi toàn quốc | 2018-01 → 2026-12. T12/2026 là bình quân các phiên đã có | Theo lượt WiData |
| 2.16 | cn-h10 | Chỉ số T1/2023 = 100, % so cùng kỳ. Heo hơi, ngô nhập, đậu tương nhập (VND/kg) | WiData, Hải quan, NHNN | 2023-01 → 2026-11/12 | Tháng |

Quy tắc tính:
- Đơn giá = trị giá ÷ lượng của cùng tháng, cùng dòng biểu.
- Lũy kế, 12 tháng trượt và BQ chỉ tính khi đủ tháng. Kỳ thiếu để trống: không điền 0, không forward-fill, không nội suy.
- Phân vị theo cách R-7 (PERCENTILE.INC). Mùa vụ chỉ dùng năm đủ 12 tháng.
- Chuỗi giá ngày (Báo Hà Tĩnh) không nối với chuỗi tháng (WiData).

Đối chiếu:
- Đơn giá nhập mọi tháng nằm trong khoảng: ngô 185–384, đậu tương 384–755, lúa mì 231–428 USD/tấn.
- Trị giá ngô, đậu tương đọc bằng cách mới khớp số đã lưu.
- USDA PSD: niên vụ cuối = dự báo, liền trước = ước tính (test kiểm).

## 4. Chưa có nguồn đạt chuẩn (backlog, không làm placeholder)

| Mã | Mục tiêu | Lý do |
|---|---|---|
| 1.5 | Nhập nguyên liệu theo nước | Biểu tháng của Hải quan không chia theo nước. UN Comtrade với Việt Nam chỉ có đến 12/2023 |
| 1.2 | Khô đậu, DDGS, cám mì theo HS 2304, 230330, 2302 | Biểu Hải quan chỉ có trị giá gộp "Thức ăn gia súc & NL" |
| 1.8, 2.17 | Giá cám thành phẩm, tỷ lệ giá heo/cám | Chưa có chuỗi công khai nhất quán theo tháng |
| 2.1 | Giá heo giống | Chưa có nguồn định kỳ |
| 2.2 | Nhập heo sống, heo giống (HS 0103) | Biểu tháng không có dòng này |
| 2.3 | Đàn nái, đàn theo vùng | NSO chỉ công bố % tổng đàn. Số đàn heo Việt Nam trong USDA PSD chỉ đến 2007 |
| 2.5, 2.6 | Chuỗi ASF nhiều kỳ | Chỉ có số rời theo kỳ công bố (đã ghi ở cn-41) |
| 2.7 | MA30, tháng, khoảng 1M–All cho giá ba miền | Lịch sử ngày mới 38 ngày; tự đủ khi kho lưu dài thêm |
| 2.11–2.13 | HS 0203 theo tháng, theo HS6, theo xuất xứ | Bộ Công Thương chỉ công bố lũy kế; giữ cn-30, cn-31, cn-32 |
| 2.14 | Tổng đàn gia cầm theo tháng | NSO chỉ có sản lượng quý |
| 2.15 | CPI thịt heo | Chưa có chuỗi công khai tách riêng |
| 3 | Lịch sử thuế dạng bậc thang | Đã có trong module Chính sách 1.1 và 3.1, chưa có chuỗi đủ dài |
| 6 | Chỉ tiêu vận hành doanh nghiệp | Chỉ có quan sát rời theo quý, giữ ở Tài chính ngành |

## 5. File

- **Giao diện**
  - `app/livestock-picture-calc.js`, `app/livestock-picture-feed.js`, `app/livestock-picture-hog.js` (mới).
  - `app/livestock-config.js`: cây, `wide`, ASOF, neo link cũ, bỏ `PKG.charts` chHog, chFeed, chFeedImp.
  - `app/hog-dashboard.js`: bỏ grains, costMix, diseaseMatrix, breadth, ô nhận định.
  - `index.html`: thêm thẻ cn-f3, cn-f4, cn-f5, cn-h9, cn-h10; bỏ cn-h3, cn-h4, cn-f2, cn-42; đổi `?v=`.
- **Dữ liệu**
  - `scripts/fetch_customs.py`: lượng ngô, đậu tương, lúa mì và trị giá lúa mì; cùng bản vá `-raw` và `--keys` với nhánh Dệt may.
  - `scripts/fetch_pinksheet.py`: thêm đậu tương, lúa mì; chuỗi từ 2010.
  - `scripts/fetch_usda_psd_feed.py` (mới), `scripts/build_livestock_public.py` (`feed_trade`, `psd`).
  - CI: `ci_public_feeds.sh`, `refresh-data.yml`.
  - `data/raw/public/*.json`, `data/livestock-public-data.*`: chỉ thêm chuỗi, không sửa chuỗi cũ.
- **Chính sách:** `data/livestock/policy.json` (khóa `moved`), `scripts/build_livestock_policy.py`, `data/livestock-policy.js`.
- **Lịch cập nhật:** `updates/registry.json` (thẻ mới, bỏ thẻ đã xóa, bỏ mục costmix).
- **Kiểm tra:** `tests/livestock-picture.test.cjs`, `tests/livestock-picture-feed.test.cjs` (mới); `tests/test_livestock_policy.py`.
