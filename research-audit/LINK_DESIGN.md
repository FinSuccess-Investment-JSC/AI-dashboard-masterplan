# LINK_DESIGN: liên kết hai chiều Chu kỳ ngành <-> Bức tranh ngành (Phase 4 §7.2–7.3)

Chỉ thiết kế, chưa triển khai. Worktree `wt-research-audit` (= origin/main). Mọi dòng file:dòng lấy từ worktree này.

## 0. Phát hiện quyết định thiết kế

1. **Mỗi ngành là gói độc lập**: `<Ngành>/app/` giữ bản chép của file `assets/`. `sector-cycle.js`, `sector-cycle-core.js`, `sector-cycle.css` có 25 bản, md5 giống hệt nhau (và giống `assets/`). `chart-cards.js` 23 bản giống nhau. `pane-subtabs.js` 4 biến thể, `research-layout.js` 16 biến thể. Không có script đồng bộ cho `sector-cycle*` (MASTER_PLAN dòng 14: "chép vào <Trang>/app/ khi release"). Sửa UI chung phải kèm script đồng bộ mới (mẫu: `scripts/sync_sector_fin_tabs.py`) rồi `scripts/prepare_release.py` để cập nhật `?v=`.
2. **Điện không dùng `sector-cycle.js`**: `Dien/app/power-cycle.js` (1448 dòng) tự dựng tab `#mt15`, chỉ báo là mảng def viết tay trong JS (`indicatorDefs`, `power-cycle.js:727`), không có `indicators[]` trong JSON (`data/power-cycle.json` chỉ có `drivers`, `views`...).
3. **Tab id không đồng nhất**: Thép dùng `window.SECTOR_CYCLE_TAB='mtcy'` (`Thep/index.html:605`), còn lại `mt15`. Hash `#mtcy` không nằm trong `routes` của `research-layout.js:235`; `select()` (dòng 236) đưa key lạ về `mt1`. `sector-cycle.js:1096-1100` vá bằng hàm `sync` + bọc `window.showMajorTab`.
4. **Không thể dùng `#mt2&chart=x`**: `research-layout.js:238` gọi `select(location.hash.slice(1))`, hash `mt2&chart=x` không khớp route nên rơi về `mt1`. Deep link mới phải đi bằng **query** (`?chart=`), hash giữ nguyên `#mt2`.
5. **Tab thật của chart khác tab trong HTML tĩnh**: Điện có chart `chCoalM`, `chGasM`, `chTariff`, `chFmpTrend` nằm trong `data-tab="mt3"` tĩnh; `research-layout.js:55,237` gộp mt3 vào mt2 lúc chạy. Cảng biển có `chWci`, `chTariff`... ở mt1. Vì vậy **tab, sub-tab phải suy ra từ DOM lúc chạy** (`el.closest('.majorpane')`), trường `tab` trong dữ liệu chỉ là gợi ý/kiểm tra.
6. **Đã có tiền lệ điều hướng tới chart**: `assets/catalyst-board.js:40-52` `reveal(id)`: mở `details` cha, bấm tab lớn, `.pane-subpane` (`#<id>-tab`), `.supply-pane` (`[aria-controls=id]`), `#geo-pane-*`, `.inventory-group>.card`, rồi `scrollIntoView`. Hàm dùng chung mới là tổng quát hóa của hàm này (không đổi hành vi catalyst-board; có thể để catalyst-board gọi lại sau, không bắt buộc).
7. **Đã có sẵn highlight**: `assets/brand.css:1029` `.card.fs-flash` (animation `fsFlash` 1.6 s, có nhánh `prefers-reduced-motion` dùng outline). Dùng lại, không thêm CSS highlight. `sector-cycle.css:207` có `.cy-flash` cho thẻ trong tab chu kỳ.
8. **Builder offline nhưng KHÔNG an toàn khi chạy lại trong checkout sạch**: `python scripts/sector_cycle_build.py steel --check` chạy 1,9 s, không mạng, nhưng in `Thiếu dữ liệu giá/ngày nạp BCTC (market): basket rỗng`. `data/raw/cycle/steel/market.json` (`scripts/cycle_configs/steel.py:77`) không có trong repo (do `fetch_cycle_market.py` tải, có mạng). Chạy ghi thật sẽ làm `views.*.basket` (steel hiện 2677 điểm), `weekly_prices`, `events` thành rỗng; guard `write_output` (`sector_cycle_build.py:689-700`) chỉ chặn khi số dòng `op.rows` giảm quá 50%. **Do đó bắt buộc dùng phương án "chỉ ghép trường mới vào JSON có sẵn" (mục 8).**

## 1. Trường dữ liệu mới (tùy chọn, tương thích ngược)

Thêm vào `indicators[]` (và tùy chọn `drivers[]`) của `data/cycle/<key>.json`. Thiếu trường: UI ẩn liên kết, không lỗi. SCHEMA chỉ thêm khóa, không đổi `schema`/`schema_rev`; thêm mục "Liên kết chart gốc" vào `data/cycle/SCHEMA.md`.

```jsonc
"source_chart": {                 // một đối tượng, hoặc MẢNG đối tượng (chart thay thế; dùng cái đầu tiên tồn tại trong DOM trang)
  "el":    "chRebar",             // id phần tử chart (div/canvas host) trong trang ngành. Cần el hoặc block
  "block": "th-20",               // data-block-id của .card chứa chart (ổn định hơn id khi chart dựng động). Tùy chọn
  "tab":   "mt2",                 // GỢI Ý tab lớn (xem 0.5; runtime lấy từ DOM)
  "sub":   "supply-vietnam",      // GỢI Ý id sub-pane (.supply-pane / .pane-subpane); runtime suy ra từ DOM
  "label": "Giá thép CB300 Hòa Phát",  // chữ trên liên kết/tooltip; mặc định = .chart-title của card
  "page":  "Tom"                  // chỉ cần khi cùng key dùng cho nhiều trang (seafood: Tom + Ca-tra); thường bỏ trống vì "tồn tại trong DOM" đã chọn đúng
},
"transform_note": "Chart gốc là giá cuối tháng nghìn đ/kg; chu kỳ dùng YoY 3 tháng (yoy3m)."  // 1 câu, hiện trong tooltip "i" sẵn có
```

`role` (leading|coincident|lagging) đã có sẵn: không đổi. Bảng mẫu (cần xác nhận lại bằng kiểm id ở bước triển khai):

| key | chỉ báo chu kỳ | chart gốc (id / block) |
|---|---|---|
| steel | `rebar_vn` | `chRebar` / `th-20` |
| steel | `steel_rolled_vn` | `chSteelOut` / `th-13` |
| steel | `ore_spot`, `coal_spot` | `chInput` / `th-10` (hoặc `chInputRb` / `th-16`) |
| steel | `steel_export_usd` | `chTrade` / `th-30-old` |
| port | `customs_trade` | `chTrade` / `cg-10` |
| port | `overseas_freight` | `chFbx` / `cg-15` |
| port | `sea_freight` | `chSea` / `cg-14` |
| port | `pw_container_total` | `chPwMonthly` / `cg-23` |
| Điện | `output` | `chMonthly` / `dien-08` |
| Điện | `pmax` | `chPmax` / `dien-09` |
| Điện | `mix` | `chMixShare` / `dien-07` |
| Điện | `oni` | `chEnso` / `dien-04` (phụ `chNino34` / `dien-05`) |
| Điện | `coal_px` | `chCoalM` / `dien-12` |
| Điện | `jkm`, `lng_jp` | `chGasM` / `dien-13` |
| Điện | `fmp` | `chFmpTrend` / `dien-15` |

Chỉ báo không có chart gốc tương ứng (spread tổng hợp `spread_rebar_cn`, `iip`, `compete`...): để trống, không ép.

## 2. Chuyển trường trong builder

Chuỗi hiện tại: `scripts/cycle_configs/<key>.py` (`CONFIG['indicators'][i]`, có thêm `adapter`) -> `build_indicator(spec)` (`scripts/sector_cycle_build.py:273`) -> `build()` (dòng 602-612) -> `data/cycle/<key>.json|js` qua `write_output` (dòng 689).

Sửa DUY NHẤT một chỗ: **dòng 287-288 của `build_indicator`** (tuple khóa chép từ `spec`):

```python
ind = {k: spec.get(k) for k in ('id','label','unit','freq','source','source_url','role','direction','transform','season',
                                'views','status','known_lag_days','formula','note','lag_range','targets','target_directions',
                                'source_chart','transform_note')}   # thêm 2 khóa cuối
for k in ('source_chart','transform_note'):          # chỉ ghi khi có, để ngành chưa gán không đổi JSON
    if ind.get(k) is None: ind.pop(k, None)
```
- Hiệu quả: bản chưa gán không đổi nội dung theo `_stable()` (dòng 683) nên `write_output` trả `unchanged`.
- Thêm kiểm tra mềm ở `build()` (sau dòng 612): `source_chart` thiếu cả `el` lẫn `block` -> `notes.append(...)` (không chặn build).
- `drivers[]` (dòng 646, `cfg.get('drivers', [])`) chép nguyên dict: gắn `source_chart` vào driver không cần sửa builder.
- Không đổi `check_output`, `REQUIRED_TOP`.

## 3. Hàm điều hướng dùng chung

**File mới `assets/cycle-link.js`** (chép vào 25 gói + `Dien/app/`; nạp `defer` TRƯỚC `sector-cycle.js`/`power-cycle.js`). Một file, không CSS mới đáng kể (dùng `fs-flash`, `chart-card-actions`, `cy-chip`). Xuất `window.CycleLink`:

| Hàm | Việc |
|---|---|
| `register({key, tab, items:[{id, view?, label, source_chart}]})` | UI chu kỳ gọi lúc dựng; `sector-cycle.js` đọc `P.indicators`, `power-cycle.js` đọc bảng map riêng (mục 6) |
| `reveal(spec, {push, from})` | Điều hướng tới chart gốc (chiều thuận) |
| `revealCycle(indId, {push})` | Điều hướng tới chỉ báo trong tab chu kỳ (chiều nghịch) |
| `decorateSources()` | Gắn liên kết "Chu kỳ ngành" lên card chart gốc, tự động từ map |
| `locate(spec)` | `getElementById(el) \|\| querySelector('[data-block-id="'+block+'"]')`, thử lần lượt nếu là mảng; trả `{host, card}` (`card = host.closest('.card,.viz-block')`) |

Thuật toán `reveal` (tổng quát hóa `catalyst-board.js:40-52`):
1. `locate`; chưa có (chart dựng muộn: `sector-layout.js:149` dựng thẻ sau load, `sector-visuals`, `chart-lazy`) -> bật tab đích theo gợi ý rồi chờ tối đa ~6 s bằng `MutationObserver` trên `.majorpane` + `requestAnimationFrame`; hết hạn thì ở yên tại tab, không lỗi.
2. Tab thật = `card.closest('.majorpane').dataset.tab`; bật bằng `window.showMajorTab(tab)` (đã được `sector-cycle.js:1100` bọc), dự phòng bấm `.majortabbtn[data-tab=tab]`.
3. Mở mọi `details` tổ tiên; `.pane-subpane[hidden]` -> bấm `#<id>-tab`; `.supply-pane[hidden]`, `#geo-pane-*`, `.inventory-group>.card[hidden]` -> bấm `[aria-controls=id]` (đúng như catalyst-board).
4. `requestAnimationFrame` -> `card.scrollIntoView({block:'center', behavior:'smooth'})`; thêm `scroll-margin-top:190px` cho `.card[data-cl-target]` (cùng giá trị `dashboard-ui.css:113`; có `.sticky-geography`, brandbar). Cuộn đánh thức `chart-lazy.js` tự nhiên.
5. Highlight: `card.classList.add('fs-flash')`, gỡ sau 1,7 s; `tabindex=-1` + `focus({preventScroll:true})` cho truy cập bàn phím.

### Deep link và router

- Chiều thuận: `?chart=<el hoặc block>&from=cy#mt2` (hash vẫn là tab thật; router `research-layout.js:238` không đọc query nên tương thích). Chiều nghịch: `?cy=<view>&ind=<id>#<TAB>` (cùng họ `cy` đã có ở `sector-cycle.js:47`, `power-cycle.js:42`).
- Giữ nguyên: `#mtN`, `?cy=`, `?asof=`, `?ev=`, `?sub=`, `?ov=`, `?ma=`. Không dùng `sub` làm khóa mới; `?sub=` thuộc `site-sidebar.js:24`/`sector-overview.js:134`.
- Lịch sử: `reveal({push:true})` gọi `history.pushState({cl:1, chart, from}, '', url)` rồi bật tab (một mục lịch sử cho mỗi lần bấm). Back về tab chu kỳ đi qua nhánh `own` của `sync` (`sector-cycle.js:1096`: khôi phục từ `e.state.sc===TAB`), vốn đã chạy cho điều hướng tab. Forward: `cycle-link.js` tự lắng nghe `popstate`/`hashchange`; thấy `?chart=` thì chạy lại `reveal({push:false})` (cuộn + highlight, không pushState).
- Vệ sinh URL (sửa nhỏ ở 2 file UI chu kỳ): `writeUrl`/`openTab` (`sector-cycle.js:52,1069`; `power-cycle.js:48,1430`) thêm `u.searchParams.delete('chart'); u.searchParams.delete('from');` để `chart` không "dính" khi đổi phân ngành. Chiều nghịch: `readUrl` đọc `ind`; sau `render()` gọi `CycleLink.revealCycle`; `writeUrl` xoá `ind`.
- `sector-cycle.js` so `location.search` với `lastKey` để vẽ lại (`onShow`): `?chart=` đổi search nhưng chỉ xảy ra khi tab chu kỳ đang ẩn nên không kích vẽ lại; vẫn nên loại `chart/from` khỏi khóa so sánh.

## 4. UI

**Chu kỳ ngành -> chart gốc.** Thẻ chỉ báo do `indCard` (`sector-cycle.js:623`) -> `dcard` (dòng 118) dựng: `.chart-title` (kèm nút `i` `.cy-i`), `.cy-host`, dòng nguồn `.pw-src`. Gắn **liên kết nhỏ "Xem chart gốc"** cuối `.pw-src` (cùng hàng nguồn, không thêm khối): `<a class="cy-chip cy-chip-sm" href="?chart=chRebar#mt2" data-cl="chRebar">Xem chart gốc</a>` (`.cy-chip-sm` min-height 22 px, `sector-cycle.css:204`; `.cy-chip` dòng 201-203, dark theme dòng 225). `href` thật để mở tab mới/copy link; click bị chặn và chuyển sang `CycleLink.reveal`. `title` = `label` + `transform_note`; `transform_note` cũng nối vào `tip` của nút `i` (`indCard` dòng 625). Chỉ hiện khi `locate()` thấy chart trong DOM (không dẫn tới đích rỗng). Chip trong sơ đồ động lực (`s2`, dòng 601-620, `data-to` cuộn tới thẻ chỉ báo): giữ nguyên.

**Chart gốc -> Chu kỳ.** `chart-cards.js` (131 dòng) có `div.chart-card-actions` (`dashboard-ui.css:80`) chỉ khi thẻ có ghi chú nguồn (nút `ⓘ Insight` `chart-insight-action` + `details.chart-source-details`); không phải card nào cũng có. Không sửa HTML ngành, không sửa `chart-cards.js`:
- `CycleLink.decorateSources()` chạy sau `ChartCards.compact()` (sự kiện `load` + 1,5 s, như catalyst-board) và khi tab hiện. Với mỗi mục map: `locate` -> `card`; nếu có `.chart-card-actions` thì `append` `<a class="chart-insight-action cl-back" href="?cy=<view>&ind=<id>#<TAB>">Chu kỳ ngành</a>`; nếu không có thì chèn `<a class="cl-back">` vào `.chart-source-line` hoặc cuối card. Style kế thừa `.chart-insight-action` (nền `#f7fafc`, chữ `#355978`, `dashboard-ui.css:81`), thêm 1 quy tắc nhỏ `.cl-back{...}` vào `dashboard-ui.css` cho trường hợp ngoài `.chart-card-actions`.
- Nhiều chỉ báo cùng một chart gốc (`jkm` + `lng_jp` -> `chGasM`): một liên kết mỗi chỉ báo, tối đa 3, quá thì gom "Chu kỳ ngành (n)" dẫn tới chỉ báo đầu.
- `MutationObserver` ngắn (10 s) cho chart dựng động.

## 5. Metadata nội bộ `INDICATOR_MAPPING.json`

Không ship ra trình duyệt; đặt `research-audit/INDICATOR_MAPPING.json`, khóa theo `<key>`:

```jsonc
{ "schema":"indicator-mapping/1",
  "<key>": { "indicators": [ {
    "cycle_indicator":"rebar_vn",          // id trong indicators[] (hoặc def id của Điện)
    "industry_driver":"d_price",           // drivers[].id
    "subsector":["all","long"],            // views
    "source_chart_id":"chRebar",           // = source_chart.el
    "source_block_id":"th-20",
    "dataset_id":"data/steel-public-data.json#<khóa>",  // file/khóa dữ liệu của chart gốc
    "transformation":"cuối tháng -> yoy3m", // = transform + transform_note
    "freq":"M", "known_lag_days":1,
    "expected_sign":1,                     // direction (target_directions nếu có)
    "earnings_impact":{"target":"revenue_yoy|npat_yoy|gm_chg","channel":"giá bán -> doanh thu"},
    "backtest":{"verdict":"supported|weak|insufficient","lag_m":2,"p_adj":0.03,"ref":"validation.items[...]"},  // sao chép từ validation.items, không tính lại
    "rationale":"…",
    "evidence":[{"file":"scripts/cycle_configs/steel.py","line":114},{"type":"report","ref":"…"}],
    "limitations":["chuỗi chỉ từ 2022-03","proxy"] } ] } }
```
Tối thiểu bắt buộc: `cycle_indicator`, `source_chart_id|source_block_id` (hoặc `null` kèm lý do), `transformation`, `expected_sign`, `freq`. Kiểm thử: mọi `source_chart_id` có trong HTML hoặc đánh `dynamic:true`; mọi `cycle_indicator` có trong `data/cycle/<key>.json`.

## 6. Điện (power-cycle riêng)

- Dữ liệu: không có `indicators[]`; thêm **bảng map trong `Dien/app/power-cycle.js`** cạnh `indicatorDefs` (dòng 727): `const SRC_CHART = {output:{el:'chMonthly',block:'dien-08'}, pmax:{el:'chPmax',block:'dien-09'}, mix:{el:'chMixShare',block:'dien-07'}, oni:{el:'chEnso',block:'dien-04'}, coal_px:{el:'chCoalM',block:'dien-12'}, jkm:{el:'chGasM',block:'dien-13'}, lng_jp:{el:'chGasM',block:'dien-13'}, fmp:{el:'chFmpTrend',block:'dien-15'}}` (def id hiện có: `output, growth, pmax, mix, fmp, oni, inflow, coal_px, jkm, lng_jp, wind, solar, compete, iip`). Chọn bảng trong JS vì `scripts/build_power_cycle.py` tính từ dữ liệu thô và không sinh `indicators[]`; không sửa builder Điện.
- `idxCard` (dòng 708) -> `dcard` (dòng 174) có cùng cấu trúc `.pw-src` và id `cy-c-<def.id>` như bản chung: chèn liên kết như mục 4 qua helper chia sẻ `CycleLink.cycleLinkHtml(def.id)`, gọi trong `idxCard` sau `grid.append(c)`.
- Tab đích `mt15`, phần tử `#cy-c-<def.id>`. Chiều nghịch: `readUrl` (dòng 41) đọc `ind`, sau `render()` gọi `CycleLink.revealCycle`; chỉ báo nằm trong `<details>` gập (cơ chế `toggle` -> `$draw`) nên `reveal` mở `details` rồi mới cuộn.
- `open(view)` (dòng 1430) và `popstate` (dòng 1446) giữ nguyên; thêm `chart/from` vào danh sách xoá và so khóa.
- Điện có `window.showMajorTab` từ `research-layout.js` sẵn (không cần bọc); `?cy=` hoạt động như bản chung.

## 7. Danh sách file sẽ sửa và quyền sở hữu (song song, không đụng nhau)

**Agent A: UI chung (1 agent duy nhất)**
- `assets/cycle-link.js` (mới); `assets/sector-cycle.js` (indCard, readUrl/writeUrl/openTab, register, `ind`); `assets/sector-cycle.css` (nếu cần); `assets/dashboard-ui.css` (`.cl-back`, `.card[data-cl-target]{scroll-margin-top}`); `Dien/app/power-cycle.js` (`SRC_CHART`, idxCard, readUrl/writeUrl/open); `data/cycle/SCHEMA.md` (mục mới).
- `scripts/sync_cycle_link.py` (mới): chép `cycle-link.js`, `sector-cycle.js`, `sector-cycle.css`, `dashboard-ui.css` vào 25 gói `*/app/` + `Dien/app/`, chèn `<script defer src="app/cycle-link.js">` trước `sector-cycle.js`/`power-cycle.js` trong `index.html`; chạy lại không đổi. Cuối cùng chạy `scripts/prepare_release.py`.
- `tests/cycle-link.test.cjs` (mới: `locate`, mở tổ tiên với DOM giả) và kiểm thử trình duyệt thật (Playwright) Thép/Cảng biển/Điện: 2 chiều, Back/Forward, tải lạnh với `?chart=`.
- Hợp đồng schema ở mục 1 đã cố định nên các agent B chạy song song; chỉ không xem được kết quả trên UI tới khi A xong.

**Agent B1..B25: mỗi agent một khóa ngành** (agri, auto, aviation, bank, beer, chloralkali, construction, construction_materials, dairy, fertilizer, kcn, livestock, oil, pharma, plastic, port, re, retail, rubber, seafood, ship, steel, sugar, telecom, textile)
- Chỉ sửa `scripts/cycle_configs/<key>.py` (thêm `source_chart`, `transform_note` vào `CONFIG['indicators'][i]`; kiểm bằng id/block của `<Trang>/index.html` và `<Trang>/app/*.js` dựng động), rồi chạy lệnh ghép (mục 8) đúng key đó. Ghi `data/cycle/<key>.json|js` (không đụng `<key>-research.*`). Không đụng `index.html`, assets, file ngành khác. `seafood` ứng 2 trang (Tom, Ca-tra): một agent, dùng mảng `source_chart`. `bank` có config nhưng không có `Bank/app/sector-cycle.js`: kiểm trước khi làm.
- Ghi mapping nội bộ vào `research-audit/mapping/<key>.json` (tệp riêng từng agent, hợp nhất bằng script, tránh ghi chung một tệp).

**Agent C: builder + kiểm thử (có thể gộp vào A)**
- `scripts/sector_cycle_build.py` (dòng 287-288 + ghi chú mềm), `scripts/cycle_link_merge.py` (mới, mục 8), `tests/test_cycle_links.py` (mới: mọi `source_chart.el|block` có trong `<Trang>/index.html` hoặc whitelist `dynamic`; mọi `drivers[].indicators` tồn tại).

Không ai sửa: `assets/research-layout.js`, `pane-subtabs.js`, `site-navigation.js`, `chart-cards.js` (biến thể lệch nhau 16/4 bản, rủi ro cao; thiết kế tránh chạm chúng).

## 8. Cách chạy builder cho một ngành

Lệnh chuẩn: `python -X utf8 scripts/sector_cycle_build.py <key> [--check] [--as-of YYYY-MM-DD]` (`--check`: không ghi file; `--as-of` chỉ đi với `--check`). Không có `--help` (tham số sai in docstring). Đã chạy thử `steel --check`: `CHECK OK`, 1,9 s, không cần mạng/WiData (đọc `data/raw/wi/steel-daily/*.json`, `data/*-financials.json`). Chuỗi đầy đủ: `python scripts/run_sector_cycles.py [key...]` (build -> `fetch_cycle_market.py` -> `sector_cycle_research.py`, có sao lưu/khôi phục); bước `fetch_cycle_market.py` **cần mạng** (VNDirect finfo) và ghi `data/raw/cycle/<key>/market.json`.

**Khuyến nghị: không chạy lại builder chỉ để thêm trường** (mục 0.8). Dùng `scripts/cycle_link_merge.py <key>` (mới, ~40 dòng):
1. nạp `scripts/cycle_configs/<key>.py` qua `load_config` (dòng 47), lấy `CONFIG['indicators']` chỉ các khóa `id`, `source_chart`, `transform_note` (và `drivers[].source_chart`);
2. đọc `data/cycle/<key>.json`; với mỗi `indicators[]` cùng `id` thì set/xoá 2 khóa; không đụng `rows`, `views`, `validation`, `built_at`;
3. ghi lại `.json` và `.js` đúng định dạng `write_output` (`json.dumps(..., ensure_ascii=False, separators=(',',':'))`; `.js` bọc `window.SECTOR_CYCLE=...;` như dòng 700), in số chỉ báo đã gán; `--check` chỉ báo khác biệt;
4. không tính lại số nên không phụ thuộc mạng/WiData/market.json; idempotent.

Nếu sau này builder chạy đầy đủ ở máy có `market.json`, sửa ở mục 2 bảo đảm trường vẫn được chép (hai đường cho cùng kết quả).

## 9. Kiểm tra chấp nhận

- Không xoá/ẩn chart, không đổi thứ tự tab; mỗi chiều chỉ thêm 1 liên kết nhỏ.
- Ngành chưa gán `source_chart`: giao diện y hệt trước (không liên kết).
- Mở `Thep/index.html?chart=chRebar#mt2` lạnh: tab Bức tranh ngành, cuộn tới card `th-20`, nháy `fs-flash`; Back về trang trước.
- Từ `#mtcy` bấm "Xem chart gốc" -> đúng card ở mt2; Back -> về `#mtcy`, giữ `?cy=`/`?asof=`.
- Từ card chart gốc bấm "Chu kỳ ngành" -> tab chu kỳ, thẻ chỉ báo (kể cả trong nhóm "thêm" gập) mở và nháy `cy-flash`; chỉ báo không thuộc phân ngành đang xem thì chuyển sang view đầu tiên trong `ind.views`.
- Kiểm bằng trình duyệt thật: Điện, Thép (`mtcy`), Cảng biển (chart nằm mt1/mt2), Tôm/Cá tra (một key, hai trang), Viễn thông (router riêng, `sector-cycle.js:1096`).
