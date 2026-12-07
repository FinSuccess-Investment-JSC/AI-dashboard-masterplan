# Prompt bổ sung dữ liệu — module "Nhu cầu sử dụng điện" (lập 07/12/2026)

Số liệu hiện trạng dưới đây tính từ `timeseries.json`, `coverage.json`, `raw/*.json` (782 điểm chuỗi, 1.811 bản ghi thô nạp, 0 bị loại). Hợp đồng dữ liệu: [SCHEMA.md](SCHEMA.md); pipeline: [PIPELINE.md](PIPELINE.md); QC: [QC.md](QC.md); kiểm kê từng nguồn: `research/*.md`.

Cách dùng: mỗi lần giao việc, dán **Phần chung (B0)** + **một khối (B1–B4)** cho AI khác. Bốn khối độc lập, chạy song song, mỗi khối ghi ra một file raw riêng (không đè file cũ).

---

## A. Hiện trạng và ưu tiên

### A1. Bảng "đã có / còn thiếu" (kỳ 01/2019–10/2026 = 94 tháng, 31 quý, 8 năm)

"GWh" = có sản lượng tuyệt đối (đã trừ lũy kế/cộng quý ở pipeline). Mọi số dưới đây là số điểm trong `timeseries.json`.

| Đơn vị | Nhóm | Tháng (GWh) | Quý (GWh) | Năm (GWh) | Còn thiếu chính |
|---|---|---|---|---|---|
| EVN | TOTAL | 25/94 tháng (2019-02..2022-05 rải rác, + 2024-07); trống 06/2022 đến nay trừ 07/2024 | 12 điểm (Q3/2017..Q1/2026, gồm Q1 2018–21, 2026) | 7/8 (2019–2025) | Tháng 06/2022–10/2026 (trừ 07/2024); Q2–Q4 gần hết; số 6T/2026 151,8 chưa đối chiếu |
| EVN | 5 nhóm | 0 | 0 | RESIDENTIAL_ADMIN 2023 (1 điểm) | Gần như không có GWh nhóm; chỉ YoY/tỷ trọng lẻ (2020, 2023, 2024, 2025, 2026) |
| VN (nhãn "toàn quốc" nhưng số EVN) | INDUSTRY_CONSTRUCTION, RESIDENTIAL_ADMIN | – | – | 2020–2025 (6/6) | Chỉ năm |
| VN | COMMERCIAL_SERVICES | – | – | 2024–2025 | Chỉ 2 năm; không AGRICULTURE, không OTHER |
| EVNNPC | TOTAL | 55 (2019-01..2025-06, scope 2019-01) + 12 (2025-07..2026-10, scope 2025-07) = 67/94 | 17 + 3 = 20/30 | 2020–2025 (5; thiếu 2019) | 23 tháng trống: 03/2019, 09/2019, 12/2019, 03/2020, 04/2020, 06/2020, 11/2020, 12/2020, 01/2021, 03/2021, 01/2022, 05/2022, 06/2022, 10/2022, 11/2022, 12/2022, 03/2023, 01/2024, 03/2024, 03/2025, 01/2026, 03/2026, 09/2026 (tháng 8 điểm đã suy được từ YTD, tính chung vào 67) |
| EVNNPC | 5 nhóm | **1 điểm** (CNXD và QLTD 11/2019); còn lại 0 | 0 | 0 | Sản lượng nhóm gần như trống; có tỷ trọng + YoY nhóm 2019–03/2025; từ 04/2025 không có nhóm |
| EVNSPC | TOTAL | 66 (2019-01..2025-06) + 15 (2025-07..2026-10) = 81/94 | 17 + 4 = 21/31 | 2019–2021 (3; 2022–2025 chỉ có lũy kế 12T từ biểu đồ) | 13 tháng trống: 01/2021, 11/2021, 12/2021, 02/2022, 04/2022, 10/2022, 11/2022, 12/2022, 07/2023, 01/2024, 04/2024, 08/2024, 01/2026 |
| EVNSPC | 5 nhóm | **0** | 0 | 0 | Chỉ tỷ trọng lũy kế (cuối quý 2019–Q3/2026) và YoY lẻ |
| EVNCPC | TOTAL | 13 (2019-02..2020-09) | 5 (Q1/2019..Q1/2021) | 2019 | Từ 10/2020 đến 12/2026 trống (trừ lũy kế 6T, 9T/2026 từ báo, chưa thành điểm GWh tháng) |
| EVNCPC | 5 nhóm | 0 | 0 | 0 | Chỉ YoY lũy kế 2T/2020 |
| EVNHCMC | TOTAL | 25 bản ghi (2024-02..2026-10) | 3 (Q3/2024, Q3/2025, Q3/2026) | 2023, 2024, 2025 | 2019–2023 tháng; T1, T6, T11–12/2024; T1, T6, T11–12/2025; T2, T6, T11/2026 |
| EVNHCMC | 5 nhóm | 0 | 0 | 0 | Nguồn chỉ có tỷ trọng theo số khách hàng (không dùng) |
| EVNHANOI | TOTAL | 0 | 0 | 2021, 2023, 2024 (cận dưới); 2025 chỉ YoY | Toàn bộ tháng/quý; 2019, 2020, 2022; 5 nhóm 0 |
| PC_* (tỉnh) | mọi | 0 | 0 | 0 | `provincial_pc.json` rỗng (0 bản ghi) |
| IIP (VN) | IIP_TOTAL, IIP_MANUFACTURING | 95/95 (01/2019..11/2026) | 0 | – | Không có số quý; 93/95 tháng không có `publication_date` (WiData) và `source_url` chỉ là trang danh mục NSO |

Hệ quả cho chart:

| Chart | Trạng thái | Chặn bởi |
|---|---|---|
| GWh theo nhóm (cột chồng) | Không vẽ được cho đơn vị nào | Không đơn vị nào có GWh nhóm theo tháng/quý |
| YoY theo nhóm | Vẽ được rời rạc (YoY công bố) | Thiếu GWh nhóm để tự tính; phân loại nhóm khác nhau giữa nguồn |
| Đóng góp tăng trưởng | Không làm được | Cần đủ 5 nhóm GWh ở kỳ t và t−12 + TOTAL cùng phạm vi |
| Cơ cấu | Có tỷ trọng EVNNPC/EVNSPC đến 2025; EVN rời rạc | Không có từ 04/2025 (NPC), SPC chỉ lũy kế cuối quý |
| So sánh khu vực theo nhóm | Không làm được | Thiếu GWh nhóm của 5 tổng công ty |
| IIP | Có đủ tháng | Thiếu ngày công bố, trích dẫn gốc từng tháng |
| Mùa vụ | Chỉ tổng EVNNPC/EVNSPC tháng | Thiếu tháng, EVN tổng từ 06/2022 |
| YoY tự tính sau 07/2025 | Chỉ từ 07/2026 và chỉ khi số mới | Đổi phạm vi 01/07/2025 (EVNNPC 27→17 PC; EVNSPC 21→8 tỉnh; EVNCPC 13→8; EVNHCMC nhận Bình Dương, BR-VT) |

### A2. Danh sách ƯU TIÊN khoảng thiếu (cao → thấp)

| # | Cần lấy gì chính xác | Kỳ | Nguồn (đã biết) | Vì sao quan trọng / mở khóa |
|---|---|---|---|---|
| 1 | **Sản lượng GWh tuyệt đối theo 5 nhóm** (CNXD, quản lý–tiêu dùng, thương nghiệp-KS-NH, nông lâm thủy sản, khác) + tổng cùng báo cáo, của EVNNPC, EVNSPC, EVNCPC, EVNHCMC, EVNHANOI | Tháng hoặc quý, càng sớm càng tốt (mục tiêu 01/2019 trở đi; tối thiểu 12 tháng liên tiếp) | Báo cáo tổng kết/hội nghị SXKD, báo cáo thường niên, báo cáo gửi EVN, tin Sở Công Thương/Cục Thống kê tỉnh, Bản tin EVN (`https://evn.com.vn/userfile/User/tcdl/files/<năm>/<tháng>/BanTinEVNSo...pdf`), bảng/ảnh trên website từng đơn vị (SPC "Số liệu kinh doanh": `https://evnspc.vn/EC_PhuTaiVaSLKD/SLKinhDoanh?categoryId=F02WEB-202007-0000000000004`) | Mở khóa: GWh theo nhóm, So sánh khu vực, Đóng góp, YoY nhóm tự tính. Hiện chỉ có tỷ trọng/YoY, bị cấm suy ngược |
| 2 | **Tổng điện thương phẩm tháng EVN** (đơn kỳ hoặc YTD liền nhau) | 06/2022–10/2026 (hiện chỉ có 07/2024); ưu tiên 2023–2026 | Thông cáo EVN (`https://evn.com.vn/vi-VN/news-l/Thong-cao-bao-chi-60-142`) không còn nêu từ 06/2022 → tìm Bản tin EVN, bài họp báo EVN/Bộ Công Thương hằng quý, `en.evn.com.vn` (bản 2022 chưa mở được), Tạp chí Công Thương, báo cáo giao ban tháng của Bộ Công Thương/Cục Điện lực, báo cáo của Cục Thống kê (NSO) tháng | Mở khóa: tổng quốc gia, mùa vụ, YoY EVN, mẫu số của đóng góp |
| 3 | **Số 6T/2026 của EVN**: xác minh 152,5 tỷ kWh +10,2% (đã nạp) với 151,8 tỷ kWh +9,67% ("xấp xỉ 152, +9,7%"); và Q2, Q3/2026, T11/2026 khi có | 6T/2026, Q2–Q3/2026 | Bài gốc của số 151,8 (chưa mở được); Bản tin EVN số 13–40/2026; `https://en.evn.com.vn/d/en-US/news/EVN-ensures-reliable-power-supply-in-first-half-of-2026-proactively-prepares-for-2027-60-163-501548` | Đối chiếu revision, quý gần nhất |
| 4 | **Tháng thiếu EVNNPC và EVNSPC** (23 và 13 tháng, danh sách ở A1), kể cả tháng 3/6/9/12 chỉ có YTD | như A1 | EVNNPC: `https://npc.com.vn/thong-cao-bao-chi/` + chuyên mục "Tin Điện lực miền Bắc" (≈12.000 tin, chưa duyệt), Tạp chí Công Thương, báo cáo hội nghị tổng kết. EVNSPC: bài hội nghị tổng kết 2022, Znews, Tạp chí Công Thương; mục "Sản xuất kinh doanh Điện năng" (`...-00000013`) | Chuỗi tháng liên tục cho mùa vụ và YoY |
| 5 | **Số theo nhóm sau 07/2025 và số cùng phạm vi mới** của EVNNPC, EVNSPC, EVNCPC, EVNHCMC: (a) GWh/tỷ trọng nhóm từ 07/2025; (b) số 2025 "quy đổi theo phạm vi mới" (nền so sánh mà nguồn dùng khi báo YoY 2026) | 07/2025–10/2026 và nền 2025 quy đổi | TCBC EVNNPC từ 08/2025 là PDF `https://npc.com.vn/Uploads/PublicOther/...` (chỉ tổng); SPC chuyên mục TCBC (ARTICLE25080009...); EVNHCMC: `https://www.evnhcmc.vn/Tintuc/chitiet/1659`, `/1146`; báo cáo tổng kết 2025 | Mở khóa YoY tự tính xuyên mốc 01/07/2025 mà không nối chuỗi sai; hiện YoY 2026 chỉ là số công bố |
| 6 | **EVNCPC**: tổng và nhóm theo tháng/quý | 10/2020–12/2026 (cpc.vn dừng ở Q1/2021) | `https://cpc.vn/vi-vn/cong-bo-thong-tin/thong-cao-bao-chi-cua-evncpc` (31 trang đã duyệt); báo Công Thương: `https://congthuong.vn/evncpc-quyet-tam-hoan-thanh-toan-dien-ke-hoach-nam-2026-464575.html`, `https://congthuong.vn/evncpc-tap-trung-nguon-luc-hoan-thanh-cac-chi-tieu-ke-hoach-nam-2026-477652.html`; số 7T (17,25 tỷ kWh +10,6%) và 8T (20,09 tỷ kWh +10,19%) 2026 chưa mở bài gốc; tìm thêm bản tin/hội nghị tổng kết năm 2021–2025 của EVNCPC | Khu vực miền Trung hiện trống gần hết |
| 7 | **EVNHCMC**: tháng 2019–2023, tháng thiếu 2024–2026, và nhóm | 2019–2023; T1, T6, T11–12/2024; T1, T6, T11–12/2025; T2, T6, T11/2026 | `https://www.evnhcmc.vn/Tct/TruyenThong/45`, `/Tintuc`; báo cáo thường niên; báo cáo Sở Công Thương TP.HCM | So sánh khu vực, mùa vụ |
| 8 | **EVNHANOI**: tháng/quý và nhóm (nếu có); xác minh số 2024 "trên 26.500 triệu kWh" (mâu thuẫn với nền 2025 ≈ 25,7 tỷ); số báo "6T/2025 12.343 triệu kWh −5,1%" chưa rõ gốc | 2019–2026 | `https://apicskh.evnhanoi.vn/api/PublicNews/...` (đã quét `tin-hoat-dong`), Cục Thống kê Hà Nội, Sở Công Thương Hà Nội, báo Hà Nội Mới/Kinh tế Đô thị (chỉ dùng khi dẫn rõ nguồn EVNHANOI) | Hà Nội là khu vực lớn thứ ba; hiện chỉ có 3 số năm |
| 9 | **IIP**: ngày công bố và trích dẫn gốc từng tháng; số ước tính ban đầu và số điều chỉnh; IIP theo quý | 01/2019–11/2026 | `https://www.nso.gov.vn/iip-vi/` (17 trang, mỗi bài tháng có file .xlsx), URL dạng `https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/<năm>/<tháng đăng>/chi-so-san-xuat-cong-nghiep-thang-<..>-nam-<..>/`; báo cáo KTXH quý của NSO | Hiện 93/95 tháng không có ngày công bố và `source_url` chỉ là danh mục |
| 10 | **Nguồn chưa mở được**: (a) `en.evn.com.vn` 2022 (EVNNPC 2022 86,3 tỷ kWh +5,46%; "EVNNPC achieves many impressive achievements in 2022", 27/12/2022); (b) Tạp chí Công Thương bài 2022 (EVNNPC: CNXD 64,43% +4,87%, QLTD 28,67%, TNDV 2,79%, tổng 86,3); (c) Báo cáo phân tích hệ số đàn hồi điện/GDP 2025 của NSO (bảng là ảnh): `https://www.nso.gov.vn/tin-tuc-khac/2026/01/bao-cao-phan-tich-he-so-dan-hoi-dien-gdp-cua-viet-nam-nam-2025-va-du-bao-trong-tuong-lai-toi/` (cần ngày đăng và đọc bảng, đặc biệt các số 2024 lệch: CN&XD 142,415 vs 142,25; QLTD 97,111 vs 95,985; tổng 2025 in "278.9"); (d) chuyên mục "Tin Điện lực miền Bắc" npc.com.vn; (e) số 6T/2026 151,8 tỷ kWh; (f) EVN tổng 2025: 287,5 (+4,16%) vs 287,85 vs 287,9 vs ≈288 | – | URL ở trên | Đóng các điểm "chưa kiểm" trong `research/*.md` |
| 11 | **Tỉnh (PC_*)**: GWh theo nhóm và tháng của một số tỉnh lớn (Hải Phòng, Quảng Ninh, Bắc Ninh, Đồng Nai, TP.HCM, Hà Nội, Đà Nẵng, Thanh Hóa, ...) | từ 2019 | Sở Công Thương/Cục Thống kê tỉnh, báo cáo KTXH tỉnh, `pcgialai.cpc.vn` (bài 110291, 113953) | Ưu tiên thấp (tùy chọn); chỉ khi sẵn sàng tách scope trước/sau 07/2025 |

Lưu ý quan trọng khi lấy: **ưu tiên 1 là điều kiện cần cho 3 chart chính** (cột chồng GWh, đóng góp, so sánh khu vực). Nếu chỉ lấy được tỷ trọng thì vẫn lấy (SHARE) nhưng KHÔNG suy GWh.

---

## B. Prompt

### B0. PHẦN CHUNG (dán đầu mọi khối)

```
VAI TRÒ
Bạn là nhà phân tích dữ liệu điện lực Việt Nam, có quyền truy cập web, đọc PDF/ảnh. Nhiệm vụ: thu thập SỐ LIỆU THẬT còn thiếu cho module "Nhu cầu sử dụng điện" của một dashboard ngành điện (chỉ phía tiêu thụ, qua điện thương phẩm). Bạn không viết code giao diện, không tính toán thay pipeline; bạn chỉ thu thập, ghi nhận chính xác từ nguồn và kiểm kê.

BỐI CẢNH
- Dashboard cần: sản lượng GWh theo 5 nhóm khách hàng (cột chồng), YoY theo nhóm, đóng góp tăng trưởng (cần đủ 5 nhóm + tổng cùng kỳ), cơ cấu, so sánh khu vực theo nhóm, IIP, mùa vụ. Kỳ: tháng và quý từ 01/2019.
- 5 nhóm chuẩn (customer_segment_id): INDUSTRY_CONSTRUCTION (Công nghiệp và xây dựng) · RESIDENTIAL_ADMIN (Quản lý và tiêu dùng dân cư) · COMMERCIAL_SERVICES (Thương nghiệp, nhà hàng, khách sạn) · AGRICULTURE (Nông, lâm nghiệp và thủy sản) · OTHER (Các hoạt động khác) · TOTAL (tổng điện thương phẩm của phạm vi đó). IIP (NSO): segment IIP_TOTAL, IIP_MANUFACTURING, metric YOY_GROWTH, geography VN.
- geography_id: VN · EVN · EVNNPC · EVNSPC · EVNCPC · EVNHCMC · EVNHANOI · PC_<MÃ HOA KHÔNG DẤU> (công ty điện lực tỉnh/thành, vd PC_HAIPHONG).
- Hiện trạng đã có (đừng lấy lại số trùng; chỉ lấy số MỚI hoặc số KHÁC của cùng kỳ): tổng EVNNPC 67/94 tháng, EVNSPC 81/94 tháng, EVN 25/94 tháng (trống từ 06/2022 trừ 07/2024), EVNCPC 13 tháng (đến 09/2020), EVNHCMC 25 tháng (02/2024 đến 10/2026), EVNHANOI 3 số năm; sản lượng GWh theo nhóm hầu như bằng 0 (chỉ EVNNPC 11/2019 CNXD 3,99 tỷ kWh, QLTD 1,5 tỷ kWh; và vài số năm EVN/NSO 2020–2025). Chi tiết thiếu: file PROMPT_BO_SUNG_DU_LIEU.md mục A (nếu bạn không có file thì dùng danh sách việc ở khối của bạn).

QUY TẮC CỨNG (vi phạm = bản ghi bị loại)
1. KHÔNG bịa, KHÔNG nội suy, KHÔNG điền 0 thay cho thiếu. Thiếu thì để null hoặc không tạo bản ghi và ghi vào file kiểm kê.
2. KHÔNG suy ngược sản lượng từ tỷ trọng x tổng, hoặc từ YoY. Chỉ có tỷ trọng thì tạo bản ghi metric_type = SHARE (đơn vị %); chỉ có tăng trưởng thì YOY_GROWTH (đơn vị %). KHÔNG tạo tháng từ quý/năm; KHÔNG tự trừ lũy kế (pipeline làm việc đó).
3. Phân biệt SINGLE_PERIOD và YTD. YTD = lũy kế từ 01/01 đến cuối kỳ (vd "lũy kế 9 tháng" → period_start = YYYY-01-01, period_end = YYYY-09-30, frequency = MONTHLY, period_type = YTD). Chỉ ghi SINGLE_PERIOD khi nguồn nói rõ là tháng/quý đó. Câu "trong đó…" đứng ngay sau lũy kế thường là lũy kế: ghi quality_note nếu suy ra. Không rõ kỳ → KHÔNG nạp, đưa vào mục "không chắc" trong file kiểm kê.
4. Kỳ lấy theo NỘI DUNG (kỳ mà số liệu nói tới), không phải ngày đăng bài. Ghi publication_date riêng (ngày đăng/ban hành; nếu không đọc được thì null).
5. KHÔNG gộp xuyên đổi phạm vi 01/07/2025. Từ 01/07/2025 các tổng công ty/công ty điện lực tỉnh đổi địa bàn (EVNNPC hợp nhất 27 → 17 công ty điện lực; EVNSPC 21 → 8 tỉnh/thành, bàn giao Bình Dương và Bà Rịa-Vũng Tàu cho EVNHCMC, Ninh Thuận cho EVNCPC, nhận Đắk Nông từ EVNCPC; EVNCPC 13 → 8 công ty; EVNHCMC nhận Bình Dương và BR-VT). Mỗi bản ghi phải có geography_scope_version: kỳ kết thúc trước 01/07/2025 dùng "2019-01" (EVNNPC, EVNSPC), "BASELINE" (EVNCPC, EVNHCMC, EVNHANOI); từ 01/07/2025 dùng "2025-07". Nếu nguồn nêu số "so sánh được/quy đổi theo địa bàn mới" cho năm trước, ghi thành bản ghi riêng và nói rõ trong quality_note (đây là nền so sánh quy đổi, không phải số công bố gốc của kỳ đó).
6. Giữ nhãn nhóm GỐC trong customer_segment_original (nguyên văn như nguồn: "công nghiệp", "sinh hoạt", "thương mại - dịch vụ"...). Chỉ điền customer_segment_id khi nhóm tương thích đúng khung chuẩn (vd "Công nghiệp - xây dựng/CNXD" → INDUSTRY_CONSTRUCTION; "quản lý tiêu dùng/QLTD" → RESIDENTIAL_ADMIN; "thương nghiệp, khách sạn, nhà hàng/TNKSNH" → COMMERCIAL_SERVICES; "nông lâm ngư nghiệp" → AGRICULTURE; "hoạt động khác/thành phần khác" → OTHER). "Công nghiệp" đơn thuần, "sinh hoạt", "thương mại - dịch vụ", "nông nghiệp" → customer_segment_id = null (giữ nhãn gốc). Không tự tách công nghiệp khỏi xây dựng, quản lý khỏi dân cư. Nếu nguồn có hai nhãn cùng kỳ, nạp cả hai.
7. Phân biệt EVN, VN và tổng các đơn vị. EVN = điện thương phẩm của Tập đoàn (số của EVN, có thể gồm bán cho Lào/Campuchia; ghi rõ nếu nguồn nêu). VN chỉ khi nguồn ghi rõ "toàn quốc" kèm định nghĩa; nếu thực chất là số EVN thì geography_id = EVN (hoặc VN + scope_version nói rõ "…-LABELLED-NATIONAL" như quy ước cũ) và nêu trong quality_note. Không cộng các tổng công ty để tạo EVN/VN. Không dùng số điện sản xuất, nhập khẩu, điện nhận, điện cung cấp, phụ tải Pmax, tiêu thụ bình quân ngày (NSMO) làm điện thương phẩm. Không dùng kế hoạch/dự báo/"ước thực hiện cả năm" làm số thực hiện (số ước đã công bố cho kỳ đã kết thúc thì nạp với data_status ESTIMATED_BY_SOURCE hoặc PRELIMINARY).
8. Khi các bài/nguồn lệch số cho cùng kỳ: ghi CẢ HAI thành hai bản ghi (khác id vì khác publication_date; nếu cùng ngày đăng thêm hậu tố id), mỗi cái revision_id tăng dần theo ngày đăng (số cũ nhất = 1). Không chọn một số bỏ số kia. Ghi lệch vào quality_note và file kiểm kê.
9. Số có dấu phân cách lẫn lộn ("4,184,99 tỷ", "5,811,08") → chuẩn hóa theo ngữ cảnh, GIỮ NGUYÊN câu gốc trong source_quote, giải thích trong quality_note. Nguồn có lỗi hiển nhiên (vd YoY 118,78% cho một tháng) thì không nạp và ghi vào file kiểm kê. Số báo chí chỉ nạp khi báo dẫn rõ số của đơn vị (source_organization ghi tên báo + "dẫn EVN…"); ưu tiên nguồn gốc của đơn vị.
10. Đơn vị: giữ original_value + original_unit đúng như nguồn (GWh, triệu kWh, tỷ kWh, TWh, MWh, kWh; % cho SHARE/YOY_GROWTH). normalized_unit = "GWh" cho VOLUME, "%" cho SHARE/YOY_GROWTH. 1 triệu kWh = 1 GWh; 1 tỷ kWh = 1.000 GWh; 1 MWh = 0,001 GWh. Tự quy đổi normalized_value cho khớp, nhưng giá trị gốc là thứ nguồn in.
11. Mỗi bản ghi BẮT BUỘC có: source_url (URL trang/tài liệu đã MỞ thật), source_page (số trang nếu PDF/báo cáo; null nếu HTML), source_quote (câu/dòng gốc ngắn, đủ để người khác tìm lại và kiểm số; chép nguyên văn, không diễn giải), publication_date (YYYY-MM-DD hoặc null), source_organization, source_document (tên tài liệu), retrieved_at (thời điểm bạn mở, ISO có múi giờ +07:00). Bản ghi thiếu source_url hoặc source_quote sẽ bị loại. Số lấy từ ảnh/biểu đồ: đọc nhãn số in sẵn, KHÔNG đọc ước lượng từ chiều cao cột; nói rõ "đọc từ ảnh" trong quality_note.
12. data_status chỉ dùng ACTUAL · PRELIMINARY (nguồn ghi "đạt/ước đạt" sớm, chưa kiểm toán) · ESTIMATED_BY_SOURCE (nguồn nói ước). KHÔNG dùng DERIVED. Có revision_id (số nguyên, 1 là bản công bố sớm nhất của cùng kỳ).
13. Không mở được nguồn (chặn bot, cần đăng nhập, ảnh không đọc được) → ghi URL + lý do vào file kiểm kê; KHÔNG vượt rào chặn bot/CAPTCHA, KHÔNG dùng web.archive.org nếu bị giới hạn tần suất, giãn ≥ 1 giây giữa các yêu cầu. Không dùng nguồn không rõ gốc.

ĐỊNH DẠNG ĐẦU RA (bắt buộc, hai file)
(1) File JSON bản ghi thô, tên theo khối (ví dụ raw_<ten_khoi>.json), đúng dạng:
{ "source_key": "<ten_khoi>", "schema": 1, "retrieved_at": "2026-12-..T..:..:..+07:00", "records": [ ...một datapoint mỗi phần tử... ] }
Mỗi phần tử records (mẫu; thêm "quality_note": "..." khi cần, chuỗi hoặc null):
{
  "id": "EVNNPC|INDUSTRY_CONSTRUCTION|MONTHLY|2026-10-01|SINGLE_PERIOD|VOLUME|2026-11-05",
  "period_start": "2026-10-01", "period_end": "2026-10-31",
  "frequency": "MONTHLY", "period_type": "SINGLE_PERIOD",
  "geography_id": "EVNNPC", "geography_name": "Tổng công ty Điện lực miền Bắc",
  "geography_type": "UTILITY", "geography_scope_version": "2025-07",
  "customer_segment_original": "Công nghiệp - xây dựng", "customer_segment_id": "INDUSTRY_CONSTRUCTION",
  "metric_type": "VOLUME",
  "original_value": 6123.4, "original_unit": "triệu kWh",
  "normalized_value": 6123.4, "normalized_unit": "GWh",
  "data_status": "ACTUAL",
  "publication_date": "2026-11-05",
  "source_organization": "EVNNPC", "source_document": "Thông cáo báo chí tháng 10/2026",
  "source_url": "https://…", "source_page": 2,
  "source_quote": "câu/dòng gốc ngắn trong tài liệu",
  "retrieved_at": "2026-12-07T10:00:00+07:00", "revision_id": 1
}
Quy tắc trường: id = geography_id|segment_hoặc_TOTAL|frequency|period_start|period_type|metric_type|publication_date (publication_date null → viết "UNKNOWN"; nếu hai bản ghi trùng id thì thêm "|<hậu tố>" khác nhau). frequency: MONTHLY | QUARTERLY | ANNUAL. period_type: SINGLE_PERIOD | YTD. metric_type: VOLUME | SHARE | YOY_GROWTH. geography_type: NATIONAL | UTILITY (tổng công ty) | PROVINCIAL_UTILITY | PROVINCE. Kỳ: tháng = ngày 1 đến ngày cuối tháng; quý = ngày đầu đến ngày cuối quý; năm = 01-01 đến 12-31; YTD = 01-01 đến ngày cuối kỳ lũy kế. Tổng của một đơn vị: customer_segment_original = "Tổng điện thương phẩm" (hoặc đúng chữ nguồn), customer_segment_id = "TOTAL"; trong id viết TOTAL. Với SHARE/YOY_GROWTH: original_unit = "%". Trường không biết = null (không điền 0).
Với IIP: geography_id = "VN", geography_type = "NATIONAL", customer_segment_id = "IIP_TOTAL" hoặc "IIP_MANUFACTURING", metric_type = "YOY_GROWTH", original_unit = "%", data_status PRELIMINARY nếu là số ước tính của bài đăng tháng đó.
(2) File kiểm kê markdown (research_<ten_khoi>.md), tiếng Việt, gồm: (a) kết luận ngắn; (b) bảng nguồn đã mở (URL, tên tài liệu, ngày đăng, có gì, từ kỳ nào đến kỳ nào, tần suất, số bản ghi đã nạp); (c) bảng độ phủ mới theo đơn vị × nhóm × tần suất × kỳ (có / vẫn thiếu) so với hiện trạng; (d) vì sao thiếu (nguồn không công bố / bài không có số / chặn bot / ảnh không đọc được / chưa duyệt); (e) nguồn không mở được hoặc chưa duyệt (URL + lý do); (f) số lệch giữa các nguồn (cả hai số, kèm URL); (g) bản ghi không nạp vì lỗi hoặc không chắc (kèm URL + trích dẫn); (h) thay đổi địa bàn quản lý phát hiện được (ngày hiệu lực, nguồn).
Trước khi nộp: tự kiểm 100% bản ghi: số trong original_value phải xuất hiện trong source_quote; kỳ khớp tần suất; normalized_value = quy đổi đúng; không bản ghi nào thiếu source_url/source_quote; JSON hợp lệ (UTF-8).
Nếu một mục không làm được trong thời gian cho phép, ghi rõ ở file kiểm kê; trung thực quan trọng hơn đầy đủ.
```

### B1. KHỐI 1 — EVNNPC + EVNSPC (ưu tiên 1, 4, 5)

```
KHỐI 1 — EVNNPC (Tổng công ty Điện lực miền Bắc) và EVNSPC (Tổng công ty Điện lực miền Nam). Tên file: raw_evnnpc_spc_bosung.json và research_evnnpc_spc_bosung.md. source_key = "evnnpc_spc_bosung".

Việc theo thứ tự ưu tiên:
1. SẢN LƯỢNG GWh THEO 5 NHÓM (ưu tiên cao nhất) cho EVNNPC và EVNSPC, tháng hoặc quý, bất kỳ kỳ nào từ 01/2019, kèm tổng cùng báo cáo. Hiện hai đơn vị chỉ có tỷ trọng (%) và YoY theo nhóm; chỉ có 1 điểm GWh nhóm của EVNNPC (11/2019). Tìm bảng/biểu đồ/văn bản nêu sản lượng tuyệt đối (triệu kWh/tỷ kWh) theo nhóm: báo cáo tổng kết/hội nghị SXKD năm và 6 tháng, báo cáo thường niên, PDF đính kèm thông cáo, trang "Số liệu kinh doanh" của SPC (POST /EC_PhuTaiVaSLKD/LoadBieuDoSLKinhDoanh, chính XHR của trang; chỉ có lũy kế tổng + %; kiểm xem có phiên bản bảng khác), báo cáo Sở Công Thương/Hội đồng nhân dân tỉnh, tin "mức tăng tuyệt đối" của nhóm (SPC có câu "tăng 4,280 tỷ kWh" của CNXD/QLTD trong TCBC 2024: đây là MỨC TĂNG chứ không phải mức sản lượng, không nạp thành VOLUME; chỉ ghi vào file kiểm kê).
2. THÁNG THIẾU:
   - EVNNPC (23 tháng): 03/2019, 09/2019, 12/2019, 03/2020, 04/2020, 06/2020, 11/2020, 12/2020, 01/2021, 03/2021, 01/2022, 05/2022, 06/2022, 10/2022, 11/2022, 12/2022, 03/2023, 01/2024, 03/2024, 03/2025, 01/2026, 03/2026, 09/2026. Cũng tìm tổng năm 2019 và 2022, và YTD liền kề các tháng này (lũy kế 2, 5, 8, 11 tháng) để pipeline suy tháng.
   - EVNSPC (13 tháng): 01/2021, 11/2021, 12/2021, 02/2022, 04/2022, 10/2022, 11/2022, 12/2022, 07/2023, 01/2024, 04/2024, 08/2024, 01/2026; tổng năm 2022–2025 (hiện chỉ có lũy kế 12T từ biểu đồ).
   Nơi tìm: https://npc.com.vn/thong-cao-bao-chi/ (đã duyệt; API tải thêm GET /Default/Api/GetArticleByCategory?page=N&categoryAlias=thong-cao-bao-chi); CHƯA duyệt chuyên mục "Tin Điện lực miền Bắc" (≈12.000 tin) — tìm theo từ khóa; evnspc.vn: http://evnspc.vn/CMS_Article/ArticleBy?categoryId=F02WEB-201908-00000004 (Công bố thông tin) và mục "Sản xuất kinh doanh Điện năng" (categoryId …-00000013); bản tin EVN (evn.com.vn/userfile/User/tcdl/files/<năm>/<tháng>/BanTinEVNSo...pdf); en.evn.com.vn (EVNNPC 2022: "EVNNPC achieves many impressive achievements in 2022", 27/12/2022, ước 86,3 tỷ kWh +5,46%); Tạp chí Công Thương (EVNNPC 2022: CNXD 64,43% +4,87%, QLTD 28,67%, TNDV 2,79%, tổng 86,3 — chưa mở bài gốc); Znews/Tạp chí Công Thương cho EVNSPC 2022.
3. SAU ĐỔI PHẠM VI 01/07/2025:
   - EVNNPC: từ 08/2025 thông cáo là PDF (https://npc.com.vn/Uploads/PublicOther/...) chỉ có tổng. Tìm: tỷ trọng/YoY/GWh theo nhóm từ 04/2025 đến 10/2026 (báo cáo hội nghị 6 tháng/9 tháng, bài báo dẫn EVNNPC); số 2025 theo "địa bàn mới" nếu có; danh sách 17 công ty điện lực sau hợp nhất và công ty nào chuyển giao (tài liệu nguồn + ngày hiệu lực). Lưu ý bản ghi hiện có: tháng 07/2026 lũy kế 7T 68,11 − 6T 56,41 = 11,70 lệch tháng 7 công bố 11,116 → tìm số 6T điều chỉnh.
   - EVNSPC: TCBC tháng 7/2025 (https://evnspc.vn/bai-viet/ARTICLE25080009/...), chuyển giao: ARTICLE25070009. Tìm số 2025 "quy đổi theo cơ cấu sau sáp nhập" (nền mà SPC dùng cho YoY 2026; ví dụ lũy kế 10T/2026 62,30 tỷ kWh +7,16% ngụ ý nền ≈ 58,1 tỷ kWh khác 70,66 mà SPC công bố cho 2025), và GWh/tỷ trọng nhóm tháng/quý từ 07/2025.
4. Xác minh số nghi lỗi hiện có (đối chiếu bài gốc, chỉ ghi vào kiểm kê): EVNNPC 05/2019 (trùng tháng 4), EVNNPC YoY 09/2024 lũy kế "10,3%" (tính lại 11,83%), EVNSPC lũy kế 7T/2026 tỷ trọng NLNN 8,77% (tổng 5 nhóm 100,45%), EVNSPC 02/2026.

Dừng khi: mỗi tháng/quý trong danh sách đã có số hoặc đã ghi rõ không có nguồn. Geography: geography_id EVNNPC (name "Tổng công ty Điện lực miền Bắc", UTILITY) và EVNSPC ("Tổng công ty Điện lực miền Nam", UTILITY).
```

### B2. KHỐI 2 — EVN / Bộ Công Thương / NSO (ưu tiên 2, 3, 10)

```
KHỐI 2 — Tổng điện thương phẩm và cơ cấu nhóm cấp EVN/toàn quốc. Tên file: raw_evn_quocgia_bosung.json và research_evn_quocgia_bosung.md. source_key = "evn_quocgia_bosung". geography_id = EVN (Tập đoàn Điện lực Việt Nam, geography_type UTILITY, scope_version "EVN-GROUP-COMMERCIAL") hoặc VN (chỉ khi nguồn ghi rõ toàn quốc; scope_version theo quy ước "…-LABELLED-NATIONAL" nếu số thực chất là của EVN).

Việc theo thứ tự ưu tiên:
1. TỔNG ĐIỆN THƯƠNG PHẨM THÁNG TOÀN EVN từ 06/2022 đến 10/2026 (hiện trống, trừ 07/2024). Thông cáo EVN trên evn.com.vn (mục Thông cáo báo chí: https://evn.com.vn/vi-VN/news-l/Thong-cao-bao-chi-60-142, URL bài dạng https://evn.com.vn/d/vi-VN/news/<slug>-60-142-<ID>) đã duyệt: từ 06/2022 không nêu thương phẩm; 2025–2026 cũng không. Tìm ở: Bản tin EVN (https://evn.com.vn/userfile/User/tcdl/files/<năm>/<tháng>/BanTinEVNSo...pdf — số 26/2024 và 13/2026 đã có; mở các số khác), họp báo/giao ban của EVN và Bộ Công Thương, báo cáo hoạt động SXCN & thương mại tháng/quý của Bộ Công Thương (moit.gov.vn), báo cáo Cục Điện lực, tin phát biểu lãnh đạo EVN trên báo (Báo Chính phủ, Đầu tư, Công Thương, VnEconomy) với câu "điện thương phẩm ... tỷ kWh". Nạp cả số tháng đơn kỳ, YTD, và quý (Q2, Q3, Q4) nếu công bố. Tháng/kỳ đã biết chưa có: Q2–Q4 các năm, 06/2022–12/2023, 08–12/2024, toàn bộ 2025, 01–08/2026 (đã có Q1/2026: 68,47 tỷ kWh +7%; 6T/2026 152,5 +10,2%; 9T/2026 236,3 +9,27%; 10T/2026 +9,84% không có số tuyệt đối).
2. XÁC MINH VÀ ĐỐI CHIẾU: (a) 6T/2026: 152,5 tỷ kWh +10,2% (en.evn.com.vn bài 07/07/2026) với 151,8 +9,67% hay "xấp xỉ 152 +9,7%" (bài gốc chưa mở được — tìm và nạp nếu mở được); (b) EVN năm 2025: 287,5 (+4,16%, bản tiếng Anh) vs 287,85 (+4,9%) vs 287,9 vs ≈288; năm 2024: 274,45 vs 275,95 vs 276,4; năm 2023: 251,25 vs 253,05 vs 253,052 — tìm bản chính thức (báo cáo tổng kết EVN, kiểm tra chi phí SXKD điện của Bộ Công Thương cho 2024 và 2025) và nạp thêm thành bản ghi riêng (revision) khi khác.
3. SẢN LƯỢNG GWh THEO 5 NHÓM cấp EVN/toàn quốc theo năm, quý, tháng: báo cáo kiểm tra chi phí SXKD điện (MOIT) các năm 2021–2025 thường có bảng điện thương phẩm theo thành phần; báo cáo tổng kết EVN 2020–2025; Báo cáo Quy hoạch điện/đánh giá thực hiện Quy hoạch điện VIII (Cục Điện lực, vepg.vn); NSO — Báo cáo phân tích hệ số đàn hồi điện/GDP 2025 (https://www.nso.gov.vn/tin-tuc-khac/2026/01/bao-cao-phan-tich-he-so-dan-hoi-dien-gdp-cua-viet-nam-nam-2025-va-du-bao-trong-tuong-lai-toi/): bảng là ẢNH — đọc nhãn số, ghi ngày đăng nếu thấy; cần nhất: ngày đăng, nhóm NÔNG LÂM THỦY SẢN và KHÁC (hiện chỉ có tỷ trọng 3,5% và +1,1% năm 2025 qua VietnamNet), và giải quyết lệch số 2024 (CN&XD 142,415 vs 142,25; QLTD 97,111 vs 95,985; tổng 2025 in "278.9"). Mục tiêu: tìm bất kỳ kỳ nào đủ 5 nhóm GWh + tổng cùng phạm vi.
4. TỶ TRỌNG/YoY theo nhóm EVN theo tháng/quý 2022–2026 (hiện có 2020, 2023, 2024, 2025, 9T/2026 và 10T/2026 YoY: công nghiệp +7,75%/+8,84%, sinh hoạt +9,8%/+9,91%, thương mại-dịch vụ +13,8%): thông cáo/bản tin EVN, bài họp báo. Ghi đúng nhãn nhóm gốc; kỳ là tháng hay lũy kế phải theo nội dung ("lũy kế 9 tháng").
5. Nguồn chưa mở được: en.evn.com.vn các bài 2022 (EVN và các tổng công ty), Tạp chí Công Thương (bài 2022 về EVNNPC; số 6T/2026), bài Tạp chí Công Thương 22/10/2026 đã có (https://tapchicongthuong.vn/evn-chu-dong-cac-giai-phap-bao-dam-cung-ung-dien-tai-mien-nam-560135.htm). Mở và nạp (chỉ khi dẫn rõ số EVN; source_organization = tên báo + "dẫn EVN").

Cảnh báo định nghĩa: điện thương phẩm ≠ sản lượng sản xuất/nhập khẩu, điện truyền tải, tiêu thụ bình quân ngày NSMO. Điện mặt trời mái nhà tự dùng, điện bán trực tiếp ngoài EVN KHÔNG nằm trong thương phẩm EVN: không nạp số "tổng tiêu thụ toàn quốc" kiểu này vào geography VN trừ khi nguồn định nghĩa rõ và ghi scope_version riêng.
```

### B3. KHỐI 3 — EVNCPC + EVNHCMC + EVNHANOI + tỉnh (ưu tiên 6, 7, 8, 11)

```
KHỐI 3 — EVNCPC (Tổng công ty Điện lực miền Trung), EVNHCMC (Tổng công ty Điện lực TP. Hồ Chí Minh), EVNHANOI (Tổng công ty Điện lực TP. Hà Nội) và công ty điện lực tỉnh/thành (PC_*). Tên file: raw_cpc_hcmc_hanoi_bosung.json và research_cpc_hcmc_hanoi_bosung.md. source_key = "cpc_hcmc_hanoi_bosung". geography_id: EVNCPC, EVNHCMC, EVNHANOI (UTILITY), PC_<MÃ> (PROVINCIAL_UTILITY). Scope: EVNCPC, EVNHCMC, EVNHANOI dùng "BASELINE" trước 01/07/2025, "2025-07" từ 01/07/2025 (EVNHANOI giữ "BASELINE" nếu không thấy đổi địa bàn).

Việc theo thứ tự ưu tiên:
1. EVNCPC (hiện 13 tháng 02/2019–09/2020, Q1/2019–Q1/2021, năm 2019; cpc.vn dừng ở bài Q1/2021 đăng 05/04/2021): tìm tổng và theo nhóm theo tháng/quý/năm từ 10/2020 đến 10/2026. Nơi tìm: https://cpc.vn/vi-vn/cong-bo-thong-tin/thong-cao-bao-chi-cua-evncpc (31 trang, đã duyệt), mục khác trên cpc.vn (tin tức, hội nghị tổng kết, báo cáo thường niên, Bản tin EVN), báo Công Thương/Dân trí/Đà Nẵng/Thừa Thiên Huế dẫn EVNCPC. Đã biết nhưng CHƯA có bài gốc: lũy kế 7T/2026 17,25 tỷ kWh +10,6% và 8T/2026 20,09 tỷ kWh +10,19% (tìm và mở bài gốc). Đã nạp từ báo: 6T/2026 (https://congthuong.vn/evncpc-quyet-tam-hoan-thanh-toan-dien-ke-hoach-nam-2026-464575.html) và 9T/2026 (https://congthuong.vn/evncpc-tap-trung-nguon-luc-hoan-thanh-cac-chi-tieu-ke-hoach-nam-2026-477652.html): tìm công bố gốc của EVNCPC để đối chiếu. Tìm cả tổng năm 2020–2025 và GWh theo nhóm. Ghi rõ nếu số EVNCPC trước 2025 có/không gồm Khánh Hòa (CTCP Điện lực Khánh Hòa) và Đắk Nông/Ninh Thuận. Văn bản gốc ghi ngày hiệu lực 01/07/2025 trên cpc.vn.
2. EVNHCMC (hiện tổng 02/2024–10/2026 rải rác, năm 2023–2025; không có nhóm): tìm (a) tháng 2019–2023 và tháng thiếu: 01/2024, 06/2024, 11–12/2024, 01/2025, 06/2025, 11–12/2025, 02/2026, 06/2026, 11/2026 (thông cáo tháng 11/2026 thường đăng khoảng ngày 10 tháng sau); (b) GWh/% theo nhóm khách hàng (nguồn hiện chỉ có tỷ trọng theo SỐ KHÁCH HÀNG, không dùng); (c) báo cáo thường niên, tổng kết năm, báo cáo Sở Công Thương TP.HCM, Cục Thống kê TP.HCM, báo TP.HCM; (d) số của phần TP.HCM cũ so với Bình Dương/BR-VT cũ sau 07/2025 (đã có 2.629,3 + 2.318,3 triệu kWh cho 07/2025, thông cáo https://www.evnhcmc.vn/Tct/TruyenThong_chitiet/118302). Nơi tìm: https://www.evnhcmc.vn/Tct/TruyenThong/45 (POST /Tct/ds_truyenThong), https://www.evnhcmc.vn/Tintuc (POST /Tintuc/ds_tintuc), tin https://www.evnhcmc.vn/Tintuc/chitiet/1659 và /1146. KHÔNG dùng báo cáo tuần "điện cung cấp" (không phải thương phẩm).
3. EVNHANOI (hiện chỉ năm 2021 20.674,88; 6T/2022 10.026,40; năm 2023 23,819 tỷ; năm 2024 "trên 26.500" PRELIMINARY; 2025 chỉ YoY +3,13%): tìm tổng tháng/quý/năm 2019–2026, nhóm khách hàng. API công khai: https://apicskh.evnhanoi.vn/api/PublicNews/GetNewsByCategoryKey và GetNewsDetailByNewsKey (đã quét toàn văn mục tin-hoat-dong, đảng bộ, tiết kiệm điện; mục "thong-cao-bao-chi" rỗng). Tìm thêm ngoài evnhanoi.vn: Cục Thống kê Hà Nội, Sở Công Thương Hà Nội, UBND TP Hà Nội, báo Hà Nội Mới/Kinh tế & Đô thị/Tạp chí Công Thương dẫn đúng số EVNHANOI. Xác minh: (a) số năm 2024 "trên 26.500 triệu kWh" mâu thuẫn nền 2025 (≈25,7 tỷ); (b) số báo "tháng 6/2025 2.537,09 triệu kWh; 6T/2025 12.343 triệu kWh −5,1%" chưa có nguồn gốc EVNHANOI — chỉ nạp nếu tìm ra tài liệu gốc; (c) bài "sinh hoạt chiếm trên 53%/55%" là cận dưới, không nạp thành SHARE.
4. TỈNH (PC_*) — ưu tiên thấp: GWh theo nhóm hoặc tổng theo tháng/quý/năm của các tỉnh/thành lớn (Hải Phòng, Quảng Ninh, Bắc Ninh, Thanh Hóa, Nghệ An, Đà Nẵng, Đồng Nai, Cần Thơ, Gia Lai...). Nguồn: báo cáo KTXH tỉnh, Sở Công Thương/Cục Thống kê tỉnh, website PC (pcgialai.cpc.vn bài 110291 và 113953 đã đọc; pcdongnai.evnspc.vn; pccantho.evnspc.vn). Chỉ nạp nếu có kỳ rõ ràng và nguồn dẫn rõ; mã PC mới sau 07/2025 không tương đương mã cũ (PC_GIALAI ≠ PC_BINHDINH), bắt buộc tách scope_version trước/sau 07/2025; chỉ số tỉnh/PC khác phạm vi → geography_type PROVINCE nếu là số của tỉnh (không phải của công ty điện lực).

Ghi rõ trong kiểm kê: nguồn nào có chuỗi, nguồn nào chỉ có điểm rời rạc; không nạp điểm đơn lẻ không có kỳ rõ ràng.
```

### B4. KHỐI 4 — IIP (ưu tiên 9)

```
KHỐI 4 — IIP (chỉ số sản xuất công nghiệp) của Cục Thống kê (NSO). Tên file: raw_iip_nso_bosung.json và research_iip_nso_bosung.md. source_key = "iip_nso_bosung". Mọi bản ghi: geography_id = "VN", geography_type = "NATIONAL", metric_type = "YOY_GROWTH", original_unit = "%", normalized_unit = "%", customer_segment_id = "IIP_TOTAL" (toàn ngành công nghiệp) hoặc "IIP_MANUFACTURING" (công nghiệp chế biến, chế tạo). YoY là số công bố trong bài/bảng (KHÔNG tự tính từ chỉ số cấp). Không dùng IIP để suy sản lượng điện.

Hiện trạng: 190 bản ghi (95 tháng 01/2019–11/2026 × 2 chỉ tiêu) lấy từ WiData (bản mới nhất đã điều chỉnh); chỉ T10 và T11/2026 đối chiếu bài NSO (PRELIMINARY: T10 15,0%/15,7%; T11 18,6%/19,3%). 93 tháng còn lại KHÔNG có publication_date và source_url chỉ là trang danh mục (https://www.nso.gov.vn/iip-vi/).

Việc cần làm:
1. Với MỖI tháng 01/2019–09/2026 (và cập nhật T10, T11/2026), mở bài NSO "Chỉ số sản xuất công nghiệp tháng X năm Y" (https://www.nso.gov.vn/iip-vi/, 17 trang; URL bài dạng https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/<năm>/<tháng đăng>/chi-so-san-xuat-cong-nghiep-thang-<..>-nam-<..>/; kèm file .xlsx), ghi: publication_date (ngày đăng thật), source_url (URL bài của đúng tháng), source_quote (câu gốc có số YoY toàn ngành và chế biến chế tạo), data_status = PRELIMINARY (số "ước tính" của bài đăng tháng đó) và revision_id = 1. Cách làm theo thứ tự: 2025–2026 trước, rồi lùi dần 2024 → 2019. Nếu chỉ đạt một phần, báo rõ khoảng đã làm.
2. Số điều chỉnh: bài/ cổng dữ liệu sau này (bài tháng sau, bảng tổng hợp, báo cáo KTXH quý, WiData) có thể sửa YoY của tháng cũ → nạp như bản ghi riêng với publication_date là ngày đăng bản mới và revision_id tăng (không đè bản ước tính ban đầu). Ví dụ đã thấy: T10/2026 bài NSO 15,0/15,7 so WiData 14,98/15,73.
3. IIP QUÝ: số IIP quý trong báo cáo tình hình KTXH quý của NSO (toàn ngành, chế biến chế tạo): frequency = QUARTERLY, period_type = SINGLE_PERIOD, Q1/2019–Q3/2026; chỉ nạp số công bố, không dựng quý từ tháng.
4. Ghi vào file kiểm kê: năm gốc của IIP và các lần đổi năm gốc/phương pháp (nếu có) và hệ quả lên khả năng so sánh YoY; từng tháng lệch >0,1 điểm % giữa bài NSO và WiData.
Cảnh báo: số có thể in một chữ số thập phân trong bài; giữ đúng như bài (original_value). Không nạp IIP của tỉnh/ngành nhỏ trừ khi được yêu cầu.
```

---

## C. Nạp kết quả

1. Với mỗi khối nhận về `raw_<tên>.json` + `research_<tên>.md`:
   - JSON → `data/electricity-consumption/raw/<tên>.json` (tên khác mọi file hiện có: `evnnpc.json`, `evnspc.json`, `evncpc.json`, `evnhcmc.json`, `evnhanoi.json`, `evn_national.json`, `iip_nso.json`, `provincial_pc.json`, `auto_evn_news.json`; không ghi đè). Pipeline đọc mọi `raw/*.json`.
   - Markdown kiểm kê → `data/electricity-consumption/research/<tên>.md`.
2. Kiểm nhanh JSON: `python -c "import json;d=json.load(open('data/electricity-consumption/raw/<tên>.json',encoding='utf-8'));print(len(d['records']))"`.
3. Dựng lại offline (không tải mạng):
   ```
   python scripts/electricity_consumption/build.py --offline
   ```
   - Mã thoát 3 nghĩa là số bản ghi nạp giảm so với `state.json` (không ghi đầu ra): xem lý do, nếu hợp lý thì chạy `python scripts/electricity_consumption/build.py --offline --force`. Mã 4 = đầu ra không qua kiểm schema (không ghi). Thử ở thư mục khác: thêm `--data-dir <thư mục>`.
   - Nếu raw có `geography_scope_version = "2025-07"` mà `geography.json` chưa có dòng đó, pipeline cảnh báo; báo người điều phối thêm dòng scope (xem mục geography.json trong PIPELINE.md) trước khi dựng lại.
4. Đọc `data/electricity-consumption/QC.md` (và `qc.json`): mục "Bản ghi bị loại" (thiếu source_url/source_quote, đơn vị lạ, kỳ không khớp tần suất, nhóm ngoài mã chuẩn…); "Tổng nhóm so với TOTAL" (cảnh báo lệch >0,5%); `yoy_published_vs_computed` (lệch >0,3 điểm %); `revision` (lệch >2%); `duplicate_source`; "đóng góp không khớp"; "TRACKED_SUM thiếu đơn vị nào"; "số tháng có sản lượng theo đơn vị × năm". Kỳ vọng sau khi nạp: `records_rejected = 0`, số điểm GWh theo nhóm > 0, `coverage.json` tăng ở các dòng ưu tiên.
5. Test (nếu sửa raw/geography): `python -m pytest tests/test_electricity_consumption.py`.
6. Không đưa dữ liệu giả (`tests/fixtures/electricity-consumption-FIXTURE.js`) vào index.html. Commit raw + research + đầu ra build (`data/electricity-consumption.js`, `data/electricity-consumption/`) cùng nhau.
