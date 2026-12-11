# Content log Tom (đợt 2)

Không xóa bảng dữ liệu, chart, nguồn hay cảnh báo phương pháp. Chỉ thay chữ lỗi thời hoặc không có bằng chứng. Khôi phục: `git diff -- Tom/index.html Tom/app/seafood-dashboard.js Tom/app/seafood-frame.js Tom/app/seafood-finance.js` rồi hoàn tác hunk tương ứng. Các câu chart-insight nằm trong popover ⓘ của chart (shared script gỡ khỏi thân thẻ), nên ảnh hưởng hiển thị nhỏ.

| # | Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở | Khôi phục |
|---|---|---|---|---|---|
| 1 | `Tom/index.html` ts-02 (Tổng quan › Triển vọng, details) đoạn 3 | "Biên phân hóa. Cá tra nguyên liệu [pang] nghìn đ/kg ([ngày]; giá thành nuôi 24–26 nghìn); khô đậu [yoy] YoY — ANV biên gộp Q2 còn 16,1%; nhà tôm hưởng giá tôm nguyên liệu giảm." | Nội dung cá tra trên trang Tôm; "nhà tôm hưởng giá giảm" tĩnh, sai chiều khi Cà Mau +21% từ đáy 6/2026 | Số cá tra ở trang Ca-tra; đoạn mới lấy số động (giá Cà Mau, % so đáy 12 tháng, khô đậu YoY) | hoàn tác hunk ts-02 |
| 2 | ts-05 biến 2, `sf-ol-ev` | "Nhà chế biến tôm chủ yếu thu mua tôm của hộ nuôi; giá tôm nguyên liệu giảm là chi phí đầu vào giảm." | Kết luận tĩnh; hiện giá tăng từ đáy | Câu mô tả còn (bỏ nhánh "giảm"), thêm số Cà Mau, kim ngạch tôm (động) | hoàn tác hunk |
| 3 | ts-05 biến 2, `sf-ol-imp` | "Hàm ý: giá nguyên liệu giảm hỗ trợ biên khi giá bán giữ được; thị phần ở Mỹ giảm so với Ấn Độ cho thấy sức ép giá bán lớn hơn." | Hardcode hướng giá; "thị phần giảm" không kiểm cùng kỳ | Câu mới: so YoY giá nguyên liệu với đơn giá tôm thô VN tại Mỹ (NOAA), chọn câu theo dấu; thị phần Mỹ vẫn ở `usshare` dòng số | hoàn tác hunk |
| 4 | `seafood-dashboard.js` chMkt insight | "Lũy kế 8T/2026: sang Trung Quốc …, sang Mỹ …. Trung Quốc lớn hơn Mỹ và là thị trường lớn duy nhất tăng mạnh; thuế Mục 301 … làm Mỹ khó phục hồi. Doanh nghiệp bán nhiều sang Trung Quốc (VHC +56% tháng 8) bù được phần mất ở Mỹ; doanh nghiệp phụ thuộc Mỹ thì không." | Nhãn 8T lỗi thời (dữ liệu tới T10), "duy nhất" và VHC (cá tra) không kiểm được | Câu mới nêu kỳ động + Mục 301/CBPG; chart + bảng giữ nguyên | hoàn tác hunk |
| 5 | chMkt method-note | "Số theo nước có đến tháng 8; tổng có đến tháng 9." | Lỗi thời | Kỳ động + giải thích cột "Khác" xấp xỉ | – |
| 6 | chVasep insight | "…Tăng trưởng 10 tháng dựa vào nhóm cá và thị trường châu Á." | Không có số trong repo để kiểm | Câu mới có số (4,22 tỷ +9,0% vs ngành +12,1%, cá tra +11%, tháng 10 −6,1%) | – |
| 7 | ts-12 chart-sub / note | "9T/2026" và "số 9T … báo dẫn VASEP (Thanh tra 14/10/2026)…số Mỹ vẫn là 8T" | Nhãn lỗi thời, dữ liệu là 10T từ bản tin VASEP 04/11 | Note mới + nguồn đã có | – |
| 8 | chShrimp insight | "…giá nguyên liệu giảm nhanh hơn giá bán XK thì biên mở rộng." | Định nghĩa chung, không đối chiếu | Số Cà Mau, % so đáy 12 tháng, cờ chuỗi Đồng Tháp đứng yên | – |
| 9 | ts-06 "Cách tính" | "Tôm = FMC, CMX (MPC chưa có BCTC quý trong bộ dữ liệu)" | MPC có trong seafood-financials (57% doanh thu) | Thêm đường "Tôm đủ 3 mã" + ghi chú | – |
| 10 | `SEAFOOD_BRIEF` (mã chết, catalyst-board.js không nạp) | "VHC TQ tháng 8 +56%", "VHC Mỹ tháng 8 −15%", hàng "Tôm nguyên liệu rẻ" (Đồng Tháp, "đỉnh 146" trộn vùng) | VHC là cá tra; trộn hai vùng | Hàng mới dùng Cà Mau | – |

Thêm, không bớt: ts-60 (nhãn hợp nhất/cổ đông mẹ, kế hoạch Wi, CMX 140), ts-03 chart-sub phạm vi rổ 7 mã, ghi chú P/E nhóm Tôm riêng, nhãn "LNST hợp nhất" ở tab Tài chính, nguồn "Kiểm" sửa định dạng ngày.

Ứng viên tinh gọn không làm: ts-t1/t2/t4, ts-02 cũ, ts-42/ts-44 bảng, insight chShrimpDuty/chMkt2/chMkt2T. Lý do: đã thu gọn (details) hoặc nằm trong popover ⓘ; bảng chính sách là dữ liệu vụ việc, chuyển phán đoán cho người dùng.
