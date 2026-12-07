# EVNSPC (Tổng công ty Điện lực miền Nam) — kiểm kê điện thương phẩm theo thành phần kinh tế

Truy cập 07/12/2026 từ máy ở Việt Nam. Nguồn: https://evnspc.vn/ . File thô: `raw/evnspc.json` (680 bản ghi, kỳ 01/2019 đến 10/2026, công bố gần nhất 10/11/2026).

## 1. Kết luận ngắn

- EVNSPC có hai nguồn trên website:
  1. Thông cáo báo chí (TCBC) hằng tháng ở mục "Công bố thông tin" (http://evnspc.vn/CMS_Article/ArticleBy?categoryId=F02WEB-201908-00000004): tổng điện thương phẩm tháng, lũy kế, YoY; từ 2023 có tỷ trọng + YoY 5 nhóm (lũy kế).
  2. Biểu đồ "Số liệu kinh doanh" (https://evnspc.vn/EC_PhuTaiVaSLKD/SLKinhDoanh?categoryId=F02WEB-202007-0000000000004): lũy kế tổng (tỷ kWh) và tỷ trọng 5 nhóm (%) tại cuối mỗi quý, các năm 2019–2026. Đây là nguồn đầy đủ nhất cho cơ cấu theo nhóm.
- Cả hai chỉ cho tỷ trọng (SHARE) và YoY theo nhóm, không có sản lượng tuyệt đối theo nhóm (SPC có báo mức tăng tuyệt đối "tăng 4,280 tỷ kWh" của CNXD/QLTD trong TCBC 2024 nhưng đó là mức tăng, không phải mức; chưa nạp). Không suy sản lượng nhóm = tỷ trọng x tổng.
- Mốc đổi phạm vi 01/07/2025: EVNSPC từ 21 tỉnh còn 8 tỉnh/thành, bàn giao Bình Dương và Bà Rịa-Vũng Tàu cho EVNHCMC, Ninh Thuận cho EVNCPC, nhận Đắk Nông từ EVNCPC. Sản lượng tháng 7/2025 tụt 25,78% so tháng 6 vì đổi phạm vi. `geography_scope_version`: `2019-01` (kỳ kết thúc trước 01/07/2025) và `2025-07` (từ 01/07/2025).
- Lũy kế 2025 từ tháng 7 trộn hai phạm vi (xem mục 5): đừng so sản lượng tuyệt đối 2025 sau tháng 7 với 2026; dùng YoY công bố của 2026 ("theo cơ cấu sau sáp nhập").

## 2. Cách truy cập và tài liệu đã mở

- Danh sách: `CMS_Article/ArticleByCategory?page=N&categoryId=F02WEB-201908-00000004` (144 trang, khoảng 1.440 bài, từ 2015) và chuyên mục "Sản xuất kinh doanh Điện năng" `…-00000013` (62 trang). Chuyên mục "Thông cáo báo chí" `…-00000005` trả trang rỗng (nội dung nằm ở mục Công bố thông tin).
- Đã tải 268 bài (2019 trở đi, tiêu đề có tình hình/thông cáo/sản xuất/kết quả); 75 bài có bản ghi nạp (nhiều bài là TCBC của EVN đăng lại, số toàn EVN, không nạp ở đây). Bài là HTML thuần, không có PDF/Excel đính kèm.
- Biểu đồ: `POST /EC_PhuTaiVaSLKD/LoadBieuDoSLKinhDoanh` với JSON `{"Nam":"YYYY","Loai":"ThuongPham|CNXD|QLTieuDung|TNKSNH|NLNNTS|Khac"}` (chính XHR của trang). Đã gọi 48 lần (8 năm x 6 chỉ tiêu), giãn 3 giây; dữ liệu nằm trong mảng `data` của script Chart.js trả về. 180 bản ghi.
- Bot detection: sau khoảng 700 yêu cầu bài/danh sách, một lần GET lại trang "Số liệu kinh doanh" trả trang thử thách JavaScript (script `eval(function(p,a,c,k,e,d)…`). Không vượt rào; lần GET đầu (trước thử thách) đã lưu và dùng để đọc ảnh chụp nhanh (30/09/2026: tổng 55,88 tỷ kWh; tỷ trọng CNXD 52,46%; QLTD 31,78%; TNDV 4,18%; NLNN 8,02%; khác 3,56%), khớp biểu đồ và TCBC tháng 9/2026. Các lệnh POST biểu đồ sau đó vẫn trả bình thường. Nếu pipeline tự động gọi lại, nên giãn và có User-Agent định danh.
- web.archive.org trả 429, không dùng.
- Trùng nội dung đăng hai lần: ARTICLE20030066 và ARTICLE20030069 (TCBC tháng 2/2020, 16/03 và 13/03/2020, bản 16/03 ghi nhầm "12 tỉnh"); ARTICLE21050142 và ARTICLE21050144 (TCBC tháng 4/2021, 10/05 và 17/05/2021). Mỗi cặp chỉ nạp một bài (bản trước).

## 3. Nhóm khách hàng và từ ngữ

- Biểu đồ/trang SPC dùng đúng 5 nhóm từ 2019 đến nay: "Công nghiệp - Xây dựng" (INDUSTRY_CONSTRUCTION), "Quản lý tiêu dùng dân cư" (RESIDENTIAL_ADMIN), "Thương nghiệp - Khách sạn - Nhà hàng" (COMMERCIAL_SERVICES), "Nông lâm - Ngư nghiệp - Thủy sản" (AGRICULTURE), "Hoạt động khác" (OTHER). Không có tổng có thể kiểm: tổng 5 tỷ trọng của 44 kỳ có đủ nhóm đều trong 100 ± 0,5 (trừ lũy kế 7 tháng 2026: 100,45; xem mục 6).
- TCBC dùng nhiều viết tắt khác nhau (CNXD, QLTD, TNKSNH, "tiêu dùng - dân cư"); nạp theo nghĩa, `customer_segment_original` ghi nhãn của trang SPC.
- Từ tháng 9/2020 đến 2025 mục sản lượng TCBC đổi tên "Điện tiêu thụ" thay "Điện thương phẩm"; chuỗi lũy kế vẫn liền mạch (lũy kế 9/2020 55.582 = lũy kế 8/2020 48.926 + tháng 9 6.655,9), nên coi cùng đại lượng. Mỗi bản ghi liên quan có `quality_note`.
- TCBC có tỷ trọng thành phần từ tháng 5/2023 (lũy kế) và 7/2025 trở đi; trước đó 2019–2022 chỉ có vài YoY lẻ (CNXD, một lần đủ 4 nhóm ở 6 tháng 2019). Biểu đồ bổ sung tỷ trọng 5 nhóm cho mọi cuối quý 2019–2026. Đã nạp mọi số rõ kỳ có trong bài.

## 4. Độ phủ (tổng điện thương phẩm, theo tháng)

Ký hiệu như `evnnpc.md`: M tháng đơn lẻ, Y lũy kế, A năm; s = có tỷ trọng thành phần, g = có YoY thành phần. Cột Q (cuối quý) và T12 phần lớn đến từ biểu đồ (lũy kế tại cuối kỳ, kèm tỷ trọng 5 nhóm).

| Năm | T1 | T2 | T3 | T4 | T5 | T6 | T7 | T8 | T9 | T10 | T11 | T12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2019 | M | MY | MYs | MY | MY | MYsg | MY | MY | Ys | Y | Y | YAs |
| 2020 | M | MY | Ys | MY | MY | MYsg | MYg | MYg | MYs | MY | MYg | YAs |
| 2021 | . | MY | Ys | MY | MY | MYs | MY | Y | MYs | MYg | . | YAs |
| 2022 | M | Y | Ys | . | MY | MYs | MY | MY | Ys | . | . | Ys |
| 2023 | M | MY | MYs | MY | MYsg | Ys | . | MYsg | MYsg | MYs | MYsg | Ys |
| 2024 | . | MY | MYg | . | MYg | MYsg | MYg | . | MYsg | MYg | MYg | Ys |
| 2025 | Mg | MYg | MYsg | MYg | Yg | Ys | MYsg | MYsg | MYsg | MYsg | MYsg | Ys |
| 2026 | . | MYsg | MYsg | MYsg | MYsg | MYsg | MYsg | MYsg | MYsg | MYsg | . | . |

Tổng hợp 94 tháng (01/2019–10/2026): 65 tháng có số tháng trực tiếp; 16 tháng suy được từ hai lũy kế liền nhau (09, 10, 11, 12/2019; 03/2020, 12/2020; 03/2021, 08/2021; 03/2022, 09/2022; 06/2023, 12/2023; 12/2024; 05/2025, 06/2025, 12/2025); 13 tháng chưa có: 01/2021, 11/2021, 12/2021, 02/2022, 04/2022, 10/2022, 11/2022, 12/2022, 07/2023, 01/2024, 04/2024, 08/2024, 01/2026.

Số bản ghi: 680 (VOLUME 166, SHARE 250, YOY_GROWTH 264). Theo nhóm: TOTAL 290; CNXD 87; QLTD 81; TNDV 75; NLNN 74; khác 73. Tần suất: tháng đơn lẻ 134, lũy kế 540 (frequency MONTHLY, period_type YTD), năm 6 (TCBC 2019, 2020, 2021); không có quý (Q1 chính là lũy kế 3 tháng: 03/2019…03/2026, đều có Y). Tổng năm 2022–2025 chỉ có dạng lũy kế 12 tháng từ biểu đồ (2022: 83,06; 2023: 85,17; 2024: 93,18; 2025: 82,41 tỷ kWh; 2025 trộn phạm vi).  Có 76 tài liệu nguồn khác nhau (75 bài TCBC + trang biểu đồ).

Nguyên nhân thiếu: không tìm thấy TCBC của tháng đó trong 268 bài đã tải. Một số bài thiếu hẳn (vd 11–12/2021, 10–12/2022: TCBC tháng 10/2021 đăng muộn 05/01/2022, tháng 11/2021 không thấy); một số bài không nêu số tháng riêng (chỉ lũy kế). 2022: TCBC tháng 2/2022 đăng 23/03/2022 chỉ có lũy kế; 02/2022 và 04/2022 không có số tháng.

## 5. Phạm vi địa lý và thay đổi

- Trước 01/07/2025: "21 tỉnh thành phía Nam", 21 công ty điện lực tỉnh/thành (nguồn có nêu thêm bán điện cho khách hàng Campuchia, không tách riêng). `geography_scope_version = 2019-01`.
- 01/07/2025: các công ty điện lực chính thức hoạt động theo đơn vị hành chính cấp tỉnh mới. EVNSPC còn 8 công ty điện lực (An Giang = Kiên Giang + An Giang; Cà Mau = Bạc Liêu + Cà Mau; TP. Cần Thơ = Sóc Trăng + Hậu Giang + Cần Thơ; Đồng Nai = Bình Phước + Đồng Nai; Đồng Tháp = Tiền Giang + Đồng Tháp; Lâm Đồng = Bình Thuận + Đắk Nông + Lâm Đồng; Tây Ninh = Long An + Tây Ninh; Vĩnh Long = Bến Tre + Trà Vinh + Vĩnh Long). Chuyển giao: Bình Dương và Bà Rịa-Vũng Tàu sang Tổng công ty Điện lực TP. Hồ Chí Minh (EVNHCMC); Ninh Thuận sang Tổng công ty Điện lực miền Trung (EVNCPC); Đắk Nông "tiếp nhận từ Tổng công ty Điện lực miền Trung". Nguồn: https://evnspc.vn/bai-viet/ARTICLE25070009/tcbc-ve-viec-cac-cong-ty-dien-luc-chinh-thuc-hoat-dong-theo-don-vi-hanh-chinh-cap-tinh-moi-va-thanh-lap-doi-quan-ly-dien (01/07/2025) và TCBC tháng 7/2025 https://evnspc.vn/bai-viet/ARTICLE25080009/tcbc-tinh-hinh-san-xuat-kinh-doanh-thang-72025-va-muc-tieu-nhiem-vu-thang-82025 (05/08/2025: "bàn giao Công ty Điện lực Bình Dương, Bà Rịa-Vũng Tàu về trực thuộc EVNHCMC; Ninh Thuận về EVNCPC; tiếp nhận Đắk Nông", sản lượng giảm 25,78% so tháng 6).
- Từ 07/2025 `geography_scope_version = 2025-07` (địa bàn 8 tỉnh/thành). Các tổng công ty EVNHCMC và EVNCPC cũng đổi phạm vi cùng ngày; không cộng chéo trước/sau mốc.
- Lũy kế từ tháng 7/2025 trộn phạm vi: lũy kế 7 tháng 2025 (52,85 tỷ kWh) xấp xỉ lũy kế 6 tháng phạm vi cũ (46,91) cộng tháng 7 phạm vi mới (5,93); lũy kế 8–11 tháng tương tự (59,01; 64,71; 70,66; 76,47), và lũy kế 12 tháng 2025 trên biểu đồ (82,41). YoY công bố "theo cơ cấu sau sáp nhập" đã tính trên nền năm 2025 đã điều chỉnh (ví dụ lũy kế 10 tháng 2026 62,30 chia (1+7,16%) cho nền khoảng 58,1 tỷ kWh, thấp hơn 70,66 mà chính SPC công bố cho 2025), nên không thể tự tính YoY 2026 từ số 2025 đã công bố; chỉ dùng YoY công bố. Pipeline không nối qua mốc nên sản lượng tháng 2026 tự tính YoY chỉ có từ 07/2026 (khi đủ tháng 07/2025 phạm vi mới); vì tháng 07/2025–12/2025 là số ước ("ước đạt"), cần cẩn trọng.
- YoY tháng 7/2025 là 4,43% theo nền đã điều chỉnh (tính lại từ số công bố của 2024 phạm vi cũ ra -24,8%, nên không dùng được số 2024 làm mẫu số).

## 6. Bản ghi cần lưu ý (có `quality_note`) và bản ghi KHÔNG nạp

Nạp kèm ghi chú:
- Điểm biểu đồ (180 bản ghi, nguồn "Số liệu kinh doanh"): trang không ghi đơn vị/kỳ; suy ra lũy kế đầu năm tới cuối kỳ (tỷ kWh và %). Khớp TCBC cùng kỳ (chênh nhỏ: 03/2019 16,67 vs 16,593; 03/2025 22,19 vs 22,102 ...; lưu cả hai, revision_id tăng). Ngày của điểm dùng làm `publication_date`. Điểm "14/10/2024" và "14/10/2025" coi là lũy kế 9 tháng (khớp TCBC 69,719 và 64,71). Điểm 26/04/2024 (8,02) không rõ kỳ nên bỏ. Biểu đồ 2024 thiếu điểm quý I; 2026 chỉ đến 30/09.
- 05/2020 YoY tháng -5,04% (so với tháng 5/2019 đã nạp 6.133 tính ra -3,55%), 08/2020 (3,22 vs 2,48), 04/2021 (16,5 vs 15,7), lũy kế 8 tháng 2023 (-0,83 vs -0,44): nền năm trước đã được điều chỉnh sau; pipeline sẽ ghi cảnh báo `yoy_published_vs_computed`.
- Tháng 2/2019 "ước thực hiện" 4.987 triệu kWh; lũy kế 2 tháng công bố 10.883 khác tổng tháng 1 + tháng 2 (10.838): số tháng 1 đã được điều chỉnh.
- Tháng 2/2025 lũy kế: nguồn in "13,735,6 tỷ kWh"; hiểu là 13.735,6 triệu kWh (khớp 6,849 + 6,845).
- Lũy kế 2026-02: 10,82 - tháng 2 (4,83) = 5,99 so với tháng 1 suy từ "giảm 16,6% so với tháng 01" = 5,79: lệch 0,2 tỷ kWh; giữ cả số công bố, không tự suy tháng 1/2026.
- Lũy kế 9/2023 QLTD YoY 7,81% trùng TNKSNH 7,81% trong cùng bài; có thể nhầm.
- Lũy kế 7 tháng 2026 tỷ trọng NLNN 8,77% (trùng 5 tháng); tổng 5 nhóm 100,45% nên số này nghi sai.
- Kỳ của tỷ trọng/YoY thành phần suy ra là lũy kế (câu đứng sau lũy kế, tăng trưởng sát lũy kế): lũy kế 5 và 8 tháng 2023 (TCBC tháng 5/2023 "tiêu thụ điện của các thành phần so với cùng kỳ").
- Số "ước thực hiện/ước đạt" (02/2019, 05/2023 lũy kế, 08/2023 tháng, 07–11/2025) gán PRELIMINARY (85 bản ghi).

KHÔNG nạp:
- YoY tháng 9/2020 "tăng 3,22%" và "tăng 5,75% so tháng trước": trùng đúng số của tháng 8/2020, tính lại 6.655,9/6.438,8 chỉ +3,4% so tháng trước. Số sản lượng 6.655,9 vẫn nạp.
- Tỷ trọng và YoY CNXD, QLTD trong TCBC tháng 4/2019 (60,28% +6,79%; 26,29% +13,48%): bài không nêu kỳ (tháng 4 hay lũy kế 4 tháng).
- Sản lượng 04/2024 "8,02" trên biểu đồ (điểm ngày 26/04/2024).
- Mức tăng tuyệt đối theo nhóm (tỷ/triệu kWh) trong TCBC 2024–2025: không thuộc loại metric hợp lệ của SCHEMA, ghi để tham khảo.

## 7. Đối chiếu đã làm

- Lũy kế = tổng tháng liên tiếp: khớp (±0,5%) với mọi cặp tháng/lũy kế trong cùng phạm vi; ngoại lệ 02/2019 (đã nêu) và 2026-02 (đã nêu).
- Biểu đồ so TCBC: khớp từng kỳ lũy kế; chênh lớn nhất 77 GWh (03/2019).
- Tổng 5 tỷ trọng so 100%: 44 kỳ đều trong ±0,5 trừ 2026-07 (100,45).
- Tháng liền kề trước khi đổi phạm vi: tháng 6/2025 suy từ lũy kế = 7,95 tỷ kWh (khớp 5,93/(1-25,78%) = 7,99); tháng 7/2025 5,93 (do đổi phạm vi, không phải sụt giảm thực).

## 8. Nguồn chưa mở / ghi chú

- Trang `…/PhuTaiNguon` (phụ tải nguồn) là công suất, không phải thương phẩm: không dùng.
- Chuyên mục "Sản xuất kinh doanh Điện năng" (62 trang) chỉ quét tiêu đề; không phát hiện bài số liệu mới ngoài TCBC.
- Chưa mở bài gốc báo chí (Znews "EVNSPC hoàn thành các chỉ tiêu năm 2022", Tạp chí Công Thương) để lấy tổng/cơ cấu 2022.
- Tổng 2022: biểu đồ cho lũy kế 12 tháng 83,06 tỷ kWh (không có TCBC năm 2022 trong mục đã quét; bài ARTICLE23010130 "Hội nghị tổng kết 2022" không nêu số).

## 9. Khả thi cho các chart (không có spec Chart 1–8 trong tay, nêu theo loại số liệu)

- Cơ cấu 5 nhóm (tỷ trọng): khả thi nhất ở EVNSPC; có lũy kế tại cuối quý 2019–Q3/2026 (biểu đồ) và nhiều tháng 2023–2026 từ TCBC. Là tỷ trọng lũy kế từ đầu năm, không phải tỷ trọng tháng. Pipeline hiện không dùng tỷ trọng/YoY lũy kế cho chuỗi (đếm ở `ytd_growth_records_unused`): cần quyết định có hiển thị trực tiếp hay bổ sung quy tắc.
- Sản lượng nhóm (GWh) và đóng góp tăng trưởng 5 nhóm (SCHEMA mục 5): không khả thi với nguồn này (không có sản lượng nhóm; tỷ trọng x tổng bị cấm).
- Tổng điện thương phẩm tháng: 65 tháng trực tiếp + 16 tháng suy từ lũy kế; 13 tháng trống. Đứt gãy phạm vi 07/2025.
- YoY tháng 2026: chỉ dùng được YoY công bố (nền 2025 đã điều chỉnh); tự tính YoY cần ít nhất 12 tháng phạm vi mới (từ 07/2026 với số ước 07/2025–12/2025).
