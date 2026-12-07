# Pipeline electricity_consumption (Nhu cầu sử dụng điện)

Hợp đồng dữ liệu: [SCHEMA.md](SCHEMA.md). Mã: `scripts/electricity_consumption/`. Test: `python -m pytest tests/test_electricity_consumption.py`.
Giao diện chỉ đọc `data/electricity-consumption.js`; mọi phép tính nằm ở pipeline.

## Chạy

```
python scripts/electricity_consumption/build.py                    # cập nhật nguồn (adapter) + dựng lại tất cả
python scripts/electricity_consumption/build.py --offline          # chỉ dựng lại từ raw/*.json
python scripts/electricity_consumption/build.py --sources evn_news --max-docs 20 --recheck
python scripts/electricity_consumption/build.py --data-dir <thư mục> --offline   # thử nghiệm ở nơi khác
```

Mã thoát: `0` ok · `2` lỗi mạng ở bước cập nhật (vẫn dựng lại từ raw hiện có, dữ liệu cũ giữ nguyên) · `3` số bản ghi nạp giảm so với `state.json` (không ghi; `--force` để ép) · `4` bảng đầu ra không qua kiểm schema (không ghi). Chỉ dùng thư viện chuẩn Python 3.9+ (PyMuPDF chỉ khi adapter cần đọc PDF).

CI: dòng `python scripts/electricity_consumption/build.py || true` trong `scripts/ci_public_feeds.sh` (chạy hằng ngày, hai slot sáng/chiều; các lượt không có bài mới không đổi file nào); `scripts/ci_stage_data.sh` stage `data/electricity-consumption.js` và `data/electricity-consumption/`; mục `power.electricity-consumption` trong `updates/registry.json` (tier A, daily 07:00).

## Luồng

| Bước | Module | Làm gì |
|---|---|---|
| discover | `update.py`, `sources/*` | tải trang chỉ mục của từng adapter, lọc bài ứng viên chưa xử lý (theo `documents/index.json`) |
| ingest | `update.py`, `fetch.py` | tải bài/PDF (giãn cách 1,1 s, thử lại), lưu hash + metadata + bản trích text vào `documents/` |
| extract | `sources/<nguồn>.py` | trích bản ghi thô; kỳ lấy theo NỘI DUNG; không rõ kỳ/phạm vi/nhóm → `pending_review.json`, không nạp; ghi `raw/auto_<key>.json` |
| normalize + validate | `units.py`, `validate.py`, `ingest.py` | đọc mọi `raw/*.json` (bỏ file trống/hỏng), chuẩn hóa đơn vị về GWh/%, loại bản ghi sai |
| upsert | `upsert.py` | bỏ trùng thuần túy, gom phiên bản theo khóa kỳ, ghi lịch sử `revisions.json` |
| derive | `derive.py` | nền tháng/quý/năm, lũy kế, quý, YoY/MoM/QoQ, rolling, share, đóng góp, TRACKED_SUM |
| bundle | `coverage.py`, `bundle.py`, `build.py` | `coverage.json`, `timeseries.json`, `electricity-consumption.js`, `QC.md`, `qc.json` |

`geography.json` được đọc lại mỗi lần chạy. File đầu ra chỉ được ghi khi nội dung đổi (không kể `built_at`/`updated_at`), nên lượt chạy trống không tạo diff. `updated_at` của điểm = `retrieved_at` lớn nhất của bản ghi nguồn (tất định).

## Bản ghi bị loại khỏi production (ghi vào QC.md mục "Bản ghi bị loại")

Thiếu `source_url` hợp lệ hoặc `source_quote` · đơn vị lạ (chấp nhận: GWh, triệu kWh, tỷ kWh, TWh, MWh, kWh; `%` cho SHARE/YOY) · thiếu `original_value` · kỳ không khớp tần suất (`period_start/end`) · `customer_segment_id` ngoài mã chuẩn và không có nhãn gốc · `data_status` không thuộc ACTUAL/PRELIMINARY/ESTIMATED_BY_SOURCE (DERIVED chỉ do pipeline) · sản lượng âm hoặc vượt ngưỡng hợp lý của kỳ (tháng > 60.000 GWh: nghi sai đơn vị) · tỷ trọng ngoài [0,100] · YoY ngoài [-100, 1000]% · IIP không phải YOY_GROWTH/VN. `normalized_value` luôn được tính lại từ `original_value` + `original_unit` (lệch giá trị khai báo thì cảnh báo). Bản ghi nhóm khách hàng chưa map (`customer_segment_id = null`) vẫn hợp lệ nhưng không vào chuỗi (ghi QC).

`uid` nội bộ = `id` (SINGLE_PERIOD) hoặc `id@period_end` (YTD; vì mọi tháng lũy kế cùng `period_start` 1/1 nên `id` theo SCHEMA không phân biệt được các tháng lũy kế cùng ngày đăng). `source_record_ids` và `revisions.json` dùng `uid`.

## Quy tắc tính (SCHEMA mục 5, cách pipeline hiểu)

- Mỗi chuỗi là một khóa `(geography_id, segment, geography_scope_version)`. **Không bao giờ nối giữa các scope_version**: YoY/MoM/rolling/đóng góp chỉ tìm kỳ trước trong cùng chuỗi, nên qua mốc đổi phạm vi các chỉ số này là `null` cho đến khi có đủ kỳ trong scope mới. Bản ghi không khai `geography_scope_version` thì tra `geography.json` theo `period_end`; không tra được → `UNSPECIFIED` (chuỗi riêng, có cảnh báo).
- Sản lượng tuyệt đối công bố trực tiếp được ưu tiên. YTD → đơn kỳ: `Monthly(t) = YTD(t) − YTD(t−1)` (quý tương tự với lũy kế theo quý) khi cùng năm, hai kỳ liền nhau, cùng nhãn nhóm gốc, không có nhiều phiên bản khác số (điều chỉnh chưa đối chiếu) và hiệu không âm; tháng 1 (hoặc quý 1) = chính YTD. Thiếu YTD liền trước → để trống. Kết quả `DERIVED` / `DERIVED_FROM_YTD`. Khi có cả số trực tiếp lẫn số suy từ lũy kế mà lệch quá sai số thì giữ số trực tiếp và ghi QC `derive_conflict`.
- Quý = tổng 3 tháng cùng chuỗi khi đủ (`SUM_OF_MONTHS`, ghi QC nếu lệch số quý công bố); thiếu một tháng thì dùng số quý công bố trực tiếp; không có thì không có điểm quý. Năm = tổng 12 tháng khi đủ, nếu không dùng số năm công bố.
- `yoy = V(t)/V(t−12 tháng | t−4 quý | t−1 năm) − 1`; `mom` chỉ cho tháng, `qoq` chỉ cho quý; `rolling_3m_yoy` và `rolling_12m_gwh` chỉ cho tháng, cần đủ mọi tháng thành phần. `gwh/ngày` = GWh / số ngày của kỳ. YoY công bố (YOY_GROWTH, SINGLE_PERIOD) chỉ dùng khi không tự tính được (đánh dấu `YOY=PUBLISHED`; kỳ chỉ có YoY → `PUBLISHED_GROWTH_ONLY`, `consumption_gwh = null`); nếu cả hai có và lệch > 0,3 điểm % thì ghi QC `yoy_published_vs_computed`. YoY/tỷ trọng lũy kế (YTD) không dùng cho chuỗi (đếm ở `ytd_growth_records_unused`).
- `share_pct = nhóm / TOTAL` cùng chuỗi cùng kỳ (chỉ khi có TOTAL); share công bố chỉ dùng khi không tự tính được (`SHARE=PUBLISHED`), không bao giờ suy ngược sản lượng.
- Đóng góp: `absolute_contribution_gwh = V(i,t) − V(i,t−1 năm)`, `contribution_pp = ac / TOTAL(t−1 năm) × 100`. Chỉ công bố khi đủ 5 nhóm ở cả hai kỳ và có TOTAL hai kỳ; tổng đóng góp phải bằng ΔTOTAL trong sai số làm tròn `max(1 GWh, 0,05% TOTAL kỳ gốc)`: trong sai số thì ghi `CONTRIB_ROUNDING_DIFF=±x GWh` vào `calculation_method`; vượt thì KHÔNG công bố breakdown và ghi QC lỗi `contribution`. TOTAL tự có `ac` = ΔTOTAL và `cpp` = tăng trưởng.
- `TRACKED_SUM` (geography ảo, `type = AGGREGATE`): tổng EVNNPC + EVNSPC + EVNCPC + EVNHCMC + EVNHANOI theo từng nhóm/kỳ, chỉ khi đủ cả 5 đơn vị cùng kỳ, mỗi đơn vị chỉ có một scope cho kỳ đó, không đơn vị nào là tổ tiên của đơn vị khác trong `geography.json`; nhãn phân loại gốc khác nhau giữa đơn vị thì đánh dấu `CLASSIFICATION_LABELS_DIFFER`. **Không tổng hợp VN hay EVN từ các tổng công ty** (chưa có nguồn để xác định phần điện thương phẩm nằm ngoài năm đơn vị). `TRACKED_SUM` không thay EVN/VN.
- `completeness_status`: `COMPLETE` = có GWh và YoY; `PARTIAL` = có GWh nhưng chưa tính được YoY (hoặc chỉ có tỷ trọng); `PUBLISHED_GROWTH_ONLY` = chỉ có YoY công bố.
- `data_status` của điểm: trực tiếp = trạng thái của bản ghi nguồn; suy ra (lũy kế, tổng) = `DERIVED`, với cờ `INPUT_PRELIMINARY`/`INPUT_ESTIMATED_BY_SOURCE` trong `calculation_method` khi đầu vào chưa chốt.

## Revision

Khóa kỳ = `geography|segment|scope|frequency|kỳ|period_type|metric` (không gồm ngày đăng). Nhiều bản ghi cùng khóa → phiên bản; bản dùng cho chuỗi là bản có `publication_date` mới nhất (rồi `revision_id`, `retrieved_at`). `revisions.json` giữ MỌI phiên bản đã từng thấy, kể cả số cũ biến mất khỏi raw (`in_raw: false`); số mới khác số cũ ghi QC `revision` (cảnh báo nếu lệch > 2%). Cùng `id` khác số ở hai nguồn là lỗi QC `duplicate_source` (giữ cả hai trong revisions, dùng bản có `retrieved_at` mới hơn). Bản ghi giống hệt từ nhiều file được gộp một (info).

## Đầu ra

- `timeseries.json`: mỗi điểm một dòng, đúng 20 khóa SCHEMA mục 6. `coverage.json`: SCHEMA mục 7, thêm các dòng IIP (geography VN, segment IIP_*). `revisions.json`, `state.json` (số bản ghi nạp lần trước, để chặn tụt).
- `QC.md` (đọc) / `qc.json` (đầy đủ) sinh tự động: tổng quan, theo file thô, bản ghi bị loại, tổng nhóm so với TOTAL (cảnh báo khi lệch > 0,5%), tỷ trọng > 100%, YoY công bố so với tự tính, trùng nguồn, đổi phạm vi, revision, lũy kế bị bỏ, đóng góp không khớp, TRACKED_SUM thiếu đơn vị nào, bản ghi chưa map nhóm, số tháng có sản lượng theo đơn vị × năm.
- `electricity-consumption.js` (`window.ELEC_CONSUMPTION`): đúng SCHEMA mục 8. `series[].points[]` luôn đủ các khóa (`null` khi thiếu, không bao giờ 0). `geographies[]` gồm mọi dòng của `geography.json` (mỗi dòng một `scope_version`), đơn vị xuất hiện trong dữ liệu nhưng chưa có trong `geography.json` (vd `PC_*`), và `TRACKED_SUM`; `available` = có ít nhất một điểm GWh/YoY ở đúng `(geo, scope)`. `sources` tra theo hash `s<sha1[:8]>` của `url|tài liệu|trang`. Chưa có dữ liệu thật → `series: []`. `iip` lấy từ bản ghi IIP_* SINGLE_PERIOD (tháng/quý); không dùng để suy sản lượng điện.

## geography.json

Mảng `{geography_id, parent_geography_id, geography_name, geography_type, effective_from, effective_to, scope_version, predecessor_id, source_url, note}`; mỗi (đơn vị, scope_version) một dòng, `effective_*` là khoảng hiệu lực (null = không giới hạn). Hiện mới có dòng nền `BASELINE` cho VN, EVN và 5 tổng công ty, ghi chú "chờ kiểm kê": thay đổi địa bàn sau sáp nhập hành chính 2025 chỉ được thêm khi có nguồn (đọc `research/*.md`). Khi thêm mốc: đóng dòng cũ bằng `effective_to`, thêm dòng mới `effective_from`, đặt `predecessor_id`, `source_url`; bản ghi raw cần ghi đúng `geography_scope_version` hoặc để null để pipeline tra theo kỳ.

## Thêm nguồn mới (adapter)

1. Tạo `scripts/electricity_consumption/sources/<tên>.py` với lớp kế thừa `SourceAdapter` (`sources/base.py`): `index_pages` (trang chỉ mục), `list_articles(html, page)` (liệt kê bài), `is_candidate(ref)` (lọc theo tiêu đề), `parse_document(...)` (lấy tiêu đề, ngày đăng, text; PDF thì đọc bằng pymupdf), `is_relevant(doc)`, `extract(doc)` (trả `records` thô theo SCHEMA mục 3 + `pending` cho trường hợp chưa chắc).
2. Khai báo trong `sources/__init__.py` (`ADAPTERS`).
3. Quy tắc: chỉ tải trang công bố/PDF, không tự giả API; kỳ lấy theo nội dung; không rõ kỳ/phạm vi/nhóm → `pending`; luôn có `source_url` + `source_quote`.

Adapter hiện có: `evn_news` (evn.com.vn, 3 chuyên mục: Thông cáo báo chí, Kinh doanh – Dịch vụ, Sản xuất – Truyền tải). Chỉ trích câu có "điện thương phẩm" kèm số + kWh; bỏ câu kế hoạch/dự báo, giá thành đ/kWh, nhóm khách hàng (cần review phân loại) và câu không rõ kỳ/phạm vi. Bài "Tình hình hoạt động tháng X" của EVN nói sản lượng sản xuất–nhập khẩu (không phải thương phẩm) nên được đánh dấu `irrelevant`. Kết quả ghi `raw/auto_evn_news.json`; tài liệu gốc ở `documents/` (index.json: url, sha256, bytes, ngày tải, ngày đăng, trạng thái; `text/<sha16>.txt`; `pdf/<sha16>.pdf` chỉ khi < 3 MB); hàng chờ ở `pending_review.json`. Bài đã xử lý không tải lại (trừ `--recheck`).

## Giới hạn đã biết

- Chỉ có nguồn nào do agent nghiên cứu hoặc adapter ghi vào `raw/` mới có số; pipeline không tự điền, không nội suy.
- `geography.json` chưa có mốc đổi địa bàn nên chưa có chuỗi nào bị cắt theo scope (trừ khi raw khai scope khác).
- VN và EVN không được tổng hợp từ đơn vị con; chỉ `TRACKED_SUM`.
- YoY/tỷ trọng lũy kế (YTD) công bố chưa dùng trong chuỗi.
