# Audit Vận tải biển (khóa chu kỳ: ship)

Chỉ đọc, 11/12/2026. Chi tiết: Van-tai-bien.audit.json.

## Cấu trúc
- mt1 Tổng quan ngành (00 Bản đồ, 01 Triển vọng)
- mt2 Bức tranh ngành (Toàn ngành, Tàu dầu thô, Tàu SP & hóa chất, Hàng rời, Container, Chi phí & giá tàu, Tuyến & địa chính trị, Chính sách)
- mt14 Tài chính ngành (01 Tài chính, 02 DN niêm yết, 03 Định giá)
- mt7 Chủ đề nóng
- mt15 Chu kỳ

## Scorecard trước: 56/100
- data_consistency: 11/20, Hardcode lỗi thời/sai (VT-01,03,04,09,13), hợp nhất vs cổ đông mẹ lệch 15%
- economic_logic: 13/20, Cơ chế cước-TC-LN rõ, cú sốc Hormuz gắn cờ; nhưng nhân quả Hormuz-BDTI và op Toàn ngành=BDI chưa khớp LN
- investment_insight: 11/20, Có catalyst, đồng hồ TC; thiếu nối cước -> TCE/DT -> EPS và định giá chu kỳ
- integration: 9/20, 2/8 chỉ báo không có chart gốc, pw_hormuz khác định nghĩa, phân kỳ op vs fin không hiển thị
- quant: 6/10, HAC+Holm+bootstrap tốt, nhưng mẫu nhỏ, supported khả nghi xu hướng, B<A
- viz: 3/5, Chart dày, có bảng dữ liệu; dual scale ÷10, hardcode
- cross_tab: 3/5, Có link giữa tab nhưng số lệch giữa Tài chính/Chu kỳ/Key players

## Truy vết chỉ báo Chu kỳ (8)
- bdti: khớp nguồn, lệch phép gộp | chTanker (vt-10, mt2 › 02), KPI spk-bdti
- bcti: khớp nguồn, lệch gộp tháng | chTanker (vt-10) và chBctiDaily (vt-70, mt2 › 03)
- bdi: khớp; khác gộp | chBdi (vt-20), chBdiDaily (vt-65), spk-bdi
- bsi: có chart nhưng KHÔNG cùng lịch sử | chBdiSubc (vt-65c, mt2 › 04) chỉ theo phiên từ 2026-09
- pw_hormuz_tanker: KHÁC chuỗi | chChoke (vt-40), chHormuzDaily (vt-41): KHÁC định nghĩa
- vn_overseas_freight: KHỚP số, LỆCH nhãn | chSea (vt-21) đường "Ngoài nước"
- vn_imports: KHÔNG có chart gốc tương ứng | KHÔNG có chart riêng; chTrade (vt-30) vẽ XK+NK
- gscpi: KHÔNG có chart gốc | KHÔNG có chart nào

## Findings
- [P0] VT-01 Van-tai-bien/app/shipping-dashboard.js (insight chTanker, catalyst row 1): Insight chart BDTI hardcode "mức cao nhất của chuỗi, gấp hơn 5 lần một năm trước". Dữ liệu: BDTI 5.198 (09/12/2026) < đỉnh 7.019 (30/10/2026); 5.198/1.319 (12/2025) = 3,9x. Catalyst ghi "Cao nhất chuỗi từ 2023" và gắn good. KPI cat-bdti-x tính động nhưng văn bản thì không. Sửa: Sinh câu từ dữ liệu: so với max chuỗi và tỷ lệ YoY tính được; bỏ "5 lần" cứng. (auto)
- [P0] VT-02 data/cycle/ship.json views.all + scripts/cycle_configs/ship.py: Pha view Toàn ngành lấy op = BDI (hàng rời) nhưng LNST ngành do tàu dầu: 2026Q3 PVT đóng góp +111,8 trên tổng thay đổi +108,3 (top_share 1,03); 12/35 quý top_share>1 (2023Q1: 703x). Pha op "stable" (11/2026) trong khi pha lợi nhuận "slowdown"; RESEARCH.md ghi "Giảm tốc". Người đọc nhận hai pha khác nhau. Sửa: Hiển thị pha vận hành và pha lợi nhuận cạnh nhau có nhãn phân kỳ; đưa npat_yoy_ex_top (đã có) làm cảnh báo tập trung vào tab Chu kỳ.
- [P1] VT-03 Van-tai-bien/app/shipping-dashboard.js (insight chTrade): Hardcode "XNK tăng trên 25% lũy kế"; dữ liệu 11T/2026 YoY +46,2% (9T +43,7%). Sửa: Tính động từ chuỗi. (auto)
- [P1] VT-04 Van-tai-bien/app/shipping-dashboard.js (insight chSea): Nhãn hardcode "Lũy kế 9T/2026" nhưng số tính tới tháng 11 (11T: đường biển +15,2%, ngoài nước +14,6%). Sửa: Dùng nhãn kỳ động theo tháng cuối chuỗi. (auto)
- [P1] VT-05 scripts/cycle_configs/ship.py indicator vn_overseas_freight: Nhãn "đường biển ngoài nước" vs chart chSea "Ngoài nước (mọi phương thức)", cùng số 5.019,58. vn_sea_freight (đường biển) không dùng. Sửa: Thống nhất nhãn theo định nghĩa NSO; chỉ đổi chữ. (auto)
- [P1] VT-06 chart BDTI/BDI vs tab Chu kỳ: Cùng chỉ số nhưng chart dùng phiên cuối tháng, Chu kỳ dùng trung bình ngày (BDTI 2026-10: 7.019 vs 7.341; BDI 2026-09: 3.113 vs 3.408). Nguồn ghi khác nhau (CNBC/WiData vs East Money). Sửa: Ghi rõ phép gộp ở chart-sub và tab Chu kỳ. (auto)
- [P1] VT-07 ship.json indicators vn_imports, gscpi, bsi, pw_hormuz: 2/8 chỉ báo không có chart gốc; pw_hormuz khác đơn vị/phạm vi với chChoke; bsi chỉ có chart từ 2026-09. 3 cặp "supported" (bsi, vn_imports, gscpi) dựa vào chuỗi người dùng không kiểm tra được trong Bức tranh. Sửa: Cần chart mới (GSCPI, nhập khẩu, BSI lịch sử) giữ nguyên chuỗi, người dùng quyết.
- [P1] VT-08 data/cycle/ship.json validation.items: Verdict supported cho gm_chg của bdi/bsi/gscpi/vn_imports (r 0,74-0,82) trên biên gộp tổng hợp 8 mã, n=29-31 quý chồng lấn YoY; gscpi là level; nhiều lag chạm biên [0,4]. Có thể do xu hướng chung thay vì quan hệ dẫn. Sửa: Thêm kiểm định trên sai phân hoặc bỏ giai đoạn Hormuz; ghi cảnh báo cạnh verdict.
- [P1] VT-09 Van-tai-bien/index.html vt-60: Key players: VTO 6T LNST 79,6 (+77%) vs data/ship-financials.json 109,4 (+118%); PVT 1.066 vs 1.093,8 (hợp nhất) hoặc 897,8 (cổ đông mẹ); HAH 818 (hợp nhất) vs 672,1 (cổ đông mẹ dùng ở Chu kỳ). Q3/2026 đã công bố (PVT LNST 9T 1.583 hợp nhất > kế hoạch 1.200) nhưng bảng dừng ở 6T, %KH 89%. Sửa: Đồng bộ từ ship-financials.json, ghi hợp nhất/cổ đông mẹ và kỳ; cập nhật 9T.
- [P1] VT-10 Tab Tài chính (npat) vs Chu kỳ (npat_parent): Q3/2026 tổng LNST 997,1 (hợp nhất gồm NCI) ở Tài chính vs 845,4 (cổ đông mẹ) ở Chu kỳ; Q3/2025: 871,6 vs 737,1. Chênh 15-18%, không ghi chú. Sửa: Ghi nhãn hợp nhất/cổ đông mẹ trên cả hai tab. (auto)
- [P1] VT-11 Van-tai-bien/index.html vt-02 + Van-tai-bien/app/shipping-dashboard.js (chChoke): "Cước tanker ở đỉnh vì Hormuz đóng": Hormuz đóng từ 03/2026 (DWT 0,84M) nhưng BDTI trung bình 3.084 (T3), 2.038 (T6, DWT hồi 8,4M), 7.341 (T10, DWT 0,40M): quan hệ không đơn điệu, chưa phân tích cung tàu bị kẹt/bảo hiểm. "Biển Đỏ hồi một nửa" trong khi Bab el-Mandeb 26-28 lượt/ngày = 36% mức 2023 (74) và giảm từ ~36 (T1-T7/2026) xuống ~27 từ T8. Sửa: Sửa câu: hai pha (sốc T3, leo thang T9-T10), Biển Đỏ ~36% mức 2023 và đang giảm. (auto)
- [P1] VT-12 scripts/cycle_configs/ship.py pw_hormuz_tanker: Chỉ báo Hormuz direction +1, kiểm định ra dấu ngược cả 3 target (|r|<0,17, n 26-27) và chỉ ~9 tháng shock: là biến regime, không phải chỉ báo chu kỳ. Mô tả "<1 triệu DWT từ 03/2026" sai với T4-T7 (2,4-8,6M). Sửa: Đặt direction -1/ghi regime; sửa mô tả. (auto)
- [P1] VT-13 Van-tai-bien/app/shipping-dashboard.js chOrderbook, insight chBdi vs series/drybulk_orderbook_fleet_pct.json: Chart: orderbook hàng rời 14% "cung chặt nhất", insight chBdi "orderbook hàng rời thấp". Raw Breakwave 30/11/2026: 16,1% (11/2025: 11,0%), tăng 5,1 đ.p. Chart không có xu hướng. Sửa: Ghi cả hai điểm và ngày; sửa câu "cung chặt". (auto)
- [P1] VT-14 data/valuation-backtest/ship.js; KPI spk-pe: KPI/chart nêu P/E trailing 6,05x (thấp nhất 3 năm: 5,9-12,6x) và catalyst "Thị trường chưa trả cho cước đột biến" trong khi LN đang ở đỉnh chu kỳ. Backtest: P/E chuẩn hóa 5N = 8,34x, evidence "Insufficient Evidence", percentile chỉ 49 tháng, 0 mẫu OOS. Rổ 185 gồm cả PVP (công ty con PVT, tính trùng LN) trong khi Chu kỳ loại PVP. Sửa: Hiển thị P/E chuẩn hóa/P/B cạnh trailing; ghi "trailing tại đỉnh"; thống nhất xử lý PVP.
- [P1] VT-15 Van-tai-bien/index.html (số hardcode snapshot 10/10/2026): fiscbar "rà soát 09/11/2026" khi data tới 09/12/2026: catalyst BDI "vùng 2.900-3.200 từ T5" (thực tế T6 2.501, T10 2.714 cuối tháng), TC Aframax 77,5 vs ~55 cứng. Sửa: Gắn ngày snapshot cạnh số cứng hoặc tính động.
- [P2] VT-16 data/cycle/ship.json views.*.events: Ngày xác nhận B trước tín hiệu A ở 2 sự kiện (tanker 2025-09: B 26/07/2025 < A 01/10/2025; all 2021-08: B 26/08 < A 01/09). Config nói công bố "cuối quý + 30" nhưng thực tế dùng report_date hoặc hạn 45/90 ngày (7 quý 2018-19). Sửa: Sửa meta_notes; gắn cờ B trước A. (auto)
- [P2] VT-17 Van-tai-bien/app/peer-valuation.js vs assets/peer-valuation.js: Bản trang và assets lệch; 14 file app khác assets (chart-types, sector-visuals,...): rủi ro đồng bộ. Sửa: Đồng bộ qua quy trình sync.

## Ứng viên tinh gọn chữ
- vt-02 (3 đoạn chữ) và chart-insight lặp số có sẵn trong chart/KPI: Rút còn 1 câu + link chart (chỉ chữ)
- vt-62 bảng cuối 2025/Q2/mới nhất: Lặp BDI/BSI ở chBdi, chTc1y*
- vt-t1..t4 thẻ chủ đề cũ (ẩn): Đã có luồng tin; trùng vt-02

## Cần người dùng xem
- vt-82 ô trống: Khoảng cách, Tấn-dặm, TEU, Công suất sử dụng, VLSFO, SCFI/HARPEX (chưa có dữ liệu)
- chOrderbook gom số rời từ 3 báo cáo
- vt-80/81 sơ đồ tĩnh: giá trị phân tích chưa đánh giá
- vt-90 bảng nguồn
- vtb-policy (6 module) chưa đọc kỹ nội dung
- chShipStocks chỉ 4/8 mã, từ 2026-08
- Catalyst: ngưỡng đổi đánh giá (BDTI<3000, Hormuz>50, Brent<80) tùy ý, cần người dùng chốt

## Hạn chế
- Không chạy được trình duyệt (server local bị từ chối) nên inventory chart dựa trên code/HTML, không đếm DOM thật; vt-fin-* và peer-valuation liệt kê theo nhóm.
- Không đọc đầy đủ vtb-policy, shipping-news, sector-assessment, catalyst-board.
- Không đối chiếu số hardcode BIMCO/Clarksons với nguồn gốc (không có dữ liệu mới).