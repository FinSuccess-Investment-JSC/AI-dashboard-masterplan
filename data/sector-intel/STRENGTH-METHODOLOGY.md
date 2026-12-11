# STRENGTH-METHODOLOGY — Sector Strength Percentile Heatmap

Phiên bản phương pháp: `strength-1.0.0` (backtest `strength-backtest-1.0.0`). Dữ liệu đến 2026-12-10, tuần hoàn chỉnh cuối 2026-W49. Mọi con số dưới đây đọc từ `strength.json`, `index-variants.json`, `strength-backtest.json`. Đây là công cụ **exploratory**, không phải khuyến nghị đầu tư. Percentile không phải xác suất tăng giá.

## 1. Universe và lọc thanh khoản
- 28 ngành, mỗi mã thuộc đúng một `primary_sector` (không double count). Rổ là danh sách hiện tại (khoảng 300 mã, nguồn Widata, dữ liệu tuần trong `weekly-stocks.json`).
- Mã đủ điều kiện ở tuần t chỉ dựa trên thông tin đến t-1 (13 tuần t-13..t-1): median ADTV (giá trị khớp lệnh, không gồm thỏa thuận) >= ngưỡng, tỷ lệ phiên có giao dịch >= 0,80, tỷ lệ tuần giá điều chỉnh không đổi <= 0,50, có >= 13 tuần giá, có giá tại t và t-1. Ngưỡng chính 0,2 tỷ VND; độ nhạy 0,1 / 0,5 / 1 tỷ.
- Không loại mã chỉ vì hiện đã hủy niêm yết (nhưng chúng không có trong dữ liệu: xem survivorship, mục 10). Mã niêm yết sau chỉ tham gia khi đủ 13 tuần lịch sử.

## 2. Chỉ số ngành
- Return tuần mã = giá điều chỉnh (adc) t / t-1 - 1. Trọng số tuần t dùng mcap tuần t-1 (không look-ahead).
- Biến thể: EW, MCW, FF-MCW (mcap x free-float), capped FF 20/25/30%. **Chỉ số chính: capped FF 25%** (`primary_index = cap25`), thuật toán chặn lặp và chia lại phần dư.
- Ngành không khả thi (n x cap < 1): cap = 1/n, tức EW, kèm cờ `capNN_infeasible` (ví dụ Ô tô-Xe máy, Bảo hiểm, thép ở cap 20%). Không ép tổng trọng số sai.
- Free-float là snapshot Vietcap IQ hiện tại (không point-in-time); cờ `ff_weights = not_point_in_time`.
- Chẩn đoán mỗi ngành-tuần: số mã đủ ĐK, Effective N = 1/Σw², top1, top3, HHI, mcap coverage, value coverage. RS cao nhưng Effective N thấp => cảnh báo concentration (reliability).
- Equal-weight (EW) là biến thể đối chứng độ nhạy (`equal_weight_index`), tương quan thứ hạng trung bình với primary 0,906.

## 3. Ba nhóm điểm
**RS (rủi ro điều chỉnh).** `ra_rs_k` = tổng excess log return k tuần so VN-Index / (độ lệch chuẩn mẫu của excess log return tuần trong cùng cửa sổ x sqrt(k)); cần đủ k tuần, vol ~ 0 => null. Gộp k = 4/13/26 với trọng số 0,2/0,4/0,4. Lưu thêm return tuyệt đối, excess, active vol, beta 52W trailing, beta-adjusted momentum, RS ratio (base 100).

**Breadth.** out4/out13 = % mã đủ ĐK có return tích lũy 4/13 tuần > VN-Index cùng kỳ; ma10/ma26 = % mã có giá điều chỉnh > SMA 10/26 tuần. Trọng số 0,3/0,3/0,2/0,2; cần >= 3 mã. Diagnostic: median return mã, dispersion, % đỉnh/đáy 26W, đóng góp mã lớn nhất.

**Trading Activity (xác nhận, không phải dòng tiền mua ròng).** Trung bình robust-Z của: delta tỷ trọng GTGD 4W, delta 13W, ln(GTGD tuần TB 4W / trung vị 26W trước), % GTGD của mã outperform 4W. Khóa hướng: nếu excess log return 13W <= 0 thì z_trading = min(z, 0): ngành yếu có thanh khoản đột biến không được cộng điểm.

## 4. Chuẩn hóa, composite, percentile
- Robust Z = (X - median) / (1,4826 x MAD), clip [-3, 3], trên các ngành có số liệu cùng tuần. MAD ~ 0 => rank-normalization, ghi cờ `std_method` theo tuần (hiện 0 tuần fallback ở cả ba nhóm).
- Composite = Σ w x Z; lưu trước/sau chuẩn hóa. Thiếu một nhóm thì composite của mô hình đó là null, không tự phân bổ lại trọng số.
- Làm mượt: EMA trên composite **trước** khi xếp hạng; lưới 0/2/3/4/6 (none, EMA2..EMA6). Không làm mượt rank/percentile.
- Percentile chéo = 100 x (N - rank) / (N - 1), rank 1 = mạnh nhất, average rank khi ties, N < 2 không tính, N tối thiểu 8 ngành. Hiển thị số nguyên, lưu độ chính xác đầy đủ. Lịch sử xếp hạng bắt đầu 2018-W39 (khi đủ cửa sổ 26W và >= 8 ngành).
- Percentile lịch sử của chính ngành: phân vị của `ra_rs_13w` trong cửa sổ trailing 156 và 260 tuần (gồm tuần t), tối thiểu 52 quan sát; chỉ dữ liệu <= t.
- Metric thay thế cùng thang 0-100: Strength, Price Momentum, Breadth, Trading.

## 5. Mô hình chính thức: A + EMA3 (tạm thời)
Ba mô hình cố định (không fit tham số): A = 100% RS; B = 70% RS + 30% Breadth; C = 60/25/15 (RS/Breadth/Trading). Cấu hình hiện tại: `official_model = A`, làm mượt EMA3, trạng thái `provisional`.

Lý do (từ `strength-backtest.json` và `STRENGTH-STAT-REVIEW.md`):
- Quy tắc 1-SE trên validation walk-forward (8 fold, điểm = rank IC trung bình h = 4 và 13) ưu tiên mô hình đơn giản: A_raw tốt nhất; cả 15 ứng viên composite nằm trong 1-SE nên không có bằng chứng B/C hơn A.
- Trading không vào composite: C so với B tốt hơn ở 38% fold, delta IC trung bình -0,0090; không đạt điều kiện (>= 60% fold, delta IC > 0, CI bootstrap > 0). Trading giữ làm indicator xác nhận riêng.
- Baseline Simple momentum (RS 13W thô) không kém trong 1-SE (validation IC 0,056 so với 0,079 của A_raw); `simple_baseline_preferred = true`.
- EMA3 vẫn là **tạm thời**: backtest khuyến nghị `raw` (không làm mượt) theo validation, nhưng khác biệt giữa các mức làm mượt không có ý nghĩa; EMA3 được giữ vì ổn định thứ hạng (tự tương quan thứ hạng lag 1 của A: raw 0,886; EMA3 0,953; EMA6 0,974) và để giảm vòng quay. Khuyến nghị chưa tự áp vào engine; quyết định cuối thuộc người dùng.

## 6. Rotation
Dựa trên percentile và delta 4W: Leading (>= 50, delta > 0), Weakening (>= 50, delta < 0), Lagging (< 50, delta < 0), Improving (< 50, delta > 0). |delta| < 5 điểm percentile => Stable (deadband). `state_confirmed` yêu cầu 2 tuần liên tiếp (hysteresis). Sự kiện: vào/rời Top Quintile (>= 80), số tuần liên tiếp trong Top Quintile / cải thiện, đỉnh/đáy 26W mới.

## 7. Reliability (độc lập với score)
Bốn nhóm: Data Quality, Representativeness, Liquidity Quality, Model Stability. Đối chứng 11 biến thể (EW index, raw excess RS, lookback ngắn/dài, không làm mượt, bật/tắt Trading, ngưỡng thanh khoản 0,1/0,5 tỷ, MSCI-like 26W bỏ 4W gần nhất, beta-adjusted 13W, benchmark EW universe); lưu median/min/max/IQR percentile và top-quintile agreement. Min-max/IQR là phạm vi nhạy cảm theo mô hình, **không phải CI**.

Ngưỡng thực trong `strength.json.config.reliability_thresholds`: IQR <= 15 ổn định, > 30 nhạy cao; số mã < 3 insufficient, < 5 low, < 8 medium; Effective N < 3 low, < 5 medium; top1 weight <= 0,4 để đạt high; mcap coverage >= 0,7; value coverage >= 0,5; tối thiểu 6 biến thể. Nhãn: high / medium / low / insufficient. Reliability không phải độ chính xác dự báo.

Mức giống với primary (tương quan thứ hạng chéo trung bình): EW 0,906; raw excess 0,922; lookback ngắn 0,880; dài 0,925; không làm mượt 0,958; benchmark EW 0,950; MSCI-like chỉ 0,638 (khác hẳn vì bỏ 4W gần nhất). Tương quan giữa nhóm: RS-Breadth 0,754; RS-Trading 0,546.

## 8. Backtest và kiểm định
- Mẫu chung: 420 tuần xếp hạng (2018-W43 .. 2026-W49), 28 ngành. Chỉ tuần hoàn chỉnh; forward chưa đủ kỳ = null.
- Forward 1/4/8/13/26W: tuyệt đối, excess so VN-Index, MDD, cờ outperform. Tín hiệu đóng cửa tuần t, giao dịch giả định tại đóng cửa t, forward = t+1..t+h (độ nhạy trễ 1 tuần).
- Quintile Q1..Q5: kích thước nhóm = floor(i x 5 / N); mean/median excess, win rate, dispersion, downside, MDD, spread Q5-Q1, monotonicity. Danh mục tích lũy gross/net: phí 0,3% + trượt giá 0,1% khứ hồi (0,2% mỗi chiều trên phần trọng số giao dịch), rebalance tuần; benchmark chính EW 28 ngành, VN-Index (price) chỉ để tham khảo.
- Rank IC Spearman (Newey-West/HAC lag = h-1), rolling 26W/52W, ICIR, % dương; moving block bootstrap (block >= max(h, 8), B = 2000) cho CI.
- Walk-forward expanding: train tối thiểu 104W, validation 26W mỗi fold (8 fold), purge (quan sát chạm đoạn sau bị bỏ), embargo 4 tuần, không shuffle. Dev 75% / test OOS giữ kín 101 tuần (2024-W51 .. 2026-W49), báo một lần, không dùng để chỉnh. Model không có tham số fit nên "train" chỉ chạy quy tắc chọn.
- Regime (ngưỡng cố định định trước, thông tin có tại thời điểm): bull/bear 26W (+/-10%), phục hồi sau drawdown -15%, vol và thanh khoản cao/thấp. Chỉ mô tả.
- Multiple testing: Holm trên họ 80 IC (ứng viên x horizon). Mọi p khác chỉ mô tả.

## 9. Kết luận (trung thực)
- Rank IC toàn mẫu A_raw: h=4 0,052 (t HAC 2,34), h=13 0,062 (2,00), h=26 0,075 (1,82). **Sau Holm cho 80 kiểm định không tổ hợp nào đạt p < 0,05.**
- Spread Q5-Q1 13W trung bình 0,0307 (59% tuần dương); monotonic rho 0,90 trên toàn mẫu.
- Q5 net: CAGR 0,163 so EW 28 ngành 0,120 (hơn 0,045/năm, IR 0,37); Sharpe (rf = 0) 0,76; MDD 0,402. VN-Index price CAGR 0,079 chỉ tham khảo (khác cấu trúc rổ).
- **Test OOS không xác nhận:** IC h=13 của A_raw trên dev 0,093 (t 2,76) nhưng trên test -0,036 (t -0,49); h=4 -0,018; Q5 net trong test -0,159 so EW -0,037 (Sharpe -0,32). Tín hiệu không ổn định theo thời gian.
- Mô hình B/C không chứng minh giá trị gia tăng so với Simple momentum (A_raw - Simple, ghép cặp: +0,023, t 1,66).
- Hệ quả: heatmap dùng để mô tả và theo dõi tương đối, không phải tín hiệu giao dịch đã kiểm chứng. Nhãn "exploratory" phải giữ trên UI.

## 10. Giới hạn
- Free-float snapshot hiện tại áp cho cả lịch sử (không point-in-time); ảnh hưởng chỉ số capped FF, turnover FF.
- Rổ mã hiện tại => survivorship bias; phân ngành primary cố định theo thời gian; không có lịch sử thành phần.
- VN-Index là price index, adc đã điều chỉnh cổ tức => chỉ số ngành gần total return; so sánh với VN-Index thiên lệch có lợi cho ngành (có biến thể benchmark EW universe để đối chiếu).
- Không winsorize return mã; mã biến động lớn ảnh hưởng EW.
- Tuần 2024-W13 `weekly-stocks.json` chỉ có mcap 17/292 mã: trọng số tuần 2024-W14 dùng mcap hợp lệ gần nhất trước đó (<= 4 tuần, không look-ahead), ghi `mcap_carried_n`; tuần đó cần hạ độ tin cậy.
- Chỉ ~28 ngành/tuần, ~32 quan sát độc lập ở h=13; HAC là xấp xỉ chuẩn, nhạy lag; test OOS ngắn.
- GTGD là giá trị khớp lệnh, không phải dòng tiền mua ròng. Q5-Q1 chỉ là diagnostic (không bán khống được ngành). Chi phí thực của rổ cổ phiếu có thể cao hơn giả định.

## 11. File và cách chạy
| File | Vai trò |
|---|---|
| `scripts/build_sector_index_variants.py` | chỉ số ngành + eligibility -> `index-variants.json|js` |
| `scripts/build_sector_strength.py` | factor, composite, percentile, rotation, reliability -> `strength.json|js` |
| `scripts/build_sector_strength_backtest.py` | -> `strength-forward.json` (tách riêng, engine không đọc), `strength-backtest.json|js` |
| `scripts/build_sector_strength_insights.py` | -> `strength-insights.json|js` |
| `tests/si-index-variants.test.py`, `si-strength.test.py`, `si-strength-backtest.test.py` | kiểm thử |
| `STRENGTH-RESEARCH.md`, `STRENGTH-DATA-AUDIT.md` (+ `strength-data-audit.json`), `STRENGTH-STAT-REVIEW.md`, `STRENGTH-QA.md` | nghiên cứu học thuật, kiểm toán dữ liệu, soát xét thống kê, QA |

Chạy toàn bộ: `sh scripts/update_sector_intel.sh` (Windows: `scripts\update_sector_intel.ps1`); các bước Strength chạy sau engine cũ, có sao lưu và khôi phục `data/sector-intel/` khi lỗi (xem `scripts/SECTOR_INTEL_UPDATE.md`). Chạy riêng: `python -X utf8 -I scripts/build_sector_index_variants.py`, rồi `build_sector_strength.py`, `build_sector_strength_backtest.py`, `build_sector_strength_insights.py`.

## 12. Tài liệu tham chiếu
`STRENGTH-RESEARCH.md` tóm tắt 10 tài liệu (Moskowitz-Grinblatt 1999; Swinkels 2002; Novy-Marx 2012; Blitz-Huij-Martens 2011; Lee-Swaminathan 2000; Zaremba et al. 2021; Vo-Truong 2018; Daniel-Moskowitz 2016; Harvey-Liu-Zhu 2016; MSCI Momentum Indexes) và phân loại từng thành phần: có cơ sở học thuật / điều chỉnh VN / giả định FinSuccess / đã kiểm định trên dữ liệu. Breadth theo ngành và trọng số 60/25/15 là giả định FinSuccess; các bài đều dùng dữ liệu Mỹ/quốc tế, không mặc định áp dụng cho Việt Nam.
