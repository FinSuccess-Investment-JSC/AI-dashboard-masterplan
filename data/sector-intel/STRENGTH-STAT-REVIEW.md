# STRENGTH-STAT-REVIEW — Soát xét thống kê độc lập (Agent 7)

Phạm vi: `scripts/build_sector_strength_backtest.py`, `strength-backtest.json`, `strength-forward.json`, `scripts/build_sector_strength.py`.
Cách làm: tái tính độc lập bằng numpy/scipy/statsmodels (không import code của A6), chỉ đọc `strength.json` (pct_grid), `index-variants.json`. Script tạm nằm ngoài repo. Dữ liệu `data_as_of` 2026-12-10, tuần hoàn tất cuối 2026-W49.

## Kết luận ngắn
Backtest **tính đúng**: mọi con số trọng yếu tái lập được đến sai số làm tròn, không phát hiện look-ahead, purge/embargo đúng, chi phí áp đúng turnover. Kết luận trung thực của A6 ("không có bằng chứng thống kê vững", OOS không xác nhận) **được ủng hộ**. Có 4 điểm cần sửa/ghi chú về diễn giải (chủ yếu benchmark và quy tắc 1-SE), không điểm nào làm đổi kết luận.

## 1. Kết quả tái tính (kỳ vọng = JSON A6, thực tế = tái tính độc lập)
| Hạng mục | JSON A6 | Tái tính | Kết quả |
|---|---|---|---|
| Forward excess h=1/4/13/26, 28 ngành x 463 tuần | strength-forward.json | sai lệch tối đa 5.0e-6 (làm tròn 5 chữ số), 0 ô lệch null | khớp |
| Forward chưa hoàn tất | null | tuần có forward cuối: h=1 2026-W48, h=4 2026-W45, h=13 2026-W36, h=26 2026-W23 (t+h = 2026-W49, tuần hoàn tất cuối) | khớp, không dùng kỳ chưa xong |
| Mẫu chung | 420 tuần 2018-W43..2026-W49 | 420 | khớp |
| IC A_raw toàn mẫu h=4/13/26 | 0,0529 (t 2,300) / 0,0644 (2,130) / 0,0804 (1,952) | cùng giá trị, HAC Bartlett lag h-1 (statsmodels) | khớp |
| IC C_ema3, SIMPLE, B_ema3 (h=4/13/26) | xem JSON | trùng 4 chữ số, n trùng (416/407/394) | khớp |
| IC test OOS A_raw h=13 | -0,0359 (n 88) | -0,0359 (n 88) | khớp |
| Q5 net A_raw: CAGR / Sharpe | 15,84% / 0,745 | 15,84% / 0,745 | khớp |
| Turnover Q5 A_raw (tổng abs dw/tuần) | 0,531 | 0,531; chi phí = 0,002 x turnover (0,2% mỗi chiều trên phần giao dịch), kéo ~5,5%/năm | đúng |
| Rebalance 4W / 13W / trễ 1 tuần (CAGR Q5 net A_raw) | 12,54% / 10,46% / 10,78% | 12,54% / 10,46% / 10,78% | khớp |
| Test OOS Q5 net tổng return | A_raw -15,87%, bench +31,44% (101 tuần) | -15,87%, +31,44% | khớp |
| Spread Q5-Q1 13W A_raw | 0,0274 (n 400) | tái tính cùng quy tắc nhóm floor(i*5/N); C_ema3 0,0158 (n 403) khớp | khớp |
| Rolling 52W IC (A_raw, h=13) tại 4 mốc T | 0,2753 / 0,0149 / 0,0432 / -0,1150 | trùng; bản "rò rỉ" (cửa sổ gồm forward chưa xong) cho 0,186 / -0,027 / 0,032 | đúng, chỉ dùng quan sát hoàn tất |
| Bootstrap CI IC A_raw h=4/13/26 | mbb [0,006;0,101] / [0,004;0,123] / [0,004;0,162] | stationary bootstrap [0,008;0,104] / [0,002;0,126] / [0,004;0,153] | khớp |

## 2. Kiểm tra look-ahead (engine `build_sector_strength.py`)
Thí nghiệm nhiễu tương lai: chọn t0 = 2024-W33, nhân ngẫu nhiên (x0,3..3,0) toàn bộ o/h/l/c/adc/vol/val/ptval/fnet/mcap/pe/pb của weekly-stocks và mọi chuỗi `index-variants` sau t0, rồi chạy lại `build()`.
- Kỳ vọng: pct_grid tại các tuần <= t0 không đổi. Thực tế: so 115.215 ô (15 ứng viên x 28 ngành x các tuần <= t0), **sai lệch tối đa 0, 0 ô lệch**. Đối chứng: 41.315 ô sau t0 đổi. => điểm tuần t chỉ phụ thuộc dữ liệu <= t (EMA, beta trailing, robust z, ngưỡng thanh khoản đều nhân quả).
- Giới hạn của thí nghiệm: không kiểm `build_sector_index_variants.py` (A3, trọng số t-1 theo spec) và `free-float.json` (tỷ lệ hiện tại, không point-in-time; đã nêu trong limitations). Hai thứ này là look-ahead/survivorship cấu trúc đã công bố, không phải lỗi mã.
- Benchmark VN-Index cộng đều vào mọi ngành mỗi tuần nên không ảnh hưởng Spearman IC/quintile (chỉ ảnh hưởng độ lớn excess và CAGR so benchmark).

## 3. Purge / embargo / chọn tham số / OOS
- dev = 2018-W43..2024-W46, test từ 2024-W51 (embargo 4 tuần), 101 tuần. Quan sát dev chỉ dùng nếu t+h < ranh giới đoạn sau (seg_filter): forward của dev không chạm test. Tái tính IC test h=4/13/26 với t+h <= tuần hoàn tất cuối: n = 97/88/75, khớp JSON. Purge và embargo **đúng**.
- Mô hình A/B/C và EMA là trọng số cố định, không fit tham số, nên walk-forward thực chất là 8 cửa sổ validation tuần tự; cột `selected_by_train` không mang thông tin chọn thật (nên ghi rõ trên UI nếu hiển thị).
- Quy tắc chọn dùng validation (dev) trước khi nhìn test; test được tính cho mọi ứng viên cùng lúc trong cùng lần chạy nhưng không đưa vào bước chọn (kiểm tra mã: `recommended_id` chỉ lấy từ `cand_val`). Không phát hiện chọn theo OOS.
- Cảnh báo tính hợp lệ của "OOS giữ kín": các tham số `smoothing_default = EMA3`, trọng số 60/25/15 đến từ spec/provisional trước backtest nên không bị chọn theo test. Nhưng `smoothing-backtest.json` cũ (engine trước) có thể đã chọn EMA3 trên toàn mẫu; nếu vậy 2024-2026 không hoàn toàn "chưa thấy". Không kiểm chứng được từ repo, ghi như hạn chế.

## 4. Multiple testing
- Số cấu hình A6 báo: 16 ứng viên x 5 horizon = 80 kiểm định IC (Holm trên p HAC). Thực tế còn p của spread (80), dev/test (160), regime (3 model x ~10 nhóm x 2 horizon), độ nhạy chi phí/rebalance/trễ, so sánh Trading C-B (5 x 2 x 2): Holm chỉ phủ họ 80 IC. Số kiểm định thật đã nhìn > 400; không có hiệu chỉnh cho phần ngoài họ 80. Không ảnh hưởng kết luận (kết luận đã là "không có ý nghĩa") nhưng bất kỳ p-value đơn lẻ nào trong regime/dev/test chỉ mang tính mô tả.
- Tái tính họ 80: max |t HAC| = 2,66 (A_raw, h=1); 17/80 có |t| > 2; **0/80 có |t| > 3** (ngưỡng Harvey-Liu-Zhu). 19/80 có p thô < 0,05 (mong đợi do ngẫu nhiên khoảng 4 nếu độc lập, nhưng các chuỗi tương quan mạnh: min corr 0,81 giữa 16 ứng viên ở h=13; số kiểm định độc lập hiệu dụng theo Li-Ji ~ 13).
- Bootstrap max-|t| (khối 26 tuần, chung cho cả 80 chuỗi): giá trị tới hạn 95% = 2,85, 99% = 3,52; quan sát max = 2,66 => **p họ gia đình = 0,074** (không đạt 5%). Phù hợp với Holm không tổ hợp nào đạt.
- Bonferroni nhỏ nhất = 0,62; "deflated": t cần > ~2,9 cho 80 kiểm định độc lập, > ~3,0 theo HLZ. Không ứng viên nào đạt.

## 5. HAC / chồng lấn
- t naive (coi các tuần độc lập) của A_raw h=13 là 4,90; HAC lag 12 cho 2,13: naive thổi phồng 2,3 lần, A6 đã dùng HAC đúng (lag = h-1, Bartlett). Khớp statsmodels.
- Độ nhạy lag (A_raw): h=13 lag 5/12/26 cho t 2,55/2,13/1,82; h=26 lag 5/25/52 cho t 3,11/1,95/1,93. Mẫu 394-416 tuần với lag 25 là tình huống HAC chuẩn hay lệch xuống (over-rejection); p chuẩn xấp xỉ có thể **hơi lạc quan**. Khuyến nghị: gắn nhãn p HAC là xấp xỉ, thêm một p theo bootstrap (đã có) làm đối chiếu chính.
- Mẫu không chồng lấn (lấy mỗi h tuần): A_raw h=4 n=104 mean 0,065 t 2,25; h=13 n=32 mean 0,020 t 0,46; h=26 n=16 mean 0,116 t 1,87. Cho thấy kết quả h=13 rất nhạy lựa chọn điểm bắt đầu; số quan sát độc lập thực ~32.
- Bootstrap: khối max(h,8), resample tuần giữ nguyên cross-section; CI tái tính bằng stationary bootstrap trùng ±0,003. CI 95% IC trung bình A_raw loại 0 một cách sát (h=13: [0,004; 0,123]); nhưng không sống sót sau điều chỉnh họ.

## 6. Ổn định theo thời gian (quan trọng cho diễn giải)
- A_raw h=13: 2018-2021 mean 0,156 (HAC t 3,51, n 150); 2021-2024 mean 0,034 (t 0,97, n 170); test 2024-2026 mean -0,036 (t -0,49, n 88). Tín hiệu tập trung ở đoạn đầu mẫu rồi mất. IC test các ứng viên âm nhưng **không có ý nghĩa** (HAC p 0,33-0,74): "OOS âm" là bằng chứng không xác nhận, không phải bằng chứng đảo chiều.
- Regime (JSON): bull 142 tuần IC h=4 0,111; bear 69 tuần IC ~ -0,03/-0,002. Regime được xác định chỉ bằng thông tin <= t (VN-Index 26W, độ lệch chuẩn 13W so trung vị mở rộng, khối lượng 13W vs trung vị 52W, drawdown 52W). Kiểm tra mã: không dùng thông tin tương lai. t_approx_neff = mean/(sd/sqrt(n/h)) là xấp xỉ tự chế, chỉ mô tả.

## 7. Chi phí giao dịch và benchmark
- Chi phí: `cost_unit = (0,3% + 0,1%)/2 = 0,2%` nhân sum|w_target - w_drift| mỗi lần cân bằng (tính cả lần mua đầu 100%). Tái tính độc lập khớp đến 4 chữ số. Đúng turnover có tính trôi trọng số.
- Chi phí kéo Q5 A_raw ~5,5%/năm (turnover 0,53/tuần), C_ema3 ~3,9%/năm (0,374). Danh mục chỉ khả thi ở cấp chỉ số ngành; chi phí thực của rổ mã cao hơn (A6 đã ghi).
- **Benchmark thiên lệch (cần sửa diễn giải):** A6 đã ghi limitation "VN-Index là price index", nhưng chưa tách phần do cấu trúc. Tái tính với đối chứng cùng loại là trung bình đều 28 ngành (cùng chỉ số cap25):
  - Toàn mẫu: VN-Index CAGR 7,9%; EW 28 ngành 12,0%; Q5 net A_raw 15,8%. Như vậy ~4,1 điểm % của chênh "15,8% vs 8,2%" là do bản thân rổ ngành (EW, giá điều chỉnh) so với VN-Index, chỉ ~3,8 điểm % net là do chọn Q5 (naive t 0,88; gross 9,4%/năm, naive t 2,15). Với C_ema3: Q5 net - EW = 1,7%/năm (t 0,39).
  - Test OOS: VN-Index +31,4% nhưng EW 28 ngành chỉ -3,75%; Q5 net A_raw -15,9% => thua EW 12 điểm % (A_raw ~ -6,0%/năm vs EW). Phần lớn "thua VN-Index 47 điểm %" trong test do VN-Index (vốn hóa lớn) vượt trội so với rổ ngành, không phải do tín hiệu. Kết luận "Q5 thua trong test" vẫn đúng nhưng nên báo kèm EW 28 ngành.
- Sharpe tính trên return thô (không trừ lãi suất phi rủi ro); nên ghi nhãn "Sharpe (rf = 0)".

## 8. Quy tắc 1-SE và khuyến nghị mô hình (cần sửa diễn giải)
- SE dùng là SE của trung bình IC validation từng ứng viên theo 8 fold (không ghép cặp): ~0,047. Phần lớn biến động giữa fold là chung cho mọi ứng viên (fold 1 IC ~0,27, fold 3-4 ~ -0,06...). Ghép cặp cho độ không chắc nhỏ hơn nhiều: A_raw - SIMPLE: +0,034, SE cặp 0,018 (t 1,89); A_raw - C_ema3: +0,046, SE cặp 0,017 (t 2,75); C_ema3 - B_ema3: -0,008, SE cặp 0,006 (t -1,38) (n = 8 fold, chỉ định hướng). Tức câu "validation không phân biệt được ứng viên (12/15 trong 1-SE)" là hệ quả của SE không ghép cặp, **không nên trình bày như bằng chứng thiếu khác biệt**; chính xác hơn: model A nhỉnh hơn C ở validation nhưng cả hai không có IC ngoài mẫu dương (test).
- Không nhất quán nhỏ: cờ `simple_baseline_preferred = true` và `chosen_among_all_incl_baseline = SIMPLE_RS13` (theo đúng quy tắc 1-SE), nhưng `official_model = A_raw` chọn trong tập không gồm baseline. Nên ghi rõ "A_raw = đại diện đơn giản nhất trong nhóm composite", hoặc nói thẳng khuyến nghị theo quy tắc là Simple momentum.
- `best_validation_candidate` = A_ema6 (0,082) so với A_raw (0,078): chênh 0,004 << SE, chọn A_raw là hợp lý theo quy tắc đã định.
- Trading: C tốt hơn B ở 25% fold; ΔIC dev h=4 -0,0053 (HAC t -1,74), h=13 -0,0014 (t -0,31); test h=13 -0,0049 (t -1,72). Không chứng minh được Trading làm xấu đi, chỉ là không chứng minh được có ích => kết luận "giữ làm indicator xác nhận riêng" đúng với quy tắc spec (chỉ đưa vào composite nếu cải thiện ổn định).

## 9. Danh sách phát hiện
| # | Mức | Nội dung | Gợi ý |
|---|---|---|---|
| 1 | Trung bình | Chênh CAGR Q5 vs VN-Index bị khuếch đại bởi khác biệt cấu trúc rổ ngành vs VN-Index (EW ngành 12,0% vs VN 7,9%; test: EW -3,8% vs VN +31,4%) | Thêm benchmark "EW 28 ngành" song song và nêu trong kết luận/limitations; UI không dùng 15,8% vs 8,2% làm tiêu đề |
| 2 | Trung bình | 1-SE không ghép cặp làm "không phân biệt được ứng viên"; thực ra A vượt C ở validation (paired t 2,75, n=8) | Dùng SE ghép cặp hoặc bỏ câu "không phân biệt"; giữ nguyên "không có OOS xác nhận" |
| 3 | Thấp | Cờ `simple_baseline_preferred` mâu thuẫn nhẹ với `official_model = A_raw` | Ghi rõ lý do |
| 4 | Thấp | Holm chỉ phủ họ 80 IC; spread/dev/test/regime/độ nhạy là kiểm định ngoài họ, p chỉ mô tả | Gắn nhãn "mô tả" cho p ngoài họ; thêm p họ bằng bootstrap max-t (tái tính của review này: 0,074) |
| 5 | Thấp | p HAC chuẩn với lag lớn (h=13, 26) có thể lạc quan; t nhạy lag (h=26: 3,11 lag 5 vs 1,93 lag 52) | Ưu tiên báo CI bootstrap; chú thích p xấp xỉ |
| 6 | Thấp | Sharpe không trừ lãi suất; `selected_by_train` không mang thông tin (không fit) | Gắn nhãn/ẩn trên UI |
| 7 | Thông tin | Tín hiệu A_raw tập trung 2018-2021 (t 3,5), yếu 2021-2024, âm 2024-2026 (không có ý nghĩa) | Nên nêu "bất ổn theo thời gian" trong phần kết luận UI |

## 10. Kiểm thử
- `tests/si-strength-backtest.test.py`: 39 test, OK (3,4s) tại thời điểm soát xét.
- Tái tính độc lập: forward 4 horizon, IC x 4 ứng viên x 3 horizon (toàn mẫu và test), HAC statsmodels, quintile spread, danh mục Q5/Q1 gross/net, rebalance 4W/13W, trễ 1 tuần, rolling 52W tại 4 mốc, bootstrap, họ 80 kiểm định (max-t, Li-Ji), thí nghiệm nhiễu tương lai (115.215 ô, sai lệch 0).
- Chưa kiểm: `build_sector_index_variants.py` (A3), giao diện, kiểm tra trực quan trình duyệt.
