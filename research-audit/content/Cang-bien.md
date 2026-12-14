# Content log: Cang-bien (11/12/2026)

Khôi phục: mọi mục dưới đây là diff của `Cang-bien/app/port-dashboard.js`, `Cang-bien/index.html`; lấy lại nguyên văn bằng `git diff` hoặc `git show HEAD:<file>`. Không xóa bảng dữ liệu, chart, nguồn, cảnh báo phương pháp nào.

| # | Vị trí | Nguyên văn cũ (rút gọn) | Lý do | Nội dung tương đương nay ở đâu |
|---|---|---|---|---|
| 1 | port-dashboard.js, insight chTrade | "Kim ngạch XNK là chỉ báo cầu sớm nhất của cảng container, có hằng tháng trong khi sản lượng cảng chỉ công bố theo quý." | Lỗi thời (VPA đã công bố TEU tháng 10), và "sớm nhất" trái kiểm định đồng pha | Cảnh báo "không suy thẳng TEU từ USD" giữ; kiểm định đồng pha ở tab Chu kỳ |
| 2 | cùng chỗ | "...cho thấy phần lớn tăng trưởng đến từ hàng giá trị cao (điện tử, máy tính) ít container" | Nhận định không có chuỗi giá trị theo mặt hàng trong repo | Câu mới so sánh XNK lũy kế với container (số tính động) |
| 3 | insight chThroughput | "Container tăng nhanh hơn năm 2025 (+14% so với +11%) là tín hiệu cầu tốt..." | Sai chiều sau 9T/11T (giảm tốc xuống +9%, +8%) | Câu mới nêu chuỗi +14%, +9%, +8% so +11% |
| 4 | insight chPortCalls | "Lượt tàu dẫn trước sản lượng TEU công bố theo quý khoảng 1–3 tháng: ...; nhịp tàu Sài Gòn giảm trong khi Cái Mép tăng là hàng dịch từ cảng sông ra cảng nước sâu." | Chưa có kiểm định dẫn trước (PortWatch r âm với doanh thu); ý Sài Gòn/Cái Mép không có số trong repo cho câu này | Số lượt tàu và YoY động giữ; thêm "chưa có kiểm định dẫn trước". Cột "So cùng kỳ" từng cảng vẫn ở bảng tbl-portcalls |
| 5 | insight chPwMonthly | "Chuỗi này là sản lượng cảng theo tháng mà thống kê chính thức không có: so với XNK bằng USD, nó không bị giá hàng (điện tử) làm méo." | Trái bằng chứng: phủ một phần cảng, r âm với doanh thu | Câu mới nêu hạn chế và kết quả kiểm định |
| 6 | PORT_BRIEF row "Nhịp tàu container" | "...; dẫn trước TEU quý 1–3 tháng" | Như mục 4 | "đếm lượt tàu, chưa kiểm định dẫn trước TEU" |
| 7 | PORT_BRIEF row "Định giá" | tên "Định giá đã chiết khấu", điều kiện giữ nguyên | P/E trailing chứa khoản một lần của GMD, rổ 7 mã | Tên "P/E rổ 7 mã cảng" + ghi chú khoản một lần (PORT_BRIEF hiện chưa hiển thị trên trang, xem handoff) |
| 8 | index.html cg-02 đoạn 1 | "Sản lượng tăng hai chữ số. 5T/2026 hàng qua cảng >546 triệu tấn (+15%), container >15 triệu TEU (+14%); 6T/2026 PHP +31,5% TEU, Cái Mép Q1 +13%." | Lỗi thời: container giảm tốc | Đoạn mới giữ 5T, thêm 9T, 11T; PHP +31,5% và Cái Mép Q1 +13% giữ. Số 5T cũ còn ở bảng tbl-throughput |
| 9 | chart chThroughput | 2 cột (2025, 5T/2026) | Thêm cột 9T, 11T (không bỏ gì) | Bảng thêm 2 hàng, giữ 2 hàng cũ |

Không tinh gọn thêm chữ lặp ở: cột "Ý nghĩa" cg-09, cg-02 đoạn 2-3, tbl-throughput (đã có thêm số mới nên không còn là bản lặp), hero "Đọc nhanh" (không có trên trang), insight chTariff: để lại vì không dư thừa rõ ràng sau khi đối chiếu, tránh rủi ro mất nội dung.
