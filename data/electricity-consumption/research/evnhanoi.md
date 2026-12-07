# Kiểm kê EVNHANOI (Tổng công ty Điện lực TP. Hà Nội) — điện thương phẩm

Ngày khảo sát: 07/12/2026. File thô: `raw/evnhanoi.json` (8 bản ghi). Scope `BASELINE` (chưa phát hiện thay đổi địa bàn).

## Kết luận ngắn

- evnhanoi.vn là ứng dụng Angular; dữ liệu tin lấy từ `https://apicskh.evnhanoi.vn/api/PublicNews/GetNewsByCategoryKey` và `GetNewsDetailByNewsKey` (API công khai, không cần đăng nhập; trang gốc `evnhanoi.vn/api/...` trả HTML). Đã duyệt toàn bộ các mục: `tin-hoat-dong` (1.796 bài), `dang-bo-evnhanoi`, `tiet-kiem-dien`, `tri-an-khach-hang`, `chuyen-doi-so-trong-evnhanoi`, `van-hoa-doanh-nghiep`, `hoat-dong-vi-cong-dong`, `tin-chuyen-nganh` (3.953 bài, tin EVN cấp tập đoàn); mục "Thông cáo báo chí" (`infomation/thong-cao-bao-chi`) trả danh sách rỗng qua API. Đã tải và quét toàn văn 2.190 bài (tin-hoat-dong, đảng bộ, tiết kiệm điện) tìm "điện thương phẩm".
- EVNHANOI **không công bố thông cáo SXKD hằng tháng/quý**. Số điện thương phẩm chỉ xuất hiện ở **báo cáo tổng kết năm** và hiếm hoi nửa năm. **Không có breakdown theo thành phần kinh tế bằng GWh hay %** (chỉ có câu định tính "sản lượng điện sinh hoạt chiếm trên 53%/55% sản lượng điện của EVNHANOI", ví dụ bài 12449, 13634, 16613, 22597, 24395, 29284, 32052; là cận dưới, thay đổi theo bài, **không nạp** thành SHARE vì không có giá trị điểm).
- Các bài "Tình hình hoạt động tháng ..." trong mục tin chuyên ngành là bản sao tin EVN toàn quốc; không dùng cho EVNHANOI.

## Bản ghi đã nạp

| Kỳ | Dạng | Ghi chú |
|---|---|---|
| Năm 2021 | 20.674,88 triệu kWh, +3,2% | bài 05/01/2022 |
| 6T/2022 (lũy kế) | 10.026,40 triệu kWh, +1,67% | bài 26/08/2022 |
| Năm 2023 | 23,819 tỷ kWh, +7,05% | bài 04/01/2024 |
| Năm 2024 | "trên 26.500 triệu kWh" (PRELIMINARY, cận dưới) | bài 09/01/2025; "tăng trên 11%" không nạp (cận dưới) |
| Năm 2025 | chỉ YoY +3,13% (PRELIMINARY) | bài 30/12/2025: nguồn ghi "ước đạt trên 26,5 triệu kWh" (thiếu đơn vị tỷ) nên **không nạp sản lượng** |

Khoảng thiếu: 2019, 2020, 2022 (cả năm), mọi tháng/quý 2019–2026, 6T/2023–2026. Không suy số 2022 từ YoY 2023 (không suy ngược).

## Số không nhất quán

- Bài 2025 (nền 2024) hàm ý 2024 ≈ 25,7 tỷ kWh (26,5/1,0313) nhưng bài 2024 ghi "trên 26.500 triệu kWh". Chưa giải thích được; ghi nhận, không sửa.
- Một số báo (không phải evnhanoi.vn) đưa số tháng 6/2025 "2.537,09 triệu kWh" và lũy kế 6T/2025 "12.343 triệu kWh, giảm 5,1%", mâu thuẫn quy mô với số năm 26,5 tỷ kWh; chưa tìm được nguồn gốc EVNHANOI → **không nạp**; cần người dùng quyết định có tin hay không các số báo này.
- Ngoài ra bài báo ngày 2026 nêu kế hoạch Hà Nội "trên 30 tỷ kWh" năm 2026, "52,1 tỷ kWh" năm 2030: kế hoạch, không nạp. Bài 32557 ghi chỉ tiêu 2030 "38,73–43,05 tỷ kWh".

## Phạm vi / thay đổi địa bàn

Hà Nội không thuộc diện sáp nhập tỉnh/thành 2025 và không tìm thấy bài nào của EVNHANOI nêu thay đổi địa bàn quản lý lưới điện sau 2025. Giữ scope `BASELINE`. EVNHANOI là địa bàn tổng công ty điện lực, chưa chắc trùng 100% địa giới thành phố (bài 25642 nhắc mở rộng địa giới 2008, trước kỳ nghiên cứu). Không có nguồn để khẳng định "toàn thành phố" nên đừng gán `VN`/tỉnh.

## Tài liệu đã mở

`https://evnhanoi.vn/cms/news/evnhanoi-la-co-dau-trong-tap-doan-dien-luc-viet-nam` · `.../cac-don-vi-to-chuc-hoi-nghi-tong-ket-cong-tac-san-xuat-kinh-doanh-6-thang-dau-nam-2022` · `.../evnhanoi-tong-ket-danh-gia-cong-tac-san-xuat-kinh-doanh-nam-2023-va-trien-khai-nhiem-vu-ke-hoach-nam-2024` · `.../...-nam-2024-va-trien-khai-nhiem-vu-ke-hoach-nam-2025` · `.../...-nam-2025-va-trien-khai-nhiem-vu-ke-hoach-nam-2026` · `.../evnhanoi-nhin-lai-nam-2024` (không có số thương phẩm) · bài 34557 (không có số).
Danh mục menu: `https://apicskh.evnhanoi.vn/api/PublicNews/GetMenu`. Trang chính `https://evnhanoi.vn/` (SPA).
