# electricity_consumption — hợp đồng dữ liệu dùng chung (07/12/2026)

Module dữ liệu **Nhu cầu sử dụng điện** (tab Điện › Bức tranh ngành › 01 Toàn hệ thống › sub-tab "Chi tiết cấu phần ngành điện").
Chỉ nhu cầu tiêu thụ (demand side), qua **điện thương phẩm**. Không trộn với dữ liệu sản lượng phát/huy động/phụ tải hệ thống đã có.
Mọi agent bám đúng file này. Muốn đổi hợp đồng thì báo lại người điều phối, đừng tự đổi.

## 1. Bố cục file

```
data/electricity-consumption/
  SCHEMA.md                      (file này)
  raw/<source_key>.json          dữ liệu thô đúng như nguồn công bố — mỗi nguồn/agent một file, KHÔNG ghi đè file của agent khác
  research/<source_key>.md       kiểm kê: nguồn nào có gì, từ kỳ nào, tần suất, vì sao thiếu, URL tài liệu đã mở
  geography.json                 bảng electricity_geography_mapping
  timeseries.json                bảng electricity_consumption_timeseries (do pipeline dựng)
  coverage.json                  bảng electricity_consumption_coverage (do pipeline dựng)
  revisions.json                 lịch sử revision (không ghi đè mất số cũ)
data/electricity-consumption.js  bản nhúng cho web: window.ELEC_CONSUMPTION (pipeline dựng từ các file trên)
scripts/electricity_consumption/ pipeline (discover → ingest → extract → normalize → validate → upsert → derive → bundle)
tests/fixtures/electricity-consumption-FIXTURE.js   chỉ dữ liệu GIẢ phục vụ thử giao diện; chỉ nạp khi URL có ?demandFixture=1; KHÔNG bao giờ đưa vào index.html
Dien/app/power-demand-detail.js (+ .css)            giao diện
```

## 2. Mã chuẩn

**customer_segment_id** (nhóm chuẩn; chỉ map khi phạm vi tương thích, giữ tên gốc ở `customer_segment_original`):
`INDUSTRY_CONSTRUCTION` (Công nghiệp và xây dựng) · `RESIDENTIAL_ADMIN` (Quản lý và tiêu dùng dân cư) · `COMMERCIAL_SERVICES` (Thương nghiệp, nhà hàng, khách sạn) · `AGRICULTURE` (Nông, lâm nghiệp và thủy sản) · `OTHER` (Các hoạt động khác) · `TOTAL` (tổng điện thương phẩm của phạm vi đó).
Chỉ số IIP (nguồn NSO) dùng chung bảng thô với `metric_type = YOY_GROWTH` và segment `IIP_TOTAL` (toàn ngành công nghiệp), `IIP_MANUFACTURING` (chế biến, chế tạo), geography `VN`. Không dùng IIP để suy ra sản lượng điện.
Không tự tách "công nghiệp" khỏi "xây dựng" hay "quản lý" khỏi "dân cư" nếu nguồn không công bố riêng; nguồn công bố phân loại khác thì giữ `customer_segment_original` và để `customer_segment_id = null` (không ép map).

**geography_id**: `VN` (tiêu thụ cuối cùng toàn quốc, chỉ khi nguồn ghi rõ toàn quốc) · `EVN` (điện thương phẩm toàn EVN) · `EVNNPC` · `EVNSPC` · `EVNCPC` · `EVNHCMC` · `EVNHANOI` · `PC_<mã>` (công ty điện lực tỉnh/thành, mã viết hoa không dấu, vd `PC_HAIPHONG`).
`VN`, `EVN` và tổng các đơn vị đang theo dõi là ba khái niệm KHÁC nhau, không thay thế nhau. Tổng các đơn vị theo dõi (`TRACKED_SUM`) chỉ do pipeline tính, theo quy tắc mục 5.

**frequency**: `MONTHLY` · `QUARTERLY` · `ANNUAL`. **period_type**: `SINGLE_PERIOD` · `YTD` (lũy kế từ đầu năm). **metric_type**: `VOLUME` · `SHARE` · `YOY_GROWTH`.
**data_status**: `ACTUAL` · `PRELIMINARY` · `ESTIMATED_BY_SOURCE` · `DERIVED` (pipeline tính; ghi rõ `calculation_method`, vd `DERIVED_FROM_YTD`, `SUM_OF_MONTHS`).
**Kỳ**: `period_start`/`period_end` dạng `YYYY-MM-DD` (tháng: ngày 1 đến ngày cuối tháng; quý: ngày đầu đến ngày cuối quý). Kỳ là kỳ mà NỘI DUNG nói, không phải ngày đăng.
**Đơn vị chuẩn**: `normalized_unit = "GWh"` cho VOLUME, `"%"` cho SHARE và YOY_GROWTH. 1 triệu kWh = 1 GWh; 1 tỷ kWh = 1.000 GWh; 1 MWh = 0,001 GWh. Giữ `original_value`/`original_unit` đúng như nguồn.

## 3. Bản ghi thô (electricity_consumption_raw) — một datapoint mỗi phần tử trong `records[]`

```json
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
  "source_quote": "câu/dòng gốc ngắn trong tài liệu (đủ để người khác kiểm lại)",
  "retrieved_at": "2026-12-07T10:00:00+07:00", "revision_id": 1
}
```

`id` = `geography_id|segment_or_TOTAL|frequency|period_start|period_type|metric_type|publication_date` (duy nhất; số mới của cùng kỳ từ bản công bố khác là bản ghi khác, không ghi đè). Trường không biết để `null`, không điền 0, không nội suy. Bản ghi không có `source_url` + `source_quote` bị loại khỏi production.
`geography_type`: `NATIONAL` · `UTILITY` (tổng công ty) · `PROVINCIAL_UTILITY` · `PROVINCE`.

Tệp thô: `{ "source_key": "evnnpc", "schema": 1, "retrieved_at": "...", "records": [ ... ] }`.

## 4. geography.json (electricity_geography_mapping)

Mảng `{geography_id, parent_geography_id, geography_name, geography_type, effective_from, effective_to, scope_version, predecessor_id, source_url}`. Ghi rõ thay đổi địa bàn quản lý sau sáp nhập đơn vị hành chính 2025 và ngày hiệu lực. **Không nối chuỗi và không tính YoY/MoM/rolling xuyên mốc đổi `scope_version`** khi chưa có số comparable.

## 5. Quy tắc tính (pipeline là nơi duy nhất tính; giao diện chỉ đọc)

- Ưu tiên sản lượng tuyệt đối công bố trực tiếp. Chỉ có tỷ trọng/YoY thì lưu đúng trường đó, không suy ngược sản lượng, không dùng tỷ trọng làm tròn để lấp GWh, không tạo tháng từ quý/năm.
- Lũy kế: `Monthly(t) = YTD(t) − YTD(t−1)` khi cùng năm, đơn vị, phạm vi, định nghĩa khách hàng, hai kỳ liên tiếp, không có điều chỉnh chưa đối chiếu → `DERIVED`/`DERIVED_FROM_YTD`. Thiếu YTD liền trước thì để trống, không chia phần chênh cho các tháng thiếu.
- Quý = tổng 3 tháng cùng phạm vi; thiếu một tháng thì lấy số quý công bố trực tiếp, không có thì để trống.
- `yoy = V(t)/V(t−12)−1` (quý: t−4); `mom`, `qoq` tương tự; `rolling_3m_yoy` = tổng 3 tháng gần nhất / tổng 3 tháng cùng kỳ năm trước − 1; `rolling_12m_gwh` = tổng 12 tháng gần nhất. Thiếu một kỳ thành phần thì null. `consumption_gwh_per_day = gwh / số ngày của tháng`.
- `share_pct` = nhóm / TOTAL cùng phạm vi cùng kỳ (chỉ khi có TOTAL tương thích). `absolute_contribution_gwh = V(i,t) − V(i,t−12)`; `contribution_pp = absolute_contribution / TOTAL(t−12) × 100`. Tổng đóng góp 5 nhóm phải bằng tăng trưởng TOTAL (sai số làm tròn ghi vào `calculation_method`/cờ kiểm tra); chỉ công bố breakdown đóng góp khi đủ 5 nhóm và mẫu số tương thích.
- `TRACKED_SUM`/`VN` tổng hợp từ các tổng công ty chỉ khi đủ tất cả đơn vị cần thiết, không chồng lấn, cùng kỳ, cùng phương pháp phân loại, và xác định được phần điện thương phẩm nằm ngoài phạm vi (nếu có). Không đủ thì không tổng hợp.
- Mọi series chỉ trả `null` khi thiếu. Không bao giờ 0 thay cho thiếu.

## 6. timeseries.json (electricity_consumption_timeseries)

Mảng điểm: `{period, frequency, geography_id, geography_scope_version, customer_segment_id, consumption_gwh, consumption_gwh_per_day, yoy_pct, mom_pct, qoq_pct, rolling_3m_yoy_pct, rolling_12m_gwh, share_pct, yoy_ytd_pct, share_ytd_pct, absolute_contribution_gwh, contribution_pp, calculation_method, data_status, completeness_status, source_record_ids, updated_at}`. `period` = `YYYY-MM` (tháng) hoặc `YYYY-Qn` (quý) hoặc `YYYY` (năm). `yoy_ytd_pct`/`share_ytd_pct` = YoY và tỷ trọng LŨY KẾ từ đầu năm do nguồn CÔNG BỐ (không tự tính, không trộn vào `yoy_pct`/`share_pct` của kỳ đơn), đặt ở kỳ kết thúc lũy kế (lũy kế 9 tháng → `2026-09`, tần suất M); nhiều phiên bản lấy bản `publication_date` mới nhất. Điểm chỉ có hai trường này (không GWh, không YoY kỳ đơn) có `completeness_status = PUBLISHED_GROWTH_ONLY`. `completeness_status`: `COMPLETE` · `PARTIAL` · `PUBLISHED_GROWTH_ONLY` (chỉ có YoY công bố).

## 7. coverage.json (electricity_consumption_coverage)

Mảng `{geography_id, customer_segment_id, frequency, first_available_period, latest_available_period, expected_period_count, available_period_count, missing_period_count, coverage_pct, latest_publication_date, primary_source}`. Chỉ phục vụ backend/kiểm tra/tooltip trạng thái nguồn, KHÔNG hiển thị thành bảng trên dashboard.

## 8. Bản nhúng cho web — `window.ELEC_CONSUMPTION` (data/electricity-consumption.js)

```
{ schema: 1, built_at, unit: "GWh",
  segments: [{id, name_vi, color}],                      // 5 nhóm + TOTAL, màu cố định
  geographies: [{id, name_vi, type, scope_version, effective_from, effective_to, available: true|false, note}],
  sources: { "<source_id>": {org, doc, url, page, published_at} },     // tra nguồn cho tooltip
  series: [ { geo: "EVNNPC", seg: "INDUSTRY_CONSTRUCTION", freq: "M"|"Q"|"A", scope: "<scope_version>",
              points: [ {p: "2026-10", gwh, gpd, yoy, mom, qoq, r3, r12, sh, yy, shy, ac, cpp, st: "A|P|E|D", cs: "C|P|G", src: ["<source_id>", ...]} ] } ],
  iip: [ {seg: "IIP_TOTAL"|"IIP_MANUFACTURING", freq: "M"|"Q", points: [{p, yoy, st, src}]} ],
  coverage: [ {geo, seg, freq, first, last, expected, available, missing, pct, latest_pub, primary_source} ] }
```
`yy` = yoy_ytd_pct, `shy` = share_ytd_pct (số lũy kế công bố; giao diện chỉ vẽ khi thiếu GWh theo nhóm, không suy sản lượng). Điểm thiếu thì không có trong `points` (hoặc giá trị null); giao diện không bao giờ vẽ 0 cho thiếu. `geographies[].available=false` → giao diện hiện trạng thái "thiếu dữ liệu", không thay bằng khu vực khác. Dữ liệu thật chưa có thì `series: []`.
