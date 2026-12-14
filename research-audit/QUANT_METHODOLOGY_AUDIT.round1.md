# Kiểm toán phương pháp định lượng (bản nháp, chỉ đọc)

Phạm vi: engine định giá/backtest (`valuation_*`, `build_valuation_bt_input`), engine chu kỳ (`cycle_*`, `sector_cycle_*`), `build_sector_intel`, UI hiển thị số backtest. Đối chiếu `SPEC_METHODOLOGY_V2.md`. Không sửa file ứng dụng/dữ liệu. Mô phỏng chạy bằng hàm thật của repo, script nằm ở thư mục scratch ngoài repo.

## Tóm tắt
- SPEC v2 đã triển khai phần lớn: vbt-3.0, PIT 3 cấp, percentile PIT nghiêm ngặt, thang bằng chứng, sample_attrition, models2, policy, rs.json, Covid trong kết quả chính. 28/28 output định giá ở bậc `insufficient`/`descriptive`, 0 vùng `validated`: phần hiển thị thận trọng là đúng.
- 3 BUG làm lệch số: Q-01 excess lấy TR ngành trừ VN-Index giá; Q-02 rổ chu kỳ dùng adClose (đã cộng cổ tức) so VN-Index giá; Q-03 M-RSVC không bao giờ được fit vì thứ tự gắn `series.cycle`.
- 4 METHOD_GAP lớn: suy luận trên quan sát chồng lấn quá lạc quan (mô phỏng); nhãn `supported` của walk-forward chu kỳ không có suy luận; chọn chỉ số chính có trích kết quả backtest; survivorship chỉ rà hệ thống cho Điện.

## Bảng finding (chi tiết: quant.findings.json)
| ID | Mức | Loại | Vấn đề ngắn |
|---|---|---|---|
| Q-01 | P1 | BUG | E_net = TR ngành - VN-Index giá (24/28 output) |
| Q-02 | P1 | BUG | Rổ chu kỳ adClose vs VN-Index giá, UI ghi "price return" |
| Q-03 | P1 | BUG | M-RSVC/M2 không có pha chu kỳ (28/28) do thứ tự gọi |
| Q-04 | P1 | METHOD_GAP | HAC/bootstrap trên cửa sổ chồng lấn: sai số loại I 17-44% (danh nghĩa 5%) |
| Q-05 | P1 | METHOD_GAP | walk-forward chu kỳ `supported` chỉ theo dấu trung bình (37/264 ô) |
| Q-06 | P1 | METHOD_GAP | Hồ sơ chỉ số chính trích kết quả backtest nhưng ghi "không chọn theo kết quả" |
| Q-07 | P1 | METHOD_GAP | Survivorship: rà hệ thống chỉ có Điện; rổ đầu mẫu 2-4 mã |
| Q-08 | P2 | BUG | sample_attrition OOS = 0 trong khi models2 có 58 điểm |
| Q-09 | P2 | METHOD_GAP | Legacy `oos.model.show` ẩn mô hình thua; block `models` M0-M5 chết |
| Q-10 | P2 | BUG tiềm ẩn | Vùng rẻ/đắt tô màu không gắn thang bằng chứng |
| Q-11 | P2 | METHOD_GAP | Sector-Intelligence: excess dạng tỷ số, adClose gọi price-return, P/E chỉ mã dương |
| Q-12 | P2 | METHOD_GAP | 4 định nghĩa percentile khác nhau |
| Q-13 | P2 | METHOD_GAP | median5/pegap: bỏ <=0, P/E hãng không PIT, value trap ngành chu kỳ |
| Q-14 | P2 | METHOD_GAP | Coverage thấp đầu mẫu vẫn nuôi cửa sổ percentile |
| Q-15 | P2 | METHOD_GAP | Rf=0, tiền mặt 0%, event study chu kỳ không phí |
| Q-16 | P2 | METHOD_GAP | Lệch SPEC: residual momentum trong rs.json; policy dùng RS trung vị riêng |
| Q-17 | P2 | METHOD_GAP | `oos_ok` là chia đôi mẫu trong mẫu, gọi OOS |
| Q-18 | P2 | METHOD_GAP | pe_norm nguồn Wi bỏ năm lỗ; ngưỡng N/M 200 tùy ý |
| Q-19 | P2 | METHOD_GAP | Chỉ số chính pb_resid/pe_norm làm mẫu nhãn 6T còn 6-34 |

## Bằng chứng chính

### Q-01 (P1, BUG) Excess trộn tổng lợi suất với chỉ số giá
- `scripts/valuation_models.py:355-359`: `nav = tr if use_tr else px`; benchmark = VN-Index giá. 24/28 output có `models2.nav_basis` và `policy.nav_basis` = `total_return`. Dòng 608 ghi "NAV = tổng lợi suất ... benchmark VN-Index chỉ số giá". SPEC mục 8 cấm trộn; engine cũ (`valuation_backtest.py:389-406`) và RS dùng giá cả hai phía.
- Chênh cổ tức (CAGR `tr` trừ `px`, input daily, 8,9 năm): auto 6,7 đ.p./năm, fertilizer 4,4, beer 3,0, sugar 2,7, plastic 2,6, textile 2,5, dairy 2,0, median khoảng 1,5. Trong 6 tháng thiên lệch excess 0,1-3,4 đ.p. về phía ngành.
- Sửa: E_net bằng NAV giá cả hai phía; TR chỉ cho R_net tuyệt đối/MAE; ghi cơ sở trong `method.labels`.

### Q-02 (P1, BUG) Rổ chu kỳ dùng adClose so với VN-Index giá
- `scripts/sector_cycle_build.py:549`: `row[2] if len(row) > 2 and row[2] else row[1]` (adClose trước). Rổ `views[*].basket`, `weekly_prices`, `events[*].A/B`, `early_vs_wait` dùng chuỗi này; `vn_index` là chỉ số giá. `fetch_cycle_market.py:209` nói close thô là nền nhưng code không dùng.
- adClose đã cộng cổ tức tiền (`build_valuation_bt_input.py`: `RA - RC` khớp cổ tức; steel `cash_dividend_events_applied: 8`).
- UI `assets/sector-cycle.js:578` ghi "price return" cho thẻ "Rổ so VN-Index 3T". Trong khi `sector_cycle_research.py` (phase_backtest) dùng price-return đúng: hai khối cùng tab không so được.
- Sửa: dựng rổ từ close điều chỉnh tách/thưởng (không cổ tức) hoặc đổi nhãn, không gọi "vượt VN-Index".

### Q-03 (P1, BUG) Pha chu kỳ không bao giờ vào mô hình
- `valuation_backtest.py:1480-1491` chạy `build_models2` trong `build_output`; `series.cycle` chỉ được gắn sau đó ở `valuation_cycle_join.py:486` qua `run_valuation_backtest.py:25-29`.
- Hệ quả: 28/28 M-RSVC `insufficient`, why "thiếu dữ liệu: cycle". Chạy `cycle_dummies` trên JSON steel hoàn chỉnh cho 4 dummy, 89 tháng hợp lệ. SPEC mục 9, 13 (chu kỳ có thêm giá trị sau RS và định giá) chưa từng được kiểm.
- Sửa: gắn `series.cycle` trước hook models2 hoặc chạy lại `build_models2` sau `vcj.attach`.

### Q-04 (P1, METHOD_GAP) Suy luận trên quan sát chồng lấn quá lạc quan
Mô phỏng H0 (trung bình thật 0, sd tháng 6%, hàm thật của repo):
| Công cụ | Cấu hình | Bác bỏ (danh nghĩa 5%) |
|---|---|---|
| `sector_cycle_research.hac_mean` (p chuẩn, lag h-1) | n=12,h=3 / 18,6 / 24,6 / 36,6 / 24,12 | 27,8% / 32,8% / 27,7% / 20,6% / 44,4% |
| `block_bootstrap_ci` (khối max(h,2)) | n=18,24,36; h=6 | 36,8% / 24,8% / 17,0% |
| `stationary_bootstrap_idx` (block=h) | N=37,60,100 h=6; N=37 h=12 | 27,6% / 17,6% / 16,0%; 41,4% |
| `sector_cycle_build.hac_t` (n-2 df) | n=16,24,27, rho 0 | 16% / 11% / 13%; chọn lag tốt nhất nhân 7: 23-35% |
- Holm chỉ trong họ rổ x trạng thái x horizon (khoảng 20 ô), không qua 4 view/2 dim/26 ngành; alpha 0,10 (`sector_cycle_research.py:37` DEFAULTS) so với 0,05 ở định giá và validate.
- Dữ liệu: phase_backtest EW 6 `supported` + 13 `contrary` trên 891 ô; validation chu kỳ 90 `supported`, 9 cái p_adj 0,01-0,05 (n 21-41 quý), 6 cái `sens_robust=false`.
- Sửa: khối >= 2-3h hoặc kiểm định hoán vị theo khối / cửa sổ không chồng lấn; t(n_eff-1) hoặc fixed-b; mở rộng họ Holm; tạm đổi chữ "supported" thành "gợi ý".

### Q-05 (P1, METHOD_GAP) Walk-forward chu kỳ `supported` không có suy luận
- `sector_cycle_research.py:342-345`: `supported` khi `mean_excess_long > 0` và lớn hơn `mean_excess_not_long`, tối thiểu 12 quan sát; không CI, p, phí.
- Dữ liệu: 37/264 ô EW (13/264 liq). Ví dụ: bank/all/phase h=6 n_test 73 mean +5,1 đ.p.; auto h=1 n_test 33 mean +0,5 đ.p. (not_long -1,1); bank/all/regime h=1 +0,4 đ.p.
- Sửa: bắt buộc CI khối hoặc đổi nhãn "dấu dương, chưa kiểm định"; trừ `cost_roundtrip`.

### Q-06 (P1, METHOD_GAP) Chọn chỉ số chính có nhắc kết quả backtest
- `valuation_backtest.py:30` ghi "KHÔNG chọn theo kết quả backtest" (METHODOLOGY mục 4 tương tự), nhưng `primary_reason` (dòng 39-104) trích số: sugar (dòng 54) "Spearman P/B -0,36, P/E -0,10"; construction "Spearman 12T P/B -0,61"; steel "Spearman P/E dương (bẫy chu kỳ), P/B đúng chiều"; seafood "Spearman P/E dương (sai chiều)"; livestock "tín hiệu P/E bị đảo chiều"; textile "rho 0,023"; ship "P/E thấp nhất trùng đỉnh ROE (H4: 10/10)"; agri "Spearman 0,185 (p_eff 0,64)". Hồ sơ đăng ký 10/12/2026, sau output 09/12.
- Hệ quả: họ Holm (chỉ số chính) không gồm việc chọn giữa pe/pb/pe_norm/pb_resid.
- Sửa: cờ `primary_informed_by_outcomes`, tính họ kiểm định thực (4 chỉ số) hoặc để các ngành đó tối đa `descriptive`; sửa câu "không chọn theo kết quả".

### Q-07 (P1, METHOD_GAP) Survivorship
- `valuation_survivorship_audit.py:28` `SYSTEMATIC = {'power'}`; ngành khác chỉ rà thủ công (`KNOWN_GAPS`: FLC, ROS ở re/construction; HVG ở seafood, đều OTC, không có trong rổ).
- Rổ = danh sách hiện tại: `n_const < 5` ở dairy 37/109 tháng, livestock 98/109, chloralkali 109/109 (3 mã). `sector_cycle_build.py` CONVENTIONS đã thừa nhận.
- Hướng: nâng lợi suất ngành lịch sử. Chưa lượng hóa được (không có dữ liệu mã hủy).
- Sửa: limitation hiển thị cho mọi ngành; bổ sung mã hủy niêm yết khi có nguồn.

### Q-08 (P2, BUG) Hao hụt mẫu mâu thuẫn models2
- `valuation_backtest.py:1461-1465` lấy `oos_n`, `train_n` từ `oos.model` legacy. steel: `sample_attrition.oos_points_unique = 0`, `split 0/0/0`; cùng file `models2.n_forecast_points_unique = 58`, `test_dates 2021-09-30..2026-06-30`. SPEC mục 4 đếm điểm dự báo OOS duy nhất.
- Sửa: tính `split.test`, `oos_points_unique`, `split.validation` từ models2 sau hook.

### Q-09 (P2) Mô hình thua baseline bị ẩn ở khối legacy
- `valuation_backtest.py:1582` `show = br < bbr and ll < bl`; `valuation-backtest.js:320-325` thay bằng ghi chú. SPEC mục 9: hiển thị mọi mô hình. models2 đã hiển thị đủ (JS:689). Khối `models` M0-M5: 28/28 "mẫu test chung 0 < 24" (chết).

### Q-10 (P2, tiềm ẩn) Tô màu vùng không gắn thang bằng chứng
- `valuation-backtest.js:130,168-186` tô `fav`/`risk` không kiểm `evValidated()`; tooltip "Vùng rẻ (đã kiểm chứng)" (dòng 182). SPEC mục 3 chỉ cho màu đậm khi `oos_criteria`. Hiện chưa lộ: không output nào có tháng `fav`/`risk` (đếm `series.zone[chính]` 28 output).

### Q-11 (P2) Sector-Intelligence khác engine
- `build_sector_intel.py:1197-1208`: excess = `(a/b)/(c/d) - 1` (tỷ số), SPEC mục 5 yêu cầu hiệu điểm %. Dòng 1714 ghi "price-return (adClose)" nhưng adClose có cổ tức (Q-02).
- `:963-1008`: P/E, P/B trung bình điều hòa EW chỉ mã dương; engine ngành dùng Σ vốn hóa / Σ LNST gồm mã lỗ (input `n_neg_earn > 0` ở agri 98/109 tháng, steel 74, telecom 66): hai pipeline cho P/E khác nhau cho cùng ngành.
- Backtest tuần: trọng số điểm cố định do tác giả đặt sau khi xem dữ liệu; "OOS" chỉ là chia mẫu.

### Q-12 (P2) Percentile không thống nhất
- Đúng SPEC mục 6: `valuation_backtest.pit_stats` (đã chạy thử: x tăng 0..79 cho t=60 ra 100; thiếu 1 giá trị trong 60 tháng ra N/A; chuỗi hằng ra 50).
- Khác: `cycle_adapters.py:183-192` gồm t, đếm `<=` (không mid-rank), expanding; `valuation_backtest.py:328-352` robust_z/zscore gồm t, min 36; `valuation_factors.lag_sensitivity.pct` gồm t; `build_sector_intel.pct_of_last` 260 tuần gồm t.

### Q-13 (P2) median5 / pegap
- `update_valuation.py:104-115`: trung vị P/E, P/B ngày 5 năm của hãng, bỏ giá trị <= 0; P/E hãng không PIT (`pit_check`: mẫu số đổi bậc đúng cuối quý 49-60%). Dùng cho `pegap`/`pbgap` ở `peer-valuation.js` (PORT, SUGAR, DAIRY, BEER...). Ngành chu kỳ đỉnh lợi nhuận: P/E dưới trung vị = "rẻ" (bẫy giá trị); chỉ OIL_FIN/RE_FIN có ghi chú.

### Q-14 (P2) Coverage thấp không bị chặn
- Input `monthly.coverage` min: livestock 0,22 (2019-12), rubber 0,24 (17 tháng 2018-03..2019-07), kcn 0,36, re 0,48, agri 0,52 (17 tháng). `aggregate_valuation` không loại; các tháng này nằm trong cửa sổ 60T của percentile 2022-2024. Chu kỳ dùng `fin_cov = 0,70`.

### Q-15 (P2) Chi phí/Rf
- `valuation_backtest.py:885-903`: Sharpe/Sortino Rf=0; tiền mặt lãi 0%. `cycle_engine.path_stats/early_vs_wait` và `events[*].A/B` không trừ phí (phase_backtest có `cost_roundtrip`). Spread/impact là proxy theo GTGD.

### Q-16 (P2) Lệch SPEC
- SPEC mục 8: "Residual momentum: KHÔNG làm đợt này" nhưng `rs.json` có `ic_resid`, `ic_resid_series`, `tail_risk`, `resid_method` (IC resid 6T mean 0,0054, CI [-0,150, 0,128], n 71).
- SPEC mục 10: tín hiệu RS tercile liên ngành được thay bằng RS riêng > trung vị lịch sử chính nó (`valuation_policy.py:5-9`, có ghi); `vs_all_sectors = null`. Episode hoàn tất tối đa 5 (fertilizer_wi); 17/28 ngành <= 1.
- RS: 24 ngành, mã trùng giữa ngành, rổ 2-5 mã; IC 6T mean -0,0457, CI [-0,149, 0,065], n 90 tháng chồng lấn: không có bằng chứng (kết quả trung thực).

### Q-17 (P2) `oos_ok`
- `valuation_backtest.py:558-566`: so dấu lift_rel hai nửa mẫu (bucket chọn trên toàn mẫu), dùng làm điều kiện `validated`. Là nhất quán hai nửa, không phải ngoài mẫu. UI `cap()` (`valuation-backtest.js:106`) chặn ở `indicative`.

### Q-18 (P2) pe_norm nguồn Wi
- `valuation_factors.py:176-188`: `E = mcap/pe` chỉ khi `pe > 0` (bỏ năm lỗ), trong khi `norm_earnings_agg` gồm số âm: chuỗi `*_wi` (PIT cấp 3) có E trung bình cao hơn, pe_norm thấp hơn. `PE_NM_MAX = 200` tùy ý (đã ghi).

### Q-19 (P2) Cỡ mẫu theo chỉ số chính
- `sample_attrition.labels_done['6']`: agri (pb_resid) 6, fertilizer 10, livestock 18, telecom 23, beer/pharma/retail/chloralkali (pe_norm) 34, đa số 37, `_wi` 78-82; nonoverlap 6T steel = 7. Hiển thị đúng (xám, ghi n); giữ nguyên.

## Các điểm OK đã xác minh
- Percentile PIT 60T đúng SPEC mục 6 (chạy thử).
- `known`: 0 dòng op/fin có `known` trước hết kỳ; ngoại lệ là ngày giao dịch cuối tháng (29-30) so với ngày 31 ở 8 chỉ báo hàng hóa, hợp lệ. Mọi signal vào lệnh ở phiên SAU `known`.
- Holm cho họ chính, BH thăm dò, Reality Check tìm quy tắc, Stambaugh/ADF/KPSS ghi "chẩn đoán".
- Covid trong kết quả chính; `sensitivity.no_covid` chỉ độ nhạy.
- Deadband MAD expanding chỉ quá khứ; `stable` trung tính; ghi `known` của kỳ xác nhận.
- P/E ngành gồm mã lỗ, N/M khi Σ LNST <= 0 (aviation 38/109 tháng, steel 9, telecom 5; percentile P/E aviation 0 tháng, không điền 0); cờ tập trung hiển thị; không nâng hạng bằng chứng.
