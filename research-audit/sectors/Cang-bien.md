# Audit nghiên cứu: Cảng & kho bãi (Cang-bien), khóa chu kỳ `port`

Chế độ chỉ đọc, 10/12/2026. Chi tiết: `Cang-bien.audit.json` (76 mục chart/thẻ, 20 finding, 5 ánh xạ chỉ báo + 3 khoảng trống).

## Cấu trúc trang
- mt1 Tổng quan ngành: map (cg-70), cluster (cg-60/62/64/65/66), outlook (cg-02 văn bản, cg-09 bảng), 6 ô KPI.
- mt2 Bức tranh ngành: volume, tariff, freight, logistics, projects, policy (port-frame.js sắp lại các thẻ cg-*).
- mt14 Tài chính ngành: fin (22 thẻ cg-fin-*), companies, valuation (peer, lịch sử, backtest, consensus).
- mt7 Chủ đề nóng (28 sự kiện, 7 chủ đề); mt15 Chu kỳ ngành (sector-cycle.js).

## Driver map (rút gọn)
Thương mại XNK -> khối lượng qua cảng -> sản lượng x giá bốc xếp -> biên gộp -> LNST -> P/E.
- Cầu: chTrade, chPwMonthly, chPortCalls, chThroughput, chSea. Cung: chNewCap, chCapex, cg-62/64.
- Giá: chTariff, chTariffIdx, chPpi, WCI/FBX. Biên/chi phí/capex/lợi nhuận: nhóm cg-fin-*, q-gm, q-npat.
- Định giá: chSectorVal, valuation-backtest, peer-valuation, consensus. Chính sách: cg-cs-01..05.
- Khoảng trống: chưa có chuỗi TEU theo tháng; tồn kho không áp dụng; price/margin/earnings chưa có chỉ báo trong Chu kỳ.

## Truy xuất chỉ báo Chu kỳ -> chart gốc (trọng tâm)
| Chỉ báo | Chart gốc (mt2) | Khớp số | Bằng chứng / hạn chế |
|---|---|---|---|
| customs_trade | chTrade (cg-10), volume | Khớp: 2026-11 = 65.332,40 + 61.081,65 = 126.414,04 | r 0,833 với doanh thu (n 25, supported); chart vẽ X, N rời, không vẽ tổng/YoY 3T; thiếu NK 01/2025 |
| customs_exports | chTrade, series Xuất khẩu | Khớp 2026-10 = 64.670,4 | r 0,81 lag 1; USD gộp giá |
| overseas_freight | chSea (cg-14), series 2 | Số khớp, định nghĩa LỆCH | NSO "mọi phương thức" vs cycle "đường biển"; r 0,08 (weak) |
| sea_freight | chSea, series 1 + spk-sea | Khớp 2026-11 = 13.521,06 | r 0,12 (weak); đội tàu VN, không phải thông lượng cảng |
| pw_container_total | chPwMonthly (cg-23) | Khớp 2026-10 = 5,131 | r âm (-0,21; tự tính -0,39); phủ ~15-20% TEU cả nước |
- Không có chỉ báo nào gắn trường `source_chart_id`; tab Chu kỳ không link sang chart gốc.
- Không có chart/dataset cho TEU theo tháng (VPA), dù là thước đo volume đúng nhất (chỉ nằm trong port-news ev1/ev2).

## Phát hiện chính (20; P0 = 5, P1 = 10, P2 = 5)
P0
- F01 Thiếu NK 01/2025 -> g3 tổng XNK null 2025-01..04 và 2026-01..04, pha "Chưa rõ" 8 tháng, chuỗi xác nhận gãy (`op.rows`, `data_quality.gaps`).
- F02 Pha "Mở rộng" do kim ngạch USD +51% g3 (T11/2026); TEU VPA T10 +8,4%, PortWatch +3,0%, NSO ngoài nước g3 +8,5% không xác nhận.
- F03 `port-dashboard.js:90` hardcode "lũy kế khoảng 30%"; số tính lại: 11T +46,2%, 5T +52,4%.
- F05 `cg-02`, `chThroughput` hardcode TEU 5T +14%; port-news ev1/ev2: 11T +8%, T10 +8,4% (giảm tốc, mô tả "tăng hai chữ số" lỗi thời).
P1
- F04 `tradeYtd` không ghép cặp tháng: +40,2% thay vì +46,2%.
- F06 Ba P/E cho nhãn "Cảng biển": 10,54x (7 mã), 9,22x (backtest 12 mã), 9,26x (consensus 12 mã).
- F07 "Định giá đã chiết khấu" P/E 10,5x trailing chứa ~600 tỷ một lần (GMD); loại ra ~11,7x; percentile 5% với n = 0.
- F08 `cg-30` dùng 6T, trộn LNTT/LN/LNST; PHP 9T vượt kế hoạch, SGP 9T 410 vs KH 385-481, DVP plan 460 (LNTT) vs 273,6 (LNST).
- F09 "Cần Giờ khởi công đúng 10/2026" trái port-news ev11 (lùi 2027).
- F10 Chu kỳ không truy được về chart; overseas_freight lệch định nghĩa.
- F11 PortWatch gọi "mọi cảng VN" nhưng 61,4 triệu tấn/năm vs 34,36 triệu TEU; tương quan ngược.
- F12 Vai trò "leading" trái kiểm định (lag 0-1).
- F13 Regime "down" 19 tháng khi tăng trưởng +11% đến +23%.
- F14 Vận hành Mở rộng nhưng lợi nhuận Giảm tốc (biên gộp Q3 38,5% vs 47,5% Q2); chưa có kết luận divergence.
- F15 Đánh giá ngành/Catalyst rỗng; PORT_BRIEF không hiển thị (catalyst-board.js không nạp).
P2: F16 XNK Q3 29,6% vs 35,7%; F17 WCI hardcode; F18 mẫu pha nhỏ, không độ nhạy Covid; F19 ngưỡng sử dụng bến tùy ý; F20 mã chBdi chết, ngày rà soát cũ.

## Sửa an toàn (auto_fixable = true)
F03, F04, F05, F09 (text/logic trong `port-dashboard.js`, `index.html`); F11, F12, F13 (nhãn trong `scripts/cycle_configs/port.py`, cần build lại cycle). Không xóa/ẩn chart nào.

## Ứng viên tinh gọn (chỉ chữ/bảng)
chart-insight chTrade (lặp số), cg-02, cột "Ý nghĩa" cg-09, tbl-throughput + cg-12, hero "Đọc nhanh", insight chTariff.

## Chấm điểm trước (/100)
| Mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 8/20 | Chart và cycle khớp số; nhưng gap NK, ba P/E, số cứng 30%/14%/6T |
| Logic kinh tế | 11/20 | Chuỗi đúng, config trung thực; pha theo USD, nhãn leading, d_volume trái bằng chứng |
| Insight đầu tư | 9/20 | Nhiều chart có câu hỏi rõ; đánh giá ngành rỗng, P/E không loại một lần |
| Tích hợp Bức tranh x Chu kỳ | 5/20 | Chung dataset nhưng không link, một chỉ báo lệch định nghĩa |
| Định lượng | 6/10 | Holm/bootstrap/known-date có; mẫu nhỏ, rổ định giá khác rổ chu kỳ |
| Trình bày | 4/5 | Nhất quán, nguồn rõ; lỗi nhỏ |
| Liên tab | 2/5 | TEU 14% vs 8%, kế hoạch 6T vs 9T |
| Tổng | 45/100 | |

## Hạn chế audit
Không render trình duyệt (chạy máy chủ cục bộ bị từ chối); chưa mở từng series cg-fin-*, consensus, valuation; không tải dữ liệu mới; các số tự tính là ước tính từ file repo.
