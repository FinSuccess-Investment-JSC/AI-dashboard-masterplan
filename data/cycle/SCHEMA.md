# Hợp đồng dữ liệu `window.SECTOR_CYCLE[key]` (schema `sector-cycle/1`)

Người viết: E1 (engine). Người dùng: U1 (UI), E2 (nghiên cứu/backtest), agent ngành. Chỉ được THÊM khóa, không đổi tên/xóa.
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
| `config` | object | `lag, confirm, band_g, band_d, fin_cov, b_window_q, horizon_m, cash_rate, price_start, transform` (như Điện, thêm `transform`) |
| `phases` | `{recovery,expansion,slowdown,contraction,unclear: tên VN}` | nhãn pha. Mode momentum thêm `momentum_labels:{accel:"Tăng tốc",stable:"Ổn định",decel:"Chậm lại"}` ở `meta` |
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
  - `phase` ∈ `recovery|expansion|slowdown|contraction|unclear` (mode cycle) hoặc `null` (momentum/no_phase); `regime` ∈ `up|down|null` (đã xác nhận `confirm` kỳ); `signal` true tại kỳ xác nhận chuyển chế độ.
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
- Lag riêng từng chỉ báo, chọn trong `lag_range` (tháng chỉ báo DẪN trước quý mục tiêu; 0 = cùng quý). Chọn lag làm tăng bội kiểm định -> `p` đã nhân số lag; `p_adj` = Holm trên mọi cặp (chỉ báo x mục tiêu).
- `corr` Pearson trên chuỗi quý (YoY hai phía); `ci95` = bootstrap khối (khối 4 quý, 1000 lần, seed cố định); `hac_se` = Newey-West (lag 2) cho hệ số hồi quy chuẩn hóa; `p` tính từ t-HAC.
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
- Ba rổ: `ew` = equal-weight price return; `ff` = free-float (null khi không có dữ liệu free-float lịch sử của MỌI mã); `liq` = liquidity-adjusted (vốn hóa, GTGD khớp lệnh trung vị 60 phiên >= 1 tỷ, >=95% ngày giao dịch, >= 120 phiên niêm yết, trần 30%/mã, tái cân bằng quý; chỉ nhận quan sát khi rổ có >= 3 mã đạt chuẩn). Ngưỡng cấu hình qua `config.research` của `data/cycle/<key>.json` (xem `sector_cycle_research.DEFAULTS`) và ghi trong `assumptions.params`.
- Trạng thái chỉ dùng từ ngày `known` (vào lệnh ở phiên đầu tiên SAU `known`); cửa sổ tương lai chưa kết thúc tới asof thì không có quan sát. `excess` = lợi suất rổ - VN-Index (price) cùng cửa sổ.
- `n_episodes` = số lượt trạng thái liên tiếp (nhiễu <= 2 tháng được gộp); `n_nonoverlap` = số cửa sổ không chồng lấn. Quan sát hàng tháng chồng lấn khi horizon > 1: `hac` Newey-West lag = horizon-1, `ci_excess` bootstrap khối (800 lần, 95%, seed cố định), `p_adj` = Holm trên mọi (trạng thái x horizon) của cùng rổ/chiều.
- `verdict`: `insufficient` khi < 12 quan sát hoặc < 5 episode -> TẤT CẢ số thống kê là `null` (UI hiện "Chưa đủ bằng chứng", chỉ được hiện n_obs/n_episodes); `supported`/`contrary` khi p_adj < 0.10, CI loại 0, dấu giống nhau ở hai nửa mẫu, >= 3 cửa sổ không chồng lấn; còn lại `weak` (số mô tả có nhưng không được diễn giải như lợi thế).
- `investable` (mỗi ô trạng thái x horizon): `true` rổ liq còn bằng chứng và dương sau chi phí; `false` + `investable_reason` khi lợi thế ở rổ ew/ff mà rổ liq không còn (lợi thế dồn ở mã kém thanh khoản) hoặc bị chi phí xóa; `null` khi không có lợi thế ở ew hoặc chưa kiểm chứng được trên liq. UI: `false` phải hiện "không khả thi đầu tư".
- `walk_forward`: train mở rộng chỉ gồm quan sát cùng trạng thái đã KẾT THÚC trước ngày vào lệnh; test ngoài mẫu; `verdict` tương tự (insufficient -> số null).
- `survivorship`: rổ EW và rổ có lọc thanh khoản của góc nhìn đầu tiên, có/không mã hủy niêm yết (`data/raw/cycle/<key>/market.json` khối `delisted`); không có mã hủy niêm yết đã tải thì `rows:[]` + ghi chú.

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
