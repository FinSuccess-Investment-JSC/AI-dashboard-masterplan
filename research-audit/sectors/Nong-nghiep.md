# Audit Nông nghiệp (agri) — 11/12/2026, chỉ đọc

Phạm vi: `Nong-nghiep/` (mt1, mt2 x7 sub, mt14 x3 sub, mt7, mt15 Chu kỳ). Chi tiết: `Nong-nghiep.audit.json`.
Không render trình duyệt; chart lấy từ mã nguồn (58 thẻ tĩnh, chưa tính phần JS chèn: Định giá, lưới xu hướng DN, Chu kỳ).

## Điểm trước: 50/100
Dữ liệu 11/20 · Logic kinh tế 12/20 · Insight 9/20 · Tích hợp Bức tranh x Chu kỳ 6/20 · Quant 6/10 · Viz 4/5 · Cross-tab 2/5.

## Chu kỳ
Chế độ momentum/no_phase (hợp lý: rổ không thuần nhất). Chỉ động lượng yoy3m của xuất khẩu 6 nhóm (Hải quan), Nov-2026 = +7,2%.
Kiểm định: 1/19 cặp supported (exp_rice_usd -> doanh thu rổ, r=0,51, n=27, p_adj=0,016). Còn lại weak/insufficient, 6/19 sai dấu.

## Truy xuất chỉ báo (7)
| Chỉ báo | Chart gốc trong Bức tranh | Khớp |
|---|---|---|
| exp_agri_core_usd | không có chart tổng; thành phần ở nn-40 (mt2/04) | tổng 6 nhóm khớp 95/95 tháng (Nov 2.305,0454) |
| exp_rice_usd | nn-40 gạo | 95/95 khớp |
| exp_fruit_usd | nn-40 rau quả | 95/95 khớp |
| rice_vn5_wb | nn-31, nn-43 (WB); chart chính nn-33 dùng FAO | 143/143 khớp; WB 437,1 vs FAO 457,84 (Nov) |
| urea_wb | nn-30, nn-31 | 143/143 khớp |
| ffpi_cereals | KHÔNG (nn-54 chỉ FFPI chung, 1 điểm) | - |
| noaa_oni | KHÔNG (ONI 2026-10 = +2,73, cực đoan) | - |

## Findings chính
- P0 F01: ba rổ khác nhau. Định giá ~20 mã (GVR 48% trọng số, có đường, thủy sản, chăn nuôi), Tài chính ngành mặc định 17 mã, Chu kỳ 9 mã. P/E 12,61x / percentile 3,3 là của rổ nặng cao su.
- P0 F02: Tài chính ngành mặc định gồm đường + cao su: TTM LNST 17.097 tỷ vs 3.879 tỷ (rổ 7 mã Chu kỳ); doanh thu 126.065 vs 43.139.
- P1 F03: LNST rổ 7 mã do 1 mã chi phối 60-90%; nhãn pha expansion/slowdown gắn lên quý nhiễu dù ngành no_phase.
- P1 F04: ONI known 12 ngày sau tháng nhãn, nghi look-ahead ~1 tháng (cần xác minh).
- P1 F05: 2/7 chỉ báo không có chart gốc; không link hai chiều Chu kỳ <-> Bức tranh.
- P1 F06: 45% kim ngạch chỉ báo là cà phê/điều/tiêu/chè nhưng rổ không có doanh nghiệp tương ứng; 74% doanh thu rổ là VSF+PAN.
- P1 F07: dấu kỳ vọng sai (giá gạo -> biên gộp r=-0,49; urê +0,18).
- P1 F08-F09: MAE (làm tròn) vs Hải quan lệch (gạo -9,7% vs -8,6%); cầu nối cà phê dùng số làm tròn (p1 4.431 vs 4.528/4.545).
- P1 F10-F11: số cứng lỗi thời (413,9 gạo T10; catalyst Robusta T11 đã có, -30% yoy; bảng Hải quan T4/2026).
- P1 F12-F13: P/E SSC 353,6x trong khi LNST TTM -4,2 tỷ; HAG/PAN P/E thấp do quý 1-2/2026 phồng.
- P1 F14: Đánh giá ngành là placeholder, không catalyst. F15: định giá 'Insufficient Evidence' (13/109 tháng).
- P2: nn-51 trộn đơn vị; mã chết nn-31; chú thích '25 mã'; metadata role.

## Auto-fixable (an toàn, không đụng chart)
F10 (thay số cứng bằng giá trị từ series), F18 (xóa dòng null thừa), F19 (chú thích, ngày P/E, lõi mặc định), F21 (metadata).

## Danh sách review (không đề xuất bỏ)
nn-25 tỉnh, nn-81 độ nhạy, nn-45 biểu T4, 21 thẻ nn-fin-*, ListedCompare/CompanyTrend, số liệu 7 module chính sách.

## Hạn chế
Không render; không kiểm quy ước ONI offline; chưa đọc từng thẻ tài chính; không tách được lợi nhuận một lần.
