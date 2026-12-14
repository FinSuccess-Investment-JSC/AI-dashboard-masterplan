# Ngành Điện: cách tổ chức thông tin tab "Tổng quan ngành" và "Bức tranh ngành"

**Dashboard ngành FinSuccess (FISC Terminal) · trang `Dien/` · trạng thái ngày 14/12/2026**

Tài liệu trình duyệt. Nội dung mô tả đúng những gì người xem đang thấy trên trang Điện: mỗi tab có gì, theo thứ tự nào, mỗi chart nói về chỉ tiêu gì và dữ liệu lấy ở đâu. Tài liệu không đề xuất thay đổi; các điểm cần quyết nằm ở mục B.

**Cách lập:** mở trang thật trên trình duyệt (bản đang chạy trên nhánh chính), bấm qua mọi tab, sub-tab và nhãn con. Ghi lại tiêu đề, loại chart, chỉ tiêu, bộ lọc và dòng nguồn. Sau đó đối chiếu với code và file dữ liệu để bổ sung tần suất và cách tính. Ô nào ghi "(chưa xác định)" là chưa kiểm chứng được.

---

## A. Khung trang Điện

| Thành phần | Nội dung |
|---|---|
| Dải đầu trang | Số mã niêm yết · Vốn hóa ngành · P/E trung vị · P/B trung vị (kèm mức 5 năm); dải chạy 11 chỉ tiêu: than Newcastle, LNG JKM, Henry Hub, Brent, sản lượng hệ thống ngày, Pmax, tỷ trọng than, tỷ trọng thủy điện, gió + mặt trời, than Úc (WB), ONI/El Niño |
| Thanh tab lớn | **Tổng quan ngành** · **Bức tranh ngành** · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên (tài liệu này chỉ mô tả hai tab đầu) |

### A1. Tab "Tổng quan ngành": ngành điện vận hành thế nào, điều gì có thể làm đổi luận điểm
| Sub-tab | Nội dung chính |
|---|---|
| **00 Bản đồ ngành** | 0.1 Sơ đồ dòng điện, dòng tiền và quyết định huy động (đi qua ai) → 0.2 Chuỗi giá trị theo 6 loại nhà máy (thủy điện, than, khí nội, LNG, gió, mặt trời): mỗi khâu Nguồn đầu vào → Huy động → Đầu ra có ô số và chart → 0.3 So công suất đặt với sản lượng thực phát → 0.4 Bản đồ ~540 nhà máy |
| **01 Triển vọng** | Khối Đánh giá ngành · Luận điểm → 3.1 Mục tiêu công suất Quy hoạch điện VIII → 3.2 Lịch văn bản và sự kiện tác động giá điện |

### A2. Tab "Bức tranh ngành": số liệu vận hành theo từng loại nguồn, rồi đến doanh nghiệp và chính sách
| Sub-tab | Nội dung chính |
|---|---|
| **01 Toàn hệ thống** | 6 KPI, cơ cấu nguồn theo ngày, 8 nhóm chart (1.1–1.8): sản lượng, phụ tải, tỷ trọng nguồn, giá thị trường |
| **02 Thủy điện** | 2 KPI; 2.1–2.4: mực nước và lượng nước về các hồ, bảng nhiệt lượng mưa, dự báo mưa GFS, ENSO |
| **03 Nhiệt điện than** | 6 KPI; 3.1–3.3: giá than quốc tế và sản lượng nhiệt điện than |
| **04 Nhiệt điện khí** | Hai nhãn con: "Nhiệt điện khí" (4.1–4.4, khả năng cấp khí Đông Nam Bộ) và "Nguồn cung khí" (khí trong nước 19 chart; LNG nhập khẩu khoảng 20 chart) |
| **05 Gió & mặt trời** | 4 KPI; 5.1 và 5.3; khối 5.2 (5.2a–5.2f): so lịch sử, diễn biến, bản đồ nhiệt tuần/tháng, dự báo GFS, suất phát điện theo ngày |
| **06 Sản lượng doanh nghiệp** | Ba nhóm: nhiệt điện (POW, PGV); thủy điện (bản đồ, 6 KPI, 9 chart, tiến độ kế hoạch); gió & mặt trời (CHP, REE, PGV) |
| **07 Chính sách** | Nhóm 1 "Quy hoạch & đầu tư": Quy hoạch điện VIII điều chỉnh, 7 nhãn con, khoảng 29 mục. Nhóm 2 "Giá điện & hợp đồng": 7 loại giá, khung giá phát điện, mô hình PPA, DPPA và mô phỏng CfD |
| **08 Trúng thầu** | Dữ liệu đấu thầu của PC1 và TV2: 3 KPI, chart theo năm, bảng theo mã, mức tập trung khách hàng, pipeline gói thầu, danh sách gói (Finsuccess Data Center) |

### A3. Nguồn dữ liệu chính
- **Tự động mỗi ngày:**
  - Bản tin vận hành hệ thống điện của EVN.
  - Giá nhiên liệu: World Bank, ICE Newcastle/JKM, EIA Henry Hub, Brent.
  - Chỉ số khí hậu NOAA (ONI, Niño 3.4).
  - Giá cổ phiếu, P/E, P/B (WiData).
- **Hồ thủy điện:** EVN chặn IP nước ngoài, nên dữ liệu được chụp bằng máy ở Việt Nam (06:40 và 18:40).
- **Nhập tay theo lịch, có nguồn ghi rõ:**
  - Giá thị trường FMP, CAN.
  - Giá bán lẻ EVN.
  - Khung giá phát điện, FIT.
  - Văn bản chính sách, Quy hoạch điện VIII.
- **Doanh nghiệp:** báo cáo tài chính, bản tin IR, báo cáo sản lượng.
- **Đấu thầu:** Finsuccess Data Center.

---

## B. Điểm cần lưu ý khi duyệt

1. **Khối "Đánh giá ngành · Luận điểm" đang trống.** Khối hiển thị nhãn "MINH HỌA", "Chưa chấm điểm", "Chưa có luận điểm cho kỳ này" và không có Catalyst.
2. **Có trong mã nhưng bị ẩn, người xem không thấy:**
   - Khối "Bản tin dữ liệu" 4 thẻ ở đầu Tổng quan.
   - Thanh luồng Đầu vào → Sản xuất → Đầu ra ở sub-tab 02, 03, 04.
   - Dải KPI và tiêu đề của sub-tab 04.
3. **Dữ liệu cũ hoặc thiếu:**
   - Thủy điện 2.3: mưa thực tế dừng ở 08/12/2026, trang đang báo "Dữ liệu quá hạn". Hồ EVN mới nhất ngày 09/12 vì máy chụp tại Việt Nam ngừng chạy. Đang chạy bù.
   - LNG nhập khẩu theo Hải quan chỉ có đến T7/2023, nhiều KPI hiện N/A.
   - Thủy điện ở 06: KPI "Hoàn thành kế hoạch năm" và "Giá bán bình quân" hiện "—".
   - Trúng thầu: TV2 là mẫu nhỏ (9 kết quả); "Tỷ lệ thắng" hiện "—"; nguồn e-GP tự động chưa bật.
4. **Hiển thị có vẻ sai:**
   - Gió & mặt trời: hai thẻ KPI độ lệch tiềm năng hiện mốc "31/12/2000".
   - Thẻ sản lượng lấy tháng dở T12/2026, nên mức so cùng kỳ rất âm.
   - Chart "Capacity Factor theo nhà máy" (06 thủy điện) có đường vượt xa 100%.
   - Khung tên "Công suất" ở 05 thực chất là bức xạ và tiềm năng phát điện.
5. **Chưa đủ chiều sâu:**
   - Gió & mặt trời ở 0.2 không có chart công suất, tốc độ gió, bức xạ hay cắt giảm công suất.
   - Sub-tab 03 chỉ có giá than quốc tế, không có giá than trong nước.
   - Sản lượng doanh nghiệp gió & mặt trời chỉ có CHP, REE, PGV, dù bản đồ có thêm GEG, HDG, TTA, BCG.
6. **Phạm vi số liệu:**
   - Thủy điện 0.2 chỉ tính nhà máy từ 10 MW trở lên (236 nhà máy), nên thấp hơn công suất đặt EVN công bố.
   - Bản đồ 0.4 thiếu 30 nhà máy chưa có tọa độ.
   - Khí nội và LNG hiện chung một tỷ trọng gộp, vì EVN không tách LNG.
7. **Lịch "Sắp tới" (3.2) có nhiều mục "Chưa có ngày":** kế hoạch thị trường điện 2027, đàm phán FIT 173 nhà máy, khung giá gió ngoài khơi, pin lưu trữ, sinh khối, điện rác, thủy điện tích năng.

---

## C. Chi tiết

Phần chi tiết gồm:
- Tab Tổng quan ngành.
- Tab Bức tranh ngành, từng sub-tab, mỗi sub-tab có luồng dữ liệu và ghi chú riêng.
- Luồng dữ liệu tổng của trang.
- Ghi chú quan sát chung.

Cột "#" là số mục hiển thị trên trang.

### Dải đầu trang và thanh tab

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên

**Dải đầu trang:**
- Dòng điều hướng "Ngành › Điện" và nút chuyển chế độ xem "Khách | Analyst", nút đổi giao diện sáng/tối (phía trên bên phải). Cột trái là menu danh sách ngành kèm ô "Nhập tên ngành…".
- Hàng thông tin ngành, nhãn "NGÀNH Điện", gồm 4 chỉ tiêu: **Số mã niêm yết** (mã); **Vốn hóa ngành** (nghìn tỷ đồng, tổng vốn hóa các mã trong danh sách doanh nghiệp điện); **P/E trung vị** (lần, kèm "5 năm: …" là trung vị các trung vị P/E 5 năm của từng mã); **P/B trung vị** (lần, kèm "5 năm: …"). Dòng nguồn bên phải: "Nguồn: WiData · <ngày dữ liệu>" (dữ liệu giá, P/E, P/B, vốn hóa lấy qua API VNDirect do WiData cung cấp, trang hiển thị nhãn WiData).
- Dải chạy giá (ticker, nền xanh đậm, chạy ngang liên tục), 11 mục theo thứ tự: Than Newcastle (USD/t) · LNG JKM (USD/MMBtu) · Henry Hub (USD/MMBtu) · Brent (USD/thùng) · Sản lượng HT (triệu kWh, sản lượng hệ thống ngày) · Pmax ngày (MW) · Tỷ trọng than (%) · Tỷ trọng thủy điện (%) · Gió + mặt trời (triệu kWh) · Than Úc (WB) (USD/t) · ONI · El Niño (°C). Mỗi mục có giá trị mới nhất và mũi tên thay đổi so với kỳ trước (phần trăm; riêng tỷ trọng và ONI là chênh lệch điểm). Bấm vào mục mở trang nguồn gốc.
- Khối "Bản tin dữ liệu" (4 thẻ: sản lượng điện từ đầu năm, tỷ trọng nhiệt điện than, giá thị trường điện FMP, giá bán lẻ bình quân) có trong mã nhưng **bị ẩn** (do khối "Đánh giá ngành" thay thế), người xem không thấy.

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Tab trả lời "ngành điện vận hành thế nào và điều gì có thể làm đổi luận điểm". Đi từ sơ đồ bản đồ ngành (điện, tiền, quyết định huy động đi qua ai), tới chuỗi giá trị chi tiết theo từng loại nhà máy, so công suất đặt với sản lượng thực phát, bản đồ nhà máy; rồi sang triển vọng (khối đánh giá ngành, mục tiêu công suất Quy hoạch điện VIII, lịch văn bản tác động giá điện). Tiêu đề tab: "Tổng quan ngành điện – nhìn để hiểu ngành, bấm để phân tích: bản đồ ngành (gồm chuỗi giá trị từng công nghệ) → triển vọng". Doanh nghiệp niêm yết nằm ở tab Tài chính ngành.
**Sub-tab:** 00 Bản đồ ngành (phụ đề "Toàn cảnh ngành") · 01 Triển vọng (phụ đề "Nguồn mới, sự kiện sắp tới"). Hàng sub-tab có thêm bộ chọn **Số kỳ** (3 · 5 · 8 · 10 · Tất cả) ở bên phải, đặt số kỳ chung cho các chart dạng chuỗi trong sub-tab đang mở.

#### 1.1 Sub-tab 00 Bản đồ ngành
Tiêu đề đầu pane: "00 · Toàn cảnh ngành / Bản đồ ngành / Điện, tiền và quyết định huy động đi qua những ai?"

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | Điện đi từ đâu, tiền đi qua ai, ai quyết định huy động? | Sơ đồ luồng (SVG) | 5 cột: Nguồn đầu vào (Lào/Trung Quốc; Than nội & nhập khẩu; Khí mỏ trong nước; LNG nhập khẩu; Nước về hồ; Gió; Bức xạ mặt trời) → Nhà máy phát điện · doanh nghiệp niêm yết (Nhiệt điện than, Điện khí khí trong nước, Điện khí LNG, Thủy điện, Điện gió, Điện mặt trời, kèm chip mã cổ phiếu và % sản lượng từ đầu năm) → Truyền tải (EVNNPT 500/220 kV) → Phân phối (Điện lực ≤110 kV) → Khách hàng (sản xuất · sinh hoạt). Phía trên: Bộ Công Thương (quy hoạch, khung pháp lý, cơ chế giá), NSMO (điều độ hệ thống, vận hành thị trường điện). Phía dưới: DPPA, Thị trường điện (SMP, CAN, FMP), EVN/EPTC (mua buôn, hợp đồng PPA), Thu tiền điện (tổng công ty điện lực), khối EPC – Tư vấn – Xây lắp – Thiết bị điện (PC1, TV2, TV3, TV4, GEX, GEE). Câu chú: "Ba lớp luồng tách riêng, bật/tắt từng lớp. Bấm một loại hình để mở chuỗi giá trị chi tiết." | 3 nút lớp luồng: Luồng vật lý (nhiên liệu, năng lượng, điện) · Luồng thương mại (hợp đồng, mua bán, thanh toán) · Điều độ & quy định (lệnh huy động, giá, cơ chế thị trường) + nút "Đặt lại". Di chuột làm nổi luồng liên quan, bấm một khâu xem vai trò, Esc bỏ chọn; bấm loại hình phát điện nhảy sang 0.2; bấm chip mã mở trang cổ phiếu | % sản lượng: bản tin vận hành ngày EVN, tính từ đầu năm tới ngày mới nhất, cùng ngày đối chiếu với 0.3. Vai trò đơn vị theo Luật Điện lực 61/2024, TT 29/2026/TT-BCT, bảng 18 doanh nghiệp. Phần "Dữ liệu & phương pháp" thu gọn bên dưới |
| 0.2 | Mỗi loại nhà máy tạo doanh thu và tốn chi phí ở khâu nào? | Khối chọn công nghệ + thanh khâu + dải ô số + chart | Chọn một trong 6 loại nhà máy; mỗi loại có tiêu đề (tên, nguyên liệu đầu vào, "Tỷ trọng từ đầu năm"), thanh các khâu 01 → 04 (Nguồn đầu vào / Sản xuất điện / Huy động / Bán điện & thanh toán), mỗi khâu có dải ô số và chart riêng (xem 0.2a–0.2f), dòng chip "DOANH NGHIỆP" và mục thu gọn "Dữ liệu & phương pháp" (mô tả chức năng từng khâu) | 6 nút công nghệ: Than · Khí nội · LNG · Thủy điện · Gió · Mặt trời; bấm khâu để đổi ô số/chart; nút Phóng to, Ghép, Chia sẻ ảnh (tiện ích chung); từng chart có Bảng, Tùy chỉnh, chọn series 2026/2025/TB 2023–2024; trạng thái nhớ qua `?t=&s=` | Xem từng dòng bên dưới |
| 0.2a | Than (Nhiệt điện than; 3 khâu: Nguồn đầu vào, Huy động, Bán điện & thanh toán) | Ô số + line chart | Khâu 01: ô Than Newcastle (USD/tấn, thay đổi 3 tháng), Than Úc World Bank (USD/tấn, tháng), Than nội theo mốc khung giá (đ/tấn, tham số 2026), Nhiệt trị than nhập (kcal/kg, tham số QĐ 1692/QĐ-BCT); chart "Giá than Úc (World Bank)" (USD/tấn, bình quân tháng), "Giá than Newcastle" (USD/tấn, giá đóng cửa phiên, 1 năm). Khâu 02: ô Tỷ trọng sản lượng, Sản lượng (tỷ kWh, % so cùng kỳ), 3 tháng so cùng kỳ, Hệ số công suất (ước, theo công suất đặt EVN cuối 2025); chart "Nhiệt điện than: sản lượng bình quân ngày theo tháng" (triệu kWh/ngày; năm nay, năm trước, TB 2023–2024) và "Tỷ trọng than và thủy điện theo tháng" (% sản lượng hệ thống). Khâu 03: ô FMP, FMP so cùng kỳ, FMP bình quân từ đầu năm, Qc tham chiếu (80%, tỷ lệ sản lượng hợp đồng); chart "Giá thị trường điện (FMP) theo tháng" (đ/kWh, FMP = SMP + CAN) | Bảng, Tùy chỉnh, chọn năm/series | World Bank Pink Sheet (tháng); ICE Newcastle (ngày, tự động); EVN (ngày, gộp tháng); bản tin IR PGV (tháng); tham số theo QĐ 1692/QĐ-BCT |
| 0.2b | Khí nội (Điện khí, khí trong nước; 3 khâu) | Ô số + chart cột/line | Khâu 01: ô Giá khí (tham số khung giá, USD/MMBtu), Cước vận chuyển (tham số), Khí ẩm nội địa PV GAS (triệu m3); chart "Nguồn cung khí: khí ẩm nội địa và LNG nhập khẩu" (triệu m3, theo năm, 2 series). Khâu 02: ô Tỷ trọng sản lượng (gộp khí, dầu, LNG), Sản lượng, 3 tháng so cùng kỳ, Công suất trong danh sách (MW đang vận hành); chart "Khí & dầu (gồm LNG): sản lượng bình quân ngày theo tháng". Khâu 03: giống FMP như 0.2a (Qc 80%) | như trên | PV GAS (năm, cùng số liệu Dầu khí › Khí & LNG Việt Nam); tham số QĐ 1882/QĐ-BCT; EVN; IR PGV |
| 0.2c | LNG (Điện khí LNG; 3 khâu) | Ô số + chart | Khâu 01: ô LNG JKM (USD/MMBtu, thay đổi 3 tháng), LNG Nhật World Bank (tháng), Tỷ giá (VND/USD); chart "Giá LNG JKM" (đóng cửa phiên, 1 năm), "Giá LNG Nhật (World Bank)" (bình quân tháng, giá giao tại Nhật, không phải giá giao tại Việt Nam). Khâu 02: ô Công suất vận hành (Nhơn Trạch 3&4), Đang xây dựng, Tỷ trọng khí-dầu-LNG (EVN gộp); chart sản lượng khí & dầu bình quân ngày theo tháng, "Nhiệt điện LNG theo trạng thái" (MW theo Đang vận hành / Đang xây dựng / Quy hoạch, theo danh sách mục 0.4). Khâu 03: ô FMP, FMP so cùng kỳ, Trần khung giá LNG (QĐ 1313/QĐ-BCT); chart FMP theo tháng | như trên | ICE (ngày, tự động); World Bank (tháng); tỷ giá trung tâm NHNN/WiData (tháng); danh sách nhà máy, QĐ 768/QĐ-TTg, chủ đầu tư, báo chí (công suất dự án là công suất thiết kế) |
| 0.2d | Thủy điện (4 khâu: Nguồn đầu vào, Sản xuất điện, Huy động, Bán điện & thanh toán) | Ô số + chart | Khâu 01: ô ONI (°C, mùa SON), Nước về so TB 5 năm (%); chart "ONI — chỉ số El Niño / La Niña" (°C, trượt 3 tháng; ≥ +0,5 El Niño, ≤ −0,5 La Niña), "Nước về các hồ so với trung bình 5 năm" (% trung vị các hồ, theo tháng; chỉ nhận tháng ≥80% ngày, nền ≥3 năm, ≥10 hồ). Khâu 02: ô Công suất đặt EVN (MW cuối 2025), Nhà máy từ 10 MW trong danh sách (số nhà máy, MW); chart "Thủy điện đang vận hành theo miền" (MW). Khâu 03: ô Tỷ trọng sản lượng, Sản lượng, 3 tháng so cùng kỳ, Hệ số công suất (ước); chart "Thủy điện: sản lượng bình quân ngày theo tháng", "Tỷ trọng thủy điện theo mùa". Khâu 04: FMP (4 ô như trên, Qc 98%) + chart FMP theo tháng. Có chip khoảng 24 mã doanh nghiệp | như trên | NOAA CPC (ONI, tháng); EVN hồ chứa (00h hằng ngày); EVN bản tin ngày; OpenStreetMap + BCTN doanh nghiệp (danh sách nhà máy, miền theo vùng phục vụ của 3 tổng công ty điện lực EVN); IR PGV |
| 0.2e | Gió (4 khâu) | Ô số + chart | Khâu 01 (Tài nguyên gió) và 03 (Huy động, thực phát sau cắt giảm): ô Tỷ trọng sản lượng, chart "Điện gió: sản lượng bình quân ngày theo tháng". Khâu 02: ô Đang vận hành (MW, số dự án), Đang xây dựng; chart "Điện gió theo miền và trạng thái" (MW, cột Đang vận hành/Đang xây dựng). Khâu 04: ô FIT gió đất liền, FIT gió trên biển (US cent/kWh, QĐ 39/2018); chart "Giá hợp đồng điện gió theo cơ chế" (đ/kWh: FIT đất liền, FIT trên biển, trần chuyển tiếp, khung giá 2026 gió trên bờ theo 3 miền, FMP bình quân) | như trên | EVN; danh sách dự án điện gió (bảng EVN cho dự án chuyển tiếp); QĐ 39/2018, QĐ 2945/QĐ-BCT; tỷ giá tháng |
| 0.2f | Mặt trời (4 khâu) | Ô số + chart | Khâu 01 và 03: ô Tỷ trọng sản lượng (trang trại + mái nhà), chart "Điện mặt trời (trang trại + mái nhà): sản lượng bình quân ngày theo tháng" (mái nhà là số EVN ước tính). Khâu 02: cùng chart (chưa thấy chart công suất riêng). Khâu 04: ô FIT mặt đất FIT1 (QĐ 11/2017), FIT mặt đất FIT2 (QĐ 13/2020); chart "Giá hợp đồng điện mặt trời theo cơ chế" (đ/kWh: FIT mặt đất, nổi, mái nhà, trần chuyển tiếp mặt đất/nổi, khung giá 2026 mặt đất theo miền) | như trên | EVN; QĐ 11/2017, 13/2020, 2946/QĐ-BCT |
| 0.3 | Công suất đặt khác sản lượng thực phát thế nào? | Thanh chồng 100% (3 thanh) | Thanh 1 "Công suất đặt cuối 2025" (than, thủy điện, gió & mặt trời, khí-dầu-khác; tổng 87.600 MW, nhà máy trong nước, không gồm nhập khẩu); thanh 2 "Sản lượng <kỳ>" (có thêm Nhập khẩu, toàn hệ thống); thanh 3 "Cùng kỳ năm trước". Chú giải màu: Than, Thủy điện, Gió & mặt trời, Khí-dầu-khác, Nhập khẩu | 4 nút kỳ: Tháng gần nhất · 3 tháng · Từ đầu năm (mặc định) · 12 tháng; rê chuột xem số tuyệt đối | Công suất: biểu đồ "Công suất nguồn cuối 2025" (EVN ước; "khí, dầu & khác" là phần còn lại của tổng 87.600 MW). Sản lượng: bản tin vận hành ngày EVN, chỉ cộng ngày có bản tin đủ nguồn ở cả hai năm. Nguồn: EVN |
| 0.4 | Nhà máy điện phân bổ ở đâu, ai sở hữu? | Bản đồ 3 miền (Leaflet, nền Natural Earth/OSM) + ô số + thanh tổng hợp | Bộ lọc, 4 ô số (Số nhà máy; Đang vận hành MW; Đang xây dựng MW; Quy hoạch MW, hiện "ẩn" khi chưa chọn), chú giải loại nguồn kèm MW (Thủy điện, Nhiệt điện than, Khí nội địa, LNG, Điện gió, Điện mặt trời, Sinh khối & nguồn khác), 3 bản đồ Miền Bắc / Miền Trung / Miền Nam (chấm tròn theo công suất, màu theo loại nguồn, chấm gom cụm), khung "Toàn quốc" (tổng MW + 7 thanh ngang theo loại nguồn + 3 dòng ghi chú về nguồn tự dùng công nghiệp, nhà máy chỉ có công suất DC, nhà máy chưa có tọa độ), thanh "Cơ cấu công suất theo miền (MW)" với dòng nhận xét ba miền | TRẠNG THÁI: Đang vận hành · Đang xây dựng · Quy hoạch · Tất cả; SỞ HỮU: Toàn ngành · Doanh nghiệp niêm yết · EVN & đơn vị thành viên · Chủ đầu tư khác; TÌM theo tên nhà máy/mã; THEO MÃ: Không chọn + 30 mã cổ phiếu; chú giải bấm lọc loại nguồn + "Bỏ chọn hết"; bấm nhà máy xem chi tiết, chọn mã xem danh mục tài sản; nút nổi "Mục lục", "Tìm ⌘K" | `data/power-plants.json` (540 nhà máy; kiểm lần cuối 11/12/2026). Nhiệt điện than, khí, LNG, dầu, gió: danh sách rà từng nhà máy (GEM, EVN, MOIT, QĐ 768/QĐ-TTg, chủ đầu tư); thủy điện và mặt trời: OpenStreetMap (từ 10 MW) + nhà máy nhỏ hơn đã rà + tài sản doanh nghiệp niêm yết; sở hữu theo BCTN, BCTC hợp nhất 2025 và Q3/2026 từng mã (tỷ lệ sở hữu kinh tế). Tổng MW không cộng: bản ghi cụm, công suất chưa xác minh, nguồn tự dùng, nhà máy chỉ có MWp; thấp hơn công suất đặt toàn hệ thống vì không gồm điện mặt trời mái nhà, thủy điện nhỏ. Dựng khi mở mục |

#### 1.2 Sub-tab 01 Triển vọng
Tiêu đề đầu pane: "01 · Nguồn mới, sự kiện sắp tới / Triển vọng / Điều gì có thể làm thay đổi luận điểm?" kèm liên kết "← Bản đồ ngành".

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| — | Đánh giá ngành | Khối tóm tắt 2 cột (thẻ chữ + gauge) | Tiêu đề "Đánh giá ngành", nhãn "MINH HỌA", dòng "Chưa chấm điểm" · "Trung lập"; cột phải "Luận điểm chính" hiện "Chưa có luận điểm cho kỳ này."; thang Tích cực – Trung lập – Tiêu cực. Mục Catalyst quan trọng có cấu hình nhưng chưa có mục nào | Nút Gọn / Đầy đủ | `data/sector-assessment/power.json` (`status: illustration`, `score: null`, `theses: []`, `catalysts: []`); nhập tay, chưa có số liệu |
| 3.1 | Quy hoạch điện VIII đặt mục tiêu công suất bao nhiêu đến 2030? | Dải KPI + bar ngang khoảng min–max | Phụ đề "Quy hoạch điện VIII điều chỉnh (Quyết định 768/QĐ-TTg ngày 15/04/2025): khoảng công suất mục tiêu năm 2030 theo loại hình nguồn". 6 chỉ tiêu: Điện sản xuất và nhập khẩu (tỷ kWh); Công suất cực đại (MW); Tổng công suất nguồn phục vụ trong nước (MW); NLTT không gồm thủy điện trong điện sản xuất (%); Vốn nguồn và lưới truyền tải 2026–2030 (tỷ USD, tách nguồn/lưới); Lưới 500 kV xây mới 2025–2030 (MVA, km). Chart "Công suất nguồn mục tiêu năm 2030 theo loại hình (MW)": 14 hàng (Mặt trời gồm mái nhà, Gió trên bờ & gần bờ, Thủy điện, Nhiệt điện than, Khí LNG, Gió ngoài khơi (mốc 2030–2035), Pin lưu trữ BESS, Khí trong nước, Nhập khẩu, Điện hạt nhân (2030–2035), Thủy điện tích năng, Nguồn linh hoạt, Sinh khối, Điện rác), cận dưới đến cận trên, vạch công suất thực tế cuối 2025 (chỉ có cho thủy điện, nhiệt điện than); màu theo nhóm Tái tạo / Lưu trữ / Nhiệt điện / Hạt nhân-nhập khẩu. Dòng "Đang điều chỉnh: …" (tiến trình điều chỉnh rút gọn theo NQ 253, chưa phê duyệt) | Chú giải màu; rê chuột xem khoảng; mục thu gọn "Dữ liệu & phương pháp" | QĐ 768/QĐ-TTg (15/04/2025); EVN (công suất thực tế cuối 2025, ước). Dữ liệu `data/power-policy.json` (trường plan) / `data/power-plan8.js`, nhập tay theo văn bản (cập nhật hằng tuần thứ Hai khi có văn bản mới) |
| 3.2 | Văn bản nào vừa duyệt hoặc sắp có, tác động tới giá điện? | Hai cột timeline (thẻ chữ) | Phụ đề: trần khung giá phát điện, giá bán lẻ, quy tắc thị trường (Qc, CAN, trần SMP), mua bán điện trực tiếp. Cột trái "Đã ban hành, 12 tháng gần nhất" (số văn bản): mỗi mục có ngày, nhãn loại (Trần giá phát điện / Giá bán lẻ / Mua bán điện trực tiếp / Thị trường điện / Giá FIT), nhãn chiều tác động (Tích cực / Tiêu cực / Hai chiều / Chưa rõ), tên văn bản, 1 câu tóm tắt, số hiệu + link nguồn, chip mã cổ phiếu chịu tác động. Cột phải "Sắp tới" (mốc theo quy định, dự thảo, khung giá còn thiếu): ngày hoặc "—", sự kiện, loại (Sớm nhất theo quy định / Có hạn theo quy định / Chưa có ngày / Dự thảo), ghi chú, link nguồn | Bấm chip mã mở trang cổ phiếu, bấm link nguồn | `data/power-policy.json` (hồ sơ văn bản, ngày tính theo hôm nay: 12 tháng gần nhất) + danh sách mốc trong `data/power-overview.json` (releases); nhập tay, cập nhật thứ Hai hằng tuần |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung (toàn tab):** Tab chia ngành điện theo loại nguồn và theo hướng "từ đầu vào đến đầu ra": mỗi sub-tab nguồn phát (thủy điện, nhiệt điện than...) đi từ nhu cầu/đầu vào (nước về hồ, giá than) → sản xuất (sản lượng) → đầu ra (giá bán so với chi phí). Sub-tab 01 nhìn cả hệ thống (cầu, huy động, giá, khí hậu, công suất), 02-05 nhìn từng nhóm nguồn, 06 theo doanh nghiệp, 07 chính sách, 08 trúng thầu. Phía trên cùng mỗi sub-tab có dải "Dữ liệu mới nhất: <ngày>" và nút "Số kỳ" (3 · 5 · 8 · 10 · Tất cả) điều khiển số kỳ hiển thị của các chart theo thời gian; sau đó là dải thẻ KPI của sub-tab.
**Sub-tab (8):** 01 Toàn hệ thống · 02 Thủy điện · 03 Nhiệt điện than · 04 Nhiệt điện khí · 05 Gió & mặt trời · 06 Sản lượng doanh nghiệp · 07 Chính sách · 08 Trúng thầu

Quy ước chung của các chart dạng thẻ (card) trong 01-03: mỗi chart có ba nút "Phóng to · Ghép · Chia sẻ ảnh" ở góc thẻ; chart chính có thêm nút "Bảng" (xem dạng bảng) và "Tùy chỉnh" (đổi kiểu cột/đường/miền, trục, v.v.), biểu tượng ⓘ cạnh tiêu đề (mở thông tin nguồn/phương pháp của chart), chữ "fisc.vn" ở chân thẻ. Chú giải là các nút bật/tắt từng chuỗi. Mỗi mục lớn được đánh số dạng "1.1", "2.3" kèm một câu hỏi làm tiêu đề.

#### 2.1 Sub-tab 01 Toàn hệ thống
**Mạch nội dung:** Trả lời câu hỏi tổng quát về hệ thống điện quốc gia: nhu cầu đang tăng hay giảm tốc (sản lượng, công suất đỉnh, hệ số phụ tải), nguồn nào đang gánh phần tăng thêm, giá điện (thị trường và bán lẻ) đang ở đâu, tín hiệu khí hậu (El Niño/La Niña) và cuối cùng là công suất lắp đặt cùng tiến độ dự án trong quy hoạch. Các mục được nhóm bằng 5 nhãn nhóm: Nhu cầu điện · Huy động theo nguồn · Giá điện · Khí hậu · Công suất & quy hoạch.

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 6 thẻ KPI đầu sub-tab | Thẻ KPI (6) | Sản lượng toàn hệ thống (tỷ kWh, tháng gần nhất, % so cùng kỳ) · Sản lượng điện toàn hệ thống – Sản lượng ngày (triệu kWh, % so 7 ngày trước) · Tăng trưởng Pmax (%, tháng) · Hệ số phụ tải tháng (%, đ.p. so cùng kỳ) · Công suất cực đại (MW, tháng, % so cùng kỳ) · Sản lượng điện nhập khẩu (tỷ kWh, tháng, % so cùng kỳ) | Mỗi thẻ là nút bấm | EVN, bản tin vận hành ngày; hằng ngày; thẻ tháng tính trên tháng đang chạy hoặc tháng gần nhất đủ dữ liệu |
| - | Dải "Chu kỳ ngành · Toàn ngành" | Thẻ chữ 3 ô + nút | Pha vận hành (T11/2026: nhãn pha + câu giải thích điện sản xuất 3 tháng so cùng kỳ, chế độ đã xác nhận) · Xác nhận lợi nhuận (Q3/2026: nhãn + % lợi nhuận so cùng kỳ, số mã cùng mẫu, "cùng chiều vận hành") · Rổ 18 mã so VN-Index – 6 tháng (đ.p. chênh lệch, kèm giá rổ và VN-Index, khoảng ngày) | Nút "Xem chu kỳ ngành →" chuyển sang tab Chu kỳ ngành | Tính từ dữ liệu chu kỳ ngành (`data/power-cycle.*`), bản tin EVN, lợi nhuận quý và giá cổ phiếu 18 mã; cập nhật theo các nguồn đó |
| - | Cơ cấu nguồn ngày <ngày mới nhất> | Thanh xếp chồng ngang + chú thích | Tỷ trọng sản lượng ngày của 5 nhóm: Than · Khí • dầu · Thủy điện · Gió • mặt trời · Nhập khẩu • khác; kèm mũi tên thay đổi (điểm %) so với bình quân 7 ngày trước đó | Không | EVN, bản tin vận hành ngày; hằng ngày; ngày mới nhất |
| GR | Nhóm "Nhu cầu điện" | Nhãn nhóm | | | |
| 1.1 | Nhu cầu điện đang tăng tốc hay giảm tốc? - Sản lượng toàn hệ thống — so cùng tháng (tỷ kWh) | Cột nhóm theo T01-T12, 3 năm cạnh nhau | Sản lượng điện sản xuất + nhập khẩu từng tháng, 2024 / 2025 / 2026 | Bảng · Tùy chỉnh · chú giải bật/tắt từng năm; ⓘ | Nguồn ghi trên chart: EVN / NSMO; bản tin ngày cộng thành tháng; từ 2024 |
| 1.1 | Diễn biến tăng trưởng sản lượng điện theo tháng | Đường 3 năm (2026 nét đậm, có nhãn mốc cao/thấp) + miền tô | Tăng trưởng sản lượng điện bình quân ngày so cùng tháng năm trước (% so cùng kỳ), T1-T12 | Chú giải bật/tắt năm | EVN; tháng cần ≥60% số ngày có bản tin |
| 1.1 | Sản lượng điện toàn hệ thống (triệu kWh) | Đường theo ngày (hai chuỗi) + số lớn | Sản lượng ngày và bình quân 7 ngày; số nổi bật: tăng trưởng sản lượng 30 ngày gần nhất so cùng kỳ và tổng tỷ kWh | Bảng · Tùy chỉnh; chú giải; ⓘ | EVN / NSMO; hằng ngày; vài tháng gần nhất |
| 1.2 | Mức tăng thể hiện qua điện năng hay qua công suất đỉnh? - Tăng trưởng Pmax so với điện năng, so cùng kỳ (%) | Đường hai chuỗi (Pmax, Điện năng) | Pmax tháng (MW, tháng ≥90% ngày bản tin) và điện năng (cùng ngày đối chiếu), % so cùng tháng năm trước | Bảng · Tùy chỉnh; mục thu gọn "Xem bảng dữ liệu" (cột: Tháng, Pmax (MW), Pmax so cùng kỳ, Điện năng so cùng kỳ, Ngày có bản tin) | EVN; theo tháng, ~24 tháng; Pmax là đỉnh trong các bản tin có trong tháng |
| 1.2 | Hệ số phụ tải tháng (%) | Đường/cột theo tháng | Điện năng bình quân ngày ÷ (Pmax tháng × 24 giờ); chỉ tháng có ≥90% ngày bản tin | Bảng · Tùy chỉnh; mục "Xem bảng dữ liệu" (Tháng, Bình quân ngày, Pmax, Hệ số phụ tải, Ngày có bản tin) | EVN, tự tính; theo tháng |
| 1.2 | Công suất cực đại (Pmax) | Chart theo kỳ + số nổi bật | Pmax cao nhất trong năm theo bản tin ngày (MW, ngày xảy ra) và % so đỉnh năm trước | Bảng · Tùy chỉnh; ⓘ | EVN / NSMO; hằng ngày |
| GR | Nhóm "Huy động theo nguồn" | Nhãn nhóm | | | |
| 1.3 | Nguồn nào đang tăng, nguồn nào giảm sản lượng? - Cơ cấu sản lượng theo nguồn, theo tháng | Cột chồng theo tháng | 6 nguồn: Than · Khí & dầu · Thủy điện · Gió & mặt trời · Nhập khẩu · Khác; triệu kWh/ngày hoặc % | Chuyển "Bình quân ngày / Tỷ trọng %"; Bảng · Tùy chỉnh; mục "Xem bảng dữ liệu" (13 cột gồm sản lượng, tỷ trọng và "Ngày đủ nguồn") | EVN; theo tháng (~43 tháng); cộng bản tin đủ thành phần, không ước tính ngày thiếu |
| 1.3 | Thay đổi sản lượng so cùng kỳ theo nguồn, từng tháng | Cột chồng (dương/âm) + đường tổng | Δ sản lượng từng nguồn so cùng tháng năm trước (triệu kWh, cùng ngày đối chiếu), đường = tổng hệ thống | Bảng · Tùy chỉnh; mục "Xem bảng dữ liệu" (Δ từng nguồn, Δ tổng, Ngày đối chiếu) | EVN; theo tháng (~24 tháng) |
| 1.3 | Sản lượng điện nhập khẩu — so cùng tháng (tỷ kWh) | Cột nhóm T01-T12, 3 năm | Điện nhập khẩu từng tháng | Bảng · Tùy chỉnh; ⓘ | EVN / NSMO; theo tháng |
| GR | Nhóm "Giá điện" | Nhãn nhóm | | | |
| 1.4 | Giá thị trường điện đang lên hay xuống, và đó là giá gì? - Giá thị trường điện: FMP theo tháng, CAN (đ/kWh) | Cột/đường theo tháng + đường tham chiếu | FMP bình quân tháng (đ/kWh); CAN bình quân năm (nhãn 2024, 2025, 2026); FMP = SMP + CAN tại từng chu kỳ giao dịch | Bảng · Tùy chỉnh; mục thu gọn "Lưu ý dữ liệu" (CAN 2023 để trống do tài liệu ghi hai mức khác nhau; CAN là bình quân năm theo kế hoạch, không dùng trừ FMP tháng để suy SMP); ⓘ; nhãn huy hiệu "AI đọc tài liệu" ở tiêu đề mục | Bản tin IR tháng của PGV (trang 4), FMP theo tháng, ~46 tháng; CAN theo tài liệu doanh nghiệp từng năm |
| 1.5 | Giá bán lẻ điện bình quân đã điều chỉnh thế nào? - Giá bán lẻ điện bình quân — các lần điều chỉnh (đ/kWh, chưa VAT) | Cột/bậc theo từng lần điều chỉnh | Giá bán lẻ bình quân các thời điểm điều chỉnh (6 mốc), có mốc giảm 2% từ 01/11/2026 | Bảng · Tùy chỉnh; ⓘ; nhãn "Theo sự kiện" | QĐ 648/QĐ-BCT và các quyết định điều chỉnh giá; theo sự kiện (không định kỳ) |
| GR | Nhóm "Khí hậu" | Nhãn nhóm | | | |
| 1.6 | Tín hiệu khí hậu toàn cầu nghiêng về khô hay ẩm? - ONI — chỉ số El Niño / La Niña | Đường/cột theo mùa + số nổi bật | ONI trượt 3 tháng (°C chênh so trung bình), số mùa mới nhất kèm ngưỡng +0,5 (El Niño) và −0,5 (La Niña) | ⓘ | NOAA CPC, Oceanic Niño Index; cập nhật theo tháng |
| 1.6 | El Niño đang ở đâu | Thang đo ngang (gauge) | Vị trí ONI hiện tại trên thang −1,5 … +1,5, nhãn mức (El Niño mạnh...), giá trị 3 mùa trước | Không | NOAA CPC ONI |
| 1.6 | Niño 3.4 — nhiệt độ mặt biển | Đường theo tuần | Nhiệt độ mặt biển vùng Niño 3.4 (~104 tuần) | Bảng · Tùy chỉnh; ⓘ | NOAA CPC weekly OISST Niño 3.4; hằng tuần |
| GR | Nhóm "Công suất & quy hoạch" | Nhãn nhóm | | | |
| 1.7 | Công suất hiện có so với phụ tải: biết được gì, chưa biết gì? - Công suất nguồn cuối 2025 theo loại (MW) | Cột/bánh theo loại nguồn | Công suất lắp đặt cuối 2025 theo loại, không gồm nhập khẩu (tổng ~87.600 MW, tăng gần 6.400 MW so 2024) | ⓘ; nhãn "AI đọc tài liệu" | Báo Nhân Dân, số EVN tổng kết năm 2025; một lần/năm |
| 1.8 | Dự án nguồn điện trong quy hoạch đang ở giai đoạn nào? - Dự án nguồn điện trong quy hoạch: mới khoảng 5% đã vận hành | Cột/bánh theo giai đoạn | % dự án nguồn điện theo Quy hoạch điện VIII điều chỉnh, theo giai đoạn (Báo cáo 760/BC-BCT ngày 10/09/2026) | ⓘ; nhãn "AI đọc tài liệu" | Tạp chí Năng lượng Việt Nam trích báo cáo của Bộ Công Thương; theo sự kiện |

#### 2.2 Sub-tab 02 Thủy điện
**Mạch nội dung:** Đi theo chuỗi "đầu vào → sản xuất → đầu ra" của thủy điện: nước về hồ và mực nước/lượng mưa (điều kiện thủy văn) quyết định sản lượng, sau đó đặt sản lượng cạnh giá thị trường điện (FMP). Sub-tab mở bằng 2 thẻ KPI, rồi các khối có nhãn Sản xuất (2.1) → Đầu vào: Nước về hồ (2.2, 2.3) → Đầu ra: Giá bán (2.4). (Thanh luồng ba bước có trong mã nhưng không hiển thị ở bản dựng khi quan sát; các nhãn khâu hiển thị như tiêu đề khối.)

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 2 thẻ KPI | Thẻ KPI (2) | Sản lượng thủy điện (tỷ kWh, tháng, % so cùng kỳ) · Thủy điện – Sản lượng thủy điện (% so cùng kỳ, tháng gần nhất đủ dữ liệu) | Thẻ là nút bấm | EVN, bản tin vận hành ngày |
| - | Khối "SẢN XUẤT - Sản lượng thủy điện" | Tiêu đề khối | | | |
| 2.1 | Sản lượng thủy điện từng tháng so với cùng kỳ - Sản lượng thủy điện — so cùng tháng (tỷ kWh) | Cột nhóm T01-T12, 3 năm (2024/2025/2026) | Sản lượng thủy điện từng tháng | Bảng · Tùy chỉnh; chú giải năm; ⓘ | EVN / NSMO; theo tháng, cộng từ bản tin ngày |
| - | Khối "ĐẦU VÀO - Nước về hồ" | Tiêu đề khối | | | |
| 2.2 | Mực nước và trạng thái tích nước hồ thủy điện - Vị trí mực nước trong dải vận hành | Danh sách thanh ngang theo hồ (≈40 hồ) có vạch mốc trung bình, nhãn chủ sở hữu (VSH, TBC, PGV, DNH, SBH, AVC, TMP) | Mực nước mỗi hồ theo % dải vận hành (mực chết → mực dâng bình thường) | Bộ lọc vùng dạng tab: Tất cả · Tây Bắc Bộ · Đông Bắc Bộ · Bắc Trung Bộ · Tây Nguyên · Nam Trung Bộ · Đông Nam Bộ; bấm một hồ để chart bên cạnh chuyển sang hồ đó (mặc định Hòa Bình); ⓘ | EVN (trang hồ chứa), chụp hằng ngày (job trên máy người dùng, 2 lần/ngày); mới nhất 09/12/2026 |
| 2.2 | Diễn biến mực nước hồ <hồ đang chọn> so với lịch sử | Đường 12 tháng + dải min-max + đường TB | Mực nước bình quân tháng (m): năm 2026, 2025, TB 2021-2025, dải thấp nhất-cao nhất 2021-2025, đường mực nước chết và mực dâng bình thường theo EVN; 3 số: bình quân tháng gần nhất (m), so TB 5 năm cùng tháng (m), so cùng tháng năm trước (m) | Theo hồ đang chọn | EVN; theo tháng |
| 2.2 | Nước về hồ so với mức bình thường cùng tháng (%) | Đường 3 chuỗi theo 12 tháng gần nhất | % lệch so với trung bình đúng tháng đó 5 năm trước; trung vị các hồ theo 3 vùng: Bắc · Trung & Tây Nguyên · Nam | Theo vùng đã chọn ở bộ lọc vùng; mục thu gọn "Dữ liệu & phương pháp" | EVN; theo tháng; nền 2021-2025 |
| 2.3 | Lượng mưa trên lưu vực hồ thủy điện - khung cảnh báo | Hộp cảnh báo | "Dữ liệu quá hạn": nêu ngày mưa thực tế mới nhất và lần chạy dự báo GFS đã cũ bao nhiêu ngày (hiện ra khi dữ liệu trễ) | | |
| 2.3 | Lượng mưa lưu vực so với lịch sử cùng kỳ | Danh sách thanh phân kỳ theo hồ | Lệch % so với trung bình cùng kỳ của lượng mưa cộng dồn trên lưu vực từng hồ, dấu * khi có ngày sơ bộ | Vùng: Tất cả · 6 vùng; Kỳ cộng dồn: 7 ngày · 14 ngày · 30 ngày · 90 ngày; Benchmark: 5 năm 2021-2025 · 10 năm 2016-2025 | NASA GPM IMERG V07; hằng ngày (ngày UTC), 2016 đến ngày gần nhất |
| 2.3 | Diễn biến lượng mưa tích lũy 30 ngày trên lưu vực hồ <hồ đang chọn> | Đường + dải min-max + đường TB + 3 số | Mưa cộng dồn trượt (mm): 2026, 2025, TB và dải 2021-2025; số: mm 30 ngày, so TB, so cùng kỳ 2025 (kèm huy hiệu "Sơ bộ") | Theo hồ chọn và kỳ cộng dồn | NASA GPM IMERG V07 |
| 2.3 | Diễn biến lượng mưa bất thường theo lưu vực hồ thủy điện | Bảng nhiệt (hồ × 26 tuần gần nhất), nhóm theo 6 vùng | Mưa cộng dồn 7 ngày mỗi tuần so trung bình cùng tuần 2021-2025; 5 mức màu (dưới −50% … trên +50%), ô sọc = thiếu số/benchmark nhỏ | Chuyển "Lệch so lịch sử (%) / Percentile"; bấm hàng để chọn hồ | NASA GPM IMERG V07; theo tuần |
| 2.3 | Triển vọng lượng mưa theo hồ | Danh sách thanh theo hồ + vạch trung bình lịch sử | Mưa dự báo tích lũy 7 hoặc 14 ngày tới (mm hoặc lệch so lịch sử) | Chuyển "7 ngày tới / 14 ngày tới" và "Theo mm / Theo lệch lịch sử" | NOAA GFS 0,25°; lần chạy gần nhất (dự báo) |
| 2.3 | Lượng mưa theo ngày tại lưu vực hồ <hồ đang chọn> | Cột theo ngày (14 ngày thực tế + 14 ngày dự báo) + đường TB lịch sử + 3 số | Mưa thực tế 7 ngày gần nhất, mưa dự báo 7 và 14 ngày tới (mm), chênh dự báo 14 ngày so lịch sử | Theo hồ chọn | IMERG (thực tế, huy hiệu "Sơ bộ") + GFS (dự báo) |
| 2.2-2.3 | Mục thu gọn "Dữ liệu & phương pháp" (mỗi panel một mục) | Khối chữ thu gọn | Phương pháp, giới hạn dữ liệu (chưa mở khi quan sát) | Bấm để mở | |
| - | Khối "ĐẦU RA - Giá bán" | Tiêu đề khối | | | |
| 2.4 | Sản lượng thủy điện và giá thị trường điện, so cùng kỳ - Thủy điện: sản lượng và giá thị trường điện, so cùng kỳ (%) | Đường/cột hai chuỗi | % so cùng tháng năm trước của sản lượng thủy điện (cùng ngày đối chiếu) và FMP bình quân tháng | Bảng · Tùy chỉnh; mục "Xem bảng dữ liệu" (Tháng, Sản lượng thủy điện so cùng kỳ, FMP so cùng kỳ) | EVN, bản tin vận hành ngày; FMP theo bản tin IR PGV; theo tháng. Ghi chú: doanh thu thực nhận còn phụ thuộc Qc và giá hợp đồng từng nhà máy |

#### 2.3 Sub-tab 03 Nhiệt điện than
**Mạch nội dung:** Cùng khung đầu vào → sản xuất → đầu ra: sản lượng nhiệt điện than, giá than nhập (đầu vào) rồi so giá thị trường điện với chi phí nhiên liệu than nhập ước tính (đầu ra, biên). Dải KPI phía trên gồm 6 thẻ, nhiều thẻ về giá nhiên liệu.

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 6 thẻ KPI (đầu sub-tab ghi "Dữ liệu mới nhất: giá than <ngày>") | Thẻ KPI (6) | Sản lượng nhiệt điện than (tỷ kWh, tháng, % so cùng kỳ) · Than Newcastle (USD/tấn, ngày, % so 7 ngày trước) · Giá than nhiệt quốc tế - Than Australia (USD/tấn, tháng, % so cùng kỳ) · Giá nhiên liệu tham chiếu - Than Úc (chỉ số, tháng, % so cùng kỳ) · Giá nhiên liệu tham chiếu - LNG Nhật (chỉ số, tháng, % so cùng kỳ) · Giá thị trường điện (FMP) (đ/kWh, tháng, % so cùng kỳ) | Thẻ là nút bấm | Bản tin EVN (sản lượng); ICE (Newcastle, ngày); World Bank Pink Sheet (than Úc, LNG Nhật, tháng); IR PGV (FMP) |
| - | Khối "SẢN XUẤT - Sản lượng nhiệt điện than" | Tiêu đề khối | | | |
| 3.1 | Sản lượng nhiệt điện than từng tháng so với cùng kỳ - Sản lượng nhiệt điện than — so cùng tháng (tỷ kWh) | Cột nhóm T01-T12, 3 năm | Sản lượng nhiệt điện than từng tháng | Bảng · Tùy chỉnh; chú giải năm; ⓘ | EVN / NSMO; theo tháng |
| - | Khối "ĐẦU VÀO - Giá than" | Tiêu đề khối | | | |
| 3.2 | Giá than nhập theo ngày và theo tháng - Than Newcastle — theo dõi giá (USD/tấn) | Đường giá + số nổi bật + bảng | Giá đóng cửa than Newcastle (USD/tấn); số nổi bật: % thay đổi 3 tháng và giá mới nhất kèm ngày | Chọn Kỳ: Ngày · Tuần · Tháng · Năm; Khoảng: 3 tháng · 1 năm · 3 năm · 5 năm · Toàn bộ · Tùy chọn (Từ / Đến); Bảng · Tùy chỉnh; mục "Bảng dữ liệu đang xem" (Kỳ, Phiên quan sát, Giá đóng cửa); ⓘ | ICE futures (ngày) qua job dữ liệu của trang; mặc định 3 tháng gần nhất |
| - | Khối "ĐẦU RA - Giá bán so với chi phí nhiên liệu" | Tiêu đề khối | | | |
| 3.3 | Giá thị trường điện so với chi phí nhiên liệu than nhập - Giá thị trường điện (FMP) so với chi phí nhiên liệu than nhập ước tính (đ/kWh) | Đường/cột hai chuỗi + bảng | FMP và chi phí nhiên liệu than nhập ước tính (đ/kWh, theo tháng); chi phí = giá nhiên liệu tham chiếu × suất hao nhiệt × tỷ giá cùng tháng; bảng thêm cột Chênh lệch (đ/kWh) | Bảng · Tùy chỉnh; mục "Xem bảng dữ liệu" (Tháng, FMP, Chi phí ước tính, Chênh lệch) | FMP theo bản tin IR PGV; than Úc theo World Bank Pink Sheet; tỷ giá bình quân tháng; suất hao nhiệt là giả định của trang; từ T11/2023, theo tháng |

#### Luồng dữ liệu riêng (sub-tab 01-03)
- Sản lượng, Pmax, hệ số phụ tải, cơ cấu nguồn, nhập khẩu (01, 2.1, 2.4, 3.1): bản tin vận hành ngày của EVN từ 28/05/2023, nạp qua `data/daily-data.js` (`vn_power_daily`), cập nhật hằng ngày bằng script `scripts/power_feeds.py`. Ngày sai số hoặc trùng bị loại, không lấp; cộng tháng chỉ dùng ngày có đủ thành phần. So cùng kỳ chỉ so các ngày có bản tin ở cả hai năm.
- Chỉ tiêu dẫn xuất: hệ số phụ tải = điện năng bình quân ngày ÷ (Pmax × 24h), chỉ tháng ≥90% ngày; Pmax so cùng kỳ cần cả hai tháng ≥90% ngày; tăng trưởng sản lượng tháng cần ≥60% ngày; Δ nguồn = chênh sản lượng từng nguồn so cùng tháng năm trước.
- FMP: bảng bản tin IR PGV (tay/bán tay, theo tháng, nhập vào hằng số trong `Dien/index.html`); CAN lấy từ tài liệu doanh nghiệp, chỉ dùng mức bình quân năm. Giá bán lẻ: các quyết định giá điện (nhập tay theo sự kiện). Công suất và quy hoạch (1.7, 1.8): số công bố một lần, nhập tay có dẫn nguồn.
- Khí hậu (1.6): NOAA CPC (ONI hằng tháng, Niño 3.4 hằng tuần) qua `data/daily-data.js` (`enso_oni`, `nino34_weekly`).
- Giá than (3.2, 3.3, KPI): ICE (Newcastle, ngày) và World Bank Pink Sheet (than Úc, LNG Nhật, tháng) qua `daily-data.js`; tỷ giá từ `data/pharma-public-data.js` và `pharma-wi-data.js`.
- Hồ chứa (2.2): EVN, chụp bằng job trên máy người dùng 2 lần/ngày vào `data/raw/evn-reservoirs/`, tổng hợp vào `data/hydro-reservoirs.js`. Mưa (2.3): `data/hydro-rainfall.js` (NASA GPM IMERG V07 thực tế từ 2016; NOAA GFS 0,25° dự báo), có hộp cảnh báo khi dữ liệu trễ.
- Dải "Chu kỳ ngành" (01): từ `data/power-cycle.js` / `power-cycle.json`.

#### Ghi chú quan sát (sub-tab 01-03)
- Thanh luồng "Đầu vào → Sản xuất → Đầu ra" của sub-tab 02 và 03 có trong mã nhưng không thấy hiển thị khi quan sát; chỉ còn các nhãn khâu làm tiêu đề khối. Ở 02 các khối được sắp theo thứ tự Sản xuất → Đầu vào → Đầu ra.
- Các chart 1.7 và 1.8 chỉ có một chart tĩnh, không có nút Bảng/Tùy chỉnh/bộ lọc kỳ.
- 2.3 đang hiện hộp "Dữ liệu quá hạn" (mưa thực tế dừng ở 08/12/2026, dự báo GFS từ lần chạy 09/12/2026) khi quan sát vào 14/12/2026.
- Chart giá bán lẻ (1.5) chỉ có 6 mốc; CAN 2023 để trống có chủ đích (ghi lý do trong "Lưu ý dữ liệu").
- Sub-tab 03 không có chart về sản lượng/tồn kho than nội địa hay giá than trong nước; chỉ có benchmark quốc tế.
- Dải KPI có số liệu tháng/ngày lệch kỳ giữa các thẻ (ví dụ tháng T12/2026 đang chạy so với T11/2026 đầy đủ) vì mỗi thẻ lấy kỳ gần nhất đủ dữ liệu của chính nó.
- FMP trong 3.3 mới đến T10/2026 (trễ hơn dữ liệu sản lượng).

#### 2.4 Sub-tab "04 Nhiệt điện khí"

**Mạch nội dung:** Sub-tab trả lời câu hỏi "điện khí đang chạy bao nhiêu, nhiên liệu (khí, LNG) đắt hay rẻ so với giá điện, và nguồn khí/LNG tương lai đến đâu". Đi theo ba khung Sản xuất → Đầu vào → Đầu ra (4.1 sản lượng, 4.2 giá khí & LNG quốc tế, 4.3-4.4 giá điện so với chi phí nhiên liệu và dự án LNG), rồi khối "Theo dõi nguồn cung khí cho nhiệt điện". Phía trên có thanh con hai nút: "Nhiệt điện khí" (mặc định) và "Nguồn cung khí" (khung theo dõi khí trong nước và LNG nhập khẩu chi tiết).

**Phần đầu sub-tab (chung):** dòng "Dữ liệu mới nhất: giá LNG <ngày>" và bộ chọn "Số kỳ: 3 · 5 · 8 · 10 · Tất cả" (bộ lọc số kỳ dùng chung của các tab). Mã nguồn có thêm tiêu đề "Nhiệt điện khí & LNG", dải 4 KPI và thanh luồng "Đầu vào → Sản xuất → Đầu ra" nhưng các khối này bị ẩn khi hiển thị (người xem không thấy).

**Thanh con:** Nhiệt điện khí | Nguồn cung khí

##### 2.4a Thanh con "Nhiệt điện khí"

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| (khung) | SẢN XUẤT · "Sản lượng điện khí" | Tiêu đề khung | Nhóm 4.1 | - | - |
| 4.1 | Sản lượng điện khí & dầu từng tháng so với cùng kỳ (chart: "Sản lượng điện khí & dầu — so cùng tháng (tỷ kWh)") | Cột nhóm theo tháng T01-T12, mỗi năm một cột | Sản lượng điện từ khí & dầu của hệ thống theo từng tháng, so sánh 3 năm 2024/2025/2026 | Bấm tên năm (2024, 2025, 2026) để bật/tắt chuỗi; nút "Phóng to", "Ghép", "Chia sẻ ảnh", "Bảng", "Tùy chỉnh", dấu ⓘ giải thích nguồn | Nguồn: EVN / NSMO (bản tin vận hành ngày EVN, cộng theo tháng) · tháng · 01/2024 đến tháng gần nhất |
| (khung) | ĐẦU VÀO · "Giá khí & LNG" | Tiêu đề khung | Nhóm 4.2 | - | - |
| 4.2 | Giá khí & LNG quốc tế theo tháng (chart: "Giá khí & LNG quốc tế — bình quân tháng (USD/MMBtu)") | Line chart 3 đường, kèm thẻ số lớn "LNG JKM 3 tháng" | Giá LNG Nhật Bản, khí châu Âu (TTF), khí Mỹ (Henry Hub); thẻ nhỏ: % thay đổi LNG JKM so với 3 tháng trước, giá JKM mới nhất và ngày; ghi chú "Giá quốc tế bình quân tháng, chưa phải giá khí bán cho nhà máy Việt Nam." | Bấm tên đường để bật/tắt (LNG Nhật Bản, Khí châu Âu (TTF), Khí Mỹ (Henry Hub)); Phóng to/Ghép/Chia sẻ ảnh/Bảng/Tùy chỉnh | Nguồn: World Bank Pink Sheet (tháng); giá JKM ngày từ ICE futures qua job dữ liệu · cập nhật hằng ngày/tháng · từ 12/2023 |
| (khung) | ĐẦU RA · "Giá bán, chi phí nhiên liệu & nguồn mới" | Tiêu đề khung | Nhóm 4.3 và 4.4 | - | - |
| 4.3 | Giá thị trường điện so với chi phí nhiên liệu LNG (chart: "Giá thị trường điện (FMP) so với chi phí nhiên liệu LNG ước tính (đ/kWh)") | Line chart 2 đường + bảng gập "Xem bảng dữ liệu" | FMP (giá thị trường điện) và chi phí nhiên liệu LNG ước tính theo tháng, đ/kWh; phụ đề: chi phí = giá nhiên liệu tham chiếu × suất hao nhiệt × tỷ giá cùng tháng | Bấm tên đường (FMP, Chi phí nhiên liệu LNG (ước tính)); "Xem bảng dữ liệu"; Phóng to/Ghép/Chia sẻ ảnh/Bảng/Tùy chỉnh | Nguồn: FMP theo bản tin IR PGV · World Bank Pink Sheet · tháng · từ 11/2023 đến T10/2026 (theo tháng có FMP) |
| 4.4 | Dự án điện khí LNG theo trạng thái và năm vận hành (chart: "Dự án điện khí LNG theo trạng thái và năm vận hành dự kiến (MW)") | Cột chồng theo năm vận hành dự kiến + bảng gập | MW dự án LNG theo 4 trạng thái: Vận hành / COD xác nhận; Đang xây dựng; Đã ký hợp đồng, chưa khởi công; Chậm / chưa chắc chắn; trục năm gồm cả cột "Chưa có mốc". Phụ đề: phân loại theo mô tả trạng thái trong bảng nguồn, không phải xác suất hoàn thành; năm = năm đầu tiên nêu ở mốc vận hành dự kiến | Bấm chú giải để bật/tắt trạng thái; "Xem bảng dữ liệu"; Phóng to/Ghép/Chia sẻ ảnh/Bảng/Tùy chỉnh | Nguồn: bảng "Điện khí LNG" ở tab Chủ đề nóng · cập nhật tay theo bảng chủ đề · năm 2026 đến "Chưa có mốc" |
| (khối) | Theo dõi nguồn cung khí cho nhiệt điện (tiêu đề khối, không đánh số) | 4 thẻ KPI | (1) "Khả năng cấp khí nội địa ĐNB T10/26": khoảng min-max triệu m³/ngày kèm câu cảnh báo ("Chưa có cảnh báo suy giảm"); (2) "Thay đổi so cùng kỳ năm trước": khoảng % và mức cùng kỳ; (3) "So với trung bình 3 tháng trước": khoảng % và TB 3 tháng; (4) "Tỷ trọng LNG tại Phú Mỹ T10/26": % = LNG ÷ (khí nội địa + LNG). Dòng chân: "Kỳ dữ liệu mới nhất: T10/26 · công bố <ngày> · EVNGENCO3 (PGV) bản tin nhà đầu tư" | - | Nguồn: bản tin nhà đầu tư EVNGENCO3 (PGV) · tháng · kỳ mới nhất T10/2026 |
| (khối) | 01 · Khả năng cấp khí nội địa Đông Nam Bộ | Line chart có điểm số công bố + thanh dọc khoảng min-max (kỳ công bố dạng khoảng), kèm chú thích "Sự kiện nguồn cung khí" | triệu m³/ngày; thanh dọc là khoảng công bố, không lấy trung điểm; dưới chart liệt kê sự kiện nguồn cung (hạn chế/suy giảm cấp khí, bảo dưỡng, LNG, supply_source) theo ngày/tháng từ 2018 | Nút khoảng thời gian "12 tháng · 24 tháng (mặc định) · 36 tháng · 60 tháng · Tất cả"; nút chế độ "Giá trị tuyệt đối · Tăng trưởng so cùng kỳ · Mùa vụ theo tháng · TB trượt 3 tháng · TB trượt 12 tháng"; Phóng to/Ghép/Chia sẻ ảnh | Nguồn: bản tin nhà đầu tư EVNGENCO3 · tháng · gần 24 tháng đến T10/2026 (số trước T11/2024 và khoảng T12/2025 không có điểm) |

##### 2.4b Thanh con "Nguồn cung khí"

**Mạch nội dung:** Khung theo dõi nguồn cung khí cho nhiệt điện, chia hai nhóm: khí trong nước (khí đồng hành & khí mỏ) và LNG nhập khẩu. Mỗi nhóm có dải KPI tổng quan, rồi các nhóm chart đánh số 4.1... theo từng khâu. Đầu khung có thanh "Khoảng thời gian: 1 năm · 3 năm · 5 năm · 10 năm · Tất cả · Tuỳ chọn" dùng chung cho các chart theo thời gian (chart mùa vụ, bản đồ nhiệt, Gantt tiến độ không theo bộ lọc này).

**Nhóm con:** Khí trong nước (khí đồng hành & khí mỏ) | LNG nhập khẩu

###### Nhóm "Khí trong nước (khí đồng hành & khí mỏ)"

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Tổng quan · KPI (8 thẻ) | Thẻ KPI | Sản lượng khí thiên nhiên tháng gần nhất (triệu m³, so cùng kỳ); Tăng trưởng sản lượng khí so với cùng kỳ (%); Sản lượng khí bình quân ngày trong tháng (triệu m³/ngày); Sản lượng khí lũy kế 12 tháng gần nhất - TTM (tỷ m³); Sản lượng khí về bờ gần nhất (N/A, chưa có số liệu); Khả năng cấp khí Đông Nam Bộ (triệu m³/ngày); Khối lượng khí về bờ Tây Nam Bộ (N/A); PM3-CAA: lưu lượng xuất khẩu khí gộp (BOE/ngày) | - | Cục Thống kê · Báo cáo KT-XH hàng tháng (11/2026); PGV · Bản tin nhà đầu tư (09/2026); Hibiscus Petroleum · CBU (Q3/2026) |
| 4.1 | Sản lượng khí toàn quốc (nhóm 8 chart) | | | | |
| 4.1a | Sản lượng khí thiên nhiên Việt Nam | Cột | triệu m³ theo kỳ | Nút "Tần suất: Tháng · Quý (cộng đủ 3 tháng) · Năm (đủ 12 tháng)" | Cục Thống kê · tháng · đến T11/2026 (công bố 03/12/2026); kỳ cuối là ước thực hiện |
| 4.1b | Sản lượng khí thiên nhiên so với cùng kỳ | Cột dương/âm | % so cùng kỳ | - | như trên |
| 4.1c | Sản lượng khí bình quân ngày (tính theo tháng) | Line 3 đường | triệu m³/ngày = sản lượng tháng ÷ số ngày; kèm TB trượt 3 tháng (MA3) và 12 tháng (MA12); ghi chú: không phải số đo hằng ngày | - | như trên |
| 4.1d | Sản lượng khí lũy kế 12 tháng (TTM) | Vùng/line + đường % (2 trục) hoặc cột | tỷ m³; 3 chế độ: TTM; TTM so cùng kỳ (%); Δ so với TTM cùng kỳ | Nút 3 chế độ; chỉ hiện khi đủ 12 tháng liên tiếp | như trên |
| 4.1e | Tính mùa vụ của sản lượng khí thiên nhiên | Line mỗi năm một đường (T1-T12) kèm trung vị và dải P25-P75 | triệu m³; trung vị/P25-P75 tính trên các năm trước năm hiện tại | Chọn nhiều năm (2012-2026) | như trên |
| 4.1f | Sản lượng khí lũy kế từ đầu năm (YTD) | Line mỗi năm một đường | triệu m³; đường dừng tại tháng thiếu số liệu | Chọn nhiều năm (2012-2026) | như trên |
| 4.1g | Bản đồ nhiệt sản lượng khí theo tháng và năm | Bản đồ nhiệt (bảng màu: hàng năm, cột Tháng 1-12) | triệu m³ | "Giá trị tuyệt đối · So cùng kỳ (%)"; Phóng to/Ghép/Chia sẻ ảnh | như trên; từ 2012 |
| 4.1h | Sản lượng khí trong nước theo năm | Cột + đường (2 trục) | triệu m³ (cộng 12 tháng và số năm công bố) | "So cùng kỳ (%) · CAGR lũy kế" | như trên; năm đủ 12 tháng hoặc số năm công bố |
| 4.2 | Khí về bờ & khả năng cấp khí (nhóm 3 chart) | | | | |
| 4.2a | Khả năng cấp khí Đông Nam Bộ | Line | triệu m³/ngày | - | PGV · Bản tin nhà đầu tư · tháng · đến T9/2026 (công bố 17/10/2026) |
| 4.2b | Biến động khả năng cấp khí so với cùng kỳ | Cột | triệu m³/ngày hoặc % | "Thay đổi tuyệt đối · So cùng kỳ (%)" | như 4.2a |
| 4.2c | Khí nội địa cung cấp cho khách hàng | Cột + đường % so cùng kỳ (2 trục) | triệu m³/ngày; chỉ các nhà máy Phú Mỹ của PGV, một định nghĩa mỗi lần | Chọn "Định nghĩa": Khí nội địa tiêu thụ — NMĐ Phú Mỹ (PGV) / Khí tiêu thụ — NMĐ Đông Nam Bộ (PGV) | PGV · bản tin nhà đầu tư · tháng · đến T10/2026 (công bố 20/11/2026) |
| 4.3 | Theo dõi khí PM3-CAA (5 chart) | | | | |
| 4.3a | PM3-CAA: lưu lượng xuất khẩu khí gộp (100% mỏ) | Cột | BOE/ngày | "Giá trị tuyệt đối · So quý trước · So cùng kỳ" | Hibiscus Petroleum · CBU · quý · đến Q3/2026 (công bố 27/11/2026) |
| 4.3b | PM3-CAA: lưu lượng xuất khẩu khí ròng (phần của Hibiscus) | Cột | BOE/ngày; phần lợi ích kinh tế của Hibiscus, không phải tổng sản lượng mỏ | - | như 4.3a |
| 4.3c | PM3-CAA: khối lượng khí bán | Cột | MMscf | - | như 4.3a |
| 4.3d | PM3-CAA: thời gian vận hành | Line + đường bình quân lịch sử nét đứt | % | - | như 4.3a |
| 4.3e | Lưu lượng xuất khẩu khí và thời gian vận hành | Chart 2 ngăn trên-dưới (cột và line) | BOE/ngày và % | Phóng to/Ghép/Chia sẻ ảnh | như 4.3a |
| 4.4 | Nguồn khí nội địa bổ sung (4 chart) | | | | |
| 4.4a | Tiến độ các dự án khí nội địa | Gantt (mốc ◆ đặc = đã hoàn thành, ◇ rỗng = kế hoạch, thanh mờ = khoảng quý/năm, ◇ mờ nét đứt = kế hoạch đã được thay; vạch "Hôm nay") | Lô B - Ô Môn (đường ống), Ô Môn IV, Kình Ngư Trắng, Sư Tử Trắng (giai đoạn 2B), Cá Voi Xanh (Lô 118) cùng các mốc FID, thi công, khí đầu tiên, COD; trục 2024-2029 | Phóng to/Ghép/Chia sẻ ảnh | tienphong.vn; petrovietnam.vn; congbaocdn.chinhphu.vn · mốc sự kiện (cập nhật tay) · công bố 18/11/2026 |
| 4.4b | Công suất nguồn khí nội địa mới (công suất thiết kế) | Cột ngang (có khoảng công suất tô vân) | tỷ m³/năm hoặc triệu m³/ngày; công suất thiết kế/kế hoạch, không phải sản lượng thực tế | Chọn "Đơn vị: triệu m³/ngày · tỷ m³/năm" | congbaocdn.chinhphu.vn; nguoiquansat.vn |
| 4.4c | Công suất nguồn khí bổ sung (theo năm dự kiến vận hành) | Cột chồng theo năm (tô vân) | tỷ m³/năm hoặc triệu m³/ngày; công suất kế hoạch tách biệt số thực hiện | Chọn đơn vị như trên | nguoiquansat.vn |
| 4.4d | Công suất hệ thống khí hiện hữu (công suất thiết kế, không phải khả năng cấp khí) | Cột ngang | triệu m³ khí/ngày đêm | Phóng to/Ghép/Chia sẻ ảnh | pvgas group via press · kỳ 25/10/2025 |

###### Nhóm "LNG nhập khẩu"

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Tổng quan · KPI (8 thẻ) | Thẻ KPI | LNG nhập khẩu tháng gần nhất (hải quan, nghìn tấn, kỳ 07/23); LNG nhập khẩu YTD (N/A); LNG nhập khẩu TTM (N/A); Giá nhập khẩu bình quân tháng (đơn giá hải quan, USD/tấn, kỳ 07/23); LNG tiếp nhận đã xác nhận trong 30 ngày (chưa đầy đủ, N/A); LNG tái hóa gần nhất (triệu Sm³, lũy kế đến 05/25); Tỷ trọng LNG tái hóa trong tổng khí cung cấp (%, Đông Nam Bộ); LNG replacement ratio (N/A) | - | UN Comtrade; PV GAS (thông tin công bố); tính toán từ số liệu công bố |
| 4.1 | Theo dõi LNG nhập khẩu (hải quan · HS 271111) | 7 chart | | | |
| 4.1a | LNG nhập khẩu Việt Nam theo tháng (HS 271111) | Cột + đường MA3 | nghìn tấn, khối lượng tịnh theo hải quan | chế độ giá trị / MoM / YoY | UN Comtrade · tháng · đến T7/2023 |
| 4.1b | LNG nhập khẩu lũy kế từ đầu năm (YTD) | Line mỗi năm | nghìn tấn; lũy kế dừng khi thiếu tháng | chọn năm | như trên |
| 4.1c | LNG nhập khẩu theo mùa vụ (so sánh các năm) | Line mỗi năm | nghìn tấn | chọn năm | như trên |
| 4.1d | Kim ngạch LNG nhập khẩu | Cột | triệu USD | - | như trên |
| 4.1e | Đơn giá nhập khẩu LNG bình quân (không phải giá spot/JKM) | Line | USD/tấn = giá trị ÷ khối lượng hải quan | - | như trên |
| 4.1f | LNG nhập khẩu Việt Nam theo năm — nguồn thứ ba (GIIGNL, không phải số hải quan) | Cột | nghìn tấn; GIIGNL làm tròn 0,1 triệu tấn | - | GIIGNL · Báo cáo thường niên · năm · đến 2025 (công bố 10/06/2025) |
| 4.1g | Cơ cấu nguồn LNG nhập khẩu Việt Nam theo năm (GIIGNL, không phải số hải quan) | Cột chồng theo nước/khu vực xuất xứ | nghìn tấn | - | như 4.1f |
| 4.2 | Nước xuất xứ LNG nhập khẩu | 5 chart | | | |
| 4.2a | LNG nhập khẩu theo quốc gia (đối tác hải quan) | Cột chồng | nghìn tấn | "Tần suất: Tháng · Quý · Năm" | UN Comtrade · tháng · đến T7/2023; quý/năm chỉ khi đủ tháng |
| 4.2b | Cơ cấu nước xuất xứ LNG nhập khẩu | Cột chồng 100% | % | "Tần suất: Tháng · Quý · Năm" | như trên |
| 4.2c | Bản đồ nhiệt nhà cung cấp LNG theo tháng | Bản đồ nhiệt (hàng: Indonesia, China Hong Kong SAR, China, USA, India...; cột: 08/20-07/23) | nghìn tấn hoặc tỷ trọng | "Nghìn tấn · Tỷ trọng"; Phóng to/Ghép/Chia sẻ ảnh | như trên |
| 4.2d | Mức tập trung nhà cung cấp LNG | Line | % và chỉ số HHI | - | như trên |
| 4.2e | Dòng thương mại LNG (quốc gia → Việt Nam) | Sơ đồ Sankey | nghìn tấn, năm 2023 (Indonesia → Việt Nam); chỉ nhánh nước → Việt Nam | chọn năm; Phóng to/Ghép/Chia sẻ ảnh | như trên |
| 4.3 | Thương mại đối chiếu LNG (mirror, phía đối tác) | 3 chart | | | |
| 4.3a | Xuất khẩu LNG sang Việt Nam (mirror — số liệu phía đối tác, series riêng) | Cột | nghìn tấn; không cộng vào nhập khẩu của Việt Nam | - | UN Comtrade · tháng · đến T9/2026 |
| 4.3b | Xuất khẩu LNG sang Việt Nam theo năm (WITS/Comtrade, phía nước xuất khai báo) | Cột chồng theo nước | nghìn tấn; năm không có hàng = chưa có số, không phải 0 | - | WITS/Comtrade annual · năm · đến 2025 |
| 4.3c | Nhập khẩu (Việt Nam báo) so với xuất khẩu phía đối tác (mirror) | Cột nhóm 2 chuỗi | nghìn tấn; hai cơ sở có thể lệch kỳ | Chọn đối tác (ví dụ Indonesia) | UN Comtrade · tháng · đến T7/2023 |
| 4.4 | Tiếp nhận LNG thực tế — đã xác nhận (chưa đầy đủ) | 4 chart | | | |
| 4.4a | Lô LNG tiếp nhận đã xác nhận (theo ngày giao nhận, chưa đầy đủ) | Cột theo lô | nghìn tấn | - | PV GAS · theo ngày · kỳ 07/06/2026 (công bố 11/06/2026) |
| 4.4b | Tiếp nhận LNG đã xác nhận, tổng 30 ngày gần nhất | Cột | nghìn tấn | - | như trên |
| 4.4c | Tiếp nhận LNG đã xác nhận, tổng 90 ngày gần nhất | Cột | nghìn tấn | - | như trên |
| 4.4d | Số chuyến LNG tiếp nhận đã xác nhận (theo tháng, chưa đầy đủ) | Cột | chuyến; tháng trống = chưa có lô xác nhận | - | như trên |
| 4.5 | LNG tái hóa và cung cấp | 2 khối | | | |
| 4.5a | LNG nhập khẩu, tiếp nhận và tái hóa (ba chỉ tiêu riêng) | Chart nhiều ngăn (mỗi chỉ tiêu một trục) | Nhập khẩu hải quan (nghìn tấn); Tiếp nhận đã xác nhận (một phần, nghìn tấn); không quy đổi lẫn nhau | Phóng to/Ghép/Chia sẻ ảnh | UN Comtrade; PV GAS |
| 4.5b | Mở rộng công suất kho cảng LNG | Gantt mốc (◆ đặc hiện hữu/hoàn thành, ◇ kế hoạch) | LNG Thị Vải (PV GAS), LNG Cái Mép (AG&P/Hải Linh), LNG Vũng Áng (PV GAS), LNG Sơn Mỹ; các mốc khởi công, lô đầu tiên, khánh thành, nâng tái hóa, vận hành thương mại; công suất thiết kế Mt/năm theo từng nguồn | Phóng to/Ghép/Chia sẻ ảnh | PV GAS, Petrovietnam, GIIGNL, QĐ 338/QĐ-TTg · công bố 12/08/2026 |

**Luồng dữ liệu riêng (2.4):**
- 4.1 (heat), 5.1 và 5.3 cùng lấy từ bản tin vận hành ngày của EVN (data/daily-data.js, mảng SECTOR_DAILY); chart cộng các bản tin trong tháng, không ước tính ngày thiếu.
- Giá khí & LNG (4.2): World Bank Pink Sheet (tháng, scripts/fetch_pinksheet.py) và JKM ngày (ICE futures) qua job dữ liệu hằng ngày; chi phí nhiên liệu LNG (4.3) tự tính = giá tham chiếu × suất hao nhiệt × tỷ giá cùng tháng; FMP lấy từ bản tin IR của PGV.
- Dự án LNG (4.4): đọc từ bảng "Điện khí LNG" ở tab Chủ đề nóng, tính MW theo trạng thái và năm.
- Khối Theo dõi nguồn cung khí và thanh con "Nguồn cung khí": data/gas-supply.js (scripts/build_gas_supply.py từ data/gas/pgv_gas.json do scripts/gas/build_pgv_gas.py đọc bản tin PGV) và data/gas-tracker.js (scripts/gas_supply/*: Cục Thống kê, PGV, Hibiscus, PV GAS, UN Comtrade, GIIGNL, dự án khí). Một phần chạy tự động trong scripts/ci_public_feeds.sh (PGV, gas-supply, oil-gas), phần còn lại (chưa xác định).

**Ghi chú quan sát (2.4):**
- Dải 4 KPI, tiêu đề "Nhiệt điện khí & LNG" và thanh luồng 3 bước có trong mã nhưng ẩn khi hiển thị ở sub-tab này.
- Trong nhóm LNG nhập khẩu, số hải quan (UN Comtrade) chỉ đến T7/2023 nên nhiều KPI hiện N/A (YTD, TTM, tiếp nhận 30 ngày, replacement ratio); phần đối chiếu mirror đến T9/2026.
- Chart "01 · Khả năng cấp khí nội địa Đông Nam Bộ" có khoảng trống giữa các điểm số công bố (không nối) và thanh dọc ở kỳ cuối là khoảng min-max.
- Mã nguồn còn định nghĩa thêm chart (B/C/D/E/G khác như theo bể, theo mỏ, cầu nối sản lượng mỏ, phân bổ khí theo thị trường PM3-CAA, sản lượng các mỏ mới, khí về bờ Tây Nam Bộ) nhưng không xuất hiện trên giao diện tại thời điểm kiểm tra.

---

#### 2.5 Sub-tab "05 Gió & mặt trời"

**Mạch nội dung:** Trả lời "điện gió và mặt trời đang chiếm bao nhiêu trong hệ thống và điều kiện bức xạ hiện thuận lợi hơn hay kém hơn lịch sử". Đi theo ba khung: Sản xuất (5.1 sản lượng theo tháng), Đầu vào (5.2 tiềm năng phát điện mặt trời theo nhà máy: so lịch sử, diễn biến, dự báo), Đầu ra (5.3 tỷ trọng trong sản lượng hệ thống). Ghi chú: khung đầu vào có tên "Công suất" nhưng nội dung là bức xạ và tiềm năng phát điện.

**Phần đầu sub-tab (chung):** dòng "Dữ liệu mới nhất: <ngày>" và bộ chọn "Số kỳ: 3 · 5 · 8 · 10 · Tất cả".

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 4 thẻ KPI | Thẻ KPI | (1) "Sản lượng gió & mặt trời" tỷ kWh, kỳ tháng gần nhất và % so cùng kỳ; (2) "Độ lệch tiềm năng phát điện · cao nhất 2021–2025" kWh/kWp và % so 7 ngày trước; (3) "Độ lệch tiềm năng phát điện · thấp nhất 2021–2025" kWh/kWp; (4) "Tỷ trọng gió & mặt trời trong sản lượng hệ thống" % và đ.p. so cùng kỳ | - | EVN bản tin ngày (tháng); ERA5/NASA POWER + pvlib (ngày) |
| (khung) | SẢN XUẤT · "Sản lượng gió & mặt trời" | Tiêu đề khung | Nhóm 5.1 | - | - |
| 5.1 | Sản lượng gió & mặt trời từng tháng so với cùng kỳ (chart: "Sản lượng gió & mặt trời — so cùng tháng (tỷ kWh)") | Cột nhóm theo tháng T01-T12, mỗi năm một cột | Sản lượng gió & mặt trời của hệ thống theo tháng, so 3 năm 2024/2025/2026; ghi chú "Điện mặt trời mái nhà là số EVN ước tính." | Bấm năm để bật/tắt; Phóng to/Ghép/Chia sẻ ảnh/Bảng/Tùy chỉnh/ⓘ | Nguồn: EVN / NSMO · tháng · 2024 đến tháng gần nhất |
| (khung) | ĐẦU VÀO · "Công suất" | Tiêu đề khung | Nhóm 5.2 | - | - |
| 5.2 | Bức xạ đang thuận lợi hơn hay kém hơn lịch sử cho điện mặt trời? (khối lớn gồm các phần 5.2a-5.2e dưới đây) | Khối nhiều chart | 11 nhà máy điện mặt trời theo dõi của GEG, HDG, TTA, CHP, TMP (phủ 519/519 MWp) | Bộ lọc chung cho cả khối: "Đối tượng: Theo nhà máy · Theo doanh nghiệp"; "Vùng: Tất cả · Bắc Bộ · Bắc Trung Bộ · Nam Trung Bộ · Tây Nguyên · Đông Nam Bộ · Đồng bằng sông Cửu Long"; "Kỳ cộng dồn: 7 · 14 · 30 (mặc định) · 90 ngày"; "Chỉ tiêu: Bức xạ · Tiềm năng phát điện"; "Benchmark: 5 năm 2021–2025 · 10 năm 2016–2025"; Phóng to/Ghép/Chia sẻ ảnh | ERA5 hoặc NASA POWER (hậu kiểm), NOAA GFS (dự báo), pvlib 0.16.1 (mô hình) · ngày · đến 9/12/2026 (cố định đến 31/8/2026, sau đó sơ bộ) |
| 5.2a | Độ lệch tiềm năng phát điện so với lịch sử cùng kỳ | Cột ngang lệch hai phía (trái: thấp hơn lịch sử, phải: cao hơn) + nhãn mã doanh nghiệp, mức tin cậy A/B/C | % lệch so với trung bình 2021-2025 cùng kỳ, cộng dồn 30 ngày; mỗi dòng một nhà máy (Thác Mơ (TMP), Trúc Sơn (GEG), Cư Jút (CHP), TTC Krông Pa (GEG), Hồng Phong 4 (Hà Đô), Hồ Núi Một 1 và Hồ Bầu Ngứ (Trường Thành), TTC Hàm Phú 2, Hà Đô Ninh Phước (Phước Thái 1), TTC Đức Huệ 1, TTC Phong Điền); dấu * = có ngày sơ bộ | Bấm một dòng để chọn nhà máy cho chart bên phải và bên dưới | như trên |
| 5.2b | Diễn biến suất phát điện tích lũy 30 ngày · <nhà máy đang chọn> | Line chart theo năm (T1-T12) có dải tô | kWh/kWp, cộng dồn trượt 30 ngày; 2026 so với 2025, trung bình và dải thấp nhất-cao nhất 2021-2025; kèm 3 số: bức xạ tích lũy 30 ngày (kWh/m², nhãn Sơ bộ), bức xạ so lịch sử (%), suất phát điện so lịch sử (%) | "Đường: Bức xạ tích lũy (kWh/m²) · Suất phát điện (kWh/kWp) · Hệ số công suất (%)"; bấm chú giải (2026, 2025, TB 2021-2025, Dải thấp nhất - cao nhất) | như trên |
| 5.2c | Diễn biến tiềm năng phát điện mặt trời theo nhà máy | Bản đồ nhiệt (hàng nhà máy nhóm theo vùng, cột là tuần hoặc tháng; 26 tuần gần nhất) | % lệch so với trung bình 2021-2025 cùng kỳ; thang 5 mức (dưới −50%, −50 đến −20%, −20 đến +20%, +20 đến +50%, trên +50%), "Chưa có dữ liệu", viền trắng = sơ bộ | "Theo tuần · Theo tháng"; "Bức xạ bất thường · Tiềm năng phát điện bất thường" | như trên |
| 5.2d | Triển vọng suất phát điện theo nhà máy | Cột ngang kèm vạch trung bình lịch sử | Suất phát điện tiềm năng dự báo kWh/kWp và % lệch lịch sử cùng kỳ; chỉ nhà máy mức tin cậy A/B; ghi "dự báo mô hình, chưa xảy ra" | "7 ngày tới · 14 ngày tới"; "Theo kWh/kWp · Theo lệch lịch sử" | NOAA GFS (chạy 00/06/12/18Z; hiển thị bản 09/12/2026 18:00 UTC) · dự báo 7/14 ngày |
| 5.2e | Suất phát điện tiềm năng theo ngày · <nhà máy đang chọn> | Cột theo ngày (14 ngày hậu kiểm + 14 ngày dự báo, cột nhạt = ngày sơ bộ) + đường trung bình lịch sử nét đứt | kWh/kWp/ngày; 4 số: suất phát điện 7 ngày gần nhất (Sơ bộ), dự báo 7 ngày tới, dự báo 14 ngày tới, dự báo 14 ngày so lịch sử | "Chỉ tiêu: Bức xạ (kWh/m²) · Suất phát điện (kWh/kWp)"; chú giải Hậu kiểm / Dự báo (GFS) / TB lịch sử cùng ngày | ERA5/NASA POWER + NOAA GFS · ngày |
| 5.2f | Dòng chân & gập "Dữ liệu & phương pháp" | Dòng chữ + khối gập | Mốc dữ liệu hậu kiểm, giờ dự báo, độ phủ công suất (519/519 MWp); khối gập giải thích nguồn thời tiết, cách tính tiềm năng phát điện bằng pvlib (tổn thất, cấu hình tham chiếu), benchmark; nêu rõ đây không phải sản lượng thương mại thực tế (chưa tính cắt giảm, bảo trì, giá) | Mở/đóng khối gập | như trên |
| (khung) | ĐẦU RA · "Tỷ trọng trong hệ thống" | Tiêu đề khung | Nhóm 5.3 | - | - |
| 5.3 | Tỷ trọng gió & mặt trời trong sản lượng hệ thống (chart: "Tỷ trọng gió & mặt trời trong sản lượng hệ thống, theo tháng (%)") | Line chart một đường + bảng gập "Xem bảng dữ liệu" | % sản lượng hệ thống, bình quân ngày theo nguồn; tháng thiếu ngày bản tin đánh dấu * | Bảng/Tùy chỉnh; "Xem bảng dữ liệu"; Phóng to/Ghép/Chia sẻ ảnh | Nguồn: EVN · tháng · từ 6/2023 đến T11/2026 |

**Luồng dữ liệu riêng (2.5):**
- 5.1 và 5.3: bản tin vận hành ngày EVN (data/daily-data.js) cộng theo tháng; 5.3 = sản lượng gió & mặt trời ÷ tổng sản lượng hệ thống theo bình quân ngày.
- 5.2: data/solar-potential.js + data/solar/potential.json, dựng bởi scripts/build_solar_potential.py từ khí tượng thô (scripts/fetch_solar_weather.py hist và gfs, chạy trong scripts/ci_public_feeds.sh; GFS có run mới mỗi 6 giờ) và danh mục nhà máy data/solar/master.json (scripts/build_solar_master.py). Tiềm năng phát điện (kWh/kWp) tính bằng pvlib từ bức xạ, nhiệt độ, gió theo cấu hình từng nhà máy; gộp nhiều nhà máy gia quyền theo MWp DC; độ lệch (%) so với trung bình cùng quãng cộng dồn 2021-2025 hoặc 2016-2025.

**Ghi chú quan sát (2.5):**
- Khung đầu vào tên "Công suất" nhưng nội dung là bức xạ và tiềm năng phát điện; không có chart công suất lắp đặt.
- Thẻ KPI "Độ lệch tiềm năng phát điện · cao nhất/thấp nhất 2021–2025" hiển thị mốc "31/12/2000" (kỳ nhãn không đúng ngày thực) và giá trị kWh/kWp; thẻ "Sản lượng gió & mặt trời" lấy tháng đang dở (T12/2026) nên mức so cùng kỳ rất âm (khoảng −74%), trong khi thẻ tỷ trọng lấy T11/2026.
- 5.2 chỉ phủ điện mặt trời của 11 nhà máy (không có điện gió); chart 5.1 và 5.3 gộp gió và mặt trời.
- Ngày hậu kiểm từ 1/9/2026 là số sơ bộ (nhãn "Sơ bộ", dấu *).

---

#### 2.6 Sub-tab "06 Sản lượng doanh nghiệp"

**Mạch nội dung:** Trả lời "sản lượng điện thực tế và sản lượng hợp đồng (Qc) của từng nhà máy thuộc doanh nghiệp niêm yết là bao nhiêu, theo tháng/quý/năm". Gồm ba nhóm chọn bằng thanh con: Nhiệt điện (POW, PGV), Thủy điện (50 nhà máy của 16 doanh nghiệp), Điện gió & mặt trời (CHP, REE, và điện mặt trời Vĩnh Tân 2 của PGV). Mỗi nhóm bắt đầu bằng một bản đồ nhà máy (lọc theo doanh nghiệp/trạng thái) rồi đến các chart sản lượng. Chỉ có sản lượng điện (trừ khối thủy điện và CHP/REE có thêm doanh thu và giá bán).

**Phần đầu sub-tab (chung):** thanh con "Nhiệt điện · Thủy điện · Điện gió & mặt trời" và bộ chọn "Số kỳ" dùng chung (không ảnh hưởng chart nhiệt điện).

**Thanh con:** Nhiệt điện | Thủy điện | Điện gió & mặt trời

##### 2.6a Nhóm "Nhiệt điện" (mặc định)

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1 | Bản đồ nhà máy nhiệt điện của POW và PGV | Bản đồ Việt Nam (bubble, cỡ ∝ MW, màu theo doanh nghiệp, kiểu viền theo trạng thái) + chú giải + dòng tổng | Vị trí, quy mô công suất nhà máy khí, LNG, than; bấm bubble xem tổ máy, COD, tỷ lệ sở hữu, sản lượng 12 tháng, nguồn nhiên liệu; dòng tổng ví dụ "6 nhà máy · MW" theo doanh nghiệp, ghi nhà máy chưa có tọa độ | Chip "Doanh nghiệp: Chọn tất cả · Bỏ chọn tất cả · POW · PGV"; chip "Trạng thái: Đang vận hành · Đang xây dựng · Quy hoạch"; phóng/thu bản đồ; chip chọn trên bản đồ đồng bộ với nút chọn doanh nghiệp của chart bên dưới | Natural Earth · OpenStreetMap; danh mục nhà máy từ data/corp-map-thermal.js (cập nhật tay) |
| 2 | Chọn doanh nghiệp: "Doanh nghiệp: POW · PGV" | Nút chọn | Chuyển nội dung chart bên dưới và bản đồ sang POW hoặc PGV | POW (mặc định), PGV | - |
| 3 | Tiêu đề doanh nghiệp: ví dụ "PV Power (POW) — Điện khí · 4 nhà máy · T1/24 – T10/26" hoặc "EVNGENCO3 (PGV) — Điện khí, Nhiệt điện than · 5 nhà máy · T1/24 – T10/26" | Dòng tiêu đề | Tên doanh nghiệp, loại, số nhà máy, kỳ dữ liệu | - | - |
| 4 | Sản lượng phát theo tháng (triệu kWh) (phụ đề "triệu kWh · theo tháng, so sánh các năm") | Cột nhóm theo tháng T1-T12, mỗi năm một cột (2024, 2025, 2026), cột nhạt/dấu * = số ước tính | Sản lượng cộng các nhà máy đang chọn. POW: Cà Mau 1&2, Nhơn Trạch 1, Nhơn Trạch 2, Nhơn Trạch 3&4. PGV: Phú Mỹ, Bà Rịa, Mông Dương, Vĩnh Tân 2, Ninh Bình | Chọn chỉ tiêu "Sản lượng phát · Sản lượng Qc" (chỉ POW có Qc); chip nhà máy bật/tắt (cộng các nhà máy đang chọn, tối thiểu 1); bấm năm; Bảng/Tùy chỉnh/Phóng to/Ghép/Chia sẻ ảnh | POW: số liệu sản lượng điện từng nhà máy của PV Power · tháng · T1/2024-T10/2026. PGV: Bản tin Nhà đầu tư hằng tháng của EVNGENCO3; tháng chỉ có lũy kế thì lấy hiệu số; T2, T3, T5, T6/2024 là số ước tính |

##### 2.6b Nhóm "Thủy điện"

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1 | Vị trí nhà máy thủy điện của các doanh nghiệp theo dõi | Bản đồ (bubble theo MW; lớp lưu vực, bậc thang, đập/hồ chứa EVN, nhãn lưu vực) + chú giải + dòng tổng (50 nhà máy, 16 doanh nghiệp, tổng MW từng doanh nghiệp) | Mỗi nhà máy chỉ vẽ một lần, gán doanh nghiệp nắm vốn trực tiếp lớn nhất; chip REE lọc theo lợi ích kinh tế nên gồm cả nhà máy do công ty khác đứng tên; bấm bubble xem sở hữu, sông, hồ chứa, sản lượng, nguồn tọa độ | "Tô màu theo: Doanh nghiệp · Lưu vực"; chip doanh nghiệp (VSH, CHP, SBA, SBH, SHP, SJD, TBC, REE, POW, PGV, TMP, DNH, AVC, VPD, SEB, DRL); chip trạng thái (Đang vận hành, Đang xây dựng); bật/tắt lớp (Lưu vực thượng lưu đập, Bậc thang (có nguồn), Đập / hồ chứa EVN, Nhãn lưu vực) | Natural Earth · OpenStreetMap; data/corp-map-hydro.js, data/power-hydro-assets.js |
| 2 | Bộ lọc khối giám sát | Thanh lọc | Chọn phạm vi dữ liệu cho KPI và chart bên dưới | "Nhóm dữ liệu: Số liệu tháng · Số liệu quý · Số liệu năm"; "Doanh nghiệp: Toàn bộ nhóm · SBH · SHP · SBA · SJD · POW · SEB · DRL · PGV"; "Kỳ: Tháng · Quý · Năm"; "Số kỳ: 12 · 24 · 36 · 60 · Tất cả" | data/hydro-monitor.js |
| 3 | Dải 6 thẻ KPI | Thẻ KPI | SẢN LƯỢNG T11/26 (GWh, "6/15 nhà máy đã công bố"); TĂNG TRƯỞNG SO CÙNG KỲ; LŨY KẾ NĂM 2026 (GWh, % so cùng kỳ); CAPACITY FACTOR (theo sản lượng và công suất đặt); HOÀN THÀNH KẾ HOẠCH NĂM (hiện "—", chưa có kế hoạch); GIÁ BÁN BÌNH QUÂN (hiện "—", chưa có doanh thu) | Theo bộ lọc trên | công bố của các doanh nghiệp |
| 4 | Sản lượng thủy điện theo doanh nghiệp | Cột chồng theo doanh nghiệp + đường % tăng trưởng (2 trục) | GWh; đường là tăng trưởng so cùng kỳ của tổng các doanh nghiệp có số | "Sản lượng · Tăng trưởng so cùng kỳ"; Phóng to/Ghép/Chia sẻ ảnh | công bố của SBH, SHP, SBA, SJD, PV Power, SEB, DRL, EVNGENCO3 · tháng/quý/năm · đến T11/2026 (dữ liệu cập nhật 09/12/2026) |
| 5 | Sản lượng theo từng nhà máy | Cột chồng | GWh theo nhà máy | "Sản lượng tuyệt đối · Cơ cấu %" | như trên |
| 6 | Mùa vụ sản lượng thủy điện | Line theo tháng (năm gần nhất, năm trước, trung bình, dải Min-Max lịch sử) | GWh theo tháng | - | như trên |
| 7 | Tăng trưởng sản lượng so cùng kỳ | Line nhiều đường theo doanh nghiệp | % so cùng kỳ; kỳ thiếu số để trống | - | như trên |
| 8 | Capacity Factor theo nhà máy | Line nhiều đường theo nhà máy | % công suất đặt = sản lượng ÷ (công suất × số giờ thực tế của kỳ, kể cả năm nhuận) | - | như trên |
| 9 | Tiến độ hoàn thành kế hoạch năm 2026 | Thanh tiến độ ngang | Lũy kế đủ tháng / kế hoạch năm doanh nghiệp công bố: NMTĐ Khe Diên, NMTĐ Krông H'Năng, Đrây H'Linh 2 (GWh, % hoàn thành) | Chọn năm 2021-2026 | như trên |
| 10 | Thủy văn và sản lượng phát điện theo ngày | Chart 2 ngăn (trên: mực nước và lưu lượng; dưới: sản lượng ngày + trung bình trượt 7 ngày) | Lưu lượng về hồ, lưu lượng xả (m³/s), mực nước hồ (m); sản lượng ngày (GWh) | Chọn nhà máy (Thủy điện Sông Ba Hạ, NMTĐ Khe Diên, NMTĐ Krông H'Năng, Thủy điện Ea Krông Rou, Buôn Kuốp); "Theo ngày · Theo tháng"; "90 ngày · 180 ngày · 1 năm · Tất cả" | công bố doanh nghiệp; ngày (760 ngày gần nhất) |
| 11 | Doanh thu và giá bán điện bình quân | Cột + đường (2 trục) | Doanh thu phát điện (tỷ đồng) và giá bình quân (đồng/kWh) = doanh thu ÷ sản lượng | Chọn: Tổng · Đa Siat · Đa Dâng 2 · Đa M'bri · Nhà máy thủy điện Hủa Na · Đakđrinh · Đrây H'Linh 2 | như trên |
| 12 | Sản lượng thực tế và sản lượng hợp đồng Qc | Cột nhóm 2 chuỗi | GWh theo tháng | "Chỉ hai cột · Kèm chênh lệch" | như trên |
| 13 | Dòng chân phạm vi | Chú thích | "Dữ liệu cập nhật đến 09/12/2026. Phạm vi là các doanh nghiệp trong bộ theo dõi (SBH, SHP, SBA, SJD, POW, SEB, VPD, AVC, DRL, CHP, TBC, REE, PGV), không phải toàn ngành thủy điện. Công ty liên kết (VSH, TBC, S3A) là số PGV công bố gộp, đã gồm VSH nên VSH không hiển thị riêng." | - | - |

##### 2.6c Nhóm "Điện gió & mặt trời"

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1 | Vị trí nhà máy điện gió và điện mặt trời của doanh nghiệp niêm yết | Bản đồ (bubble ∝ MW; biểu tượng cánh quạt = gió, tia nắng = mặt trời) + chú giải 15 doanh nghiệp + dòng tổng (57 nhà máy; 12 nhà máy chưa có tọa độ) | Doanh nghiệp: REE, BCG (ghi hủy niêm yết 07/2026), GEG, PGV, HDG, SBH, PC1, VSH, TTA, GEX, GHC, CHP, TMP, DNH, POW; bấm bubble xem chi tiết | "Loại: Điện gió (27) · Điện mặt trời (30)"; chip doanh nghiệp; "Trạng thái"; lớp "Biểu tượng gió / mặt trời" | Natural Earth · OpenStreetMap; data/corp-map-re.js (cập nhật tay) |
| 2 | Thanh "Doanh nghiệp: Tất cả · CHP · REE · PGV" | Nút chọn | Chọn khối sản lượng phía dưới và đồng thời lọc bản đồ | đồng bộ hai chiều với chip trên bản đồ | - |
| 3 | Điện gió và điện mặt trời (đầu khối: "CHP (Cư Jút) và REE · số liệu vận hành lịch sử") — khối CHP: Điện mặt trời Cư Jút (50 MW AC / 61,926 MWp DC · COD 20/04/2019 · thiết kế 94,71 triệu kWh/năm) | Thẻ thông tin + 6 chart | | | |
| 3a | Sản lượng điện theo quý — Điện mặt trời Cư Jút | Cột + đường % tăng trưởng | triệu kWh | "Sản lượng · Tăng trưởng so cùng kỳ" | FPTS báo cáo định giá lần đầu CHP; tài liệu ĐHĐCĐ CHP 2025; công bố thông tin CHP (công văn giải trình BCTC); báo cáo thường niên 2021, 2025 · quý |
| 3b | Mùa vụ sản lượng theo quý | Line mỗi năm một đường + đường trung bình | triệu kWh; trung bình tính từ 6 năm đủ 4 quý (đã loại 2019) | "Tất cả các năm · 5 năm gần nhất"; "Loại 2019 khỏi trung bình · Gồm 2019" | như trên |
| 3c | Sản lượng điện theo năm — Điện mặt trời Cư Jút | Cột + đường % | triệu kWh | "Sản xuất · Thương phẩm" | ĐHĐCĐ CHP 2025; công bố CHP · năm |
| 3d | Sản lượng phát điện và sản lượng bị cắt giảm — Cư Jút | Cột chồng | triệu kWh; tổng hai phần là sản lượng tiềm năng ước tính, không phải thực tế | - | như trên |
| 3e | Hệ số công suất — Điện mặt trời Cư Jút | Line/cột | % = sản lượng × 1000 ÷ (50 MW × số giờ thực tế của kỳ) | "Theo quý · Theo năm" | FPTS; ĐHĐCĐ; công bố CHP |
| 3f | Doanh thu và doanh thu trên mỗi kWh | Cột + đường (2 trục) | doanh thu (tỷ đồng) và đồng/kWh | "Theo quý · Theo năm"; "Xem bảng dữ liệu và nguồn" | công bố CHP · quý/năm |
| 4 | REE · điện gió và điện mặt trời ("triệu kWh · số liệu từ model của người dùng") | 3 chart + ghi chú dữ liệu | | | Model REE do người dùng cung cấp, chưa đối chiếu độc lập với báo cáo của REE |
| 4a | REE · sản lượng điện gió và điện mặt trời — theo năm | Cột chồng | triệu kWh | "Sản lượng · Cơ cấu %" | như trên · năm |
| 4b | REE · sản lượng điện gió và điện mặt trời — theo quý | Cột chồng | triệu kWh; tính từ hiệu số lũy kế từ đầu năm trong model; quý thiếu số để trống | - | như trên · quý |
| 4c | Sản lượng và giá bán điện theo quý | Cột + đường (2 trục) | sản lượng quý (triệu kWh) và giá bán bình quân (đồng/kWh) | "Điện gió · Điện mặt trời" | như trên |
| 4d | Ghi chú dữ liệu | Khối gập | Giải thích nguồn/phạm vi (chưa xác định nội dung chi tiết) | Mở/đóng | - |
| 5 | EVNGENCO3 (PGV) — Điện mặt trời · 1 nhà máy · T1/24 – T10/26: Sản lượng phát theo tháng (triệu kWh) | Cột nhóm theo tháng, mỗi năm một cột | Điện mặt trời Vĩnh Tân 2; triệu kWh | bấm năm; chip nhà máy; Bảng/Tùy chỉnh/Phóng to/Ghép/Chia sẻ ảnh | Bản tin Nhà đầu tư hằng tháng của EVNGENCO3 · tháng |

(Thanh "Doanh nghiệp: Tất cả · CHP · REE · PGV" ẩn/hiện từng khối 3-4, 5; chọn "Tất cả" hiện đủ ba khối.)

**Luồng dữ liệu riêng (2.6):**
- Nhiệt điện: data/power-corp-output.js (`window.POWER_CORP_OUTPUT`, scripts/build_power_corp_output.py) nhập từ file POW và bản tin nhà đầu tư PGV (scripts/parse_pgv_bulletins.py); cập nhật khi có số mới (theo tay/job chưa xác định); chỉ sản lượng phát và Qc, không doanh thu.
- Thủy điện: data/hydro-monitor.js (`window.HYDRO_MONITOR`, scripts/build_hydro_monitor.py) gộp data/hydro/<nguồn>.json do scripts/hydro/fetch_<nguồn>.py (sbh, sba, vsh, shp, sjd, pow_hydro, others) lấy từ công bố doanh nghiệp, chạy incremental trong scripts/ci_public_feeds.sh, lỗi nguồn nào giữ dữ liệu cũ; kỳ thiếu để trống, không cộng tháng chưa đủ thành quý/năm; TBC nhập tay từ BCTC (data/hydro/tbc_quarterly.csv); PGV từ data/power-corp-output.json.
- Gió & mặt trời: CHP (data/hydro-chp.js, nhập từ tài liệu/BCTC của CHP), REE (data/hydro-ree.js, model do người dùng cung cấp), PGV (data/power-corp-output.js). Bản đồ: data/corp-map-thermal.js, corp-map-hydro.js, corp-map-re.js.

**Ghi chú quan sát (2.6):**
- Số kỳ và bộ lọc thời gian chung của trang không tác động lên chart nhiệt điện (luôn T1-T12 theo năm).
- Chỉ POW có chỉ tiêu "Sản lượng Qc" ở nhóm nhiệt điện; PGV không có nút chỉ tiêu.
- Khối thủy điện: KPI "Hoàn thành kế hoạch năm" và "Giá bán bình quân" hiển thị "—" ở chế độ toàn nhóm; chỉ ba nhà máy có kế hoạch năm công bố; một số doanh nghiệp công bố chậm (SJD đến 12/2025, DRL đến 08/2026, POW thủy điện đến 10/2026, SHP đến 11/2026).
- Chart "Capacity Factor theo nhà máy" có một đường vượt xa 100% (trục đến khoảng 700%).
- Nhóm điện gió & mặt trời không có chart cho GEG, HDG, TTA, BCG dù các doanh nghiệp này có trên bản đồ; chỉ CHP, REE, PGV có chart sản lượng.
- Phần "REE" ghi rõ số lấy từ model do người dùng cung cấp, chưa đối chiếu độc lập.
- Dòng tổng thủy điện bản đồ tính "tổng theo nhà máy duy nhất" nên tổng MW các doanh nghiệp cộng lại lớn hơn số nhà máy duy nhất.

#### 2.7 Sub-tab "07 Chính sách"

**Mạch nội dung:** Sub-tab "Chính sách · Thuế · Thương mại" là cẩm nang cơ chế: quy hoạch, giá điện, thị trường điện chi phối doanh thu, vốn đầu tư và dòng tiền của doanh nghiệp điện. Bên trong có thanh 2 nhóm: "1. Quy hoạch & Đầu tư" (1 module: 1.1) và "2. Giá điện & Hợp đồng" (4 module: 2.1 đến 2.4). Mỗi module có cấu trúc: câu hỏi làm tiêu đề, kết luận một câu, phần minh họa/chart, khối "Giải thích & căn cứ" (gồm "Điều dễ nhầm", "Hàm ý kinh tế"), dải doanh nghiệp "Trực tiếp / Gián tiếp / Tiềm năng" gắn mã cổ phiếu, danh sách "Văn bản (bấm để mở phân tích chi tiết)" với trạng thái (Có hiệu lực / Dự thảo / Đã ban hành) và dòng "Nguồn" kèm ngày kiểm. Không có dải KPI chung ở đầu sub-tab ngoài các KPI của module 1.1.

**Nhóm "1. Quy hoạch & Đầu tư"**

#### 2.7.1 Module 1.1 "Hệ thống điện được quy hoạch như thế nào?" (Quy hoạch điện VIII điều chỉnh cập nhật)

Phần đầu module (hiện trên mọi nhãn con): kết luận một đoạn về năm 2030 (kịch bản chính KB2A), thẻ trạng thái "Quy hoạch điện VIII điều chỉnh cập nhật · Thuyết minh chung", "Bản thảo lần 4 · 23/11/2026", "Dự thảo · số liệu chưa phê duyệt", "Kịch bản chính KB2A", câu hỏi dẫn "Đến 2030, hệ thống cần đáp ứng bao nhiêu nhu cầu, sử dụng những nguồn nào và mở rộng về đâu?". Thanh nhãn con gồm 7 nhãn: Tổng quan · Nhu cầu điện · Nguồn điện · Dự án · Lưới điện · Vốn & thực hiện · Dữ liệu hồ sơ. Phần cuối module (hiện trên mọi nhãn con): dải doanh nghiệp (kênh "Vốn đầu tư", "Sản lượng"; mã PC1, TV2, GEX, POW), nút "Bản thảo lần 4 · Giải thích & căn cứ" (khối Giải thích: Quy hoạch điện VIII theo QĐ 768/QĐ-TTg ngày 15/04/2025; bảng hướng phát triển theo loại nguồn Than hạn chế / Khí-LNG mở rộng / Mặt trời-gió mở rộng mạnh / Lưu trữ bắt đầu từ thấp / Thủy điện tăng nhẹ / Hạt nhân-nhập khẩu nguồn mới; doanh nghiệp Gián tiếp PC1, TV2, GEX, Tiềm năng POW; bảng Văn bản, Áp dụng, Tham số 2030, Vốn 2026-2030, Ngoại lệ; mục "Đang được xem xét, chưa áp dụng": đề xuất thêm than 2029-2030), 3 văn bản (QĐ 768 điều chỉnh QHĐ VIII, dự thảo điều chỉnh lần 2, NQ 253 cơ chế đặc thù).

Mọi chart trong module có thanh nút "Phóng to · Ghép · Chia sẻ ảnh" và "Bảng · Tùy chỉnh" (xem dạng bảng, tùy chỉnh chuỗi); dòng nguồn chart đều ghi "Nguồn: QHĐ VIII điều chỉnh" (hồ sơ Thuyết minh chung ĐC QHĐ VIII dự thảo lần 4, Viện Năng lượng, 11/2026; file người dùng nạp).

##### Nhãn con "Tổng quan"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| T.1 | Chọn mốc năm | Nút chọn | 2026, 2030, 2035, 2040, 2045, 2050 | Bấm đổi mốc cho KPI và chart | QHĐ VIII điều chỉnh (dự thảo lần 4); số theo mốc năm công bố |
| T.2 | 4 KPI | Thẻ KPI | Điện thương phẩm (tỷ kWh, "phụ tải cao, dùng cho KB2A"); Phụ tải cực đại Pmax (GW); Tổng công suất đặt (GW); Tổng điện sản xuất (tỷ kWh) | Đổi theo mốc năm | Như trên |
| T.3 | Cơ cấu công suất nguồn theo mốc | Cột chồng (canvas) + câu nhận xét tự động | MW theo kịch bản KB2A, 9 nhóm nguồn: Mặt trời, Gió, Thủy điện, Than, Khí & LNG, Hạt nhân, Sinh khối-dầu-khác, Lưu trữ, Nhập khẩu | Chip bật/tắt từng nhóm nguồn (9 chip); bấm nhóm để xem chi tiết; liên kết "So công suất với sản lượng →"; nút Bảng, Tùy chỉnh | Như trên |

##### Nhãn con "Nhu cầu điện"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| N.1 | Nhu cầu theo ba kịch bản | Line chart nhiều đường | Điện thương phẩm, Công suất cực đại Pmax, Điện sản xuất; kịch bản Thấp / Cơ sở / Cao; theo năm công bố, không nội suy giữa các mốc | Chọn chỉ tiêu (3 nút); chọn kịch bản (Thấp, Cơ sở, Cao); Bảng, Tùy chỉnh | QHĐ VIII điều chỉnh; mốc 2025-2050 |
| N.2 | Nhóm nào kéo nhu cầu tăng? | Cột chồng/so sánh hai mốc | Điện thương phẩm theo 5 thành phần: Nông-Lâm-Thủy sản; Công nghiệp-Xây dựng; Thương mại-Dịch vụ; Quản lý và tiêu dùng dân cư; Các hoạt động khác; kèm câu nhận xét phần đóng góp | Kịch bản Thấp/Cơ sở/Cao; chọn mốc "Từ" và "đến" (2025-2050); Bảng, Tùy chỉnh | Như trên |
| N.3 | Phụ tải mới | Chart (canvas) | Trung tâm dữ liệu, giao thông điện, hydro xanh/PtX (tỷ kWh) theo cách phân cấp của hồ sơ | Chip chuỗi: Trung tâm dữ liệu, Giao thông vận tải (điện), Chuyển đổi điện năng PtX (H2 xanh) cùng các biến thể "quy mô" | Như trên |
| N.4 | Nhu cầu tập trung ở đâu? | Cột ngang theo vùng/tỉnh | Điện thương phẩm và Pmax theo vùng/tỉnh/miền; số thực hiện (Pmax 6 tháng đầu 2026); câu nhận xét vùng lớn nhất | Chỉ tiêu (8 lựa chọn: Điện thương phẩm cập nhật, Pmax cập nhật, theo tỉnh cập nhật, thực hiện theo tỉnh/vùng/miền, Pmax thực hiện theo miền, Pmax 6 tháng đầu 2026); Kịch bản Cơ sở/Cao/Thực hiện; Năm 2030/2035 | Như trên |
| N.5 | Giả thiết và số thực hiện (37 chuỗi) | Bảng (gấp mở) | Cột: Chỉ tiêu, Đơn vị, Kịch bản/phạm vi, các năm 2015-2026, 2016-2025, 2026-2030, Nguồn (số bảng/trang hồ sơ); gồm tự dùng-tổn thất, GDP, GDP đầu người, tiêu thụ đầu người, cường độ điện, tăng trưởng ĐTP, hệ số đàn hồi, số thực hiện; khoảng 38 dòng | Bảng cuộn | Từng dòng ghi bảng/hình/trang hồ sơ (ví dụ Bảng 2.2 tr. 52) |

##### Nhãn con "Nguồn điện"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| G.0 | Chọn kịch bản + chế độ xem | 2 ô chọn + khối chú giải | Ô Kịch bản: KB2A (chính), KB0A, KB1A, KB2B, KB2A.1 đến KB2A.5 (9 kịch bản). Ô "Xem": Tất cả nhóm nguồn hoặc Chi tiết từng nhóm (Mặt trời, Gió, Thủy điện, Than, Khí & LNG, Sinh khối-dầu-khác, Lưu trữ, Nhập khẩu). Khối "Tên kịch bản nghĩa là gì?" giải thích chữ số/chữ cái và 9 kịch bản chính + 4 kịch bản độ nhạy (KBĐN-2A, KBĐN-2A.4, KB1A-cơ sở, KB1B-thấp) | Chọn kịch bản, chọn xem; chế độ chi tiết tách nhóm con (ví dụ Mặt trời: mái nhà / tập trung) | QHĐ VIII điều chỉnh |
| G.1 | Công suất đặt | Cột chồng | MW theo kịch bản chọn, theo nhóm nguồn; kèm câu nhận xét năm 2030 | Chip nhóm nguồn; Bảng, Tùy chỉnh | Như trên |
| G.2 | Điện năng sản xuất | Cột chồng | GWh theo nhóm nguồn; số âm là điện năng ròng của lưu trữ/nạp theo bảng gốc | Như G.1 | Như trên |
| G.3 | Giờ huy động (Tmax) | Chart + bảng số (39 chuỗi) | Giờ/năm theo loại nguồn (than, LNG, thủy điện, hạt nhân, mặt trời, gió trên bờ/ngoài khơi, nhập khẩu, sinh khối-rác...) | Tab "Kịch bản chính / Kịch bản bổ sung"; chọn chỉ tiêu; Bảng | Như trên |
| G.4 | Cắt giảm năng lượng tái tạo | Chart + bảng (7 chuỗi) | % điện NLTT bị cắt giảm | Kịch bản chính / "So 4 kịch bản chính" / Kịch bản bổ sung | Như trên |
| G.5 | Chi phí hệ thống và chi phí sản xuất điện | Chart + bảng (21 chuỗi) | Tổng chi phí hệ thống (không/có giá CO2, triệu USD); chi phí sản xuất điện trung bình (UScent/kWh); giá CO2 tính ngoài mô hình | Như G.4 + chọn chỉ tiêu | Như trên |
| G.6 | Phát thải CO₂ | Chart + bảng (31 chuỗi) | CO2 (triệu tấn), cường độ phát thải (tCO2/MWh), SO2, NOx, PM2.5; các trần phát thải (BAU quốc gia, Chiến lược BĐKH, kịch bản 0/1/2) | Như G.4 + chọn chỉ tiêu | Như trên |
| G.7 | Phụ thuộc năng lượng nhập khẩu | Chart + bảng (14 chuỗi) | Tỷ lệ phụ thuộc nhập khẩu (không tính / có tính hạt nhân, %) | Như G.4 | Như trên |
| G.8 | Mức tập trung cơ cấu nguồn (HHI) | Chart + bảng (14 chuỗi) | HHI công suất (không gồm lưu trữ), HHI sản lượng (thang 0-10000) | Như G.4 | Như trên |
| G.9 | Lưới truyền tải theo kịch bản | Chart + bảng (108 chuỗi) | Giới hạn/trao đổi liên vùng (GW) của các cặp vùng và HVDC (Bắc Trung Bộ 1-2, DH Nam Trung Bộ 1-2, ĐB sông Hồng, Đông Nam Bộ-Tây Nam Bộ, Miền núi phía Bắc...) | Như G.4 | Như trên |
| G.10 | Phương án thay thế và độ nhạy | Chart + bảng (104 chuỗi) | 4 phương án độ nhạy (KBĐN-2A, KBĐN-2A.4, KB1A-cơ sở, KB1B-thấp); chỉ tiêu: công suất từng loại nguồn (MW), Pmax, tổng công suất, chi phí sản xuất, CO2, chi phí hệ thống | Chọn phương án, chọn chỉ tiêu (khoảng 28) | Như trên |
| G.11 | Chi phí công nghệ và LCOE (đầu vào) | Bảng số (243 chuỗi) | Suất đầu tư, chi phí vận hành, giá thành, tỷ lệ/ tuổi thọ cho khoảng 60 công nghệ (hạt nhân, than, than+CCS/sinh khối/amoniac, TBKHH LNG/hydro/CCS, thủy điện, gió trên bờ/gần bờ/ngoài khơi, mặt trời mặt đất/nước/mái nhà, thủy điện tích năng, pin lithium/vanadium, CAES, bánh đà...), LCOE (UScent/kWh), giá CO2 | Chọn chỉ tiêu (danh sách dài); Bảng | Như trên |
| G.12 | Giá nhiên liệu đến nhà máy | Chart + bảng (45 chuỗi) | Than trong nước/nhập khẩu (USD/tấn), LNG miền Bắc/Nam (USD/MMBTU), hydro/amoniac xanh (USD/kg), uranium, sinh khối, khí Lô B, Cá Voi Xanh | Chọn chỉ tiêu | Như trên |
| G.13 | Tiềm năng năng lượng tái tạo | Chart + bảng (109 chuỗi) | Tiềm năng thủy điện nhỏ, tích năng, gió trên bờ/gần bờ/ngoài khơi, mặt trời, sinh khối, rác, địa nhiệt, khí sinh học, thủy triều, lưu trữ CO2 (MW, GW, triệu tấn...) | Chọn chỉ tiêu; có bảng theo vùng | Như trên |
| G.14 | Mục tiêu phát triển (Chương 4) | Bảng (1 chuỗi) | Mục tiêu Net Zero 2050 (tCO2e ròng) | Bảng | Như trên |
| G.15 | Phân vùng và giới hạn truyền tải đầu vào mô hình | Chart + bảng (23 chuỗi) | Giới hạn truyền tải (MW) giữa các vùng; chiều dài (km), vốn (triệu USD), suất ($/MW), % tổn thất; vùng hệ thống điện | Chọn chỉ tiêu | Như trên |

##### Nhãn con "Dự án"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| D.1 | Bộ lọc danh mục | Thanh lọc | Loại nguồn (Mọi loại nguồn; than đồng đốt, Điện hạt nhân, Nhiệt điện than, khí trong nước, LNG, Gió ngoài khơi, nhập khẩu Lào/Trung Quốc, Nhiệt điện linh hoạt, Thủy điện tích năng); Vùng (ĐBSH, Bắc Trung Bộ 1-2, DH Nam Trung Bộ 1-2, Đông Nam Bộ, Tây Nam Bộ, Miền Bắc/Trung/Nam); Mốc (Mọi loại mốc / Có năm xác định / Khoảng năm / Mở, do mô hình chọn / Chưa có mốc); ô Tìm | Lọc + tìm chữ | QHĐ VIII điều chỉnh |
| D.2 | Câu tổng hợp | Thẻ chữ | Số dự án và tổng MW (150 dự án, khoảng 135 nghìn MW) kèm phân bổ theo mốc | Theo bộ lọc | Như trên |
| D.3 | MW theo mốc vận hành trong mô hình | Cột (canvas) | Chỉ cộng dự án có năm xác định; mốc mở và chưa có mốc tách riêng | Bảng, Tùy chỉnh | Như trên |
| D.4 | Danh mục và tiến độ | Bảng thời gian (gantt) 2025-2035 | Mỗi dòng: tên dự án · MW, tình trạng tại ngày hồ sơ (Đã ký PPA, Đã vận hành, Đã có chủ trương nhập khẩu...), ô mốc theo năm; chú giải: năm xác định / khoảng năm / từ năm X do mô hình chọn | Nút "Xem thêm (136 dự án)" mở rộng danh sách | Như trên |

##### Nhãn con "Lưới điện"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| L.1 | Điện chuyển từ đâu đến đâu? | Sơ đồ dòng chảy (thanh tỷ lệ) | Dòng điện liên vùng theo hành lang và mốc công bố 2030/2035/2040/2050 (tỷ kWh), ví dụ DH Nam Trung Bộ 2 → Đông Nam Bộ, Bắc Trung Bộ 1 → ĐBSH, Tây Bắc Bộ → ĐBSH, Miền Trung HVDC → ĐBSH, Tây Nam Bộ → Đông Nam Bộ; câu nhận xét hành lang lớn nhất | Chọn chỉ tiêu (điện năng truyền tải tổng hai chiều / theo chiều mũi tên / thuần chiều Trung-Bắc / khoảng / giới hạn-khả năng truyền tải) | QHĐ VIII điều chỉnh |
| L.2 | Khối lượng lưới theo giai đoạn | 2 chart cột | MVA trạm biến áp 500 kV/220 kV và km đường dây 500 kV/220 kV, tách đơn vị gốc; MW trạm chuyển đổi | Phạm vi: nội vùng / toàn quốc; tách xây mới / cải tạo; Bảng, Tùy chỉnh | Như trên |
| L.3 | Công trình truyền tải | Bộ lọc + danh sách tiến độ (gantt 2025-2035) | 117 hạng mục (14.748 km đường dây, 132.350 MVA trạm; 45 hạng mục có mốc đến 2030); mỗi dòng: tên, cấp điện áp, loại, vùng, mốc | Loại (Đường dây, HVDC, Trạm biến áp, Trạm chuyển đổi HVDC, Liên kết quốc tế); Điện áp (800/765/500/220 kV); Vùng (khoảng 24 cặp/vùng); Giai đoạn (2026-2030 ... 2046-2050, sau 2030); ô Tìm; "Xem thêm (103)" | Như trên |

##### Nhãn con "Vốn & thực hiện"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| V.1 | Vốn tập trung vào giai đoạn và hạng mục nào? | Cột chồng | Tỷ USD, nguồn điện và lưới truyền tải theo giai đoạn công bố; kèm câu nhận xét giai đoạn lớn nhất | Chọn Nguồn điện / Lưới truyền tải; Bảng, Tùy chỉnh | QHĐ VIII điều chỉnh |
| V.2 | Vốn nguồn theo loại nguồn | Cột chồng | 12 loại: Điện hạt nhân; NĐ than kèm sinh khối/amoniac/CCS; TBKHH LNG mới; TBKHH LNG kèm CCS/hydro; TBKHH + NĐ khí trong nước chuyển LNG; NĐ linh hoạt; Sinh khối-rác-NLTT khác; Thủy điện; Gió trên bờ-gần bờ; Gió ngoài khơi; Mặt trời; Thủy điện tích năng và pin | Chip loại nguồn; Bảng, Tùy chỉnh | Như trên |
| V.3 | Phát thải | Line chart | Triệu tấn CO2tđ, tCO2/MWh, nghìn tấn: kịch bản 0/1/2, BAU, giới hạn Chiến lược BĐKH, giới hạn đưa vào mô hình, tổng phát thải thực hiện KB0A | Chip chuỗi; Bảng, Tùy chỉnh | Như trên |
| V.4 | Nhu cầu sử dụng đất | Cột | Nghìn ha / ha: Đất cần huy động, Đất công trình năng lượng (quy hoạch sử dụng đất), tổng diện tích tự nhiên, nhóm đất nông nghiệp / phi nông nghiệp / chưa sử dụng | Chip chuỗi; Bảng, Tùy chỉnh | Như trên |
| V.5 | KIẾN NGHỊ (mục 5.4 Tóm tắt kết quả chính) | Danh sách thẻ chữ | Kết luận/định hướng: không phát triển thêm than mới ngoài phần cam kết; vai trò LNG; bổ sung công suất 2026-2030; công suất lũy kế 2030; định hướng 2050 | Không | Hồ sơ mục 5.4 |

##### Nhãn con "Dữ liệu hồ sơ"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| H.1 | Kho mục hồ sơ ("380 mục trong hồ sơ") | Bộ lọc + danh sách | Từng bảng/hình/mục nội dung của hồ sơ với số hiệu, tên, trang, trạng thái ("Đã nạp số", "Hình có số", "Tham chiếu hình/trang") và nhãn con liên quan | Ô Tìm; Chương (Chương 1-9); Loại (Bảng, Hình, Mục nội dung, Dự án, Công trình lưới); "Xem thêm (368)" | Hồ sơ Thuyết minh chung ĐC QHĐ VIII dự thảo lần 4 |
| H.2 | Độ phủ theo chương | Bảng (9 dòng) | Cột: Chương, Bảng đã nạp, Hình, Mục tóm tắt, Chưa đọc được | Không | Như trên |
| H.3 | Chưa đọc được / thiếu căn cứ | Danh sách ghi chú | Các giới hạn khi nạp số liệu từ hồ sơ (hình không có nhãn số, bảng bị cắt, đơn vị nghi sai...), theo từng file chương | Không | Như trên |
| H.4 | Tải dữ liệu | 4 nút tải | Tải CSV chuỗi số, Tải CSV dự án, Tải CSV công trình lưới, Tải CSV inventory | Bấm tải file | Như trên |

**Nhóm "2. Giá điện & Hợp đồng"**

#### 2.7.2 Module 2.1 "Một kWh điện đi qua những mức giá nào từ nhà máy tới khách hàng?"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 2.1.a | Sơ đồ dòng giá | Sơ đồ 4 chặng | Nhà máy bán (FIT, giá PPA ≤ trần khung giá, giá thị trường FMP) → EVN mua (EPTC theo PPA, thị trường NSMO, giá mua bình quân) → Lưới (truyền tải, phân phối) → Khách hàng (giá bán lẻ bình quân, đ/kWh) | Không | Tạp chí Công Thương, Bộ Công Thương, Tuổi Trẻ; kiểm 23/11/2026; FMP bình quân 9T/2026 do trang tự tính |
| 2.1.b | Dải doanh nghiệp | Thẻ + chip | Kênh "Doanh thu", "Biên lợi nhuận"; mã GEG, HDG, TTA, NT2, PPC, QTP, HND, POW; phần Trực tiếp ghi loại giá áp dụng (FIT, PPA + thị trường...) | Không | Như trên |
| 2.1.c | Bảng "Loại giá" | Bảng 7 dòng | Cột: Loại giá, Bản chất, Đơn vị · kỳ, Mức gần nhất, Áp dụng cho. 7 loại: FIT; Trần khung chuyển tiếp; Trần khung giá năm; Giá PPA thực tế; Giá thị trường (FMP); Giá mua điện bình quân EVN; Giá bán lẻ bình quân | Không | Như trên |
| 2.1.d | Giải thích & căn cứ | Khối gấp | Phân biệt 7 loại giá; Điều dễ nhầm; Hàm ý kinh tế; bản tóm tắt Giá phát điện / Giá thị trường (FMP = SMP + CAN, chu kỳ 30 phút, TT 29/2026/TT-BCT) / Giá bán lẻ (NĐ 72/2025 sửa đổi bởi NĐ 278/2026) | Mở/đóng | Như trên |
| 2.1.e | Văn bản | Danh sách 3 văn bản | Giá điện tái tạo chuyển tiếp (07/01/2023); TT 29/2026 (hiệu lực 20/07/2026); NĐ 278/2026 (09/07/2026) | Bấm mở phân tích; liên kết nguồn | Như trên |

#### 2.7.3 Module 2.2 "Khung giá phát điện là gì, và khung mới tác động tới ai?"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 2.2.a | Bộ lọc | Nhóm chip/ô chọn | Công nghệ (Điện gió, Điện mặt trời, Nhiệt điện, Thủy điện & tích năng, Sinh khối & rác); Vùng (Bắc, Trung, Nam); Loại dự án (Tất cả, Gió trên bờ, Gió gần bờ, Gió ngoài khơi); Năm (So sánh các năm, 2025, 2026) | Lọc chart bên dưới | Bộ Công Thương |
| 2.2.b | Trần khung giá phát điện theo năm | Cột nhóm | Đ/kWh chưa VAT, trần đàm phán không phải giá PPA; so 2025 với 2026; nhãn thay đổi % (ví dụ gió trên bờ, gió gần bờ cả nước) | Nút 2025 / 2026; Phóng to, Ghép, Chia sẻ ảnh, Bảng, Tùy chỉnh | Bộ Công Thương (quyết định khung giá từng loại hình); năm |
| 2.2.c | Chuỗi cơ chế | Sơ đồ 5 bước | Thông số nhà máy chuẩn → Khung giá năm → Đàm phán với EPTC → Giá PPA ≤ trần → Doanh thu dự án (mỗi bước có dấu ⓘ giải thích) | Bấm ⓘ | Như trên |
| 2.2.d | Dải doanh nghiệp | Thẻ + chip | Kênh "Doanh thu", "IRR"; REE, PC1; Tiềm năng: REE (gió gần bờ Duyên Hải 3, 2); PC1 (EPC, chủ đầu tư gió); ghi chú không doanh nghiệp nào xếp trực tiếp | Không | Như trên |
| 2.2.e | Giải thích & căn cứ + "Khung 2026 đã có / Chưa có khung 2026 / Vùng" | Khối chữ | Khung 2026 đã có: gió trên đất liền và gần bờ (QĐ 2945), mặt trời có/không pin (QĐ 2946), than (QĐ 1692), khí, LNG; chưa có: gió ngoài khơi, pin lưu trữ độc lập, sinh khối, điện rác, thủy điện tích năng; phân vùng theo danh sách tỉnh sau sắp xếp | Mở/đóng | Như trên |
| 2.2.f | Khung mới nhất từng loại hình | Bảng (14 dòng) | Cột: Nhóm, Loại hình, Năm, Trần theo vùng (Bắc/Trung/Nam), Văn bản; kèm ghi chú loại hình chưa có khung năm hiện tại | Không | Như trên (kiểm 11/11 và 23/11/2026) |
| 2.2.g | Văn bản | Danh sách 6 văn bản | Khung giá gió, mặt trời, khí, LNG, than, thủy điện 2026, kèm trạng thái và ngày hiệu lực | Liên kết nguồn | Như trên |

#### 2.7.4 Module 2.3 "Vì sao hai nhà máy cùng bán điện cho EVN lại có rủi ro doanh thu khác hẳn nhau?"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 2.3.a | Sơ đồ mô hình PPA | Bảng-sơ đồ 5 cột x 6 dòng | Cột: Loại nhà máy; Sản lượng (giá hợp đồng · giá thị trường); Nhiên liệu chuyển vào giá; Rủi ro chính. Dòng: Nhiệt điện than (Qc 80%/20%), Khí trong nước, LNG mới (≥65%, 10 năm), Thủy điện (Qc 98%), Gió-mặt trời FIT, Gió-mặt trời chuyển tiếp (giá tạm 50% trần); kèm mã cổ phiếu từng loại | Không | VnExpress, Tuổi Trẻ, Tạp chí Công Thương; kiểm 23/11/2026 |
| 2.3.b | Dự án tái tạo chuyển tiếp theo tình trạng giá | Thẻ số liệu | MW đến 23/09/2026 (VnExpress 28/09/2026), các nhóm chồng lấn: tổng 85 dự án; đã vận hành thương mại; đã ký PPA chính thức; chưa gửi hồ sơ đàm phán; dừng đàm phán; vận hành chưa thỏa thuận giá | Không | VnExpress 28/09/2026 |
| 2.3.c | Dải doanh nghiệp | Thẻ + chip | Kênh "MW", "Doanh thu", "Biên lợi nhuận", "Vốn lưu động"; HDG, POW, GEG, TTA, REE; Trực tiếp: HDG (ý kiến lưu ý rà soát FIT), POW (Nhơn Trạch 3&4); Tiềm năng: GEG, TTA, REE | Không | Như trên |
| 2.3.d | Nút dự thảo | 2 nút | "Dự thảo: Rà soát điều kiện hưởng giá FIT"; "Dự thảo: Dự thảo nâng Qc LNG lên 75%, 15 năm" | Bấm mở phân tích dự thảo | Như trên |
| 2.3.e | Giải thích & căn cứ | Khối gấp + bảng 6 nhóm | Bảng: Loại nhà máy, Bên mua, Cơ chế giá, Sản lượng hợp đồng, Chi phí chuyển ngang, Phần chịu giá thị trường, Thời hạn-rủi ro; tóm tắt FIT, Chuyển tiếp (QĐ 21/QĐ-BCT), LNG-khí (NĐ 100/2025), Thị trường (TT 29/2026); mục "Đang được xem xét, chưa áp dụng" (173 nhà máy đàm phán; nâng Qc LNG 65% lên 75%, 15 năm) | Mở/đóng | Như trên |
| 2.3.f | Văn bản | Danh sách 4 văn bản | Rà soát FIT (dự thảo), giá chuyển tiếp, Qc tối thiểu 65% LNG (NĐ 100/2025), dự thảo Qc 75% | Liên kết nguồn | Như trên |

#### 2.7.5 Module 2.4 "DPPA thực chất là gì: bán điện trực tiếp hay một hợp đồng tài chính?"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 2.4.a | Sơ đồ cơ chế DPPA | Sơ đồ động 2 mô hình | A. Qua đường dây riêng (PPA, điện truyền trực tiếp, bên mua ≥20.000 kWh/tháng, không trả phí truyền tải quốc gia); B. Qua lưới điện quốc gia (hợp đồng kỳ hạn CfD, bán giao ngay theo FMP, bên bán gió-mặt trời-sinh khối ≥10 MW, bên mua ≥200.000 kWh/tháng, rủi ro lệch sản lượng và tín dụng) | Bộ chọn lớp: Tất cả / Dòng điện / Dòng tiền / Hợp đồng | LuatVietnam (NĐ 57/2025), Tạp chí Công Thương (NĐ 243/2026); kiểm 23/11/2026 |
| 2.4.b | Mô phỏng thanh toán CfD | Mô phỏng + 2 cột | Số giả định, không phải dữ liệu giao dịch: giá hợp đồng, giá thị trường, sản lượng trong hợp đồng; kết quả chênh lệch giá, giá trị thanh toán, hướng thanh toán, doanh thu từ thị trường và sau điều chỉnh CfD (tỷ đồng) | Số mặc định cố định (không nhập) | Giả định minh họa của trang |
| 2.4.c | Tab "Cơ chế DPPA" / "Chính sách liên quan · Điện mặt trời mái nhà (không thuộc DPPA)" | 2 tab nội dung | Chuyển giữa giải thích cơ chế DPPA và chính sách mái nhà (bán dư tối đa 50%, trước 20%) | Bấm chuyển tab | Như trên |
| 2.4.d | Dải doanh nghiệp | Thẻ + chip | Kênh "Doanh thu", "Rủi ro đối tác"; GEG (Đức Huệ 2, DPPA từ 01/06/2026), REE, HDG, TTA | Không | Như trên |
| 2.4.e | Giải thích & căn cứ | Khối gấp + 2 bảng | Bảng "PPA truyền thống so với DPPA" (Khía cạnh, PPA với EVN/EPTC, DPPA qua lưới quốc gia; 5 dòng); bảng "Thay đổi theo văn bản" (Nội dung, Trước, Sau, Văn bản; 3 dòng); khối Văn bản/Bên bán/Bên mua/Mái nhà | Mở/đóng | Như trên |
| 2.4.f | Văn bản | Danh sách 3 văn bản | DPPA (NĐ 57/2025), mở rộng DPPA và mái nhà (NĐ 243/2026), TT 29/2026 | Liên kết nguồn | Như trên |

**Luồng dữ liệu riêng (07 Chính sách)**
- Nội dung quy hoạch (module 1.1) từ file `data/power-plan8.js` và `data/power-plan8-tables.json` (cùng thư mục `data/power-plan8/`), dựng bởi `Dien/app/power-plan8.js`; nguồn là hồ sơ Thuyết minh chung ĐC QHĐ VIII dự thảo lần 4 do người dùng nạp (đọc từ PDF, trích từng bảng/hình theo chương), cập nhật tay theo từng bản thảo mới; "Dữ liệu hồ sơ" ghi rõ các chỗ chưa đọc được.
- Module 2.1 đến 2.4 từ `data/power-policy.js` (và `power-policy.json`), dựng bởi `Dien/app/power-policy.js`; số liệu và văn bản do biên tập tay từ báo chí/công báo, mỗi module ghi ngày "kiểm" (23/11/2026).
- FMP bình quân 9T/2026 trong 2.1 là số trang tự tính (ghi chú "danh mục PGV, tự tính").

**Ghi chú quan sát (07)**
- Module 1.1 là bản thảo lần 4, đánh dấu "Dự thảo · số liệu chưa phê duyệt"; một số bảng/hình có thông báo "chưa đọc được" trong nhãn "Dữ liệu hồ sơ".
- Nhãn con "Nguồn điện" có nhiều bảng "Bảng số (N chuỗi)" chỉ liệt kê tên chỉ tiêu; danh sách chỉ tiêu rất dài (đến 243 chuỗi). Nhãn con "Tổng quan" và "Dự án" không có dòng nguồn riêng cho từng khối; nhãn "Dự án" và "Lưới điện" hiển thị một số dòng đầu, phần còn lại sau nút "Xem thêm".
- Mô phỏng CfD ở 2.4 dùng số giả định, trang ghi rõ không phải dữ liệu giao dịch.
- Module 2.1 không có chart canvas (chỉ sơ đồ và bảng); 2.3 và 2.4 không có chart canvas; chỉ 2.2 có chart.
- Trong dải doanh nghiệp của 2.2, nêu rõ không doanh nghiệp nào được xếp trực tiếp.

#### 2.8 Sub-tab "08 Trúng thầu"

**Mạch nội dung:** Sub-tab hiển thị kết quả trúng thầu của hai mã ngành Điện (PC1, TV2) từ Finsuccess Data Center, bộ trình hiển thị dùng chung với trang Dau-thau/. Đi từ khung phiên bản/độ phủ dữ liệu, KPI tổng ngành, chart theo năm từng mã, bảng so sánh giữa hai mã, tập trung khách hàng, pipeline gói thầu chưa có kết quả, rồi danh sách gói thầu chi tiết theo doanh nghiệp. Trang nhấn mạnh dữ liệu là mẫu thu thập, chưa phải toàn bộ kết quả trúng thầu.

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 8.0 | Tiêu đề "Trúng thầu" + khung phiên bản | Thẻ thông tin | Phiên bản dữ liệu (mã phiên bản), Dữ liệu đến (ngày), Xuất bản (ngày giờ UTC), Lớp nguồn (B · tra cứu e-GP thủ công; C · công bố thông tin, BCTN, báo chí); cảnh báo "Số liệu là mẫu đã thu thập ... chưa phải toàn bộ kết quả trúng thầu"; dòng độ phủ ngành Điện (độ phủ giá trị %, độ phủ phân bổ %, số KQ có ngày cụ thể / chỉ biết năm / chưa rõ năm, số KQ có mã e-GP); dòng "Nguồn tự động e-GP chưa bật" | Không | Finsuccess Data Center (coverage.json, sectors/Dien.json); cập nhật theo công bố, không cố định; ghi "Nguồn · Dữ liệu đến · Phiên bản" dưới khối |
| 8.1 | 3 KPI tổng ngành | Thẻ KPI | SỐ KQ (mọi năm), kèm số có giá trị và mã tham gia (PC1, TV2); GIÁ TRỊ GÓI CÓ THAM GIA (tỷ đồng, độ phủ %); GIÁ TRỊ PHÂN BỔ (tỷ đồng, độ phủ %) | Không | Finsuccess Data Center (sectors/Dien.json), lớp B, C; số tổng ngành |
| 8.2 | Theo năm · "PC1 · Giá trị gói có tham gia và giá trị phân bổ" | Cột nhóm 2 chuỗi (theo năm trúng thầu) | Tỷ đồng theo năm 2023-2026; ghi chú 2026 chưa trọn năm, KQ chưa rõ năm không vào chart | Chọn "SỐ KỲ": 1 / 3 / Tất cả (4 năm); nút bật/tắt chuỗi "Giá trị gói có tham gia" / "Giá trị phân bổ"; Phóng to, Ghép, Chia sẻ ảnh, Bảng, Tùy chỉnh | Finsuccess Data Center (companies/PC1.json); giá trị gói có tham gia khác doanh thu |
| 8.3 | Theo năm · "TV2 · Giá trị gói có tham gia và giá trị phân bổ" | Cột nhóm 2 chuỗi | Như 8.2 cho TV2, theo năm trúng thầu | SỐ KỲ: 1 / Tất cả (3 năm); nút chuỗi; Phóng to, Ghép, Chia sẻ ảnh, Bảng, Tùy chỉnh | Finsuccess Data Center (companies/TV2.json) |
| 8.4 | So sánh · "Điện · Tóm tắt theo mã" | Bảng 2 dòng (PC1, TV2) | Cột: Mã, Số KQ, Có giá trị, Tổng tham gia, Tổng phân bổ, Độ phủ phân bổ, Chiết khấu TB, Top-1 khách hàng, Tỷ lệ thắng; dòng ghi chú về mẫu (chỉ có hồ sơ dự thầu từ báo chí, không có mã e-GP, lệch mẫu, tỷ lệ thắng "—" không tính); nhãn "mẫu nhỏ" cho TV2 | Ô chọn "Kỳ": Mọi năm (kể cả chưa rõ năm) / 2023 / 2024 / 2025 / 2026 | Finsuccess Data Center (peers/Dien.json); đếm và tổng chỉ gồm KQ trong mẫu kỳ chọn |
| 8.5 | Khách hàng · "PC1 · Tập trung khách hàng (mọi năm)" | 3 KPI + danh sách thanh ngang | TOP-1, TOP-3, HHI; danh sách bên mời thầu (EVN, các Ban quản lý dự án công trình điện miền Nam/Trung/Bắc, Ban quản lý lưới điện TP.HCM...) với tỷ trọng %, giá trị gói (tỷ đồng), số KQ; tỷ trọng theo giá trị gói có tham gia | Không | Finsuccess Data Center (companies/PC1.json) |
| 8.6 | Khách hàng · "TV2 · Tập trung khách hàng (mọi năm)" | 3 KPI + danh sách thanh ngang | Như 8.5 cho TV2 (3 bên mời thầu); gắn cảnh báo "mẫu nhỏ: dưới 5 gói có giá trị" | Không | Finsuccess Data Center (companies/TV2.json) |
| 8.7 | Pipeline · "Điện · Gói thầu chưa có kết quả" | Bảng (4 dòng) | Cột: Mã, Gói thầu, Bên mời thầu, Mở thầu, Giá dự thầu, Giá gói / dự toán, Kết quả (Chờ / chưa rõ), Nguồn (liên kết báo); đơn vị tỷ đồng; không dự báo giá trị | Không | Finsuccess Data Center (pipeline.json); nguồn từng dòng là bài báo (baodauthau.vn, viettimes.vn) |
| 8.8 | Doanh nghiệp · "Danh sách gói thầu theo doanh nghiệp" | Thẻ KPI + bảng chi tiết | Bộ chọn Mã (PC1 · Điện, TV2 · Điện) và Năm (2023, 2024, 2025, 2026, Chưa rõ năm); KPI: SỐ KQ, NGÀY CỤ THỂ / CHỈ NĂM / CHƯA RÕ NĂM, CÓ MÃ E-GP, TỔNG THAM GIA (MỌI NĂM), TỶ LỆ THẮNG; bảng cột: Gói thầu, Bên mời thầu, Vai trò (Độc lập / Liên danh · chưa rõ vai trò), Giá trúng (cả gói) kèm % giảm so dự toán/giá gói, Phân bổ, Ngày · căn cứ ("chỉ biết năm"...), Khóa ("Khóa tạm"), Nguồn (link bài gốc); ghi chú "Giá trúng là giá cả gói (liên danh tính cả gói); phân bổ chỉ gồm phần có bằng chứng"; nhãn "cần rà soát" ở một số gói | Chọn Mã, chọn Năm; liên kết từng dòng | Finsuccess Data Center (packages/PC1/<năm>.json); lớp nguồn B, C |

**Luồng dữ liệu riêng (08 Trúng thầu)**
- Nguồn: app local "Finsuccess Data Center" (đấu thầu) xuất bản vào `data/procurement/` (file `manifest.json` liệt kê từng file, mã băm và phiên bản; thư mục `versions/<phiên bản>/` chứa `companies/<mã>.json`, `packages/<mã>/<năm>.json`, `peers/Dien.json`, `sectors/Dien.json`, `pipeline.json`, `coverage.json`). Phiên bản hiện tại 2026-12-09T0519Z-690ea2; dữ liệu đến 09/12/2026; có 2 phiên bản lưu.
- `data/procurement/loader.js` chỉ tải dữ liệu khi mở sub-tab; hiển thị bằng `Dau-thau/app/procurement.js` và `procurement.css` dùng chung với trang Dau-thau/.
- Lớp nguồn: B (tra cứu e-GP thủ công), C (công bố thông tin, BCTN, báo chí). Nguồn tự động e-GP chưa bật; tần suất "theo công bố, không cố định".
- Chỉ tiêu dẫn xuất (đọc từ nhãn trên trang): Giá trị phân bổ chỉ gồm phần có bằng chứng; độ phủ = tỷ lệ KQ có giá trị/có phân bổ; Top-1/Top-3 = tỷ trọng bên mời thầu lớn nhất theo giá trị gói có tham gia; HHI tính trên cùng tỷ trọng; chiết khấu TB = % giảm so dự toán/giá gói (công thức chi tiết chưa xác định).

**Ghi chú quan sát (08)**
- Mẫu nhỏ: TV2 chỉ có 9 KQ (4 có giá trị), tổng phân bổ "—", độ phủ phân bổ 0%; "Tỷ lệ thắng" của cả hai mã hiển thị "—" vì dữ liệu chủ yếu là hồ sơ dự thầu từ báo chí.
- PC1: phần lớn KQ chỉ biết năm hoặc chưa rõ năm (10 KQ chưa rõ năm không vào chart theo năm); chỉ 6 KQ có mã e-GP.
- Pipeline có 4 gói, một số mở thầu từ 2023 đến 2024 vẫn ghi "Chờ / chưa rõ".
- Cột "Khóa" mọi dòng đang hiển thị "Khóa tạm" ở năm 2025 của PC1.
- Sub-tab không có bản đồ; chỉ có chart cột theo năm, danh sách tỷ trọng và bảng.

### 3. Luồng dữ liệu (tổng của trang Điện)
- **Chạy chung:** job cập nhật dữ liệu trên GitLab CI (`.gitlab-ci.yml`; trước đây GitHub Actions `refresh-data.yml`) chạy 2 lần/ngày (07:30 và 15:30 giờ Việt Nam; lượt 15:30 chạy thêm bộ so sánh doanh nghiệp) gọi `scripts/refresh_release.py` (→ `update_daily.py`) rồi các script công khai (`build_sector_public.py`, `fetch_power_financials.py` + `build_power_financials.py`, `fetch_public_fs.py` + `build_company_quarterly.py`, `fetch_power_cycle_market.py`, `build_power_cycle.py`, `run_power_cycle_research.py`…), commit và phát hành (`prepare_release.py`). Lịch từng mục khai trong `updates/registry.json` (khóa `power.*`) theo 4 tầng: A = script tự động, C = nhập tay/routine theo lịch, D = văn bản AI, static = tĩnh.
- **Bản tin vận hành ngày EVN (tự động, tầng A, hằng ngày):** `scripts/power_feeds.py` (`load_vn_power_daily`) đọc "Thông tin vận hành HTĐ Quốc gia" của EVN (đăng khoảng 10:20–11:00 ngày D+1) vào `data/daily-data.js` (`SECTOR_DAILY.sources.vn_power_daily`, từ 28–30/05/2023). Bản ghi sai số tổng thành phần, trùng số, lệch ngày bị loại (không lấp). Nuôi: dải chạy giá, 0.1, 0.2 (sản lượng/tỷ trọng), 0.3, và nhiều tab khác. Chỉ tiêu dẫn xuất: tỷ trọng nguồn = sản lượng nguồn ÷ sản lượng hệ thống; so cùng kỳ chỉ cộng các ngày có bản tin đủ cơ cấu nguồn ở cả hai năm; bình quân ngày theo tháng; hệ số công suất ước = sản lượng ÷ (công suất đặt EVN cuối 2025 × giờ).
- **Giá nhiên liệu và khí hậu (tự động, tầng A):** World Bank Pink Sheet (than Úc, LNG Nhật, khí; ngày 1–10 và thứ Hai), ICE Newcastle và JKM (thứ Ba–Bảy, một hợp đồng, không ghép), EIA Henry Hub, Brent futures, NOAA CPC ONI (ngày 1–10 và thứ Hai) và Niño 3.4 (thứ Hai–Tư). Cùng nằm trong `data/daily-data.js`.
- **Hồ thủy điện EVN:** EVN chặn IP nước ngoài và GitHub, nên chụp mực nước 00h bằng máy ở Việt Nam (launchd 06:40 và 18:40, `scripts/hydro_capture_run.sh` → `fetch_hydro_reservoirs.py` + `update_hydro_reservoirs.py`) ghi `data/raw/evn-reservoirs/<ngày>.json` và `data/hydro-reservoirs.js` (nền lịch sử 2020 – 08/2026 từ `data/hydro-reservoirs-seed*.json`). "Nước về so TB 5 năm" tính trung vị các hồ, cùng ngày lịch năm trước, ngưỡng ≥80% ngày, ≥3 năm nền, ≥10 hồ. Cùng lượt chạy lấy FDI (Cục Đầu tư nước ngoài) và giá Sở Xây dựng Hà Nội.
- **Số nhập tay có nguồn (tầng C):** FMP bình quân tháng từ bản tin IR PGV, CAN bình quân năm (tài liệu kế hoạch vận hành thị trường điện; ngày 15–25 hằng tháng); giá bán lẻ EVN (ngày 01 hằng tháng); công suất nguồn cuối 2025; khung giá phát điện, FIT; văn bản chính sách (`data/power-policy.json` → `build_power_policy.py` → `data/power-policy.js`, thứ Hai hằng tuần); Quy hoạch điện VIII (`data/power-plan8*`, `build_power_plan8.py`); nội dung định tính của tab Tổng quan (`data/power-overview.json` → `build_power_overview.py` → `data/power-overview.js`; thứ Hai 08:30); bản đồ nhà máy (`data/power/plants/*` → `build_power_plants.py` → `data/power-plants.json/.js`, ảnh chụp OSM đã lưu kèm repo); tin tức (`data/power/news.json`, `update_power_news.py`).
- **Header ngành:** `compact-layout.js` tính từ `data/company-valuation.js` (giá, P/E, P/B, vốn hóa theo phiên, qua API VNDirect do WiData cung cấp; hằng ngày) trên danh sách doanh nghiệp điện trong `data/power-financials.js`; P/E, P/B trung vị lấy mã có giá trị dương; "5 năm" là trung vị các trung vị 5 năm từng mã. Nhãn "VNDirect" được `source-label.js` đổi thành "WiData".
- **Wi:** từ 26/10/2026 được dùng lại WiMCP/WiData/Wifeed cho mọi dashboard; trong phần Tổng quan, tỷ giá tháng ưu tiên tỷ giá trung tâm NHNN rồi WiData (`data/pharma-public-data.js`, `data/pharma-wi-data.js`). Thống kê điện sản xuất của Cục Thống kê qua WiData (`data/raw/wi/gso-power-output.json`) dùng cho tab Chu kỳ ngành.
- **Dựng trang:** `Dien/index.html` (`data-sector="power"`) nạp các module `Dien/app/*.js`; tab Tổng quan dựng bởi `power-overview.js` + `power-overview-visual.js` (bản đồ ngành, chuỗi giá trị theo công nghệ) + `power-plant-map.js` (0.4); khung tab bởi `research-layout.js`, thanh Số kỳ bởi `compact-layout.js`, khối Đánh giá ngành bởi `sector-assessment.js`, dải giá bởi `sector-ticker.js`.

### 4. Ghi chú quan sát
- Tên tab lớn trong HTML tĩnh khác tên hiển thị; người xem thấy 6 tab lớn, gồm "Chu kỳ ngành" và "Nhật ký chuyên viên" nằm ngoài phần việc này.
- Khối "Bản tin dữ liệu" (4 thẻ) và dòng tiêu đề chữ "Tổng quan ngành điện" bị ẩn khi chạy; người xem không thấy.
- "Đánh giá ngành" ở Triển vọng đang trống: nhãn "MINH HỌA", "Chưa chấm điểm", "Chưa có luận điểm cho kỳ này", không có Catalyst.
- Triển vọng đánh số 3.1, 3.2 và Bản đồ ngành 0.1–0.4 (số mục 1.x, 2.x không còn trong Tổng quan doanh nghiệp niêm yết sang tab Tài chính ngành).
- Mục 0.1 giữ tỷ trọng "khí, dầu & LNG" gộp (EVN không tách LNG); trong 0.2 hai nhóm Khí nội và LNG cùng hiện 8,3% gộp.
- Mục 0.2 Gió/Mặt trời: khâu 01–03 chỉ hiện ô tỷ trọng và chart sản lượng; không có chart công suất riêng cho Mặt trời; không có dữ liệu tốc độ gió, bức xạ, cắt giảm công suất thực phát ở khâu Nguồn đầu vào/Huy động.
- Thủy điện khâu 02 chỉ tính nhà máy ≥10 MW trong danh sách (236 nhà máy), thấp hơn công suất đặt EVN.
- Mục 0.4: ô "Quy hoạch" hiện "ẩn" khi chưa chọn trạng thái Quy hoạch; 30 nhà máy chưa có tọa độ không hiện chấm; tổng bản đồ thấp hơn công suất đặt toàn hệ thống.
- Công suất đặt cuối 2025 trong 0.3 là số EVN ước (87.600 MW), phần "khí, dầu & khác" là số còn lại, ghi chú rõ ở phần phương pháp.
- Quy hoạch điện VIII: công suất thực tế cuối 2025 chỉ có cho thủy điện và nhiệt điện than; gió ngoài khơi và điện hạt nhân là mốc 2030–2035; bản điều chỉnh rút gọn theo NQ 253 chưa phê duyệt.
- Lịch "Sắp tới" có nhiều mục "Chưa có ngày" (kế hoạch thị trường điện 2027, đàm phán FIT 173 nhà máy, khung giá gió ngoài khơi, pin lưu trữ, sinh khối, điện rác, thủy điện tích năng).
- Bộ chọn "Số kỳ" nằm ở hàng sub-tab của Tổng quan nhưng chỉ tác động tới chart có ô chọn số kỳ (hầu hết chart 0.2 là chart theo tháng).
