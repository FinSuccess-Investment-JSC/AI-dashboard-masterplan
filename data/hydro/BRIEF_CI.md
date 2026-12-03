YÊU CẦU BỔ SUNG VỀ CI (03/12/2026) — áp dụng cho mọi scripts/hydro/fetch_<nguon>.py

Script sẽ chạy hằng ngày trên GitLab CI trong một checkout SẠCH: KHÔNG có data/raw/hydro/ (thư mục raw nặng cả GB, không commit) nhưng CÓ data/hydro/<nguon>.json (đã commit, là lịch sử đã chuẩn hóa).
Vì vậy chế độ mặc định (incremental, không --backfill) phải:
1. Đọc data/hydro/<nguon>.json hiện có làm nền; chỉ tải kỳ/tài liệu mới hoặc kỳ còn có thể đổi (tháng hiện tại, tháng trước, snapshot mới...), parse phần mới, rồi GỘP (merge theo khóa plant_id + frequency + period_start / observation_date; số mới ghi đè số cũ cùng khóa, không xóa lịch sử) rồi ghi lại. KHÔNG dựng lại toàn bộ JSON chỉ từ thư mục raw (nếu raw thiếu thì lịch sử sẽ mất).
2. Chạy được hoàn toàn khi data/raw/hydro/<nguon>/ không tồn tại (tự tạo thư mục khi cần; raw chỉ là cache cục bộ; có thể bỏ qua lưu raw nặng như PDF nếu cờ môi trường CI=1 hoặc HYDRO_NO_RAW=1 — nhưng vẫn phải lưu snapshot nhỏ cần cho lịch sử, ví dụ VSH snapshot ngày: lưu bản trích gọn vào data/hydro/snapshots/vsh/YYYY-MM-DD.json (nhỏ, được commit), không chỉ trong raw).
3. Không bao giờ làm giảm lịch sử: nếu số dòng sau gộp ít hơn trước thì không ghi, thoát mã 3.
4. --backfill vẫn dựng lại từ nguồn (dùng raw cục bộ nếu có); --offline vẫn parse raw cục bộ.
5. Kiểm tra lại: xóa tạm (đổi tên) thư mục data/raw/hydro/<nguon>, chạy mặc định (không --backfill), xác nhận data/hydro/<nguon>.json KHÔNG mất dòng nào (so số dòng/khóa trước–sau, chỉ được thêm/cập nhật), rồi đổi tên lại. Báo kết quả ngắn gọn (số dòng trước/sau, thời gian chạy, thời gian chạy tối đa ước tính). Thời gian chạy mặc định nên dưới ~10 phút.
