# Chan-nuoi: nhật ký tinh gọn/sửa chữ (11/12/2026)

Khôi phục: `git diff -- Chan-nuoi/index.html Chan-nuoi/app/` trong nhánh research-audit-2026-12, hoặc dán lại nguyên văn bên dưới.

## 1. Chủ đề nóng cn-t1 (Chan-nuoi/index.html, mt7)
- Nguyên văn cũ: tiêu đề `data-topic-title="Giá heo giảm, thức ăn tăng"`; gạch 1 "Heo hơi 23/10/2026: **46.000–51.000 đ/kg** toàn quốc (06/10: cao nhất 56.000)"; gạch 2 "Đàn heo doanh nghiệp tăng nhanh (BAF xuất bán 6T +61%)"; dòng "**Mã chịu tác động:** ▼ DBC · BAF · HAG"; nguồn Báo Văn hóa 24/10/2026, Báo Lào Cai 06/10/2026, Tạp chí Công Thương.
- Lý do: snapshot 23/10 lỗi thời (giá cuối T10 44,5, cuối T11 54,333, +22% từ đáy; tiêu đề "giá giảm" không còn đúng); "Mã chịu tác động ▼" là kết luận không số, không căn cứ.
- Thay bằng: 3 dòng số tự tính (hog-dashboard.js hotTopic) từ dữ liệu trên trang (giá heo kèm kỳ/so cùng kỳ/so đáy 12 tháng; đàn heo NSO; khô đậu Pink Sheet) + 1 câu "Hàm ý" có điều kiện theo dấu của số. Tiêu đề thành "Giá heo và chi phí thức ăn". Khi thiếu dữ liệu, giữ snapshot cũ ghi rõ "Snapshot 23/10/2026" và "Snapshot 6T/2026: BAF xuất bán heo +61%".
- Nội dung tương đương còn ở: số giá heo ở cn-h1/cn-10; BAF +61% ở chLivePlan (cn-60) và Tài chính ngành; nguồn tin cũ vẫn nằm trong HTML làm fallback (id cnHotHogSrc). "Mã chịu tác động" bỏ, ảnh hưởng từng mã xem tab Tài chính ngành.

## 2. Khối nguồn kỹ thuật cn-90 (index.html cuối trang)
- Không xóa chữ: tiêu đề `<h3>` thành `<summary>` của `<details>` đóng sẵn; toàn bộ đoạn script/đường dẫn giữ nguyên bên trong. Lý do: thông tin kỹ thuật lặp nguồn từng chart. Khôi phục: bỏ thẻ details.

## 3. Nhãn chuỗi giá heo (không xóa chữ, sửa cho đúng định nghĩa)
- "nghìn đ/kg · bình quân tháng · WiData" (cn-10) -> "... giá phiên cuối tháng ...". Legend "Giá heo hơi bình quân tháng" -> "Giá heo hơi cuối tháng"; legend cn-41 tương tự; tiêu đề cn-d2 "Biên gộp so với giá heo bình quân quý" -> "... giá heo (TB 3 giá cuối tháng của quý)"; legend/cột bảng "Giá heo BQ quý" -> "Giá heo TB 3 giá cuối tháng của quý". Lý do: chuỗi agri-public-data hog là giá phiên cuối tháng (kiểm 2026-10: 44,5 = điểm 31/10 trong khi trung bình 29 điểm tháng = 50,678).
- Đoạn nguồn cn-10: "${tháng} là bình quân các phiên đã có trong tháng, chưa phải số cả tháng" -> "là giá phiên mới nhất đã có trong tháng ... cũng nằm trong bình quân 12 tháng và đường mùa vụ năm hiện tại" (câu cũ sai định nghĩa).

## 4. Ô số đầu trang
- spk-hog: nhãn cũ "T12/26 · -21% so cùng kỳ" (so tháng chưa hết với giá cuối T12/2025 như số cả tháng) -> "phiên 09/12/2026 (tháng chưa hết)", "-21% so giá cuối T12/2025". Số không đổi.
- spk-soy: IMF/FRED -> Pink Sheet (xem changes.md F3). Số cũ T10/2026 488 (+53%); số mới T11/2026 450 (+9,5%). Chuỗi IMF còn nguyên trong data/agri-public-data.json.

## 5. Ứng viên chưa tinh gọn (cần người duyệt)
- livestock-policy khối chữ chính sách: chưa đọc đủ để rút gọn, không đụng.
- chLivePlan: giữ (số kế hoạch doanh nghiệp), chỉ ghi thêm cơ sở số BCTC.
