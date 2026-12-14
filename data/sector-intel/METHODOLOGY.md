# Sector Intelligence: phương pháp (phiên bản 1.1.0)

Engine: `scripts/build_sector_intel.py` đọc `data/sector-intel/weekly-stocks.json`, ghi `sector-intel.json` và `sector-intel.js` (`window.SECTOR_INTEL`). Mọi tham số nằm trong `methodology.params` của file xuất. Thiếu dữ liệu = `null`, không bao giờ 0. Test: `python tests/sector-intel.test.py`.

## Nguyên tắc
- Tần suất tuần (thứ Hai-Chủ nhật, theo ngày giao dịch thực). Chỉ dùng thông tin đến tuần t (có test chống look-ahead: cắt dữ liệu sau T thì kết quả tuần <= T không đổi).
- Tuần chưa hoàn thành (`complete=false`) chỉ có `provisional` (market.vnindex/vnindex_ret của tuần đó = null); không vào hạng chính thức, tín hiệu, backtest.
- Giá điều chỉnh (adClose của Widata, đã gồm điều chỉnh cổ tức/chia tách) cho ngành; benchmark VNINDEX là chỉ số giá. Không gọi là price return thuần; chưa có benchmark total return. Ngày thanh khoản dùng GTGD khớp lệnh (`val`), không gồm thỏa thuận.
- Mã thuộc nhiều ngành: chỉ số ngành dùng mọi ngành chứa mã; dòng tiền chỉ tính trên `primary_sector` để không double count.

## Sector index
- Equal-weight: lợi suất tuần = trung bình lợi suất tuần các mã đủ điều kiện ở tuần t-1 (trọng số xác định trước kỳ), cần >= 3 mã, nếu không index = null. Chuỗi chia thành các đoạn liên tục (`series.index_seg`): lợi suất tuần null cắt đoạn, đoạn mới bắt đầu ở 100 tại tuần đầu có lợi suất (không có điểm giả trước đó; UI nên ngắt đường khi seg đổi). Mọi lợi suất k tuần (RelRet, forward return, MA, spread EW-CW) chỉ tính khi cả hai đầu cửa sổ cùng đoạn, tức không có tuần null trong (t-k, t]. Hệ quả: RelRet 52W (và RS Score) chỉ có sau khi chỉ số ngành tồn tại đủ 52 tuần liên tục. `rel_base100` được nối theo đoạn (mỗi đoạn bắt đầu 100).
- Free-float market-cap-weighted (`index_cw`): trọng số = vốn hóa tuần t-1 x tỷ lệ free-float thật (xác định trước kỳ). Tỷ lệ lấy từ `data/sector-intel/free-float.json` (Vietcap IQ, `ffp`/100, snapshot ngày ghi trong file, KHÔNG point-in-time: tỷ lệ hiện tại áp cho cả lịch sử). Mã thiếu tỷ lệ bị loại khỏi CW (không điền ngầm); `series.cw_mcap_coverage` = vốn hóa các mã có tỷ lệ / vốn hóa mọi mã đủ điều kiện. Không có free-float hoặc vốn hóa thì `index_cw` = null (không dùng vốn hóa toàn bộ).
- Điều kiện mã tại t: lịch sử >= 26 tuần, median ADTV 13W >= 200 triệu VND/ngày (số liệu thực cho thấy ngưỡng 1 tỷ loại gần hết bia/dược/ô tô), tỷ lệ phiên có GD 13W >= 80%. Ngành có < 5 mã đủ điều kiện gắn `low_coverage`.

## Relative Strength
RelRet_k = (S_t/S_{t-k}) / (B_t/B_{t-k}) - 1 (dạng TỶ SỐ, không phải hiệu điểm % R_ngành − R_benchmark; khác Excess return của Chu kỳ và Backtest; hiển thị đơn vị %), k in {1,4,13,26,52}. Điểm số (RS/MF/Breadth/Composite/Fundamental) được làm tròn 2 chữ số thập phân ngay khi tính, hạng (đồng hạng = hạng nhỏ nhất) và điều kiện tín hiệu dùng đúng giá trị hiển thị. RS Score = 0.25 P4 + 0.35 P13 + 0.25 P26 + 0.15 P52 (P = percentile cross-section từng tuần, đồng hạng lấy hạng trung bình). Thiếu bất kỳ k nào (kể cả 52W) thì null, không đổi trọng số. Rank (1 = tốt nhất), RankChange 1/4/13W (dương = lên hạng), momentum 4W (percentile của thay đổi RS Score 4W), risk-adjusted relative performance (trung bình/độ lệch chuẩn của excess weekly return 26W, tối thiểu 20 quan sát), persistence top quartile (13W, tối thiểu 60% số tuần có hạng).

## Money Flow (primary sector)
- LiquidityShare4W = GTGD 4W ngành / tổng các ngành (tổng = 100%/tuần); ShareChg4W (điểm %).
- RelativeTradingValue = ADTV 4W / ADTV 13W liền trước (t-16..t-4), điều chỉnh số phiên.
- Turnover = GTGD 4W / vốn hóa free-float (chỉ các mã primary có tỷ lệ; nếu không có free-float.json thì vốn hóa toàn bộ; null nếu thiếu vốn hóa), percentile 52W.
- MF12 GTGD thỏa thuận (`series.negotiated`): ptval các mã primary_sector. Tuần t chỉ có giá trị khi mọi mã primary có GTGD khớp lệnh trong tuần đều có ptval (thiếu = null, không coi là 0). Có `value_weekly`, `value_4w`, `share_4w` (tỷ trọng ngành trong tổng thỏa thuận 4W, tổng 100%) và `pct_of_sector_trading_4w` = thỏa thuận / (khớp lệnh + thỏa thuận). Không vào Money Flow Score. Thỏa thuận mang tính block, dễ bị vài thương vụ chi phối; ptval = 0 trong nguồn được giữ là 0 thật (không phân biệt được với không có dữ liệu).
- Khối ngoại ròng (fnet) báo riêng, không nằm trong score (theo spec).
- Money Flow Score = 0.40 ShareChg4W + 0.25 RelTV + 0.20 TurnoverPct + 0.15 Persistence (percentile cross-section). Nếu thiếu một thành phần ở mọi tuần (vd turnover) thì trọng số được chuẩn hóa lại, ghi ở `params.mf_weights_effective`.

## Breadth
% mã trên MA4/10/20/40W, % outperform 4W/13W so VNINDEX, median lợi suất 13W (và tương đối), A/D line, số mã đạt đỉnh/đáy 52W, đóng góp top-3 (tổng lợi suất dương của 3 mã tốt nhất / tổng lợi suất dương 13W), EW vs CW spread (lợi suất 13W của EW trừ CW free-float; null nếu không có CW). Mẫu số lưu ở `breadth.n_breadth`. Breadth Score = 0.30 %MA10 + 0.20 %MA40 + 0.30 %out13 + 0.20 medianRel13 (percentile).

## Composite Market Strength
0.45 RS + 0.30 MF + 0.25 Breadth, cần đủ 3 điểm; rank và RankChange 1/4/13W. Không gộp fundamental/valuation. `factor_corr`: ma trận Pearson gộp (ngành, tuần).

## Rotation
X = RelRet13W, Y = X(t) - X(t-4). Leading (X>0,Y>0), Improving (X<0,Y>0), Weakening (X>0,Y<0), Lagging (X<0,Y<0) với neutral buffer ±1% mỗi trục (trong vùng đệm giữ dấu trước đó). `rot_raw` là trạng thái thô; `rot_state` là trạng thái đã xác nhận (2 tuần liên tiếp), kèm `state_dur`, `rotation.transitions`, leadership turnover top-5 (so với 4 tuần trước), % ngành Leading+Improving.

## Thị trường
Breadth cấp ngành (outperform 4W/13W, abs>0 13W, trên MA10W/MA40W), tập trung thanh khoản top3/top5/HHI (thang 0-10000), phân hóa relative return (độ lệch chuẩn, IQR).

## Fundamental / Valuation
- Valuation: P/E, P/B từ `weekly-stocks.json`; trung bình điều hòa equal-weight các mã đủ điều kiện có giá trị dương (loại lỗ), kèm coverage; percentile lịch sử 260 tuần chỉ dùng dữ liệu đến t (tối thiểu 104 quan sát).
- Fundamental: từ `company-quarterly.json` (doanh thu, LNST, biên gộp). Không có ngày công bố thực nên quý khả dụng = cuối quý + 60 ngày (giả định bảo thủ, ghi trong limitations). Điểm = trung bình percentile của tăng trưởng doanh thu YoY, LNST YoY (chỉ khi cơ sở dương) và thay đổi biên gộp (không áp cho ngân hàng/chứng khoán/bảo hiểm); cần >= 2 thành phần. Không tính ROIC/op margin.
- FV15 ROE và đòn bẩy (`fundamentals_extra`): từ `data/*-financials.json` (BCTC quý Widata), chỉ mã primary_sector có trong các file này, ngày khả dụng giả định như trên (cuối quý + 60 ngày). `roe_pct` = tổng LNST thuộc cổ đông mẹ 4 quý / vốn chủ bình quân (cuối kỳ và cùng kỳ năm trước, trừ NCI), cộng gộp theo ngành (pooled); `debt_to_equity` = (vay ngắn + dài hạn) / vốn chủ cuối kỳ. Loại mã vốn chủ <= 0, cần >= 2 mã. Ngân hàng/chứng khoán/bảo hiểm và ngành không có BCTC trong nguồn (agri, rubber, fertilizer, chloralkali): `unavailable_by_sector[key]` ghi lý do, mảng = null. Không đưa vào điểm Fundamental.

## Signals (thử nghiệm)
Tín hiệu chỉ sinh từ tuần đầu có >= 8 ngành có điểm tổng hợp (cùng first_week của backtest, `signals` nhất quán với `backtest.event_study`) và khi mặt cắt có >= 8 ngành (>= 15 ngành với các tín hiệu dựa percentile/hạng: Emerging Leader, Liquidity Rotation, Triple Confirmation, Liquidity First, Fundamental Confirmation/Divergence, Valuation Stretch, Leadership Breakdown, Emerging Weakness). Emerging Leader = RS Score > 75 và hạng RS cải thiện >= 3 bậc trong 4W. Valuation Stretch = percentile P/E 5 năm > 90 (chỉ P/E, null thì không sinh tín hiệu; values ghi pct_pe, pct_basis) và RS >= 70. 14 loại: Emerging Leader, Leadership Breakout, Persistent Leader, Liquidity Rotation, Broad-based Strength, Triple Confirmation, Liquidity First, Price-Liquidity Divergence, Narrow Leadership, Fundamental Confirmation, Fundamental Divergence, Valuation Stretch, Leadership Breakdown, Emerging Weakness. Quy tắc định lượng ở `methodology.signal_definitions`. Sự kiện kích hoạt ở tuần đầu điều kiện đúng, cooldown 4 tuần. Mỗi sự kiện lưu forward relative return 1/4/13/26W: `fwd` (từ cuối tuần tín hiệu) và `fwd_exec` (từ cuối tuần kế tiếp, dùng cho event study). Tất cả gắn `exploratory`. Quy tắc và ngưỡng do người xây đặt ra, chưa kiểm định độc lập.
Weekly insights: tối đa 5 mục/tuần, dựa trên thay đổi so với tuần trước (hạng, thị phần thanh khoản, chuyển trạng thái, tín hiệu); chỉ mô tả số liệu, không suy diễn nguyên nhân.

## Backtest
Chỉ dùng tuần hoàn chỉnh. Tín hiệu chốt cuối tuần t, vào lệnh cuối tuần t+1 (thực hiện sớm nhất tuần kế tiếp, không dùng lợi suất tuần t+1 hay giá trong tuần t). Lợi suất = relative return ngành vs VNINDEX qua h in {1,4,13,26}. Quartile spread (top - bottom quartile ngành), IC Spearman, t-stat Newey-West (HAC, lag max(4,h)), block bootstrap CI 95% (khối 4 tuần, seed cố định), chi phí 25 bps + trượt giá 15 bps mỗi chiều (spread ròng trừ 2 chân x khứ hồi cho mỗi chu kỳ giữ h), tách in-sample/out-of-sample (40% cuối là hold-out; trọng số cố định theo spec, không tối ưu), walk-forward IC theo năm (h=4), so sánh RS-only vs composite, event study theo loại tín hiệu. Không đủ dữ liệu thì `{unavailable:true, reason}`.

### Chuỗi tuần (`backtest.weekly_series`)
Mảng song song theo `weeks` (tuần THỰC HIỆN e = t+2: lợi suất h=1 kiếm được từ cuối t+1 đến cuối t+2; `signal_weeks` = t). Hai bộ `by_score.rs_score` / `ms_score`. Quartile q1 = top, q4 = bottom theo điểm tại t; `quartile_cum_excess` (BT01, nhân gộp lợi suất tương đối tuần, xấp xỉ), `spread_weekly` / `spread_cum_gross` / `spread_cum_net` (BT02), `win_rate_roll_26/52` (BT03/04, tỷ lệ tuần spread > 0), `ic_weekly`, `ic_roll_26/52` (BT05), `ic_ir_roll_26` và `spread_ir_roll_26_ann` (BT06), `drawdown_gross/net` (BT07), `turnover_top/bottom` (BT08, tỷ lệ mã mới vào so với tuần trước), `cost_weekly`, `cost_cum_drag` (BT09; chi phí tuần = 2 x 40bps x (turnover top + turnover bottom), tuần đầu không có turnover nên net/chi phí null). Tuần thiếu quan sát = null, rolling cần đủ cửa sổ liên tiếp; không điền 0. Test chống look-ahead (cắt dữ liệu sau T thì chuỗi tại tuần <= T không đổi). Net spread ở đây là chuỗi tuần có chi phí theo turnover thực, khác công thức khứ hồi theo chu kỳ giữ h của `by_score`.

## Hạn chế
- Chỉ ~20 ngành nên IC/spread có sai số lớn; kết quả backtest mang tính tham khảo, quan sát chồng lấn khi h > 1.
- Tập mã theo ngành là rổ hiện tại (survivorship bias); điều chỉnh adClose theo nguồn Widata.
- Free-float là snapshot hiện tại (không point-in-time), vốn hóa lịch sử x tỷ lệ hiện tại; có thể lệch ở các mã đổi cơ cấu sở hữu. Khối ngoại không vào score.
- Ngành thanh khoản thấp (bia, một số ngành khác) có ít mã đủ điều kiện: index null hoặc `low_coverage`.
- ROE/đòn bẩy chỉ có cho ~21 ngành có BCTC; chuỗi tuần backtest h=1 chồng lấn bằng 0 nhưng chi phí tuần cao (turnover ~30%/tuần) nên net spread rất thấp.
- Fundamental dùng ngày công bố giả định; P/E, P/B equal-weight harmonic.
