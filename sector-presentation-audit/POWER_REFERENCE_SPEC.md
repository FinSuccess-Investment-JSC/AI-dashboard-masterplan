# POWER_REFERENCE_SPEC — Điện (`Dien/`) làm chuẩn trình bày cho 16 ngành

Trạng thái: 14/12/2026. Phase A, reference audit. Chỉ đọc `Dien/`, `assets/`, `scripts/sector_package/`; không sửa file nào ngoài file này.

**Cách lập**
- Render thật bằng Playwright (Chromium) qua `http.server` cổng 8970, URL `Dien/?lazy=0`. Ép `content-visibility:visible`, cuộn hết trang.
- Đi qua `#mt1` (00 Bản đồ ngành 0.1–0.4, 01 Triển vọng) và `#mt2` (8 sub-tab, nested tab khí, 3 nhóm doanh nghiệp, 2 nhóm chính sách).
- Kiểm theme sáng/tối (`localStorage.fs_theme_v1`) và hai bề ngang 1440px, 390px.
- Đối chiếu class bằng grep `Dien/app/*`, `assets/*`, `scripts/sector_package/*`.
- `Dien/` và `assets/` của worktree trùng byte với snapshot `wt-doc-dien` (`diff -rq`: giống hệt).

**Bằng chứng tạm** (scratchpad, không bền): `C:\Users\bomap\AppData\Local\Temp\claude\s\300396080520\scratchpad\pw\`. Gồm `tech_L.png` (0.2, sáng), `ppq_D.png` (Bức tranh, tối), `ov_M.png` (390px), `pol_D.png` (Chính sách, tối), `survey.json` (đo 16 ngành).

> **Lưu ý quan trọng cho lead:** trang Điện đang chạy *khác* bản mô tả trong MD Điện ở ba điểm. Lý do là quyết định trước đây của người dùng, đã ghi trong DASHBOARD_WORKFLOW.
> 1. `html.fs-compact` (compact-layout, 01/12/2026) ẩn header pane `.ov-head`/`.pp-head` và `<small>` phụ đề của sub-tab.
> 2. `site-tidy.css` (26/11/2026) ẩn dòng câu hỏi phụ `h2~p` / `h3~p`.
> 3. Style inline trong `Dien/index.html` (dòng 149–152) ẩn `#pane-mt2 .pp-kpis` và `#pane-mt2 .pp-flow`.
>
> DOM vẫn còn đủ nội dung, chỉ ẩn bằng CSS. Spec dưới đây ghi cả cấu trúc DOM lẫn trạng thái hiển thị. Xem mục 4, blocker B1.

---

## 1. Kiến trúc tải trang và luồng dựng

| Lớp | File thật | Ghi chú |
|---|---|---|
| Boot một lượt | `Dien/app/dien-boot.js` (`DienBoot.add(mốc, fn)`) | 16 ngành dùng bản tương đương `app/sector-boot.js` (`SectorBoot.add`). compact-layout chạy ở mốc 2100. |
| Engine nội dung Điện | `power-overview.js` (`sec()`, `mapPane()`, `techSec()`, `plan()`, `forward()`, `build()`), `power-overview-visual.js` (`map()`, `svgFor()`, `render()`, `tech()`, `companies()`), `power-picture.js` (`panel()`, `qpanel()`, `kpi()`, `build()`, `strip()`, `grp()`, `put()`), `power-plant-map.js`, `power-policy.js`, `power-hydro-monitor.js`, `power-corp-output.js`, `gas-*.js` | **Riêng Điện.** Nội dung lấy từ `data/power-overview.js` (`POWER_OVERVIEW.map_nodes / technologies / releases`). Số liệu lấy từ `POWER_CORE` (power-picture). Không bê sang ngành khác. |
| Lớp khung dùng chung (đã có ở 16 ngành) | `sector-frame.css`, `sector-overview.js`, `sector-assessment.js/.css`, `compact-layout.js/.css`, `tab-recap.js/.css`, `site-tidy.js/.css`, `source-label.js`, `chart-lazy.js`, `font-system.*`, `smooth.*` | Nguồn gốc ở `scripts/sector_package/`, sync bằng `scripts/sync_*.py`. **Không được sửa `scripts/` (trừ `scripts/sector_presentation/`)**, xem rủi ro R1. |
| Card / chart dùng chung | `chart-types.js` (`.ct-switch`), `share-image.js` (`.fs-tools`), `chart-arrange.js` (`.fs-arr-*`, nút "⇲ Bố cục"), `chart-cards.js` + `research-sources.js` (ⓘ nguồn), `dashboard-ui.js` (ⓘ AI + nhận định lưu), `brand.css` (watermark), `power-chart-source.js` (dòng `.pw-src`; 16 ngành dùng `chart-source.js`) | |
| Theme | `fin-success-theme.css`, `brand.css`, `site-navigation.js` (nút `button.fs-theme` ◐ đặt `html[data-theme=dark]`, lưu `localStorage.fs_theme_v1`, phát event `fs-theme`) | |

**Route của Điện**
- Tab lớn: `#mt1`, `#mt2`, `#mt14`, `#mt15`, `#mt7`, `#mtj`.
- Tổng quan: `?ov=map|forward`.
- 0.2: `?t=<coal|gas|lng|hydro|wind|solar>&s=<in|make|run|sell…>`.
- Bức tranh: `?section=<system|hydro|coal|gas|re|corp|policy|bids>#mt2`; chính sách `?section=policy&policy=<g>`.
- **16 ngành dùng `?sub=`**, Viễn thông dùng `?section=`. Không đổi route để giống Điện.

---

## 2. Bảng pattern (class / file / cách dựng / dùng chung / rủi ro)

### 2.1 Khung trang

| Pattern | Selector / DOM thật | Cách dựng | Dùng chung? | Rủi ro |
|---|---|---|---|---|
| Header ngành | `header.research-header.fs-titleband > div.cl-idrow > h1 + ul.cl-id > li > span.k + span.v(<small>đv</small><em>5 năm: …</em>)` + `span.cl-idsrc "Nguồn: WiData · dd/mm/yyyy"` | JS `compact-layout.js › idStrip()`: tự tính số mã, vốn hóa, P/E và P/B trung vị từ `window.<X>_FIN.companies` + `COMPANY_VALUATION`. `<3` mã thì bỏ dải. Nhãn VNDirect đổi thành WiData do `source-label.js` | **Có**, 15/16 ngành đã có 4 ô. **Viễn thông = 0** (thiếu `*_FIN`/định giá) | Không bịa ô. Ở ≤760px `.cl-idsrc{display:none}`, mất dòng nguồn header trên mobile |
| Dải giá chạy | `div.sector-ticker > .ticker-track > .ticker-group > a.ticker-item.fs-nolink > b + span.tv + span.tu + span.td.up/.dn` | `sector-ticker.js` (Điện, Đường). 15 ngành khác: `price-ticker.js` → `.fsv-ticker` (CSS trong fin-success-theme) | Có, nhưng **hai engine** | Không mượn chỉ báo ngành khác |
| Tab lớn | `nav.majortabs.fs-has-ink.tabs > button.majortabbtn[data-tab=mt1…]` (id `research-tab-mtN`) | `research-layout.js` dựng lại lúc runtime | 16/16 đã có đủ 6 tab: Tổng quan · Bức tranh · Tài chính · Chu kỳ · Chủ đề nóng · Nhật ký | `scripts/check_sector_frame.py` còn assert 4 tab (TABS cũ), lệch thực tế |
| Brandbar | `.fs-brandbar .in > nav.fs-navpath` + `div.sa-mode` (Khách \| Analyst, do sector-assessment.js chèn) + `button.fs-theme` | JS | Có | — |

### 2.2 Hàng sub-tab và bộ chọn kỳ

| Pattern | Selector / DOM thật | Cách dựng | Dùng chung? | Rủi ro |
|---|---|---|---|---|
| Sub-tab Tổng quan | `div.ov-nav.cl-nav > button.tabbtn.ov-tab[data-ov=map\|forward]` (id `mt1-ov-<k>-tab`) = `<span>00</span>Bản đồ ngành<small>Toàn cảnh ngành</small>` | Engine dựng. `sector-overview.js` gộp thẻ phụ thành 2 thẻ và đánh số lại | **Có**, 16/16 đã đúng `00 Bản đồ ngành \| 01 Triển vọng` | `<small>` bị ẩn ở `html.fs-compact` (compact-layout.css dòng ~35), nên phụ đề **không hiển thị** |
| Sub-tab Bức tranh | `div.pp-nav.cl-nav > button.tabbtn.pp-tab[data-section=…]` = `<span>01</span>Toàn hệ thống` (không có `<small>`) | Engine (power-picture). Kiểu "viên thuốc" + `.active` nền `#1D2678` do compact-layout.css | Có, 16/16 | Hàng quá dài thì cuộn ngang. Ở 1440px, "08 Trúng thầu" bị cắt mép |
| Tab Chính sách nổi bật | `.tabbtn.cl-policy` (viền vàng `#c98a00`, `::before "§"`, `position:sticky;right:0`) | `compact-layout.js › subRows()` tự gắn khi nút chứa chữ "chính sách" | Tự động, có sẵn | — |
| Bộ chọn số kỳ | `div.cl-tools(.cl-sticky) > span.cl-asof + div.cl-period[role=group] > span "Số kỳ" + button[data-n=3\|5\|8\|10\|0][aria-pressed]` (anh em ngay sau `.cl-nav`) | `compact-layout.js › subRows()/syncTools()/applyCount()`. Bấm thì đặt mọi `.ct-switch select[data-ct-count]` trong pane đang mở về giá trị gần nhất ≤ n. Mặc định `chosen=null`: **không đổi default** của chart. Lưu `sessionStorage['fs-cl-count:'+path]`. Ẩn khi pane không có select `data-ct-count`. Thêm `.cl-has-period`, ẩn `.ct-period` riêng từng chart | **Có**, 16/16 đã nạp | Chỉ điều khiển chart dựng bằng `chart-types.js`. Engine riêng (SVG, `.ov-q8`, Leaflet) không theo. Không viết adapter đổi default |
| Ngày dữ liệu pane | `span.cl-asof` lấy text từ `:scope > .pp-head .pp-asof` hoặc `.ov-head .ov-asof` của pane đang mở | `compact-layout.js` | Có | **Bắt buộc giữ `span.pp-asof` trong `header.pp-head`** dù header bị ẩn. Ngày phải lấy từ chính dữ liệu pane (§42), không lấy ngày build |

### 2.3 Header pane và nhóm mục

| Pattern | Selector / DOM thật | Hiển thị runtime | Dùng chung? |
|---|---|---|---|
| Header pane Tổng quan | `header.ov-head > div > span.ov-k "00 · Toàn cảnh ngành" + h2 "Bản đồ ngành" + p "<câu hỏi>"`. Pane 01 có thêm `a.ov-back[data-ov-go=map] "← Bản đồ ngành"` | **Ẩn** (`html.fs-compact .ov-pane>.ov-head{display:none}`, p ẩn bởi site-tidy) | Lớp CSS chung `sector-frame.css` |
| Header pane Bức tranh | `header.pp-head > div > span.pp-k "01" + h2 + p` + `span.pp-asof "Dữ liệu mới nhất: …"` | **Ẩn**. Riêng `.pp-asof` vẫn được đọc ra `.cl-asof` | `sector-frame.css` dòng 26–28; §42 bắt buộc |
| Section Tổng quan | `section.ov-sec#ov-<id> > header.ov-sh > span.ov-num "0.1" + div > h3 "<câu hỏi>" (+p ẩn)` → card(s) → `details.ov-an.ov-method > summary "Dữ liệu & phương pháp" + div` | Hiện | Dựng bằng `power-overview.js › sec(id,num,q,body,{sub,method})`. **Riêng Điện**; class `.ov-sec/.ov-sh/.ov-num` có CSS trong `Dien/app/power-overview.css`, *không* có trong sector-frame.css. Ngành khác: thẻ gộp có `section.ov-merge` (sector-overview.js) |
| Nhãn nhóm | `h3.pp-grp` (in hoa: NHU CẦU ĐIỆN · HUY ĐỘNG THEO NGUỒN · GIÁ ĐIỆN · KHÍ HẬU · CÔNG SUẤT & QUY HOẠCH) | Hiện | `power-picture.js › grp()`. CSS ở sector-frame |
| Câu hỏi (cụm chart) | `section.pp-panel.pp-q#pp-<id> > header.pp-ph > span.pp-num "1.1" + div > h3 "<câu hỏi>"` → `div.pp-main` (chart chính) → `div.pp-sup1` (phụ) → `div.pp-sup1.pp-more` / `div.grid.two.g2.pp-sup.pp-more` | Hiện. Lưới 2 cột do `compact-layout.js › cells()` gắn `.cl-wide/.cl-cell/.cl-one/.cl-solo` và `.cl-qgrid` trên pane | `power-picture.js › qpanel({id,num,q,main,support,explore})`. **Khuôn §42 cho 16 ngành.** `h3~p` bị ẩn, trừ `p.pf-lead` |
| Mốc công đoạn | `div.pp-stage#mt2-pp-<key>-<in\|make\|out> > span "Sản xuất" + h3 "Sản lượng thủy điện"` (02, 03, 05). Thứ tự đọc: **make → in → out** (Kết quả → Nguyên nhân → Kênh) | Hiện | `power-picture.js` dòng ~696–706 |
| Thanh luồng | `nav.pp-flow > a.pp-flow-s[data-pp-stage] > small "Đầu vào" + b` + `span.pp-flow-ar →` (giữ thứ tự chuỗi giá trị) | **Ẩn** (inline style Dien/index.html) | Có CSS ở sector-frame. Xem issue B2 |

### 2.4 KPI

| Pattern | Selector | Cách dựng | Dùng chung? | Rủi ro |
|---|---|---|---|---|
| Dải tóm tắt pane (đang hiện ở Điện) | `div.tr-recap > button.tr-tile[title="Xem chart: <tên chart>"] > span.tr-k + span.tr-v(<small>đv</small>) + span.tr-s("T11/2026 · <span class=up/dn>±x%</span> so cùng kỳ")` (tối đa 6) | `tab-recap.js`: đọc số từ Chart.js trong pane; tháng so cùng kỳ (12), quý (4), khác so kỳ trước. Bấm thì cuộn tới chart. **Bỏ qua pane đã có `.pp-kpis` hiển thị ≥3 ô** | **Có**, 16/16 đã nạp (Dệt may, Dược, Đường hiện `.pp-kpis` nên không có tr-recap) | Phép so % nằm sẵn trong tab-recap; không thêm phép mới. Đang so **tháng dở** (T12/2026 −69,6%), xem B4 |
| KPI gốc pane | `section.grid.kpis.pp-kpis > div.kpi(.pp-kpi) > div.label.l + div.value.v(#id) + div.delta(.d-good/.d-warn).pp-neutral + div.sub.s` (+ `svg#spk-*` sparkline) | `power-picture.js › kpi()/strip()/strip2()` | CSS chung `tab-recap.css` dòng 21–28 (kiểu Dược) | **Ở Điện bị ẩn toàn bộ** bởi `#pane-mt2 .pp-kpis{display:none}`. 16 ngành không được copy rule này |
| KPI trong 0.2 | `.vt-kpis > div.vt-k > span(label) + b(số<small>đv</small>) + em(kỳ · so sánh)` | `power-overview-visual.js › tech()` | Riêng Điện | Ô "Hệ số công suất (ước)" do UI tự tính. Không port phép tính |
| KPI khối Triển vọng 3.1 | `.ov-q8-k > div > small + b` | `power-overview.js › plan()` | Riêng | — |
| Chu kỳ ngành tóm tắt | `section.pp-cycle-sum > div.cys-k + div.cys-items > div(small, b, span) + button.cys-go "Xem chu kỳ ngành →"` | `power-cycle.js` (chỉ Điện) | 16 ngành có `sector-cycle*.js` nhưng **chưa có** `.pp-cycle-sum` | Chỉ link hoặc read-only kết quả sẵn có (§5.1). Không tạo pha/điểm mới |

### 2.5 Chart card (chuẩn ở mọi pane Điện)

```
div.card.fs-share-host.fs-arr-card.compact-chart-card
    [data-block-id][data-update-kind][data-cadence][data-refresh-status][data-source-ids]
  span.update-badge                (ẩn)
  div.fs-tools[data-full]          > button[data-act=zoom] "Phóng to"
                                   · button[data-act=merge] "Ghép"
                                   · button.fs-share-btn[data-act=share] "Chia sẻ ảnh"   ← share-image.js
  div.chart-title "<chỉ tiêu (đơn vị)>"
                                   + button.chart-info-button.chart-source-action.fs-title-info "ⓘ"
  div.chart-sub "<đơn vị · phạm vi>"
  div#chX[data-ct-type]            > div.ct-switch[data-ct-for]                          ← chart-types.js
                                       > span.ct-period(select[data-ct-cycle], select[data-ct-count])
                                       + span.ct-main(button[data-ct-table] "Bảng", button[data-ct-custom] "Tùy chỉnh")
                                       + span.ct-more(Cột/Cột chồng/Thanh/Đường/Miền, Trục)
                                   > div.ct-canvas > canvas
                                   > div.cts-legend > button[data-ct-series]             (legend bật/tắt)
  details.dtable > summary "Xem bảng dữ liệu" > .tablewrap > table   (có ở pp-card)
  button.fs-arr-handle ⠿ · span.fs-arr-size                          ← chart-arrange.js, hiện khi bật "⇲ Bố cục"
  div.chart-footer > div.chart-card-actions
  div.pw-src "Nguồn: EVN / NSMO"                                     ← power-chart-source.js (16 ngành: chart-source.js)
  ::after "fisc.vn"                                                  ← brand.css:1278 `.card:has(canvas)::after`
```

- **Popover ⓘ nguồn** (`research-sources.js` + `chart-cards.js`):
  - `div#research-source-N.chart-info-panel.source-popover > div.info-heading + p.fs-info-sub`.
  - `div.chart-source-line` gồm: `a.chart-primary-source` · `span "Kỳ …"` · `span "Kiểm …"` · `span "Công bố: tháng"`.
  - `details.chart-source-details > summary "Chi tiết dữ liệu"` chứa: `.refresh-note`, `.source-note.method-note.src`, `details.dtable`.
- **Popover ⓘ AI** (`dashboard-ui.js`): `div#chart-info-N.chart-info-panel` chứa `.chart-insight` ("AI · …").
- **Dùng chung:** toàn bộ chuỗi trên đã có ở 11/16 ngành. Nông nghiệp, Cao su, Phân bón, Hóa chất, Viễn thông không nạp `chart-cards.js`/`dashboard-ui.js`/`chart-arrange.js`/`research-*` (engine riêng). `share-image.js` + `chart-types.js` + watermark thì 16/16 đã có.
- **Rủi ro:** không thêm nút giả cho chart không do `chart-types.js` dựng (SVG, Leaflet, bảng HTML).

### 2.6 Tổng quan 00 · Bản đồ ngành

| Mục | DOM thật | Dựng bằng | Tái sử dụng |
|---|---|---|---|
| 0.1 Sơ đồ hệ thống | `div.card.ov-imap[data-block-id=dien-ov-map]`, bên trong:<br>• `div.vm-ctl`: 3 `button[data-layer=physical\|commercial\|dispatch]` (`i.vm-k-<layer>` + `small` mô tả), `button.vm-reset "Đặt lại"`, `span.vm-per` (kỳ tỷ trọng)<br>• `div.vm-wrap > div.vm-scroll > svg` + `div.vm-pop` + `div.vm-tip`<br>• `div.vm-detail`<br>Sau card là `details.ov-an.ov-method` | `power-overview-visual.js › map()/svgFor()/render()`; node từ `POWER_OVERVIEW.map_nodes` | **Pattern** tái dùng được: 3 lớp, Đặt lại, hover làm nổi, click node mở 0.2, chip mã. **Code** riêng Điện. Ngành khác đang dùng `value-chain.js` (`.value-chain-scroll`): adapter bọc ngoài, không viết lại |
| 0.2 Selector 2 cấp | `div.card.ov-tech.fs-share-host`, bên trong:<br>• `div.vt-sel > button[data-t=coal\|gas\|lng\|hydro\|wind\|solar]` (cấp 1)<br>• `div.vt-body`:<br>  – `div.vt-head > div(b tên + span nguyên liệu) + div.vt-hk(b tỷ trọng)`<br>  – `ol.vt-stages > li > (span.vt-arr →) + button.vt-sg[data-s](.on) > small "01" + b "Nguồn đầu vào" + span phụ đề` (cấp 2)<br>  – `div.vt-kpis > div.vt-k`<br>  – `div.vt-charts > div.vt-chart-i > figure.vz-fig > figcaption + p.vz-take(ẩn) + div.pp-host.vz-host[data-ct-type] + div.source-note.src` + `div.pw-src`<br>  – `div.vt-co > span "Doanh nghiệp" + span.ov-tk` (không link) / `a.ov-tk` (có trang mã, kèm "↗")<br>  – `details.vt-method > summary "Dữ liệu & phương pháp" + dl(dt/dd mỗi khâu) + p(công thức)`<br>Trạng thái lưu ở `?t=&s=` | `power-overview-visual.js › tech()` + `power-overview.js › techSec()`; nội dung `POWER_OVERVIEW.technologies` | **Pattern cốt lõi** cho 0.2 của 16 ngành. Cần một component chung, cấu hình bằng config (cấp 1, cấp 2, KPI tham chiếu chart sẵn có, chip, method). Không có component này trong `assets/`: lead phải xây (R3) |
| 0.3 Năng lực và thực tế | `div.card.ov-genmix`, bên trong:<br>• `div.ov-ctl > button[data-p=m\|q\|ytd\|y]` (Từ đầu năm là mặc định)<br>• `div.ov-bars > div.ov-gbar > div.ov-bar-l + div.ov-bar-t` (3 thanh 100%)<br>• `div.ov-legend > span > i`<br>• `p.ov-note` (ẩn), `div.pw-src` | `power-overview.js` | Pattern tái dùng (thanh chồng 100% đặt cạnh nhau). Chỉ dùng chart và phép tính sẵn có của ngành |
| 0.4 Bản đồ tài sản | `div.card.ov-plantmap`, bên trong:<br>• `div.pm-ctl > div.pm-row`: TRẠNG THÁI, SỞ HỮU, TÌM, THEO MÃ (`.pm-tkrow`)<br>• `div.pm-kpis > div.pm-k`<br>• `div.pm-legend > button.pm-lg-all` + `button.pm-lg-t[data-t]`<br>• `div.pm-maps > figure.pm-mbox[data-r=N\|C\|S]` (Leaflet)<br>• `aside.pm-side`: `.pm-sh`, `.pm-big`, `.pm-sub` ghi chú phạm vi, `p.pm-hint`<br>• `div.pm-reg` | `power-plant-map.js`, `data/power-plants.json` | Riêng Điện. Ngành khác: map sẵn có (Cao su `.leaflet`, Hàng không `aviation-map.js`) hoặc ma trận doanh nghiệp × mắt xích. Không tạo tọa độ |

### 2.7 Tổng quan 01 · Triển vọng

| Mục | DOM thật | Dùng chung? |
|---|---|---|
| Đánh giá ngành | `section#sectorAssessment.sa.card.sa-mode-full`, bên trong:<br>• `div.sa-l > div.sa-h(h2 "Đánh giá ngành" + span.sa-tag.sa-tag-ill "Minh họa") + div.sa-score.sa-neutral(span.sa-ico + div.sa-num + div.sa-st)`<br>• `div.sa-r > div.sa-h(h3 "Luận điểm chính" + div.sa-tools > div.sa-seg Gọn/Đầy đủ) + p.sa-empty + p.sa-legend`<br>Dữ liệu: `data/sector-assessment/<key>.json`; sửa qua `?edit=1` | **Có, 16/16** (`sector-assessment.js`, khóa `data-assessment`). Không tự điền |
| Biến cần theo dõi (16 ngành) | `section.ov-merge.ov-ol-wrap` → `article` gồm `Hàm ý:` … `Kiểm tiếp:` … + `<a href="?sub=…#mt2">Xem chart</a>` | `sector-overview.js` + `<Ngành>/app/outlook-config.js` (`window.SECTOR_OUTLOOK.items[{t,nums,imp,next,link,lab}]`). Điện không dùng mục này |
| 3.1 Mục tiêu (forward) | `div.card.ov-q8`, bên trong:<br>• `div.ov-q8-k` (6 ô)<br>• `h4` + `div.ov-q8-leg`<br>• `div.ov-q8-bars > div.ov-q8-r > span.ov-q8-l + div.ov-q8-t + span.ov-q8-v` (range lo–hi + vạch thực tế `.ov-q8-act`)<br>• `p.ov-cap`, `div.pw-src`, `details.ov-method` | Pattern tái dùng (bar ngang khoảng min–max). Code riêng |
| 3.2 Lịch văn bản | `div.card.ov-tl.ov-pcal > div.ov-pc-col ×2` ("Đã ban hành, 12 tháng gần nhất" / "Sắp tới"). Mỗi cột: `h4 > small (đếm)`, `ol.ov-tl-list > li > span.ov-tl-d (ngày / "từ …" / "—") + div` (nhãn loại, tên, số hiệu + link, chip mã) | Pattern tái dùng. Dữ liệu `data/power-policy.json` + `power-overview.json.releases` |
| **Đánh số** | Điện ghi `3.1/3.2` trong pane `01` (di sản tab "03 Triển vọng" cũ) | **Không copy**: 16 ngành dùng `1.1/1.2/1.3` theo master §4 |

### 2.8 Bức tranh ngành: mô-đun sâu

| Pattern | DOM thật | Ghi chú |
|---|---|---|
| Panel sâu kiểu hồ thủy điện (2.2) | `div#hydro-monitor`, bên trong:<br>• `div.rm-filter > button[data-r=all\|<vùng>]` (bộ lọc đồng bộ)<br>• `div.rm-top > div.rm-col.rm-list-col` (đối tượng) + `div.rm-col.rm-hist-col` (lịch sử)<br>• `div.rm-col.rm-flow-col` (so mức bình thường cùng tháng)<br>• `details.rm-method "Dữ liệu & phương pháp"` | Thứ tự: đối tượng → lịch sử → benchmark → (heatmap 2.3) → phương pháp. Riêng Điện (`power-hydro-monitor.js`) |
| Nested tab | `div.supply-tabs.pane-subtabs.pp-gas-subtabs.subnav > button.tabbtn(.active)#mt2-pp-gas-sub-<k>-tab` + `div.pane-subpane.pp-gas-subpane#mt2-pp-gas-sub-<k>` | `pane-subtabs.js` (dời node, không clone). 11/16 đã nạp |
| Vận hành doanh nghiệp (06) | `div.pp-ctl.pco-group > button[data-g=thermal\|hydro\|solar]` → `div.pco-<g>`, bên trong:<br>• `div.pp-ctl.pco-co > span "Doanh nghiệp" + button <mã>`<br>• `div.cm-host > div.card.pp-card.cm-card[data-no-recap]`<br>• `div.pco-body` | Selector mô hình → doanh nghiệp. `data-no-recap` loại khỏi tr-recap. Riêng Điện |
| Trúng thầu (08) | `div.pp-bids.pq-root` (`../Dau-thau/app/procurement.js` + `data/procurement/loader.js`) | **Không nhân bản** sang ngành không có dữ liệu |
| Chính sách theo cơ chế (07) | `div#power-policy`, bên trong:<br>• `nav#pp-tabs.pp-subnav > button[data-go=plan\|price]` (nhóm kinh tế)<br>• `div.pp-tabpane[data-pane] > aside.pp-toc ol li + div.pp-mods > section.pp-module#pp-m-X-Y[data-mod][data-block-id]`<br>Mỗi module đi theo thứ tự:<br>1. `header.pp-mh > span.pp-code "2.2" + h3.pp-title "<câu hỏi>"`<br>2. `p.pp-concl` (kết luận có số)<br>3. `div.pp-vis > div.pp-data(div.pp-controls + div.viz-block chart) + div.pp-howv > div.pp-strip > span.pp-sstep(.hl) › …` (sơ đồ cơ chế)<br>4. `div.pp-foot > span.pp-chan` (kênh tác động: Doanh thu, IRR…) + `span.pp-sep` + `span.pp-chip.t-potential` (mã)<br>5. `details.research-fold.pp-detail > summary "Giải thích & căn cứ"` gồm: `p.pp-x`, `p.pp-pit "Điều dễ nhầm:"`, "Hàm ý kinh tế:", `div.pp-who > .pp-tier`, `dl.pp-kv`, `div.pp-ref` (bảng), `ul.pp-pols` (văn bản), `div.pp-src` (link nguồn + `b.key-number` ngày kiểm) | `power-policy.js` + `data/power-policy.js`. **Pattern tái dùng** cho cách sắp xếp (câu hỏi → hiệu lực → sơ đồ/chart → kênh → mã → căn cứ). Ngành khác có `sector-legal.js` + `legal-config.js` (4 ngành) và `<x>-policy.js`: chỉ sắp xếp lại nội dung có sẵn, **không viết `pp-concl`/"Hàm ý"/xếp mã mới** |
| Link sang chart | 1) `button.tr-tile[title="Xem chart: …"]` cuộn tới chart.<br>2) `a.ov-more[data-pp-go]` "Xem phân tích chi tiết →" (`goDetail()`; có trong code, runtime Điện không có node nào).<br>3) `a.th-link > small "Xem chart ở …" + b + span` (CSS sector-frame.css:54–55); `link-twin.js` vẽ lại chart tại chỗ và đổi small thành **"Cùng số với …"** (dùng lại `ChartTypes.model`, không copy data) | Điện **không** nạp link-twin.js. 6 ngành (Cảng, Vận tải biển, Hàng không, Sữa, Đường, Hóa chất) đã nạp. Đây là cơ chế "Cùng số với…" chuẩn |
| Nhận định lưu trữ | `.conf-note` / `.signal-line` (có `data-snapshot-at`) trong card được `dashboard-ui.js` dời vào popover ⓘ: `details > summary "Nhận định lưu từ bản chụp dd/mm/yyyy"`. `.chart-insight` ("AI · …") đứng đầu popover. Ví dụ trên Điện: `#chart-info-49` "Chuỗi giá trị", bản chụp 06/10/2026 | **Cơ chế sẵn có** để tách nhận định cũ khỏi dữ liệu hiện hành. Master prompt ghi nhãn "Nhận định lưu trữ · [ngày gốc]", chữ khác: lead quyết dùng nhãn hiện có hay alias (B3). 5 ngành không nạp dashboard-ui.js thì cần adapter |

### 2.9 Responsive và theme (kiểm thực tế)

**390px:**
- `.cl-id` thành lưới 2 cột; `.cl-idsrc` bị ẩn.
- `.ov-nav`/`.pp-nav` một hàng, cuộn ngang.
- `.cl-tools` về dạng static, nằm dưới hàng tab.
- `.vm-scroll` cuộn ngang trong khung.
- Không có tràn ngang trang (`scrollWidth = 390`), chỉ marker Leaflet vượt mép nhưng bị khung cắt.
- `sector-frame.css` @760px: `.pp-kpis` 2 cột, ẩn `.pp-flow-ar`.
- `compact-layout.css` @1100px: lưới câu hỏi về 1 cột.

**Tối:**
- `html[data-theme=dark]`: nền body `rgb(10,10,10)`, chữ `rgb(243,245,255)`, tiêu đề chart màu vàng.
- Rule nút active `#3B4BC8` (compact-layout.css) **không thắng**: đo được `.pp-nav .tabbtn.active` vẫn `#1D2678`.
- **Module chính sách giữ nền trắng `rgb(255,255,255)`**, mục lục và khối con nền tối, mã số `pp-code` chìm (B5).

---

## 3. Issue của Điện KHÔNG được copy

Theo MD Điện mục B, cộng các điểm phát hiện thêm khi render. Đây là issue cần ghi chú, không phải chuẩn để nhân bản, và **không sửa trong task này**.

| # | Issue | Loại | Bằng chứng |
|---|---|---|---|
| B1 | Khối Đánh giá ngành trống ("Minh họa", "Chưa chấm điểm", "Chưa có luận điểm cho kỳ này", không Catalyst) | analyst input | `#sectorAssessment`, `data/sector-assessment/power.json` (`status: illustration`). Giữ trạng thái, không tự điền ở ngành nào |
| B2 | Nội dung có trong DOM nhưng bị ẩn: `#dataBrief` 4 thẻ (`sector-assessment.css:131`); `.pp-kpis` và `.pp-flow` của Bức tranh (style inline `Dien/index.html` dòng 149–152); KPI và tiêu đề sub-tab 04 | hidden | **Rule `#pane-mt2 .pp-kpis{display:none}` quá rộng:** nó ẩn luôn 2 hàng `.pp-kpis.pp-kpis-row` của module Chính sách 2.4 DPPA (hợp đồng DPPA, ngưỡng khách hàng lớn, mái nhà bán dư). `gas-supply.css:20` đã phải vá ngược. **Không dùng selector ẩn diện rộng; không lấy trạng thái ẩn làm chuẩn** |
| B3 | Header pane (`.ov-head`/`.pp-head`), câu hỏi phụ (`h2~p`, `h3~p`), phụ đề sub-tab (`small`) ẩn do `fs-compact` + site-tidy | hiển thị | Xung đột với master §3.1 (pane header `NN · vai trò / tên / câu hỏi`). Xem blocker lead L1 |
| B4 | Tháng dở so với tháng đủ: tr-recap "T12/2026 · −69,6%" (thủy điện −80,0%, than −64,4%, gió & mặt trời −74,4%) | metadata | Do `tab-recap.js` lấy kỳ cuối của chart có tháng dở (`*`). Không nhân bản; ghi trong audit từng ngành nếu cùng hiện tượng |
| B5 | Dark mode: `section.pp-module` nền trắng trong theme tối, tương phản kém; nút sub-tab active không đổi màu nhấn | UI | `pol_D.png` |
| B6 | "31/12/2000" ở 2 KPI độ lệch tiềm năng (05) | display | MD B4 |
| B7 | Capacity Factor > 100% (06 thủy điện); "Công suất" ở 05 thực chất là bức xạ / tiềm năng | metadata | MD B4. Không copy nhãn |
| B8 | Dữ liệu cũ: mưa thực tế 08/12, hồ EVN 09/12, LNG Hải quan T7/2023 (KPI N/A), KPI 06 "—", Trúng thầu TV2 9 mẫu, "Tỷ lệ thắng —" | stale | MD B3 |
| B9 | Phạm vi: thủy điện ≥10 MW (236 nhà máy); 30 nhà máy chưa có tọa độ; khí nội và LNG gộp tỷ trọng | scope | Giữ ghi chú phạm vi như `.pm-sub` |
| B10 | Thiếu độ sâu: gió/mặt trời ở 0.2 không có chart công suất/bức xạ (khâu 02 lặp chart); không có giá than trong nước; 06 gió/mặt trời chỉ 3 mã | depth | Không tạo chart rỗng để "đủ khâu" |
| B11 | Lịch 3.2 nhiều mục "—"/"Chưa có ngày" | forward | Giữ phân loại ngày (xác định / khoảng / chưa có ngày / dự thảo) |
| B12 | Đánh số Triển vọng `3.1/3.2` trong pane `01` | numbering | 16 ngành dùng 1.x |
| B13 | Console 404 `Dien/journal.json` (sector-journal.js) | network | Có sẵn, không do refactor |
| B14 | `.cl-idsrc` (nguồn header) ẩn ở ≤760px | responsive | compact-layout.css |
| B15 | Nhiều text phân tích do Điện tự viết (`pp-concl`, "Hàm ý kinh tế", `p.pp-pit`, `.chart-insight` "AI · …", `vt-method`) | content | Là nội dung riêng Điện; 16 agent **không viết mới** tương đương |

---

## 4. Thành phần dùng chung đã có trong `assets/` / `sector_package` mà 16 ngành đang nạp

Đo bằng grep `src=/href=` trong `<Ngành>/index.html` và `cmp` file `app/`. Mỗi ngành chép riêng vào `<Ngành>/app/`; không ngành nào nạp thẳng từ `../assets/`.

| Nhóm | File (số ngành / 16 nạp) | Bản sao trùng nguồn? | So với Điện |
|---|---|---|---|
| Khung §42 | `sector-frame.css` (16), `sector-overview.js` (16), `sector-assessment.js/.css` (16), `compact-layout.js` (16) / `.css` (16), `tab-recap.js` (16) / `.css` (16), `site-tidy.*` (16), `source-label.js` (16), `chart-lazy.js` (16), `font-system.*` (16), `smooth.*` (16), `sector-boot.js` (16, Điện dùng `dien-boot.js`) | `sector-frame.css` = pkg = Điện. `sector-overview.js`: Điện = 16 ngành nhưng **≠ `scripts/sector_package/`** (nguồn chưa sync, R1). `compact-layout.js` của Điện mới hơn pkg (`ofTop()`, sticky theo `var()`). `tab-recap.js` của Điện có `data-no-recap`, pkg có `.nh-recap` | Đủ |
| Card / chart | `chart-types.js` (16; 9 bản = assets), `share-image.js` (16), `brand.css` (16, watermark), `fin-success-theme.css` (16, = Điện, ≠ assets), `dashboard-ui.css` (16, = assets, ≠ Điện), `sector-standard.css` + `chart-source.js` (16, tương đương `power-chart-source.js`) | | Đủ phần nút / watermark / nguồn |
| Họ research (ⓘ, popover, sắp bố cục, dời node) | `chart-cards.js`, `research-layout.js`, `research-sources.js`, `research-editorial.js`, `dashboard-ui.js`, `chart-arrange.js`, `pane-subtabs.js`, `layout-balance.js`, `table-fold.js`, `motion.js`, `stock-dom.js`, `source-gap.js`, `sector-runtime/content/layout.js`, `data-math.js`, `financial-comparison.js`, `catalyst-board.css`: **11/16** | | **Thiếu ở Nông nghiệp, Cao su, Phân bón, Hóa chất (Xut-clo), Viễn thông** (engine riêng): không có popover ⓘ chuẩn (Nông nghiệp, Viễn thông, Phân bón đo được 0 nút ⓘ hiển thị), không có "Bố cục", không có cơ chế "Nhận định lưu từ bản chụp" |
| Sơ đồ chuỗi | `value-chain.js` (13; thiếu Nông nghiệp, Hóa chất, Viễn thông) | ≠ assets | Điện dùng `power-overview-visual.js`, không phải value-chain |
| Liên kết "Cùng số với…" | `link-twin.js` (6: Cảng, Vận tải biển, Hàng không, Sữa, Đường, Hóa chất) | | Điện không dùng |
| Khác (chỉ ở 16 ngành) | `labels-vi.js` (11), `chart-unfold.js` (11), `price-ticker.js` (7), `outlook-config.js` (7), `sector-legal.js` + `legal-config.js` (4), `pkg-frame/shim/dashboard.js` + `overview.css` (4: Hàng không, Sữa, Bia, Chăn nuôi), `sector-companies.js`, `sector-consensus.js`, `sector-fin-tabs.css` (16) | | — |
| Ticker | `sector-ticker.js`: chỉ Điện + Đường. 15 ngành dùng `price-ticker.js` (`.fsv-ticker`) | | Khác engine, cùng vai trò |

**Đo runtime tab Bức tranh (`survey.json`), số node hiển thị:**
- Hàng `.pp-nav` hiện ở 16/16.
- `.pp-head` có trong DOM ở 16/16 và đều ẩn (như Điện).
- `.tr-recap` hiện ở 13/16. Không có ở Dệt may, Dược, Đường; các ngành này đang hiện `.pp-kpis`.
- `.pp-panel.pp-q` + `.pp-num`: có ở 15/16. **Phân bón dùng `.pp-num` nhưng không có `.pp-q`. Dược có `.pp-q` nhưng 0 node hiện ở pane đầu.**
- `.pp-grp` chỉ có ở Vận tải biển, Hàng không, Cá tra, Đường.
- `.pp-cycle-sum`: chỉ Điện.
- Dải `.cl-id`: 16/16 trừ **Viễn thông = 0**.

**Đo runtime tab Tổng quan:**
- 16/16 đã đúng `00 Bản đồ ngành | 01 Triển vọng`.
- Chỉ Nông nghiệp, Cao su, Phân bón, Hóa chất có `.ov-num` (0.x).
- Các ngành còn lại có section gộp `.ov-merge` **không đánh số**, hoặc không có section.
- **Không ngành nào có selector 2 cấp kiểu `.vt-sel` / `.vt-stages`, `.vm-ctl` 3 lớp luồng, hay `details.ov-method` "Dữ liệu & phương pháp"** (trừ Bia: 2 details).
- Không tìm thấy khối Triển vọng hiển thị ở Cá tra, Tôm, Bia qua selector `.ov-pane` / `.pane-subpane` (cấu trúc khác, agent ngành kiểm lại).

**Khác biệt cần lớp dùng chung mới bù vào** (lead xây trong phạm vi được phép, không sửa `scripts/sector_package/`):

| # | Thành phần | Chi tiết |
|---|---|---|
| 1 | Section Tổng quan | `ov-sec` / `ov-sh` / `ov-num` / `ov-method`. CSS hiện chỉ ở `Dien/app/power-overview.css`. Cần bản chung cho 16 ngành |
| 2 | Component selector 2 cấp cho 0.2 | Kiểu `vt-*`, chạy theo config, tham chiếu chart / KPI sẵn có bằng id |
| 3 | Bộ điều khiển lớp luồng cho sơ đồ 0.1 | `vm-ctl` + `vm-reset`, bọc quanh `value-chain.js` / SVG sẵn có |
| 4 | Adapter popover ⓘ / nhận định lưu | Cho 5 ngành không nạp họ research |
| 5 | Link "Xem chart" / "Cùng số với" | Dùng `a.th-link` + `link-twin.js` (đã có), không tự viết copy chart |

---

## 5. Rủi ro và blocker cho lead

- **L1 (blocker hiển thị):** master §3.1 yêu cầu header pane và câu hỏi hiển thị, trong khi quyết định người dùng 26/11 (site-tidy) và 01/12 (compact) đang ẩn chúng ở mọi ngành, kể cả Điện. Điện là chuẩn, và đang ẩn. Đề xuất:
  - Chuẩn hóa **DOM** (`header.pp-head` đủ `pp-k`/`h2`/`p`/`pp-asof`; `ov-head` + `ov-k`/`h2`/`p`) ở mọi pane.
  - **Giữ hiển thị theo CSS chung hiện tại.** Không tự bật lại riêng từng ngành; cần người dùng quyết.
- **R1:** nguồn gốc lớp khung ở `scripts/sector_package/` (cấm sửa), sync bằng `scripts/sync_*.py`, nhưng `sector-overview.js` deploy đang lệch nguồn. Nếu ai chạy sync, thay đổi trong `<Ngành>/app/` sẽ bị ghi đè hoặc lùi bản.
  - Lớp mới nên là file riêng (ví dụ `assets/sector-presentation.*`, hoặc nguồn ở `scripts/sector_presentation/`) chép vào `<Ngành>/app/`.
  - Không sửa các file sync-managed trong `<Ngành>/app/`.
- **R2:** class trùng tên khác nghĩa: `.pp-kpis` / `.pp-flow` (frame) với `.pp-kpis-row` / `.pp-flow` (power-policy CSS); `.pp-*` của sector-frame dùng tiền tố `html body`. Lớp mới nên dùng tiền tố riêng (ví dụ `sp-`) hoặc scope chặt.
- **R3:** 0.1 và 0.2 của Điện là code riêng gắn dữ liệu Điện. Không port phép tính (hệ số công suất ước, tỷ trọng từ đầu năm). Component chung chỉ được *tham chiếu* chart / KPI sẵn có của ngành, không tính số mới.
- **R4:** `cl-period` chỉ tác động `select[data-ct-count]` của `chart-types.js`. Engine riêng (Phân bón, Cao su, Viễn thông, `pkg-frame`) có thể không có select này, khi đó bộ chọn tự ẩn. Không viết adapter đổi default.
- **R5:** `tab-recap.js` tự tính % so kỳ (đã có sẵn). Không thêm ô hay phép so mới. Nó tự bỏ pane có `.pp-kpis` hiển thị ≥3 ô, nên việc đổi hiển thị `.pp-kpis` sẽ làm tr-recap xuất hiện hoặc biến mất. Cần kiểm trước/sau.
- **R6:** `scripts/check_sector_frame.py` còn assert 4 tab lớn (TABS), lệch runtime 6 tab. Dùng làm tham khảo, không làm tiêu chí PASS duy nhất.
- **R7:** route: Điện `?section=`, 16 ngành `?sub=` (Viễn thông `?section=`). Giữ nguyên, chỉ thêm alias nếu cần.
