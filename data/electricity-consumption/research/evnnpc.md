# EVNNPC (Tổng công ty Điện lực miền Bắc) — kiểm kê điện thương phẩm theo thành phần kinh tế

Truy cập 07/12/2026 từ máy ở Việt Nam. Nguồn: https://npc.com.vn/ (trang tin "Thông cáo báo chí"). File thô: `raw/evnnpc.json` (554 bản ghi, kỳ 01/2019 đến 10/2026, công bố gần nhất 15/11/2026).

## 1. Kết luận ngắn

- EVNNPC không có bảng số liệu điện thương phẩm theo nhóm khách hàng. Mỗi tháng/quý/năm có một thông cáo báo chí (TCBC) "Tình hình hoạt động sản xuất kinh doanh …" với một đoạn văn: tổng điện thương phẩm, tăng trưởng so cùng kỳ (YoY), lũy kế, và (một phần các kỳ) tỷ trọng + YoY của vài thành phần.
- Chỉ có 2 sản lượng tuyệt đối theo nhóm trong cả giai đoạn: tháng 11/2019, CNXD 3,99 tỷ kWh và QLTD 1,5 tỷ kWh (bài 9999). Mọi kỳ khác chỉ có tỷ trọng (SHARE) và YoY (YOY_GROWTH) theo nhóm. Không suy sản lượng nhóm bằng tỷ trọng x tổng (cấm theo SCHEMA mục 5).
- Từ 08/2025 thông cáo chuyển thành PDF đính kèm, chỉ còn tổng điện thương phẩm và YoY tổng; không còn thành phần (ngoại lệ: quý I/2026 chỉ nêu tỷ trọng CNXD 65,19%).
- Hai mốc đổi phạm vi: 01/07/2025 (hợp nhất 27 công ty điện lực trực thuộc thành 17, theo địa giới hành chính mới). Địa bàn vật lý không thấy nguồn nói thay đổi, nhưng nguồn cũng không tuyên bố số liệu trước/sau là so sánh được. Đã gán `geography_scope_version` = `2019-01` (kỳ kết thúc trước 01/07/2025) và `2025-07` (kỳ kết thúc từ 01/07/2025).

## 2. Cách truy cập và tài liệu đã mở

- Danh sách bài: trang https://npc.com.vn/thong-cao-bao-chi/ (trang 1) cộng API tải thêm của chính trang web `GET /Default/Api/GetArticleByCategory?page=N&categoryAlias=thong-cao-bao-chi&excludeId=53542`, N = 2..38 (nút "Hiển thị thêm tin", data-total-page=38). Tổng 654 bài từ 06/2013 đến 11/2026. Không gặp chặn bot hay cookie.
- Đã tải 132 bài ứng viên (2019 trở đi, tiêu đề có sản xuất kinh doanh/quý/tháng/thương phẩm…) và 13 PDF đính kèm (08/2025 đến 11/2026). Bài 2019-01 đến 07/2025: toàn văn trong HTML. Bài 08/2025 trở đi: thân bài chỉ một dòng, nội dung nằm ở PDF `Uploads/PublicOther/...`.
- 84 tài liệu có bản ghi được nạp. Mỗi bản ghi có `source_quote` trích nguyên văn đoạn có số (đã kiểm tự động: số nạp phải xuất hiện trong đoạn trích).
- Bài trùng nội dung đăng hai lần: ID 17220 và 17390 (SXKD 9 tháng 2021, cùng ngày 15/10/2021) giống hệt; chỉ nạp ID 17390.
- Các TCBC của EVN (tiêu đề "Tình hình hoạt động tháng N … EVN") cũng đăng lại trên npc.com.vn: là số toàn EVN, không nạp ở file này (dành cho `evn_national`).
- Trang https://npc.com.vn/bieu-do.html là biểu đồ "sản lượng điện nhận - công suất", phía cung/nhận, không phải thương phẩm: không dùng.
- Chưa duyệt: chuyên mục "Tin Điện lực miền Bắc" (689 trang, khoảng 12.000 tin) vì không phải nơi đăng báo cáo SXKD; không loại trừ có tin lẻ chứa số liệu. web.archive.org trả 429 (giới hạn tần suất), không thử vượt.

## 3. Nhóm khách hàng theo thời kỳ (`customer_segment_original` -> chuẩn)

| Thời kỳ | Nhóm nguồn nêu | Chuẩn |
|---|---|---|
| 01/2019 – 10/2020 | "thành phần CNXD" (công nghiệp xây dựng), "QLTD" (quản lý tiêu dùng) | INDUSTRY_CONSTRUCTION, RESIDENTIAL_ADMIN. Các nhóm còn lại không nêu |
| 2020 (năm) | "tỉ trọng điện cho công nghiệp 66%" (không nói gồm xây dựng) | `customer_segment_id = null` (nhãn "Công nghiệp (nguồn không nêu gộp xây dựng)"), 1 bản ghi |
| 03/2021 – 12/2021 | + "thương nghiệp dịch vụ (TNDV)" | COMMERCIAL_SERVICES (nhãn gốc không có "nhà hàng, khách sạn" nhưng cùng khái niệm; map chấp nhận có lưu ý) |
| 06/2022 – 06/2023 | đủ 5 nhóm: + "nông lâm ngư nghiệp", "các hoạt động khác" (không phải bài nào cũng đủ) | AGRICULTURE, OTHER |
| 09/2023 – 02/2025 | 3 nhóm (CNXD, QLTD, TNDV); "nông lâm ngư nghiệp và hoạt động khác tỷ lệ nhỏ" không số | |
| Q1/2025 | đủ 5 nhóm (bài 43794) | |
| 04/2025 trở đi | chỉ tổng (và tỷ trọng CNXD Q1/2026) | |

Quy ước: "Quản lý tiêu dùng" = quản lý và tiêu dùng dân cư (điện sinh hoạt); nhãn gốc lưu là "Quản lý tiêu dùng (dân cư)". Không tách công nghiệp khỏi xây dựng, không tách quản lý khỏi dân cư.

Cách đọc kỳ của tỷ trọng/YoY thành phần (kỳ theo NỘI DUNG): bài tháng thường nêu tỷ trọng và YoY cho tháng đó; một số bài (07/2022, 08/2022, 09/2022, 11/2023, 09/2023, 06/2024, 09/2024, 11/2024 …) đặt câu "Trong đó, thành phần…" ngay sau số lũy kế. Các bản ghi này gán là lũy kế (YTD) kèm `quality_note`, vì tăng trưởng thành phần sát tăng trưởng lũy kế chứ không sát tăng trưởng tháng.

## 4. Độ phủ (Tổng điện thương phẩm theo tháng, 2019–2026)

Ký hiệu: M = có sản lượng tháng đơn lẻ; Y = có sản lượng lũy kế đầu năm tới tháng đó; Q = có sản lượng quý (cột tháng cuối quý); A = có sản lượng năm; s = có tỷ trọng thành phần ở kỳ kết thúc tháng đó; g = có YoY thành phần; "." = không có gì.

| Năm | T1 | T2 | T3 | T4 | T5 | T6 | T7 | T8 | T9 | T10 | T11 | T12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2019 | M | MY | Qsg | Msg | MYsg | Ysg | Msg | Msg | Ysg | MY | MYsg | . |
| 2020 | M | M | Q | . | M | Ysg | MY | MY | Ysg | MY | . | A |
| 2021 | . | MY | Qsg | MY | MY | MYsg | MYsg | MYsg | Ysg | MYs | MYs | Asg |
| 2022 | . | Msg | MQsg | MYsg | . | Ysg | MYsg | MYsg | MYsg | . | . | . |
| 2023 | Msg | MYsg | Q | MY | Msg | MYsg | MYsg | MYsg | MYsg | MYs | MYsg | Asg |
| 2024 | . | MYsg | Qsg | Msg | MY | Ysg | MYsg | MYsg | MYsg | MYsg | MYsg | Ag |
| 2025 | Msg | MYsg | Qsg | MY | MY | MY | MY | MY | MY | MY | MY | A |
| 2026 | . | MY | Qs | MY | MY | MY | MY | MY | . | MY | . | . |

Tổng hợp tổng điện thương phẩm 01/2019–10/2026 (94 tháng): 63 tháng có số tháng trực tiếp; 8 tháng suy được từ hai lũy kế liền nhau (06/2019, 09/2020, 09/2021, 12/2021, 12/2023, 06/2024, 12/2024, 12/2025); 23 tháng chưa có: 03/2019, 09/2019, 12/2019, 03/2020, 04/2020, 06/2020, 11/2020, 12/2020, 01/2021, 03/2021, 01/2022, 05/2022, 06/2022, 10/2022, 11/2022, 12/2022, 03/2023, 01/2024, 03/2024, 03/2025, 01/2026, 03/2026, 09/2026.

Số bản ghi: 554 (VOLUME 135, SHARE 150, YOY_GROWTH 269). Theo nhóm: TOTAL 259; CNXD 95; QLTD 93; TNDV 68; nông lâm ngư 20; khác 18; nhóm null 1. Tần suất: tháng đơn lẻ 272, lũy kế 214 (frequency MONTHLY, period_type YTD, `period_start` = 1/1), quý 42 (chỉ Q1 mỗi năm 2019–2026, 8 sản lượng tổng), năm 26 (sản lượng tổng 2020, 2021, 2023, 2024, 2025; các năm này có thêm tỷ trọng/YoY). Quý Q2–Q4 chưa có trực tiếp (có 6 tháng/9 tháng qua lũy kế).

Lý do thiếu (kiểm bằng danh sách 654 bài): không có TCBC của tháng đó. Quy luật: tháng 3 mỗi năm chỉ có TCBC quý I (không nêu riêng tháng 3 trừ 03/2022); tháng 6 chỉ có TCBC 6 tháng; tháng 9 chỉ có TCBC 9 tháng; tháng 12 chỉ có TCBC cả năm (không có bài năm 2019 và 2022 trên chuyên mục này; có số tạm 2022 ở nguồn ngoài, xem mục 8). Ngoài ra không có TCBC của EVNNPC cho 01/2021, 01/2022, 05–06/2022, 10–12/2022, 01/2024, tháng 3/2025, 01/2026, 03/2026; đợt giãn cách COVID và thay đổi đầu mối truyền thông có thể là nguyên nhân nhưng nguồn không nói.

## 5. Phạm vi địa lý và thay đổi

- Phạm vi nguồn: "27 tỉnh, thành phố phía Bắc" (không gồm Hà Nội: bài 45553 ghi "27 tỉnh, thành phố phía Bắc (không bao gồm Hà Nội)", Hà Nội do EVNHANOI), tổng khoảng 11,5 triệu khách hàng (bài 48092, 2026-01). `geography_id = EVNNPC`, loại UTILITY.
- 01/07/2025: EVNNPC hợp nhất 27 công ty điện lực trực thuộc thành 17, thống nhất theo địa bàn quản lý mới (sau sáp nhập đơn vị hành chính cấp tỉnh). Nguồn: TCBC tháng 7/2025 https://npc.com.vn/Uploads/PublicOther/2025/08/15/15/thong-cao-bao-chi.pdf (bài 45931: "Từ ngày 01/7/2025, EVNNPC triển khai sắp xếp lại mô hình tổ chức, hợp nhất 27 Công ty Điện lực trực thuộc thành 17 Công ty Điện lực, thống nhất theo địa bàn quản lý mới"); TCBC 6 tháng 2025 (bài 45564: "giảm từ 27 xuống còn 17 công ty điện lực"). Từ tháng 8/2025 bài ghi "17 tỉnh, thành phố miền Bắc".
- Không có bài nào nêu số "so sánh được" trước/sau mốc. YoY công bố từ 07/2025 tính theo cách nguồn chọn (không rõ có điều chỉnh số năm trước). Sản lượng 2025 tăng đều (tháng 6 9,85 -> tháng 7 10,12 tỷ kWh; cả năm 2025 106,54, +7,46% so 99,14) cho thấy không có bước nhảy phạm vi, nhưng đây là suy luận từ số, không phải khẳng định của nguồn. Không nối chuỗi qua mốc `2019-01`/`2025-07` khi chưa có số comparable.
- Danh sách 17 công ty sau hợp nhất và công ty nào chuyển giao: không có trong thông cáo EVNNPC; cần tài liệu khác (không mở được trong phạm vi nguồn này).

## 6. Bản ghi cần lưu ý (có `quality_note`) và bản ghi KHÔNG nạp

Nạp kèm `quality_note`:
- 05/2019 (bài 9040): tổng 5,736 tỷ kWh và toàn bộ tỷ trọng/YoY thành phần trùng từng số với bài tháng 4/2019 (5.736,62 triệu kWh; 67,77%…), trong khi lũy kế 5 tháng ngụ ý tháng 5 khoảng 5,76 tỷ kWh. Nghi sao chép từ tháng 4. Nạp nguyên văn, đánh dấu.
- 01/2023 (bài 29046): nguồn in "5,811,08 tỷ kWh"; hiểu là 5.811,08 triệu kWh (khớp YoY -10,77%).
- Lũy kế 07, 08, 09/2022; 11/2023; 09/2024: kỳ của tỷ trọng/YoY thành phần suy ra là lũy kế (xem mục 3). Các kỳ lũy kế 2023-09, 2024-06, 2024-11 nguồn viết rõ "lũy kế/trong đó" nên không gắn cờ.
- 02/2023: tổng lũy kế 2 tháng chỉ công bố "bằng 98,93% cùng kỳ" (không ghi YoY) nên chỉ nạp sản lượng 12,427 tỷ kWh; YoY CNXD lũy kế -6,14% nạp riêng.
- 07/2026: lũy kế 7 tháng 68,11 tỷ kWh trừ lũy kế 6 tháng 56,41 = 11,70, lệch +0,58 so với tháng 7 công bố 11,116 (nhưng 68,11 khớp lũy kế 8 tháng 79,16 trừ tháng 8 11,053 và khớp YoY 12,82%). Lũy kế 6 tháng có vẻ đã được điều chỉnh sau. Không suy tháng 7 từ chênh lệch lũy kế (pipeline giữ số tháng công bố).
- 08/2026: hai bài khác số làm tròn cho lũy kế 8 tháng YoY: 12,05% (TCBC 17/09/2026) và 12,04% (bài Fitch 27/09/2026): nạp cả hai (revision_id 1 và 2).
- Số "ước thực hiện"/"ước đạt" (Q1 2019, T1–T4 2019, 6 tháng 2019 và 2020, Q1 2020, Q1 2021, 6 tháng 2025) gán PRELIMINARY (43 bản ghi).

KHÔNG nạp (lỗi hoặc không chắc, ghi để người kiểm):
- YoY tháng 11/2023 "tăng 118,78%" (bài 34269): rõ ràng sai (tháng 11/2022 sẽ ~3,76 tỷ kWh).
- YoY lũy kế 9 tháng 2024 "tăng 10,3%" (bài 42130): tính lại 74,649/66,75 -1 = 11,83%; lũy kế 10 tháng công bố 10,91% khớp. Nghi lỗi nguồn.
- YoY ba nhóm tháng 10/2023 (CNXD +8,61%, QLTD +12,31%, TNDV +16,42%; bài 33963): không khớp YoY tổng tháng +1,31% (suy ngược ra tổng khoảng +9%); không rõ kỳ so sánh.
- Năm 2018 và thông tin cũ hơn (ngoài phạm vi 01/2019).
- Các số EVN toàn tập đoàn lặp trong TCBC (không phải EVNNPC).

## 7. Đối chiếu đã làm

- Tổng lũy kế so sản lượng tháng cộng dồn: lệch lớn chỉ ở 07/2026 (xem trên); các tháng khác trong ±0,5%.
- Tỷ trọng đủ 5 nhóm: 9 kỳ (lũy kế 6 và 7 tháng 2022; tháng 01, 02, 05, 06, 07, 08/2023; Q1/2025), tổng đều 100% trong ±0,01 điểm. Lũy kế 8 và 9 tháng 2022 có 4 và 3 nhóm. Dùng được cho Chart đóng góp 5 nhóm chỉ khi có sản lượng tuyệt đối nhóm, mà nguồn này không có.
- Sản lượng quý so tổng 3 tháng: không kiểm được vì mỗi quý chỉ có số Q1 và không đủ 3 tháng đơn lẻ cùng lúc.
- YoY công bố so tính lại từ sản lượng hai năm: khớp trong ±0,35 điểm % ở mọi cặp kỳ cùng kỳ-năm-trước có đủ số (trừ lũy kế 9 tháng 2024, đã nêu).

## 8. Nguồn khác biết nhưng không nạp (cần quyết định)

- EVN, "EVNNPC achieves many impressive achievements in 2022" (en.evn.com.vn, 27/12/2022): điện thương phẩm 2022 ước 86,3 tỷ kWh, +5,46%; không có thành phần.
- Tạp chí Công Thương (báo, không phải nguồn của EVNNPC): năm 2022 CNXD 64,43% (+4,87%), QLTD 28,67%, TNDV 2,79%, điện thương phẩm 86,3 tỷ kWh. Chưa mở bài gốc; không nạp vì ngoài nguồn yêu cầu và chưa kiểm.
- Hà Nội (EVNHANOI) và 4 tổng công ty còn lại thuộc agent khác.

## 9. Khả thi cho các chart (không có spec Chart 1–8 trong tay, nêu theo loại số liệu)

- Tổng điện thương phẩm tháng: dùng được 2019–10/2026 với 23 tháng trống (không nội suy).
- Cơ cấu nhóm (tỷ trọng): có theo tháng/lũy kế ở 3 nhóm 2019–03/2025 (đủ 5 nhóm chỉ ở 6 kỳ); không có từ 04/2025.
- Sản lượng nhóm (GWh) và đóng góp tăng trưởng 5 nhóm (SCHEMA mục 5): không khả thi (không có sản lượng tuyệt đối theo nhóm).
- YoY theo nhóm: có (đa số là YoY công bố, không thể tự tính vì thiếu sản lượng nhóm).
- Mọi chỉ số YoY/MoM/rolling dừng ở mốc 07/2025 vì đổi `scope_version`, cho tới khi có đủ tháng trong phạm vi mới (cần từ 07/2026 để có YoY tự tính).
