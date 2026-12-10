# Audit nghiên cứu: Vật liệu xây dựng (VLXD)

Trang `Vat-lieu-xay-dung/`, khóa chu kỳ `construction_materials`. Audit tĩnh, chỉ đọc, không chạy trình duyệt. Chi tiết: `Vat-lieu-xay-dung.audit.json`.

## Cấu trúc
- mt1 Tổng quan: bản đồ ngành 0.1 chuỗi giá trị, 0.2 vòng đời thi công, 0.3 bản đồ tài sản (định tính). Mục Triển vọng rỗng.
- mt2 Bức tranh ngành: 01 Toàn ngành, 02 Xi măng, 03 Đá & cát, 04 Nhựa đường, 05 Kính & gạch, 06 Chính sách.
- mt14 Tài chính ngành: 01 Tài chính ngành, 02 Doanh nghiệp niêm yết (định giá).
- mt7 Chủ đề nóng; mt15 Chu kỳ ngành (7 mã: HT1, BCC, VLB, KSB, DHA, PLC, VGC).
- Inventory: 116 mục chart/khối (nhiều chart là explorer động; xem limitations), 8 nhóm bảng, 10 khối chữ.

## Truy nguyên 8 chỉ báo chu kỳ
| Chỉ báo | Chart gốc | Kết quả đối chiếu |
|---|---|---|
| iip_nonmetal | xd-25 (mt2 > Kính & gạch) | Khớp 95/95 tháng; chart YoY thô, cycle dùng yoy3m trên chỉ số dựng lại |
| public_investment | xd-as-pi (mt2 > Nhựa đường) | Khớp 95/95; không có chart ở Xi măng/Đá |
| credit_construction | Không có trên VLXD | Chỉ ở trang Xây dựng; cycle cờ gãy 2026-08/09, chart không cờ |
| cement_export_usd | xd-21 (Xi măng 2.3) | Khớp (chênh làm tròn) |
| coal_australia | xd-coal (Xi măng 2.1) | LỆCH: cycle WB bình quân tháng 146,4; chart ICE cuối tháng 154,75 (T11/2026) |
| lng_japan | xdg-energy (Kính & gạch) | Khớp 95/95 |
| apartments_completed | xdg-apt (Kính & gạch) | Khớp 26/26; chuỗi thất thường, thiếu 2025Q2/Q4 |
| cement_output_nso | xd-20 (Xi măng 2.2) | LỆCH cách xử lý: cycle loại từ 2025-05, chart vẽ nguyên |

Tab Chu kỳ không có liên kết nào quay về chart gốc (sector-cycle.js không có href tới Bức tranh).

## Phát hiện chính
- P0 F01: hero nói đầu tư công kéo vật liệu "1-3 quý sau"; kiểm định cho lag 0, corr 0,198 (CI [-0,23; 0,55], p_adj 1,0). Chart cầu chỉ có trong tab Nhựa đường.
- P0 F02: sản lượng xi măng NSO gãy 2025-05 (17,08 -> 9,98) và nhảy qua lại hai mức. Chart, KPI lũy kế (+4,9% 11T), YoY T4/2026 -38,6% dùng nguyên; chú thích đổ cho "cách NSO cập nhật ước tính", trái với cycle.
- P1 F03: tab Chu kỳ không liên kết ngược; 4/8 chỉ báo có chart cùng chuỗi.
- P1 F04: ba định nghĩa "than Newcastle" (WB tháng, ICE cuối tháng, ICE cuối quý).
- P1 F05: 1/24 cặp kiểm định "supported" (tín dụng -> biên gộp, corr 0,385, p HAC 0,001 nhưng CI chạm 0): mong manh, không có cơ chế.
- P1 F06: pha "expansion" hiện tại có excess âm ở mọi horizon (-2,6% / -5,7% / -5,5% / -5,5%); contraction 7 tháng, recovery 5 tháng "insufficient"; survivorship chưa đo.
- P1 F07: công suất xi măng >130 triệu tấn (insight, policy) vs ~120 triệu (config chu kỳ).
- P1 F08: Đánh giá ngành và Catalyst rỗng, dù có sự kiện có ngày (thuế XK clinker hết hạn giảm 31/12/2026, CBAM 01/02/2027, giá điện -2% từ 01/11/2026).
- P1 F09: khối định giá dùng khóa `construction` (17 mã gồm nhà thầu, BOT), nhãn "Xây dựng" (chưa xác minh có gắn trên VLXD).
- P1 F10, F11: `?? 0` cho tháng thiếu (pub_inv_local 2023-12, 2024-12) và nhãn "9T/" cứng trong khi số tính đến T11 (909,9 nghìn tỷ). Hai lỗi này tự sửa được, hiển thị ở trang Xây dựng.
- P1 F12: Q3/2026 NPAT +173% do VGC chi phối 64,5% (ex-top +85%).
- P2 F14-F18: mốc tĩnh cũ, KPI PCB40 dựa trên 2 điểm quý, giá vùng Viện KTXD dừng Q4/2025, hạn chế IIP liên hoàn, chart ứng trước kiểu nhà thầu.

## Driver map
- Cầu: vốn NSNN (xd-as-pi), căn hộ hoàn thành, IIP, sản lượng và XK xi măng, thương mại gạch kính.
- Giá: Viện KTXD (đến Q4/2025), đá WiData, nhựa đường nội địa; xi măng chỉ 2 điểm quý.
- Chi phí: than, bitum, soda ash, LNG/LPG, điện.
- Biên và lợi nhuận: biên gộp theo nhóm, VGC theo nhóm sản phẩm, PLC theo mảng, CFO/nợ.
- Định giá: P/E, P/B nhanh, rổ VNDirect, backtest định giá.
- Chính sách: 6 module.
- Thiếu: tỷ lệ sử dụng công suất, tiêu thụ xi măng theo lượng, giá xi măng tháng, nối chu kỳ với định giá.

## Điểm trước sửa: 52/100
| Mục | Điểm | Lý do |
|---|---|---|
| Nhất quán dữ liệu | 11/20 | Số khớp raw nhưng 3 định nghĩa than, gãy xi măng, 120 vs 130, nhãn 9T, missing->0 |
| Logic kinh tế | 12/20 | Chuỗi rõ, nêu hạn chế proxy; luận điểm dẫn trước trái kiểm định |
| Giá trị đầu tư | 9/20 | Catalyst và đánh giá rỗng; thiếu ASP, utilization |
| Tích hợp Bức tranh x Chu kỳ | 8/20 | Không liên kết ngược; 2 chỉ báo lệch, 1 không có chart |
| Quant | 6/10 | Quy trình tốt; 1/24 supported, phản chứng pha, survivorship |
| Hiển thị | 3/5 | Không xác minh được; missing->0, thiếu cờ gãy |
| Liên tab | 3/5 | IIP ở tab Kính & gạch; cầu chỉ ở Nhựa đường |

## Cần người xem (giữ nguyên)
xd-02 còn hiển thị hay không; khối định giá có gắn trên VLXD không; phạm vi chuỗi căn hộ Wi 74977; các mô-đun định tính vlxd-chain/life/assetmap; chart phân tán giá vùng và mirror FOB.

## Hạn chế
- Không dựng trình duyệt (server tĩnh bị từ chối): kết luận hiển thị lấy từ mã.
- Explorer đá/cát (1.981 chuỗi), giá vùng, kính gạch liệt kê theo mã nguồn.
- construction-dashboard.js, xd-frame.js dùng chung với trang Xây dựng; F10, F11, F13 hiển thị ở đó.
