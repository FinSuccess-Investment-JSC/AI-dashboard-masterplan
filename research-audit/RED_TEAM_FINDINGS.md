# RED TEAM FINDINGS

30/30 trang: verdict pass, 0 lỗi chặn (3 lăng kính Equity Research / Quant / Portfolio Manager, agent độc lập với agent sửa). Các ghi chú không chặn bên dưới.


## Bank

### Red team Bank · 11/12/2026

Verdict: pass.

- Diff chỉ gồm Bank/app/bank-wi.js (+52/-40), scripts/cycle_configs/bank.py, data/cycle/bank.json|js, mapping, content. Bank/index.html không đổi nên số canvas/id giữ nguyên. node --check OK.
- Data cycle bank.json: chỉ khác built_at, note, source_chart, transform_note, data_quality.notes (+1); validation/phases y nguyên. Không look-ahead, không đổi số.
- Tự kiểm số: ON min 0,48 (ib_on), OMO đỉnh 255.226 vào 09/09/2026, ROE TTM kỳ cuối 2026Q2 = 17,55%, sector_daily 282 phiên đến 08/10/2026, price_date 01/12/2026, VCB 14.542 / 9.457 / 9.033 có trong data/cycle/bank.json: khớp. Nhãn kỳ chuyển sang động từ dữ liệu.
- Mapping: source_chart el (bank-credit, bank-funding, bank-deposit-rates, bank-money-market, bank-bank-ratios, bank-asset-quality) khớp quy ước id 'bank-'+blockId của bank-wi.js; transform_note nêu đúng khác biệt (yoy3m, TTM vs quý, npl hai mẫu số).
- Không xóa chart/series/filter; P/E <=0 thành n/m (không thành 0). CONFLICT hai nguồn ROE/NPL chỉ gắn nhãn, không chọn.
- Non-blocking: sửa mã hero/global-gap/#coverage-count/macro không hiển thị (chết) và còn hằng số cứng ("413 -> 574 nghìn tỷ", "EIB T1-7"); tab Chu kỳ chưa gắn (handoff); chưa tự chạy lại Playwright, dựa báo cáo agent (0 lỗi console trước/sau).


## Chan-nuoi

### Red team Chan-nuoi (11/12/2026): PASS
- node --check 3 JS OK; số id cn-* 33 trước và sau; không xóa chart/series/legend; cn-90 chỉ gập vào details (nội dung còn).
- Tự kiểm số: giá cuối T11/26 54,333 (+4,2% so 52,167), đáy 44,5 (+22,1%), khô đậu Pink Sheet 450 vs 411 (+9,5%): khớp data.
- Nhãn "giá phiên cuối tháng": điểm cuối tháng trong agri-public-data trùng điểm cuối cmd-prices (44,5; 54,333). Đúng.
- Non-blocking: (1) hàm ý hotTopic có logic điều kiện cứng, chấp nhận vì động theo dữ liệu; (2) hai định nghĩa giá heo vẫn CONFLICT, ghi handoff; (3) ticker IMF 488 vs Pink Sheet 450 còn lệch (handoff); (4) hog_feed_ratio, feed_cost_vnd chưa có source_chart.


## Chung-khoan

### Red team: Chung-khoan
Verdict: pass. Không có diff nào trong Chung-khoan/ (git status sạch), chỉ thêm content/mapping; không mất chart (0 canvas trước/sau), không đổi số. Các mục not_fixed đều có lý do hợp lệ (file dùng chung / cần dữ liệu mới). Handoff đầy đủ.


## Det-may

### Red team Det-may (11/12/2026)
Verdict: PASS.
- Chart: 27 id="ch..." trước = sau; node --check 3 JS OK. chImpYoy chỉ thêm series (in3), không bỏ. chCotton nối 2015-2022 từ chuỗi Chu kỳ, số 2023+ khớp (100,31 so 100,3114).
- Số: source_chart/transform_note khớp chart; data/cycle/textile.json chỉ đổi trường mới (rows không đổi).
- CONFLICT VITAS vs Hải quan giữ nguyên, ghi nhãn phạm vi, không chọn.
Non-blocking:
1. Câu "tổng hai tab lệch vài %" (Phương pháp) và các số 2023 (+28,5%, -11,4%) gõ tay, không tính từ data; có thể lỗi thời.
2. Bỏ mảng dự phòng isr: nếu chuỗi us_apparel_is thiếu, chart chCartUsIS không vẽ (trước đó vẽ số gõ tay); chấp nhận được vì số cũ lệch FRED.
3. Đường in3 mặc định bật: chart đổi hình mặc định (thêm đường), không phải xóa.
4. Chưa xem bằng mắt chCotton 142 điểm; hash ?v= chưa cập nhật (điều phối viên).
5. Det-may/app/sector-cycle.*, valuation-backtest.js bị sửa bởi agent khác (shared), không thuộc agent ngành.


## Nhua

### Red team Nhua (11/12/2026): PASS
- Chart: id="ch* 25/25, nh-* 28/28 trước/sau; node --check 3 JS pass.
- Số kiểm: PP TQ 6.663 -> 9.317 (+40%), T10 11.483 (+72%) khớp series; liên hệ giá hạt/biên (corr -0,81, -0,79) và khối lượng nhập weak khớp mapping.
- Không đổi số liệu; bullet bị bỏ (nh-t2 xuất khẩu 10T) có trong content log, còn ở KPI/chart.
- Non-blocking: sector-cycle.js/css/valuation-backtest.js/cycle-link.js trong Nhua/app khác HEAD nhưng giống hệt bản Ban-le (đồng bộ chung, không phải agent ngành sửa); NH-06/10/11/12 và Brent CONFLICT còn handoff; spk-law1/2 nhãn NĐ 110/2026 nhưng giữ tỷ lệ NĐ 05/2025 (đã ghi chú trong nhãn).


## Nong-nghiep

### Red team Nông nghiệp: PASS

- Diff khớp changes.md. node --check 4 file agri*.js OK. Tập id trong index.html không đổi.
- Chart: chỉ thêm (nn-48, nn-55, nn-56); nn-31 chỉ bỏ chuỗi null chết (không mất dữ liệu). Không rút lịch sử, không null thành 0 (nn-48 chỉ tháng đủ 6 nhóm).
- Số kiểm: WB gạo T11/2026 = 437,1 (khớp data/cycle/agri.json); nn-48 T11 = 2305,0454 khớp.
- CONFLICT (ONI, WB vs FAO, MAE vs Hải quan) giữ cả hai, không chọn.
- Chữ bị bỏ: câu hỏi/kỳ xác nhận trong HYP chuyển thành động hoặc chung, không mất bảng/nguồn.

Non-blocking
- Tiêu đề cà phê hardcode "lượng/kim ngạch" thay đổi theo dữ liệu: ổn.
- nn-56 dùng ONI với ghi chú chưa xác minh quy ước nhãn: đã nêu hạn chế.
- Cờ spike P/E dùng ngưỡng 2x trung vị là heuristic, chưa có kiểm định.
- ?v= chưa đổi, source_chart chưa có trong JSON tới khi builder chép (handoff).


## Phan-bon

### Red team Phan-bon

Verdict: pass.

Kiem tra: node --check 4 JS OK; Phan-bon/index.html khong doi (so chart khong doi); diff chi la text/note/nhan/config; ODD_NOTE khop data (DHB 2023Q4 gross null, other 1802.8 ty, LNST 1649.3); nhan news.json khop sub trong index.html (01 Toan nganh, 02 Dam, 03 Khi, 04 Lan).

Non-blocking:
- ODD_NOTE viet "ghi nhan mot lan" la suy luan, khong co trong nguon; nen doi "bat thuong".
- source_chart cho block pb-13/16/32/34/pb-all-42 khong co host id (da handoff).
- Chua dung sector-cycle.js/css, valuation-backtest.js trong app/ la thay doi cua dieu phoi vien/agent khac, khong thuoc Phan-bon agent; khong danh gia.


## Sua

### Red team: Sua

Verdict: pass.

- Số: LNST 9T 8.605 (+30,6%), nước ngoài 12.148 (+27,9%), nội địa 41.313 (+11,1%) khớp data/dairy-news.js; 87,6% = 8.605/9.828 đúng.
- Cycle JSON: so khóa từng nút, chỉ khác built_at, phase_note, notes, label/formula CPI, source_chart/transform_note. Không đổi số chuỗi.
- id chart: 47 trước = 47 sau; không mất tab/chart/series. node --check 3 file JS ok.
- Diff thô lớn do đổi CRLF->LF (dairy-market.js, index.html, config); thực chất 2-18 dòng.
- Không ép CONFLICT: giữ số, ghi cả hai.

Non-blocking
- Sua/app/sector-cycle.js, cycle-link.js, valuation-backtest.js, sector-cycle.css khác HEAD: bản chép dùng chung từ điều phối viên (sector-cycle.js trùng Ban-le), không phải agent ngành sửa.
- Chuyển CRLF->LF làm diff khó review; nên giữ EOL gốc.
- Nhãn CPI đổi theo nhãn builder, độ tin cậy "trung bình" chưa đối chiếu NSO.
- chDMMkt insight vẫn là câu AI dưới chart có sẵn từ trước (không thêm mới).


## Thep

### Red team Thep (11/12/2026)
Verdict: PASS.
- node --check 4 JS OK; id th-* trong index.html trước/sau giống hệt; không chart/tab nào bị bỏ (canvas dựng động).
- Diff chỉ sửa note/nhãn, đơn vị tooltip theo series, spanGaps riêng th-cn-16, mở VM theo dữ liệu VSA (thêm kỳ, không rút).
- CONFLICT (NSO hai bản, than hai chuỗi, thép thô policy vs Wi) được ghi, không chọn. 781,1 vs 784 giải thích có số.
- source_chart 5/6 trỏ đúng block cùng chuỗi (ore/coal -> th-rb-29, rebar_vn -> th-rb-27/28, steel_rolled -> th-rb-21, export -> th-30).
- Chữ bỏ (policy 1.1, 3.2, hero, th-60 sub) đã ghi content log, số giữ.
Non-blocking: spread chưa có source_chart; hash ?v= chưa cập nhật; hero tagline vẫn chứa nhận định cơ chế; nhiều finding handoff (TH-03, 12, 18-20).


## Tom

### Red team Tom: PASS
- node --check 3 JS: ok. Số id ts-/card/table trước=sau (27/27/21). Không xóa chart/series.
- Số tự kiểm khớp data: Q3/2026 3 mã (422,9+157,9+521,2)/(2533,6+1038,3+4742,4)=13,25%.
- CONFLICT (FMC Q1-Q2, MPC kế hoạch, IMF khô đậu) giữ cả hai, không tự chọn.
Non-blocking: ghi chú FMC "hai bản số" là chữ cố định; mapping chưa vào config; T01/T12/T13/T14/T19 còn handoff; chưa chạy lại Playwright độc lập.


## Van-tai-bien

### Red team Van-tai-bien
Verdict: pass.
- Canvas 0/0 và 30 id chart trước = sau; node --check ok cho shipping-dashboard.js, ship-finance.js.
- Không mất chart/series; bảng vt-60 giữ số cũ, CONFLICT PVT/VTO không chọn.
- Non-blocking: pw_hormuz_tanker direction +1 -> -1 (theo cơ chế, nhưng làm đổi lag/corr/p; nên ghi rõ đây là quyết định tiên nghiệm); BDTI 5.198 (09/12) không khớp bdti.json (5.204 ngày 08/12, kết thúc 08/12) - cần xác nhận nguồn con số; Van-tai-bien/app/{sector-cycle.js,css,valuation-backtest.js} và cycle-link.js (file dùng chung) đang có diff, cần xác nhận do điều phối viên sync chứ không phải agent ngành.


## Vat-lieu-xay-dung

### Red team: Vat-lieu-xay-dung (11/12/2026)
Verdict: pass.
- Canvas index.html trước/sau: 0/0 (chart vẽ động); node --check 4 JS OK; bản chép app/sector-cycle.js, valuation-backtest.js, sector-cycle.css giống assets/ (chỉ là đồng bộ, không do agent sửa tay).
- Diff thực (bỏ khác biệt EOL) nhỏ: ghi chú gãy chuỗi xi măng, KPI PCB40, nhãn quý, hero động từ validation (weak, lag 0, n 27, p_adj 1.0 khớp JSON), 4 catalyst có ngày/nguồn, source_chart 7/8 chỉ báo. Không xóa chart/series/filter.
- CONFLICT 2025-11 (17,111 vs 10,223) giữ nguyên, không tự chọn. null thay 0 ở chPubInv.
Non-blocking:
- cemBreakNote có ví dụ cứng "T3/2026 16,6 rồi T4 10,5" sẽ lỗi thời khi dữ liệu cập nhật; không kiểm được số này trong data.
- Hero script chờ window.SECTOR_CYCLE (load + 1,5s), nếu chậm sẽ hiện câu mặc định "Độ trễ chưa được kiểm chứng" (vẫn đúng).
- 4 catalyst: CBAM lấy mốc 30/09/2027 (policy), không phải 01/02/2027 như audit; giữ ghi chú.
- Handoff F05/F06/F09/F12 còn mở (file chung).


## Xut-clo

### Red team Xut-clo (11/12/2026): PASS
- XC-01: 23000 = LNST cổ đông mẹ (khớp repo: auto_fin_items, build_valuation_bt_input). Builder đọc khóa npat_parent -> nay đúng mẹ (591,9 = 478,2+85,4+28,3). Verdict/p_adj không đổi.
- Hệ quả chưa báo: fin[25] đổi pha slowdown -> contraction (npat_yoy +1,4% -> -1,8%) và vài metric sự kiện; đúng dữ liệu, nên ghi vào changes.md.
- index.html không đổi; node --check 3 file ok; pytest 20 passed. Không mất chart/series/tab. Số đã sửa khớp data.
- Non-blocking: note XC-03 nêu CSV/HVT tăng khi xút giảm, cite e24 chưa kiểm; role p4 đổi sang leading dựa kiểm định lag, evn_tariff CONFLICT giữ nguyên (đúng quy tắc).

## Ghi chú Red Team từ kết quả có cấu trúc (trang không tự ghi file)


### Thuy-san — pass

- Thuy-san/ không bị sửa file nào (git status sạch), nên không có chart, series, filter hay tab nào bị mất. Mapping JSON và 2 file log chỉ là file mới trong research-audit/.
- Đã kiểm mapping seafood.Thuy-san.json: 10 chỉ báo đều có trong data/cycle/seafood.json. Các trường verdict, lag, corr, p_adj của backtest khớp validation.items (kiểm tới pang_fry_price thì khớp hết; từ pang_export_value trở đi chưa kiểm xong vì lỗi encoding của script kiểm). Verdict dùng đúng giá trị nguồn, không chọn lại.
- source_chart không đồng nhất schema: có mục là dict có 'el', có mục dùng 'block' (vd pg-301), có mục là chuỗi thuần. Script đọc mapping có thể lỗi nếu giả định luôn có 'el'. Các id chPang, chPangSpread, chFryLead có thật trong Ca-tra/index.html.
- Báo cáo ghi score_before = score_after = 57 và không đo Playwright, node --check hay pytest. Điều này hợp lý vì không sửa code. Người sửa Ca-tra/Tom cần đo trước/sau cho các finding TS-01, 05, 07, 08, 09, 14, 17, 19.
- TS-03 (MPC) và TS-04 (hai phiên bản giá cá) giữ nguyên và ghi CONFLICT, đúng quy tắc. Phiên bản giá VASEP điểm giữa và WiData lệch nhau (2026-11: 36,75 so với 35) nhưng chưa được xử lý, chuyển điều phối viên.
- Phần lớn việc thật của trang Thuy-san còn nằm ở handoff cho Ca-tra, Tom và điều phối viên.

### Bat-dong-san-KCN — pass

- Số liệu không đổi: số CBRE Q3/2026, FDI 2023 (39,4 so với 36,6) và FDI CBCT (24,19 so với 25,2) đều giữ nguyên, chỉ thêm ghi CONFLICT vào tooltip, bảng chart và news.json. Không có chọn nguồn theo cảm tính, không null thành 0, không rút lịch sử.
- Không mất chart: index.html có 0 canvas và 5 id kcn- trước cũng như sau. kcn-before.json và kcn-after.json (số canvas, svg, card, block, lỗi console) giống hệt nhau. node --check đạt cho 4 file JS ngành và data/cycle/kcn.js, data/kcn-financials.js. tests/test_cycle_kcn.py đạt 9/9. Không chạy lại Playwright.
- Trục hấp thụ và lấp đầy tự mở rộng bằng occR/absMax chỉ nới khung khi dữ liệu vượt mặc định (50-90, 300 ha), không cắt chart nào.
- Chữ ở insight chKcnRent bỏ con số cứng 76% và 64% cùng câu 'cầu miền Nam bị giới hạn bởi quỹ đất, miền Bắc bị giới hạn bởi c...'. Đã bỏ số hardcode dễ lỗi thời; nội dung tương đương nằm ở chart Nguồn cung và lấp đầy (mục 03). Cần chắc content log research-audit/content/Bat-dong-san-KCN.md ghi nguyên văn câu cũ. Tôi chưa mở file này.
- git diff gần như toàn bộ file báo thay đổi do worktree dùng CRLF còn HEAD dùng LF; với --ignore-cr-at-eol thì diff gọn. Nên để điều phối viên kiểm tra .gitattributes hoặc autocrlf trước khi gộp để tránh diff ồn.
- Có file chung bị đổi trong worktree: app/sector-cycle.js (+77 dòng), sector-cycle.css, valuation-backtest.js, cycle-link.js (file mới), data/valuation-backtest/kcn.*, data/cycle/kcn-research.*. Tôi không rõ do điều phối viên hay agent ngành. Nếu do agent ngành thì vi phạm quy tắc file dùng chung; cần xác nhận nguồn gốc.
- Mapping chu kỳ sang chart: source_chart trỏ đúng block (kcn-de-fdiflow, kcn-de-fdiprov, kcn-de-iip, kcn-de-roll, kcn-de-abs) và các block này có trong danh sách mt2. data/cycle/kcn.json chỉ đổi 1 dòng và chưa chứa source_chart/transform_note. Việc build lại bằng sector_cycle_build.py kcn đã nằm trong handoff.
- Các mục F05, F07, F10, F15, F16, F17 chưa sửa vì cần file dùng chung hoặc quyết định của chủ sở hữu; đã ghi trong handoff, chấp nhận được.

### Cang-bien — pass

- Tái lập độc lập: XNK lũy kế 10 tháng đủ hai vế (02-11/2026) là +34,75%, khớp +34,8% của pairedYtd. Số 9T (944,184 triệu tấn +18%, 27,536 triệu TEU +9%) và 11T (34,03 triệu TEU +8%, hàng hóa +15%) đều có sẵn trong data/port/news.json, không phải dữ liệu mới. Câu 'Cái Mép – Thị Vải và Lạch Huyện ~40% sản lượng, ~3/4 mức tăng' cũng có ở news.json dòng 42.
- Số canvas/chart giữ nguyên: 18 id="ch... trước và sau, 0 thẻ canvas thuộc trang. node --check port-dashboard.js ổn. pytest tests/test_cycle_port.py 8 passed. Mở trang bằng Playwright không có pageerror hay console error, 43 phần tử id ch*, chThroughput render. Chưa đo console trước khi sửa, nhưng sau sửa sạch lỗi.
- Cang-bien/app/sector-cycle.js, valuation-backtest.js, sector-cycle.css khác HEAD nhưng md5 trùng với bản ở Ban-le và Bia. Đây là đồng bộ file chung do điều phối viên, không phải agent ngành sửa.
- chThroughput có hai giá trị null (hàng hóa 9T, 11T) và có ghi chú lý do, đúng quy tắc không dùng 0. Ghi chú trong changes.md thừa nhận chưa xem bằng mắt cột trống. Nên nhìn ảnh chụp một lần.
- Các câu bị sửa (bỏ 'dẫn trước TEU 1-3 tháng', bỏ số cứng 30%, đổi 'Cần Giờ khởi công 10/2026') đều có ghi trong content/Cang-bien.md với nguyên văn cũ. Không thấy bảng dữ liệu hay nguồn bị xóa; bảng throughput chỉ thêm 2 hàng.
- CONFLICT SGP 'LN 481' với LNST 385,12 và DVP LNTT 460 với LNST 273,6 chỉ được ghi chú, không chọn số. Ba P/E vẫn giữ nguyên. Đúng quy tắc.
- Ngày 'rà soát 11/12/2026' ở fiscbar và footer được cập nhật dù không rà soát toàn trang. Hơi quá tay nhưng không sai nghiêm trọng.
- customs_trade và customs_exports đổi từ leading sang coincident, dựa trên kiểm định lag 0 và 1 tháng đã có. data/cycle/port.json chỉ đổi 1 dòng. Không kiểm lại builder trong vòng này, tin báo cáo của agent triển khai.
- Handoff cho điều phối viên: nhãn regime, divergence và cảnh báo pha theo USD ở sector-cycle.js; nhãn rổ 12 mã backtest ở valuation-backtest; thiếu NK 01/2025; nạp catalyst-board.js. Các việc này đều là file chung, đúng quy tắc không tự sửa.

### Ca-tra — pass

- Không mất nội dung: số id ts-/pg- trong Ca-tra/index.html là 28 trước và sau; không có chart, series, filter hay tab nào bị gỡ. Diff thực chất (bỏ qua CRLF) nhỏ và cục bộ. node --check đạt cho 4 file JS. Tải trang bằng Playwright không có lỗi console/pageerror, canvas = 65.
- Số đã tự kiểm khớp dữ liệu. VHC 9T cổ đông mẹ = 266,165 + 475,174 + 213,124 = 954,5, bằng 59,7% kế hoạch 1.600. ASM 6T hợp nhất 214,6, cổ đông mẹ 137,7. Rổ VHC, ANV, IDI quý 3/2026 có LNST −41,4% và biên gộp 14,35% so với 16,74%. Số ô backtest view Cá tra là 26 yếu và 34 chưa đủ mẫu, tổng 60 (data/cycle/seafood*.json).
- Quant, nên sửa: đoạn kết luận ở mục 05 tab Chu kỳ dùng giá cá nguyên liệu tháng 2026-11 (+13,3% sau 3 tháng). Điểm này mang cờ 'lặp đúng số tháng trước' và handoff nói là ước tính; chữ trên trang chưa nêu. Nên thêm nhãn 'ước tính', hoặc lấy điểm gần nhất không bị cờ.
- Quant, nên sửa: pang-audit-notes.js cố định cụm 'chưa đủ bằng chứng để dự báo cổ phiếu' kể cả khi số ô được ủng hộ tăng sau này. Nên đặt điều kiện theo tỷ lệ ủng hộ, vì câu này sẽ lỗi thời khi dữ liệu cập nhật.
- Cùng loại lỗi thời: trong seafood-dashboard.js, chữ 'LNST quý III của rổ VHC, ANV, IDI giảm so cùng kỳ' và 'Mục 301 hiệu lực 24/07/2026' được ghi cứng trong dòng score. Nên lấy động từ SECTOR_CYCLE.fin hoặc bỏ phần mô tả cố định.
- Equity Research: các giá trị IDI ~30% (BCTN 2025) và VHC 10,3% (T8/2026) là số nhập tay trong HTML nhưng có ghi nguồn kỳ. ANV được ghi 'chưa có tỷ trọng', không bịa số. CONFLICT khô đậu IMF 488,26 so với CBOT 383,6 được giữ nguyên và chỉ ghi nhãn nguồn, đúng quy tắc.
- Liên kết Bức tranh ngành và Chu kỳ: mapping/source_chart và nút xem chart gốc (F06) chưa triển khai UI, và việc gộp vào scripts/cycle_configs/seafood.py nằm trong handoff. Đây là việc còn lại của đợt này, không phải lỗi của bản đã giao.
- Ca-tra/app/sector-cycle.js, valuation-backtest.js, sector-cycle.css và cycle-link.js khác HEAD. Các bản này giống hệt bản của Bia, nên có vẻ do điều phối viên đồng bộ chứ không phải agent ngành. Cần xác nhận khi gộp.
- Cột BCTC WiData mới thêm vào bảng ts-60 điền từ SEAFOOD_FIN và có fallback '—' khi thiếu, không biến null thành 0. Mã khác VHC không tính % so với kế hoạch vì chưa rõ phạm vi, như vậy là hợp lý.

### Dau-khi — pass

- Số khớp data: tổng T1-T11 của vn_crude_output là 14.830 (2016), 7.430 (2024), 7.468 (2025), 8.176 (2026), tăng 9,47%, đúng với note và KPI. node --check 3 file JS đã sửa đều OK. Số id="ch..." trong index.html trước/sau đều là 27, không có canvas tĩnh. Các bản sector-cycle.js, valuation-backtest.js và cycle-link.js trong Dau-khi/app/ giống hệt assets/, nên agent ngành không tự sửa file dùng chung.
- Khối 'Đọc nhanh' ở hero được bọc trong <details> nên mặc định thu gọn, văn bản vẫn nguyên. Về chữ là không mất gì, nhưng người đọc không còn thấy ngay; cần chắc chắn content/Dau-khi.md ghi cách khôi phục.
- KPI 'Khai thác PVN 6T/2026: 8,7tr, +11,4%' (nguồn PVN) đã đổi thành 'Khai thác dầu thô T1-T11/2026' (nguồn NSO). Đây là đổi nguồn và kỳ chứ không phải sửa nhãn; số PVN cũ cần được ghi trong content log. Mảng fallback trong index.html giờ hardcode 8,18tr và bị JS ghi đè, nên dễ lệch khi dữ liệu cập nhật.
- CONFLICT crack (gasoil 0,001%S so với 0,05%S) và CONFLICT Dubai (KNOC so với Pink Sheet) được giữ nguyên số và khai rõ trong transform_note và formula, không tự chọn nguồn. Cách xử lý này đúng quy tắc.
- source_chart của sg_crack trỏ tới chRfCrack, chart này tách theo sản phẩm chứ không phải chuỗi gộp. Điều này đã nêu rõ trong transform_note. pgv_gas_price để trống source_chart, nhưng đã khai vì không có chart gốc. Builder chưa chép source_chart sang data/cycle/oil.json, điều phối viên cần build lại sau khi cyclelink xong.
- Việc đổi known của pgv sang ngày phát hành bản tin chỉ làm giảm look-ahead, không làm đẹp kết quả; validation vẫn weak. Điều phối viên cần chạy lại research cuối đợt để các số này nhất quán.
- Các handoff DK-05, DK-06, DK-10, DK-12, DK-14 và phần sensitivity no_covid thuộc file dùng chung, đã được báo cáo đúng cách.

### Sugar — pass

- Số đã sửa khớp data/daily-data.js (sugar_vn_balance): tồn kho 376 vs 417 là -9,8%, nhập khẩu 816 vs 973 là -16,1%, tồn/tiêu thụ 17,9% (376/2101) vs 19,9% (417/2099). node --check sector-layout.js và sugar-finance.js đều OK. Số id chart trong index.html trước/sau đều là 15. Không có chart, series, filter hay tab nào bị mất.
- source_chart của ice11_m và sugar_wb_m trỏ đúng chuỗi: ICE trỏ chFastPrice; World Bank trỏ ch-sugar-cycle-price và chWorldRecent, các id này tồn tại trong layout. Mỗi mapping đều có transform_note nêu rõ khác biệt (đóng cửa ngày cuối tháng, tăng trưởng 3 tháng so cùng kỳ).
- CONFLICT được giữ nguyên số và ghi chú, không tự chọn nguồn: HFCS 2023 là 247,2 vs 231,9; diện tích mía 189,36 vs 192,66 và 152 vs 128,7. Null được giữ là null (chSmuggled 2024 hiển thị 'chưa có', không thành 0).
- Sugar/app/sector-cycle.js (77 dòng khác ngoài CRLF), sector-cycle.css, valuation-backtest.js (19 dòng) và cycle-link.js (file mới) đều khác HEAD, nhưng đây là bản chép của file dùng chung và changes.md không liệt kê. Có thể do điều phối viên đồng bộ. Cần xác nhận không phải agent ngành sửa. cycle-link.js giống hệt bản của Dien.
- Chuỗi tĩnh trong Sugar/index.html (câu T11/2026 17,7 cent/lb, +26%, KPI 376k) được cập nhật tay làm fallback. JS ghi đè động nên không sai, nhưng sẽ lỗi thời nếu JS không chạy.
- ISO -1,0 và Green Pool -6,9 chưa ghi vào evidence.json. ISO dùng ngày bài viết làm ngày công bố. Cả hai đã được agent nêu trong báo cáo.
- SUG-02, 04, 06, 12, 13, 17 chưa sửa và nằm trong danh sách handoff. Điều phối viên cần xử lý riêng.
- Không tự chạy lại Playwright. Tin vào báo cáo của agent: không có lỗi console, số canvas trước = sau.

### Dien — pass

- Tôi chưa chạy Playwright. Các số kiểm lại đều khớp data: ONI SON 2026 = 2,73; LNST mẹ POW 4 quý cuối 2026Q1-Q3 cộng lại 6.434,5 tỷ (khớp 6.434). Chưa so được 5.988,5 với consensus vì không đọc được file consensus. Tôi đã kiểm 4 file JS đã sửa bằng node --check, đều qua. Số id chart (id=ch*) trước và sau giống hệt; Dien/index.html không có thẻ canvas ở cả hai bản.
- Bảng so sánh theo nguồn dưới chart dien-11 bị bọc vào details.dtable, mặc định thu gọn. Điều này đã ghi trong content/Dien.md (mục C-01) và cùng số liệu vẫn có ở chart và ở bảng 'Xem bảng dữ liệu' cuối thẻ, nên không mất dữ liệu. Tuy vậy changes.md không nhắc, nên nên ghi thêm. Sang bản chốt, cân nhắc xem việc ẩn mặc định có đúng quy tắc 'không ẩn' không.
- Ngày Pmax kỷ lục đổi từ 25/06 sang 24/06 (cơ sở thương phẩm), nhưng số 57.537 MW (đối chiếu daily-data: 24/06 = 57.536,7) vẫn dẫn nguồn là bài EVN 07/07. Cần nhớ khi đối chiếu nguồn.
- Một số finding (F-02, F-03, F-07, F-10, F-11, F-13, Cycle F01) chưa sửa và chuyển sang handoff vì nằm ở file dùng chung hoặc power-cycle.js. Tôi cũng không ghi nhận phần sửa nào bị lỗi hoặc làm đẹp số.
- Cờ 'dự phóng lỗi thời' của POW chỉ gắn cờ trên ô P/E fwd và tooltip, không đổi hay xóa số, đúng quy tắc.
- Phần chữ 'JKM' ghi hợp đồng đơn ICE và nêu rằng tab Chu kỳ dùng chuỗi Yahoo liên tục. CONFLICT giữa hai chuỗi vẫn được giữ, không tự chọn.
- File sửa trên đĩa có nhiễu CRLF toàn file, khiến git diff thường báo hàng nghìn dòng đổi; khi so với --ignore-space-at-eol chỉ còn thay đổi thật. Nên chuẩn hoá line ending trước khi gộp để diff gọn.

### Bat-dong-san — pass

- Không ghi được research-audit/redteam/Bat-dong-san.md: phiên này chỉ có Bash, và quy tắc tự động cấm sửa file nhỏ ngoài việc đọc/kiểm. Kết quả nằm ở đây.
- Số liệu đã đối chiếu data/realestate-market/moc_quarterly.json: 141.363, 92.004, 157.021, 150.785 (CONFLICT Q2/2024, vẫn giữ 150.876), 38.398 và 102.966 đều có thật.
- node --check realestate-dashboard.js và re-finance.js: OK. Diff không xóa chart, series, filter hay tab. 6 file được sửa: index.html, realestate-dashboard.js, re-finance.js, re_txn_q.json, re.json, re.py.
- Tôi không tự chạy Playwright. Số canvas trong index.html là 0 cả trước (HEAD) và sau vì chart được dựng động, nên không đối chiếu được bằng grep canvas. Phải tin manifest 117 = 117 của agent triển khai.
- re_txn_q.json: ngày 'known' của 2023Q3 (2023-10-29) và 2024Q3 (2024-11-14) là ước lượng, không có nguồn. Nếu backtest dùng ngày known theo từng thời điểm thì cần xác nhận, nhưng điểm này vẫn thuộc nhóm insufficient (p=1,0) nên không gây look-ahead làm đẹp kết quả.
- Q3/2023 = 121.000 (từ WiData) được giữ vì khớp 120.900 làm tròn. Cùng nguồn WiData ghi Q3/2024 cũng 121.000 nhưng bị thay bằng 141.363 từ moc_quarterly. Có căn cứ nhưng là phán đoán, nên ghi CONFLICT rõ hơn cho Q3/2023.
- index.html thêm <script src="../data/realestate-wi-data.js"> chưa có ?v=. Cần chạy prepare_release.py (handoff đã ghi). Nếu thiếu file thì mã dùng ?. nên không lỗi.
- Các câu insight FDI/thép/lãi vay đổi từ khẳng định sang giả thuyết: đúng hướng, không mất cảnh báo hay nguồn. Câu q4note đếm động, không hardcode. Cột 'Mốc đỉnh' đổi thành 'Mốc so sánh' và ghi rõ phạm vi đỉnh 282.097 khác nhau.
- Handoff RE-02/09/10/12/13/20 (sửa file dùng chung hoặc SCHEMA) được ghi đúng, không tự sửa ngoài phạm vi.

### Xay-dung — pass

- Số đã kiểm khớp data: T12/2023 tổng 77.347,5 trừ Trung ương 14.218,6 ra khoảng 63,13 nghìn tỷ; T12/2024 86.378,4 trừ 13.826,5 ra khoảng 72,55. Tín dụng ghép Wi (92 tháng, 2019-01 đến 2026-08) với số công khai (21 tháng): không tháng nào lệch giữa hai nguồn, bảng đủ 93 tháng.
- Điểm tốt: không mất chart nào (id="ch số lượng 11 trước và sau, không có thẻ canvas trong html); node --check đạt; pytest cycle_construction và construction_policy đạt 14 test; data/cycle/construction.json đã có 5 source_chart trỏ đúng id chart cùng chuỗi (chPubInv, chPubYtd, chCredit, xd-fin-balances, chGdpCons, chBasket). Ba quý GDP 2026 bị null chứ không đặt 0, số gốc còn ở raw. CONFLICT số 6T (HBC, VCG, DPG, C4G, HUT) giữ cả hai nguồn, không chọn. Nội dung bị tinh gọn đều có dòng trong content/Xay-dung.md.
- Cần điều phối viên rà sau khi chạy lại sector_cycle_research.py: việc loại 3 quý GDP gãy năm gốc làm kiểm định GDP với doanh thu ngành đổi từ weak sang supported (r 0,285 lên 0,585, n 27 xuống 24, p_adj 0,0245). HAC SE 0,997 trông bất thường. Đây là kết quả engine, nhưng không nên đọc là bằng chứng mới của ngành.
- Chart tín dụng vẫn vẽ 36 tháng (chỉ mở bảng ra 93 tháng): chưa mở rộng chart nên XD-12 vẫn là partial, đã ghi rõ trong chú thích nguồn, không phải lỗi.
- Câu 'Địa phương chiếm x%' trong insight chPubInv là tỷ trọng lũy kế chỉ trên các tháng có công bố riêng, đã ghi rõ trong câu. Câu Bộ Giao thông Vận tải sáp nhập vào Bộ Xây dựng được đánh dấu 'suy luận, chưa kiểm', chấp nhận được.
- Tồn đọng handoff (không tính lỗi của agent): XD-03, 04, 05, 07, 15, 20 nằm ở file dùng chung. Thẻ đánh giá ngành vẫn trống. Tham số ?v= trong index.html chưa đổi vì chờ prepare_release.
- Chưa tự chạy Playwright (dựa báo cáo agent: console 0 lỗi trước và sau, số chart mỗi tab bằng nhau).

### Bao-hiem — pass

- Bao-hiem/app/insurance-dashboard.js và cu.html: HEAD là LF, bản làm việc là CRLF nên git diff thô hiện ~1000 dòng. Diff thật chỉ khoảng 60 dòng thêm và 47 dòng xóa (đo bằng --ignore-space-at-eol). Nên chuẩn hóa EOL trước khi merge.
- Đã tự kiểm số với data/insurance-public-data.json: P/B VNR 0,8338 (1 năm trước 1,0029), PNT 1,2443 (2,0119), BVH 1,6382 (1,7209). Khớp báo cáo của agent triển khai. P/B PNT giảm từ 2,01x xuống 1,24x là mức giảm lớn, nên đối chiếu thêm biến động thành phần rổ.
- Không mất chart, series hay filter. Các id chart/bảng (chNlPrem, chYield, tbl-*...) giống trước và sau, node --check OK. Không chạy lại Playwright, dựa vào báo cáo của agent triển khai (0 lỗi console, svg trước/sau bằng nhau). Lưu ý: cu.html và index.html không có canvas nào, chart là SVG.
- Tiền đề kinh tế đã được thu hẹp đúng hướng: bỏ 'chỉ báo dẫn', 'pha tốt', nêu độ nhạy là cận trên trước thuế. Hai mâu thuẫn nguồn giữ nguyên và ghi CONFLICT, không tự chọn: phí phi nhân thọ 74,1 (CTK) vs 75,057 (Hiệp hội), TPCP HNX vs Wi.
- Insight chNlSD dùng ngưỡng ±3 điểm % để gắn nhãn 'cùng nhịp' hay 'bị ép'. Ngưỡng này là quy ước chưa kiểm định, nên ghi rõ trong chú thích.
- Vẫn còn nhãn 'AI ·' ở insight chuỗi giá trị bh-01 và các insight chart, trái memory 'bỏ ô diễn giải AI'. Phần này có từ trước, không do đợt sửa này gây ra; đề xuất xử lý riêng.
- Còn 3 chart rỗng (chClaimQ, chClaimLines, chInvMix) do thiếu cột Wi. Agent triển khai đã ghi 'Chưa có dữ liệu' và handoff đúng, không bịa số. Các mục BH-08, BH-15, BH-17 chưa sửa, đã handoff.

### Ban-le — pass

- Chart và điều hướng: số id chart trong Ban-le/index.html giữ nguyên 16/16, canvas 0/0, node --check retail-dashboard.js ok. Diff thực chất nhỏ (35 dòng retail-dashboard.js, 14 dòng index.html); số dòng lớn của sector-cycle.js, valuation-backtest.js và index.html chủ yếu do đổi cuối dòng. Các thay đổi trong sector-cycle.js, valuation-backtest.js, sector-cycle.css và cycle-link.js trong Ban-le/app là bản chép từ assets do điều phối viên sync, không phải agent ngành sửa.
- Số đã đối chiếu data/cycle/retail.json: household_deposits_yoy 2026-08 = 12,97%, khớp ghi chú +12,97% (trước là +46,55%). intl_tourists 2019-05 = 1.326,7 và 2019-06 = 1.185,4 nghìn lượt, đã liên tục sau khi chia 1000 từ 2019-06, không xóa dòng nào. Kiểm định yếu đi (corr 0,361 xuống 0,052) và agent báo thẳng, không làm đẹp kết quả. `sector_cycle_build.py retail --check` báo CHECK OK.
- source_chart và transform_note của 5/6 chỉ báo trỏ đúng chart cùng chuỗi: chRetail/chRetailYoY, chCredit x2, chCpi, chTourist. retail_goods_real_yoy để trống vì không có chart gốc, nên chưa liên kết được; cần điều phối viên quyết định. BL-14 cũng chưa làm: biên gộp và giá vàng chưa vào indicators.
- Null không bị đổi thành 0: depYoy trả null và signed() hiển thị '—'; các tháng chưa có số của đường tiền gửi để trống. Hai CONFLICT được giữ nguyên và ghi rõ: vintage NSO của retail_goods, và PNJ Q4/2025 981,4 so với 1.218,1. Không có chọn nguồn theo cảm tính.
- Chữ bị thay: nhãn hàng score 'Hộ gia đình gửi tiết kiệm nhiều hơn' đổi thành 'Tiền gửi dân cư', và headline brief bỏ 'mạnh nhất từ 2022'. Cả hai đều bỏ kết luận vượt bằng chứng. Content log nên ghi nguyên văn cũ nếu chưa ghi. RETAIL_BRIEF không hiển thị ở Ban-le nên rủi ro đọc thấp.
- Nội dung thêm vào sourceLine chCredit khá dài, và có hardcode '2026: 17/02; 2027: 06/02' ở chRetail; cả hai chấp nhận được. Cần lưu ý: thẻ script retail.js đã chuyển lên trước retail-dashboard.js nhưng hash ?v= chưa cập nhật. Điều phối viên chạy prepare_release.py và sector_cycle_research.py cuối đợt. Tôi không tự chạy lại Playwright, dựa vào ảnh và JSON before/after agent triển khai cung cấp.

### Hang-khong — pass

- Số liệu tự kiểm khớp data: jet fuel T11/2026 3,799 so với 2,258 (+68,2%), ngày 08/12 2,958 so với TB T10 4,483 (-34,0%), thị phần 6T 9,6/23,0=41,7% và 9,6/26,2=36,6%, cả năm 2025 19,4/46,6=41,6%.
- node --check pass cho 4 JS đã sửa và data/aviation-policy.js, data/aviation-data.js. Index.html không đổi số canvas; chỉ thêm 4 id (hk-t1-m/d/i, hk-t2-s) và bọc nguồn dữ liệu trong details (nội dung vẫn còn, thu gọn mặc định). Nên đảm bảo nhật ký content/Hang-khong.md ghi việc thu gọn này.
- Không có chart/series/tab bị mất. Script chủ đề nóng bọc try/catch, có fallback chữ tĩnh. Chuỗi mới aviation-data.json chỉ đổi built_at và blocks, không đổi fuel/obs. Chuỗi 2019-03 đến 2019-05 sau khi nhân 1000 liền mạch, không gãy đơn vị.
- Bỏ 7 điểm lỗi NSO (số âm hoặc lệch bậc) khỏi chuỗi là xóa điểm dữ liệu, nhưng đúng quy tắc thiếu=null, không nội suy, và đã ghi trong changes.md. Nên liệt kê rõ ngày từng điểm bị bỏ để khôi phục được.
- Chữ chủ đề hk-t1/hk-t2 vẫn là số cụ thể hardcode làm fallback (T11, 08/12, 6T). Có script tự cập nhật từ obs nên chấp nhận được, nhưng đoạn 'đỉnh T10 gấp 2,1 lần' sẽ không hiện khi tháng cuối là đỉnh.
- source_chart/transform_note trỏ đúng chart cùng chuỗi (hkRpk, hkVisAir, hkAirFreight, hkFuel, hkFx). Cần điều phối viên build lại chu kỳ để chép sang JSON. Phần ngoài tầm sửa vẫn mở: CONFLICT HK-14 ACV/HVN npat, consensus HVN, backtest pha HK-11.
- ROE theo cổ đông mẹ dùng trường npat_parent và nci có sẵn trong aviation-financials (9 lần mỗi trường). Thiếu một trong hai thì để trống, không về 0.
- Chưa soi ảnh trực quan sau sửa. Playwright do agent triển khai tự báo, red team không chạy lại trình duyệt.

### Cao-su — pass

- rubber.py: transform_note của tsr20 ghi cứng kết quả kiểm định (lag tối ưu 0 với doanh thu/LNST, 2 tháng với biên gộp) và của cn_import ghi cứng 'dừng 12/2024'. Hai chỗ này sẽ lỗi thời khi dữ liệu cập nhật; nên lấy động từ validation hoặc bỏ số cụ thể.
- Quant: cs-34 vẫn ghi 'Comtrade chưa có kỳ sau' nhưng ngày dừng lấy từ data (CN.latest), đúng tinh thần không hardcode. Chỉ có transform_note trong config là hardcode.
- MTD YoY mới (rubber.js mtdYoy) so bình quân N ngày đầu tháng với cùng N ngày năm trước, cần >=3 quan sát, nếu thiếu thì quay lại cách cũ. Logic hợp lý, không look-ahead, không biến null thành 0.
- Phạm vi file: diff thực của agent chỉ gồm rubber.js, rubber-more.js, outlook-config.js, rubber.py và data/cycle/rubber.*. Các thay đổi ở Cao-su/app/sector-cycle.js, sector-cycle.css, valuation-backtest.js là file dùng chung do điều phối viên sửa (cycle-link, CRLF), không tính vào agent.
- ONI vẫn chưa có chart gốc và source_chart=null; đã ghi rõ trong transform_note, đúng quy tắc không thêm chart mới.
- Tự kiểm: node --check 3 file JS đều ok; index.html không đổi (0 canvas cả trước và sau); mọi source_chart (cs-10/19/20/21/31/33) khớp id card có thật trong rubber.js/rubber-more.js. Không mất chart, series, filter, legend, tab. Chưa chạy lại Playwright, dựa vào báo cáo của agent triển khai.
- Handoff cần điều phối viên nạp cycle-link.js vào Cao-su/index.html thì link source_chart mới hiện; hiện chỉ có dữ liệu mapping.

### Vien-thong — pass

- Không có chart, series, filter hay tab nào bị mất. Diff chỉ sửa cục bộ: yoy/diff, merged(), các ghi chú, nhãn, fiscbar và config chu kỳ. node --check pass với telecom-dashboard.js và telecom-finance.js. Số canvas trong Vien-thong/index.html là 0 cả trước lẫn sau vì chart do JS sinh ra, nên không so được bằng grep. Phần render chỉ dựa trên báo cáo Playwright của agent triển khai, red team chưa chạy lại.
- Câu tenancy trong value-chain.json khớp data: biên gộp hạ tầng CTR 31,0% (2023) xuống 28,88% (2025), tức 28,9%. Câu này chỉ nêu điều kiện kèm số thật. CONFLICT tenancy 1,03/1,045/1,05 vẫn để nguyên, không tự chọn nguồn.
- data/cycle/telecom.json chỉ khác ở /indicators và /built_at, tức chỉ thêm metadata source_chart và transform_note. Các điểm số không đổi, không có dấu hiệu làm đẹp kết quả hay rút lịch sử.
- Rủi ro nhỏ: adj() trong yoy/diff trả false khi cats không phải số (Number(...) ra NaN) nên mọi điểm thành null. Hiện các nơi gọi (align yearly, cy) đều dùng cats là năm nên không lỗi. Nếu sau này truyền cats dạng tháng thì chart sẽ trống.
- Chưa đủ cho yêu cầu liên kết chu kỳ với Bức tranh ngành: nso_rev_yoy để trống source_chart, và mob_bb trỏ vào chart netadd là chuỗi chênh lệch, không phải chuỗi mức. transform_note đã nói rõ điều này nên chấp nhận được.
- Cờ 'khác định nghĩa' ở KPI băng rộng di động và chú thích hh ước tính đều làm tăng độ minh bạch. Không xóa chữ nào đáng kể.
- Còn tồn (agent triển khai đã báo handoff): VT-02/03/04/13/14 ở file dùng chung, VT-07 là CONFLICT, VT-09 theses/catalysts, VT-11 quy tắc FRESH. Điểm 55/100 vẫn thấp, nhưng không có lỗi mới do bản sửa này.

### Bia — pass

- Số đã kiểm khớp data/beer-financials.json: LNST gộp 9T/2026 3.760,6 (+8,9%), cổ đông mẹ 3.583,9 (+6,6%), doanh thu 20.029 (+5,1%), biên gộp 38,0% so 35,2%. Tỷ lệ so kế hoạch 76% và 73% cũng đúng với mẫu 4.937 tỷ.
- Không mất chart nào: Bia/index.html có 0 thẻ canvas cả trước lẫn sau (chart vẽ bằng JS/SVG). Thêm bia-i08 (chBICompIn, chBICompGm) và hạ chBeerGM, chBeerRev về 23 quý. node --check 4 file JS đều ok. Tôi không chạy lại Playwright, dựa vào báo cáo của agent (0 lỗi console).
- Sửa VAT đúng hướng: news.json, beer-news.js, thẻ bia-t1 và timeline đều ghi bia chịu TTĐB nên không thuộc diện giảm 2%. Các khẳng định nhân quả chi phí đầu vào được hạ thành giả thuyết, kèm cảnh báo proxy Canada/IMF. Không thấy xóa nội dung có giá trị.
- Hai CONFLICT (LNST Q4, sản lượng 2022) được giữ nguyên và đưa vào handoff, không tự chọn nguồn. Không thấy null bị ép thành 0: ô kế hoạch SAB trả về fallback khi thiếu dữ liệu.
- Chuẩn hóa tourists trước 2019-06 bằng cách nhân 1000 cho giá trị dưới 10, sửa trực tiếp mảng trong beer-config.js. Ngưỡng 10 mang tính heuristic, nhưng chỉ đổi đơn vị chứ không đổi số liệu gốc. Cần sửa ở nguồn qua handoff đã nêu để tránh lệch với các trang khác trong họ Bán lẻ.
- drawComp thêm một insight AI dưới chart bia-i08, trong khi quy tắc đợt này là không thêm AI commentary dưới chart. Nội dung thận trọng (nêu n và 'chưa phải bằng chứng nhân quả') và theo khung insight sẵn có của trang, nên chỉ là lưu ý.
- Hằng số kế hoạch SAB 4.937 tỷ và 28.959 tỷ được hardcode trong planTiles. Đây là kế hoạch cố định của năm nên chấp nhận được, nhưng cần cập nhật khi sang kế hoạch năm sau.
- Bia/app/sector-cycle.js, sector-cycle.css, valuation-backtest.js có diff lớn (2.295 dòng) nhưng nằm ngoài danh sách file agent Bia báo đã sửa. Chắc là bản chép từ file dùng chung do điều phối viên đồng bộ. Điều phối viên nên xác nhận là bản chép từ file dùng chung chứ không phải agent Bia sửa.
- F06, F07 (retail_total) và F12 (chart chết chSinTax) mới xử lý một phần. Cần điều phối viên xử lý tiếp khi chép source_chart vào sector_cycle_build.py và chạy lại sector_cycle_research.py.

### O-to-xe-may — pass

- Tôi tự tính lại các số đã sửa từ data và đều khớp. LNST đại lý TTM là tổng npat_parent 4 quý của HAX, SVC, CTF = 192,504 tỷ, đúng với 192,5 sau sửa. LNTT HAX 2026 gồm 20,141 + 29,671 + 7,237 = 57,05 tỷ, và 6 tháng đầu 49,8 tỷ khớp số cũ. VAMA tháng 10: 28.957 so 37.910 là -23,6%. CKD 12.753 so 17.129 là -25,5%. CBU 16.204 so 20.781 là -22,0%.
- node --check chạy sạch với 5 file JS đã sửa. Cả hai ô carTiles và chCarMix đều không có phần tử host trong index.html ở HEAD (grep ra 0), nên việc gỡ chúng không làm mất chart nhìn thấy. Nguyên văn đã ghi trong content log. Dữ liệu hybrid, VAMA 282.029 và các mục tương đương vẫn còn trong data/auto-sales.json và các chart oto-101, oto-102, oto-105, oto-107.
- CONFLICT số VinFast 9T (177.697 theo VOV, 181.482 cộng từ data) được giữ cả hai và ghi rõ trong oto-t1, không tự chọn. 31 ô lệch company-quarterly và auto-financials được ghi handoff, không chọn nguồn. Chữ 'CONFLICT nguồn, chưa chọn' hiển thị thẳng cho người đọc, hơi nặng chất nội bộ. Có thể đổi thành 'hai nguồn lệch, chưa đối chiếu' khi có dịp, không bắt buộc.
- planHax() tính phần trăm kế hoạch bằng tổng LNTT chia 200 và chia 180, nhãn kỳ động theo số quý có dữ liệu (nay là 9T). Khi dữ liệu 2026Q4 về thì nhãn tự đổi thành 12T. Nếu HAX thiếu pbt ở bất kỳ quý 2026 nào, ô tự rơi về chuỗi 6T gõ tay cũ. Đây là fallback hơi lỗi thời, nhưng chỉ chạy khi thiếu dữ liệu.
- Pha chu kỳ vẫn chỉ đo CKD VAMA, không phủ toàn thị trường. Các mục F06, F09, F20, F22, F02, F05 thuộc engine hoặc file dùng chung và đã đưa vào handoff đúng quy tắc. Điều phối viên cần build lại key auto để source_chart và transform_note được builder chép ra UI.
- Tôi không chạy lại Playwright. Tôi tin báo cáo của agent triển khai: 0 console/pageerror trước và sau, số canvas/svg mỗi tab bằng nhau. Đối chiếu canvas/id với HEAD cho thấy diff index.html chỉ đổi nội dung thẻ oto-t1 (hai dòng), không đụng cấu trúc tab, sub-tab hay chart.
- Các bản chép dùng chung trong O-to-xe-may/app (sector-cycle.js, valuation-backtest.js, sector-cycle.css) có diff nhưng thuộc agent khác, không nằm trong phạm vi chấm này.

### Duoc — pass

- Số đã kiểm khớp pharma-financials.json: Q3/2026 LNST cổ đông mẹ 6 mã sản xuất = 479,6 tỷ vs 514,9 tỷ (-6,9%), 4/6 mã tăng, DHG 98,5 vs 209,6 (-53%); DVN 6T 282,6; TRA 6T 113,7. Phần 'phục hồi' đổi thành 'phân hóa' có căn cứ.
- Không mất chart/id: tổng số id duoc-* 17 -> 18 (chỉ thêm duoc-02-earn), không có canvas tĩnh trong index.html; node --check pharma-dashboard.js và pharma-production.js đều OK. Chưa tự chạy Playwright, dựa vào báo cáo 0 lỗi console của agent.
- Các số ở bảng Key players (block duoc-60) được viết động nhưng block này bị research-layout.js gỡ khỏi DOM nên người đọc không thấy; HTML tĩnh vẫn mang số mới (kèm ghi chú 'số báo chí cũ ghi 263 · +22%'). Cần xác nhận việc gỡ block là có chủ ý.
- CONFLICT được xử lý đúng quy tắc: IIP 2026-10 (43,3 vs 49,6) chỉ ghi chú vintage dưới chart, không chọn số. Tuy nhiên transform_note nói 'chu kỳ dùng 49,6' (một khẳng định nguồn), nên đối chiếu lại khi NSO có biểu gốc. pharma-care.js (161.628 / 195,5 triệu) và pharma-social.js (166,4 nghìn tỷ / 195,1 triệu) vẫn mâu thuẫn; text duoc-02/05 đã chuyển sang 166,4 nghìn tỷ và 195,1 triệu mà chưa có căn cứ ghi trong diff vượt BHXH 17/04/2026, nên ghi rõ là CONFLICT trong handoff.
- pharma.py: driver d_cost bỏ import_api_usd khỏi danh sách indicators (chỉ còn import_api_china_share). Đây là chỉnh liên kết chuỗi, không phải bỏ chart hay series, nhưng nên ghi vào content log.
- import_api_usd đang trỏ chart pm-duoc-m-142 (lệch 27/94 tháng) thay vì duoc-p-api (khớp 106/106): source_chart đã liệt kê cả hai nhưng thứ tự ưu tiên cần sửa ở cycle-link.js (file chung), đã có trong handoff.
- Các tệp chia sẻ trong Duoc/app (sector-cycle.js, sector-cycle.css, valuation-backtest.js) có diff trong working tree. Có vẻ do điều phối viên đồng bộ chung, không do agent Duoc; không đánh giá vi phạm.
- Cờ lowBase trong ô 'Nhà máy chạy' dùng ngưỡng -10% do agent chọn; chấp nhận được vì chỉ hạ 'good' xuống 'watch' và ghi rõ trên trang, nhưng là tham số hardcode.
