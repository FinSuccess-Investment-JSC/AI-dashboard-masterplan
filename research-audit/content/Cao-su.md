# Content log Cao su (đợt 2)

Không xóa chart/bảng nào. Chỉ chữ được viết lại (nhẹ hóa nhận định không có bằng chứng, thêm phạm vi dữ liệu). Khôi phục: `git diff HEAD -- <file>` rồi dán lại nguyên văn cũ bên dưới.

| Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu | Khôi phục |
|---|---|---|---|---|
| Cao-su/app/outlook-config.js, mục "Cầu Trung Quốc", `imp` | "Trung Quốc là thị trường mua cao su lớn nhất của Việt Nam; sản lượng lốp và nhập khẩu cao su của Trung Quốc quyết định lượng hàng Việt Nam bán được." | Nhân quả chưa kiểm định: cn_import insufficient (n=14-15), export_qty weak | Câu mới giữ ý "thị trường lớn nhất", đánh dấu giả thuyết; số liệu ở cs-33, cs-31, cs-20 | dán lại câu cũ |
| outlook-config.js, mục "Cung và tồn kho", `imp` | "Thế giới thiếu cung và tồn kho trên sàn giảm thường đi cùng giá cao su tăng; tồn kho tăng trở lại thì ngược lại." | Chuỗi tồn kho sàn chỉ từ 2023, bị loại khỏi Chu kỳ (<16 quý), chưa kiểm định | Câu mới giữ cơ chế, ghi "giả thuyết, chưa kiểm định" | dán lại câu cũ |
| Cao-su/app/rubber-more.js cs-34 `sub` | "... (độ trễ của Comtrade)" | Lệch 23 tháng không phải "độ trễ"; hai định nghĩa TQ nhập khác nhau | Thay bằng "Comtrade chưa có kỳ sau · phạm vi HS 4001, khác chart GACC"; ngày cuối lấy động từ CN.latest | dán lại cụm cũ |
| rubber-more.js cs-60 `sub`, `info` | "... và LNST" ; "LNST năm = cộng 4 quý. Tiền đền bù..." | Nhãn LNST không nói rõ hợp nhất; dòng tiền quý có khoảng trống | Chỉ thêm chữ, không bỏ chữ cũ | bỏ phần thêm |
| rubber-more.js cs-43 `sub` | (thêm) | Cả 2 điểm là ước tính/dự báo | Thêm động từ AW.status và vintage | bỏ biểu thức thêm |
| rubber.js (đã làm trước đó) mtdYoy, brief, KPI; cs-16 `sub` | YoY tháng đang chạy so tháng đầy đủ; cs-16 không nói VAT | CS-15, CS-16 | MTD so cùng số ngày đầu tháng năm trước; sub cs-16 thêm "RU gồm VAT 13%..." | xem git diff |

Không có chữ/bảng nào bị bỏ hay chuyển vào tooltip.

## Vòng 3
| Cao-su/app/rubber-more.js info cs-52 | "... (vd T4/2026: 52,14 công bố, 71,72 tự tính) ... T8/2026 số in 641,47 là lỗi in, để trống." | CS-17 bỏ chữ cứng, sinh từ dữ liệu | cùng thẻ (aspGapNote); 641,47 còn ở data/rubber/dpr-monthly.json gaps | git diff HEAD -- Cao-su/app/rubber-more.js |
