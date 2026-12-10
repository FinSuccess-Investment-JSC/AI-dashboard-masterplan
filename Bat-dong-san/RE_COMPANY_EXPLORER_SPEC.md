# Đặc tả: Tab "Doanh nghiệp & Quỹ đất" – Residential Developer Explorer (BĐS dân dụng)

> Dựa trên tab `Bat-dong-san-KCN › ?kcn=landbank` (KCN Company Explorer, live 12/2026), hiệu chỉnh cho nhóm chủ đầu tư nhà ở.
> Đích đến: dashboard `Bat-dong-san/`. Mục tiêu: một mini equity research terminal cho từng chủ đầu tư nhà ở. Người dùng đi liền mạch từ vị trí dự án, quỹ đất và pháp lý, sang doanh số, dòng tiền, nợ vay, rồi định giá, không phải chuyển tab.

---

## 0. Đọc trước khi làm

- **Quy định chung của repo:**
  - `AGENTS.md`, `DASHBOARD_WORKFLOW.md`, `DESIGN_RULES.md`.
  - Theme dùng chung `assets/fin-success-theme.css`.
- **Mẫu cần sao theo (tab KCN):**
  - `Bat-dong-san-KCN/app/kcn-explorer.js` và `.css`.
  - `scripts/build_kcn_explorer.py`.
  - `data/kcn/explorer/SCHEMA.md`.
  - `tests/test_kcn_explorer.py`, `tests/kcn_explorer_ui.py`.
- **Dữ liệu sẵn có của BĐS dân dụng, phải tái sử dụng, không làm lại:**
  - `data/realestate/map/du-lieu-ban-do-bds-dan-dung.json`: 110 hồ sơ dự án, gồm các khối `projects`, `relations`, `observations`, `companies`, `sources`. File này được build bởi `scripts/build_re_map.py` thành `data/re-map.js`. Bản đồ hiện có nằm trong `Bat-dong-san/app/re-map.js`.
  - Quy tắc đếm của bản đồ: đơn vị đếm là hồ sơ cấp tổng hợp (dự án gốc `top_id`); phân khu không làm tăng bộ đếm.
  - `Bat-dong-san/app/re-finance.js`, `re-legal.js`, `peer-valuation.js`, `data/valuation-daily/*`: tài chính, pháp lý, định giá đang có.
- **Giữ nguyên:** phong cách UI FinSuccess. Không redesign các tab khác. Không viết đoạn nhận định dài: chỉ dùng chart, map, KPI và bảng.
- **Kỳ dữ liệu:**
  - Số liệu thị trường và doanh nghiệp đến 12/2026.
  - Tài chính đến Q3/2026.
  - Quỹ đất lấy theo công bố gần nhất của từng dự án: ưu tiên năm 2026, tối thiểu năm 2025.

## I. Vị trí và điều hướng

- **Vị trí tab:** subtab mới trong `Bat-dong-san/` theo cơ chế subtab hiện hữu của `re-frame.js`, ví dụ `?sub=explorer`.
- **Chia sẻ hồ sơ:** ticker lưu vào URL, ví dụ `?sub=explorer&ticker=KDH`, để gửi thẳng hồ sơ từng doanh nghiệp.
- **Bố cục từ trên xuống:**
  1. Company selector.
  2. Thẻ KPI.
  3. Bản đồ (trái) và Breakdown (phải).
  4. Bảng dự án.
  5. Pipeline mở bán và pháp lý.
  6. Doanh số và vận hành.
  7. Key Financials.
  8. Nợ vay và trái phiếu.
  9. Định giá.
  10. Custom metrics.
  11. Nguồn và giới hạn dữ liệu.

## II. Company selector

- **Danh sách ticker:**
  - **Đã có hồ sơ dự án trên bản đồ:** VHM, NVL, KDH, NLG, DXG, PDR, DIG, CEO, HDG, HDC, NTL, TCH, VPI, AGG, TAL, KOS, NRC, SCR, LDG, DPG, NBB.
  - **Bổ sung nếu có dữ liệu:** SJS, IJC, KHG, HQC, QCG, HPX, NHA, TIG, CRE, DXS, VRE (VRE chỉ có mảng cho thuê, xem mục VII).
- **Nhóm lọc nhanh:**
  - Đô thị lớn: VHM, NVL.
  - Phía Nam, trung cấp/cao cấp: KDH, NLG, DXG, PDR, AGG, HQC, SCR.
  - Phía Bắc: CEO, HDC, NTL, VPI, TCH, HDG.
  - Tỉnh, đất nền: DIG, IJC, LDG, NBB, KHG, TAL, DPG, NRC.
  - Môi giới/dịch vụ: CRE, DXS.
  - Cho thuê: VRE.
- **Đổi ticker:** KPI, bản đồ, bảng dự án, các chart vận hành và tài chính đổi đồng bộ. Ticker được ghi lại vào URL (`history.replaceState`).
- **Ticker thiếu dữ liệu:** vẫn hiện đầy đủ khối. Ô thiếu số hiện "—", kèm ghi chú dạng "chưa có số công bố".

## III. KPI quỹ đất và hàng tồn

**Hàng KPI 1, quỹ đất:**

| KPI | Định nghĩa |
|---|---|
| Số dự án | Đếm theo `top_id`, không đếm phân khu |
| Tổng diện tích đất (ha) | Tổng `land_ha` của các dự án |
| Diện tích theo lợi ích (ha) | Σ `land_ha` × `interest_pct` |
| Diện tích sàn bán được NSA/GFA (m²) | Khi có công bố |
| Tổng số sản phẩm (căn/lô) | Theo quy hoạch 1/500 |
| GDV ước tính (nghìn tỷ) | Chỉ hiện khi có nguồn. Gắn nhãn `estimate` |

**Hàng KPI 2, hàng tồn và bán hàng:**

| KPI | Định nghĩa |
|---|---|
| Đã mở bán | Số căn hoặc NSA đã mở bán |
| Đã bán (presales) lũy kế | Số căn và giá trị |
| Tỷ lệ hấp thụ | Đã bán / đã mở bán. Không chia cho tổng quy hoạch |
| Còn lại chưa bán | Gồm phần đã mở bán chưa bán và phần chưa mở bán |
| Đã bàn giao | Số căn hoặc giá trị |
| Doanh số chưa ghi nhận (unbilled bookings) | Theo công bố của doanh nghiệp hoặc CTCK |
| Người mua trả tiền trước | Số dư bảng cân đối kế toán (BCĐKT) cuối kỳ |
| Pipeline mở bán | Theo năm dự kiến |

**Tách 5 nhóm dự án** (thay cho 4 nhóm của KCN):

1. **Đang khai thác:** đang mở bán hoặc bàn giao.
2. **Đủ pháp lý, chưa mở bán:** đã có QĐ 1/500, giao đất và nộp tiền sử dụng đất (SDĐ), hoặc đã đủ điều kiện bán.
3. **Đang hoàn thiện pháp lý hoặc vướng pháp lý:** chưa giao đất, chưa xong tiền SDĐ, bị thanh tra hay tạm dừng, hoặc thuộc diện gỡ vướng theo nghị quyết của Quốc hội.
4. **Đề xuất, nghiên cứu, M&A chưa hoàn tất.**
5. **Liên doanh, liên kết, BCC:** không hợp nhất vào BCTC.

**Quy tắc cộng:**
- Tổng của một ticker chỉ cộng dự án sở hữu trực tiếp hoặc qua công ty con (`direct` hoặc `subsidiary`). Liên doanh/liên kết hiển thị riêng.
- Không cộng quỹ đất "đề xuất" hoặc "M&A chưa xong" vào quỹ đất thương phẩm.
- Đất nông nghiệp hoặc đất chưa chuyển mục đích không được cộng vào diện tích kinh doanh.

## IV. Bản đồ dự án

- **Nền tảng:** Leaflet + OpenStreetMap, dùng lại `re-map.js` và ranh giới 34 tỉnh trong `data/kcn-parks-geo.js`.
- **Marker:**
  - Bubble tỷ lệ diện tích: diện tích vòng tròn tỷ lệ với `land_ha`. Có toggle chuyển sang tỷ lệ theo số căn hoặc GDV.
  - **Màu theo trạng thái:**
    - Đang bán/bàn giao: xanh lá.
    - Đủ pháp lý, chưa mở bán: xanh dương.
    - Đang xây dựng: cam.
    - Vướng hoặc chờ pháp lý: đỏ.
    - Đề xuất: xám.
  - **Viền theo phân khúc:** căn hộ, thấp tầng, đất nền, đô thị tích hợp, nghỉ dưỡng/condotel, nhà ở xã hội.
- **Chức năng:**
  - Auto-fit bounds, zoom, pan, fullscreen.
  - Clustering, đặc biệt cho các dự án tập trung ở TP.HCM và Hà Nội.
  - Bộ lọc vùng, trạng thái, phân khúc.
- **Popup:**
  - Tên dự án; địa phương mới và cũ (trước/sau sáp nhập 01/07/2025).
  - Chủ đầu tư pháp nhân và tỷ lệ lợi ích.
  - Diện tích đất, số căn, đã mở bán, đã bán, tỷ lệ hấp thụ, giá bán bình quân (triệu đồng/m²).
  - Trạng thái pháp lý, năm bàn giao dự kiến, kỳ dữ liệu, nguồn.
- **Tọa độ:**
  - Dữ liệu hiện có nhiều hồ sơ `location_precision = province_only`. Những dự án này không đặt pin tùy ý.
  - Dự án chưa có tọa độ được liệt kê trong danh sách "Chưa định vị" dưới bản đồ, hoặc gom thành một bubble mờ ở tâm tỉnh có nhãn rõ "vị trí theo tỉnh".
  - Chỉ đánh dấu "verified" khi tọa độ có nguồn: đa giác OSM, bản đồ quy hoạch, trang dự án có tọa độ, hoặc ĐTM có bảng mốc.
- **Ranh giới:** không vẽ polygon giả. Chỉ vẽ khi có ranh giới OSM hoặc ranh quy hoạch thật.
- **Cross-highlight:** marker, bar chart và dòng trong bảng highlight lẫn nhau.

## V. Project breakdown

- **Desktop 50:50:**
  - Trái là bản đồ.
  - Phải là horizontal stacked bar theo dự án, gồm 3 đoạn: đã bán, đã mở bán chưa bán, chưa mở bán.
  - Toggle đơn vị: số căn / NSA (m²) / giá trị (tỷ đồng).
- **Toggle Gross / Ownership-adjusted:** nhân với `interest_pct`.
- **Bảng chi tiết:** sortable, searchable, có expandable rows.
  - **Các cột:** Tên dự án, địa phương, pháp nhân chủ đầu tư, tỷ lệ lợi ích, phân khúc, diện tích đất, số căn, NSA, đã mở bán, đã bán, tỷ lệ hấp thụ, giá bán bình quân, doanh số chưa ghi nhận, bàn giao dự kiến, trạng thái pháp lý, kỳ dữ liệu.
  - **Dòng mở rộng:** các mốc pháp lý, các đợt mở bán, nguồn có link, ghi chú giới hạn dữ liệu.
- **Pipeline mở bán:** chart theo năm 2026–2030, chia theo dự án hoặc phân khúc, đơn vị căn hoặc GDV. Chỉ lấy theo kế hoạch đã công bố và gắn nhãn `forecast`.
- **Bảng tiến độ pháp lý, các mốc:**
  1. Chủ trương đầu tư, chấp thuận nhà đầu tư.
  2. QH 1/2000, QH 1/500.
  3. Giao đất hoặc cho thuê đất.
  4. Xác định và nộp tiền SDĐ.
  5. Giấy phép xây dựng (GPXD).
  6. Khởi công, xong móng.
  7. Đủ điều kiện bán nhà hình thành trong tương lai.
  8. Bàn giao.
  9. Cấp sổ hồng.
  - Mỗi mốc có trạng thái done / in_progress / planned / blocked, số văn bản và link.

## VI. Doanh số và vận hành (time series theo quý, 2022 đến Q3/2026)

1. Số căn mở bán mới.
2. Doanh số bán (presales): giá trị và số căn. Tách doanh số đã ký HĐMB khỏi đặt cọc/giữ chỗ.
3. Số căn và giá trị bàn giao.
4. Doanh số chưa ghi nhận (unbilled bookings) cuối kỳ.
5. Giá bán bình quân (ASP) của các sản phẩm mở bán mới.
6. Tỷ lệ hấp thụ của từng đợt mở bán.
7. Hàng tồn kho chưa bán.
8. Tiền thu từ khách hàng (theo lưu chuyển tiền tệ hoặc thuyết minh, nếu có).
9. Tiền SDĐ đã nộp hoặc còn phải nộp (nếu công bố).

**Quy tắc:**
- Ưu tiên số thực tế. Không chia đều kế hoạch năm cho các quý. Không nội suy.
- Một giao dịch lẻ (ví dụ bán buôn/bulk sale cho một quỹ) được ghi chú "một giao dịch, không phải tổng kỳ".
- Nhiều CTCK có số khác nhau cho cùng kỳ thì giữ một số làm chính, các số còn lại ghi trong note.

## VII. Key Financials

**Snapshot quý gần nhất, YTD và TTM:**
- Doanh thu, lợi nhuận gộp, LNST cổ đông mẹ.
- Biên lợi nhuận: GPM, NPM.
- ROE, ROA.
- Tiền và tiền gửi; nợ vay (ngân hàng và trái phiếu); nợ ròng; nợ ròng/VCSH.
- Người mua trả tiền trước; hàng tồn kho BĐS.
- P/E TTM, P/B, cổ tức tiền mặt. P/RNAV chỉ hiện khi có nguồn CTCK, gắn nhãn `estimate`.

**Chart theo quý, 2020 đến hiện tại:**
- Doanh thu và LNST cổ đông mẹ.
- Cơ cấu doanh thu theo mảng: chuyển nhượng BĐS, bán buôn dự án/bulk sale, cho thuê, dịch vụ/quản lý, xây dựng, môi giới, khác.
- Cơ cấu lợi nhuận gộp theo mảng; biên lợi nhuận hợp nhất và từng mảng.
- CFO, CFI, FCF.
- **Hàng tồn kho tách theo thuyết minh:** BĐS dở dang, BĐS hoàn thành, quyền sử dụng đất.
- Người mua trả tiền trước, doanh thu chưa thực hiện.
- Tiền và tiền gửi, nợ vay, nợ ròng, nợ ròng/VCSH.
- ROE, ROA.
- Lịch sử P/E, P/B (dùng `data/valuation-daily/` của BĐS nếu đã có).
- Cổ tức tiền mặt.

**Thêm riêng cho BĐS:**
- **Lịch đáo hạn trái phiếu:** bar theo năm 2026–2030; tách đã gia hạn/đã tái cơ cấu và đúng hạn.
- **Chi phí vốn hóa lãi vay:** khi thuyết minh công bố.

**Custom metrics theo doanh nghiệp:**

| Ticker | Chỉ tiêu riêng |
|---|---|
| VHM | Bulk sale (bán buôn dự án), doanh số chưa ghi nhận, lợi ích kinh tế tại các dự án do VIC đứng tên |
| NVL | Nợ trái phiếu đã tái cơ cấu, tiến độ gỡ pháp lý (Aqua City, NovaWorld Phan Thiết, Hồ Tràm), bàn giao theo dự án |
| KDH | Quỹ đất TP.HCM theo dự án, tiền SDĐ đã nộp |
| NLG | Doanh số qua liên doanh (đối tác Nhật), lãi từ liên doanh/liên kết |
| DXG | Doanh thu môi giới (DXS), dự án Gem Sky World |
| PDR | Doanh thu chuyển nhượng dự án/cổ phần |
| DIG | Dự án nghỉ dưỡng, mảng vật liệu xây dựng |
| CEO | Quỹ đất Phú Quốc, Hà Nội |
| HDG | Mảng năng lượng |
| VRE | Diện tích cho thuê (GFA), công suất thuê, doanh thu cho thuê |
| CRE, DXS | Số giao dịch môi giới, doanh thu môi giới |

## VIII. Kiến trúc dữ liệu và QA

**Thư mục:** `data/realestate/explorer/*.json`, mỗi file có dạng `{"table": ..., "rows": [...]}`.

**Pipeline:**
- `scripts/build_re_explorer.py --merge-staging` kiểm QA rồi ghi `data/re-explorer.js` (`window.RE_EXPLORER`) và `data/re-explorer-qa.json`.
- Có lỗi chặn (`error`) thì không ghi file build.
- Staging nhập tay hoặc AI cào đặt ở `data/realestate/explorer/staging/*.json`, cùng định dạng prompt cào dữ liệu đang dùng cho KCN.

| Bảng | Khóa và trường chính |
|---|---|
| `companies` | `ticker, name, exchange, group, parent_ticker, report, custom_metrics` |
| `projects` | `project_id` (dùng lại `id`/`top_id` của bản đồ hiện có), `name, segment, province, province_old, district_old, region, category, status, land_ha, units_total, nsa_m2, gfa_m2, lat, lon, coord_status, coord_source, handover_expected_year` |
| `project_ownership` | `project_id, ticker, entity, relation (direct/subsidiary/jv/associate/bcc/registered_developer), interest_pct, consolidated, period, source_id` |
| `project_inventory_snapshots` | `project_id, period, units_launched, units_sold, units_remaining, units_unlaunched, nsa_sold_m2, sold_value_bn, asp_mn_m2, unbilled_bn, handed_over_units, sale_basis (deposit/spa/handed_over/recognised), data_type, definition, source_id, quote, page, note` |
| `project_legal_milestones` | `project_id, milestone, date, status (done/in_progress/planned/blocked), doc_no, expected_year, source_id, quote` |
| `project_sales_metrics` | Theo quý, cấp dự án hoặc công ty: `ticker, project_id, period, basis, metric (launch_units, presales_bn, presales_units, handover_units, handover_bn, unbilled_bn, asp_mn_m2, absorption, cash_collected_bn, land_levy_paid_bn), value, unit, data_type, source_id, quote, note` |
| `company_financials` | Sinh tự động như bên KCN (`scripts/fetch_kcn_explorer_fin.py` → bản cho BĐS) |
| `company_segment_financials` | `ticker, period, basis, segment (property_sale, bulk_sale, leasing, service, construction, brokerage, other), revenue_bn, gross_profit_bn, data_type, source_id` |
| `company_debt_schedule` | `ticker, instrument (bank/bond), code, issue_date, maturity_date, outstanding_bn, restructured (bool), period, source_id` |
| `company_market_metrics` | Sinh tự động: P/E, P/B, vốn hóa, cổ tức. P/RNAV nhập tay với `data_type = estimate` |
| `data_sources` | `source_id, title, publisher, doc_type, url, published, accessed`. URL phải mở được, không dùng link Widata |

**Quy tắc QA:**
- Một `project_id` là duy nhất. Không đếm trùng giữa công ty mẹ, công ty con, liên doanh và trường hợp VIC đứng tên còn VHM hưởng lợi ích.
- Phân khu không được đếm thành dự án mới.
- `units_total ≈ units_sold + units_launched_unsold + units_unlaunched`, sai số ≤ 2%, chỉ kiểm khi các số cùng kỳ, cùng nguồn, cùng định nghĩa.
- Tỷ lệ hấp thụ = đã bán / đã mở bán. Không tính trên tổng quy hoạch.
- **Phân biệt 4 trạng thái bán:** đặt cọc/giữ chỗ, đã ký HĐMB, đã bàn giao, đã ghi nhận doanh thu.
- **Không đánh đồng:**
  - Presales với doanh thu.
  - Unbilled bookings với người mua trả tiền trước.
  - Doanh thu chưa thực hiện với tiền thu trong kỳ.
- Mỗi record phải có `period`, `published`, `source_id`, `data_type` (actual / calculated / estimate / forecast) và `definition`.
- Không có số thì để `null` và UI hiện "—", không ghi 0.
- GDV, RNAV và pipeline luôn gắn nhãn `estimate` hoặc `forecast`. Không cộng các số này vào số thực tế.
- Kiểm `published` ≥ ngày cuối kỳ của `period`, và kỳ dữ liệu không vượt quá Q3/2026 với số thực tế.
- Kiểm URL nguồn: không trống, không phải link Widata.

**Kiểm thử và phát hành:**
- `tests/test_re_explorer.py` (dữ liệu) và `tests/re_explorer_ui.py` (Playwright, chạy cho toàn bộ ticker, desktop và mobile).
- Lỗi console phải bằng 0. Mọi ticker phải render đủ khối hoặc hiện "—".
- Khi đổi ticker, URL phải cập nhật.
- Phát hành bằng `scripts/prepare_release.py`. Thêm job CI build/QA giống bên KCN.

## IX. Khác biệt chính so với bản KCN

| KCN | BĐS dân dụng |
|---|---|
| Đơn vị quỹ đất: ha thương phẩm | ha đất, số căn, NSA m², GDV |
| Lấp đầy = đã thuê / thương phẩm | Hấp thụ = đã bán / đã mở bán |
| Ký mới, MOU, bàn giao ha | Đặt cọc, HĐMB, bàn giao căn, ghi nhận doanh thu |
| Giá thuê USD/m²/kỳ | Giá bán triệu đồng/m² (ASP) |
| Backlog ha | Doanh số chưa ghi nhận (tỷ đồng) |
| Thời hạn hoạt động KCN | Mốc pháp lý: 1/500, giao đất, tiền SDĐ, đủ điều kiện bán, sổ hồng |
| Đất cao su chờ chuyển đổi | Đất nông nghiệp hoặc dự án vướng pháp lý, chưa đưa vào quỹ đất kinh doanh |
| Custom: VSIP, điện nước, GPMB | Custom: bulk sale, trái phiếu tái cơ cấu, liên doanh, môi giới, cho thuê |
| — | Thêm: lịch đáo hạn trái phiếu, tiền SDĐ, P/RNAV |

## X. Thứ tự triển khai đề xuất

1. Dựng schema và seed `projects` cùng `project_ownership` từ `du-lieu-ban-do-bds-dan-dung.json` (110 hồ sơ, 21 ticker). Viết `build_re_explorer.py` và QA.
2. Lấy tài chính tự động và segment cho toàn bộ ticker. Thêm `company_debt_schedule` từ BCTC và CBTT trái phiếu.
3. Làm UI: selector, KPI, bản đồ + breakdown, bảng, pipeline và pháp lý, các chart. Không hardcode số liệu trong UI.
4. Cào bổ sung inventory và sales theo quý (prompt cào cùng định dạng KCN). Ưu tiên VHM, NVL, KDH, NLG, DXG, PDR, DIG.
5. Chạy test toàn bộ ticker, QA trên trình duyệt desktop và mobile, rồi phát hành.

Song song hóa: bước 2 và bước 3 có thể giao cho agent riêng, dùng chung schema ở bước 1.
