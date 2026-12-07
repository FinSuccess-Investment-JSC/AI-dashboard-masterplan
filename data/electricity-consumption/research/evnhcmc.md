# Kiểm kê EVNHCMC (Tổng công ty Điện lực TP. Hồ Chí Minh) — điện thương phẩm

Ngày khảo sát: 07/12/2026. File thô: `raw/evnhcmc.json` (76 bản ghi). Scope `BASELINE` (địa bàn TP.HCM cũ, đến 30/06/2025) và `2025-07` (TP.HCM mới, từ 01/07/2025).

## Kết luận ngắn

- EVNHCMC có **thông cáo báo chí hằng tháng** về kết quả SXKD (mục "Thông báo từ EVNHCMC", `https://www.evnhcmc.vn/Tct/TruyenThong/45`, và `/Tintuc`). Chuỗi tháng khá đều từ 02/2024 đến 10/2026. Nhưng **chỉ có tổng điện thương phẩm** (kèm điện nhận, Pmax, điện tiết kiệm, số khách hàng). **Không có thương phẩm theo thành phần kinh tế**.
- Chỉ có tỷ trọng theo **số khách hàng** (sinh hoạt/ngoài sinh hoạt, ví dụ 91,42% / 8,58% tháng 10/2026), không phải điện năng; không nạp.
- Các bản thông cáo của EVN (tin sao chép) nêu tăng trưởng điện theo thành phần ở cấp toàn EVN (ví dụ T10/2024: công nghiệp-xây dựng +10,53%, thương mại-dịch vụ +11,9%, sinh hoạt +9,88%; 9T/2024 tương tự) — đó là số toàn tập đoàn, **không** nạp vào EVNHCMC.
- Báo cáo tuần "Tình hình cung cấp điện khu vực TP.HCM" (`https://www.evnhcmc.vn/Tct/ThongTinDoanhNghiep/ketQua`, từ 12/2023) là **điện cung cấp/điện nhận** (gồm tổn thất), không phải thương phẩm → không nạp.
- Trước 02/2024 trên website chỉ có số năm 2023 (28,56 tỷ kWh) và số dự ước 14/12/2023; không có chuỗi tháng 2019–2023.

## Phủ chuỗi

Tháng đơn kỳ (nhóm TOTAL): 02/2024, 03/2024, 04/2024, 05/2024, 07/2024, 08/2024, 09/2024, 10/2024; 02/2025, 03/2025 (hai số), 04/2025, 05/2025; 07/2025 (tổng + phần TP.HCM cũ), 08/2025, 09/2025, 10/2025; 01/2026, 03/2026, 04/2026, 05/2026, 07/2026 (hai số), 08/2026, 09/2026, 10/2026.
Lũy kế: 3T/2024, 6T/2024, 3T/2025, 6T/2025, 3T/2026, 6T/2026 (ba số), 7T/2026, 9T/2026 (ước), 10T/2026 (ước).
Năm: 2023 (hai số), 2024, 2025 (ba số).
YoY công bố: lưu cùng bản ghi sản lượng khi nguồn có.

Khoảng thiếu: toàn 2019–2023 (trừ tổng năm 2023); T1/2024, T6/2024, T11–T12/2024 (chỉ có năm 2024); T1/2025, T6/2025 (có lũy kế 6T), T11–T12/2025 (chỉ có năm); T2/2026, T6/2026 (có lũy kế 6T); T11/2026 (thông cáo chưa đăng, thường ~10 của tháng sau). Pipeline có thể suy tháng 6/2024 (6T trừ 5T cần YTD 5T: **không có**) → vẫn thiếu; không suy ngược.

## Đối chiếu / số khác nhau (ghi cả hai, `revision_id` tăng theo ngày đăng)

- T3/2025: 2.696 triệu kWh (+2,77%, bài hội nghị 02/04/2025, `Tintuc/chitiet/628`, rev 1) và 2.665,67 triệu kWh (+1,6%, thông cáo 11/04/2025, `TruyenThong_chitiet/118213`, rev 2). Lũy kế 3T/2025 6.947 triệu kWh chỉ có ở bản đầu.
- 6T/2026: 29,27 tỷ kWh (+7,35%, 02/07/2026), 29,36 tỷ (+7,68%, 08/07/2026), 29.358,4 triệu kWh (+7,4%, thông cáo 16/07/2026).
- T7/2026: 5.357,2 triệu kWh (thông cáo 14/08/2026) và 5.352 (ước, +8,18%, bài 20/08/2026).
- Năm 2025: 43,27 tỷ (+0,5%, 05/12/2025), 43,40 tỷ (+0,77%, 31/12/2025), 43,6 tỷ (+1,23%, thông cáo 08/01/2026). Đều là "toàn địa bàn TP.HCM mới" theo bài 17/03/2026; thực tế năm 2025 gồm nửa đầu theo địa bàn cũ và nửa sau địa bàn mới, nên số năm 2025 gán scope `2025-07` (như nguồn mô tả) và không dùng để so với 2024 (scope `BASELINE`) — chỉ dùng YoY công bố.
- Lũy kế 3T/2024: nguồn ghi "7.003,84 tỷ kWh" (nhầm đơn vị); đã hiểu là triệu kWh (T3/2024 là 2,623 tỷ kWh), ghi chú trong `source_quote`.
- T1/2026: thông cáo ghi điện thương phẩm tháng 1 (4.749,31) **trùng đúng** số điện nhận (4.749,31) → nghi sao chép; đã nạp nhưng nên rà trước khi vẽ (tổng 3T 13,32 tỷ cho phép kiểm tra chéo: T1 + T2 + 5.097 = 13.320 → T2 ≈ 3.474, hợp lý với Tết).
- Kiểm tra chéo: T9/2026 5.030,7 / T9/2025 4.599 = +9,4% khớp; T10/2026 5.314,7 / 4.917,4 = +8,08% khớp (+8,1%); 6T + T7/2026 = 34.715,6 ≈ 34.710 (số ước 7T). Quy đổi nền: Q1/2026 +4,9% so với nền 2025 đã quy đổi theo địa bàn mới (13,32 tỷ / 1,049 ≈ 12,70 tỷ) trong khi số công bố cùng kỳ 2025 theo địa bàn cũ là 6,947 tỷ (3T) → không thể so thẳng.

## Thay đổi địa bàn / hợp nhất (sáp nhập hành chính 2025)

- **01/07/2025**: EVNHCMC tiếp nhận CTĐL Bình Dương và CTĐL Bà Rịa – Vũng Tàu từ EVNSPC, tổ chức lại thành 15 CTĐL khu vực (địa bàn Bình Dương cũ: Bình Dương, Thuận An, Bến Cát; Bà Rịa – Vũng Tàu cũ: Vũng Tàu, Đất Đỏ; TP.HCM cũ: 10 CTĐL). Nguồn: `https://www.evnhcmc.vn/Tintuc/chitiet/1659` (13/11/2026), `https://www.evnhcmc.vn/Tintuc/chitiet/1146` (28/01/2026: "hoàn tất việc tiếp nhận, sắp xếp ... sau sáp nhập tỉnh Bình Dương và Bà Rịa – Vũng Tàu").
- Thông cáo 6T/2025 ghi "trước sáp nhập địa giới hành chính" (`TruyenThong_chitiet/118299`); thông cáo T7/2025 ghi sản lượng "sau sáp nhập" và tách: TP.HCM cũ 2.629,3 + Bình Dương/BR-VT cũ 2.318,3 = 4.947,6 triệu kWh (`TruyenThong_chitiet/118302`). Đã nạp phần TP.HCM cũ (2.629,3, scope `BASELINE`, id có hậu tố `|legacy-HCMC-area`) để có điểm so sánh cùng phạm vi cũ; phần 2.318,3 chỉ ghi ở đây (không có geography riêng).
- Hệ quả: sản lượng EVNHCMC tăng ~1,9 lần từ 07/2025 (2,7 → 5,0 tỷ kWh/tháng). **Không nối chuỗi/YoY/MoM xuyên 07/2025.** YoY tính được trong scope `2025-07` từ 07/2026 (nền 07/2025 trở đi); T1–T6/2026 chỉ có YoY công bố.
- `geography.json` cần dòng scope `2025-07` cho EVNHCMC (hiện cảnh báo thiếu).

## Tài liệu đã mở

Danh mục: `https://www.evnhcmc.vn/Tintuc` (194 trang, 1.547 bài, POST `/Tintuc/ds_tintuc`), `https://www.evnhcmc.vn/Tct/TruyenThong/45` (POST `/Tct/ds_truyenThong`, 7 trang) và mục 20, 43, 16.
Thông cáo (`https://www.evnhcmc.vn/Tct/TruyenThong_chitiet/<id>`): 118055, 118088, 118100, 118107, 118112, 118120, 118129, 118173, 118195, 118213, 118221, 118236, 118299, 118302, 118308, 118329, 118358, 118368, 118378, 118386, 118390, 118396, 118401, 118403, 118408, 118414, 118428 (cùng các bản EVN sao chép 118113, 118427, 118416, 118413 chỉ để đối chiếu).
Tin (`https://www.evnhcmc.vn/Tintuc/chitiet/<id>`): 122, 152, 212, 234 (trùng 233), 628, 1067, 1109, 1119, 1146, 1241, 1260, 1264, 1281, 1396, 1398, 1409, 1458, 1519, 1564, 1636, 1659.
Báo cáo tuần: `https://www.evnhcmc.vn/Tct/TTDN_chitiet/555` → PDF `https://www.evnhcmc.vn/public/files/TCT/upload_images/vanban/1796608170_TDTT-Tuan-50-2026.pdf` (điện cung cấp 1.248,3 triệu kWh tuần 27/11–03/12/2026; lũy kế 01/01–03/12/2026 56,5 tỷ kWh — điện cung cấp, không dùng).
Số tổng hợp từng công ty điện lực thành viên (Thuận An 4.181,16 triệu kWh... ) trong các bài hội nghị: là đơn vị con, ghi để tham khảo, không nạp.

## Không truy cập được / hạn chế

Không bị chặn bot. Trang `Tct/ThongTinDoanhNghiep/ketQua` nạp bằng JS (đọc qua trình duyệt). Không có PDF báo cáo thường niên theo thành phần.
