# Tôm — báo cáo Phase C (Tổng quan ngành + Bức tranh ngành), 14/12/2026

File sửa: `Tom/index.html` (3 thẻ nạp), `Tom/app/sector-present-config.js` (mới, chỉ selector, nhãn, câu hỏi; không có số liệu). Bản chép `sector-present.css/js` trong `Tom/app/` giữ nguyên (đã có sẵn từ Phase B). Manifest: `sectors/Tom.manifest.json` (50 mục).

## Đã chuyển gì
Tổng quan:
- Đầu pane `00 · Toàn cảnh` và `01 · Theo dõi` (câu hỏi trung tính). Hàng tab con đã có số + tên + phụ đề từ trước.
- 0.1 giữ nguyên (3 cột chữ + sơ đồ SVG chuỗi giá trị, số xuất khẩu 2023 vẫn ghi năm 2023).
- 0.2 selector Tuyến (Tôm nguyên liệu / Chế biến – xuất khẩu / Thị trường) → chặng (Thức ăn, Giá tôm nguyên liệu; Kim ngạch, Giá xuất khẩu, FMC; Cơ cấu thị trường, Thị phần ở Mỹ, Thuế và hiệp định). Mọi chặng là link về chart thật; ô số chép chữ.
- 0.3 ô số (thị phần Mỹ, XK thủy sản tổng/Trung Quốc/Mỹ) + 4 link tới chart cơ cấu, đối thủ, thị phần.
- 0.4 chip FMC/MPC/CMX (chip không có link vì trang không có link mã), ô số FMC, ghi rõ phạm vi vận hành chỉ có FMC (một doanh nghiệp).
- Triển vọng: khối Đánh giá ngành giữ nguyên (chưa chấm điểm); 1.1 giữ 3 biến + thêm hàng 5 ô số trỏ chart nguồn; 1.2 link tới "Kế hoạch và kết quả 2026" ở Tài chính ngành; 1.3 link tới 5 chart chính sách; phân tích AI 09/10/2026 bọc trong "Nhận định lưu trữ · 09/10/2026" (nội dung nguyên văn, vẫn đóng).

Bức tranh ngành:
- Đầu pane 01–04 (kèm link ngược Bản đồ ngành).
- 01: nhãn nhóm Định giá / Nguồn cung / Cạnh tranh; link sang giá xuất khẩu VN (02) và Chu kỳ ngành.
- 02: thêm nhãn Định giá, Tiếp cận thị trường, Định giá (giữ nhãn cũ Xuất khẩu, Đầu vào).
- 03 (FMC): 4 nhóm chữ cũ thành mục 3.1–3.4 có câu hỏi; node chart được dời, không clone.
- 04 Chính sách: đã có 4.1–4.6 theo cơ chế, chỉ thêm đầu pane.

## Chart cũ nằm đâu
Không chart nào bị dời ra khỏi vị trí cũ (trừ nhóm FMC dời vào mục 3.x cùng pane). Tổng quan chỉ tham chiếu bằng link/ô số. Tôm không có `ChartTypes.model` nên không có bản vẽ lại (twin); không có chart instance mới.

## Ngoại lệ
- Sơ đồ 0.1 không có bộ chọn lớp luồng (thương mại / chính sách): sơ đồ không có thuộc tính lớp, gán lớp là tạo quan hệ mới.
- 0.3/0.4 không vẽ lại chart (không có model); chỉ link và ô số.
- Ô số dùng thẻ bản tin dữ liệu bị dính chữ đơn vị ("1.118triệu USD") do node gốc không có khoảng trắng; lớp chung không sửa được. Cà Mau đã chuyển sang ô số có `.unit`. Phần còn lại ghi lại cho lead (cần sửa ở lớp chung).
- Không gập ghi chú nguồn/phạm vi (`pg-note`, `fmc-mixnote`, `ⓘ Lưu ý dữ liệu`): giữ nguyên nơi cũ, nên chưa có khối "Dữ liệu & phương pháp" riêng.

## Lỗi cũ (phân loại §8), không sửa
- missing/stale: `data-sf-fill` cn, us, por trong thẻ Ba biến hiển thị "—"; số xuất khẩu 2023 ở sơ đồ cũ hơn số 2026; Đồng Tháp/Cà Mau dữ liệu khác nguồn.
- metadata/definition: chart "Xuất khẩu thủy sản theo thị trường" xuất hiện hai lần ở 02 (2.3 và 2.4) với bộ lọc khác; 2.4 có kỳ 2T/2026 ngắn hơn 10T.
- scope: số xuất khẩu theo thị trường là toàn thủy sản (gồm cá tra); 03 chỉ có FMC.
- legacy commentary: "Hàm ý" trong 3 thẻ Ba biến là chữ cũ AI, chưa tách; thẻ Ba biến lặp số của 1.3, 2.4, 2.6 và Chính sách.
- UI/interaction: `pageerror e.target.closest is not a function` và 404 `journal.json` có sẵn từ baseline.

## Lỗi đã fix (chỉ UI)
Không có lỗi UI cũ cần sửa. Sửa trong quá trình làm: selector archive trỏ sai (`> details`), ô số Cà Mau dính chữ.

## Kết quả test
- capture after (cổng 8908) so với before: `compare.py` PASS và `--strict` PASS. Chart 104/104, dataset 267/267, bảng 27/27, chart missing 0, dataset hash đổi 0, route/sub missing 0. id 225→240, href 10→19 (thêm).
- Lỗi console: 4 như baseline, không có lỗi mới.
- `file_hashes.py --owned Tom`: không có PROTECTED; Tom chỉ đổi `index.html` + thêm config (nhóm OUT_OF_SCOPE là file của agent ngành khác).
- `numeric_diff.py Tom`: số bị xóa = 0 (index.html không đổi số).
- `SectorPresent.report()` = `[]` ở 1440 và 390, sáng và tối. Chart.Instances 54 trong cả 4 lượt. Tràn ngang 390px = 0.
- Deep-link `?sub=map|outlook#mt1`, `?sub=world|vn|fmc#mt2`, `?sub=policy&pol=ad|tariff|fta#mt2`, `?sub=listed#mt14`, `?cy=shrimp#mt15` mở đúng pane. 51 link/ô số `.sp-*`: mọi `data-sp-target` có node đích.
- NOT_VERIFIED: bấm từng link/ô số rồi Back; Guest/Analyst; export/Phóng to/Ghép sau khi dời nhóm FMC (compare không bấm các nút này); kiểm mắt toàn bộ ảnh `shots/after/Tom/` (đã xem các trang chính 1440 sáng, ảnh 390 tối).

## Điểm analyst cần duyệt
- Câu hỏi đầu pane và câu hỏi mục 0.2/0.3/0.4/1.2/1.3/3.x (viết mới, trung tính).
- Gán chặng/tuyến ở 0.2 (ví dụ FMC ở "Chế biến – xuất khẩu"; thuế ở "Thị trường").
- Nhãn note tuyến lấy từ đoạn mô tả bản đồ cũ; câu "chỉ có FMC, một doanh nghiệp" lấy từ ghi chú audit.
- Khối Đánh giá ngành vẫn chưa chấm điểm.

## Backlog (slot không có dữ liệu)
- 0.1 lớp luồng (vật lý / thương mại / chính sách) cho sơ đồ.
- 0.3 chart cơ cấu sản phẩm/năng lực ngay tại Tổng quan (cần `ChartTypes.model`).
- 0.4 link trang cổ phiếu cho chip mã; bản đồ cơ sở (không có tọa độ).
- 1.2 dự án/công suất/mùa vụ (không có dữ liệu forward); 1.3 lịch văn bản dạng timeline (nguồn có ngày nhưng chỉ nằm trong chart/giải thích).
- Khối "Dữ liệu & phương pháp" gom ghi chú dài.
