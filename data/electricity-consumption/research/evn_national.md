# Kiểm kê nguồn: điện thương phẩm toàn EVN và toàn quốc (evn_national)

Ngày khảo sát: 07/12/2026. Tệp thô: `data/electricity-consumption/raw/evn_national.json` (243 bản ghi: 219 `EVN`, 24 `VN`; 175 tháng/YTD, 10 quý, 58 năm). Tài liệu tải về nằm trong thư mục scratchpad riêng, không chạy code từ đó.

## 1. Kết luận ngắn

- Không nguồn nào công bố đủ chuỗi tháng/quý theo năm nhóm. Chỉ có tổng điện thương phẩm toàn EVN theo tháng (ước) trong các thông cáo báo chí hàng tháng của EVN từ 2017 đến 05/2022, rồi gián đoạn. Từ 06/2022 đến 12/2023 thông cáo EVN không còn nêu điện thương phẩm; từ 2024 chỉ nêu lũy kế + tăng trưởng một số thành phần; từ 2025 thông cáo tháng/quý của EVN (trang evn.com.vn mục Thông cáo báo chí) không nêu điện thương phẩm, số liệu chỉ xuất hiện trong phát biểu lãnh đạo/bản tin/báo chí.
- Breakdown theo thành phần phụ tải: (a) tăng trưởng YoY theo nhóm trong một số kỳ (2020, 02/2021, 2024, 2026); (b) sản lượng tuyệt đối năm của Công nghiệp & XD và Quản lý – tiêu dùng dân cư (2020–2024 từ bảng NSO; 2023 từ EVN), Dịch vụ thương mại (2024, 2025); (c) tỷ trọng năm 2025 đủ bốn nhóm. Không có kỳ nào đủ 5 nhóm sản lượng tuyệt đối + tổng cùng phạm vi.
- Không có số khớp cả nhóm "Các hoạt động khác" ở đâu cả. Nông–lâm–thủy sản chỉ có tỷ trọng và tăng trưởng 2025 (qua VietnamNet dẫn họp báo NSO).
- Lũy kế được lưu thô dạng YTD (kỳ 01/01 đến cuối tháng N, `frequency=MONTHLY`, `period_type=YTD`). Q1 lưu `QUARTERLY`/`SINGLE_PERIOD`. Không có Q2, Q3, Q4 trực tiếp (pipeline trừ YTD).

## 2. Khái niệm và phạm vi

| Khái niệm | geography_id | Nguồn dùng | Ghi chú |
|---|---|---|---|
| Điện thương phẩm toàn EVN | `EVN` | Thông cáo EVN, báo cáo tổng kết EVN, phát biểu lãnh đạo EVN | Thông cáo 2017–2019 ghi "toàn EVN" gồm bán cho Lào, Campuchia; có câu riêng "nội địa tăng x%" (bỏ qua, không phải TOTAL cùng phạm vi, không có mã geography tương ứng). Báo cáo 2019: 209,42 tỷ kWh toàn EVN, nội địa 207,7. Chưa xác định năm nào EVN thôi gộp xuất khẩu, nên `scope_version = EVN-GROUP-COMMERCIAL` cho cả chuỗi. Điện mặt trời mái nhà tự dùng, điện tự dùng của nhà máy, điện bán trực tiếp ngoài EVN KHÔNG nằm trong số này (VietnamNet/NSO: ước 10 tỷ kWh tự dùng ĐMT năm 2025, 7,56 tỷ kWh năm 2024, tức 2,75% điện thương phẩm). |
| Tiêu thụ cuối cùng toàn quốc | `VN` | Chỉ các nguồn có chữ "toàn quốc" | KHÔNG có nguồn nào công bố tiêu thụ cuối cùng toàn quốc gồm cả ngoài EVN. 24 bản ghi `VN` chỉ là nhãn "toàn quốc" của nguồn, nhưng số khớp số EVN (xem mục 4). `scope_version` ghi rõ: `NSO-2026-01-EVN-DATA-LABELLED-NATIONAL`, `EVN-RELEASE-LABELLED-NATIONAL`, `MOIT-PDP8-REVIEW-LABELLED-NATIONAL`. Đừng coi là toàn quốc thật, đừng dựng `VN` từ các số này nếu người dùng muốn định nghĩa chặt. |
| Điện thương phẩm theo hệ số "thương phẩm" và các số liệu phát điện (sản xuất và nhập khẩu, truyền tải, tiêu thụ bình quân ngày toàn hệ thống NSMO) | không nạp | Thông cáo EVN | Không phải điện thương phẩm. Không nạp. |

Phân loại khách hàng khác nhau giữa các nguồn, nên `customer_segment_id` chỉ gán khi tên gốc trùng khung chuẩn:

- `INDUSTRY_CONSTRUCTION`: "công nghiệp - xây dựng", "công nghiệp & xây dựng", "CNXD". Bản ghi "công nghiệp" đơn thuần (EVN 2020, 2023), "công nghiệp - sản xuất" (05/2024), "phục vụ công nghiệp" (2026) để `null` và giữ tên gốc. NSO gọi cùng con số 129,22 (2023) là "Công nghiệp & XD" nên có thể là cùng nhóm, nhưng EVN nói "công nghiệp".
- `RESIDENTIAL_ADMIN`: "quản lý tiêu dùng", "Quản lý-TDDC". "Sinh hoạt" (EVN 2020 Q3, 2024, 2026) để `null`.
- `COMMERCIAL_SERVICES`: "Thương nghiệp, KS-NH" (EVN 2023), "Dịch vụ thương mại" và "Hotels and restaurants" trong bảng NSO. "dịch vụ thương mại", "kinh doanh dịch vụ", "thương mại - dịch vụ" trong thông cáo EVN để `null` (chưa chứng minh trùng phạm vi, dù NSO ghi 4,77% cho "Dịch vụ thương mại" và VietnamNet ghi 4,8% cho "Hotels and restaurants", cùng nguồn).
- `AGRICULTURE`: chỉ "Agriculture, forestry, and fisheries" 2025. "Nông nghiệp" (EVN 2024) để `null`.
- `OTHER`: không có nguồn nào.

## 3. Kiểm kê theo nguồn

### 3.1 Thông cáo báo chí hàng tháng của EVN (nguồn chính, chuỗi tổng)

Danh mục: https://evn.com.vn/vi-VN/news-l/Thong-cao-bao-chi-60-142?page=N (duyệt 60 trang, 726 bài, ID 10682 đến 510559). Mẫu URL bài: `https://evn.com.vn/d/vi-VN/news/<slug>-60-142-<ID>`. Đã mở 86 bài "Tình hình hoạt động tháng/quý/6 tháng/9 tháng" từ 05/2017 đến 11/2026.

Có số điện thương phẩm toàn EVN (tháng, YTD, Q1):

| Năm | Kỳ có số trong thông cáo (ID bài) | Ghi chú |
|---|---|---|
| 2017 | T5 (20079), 6T (20256), T7 (20391), T8 (20558), 9T (20696), T10 (20844), T11 (21036) | Tháng và YTD, kèm tăng trưởng YTD. Tháng đơn lẻ không có YoY trong bài. Khoảng thiếu: T1–T4, T6, T9, T12 (không có bài tương ứng trong danh mục đã duyệt, hoặc bài không nêu thương phẩm; chưa kiểm tra từng bài 2017 trước 05/2017). |
| 2018 | T1 (21306), Q1 (21541), T4 (21675), T5 (21788), 6T (21971), T7 (22120), T8 (22267), 9T (22385), T10 (22589), T11 (22826) | Thiếu T2, T3, T6, T9, T12 tháng đơn; có Q1 và các YTD nên tháng thiếu suy ra được sau (do pipeline, không do tôi). |
| 2019 | T2 (23282), Q1 (23452), T4 (23673), T5 (23810), 6T (24027), T8 (24335), 10T "toàn quốc" (24645) | Bài T1, T3, T6, T7, T9, T11, T12 2019 không có trong danh mục "Thông cáo báo chí" (kiểm tra bằng crawl, không tìm bằng đường khác). Bù bằng Hình 3 của báo cáo tóm tắt 2019 (tăng trưởng YoY 12 tháng, chỉ đọc nhãn %). |
| 2020 | T1 (25106), Q1 (25396), T4, T5, 6T, T7, T8, T9, T10 (25556 đến 26937) | Từ T4/2020 chuyển từ "ước đạt" sang "đạt". Thiếu T2, T3, T6, T11, T12 (và Q4). 2020 cả năm 215,2 (ước, bài 27/11/2020). |
| 2021 | 2T (27614), Q1 (27760), T4 (28038), T5 (28253), 6T (28487), T7, T8, T9, T10, T11 (28716 đến 29649) | Thiếu T1, T3, T6 tháng đơn, T12. |
| 2022 | T2 (30152), T3 (30311), T4 (30494), T5 (30626) | Từ bài T6/2022 (30816) trở đi KHÔNG còn câu điện thương phẩm. Thiếu T1 và T6–T12 (chỉ có tổng cả năm kiểm toán). |
| 2023 | không có | 12 bài đã mở, chỉ có "sản lượng tiêu thụ điện bình quân ngày toàn hệ thống dự kiến" (số NSMO, không phải thương phẩm). |
| 2024 | 5T, 6T, 7T (có tăng trưởng thành phần); 9T, 10T (chỉ tăng trưởng thành phần, không nêu tổng thương phẩm) | Kèm Bản tin EVN 26/2024: 6T 135,64 tỷ kWh +14,26% (thông cáo ghi +14,3%). Thiếu T1–T4, T8, T11, T12 (bài T1/Q1/T4 2024 không có thương phẩm). |
| 2025 | không có trong thông cáo | Thông cáo 02, Q1, T4, T5, 6T, T8, Q3, T10 2025 đã mở, không có điện thương phẩm. |
| 2026 | không có trong thông cáo (T5, 6T, T7 đến T10 2026 đã mở) | Số 2026 lấy từ bản tin và báo chí (mục 3.3). |

Lưu ý định nghĩa trong thông cáo: các số ghi "ước đạt" là ước tại ngày công bố (lập 3 đến 19 ngày sau cuối tháng), `data_status = ESTIMATED_BY_SOURCE`; số ghi "đạt" từ T4/2020 trở đi lưu `PRELIMINARY`. Hai bài liên tiếp cho số khác nhau về cùng kỳ (ví dụ lũy kế 4T 2018 58,34; lũy kế 5T 74,42 trừ ra 16,08, bài T5 ghi 16,02; Q1 2020 49,28 + T4 17,126 = 66,41 so với YTD4 66,37) là chênh do ước, không ghi đè; mỗi số nằm trong bản ghi riêng theo ngày công bố.

Bất thường cần để ý (đã lưu đúng như nguồn, không sửa):
- Thông cáo 10/2020: tháng 10 tăng 3,12% và lũy kế 10 tháng cũng tăng 3,12% (trùng hai số khác nhau, có thể sao chép nhầm; lũy kế 9 tháng là 3,09%).
- Thông cáo 05/2024 ghi "thương mại - dịch vụ tăng 18, 08%" (dấu cách thừa, trùng đúng số sinh hoạt 18,08%; nghi nhầm). Lưu 18,08 như nguồn.
- Thông cáo 08/2020: câu "điện cấp cho công nghiệp chỉ tăng 1,22%..." đứng sau câu lũy kế 8 tháng, "Trong đó" nên lưu là YTD 8 tháng (có thể là tháng 8 nếu đọc khác).

### 3.2 Báo cáo tổng kết EVN, Bộ Công Thương, Cục Thống kê

| Tài liệu | URL | Nội dung lấy |
|---|---|---|
| Báo cáo tóm tắt kết quả thực hiện kế hoạch năm 2019 (EVN) | https://www.evn.com.vn/userfile/User/tcdl/files/2019/12/Bao%20cao%20tong%20ket%20EVN%202019%20(Tomtat).pdf | Trang 2: năm 2019 209,42 tỷ kWh +8,87%, nội địa 207,7 +8,65%. Trang 3, Hình 3: tăng trưởng YoY từng tháng 2019 (8,9; 9,2; 10,6; 10,5; 11,3; 9,0; 10,5; 12,0; 8,4; 7,5; 5,2; 4,1). Cột sản lượng không có nhãn số, không đọc. |
| Báo cáo kết quả thực hiện kế hoạch năm 2023 (EVN) | https://evn.com.vn/userfile/User/minhhanh/files/2024/6/BaocaoTongketEVN2023.pdf | Trang 3: 2023 ước 251,25 tỷ kWh +3,52%; CNXD -2,23%; quản lý tiêu dùng +12,88%; Thương nghiệp, KS-NH +12,33%. Không ngày công bố trên tệp. |
| EVN tổng kết công tác kinh doanh và dịch vụ khách hàng năm 2023 (18/01/2024) | https://www.evn.com.vn/d/vi-VN/news/EVN-tong-ket-cong-tac-kinh-doanh-va-dich-vu-khach-hang-nam-2023-60-14-123012 | 2023: 253,052 tỷ kWh +4,26%; điện cấp cho công nghiệp 129,22 tỷ kWh (51,1%); quản lý tiêu dùng 90,7 (35,8%). Hai số 2023 khác (251,25 và 253,052) lưu thành hai bản ghi (revision_id 2 cho 251,25). |
| Bộ Công Thương công bố kết quả kiểm tra chi phí SXKD điện 2021 và 2022 | https://www.evn.com.vn/d/vi-VN/news/Bo-Cong-Thuong-cong-bo-ket-qua-kiem-tra-chi-phi-san-xuat-kinh-doanh-dien-nam-2021-va-2022-cua-EVN-60-12-119563 | 2021 225,30 +3,85%; 2022 242,72 +7,73% (`ACTUAL`). |
| Kết quả kiểm tra chi phí SXKD điện năm 2023 (MOIT, 10/10/2024) | https://moit.gov.vn/tin-tuc/thong-bao/ket-qua-kiem-tra-chi-phi-san-xuat-kinh-doanh-dien-nam-2023-cua-tap-doan-dien-luc-viet-nam2.html | 2023 253,05 +4,26% (`ACTUAL`). |
| Công tác kinh doanh và dịch vụ khách hàng EVN năm 2024 (17/12/2024) | https://www.evn.com.vn/d/vi-VN/news/Cong-tac-kinh-doanh-va-dich-vu-khach-hang-EVN-nam-2024-dat-nhieu-ket-qua-tich-cuc-60-3557-500644 | 2024 ước 275,95 +9,05%. |
| VCCI dẫn số liệu EVN năm 2024 | https://www.vcci.com.vn/tin-tuc/evn-nam-2024-da-hoan-thanh-nhiem-vu-bao-dam-cung-ung-dien | 2024 276,4 +9,24% (revision_id 2; trang không có ngày đăng đọc được). |
| Tạp chí Công Thương (hội nghị tổng kết EVN 30/12/2025) | https://tapchicongthuong.vn/evn-no-luc-dam-bao-cung-ung-dien-cho-phat-trien-kinh-te-xa-hoi-377103.htm | 2025 ước 287,9. |
| VietnamNet 07/01/2026 (dẫn EVN và họp báo NSO 05/01/2026) | https://vietnamnet.vn/en/vietnam-s-power-consumption-decouples-from-gdp-growth-in-2025-2479616.html | 2025: 287,85 +4,9%; tỷ trọng và tăng trưởng 2025: nông lâm thủy sản 3,5% (+1,1%), CN & XD 53% (+7,2%), Hotels and restaurants 5,4% (+4,8%), dân cư 33,7% (+1,1%). Nguồn thứ cấp. |
| NSO: Báo cáo phân tích hệ số đàn hồi điện/GDP năm 2025 (tháng 01/2026) | https://www.nso.gov.vn/tin-tuc-khac/2026/01/bao-cao-phan-tich-he-so-dan-hoi-dien-gdp-cua-viet-nam-nam-2025-va-du-bao-trong-tuong-lai-toi/ | Các bảng là ảnh (đọc bằng mắt): Bảng 4 (CN & XD và Quản lý-TDDC 2020–2024, tỷ kWh); bảng 2024–2025 (tổng, CN & XD, Dịch vụ thương mại, Quản lý-TDDC). Ngày đăng trên trang không đọc được nên `publication_date = null`. |
| Báo cáo đánh giá Quy hoạch phát triển điện lực quốc gia (Cục Điện lực, 01/2026) | https://vepg.vn/wp-content/uploads/2026/07/BAO-CAO-DANH-GIA-QUY-HOACH-PHAT-TRIEN-DIEN-LUC-QUOC-GIA.pdf | Trang 2: 2025 điện thương phẩm "toàn quốc" khoảng 288 tỷ kWh (làm tròn). Biểu đồ 2015–2025 là ảnh không có số. |
| Niên giám thống kê 2024 (NSO) | https://www.nso.gov.vn/wp-content/uploads/2025/06/NGTK-Cuc-TK-2024_BQ_PDF.pdf | Đã grep 1.268 trang: KHÔNG có điện thương phẩm theo thành phần, chỉ có điện sản xuất. |
| Báo cáo hoạt động SXCN và thương mại tháng 7/2025 (MOIT) | https://moit.gov.vn/upload/2005517/20250912/BAO_CAO_HOAT_DONG_SAN_XUAT_CONG_NGHIEP_VA_THUONG_MAI_THANG_7_NAM_2025_b4a72.pdf | Không có điện thương phẩm. |

### 3.3 Số 2026 (EVN và báo)

- Q1/2026: 68,47 tỷ kWh +7% (Bản tin EVN số 13/2026, trang 1, https://evn.com.vn/userfile/User/tcdl/files/2026/4/BanTinEVNSo132026-20260407151134357.pdf).
- 6T/2026: hơn 152,5 tỷ kWh +10,2%, miền Bắc +13,1% (trang tiếng Anh của EVN 07/07/2026: https://en.evn.com.vn/d/en-US/news/EVN-ensures-reliable-power-supply-in-first-half-of-2026-proactively-prepares-for-2027-60-163-501548). Một nguồn tìm kiếm khác ghi 151,8 +9,67% hoặc "xấp xỉ 152 +9,7%": chưa mở được bài gốc, chưa nạp, ghi ở đây để đối chiếu.
- 9T/2026: 236,3 tỷ kWh +9,27%; công nghiệp +7,75%; sinh hoạt +9,8% (Tạp chí Công Thương 22/10/2026: https://tapchicongthuong.vn/evn-chu-dong-cac-giai-phap-bao-dam-cung-ung-dien-tai-mien-nam-560135.htm). Bài ghi tên Phó TGĐ là "Ngô Sơn Hải" (bài khác ghi Nguyễn Sơn Hải); không ảnh hưởng số.
- 10T/2026: +9,84%; thương mại - dịch vụ +13,8%; quản lý tiêu dùng dân cư +9,91%; công nghiệp - xây dựng +8,84% (Báo Đầu tư 11/11/2026: https://baodautu.vn/evn-tang-toc-dau-tu-nguon-va-luoi-dien-d741300.html). Không có sản lượng tuyệt đối.
- Chưa có số thương phẩm tháng 11/2026 hay Q3 riêng; thông cáo EVN tháng 11/2026 chưa đăng (hôm nay 07/12/2026).

## 4. Chất lượng và đối chiếu

- NSO bảng 2024–2025: tổng 2025 in "278.9" nhưng tăng trưởng in 4,9% so với 274,45 cho ra 287,9 (nhiều khả năng hoán đổi chữ số). Không nạp "278.9"; nạp tổng 2024 = 274,45 và YoY 4,9%. Cột 2025 từng nhóm khớp tăng trưởng in (152,5/142,25 = +7,2%; 15,612/14,902 = +4,8%; 97,045/95,985 = +1,1%). Hệ quả: 2024 đã được sửa từ 276,4/275,95 xuống 274,45 (cùng nguồn EVN, revision khác nhau).
- Bảng 4 (NSO) ghi CN & XD 2024 = 142,415 và Quản lý-TDDC 2024 = 97,111, KHÁC bảng 2024–2025 trong cùng bài (142,25 và 95,985). Lưu cả hai (revision_id 2 cho Bảng 4).
- Số CN & XD 2023 của NSO (129,223) trùng số "điện cấp cho công nghiệp 129,22" của EVN và Quản lý-TDDC 2023 (90,737) trùng "quản lý tiêu dùng 90,7", nên bảng NSO thực chất là dữ liệu EVN dù ghi "toàn quốc". Tổng 2023 theo NSO không nạp (bảng không in).
- Cùng EVN-2023, tăng trưởng nhóm khác nhau: báo cáo EVN (ước) CNXD -2,23%, nhưng NSO CN & XD 129,223/131,347 = -1,62%. Hai phép đo khác nhau, không trộn.
- Tổng: các nhóm không cộng đủ tổng: 2024 (bảng NSO) CNXD 142,25 + TM 14,902 + QLTDDC 95,985 = 253,14 trên tổng 274,45 (còn 21,3 tỷ kWh thuộc nông-lâm-thủy sản và khác, không có số). 2025: tỷ trọng 53 + 33,7 + 5,4 + 3,5 = 95,6%, còn 4,4% "khác" không được nêu. Không tính phần dư.
- 2025 có ít nhất 4 số tổng: 287,5 (+4,16%, EVN bản tiếng Anh) , 287,85 (+4,9%), 287,9 (ước), "khoảng 288" (Cục Điện lực). Chỉ nạp 287,85 (VietnamNet), 287,9 (Tạp chí Công Thương), 288 (VN-label). Số 287,5/+4,16% xuất hiện qua tìm kiếm nhưng chưa mở được tài liệu gốc nên không nạp.
- Tương tự 2024: 275,95 (+9,05%), 276,4 (+9,24%), 274,45 (NSO, ngụ ý +4,9% cho 2025). Đủ ba bản ghi.

## 5. Khoảng thiếu tổng hợp (EVN, TOTAL)

- Tháng đơn lẻ có VOLUME: 34 tháng rải rác (2017: 5; 2018: 7; 2019: 4; 2020: 7; 2021: 7; 2022: 4). Không có tháng nào từ 06/2022 đến 12/2026.
- YTD có VOLUME: 34 mốc (2017–2022, 2024: 6T, 7T; 2026: 6T, 9T). Q1: 2018, 2019, 2020, 2021, 2026 (5 mốc). Chưa có Q2, Q3, Q4, 12T trực tiếp (có tổng cả năm riêng).
- Năm: 2019, 2020 (ước), 2021, 2022, 2023, 2024, 2025 (tổng, đủ 7 năm 2019–2025). Chưa có 2018 và trước 2017 (không nạp; số 2017–2018 chỉ từ lũy kế các thông cáo). Có thể tính 2018 từ 209,42/1,0887 nhưng đó là suy ngược, không làm.
- Thành phần: xem mục 6.

## 6. Khả thi theo loại biểu đồ

Tôi không có bản spec Chart 1–8 và 13 nên nêu theo loại số liệu:

- Chuỗi tổng điện thương phẩm tháng: khả thi cho 2017–05/2022 nhưng chắp vá (34 tháng trên 62), không còn sau 05/2022. Khoảng 06/2022 đến nay trống, không nội suy. Có thể lấp một phần bằng YTD (pipeline trừ) cho các tháng có hai YTD liền nhau (2017–2020, 2024: không đủ).
- Chuỗi tổng theo quý: chỉ Q1 các năm 2018–2021, 2026. Q2–Q4 chỉ qua YTD (6T, 9T): đủ cho 6T 2017–2021, 2024, 2026 để lấy H1; Q2 = 6T − Q1 (Q1 và 6T cùng năm: 2018, 2020, 2021). Không đủ cho chuỗi quý liên tục.
- Chuỗi tổng theo năm: khả thi 2019–2025.
- Tăng trưởng YoY theo nhóm: khả thi theo kỳ rời rạc (2020 T9, T10, YTD T8; 2021 YTD 2T; 2023, 2024 YTD 5/6/7/9/10T; 2025 năm; 2026 YTD 9T/10T), nhưng phân loại khác nhau giữa các kỳ nên chỉ So sánh được trong cùng bộ.
- Cơ cấu (tỷ trọng) theo nhóm: chỉ 2023 (CN 51,1%, QLTD 35,8%) và 2025 (4 nhóm, làm tròn); 2020 T7 sinh hoạt 37%.
- Sản lượng tuyệt đối theo nhóm: CN & XD và Quản lý-TDDC 2020–2024 và 2025 (bảng NSO, gắn nhãn VN); Dịch vụ thương mại 2024–2025. Không có Nông-lâm-thủy sản và Khác.

**Chart 3 (đóng góp tăng trưởng)**: KHÔNG làm được đúng quy tắc SCHEMA mục 5 ("chỉ công bố breakdown đóng góp khi đủ 5 nhóm và mẫu số tương thích"). Không kỳ nào có đủ 5 nhóm cùng TOTAL cùng phạm vi bằng sản lượng tuyệt đối. Tốt nhất là 3 nhóm (CN & XD, Dịch vụ thương mại, Quản lý-TDDC) năm 2025 từ bảng NSO, mẫu số tổng 2024 = 274,45: đóng góp CN & XD = (152,5 − 142,25)/274,45 = 3,73 điểm, TM = (15,612 − 14,902)/274,45 = 0,26 điểm, QLTDDC = 0,39 điểm, tổng ba nhóm 4,38 điểm trên tổng 4,9 điểm; phần còn lại khoảng 0,5 điểm là nông-lâm-thủy sản và khác chưa có số. Đây là số nghiên cứu để tham khảo, chưa nạp vào bản ghi vì pipeline mới là nơi tính.

## 7. Điểm cần người dùng quyết

1. Có chấp nhận nhãn `VN` cho số gắn "toàn quốc" nhưng thực chất là số EVN (NSO bảng, PDP8 Cục Điện lực, thông cáo EVN 10/2019) hay dời hết sang `EVN`? Hiện giữ `VN` + `scope_version` ghi rõ vì nguồn ghi "toàn quốc"; dashboard không nên cộng/tách `VN` với `EVN` nếu không có số ngoài EVN.
2. Có nạp nhóm "công nghiệp", "sinh hoạt", "thương mại - dịch vụ", "nông nghiệp" của EVN vào nhóm chuẩn (`INDUSTRY_CONSTRUCTION`, `RESIDENTIAL_ADMIN`, `COMMERCIAL_SERVICES`, `AGRICULTURE`) hay giữ `null`? Hiện `null` (chưa chứng minh trùng phạm vi).
3. Dùng số nào làm gốc cho từng năm khi có nhiều số (2023: 251,25 / 253,05 / 253,052; 2024: 274,45 / 275,95 / 276,4; 2025: 287,5 / 287,85 / 287,9 / 288)? Đã lưu tất cả (revision_id), không ghi đè.
4. Có chấp nhận chuỗi tháng chắp vá tới 05/2022, trống từ 06/2022, hay cần tìm nguồn khác (ví dụ số từng tổng công ty EVNNPC/EVNCPC/EVNSPC/EVNHCMC/EVNHANOI: đã thấy xuất hiện trong báo chí, thuộc phạm vi agent khác, chưa nạp ở đây)?
5. Số tổng 6T/2026 cần đối chiếu: 152,5 +10,2% (EVN, đã nạp) với 151,8 +9,67% (một báo khác, chưa mở được bài gốc).
