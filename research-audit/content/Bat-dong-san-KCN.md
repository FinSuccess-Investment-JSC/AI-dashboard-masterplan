# Content log: Bat-dong-san-KCN (đợt 2)

Không xóa chart, bảng dữ liệu, nguồn, cảnh báo. Chỉ các thay đổi chữ sau.

| # | Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu | Khôi phục |
|---|---|---|---|---|---|
| 1 | `Bat-dong-san-KCN/app/kcn-charts.js` insight `chKcnRent` (markup đã gỡ khỏi DOM, là fallback) | "Giá thuê đất miền Nam cao hơn miền Bắc khoảng 35% và tăng chậm hơn, trong khi lấp đầy cũng cao hơn (76% so với 64%): cầu miền Nam bị giới hạn bởi quỹ đất, miền Bắc bị giới hạn bởi cung mới. Đây là giá chào, không phải giá ký thực tế." | Số cứng đã cũ (dữ liệu hiện Nam 75,8%, Bắc 65,0%; 64% là Q2), nhận định nhân quả không kiểm chứng | Chart "Nguồn cung và lấp đầy" (kcn-su-occ / kcn-mk-supply) và ma trận kcn-re-power vẫn đọc số động; câu mới giữ cảnh báo "giá chào" | git diff của file |
| 2 | `kcn-charts.js` insight `chFdiMfg` (markup đã gỡ) | "...FDI nhóm này là chỉ báo cầu sớm 2–6 quý trước khi doanh nghiệp KCN ghi doanh thu bàn giao đất." | Viết như kết luận trong khi kiểm định 0/42 supported | Câu mới: "được giả thuyết... kiểm định ở tab Chu kỳ chưa xác nhận độ trễ" | git diff |
| 3 | `scripts/cycle_configs/kcn.py` note `fdi_registered_ttm`, driver `d_fdi_commit`, meta_notes | "Giả thuyết dẫn doanh thu KCN khoảng 5-6 quý..." / "Vốn FDI đăng ký là tín hiệu sớm của cầu thuê đất KCN" | Thêm phạm vi (toàn nền kinh tế, gồm TP.HCM, góp vốn) và "kiểm định chưa xác nhận" (không ghi p để khỏi lỗi thời; số nằm ở validation) | Thêm, không bỏ ý cũ | git diff |
| 4 | `index.html` dòng 128, 142, 267 | "25/11/2026", "rà 25/11/2026" | Ngày cũ hơn dữ liệu (workbook build 04/12, HSC 01/12, BCTC 10/12) | Ngày mới | git diff |

Không thực hiện (giữ nguyên, có lý do):
- C1 bảng kcn-03 (Doanh nghiệp theo dõi và biến quyết định): là bảng doanh nghiệp với cột "biến quyết định" riêng, không lặp nguyên văn Explorer/Tài chính ngành, theo quy tắc không xóa bảng doanh nghiệp.
- C2 dataline Bắc 9T/2026 trong kcn-workspace.js: có nguồn, kỳ; con số trùng news.json nhưng chuyển vào dữ liệu cần sửa builder workbook (ngoài phạm vi an toàn). Giữ.
- C4 chart-sub dài: không tìm thấy câu trùng nguyên văn đủ rõ để gọn mà không mất cảnh báo; giữ.
- Kết luận/catalyst: các thẻ kcn-insights là luật có bằng chứng và ngưỡng hiển thị (quan sát có số -> hàm ý), không viết lại.
- F16 sector-assessment rỗng: cần chủ sở hữu duyệt, không tự điền.
