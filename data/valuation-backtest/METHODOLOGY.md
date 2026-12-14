# Định giá và xác suất sinh lời: phương pháp (vbt-3.1, 11/12/2026; gốc vbt-1.0 09/12/2026)

Phiên bản vbt-3.1 sửa các lỗi phương pháp đã kiểm toán (Q-01..Q-18): xem mục "vbt-3.1" ở cuối file. Khi mục cũ mâu thuẫn mục vbt-3.1, mục vbt-3.1 là bản hiện hành.

Phạm vi: chỉ số giá ngành (vốn hóa gia quyền) so với VN-Index, theo vùng định giá P/E, P/B tổng hợp của chính ngành. Kết quả là thống kê mô tả lịch sử có kiểm định, không phải dự báo hay khuyến nghị. Mô tả dưới đây bám theo code: `scripts/build_valuation_bt_input.py` (input), `scripts/valuation_backtest.py` (engine), `scripts/run_valuation_backtest.py` (ghi output).

## 1. Dữ liệu và nguồn

Nguồn hiển thị trên dashboard là "WiData". Cấu trúc input: `data/valuation-backtest/input/<khóa>.json` (`sources`, `constituents`, `daily`, `monthly`, `data_quality`). Cache thô tải về nằm ở `data/raw/valuation-bt-cache/` (gitignored).

### Bảng source mapping

| Trường (input) | Nguồn | Script |
|---|---|---|
| `daily.px`, `daily.tr`, `px_ew`, `px_liq` | VNDirect finfo v4 `stock_prices` (`adClose` điều chỉnh tách/thưởng; `close`); `px` loại cổ tức tiền mặt khi khớp ngày và mức điều chỉnh, `tr` giữ cổ tức | `build_valuation_bt_input.py` |
| `daily.vni` | entrade chart-api `ohlcs` chỉ số VNINDEX 1D (chỉ số giá; thiếu phiên thì `null`, không điền) | `build_valuation_bt_input.py` |
| `daily.mcap` | VNDirect finfo v4 `ratios` itemCode 51003 (vốn hóa) | `build_valuation_bt_input.py` |
| `daily.adtv20/adtv60` | `stock_prices.nmValue` (GTGD khớp lệnh, không gồm thỏa thuận) | `build_valuation_bt_input.py` |
| `monthly.pe_agg`, `ey`, `pe_pos`, `pe_median`, `pe_ew`, `pe_liq` | Σ vốn hóa (51003) chia Σ LNST TTM tự dựng từ `financial_statements` 23000 (LNST cổ đông mẹ, 4 quý liên tiếp) | `build_valuation_bt_input.py` (`ttm_series`, `aggregate_valuation`) |
| `monthly.pb_agg`, `pb_median`, `pb_ew`, `pb_liq` | Σ vốn hóa chia Σ VCSH cổ đông mẹ = `financial_statements` 14000 trừ 14240 (thiếu 14240 coi bằng 0) | như trên (`equity_series`) |
| Ngày hiệu lực của số BCTC | `createdDate` của `financial_statements` (nếu 10-120 ngày sau cuối quý và không nạp hàng loạt), ngược lại hạn luật định (quý 1-3 +45 ngày, quý 4 +90 ngày) | `build_valuation_bt_input.py` (`avail_dates`) |
| `monthly.roe_ttm`, `eps_growth_yoy` | Σ LNST TTM / Σ VCSH; tăng trưởng Σ LNST TTM cùng tập mã so với 12 tháng trước (không chia số cổ phiếu) | `build_valuation_bt_input.py` (`growth_yoy`) |
| Cổ tức tiền mặt | VNDirect finfo v4 `events` (DIVIDEND) | `build_valuation_bt_input.py` |
| `constituents` | Rổ mã của ngành trong `data/<khóa>-financials.json` (qua `build_valuation_daily.baskets`) cộng mã hủy niêm yết có dữ liệu (Điện: `DELISTED` trong `fetch_power_cycle_market.py`) | `build_valuation_bt_input.py` |
| `monthly.vni_pe`, `vni_pb` | Không có nguồn: `null` (ghi trong `data_quality.missing_fields`) | |
| Output `snapshot`, `series`, `buckets`, `correction`, `oos`, `tests`... | Tính từ input | `valuation_backtest.py`, `run_valuation_backtest.py` |

Ghi chú nguồn: `ratios` của VNDirect có từ 2017-12-15 nên P/E, P/B tổng hợp của Điện bắt đầu 2017-12-29; `stock_prices` có từ 2013. Chuỗi P/E (51006), P/B (51012) của VNDirect không dùng làm chuỗi chính (xem mục PIT).

## 2. Cách tính chỉ số tổng hợp

- P/E ngành = Σ vốn hóa / Σ LNST TTM cổ đông mẹ, cùng tập mã đang trong rổ tại ngày t. Mã lỗ tính âm vào tổng; Σ LNST <= 0 thì P/E = `null` (không nội suy). Tương tự P/B với VCSH.
- E/P (`ey`) = Σ LNST TTM / Σ vốn hóa, có thể âm. `pe_pos` chỉ gồm mã lãi.
- Không lấy trung bình cộng P/E từng mã. Biến thể trung vị, EW (điều hòa) và rổ thanh khoản được lưu cạnh để đối chiếu.
- Rổ thanh khoản: mã có trung vị 60 phiên gần nhất (đến t-1) GTGD khớp lệnh >= 1 tỷ đồng/phiên, tối thiểu 20 phiên.
- Chỉ số giá ngành `px`: cap-weight, trọng số = vốn hóa phiên trước, mã vào rổ từ ngày đầu tiên có cả giá và vốn hóa, rời sau phiên giá cuối.

## 3. Point-in-time và giới hạn

- Giá và vốn hóa theo ngày t; LNST TTM và VCSH chỉ có hiệu lực từ ngày công bố ước lượng (mục 1). Percentile, robust Z chỉ dùng dữ liệu <= t.
- Kiểm tra PIT ghi trong `data_quality.pit_check`: mẫu số P/E của VNDirect (vốn hóa / P/E) đổi bậc đúng ngày kết thúc quý ở khoảng 56% trường hợp (trước ngày công bố), nên chuỗi P/E sẵn có của VNDirect bị coi là KHÔNG PIT và không được dùng.
- Chưa PIT: số BCTC là giá trị mới nhất của nguồn, có thể đã điều chỉnh/kiểm toán sau ngày công bố; ngày công bố là ước lượng (khoảng 60% quý có `createdDate` hợp lệ, phần còn lại dùng hạn luật định, số liệu Điện).
- Survivorship bias: rổ là danh sách mã hiện tại cộng một số mã hủy niêm yết có dữ liệu; mã hủy niêm yết khác chưa được dò. Chuỗi lợi suất tính trên chỉ số giá (không gồm cổ tức) trừ khi ghi khác.
- Quan sát forward return chồng lấn (tháng liền kề dùng chung cửa sổ), do đó CI dùng bootstrap theo khối, không phải mẫu độc lập.
- Mọi giới hạn nằm trong `data_quality` (input và `engine_warnings`) và UI phải hiển thị.

## 4. Cấu hình đăng ký trước

Ghi trong `config` của output, không đổi sau khi xem kết quả (đổi = tăng `methodology_version`):

- Horizon chính 6 tháng (khảo sát thêm 1, 3, 12, 24). Kết quả chính: thắng tương đối (excess so VN-Index > 0) và median excess. Forward return từ phiên cuối tháng t đến phiên cuối tháng t+h.
- Cửa sổ percentile chính 60 tháng (độ nhạy 36, 120, expanding); bucket percentile `[0,10,20,40,60,80,90,100]`; ngưỡng ứng viên thấp P5-P30, cao P70-P95.
- Chỉ số chính: P/B cho `oil, re, textile, steel, sugar, kcn, construction, ship, bank`; còn lại P/E (ý định: chọn theo cách đọc ngành ở `assets/peer-valuation.js`, không theo kết quả backtest; nhưng hồ sơ đăng ký sau output đầu tiên và một số lý do trích kết quả: xem `primary_informed_by_outcomes` ở mục vbt-3.1).
- Bootstrap dừng Politis-Romano, 5000 lần, CI 95%, block = 2 x horizon tháng từ vbt-3.1 (trước đó = horizon; độ nhạy x0,5, x1, x2, x4), lấy mẫu đồng thời chỉ số tháng của valuation, ngành và VN-Index.
- Tối thiểu 30 quan sát và 10 episode mỗi bucket. Episode = lần đầu vào vùng, tái kích hoạt sau khi rời vùng >= 1 tháng.
- Tiêu chí "thuận lợi" (nghiên cứu): win_rel >= 65%, lift_rel >= 10 đ.p., median ret > 0, median excess > 0, p đã hiệu chỉnh Holm < 0,05, lift cùng dấu ở cả hai nửa mẫu. Vùng cao đối xứng: win_rel <= 35%, lift_rel <= -10 đ.p., median excess < 0.
- Chi phí mô phỏng: mua 0,15%, bán 0,15% cộng thuế bán 0,1%.
- Đơn vị trong output: xác suất và lợi suất là phân số, percentile là phần trăm (0-100).

## 5. Quy tắc độ tin cậy (`rel`)

- `insufficient`: n < 30, hoặc episode < 10, hoặc không tính được lift.
- `validated`: từ vbt-3.1 KHÔNG còn được gán từ thống kê trong mẫu (trước đó đòi thêm `oos_ok`, nay đổi tên `half_consistent`: dấu lift_rel giống nhau ở hai nửa mẫu, bucket chọn trên toàn mẫu nên đây là nhất quán trong mẫu, không phải ngoài mẫu). Chỉ kiểm walk-forward thật theo tiêu chí đã khóa mới nâng bậc (hiện `criteria_locked = false`: chưa ngành nào).
- `indicative`: cùng chiều kỳ vọng, median excess cùng chiều và p bootstrap < 0,05, nhưng chưa đủ tiêu chí validated.
- `not_supported`: còn lại.
- Hiệu chỉnh đa kiểm định: Holm và Benjamini-Hochberg trên họ chính = chỉ số chính x cửa sổ 60 x mọi horizon x mọi bucket (universe full); hàng ngoài họ dùng Bonferroni theo kích thước họ. Mọi cấu hình đã thử ghi vào `tests.tried`; kiểm tra Reality Check ở `tests.reality_check`.

## 6. Kiểm định bổ trợ (`tests`, `correction`, `qreg`, `event_study`)

- Tính dừng và tự tương quan: ADF, KPSS, AR(1) và half-life của log valuation.
- Điểm gãy cấu trúc: quy hoạch động nhiều điểm gãy trên mean, chọn theo BIC (kiểu Bai-Perron); chỉ dùng mô tả lịch sử, tín hiệu không dùng break toàn mẫu.
- Hồi quy forward return trên valuation với sai số chuẩn HAC (Newey-West); hiệu chỉnh thiên lệch Stambaugh; tương quan hạng Spearman theo horizon.
- Hồi quy phân vị (Koenker-Bassett) q10, q25, q50, q75, q90 của lợi suất theo percentile.
- Phân tích "điều chỉnh": xác suất giảm tối đa theo ngưỡng vào, thời gian chạm ngưỡng lợi suất (Kaplan-Meier có kiểm duyệt phải), drawdown trung vị.
- Event study quanh thời điểm vào vùng (0-12 tháng).

## 7. Walk-forward và chiến lược minh họa (`oos`)

- Expanding (chính) và rolling 120 tháng; chỉ dùng nhãn đã hoàn tất tại ngày train (purge h tháng); train tối thiểu 60 quan sát, kiểm 12 tháng, refit hằng quý.
- Ngưỡng vùng thấp chọn trong train: ngưỡng trong P5-P30 cho lift_rel lớn nhất với n >= 15; không dùng dữ liệu test.
- Chiến lược: nắm chỉ số ngành khi percentile 60T của chỉ số chính <= ngưỡng, ngược lại tiền mặt 0%; đánh giá hằng tháng, quyết định cuối tháng, khớp phiên kế tiếp. So sánh với mua-giữ ngành và VN-Index (CAGR, vol, Sharpe, Sortino, MDD, turnover, chi phí).
- Mô hình logistic (đặc trưng: percentile 60T của P/E và P/B; L2, lambda = 1; mục tiêu: excess 6M > 0) walk-forward; luôn hiển thị khi đủ >= 12 điểm OOS, kèm cờ `oos.model.beats_baseline` (Brier và logloss OOS đều tốt hơn baseline) và nhãn "kém hơn mức nền" khi không (vbt-3.1; trước đó ẩn mô hình thua). Có AUC, calibration, OOS R2.
- Nếu không đủ lịch sử, output ghi lý do và không có số OOS.

## 8. Chạy và cập nhật

```
python scripts/build_valuation_bt_input.py [khóa ...] [--no-fetch] [--refresh]
python scripts/run_valuation_backtest.py [khóa ...] [--boot N]
python -m unittest tests.test_valuation_backtest tests.test_valuation_bt_input
python -m pytest -q tests/test_valuation*.py
```

Hai lệnh đầu chạy tự động trong `scripts/ci_public_feeds.sh` (lỗi thì giữ file cũ); `scripts/ci_stage_data.sh` stage `data/valuation-backtest`. Registry: `valuation.backtest` trong `updates/registry.json`. Seed bootstrap cố định (20261209) nên kết quả tái lập được với cùng input.

## 9. Tài liệu tham khảo

Đây là cơ sở lý thuyết và kiểm định thống kê của phương pháp, không phải bằng chứng rằng các quan hệ này dự báo được lợi suất ở Việt Nam; kết luận cho từng ngành chỉ dựa trên dữ liệu ngành đó và các cảnh báo ở mục 3.

1. Campbell, J. Y., Shiller, R. J. (2001). Valuation Ratios and the Long-Run Stock Market Outlook: An Update. NBER Working Paper 8221.
2. Fama, E. F., French, K. R. (1992). The Cross-Section of Expected Stock Returns. Journal of Finance 47(2).
3. Poterba, J. M., Summers, L. H. (1988). Mean Reversion in Stock Prices: Evidence and Implications. Journal of Financial Economics 22(1).
4. Campbell, J. Y., Yogo, M. (2006). Efficient Tests of Stock Return Predictability. Journal of Financial Economics 81(1).
5. Welch, I., Goyal, A. (2008). A Comprehensive Look at the Empirical Performance of Equity Premium Prediction. Review of Financial Studies 21(4).
6. Goyal, A., Welch, I., Zafirov, A. (2024). A Comprehensive 2022 Look at the Empirical Performance of Equity Premium Prediction. Review of Financial Studies 37(11).
7. Politis, D. N., Romano, J. P. (1994). The Stationary Bootstrap. Journal of the American Statistical Association 89(428).
8. Koenker, R., Bassett, G. (1978). Regression Quantiles. Econometrica 46(1).
9. White, H. (2000). A Reality Check for Data Snooping. Econometrica 68(5).
10. Harvey, C. R., Liu, Y., Zhu, H. (2016). ... and the Cross-Section of Expected Returns. Review of Financial Studies 29(1).
11. Bai, J., Perron, P. (1998). Estimating and Testing Linear Models with Multiple Structural Changes. Econometrica 66(1).
12. Benjamini, Y., Hochberg, Y. (1995). Controlling the False Discovery Rate: A Practical and Powerful Approach to Multiple Testing. Journal of the Royal Statistical Society B 57(1).

## v2 — Nhãn chu kỳ PIT và ma trận Valuation State × Industry Cycle State (phần C)

Mã: `scripts/valuation_cycle_join.py` (gọi từ `scripts/run_valuation_backtest.py` sau `build_output`; lỗi thì bỏ khóa mới, giữ output cũ). Output: `joint5x4`, `series.cycle`.

**Nhãn chu kỳ PIT.** Pha lấy từ `data/cycle/<key>.json` (Điện: `data/power-cycle.json`, view `all`). Pha kỳ p chỉ phụ thuộc tăng trưởng 3 tháng so cùng kỳ của p và p-lag, ngưỡng cố định đăng ký trước, không fit toàn mẫu. Tháng m nhận nhãn của kỳ mới nhất có `known` <= ngày định giá của m (phiên cuối tháng); kỳ thiếu `known` bị bỏ; quá 4 tháng không có kỳ mới thì để trống. `unclear` không thuộc 4 trạng thái nên loại khỏi ô. Kiểm tự động (`pit_audit`): đủ `known`, `known` >= cuối kỳ, `known` không đi lùi theo kỳ. Ngành momentum: nhãn accel/stable/decel, ma trận 5×4 không áp dụng (chỉ 5×3, `matrix_applicable=false`).
Giới hạn: giá trị gốc GSO là bản WiData nạp 09/12/2026 (có thể đã điều chỉnh so với công bố lần đầu); `known` là ngày quy ước (GSO ngày 6 tháng sau), không phải dấu thời gian thật.

**Ma trận.** Valuation State theo percentile cuốn chiếu 60T của chỉ số chính: [0,10) very_cheap, [10,25) cheap, [25,75) neutral, [75,90) expensive, [90,100] very_expensive. Mỗi ô × horizon 1/3/6/12/24: n (đếm theo tháng, chồng lấn), episodes độc lập, mean excess (hiệu tuyệt đối ngành − VN-Index), median return, win_rel, win_abs, xác suất giảm tối thiểu >= 10/15/20% so với giá vào (loss from entry, không phải MDD), CI 95% bootstrap dừng (khối = h) của mean excess. Quy tắc mẫu định trước: n < 20 hoặc episodes < 4 → `rel=insufficient`, số liệu null; đủ mẫu → `exploratory` (không bao giờ validated vì chưa có OOS). Gộp định trước: định giá 3 nhóm (cheap/neutral/expensive) × 4 pha hoặc up (recovery+expansion)/down (slowdown+contraction) trong `pooled`.

**Giả thuyết (họ đăng ký trước, H1–H6 × horizon 6 và 12, Holm trên horizon 6).** H1 Rẻ+Phục hồi vs Rẻ+Suy giảm; H2 Đắt+Mở rộng vs Đắt+(Giảm tốc|Suy giảm); H3 xác suất giảm >=15% của Đắt+Giảm tốc vs vô điều kiện; H4 P/E thấp (pct<=25) tại đỉnh lợi nhuận TTM ước (mcap/PE, >=95% đỉnh 36T) vs P/E thấp không ở đỉnh; H5 P/B thấp + ROE TTM tăng so 6 tháng trước vs không tăng; H6 rẻ theo P/E chuẩn hóa vs rẻ theo P/E thô (chạy khi có `pe_norm` từ phần A). So sánh bằng hiệu bootstrap dừng chung chỉ số tháng; verdict supported/contradicted/inconclusive/insufficient, không mặc định đáp án. Khi ô gốc thiếu mẫu dùng ô gộp và ghi `basis`.

## v2 — Dữ liệu và yếu tố định giá (phần A, ngành Điện)

Mã nguồn: `scripts/valuation_factors.py` (hàm thuần, có test `tests/test_valuation_factors.py`), tích hợp trong `scripts/build_valuation_bt_input.py`. Khóa series tháng mới nằm trong `monthly` của input; mô tả ở `methods`, `metric_catalog`, `data_quality.factors`. Mọi yếu tố chỉ dùng dữ liệu đến t, null = N/M hoặc thiếu mẫu (không điền 0, không nối).

**Kiểm toán input/engine so với spec (trước v2).** Đã có: P/E, P/B tổng hợp = ΣMcap/ΣNI TTM hoặc ΣVCSH (gồm mã lỗ, Σ<=0 -> null); LNST và VCSH theo ngày công bố ước lượng (createdDate hợp lệ hoặc hạn luật định); số mã lỗ / VCSH âm (n_neg_earn, n_neg_equity); coverage theo vốn hóa; rổ theo ngày vào/ra, mã hủy niêm yết ngành Điện. Còn thiếu: tỷ trọng vốn hóa mã lỗ và VCSH âm, P/E chuẩn hóa, P/B hiệu chỉnh ROE, chỉ số tương đối so với thị trường (vni_pe, vni_pb = null vì không có nguồn), độ nhạy độ trễ công bố; survivorship chỉ rà được ngành Điện; số BCTC là giá trị mới nhất của VNDirect (có thể đã điều chỉnh sau công bố).

| Khóa | Định nghĩa | Giới hạn |
|---|---|---|
| `loss_ratio` | số mã LNST TTM <= 0 / số mã có LNST | mẫu nhỏ (~20 mã) |
| `loss_mcap_ratio` | vốn hóa mã LNST <= 0 / vốn hóa mã có LNST | |
| `neg_equity_mcap_ratio` | vốn hóa mã VCSH <= 0 / vốn hóa mã có VCSH | Điện: luôn 0 trong mẫu |
| `coverage`, `roe_agg` | vốn hóa mã có đủ LNST và VCSH / tổng vốn hóa; ΣLNST/ΣVCSH | roe_agg trùng roe_ttm |
| `pe_norm` | Σ vốn hóa / Σ trung bình LNST TTM tại t, t-1y .. t-4y (mỗi mã cần >= 3 mốc; mỗi mốc là số đã công bố tại mốc đó); `pe_norm_cov` = tỷ trọng vốn hóa đủ mốc | KHÔNG gọi CAPE-10 (5 năm, danh nghĩa, không điều chỉnh CPI); bắt đầu 2018-03 |
| `pe_norm_roe` | Σ vốn hóa / (trung vị ROE tổng hợp 60T đến t x ΣVCSH hiện tại) | cần >= 36 tháng ROE; bắt đầu 2020-12 |
| `pb_resid` | log P/B_t - (a + b ROE_t); OLS cuốn chiếu chỉ trên tháng < t, chỉ P/B > 0 và ROE > 0, train >= 36 tháng | R2 rất thấp (~0.04 cuối kỳ): ROE tổng hợp biến động hẹp; không dùng tăng trưởng (LNST tổng hợp bất ổn khi có mã lỗ), hàm hỗ trợ tham số g nếu cần |
| `pb_just` | (ROE - g)/(Ke - g) với Ke = 12%, g = 5% (GIẢ ĐỊNH, không phải dữ liệu); chỉ khi Ke > g và ROE > g | chỉ tham khảo |
| `pe_ref`, `pb_ref`, `pe_rel`, `pb_rel` | P/E, P/B tổng hợp cùng phương pháp của rổ tham chiếu = hợp mã mọi ngành dashboard khác (~176 mã, không gồm ngân hàng/chứng khoán/bảo hiểm) và tỷ số ngành / rổ | KHÔNG phải toàn thị trường; không có nguồn P/E VN-Index PIT nhất quán; còn survivorship |

**Độ nhạy độ trễ công bố** (`data_quality.factors.lag_sensitivity`): cộng thêm 0/15/30 ngày vào ngày có hiệu lực của LNST rồi tính lại P/E; báo độ lệch tương đối, tương quan hạng và độ lệch percentile 60T.

**Nguồn Wi (`power_wi`).** Từ 2014 (P/E từ 2014-02). `pe_norm`, `pb_resid`, `pb_just` được suy từ chuỗi cấp ngành (LNST = vốn hóa / P/E) và giữ nhãn Wi; không có loss_ratio, VCSH âm, pe_rel/pb_rel. Đối chiếu trên tháng trùng ghi ở `data_quality.factors.wi_crosscheck` (rổ Wi khác rổ dashboard nên không trộn hai chuỗi).


## v2 — Trigger, ngưỡng, mô hình, chiến lược, attribution (engine)

Module: `scripts/valuation_triggers.py`, `scripts/valuation_models.py`, gọi từ `build_output` (khóa `triggers`, `thresholds`, `evidence`, `lift`, `multiple_testing`, `models`, `strategy`, `attribution`; tùy chọn, UI ẩn khi thiếu).

- **Trigger (chỉ số chính, percentile 60T)**: T1 Deep Value Entry (cắt xuống ngưỡng thấp), T2 Confirmed Recovery (rẻ gần đây + pha chu kỳ PIT slowdown/contraction -> recovery/expansion + EPS yoy cải thiện), T3 Extreme Valuation Risk (cắt lên ngưỡng cao), T4 Deterioration Confirmation (đắt gần đây + pha chuyển xấu + giá ngành 3T yếu hơn VN-Index). Hysteresis 10 điểm percentile, cooldown 3/6 tháng, expiry 6 tháng; N/M ngắt episode. `status` (active/expired/resolved/invalidated) là nhãn hậu kiểm.
- **Ngưỡng PIT**: mỗi quý refit từ nhãn forward 6T đã hoàn tất (s <= t-6), ứng viên P5..P30 / P70..P95, cần n>=15, episode>=3, lift>=10đ.p.; không đạt thì dùng P20/P80 đăng ký trước (`threshold_source`). Lịch sử ngưỡng trong `triggers.threshold_history`.
- **Forward chưa đủ kỳ hạn**: `status:'pending'`, không điền số.
- **Bảng ngưỡng lân cận** (`thresholds`): mỗi ứng viên có win-rate lift, correction lift (đáy <= -10/15/20% so với giá vào), CI bootstrap dừng, lift hai nửa mẫu; `stable` = cùng chiều ở chính nó, hai lân cận và cả hai nửa. Mô tả toàn mẫu, không phải kiểm chứng.
- **Đa kiểm định**: họ khai báo = chỉ số x ngưỡng x horizon; Holm, Benjamini-Hochberg, Benjamini-Yekutieli, White Reality Check (h=6,12). Trigger: p nhị thức trên sự kiện độc lập (cách >= h tháng) so với tần suất vô điều kiện.
- **Lớp bằng chứng**: Insufficient (<60 tháng percentile hoặc <5 episode), Exploratory, Out-of-sample Tested (ngưỡng PIT, >=5 episode), Validated (>=120 tháng, >=10 episode, CI>baseline, q BH<0,05, hai nửa cùng chiều). `validated_cheap/expensive` chỉ có khi ngưỡng đồng thời stable + BH + Reality Check + n>=30, episode>=10.
- **Mô hình M0..M5**: logistic ridge walk-forward expanding, chuẩn hóa theo train, purge nhãn chồng lấn (s <= t-h), train tối thiểu 36 nhãn (không phải 60: percentile 60T của Điện chỉ có từ tháng 36). M0 baseline; M1 percentile P/E,P/B; M2 +pha chu kỳ; M3 +EPS yoy, thay đổi ROE 6T; M4 +excess giá 6T/12T; M5 tất cả. Cùng mẫu test; mô hình phức tạp chỉ `adds_value` khi CI 95% (bootstrap dừng) của chênh Brier so với mô hình cha < 0. Mục tiêu chính: excess 6T > 0; mục tiêu phụ: correction <= -15% trong 6T. Mẫu test < 24 -> không kết luận.
- **Chiến lược** (quy tắc cố định, không fit): buy&hold, val (percentile <= P50), val+cycle (khác contraction), +momentum (giá ngành 6T > 0); nhị phân 100%/0%, tiền mặt 0%, phí mua 0,15%, bán 0,15% + thuế 0,1%, khớp phiên sau. So với chỉ số giá ngành và VN-Index (chỉ số giá). Hiển thị cả khi không thắng; là MỘT quỹ đạo lịch sử.
- **Attribution** (cửa sổ 12T, mô tả): vốn hóa tổng hợp r = g + m + g*m (g LNST TTM tổng hợp gồm đổi số cổ phiếu/rổ, m P/E), phiên bản log khi P/E>0 hai đầu (N/M bị loại và đếm); cổ tức = TR - giá; `basket_changes` ghi các lần đổi số mã. Tỷ trọng mã lớn nhất chỉ đo khi input có `top1_mcap_share` (chưa có).
- **Hạn chế**: Điện chỉ ~73 tháng có percentile 60T và vài episode; kết luận "Insufficient/Exploratory" là kết quả hợp lệ. Quan sát forward chồng lấn; benchmark VN-Index là chỉ số giá.

## v2.1 — Hồ sơ riêng từng ngành
- `SECTOR_PROFILES`: chỉ số chính theo mô hình kinh doanh (pe_norm, pb_resid khi lợi nhuận chu kỳ mạnh), `descriptive_only`, `universe_notes`. Chọn theo logic kinh tế, không theo kết quả backtest.
- `pe_ex_top1`/`pb_ex_top1`: định giá gộp sau khi bỏ mã vốn hóa lớn nhất tại đúng tháng t (không dùng dữ liệu tương lai); null khi còn <3 mã.

## v3.0 — Phương pháp luận v2 (RS ngành và vùng mua 3–6 tháng, 11/12/2026)
- **Percentile PIT nghiêm ngặt**: cửa sổ 60 tháng lịch trước t (không gồm t), mid-rank, phải đủ 60/60 giá trị hợp lệ, thiếu là N/A (không coi là 0). Hệ quả: mỗi ngành chỉ còn ~46–49 tháng có percentile (từ cuối 2022); OOS thường n=0.
- **Kết quả theo NAV ròng**: R_net trừ phí mua/bán và thuế bán, excess = hiệu lợi suất net so với VN-Index (giá); p_abs, p_rel, p_down 10/15/20, MAE (theo đóng cửa, tách khỏi MDD), mean_win/mean_loss.
- **Hao hụt mẫu** (`sample_attrition`): thô → PIT → warm-up → nhãn hoàn tất → test OOS; "đợt trạng thái" và "cửa sổ không chồng lấn" thay cho "episode độc lập".
- **Covid/stress giữ trong kết quả chính**; `sensitivity.no_covid` là độ nhạy riêng.
- **Thang bằng chứng 6 mức** (`evidence.ladder`): descriptive / exploratory_retro / oos_retro / oos_criteria / monitoring / insufficient. Tiêu chí δ, d, π_max chưa khóa (`criteria_locked:false`) nên không ngành nào đạt oos_criteria. PIT cấp 2 tối đa exploratory_retro; chỉ PIT cấp 1 mới đạt oos_retro.
- **Màu vùng trung tính**: không còn tô xanh/cam theo win rate; xanh/đỏ đậm chỉ khi ladder = oos_criteria.
- **RS ngành** (`data/valuation-backtest/rs.json`): RS 12–1 theo thứ hạng liên ngành, IC Spearman (bootstrap theo khối), danh mục tercile long-only; hiện nhãn "Thăm dò hồi cứu", IC 6T trung bình −0,046 (CI95 [−0,149; +0,065]).
- **Mô hình** (`models2`): M0, M-RS, M-V, M-RSV, M-RSVC, M-VOL, hiện cả mô hình thua, Brier là chuẩn chính, Δ Brier ghép cặp với M0 kèm CI bootstrap khối. **Policy** (`policy`): tín hiệu khóa trước, một đợt tín hiệu/ngành, giữ 6 tháng; <5 đợt hoàn tất thì chưa đủ bằng chứng.
- **Hạn chế**: PIT mới cấp 2–3 (ngày công bố ~60% có thực); NAV theo giá (không cổ tức); robust Z vẫn cửa sổ cũ; nguồn `_wi` chưa có trường pit/free_float; breadth và RS bỏ mã lớn nhất của RS chưa có.

## v3.1 — Bổ sung theo phương pháp luận v2 (11/12/2026)

- **Pha "Ổn định" không cắt chuỗi xác nhận (chu kỳ):** tháng 'stable' nằm giữa hai tháng cùng chế độ (tăng/giảm) thì chuỗi xác nhận tiếp tục; hai bên khác chế độ vẫn là chuyển pha. Chỉ dùng dữ liệu ≤ kỳ đang xét. Hàng không vẫn 3 sự kiện vì chế độ đổi liên tục và `confirm: 3`, không phải do 'stable'.
- **Nguồn Wi (`*_wi`):** thêm cờ `data_quality.pit` (cấp 3, trễ ước lượng 45 ngày, `estimated_availability`), `free_float` và `investable_basket` ghi rõ `unavailable` kèm lý do. Không bịa ngày công bố hay free-float lịch sử.
- **Residual momentum:** RS 12–1 trừ phần beta với VN-Index (beta OLS rolling 36 tháng kết thúc t−1, ≥30 cặp). IC 6T residual so với RS thô: chênh lệch có CI chứa 0, không có ý nghĩa. Nhãn `exploratory_retro`.
- **Rủi ro đuôi:** phân vị 5/10/25 và CVaR 5% của excess 6T net, có điều kiện RS_on so với toàn mẫu, block bootstrap theo tháng. Soi nhiều ngành, không hiệu chỉnh nhiều phép thử, nên chỉ tham khảo.
- **Kiểm survivorship (`scripts/valuation_survivorship_audit.py` → `survivorship.json/.js`):** mọi ngành dùng danh sách mã hiện tại, không có lịch sử thành viên theo thời điểm. Cờ `low|medium|high`; mã đã hủy niêm yết mà rổ thiếu (FLC, ROS, HVG) ghi ở `known_gaps`. Chiều thiên lệch nghiêng làm đẹp kết quả. Chip "Sống sót" hiện ở khối RS và mục chất lượng dữ liệu.


## vbt-3.1 (11/12/2026): sửa phương pháp đợt 2 (kiểm toán Q-01..Q-18)

Tái lập: trước khi sửa, `python scripts/run_valuation_backtest.py` trên input đã commit tái tạo y hệt 28 output (chỉ khác `built_at`); `python scripts/sector_cycle_research.py <khóa>` tái tạo y hệt 25 file nghiên cứu chu kỳ (chỉ khác `built_at`). Sau sửa chạy lại cả hai. Không dò tham số để kết quả đẹp; kết quả xấu đi vẫn giữ.

| ID | Sửa | Nơi |
|---|---|---|
| Q-01 | Excess (E_net) = R_net của CHỈ SỐ GIÁ ngành trừ R_net VN-Index (chỉ số giá), cùng cơ sở giá hai phía. NAV tổng lợi suất (`daily.tr`) chỉ dùng cho R_net tuyệt đối và MAE. Ghi `models2.excess_basis = price_vs_price`, `policy.excess_basis`, nhãn trong `models2.method.labels`. Hệ quả: `mean_r_net_policy - mean_r_net_vnindex` không còn bằng `mean_net_excess` khi có cổ tức. | `valuation_models.net_labels`, `valuation_policy` |
| Q-03 | `run_valuation_backtest.run` gắn `series.cycle` (valuation_cycle_join.attach) rồi gọi lại `vb.run_models_hook` (models2, policy) để M-RSVC có dummy pha chu kỳ. Trước đó M-RSVC `insufficient` do thiếu `series.cycle` ở 28/28 output. | `valuation_backtest.run_models_hook`, `run_valuation_backtest.py` |
| Q-04 | Khối bootstrap dừng = 2 x horizon (`main_block`, trước đó = horizon) cho forward return chồng lấn; chiến lược tháng không chồng lấn giữ khối 6. Độ nhạy khối x0,5, x1, x2, x4 (`tests.block_sensitivity`, `is_main`). Engine chu kỳ: alpha Holm 0,05 (trước 0,10); khối bootstrap max(2h, 3); p = max(HAC Student t(n_nonoverlap - 1), t-test trên tập quan sát không chồng lấn lấy trung vị qua điểm xuất phát); họ Holm gộp ô toàn mẫu vào họ trạng thái x horizon của từng rổ. Mô phỏng H0 (trung bình 0, sd tháng 6%, 400-3000 lần): bác bỏ ở mức 5% của HAC chuẩn trước đây n=12,h=3 / 18,6 / 24,6 / 36,6 / 24,12 là 26,7% / 33,3% / 27,0% / 21,5% / 43,3%; p mới 2,5% / 0,5% / 1,3% / 3,5% / 0,0% (tập không chồng lấn) và HAC t(n_eff-1) riêng lẻ vẫn 8-12% nên không dùng riêng. Công suất giảm tương ứng (trung bình thật 1%/tháng, n=36, h=6: bác bỏ 9,9% với p mới; n=60, h=6: 20,6%). Họ Holm vẫn chỉ trong từng góc nhìn/chiều, không xuyên 4 view x 2 chiều x 26 ngành (hạn chế còn lại). `sector_cycle_build.hac_t` (validation chu kỳ) chưa sửa: ngoài phạm vi, chuyển điều phối viên. | `valuation_backtest.main_block`, `sector_cycle_research.py` |
| Q-05 | Walk-forward chu kỳ: `supported` chỉ khi excess NET (trừ `cost_roundtrip` từng quan sát) trung bình dương, hơn nhóm không nắm giữ và CI bootstrap khối loại 0. Dấu dương không đạt kiểm định hoặc thiếu chi phí = `sign_only` ("Dấu dương, chưa kiểm định"). Thêm `mean_excess_long_net`, `ci_long`, `ci_basis`. | `sector_cycle_research.walk_forward` |
| Q-06 | `config.primary_informed_by_outcomes` = true cho ship, sugar, livestock, steel, construction, textile, seafood, agri, plastic (hồ sơ trích Spearman/rho/H4/"tín hiệu đảo chiều"). Hồ sơ đăng ký 10/12/2026 SAU output 09/12/2026 nên câu "không chọn theo kết quả" chỉ còn là ý định cho các ngành còn lại. Các ngành cờ true bị chặn ở bậc bằng chứng `descriptive` (họ Holm chưa gồm việc chọn giữa pe/pb/pe_norm/pb_resid). | `valuation_backtest.OUTCOME_INFORMED`, `apply_ladder` |
| Q-08 | `sample_attrition.split` và `oos_points_unique` lấy từ `models2` (mục tiêu `rel`, h=6): train + validation = nhãn hoàn tất tại lần fit đầu (validation = 30% cuối, tối thiểu 8, dùng chọn lambda), test = số điểm OOS duy nhất. Trước đó 0/0/0 vì lấy từ logistic legacy. | `valuation_backtest.attrition_from_models2` |
| Q-09 | `oos.model.show` luôn true khi đủ 12 điểm OOS, thêm `beats_baseline`; UI hiện đường hiệu chỉnh kèm nhãn "kém hơn mức nền". Khối `models` M0-M5 legacy giữ nguyên (đã chết vì mẫu test chung < 24); `models2` hiển thị mọi mô hình. | `valuation_backtest._oos`, `valuation-backtest.js` |
| Q-10 | Nền vùng rẻ/đắt tô xám (rẻ xám vừa, đắt xám đậm) khi `evidence.ladder` chưa là `oos_criteria`; tooltip "Vùng rẻ (vùng mô tả)"; chú giải tương ứng. Xanh/đỏ chỉ khi đạt tiêu chí đã khóa. | `valuation-backtest.js` |
| Q-12 | Ghi cảnh báo hiển thị: percentile chính PIT mid-rank 60T không gồm t; robust Z, percentile tab Chu kỳ (`cycle_adapters`, gồm t, đếm <=) và Sector-Intelligence định nghĩa khác, không so trực tiếp. | `engine_warnings` |
| Q-13 | Giới hạn (chưa sửa tính toán): `median5` của `update_valuation.py` bỏ giá trị <= 0, P/E hãng VNDirect không PIT; ngành chu kỳ ở đỉnh lợi nhuận có P/E dưới trung vị chưa chắc rẻ. Chữ `method` trong `update_valuation.py` đã bổ sung (hiện ở lần cập nhật dữ liệu sau); `assets/peer-valuation.js` (file dùng chung) chuyển điều phối viên. | `update_valuation.py` |
| Q-14 | Tháng có `monthly.coverage` < 0,70 (tỷ trọng vốn hóa có đủ LNST và VCSH): P/E, P/B và chuỗi dẫn xuất = null (không điền, không nội suy). Ghi `data_quality.coverage_gate`. Percentile 60T đòi đủ 60/60 tháng nên cửa sổ chứa tháng null cũng N/A: rubber (17 tháng), agri (17), kcn (4), re (4), livestock (1) mất phần percentile nhiều năm sau đó. Chuỗi `*_wi` không có coverage nên không đổi. | `valuation_backtest.apply_coverage_gate` |
| Q-15 | Nhãn: Sharpe/Sortino Rf = 0, tiền mặt lãi 0%; chiến lược đã trừ phí, mua giữ/VN-Index không. Event study chu kỳ `events[*].A/B`, `early_vs_wait` không trừ phí (thuộc `sector_cycle_build`/`cycle_engine`, chưa sửa). | UI, `engine_warnings` |
| Q-17 | `oos_ok` đổi tên `half_consistent`; không còn điều kiện của `validated` (xem mục 5). Config `favorable.oos_same_sign` -> `half_consistent_same_sign`. | `valuation_backtest.bucket_stats`, `reliability` |
| Q-18 | Giới hạn: `pe_norm` nguồn Wi (`*_wi`) lấy lợi nhuận = vốn hóa / P/E chỉ khi P/E > 0 (bỏ năm lỗ), nên lợi nhuận bình quân cao hơn và pe_norm thấp hơn chuỗi dashboard; ngưỡng N/M 200 tùy ý. Ghi vào `engine_warnings` các output `*_wi`. | `engine_warnings` |

Chưa sửa (hạn chế còn lại): Q-02 (rổ chu kỳ dùng adClose so VN-Index giá, `sector_cycle_build.py`), Q-07 (survivorship: rà hệ thống chỉ có Điện; rổ đầu mẫu 2-4 mã, `n_const < 5` hiển thị trong cảnh báo), Q-11 (Sector-Intelligence), Q-16 (residual momentum trong rs.json, RS riêng thay tercile liên ngành), Q-19 (cỡ mẫu nhãn 6T theo chỉ số chính, đã hiển thị n). Holm chưa xuyên ngành/góc nhìn. Bootstrap 2h vẫn là xấp xỉ: số quan sát hiệu dụng ~ n/h.

Thay đổi verdict sau chạy lại: xem `research-audit/QUANT_METHODOLOGY_AUDIT.md`.
