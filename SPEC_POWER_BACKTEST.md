# SPEC — Điện · Chu kỳ ngành · Mục 06 "Kiểm chứng đầu tư qua các chu kỳ lịch sử (Historical Backtest)"

Tài liệu hợp đồng giữa engine Python (2 file dữ liệu) và giao diện (`Dien/app/power-backtest.js`). Mọi agent đọc file này trước. Không đổi tên khóa mà không báo.

## 0. Nguyên tắc
- 100% nội dung chính là chart time series; không KPI card, không bảng thống kê, không timeline nút, không câu chuyện A→B, không commentary dưới chart. Chi tiết sự kiện nằm trong tooltip/annotation. Nút "Phương pháp" nhỏ (popover) chứa giả định.
- Point-in-time: tín hiệu A (sản lượng) dùng `signal_known`; B (xác nhận lợi nhuận) dùng ngày công bố BCTC thực tế đã có trong `events[].B.date`; giao dịch tại phiên khả thi kế tiếp (`entry`). Không dùng dữ liệu sau ngày đó. Tiền mặt lãi 0%, không đòn bẩy, không short.
- Không bịa/nội suy: thiếu dữ liệu → `null` + khóa `unavailable` kèm lý do; UI hiện "Data Unavailable". Sự kiện chưa đủ holding period = incomplete, không điền 0, không vào win rate.
- Tái sử dụng dữ liệu có sẵn: `data/power-cycle.js` (`window.POWER_CYCLE`: views.*.events, phases, weekly_prices, vn_index, ticker_group, dividends) và `data/power-cycle-research.js` (`window.POWER_CYCLE_RESEARCH`: views.*.daily {p,t,v,l,lt}, chart, strategies, event_study, capacity, assumptions, cost_note, tickers_daily). Không xóa/sửa các file này. Engine chu kỳ cũ: `scripts/run_power_cycle_research.py`, `scripts/cycle_research.py` (đọc, tái dùng hàm; kiểm tra lỗi trước khi dùng lại và ghi lỗi tìm thấy vào `notes`).
- Tần suất chart: **tuần** (thứ Sáu hoặc phiên cuối tuần). Dữ liệu cơ bản (sản lượng tháng, BCTC quý) giữ tần suất gốc, không nội suy theo tuần.
- Benchmark: VN-Index price return (nhãn đúng `price`), nếu chỉ có price thì KHÔNG gọi là total return. NAV rổ dùng total return (đã gồm cổ tức) khi có `t`; nêu rõ `basis` mỗi series. Relative = (1+rổ)/(1+bench) − 1 nếu so cùng cơ sở; ghi `rel_def`.
- Views: `all, hydro, coal, gas, re` như `POWER_CYCLE.view_order`. View thiếu dữ liệu → `unavailable`.

## 1. File A — `data/power-backtest-nav.json` + `.js` (`window.POWER_BT_NAV`), script `scripts/power_backtest_nav.py`
```
{schema:'power-bt-nav/1', asof, freq:'weekly', dates:[ISO...],            // trục chung
 bench:{vnindex:{label,basis:'price',nav:[...100...]}},
 params:{cost:{...}, adv_levels_bn:[1,3,5], adv_window:60, max_adv_pct:null|number, rebalance:'monthly', weights:'liq-weighted (như rổ hiện có)'},
 views:{<key>:{label,
   phases:[{start,end,phase}],                                // vùng nền phục hồi/suy giảm (từ POWER_CYCLE phases/events)
   markers:[{date,kind:'A_up'|'A_down'|'B_up'|'B_down'|'buy'|'sell',event_id,entry}],
   strategies:{early:{label,basis,nav,nav_gross,pos},         // nav chuẩn hóa 100 tại dates[0]; pos 0/1 theo tuần
               confirm:{...}, buyhold:{...}, sector_bh:{...}},  // sector_bh = Buy&Hold rổ ngành (view all); buyhold = rổ của view
   rolling:{'3':{early,confirm,buyhold},'6':{...},'12':{...},'24':{...}},   // excess = (1+R_chiến lược)/(1+R_bench) − 1 trên cửa sổ thực, null đến khi đủ cửa sổ
   drawdown:{early,confirm,buyhold,vnindex,episodes:[{series,peak,trough,recovered|null,depth,weeks_peak_to_trough,weeks_to_recover|null}]},
   liquidity:{variants:{none:{nav},adv1:{nav},adv3:{nav},adv5:{nav},adv1_net:{nav},adv3_net:{nav}}, universe_n:{adv1:[n theo tuần]...}, note}, // chiến lược early; thanh khoản trung vị 60 phiên TRƯỚC ngày chọn mã; cost gồm phí+thuế+slippage; không áp ngược thanh khoản hiện tại
   unavailable:{<key>:<lý do>}}},
 notes:[...]}
```
Mọi mảng `nav/…` cùng độ dài `dates`.

## 2. File B — `data/power-backtest-evt.json` + `.js` (`window.POWER_BT_EVT`), script `scripts/power_backtest_evt.py`
```
{schema:'power-bt-evt/1', asof, rel_weeks:[-13,-12,...,0,...,52],
 views:{<key>:{label,
   events:[{id,type:'upturn'|'downturn',A:'YYYY-MM-DD',entry_A,B:null|'YYYY-MM-DD',entry_B:null|'..',complete_weeks:n}],   // đủ để tooltip
   event_study:{                                    // lợi suất tích lũy tương đối quanh T0, chuẩn hóa 0 tại T0 (phần < T0 chỉ để quan sát, không phải lợi suất thực hiện được)
     abs:{up:{A:{n,median:[],p25:[],p75:[],paths:[{id,path:[]}]},B:{...}},down:{A:{...},B:{...}}},
     excess:{...}, excess_liq:{...}},               // excess = vs VN-Index; excess_liq = rổ lọc thanh khoản
   early_vs_confirm:{                               // chỉ các sự kiện có đủ A và B (paired_ids); sự kiện không được xác nhận KHÔNG bị loại âm thầm → ghi unconfirmed_ids
     paired_ids:[],unconfirmed_ids:[],
     same_hold:{A:{n,median,p25,p75},B:{n,median,p25,p75}},        // trục tuần kể từ entry của chính mốc đó, 0..52
     same_end:{...}},                                              // cùng mốc kết thúc; B giữ tiền mặt đến entry_B
   winrate:{'1':{dates:[ISO entry...],early:{p:[],k:[],n:[],lo:[],hi:[]},confirm:{...}},'3':...,'6':...,'12':...},  // expanding theo số sự kiện ĐÃ đủ kỳ nắm; Wilson 95%; mẫu tối thiểu (min_n) → null; ghi overlaps
   subsector:{cum_excess:{dates:[],<view_key>:[]...}}   // chỉ ở view 'all': đường cumulative excess (vs VN-Index) từng nhóm nguồn điện cùng dates tuần
 }},
 signal_scope:{note:'tín hiệu hệ thống chung; tín hiệu riêng nhóm chỉ khi có đủ lịch sử+ngày công bố', own_signal_available:{hydro:bool,...}},
 min_n:5, notes:[...]}
```

## 3. Giao diện (`Dien/app/power-backtest.js` + `power-backtest.css`)
- Hook vào `s6History(host)` trong `Dien/app/power-cycle.js` (thay toàn bộ nội dung cũ; tiêu đề mục: **"06 – Kiểm chứng đầu tư qua các chu kỳ lịch sử (Historical Backtest)"**; sửa `SECS` ở dòng ~193). Dữ liệu cũ ở backend GIỮ NGUYÊN, chỉ gỡ UI cũ của mục 06 (timeline nút, story A→B, KPI, bảng, ma trận…). Mục 05 và các mục khác không đổi.
- Filter bar chung ở đầu mục (nhóm nguồn điện · loại tín hiệu · phương pháp · khoảng thời gian 3Y/5Y/10Y/Max · holding 1M/3M/6M/12M · benchmark · thanh khoản All/1/3/5 tỷ). Mỗi filter chỉ tác động chart liên quan. Giữ As-of Date hiện có (`st.asof`): khi chọn ngày quá khứ, cắt mọi series ≤ asof và loại sự kiện chưa biết tại ngày đó; incomplete không vào win rate.
- Tám chart: 01 NAV (3 chiến lược + VN-Index, nền pha, marker mua/bán/xác nhận, toggle legend) · 02 event study (median, P25–P75, 0, vạch T0; chuyển abs/excess/liquidity/individual paths) · 03 early vs confirm (2 chế độ) · 04A cum excess theo nhóm nguồn · 04B event study theo nhóm (lọc up/down) · 05 rolling excess (3/6/12/24M; vùng +xanh −đỏ) · 06 win rate (đường 50%, dải Wilson, ẩn khi n< min_n) · 07 drawdown · 08 thanh khoản & chi phí (+ tùy chọn ADV).
- Mỗi chart: title + subtitle ngắn + legend + filter cần thiết + tooltip đầy đủ (giá trị, kỳ, số mẫu). Không đoạn text dưới chart. Crosshair đồng bộ trục thời gian thực giữa 01/04A/05/07/08; event study dùng trục tuần tương đối.
- Màu: early=teal `#159A9C`, confirm=indigo `#2938A8`, buy&hold=xanh xám `#5B7083`, benchmark=xám `#8A8F98`, phục hồi nền xanh nhạt, suy giảm nền đỏ nhạt; nhất quán mọi chart. Chart.js 4.4.1 đang dùng; dark mode theo theme hiện có. Không animation.
- Thiếu dữ liệu → khối "Data Unavailable" ngắn; không NaN/undefined.
- Responsive 1440 và 390; không tràn ngang. Pane `#mt15`.
