# Kiểm kê IIP (chỉ số sản xuất công nghiệp) — NSO, cả nước (lập 07/12/2026)

Phạm vi: cả nước (geography VN). Chỉ tiêu: `IIP_TOTAL` (toàn ngành công nghiệp), `IIP_MANUFACTURING` (chế biến, chế tạo); YoY % so cùng kỳ năm trước, đúng như công bố (không tự tính từ chỉ số cấp). Không dùng IIP để ước tính điện.

## Nguồn và cách lấy
- NSO đăng mỗi tháng một bài "Chỉ số sản xuất công nghiệp tháng X năm Y" tại https://www.nso.gov.vn/iip-vi/ (17 trang, kèm file .xlsx đính kèm từng bài). URL bài dạng `https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/<năm>/<tháng đăng>/chi-so-san-xuat-cong-nghiep-thang-<..>-nam-<..>/`. Ngày đăng thường là ngày 03 của tháng sau (T11/2026 đăng 03/12/2026).
- Đã mở trực tiếp trên NSO và đối chiếu: T11/2026 (toàn ngành 18,6%; chế biến chế tạo 19,3%) và T10/2026 (15,0%; 15,7%). Hai tháng này ghi là số ƯỚC TÍNH (`PRELIMINARY`), publication_date 03/12/2026 và 03/11/2026.
- 93 tháng còn lại (01/2019–09/2026): lấy từ WiData (`wi_data_macro`, bảng 38 "IIP", chỉ tiêu 202891 toàn ngành, 202899 chế biến chế tạo; YoY monthly), đây là phiên bản MỚI NHẤT (đã điều chỉnh) của số NSO, truy cập 07/12/2026. Chưa mở từng bài NSO của các tháng này, nên `source_url` chỉ trỏ trang danh mục NSO, `source_quote` ghi truy vấn WiData, `publication_date` = null (id dùng hậu tố UNKNOWN), `data_status` = ACTUAL theo nghĩa "số mới nhất đang có" (không xác nhận được là số chính thức cuối cùng). Cần đối chiếu từng bài NSO/.xlsx nếu muốn số ước tính ban đầu từng tháng.
- Một số giá trị WiData có nhiều chữ số lẻ (vd 14,17001) do WiData tính/làm tròn từ chỉ số; đã làm tròn 2 chữ số, có thể lệch 0,01 so với bài NSO (một chữ số thập phân).

## Kiểm kê theo năm (tháng)
| Năm | Toàn ngành | Chế biến, chế tạo | Ghi chú |
|---|---|---|---|
| 2019 | 12/12 | 12/12 | WiData |
| 2020 | 12/12 | 12/12 | WiData; T1-T2/2020 chịu hiệu ứng Tết, T4/2020 giãn cách COVID |
| 2021 | 12/12 | 12/12 | WiData |
| 2022 | 12/12 | 12/12 | WiData |
| 2023 | 12/12 | 12/12 | WiData |
| 2024 | 12/12 | 12/12 | WiData |
| 2025 | 12/12 | 12/12 | WiData |
| 2026 | 11/11 (T1–T11) | 11/11 | T10, T11 đối chiếu NSO (ước tính); T12/2026 chưa công bố (dự kiến 03/01/2027) |

Tháng thiếu: không có trong 01/2019–11/2026 (95 tháng x 2 chỉ tiêu = 190 bản ghi).

## Chưa thu thập / hạn chế
- Số QUÝ: NSO có công bố IIP quý trong báo cáo kinh tế xã hội quý nhưng chưa lấy; không dựng quý từ tháng. Không có bản ghi QUARTERLY.
- Số điều chỉnh (revision): mới chỉ lưu một phiên bản mỗi tháng (revision_id = 1). Bài T10/2026 ghi 15,0%/15,7% (ước tính) và WiData hiện 14,98/15,73 nên chưa thấy điều chỉnh đáng kể; chưa có ví dụ điều chỉnh khác biệt được kiểm chứng. NSO không nêu năm gốc hay đổi phương pháp trong hai bài đã mở; chưa tra cứu việc đổi năm gốc (NSO từng chuyển năm gốc IIP, cần kiểm tra thêm nếu muốn nối chuỗi so sánh mức chỉ số).
- IIP địa phương (Hà Nội, TP.HCM...): NSO/Cục thống kê tỉnh có công bố riêng, chú thích [1] trong bài tháng nêu một số địa phương theo tháng; chưa thu thập (không bắt buộc).
- WebFetch không đọc được file .xlsx đính kèm của bài NSO.
