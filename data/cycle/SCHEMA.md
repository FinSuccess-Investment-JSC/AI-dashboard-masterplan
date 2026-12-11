# Hợp đồng dữ liệu `window.SECTOR_CYCLE[key]` (schema `sector-cycle/1`)

Người viết: E1 (engine). Người dùng: U1 (UI), E2 (nghiên cứu/backtest), agent ngành. Chỉ được THÊM khóa, không đổi tên/xóa. `schema_rev` = 2 (phương pháp luận v2: vùng chết robust, pha `stable`, độ nhạy kiểm định, độ nhạy không Covid); `schema` giữ `sector-cycle/1` vì chỉ thêm khóa.
Nguồn tham chiếu tên khóa: `data/power-cycle.json` (Điện). Builder: `python scripts/sector_cycle_build.py <key> [--check]`
-> `data/cycle/<key>.json` + `data/cycle/<key>.js` (`window.SECTOR_CYCLE=window.SECTOR_CYCLE||{};window.SECTOR_CYCLE["<key>"]={...};`).

## Quy ước chung
- Kỳ tháng `"YYYY-MM"`, quý `"YYYYQn"`, ngày `"YYYY-MM-DD"`. Tỷ lệ là số thập phân (0.123 = 12,3%); điểm % ghi rõ ở tên khóa (`*_pp`).
- Thiếu = `null`. Không 0 thay thiếu, không nội suy qua kỳ trống, không ghép chuỗi khác định nghĩa.
- `known` = ngày thông tin thực sự được công bố/biết (không look-ahead). Chuỗi dẫn xuất (tổng 3 tháng, tăng trưởng) dùng `known` = max `known` của các kỳ cấu thành. Giao dịch/đo lợi suất tại phiên đầu tiên SAU `known`.
- Ngày có thể `null` (không biết ngày công bố) -> UI không dùng cho lợi suất.
- Số làm tròn khi ghi (4 chữ số thập phân cho tỷ lệ).

## Khóa cấp cao nhất
| Khóa | Kiểu | Ghi chú |
|---|---|---|
| `schema` | `"sector-cycle/1"` | |
| `key`, `page`, `label` | string | vd `steel`, `Thep`, `Thép` |
| `benchmark` | string | `"VNINDEX"` |
| `mode` | `"cycle"\|"momentum"` | `cycle` = 4 pha; `momentum` = không ép pha (ngành tăng trưởng cấu trúc) |
| `built_at` | ISO UTC | |
| `config` | object | `lag, confirm, band_g, band_d, fin_cov, b_window_q, horizon_m, cash_rate, price_start, transform` (như Điện, thêm `transform`), `deadband:{method:'mad'|'fixed', k_g, k_d, min_n, floor_g, floor_d, unit_d, rationale, note_band}`, `regime_flags`. `band_g/band_d` chỉ còn là ngưỡng DỰ PHÒNG khi chưa đủ `min_n` quan sát (và cho dữ liệu cũ) |
| `phases` | `{recovery,expansion,slowdown,contraction,stable,unclear: tên VN}` | nhãn pha (`stable` = Ổn định). UI cũ chưa biết `stable` phải coi như trung tính. `schema_rev` (int) ở cấp cao nhất. Mode momentum thêm `momentum_labels:{accel:"Tăng tốc",stable:"Ổn định",decel:"Chậm lại"}` ở `meta` |
| `vn_index` | `[[date, close],...]` | từ `price_start`; `[]` nếu thiếu giá |
| `views` | `{vk: View}` | xem dưới |
| `view_order` | `[vk,...]` | thứ tự bộ lọc phân ngành; phần tử đầu = `all` (toàn ngành) |
| `indicators` | `[Indicator]` | 4-8 chỉ báo |
| `drivers` | `[Driver]` | chuỗi kinh tế |
| `validation` | `{method, targets, items:[ValidationItem]}` | |
| `data_quality` | `{indicators:{id:{status,first,last,n,gaps,outliers}}, ops:{...}, notes:[]}` | |
| `weekly_prices` | `{ticker:[[date,close],...]}` | giá điều chỉnh, 1 điểm/tuần |
| `ticker_group` | `{ticker: group}` | |
| `dividends` | `{ticker:[{ex,dps,note}]}` | |
| `asof` | `{op:{vk:"YYYY-MM"}, fin:"YYYYQn", price:date, indicators:{id:period}}` | kỳ mới nhất thực sự có |
| `meta` | `{sources:{}, conventions:[str], mode_reason:str, notes:[str]}` | `mode_reason` bắt buộc |

## View (`views[vk]`)
`{no_phase:bool, no_phase_reason:str|null, label, color:"#hex"|null, tickers:[], fin_tickers:[], fin_excluded:[{ticker,parent}], op, fin:[FinRow], basket:[[date,idx]], rebalance:[{date,tickers}], events:[Event]}`
- `fin_exclude` (tùy chọn, ở CONFIG view): `{ticker: lý do}` giữ mã trong danh sách/backtest giá nhưng bỏ khỏi tổng hợp BCTC; kết quả ở `fin_excluded[{ticker,parent,reason}]` (`parent` có thể `null`).
- `no_phase=true`: view không có pha/sự kiện (thiếu dữ liệu/ít mã); UI hiện `no_phase_reason`, vẫn vẽ chỉ báo vận hành.
- `op` (chuỗi vận hành điều khiển pha): `{id,label,unit,scope,source,freq:"Tháng",note,phase_note?,rows:[OpRow]}`
- `OpRow`: `{p, v, sum3, g3, g1, d, phase, regime, signal, known, flag}`
  - `v` mức tháng (đơn vị `unit`); `sum3` tổng đúng 3 tháng; `g3` = sum3/sum3(-12 tháng) - 1; `g1` = v/v(-12) - 1; `d` = g3 - g3(trước `lag` kỳ).
  - `phase` ∈ `recovery|expansion|slowdown|contraction|stable|unclear` (mode cycle) hoặc `null` (momentum/no_phase); `regime` ∈ `up|down|null` (đã xác nhận `confirm` kỳ); `signal` true tại kỳ xác nhận chuyển chế độ.
  - Vùng chết (SPEC v2 mục 13): `deadband:{g, d, method}` là ngưỡng đã dùng cho kỳ đó. `d` (điểm %, 0,01 = 1 điểm %): `|d| <= deadband.d` -> `phase = stable` (Ổn định) dù g cao hay thấp; còn lại 4 pha theo dấu g và dấu d. `unclear` = thiếu g hoặc d. `deadband.g` chỉ để tham chiếu (|g| nhỏ: ranh giới Mở rộng/Phục hồi, Giảm tốc/Suy giảm mơ hồ; chế độ up/down chỉ phụ thuộc dấu d). `method`: `mad_expanding` (k x MAD của g, d, fit CHỈ trên quá khứ đến kỳ đó), `config_fallback` (chưa đủ `min_n` quan sát: dùng `band_g/band_d` của config), `fixed` (ngưỡng kinh tế khai trong `phase.deadband`). Kỳ `stable`/`unclear` có `regime` = null và cắt chuỗi xác nhận (không xóa chế độ đã xác nhận). Mode momentum dùng cùng vùng chết cho `d` (accel khi d > ngưỡng, decel khi d < -ngưỡng, còn lại `stable`).
  - `known` của kỳ xác nhận: `Event.signal_known` = ngày thông tin của kỳ thứ `confirm`; không làm trơn hai phía; `g`, `d` là liên tục (không rời rạc hóa) để mô hình dùng.
  - Cờ regime: `flag` (chuỗi), `stress:true` khi tháng nằm trong `regime_flags[].stress` (Covid), `excl_bt:true` chỉ khi `exclude_from_backtest = true` (mặc định false: stress nằm trong kết quả CHÍNH).
  - Mode momentum thêm `momentum` ∈ `accel|stable|decel|null` và `momentum_label` (VN); `phase`/`regime` = null.
- `FinRow` (quý, như Điện): `q, n, n_total, sample[], known, known_note, known_basis("report_date"|"deadline"|null), revenue, gross, npat, gm, rev_yoy, gross_yoy, npat_yoy, npat_chg, npat_base, gm_prev, sign_flip, contrib{}, top, top_share, npat_yoy_ex_top, metric, metric_kind("npat"|"gross"), d, phase, regime, covered`. Đơn vị tỷ đồng.
- `Event` (chuyển chế độ; rỗng ở momentum/no_phase): `type("upturn"|"downturn"), from, first_period, signal_period, signal_known, phase_at_signal, g_at_signal, d_at_signal, A:{date,pre3,post1,post3,post6}, B:{status,q,date?,metric?,metric_kind?,coverage?,lag_days?,pending?,pre3?,post*?}, early_vs_wait|hold_vs_reduce, fin_known_at_A`. A = tín hiệu vận hành; B = xác nhận lợi nhuận. `post*`/`pre3` = `null` khi thiếu giá.

## Indicator (`indicators[]`)
`{id, label, unit, freq:"M|Q|D", source, source_url, role:"leading|coincident|lagging", direction:+1|-1, transform:"level|yoy|yoy3m|mom|index|diff3m", season:bool, views:[vk], status:"actual|partial|proxy", known_lag_days:int, formula?:str, note, lag_range:[min,max]|null, rows:[{p,v,known,flag?}]}`
- `rows` là chuỗi GỐC theo tháng (đã gom từ ngày nếu nguồn ngày), `v` đơn vị `unit`. `transform` mô tả cách UI/validation biến đổi trước khi dùng: `yoy3m` = tổng 3 tháng so cùng kỳ; `diff3m` = chênh trung bình 3 tháng so cùng kỳ (cho spread có thể âm).
- `direction`: +1 = chỉ báo tăng thì lợi nhuận kỳ vọng tăng; -1 ngược lại.
- `status`: `actual` = số thật đủ độ phủ; `partial` = ngắn/lỗ hổng; `proxy` = gián tiếp/tổng hợp. Chỉ báo tổng hợp bắt buộc có `formula`.
- Thêm: `target_directions:{target:+1|-1}|null` (hướng kỳ vọng riêng từng mục tiêu, ghi đè `direction`; vd chi phí đầu vào: doanh thu +1, biên -1).
- Chuỗi đã tính sẵn cho UI: `rows[i].t` (giá trị sau `transform`), `rows[i].g3` (= `t` khi transform là yoy3m), `rows[i].z` (z-score cuốn chiếu 36 tháng, chỉ dữ liệu đến t), `rows[i].pct` (percentile cuốn chiếu, chỉ dữ liệu đến t).

## Driver (`drivers[]`)
`{id, stage:"economic|volume|price|cost|margin|earnings", label, text, indicators:[indicator id]}` — theo thứ tự chuỗi: động lực -> sản lượng/giá/chi phí -> biên -> lợi nhuận.

## Validation
`validation = {method:{...mô tả}, targets:[..], items:[...]}`; mỗi item:
`{indicator, view, target:"revenue_yoy|npat_yoy|gm_chg", direction, lag_m, corr, n, ci95:[lo,hi]|null, p, p_adj, hac_se, direction_ok:bool|null, verdict:"supported|weak|insufficient", note}`
- Lag HAC và khối bootstrap theo quy tắc theo n, KHÔNG cố định: lag HAC = `floor(n^(1/3))` giới hạn [1, 4] (`item.hac_lag`); khối = `max(2, ceil(n^(1/3)))` (`item.block`). Độ nhạy x0,5 và x2 lưu ở `item.sens = {hac_lag:{main,half,double}, block:{...}, ci95:{half,double}, p:{half,double}}`, `item.sens_robust` (chỉ có khi `supported`), `validation.method.sensitivity` (quy tắc + `summary`). `n < 24` quý: `item.small_sample = true` + ghi chú "mẫu nhỏ, không diễn giải như mẫu lớn". Holm vẫn là hiệu chỉnh chính duy nhất.
- Lag riêng từng chỉ báo, chọn trong `lag_range` (tháng chỉ báo DẪN trước quý mục tiêu; 0 = cùng quý). Chọn lag làm tăng bội kiểm định -> `p` đã nhân số lag; `p_adj` = Holm trên mọi cặp (chỉ báo x mục tiêu).
- `corr` Pearson trên chuỗi quý (YoY hai phía); `ci95` = bootstrap khối (khối theo quy tắc trên, 1000 lần, seed cố định); `hac_se` = Newey-West (lag theo quy tắc trên) cho hệ số hồi quy chuẩn hóa; `p` tính từ t-HAC.
- `supported` khi `n >= min_n`, `p_adj < 0.05`, CI không chứa 0 và dấu đúng `direction`; `weak` khi đủ n nhưng không đạt; `insufficient` khi `n < min_n` (mặc định 16 quý) hoặc chuỗi thiếu — khi đó `corr/ci95/p` vẫn có thể có nhưng UI phải hiện "Chưa đủ bằng chứng", không tô đẹp.

## Thêm ngành mới (≤ 1 trang)
1. Tạo `scripts/cycle_configs/<key>.py` (xem `steel.py`), khai báo `CONFIG` + adapter. Không sửa builder.
2. Adapter = hàm không đối số trả `list[{"p":"YYYY-MM","v":float|None,"known":"YYYY-MM-DD"|None}]` (tháng). Dùng `scripts/cycle_adapters.py` (`A`):
```python
import cycle_adapters as A
def op_steel_rolled():                       # sản lượng NSO
    recs = A.records('data/steel-public-data.json', 'blocks.macro.series.steel_rolled.records')
    return A.monthly_from_records(recs, agg='first', known_rule=A.known_day(6))   # known = ngày 6 tháng sau
def ind_spread():                            # chỉ báo tổng hợp có công thức
    rebar = A.monthly_from_daily(daily('rebar_spot'), agg='mean')
    ore = A.monthly_from_daily(daily('ore_spot'), agg='mean'); coal = A.monthly_from_daily(daily('coal_spot'), agg='mean')
    return A.combine({'r': rebar, 'o': ore, 'c': coal}, lambda r, o, c: r - 1.6 * o - 0.5 * c)  # known = max known các vế
```
3. `CONFIG` tối thiểu: `key, page, label, benchmark, mode, mode_reason, phase{transform,lag,confirm,band_g,band_d}, ops{id:{label,unit,source,adapter,agg}}, views{vk:{label,color,groups|tickers,op,no_phase,reason}}, view_order, indicators[{id,...,adapter}], drivers[], fin{path}, market (tùy chọn), validation{targets,min_n,lag_range}`.
4. Dữ liệu tài chính: `data/<key>-financials.json` cùng định dạng `data/power-financials.json` (`companies[{ticker,group}]`, `consolidation`, `periods`, `data[ticker][item][i]`). Giá/VN-Index/ngày nạp BCTC: `python scripts/fetch_cycle_market.py <key>` -> `data/raw/cycle/<key>/market.json`; khai `'market': {'path': ...}` trong CONFIG (có thì builder dựng rổ + A/B; không có thì `basket=[]`, `post*=null`, ghi `data_quality.notes`).
5. Chạy `python scripts/sector_cycle_build.py <key>`; `--check` chỉ kiểm tra không ghi. Lỗi/rỗng -> giữ file cũ (không ghi đè bằng dữ liệu trống). Kết quả idempotent (trừ `built_at`).
6. Chọn `mode`: `momentum` nếu ngành tăng trưởng cấu trúc, đảo chiều rõ không có; ghi `mode_reason`. Phân ngành (view) chỉ khi đủ mã (>=2 mã có BCTC) và đủ chuỗi vận hành riêng; nếu không đặt `no_phase:true` + `reason` hoặc bỏ view.
7. Tests ngành: `tests/test_cycle_<key>.py`; so một số điểm với nguồn gốc.

## Research (`data/cycle/<key>-research.json/.js`, E2)
`window.SECTOR_CYCLE_RESEARCH[key]` = cấu trúc `POWER_CYCLE_RESEARCH` (daily_dates, daily_vnindex, tickers_daily, views[vk]{chart{ew_price,ew_total,cap_*,liq_*,liqw_*,ff_* (chỉ khi có free-float), vnindex}, rebalance_summary, compare, event_study, strategies, beta, capacity, decomp_3m, contrib, daily}, assumptions, cost_note, data_quality, survivorship; `valuation` = null) CỘNG `schema:"sector-cycle-research/1"`, `key`, `phase_backtest`. Dựng bằng `python scripts/fetch_cycle_market.py <key>` (-> `data/raw/cycle/<key>/market.json`: prices, liquidity, events, listing, report_dates, implied_shares, index, delisted) rồi `python scripts/sector_cycle_research.py <key>`. Thiếu = `null`, không 0.

### `phase_backtest`
```
{params, horizons_m:[1,3,6,12], asof, verdict_values:[supported|weak|contrary|insufficient], investable_values, notes[],
 views:{vk:{label, n_tickers, missing_tickers, free_float:'available'|null, no_phase,
   dims:{ phase|regime :{                       // regime chỉ có khi chuỗi vận hành có op.rows[].regime
     states:{<state>:{n_months, n_episodes_total,
        by_horizon:{"1"|"3"|"6"|"12":{ew:Cell, ff:Cell|null, liq:Cell, verdict, verdict_liq, investable:true|false|null, investable_reason}}}},
     baseline:{h:{ew|liq|ff:Cell}},             // mọi trạng thái gộp (nền so sánh)
     walk_forward:{h:{ew|liq|ff:{n_test,n_long,n_long_episodes,mean_excess_long,mean_excess_not_long,win_rel_long,strategy_mean_excess,by_state,first_test,last_test,verdict,reason}}},
     episodes:[{state,start_known,end_known,n_months}], timeline:[[known,period,state]],
     current:{state,known,period,since_known}, split_month}}}}}
Cell = {n_obs, n_episodes, n_nonoverlap, horizon_m, mean_ret, median_ret, mean_excess, median_excess, win_abs, win_rel, mdd_mean, mdd_worst,
        vol_mean, return_risk, ep_mean_excess, ep_win_rel, ci_excess:[lo,hi], hac:{mean,se,t,p,lag}, p, p_adj, halves:{first,second,same_sign},
        cost_roundtrip, net_mean_excess, verdict, reason}
```
- Ba rổ: `ew` = equal-weight price return; `ff` = free-float point-in-time (null khi không có chuỗi tỷ lệ free-float LỊCH SỬ có ngày biết, từ `cap_start`, của MỌI mã; một ảnh chụp hiện tại kéo ngược KHÔNG được gọi là free-float PIT, xem `data_quality.free_float_snapshot_only_tickers`); `liq` = liquidity-adjusted (vốn hóa, GTGD khớp lệnh trung vị 60 phiên >= 1 tỷ, >=95% ngày giao dịch, >= 120 phiên niêm yết, trần 30%/mã, tái cân bằng quý; trần 30%/mã cần >= 4 mã đạt chuẩn (`config.research.min_names`, mặc định 4) để phân bổ đủ 100%: rổ ít mã hơn KHÔNG nhận quan sát backtest, `liq_not_representative` = true, phần còn lại là tiền mặt 0% chỉ để mô tả). Ngưỡng cấu hình qua `config.research` của `data/cycle/<key>.json` (xem `sector_cycle_research.DEFAULTS`) và ghi trong `assumptions.params`.
- Trạng thái chỉ dùng từ ngày `known` (vào lệnh ở phiên đầu tiên SAU `known`); cửa sổ tương lai chưa kết thúc tới asof thì không có quan sát. `excess` = lợi suất rổ - VN-Index (price) cùng cửa sổ.
- `n_episodes` = số đợt trạng thái liên tiếp (nhiễu <= 2 tháng được gộp; chỉ là số đợt, không hàm ý các đợt không phụ thuộc nhau về thống kê); `n_nonoverlap` = số cửa sổ không chồng lấn. Quan sát hàng tháng chồng lấn khi horizon > 1: `hac` Newey-West lag = horizon-1, `ci_excess` bootstrap khối (800 lần, 95%, seed cố định), `p_adj` = Holm trên mọi (trạng thái x horizon) của cùng rổ/chiều.
- `verdict`: `insufficient` khi < 12 quan sát hoặc < 5 episode -> TẤT CẢ số thống kê là `null` (UI hiện "Chưa đủ bằng chứng", chỉ được hiện n_obs/n_episodes); `supported`/`contrary` khi p_adj < 0.10, CI loại 0, dấu giống nhau ở hai nửa mẫu, >= 3 cửa sổ không chồng lấn; còn lại `weak` (số mô tả có nhưng không được diễn giải như lợi thế).
- `investable` (mỗi ô trạng thái x horizon): `true` rổ liq còn bằng chứng và dương sau chi phí; `false` + `investable_reason` khi lợi thế ở rổ ew/ff mà rổ liq không còn (lợi thế dồn ở mã kém thanh khoản) hoặc bị chi phí xóa; `null` khi không có lợi thế ở ew hoặc chưa kiểm chứng được trên liq. UI: `false` phải hiện "không khả thi đầu tư".
- `walk_forward`: train mở rộng chỉ gồm quan sát cùng trạng thái đã KẾT THÚC trước ngày vào lệnh; test ngoài mẫu; `verdict` tương tự (insufficient -> số null).
- `survivorship`: rổ EW và rổ có lọc thanh khoản của góc nhìn đầu tiên, có/không mã hủy niêm yết (`data/raw/cycle/<key>/market.json` khối `delisted`); không có mã hủy niêm yết đã tải thì `rows:[]` + ghi chú.

### `sensitivity.no_covid` (độ nhạy giai đoạn stress)
Giai đoạn stress (Covid, ngành khai `regime_flags[].stress`) NẰM TRONG kết quả chính (`exclude_from_backtest` mặc định false). Research thêm khóa cấp cao nhất `sensitivity`:
```
sensitivity: {no_covid: null | {definition, horizons_m:[6,3], primary_horizon_m:6,
   views:{vk:{label, basket:'ew_price', excluded_months:['YYYY-MM',...], n_excluded_months, dims:{phase|regime: <cùng cấu trúc phase_backtest.views[vk].dims, chỉ rổ ew, h '6' và '3'>}}}}, note}
```
Tính lại `phase_backtest` chỉ trên chỉ số chính (rổ tỷ trọng đều, price return) khi che trạng thái các tháng có cờ stress (`op.rows[].stress` hoặc `excl_bt`) và ngắt đợt trạng thái hai bên. Chỉ là độ nhạy, không thay kết quả chính. Ngành không có cờ stress: `no_covid = null` + `note`.

## Gắn vào trang (UI chung, U1)
Bản gốc: `assets/sector-cycle-core.js`, `assets/sector-cycle.js`, `assets/sector-cycle.css` (test: `node tests/sector-cycle.test.cjs`). prepare_release băm theo file trong `<Trang>/app/`: CHÉP 3 file vào `<Trang>/app/` (`cp assets/sector-cycle*.{js,css} <Trang>/app/`), sửa bản gốc rồi chép lại.
Trong `<Trang>/index.html` thêm (sau các script chung và dữ liệu của trang; KHÔNG sửa research-layout.js, tab tự gắn):
```html
<link rel="stylesheet" href="app/sector-cycle.css?v=...">   <!-- cuối cụm CSS, sau fin-success-theme.css -->
<script src="../data/cycle/<key>.js?v=..." defer></script>
<script src="../data/cycle/<key>-research.js?v=..." defer></script>   <!-- tùy chọn: thiếu thì mục 05 báo chưa có nghiên cứu -->
<script src="app/sector-cycle-core.js?v=..." defer></script>
<script>window.SECTOR_CYCLE_KEY='<key>';window.SECTOR_CYCLE_TAB='mt15'</script>  <!-- Thép: dùng 'mtcy' vì #mt15 là alias cũ Thép Trung Quốc -->
<script src="app/sector-cycle.js?v=..." defer></script>
```
Tab "Chu kỳ ngành" tự thêm sau "Tài chính ngành" (mt14) hoặc cuối thanh tab, tự tạo `#pane-<tab>`, đánh lại số thứ tự nếu thanh tab có "n. tên". Hoạt động với research-layout.js, steel-frame, tab dựng sẵn (Cao-su, Viễn thông). Vien-thong: `telecom-dashboard.js` addIndex tra TABS theo `.majorpane`, cần thêm `['mt15','Chu kỳ ngành']` vào TABS để chỉ mục Tìm nhanh không báo lỗi. UI đọc: `indicators[].rows[].known`, `validation.items`, `views[vk].op.rows[].momentum*`, `research.phase_backtest.views[vk].dims.{phase|regime}`.

## Liên kết chart gốc (`source_chart`, `transform_note`; tùy chọn, tương thích ngược)
Thêm vào `indicators[]` (và tùy chọn `drivers[]`) để chỉ báo chu kỳ trỏ tới chart gốc trong Bức tranh ngành và ngược lại. Không đổi `schema`/`schema_rev`. Thiếu trường: UI không hiện liên kết, không lỗi.
```
source_chart: {el?, block?, tab?, sub?, label?, page?, dynamic?}  hoặc MẢNG các đối tượng như vậy (chart thay thế: dùng cái đầu tiên tồn tại trong DOM)
transform_note: "1 câu: chart gốc là gì, chu kỳ dùng phép biến đổi nào"   // nối vào tooltip (i) của thẻ chỉ báo
```
- `el`: id phần tử host chart trong `<Trang>/index.html` (hoặc id do JS ngành dựng động). `block`: `data-block-id` của `.card` chứa chart (ổn định hơn id khi chart dựng động). Cần ít nhất một trong hai.
- `tab`, `sub`: GỢI Ý; runtime lấy tab thật từ DOM (`el.closest('.majorpane')`, vì mt3 gộp vào mt2 lúc chạy, một số chart nằm ở tab khác HTML tĩnh). `label`: chữ trên tooltip (mặc định `.chart-title`). `page`: chỉ khi một key phục vụ nhiều trang (seafood: `Tom`, `Ca-tra`), so với đoạn thư mục trong URL.
- `dynamic: true` (kèm `tab`): chart do JS dựng khi mở tab đích lần đầu (chưa có trong DOM lúc tải trang): liên kết vẫn hiện, bấm thì mở tab rồi chờ chart xuất hiện (tối đa ~6 s). Chart nằm trong vùng ẩn vĩnh viễn (vd. `details.of-rest` display:none) không phải đích hợp lệ: dùng chart đang hiển thị.
- Chart không có trong DOM (và không `dynamic`) thì liên kết ẩn; chỉ báo không có chart gốc (spread tổng hợp, iip...) để trống.
- Builder (`scripts/sector_cycle_build.py`, `build_indicator`) chép hai khóa từ `scripts/cycle_configs/<key>.py`; ngành chưa gán không đổi JSON. Ghép nhanh không chạy lại builder (không cần mạng/market.json): `python -X utf8 scripts/cycle_link_merge.py <key> [--check]`.
- Điện (`Dien/app/power-cycle.js`) không có `indicators[]` trong JSON: bảng `SRC_CHART` trong JS.
- Deep link: thuận `?chart=<el|block>&from=cy#<tab thật>`; nghịch `?cy=<view>&ind=<id>#<tab chu kỳ>`. Mã: `assets/cycle-link.js` (nạp động từ `sector-cycle.js`/`power-cycle.js`; chép sang `<Trang>/app/` bằng `scripts/sync_cycle_link.py`). Kiểm: `tests/test_cycle_links.py`, `tests/cycle-link.test.cjs`.

## Khóa bổ sung vòng 3 (12/2026, chỉ thêm, không đổi `schema`/`schema_rev`)
- `views[].events[].A|B.post{1,3,6}`: thêm `ret_net`, `excess_net_pp` (mua đầu kỳ, bán cuối kỳ, trừ phí). `ret`, `excess_pp` là bản GỘP phí (không trừ), giữ nguyên.
- `events[].early_vs_wait`: thêm `early_net`, `wait_net`, `diff_pp_net`, `cost`. Phía chờ chỉ chịu phí khi thực sự vào lệnh (`wait_entry` khác null). `events[].hold_vs_reduce`: thêm `hold_net`, `reduce_net` (= -phí bán), `diff_pp_net`.
- Chi phí sự kiện `EVENT_COST` trong builder: phí 0,15%/chiều + nửa spread 0,2% (mua); + thuế bán 0,1% (bán). Giả định, chưa đo bằng sổ lệnh; khớp `cycle_research.default_trade_cost`.
- `validation.items[].p`: t-stat Newey-West nhân n/(n-2) (HC1), t với bậc tự do hiệu dụng `hac_df = max(2, floor(n/(lag+1)) - 2)`; bản cũ dùng t(n-2) bác bỏ H0 sai quá nhiều (mô phỏng iid 11-16%, nay 4-6%).
- Tùy chọn `config validation` (mặc định tắt, bật theo ngành): `npat_min_base` (tỷ đồng, bỏ quý nền LNST quá nhỏ khỏi mục tiêu npat_yoy), `by_ticker` (item.by_ticker = corr mô tả từng mã), `diff_check` (item.diff = corr sai phân quý-quý; `diff_robust`).
- `views[].op.rows[].stable_level` ('up'|'down'): pha Ổn định nhưng g3 vẫn vượt vùng chết g (tăng/giảm kéo dài). `ops.*.resolution` {step, note, step_pct_of_last, band_g}: nguồn làm tròn thô.
- `data_quality.indicators.*.outliers`: cờ "lặp đúng số tháng trước" không gắn khi chuỗi làm tròn thô (trung vị |thay đổi tháng| <= 3 bước làm tròn).
- Rổ dựng từ adClose (lợi suất gần tổng) KHÔNG phải price return thuần; VN-Index là chỉ số giá: so rổ với VN-Index lệch có lợi cho rổ phần cổ tức tiền.
