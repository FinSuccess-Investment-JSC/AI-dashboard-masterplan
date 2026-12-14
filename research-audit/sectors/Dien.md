# Audit ngành Điện (Dien/) — đợt đọc, 10/12/2026

Phương pháp: đọc tĩnh code + đối chiếu số trong `data/` (không render trình duyệt, không dữ liệu mới). Chi tiết: `Dien.audit.json`. Tab Chu kỳ chỉ truy chỉ báo.

## Scorecard trước: 59/100
| Mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 12/20 | Hardcode khớp (FMP +55,2%, CAGR 2030, than 49,9%) nhưng 3 rổ khác nhau, 2 chuỗi JKM, GSO vs EVN, Pmax 24 vs 25/06, consensus lỗi thời |
| Logic kinh tế | 14/20 | Nhận định theo quy tắc có "không suy ra"; thiếu chuỗi thanh toán EVN, Qc/PPA, giá than thực nhận |
| Insight đầu tư | 11/20 | `sector-assessment/power.json` rỗng (illustration); chưa có luận điểm/catalyst/ngưỡng |
| Tích hợp Bức tranh × Chu kỳ | 9/20 | Chu kỳ dùng GSO, 29 hồ, JKM Yahoo, rổ khác; 5/16 chỉ báo lệch chuỗi |
| Quant | 6/10 | PIT có chuẩn, "Insufficient Evidence" công khai; pha nhiễu, mẫu 6–14 sự kiện |
| Viz | 4/5 | Màu/nguồn nhất quán; KPI fallback tĩnh cũ |
| Cross-tab | 3/5 | Chip→chart tốt; số đếm DN và chuỗi lệch giữa tab |

## Inventory (xem JSON)
41 nhóm chart (≈150 chart thực: gas-supply ~40, p8 ~20, vbt ~25, dien-fin ~20). Tab: mt1 Tổng quan, mt2 Bức tranh (8 sub-tab: Toàn hệ thống, Thủy điện, Than, Khí, Gió-mặt trời, Sản lượng DN, Chính sách, Trúng thầu), mt14 Tài chính (Tài chính ngành, Doanh nghiệp, Định giá/Consensus), mt15 Chu kỳ, mt7 Chủ đề nóng.

## Truy chỉ báo Chu kỳ → chart gốc (16 dòng)
| Chỉ báo | Trạng thái | Bằng chứng |
|---|---|---|
| output (hydro/coal/gas/re) | KHỚP | 2026-10: thủy 261,73 = tổng ngày/31; than 490,19 |
| pmax, mix, fmp, oni, coal_px, lng_jp | KHỚP | FMP 10T26 1.483,4 (+55,2%); WB than 146,4 cả hai |
| output (all) | LỆCH | GSO 29,138 vs EVN 31,58 tỷ kWh (2026-10); YoY 9/2026 +10,8% vs +14,9% |
| inflow | LỆCH | Chu kỳ: Σ 29 hồ (loại Hòa Bình, Sơn La, Lai Châu...); Bức tranh: trung vị n/39 hồ |
| jkm | LỆCH | 08/12/2026: ICE Feb27 24,774 vs Yahoo 26,765 (−7,4%) |
| price basket | LỆCH | vbt 20 mã cap-weight vs chu kỳ 18 mã đều |
| wind/solar, compete, growth, q-* | MỘT PHẦN | khác phép biến đổi/rổ |
| iip | KHÔNG CÓ chart gốc | chỉ ở Chu kỳ; power-demand-detail dùng chuỗi khác |

Validation: nước về hồ vs thủy điện r=0,63 (k=0) → 0,02 (k=3); ONI r=−0,56 (k=0), −0,49 (k=3), +0,05 (k=6) → đồng thời, không dẫn dắt.

## Phát hiện chính (20; 2 P0)
**P0**
- F-01 Consensus POW: LNST 2026F 5.988,5 < LNST 9T26 thực 6.434,5; P/E forward 6,66x > P/E TTM 5,69x. PPC/GEX chỉ 1 dự phóng.
- F-02 Rổ định giá 20 mã: cộng mẹ+con (POW+NT2, PGV+BTP, REE+VSH) và GEX (13,3% vốn hóa, P/E 24,8x) + TV2. P/E 7,20x → 6,43x khi bỏ (−10,7%). Chu kỳ dùng rổ khác.

**P1**
- F-03 P/E percentile 0 trên LNST đỉnh chu kỳ (nhóm khí +226% YoY Q2/26); có `pe_norm` nhưng ít hiển thị.
- F-04 Chu kỳ thủy điện: sản lượng toàn hệ thống (gồm Hòa Bình/Sơn La) vs rổ bị PC1/HDG chi phối (top_share 98–198%).
- F-05 29/39 hồ trong chỉ báo nước về; thiếu Hòa Bình, Sơn La, Lai Châu, Tuyên Quang, Thác Bà.
- F-06 Hai chuỗi JKM (ICE hợp đồng đơn vs Yahoo liên tục).
- F-07/F-08 Ba mức tăng 9T26: EVN +9,3%, GSO +10,06%, bản tin ngày +11,1%; thủy điện 9T26 68,48 (EVN) vs 64,98 (ngày).
- F-09 Pmax kỷ lục: dữ liệu 24/06/2026 (57.536,7 MW), HTML 25/06; so sánh hai cơ sở thương phẩm/đầu cực.
- F-10 Pha nhiễu: 58 lần đổi pha/118 tháng (median run 1); "chưa rõ pha" 28–51%.
- F-11 Nhãn "dẫn dắt" cho ONI/nước về không có bằng chứng độ trễ.
- F-12 "18 doanh nghiệp" = 3 danh sách khác nhau (Tài chính/Consensus thiếu PGV 12,6%, DTK 3,9%; có GEX).
- F-16 Không có lớp kết luận cấp ngành (assessment rỗng).

**P2**: F-13 known FMP 2023–24 sớm hơn ngày đăng (10/02/2025); F-14 KPI fallback cũ (ONI +2,16 vs 2,73); F-15 nhãn "Giảm tốc" khi LNST +216%; F-17 đếm chồng liên kết REE→TMP/CHP/PPC; F-18 consensus mỏng; F-19 gió/IIP 2026-11 cần soát; F-20 câu suy luận EVN thiếu link bằng chứng.

## Sửa an toàn tự động được (không cần dữ liệu mới, không đụng chart)
F-07, F-08 (thêm ghi chú đối chiếu), F-09 (ngày Pmax 24/06 + "cơ sở thương phẩm"), F-13 (known FMP), F-14 (fallback KPI), F-20 (link/"có thể").

## Tinh gọn (chỉ chữ/bảng, không xóa chart)
Bảng `tbl-output-sources-summary` và `compare-table` dien-11 lặp số trên chart; `metrics` trong qpanel lặp KPI strip.

## Danh sách review (không đề xuất bỏ)
Gió/IIP 2026-11; ô "Còn lại 10.407 MW"; chart ẩn dien-25 và khối mt7 legacy; assessment `illustration`; vbt Wi (P/E 6,94x, PIT 3) vs VNDirect (7,11x, PIT 2) chart nào chính; power-demand-detail và gas-supply chưa audit từng chart.

## Hạn chế
Audit tĩnh, chưa render (chặn chạy server cục bộ) — số chart lấy từ code. Tương quan trễ dùng cửa sổ 3 tháng chồng lấn (n hiệu dụng nhỏ).
