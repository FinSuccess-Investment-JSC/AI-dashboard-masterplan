# Cá tra — báo cáo Phase C (Tổng quan ngành + Bức tranh ngành)

Ngày: 14/12/2026 (cập nhật Phase 4: trạng thái PASS). Phạm vi sở hữu: `Ca-tra/index.html`, `Ca-tra/app/sector-present-config.js` (mới). Không sửa file dữ liệu, không sửa engine (`pang-*.js`, `seafood-frame.js`, ...), không sửa bản chép `sector-present.*`.

## 1. Đã chuyển / thêm gì (chỉ trình bày)

Trang Cá tra đã có sẵn: đánh số mục 0.x / 1.x / 1–5.x, nhãn nhóm Bức tranh, thanh chặng 04 Chuỗi, ô số tóm tắt (tab-recap), subtitle tab Tổng quan. Vì vậy chỉ bổ sung các phần còn thiếu so với chuẩn Điện, bằng `SP_CONFIG` (không chứa số liệu):

| Khối | Nội dung |
|---|---|
| Đầu pane `.sp-head` (7 pane) | "NN · vai trò" + câu hỏi trung tính: 00 Toàn cảnh ngành, 01 Nguồn mới/sự kiện sắp tới, Bức tranh 01–05 (kèm link ngược "← Bản đồ ngành"). Phân định 01 (cầu nhập khẩu + cá thịt trắng cạnh tranh) và 03 (từng thị trường nhập khẩu) bằng câu hỏi. `header.pp-head` vẫn ẩn như cũ (quyết định 01/12, 26/11). |
| 0.2 "Từng chặng của chuỗi" (mới, chỉ điều hướng; Phase 4 dời lên đứng ngay sau 0.1) | Selector 1 cấp 4 chặng khớp 4 khâu sơ đồ 0.1 (Đầu vào / Nuôi trồng / Chế biến / Thị trường); mỗi chặng có câu hỏi, link tới chart thật ở Bức tranh (04, 02, 01, 03) và 3 ô số chép chữ từ thẻ 0.3 (cá giống, cá nguyên liệu, tỷ trọng thức ăn). Chỉ 1 phân khúc nên không có hàng cấp 1. |
| Nhãn nhóm Triển vọng | Định giá (1.1), Nhu cầu (1.2), Hiệu quả (1.3). |
| 1.4 "Lịch rà soát và mốc chính sách" (mới, chỉ link) | 6 link tới Gantt POR, thời gian POR, CBPG sơ bộ POR22, IUU, MMPA, văn bản 12 tháng (giữ `?sub=policy&pol=…#mt2`). |
| Link Bức tranh | cuối 01 → "Kim ngạch xuất khẩu theo tháng" (chỉ báo Việt Nam); cuối 02 → 03 Thị trường xuất khẩu. |

## 2. Chart cũ nằm đâu
Không chart nào bị dời hay sửa. 143/143 instance, 458/458 dataset hash còn nguyên vị trí cũ (chỉ 1 hash lệch do đồng hồ, xem 4). Manifest: `sectors/Ca-tra.manifest.json` (89 phần tử: 76 chart trong Tổng quan + Bức tranh, 13 module/khối). Id/anchor/`?sub=`/`?pol=` cũ không đổi, không cần alias.

## 3. Ngoại lệ so với blueprint
- **Không vẽ lại chart ở 0.2/0.4 (twin):** chart Cá tra là Chart.js thuần, `ChartTypes.model()` không có. Dùng link, không nhân bản.
- **Thứ tự mục 0.x (Phase 4):** 0.1 sơ đồ → 0.2 chuỗi chặng → 0.3 cơ cấu thị trường xuất khẩu → 0.4 cơ cấu giá thành nuôi. Dời nguyên node `#sp-ct-04` (`before:'#pg-q-501'` trong `sector-present-config.js`), hai thẻ donut giữ nguyên node/id/chart/dữ liệu; chỉ đổi chữ nhãn số `.pp-num` thành 0.3/0.4 bằng đoạn script cuối `sector-present-config.js` (engine đánh số theo thứ tự dựng nên cần ghi đè). Chart là Chart.js thuần nên vẫn không vẽ lại chart ở 0.2 (dùng link).
- **0.4 doanh nghiệp:** chip VHC/ANV/IDI/ACL nằm trong node "Nhà máy chế biến" của sơ đồ 0.1 (nút mở trang mã). Không tạo ma trận/tỷ lệ tự chủ mới.
- **0.1 lớp luồng:** chưa có bộ chọn 3 lớp (sơ đồ không có thuộc tính lớp từng node; ghi ở SHARED_LAYER).
- **Thứ tự "Kết quả → Nguyên nhân → Truyền dẫn" ở 04 (B3, giữ nguyên có chủ ý):** pane 04 là chuỗi đánh số 4.1–4.8 theo ba chặng Đầu vào (giống, thức ăn) → Sản xuất (sản lượng nuôi, cá nguyên liệu) → Đầu ra (giá phi lê, chênh lệch), cùng thanh `pp-flow` và các nhãn `sf-st-chain-in/prod/out`. Đây là chuỗi giá trị theo chiều dòng chảy, không phải khung Kết quả/Nguyên nhân/Truyền dẫn; "kết quả" (sản lượng nuôi 4.4) nằm giữa nhóm Sản xuất nên đảo thứ tự sẽ tách nó khỏi nhóm, làm số 4.x không còn liên tục và ngược chiều chuỗi. Không dời.
- **Khối gập "Dữ liệu & phương pháp" / "Nhận định lưu trữ":** không tạo. Các ghi chú trên card đều là ghi chú phạm vi/nguồn (không được gập). Khối Đánh giá chưa có luận điểm; nhận định lưu trong popover ⓘ do `dashboard-ui.js` giữ.
- **Dòng "Dữ liệu mới nhất" các pane Bức tranh:** không khai `asofFrom` (không có node ngày chung đáng tin; từng KPI/chart giữ kỳ riêng).
- Triển vọng chưa có dữ liệu forward riêng (dự án/công suất): không tạo 1.2 rỗng.

## 4. Kết quả test
- `capture.py` + `compare.py`: chart 143→143, bảng 29→29, dataset 458→458; missing 0; route/sub/id không mất; không `numbers_lost`; không lỗi console mới (5 lỗi có sẵn: journal.json 404, `closest`, `reading 'last'`).
- **B5 đã xử lý (Phase 4):** `scripts/sector_presentation/capture.py` nay khóa `Date.now()`/`new Date()` bằng `ctx.clock.set_fixed_time(--fixed-time)` (trước đó `set_system_time` vẫn để đồng hồ chạy tiếp nên hash chart 'Thời gian chịu thẻ vàng' trôi). Không sửa `pang-policy.js`. Kiểm: capture pre (13:08) và post (sau chỉnh trang, cách ~20 phút) cho hash dataset giống hệt (compare strict PASS, 458/458). Tom và Bia: capture bằng tool cũ (HEAD) so với tool mới, compare strict PASS cả hai.
- `numeric_diff Ca-tra`: PASS, số bị xóa 0. `file_hashes`: không có PROTECTED (chỉ 4 file của Ca-tra, SHARED 2 file do lead).
- Playwright 1440/390 × sáng/tối: `SectorPresent.report()=[]`, tràn ngang 0, không lỗi console mới.
- Phase 4: `compare.py --strict` pre/post PASS (chart 143→143, bảng 29→29, dataset 458→458, 0 missing, 0 data_changed, 0 table_changed, route còn); `numeric_diff.py Ca-tra` PASS. Playwright sáng/tối × 1440/390: `SectorPresent.report()=[]`, tràn ngang 0, console chỉ có 404 `journal.json` có sẵn. Thứ tự DOM mục 0.x: sf-q-map 0.1, sp-ct-04 0.2, pg-q-501 0.3, pg-q-502 0.4. Deep-link cũ `?sub=map|outlook#mt1`, `?sub=world|export|gmi|chain|policy#mt2`, `?sub=policy&pol=por|ad|iuu|mmpa|docs#mt2` đều mở đúng tab con. Back/Forward giữa `?sub=map#mt1` và `?sub=chain#mt2` đúng. Export, Analyst/Guest: NOT_VERIFIED.

## 5. Lỗi cũ phát hiện (không sửa)
- scope: bản đồ 0.1 có chữ về tôm/Ecuador/Ấn Độ (giữ nguyên).
- missing/stale: thị phần doanh nghiệp XK đến 10T/2024 (chart 2.5; theo thị trường có kỳ 9T/2023).
- UI/interaction: `e.target.closest is not a function`, `Cannot read properties of undefined (reading 'last')` (có sẵn); journal.json 404 khi chạy local.
- metadata/definition: chart sub-tab 03 giữ tên tiếng Anh; số mục Chính sách không liên tục (5.1, 5.4, 5.7, 5.9, 5.11) và "5.1" … có mục không id.
- legacy commentary: khối Đánh giá ngành trống ("MINH HỌA", chưa chấm điểm).
- UI: dataBrief ẩn, giữ nguyên.

## 6. Lỗi đã fix (chỉ UI)
Không có lỗi cũ nào được sửa (không cần).

## 7. Điểm analyst cần duyệt
1. (Đã xử lý Phase 4) chuỗi chặng ở 0.2; hai donut thành 0.3/0.4 (blueprint gộp cả hai vào 0.3).
2. Câu hỏi đầu pane (7) và nhãn nhóm Định giá/Nhu cầu/Hiệu quả.
3. 04 giữ thứ tự chuỗi (lý do ở §3); analyst có muốn đổi hẳn không.
4. Nhãn ô số trong 0.4 chép nguyên văn nhãn thẻ 0.3 (có chứa quy cách "30–35 con/kg", "0,7–1 kg/con").

## 8. Backlog (slot không có dữ liệu)
- Bộ chọn 3 lớp luồng cho 0.1 (cần dữ liệu lớp từng node).
- Vẽ lại chart ở chặng (cần `ChartTypes` hoặc model chart cho Chart.js thuần).
- 1.2 "Những thay đổi phía trước" (dự án/công suất/mùa vụ): chưa có dữ liệu forward riêng.
- Ma trận doanh nghiệp × mắt xích / tỷ lệ tự chủ: chưa có số liệu.
- Heatmap/hộp "Dữ liệu & phương pháp" cho 0.2: không có nội dung phương pháp riêng.
