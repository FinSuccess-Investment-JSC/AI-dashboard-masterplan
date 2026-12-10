# Audit ngành Sữa (Sua) - Phase 1-3, chỉ đọc (11/12/2026)

Trang `Sua/`, khóa chu kỳ `dairy`, chế độ **momentum** (không gán 4 pha). Chi tiết đầy đủ: `Sua.audit.json`. Không chạy trình duyệt, không tải dữ liệu mới.

## Cấu trúc
- mt1 Tổng quan: Bản đồ ngành (chuỗi giá trị, chSO1, chSO2), Triển vọng (3 biến), Đánh giá ngành (RỖNG).
- mt2 Bức tranh: 01 Toàn ngành (sua-10/11/12, heatmap) · 02 Nguồn sữa (10 chart sua-s01..s10) · 03 Giá đầu vào -> biên (sua-20/21/22) · 04 Thị trường & tiêu dùng (9 chart sua-m01..m09) · 05 Chính sách & thuế (Policy Monitor).
- mt14 Tài chính ngành: 22 chart sua-fin-*, Doanh nghiệp niêm yết (sua-06, so sánh, sua-60, sua-03), Định giá (4 chart, lịch sử, backtest, consensus).
- mt7 Chủ đề nóng (28 bài, 29 sự kiện, 6 chủ đề) · mt15 Chu kỳ (5 khu).
- Inventory: 72 mục chart/khối, 6 nhóm bảng, 8 khối chữ lớn.

## Scorecard trước: 57/100
| Mục | Điểm | Lý do |
|---|---|---|
| Nhất quán dữ liệu | 11/20 | 6/7 chuỗi chu kỳ khớp chart, nhưng LNST company-quarterly lệch VNDirect (-22% Q1/2026), hardcode 6T lỗi thời, 3 phạm vi rổ, 4 mức P/E |
| Logic kinh tế | 14/20 | Chuỗi sữa bột -> giá vốn -> biên -> LNST đúng và có kiểm định; trừ điểm cho luận điểm "sữa bột biên cao" không bằng chứng |
| Insight đầu tư | 11/20 | Chủ đề nóng có next_check; Đánh giá/catalyst rỗng, thiếu xuất khẩu và chất lượng lợi nhuận |
| Tích hợp Bức tranh x Chu kỳ | 9/20 | Không có liên kết chỉ báo -> chart; 2/8 không có chart gốc; chDairyLag nói "chưa kiểm định" dù cycle đã có |
| Quant | 6/10 | HAC/Holm/bootstrap trung thực (3/21 supported) nhưng n=24 chồng lấn, VNM chi phối |
| Viz | 3/5 | Chưa kiểm trình duyệt; ngày kết thúc chuỗi lệch, thẻ mồ côi |
| Cross-tab | 3/5 | QNS, nhãn P/E, LNST chưa thống nhất giữa tab |

## Chu kỳ: truy vết chỉ báo (7 chỉ báo + 1 composite)
| Chỉ báo | Chart gốc (tab) | So sánh dữ liệu | Kiểm định (n=24 quý) |
|---|---|---|---|
| smp_price | chDairyInput, KPI spk-smp (mt2/Giá đầu vào) | 45/45 điểm 2023-01..2026-09 khớp tuyệt đối; cycle có từ 2015 | gm_chg lag 5T r=-0,84 supported; npat lag 5T r=-0,44 supported |
| wmp_price | chDairyInput, spk-wmp | 45/45 khớp | gm_chg lag 5T r=-0,72 supported; npat weak |
| imp_milk_value | chDSImpYear/Month (mt2/Nguồn sữa) | 118/118 khớp | weak |
| milk_output | chMilk, chMilkYoY | 106/106 khớp | weak |
| milkpowder_output | chMilkPowder | 106/106 khớp | weak, sai dấu với LNST và biên |
| cpi_food_yoy | chMilkYoY | 93/93 khớp, NHÃN LỆCH | weak |
| retail_goods | KHÔNG CÓ chart trong Sua | 106/106 khớp RETAIL_PUBLIC | weak, sai dấu 3/3 |
| dairy_demand (composite) | KHÔNG CÓ chart gốc | 0,5 bán lẻ + 0,25 sữa tươi + 0,25 sữa bột | không kiểm riêng |

Kết luận: 6/7 chỉ báo trùng chart về giá trị nhưng giao diện không có liên kết; chỉ báo duy nhất có bằng chứng (giá SMP/WMP dẫn biên ~5 tháng) lại không nằm trong nhãn động lượng chính. Tính chính xác của nhãn "Tăng tốc" (g3 11/2026 = +10,3%) dựa 50% vào bán lẻ danh nghĩa.

## Findings (P0 = 2, P1 = 13, P2 = 6)
**P0**
- SUA-01: LNST VNM/MCM trong `data/company-quarterly.js` (Stock Analysis) lệch VNDirect: Q1/2026 1.891,4 vs 2.428,7 (-22%), Q2/2026 2.846,4 vs 3.167,0, FY2025 8.417 vs 9.410; net margin Q1/2026 hiển thị 11,7% vs 15,0%. Q3 khớp. Ảnh hưởng sua-06, sua-21, so sánh. Cần chọn một nguồn.
- SUA-02: Thẻ kế hoạch/Chủ đề dùng 6T/2026 (LNST 5.643 "55% kế hoạch") trong khi có 9T (8.605 tỷ, 87,6% KH); 5.643/9.828 = 57,4%, không phải 55%. Sửa an toàn từ `news.json`. auto_fixable.

**P1**
- SUA-03 Composite cầu 50% bán lẻ danh nghĩa, chưa kiểm định; SUA-04 NSO sữa tươi 2023 1.999,7 -> 2024 1.666,2 (-16,7%) nghi gãy chuỗi, chưa gắn cờ.
- SUA-05 Ba rổ "toàn ngành" khác nhau (Tài chính ngành gồm QNS: Q3/2026 doanh thu 23.887 vs rổ chu kỳ 20.813).
- SUA-06 LNST rổ Q3/2026 +33% bị nền âm IDP (45% mức tăng); VNM thuần +17%, lợi nhuận sau chi phí bán hàng/quản lý chỉ +5,4%.
- SUA-07 Chỉ báo không có link chart gốc; SUA-08 nhãn CPI lệch; SUA-09 "P/E rổ" thực chất chỉ VNM và 4 mức P/E khác nhau (10,06 / 10,12 / 10,39 / 11,18).
- SUA-10 Luận điểm "sữa bột biên cao" không bằng chứng (r=-0,09 với LNST). auto_fixable (chữ).
- SUA-11 WMP/SMP dừng 09/2026 (FAO) so với GDT +33,5% trong tin; nhãn nguồn Triển vọng sai. auto_fixable (nhãn).
- SUA-12 sua-22 nói "chưa kiểm định" dù cycle có kiểm định mạnh; SUA-13 hardcode lệch (NZ 28% vs 30,5%, Mỹ 18% vs 8,8%, đàn bò 350.000 vs 330.000).
- SUA-14 Đánh giá ngành/catalyst rỗng; SUA-15 thiếu động lực xuất khẩu, ASP, tồn kho.

**P2**: SUA-16 backtest định giá insufficient, VNM 75% rổ, note 74 vs 49 tháng; SUA-17 giới hạn kiểm định (n=24, HAC lag 2); SUA-18 `fin[]` vẫn có nhãn pha; SUA-19 chDairyInput ngày kết thúc lệch, lịch sử chỉ từ 2023; SUA-20 cấu hình mồ côi; SUA-21 câu "thị trường nội địa không còn tăng" quá mạnh (auto_fixable, chữ).

## Có thể sửa tự động an toàn (không cần dữ liệu mới, không đụng chart)
SUA-02, SUA-09 (nhãn), SUA-10, SUA-11 (nhãn nguồn), SUA-21: đều là chữ/nhãn trong `Sua/app/dairy-config.js`, `Sua/app/outlook-config.js`, `Sua/index.html`, `Sua/app/dairy-market.js`.

## Tinh gọn nội dung (chỉ chữ/bảng)
Câu "Kiểm tiếp ..." cuối insight; insight lặp số trong dairy-supply; thẻ sua-t1 lặp topic vnm trong news.json.

## Cần người dùng xem (không đề xuất xóa)
dairyTimeline và chDairyModels không thấy host; 4 chart peer-valuation đang hiển thị; số NSO 2023-2024; nguồn 350.000 bò.

## Hạn chế
Không chạy trình duyệt; không tải dữ liệu mới; chưa đọc từng dòng 22 chart sua-fin-* và Policy Monitor.
