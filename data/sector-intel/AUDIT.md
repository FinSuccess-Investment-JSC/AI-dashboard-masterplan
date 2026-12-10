# AUDIT chart Sector Intelligence (10/12/2026)

Phạm vi: toàn bộ chart trong `Sector-Intelligence/app/si-specs.js` (7 tab, 84 spec: ov 7, rs 12, mf 14, rot 9, br 12, fv 15, bt 15) trên `data/sector-intel/sector-intel.json` (463 tuần 2018-W01..2026-W50, 28 ngành, tuần cuối provisional = null). Script đo: chạy `python -I` (xem cuối file). Không đoán: mọi số là đo trên dữ liệu thật; `104W` = 104 tuần gần nhất, không ghi gì = toàn lịch sử.

## Chú giải nhóm xử lý (SPEC2 chưa định nghĩa A–G; nhóm dưới đây là đề xuất của audit)
- **A** nhiễu, cần EMA 6W + cross-sectional Z (series derived tách raw; raw vẫn ở tooltip).
- **B** giữ raw (ít nhiễu, tuyệt đối/bậc thang quý/đếm).
- **C** breadth % giữ thang % gốc (không Z); EMA4 chỉ là lớp phụ tùy chọn.
- **D** giảm mật độ (463 cột heatmap, chốt cuối tháng/quý) hoặc đổi dạng hiển thị.
- **E** bump/rank: tính hạng từ giá trị đã smooth/Z, KHÔNG smooth trực tiếp rank.
- **F** rotation/trạng thái: hysteresis, xác nhận 2–3 tuần, đo số lần đổi raw vs confirmed.
- **G** thống kê tĩnh (backtest/event study/snapshot): không đụng.

## Phương pháp đo
- **Số bậc đổi/tuần** = TB |hạng(t) − hạng(t−1)| trên các ngành có cả hai tuần; **% đổi hạng** = tỷ lệ ngành đổi hạng; **giao cắt top-8** = số cặp (trong 8 ngành đứng đầu) đảo thứ tự giữa tuần t−1 và t, TB/tuần.
- **noise** = TB |Δ tuần| / (P95 − P5 của chuỗi) — trung vị 28 ngành. **lag1 dAC** = tự tương quan bậc 1 của Δ (âm = zig-zag đảo chiều; ~0 = nhiễu trắng; dương cao = đã trơn).
- **đảo quanh zero/50** = tỷ lệ tuần đổi phía của đường zero (hoặc 50 cho điểm 0–100).
- **Rotation**: số lần đổi trạng thái/ngành/năm và % đoạn trạng thái chỉ dài 1 tuần (blip), raw vs confirmed.

## Kết quả nền: tác dụng của EMA trên relative return (rank tính lại từ chuỗi đã EMA, 104W)
| Cửa sổ | raw bậc/tuần · %đổi · giao cắt | EMA4 | EMA6 | EMA8 |
|---|---|---|---|---|
| 4W | 4,23 · 88,1% · 6,1 | 2,63 · 80,2% · 3,7 | 2,23 · 77,1% · 3,2 | 2,00 · 75,5% · 2,8 |
| 13W | 2,39 · 78,8% · 3,3 | 1,35 · 65,2% · 1,9 | 1,16 · 60,0% · 1,6 | 1,06 · 58,2% · 1,4 |
| 26W | 1,71 · 71,2% · 2,6 | 0,96 · 55,6% · 1,3 | 0,83 · 52,2% · 1,1 | 0,74 · 47,8% · 0,75 |
EMA6 giảm xấp xỉ 50% số bậc đổi/tuần ở cả 3 cửa sổ; độ trễ đổi lại là ~2,5 tuần (nửa đời α=2/7). Đây là cận mục tiêu để agent UI/derived kiểm tra lại sau khi sửa.

## 10 chart nhiễu nhất (xếp theo đo, 104W trừ khi ghi khác)
| # | Chart | Số đo | Nhóm | Xử lý |
|---|---|---|---|---|
| 1 | OV01/RS02 bump hạng RS (cửa sổ 4W; 13W mặc định) | 4W: 4,23 bậc/tuần, 88,1% đổi, 6,1 giao cắt/tuần, p90=10 bậc; 13W: 2,39 / 78,8% / 3,3 | E | rank từ Composite RS Z EMA6 (cắt 3,3→~1,6 giao cắt, 2,39→~1,16 bậc) |
| 2 | BR02 hạng breadth | 3,18 bậc/tuần, 85,0% đổi, 4,6 giao cắt/tuần, p90=8 | E | rank từ br_score EMA4, không smooth rank |
| 3 | MF04 hạng dòng tiền | 3,13 bậc/tuần, 83,6% đổi, 4,2 giao cắt/tuần, p90=8 | E | rank từ money-flow Z EMA4-6 |
| 4 | OV05/ROT01 timeline trạng thái (raw) | 12,3 lần đổi/ngành/năm, 21,6% đoạn chỉ 1 tuần; confirmed 9,0 và 2,0% | F | hysteresis 2–3 tuần; mặc định hiển thị confirmed, raw mờ |
| 5 | ROT03 thời gian ở trạng thái | noise 0,179–0,180, lag1 dAC −0,16 (răng cưa tăng rồi reset) | D | đổi sang cột/chấm theo sự kiện |
| 6 | RS03/ROT05/RS08/RS12 RS score 0–100 | noise 0,127; giao cắt 4,8/tuần; đảo quanh 50 13,7% | A | RS Z EMA6, vạch 0 và vùng Z |
| 7 | MF03/MF09/MF13 money-flow score | noise 0,118–0,123; lag1 +0,25; 15,7% đảo quanh 50; giao cắt 4,4/tuần | A | TS-Z share EMA4-6 |
| 8 | RS05/RS04/OV02 relative return 4W | noise 0,179; đảo dấu 20,6%/tuần; giao cắt 6,0/tuần | A+D | EMA6 + Z; 13W: noise 0,107, đảo dấu 9,8% |
| 9 | MF02/MF07 thay đổi thị phần thanh khoản | noise 0,121–0,137; đảo dấu 17,6–17,8% | A | EMA4-6 + Z |
| 10 | BR03/BR05 % mã trên MA10 / vượt bench 13W | MA10: noise 0,145, lag1 −0,19, 4,6 giao cắt/tuần; out13: 0,124 | C | giữ thang %, EMA4 lớp phụ |
Ngoài top 10: BR01 br_score (noise 0,135; lag1 −0,13; 16,7% đảo quanh 50), foreign net_value_weekly (noise 0,29; đảo dấu 38%; lag1 −0,42; không nên vẽ tuần), negotiated value_weekly (0,325; lag1 −0,40), momentum_4w (noise 0,22 – là rank-based 4W, không vẽ riêng), ROT04 (49,6% tuần bằng 0), OV07 leadership_turnover_4w (noise 0,226).

## Chart giữ raw (nhóm B/C/G)
Giữ raw: OV03, OV04, RS01, RS09, RS10, MF01, MF05, MF06, MF08, MF12 (4W), FV01–FV15 (P/E, P/B noise ≈0,04; chỉ tiêu cơ bản là bậc thang quý 4 đổi/năm, ROE/D/E 0,01), BT01–BT15 (thống kê tĩnh), ROT09, BT15. Breadth % giữ thang gốc (C): OV06, BR03–BR08, BR11, BR12 (EMA4 chỉ phụ). Dispersion (OV07, RS11) giữ raw, IQR EMA4 tùy chọn.

## Phát hiện về dữ liệu/độ dày
- 463 điểm/đường; heatmap 463 × 28 ô (OV02, RS04, MF02, MF09, BR07, BR08, ROT06, FV03, FV04) rất dày → nhóm D (gộp cột/theo tháng cho nhìn tổng quan).
- Null: rs_score/rs_rank 26,7% (chủ yếu ngành chưa đủ lịch sử ban đầu + tuần provisional); mf_score 6,4%; br_score/pct_above_ma40 14,9%; momentum_4w 27,6%. Không điền 0.
- Lẫn đơn vị/scale: MF10 (tỷ đồng) và MF11 (%) đã tách; FV15 hai trục (ROE % / D/E lần) có nhãn; OV06 trục phải VN-Index. Các chart rank dùng cùng thang hạng 1–N (N≈27 ngành có dữ liệu).
- `rs_score`, `mf_score`, `br_score` là percentile 0–100 cross-section (không phải Z): nhảy hạng ở vùng giữa thang 50 → giao cắt cao; chuyển sang Z + EMA là hợp lý.
- Cảnh báo: rank của relative return trong chart thực tế đổi theo cửa sổ lọc (4/13/26/52): tính đúng mọi cửa sổ, không chỉ 13W.

## Component dùng chung (chỉ báo cáo)
Không dashboard ngành nào khác nạp `si-*.js`/`sector-intel.js`; Sector Intelligence dùng bộ vẽ riêng (`si-draw.js`: bump/heat/line/multiples). Trong `assets/` KHÔNG có bump chart hay chart hạng theo tuần: `sector-cycle.js` có `heatmap`/`posMap` nhưng là bản đồ pha chu kỳ theo tháng của từng ngành (dữ liệu tháng, pha rời rạc, không phải RS tuần); `sector-visuals.js` heatmap là heatmap tăng trưởng YoY theo quý; `valuation-backtest.js` heatmap kỳ hạn × bucket là thống kê tĩnh. Kết luận: không cần sửa đồng bộ Dien/, Bia/… cho đợt này. Nếu sau này tách `si-derive.js` (EMA/Z) dùng chung thì mới cân nhắc đưa vào `assets/data-math.js`.

## Script đo
`scripts/si_audit_noise.py <out.json>` (chạy `python -X utf8 -I`; đọc sector-intel.json). Số liệu trên lấy từ lần chạy 10/12/2026; chạy lại cho kết quả giống nhau với dữ liệu hiện tại.

## Inventory (mỗi spec một dòng)
| ID | Tab | Loại | Series | Đơn vị | Nhóm | Số đo | Đề xuất |
|---|---|---|---|---|---|---|---|
| OV01 | ov | bump | rank(rs_ret13) top-8 | hạng | E | 2,39 bậc/tuần; 78,8% ngành đổi hạng/tuần; 3,3 giao cắt/tuần (4W: 4,23 / 88% / 6,1) | Xếp hạng từ RS Z đã EMA6; thêm lọc Top-N; đường mờ |
| OV02 | ov | heatmap | rs_ret13 (463 cột x 28) | % vs bench | A+D | noise 0,107; đảo dấu 9,8%/tuần | Hiển thị Z-score EMA6, thang Z; gộp cột |
| OV03 | ov | line | rel_base100 (top-8) | base100 | B | noise 0,028-0,047; giao cắt 0,7/tuần | Giữ raw |
| OV04 | ov | stacked100 | liq_share_4w | % GTGD | B | noise 0,049; lag1 dAC +0,52 (đã TB 4W) | Giữ; không smooth thêm |
| OV05 | ov | regime timeline | rot_raw/rot_state | 4 trạng thái | F | raw 12,3 đổi/ngành/năm; 21,6% đoạn 1 tuần; confirmed 9,0 và 2,0% | Hysteresis 2-3 tuần dựa RS Z EMA6; phân tách raw và confirmed |
| OV06 | ov | line x3 + trục phải | % ngành > MA10W/MA40W/out13 + VN-Index | % | C | above_ma10 0,120; ma40 0,052; out_13 0,089 | Giữ thang %; EMA4 tùy chọn cho MA10 |
| OV07 | ov | line | top3/top5/HHI/dispersion | %/điểm | B/A | top3 0,053; hhi 0,051; disp_std 0,083; disp_iqr 0,128 | Giữ raw; dispersion_iqr EMA6 tùy chọn |
| RS01 | rs | line | rel_base100 | base100 | B | noise 0,028 | Giữ raw |
| RS02 | rs | bump | rank(rs_ret win) | hạng | E | như OV01 (13W 2,39/78,8%/3,3) | Rank từ composite Z EMA6 |
| RS03 | rs | line | rs_score (0-100) | điểm | A | noise 0,127; 13,7% đảo quanh 50; giao cắt 4,8/tuần (104W) | Thay bằng RS Z EMA6, vạch 0, vùng Z; giữ rs_score trong tooltip |
| RS04 | rs | heatmap | rs_ret win | % vs bench | A+D | như OV02 | Z-score EMA6 |
| RS05 | rs | small multiples | rs_ret win x28 ô | % | A | 4W noise 0,179, đảo dấu 20,6%; 13W 0,107 | EMA6 + Z; chia tách raw mờ |
| RS06 | rs | bars tại tuần | rs_ret win | % vs bench | A | như RS04 (giá trị 1 tuần) | Z cross-sectional của tuần chọn (không smooth tại tuần) |
| RS07 | rs | heatmap | rank(t-4)-rank(t) | bậc | E | |d4 hạng| TB 4,65 bậc; 1,6 ngành vào top-8/tuần | Tính từ hạng smoothed; thang đối xứng |
| RS08 | rs | line+band | rs_score vs P25-P75 | điểm | A | như RS03 | RS Z EMA6, băng Z |
| RS09 | rs | line | index_ew base100 | base100 | B | noise 0,023-0,075 | Giữ raw |
| RS10 | rs | line | index_ew vs index_cw | base100 | B | noise 0,023 | Giữ raw |
| RS11 | rs | line | dispersion_std/IQR | điểm % | B/A | std 0,083; IQR 0,128 | Giữ; IQR EMA4 tùy chọn |
| RS12 | rs | line+marker | rs_score + signals | điểm | A | như RS03 | RS Z EMA6, marker signal giữ |
| MF01 | mf | stacked100 | liq_share_4w | % GTGD | B | noise 0,049 | Giữ |
| MF02 | mf | heatmap | liq_share_chg | điểm % | A+D | noise 0,121-0,137; lag1 dAC +0,47; đảo dấu 17,8% | Biến động share EMA4-6 / Z; giảm cột |
| MF03 | mf | line | mf_score | điểm | A | noise 0,118-0,123; đảo quanh 50 14-16%; giao cắt 4,1-4,4/tuần | Money-flow Z (TS-Z share) EMA4-6 |
| MF04 | mf | bump | mf_rank | hạng | E | 3,13 bậc/tuần; 83,6% đổi; 4,2 giao cắt/tuần | Rank từ flow score đã smooth |
| MF05 | mf | line | rel_trading_value | lần | B | noise 0,089; lag1 dAC +0,52 | Giữ, thêm log/TS-Z tùy chọn |
| MF06 | mf | line | turnover | % vốn hóa | B | noise 0,059 | Giữ |
| MF07 | mf | bars tại tuần | liq_share_chg | điểm % | A | như MF02 | Chọn Z/EMA |
| MF08 | mf | small multiples | liq_share_4w | % | B | noise 0,049 | Giữ |
| MF09 | mf | heatmap | mf_score | 0-100 | A+D | như MF03 | Z EMA |
| MF10 | mf | line | foreign net_value_4w (net_pct_of_value_4w) | tỷ đ / % | B/A | net_value_4w noise 0,107-0,118, đảo dấu 14,7%; tuần: 0,267-0,292, 37-38% đảo, lag1 dAC -0,42 | Giữ 4W làm raw; tuần EMA4 |
| MF11 | mf | line | foreign net_pct_of_value_4w | % | B/A | 0,107-0,121 | Như MF10 |
| MF12 | mf | line | negotiated value_4w/share | tỷ đ | B | value_4w 0,071; value_weekly 0,229-0,325 (không dùng) | Giữ 4W |
| MF13 | mf | line+band | mf_score | điểm | A | như MF03 | Z EMA |
| MF14 | mf | line+marker | mf_score + signals | điểm | A | như MF03 | Z EMA, giữ marker |
| ROT01 | rot | regime timeline | rot_raw/rot_state | 4 trạng thái | F | như OV05 | Như OV05 |
| ROT02 | rot | area100 | đếm rot_state | % ngành | F | |d%Leading| TB 7,5 điểm/tuần (confirmed), 9,4 (raw) | Đếm từ trạng thái confirmed hysteresis |
| ROT03 | rot | line | state_dur | tuần | D | noise 0,179 (răng cưa tăng-reset) | Đổi sang bar/chấm sự kiện; không line |
| ROT04 | rot | line | số ngành vào Leading | ngành/tuần | F | TB 1,15/tuần; 49,6% tuần bằng 0; p95=5 | TB động 4W hoặc cột; dùng confirmed |
| ROT05 | rot | small multiples | rs_score | 0-100 | A | như RS03 | RS Z EMA6 |
| ROT06 | rot | heatmap | rs_score | 0-100 | A+D | như RS03 | Z EMA6 |
| ROT07 | rot | bars tại tuần | rs_score-50 | điểm | A | như RS03 | Z tại tuần |
| ROT08 | rot | line+marker | rs_score + signals | điểm | A | như RS03 | Z EMA6 |
| ROT09 | rot | hbars | event study rot_state | % vs bench | G | thống kê tĩnh | Giữ; ghi n |
| BR01 | br | line | br_score | điểm | A | noise 0,124-0,135; lag1 dAC -0,17; đảo quanh 50 15,7-16,7%; giao cắt 4,3/tuần | Breadth giữ thang gốc (không Z); EMA4 phụ |
| BR02 | br | bump | br_rank | hạng | E | 3,07-3,18 bậc/tuần; 84-85% đổi; 4,6 giao cắt/tuần | Rank từ br_score EMA4 |
| BR03 | br | line | pct_above_ma10 | % | C | noise 0,138-0,145; lag1 dAC -0,10/-0,19; giao cắt 4,6/tuần | Giữ thang %, EMA4 phụ |
| BR04 | br | line | pct_above_ma40 | % | C | noise 0,066-0,095; lag1 dAC -0,17/-0,25 | Giữ thang % |
| BR05 | br | line | pct_out_13 | % | C | noise 0,107-0,124; lag1 -0,14/-0,17 | Giữ thang %, EMA4 |
| BR06 | br | line x2 + VN-Index | % ngành trên MA10W/MA40W | % | C | như OV06 | Như OV06 |
| BR07 | br | heatmap | pct_above_ma40 | % | C+D | như BR04 | Giữ thang 0-100; giảm mật độ |
| BR08 | br | heatmap | br_score | 0-100 | C+D | như BR01 | Như BR07 |
| BR09 | br | line | ms_score | điểm | A | noise 0,104-0,115; giao cắt 2,4-4,0/tuần | MS Z EMA6 (composite) |
| BR10 | br | bump | ms_rank | hạng | E | 2,42-2,61 bậc/tuần; 80-82% đổi; 3,3 giao cắt/tuần | Rank từ MS đã smooth |
| BR11 | br | small multiples | pct_above_ma40 | % | C | như BR04 | Giữ thang % |
| BR12 | br | bars tại tuần | pct_above_ma40-50 | điểm % | C | như BR04 | Giữ |
| FV01 | fv | line | valuation.pe | lần | B | noise 0,040; mẫu ngày, 51 đổi/năm | Giữ raw; chốt cuối tuần đã có |
| FV02 | fv | line | valuation.pb | lần | B | noise 0,039 | Giữ |
| FV03 | fv | heatmap | pct_pe | percentile | B+D | noise 0,045 | Giảm mật độ (cuối tháng) |
| FV04 | fv | heatmap | pct_pb | percentile | B+D | noise 0,050 | Như FV03 |
| FV05 | fv | line+band | pe + P10-P90 | lần | B | 0,040 | Giữ |
| FV06 | fv | line+band | pb + P10-P90 | lần | B | 0,039 | Giữ |
| FV07 | fv | line | pe / median | lần | B | ~0,04 | Giữ |
| FV08 | fv | small multiples | pe | lần | B | 0,040 | Giữ |
| FV09 | fv | small multiples | pb | lần | B | 0,039 | Giữ |
| FV10 | fv | bars tại tuần | pct_pe-50 | điểm | B | 0,045 | Giữ |
| FV11 | fv | line (bước quý) | rev_yoy | % | B | đổi 4 lần/năm (bậc thang); noise 0,016 | Giữ raw; hiển thị theo quý |
| FV12 | fv | line (bước quý) | ni_yoy | % | B | 0,017 | Giữ |
| FV13 | fv | line (bước quý) | gm_chg_pp | điểm % | B | 0,018 | Giữ |
| FV14 | fv | line (bước quý) | fund score | 0-100 | B | 0,020 | Giữ |
| FV15 | fv | line 2 trục | roe_pct, D/E | % / lần | B | 0,010-0,012; lẫn đơn vị (2 trục) | Giữ 2 trục có nhãn |
| BT01-BT10 | bt | cột nhóm | by_score/walk_forward | IC/% | G | thống kê tĩnh theo kỳ/năm | Giữ |
| BT11-BT13 | bt | hbars | event_study | % | G | thống kê theo loại tín hiệu | Giữ |
| BT14 | bt | line | số tín hiệu/tuần | tín hiệu | B | đếm | Giữ |
| BT15 | bt | line+marker | index_ew base100 + signals | base100 | B | noise 0,023 | Giữ |
