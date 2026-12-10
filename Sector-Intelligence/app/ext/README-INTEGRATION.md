# SI ext: hướng dẫn tích hợp (cho điều phối viên / Agent H)

Bốn module độc lập, không sửa si-core/si-app. Mỗi file là IIFE đăng ký vào `window.SI_EXT = {specs:[], controls:[], loaders:{}}`.

## 1. Thứ tự nạp trong index.html
Sau `si-core.js` (cần `SI.colorOf`, `SI.sectors`, `SI.weeks`), trước `si-specs.js`/`si-app.js`:
```html
<script src="app/ext/si-x-state.js"></script>
<script src="app/ext/si-x-labels.js"></script>
<script src="app/ext/si-x-loader.js"></script>
<script src="app/ext/si-x-controls.js"></script>
```
Không nạp derived/flowbreadth/smoothing-backtest trong index.html: loader tự chèn `<script>` khi tab cần (đường dẫn mặc định `../data/sector-intel/`).

## 2. State (`SI_EXT.state`)
Khóa và mặc định: `timeRange` 52W (26W/52W/2Y/3Y/5Y/All), `rsWindow` Composite (4W/13W/26W/52W/Composite), `smoothing` EMA6 (Raw/EMA4/6/8/13/26), `metricMode` Z-score (Raw/Z-score/Percentile/Rank), `sectorMode` Leaders (Leaders/Laggards/Improving/Deteriorating/Custom), `historyMode` Historical (Historical|Current), `topN` 5, `customSectors` [], `benchmark` VNINDEX, `rawOverlay` Off.
- `get(k?)`, `set(k,v)` hoặc `set({..})` (giá trị sai bị bỏ; trả về khóa đã đổi), `subscribe(fn(changedKeys, all))` trả hàm hủy, `reset()`.
- `effective(spec)` -> `{values, ignored}`: chỉ áp filter nằm trong `spec.supports`; filter khác về mặc định và nằm trong `ignored` (để mờ/tooltip). `timeRange` luôn áp dụng.
- Lưu localStorage `si_ext_v1` và URL query `six_<khóa>` (chỉ ghi khi khác mặc định; URL ưu tiên hơn localStorage). Tách riêng `SI.state` (khóa `si_filters_v1`) nên không xung đột.
- `colorOf(key)` chỉ đọc `SI.colorOf`.

## 3. Spec đăng ký
```js
SI_EXT.specs.push({id:'RS1', title:'Sức mạnh tương đối giữa các ngành', sub:'Relative Strength Z-score · EMA 6 tuần',
  needs:['derived'], supports:['smoothing','metricMode','rsWindow','rawOverlay','sectorMode'],
  draw:(host, ctx) => {...}});
```
Khi vẽ: `const {values,ignored} = SI_EXT.state.effective(spec)`; `values.smoothing` -> chọn `series.rs_z_ema{N}` (Raw -> `rs_z_raw`), `values.rsWindow` -> `rs_z4_ema6`/`rs_z13_ema6`/... hoặc `rs_comp_raw`/Composite, `values.metricMode` -> Z / `rank_pct` / `rank_smoothed`. Chèn `SI_EXT.controlBar.badge(spec)` vào chart-sub để hiện "Bộ lọc không áp dụng" khi có `ignored`.

## 4. Loader (`SI_EXT.loader`)
- `load('derived'|'flowbreadth'|'smb')` -> Promise `{ok,data,reason}` (không reject; cache; kiểm tra schema, `weeks` khớp 463 tuần của SI, mọi mảng `series.*.*` đúng độ dài). `reason` có dạng "Chưa có dữ liệu: …".
- `mount(hostEl, name, render(data, host))`: hiện "Đang tải…", lỗi dạng `.si-nodata.data-gap`, rồi gọi render. Dùng trong draw bất đồng bộ của tab.
- `windowByRange(weeks, range, endIdx?)` -> `[i0,i1]`; `monthEndDownsample(weeks, win?)` -> chỉ số tuần cuối mỗi tháng; `displayIndices(weeks, range)` tự rút gọn theo tháng khi >3 năm (chỉ hiển thị, tính toán vẫn theo tuần); `alignToWeeks(srcWeeks, vals, dstWeeks)` (thiếu = null).
- Test/offline: `_setInjector(async url => ...)`.

## 5. Chọn ngành & thanh lọc (`SI_EXT.controlBar`)
- `selectSectors(D, {mode, topN, custom, history})` -> `{keys, weekIdx, perWeek(i), history, note}`. Dựa `derived.series.rank_smoothed` (1 = tốt nhất) và `mom4` tại tuần hoàn chỉnh mới nhất (`last_complete_week`, bỏ tuần dở). Leaders/Laggards theo hạng; Improving/Deteriorating theo `mom4` cao/thấp nhất. `history:'Historical'` -> `perWeek(i)` = top-N tại từng tuần (khớp `top5_by_week`, không look-ahead); `'Current'` -> nhóm hiện tại vẽ ngược lịch sử (survivor, `note` ghi rõ). `currentSelection(D)` đọc từ state.
- `render(hostEl, {sectors, onChange})` dựng thanh lọc (class `.f`, `.seg`, `select` theo chuẩn si.css; Custom có ô tìm kiếm + danh sách checkbox có chấm màu ngành); tự dựng lại khi state đổi. `dimFor(hostEl, spec)` làm mờ (opacity .45 + tooltip) control mà chart đang hiển thị không hỗ trợ.

## 6. Nhãn / vùng Z (`SI_EXT.labels`)
- `layoutEndLabels(items:[{key,y}], {minGap, top, bottom})` -> `[{key,y,y0,moved}]` theo thứ tự đầu vào (đẩy dọc tối thiểu, không chồng, kẹp biên; nếu không đủ chỗ thì nén khoảng cách). `shortName(name,maxChars)`.
- `zBands(scaleY, {yTop,yBottom,zMin,zMax})` -> `{lines:[-2..+2 với dash/label], bands:[6 vùng Z, fill, label]}`; vùng mang tính mô tả, không phải vùng mua/bán.

## 7. Điểm cắm vào si-app.js (việc của điều phối viên)
1. Trong bố cục bộ lọc (`#siFilters`) thêm một `<div id="siXBar">` và gọi `SI_EXT.controlBar.render($('#siXBar'), {onChange: () => SI.emit('filter')})` (ở tab RS/Rotation/Money Flow); `SI.on('filter')` vẽ lại chart thì chart đọc `SI_EXT.state`.
2. Tập hợp `SI_EXT.specs` được nối vào danh sách spec của tab tương ứng (ví dụ `TABS` thêm nếu `SI_EXT.specs.length`); mỗi spec có `needs` -> dùng `SI_EXT.loader.mount`.
3. Gọi `SI_EXT.controlBar.dimFor(bar, spec)` khi chart đang focus/hover (tùy chọn).
4. Cân nhắc đồng bộ `timeRange` của ext với `SI.state.range` (ánh xạ 3M->26W… nếu muốn một nguồn duy nhất), hiện hai store tách rời.
5. Test: `node tests/si-ext-controls.test.cjs` (đã chạy với derived.json thật; browser QA chưa làm).
