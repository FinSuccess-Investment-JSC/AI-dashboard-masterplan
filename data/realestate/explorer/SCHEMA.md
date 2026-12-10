# RE Company Explorer — hợp đồng dữ liệu (Bat-dong-san › Doanh nghiệp & Quỹ đất)

Đặc tả sản phẩm: `Bat-dong-san/RE_COMPANY_EXPLORER_SPEC.md` (mục VIII). Mỗi bảng là một file `data/realestate/explorer/<bảng>.json` dạng `{"table": "<bảng>", "rows": [...]}`.
`python scripts/build_re_explorer.py [--merge-staging] [--check]` kiểm QA rồi ghi `data/re-explorer.js` và `data/re-explorer-qa.json`. Có `error` thì không ghi `re-explorer.js`.
UI không chứa số cứng: mọi số đọc từ `window.RE_EXPLORER`.

## Global trình duyệt

```
window.RE_EXPLORER = {
  schema: "re-explorer/1", built: "<ISO UTC>",
  tables: { companies:[...], projects:[...], project_ownership:[...], project_inventory_snapshots:[...],
            project_legal_milestones:[...], project_sales_metrics:[...], company_financials:[...],
            company_segment_financials:[...], company_debt_schedule:[...], company_market_metrics:[...], data_sources:[...], company_custom_metrics:[...], project_products:[...] },
  qa:   { errors:<n>, warnings:<n>, items:[{level, code, msg, ...}] },
  meta: { universe:[ticker…], tickers_with_projects:[…], counts:{<bảng>:<n>}, project_count_top:<n>, period_max_actual:"2026-Q3", map_source:"…", map_reviewed_on:"…" }
}
```
Bảng thiếu/rỗng vẫn có mặt (mảng rỗng). UI không tự suy ra thứ không có trong bảng. Cả 13 bảng là phẳng (không lồng); UI tự nối theo `project_id`/`ticker`.

## Quy ước chung

| Trường | Ý nghĩa |
|---|---|
| `period` | Kỳ số liệu: `YYYY-Qn` (quý, ví dụ `2026-Q3`) hoặc `YYYY` (cả năm). Builder tự chuẩn hóa `2026Q3` -> `2026-Q3` khi đọc. Lũy kế 9M/H1 ghi `period` = quý cuối (`2026-Q3`) và `basis` = `9M`/`H1`. Không dùng định dạng khác |
| `published` | Ngày công bố tài liệu `YYYY-MM-DD` (null nếu chưa rõ). QA: `published` >= ngày cuối của `period` (chỉ với `actual`/`calculated`; riêng `company_debt_schedule` chỉ cảnh báo vì là ảnh chụp ngày CBTT) |
| `source_id` | Khóa sang `data_sources`, bắt buộc với mọi số |
| `data_type` | `actual` / `calculated` (ghi công thức ở `note`) / `estimate` (bên thứ ba: GDV, RNAV…) / `forecast` (kế hoạch). Số thực tế `actual` kỳ không vượt `2026-Q3` |
| `definition` | Định nghĩa chỉ tiêu theo nguồn |
| `quote`, `page` | Trích nguyên văn và trang. `actual` lấy từ PDF/web nên có `quote` (thiếu chỉ cảnh báo) |

Thiếu số thì `null`, không ghi 0. Không nội suy, không chia kế hoạch năm cho quý. GDV, RNAV, pipeline luôn `estimate`/`forecast`, không cộng vào số thực tế.

## 1. companies — khóa `ticker`
Seed gồm 21 mã lõi + 11 mã bổ sung (universe, `in_universe=true`) + các mã khác có mặt trong bản đồ (VIC, BCM…; `in_universe=false`). Tên chỉ điền khi chắc chắn, còn lại `null`. `exchange` chỉ lấy từ `data/realestate/map/listing.json` (mã ngoài danh sách = null).
`ticker, name, exchange (HOSE|HNX|UPCOM|null), group (mega|south|north|province|brokerage|leasing|other), parent_ticker (hoặc null), report (consolidated|separate), custom_metrics [id…], in_map (true nếu có hồ sơ dự án trên bản đồ), scope, note`

## 2. projects — khóa `project_id` (= `id` của bản đồ, duy nhất)
`project_id, name, ticker (mã chính theo bản đồ), parent_id (dự án gốc nếu là phân khu/giai đoạn, ngược lại null), top_id (dự án gốc: đi theo parent_id; đơn vị ĐẾM), is_subproject (bool),
segment (apartment|lowrise|township|resort|social_housing|mixed|unknown), segment_raw, province (tên 34 tỉnh hiện hành hoặc null), province_old (null nếu chưa có nguồn), district_old (null), locality (địa danh theo nguồn), region (N|C|S|null),
category (operating|legal_ready|legal_pending|proposed|jv — 5 nhóm mục III; seed chỉ gán khi có căn cứ, còn lại null), status (selling|construction|legal_pending|proposed|historical|record_only), status_raw (nhãn gốc của nguồn),
land_ha, area_scope, units_total, nsa_m2, gfa_m2, lat, lon, coord_status (verified|unverified|missing), coord_source, coord_note, location_precision (province_only|unverified|…), handover_expected_year, as_of, source_ids [id…], note`
Đếm dự án: theo `top_id` (số dòng có `is_subproject=false`); phân khu không tăng bộ đếm. Tọa độ `verified` chỉ khi có `coord_source` kiểm chứng được (OSM, bản đồ quy hoạch, trang dự án có tọa độ, ĐTM). `location_precision = province_only` thì `lat/lon = null` và `coord_status = unverified` (chưa xác minh; không pin tâm tỉnh); `missing` = không có cả tỉnh. **GDV (thêm 10/12/2026):** `gdv_bn` (tổng giá trị phát triển ước tính, tỷ đồng, hoặc null), `gdv_data_type` (bắt buộc `estimate` hoặc `forecast` khi có `gdv_bn`), `gdv_source_id` (bắt buộc, khóa sang `data_sources`), `gdv_as_of` (ngày/kỳ của ước tính). Cột luôn có mặt trong `projects` (builder điền null nếu thiếu). GDV không bao giờ là `actual`, không cộng vào số thực tế (đã bán, doanh thu); UI cộng riêng và gắn nhãn estimate. Chưa có dòng nào có GDV (repo chưa có nguồn GDV theo dự án).
Cột thêm từ seed: `area_source_id`, `display_group` (housing|hospitality_mixed|historical|review của bản đồ), `coord_note`.

## 3. project_ownership
`project_id, ticker, entity (pháp nhân), relation (direct|subsidiary|jv|associate|bcc|registered_developer), interest_pct (0-100 hoặc null), consolidated (bool|null), period, effective_from, effective_to, role_raw, source_id, note`
Tổng của một ticker chỉ cộng `relation` in (direct, subsidiary). jv/associate/bcc hiển thị riêng. `registered_developer` (VIC đứng tên, VHM hưởng lợi ích kinh tế) ghi một dòng cho VHM với `entity` = pháp nhân đứng tên và `interest_pct`; UI cộng theo `interest_pct` cùng nhóm direct/subsidiary nhưng gắn nhãn riêng. `relation = null` = chưa xác định (seed từ vai trò mơ hồ của bản đồ): không cộng vào tổng, QA cảnh báo `W_REL_UNKNOWN`. Dòng có `effective_to` đã hết hiệu lực: không cộng. Dự án chỉ đếm một lần ở cấp `projects`, không đếm lại theo từng dòng sở hữu.

## 4. project_inventory_snapshots — theo dự án, theo kỳ
`project_id, period, published, units_launched, units_sold, units_remaining (đã mở bán chưa bán), units_unlaunched, nsa_sold_m2, sold_value_bn, asp_mn_m2, unbilled_bn, handed_over_units, sale_basis (deposit|spa|handed_over|recognised), data_type, definition, source_id, quote, page, note`
QA: absorption = units_sold / units_launched (không chia tổng quy hoạch); `units_total ≈ sold + launched_unsold + unlaunched` sai số ≤ 2% (chỉ kiểm khi cùng kỳ/nguồn/định nghĩa); `units_sold` <= `units_launched`.

## 5. project_legal_milestones
`project_id, ticker (tùy chọn), milestone (investment_policy|master_plan_1_2000|master_plan_1_500|land_allocation|land_levy|construction_permit|groundbreaking|eligible_to_sell|handover|title_deed), date (YYYY | YYYY-MM | YYYY-MM-DD hoặc null), status (done|in_progress|planned|blocked), doc_no, expected_year, published, source_id, quote, note`

## 6. project_sales_metrics — theo quý, cấp dự án (`project_id` có) hoặc công ty (`project_id` null)
`ticker, project_id, period, basis (Q|9M|H1|FY), metric (launch_units|presales_bn|presales_units|handover_units|handover_bn|unbilled_bn|asp_mn_m2|absorption|cash_collected_bn|land_levy_paid_bn), value, unit (căn|tỷ đồng|triệu đồng/m²|tỷ lệ 0-1), sale_basis (deposit|spa|handed_over|recognised|null), data_type, definition, published, source_id, quote, note`
`forecast` không gắn kỳ quý (chỉ `YYYY`). Giao dịch lẻ (bulk sale) ghi `note` "một giao dịch, không phải tổng kỳ".

## 7. company_financials — sinh tự động (scripts/build_re_financials.py hoặc fetch riêng), không nhập tay
`ticker, period, basis (Q|YTD|FY), revenue_bn, gross_profit_bn, npat_parent_bn, total_assets_bn, equity_bn, cash_bn, debt_bank_bn, debt_bond_bn, net_debt_bn, buyer_prepay_bn, inventory_bn, inv_wip_bn, inv_finished_bn, inv_land_bn, unearned_rev_bn, cfo_bn, cfi_bn, capex_bn, capitalized_interest_bn, roe, roa, published, data_type, source_id` (tỷ đồng; roe/roa tỷ lệ 0-1). Cột phụ được chấp nhận: `st_invest_bn, debt_total_bn, fcf_bn, net_debt_equity`. `capex_bn`, `fcf_bn`, `revenue_bn` được âm (doanh thu quý âm chỉ cảnh báo `W_NEG_REV`). File có thể bọc thêm `sources: [...]` ở cấp bảng: builder gộp vào `data_sources` nếu chưa có `source_id` đó.

## 8. company_segment_financials
`ticker, period, basis (Q|9M|H1|FY), segment (property_sale|bulk_sale|leasing|service|construction|brokerage|other), revenue_bn, gross_profit_bn, data_type, published, source_id, page, note`

## 9. company_debt_schedule
`ticker, instrument (bank|bond), code (mã trái phiếu hoặc null), issue_date, maturity_date (YYYY-MM-DD), outstanding_bn, restructured (bool|null), period (kỳ BCTC/CBTT), published, data_type, source_id, note`

## 10. company_market_metrics — sinh tự động (P/E, P/B, vốn hóa, cổ tức); P/RNAV nhập tay
`ticker, as_of (YYYY-MM-DD), market_cap_bn, pe_ttm, pb, p_rnav (chỉ khi có nguồn CTCK, data_type = estimate), cash_dps_vnd, ex_date, pay_date, dividend_year, data_type, published, source_id, definition`
Hạn: `as_of` không sau ngày dựng. Dòng chỉ có cổ tức (có `ex_date` hoặc `cash_dps_vnd`) được phép `as_of = null`.

## 11. data_sources — khóa `source_id`
`source_id, title, publisher, doc_type (BCTN|BCTC|IR|CBTT|gov|news|broker|company_web), tier (primary|secondary|null), url, published (YYYY-MM-DD, YYYY-MM, YYYY hoặc null), accessed, note`
URL bắt buộc, không trống, không phải link Widata (mcp.widata.vn / widata.vn); nguồn gốc trích Widata chỉ để ở `via` nội bộ, không để vào `url`.

## 12. company_custom_metrics — chỉ tiêu riêng theo doanh nghiệp (spec mục VII)
`ticker, period, basis (Q|9M|H1|FY), metric_key (khớp companies.custom_metrics, ví dụ unbilled_bookings, brokerage_revenue, handover_by_project, energy_segment), label (nhãn hiển thị; với chỉ tiêu theo dự án ghi tên dự án), value (số hoặc null, không ghi 0), unit, data_type, published, source_id, definition, page, quote, note, project_id (tùy chọn)`
Khóa: `ticker+period+basis+metric_key+label`. Bảng này không nhập số mới: `python scripts/build_re_explorer.py --derive-custom` dựng từ `company_segment_financials` (môi giới, năng lượng, vật liệu, bulk sale, cho thuê), `project_sales_metrics` (unbilled VHM, bàn giao NVL theo dự án, tiền SDĐ KDH) và `company_debt_schedule` (trái phiếu NVL chỉ khi `restructured = true`). Ánh xạ nằm ở `CM_SEG_RULES`/`CM_SALES_RULES` trong builder; thiếu nguồn thì không có dòng, không bịa. Số liên doanh (NLG), quỹ đất theo dự án (KDH, CEO), diện tích/công suất thuê (VRE), số giao dịch môi giới (CRE, DXS), mốc gỡ pháp lý NVL chưa có nguồn nên chưa có dòng (xem GAPS.md). Bảng rỗng vẫn hợp lệ.
QA chặn: thiếu `metric_key/label/unit`, `data_type` thiếu/lạ, `source_id` thiếu/không tồn tại, `period` sai/vượt 2026-Q3 với số thực tế, `published` < cuối kỳ, `value = 0` (phải null). Cảnh báo: ticker chưa có trong companies, estimate/forecast thiếu `definition`, actual thiếu page/quote.

## 13. project_products — cơ cấu sản phẩm theo dự án (thêm 10/12/2026; prompt P12)
`project_id, period, published, product_type (apartment|lowrise|villa|shophouse|land_plot|condotel|social_housing|commercial|other|total), product_label, units_total, units_launched, units_sold, units_remaining, units_unlaunched, sale_basis (deposit|spa|handed_over|recognised|null), nsa_m2, avg_price_mn_m2, definition, data_type, source_id, quote, page, note`
Khóa: `project_id+period+product_type+product_label+source_id`. Mỗi dòng là một loại sản phẩm trong một phạm vi (dự án, phân khu, giai đoạn) ghi ở `product_label`/`definition`; `product_type = total` là dòng tổng do nguồn công bố, không phải tổng builder tính. `units_total` (quy mô) khác `units_sold` (đã bán, có `sale_basis`; `handed_over` = số đã bàn giao lũy kế): không tự suy `units_remaining`; nếu UI muốn hiển thị còn lại thì tự tính và gắn `calculated`. Số không có = null, không ghi 0.
QA chặn: trùng khóa · `project_id` không có trong `projects` · `product_type`/`sale_basis`/`data_type` lạ · thiếu `source_id` hoặc không có trong `data_sources` (URL không Widata) · `published` < cuối `period` với actual/calculated · số âm/không hữu hạn · `0` phải null. Cảnh báo: `units_sold > units_launched` (`W_PRODUCT_SOLD`); tổng các loại (không tính dòng `total`) lệch dòng `total` > 2% khi cùng dự án, kỳ, nguồn (`W_PRODUCT_SUM`); actual thiếu `quote`; estimate/forecast thiếu `definition`.
Cảnh báo đếm trùng khi cộng lên cấp công ty: phân khu con và dòng gốc, dòng NOXH, dự án đã chuyển nhượng/quy mô lịch sử, các dòng khác kỳ/nguồn của cùng dự án; chỉ cộng trong cùng dự án+kỳ+nguồn.

## Staging
`data/realestate/explorer/staging/*.json`: `{ "<bảng>": [rows], ... }` (nhiều bảng một file). `--merge-staging` gộp theo khóa:
companies `ticker`; projects `project_id`; project_ownership `project_id+ticker+entity`; project_inventory_snapshots `project_id+period+source_id+definition`; project_legal_milestones `project_id+milestone+date+doc_no`; project_sales_metrics `ticker+project_id+period+basis+metric`; company_segment_financials `ticker+period+basis+segment`; company_custom_metrics `ticker+period+basis+metric_key+label`; project_products `project_id+period+product_type+product_label+source_id` (file staging dạng `{table, rows, data_sources}`: chỉ nạp dòng có `project_id` thuộc projects và `source_id` hợp lệ, nguồn trùng `source_id` khác nội dung thì giữ bản đầy đủ hơn và cảnh báo; dòng bị loại được in ra); company_debt_schedule `ticker+instrument+code+maturity_date+period`; data_sources `source_id`. Bảng sinh tự động (company_financials, company_market_metrics) do script riêng ghi, không gộp từ staging.

## QA chặn (error)
project_id trùng/thiếu · ownership/snapshot/mốc trỏ tới dự án không có · source_id thiếu/không tồn tại · data_type lạ · period sai định dạng · số `actual` có kỳ > 2026-Q3 · published < cuối kỳ · URL nguồn trống hoặc Widata · hấp thụ/`units_sold > units_launched` · verified thiếu tọa độ/nguồn, hoặc `province_only` có lat/lon · số không phải số hữu hạn hoặc âm (diện tích, căn) · forecast gắn quý · interest_pct ngoài (0,100] · `0` ở trường vốn phải null (units_total/land_ha/gdv_bn/custom value = 0) · `gdv_bn` không có `gdv_data_type` estimate/forecast hoặc `gdv_source_id` hợp lệ · custom metric thiếu metric_key/label/unit.
