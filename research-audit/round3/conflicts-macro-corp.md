# CONFLICT nhóm macro-corp (vòng 3)

Quy tắc: DECISIONS.md mục 3 (nguồn gốc chính thức > sàn/bảng giá chuẩn > nhà tổng hợp; bản thua giữ trong data làm đối chiếu). Không thu thập dữ liệu mới. Không đụng Bank/, Bao-hiem/, Chung-khoan/.

| Mục | Quyết định | Bản thắng (file:khóa) | Lý do theo quy tắc |
|---|---|---|---|
| DC-08 NSNN pub_inv, pub_inv_yoy | ÁP QUY TẮC | data/construction-public-data.json:blocks.macro.series.pub_inv, pub_inv_yoy (NSO, url biểu T11.2026 ngày 02/12/2026) | Public ghi nguồn NSO + url biểu gốc; Wi (indicator 76847) là nhà tổng hợp. Chu kỳ construction đã dùng public. Chuyển rebar-monitor (Thep) từ Wi sang public qua scripts/build_steel_rebar.py; tháng public chưa có thì giữ điểm Wi (không rút lịch sử). |
| DC-08 pub_inv_central/local | Không có nơi hiển thị dùng Wi | (đã public) | Dashboard Xay-dung/VLXD đọc CONSTRUCTION_PUBLIC. |
| DC-08 pub_inv_moc (14,67 vs 3.367,78 tại 2025-02) | skip | | Hai bản khác cấp độ (public ~10-15, Wi ~2.700-5.000, nghi khác định nghĩa/đơn vị); không chuyển. Cần người đối chiếu biểu NSO. |
| DC-08 bank-wi public_inv_m | skip | | Thuộc trang Bank (không đụng). |
| DC-09 cement_output (xi măng NSO) | ÁP QUY TẮC (không cần sửa chart) | construction-public-data.json:cement_output (2025-11 = 10,2227; 2026-10 = 11,3053; có 2026-11 = 11,6141) | NSO trực tiếp thắng Wi 82101 (2025-11 17,111; 2026-10 10,983). Chart VLXD/Xây dựng đã đọc public. Chu kỳ construction_materials (cement_output_nso, đến 2025-04, nguồn Wi 82101) KHÔNG đổi: hai bản lệch mức hệ thống 2019-2022 (Wi 11-14, public ~8) nên là khác định nghĩa/phạm vi, không cùng chuỗi; public còn có điểm lặp (2020-12 = 2021-01, 2021-12 = 2022-01). Ghi nhận, không xếp hạng cho chu kỳ. |
| DC-11/PH-04 iip_yoy, iip_ytd | ÁP QUY TẮC | data/pharma-public-data.json:blocks.macro.series.iip_pharma, iip_pharma_ytd (NSO, biểu T11.2026) | Chart sub-tab Sản xuất dược chuyển sang bản NSO; Wi giữ ở data/raw/wi. 2026-10 yoy 43,30001 -> 49,63. iip_ytd tháng 1 hết lệch yoy (2020-01 -4,6 -> 8,54; 2021-01 24,0 -> 22,61; 2022-01 -3,6 -> 8,76; 2023-01 -4,2 -> -12,65; 2024-01 26,07 -> 50,71; 2019-01 -12,2 -> -9,68; 2025-01 -29,05 -> -28,65; 2026-01 23,41 -> 21,81). Sửa dữ liệu: builder scripts/build_pharma_production.py (PUBLIC_WINS). |
| PH-07 import_api, import_drugs (Hải quan vintage) | ÁP QUY TẮC | pharma-public-data.json:import_api, import_drugs (Hải quan, thống kê XNK tháng) | 52 tháng import_api lệch >1e-4 (vd 2019-02 23,7 -> 23,8412; 2025-10 42,2024 -> 41,4282; 2026-11 thêm 35,6734); import_drugs 2026-07..09 lệch nhỏ. Chuỗi chu kỳ data/raw/cycle/pharma/series/import_api_usd.json lấy lại từ pharma-production (nguồn ghi đúng), chạy sector_cycle_build.py pharma và sector_cycle_research.py pharma. Cơ cấu theo nước (Trung Quốc, Ấn Độ) vẫn là WiData bảng 64 (public không có); "khác" = tổng Hải quan - 2 nước, không có tháng nào âm (bỏ 0 tháng). Nhãn chart đổi: tổng nhóm Hải quan, theo nước WiData. |
| PH-06 BHYT 2025 (pharma-care vs pharma-social) | ÁP QUY TẮC (cùng gốc BHXH, thay ước bằng số đã công bố) | data/pharma/social/kcb-demand.json (kcb_visits 195,1; kcb_cost 166,4 nghìn tỷ; công bố 17/04/2026, actual) | pharma-care có số ước đăng 01/2026 (195,5; 161.628). Cả hai đều là báo dẫn BHXH VN nên không xếp hạng được theo loại nguồn; chọn bản công bố sau, trạng thái actual, khớp mức tăng 16,43% so 142.985. Bản ước giữ trong data/pharma/care/health-insurance.json với series_id visits_prior_estimate, cost_claimed_prior_estimate. Chart duoc-c-115/116 hiển thị 195,1 và 166.400 (hết nhãn ước). |
| TPCP 10N HNX vs Wi 234526 | not_conflict (đã đúng) | data/insurance-public-data.json:gbond (HNX par yield 10N) | Chart Bao-hiem chỉ đọc bản HNX, nhãn ghi HNX. Bản Wi (hằng ngày, khác phương pháp) không trang nào tiêu thụ; giữ. Không sửa (Bao-hiem/ không đụng). |
| KCN CBRE Q3/2026 (99,0+40,0 vs 101+39) | skip | | 99,0/40,0 là phần dư của 9T "~450" / "~613" trừ Q1-Q2 số hóa (sai số ±1 ha, làm tròn); 101 là "hơn 101 ha" báo chí, chưa rõ phạm vi Bắc hay cả nước. Chênh 1-2 ha nằm trong sai số, nguồn 101 không đủ thông tin xếp hạng. Giữ nguyên. |
| KCN FDI 2023 (HSC 39,4 vs 36,6) | skip | | 36,6 là cộng 12 tháng của chuỗi FIA qua WiData (suy từ lũy kế); 39,4 là HSC dẫn NSO/FIA. Cả hai là nhà tổng hợp, không có bản gốc FIA trong repo. Giữ nguyên, chú thích CONFLICT đã có. |
| Vận tải biển LNST VTO (79,6 vs 109,4), PVT (1.066 vs 1.093,8) | skip | | Báo chí/CafeF với VNDirect finfo, đều tổng hợp; không có BCTC gốc trong repo, định nghĩa (hợp nhất/mẹ) chưa xác minh. Giữ cả hai như hiện có. |
| Cảng biển SGP "LN 481" vs LNST 385,12; DVP LNTT 460 vs LNST 273,6 | not_conflict | | Khác chỉ tiêu (LNTT vs LNST); 385,12 / 0,8 = 481,4 nên SGP khớp nếu 481 là LNTT (chưa xác minh). Sửa chú thích Cang-bien/index.html (ô "Lưu ý dữ liệu" bảng cg-30) thành "khác chỉ tiêu, giữ cả hai". Số không đổi. |
| DC-12 household_deposits public vs Wi 265987 | not_conflict | | Khác định nghĩa: SBV "Tiền gửi của dân cư" thô vs Wi "(điều chỉnh)". Chart Bán lẻ (chCredit) đã ghi NHNN đổi phương pháp từ 10/2025 và cột YoY ghi "WiData, cùng cơ sở". Không trộn trong cùng chuỗi. |
| DC-12 deposits_total | not_conflict / skip | | realestate-public và realestate-wi trùng nhau (2025-01 14.621.852,2); phần lệch là bank-wi/cycle bank (trang Bank, không đụng). |

## Trước -> sau (giá trị đổi do chọn bản)

- pub_inv (rebar-monitor.js): 60 tháng đổi nhẹ khi đổi nguồn Wi -> NSO, thêm 2018-01 (16.615,158) và 2026-11 (129.254,557). Lệch >0,5: 2019-01 17.141,319 -> 17.246,869; 2019-02 14.271 -> 13.078,821; 2020-01 18.796 -> 18.655,528; 2021-10 44.643,893 -> 42.341,901; 2023-12 81.203,615 -> 77.347,515; 2025-02 37.693,254 -> 37.928,207; 2026-10 121.637,84 -> 122.182,835 (danh sách đầy đủ 43 tháng lệch >0,5 sinh bằng script, xem git diff data/steel/rebar/rebar-monitor.js).
- pub_inv_yoy: 94 -> 95 điểm; 2026-10 23,7 -> 35,34; 2025-02 35,68 -> 41,10; 2024-12 6,37 -> 11,68; 2023-12 22,01 -> 17,29; 2020-01 9,65 -> 8,17; thêm 2026-11 28,99. Tháng public thiếu (vd 2019-02..) giữ điểm Wi.
- pharma iip_yoy 2026-10: 43,30001 -> 49,63. iip_ytd: 48 tháng (xem trên).
- pharma import_api: 106 -> 107 điểm (thêm 2026-11 = 35,6734), 52 tháng đổi nhỏ (cả data/raw/cycle/pharma/series/import_api_usd.json).
- BHYT 2025: lượt 195,5 (ước) -> 195,1; chi phí 161.628 -> 166.400 tỷ.

## File sửa

- scripts/build_steel_rebar.py; data/steel/rebar/rebar-monitor.js
- scripts/build_pharma_production.py; data/pharma-production.json, .js
- Duoc/app/pharma-production.js (nhãn nguồn: SRC_CUSTOMS, SRC_CUSTOMS_WI, SRC_NSO)
- data/raw/cycle/pharma/series/import_api_usd.json; scripts/cycle_configs/pharma.py (nhãn nguồn, "107/107"); data/cycle/pharma.json/.js, pharma-research.json/.js (build + research)
- data/pharma/care/health-insurance.json, derived.json; data/pharma-care.js (build_pharma_care.py); Duoc/app/pharma-care.js (info bỏ chữ cứng "Năm 2025 là ước")
- Cang-bien/index.html (chú thích cg-30)

## Chữ bị thay (content log)

- Duoc/app/pharma-production.js: SRC_CUSTOMS cũ "Hải quan qua WiData" -> "Hải quan (số liệu tháng đã công bố; tháng chưa có lấy từ WiData)"; SRC_NSO cũ "Cục Thống kê (NSO) qua WiData" -> "... (biểu tháng đã công bố; tháng chưa có lấy từ WiData)". Chart cơ cấu theo nước dùng nhãn mới "Hải quan (tổng nhóm: bản công bố; theo nước: WiData bảng 64)". Khôi phục: git checkout file.
- Duoc/app/pharma-care.js info duoc-c-115/116: "Năm 2025 là ước của BHXH." -> "Kỳ ghi (ước) là số ước của BHXH, chưa phải số chính thức." (nhãn (ước) lấy động từ data_status).
- Cang-bien/index.html ô "Lưu ý dữ liệu": câu "Hai chỗ lệch với consensus ..., chưa chọn số nào: ..." -> câu mới "Hai chỗ khác chỉ tiêu ... giữ cả hai ..." (số SGP/DVP giữ nguyên).
- scripts/cycle_configs/pharma.py: source "Tổng cục Hải quan qua WiData" -> "Cục Hải quan (bản công bố hằng tháng; tháng chưa có lấy từ WiData)".

## Kiểm thử

- pytest: test_cycle_pharma, test_pharma_production, test_pharma_care, test_pharma_social, test_cycle_construction, test_cycle_construction_materials, test_construction_policy, test_steel_policy: 58 passed. node tests/pharma-production.test.cjs ok. node --check Duoc/app/pharma-production.js, pharma-care.js, Thep/app/steel-rebar.js ok.
- Playwright (cổng 9202, Chromium): Thep, Duoc, Cang-bien không có console error/pageerror. Thep canvas 48, Duoc 76 (sub-tab Sản xuất dược dựng 11 canvas; Dịch vụ y tế duoc-c-115/116 vẽ), Cang-bien 86. Không đo trước khi sửa vì đã sửa trước khi đo; đối chiếu bằng số tuyệt đối 0 lỗi.
- Chưa chạy prepare_release.py nên cache-bust ?v= trong Duoc/index.html và Thep/index.html chưa cập nhật (handoff).
