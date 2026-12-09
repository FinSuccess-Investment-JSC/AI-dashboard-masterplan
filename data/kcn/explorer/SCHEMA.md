# KCN Company Explorer — cơ sở dữ liệu (Bat-dong-san-KCN › Bức tranh ngành › Doanh nghiệp & Quỹ đất)

Nguồn nhập tay/bán tự động cho tab `?kcn=landbank#mt2`. Mỗi bảng là một file JSON `{"table": "<tên>", "rows": [...]}`.
`python scripts/build_kcn_explorer.py` kiểm toàn bộ điều kiện QA rồi ghi `data/kcn-explorer.js` (`window.KCN_EXPLORER`).
Hỏng một kiểm tra chặn (`error`) thì không ghi. UI không chứa số liệu cứng: mọi số đọc từ file build.

## Quy ước chung (mọi bảng có số)

| Trường | Ý nghĩa |
|---|---|
| `period` | Kỳ số liệu: `2026Q3`, `2026-06-30`, `FY2025`, `9M2026`, `H1/2026` |
| `published` | Ngày công bố tài liệu `YYYY-MM-DD` (null nếu không rõ) |
| `source_id` | Khóa sang `data_sources` (bắt buộc với mọi số) |
| `data_type` | `actual` (doanh nghiệp/cơ quan công bố) · `calculated` (tính từ số actual, ghi công thức ở `note`) · `estimate` (bên thứ ba ước) · `forecast` (kế hoạch/dự phóng) |
| `definition` | Định nghĩa chỉ tiêu theo nguồn, ví dụ "Diện tích đất công nghiệp cho thuê (thương phẩm)" |
| `quote` | Đoạn trích nguyên văn chứa số (nên có; bắt buộc với `actual` lấy từ PDF/web) |
| `page` | Trang trong tài liệu |

Thiếu số → `null` (UI hiện "—"). Không dùng 0 cho số không tìm được. Không nội suy, không chia dự phóng năm cho quý.

## 1. companies.json
`ticker, name, exchange, group (north|south|rubber|diversified|holding), parent_ticker (công ty mẹ niêm yết hoặc null), report (consolidated|separate), custom_metrics: [id…], note`

## 2. projects.json — một dòng = một dự án KCN/CCN (giai đoạn được tách nếu có quyết định riêng)
`project_id` (slug duy nhất, ví dụ `kbc-trang-due-3`… dùng park_id có sẵn ở data/kcn/parks.json nếu trùng),
`name, type (KCN|CCN|KCN-DT|KKT|nha-xuong), province (34 tỉnh sau sáp nhập), province_old (tỉnh trước 01/07/2025), district_old, region (N|C|S),
category (existing|approved_dev|proposed|jv)` — existing: đang khai thác; approved_dev: đã có chủ trương/QĐ đầu tư, đang GPMB/hạ tầng; proposed: đề xuất/nghiên cứu, chưa có chủ trương; jv: chủ đầu tư là liên doanh/liên kết (không phải công ty con),
`status (full|leasing|construction|legal_pending|proposed)` — dùng tô màu marker,
`lat, lon, coord_status (verified|unverified|missing), coord_source (URL OSM/Wikidata/trang chủ đầu tư có bản đồ), coord_note`.
Chỉ đặt `verified` khi tọa độ lấy từ đối tượng OSM (way/relation landuse=industrial có tên khớp) hoặc Wikidata/trang chủ đầu tư. Không lấy tâm tỉnh/huyện. Không có → `lat/lon null, coord_status missing`.
`operation_term_to` (năm hết hạn hoạt động, ví dụ 2058), `operation_term_note`, `polygon: null` (chỉ điền khi có ranh giới OSM thật).

## 3. project_ownership.json
`project_id, ticker, entity (pháp nhân chủ đầu tư), relation (direct|subsidiary|jv|associate|manage|rubber_land_contributor), interest_pct (tỷ lệ lợi ích hiệu quả của ticker, 0–100, null nếu chưa rõ), consolidated (true nếu hợp nhất vào BCTC ticker), period, source_id`.
Một dự án có thể thuộc nhiều ticker (công ty mẹ – con – liên kết). Không cộng chéo: tổng của một ticker chỉ cộng các dự án `relation in (direct, subsidiary)`; `jv/associate` hiển thị riêng.

## 4. project_landbank_snapshots.json
`project_id, period, published, gross_ha (tổng quy hoạch), commercial_ha (đất công nghiệp thương phẩm cho thuê), leased_ha (đã cho thuê/đã ký), remaining_ha (còn lại có thể cho thuê), occupancy (0–1, công bố), clean_land_ha (đất sạch sẵn sàng bàn giao), backlog_ha (đã ký chưa bàn giao), rent_usd_m2_term (giá chào thuê USD/m²/thời hạn còn lại), rent_note, lease_basis (signed|mou|handed_over|recognised|unclear), data_type, definition, source_id, quote, page, note`.
QA: commercial ≈ leased + remaining (sai số ≤ 2%) khi ba số cùng kỳ, cùng nguồn; occupancy so với leased/commercial; lấp đầy tính trên thương phẩm.
Đất cao su chưa có quyết định chuyển đổi KHÔNG ghi vào commercial_ha (để ở dự án `proposed` với `gross_ha`).

## 5. project_legal_milestones.json
`project_id, milestone (master_plan|policy_approval|investment_cert|land_allocation|site_clearance|infrastructure|leasing_start|expected_operation), date (YYYY hoặc YYYY-MM-DD), status (done|in_progress|planned), pct (tiến độ GPMB/hạ tầng % nếu công bố), doc_no (số quyết định), expected_year (năm khai thác dự kiến cho pipeline), source_id, quote, note`

## 6. project_operating_metrics.json — theo quý, cấp dự án hoặc công ty (`project_id` null = toàn công ty)
`ticker, project_id, period (YYYYQn hoặc 9M2026, FY2025…), metric (new_lease_ha|handover_ha|backlog_ha|rent_usd_m2|kcn_cash_collected_bn|occupancy|remaining_ha), value, unit, basis (signed|mou|handed_over|recognised), data_type, source_id, quote, note`

## 7. company_financials.json — sinh tự động bởi `scripts/fetch_kcn_explorer_fin.py` (VNDirect finfo), không nhập tay
## 8. company_segment_financials.json
`ticker, period, basis (Q|9M|H1|FY), segment (land|factory|util|re|construction|energy|materials|rubber|compensation|other), revenue_bn, gross_profit_bn, data_type, source_id, page, note`
## 9. company_market_metrics.json — sinh tự động (P/E, P/B ngày, vốn hóa, cổ tức tiền mặt)
`ticker, ex_date, pay_date, cash_dps_vnd, year, source_id` cho cổ tức; P/E, P/B lấy từ `data/valuation-daily/kcn.json`.
## 10. data_sources.json
`source_id, title, publisher, doc_type (BCTN|BCTC|IR|CBTT|gov|osm|news|broker), url, published, accessed`
