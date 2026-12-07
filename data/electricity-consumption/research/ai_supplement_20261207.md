# Kiểm kê điện thương phẩm và IIP Việt Nam

Chốt rà soát ngày 07/12/2026 (giờ Việt Nam).

JSON chứa **427 bản ghi** có nguồn. IIP toàn ngành có **74/95 tháng** và chế biến, chế tạo có **64/95 tháng**. Tổng EVN có **6/53 kỳ kết thúc tháng** trong cửa sổ yêu cầu. Phần điện theo nhóm của các tổng công ty chủ yếu là tỷ trọng và tăng trưởng YoY. Khoảng trống chính vẫn là GWh đơn kỳ theo từng nhóm.

## Quy ước nạp dữ liệu

- JSON giữ đúng bốn khóa gốc. Ô thiếu được ghi `null` trong các bảng kiểm kê bên dưới. Khi dựng bảng kỳ đầy đủ, nối trái các quan sát trong JSON vào lịch kỳ. Một ô chưa có số không tạo bản ghi trong `records` vì mỗi bản ghi phải có ngày công bố, URL và trích dẫn thật.
- `period_end` là cuối kỳ tham chiếu. `MONTHLY + YTD` là một quan sát lũy kế công bố với kỳ kết thúc theo tháng. Tháng 12 trong báo cáo cả năm lưu riêng theo `ANNUAL + SINGLE_PERIOD`. Quý độc lập lưu `QUARTERLY + SINGLE_PERIOD`.
- `SINGLE_PERIOD` và `YTD` lưu trực tiếp theo nội dung. GWh được quy đổi từ kWh công bố. Cách viết “7 tỷ 069 triệu kWh” được biểu diễn bằng 7.069 triệu kWh và có nguyên văn trong trích dẫn. Số tăng/giảm tính bằng kWh và mức điện tiết kiệm được bỏ qua khi đo tổng điện thương phẩm.
- Hai chỉ tiêu IIP có `geography_id = VN`, `metric_type = YOY_GROWTH` và dùng `IIP_TOTAL`, `IIP_MANUFACTURING` trong `customer_segment_id` để lược đồ một tệp phân biệt được hai chuỗi. Các mã này dành riêng cho IIP. Dấu âm thể hiện nguồn viết “giảm”.
- `ACTUAL` dùng khi nguồn báo kết quả thực hiện. `ESTIMATED_BY_SOURCE` dùng khi nguồn viết “ước” hoặc “khoảng”. Bản tin IIP kỳ đầu dùng `PRELIMINARY` nếu câu trích không ghi “ước”. Ngày trong văn bản chính thức có số và chữ ký được dùng khi tài liệu không có ngày đăng riêng. Trích dẫn dùng đoạn liên quan và dấu “…” cho phần lược bớt.
- `revision_id` tăng theo ngày công bố của từng khóa địa bàn, phiên bản phạm vi, nhóm, loại chỉ tiêu và kỳ. Khác độ làm tròn vẫn giữ riêng nếu giá trị công bố khác. Bản đăng lại trùng giá trị được gộp. `source_page` dùng số trang PDF khi xác định được.
- Ưu tiên nguồn công bố và cổng cơ quan quản lý. Một số điểm EVNNPC, EVNCPC được lấy từ bài có ngày đăng của cơ quan nhà nước hoặc ấn phẩm chuyên ngành dẫn trực tiếp báo cáo doanh nghiệp, ví dụ EVNNPC tháng 11/2025. Tên cơ quan đăng và bài gốc được giữ ở từng bản ghi.

## Phạm vi địa bàn

| Mã phạm vi | Diễn giải |
|---|---|
| `PRE_2025_07` | Báo cáo theo hoạt động của tổng công ty trước 01/07/2025. |
| `POST_2025_07` | Báo cáo đơn kỳ sau 01/07/2025 hoặc lũy kế từ đầu năm 2026 theo địa bàn đang quản lý. |
| `TRANSITION_2025_AS_PUBLISHED` | Lũy kế EVNSPC đi qua 01/07/2025, giữ như nguồn công bố. Cách mô tả so sánh cùng kỳ “theo cơ cấu sau sáp nhập” chưa đủ xác nhận toàn bộ tử số tháng 1–6 đã được trình bày lại. |
| `TRANSITION_2025_UNSPECIFIED` | Nguồn có kỳ bao trùm ngày đổi phạm vi và thiếu xác nhận về cách trình bày lại phần đầu năm. |
| `EVNHANOI_CONTINUOUS` | Phạm vi EVNHANOI cho các tài liệu đã thu thập. |
| `EVN_GROUP`, `VN_NATIONAL` | Toàn Tập đoàn EVN và phạm vi quốc gia. IIP thuộc phạm vi quốc gia. |

- Từ 01/07/2025, EVNSPC chuyển Bình Dương và Bà Rịa–Vũng Tàu cho EVNHCMC, chuyển Ninh Thuận cho EVNCPC và tiếp nhận Đắk Nông. Dùng nguồn bàn giao địa bàn để diễn giải sự thay đổi. [Thông cáo EVNSPC](https://evnspc.vn/bai-viet/ARTICLE25080009/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-72025-va-muc-tieu-nhiem-vu-thang-82025)
- Bản kiểm kê ghi `null` cho chuỗi tháng 01–06/2025 được từng tổng công ty công bố lại theo phạm vi mới, theo cả TOTAL và năm nhóm. Các tỷ lệ YoY theo cơ cấu mới đã công bố thiếu mức GWh gốc của kỳ so sánh. [Ví dụ thông cáo EVNSPC tháng 10/2025](https://evnspc.vn/bai-viet/ARTICLE25110082/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-102025-va-muc-tieu-nhiem-vu-thang-112025)

## Điện thương phẩm theo nhóm và tổng công ty

| Tổng công ty | Tháng có TOTAL đơn kỳ | Tháng có TOTAL YTD | GWh đơn kỳ tháng/quý theo 5 nhóm |
|---|---:|---:|---|
| EVNNPC | 18/94 | 23/94 | 4 điểm, 2 kỳ |
| EVNSPC | 16/94 | 17/94 | null |
| EVNCPC | 0/94 | 5/94 | null |
| EVNHCMC | 1/94 | 2/94 | null |
| EVNHANOI | 0/94 | 0/94 | null |

Chuỗi cần thu là 01/2019–10/2026. Cột GWh theo nhóm thống kê các kỳ tháng và quý trong cửa sổ, cho từng mã INDUSTRY_CONSTRUCTION, RESIDENTIAL_ADMIN, COMMERCIAL_SERVICES, AGRICULTURE và OTHER. Các tài liệu đã xác minh cho các nhóm ở tần suất này chủ yếu công bố SHARE hoặc YOY_GROWTH. Một số bài ghi **mức tăng tuyệt đối** bằng kWh, như công nghiệp–xây dựng EVNSPC tháng 9/2024 và lũy kế tháng 3/2025. Mức tăng tuyệt đối có ý nghĩa khác với sản lượng tiêu thụ của nhóm.

Các điểm GWh đơn kỳ xác minh được của EVNNPC là tháng 11/2019 (công nghiệp và xây dựng 3.990 GWh, quản lý tiêu dùng 1.500 GWh) và tháng 11/2020 (lần lượt 4.300 GWh và 1.540 GWh). Các tổ hợp nhóm × kỳ tháng/quý khác giữ `null`. Tổng tháng 11/2019 được nguồn viết là “hơn 5,84 tỷ kWh”, nên ô TOTAL đơn kỳ để `null`. [Nguồn 2019](https://baochinhphu.vn/evnnpc-het-nam-2019-40-khach-hang-khong-dung-tien-mat-thanh-toan-tien-dien-102265463.htm) · [Nguồn 2020](https://baochinhphu.vn/evnnpc-nam-2020-san-luong-dien-thuong-pham-uoc-dat-745-ty-kwh-102284121.htm)

Phụ lục EVNHANOI năm 2022 có **bảng sản lượng GWh theo nhóm**, kỳ năm. Trang 2 ghi Nông Nghiệp 465,12, Công Nghiệp 6.528,65, Thương Nghiệp 1.496,48, Quản lý và tiêu dùng 12.335,83, Hoạt động khác 1.423,74 và tổng 22.249,82 triệu kWh. Trang đầu chỉ ghi tháng 6/2023, để trống ngày. Các dòng này chờ xác minh ngày công bố và phạm vi của các nhãn rút gọn. [Bảng 3, Phụ lục EVNHANOI](https://apicskh.evnhanoi.com.vn/media/ThongTinDoanhNghiep/2023/Phuluc1.pdf#page=2)

Các ô TOTAL đơn kỳ tháng bên dưới ghi số GWh. Chỉ tiêu theo kỳ năm, quý và YTD có trong JSON và bảng kỳ lũy kế.

| Tháng | EVNNPC | EVNSPC | EVNCPC | EVNHCMC | EVNHANOI |
|---|---:|---:|---:|---:|---:|
| 2019-01 | null | null | null | null | null |
| 2019-02 | null | null | null | null | null |
| 2019-03 | null | null | null | null | null |
| 2019-04 | null | null | null | null | null |
| 2019-05 | null | null | null | null | null |
| 2019-06 | null | null | null | null | null |
| 2019-07 | null | null | null | null | null |
| 2019-08 | null | null | null | null | null |
| 2019-09 | null | null | null | null | null |
| 2019-10 | null | null | null | null | null |
| 2019-11 | null | null | null | null | null |
| 2019-12 | null | null | null | null | null |
| 2020-01 | null | null | null | null | null |
| 2020-02 | null | null | null | null | null |
| 2020-03 | null | null | null | null | null |
| 2020-04 | null | null | null | null | null |
| 2020-05 | null | null | null | null | null |
| 2020-06 | null | null | null | null | null |
| 2020-07 | null | null | null | null | null |
| 2020-08 | null | null | null | null | null |
| 2020-09 | null | null | null | null | null |
| 2020-10 | null | null | null | null | null |
| 2020-11 | 6210 | null | null | null | null |
| 2020-12 | null | null | null | null | null |
| 2021-01 | null | null | null | null | null |
| 2021-02 | null | null | null | null | null |
| 2021-03 | null | null | null | null | null |
| 2021-04 | null | null | null | null | null |
| 2021-05 | null | null | null | null | null |
| 2021-06 | null | null | null | null | null |
| 2021-07 | null | null | null | null | null |
| 2021-08 | null | null | null | null | null |
| 2021-09 | null | null | null | null | null |
| 2021-10 | null | null | null | null | null |
| 2021-11 | null | null | null | null | null |
| 2021-12 | null | null | null | null | null |
| 2022-01 | null | null | null | null | null |
| 2022-02 | null | null | null | null | null |
| 2022-03 | null | null | null | null | null |
| 2022-04 | null | null | null | null | null |
| 2022-05 | null | null | null | null | null |
| 2022-06 | null | null | null | null | null |
| 2022-07 | 8014.94 | null | null | null | null |
| 2022-08 | 8120 | null | null | null | null |
| 2022-09 | null | null | null | null | null |
| 2022-10 | null | null | null | null | null |
| 2022-11 | null | null | null | null | null |
| 2022-12 | null | null | null | null | null |
| 2023-01 | null | null | null | null | null |
| 2023-02 | null | 6451 | null | null | null |
| 2023-03 | null | 7069 | null | null | null |
| 2023-04 | null | null | null | null | null |
| 2023-05 | null | null | null | null | null |
| 2023-06 | null | null | null | null | null |
| 2023-07 | null | null | null | null | null |
| 2023-08 | null | null | null | null | null |
| 2023-09 | null | null | null | null | null |
| 2023-10 | null | null | null | null | null |
| 2023-11 | 8222 | null | null | null | null |
| 2023-12 | null | null | null | null | null |
| 2024-01 | null | null | null | null | null |
| 2024-02 | 6277 | null | null | null | null |
| 2024-03 | null | null | null | null | null |
| 2024-04 | null | null | null | null | null |
| 2024-05 | null | null | null | null | null |
| 2024-06 | null | null | null | null | null |
| 2024-07 | 9380 | null | null | null | null |
| 2024-08 | 9480 | null | null | null | null |
| 2024-09 | 8127 | 7578 | null | null | null |
| 2024-10 | null | null | null | null | null |
| 2024-11 | null | null | null | null | null |
| 2024-12 | null | null | null | null | null |
| 2025-01 | null | null | null | null | null |
| 2025-02 | 7160 | null | null | null | null |
| 2025-03 | null | null | null | null | null |
| 2025-04 | 8442 | null | null | null | null |
| 2025-05 | 9104 | null | null | null | null |
| 2025-06 | 9850 | null | null | null | null |
| 2025-07 | 10120 | 5930 | null | null | null |
| 2025-08 | 10280 | 6110 | null | null | null |
| 2025-09 | 9400 | 5700 | null | null | null |
| 2025-10 | null | 5950 | null | null | null |
| 2025-11 | 8500 | 5790 | null | null | null |
| 2025-12 | null | null | null | null | null |
| 2026-01 | null | null | null | null | null |
| 2026-02 | null | 4830 | null | null | null |
| 2026-03 | null | null | null | null | null |
| 2026-04 | null | 6620 | null | null | null |
| 2026-05 | null | 6700 | null | null | null |
| 2026-06 | 10920 | 6320 | null | null | null |
| 2026-07 | null | 6390 | null | null | null |
| 2026-08 | 11053 | 6470 | null | null | null |
| 2026-09 | null | 6130 | null | 5030.7 | null |
| 2026-10 | null | 6420 | null | null | null |

### Kỳ lũy kế và quý còn có dữ liệu

Các tháng không xuất hiện trong bảng có giá trị `null` cho toàn bộ cột YTD. Số kỳ đi qua 01/07/2025 cần đọc cùng `geography_scope_version`.

| Kỳ kết thúc tháng | EVNNPC YTD | EVNSPC YTD | EVNCPC YTD | EVNHCMC YTD | EVNHANOI YTD |
|---|---:|---:|---:|---:|---:|
| 2019-11 | 64520 | null | null | null | null |
| 2020-11 | 68750 | null | null | null | null |
| 2021-09 | 61559 | null | null | null | null |
| 2022-07 | 48600 | null | null | null | null |
| 2022-08 | 56750 | null | null | null | null |
| 2023-02 | null | 11927.4 | null | null | null |
| 2023-03 | null | 19006.4 | null | null | null |
| 2023-06 | 41550 | null | null | null | null |
| 2023-08 | null | 55000 | null | 18800 | null |
| 2023-11 | 83130 | null | null | null | null |
| 2024-02 | 13921 | null | null | null | null |
| 2024-06 | 47654 | 46100 | null | null | null |
| 2024-07 | 57036 | null | null | null | null |
| 2024-08 | 66521 | null | null | null | null |
| 2024-09 | 74649 | 69719 | null | null | null |
| 2025-02 | 14649 | null | null | null | null |
| 2025-04 | 31312 | null | null | null | null |
| 2025-05 | 40420 | null | 10649.9 | null | null |
| 2025-06 | 50270 | 46910 | 13106 | null | null |
| 2025-07 | 60370 | 52850 | null | null | null |
| 2025-08 | 70650 | 59010 | null | null | null |
| 2025-09 | 80050 | 64710 | null | null | null |
| 2025-10 | null | 70660 | null | null | null |
| 2025-11 | 97790 | 76470 | null | null | null |
| 2026-02 | null | 10820 | null | null | null |
| 2026-04 | null | 23850 | null | null | null |
| 2026-05 | null | 30550 | null | null | null |
| 2026-06 | 56410 | 36880 | 14450 | null | null |
| 2026-07 | null | 43270 | 17250 | null | null |
| 2026-08 | 79160 | null | 20091.5 | null | null |
| 2026-09 | 89310 → 89390 | 55879 | null | 45068 | null |

- EVNNPC 2024-01-01 đến 2024-03-31, 21600 GWh. [Nguồn](https://baochinhphu.vn/evnnpc-quy-i-san-luong-dien-thuong-pham-tang-1171-102240417100608539.htm)
- EVNNPC 2025-01-01 đến 2025-03-31, 22889 GWh. [Nguồn](https://npc.com.vn/tin-dien-luc-mien-bac/tong-cong-ty-dien-luc-mien-bac-hoi-nghi-so-ket-quy-i-2025-43763.html)

## Tổng điện thương phẩm toàn EVN

Mẫu số gồm 53 tháng từ 06/2022 đến 10/2026. Các tháng vắng trong bảng đều có TOTAL đơn kỳ và YTD là `null`. Báo cáo năm giữ trong JSON ở tần suất năm. Thông cáo tháng 9 và tháng 10/2026 đã mở công bố điện sản xuất/nhập khẩu và truyền tải.

| Kỳ đến tháng | Đơn kỳ (GWh) | Lũy kế (GWh) |
|---|---:|---:|
| 2023-08 | null | 164660 |
| 2024-06 | null | 135640 |
| 2024-07 | null | 160410 |
| 2026-03 | null | 68470 |
| 2026-06 | null | 151800 |
| 2026-09 | null | 236300 |

## IIP toàn ngành và chế biến, chế tạo

Ô `null` thể hiện chưa xác minh được tăng trưởng YoY đơn tháng và ngày đăng. Một số kỳ chốt quý trên trang chuyên đề NSO tập trung vào số quý hoặc YTD.

| Tháng | Toàn ngành (%) | Chế biến, chế tạo (%) |
|---|---:|---:|
| 2019-01 | 7.9 | 10.1 |
| 2019-02 | 10.3 | 12.8 |
| 2019-03 | 9.1 | 10.3 |
| 2019-04 | 9.3 | 10.5 |
| 2019-05 | 10 | 11.6 |
| 2019-06 | null | null |
| 2019-07 | 9.7 | 10.4 |
| 2019-08 | 10.5 | 10.3 |
| 2019-09 | null | null |
| 2019-10 | 9.2 | 10.8 |
| 2019-11 | 5.4 | 6.5 |
| 2019-12 | null | null |
| 2020-01 | -5.5 | -4.8 |
| 2020-02 | 23.7 | 26.4 |
| 2020-03 | null | null |
| 2020-04 | -10.5 | -11.3 |
| 2020-05 | -3.1 | -2.4 |
| 2020-06 | 7.2 | null |
| 2020-07 | 1.1 | 2.1 |
| 2020-08 | -0.6 | -0.1 |
| 2020-09 | null | null |
| 2020-10 | 5.4 | 8.3 |
| 2020-11 | 9.2 | 11.9 |
| 2020-12 | null | null |
| 2021-01 | 22.2 | 27.2 |
| 2021-02 | -7.2 | -5.8 |
| 2021-03 | null | null |
| 2021-04 | 24.1 | 29.1 |
| 2021-05 | 11.6 | 14.6 |
| 2021-06 | null | null |
| 2021-07 | 2.2 | 2.9 |
| 2021-08 | -7.4 | -9.2 |
| 2021-09 | null | null |
| 2021-10 | -1.6 | -1.6 |
| 2021-11 | 5.6 | 6.4 |
| 2021-12 | null | null |
| 2022-01 | 2.4 | 2.8 |
| 2022-02 | 8.5 | 10 |
| 2022-03 | null | null |
| 2022-04 | 9.4 | 11.3 |
| 2022-05 | 10.4 | 12.1 |
| 2022-06 | null | null |
| 2022-07 | 11.2 | 12.8 |
| 2022-08 | 15.6 | 16.2 |
| 2022-09 | 13 | 12.5 |
| 2022-10 | 6.3 | null |
| 2022-11 | 5.3 | null |
| 2022-12 | null | null |
| 2023-01 | -8 | -9.1 |
| 2023-02 | 3.6 | 3.3 |
| 2023-03 | null | null |
| 2023-04 | 0.5 | null |
| 2023-05 | 0.1 | null |
| 2023-06 | 2.8 | null |
| 2023-07 | 3.7 | 3.6 |
| 2023-08 | 2.6 | null |
| 2023-09 | null | null |
| 2023-10 | 4.1 | null |
| 2023-11 | 5.8 | null |
| 2023-12 | null | null |
| 2024-01 | 18.3 | 19.3 |
| 2024-02 | -6.8 | null |
| 2024-03 | null | null |
| 2024-04 | 6.3 | 7 |
| 2024-05 | 8.9 | 10.6 |
| 2024-06 | 10.9 | 12.6 |
| 2024-07 | 11.2 | 13.3 |
| 2024-08 | 9.5 | 10.6 |
| 2024-09 | 10.8 | 13.1 |
| 2024-10 | 7 | 8.8 |
| 2024-11 | 8.9 | 11.2 |
| 2024-12 | 8.8 | 10.2 |
| 2025-01 | 0.6 | 1.6 |
| 2025-02 | 17.2 | 20 |
| 2025-03 | null | null |
| 2025-04 | 8.9 | 10.8 |
| 2025-05 | 9.4 | 11 |
| 2025-06 | null | null |
| 2025-07 | 8.5 | 9.3 |
| 2025-08 | 8.9 | 9.5 |
| 2025-09 | null | null |
| 2025-10 | 10.8 | 11.4 |
| 2025-11 | 10.8 | 11.8 |
| 2025-12 | 10.1 | 11.9 |
| 2026-01 | 21.5 | 23.6 |
| 2026-02 | 1 | 2.3 |
| 2026-03 | 6.9 | 7.5 |
| 2026-04 | 9.9 | 10 |
| 2026-05 | 8.8 | 9 |
| 2026-06 | 12.7 | 12.6 |
| 2026-07 | 14.5 | 15 |
| 2026-08 | 14.4 | 14.6 |
| 2026-09 | null | null |
| 2026-10 | 15 | 15.7 |
| 2026-11 | 18.6 | 19.3 |

## Trường hợp giữ ngoài chuỗi và lý do

- IIP tháng 09/2026. Tiêu đề ghi tháng Chín, câu chứa 16,7% và 17,1% ghi tháng Sáu. Báo cáo quý cùng ngày nêu số quý III và chín tháng. Kỳ đơn tháng để `null` cho cả hai chỉ tiêu. [Chuyên đề tháng Chín](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/10/chi-so-san-xuat-cong-nghiep-thang-chin-nam-2026/) · [Báo cáo quý III](https://www.nso.gov.vn/bai-top/2026/10/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2026/)
- EVNSPC tháng 02/2025. Dòng lũy kế ghi “13,735,6 tỷ kWh”. Số giữ `null` do dấu phân cách mâu thuẫn. [Thông cáo tháng 02/2025](https://evnspc.vn/bai-viet/ARTICLE25030526/thong-cao-bao-chi-tinh-hinh-san-xuat-kinh-doanh-cua-thang-2-va-muc-tieu-nhiem-vu-trong-thang-32025)
- EVNSPC tháng 03/2025 và 03/2026. Kỳ tham chiếu đọc được nhưng ngày hiển thị không khớp kỳ bài. Cổng CSKH ghi ngày 10/03/2025 cho bài có số lũy kế ba tháng 2025, còn website ghi ngày 10/04/2025 cho bản tin tháng 03/2026. [Bài tháng 03/2025](https://cskh.evnspc.vn/TinTuc/TinTucChiTiet?MaTinBai=2160) · [Bài tháng 03/2026](https://evnspc.vn/bai-viet/ARTICLE26040142/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-032026-va-muc-tieu-nhiem-vu-thang-042026)
- EVN lũy kế tháng 06/2026. Bản tin trước khi hết tháng cho con số khoảng 151,8 tỷ kWh. Báo cáo sau kỳ ghi “trên 152,5 tỷ kWh”, là ngưỡng dưới. JSON giữ ước tính 151,8 tỷ kWh với trạng thái của nguồn. [Công bố sau kỳ](https://www.evn.com.vn/d/vi-VN/news/EVN-dam-bao-cung-ung-dien-6-thang-dau-nam-chu-dong-chuan-bi-cho-nam-2027-0-0-508841)
- EVNHANOI. Nhiều thông cáo PDF công bố số tháng và lũy kế nhưng không có ngày đăng đầy đủ trong tài liệu hoặc trang đính kèm đã xác minh. Ví dụ tháng 10/2025 công bố 2.293,74 và lũy kế 22.649,28 triệu kWh, tháng 03/2026 công bố 2.121,91 và lũy kế 5.914,94 triệu kWh. [PDF tháng 10/2025](https://apicskh.evnhanoi.vn/media/ThongCaoBaoChi/2025/TCBC%20T10%202025.pdf#page=1) · [PDF quý I/2026](https://apicskh.evnhanoi.vn/media/ThongCaoBaoChi/2026/TTr%20TCBC%20Qu%C3%AD%20I_2026.pdf#page=1)
- EVNSPC công bố một vài tỷ lệ bỏ ký hiệu phần trăm, ví dụ 56,68 ở cơ cấu lũy kế tháng 11/2025. Chỉ các số có biểu thị đơn vị rõ được nạp. [Thông cáo tháng 11/2025](https://evnspc.vn/bai-viet/ARTICLE25120204/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-112025-va-muc-tieu-nhiem-vu-thang-122025)

## URL đã mở và giới hạn truy cập

### Nguồn của các bản ghi đã nạp

- [EVNCPC: Chủ động ứng phó mùa mưa bão, đảm bảo hệ thống điện vận hành ổn định](https://amp.congthuong.vn/evncpc-chu-dong-ung-pho-mua-mua-bao-dam-bao-he-thong-dien-van-hanh-on-dinh-472655.html)
- [Báo cáo đánh giá kết quả thực hiện kế hoạch sản xuất kinh doanh năm 2020, văn bản 4287/EVNHANOI-KH](https://apicskh.evnhanoi.vn/media/ThongTinDoanhNghiep/2021/BC%20%C4%91%C3%A1nh%20gi%C3%A1%20v%E1%BB%81%20KQ%20th%E1%BB%B1c%20hi%E1%BB%87n%20KH%20SXKD%20n%C4%83m%202020%20%28CV%204287%29.pdf#page=2)
- [EVNHCMC vào top 50 bảng xếp hạng lưới điện thông minh trên thế giới](https://baochinhphu.vn/evnhcmc-vao-top-50-bang-xep-hang-luoi-dien-thong-minh-the-gioi-102230208122030725.htm)
- [EVNNPC: 9 tháng, sản lượng điện thương phẩm đạt trên 61,5 tỷ kWh](https://baochinhphu.vn/evnnpc-9-thang-san-luong-dien-thuong-pham-dat-tren-615-ty-kwh-102302342.htm)
- [EVNNPC: Hết năm 2019, 40% khách hàng không dùng tiền mặt thanh toán tiền điện](https://baochinhphu.vn/evnnpc-het-nam-2019-40-khach-hang-khong-dung-tien-mat-thanh-toan-tien-dien-102265463.htm)
- [EVNNPC: Năm 2020, sản lượng điện thương phẩm ước đạt 74,5 tỷ kWh](https://baochinhphu.vn/evnnpc-nam-2020-san-luong-dien-thuong-pham-uoc-dat-745-ty-kwh-102284121.htm)
- [EVNNPC: Quý I, sản lượng điện thương phẩm tăng 11,71%](https://baochinhphu.vn/evnnpc-quy-i-san-luong-dien-thuong-pham-tang-1171-102240417100608539.htm)
- [EVNNPC:7 tháng, sản lượng điện thương phẩm tăng 13,86 so với cùng kỳ](https://baochinhphu.vn/evnnpc7-thang-san-luong-dien-thuong-pham-tang-1386-so-voi-cung-ky-102240813105330046.htm)
- [EVNNPC:Sản lượng điện thương phẩm 11 tháng đạt 83,13 tỷ kWh](https://baochinhphu.vn/evnnpcsan-luong-dien-thuong-pham-11-thang-dat-8313-ty-kwh-102231215150016634.htm)
- [Trung tâm CSKH Điện lực miền Nam](https://cskh.evnspc.vn/TinTuc/TinTucChiTiet?LoaiTinBai=ALL&MaTinBai=2981)
- [Trung tâm CSKH Điện lực miền Nam](https://cskh.evnspc.vn/TinTuc/TinTucChiTiet?MaTinBai=1360)
- [Công tác kinh doanh và dịch vụ khách hàng EVN năm 2024 đạt nhiều kết quả tích cực](https://evn.com.vn/d/vi-VN/news/Cong-tac-kinh-doanh-va-dich-vu-khach-hang-EVN-nam-2024-dat-nhieu-ket-qua-tich-cuc-60-3557-500644)
- [EVN đảm bảo cung ứng điện, chủ động ứng phó rủi ro trong quý I](https://evn.com.vn/d/vi-VN/news/EVN-dam-bao-cung-ung-dien-chu-dong-ung-pho-rui-ro-trong-quy-I-0-0-507464)
- [EVNCPC chủ động đảm bảo cung ứng điện mùa nắng nóng 2025](https://evn.com.vn/d/vi-VN/news/EVNCPC-chu-dong-dam-bao-cung-ung-dien-mua-nang-nong-2025-60-3557-503354)
- [EVNCPC quyết tâm hoàn thành toàn diện kế hoạch năm 2026](https://evn.com.vn/d/vi-VN/news/EVNCPC-quyet-tam-hoan-thanh-toan-dien-ke-hoach-nam-2026-60-12-508853)
- [EVNNPC: Dồn lực công tác đầu tư xây dựng, tăng tốc về đích các chỉ tiêu năm 2026](https://evn.com.vn/d/vi-VN/news/EVNNPC-Don-luc-cong-tac-dau-tu-xay-dung-tang-toc-ve-dich-cac-chi-tieu-nam-2026-60-3557-509812)
- [EVNNPC duy trì đà tăng trưởng, bảo đảm cung ứng điện những tháng cuối năm](https://evn.com.vn/d/vi-VN/news/EVNNPC-duy-tri-da-tang-truong-bao-dam-cung-ung-dien-nhung-thang-cuoi-nam-60-3557-509646)
- [Hội nghị Người lao động EVNCPC: Phát huy dân chủ, đoàn kết, nỗ lực hoàn thành tốt nhiệm vụ trong giai đoạn mới](https://evn.com.vn/d/vi-VN/news/Hoi-nghi-Nguoi-lao-dong-EVNCPC-Phat-huy-dan-chu-doan-ket-no-luc-hoan-thanh-tot-nhiem-vu-trong-giai-doan-moi-60-12-509344)
- [Nửa đầu năm 2025, EVNCPC giữ vững nhịp tăng trưởng, hiệu quả vận hành](https://evn.com.vn/d/vi-VN/news/Nua-dau-nam-2025-EVNCPC-giu-vung-nhip-tang-truong-hieu-qua-van-hanh-60-3557-503828)
- [6 tháng đầu năm 2023, EVNNPC vượt khó hoàn thành các chỉ tiêu, nhiệm vụ được giao](https://evn.com.vn/d6/news/6-thang-dau-nam-2023-EVNNPC-vuot-kho-hoan-thanh-cac-chi-tieu-nhiem-vu-duoc-giao-0-14-121089.aspx)
- [EVN khai mạc Hội nghị Tổng kết công tác năm 2022, triển khai nhiệm vụ năm 2023](https://evn.com.vn/d6/news/EVN-khai-mac-Hoi-nghi-Tong-ket-cong-tac-nam-2022-trien-khai-nhiem-vu-nam-2023-0-12-85625.aspx)
- [Tình hình hoạt động tháng 07 năm 2024 và mục tiêu, nhiệm vụ công tác tháng 08/2024](https://evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-07-nam-2024-va-muc-tieu-nhiem-vu-cong-tac-thang-082024-66-142-125434.aspx)
- [Thông cáo báo chí](https://evnspc.vn/bai-viet/ARTICLE23030107/tong-cong-ty-dien-luc-mien-nam-thong-cao-bao-chi-thang-2?ArticleID=F02WEB-202411-0000000000005)
- [lanh-dao-tap-doan-lam-viec-voi-evnspc-ve-ket-qua-sxkd-6-thang-dau-nam-2024](https://evnspc.vn/bai-viet/ARTICLE24070258/lanh-dao-tap-doan-lam-viec-voi-evnspc-ve-ket-qua-sxkd-6-thang-dau-nam-2024)
- [Thông cáo báo chí](https://evnspc.vn/bai-viet/ARTICLE24100158/tcbc-tinh-hinh-san-xuat-kinh-doanh-9-thang-dau-nam-2024)
- [Thông cáo báo chí](https://evnspc.vn/bai-viet/ARTICLE25070045/tcbc-tinh-hinh-sxkd-6-thang-dau-nam-muc-tieu-nhiem-vu-6-thang-cuoi-nam-2025?ArticleID=F02WEB-201906-00000037)
- [Thông cáo báo chí](https://evnspc.vn/bai-viet/ARTICLE25080009/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-72025-va-muc-tieu-nhiem-vu-thang-82025?ArticleID=F02WEB-202411-0000000000005)
- [Thông cáo báo chí](https://evnspc.vn/bai-viet/ARTICLE25090081/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-82025-va-muc-tieu-nhiem-vu-thang-92025)
- [Thông cáo báo chí](https://evnspc.vn/bai-viet/ARTICLE25100098/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-92025-va-muc-tieu-nhiem-vu-thang-102025)
- [Thông cáo báo chí](https://evnspc.vn/bai-viet/ARTICLE25110082/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-102025-va-muc-tieu-nhiem-vu-thang-112025)
- [Thông cáo báo chí](https://evnspc.vn/bai-viet/ARTICLE25120204/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-112025-va-muc-tieu-nhiem-vu-thang-122025)
- [tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-022026-va-nhiem-vu-cong-tac-thang-032026](https://evnspc.vn/bai-viet/ARTICLE26030123/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-022026-va-nhiem-vu-cong-tac-thang-032026)
- [TCBC: TÌNH HÌNH SẢN XUẤT KINH DOANH THÁNG 04/2026 VÀ MỤC TIÊU, NHIỆM VỤ THÁNG 05/2026](https://evnspc.vn/bai-viet/ARTICLE26050053/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-042026-va-muc-tieu-nhiem-vu-thang-052026)
- [Thông cáo báo chí](https://evnspc.vn/bai-viet/ARTICLE26060248/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-052026-va-muc-tieu-nhiem-vu-thang-062026)
- [tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-062026-va-muc-tieu-nhiem-vu-thang-072026](https://evnspc.vn/bai-viet/ARTICLE26070136/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-062026-va-muc-tieu-nhiem-vu-thang-072026)
- [TCBC: TÌNH HÌNH SẢN XUẤT KINH DOANH THÁNG 8/2026 VÀ MỤC TIÊU, NHIỆM VỤ THÁNG 9/2026](https://evnspc.vn/bai-viet/ARTICLE26090087/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-82026-va-muc-tieu-nhiem-vu-thang-92026)
- [Thông cáo báo chí](https://evnspc.vn/bai-viet/ARTICLE26100111/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-92026-va-muc-tieu-nhiem-vu-thang-102026)
- [Thông cáo báo chí](https://evnspc.vn/bai-viet/ARTICLE26110138/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-102026-va-muc-tieu-nhiem-vu-thang-112026)
- [Kết quả hoạt động sản xuất của EVNNPC tháng 11, nhiệm vụ tháng 12/2025 | Tạp chí Năng lượng Việt Nam](https://nangluongvietnam.vn/ket-qua-hoat-dong-san-xuat-cua-evnnpc-thang-11-nhiem-vu-thang-122025-35340.html)
- [EVNNPC: TCBC Tình hình hoạt động sản xuất kinh doanh tháng 7, nhiệm vụ công tác tháng 8 năm 2022](https://npc.com.vn/thong-cao-bao-chi/evnnpc-tcbc-tinh-hinh-hoat-dong-san-xuat-kinh-doanh-thang-7-nhiem-vu-cong-tac-thang-8-nam-2022-21087.html)
- [EVNNPC: Tình hình hoạt động sản xuất kinh doanh 6 tháng đầu năm 2024, nhiệm vụ công tác 6 tháng cuối năm 2024](https://npc.com.vn/thong-cao-bao-chi/evnnpc-tinh-hinh-hoat-dong-san-xuat-kinh-doanh-6-thang-dau-nam-2024-nhiem-vu-cong-tac-6-thang-cuoi-nam-2024-40254.html)
- [EVNNPC: Tình hình hoạt động sản xuất kinh doanh tháng 2/2024, nhiệm vụ công tác tháng 3/2024](https://npc.com.vn/thong-cao-bao-chi/evnnpc-tinh-hinh-hoat-dong-san-xuat-kinh-doanh-thang-2-2024-nhiem-vu-cong-tac-thang-3-2024-37108.html)
- [TCBC EVNNPC: Tình hình hoạt động sản xuất kinh doanh tháng 4/2025, nhiệm vụ công tác tháng 5/2025](https://npc.com.vn/thong-cao-bao-chi/tcbc-evnnpc-tinh-hinh-hoat-dong-san-xuat-kinh-doanh-thang-4-2025-nhiem-vu-cong-tac-thang-5-2025-44987.html)
- [TCBC EVNNPC: Tình hình hoạt động sản xuất kinh doanh tháng 5/2025 và nhiệm vụ công tác tháng 6/2025](https://npc.com.vn/thong-cao-bao-chi/tcbc-evnnpc-tinh-hinh-hoat-dong-san-xuat-kinh-doanh-thang-5-2025-va-nhiem-vu-cong-tac-thang-6-2025-45387.html)
- [TCBC EVNNPC: Tình hình hoạt động sản xuất kinh doanh tháng 8, nhiệm vụ công tác tháng 9 năm 2022](https://npc.com.vn/thong-cao-bao-chi/tcbc-evnnpc-tinh-hinh-hoat-dong-san-xuat-kinh-doanh-thang-8-nhiem-vu-cong-tac-thang-9-nam-2022-21452.html)
- [Tình hình hoạt động sản xuất kinh doanh 9 tháng năm 2024, nhiệm vụ công tác 3 tháng cuối năm 2024](https://npc.com.vn/thong-cao-bao-chi/tinh-hinh-hoat-dong-san-xuat-kinh-doanh-9-thang-nam-2024-nhiem-vu-cong-tac-3-thang-cuoi-nam-2024-42130.html)
- [Tình hình hoạt động sản xuất kinh doanh năm 2023; Mục tiêu, nhiệm vụ năm 2024](https://npc.com.vn/thong-cao-bao-chi/tinh-hinh-hoat-dong-san-xuat-kinh-doanh-nam-2023-muc-tieu-nhiem-vu-nam-2024-34542.html)
- [Tình hình hoạt động sản xuất kinh doanh tháng 8 nhiệm vụ công tác tháng 9 năm 2024](https://npc.com.vn/thong-cao-bao-chi/tinh-hinh-hoat-dong-san-xuat-kinh-doanh-thang-8-nhiem-vu-cong-tac-thang-9-nam-2024-41888.html)
- [7 tháng đầu năm 2025, tổng sản lượng điện thương phẩm toàn EVNNPC đạt 60,37 tỷ kWh, tăng 5,85% so với cùng kỳ](https://npc.com.vn/tin-dien-luc-mien-bac/7-thang-dau-nam-2025-tong-san-luong-dien-thuong-pham-toan-evnnpc-dat-60-37-ty-kwh-tang-5-85-so-voi-cung-ky-45891.html)
- [Đoàn kết, quyết tâm để vượt qua thách thức, hoàn thành thắng lợi nhiệm vụ năm 2025](https://npc.com.vn/tin-dien-luc-mien-bac/doan-ket-quyet-tam-de-vuot-qua-thach-thuc-hoan-thanh-thang-loi-nhiem-vu-nam-2025-45556.html)
- [EVNNPC sơ kết công tác sản xuất kinh doanh 6 tháng đầu năm, triển khai nhiệm vụ 6 tháng cuối năm 2026](https://npc.com.vn/tin-dien-luc-mien-bac/evnnpc-so-ket-cong-tac-san-xuat-kinh-doanh-6-thang-dau-nam-trien-khai-nhiem-vu-6-thang-cuoi-nam-2026-49475.html)
- [Tổng công ty Điện lực miền Bắc – Hội nghị sơ kết Quý I/2025](https://npc.com.vn/tin-dien-luc-mien-bac/tong-cong-ty-dien-luc-mien-bac-hoi-nghi-so-ket-quy-i-2025-43763.html)
- [Tổng công ty Điện lực miền Bắc: Phát huy tinh thần đoàn kết – Bứt phá trong giai đoạn nước rút năm 2025](https://npc.com.vn/tin-dien-luc-mien-bac/tong-cong-ty-dien-luc-mien-bac-phat-huy-tinh-than-doan-ket-but-pha-trong-giai-doan-nuoc-rut-nam-2025-46421.html)
- [Tổng công ty Điện lực miền Bắc - EVNNPC: Đảm bảo cung ứng điện cho phát triển kinh tế xã hội trong tháng 2](https://tapchicongthuong.vn/tong-cong-ty-dien-luc-mien-bac-evnnpc--dam-bao-cung-ung-dien-cho-phat-trien-kinh-te-xa-hoi-trong-thang-2-138609.htm)
- [EVN chủ động các giải pháp bảo đảm cung ứng điện tại miền Nam](https://via.gov.vn//tin-tuc/t25057/evn-chu-dong-cac-giai-phap-bao-dam-cung-ung-dien-tai-mien-nam)
- [Miền Nam tiết kiệm hơn 6,24 tỷ kWh điện, bảo đảm cung ứng điện ổn định](https://vneec.gov.vn/tin-tuc/kinh-nghiem-trien-khai/t53966/mien-nam-tiet-kiem-hon-6-24-ty-kwh-dien-bao-dam-cung-ung-dien-on-dinh)
- [Trung tâm CSKH Điện lực miền Nam](https://www.cskh.evnspc.vn/TinTuc/TinTucChiTiet?LoaiTinBai=ALL&MaTinBai=3054)
- [Bộ Công Thương quyết liệt triển khai các giải pháp bảo đảm cung ứng điện phục vụ phát triển kinh tế - xã hội](https://www.eav.gov.vn/d/vi-VN/news-o/Bo-Cong-Thuong-quyet-liet-trien-khai-cac-giai-phap-bao-dam-cung-ung-dien-phuc-vu-phat-trien-kinh-te-xa-hoi-60-38-59133)
- [Sản lượng điện thương phẩm 8 tháng tại 17 tỉnh miền Bắc tăng hơn 6,2%](https://www.eav.gov.vn/d/vi-VN/news-o/San-luong-dien-thuong-pham-8-thang-tai-17-tinh-mien-Bac-tang-hon-62-60-63-58588)
- [Tổng Công ty Điện lực miền Bắc dẫn đầu về sản lượng điện thương phẩm năm 2024](https://www.eav.gov.vn/d/vi-VN/news-o/Tong-Cong-ty-Dien-luc-mien-Bac-dan-dau-ve-san-luong-dien-thuong-pham-nam-2024-60-63-58487)
- [Công bố chi phí sản xuất kinh doanh điện của EVN năm 2024](https://www.evn.com.vn/d/vi-VN/news/Cong-bo-chi-phi-san-xuat-kinh-doanh-dien-cua-EVN-nam-2024-60-159-505778)
- [Công bố chi phí sản xuất kinh doanh điện của Tập đoàn Điện lực Việt Nam năm 2025](https://www.evn.com.vn/d/vi-VN/news/Cong-bo-chi-phi-san-xuat-kinh-doanh-dien-cua-Tap-doan-Dien-luc-Viet-Nam-nam-2025-60-142-510040)
- [Đảng bộ EVN: Khẳng định vai trò lãnh đạo toàn diện, hoàn thành xuất sắc các mục tiêu Nghị quyết năm 2025](https://www.evn.com.vn/d/vi-VN/news/Dang-bo-EVN-Khang-dinh-vai-tro-lanh-dao-toan-dien-hoan-thanh-xuat-sac-cac-muc-tieu-Nghi-quyet-nam-2025-60-183-506246)
- [EVN tổng kết công tác kinh doanh và dịch vụ khách hàng năm 2023](https://www.evn.com.vn/d/vi-VN/news/EVN-tong-ket-cong-tac-kinh-doanh-va-dich-vu-khach-hang-nam-2023-60-14-123012)
- [EVNHCMC tự động hoá trong lưới điện thông minh](https://www.evn.com.vn/d/vi-VN/news/EVNHCMC-tu-dong-hoa-trong-luoi-dien-thong-minh-60-3557-501028)
- [Hội nghị tổng kết công tác Đảng, chuyên môn năm 2024 và triển khai nhiệm vụ 2025 của EVNCPC](https://www.evn.com.vn/d/vi-VN/news/Hoi-nghi-tong-ket-cong-tac-Dang-chuyen-mon-nam-2024-va-trien-khai-nhiem-vu-2025-cua-EVNCPC-60-3557-501066)
- [Lãnh đạo EVN làm việc với Tổng cục Thống kê về công tác dữ liệu](https://www.evn.com.vn/d/vi-VN/news/Lanh-dao-EVN-lam-viec-voi-Tong-cuc-Thong-ke-ve-cong-tac-du-lieu-60-12-124143)
- [Bộ Công Thương công bố kết quả kiểm tra chi phí sản xuất kinh doanh điện năm 2021 và 2022 của EVN](https://www.evn.com.vn/d6/news/Bo-Cong-Thuong-cong-bo-ket-qua-kiem-tra-chi-phi-san-xuat-kinh-doanh-dien-nam-2021-va-2022-cua-EVN-6-12-119563.aspx)
- [Hội nghị ngành Công Thương các tỉnh, thành phố phía Nam năm 2023](https://www.evn.com.vn/d6/news/Hoi-nghi-nganh-Cong-Thuong-cac-tinh-thanh-pho-phia-Nam-nam-2023-0-12-121993.aspx)
- [Tình hình hoạt động 6 tháng đầu năm 2024; mục tiêu, nhiệm vụ công tác tháng 7 và các tháng còn lại của năm 2024](https://www.evn.com.vn/d6/news/Tinh-hinh-hoat-dong-6-thang-dau-nam-2024-va-muc-tieu-nhiem-vu-cong-tac-thang-7-va-cac-thang-con-lai-cua-nam-2024-66-142-125049.aspx)
- [EVNNPC chủ động các giải pháp bảo đảm cung ứng điện năm 2027](https://www.npc.com.vn/tin-dien-luc-mien-bac/evnnpc-chu-dong-cac-giai-phap-bao-dam-cung-ung-dien-nam-2027-53412.html)
- [Báo cáo tình hình kinh tế – xã hội tháng Tám và 8 tháng năm 2026](https://www.nso.gov.vn/bai-top/2026/09/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-tam-va-8-thang-nam-2026/)
- [Báo cáo tình hình kinh tế – xã hội tháng 01 năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/03/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-01-2019/)
- [Báo cáo tình hình kinh tế – xã hội tháng 02 và 02 tháng năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/04/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-2-va-2-thang-dau-nam-2019/)
- [Báo cáo tình hình kinh tế – xã hội tháng 4 và 4 tháng năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/05/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-4-va-4-thang-dau-nam-2019/)
- [Thông cáo báo chí về tình hình kinh tế – xã hội quý I năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/05/thong-cao-bao-chi-ve-tinh-hinh-kinh-te-xa-hoi-quy-i-nam-2019/)
- [Báo cáo tình hình kinh tế – xã hội tháng 5 và 5 tháng năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/10/bao-cao-tinh-hinh-kinh-te-xa%CC%83-ho%CC%A3i-thang-5-va-5-thang-nam-2019/)
- [Báo cáo tình hình kinh tế – xã hội tháng 7 và 7 tháng năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/10/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-7-va-7-thang-nam-2019/)
- [Báo cáo tình hình kinh tế – xã hội tháng 8 và 8 tháng năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/10/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-8-va-8-thang-nam-2019/)
- [Báo cáo tình hình kinh tế – xã hội tháng 10 và 10 tháng năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/11/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-10-va-10-thang-nam-2019/)
- [Báo cáo tình hình kinh tế – xã hội tháng 11 và 11 tháng năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/11/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-11-va-11-thang-nam-2019/)
- [Báo cáo tình hình kinh tế – xã hội tháng 01 năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/01/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-01-nam-2020/)
- [Báo cáo tình hình kinh tế – xã hội tháng 02 và 02 tháng năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/02/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-02-nam-2020/)
- [Báo cáo tình hình kinh tế – xã hội tháng 4 và 4 tháng năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/04/bao-cao-tinh-hinh-kinh-te-xa-hoi-4-thang-dau-nam-2020/)
- [Báo cáo tình hình kinh tế – xã hội tháng 5 và 5 tháng năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/05/bao-cao-tinh-hinh-kinh-te-xa-hoi-5-thang-dau-nam-2020/)
- [Báo cáo tình hình kinh tế – xã hội tháng 7 và 7 tháng năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/07/bao-cao-tinh-hinh-kinh-te-xa-hoi-7-thang-dau-nam-2020/)
- [Báo cáo tình hình kinh tế – xã hội tháng 8 và 8 tháng năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/08/bao-cao-tinh-hinh-kinh-te-xa-hoi-8-thang-nam-2020/)
- [Báo cáo tình hình kinh tế – xã hội tháng 10 và 10 tháng năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/10/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-10-va-10-thang-nam-2020/)
- [Chỉ số sản xuất công nghiệp hàng tháng năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/11/chi-so-san-xuat-cong-nghiep-hang-thang-nam-2020-2/)
- [Chỉ số sản xuất công nghiệp tháng 01 năm 2021](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2021/01/chi-so-san-xuat-cong-nghiep-thang-01-nam-2021/)
- [Chỉ số sản xuất công nghiệp tháng 02 năm 2021](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2021/02/chi-so-san-xuat-cong-nghiep-thang-02-nam-2021/)
- [Chỉ số sản xuất công nghiệp tháng 4 năm 2021](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2021/04/chi-so-san-xuat-cong-nghiep-thang-4-nam-2021/)
- [Chỉ số sản xuất công nghiệp tháng 5 năm 2021](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2021/05/chi-so-san-xuat-cong-nghiep-thang-5-nam-2021/)
- [Chỉ số sản xuất công nghiệp tháng 7 năm 2021](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2021/07/chi-so-san-xuat-cong-nghiep-thang-7-nam-2021/)
- [Chỉ số sản xuất công nghiệp tháng 8 năm 2021](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2021/08/chi-so-san-xuat-cong-nghiep-thang-8-nam-2021/)
- [Chỉ số sản xuất công nghiệp tháng 10 năm 2021](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2021/10/chi-so-san-xuat-cong-nghiep-thang-10-nam-2021/)
- [Chỉ số sản xuất công nghiệp tháng 11 năm 2021](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2021/11/chi-so-san-xuat-cong-nghiep-thang-11-nam-2021/)
- [Chỉ số sản xuất công nghiệp tháng 01 năm 2022](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2022/01/chi-so-san-xuat-cong-nghiep-thang-01-nam-2022/)
- [Chỉ số sản xuất công nghiệp tháng 02 năm 2022](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2022/02/chi-so-san-xuat-cong-nghiep-thang-02-nam-2022/)
- [Chỉ số sản xuất công nghiệp tháng 4 năm 2022](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2022/04/chi-so-san-xuat-cong-nghiep-thang-4-nam-2022/)
- [Chỉ số sản xuất công nghiệp tháng 5 năm 2022](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2022/05/chi-so-san-xuat-cong-nghiep-thang-5-nam-2022/)
- [Chỉ số sản xuất công nghiệp tháng 7 năm 2022](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2022/07/chi-so-san-xuat-cong-nghiep-thang-7-nam-2022/)
- [Báo cáo tình hình kinh tế – xã hội tháng 8 và 8 tháng năm 2022](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2022/08/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-8-va-8-thang-nam-2022/)
- [Chỉ số sản xuất công nghiệp tháng 9 năm 2022](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2022/09/chi-so-san-xuat-cong-nghiep-thang-9-nam-2022/)
- [Chỉ số sản xuất công nghiệp tháng 10 năm 2022](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2022/10/chi-so-san-xuat-cong-nghiep-thang-10-nam-2022/)
- [Chỉ số sản xuất công nghiệp tháng 11 năm 2022](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2022/11/chi-so-san-xuat-cong-nghiep-thang-11-nam-2022/)
- [Chỉ số sản xuất công nghiệp tháng 02 năm 2023](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2023/02/chi-so-san-xuat-cong-nghiep-thang-02-nam-2023/)
- [Chỉ số sản xuất công nghiệp tháng 4 năm 2023](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2023/04/chi-so-san-xuat-cong-nghiep-thang-4-nam-2023/)
- [Chỉ số sản xuất công nghiệp tháng 5 năm 2023](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2023/05/chi-so-san-xuat-cong-nghiep-thang-5-nam-2023/)
- [Chỉ số sản xuất công nghiệp tháng 6 năm 2023](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2023/06/chi-so-san-xuat-cong-nghiep-thang-6-nam-2023/)
- [Chỉ số sản xuất công nghiệp tháng 7 năm 2023](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2023/07/chi-so-san-xuat-cong-nghiep-thang-7-nam-2023/)
- [Chỉ số sản xuất công nghiệp tháng 8 năm 2023](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2023/08/chi-so-san-xuat-cong-nghiep-thang-8-nam-2023/)
- [Chỉ số sản xuất công nghiệp tháng 10 năm 2023](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2023/10/chi-so-san-xuat-cong-nghiep-thang-10-nam-2023/)
- [Chỉ số sản xuất công nghiệp tháng 11 năm 2023](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2023/11/chi-so-san-xuat-cong-nghiep-thang-11-nam-2023/)
- [Chỉ số sản xuất công nghiệp tháng 01 năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2024/01/chi-so-san-xuat-cong-nghiep-thang-01-nam-2024/)
- [Chỉ số sản xuất công nghiệp tháng 02 năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2024/02/chi-so-san-xuat-cong-nghiep-thang-02-nam-2024/)
- [Chỉ số sản xuất công nghiệp tháng 4 năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2024/04/chi-so-san-xuat-cong-nghiep-thang-4-nam-2024/)
- [Chỉ số sản xuất công nghiệp tháng 5 năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2024/05/chi-so-san-xuat-cong-nghiep-thang-5-nam-2024/)
- [Chỉ số sản xuất công nghiệp tháng 6 năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2024/06/chi-so-san-xuat-cong-nghiep-thang-6-nam-2024/)
- [Chỉ số sản xuất công nghiệp tháng 7 năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2024/07/chi-so-san-xuat-cong-nghiep-thang-7-nam-2024/)
- [Chỉ số sản xuất công nghiệp tháng Tám năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2024/09/chi-so-san-xuat-cong-nghiep-thang-tam-nam-2024/)
- [Chỉ số sản xuất công nghiệp tháng 9 năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2024/10/chi-so-san-xuat-cong-nghiep-thang-9-nam-2024/)
- [Chỉ số sản xuất công nghiệp tháng Mười năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2024/11/chi-so-san-xuat-cong-nghiep-thang-muoi-nam-2024/)
- [Chỉ số sản xuất công nghiệp tháng Mười Một năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2024/12/chi-so-san-xuat-cong-nghiep-thang-muoi-mot-nam-2024/)
- [Chỉ số sản xuất công nghiệp tháng Mười Hai năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2025/01/chi-so-san-xuat-cong-nghiep-thang-muoi-hai-nam-2024/)
- [Chỉ số sản xuất công nghiệp tháng Một năm 2025](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2025/02/chi-so-san-xuat-cong-nghiep-thang-mot-nam-2025/)
- [Chỉ số sản xuất công nghiệp tháng Hai năm 2025](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2025/03/chi-so-san-xuat-cong-nghiep-thang-hai-nam-2025/)
- [Chỉ số sản xuất công nghiệp tháng Tư năm 2025](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2025/05/chi-so-san-xuat-cong-nghiep-thang-tu-nam-2025/)
- [Chỉ số sản xuất công nghiệp tháng Năm năm 2025](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2025/06/chi-so-san-xuat-cong-nghiep-thang-nam-nam-2025/)
- [Chỉ số sản xuất công nghiệp tháng Bảy năm 2025](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2025/08/chi-so-san-xuat-cong-nghiep-thang-bay-nam-2025/)
- [Chỉ số sản xuất công nghiệp tháng Tám năm 2025](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2025/09/chi-so-san-xuat-cong-nghiep-thang-tam-nam-2025/)
- [Chỉ số sản xuất công nghiệp tháng Mười năm 2025](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2025/11/chi-so-san-xuat-cong-nghiep-thang-muoi-nam-2025/)
- [Chỉ số sản xuất công nghiệp tháng Mười Một năm 2025](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2025/12/chi-so-san-xuat-cong-nghiep-thang-muoi-mot-nam-2025/)
- [Chỉ số sản xuất công nghiệp tháng Mười Hai năm 2025](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/01/chi-so-san-xuat-cong-nghiep-thang-muoi-hai-nam-2025/)
- [Chỉ số sản xuất công nghiệp tháng Một năm 2026](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/02/chi-so-san-xuat-cong-nghiep-thang-mot-nam-2026/)
- [Chỉ số sản xuất công nghiệp tháng Hai năm 2026](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/03/chi-so-san-xuat-cong-nghiep-thang-hai-nam-2026/)
- [Chỉ số sản xuất công nghiệp tháng Ba năm 2026](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/04/chi-so-san-xuat-cong-nghiep-thang-ba-nam-2026/)
- [Chỉ số sản xuất công nghiệp tháng Tư năm 2026](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/05/chi-so-san-xuat-cong-nghiep-thang-tu-nam-2026/)
- [Chỉ số sản xuất công nghiệp tháng Năm năm 2026](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/06/chi-so-san-xuat-cong-nghiep-thang-nam-nam-2026/)
- [Chỉ số sản xuất công nghiệp tháng Sáu năm 2026](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/07/chi-so-san-xuat-cong-nghiep-thang-sau-nam-2026/)
- [Chỉ số sản xuất công nghiệp tháng Bảy năm 2026](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/08/chi-so-san-xuat-cong-nghiep-thang-bay-nam-2026/)
- [Chỉ số sản xuất công nghiệp tháng Tám năm 2026](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/09/chi-so-san-xuat-cong-nghiep-thang-tam-nam-2026/)
- [Chỉ số sản xuất công nghiệp tháng Mười năm 2026](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/11/chi-so-san-xuat-cong-nghiep-thang-muoi-nam-2026/)
- [Chỉ số sản xuất công nghiệp tháng Mười Một năm 2026](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/12/chi-so-san-xuat-cong-nghiep-thang-muoi-mot-nam-2026/)
- [Chỉ số sản xuất công nghiệp tháng 01 năm 2023](https://www.nso.gov.vn/tin-tuc-thong-ke/2023/01/chi-so-san-xuat-cong-nghiep-thang-01-nam-2023/)

### Tài liệu đã mở để đối chiếu hoặc có điểm dữ liệu chưa đủ điều kiện

- [https://www.nso.gov.vn/iip-vi/](https://www.nso.gov.vn/iip-vi/)
- [https://www.nso.gov.vn/iip-vi/?paged=2](https://www.nso.gov.vn/iip-vi/?paged=2)
- [https://www.nso.gov.vn/iip-vi/?paged=3](https://www.nso.gov.vn/iip-vi/?paged=3)
- [https://www.nso.gov.vn/iip-vi/?paged=4](https://www.nso.gov.vn/iip-vi/?paged=4)
- [https://www.nso.gov.vn/iip-vi/?paged=5](https://www.nso.gov.vn/iip-vi/?paged=5)
- [https://www.nso.gov.vn/iip-vi/?paged=6](https://www.nso.gov.vn/iip-vi/?paged=6)
- [https://www.nso.gov.vn/iip-vi/?paged=7](https://www.nso.gov.vn/iip-vi/?paged=7)
- [https://www.nso.gov.vn/iip-vi/?paged=8](https://www.nso.gov.vn/iip-vi/?paged=8)
- [https://www.nso.gov.vn/iip-vi/?paged=9](https://www.nso.gov.vn/iip-vi/?paged=9)
- [https://www.nso.gov.vn/iip-vi/?paged=10](https://www.nso.gov.vn/iip-vi/?paged=10)
- [https://www.nso.gov.vn/iip-vi/?paged=11](https://www.nso.gov.vn/iip-vi/?paged=11)
- [https://www.nso.gov.vn/iip-vi/?paged=12](https://www.nso.gov.vn/iip-vi/?paged=12)
- [https://www.nso.gov.vn/iip-vi/?paged=13](https://www.nso.gov.vn/iip-vi/?paged=13)
- [https://www.nso.gov.vn/iip-vi/?paged=14](https://www.nso.gov.vn/iip-vi/?paged=14)
- [https://www.nso.gov.vn/iip-vi/?paged=15](https://www.nso.gov.vn/iip-vi/?paged=15)
- [https://www.nso.gov.vn/iip-vi/?paged=16](https://www.nso.gov.vn/iip-vi/?paged=16)
- [https://www.nso.gov.vn/iip-vi/?paged=17](https://www.nso.gov.vn/iip-vi/?paged=17)
- [Miền Nam tiết kiệm hơn 6,24 tỷ kWh điện, bảo đảm cung ứng điện ổn định](https://alpha.congthuong.vn/mien-nam-tiet-kiem-hon-6-24-ty-kwh-dien-bao-dam-cung-ung-dien-on-dinh-477306.html)
- [TỔNG CÔNG TY ĐIỆN LỰC TP HÀ NỘI](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2021/JOPFPULCTW.pdf#page=1)
- [TỔNG CÔNG TY ĐIỆN LỰC TP HÀ NỘI](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2021/QBSUKNQJHM.pdf#page=1)
- [TỔNG CÔNG TY ĐIỆN LỰC TP HÀ NỘI](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2021/TCBC%20-%209%20thang%20dau%20nam.pdf#page=1)
- [TỔNG CÔNG TY ĐIỆN LỰC TP HÀ NỘI](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2021/TCBC%20thang%2010%20nam%202021.pdf#page=1)
- [TỔNG CÔNG TY ĐIỆN LỰC TP HÀ NỘI](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2021/TCBCT4_2021.pdf#page=1)
- [TỔNG CÔNG TY ĐIỆN LỰC TP HÀ NỘI](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2021/TCBCT6_2021%20-%20Copy.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2022/TCBC%20T02_2022.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2022/TCBC%20T06_2022.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2022/TCBC%20T07_2022.pdf#page=1)
- [TỔNG CÔNG TY ĐIỆN LỰC THÀNH PHỐ HÀ NỘI](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2022/TCBC%20T11_2022.pdf#page=1)
- [TỔNG CÔNG TY ĐIỆN LỰC TP HÀ NỘI](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2022/TCBC2021.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2022/TTr%20TCBC%20T05_2022%20-%20Copy.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2023/TCBC%209%20thang%20dau%20nam_2023.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2023/TCBC%20T10.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2023/TCBC_2022.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2023/TCBC_T7.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2023/TTr%20TCBC%20Qui%20I_2023.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2023/TTr%20TCBC%20T04_2023%20%281%29.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2023/TTr%20TCBC%20T06_2023.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2024/TCBC%206%20thang%20dau%20nam%202024.pdf#page=1)
- [TỔNG CÔNG TY ĐIỆN LỰC THÀNH PHỐ HÀ NỘI](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2024/TCBC%20T012024.pdf#page=1)
- [TỔNG CÔNG TY ĐIỆN LỰC THÀNH PHỐ HÀ NỘI](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2024/TCBC%20T05_2024.pdf#page=1)
- [TỔNG CÔNG TY ĐIỆN LỰC THÀNH PHỐ HÀ NỘI](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2024/TCBC%20T08_2024.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2024/TCBC%20nam%202023.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2024/TCBC%20thang%2010%20nam%202024.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2024/TCBC_T04.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2024/TCBCthang22024.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2025/TCBC%20Qui%20I_2025.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2025/TCBC%20T4%202025.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2025/TCBC%20T5%202025.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2025/TCBC%20T7.2025.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2025/TCBC%20T8%202025.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.com.vn/media/ThongCaoBaoChi/2025/TCBC%20nam%202024.pdf#page=1)
- [VB số: 4287/EVNHANOI-KH ngày 30/06/2021 - Lãnh đạo ký: Nguyễn Anh Tuấn - PTGD](https://apicskh.evnhanoi.com.vn/media/ThongTinDoanhNghiep/2021/BC%20%C4%91%C3%A1nh%20gi%C3%A1%20v%E1%BB%81%20KQ%20th%E1%BB%B1c%20hi%E1%BB%87n%20KH%20SXKD%20n%C4%83m%202020%20%28CV%204287%29.pdf#page=1)
- [Phụ lục III](https://apicskh.evnhanoi.com.vn/media/ThongTinDoanhNghiep/2021/BC%20th%E1%BB%B1c%20tr%E1%BA%A1ng%20qu%E1%BA%A3n%20tr%E1%BB%8B%20v%C3%A0%20c%C6%A1%20c%E1%BA%A5u%20t%E1%BB%95%20ch%E1%BB%A9c%20c%E1%BB%A7a%20doanh%20nghi%E1%BB%87p%20n%C4%83m%202020%20%28CV%204287%29.pdf#page=8)
- [Phụ lục II](https://apicskh.evnhanoi.com.vn/media/ThongTinDoanhNghiep/2022/PL2%20BC%20m%E1%BB%A5c%20ti%C3%AAu%20t%E1%BB%95ng%20qu%C3%A1t.pdf#page=2)
- [Phụ lục II](https://apicskh.evnhanoi.com.vn/media/ThongTinDoanhNghiep/2023/PL2%20BC%20m%E1%BB%A5c%20ti%C3%AAu%20t%E1%BB%95ng%20qu%C3%A1t.pdf#page=1)
- [BÁO CÁO ĐÁNH GIÁ VỀ KẾT QUẢ THỰC HIỆN](https://apicskh.evnhanoi.com.vn/media/ThongTinDoanhNghiep/2023/Phuluc1.pdf#page=2)
- [BÁO CÁO MỤC TIÊU TỔNG QUÁT, KẾ HOẠCH KINH DOANH NĂM 2024](https://apicskh.evnhanoi.com.vn/media/ThongTinDoanhNghiep/2024/Muctieutongquat.pdf#page=1)
- [BÁO CÁO MỤC TIÊU TỔNG QUÁT, KẾ HOẠCH KINH DOANH NĂM 2025](https://apicskh.evnhanoi.com.vn/media/ThongTinDoanhNghiep/2025/BC%20muc%20tieu%20tong%20quat%20KH%20kinh%20doanh%20nam%202025.pdf#page=1)
- [2. Thông tin về giao dịch với các bên có liên](https://apicskh.evnhanoi.com.vn/media/ThongTinDoanhNghiep/2025/BC%20thuc%20trang%20quan%20tri%20va%20co%20cau%20to%20chuc%20cua%20doanh%20nghiep%20nam%202024.pdf#page=16)
- [TỔNG CÔNG TY ĐIỆN LỰC THÀNH PHỐ HÀ NỘI](https://apicskh.evnhanoi.vn/media/ThongCaoBaoChi/2025/TCBC%2006%202025.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.vn/media/ThongCaoBaoChi/2025/TCBC%20T02_2024.pdf#page=1)
- [TỔNG CÔNG TY ĐIỆN LỰC THÀNH PHỐ HÀ NỘI](https://apicskh.evnhanoi.vn/media/ThongCaoBaoChi/2025/TCBC%20T10%202025.pdf#page=1)
- [<visual_element id="e1">](https://apicskh.evnhanoi.vn/media/ThongCaoBaoChi/2025/TCBC%20T5%202025.pdf#page=1)
- [<visual_element id="e1">](https://apicskh.evnhanoi.vn/media/ThongCaoBaoChi/2025/TCBC%20thang%201%20nam%202025.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://apicskh.evnhanoi.vn/media/ThongCaoBaoChi/2025/TCBC%20thang%2011%20nam%202025.pdf#page=1)
- [TỔNG CÔNG TY ĐIỆN LỰC THÀNH PHỐ HÀ NỘI](https://apicskh.evnhanoi.vn/media/ThongCaoBaoChi/2026/TCBC%20T1%202026.pdf#page=1)
- [**TỔNG CÔNG TY ĐIỆN LỰC THÀNH PHỐ HÀ N](https://apicskh.evnhanoi.vn/media/ThongCaoBaoChi/2026/TCBC%20nam%202025.pdf#page=1)
- [**TỔNG CÔNG TY ĐIỆN LỰC THÀNH PHỐ HÀ NỘI](https://apicskh.evnhanoi.vn/media/ThongCaoBaoChi/2026/TTr%20TCBC%20Qu%C3%AD%20I_2026.pdf#page=1)
- [VB số: 1818/EVNHANOI-KH ngày 30/03/2021 - Lãnh đạo ký: Nguyễn Anh Tuấn - PTGĐ](https://apicskh.evnhanoi.vn/media/ThongTinDoanhNghiep/2022/PL%20I%20k%E1%BA%BF%20%20ho%E1%BA%A1ch%20sxkd%20v%C3%A0%20%C4%91%E1%BA%A7u%20t%C6%B0%202021.pdf#page=1)
- [- 03 công trình cải tạo, nâng công suất các TBA](https://apicskh.evnhanoi.vn/media/ThongTinDoanhNghiep/2022/PL%20I%20k%E1%BA%BF%20%20ho%E1%BA%A1ch%20sxkd%20v%C3%A0%20%C4%91%E1%BA%A7u%20t%C6%B0%202021.pdf#page=4)
- [PHẦN II. KẾ HOẠCH SẢN XUẤT KINH DOANH VÀ ĐẦU](https://apicskh.evnhanoi.vn/media/ThongTinDoanhNghiep/2022/PL%20I%20k%E1%BA%BF%20%20ho%E1%BA%A1ch%20sxkd%20v%C3%A0%20%C4%91%E1%BA%A7u%20t%C6%B0%202021.pdf#page=7)
- [**BÁO CÁO MỤC TIÊU TỔNG QUÁT, KẾ HOẠCH](https://apicskh.evnhanoi.vn/media/ThongTinDoanhNghiep/2023/PL2%20BC%20m%E1%BB%A5c%20ti%C3%AAu%20t%E1%BB%95ng%20qu%C3%A1t.pdf#page=1)
- [BÁO CÁO MỤC TIÊU TỔNG QUÁT, KẾ HOẠCH KINH DOANH NĂM 2025](https://apicskh.evnhanoi.vn/media/ThongTinDoanhNghiep/2025/BC%20muc%20tieu%20tong%20quat%20KH%20kinh%20doanh%20nam%202025.pdf#page=1)
- [Nghiêm túc chấp hành các quy định mua sắm, sử d](https://apicskh.evnhanoi.vn/media/ThongTinDoanhNghiep/2026/TK%20chong%20lang%20phi%20%28B2%29-pages.pdf#page=3)
- [thanh tra, kiểm tra về THTK, CLP gắn với cơ chế](https://apicskh.evnhanoi.vn/media/ThongTinDoanhNghiep/2026/TK%20chong%20lang%20phi%20%28B2%29-pages.pdf#page=4)
- [EVNCPC tổ chức lại mô hình hoạt động theo hướng tinh gọn, hiệu quả hơn](https://baochinhphu.vn/evncpc-to-chuc-lai-mo-hinh-hoat-dong-theo-huong-tinh-gon-hieu-qua-hon-102250702153346684.htm)
- [EVNNPC: 7 tháng, sản lượng điện thương phẩm đạt 50,09 tỷ kWh](https://baochinhphu.vn/evnnpc-7-thang-san-luong-dien-thuong-pham-dat-5009-ty-kwh-102230814173106358.htm)
- [EVNNPC: Sản lượng điện thương phẩm 6 tháng đầu năm đạt 41,55 tỷ kWh](https://baochinhphu.vn/evnnpc-san-luong-dien-thuong-pham-6-thang-dau-nam-dat-4155-ty-kwh-102230718110906271.htm)
- [EVNNPC: Sản lượng điện thương phẩm tăng 14,68% so với cùng kỳ](https://baochinhphu.vn/evnnpc-san-luong-dien-thuong-pham-tang-146-so-voi-cung-ky-10224071710454419.htm)
- [EVNNPC tinh gọn đến cấp cơ sở, tiếp tục nâng cao hiệu quả vận hành, dịch vụ khách hàng](https://baochinhphu.vn/evnnpc-tinh-gon-den-cap-co-so-tiep-tuc-nang-cao-hieu-qua-van-hanh-dich-vu-khach-hang-102250701110555474.htm)
- [Năm 2022, EVNNPC đặt kế hoạch 89,1 tỷ kWh điện thương phẩm](https://baodautu.vn/nam-2022-evnnpc-dat-ke-hoach-891-ty-kwh-dien-thuong-pham-d158974.html)
- [EVNHCMC tăng cường đối thoại, lắng nghe và giải quyết kiến nghị của người lao động](https://congdoandlvn.org.vn/evnhcmc-tang-cuong-doi-thoai-lang-nghe-va-giai-quyet-kien-nghi-cua-nguoi-lao-dong.htm)
- [PC Đà Nẵng: Tổ chức Hội nghị Người lao động năm 2025](https://congdoandlvn.org.vn/pc-da-nang-to-chuc-hoi-nghi-nguoi-lao-nam-2025.htm)
- [Miền Nam tiết kiệm hơn 6,24 tỷ kWh điện, bảo đảm cung ứng điện ổn định](https://congthuong.vn/mien-nam-tiet-kiem-hon-6-24-ty-kwh-dien-bao-dam-cung-ung-dien-on-dinh-477306.html)
- [Trung tâm CSKH Điện lực miền Nam](https://cskh.evnspc.vn/TinTuc/TinTucChiTiet?LoaiTinBai=ALL&MaTinBai=3090)
- [Trung tâm CSKH Điện lực miền Nam](https://cskh.evnspc.vn/TinTuc/TinTucChiTiet?MaTinBai=2160)
- [CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM](https://ctk.angiang.gov.vn/Documents/TinTuc/BC%20TINH%20HINH%20KT-XH%20T02%26%2002T%20NAM%202026.%20An%20Giang.DP.pdf#page=23)
- [TO ROI - CUC THONG KE 60x20-01-12-2024.cdr](https://ctk.angiang.gov.vn/Documents/TinTuc/TO%20ROI%20-%20CUC%20THONG%20KE%2060x20-01-12-2024.pdf#page=2)
- [EVNNPC duy trì đà tăng trưởng, bảo đảm cung ứng điện và triển khai nhiệm vụ những tháng cuối năm 2026](https://daidoanket.vn/evnnpc-duy-tri-da-tang-truong-bao-dam-cung-ung-dien-va-trien-khai-nhiem-vu-nhung-thang-cuoi-nam-2026.html)
- [Tổng Công ty Điện lực miền Bắc: Điện thương phẩm tháng 2/2025 tăng 14,18% so với cùng kỳ](https://dantocphattrien.vietnamnet.vn/tong-cong-ty-dien-luc-mien-bac-dien-thuong-pham-thang-2-2025-tang-14-18-so-voi-cung-ky-64616.html)
- [EVNNPC: Sản lượng điện thương phẩm 2023 dự kiến đạt 93,3 tỷ kWh | Báo Dân trí](https://dantri.com.vn/kinh-doanh/evnnpc-san-luong-dien-thuong-pham-2023-du-kien-dat-933-ty-kwh-20221109104732483.htm)
- [EVNNPC triển khai nhiệm vụ những tháng cuối năm | Báo Dân trí](https://dantri.com.vn/kinh-doanh/evnnpc-trien-khai-nhiem-vu-nhung-thang-cuoi-nam-20260917085803198.htm)
- [EVNHANOI: Hành trình 71 năm “thắp sáng niềm tin”](https://eav.gov.vn/d/vi-VN/news-o/EVNHANOI-Hanh-trinh-71-nam-thap-sang-niem-tin-60-94-58879)
- [EVNCPC tổ chức hội nghị đánh giá công tác quản lý kỹ thuật và an toàn lao động 2025](https://evn.com.vn/d/vi-VN/news/EVNCPC-to-chuc-hoi-nghi-danh-gia-cong-tac-quan-ly-ky-thuat-va-an-toan-lao-dong-2025-60-14-505908)
- [EVNCPC triển khai 21 dự án lưới điện 110kV tại TP Đà Nẵng giai đoạn 2026 - 2030](https://evn.com.vn/d/vi-VN/news/EVNCPC-trien-khai-21-du-an-luoi-dien-110kV-tai-TP-Da-Nang-giai-doan-2026-2030-60-12-509173)
- [EVNNPC dự kiến đóng điện 45 dự án lưới điện 110kV trong quý cuối năm](https://evn.com.vn/d/vi-VN/news/EVNNPC-du-kien-dong-dien-45-du-an-luoi-dien-110kV-trong-quy-cuoi-nam-60-13-509617)
- [EVNSPC: Tiếp tục chú trọng nâng cao trải nghiệm khách hàng](https://evn.com.vn/d/vi-VN/news/EVNSPC-Tiep-tuc-chu-trong-nang-cao-trai-nghiem-khach-hang-60-3557-505096)
- [Lãnh đạo EVN làm việc với Tổng cục Thống kê về công tác dữ liệu](https://evn.com.vn/d/vi-VN/news/Lanh-dao-EVN-lam-viec-voi-Tong-cuc-Thong-ke-ve-cong-tac-du-lieu-60-12-124143)
- [Thành viên Hội đồng thành viên EVN Đinh Thế Phúc làm việc với EVNHANOI về công tác đảm bảo cung ứng điện cao điểm năm 2025](https://evn.com.vn/d/vi-VN/news/Thanh-vien-Hoi-dong-thanh-vien-EVN-Dinh-The-Phuc-lam-viec-voi-EVNHANOI-ve-cong-tac-dam-bao-cung-ung-dien-cao-diem-nam-2025-60-3557-502476)
- [Tình hình hoạt động 6 tháng đầu năm 2023 và mục tiêu, nhiệm vụ công tác tháng 7/2023](https://evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-6-thang-dau-nam-2023-va-muc-tieu-nhiem-vu-cong-tac-thang-72023-60-142-121116)
- [Tình hình hoạt động 6 tháng đầu năm 2024; mục tiêu, nhiệm vụ công tác tháng 7 và các tháng còn lại của năm 2024](https://evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-6-thang-dau-nam-2024-muc-tieu-nhiem-vu-cong-tac-thang-7-va-cac-thang-con-lai-cua-nam-2024-60-142-125049)
- [Tình hình hoạt động tháng 10 năm 2026; mục tiêu, nhiệm vụ công tác tháng 11 năm 2026](https://evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-thang-10-nam-2026-muc-tieu-nhiem-vu-cong-tac-thang-11-nam-2026-60-142-510184)
- [Tình hình hoạt động tháng 5 năm 2026; mục tiêu, nhiệm vụ công tác tháng 6 năm 2026](https://evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-thang-5-nam-2026-muc-tieu-nhiem-vu-cong-tac-thang-6-nam-2026-60-142-508495)
- [Tình hình hoạt động tháng 8 năm 2025; mục tiêu, nhiệm vụ công tác tháng 9 năm 2025](https://evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-thang-8-nam-2025-muc-tieu-nhiem-vu-cong-tac-thang-9-nam-2025-60-142-504709)
- [Tình hình hoạt động tháng 8 năm 2026; mục tiêu, nhiệm vụ công tác tháng 9 năm 2026](https://evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-thang-8-nam-2026-muc-tieu-nhiem-vu-cong-tac-thang-9-nam-2026-60-142-509601)
- [Tình hình hoạt động tháng 9 năm 2026; nhiệm vụ trọng tâm 3 tháng cuối năm 2026](https://evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-thang-9-nam-2026-nhiem-vu-trong-tam-3-thang-cuoi-nam-2026-60-142-509877)
- [EVN tổng kết công tác kinh doanh và dịch vụ khách hàng năm 2023](https://evn.com.vn/d6/news/EVN-tong-ket-cong-tac-kinh-doanh-va-dich-vu-khach-hang-nam-2023-6-12-123012.aspx)
- [Tình hình hoạt động 6 tháng đầu năm 2023 và mục tiêu, nhiệm vụ công tác tháng 7/2023](https://evn.com.vn/d6/news/Tinh-hinh-hoat-dong-6-thang-dau-nam-2023-va-muc-tieu-nhiem-vu-cong-tac-thang-72023-66-142-121116.aspx)
- [Tình hình hoạt động 6 tháng đầu năm 2024; mục tiêu, nhiệm vụ công tác tháng 7 và các tháng còn lại của năm 2024](https://evn.com.vn/d6/news/Tinh-hinh-hoat-dong-6-thang-dau-nam-2024-muc-tieu-nhiem-vu-cong-tac-thang-7-va-cac-thang-con-lai-cua-nam-2024-6-12-125049.aspx)
- [Tình hình hoạt động tháng 5 năm 2024 và mục tiêu, nhiệm vụ công tác tháng 6/2024](https://evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-5-nam-2024-va-muc-tieu-nhiem-vu-cong-tac-thang-62024-6-12-124683.aspx)
- [Tình hình hoạt động tháng 5 và mục tiêu, nhiệm vụ công tác tháng 6/2022](https://evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-5-va-muc-tieu-nhiem-vu-cong-tac-thang-62022-66-142-30626.aspx)
- [Tình hình hoạt động tháng 7 năm 2023 và mục tiêu, nhiệm vụ công tác tháng 8/2023](https://evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-7-nam-2023-va-muc-tieu-nhiem-vu-cong-tac-thang-82023-6-12-121252.aspx)
- [Tình hình hoạt động tháng 8 và mục tiêu, nhiệm vụ công tác tháng 9/2023](https://evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-8-va-muc-tieu-nhiem-vu-cong-tac-thang-92023-0-12-121640.aspx)
- [Tình hình hoạt động tháng 8 và mục tiêu, nhiệm vụ công tác tháng 9/2023](https://evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-8-va-muc-tieu-nhiem-vu-cong-tac-thang-92023-66-142-121640.aspx)
- [Thông tin quản lý](https://evn.com.vn/userfile/User/tcdl/files/2025/1/BanTinEVNSo22025-20250114165452946.pdf#page=6)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE20100280/tcbc-tinh-hinh-hoat-dong-9-thang-dau-nam-2020-va-muc-tieu-nhiem-vu-cong-tac-3-thang-cuoi-nam-2020?ArticleID=F02WEB-201905-00000012)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE21010091/tcbc-ket-qua-hoat-dong-nam-2020-muc-tieu-nhiem-vu-nam-2021?ArticleID=F02WEB-201905-00000017)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE21070104/tinh-hinh-hoat-dong-6-thang-dau-nam-2021-va-muc-tieu-nhiem-vu-cong-tac-6-thang-cuoi-nam-2021)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE22060553/tinh-hinh-hoat-dong-thang-5-va-muc-tieu-nhiem-vu-cong-tac-thang-62022?ArticleID=F02WEB-201905-00000012)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE23070422/chuyen-doi-so-thay-doi-hieu-qua-kinh-doanh-va-chat-luong-dich-vu-khach-hang-su-dung-dien-phia-nam)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE23110408/chu-tich-hdtv-evnspc-lam-viec-voi-cong-ty-dien-luc-ba-ria-vung-tau?ArticleID=F02WEB-201906-00000037)
- [Trang thông tin điện tử - EVN SPC](https://evnspc.vn/bai-viet/ARTICLE24050207/lanh-dao-tinh-ninh-thuan-tiep-va-lam-viec-voi-tap-doan-dien-luc-viet-nam-ve-tinh-hinh-cung-ung-dien?ArticleID=F02WEB-202408-0000000000008)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE24100105/tap-trung-cao-do-thuc-hien-quyet-liet-cac-giai-phap-hoan-thanh-nhiem-vu-ke-hoach-nam-2024)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE24100105/tap-trung-cao-do-thuc-hien-quyet-liet-cac-giai-phap-hoan-thanh-nhiem-vu-ke-hoach-nam-2024?ArticleID=F02WEB-202408-0000000000008)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE24100158/tcbc-tinh-hinh-san-xuat-kinh-doanh-9-thang-dau-nam-2024?ArticleID=ARTICLE20070035)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE25020310/pc-tra-vinh-thuc-hien-tot-cong-tac-cham-lo-doi-song-nguoi-lao-dong?ArticleID=F02WEB-201905-00000019)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE25030526/thong-cao-bao-chi-tinh-hinh-san-xuat-kinh-doanh-cua-thang-2-va-muc-tieu-nhiem-vu-trong-thang-32025)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE25040490/evnspc-lam-viec-voi-ubnd-tinh-tay-ninh-ve-cong-tac-dam-bao-dien-mua-kho-nam-2025?ArticleID=F02WEB-201906-00000037)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE25050188/thong-cao-bao-chi-tinh-hinh-san-xuat-kinh-doanh-thang-4-va-muc-tieu-nhiem-vu-thang-52025?ArticleID=F02WEB-202408-0000000000008)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE25080038/evnspc-tiep-tuc-dam-bao-cung-cap-dien-va-cong-tac-an-toan-cac-thang-cuoi-nam)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE25080039/luoi-dien-mien-nam-van-hanh-an-toan-on-dinh-sau-sap-nhap?ArticleID=F02WEB-201905-00000019)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE26010169/pc-lam-dong-tong-ket-hoat-dong-nam-2025-trien-khai-nhiem-vu-nam-2026-quyet-tam-doi-moi-phat-trien-ben-vung)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE26010196/evnspc-gap-mat-tri-an-can-bo-huu-tri-nhan-dip-xuan-binh-ngo-2026?ArticleID=F02WEB-201905-00000017)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE26030300/cao-diem-mua-kho-2026-evnspc-chu-dong-nhieu-giai-phap-de-giu-dien-an-toan-cho-mien-nam)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE26040142/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-032026-va-muc-tieu-nhiem-vu-thang-042026)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE26040147/chu-dong-nhieu-giai-phap-bao-dam-cung-cap-dien-an-toan-on-dinh-trong-cao-diem-nang-nong)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE26050051/evnspc-da-dam-bao-cung-cap-dien-an-toan-on-dinh-tai-cac-tinh-phia-nam-trong-4-thang-dau-nam-2026)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE26060076/evn-lam-viec-voi-evnspc-ve-cong-tac-cung-ung-dien-kinh-doanh-va-dich-vu-khach-hang-giai-doan-cao-diem-nam-2026)
- [Trang thông tin điện tử tổng hợp - Tổng công ty Điện lực miền Nam](https://evnspc.vn/bai-viet/ARTICLE26110175/evnspc-chu-dong-lam-viec-voi-cac-tinh-thanh-pho-ve-dam-bao-cap-dien-nam-2027)
- [Power_2H2024](https://finance.vietstock.vn/downloadedoc/19525#page=3)
- [Tổng công ty Điện lực miền Bắc tăng tốc hoàn thành mục tiêu năm 2026](https://hssk.tapchicongsan.org.vn/tong-cong-ty-dien-luc-mien-bac-tang-toc-hoan-thanh-muc-tieu-nam-2026-giu-vung-cung-ung-dien-an-toan-7158.html)
- [Đẩy mạnh đầu tư lưới điện trong 10 tháng năm 2026, đáp ứng nhu cầu tăng trưởng kinh tế](https://moit.gov.vn/media/video/day-manh-dau-tu-luoi-dien-trong-10-thang-nam-2026-dap-ung-nhu-cau-tang-truong-kinh-te.html)
- [Bộ Công Thương họp báo thường kỳ quý l/2026](https://moit.gov.vn/tin-tuc/bo-cong-thuong-ho-p-ba-o-thuo-ng-ky-quy-l-2026.html)
- [Bộ Công Thương quyết liệt triển khai các giải pháp bảo đảm cung ứng điện phục vụ phát triển kinh tế - xã hội](https://moit.gov.vn/tin-tuc/hoat-dong/hoat-dong-cua-lanh-dao-bo/bo-cong-thuong-quyet-liet-trien-khai-cac-giai-phap-bao-dam-cung-ung-dien-phuc-vu-phat-trien-kinh-te-xa-hoi.html)
- [Báo cáo phân tích Hệ số đàn hồi điện/GDP của Việt Nam năm 2025 và dự báo trong tương lai tới | Tạp chí Năng lượng Việt Nam](https://nangluongvietnam.vn/bao-cao-phan-tich-he-so-dan-hoi-diengdp-cua-viet-nam-nam-2025-va-du-bao-trong-tuong-lai-toi-35485.html)
- [EVNNPC hoàn thành toàn diện các chỉ tiêu 9 tháng đầu năm 2025 | Tạp chí Năng lượng Việt Nam](https://nangluongvietnam.vn/evnnpc-hoan-thanh-toan-dien-cac-chi-tieu-9-thang-dau-nam-2025-34992.html)
- [Tổng Công ty Điện lực TP.HCM lên phương án đảm bảo cung cấp điện phục vụ Lễ, Tết năm 2024 - Tạp chí điện tử Nghề nghiệp và Cuộc sống](https://nghenghiepcuocsong.vn/tong-cong-ty-dien-luc-tp-hcm-len-phuong-an-dam-bao-cung-cap-dien-phuc-vu-le-tet-nam-2024/)
- [THÔNG CÁO BÁO CHÍ](https://npc.com.vn/Uploads/PublicOther/2025/09/15/16/tcbc-evnnpc-tinh-hinh-sxkd-thang-8-nhiem-vu-thang-9-va-cac-thang-cuoi-nam-2025.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://npc.com.vn/Uploads/PublicOther/2025/10/13/16/tcbc-evnnpc-hoan-thanh-toan-dien-cac-chi-tieu-9-thang-dau-nam-2025-phan-dau-hoan-thanh-xuat-sac-nhiem-vu-ca-nam.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://npc.com.vn/Uploads/PublicOther/2025/11/12/17/tcbc-evnnpc-tinh-hinh-sxkd-thang-10-nhiem-vu-2-thang-cuoi-nam-2025.pdf#page=1)
- [THÔNG CÁO BÁO CHÍ](https://npc.com.vn/Uploads/PublicOther/2025/12/22/09/9-12-tcbc-evnnpc-tinh-hinh-sxkd-thang-11-nhiem-vu-thang-cuoi-nam-2025.pdf#page=1)
- [Đội ngũ công nhân Công ty Điện lực Hưng Yên– 27 năm thắp sáng niềm tin](https://npc.com.vn/bai-viet-van-hoa-doanh-nghiep/doi-ngu-cong-nhan-cong-ty-dien-luc-hung-yen-27-nam-thap-sang-niem-tin-37789.html)
- [Hạ tầng điện cần đi trước một bước để đón sóng đầu tư](https://npc.com.vn/du-an-dau-tu/ha-tang-dien-can-di-truoc-mot-buoc-de-don-song-dau-tu-41967.html)
- [Đảng bộ Công ty Điện lực Hưng Yên: Tăng cường phối hợp với cấp ủy địa phương, đẩy mạnh công tác xây dựng Đảng](https://npc.com.vn/npc-va-khach-hang/dang-bo-cong-ty-dien-luc-hung-yen-tang-cuong-phoi-hop-voi-cap-uy-dia-phuong-day-manh-cong-tac-xay-dung-dang-51000.html)
- [Công ty Điện lực Hưng Yên: Đồng hành cùng doanh nghiệp sử dụng năng lượng tiết kiệm, phát triển xanh](https://npc.com.vn/tiet-kiem-nang-luong/cong-ty-dien-luc-hung-yen-dong-hanh-cung-doanh-nghiep-su-dung-nang-luong-tiet-kiem-phat-trien-xanh-50761.html)
- [261 Điện lực trong EVNNPC đang thực hiện tốt sứ mệnh “Cung ứng điện an toàn, ổn định và liên tục, phục vụ đắc lực sự nghiệp phát triển KT-XH tại 27 tỉnh, thành phố khu vực phía Bắc”](https://npc.com.vn/tin-dien-luc-mien-bac/261-dien-luc-trong-evnnpc-dang-thuc-hien-tot-su-menh-cung-ung-dien-an-toan-on-dinh-va-lien-tuc-phuc-vu-dac-luc-su-nghiep-phat-trien-kt-xh-tai-27-tinh-thanh-pho-khu-vuc-phia-bac-41638.html)
- [Bà Đỗ Nguyệt Ánh – Bí thư Đảng ủy, Chủ tịch HĐTV EVNNPC làm việc với Công ty Điện lực Nghệ An: Đổi mới quản trị, chủ động nâng cao năng lực cung ứng điện năm 2027](https://npc.com.vn/tin-dien-luc-mien-bac/ba-do-nguyet-anh-bi-thu-dang-uy-chu-tich-hdtv-evnnpc-lam-viec-voi-cong-ty-dien-luc-nghe-an-doi-moi-quan-tri-chu-dong-nang-cao-nang-luc-cung-ung-dien-nam-2027-53531.html)
- [Công ty Điện lực Hưng Yên nỗ lực hoàn thành chỉ tiêu 9 tháng đầu năm, tiếp tục bứt phá về đích năm 2026](https://npc.com.vn/tin-dien-luc-mien-bac/cong-ty-dien-luc-hung-yen-no-luc-hoan-thanh-chi-tieu-9-thang-dau-nam-tiep-tuc-but-pha-ve-dich-nam-2026-51291.html)
- [EVNNPC chủ động các giải pháp bảo đảm cung ứng điện năm 2027](https://npc.com.vn/tin-dien-luc-mien-bac/evnnpc-chu-dong-cac-giai-phap-bao-dam-cung-ung-dien-nam-2027-53412.html)
- [Ổn định tổ chức sau sáp nhập - Công ty Điện lực Phú Thọ tập trung thực hiện nhiệm vụ SXKD cuối năm 2025](https://npc.com.vn/tin-dien-luc-mien-bac/on-dinh-to-chuc-sau-sap-nhap-cong-ty-dien-luc-phu-tho-tap-trung-thuc-hien-nhiem-vu-sxkd-cuoi-nam-2025-45582.html)
- [PC Hưng Yên triển khai kịp thời các công việc cần kíp và tăng cường ý chí thống nhất tạo sức mạnh tập thể sau hợp nhất](https://npc.com.vn/tin-dien-luc-mien-bac/pc-hung-yen-trien-khai-kip-thoi-cac-cong-viec-can-kip-va-tang-cuong-y-chi-thong-nhat-tao-suc-manh-tap-the-sau-hop-nhat-45595.html)
- [Rà soát tình hình thực hiện các chỉ tiêu kế hoạch SXKD năm 2022 và đăng ký kế hoạch năm 2023 với EVN](https://npc.com.vn/tin-dien-luc-mien-bac/ra-soat-tinh-hinh-thuc-hien-cac-chi-tieu-ke-hoach-sxkd-nam-2022-va-dang-ky-ke-hoach-nam-2023-voi-evn-23962.html)
- [Sản xuất kinh doanh khó khăn, EVNNPC nỗ lực tiết giảm chi phí](https://npc.com.vn/tin-dien-luc-mien-bac/san-xuat-kinh-doanh-kho-khan-evnnpc-no-luc-tiet-giam-chi-phi-25245.html)
- [PC Nghệ An triển khai đồng bộ các giải pháp hoàn thành nhiệm vụ SXKD năm 2024, quyết tâm thực hiện tốt nhiệm vụ năm 2025](https://npc.com.vn/tin-tuc/pc-nghe-an-trien-khai-dong-bo-cac-giai-phap-hoan-thanh-nhiem-vu-sxkd-nam-2024-quyet-tam-thuc-hien-tot-nhiem-vu-nam-2025-42987.html)
- [Báo cáo tình hình kinh tế - xã hội tháng Năm và 5 tháng đầu năm 2019 - THỐNG KÊ THÀNH PHỐ HÀ NỘI](https://thongkehanoi.nso.gov.vn/tinh-hinh-kinh-te-xa-hoi/99)
- [Miền Nam tiết kiệm hơn 6,24 tỷ kWh điện, bảo đảm cung ứng điện ổn định](https://via.gov.vn//tin-tuc/t24997/mien-nam-tiet-kiem-hon-6-24-ty-kwh-dien-bao-dam-cung-ung-dien-on-dinh)
- [Dự án thúc đẩy tiết kiệm năng lượng trong lĩnh vực công nghiệp việt nam](https://via.gov.vn/News/Print/24997)
- [Miền Nam tiết kiệm hơn 6,24 tỷ kWh điện, bảo đảm cung ứng điện ổn định](https://via.gov.vn/tin-tuc/t24997/mien-nam-tiet-kiem-hon-6-24-ty-kwh-dien-bao-dam-cung-ung-dien-on-dinh)
- [EVN đảm bảo cung ứng điện 6 tháng đầu năm, chủ động chuẩn bị cho năm 2027](https://vioit.moit.gov.vn/vn/tin-hoat-dong-nganh/evn-dam-bao-cung-ung-dien-6-thang-dau-nam--chu-dong-chuan-bi-cho-nam-2027-6897.4056.html)
- [EVNNPC duy trì tăng trưởng và thúc đẩy nhiệm vụ cuối năm 2026](https://vnhn.aicms.vn/vi/evnnpc-duy-tri-tang-truong-va-thuc-day-nhiem-vu-cuoi-nam-2026-57166.htm)
- [Trung tâm CSKH Điện lực miền Nam](https://www.cskh.evnspc.vn/TinTuc/TinTucChiTiet?MaTinBai=2288)
- [Trung tâm CSKH Điện lực miền Nam](https://www.cskh.evnspc.vn/TinTuc/TinTucChiTiet?MaTinBai=2794)
- [Trung tâm CSKH Điện lực miền Nam](https://www.cskh.evnspc.vn/TinTuc/TinTucChiTiet?MaTinBai=2994)
- [Trung tâm CSKH Điện lực miền Nam](https://www.cskh.evnspc.vn/TinTuc/TinTucChiTiet?MaTinBai=3177)
- [EVN đảm bảo cung ứng điện 6 tháng đầu năm, chủ động chuẩn bị cho năm 2027](https://www.evn.com.vn/d/vi-VN/news/EVN-dam-bao-cung-ung-dien-6-thang-dau-nam-chu-dong-chuan-bi-cho-nam-2027-0-0-508841)
- [EVN đảm bảo cung ứng điện 6 tháng đầu năm, chủ động chuẩn bị cho năm 2027](https://www.evn.com.vn/d/vi-VN/news/EVN-dam-bao-cung-ung-dien-6-thang-dau-nam-chu-dong-chuan-bi-cho-nam-2027-60-12-508841)
- [EVN và thành phố Huế thống nhất giải pháp phát triển hệ thống điện theo Quy hoạch điện VIII điều chỉnh](https://www.evn.com.vn/d/vi-VN/news/EVN-va-thanh-pho-Hue-thong-nhat-giai-phap-phat-trien-he-thong-dien-theo-Quy-hoach-dien-VIII-dieu-chinh-60-12-509514)
- [EVNHANOI: Hơn 222.000 khách hàng ký cam kết tiết kiệm điện](https://www.evn.com.vn/d/vi-VN/news/EVNHANOI-Hon-222000-khach-hang-ky-cam-ket-tiet-kiem-dien-60-3100-507122)
- [Nửa đầu 2025, sản lượng điện thương phẩm của EVNNPC tăng 5,49% so với cùng kỳ năm trước](https://www.evn.com.vn/d/vi-VN/news/Nua-dau-2025-san-luong-dien-thuong-pham-cua-EVNNPC-tang-549-so-voi-cung-ky-nam-truoc-60-3557-503517)
- [Thành phố Hồ Chí Minh tiết kiệm hơn 1,9 triệu kWh trong 6 tháng đầu năm](https://www.evn.com.vn/d/vi-VN/news/Thanh-pho-Ho-Chi-Minh-tiet-kiem-hon-19-trieu-kWh-trong-6-thang-dau-nam-60-635-509147)
- [Tỉnh Khánh Hòa phối hợp EVN tháo gỡ vướng mắc, bảo đảm cung ứng điện và triển khai Quy hoạch điện VIII điều chỉnh](https://www.evn.com.vn/d/vi-VN/news/Tinh-Khanh-Hoa-phoi-hop-EVN-thao-go-vuong-mac-bao-dam-cung-ung-dien-va-trien-khai-Quy-hoach-dien-VIII-dieu-chinh-60-12-509610)
- [Tình hình hoạt động 6 tháng đầu năm 2026; mục tiêu, nhiệm vụ công tác 6 tháng cuối năm 2026](https://www.evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-6-thang-dau-nam-2026-muc-tieu-nhiem-vu-cong-tac-6-thang-cuoi-nam-2026-60-142-508837)
- [Tình hình hoạt động tháng 10 năm 2026; mục tiêu, nhiệm vụ công tác tháng 11 năm 2026](https://www.evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-thang-10-nam-2026-muc-tieu-nhiem-vu-cong-tac-thang-11-nam-2026-60-142-510184)
- [Tình hình hoạt động tháng 5 năm 2026; mục tiêu, nhiệm vụ công tác tháng 6 năm 2026](https://www.evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-thang-5-nam-2026-muc-tieu-nhiem-vu-cong-tac-thang-6-nam-2026-60-142-508495)
- [Tình hình hoạt động tháng 7 năm 2026; mục tiêu, nhiệm vụ công tác tháng 8 năm 2026](https://www.evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-thang-7-nam-2026-muc-tieu-nhiem-vu-cong-tac-thang-8-nam-2026-60-142-509224)
- [Tình hình hoạt động tháng 8 năm 2025; mục tiêu, nhiệm vụ công tác tháng 9 năm 2025](https://www.evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-thang-8-nam-2025-muc-tieu-nhiem-vu-cong-tac-thang-9-nam-2025-60-142-504709)
- [Tình hình hoạt động tháng 8 năm 2026; mục tiêu, nhiệm vụ công tác tháng 9 năm 2026](https://www.evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-thang-8-nam-2026-muc-tieu-nhiem-vu-cong-tac-thang-9-nam-2026-60-142-509601)
- [Tình hình hoạt động tháng 9 năm 2026; nhiệm vụ trọng tâm 3 tháng cuối năm 2026](https://www.evn.com.vn/d/vi-VN/news/Tinh-hinh-hoat-dong-thang-9-nam-2026-nhiem-vu-trong-tam-3-thang-cuoi-nam-2026-60-142-509877)
- [Lãnh đạo EVN làm việc với Tổng cục Thống kê về công tác dữ liệu](https://www.evn.com.vn/d6/news/Lanh-dao-EVN-lam-viec-voi-Tong-cuc-Thong-ke-ve-cong-tac-du-lieu-6-12-124143.aspx)
- [Tình hình hoạt động 6 tháng đầu năm 2024; mục tiêu, nhiệm vụ công tác tháng 7 và các tháng còn lại của năm 2024](https://www.evn.com.vn/d6/news/Tinh-hinh-hoat-dong-6-thang-dau-nam-2024-muc-tieu-nhiem-vu-cong-tac-thang-7-va-cac-thang-con-lai-cua-nam-2024-6-12-125049.aspx)
- [Tình hình hoạt động 6 tháng đầu năm 2024; mục tiêu, nhiệm vụ công tác tháng 7 và các tháng còn lại của năm 2024](https://www.evn.com.vn/d6/news/Tinh-hinh-hoat-dong-6-thang-dau-nam-2024-va-muc-tieu-nhiem-vu-cong-tac-thang-7-va-cac-thang-con-lai-cua-nam-2024-6-12-125049.aspx)
- [Tình hình hoạt động tháng 10 và mục tiêu, nhiệm vụ công tác tháng 11/2023](https://www.evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-10-va-muc-tieu-nhiem-vu-cong-tac-thang-112023-0-12-122345.aspx)
- [Tình hình hoạt động tháng 10 và mục tiêu, nhiệm vụ công tác tháng 11/2023](https://www.evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-10-va-muc-tieu-nhiem-vu-cong-tac-thang-112023-6-12-122345.aspx)
- [Tình hình hoạt động tháng 5 năm 2024 và mục tiêu, nhiệm vụ công tác tháng 6/2024](https://www.evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-5-nam-2024-va-muc-tieu-nhiem-vu-cong-tac-thang-62024-6-12-124683.aspx)
- [Tình hình hoạt động tháng 5 năm 2024 và mục tiêu, nhiệm vụ công tác tháng 6/2024](https://www.evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-5-nam-2024-va-muc-tieu-nhiem-vu-cong-tac-thang-62024-66-142-124683.aspx)
- [Tình hình hoạt động tháng 7 năm 2023 và mục tiêu, nhiệm vụ công tác tháng 8/2023](https://www.evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-7-nam-2023-va-muc-tieu-nhiem-vu-cong-tac-thang-82023-6-12-121252.aspx)
- [Tình hình hoạt động tháng 8 và mục tiêu, nhiệm vụ công tác tháng 9/2023](https://www.evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-8-va-muc-tieu-nhiem-vu-cong-tac-thang-92023-6-12-121640.aspx)
- [Tình hình hoạt động tháng 9 năm 2023 và mục tiêu, nhiệm vụ công tác tháng 10/2023](https://www.evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-9-nam-2023-va-muc-tieu-nhiem-vu-cong-tac-thang-102023-6-12-121965.aspx)
- [Tình hình hoạt động tháng 9 năm 2023 và mục tiêu, nhiệm vụ công tác tháng 10/2023](https://www.evn.com.vn/d6/news/Tinh-hinh-hoat-dong-thang-9-nam-2023-va-muc-tieu-nhiem-vu-cong-tac-thang-102023-66-142-121965.aspx)
- [03. Bao cao Tong ket EVN 2023 - Tom tat (29.12.2023)](https://www.evn.com.vn/userfile/User/minhhanh/files/2024/6/BaocaoTongketEVN2023.pdf#page=3)
- [Thông tin quản lý](https://www.evn.com.vn/userfile/User/tcdl/files/2025/1/BanTinEVNSo22025-20250114165452946.pdf#page=6)
- [Bà Đỗ Nguyệt Ánh – Bí thư Đảng ủy, Chủ tịch HĐTV EVNNPC làm việc với Công ty Điện lực Nghệ An: Đổi mới quản trị, chủ động nâng cao năng lực cung ứng điện năm 2027](https://www.npc.com.vn/tin-dien-luc-mien-bac/ba-do-nguyet-anh-bi-thu-dang-uy-chu-tich-hdtv-evnnpc-lam-viec-voi-cong-ty-dien-luc-nghe-an-doi-moi-quan-tri-chu-dong-nang-cao-nang-luc-cung-ung-dien-nam-2027-53531.html)
- [Công ty Điện lực Hưng Yên nỗ lực hoàn thành chỉ tiêu 9 tháng đầu năm, tiếp tục bứt phá về đích năm 2026](https://www.npc.com.vn/tin-dien-luc-mien-bac/cong-ty-dien-luc-hung-yen-no-luc-hoan-thanh-chi-tieu-9-thang-dau-nam-tiep-tuc-but-pha-ve-dich-nam-2026-51291.html)
- [Báo cáo tình hình kinh tế – xã hội tháng 8 và 8 tháng năm 2023](https://www.nso.gov.vn/bai-top/2023/08/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-8-va-8-thang-nam-2023/)
- [Báo cáo tình hình kinh tế – xã hội quý III và 9 tháng năm 2024](https://www.nso.gov.vn/bai-top/2024/10/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2024/)
- [Báo cáo tình hình kinh tế – xã hội tháng Tám và 8 tháng năm 2025](https://www.nso.gov.vn/bai-top/2025/09/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-tam-va-8-thang-nam-2025/)
- [Báo cáo tình hình kinh tế – xã hội quý III và 9 tháng năm 2025](https://www.nso.gov.vn/bai-top/2025/10/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2025/)
- [Báo cáo tình hình kinh tế – xã hội Quý II và sáu tháng đầu năm 2026](https://www.nso.gov.vn/bai-top/2026/07/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-ii-va-sau-thang-dau-nam-2026/)
- [Báo cáo tình hình kinh tế – xã hội quý III và 9 tháng năm 2026](https://www.nso.gov.vn/bai-top/2026/10/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2026/)
- [Báo cáo tình hình kinh tế xã hội hàng tháng – Trang 8](https://www.nso.gov.vn/bao-cao-tinh-hinh-kinh-te-xa-hoi-hang-thang/?paged=8)
- [Báo cáo tình hình kinh tế xã hội hàng tháng – Trang 9](https://www.nso.gov.vn/bao-cao-tinh-hinh-kinh-te-xa-hoi-hang-thang/?paged=9)
- [Doanh nghiệp – Trang 49](https://www.nso.gov.vn/category/doanh-nghiep/page/49/)
- [Giáo dục – Trang 18](https://www.nso.gov.vn/category/giao-duc/page/18/)
- [Báo cáo tình hình kinh tế – xã hội tháng 10 và 10 tháng năm 2018](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/04/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-10-va-10-thang-nam-2018/)
- [Báo cáo tình hình kinh tế – xã hội tháng 7 và 7 tháng năm 2018](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/04/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-7-va-7-thang-nam-2018/)
- [BÁO CÁO TÌNH HÌNH KINH TẾ – XÃ HỘI THÁNG 02 VÀ 2 THÁNG ĐẦU NĂM 2016](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/05/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-02-va-2-thang-dau-nam-2016/)
- [BÁO CÁO TÌNH HÌNH KINH TẾ – XÃ HỘI THÁNG 11 VÀ 11 THÁNG NĂM 2016](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/05/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-11-va-11-thang-nam-2016/)
- [BÁO CÁO TÌNH HÌNH KINH TẾ – XÃ HỘI THÁNG 4 VÀ 4 THÁNG ĐẦU NĂM 2016](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/05/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-4-va-4-thang-dau-nam-2016/)
- [BÁO CÁO TÌNH HÌNH KINH TẾ – XÃ HỘI THÁNG 10 VÀ 10 THÁNG NĂM 2015](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/07/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-10-va-10-thang-nam-2015/)
- [BÁO CÁO TÌNH HÌNH KINH TẾ – XÃ HỘI THÁNG 8 VÀ 8 THÁNG NĂM 2015](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/07/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-8-va-8-thang-nam-2015/)
- [Báo cáo tình hình kinh tế – xã hội tháng 01 năm 2014](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/07/tinh-hinh-kinh-te-xa-hoi-thang-01-nam-2014/)
- [Báo cáo tình hình kinh tế – xã hội tháng 4 và 4 tháng năm 2014](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/07/tinh-hinh-kinh-te-xa-hoi-thang-tu-va-4-thang-nam-2014/)
- [Báo cáo tình hình kinh tế – xã hội quý II và 6 tháng năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/10/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-ii-va-6-thang-dau-nam-2019/)
- [Báo cáo tình hình kinh tế – xã hội quý III và 9 tháng năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/10/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2019/)
- [Thông cáo báo chí về tình hình kinh tế – xã hội quý II và 6 tháng năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/10/thong-cao-bao-chi-ve-tinh-hinh-kinh-te-xa-hoi-quy-ii-va-6-thang-dau-nam-2019/)
- [Thông cáo báo chí về tình hình kinh tế – xã hội quý III và 9 tháng năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/10/thong-cao-bao-chi-ve-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2019/)
- [Dữ liệu và Số liệu thống kê](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/12/)
- [Báo cáo tình hình kinh tế – xã hội quý IV và năm 2019](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/12/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-iv-va-nam-2019/)
- [Báo cáo tình hình kinh tế – xã hội tháng 10 và 10 tháng năm 2012](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2019/12/tinh-hinh-kinh-te-xa-hoi-thang-muoi-va-muoi-thang-nam-2019/)
- [Báo cáo tình hình kinh tế – xã hội quý I năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/03/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-i-nam-2020/)
- [Báo cáo tình hình kinh tế – xã hội quý II và 6 tháng năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/06/bao-cao-tinh-hinh-kinh-te-xa-hoi-6-thang-dau-nam-2020/)
- [Thông cáo báo chí tình hình kinh tế – xã hội quý III và 9 tháng năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/09/thong-cao-bao-chi-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2020/)
- [Báo cáo tình hình kinh tế – xã hội quý III và 9 tháng năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/09/tinh-hinh-kinh-te-xa-hoi-thang-9-va-9-thang-nam-2020/)
- [Báo cáo tình hình kinh tế – xã hội tháng 11 và 11 tháng năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/11/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-11-va-11-thang-nam-2020/)
- [Báo cáo tình hình kinh tế – xã hội quý IV và năm 2020](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/12/baocao-tinh-hinh-kinh-te-xa-hoi-quy-iv-va-nam-2020/)
- [Báo cáo tình hình kinh tế-xã hội tháng 8 và 8 tháng năm 2021](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2021/08/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-8-va-8-thang-nam-2021/)
- [Báo cáo tình hình kinh tế – xã hội quý III và 9 tháng năm 2021](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2021/09/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2021/)
- [Thông cáo báo chí tình hình kinh tế – xã hội quý III và 9 tháng năm 2021](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2021/09/thong-cao-bao-chi-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2021/)
- [Báo cáo tình hình kinh tế – xã hội Quý II và 6 tháng đầu năm 2022](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2022/06/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-ii-va-6-thang-dau-nam-2022/)
- [Báo cáo tình hình kinh tế – xã hội quý III và 9 tháng năm 2022](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2022/09/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2022/)
- [Thông cáo báo chí tình hình kinh tế – xã hội quý III và 9 tháng năm 2022](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2022/09/thong-cao-bao-chi-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2022/)
- [Báo cáo tình hình kinh tế – xã hội quý III và 9 tháng năm 2023](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2023/09/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2023/)
- [Thông cáo báo chí tình hình kinh tế – xã hội quý III và 9 tháng năm 2023](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2023/09/thong-cao-bao-chi-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2023/)
- [Báo cáo tình hình kinh tế – xã hội Quý II và 6 tháng đầu năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2024/06/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-ii-va-sau-thang-dau-nam-2024/)
- [Báo cáo tình hình kinh tế – xã hội tháng Tám và 8 tháng năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2024/09/bao-cao-tinh-hinh-kinh-te-xa-hoi-thang-tam-va-8-thang-nam-2024/)
- [Thông cáo báo chí tình hình kinh tế – xã hội quý III và 9 tháng năm 2024](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2024/10/thong-cao-bao-chi-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2024/)
- [Thông cáo báo chí tình hình kinh tế – xã hội quý III và 9 tháng năm 2025](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2025/10/thong-cao-bao-chi-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2025/)
- [Thông cáo báo chí tình hình kinh tế – xã hội quý III và 9 tháng năm 2026](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/10/thong-cao-bao-chi-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2026/)
- [Thông cáo báo chí tình hình kinh tế – xã hội quý IV và năm 2025](https://www.nso.gov.vn/tin-tuc-thong-ke/2026/01/thong-cao-bao-chi-tinh-hinh-kinh-te-xa-hoi-quy-iv-va-nam-2025/)
- [Báo cáo tình hình kinh tế – xã hội quý III và 9 tháng năm 2026](https://www.nso.gov.vn/tin-tuc-thong-ke/2026/10/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-iii-va-9-thang-nam-2026/)
- [BỘ KẾ HOẠCH VÀ ĐẦU TƯ](https://www.nso.gov.vn/wp-content/uploads/2019/12/Lich-pho-bien-thong-tin-thong-ke-nam-2020-1.pdf#page=4)
- [Chỉ số sản xuất công nghiệp giai đoạn 2016-2020](https://www.nso.gov.vn/wp-content/uploads/2021/06/Dong-thai-va-thuc-trang-2016-2020.pdf#page=92)
- [BÁO CÁO ĐIỀU HÀNH SẢN XUẤT THÁNG 8 NĂM 2026 - F-BCH - Studocu](https://www.studocu.vn/vn/document/truong-cao-dang-y-te-dong-thap/duoc-k12/bao-cao-dieu-hanh-san-xuat-thang-8-nam-2026-f-bch/177761604?origin=related-document)
- [EVNNPC duy trì đà tăng trưởng, bảo đảm cung ứng điện những tháng cuối năm | VCCI](https://www.vcci.com.vn/tin-tuc/evnnpc-duy-tri-da-tang-truong-bao-dam-cung-ung-dien-nhung-thang-cuoi-nam)

### Nguồn không mở được hoặc định dạng không đọc được qua kênh truy xuất

- NSO từ môi trường tải trực tiếp trả lỗi hết thời gian. Kho chuyên đề và nhiều báo cáo vẫn đọc được qua kết quả mở trang. Bản chuyên đề tháng 08/2022 trong kho trả lỗi nội bộ, đã dùng báo cáo kinh tế–xã hội cùng kỳ.
- [URL chuyên đề IIP tháng 03/2025 đã thử](https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2025/04/chi-so-san-xuat-cong-nghiep-thang-ba-nam-2025/) báo không mở được. Báo cáo quý I/2025 có số theo quý.
- [Tệp DOCX thông cáo EVN tháng 09/2026](https://www.evn.com.vn/userfile/User/tcdl/files/2026/10/TCBCthang9nam2026-20261006121358798.docx) báo không mở được. Bản HTML chính thức mở được.
- [PDF phương thức vận hành EVNHANOI](https://apicskh.evnhanoi.com.vn/ckfinder/userfiles/files/PTVH%20ng%C3%A0y%2025_10_2025.pdf) trả Request Rejected. Trang 2 của Phụ lục EVNHANOI 2022 đọc được dạng bảng văn bản, còn yêu cầu ảnh trang bị từ chối.
- Các ô trống khác mang nghĩa chưa tìm thấy bằng chứng công khai đủ điều kiện trong đợt rà soát. Phạm vi này không xác định liệu có dữ liệu nội bộ hoặc tài liệu chưa được lập chỉ mục.
