# Cách tổ chức thông tin tab "Tổng quan ngành" và "Bức tranh ngành"

**Dashboard ngành FinSuccess (FISC Terminal) · 16 ngành · trạng thái ngày 14/12/2026**

Tài liệu trình duyệt. Nội dung mô tả đúng những gì người xem đang thấy trên trang hiện tại: mỗi tab có gì, theo thứ tự nào, mỗi chart nói về chỉ tiêu gì và lấy dữ liệu ở đâu. Tài liệu không đề xuất thay đổi. Các điểm cần quyết nằm ở mục C.

- **Phạm vi:** 16 trang ngành theo thanh điều hướng:
  - Vận tải (Cảng & kho bãi, Vận tải biển, Hàng không).
  - Nông nghiệp, Cao su, Dệt may.
  - Thủy sản (Cá tra, Tôm).
  - Hóa chất (Phân bón, Hóa chất).
  - Thực phẩm & đồ uống (Đường, Sữa, Bia).
  - Chăn nuôi, Dược & y tế, Viễn thông.
- **Cách lập:** mở từng trang thật trên trình duyệt (bản đang chạy trên nhánh chính), bấm qua mọi tab và sub-tab, ghi lại tiêu đề, loại chart, chỉ tiêu, bộ lọc và dòng nguồn. Sau đó đối chiếu với code và file dữ liệu để bổ sung tần suất và cách tính. Ô nào ghi "(chưa xác định)" là chưa kiểm chứng được.

---

## A. Khung chung của mọi trang ngành

### A1. Khung trang
| Thành phần | Nội dung |
|---|---|
| Thanh điều hướng trái | Danh sách ngành theo nhóm (như ảnh chụp). Có ô tìm ngành. |
| Dải đầu trang | Tên ngành; Số mã niêm yết, Vốn hóa ngành, P/E và P/B trung vị (kèm trung bình 5 năm); dòng nguồn và ngày cập nhật. Phía dưới là dải chạy giá hàng hóa liên quan (một số ngành không có, xem từng ngành). |
| Thanh tab lớn (giống nhau ở 16 ngành) | **Tổng quan ngành** · **Bức tranh ngành** · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên |

Tài liệu này chỉ mô tả hai tab đầu.

### A2. Tab "Tổng quan ngành": trả lời "ngành này kiếm tiền thế nào và đang nghiêng về đâu"
Luôn có 2 sub-tab:

| Sub-tab | Vai trò | Nội dung điển hình |
|---|---|---|
| **00 Bản đồ ngành** | Hiểu cấu trúc ngành trong 1 màn hình | Sơ đồ chuỗi giá trị (đầu vào → sản xuất → phân phối → thị trường) và vị trí các doanh nghiệp niêm yết. Bấm vào mã thì hiện chi tiết. Kèm hàng "biến số kinh tế chi phối từng mắt xích" và 1–4 chart cơ cấu (thị trường, giá thành, công suất, bản đồ). |
| **01 Triển vọng** | Ngành đang ở đâu, cần theo dõi gì | Khối **Đánh giá ngành · Luận điểm chính** (thang Tích cực / Trung lập / Tiêu cực) và nhóm **"Ba biến" / chart theo dõi**: 2–3 chỉ tiêu dẫn dắt lợi nhuận, mỗi chỉ tiêu một chart. |

### A3. Tab "Bức tranh ngành": bằng chứng dữ liệu, đi từ ngoài vào trong
- **Số sub-tab:** từ 3 đến 8 sub-tab tùy ngành.
- **Mạch chung các sub-tab đi theo:** **Toàn ngành / thị trường thế giới → từng khâu hoặc phân khúc (cung, cầu, giá, chi phí) → thị trường tiêu thụ và doanh nghiệp → Chính sách.** Sub-tab Chính sách luôn đứng cuối, chia thành các nhóm như thuế, phòng vệ thương mại, pháp lý.
- **Bố cục trong mỗi sub-tab:**
  - Dòng "Dữ liệu mới nhất".
  - Bộ chọn **Số kỳ** (3 · 5 · 8 · 10 · Tất cả).
  - Các mục đánh số (1.1, 1.2…). Mỗi mục đặt **dưới một câu hỏi đầu tư bằng tiếng Việt**, ví dụ "Giá cá nguyên liệu có tăng nhanh hơn giá bán?".
- **Mỗi chart có:**
  - Tiêu đề kèm đơn vị.
  - Dòng **Nguồn** ghi kỳ dữ liệu.
  - Ô ⓘ giải thích cách tính.
  - Các nút **Phóng to · Ghép · Chia sẻ ảnh**.
  - Có khi kèm nút chuyển chỉ tiêu, ví dụ Kim ngạch / Sản lượng / Đơn giá.
- **Chart dùng lại ở chỗ khác:** chart xuất hiện ở hai nơi được ghi rõ "Cùng số với …".

### A4. Nguồn dữ liệu chính (chung)
- **Số liệu tổng hợp:** WiData (Wi): giá hàng hóa, xuất nhập khẩu, vĩ mô, báo cáo tài chính doanh nghiệp.
- **Số liệu chính thức:** Cục Thống kê (NSO/GSO), Hải quan, các Bộ (Công Thương, Nông nghiệp & Môi trường, KH&CN, Y tế…), hiệp hội ngành (VASEP, VITAS, VFA, Hiệp hội Cao su…).
- **Nguồn quốc tế:** USDA, NOAA, World Bank, IMF, FRED, EIA, Comtrade, Eurostat, các sàn giao dịch.
- **Báo cáo doanh nghiệp:** BCTC, báo cáo thường niên, bản tin nhà đầu tư; báo cáo công ty chứng khoán chỉ dùng làm dữ kiện.
- **Tần suất cập nhật:** phần lớn theo tháng hoặc quý. Giá hàng hóa theo ngày hoặc tuần. Sơ đồ bản đồ ngành là nội dung tĩnh, chỉ sửa khi có yêu cầu.

---

## B. Tổng hợp nhanh 16 ngành

| Nhóm | Ngành | Tổng quan: 00 Bản đồ · 01 Triển vọng | Bức tranh ngành: các sub-tab | Số mục/chart ở Bức tranh (ước) |
|---|---|---|---|---|
| Vận tải | Cảng & kho bãi | 3 sơ đồ + 5 mục cụm cảng · 2 mục | Toàn ngành · Giá bốc xếp & cạnh tranh · Cước & vận tải biển · Kho bãi & hàng không · Dự án cảng mới · Chính sách | ~30 |
| Vận tải | Vận tải biển | 4 mục · 2 mục | Toàn ngành · Tàu dầu thô · Tàu sản phẩm & hóa chất · Hàng rời · Container · Chi phí & giá tàu · Tuyến & địa chính trị · Chính sách | ~36 |
| Vận tải | Hàng không | 2 mục · Ba biến | Nhu cầu vận tải · Cung ghế, đội bay & cạnh tranh · Nhiên liệu & tỷ giá · Sân bay, công suất & capex ACV · Hàng hóa & dịch vụ sân bay · Chính sách | ~31 |
| Nông nghiệp | Nông nghiệp | 3 mục · 4 khối | Toàn ngành · Sản xuất & vùng · Giá & đầu vào · Xuất nhập khẩu · Cung cầu & mùa vụ · Chăn nuôi, lâm nghiệp · Chính sách | ~33 |
| Nguyên liệu | Cao su | 5 mục (có bản đồ) · 2 khối | Giá cao su · Xuất khẩu Việt Nam · Cầu Trung Quốc · Cung & tồn kho · Chính sách | ~21 |
| Tiêu dùng | Dệt may | 4 mục · 2 khối | Toàn ngành · Sợi & xơ · Dệt nhuộm – May · Thị trường & nhãn hàng · Chính sách | ~26 |
| Thủy sản | Cá tra | 3 chart · 3 chart | Thị trường thế giới · Xuất khẩu Việt Nam · Thị trường xuất khẩu · Chuỗi cá tra · Chính sách | ~39 |
| Thủy sản | Tôm | 4 khối (không có chart số) | Thị trường thế giới · Thị trường Việt Nam · Sản lượng doanh nghiệp · Chính sách | ~27 |
| Hóa chất | Phân bón | 3 mục · 3 khối | Toàn ngành · Phân đạm (urê) · Nguồn khí · Phân lân & DAP · NPK & kali | ~36 |
| Hóa chất | Hóa chất (Xút – clo – phospho) | 1 sơ đồ · 3 khối | P4 – Phospho · Xút (NaOH) · Clo & sản phẩm gốc clo · Chính sách | ~20 |
| Thực phẩm & đồ uống | Đường | 2 khối · 4 khối | Toàn ngành · Thị trường thế giới · Việt Nam · Chính sách | ~38 |
| Thực phẩm & đồ uống | Sữa | 1 sơ đồ lớn · 4 khối | Toàn ngành: sản lượng & sức mua · Nguồn sữa nguyên liệu · Giá đầu vào → biên · Thị trường & tiêu dùng · Chính sách & thuế | ~40 |
| Thực phẩm & đồ uống | Bia | 3 khối · 4 khối | Toàn ngành · Đầu vào · Kênh tiêu thụ · Thị trường · Thị phần · Doanh nghiệp · Chính sách | ~38 |
| Nông nghiệp | Chăn nuôi | 5 khối (sơ đồ chuỗi, ma trận doanh nghiệp, 3 mô hình kinh doanh) | Thức ăn chăn nuôi · Chăn nuôi heo · Chính sách | ~22 |
| Y tế | Dược & y tế | 4 khối · 7 khối | Toàn ngành · Sản xuất dược · Kênh bệnh viện & đấu thầu · Nhà thuốc & dịch vụ y tế · An sinh xã hội · Chính sách | ~47 |
| Công nghệ | Viễn thông | 2 mục · 2 khối | Toàn thị trường · Di động & 5G · Internet cố định · TowerCo & hạ tầng · Chính sách | ~26 |

Tổng cộng khoảng 510 mục/chart ở tab Bức tranh ngành của 16 ngành.

---

## C. Điểm cần lưu ý khi duyệt

1. **Khối "Đánh giá ngành · Luận điểm chính" của cả 16 ngành đang trống.** Khối hiển thị nhãn "MINH HỌA", "Chưa chấm điểm", "Chưa có luận điểm cho kỳ này". Cần quyết ai chấm điểm, theo tiêu chí nào, và kỳ cập nhật.
2. **Thẻ "Ba biến" ở Triển vọng chưa đọc được số** ("Chưa đọc được số mới nhất trên trang"): Phân bón và Hóa chất mỗi trang 2/3 thẻ, Cao su 2/3 thẻ.
3. **Mục chỉ có tiêu đề, chưa có chart:**
   - Cảng: "Kho hàng không, kho bãi".
   - Vận tải biển: "Giá thuê tàu container (HARPEX)" và "Qua Suez hay đi vòng Mũi Hảo Vọng".
4. **Dữ liệu cũ hơn phần còn lại của trang:**
   - Cao su: nhập khẩu Trung Quốc chỉ đến T12/2024, do độ trễ của Comtrade.
   - Bia: malt và xuất nhập khẩu bia chỉ đến 2023.
   - Cá tra: thị phần doanh nghiệp xuất khẩu chỉ đến 10T/2024.
   - Chăn nuôi: thịt heo nhập khẩu chỉ đến 8T/2026.
   - Tôm: sơ đồ chuỗi ghi số xuất khẩu năm 2023.
   - Dệt may: phân tích AI ngày 08/10/2026.
5. **Chart còn ghi "Chưa có nguồn thay thế Wi — đang tìm nguồn công khai"** (nhập khẩu sữa ở Sữa 2.3–2.4; cơ cấu chi phí và chart cầu nối ở Bia). Từ 26/10/2026 dữ liệu Wi đã được phép dùng lại, nên các chart này có thể nạp lại từ Wi.
6. **Nội dung lặp hoặc lệch:**
   - Một số chart xuất hiện ở hai sub-tab, có ghi "Cùng số với …". Gặp ở Đường, Cảng, Vận tải biển, Hàng không, Tôm.
   - Sơ đồ bản đồ ngành Cá tra có đoạn chữ về tôm.
   - Dệt may: mục 0.3 có 12 doanh nghiệp, trong khi dải đầu trang ghi 8 mã.
   - Sữa và Bia dùng chung một dải giá hàng hóa.
7. **Đánh số mục không liên tục:**
   - Phân bón không có 2.5.
   - Hóa chất bắt đầu từ 1.7 và 2.6.
   - Cá tra, sub-tab Chính sách: 5.1, 5.4, 5.7…
8. **Khác khung chung:**
   - Tab Tổng quan của Hàng không không có bộ chọn Số kỳ.
   - Viễn thông không có dải Số mã / Vốn hóa / P/E.
   - Sub-tab Chính sách không có KPI và bộ chọn Số kỳ.
9. **Dữ liệu chưa xác minh:** số liệu cảng vụ hàng hải (Cảng & kho bãi) do người dùng cung cấp ngày 07/12/2026, chưa xác minh chỉ tiêu và đơn vị.

---

## D. Chi tiết từng ngành

Mỗi ngành gồm bốn phần:
1. Tab Tổng quan ngành, bảng từng mục theo thứ tự xuất hiện.
2. Tab Bức tranh ngành, bảng từng sub-tab.
3. Luồng dữ liệu.
4. Ghi chú quan sát.

Cột "#" là số mục hiển thị trên trang.

**Mục lục chi tiết:**

1. D1. Cảng & kho bãi
2. D2. Vận tải biển
3. D3. Hàng không
4. D4. Nông nghiệp
5. D5. Cao su
6. D6. Dệt may
7. D7. Cá tra
8. D8. Tôm
9. D9. Phân bón
10. D10. Hóa chất
11. D11. Đường
12. D12. Sữa
13. D13. Bia
14. D14. Chăn nuôi
15. D15. Dược & y tế
16. D16. Viễn thông

---

## D1. Cảng & kho bãi

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Số mã niêm yết (12 mã) · Vốn hóa ngành · P/E trung vị (kèm mức trung vị 5 năm) · P/B trung vị (kèm mức trung vị 5 năm) · dòng "Nguồn: WiData · <ngày>".

Quy ước chung của các màn hình dưới đây (không lặp lại ở từng dòng): mỗi chart dạng Chart.js có thanh công cụ "Phóng to · Ghép · Chia sẻ ảnh", nút "Bảng" (xem số liệu dạng bảng), "Tùy chỉnh", biểu tượng ⓘ (ghi chú nguồn/lưu ý dữ liệu), chú giải bấm để ẩn/hiện chuỗi và bộ chọn kỳ (Tháng/Quý/Kỳ + số kỳ 1/3/5/8/10/Tất cả). Chart có dòng "Nguồn: …" ở chân. Mỗi sub-tab Bức tranh ngành mở đầu bằng dòng "Dữ liệu mới nhất: …", bộ chọn "Số kỳ 3 · 5 · 8 · 10 · Tất cả" và dải thẻ KPI nhỏ (bấm được); các mục được gắn nhãn vị trí chuỗi giá trị ĐẦU VÀO / SẢN XUẤT / ĐẦU RA và đánh số x.y.

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Trả lời "hàng hóa đi qua ngành cảng biển như thế nào và ai đứng ở mắt xích nào". Đi từ sơ đồ chuỗi giá trị logistics hàng hải và mạng tuyến, sang bản đồ sơ đồ từng cụm cảng (ai sở hữu, công suất, sản lượng, cạnh tranh), rồi sang sub-tab Triển vọng (đánh giá ngành, vị trí trong chu kỳ, cung – cầu công suất hai cụm chính).
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | "Hàng hóa đi qua ngành cảng biển như thế nào?" | Tiêu đề mục | Câu hỏi dẫn cho ba sơ đồ phía dưới | — | — |
| 01 | Chuỗi giá trị logistics hàng hải | Sơ đồ 5 bước | Nguồn hàng → Logistics nội địa → Cảng biển → Vận tải biển → Thị trường đích; dải "Doanh nghiệp niêm yết" gắn mã vào mắt xích (STG, GMD, CDN, HAH, TCL, PHP, SGP, VSC, DVP, PDN) | Nút "Xuất khẩu / Nhập khẩu" đổi chiều dòng hàng | Nội dung tĩnh (không ghi nguồn trên trang) |
| 02 | Mạng lưới cảng biển và tuyến vận chuyển | Sơ đồ tuyến | 3 tuyến: trực tiếp (cảng nước sâu Lạch Huyện, Cái Mép → tàu mẹ), qua cảng trung chuyển (Singapore, Port Klang, HK), nội Á/nội địa (sà lan) | — | Nội dung tĩnh |
| 03 | Quy trình vận hành tại cảng container | Sơ đồ 5 bước + thẻ chữ | Cổng cảng → bãi container → vận chuyển nội bộ → cầu bến → xếp dỡ; "Nhóm dịch vụ thu phí"; "Đơn vị đặc trưng" (TEU, TEU/năm, USD/container, DWT, m) | — | Nội dung tĩnh |
| 01 (cụm) | "Cụm cảng" – 1.1 "Cảng nằm ở đâu trên luồng, ai sở hữu, cạnh tranh với ai?" | Sơ đồ SVG + canvas + 4 ô KPI | Năm cụm: Hải Phòng · Cái Mép – Thị Vải · TP.HCM – Đồng Nai · Hiệp Phước – Long An · Miền Trung. KPI cụm: Container qua cụm (triệu TEU, so cùng kỳ), Công suất container đang khai thác (triệu TEU/năm), Hiệu suất khai thác cụm (sản lượng ÷ công suất thiết kế), Công suất container mới dự kiến. Sơ đồ Hải Phòng chia Vùng A Sông Cấm, B Đình Vũ – Nam Đình Vũ, C Lạch Huyện; danh sách cảng kèm công suất thiết kế/năm | Chọn cụm (5 nút); lọc Doanh nghiệp (GMD, HAH, MVN, PHP, PVS, VSC), Loại hàng (Container, Hàng rời, Hàng lỏng, Tổng hợp), Kỳ dữ liệu (2025, 11T/2025, 2024, 2021), Trạng thái (Đang khai thác … Đang di dời); 7 chế độ tô màu: Sở hữu · Công suất · Sản lượng · Hiệu suất · Cỡ tàu · Mở rộng · Hậu phương; phóng to/thu nhỏ, "Khung gốc"; làm nổi tài sản của mã | Dòng nguồn riêng từng chart (xem dưới); số liệu theo năm (2025) |
| 1.2 | "Công suất từng cảng còn dư địa bao nhiêu?" – Công suất thiết kế và sản lượng container · Hải Phòng · 2025 (TEU) | Cột ngang nhóm (2 chuỗi) | Công suất thiết kế so sản lượng từng cảng của cụm | Bảng, Tùy chỉnh | Nguồn: Gemadept · Báo Đầu tư · FPTS · năm 2025 |
| 1.3 | "Công suất mới nào sắp vào, so với nhu cầu thế nào?" – Công suất container mới dự kiến theo năm vận hành | Cột + đường (3 chuỗi) | Công suất tăng thêm theo năm; đường công suất lũy kế và nhu cầu giả định (+9,6%/năm, bằng tăng trưởng bình quân 2021–2025; ghi rõ là giả định, không phải dự báo) | Ô nhập "Giả định tăng trưởng nhu cầu %/năm" | Nguồn: FPTS |
| 1.4 | "Mã niêm yết có bao nhiêu lợi ích kinh tế trong cụm?" – Công suất và sản lượng quy theo tỷ lệ sở hữu | Cột ngang (2 chuỗi) | Công suất quy đổi và sản lượng quy đổi 2025 (nghìn TEU) theo mã; ghi chú "chỉ tiêu tham chiếu tài sản, không phải doanh thu hợp nhất" | Bảng, Tùy chỉnh | Nguồn: FPTS · Báo Đầu tư · Tân Cảng Sài Gòn |
| 1.5 | "So sánh các cảng trong cụm" | Bảng | Cột: Cảng · Sở hữu · Trạng thái · Công suất/năm · Sản lượng 2025 · Thị phần · Trước bến (m) · Tàu tối đa (DWT); 22 dòng ở cụm Hải Phòng | Bấm tiêu đề cột để sắp xếp; bấm dòng để làm nổi trên sơ đồ; chịu các bộ lọc của sơ đồ | (chưa xác định; theo số của các mục 1.2–1.4) |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| — | "Đánh giá ngành" (có nhãn MINH HỌA) | Khối chấm điểm | Điểm tổng quan ("Chưa chấm điểm", "Trung lập"); "Luận điểm chính": thông báo "Chưa có luận điểm cho kỳ này."; chú giải Tích cực / Trung lập / Tiêu cực | Gọn / Đầy đủ | Chưa có nội dung |
| 2.1 | "Ngành cảng đang ở đâu trong chu kỳ?" – Vị trí trong chu kỳ | 3 thẻ chữ có số | "Sản lượng tăng hai chữ số" (hàng qua cảng 5T/2026 >546 triệu tấn, container >15 triệu TEU), "Giá bốc xếp tăng lần hai" (+~10% khung giá sàn từ 01/02/2026), "Cung mới đang về" (Hải Phòng thêm 2,5–3 triệu TEU); mỗi thẻ có nút "Diễn giải" | Mở/đóng "Diễn giải" | Phân tích AI ngày 09/10/2026 (nhóm C: tài liệu); tab Chu kỳ ngành nối cùng dữ liệu `data/cycle/port*.js` |
| 2.2 | "Công suất hai cụm cảng chính có vượt cầu?" – Cung – cầu container hai cụm cảng chính (triệu TEU/năm) | Bảng (3 dòng, 4 cột) | Cột: Cụm · Sản lượng gần nhất · Công suất mới · Ý nghĩa (Hải Phòng; Cái Mép / TP.HCM) | ⓘ Lưu ý dữ liệu | Không có dòng "Nguồn:" ở chân; ghi chú trong ⓘ |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi theo chuỗi "cầu hàng hóa → công suất và giá dịch vụ cảng → cước và vận tải biển → kho bãi/hàng không → dự án mới → chính sách". Mỗi sub-tab có thẻ KPI đầu trang rồi các nhóm ĐẦU VÀO / SẢN XUẤT / ĐẦU RA.
**Sub-tab:** 01 Toàn ngành · 02 Giá bốc xếp & cạnh tranh · 03 Cước & vận tải biển · 04 Kho bãi & hàng không · 05 Dự án cảng mới · 06 Chính sách

#### 2.1 Sub-tab "01 Toàn ngành"
Dải KPI: Xuất khẩu hàng hóa (tỷ USD, T11/2026, so cùng kỳ) · Lượt tàu container cập cảng Hải Phòng và Cái Mép (lượt/ngày, so 7 ngày trước) · Hàng container xuất qua cảng (triệu tấn, T10/2026).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | "Chỉ báo nào đang tăng, chỉ báo nào giảm so với cùng kỳ?" – Tăng trưởng so với cùng kỳ theo tháng (%) | Bản đồ nhiệt (bảng 12 chỉ báo × 24 tháng) | Baltic Dry Index; vận chuyển hàng hóa đường biển / ngoài nước / hàng không / đường thủy nội địa; xuất khẩu, nhập khẩu hàng hóa; PortWatch: hàng container xuất, nhập; hàng rời khô xuất, nhập; hàng bách hóa xuất qua cảng VN. Xanh tăng, đỏ giảm; mỗi ô là tháng so cùng tháng năm trước, tính từ chuỗi gốc trên trang | — | Không có dòng nguồn riêng; chuỗi lấy từ các chart bên dưới (WiData, Cục Thống kê, Hải quan, IMF PortWatch); T1/25–T12/26, tháng chưa có hiện "·" |
| 1.2 | "Xuất nhập khẩu, cầu của cảng container, tăng hay chững?" – Xuất nhập khẩu hàng hóa (tỷ USD) [ĐẦU VÀO · Cầu: xuất nhập khẩu] | Cột chồng 2 chuỗi | Xuất khẩu, Nhập khẩu hàng hóa | Tháng; số kỳ 1–Tất cả (36 tháng) | Hải Quan Việt Nam; tháng; T1/2024–T11/2026 |
| 1.3 | "Tàu container cập cảng nhiều hơn hay ít hơn cùng kỳ?" – Lượt tàu container cập cảng theo cảng (lượt/ngày) [SẢN XUẤT] | Đường 4 chuỗi | Hải Phòng, Cái Mép, Sài Gòn, Đà Nẵng | Kỳ; số kỳ (104 kỳ) | IMF PortWatch; theo kỳ (tuần/ngày làm trơn), mới nhất 04/12/2026 |
| 1.4 | "Hàng container qua cảng Việt Nam tăng bao nhiêu?" – Hàng container xuất/nhập qua cảng Việt Nam (triệu tấn) [ĐẦU RA] | Cột 2 chuỗi | Xuất qua cảng, Nhập qua cảng | Bảng, Tùy chỉnh | IMF PortWatch qua WiData; tháng, mới nhất T10/2026 |
| 1.4b | Hàng hóa và container qua cảng — toàn quốc (% so cùng kỳ) | Cột 2 chuỗi | Hàng hóa (tấn), Container (TEU) | ⓘ Lưu ý dữ liệu | Cục Hàng hải và Đường thủy (2025) |
| 1.5 | "Từng cảng vụ hàng hải có số liệu tháng ra sao, chuỗi nào đủ để so sánh?" – Giá trị báo cáo theo cảng vụ hàng hải | Chart cột (loại chart chi tiết chưa xác định; hai chế độ Từng cảng vụ / So sánh 5 cảng vụ lớn nhất) | 14 cảng vụ, mỗi cảng ghi "x/37 tháng có số" | Hai chế độ xem | Số do người dùng cung cấp, nạp 07/12/2026 (chưa xác minh chỉ tiêu, đơn vị); 37 tháng 12/2023–12/2026 |
| 1.5b | Cảng vụ — tháng đóng mới nhất, so tháng trước và cùng kỳ | Bảng | Cột: Cảng vụ · 11/2026 · So tháng trước · So cùng kỳ · 12/2026 (tháng mở) · Ghi chú (đổi mức, chuỗi bắt đầu…) ; 14 dòng | — | Như 1.5 |
| 1.5c | Độ phủ dữ liệu và điểm đứt gãy theo cảng vụ | Ma trận có/thiếu (14 × 37 tháng) | Ô "có / thiếu" theo tháng, cột "Có số" (vd 37/37) | — | Như 1.5 |

#### 2.2 Sub-tab "02 Giá bốc xếp & cạnh tranh"
Dải KPI: Giá sàn bốc xếp tàu mẹ theo đợt so giá bốc xếp thực tế (chỉ số, Q3/2026, so cùng kỳ) · Chỉ số giá dịch vụ bốc xếp (%) · Chỉ số giá kho bãi, hỗ trợ vận tải (%) (Q3/2026).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 2.1 | "Giá sàn bốc dỡ tàu mẹ được nâng bao nhiêu?" – Khung giá bốc dỡ container tàu mẹ — Cái Mép, Lạch Huyện (USD/container) [ĐẦU VÀO · Khung giá sàn của Nhà nước] | Cột 2 chuỗi + bảng | Cont 20', 40', >40', quá cảnh/trung chuyển 20' theo TT 39/2023 (từ 15/02/2024) và Sửa QĐ 810 (từ 01/02/2026), cột "Thay đổi" | Kỳ (4 kỳ) | SGGP; theo đợt văn bản (2 mốc) |
| 2.2 | "Giá bốc xếp thực tế có theo kịp giá sàn?" – Giá sàn bốc xếp tàu mẹ theo đợt so giá bốc xếp thực tế | Đường 2 chuỗi | Giá sàn (khung) và giá bốc xếp thực tế toàn quốc (NSO, chuỗi từ so cùng kỳ) | Quý (15 quý) | SGGP; Cục Thống kê (quý) |
| 2.3 | "Giá dịch vụ bốc xếp, kho bãi tăng bao nhiêu so với cùng kỳ?" – Chỉ số giá dịch vụ bốc xếp, kho bãi, vận tải biển (% so cùng kỳ) [SẢN XUẤT · Giá thực tế: nước sâu so khu vực I] | Đường 3 chuỗi | Bốc xếp; Kho bãi, hỗ trợ vận tải; Vận tải ven biển, viễn dương | Quý (16 quý) | Cục Thống kê; quý, mới nhất Q3/2026 |
| 2.4 | "Ai đang giành thị phần tàu mẹ ở Cái Mép – Thị Vải?" – Cạnh tranh trong cụm Cái Mép – Thị Vải (nghìn TEU tàu mẹ) [ĐẦU RA] | Cột ngang | Sản lượng tàu mẹ theo cảng/doanh nghiệp trong cụm | ⓘ Lưu ý dữ liệu | SGGP |

#### 2.3 Sub-tab "03 Cước & vận tải biển"
Dải KPI: Vận chuyển hàng hóa đường biển (triệu tấn, T11/2026) · Drewry WCI tổng hợp (USD/FEU, 03/12, so 7 ngày trước).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 3.1 | "Hàng vận chuyển bằng đường biển tăng hay giảm?" – Vận chuyển hàng hóa đường biển (triệu tấn) [ĐẦU VÀO] | Cột + đường 2 chuỗi | Đường biển; Vận chuyển ngoài nước (mọi phương thức) | Tháng (36 tháng) | Cục Thống kê; tháng, mới nhất T11/2026 |
| 3.2 | "Cước container giao ngay đang tăng hay giảm?" – Drewry WCI tổng hợp — các tuần gần nhất (USD/FEU) [SẢN XUẤT] | Đường | WCI tổng hợp theo tuần | Tháng (16 tháng) | Drewry WCI; hằng tuần (mới nhất 03/12) |
| 3.2b | Cước container Drewry WCI — tổng hợp và theo tuyến (USD/FEU) | Cột ngang | WCI tổng hợp và các tuyến | — | Drewry WCI |
| 3.3 | "Tuyến nào đắt nhất, thay đổi nhanh nhất?" – Cước container FBX theo tuyến (Freightos) | Cột ngang theo tuyến | Cước FBX từng tuyến (USD/FEU) | ⓘ Lưu ý dữ liệu | Freightos Baltic Index; mới nhất 10/12/2026 |
| 3.4 | "HAH mở rộng đội tàu ra sao, giá thuê tàu thế nào?" – Đội tàu và thị trường cho thuê tàu HAH [ĐẦU RA] | KPI + Gantt + cột + bảng lịch | 4 KPI (21 tàu hiện hữu, 35.700 TEU hiện hữu, 10 tàu đóng mới, +44.200 TEU đóng mới); "Lịch đầu tư và bàn giao tàu mới" (tàu/mã thân tàu, TEU, lợi ích HAH, theo Năm/Quý/Tháng 2026–2030); "Tăng trưởng công suất đội tàu container" (gross TEU 2018–2029F, quy đổi lợi ích HAH); "Giá thuê tàu container theo kích cỡ (time charter)" (USD/ngày, giá hợp đồng tại thời điểm ký, 2022–2026); "04 Lịch hết hạn và tái ký hợp đồng cho thuê tàu" (tàu, TEU, khách thuê, USD/ngày, 2024–2030) | Chuyển Năm/Quý/Tháng, "Hôm nay", "Đặt lại"; lọc Tất cả tàu / đang cho thuê / tự khai thác; hết hạn 3 hoặc 6 tháng; đầu tư trực tiếp / BCC và liên kết | Nguồn gốc ghi ở từng dòng (source_url) trong `data/port/hah/*.json`; tài liệu HAH, nhóm C, nhập tay |

#### 2.4 Sub-tab "04 Kho bãi & hàng không"
Dải KPI: Vận chuyển hàng không của hãng Việt Nam (nghìn tấn, T11/2026) · Vận chuyển hàng hóa đường thủy nội địa (triệu tấn) · Chỉ số giá bốc xếp · Chỉ số giá kho bãi (Q3/2026).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 4.1 | "Hàng hàng không của hãng Việt Nam tăng bao nhiêu?" – Vận chuyển hàng không của hãng Việt Nam (nghìn tấn) [ĐẦU VÀO] | Cột | Khối lượng hàng hàng không | Tháng (36 tháng) | Cục Thống kê; tháng |
| 4.2 | "Hàng thủy nội địa, dòng gom hàng cho cảng, đi hướng nào?" – Vận chuyển hàng hóa đường thủy nội địa (triệu tấn) | Cột | Khối lượng đường thủy nội địa | Tháng (36 tháng) | Cục Thống kê; tháng |
| 4.3 | Giá kho bãi so cùng kỳ [ĐẦU RA] – Chỉ số giá dịch vụ bốc xếp, kho bãi, vận tải biển (% so cùng kỳ) | Đường 3 chuỗi | Như 2.3; ghi "Cùng số với Giá bốc xếp & cạnh tranh › 2.3" | Quý (16 quý) | Cục Thống kê; quý |
(Mục "Kho hàng không, kho bãi" ở nhóm SẢN XUẤT chỉ có tiêu đề, không có chart riêng.)

#### 2.5 Sub-tab "05 Dự án cảng mới"
Dải KPI: Vốn đầu tư các dự án lớn (Cần Giờ, nghìn tỷ đồng, lớn nhất trong nhóm).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 5.1 | "Bao nhiêu vốn đang đổ vào cảng mới?" – Vốn đầu tư các dự án lớn (nghìn tỷ đồng) [ĐẦU VÀO] | Cột ngang | Vốn từng dự án lớn | ⓘ | Tin nhanh chứng khoán; tình trạng đến 09/10/2026 |
| 5.2 | "Công suất container mới vào năm nào, bao nhiêu?" – Công suất container mới theo năm khai thác (triệu TEU/năm) [SẢN XUẤT] | Cột chồng | Lạch Huyện 3–4 (PHP), Nam Đình Vũ 3 (GMD), Gemalink 2 (GMD, tăng thêm ước), Bạch Đằng (PHP), Cần Giờ | Năm (3 năm) | Tạp chí Công Thương |
| — | Danh sách dự án (tình trạng đến 09/10/2026) | Bảng 9 dòng | Cột: Dự án · Cụm · Chủ đầu tư · mã · Công suất · Vốn · Tiến độ · Nguồn (mỗi dòng một nguồn: Tạp chí Công Thương, VietnamFinance, Báo Đầu tư, Gemadept, Báo Đấu thầu, Tin nhanh chứng khoán, Tuổi Trẻ, The Leader) | — | Theo từng dòng |
| 5.3 | "Bến nào đang chạy vượt công suất thiết kế?" – Đồng hồ công suất sử dụng theo bến — bước 1 [ĐẦU RA] | Bảng phép tính | % sử dụng = sản lượng quy năm ÷ công suất thiết kế; 5 dòng (Gemalink GĐ1, Lạch Huyện 3–4, Nam Đình Vũ, cụm Cái Mép – Thị Vải, cụm Hải Phòng); ô chưa có số ghi "chưa có số đã xác minh" | ⓘ | Theo tài liệu Q1/2026, KH 2026 |

#### 2.6 Sub-tab "06 Chính sách"
Có hai nhóm con: "01 Quy hoạch & đầu tư cảng" (Đầu vào: công suất, vốn, nhà đầu tư) và "02 Giá dịch vụ & phí cảng" (Đầu ra: giá bốc dỡ, chi phí chủ hàng). Mỗi mục chính sách gồm: nhãn hiệu lực (Đang hiệu lực/Đã duyệt nhà đầu tư/Dự thảo/Miễn đến …), câu kết luận, chart, mốc thời gian, khối "TÁC ĐỘNG" (▲ ▼ ← theo đối tượng), "KÊNH" (Sản lượng, Vốn đầu tư, Doanh thu…), "MÃ" (mã cổ phiếu chịu tác động) và "Giải thích & căn cứ".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | "Quy hoạch 2030 cần sản lượng container tăng bao nhiêu mỗi năm?" – Mục tiêu container 2030 theo nhóm cảng so sản lượng 2025 | Cột ngang dải thấp–cao | 6 nhóm cảng (cả nước 46,3–54,3 triệu TEU; Nhóm 4 TP.HCM–Cái Mép 29–33 …), vạch sản lượng 2025 | Rê chuột; "Giải thích & căn cứ" | QĐ 442/QĐ-TTg; văn bản đến 02/12/2026; mã: GMD PHP SGP VSC DVP |
| 1.2 | "Cảng trung chuyển Cần Giờ thêm bao nhiêu công suất, ai góp vốn?" | Cột/tỷ lệ + mốc thời gian | Tỷ lệ góp vốn (TIL/MSC 49%, VIMC 36%, SGP 15%); công suất 4,8 triệu TEU (2030) → 16,9 (2047) so sản lượng Cái Mép; mốc 29/04/2026, 12/09/2026 | như trên | Văn bản/tin dẫn trong "Giải thích & căn cứ"; mã: SGP MVN GMD |
| 1.3 | "Bộ luật Hàng hải và Đường thủy sửa đổi gọn đi bao nhiêu, khi nào thông qua?" | Cột + mốc | Số điều (452 → 318), số thủ tục (bãi bỏ 54, sửa 46, thêm 0); mốc 24/12/2025 … 05/2027 | như trên | Như trên; mã: GMD PHP SGP HAH |
| 2.1 | "Khung giá bốc dỡ container mới nâng sàn cảng nước sâu bao nhiêu?" – Khung giá bốc dỡ container: sàn – trần theo khu vực | Cột ngang dải sàn–trần | USD/container, cont 20' / 40' / quá cảnh, theo Khu vực I, II, III, Cái Mép – Thị Vải/Lạch Huyện 2024 và 2026 | chọn loại cont | TT 39/2023; mã: GMD PHP SGP VSC DVP CDN |
| 2.2 | "TP.HCM miễn phí hạ tầng cảng biển 3 năm: chủ hàng bớt bao nhiêu?" – Phí hạ tầng cảng biển TP.HCM: đã thu và được miễn | Cột + mốc | Tỷ đồng đã thu 2022–2025 và số thu dự kiến được miễn 07/2026–06/2029 | như trên | NQ 12/2026/NQ-HĐND; mã: TCL SGP STG GMD |
Các sub-tab con 1.x, 2.x hiện theo nhóm; nguồn chi tiết ở khối "Giải thích & căn cứ" (đóng mặc định).

### 3. Luồng dữ liệu
- Chuỗi tháng/quý vĩ mô: Cục Thống kê (NSO) và Hải quan, qua `scripts/fetch_nso.py`, `fetch_customs.py` chạy trong workflow `refresh-data.yml` (07:30 và 15:30 hằng ngày, tự động); chỉ số Baltic, BDI, định giá GICS và vận chuyển biển qua WiData (`scripts/build_port_wi.py` → `data/port-wi-data.js`/`port-public-data.js`).
- Lượt tàu cảng và hàng qua cảng: IMF PortWatch (`scripts/fetch_portwatch_ports.py`, tự động trong cùng workflow, theo ngày/tuần). Cước: `fetch_drewry_wci.py` (Drewry WCI, tuần), `fetch_fbx.py` (Freightos Baltic Index).
- Cảng vụ hàng hải: tệp người dùng cung cấp (`data/port/authority-monthly-raw.csv` → `scripts/build_port_authority.py` → `data/port-authority.js`); chưa xác minh chỉ tiêu, đơn vị, nguồn gốc (nạp 07/12/2026).
- Cụm cảng, dự án, HAH, chính sách: nhập tay từ tài liệu, mỗi số có `src` — `data/port/corridors/*.json` → `build_port_corridors.py` → `data/port-corridors.js`; `data/port/hah/*.json` → `build_port_hah.py` → `data/port-hah.js`; `build_port_policy.py` → `data/port-policy.js`; `build_port_news.py`; `data/port-manual.js` (số vận hành nhập tay).
- Chỉ tiêu dẫn xuất: % so cùng kỳ (tính từ chuỗi gốc trên trang); hiệu suất cụm = sản lượng ÷ công suất thiết kế; % sử dụng bến = sản lượng quy năm ÷ công suất thiết kế; công suất/sản lượng quy đổi theo tỷ lệ sở hữu kinh tế; đường nhu cầu giả định = tăng trưởng bình quân 2021–2025 (có thể chỉnh).
- Triển vọng/chu kỳ: `data/cycle/port.js`, `port-research.js` (phân tích AI 09/10/2026).

### 4. Ghi chú quan sát
- Sub-tab "Triển vọng": khối "Đánh giá ngành" nhãn MINH HỌA, "Chưa chấm điểm", "Chưa có luận điểm cho kỳ này".
- "Kho hàng không, kho bãi" (sub-tab 04, nhóm SẢN XUẤT) chỉ có tiêu đề, không có chart riêng; mục "Giá kho bãi so cùng kỳ" lặp lại đúng chart 2.3 (trang ghi "Cùng số với …").
- Chart Giá bốc xếp thực tế (2.2) dùng chuỗi % so cùng kỳ của NSO đặt cạnh giá sàn (khung, USD) nên là hai đơn vị khác nhau, ghi trong chú giải.
- Chart và bảng ở nhiều mục chỉ vẽ khi cuộn tới (tải lười).
- Một số cột bảng (Sản lượng 2025, Thị phần, Trước bến) trống ở nhiều cảng của bảng 1.5 (chưa có số đã xác minh). Mục 5.3 có nhiều ô "chưa có số đã xác minh".
- Dữ liệu cảng vụ chưa xác minh nguồn gốc; có ô "chuỗi bắt đầu 07/2026" (Nghệ An, Quy Nhơn, Thừa Thiên Huế), "đổi mức".
- Tab "Bức tranh ngành" nhóm "Chính sách" là sub-tab 06 (không còn tab Chính sách riêng).
- Dự án Liên Chiểu ghi "Tình trạng 2026 chưa xác minh".
- Sub-tab "Toàn ngành" 1.1 không có dòng nguồn riêng.
- Số liệu "Dữ liệu mới nhất" của sub-tab 05 là 09/10/2026 (cũ hơn các sub-tab khác).

---

## D2. Vận tải biển

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Số mã niêm yết (8 mã) · Vốn hóa ngành · P/E trung vị (kèm trung vị 5 năm) · P/B trung vị (kèm trung vị 5 năm) · dòng "Nguồn: WiData · <ngày>".

Quy ước chung (không lặp lại ở từng dòng): chart Chart.js có "Phóng to · Ghép · Chia sẻ ảnh", nút "Bảng", "Tùy chỉnh", ⓘ (nguồn/lưu ý dữ liệu), chú giải bấm để ẩn/hiện, bộ chọn kỳ (Tháng/Quý/Kỳ + số kỳ 1/3/5/8/10/Tất cả). Mỗi sub-tab Bức tranh ngành mở đầu bằng dòng "Dữ liệu mới nhất: …", bộ chọn "Số kỳ 3 · 5 · 8 · 10 · Tất cả" và dải thẻ KPI nhỏ (bấm được); các mục gắn nhãn vị trí chuỗi giá trị ĐẦU VÀO / SẢN XUẤT / ĐẦU RA, đánh số x.y, mỗi chart có dòng "Nguồn: …" ở chân (trừ nơi ghi chú bên dưới).

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Giải thích ngành vận tải biển kiếm tiền thế nào rồi mới đến doanh nghiệp: chuỗi giá trị theo ba nhóm tàu, ba mô hình khai thác tàu (Time Charter, Voyage Charter, Liner), hệ thống biến số cầu – cung – cước – chi phí kèm số mới nhất, bản đồ đội tàu của 7 doanh nghiệp niêm yết. Sub-tab Triển vọng đặt câu hỏi "cước đang ở đâu trong chu kỳ" và cung tàu mới.
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | "Chuỗi giá trị ngành vận tải biển" | Sơ đồ 5 cột | Nguồn hàng → Cảng xuất phát → Vận tải biển → Cảng đích → Khách hàng; 3 hàng: Tàu dầu & khí (Tanker, Gas Carrier: PVT, PVP, VTO, VIP, GSP, VOS), Tàu hàng rời (Bulk Carrier: PVT, VOS, VNA), Tàu container (Container Ship: VOS, HAH) | — | FinSuccess tổng hợp (nội dung tĩnh) |
| 0.2 | "Mô hình khai thác tàu" | 3 thẻ công thức + bảng | Time Charter (doanh thu = giá thuê/ngày × số ngày), Voyage Charter (cước/tấn × khối lượng), Liner Shipping (cước/TEU × TEU); bảng "Chi phí" (nhiên liệu, phí cảng, thuyền viên, bảo dưỡng, bảo hiểm thân tàu, khấu hao) ai chịu theo từng mô hình | — | FinSuccess tổng hợp theo mẫu hợp đồng thuê tàu thông dụng (tĩnh) |
| 0.3 | "Hệ thống biến số vận tải biển" | Sơ đồ 4 nhóm ô số | Cầu (khối lượng hàng, tấn-dặm, sản lượng TEU, công suất sử dụng); Cung (quy mô đội tàu, orderbook, tàu bàn giao, tàu phá dỡ, tốc độ tàu); Cước (BDI, BDTI/BCTI, SCFI/CCFI, HARPEX, TCE); Chi phí (VLSFO/HSFO, giá tàu mới, giá tàu cũ, lãi suất USD). Ô nào có số hiện số mới nhất kèm kỳ; ô chưa có số chỉ ghi tên biến | — | Baltic Exchange, Fearnleys, SHFE, Affinity, Cục Thống kê; mới nhất tới 09/12/2026 |
| 0.4 | "Bản đồ đội tàu doanh nghiệp niêm yết" | Ma trận mã × phân khúc + 3 chart thanh + bảng | Ma trận số tàu 7 mã (PVT, PVP, VTO, VIP, GSP, VOS, VNA, HAH) × (Dầu thô, Xăng dầu, Hóa chất, LPG, Hàng rời, Container); thanh DWT tàu dầu & khí, DWT hàng rời, TEU container; ghi chú ô trống = chưa có số xác minh; bảng chi tiết từng tàu | Lọc Doanh nghiệp, Phân khúc, Tuổi tàu (Dưới 10 năm / 10–19 / Từ 20), Hình thức (Sở hữu / Thuê, liên doanh, quản lý) | BCTN 2025 PVT, PVP, GSP, HAH; trang web Vosco, Vinaship; CBTT Vinaship; báo cáo ACBS, BSC, BVSC, FPTS, VDSC, VNDS; `data/ship-fleet.js` (nhập tay, mỗi số có nguồn) |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| — | "Đánh giá ngành" (nhãn MINH HỌA) | Khối chấm điểm | "Chưa chấm điểm", "Trung lập"; "Luận điểm chính" hiện "Chưa có luận điểm cho kỳ này."; chú giải Tích cực / Trung lập / Tiêu cực | Gọn / Đầy đủ | Chưa có nội dung |
| 1.1 | "Cước đang ở đâu trong chu kỳ?" – Vị trí trong chu kỳ | 3 thẻ chữ có số | "Cước tanker ở đỉnh vì Hormuz đóng" (lượt tàu qua Hormuz/ngày, BDTI), "Biển Đỏ hồi một nửa" (Suez, Bab el-Mandeb), "Cung tàu đang tăng" (orderbook % đội tàu); nút "Diễn giải" | Mở/đóng "Diễn giải" | Phân tích AI ngày 10/10/2026 (nhóm C); `data/cycle/ship*.js` |
| 1.2 | "Cung tàu mới vào bao nhiêu, phân khúc nào nhiều nhất?" – Cung tàu theo phân khúc: orderbook và tăng cung 2027 (%) | Cột nhóm 2 chuỗi | Orderbook % đội tàu (Clarksons giữa 2026); Cung đội tàu 2027 % (BIMCO) theo phân khúc | ⓘ Lưu ý dữ liệu | Clarksons H1/2026; số theo mốc giữa 2026 |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi từ bức tranh chung (chỉ báo tăng/giảm, đội tàu Việt Nam) sang từng phân khúc tàu (dầu thô, sản phẩm & hóa chất, hàng rời, container), rồi chi phí & giá tàu, tuyến & địa chính trị (Hormuz, Bab el-Mandeb) và cuối cùng là chính sách (khí thải, thương mại, thuế phí). Mỗi phân khúc đều trình bày cung – cầu, cước giao ngay, giá thuê và giá tàu.
**Sub-tab:** 01 Toàn ngành · 02 Tàu dầu thô · 03 Tàu sản phẩm & hóa chất · 04 Hàng rời · 05 Container · 06 Chi phí & giá tàu · 07 Tuyến & địa chính trị · 08 Chính sách

#### 2.1 Sub-tab "01 Toàn ngành"
Dải KPI: Vận chuyển đường biển của đội tàu Việt Nam (triệu tấn, T11/2026) · Chỉ số giá vận tải biển trong nước, ven biển & viễn dương (%, Q3/2026).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | [THỊ TRƯỜNG THẾ GIỚI] "Chỉ báo nào đang tăng, chỉ báo nào giảm so với cùng kỳ?" – Tăng trưởng so với cùng kỳ theo tháng (%) | Bản đồ nhiệt (12 chỉ báo × 24 tháng) | Dầu Brent; Dầu nhiên liệu; Baltic Dry Index; Baltic Dirty Tanker Index; Baltic Clean Tanker Index; Tỷ giá CNY/USD; vận chuyển hàng hóa đường biển, ngoài nước; luân chuyển hàng hóa đường biển; xuất khẩu, nhập khẩu hàng hóa; TC 1 năm tàu dầu VLCC. Xanh tăng, đỏ giảm; "≫" khi quá lớn; mỗi ô là tháng so cùng tháng năm trước, tính từ chuỗi gốc trên trang | — | Không có dòng nguồn riêng; lấy từ các chart/nguồn của trang (WiData, EIA, Baltic, Cục Thống kê…); T1/25–T12/26 |
| 1.2 | [VIỆT NAM] "Đội tàu Việt Nam chở nhiều hàng hơn hay ít hơn?" – Vận chuyển đường biển của đội tàu Việt Nam (triệu tấn) | Cột + đường | Đường biển; Ngoài nước (mọi phương thức) | Tháng | Cục Thống kê; tháng, T11/2026 |
| 1.3 | "Giá cước trong nước có tăng theo cước thế giới?" – Chỉ số giá vận tải biển trong nước (% so cùng kỳ) | Đường 2 chuỗi | Ven biển & viễn dương; Đường thủy (chung) | Quý | Cục Thống kê; quý, Q3/2026 |

#### 2.2 Sub-tab "02 Tàu dầu thô"
Dải KPI: VLCC sẵn sàng tại Vịnh Ba Tư và số tàu chốt hợp đồng · BDTI (điểm) · TC 1 năm VLCC và Suezmax (nghìn USD/ngày), kèm so cùng kỳ.
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 2.1 | [ĐẦU VÀO · Cung – cầu tàu] "Cung tàu dầu thô có theo kịp cầu?" – Cung – cầu tanker dầu thô theo BIMCO (% tăng trưởng) | Cột 3 chuỗi | Cầu nếu Hormuz đóng kéo dài; Cầu nếu Hormuz mở lại; Cung đội tàu | ⓘ | BIMCO tanker qua Hellenic Shipping News; theo năm (dự báo) |
| 2.2 | "Còn bao nhiêu VLCC trống tại Vịnh Ba Tư?" – VLCC sẵn sàng tại Vịnh Ba Tư và số tàu chốt hợp đồng | Đường 2 chuỗi | VLCC sẵn sàng Vịnh Ba Tư 30 ngày tới; VLCC chốt hợp đồng tuần trước | ⓘ | Fearnleys qua WiData; tuần |
| 2.3 | [SẢN XUẤT · Cước giao ngay BDTI] "Cước tàu dầu đang ở đâu so với các năm trước?" – Cước tàu dầu: BDTI và BCTI (điểm) | Đường 2 chuỗi | BDTI (dầu thô); BCTI (dầu sản phẩm) | Chọn kỳ | Baltic Exchange; ngày/tuần |
| 2.4 | "Tuyến tàu dầu thô nào đang kiếm nhiều nhất?" – Thu nhập tàu dầu thô theo tuyến Baltic (TCE USD/ngày) | Biểu đồ thanh theo tuyến, trục log | TD3C, TD34, TD15, TD22, TD20, TD7, TD19, TD25 với 3 mốc tuần 20/11, 27/11, 04/12 | ⓘ | Không có dòng "Nguồn:" trên trang; theo mã dữ liệu là Affinity Tanker Weekly (Hellenic Shipping News), nhập tay có trích dẫn trong `data/shipping/evidence.json`; tuần |
| 2.5 | [ĐẦU RA · Thuê định hạn 1 năm] "Giá thuê 1 năm cao hơn mức doanh nghiệp Việt Nam đang ký bao nhiêu?" – TC 1 năm tàu dầu theo cỡ so mức doanh nghiệp VN đang ký (nghìn USD/ngày) | Đường 5 chuỗi | VLCC, Suezmax, Aframax; đường tham chiếu "TC Aframax PVT ký (~55, ACBS 8/2026)" và "TC MR (~27, ACBS)" | ⓘ | Fearnleys qua WiData; tháng |

#### 2.3 Sub-tab "03 Tàu sản phẩm & hóa chất"
Dải KPI: Giá tàu MR 5 tuổi và 10 tuổi (triệu USD, T10/2026) · BCTI (điểm, 09/12, so 7 ngày trước).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 3.1 | [ĐẦU VÀO] "Giá tàu MR đang lên hay xuống?" – Giá tàu MR cũ và đóng mới product tanker (triệu USD) | Đường 5 chuỗi | MR 5 tuổi, MR 10 tuổi, Đóng mới (Fearnleys); MR 5 tuổi, 10 tuổi (Compass) | ⓘ | Fearnleys qua WiData; tháng |
| 3.2 | [SẢN XUẤT] "Cước tàu sản phẩm đang tăng hay giảm?" – BCTI — cước tàu sản phẩm (điểm) | Đường | BCTI | — | East Money; ngày |
| 3.3 | "Tuyến tàu sản phẩm nào kiếm nhiều nhất?" – Thu nhập tàu sản phẩm theo tuyến Baltic (TCE USD/ngày) | Biểu đồ thanh theo tuyến, trục log | TC20, TC1, TC15, TC8, TC5, TC14, TC17, TC7, TC2 × 3 mốc tuần | ⓘ | Không có dòng "Nguồn:" ở chân (chưa xác định trên trang; cùng cách nhập tay như 2.4) |
| 3.4 | [ĐẦU RA] "Thuê 12 tháng tàu MR, LR1 đang ở mức nào?" – Thuê định hạn 12 tháng tàu MR và LR1 (nghìn USD/ngày) | Đường 2 chuỗi | MR 47k DWT; LR1 80k DWT | ⓘ | Compass Maritime Weekly; tuần |
| 3.5 | "Giá thuê tàu khí LPG đi hướng nào?" – Thuê tàu khí LPG theo cỡ (nghìn USD/tháng) + bảng Baltic LPG (VLGC) | Cột 4 chuỗi + bảng | VLGC 84k cbm, MGC 38k cbm, Định áp 6,5k cbm, Coaster 3,5–5k cbm (châu Âu); bảng BLPG1/2/3: USD/tấn, TCE USD/ngày 2 tuần | ⓘ | Fearnleys Weekly Report; tuần |

#### 2.4 Sub-tab "04 Hàng rời"
Dải KPI: Cung – cầu (tăng trưởng 2028) · Baltic Dry Index · Handysize (điểm, 08/12, so 7 ngày trước) · TC 1 năm Capesize, Panamax (nghìn USD/ngày).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 4.1 | [ĐẦU VÀO] "Cung tàu hàng rời có tăng nhanh hơn cầu?" – Cung – cầu hàng rời theo BIMCO (% tăng trưởng) | Cột 2 chuỗi | Cầu (tấn-dặm); Cung đội tàu | ⓘ | BIMCO dry bulk; theo năm (dự báo) |
| 4.2 | [SẢN XUẤT] "Cước hàng rời (BDI) đang tăng hay giảm?" – Baltic Dry Index (điểm) | Đường (hiển thị hai lần trong sub-tab) | BDI | Chọn kỳ | Baltic Exchange qua CNBC; ngày |
| 4.3 | "Cỡ tàu nào đang kéo BDI?" – Capesize (BCI), Panamax (BPI), Supramax (BSI), Handysize (BHSI) | 4 đường nhỏ | Chỉ số từng cỡ tàu | ⓘ | Handybulk; ngày/tuần |
| 4.4 | [ĐẦU RA] "Thuê định hạn 1 năm theo cỡ tàu đang ở mức nào?" – TC 1 năm tàu hàng rời theo cỡ (nghìn USD/ngày) | Đường 4 chuỗi | Capesize, Panamax, Supramax, Handysize | ⓘ | Fearnleys qua WiData; tháng |

#### 2.5 Sub-tab "05 Container"
Dải KPI: Cước container FBX theo tuyến (USD/FEU, tuyến lớn nhất là → Bờ Đông Bắc Mỹ).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 5.1 | [ĐẦU VÀO] "Xuất nhập khẩu, cầu của hàng container, tăng hay chững?" – Xuất nhập khẩu hàng hóa — cầu của container (tỷ USD) | Cột | Kim ngạch xuất nhập khẩu Việt Nam | Tháng | Hải quan Việt Nam; tháng, T11/2026 |
| 5.2 | [SẢN XUẤT] "Đội tàu container tăng nhanh hơn cầu bao nhiêu?" – Cung – cầu container theo BIMCO (% tăng trưởng) | Cột 2 chuỗi | Cầu (khối lượng, 7T/2026 thực tế); Cung đội tàu | ⓘ | BIMCO container; theo năm |
| 5.3 | [ĐẦU RA] "Cước container theo tuyến đang tăng hay giảm?" – Cước container FBX theo tuyến (Freightos) | Cột ngang theo tuyến | USD/FEU từng tuyến | ⓘ | Freightos Baltic Index; mới nhất 10/12/2026 |
| — | "Giá thuê tàu container (HARPEX) mới nhất" | Tiêu đề mục (không có chart) | — | — | Chưa có nội dung |
| — | Cung tàu theo phân khúc: orderbook và tăng cung 2027 (%) (ghi "Cùng số với Tổng quan ngành › 02 Triển vọng") | Cột nhóm | Như mục 1.2 phần Tổng quan | ⓘ | Clarksons H1/2026 |

#### 2.6 Sub-tab "06 Chi phí & giá tàu"
Dải KPI: Brent (USD/thùng) · Giá tàu cũ VLCC 5 tuổi, 10 tuổi (triệu USD).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 6.1 | [ĐẦU VÀO · Nhiên liệu] "Chi phí nhiên liệu đang tăng hay giảm?" – Nhiên liệu: Brent và dầu nhiên liệu | Đường 2 chuỗi | Brent (USD/thùng); Dầu nhiên liệu SHFE (USD/tấn ÷10) | Tháng/kỳ | EIA (dòng nguồn trên trang); dầu nhiên liệu từ SHFE (theo chú giải); tháng/ngày |
| 6.2 | [SẢN XUẤT · Giá tàu cũ và đóng mới] "Giá tàu cũ và đóng mới đã chạm đỉnh chưa?" – Giá tàu cũ 5/10 tuổi và giá đóng mới (triệu USD) | Đường 5 chuỗi | VLCC 5 tuổi, VLCC 10 tuổi, Aframax 5 tuổi, MR 10 tuổi, VLCC đóng mới | ⓘ | Fearnleys qua WiData; tháng |

#### 2.7 Sub-tab "07 Tuyến & địa chính trị"
Dải KPI: Hormuz (lượt tàu hàng/ngày) · BDTI.
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 7.1 | [ĐẦU VÀO · Eo biển Hormuz, Bab el-Mandeb] "Lượt tàu qua Hormuz, Bab el-Mandeb đã hồi phục chưa?" – bình quân tháng (lượt tàu hàng/ngày) | Đường 2 chuỗi | Hormuz; Bab el-Mandeb (Biển Đỏ) | Tháng | IMF PortWatch; tháng |
| 7.2 | "Hormuz còn bao nhiêu lượt tàu mỗi ngày?" – Hormuz | Cột + đường | Tổng tàu hàng; Tàu dầu | — | IMF PortWatch; ngày, mới nhất 06/12/2026 |
| — | [SẢN XUẤT] "Qua Suez hay đi vòng Mũi Hảo Vọng" | Tiêu đề mục, không có chart | — | — | Chưa có nội dung |
| 7.3 | [ĐẦU RA · Tấn-dặm và cước tàu dầu] Cước tàu dầu: BDTI và BCTI (điểm) (ghi "Cùng số với Tàu dầu thô › 2.3") | Đường 2 chuỗi | BDTI, BCTI | — | Baltic Exchange |

#### 2.8 Sub-tab "08 Chính sách"
Dòng "Dữ liệu mới nhất: 02/12/2026 (văn bản)". Hai nhóm con: "1. Khí thải & chi phí nhiên liệu" (Đầu vào – chi phí vận hành) và "2. Thương mại & thuế phí" (Đầu ra – cước, vốn đầu tư, thuế). Mỗi mục: nhãn hiệu lực, câu kết luận, chart/bảng, mốc thời gian, khối tác động (▼ ▲ ←), kênh (Chi phí, Vốn đầu tư, Doanh thu, Dòng tiền, Sản lượng), mã cổ phiếu và "Giải thích & căn cứ".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | "Phí carbon toàn cầu của IMO có thể thu bao nhiêu mỗi tấn CO₂?" (Dự thảo) – Mức giảm cường độ khí nhà kính phải đạt so với năm 2008 | Cột chồng + bảng | Ngưỡng cơ sở và ngưỡng tuân thủ trực tiếp 2028–2035 (17% → 43%); đơn vị bù 100 USD/tấn và 380 USD/tấn | Rê chuột; mốc 11/04/2025, 17/10/2025, 04/12/2026, 2028 | DNV (cường độ khí nhà kính nhiên liệu) |
| 1.2 | "Tàu ghé cảng EU phải nộp hạn ngạch cho bao nhiêu phần phát thải?" (Có hiệu lực) – Tỷ lệ phát thải phải nộp hạn ngạch theo năm; Phần phát thải được tính theo loại hành trình | 2 chart cột/thanh + bảng | 40% (2024), 70% (2025), 100% (2026); 100% giữa hai cảng EU và neo đậu, 50% chuyến VN – EU | như trên | UK P&I 21/01/2026 |
| 1.3 | "Nhiên liệu của tàu ghé EU phải sạch hơn bao nhiêu qua từng mốc?" (Có hiệu lực) – Trần cường độ khí nhà kính năng lượng trên tàu | Cột bậc thang + bảng | gCO₂ tương đương/MJ từ 91,16 (2020) xuống 18,23 (2050) | như trên | ABS · FuelEU Maritime |
| 1.4 | "Tàu già của doanh nghiệp niêm yết chịu áp lực xếp hạng CII đến đâu?" (Có hiệu lực) – Hệ số giảm CII so với năm 2019; Tàu của doanh nghiệp niêm yết theo tuổi | Cột + thanh phân nhóm tuổi + bảng | CII 5% (2023) → 21,5% (2030); số tàu theo tuổi (Dưới 10 năm, 10–14, 15–19, Từ 20 năm) | như trên | IMO · MEPC 83; BCTN, báo cáo phân tích doanh nghiệp (đội tàu niêm yết) |
| 2.1 | "Phí cảng Mỹ với tàu Trung Quốc sẽ lên tới đâu nếu hết tạm hoãn?" (Đang tạm hoãn) – Lộ trình phí mỗi lượt cập cảng Mỹ | Đường bậc thang 2 chuỗi + mốc | USD/tấn tịnh: tàu Trung Quốc sở hữu/khai thác 50 → 140; tàu đóng tại Trung Quốc 18 → 33; mốc 14/10/2025 … 09/11/2026 | như trên | Clyde & Co |
| 2.2 | "Ưu đãi thuế, phí nào cho chủ tàu còn hiệu lực, cái nào sắp hết?" (Sắp hết hạn) – Thời hạn các ưu đãi thuế, phí với chủ tàu | Gantt theo năm 2022–2027 | Không áp GTGT khi nhập khẩu tàu biển (đến 31/12/2026); GTGT 0% vận tải quốc tế (không thời hạn); miễn phí hàng hải tàu ra vào (đến 30/06/2026); vạch 02/12/2026 | như trên | Đại Đoàn Kết · Tạp chí Kinh tế – Tài chính · LSVN |

### 3. Luồng dữ liệu
- Chuỗi tháng/quý trong nước (đường biển, chỉ số giá vận tải, xuất nhập khẩu): Cục Thống kê và Hải quan qua `scripts/fetch_nso.py`, `fetch_customs.py` trong workflow `refresh-data.yml` (07:30 và 15:30 hằng ngày, tự động).
- Nhóm B (WiData/WiMCP): `data/shipping-wi-contract.json` → `scripts/build_shipping_wi.py` → `data/shipping-public-data.js` (BDI, BDTI, BCTI, vận chuyển biển, chỉ số giá, Brent, dầu nhiên liệu, định giá GICS 185/309; Fearnleys cho giá tàu, TC, VLCC trống).
- Chuỗi ngày: `scripts/fetch_shipping_daily.py` → `data/shipping-daily-public-data.js` (BDI từ CNBC, giá cổ phiếu PVT, VTO, VOS, VIP từ VNDirect); `fetch_portwatch_chokepoints.py` (Hormuz, Bab el-Mandeb); `fetch_fbx.py` (Freightos); tự động trong workflow.
- Nhập tay từ tài liệu (nhóm C) có trích dẫn: TCE theo tuyến Baltic (Affinity, Hellenic Shipping News), BIMCO, Clarksons, Compass, Fearnleys Weekly, Handybulk — bằng chứng ở `data/shipping/evidence.json`; đội tàu `data/shipping/fleet.json` → `data/ship-fleet.js`; chính sách `build_shipping_policy.py` → `data/shipping-policy.js`; số vận hành nhập tay `data/ship-manual.js`.
- Chỉ tiêu dẫn xuất: % so cùng kỳ (tính từ chuỗi gốc trên trang); dầu nhiên liệu SHFE hiển thị USD/tấn ÷10 để cùng trục với Brent (lưu ý trong chú giải); điểm "≫" trên bản đồ nhiệt khi biến động vượt thang.
- Triển vọng/chu kỳ: `data/cycle/ship.js`, `ship-research.js` (phân tích AI 10/10/2026).

### 4. Ghi chú quan sát
- Sub-tab "Triển vọng": khối "Đánh giá ngành" nhãn MINH HỌA, "Chưa chấm điểm", "Chưa có luận điểm cho kỳ này".
- Mục "Giá thuê tàu container (HARPEX) mới nhất" (sub-tab 05) và "Qua Suez hay đi vòng Mũi Hảo Vọng" (sub-tab 07) chỉ có tiêu đề, chưa có chart.
- Chart "Cung tàu theo phân khúc" (sub-tab 05) và "Cước tàu dầu: BDTI và BCTI" (sub-tab 07) lặp lại chart ở nơi khác (trang ghi "Cùng số với …"). Chart BDI xuất hiện hai lần trong sub-tab 04 (mục 4.2).
- Chart TCE theo tuyến (2.4, 3.3) là biểu đồ thanh theo tuyến không dùng Chart.js; 2.4 và 3.3 không có dòng "Nguồn:" riêng ở chân (chỉ có ⓘ Lưu ý dữ liệu).
- Bản đồ nhiệt 1.1 không có dòng nguồn riêng.
- "SCFI/CCFI", "HARPEX", "Lãi suất USD" ở mục 0.3 hiện tên biến nhưng chưa có số (Wi không có chỉ số cước container; ghi trong DASHBOARD_WORKFLOW).
- Bản đồ đội tàu 0.4: ô trống = chưa có số xác minh; "chưa có số DWT: PVT, VOS" và "chưa có số TEU: VOS".
- Chính sách: nhóm "2. Thương mại & thuế phí" có 2 mục (2.1, 2.2); nhóm 1 có 4 mục.

---

## D3. Hàng không

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Số mã niêm yết (8 mã) · Vốn hóa ngành · P/E trung vị (kèm trung vị 5 năm) · P/B trung vị (kèm trung vị 5 năm) · dòng "Nguồn: WiData · <ngày>".

Quy ước chung (không lặp lại ở từng dòng): chart Chart.js có "Phóng to · Ghép · Chia sẻ ảnh", nút "Bảng", "Tùy chỉnh", ⓘ (nguồn/lưu ý dữ liệu), chú giải bấm để ẩn/hiện, và dòng "Nguồn: …" ở chân. Mỗi sub-tab Bức tranh ngành mở đầu bằng dòng "Dữ liệu mới nhất: …" và dải thẻ KPI nhỏ; các mục gắn nhãn vị trí chuỗi giá trị ĐẦU VÀO / SẢN XUẤT / ĐẦU RA (riêng sub-tab 01 dùng nhãn theo chủ đề), đánh số x.y. Trang Hàng không dùng engine "pkg" (khung riêng, không có bộ chọn "Số kỳ" chung).

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Trả lời "một chuyến bay tạo doanh thu cho những ai và mỗi doanh nghiệp kiếm tiền từ đâu": chuỗi giá trị từ nguồn lực khai thác, hãng bay, hạ tầng và dịch vụ hỗ trợ đến khách hàng; rồi 7 mô hình kiếm tiền với công thức doanh thu, chi phí, chỉ tiêu vận hành. Sub-tab Triển vọng nêu ba biến sẽ quyết định kết quả các quý tới, số lấy tự động từ dữ liệu trên trang.
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | "Một chuyến bay tạo doanh thu cho những ai?" – Chuỗi giá trị ngành hàng không | Sơ đồ 3 khối + dải hạ tầng | Đầu vào · Nguồn lực khai thác (tàu bay, nhiên liệu, bảo dưỡng, nhân sự); Trung tâm: Hãng bay (HVN, VJC); Đầu ra · Nguồn cầu (hành khách, chủ hàng). Dải "Hạ tầng và dịch vụ hỗ trợ chuyến bay": Khai thác cảng (ACV), Phục vụ mặt đất (SGN), Nhà ga hàng hóa (SCS, NCT), Bán lẻ và ẩm thực (AST, SAS). Mỗi khối có liên kết "…›" nhảy tới chart liên quan (Giá nhiên liệu và tỷ giá, Doanh thu, biên và dòng tiền, Lưu lượng hành khách, Hàng hóa, Lượt khách qua cảng, Doanh thu dịch vụ, Sản lượng và doanh thu/tấn, Kết quả nhóm dịch vụ) | Bấm liên kết để chuyển sub-tab/mục tương ứng | Cường Anh Eco-Writer – Chuỗi giá trị ngành Hàng không; SHS – Ngành hàng không Việt Nam: Đón kỷ nguyên mới (tĩnh) |
| 1.1 | "Mô hình kiếm tiền" – 7 mô hình: hãng bay, cảng, nhà ga, dịch vụ; "Mỗi doanh nghiệp kiếm tiền từ đâu, biến nào quyết định biên?" – Mô hình kiếm tiền theo loại hình kinh doanh | Bảng ma trận 4 cột + 3 khối công thức | Hàng: Hãng bay truyền thống (HVN), Hãng bay chi phí thấp (VJC), Khai thác cảng (ACV), Phục vụ mặt đất (SGN), Nhà ga hàng hóa (SCS · NCT), Dịch vụ thương mại sân bay (SAS · AST), Suất ăn hàng không (NCS · MAS); cột: Sản lượng, vận hành · Doanh thu, lợi nhuận · Chi phí · Biến điều chỉnh, ngoại tệ, giao dịch đặc biệt. Khối 01 Động cơ doanh thu (vé = ASK × hệ số ghế × yield; hàng hóa = RTK × cước/tấn-km; phụ trợ = lượt khách × phụ trợ/khách); 02 Cấu trúc chi phí (nhiên liệu, đội tàu bay, bảo dưỡng, nhân công, phí sân bay; biên khai thác = LN khai thác ÷ doanh thu); 03 Chỉ tiêu vận hành (ASK, RPK, LF, Yield, RASK, CASK) | Liên kết "Theo dõi dữ liệu": Khách vận chuyển ›, Nhiên liệu, tỷ giá ›, Doanh thu, biên HVN › | SHS – Ngành hàng không Việt Nam: Đón kỷ nguyên mới; BCTC quý (WiData); Cục Hàng không – đội tàu |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| — | "Đánh giá ngành" (nhãn MINH HỌA) | Khối chấm điểm | "Chưa chấm điểm", "Trung lập"; "Luận điểm chính": "Chưa có luận điểm cho kỳ này."; chú giải Tích cực / Trung lập / Tiêu cực | Gọn / Đầy đủ | Chưa có nội dung |
| 1.1 | "Ba biến nào sẽ quyết định kết quả các quý tới?" (ghi "số mới nhất tự lấy từ dữ liệu trên trang") | 3 thẻ chữ có số | (1) Nhu cầu đi lại, nội địa và quốc tế: khách hãng Việt vận chuyển lũy kế, khách quốc tế đến bằng đường không, lượt khách qua ACV lũy kế; (2) Giá nhiên liệu bay và tỷ giá: jet fuel IATA toàn cầu, jet fuel EIA, tỷ giá trung tâm USD/VND; (3) Cung ghế và đội tàu bay: tàu bay đăng ký quốc tịch Việt Nam, lịch bay quốc tế theo mùa. Mỗi thẻ có "Hàm ý" và "Kiểm tiếp" kèm liên kết tới sub-tab Bức tranh ngành tương ứng | Liên kết sang Bức tranh ngành | Lấy từ các ô số của trang (Cục Hàng không, NSO, IATA, EIA, NHNN); không nhập tay riêng |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi theo chuỗi nhu cầu → cung ghế và cạnh tranh → chi phí nhiên liệu/tỷ giá → hạ tầng sân bay (ACV, Long Thành) → hàng hóa và dịch vụ sân bay → chính sách. Chú trọng hai nhóm chỉ tiêu: lượt khách (nội địa/quốc tế, hãng Việt/ACV) và chi phí nhiên liệu.
**Sub-tab:** 01 Nhu cầu vận tải · 02 Cung ghế, đội bay & cạnh tranh · 03 Nhiên liệu & tỷ giá · 04 Sân bay, công suất & capex ACV · 05 Hàng hóa & dịch vụ sân bay · 06 Chính sách

#### 2.1 Sub-tab "01 Nhu cầu vận tải"
Dải KPI: Khách vận chuyển nội địa (triệu khách, Q2/2026, so cùng kỳ) · Khách quốc tế đến bằng đường không (lượt, T11/2026).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | [NHU CẦU THỊ TRƯỜNG] "Tăng trưởng khách đến từ nội địa hay quốc tế?" – Khách vận chuyển nội địa và quốc tế (triệu khách) | Cột chồng 2 chuỗi | Nội địa, Quốc tế | Phạm vi: Toàn thị trường / Hãng Việt; Tần suất: Tháng / Quý / Năm | Cục Hàng không Việt Nam; tháng/quý/năm |
| 1.1b | Tăng trưởng khách vận chuyển so cùng kỳ (%) | Cột 2 chuỗi | Nội địa, Quốc tế | như trên | Cục Hàng không Việt Nam |
| 1.2 | [THỊ PHẦN VÀ KHẢ NĂNG CẠNH TRANH] "Hãng Việt có hưởng lợi từ tăng trưởng quốc tế?" – Thị phần quốc tế của hãng Việt (%) | Cột chồng 100% | Hãng Việt, Hãng nước ngoài | Kỳ lũy kế: Quý 1 / 6 tháng / 9 tháng / Cả năm | Cục Hàng không Việt Nam |
| 1.2b | Tăng trưởng khách quốc tế: hãng Việt so với toàn thị trường (% so cùng kỳ) | Cột 2 chuỗi | Toàn thị trường, Hãng Việt | Kỳ lũy kế (như trên) | Cục Hàng không Việt Nam |
| 1.3 | [KHAI THÁC CẢNG HÀNG KHÔNG] "Lượt khách qua cảng tăng từ phân khúc nào?" – Lượt khách thông qua cảng hàng không (triệu lượt) | Cột chồng 2 chuỗi | Nội địa, Quốc tế | Phạm vi: Toàn hệ thống / Hệ thống ACV; Hiển thị: Sản lượng / Cơ cấu 100%; Kỳ: 6 tháng / 9 tháng / 10 tháng / Cả năm | Cục Hàng không Việt Nam |
| 1.3b | Đóng góp tăng trưởng lượt khách qua cảng (triệu lượt) | Cột chồng (thác) 5 chuỗi | Chênh lệch nội địa, chênh lệch quốc tế giữa kỳ này và cùng kỳ năm trước | Phạm vi; Kỳ phân tích: 10T/2026 so 2025 / 6T/2026 so 2025 | Cục Hàng không Việt Nam |
| 1.4 | [THỊ TRƯỜNG NGUỒN] "Khách quốc tế đến Việt Nam tập trung ở thị trường nào?" – Khách quốc tế đến Việt Nam theo thị trường (nghìn lượt) | Bảng 13 thị trường × 18 tháng (Trung Quốc, Hàn Quốc, Đài Loan, Nhật Bản, Nga, Hoa Kỳ, Ấn Độ, Cam-pu-chia, Phi-li-pin, Úc, Ma-lai-xi-a, Xin-ga-po, Thái Lan) | Nghìn lượt hoặc % so cùng kỳ, T6/25–T11/26 | Nút "Nghìn lượt / So cùng kỳ (%)" | Cục Thống kê (NSO); tháng |
| 1.4b | Khách quốc tế đến bằng đường không | Cột + đường | Sản lượng và so cùng kỳ (%); Đến bằng đường không, Tổng khách quốc tế đến | Nút "Sản lượng / So cùng kỳ (%)" | Cục Thống kê (NSO); tháng |

#### 2.2 Sub-tab "02 Cung ghế, đội bay & cạnh tranh"
Dải KPI: Luân chuyển hành khách RPK (triệu HK.km, T11/2026) · Khách vận chuyển của hãng Việt (nghìn lượt, T11/2026), kèm so cùng kỳ.
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 2.1 | [ĐẦU VÀO · Đội tàu bay] "Đội tàu bay đang tăng hay giảm?" – Tàu bay: đăng ký, khai thác và theo hãng | Mốc thời gian + thanh theo hãng | Tàu bay đăng ký quốc tịch Việt Nam (20/12/2024, 15/12/2025, 22/09/2026, 15/10/2026), đang khai thác, dừng do lỗi động cơ; đội tàu theo hãng 15/10/2026 (Vietjet, Vietnam Airlines) × loại tàu (A320, A321, A330, A350, B787) | Rê chuột | Cục Hàng không – 10 tháng 2026 |
| 2.2 | [SẢN XUẤT · Chuyến bay, đúng giờ] "Hãng nào khai thác nhiều chuyến, bay đúng giờ?" – Tỷ lệ cất cánh đúng giờ theo hãng (% chuyến cất cánh đúng giờ) | Bảng + chart thanh ngang | Vietjet, Vietnam Airlines, Sun PhuQuoc Airways, VASCO, Vietravel Airlines, Pacific Airlines, Bamboo Airways; T3–T9/26 (không có T7) | — | Cục Hàng không – báo cáo thống kê đúng giờ, chậm, hủy chuyến (bảng); SHS (chart thanh) |
| 2.3 | [ĐẦU RA · Khách-km và thị phần] "Khách-km có tăng nhanh hơn số khách?" – Luân chuyển hành khách (RPK) và số khách của hãng Việt (triệu HK.km, nghìn lượt) | Cột + đường | Luân chuyển (triệu HK.km); Khách vận chuyển (nghìn lượt) | Nút "Giá trị / So cùng kỳ (%)" | Cục Thống kê; tháng |
| 2.4 | "Thị phần nội địa dịch chuyển về hãng nào?" – Thị phần nội địa theo hãng (% số lượt khách nội địa) | Cột chồng 4 chuỗi | Vietjet Air, Vietnam Airlines, Bamboo Airways, Pacific và các hãng khác | Kiểu: Cơ cấu 100% / Xu hướng (đường); Nhóm hãng: Gộp Pacific + khác / Chi tiết | BCTN Vietjet 2024, 2025; BCTN Vietnam Airlines; năm |

#### 2.3 Sub-tab "03 Nhiên liệu & tỷ giá"
Dải KPI: Giá nhiên liệu bay (USD/gallon, T11/2026) · Tỷ giá trung tâm USD/VND (T12/2026), kèm so cùng kỳ.
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 3.1 | [ĐẦU VÀO · Jet fuel và USD/VND] "Giá nhiên liệu bay và tỷ giá đang ở đâu?" – Giá nhiên liệu bay và tỷ giá USD/VND | 2 chart đường | Jet fuel giao ngay (USD/gallon; ngày mới nhất kèm bình quân quý đến ngày); Tỷ giá trung tâm USD/VND (NHNN) | — | EIA (jet fuel U.S. Gulf Coast); NHNN (tỷ giá trung tâm); ngày, mới nhất 08–09/12/2026 |
| — | [ĐẦU RA · Biên, nợ vay và mô hình kiếm tiền] "Biên lợi nhuận và nợ vay của hãng bay" (ghi "Cùng số với Tài chính ngành › 01") – Doanh thu và lợi nhuận theo quý từng mã (tỷ đồng); Nợ vay ròng (tỷ đồng) | 2 chart cột 3 chuỗi | Doanh thu thuần, LNST, biên ròng; nợ vay ròng, chi phí lãi vay của HVN, VJC, ACV | Chọn mã HVN / VJC / ACV | BCTC hợp nhất quý (WiData); quý |
| — | "Nhiên liệu, thuê tàu, bảo dưỡng trong biên khai thác" (ghi "Cùng số với Tổng quan ngành › Mô hình kiếm tiền") | Lặp lại bảng mô hình kiếm tiền | Như mục 1.1 của Tổng quan ngành | — | SHS; BCTC quý (WiData); Cục Hàng không |

#### 2.4 Sub-tab "04 Sân bay, công suất & capex ACV"
Dòng "Dữ liệu mới nhất: 25/11/2026"; không có thẻ KPI.
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 4.1 | [ĐẦU VÀO · Long Thành và capex ACV] "Long Thành đã làm được bao nhiêu?" – Tiến độ dự án thành phần 3 Long Thành (%) | 2 thanh tiến độ + số | Giá trị hợp đồng theo khối lượng thực hiện (76.953,8 tỷ đồng, 88,63%); giải ngân (49.507,3 tỷ đồng, 57%); số đến 25/11/2026 | — | Báo Chính phủ – họp về Long Thành |
| 4.2 | "ACV đang chi đầu tư bao nhiêu, dòng tiền có đủ bù?" – ACV: XDCB dở dang, chi đầu tư và CFO sau capex (tỷ đồng) | Cột + đường 4 chuỗi | XDCB dở dang (số dư), chi đầu tư TSCĐ trong quý, CFO, CFO − capex | — | BCTC hợp nhất quý (WiData); quý |
| 4.3 | [SẢN XUẤT · Mạng cảng và công suất] "Các cảng nằm đâu, ai khai thác?" – Bản đồ cảng hàng không Việt Nam | Bản đồ 3 miền (Miền Bắc 4 cảng đang khai thác + 1 ngoài ACV; Miền Trung 12; Miền Nam 6 + 1 đang xây dựng) | Mã IATA từng cảng; ACV khai thác / Ngoài ACV / Đang xây dựng (viền rỗng) | Phóng to/thu nhỏ từng bản đồ; rê chuột xem số đã xác minh | SHS – Ngành hàng không Việt Nam: Đón kỷ nguyên mới (tr. 20, 25, 27, 28); ACV – hệ thống cảng hàng không; nền bản đồ Natural Earth 1:10m; tọa độ gần đúng, chỉ để vẽ điểm |
| 4.4 | [ĐẦU RA · Lượt khách, hàng qua ACV] "Lưu lượng qua ACV tăng bao nhiêu, quốc tế hay nội địa?" – Lượt khách qua hệ thống cảng ACV (triệu lượt) | Cột 3 chuỗi | Nội địa, Quốc tế, Tổng | Nút "Hành khách / Hàng hóa" | ACV – Báo cáo thường niên 2023 (WiData); theo năm |
| 4.4b | Lượt khách qua mọi cảng (Cục Hàng không) (ghi "Cùng số với Nhu cầu vận tải › 3.1"): Lượt khách thông qua cảng hàng không; Đóng góp tăng trưởng lượt khách qua cảng | 2 chart cột chồng | Như 1.3 và 1.3b của sub-tab 01 | Như 1.3 và 1.3b | Cục Hàng không Việt Nam |

#### 2.5 Sub-tab "05 Hàng hóa & dịch vụ sân bay"
Dải KPI: Hàng hóa vận chuyển đường hàng không (nghìn tấn, T11/2026) · Sản lượng hàng qua nhà ga SCSC quốc tế (tấn, Q3/2026) · SCS doanh thu trên tấn (nghìn đồng/tấn, Q3/2026).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 5.1 | [ĐẦU VÀO · Hàng hãng chở, hàng qua cảng] "Hàng hóa hàng không tăng ở lớp nào?" – Hàng hóa thông qua cảng hàng không (triệu tấn) | Cột 3 chuỗi | Nội địa, Quốc tế, Tổng | — | Cục Hàng không / báo dẫn Cục HK; theo năm |
| 5.1b | Hàng hóa vận chuyển đường hàng không (nghìn tấn) | Cột | Sản lượng và so cùng kỳ (%) | Nút "Sản lượng / So cùng kỳ (%)" | Cục Thống kê; tháng |
| 5.2 | [SẢN XUẤT · Nhà ga hàng hóa xử lý] "Nhà ga SCSC xử lý bao nhiêu, thu bao nhiêu trên mỗi tấn?" – Sản lượng hàng qua nhà ga SCSC (tấn) | Cột 2 chuỗi | Quốc tế, Nội địa | — | SCSC – Bản tin nhà đầu tư / BCTN; quý |
| 5.2b | SCS: doanh thu trên tấn hàng (nghìn đồng/tấn) | Cột | Doanh thu thuần ÷ sản lượng (chỉ tiêu dẫn xuất) | — | BCTC quý SCS (WiData); quý |
| 5.3 | [ĐẦU RA · Doanh thu dịch vụ sân bay] "Doanh nghiệp dịch vụ sân bay tăng trưởng ra sao?" – Doanh thu và biên của dịch vụ sân bay (tỷ đồng, %) | Cột 5 chuỗi | Doanh thu thuần, LNST, biên ròng, thuế TNDN | Chọn mã SCS, NCT, SGN, AST, SAS | BCTC hợp nhất quý (WiData); quý |

#### 2.6 Sub-tab "06 Chính sách"
Dòng "Dữ liệu mới nhất: 02/12/2026". Ba nhóm con: "1. Nhiên liệu & thuế", "2. Sân bay Long Thành", "3. Giá vé & khách quốc tế". Mỗi mục có nhãn hiệu lực, câu kết luận, chart, khối tác động (▲ ▼ ←), kênh (Chi phí, Biên gộp, Doanh thu, Sản lượng, Giá vé bình quân, Yield…), mã cổ phiếu (HVN, VJC, ACV, SAS, NCT) và "Giải thích & căn cứ".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | "Thuế nhiên liệu bay đang ở mức nào và ưu đãi hết hạn khi nào?" (Hết hạn 31/12/2026) – Thuế áp lên nhiên liệu bay nhập khẩu năm 2026 | Dòng thời gian | Thuế nhập khẩu 7% → 0% (Nghị định 72/2026, từ 9/3); thuế bảo vệ môi trường 0 đồng/lít (từ 12/4); gia hạn NQ 43/2026 đến 31/12/2026 | Rê chuột xem căn cứ | Cục Hàng không Việt Nam (bài 1/10/2026); IATA Fuel Price Monitor |
| 1.2 | "Phụ thu nhiên liệu cho vé nội địa được đề xuất từ ngưỡng nào, khi Jet A1 đang cao gần gấp đôi?" (Đề xuất) – Giá nhiên liệu bay so với ngưỡng phụ thu đề xuất | Thang giá ngang (USD/thùng) | Dải nền 90 → ngưỡng phụ thu 100; mốc kế hoạch Vietnam Airlines 120, giá giao ngay 148, IATA châu Á – Thái Bình Dương 175,4, Jet A1 giữa tháng 9 184, IATA toàn cầu 190,2 | Rê chuột | Tuổi Trẻ (đề xuất của Cục Hàng không, 23/4/2026); Người Quan Sát; Gulf News (IATA); Reuters qua The Star |
| 2.1 | "Long Thành dự kiến mở cửa 24/12: còn những bước nào, và mở với bao nhiêu chuyến mỗi tuần?" (Dự kiến 24/12/2026) – Lộ trình đến ngày khai thác; Số chuyến bay tối đa mỗi tuần khi mở cửa | Dòng thời gian theo tháng + thanh 2 chuỗi | Thử nghiệm vận hành toàn diện (Đợt 1–3) → khai thác thương mại 24/12; tối đa 366 chuyến/tuần (nội địa 322, quốc tế 44) | Rê chuột | Cục Hàng không Việt Nam (30/10/2026); CafeF (5/10/2026) |
| 2.2 | "Khách quốc tế trả phí phục vụ tại Long Thành gấp mấy lần khách nội địa?" – Giá dịch vụ phục vụ hành khách tại Long Thành | Cột 2 chuỗi (nghìn đồng/khách, chưa VAT) | Nội địa 90,9; quốc tế 25 USD ≈ 641 nghìn đồng theo tỷ giá trung tâm bình quân T11/2026 | Có thanh công cụ chart | Bộ Xây dựng qua Cục Hàng không (2/10/2026); NHNN (tỷ giá trung tâm) |
| 3.1 | "Cục Hàng không yêu cầu không để giá vé 'tăng nhanh, giảm chậm': vé Tết 2027 đang ở đâu?" – Vé một chiều thấp nhất TP.HCM – Hà Nội ngày 28 Tết 2027; Chỗ mở bán cho Tết 2027 | 2 chart cột | Vietjet 2,8 → 3,2 triệu đồng, Vietnam Airlines 3,7; chỗ mở bán Vietjet 3,1 triệu (+6%), Vietnam Airlines 3,7 triệu (+11%) | Rê chuột | Báo Văn hóa (23/9 và 28/10/2026) |
| 3.2 | "Miễn thị thực đang mở cho bao nhiêu thị trường, và khách quốc tế đến bằng đường không tăng thế nào?" – Thời hạn các nghị quyết miễn thị thực; Khách quốc tế đến bằng đường hàng không, 10 tháng đầu năm | Dòng thời gian + cột 3 năm | NQ 44/2025 (12 nước), NQ 229/2025 (12 nước châu Âu), NQ 325/2026; khách 10T/2024, 10T/2025, 10T/2026 | Rê chuột | Chính phủ (Nghị quyết 44, 229, 325/NQ-CP); KPMG Việt Nam; VietnamPlus; Cục Thống kê (NSO) |

### 3. Luồng dữ liệu
- Chuỗi tháng tự động: `data/raw/public/nso-monthly.json` (`scripts/fetch_nso.py`: khách vận chuyển, luân chuyển, hàng hóa hàng không, khách quốc tế đến theo đường không và theo thị trường), tỷ giá trung tâm USD/VND từ `sbv-monthly.json` (`fetch_sbv.py`); NSO ghi số "ước tính" cho tháng báo cáo, workbook tháng sau thay bằng "sơ bộ".
- Jet fuel: EIA (U.S. Gulf Coast kerosene-type, USD/gallon, ngày và tháng) tải khi chạy `scripts/build_aviation_data.py`; lỗi tải thì giữ bản trước. Ba bước tạo `data/aviation-data.js` (window.AVIATION_DATA) chạy tự động trong workflow `refresh-data.yml` (07:30 và 15:30 hằng ngày).
- Số đọc tay từ bài công bố/PDF (Cục Hàng không, đội tàu, Long Thành, on-time…): `data/aviation/observations.json` (mỗi dòng có metric, kỳ, tần suất, giá trị, đơn vị, nguồn, trạng thái, ngày kiểm, trích dẫn) và `data/aviation/airports.json`; không suy tháng từ lũy kế trừ khi ghi "tính từ lũy kế"; YoY chỉ giữ khi nguồn công bố.
- BCTC hợp nhất theo quý (HVN, VJC, ACV, SCS, NCT, SGN, AST, SAS): VNDirect finfo qua `scripts/fetch_aviation_financials.py` → `build_aviation_financials.py` → `data/aviation-financials.js`; hiển thị nhãn nguồn "WiData". Định giá: `build_aviation_valuation.py` → `data/aviation-valuation.js`; số vận hành nhập tay `data/aviation-manual.js`; chính sách `build_aviation_policy.py`; tin `build_aviation_news.py`.
- Chỉ tiêu dẫn xuất: % so cùng kỳ (từ chuỗi gốc khi nguồn không công bố); SCS doanh thu/tấn = doanh thu thuần ÷ sản lượng; biên ròng = LNST ÷ doanh thu; CFO − capex; bình quân quý đến ngày của jet fuel và tỷ giá; số trên thẻ "Ba biến" lấy tự động từ các ô số của trang.
- Triển vọng/chu kỳ: `data/cycle/aviation.js`, `aviation-research.js`; thẻ Triển vọng dựng từ `Hang-khong/app/outlook-config.js`.

### 4. Ghi chú quan sát
- Sub-tab "Triển vọng": khối "Đánh giá ngành" nhãn MINH HỌA, "Chưa chấm điểm", "Chưa có luận điểm cho kỳ này."
- Ngành chưa có Triển vọng riêng của engine nên thẻ "Ba biến nào sẽ quyết định kết quả các quý tới?" do `outlook-config.js` dựng (theo DASHBOARD_WORKFLOW).
- Sub-tab 03 và 04 lặp lại nội dung nơi khác (trang ghi "Cùng số với …"): biên và nợ vay hãng bay (Tài chính ngành › 01), bảng mô hình kiếm tiền (Tổng quan ngành), lượt khách qua cảng (Nhu cầu vận tải › 3.1). Chart lượt khách qua cảng hiện ở cả sub-tab 01 và 04.
- Sub-tab 04 không có thẻ KPI. Tổng quan ngành không có bộ chọn "Số kỳ" như Cảng/Vận tải biển.
- Bảng đúng giờ (2.2) thiếu cột tháng T7/26 (chỉ có T3, T4, T5, T6, T8, T9/26).
- Bản đồ cảng hàng không ghi rõ tọa độ gần đúng, chỉ dùng vẽ điểm; số khách, hàng hóa, công suất chỉ ghi khi có nguồn và kỳ.
- Số lượt khách qua ACV (4.4) lấy từ Báo cáo thường niên 2023 (kỳ cũ hơn các mục khác); tàu bay đăng ký 15/12/2025 và 30/06/2026 "chỉ có số khai thác".

---

## D4. Nông nghiệp

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Số mã niêm yết (18 mã) · Vốn hóa ngành (nghìn tỷ đ) · P/E trung vị (kèm trung bình 5 năm) · P/B trung vị (kèm trung bình 5 năm) · dòng nguồn "WiData · ngày cập nhật". Ngay dưới là công tắc "Phạm vi": **Trồng trọt** (mặc định) / **Nông–lâm–thủy sản**, đổi bộ ô số của tab Tổng quan (xem 1.0).

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Mở bằng dải ô số theo phạm vi đã chọn, rồi đi từ bản đồ chuỗi giá trị 9 nông sản (ai kiếm tiền ở khâu nào, biến số nào quyết định lợi nhuận), sang bối cảnh tăng trưởng GDP ngành, sang lối vào các ngành con có dashboard riêng. Sub-tab thứ hai là "Triển vọng": khung đánh giá ngành (chưa chấm điểm), ba luận điểm cần kiểm chứng và bảng giả thuyết cạnh tranh cùng lịch công bố dữ liệu.
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.0 Dải ô số (hiện ở cả hai sub-tab, theo phạm vi)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Ô số Trồng trọt (6 ô) | KPI | Sản lượng lúa 2025; sản lượng cà phê 2025; xuất khẩu nông sản 10T/2026; xuất khẩu rau quả 10T/2026; xuất khẩu gạo 10T/2026; giá NNVL sản phẩm NLTS 9T/2026 (kèm % so cùng kỳ) | Công tắc "Phạm vi" | Cục Thống kê (Niên giám 2025, thông cáo KTXH quý IV/2025, thông cáo giá 9T/2026); Bộ NN&MT bản tin thương mại 10T/2026 · năm / tháng |
| – | Ô số Nông–lâm–thủy sản (5 ô) | KPI | GTTT nông lâm thủy sản 2025 (kèm tỷ trọng GDP); xuất khẩu NLTS 10T/2026; thặng dư thương mại NLTS; thịt lợn hơi 2025; gỗ khai thác 10T/2026 | Công tắc "Phạm vi" | Cục Thống kê; Bộ NN&MT · năm / tháng |

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | Ngành trồng trọt kiếm tiền ở khâu nào, ai tham gia, biến số nào quyết định lợi nhuận? (Chuỗi giá trị nông nghiệp Việt Nam · 9 nông sản) | Sơ đồ ma trận chuỗi giá trị | Thanh đầu vào chung (Giống cây trồng, Phân bón, Thuốc BVTV, Đất & nước, Cơ giới hóa, Vốn); 9 nông sản (Lúa gạo, Cà phê, Cao su, Rau quả, Hạt điều, Hồ tiêu, Mía đường, Sắn, Chè). Chọn một nông sản mở sơ đồ 4 công đoạn (Sản xuất, Thu mua, Chế biến, Tiêu thụ), mã niêm yết theo từng công đoạn (có nhãn UPCoM, "hủy ĐKGD"), thành phẩm, phụ phẩm, biến số chính; thanh hạ tầng hỗ trợ (vận tải, kho lạnh, kiểm định, tài trợ thương mại, bảo hiểm, R&D giống). Mỗi nông sản có 3 ô số riêng (ví dụ lúa gạo: sản lượng 2025, xuất khẩu lũy kế, giá gạo VN 5%) | Ba chế độ: Tổng quan / Theo doanh nghiệp / Theo biến số; bấm nông sản để mở chi tiết | Cục Thống kê (Niên giám 2025), Cục Hải quan, World Bank Pink Sheet, doanh nghiệp theo BCTC/báo cáo thường niên · cấu trúc chuỗi nhập tay, ô số lấy từ dữ liệu tự động |
| 0.2 | Nông nghiệp, lâm nghiệp tăng trưởng bao nhiêu? | Chart cột | Tăng trưởng giá trị tăng thêm 2025 theo khu vực (% so năm trước, giá so sánh) | Nút Phóng to / Ghép / Chia sẻ ảnh | Cục Thống kê · thông cáo KTXH quý IV và năm 2025 · năm |
| 0.3 | Ngành con nào có dashboard riêng? | Thẻ chữ dẫn link (6 thẻ) | Chăn nuôi, Cao su, Đường, Phân bón, Sữa, Bán lẻ (mỗi thẻ một dòng mô tả) | Bấm để sang dashboard ngành | (không ghi nguồn) |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Đánh giá ngành | Thẻ đánh giá (thang Tích cực – Trung lập – Tiêu cực) | Nhãn "MINH HỌA", "Chưa chấm điểm", mặc định Trung lập, "Kỳ đánh giá: Chờ analyst cập nhật", ngày cập nhật | Chuyển Gọn / Đầy đủ | Cấu hình `sector-assessment/agri.json`; cập nhật 30/11/2026 |
| – | Luận điểm cần kiểm chứng (3 thẻ) | Thẻ chữ | Cà phê (lượng tăng, kim ngạch giảm, đơn giá hàm ý giảm ~20%); Gạo (FOB Việt Nam thấp hơn Thái Lan, tồn cuối USDA); Rau quả (tăng nhưng phụ thuộc Trung Quốc). Mỗi thẻ: hai giả thuyết, số liệu, catalyst/kiểm chứng, nguồn, link "Xem …" sang chart liên quan | Chuyển Gọn / Đầy đủ | Bộ NN&MT 08/11/2026; World Bank Pink Sheet; USDA GAIN · khung do AI dựng, chưa phải quan điểm analyst |
| 2.1 | Giả thuyết nào giải thích số mới nhất, kiểm bằng gì? | Bảng | Cột: Mặt hàng · Câu hỏi · Giả thuyết 1 · Giả thuyết 2 · Bằng chứng phân biệt · Kỳ xác nhận · Dấu hiệu sai; 4 hàng (Cà phê, Lúa gạo, Rau quả, Mía đường) | – | Bộ NN&MT; World Bank Pink Sheet · theo số 30/11/2026 |
| 2.2 | Dữ liệu nào sắp công bố? | Bảng lịch | Cột: Nguồn · Lịch công bố · Kiểm chứng gì · Xem; 6 hàng (Cục Thống kê, World Bank, Hải quan, Bộ NN&MT, USDA, BCTC quý) | Link "Mở →" | Trang lịch của từng nguồn; kỳ trước lấy từ ngày đăng thực tế |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi từ tổng quan xuất khẩu và giá NNVL của cả ngành, xuống sản xuất theo cây và vùng, giá đầu vào và giá nông sản thế giới, xuất nhập khẩu (lượng – giá – thị trường), cân đối cung cầu gạo/cà phê, rồi chăn nuôi – lâm nghiệp, và kết thúc bằng chính sách. Mỗi sub-tab mở bằng dải ô số (có bộ chọn "Số kỳ" 3 / 5 / 8 / 10 / Tất cả ở các sub-tab 03, 04) và dòng "Dữ liệu mới nhất".
**Sub-tab:** 01 Toàn ngành · 02 Sản xuất & vùng · 03 Giá & đầu vào · 04 Xuất nhập khẩu · 05 Cung cầu & mùa vụ · 06 Chăn nuôi · lâm nghiệp · 07 Chính sách

#### 2.1 Sub-tab "01 Toàn ngành" (dữ liệu mới nhất: 08/11/2026 Bộ NN&MT 10T/2026; 03/10/2026 giá NNVL)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Dải ô số (4 ô) | KPI | Xuất khẩu 10T/2026 theo nhóm của Bộ (nông sản); kim ngạch 10T/2026 so cùng kỳ (rau quả); kim ngạch 10T/2026 (rau quả); chỉ số giá NNVL 9T/2026 (cây lấy củ có chất bột). Mỗi ô ghi "lớn nhất trong nhóm" | – | Bộ NN&MT; Cục Thống kê · tháng |
| 1.1 | Xuất khẩu nông sản, lâm sản tăng nhờ nhóm nào? | Chart cột | Xuất khẩu 10T/2026 theo nhóm của Bộ NN&MT (tỷ USD, % so cùng kỳ trong nhãn) | Phóng to / Ghép / Chia sẻ ảnh | Bộ NN&MT · bản tin thương mại NLTS 10 tháng 2026 · tháng |
| 1.2 | Mặt hàng nào kéo tăng, mặt hàng nào kéo giảm? | 2 chart cột | (a) Kim ngạch 10T/2026 so cùng kỳ theo mặt hàng (%); (b) Kim ngạch 10T/2026 theo mặt hàng (tỷ USD) | – | Bộ NN&MT · như trên |
| 1.3 | Sản lượng cây trồng 2025 tăng ở đâu? | Chart cột | Sản lượng 2025 so năm trước theo cây (%), cây có công bố tốc độ | Phóng to / Ghép / Chia sẻ ảnh | Cục Thống kê · thông cáo KTXH quý IV/2025 (05/01/2026) · năm |
| 1.4 | Giá nguyên liệu nông sản tăng ở nhóm nào? | Chart cột | Chỉ số giá NNVL sản phẩm NLTS 9T/2026 (% so cùng kỳ; nguồn chỉ công bố tốc độ tăng) | Phóng to / Ghép / Chia sẻ ảnh | Cục Thống kê · thông cáo giá tháng 9/2026 |

#### 2.2 Sub-tab "02 Sản xuất & vùng" (20/10/2026 tiến độ vụ; 30/06/2026 Niên giám 2025)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Ô số | KPI | Sản lượng lúa 2025 theo vụ (đông xuân) | – | Cục Thống kê |
| 2.1 | Sản lượng lúa 2025 là bao nhiêu, theo bản nào? | Bảng so sánh bản công bố | Sản lượng, diện tích gieo trồng, năng suất theo thông cáo 05/01/2026, Niên giám 30/06/2026 và "bản có hiệu lực" theo ngày | Chọn ngày "Tính đến" | Cục Thống kê · thông cáo và Niên giám 2025 |
| 2.2 | Sản lượng lúa đổi vì diện tích hay năng suất? | Chart phân rã (cột) | Phân rã thay đổi sản lượng lúa theo niên vụ: ΔQ = ΔDT×NS₀ + DT₀×ΔNS + ΔDT×ΔNS (triệu tấn) | Chọn niên vụ: 2024/25→2025/26; 2025/26→2026/27 (dự báo) | USDA FAS · GAIN Grain and Feed Quarterly VM2026-0045 · quý |
| 2.3 | Cây hàng năm nào chiếm nhiều đất, cho nhiều sản lượng? | Bảng | Cây (lúa, ngô, rau, khoai lang, lạc, đậu tương) × diện tích gieo trồng · sản lượng · năng suất (tự tính = sản lượng ÷ diện tích) | – | Cục Thống kê · 2025 |
| 2.4 | Vụ nào đóng góp nhiều nhất cho sản lượng lúa? | Chart cột + bảng | (a) Sản lượng lúa 2025 theo vụ (triệu tấn), kèm ghi chú tổng bốn vụ lệch tổng năm do làm tròn; (b) bảng tiến độ vụ mùa và thu đông 2026 đến 20/10 (diện tích gieo cấy, đã thu hoạch, so cùng kỳ, tiến độ %) | – | Cục Thống kê · thông cáo 05/01/2026; báo cáo KTXH 10T/2026 |
| 2.5 | Tỉnh trọng điểm chiếm bao nhiêu sản lượng cả nước? | Bảng theo tỉnh | Vùng trọng điểm (địa giới 34 tỉnh); mỗi dòng cây/chỉ tiêu: diện tích, diện tích cho sản phẩm, sản lượng, so 2024, tỷ trọng cả nước (18 dòng: lúa, ngô, sắn, mía, cà phê, cao su, hồ tiêu, sầu riêng, thịt lợn hơi, gỗ…) | Chọn tỉnh (Đắk Lắk có số; Lâm Đồng, Gia Lai, An Giang, Đồng Tháp, Cần Thơ ghi "chưa có số") | Thống kê Đắk Lắk · tình hình KTXH 2025; Cục Thống kê · năm |

#### 2.3 Sub-tab "03 Giá & đầu vào" (T11/2026 World Bank 02/12/2026; T11/2026 FAO)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Dải ô số (6 ô) | KPI | Urê; DAP; benchmark thấp nhất / cao nhất dải 5 năm 2021–2025; cà phê Robusta; gạo Việt Nam 5% (kèm % so cùng kỳ) | Bộ chọn "Số kỳ" 3/5/8/10/Tất cả | World Bank Pink Sheet; FAO GIEWS FPMA · tháng |
| 3.1 | Chi phí đầu vào đang tăng hay giảm? | Chart đường (chỉ số 100) | Giá đầu vào quốc tế: Urê, DAP, Kali, Ngô, Khô đậu, Lúa mì, Brent; gốc 100 = tháng đầu khung | 3 năm / 5 năm / Từ 2010; Tải CSV; Bảng; Tùy chỉnh | World Bank · Pink Sheet · tháng |
| 3.2 | Giá nông sản thế giới đang ở đâu so với mùa vụ các năm trước? | Chart dải mùa vụ | Chọn 1 trong 27 benchmark (cà phê, chè, ca cao, dầu, ngô, gạo Thái/VN, đường, cao su, bông, phân bón…): dải thấp nhất – cao nhất 2021–2025 và đường 2025, 2026 | Chọn mặt hàng; Mùa vụ / 3 năm / 10 năm; Tải CSV; Bảng; Tùy chỉnh | World Bank · Pink Sheet · bình quân tháng |
| 3.3 | Giá Robusta và Arabica đi cùng chiều không? | Chart đường | Robusta, Arabica (USD/kg) | Bảng; Tùy chỉnh | World Bank · Pink Sheet · tháng |
| 3.4 | Gạo Việt Nam đắt hay rẻ hơn Thái Lan, Ấn Độ, Pakistan? | 2 chart đường | (a) Giá xuất khẩu gạo theo xuất xứ: VN 5%, VN 25%, Thái 5%, Ấn 25%, Pakistan 25% (USD/tấn); (b) Chênh gạo VN 5% − Thái 5% | Tải CSV; Bảng; Tùy chỉnh | FAO GIEWS FPMA · bình quân tháng của báo giá tuần |
| 3.5 | Giá gạo trong nước có đi cùng giá xuất khẩu không? | Chart đường | Gạo 5% tấm bán buôn ĐBSCL theo tỉnh: An Giang, Đồng Tháp, Bạc Liêu (đồng/kg) | Phóng to / Ghép / Chia sẻ ảnh; Bảng; Tùy chỉnh | FAO GIEWS FPMA · tháng |

#### 2.4 Sub-tab "04 Xuất nhập khẩu" (T11/2026 Hải quan; 08/11/2026 Bộ NN&MT)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Dải ô số (6 ô) | KPI | Lượng, đơn giá, kim ngạch xuất khẩu (gạo); đơn giá xuất khẩu cà phê; nhập khẩu ngô; nhập khẩu lúa mì (kèm % so cùng kỳ) | Số kỳ | Cục Hải quan · tháng |
| 4.1 | Kim ngạch đổi do lượng hay do đơn giá? | 3 chart theo tháng chung trục thời gian | Lượng, đơn giá, kim ngạch xuất khẩu từ 2019; đơn giá = trị giá ÷ lượng | Chọn nhóm: Cà phê, Gạo, Hạt điều, Hạt tiêu, Chè, Sắn, Cao su, Rau quả; Tải CSV; Bảng; Tùy chỉnh | Cục Hải quan · tháng |
| 4.2 | Cà phê 10 tháng: lượng tăng 18,7% sao kim ngạch giảm 5%? | 2 chart cầu nối | (a) Cầu nối kim ngạch cà phê 10T/2025→10T/2026 (tỷ USD); (b) cầu nối theo tháng, tháng mới nhất so cùng tháng năm trước. ΔV = lượng + giá + tương tác | Chọn mặt hàng ở 4.1 | Bộ NN&MT bản tin 10T/2026; Cục Hải quan |
| 4.3 | Lũy kế từ đầu năm: mặt hàng nào tăng nhờ lượng, mặt hàng nào nhờ giá? | Bảng | Xuất khẩu 11T/2026: trị giá, Δ so cùng kỳ, lượng, đơn giá, đóng góp do lượng / do giá / tương tác (13 nhóm hàng; nhóm không có lượng ghi "không có lượng") | Tải CSV | Cục Hải quan · tháng |
| 4.4 | Đơn giá xuất khẩu đi theo giá thế giới hay lệch đi? | Chart đường | Đơn giá xuất khẩu Hải quan so với benchmark: cà phê so Robusta (World Bank), gạo so FAO VN 5% | Cà phê / Gạo; Bảng; Tùy chỉnh | Cục Hải quan; World Bank; FAO · tháng |
| 4.5 | Rau quả phụ thuộc thị trường Trung Quốc tới mức nào? | Chart cơ cấu | Cơ cấu thị trường xuất khẩu rau quả 10T/2026: Trung Quốc 64,8% (≈ 5,39 tỷ USD), thị trường khác 35,2% "chưa tách" | – | Bộ NN&MT · bản tin 10T/2026 |
| 4.6 | Tháng 4/2026: nhóm hàng nào xuất, nhập nhiều nhất và đơn giá ra sao? | Bảng | Biểu 2X/2N: lượng, trị giá, đơn giá tháng 4; trị giá 4T, so cùng kỳ, lượng so cùng kỳ (12 nhóm; dòng con Sắn tách riêng) | Xuất khẩu / Nhập khẩu | Cục Hải quan · biểu 2X, 2N tháng 4/2026 (sơ bộ) |
| 4.7 | Nhập khẩu nguyên liệu đầu vào đang tăng hay giảm? | Chart đường | Nhập khẩu theo tháng (triệu USD) | Chọn Ngô, Lúa mì, Đậu tương, Điều thô, Phân bón, Thuốc BVTV, Thức ăn gia súc & NL, Sắn, Bông, Sữa & SP sữa; Bảng; Tùy chỉnh | Cục Hải quan · tháng |

#### 2.5 Sub-tab "05 Cung cầu & mùa vụ" (19/10/2026 USDA GAIN; PSD cà phê 10/12/2026)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 5.1 | Cân đối gạo Việt Nam: nguồn cung đi đâu? | Chart cột xếp chồng | Tồn đầu + sản xuất + nhập = xuất + tiêu dùng & hao hụt + tồn cuối (triệu tấn quy gạo xay xát), 3 niên vụ 2024/25 (ước), 2025/26 (ước), 2026/27 (dự báo) | Phóng to / Ghép / Chia sẻ ảnh | USDA FAS · GAIN Grain and Feed Quarterly VM2026-0045 |
| 5.2 | Tồn kho gạo cuối vụ đang mỏng đi hay dày lên? | Chart cột + đường | Tồn cuối (triệu tấn) và tỷ lệ tồn / (tiêu dùng + xuất khẩu) hoặc tồn / tổng sử dụng | Chọn mẫu số: Tổng sử dụng / Tiêu dùng nội địa; Bảng; Tùy chỉnh | USDA · như trên |
| 5.3 | Sản lượng lúa theo Cục Thống kê và USDA khác nhau thế nào? | Bảng | Nguồn, kỳ, diện tích, năng suất, sản lượng, trạng thái (5 dòng: 2 bản Cục Thống kê, 3 niên vụ USDA) | – | Cục Thống kê Niên giám 2025; USDA |
| 5.4 | Sản lượng và xuất khẩu cà phê Việt Nam theo niên vụ ra sao? | Chart cột | Sản xuất, xuất khẩu, tồn cuối (nghìn bao 60 kg, niên vụ tháng 10–tháng 9) | Phóng to / Ghép / Chia sẻ ảnh; Bảng; Tùy chỉnh | USDA FAS PSD Online · năm |
| 5.5 | Giá lương thực thế giới đang ở mức nào? | Chart cột (một kỳ) | FAO Food Price Index và All Rice Price Index tháng 10/2026 (điểm, 2014–2016 = 100); ghi "một kỳ (chuỗi tháng chưa nạp)" | Phóng to / Ghép / Chia sẻ ảnh | FAO · tháng |

#### 2.6 Sub-tab "06 Chăn nuôi · lâm nghiệp" (30/06/2026 Niên giám; 10T/2026 Cục Thống kê)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Ô số | KPI | Sản lượng thịt hơi xuất chuồng 2025 (thịt lợn hơi) | – | Cục Thống kê |
| 6.1 | Thịt hơi xuất chuồng 2025 tăng ở loài nào? | Chart cột | Sản lượng thịt hơi theo loài (nghìn tấn thịt hơi, % so 2024 trong nhãn) | Phóng to / Ghép / Chia sẻ ảnh | Cục Thống kê · Niên giám 2025 |
| – | Thẻ dẫn "Dashboard ngành Chăn nuôi →" | Thẻ link | Giá heo hơi, thức ăn, tổng đàn, doanh nghiệp | Bấm để sang dashboard | – |
| 6.2 | Khai thác gỗ và trồng rừng mới đang đi thế nào? | Bảng | Rừng trồng mới tập trung (nghìn ha), gỗ khai thác (nghìn m³): 2025 (thông cáo và Niên giám) và 10T/2026, kèm so cùng kỳ | – | Cục Thống kê · thông cáo 2025, Niên giám 2025, báo cáo KTXH 10T/2026 |

#### 2.7 Sub-tab "07 Chính sách" (rà ngày 02/12/2026)
Ba nhóm (nút), mỗi nhóm gồm 2–3 mô-đun cùng khuôn: câu hỏi, đoạn kết luận, một chart/sơ đồ nhỏ, chuỗi tác động (nông hộ/doanh nghiệp, chiều ▲▼), các biến chịu ảnh hưởng, mã niêm yết liên quan, mục "Giải thích & căn cứ".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | Miễn thuế sử dụng đất nông nghiệp kéo dài đến bao giờ, nông hộ giữ lại bao nhiêu mỗi năm? | Dải thời gian + số | Các đợt miễn thuế 2003–2030 (NQ 15/2003 … NQ 216/2025), số thuế được miễn (bình quân 2001–2010 so ba năm gần đây) | Nhóm "1. Đất, vốn & vùng lúa" | Quốc hội; Bộ Tài chính; báo chí |
| 1.2 | Nông hộ, hợp tác xã được vay không cần tài sản bảo đảm tối đa bao nhiêu? | Chart khoảng (thang log) | Hạn mức trước/sau NĐ 156/2025 cho cá nhân hộ, tổ hợp tác, chủ trang trại, HTX | như trên | Chính phủ NĐ 156/2025; NHNN |
| 1.3 | Đề án 1 triệu ha lúa chất lượng cao, phát thải thấp đã đi được bao xa? | Chart cột ngang + 4 chỉ số | Diện tích đạt, mục tiêu, đăng ký, đề xuất; kết quả mô hình (giống, chi phí, phân bón, năng suất); mã TAR, LTG, VSF, NSC | như trên | Bộ NN&MT; báo chí |
| 2.1 | Philippines dừng rồi mở lại nhập gạo làm gạo Việt mất bao nhiêu? | Chart thuế + cột | Thuế nhập khẩu gạo Philippines, giai đoạn dừng nhập, nhập khẩu 2024 vs 2025 | Nhóm "2. Xuất khẩu gạo" | Bộ NN Philippines; Philstar; Báo Đầu tư; Bộ Công Thương |
| 2.2 | Indonesia ngừng mua, Philippines giảm: gạo Việt chuyển sang đâu, giá ra sao? | Chart cột nhóm | Gạo Việt theo thị trường 11T/2024 vs 11T/2025 (Philippines, Indonesia, Malaysia, Bờ Biển Ngà, Ghana) | như trên | Cục Hải quan; VCCI |
| 3.1 | EUDR áp dụng từ khi nào, bao nhiêu cà phê Việt phải chứng minh không phá rừng? (nhãn "Sắp hiệu lực") | Dải thời gian + cột | Ngày áp dụng EUDR qua 3 lần sửa; cà phê xuất khẩu 2025 sang EU (40,7%) | Nhóm "3. Rào cản thị trường cà phê, cao su, gỗ" | Ủy ban châu Âu; Bộ NN&MT |
| 3.2 | Được xếp rủi ro thấp theo EUDR, cà phê Việt lợi thế gì so với Brazil, Indonesia? | Chart cột | Tỷ lệ kiểm tra tối thiểu theo nhóm rủi ro (1% / 3% / 9%) | như trên | Ủy ban châu Âu; VnEconomy |

### 3. Luồng dữ liệu
- Số chuỗi thời gian: Cục Hải quan (biểu 2X/2N hằng tháng, đọc PDF bằng `scripts/fetch_agri_customs.py`, 15 nhóm xuất và 15 nhóm nhập từ 2019); World Bank Pink Sheet (27 benchmark tháng từ 2010, `fetch_agri_pinksheet.py`); FAO GIEWS FPMA (giá gạo); USDA PSD/GAIN (cà phê, gạo); BCTC từ VNDirect (`fetch_agri_financials.py`).
- Số công bố nhập nền: Cục Thống kê (thông cáo, Niên giám, báo cáo tháng), Bộ NN&MT (bản tin thương mại tháng), thống kê Đắk Lắk. Bộ nền nằm ở `data/agri/seed-observations.csv`.
- Tự động: workflow `refresh-data.yml` chạy 07:30 và 15:30 giờ Việt Nam; chuỗi lệnh `fetch_agri_pinksheet.py` → `fetch_agri_customs.py --recent 60` → `fetch_agri_financials.py` → `build_agri.py` → `build_agri_news.py`. Nhập tay có nguồn từng dòng: chuỗi giá trị (`app/agri-chain-data.js`), chính sách (`data/agri/policy.json`, `build_agri_policy.py`), cấu hình Đánh giá ngành (`data/sector-assessment/agri.json`).
- File chính: `data/agri-data.js` / `agri-data.json` (`AGRI_DATA`, `AGRI_FIN`), `data/agri/observations.csv`, `data/agri/manifest.json`, `data/agri/evidence.json`, `data/agri-news.js`.
- Chỉ tiêu dẫn xuất: năng suất = sản lượng ÷ diện tích gieo trồng; đơn giá xuất khẩu = trị giá ÷ lượng cùng nhóm; cầu nối lượng–giá ΔV = ΔQ·P₀ + Q₀·ΔP + ΔQ·ΔP; đơn giá hàm ý cà phê = (1−5%)/(1+18,7%)−1; chênh gạo VN 5% − Thái 5%; dải mùa vụ = thấp nhất – cao nhất cùng tháng 5 năm đủ 12 tháng; tỷ trọng cả nước = sản lượng tỉnh ÷ cả nước cùng năm; chỉ số 100 lấy tháng đầu khung.

### 4. Ghi chú quan sát
- Đánh giá ngành đang ở trạng thái "MINH HỌA / Chưa chấm điểm / chờ analyst"; ba luận điểm và bảng 2.1 ghi là khung do AI dựng, chưa phải quan điểm analyst.
- Công tắc "Phạm vi" chỉ đổi bộ ô số; phần thân Tổng quan (0.1–0.3) giống nhau ở cả hai phạm vi, và 0.1 chỉ có chuỗi giá trị cho trồng trọt (9 nông sản), không có cho thủy sản, lâm nghiệp.
- Mục 0.1: nhiều nông sản (cà phê, điều, tiêu, sắn, chè) chưa gán được mã niêm yết thuần ngành (theo ghi chú DASHBOARD_WORKFLOW §53); LTG mang nhãn "hủy ĐKGD".
- 2.5 Tỉnh trọng điểm: 5 trong 6 tỉnh ghi "chưa có số" (chỉ Đắk Lắk có số); vài ô tỷ trọng cả nước hiển thị "—".
- 5.5: chỉ có một kỳ (chuỗi tháng FAO chưa nạp). 3.2/3.x và 4.x có nhiều đường chọn nên số chart thực tế nhiều hơn số mục.
- Một số thẻ (3.1, 4.1, 4.2, 5.1 ở sub-tab 03, 04, 05) chỉ dựng nội dung khi cuộn tới; khi mở trang bình thường các thẻ này có đủ.
- Trùng giữa hai tab: dải ô số Tổng quan (xuất khẩu nông sản, rau quả, gạo, giá NNVL) lặp lại số của Bức tranh › 01 Toàn ngành; luận điểm Cà phê / Gạo / Rau quả ở Triển vọng dẫn link về 4.2, 5.1, 4.5.
- Khung chung: Tổng quan chỉ có 2 sub-tab (00, 01); không có chart "Dữ liệu & độ phủ" (đã bỏ ngày 30/11/2026 theo DASHBOARD_WORKFLOW §53).
- Thủy sản, thịt, lâm nghiệp chỉ có ở sub-tab 06 và ô số phạm vi NLTS; Chăn nuôi có dashboard riêng.

---

## D5. Cao su

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Số mã niêm yết (13 mã) · Vốn hóa ngành (nghìn tỷ đ) · P/E trung vị (kèm trung bình 5 năm) · P/B trung vị (kèm trung bình 5 năm) · nguồn "WiData · ngày cập nhật"

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Trả lời "cao su đi từ đâu đến đâu và cái gì quyết định giá". Đi từ chuỗi giá trị cao su tự nhiên (vườn cây → mủ → chế biến → phân phối → nhu cầu cuối), sang giá trị tài sản vườn cây ngoài mủ (đất, KCN, thanh lý), sang các yếu tố hình thành giá thế giới, rồi bản đồ nguồn cung (vùng trồng, diện tích, doanh nghiệp, chuyển đổi đất) và các thẻ tóm tắt từ bản đồ. Sub-tab "Triển vọng" gồm khung đánh giá ngành và ba biến quyết định các quý tới.
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | Cao su đi từ vườn cây nào, qua khâu nào, tới ai? (Chuỗi giá trị cao su tự nhiên) | Sơ đồ 5 khâu | 01 Vườn cây (diện tích thu hoạch Việt Nam, Campuchia, Lào); 02 Khai thác mủ (mủ nước, mủ tạp; vườn tự quản lý / thu mua ngoài); 03 Chế biến (SVR, RSS, Latex); 04 Phân phối (xuất khẩu kèm lượng 11 tháng 2026; tiêu thụ nội địa); 05 Nhu cầu cuối (săm lốp, găng tay, sản phẩm công nghiệp). Hàng doanh nghiệp niêm yết theo khâu: GVR, DRC, PHR, CSM, TRC, SRC, DRI, DPR | Bấm mã niêm yết (8 mã) | FAOSTAT; Cục Hải quan; báo cáo thường niên, BCTC, báo cáo SXKD tháng của doanh nghiệp · năm / tháng |
| 0.2 | Vườn cây tạo thêm giá trị từ đâu ngoài mủ? (Khai thác giá trị tài sản vườn cây) | Sơ đồ + số | Quỹ đất GVR (ha, 2025); tái canh; thanh lý cây; gỗ cao su (thu nhập thanh lý theo GVR/DPR/TRC/PHR, tỷ đồng); chuyển đổi mục đích sử dụng đất (phát triển KCN theo từng doanh nghiệp; dự án KCN VSIP III, KCN Bắc/Nam Đồng Phú, Nam Tân Uyên mở rộng; bồi thường khi thu hồi đất) | Bấm mã doanh nghiệp | Thuyết minh BCTC hợp nhất, báo cáo thường niên, nghị quyết HĐQT · 2025 |
| 0.3 | Những yếu tố nào hình thành giá cao su thế giới? (Hệ sinh thái thị trường cao su) | Sơ đồ nguồn cung – nhu cầu – thay thế + ô giá | Nguồn cung tự nhiên (diện tích khai thác, năng suất vườn, mùa vụ/thời tiết, sản lượng các nước); nhu cầu (ô tô, săm lốp, nhu cầu thay thế, nhập khẩu của Trung Quốc kèm số tháng mới nhất); cao su tổng hợp (butadiene SHFE BR); 4 ô giá tham chiếu: TSR 20 (World Bank), SHFE RU, INE NR | – | World Bank; SHFE, INE qua Sina Finance; FAOSTAT; Cục Thống kê, Hải quan Trung Quốc · ngày / tháng |
| 0.4 | Nguồn cung cao su nằm ở đâu, vùng nào cho năng suất cao và doanh nghiệp niêm yết hiện diện ở đâu? | Bản đồ Leaflet + cột số liệu bên phải | Bản đồ (không tile nền, ranh giới Natural Earth; Hoàng Sa, Trường Sa thuộc Việt Nam); cột phải: tổng diện tích, diện tích khai thác, sản lượng, năng suất, diện tích nhận diện qua vệ tinh, lịch sử (chart), tỉnh có diện tích nhận diện lớn nhất (12 tỉnh), tỷ trọng sản lượng theo vùng, danh sách doanh nghiệp niêm yết hiện diện (10 mã: số nông trường/dự án đã xác minh, diện tích, tỷ lệ GVR sở hữu) | Phạm vi: Việt Nam / Việt Nam – Lào – Campuchia / Đông Nam Á; Lớp: Vùng trồng (vệ tinh) / Diện tích / Sản lượng / Năng suất / Doanh nghiệp / Chuyển đổi đất; chọn mã doanh nghiệp (GVR, BRR, DPR, DRG, DRI, HRC, PHR, RTB, TNC, TRC); lịch sử: Diện tích / Thu hoạch / Sản lượng / Năng suất; zoom, toàn màn hình, tải ảnh; Phóng to / Ghép / Chia sẻ ảnh | VRA (số cả nước ≤ 2023 và 4 vùng), Cục Thống kê (từ 2024), FAOSTAT (nước lân cận), Ahrends, Harrison et al. (vệ tinh ~2020, CC BY 4.0), Natural Earth · năm; dữ liệu nhập tay có nguồn từng dòng |
| 0.5 | Nguồn cung tập trung ở đâu, vùng nào năng suất cao và đất cao su đang chuyển đổi ra sao? | 4 thẻ số + lời giải thích | Mức tập trung nguồn cung (% sản lượng Miền Nam + Tây Nguyên); chênh lệch năng suất giữa vùng (lần); chuyển đổi đất cao su (ha, 15 dự án, theo trạng thái bồi thường/chủ trương/xây dựng/thu hồi); quy mô GVR trong nguồn cung (%). Ghi chú: số lấy từ dữ liệu bản đồ, tự đổi khi cập nhật | – | VRA; Cục Thống kê; dữ liệu bản đồ 0.4 · năm 2023–2025 |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Đánh giá ngành | Thẻ đánh giá (Tích cực – Trung lập – Tiêu cực) | Nhãn "MINH HỌA", "Chưa chấm điểm", Trung lập; ô "Luận điểm chính" ghi "Chưa có luận điểm cho kỳ này" | Gọn / Đầy đủ | Cấu hình `sector-assessment/rubber.json` |
| 1.1 | Ba biến nào sẽ quyết định kết quả các quý tới? | 3 thẻ chữ có số tự lấy từ trang | (1) Giá cao su: SVR 10 Việt Nam ngày, TSR 20 tháng, SHFE RU; (2) Cầu Trung Quốc; (3) Cung và tồn kho. Mỗi thẻ: số mới nhất, "Hàm ý", "Kiểm tiếp" kèm link sang sub-tab Bức tranh ngành tương ứng | Link nội bộ | VRA; World Bank; SHFE, INE; Hải quan VN, Trung Quốc; NBS; ANRPC |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi theo dòng chảy của giá cao su: giá (thế giới, khu vực, sàn tương lai, thay thế) → xuất khẩu Việt Nam (lượng, đơn giá, lũy kế) → cầu từ Trung Quốc (nhập khẩu, lốp, xe thương mại) → cung và tồn kho (sản lượng các nước, cân đối, kho sàn) → chính sách (đất chuyển đổi KCN, EUDR). Mỗi sub-tab (trừ 05) mở bằng dải ô số, bộ chọn "Số kỳ" 3 / 5 / 8 / 10 / Tất cả và dòng "Dữ liệu mới nhất".
**Sub-tab:** 01 Giá cao su · 02 Xuất khẩu Việt Nam · 03 Cầu Trung Quốc · 04 Cung & tồn kho · 05 Chính sách

#### 2.1 Sub-tab "01 Giá cao su" (09/12/2026 ARBC, sàn TQ; T11/2026 World Bank)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Dải ô số (6 ô) | KPI | TSR 20 (tháng); TSR 20 cùng tháng 2023 và 2024; chênh RSS 3 − TSR 20; SVR 10 Việt Nam theo ngày; SVR 10 − trung vị khu vực | Số kỳ | World Bank; ARBC |
| 1.1 | Giá cao su thế giới đang ở đâu so với các năm trước? | 2 chart đường | (a) TSR 20 và RSS 3 bình quân tháng (USD/kg); (b) TSR 20 so cùng tháng 2023–2026 | Mức giá / % so cùng kỳ / Chỉ số 100 = T1/2019; Bảng; Tùy chỉnh | World Bank · Pink Sheet · tháng |
| 1.2 | RSS 3 đắt hơn TSR 20 bao nhiêu? | Chart | Chênh RSS 3 − TSR 20 (USD/tấn, bình quân tháng) | Phóng to / Ghép / Chia sẻ ảnh | World Bank · Pink Sheet |
| 1.3 | Giá SVR 10 Việt Nam có đi cùng giá các nước trong khu vực không? | Chart đường | Giá cao su khu vực theo ngày (US cent/kg) | Chọn grade: SVR 10 VN, STR 20 Thái, SMR 20 Malaysia, SIR 20 Indonesia, TSR 20 Singapore, RSS 3 Thái, RSS 3 Singapore; 1 năm / 3 năm; Bảng; Tùy chỉnh | ARBC · ngày |
| 1.4 | SVR 10 Việt Nam cao hay thấp hơn mặt bằng TSR khu vực? | 2 chart | (a) SVR 10 − trung vị (STR 20, SIR 20, SMR 20), chỉ ngày đủ ba báo giá; (b) giá khu vực bình quân tháng | 1 năm / 3 năm; Bảng; Tùy chỉnh | ARBC · ngày / tháng |
| 1.5 | Giá sàn Trung Quốc đi nhanh hay chậm hơn giá FOB khu vực? | Chart đường | SHFE RU, INE NR (TSR 20) so với SVR 10 Việt Nam và TSR 20 Singapore, bình quân tháng | Chỉ số 100 / USD/tấn; Bảng; Tùy chỉnh | SHFE/INE qua Sina Finance; tỷ giá ECB; ARBC |
| 1.6 | Thanh khoản và vị thế mở trên sàn Trung Quốc tăng hay giảm? | Chart cột + đường | Khối lượng và vị thế mở 1 năm, theo ngày (hợp đồng liên tục) | Chọn SHFE RU / INE NR / SHFE BR; Bảng; Tùy chỉnh | SHFE/INE qua Sina Finance · ngày |
| 1.7 | Cao su tổng hợp đắt hay rẻ hơn cao su tự nhiên? | 2 chart đường | (a) SHFE BR (tổng hợp) và SHFE RU (tự nhiên), USD/tấn bình quân tháng; (b) Dầu Brent theo ngày (giao ngay EIA; hợp đồng gần nhất BZ=F) | 1 năm / 3 năm; Bảng; Tùy chỉnh | SHFE qua Sina; ECB; EIA; Yahoo Finance |

#### 2.2 Sub-tab "02 Xuất khẩu Việt Nam" (T11/2026 Hải quan)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Dải ô số (3 ô) | KPI | Lượng xuất khẩu; đơn giá xuất khẩu; SVR 10 Việt Nam (USD/tấn) | Số kỳ | Hải quan; ARBC |
| 2.1 | Lượng xuất khẩu cao su đang tăng hay giảm? | 2 chart + bảng nhiệt | Lượng theo tháng (nghìn tấn); lượng so cùng tháng 2023–2026; bảng % tăng giảm theo tháng T1–T12 × 2024–2026 | Bảng; Tùy chỉnh | Cục Hải quan · tháng |
| 2.2 | Đơn giá xuất khẩu có đi theo giá thị trường không? | 2 chart đường | Đơn giá xuất khẩu so với SVR 10 và TSR 20 (USD/tấn); đơn giá xuất khẩu = trị giá ÷ lượng cùng rổ | Bảng; Tùy chỉnh | Hải quan; ARBC; World Bank |
| 2.3 | Lũy kế 11 tháng đầu năm hơn hay kém các năm trước? | Chart cột | Xuất khẩu lũy kế T1–T11 mỗi năm | Lượng / Kim ngạch / Đơn giá bình quân; Bảng; Tùy chỉnh | Cục Hải quan |

#### 2.3 Sub-tab "03 Cầu Trung Quốc" (T10/2026 Trung Quốc; Comtrade đến T12/2024)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Dải ô số (4 ô) | KPI | Trung Quốc nhập khẩu cao su tự nhiên & tổng hợp (vạn tấn); sản lượng lốp ô tô; xuất khẩu lốp mới; doanh số xe thương mại | Số kỳ | Hải quan Trung Quốc; NBS; CAAM |
| 3.1 | Trung Quốc nhập nhiều hay ít cao su hơn năm trước? | Chart | Nhập khẩu cao su tự nhiên & tổng hợp theo tháng (vạn tấn) | Giá trị / % so cùng kỳ; Bảng; Tùy chỉnh | Hải quan Trung Quốc, bảng 14 |
| 3.2 | Trung Quốc nhập cao su tự nhiên từ những nước nào? | Chart cột xếp chồng | HS 4001 theo nước xuất xứ (Thái Lan, Malaysia, Côte d'Ivoire, Việt Nam, Indonesia, Lào, nước khác), nghìn tấn theo tháng, đến T12/2024 | Theo nước (HS 4001) / HS 4001 và 400280; Bảng; Tùy chỉnh | UN Comtrade (độ trễ) |
| 3.3 | Nhà máy lốp Trung Quốc sản xuất nhiều hơn hay ít hơn năm trước? | Chart | Sản lượng lốp ô tô Trung Quốc (vạn chiếc, tháng; T1–T2 công bố gộp) | Giá trị / % so cùng kỳ; Phóng to / Ghép / Chia sẻ ảnh | Cục Thống kê Trung Quốc (qua WiData) |
| 3.4 | Xuất khẩu lốp của Trung Quốc đang tăng hay giảm? | Chart | Xuất khẩu lốp mới (vạn chiếc, tháng) | Giá trị / % so cùng kỳ | Hải quan Trung Quốc, bảng 13 |
| 3.5 | Doanh số xe tải, xe khách Trung Quốc tăng hay giảm? | Chart | Doanh số xe thương mại (vạn xe, tháng) | Giá trị / % so cùng kỳ | Bộ Công nghiệp và CNTT Trung Quốc, số CAAM |

#### 2.4 Sub-tab "04 Cung & tồn kho" (20/11/2026 kho sàn TQ; T9/2026 Malaysia)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Dải ô số (5 ô) | KPI | Sản lượng Côte d'Ivoire; sản lượng Indonesia; sản lượng Malaysia (tháng); tồn kho cao su trên sàn Trung Quốc (tổng kho báo cáo); tồn kho cao su tự nhiên Malaysia | Số kỳ | FAOSTAT; DOSM; SHFE |
| 4.1 | Sản lượng cao su các nước trồng chính đang tăng hay giảm? | Chart đường | Sản lượng, diện tích thu hoạch, năng suất theo năm | Chọn chỉ tiêu (Sản lượng / Diện tích thu hoạch / Năng suất); chọn nước (Campuchia, Trung Quốc, Côte d'Ivoire, Ấn Độ, Indonesia, Lào, Malaysia, Thái Lan, Việt Nam, Thế giới); Bảng; Tùy chỉnh | FAOSTAT · QCL · năm |
| 4.2 | Thế giới đang thừa hay thiếu cao su tự nhiên? | Chart cột + đường | Sản lượng, tiêu thụ, sản lượng − tiêu thụ (triệu tấn; nhãn công bố / ước tính / dự báo) | Bảng; Tùy chỉnh | ANRPC · năm |
| 4.3 | Malaysia sản xuất, dùng và xuất bao nhiêu cao su? | Chart | Sản lượng, tiêu thụ, xuất khẩu cao su tự nhiên (tấn, tháng) | Bảng; Tùy chỉnh | DOSM Malaysia · tháng |
| 4.4 | Tồn kho cao su ở kho sàn Trung Quốc và Malaysia tăng hay giảm? | 2 chart | (a) Tồn kho sàn Trung Quốc (tấn, cuối tuần; tổng kho báo cáo / phiếu kho); (b) tồn kho cao su tự nhiên Malaysia (tấn) | SHFE RU / INE NR (TSR 20); Bảng; Tùy chỉnh | SHFE (tuần); DOSM (tháng) |

#### 2.5 Sub-tab "05 Chính sách" (không có dải ô số)
Hai nhóm (nút), mỗi nhóm 3 mô-đun cùng khuôn: câu hỏi, đoạn kết luận, chart/sơ đồ, chuỗi tác động (▲▼), biến chịu ảnh hưởng, mã niêm yết liên quan, "Giải thích & căn cứ".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | Đất cao su giao cho KCN, hạ tầng đem về cho GVR bao nhiêu tiền mỗi năm? | Chart cột + đường | Thu nhập từ đất của GVR 2019–2025 và Q3/2026: bồi thường/hỗ trợ đất, thanh lý vườn cây (cột), doanh thu KCN, hạ tầng (đường), tỷ đồng | Nhóm "1. Đất & chuyển đổi KCN"; Phóng to / Ghép / Chia sẻ ảnh | BCTC hợp nhất GVR · quý/năm |
| 1.2 | Mỗi ha đất cao su chuyển đổi được trả bao nhiêu: giao KCN khác gì Nhà nước thu hồi làm đường? | Chart cột ngang | Tiền bồi thường, hỗ trợ trên mỗi ha của PHR: VSIP III, Nam Tân Uyên mở rộng GĐ II, cao tốc (tỷ đồng/ha) | như trên | BCTC, tài liệu ĐHĐCĐ PHR; CafeLand |
| 1.3 | Còn bao nhiêu ha đất cao su đang trên đường chuyển sang KCN, hạ tầng và đang ở bước nào? | Chart cột ngang nhóm theo bước | 15 dự án trên đất cao su của GVR, PHR, DPR, TRC (ha) theo ba bước: có chủ trương/đang xây, đang thu hồi, đã thu hồi nhận bồi thường | như trên | Quyết định địa phương, CBTT, BCTC doanh nghiệp |
| 2.1 | Sau hai lần hoãn, khi nào EUDR thực sự áp dụng với cao su? (nhãn "Sắp hiệu lực") | Dải thời gian | Ngày áp dụng qua bản gốc, hoãn lần 1, lần 2; mốc 18/9/2026 thu hẹp danh mục (HS 4010, 4016); đường "hôm nay" | Nhóm "2. EUDR & thị trường EU" | EUR-Lex; Ủy ban châu Âu; Bộ Công Thương |
| 2.2 | EUDR xếp Việt Nam cùng nhóm rủi ro với ai trong các nước trồng cao su? | Chart theo nhóm rủi ro (loại chart chưa xác định) | Sản lượng cao su tự nhiên 2024 của 9 nước + nước khác (nghìn tấn, %), màu theo nhóm rủi ro thấp / chuẩn / cao | như trên | EUR-Lex (EU) 2025/1093; FAOSTAT |
| 2.3 | EUDR chạm tới bao nhiêu lượng cao su Việt Nam xuất khẩu? | Chart cột nhóm | Cao su tự nhiên Việt Nam theo nước nhập, % lượng 2024 vs 2025 (Trung Quốc, Ấn Độ, EU-27, Indonesia, Malaysia, Mỹ, Hàn Quốc, nước khác) | như trên | UN Comtrade (nước nhập khai báo) |

### 3. Luồng dữ liệu
- Giá ngày: ARBC (SVR 10, STR 20, SMR 20, SIR 20, TSR 20, RSS 3) lấy bằng `scripts/fetch_rubber_markets.py --arbc-recent 2`; SHFE RU, INE NR, SHFE BR qua Sina Finance; tỷ giá ECB; Brent lấy từ `data/daily-data.js` (EIA, Yahoo). World Bank Pink Sheet (TSR 20, RSS 3) theo tháng.
- Hải quan Việt Nam (lượng, trị giá xuất khẩu cao su), Hải quan Trung Quốc (bảng 13, 14), NBS và CAAM (qua WiData), UN Comtrade (`fetch_rubber_comtrade.py`, trễ đến T12/2024), FAOSTAT QCL (năm), ANRPC (năm), DOSM Malaysia (tháng), SHFE kho (tuần).
- BCTC 13 mã: `fetch_rubber_financials.py`; chuỗi `build_rubber.py` tạo `data/rubber-data.js` / `.json`. Tự động: workflow `refresh-data.yml` chạy 07:30 và 15:30 giờ Việt Nam.
- Nhập tay có nguồn từng dòng: bản đồ vùng trồng (`data/rubber/map/` → `build_rubber_map.py` → `data/rubber-map.js`, lớp địa lý `data/rubber-map-geo.js`), chính sách (`data/rubber/policy.json`), chuỗi giá trị và tài sản vườn cây (cấu hình trong `app/`), đánh giá ngành (`data/sector-assessment/rubber.json`).
- Chỉ tiêu dẫn xuất: SVR 10 − trung vị (STR 20, SIR 20, SMR 20) chỉ tính ngày đủ ba báo giá; chênh RSS 3 − TSR 20; đơn giá xuất khẩu = trị giá ÷ lượng; quy đổi 1 US cent/kg = 10 USD/tấn; sàn TQ quy USD bằng tỷ giá ECB; tỷ trọng vùng = sản lượng vùng ÷ tổng các vùng; diện tích nhận diện vệ tinh = số điểm ảnh × 0,01 ha × cos vĩ độ (không phải số thống kê); mức tập trung, chênh năng suất, quy mô GVR ở 0.5 tự tính từ dữ liệu bản đồ.

### 4. Ghi chú quan sát
- Triển vọng: khung đánh giá "MINH HỌA / Chưa chấm điểm", "Chưa có luận điểm cho kỳ này". Trong 3 biến ở 1.1, hai biến (Cầu Trung Quốc; Cung và tồn kho) hiển thị dòng "Chưa đọc được số mới nhất trên trang" (đã mở lại sau chờ vài giây, vẫn hiện).
- Đánh số mục ở Tổng quan chạy 0.1–0.5 (không có 0.0); đồng thời mục 0.4 và 0.5 dùng chung một dữ liệu bản đồ nên có phần lặp (diện tích, sản lượng vùng).
- 3.2 chỉ có số đến T12/2024 (độ trễ Comtrade) trong khi các mục khác đến T10–T11/2026.
- Bản đồ 0.4: vùng trồng vệ tinh là ~2020 và ghi rõ "không phải số thống kê"; chỉ một số tỉnh có số theo năm, phần còn lại tô theo vùng; ranh giới tỉnh theo 63 tỉnh trước 01/07/2025.
- Số mới nhất Q3/2026 (1.1 chính sách) là một quý, được ghi chú "cột cuối là một quý".
- Trùng giữa hai tab: giá TSR 20, SHFE RU ở Tổng quan 0.3 lặp lại ở Bức tranh › 01; chuỗi giá trị 0.1 dùng chung dữ liệu xuất khẩu với sub-tab 02.
- Tổng quan có 5 mục, đều cùng khung "ov-sec"; không phát hiện mục trống khung.

---

## D6. Dệt may

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Số mã niêm yết (8 mã) · Vốn hóa ngành (nghìn tỷ đ) · P/E trung vị (kèm trung bình 5 năm) · P/B trung vị (kèm trung bình 5 năm) · nguồn "WiData · ngày cập nhật"

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Trả lời "chuỗi dệt may Việt Nam vận hành thế nào và doanh nghiệp niêm yết đứng ở đâu". Đi từ sơ đồ chuỗi giá trị (nguyên liệu → kéo sợi → dệt, nhuộm → may → phân phối), sang cấu trúc xuất nhập khẩu (nhập gì, xuất gì, xuất đi đâu), sang vị trí của từng doanh nghiệp niêm yết trong chuỗi, rồi bốn mô hình kinh doanh may mặc. Sub-tab "Triển vọng" gồm khung đánh giá ngành (chưa chấm điểm) và ba thẻ phân tích AI.
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | Chuỗi giá trị ngành dệt may | Sơ đồ 5 khâu (SVG) | 01 Nguyên liệu (tự nhiên: bông, xơ tự nhiên khác; tổng hợp: PTA, MEG, polyester, xơ sợi tổng hợp); 02 Kéo sợi (sợi cotton, polyester, pha, filament); 03 Dệt, nhuộm & hoàn tất (vải dệt kim, dệt thoi, thành phẩm); 04 May mặc (quần áo, thể thao, thời trang, khác; mô hình CMT, FOB, ODM, OBM); 05 Phân phối & tiêu dùng (xuất khẩu: Mỹ, EU, Nhật, Hàn, thị trường khác; nội địa: thương hiệu, bán lẻ, người tiêu dùng). Dải trên: nguồn cung nhập khẩu (bông, xơ, sợi, vải, phụ liệu) và xuất khẩu sản phẩm trung gian; chú giải luồng sản xuất trong nước / nguyên liệu nhập khẩu / sản phẩm xuất khẩu | – | FinSuccess tổng hợp (nhập tay) |
| 0.2 | Cấu trúc xuất nhập khẩu | 4 nhóm thanh số (xếp hạng) | Việt Nam nhập khẩu gì (vải; nguyên phụ liệu dệt, may, da, giày; bông; xơ, sợi dệt); Việt Nam xuất khẩu gì (hàng dệt may; xơ, sợi dệt); Hàng dệt may xuất khẩu đi đâu (Hoa Kỳ, Nhật Bản, Hàn Quốc, Trung Quốc, thị trường khác). Mỗi dòng: giá trị (tỷ USD) và % so cùng kỳ | Chế độ kỳ: Tháng / Lũy kế năm / Cả năm; chọn kỳ (10T/2026 … 10T/2019); hiển thị Giá trị / Tỷ trọng | Cục Hải quan Việt Nam · tháng · kỳ mới nhất 10T/2026 |
| 0.3 | Vị trí doanh nghiệp niêm yết trong chuỗi giá trị | Ma trận doanh nghiệp × khâu | 12 doanh nghiệp (VGT, TCM, PPH, HSM, STK, ADS, HTG, TNG, MSH, VGG, M10, GIL) × 6 khâu (Nguyên liệu, Kéo sợi, Dệt vải, Nhuộm & hoàn tất, May mặc, Thương hiệu & bán lẻ); mức tham gia: Trực tiếp / Qua công ty con / Qua công ty liên kết / Không tham gia; ghi sàn niêm yết (HOSE, HNX, UPCoM) | – | Báo cáo thường niên, BCTC, website doanh nghiệp (nhập tay) |
| 0.4 | Các mô hình kinh doanh trong ngành may mặc | Bảng | Mô hình CMT, FOB, ODM, OBM × 5 chức năng (thiết kế sản phẩm, tìm nguồn nguyên liệu, tổ chức sản xuất, xây dựng thương hiệu, phân phối và bán hàng); ghi chú phạm vi điển hình, trách nhiệm thực tế đổi theo hợp đồng | – | FinSuccess tổng hợp |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Đánh giá ngành | Thẻ đánh giá (Tích cực – Trung lập – Tiêu cực) | Nhãn "MINH HỌA", "Chưa chấm điểm", Trung lập; ô "Luận điểm chính" ghi "Chưa có luận điểm cho kỳ này" | Gọn / Đầy đủ | Cấu hình `sector-assessment/textile.json` |
| – | Phân tích AI ngày 08/10/2026 (3 thẻ) | Thẻ số + chữ | (1) Vị trí trong chu kỳ: xuất khẩu đi ngang, phân hóa (9T/2026, so với mục tiêu cả năm); (2) Thuế Mỹ: bất lợi tương đối (12,5% theo Mục 301 so 10% của đối thủ); (3) Chi phí tăng (+7,2% lương tối thiểu vùng). Mỗi thẻ có nút "Diễn giải" | Nút "Diễn giải" | Phân tích AI (ngày 08/10/2026); nguồn số chi tiết nằm trong thẻ (chưa xác định đầy đủ trên giao diện) |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi dọc chuỗi từ quy mô xuất khẩu toàn ngành (kim ngạch, mùa vụ, FDI và trong nước), xuống đầu vào sợi và xơ (giá bông, xơ polyester, PTA/MEG, nhập khẩu, xuất khẩu sợi), sang sản xuất dệt nhuộm – may (chi phí lao động và điện, sản lượng vải và quần áo, mặt hàng sang Mỹ), sang thị trường và nhãn hàng (bán lẻ Mỹ, nhập khẩu EU, thị phần, khách hàng của doanh nghiệp), và kết thúc bằng chính sách. Mỗi sub-tab (trừ 05) mở bằng dải ô số, bộ chọn "Số kỳ" 3 / 5 / 8 / 10 / Tất cả và dòng "Dữ liệu mới nhất". Nhiều chart có bộ chuyển Tháng / Quý / Năm / Lũy kế và khung thời gian 24 tháng / 5 năm / Tất cả (chỉ tính quý, năm, lũy kế khi đủ tháng).
**Sub-tab:** 01 Toàn ngành · 02 Sợi & xơ · 03 Dệt nhuộm – May · 04 Thị trường & nhãn hàng · 05 Chính sách

#### 2.1 Sub-tab "01 Toàn ngành" (XK T11/2026; P/E 09/12/2026)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Dải ô số (5 ô) | KPI | Kim ngạch xuất khẩu 2025 (tỷ USD, so 2024); CAGR 2010–2025; xuất khẩu FDI 2025; xuất khẩu trong nước 2025; tỷ trọng FDI 2025 | – | Cục Hải quan (qua nmquan.vn) · năm |
| 1.1 | Kim ngạch xuất khẩu dệt may tăng bao nhiêu? | Chart cột + đường (trục phải) | Kim ngạch xuất khẩu hàng dệt, may theo tháng (tỷ USD) và tăng trưởng so cùng kỳ | Tháng / Quý / Năm / Lũy kế; 24 tháng / 5 năm / Tất cả | Cục Hải quan; 2010–2018 tổng hợp qua nmquan.vn, Thông tin Công Thương · nhóm "Hàng dệt, may" · tháng |
| 1.2 | Xuất khẩu dệt may phân bổ thế nào trong năm? | Chart đường theo năm | Mùa vụ xuất khẩu theo tháng, các năm 2022–2026 (tỷ USD) | 3 năm / 5 năm / Tất cả | Cục Hải quan · tháng |
| 1.3 | Xuất khẩu dệt may đến từ doanh nghiệp FDI hay doanh nghiệp trong nước? | Chart cột xếp chồng + đường tỷ trọng FDI | Xuất khẩu theo loại hình 2015–2025 và 10T/2026 (kèm khối tóm tắt: tổng, FDI, trong nước, tỷ trọng FDI) | 5 năm / 10 năm / Tất cả; Giá trị / Cơ cấu % | Cục Hải quan tổng hợp qua nmquan.vn · nhóm "Hàng dệt, may", không gồm xơ sợi, vải, phụ liệu |
| 1.4 | Khối nào đóng góp vào tăng trưởng xuất khẩu? | Chart cột đóng góp | Đóng góp của khối FDI và trong nước vào tăng trưởng 2016–2025 (điểm %); hai khối cộng lại bằng tăng trưởng tổng | – | Cục Hải quan tổng hợp qua nmquan.vn · năm |

#### 2.2 Sub-tab "02 Sợi & xơ" (giá xơ sợi 09/12/2026; XK T11/2026)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Dải ô số | KPI | Giá bông thế giới; chênh lệch giá xơ PSF và nguyên liệu PTA; sợi cotton − bông (CNY/tấn); (một số ô khác theo số kỳ chọn) | Số kỳ | IMF/FRED; Sina Finance |
| 2.1 | Giá bông thế giới đang lên hay xuống? | Chart đường | Cotlook A (US cent/pound) | Phóng to / Ghép / Chia sẻ ảnh; Bảng; Tùy chỉnh | IMF Primary Commodity Prices (qua FRED) · tháng |
| 2.2 | Việt Nam nhập bao nhiêu bông, xơ sợi và với giá nào? | Chart cột + đường đơn giá | Nhập khẩu bông, xơ sợi: lượng (nghìn tấn) và đơn giá bình quân (USD/kg) theo tháng; đơn giá là bình quân cả nhóm hàng nên đổi cơ cấu loại xơ cũng làm đổi đơn giá | Tháng / Quý / Năm / Lũy kế; 24 tháng / 5 năm / Tất cả; Lượng & đơn giá / Lượng – giá; Bông nhập khẩu / Xơ, sợi nhập khẩu | Cục Hải quan · tháng |
| 2.3 | Xơ polyester và nguyên liệu PTA, MEG đang đi hướng nào? | Chart đường | Xơ PSF, PTA, MEG (CNY/tấn) | Phóng to / Ghép / Chia sẻ ảnh; Bảng; Tùy chỉnh | Sina Finance |
| 2.4 | Chênh lệch giá xơ PSF với nguyên liệu PTA, MEG nới hay hẹp lại? | Chart đường | PSF − (0,86 PTA + 0,34 MEG), CNY/tấn; ghi chú "Lưu ý dữ liệu" | Bảng; Tùy chỉnh | Sina Finance |
| 2.5 | Chênh lệch giá sợi cotton với bông xơ nới hay hẹp lại? | Chart đường | Giá sợi cotton và bông xơ Trung Quốc (ZCE) và chênh lệch sợi – bông (CNY/tấn) | Bảng; Tùy chỉnh | Sina Finance |
| 2.6 | Xuất khẩu xơ, sợi tăng nhờ lượng hay nhờ giá? | Chart cột + đường | Xuất khẩu xơ, sợi dệt: kim ngạch (triệu USD), tăng trưởng so cùng kỳ; lượng và đơn giá | Tháng / Quý / Năm / Lũy kế; 24 tháng / 5 năm / Tất cả; Kim ngạch / Lượng & đơn giá / Lượng – giá | Cục Hải quan · tháng |

#### 2.3 Sub-tab "03 Dệt nhuộm – May" (sản lượng T11/2026; nhập khẩu T11/2026; Mỹ nhập T9/2026)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Dải ô số | KPI | Sản lượng vải dệt và IIP ngành dệt (vải từ sợi tự nhiên, triệu m²); sản lượng quần áo và IIP sản xuất trang phục (quần áo mặc thường, triệu cái) | Số kỳ | Cục Thống kê · tháng |
| 3.1 | Diễn biến nhập khẩu nguyên liệu dệt may | 2 chart | (a) Giá trị nhập khẩu vải, nguyên phụ liệu dệt may da giày, bông, xơ sợi (triệu USD, tháng, từ T1/2015); (b) tăng trưởng nhập khẩu so cùng kỳ (tháng và 3 tháng) | 1Y / 3Y / 5Y / 10Y / ALL; Bảng; Tùy chỉnh; ghi chú "Lưu ý dữ liệu" | Hải quan Việt Nam · tháng |
| 3.2 | Áp lực chi phí sản xuất ngành dệt may | 4 chart | (a) Lương tối thiểu theo vùng I–IV (triệu đồng/tháng, theo ngày hiệu lực NĐ 103/2014 … NĐ 293/2025); (b) thu nhập bình quân người lao động theo doanh nghiệp (TCM, VGT, TNG, MSH, VGG, HTG) và ngành C, toàn nền kinh tế, kèm tăng trưởng; (c) biểu giá điện ngành sản xuất (giờ bình thường / thấp điểm / cao điểm theo cấp điện áp, đồng/kWh; các QĐ 2256 … 1279); (d) chỉ số chi phí đầu vào (lương vùng, thu nhập BQ TCM, giá điện, CPI) | Chọn doanh nghiệp / chuẩn so sánh; gốc 2015 / 2020 / "đủ dữ liệu (2018)"; Bảng; "Lưu ý dữ liệu" | Cổng thông tin điện tử Chính phủ, CSDL văn bản pháp luật; Bộ Công Thương, EVN; báo cáo thường niên doanh nghiệp; Cục Thống kê qua WiData |
| 3.3 | Nhà dệt trong nước có sản xuất thêm vải? | Chart | Sản lượng vải dệt từ sợi tự nhiên, từ sợi tổng hợp/nhân tạo (triệu m²) và IIP ngành dệt | Bảng; Tùy chỉnh | Cục Thống kê · tháng |
| 3.4 | Sản lượng quần áo đang tăng hay giảm? | Chart | Quần áo mặc thường (triệu cái) và IIP sản xuất trang phục so cùng kỳ (%, ×10) | Bảng; Tùy chỉnh | Cục Thống kê · tháng |
| 3.5 | Mỹ đang nhập nhiều hơn mặt hàng may nào từ Việt Nam? | Chart | Mỹ nhập khẩu từ Việt Nam theo mã HS 6204 (nữ dệt thoi), 6110 (áo len, nỉ), 6203 (nam dệt thoi), triệu USD | Phóng to / Ghép / Chia sẻ ảnh; Bảng; Tùy chỉnh; "Lưu ý dữ liệu" | US Census qua WiData · tháng |

#### 2.4 Sub-tab "04 Thị trường & nhãn hàng" (bán lẻ Mỹ T10/2026; EU nhập T9/2026; XK T10/2026)
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Dải ô số (3 ô) | KPI | Bán lẻ quần áo, phụ kiện của Mỹ (tỷ USD/tháng); tồn kho / doanh số cửa hàng quần áo Mỹ (lần); thị phần Việt Nam và Trung Quốc trong nhập khẩu HS 6204 của Mỹ | Số kỳ | US Census; FRED; Census qua WiData · tháng |
| 4.1 | Người Mỹ đang mua thêm hay bớt quần áo? | Chart cột + đường | Bán lẻ quần áo, phụ kiện của Mỹ (tỷ USD/tháng) và % so cùng kỳ | Bảng; Tùy chỉnh | US Census · tháng |
| 4.2 | Kho bán lẻ quần áo Mỹ đang thừa hay thiếu hàng? | Chart đường | Tồn kho / doanh số cửa hàng quần áo Mỹ (lần) | Bảng; Tùy chỉnh | FRED MRTSIR448USS · tháng |
| 4.3 | Nhãn hàng lớn đang xả kho hay tích kho? | Chart nhãn hàng (quý gần nhất) | Tồn kho so cùng kỳ và doanh thu so cùng kỳ (%) của các nhãn hàng lớn | Bảng; Tùy chỉnh; "Xem bảng dữ liệu" | (chưa xác định nguồn hiển thị trên thẻ) · quý |
| 4.4 | EU đang nhập thêm hay bớt quần áo? | Chart cột + đường | EU27 nhập từ ngoài EU, HS 61 + 62, triệu EUR (CIF, chưa quy USD), tháng T10/2024–T9/2026 và tăng trưởng so cùng kỳ | Tháng / Quý / Năm / Lũy kế; 24 tháng / 5 năm / Tất cả; Kim ngạch / Khối lượng & đơn giá / Lượng – giá | Eurostat Comext DS-059341 · tháng |
| 4.5 | Xuất khẩu dệt may đang dựa vào thị trường nào? | Chart cột xếp chồng | Xuất khẩu hàng dệt, may theo thị trường (tỷ USD, tháng): Hoa Kỳ, Nhật Bản, Hàn Quốc, Trung Quốc, "Còn lại" = tổng cả nước − các thị trường đang hiện | Tháng / Quý / Năm / Lũy kế; chọn thị trường (Tất cả, Hoa Kỳ, Nhật Bản, Hàn Quốc, Trung Quốc); Kim ngạch / Tỷ trọng / So cùng kỳ / Đóng góp; 24 tháng / 5 năm / Tất cả | Cục Hải quan · tháng |
| 4.6 | Việt Nam có đang lấy thêm thị phần ở Mỹ? | 2 chart đường | (a) Thị phần nhập khẩu may mặc của Mỹ: Việt Nam, Trung Quốc, Bangladesh, Campuchia, Ấn Độ, Indonesia (%); (b) thị phần Việt Nam và Trung Quốc trong nhập khẩu HS 6204 của Mỹ (% giá trị) | Bảng; Tùy chỉnh; "Lưu ý dữ liệu" | OTEXA; US Census qua WiData |
| 4.7 | Việt Nam có đang lấy thêm thị phần ở EU? | Chart đường | Việt Nam trong nhập khẩu may mặc của EU27 (% tổng trị giá, T10/2021–T9/2026) | Tháng / Quý / Năm / Lũy kế; 24 tháng / 5 năm / Tất cả; Thị phần / Đơn giá / Nhu cầu – thị phần; nhóm nước (Việt Nam, Trung Quốc, Bangladesh / tất cả 7 nước) | Eurostat Comext DS-059341 |
| 4.8 | Ở EU, Nhật, Hàn thị phần của Việt Nam thay đổi thế nào? | Chart đường | Thị phần Việt Nam và Trung Quốc tại EU, Nhật, Hàn (% nhập khẩu may mặc): 6 đường VN/TQ × EU/Nhật/Hàn | Phóng to / Ghép / Chia sẻ ảnh; Bảng; Tùy chỉnh | TBS News |
| 4.9 | Doanh nghiệp dệt may có khách hàng là ai? | Bảng | Cột: Doanh nghiệp · Khách hàng · Bằng chứng · Mức · Nguồn; 5 doanh nghiệp (TNG, MSH, TCM, STK; mức Đã xác nhận / Báo cáo / Gián tiếp) | Link nguồn từng dòng; "Lưu ý dữ liệu" | Công bố doanh nghiệp, báo chí, CTCK (ví dụ SHS 13/08/2026), báo cáo thường niên |

#### 2.5 Sub-tab "05 Chính sách" (văn bản 24/11/2026; không có dải ô số)
Ba nhóm (nút), mỗi nhóm 2 mô-đun cùng khuôn: câu hỏi, đoạn kết luận, chart/sơ đồ, chuỗi tác động (▲▼), biến chịu ảnh hưởng (Doanh thu, Biên gộp, Đơn hàng, Chi phí, Sản lượng, Vốn lưu động), mã niêm yết liên quan, "Giải thích & căn cứ".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | Thuế bổ sung của Mỹ với hàng may Việt Nam đã đổi thế nào từ 8/2025? | Chart bậc thang theo giai đoạn | 20% IEEPA (từ 8/2025) → 10% Mục 122 → 12,5% Mục 301 (từ 24/7/2026); thuế chuyển tải 40% hết hiệu lực 20/2/2026 | Nhóm "1. Thuế quan Mỹ"; rê chuột xem ngày hiệu lực; Phóng to / Ghép / Chia sẻ ảnh | Kelley Drye; GHY; WilmerHale |
| 1.2 | Thuế Mỹ làm Việt Nam đắt hơn hay rẻ hơn đối thủ may mặc? | Chart cột trước/sau | Thuế bổ sung trước (IEEPA 8/2025) và sau (Mục 301 từ 24/7/2026) của Việt Nam, Trung Quốc (tối thiểu), Bangladesh, Campuchia, Indonesia, Ấn Độ | như trên | Kelley Drye; WilmerHale; Thompson Coburn |
| 2.1 | EVFTA đưa thuế dệt may vào EU về 0% theo lộ trình nào? | Chart cơ cấu | Cơ cấu giá trị xuất khẩu dệt may sang EU theo thời điểm về thuế 0%: 77,3% trong 5 năm đầu, 22,7% trong 7 năm | Nhóm "2. FTA & phòng vệ sợi" | Tạp chí Công Thương; Trung tâm WTO |
| 2.2 | Sợi polyester được bảo hộ ở mức nào, và sợi Việt Nam bị điều tra ở đâu? (nhãn "Gia hạn đến 15/10/2031") | 2 chart cột ngang | Thuế CBPG sợi filament polyester nhập khẩu theo nước (Indonesia, Ấn Độ, Trung Quốc, Malaysia); vụ điều tra CBPG nước ngoài với sợi Việt Nam (Brazil, Mỹ) | như trên | antidumping.vn; Viet Nam News (QĐ 2652/QĐ-BCT); Trench Rossi; Haiphong News |
| 3.1 | Chi phí lao động và vốn lưu động của nhà may tăng thêm bao nhiêu? (nhãn "Lương 2027: dự thảo") | 2 chart | Mức tăng lương tối thiểu vùng (2026 theo NĐ 293, 2027 dự thảo); hoàn thuế GTGT đã hoàn so dự toán 2025 (tỷ đồng) | Nhóm "3. Chi phí & mốc sắp tới" | Báo Pháp luật (NĐ 293/2025); Vinatex; VCCI |
| 3.2 | Những mốc chính sách nào sắp tới sẽ đổi thuế và chi phí của dệt may? (nhãn "Có mốc dự thảo") | Dải thời gian 2026–2031 | Mục 301 (đến ước 24/7/2030), CBPG sợi đến 15/10/2031, EVFTA dòng còn lại, lương vùng 2027, Bangladesh rời nhóm LDC (24/11/2026) | Rê chuột xem căn cứ; Phóng to / Ghép / Chia sẻ ảnh | Kelley Drye; Viet Nam News; Tạp chí Công Thương; Vinatex; Asia Times |

### 3. Luồng dữ liệu
- Hải quan Việt Nam (xuất nhập khẩu hàng dệt may, xơ sợi, bông, vải, theo thị trường; hằng tháng, 2010–2018 tổng hợp qua nmquan.vn) và FDI/trong nước (`data/textile/fdi_export.json`); Cục Thống kê (sản lượng vải, quần áo, IIP, thu nhập); US Census qua WiData, OTEXA, FRED (bán lẻ, tồn kho Mỹ); Eurostat Comext (`scripts/fetch_eurostat_apparel.py`, EU nhập HS 61/62); IMF/FRED (bông Cotlook A); Sina Finance (PSF, PTA, MEG, bông và sợi ZCE); TBS News; BCTC doanh nghiệp qua `fetch_textile_financials.py`.
- Tự động: workflow `refresh-data.yml` chạy 07:30 và 15:30 giờ Việt Nam (`build_sector_public`, Eurostat, `build_textile_financials.py`). Nhập tay có nguồn: chuỗi giá trị, mô hình kinh doanh, vị trí doanh nghiệp (`data/textile/overview.json`), khách hàng, chính sách (`data/textile/policy-tab.json`, `data/textile-policy.js`), đầu vào/chi phí (`data/textile/inputs.json`), cấu hình Đánh giá ngành (`data/sector-assessment/textile.json`). Một số thẻ ghi nhãn tần suất cập nhật như "AI đọc tài liệu · hằng quý".
- File chính: `data/textile-public-data.js` / `.json`, `data/textile-export.js`, `data/textile-fdi-export.js`, `data/textile-inputs.js`, `data/textile-overview.js`, `data/textile-manual.js`, `data/textile-financials.js`, `data/textile-news.js`.
- Chỉ tiêu dẫn xuất: quý, năm, lũy kế chỉ tính khi đủ tháng; tỷ trọng FDI = xuất khẩu FDI ÷ tổng; "Còn lại" = tổng cả nước − các thị trường đang hiện; chênh PSF − (0,86 PTA + 0,34 MEG); sợi cotton − bông; thị phần EU = nhập từ nước đó ÷ tổng nhập từ ngoài EU cùng kỳ (theo trị giá); đơn giá = trị giá ÷ lượng cả nhóm; chỉ số chi phí đầu vào quy về năm gốc = 100; hoàn thuế GTGT tính % so dự toán.

### 4. Ghi chú quan sát
- Triển vọng: khung đánh giá "MINH HỌA / Chưa chấm điểm"; "Chưa có luận điểm cho kỳ này"; phần nội dung thực là ba thẻ "Phân tích AI ngày 08/10/2026" (ngày phân tích cũ hơn dữ liệu nhiều chart đến T11/2026).
- Tổng quan 0.1, 0.3, 0.4 là nhập tay "FinSuccess tổng hợp"; chỉ 0.2 là số tự động. 0.3 ghi 12 doanh nghiệp trong khi dải đầu trang ghi 8 mã niêm yết.
- Sub-tab 02 Sợi & xơ và 03 mở đầu bằng nhóm tiêu đề nhưng mục đánh số 2.1–2.6 và 3.1–3.5 đều có chart; 4.1–4.3 (bán lẻ Mỹ, tồn kho, nhãn hàng) nằm dưới các nhóm "Nhu cầu tiêu dùng / Tồn kho / Nhu cầu nhập khẩu".
- Kỳ dữ liệu lệch nhau giữa các mục: xuất khẩu đến T11/2026; theo thị trường và FDI đến T10/2026; EU nhập đến T9/2026; Mỹ nhập HS 6204 đến T9/2026; thông tin chính sách rà 24/11/2026.
- Có ghi chú "Lưu ý dữ liệu" ở nhiều chart (3.1, 3.2, 3.5, 4.6, 4.9, 2.4).
- Trùng giữa hai tab: 0.2 (cấu trúc xuất nhập khẩu 10T/2026) lặp lại một phần số của Bức tranh › 01, 04; ba thẻ AI ở Triển vọng lặp lại nội dung thuế Mỹ và lương ở sub-tab 05.
- Khung chung: Bức tranh có 5 sub-tab (Chính sách ở cuối, có nút nhóm); Tổng quan 2 sub-tab (00, 01) theo khung chung.

---

## D7. Cá tra

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Số mã niêm yết (4 mã) · Vốn hóa ngành (nghìn tỷ đ) · P/E trung vị (kèm mức trung bình 5 năm) · P/B trung vị (kèm mức trung bình 5 năm) · dòng nguồn "WiData" kèm ngày cập nhật.

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Trả lời "chuỗi cá tra đi từ đâu đến đâu và doanh nghiệp đứng ở đâu" (sơ đồ chuỗi giá trị, hai chart tóm tắt về thị trường xuất khẩu và chi phí nuôi), rồi sang "ngành đang nghiêng về đâu" (khối Đánh giá ngành và ba chart theo dõi).
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | Chuỗi cá tra đi từ đâu đến đâu, doanh nghiệp đứng ở khâu nào? (tiêu đề khối "Bản đồ ngành") | Thẻ chữ 3 cột + sơ đồ SVG | Ba cột chữ "01 · Nguyên liệu", "02 · Chế biến & XK", "03 · Thuế & cạnh tranh"; bên dưới là sơ đồ "Chuỗi giá trị và vị trí doanh nghiệp niêm yết" 4 khâu (Đầu vào, Nuôi trồng, Chế biến, Thị trường) và hàng "Biến số kinh tế chi phối từng mắt xích" (giá thức ăn, chất lượng con giống, FCR, giá cá nguyên liệu, sản lượng thu hoạch, mức tự chủ vùng nuôi, hiệu quả chế biến…). Doanh nghiệp niêm yết gắn ở khâu chế biến: VHC, ANV, IDI, ACL | Bấm mã VHC, ANV, IDI, ACL | VASEP, Hải quan · WiData, FRED/IMF · BCTN, BCTC doanh nghiệp, Shinhan Securities · nội dung tĩnh, chỉ sửa khi có yêu cầu |
| 0.2 | Cá tra Việt Nam xuất khẩu chủ yếu đi đâu? · chart "Cơ cấu thị trường xuất khẩu cá tra Việt Nam" | Biểu đồ tròn rỗng (doughnut) kèm dòng tóm tắt từng thị trường (kim ngạch, tỷ trọng, % so cùng kỳ) | Kim ngạch xuất khẩu toàn ngành theo thị trường, triệu USD, lũy kế từ đầu năm; tỷ trọng trên tổng kim ngạch cùng kỳ; % so cùng kỳ | Nút kỳ: 9T/2026, 10T/2026 | VASEP; Hải quan · tháng · lũy kế đến 10T/2026 |
| 0.3 | Chi phí nuôi cá tra tập trung vào đâu? · chart "Cơ cấu giá thành nuôi cá tra thương phẩm" | Biểu đồ tròn rỗng (doughnut) | % giá thành khâu nuôi (không phải giá vốn chế biến, xuất khẩu) | Không có | VASEP; Funan Research · ước tính, không theo kỳ |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Dải KPI đầu sub-tab | KPI | "Giá cá nguyên liệu so với giá xuất khẩu · giá cá tra nguyên liệu" (một số %, kèm tháng T12/2026) | Không có | WiData |
| – | Đánh giá ngành · Luận điểm chính | Thẻ chữ + thang Tích cực / Trung lập / Tiêu cực | Nhãn "MINH HỌA", "Chưa chấm điểm", "Trung lập"; nội dung hiển thị "Chưa có luận điểm cho kỳ này." | Nút Gọn / Đầy đủ | (chưa có nội dung) |
| 1.1 | Giá cá nguyên liệu có tăng nhanh hơn giá bán? · "Giá cá nguyên liệu so với giá xuất khẩu (% so cùng kỳ)" | Line chart 2 đường | Giá cá tra thịt trắng (bình quân các tuần trong tháng) so với đơn giá EU nhập phi lê cá HS 0304 từ Việt Nam (EUR/kg), cùng tính % so cùng kỳ | Không có | WiData · tháng |
| 1.2 | Thị trường nào kéo, thị trường nào ghìm xuất khẩu năm nay? · "Tăng trưởng xuất khẩu cá tra lũy kế 2026 theo thị trường (% so cùng kỳ)" | Line chart 5 đường (mỗi đường một thị trường) | Lũy kế từ đầu năm; Trung Quốc = đại lục | Không có | VASEP, bản tin xuất khẩu cá tra hằng tháng 2026 · tháng |
| 1.3 | Biên gộp doanh nghiệp đi theo giá cá nguyên liệu thế nào? · "Biên gộp doanh nghiệp cá tra và giá cá nguyên liệu theo quý" | Line chart 2 đường, hai trục | Biên gộp = Σ lãi gộp ÷ Σ doanh thu thuần của VHC, ANV, IDI (%); giá cá tra thịt trắng bình quân quý (nghìn đ/kg) | Phóng to, Ghép, Chia sẻ ảnh | WiData · quý |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi từ ngoài vào trong: thị trường thế giới (Mỹ, cá thịt trắng cạnh tranh, EU, Trung Quốc) -> xuất khẩu của Việt Nam (kim ngạch, thị trường, sản phẩm và giá, doanh nghiệp) -> bảng giám sát từng thị trường nhập khẩu -> chuỗi sản xuất trong nước (giống, thức ăn, nuôi, giá bán) -> chính sách thuế và pháp lý. Mỗi chart được đặt dưới một câu hỏi bằng tiếng Việt.
**Sub-tab:** 01 Thị trường thế giới · 02 Xuất khẩu Việt Nam · 03 Thị trường xuất khẩu · 04 Chuỗi cá tra · 05 Chính sách

#### 2.1 Sub-tab "01 Thị trường thế giới"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| nhóm | MỸ | Tiêu đề nhóm | | | |
| 1.1 | Mỹ đang mua bao nhiêu cá tra Việt Nam, giá ra sao? · "Mỹ nhập khẩu phi lê cá tra Việt Nam theo tháng (triệu USD)" | Cột + line theo tháng | Phi lê cá tra đông lạnh (HTS 0304.62.0020), hàng từ Việt Nam; đường xám là cùng tháng năm trước | Kim ngạch / Sản lượng / Đơn giá; Phóng to, Ghép, Chia sẻ ảnh | NOAA Fisheries, số liệu nhập khẩu của Mỹ · tháng · đến 2026-09 |
| nhóm | CÁ THỊT TRẮNG CẠNH TRANH TẠI MỸ | Tiêu đề nhóm | | | |
| 1.2 | Cá tra rẻ hơn các loại cá thịt trắng khác bao nhiêu? · "Đơn giá nhập khẩu phi lê đông lạnh tại Mỹ theo loài cá (USD/kg)" | Line chart 5 loài | Giá trị hải quan ÷ khối lượng; cá tra (Việt Nam), rô phi (Trung Quốc), minh thái, cá nheo, cá tuyết | Bấm chú thích để bật cá tuyết | NOAA Fisheries · tháng |
| 1.3 | Cá tra đang giành hay mất chỗ trong phi lê nhập khẩu của Mỹ? · "Sản lượng nhập khẩu phi lê đông lạnh tại Mỹ, 12 tháng trượt (nghìn tấn)" | Line chart (6 đường: các loài và đường tỷ trọng đứt, trục phải) | Tổng 12 tháng; đường đứt: tỷ trọng cá tra Việt Nam trong 5 loài (%) | Không có | NOAA Fisheries · tháng |
| nhóm | EU VÀ TRUNG QUỐC | Tiêu đề nhóm | | | |
| 1.4 | EU mua phi lê cá Việt Nam nhiều hơn hay ít hơn, giá so với Trung Quốc thế nào? · "EU nhập khẩu phi lê cá HS 0304 từ Việt Nam (triệu USD)" | Cột + line theo tháng | HS 0304 = phi lê cá mọi loài (cá tra là phần lớn hàng Việt Nam); EU27 nhập từ ngoài khối; EUR quy USD theo tỷ giá bình quân tháng | Kim ngạch / Sản lượng / Đơn giá | WiData; FRED · tháng |
| 1.5 | Trung Quốc nhập phi lê cá từ Việt Nam đang tăng hay giảm? · "Trung Quốc nhập khẩu phi lê cá HS 0304 theo nước (triệu USD)" | Cột theo nước | Số Hải quan Trung Quốc, không gồm Hồng Kông | Không có | WiData · tháng |

#### 2.2 Sub-tab "02 Xuất khẩu Việt Nam"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| nhóm | KIM NGẠCH | Tiêu đề nhóm | | | |
| 2.1 | Xuất khẩu cá tra tháng gần nhất ra sao? · "Kim ngạch xuất khẩu cá tra theo tháng (triệu USD)" | Cột (3 chuỗi năm) | Toàn ngành; ở chế độ chuỗi tháng có đường đỏ là % so cùng kỳ do VASEP công bố (trục phải) | So cùng tháng / Chuỗi tháng | VASEP · tháng |
| 2.2 | Quy mô theo năm và các thị trường lớn thay đổi thế nào? · "Kim ngạch xuất khẩu cá tra theo thị trường chính (triệu USD)" | Cột nhiều chuỗi (6) theo năm | Cả năm; khối CPTPP (Mexico, Canada, Nhật Bản, Anh…) nên không cộng với các nước | Không có | VASEP · năm |
| nhóm | THỊ TRƯỜNG | Tiêu đề nhóm | | | |
| 2.3 | Thị trường nào đang kéo tăng trưởng? · hai chart: "Kim ngạch xuất khẩu cá tra theo thị trường, 9T/2026 (triệu USD)" và "Tăng trưởng xuất khẩu cá tra theo thị trường, 9T/2026 (%)" | 2 chart cột ngang | Kim ngạch và tỷ trọng; % so cùng kỳ VASEP công bố (cột xanh tăng, đỏ giảm) | Mỗi chart có nút 9T/2026 / Năm 2025 | VASEP · lũy kế |
| nhóm | SẢN PHẨM VÀ GIÁ | Tiêu đề nhóm | | | |
| 2.4 | Bán sản phẩm gì, giá bao nhiêu? · "Cơ cấu sản phẩm xuất khẩu cá tra (% kim ngạch)" và "Giá xuất khẩu bình quân cá tra theo thị trường (USD/kg)" | Cột cơ cấu (3 chuỗi) + line giá | Tỷ trọng trên tổng ba nhóm mã HS; đơn giá hàng Việt Nam tại nước nhập (Mỹ: phi lê cá tra đông lạnh; EU: phi lê cá HS 0304) | Chart giá: Đơn giá / Khối lượng | VASEP; NOAA Fisheries; WiData (EU27); FRED |
| nhóm | DOANH NGHIỆP | Tiêu đề nhóm | | | |
| 2.5 | Doanh nghiệp nào dẫn đầu xuất khẩu? · "Thị phần doanh nghiệp xuất khẩu cá tra, toàn ngành, 10T/2024 (%)" | Cột ngang | % kim ngạch cá tra; cột đậm là doanh nghiệp niêm yết; kỳ ghi ở tiêu đề (10T/2024) | Toàn ngành / Sang Trung Quốc / Sang Mỹ / Sang Ai Cập; Phóng to, Ghép, Chia sẻ ảnh | VASEP · số theo kỳ công bố |

#### 2.3 Sub-tab "03 Thị trường xuất khẩu"
Một khối duy nhất "Thị trường nào đang mua cá tra Việt Nam, và Việt Nam đang giành hay mất thị phần?" theo kiểu "Global Market Monitor" (tên chart giữ tiếng Anh).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Thanh chọn thị trường và khung thời gian | Nút | Chọn phạm vi: Tổng quan toàn cầu, Trung Quốc, Mỹ, Brazil, EU & Anh, Mỹ Latinh, ASEAN, Trung Đông & châu Phi, Thị trường khác | Khung 1Y / 3Y / 5Y / 10Y / All | – |
| – | Tóm tắt thị trường (câu chữ: nguồn tăng trưởng do sản lượng hay đơn giá) | Thẻ chữ | Một câu kết luận sinh từ dữ liệu | Không có | tính từ cùng nguồn Monitor |
| – | Global Market Monitor — nguồn cung Việt Nam theo thị trường | Bảng | Cột: Thị trường · Kim ngạch (triệu USD) · Sản lượng (nghìn tấn) · Đơn giá (USD/kg) · so cùng kỳ tháng · R3M so cùng kỳ · Tỷ trọng R12M · Đóng góp tăng trưởng · Sparkline 24T · Kỳ mới nhất | Bấm dòng để mở sub-tab thị trường; "Cột hiển thị" | NOAA Fisheries FOSS · mức độ tin cậy Level A (Mỹ) / Level B (còn lại) · kỳ 3 tháng đến T9/26 |
| – | Export Growth Heatmap — R3M so cùng kỳ theo thị trường | Heatmap | Màu xanh tăng / đỏ giảm so cùng kỳ; tối đa 36 tháng gần nhất | Kim ngạch / Sản lượng / Đơn giá | tính từ cùng nguồn Monitor |
| – | Nguồn cung Việt Nam — sản lượng (nghìn tấn, Rolling 3M) | Line chart | Sản lượng cá tra/catfish nhập từ Việt Nam theo thị trường | Kim ngạch / Sản lượng / Đơn giá; Tháng / R3M / R12M | Comtrade/NOAA |
| – | Giá phi lê cá tra Việt Nam — đơn giá (USD/kg) | Line | Đơn giá = Σ kim ngạch ÷ Σ sản lượng cùng dạng sản phẩm (không lấy trung bình cộng) | Tháng / R3M / R12M | Comtrade/NOAA |
| – | Geographic Mix Evolution | Line chart | Cơ cấu thị trường nguồn cung Việt Nam, % theo sản lượng (R3M) | Sản lượng / Kim ngạch | Comtrade/NOAA |
| – | Market Growth Contribution (điểm %) | Cột + line | Đóng góp vào tăng trưởng kim ngạch R3M so cùng kỳ = Δ kim ngạch thị trường ÷ tổng kim ngạch kỳ gốc | Không có | Comtrade/NOAA |
| – | Volume–Price–Mix Bridge (R12M) | Waterfall | Kim ngạch 12 tháng đến T9/26 so với 12 tháng trước, tách lượng, giá, cơ cấu | Không có | Comtrade/NOAA; đơn giá = Σ q1×Δp; cơ cấu = Σ q1p0 − Q1P0 |
| – | Market Concentration Tracker | Line chart 4 đường | Tỷ trọng kim ngạch R12M các thị trường đã nạp; HHI (trục phải, 0 đến 10.000) | Không có | Comtrade/NOAA |

#### 2.4 Sub-tab "04 Chuỗi cá tra"
Chia 3 nhóm: Giống, thức ăn · Nuôi, cá nguyên liệu · Giá bán, chênh lệch.
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 4.1 | Giá cá giống đang cao hay thấp so với các năm trước? · "Giá cá tra giống (nghìn đ/kg)" | Line | Giá theo tuần, Đồng Tháp, giá thấp trong khoảng giá VASEP; đường xám cùng tuần năm trước | Theo tuần / Theo mùa vụ; 1 năm / 3 năm / Tất cả | WiData · tuần |
| 4.2 | Nguyên liệu đạm thực vật của thức ăn cá đang rẻ hay đắt? · "Giá bã đậu nành và ngô CBOT" | Line hai trục | Hợp đồng tương lai sàn Chicago, đóng cửa cuối tuần; bã đậu nành (USD/short ton), ngô (US cent/bushel) | 6 tháng / 1 năm / 3 năm / Tất cả | WiData · tuần |
| 4.3 | Bột cá, nguồn đạm đắt nhất trong thức ăn, biến động thế nào? · "Giá bột cá thế giới (USD/tấn)" | Line | Bình quân tháng; đường xám cùng tháng năm trước | 2 năm / 5 năm / Tất cả; Phóng to, Ghép, Chia sẻ ảnh | FRED · tháng |
| 4.4 | Sản lượng cá tra nuôi tăng bao nhiêu? · "Sản lượng cá tra lũy kế từ đầu năm (nghìn tấn)" | Line chart 4 đường | Mỗi điểm là một kỳ Cục Thống kê công bố; chế độ % so cùng kỳ | Sản lượng / % so cùng kỳ | Cục Thống kê · kỳ công bố |
| 4.5 | Giá cá nguyên liệu đang ở đâu so với cùng kỳ? · "Giá cá tra nguyên liệu (nghìn đ/kg)" | Line | Cá tra thịt trắng, giá theo tuần, Đồng Tháp; đường xám cùng tuần năm trước | 1 năm / 3 năm / Tất cả | WiData · tuần |
| 4.6 | Giá bán phi lê gấp mấy lần giá cá nguyên liệu? · "Giá phi lê cá tra vào Mỹ và giá cá nguyên liệu (USD/kg)" | Line, trục phải là số lần | Phi lê: đơn giá Mỹ nhập từ Việt Nam; cá nguyên liệu: nguyên con quy USD theo tỷ giá trung tâm | 2 năm / 3 năm / Tất cả | NOAA Fisheries; WiData · tháng |
| 4.7 | Giá cá có theo kịp chi phí thức ăn? · "Giá cá nguyên liệu so với giá nguyên liệu thức ăn (chỉ số)" | Line chỉ số | Tháng đầu kỳ = 100; bã đậu nành, ngô, bột cá: giá thế giới quy VND theo tỷ giá trung tâm | 1 năm / 3 năm / 5 năm | WiData; FRED · tháng |
| (số mục chưa xác định) | Chi phí nuôi và thức ăn gồm những gì? · "Cơ cấu chi phí thức ăn nuôi cá tra (%)" | Sơ đồ/cơ cấu SVG | Tỷ trọng các cấu phần chi phí thức ăn | Không có | FinSuccess ước tính · không theo kỳ |

#### 2.5 Sub-tab "05 Chính sách"
Có 6 nhãn con: CBPG cá tra · Lịch rà soát & hoàng hôn · Thuế Mỹ chung · Thẻ vàng IUU · MMPA (NOAA) · Mới duyệt gần đây.
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 5.1 | Mỗi doanh nghiệp cá tra chịu mức CBPG bao nhiêu qua các kỳ? · "Mức CBPG cá tra theo doanh nghiệp qua các kỳ rà soát (USD/kg)" | Line chart 8 đường (mỗi doanh nghiệp một đường) | Kết luận cuối từng kỳ POR (đã gồm sửa theo phán quyết tòa); điểm rỗng là kết quả sơ bộ; không có điểm là doanh nghiệp không được rà soát kỳ đó | Tất cả / Doanh nghiệp niêm yết | Federal Register, lệnh CBPG A-552-801 · theo sự kiện |
| (cùng nhãn 5.1) | Kết quả sơ bộ POR22 thay đổi mức thuế thế nào? · "Mức CBPG kết luận cuối gần nhất và sơ bộ POR22 (USD/kg)" | Cột ngang | Kết luận cuối gần nhất từng doanh nghiệp so với sơ bộ POR22; Vĩnh Hoàn đã rút khỏi lệnh nên không còn trong chart | Phóng to, Ghép, Chia sẻ ảnh | Federal Register |
| 5.4 | Kỳ rà soát nào đang chờ kết luận, hạn khi nào? | Gantt | Kỳ POR (nhạt), khởi xướng -> sơ bộ (vàng), sơ bộ -> kết luận cuối (xanh đậm), hạn theo luật (nét đứt) | Không có | Federal Register; hạn theo 19 CFR 351.213 |
| (cùng nhãn 5.4) | Mỗi kỳ mất bao lâu, lệnh có còn được duy trì? · "Lệnh CBPG cá tra qua các lần rà soát hoàng hôn (năm)" | Cột ngang hai đoạn | Lệnh A-552-801 ban hành 12/08/2003; thời gian khởi xướng -> kết luận DOC -> quyết định duy trì | Không có | Federal Register |
| 5.7 | Ngoài CBPG, cá tra vào Mỹ chịu thêm những lớp thuế nào? | Cột xếp lớp theo doanh nghiệp | HTSUS 0304.62, thuế MFN 0%, chưa gồm CBPG (USD/kg); ngày theo hiệu lực văn bản gốc | Không có | Federal Register, Biểu thuế HTSUS, CBP |
| 5.9 | Việc gỡ thẻ vàng IUU đang ở đâu? · "Tiến độ khắc phục 38 khuyến nghị của EC sau thanh tra lần 5 (số khuyến nghị)" | Mốc thời gian + chart tiến độ | Chấm đỏ: đợt thanh tra; chấm xanh: kế hoạch khắc phục; số liệu đến 30/09/2026 | Không có | Trung tâm WTO, Thương hiệu và Công luận, Cổng TTĐT Hà Tĩnh, VnEconomy; Báo Đấu thầu |
| 5.11 | MMPA chặn bao nhiêu nghề cá Việt Nam vào Mỹ? · "Các mốc MMPA với thủy sản Việt Nam (năm)" | Mốc thời gian | Áp dụng từ 01/01/2026; quy định -> kết luận tương đương -> lệnh cấm | Không có | Tuổi Trẻ; Federal Register |
| – | 12 tháng qua có văn bản nào mới? | Timeline chấm | Từ 14/12/2025 đến 14/12/2026; rê chuột vào chấm để xem văn bản | Rê chuột | Federal Register, CBP, Biểu thuế HTSUS, Trung tâm WTO, Báo Đấu thầu, VnEconomy, Cổng TTĐT Hà Tĩnh |

### 3. Luồng dữ liệu
- Nguồn chính: VASEP (xuất khẩu tháng, thị phần doanh nghiệp, giá nguyên liệu tuần), NOAA Fisheries/FOSS và Comtrade (nhập khẩu Mỹ và các thị trường), WiData qua WiMCP (EU, Trung Quốc, giá cá, giá khô đậu/ngô, biên gộp), FRED/IMF (bột cá, tỷ giá), Cục Thống kê (sản lượng nuôi), Federal Register (CBPG, POR), BCTC doanh nghiệp (biên gộp).
- Tần suất theo `updates/registry.json`: XK thủy sản theo nước hằng tháng (script công khai + Wi, các ngày 3 và 28); giá cá tra, cá giống, khô đậu, ngô theo tuần/mỗi lượt refresh; VASEP tổng kết tháng khoảng ngày 10 đến 20; lịch POR từ Federal Register hằng ngày 07:30; CBPG, thuế và IUU/MMPA theo sự kiện (tay, Claude đọc tài liệu); cơ cấu chi phí nuôi là ước tính nhập tay.
- File dữ liệu chính: `data/pangasius/web/{overview,world,export,chain,policy}.js`, `data/pangasius/market/gmi-*.js` (Global Market Monitor, kho `warehouse.json`), `data/pangasius-structure.js`, `data/seafood-public-data.js`, `data/seafood-wi-data.js`, `data/sector-assessment/pangasius.json`. Script dựng: `scripts/build_pangasius_{overview,world,export,chain,policy,gmi,map}.py`.
- Chỉ tiêu dẫn xuất: biên gộp nhóm = Σ lãi gộp ÷ Σ doanh thu thuần của VHC, ANV, IDI; đơn giá = Σ kim ngạch ÷ Σ sản lượng; R3M/R12M = tổng 3 và 12 tháng trượt, so cùng kỳ; đóng góp tăng trưởng = Δ kim ngạch thị trường ÷ tổng kim ngạch kỳ gốc; HHI từ tỷ trọng R12M; cầu nối lượng–giá–cơ cấu; chỉ số giá cá so thức ăn lấy tháng đầu kỳ = 100.

### 4. Ghi chú quan sát
- Khối "Đánh giá ngành · Luận điểm chính" ở sub-tab Triển vọng hiển thị "Chưa có luận điểm cho kỳ này", nhãn "MINH HỌA" và "Chưa chấm điểm" (khối trống).
- Sơ đồ "Bản đồ ngành" của trang Cá tra có chữ về tôm (cột Nguyên liệu, Chế biến & XK, Thuế & cạnh tranh nhắc tôm, Ecuador, Ấn Độ); tiêu đề bản đồ và chart là cá tra.
- Chart "Thị phần doanh nghiệp xuất khẩu cá tra" ghi kỳ 10T/2024, cũ hơn các chart khác (đến 10T/2026).
- Các chart ở sub-tab 03 có tên tiếng Anh (Global Market Monitor, Export Growth Heatmap, Geographic Mix Evolution, Market Growth Contribution, Volume–Price–Mix Bridge, Market Concentration Tracker), khác với văn phong câu hỏi tiếng Việt ở các sub-tab còn lại.
- Số thứ tự mục ở sub-tab Chính sách không liên tục (5.1, 5.4, 5.7, 5.9, 5.11); mục "Mới duyệt gần đây" không hiển thị số mục trong dữ liệu trích.
- Nội dung gần trùng giữa hai tab: tăng trưởng xuất khẩu theo thị trường xuất hiện ở Tổng quan (1.2, lũy kế 2026) và ở Bức tranh ngành 2.3; giá cá nguyên liệu và giá thức ăn xuất hiện ở Tổng quan 1.1 và Bức tranh ngành 4.5, 4.7; cơ cấu thị trường xuất khẩu ở Tổng quan 0.2 và Bức tranh ngành 2.3.
- Sub-tab 04 chứa một mục sơ đồ cơ cấu chi phí thức ăn là ước tính FinSuccess, không có kỳ dữ liệu.

---

## D8. Tôm

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Số mã niêm yết (3 mã) · Vốn hóa ngành (nghìn tỷ đ) · P/E trung vị (kèm mức trung bình 5 năm) · P/B trung vị (kèm mức trung bình 5 năm) · dòng nguồn "WiData" kèm ngày cập nhật.

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Trả lời "chuỗi tôm đi từ đâu đến đâu, doanh nghiệp đứng ở khâu nào" bằng một sơ đồ chuỗi giá trị lớn, rồi sang khối đánh giá ngành và ba biến cần theo dõi cho các quý tới (thị trường xuất khẩu, giá tôm nguyên liệu và vị thế ở Mỹ, kỳ rà soát CBPG). Không có chart số liệu theo thời gian trong tab này.
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | Chuỗi tôm đi từ đâu đến đâu, doanh nghiệp đứng ở khâu nào? (khối "Bản đồ ngành" gồm ba cột chữ "01 · Nguyên liệu", "02 · Chế biến & XK", "03 · Thuế & cạnh tranh") | Thẻ chữ 3 cột | Tôm bố mẹ nhập khẩu 85%, 2.200 cơ sở giống, thức ăn 60% chi phí nuôi; sản phẩm sơ chế và giá trị gia tăng, thị trường Mỹ, Trung Quốc, Hồng Kông, Nhật, Hàn Quốc; CBPG, CVD, Mục 301, cạnh tranh Ecuador, Ấn Độ | Không có | FinSuccess tổng hợp |
| 0.1 (tiếp) | "Chuỗi giá trị ngành tôm Việt Nam" (ba khối Đầu vào · Quá trình sản xuất · Đầu ra) | Sơ đồ SVG | Khối "Tự nuôi hoặc thu mua tôm nguyên liệu" (tôm bố mẹ nhập khẩu theo nước, tôm giống, tự nuôi / thu mua); "Cơ cấu chi phí nuôi tôm" (thức ăn 60%, giống 15%, năng lượng 15%, thuốc 10%); "Sản phẩm tôm tươi" (tôm nguyên con, PDTO, PTO, PD); "Chế biến tăng giá trị" (nobashi, tempura, tôm hấp, há cảo; giá sơ chế 5–7 USD/kg so với giá trị gia tăng 10–15 USD/kg); "Xuất khẩu năm 2023" (nội dung chi tiết chưa trích) | Nút "i" xem chú thích | FinSuccess tổng hợp; số xuất khẩu ghi là năm 2023 |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Đánh giá ngành · Luận điểm chính | Thẻ chữ + thang Tích cực / Trung lập / Tiêu cực | Nhãn "MINH HỌA", "Chưa chấm điểm", "Trung lập"; nội dung "Chưa có luận điểm cho kỳ này." | Gọn / Đầy đủ | (chưa có nội dung) |
| 1.1 | Ba biến nào sẽ quyết định kết quả các quý tới? · "Ba biến cần theo dõi" | 3 thẻ chữ có số tự lấy | (1) Dịch chuyển thị trường xuất khẩu: VASEP tôm 10T/2026, tôm sang Trung Quốc + Hồng Kông và Mỹ 2T/2026, hàm ý về Mục 301 với FMC, MPC. (2) Giá tôm nguyên liệu so với vị thế ở Mỹ: giá tôm thẻ Cà Mau 50 con/kg, thị phần giáp xác của Mỹ 12 tháng (Việt Nam, Ấn Độ). (3) Kỳ rà soát CBPG tôm: POR19 cuối cùng 06/11/2026 theo doanh nghiệp, CVD. Mỗi thẻ có "Hàm ý" và "Kiểm tiếp" kèm liên kết về Bức tranh ngành, Tài chính ngành | Liên kết sang mục liên quan | VASEP; WiData; US Census; Federal Register · số trong thẻ cập nhật theo dữ liệu trên trang |
| – | Phân tích AI ngày 09/10/2026 (bản cũ, giữ để đối chiếu) | Mục gập | Nội dung chưa mở trong lần đọc | Bấm để mở | (chưa xác định) |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi từ thế giới (giá nhập, xuất khẩu của ba nước cung cấp, thị phần ở Mỹ) -> thị trường Việt Nam (xuất khẩu, giá, thị trường, đầu vào) -> sản lượng và doanh số của doanh nghiệp đầu ngành (FMC) -> chính sách thuế và hiệp định. Mỗi chart đi kèm một câu hỏi tiếng Việt; có thanh chọn số năm hiển thị chung đầu sub-tab (3, 5, 8, 10, Tất cả) ở hai sub-tab đầu.
**Sub-tab:** 01 Thị trường thế giới · 02 Thị trường Việt Nam · 03 Sản lượng doanh nghiệp · 04 Chính sách

#### 2.1 Sub-tab "01 Thị trường thế giới"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | Tôm Việt Nam bán đắt hay rẻ hơn Ấn Độ, Ecuador ở từng thị trường? · "Giá nhập khẩu tôm theo nước xuất xứ" | Line chart 3 đường + bảng dữ liệu gập | USD/kg, theo tháng; Việt Nam so với Ấn Độ, Ecuador | Mỹ / Nhật Bản / Hàn Quốc / EU; "Xem bảng dữ liệu" | WiData, US Census Bureau; FRED · tháng |
| 1.2 | Việt Nam, Ấn Độ, Ecuador xuất khẩu bao nhiêu tôm, dạng thô hay chế biến? · "Xuất khẩu tôm theo nước và sản phẩm" | Cột chồng + bảng dữ liệu gập | Theo tháng; kim ngạch, sản lượng, giá bình quân; thô so với chế biến | Việt Nam / Ấn Độ / Ecuador; Kim ngạch / Sản lượng / Giá bình quân; "Xem bảng dữ liệu" | VASEP; WiData; CNA Ecuador · tháng |
| 1.3 | Tôm Việt Nam đang giữ hay mất thị phần ở Mỹ? · "Thị phần trong nhập khẩu thủy sản của Mỹ (% giá trị)" | Line chart 3 đường | Thị phần của VN cá phi lê HS 0304, VN giáp xác HS 0306, Ấn Độ HS 0306 | Bảng, Tùy chỉnh, bật/tắt từng đường; Phóng to, Ghép, Chia sẻ ảnh | WiData bảng 312 (số hiệu bảng) |

#### 2.2 Sub-tab "02 Thị trường Việt Nam"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| nhóm | XUẤT KHẨU | Tiêu đề nhóm | | | |
| 2.1 | Kim ngạch xuất khẩu tôm tháng này cao hay thấp hơn cùng kỳ? · "Kim ngạch xuất khẩu tôm Việt Nam theo tháng" | Cột 3 chuỗi (so cùng tháng các năm) + bảng gập | Triệu USD | "Xem bảng dữ liệu" | VASEP · tháng |
| 2.2 | Tôm Việt Nam bán giá bao nhiêu ở từng thị trường? · "Giá xuất khẩu tôm Việt Nam theo thị trường" | Line chart 4 đường + bảng gập | USD/kg, theo tháng; đơn giá do nước nhập khẩu ghi nhận hàng từ Việt Nam | "Xem bảng dữ liệu" | WiData, US Census Bureau; FRED · tháng |
| 2.3 | Thị trường nào đang kéo kim ngạch? · "Xuất khẩu thủy sản theo thị trường (triệu USD)" | Cột 5 chuỗi | Trung Quốc, Mỹ, Nhật Bản, Hàn Quốc, Khác (EU, ASEAN…) | Bảng, Tùy chỉnh, bật/tắt từng thị trường; Phóng to, Ghép, Chia sẻ ảnh | Hải quan Việt Nam · tháng |
| 2.4 | Tôm đóng góp bao nhiêu, bán sang thị trường nào? · bốn chart: "XK tôm, cá tra, cá ngừ 10T/2026 theo VASEP (tỷ USD)"; "Tôm và cá tra 2T/2026 theo thị trường (triệu USD)"; "XK thủy sản 10T/2026 theo thị trường (tỷ USD)"; "Xuất khẩu thủy sản theo thị trường (triệu USD)" | 4 chart cột (chart cuối cột + line) | Tỷ trọng tôm trong ba mặt hàng; tôm và cá tra sang từng thị trường; thủy sản theo thị trường theo kỳ lũy kế và theo tháng | Chart 2: Tôm / Cá tra; chart 4: Trung Quốc / Mỹ / Nhật Bản / Hàn Quốc; mục gập "Lưu ý dữ liệu"; Bảng, Tùy chỉnh | VASEP – XK thủy sản 10 tháng; Trung tâm WTO – tôm; Hải quan Việt Nam · kỳ 10T/2026 và 2T/2026 |
| nhóm | ĐẦU VÀO | Tiêu đề nhóm | | | |
| 2.5 | Giá bã đậu nành và ngô — nguyên liệu thức ăn tôm — đang đi hướng nào? · "Giá nguyên liệu thức ăn tôm" | Line chart 2 đường, hai trục + bảng gập | Bã đậu nành (USD/tấn), ngô (US cent/bushel), CBOT | 6 tháng / 1 năm / 3 năm / Tất cả; "Xem bảng dữ liệu" | WiData · CBOT hợp đồng tương lai · theo tuần |
| 2.6 | Giá tôm nguyên liệu theo vùng và cỡ đang tăng hay giảm? · "Giá tôm thẻ nguyên liệu: Cà Mau 50 con/kg và Đồng Tháp (nghìn đ/kg)" | Cột/line 2 chuỗi | Cà Mau 50 con/kg (Wi); Đồng Tháp 50 – 100 con/kg (VASEP) | Bảng, Tùy chỉnh, bật/tắt từng chuỗi | WiData (mã chuỗi 74379); VASEP |

#### 2.3 Sub-tab "03 Sản lượng doanh nghiệp"
Toàn bộ dựa trên bản tin tháng của FMC; dòng nhãn "Kỳ 11/2026 · Công bố 02/12/2026 · Bản tin FMC".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Dải 6 KPI | KPI | Doanh số tháng (triệu USD) · Doanh số so cùng kỳ (%) · Tôm tiêu thụ (tấn, tôm thành phẩm) · Tôm tiêu thụ so cùng kỳ (%) · Doanh số YTD (từ tháng 1, triệu USD) · Doanh số YTD so cùng kỳ (so cùng số tháng) | Không có | FMC · Bản tin · tháng |
| nhóm | Doanh số và sức cầu | Tiêu đề nhóm | | | |
| – | Doanh số theo tháng | Cột + line | Triệu USD; gồm số suy ra từ bản tin lũy kế của FMC và số báo chí dẫn lại bên cạnh số doanh nghiệp công bố | Phóng to, Ghép, Chia sẻ ảnh; mục gập "Lưu ý dữ liệu" | FMC · Bản tin · kỳ 11/2026 |
| – | Doanh số 3 và 12 tháng gần nhất | Line chart 2 đường | Triệu USD | Giá trị / so cùng kỳ | FMC · tháng |
| – | Mùa vụ doanh số | Line chart 3 đường | Triệu USD theo tháng lịch, các năm | Không có | FMC · tháng |
| nhóm | Sản lượng và hiệu suất tiêu thụ | Tiêu đề nhóm | | | |
| – | Tôm thành phẩm sản xuất và tiêu thụ | Cột 2 chuỗi | Tấn | Phóng to, Ghép, Chia sẻ ảnh | FMC · tháng |
| – | Tăng trưởng sản lượng tôm | Line chart 2 đường | % so cùng kỳ | Phóng to, Ghép, Chia sẻ ảnh | FMC · tháng |
| nhóm | Nông sản | Tiêu đề nhóm | | | |
| – | Nông sản thành phẩm sản xuất và tiêu thụ | Cột + line | Tấn | Phóng to, Ghép, Chia sẻ ảnh | FMC · tháng |
| nhóm | FMC và xuất khẩu tôm Việt Nam | Tiêu đề nhóm | | | |
| – | Tăng trưởng FMC và kim ngạch xuất khẩu tôm | Cột 2 chuỗi | % so cùng kỳ: doanh số FMC so với kim ngạch xuất khẩu tôm cả nước | Phóng to, Ghép, Chia sẻ ảnh | FMC · Bản tin; VASEP · tháng |
| – | Độ phủ · 61/83 tháng có doanh số | Mục gập | Mức đủ dữ liệu theo tháng | Bấm để mở | FMC |

#### 2.4 Sub-tab "04 Chính sách"
Ba nhãn con: CBPG & CVD · Thuế chung của Mỹ · EVFTA, CPTPP. Mỗi chart có mục gập "Giải thích & căn cứ".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| (CBPG & CVD) | Mỗi kỳ rà soát, doanh nghiệp tôm Việt Nam chịu mức CBPG bao nhiêu? · "Mức CBPG tôm Việt Nam qua các kỳ rà soát hành chính (%)" | Cột + line, 5 chuỗi | Lệnh A-552-802; kết luận cuối từng kỳ (kỳ rà soát 1/2 đến 31/1); kỳ không có cột là doanh nghiệp chịu mức toàn quốc | Giải thích & căn cứ | Federal Register · theo kỳ rà soát |
| (CBPG & CVD) | Kết luận cuối kỳ 2024–2025 đổi mức thuế của từng doanh nghiệp ra sao? · "Kết luận cuối kỳ 2024–2025 đổi mức CBPG của từng doanh nghiệp thế nào so với kỳ 2023–2024? (%)" | Cột ngang 2 chuỗi | Kết luận cuối 06/11/2026 (FR 2026-22660) so với 23/02/2026 (FR 2026-03511); Fimex/Sao Ta không có mức riêng ở kỳ trước | Giải thích & căn cứ | Federal Register |
| (CBPG & CVD) | Thuế chống trợ cấp tôm Việt Nam thấp hay cao hơn Ecuador, Ấn Độ? · "Thuế chống trợ cấp (CVD) tôm … (% giá trị)" | Cột ngang | Mức trợ cấp theo lệnh CVD ban hành 26/12/2024; không vẽ Thông Thuận 221,82% | Phóng to, Ghép, Chia sẻ ảnh; Giải thích & căn cứ | Federal Register: lệnh CVD tôm Ecuador, Ấn Độ, Việt Nam |
| (Thuế chung của Mỹ) | Cộng các lớp thuế, tôm Việt Nam vào Mỹ chịu nhiều hơn đối thủ bao nhiêu? | Chart (1 canvas) | CBPG + CVD + thuế chung theo nước (Mục 301 từ 24/07/2026); mức mới nhất đến 02/12/2026; cộng thẳng, chưa gồm thuế MFN | Giải thích & căn cứ | Federal Register, USTR, Bộ Công Thương |
| (Thuế chung của Mỹ) | Thuế chung của Mỹ với tôm đã đổi thế nào, Việt Nam đang cao hơn đối thủ bao nhiêu? | Chart (1 canvas) | Thuế đối ứng (IEEPA) -> phụ thu Mục 122 -> Mục 301; ngày theo hiệu lực văn bản gốc; chưa gồm CBPG, CVD | Giải thích & căn cứ | Federal Register, Bộ Công Thương Việt Nam, Thomson Reuters |
| (EVFTA, CPTPP) | EVFTA, CPTPP đưa thuế tôm vào EU, Nhật Bản, Canada về 0% khi nào? | Chart (1 canvas) | Thuế EU theo biểu cam kết EVFTA (hiệu lực 01/08/2020); Nhật Bản, Canada 0% ngay khi CPTPP có hiệu lực (14/01/2019) | Giải thích & căn cứ | Trung tâm WTO – chuyên san EVFTA ngành thủy sản; Trung tâm WTO, VCCI về cam kết thủy sản của CPTPP |

### 3. Luồng dữ liệu
- Nguồn chính: VASEP (xuất khẩu tôm theo tháng, bản tin), Hải quan Việt Nam (thủy sản theo thị trường), WiData qua WiMCP (giá nhập khẩu theo nước, thị phần ở Mỹ bảng 312, giá tôm Cà Mau, CBOT), US Census, FRED, CNA Ecuador, FMC (bản tin tháng), Federal Register, USTR, Bộ Công Thương, Trung tâm WTO.
- Tần suất theo `updates/registry.json`: thị trường tôm (giá nhập theo nước, xuất khẩu theo sản phẩm) hằng tháng (ngày 10, 20); tôm Cà Mau, CBOT theo tuần; số FMC mỗi tháng khi bản tin ra (script `scripts/update_fmc_monthly.py`); tab Chính sách theo dõi sự kiện (tay, theo văn bản Federal Register; mốc kế tiếp: kết quả sơ bộ kỳ rà soát 2025–2026 dự kiến 2027); sơ đồ chuỗi giá trị là nội dung tĩnh.
- File dữ liệu chính: `data/shrimp-market.js` (nguồn `data/shrimp/{us_imports,vn_exports,ecuador_exports}.json`), `data/shrimp-policy.js` (nguồn `data/shrimp/policy.json`), `data/fmc-monthly.js` (nguồn `data/fmc/`), `data/seafood-public-data.js`, `data/seafood-wi-data.js`, `data/sector-assessment/shrimp.json`. Script dựng: `scripts/build_shrimp_market.py`, `scripts/build_shrimp_policy.py`.
- Chỉ tiêu dẫn xuất: giá nhập khẩu = trị giá ÷ lượng; số FMC "suy ra" từ bản tin lũy kế (hiệu giữa hai kỳ lũy kế); tăng trưởng FMC và xuất khẩu tính % so cùng kỳ; thuế gộp = CBPG + CVD + thuế chung theo nước (cộng thẳng).

### 4. Ghi chú quan sát
- Khối "Đánh giá ngành · Luận điểm chính" hiển thị "Chưa có luận điểm cho kỳ này", nhãn "MINH HỌA", "Chưa chấm điểm".
- Tab "Tổng quan ngành" không có chart số liệu; sơ đồ chuỗi ghi số xuất khẩu năm 2023 (cũ hơn các số 2026 ở chỗ khác); mục "Phân tích AI ngày 09/10/2026" là bản cũ giữ để đối chiếu.
- Chart "Xuất khẩu thủy sản theo thị trường (triệu USD)" xuất hiện hai lần ở sub-tab 02 (mục 2.3 và trong nhóm 2.4), với bộ lọc khác nhau; chart 2.4 "Tôm và cá tra 2T/2026" ghi kỳ 2 tháng, ngắn hơn các chart 10T/2026.
- Sub-tab 03 "Sản lượng doanh nghiệp" chỉ có số của FMC (một doanh nghiệp), "Độ phủ 61/83 tháng có doanh số" nghĩa là một phần tháng chưa có số; dải KPI đầu sub-tab có doanh số YTD so cùng kỳ âm trong khi doanh số tháng so cùng kỳ dương (số ghi trên trang theo bản tin).
- Các sub-tab 03 và 04 không dùng nhóm số mục kiểu 1.x/2.x như hai sub-tab đầu; một số chart của sub-tab 02 và 03 không hiển thị nhãn số mục.
- Nội dung gần trùng giữa hai tab: ba biến ở Triển vọng 1.1 lặp lại số của Bức tranh ngành 1.3, 2.4, 2.6 và Chính sách.

---

## D9. Phân bón

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** (a) Dải giá chạy phía trên thanh tab: Urê Trung Đông, Urê Trịnh Châu, DAP, Kali MOP, TSP, Quặng phosphate, Khí TTF, LNG Nhật Bản, Khí Henry Hub, Than Newcastle, Dầu Brent, USD/VND (mỗi mục kèm % thay đổi). (b) Thẻ đầu trang: Số mã niêm yết, Vốn hóa ngành, P/E trung vị (kèm bình quân 5 năm), P/B trung vị (kèm bình quân 5 năm); nguồn ghi "WiData" kèm ngày cập nhật.

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Tab trả lời "phân bón đi từ nguyên liệu nào, qua nhà máy nào, tới ai" rồi "năng lực sản xuất nằm ở đâu". Đi từ sơ đồ chuỗi giá trị 4 khâu, sang bản đồ nhà máy, rồi công suất theo vùng và công nghệ. Sub-tab thứ hai là Triển vọng: khối Đánh giá ngành, Luận điểm chính, và "Ba biến nào sẽ quyết định kết quả các quý tới?".
**Sub-tab:** 00 Bản đồ ngành (mặc định) · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | Chuỗi giá trị và vị trí doanh nghiệp niêm yết (câu hỏi: "Phân bón đi từ nguyên liệu nào, qua nhà máy nào, tới ai?") | Sơ đồ chuỗi giá trị 4 cột | Cột 01 Nguyên liệu đầu vào (khí tự nhiên; than antraxit; quặng apatit, lưu huỳnh, amoniac; kali nhập khẩu MOP, SOP) · 02 Sản xuất, cung ứng phân bón đơn (urê từ khí: DPM, DCM; urê từ than: DHB; DAP, supe lân, lân nung chảy: DDV, LAS, VAF, NFC; phân kali; phân bón thành phẩm nhập khẩu) · 03 Sản xuất phân bón hỗn hợp (NPK: BFC, SFG, DPM, DCM, LAS, VAF, NFC; phân đơn bán thẳng) · 04 Phân phối và thị trường tiêu thụ (nhà phân phối, đại lý cấp 1–2; nhu cầu lúa gạo, cà phê và cây công nghiệp, rau màu và cây ăn trái; xuất khẩu). Thanh dưới "Yếu tố tác động xuyên chuỗi": chi phí nguyên liệu, giá phân bón thế giới, chính sách, nhu cầu nông nghiệp. Mã doanh nghiệp gắn vào từng khâu | Có chú giải loại luồng; (theo mô tả trong code, bấm khâu lọc thẻ doanh nghiệp, chưa kiểm khi chạy) | Báo cáo thường niên, website doanh nghiệp; BCTC hợp nhất (WiData). Mô tả định tính, không có kỳ số liệu |
| 0.2 | Bản đồ nhà máy và vùng nguyên liệu (câu hỏi: "Năng lực sản xuất phân bón nằm ở đâu, gần nguồn nguyên liệu nào?") | Bản đồ Việt Nam (có Hoàng Sa, Trường Sa) với nhà máy, vùng nguyên liệu và khung thẻ tóm tắt công suất | Chấm nhà máy, kích thước theo công suất; màu theo công nghệ (Urê từ khí, Urê từ than, DAP/MAP, Supe lân, Lân nung chảy, NPK). Vùng nguyên liệu: Apatit Lào Cai, Than TKV (Quảng Ninh), Khí Đông Nam Bộ, Khí PM3-CAA, Khí Lô B. Thẻ tóm tắt theo sản phẩm đang chọn (mặc định Urê: 4 nhà máy, tổng công suất thiết kế, công suất từng nhà máy DCM, DPM, Đạm Ninh Bình, DHB). Dòng chú thích: nhà máy gần vùng nguyên liệu không đồng nghĩa mua nguyên liệu từ vùng đó | Chọn Sản phẩm (Tất cả cùng kích thước, Urê, DAP/MAP, Supe lân, Lân nung chảy, NPK); Vùng (Tất cả, Đông Nam Bộ, Tây Nam Bộ, Bắc, Trung du & miền núi phía Bắc, Tây Nguyên, Bắc Trung Bộ); Doanh nghiệp (BFC, DAP số 2 – Vinachem, Việt Nhật, Baconco, Đạm Ninh Bình, DCM, DDV, DHB, DPM, LAS, NFC, SFG, VAF); bấm nhà máy xem nguyên liệu, nguồn cung, cơ chế chi phí, nguồn | BCTN, website doanh nghiệp, Petrovietnam, Vinachem, báo chuyên ngành. Nhập tay (`data/fertilizer/plants.json`, 23 nhà máy); công suất thiết kế, nhiều số từ tài liệu 2012–2018 |
| 1.1 | Công suất từng sản phẩm phân theo vùng và công nghệ thế nào? (khối "Năng lực sản xuất", nằm cuối cùng pane 00) | Cột chồng theo vùng, màu theo công nghệ; kèm biểu đồ tỷ trọng urê theo nguyên liệu; một dòng chú thích | "Công suất thiết kế theo vùng, phân màu theo công nghệ" (nghìn tấn/năm); "Công suất urê theo nguyên liệu đầu vào" (% công suất urê thiết kế trong nước: urê từ khí 59% DPM, DCM; urê từ than 41% DHB, Đạm Ninh Bình). Câu kết: công suất thiết kế có nguồn, vùng lớn nhất | Chọn sản phẩm (Urê, DAP/MAP, Supe lân, Lân nung chảy, NPK); nút Phóng to, Ghép, Chia sẻ ảnh; Bảng, Tùy chỉnh | Như 0.2 |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Đánh giá ngành | Khối điểm số (nhãn "MINH HỌA") | Điểm và quan điểm; hiện ghi "Chưa chấm điểm", "Trung lập" | (chưa xác định) | `data/sector-assessment/<khóa>.json` |
| – | Luận điểm chính | Danh sách thẻ chữ | Hiện ghi "Chưa có luận điểm cho kỳ này"; có ba nhãn Tích cực, Trung lập, Tiêu cực | Chế độ Gọn, Đầy đủ | Nhập tay |
| 1.1 | Ba biến nào sẽ quyết định kết quả các quý tới? | 3 thẻ chữ | (1) Giá urê; (2) Giá khí và giá dầu đầu vào; (3) Giá DAP, kali và sản lượng NPK. Mỗi thẻ: "số mới nhất tự lấy từ dữ liệu trên trang" (hiện ghi "Chưa đọc được số mới nhất trên trang"), Hàm ý, Kiểm tiếp (có liên kết sang sub-tab Bức tranh ngành tương ứng) | Bấm mở thẻ; liên kết sang Bức tranh | World Bank; Sàn Trịnh Châu; NSO; BCTC hợp nhất quý (cấu hình `outlook-config.js`) |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi từ toàn cảnh (Toàn ngành) xuống từng loại phân: urê, nguồn khí, lân và DAP, NPK và kali. Toàn ngành: KPI, cân đối cung cầu, mùa vụ, động lực nhu cầu nông nghiệp, thời tiết, chu kỳ giá thế giới, thương mại. Các sub-tab còn lại đều theo thanh luồng Đầu vào → Sản xuất → Đầu ra: chuỗi giá trị sản xuất, giá đầu vào, sản lượng hoặc công suất, giá bán và biên gộp.
**Sub-tab:** 01 Toàn ngành (mặc định) · 02 Phân đạm (urê) · 03 Nguồn khí · 04 Phân lân & DAP · 05 NPK & kali. Mỗi sub-tab có dòng "Dữ liệu mới nhất" và nút lọc "Số kỳ" (Tất cả…).

#### 2.1 Sub-tab "01 Toàn ngành"
Dòng trên cùng: "Dữ liệu mới nhất: T11/2026 (World Bank) · BCTC Q3/2026"; thẻ nhỏ "ENSO đang ở pha nào của chu kỳ?" (chỉ số ONI).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 01 | Bức tranh nhanh toàn ngành | 6 KPI + 3 đoạn chữ | KPI: Sản xuất nội địa (urê + NPK, nghìn tấn); Tiêu thụ biểu kiến (proxy); Nhập khẩu (lượng); Xuất khẩu (lượng); Chỉ số giá phân bón quốc tế (2010 = 100); Diện tích gieo cấy lúa Mùa (nghìn ha). Mỗi KPI có YoY, YTD. Ba đoạn chữ: Nguồn cung nội địa; Nhu cầu và mùa vụ; Xu hướng mặt bằng giá | – | Cục Thống kê (NSO), Cục Hải quan, World Bank; tháng T10–T11/2026 |
| 02 | Nguồn cung phân bón nội địa đang tăng hay giảm so với nhu cầu biểu kiến? (Cân đối cung cầu) | Cột chồng (nhập khẩu, sản xuất, xuất khẩu âm) + đường tiêu thụ biểu kiến | Sản xuất nội địa (urê + NPK), Nhập khẩu, Xuất khẩu (âm), Tiêu thụ biểu kiến, nghìn tấn. Tiêu thụ biểu kiến = sản xuất + nhập − xuất, chưa trừ tồn kho (ghi rõ trong ⓘ). Thiếu nhập khẩu T1/2025 | Tháng, Quý, Năm, Lũy kế YTD; Bảng | Cục Thống kê; Cục Hải quan (từ 01/2019); hàng tháng |
| 03 | Nhu cầu phân bón phát sinh vào những tháng nào trong năm? (Mùa vụ nông nghiệp) | Lịch mùa vụ 12 tháng, vạch "hôm nay" | Hàng: ĐBSCL Lúa (Đông Xuân, Hè Thu, Thu Đông), Miền Bắc (NSO) Lúa Đông Xuân/Xuân, Tây Nguyên Cà phê quanh năm. Pha: Xuống giống, Bón lót, Bón thúc, Thu hoạch. Có đoạn giải thích quy trình 4043 (lúa ĐBSCL) và ICM (cà phê) | Vùng (Tất cả, ĐBSCL, Miền Bắc (NSO), Tây Nguyên); Cây trồng (Tất cả, Lúa, Cà phê) | Gieo cấy, thu hoạch: Cục Thống kê; bón phân: QĐ 4043/QĐ-TT-TTBVTV (Cục Trồng trọt và BVTV); ICM của VJST (Viện KHKT Nông Lâm nghiệp Tây Nguyên); tiến độ đến 20/10/2026 |
| 04a | Diện tích các nhóm cây trồng chủ lực đang mở rộng hay thu hẹp? | Chart (đường/cột) 12 nhóm cây | Lúa, Ngô, Cà phê, Cao su, Hồ tiêu, Điều, Cây ăn quả, Rau, Sắn, Mía, Chè, Dừa; nghìn ha diện tích thu hoạch, 2010–2024 | Chế độ: Diện tích tuyệt đối, Cơ cấu, Tăng trưởng YoY, CAGR 5 và 10 năm; Bảng | FAOSTAT · Crops and livestock products; hàng năm, mới nhất 2024 |
| 04b | Giá nông sản chủ lực đang hỗ trợ hay gây áp lực lên sức mua phân bón? | 5 thẻ mini line chart | Gạo, Cà phê, Hồ tiêu, Cao su (đơn giá xuất khẩu hải quan, USD/tấn, proxy), Gạo 5% tấm An Giang (nội địa, VND/kg); mỗi thẻ có MoM, YoY, trung bình 12 tháng | Từng nông sản / Chuẩn hóa (2023 = 100) | Cục Hải quan; FAO GIEWS FPMA; hàng tháng, T11/2026 |
| 04c | Cường độ sử dụng phân bón của Việt Nam so với các nước trong khu vực? | Line chart | kg chất dinh dưỡng/ha đất canh tác (N + P₂O₅ + K₂O): Việt Nam, Thái Lan, Indonesia, Trung Quốc, Ấn Độ, Philippines, Malaysia, Bangladesh; 2000–2024 | So sánh khu vực / Việt Nam: N, P₂O₅, K₂O; Bảng | World Bank AG.CON.FERT.ZS; FAOSTAT · Fertilizers by Nutrient; hàng năm |
| 05a | ENSO đang ở pha nào của chu kỳ? (Thời tiết, nguồn nước và rủi ro mùa vụ) | Cột (dương: El Niño, âm: La Niña) | Chỉ số ONI, °C, từ 2010 đến 10/2026 | Bảng; Phóng to, Ghép, Chia sẻ ảnh | NOAA CPC · Oceanic Niño Index; hàng tháng |
| 05b | Mưa các vùng trọng điểm đang cao hay thấp hơn trung bình nhiều năm? | 5 thẻ mini chart | Mưa mm/tháng: ĐBSCL, Tây Nguyên, Đông Nam Bộ, Đồng bằng sông Hồng, Bắc Trung Bộ và Duyên hải miền Trung; so trung bình cùng tháng, 3 tháng gần nhất | Cửa sổ 2 năm, 3 năm, 5 năm | Open-Meteo (tái phân tích ERA5, 2 điểm lưới/vùng); hàng tháng |
| 06a | Mặt bằng giá phân bón thế giới đang ở đâu trong chu kỳ? (Chu kỳ giá và thị trường phân bón toàn cầu) | Line chart + vùng P25–P75 | Chỉ số phân bón (2010 = 100), có đường Trung vị lịch sử, vùng P25–P75, nhãn cao nhất/thấp nhất | Chỉ số phân bón / Urê, DAP, kali; Bảng | World Bank · Pink Sheet; hàng tháng, T11/2026 |
| 06b | Giá hiện tại cao hay thấp so với các giai đoạn lịch sử? | Thanh phân vị (bullet) 4 dòng | Chỉ số giá phân bón, Urê, DAP, Kali clorua (MOP): giá hiện tại, thấp nhất, cao nhất, phân vị | 5 năm, 10 năm, Toàn chuỗi (từ 2010) | World Bank · Pink Sheet |
| 06c | Nguồn cung quốc tế đang mở rộng hay thắt chặt? Xuất khẩu phân bón của Trung Quốc | Cột + đường bình quân trượt 12 tháng | Triệu USD theo tháng, HS 31 | Tháng + bình quân 12 tháng / Lũy kế YTD; Bảng | UN Comtrade (số do quốc gia báo cáo); mới nhất T12/2024 |
| 06d | Cầu nhập khẩu lớn nhất thế giới đang mạnh hay yếu? Nhập khẩu phân bón của Ấn Độ | Cột + đường bình quân trượt 12 tháng | Triệu USD theo tháng, HS 31 | Như 06c | UN Comtrade; mới nhất T8/2026 |
| 06e | Dòng chảy thương mại phân bón của Việt Nam đang đổi chiều ra sao? | Line/cột nhập và xuất | Nhập khẩu, Xuất khẩu của nhóm "phân bón các loại"; lượng (nghìn tấn), kim ngạch, đơn giá bình quân | Sản lượng, Kim ngạch, Đơn giá bình quân; Bảng | Cục Hải quan; hàng tháng, T11/2026 |

(Trang ghi nhãn mục là 01 đến 06; các chart con không có số riêng nên bảng dùng ký hiệu 04a, 04b…)

#### 2.2 Sub-tab "02 Phân đạm (urê)"
Dòng "Dữ liệu mới nhất: T11/2026 (World Bank) · 09/12/2026 (Trịnh Châu)". Thanh luồng Đầu vào (Khí & than) → Sản xuất (Sản lượng và công suất urê) → Đầu ra (Giá bán & biên gộp).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Hàng KPI | 6 KPI | Giá khí tự nhiên châu Âu (USD/MMBtu); LNG Nhật Bản; Dầu Brent bình quân tháng; Giá than Newcastle và giá urê (urê, quý); Sản lượng phân urê (nghìn tấn); Giá urê thế giới (USD/tấn); mỗi ô có kỳ và % so cùng kỳ | Số kỳ | World Bank, Cục Thống kê |
| 2.1 | Chuỗi giá trị sản xuất urê | Sơ đồ 6 cột | Nguyên liệu → Xử lý nguyên liệu → Bán thành phẩm → Tổng hợp → Tạo hạt → Thành phẩm; nhánh khí (DPM, DCM; reforming khí; urê hạt trong 46% N cho DPM, urê hạt đục cho DCM) và nhánh than (DHB, Đạm Ninh Bình; khí hóa than; tháp tạo hạt) | – | báo cáo phân tích DCM của VNDIRECT; VnExpress; VCSC |
| 2.2 | Giá khí và giá dầu, nguyên liệu của urê, đang ở đâu? | 2 line chart | Giá khí tự nhiên theo khu vực (Châu Âu TTF, LNG Nhật Bản, Mỹ Henry Hub, USD/MMBtu); Dầu Brent bình quân tháng (USD/thùng) | Bảng, Tùy chỉnh | World Bank · Pink Sheet; hàng tháng |
| 2.3 | Giá than có đi cùng chiều giá urê không? | Line chart | Giá than Newcastle (proxy) và Urê (World Bank), bình quân quý, USD/tấn | Bảng, Tùy chỉnh | World Bank · Pink Sheet; quý |
| 2.4 | Sản lượng phân urê năm nay cao hay thấp hơn các năm trước? | 3 chart | (i) Sản lượng so cùng tháng các năm; (ii) Sản lượng lũy kế 10 tháng đầu năm; (iii) bảng nhiệt tăng giảm % so cùng kỳ từng tháng | Bảng, Tùy chỉnh | Cục Thống kê; hàng tháng |
| 2.6 | Giá urê thế giới năm nay cao hay thấp hơn các năm trước? | 2 chart | So cùng tháng (USD/tấn, FOB Trung Đông); bảng nhiệt % so cùng tháng | Bảng, Tùy chỉnh | World Bank · Pink Sheet |
| 2.7 | Giá urê tương lai ở Trung Quốc đang tăng hay giảm? | Line chart | Urê tương lai Trịnh Châu 1 năm, CNY/tấn, giá đóng cửa ngày | Bảng, Tùy chỉnh | Sina Finance · Sở GDHH Trịnh Châu; hàng ngày |
| 2.8 | Giá urê thế giới có truyền vào biên gộp DPM, DCM không? | 2 line chart + câu chữ tương quan | Biên gộp DPM, DCM theo quý (LN gộp ÷ doanh thu thuần hợp nhất); giá urê thế giới bình quân quý; hệ số tương quan biên gộp với giá urê cùng quý (số quý ghi kèm) | Bảng, Tùy chỉnh | BCTC hợp nhất (WiData); World Bank |
| 2.9 | Urê từ than có biên gộp khác urê từ khí không? | Line chart + câu chữ tương quan | Biên gộp theo quý: urê từ than (DHB) so với urê từ khí (DPM + DCM); tương quan DHB với giá urê | Bảng, Tùy chỉnh | BCTC hợp nhất (WiData) |

(Số 2.5 không xuất hiện trên trang.)

#### 2.3 Sub-tab "03 Nguồn khí"
Dòng "Dữ liệu mới nhất: T11/2026 (World Bank)". Chia 3 khối: Thị trường, Công thức giá, Cung cấp.
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Hàng KPI | 4 KPI | Giá khí châu Âu; LNG Nhật Bản; Dầu Brent bình quân tháng; Dầu Brent bình quân quý | Số kỳ | World Bank |
| 3.1 | Giá khí ở các khu vực sản xuất urê lớn đang ở đâu? | Line chart + bảng nhiệt | Giá khí tự nhiên theo khu vực (TTF, LNG Nhật Bản, Henry Hub); % so cùng tháng năm trước của giá khí châu Âu theo từng tháng | Bảng, Tùy chỉnh | World Bank · Pink Sheet |
| 3.2 | Giá dầu trong công thức giá khí đang tăng hay giảm? | 2 line chart | Dầu Brent bình quân tháng; bình quân quý (proxy cho nhóm giá dầu trong công thức giá khí) | Bảng, Tùy chỉnh | World Bank · Pink Sheet |
| 3.3 | Khí đi từ mỏ nào, qua đường ống nào, tới nhà máy đạm nào? | Bản đồ tương tác (Leaflet) + biểu đồ cột km + bảng | Bản đồ hệ thống cung cấp khí Việt Nam: bể trầm tích, mỏ, giàn xử lý, đường ống, trạm tiếp bờ, kho LNG, nhà máy điện, nhà máy đạm (DPM, DCM); chú giải trạng thái vận hành/xây dựng/dự kiến. Dưới bản đồ: "So sánh các hệ thống đường ống theo bể" (km đoạn biển, đoạn bờ) và bảng chi tiết (bể, hệ thống, km biển/bờ, công suất tỷ m³/năm, năm vận hành, cấp cho, cước vận chuyển, nguồn) | Chọn hệ thống (Tất cả, Cửu Long, Nam Côn Sơn, PM3 – Cà Mau, Lô B – Ô Môn, Sông Hồng, Cá Voi Xanh, LNG nhập khẩu); chế độ Toàn ngành, DPM, DCM; kéo, cuộn, +/− | PV GAS, Petrovietnam, PVEP, Bộ Công Thương, Tạp chí Dầu khí, BCTN và tài liệu ĐHĐCĐ DPM, DCM, báo cáo CTCK; nền Natural Earth; nhập tay (`data/fertilizer/gas-system.json`); tuyến ống là sơ đồ minh họa |

#### 2.4 Sub-tab "04 Phân lân & DAP"
Dòng "Dữ liệu mới nhất: T11/2026 (World Bank) · BCTC Q3/2026".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Hàng KPI | 2 KPI | Giá DAP, TSP và quặng phosphate (DAP, USD/tấn); Giá DAP bình quân quý | Số kỳ | World Bank |
| 4.1 | Chuỗi giá trị sản xuất DAP | Sơ đồ | Lưu huỳnh, quặng apatit (Lào Cai), NH₃ → axit sulfuric, axit phosphoric (bã thạch cao) → phản ứng với amoniac → tạo hạt → DAP 18-46-0; DDV, DAP số 2 | – | DAP – Vinachem; Vinachem |
| 4.2 | Giá quặng phosphate đang tăng hay giảm so với giá DAP, TSP? | Line chart | DAP, TSP, Quặng phosphate (proxy), USD/tấn, bình quân tháng | Bảng, Tùy chỉnh | World Bank · Pink Sheet |
| 4.3 | Năng lực sản xuất DAP, MAP và phân lân tại Việt Nam | Cột công suất theo nhà máy + 4 KPI | Công suất thiết kế (nghìn tấn thành phẩm/năm) theo nhà máy, theo DAP, MAP, Supe lân, Lân nung chảy; KPI Tổng công suất DAP, Số nhà sản xuất DAP, Công suất DAP thuộc Vinachem (DDV, DAP số 2), MAP mới của DDV (công bố 16/11/2026). Công suất thiết kế, không phải sản lượng; trang không có sản lượng tháng của phân lân | Chọn Tất cả/DAP/MAP/Supe lân/Lân nung chảy; Bảng, Tùy chỉnh | FinSuccess tổng hợp (nhập tay) |
| 4.4 | Giá DAP thế giới năm nay cao hay thấp hơn các năm trước? | 2 chart | So cùng tháng (USD/tấn, FOB Mỹ vùng Vịnh); bảng nhiệt % so cùng tháng | Bảng, Tùy chỉnh | World Bank · Pink Sheet |
| 4.5 | Giá DAP có truyền vào biên gộp nhà sản xuất lân không? | 2 line chart + câu chữ tương quan | Biên gộp DDV, LAS, VAF, NFC theo quý; giá DAP bình quân quý; tương quan (DDV, LAS) | Bảng, Tùy chỉnh | BCTC hợp nhất (WiData); World Bank |

#### 2.5 Sub-tab "05 NPK & kali"
Dòng "Dữ liệu mới nhất: T10/2026 (Cục Thống kê, World Bank)".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Hàng KPI | 2 KPI | Giá kali clorua thế giới (USD/tấn); Sản lượng phân NPK (nghìn tấn) | Số kỳ | World Bank; Cục Thống kê |
| 5.1 | Chuỗi giá trị sản xuất NPK | Sơ đồ | Nguyên liệu N (urê, SA), P (DAP, MAP, supe lân), K (KCl, K₂SO₄) → phối hợp N, P, K → công nghệ (phối trộn cơ học; phản ứng hóa học kết hợp tạo hạt) → loại NPK (phối trộn BB, một hạt, phức hợp hóa học) → thành phẩm; công thức phổ biến; BFC, SFG, DPM, DCM, LAS, NFC, VAF | – | Tài liệu doanh nghiệp BFC, SFG, DPM, DCM, LAS, NFC, VAF |
| 5.2 | Giá kali thế giới năm nay cao hay thấp hơn các năm trước? | 2 chart | Giá kali clorua so cùng tháng (USD/tấn, MOP); bảng nhiệt % so cùng tháng | Bảng, Tùy chỉnh | World Bank · Pink Sheet |
| 5.3 | Sản lượng phân NPK năm nay cao hay thấp hơn các năm trước? | 3 chart | So cùng tháng; lũy kế 10 tháng; bảng nhiệt % so cùng kỳ | Bảng, Tùy chỉnh | Cục Thống kê |
| 5.4 | Cấu trúc công suất và phân bố nhà máy NPK | Cột + 4 KPI + bảng | Công suất NPK theo doanh nghiệp và nhà máy (nghìn tấn/năm, công suất thiết kế); KPI: Tổng công suất thiết kế, Số nhà máy (có công suất công bố; +2 chưa công bố), Doanh nghiệp dẫn đầu (BFC), Mức độ tập trung Top 3 (BFC, DCM, LAS); bảng Tổng, % tập dữ liệu theo doanh nghiệp | Theo doanh nghiệp / Theo nhà máy; Bảng | Tập dữ liệu theo dõi (nhập tay, `plants.json`) |
| 5.5 | Giá nguyên liệu vào biên gộp NPK trễ bao lâu? | 2 line chart + câu chữ tương quan | Biên gộp BFC, SFG theo quý; số ngày tồn kho BFC, SFG (hàng tồn kho bình quân ÷ giá vốn 4 quý × 365, Calculated); tương quan biên gộp với giá urê cùng quý và trễ 1 quý | Bảng, Tùy chỉnh | BCTC hợp nhất (WiData) |

### 3. Luồng dữ liệu
- Giá thế giới (urê, DAP, TSP, kali, quặng phosphate, khí, than, Brent, chỉ số phân bón): World Bank Pink Sheet, hàng tháng (bình quân quý tính lại); urê tương lai Trịnh Châu qua Sina Finance, hàng ngày. Script `scripts/fetch_fertilizer_markets.py`.
- Sản lượng urê, NPK: Cục Thống kê (NSO), hàng tháng, `scripts/fetch_fertilizer_nso.py`. Nhập/xuất phân bón, nông sản: Cục Hải quan. Diện tích, cường độ phân bón: FAOSTAT, World Bank (hàng năm). ENSO: NOAA CPC. Mưa: Open-Meteo. Thương mại Trung Quốc, Ấn Độ: UN Comtrade.
- Tài chính doanh nghiệp (biên gộp, tồn kho): BCTC hợp nhất qua WiData/VNDirect, `scripts/fetch_fertilizer_financials.py` (danh sách ở `fertilizer_fin_items.py`).
- Dữ liệu nhập tay có nguồn: `data/fertilizer/plants.json` (nhà máy), `data/fertilizer/gas-system.json` (hệ thống khí), tin tức `news.json`.
- Tất cả qua `scripts/build_fertilizer.py` → `data/fertilizer-data.js` (`window.FERT_DATA`); `DASHBOARD_WORKFLOW.md` §34 ghi chuỗi chạy tay, chưa gắn `refresh-data.yml` (đến thời điểm viết mục đó; chưa kiểm tra lại).
- Chỉ tiêu dẫn xuất: tiêu thụ biểu kiến = sản xuất (urê + NPK) + nhập − xuất; biên gộp = LN gộp ÷ doanh thu thuần hợp nhất, theo quý; tương quan Pearson biên gộp × giá (từ 8 quý, ghi số quý); số ngày tồn kho = hàng tồn kho bình quân ÷ giá vốn 4 quý × 365; phân vị giá theo cửa sổ 5, 10 năm hoặc toàn chuỗi; YoY, YTD, bình quân 5 năm tính trên chuỗi hiển thị.

### 4. Ghi chú quan sát
- Tab Tổng quan có hai sub-tab (Bản đồ ngành, Triển vọng); phần "Năng lực sản xuất" 1.1 nằm cuối pane Bản đồ ngành, không có sub-tab riêng.
- Triển vọng: Đánh giá ngành đang "Chưa chấm điểm", Luận điểm chính "Chưa có luận điểm cho kỳ này", nhãn "MINH HỌA". Hai trong ba thẻ "Ba biến" (Giá urê; Giá khí, dầu) hiện "Chưa đọc được số mới nhất trên trang" khi chụp (chờ khoảng 3–8 giây).
- Thanh số mục có chỗ nhảy: không có 2.5; sub-tab 01 Toàn ngành dùng nhãn 01–06 cho khối, không đánh số chart con.
- Dữ liệu thương mại Trung Quốc dừng ở T12/2024; hầu hết chuỗi khác đến T10–T11/2026. Giá urê, DAP trong nước chưa có (theo DASHBOARD_WORKFLOW §34).
- Sub-tab 03 Nguồn khí có đoạn dữ liệu từng đường ống chú thích các số lệch nguồn ("một nguồn ghi 330 km").
- Mã niêm yết: dải đầu trang ghi 9 mã. Chi tiết "Doanh nghiệp niêm yết" nằm ở tab Tài chính ngành (không thuộc phạm vi tài liệu này).
- Một số hàm số tương quan âm (ví dụ LAS với giá DAP, BFC với giá urê) được trang ghi kèm diễn giải.

---

## D10. Hóa chất

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** (a) Dải giá chạy phía trên thanh tab: Phốt pho vàng P4 (TQ) (CNY/tấn, kèm %), Giá điện bình quân (đ/kWh, kèm %). (b) Thẻ đầu trang: Số mã niêm yết, Vốn hóa ngành, P/E trung vị (kèm bình quân 5 năm), P/B trung vị (kèm bình quân 5 năm); nguồn ghi "WiData" kèm ngày. Tên hiển thị là "Hóa chất"; nội dung gồm 3 mảng: P4 (phospho), Xút (NaOH), Clo và sản phẩm gốc clo; 3 mã niêm yết theo dõi: DGC, CSV, HVT.

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Một sơ đồ duy nhất cho thấy ngành đi từ nguyên liệu (quặng apatit, muối công nghiệp, điện) qua công nghệ (lò điện, điện phân màng) tới hóa chất cơ bản, chế biến sâu và ứng dụng, tách hai chuỗi phospho và xút – clo cùng điểm tích hợp ở dự án Nghi Sơn. Sub-tab Triển vọng nêu ba biến quyết định kết quả các quý tới.
**Sub-tab:** 00 Bản đồ ngành (mặc định) · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | Chuỗi giá trị ngành Hóa chất: P4, xút, clo | Sơ đồ chuỗi 5 cột, 3 khối | Cột: Nguyên liệu → Công nghệ → Hóa chất cơ bản → Chế biến sâu → Ứng dụng. Khối CHUỖI PHOSPHO: quặng apatit (Lào Cai), than cốc và đá quarzit, điện năng → lò điện (tuyến nhiệt 1.300–1.500 °C) → P₄ phospho vàng (DGC: công suất thiết kế 69,8 nghìn tấn/năm, 56% cả nước; giá TQ theo CNY/tấn ngày mới nhất) → H₃PO₄ (TPA), P4 thương phẩm xuất khẩu → ứng dụng. Khối TÍCH HỢP PHOSPHO – CLO (DỰ ÁN NGHI SƠN): PCl₃, H₃PO₃ (đánh dấu DGC*: dự án chưa vận hành). Khối CHUỖI XÚT – CLO: muối công nghiệp (nhập khẩu Ấn Độ, Trung Quốc), nước, điện năng (khoảng 50% giá thành xút, ước tính FPTS 2024) → điện phân màng (2NaCl + 2H₂O → 2NaOH + Cl₂ + H₂) → NaOH (xút), Cl₂ (clo), H₂ (hydro) với tỷ lệ lý thuyết trên 1.000 kg Cl₂ → HCl, NaClO (Javen), PAC, clo lỏng → ứng dụng (giấy, dệt nhuộm, alumin, xà phòng, thực phẩm, xử lý nước…). Mã DGC, CSV, HVT gắn vào từng công đoạn; chú giải: quan hệ công nghệ đang vận hành, dự án/thử nghiệm chưa vận hành, nguyên liệu bổ sung, tích hợp phospho – clo | Nút lọc chuỗi: Toàn ngành, P4 – Phospho, Xút – Clo; bộ chọn mã DGC, CSV, HVT | FPTS (báo cáo định giá DGC); Yuanta (DGC); tài liệu doanh nghiệp CSV, HVT; phản ứng và tỷ lệ tính từ khối lượng mol; số công suất và giá P4 lấy từ dữ liệu của trang |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Đánh giá ngành | Khối điểm số (nhãn "MINH HỌA") | Hiện ghi "Chưa chấm điểm", "Trung lập" | (chưa xác định) | `data/sector-assessment/<khóa>.json` |
| – | Luận điểm chính | Danh sách thẻ chữ | Hiện ghi "Chưa có luận điểm cho kỳ này"; nhãn Tích cực, Trung lập, Tiêu cực | Gọn, Đầy đủ | Nhập tay |
| – | Ba biến nào sẽ quyết định kết quả các quý tới? | 3 thẻ chữ | (1) Giá và lượng xút nhập khẩu; (2) Nguồn cung mới: Nghi Sơn; (3) Giá điện và giá P4 (đọc ra: Giá P4 Trung Quốc ngày mới nhất, CNY/tấn, % so cùng kỳ). Mỗi thẻ: số mới nhất tự lấy từ trang, Hàm ý, Kiểm tiếp (liên kết sang Bức tranh ngành) | Bấm mở thẻ; liên kết | UN Comtrade; FPTS; BCTN doanh nghiệp; Bộ Công Thương; Sunsirs |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Mỗi sub-tab theo một mảng hàng hóa: P4 (phospho), xút, clo và sản phẩm gốc clo, rồi Chính sách (điện, muối, quặng, thuế, luật). Ba sub-tab đầu theo thanh luồng Đầu vào → Sản xuất → Đầu ra: công suất và sản lượng, giá, xuất nhập khẩu, cơ cấu doanh thu DGC. Sub-tab Chính sách trình bày từng chính sách kèm tác động lên chi phí, biên, doanh nghiệp.
**Sub-tab:** 01 P4 – Phospho (mặc định) · 02 Xút (NaOH) · 03 Clo & sản phẩm gốc clo · 04 Chính sách. Ba sub-tab đầu có nút lọc "Số kỳ" (3, 5, 8, 10, Tất cả).

#### 2.1 Sub-tab "01 P4 – Phospho"
Dòng "Dữ liệu mới nhất: giá P4 01/12/2026 (Sunsirs)". Nhãn số chart bắt đầu từ 1.7 (không có 1.1–1.6 trên trang).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Hàng KPI | 4 KPI | Giá P4 giao ngay Trung Quốc, cuối mỗi quý (CNY/tấn); Lượng xuất khẩu P4 (nghìn tấn, Việt Nam báo cáo); Đơn giá xuất khẩu P4 bình quân (USD/tấn, số liệu đối tác); Tỷ trọng xuất khẩu trong doanh thu DGC (%) | Số kỳ | Sunsirs (WiData); UN Comtrade; BCTN DGC; năm hoặc quý |
| 1.7 | Công suất thiết kế hóa chất gốc phospho – Nghi Sơn (khâu Sản xuất: Lò điện, công suất) | Biểu đồ cột công suất (tấn/năm quy đổi H₃PO₃) | H₃PO₃, H₃PO₄, PCl₃, PCl₅; cơ cấu linh hoạt giữa 4 sản phẩm, trần chung 10.000 tấn/năm quy H₃PO₃; phương án điều chỉnh 15/10/2026 | Phóng to, Ghép, Chia sẻ ảnh | Yuanta Việt Nam, báo cáo DGC ngày 10/11/2026, Bảng 1, tr. 2 |
| 1.8 | Giá P4 Trung Quốc đang ở đâu so với các năm trước? (khâu Đầu ra) | Line chart | Giá P4 giao ngay Trung Quốc, ngày cuối mỗi quý (CNY/tấn) | Bảng, Tùy chỉnh | Sunsirs (WiData); quý, quý hiện tại lấy ngày mới nhất |
| 1.9 | Giá P4 tăng hay giảm trong năm nay? | Line chart | Giá P4 giao ngay Trung Quốc theo tuần (CNY/tấn, ngày cuối tuần) | Bảng, Tùy chỉnh | Sunsirs (WiData); hàng tuần |
| 1.10 | Việt Nam xuất khẩu bao nhiêu P4, sang đâu, giá bao nhiêu? | 3 chart | (i) Cột chồng xuất khẩu P4 (HS 280470) theo thị trường (Nhật Bản, Ấn Độ, Hàn Quốc, Trung Quốc, Indonesia, Hà Lan, Khác), tấn, số liệu đối tác; (ii) Lượng xuất khẩu: Việt Nam báo cáo và số liệu đối tác (nghìn tấn); (iii) Đơn giá xuất khẩu bình quân (USD/tấn = trị giá ÷ khối lượng tịnh; đối tác CIF, Việt Nam FOB) | Bảng, Tùy chỉnh; Phóng to, Ghép, Chia sẻ ảnh | UN Comtrade; hàng năm |
| 1.11 | P4 của DGC đi đâu: bán ra, chế biến tiếp, xuất khẩu? | 2 chart | Cơ cấu doanh thu DGC năm 2023 (%); Tỷ trọng xuất khẩu và nội địa trong doanh thu DGC theo năm (% doanh thu) | Bảng, Tùy chỉnh | FPTS (báo cáo định giá DGC) cho 2019–2023; DGC báo cáo thường niên 2024, 2025 |

#### 2.2 Sub-tab "02 Xút (NaOH)"
Dòng "Dữ liệu mới nhất: Comtrade: Việt Nam báo cáo 2023, đối tác 2025". Nhãn số chart bắt đầu từ 2.6 (không có 2.1–2.5).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Hàng KPI | 5 KPI | Hạn ngạch nhập khẩu muối (tấn); HVT sản xuất (kỳ 2025, ô số hiện trống khi chụp); Nghi Sơn XDCB dở dang (tỷ đồng, 30/09/2026); Giá xút (NaOH) giao ngay Trung Quốc (CNY/tấn); Đơn giá nhập khẩu bình quân (USD/tấn sản phẩm) | Số kỳ | Bộ Công Thương; HVT BCTN; DGC BCTC quý 3/2026; Sunsirs; UN Comtrade |
| 2.6 | Công suất đã thành bao nhiêu sản lượng, bao nhiêu bán ra? (khâu Sản xuất: Nhà máy, sản lượng, Nghi Sơn) | Line/cột | HVT: sản lượng xút sản xuất (tổng) và phần thương phẩm bán ra, tấn quy 100% | Bảng, Tùy chỉnh | HVT – Báo cáo thường niên 2020, 2021, 2023; hàng năm |
| 2.7 | Dự án Nghi Sơn: vốn đã vào đến đâu? | Cột/đường | Nghi Sơn: XDCB dở dang (số dư) và Giải ngân lũy kế, tỷ đồng | Bảng, Tùy chỉnh | DGC BCTC hợp nhất quý 3/2026, thuyết minh 11, tr. 30; báo Người Quan Sát |
| 2.8 | Giá xút Trung Quốc đang ở đâu so với các năm trước? (khâu Đầu ra) | Line chart | Giá xút (NaOH) giao ngay Trung Quốc, cuối mỗi quý (CNY/tấn) | Bảng, Tùy chỉnh | Sunsirs (WiData) |
| 2.9 | Giá xút tăng hay giảm trong năm nay? | Line chart | Giá xút giao ngay Trung Quốc theo tuần | Bảng, Tùy chỉnh | Sunsirs (WiData) |
| 2.10 | Việt Nam nhập bao nhiêu xút, từ nước nào, giá bao nhiêu? | Bảng chọn + 2 chart | Lượng nhập khẩu theo thị trường cung ứng (Trung Quốc, Đài Loan, Nhật Bản, Hàn Quốc, Thái Lan, Ấn Độ, Khác; tấn sản phẩm); Đơn giá nhập khẩu bình quân (USD/tấn sản phẩm, CIF); bảng Lượng, So cùng kỳ, Thị phần | Nguồn số liệu: Việt Nam báo cáo (đến 2023) / Số liệu đối tác (đến 2025); loại: Xút rắn (HS 281511) / Xút dung dịch; Chế độ Năm / Tháng (T1/2018–T12/2023); Bảng, Tùy chỉnh | UN Comtrade |
| 2.11 | Nhập khẩu các năm gần đây tăng hay giảm theo số liệu đối tác? | Cột nhóm | Lượng nhập khẩu (nghìn tấn sản phẩm, theo năm): Rắn, Dung dịch, mỗi loại hai số liệu Việt Nam báo cáo và đối tác | Bảng, Tùy chỉnh; Phóng to, Ghép, Chia sẻ ảnh | UN Comtrade |

#### 2.3 Sub-tab "03 Clo & sản phẩm gốc clo"
Dòng "Dữ liệu mới nhất: công bố 12/11/2026".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 3.1 | Chuỗi giá trị sản xuất clo và sản phẩm gốc clo | Sơ đồ 4 cột | NaCl muối công nghiệp, H₂O, điện năng → tinh chế nước muối → điện phân nước muối → Cl₂ (clo; clo lỏng), HCl, NaClO (Javen), EDC và hóa chất gốc clo khác → hạ nguồn (xử lý nước, tẩy rửa công nghiệp, khử trùng, VCM → nhựa PVC) | – | FinSuccess tổng hợp quy trình công nghệ |
| 3.2 | Công suất thiết kế sản phẩm gốc Clo – Nghi Sơn (khâu Sản xuất: Sản phẩm gốc clo) | Cột công suất + 3 ghi chú | Tấn/năm; ghi chú: phụ phẩm HCl (31%) 75.000 tấn/năm phát sinh gắn dây chuyền 10.000 tấn H₃PO₃/năm; không nằm trong tổng công suất công bố 151.000 tấn/năm; không mặc định là sản lượng thương phẩm | Phóng to, Ghép, Chia sẻ ảnh | Yuanta Việt Nam, báo cáo DGC 10/11/2026; phương án điều chỉnh 15/10/2026 |
| 3.3 | Sản lượng sản xuất thực tế theo sản phẩm (khâu Đầu ra) | Lưới chart nhỏ, mỗi sản phẩm một thang | HVT: Axit HCl, Javen, PAC bột, PAC lỏng, Clo lỏng, Vi-Chlorine; tấn sản phẩm, sản lượng sản xuất, không phải tiêu thụ; nồng độ không công bố | Phóng to, Ghép, Chia sẻ ảnh | HVT – Báo cáo thường niên 2020, 2021, 2023, 2024, 2025 |

#### 2.4 Sub-tab "04 Chính sách"
Có bộ chọn hai nhóm: "1. Điện & muối" (Đầu vào – chi phí sản xuất) và "2. Quặng, thuế & pháp lý" (Nguyên liệu P4, thuế xuất khẩu, luật chuyên ngành). Mỗi nhóm có thanh chọn chính sách; mỗi thẻ gồm một câu kết luận, một chart, thanh chiều tác động (mũi tên ▲▼ kèm đối tượng), các ô tác động (Chi phí, Biên, Sản lượng, Doanh thu, Vốn đầu tư…, kèm mã HVT, CSV, DGC) và phần mở rộng "Giải thích & căn cứ".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | Giá điện sản xuất đã tăng bao nhiêu qua các lần điều chỉnh, và lần 01/11/2026 đổi chiều thế nào? | Line/cột theo mốc quyết định | Giá điện bán lẻ sản xuất đ/kWh qua 7 mốc 12/2017–11/2026: giá bình quân và giá giờ bình thường cấp 110 kV (từ 11/2026 áp cấp trên 35 kV đến dưới 220 kV, không nối thẳng với cấp cũ); câu kết luận có định mức khoảng 2.216 kWh/tấn NaOH | Chọn chính sách; mở "Giải thích & căn cứ" | Bộ Công Thương: QĐ 1279/QĐ-BCT (09/05/2025) và các quyết định trước; QĐ 2892/QĐ-BCT, SGGP 05/11/2026; nhập tay `data/chloralkali/inputs.json` |
| 1.2 | Khung giờ mới làm giá điện của nhà máy điện phân chạy đều thay đổi ra sao? | 4 ô giá + câu kết luận | Giá điện theo khung giờ cấp trên 35 kV đến dưới 220 kV: Thấp điểm (0h–6h), Giờ bình thường, Cao điểm (17h30–22h30, thứ Hai–thứ Bảy), Bình quân gia quyền tải đều 24/7 | như trên | QĐ 2892/QĐ-BCT; khung giờ QĐ 963/QĐ-BCT |
| 1.3 | Hạn ngạch thuế quan muối nhập khẩu được nới ra bao nhiêu mỗi năm? | Cột | Hạn ngạch muối (HS 2501) nghìn tấn, 2021–2026; thuế trong hạn ngạch 15%, ngoài hạn ngạch 50% | như trên | Thông tư 03/2026/TT-BCT, LuatVietnam |
| 2.x | Mất khai trường quặng tự khai thác, lợi nhuận DGC chịu sức ép đến đâu? | Thẻ KPI + cột | Lợi nhuận sau thuế DGC: thực hiện 2025, kế hoạch 2026, thực hiện 9 tháng 2026 (tỷ đồng); Biên lãi gộp DGC quý 3/2025 so quý 3/2026 (% doanh thu) | Chọn chính sách (nhóm "Quặng apatit") | Báo Pháp luật; Nhà đầu tư (13/08/2026) |
| 2.x | Thuế xuất khẩu phốt pho vàng (P4) tăng lên bao nhiêu và DGC phụ thuộc xuất khẩu tới đâu? | Cột + đường (có nhãn "Sắp hiệu lực") | Thuế suất thuế xuất khẩu P4: đến 31/12/2025, từ 01/01/2026, từ 01/01/2027 (%); tỷ trọng doanh thu xuất khẩu trong doanh thu hợp nhất DGC (% doanh thu, toàn doanh nghiệp) | nhóm "Thuế xuất khẩu P4" | NĐ 199/2025/NĐ-CP (qua báo Đại Đoàn Kết); DGC BCTN 2024, 2025 (qua WiData) |
| 2.x | Luật Hóa chất 2025 có hiệu lực khi nào và đặt thêm yêu cầu gì cho nhà máy xút, clo, P4? | Dòng thời gian 3 mốc (nhãn "Có hiệu lực") | 14/06/2025 Thông qua; 01/01/2026 Hiệu lực; 19/01/2026 Hướng dẫn (3 nghị định, 2 thông tư); đối tượng tác động: Nhà máy xút, clo, P4 | nhóm "Luật Hóa chất 2025" | Bộ Công Thương; LuatVietnam (Luật 69/2025/QH15) |

(Hai nhóm trong sub-tab này không dùng số chart liên tục ở nhóm 2; ký hiệu "2.x" là của tài liệu này, không phải nhãn trên trang.)

### 3. Luồng dữ liệu
- Giá P4, xút Trung Quốc: Sunsirs qua WiData, giá giao ngay theo ngày, tổng hợp cuối tuần và cuối quý.
- Xuất nhập khẩu P4 (HS 280470), xút (HS 281511, 281512): UN Comtrade (preview, không khóa), `scripts/fetch_chloralkali_trade.py` → `data/raw/public/chloralkali-comtrade.json`; Việt Nam báo cáo đến 2023, đối tác đến 2025. Đơn giá = trị giá ÷ khối lượng tịnh, tính lại từ tổng; không quy đổi nồng độ.
- Tài chính doanh nghiệp (CSV, HVT, DGC): `scripts/fetch_chloralkali_financials.py` (danh sách ở `chloralkali_fin_items.py`); BCTC toàn doanh nghiệp, không riêng mảng xút.
- Nhập tay có nguồn: `data/chloralkali/fpts.json` (số trong báo cáo FPTS), `plants.json` (nhà máy, sản lượng HVT, tiến độ Nghi Sơn, XDCB, công suất gốc clo), `inputs.json` (biểu giá điện sản xuất, hạn ngạch muối, định mức điện), `news.json`; số chính sách ở `data/chloralkali-policy.js`.
- Tất cả qua `scripts/build_chloralkali.py` → `data/chloralkali-data.js` (`XC_DATA`, `XC_FIN`) và `data/chloralkali-news.js`. Cách cập nhật: chưa xác định (DASHBOARD_WORKFLOW ghi script chạy tay).
- Dẫn xuất: đơn giá nhập, xuất = trị giá ÷ khối lượng tịnh; tỷ trọng xuất khẩu trong doanh thu DGC từ BCTN và FPTS; giá điện bình quân gia quyền theo khung giờ cho tải đều (thứ Hai–thứ Bảy: cao điểm 5 giờ, thấp điểm 6 giờ; Chủ nhật không cao điểm).

### 4. Ghi chú quan sát
- Tên hiển thị là "Hóa chất" nhưng nội dung xoay quanh P4, xút, clo (DGC, CSV, HVT).
- Triển vọng: Đánh giá ngành "Chưa chấm điểm", Luận điểm "Chưa có luận điểm cho kỳ này", nhãn "MINH HỌA"; hai thẻ "Giá và lượng xút nhập khẩu", "Nguồn cung mới: Nghi Sơn" hiện "Chưa đọc được số mới nhất trên trang" (đã chờ 8 giây).
- Số chart bắt đầu từ 1.7 (P4) và 2.6 (Xút): 1.1–1.6, 2.1–2.5 không hiện trên trang. Mục "Ba cách đọc" nhắc trong ghi chú dự án không thấy hiện trên bản render.
- Ô KPI "HVT · Sản xuất" ở sub-tab Xút chỉ có kỳ (2025, −8,3%) mà không hiện giá trị chính khi chụp.
- Số liệu nhập khẩu xút theo Việt Nam báo cáo dừng ở 2023, số đối tác ở 2025; Đài Loan không báo cáo nên không có trong số liệu đối tác (ghi trong dự án).
- Sơ đồ Tổng quan 0.1 và chuỗi 3.1 ở Bức tranh trùng một phần nội dung (chuỗi xút – clo).
- Sub-tab "Chính sách" có nhóm số 1 (đánh số 1.1–1.3) và nhóm 2 (không có số chart); hai nhóm chọn qua thanh chọn, không hiện cùng lúc.
- Chart sản lượng HVT, xuất nhập khẩu dùng số năm, không có chuỗi tháng cho sản lượng.

---

## D11. Đường

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Số mã niêm yết (5 mã) · Vốn hóa ngành (nghìn tỷ đ) · P/E trung vị (kèm mức trung bình 5 năm) · P/B trung vị (kèm mức trung bình 5 năm) · dòng "Nguồn: WiData · ngày phiên". Bên dưới là thanh chạy chỉ số hàng hóa: Đường No.11 (US cent/lb), Đường TG (tháng) (USD/kg), Brent (USD/thùng), kèm % thay đổi.

**Tiện ích chung trên mỗi chart (Bức tranh ngành):** nút Phóng to, Ghép, Chia sẻ ảnh; nút ⓘ mở thẻ nguồn (tên nguồn, kỳ dữ liệu, ngày kiểm, tần suất công bố); nút Bảng (xem bảng số) và Tùy chỉnh. Phía trên mỗi sub-tab 01–03 có dòng "Dữ liệu mới nhất: …" và bộ chọn "Số kỳ: 3 · 5 · 8 · 10 · Tất cả". Mỗi sub-tab bắt đầu bằng dải KPI.

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Tab trả lời "ngành đường vận hành thế nào và ai đứng ở mắt xích nào" rồi "ba biến nào quyết định các quý tới". Đi từ sơ đồ chuỗi giá trị (tuyến mía trong nước, tinh luyện đường thô, nhập khẩu, HFCS) sang ma trận doanh nghiệp niêm yết theo mắt xích, rồi tới phần Triển vọng gồm khối đánh giá ngành và ba biến chính kèm số mới nhất.
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 01 | Chuỗi giá trị và cấu trúc cạnh tranh ngành đường Việt Nam | Sơ đồ 4 tầng (Nguồn nguyên liệu · Sản xuất, chế biến · Thành phẩm · Thị trường tiêu thụ) × 4 tuyến, có ô số liệu và dây nối | Tuyến 1 đường từ mía trong nước (diện tích, năng suất, CCS, giá mua mía, mía ép, số nhà máy, công suất ép, sản lượng đường, giá RS); Tuyến 2 tinh luyện đường thô (giá thế giới, ICE số 11, nhập đường thô, công suất tinh luyện, giá RE); Tuyến 3 đường nhập khẩu chính ngạch (nhập tinh luyện, hạn ngạch thuế quan, thuế PVTM đường Thái Lan) và đường nhập lậu (ước tính); Tuyến 4 HFCS (khối lượng nhập, giá); vùng Kinh tế tuần hoàn và phụ phẩm (bã mía, mật rỉ, bùn lọc, lá ngọn; điện sinh khối, giá mua điện); khối thị trường B2B, B2C, xuất khẩu, tiêu thụ nội địa. Ô chưa có số ghi "—" và "Chưa có số xác minh" | Rê chuột vào tuyến hoặc nhóm khách hàng để lọc; bấm số để xem kỳ và nguồn | Thẻ nguồn liệt kê: VSSA qua báo chí, Bộ Công Thương, Hải quan, FPTS, Shinhan, USDA, World Bank, ICE; mỗi số ghi kỳ riêng (vụ 2024/25, 2025/26, 8T/2025, T11/2026…); tần suất "rare", dữ liệu tĩnh dạng snapshot; giá thế giới lấy từ dữ liệu ngày của trang |
| 02 | Bản đồ doanh nghiệp niêm yết theo từng mắt xích trong chuỗi giá trị | Ma trận 5 doanh nghiệp (SBT, QNS, SLS, LSS, KTS) × 7 mắt xích, mỗi ô có chữ mô tả và số đo | 7 mắt xích: 1 Phát triển vùng nguyên liệu mía · 2 Ép mía và sản xuất đường · 3 Tinh luyện đường · 4 Sản xuất, kinh doanh đường thành phẩm · 5 Điện sinh khối và phụ phẩm · 6 Thương mại, nhập khẩu, phân phối · 7 Xuất khẩu. Mỗi doanh nghiệp có nhãn "x/7 mắt xích" (độ rộng chuỗi). Ô cốt lõi (đậm), bổ trợ (nhạt), không tham gia (trống), "?" (chưa đủ dữ liệu xác minh). Số đo ví dụ: vùng nguyên liệu (ha), công suất ép (TMN), đường tiêu thụ (tấn), điện thương phẩm, doanh thu mảng | Rê chuột vào mã hoặc mắt xích để lọc; bấm mã để mở phần Doanh nghiệp niêm yết | Báo cáo thường niên, BCTC kiểm toán và soát xét, tài liệu ĐHĐCĐ, bản cáo bạch (Cơ sở dữ liệu thông tin của Wi); Bộ Công Thương. Mỗi số ghi kỳ riêng (vụ 24-25, NĐ 25-26, 03/2026…); ghi chú: không so trực tiếp công suất thiết kế với sản lượng thực tế; QNS chỉ tính mảng đường và điện sinh khối |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Đánh giá ngành | Khối đánh giá (nhãn "MINH HỌA") | Trạng thái "Chưa chấm điểm", thang Tích cực – Trung lập – Tiêu cực đang đặt ở "Trung lập" | – | Tạo tự động theo thay đổi dữ liệu (chưa có điểm) |
| – | Luận điểm chính | Thẻ chữ | Hiện dòng "Chưa có luận điểm cho kỳ này." | Nút Gọn / Đầy đủ | (chưa xác định) |
| 1.1 | Ba biến nào sẽ quyết định kết quả các quý tới? | 3 thẻ chữ có số | Thẻ 1 Giá đường thế giới (giá World Bank tháng, Sugar No.11 futures ngày, % so cùng kỳ); thẻ 2 Cân đối cung cầu thế giới (cán cân 2026/27, tồn kho/tiêu thụ); thẻ 3 Sản lượng, nhập khẩu và giá mía trong nước. Mỗi thẻ có "Hàm ý" và "Kiểm tiếp" kèm đường dẫn tới sub-tab Bức tranh ngành | Liên kết nhảy sang Bức tranh ngành › Thị trường thế giới / Việt Nam | "Số mới nhất tự lấy từ dữ liệu trên trang" (cùng nguồn các chart ở Bức tranh ngành) |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi từ ngoài vào trong: giá đường và cân đối cung cầu (Toàn ngành), rồi thị trường thế giới (thời tiết, tồn kho, ba trung tâm sản xuất, người mua), rồi Việt Nam (vùng mía, mía ép, nhập khẩu, đường lậu, HFCS, biên doanh nghiệp), cuối cùng là Chính sách (phòng vệ thương mại, hạn ngạch và thuế, thuế tiêu thụ đặc biệt và HFCS). Mỗi sub-tab chia theo nhóm Đầu vào – Sản xuất – Đầu ra hoặc nhóm chủ đề. Một số chart xuất hiện ở hai sub-tab với nhãn "Cùng số với …".
**Sub-tab:** 01 Toàn ngành · 02 Thị trường thế giới · 03 Việt Nam · 04 Chính sách (tab có nền màu vàng, bên trong có 3 nhóm: 1. Phòng vệ thương mại, 2. Thuế nhập khẩu & hạn ngạch, 3. Cầu & chất tạo ngọt thay thế)

#### 2.1 Sub-tab "01 Toàn ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 3 KPI | KPI | Sugar No.11 futures (US cent/lb, % so cùng kỳ); Đường trắng (VND/kg, Hà Nội; bình quân cả nước T10); Tồn kho cuối vụ 25/26 (nghìn tấn, % so vụ trước) | – | Yahoo SB=F (không chính thức), VnEconomy, USDA PSD; mới nhất 08/12/2026 |
| 1.1 | Giá đường thô thế giới (US cent/lb) | Đường (line) | Giá Sugar No.11 futures theo ngày hoặc giá World Bank theo tháng | Chọn Dữ liệu (Futures No.11 ngày / World Bank tháng); Kỳ (Ngày, Tuần, Tháng, Năm); Khoảng (3 tháng, 1 năm, 3 năm, 5 năm, Toàn bộ, Tùy chọn Từ–Đến); Bảng dữ liệu | Yahoo Finance (SB=F), hằng ngày; World Bank Pink Sheet, hằng tháng; mới nhất 08/12/2026 |
| 1.2 | Giá đường Việt Nam (VND/kg) | Điểm (scatter) hai chuỗi | Đường trắng (RS) và đường tinh luyện (RE), khoảng giá từng thời điểm, không nội suy | – | VnEconomy (Hà Nội T10/2026), Vietstock và Dân Việt trích VSSA; công bố không cố định, snapshot |
| 1.2 | So sánh khu vực — giá đường bình quân (VND/kg quy đổi) | Đường nhiều chuỗi | Giá bình quân theo tháng của Việt Nam, Trung Quốc, Indonesia, Philippines (tháng trống = chưa có số VSSA) | Bật/tắt từng nước; Bảng | VSSA qua Dân trí 16/08/2026 (T7), VnEconomy 15/11/2026 (T10); công bố không cố định |
| 1.3 | Cung – cầu đường thế giới và dự báo niên vụ 2026/27 (triệu tấn) | Cột kết hợp đường (sản xuất, tiêu thụ) + chart cán cân | Sản xuất và tiêu thụ toàn cầu; cán cân = sản xuất − tiêu thụ; so USDA với dự báo của các tổ chức niên vụ 2026/27 | Bật/tắt Sản xuất / Tiêu thụ; USDA (thực tế/ước tính) / Dự báo tổ chức 2026/27; Bảng | USDA FAS PSD từ 2010/11, 2 lần/năm (tháng 5 và 11) |
| 1.4 | Cân đối cung – cầu: sản lượng vs tiêu thụ nội địa (nghìn tấn) | Cột kết hợp đường | Sản lượng đường và tiêu thụ nội địa Việt Nam quy đổi giá trị thô (gồm đường từ đường thô nhập tái chế) | Bật/tắt Sản lượng đường / Tiêu thụ nội địa; Bảng | USDA FAS PSD `sugar_vn_balance`, niên vụ 2010/11–2025/26, tháng 5 và 11 |
| 1.4 | Tồn kho cuối niên vụ (nghìn tấn) | Cột | Tồn kho cuối niên vụ Việt Nam; ghi chú "2025/26 là ước tính" | Bảng | USDA FAS PSD, niên vụ 2010/11–2025/26 |

#### 2.2 Sub-tab "02 Thị trường thế giới"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 3 KPI | KPI | Giá đường thế giới T11/2026 (US cent/lb); Cán cân đường thế giới 2026/27* (triệu tấn); Tồn kho / tiêu thụ thế giới 2026/27* (%) | – | World Bank, USDA PSD (dự báo); mới nhất: World Bank T11/2026, ONI SON/2026, USDA 2026/27* |
| 2.1 | Giá đường, tồn kho thế giới và ENSO, 2010 đến nay | 3 chart cùng trục thời gian: 2 đường (giá, tồn kho/tiêu thụ) + cột ONI | Giá đường thế giới (US cent/lb, bình quân tháng); tồn kho cuối kỳ / tiêu thụ (%); chỉ số ONI (°C): ≥ +0,5 El Niño, ≤ −0,5 La Niña | Chú giải El Niño / La Niña / Trung tính; Bảng | World Bank Pink Sheet (tháng); USDA PSD; NOAA ONI |
| 2.2 | Các trung tâm cung đường thế giới (triệu tấn) | Đường 4 chuỗi | Sản lượng Brazil, Ấn Độ, Thái Lan, EU (EU không cộng các nước thành viên) | Bật/tắt từng nước; Bảng | USDA FAS PSD, năm bắt đầu niên vụ, tháng 5 và 11 |
| 2.2 | Tỷ trọng sản xuất đường thế giới (% sản lượng toàn cầu) | Cột chồng 7 nhóm | Brazil, Ấn Độ, EU, Trung Quốc, Thái Lan, Mỹ, Nước khác | Bật/tắt nhóm; Bảng | USDA FAS PSD |
| 2.3 | Dự báo sản lượng đường niên vụ 2026/27 theo nước (nghìn tấn) | Cột nhóm 2 kỳ | So 2025/26 với 2026/27*; nhãn nước kèm % thay đổi; ghi chú đối chiếu EU (EU Sugar Market Observatory) và Brazil (Conab), lưu ý số Ấn Độ là dự báo 05/2026 | Chọn 2025/26 / 2026/27*; Bảng | USDA FAS PSD (nguồn đối chiếu: Barchart, Conab) |
| 2.4 | Tỷ trọng nhập khẩu đường thế giới (% tổng nhập khẩu) | Cột chồng 7 nhóm | Trung Quốc, Indonesia, Mỹ, UAE, EU, Ấn Độ, Nước khác | Bật/tắt nhóm; Bảng | USDA FAS PSD |
| 2.4 | Tỷ trọng tiêu dùng đường thế giới (% tiêu dùng toàn cầu) | Cột chồng 7 nhóm | Ấn Độ, Trung Quốc, EU, Mỹ, Brazil, Indonesia, Nước khác | Bật/tắt nhóm; Bảng | USDA FAS PSD |
| – | Cán cân cung cầu đường thế giới (nhãn "Cùng số với Toàn ngành › 1.3") | Như 1.3 | Trùng chart 1.3 ở sub-tab 01 | Như 1.3 | USDA FAS PSD |
| – | Giá đường thô Sugar No.11 (nhãn "Cùng số với Toàn ngành › 1.1") | Như 1.1 | Trùng chart 1.1 ở sub-tab 01, kèm dòng "64 điểm · 09/09/2026 → 08/12/2026" và bảng dữ liệu đang xem | Như 1.1 | Yahoo Finance |

Các nhóm hiển thị: Đầu vào (Thời tiết ENSO, tồn kho) · Sản xuất (Brazil, Ấn Độ, Thái Lan, EU) · Đầu ra (Nhập khẩu, tiêu dùng, giá Sugar No.11).

#### 2.3 Sub-tab "03 Việt Nam"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 3 KPI | KPI | Sản lượng đường 25/26 (tấn); Nhập khẩu đường 25/26 (tấn); Giá mía 25/26* (VND/tấn, ghi rõ 1 nhà máy KCP Đắk Lắk, không đại diện toàn ngành) | – | USDA PSD ước tính; mới nhất 10/12/2026 |
| 3.1 | Diện tích vùng mía | Cột | Diện tích thu hoạch/liên kết nhà máy (nghìn ha), niên vụ 2018/19–2024/25; 2025/26 để trống do không có số toàn quốc | Bảng | Nguồn ghi "xem chi tiết" trong thẻ ⓘ (không hiển thị tên nguồn trên chart); công bố không cố định, snapshot |
| 3.2 | Giá mía nguyên liệu bình quân theo niên vụ (nghìn đồng/tấn) | Cột (cột mờ hơn = số từ 1 nhà máy hoặc suy ra) | Giá mía tại nhà máy, niên vụ 2018/19–2025/26 | Bảng | VSSA, báo chí; không có dòng nguồn trên chart; công bố không cố định |
| 3.3 | Sản lượng mía ép tại nhà máy (triệu tấn) | Cột | Niên vụ 2017/18–2025/26 | Bảng | Dân trí trích VSSA 16/08/2026 (số 2025/26) |
| – | Sản lượng đường so với tiêu thụ nội địa (nhãn "Cùng số với Toàn ngành › 1.4") | Cột kết hợp đường + cột tồn kho | Trùng hai chart 1.4 ở sub-tab 01 | Như 1.4 | USDA FAS PSD |
| 3.4 | Nhập khẩu đường chính ngạch (nghìn tấn) | Cột | Niên vụ 2010/11–2025/26 | Bảng | USDA PSD, tháng 5 và 11; không có dòng nguồn hiển thị trên chart |
| 3.5 | Ước tính đường nhập lậu (nghìn tấn) | Cột | Ước tính theo năm, ghi "Ước tính, không phải số hải quan" | Bảng | VCBS; công bố không cố định |
| 3.5 | Nhập khẩu HFCS (siro ngô fructose cao) | Cột | Nghìn tấn theo năm; chú thích 2023* suy từ lũy kế 9 tháng, 2025 (7T)* chưa đủ năm | Bảng | Mekong ASEAN 17/8/2026 |
| – | Giá bán đường trong nước (nhãn "Cùng số với Toàn ngành › 1.2") | Điểm + đường | Trùng hai chart 1.2: Giá đường Việt Nam; So sánh khu vực | Bật/tắt nước | VnEconomy; Dân trí |
| 3.6 | Biên lợi nhuận doanh nghiệp đường niêm yết (%) | Đường 3 chuỗi (Biên gộp, Biên EBITDA, Biên LNST) | TTM (4 quý gần nhất) cộng gộp BCTC hợp nhất của 5 mã SLS, LSS, KTS, SBT, QNS = tổng lợi nhuận ÷ tổng doanh thu; ghi "cùng số với Tài chính ngành › 01" | Bật/tắt chuỗi | BCTC hợp nhất (WiData); cập nhật 10/12/2026 |

Các nhóm hiển thị: Đầu vào (Vùng mía, giá mía) · Sản xuất (Mía ép, sản lượng đường) · Đầu ra (Nhập khẩu, đường lậu, HFCS, giá bán).

#### 2.4 Sub-tab "04 Chính sách"
Không có dải KPI và bộ chọn Số kỳ. Gồm 3 nhóm bấm chọn; mỗi mục là một câu hỏi, đoạn kết luận 1–2 câu, một chart, thẻ tác động (▲ có lợi / ▼ bất lợi / ← trung tính) lên giá bán, biên, sản lượng và nhóm mã SBT, QNS, LSS, SLS, KTS, rồi khối thu gọn "Giải thích & căn cứ".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | Đường Thái Lan đang chịu thêm bao nhiêu thuế phòng vệ, và đến khi nào? — Thuế CBPG + CTC cộng thêm với đường mía Thái Lan | Biểu đồ mốc thời gian 2020–2031 dạng bậc thang | Mức chung 47,64% (CBPG 42,99% + CTC 4,65%), nhóm Mitr Phol 32,75%, nhóm Thai Roong Ruang 30,38%; các mốc Tạm thời, Chính thức, Rà soát, Gia hạn 5 năm, Hết hạn 2031 | Khối "Giải thích & căn cứ" mở/đóng | Bộ Công Thương (QĐ 477, 1578, 1989, 1309/QĐ-BCT); dữ liệu theo sự kiện |
| 1.2 | Đường Thái Lan đi vòng qua nước ASEAN khác có thoát được thuế không? — Các mốc biện pháp chống lẩn tránh | Dòng thời gian + bảng 5 nước (Campuchia, Indonesia, Lào, Malaysia, Myanmar) | Mốc QĐ 2171 (21/09/2021), 1514 (01/08/2022), 1407, 1708, 1310 (02/06/2026), 1504; mức 42,99% + 4,65%; hết hạn 15/06/2031 | Như trên | Bộ Công Thương |
| 1.3 | Lá chắn thuế đã đẩy lùi đường Thái Lan và kéo ngành mía phục hồi đến đâu? | 2 khối: cột "Nhập khẩu đường từ Thái Lan" (trước thuế, 2022/23, 2024/25) và thanh "Ngành mía đường 2024/25 so với 2020/21" | Lợi nhuận +149%, sản lượng mía +84,4%, sản lượng đường +70%, doanh thu +63%, diện tích thu hoạch +49,7%, hộ trồng +49%, năng suất +20,8% | Như trên | Bộ Công Thương (kết quả rà soát cuối kỳ, 03/06/2026) |
| 2.1 | Hạn ngạch nhập khẩu đường mở bao nhiêu, doanh nghiệp còn đấu giá hết không? — Hạn ngạch thuế quan nhập khẩu đường theo năm | Cột + đường (trục phải %) | Hạn ngạch công bố, lượng đã phân giao (nghìn tấn) 2022–2026, tỷ lệ phân giao (%) | Như trên | Bộ Công Thương (kết quả phiên đấu giá 2022–2026) |
| 2.2 | Một tấn đường nhập về chịu thuế bao nhiêu tùy nguồn gốc? — Tổng thuế suất nhập khẩu đường theo nguồn | Cột ngang chồng (thuế nhập khẩu + thuế CBPG/CTC) | ASEAN C/O mẫu D 5%; Thái Lan theo nhóm (35,38%, 37,75%, 52,64%); trong hạn ngạch đường thô 25%, tinh luyện 40%; ngoài hạn ngạch 80%, 85% | Như trên | Bộ Công Thương (QĐ 2961, 1309/QĐ-BCT); ATIGA |
| 3.1 | Thuế tiêu thụ đặc biệt với nước ngọt từ 2027 đánh vào cầu đường ra sao? (nhãn "Sắp hiệu lực 01/01/2027") — Lộ trình thuế TTĐB với nước giải khát có đường | Đường bậc thang 2025–2029 | 8% từ 01/01/2027, 10% từ 01/01/2028 (Luật 66/2025/QH15); kiến nghị 20% cho đồ uống dùng HFCS của Hiệp hội Mía đường (chưa áp dụng) | Như trên | Luật Thuế TTĐB 66/2025/QH15; Hiệp hội Mía đường (CV 38/2026) |
| 3.2 | Đường lỏng HFCS nhập khẩu đang chiếm chỗ của đường mía đến đâu? — Nhập khẩu HFCS | Cột 2021–2025 + vạch đứt hạn ngạch 2025 (133 nghìn tấn) | 102,4 → 229,6 nghìn tấn; thuế phòng vệ 47,64% chỉ áp với đường mía | Như trên | Hải quan, Hiệp hội Mía đường (VnEconomy 08/10/2026) |

### 3. Luồng dữ liệu
- **Giá hằng ngày (Sugar No.11 futures, giá World Bank tháng, ba trung tâm cung USDA):** script `scripts/update_daily.py` → `data/daily-data.js`, cron 06:15 giờ Việt Nam và workflow `refresh-data.yml` (07:30 và 15:30). Yahoo SB=F lỗi thì dùng hợp đồng gần nhất và ghi mã hợp đồng.
- **USDA PSD (cân đối Việt Nam, cung cầu thế giới, tỷ trọng nước):** cập nhật 2 lần/năm (tháng 5 và 11); chạy qua script, có niên vụ dự báo 2026/27.
- **Số theo tài liệu (giá đường nội địa và khu vực, diện tích, giá mía, mía ép, đường lậu, HFCS):** nhập tay/đọc tài liệu theo `data/sugar/manual.json` → `scripts/build_sugar_manual.py` → `data/sugar-manual.js`; trạng thái snapshot, công bố không cố định.
- **Chuỗi giá trị và ma trận doanh nghiệp:** `data/sugar/value-chain.json` + `data/sugar/evidence.json` → `scripts/build_sugar_value_chain.py` → `data/sugar-value-chain.js` (mỗi số kèm url và trích dẫn; build dừng nếu số không có trong trích dẫn).
- **Chính sách:** `data/sugar/policy.json` → `scripts/build_sugar_policy.py` → `data/sugar-policy.js`.
- **BCTC cộng gộp (biên 3.6):** `scripts/fetch_sugar_financials.py` + `build_sugar_financials.py` → `data/sugar-financials.js`, chạy trong `refresh-data.yml`; dữ liệu qua WiData.
- **Chỉ tiêu dẫn xuất:** Cán cân = sản xuất − tiêu thụ; Tồn kho/tiêu thụ = tồn cuối kỳ ÷ tiêu thụ; Biên TTM = tổng lợi nhuận 4 quý ÷ tổng doanh thu 4 quý của 5 mã; ba biến ở Triển vọng lấy số mới nhất từ cùng dữ liệu các chart (`outlook-config.js`).

### 4. Ghi chú quan sát
- Khối "Luận điểm chính" ở Triển vọng đang trống ("Chưa có luận điểm cho kỳ này"), khối Đánh giá ngành ghi "MINH HỌA – Chưa chấm điểm".
- Ba chart ở sub-tab 03 (Diện tích vùng mía, Giá mía, Nhập khẩu đường chính ngạch) và các chart 1.4 không hiện dòng "Nguồn:" dưới chart; tên nguồn chỉ có trong thẻ ⓘ (một số ghi "Nguồn: xem chi tiết").
- Chart xuất hiện lặp giữa các sub-tab Bức tranh ngành (có nhãn "Cùng số với …"): giá Sugar No.11 (01 ↔ 02), cung–cầu thế giới (01 ↔ 02), cân đối Việt Nam và tồn kho (01 ↔ 03), giá đường Việt Nam và so sánh khu vực (01 ↔ 03), biên doanh nghiệp (03 ↔ Tài chính ngành).
- Một số ô số liệu chưa có: ở sơ đồ chuỗi giá trị "Chênh lệch RE – đường thô", "Tiêu hao mía/đường", "Thị phần đường lậu", "Giá HFCS nhập khẩu" hiện "—"; ma trận doanh nghiệp có nhiều ô "?" (chưa tìm thấy tài liệu xác nhận).
- Giá mía 25/26* chỉ từ 1 nhà máy (KCP Đắk Lắk), không đại diện toàn ngành; giá mía 21/22* là số suy ra.
- Khối "Nội dung khác của tab cũ" (chứa các chart cũ: giá đường thế giới USD/kg, bình quân năm, biên gộp SBT, Vị trí trong chu kỳ) tồn tại trong trang nhưng không hiển thị ở sub-tab nào khi duyệt.
- Sub-tab Chính sách khác các sub-tab còn lại: không có KPI, không có bộ chọn Số kỳ, chart dựng bằng đồ họa riêng (không phải chart có Bảng/Tùy chỉnh) và có thẻ tác động theo nhóm mã.
- Tab lớn thứ tư và năm ("Chu kỳ ngành", "Chủ đề nóng") nằm ngoài phạm vi tài liệu này.

---

## D12. Sữa

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Nhãn nhóm "Bán lẻ & tiêu dùng"; Số mã niêm yết (5 mã) · Vốn hóa ngành (nghìn tỷ đ) · P/E trung vị (kèm mức trung bình 5 năm) · P/B trung vị (kèm mức trung bình 5 năm) · "Nguồn: WiData · ngày phiên". Thanh chạy hàng hóa: Đường thô ICE No.11, Dầu cọ, Khô đậu tương, Ngô, Sữa bột gầy SMP, Sữa bột nguyên kem WMP (kèm % thay đổi so cùng kỳ).

**Tiện ích chung (Bức tranh ngành):** mỗi chart có nút Phóng to, Ghép, Chia sẻ ảnh, ⓘ (nguồn, tần suất công bố), Bảng, Tùy chỉnh; nhiều chart có thêm "Chi tiết dữ liệu". Sub-tab 01–04 có dòng "Dữ liệu mới nhất: …", bộ chọn "Số kỳ: 3 · 5 · 8 · 10 · Tất cả" và dải KPI.

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Trả lời "sữa đi từ đâu, tiền đi qua ai, ai giữ biên lợi nhuận" bằng một sơ đồ tương tác duy nhất (nguồn đầu vào → chế biến → sản phẩm → phân phối → người tiêu dùng), sau đó chuyển sang Triển vọng với ba biến quyết định kết quả các quý tới.
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | Sữa đi từ đâu, tiền đi qua ai, ai giữ biên lợi nhuận? — Chuỗi giá trị ngành sữa | Sơ đồ 5 cột: Nguồn đầu vào · Chế biến – doanh nghiệp · Sản phẩm (% doanh thu thị trường) · Phân phối · Người tiêu dùng; có dây nối và ô số | Đầu vào: giá sữa thế giới, sữa tươi nội địa (1.277 nghìn tấn, 2024), sữa bột và sản phẩm nhập khẩu, đường và phụ liệu, bao bì (N/A), thức ăn chăn nuôi, tỷ giá USD/VND, thu mua và vùng nguyên liệu; chế biến: nhà máy sữa nước, sữa chua – sữa đặc, sữa bột – dinh dưỡng với nhãn VNM, MCM, TH, HNM, Nutifood, Friesland; công suất VNM, MCM; cơ cấu sản phẩm (sữa nước 46%, sữa bột 30%, sữa chua 16%, sữa đặc 6%, bơ-phô mai 2%); kênh phân phối (GT 56,1%, MT 26,8%, online 1,2%, cửa hàng riêng, xuất khẩu); người tiêu dùng (trẻ em, gia đình, người trưởng thành, người cao tuổi, thị trường nước ngoài); khối tài chính VNM (doanh thu, biên gộp, CPBH/DT, LN hoạt động cốt lõi, FCFF). Dưới sơ đồ: "Luồng giá trị · VNM · Q3/2026", ô GIÁ & CHỈ SỐ ĐẦU VÀO (WMP, SMP, Whey, Ngô, Khô đậu nành, USD/VND), THỊ PHẦN THEO GIÁ TRỊ (VNM 39,4%, FrieslandCampina 9,3%, TH 8,1%, Nestlé 7,7%, Abbott 6,3%), HIỆU QUẢ TÀI CHÍNH & VẬN HÀNH VNM (biên gộp, CPBH/doanh thu, biên LN hoạt động cốt lõi, ROIC TTM, FCF TTM) | Ba chế độ xem: Luồng vật lý · Luồng giá trị · Quan hệ & yếu tố ảnh hưởng; nút Đặt lại; bấm một khâu để xem số và các khâu liên quan; bấm loại sản phẩm để xem cơ cấu doanh thu và thị phần phân khúc (Toàn ngành, Sữa nước, Sữa bột, Sữa chua, Sữa đặc); rê chuột làm nổi luồng; Esc để bỏ chọn | Thẻ nguồn gồm: FAO GIEWS, Bộ Công Thương, World Bank WDI, FAOSTAT, VnEconomy, Hải quan qua WiData, IMF Primary Commodity Prices, USDA ERS, Mirae Asset Securities (báo cáo ngành 11/2025, số Euromonitor), BCTC hợp nhất quý VNM; mỗi ô số ghi kỳ riêng (2024, 12T, Q3/2026, T9/2026); tần suất "rare", snapshot |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Đánh giá ngành | Khối đánh giá (nhãn "MINH HỌA") | "Chưa chấm điểm"; thang Tích cực – Trung lập – Tiêu cực đặt ở "Trung lập" | – | (chưa xác định) |
| – | Luận điểm chính | Thẻ chữ | Hiện "Chưa có luận điểm cho kỳ này." | Nút Gọn / Đầy đủ | (chưa xác định) |
| 1.1 | Ba biến nào sẽ quyết định kết quả các quý tới? | 3 thẻ chữ có số | Thẻ 1 Sản lượng sữa và sức mua (sữa tươi, sữa bột sản xuất, % so cùng kỳ, lũy kế); thẻ 2 Giá sữa bột nguyên liệu (WMP, SMP USD/tấn, % so cùng kỳ); thẻ 3 Biên gộp doanh nghiệp (VNM, MCM, điểm % so cùng kỳ). Mỗi thẻ có "Hàm ý" và "Kiểm tiếp" | Liên kết tới Bức tranh ngành › Toàn ngành / Giá đầu vào | "Số mới nhất tự lấy từ dữ liệu trên trang"; NSO, giá GDT/WMP-SMP, BCTC quý |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi theo chuỗi nhân quả của sữa: sản lượng và sức mua toàn ngành, nguồn sữa nguyên liệu (đàn bò, sữa tươi, nhập khẩu, tự chủ), giá đầu vào truyền vào biên gộp, thị trường và tiêu dùng (nhân khẩu, tiêu thụ bình quân, giá trị thị trường, Vinamilk), cuối cùng là chính sách và thuế. Mỗi sub-tab chia nhóm Đầu vào – Sản xuất – Đầu ra hoặc theo chủ đề.
**Sub-tab:** 01 Toàn ngành: sản lượng & sức mua · 02 Nguồn sữa nguyên liệu · 03 Giá đầu vào → biên · 04 Thị trường & tiêu dùng · 05 Chính sách & thuế

#### 2.1 Sub-tab "01 Toàn ngành: sản lượng & sức mua"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 2 KPI | KPI | Sản lượng sữa tươi sản xuất (triệu lít, % so cùng kỳ); Sản lượng sữa bột sản xuất (nghìn tấn, % so cùng kỳ) | – | Cục Thống kê (NSO); mới nhất T11/2026 |
| 1.1 | Sản lượng sữa tươi sản xuất (triệu lít) | Cột | Theo tháng, toàn ngành | Bảng | NSO, hằng tháng |
| 1.2 | Sản lượng sữa bột sản xuất (nghìn tấn) | Cột | Theo tháng, toàn ngành | Bảng | NSO, hằng tháng |
| 1.3 | Sản lượng so cùng kỳ và giá hàng ăn (% so cùng kỳ) | Đường 3 chuỗi | Sữa tươi, Sữa bột, CPI hàng ăn & dịch vụ ăn uống | Bật/tắt chuỗi | NSO, hằng tháng |
| 1.4 | Tăng trưởng theo tháng (%) | Bảng nhiệt theo tháng (T12/24 đến T11/26) | % so cùng kỳ của Sữa bột gầy SMP, Sữa bột nguyên kem WMP, Sản lượng sữa tươi, Sản lượng sữa bột | (chưa xác định) | NSO (sản lượng); giá SMP/WMP (nguồn chưa hiển thị trên bảng) |

#### 2.2 Sub-tab "02 Nguồn sữa nguyên liệu"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 6 KPI | KPI | Đàn bò sữa cả nước (nghìn con); Sản lượng sữa bò tươi nguyên liệu (nghìn tấn); Sữa bình quân mỗi con (tấn/con/năm); Nhập khẩu sữa theo tháng 2024 và 2025 (triệu USD, T12); Đàn bò trang trại Vinamilk + Mộc Châu Milk (con) | – | FAOSTAT, Hải quan, báo cáo thường niên; mới nhất T10/2026 |
| 2.1 | Đàn bò sữa cả nước (nghìn con) | Cột | Theo năm 2005–2024 | Chi tiết dữ liệu | FAOSTAT (FAO) qua WiData; hằng năm |
| 2.2 | Sản lượng sữa bò tươi nguyên liệu (nghìn tấn) | Cột | Theo năm 2005–2024 (khác sản lượng sữa tươi chế biến ở sub-tab 01) | Chi tiết dữ liệu | FAOSTAT qua WiData |
| 2.2 | Sữa bình quân mỗi con bò sữa (tấn/con/năm) | Đường | Tự tính = sản lượng sữa ÷ đàn bò sữa cùng năm (chia trên tổng đàn) | Chi tiết dữ liệu | FAOSTAT qua WiData; FinSuccess tự tính |
| 2.3 | Nhập khẩu sữa và sản phẩm sữa (triệu USD) | Cột | Cả năm 2017–2025, lũy kế 10T/2025 và 10T/2026 (tự cộng từ số tháng; kim ngạch, không phải khối lượng); dòng "Chưa có nguồn thay thế Wi — đang tìm nguồn công khai" | Chi tiết dữ liệu | Hải quan Việt Nam qua WiData; hằng tháng |
| 2.3 | Nhập khẩu sữa theo tháng (triệu USD) | Đường 3 chuỗi (2024, 2025, 2026) | Cùng tháng so nhau; mới nhất T10/2026 | Bật/tắt năm | Hải quan qua WiData |
| 2.4 | Cơ cấu nhập khẩu sữa theo thị trường (%) | Cột chồng 6 nhóm | New Zealand, Hoa Kỳ, Úc, (Đức, Ireland, Pháp, Hà Lan), (Thái Lan, Singapore, Malaysia), Nước khác; 2019–2025 và 10T/2026 | Bật/tắt nhóm; Chi tiết dữ liệu | Hải quan qua WiData; FinSuccess tự tính |
| 2.4 | Nhập khẩu sữa theo nước 10T/2026 (triệu USD) | Cột | Lũy kế 10 tháng của mười nước có số riêng | – | Hải quan qua WiData |
| 2.5 | Mức tự chủ sữa tươi nguyên liệu (%) | Thanh tiến độ với mốc | Hiện nay ~40%; mục tiêu 2030 60–65% (2.600 triệu lít/năm); tầm nhìn 2045 80–85% (8.000 triệu lít/năm) | – | Bộ Công Thương (QĐ 309/QĐ-TTg 23/2/2026); VnEconomy (hội thảo 8/2025); ghi chú "khoảng 40%" không phải thống kê chính thức theo năm |
| 2.6 | Đàn bò tại trang trại tập trung cuối 2025 (con) | Cột | TH (hơn 73.000), Vinamilk + Mộc Châu Milk (39.500 tại 15 trang trại); không gồm nông hộ liên kết | – | VCCI (TH true MILK 16/2/2026); Vinamilk báo cáo thường niên 2025 |
| 2.6 | Đàn bò trang trại Vinamilk + Mộc Châu Milk (con) | Cột | Các năm có số cùng phạm vi (2020, 2021, 2024, 2025; 2022–2023 không có) | – | Vinamilk báo cáo thường niên 2020, 2021, 2024, 2025 |

Nhóm hiển thị: Đầu vào (Đàn bò sữa) · Sản xuất (Sữa tươi nguyên liệu) · Bù đắp (Nhập khẩu sữa) · Tự chủ (Mức tự chủ, trang trại doanh nghiệp).

#### 2.3 Sub-tab "03 Giá đầu vào → biên"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 3 KPI | KPI | Sữa bột gầy SMP (T9/2026, % so cùng kỳ); Sản lượng sữa tươi sản xuất (triệu lít); Giá nguyên liệu 2 quý trước · SMP (giả định phân tích, Q3/2026) | – | FAO FPMA, NSO; mới nhất: giá sữa bột T10/2026, biên gộp Q3/2026 |
| 3.1 | Giá sữa bột, đường và thức ăn chăn nuôi | Đường 5 chuỗi (chỉ số T1/2024 = 100) | Sữa bột nguyên kem WMP, Sữa bột gầy SMP, Đường thô, Ngô, Khô đậu nành | Bật/tắt chuỗi | FAO FPMA, hằng tháng |
| – | Sản lượng sữa tươi, sữa bột toàn ngành (nhãn "Cùng số với Toàn ngành › 1.1") | Cột | Sản lượng sữa tươi sản xuất (triệu lít) | – | NSO |
| 3.2 | Biên gộp và biên ròng (% doanh thu thuần) | Đường 2 chuỗi (Biên gộp, Biên ròng) cho VNM và MCM | BCTC hợp nhất theo quý | Chọn VNM / MCM | BCTC hợp nhất quý (Stock Analysis), hằng quý |
| 3.3 | Nếu giá nguyên liệu đi trước biên gộp 2 quý thì sao? — Giá nguyên liệu 2 quý trước (giả định phân tích) | Đường 3 chuỗi (WMP, SMP, Đường thô) | Chỉ số T1/2024 = 100, bình quân quý, dịch sau 2 quý | Bật/tắt chuỗi | FAO FPMA, hằng quý; độ trễ 2 quý là giả định phân tích |

Nhóm hiển thị: Đầu vào · Sản xuất · Đầu ra (Biên gộp VNM, MCM) · Kiểm cơ chế (Độ trễ 2 quý).

#### 2.4 Sub-tab "04 Thị trường & tiêu dùng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 6 KPI | KPI | Số trẻ sinh ra mỗi năm; Tổng tỷ suất sinh; Tiêu thụ sữa tươi bình quân (kg/người/năm); Sữa tươi bình quân và GDP đầu người; Tiêu thụ sữa tươi bình quân Thái Lan; Tăng trưởng giá trị ngành sữa (%) | – | World Bank WDI, OECD-FAO, NielsenIQ qua Vinamilk; mới nhất năm 2025 |
| 4.1 | Số trẻ sinh ra mỗi năm (nghìn trẻ) | Cột | Việt Nam, tỷ suất sinh thô × dân số | Chi tiết dữ liệu | World Bank (WDI); FinSuccess tính; hằng năm |
| 4.1 | Tổng tỷ suất sinh (con/phụ nữ) | Đường 2 chuỗi (Tổng tỷ suất sinh, Mức sinh thay thế 2,1) | – | – | World Bank (WDI) |
| 4.2 | Tiêu thụ sữa tươi bình quân (kg/người/năm) | Cột | Việt Nam; sữa nước, sữa chua, kem sữa; không gồm sữa bột, phô mai, bơ | Chi tiết dữ liệu | OECD-FAO Agricultural Outlook 2026–2035 |
| 4.2 | Sữa tươi bình quân và GDP đầu người (2012 = 100) | Đường 2 chuỗi (chỉ số) | – | Chi tiết dữ liệu | OECD-FAO; World Bank (WDI) |
| 4.3 | Tiêu thụ sữa tươi bình quân 8 nước châu Á (kg/người/năm) | Cột | Năm 2024 | – | OECD-FAO |
| 4.3 | Tiêu thụ sữa tươi bình quân theo năm (kg/người/năm) | Đường 4 chuỗi (Việt Nam, Thái Lan, Trung Quốc, Nhật Bản) | – | Chi tiết dữ liệu | OECD-FAO |
| 4.4 | Tăng trưởng giá trị ngành sữa và doanh thu trong nước Vinamilk (%) | Đường 2 chuỗi (so với năm trước) | Giá trị ngành sữa (NielsenIQ), Doanh thu trong nước Vinamilk | Chi tiết dữ liệu | Vinamilk báo cáo thường niên (dẫn NielsenIQ); BCTC kiểm toán |
| 4.5 | Doanh thu thuần Vinamilk theo thị trường (tỷ đồng) | Cột chồng (Trong nước / Nước ngoài) | Hợp nhất | Chi tiết dữ liệu | Vinamilk BCTC kiểm toán và báo cáo thường niên |
| 4.5 | Tỷ trọng doanh thu nước ngoài của Vinamilk (%) | Đường/cột | Nước ngoài ÷ doanh thu thuần hợp nhất | – | Vinamilk; FinSuccess tính |

Nhóm hiển thị: Nhân khẩu · Tiêu dùng · Thị trường · Doanh nghiệp.

#### 2.5 Sub-tab "05 Chính sách & thuế"
Không có KPI và bộ chọn Số kỳ. Có 6 mục đánh số 5.1–5.6.
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 5.1 | Bản đồ chính sách | 6 thẻ nhóm (01 Thuế; 02 Dinh dưỡng trẻ em & quảng cáo; 03 Chất lượng & an toàn thực phẩm; 04 Phát triển ngành sữa; 05 Môi trường & bao bì; 06 Chi phí vận hành) | Mỗi thẻ có số chính sách, số đo chính (vd TTĐB nước giải khát 8 → 10%, giảm 2% VAT 10 → 8%, QCVN sữa lỏng 90%, tái chế bao bì, lương tối thiểu vùng I 5,31 → 5,70 triệu) và "Mốc gần nhất/kế tiếp" | (chưa xác định) | Văn bản pháp luật (danh mục 26 văn bản ở mục 5.6); dữ liệu theo sự kiện |
| 5.2 | Thay đổi cơ chế | 6 khối: (a) Thuế TTĐB nước giải khát có đường (thang 2027–2028, đối tượng và loại trừ sữa); (b) Thuế GTGT thường 10% và giảm 8% (01/07/2025 – 31/12/2026), danh sách được/không được giảm, các đợt giảm 2% 2023–2026; (c) Bảng nghĩa vụ sản phẩm cho trẻ nhỏ (sữa thay thế sữa mẹ, thức ăn bổ sung, bình bú); (d) Chiến lược ngành sữa: mục tiêu sản lượng 2030 và 2045 (sữa tươi nguyên liệu, sữa nước chế biến); (e) Tái chế bao bì bắt buộc theo vật liệu (%); (f) Lương tối thiểu vùng I–IV trước và sau điều chỉnh | Cột, bảng ma trận ● (nghĩa vụ), thanh; rê chuột vào ô để xem nội dung và căn cứ | NQ 204/2025/QH15; NĐ 174/2025; NĐ 360/2025; NĐ 100/2014; QĐ 309/QĐ-TTg; NĐ 110/2026; NĐ 38/2022, 74/2024, 293/2025, 399/2026 |
| 5.3 | Phạm vi áp dụng | Ma trận chính sách (8 dòng) × phân ngành (Sữa nước, Sữa bột trẻ em, Sữa chua, Sữa đặc, Nước giải khát, Trang trại) | Mức: Áp dụng trực tiếp, có điều kiện, không thuộc phạm vi, chưa xác định ("?") | Chọn Doanh nghiệp (Tất cả, HNM, IDP, MCM, VNM) và Phân ngành | Văn bản pháp luật |
| 5.4 | Lộ trình hiệu lực | Dòng thời gian 2025–2027 / 2024–2031 theo quý | Các chính sách theo trạng thái; vạch "Hôm nay" | Lọc trạng thái: Tất cả, Đang hiệu lực, Đã ban hành chưa hiệu lực, Hết hiệu lực, Dự thảo; chọn khoảng 2025–2027 hoặc 2024–2031 | Văn bản pháp luật |
| 5.5 | Dữ liệu theo dõi | 3 chart đường kèm vạch dọc mốc chính sách + 1 chart lương tối thiểu (mục 06) | Sản lượng sữa tươi sản xuất (triệu lít, tháng), Sản lượng sữa bột sản xuất (nghìn tấn, tháng), CPI hàng ăn và dịch vụ ăn uống (% so cùng kỳ); Lương tối thiểu vùng qua các năm | – | NSO, mới nhất 11/2026; Nghị định lương tối thiểu vùng |
| 5.6 | Văn bản pháp luật | Danh mục thu gọn | "Danh mục 26 văn bản · bấm để mở" | Bấm để mở | – |

### 3. Luồng dữ liệu
- **Sản lượng, CPI hàng ăn (NSO):** hằng tháng, đi qua WiData; dùng cho các chart 1.1–1.3, 3.1 (twin) và 5.5. Bảng nhiệt 1.4 cũng cập nhật theo tháng.
- **Giá hàng hóa (WMP, SMP, đường thô, ngô, khô đậu nành):** FAO FPMA (hằng tháng) và dải chạy ở đầu trang; các chỉ số quy về T1/2024 = 100.
- **Nguồn sữa nguyên liệu:** `data/dairy/supply/*.json` (đàn bò, nhập khẩu, tự chủ, trang trại) → `scripts/build_dairy_supply.py` → `data/dairy-supply.js`; nhập khẩu theo tháng lấy từ Hải quan qua WiData, FAOSTAT theo năm.
- **Chuỗi giá trị và bản đồ:** `data/dairy/overview/*.json`, `data/dairy/chain/*.json` → `scripts/build_dairy_chain.py` → `data/dairy-chain.js`, `data/dairy-overview.js`.
- **Thị trường và tiêu dùng:** `data/dairy/market/*.json` → `scripts/build_dairy_market.py` → `data/dairy-market.js` (World Bank WDI, OECD-FAO, NielsenIQ qua báo cáo Vinamilk).
- **Chính sách:** `data/dairy/policy/*.json` → `data/dairy-policy.js`.
- **BCTC (biên gộp, biên ròng VNM, MCM):** `scripts/fetch_dairy_financials.py` + `build_dairy_financials.py` → `data/dairy-financials.js`, chạy trong `refresh-data.yml`.
- **Chỉ tiêu dẫn xuất:** sữa bình quân mỗi con bò = sản lượng ÷ đàn bò cùng năm; nhập khẩu cả năm và lũy kế = cộng số tháng; giá nguyên liệu dịch 2 quý là giả định phân tích; ba biến ở Triển vọng lấy số mới nhất từ dữ liệu các chart (`outlook-config.js`).

### 4. Ghi chú quan sát
- Khối "Luận điểm chính" ở Triển vọng trống; khối Đánh giá ngành là "MINH HỌA – Chưa chấm điểm".
- Chart 2.3 (nhập khẩu sữa theo năm, theo tháng) và 2.4 (cơ cấu theo thị trường, theo nước) hiển thị dòng "Chưa có nguồn thay thế Wi — đang tìm nguồn công khai".
- Số tự chủ sữa tươi "khoảng 40%" là số nêu tại hội thảo, không phải thống kê chính thức hằng năm; đàn bò Vinamilk + Mộc Châu 2022–2023 không có số cùng phạm vi.
- Một số nhãn KPI hiển thị lặp hoặc ghép hai tên (ví dụ "TỔNG TỶ SUẤT SINH · TỔNG TỶ SUẤT SINH", "GIÁ SỮA BỘT, ĐƯỜNG VÀ THỨC ĂN CHĂN NUÔI · SỮA BỘT GẦY SMP" với giá trị 131,4 không kèm đơn vị).
- Trong sơ đồ chuỗi giá trị: bao bì và xuất khẩu ghi N/A (chưa có số); công suất, thị phần dùng số 2023–2024.
- Chart "Sản lượng sữa tươi sản xuất" lặp ở sub-tab 01 và 03 (nhãn "Cùng số với Toàn ngành › 1.1"); sub-tab 05 lặp lại hai chart sản lượng và CPI hàng ăn.
- Dải chạy hàng hóa ở đầu trang Sữa chứa cả đường thô, dầu cọ, khô đậu tương, ngô, SMP, WMP, trùng với dải chạy của trang Bia.
- Sub-tab Chính sách & thuế khác các sub-tab còn lại: không KPI, không bộ chọn Số kỳ, có bộ lọc Doanh nghiệp/Phân ngành và dòng thời gian riêng.
- Tab Tổng quan ngành có thêm khối thu gọn "Nội dung khác của bố cục cũ" (đang đóng); nội dung bên trong chưa được mở xem. Tab Bức tranh ngành không có khối này.

---

## D13. Bia

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Nhãn nhóm "Bán lẻ & tiêu dùng"; Số mã niêm yết (12 mã) · Vốn hóa ngành (nghìn tỷ đ) · P/E trung vị (kèm mức trung bình 5 năm) · P/B trung vị (kèm mức trung bình 5 năm) · "Nguồn: WiData · ngày phiên". Thanh chạy hàng hóa: Đường thô ICE No.11, Dầu cọ, Khô đậu tương, Ngô, Sữa bột gầy SMP, Sữa bột nguyên kem WMP (kèm % thay đổi so cùng kỳ).

**Tiện ích chung (Bức tranh ngành):** mỗi chart có nút Phóng to, Ghép, Chia sẻ ảnh, ⓘ (nguồn, tần suất công bố), Bảng, Tùy chỉnh; nhiều chart có "Chi tiết dữ liệu". Sub-tab 01–06 có dòng "Dữ liệu mới nhất: …", bộ chọn "Số kỳ: 3 · 5 · 8 · 10 · Tất cả" và dải KPI (trừ 06).

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Trả lời "bia đi qua những khâu nào trước khi thành lợi nhuận" bằng sơ đồ 5 khâu (đầu vào, sản xuất, thương hiệu & sản phẩm, phân phối, tiêu dùng cuối cùng), rồi "Mô hình kiếm tiền" cho thấy 100 đồng doanh thu của từng doanh nghiệp đi vào đâu. Sub-tab Triển vọng đưa ra bốn luận điểm đầu tư kèm số liệu chính và điều cần kiểm.
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | Bia đi qua những khâu nào trước khi thành lợi nhuận? — Chuỗi giá trị ngành bia | Sơ đồ 5 khâu, có minh họa tháp phân khúc và dải biến chi phối từng khâu | 1 Đầu vào (nguyên liệu nấu bia: malt, hoa bia, men nhập khẩu; gạo, nước nội địa; bao bì lon nhôm, chai thủy tinh; năng lượng; biến: giá malt, giá nhôm, tỷ giá, năng lượng). 2 Sản xuất (nghiền–đường hóa–nấu, lên men–ủ–lọc, chiết rót; ví dụ SAB 26 nhà máy 2,4 tỷ lít/năm năm 2023, nêu rõ không đại diện toàn ngành). 3 Thương hiệu & sản phẩm: 4 phân khúc Siêu cao cấp, Cao cấp, Trung cấp, Phổ thông với thương hiệu và hãng (Heineken VN, SAB, BHN, Carlsberg VN, AB InBev…), chú thích mức giá, độ phủ, định giá; SAB ghi nhận 97% sản lượng 2023 ở trung cấp. 4 Phân phối (nhà phân phối khu vực, đại lý; on-trade: nhà hàng, quán, bar, khách sạn; off-trade: tạp hóa, siêu thị, tiện lợi, đại lý bán lẻ). 5 Tiêu dùng cuối cùng. Thanh dưới: Thuế tiêu thụ đặc biệt chi phối xuyên suốt chuỗi | Chú giải: "Có nguồn nêu định vị", "Phân loại sơ bộ, cần kiểm chứng", "Hình lon/chai chỉ minh họa" | FinSuccess tự tổng hợp; tần suất "rare", snapshot |
| 1.1 | Mỗi 100 đồng doanh thu của doanh nghiệp bia đi vào đâu? — Cơ cấu chi phí trên 100 đồng doanh thu (đồng) | Cột chồng ngang theo mã, nhóm theo loại hình | Giá vốn, Chi phí bán hàng, Chi phí quản lý, Lãi hoạt động cốt lõi và LNST trên 100 đồng doanh thu. Nhóm: Hãng bia toàn quốc (SAB, BHN); Nhà máy bia vùng (SMB, BSQ, BSL, WSB, BSP, BSH, SBL, HAD, THB); Thương mại, phân phối bia (HAT) | Chọn kỳ Năm 2025 / 9T/2026; Chi tiết dữ liệu; bấm mã để chọn mã cho chart cầu nối | BCTC hợp nhất quý từng mã (WiData); hằng quý; ghi "Chưa có nguồn thay thế Wi — đang tìm nguồn công khai" |
| 1.1 | Từ doanh thu tới lợi nhuận sau thuế (đồng / 100 đồng doanh thu) | Cầu nối (waterfall) cho một mã | Doanh thu 100 → giá vốn → lãi gộp → bán hàng → quản lý → tài chính, liên kết → khác → thuế → LNST (ví dụ SAB năm 2025) | Nút chọn mã (SAB, BHN, SMB, BSQ, BSL, WSB, BSP, BSH, SBL, HAD, THB, HAT) hoặc bấm mã ở chart trên; Chi tiết dữ liệu | BCTC hợp nhất quý từng mã (WiData) |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Đánh giá ngành | Khối đánh giá (nhãn "MINH HỌA") | "Chưa chấm điểm"; thang Tích cực – Trung lập – Tiêu cực đặt ở "Trung lập" | – | (chưa xác định) |
| – | Luận điểm chính | Thẻ chữ | Hiện "Chưa có luận điểm cho kỳ này." | Nút Gọn / Đầy đủ | (chưa xác định) |
| 2.1 | Luận điểm chính về ngành bia là gì, cần kiểm gì tiếp? — Luận điểm đầu tư ngành bia | 4 thẻ chữ có số, mỗi thẻ có "Tác động", "Cần kiểm" và liên kết "Xem chart →" | (1) Mua mang về thành kênh chính nhưng tổng cầu chưa về mức 2019; (2) Heineken giành thị phần ngay ở kênh mang về; (3) Bia lon dẫn tăng trưởng sản xuất; (4) Thuế tiêu thụ đặc biệt tăng 5 điểm %/năm tới 2031 (65% năm 2026, 70% năm 2027, 90% năm 2031) | "Xem chart →" nhảy tới chart liên quan | Euromonitor (Beer in Vietnam 2025, qua Shinhan Securities, Markettimes), Đồ uống Việt Nam; hằng năm, tài liệu |

(Ghi chú đánh số: trong Tổng quan ngành, phần Bản đồ có số 0.1, "01 Mô hình kiếm tiền", 1.1; phần Triển vọng có số 2.1.)

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi từ sản lượng và cầu toàn ngành, qua đầu vào chi phí (malt, nhôm, tỷ giá, cơ cấu chi phí, thuế trong giá), kênh tiêu thụ (lon–chai–hơi, mang về–tại chỗ), quy mô thị trường và so sánh quốc tế, thị phần hãng và thương hiệu, biên lợi nhuận doanh nghiệp, cuối cùng là chính sách.
**Sub-tab:** 01 Toàn ngành · 02 Đầu vào · 03 Kênh tiêu thụ · 04 Thị trường · 05 Thị phần · 06 Doanh nghiệp · 07 Chính sách

#### 2.1 Sub-tab "01 Toàn ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 4 KPI | KPI | Sản lượng bia sản xuất (triệu lít, % so cùng kỳ); IIP sản xuất đồ uống (%); CPI đồ uống & thuốc lá (% so cùng kỳ); Khách quốc tế (triệu lượt, % so cùng kỳ) | – | Cục Thống kê (NSO); mới nhất T11/2026 |
| 1.1 | Sản lượng bia sản xuất (triệu lít) | Cột theo tháng | Toàn ngành | Bảng | NSO, hằng tháng |
| 1.1 | Tăng trưởng so với cùng kỳ theo tháng (%) | Bảng nhiệt theo tháng (T12/24 đến T11/26) | Dòng "Sản lượng bia" | (chưa xác định) | NSO |
| 1.1 | Chỉ số sản xuất đồ uống và thực phẩm (% so cùng kỳ) | Đường 2 chuỗi | IIP sản xuất đồ uống, IIP chế biến thực phẩm | Bật/tắt chuỗi | NSO, hằng tháng |
| 1.2 | Giá đồ uống so với giá chung (CPI % so cùng kỳ) | Đường 2 chuỗi | CPI đồ uống & thuốc lá, CPI chung | Bật/tắt chuỗi | NSO, hằng tháng |
| 1.3 | Khách quốc tế (triệu lượt) | Cột theo tháng | Khách quốc tế (đại diện cầu kênh nhà hàng, quán) | Bảng | NSO, hằng tháng |

#### 2.2 Sub-tab "02 Đầu vào"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 2 KPI | KPI | Đơn giá malt nhập khẩu (USD/tấn, 2023); Khối lượng malt nhập khẩu (nghìn tấn, 2023) | – | UN Comtrade; mới nhất T11/2026 (chart tháng), 2023 (KPI malt) |
| 2.1 | Giá nguyên liệu bia thế giới (chỉ số, bình quân 2019 = 100) | Đường 3 chuỗi | Lúa mạch, Gạo, Đường thô; giá USD bình quân tháng | Bật/tắt chuỗi | IMF Primary Commodity Prices qua FRED; kỳ 01/2019–10/2026; hằng tháng |
| 2.1 | Đơn giá malt nhập khẩu và giá lúa mạch (USD/tấn) | Cột + đường | Đơn giá malt = giá trị ÷ khối lượng nhập khẩu HS 1107; lúa mạch bình quân năm | Bật/tắt chuỗi | UN Comtrade (VN khai báo, HS 1107); IMF; kỳ 2018–2023; hằng năm |
| 2.2 | Nhập khẩu malt theo nước (triệu USD) | Cột chồng 6 nhóm | Úc, Pháp, Trung Quốc, Đức, Bỉ, Nước khác (HS 1107, giá CIF) | Bật/tắt nước | UN Comtrade; kỳ 2017–2023 |
| 2.2 | Khối lượng malt nhập khẩu (nghìn tấn) | Cột | HS 1107 | – | UN Comtrade; kỳ 2017–2023 |
| 2.3 | Giá nhôm theo USD và quy ra VND (chỉ số, bình quân 2019 = 100) | Đường 2 chuỗi | Nhôm LME giao ngay bình quân tháng; Nhôm quy VND = giá USD × tỷ giá trung tâm bình quân tháng | Bật/tắt chuỗi | IMF qua FRED; NHNN qua WiData; kỳ 01/2019–10/2026 |
| 2.3 | Tỷ giá trung tâm USD/VND (VND) | Đường | Bình quân tháng tỷ giá NHNN công bố hằng ngày | – | NHNN qua WiData; kỳ 01/2019–11/2026 |
| 2.4 | Nguyên vật liệu chiếm bao nhiêu trong chi phí của SAB, BHN? — Cơ cấu chi phí theo yếu tố (%) | Cột chồng 5 yếu tố | Nguyên vật liệu, Nhân công, Khấu hao, Dịch vụ mua ngoài, Chi phí khác (hợp nhất, gồm bán hàng và quản lý, không riêng giá vốn) | Chọn SAB / BHN / Cả hai | Sabeco, thuyết minh chi phí theo yếu tố (BCTN 2020–2025) qua WiData; kỳ 2019–2025; hằng năm |
| 2.5 | Thuế chiếm bao nhiêu trong giá bia khi thuế TTĐB lên 90%? — Cơ cấu giá bán của nhà sản xuất gồm thuế (đồng) | Cột chồng minh họa theo năm 2026–2031 | Trên 100 đồng giá chưa thuế: Giá vốn, Lãi gộp, Thuế TTĐB, VAT; chưa gồm lãi đại lý, bán lẻ | – | FinSuccess tự tính; Luật Thuế TTĐB 66/2025/QH15; NQ 204/2025/QH15; BCTC hợp nhất quý |

Nhóm hiển thị: Nguyên liệu · Bao bì & tỷ giá · Chi phí · Giá bán.

#### 2.3 Sub-tab "03 Kênh tiêu thụ"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 2 KPI | KPI | Cơ cấu sản lượng tiêu thụ theo kênh · Mua mang về (% sản lượng); Sản lượng tiêu thụ theo kênh · Mua mang về (triệu lít) | – | Euromonitor; mới nhất 6T/2026 (chart sản xuất), 2024 (KPI) |
| 3.1 | Bia lon đang tăng nhanh hơn bia chai và bia hơi bao nhiêu? — Sản lượng sản xuất theo chủng loại (triệu lít) | 3 thẻ số (Bia lon, Bia chai, Bia hơi: triệu lít, % tổng, % so cùng kỳ) | Lũy kế 6 tháng | – | Đồ uống Việt Nam (VBA), sản xuất 6T/2026 |
| 3.1 | Sản xuất theo chủng loại, hai kỳ 6 tháng (triệu lít) | Cột nhóm | 6T/2025 (suy ra) và 6T/2026 | Bật/tắt kỳ | Đồ uống Việt Nam |
| 3.1 | Cơ cấu sản xuất theo chủng loại (% sản lượng sản xuất) | Donut/cơ cấu | Bia lon 72,3%, Bia chai 19,2%, Bia hơi 7,5%, Chưa phân loại 1,0%; tổng 2.458 triệu lít | – | Đồ uống Việt Nam |
| 3.2 | Người tiêu dùng chuyển từ uống tại chỗ sang mua mang về tới đâu? — Cơ cấu sản lượng tiêu thụ theo kênh (% sản lượng) | Cột chồng theo năm | Mua mang về, Uống tại chỗ | Bật/tắt kênh | Euromonitor, Beer in Vietnam 2025, bảng 5; hằng năm |
| 3.2 | Sản lượng tiêu thụ theo kênh (triệu lít) | Cột chồng theo năm | Mua mang về, Uống tại chỗ | Bật/tắt kênh | Euromonitor |

Nhóm hiển thị: Sản xuất (Bia lon, bia chai, bia hơi) · Đầu ra (Uống tại chỗ hay mua mang về).

#### 2.4 Sub-tab "04 Thị trường"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | Dải 3 KPI | KPI | Tổng tiêu thụ bia Việt Nam (nghìn kl, 2024); Sản lượng sản xuất bia cả năm (triệu lít, 2025); Xuất khẩu bia HS 2203 (triệu USD, 2023) | – | Kirin, NSO, UN Comtrade; mới nhất 2025 |
| 4.1 | Người Việt uống bao nhiêu bia mỗi năm? — Tổng tiêu thụ bia Việt Nam (nghìn kl) | Cột theo năm | Gồm cả bia nhập khẩu | Chi tiết dữ liệu | Kirin Holdings, Global Beer Consumption by Country (các năm 2015–2024); hằng năm |
| 4.1 | Thứ hạng tiêu thụ bia của Việt Nam trên thế giới (hạng) | Biểu đồ hạng 2014–2024 | Hạng trên khoảng 170 nước, vùng lãnh thổ (hạng 1 ở trên cùng) | – | Kirin Holdings |
| 4.2 | Mỗi người Việt uống nhiều hay ít so với châu Á? — Tiêu thụ bia bình quân đầu người châu Á 2024 (lít/người) | Cột xếp hạng | Tổng tiêu thụ Kirin ÷ dân số World Bank | – | Kirin Holdings; World Bank (SP.POP.TOTL); kỳ 2024 |
| 4.2 | Tổng tiêu thụ bia một số nước châu Á 2024 (nghìn kl) | Cột | Nhật Bản gồm cả happo-shu, bia không malt | – | Kirin Holdings; kỳ 2024 |
| 4.3 | Sản lượng bia cả năm đã về lại đỉnh 2019 chưa? — Sản lượng sản xuất bia cả năm (triệu lít) | Cột theo năm | NSO, sản xuất không phải tiêu thụ | Chi tiết dữ liệu | NSO qua WiData; kỳ 2013–2025 |
| 4.3 | Sản lượng sản xuất bia so với năm trước (%) | Cột tăng/giảm theo năm | Tính từ số cả năm NSO (2014–2025) | – | NSO qua WiData |
| 4.4 | Bia xuất khẩu lớn đến đâu so với nhập khẩu? — Xuất khẩu và nhập khẩu bia HS 2203 (triệu USD) | Cột nhóm 2 chuỗi | Xuất khẩu, Nhập khẩu 2015–2023 | Bật/tắt chuỗi | UN Comtrade HS 2203 (VN báo cáo) |
| 4.4 | Thị trường xuất khẩu bia lớn nhất 2023 (triệu USD) | Cột | 8 thị trường lớn nhất | – | UN Comtrade; kỳ 2023 |
| 4.4 | Nguồn nhập khẩu bia lớn nhất 2023 (triệu USD) | Cột | 8 nguồn lớn nhất | – | UN Comtrade; kỳ 2023 |

Nhóm hiển thị: Tiêu dùng · So khu vực · Sản xuất · Xuất nhập khẩu.

#### 2.5 Sub-tab "05 Thị phần"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| KPI | 1 KPI | KPI | Xếp hạng thương hiệu · Tiger (% sản lượng, lớn nhất trong nhóm) | – | Euromonitor; mới nhất năm 2025 |
| 5.1 | Hãng bia nào đang giành hoặc mất thị phần? — Thị phần sản lượng từng hãng (% sản lượng toàn thị trường) | Đường 5 chuỗi theo năm | Heineken, Sabeco, Carlsberg, Habeco, Khác | Bật/tắt hãng | Euromonitor qua Shinhan Securities (SAB Update 11/08/2026), tr.9; hằng năm |
| 5.1 | Cơ cấu thị phần năm gần nhất | Donut/cơ cấu | 2024 toàn thị trường: Heineken 42,6%, Sabeco 35,2%, Carlsberg 7,9%, Habeco 6,9%, Khác 7,4% | – | Euromonitor qua Shinhan |
| 5.2 | Ở kênh mua mang về, Sabeco mất vị thế đến đâu? — Thị phần Heineken và Sabeco (% sản lượng) | Cột nhóm 2020 và 2025 + bảng 3 hãng | Heineken 32% → 50%; Sabeco 40% → 29%; Khác 28% → 21% (kênh mang về) | Chọn phạm vi: Toàn thị trường / Mua mang về / Uống tại chỗ | Euromonitor qua Markettimes |
| 5.3 | Thương hiệu nào đang lên, thương hiệu nào đi xuống? — Thay đổi thị phần thương hiệu (điểm %) | Cột lên/xuống | Heineken, Larue, Heineken Silver, Huda, Tiger Crystal, Saigon Lager, Hanoi, 333 Export, Saigon Export, Tiger | Chọn "Từ" năm và "đến" năm (2021–2024) | Euromonitor, Beer in Vietnam 2025, bảng 5 |
| 5.3 | Thị phần theo hãng và thương hiệu (% sản lượng toàn thị trường) | Thanh cơ cấu 5 hãng, bấm để xem thương hiệu | Heineken (Tiger, Heineken, Larue), Sabeco (Saigon Export, 333 Export, Saigon Lager), Carlsberg (Huda), Habeco, Khác | Bấm hãng để mở thương hiệu | Euromonitor |
| 5.3 | Xếp hạng thương hiệu (% sản lượng toàn thị trường) | Cột xếp hạng theo màu hãng | Heineken, Sabeco, Carlsberg, Habeco | – | Euromonitor |

Nhóm hiển thị: Toàn thị trường · Kênh mang về · Thương hiệu.

#### 2.6 Sub-tab "06 Doanh nghiệp"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 6.1 | Biên gộp từng doanh nghiệp đang mở rộng hay thu hẹp? — Biên gộp và biên ròng (% doanh thu thuần) | Đường 4 chuỗi | SAB, BHN, SMB, HAD (Biên gộp, Biên ròng) | Chọn doanh nghiệp, bật/tắt chuỗi | BCTC hợp nhất quý (Stock Analysis), hằng quý; mới nhất Q3/2026 |

(Sub-tab này không có dải KPI.)

#### 2.7 Sub-tab "07 Chính sách"
Không có KPI và bộ chọn Số kỳ. Có 6 mục 7.1–7.6.
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 7.1 | Bản đồ chính sách | 6 thẻ nhóm (01 Thuế; 02 Kiểm soát tiêu thụ; 03 Quảng cáo & bán hàng; 04 Thương mại; 05 Môi trường & bao bì; 06 Chi phí vận hành) | Mỗi thẻ: số chính sách, số đo chính (TTĐB bia 65 → 90%, bia từ 2018 60 → 65%, giảm 2% VAT không áp dụng với bia, mức phạt nồng độ cồn, cấm bán cho người dưới 18 tuổi, quảng cáo 18–21 giờ, thuế MFN 35%, EVFTA, tái chế bao bì nhôm 22%, thủy tinh 15%, giấy carton 20%, lương tối thiểu vùng I) và "Mốc gần nhất/kế tiếp" | (chưa xác định) | Văn bản pháp luật (danh mục 18 văn bản ở 7.6) |
| 7.2 | Thay đổi cơ chế | 6 khối: (a) Thuế TTĐB bia theo năm 2016–2031 (cột bậc thang, đã áp dụng/đã ban hành), kèm điều kiện bia chai đặt cọc vỏ; (b) Nồng độ cồn khi lái xe: mức phạt tối đa ô tô, xe máy 3 mức (NĐ 100/2019 so NĐ 168/2024); (c) Bảng nghĩa vụ quảng cáo, khuyến mại theo độ cồn (bia dưới 5,5 độ, từ 5,5 độ, rượu từ 15 độ); (d) Bảng nghĩa vụ bán bia theo kênh (quán nhà hàng, cửa hàng siêu thị, bán qua mạng, máy bán tự động); (e) Tái chế bao bì bắt buộc theo vật liệu (%); (f) Lương tối thiểu vùng I–IV trước và sau điều chỉnh | Cột, bảng ma trận ●; rê chuột vào ô để xem nội dung và căn cứ | Luật 44/2019/QH14; NĐ 24/2020, 100/2019, 168/2024, 360/2025; Luật 66/2025/QH15; NĐ 110/2026; NĐ lương tối thiểu vùng |
| 7.3 | Phạm vi áp dụng | Ma trận 7 chính sách × 6 phân ngành (Hãng bia toàn quốc, Nhà máy bia vùng, Bia nhập khẩu, Bia hơi thủ công, Tại chỗ, Mang về) | Áp dụng trực tiếp, có điều kiện, không thuộc phạm vi, chưa xác định ("?") | Chọn Doanh nghiệp (Tất cả, BHN, HAD, SAB, SMB) và Phân ngành | Văn bản pháp luật |
| 7.4 | Lộ trình hiệu lực | Dòng thời gian theo quý | Các chính sách theo trạng thái, vạch "Hôm nay" | Lọc trạng thái (Tất cả, Đang hiệu lực, Đã ban hành chưa hiệu lực, Hết hiệu lực, Dự thảo); khoảng 2025–2027 hoặc 2024–2031 | Văn bản pháp luật |
| 7.5 | Dữ liệu theo dõi | 2 chart đường có vạch dọc mốc chính sách + 1 chart lương tối thiểu | Sản lượng bia sản xuất (triệu lít, tháng), CPI đồ uống và thuốc lá (% so cùng kỳ), Lương tối thiểu vùng qua các năm | – | NSO, mới nhất 11/2026; Nghị định 38/2022, 74/2024, 293/2025, 399/2026 |
| 7.6 | Văn bản pháp luật | Danh mục thu gọn | "Danh mục 18 văn bản · bấm để mở" | Bấm để mở | – |

### 3. Luồng dữ liệu
- **NSO (sản lượng bia, IIP, CPI, khách quốc tế):** hằng tháng, qua WiData; các chart 1.1–1.3 và 7.5.
- **Giá thế giới (lúa mạch, gạo, đường thô, nhôm LME):** IMF Primary Commodity Prices qua FRED, hằng tháng; tỷ giá trung tâm NHNN qua WiData; quy về chỉ số bình quân 2019 = 100.
- **UN Comtrade (malt HS 1107, bia HS 2203):** hằng năm, VN khai báo; mới nhất 2023.
- **Euromonitor (thị phần, kênh tiêu thụ) và Kirin (tiêu thụ bia thế giới):** lấy từ báo cáo công bố, nhập vào `data/beer/*.json` (hằng năm, tài liệu); VBA/Đồ uống Việt Nam cho sản xuất theo chủng loại 6T/2026.
- **BCTC hợp nhất quý từng mã (cơ cấu chi phí, cầu nối, biên gộp/ròng):** `scripts/fetch_beer_financials.py` + `build_beer_financials.py` → `data/beer-financials.js`, chạy trong `refresh-data.yml`; dữ liệu qua WiData.
- **Dựng dữ liệu từng nhóm:** `scripts/build_beer_overview.py`/`build_beer_input.py`/`build_beer_demand.py`/`build_beer_market.py` → `data/beer-overview.js`, `beer-input.js`, `beer-demand.js`, `beer-market.js`; chính sách `data/beer-policy.js`.
- **Chỉ tiêu dẫn xuất:** Đơn giá malt = giá trị nhập ÷ khối lượng nhập (HS 1107); Nhôm quy VND = giá USD × tỷ giá; Chi phí trên 100 đồng doanh thu và lãi hoạt động cốt lõi = doanh thu − giá vốn − chi phí bán hàng, quản lý; Cơ cấu giá bán 2026–2031 là minh họa FinSuccess tự tính; Thứ hạng tiêu thụ, lít/người = Kirin ÷ dân số World Bank.

### 4. Ghi chú quan sát
- Khối "Luận điểm chính" ở Triển vọng trống; khối Đánh giá ngành là "MINH HỌA – Chưa chấm điểm". Phần Luận điểm đầu tư (4 thẻ chữ) có nội dung.
- Các chart 1.1 (cơ cấu chi phí trên 100 đồng và cầu nối) hiển thị dòng "Chưa có nguồn thay thế Wi — đang tìm nguồn công khai".
- Dữ liệu nhập khẩu malt, xuất nhập khẩu bia và đơn giá malt chỉ tới 2023 (UN Comtrade); KPI sub-tab 02 ghi năm 2023.
- Số liệu SAB (26 nhà máy, 97% sản lượng trung cấp) là riêng SAB năm 2023, nêu rõ không đại diện toàn ngành; phân loại phân khúc ghi "phân loại sơ bộ, cần kiểm chứng".
- Sub-tab "06 Doanh nghiệp" chỉ có một chart (biên gộp và biên ròng 4 mã: SAB, BHN, SMB, HAD), không có dải KPI; các mã khác của trang (12 mã) chỉ xuất hiện ở Tổng quan (cơ cấu chi phí trên 100 đồng).
- Trong DOM có card "Cơ cấu tiêu thụ bia theo phân khúc của SAB" (năm 2023) nằm trong khối thu gọn "Nội dung khác của bố cục cũ" của Bức tranh ngành, không hiển thị khi duyệt các sub-tab.
- Dải chạy hàng hóa ở đầu trang Bia gồm đường, dầu cọ, khô đậu tương, ngô, SMP, WMP, trùng dải chạy của trang Sữa; trong đó chỉ đường thô ICE (và phần nào ngô) có chart liên quan ở sub-tab Đầu vào.
- Đánh số mục trong Tổng quan ngành không liền mạch (0.1, 01, 1.1 ở Bản đồ; 2.1 ở Triển vọng).
- Sub-tab Chính sách khác các sub-tab còn lại: không KPI, không bộ chọn Số kỳ, có bộ lọc Doanh nghiệp/Phân ngành và dòng thời gian riêng.

---

## D14. Chăn nuôi

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Số mã niêm yết (5 mã) · Vốn hóa ngành (nghìn tỷ đ) · P/E trung vị (kèm mức trung bình 5 năm) · P/B trung vị (kèm mức trung bình 5 năm) · dòng nguồn "WiData" kèm ngày cập nhật.

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Trả lời "heo đi qua những khâu nào trước khi thành lợi nhuận" (sơ đồ chuỗi giá trị kèm bảng phạm vi tham gia của doanh nghiệp niêm yết), "mỗi doanh nghiệp kiếm tiền từ đâu" (mô hình kinh doanh), rồi sang khối đánh giá ngành và ba biến cần theo dõi (giá heo hơi, giá nguyên liệu thức ăn, tổng đàn heo). Tab không có chart theo thời gian.
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | Heo đi qua những khâu nào trước khi thành lợi nhuận? · "Chuỗi giá trị ngành chăn nuôi" | Sơ đồ SVG 3 tầng | 01 Upstream "Đầu vào" (A thức ăn chăn nuôi: ngô, khô đậu tương, phụ gia, nhà máy thức ăn; B con giống: giống ông bà, bố mẹ, heo con; C thú y và an toàn sinh học); 02 Midstream "Chăn nuôi" (công nghiệp, doanh nghiệp so với gia trại, hộ; heo hơi xuất chuồng); 03 Downstream "Chế biến và tiêu thụ" (chuỗi thịt truyền thống, chuỗi thịt công nghiệp, kênh phân phối; thịt heo nhập khẩu). Mã doanh nghiệp gắn ở từng khâu: DBC, BAF, HPA, HAG, MML | Bấm mã DBC, BAF, HPA, HAG, MML; Toàn màn hình; Phóng to, Ghép, Chia sẻ ảnh | FinSuccess tổng hợp từ báo cáo thường niên, BCTC, báo cáo phân tích của doanh nghiệp |
| 0.1 (tiếp) | "Corporate value chain footprint" · Phạm vi tham gia chuỗi của doanh nghiệp niêm yết (kiểm 03/12/2026) | Ma trận | Hàng: DBC Dabaco, BAF BaF, HPA Hòa Phát Agri, HAG HAGL, MML Masan MEATLife; cột: Nguyên liệu, Thức ăn, Con giống, Chăn nuôi, Giết mổ, Chế biến, Phân phối; chú giải Hoạt động trực tiếp / Qua công ty con / Liên kết, thuê ngoài, kênh liên quan / Không tham gia / Chưa xác minh | Không có | `data/livestock/footprint.json` · nhập tay, cập nhật khi doanh nghiệp công bố báo cáo mới |
| 1.1 | Mỗi doanh nghiệp kiếm tiền từ đâu, biến nào quyết định biên? · "Mô hình kiếm tiền của doanh nghiệp chăn nuôi niêm yết" | 3 thẻ chữ | Ba nhóm: "Chuỗi khép kín thức ăn – giống – heo" (DBC), "Chăn nuôi – chế biến thịt", "Chăn nuôi heo và cây ăn trái"; mỗi thẻ có "Doanh thu đến từ" và "Biến quyết định biên" | Không có | BCTC và báo cáo thường niên doanh nghiệp |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Đánh giá ngành · Luận điểm chính | Thẻ chữ + thang Tích cực / Trung lập / Tiêu cực | Nhãn "MINH HỌA", "Chưa chấm điểm", "Trung lập"; nội dung "Chưa có luận điểm cho kỳ này." | Gọn / Đầy đủ | (chưa có nội dung) |
| 1.1 | Ba biến nào sẽ quyết định kết quả các quý tới? (ghi chú "số mới nhất tự lấy từ dữ liệu trên trang") | 3 thẻ chữ có số tự lấy | (1) Giá heo hơi: giá heo hơi toàn quốc (nghìn đ/kg, % so cùng kỳ), thịt heo hơi xuất chuồng lũy kế (nghìn tấn, % so cùng kỳ). (2) Giá nguyên liệu thức ăn: giá khô đậu tương (USD/tấn, % so cùng kỳ), thức ăn gia súc sản xuất (nghìn tấn, % so cùng kỳ, lũy kế). (3) Tổng đàn heo: % so cùng kỳ và cùng tháng năm trước. Mỗi thẻ có "Hàm ý" và "Kiểm tiếp" kèm liên kết về Bức tranh ngành | Liên kết sang sub-tab liên quan | NSO; giá heo hơi tổng hợp; giá nguyên liệu thức ăn nhập khẩu · số cập nhật theo dữ liệu trên trang |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi theo chuỗi sản xuất: đầu vào thức ăn (giá thế giới -> nhập khẩu -> giá nhập so với thế giới -> cung cầu thế giới -> sản lượng thức ăn -> liên hệ với tổng đàn) -> chăn nuôi heo (tổng đàn, xuất chuồng, dịch tả 2025, giá ba miền, chênh lệch, độ rộng theo tỉnh, giá nhiều năm, so với thức ăn, thịt nhập khẩu, gia cầm) -> chính sách theo ba nhóm. Mỗi chart đặt dưới một câu hỏi; có thanh chọn số năm hiển thị chung (3, 5, 8, 10, Tất cả).
**Sub-tab:** 01 Thức ăn chăn nuôi · 02 Chăn nuôi heo · 03 Chính sách

#### 2.1 Sub-tab "01 Thức ăn chăn nuôi"
Ba nhóm: "Ngô, khô đậu tương nhập khẩu" · "Sản lượng thức ăn gia súc" · "Cám cho đàn heo, gia cầm". Nhiều chart có nút chung: Bảng, Tùy chỉnh (bật/tắt từng chuỗi), mục gập "Chi tiết dữ liệu".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | Giá ngô, khô đậu tương, đậu tương, lúa mì thế giới đang đi thế nào? · "Giá ngô, khô đậu tương, đậu tương, lúa mì thế giới" | Line chart 4 đường | USD/tấn, VND/kg hoặc chỉ số; từ 2010 | USD/tấn, VND/kg, Chỉ số 100; Giá, MoM, so cùng kỳ; Không BQ, BQ 12 tháng; 3N, 5N, 10N, Từ 2010; chọn ngô, khô đậu tương, đậu tương, lúa mì (US HRW) | World Bank Pink Sheet · tháng · 2010-01 đến 2026-11 (VND/kg có từ 2023-01) |
| 1.2 | Nhập khẩu nguyên liệu thức ăn tăng về lượng hay về tiền? · "Nhập khẩu ngô, đậu tương, lúa mì" | Cột chồng 3 chuỗi | Nghìn tấn hoặc triệu USD, theo tháng | Khối lượng / Kim ngạch / so cùng kỳ lượng / Lũy kế cùng kỳ / 12T trượt; 3N, Từ 2019; chọn ngô, đậu tương, lúa mì | Cục Hải quan · tháng · từ 2019-01, kỳ mới nhất T11/2026 |
| 1.3 | Nguyên liệu nhập về Việt Nam giá bao nhiêu, so với giá thế giới? · hai chart: "Đơn giá nhập khẩu ngô, đậu tương, lúa mì" và "Giá thế giới và đơn giá nhập về Việt Nam" | 2 line chart | Đơn giá nhập = trị giá ÷ lượng (USD/tấn hoặc VND/kg); chart sau so Pink Sheet với đơn giá Hải quan, USD/tấn hoặc chỉ số | USD/tấn / VND/kg; 3N, 5N, Từ 2019; chọn mặt hàng; Chỉ số 100; bật/tắt "Giá thế giới", "Đơn giá nhập về Việt Nam" | World Bank Pink Sheet; Cục Hải quan; tỷ giá NHNN · tháng |
| 1.4 | Cung cầu ngô, lúa mì, đậu tương thế giới đang dư hay thiếu? · "Cân đối cung cầu thế giới và các nước chính" | Cột + line | Nghìn tấn, theo niên vụ; sản xuất, tiêu thụ trong nước, tồn kho cuối kỳ, tồn kho/tiêu thụ | Ngô / Lúa mì / Đậu tương / Khô đậu tương; Thế giới / Mỹ / Brazil / Argentina / Trung Quốc / Việt Nam; Sản xuất & tiêu thụ / Tồn kho cuối kỳ / Tồn kho/tiêu thụ; Không gồm dự báo / Gồm dự báo USDA | USDA FAS PSD Online · niên vụ 2010 đến 2025 ước tính; niên vụ mới nhất là dự báo; bản T11/2026 |
| 1.5 | Sản lượng thức ăn chăn nuôi đang tăng hay giảm? · "Sản lượng thức ăn gia súc" | Cột | Nghìn tấn, theo tháng, toàn ngành | Sản lượng tháng / so cùng kỳ / Mùa vụ / Lũy kế / 12T trượt | Cục Thống kê (NSO) · tháng · kỳ mới nhất T11/2026 (số tháng gần nhất có thể sửa) |
| 1.6 | Cầu thức ăn đi theo tổng đàn heo thế nào? · "Sản lượng thức ăn và tổng đàn heo so cùng kỳ" | Line chart 2 đường | % so cùng kỳ, theo tháng; tổng đàn heo có từ T1/2025, tháng NSO không công bố để trống; chưa có chuỗi tổng đàn gia cầm theo tháng | Bật/tắt "Sản lượng thức ăn gia súc", "Tổng đàn heo cuối tháng" | Cục Thống kê (NSO) · tháng · T11/2026 |

#### 2.2 Sub-tab "02 Chăn nuôi heo"
Hai nhóm: "Tổng đàn và heo xuất chuồng" · "Giá heo hơi, thịt nhập khẩu cạnh tranh".
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 2.1 | Tổng đàn heo cuối kỳ tăng bao nhiêu so với cùng kỳ? · "Tổng đàn heo cuối kỳ so cùng kỳ" | Line chart | % so cùng kỳ | Bảng, Tùy chỉnh | Cục Thống kê · WiData · tháng |
| 2.2 | Sản lượng heo hơi xuất chuồng tăng hay giảm? · "Sản lượng thịt heo hơi xuất chuồng" | Cột | Sản lượng thịt heo hơi xuất chuồng theo kỳ | Bảng, Tùy chỉnh | Cục Thống kê (NSO) |
| 2.3 | Đợt dịch tả heo châu Phi 2025 đã đi vào tổng đàn và giá heo ra sao? · "Đợt dịch tả heo châu Phi 2025 đi vào tổng đàn và giá heo" | Cột + line | % so cùng kỳ, theo tháng | Tổng đàn heo, % so cùng kỳ / Giá heo hơi, % so cùng kỳ | Cục Thống kê · WiData · tháng |
| 2.4 | Giá heo hơi ba miền đang ở đâu? · "Giá heo hơi ba miền đang hồi hay giảm?" | Line chart 3 đường | Nghìn đ/kg tại chuồng; bình quân 7 ngày hoặc giá ngày | Bình quân 7 ngày / Giá ngày; Miền Bắc / Miền Trung / Miền Nam | Báo Hà Tĩnh – Giá lợn hôm nay · ngày (giữ chuỗi ngày gần nhất, khoảng 38 ngày) |
| 2.4 (tiếp) | "Các nguồn báo giá cùng ngày" (mục gập "Kiểm tra dữ liệu: các nguồn báo giá cùng ngày (đối chiếu, không ghép vào chuỗi chính)") | Cột ngang | Nghìn đ/kg; nguồn chính và nguồn đối chiếu | Không có | Báo Hà Tĩnh; Tạp chí Chăn nuôi Việt Nam; VietnamBiz |
| 2.5 | Miền nào đang đắt hơn, chênh lệch nới hay thu hẹp? · "Chênh lệch giá heo hơi giữa các miền" | Line chart 3 đường | Nghìn đ/kg, theo ngày: Bắc − Nam, Trung − Nam, Bắc − Trung | Giá ngày / BQ 7 ngày | Báo Hà Tĩnh · ngày |
| 2.6 | Giá hồi ở diện rộng hay chỉ một số tỉnh? · "Bao nhiêu tỉnh có giá cao hơn 7 ngày trước?" và "Giá heo theo tỉnh: tăng ở diện rộng hay cục bộ?" | Cột chồng 100% + bảng nhiệt tỉnh x tuần | Tỷ lệ tỉnh Tăng / Đi ngang / Giảm so với 7 ngày trước (trên số tỉnh có giá cả hai ngày); bảng giá theo tỉnh nhóm theo MIỀN BẮC (Hà Nội, Hưng Yên, Thái Nguyên, Tuyên Quang), MIỀN TRUNG (Đà Nẵng, Hà Tĩnh, Khánh Hòa, Nghệ An, Thanh Hóa), MIỀN NAM (An Giang, Cần Thơ, Đồng Nai, TP. Hồ Chí Minh) theo 7 tuần | Bảng, Tùy chỉnh; bảng tỉnh: Theo tuần / Theo ngày | Báo Hà Tĩnh · ngày |
| 2.7 | Giá hiện tại đứng đâu trong nhiều năm và so với mùa vụ? · "Giá heo hơi toàn quốc nhiều năm và mùa vụ" | Line chart | Nghìn đ/kg, bình quân tháng; mùa vụ: phân vị 25%, 50%, 75% từng tháng của các năm đủ 12 tháng 2018–2025 | Nhiều năm / Mùa vụ; bật/tắt "Giá heo hơi bình quân tháng", "Bình quân 12 tháng" | WiData · tháng · T1/2018 đến T12/2026 (tháng chưa hết, là bình quân các phiên đã có) |
| 2.8 | Giá heo đi cùng hay ngược giá nguyên liệu thức ăn? · "Giá heo hơi so với giá nguyên liệu thức ăn nhập khẩu" | Line chart 3 đường | Chỉ số T1/2023 = 100 hoặc % so cùng kỳ; heo hơi, ngô nhập khẩu, đậu tương nhập khẩu (VND/kg quy theo tỷ giá trung tâm) | Chỉ số T1/2023 = 100 / % so cùng kỳ; bật/tắt từng chuỗi | WiData; Cục Hải quan; tỷ giá trung tâm NHNN · tháng · T12/2026 |
| 2.9 | Thịt heo nhập khẩu cạnh tranh bao nhiêu, giá bao nhiêu, từ đâu? · ba chart: "Thịt heo nhập khẩu (HS 0203) lũy kế từ đầu năm", "Đơn giá thịt heo nhập khẩu hàm ý", "Thịt heo nhập khẩu theo xuất xứ" | Cột; cột + line; cột ngang | Lượng nhập (nghìn tấn, 2026 so với 2025 cùng số tháng); đơn giá = trị giá ÷ lượng (USD/tấn); % lượng nhập khẩu theo xuất xứ | Nút năm 2025 / 2026; Bảng, Tùy chỉnh | Bộ Công Thương – Bản tin thị trường NLTS (PDF, lũy kế) · kỳ mới nhất 8T/2026 (bản tin 30/09/2026) |
| 2.10 | Cung protein thay thế (gia cầm) đi thế nào? · "Sản lượng thịt gia cầm hơi xuất chuồng" | Cột | Chỉ báo cung protein thay thế theo kỳ NSO công bố (không đo sức mua) | Bảng, Tùy chỉnh | Cục Thống kê (NSO) · quý · Q3/2026 |

#### 2.3 Sub-tab "03 Chính sách"
Dòng nhãn "Dữ liệu mới nhất: 02/12/2026". Ba nhãn con: 1. Thức ăn & đầu vào · 2. Trang trại & dịch bệnh · 3. Thịt & thương mại. Mỗi module có mục gập "Giải thích & căn cứ" và dải gắn doanh nghiệp bị ảnh hưởng (DBC, BAF, HPA, HAG, MML tùy module).
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | Bỏ thuế nhập khẩu ngô, khô đậu tương giúp nhà máy cám tiết kiệm bao nhiêu? · "Thuế nhập khẩu MFN trước và sau NĐ 73/2025" và "Ngô nhập khẩu năm 2025 theo nước xuất xứ" | Cột trước/sau; cột tỷ trọng theo nước | Thuế MFN ngô hạt và khô dầu đậu tương từ 31/3/2025; ngô nhập 2025 theo nước (Argentina, Brazil, khác) | Giải thích & căn cứ | Chính phủ (NĐ 73/2025/NĐ-CP); Cục Hải quan |
| 1.2 | Thức ăn chăn nuôi không chịu thuế GTGT: vì sao giá cám nội lại đắt thêm 3–5%? · "Thuế GTGT ở khâu thức ăn chăn nuôi qua ba giai đoạn luật" | Mốc thời gian theo luật | Theo ngày áp dụng; rê chuột xem nội dung; nhãn "Đang kiến nghị sửa" | Rê chuột | Quốc hội (Luật 48/2024, Luật 149/2025); Hiệp hội Gia cầm Việt Nam |
| 2.2 | Heo phải tiêu hủy vì dịch được nhà nước hỗ trợ bao nhiêu mỗi kg? · "Mức hỗ trợ heo buộc tiêu hủy do dịch qua các văn bản" | Cột theo văn bản + dải giá heo hơi | đ/kg heo hơi theo NĐ 02/2017, QĐ 793/2019, NĐ 116/2025; dải xám là giá heo hơi một ngày | Giải thích & căn cứ | Chính phủ (NĐ 02/2017, NĐ 116/2025); Thủ tướng (QĐ 793/2019); Báo Lào Cai |
| 3.1 | Thịt heo đông lạnh nhập khẩu chịu thuế bao nhiêu theo từng hiệp định? · "Thuế nhập khẩu thịt heo đông lạnh theo năm" | Cột theo năm 2022–2027 | % (HS 0203.29): MFN, EVFTA/UKVFTA, CPTPP, VN–EAEU; nhãn "Sắp hiệu lực: EU, Anh 0% từ 2027" | Giải thích & căn cứ | Chính phủ (NĐ 115/2022, NĐ 116/2022); Biểu thuế xuất nhập khẩu |
| 3.2 | Thịt heo nhập khẩu đến từ đâu, và thuế có chặn được không? · "Cơ cấu lượng thịt heo nhập khẩu theo xuất xứ" | Cột chồng 2 cột (năm 2025, 8T/2026) | % lượng HS 0203, màu theo mức thuế 2026 | Giải thích & căn cứ | Bộ Công Thương (bản tin thị trường NLTS); Cục Hải quan |
| 3.3 | TP.HCM gom lò giết mổ: thịt heo dồn về đâu? | Thẻ chữ + số liệu | QĐ 3308/QĐ-UBND (4/6/2026): số cơ sở giết mổ giảm từ 86 xuống 57 giai đoạn 2028–2030, theo quy mô (nội dung chi tiết chưa trích hết) | Giải thích & căn cứ | (chưa xác định) |

### 3. Luồng dữ liệu
- Nguồn chính: World Bank Pink Sheet (giá hàng hóa), Cục Hải quan (nhập khẩu ngô, đậu tương, lúa mì), USDA FAS PSD (cung cầu), Cục Thống kê/NSO (thức ăn, tổng đàn, xuất chuồng, gia cầm), WiData qua WiMCP (heo hơi bình quân tháng), Báo Hà Tĩnh "Giá lợn hôm nay" (giá ba miền, theo tỉnh, hằng ngày), Bộ Công Thương (thịt heo nhập khẩu HS 0203), NHNN (tỷ giá trung tâm), văn bản Chính phủ cho tab Chính sách.
- Tần suất theo `updates/registry.json`: giá heo ba miền hằng ngày 07:30 (giữ chuỗi ngày gần nhất); Pink Sheet đầu tháng (ngày 3 đến 6); nhập khẩu và thức ăn hằng tháng (ngày 3, 15); NSO ngày 6 đến 7; Bộ Công Thương cuối tháng; chính sách theo dõi hằng tuần và theo văn bản; phạm vi doanh nghiệp trong chuỗi là nhập tay (`status: manual`). Phần công khai chạy bằng script trong workflow `refresh-data.yml`.
- File dữ liệu chính: `data/livestock-public-data.js`/`.json` (script `scripts/build_livestock_public.py`, `fetch_customs.py`, `fetch_pinksheet.py`, `fetch_usda_psd_feed.py`), `data/raw/public/hog-prices.json`, `data/livestock-policy.js` (nguồn `data/livestock/policy.json`, `scripts/build_livestock_policy.py`), `data/livestock/footprint.json`, `data/livestock/observations.json`, `data/sector-assessment/livestock.json`. Tài liệu bố cục: `Chan-nuoi/BO-CUC-BUC-TRANH-NGANH.md`.
- Chỉ tiêu dẫn xuất: đơn giá nhập = trị giá ÷ lượng cùng tháng; lũy kế, 12 tháng trượt, bình quân chỉ tính khi đủ tháng (kỳ thiếu để trống, không điền 0, không nội suy); phân vị mùa vụ theo cách R-7 trên các năm đủ 12 tháng 2018–2025; chênh lệch miền = hiệu giá hai miền; độ rộng = tỷ lệ tỉnh tăng / đi ngang / giảm so với 7 ngày trước; chỉ số T1/2023 = 100; chuỗi giá ngày (Báo Hà Tĩnh) không nối với chuỗi tháng (WiData).

### 4. Ghi chú quan sát
- Khối "Đánh giá ngành · Luận điểm chính" hiển thị "Chưa có luận điểm cho kỳ này", nhãn "MINH HỌA", "Chưa chấm điểm".
- Tab "Tổng quan ngành" không có chart theo thời gian; bản đồ ngành chỉ nêu mã doanh nghiệp, một số ô trong ma trận phạm vi chuỗi ở trạng thái "Chưa xác minh".
- Sub-tab 03 Chính sách có 6 module (1.1, 1.2, 2.2, 3.1, 3.2, 3.3); số mục bắt đầu từ 2.2 ở nhóm "Trang trại & dịch bệnh" (mục 2.1 đã chuyển ra khỏi tab, số heo tiêu hủy do ASF nay nằm ở dòng ghi chú trong chart ASF 2025, theo tài liệu bố cục).
- Một số mục không có thông tin trong bố cục hiện tại (theo tài liệu bố cục, "backlog"): nhập nguyên liệu theo nước, giá cám thành phẩm, giá heo giống, đàn nái, MA30 giá ba miền, CPI thịt heo.
- Kho giá ngày ba miền chỉ dài khoảng 38 ngày; chuỗi tháng (WiData) và chuỗi ngày (Báo Hà Tĩnh) là hai nguồn khác nhau, không nối với nhau.
- Chart "Thịt heo nhập khẩu" kỳ mới nhất là 8T/2026, cũ hơn các chart khác (T11/2026, T12/2026).
- Nội dung gần trùng giữa hai tab: ba biến ở Triển vọng 1.1 lặp lại số của Bức tranh ngành 1.5, 2.1, 2.4, 2.7.

---

## D15. Dược & y tế

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Thẻ tiêu đề "Dược & y tế": Số mã niêm yết (7 mã) · Vốn hóa ngành (nghìn tỷ đồng) · P/E trung vị (kèm mức bình quân 5 năm) · P/B trung vị (kèm mức bình quân 5 năm), nguồn WiData, ngày 09/12/2026. Băng chạy (ticker): P/E Dược phẩm · Nhập khẩu thuốc · Nhập khẩu nguyên liệu dược · CPI Y tế · USD/VND · P/E từng mã DHG, IMP, DBD, TRA, DMC, DVN (5 chỉ tiêu đầu kèm % thay đổi).

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Trả lời "ngành dược vận hành thế nào và đang ở đâu trong chu kỳ". Đi từ sơ đồ chuỗi giá trị và hệ sinh thái (nguyên liệu → sản xuất → nhập khẩu/phân phối → kênh tiêu thụ → người dùng, kèm lớp quản lý), sang điều kiện tiếp cận thị trường của nhà sản xuất (tiêu chuẩn GMP → đăng ký lưu hành → nhóm thầu → doanh thu), rồi tới sub-tab Triển vọng (vị trí chu kỳ, ba luận điểm, lịch 12 tháng).
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 01 | Chuỗi giá trị và hệ sinh thái ngành Dược | Sơ đồ 5 cột | 1 Nguyên liệu (tân dược: API, tá dược; đông dược: dược liệu trong nước/nhập khẩu; bao bì, phụ liệu) · 2 Sản xuất dược phẩm (tân dược: generic, kháng sinh, chuyên khoa, ung thư; đông dược; gắn mã DHG, IMP, DBD, DMC, DVN–CPC1, TRA và chuẩn WHO/EU/Japan-GMP, GACP-WHO) · 3 Nhập khẩu và phân phối (nhà sản xuất nước ngoài, thuốc thành phẩm nhập khẩu, xuất khẩu; nhà nhập khẩu, phân phối DVN, DKSH, Zuellig Pharma; kho vận GDP/GSP, chuỗi lạnh) · 4 Kênh tiêu thụ (Kênh bệnh viện – ETC: bệnh viện công/tư, đấu thầu, TNH; Kênh nhà thuốc – OTC: chuỗi hiện đại FRT–Long Châu, MWG–An Khang, Pharmacity, nhà thuốc độc lập) · 5 Người sử dụng, chi trả (BHYT, bảo hiểm thương mại, tự chi trả). Dải dưới: Hệ thống quản lý và tiêu chuẩn (đăng ký lưu hành, GMP, GDP, GSP, GPP, đấu thầu, BHYT) | Nút lọc dòng: Thuốc sản xuất nội địa · Thuốc thành phẩm nhập khẩu · Xuất khẩu · Phân phối trực tiếp · Lớp quản lý và tiêu chuẩn; nút "i" ở một số khối | FinSuccess tổng hợp từ BCTN, thông cáo doanh nghiệp, Cục Quản lý Dược; VDSC · nhập tay, tĩnh |
| 02 | Tiêu chuẩn sản xuất và khả năng tiếp cận thị trường | Sơ đồ 5 bước + thẻ chữ | Bước 1 Tiêu chuẩn nhà máy (WHO-GMP, EU-GMP gắn DHG/IMP/DMC, Japan-GMP gắn DHG) → 2 Năng lực sản xuất thuốc (số dây chuyền: IMP 12 dây chuyền EU-GMP; DHG 5/6 dây chuyền Non-Betalactam EU-GMP/Japan-GMP) → 3 Đăng ký lưu hành (Cục Quản lý Dược cấp số cho từng thuốc) → 4 Tiếp cận thị trường (danh mục đủ điều kiện nhóm thầu 1–5 theo TT 40/2025/TT-BYT) → 5 Doanh thu (IMP doanh thu ETC 2025; DBD doanh thu kênh bệnh viện 2025) | Nút "Xem danh sách" | BCTN doanh nghiệp; Cục Quản lý Dược; FinSuccess tổng hợp · số năm 2025 |
| 02-a | Giá trị trúng thầu của doanh nghiệp theo quý | Cột (nhiều mã) | Giá trị trúng thầu thuốc theo quý của DBD, DHG, DMC, DVN (gồm CPC1, Codupha), IMP, TRA | Bảng · Tùy chỉnh · bật/tắt từng mã | Cục Quản lý Dược; FinSuccess tổng hợp · theo quý, toàn bộ kết quả đã công bố (Q4/2025 tính từ 30/10; Q4/2026 đến 02/10) |
| 02-b | Thuốc trong nước và nhập khẩu theo nhóm thầu | Cột | Giá trị trúng thầu thuốc trong nước so với nhập khẩu theo nhóm kỹ thuật | Bảng · Tùy chỉnh · bật/tắt chuỗi | Cục Quản lý Dược; FinSuccess tổng hợp · cộng các quý trong mẫu |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Thẻ "Vị trí trong chu kỳ" | KPI | Dân số từ 65 tuổi trở lên, % tổng dân số, 2025, kèm thay đổi điểm % | – | World Bank qua FRED · năm |
| – | Đánh giá ngành | Thẻ đánh giá | Nhãn "MINH HỌA", "Chưa chấm điểm", "Trung lập"; ô Luận điểm chính ghi "Chưa có luận điểm cho kỳ này"; thang Tích cực – Trung lập – Tiêu cực | Nút Gọn / Đầy đủ | (chưa xác định) |
| – | Phân tích AI ngày 12/10/2026 | Thẻ chữ + chart | Ba luận điểm kèm số then chốt: (1) Cầu phòng thủ, tăng đều (tiền thuốc bình quân USD/người; chi KCB BHYT 2025 ước và % tăng) · (2) Lợi nhuận sản xuất phục hồi, Long Châu dẫn đầu (lãi 6T/2026 của DHG, DVN) · (3) Khung pháp lý mới đã vào guồng (Luật Dược sửa đổi hiệu lực 1/7/2025; TT 40/2025 hiệu lực 25/10/2025). Mỗi luận điểm có nút "Diễn giải" | Phóng to · Ghép · Chia sẻ ảnh · "Diễn giải" | Phân tích AI ngày 12/10/2026 (nhập tay) |
| – | Vị trí trong chu kỳ (% tổng dân số) / Dân số từ 65 tuổi trở lên | Chart theo năm | Tỷ trọng dân số từ 65 tuổi trở lên | ⓘ, Bảng, Tùy chỉnh | World Bank qua FRED · năm |
| – | Khối "TÁC ĐỘNG / KÊNH" | Thẻ chữ | Tác động: giá trúng thầu, kênh ETC, chi phí đăng ký thuốc; kênh: Luật Dược, thông tư đấu thầu, BHYT | – | (chưa xác định) |
| – | Lịch 12 tháng | Bảng | Cột: Mốc · Sự kiện · Ai chịu / cần xem gì. Gồm: lương cơ sở 1/7/2026; TT 32/2026 đăng ký lưu hành 1/10/2026; mời thầu tập trung quốc gia 2026–2028 (T10/2026); kết quả thầu tập trung (T12/2026, chưa xác nhận); Cục QLD công bố kết quả trúng thầu hằng tuần; BCTC quý IV/2026, I và II/2027; BHXH công bố chi KCB BHYT năm 2026 (quý I/2027, chưa xác nhận) | – | Văn bản, báo Đấu thầu, lịch công bố BCTC · nhập tay |
| – | ⓘ Lưu ý dữ liệu | Ghi chú | Lưu ý phạm vi dữ liệu | Mở/đóng | – |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Chia ngành theo phân khúc, mỗi sub-tab có dải KPI riêng. Từ bức tranh chung (quy mô, nền cầu, sản xuất, nhập khẩu) đi xuống sản xuất dược (nguyên liệu → sản xuất → lợi nhuận), kênh bệnh viện và đấu thầu, nhà thuốc và dịch vụ y tế, người trả tiền (BHYT) và kết thúc bằng chính sách.
**Sub-tab:** 01 Toàn ngành · 02 Sản xuất dược · 03 Kênh bệnh viện & đấu thầu · 04 Nhà thuốc & dịch vụ y tế · 05 An sinh xã hội · 06 Chính sách

#### 2.1 Sub-tab "01 Toàn ngành"
KPI (6): Quy mô thị trường dược (tỷ USD, 2025, IMARC ước tính) · Chi tiêu thuốc bình quân (USD/người/năm) · Tăng trưởng IIP sản xuất dược (T11/2026, kèm lũy kế) · Nhập khẩu dược phẩm (triệu USD, T11/26) · Nhập khẩu nguyên phụ liệu dược (triệu USD) · Tỷ lệ bao phủ BHYT.

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| mục | Quy mô và cấu trúc thị trường | (tiêu đề mục) | | | |
| 1 | Cơ cấu thị trường dược theo kênh | Bánh/vòng | Bệnh viện (ETC) 40% · Nhà thuốc (OTC) 60%, kèm giá trị tỷ USD, năm 2023 | ⓘ Phạm vi và phương pháp | VDSC, báo cáo ngành dược · 2023 |
| 2 | Quy mô thị trường dược Việt Nam | Cột theo năm | Giá trị thị trường theo ba nguồn: báo chí tổng hợp (dẫn Bộ Y tế, thực tế/ước tính), VDSC (2023), IMARC (2025, ước tính), cùng dự báo (báo chí) | Phóng to · Ghép · Chia sẻ ảnh · Bảng · Tùy chỉnh · bật/tắt chuỗi | PLO/Tuổi Trẻ · VDSC · IMARC qua Stockbiz · năm |
| mục | Nền cầu dài hạn | | | | |
| 3 | Dân số từ 65 tuổi trở lên | Cột/đường | Triệu người; % dân số | Nút Triệu người / % dân số | World Bank, 2025 là năm cuối · năm |
| 4 | Chi tiêu y tế | Đường/cột | Tổng chi tiêu y tế USD/người; USD PPP/người; % GDP; tự chi trả (OOP) | Nút: USD/người · Tổng chi tiêu y tế · USD PPP/người · % GDP · Tự chi trả (OOP) | WHO GHED qua World Bank · năm |
| mục | Sản xuất trong nước | | | | |
| 5 | IIP sản xuất thuốc, hóa dược và dược liệu | Cột/đường theo tháng | Tăng trưởng so cùng tháng; lũy kế từ đầu năm | Tăng trưởng so cùng tháng · Lũy kế từ đầu năm; Phóng to · Ghép · Chia sẻ ảnh | Cục Thống kê · tháng |
| mục | Nhập khẩu dược phẩm và nguyên liệu | | | | |
| 6 | Nhập khẩu dược phẩm thành phẩm | Cột theo kỳ | Giá trị nhập khẩu và % so cùng kỳ | Tháng · Quý · Năm · Lũy kế YTD; Giá trị · So cùng kỳ (%) | Cục Hải quan · tháng |
| 7 | Nhập khẩu nguyên phụ liệu dược phẩm | Cột theo kỳ | Như trên | Như trên | Cục Hải quan · tháng |
| 8 | Cơ cấu nhập khẩu theo quốc gia | Bảng | Cột: Quốc gia · Triệu USD · Tỷ trọng · So cùng kỳ; hàng Pháp, Đức, Ấn Độ, Ý, Mỹ, Hàn Quốc, Thụy Sĩ, Tây Ban Nha, Áo, Thụy Điển, Khác, Tổng | Nhóm hàng: Dược phẩm thành phẩm (HS 3004) · Hoạt chất dược (HS 2936, 2937, 2939, 2941); chọn năm (2023 về 2012) | UN Comtrade · năm |
| 9 | Dịch chuyển cơ cấu nguồn nhập khẩu | Cột chồng theo năm | Kim ngạch hoặc cơ cấu 100% theo nước (Pháp, Ấn Độ, Đức, Hàn Quốc, Ý, Thụy Sĩ, Khác) | Nhóm hàng HS như trên · Kim ngạch / Cơ cấu 100% · Bảng · Tùy chỉnh | UN Comtrade · năm |
| 10 | Xuất nhập khẩu thuốc thành phẩm (HS 3004) | Cột/đường | Nhập khẩu · Xuất khẩu · Cán cân (xuất − nhập) | Phóng to · Ghép · Chia sẻ ảnh · bật/tắt chuỗi | UN Comtrade · năm |
| mục | Động lượng ngành | | | | |
| 11 | Động lượng ngành: tăng trưởng so cùng kỳ theo tháng | Bảng nhiệt | Hàng: IIP sản xuất thuốc, hóa dược, dược liệu · Nhập khẩu dược phẩm thành phẩm · Nhập khẩu nguyên phụ liệu dược · CPI thuốc và dịch vụ y tế; cột là tháng từ T12/24 đến T11/26; ô ghi % so cùng tháng năm trước; màu Tăng/Giảm/Chưa có số | – | Cục Thống kê · Cục Hải quan · tháng |

#### 2.2 Sub-tab "02 Sản xuất dược"
Dải luồng "Nguyên liệu → Sản xuất → Lợi nhuận". KPI (4): Nhập khẩu nguyên phụ liệu dược (T10/2026) · IIP sản xuất thuốc (T11/2026, lũy kế 11 tháng) · Doanh thu thuần nhóm sản xuất dược (Q3/2026, mẫu 6/6 doanh nghiệp) · Biên gộp gia quyền.

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 2.1 | Nguyên liệu đầu vào: Kim ngạch nhập khẩu nguyên phụ liệu dược | Chart theo kỳ | Giá trị nhập khẩu nguyên phụ liệu | (chưa xác định) | Hải quan · tháng (chưa xác định chi tiết) |
| 2.1 | Cơ cấu nhập khẩu nguyên phụ liệu dược theo nước | Chart cơ cấu | Cơ cấu theo nước xuất xứ | (chưa xác định) | (chưa xác định) |
| 2.2 | Sản xuất trong nước và thuốc nhập khẩu: IIP sản xuất thuốc, hóa dược và dược liệu | Chart theo tháng | Tăng trưởng IIP | (chưa xác định) | Cục Thống kê · tháng |
| 2.2 | Nhập khẩu dược phẩm thành phẩm | Chart theo tháng | Giá trị nhập khẩu thuốc thành phẩm | (chưa xác định) | Hải quan · tháng |
| 2.3 | Kết quả kinh doanh và hiệu quả sử dụng vốn: thanh chọn chung | Bộ lọc cho 7 chart bên dưới | – | Doanh nghiệp (DHG, IMP, DBD, TRA, DMC, DVN) · Cách xem (Tổng mẫu / So sánh / Từng doanh nghiệp) · Chu kỳ (Quý / TTM / Năm) | – |
| 2.3 | Doanh thu thuần | Cột | Tỷ đồng, BCTC hợp nhất | Giá trị · So cùng kỳ (%) · Bảng · Tùy chỉnh | BCTC hợp nhất (WiData) · quý · mới nhất Q3/2026, 6/6 doanh nghiệp |
| 2.3 | Lợi nhuận gộp và biên gộp | Cột + đường | Biên gộp = lợi nhuận gộp ÷ doanh thu thuần; biên tổng hợp = tổng LN gộp ÷ tổng doanh thu cùng tập | Biên gộp (%) · Lợi nhuận gộp · Thay đổi biên so cùng kỳ (điểm %) | Như trên |
| 2.3 | Cầu nối lợi nhuận gộp: ảnh hưởng doanh thu và ảnh hưởng biên | Thác (waterfall) | Lợi nhuận gộp kỳ trước → kỳ nay, tách ảnh hưởng doanh thu và biên | Chọn doanh nghiệp (Tổng mẫu hoặc từng mã); chọn kỳ (Q3/2026 về Q1/2020); Cùng kỳ năm trước / Quý liền trước; Xem bảng dữ liệu; Phóng to · Ghép · Chia sẻ ảnh | Như trên |
| 2.3 | Chi phí bán hàng, quản lý trên doanh thu và biên hoạt động | Đường/cột | % doanh thu thuần; biên hoạt động = (LN gộp − CP bán hàng − CP quản lý) ÷ doanh thu | Cả ba · Bán hàng · Quản lý · Biên hoạt động | Như trên |
| 2.3 | Vốn lưu động: số ngày tồn kho, thu tiền, trả tiền | Đường | CCC = DIO + DSO − DPO (ngày; DPO lấy giá vốn) | Chu kỳ tiền mặt (CCC) · Tồn kho (DIO) · Thu tiền (DSO) · Trả tiền (DPO) | BCTC (WiData) · TTM |
| 2.3 | Hiệu quả sử dụng vốn đầu tư (ROIC) | Cột/đường | ROIC = lợi nhuận hoạt động sau thuế ÷ vốn đầu tư bình quân (thuế theo thuế suất thực tế 0–30%) | Bảng · Tùy chỉnh | BCTC (WiData) · TTM |
| 2.3 | Dòng tiền hoạt động và dòng tiền tự do | Cột | Tự do = dòng tiền hoạt động − chi mua sắm TSCĐ; mẫu 5/6 doanh nghiệp ở kỳ mới nhất | Cả hai · Dòng tiền hoạt động · Dòng tiền tự do | BCTC (WiData) · TTM |

#### 2.3 Sub-tab "03 Kênh bệnh viện & đấu thầu"
KPI (6, Q3/2026, nguồn Cục QLD): Giá trị trúng thầu thuốc (tỷ đồng) · Giá trị thuốc sản xuất trong nước · Tỷ trọng thuốc trong nước · Tỷ trọng nhóm generic 1 và 2 · Cơ sở mua sắm có dữ liệu · Mặt hàng trúng thầu.

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| mục | Quy mô và cơ cấu trúng thầu | | | | |
| 1 | Giá trị trúng thầu theo kỳ | Cột | Tổng giá trị trúng thầu thuốc | Tháng · Quý · Năm; ⓘ | Cục Quản lý Dược, công bố kết quả trúng thầu thuốc · theo đợt Cục công bố (lịch trên trang ghi "hằng tuần") |
| 2 | Tăng trưởng giá trị trúng thầu so cùng kỳ | Cột/đường | % so cùng kỳ | Tháng | Như trên |
| 3 | Thuốc sản xuất trong nước và nhập khẩu | Cột/cột chồng | Giá trị hoặc cơ cấu 100% | Tháng · Quý · Năm; Giá trị · Cơ cấu 100%; bật/tắt Sản xuất trong nước / Nhập khẩu | Như trên |
| 4 | Cơ cấu theo nhóm kỹ thuật 1–5 | Cột chồng | Giá trị theo nhóm 1–5 (TT 40/2025) | Tháng · Quý · Năm; Tuyệt đối · Cơ cấu 100%; bật/tắt từng nhóm | Như trên |
| 5 | Tỷ trọng thuốc trong nước ở nhóm 1 và nhóm 2 | Đường | % thuốc trong nước ở nhóm 1, nhóm 2 | Tháng · Quý · Năm; Phóng to · Ghép · Chia sẻ ảnh | Như trên |
| mục | Company Tender Explorer | | | | |
| 6 | Company Tender Explorer: kết quả trúng thầu theo doanh nghiệp | Khối tương tác (cột ngang Top 10 hoạt chất, Top 10 sản phẩm, Top 10 cơ sở mua sắm) | Giá trị trúng thầu của doanh nghiệp được chọn; tỷ trọng top; tách thuốc trong nước/nhập khẩu và theo nhóm 1–5 | Theo nhà sản xuất / Theo nhà thầu cung ứng; Tháng · Quý · Năm; Toàn bộ dữ liệu / Từ đầu năm 2026 / từng quý Q3/2025–Q3/2026; chọn doanh nghiệp (Tất cả, IMP, DBD, DHG, DMC, TRA, DP3, DVN, Khác, ô chọn doanh nghiệp chưa niêm yết); chọn nhóm 1–5 | Như trên |
| mục | Ma trận cạnh tranh | | | | |
| 7 | Ma trận cạnh tranh: doanh nghiệp × nhóm kỹ thuật | Bảng nhiệt | Hàng: 7 mã niêm yết, một số doanh nghiệp chưa niêm yết lớn, "Doanh nghiệp khác"; cột Nhóm 1–5; ô là tỷ đồng | Theo nhà sản xuất/nhà thầu cung ứng; Tỷ đồng · Cơ cấu của doanh nghiệp · Thị phần trong nhóm (trong mẫu); chọn kỳ | Như trên |
| 8 | Thị phần trong mẫu theo quý của 7 mã niêm yết | Cột chồng/đường theo quý | Thị phần IMP, DBD, DHG, DMC, TRA, DP3, DVN | Theo nhà sản xuất/nhà thầu cung ứng; Mọi nhóm · Nhóm 1–5 | Như trên |
| mục | Sản phẩm và hoạt chất | | | | |
| 9 | Top 20 hoạt chất theo giá trị trúng thầu | Cột ngang | 20 hoạt chất giá trị trúng thầu lớn nhất | Mọi nhóm · Nhóm 1–5; chọn kỳ | Như trên |
| mục | Drug Price Explorer | | | | |
| 10 | Drug Price Explorer: giá trúng thầu theo hoạt chất | Danh sách chọn + chart phân bố | Danh sách 40 hoạt chất/hàm lượng/dạng bào chế nhiều dòng trúng thầu nhất (kèm số dòng); khi chọn: đơn giá bình quân gia quyền, trung vị, thấp nhất, cao nhất, nhà thầu chính, tên thuốc thường gặp; phân bố đơn giá theo quý (nhỏ nhất, tứ phân vị, trung vị, lớn nhất) | Chọn hoạt chất; Phóng to · Ghép · Chia sẻ ảnh | Như trên |
| mục | Cơ sở mua sắm | | | | |
| 11 | Top 20 đơn vị mua sắm theo giá trị trúng thầu | Cột ngang | Tên cơ sở (bệnh viện, tỉnh, thành phố), giá trị tỷ đồng, tách trong nước/nhập khẩu | Chọn kỳ (Toàn bộ dữ liệu · Từ đầu năm 2026 · từng quý) | Như trên |

#### 2.4 Sub-tab "04 Nhà thuốc & dịch vụ y tế"
Dải KPI (6): GDP ngành y tế theo quý (Q3/2026) · Chi tiêu y tế bình quân đầu người (2023) · Chi tiêu y tế % GDP (2023) · Dân số từ 65 tuổi trở lên (2025) · Doanh thu chuỗi Long Châu theo quý (Q3/2026) · Bác sĩ trên 10.000 dân (2021). Thanh mục lục 4.1–4.4 (bấm để cuộn tới mục). Nội dung các mục dựng theo cuộn, nên khung 4.1 có thể hiện trống lúc đầu.

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 4.1 | KPI của mục | KPI (3) | Tỷ lệ dân số tham gia BHYT · Lượt khám chữa bệnh BHYT 8 tháng/2026 · Chi KCB BHYT 8 tháng/2026 | – | BHXH Việt Nam |
| 4.1 | GDP ngành y tế theo quý | Cột | Giá trị quý (nghìn tỷ đồng, giá hiện hành) hoặc tăng trưởng danh nghĩa so cùng quý | Giá trị quý · Tăng trưởng danh nghĩa; khoảng thời gian (1/3/5/8/10/Tất cả); kiểu chart; Từ 0/Vừa dữ liệu | Cục Thống kê, biểu KT-XH hằng tháng · quý, tính từ số lũy kế |
| 4.1 | Chi tiêu y tế bình quân đầu người | Cột/đường | USD/người | USD giá hiện hành · USD PPP | WHO GHED qua World Bank · năm |
| 4.1 | Chi tiêu y tế: % GDP và tự chi trả | Đường | % GDP; tự chi trả % chi tiêu y tế | – | WHO GHED qua World Bank · năm |
| 4.1 | Dân số từ 65 tuổi trở lên | Cột/đường | % tổng dân số; triệu người | % tổng dân số · Triệu người | World Bank · năm |
| 4.1 | Lượt khám chữa bệnh BHYT theo năm | Cột | Số lượt khám | – | BHXH Việt Nam qua Luật Việt Nam, Báo Đại biểu Nhân dân · năm |
| 4.1 | Chi phí KCB BHYT theo năm | Cột | Chi phí | – | Như trên |
| 4.1 | Tốc độ tăng lượt khám và chi phí BHYT | Chart | % tăng của lượt khám và chi phí | – | BHXH Việt Nam, tin theo ngày |
| 4.1 | Chi phí BHYT bình quân mỗi lượt | Chart | Chi phí ÷ lượt | – | BHXH Việt Nam, tin theo ngày |
| 4.2 | KPI | KPI (4) | Nhà thuốc Long Châu (FRT) · An Khang (MWG) · Pharmacity (Mekong Capital) · Doanh thu lũy kế chuỗi Long Châu | – | FRT, MWG, Mekong Capital · quý |
| 4.2 | Số nhà thuốc theo chuỗi | Cột/đường | Số nhà thuốc Long Châu, An Khang, Pharmacity | Bật/tắt chuỗi; ⓘ | Báo cáo doanh nghiệp · mới nhất Q3/26 (công bố 29/10/2026) |
| 4.2 | Tăng ròng số nhà thuốc theo quý | Cột | Long Châu, An Khang | Bật/tắt chuỗi | Như trên · Q3/26 |
| 4.2 | Tăng trưởng số nhà thuốc so cùng kỳ | Đường | % | Bật/tắt chuỗi | Như trên · Q3/26 |
| 4.2 | Cơ cấu số điểm bán, cuối Q2/2026 | Cơ cấu | Số điểm bán và tỷ trọng của 3 chuỗi | – | Cuối Q2/2026 |
| 4.2 | Doanh thu bình quân mỗi nhà thuốc mỗi tháng | Cột | Long Châu, An Khang | Phóng to · Ghép · Chia sẻ ảnh | 9T/26 |
| 4.2 | Doanh thu chuỗi Long Châu theo quý | Cột/đường | Giá trị, tăng trưởng | Giá trị · Tăng trưởng | Q3/26 |
| 4.2 | Doanh thu lũy kế Long Châu: 2025, 2026 | Cột | Lũy kế theo kỳ | Chọn năm 2025/2026 | 9T/2026 |
| 4.2 | Tăng trưởng doanh thu: Long Châu, An Khang | Cột | % so cùng kỳ | Bật/tắt chuỗi | 9T/2026 |
| 4.3 | KPI | KPI (2) | Trung tâm tiêm chủng Long Châu · Trung tâm VNVC (gần 260, số làm tròn theo bài báo) | – | FRT · báo chí |
| 4.3 | Số trung tâm tiêm chủng | Cột | Long Châu (FRT), VNVC | Bật/tắt chuỗi | Q3/26 |
| 4.3 | Tăng ròng trung tâm tiêm chủng Long Châu | Cột | Tăng ròng theo quý | – | Q3/26 |
| 4.3 | Tăng trưởng trung tâm tiêm chủng Long Châu | Đường | % | – | Q3/26 |
| 4.3 | Trung tâm tiêm chủng, cuối 2025 | Cơ cấu | Số trung tâm theo hệ thống | – | Cuối 2025 |
| 4.3 | Giá vaccine công khai: Giá vaccine tiêm lẻ tại VNVC | Bảng | Bảng giá vaccine VNVC | Giá ưu đãi tiêm lẻ · Giá đặt trước; lọc nước sản xuất (Mọi nước, Ấn Độ, Bỉ, Canada, Cuba, Đài Loan, Hà Lan, Hàn Quốc, Ireland, Mỹ, Nhật Bản, Pháp, Thái Lan, Việt Nam, Ý) | Bảng giá áp dụng từ 01/12/2026, chụp ngày 10/12/2026 |
| 4.3 | Số vaccine trong bảng giá VNVC theo nước sản xuất | Cột | 64 sản phẩm | – | Chụp ngày 10/12/2026 |
| 4.4 | KPI | KPI (4) | Công suất giường TNH Việt Yên · Doanh thu thuần TNH · Lợi nhuận sau thuế TNH · Giường bệnh trên 10.000 dân | – | TNH; BCTC (WiData); Bộ Y tế |
| 4.4 | NGUỒN CUNG: Giường bệnh trên 10.000 dân | Đường | Chuỗi WHO/World Bank (đến 2017) và Bộ Y tế (2020, 2024) | Bật/tắt chuỗi | WHO qua World Bank; Báo Đại biểu Nhân dân dẫn Bộ Y tế · mới nhất 2024 |
| 4.4 | Bác sĩ trên 10.000 dân | Đường | – | – | WHO qua World Bank · mới nhất 2021 |
| 4.4 | HIỆU SUẤT: Hiệu suất sử dụng bệnh viện TNH | Cột/đường | Công suất giường (%), lượt khám ngoại trú/ngày | TNH Việt Yên (quý) · TNH Lạng Sơn (tháng); Công suất giường · Lượt khám ngoại trú/ngày; Phóng to · Ghép · Chia sẻ ảnh | TNH, báo cáo truyền thông quý · Việt Yên Q3/2026, Lạng Sơn T10/2026 |
| 4.4 | Lượt khám và ca nội trú theo bệnh viện | Cột nhóm | Khám ngoại trú, nằm nội trú | Khám ngoại trú · Nằm nội trú; Q3/25 · Q3/26 | TNH · Q3/2026 so Q3/2025 |
| 4.4 | Công suất giường TNH, Q3/2026 | Cột | Theo bệnh viện | – | TNH · Q3/2026 |
| 4.4 | DOANH THU: Doanh thu thuần của TNH theo quý | Cột | Giá trị, tăng trưởng | Giá trị · Tăng trưởng | BCTC hợp nhất (WiData) · Q3/26 |
| 4.4 | Doanh thu theo đơn vị của TNH | Cột chồng | BV Quốc tế Thái Nguyên, TNH Phổ Yên, Việt Yên, Lạng Sơn, Công ty Dược TNH | Bật/tắt chuỗi | TNH · Q3 và 9 tháng 2026 |
| 4.4 | LỢI NHUẬN: Lợi nhuận gộp và biên gộp của TNH | Cột + đường | – | Lợi nhuận gộp · Biên gộp | BCTC hợp nhất (WiData) · Q3/26 |
| 4.4 | Lợi nhuận trước và sau thuế của TNH | Cột | – | Trước thuế · Sau thuế | Như trên |
| 4.4 | EBITDA của TNH do doanh nghiệp công bố | Cột | – | – | TNH · Q3 và 9 tháng 2026 |
| 4.4 | Chi phí lãi vay và khấu hao của TNH | Cột | – | Chi phí lãi vay · Khấu hao TSCĐ | BCTC (WiData) · Q3/26 |
| 4.4 | Cầu nối lợi nhuận trước thuế của TNH | Thác (waterfall) | LNTT kỳ trước → kỳ nay theo các khoản | Chọn kỳ (Q3/26 về Q1/21); Cùng quý năm trước · Quý liền trước; Phóng to · Ghép · Chia sẻ ảnh | BCTC (WiData) |
| 4.4 | VỐN: Dòng tiền và chi đầu tư của TNH | Cột | Dòng tiền hoạt động; chi mua sắm, xây dựng TSCĐ | Bật/tắt chuỗi | BCTC (WiData) · Q3/26 |
| 4.4 | Nợ vay và nợ vay ròng của TNH | Cột/đường | – | Nợ vay · Nợ vay ròng | Như trên |
| 4.4 | Hiệu quả sử dụng vốn của TNH | Đường | Vòng quay tài sản; ROIC trước thuế | Vòng quay tài sản · ROIC trước thuế | Như trên |
| 4.4 | Tiến độ doanh thu so kế hoạch 2026 | Thanh tiến độ (3) | TNH hợp nhất, TNH Lạng Sơn, Công ty Dược TNH: % doanh thu 9 tháng so kế hoạch cả năm | – | TNH; BCTC (WiData); Vietnamfinance · lũy kế Q3/2026 |

#### 2.5 Sub-tab "05 An sinh xã hội"
Dải luồng: Khả năng chi trả (BHYT) → nhu cầu khám chữa bệnh → chi tiêu thuốc → năng lực hệ thống y tế và chính sách. KPI (6): Số người tham gia BHYT · Tỷ lệ bao phủ BHYT · Mục tiêu bao phủ 2030 · Tiến độ sử dụng dự toán chi KCB BHYT năm 2026 · năm 2025 · Chi phí bình quân mỗi lượt KCB BHYT.

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 5.1 | Số người tham gia bảo hiểm y tế | Cột theo tháng | Triệu người, % so cùng kỳ | – | BHXH Việt Nam và báo chí · tháng (mới nhất T11/2026) |
| 5.1 | Tỷ lệ bao phủ bảo hiểm y tế | Chart theo năm | % dân số kèm mục tiêu | – | BHXH Việt Nam · năm |
| 5.1 | Tiến độ sử dụng dự toán chi khám chữa bệnh BHYT | Chart theo tháng | % dự toán được giao, lũy kế từ đầu năm | – | BHXH Việt Nam, báo chí · tháng |
| 5.1 | Tỷ lệ sử dụng dự toán chi KCB BHYT theo địa phương | Cột ngang | % dự toán theo địa phương nguồn nêu tên và toàn quốc | – | Báo chí, BHXH · lũy kế đến kỳ mới nhất |
| 5.2 | Lượt khám chữa bệnh BHYT | Cột | Triệu lượt, lũy kế từ đầu năm, so cùng tháng các năm; % so cùng kỳ | Lũy kế · Trong quý · Cả năm | Tạp chí Kinh tế – Tài chính, An ninh Thủ đô, Báo Chính phủ, Nhân Dân, Việt Báo, VnEconomy · mới nhất 11T/2026 (ước) |
| 5.2 | Chi phí khám chữa bệnh BHYT | Cột | Nghìn tỷ đồng, đề nghị thanh toán | Đề nghị thanh toán · Chi thực hiện · Sử dụng dự toán | Như trên + BHXH Việt Nam, Báo Lào Cai · 11T/2026 (ước) |
| 5.2 | Chi phí bình quân mỗi lượt khám chữa bệnh BHYT | Cột | Nghìn đồng/lượt = chi đề nghị thanh toán ÷ lượt | Bình quân lũy kế · Cả năm | Như trên · 11T/2026 |
| 5.2 | Cơ cấu khám chữa bệnh nội trú và ngoại trú | Cột chồng | % tổng, nội trú/ngoại trú | Số lượt · Chi phí · Bình quân/lượt | An ninh Thủ đô, Nhân Dân, Thanh tra, BHXH · 8T/2026 |
| 5.3 | Chi phí thuốc trong khám chữa bệnh BHYT | Cột | Nghìn tỷ đồng và % so năm trước cùng phạm vi; chỉ nối 2020–2025 | Giá trị · Tỷ trọng | Dân trí, Mekong ASEAN, BHXH, Sức khỏe & Đời sống · 2025 (ước) |
| 5.3 | Cơ cấu chi phí khám chữa bệnh BHYT | Cơ cấu | % tổng chi phí KCB BHYT đề nghị thanh toán | – | Mekong ASEAN · 6T/2026 |
| 5.3 | Tăng trưởng chi phí KCB BHYT theo nhóm chi phí | Cột nhóm | % so cùng kỳ | 11T/25 · 9T/25 | Tạp chí Kinh tế – Tài chính · 11T/2025 |
| 5.3 | Chi phí thuốc BHYT theo nhóm điều trị tại Hà Nội | Cột ngang | Nghìn tỷ đồng, lũy kế 9T/2026 | – | Tạp chí Kinh tế – Tài chính · 9T/2026 |
| 5.4 | Số giường bệnh trên 10.000 dân | Chart theo năm | Giường/vạn dân | – | Báo Tin tức, Báo Lâm Đồng, Đại biểu Nhân dân, Báo Hà Tĩnh, Luật Việt Nam · mới nhất 2026 (ước) |
| 5.4 | Số bác sĩ trên 10.000 dân | Chart theo năm | Bác sĩ/vạn dân | – | Báo Tin tức, Sài Gòn Giải Phóng… · 2026 (ước) |
| 5.4 | Người cao tuổi và độ phủ bảo hiểm y tế | Chart | Triệu người; độ phủ BHYT; tỷ trọng trong dân số | Độ phủ BHYT · Tỷ trọng trong dân số | Vietnam+, VnEconomy, Nhân Dân · T7/2026 |
| 5.4 | Tiến độ khám sức khỏe định kỳ, sàng lọc toàn dân | Chart tiến độ | Triệu người, % dân số, cộng dồn 2026 | – | Báo Chính phủ, Báo Tin tức, Công lý, Sức khỏe & Đời sống, Vietnam+ · 23/11/2026 |

#### 2.6 Sub-tab "06 Chính sách"
Ba nhóm nút: "1. Sản xuất & lưu hành", "2. Đấu thầu bệnh viện", "3. BHYT – người trả tiền", mỗi nhóm hai mục (1.1 Mốc hiệu lực · 1.2 Ưu đãi đầu tư đặc biệt · 2.1 5 nhóm kỹ thuật · 2.2 Thầu tập trung, đàm phán giá · 3.1 Chi quỹ BHYT · 3.2 Quyền lợi ngoại trú 01/07/2026). Mỗi mục có: câu hỏi làm tiêu đề, một câu kết luận, chart, thanh tác động (▲/▼/← kèm đối tượng, mã như DHG, IMP, FRT, TNH, và nhãn dòng chịu tác động như Doanh thu, Sản lượng, Chi phí tuân thủ) và ô "Giải thích & căn cứ".

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | Những văn bản nào đã đổi luật chơi của ngành dược từ 2024, và đã có hiệu lực chưa? · Mốc pháp lý ngành dược 11/2024 – 12/2026 | Dòng thời gian | 8 mốc đã tới (Luật Dược sửa đổi 21/11/2024; 01/01/2025; 14/04/2025 gia hạn; 01/07/2025 hiệu lực và NĐ 163/2025; 25/10/2025 TT 40/2025; 01/07/2026 BHYT ngoại trú; 01/10/2026 TT 32/2026) và mốc chưa tới (đóng thầu tập trung 26/10/2026, dự kiến); vạch đỏ "Nay"; màu theo nhóm Sản xuất & lưu hành / Đấu thầu bệnh viện / BHYT | Phóng to · Ghép · Chia sẻ ảnh | Văn phòng Quốc hội (Luật Dược hợp nhất); Bộ Y tế; Cục QLD; BHXH; Báo Đấu thầu · theo văn bản |
| 1.2 | Dự án dược phải lớn cỡ nào mới được ưu đãi đầu tư đặc biệt? · Ngưỡng ưu đãi đặc biệt so với quy mô nhà sản xuất niêm yết | Hai cột ngang có đường ngưỡng | Vốn chủ sở hữu cuối Q3/2026 (tỷ đồng) của DHG, IMP, DBD, TRA, DMC, DVN so ngưỡng tổng vốn 3.000 tỷ; chi đầu tư TSCĐ 4 quý gần nhất so ngưỡng giải ngân 1.000 tỷ | Phóng to · Ghép · Chia sẻ ảnh | Luật Dược hợp nhất (Điều 8); WiData (BCTC hợp nhất quý) |
| 2.1 | Thông tư 40/2025 chia thuốc generic thành 5 nhóm: tiền trúng thầu đổ vào nhóm nào, thuốc nội giành được bao nhiêu? · Giá trị trúng thầu thuốc generic theo nhóm kỹ thuật | Cột chồng + thẻ định nghĩa 5 nhóm | Tỷ đồng theo nhóm 1–5, tách thuốc sản xuất trong nước và nhập khẩu (23/05/2025 – 02/10/2026) | Phóng to · Ghép · Chia sẻ ảnh | Cục Quản lý Dược, dữ liệu trúng thầu |
| 2.2 | Bao nhiêu tiền thuốc đang mua qua thầu tập trung quốc gia và đàm phán giá? · Giá trị các gói mua thuốc tập trung đang chờ kết quả | Cột ngang | 4 gói thầu tập trung quốc gia 2026–2028 (miền Bắc, miền Trung–Tây Nguyên, miền Nam, ung thư–miễn dịch) và 3 gói đàm phán giá biệt dược gốc (BDG.25.01, .02, .03), giá gói thầu, tỷ đồng | Phóng to · Ghép · Chia sẻ ảnh | Báo Đấu thầu, Cục QLD, Bộ Y tế |
| 3.1 | Quỹ BHYT, người trả chính của kênh bệnh viện, chi bao nhiêu và tăng nhanh cỡ nào? · Chi phí khám chữa bệnh BHYT đề nghị thanh toán | Cột | Tỷ đồng theo năm và lũy kế 2026 (6T, 9T) | Cả năm · Lũy kế đến kỳ | BHXH Việt Nam |
| 3.2 | Từ 01/07/2026, người bệnh tự đi khám ngoại trú ở bệnh viện tuyến trên được quỹ trả thêm bao nhiêu? · Mức quỹ BHYT trả khi tự đi khám ngoại trú | Cột nhóm | % chi phí trong phạm vi hưởng của 4 nhóm cơ sở/bệnh, trước và từ 01/07/2026 | Trước 01/07/2026 · Từ 01/07/2026 | Luật, nghị định BHYT, BHXH |

### 3. Luồng dữ liệu
- Số công khai: `data/pharma-public-data.(js|json)` (Cục Thống kê, Hải quan, World Bank, UN Comtrade), `data/pharma-production.(js|json)` (mục 02 Sản xuất dược, dựng bởi `scripts/build_pharma_production.py`), `data/pharma-market.js` (`fetch_pharma_market.py`, `build_pharma_market.py`), `data/pharma-care.js` (nhà thuốc, tiêm chủng, bệnh viện TNH; `fetch_pharma_care.py`, `build_pharma_care.py`), `data/pharma-social.js` (BHYT; `build_pharma_social.py`), `data/pharma-policy.js`, `data/pharma-manual.js` và `pharma-extra-data.js` (nhập tay/bổ sung, có ngày cập nhật).
- WiData: `data/pharma-wi-data.(js|json)` theo hợp đồng `pharma-wi-contract.json` (nhập khẩu dược phẩm, nguyên phụ liệu, IIP thuốc, GDP y tế, CPI thuốc và y tế, tỷ giá, P/E–P/B), dựng bằng `scripts/build_pharma_wi.py`.
- BCTC hợp nhất: `data/pharma-financials.(js|json)` do `fetch_pharma_financials.py` + `build_pharma_financials.py`, chạy trong `.github/workflows/refresh-data.yml` (lịch 07:30 và 15:30 giờ Việt Nam, tự động); trên trang ghi nguồn "BCTC hợp nhất (WiData)".
- Đấu thầu: `data/pharma-tender.js` và thư mục `data/procurement/` (xuất bản từ ứng dụng Finsuccess Data Center chạy cục bộ, dữ liệu Cục Quản lý Dược).
- Chỉ tiêu dẫn xuất (tính trên trang): biên gộp = LN gộp ÷ doanh thu thuần; biên tổng hợp = tổng LN gộp ÷ tổng doanh thu cùng tập; biên hoạt động = (LN gộp − CP bán hàng − CP quản lý) ÷ doanh thu; CCC = DIO + DSO − DPO; ROIC = LN hoạt động sau thuế ÷ vốn đầu tư bình quân; dòng tiền tự do = dòng tiền hoạt động − chi mua TSCĐ; GDP y tế theo quý = hiệu hai mốc lũy kế liền nhau; chi phí BHYT bình quân mỗi lượt = chi đề nghị thanh toán ÷ lượt; cầu nối lợi nhuận tách ảnh hưởng doanh thu và ảnh hưởng biên.

### 4. Ghi chú quan sát
- "Đánh giá ngành" ở sub-tab Triển vọng hiển thị nhãn "MINH HỌA", "Chưa chấm điểm" và "Chưa có luận điểm cho kỳ này" (chưa có nội dung thật).
- Tab "Tổng quan ngành" chỉ có 2 sub-tab (Bản đồ ngành, Triển vọng); tên tab trong HTML tĩnh khác tên hiển thị sau khi dựng lại.
- Các sub-tab dài dựng nội dung theo cuộn; khi mới mở, một số mục (4.1 của Nhà thuốc & dịch vụ y tế, 2.1 và 2.2 của Sản xuất dược) hiển thị khung trống cho tới khi cuộn tới.
- Chi tiết bộ lọc và nguồn của các chart mục 2.1, 2.2 trong "02 Sản xuất dược" ghi "(chưa xác định)" vì chỉ xác nhận được tiêu đề.
- Nội dung trùng giữa các nơi: IIP, nhập khẩu dược phẩm, dân số 65+, chi tiêu y tế xuất hiện ở 01 Toàn ngành, 02 Sản xuất dược và 04 mục 4.1; BHYT ở 04 mục 4.1 và 05 An sinh xã hội; giá trị trúng thầu theo doanh nghiệp vừa ở Tổng quan (00 mục 02) vừa ở 03 Kênh bệnh viện & đấu thầu.
- Sub-tab 05 dùng nhiều số từ báo chí dẫn BHXH, nhiều chỉ tiêu có nhãn "ước".
- DASHBOARD_WORKFLOW ghi các khoảng trống: kế hoạch 2026 của DHG/DBD/TRA/DMC/DVN, chỉ số giá nhập khẩu nguyên liệu, sản lượng, tồn kho; DVN không có trên Stock Analysis.
- Chụp ở chế độ sáng; số liệu thay đổi theo ngày nên không chép giá trị vào tài liệu.

---

## D16. Viễn thông

**Thanh tab lớn:** Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chu kỳ ngành · Chủ đề nóng · Nhật ký chuyên viên
**Dải đầu trang:** Băng chạy (ticker) gồm: Thuê bao băng rộng di động · Thuê bao 5G · Phủ sóng 5G · Trạm 5G · Trạm BTS TowerCo (CTR) · Thuê bao di động (kèm % thay đổi) · Thuê bao Internet cố định (kèm %) · Doanh thu viễn thông (kèm %). Trang không có thẻ "Số mã niêm yết / Vốn hóa / P/E" như Dược & y tế.

### 1. Tab "Tổng quan ngành"
**Mạch nội dung:** Trả lời "doanh nghiệp niêm yết nằm ở đâu trong chuỗi viễn thông và chịu tác động từ yếu tố ngành nào", rồi "mốc nào phía trước có thể làm thay đổi số trạm, CAPEX và doanh thu". Đi từ sơ đồ chuỗi (hạ tầng & thiết bị → nhà mạng → dịch vụ & ứng dụng → khách hàng) và ma trận doanh nghiệp × yếu tố ngành, sang sub-tab Triển vọng (đánh giá ngành, ba điểm kiểm chứng, bảng mốc có nguồn).
**Sub-tab:** 00 Bản đồ ngành · 01 Triển vọng

#### 1.1 Sub-tab "00 Bản đồ ngành"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 0.1 | Doanh nghiệp niêm yết nằm ở khâu nào của chuỗi? | Sơ đồ chuỗi 4 cột | Mã niêm yết (CTR, FOX, VGI, MFS, TTN, VTC, ABC, SGT, ELC, ICT, POT) xếp vào các cột HẠ TẦNG & THIẾT BỊ (thiết bị mạng; xây lắp hạ tầng; trạm BTS cho thuê; cáp quang & truyền dẫn; vận hành & bảo dưỡng) · NHÀ MẠNG (di động Viettel, VNPT, MobiFone chưa niêm yết; Internet cố định; nhà mạng nước ngoài) · DỊCH VỤ & ỨNG DỤNG (kết nối doanh nghiệp, gói kết nối, GTGT & nội dung số, truyền hình & OTT, trung tâm dữ liệu & cloud, giải pháp doanh nghiệp) · KHÁCH HÀNG (cá nhân/hộ gia đình B2C, doanh nghiệp/KCN B2B, cơ quan nhà nước B2G, thuê bao nước ngoài). Có hộp "Đọc sơ đồ" và chú giải dòng dịch vụ/tài sản, dòng thanh toán (ngược chiều dịch vụ) | Nút chuyển "Dòng dịch vụ / Dòng tiền"; bấm một mã (chip) để xem khâu, dịch vụ cung cấp, bên trả tiền, cách ghi nhận doanh thu, KPI; bấm một khâu để xem luồng vào/ra; ô "Mã" | ABS; BSC; BCTN FPT 2025; Người Quan Sát và 3 nguồn khác · nhập tay |
| 0.2 | Doanh nghiệp nào chịu tác động trực tiếp từ từng yếu tố ngành? | Ma trận (bảng nhiệt) | 11 mã (hàng) × 9 yếu tố (cột): Triển khai 5G · FTTH · ARPU · Số trạm BTS · Tenancy · CAPEX nhà mạng · Data center · Dịch vụ số · Kết nối doanh nghiệp; mức: Trực tiếp / Gián tiếp / Ít liên quan / Chưa đủ cơ sở. Chú thích: "Liên quan không đồng nghĩa có lợi". Dưới ma trận là khung chi tiết ô được chọn (ví dụ CTR × Tenancy): Yếu tố ngành · Hoạt động của doanh nghiệp · KPI vận hành · Dòng doanh thu, lợi nhuận, tiền · Điều kiện | Bấm một ô của ma trận để xem chi tiết | Cơ sở: CafeF; Elibook; Tạp chí Công Thương và 9 nguồn khác · nhập tay |

#### 1.2 Sub-tab "01 Triển vọng"
| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| – | Đánh giá ngành | Thẻ đánh giá | Nhãn "MINH HỌA", "Chưa chấm điểm", "Trung lập"; Luận điểm chính ghi "Chưa có luận điểm cho kỳ này"; thang Tích cực – Trung lập – Tiêu cực | Nút Gọn / Đầy đủ | (chưa xác định) |
| 2.1 | Mốc nào phía trước có thể làm thay đổi số trạm, CAPEX và doanh thu? · Ba điểm kiểm chứng | Thẻ chữ (3 điểm) | (1) Tiến độ triển khai mạng: số trạm 5G toàn quốc, số BTS băng 900 MHz theo nhà mạng; (2) Kết quả xây lắp và cho thuê của CTR: số vị trí sở hữu, khách thuê, doanh thu xây lắp và hạ tầng cho thuê; (3) ARPU hoặc doanh thu dịch vụ di động cùng kỳ với thuê bao 5G (ghi "chưa có nguồn công bố định kỳ"). Mỗi điểm kèm "Dòng mô hình" chịu tác động | – | VnExpress; CafeF · theo đợt công bố |
| 2.1 | Mốc phía trước đã có nguồn | Bảng | Cột: Kỳ / hạn · Mốc · Trạng thái · Bên chịu tác động · Dòng mô hình chịu tác động · Chi tiết · Dữ liệu cần quan sát. Gồm: đề xuất chuyển quyền đại diện vốn VNPT về Bộ KH&CN (dự thảo); mục tiêu 2026 của Viettel (15.000 trạm 5G xây thêm; 50.000 vị trí trạm, phủ 97% dân số), VNPT (phủ 5G 55–60% dân số); kế hoạch năm 2026 của CTR, FOX, VNPT, SGT; hạn nghĩa vụ băng 900 MHz năm 1–4 (09/09/2027 đến 09/09/2030, tự tính từ ngày trúng đấu giá 09/09/2026); mục tiêu 2030 theo QĐ 1132/QĐ-TTg (5G phủ 99% dân số) | – | VnEconomy; Báo Đầu tư; VnReview; Báo Pháp luật và 3 nguồn khác · nhập tay; ghi chú cuối bảng nêu rõ mục tiêu/kế hoạch chưa phải thực hiện |

### 2. Tab "Bức tranh ngành"
**Mạch nội dung:** Đi theo phân khúc của ngành: toàn thị trường (quy mô, khách hàng, nhà mạng) → di động và 5G (đầu tư, thuê bao) → Internet cố định (hạ tầng, khách hàng, trường hợp FOX) → TowerCo (CTR) → chính sách (tần số, khung pháp lý). Mỗi mục là một câu hỏi, có nhãn chặng (QUY MÔ, KHÁCH HÀNG, CẠNH TRANH, ĐẦU TƯ, SỬ DỤNG, HẠ TẦNG, DOANH NGHIỆP, DOANH THU).
**Sub-tab:** 01 Toàn thị trường · 02 Di động & 5G · 03 Internet cố định · 04 TowerCo & hạ tầng · 05 Chính sách

#### 2.1 Sub-tab "01 Toàn thị trường"
Dải KPI (6 thẻ): Doanh thu và thuê bao, chỉ số 2021 = 100 (doanh thu) · (thuê bao di động) · Mức thâm nhập: thuê bao di động/100 dân · băng rộng di động/100 dân · Doanh thu các tập đoàn viễn thông (Viettel) · Lợi nhuận trước thuế các tập đoàn viễn thông (Viettel). Ngoài ra DOM còn 4 KPI ẩn: doanh thu hoạt động viễn thông, thuê bao di động, thuê bao băng rộng cố định, doanh thu Viettel.

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | Doanh thu ngành tăng nhanh hay chậm hơn số thuê bao? · Doanh thu và thuê bao, chỉ số 2021 = 100 | Đường nhiều chuỗi | Doanh thu hoạt động viễn thông, thuê bao di động, thuê bao băng rộng cố định (thuê bao cuối năm, doanh thu cả năm; chỉ số) | Bảng · Tùy chỉnh · bật/tắt chuỗi | Cục Thống kê · năm; doanh thu là số ước tính lần đầu mỗi năm · 2015–2025 |
| 1.1 | Tăng trưởng so với năm trước (%) | Cột/đường | Ba chỉ tiêu như trên | Bảng · Tùy chỉnh · bật/tắt chuỗi | Cục Thống kê · 2017–2025 |
| 1.2 | Tăng trưởng thuê bao đang tăng tốc hay giảm tốc? · Thuê bao tăng thêm ròng trong năm (triệu thuê bao) | Cột | Chênh lệch thuê bao cuối năm: di động, băng rộng di động, băng rộng cố định; chỉ tính khi có số hai năm liền kề. Ghi chú: 2018 và 2024–2026 có đợt khóa thuê bao không chính chủ, dừng 2G | Bảng · Tùy chỉnh · bật/tắt chuỗi | Cục Thống kê; Trung tâm WTO 2019; VietNamNet; Bộ KH&CN và 1 nguồn khác · 2016–2025 |
| 1.3 | Phân khúc nào còn dư địa mở rộng số khách hàng? · Mức thâm nhập dịch vụ | Đường | Thuê bao di động/100 dân; băng rộng di động/100 dân; băng rộng cố định/100 hộ (tự tính = thuê bao cuối năm ÷ dân số hoặc số hộ; di động tính theo SIM) | Bảng · Tùy chỉnh · bật/tắt chuỗi | Như 1.2 · 2015–2025 |
| 1.4 | Quy mô doanh thu và lợi nhuận các nhà mạng ra sao? · Doanh thu của các tập đoàn viễn thông (nghìn tỷ đồng) | Cột nhóm | Viettel, VNPT; ghi chú phạm vi báo cáo khác nhau giữa các doanh nghiệp | Bảng · Tùy chỉnh · bật/tắt Viettel/VNPT | VnEconomy; Thị trường Tài chính Tiền tệ; Báo Pháp luật; VietTimes · năm 2023–2025, có số ước tính |
| 1.4 | Lợi nhuận trước thuế của các tập đoàn viễn thông (nghìn tỷ đồng) | Cột nhóm | Viettel, VNPT | Như trên | Như trên |

#### 2.2 Sub-tab "02 Di động & 5G"
Dải KPI (4, trong DOM): Trạm 5G toàn quốc · Thuê bao 5G · Độ phủ 5G theo dân số · Thuê bao băng rộng di động. Đầu trang có đoạn chữ phân biệt hai khả năng của 5G (chuyển 4G sang 5G cùng mức chi tiêu hay nhà mạng thu thêm tiền trên mỗi thuê bao) và nêu rằng chưa có nguồn công bố ARPU định kỳ.

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 2.1 | Số trạm 5G tăng thế nào, từng nhà mạng ở đâu so với mục tiêu? · Trạm 5G: số thực hiện và mục tiêu đã công bố (trạm) | Cột (đậm = thực hiện, nhạt = mục tiêu) | Toàn quốc thực hiện; Viettel thực hiện; mục tiêu toàn quốc; mục tiêu Viettel (30.000 + 15.000 trạm, tự tính); mục tiêu vị trí trạm Viettel | Phóng to · Ghép · Chia sẻ ảnh · Bảng · Tùy chỉnh · bật/tắt chuỗi | Báo Mới; Báo Đầu tư; Bộ KH&CN; VnEconomy và 3 nguồn khác · T10/2024 – T12/2026 |
| 2.1 | Độ phủ 5G theo dân số: thực hiện và mục tiêu (%) | Cột | Thực hiện toàn quốc; mục tiêu VNPT (vẽ 60%), toàn quốc, Viettel | Bảng · Tùy chỉnh · bật/tắt chuỗi | Bộ KH&CN; VnEconomy; VnExpress; Báo Đầu tư và 3 nguồn khác · T7/2025 – T12/2030 |
| 2.1 | Tiến độ 5G theo nhà mạng: số thực tế đã công bố | Bảng | Cột: Ngày · Nhà mạng · Loại · Giá trị · Nội dung; 10 sự kiện từ 15/10/2024 (Viettel khai trương 5G) đến 31/12/2025 (Viettel 30.000 trạm), gồm số thuê bao Viettel, VNPT, MobiFone | – | Báo Đầu tư; Báo Hà Tĩnh; VnEconomy; VnExpress và 1 nguồn khác · theo sự kiện |
| 2.2 | Thuê bao 5G tăng ra sao so với mục tiêu? · Thuê bao 5G: thực hiện và mục tiêu (triệu) | Cột | Toàn quốc thực hiện, Viettel thực hiện, mục tiêu Viettel | Phóng to · Ghép · Chia sẻ ảnh · Bảng · Tùy chỉnh · bật/tắt chuỗi | VnExpress; VnEconomy; Bộ KH&CN; Báo Hà Tĩnh và 1 nguồn khác · T11/2024 – T9/2026 |

#### 2.3 Sub-tab "03 Internet cố định"
Dải KPI (2 thẻ trên trang; DOM còn 4 KPI ẩn): Tỷ lệ hộ gia đình sử dụng cáp quang · Thuê bao Internet băng rộng cố định.

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 3.1 | Bao nhiêu hộ gia đình đang dùng cáp quang? · Tỷ lệ hộ gia đình sử dụng cáp quang (%) | Cột/đường | % hộ đang sử dụng dịch vụ; nguồn chưa công bố số hộ có khả năng kết nối | Phóng to · Ghép · Chia sẻ ảnh · Bảng · Tùy chỉnh | Bộ KH&CN · năm 2021–2025 (các công bố khác lệch 0,2–1,6 điểm %) |
| 3.2 | Thuê bao Internet cố định còn tăng nhanh không? · Thuê bao Internet băng rộng cố định (triệu thuê bao) | Cột/đường | Số thuê bao; hai nguồn, hai định nghĩa, không cộng | Bảng · Tùy chỉnh | Cục Thống kê · 2017–2025 |
| 3.2 | Thuê bao băng rộng cố định trên số hộ gia đình (%) | Đường | Tự tính; thuê bao gồm cả doanh nghiệp nên cao hơn tỷ lệ hộ có kết nối | Bảng · Tùy chỉnh | Cục Thống kê; Trung tâm WTO 2019; Bộ KH&CN · 2018–2025 |
| 3.3 | FOX tăng trưởng nhanh hay chậm hơn thị trường? · FOX: doanh thu theo phạm vi báo cáo (tỷ đồng) | Cột nhóm | Doanh thu thuần FOX hợp nhất (gồm FPT Online); mảng Dịch vụ viễn thông (BCTN FPT); doanh thu băng rộng (BCTN FPT); ba phạm vi khác nhau, không cộng; từ 2026 FPT ghi nhận FOX theo phương pháp vốn chủ sở hữu | Bảng · Tùy chỉnh · bật/tắt chuỗi | BCTN FPT 2023, 2025; Báo Đầu tư; BCTC hợp nhất (WiData) · 2018–2025 |
| 3.3 | FOX so với thị trường: tăng trưởng so với năm trước (%) | Đường | Doanh thu thuần FOX hợp nhất so với thuê bao băng rộng cố định toàn thị trường | Bảng · Tùy chỉnh · bật/tắt chuỗi | Cục Thống kê; BCTC hợp nhất (WiData) · 2019–2025 |

#### 2.4 Sub-tab "04 TowerCo & hạ tầng"
Dải KPI (3 thẻ): CTR số trạm sở hữu (T10/2026) · CTR trạm có từ 2 khách thuê trở lên · CTR doanh thu hạ tầng cho thuê trên trạm sở hữu cuối năm (triệu đồng/trạm/năm). Có đoạn tóm tắt ba câu hỏi: CTR có thêm vị trí sở hữu không, có thêm khách thuê trên mỗi vị trí không, doanh thu cho thuê và biên gộp; kèm lưu ý số CTR đại diện doanh nghiệp, không đại diện toàn thị trường.

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 4.1 | CTR tăng trưởng nhờ thêm trạm hay thêm khách thuê trên mỗi trạm? · CTR: số trạm sở hữu (trạm) | Cột/đường | Số trạm sở hữu (CTR không công bố riêng số trạm đang khai thác) | Bảng · Tùy chỉnh | Vietstock; BSC; Tạp chí Công Thương; Thị trường Tài chính Tiền tệ và 4 nguồn khác · T9/2020 – T10/2026 |
| 4.1 | CTR: số trạm có từ 2 nhà mạng thuê trở lên (trạm) | Cột/đường | Số trạm có ≥2 khách thuê | Bảng · Tùy chỉnh | BSC; Tạp chí Công Thương; Thị trường Tài chính Tiền tệ; ABS và 2 nguồn khác · T12/2021 – T10/2026 |
| 4.2 | Mảng nào tạo doanh thu, biên lợi nhuận ra sao? · CTR: doanh thu theo mảng (tỷ đồng) | Cột chồng | Xây lắp · Vận hành khai thác · Hạ tầng cho thuê · Giải pháp tích hợp; tổng có thể khác doanh thu thuần hợp nhất | Phóng to · Ghép · Chia sẻ ảnh · Bảng · Tùy chỉnh · bật/tắt mảng | BSC; ABS; MBS · năm 2023–2025 |
| 4.2 | CTR: biên lợi nhuận gộp theo mảng (%) | Cột nhóm | Hạ tầng cho thuê · Vận hành khai thác · Xây lắp · Giải pháp tích hợp | Bảng · Tùy chỉnh · bật/tắt mảng | MBS; ABS · 2023–2025 |
| 4.2 | CTR: doanh thu hạ tầng cho thuê trên mỗi trạm sở hữu · chỉ số tham chiếu (triệu đồng/trạm/năm) | Cột | Tử số: doanh thu mảng hạ tầng cho thuê cả năm; mẫu số: số trạm sở hữu cuối năm (chưa tách giá thuê và số khách thuê) | Bảng · Tùy chỉnh | MBS; BSC; ABS; Vietstock và 5 nguồn khác · 2023–2025 |

#### 2.5 Sub-tab "05 Chính sách"
Hai nhóm nút: "1. Tần số và mạng 5G" (Đầu vào – quyền sử dụng tần số) và "2. Khung pháp lý và hạ tầng số" (Luật, định hướng, vệ tinh). Nhóm 1 có ba mục 1.1 Giá tần số · 1.2 5G thực tế so với nghĩa vụ · 1.3 Tắt 2G và 900 MHz; nhóm 2 có 2.1 Luật Viễn thông và data center · 2.2 Nghị quyết 57 hạ tầng số · 2.3 Starlink thí điểm. Mỗi mục có câu hỏi, một câu kết luận, chart, thanh tác động (▲/▼/← kèm đối tượng như Nhà mạng di động, TowerCo, CTR, FPT, FOX và nhãn dòng chịu tác động như Chi phí, Vốn đầu tư, Doanh thu, Sản lượng) và ô "Giải thích & căn cứ".

| # | Mục / Chart | Loại hiển thị | Nội dung & chỉ tiêu | Bộ lọc / tương tác | Nguồn · tần suất · kỳ dữ liệu |
|---|---|---|---|---|---|
| 1.1 | Nhà mạng đã trả bao nhiêu cho tần số 5G, 700 MHz và 900 MHz? · Giá trúng đấu giá từng khối tần số | Cột ngang | 8 khối tần số đấu giá 2024–2026 (2.500–2.600 MHz Viettel; 3.700–3.800 MHz VNPT; 3.800–3.900 MHz MobiFone; 700 MHz B2 Viettel; 700 MHz B1 VNPT; 900 MHz C3 VNPT; C4 Viettel; C5 Vietnamobile), tỷ đồng, thời hạn giấy phép 15 năm | Chú giải màu theo nhà mạng (Viettel, VNPT, MobiFone, Vietnamobile) | Báo Đầu tư; Người Quan sát; Nhà Đầu tư; VietNamNet; VnEconomy · theo phiên đấu giá |
| 1.2 | Số trạm và vùng phủ 5G đang ở đâu so với nghĩa vụ trong giấy phép? · Số trạm 5G: nghĩa vụ một giấy phép và thực tế | Cột (có đường nghĩa vụ) | 3.000 trạm nghĩa vụ mỗi băng sau 2 năm; Viettel khai trương 10/2024; Viettel cuối 2025; cả nước 3/2026 và 9/2026 | Chú giải: Nghĩa vụ trong giấy phép · Viettel · Cả nước | Báo Đầu tư; VnEconomy; VnExpress (Bộ KH&CN) |
| 1.2 | Phủ sóng 5G theo dân số | Cột | % dân số: 02/2026, 03/2026, 09/2026 và mục tiêu 2030 (QĐ 1132) | Chú giải: Thực tế · Mục tiêu QĐ 1132 | Bộ KH&CN; VnEconomy; VnExpress; Tạp chí Công Thương |
| 1.3 | Tắt sóng 2G chuyển bao nhiêu thuê bao, và băng 900 MHz giải phóng kèm nghĩa vụ gì? · Thuê bao chỉ dùng 2G còn phải chuyển đổi | Cột | Triệu thuê bao: 01/2024, 15/10/2024 (hạn chót), 11/2024 (bị khóa 2 chiều) | – | LSVN; VnReview |
| 1.3 | Nghĩa vụ phủ xã của giấy phép 900 MHz | Cột | % số xã có ít nhất 1 trạm: sau 2, 3, 4 năm | – | Báo Đầu tư (QĐ 3168/QĐ-BKHCN); VnEconomy |
| 1.3 | Dòng thời gian tắt 2G và đấu giá 900 MHz | Dòng thời gian | 16/10/2024 khóa 2 chiều; 21/07/2026 QĐ 3168; 09/09/2026 đấu giá 3 cặp khối; 15/09/2026 tắt hoàn toàn 2G | – | Như trên |
| 2.1 | Luật Viễn thông 2023 đưa trung tâm dữ liệu và đám mây vào khung quản lý từ khi nào? · Từ thông qua Luật tới đăng ký trung tâm dữ liệu | Dòng thời gian | 24/11/2023 thông qua; 01/07/2024 có hiệu lực; 24/12/2024 Nghị định 163; 01/01/2025 đăng ký, thông báo trung tâm dữ liệu, đám mây, OTT | – | (chưa xác định nguồn hiển thị trong mục này) |
| 2.2 | Nghị quyết 57 và chiến lược hạ tầng số đặt mục tiêu gì tới 2030? · Chỉ tiêu đến năm 2030 | Cột ngang | Phủ 5G (% dân số); thanh toán không dùng tiền mặt; dịch vụ công trực tuyến được sử dụng; quy mô kinh tế số (% GDP) | – | Nghị quyết 57-NQ/TW; Quyết định 1132/QĐ-TTg |
| 2.2 | Ngưỡng hỗ trợ 15% trạm 5G (Nghị quyết 193) | Cột | Trạm 5G đưa vào sử dụng đến 31/12/2025 so ngưỡng 20.000 trạm; Viettel xây thêm năm 2025 | Chú giải: Ngưỡng · Viettel | Nghị quyết 193, báo chí |
| 2.3 | Starlink được thí điểm tới đâu và nộp phí tần số bao nhiêu? · Thời hạn thí điểm và phí tần số vệ tinh quỹ đạo thấp | Dòng thời gian + cột | Giấy phép thí điểm (tối đa 5 năm, đến 01/01/2031); phí tần số mỗi đầu cuối nghìn đồng/12 tháng: vệ tinh quỹ đạo thấp (thí điểm) 15, vệ tinh di động 240, vệ tinh cố định 1.000 | – | Thông tư 65/2025/TT-BTC; báo chí |

### 3. Luồng dữ liệu
- Số ngành: `data/telecom-industry.(js|json)` (biến `window.TELECOM`: doanh thu và thuê bao Cục Thống kê, Bộ KH&CN, số 5G, FOX), dựng bởi `scripts/fetch_telecom_benchmarks.py` + `scripts/build_telecom_industry.py`, chạy trong `.github/workflows/refresh-data.yml` (lịch 07:30 và 15:30 giờ Việt Nam, tự động).
- BCTC: `data/telecom-financials.(js|json)` do `fetch_telecom_financials.py` + `build_telecom_financials.py` (cùng workflow; trên trang ghi "BCTC hợp nhất (WiData)"; phủ 3/3 doanh nghiệp).
- Số nhập tay: `data/telecom-manual.js` (ví dụ số trạm CTR, có ngày cập nhật 28/11/2026 và danh sách mục thiếu), `data/telecom-policy.js` (`build_telecom_policy.py`), `data/telecom-news.(js|json)`.
- Chỉ tiêu tự tính: mức thâm nhập = thuê bao cuối năm ÷ dân số hoặc số hộ; thuê bao tăng ròng = chênh lệch thuê bao cuối năm hai năm liền kề; doanh thu hạ tầng cho thuê trên trạm = doanh thu mảng cho thuê cả năm ÷ số trạm sở hữu cuối năm; Viettel mục tiêu 2026 = 30.000 + 15.000 trạm; hạn nghĩa vụ 900 MHz = ngày trúng đấu giá + thời hạn trong giấy phép; chỉ số 2021 = 100.

### 4. Ghi chú quan sát
- "Đánh giá ngành" ở sub-tab Triển vọng hiển thị "MINH HỌA", "Chưa chấm điểm" và "Chưa có luận điểm cho kỳ này" (chưa có nội dung thật).
- Tab "Tổng quan ngành" gồm 2 sub-tab (Bản đồ ngành, Triển vọng); trong HTML tĩnh tên tab khác tên hiển thị sau khi dựng lại.
- Ở 03 Internet cố định và 04 TowerCo, số KPI thấy được ít hơn số KPI có trong trang (một nhóm KPI ẩn); 4.2 mang nhãn "tập trung khách hàng" nhưng chưa có chart về tập trung khách hàng.
- Ở 02 Di động & 5G, một số chart mục tiêu (T12/2026 đến T12/2030) kết hợp số thực hiện và mục tiêu công bố; trang ghi rõ mục tiêu không phải thực hiện.
- Trang không có dữ liệu ARPU/doanh thu dịch vụ di động theo kỳ (ghi trên trang là "chưa có nguồn công bố định kỳ").
- Nội dung lặp giữa hai tab: số trạm 5G, phủ sóng 5G và mốc 900 MHz xuất hiện ở Tổng quan (bảng Mốc phía trước), 02 Di động & 5G và 05 Chính sách; trạm CTR xuất hiện ở Tổng quan (ma trận 0.2) và 04 TowerCo.
- Sub-tab 05 Chính sách có hai nhóm; một số chart là sơ đồ thanh tự dựng, không có nút Bảng/Tùy chỉnh.
- Nguồn nhiều chart là báo chí (VnEconomy, VnExpress, Báo Đầu tư…); số liệu nhà mạng (Viettel, VNPT) chưa niêm yết nên dựa vào công bố báo chí.
- Chụp ở chế độ sáng; số liệu thay đổi theo ngày nên không chép giá trị vào tài liệu.
