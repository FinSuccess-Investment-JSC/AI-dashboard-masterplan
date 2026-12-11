> **Trạng thái 11/12/2026:** các mục chuỗi riêng ngành đã sửa ở đợt 2 (vd Bán lẻ: khách quốc tế đổi đơn vị 1000× → `lượt`; tiền gửi dân cư YoY null qua mốc đổi phương pháp 2025-10; PNJ Q2 −739 sau soát xét; forward-fill/0 thay thiếu ở chuỗi ngành). Mọi mục **CONFLICT** (Brent 5 phiên bản, BDTI/BCTI 2025-01, NSNN public vs Wi, xi măng NSO, heo hơi, IIP dược, tiền gửi, khô đậu IMF vs CBOT, GSO vs EVN, JKM ICE vs Yahoo, CBRE Q3, FDI 2023, crack/Dubai, TPCP 10N…) **giữ nguyên số gốc, chỉ ghi chú định nghĩa/nguồn trên chart**, chờ người dùng chọn nguồn chuẩn — danh sách ở `HANDOFF_BACKLOG.md` và `FINAL_INVESTMENT_RESEARCH_REPORT.md` §5. Thay đổi cụ thể từng ngành: `sectors/<Trang>.changes.md`.

# DATA CONSISTENCY AUDIT (bản nháp, chỉ đọc)

Phạm vi: worktree `wt-research-audit` (origin/main), ngày 11/12/2026. Không sửa file ứng dụng/dữ liệu. Script phân tích tạm ở `research-audit/tools/` (asset_drift.py, series_index.py, series_pairs.py, cycle_vs_chart.py, meta_vs_last.py, asof_check.py, history_scan.py). Dò theo chuỗi có cấu trúc (records/rows/pts dạng ngày-giá trị): 2.191 chuỗi từ 2.370 file; bỏ 20 file >9MB.

## Tóm tắt

- Chu kỳ (data/cycle) khớp tốt với dữ liệu nguồn: 106/112 chỉ báo khớp 100%; metadata asof nhất quán; VN-Index đồng nhất 24 file.
- Mâu thuẫn thật nằm ở các cặp public vs Wi cùng chỉ tiêu (DC-05, 06, 08, 09, 10, 11, 12, 15, 16), đơn vị trộn (DC-07) và đoạn đi ngang/số 0 (DC-22).
- Drift bản chép asset là thiết kế sau 25/11/2026 (DC-01); chỉ Điện chạy peer-valuation.js cũ (DC-02); sector-cycle.js 25/25 trang đồng nhất (DC-03).
- Mọi mục có cờ CONFLICT: hai bản mâu thuẫn, repo không đủ căn cứ chọn bản đúng.

## Danh sách phát hiện

| ID | Mức | Cờ | Vấn đề |
|---|---|---|---|
| DC-01 | medium |  | assets/ không còn là nguồn của trang ngành nhưng vẫn là bản "gốc để đối chiếu": 12 file chung không còn trang nào trùng assets/ và bản trong app/ phân hóa thành nhiều biến thể, không có cơ chế đồng bộ. |
| DC-02 | medium |  | peer-valuation.js: 4 biến thể; Điện chạy bản cũ nhất, assets/ cũ hơn tất cả. |
| DC-03 | low |  | Chu kỳ ngành: logic đồng nhất; không trang nào chạy bản cũ của sector-cycle.js. valuation-history-chart.js lệch 1 trang (cố ý). |
| DC-04 | low |  | Dữ liệu chu kỳ Ngân hàng được dựng nhưng không trang nào nạp. |
| DC-05 | high | CONFLICT | CONFLICT: BDTI/BCTI tháng 2025-01 bị đảo giữa hai nguồn; thêm bản thứ ba trong chu kỳ. |
| DC-06 | high | CONFLICT | CONFLICT: Brent tháng có 5 phiên bản khác nhau cùng một tháng, chênh tới 16,6 USD/thùng, trên các trang khác nhau. |
| DC-07 | high |  | Đơn vị trộn trong cùng chuỗi khách quốc tế: triệu/nghìn/lượt đổi giữa chừng, và nhãn đơn vị sai trong chu kỳ. |
| DC-08 | high | CONFLICT | CONFLICT: vốn NSNN thực hiện (pub_inv) và các thành phần lệch giữa bản public và bản Wi; chu kỳ dùng public, rebar-monitor dùng Wi. |
| DC-09 | medium | CONFLICT | CONFLICT: sản lượng xi măng NSO: hai bản khác nhau và đứt gãy mức từ 2025-05 (chu kỳ đã loại). |
| DC-10 | medium | CONFLICT | Giá heo hơi: hai định nghĩa tháng trước 2023-08 trộn trong hai file; cycle dùng bản Wi. |
| DC-11 | medium | CONFLICT | CONFLICT: IIP ngành dược tháng 2026-10 lệch 6,3 điểm % giữa hai bản; chu kỳ dùng bản public. |
| DC-12 | medium | CONFLICT | CONFLICT: tiền gửi dân cư và tổng tiền gửi lệch lớn giữa nguồn Wi và bản public (khác định nghĩa). |
| DC-13 | low |  | Henry Hub có hai phiên bản (EIA vs World Bank) khác nhau ở hàng chục tháng. |
| DC-14 | low |  | Giá bột cá: WB và FAO FPMA cho giá khác nhau cùng tháng. |
| DC-15 | medium | CONFLICT | Xuất khẩu theo thị trường: tháng 2019-11 lệch lớn giữa public và Wi (nhiều thị trường cùng lúc). |
| DC-16 | low | CONFLICT | Chỉ số/thông số Fearnleys: vlcc_fixtures khác nhau hơn 2 lần và tên khóa không thống nhất giữa hai file. |
| DC-17 | medium |  | Sản lượng điện tháng: hai định nghĩa (NSO "sản xuất và nhập khẩu" vs EVN "toàn hệ thống") sai số trung bình 6,3% và có chênh tới 27%. |
| DC-18 | low |  | So khớp chu kỳ vs dữ liệu nguồn của chart Bức tranh ngành: phần lớn khớp tuyệt đối. |
| DC-19 | low |  | Metadata chu kỳ nhất quán với chuỗi: asof khớp điểm cuối thực. |
| DC-20 | medium |  | Ngày "cập nhật" hardcode ở footer lỗi thời so với lần sửa trang/dữ liệu. |
| DC-21 | low |  | Registry vs state: 7 mục state không có trong registry; 42 mục registry chưa có state; 69 mục có lần thành công cuối >14 ngày. |
| DC-22 | medium |  | Chuỗi lịch sử có đoạn đi ngang bất thường (nghi forward-fill) và số 0 thay thiếu. |
| DC-23 | low |  | Bước nhảy lớn giữa kỳ liên tiếp cần xác nhận là thật hay đổi đơn vị. |
| DC-24 | low |  | CPI tổng YoY giảm 1,95 điểm % trong một tháng (2026-11) — cần xác nhận không phải lỗi nhập. |
| DC-25 | low |  | asof/last_updated gần hơn nhiều so với sự kiện mới nhất bên trong (danh sách sự kiện, không phải chuỗi). |
| DC-26 | low |  | Số liệu hardcode trong plastic-config.js lệch nhẹ so với chuỗi tháng cùng nguồn. |
| DC-27 | low |  | Chart lịch sử định giá cắt dữ liệu P/E>60 và P/B>10 (hiển thị, đã ghi chú). |

### DC-01 (medium)

- File: `assets/*`, `*/app/*`, `scripts/make_sector_package.py`, `scripts/sync_*.py`
- Vấn đề: assets/ không còn là nguồn của trang ngành nhưng vẫn là bản "gốc để đối chiếu": 12 file chung không còn trang nào trùng assets/ và bản trong app/ phân hóa thành nhiều biến thể, không có cơ chế đồng bộ.
- Bằng chứng: Số trang có app/ = 30. Không trang nào trùng assets/ (0 same): company-trend.js (24 trang), peer-valuation.js (26), research-editorial.js (23), research-layout.js (23), sector-smart.js (24), sector-visuals.js (18), site-navigation.js (28), source-gap.js (22), stock-dom.js (23), table-fold.js (23), value-chain.js (28), sector-legal.js (6). Số biến thể trong app/: research-layout.js 16 biến thể (nhóm đông nhất 4 trang), research-editorial.js 12, sector-visuals.js 8, chart-types.js 6, company-trend.js 4. Cơ chế: make_sector_package.py chép MỘT LẦN từ assets/ rồi dừng ("Trang đã là gói riêng thì bỏ qua"); chỉ sync_brand/sync_site_sidebar/sync_*.py ghi hàng loạt cho brand.css, share-image.js, motion.js, chart-arrange.js, site-sidebar*, site-tidy*, sector-assessment... CONTRIBUTING.md dòng "chép có chủ đích, không trỏ ../assets/" xác nhận drift là thiết kế. Các file đồng nhất 100% với assets/: brand.css, catalyst-board.*, chart-arrange.js, chart-cards.js, data-math.js, financial-comparison.js, layout-balance.js, motion.js, research-sources.js, sector-cycle-core.js, sector-cycle.css, sector-runtime.js, view-only.js...
- Đề xuất: Chốt một nơi chuẩn (scripts/sector_package/ hoặc assets/) cho các file chung còn lại, thêm script kiểm tra `drift` chỉ ghi nhận (không ghi đè) liệt kê biến thể theo hash. Đánh dấu biến thể cố ý bằng danh sách ngoại lệ có chú thích. Không tự ghi đè vì mỗi ngành có tùy biến.
- Tự sửa được: không

### DC-02 (medium)

- File: `*/app/peer-valuation.js`, `assets/peer-valuation.js`
- Vấn đề: peer-valuation.js: 4 biến thể; Điện chạy bản cũ nhất, assets/ cũ hơn tất cả.
- Bằng chứng: Hash: 23 trang cùng một bản (commit c1d921bb3, 03/12/2026) gồm Ban-le...Xut-clo; Dien/app/peer-valuation.js (f3524efc8, 03/12) lệch 20 dòng: thiếu nhánh `!(window.VALUATION_EXTRA_TABS||[]).length` và khối "chỉ thêm tab phụ, không dựng lại" (pre=!!pane.querySelector(".pv-wrap")); Thep (8 dòng) bỏ bảng ("noTable:true", 01/12/2026, cố ý bản riêng); Dau-khi (b63354b2a, 07/12) lệch 6 dòng, câu chú thích OIL_FIN "tiền khách ứng trước và phải trả người bán" (cố ý). assets/peer-valuation.js lệch 40 dòng so với nhóm 23 (còn cột "pegap" trong OIL_FIN và bảng STEEL_MANUAL, mà nhóm 23 trang và Thep đã khác).
- Đề xuất: Dien: đối chiếu và chép nhánh VALUATION_EXTRA_TABS nếu Điện cần giữ tab phụ Consensus; không đụng Thep/Dau-khi (cố ý). assets/ có thể giữ nguyên nếu không trang nào nạp (chỉ Dau-thau nạp chart-types.js).
- Tự sửa được: không

### DC-03 (low)

- File: `*/app/sector-cycle.js`, `*/app/sector-cycle-core.js`, `*/app/valuation-history-chart.js`
- Vấn đề: Chu kỳ ngành: logic đồng nhất; không trang nào chạy bản cũ của sector-cycle.js. valuation-history-chart.js lệch 1 trang (cố ý).
- Bằng chứng: sector-cycle.js: 25/25 trang trùng hash 9642423754f2d446b516cf6062bd8f8b = assets/. sector-cycle-core.js: 25/25 trùng. Không có sector-cycle.js: Bank, Bao-hiem (không có chu kỳ), Dien (dùng power-cycle*.js riêng). valuation-history-chart.js: 24 trang trùng assets/ (a457a31...), Dau-khi (e3c876...) lệch 2 dòng chú thích OIL_FIN; Dau-khi còn có oil-valuation.js riêng (CAP riêng, khung 52/156/260 tuần). Bat-dong-san không có valuation-history-chart.js (vh=n).
- Đề xuất: Không cần sửa. Ghi nhận là biến thể cố ý.
- Tự sửa được: không

### DC-04 (low)

- File: `data/cycle/bank.js`, `data/cycle/bank.json`, `data/cycle/bank-research.json`, `Bank/index.html`
- Vấn đề: Dữ liệu chu kỳ Ngân hàng được dựng nhưng không trang nào nạp.
- Bằng chứng: Trong 24 file data/cycle/<key>.js không-research, chỉ bank không xuất hiện trong index.html của trang nào (grep "cycle/bank.js" = rỗng); Bank/app không có sector-cycle.js.
- Đề xuất: Xác nhận có chủ đích (chưa có tab chu kỳ Ngân hàng) hoặc nối vào trang. Chỉ ghi nhận.
- Tự sửa được: không

### DC-05 (high) CONFLICT

- File: `data/shipping-public-data.json`, `data/shipping-wi-data.json`, `data/cycle/ship.json`
- Vấn đề: CONFLICT: BDTI/BCTI tháng 2025-01 bị đảo giữa hai nguồn; thêm bản thứ ba trong chu kỳ.
- Bằng chứng: shipping-public (East Money): bdti 2025-01=662, bcti=876. shipping-wi: bdti=876, bcti=662. Tháng lân cận (public): bdti 2024-11=892, 2024-12=927, 2025-02=885; bcti 2024-11=663, 2024-12=625, 2025-02=670, nên bản public ở 2025-01 trông bị đảo nhưng chưa đủ căn cứ nguồn gốc. data/cycle/ship.json: bdti 2025-01=815,57; bcti=724,05 (trung bình ngày tháng). Khác biệt định nghĩa (cuối tháng vs trung bình tháng) và các ngày lệch: bdti 2026-06 1914 vs 1895; bcti 2026-06 1298 vs 1110; bdi 2026-12 3336 vs 3049 (tháng chưa đủ).
- Đề xuất: Đối chiếu với nguồn gốc Baltic/East Money cho 2025-01 rồi sửa một nguồn; ghi rõ định nghĩa kỳ (cuối tháng/trung bình) trên nhãn chart.
- Tự sửa được: không

### DC-06 (high) CONFLICT

- File: `data/plastic-prices.json`, `data/daily-data.js`, `data/agri-data.json`, `data/shipping-public-data.json`, `data/shipping-wi-data.json`, `data/cycle/aviation.json`, `data/cycle/oil.json`, `data/cycle/plastic.json`, `data/cycle/ship.json`
- Vấn đề: CONFLICT: Brent tháng có 5 phiên bản khác nhau cùng một tháng, chênh tới 16,6 USD/thùng, trên các trang khác nhau.
- Bằng chứng: Tháng 2026-10: World Bank pink sheet (agri-data wb_brent, cycle oil/agri/rubber/sugar/fertilizer) = 125,0; EIA trung bình ngày (daily-data.js, 22 phiên, và cycle/aviation FRED DCOILBRENTEU) = 123,93; EIA cuối tháng (shipping-public) = 120,15; WiData (shipping-wi) = 111,75; IMF qua FRED POILBREUSDM (plastic-prices.json, cycle/plastic) = 108,413. Tháng 2026-11: 95,3 / 95,66 / 99,13 / 90,26 / (IMF 2026-11 không có, cuối 2026-10). 2026-09: EIA trung bình 114,16; IMF 102,09; shipping-public 115,91; wi 97,52. Chuỗi IMF thấp hơn ~16 USD ở 2026-10 so với 3 nguồn còn lại; 2025-06: IMF 69,85 vs EIA 71,445 vs WB 71,5.
- Đề xuất: Chọn quy ước: giá trung bình tháng EIA hoặc WB dùng chung cho mọi ngành, ghi định nghĩa trên chart. Không tự chọn; cần xác nhận nguồn IMF/FRED 2026-10 trước khi dùng. Ghi nguồn rõ trên từng chart Brent.
- Tự sửa được: không

### DC-07 (high)

- File: `data/retail-public-data.json`, `data/aviation-data.json`, `Bia/app/beer-config.js`, `Hang-khong/app/aviation-config.js`, `data/cycle/retail.json`, `data/cycle/beer.json`
- Vấn đề: Đơn vị trộn trong cùng chuỗi khách quốc tế: triệu/nghìn/lượt đổi giữa chừng, và nhãn đơn vị sai trong chu kỳ.
- Bằng chứng: retail-public tourists (nhãn "nghìn lượt"): 2018-01=1,4302, 2019-05=1,3267 (đơn vị triệu), 2019-06=1185,445, 2026-11=2019,439 (nghìn). Bia/app/beer-config.js:140 chia 1000 và nhãn "triệu lượt" cho chuỗi này: 16 điểm 2018-01..2019-05 sẽ ra ~0,0014 trong khi từ 2019-06 ra ~1,19. aviation-data tourists nhãn "lượt": 2018-01=1430,242 (nghìn), 2019-06=1.185.445 (lượt); visitors_air và vis_cn,vis_kr,vis_tw,vis_jp... cùng lỗi (nghìn trước 2019-04, lượt sau); Hang-khong/aviation-config.js:62 dùng div:1000 cho visitors_air nên 15 điểm đầu lệch 1000 lần. retail-wi tourists cùng kỳ = 1501,766 (nghìn, đúng). data/cycle/retail.json intl_tourists nhãn "nghìn lượt/tháng" nhưng v=2.019.439 (lượt); beer.json tourists nhãn "lượt/tháng" 2.019.439 (đúng) và tự chuẩn hóa trước 2019-06.
- Đề xuất: Chuẩn hóa về một đơn vị trong dữ liệu nguồn (hoặc builder), sửa nhãn đơn vị cycle/retail intl_tourists thành "lượt/tháng". Chỉ ghi nhận, không sửa trong audit.
- Tự sửa được: không

### DC-08 (high) CONFLICT

- File: `data/construction-public-data.json`, `data/construction-wi-data.json`, `data/cycle/construction.json`, `data/cycle/construction_materials.json`, `data/steel/rebar/rebar-monitor.js`
- Vấn đề: CONFLICT: vốn NSNN thực hiện (pub_inv) và các thành phần lệch giữa bản public và bản Wi; chu kỳ dùng public, rebar-monitor dùng Wi.
- Bằng chứng: pub_inv public vs wi: 32/94 tháng lệch >0,5%: 2019-01 17246,869 vs 17141,319; 2019-02 13078,821 vs 14271; 2020-01 18655,528 vs 18796; 2025-12 wi 111538,149 vs bank-wi 100207,899; pub_inv_central 30/94 tháng lệch (2020-01 2375,1 vs 2545); pub_inv_local 29/92 (2019-12 34856,703 vs 32874). cycle/construction.json indicators[0] trùng public; steel/rebar/rebar-monitor.js pub_inv trùng wi; bank-wi public_inv_m lệch cả hai (2025-02: 37693,25 vs 37928,207). pub_inv_moc: public 2025-02=14,67 (rõ lỗi), wi 2025-02=3367,78; tháng lân cận 2720,85 và 4394,7.
- Đề xuất: Xác nhận vintage NSO; sửa 2025-02 public pub_inv_moc (14,67 không hợp lý). Nên có một chuỗi gốc (public hoặc wi) cho mọi nơi tiêu thụ.
- Tự sửa được: không

### DC-09 (medium) CONFLICT

- File: `data/construction-public-data.json`, `data/construction-wi-data.json`, `data/cycle/construction_materials.json`, `Vat-lieu-xay-dung/app/construction-dashboard.js`
- Vấn đề: CONFLICT: sản lượng xi măng NSO: hai bản khác nhau và đứt gãy mức từ 2025-05 (chu kỳ đã loại).
- Bằng chứng: cement_output wi vs public: 2025-11 = 17,111 vs 10,223 (khác 67%); 2026-10 = 10,983 vs 11,305; wi thiếu 2026-11 (public 11,614). Cả hai: 2025-04=17,08 rồi 2025-05=9,98 (gãy ~-42%); sau đó 2025-12 18,42, 2026-01 17,36, 2026-03 16,65 rồi 10,3-11,3 (đi ngang). cycle/construction_materials.json cement_output_nso dừng ở 2025-04 (note: gãy mức, mâu thuẫn IIP khoáng phi kim +20%). Dashboard Vat-lieu-xay-dung/Xay-dung đọc CONSTRUCTION_PUBLIC (construction-dashboard.js:8) nên hiển thị chuỗi gãy này; cần ghi chú trên chart nếu chưa có.
- Đề xuất: Ghi chú đứt gãy hiển thị trên chart xi măng; xác nhận bản đúng cho 2025-11. Giữ nguyên lịch sử.
- Tự sửa được: không

### DC-10 (medium) CONFLICT

- File: `data/agri-data.json`, `data/agri-public-data.json`, `data/agri-wi-data.json`, `data/livestock-public-data.json`, `data/cycle/livestock.json`
- Vấn đề: Giá heo hơi: hai định nghĩa tháng trước 2023-08 trộn trong hai file; cycle dùng bản Wi.
- Bằng chứng: hog public (agri-public-data commodity.hog, trung bình tháng) vs hog_monthly_wi: 34/107 tháng lệch: 2023-08 57,0333 vs 58,022; 2023-09 55,6667 vs 56,6; 2023-11 49,7333 vs 50,707; 2026-12 (tháng dở) 51,8333 vs 54,1667. cycle/livestock hog_price note: "Trước 2023-08 là giá chốt cuối tháng (khác định nghĩa)". Cycle 2026-11 = 49,911.
- Đề xuất: Ghi định nghĩa kỳ trên chart Chăn nuôi; chọn một bản cho mọi nơi.
- Tự sửa được: không

### DC-11 (medium) CONFLICT

- File: `data/pharma-production.json`, `data/pharma-public-data.json`, `data/pharma-wi-data.json`, `data/cycle/pharma.json`
- Vấn đề: CONFLICT: IIP ngành dược tháng 2026-10 lệch 6,3 điểm % giữa hai bản; chu kỳ dùng bản public.
- Bằng chứng: iip_pharma 2026-10: pharma-market/nso/public/cycle = 49,63; pharma-production (iip_yoy) và pharma-wi = 43,30001. iip_ytd 2019-01: -9,68 vs -12,2; 2019-06: 0,01 vs 0,0. import_api 2019-02: 23,7 (cycle, pharma-production) vs 23,8412 (pharma-market public); 11/93 tháng lệch; import_drugs 2022-11: 309,1386 vs 311,2077.
- Đề xuất: Xác nhận vintage NSO 2026-10; phiên bản nào là số công bố gốc.
- Tự sửa được: không

### DC-12 (medium) CONFLICT

- File: `data/realestate-public-data.json`, `data/bank-wi-data.js`, `data/insurance-public-data.json`, `data/insurance-wi-data.json`, `data/retail-wi-data.json`, `data/retail-public-data.json`, `data/cycle/bank.json`
- Vấn đề: CONFLICT: tiền gửi dân cư và tổng tiền gửi lệch lớn giữa nguồn Wi và bản public (khác định nghĩa).
- Bằng chứng: household_deposits 2025-01: bank-wi/insurance-wi/retail-wi = 9.324.479 vs insurance-public/retail-public = 7.188.027,38 (lệch 23%); 2025-02 9.555.564 vs 7.366.165,8; 2025-03 9.690.224 vs 7.469.971,36. deposits_total 2025-01: bank-wi/cycle bank = 14.326.775 vs realestate-public 14.621.852,2 (lệch 2,1%); 2025-03 14.687.694 vs 14.990.204,6.
- Đề xuất: Ghi định nghĩa (tiền gửi tổ chức/cá nhân; có/không có TCTD) cho từng bản; không trộn trong cùng chart.
- Tự sửa được: không

### DC-13 (low)

- File: `data/plastic-prices.json`, `data/fertilizer-data.json`, `data/oil-gas.json`, `data/raw/public/geo-market/pinksheet-energy.json`
- Vấn đề: Henry Hub có hai phiên bản (EIA vs World Bank) khác nhau ở hàng chục tháng.
- Bằng chứng: plastic-prices henry_hub vs fertilizer gas_us/oil-gas hh_wb: 69/142 tháng lệch: 2015-01 2,99 vs 2,97; 2015-02 2,87 vs 2,85; vs pinksheet-energy gas_us_wb_monthly 85/238 tháng lệch (2007-06 7,35 vs 7,3).
- Đề xuất: Ghi nguồn trên chart (EIA MHHNGSP vs WB); không cần sửa nếu mỗi chart ghi đúng nguồn.
- Tự sửa được: không

### DC-14 (low)

- File: `data/agri-data.json`, `data/raw/public/fao-fpma.json`, `data/seafood-public-data.json`, `data/raw/public/agri-pinksheet.json`
- Vấn đề: Giá bột cá: WB và FAO FPMA cho giá khác nhau cùng tháng.
- Bằng chứng: agri-data wb_fish_meal vs fao-fpma fishmeal: 52/142 tháng lệch: 2015-01 1713 vs 1790; 2015-02 1677 vs 1715; 2015-03 1571 vs 1630; vs seafood-public fishmeal 32/94 (2022-02 1445 vs 1435). Cũng gạo Thái 5%: fao_rice_thai5 vs wb_rice_th5 21/95 tháng (2019-02 410,67 vs 408; 2020-05 519 vs 510).
- Đề xuất: Ghi nguồn trên chart.
- Tự sửa được: không

### DC-15 (medium) CONFLICT

- File: `data/seafood-public-data.json`, `data/seafood-wi-data.json`, `data/textile-public-data.json`, `data/textile-wi-data.json`
- Vấn đề: Xuất khẩu theo thị trường: tháng 2019-11 lệch lớn giữa public và Wi (nhiều thị trường cùng lúc).
- Bằng chứng: seafood exp_us 2019-11: 128,6473 vs 245,64642; exp_cn 128,9358 vs 171,28926; exp_jp 141,5069 vs 148,69828; exp_kr 72,6145 vs 80,68901. textile exp_textile_us 2019-11: 1117,9122 vs 1618,57512; exp_textile_cn 135,1542 vs 77,92166; exp_textile_jp 367,1588 vs 301,08977; exp_yarn_us 6,033 vs 19,17811. Đa số tháng khác trùng; lệch tập trung 2019-11 gợi ý lỗi nhập (hoặc đổi vintage) ở một nguồn.
- Đề xuất: Đối chiếu 2019-11 với nguồn gốc NSO/Hải quan; sửa một nguồn.
- Tự sửa được: không

### DC-16 (low) CONFLICT

- File: `data/shipping-public-data.json`, `data/shipping-wi-data.json`
- Vấn đề: Chỉ số/thông số Fearnleys: vlcc_fixtures khác nhau hơn 2 lần và tên khóa không thống nhất giữa hai file.
- Bằng chứng: vlcc_fixture(s) 2026-10: public 72,0 vs wi 31; vlcc_avail_m (public) vs vlcc_avail_meg (wi) 2026-10: 86,0 vs 105; tc1y_handysi vs tc1y_handysize 15,0 vs 14,5; tc1y_panamax 18,5 vs 18; tc1y_capesiz 32,494 vs 33,023.
- Đề xuất: Hợp nhất tên khóa; đối chiếu 2026-10.
- Tự sửa được: không

### DC-17 (medium)

- File: `data/power-cycle.json`, `data/raw/evn-monthly/evn-monthly-source.json`
- Vấn đề: Sản lượng điện tháng: hai định nghĩa (NSO "sản xuất và nhập khẩu" vs EVN "toàn hệ thống") sai số trung bình 6,3% và có chênh tới 27%.
- Bằng chứng: Trên 65 tháng chung: sai số tuyệt đối trung bình 6,3% (cùng kỳ; lệch -1/+1 tháng đều lớn hơn: 8,8%/8,3%). Ví dụ 2017-04 NSO 17,606 vs EVN 16,28; 2017-05 15,805 vs 17,05; 2024-10 25,424 vs 25,96. Tỷ lệ NSO/EVN nhỏ nhất 0,858 (2020-07), lớn nhất 1,272 (2021-12).
- Đề xuất: Ghi rõ định nghĩa nguồn trên chart Điện; không trộn hai chuỗi trong cùng một đường.
- Tự sửa được: không

### DC-18 (low)

- File: `data/cycle/*.json`
- Vấn đề: So khớp chu kỳ vs dữ liệu nguồn của chart Bức tranh ngành: phần lớn khớp tuyệt đối.
- Bằng chứng: Trong 176 chỉ báo chu kỳ, 112 có chuỗi gốc trùng được tìm thấy ở file dữ liệu ngành; 106/112 khớp 100% theo kỳ (tolerance 0,5%). 6 cái lệch: auto_car_import_usd (17/93 tháng: 308,9 vs 301,33 ở 2019-03; chu kỳ dùng Wi, retail-public dùng bản khác), visitors_air (14/106 do đơn vị DC-07), brent aviation (67/143, EIA vs WB, DC-06), tourists beer (16/106 do DC-07), hog_price (34/107, DC-10), retail_goods (2/94: 2025-11 463.383,57 vs 457.137,67; 2026-10 524.835,74 vs 519.024,08). Ngoài ra: kcn fdi_realized, bank credit_total chu kỳ dài hơn chart 1 tháng (cycle 2026-09 vs file bank-wi 2026-08).
- Đề xuất: Không cần sửa ngoài các mục DC-06/07/10. retail_goods: xác nhận vintage "một vintage" trong note cycle.
- Tự sửa được: không

### DC-19 (low)

- File: `data/cycle/*.json`
- Vấn đề: Metadata chu kỳ nhất quán với chuỗi: asof khớp điểm cuối thực.
- Bằng chứng: Đã kiểm 24 file data/cycle/*.json: asof.indicators[id] = kỳ cuối có giá trị khác null; asof.op[vk] và asof.fin khớp; asof.price = ngày cuối vn_index (2026-12-09); vn_index trùng nhau 100% giữa 24 file (2696 ngày từ 2016-01-04) và trùng power-cycle.json (2696 ngày). Chuỗi dài nhưng cố ý ngắn: auto_vama_total dừng 2025-03 (đổi phạm vi), cement_output_nso dừng 2025-04, naoh_import_vn dừng 2023-12, vn_sugar_import_m dừng 2021-11, mob_bb 10 điểm rải rác; đều có note giải thích.
- Đề xuất: Không cần sửa.
- Tự sửa được: không

### DC-20 (medium)

- File: `Sugar/index.html`, `Nhua/index.html`, `Ban-le/index.html`, `Bat-dong-san/index.html`, `Bia/index.html`, `Thep/index.html`, `Cang-bien/index.html`, `Det-may/index.html`, `data/site-release.json`
- Vấn đề: Ngày "cập nhật" hardcode ở footer lỗi thời so với lần sửa trang/dữ liệu.
- Bằng chứng: Sugar/index.html:490 "Cập nhật 09/11/2026" (commit gần nhất của trang 10/12/2026; dữ liệu đường tới 12/2026). Nhua/index.html:315 "cập nhật 26/11/2026" (trang sửa 10/12/2026, plastic-vc.js 09/12). Footer "26/11/2026": Bia, Chan-nuoi, Hang-khong, O-to-xe-may, Sua. "rà soát 09/11/2026": Ban-le, Ca-tra, Cang-bien, Det-may, Duoc, Tom, Van-tai-bien, Vat-lieu-xay-dung, Xay-dung. Bat-dong-san "Khung nghiên cứu 08/10/2026", Thep "04/11/2026". Cũng Dien/index.html:422 ghi "số liệu đến 30/10/2026" (PGV IR, nguồn công bố 20/11/2026, hợp lý).
- Đề xuất: Thay ngày hardcode bằng ngày lấy từ data (asof/built_at) hoặc cập nhật tay khi phát hành; không tự động hóa nếu không có quy tắc rõ.
- Tự sửa được: không

### DC-21 (low)

- File: `updates/registry.json`, `updates/state.json`
- Vấn đề: Registry vs state: 7 mục state không có trong registry; 42 mục registry chưa có state; 69 mục có lần thành công cuối >14 ngày.
- Bằng chứng: state.items không có trong registry: steel.ai.cycle, pharma.price-margin, power.fuel-spread, power.keyplayers-groups, insurance.reinsurance, power.calendar, plastic.policy. Registry 389 mục (A 124, B 43, C 199, D 16, static 7); 42 mục chưa có state. Mục cũ nhất: oil.vn-production lastSuccess 2026-10-06, sugar.vn-balance 2026-10-06, port.ai.cycle 2026-10-09, seafood.ai.cycle 2026-10-09. Đường dẫn trong registry không tồn tại: data/electricity-consumption/pending_review.json, data/power-cycle*.json/.js (viết dạng gộp), data/raw/wi/.inbox. Có 142 block id trong registry không tìm thấy trong index.html/JS của trang (nhiều khả năng sinh động như sugar-cs-01..07, kcn-cs-01..07 — cần kiểm tay).
- Đề xuất: Dọn mục mồ côi; thêm state cho mục chưa chạy. Chỉ ghi nhận.
- Tự sửa được: không

### DC-22 (medium)

- File: `data/oil-crude.json`, `data/fertilizer-data.json`, `data/agri-data.json`, `data/construction-wi-data.json`, `data/realestate-public-data.json`, `data/rubber-data.json`, `data/seafood-public-data.json`
- Vấn đề: Chuỗi lịch sử có đoạn đi ngang bất thường (nghi forward-fill) và số 0 thay thiếu.
- Bằng chứng: Đi ngang (giá trị giống hệt liên tiếp): fertilizer-data phosrock 30 tháng kết thúc 2026-05; potash và agri-data wb_kcl 19 tháng đến 2019-02; construction-wi cement_price 10 tháng đến 2026-10, stone_1x2 16 tháng đến 2025-06; rubber-data vn_svr10 15 phiên đến 2026-01-23; seafood-public shrimp50 13 phiên đến 2026-12-04; shipping fearnleys nb_product_tanker 13 điểm đến 2025-05-30; steel/realestate rebar_hpg và steel_price 6 phiên đến 2026-12-02. Số 0 thay thiếu: agri-data fao_rice_india25 2024-04 = 0,0 (các tháng lân cận khác 0); port-public pw_roro_exp 13 tháng = 0; rubber-data svr_spread 4 ngày = 0. Cảnh báo: phiên giá thực tế có thể phẳng (giá quy định) nên cần xác nhận từng chuỗi.
- Đề xuất: Đánh dấu forward-fill rõ trong dữ liệu (flag); chuyển 0 thành null cho tháng thiếu (fao_rice_india25 2024-04, pw_roro_exp). Không sửa trong audit.
- Tự sửa được: không

### DC-23 (low)

- File: `data/realestate-public-data.json`, `data/steel-public-data.json`, `data/port-authority.json`
- Vấn đề: Bước nhảy lớn giữa kỳ liên tiếp cần xác nhận là thật hay đổi đơn vị.
- Bằng chứng: realestate-public cbond_issuance: 2026-02=79,5 tỷ (1 lô) rồi 2026-03=25.295,5 (5 lô, ~318 lần); steel us_imp_7210 (USD): 2021-02 73.693 rồi 2021-03 21.853.779 và 2026-06 47.027 rồi 2026-08 12.838.983; port-authority.json có kỳ không sắp xếp tăng dần và bước nhảy 2026-11=6925 vs 2023-12=5.141.318,45 (nhiều đơn vị trong cùng bảng); xk_br/xk_tr (steel) dao động 0,0258 → 32,04 triệu USD (thị trường nhỏ, có thể thật).
- Đề xuất: Xác nhận từng chuỗi; ghi chú trên chart nếu thật.
- Tự sửa được: không

### DC-24 (low)

- File: `data/retail-public-data.json`, `data/retail-wi-data.json`, `data/cycle/retail.json`
- Vấn đề: CPI tổng YoY giảm 1,95 điểm % trong một tháng (2026-11) — cần xác nhận không phải lỗi nhập.
- Bằng chứng: cpi_yoy: 2026-09=5,0802; 2026-10=5,0851; 2026-11=3,139 (retail-public và cycle/retail). cpi_food_yoy 3,5813 → 1,7994, cpi_bev_yoy 4,3975 → 4,3044, cpi_health_yoy 1,7498 → 1,7902, cpi_housing_yoy 6,4961 → 6,4288. retail-wi-data dừng ở 2026-10 nên không đối chiếu được 2026-11.
- Đề xuất: Xác nhận số NSO 2026-11; chỉ ghi nhận.
- Tự sửa được: không

### DC-25 (low)

- File: `data/rubber/policy.json`, `data/oil/refinery/refinery_outages.json`, `data/port/corridors/*.json`, `data/plastic/policy.json`
- Vấn đề: asof/last_updated gần hơn nhiều so với sự kiện mới nhất bên trong (danh sách sự kiện, không phải chuỗi).
- Bằng chứng: refinery_outages last_updated 2026-12-08 vs sự kiện mới nhất 2024-04-14; port/corridors/hcm.json as_of 2026-11-30 vs điểm mới nhất 2025-08-13; central.json 2026-05-09; hiepphuoc.json 2026-06-03; plastic/policy.json as_of 2026-12-02 vs 2026-01-01; power-cycle-research.json asof 2026-12-09 vs 2026-10-01. Chuỗi tiêu chuẩn (series có records) nhất quán: chỉ lệch ở seafood-public pangasius_wi và pangasius_fry_wi (latest_observation 2026-11-27 vs bản ghi cuối 2026-12-04).
- Đề xuất: Khai báo ngày dữ liệu mới nhất thật (data_through) cạnh ngày kiểm.
- Tự sửa được: không

### DC-26 (low)

- File: `Nhua/app/plastic-config.js`, `data/cycle/plastic.json`
- Vấn đề: Số liệu hardcode trong plastic-config.js lệch nhẹ so với chuỗi tháng cùng nguồn.
- Bằng chứng: chNhImport nhập khẩu chất dẻo (nghìn tấn): hardcode 2022=7116,9, 2023=6814,3, 2024=8426,8, 2025=9657,6, 10T/2026=7996,5; cycle resin_import_vol cộng tháng: 7113,0 / 6836,0 / 8433,8 / 9657,5 / 8001,4 (lệch 0,05-0,3%). Cột 10T/2026 đặt cạnh cả năm 2025 (khác độ dài kỳ, có nhãn). KPI fixed "6,94 tỷ USD 10T/2026 +12,7%" không có chuỗi gốc trong data/.
- Đề xuất: Nối chart với chuỗi data thay vì hardcode; hoặc ghi ngày/vintage.
- Tự sửa được: không

### DC-27 (low)

- File: `*/app/valuation-history-chart.js`, `Dau-khi/app/oil-valuation.js`
- Vấn đề: Chart lịch sử định giá cắt dữ liệu P/E>60 và P/B>10 (hiển thị, đã ghi chú).
- Bằng chứng: CAP={pe:60,pb:10} ở assets/valuation-history-chart.js:15, 25 trang, và oil-valuation.js:13; clean() trả null cho v<=0 hoặc v>CAP (dòng 35). Chú thích trên chart "Bỏ giá trị ≤ 0 (lỗ), P/E trên 60, P/B trên 10" (dòng 45).
- Đề xuất: Không cần sửa; ghi vào danh sách review (cắt dữ liệu có thể che đoạn định giá cao).
- Tự sửa được: không

## Danh sách review (không đề xuất bỏ)

- Chart lịch sử định giá cắt P/E>60, P/B>10 (DC-27): giữ, ghi chú đã có.
- 142 block id trong registry không tìm thấy bằng grep trong trang (DC-21): có thể sinh động.
- Đoạn đi ngang giá (DC-22): xác nhận từng chuỗi là giá quy định hay forward-fill.
- Không tìm thấy P/E, vốn hóa hardcode trong `<Trang>/index.html` (trang dùng placeholder "—" rồi nạp từ data); số hardcode nằm ở `app/*-config.js` (ví dụ Nhua/plastic-config.js, Thep/steel-dashboard.js:149 `vol`, Det-may/textile-dashboard.js:191/207/216, Van-tai-bien/shipping-dashboard.js:172/254): chủ yếu là dữ liệu tĩnh có nguồn, chỉ Nhựa được đối chiếu (DC-26). Các file còn lại chưa đối chiếu được vì không có chuỗi data tương ứng.
- Release manifest: 2.551 file trong data/site-release.json khớp sha256; mọi `?v=` trong 2.740 tham chiếu js/css khớp (không có drift cache-buster).

## Giới hạn

- Dò tự động chỉ bắt cặp chuỗi có >=6 kỳ trùng giá trị (>=50% trùng); chuỗi hai nguồn khác hẳn nhau sẽ không bị bắt.
- Không chạy trình duyệt; chưa xác nhận chart nào thực sự hiển thị bản nào (trừ các chỗ ghi file:dòng).
