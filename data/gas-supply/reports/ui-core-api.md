# gas-core.js — API cho sub-tab LNG (agent UI-B)

Nội bộ UI, không hiển thị trên dashboard. File: `Dien/app/gas-core.js` (`window.GasCore`), CSS `Dien/app/gas-supply.css`.

## Gắn sub-tab
- `Dien/app/gas-supply.js` dựng tab `#pane-mtgas` (route thêm ở `Dien/app/research-layout.js`) với 2 sub-tab; khi mở sub-tab LNG lần đầu gọi `window.GasLng.mount(rootDiv)`.
- `Dien/app/gas-lng.js` hiện là stub (chỉ N/A). UI-B thay thân `mount(root)`; chart đăng ký bằng `GasCore.section()` / `GasCore.card()`. Thanh lọc thời gian toàn cục (1Y/3Y/5Y/10Y/All/Tuỳ chọn) nằm ở khung ngoài, tự áp cho mọi card `time !== false`.
- Dữ liệu: `window.GAS_SUPPLY` ← `data/gas-supply.js` ← `python scripts/gas_supply/build_bundle.py` (gộp `data/gas-supply/*.json` cấp 1; `assets.json`/`asset_master.json` → `GAS_SUPPLY.asset_master`; `source_registry.json`, `registry/`, `reports/` không đưa lên UI). **Chạy lại build_bundle sau khi data agent ghi file mới.** Đổi file JS/CSS thì tăng `?v=gasN` trong `Dien/index.html`.

## Dữ liệu
- `GasCore.obs({metric, asset, assetPrefix, freq, status:'actual'|'any'|[…], ds, where, exact})` → quan sát chuẩn hoá `{ds, metric, asset, end, k('YYYY-MM'), freq, v, unit, status(lowercase), scope, fiscal, url, src, doc, pub, rev, raw}`. Mặc định chỉ trạng thái thực hiện (`reported actual`, `official preliminary`, `official estimated actual`, `derived from reported data`); `Vendor estimated`, `Planned *`, `Missing` bị loại trừ trừ khi truyền `status`. Phiên bản mới nhất (publication_date, revision_id) thắng; số chính thức thay số sơ bộ cùng kỳ. Quan sát `value=null` bị bỏ (thiếu ≠ 0). Mốc (`metric_id` bắt đầu `milestone` hoặc dataset tên `*milestones`) giữ với `v=0`, ngày lấy từ `date`/`period_end`; mốc không có ngày bị bỏ.
- Bí danh metric: `GasCore.alias = { tên_chuẩn: [metric_id_thực,…] }`; `GasCore.resolve(tên)` chọn metric đầu tiên có dữ liệu; `obs()` tự mở rộng bí danh trừ khi `exact:true`. Khai báo bí danh LNG trong `gas-lng.js` (ví dụ `GasCore.alias.lng_imports = ['lng_imported_...']`).
- `GasCore.assets()` (map theo asset_id), `assetName(id)`, `groupBy`, `freqs(list)`, `oneUnit(list)` (một đơn vị, không trộn), `toMap`, `align(map, keys)`, `axis(keys, freq)` (trục liên tục theo tần suất để khoảng trống thành null), `label(k, freq)`, `addM/diffM/dim`, `meta(list)` (kỳ đầu/cuối, ngày công bố, cờ sơ bộ), `sources(list)`.
- Tính toán trên mảng (null = thiếu): `yoy(a, lag)`, `chg(a, lag)`, `ma(a, n)` (cần đủ n điểm), `sumWin(a, 12)` (TTM, đủ 12 tháng), `aggregate(map, 'quarterly'|'annual')` (chỉ khi đủ tháng), `cagr`, `pctile`, `mean`, `tonUnit(unit)` (triệu m³ → tỷ m³).

## Thẻ chart
```js
const sec = GasCore.section('Tiêu đề mục', [def, def, …]);   // tự ẩn mục khi mọi thẻ ẩn
root.append(sec); sec.cards.forEach(c => c.refresh());
def = { id, title, span:'full'|undefined, time:false (bỏ qua bộ lọc thời gian), init:{…state},
        build(state) → model | null }   // null ⇒ thẻ ẩn (không bao giờ vẽ demo)
```
Model (một trong ba dạng):
- Cartesian: `{labels, datasets:[{label,data,color,type:'bar'|'line',fill,stack,y:'y'|'y2',dash,width,hidden,posneg,hatch,point,legend,tip:[…]}], y:{title,pct,zero,min,max}, y2, stacked, horizontal, ref:[{y,label,color}], h, legend}`
- Tuỳ biến: `{custom(host)}` — dùng `GasCore.heatmap / waterfall / gantt / sankey` (SVG); kèm `csvRows` để xuất CSV.
- Nhiều panel: `{panels:[{title,labels,datasets,y,legend}], layout:'grid'|'col', group:'tên-nhóm' (đồng bộ crosshair), panelH}`
Chung: `sources`, `meta` (từ `GasCore.meta`), `unit`, `period`, `note`, `scope`, `controls:[{id,label,options:[{id,label,off?}],multi?}]` (giá trị nằm ở `state[id]`; đổi lựa chọn → `build` chạy lại).
Thẻ tự có: legend bật/tắt, kéo-để-zoom + nút ↺, toàn màn hình, CSV, PNG, tooltip, footer nguồn/kỳ cuối/ngày cập nhật.

## Primitive khác
`GasCore.kpi({label,value,unit,dec,period,deltas:[{l,v,abs?}],spark,source,color})` (value null → N/A), `heatmap(host,{rows:[{label,cells:[{v,text}|null]}],cols,diverging,unit,scheme:'blue'|'amber'})`, `waterfall(host,{steps:[{label,v,total?}],unit})`, `gantt(host,{rows:[{label,sub,items:[{date,label,short,done}]}]})`, `sankey(host,{cols:[[{id,label,color}]],links:[{s,t,v}],unit})`, `colors` (`gas` xanh dương, `lng` amber, `pos`/`neg`, `base` xám, `ncs/cl/mtc`), `fmt/pct/esc/h/unitLabel/emptyNote`.

## Quy ước metric_id đang dùng cho khí trong nước (dữ liệu hiện có → tên chuẩn)
`gas_production` (vn_total/basin_*/field_*), `gas_landed`, `gas_availability` (← `pgv_se_gas_availability_for_power[_perday]`), `gas_inflow_onshore`/`gas_delivered_customers` (region_tay_nam_bo), `gas_deliveries_*`, PM3–CAA (`pm3_gross_gas_export_rate`, `pm3_net_gas_export_rate`, `pm3_total_gas_sold_net`, `pm3_avg_uptime_pct`), Vietsovpetro (`vsp_gas_delivered_onshore`, `vsp_natural_gas_extraction`, `vsp_associated_gas_block09_1_onshore`), dự án (`gas_project_milestones`, `gas_project_capacity`).
