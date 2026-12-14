# Cao su: báo cáo Phase C (14/12/2026)

## Đã chuyển gì
Chỉ thêm lớp trình bày, không dời hay xóa node nào.
- `Cao-su/index.html`: thêm 3 thẻ nạp (`sector-present.css`, `sector-present-config.js`, `sector-present.js`). Không sửa dòng nào khác.
- `Cao-su/app/sector-present-config.js` (mới, không chứa số liệu): 7 đầu pane `.sp-head`, 1 hàng 3 ô tham chiếu ở Triển vọng 1.1, 7 link "Xem ở Bức tranh ngành".
- Tổng quan: đầu pane "00 · Toàn cảnh ngành" và "01 · Triển vọng" kèm câu hỏi trung tính. Link từ 0.1 (3 link: xuất khẩu, giá, cầu Trung Quốc), 0.2 (Chính sách đất), 0.3 (sàn tương lai, cung cầu), 0.4 (sản lượng, diện tích, năng suất) tới chart thật. Triển vọng 1.1: ba ô SVR 10, TSR 20, SHFE RU chép chữ từ KPI Bức tranh và bấm tới chart.
- Bức tranh: đầu pane "01 · Định giá", "02 · Đầu ra", "03 · Nhu cầu", "04 · Nguồn cung", "05 · Chính sách" kèm câu hỏi và link ngược Bản đồ ngành.

Trang vốn đã có sẵn cấu trúc kiểu Điện (0.1–0.5, 1.1, pp-panel 1.1–4.4, nhãn chặng `pp-stage`, thứ tự Giá, Xuất khẩu, Cầu Trung Quốc, Cung và tồn kho, Chính sách). Vì vậy không đổi số thứ tự hay route.

## Chart cũ nằm đâu
Mọi chart giữ nguyên vị trí và id host (`cs-10-host` … `cs-44-host`, `#sp-pane-land`, `#sp-pane-eudr`). Chi tiết trong `Cao-su.manifest.json` (70 mục: 57 chart instance của hai tab, các module, 5 pane). Chart đầy đủ vẫn ở Bức tranh; Tổng quan chỉ dùng link.

## Ngoại lệ (không làm)
1. Không dựng sub-tab "01 Toàn ngành" (blueprint 7.05): không có renderer twin (`ChartTypes.model(id)` là false cho mọi host Cao su) và sub-tab mới làm đổi số `?sub=`. Đường vào chart đại diện được thay bằng link ở 0.x và ô tham chiếu ở 1.1.
2. Không dựng selector 2 cấp 0.2 (chuỗi mủ / chế biến / đất): 0.1–0.3 là SVG tĩnh, không có KPI/chart theo chặng; sẽ phải tạo quan hệ mới.
3. Chỉ 3 ô tham chiếu giá ở 1.1: KPI của các sub-tab Xuất khẩu/Cầu/Cung chỉ được dựng khi mở sub-tab, nên lớp chung không đọc được lúc Triển vọng hiện ra.
4. Không bật lớp luồng cho 0.1 (sơ đồ không có thuộc tính lớp).
5. Header cũ `pp-head/ov-head` vẫn ẩn (quyết định L1).

## Lỗi cũ (phân loại master §8, không sửa)
- missing/stale: hai thẻ Triển vọng "Cầu Trung Quốc" và "Cung và tồn kho" hiển thị "Chưa đọc được số mới nhất trên trang" (thẻ Ba biến lỗi). Dữ liệu Comtrade Trung Quốc tới T10/2026, nhập Comtrade theo nước tới 2024 (kỳ giữ nguyên, không coi là hiện tại).
- UI/interaction: `pageerror: e.target.closest is not a function` và 404 `journal.json` có sẵn ở baseline (cả trước và sau).
- legacy commentary: các đoạn "Hàm ý" / "Kiểm tiếp" trong 3 thẻ Triển vọng do `outlook-config.js` sinh, chưa đóng khung "Nhận định lưu trữ" (nằm ở file dùng chung ngoài phạm vi; cần analyst/lead quyết).
- source/quality: ghi chú 0.4 nhắc "Nhận diện qua vệ tinh" dùng Sentinel-2 ~2020 (giữ nguyên).
- scope: bản đồ 0.4 phụ thuộc leaflet CDN; trong môi trường test bị chặn mạng nên không kiểm được tile.

## Lỗi đã fix (chỉ UI)
Không có lỗi UI riêng của Cao su cần sửa. Lỗi của lớp chung đã được lead sửa ở Phase B.

## Kết quả test (cổng 8905, lazy=0, giờ cố định)
- capture after: 146 chart, 225 trạng thái, 12 bảng, 484 dataset (đúng bằng before). `compare.py`: PASS; chart_added/route_missing/sub_missing/href_missing/id_missing/new_errors đều rỗng.
- Anchor id: không mất id nào; thêm 8 id mới (`sp-cs-*`). Route 18/18 giữ.
- `numeric_diff Cao-su`: PASS, số bị xóa = 0 (mọi số trong index.html/config là số của token id/kích thước, không phải dữ liệu).
- `SectorPresent.report()` = `[]` sau khi mở Triển vọng (lần đầu có 1 mục chờ vì pane Triển vọng dựng lười, tự giải quyết).
- Sáng/tối × 1440/390: không tràn ngang (scrollWidth - innerWidth = 0), `report()` rỗng. NOT_VERIFIED: soi mắt toàn bộ ảnh 390px/tối (chỉ kiểm số đo; đã xem ảnh sáng 1440 của Triển vọng).
- Deep-link `?sub=policy|supply|export#mt2`, `?ov=outlook#mt1`, `#mt14` mở đúng pane. Bấm link "Xem ở Bức tranh ngành › 02" mở `?sub=export#mt2` và thấy `#cs-20-host`.
- Lỗi console: giữ y như before (4 mục).
- NOT_VERIFIED: chuyển đổi Guest/Analyst; Back/Forward của link `go`; tile bản đồ (CDN bị chặn).

## Điểm analyst cần duyệt
1. Câu hỏi trung tính ở 7 đầu pane.
2. Có muốn dựng "01 Toàn ngành" (đổi số sub-tab) hay giữ link 0.x.
3. Đóng khung "Hàm ý" của Triển vọng thành nhận định lưu trữ (file dùng chung).
4. Khối Đánh giá ngành vẫn "Chưa chấm điểm"; không điền.

## Backlog (slot không có dữ liệu)
- Dữ liệu đất/KCN dạng chart/series (hiện chỉ có SVG module chính sách), selector 0.2 theo chặng.
- Capacity/utilization cao su (0.3 theo blueprint): chỉ có diện tích/năng suất/sản lượng.
- Mốc EUDR/đất dạng timeline `.sp-tl`: các mốc đã nằm trong module chính sách; chưa gom.
- Lớp luồng thương mại/quy định cho 0.1.

---

# Phase C2 (14/12/2026): hoàn thiện blocker, lên PASS

## Đã làm thêm
- **01 Toàn ngành** (`?sub=all#mt2`, khóa `all`): sub-tab đầu của Bức tranh ngành, mở mặc định khi không có `?sub=`. Pane chỉ chứa 4 mục 1.1–1.4 (Định giá, Đầu ra, Nhu cầu, Nguồn cung) với link "Xem ở Bức tranh ngành › …" tới chart gốc (`cs-10/13/16`, `cs-20/26`, `cs-33/30`, `cs-43/40`). Không dời, không nhân bản chart; không số mới. Route theo khóa: `?sub=price|export|demand|supply|policy#mt2` mở đúng pane cũ; chỉ nhãn đổi 01-05 thành 02-06 và số câu hỏi 1.x thành 2.x ... 4.x thành 5.x.
- **0.2 selector** (Tổng quan › Bản đồ ngành): "Chuỗi mủ / Chế biến và tiêu thụ / Giá trị tài sản đất", mỗi chặng chỉ link tới chart có tiêu đề thuộc chặng (sản lượng/diện tích FAO, cung cầu ANRPC; DPR khai thác, thu mua; giá, xuất khẩu; DPR giá bán so SVR 10; cầu Trung Quốc; Chính sách đất; thanh lý/đền bù đất/KCN ở Tài chính ngành › Doanh nghiệp niêm yết). Các mục 0.2–0.5 cũ đổi nhãn thành 0.3–0.6.
- **Nhận định lưu trữ**: 3 đoạn "Hàm ý" của Triển vọng đóng khung qua `archives` trong `sector-present-config.js` (như Sua/Chăn nuôi), ngày 30/11/2026 (ngày chốt outlook-config.js).
- File sửa (đều là file riêng của Cao su): `Cao-su/index.html` (nút + pane `all`, nhãn 01-06, `?v=`), `app/rubber.js` (PIC.all rỗng, số câu hỏi, mặc định `all`, vẫn dựng sẵn Giá cao su để Triển vọng đọc số), `app/rubber-more.js` (số câu hỏi), `app/rubber-chain.js`, `app/rubber-map.js` (nhãn 0.x), `app/sector-present-config.js`.

## Kết quả kiểm (cổng 9111-9113, lazy=0)
- capture pre/post: 146 chart, 225 trạng thái, 12 bảng, 484 dataset, 93 lượt bấm; không chart mất/đổi dữ liệu, không bảng đổi, không lỗi console mới.
- `compare.py --strict`: FAIL chỉ vì 3 loại artefact, không phải mất dữ liệu: (1) `route_missing` 2 URL do chính capture ghi lại từ trạng thái mặc định cũ (`?sub=price#mt1`, `?ov=outlook&sub=price&policy=land#mt14`); mặc định mới là `sub=all`; (2) `numbers_lost_minor` nhãn số câu hỏi `1.5/1.6/1.7/3.4/3.5` do đánh số lại; (3) `numbers_lost` `2026` 78 thành 76 và `09/11/12` mỗi số thiếu 1: đó là dòng "Dữ liệu mới nhất" (ngày ARBC/World Bank) của pane Giá cao su, nay chỉ hiện khi mở pane đó vì pane mặc định là Toàn ngành. Dòng vẫn có ở `?sub=price`.
- Playwright: 6 route `?sub=<khóa>#mt2` mở đúng pane; sáng/tối x 1440/390 không tràn ngang (scrollWidth - innerWidth = 0); `SectorPresent.report()` = `[]`; 3 khối archive có; click link ở 01 Toàn ngành mở `?sub=export` / `?sub=supply`; link `?sub=listed#mt14` mở Tài chính ngành và thấy `#cs-57-host`. NOT_VERIFIED: soi mắt ảnh (chụp màn hình Playwright bị timeout), Guest/Analyst.

## Blocker còn lại
Không còn blocker cấu trúc. Còn: 01 Toàn ngành là trang link (không twin vẽ lại, vì `ChartTypes.model` false cho host Cao su); lớp luồng 0.1, capacity 0.3, timeline mốc đất/EUDR: chưa có dữ liệu/chưa gom.
