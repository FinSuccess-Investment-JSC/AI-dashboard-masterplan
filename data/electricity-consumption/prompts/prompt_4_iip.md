## PHẦN CHUNG (đọc và tuân thủ toàn bộ)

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

---

## B4. KHỐI 4 — IIP (ưu tiên 9)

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
