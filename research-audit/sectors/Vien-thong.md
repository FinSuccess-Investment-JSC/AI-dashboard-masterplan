# Audit Viễn thông (Phase 1-3, chỉ đọc) - 11/12/2026

Trang: `Vien-thong/` · khóa chu kỳ `telecom` · chế độ `momentum` · chi tiết: `Vien-thong.audit.json`.

## Cấu trúc
- mt1 Tổng quan (00 Bản đồ ngành, 01 Triển vọng) · mt2 Bức tranh (01 Toàn thị trường, 02 Di động & 5G, 03 Internet cố định, 04 TowerCo, 05 Chính sách) · mt14 Tài chính ngành (Tài chính, DN niêm yết, Định giá, Consensus) · mt7 Chủ đề nóng · mt15 Chu kỳ ngành.
- Inventory: 52 nhóm chart/khối (nhiều id gộp), 7 nhóm bảng. Khoảng 10 chart dựng trong code nhưng ẩn (quy tắc FRESH 2025 hoặc benchmark dừng 2024) hoặc không gắn vào panel nào (orphan). Không đề xuất xóa.
- Dữ liệu: `data/telecom-industry.json`, `telecom-financials.json` (35 quý, 11 mã), `telecom-policy.js`, `telecom-news.json`, `cycle/telecom.json`, `valuation-backtest/telecom.json`, `consensus-telecom.js`.

## Điểm hiện tại: 50/100
| Mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 11/20 | Cycle raw khớp financials 100%; lỗi YoY 2021, tenancy 3 giá trị, mob_bb > tổng thuê bao |
| Logic kinh tế | 13/20 | Chọn momentum có cơ chế ngành; cơ chế biên CTR bị dữ liệu bác |
| Insight đầu tư | 10/20 | Đánh giá ngành/Catalyst trống; không ARPU; VGI 82% vốn hóa rổ |
| Tích hợp Bức tranh x Chu kỳ | 5/20 | Chu kỳ không tham chiếu chart nào của Bức tranh |
| Quant | 5/10 | Phương pháp chặt, trung thực (0/18 supported) nhưng target bị VGI chi phối |
| Viz | 3/5 | Khung đồng nhất, nguồn dưới mọi chart; chart ẩn/orphan, trục thời gian không đều |
| Cross-tab | 3/5 | Số 5G thống nhất; tenancy, độ phủ 5G không |

## Truy xuất chỉ báo chu kỳ (6 chỉ báo)
| Chỉ báo | Chart gốc trong Bức tranh | Kết quả |
|---|---|---|
| fox_rev_yoy | Không có chart quý; gần: `vt-fx-fox-scope` (năm), `vt-fin-pnl` (mt14) | Dữ liệu khớp 35/35 quý; 2025 = 19.507 tỷ |
| ctr_rev_yoy | Gần: `vt-tw-seg` (năm) | Khớp (13.940 vs 13.938); best lag = 0, chưa chứng minh "dẫn" |
| fox_capex | Chỉ ở mt14 `vt-fin-capex-*` | Khớp; lag 6 corr 0,109, npat -0,029 sai chiều |
| fox_gm | `vt-fin-margin` (mt14) | Khớp; biên quý 51,07% -> 43,35% chưa có chart giải thích |
| nso_rev_yoy | KHÔNG có (Bức tranh chỉ có NSO năm) | 6 điểm; năm 2025 +6,9% vs quý 5,1/6,5/6,7 lệch vintage |
| mob_bb | KPI mobile + `vt-gr-netadd/pen` | Khác tập điểm; 131,7 (2026-07) > tổng thuê bao 121,3 |

Chuỗi điều khiển momentum (FOX+CTR/3 tháng) không có chart gốc. Kiểm định: 0/18 supported, 9 mẫu nhỏ.

## Finding chính
- **P0 VT-01** `telecom-dashboard.js:134-135`: yoy/diff theo chỉ số, cats thiếu 2020 nên điểm 2021 là thay đổi 2 năm (fix_bb +30,4% thay vì ~+14%; tăng ròng +4,5 thay vì ~2,25 triệu). Ảnh hưởng `vt-gr-yoy`, `vt-gr-netadd`, `vt-fx-fox`. Sửa an toàn: chỉ tính khi hai năm liền kề.
- **P0 VT-02** Định giá ngành: VGI = 82% vốn hóa rổ; P/E 16,6 ở P1,7 (rẻ) nhưng P/E chuẩn hóa 5N = 32,06; LNST VGI chịu tỷ giá. Cần mặc định `pe_ex_top1` và cảnh báo.
- P1 VT-03/04 Chu kỳ: target gồm VGI (top_share LNST 92%/90%/120%); nhãn "Chậm lại" Q3/2026 do CTR (hiệu ứng nền) trong khi FOX tăng tốc 12,6% -> 17,6% -> 20,0%.
- P1 VT-05 Không chỉ báo nào có link chart gốc; VT-14 nhãn "leading" chưa có bằng chứng.
- P1 VT-06/07/12 Dữ liệu: mob_bb 131,7 > tổng thuê bao; tenancy CTR 1,03/1,045/1,05 (653 trạm >=2 khách thuê ngụ ý >= 1,054); độ phủ 5G trộn 26% - 39,5% - 91,2%.
- P1 VT-08 `value-chain.json:725` "biên lợi nhuận tăng" trái dữ liệu (biên gộp hạ tầng 31,0% -> 28,9%, tenancy phẳng).
- P1 VT-09 Đánh giá ngành & Catalyst trống (`sector-assessment/telecom.json`); VT-13 consensus mỏng (FOX, VGI 0 CTCK; pe_fwd null; có thể tính P/E forward theo kế hoạch VGI 20,2x, FOX 10,0x, CTR 12,0x).
- P1 VT-10/11 Hiển thị: 27,2 triệu thuê bao 5G lặp hai tháng (dedup 45 ngày vs 46); quy tắc FRESH làm MobiFone, ASEAN, tỷ trọng Viettel của CTR (60%) biến mất không dấu.
- P1 VT-15 Thiếu mắt xích Price/ARPU (vẫn vẽ được "doanh thu ÷ thuê bao" thô từ dữ liệu sẵn có).
- P2 VT-16..21: trục hạng mục khoảng thời gian không đều (12.000 lặp 4 lần), nhãn cứng "25/11/2026", tin cũ 10/11, mục tiêu 68.457 trạm vs thực 35.304, đơn vị lẫn ở `vt-fin-conversion`, hardcode.

## Auto-fix an toàn (không cần dữ liệu mới, không đụng chart)
VT-01, VT-08, VT-10, VT-18, VT-19, VT-20, VT-21.

## Cần người xem (không đụng)
Tenancy đúng nguồn nào; định nghĩa 26%/39,52% độ phủ 5G; nguồn mob_bb 2026-07; ngoại lệ FRESH cho tỷ trọng Viettel/CTR; 8 chart orphan; NSO 2025 vs quý.

## Hạn chế audit
Không mở trình duyệt (server local bị từ chối): trạng thái rendered/ẩn suy ra từ code và dữ liệu. Không dùng dữ liệu mới. Chart định giá/backtest dùng khung chung, chỉ kiểm kết quả telecom (reliability = insufficient, percentile 60T chỉ 33 tháng).
