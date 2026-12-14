# Sữa: Tổng quan ngành và Bức tranh ngành (Phase C, 14/12/2026)

## 1. Đã chuyển gì
File sở hữu đã sửa/thêm: `Sua/index.html` (3 thẻ nạp), `Sua/app/sector-present-config.js` (mới). Không có file dữ liệu nào đổi.

Sữa đã dùng khung Điện từ 28/11 (pkg-frame: pp-panel 1.1…, nhóm chặng, thanh Số kỳ), nên Bức tranh chỉ được thêm lớp trình bày:
- **Đầu pane** `NN · vai trò` + câu hỏi trung tính cho 7 pane (00, 01 Triển vọng, 01–05 Bức tranh); pane 01–05 có link ngược "Bản đồ ngành". Câu hỏi lấy từ phụ đề cũ của pane (đang ẩn), không thêm khẳng định.
- **Nhãn nhóm** ở 01 Toàn ngành: "Sản xuất" (1.1–1.2), "Nhu cầu" (1.3–1.4). Pane 02, 03, 04 đã có sẵn nhãn chặng (Đầu vào/Sản xuất/Bù đắp/Tự chủ…), không thêm.
- **Link tới Tài chính/Chu kỳ**: cuối pane 01 (Tài chính › Doanh nghiệp niêm yết, Chu kỳ ngành) và cuối pane 03 (Tài chính › 01 Tài chính ngành). Link Chu kỳ dùng `?view=cycle#mt15`.
- **Tổng quan › 00 Bản đồ ngành**
  - 0.1 giữ nguyên sơ đồ 5 cột (đã có 3 chế độ: Luồng vật lý / Luồng giá trị / Quan hệ & yếu tố ảnh hưởng, nút Đặt lại, chọn VNM/MCM/IDP/HNM, chọn loại sản phẩm). Thêm khối "Đọc tiếp từ sơ đồ" (8 link tới đúng chart).
  - 0.2 selector 2 cấp, 4 tuyến: Sữa tươi trong nước (đàn bò, sữa tươi nguyên liệu, trang trại); Nguyên liệu nhập khẩu (giá, nhập khẩu, nước cung cấp); Chế biến & sản phẩm (sản lượng, biên gộp); Phân phối & tiêu dùng (nhân khẩu, tiêu dùng, thị trường). Mỗi chặng dùng chart vẽ lại từ cùng model (nhãn "Cùng số với …") hoặc ô số chép chữ từ KPI có sẵn, kèm link.
  - 0.3 một nhóm 4 chặng, mỗi chặng một phạm vi dữ liệu (nguồn lực trong nước; sản lượng chế biến; nhập khẩu theo thị trường; doanh thu VNM theo thị trường). Không ghép hai phạm vi vào một chart.
  - 0.4 không có bản đồ/tọa độ: chặng "Đàn bò trang trại doanh nghiệp" (chart + link 2.6) và chặng link sang Tài chính ngành.
- **Tổng quan › 01 Triển vọng**: giữ khối Đánh giá ngành (MINH HỌA, chưa chấm điểm) và 1.1 do `sector-overview.js` dựng. Thêm: khối link "Chart nguồn của ba biến" (tới 1.1, 1.2, 3.1, 3.2), 1.2 Những thay đổi phía trước (link mục tiêu tự chủ 2030/2045 và Kế hoạch 2026), 1.3 Lịch văn bản (link 5.4, 5.2, 5.6). Ba đoạn "Hàm ý" nằm trong khối "Nhận định lưu trữ · 30/11/2026", nguyên văn, vẫn mở sẵn.

## 2. Chart cũ nằm đâu
Mọi chart/bảng/KPI/module cũ vẫn ở đúng vị trí và id cũ. Tổng quan chỉ thêm tham chiếu (chart vẽ lại cùng model hoặc link). Chi tiết từng phần tử: `Sua.manifest.json` (58 phần tử, trường `overview_reference` nêu vị trí tham chiếu mới). Route `?sub=…#mtN`, `?ov=outlook`, alias `mt3/mt6/mt9`, hash `#rf-q-*` kiểm lại, mở đúng.

## 3. Ngoại lệ
- Thứ tự "Kết quả → Nguyên nhân → Kênh truyền dẫn" trong pane 02 và 03 chưa đảo: pane đang đi theo chuỗi Đầu vào → Sản xuất → Đầu ra do `pkg-frame.js` dựng kèm thanh chặng; đảo DOM sẽ phá thanh chặng. Giữ nguyên, ghi để lead quyết.
- Không có chip mã có href trong sơ đồ (chip là SVG tooltip), nên 0.2 không thêm chip doanh nghiệp. Không bịa href.
- Không có chặng "Phân phối" (GT 56,1%, MT 26,8%, online 1,2%) dạng chart: số chỉ có trong sơ đồ 0.1, giữ ở 0.1.
- Phương pháp/giải thích: không có khối chữ dài nằm ngoài popover ⓘ để đưa vào "Dữ liệu & phương pháp" (method/insight của chart vốn đã ở popover). Không dùng `methods`.
- Số kỳ: chart vẽ lại ở 0.2–0.4 có thanh Chu kỳ/Số kỳ riêng (giới hạn của lớp chung). Default giữ như chart gốc.

## 4. Lỗi cũ (phân loại master §8), không sửa
- Metadata/definition: nhãn KPI lặp/ghép ("Tổng tỷ suất sinh · Tổng tỷ suất sinh", "GIÁ SỮA BỘT, ĐƯỜNG… · SMP" thiếu đơn vị).
- Missing/stale: 2.3–2.4 còn dòng "Chưa có nguồn thay thế Wi — đang tìm nguồn công khai" (giữ; không nạp lại Wi). Đàn bò VNM+MCM 2022–2023 không có số; bao bì, xuất khẩu N/A ở sơ đồ; công suất, thị phần dùng số 2023–2024.
- Source/quality: số tự chủ "khoảng 40%" là số hội thảo, không phải thống kê chính thức.
- Scope: dải chạy hàng hóa ở header dùng chung với Bia (đường, dầu cọ, ngô, khô đậu, SMP, WMP); Triển vọng 1.1 và pane 05 lặp chart sản lượng/CPI (đúng ý "Cùng số với").
- Legacy commentary: "Hàm ý" ở Triển vọng (nay trong khối lưu trữ, ngày 30/11/2026 lấy từ chú thích trong `outlook-config.js`, cần analyst xác nhận ngày gốc); `insight` AI trong popover ⓘ của chart; khối Luận điểm chính trống.
- UI/interaction: `.pp-head`/`.pp-asof` đang ẩn (quyết định cũ). Số kỳ là điều khiển dùng chung giữa các tab, chọn ở Tổng quan sẽ áp sang Bức tranh (hành vi sẵn có).

## 5. Lỗi đã fix (chỉ UI)
Không có lỗi cũ nào cần fix UI. Phát hiện và sửa trong lúc làm: link `#mt15` bị hiểu là anchor nội trang, đổi thành `?view=cycle#mt15`.

## 6. Kết quả test
- `capture.py` after (port 8912/8913) + `compare.py`: chart baseline 130, giữ đủ 130, missing 0; chart_added 17 (trạng thái chart vẽ lại ở 0.2–0.4); bảng 32/32; dataset hash đổi 0; route/sub/id/href mất 0; lỗi console không mới (chỉ 404 `journal.json`, `closest is not a function` có từ baseline). `--strict`: chỉ còn mục dưới.
- **Đã sửa (14/12/2026, QA lần 2)**: nguyên nhân `numbers_lost` `+8,1%`/`+2,6%` là thanh Số kỳ chung (compact-layout) mới xuất hiện ở Tổng quan và ghi `chosen` dùng chung sang Bức tranh. Đã ẩn thanh Số kỳ chung ở Tổng quan bằng một dòng CSS trong `sector-present.css` (`.ov-nav + .cl-tools .cl-period`); chart vẽ lại vẫn giữ Chu kỳ/Số kỳ riêng từng chart. Chạy lại capture (cổng 8962) + `compare.py --strict`: RESULT PASS, chart 130 giữ đủ 130, missing 0, chart_added 17, bảng 32/32, dataset 283/283; `numeric_diff.py Sua`: số bị xóa 0.
- `SectorPresent.report()` = `[]` sau khi mở Bản đồ ngành và Triển vọng (trước khi mở Triển vọng lần đầu có 6 mục chờ vì engine dựng khi mở).
- 1440px và 390px, sáng/tối: không tràn ngang (0), không vỡ chart. Deep-link `?sub=supply|input|policy|map#…`, `?ov=outlook`, `?sub=listed#mt14` mở đúng. Link 0.1, 1.3, Chu kỳ, ô số: mở đúng tab con và cuộn tới đích; Back không vỡ.
- `file_hashes.py --owned Sua`: Sua chỉ đổi `index.html` + file thêm (config, sector-present.*). `numeric_diff.py Sua`: số bị xóa 0.
- NOT_VERIFIED: kiểm bằng bàn phím và trình đọc màn hình; export/chia sẻ ảnh của chart vẽ lại; Guest/Analyst; thao tác chạm trên thiết bị thật.

## 7. Điểm analyst cần duyệt
1. Ngày gốc 30/11/2026 của "Hàm ý" (suy từ chú thích code).
2. Tên 4 tuyến ở 0.2 và câu hỏi các mục 0.2–0.4, 1.2, 1.3.
3. Có đảo thứ tự Kết quả → Nguyên nhân ở pane 02/03 hay không (cần sửa engine dùng chung).
4. Có đưa lại chip mã vào 0.2 hay không (cần href trang doanh nghiệp).
5. (Đã xử lý) thanh Số kỳ chung không còn hiện ở Tổng quan.

## 8. Backlog (slot không có dữ liệu/không dùng được)
- Kênh phân phối (GT, MT, online, cửa hàng riêng, xuất khẩu) dạng chart: chưa có chuỗi riêng.
- Bản đồ trang trại/nhà máy (tọa độ): chưa có.
- Chip doanh nghiệp có link cho 0.2: chưa có href trong sơ đồ.
- Lớp luồng riêng cho 0.1: đã có 3 chế độ trong sơ đồ, không thêm lớp mới.
- Dự báo/giá kỳ vọng sữa bột, lịch GDT: chưa có dữ liệu.
- Nhập khẩu 2.3–2.4: chờ nguồn thay thế Wi (không tự nạp).
