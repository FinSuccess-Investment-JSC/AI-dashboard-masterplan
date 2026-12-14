# Ngành Đường (Sugar/): Tổng quan ngành + Bức tranh ngành (Phase C)

Trạng thái 14/12/2026. Chỉ sửa trình bày. File sở hữu đã đổi: `Sugar/index.html` (3 thẻ nạp), `Sugar/app/sector-present-config.js` (mới, chỉ selector/nhãn/câu hỏi/link, không số liệu). Không sửa bản chép `sector-present.*`, `data/`, `Dien/`, tab Tài chính/Chu kỳ/Chủ đề nóng/Nhật ký.

## 1. Đã chuyển gì
**Tổng quan ngành**
- Đầu pane mới `.sp-head` cho 00 và 01 ("NN · vai trò" + câu hỏi trung tính). Header cũ vẫn ẩn theo quyết định L1.
- 0.1: card `sugar-vc` (sơ đồ 4 tầng × 4 tuyến) được DỜI (không clone) vào mục 0.1; kèm link mở chặng 0.2 theo từng tuyến và link tới 4 sub-tab Bức tranh.
- 0.2: selector 2 cấp: Tuyến (Mía trong nước / Tinh luyện đường thô / Nhập khẩu / HFCS) → chặng (Đầu vào / Sản xuất / Đầu ra). Chặng vẽ lại chính model của chart gốc ("Cùng số với …") hoặc link. Chip mã: mía trong nước 5 mã (SBT QNS LSS SLS KTS, cùng core ở mắt xích 1-2 trong ma trận), tinh luyện 3 mã (SBT QNS LSS, core/support ở mắt xích 3).
- 0.3: cân đối VN (chSupplyDemand, chStocks), giá so khu vực (chRegional), cơ cấu thế giới (share sản xuất/tiêu dùng).
- 0.4: card ma trận `sugar-vc-co` dời vào mục 0.4 + link Tài chính ngành › Doanh nghiệp niêm yết và 3.6.
- 01 Triển vọng: khối Đánh giá ngành giữ nguyên (không chấm); 1.1 do engine dựng, thêm link từng biến tới chart thật; 1.2 (cung–cầu dự báo niên vụ: chart 1.3 và 2.3 của Bức tranh, vẽ lại cùng model); 1.3 Lịch văn bản (link tới 3 nhóm Chính sách).

**Bức tranh ngành**: cấu trúc đã sẵn nhóm 1.1…3.6, nhãn nhóm, thanh luồng. Thêm đầu pane `.sp-head` cho 01–04 (kèm link ngược Bản đồ ngành), link sang Chu kỳ ngành (pane 01) và Tài chính ngành (pane 03).

## 2. Chart cũ nằm đâu
Mọi chart giữ nguyên host/vị trí ở Bức tranh ngành. Bản đồ chart→mục mới nằm trong `Sugar.manifest.json` (73 phần tử). Bản vẽ lại ở Tổng quan chỉ là tham chiếu (16 instance mới, chỉ khi chặng mở).

## 3. Ngoại lệ
- Giữ thứ tự chuỗi giá trị Đầu vào → Sản xuất → Đầu ra ở 02/03 (không đảo thành Kết quả → Nguyên nhân) vì đổi thứ tự = dời nhiều card; 01 Toàn ngành đã mở bằng giá/cân đối.
- Chưa có bộ bật/tắt lớp luồng cho 0.1 (sơ đồ có sẵn 5 lớp chú giải + hover lọc; click node → 0.2 thay bằng link).
- Không gập `.sgc-foot` (ghi chú ma trận) vào "Dữ liệu & phương pháp": nó nằm trong vùng sugar-chain.js vẽ lại, dời sẽ gây nhân đôi.
- Không bật khối ẩn: `of-rest` (Vị trí trong chu kỳ, 5 DN, Đọc nhanh), dataBrief, `.pp-kpis`/`.pp-flow` mt2.
- KPI 0.2 lấy kỳ từ nhãn gốc (perFrom `.l`) để không gõ tay ngày/niên vụ; bỏ ô có nhãn gắn ngày (Sugar No.11, Đường trắng 27/10).
- Hàm ý trong thẻ 1.1 giữ tại chỗ (mô tả cơ chế, engine sinh; không có ngày gốc) – analyst duyệt.

## 4. Lỗi cũ (phân loại §8, không sửa)
- UI/interaction: pageerror `e.target.closest is not a function` và 404 `journal.json` (có sẵn từ baseline).
- metadata/definition: nhiều chart không dòng nguồn trên chart (diện tích mía, giá mía, nhập khẩu USDA) – nguồn chỉ trong ⓘ.
- missing/stale: giá mía 25/26* chỉ 1 nhà máy; ô RE–đường thô, tiêu hao mía/đường, thị phần lậu, giá HFCS = "—"; diện tích 2025/26 trống.
- source/quality: Sugar No.11 từ Yahoo SB=F (không chính thức); đường lậu là ước tính VCBS.
- scope: 5 mã mẫu; ma trận có ô "?" chưa xác minh.
- legacy commentary: "Vị trí trong chu kỳ" (AI 18/11/2026), "Đọc nhanh" ẩn; "Hàm ý" ở 1.1.

## 5. Lỗi đã fix (chỉ UI)
Không có lỗi cũ nào được sửa. (Trong lúc làm, sửa target link vào selector/Chính sách ẩn để mở đúng chặng.)

## 6. Kết quả test (capture after, port 8911)
- compare: PASS cả thường và `--strict`. charts 119→135 (16 = chart_added, tham chiếu chặng 0.2/0.3/1.2), tables 23=23, datasets 314→377 (chỉ thêm), missing=0, dataset hash đổi=0, không lỗi console mới (4 lỗi như baseline).
- numeric_diff Sugar: PASS (số bị xóa 0). file_hashes: Sugar chỉ thêm 3 file + đổi index.html.
- `SectorPresent.report()` = `[]` sau khi mở Triển vọng (trước khi mở, các mục 1.x chưa thấy node vì engine dựng khi mở – đúng thiết kế).
- Sáng/tối × 1440/390: scrollWidth − innerWidth = 0, không vỡ chart. Deep-link `?sub=map|policy&policy=tariff|world|vn#mt2`, `?ov=outlook#mt1` mở đúng; link 0.1→0.2, 0.4→3.6, 1.3→Chính sách mở đúng.
- NOT_VERIFIED: chia sẻ ảnh/Phóng to trên bản vẽ lại; Back/Forward sau link; Guest/Analyst.

## 7. Analyst cần duyệt
Gán chip mã theo tuyến (mía 5 mã, tinh luyện 3 mã); câu hỏi trung tính các mục; "Hàm ý" 1.1 có chuyển vào Nhận định lưu trữ không; khối ẩn of-rest có bật lại không.

## 8. Backlog (không có dữ liệu, không tạo slot)
RE–đường thô, tiêu hao mía/đường, giá HFCS, thị phần đường lậu, công suất tinh luyện theo thời gian, lịch phòng vệ dạng timeline số liệu, hạn ngạch/thuế theo năm tới, bộ lớp luồng 0.1.
