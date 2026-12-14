# Audit ngành Thép (chỉ đọc, 11/12/2026)

File đầy đủ: `research-audit/sectors/Thep.audit.json`. Trang `Thep/`, khóa chu kỳ `steel`. Không sửa file ứng dụng/dữ liệu.

## Cấu trúc và quy mô
- Tab lớn: mt1 Tổng quan (bản đồ ngành), mt2 Bức tranh ngành (01 Toàn ngành, 02 Thép xây dựng, 03 HRC, 04 CRC/tôn mạ/ống, 05 Thép Trung Quốc, 06 Chính sách), mt14 Tài chính ngành (01 Tài chính, 02 Doanh nghiệp + Consensus, 03 Định giá), mt7 Chủ đề nóng, mtcy Chu kỳ ngành (s1-s5).
- Inventory tĩnh: 102 mục chart (gộp nhóm), 9 bảng, 14 khối chữ lớn. Gồm 45 chart China (th-cn-*), 22 chart tài chính (steel-fin-*), 9 module chính sách.
- Chart cũ (th-10, th-11, th-13, th-15, th-16, th-20, th-30-old) nằm trong fold ẩn: giữ nguyên, không đề xuất bỏ.

## Truy xuất chỉ báo Chu kỳ (6 chỉ báo + 2 chuỗi pha)
| Chỉ báo | Chart gốc | Kết quả đối chiếu |
|---|---|---|
| ore_spot | th-rb-29 (mt2/all) | Cùng Wi 203221; chart lấy cuối tháng, cycle lấy bình quân (2024-03: 855,5 vs 783) |
| coal_spot | th-rb-29 | Lệch chuỗi: th-cn-16 dùng STEEL_PUBLIC.coke (2026-09: 1.956,5 vs 2.400,4) |
| rebar_vn | th-rb-27/28 (mt2/rebar) | Khớp từng điểm, nhưng 14,21 đứng yên Jul-Nov 2026 |
| steel_rolled_vn | th-rb-21 (mt2/rebar) | LỆCH hai phiên bản (2024-03: 1.171,7 vs 1.540,8) |
| steel_export_usd | th-30 (mt2/all) | Khớp (2026-10 = 799,9894) |
| spread_rebar_cn | KHÔNG có | Chart spread lò cao đã bỏ 03/12/2026 |
| steel_bar (pha view XD) | th-rb-21 | Lệch như steel_rolled |

Chưa vào cycle dù chart đã có: đầu tư công NSNN (th-rb-210), giá HRC (th-hrc-px), bán HRC VSA (th-17), nhập khẩu, tồn kho CISA.

## Findings (21; P0 = 4, P1 = 11, P2 = 6)
**P0**
- TH-01 Hai phiên bản NSO cho steel_rolled/steel_bar: 69/94 tháng lệch >0,5%, YoY 2025-03 +27,5% (cycle) vs -3,0% (chart). Pha chạy trên bản STEEL_PUBLIC.
- TH-02 Pha điều khiển bởi sản lượng nhưng kiểm định: revenue r=0,27, LNST r=-0,02, biên r=-0,23. Nhãn "Mở rộng" không phải chu kỳ lợi nhuận.
- TH-03 LNST gộp do HPG chi phối: Q1/2026 top_share 1,01, YoY +155,5% so với ex-HPG -21,2%.
- TH-04 Ghi chú "dẫn trước biên gộp" không được ủng hộ (gm lag 0, p_adj 1); ore_spot trái dấu với biên; "supported" của ore_spot chạm lag biên 6.

**P1**
- TH-05 CB300 HPG 14,21 suốt 5 tháng, 8/9 hãng khác cũng đứng yên, vẫn hiển thị như thực.
- TH-06 Hai chuỗi than cốc khác nhau trên cùng trang (lệch 17-22%).
- TH-07 spread_rebar_cn không có chart gốc; hệ số 1,6/0,5 giả định; dùng rebar thay HRC.
- TH-08 Cycle không link chart gốc; chỉ báo cầu/HRC/tồn kho chưa vào cycle.
- TH-09 Chính sách 3.2: thép thô 2025 = 24,7 / 9T 23,2 (+29%) vs data 22,61 / 18,22 (+11,7%).
- TH-10 Chính sách 3.1: 784 nghìn tỷ +19,8% vs chart 781,1 +22,8%.
- TH-11 Hardcode lỗi thời "04/11/2026", BCTC "giữ như 04/11" dù STEEL_FIN đã có 2026Q3; HPG 9T LN hợp nhất 23.746 vs cổ đông mẹ 23.582.
- TH-12 Consensus HPG: P/E fwd 6,45 > TTM 6,15; LNST26F 26.190 hàm ý Q4 ~2.608 so Q3 8.217; 23/23 MUA.
- TH-13 KPI P/E 5,98x ở đỉnh lợi nhuận không cảnh báo; 3 P/B khác nhau cùng ngày (1,0988; 1,0362; 1,13). (auto)
- TH-14 th-cn-16: nhãn đơn vị CNY/tấn cho thép phế (USD/tấn), spanGaps=true. (auto)
- TH-15 Chart (cuối tháng) vs cycle (bình quân tháng) không ghi trên card.

**P2**
- TH-16 Nhãn kỳ gõ cứng "T3/2026", "9T/2026" (steel-rebar.js:234,256,289). (auto)
- TH-17 NSO chưa hiệu chỉnh công suất 2020-2023; mẫu nhỏ 24/30 cặp; vintage.
- TH-18 Đánh giá ngành/Catalyst rỗng (steel.json: theses [], catalysts []); catalyst-board.js không nạp.
- TH-19 Phân kỳ giá cổ phiếu (-18,4%/1Y) và LNST (+133% Q3) không được diễn giải.
- TH-20 valuation-history-chart loại P/E>60, P/B>10 không marker N/M. (auto)
- TH-21 Câu nhân quả chung chung (hero, policy 1.1, 3.1).

## Nhận định chu kỳ và quant
- Chuỗi kinh tế riêng ngành tốt (quặng/than -> giá -> lượng -> biên) nhưng pha lại đo khối lượng; fundamental cycle (LNST Q3/2026 +133%) và market cycle (rổ -18,4%/1Y) tách rời, chưa nối.
- Kiểm định chuẩn (Newey-West, Holm, bootstrap, OOS, PIT cấp 2), 3/30 cặp supported, 24/30 mẫu nhỏ.
- valuation-backtest: P/B ưu tiên đúng (P/E "bẫy chu kỳ"); HPG 88,4% vốn hóa; reliability snapshot = insufficient.

## Ứng viên tinh gọn (chỉ chữ/bảng)
th-60 "Chi tiết" (lặp số tài chính, lỗi thời); topics.background trong steel-news (lặp số chart); insight policy 2.1-3.2 (lặp số hàng trong chart); th-90 (không khớp pipeline).

## Scorecard trước (51/100)
- Nhất quán dữ liệu 8/20: hai phiên bản NSO, hai chuỗi than cốc, CB300 stale, hardcode cũ.
- Logic kinh tế 13/20: chuỗi tốt; pha không giải thích lợi nhuận.
- Insight đầu tư 11/20: phong phú nhưng thiếu spread HRC, tồn kho VN, catalyst trống.
- Tích hợp Bức tranh x Chu kỳ 6/20: không link chart gốc, 2/6 khớp.
- Quant 6/10, Viz 3/5, Liên tab 4/5.

## Review list (giữ nguyên, cần người xem)
th-05 tỷ trọng không ghi kỳ; th-all-prod nguồn VSA; th-rb-23; th-xk-hrcus/stack; th-cap-map gaps; 45 chart China và 22 chart tài chính chưa kiểm từng series; hidden of-rest.

## Giới hạn
Không chạy trình duyệt; không gọi Wi/MCP; DOM runtime suy từ mã; các số đối chiếu chỉ từ file trong repo.
