# Cao su (rubber) – nghiên cứu bản chất chu kỳ và dữ liệu (scout, 10/12/2026)

## 1. Chuỗi kinh tế
Cầu lốp xe toàn cầu (ô tô OE ~30-40%, thay thế ~60%; Trung Quốc = nhà nhập NR lớn nhất) -> nhập NR/tồn kho kho SHFE -> **giá NR (TSR20/RSS3/SVR10, giá thay thế BR/SR theo Brent)** -> ASP xuất khẩu VN -> biên gộp mảng mủ (chi phí khai thác gần như cố định: nhân công + khấu hao vườn cây, nên đòn bẩy giá lớn) -> LNST -> cổ phiếu.
Cung phản ứng chậm: cây cao su 5-7 năm mới cho mủ; thời tiết/ENSO ảnh hưởng sản lượng với độ trễ 6-12 tháng; công ty VN (GVR hệ thống) là price-taker, giá bán bám SGX/SVR10 với chênh lệch gần như ổn định. Mảng lốp (DRC, CSM, SRC) là người mua NR: biên bị ép khi giá NR/Brent tăng, hưởng lợi khi giá giảm, được bù một phần bằng giá bán lốp (trễ 1-2 quý) và xuất khẩu lốp (Mỹ, thuế quan). Mảng KCN/đền bù đất của GVR/PHR/DPR/TRC là chu kỳ khác (BĐS KCN, thu thất thường), làm nhiễu LNST nên cần dùng biên gộp mảng mủ hoặc loại KCN khi xác nhận.
Phân biệt: chu kỳ kinh doanh = giá NR + sản lượng; chu kỳ lợi nhuận = biên mủ có trễ 0-1 quý + thu thất thường (thanh lý, đền bù, KCN); chu kỳ giá cổ phiếu thường đi trước giá NR vài tháng (kỳ vọng).

## 2. Chỉ báo (data/raw/cycle/rubber/series/<id>.json, định dạng chuẩn; origin = data/rubber-data.json)
| id | vai trò | chiều | độ trễ công bố | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| wb_tsr20 | leading | + | ~4 ngày | World Bank Pink Sheet (SGX/SICOM) USD/kg | 2015-01..2026-11 | actual |
| wb_rss3 | coincident | + | ~4 | World Bank | 2015-01..2026-11 | actual |
| shfe_ru_usd, shfe_br_usd | leading, BR là chi phí lốp | + / - | 1 | Sina Finance + ECB (CNY/USD) | 2023-01 / 2023-07..2026-11 | partial |
| vn_svr10_arbc | coincident | + | 1 | ARBC (giá ngày VRA) | 2023-01..2026-11 | partial |
| vn_rubber_export_qty/value/unit_value | coincident (unit_value=proxy ASP) | + | ~6 | Hải quan | 2019-01..2026-11 | actual (sơ bộ cuối chuỗi) / proxy |
| cn_nr_sr_import_qty | leading (cầu TQ) | + | ~18 | GACC bảng 14 (làm tròn 10 nghìn tấn) | 2022-01..2026-10 | actual |
| cn_tire_output | coincident (cầu lốp) | + | ~16 | NBS | 2019-03..2026-10 (thiếu T1-T2 mỗi năm) | partial |
| cn_tire_export_qty | coincident | + | ~18 | GACC bảng 13 | 2022-01..2026-10 | actual |
| cn_cv_sales | coincident | + | ~12 | MIIT/CAAM | 2025-01..2026-10 (22 tháng) | partial, quá ngắn |
| shfe_nr_stock | lagging (tồn kho) | - | 0 | SHFE tuần -> cuối tháng | 2023-01..2026-11 | partial |
| oni | leading (cung, 6-12 tháng) | + | ~38 | NOAA CPC | 2015-01..2026-10 | actual |
| brent_wb | leading (chi phí lốp) | - cho lốp | ~4 | World Bank | 2015-01..2026-11 | actual |
| dpr_asp_published, dpr_sold_t, dpr_tapped_t | coincident (1 DN) | + | ~20 | DPR báo cáo SXKD tháng | 2023-12..2026-10 | partial, chỉ minh họa |

Kiểm nhanh (quý, n=27, tương quan Pearson, chưa hiệu chỉnh): TSR20 yoy vs thay đổi biên gộp yoy: GVR +0.68 (lag 0q), +0.75 (lag 1q); TRC +0.62/+0.66; PHR/DPR yếu (KCN/đền bù nhiễu); vs doanh thu yoy: GVR 0.58, PHR 0.47. Lốp: DRC dGM -0.40 (lag 2q), CSM -0.44 (lag 1q), doanh thu lốp không liên hệ với NR yoy (CSM/SRC gần 0 hoặc âm); sản lượng lốp TQ yoy không giải thích doanh thu DRC/CSM/SRC (r 0.2 hoặc âm). TSR20 yoy vs đơn giá xuất VN yoy r=0.94 (xác nhận proxy ASP); lượng xuất khẩu VN gần như không tương quan giá (r~0). ONI -> TSR yoy cao nhất ở lag 4 quý (r 0.47, n=43), phù hợp giả thuyết thắt cung sau El Niño. ONI hiện +2.7 (El Niño mạnh) -> ủng hộ giá năm 2027 (cần kiểm HAC khi chạy chính thức).

## 3. Chỉ báo điều khiển pha (op) đề xuất
- Nhóm mủ (upstream, GVR/PHR/DPR/TRC...): **op = wb_tsr20 (USD/kg), g = yoy3m, d = đổi hướng 3 tháng**, vì giá là biến quyết định biên và có độ phủ 2015+ liên tục, công bố nhanh. Xác nhận: LNST hoặc biên gộp quý nhóm (loại/ghi chú KCN, đền bù). Chỉ báo phụ: vn_rubber_export_unit_value (proxy ASP), oni (dẫn dắt dài), shfe_nr_stock (tồn kho, chiều -).
- Nhóm lốp: **op = chênh lệch giá NR/Brent là chi phí (đảo chiều -1)**; nhu cầu = cn_tire_export_qty/cn_tire_output (chỉ 2019/2022+). Cần thận trọng: bằng chứng thống kê yếu, nên dùng làm view riêng chỉ khi test rổ đủ.

## 4. Phân ngành và mã (data/rubber-data.json -> fin.companies; 13 mã, mỗi mã 31 quý 2019Q1..2026Q3, thiếu rất ít)
- Upstream (10 mã): GVR (hợp nhất, sở hữu PHR 66,6%, DPR 55,2% -> không cộng dồn), PHR, DPR, TRC, DRI, TNC, HRC, BRR, DRG, RTB. Lưu ý GVR/PHR/DPR/TRC có KCN/đền bù đất; BRR/DRG/RTB cần kiểm niêm yết/thanh khoản (UPCoM nhiều mã).
- Lốp (3 mã): DRC, CSM, SRC. Đúng ngưỡng >=3; mô hình kinh doanh khác hẳn (người mua NR, biên ngược chiều). Đề xuất: **view "Trồng & khai thác mủ" (chính, chế độ cycle)**, **view "Lốp xe" chỉ nếu qua kiểm thanh khoản**; mặc định gộp nhóm đã có config `group/upstream/tire`.
- **Chế độ: cycle** cho upstream (giá hàng hóa, có suy giảm rõ 2019, 2022-23, phục hồi 2024-26); lốp = cycle yếu, có thể "Chưa đủ bằng chứng".

## 5. Lỗ hổng và blocker
- Giá ARBC/SHFE/tồn kho SHFE chỉ từ 2023 (3,9 năm) -> kiểm định/backtest chỉ dùng WB 2015+ cho chu kỳ dài.
- Số TQ làm tròn (GACC), NBS gộp T1-T2 (bỏ 8 tháng/8 năm), cn_cv_sales chỉ 22 tháng. Chưa có sản lượng/tồn kho toàn cầu hàng tháng (ANRPC chỉ năm/ước tính; Malaysia DOSM chỉ 8-19 điểm lẻ, đã bỏ vì chưa rõ ngày công bố). Chưa có xuất khẩu theo nước tháng của Hải quan VN (UN Comtrade chỉ tới 2024-12, không dùng).
- Số xuất khẩu tháng gần nhất là sơ bộ, `known` ước ngày 6 (Hải quan công bố sơ bộ ngày 4-6); chưa lưu phiên bản chính thức, nên backtest có look-ahead nhỏ do điều chỉnh.
- Doanh thu/LNST nhóm mủ lẫn KCN/đền bù/thanh lý -> xác nhận bằng biên gộp hoặc chỉ gộp quý thanh lý rõ.
- Chưa có chỉ báo thời tiết mưa trực tiếp (chỉ ONI) và chưa có giá bán lốp.

## 6. Câu hỏi phương pháp
1. Chấp nhận op = giá WB TSR20 (chỉ báo giá, không phải khối lượng) cho nhóm mủ không? Pha "Mở rộng/Suy giảm" khi đó là chu kỳ giá hàng hóa.
2. Với GVR hợp nhất, loại PHR/DPR khỏi trọng số rổ để tránh trùng lặp?
3. Có nên dùng nhiều chỉ báo hợp nhất (z-score TSR20, ONI trễ 4 quý) hay giữ một op đơn giản?

## 7. Quyết định (agent cấu hình, 10/12/2026) — scripts/cycle_configs/rubber.py
- Chế độ `cycle`; op view "Trồng & khai thác mủ" = TSR20 World Bank, g = yoy 3 tháng, lag 1, xác nhận 3 tháng, band_g 5%, band_d 3% (bản chạy hiện hành confirm=3, band 5%/3% cho 9 sự kiện; phương án thử xác nhận 2 tháng + band 3% cho 19 sự kiện và 3 tháng/5% cho 11 sự kiện là số của bản nghiên cứu ban đầu, không còn là cấu hình chạy). Pha là chu kỳ GIÁ hàng hóa.
- 2 view: `all` = Trồng & khai thác mủ (nhóm group+upstream, 10 mã giá); `tire` = Lốp xe (DRC, CSM, SRC) `no_phase=true`: NR là chi phí, tương quan yếu, cầu lốp TQ chỉ từ 2022.
- GVR hợp nhất PHR/DPR/TRC/HRC/BRR/RTB: builder loại công ty con khỏi tổng hợp BCTC (còn GVR + DRI, TNC, DRG); rổ giá gồm mọi mã. GVR chiếm ~98% đóng góp LNST yoy 2026Q3 (top_share), nên đọc kèm biên gộp.
- 8 chỉ báo: tsr20, export_uv (proxy), export_qty, oni, cn_import (view mủ); tsr20_cost, brent (chiều ngược, target_directions), cn_tire_export (view lốp). Không đưa: SHFE (từ 2023), ARBC, cn_cv_sales, DPR tháng, wb_rss3 (trùng TSR20), cn_tire_output (thiếu T1-T2).
- ONI giữ role leading như giả thuyết; kiểm định cho thấy lag tốt nhất chạm biên khoảng thử -> thận trọng, không khẳng định dẫn dắt.
- Covid 2020 và cú sốc giá dầu 2026 giữ nguyên số thật, không xóa, không nội suy.
