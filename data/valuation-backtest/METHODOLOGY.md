# Định giá và xác suất sinh lời: phương pháp (vbt-1.0, 09/12/2026)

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
- Chỉ số chính: P/B cho `oil, re, textile, steel, sugar, kcn, construction, ship, bank`; còn lại P/E (chọn theo cách đọc ngành ở `assets/peer-valuation.js`, không theo kết quả backtest).
- Bootstrap dừng Politis-Romano, 5000 lần, CI 95%, block = horizon tháng (độ nhạy x0,5 và x2), lấy mẫu đồng thời chỉ số tháng của valuation, ngành và VN-Index.
- Tối thiểu 30 quan sát và 10 episode mỗi bucket. Episode = lần đầu vào vùng, tái kích hoạt sau khi rời vùng >= 1 tháng.
- Tiêu chí "thuận lợi" (nghiên cứu): win_rel >= 65%, lift_rel >= 10 đ.p., median ret > 0, median excess > 0, p đã hiệu chỉnh Holm < 0,05, lift cùng dấu ở cả hai nửa mẫu. Vùng cao đối xứng: win_rel <= 35%, lift_rel <= -10 đ.p., median excess < 0.
- Chi phí mô phỏng: mua 0,15%, bán 0,15% cộng thuế bán 0,1%.
- Đơn vị trong output: xác suất và lợi suất là phân số, percentile là phần trăm (0-100).

## 5. Quy tắc độ tin cậy (`rel`)

- `insufficient`: n < 30, hoặc episode < 10, hoặc không tính được lift.
- `validated`: thỏa toàn bộ tiêu chí "thuận lợi" (hoặc đối xứng cho vùng cao) kèm p_adj < 0,05 và `oos_ok` (dấu lift_rel giống nhau ở nửa đầu và nửa sau mẫu, mỗi nửa >= 5 quan sát trong bucket).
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
- Mô hình logistic (đặc trưng: percentile 60T của P/E và P/B; L2, lambda = 1; mục tiêu: excess 6M > 0) walk-forward; chỉ hiển thị khi Brier và logloss OOS đều tốt hơn baseline (`oos.model.show`). Có AUC, calibration, OOS R2.
- Nếu không đủ lịch sử, output ghi lý do và không có số OOS.

## 8. Chạy và cập nhật

```
python scripts/build_valuation_bt_input.py [khóa ...] [--no-fetch] [--refresh]
python scripts/run_valuation_backtest.py [khóa ...] [--boot N]
python -m unittest tests.test_valuation_backtest tests.test_valuation_bt_input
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
