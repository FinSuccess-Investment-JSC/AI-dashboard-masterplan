# Content log O-to-xe-may (11/12/2026)

Không xóa chart, bảng dữ liệu, nguồn. Không thực hiện tinh gọn thuần (CC: câu "Kiểm tiếp quý IV...", oto-90, subtitle tile): các câu "Kiểm tiếp..." đã được thay bằng câu có số (mục 2-4); oto-90 và subtitle tile giữ nguyên (nguồn/cảnh báo). Mọi chữ đã đổi, nguyên văn cũ -> mới. Khôi phục: `git diff` / `git show HEAD:<file>`.

| # | Vị trí | Nguyên văn cũ | Nội dung mới | Lý do / nội dung tương đương còn ở đâu |
|---|---|---|---|---|
| 1 | auto-config.js, config carTiles | tile VAMA 9T/2026 282.029 xe, tháng 9 35.094 xe, VinFast 9T 177.697 xe + method + insight | gỡ | Cấu hình chết: index.html không có phần tử `carTiles` (T.tiles thoát khi không có host), không hiển thị. Số tương đương: chart asHero/asGrowth (oto-101/102), KPI Tổng quan. Số VinFast 9T trong data = 181.482 (Σ T1-T9), VAMA 282.029 khớp |
| 2 | auto-config.js, config chCarMix | hbar hybrid 64, nhập khẩu 22, VAMA 12, lắp ráp 2 (%, 9T/2026) | gỡ | Cấu hình chết như trên (không có host). Tương đương: asShare (oto-105 chế độ CKD/CBU), asPower (oto-107) |
| 3 | chAutoGM insight | `Biên gộp đại lý phụ thuộc chiết khấu từ hãng ... Kiểm tiếp doanh số theo hãng và tồn kho xe trong BCTC quý.` | câu động: biên gộp TTM ba đại lý đến quý mới nhất, chênh điểm % so cùng kỳ, doanh thu TTM YoY (tính từ AUTO_FIN) + cơ chế 1 câu | Quan sát có số -> hàm ý; số lấy động |
| 4 | chAutoRev insight | `Doanh thu đại lý đi sát số xe bán; ... Kiểm tiếp quý IV, mùa cao điểm.` | câu động: doanh thu SVC YoY so CKD VAMA và VAMA công bố cùng quý; HAX không cùng phạm vi từ Q2/2026 | câu cũ trái số (SVC không đi sát CKD) |
| 5 | chAutoPE insight | `P/E đại lý dao động mạnh ... Kiểm tiếp lợi nhuận 4 quý ...` | P/E TTM rổ HAX+SVC mới nhất (động, ngày phiên), ghi chỉ là P/E quá khứ, chưa có dự phóng CTCK; P/E rổ ngành tab Định giá gồm cả VEA | tách P/E đại lý khỏi P/E ngành do VEA (F02) |
| 6 | chAutoPlan tile HAX | `Kết quả 6T/2026 · HAX / LNTT 49,8 tỷ / 25% kế hoạch; Q2 doanh thu 1.559 tỷ (+52%)` | tính động từ AUTO_FIN: tổng LNTT các quý 2026 có số, % kế hoạch 180–200 tỷ, LNTT quý mới nhất, Q2 doanh thu + YoY; không đủ số thì rơi về câu cũ | 6T -> 9T theo data (F10/F11) |
| 7 | KPI spk-vamm | fixed `686.661 xe · Q3/2026 · +10,4% so cùng kỳ · 9T/2026: 2.054.213 xe` | calc vammKpi từ window.MOTO.vamm.q | hết hardcode (F10) |
| 8 | KPI LNST đại lý TTM | npat (hợp nhất, gồm NCI) 333,7 tỷ; nhãn `BCTC hợp nhất` | npat_parent (cổ đông mẹ) 192,5 tỷ; nhãn `LNST cổ đông mẹ, TTM` | F03 |
| 9 | KPI spk-carimp | không ghi chú | note: `Hải quan; chart nhập khẩu theo nước dùng chuỗi khác` | F13 (CONFLICT hai chuỗi, giữ cả hai) |
| 10 | Timeline chính sách | thiếu mốc | thêm `2026-01-01 Thuế TTĐB mới (Luật 66/2025/QH15)`; method nêu TTĐB hiện hành | F15 |
| 11 | outlook-config.js imp thẻ 3 | `Đại lý có biên gộp mỏng; khi hãng xe giảm giá cạnh tranh, biên của đại lý co lại dù số xe bán tăng.` | `Đại lý có biên gộp mỏng, chịu chiết khấu từ hãng và cơ cấu xe; đối chiếu với số xe bán ở Bức tranh ngành để tách tác động sản lượng.` | câu cũ là khẳng định không có số |
| 12 | auto-sales.js tile `Doanh số công bố tổng hợp` | sub kết thúc `VinFast ...` | thêm `· tổng có thể đếm trùng phần nhỏ xe Hyundai nhập nguyên chiếc` | F17 |
| 13 | auto-sales.js chCoGrowth src | không nêu | thêm: HAX hợp nhất đại lý VinFast từ Q2/2026, doanh thu không cùng phạm vi | F21 |
| 14 | pkg-dashboard.js SRC.cq | `BCTC hợp nhất quý (Stock Analysis · data/company-quarterly.js)`, url stockanalysis.com | `BCTC hợp nhất quý (VNDirect finfo, đối chiếu Stock Analysis · ...)`, url API finfo | khớp `source` khai trong data/company-quarterly.json (F04 phần nhãn) |
| 15 | index.html oto-t1, dòng VinFast | `VinFast 9T/2026 bàn giao 177.697 xe tại Việt Nam; tháng 9 đạt 23.624 xe` | `VinFast bàn giao tại Việt Nam: tháng 9/2026 đạt 23.624 xe; 9T/2026 theo VOV 177.697 xe, cộng dồn dữ liệu trang 181.482 xe (CONFLICT nguồn, chưa chọn)` | giữ cả hai số, không tự chọn (F10) |
| 16 | index.html oto-t1, dòng mã | `▲ HAX · ▼ đại lý chỉ bán xe xăng` | `HAX (hợp nhất đại lý VinFast từ Q2/2026; kết quả so kế hoạch ở thẻ Kế hoạch và kết quả, tab Tài chính ngành) · đại lý chỉ bán xe xăng (hướng tác động là giả thuyết, chưa có số kiểm chứng)` | mũi tên không số (F11); số HAX nằm ở chAutoPlan |
| 17 | moto-sales.js mEv src | không nêu | thêm `Số điểm VinFast còn ít (mốc năm/quý), đọc như mốc, không phải xu hướng` | F18 |
| 18 | data/auto/news.json ev1 (+ data/auto-news.js dựng lại) | `giảm 17,5%`, `lắp ráp (-7%)`, `nhập khẩu (-24%)` (không rõ nền) | thêm nền: `so tháng 9` và YoY `-23,6%` (28.957 vs 37.910), `-25,5%` (12.753 vs 17.129), `-22,0%` (16.204 vs 20.781) | F16; số đối chiếu data/auto-sales.json |
| 19 | scripts/cycle_configs/auto.py | notes không nêu giới hạn kiểm định; role/note chỉ báo lead | thêm notes: nhãn dẫn là giả thuyết, lag=0, tín dụng/lãi suất 9-10 quý; LNST nhóm do VEA chi phối; dòng đối chiếu YoY 3T động (`_recon_note`); covid_shock stress | F01, F05, F08 |
