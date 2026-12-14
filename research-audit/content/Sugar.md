# Content log Sugar (đợt 2, 11/12/2026)

Không xóa bảng dữ liệu, nguồn hay cảnh báo phương pháp. Chỉ viết lại các câu dưới đây. Khôi phục: `git diff HEAD -- Sugar/index.html Sugar/app/sector-layout.js` rồi hoàn tác đoạn tương ứng.

| Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở | Khôi phục |
|---|---|---|---|---|
| index.html thẻ sugar-02 (fallback tĩnh) và sector-layout.js (bản động) | "Giá thế giới ... Trong nước dư cung: tồn kho cuối vụ 25/26 426k tấn (USDA), cao nhất 16 vụ. Giá thế giới hồi làm đường nhập đắt lên, đỡ giá trong nước; tồn kho cao giới hạn đà tăng." (+ câu ICE 19,2 cent, -9% từ 21,13) | Số 426k là PSD cũ (PSD sống 376); "dư cung", "đỡ giá trong nước" không có chuỗi giá nội địa kiểm chứng. Thay bằng quan sát có số, tính từ SECTOR_DAILY | KPI Tồn kho, chart chStocks, tile Sugar No.11 futures ở đầu tab | git diff |
| index.html KPI Tồn kho 25/26 | 426k, ▲ 2,2%, "cao nhất 16 vụ" | PSD sống: 376 (24/25: 417), tồn/tiêu thụ 17,9% vs 19,9% | sector-layout.js cập nhật động từ sugar_vn_balance | git diff |
| KPI Nhập khẩu 25/26 | 820k, ▼ 2,5% | PSD sống: 816 vs 973 (24/25) = ▼ 16,1% | như trên | git diff |
| KPI Giá mía 25/26* | "▼ 20,7% (1 nhà máy)" | Không khớp chart (1070 vs 1250 = -14,4%) | Ghi mốc so sánh, không bỏ KPI | git diff |
| index.html kịch bản cơ sở (scenarioText.base) | "tồn kho 426 nghìn tấn (cao nhất 16 niên vụ) khiến giá khó phục hồi ..." | Số cũ | Câu mới nêu 376 nghìn tấn, giảm so vụ trước | git diff |
| Hero insight "Đọc nhanh" (426k, cao nhất 16 niên vụ) | không đổi | Đã nằm trong khối lưu trữ "Bản phân tích AI lưu 17/08/2026" do sector-layout.js dựng | giữ nguyên làm bản lưu | - |
| index.html chHfcs | 2025 (7T)* = 126,024 | Trộn 7 tháng với năm đủ; số năm đủ 229,588 có sẵn ở data/sugar/policy.json mục 3.2 | 2026 (7T)* = 131,4 giữ; thêm 2026 (10T)* = 205,885 (news.json) | git diff |
| sector-layout.js FC | ISO (01/09) -0,2; Green Pool (27/08) -3,2 | Vintage cũ, news 26-27/11 có số mới (ISO -1,0; Green Pool -6,91) | Czarnikow, Covrig, StoneX giữ | git diff |
| index.html footer | "Cập nhật 09/11/2026." | Sai ngày so dữ liệu tới 12/2026 | Ngày ghi trên từng thẻ | git diff |
| index.html tham chiếu "tab 2 Cung–Cầu", "tab 6. Key players" | tên tab cũ | Cây tab hiện tại | Tên tab hiện hành | git diff |
| sugar-finance.js mô tả 1.2 | "(giá bông, giá xơ, giá gia công, tỷ giá)" | Chữ dệt may | "(giá mía thu mua, giá đường thô/nhập, giá bán nội địa, tồn kho)" | git diff |

Ứng viên tinh gọn chưa làm (cần người xem): sugar-17 trùng module policy 2.1/2.2, mt7 legacy 3 đoạn định tính, sugar-03 trùng sugar-vc-co, chart-insight khái quát. Lý do: không chắc nội dung không độc nhất, nên giữ.
