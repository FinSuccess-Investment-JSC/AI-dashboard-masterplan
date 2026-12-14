# Content log: Thep (11/12/2026)

Khôi phục: `git diff` / `git show HEAD:<file>` trên `Thep/index.html`, `data/steel/policy.json` (và `data/steel-policy.js` sinh lại bằng `PYTHONUTF8=1 python scripts/build_steel_policy.py`). Không xóa bảng dữ liệu, chart, nguồn, cảnh báo phương pháp.

| # | Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương nay ở đâu |
|---|---|---|---|---|
| 1 | policy 1.1 insight | "...đắt thêm khoảng một phần tư trị giá, lợi thế giá thuộc về HRC của Hòa Phát và tôn mạ của Hoa Sen, Nam Kim." | Nhân quả không có số kiểm chứng (giá nhập CFR vs giá HPG) | Phần số thuế giữ nguyên; chart các mức thuế giữ nguyên |
| 2 | policy 3.2 insight | "...9T/2026 đã 23,2 triệu tấn (+29%), chạm dải mục tiêu 2030 là 25–26 triệu tấn...; phần còn phải làm là tự đáp ứng 80–85%..." | 23,2 < 25 nên "chạm" sai; câu "phần còn phải làm" là nhận định | Câu mới nêu 23,2 so với 25–26 và mục tiêu 80–85%; chart `ranges` giữ nguyên |
| 3 | index.html hero tagline | "Thép xây dựng theo cầu nội địa; HRC và tôn mạ theo giá Trung Quốc và thuế phòng vệ." | Khẳng định cơ chế mà kiểm định chu kỳ không ủng hộ (r=0,27 doanh thu) | "gắn với cầu nội địa ... chịu cạnh tranh từ giá Trung Quốc và thuế phòng vệ" |
| 4 | index.html th-60 chart-sub | "số BCTC giữ như 04/11/2026, chưa cập nhật 9T đợt này" | Lỗi thời: STEEL_FIN đã có 2026Q3 | Dòng mới nêu ngày lấy số và chỉ tab Tài chính |
| 5 | policy 3.1 / 3.2 pitfall | (thêm, không bỏ) | Ghi hai cách tính 784 vs 781,1 và hai nguồn thép thô | cùng ô |

Không tinh gọn thêm (th-60 "Chi tiết", steel-news background, policy 2.1/2.2, th-90): các ô chứa số/nguồn duy nhất của từng mã hoặc nguồn cập nhật, bỏ sẽ mất dữ liệu; chuyển sang đợt sau nếu cần sinh từ STEEL_FIN.
