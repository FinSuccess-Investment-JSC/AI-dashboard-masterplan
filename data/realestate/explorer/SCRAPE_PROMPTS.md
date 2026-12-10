# Prompt cào dữ liệu: inventory, sales, SDĐ, pháp lý, tọa độ (BĐS dân dụng)

Cách dùng: dán PHẦN CHUNG + một prompt cụ thể (P1-P6) vào công cụ AI có duyệt web/đọc PDF. Thay `{TICKER}`, `{PERIOD_FROM}`... trước khi chạy.
Lưu kết quả JSON vào file staging ghi ở từng prompt, rồi chạy `python scripts/build_re_explorer.py --merge-staging` (hợp đồng cột: `data/realestate/explorer/SCHEMA.md`).
Nguồn đã mở rồi nhưng thiếu số: xem `GAPS.md`. Mẫu cào KCN không có file prompt trong repo; prompt này bám định dạng staging KCN (`{"bảng": [rows]}`, một file nhiều bảng, khóa gộp theo SCHEMA).

## Việc chỉ người dùng làm được (AI cloud thường không làm được)

- Trang chủ IR Vinhomes (`vinhomes.vn`) trả 403 cho bot: tải tay PDF "Earnings Presentation" và "Thông cáo" từng quý, đưa file cho AI.
- Cổng EVN không liên quan; với BĐS: `hnx.vn`, `hsx.vn`, trang CBTT của Sở có thể chặn IP nước ngoài. Chạy từ máy ở Việt Nam.
- Báo cáo CTCK đăng nhập (VCBS, SSI, VDSC, HSC, Vietcap/Simplize, FiinPro, Fireant): cần tài khoản; tải PDF về rồi đưa AI đọc.
- PDF scan/bảng ảnh (BCTC thuyết minh "Hàng tồn kho", "Chi phí xây dựng dở dang"): AI không OCR đáng tin; kiểm tay số trang.
- Tọa độ: mở trực tiếp openstreetmap.org để chọn đối tượng (way/relation) khớp tên.

## PHẦN CHUNG (dán đầu mọi prompt)

```
Bạn là trợ lý thu thập dữ liệu cho dashboard bất động sản nhà ở Việt Nam. Chỉ trích số CÓ trong tài liệu bạn đã MỞ ĐƯỢC. Quy tắc bắt buộc:
1. Cấm bịa, cấm suy diễn, cấm nội suy, cấm chia kế hoạch năm cho quý, cấm cộng/trừ để tạo số mới (trừ khi data_type = "calculated" và ghi công thức ở note).
2. Mỗi số phải có: quote (câu/dòng nguyên văn chứa số), page (trang PDF hoặc mục), url nguồn mở được (không dùng link wi/widata), published (YYYY-MM-DD ngày công bố tài liệu), period.
3. Không có số thì để null và KHÔNG tạo dòng; không ghi 0. Nói rõ trong "not_found" (mảng cuối file) những chỉ tiêu đã tìm mà không thấy, kèm tài liệu đã mở.
4. period chỉ dùng "YYYY-Qn" (quý dương lịch) hoặc "YYYY" (cả năm). Số lũy kế 9T/6T: period = quý cuối ("2026-Q3"), basis = "9M" hoặc "H1". Số cả năm: basis "FY". Số của quý: basis "Q". Niên độ không theo năm dương lịch (ví dụ TCH bắt đầu 01/04) ghi rõ ở note.
5. Phân biệt TUYỆT ĐỐI: đặt cọc/giữ chỗ (deposit) / đã ký HĐMB (spa) / đã bàn giao (handed_over) / đã ghi nhận doanh thu (recognised). Điền sale_basis theo đúng chữ trong tài liệu; nếu tài liệu không nói rõ thì null. Không đánh đồng presales (doanh số bán) với doanh thu; không đánh đồng doanh số chưa ghi nhận (unbilled) với người mua trả tiền trước trên bảng cân đối; không đánh đồng doanh thu chưa thực hiện với tiền thu trong kỳ.
6. Tỷ lệ hấp thụ = đã bán / đã mở bán (không chia cho tổng quy hoạch). Nếu tài liệu chỉ nêu "% trên tổng dự án" thì để trong note, không điền absorption.
7. data_type: "actual" = doanh nghiệp công bố (BCTC, báo cáo thường niên, bản tin nhà đầu tư, CBTT, nghị quyết ĐHĐCĐ); "estimate" = CTCK/báo/bên thứ ba ước tính; "forecast" = kế hoạch/dự phóng (chỉ gắn period năm "YYYY"); "calculated" = tính từ số actual có công thức ở note.
8. Một giao dịch lẻ (bán sỉ/bulk sale cho quỹ hoặc đối tác, chuyển nhượng dự án) ghi note "một giao dịch, không phải tổng kỳ".
9. Nhiều nguồn cho cùng kỳ mà số khác nhau: giữ số của DOANH NGHIỆP làm dòng chính, số khác ghi ở note kèm tên nguồn; không tự chọn trung bình.
10. Ưu tiên nguồn: (1) BCTC quý/năm hợp nhất (thuyết minh), (2) bản tin nhà đầu tư/earnings presentation, (3) báo cáo thường niên, (4) CBTT/nghị quyết ĐHĐCĐ trên HOSE/HNX/trang IR, (5) báo cáo CTCK (data_type estimate/forecast), (6) báo chí (cuối cùng, ghi tier secondary).
11. project_id: chỉ dùng id có trong data/realestate/map/du-lieu-ban-do-bds-dan-dung.json (liệt kê ở mục ID DỰ ÁN bên dưới). Dự án chưa có id thì để project_id = null và ghi tên dự án ở note; đưa tên vào mảng "new_projects_seen" ở cuối file.
12. Đầu ra: CHỈ một khối JSON hợp lệ (không văn xuôi, không markdown thừa), đúng cấu trúc ở prompt. Số là number (không chuỗi, không dấu phân cách nghìn). Đơn vị: tỷ đồng, căn, m², triệu đồng/m².
13. Với mỗi tài liệu đã dùng, thêm 1 dòng vào "data_sources": {source_id (slug chữ thường, dạng "<ticker>-<loai>-<kỳ>", ví dụ "vhm-ir-2026q3"), title, publisher, doc_type (BCTC|BCTN|IR|CBTT|gov|news|broker|company_web), tier (primary|secondary), url, published, accessed (hôm nay), note}. source_id trong các dòng số phải khớp một dòng data_sources.
```

## ID dự án (rút gọn, đủ cho prompt)

VHM: vhm-wonder, vhm-green-city, vhm-golden-city, vhm-green-paradise, vhm-happy-home-trang-cat, vhm-hai-van-bay, vhm-global-gate-ha-long, vhm-saigon-park, vhm-ocean-2, vhm-ocean-3, vhm-smart-city, vhm-royal-island, vhm-grand-park, vhm-phuoc-vinh-tay, vhm-cam-ranh
NVL: nvl-aqua-city (+ nvl-aqua-waterfront, nvl-aqua-riverside, nvl-aqua-marina, nvl-phoenix-island), nvl-phan-thiet, nvl-ho-tram (+ nvl-ho-tram-tropicana, nvl-ho-tram-wonderland), nvl-grand-manhattan, nvl-victoria, nvl-sunrise-riverside, nvl-palm-city, nvl-kingston, nvl-sun-avenue
KDH: kdh-gladia (+ kdh-clarita, kdh-emeria), kdh-privia, kdh-classia, kdh-tan-tao-a, kdh-solina, kdh-binh-trung-mo-rong, kdh-phong-phu-2
NLG: nlg-waterpoint, nlg-izumi, nlg-mizuki (+ nlg-trellia), nlg-akari, nlg-can-tho (+ nlg-can-tho-noXH), nlg-dai-phuoc, nlg-an-zen
DXG: dxg-prive, dxg-gem-sky-world, dxg-home-park-city, dxg-regal-legend, dxg-green-vision
PDR: pdr-bac-ha-thanh, pdr-everrich-2, pdr-thuan-an-1, pdr-thuan-an-2
DIG: dig-nam-vinh-yen (+ dig-nam-vinh-yen-noxh), dig-vi-thanh, dig-dai-phuoc, dig-long-tan, dig-csj, dig-hiep-phuoc
Mã còn lại: ceo-hana, ceo-river-silk, ceo-phu-quoc, ceo-sonasea-van-don, agg-gio, agg-river-collection, agg-westgate-2, agg-la-village, tch-new-city, tch-green-river, tch-commerce, tch-golden-land, tch-tan-duong-hoa-dong, tch-150-to-hieu, ntl-bac-ql32, ntl-dich-vong, ntl-no11, ntl-bai-muoi, ntl-oxh-01, hdg-charm-villas, hdg-centrosa, vpi-*, tal-*, hdc-*, kos-*, nrc-*, nbb-garden-iii, scr-*, ldg-*, dpg-*
(Danh sách đầy đủ: lọc cột `id` trong file bản đồ.)

---

## P1. Bán hàng và hàng tồn theo quý, cấp công ty (ưu tiên VHM, NVL, KDH, NLG, DXG, PDR, DIG)

Mục tiêu: lấp chuỗi quý 2022-Q1 đến 2026-Q3 cho `presales_bn`, `presales_units`, `launch_units`, `handover_units`, `handover_bn`, `unbilled_bn`, `asp_mn_m2`, `absorption`; thay các dòng nguồn thứ cấp bằng nguồn IR gốc.
File đích: `data/realestate/explorer/staging/E1_sales_{TICKER}.json`

Nguồn cần mở (theo thứ tự) cho `{TICKER}`:
- Bản tin nhà đầu tư / Earnings Presentation / Earnings Call từng quý (trang Quan hệ cổ đông của công ty: VHM `ir.vinhomes.vn`/`vinhomes.vn`, NVL `novaland.com.vn/cong-bo-ket-qua-kinh-doanh`, NLG `namlongvn.com`, KDH `khangdien.com.vn`, DXG `datxanh.vn/quan-he-co-dong`, PDR `phatdat.com.vn`, DIG `dic.vn`).
- BCTC hợp nhất quý và thuyết minh (mục "Người mua trả tiền trước", "Hàng tồn kho").
- Báo cáo thường niên 2022-2025 (bảng kết quả bán hàng theo dự án, số căn mở bán/đã bán/bàn giao).
- CBTT mở bán dự án, nghị quyết ĐHĐCĐ 2026 (kế hoạch doanh số, số căn đưa ra thị trường).
- Báo cáo CTCK (chỉ để điền estimate/forecast hoặc đối chiếu).
Đã có sẵn (đừng cào lại, chỉ cần số mới hoặc bản gốc thay thế): xem `project_sales_metrics.json`.

```
{PHẦN CHUNG}

NHIỆM VỤ: Với ticker {TICKER}, cho các kỳ từ {PERIOD_FROM} đến {PERIOD_TO} (mặc định 2022-Q1 đến 2026-Q3), trích các chỉ tiêu bán hàng cấp CÔNG TY (project_id = null) và cấp DỰ ÁN (nếu tài liệu có bảng theo dự án) vào bảng project_sales_metrics.
metric thuộc: launch_units | presales_bn | presales_units | handover_units | handover_bn | unbilled_bn | asp_mn_m2 | absorption | cash_collected_bn.
- presales_bn/units: doanh số bán hàng (ký bán). Điền sale_basis nếu tài liệu nói rõ (spa/deposit).
- unbilled_bn: "doanh số đã bán chưa ghi nhận/backlog" số dư cuối kỳ. KHÔNG dùng số người mua trả tiền trước.
- asp_mn_m2: giá bán bình quân sản phẩm mở bán mới trong kỳ (triệu đồng/m²), chỉ khi tài liệu nêu.
- absorption: tỷ lệ 0-1, chỉ khi tài liệu nêu cả đã bán và đã mở bán của đợt đó (ghi cả hai số ở note).
Nếu tài liệu có tồn kho theo dự án (số căn mở bán, đã bán, còn lại, đã bàn giao, giá trị đã bán, unbilled theo dự án), điền thêm bảng project_inventory_snapshots với các cột: project_id, period, published, units_launched, units_sold, units_remaining, units_unlaunched, nsa_sold_m2, sold_value_bn, asp_mn_m2, unbilled_bn, handed_over_units, sale_basis, data_type, definition, source_id, quote, page, note (cột không có số = null). Không điền units_remaining nếu tài liệu không nêu; không tự tính.

CẤU TRÚC ĐẦU RA:
{
 "project_sales_metrics": [ {"ticker":"{TICKER}","project_id":null,"period":"2026-Q3","basis":"Q|9M|H1|FY","metric":"presales_bn","value":123.4,"unit":"tỷ đồng|căn|triệu đồng/m²|tỷ lệ 0-1","sale_basis":null,"data_type":"actual","definition":"...","published":"YYYY-MM-DD","source_id":"...","quote":"...","note":"... (kèm page)"} ],
 "project_inventory_snapshots": [ ... ],
 "data_sources": [ ... ],
 "not_found": [ {"metric":"...","period":"...","docs_opened":["url"]} ],
 "new_projects_seen": [ {"name":"...","ticker":"{TICKER}","note":"..."} ]
}
```

## P2. Giá bán bình quân (ASP) và đợt mở bán theo dự án (mọi ticker)

Mục tiêu: `asp_mn_m2`, `launch_units`, số căn mở bán theo từng đợt cho dự án đang bán.
File đích: `data/realestate/explorer/staging/E2_asp_launch_{TICKER}.json`
Nguồn: CBTT/thông cáo mở bán, bản tin nhà đầu tư (slide "Dự án đang bán"), trang dự án của chủ đầu tư, báo cáo ngành CTCK (TCBS Residential Real Estate Sector Q3/2026, VCBS, VDSC); báo chí chỉ là nguồn thứ cấp.

```
{PHẦN CHUNG}

NHIỆM VỤ: Với ticker {TICKER}, liệt kê từng đợt mở bán từ 2022 đến nay có số liệu: dự án, quý mở bán, số căn mở bán, giá bán bình quân (triệu đồng/m², chỉ khi nguồn nêu rõ là giá bán/giá công bố; ghi cả khoảng giá ở note), tỷ lệ hấp thụ do nguồn nêu cho chính đợt đó.
Ghi vào project_sales_metrics (metric launch_units, asp_mn_m2, absorption; project_id theo ID dự án) và project_inventory_snapshots (units_launched, asp_mn_m2 cho kỳ cuối đợt). Giá chào của CTCK = estimate. Đợt mở bán dự kiến chưa diễn ra = forecast với period năm.
Cấu trúc đầu ra như P1.
```

## P3. Bàn giao và doanh số chưa ghi nhận theo dự án (điền quote cho các dòng đang thiếu)

Mục tiêu: (a) thay `quote = null` cho 9 dòng NVL (3 dự án × bàn giao 9T/26 + thu tiền; 3 dòng bàn giao lũy kế 12/2025); (b) bàn giao và unbilled cho VHM theo dự án (Ocean Park 2/3, Smart City, Royal Island, Sài Gòn Park, Grand Park), NLG (Southgate/Waterpoint/Izumi/Mizuki), TCH (New City II, Green River).
File đích: `data/realestate/explorer/staging/E3_handover_unbilled.json`
Nguồn:
- NVL: `NVL_NOV` Earnings Call 3Q2026 (`.../20261106_NVLG_Earnings Call 3Q2026_VI_Final.pdf`) và `NVL_IR` Earnings Call 4Q2025 (`.../20260211_nvlg_earnings-call-4q2025_vi_pl_n.pdf`): mở PDF, ghi số trang và dòng nguyên văn cho "Sản phẩm bàn giao", "Thu tiền", "bàn giao lũy kế" từng dự án.
- VHM Earnings Presentation Q1 (`VHM_Q1`, trang 28) và Q3/2026 (`VHM_Q3`): bảng "Doanh số chưa ghi nhận theo dự án" và "Bàn giao".
- NLG, TCH: bản tin nhà đầu tư Q3/2026 và BCTC Q3/2026.

```
{PHẦN CHUNG}

NHIỆM VỤ: Mở từng tài liệu nêu trên. Trích vào project_sales_metrics các metric handover_units, handover_bn, unbilled_bn, cash_collected_bn cho từng dự án (project_id theo ID), kèm số trang và quote NGUYÊN VĂN của dòng bảng. Với dòng đã có sẵn (xem project_sales_metrics.json có source_id NVL_NOV/NVL_IR) hãy trả CHÍNH số đó kèm quote/page để điền vào chỗ thiếu; nếu số trong tài liệu khác số đã có, trả số mới và ghi chênh lệch ở note.
Số cấp cụm (Aqua City, Hồ Tràm) KHÔNG phân bổ xuống phân khu. Bàn giao lũy kế (tồn kho: project_inventory_snapshots.handed_over_units, sale_basis "handed_over") tách khỏi bàn giao trong kỳ (project_sales_metrics.handover_units).
Cấu trúc đầu ra như P1.
```

## P4. Tiền sử dụng đất (SDĐ) đã nộp và còn phải nộp

Mục tiêu: `land_levy_paid_bn` (đã nộp trong kỳ hoặc lũy kế) và dư nợ SDĐ phải nộp theo dự án, ưu tiên HDC (Light City, Ngọc Tước 2), NVL, PDR, DXG, KDH, DIG, NLG.
File đích: `data/realestate/explorer/staging/E4_land_levy.json`
Nguồn: BCTC hợp nhất quý/năm: thuyết minh "Chi phí/Thuế phải nộp Nhà nước", "Phải trả khác", "Hàng tồn kho (chi phí SDĐ)", thuyết minh lưu chuyển tiền "Tiền chi nộp tiền SDĐ"; CBTT của công ty về nghĩa vụ tài chính đất (ví dụ HDC_INFO: `hodeco.vn/hodeco-lam-ro-thong-tin-ve-tinh-hinh-thuc-hien-nghia-vu-thue-va-tien-su-dung-dat`); quyết định phê duyệt giá đất/tiền SDĐ của UBND tỉnh/TP (cổng thông tin chính phủ/địa phương).

```
{PHẦN CHUNG}

NHIỆM VỤ: Với ticker {TICKER}, trích số tiền SDĐ (tiền sử dụng đất/tiền thuê đất) đã nộp hoặc phải nộp, theo dự án nếu có, vào project_sales_metrics với metric = "land_levy_paid_bn" (số ĐÃ NỘP) và đặt số CÒN PHẢI NỘP/đã xác định chưa nộp vào note kèm số tiền (không tạo metric mới). Ghi rõ trong definition: kỳ lũy kế hay trong kỳ, tiền SDĐ hay tiền thuê đất, có gồm tiền chậm nộp hay không. Quyết định phê duyệt tiền SDĐ (số tiền, số quyết định, ngày) đưa thêm vào project_legal_milestones với milestone "land_levy", status done (đã nộp) hoặc in_progress (đã xác định chưa nộp), doc_no = số quyết định.
Không cộng tiền SDĐ của nhiều dự án; không suy ra từ giá đất.
Cấu trúc: {"project_sales_metrics":[...],"project_legal_milestones":[ {"project_id","milestone","date","status","doc_no","expected_year","published","source_id","quote","note"} ],"data_sources":[...],"not_found":[...]}
```

## P5. Mốc pháp lý theo dự án

Mục tiêu: các mốc `investment_policy`, `master_plan_1_2000`, `master_plan_1_500`, `land_allocation`, `land_levy`, `construction_permit`, `groundbreaking`, `eligible_to_sell`, `handover`, `title_deed` cho từng dự án (ưu tiên VHM, NVL, KDH, NLG, DXG, PDR, DIG).
File đích: `data/realestate/explorer/staging/E5_legal_{TICKER}.json`
Nguồn: BCTN (mục "Dự án đang triển khai"), CBTT (quyết định chủ trương, giao đất, GPXD), Công báo/cổng thông tin UBND tỉnh/TP và Sở Xây dựng (văn bản đủ điều kiện bán nhà hình thành trong tương lai), nghị quyết gỡ vướng pháp lý (Nghị quyết 171/2024/QH15, Nghị quyết 18 của Quốc hội nếu có), báo chí chỉ để tìm số văn bản rồi mở văn bản gốc.

```
{PHẦN CHUNG}

NHIỆM VỤ: Với ticker {TICKER}, mỗi dự án trong ID dự án, trích các mốc pháp lý có văn bản. Mỗi dòng: project_id, milestone (một trong danh sách trên), date (YYYY hoặc YYYY-MM-DD; null nếu nguồn không nêu ngày), status (done|in_progress|planned|blocked), doc_no (số văn bản nguyên văn, ví dụ "1234/QĐ-UBND"), expected_year (năm dự kiến nếu planned), published, source_id, quote, note.
Chỉ ghi "done" khi văn bản/nguồn xác nhận đã có. "Đủ điều kiện bán" phải có văn bản của Sở Xây dựng (không suy từ việc đã mở bán). Dự án vướng pháp lý/thanh tra: status "blocked" kèm lý do trong note.
Cấu trúc: {"project_legal_milestones":[...],"data_sources":[...],"not_found":[...]}
```

## P6. Tọa độ dự án (OSM, trang chủ đầu tư)

Mục tiêu: lat/lon cho dự án đang `province_only`. Việc này nên làm bán tự động: AI tìm đối tượng OSM, NGƯỜI DÙNG mở link xác nhận.
File đích: `data/realestate/explorer/staging/E6_coords_{TICKER}.json`
Nguồn: openstreetmap.org (way/relation landuse=residential/construction hoặc place/building có tên khớp), Wikidata, trang giới thiệu dự án có bản đồ của chủ đầu tư, hồ sơ quy hoạch 1/500 đã công bố (Sở Quy hoạch-Kiến trúc).

```
{PHẦN CHUNG}

NHIỆM VỤ: Với mỗi dự án của {TICKER} trong ID dự án, tìm đối tượng OpenStreetMap có TÊN KHỚP (ghi OSM way/relation id) hoặc Wikidata/trang chủ đầu tư có bản đồ. KHÔNG lấy tâm tỉnh/quận/huyện, KHÔNG ước lượng từ tên đường. Không tìm được thì bỏ qua dự án đó (đưa vào not_found).
Cấu trúc: {"projects":[ {"project_id":"...","lat":10.123456,"lon":106.123456,"coord_status":"verified|unverified","coord_source":"https://www.openstreetmap.org/way/ID","coord_note":"tên đối tượng OSM, loại landuse, vì sao khớp"} ],"data_sources":[ {"source_id":"osm-way-ID","title":"OpenStreetMap way ID - tên","publisher":"OpenStreetMap contributors","doc_type":"gov","tier":"primary","url":"https://www.openstreetmap.org/way/ID","published":null,"accessed":"hôm nay"} ],"not_found":[...]}
"verified" chỉ khi tên đối tượng OSM/Wikidata khớp tên dự án và vị trí nằm đúng tỉnh/thành đã ghi trong bản đồ. Còn lại "unverified".
```

---

## Thứ tự chạy đề xuất

1. P3 (nhanh, 9 dòng NVL điền quote; VHM theo dự án) rồi P1 cho VHM, NVL, NLG (nguồn IR công khai).
2. P1 cho KDH, DXG, PDR, DIG (nhiều khả năng không công bố doanh số định kỳ; chấp nhận `not_found`).
3. P4 và P5 cho 7 mã ưu tiên, sau đó P2.
4. P6 song song với dự án lớn trước.
5. Các mã còn lại (TCH, CEO, AGG, NTL, HDC, HDG, VPI, TAL, ...) chạy P1 sau khi mã ưu tiên xong.

Sau khi có file staging: kiểm `published >= cuối kỳ`, `units_sold <= units_launched`, `source_id` có trong `data_sources`; chạy `--merge-staging`. Không sửa `data_sources.json` bằng tay trước khi gộp.
