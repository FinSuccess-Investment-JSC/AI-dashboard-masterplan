# Content log: Phan-bon (11/12/2026)

Khôi phục: `git diff HEAD -- <file>` rồi hoàn tác dòng tương ứng. Không xóa bảng dữ liệu, chart, nguồn hay cảnh báo phương pháp.

| Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở | Khôi phục |
|---|---|---|---|---|
| Phan-bon/app/fert-overview.js (chart mưa, c.ins) | "...tiến độ canh tác; xem 3.2 để đối chiếu." | Mục 3.2 không còn (tab 03 chỉ có 1 chart) | Phần còn lại của câu giữ nguyên | git diff |
| Phan-bon/app/fertilizer-cost.js (info pb-c-gas-brent) | "...công thức hợp đồng từng doanh nghiệp (2A.2)." | Mục 2A.2 không còn | Phần còn lại giữ nguyên | git diff |
| Phan-bon/app/fertilizer-cost.js (insight dưới chart biên gộp NPK) | "Hệ số âm nghĩa là giá urê tăng đi kèm biên gộp NPK giảm." | Diễn giải tương quan MỨC ~20 quý như quan hệ nhân quả; ngược kết quả YoY ở tab Chu kỳ | Thay bằng "Tương quan mức theo quý, mẫu nhỏ: không suy ra quan hệ nhân quả."; số hệ số vẫn hiện | git diff |
| Phan-bon/app/fertilizer-cost.js (insight dưới chart đạm) | "Tương quan là thống kê mô tả, không thay cho phân tích giá khí đầu vào." | Làm rõ bản chất tương quan mức, trỏ kiểm định YoY | Câu mới nêu cùng ý và thêm cảnh báo mẫu | git diff |
| scripts/cycle_configs/fertilizer.py drivers[d_volume].text | "Sản lượng urê và NPK trong nước ít biến động; chu kỳ chủ yếu do giá." | Sai với 2026 (urê Q3/26 +19,6% YoY, xuất khẩu đổi mạnh) | Câu có điều kiện không hardcode số | git diff |
| scripts/cycle_configs/fertilizer.py indicators[urea_output].note | "...công suất nhà máy cố định nên ít biến động, chu kỳ chủ yếu từ giá." | Cùng lý do | Câu mới + cảnh báo số NSO bị điều chỉnh | git diff |
