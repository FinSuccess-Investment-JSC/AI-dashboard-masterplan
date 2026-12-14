# HANDOFF BACKLOG (vòng sau)

Việc agent không tự làm vì ngoài phạm vi sở hữu, cần dữ liệu mới, hoặc cần người dùng quyết. Gộp từ kết quả agent đợt 2 (11/12/2026).


## fix:Chung-khoan

- assets/site-navigation.js:161-181: URL Vercel, 10 CK_CODES hardcode, nhúng iframe (CK-03, CK-07)
- data/sector-intel/sector-intel.json: kiểm cách gộp P/E vs P/B CTCK (CK-04), dùng chung nhiều ngành
- assets/valuation-backtest.js và research-layout.js: khung P/B-ROE và ghi chú thiếu doanh thu/LN (CK-05, CK-08), dùng chung
- Audit chart ck.html/dn.html cần làm ở repo bank-dashboard
- Tab Chu kỳ/ROE cho CTCK cần nguồn dữ liệu được duyệt

Chưa sửa:
- CK-01 stub: nội dung ở repo ngoài
- CK-02 thiếu tab Chu kỳ: cần dữ liệu mới, cấm
- CK-03 lệch phạm vi 10 vs 43 mã: nằm ở site-navigation.js dùng chung
- CK-04 P/E vs P/B (ROE ngầm ~5.3%): sector-intel dùng chung
- CK-05 khung P/B-ROE: valuation-backtest.js dùng chung, không có data
- CK-06 fundamental score rỗng: không có dữ liệu
- CK-07 URL Vercel/10 mã hardcode: site-navigation.js dùng chung
- CK-08 thiếu doanh thu/LN toàn ngành: không có dữ liệu

## fix:Thuy-san

- Agent Ca-tra/Tom: TS-01, 05, 07, 08, 09, 14, 17, 19 trong Ca-tra/app/seafood-dashboard.js, Ca-tra/index.html, Tom/app/seafood-dashboard.js, Tom/index.html (chi tiết trong research-audit/sectors/Thuy-san.changes.md).
- Điều phối viên: gộp research-audit/mapping/seafood.Thuy-san.json vào scripts/cycle_configs/seafood.py; xử lý TS-02, 06, 11, 12, 15, 18 (config/builder/sector-cycle.js) rồi chạy lại sector_cycle_research.py.
- Người dùng: cho phép http.server cổng 8930 nếu muốn QA trình duyệt.

Chưa sửa:
- Chưa sửa finding nào (TS-01..TS-19). Thuy-san/index.html chỉ là trang chọn, không có Thuy-san/app/; mọi finding nằm ở Ca-tra/, Tom/, data/seafood-*, data/cycle/seafood*, scripts/cycle_configs/seafood.py (ngoài phạm vi sở hữu hoặc dùng chung).
- Chưa đo trước/sau, chưa chụp ảnh, chưa đếm chart: lệnh chạy python http.server cổng 8930 bị bộ phân loại quyền từ chối.
- TS-03 (MPC) và TS-04 (hai phiên bản giá cá) là CONFLICT, giữ nguyên.

## shared:si

- scripts/build_sector_smoothing_backtest.py:609,673 (ngoài sở hữu): vẫn ghi 'giá điều chỉnh price-return'; nên đổi theo cùng nhãn adClose.
- Điều phối viên: refresh hash ?v= trong Sector-Intelligence/index.html khi release (không chạy prepare_release); SI chạy lại build hàng tuần sẽ cập nhật return_basis trong JSON.
- T01 phía Chu kỳ/Backtest, T03/T05/T08/T13 và T11 phần Operating momentum vs Earnings confirmation ở Điện/Chu kỳ: thuộc file dùng chung hoặc agent ngành, chưa đụng.
- Nếu muốn đổi excess SI sang hiệu điểm %: làm riêng, chạy lại build_sector_intel.py + backtest, so sánh trước/sau toàn bộ rs_score/rot_state/signals.

Chưa sửa:
- Chưa đổi công thức excess SI sang hiệu điểm %: rs_score, quadrant (buffer 1%), tín hiệu và backtest SI đều dựng trên tỷ số; đổi cần dựng lại toàn bộ data/sector-intel + backtest và chưa kiểm tái lập offline. Ghi CONFLICT Q-11 vs SPEC mục 5 trong GLOSSARY.
- Chưa cho SI đọc percentile PIT từ data/valuation-backtest (chưa có dữ liệu khớp rổ); chỉ gắn nhãn 'chưa PIT'.
- Chuỗi 'method' trong data/sector-intel/sector-intel.json (valuation, return_basis) giữ nguyên bản commit, chỉ đổi khi chạy lại build hàng tuần.
- Hub index.html: không có thuật ngữ nào trong phạm vi nên không sửa.
- Không có chữ/bảng nào bị xóa nên không có content log.

## fix:Cang-bien

- scripts/ & app/sector-cycle.js (chung): nhãn regime 'down' thành 'Chậm lại so kỳ trước' kèm tăng trưởng còn dương; dòng divergence vận hành vs lợi nhuận; cảnh báo pha theo USD; link 'Xem chart gốc' đọc source_chart (builder chưa chép, điều phối viên build lại)
- data/valuation-backtest/port.json, app/valuation-backtest.js: nhãn 'Cảng và kho bãi 12 mã', n=0 vùng P0-10
- data/port-public-data.json: bổ sung NK 01/2025 khi có dữ liệu. Lưu ý audit F03 đợt 1 ghi +46,2% nhưng tái lập chỉ ra +34,8% (10 tháng, loại tháng 1)
- Quyết định nạp catalyst-board.js trên Cang-bien để hiển thị PORT_BRIEF; điền data/sector-assessment/port.json
- CONFLICT chưa chọn: SGP plan LN 481 vs LNST 385,12; DVP LNTT 460 vs LNST 273,6 (data/consensus-port.js); XNK Q3 29,6% vs 35,7%
- LINK_DESIGN mục 1: bảng mẫu gắn overseas_freight với chFbx/cg-15 là sai, đúng là chSea/cg-14; sub-pane runtime là of-mt2-volume và of-mt2-freight
- data/cycle/port-research.* chỉ đổi built_at, điều phối viên chạy sector_cycle_research.py cuối đợt

Chưa sửa:
- F01: thiếu NK 01/2025, cần dữ liệu mới (chỉ ghi gap vào meta_notes)
- F02: hiển thị cảnh báo pha theo USD cạnh pha cần sửa sector-cycle.js (chung)
- F06, F07: nhãn rổ 12 mã backtest và percentile n=0 nằm ở valuation-backtest (chung); ba P/E giữ CONFLICT
- F08: bảng cg-30 giữ số 6T, chỉ thêm chú thích CONFLICT SGP/DVP
- F13, F14: nhãn regime và dòng divergence cần sửa sector-cycle.js (chung)
- F15: PORT_BRIEF chưa hiển thị (catalyst-board.js chưa nạp), sector-assessment/port.json còn rỗng
- F16: XNK Q3 29,6% vs 35,7% CONFLICT
- F18: phase_backtest do sector_cycle_research.py
- F20: mã chBdi chết giữ nguyên; chTrade chưa thêm đường tổng/YoY (chart xếp chồng, sẽ đếm đôi)

## fix:Bat-dong-san-KCN

- Build lại chu kỳ kcn sau khi builder chép source_chart/transform_note: python -X utf8 scripts/sector_cycle_build.py kcn (JSON hiện chưa có hai trường này; config đã sẵn)
- Bat-dong-san-KCN/app/sector-cycle.js (+ assets/sector-cycle.js): chip top_share>0,5 cạnh pha lợi nhuận (F05), đoạn diễn giải phân kỳ pha FDI vs lợi nhuận (F07), câu 'chưa có bằng chứng thống kê; chỉ mô tả' cạnh pha và định giá (F10), cờ outlier TP.HCM cạnh pill fdi_registered_ttm (F01)
- Điều hướng cycle-link: chart kcn-de-iip nằm trong details.kc-fold đóng mặc định, cần mở; chart dựng động chỉ có block-id, sub-pane id mt2-pp-demand
- Bat-dong-san-KCN/app/valuation-history-chart.js (F17): ghi số ngày P/E bị ẩn (>60 hoặc null) và ngày dữ liệu P/E 30/11
- Chủ sở hữu quyết: điền data/sector-assessment/industrial.json (F16), thống nhất 3 rổ cổ phiếu và pane mồ côi mt3/mt4/mt6 (F15), chọn giá trị CBRE Q3/2026 và FDI 2023 (CONFLICT)
- tests/test_kcn_parks.py::test_build_check lỗi UnicodeEncodeError cp1252 nếu không đặt PYTHONUTF8=1 (có sẵn từ trước, không do thay đổi này)

Chưa sửa:
- F05 chip 'do 1 mã chi phối' pha lợi nhuận: nằm trong sector-cycle.js dùng chung
- F07 đoạn diễn giải phân kỳ pha FDI vs lợi nhuận và chỉ báo lấp đầy/giá thuê: cần sector-cycle.js hoặc chỉ báo mới
- F10 câu 'chưa có bằng chứng thống kê' cạnh pha/định giá: sector-cycle.js dùng chung
- F12 role leading vs coincident trong file series: giữ nguyên (CONFLICT), chỉ ghi note
- F15 pane mồ côi mt3/mt4/mt6 và 3 rổ cổ phiếu: cần xác nhận của chủ sở hữu
- F16 sector-assessment rỗng: cần chủ sở hữu duyệt
- F17 ngày P/E và số ngày P/E bị ẩn: valuation-history-chart.js dùng chung
- F01 chuỗi FDI chế biến chế tạo theo tháng: cần dữ liệu mới
- F03 chart gốc cho fdi_mach_import, fdi_activity_z, pmi_mfg: không có chart
- CONFLICT giữ nguyên: CBRE Q3/2026 99,0+40,0 vs 101+39; FDI 2023 39,4 vs 36,6; FDI CBCT 24,19 vs 25,2
- Gợi ý tinh gọn C1, C2, C4 không thực hiện (bảng doanh nghiệp/dòng có nguồn/không có câu trùng rõ ràng)

## fix:Nong-nghiep

- Điều phối viên: build lại data/cycle/agri.json sau khi builder chép source_chart/transform_note (đã có trong scripts/cycle_configs/agri.py, dạng mảng cho rice_vn5_wb và urea_wb); chạy prepare_release.py để cập nhật ?v= của agri*.js trong Nong-nghiep/index.html; chạy sector_cycle_research.py cuối đợt
- Agent UI chung (sector-cycle.js, sector_cycle_build.py): F03 ẩn nhãn pha quý khi no_phase + npat_yoy_ex_top; F07 nhãn 'giả thuyết chưa xác nhận'; F16 'sơ bộ' cạnh g3 tháng cuối
- Agent valuation (peer-valuation.js, valuation-history-chart.js, valuation-backtest.js): F01 danh sách mã + trọng số rổ cạnh P/E, biến thể ex-GVR; F15 nhãn 'chưa đủ bằng chứng' cạnh percentile
- Analyst: data/sector-assessment/agri.json (F11 catalyst Robusta T11 -30% yoy, F14 Đánh giá ngành placeholder)
- CONFLICT cần quyết định: quy ước nhãn/known ONI (NOAA); giá gạo WB vs FAO; MAE làm tròn vs Hải quan 10T/2026
- Dữ liệu dùng chung với Phân bón (wb_rice_vn5, wb_urea, noaa_oni) không sửa

Chưa sửa:
- F01 (P0): headline P/E rổ nặng cao su nằm trong peer-valuation.js, file dùng chung: handoff
- F02 (P0): chỉ partial, thêm dòng phạm vi; không đổi default bộ lọc (sugar/rubber) vì đổi hành vi bộ lọc
- F03, F07, F16: nằm trong sector-cycle.js / sector_cycle_build.py dùng chung: handoff
- F04: ONI known nghi look-ahead, không xác minh được offline: CONFLICT, chỉ ghi hạn chế
- F06, F08, F09, F11, F13, F17: partial (ghi chú/đối chiếu, không đổi nguồn cầu nối, không tách trục phụ, không sửa catalyst analyst)
- F14, F15: cần analyst / file valuation dùng chung
- F22: chưa có số tỉnh trong repo, không mock
- Bước 5 tinh gọn chữ/bảng: gần như không làm (chỉ thay số cứng); ứng viên ghi trong content log
- Builder chưa chép source_chart/transform_note nên data/cycle/agri.json chưa có hai trường; ?v= trong index.html chưa đổi

## fix:Ca-tra

- scripts/cycle_configs/seafood.py: gộp source_chart/transform_note từ research-audit/mapping/seafood.Ca-tra.json (cộng Tom, dùng mảng và page); sửa note us_pang_fillet_value thành 'xuất xứ Việt Nam'; ghi chú chuỗi bậc thang, supported nhờ proxy toàn ngành, ước tính 2026-11; rồi chạy builder và sector_cycle_research.py
- Đối chiếu soymeal_usd IMF/FRED 2026-09/10 với CBOT (CONFLICT); nếu IMF sai thì loại điểm và dựng lại chu kỳ
- data/seafood/news.json (dùng chung Tom): sửa topic feed_cost (biên hẹp do giá cá trái dấu kiểm định) và giá 38.000-38.500
- sector-cycle.js (chung): cờ lặp/ước tính trên tooltip, ghi chú tập trung rổ dưới q-npat, ghi chú proxy, thông báo view Tôm; có thể bỏ pang-audit-notes.js phần cycleNote nếu gộp câu kết luận vào đó
- scripts/build_pangasius_chain.py và build_pangasius_overview.py: thống nhất nguồn giá tuần (chain.js tháng 12/2025 trống, overview.js có 31,5/33,0)
- scripts/run_valuation_backtest.py: thêm P/E rổ cá tra (VHC, ANV, IDI)
- Khi chạy prepare_release.py: pang-audit-notes.js đang dùng ?v=20261211 tạm; đối chiếu MPC doanh thu bất thường với BCTC gốc

Chưa sửa:
- F01 P0: CONFLICT khô đậu IMF 488,26 vs CBOT 383,6 USD/t giữ nguyên, không có FRED trong repo để chọn nguồn
- F04: thống nhất 4 định nghĩa giá cá, nguồn tuần chain.js/overview.js, news feed_cost (script/data dùng chung)
- F05, F07, F10, F13, F15: cần sửa sector-cycle.js hoặc config seafood (file chung/ngoài sở hữu)
- F06: mapping đã viết, chưa triển khai UI nút 'xem chart gốc'
- F09 (news.json feed_cost), F11 (P/E riêng VHC/ANV/IDI), F12 (note us_pang_fillet_value trong seafood.py), F19 (GMI không kiểm sâu)
- F16: không cần sửa vì ts-10..17 đã bị gỡ khỏi DOM lúc chạy

## fix:Dien

- Agent cyclelink, Dien/app/power-cycle.js: F-07 ghi chú GSO vs EVN dưới chart output; F-11 đổi nhãn 'dẫn dắt' của ONI/nước về (đồng thời, không dẫn dắt); F-13/F14 known FMP 2023-24 -> 2025-02-10 và đưa fmpYears vào data/; Cycle F09 nhãn ONI tháng giữa mùa; F-17 định lượng đếm chồng; regText 'suy yếu' -> 'giảm tốc' khi g3>0; chip Bức xạ trỏ dien-solar-potential; chip Mưa/Nguồn cung khí deep-link sang Bức tranh
- Chủ file dùng chung: valuation-backtest.js, valuation_*.py, cycle_engine.py cho F-02 (rổ 20 mã), F-03 (hiển thị pe_norm), F-10 (regime xác nhận trong ma trận)
- Chủ power-backtest*.js: thêm câu kết luận động ở mục 06 (NAV sớm 130,3 < mua-giữ 283,9 < VN-Index 306,6; 14 sự kiện; downturn +2,15 đ.p. n=6 vs upturn +4,47 n=7)
- Điều phối viên: chạy lại run_power_cycle_research.py cuối đợt nếu cần đồng bộ research json; data/power-cycle.json có thêm phases.stable do cycle_engine hiện hành
- Quyết định người dùng T03: Điện dùng ngưỡng pha cố định 1% khác 25 ngành dùng deadband MAD
- Quyết định CONFLICT: GSO vs EVN điện sản xuất; ICE Feb27 vs Yahoo JKM; P/E VBT vs cycle; thủy điện 9T lũy kế tháng vs bản tin ngày

Chưa sửa:
- F-02 rổ định giá 20 mã (P0): thuộc valuation-backtest dùng chung
- F-03 P/E percentile 0 trên LNST đỉnh: cần sửa valuation-backtest.js dùng chung
- F-07, F-11, F-13/F14, F-17, Cycle F09: nằm trong power-cycle.js (cấm sửa)
- F-10 pha nhiễu: cần cycle_engine.py/valuation_backtest.py dùng chung; logic pha giữ nguyên (T03)
- F-16 assessment rỗng: cần người duyệt luận điểm
- F-19 gió/IIP 2026-11: không có dữ liệu mới để soát
- Cycle F01 (P0) câu kết luận mục 06: nằm trong power-backtest*.js ngoài phạm vi sở hữu rõ
- F-01 builder lọc báo cáo trước kỳ BCTC: cần quyết định phương pháp, chưa sửa
- CONFLICT chưa chọn: GSO vs EVN, ICE vs Yahoo JKM, P/E VBT vs cycle, thủy điện 9T 68,48 vs 64,98

## fix:Sugar

- sector-cycle.js (SUG-04): thêm m/m và so đỉnh 3 tháng cạnh nhãn YoY "Tăng tốc" (ICE m/m -3,5% khi YoY +21,7%)
- scripts/sector_cycle_build.py, cycle_engine.py (SUG-06, SUG-17): min_base cho npat_yoy (2020Q2 +9094%); thống nhất ngày known 2026Q3
- Sugar/app/valuation-backtest.js (SUG-02, SUG-12): caption rổ 5 mã, nhãn "chỉ mô tả" đầu sub-tab Định giá
- Sugar/app/catalyst-board.js và data/sector-assessment/sugar.json (SUG-13)
- Điều phối viên: chạy lại sector_cycle_research.py và prepare_release.py để cập nhật ?v= cho file đã sửa
- data/daily-data.js (dùng chung): sugar_vn_balance 24/25 đổi so các số cứng cũ (nhập 841 -> 973, tiêu thụ 2022 -> 2099)
- sector-runtime.js:420 (chung với Dau-khi): còn "426 nghìn tấn" trong khối monitor, hiện không hiển thị

Chưa sửa:
- SUG-04: cần sửa sector-cycle.js (dùng chung)
- SUG-06: min_base cho npat_yoy nằm ở sector_cycle_build.py (dùng chung)
- SUG-12: nhãn "chỉ mô tả" cho Định giá nằm ở valuation-backtest.js (dùng chung)
- SUG-13: nạp catalyst-board và điền sector-assessment/sugar.json
- SUG-17: thống nhất ngày known 2026Q3 ở builder/adapters (dùng chung)
- SUG-02: caption rổ ở Định giá/backtest và rổ mặc định chưa đổi
- Không đổi nhãn role leading ở UI
- Chưa thêm ENSO/tồn kho TG làm chỉ báo chu kỳ
- CONFLICT giữ nguyên: HFCS 2023* 247,2 vs 231,9; diện tích mía 189,36 vs 192,66 và 152 vs 128,7
- Bước tinh gọn chữ/bảng lặp (step 5) chưa làm, ghi lý do trong content log

## fix:Tom

- scripts/cycle_configs/seafood.py: gộp research-audit/mapping/seafood.Tom.json (source_chart page:Tom, transform_note); T01 cờ divergence tôm vs ngành; T13 chú thích chu kỳ cầu XK; T10 data_status
- Tom/app/sector-cycle.js (dùng chung): T19 ẩn nút phân ngành Cá tra trên Tôm; T12 cờ mẫu 3 mã MPC chi phối. Lưu ý sector-cycle.js đang CRLF, có thay đổi chưa commit của điều phối viên
- data/raw/cycle/seafood/series/soymeal_usd.json + data/seafood-public-data.json: kiểm FRED PSMEAUSDM 2026-09/10 (cần dữ liệu mới)
- data/company-quarterly.json vs data/seafood-financials.json: chốt nguồn FMC Q1-Q2/2026
- data/sector-assessment/shrimp.json: analyst điền; catalyst-board.js chưa nạp
- scripts/build_shrimp_market.py + Tom/app/shrimp-market.js: thêm đường HTS 1605 (ts-70), bột cá (ts-74) khi có đợt sau

Chưa sửa:
- T01 pha Tôm theo toàn ngành: cần sector-cycle.js/seafood.py (dùng chung)
- T02 dữ liệu IMF vs CBOT: CONFLICT, không sửa series
- T04 FMC Q1-Q2 hai bản số: CONFLICT, chỉ ghi chú
- T09-T11 thêm đường HTS 1605/bột cá/nối Cà Mau 2022-23 vào chart: cần sửa shrimp-market.js + data, để sau
- T12, T13, T19: thuộc sector-cycle.js/seafood.py dùng chung
- T14 đánh giá ngành rỗng: shrimp.json do analyst nhập qua sheet, catalyst-board.js dùng chung không nạp

## fix:Bank

- Bank/app/research-layout.js (dùng chung): Methodology dòng ~178 ghi NPL = nhóm 3-5/dư nợ cho vay, cần nêu 2 định nghĩa; câu gap trái phiếu 'tháng 9/2026 và cơ cấu ngành' lỗi thời
- Bank/app/financial-comparison.js (bản chép chung 24 trang): nhãn kỳ FY2025 vs TTM Q2/2026 ngay trong bảng
- Gắn tab Chu kỳ cho Bank qua assets/sector-cycle.js (BANK-01/10/11): hiển thị g3 và phân vị cạnh nhãn pha, cảnh báo bằng chứng yếu; data/cycle/bank* chưa trang nào nạp
- Quyết định sản phẩm: thêm host cho block omo, bonds-macro, macro, forecast, news hay không
- Dữ liệu cần làm mới (đợt sau): Wi bank-ratios Q3/2026, tín dụng/huy động T9, sector_daily định giá sau 08/10/2026 (scripts/build_bank_wi.py)
- data/cycle/bank-research.js|json đang bị sửa bởi tiến trình khác trong worktree, không phải agent này; điều phối viên chạy lại sector_cycle_research.py cuối đợt
- Merge thủ công: file bank-wi.js và bank.py giữ LF (đã sửa CRLF do ghi trên Windows)

Chưa sửa:
- BANK-01 (tab Chu kỳ): cần sector-cycle.js dùng chung và quyết định iframe/Vercel
- BANK-05: mã sửa hero/global-gap/#coverage-count dormant vì các phần tử này không còn trong DOM; 5 block Wi vẫn không host (người dùng đã bỏ tab 5 ngày 25/11)
- BANK-13: thêm chỉ báo sẽ đổi họ Holm của kiểm định hiện có, không an toàn
- BANK-19: evidence TT14/TT25 cần nguồn mới
- BANK-06/08/09/10/11/15/16/17: chỉ sửa một phần trong phạm vi sở hữu, phần còn lại ở handoff
- Gộp khối chữ giới hạn dữ liệu và gập 5 thẻ trống: không làm (đổi layout/cảnh báo phương pháp), ghi trong content log
- Một số hằng số cứng còn lại (KBNN 413 -> 574 nghìn tỷ, EIB 1-7/2026) chưa đối chiếu

## fix:Bat-dong-san

- sector-cycle.js: ẩn p khi insufficient (RE-20); ghi chú n=11, 4/11 ngoài BCTC, VHM chi phối (RE-10); đường ngoại trừ VHM (RE-12)
- valuation-backtest.js: ngày as-of cạnh P/E, P/B, ghi trailing và VHM ~73% (RE-13)
- data/cycle/SCHEMA.md: nới giới hạn 4-8 chỉ báo để thêm tồn kho/hấp thụ HN/giá HN từ moc_quarterly.json, hn_series.json (RE-02/09)
- Builder chu kỳ: chép source_chart và transform_note của re.py; chạy lại sector_cycle_build.py re sau khi agent cyclelink sửa
- prepare_release.py: gắn ?v= cho <script src=../data/realestate-wi-data.js> mới thêm trong Bat-dong-san/index.html
- data/realestate-market/hn_series.json: price_unit HN Q1/2026 EXCLUDES Van Giang mâu thuẫn ghi chú (RE-16)

Chưa sửa:
- RE-01: chuỗi proxy tín dụng và nhãn: cần sửa sector-cycle.js / thêm chart gốc (một phần: đã ghi lý do trong mapping)
- RE-02, RE-09: thêm chỉ báo tồn kho/hấp thụ/giá vào Chu kỳ bị chặn bởi SCHEMA 4-8 chỉ báo (đã đủ 8)
- RE-04, RE-05: CONFLICT WiData vs HNX / hai vintage GDP lệch 1-3%, không có căn cứ chọn, giữ nguyên; không nối lịch sử GDP vì tạo bước nhảy YoY giả
- RE-10, RE-12, RE-20: sector-cycle.js dùng chung
- RE-13: valuation-backtest.js dùng chung
- RE-16: cần đối chiếu bản gốc CBRE, không thu thập mới
- RE-18: tin trễ cần dữ liệu mới; link catalyst-board.css để điều phối quyết
- Tinh gọn chữ lặp (content_candidates) không làm: không có chỗ details/tooltip an toàn, các câu mang số/cảnh báo riêng

## fix:Van-tai-bien

- Điều phối viên: chạy lại sector_cycle_research.py và prepare_release.py (cập nhật ?v= cho shipping-dashboard.js, ship-finance.js, index.html)
- VT-02: sector-cycle.js hiển thị pha vận hành và pha lợi nhuận cạnh nhau, cảnh báo tập trung npat_yoy_ex_top
- VT-08: sector_cycle_build.py thêm kiểm định trên sai phân/bỏ giai đoạn Hormuz
- VT-14: scripts/build_valuation_backtest.py thống nhất loại PVP; hiển thị P/E chuẩn hóa/P/B
- VT-17: sync Van-tai-bien/app/peer-valuation.js và 14 file khác với assets/
- Người dùng quyết: thêm chart GSCPI, nhập khẩu, BSI lịch sử (VT-07); chốt CONFLICT VTO/PVT 6T
- Lưu ý: ship.json sau builder có thay đổi validation pw_hormuz_tanker do direction -1; builder đã chép source_chart (do agent cyclelink sửa)

Chưa sửa:
- VT-02: hiển thị pha vận hành cạnh pha lợi nhuận cần sửa sector-cycle.js (dùng chung)
- VT-07: chưa thêm chart GSCPI/nhập khẩu riêng/BSI lịch sử; pw_hormuz_tanker, vn_imports, gscpi để trống source_chart (có lý do trong mapping)
- VT-08: kiểm định sai phân cần sửa sector_cycle_build.py (dùng chung)
- VT-09: CONFLICT VTO 6T 79,6 (CafeF) vs 109,4 (VNDirect), PVT 1.066 vs 1.093,8: giữ cả hai, không chọn
- VT-14: chưa hiện P/E chuẩn hóa/P/B, chưa thống nhất PVP với Chu kỳ
- VT-15: số snapshot 10/10/2026 khác (bảng TC, vt-82) giữ nguyên
- VT-17: đồng bộ app/ với assets/ là việc quy trình sync
- Ứng viên tinh gọn chữ C1-C3 không làm vì chữ mang số liệu độc nhất (đã ghi content log)

## fix:Det-may

- assets/sector-cycle.js và bản chép 25 gói: TX-04 đổi tên khu 03 cho Dệt may, TX-05 hiển thị g3 cạnh pha, TX-20 nhãn vintage, ẩn percentile/điểm cuối chỉ báo vn_garment_vol, hiển thị source_chart/transform_note
- assets/valuation-backtest.js: TX-12 nhãn 'Chưa đủ bằng chứng; 1 episode' cạnh percentile
- assets/catalyst-board.js + data/sector-assessment/textile.json: cần người dùng xác nhận luận điểm; catalyst có lịch (điều trần 25/01/2027, quyết định Mục 301 muộn nhất 11/03/2027, IP 28/02/2027)
- scripts/sector_cycle_build.py: TX-19 quy tắc cờ lặp số cho chuỗi làm tròn 2 chữ số
- Điều phối viên: chạy lại scripts/sector_cycle_research.py để có sensitivity.no_covid cho textile; chạy scripts/prepare_release.py để cập nhật ?v= cho Det-may/index.html và các file app đã sửa
- assets/chart-types.js: trục phụ cho chGarment (TX-17)

Chưa sửa:
- TX-04, TX-05, TX-20: nằm trong sector-cycle.js dùng chung (cấm sửa)
- TX-12: nhãn 'Chưa đủ bằng chứng' thuộc valuation-backtest.js dùng chung
- TX-13 phần luận điểm/catalyst: data/sector-assessment/textile.json cần người dùng xác nhận, catalyst-board là shared
- TX-15: thêm PSF/PTA/MEG vào kiểm định cần quyết định thiết kế (nhóm sợi chỉ 2 mã, views chỉ 'all')
- TX-17: trục phụ thật cho IIP cần chart-types.js (shared); TX-19: quy tắc cờ trong sector_cycle_build.py
- CONFLICT còn mở: số VITAS 35,72 tỷ (9T) so chuỗi Hải quan 30,26 tỷ; 'Mỹ khoảng 40%' (news, nền VITAS) so 45-46% (Hải quan); P/E rổ May (gồm GIL) so rổ 7 mã Chu kỳ
- CC-02 (gộp ev6/ev7) và CC-03 (thống nhất mốc ngày hero): không làm, chỉ gắn nhãn phạm vi / cần quyết định biên tập

## fix:Dau-khi

- Điều phối: build lại oil sau khi agent cyclelink sửa sector_cycle_build.py (dòng chép khóa) để data/cycle/oil.json có source_chart/transform_note; hiện builder cũ chưa chép (config đã có). File: scripts/cycle_configs/oil.py
- Điều phối: chạy lại sector_cycle_research.py oil cuối đợt (known pgv đổi; data/cycle/oil-research.* có diff không do tôi). Cần regime_flags/no_covid và thống nhất rổ giá với rổ LNST (DK-04): scripts/sector_cycle_research.py, data/cycle/oil-research.json
- Agent UI chung: sector-cycle.js s1 thêm 'Đối chiếu cơ bản' lấy world_balance/wti_curve và chú thích độ trễ pha (DK-05); hiển thị số quý dùng deadline (DK-14); tách revenue/npat và ex_top (DK-06): Dau-khi/app/sector-cycle.js, assets/sector-cycle.js
- Agent định giá: cảnh báo P/E thấp ở đỉnh lợi nhuận (P/E 7,36 percentile 0, EPS tăng >10% median 6T -0,4%) và trạng thái EPS cạnh bucket (DK-10): valuation-backtest.js, peer-valuation.js
- Người quyết định CONFLICT: chuẩn crack (gasoil 0,001% hay 0,05%S) và chuẩn Dubai (KNOC hay Pink Sheet), sau đó dựng lại sg_crack: data/raw/cycle/oil/extract_series.py, scripts/cycle_configs/oil.py
- Bổ sung chart giá khí nội địa Phú Mỹ ở mt2/Khí & LNG từ data/gas-supply.js để pgv_gas_price có chart gốc: Dau-khi/app/gas-lng.js
- Đối chiếu GAS 2026Q3 npat_parent > npat: data/oil-financials.json

Chưa sửa:
- DK-01 (CONFLICT): crack chu kỳ (RON92 + gasoil 0,05%S)/2 so với chart gasoil 0,001%S tách sản phẩm; không có căn cứ chọn nên giữ số, chỉ khai rõ biến thể (09/2026: 39,41 vs 43,20)
- DK-02 (CONFLICT): Dubai KNOC (crack) vvs Pink Sheet (chart) lệch lớn, chưa chốt chuẩn
- DK-05: đối chiếu cơ bản ở s1 cần sửa sector-cycle.js (file dùng chung)
- DK-10: cảnh báo P/E thấp ở đỉnh lợi nhuận cần sửa valuation-backtest.js/peer-valuation.js (dùng chung)
- DK-12: thêm chỉ báo PVT/PVS/PLX (tồn kho, BDTI, PVD cover) đổi cấu trúc và validation, chờ quyết định
- DK-15: không thêm mt15 vào ROUTES vì ROUTES cũng dựng nút tab, sẽ trùng nút do sector-cycle.js tạo
- DK-13 phần mảng brent24/ckD/ckG trong index.html: là fallback bị sector-runtime.js ghi đè, sửa lẻ một mảng sẽ lệch các mảng crack
- DK-09: đối chiếu GAS 2026Q3 npat_parent 4.576,5 > npat 4.569,0 chưa làm
- DK-07: chưa thêm chart giá khí nội địa Phú Mỹ ở mt2

## fix:Thep

- sector-cycle.js (chung): ghi chú pha-sản-lượng cạnh verdict, npat_yoy ex-HPG, divergence giá vs LNST (TH-02/03/19)
- Engine kiểm định: target ex-HPG; hạ role ore_spot/coal_spot (TH-03/04)
- data/consensus-steel.js + Thep/app/sector-consensus.js (chung): lọc báo cáo sau Q3, nhãn dự báo (TH-12)
- Thep/app/valuation-history-chart.js (chung): marker N/M (TH-20)
- Điều phối viên: chạy prepare_release.py (hash ?v= trong Thep/index.html) và sector_cycle_research.py steel
- Chốt nguồn: phiên bản NSO (TH-01), chuỗi than cốc (TH-06), thép thô policy vs Wi (TH-09)
- data/sector-assessment/steel.json: điền catalysts (TH-18)

Chưa sửa:
- TH-03: headline LNST ex-HPG và kiểm định target ex-HPG cần sửa file/engine dùng chung
- TH-12: consensus HPG (consensus-steel.js, sector-consensus.js dùng chung)
- TH-18: catalyst/Đánh giá ngành rỗng, cần nội dung mới
- TH-19: diễn giải phân kỳ giá cổ phiếu vs LNST (sector-cycle.js dùng chung)
- TH-20: marker N/M (valuation-history-chart.js dùng chung)
- TH-01/06/09 là CONFLICT, giữ nguyên chưa chọn nguồn
- Bảng th-60 vẫn hardcode, chưa sinh từ STEEL_FIN; không đổi role ore/coal

## fix:Bao-hiem

- Gọi lại Wi ratio_ins tách <=11 cột theo data/insurance-wi-contract.json rồi chạy scripts/build_insurance_wi.py; khi đủ cột, chClaimLines, chInvMix, đường BVH nhân thọ và độ nhạy BMI/MIG/BIC/VNR tự hiện
- CONFLICT TPCP 10N: HNX trong data/insurance-public-data.json vs Wi 234526 trong data/insurance-wi-data.json (31/03/2026: 4,028 vs 4,362); điều phối viên chọn nguồn
- CONFLICT car_output NSO vs Wi 82112 và household_deposits public vs Wi (lệch 23%); file public dùng chung do scripts/build_sector_public.py sinh, không thuộc ngành
- BH-08: quyết định nguồn chân lý (iframe Vercel vs cu.html) và thêm tab Chu kỳ (cần ROE, ngày công bố BCTC)
- scripts/ không chạy builder nào cho Bảo hiểm (không có khóa chu kỳ insurance, không đổi data)

Chưa sửa:
- BH-01 phần dữ liệu: Wi ratio_ins thiếu cột (claim_ratio_life/motor/health/property/fire, pct_investment_*); cần gọi lại Wi, bị cấm thu thập mới. 3 chart vẫn rỗng, đã có ghi chú giải thích
- BH-08: Bao-hiem/index.html là iframe ra Vercel ngoài repo, chưa có tab Chu kỳ (cần ROE và quyết định nguồn chân lý)
- BH-15: bảng key players 6T/2026 chưa cập nhật Q3/2026 và chưa chốt số BIC
- BH-17: dual axis và tách màu cần đổi helper chart, không làm
- BH-13 phần tô hatched cột suy ra và BH-12 phần đường median5 trên chart: không làm để không đổi chart
- BH-11 phần TTM cơ cấu lợi nhuận: cần LNTT từng quý

## fix:Sua

- data/company-quarterly.js + scripts/update_company_comparison.py: LNST VNM/MCM nguồn Stock Analysis lệch VNDirect (Q1/2026 1.891 vs 2.429), chọn một nguồn (SUA-01)
- assets/sector-cycle.js, cycle-link.js: hiển thị liên kết source_chart/transform_note, nhãn chu kỳ chi phí thứ hai, ẩn nhãn pha fin[] (SUA-03/07/18)
- scripts/run_valuation_backtest.py / valuation_*: sửa note 74 -> 49 tháng (SUA-16)
- data/sector-assessment/dairy.json: analyst điền Đánh giá ngành/catalyst (SUA-14)
- Điều phối viên: build lại cycle sau khi sector-cycle.js xong, chạy sector_cycle_research.py cuối đợt

Chưa sửa:
- SUA-01 chọn nguồn LNST: data/company-quarterly.js dùng chung nhiều trang, CONFLICT giữ nguyên
- SUA-06 hiển thị VNM thuần/ngoại trừ nền âm IDP
- SUA-14 Đánh giá/catalyst: cần analyst, không bịa
- SUA-15 thiếu xuất khẩu: cần dữ liệu mới
- SUA-16 note 74 vs 49 tháng: script định giá dùng chung
- SUA-18 nhãn pha fin[]: cần sector-cycle.js (dùng chung)
- SUA-19 mở rộng lịch sử chDairyInput 2015+ (đổi chart)
- SUA-20 chart mồ côi: cần xem trình duyệt, không xóa
- SUA-13 CONFLICT: NZ 28% vs 30,5%, Mỹ 18% vs 8,8%, 40-50% vs 40%, đàn bò 350.000 vs FAO 330.000: giữ nguyên

## fix:Vat-lieu-xay-dung

- research-audit/sectors/Vat-lieu-xay-dung.changes.md: danh sách handoff đầy đủ
- assets/sector-cycle.js (và các bản chép): nhãn role = giả thuyết (F05), tách chu kỳ cơ bản khỏi tín hiệu thị trường và nêu backtest expansion âm (F06), hiển thị LNST ex-VGC/median (F12)
- scripts/run_valuation_backtest.py, data/valuation-backtest/construction.json: dựng key riêng cho 7 mã vật liệu (F09)
- Xay-dung/app/construction-dashboard.js: cùng sửa F10, F11 và cemBreakNote
- data/construction/hub.json: analysis_date chủ đề Vật liệu (F14)
- Điều phối viên chạy lại sector_cycle_research.py cuối đợt. Builder chu kỳ đã chạy cho construction_materials, giữ nguyên số

Chưa sửa:
- F05: hiển thị role = giả thuyết nằm ở sector-cycle.js và cycle_engine.py (file dùng chung)
- F06: tách chu kỳ sản xuất khỏi tín hiệu thị trường nằm ở sector-cycle.js
- F09: valuation-backtest dùng key construction 17 mã, gắn ở mt14. Dữ liệu và script dùng chung
- F12: LNST ex-VGC/median nằm ở sector-cycle.js
- F13: chart tín dụng không có trên VLXD, cờ gãy đã có trong config chu kỳ
- F02 phần KPI lũy kế chỉ trên tháng cùng định nghĩa: CONFLICT hai bản wi/public (2025-11: 17,111 vs 10,223), giữ nguyên số
- F07 phần NSO 142,7 trộn hai định nghĩa và insight/policy chưa đổi
- F14 hub.json analysis_date: file dùng chung với Xây dựng
- F01 chưa thêm chart vốn NSNN vào tab Xi măng, Đá & cát (cần dựng chart mới)

## fix:Ban-le

- data/retail-public-data.json|js (dùng chung Bia, Nhua, O-to-xe-may, Sua): tourists gãy thang 2019-05/06 (triệu sang nghìn); household_deposits lệch cơ sở với retail-wi-data (7,19 vs 9,32 triệu tỷ T1/2025)
- Ban-le/app/sector-cycle.js (shared): hiển thị npat_yoy_ex_top cạnh số gộp; đổi nhãn role leading thành giả thuyết cho credit/deposits
- Ban-le/app/valuation-backtest.js + data/valuation-backtest/input/retail.json: chip Chưa đủ bằng chứng cho chSectorVal; sửa universe_notes top1 = MSN
- data/company-quarterly.json: PNJ Q4/2025 981,4 vs retail-financials 1.218,1 (CONFLICT)
- Điều phối viên: chạy sector_cycle_research.py retail; prepare_release.py cập nhật ?v= (thẻ data/cycle/retail.js đã chuyển lên trước retail-dashboard.js trong index.html); quyết định BL-11 và BL-14

Chưa sửa:
- BL-05 partial: đã ghi P/E TTM chưa phản ánh KH lỗ PNJ, ngưỡng ẩn 60x (27/435 điểm), rổ vẽ; chưa thêm series P/B lên chart
- BL-06 CONFLICT vintage NSO retail_goods (90/106 tháng lệch): không có căn cứ chọn, giữ nguyên, ghi vào mapping
- BL-07 partial: sửa note cycle; đính chính audit đợt 1: proxy hàng hóa 9T/2026 = 7,6% gần NSO 7,8% (9,3% là tính trên tổng mức); chỉ báo vẫn không có chart gốc
- BL-08 partial: rổ ghi ở chart-sub và KPI; universe_notes top1 (MSN) ở file valuation chưa sửa
- BL-09 partial: ghi định nghĩa; PNJ Q4/2025 981,4 vs 1.218,1 là CONFLICT, giữ số chart
- BL-10 partial: thêm note cycle và nhãn giả thuyết trong note chỉ báo; UI npat_yoy_ex_top và nhãn role cần sửa sector-cycle.js
- BL-11: catalyst-board.js không được nạp ở Ban-le nên RETAIL_BRIEF không hiển thị; đã sửa số trong brief, không thêm script
- BL-13 chip Chưa đủ bằng chứng (valuation-backtest.js dùng chung)
- BL-14 thêm chỉ báo biên gộp/giá vàng vào Chu kỳ: đổi họ kiểm định Holm, cần quyết định điều phối viên
- BL-15 code chết giữ nguyên theo quy tắc
- Không thực hiện tinh gọn CC-1..CC-5

## fix:Xay-dung

- Điều phối viên, file scripts/sector_cycle_build.py: sau khi agent cyclelink sửa builder (dòng 287-288) thì chạy lại `python -X utf8 scripts/sector_cycle_build.py construction` để source_chart/transform_note vào data/cycle/construction.json|js
- Điều phối viên, file scripts/sector_cycle_research.py: chạy lại cho construction. Sau khi loại 2026 khỏi GDP real, kiểm định gdp_construction -> revenue_yoy (all, lag 0) đổi weak -> supported (r 0,285 -> 0,585, n 24, p_adj 0,0245). HAC SE 0,997 trông bất thường, cần rà. data/cycle/construction-research.* chưa cập nhật
- Điều phối viên, file scripts/prepare_release.py: chạy để cập nhật ?v= trong Xay-dung/index.html và đồng bộ các bản chép
- Agent UI chung, file assets/sector-cycle-core.js và Xay-dung/app/sector-cycle-core.js: XD-03, chỉ báo quý đặt p='YYYY-MM' nên qLabel ra 'Q0/2026' và YoY quý báo thiếu dữ liệu. Sửa qLabel/qAdd/yoyOf hoặc đổi định dạng p ở builder (kiểm các ngành có chỉ báo quý: bank, construction_materials, kcn, re, telecom)
- Agent UI chung, file assets/sector-cycle.js: XD-04 (nhãn Giảm tốc khi tăng trưởng danh nghĩa > 0, chú thích pha chưa dẫn lợi nhuận) và XD-05 (hiện npat_yoy_ex_top = -27,5% cạnh LNST Q3/2026 -74,9%, có sẵn trong data/cycle/construction.json)
- Agent định giá, file assets/valuation-backtest.js và assets/peer-valuation.js: XD-07 (nêu rõ phạm vi 17 mã gồm 7 mã VLXD so với 10 mã của chu kỳ, 4 giá trị 'P/B ngành' 0,889/0,897/0,78/0,74) và XD-15 (đưa 'Chưa đủ bằng chứng' và n=49 tháng lên thẻ P/B)
- Agent consensus, file Xay-dung/app/sector-consensus.js và data/consensus-construction.js: XD-20, ghi 'mục tiêu 12 tháng' hoặc tách marker 1,425 khỏi trục 31/12
- Chuyên viên, file data/sector-assessment/construction.json: điền điểm và luận điểm (status vẫn 'illustration')
- Khóa construction_materials: scripts/cycle_configs/construction_materials.py đang bị agent khác sửa, tôi không đụng

Chưa sửa:
- XD-03 nhãn Q0/2026 và YoY quý: nguyên nhân nằm ở assets/sector-cycle-core.js (file dùng chung)
- XD-05 dải kết luận chưa hiện 'bỏ VCG -27,5%': assets/sector-cycle.js (dùng chung)
- XD-07 phạm vi 17 vs 10 mã và 4 giá trị 'P/B ngành': peer-valuation.js, valuation-backtest.js (dùng chung)
- XD-15 ghi 'Chưa đủ bằng chứng' lên thẻ P/B: assets/valuation-backtest.js (dùng chung)
- XD-20 trục consensus kéo tới 31/12: sector-consensus.js dùng chung
- XD-14 và XD-19 liên kết chéo trang hoặc tab là UI chung
- XD-16 thống nhất nguồn Wi/public cần quyết định, ghi CONFLICT, không tự chọn
- XD-18 thẻ Đánh giá ngành: cần điểm và luận điểm của chuyên viên, không bịa
- XD-08 chưa chuyển bảng xd-60 sang đọc động từ XD_FIN
- XD-11 chưa vẽ nét đứt cho điểm ffill hay điểm Bắc Ninh
- XD-12 GDP (khác vintage Wi/public) và vốn NSNN 36/96 tháng chưa mở rộng
- Chưa tinh gọn CC-03, CC-04, CC-05 (bảng xd-04, xd-90, hero tag nguồn)
- Chưa soi kỹ ảnh chụp bằng mắt; chưa so bảng xd-60 với bài gốc

## fix:Nhua

- Dieu phoi vien: build lai plastic sau khi builder chep source_chart/transform_note; chay sector_cycle_research.py va prepare_release.py. data/cycle/plastic-research.json built_at da doi truoc khi toi chay builder (khong phai toi).
- sector-cycle.js (chung): doi tieu de 'Chi bao nao thuc su bao truoc loi nhuan?' (NH-06), hien phase_note canh pha cac phan nganh (NH-16), canh bao backtest o s5 (NH-17), cau canh bao s1 (NH-01), hien p_adj<0,001 thay vi 0
- valuation-backtest.js (chung): cau doc 'P/E thap o dinh LNST chu ky chi phi khong phai tin hieu re; dung P/B' (NH-12)
- sector-consensus.js / data/consensus-plastic.js: ghi chu ke hoach DHDCD da dat theo 9T, chart P/E forward rong (NH-11)
- peer-valuation.js + data/company-comparison.json: them PLASTIC_FIN, HII/PLP (NH-18)
- data/sector-assessment/plastic.json: nguoi dung dien catalyst co ngay (Anh han ngach PET 01/12/2026; ND 199/2025 08/07/2025; ND 110/2026 25/05/2026; Muc 301 de xuat; giai ngan dau tu cong 717,2/858,6 nghin ty)
- CONFLICT Brent: Nhua (IMF/FRED POILBREUSDM) vs Dau khi (Pink Sheet) lech 15-18 USD/thung 03-10/2026; can nguoi quyet dinh nguon chung
- data/plastic-policy.js tai tao tu policy.json lam doi thu tu chu o marks module 2.x vi file commit lech nhe so voi JSON nguon (noi dung khong mat)
- Cac file Nhua/app/sector-cycle.js, sector-cycle.css, valuation-backtest.js, cycle-link.js dang bi agent khac sua trong worktree, khong phai toi

Chưa sửa:
- NH-06: tieu de 'bao truoc loi nhuan' nam trong sector-cycle.js dung chung
- NH-10: data/sector-assessment/plastic.json do nguoi dung dien tu Google Sheet, dien tay se bi ghi de
- NH-11: sector-consensus.js giong het 25 trang
- NH-12: valuation-backtest.js dung chung
- NH-18: peer-valuation.js dung chung (PROFILES, HII/PLP)
- NH-04 chon mot nguon Brent chung: CONFLICT IMF/FRED vs Pink Sheet, khong tu chon
- NH-07 cot 10T/2025: khong them series de khong doi chart
- NH-13 nguon goc con so NVL 76%: can nguoi xac minh
- iip_rubber_plastic, pvc_china, pp_china, hdpe_china: khong co chart goc, source_chart de trong (co ly do trong mapping)

## fix:Chan-nuoi

- Chủ dữ liệu chung: chọn định nghĩa giá heo chuẩn rồi sửa scripts/build_sector_public.py và data/agri-public-data.json, chạy lại build_livestock_public.py. CONFLICT chưa chọn
- Chủ shared render: ticker header khô đậu (livestock-config.js ticker.commodity) vẫn dùng IMF, lệch Pink Sheet
- Agent sector-cycle.js: dải cảnh báo mức giá/đàn cạnh pha (F5); biến thể ex-HAG hoặc cờ one-off 2026Q2 trên cy-fin (F4)
- peer-valuation.js, valuation-history-chart.js: F9 ghi P/E 8,26 vs 15,15 và HAG chiếm 54% TTM LNST gồm khoản bất thường
- Điều phối viên: build lại cycle livestock sau merge, chạy sector_cycle_research.py cuối đợt
- Chan-nuoi/app/{sector-cycle.js,sector-cycle.css,valuation-backtest.js} có diff lớn do bản chép dùng chung từ agent khác, không phải của agent này

Chưa sửa:
- F1 số liệu: hai chuỗi giá heo vẫn lệch số, là CONFLICT định nghĩa chưa có căn cứ chọn; nguồn nằm ở data/agri-public-data.json dùng chung
- F4: chưa có biến thể ex-HAG hoặc cờ one-off trên UI cy-fin (sector-cycle.js dùng chung)
- F5: chưa có dải cảnh báo mức giá và đàn cạnh pha (sector-cycle.js dùng chung)
- F9: P/E tổng hợp vs P/E chuẩn hóa nằm ở peer-valuation.js và valuation-history-chart.js dùng chung
- F11: hog_feed_ratio và feed_cost_vnd chưa có chart gốc, thêm chart mới cần duyệt
- F13: chưa vẽ nét đứt hoặc loại tháng chưa hết khỏi BQ 12 tháng và mùa vụ
- Ticker đầu trang vẫn dùng khô đậu IMF (488,3, +64%)
- Chưa tinh gọn livestock-policy, news, chain

## fix:Hang-khong

- Điều phối viên: build lại chu kỳ để chép source_chart/transform_note sau cycle-link; chạy sector_cycle_research.py cuối đợt
- Engine chu kỳ: backtest pha thêm sự kiện/survivorship (HK-11)
- Pipeline định giá chung: consensus LNST 2026F HVN (HK-13)
- CONFLICT HK-14 cần nguồn chốt
- Bản chép sector-cycle.js/valuation-backtest.js/sector-cycle.css/cycle-link.js trong Hang-khong/app do agent khác đồng bộ

Chưa sửa:
- HK-10 chỉ ghi limitation, không đổi thuật toán pha
- HK-11 backtest pha (engine chung)
- HK-13 consensus HVN dải rộng
- HK-14 CONFLICT ACV/HVN npat chưa có căn cứ chọn
- HK-16..19 cần dữ liệu mới

## fix:Cao-su

- scripts/sector_cycle_build.py (dòng 217): đổi metric_kind xác nhận lợi nhuận loại lợi nhuận khác của GVR (CS-03)
- Cao-su/app/sector-cycle.js (bản chung): hiện divergence lượng XK so với giá (CS-07), ghi chú mẫu 9 sự kiện (CS-20), đánh dấu cùng nhân tố giá (CS-10)
- scripts/valuation_*.py và assets/valuation-backtest.js: cờ basket_break và GVR chi phối (CS-01, CS-14)
- data/consensus-rubber.js và data/company-valuation.js: DPR ex-right (CS-02)
- data/rubber-data.json (shfe_ru_stock) và data/sector-assessment/rubber.json (CS-08, CS-12)
- Điều phối viên chạy lại sector_cycle_research.py; nạp cycle-link.js vào Cao-su/index.html (ngoài phạm vi) để link source_chart hiện
- tests/test_rubber_policy.py::test_build_ok_and_matches fail do khác float khi build lại, không liên quan; test ghi đè data/rubber-policy.js nên đã khôi phục về HEAD

Chưa sửa:
- CS-01, CS-14 (valuation dùng chung)
- CS-02 (DPR ex-right, cần dữ liệu mới)
- CS-03 (metric_kind nằm trong builder dùng chung)
- CS-08 (phiếu kho SHFE, cần dữ liệu mới)
- CS-12 (sector-assessment cần người duyệt)
- CS-17
- CS-18 (mới làm cs-34)
- CS-20
- ONI chưa có chart gốc (thêm chart là nội dung mới)

## fix:Vien-thong

- VT-02/VT-03/VT-04/VT-14: sửa valuation-backtest.js, sector-cycle.js, sector_cycle_research (P/E bỏ top1 mặc định + cảnh báo rổ 82% VGI; g3 từng cấu phần FOX/CTR; chip vai trò giả thuyết; view nội địa)
- VT-13: Vien-thong/app/sector-consensus.js (P/E forward theo plan_lnst26)
- VT-07 và VT-12: cần người chọn nguồn (CONFLICT tenancy, độ phủ 5G 26%/39,52%/91,2%)
- VT-09: viết theses/catalysts trong data/sector-assessment/telecom.json
- Điều phối viên chạy lại sector_cycle_research.py và build lại telecom sau khi cycle-link.js xong
- Worktree: telecom-dashboard.js đã đưa về LF cho khớp index; các file Vien-thong/app dùng chung (sector-cycle.*, valuation-backtest.js, cycle-link.js) đang khác HEAD do điều phối viên đồng bộ, không phải tôi sửa

Chưa sửa:
- VT-02, VT-03, VT-04, VT-14, VT-13: nằm ở file dùng chung hoặc cần chạy lại research
- VT-07: CONFLICT tenancy 1,03/1,045/1,05, không có căn cứ chọn
- VT-09: theses/catalysts cần người viết
- VT-11: quy tắc FRESH do người dùng đặt, cần quyết định ngoại lệ
- VT-15 (ARPU thô), VT-16 (trục thời gian), VT-21 (hằng chữ trong JS): chưa làm
- nso_rev_yoy không có chart gốc cùng tần suất nên để trống source_chart
- Chưa tinh gọn chữ/bảng nào, chỉ sửa nhãn và ghi chú (đã ghi content log)

## fix:Bia

- scripts/build_sector_public.py + data/retail-public-data.*: sửa đơn vị tourists 2018-01..2019-05 ở nguồn (dùng chung họ Bán lẻ)
- data/company-quarterly.json vs data/beer-financials.json: chọn một nguồn LNST quý, sửa nhãn nguồn bia-06/bia-20
- data/beer/demand/production.json vs NSO tháng: đối soát sản lượng năm 2022
- scripts/sector_cycle_build.py: chép source_chart/transform_note, thêm kiểm định beer_output; điều phối viên build lại data/cycle/beer sau khi cyclelink xong
- data/sector-assessment/beer.json và chart retail_total: cần chủ trang duyệt

Chưa sửa:
- F04 CONFLICT: LNST Q4 lệch giữa company-quarterly và beer-financials, không có căn cứ chọn nguồn
- F05 CONFLICT: sản lượng năm 2022 4.765 vs 5.055
- F06: chưa thêm kiểm định beer_output vào builder (file dùng chung)
- F07: retail_total không có chart gốc
- F12: chart chết chSinTax, beerTimeline giữ chờ chủ trang
- F15 forward P/E, F16 sector-assessment trống, F17 giữ nguyên, F18 giữ nguyên

## fix:Phan-bon

- Điều phối viên: chạy lại sector_cycle_research.py và prepare_release.py (index.html còn ?v= cũ của fertilizer.js và news).
- Agent cycle-link: UI đọc source_chart (mảng) từ data/cycle/fertilizer.json; block pb-13/16/32/34/pb-all-42 không có host id nên chỉ có block.
- Sửa sector-cycle.js: PB-F03 (cờ vùng chết), PB-F07 (câu theo kết quả kiểm định, nhãn role), PB-F15 (dòng verdict tab 05).
- Sửa peer-valuation.js và valuation (PB-F02), sector-consensus.js (PB-F12).
- Mapping: research-audit/mapping/fertilizer.json, content log: research-audit/content/Phan-bon.md.

Chưa sửa:
- PB-F02: P/E trailing tại đỉnh, nằm ở file chung peer-valuation/valuation-history-chart
- PB-F03: cờ g trong vùng chết, ở sector-cycle.js (chung)
- PB-F12: sector-consensus.js là bản chép chung 25 trang
- PB-F15: dòng verdict đầu tab 05, ở sector-cycle.js
- PB-F18: đổi cửa sổ lịch sử Brent là đổi chart
- PB-F19: cờ số lặp trên chart
- PB-F20: sector-assessment/fertilizer.json rỗng có chủ ý, cần quyết định của người dùng
- Không đổi nhãn role (leading/coincident) vì là enum của UI
- PB-F21: pb-04 đã ghi LNST cổ đông mẹ; nội dung bài news dùng LNST hợp nhất chưa sửa

## fix:O-to-xe-may

- Điều phối viên: build lại key auto khi builder chép source_chart; chạy sector_cycle_research.py cuối đợt
- Engine/valuation chung: nhãn pha khi g3 vượt deadband (F06), verdict backtest pha (F09), outlier dịch mức (F20), validation rổ HAX,SVC,CTF (F02/F05), ghi chú VEA ở thẻ v2-hero: assets/sector-cycle.js, scripts/cycle_engine.py, valuation-backtest.js
- data/company-quarterly.json vs data/auto-financials.json lệch 31 ô (CONFLICT); data/consensus-auto.js pb_series (F22)

Chưa sửa:
- F06 luật nhãn pha (engine dùng chung)
- F09 hiển thị backtest pha (sector-cycle.js dùng chung)
- F20 chỉ báo dừng/outlier dịch mức (sector-cycle.js)
- F22 pb_series nhảy (data/consensus-auto.js dùng chung)
- F19 phạm vi rổ trên sơ đồ chuỗi giá trị (cần sửa sơ đồ, rổ mở rộng cần dữ liệu mới)
- F02/F05 backtest/validation rổ đại lý và ghi chú VEA 89,8% ở thẻ v2-hero (engine/valuation dùng chung)
- F04 31 ô lệch company-quarterly vs auto-financials: CONFLICT, không chọn
- F21 marker 2026Q2 trên chart (chỉ ghi chú nguồn)

## shared:quant

- assets/sector-cycle.js (cyclelink): UI chưa biết verdict walk-forward 'sign_only' (grep = 0), cần nhãn 'Dấu dương, chưa kiểm định'; supported nay chỉ 4 ô, contrary 0.
- assets/peer-valuation.js: cảnh báo median5/pegap không PIT và bẫy giá trị ngành chu kỳ (Q-13).
- scripts/sector_cycle_build.py: Q-02 rổ adClose so VN-Index giá, nhãn 'price return' sai; hac_t n-2 df; events A/B và early_vs_wait không trừ phí.
- scripts/build_sector_intel.py: Q-11 excess dạng tỷ số, adClose gọi price-return.
- Điều phối viên: cuối đợt chạy lại sector_cycle_build.py rồi sector_cycle_research.py cho 25 key (research hiện chạy trên cycle JSON ngày 11/12); chạy update_valuation.py lần sau để ghi chữ method mới.

Chưa sửa:
- Q-02 (rổ chu kỳ adClose vs VN-Index giá, sector_cycle_build.py) và hac_t, event study không trừ phí: ngoài phạm vi sở hữu
- Q-07 survivorship (không có dữ liệu mã hủy), Q-11 (build_sector_intel.py), Q-16, Q-19: chỉ ghi hạn chế
- Q-13 phần peer-valuation.js (file dùng chung): chỉ sửa chữ method trong update_valuation.py, chữ này hiện ra ở lần chạy dữ liệu sau
- Không đo riêng lỗi console của bản HEAD: bản sau không có lỗi nào

## fix:Xut-clo

- Điều phối viên: chạy lại scripts/sector_cycle_research.py cho chloralkali (data/cycle/chloralkali-research.* chưa chạy lại sau khi sửa mã LNST)
- Điều phối viên: build lại data/valuation-backtest/chloralkali*.json nếu cần (rổ dùng LNST)
- scripts/cycle_configs/chloralkali.py note: 'r(LNST) ~0,17' là số đo trước khi sửa mã, chưa tính lại
- data/chloralkali/policy.json / xc-policy.js: ghi rõ cơ sở LNST hợp nhất/mẹ (XC-09), giá điện (XC-05)
- Xut-clo/app/sector-consensus.js: ẩn upside khi n_ctck<2 (XC-23)
- data/chloralkali/news.json: viết lại impact có số (XC-17)

Chưa sửa:
- XC-05 giá điện 2.159,9 vs 2.204,07 (CONFLICT, không có căn cứ chọn)
- XC-07 điện 30/35/48/50% chi phí (CONFLICT)
- XC-09 cơ sở LNST hợp nhất/mẹ ở news/policy (ngoài phạm vi)
- XC-10 chart IIP (cần chart mới)
- XC-13 định giá vbt (file chung)
- XC-14 chart spread xút-điện
- XC-16, XC-17 cần dữ liệu/nhận định mới
- XC-19,20,22,23
- evn_tariff role: series gốc lagging vs config coincident, CONFLICT
- Tinh gọn chữ lặp (content candidates) chưa làm
- Logic pha 'Ổn định' ở mức thấp: chỉ thêm note, không đổi logic

## fix:Duoc

- Liên kết Chu kỳ cho import_api_china_share bị ẩn vì chart duoc-p-origin dựng lười; import_api_usd đang trỏ pm-duoc-m-142 (lệch 27/94 tháng) thay vì duoc-p-api (khớp 106/106): cần sửa cycle-link.js/sector-cycle.js (file chung)
- Xác nhận research-layout.js gỡ block duoc-60 (Key players) có chủ ý
- Chạy lại sector_cycle_research.py cho pharma; hiển thị ex-top và cờ nền (PH-10, PH-16) trong sector-cycle.js
- CONFLICT: data/pharma-care.js vs pharma-social.js (BHYT 2025), IIP 2026-10 NSO, nhập API vintage Hải quan
- Cổng 8945 đang bị tiến trình python http.server PID 26208 khác chiếm (không phải của agent này), phục vụ sai thư mục; đã đo trên cổng 18945

Chưa sửa:
- PH-04 IIP 2026-10 43,3 vs 49,6: CONFLICT, chỉ ghi chú vintage dưới chart
- PH-06 pharma-care.js vẫn có 161.628 tỷ / 195,5 triệu (CONFLICT, dữ liệu riêng)
- PH-07 nhập API lệch 27/94 tháng: cần đối chiếu Hải quan
- PH-10 ex-top cạnh pha và PH-16 cờ nền tooltip: cần sửa file chung
- PH-13, PH-15, PH-18, PH-19: file chung hoặc review list

## shared:cyclelink

- Lệnh merge: python -X utf8 scripts/cycle_link_merge.py <key> [--check]. Hiện chênh lệch (config đã có source_chart nhưng data/cycle/<key>.json chưa ghép): agri (14 thay đổi), beer (12), oil (13) -> agent các ngành này chạy merge cho key của mình. Các key còn lại 0 thay đổi
- Lệnh sync (đã chạy, idempotent): python -X utf8 scripts/sync_cycle_link.py [--check]; chạy lại sau mỗi lần sửa assets/cycle-link.js hoặc sector-cycle.*
- Agent Thép (scripts/cycle_configs/steel.py): các chart th-rb-29, th-30, th-rb-27, th-rb-21 chỉ có trong DOM sau khi mở tab mt2 lần đầu; ở #mtcy tải lạnh liên kết 'Xem chart gốc' ẩn tới khi người dùng đã mở mt2. Thêm dynamic: true (kèm tab) vào source_chart để liên kết hiện ngay; th-rb-27 và th-rb-21 (rebar_vn, steel_rolled_vn) không thấy trong DOM ngay cả sau khi mở mt2 (có thể ở sub-pane 'rebar' dựng muộn), cần kiểm id
- Agent VLXD (construction_materials.py): public_investment (xd-asph-dem) và coal_australia (xd-cement-coal) là id do JS ghép 'xd-'+id; đã whitelist trong tests/test_cycle_links.py (DYNAMIC_OK / quy tắc xd-), nên thêm dynamic: true cho nhất quán
- Bank, telecom: có config chu kỳ nhưng trang không nạp sector-cycle với SECTOR_CYCLE_KEY (Bank bị skip trong test_cycle_links)
- Điều phối viên chạy scripts/prepare_release.py và sector_cycle_research.py cuối đợt; cân nhắc giữ git diff --ignore-space-at-eol vì các file CRLF cho diff toàn file bất thường
- Test pytest mới có thể fail nếu agent ngành thêm source_chart trỏ id không tồn tại: đó là tín hiệu thật, báo agent đó sửa config

Chưa sửa:
- Q-05: UI không hiển thị 'supported' của walk_forward (chỉ có 'Được ủng hộ' của validation tương quan, vốn có CI và p hiệu chỉnh), nên không có chữ nào để đổi; bỏ qua có lý do
- Điện (power-cycle.js): chưa áp T05/T08/T12/T13 (Điện có engine riêng, nhãn 'price return' ở đó đúng định nghĩa vì giá thô, không cộng cổ tức, nên giữ). Dien/app/power-cycle-core.js bị sửa nhãn regime bởi agent khác, không thuộc phạm vi của tôi, đã giữ nguyên
- Chưa có content log cho nhãn đã đổi (chỉ đổi chữ nhãn, không xóa bảng/chart/nguồn); chuỗi cũ nằm ở git HEAD (git show HEAD:assets/sector-cycle.js)
- Chưa chạy scripts/prepare_release.py (bị cấm); ?v= của các script mới cần điều phối viên chạy ở cuối đợt
- Trên Điện chỉ 3/8 liên kết thuận hiện sẵn ở view 'all' (output, pmax, fmp); mix/oni/coal_px/jkm/lng_jp nằm ở phân ngành khác (liên kết nghịch từ chart gốc đã đạt cho cả 8)
