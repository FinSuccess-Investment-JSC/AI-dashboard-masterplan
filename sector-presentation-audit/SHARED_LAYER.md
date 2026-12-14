# SHARED_LAYER — lớp trình bày dùng chung cho 16 ngành (Phase B)

Trạng thái: 14/12/2026. Chủ sở hữu duy nhất: lead architect. Agent ngành **không sửa** `sector-present.css/.js`. Cần thêm tính năng thì báo lead.

Lớp này là "DESIGN.md chung" cho 16 agent ngành. Nó bổ sung đúng các phần mà `POWER_REFERENCE_SPEC.md` §4 ghi là còn thiếu:
- mục đánh số ở Tổng quan (Điện dùng `.ov-sec`, CSS chỉ có trong `Dien/app/power-overview.css`);
- selector 2 cấp kiểu 0.2 của Điện (`.vt-sel` / `.vt-stages`);
- ô số tham chiếu;
- link "Xem ở Bức tranh ngành ›" và "Cùng số với …";
- khối "Nhận định lưu trữ · ngày gốc";
- khối gập "Dữ liệu & phương pháp".

Mọi phần đã có sẵn trong khung §42 thì **dùng lại, không bọc thêm**. Xem mục 3.

---

## 0. Quyết định của lead cho blocker L1 (header pane bị ẩn)

- **Giữ nguyên** `header.pp-head`, `header.ov-head` và `span.pp-asof` của trang. Chúng vẫn bị ẩn theo `fs-compact` (01/12) và `site-tidy` (26/11). Không bật lại, không sửa CSS chung.
- **Lý do:** đây là quyết định trước đây của người dùng. Ngoài ra `span.pp-asof` đang cấp ngày cho `.cl-asof` trên hàng tab con.
- **Đầu pane hiển thị theo master §3.1:** dùng `.sp-head` mới, chỉ có một dòng `NN · vai trò` + **câu hỏi kinh tế trung tính** (`h2.sp-q`).
  - Không lặp tên pane, vì tên đã có trên hàng tab con. Như vậy không trái với "bỏ tiêu đề lặp" (01/12).
  - Không có dòng phụ hay chú thích dưới câu hỏi, đúng `DASHBOARD_WORKFLOW.md` §38 ("mục mới đừng viết dòng phụ").
- **Ngày dữ liệu:** dòng "Dữ liệu mới nhất" vẫn do `.cl-asof` hiển thị như hiện nay.
  - Chỉ khai `asofFrom` khi pane **không** có `.pp-asof`. Nếu có thì sẽ bị lặp ngày.
  - Ngày phải lấy từ một node có sẵn trên trang (không gõ tay).
- **Câu hỏi phụ của từng mục** (`h3~p` trong `.pp-ph`) vẫn ẩn như cũ. Không viết dòng phụ mới.

## 1. File và cách nạp

| File | Vị trí | Ghi chú |
|---|---|---|
| `sector-present.css` | bản gốc `assets/`; bản chép **đã có sẵn** trong `<Ngành>/app/` (16 ngành) | Chép nguyên văn. Không sửa trong `<Ngành>/app/` |
| `sector-present.js` | như trên | Không có dữ liệu. Không chạy gì nếu trang không khai báo |
| `sector-present-config.js` | **agent ngành tự tạo** trong `<Ngành>/app/` | Chỉ chứa `window.SP_CONFIG = {...}`: selector CSS, nhãn, câu hỏi. **Không chứa số liệu** |

**Thẻ nạp** (agent ngành tự thêm vào `<Ngành>/index.html`; đường dẫn tương đối `app/…`; `?v=` = 12 ký tự đầu sha256 nội dung file, theo quy ước hiện có):

```html
<!-- trong <head>, SAU dòng app/compact-layout.css và app/tab-recap.css (để thắng cùng độ ưu tiên) -->
<link rel="stylesheet" href="app/sector-present.css?v=<sha12>">
<!-- cuối <body>, SAU app/compact-layout.js; config đứng trước -->
<script src="app/sector-present-config.js?v=<sha12>" defer></script>
<script src="app/sector-present.js?v=<sha12>" defer></script>
```

Hash hiện tại: CSS `3f5724d7b2ed`, JS `e21a56dad8e9`. Tính lại bằng lệnh `sha256sum app/sector-present.* | cut -c1-12`.

**Thời điểm chạy**
- Chạy qua `SectorBoot.add(2050)`, tức sau mọi engine dựng bố cục và **trước** `compact-layout` (2100) và `tab-recap` (2300). Nhờ vậy lưới 2 cột và hàng ô số tóm tắt tính trên bố cục mới.
- Chờ `sector-overview.js` gộp thẻ phụ xong (`html[data-ov-two]`, tối đa 6 giây) rồi mới dời node.
- Chạy lại, không nhân bản: khi có `sector:ready`, `load` (+0,3 s, +1,6 s, +4,2 s) và mỗi lần bấm `.majortabbtn` / `.tabbtn`.
- Lần nào cũng kiểm DOM theo `id`. Vì vậy pane bị engine dựng lại (ví dụ Triển vọng của `sector-overview.js` đổ lại khi mở) sẽ được dựng khung lại.

## 2. API `window.SP_CONFIG`

**Quy ước chung**
- Mọi giá trị là chuỗi selector CSS trỏ tới **node đã có trên trang lúc chạy**. Ưu tiên `#id`; khi cần dùng `#paneId … :nth-child()`.
- Vị trí đặt khung mới: một trong bốn khóa `into` (append), `prepend`, `before`, `after`.
- Thứ tự áp dụng: `heads → sections → groups → kpis → selectors → links → methods → archives → cards`. Vì `sections` chạy trước, `kpis`/`selectors` có thể đặt `into: '#<id mục> .sp-body'`.

```js
window.SP_CONFIG = {
  // 1 · Đầu pane (mỗi pane một lần). k = "NN · vai trò"; q = câu hỏi trung tính (dạng câu hỏi, không khẳng định).
  heads: [{pane: '#of-mt2-volume', k: '01 · Toàn ngành', q: 'Hàng qua cảng đang tăng hay giảm so với cùng kỳ?',
           back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'},     // tùy chọn: link ngược Bản đồ ngành
           asofFrom: '#x .asof'}],                                  // tùy chọn: CHỈ khi pane không có .pp-asof

  // 2 · Nhãn nhóm chỉ báo, chèn ngay trước node. Nhãn theo master §5.2:
  // SẢN XUẤT/KHAI THÁC · ĐẦU VÀO · NHU CẦU · NGUỒN CUNG · ĐỊNH GIÁ · ĐẦU RA · CẠNH TRANH · HIỆU QUẢ · TIẾP CẬN THỊ TRƯỜNG
  groups: [{before: '#cg-q-trade', label: 'Nhu cầu'}],

  // 3 · Mục đánh số (Tổng quan 0.1–0.4; Triển vọng 1.1–1.3). DỜI node có sẵn vào mục (không clone).
  //    Không khai vị trí thì mục đứng đúng chỗ node đầu tiên.
  sections: [{id: 'sp-xx-02', after: '#of-mt1-map > .of-body', num: '0.2', role: 'Chuỗi giá trị theo phân khúc',
              q: 'Mỗi phân khúc kiếm tiền ở chặng nào?',
              move: ['#node-a', '#node-b'],          // tùy chọn: node đang nằm ở CHÍNH tab này
              grid2: false,                          // tùy chọn: lưới 2 cột đều (≤1100px thành 1 cột)
              links: [{href: '?sub=tariff#mt2', target: '#cg-q-x', text: 'Xem ở Bức tranh ngành › 02 Giá bốc xếp'}],
              method: ['#ghi-chu-phuong-phap'], methodOpen: true}],   // dời vào khối gập "Dữ liệu & phương pháp"

  // 4 · Ô số tham chiếu: chép CHỮ đang hiển thị của ô số/nhãn có sẵn. Không thấy node nguồn → ô không hiện.
  kpis: [{id: 'sp-xx-11k', into: '#sp-xx-11 .sp-body', items: [
    {k: 'Xuất nhập khẩu hàng hóa',                                     // nhãn: chép đúng nhãn gốc
     from: '#of-mt2-volume .pp-kpis > .kpi:nth-child(1) .value',       // bắt buộc: giá trị (kèm đơn vị nếu node gốc có)
     perFrom: '#of-mt2-volume .pp-kpis > .kpi:nth-child(1) .sub',      // kỳ / so sánh: đọc từ node gốc, không gõ tay
     href: '?sub=volume#mt2', target: '#cg-q-trade'}]}],               // bấm → mở tab con + cuộn tới chart (hoặc go:'#id' trong cùng pane)

  // 5 · Selector 2 cấp (0.2): phân khúc → chặng kinh tế. Mỗi chặng: câu hỏi, ô số, slot chart, phương pháp.
  selectors: [{id: 'sp-xx-sel', into: '#sp-xx-02 .sp-body', label: 'Phân khúc', param: null, segments: [
    {key: 'box', label: 'Container', name: 'Container', note: '<nhãn sơ đồ có căn cứ>',
     tickers: [{t: 'GMD', href: '<href y như chip mã đang có trên trang>'}],   // chỉ mã đã có trong nội dung ngành
     stages: [
       {key: 'in', role: '01 · Nhu cầu', label: 'Xuất nhập khẩu', sub: '', q: 'Xuất nhập khẩu tăng hay chững?',
        kpis: [/* như mục 4 */],
        slots: [
          {twin: 'chTrade', where: 'Bức tranh ngành › 01 Toàn ngành', href: '?sub=volume#mt2', target: '#cg-q-trade'},
          {href: '?sub=tariff#mt2', target: '#id', text: 'Xem ở Bức tranh ngành › 02 …'},
          {move: '#node-cua-tab-nay'}],
        method: ['#ghi-chu-co-san']}]}]}],

  links:    [{id: 'sp-l1', after: '#node', href: '?sub=x#mt2', target: '#id', text: 'Xem ở Bức tranh ngành › 0N …'}],
  methods:  [{wrap: ['#note1', '#note2'], open: true, label: 'Dữ liệu & phương pháp'}],
  archives: [{wrap: ['#nhan-dinh-cu'], date: '06/10/2026', source: 'AI · bản chụp', open: true}],
  cards:    [{el: '#khoi-svg-engine', wide: false}]
};
```

Ghi chú từng loại slot trong `selectors`:
- **`twin`:** id phần tử chart (host có `data-ct-type`) mà `ChartTypes.model(id)` trả về model. Lớp sẽ:
  - vẽ lại **chính model đó**, theo cùng cơ chế `link-twin.js`: chép model khi chạy, không ra file, không đổi default kỳ/series;
  - chép dòng nguồn `.pw-src` / `.chart-source-line` của thẻ gốc;
  - ghi "Cùng số với `<where>`";
  - chỉ vẽ khi chặng đang mở;
  - nếu chưa có model (chart Chart.js thuần, SVG, Leaflet) thì không vẽ, slot chỉ còn link. Vì vậy **luôn khai `href` cho slot twin**.
- **`href`:** chỉ là link.
- **`move`:** chỉ dùng cho node vốn nằm ở **chính tab Tổng quan**. Không dời chart ra khỏi Bức tranh ngành.

**Hàm JS**
- `SectorPresent.report()` → danh sách thao tác chưa áp được (node mốc / node nguồn không thấy). **Phải bằng `[]` trước khi báo xong.**
- `SectorPresent.refresh()`: áp lại cấu hình.
- `SectorPresent.go(href, target)`: mở tab lớn → tab con → tab lồng → chặng selector → `details` chứa `target` bằng chính nút của trang, cuộn tới và nháy viền. Không mở được thì đi theo `href` (tải lại trang với route cũ).
- `SectorPresent.version` = `2026-12-14`.

**Markup viết sẵn (trang HTML tĩnh, không cần config)**
- CSS và hành vi (chuyển tab selector, link, chép chữ ô số, tóm tắt khối gập) gắn theo lớp và thuộc tính, nên viết thẳng HTML cũng chạy:
  - `.sp-head > span.sp-k + h2.sp-q`
  - `h3.sp-grp`
  - `section.sp-sec > div.sp-sh(span.sp-num + div > span.sp-role + h3) + div.sp-body`
  - `div.sp-kpis > a.sp-kpi[href][data-sp-target] > span.sp-kpi-k + span.sp-kpi-v > span[data-sp-from] …`
  - `a.sp-link[href][data-sp-target]`
  - `details.sp-method > summary + div.sp-fold`
  - `details.sp-archive[data-sp-date] > summary + div.sp-fold`
  - `ol.sp-tl > li > span.sp-tl-d + div` (+ `span.sp-tl-kind` chép đúng chữ loại ngày gốc)
  - `.sp-map` (khung cuộn riêng cho bản đồ/sơ đồ rộng)
  - `.sp-card`
- Selector viết tay phải theo đúng cấu trúc mà JS dựng: `.sp-sel > .sp-l1 > button[data-sp-seg]` + `.sp-seg[data-sp-seg] > .sp-l2 button[data-sp-stage] + .sp-stage[data-sp-stage]`.

## 3. Dùng lại cái đã có (không bọc .sp)

| Việc | Dùng | Ghi chú |
|---|---|---|
| Câu hỏi đánh số ở **Bức tranh** | `section.pp-panel.pp-q#<id> > header.pp-ph > span.pp-num "1.1" + div > h3` → `div.pp-main` → `div.pp-sup1` → `div.pp-sup1.pp-more` | `compact-layout.js` tự xếp lưới 2 cột. 15/16 ngành đã có. Agent chỉ sửa nhãn/số trong code trình bày của ngành, giữ id cũ |
| Mốc công đoạn | `div.pp-stage > span + h3` | sector-frame.css |
| Hàng ô số tóm tắt đầu pane | `tab-recap.js` (`.tr-recap`) | Tự sinh. Không thêm phép so. `.sp-kpis` **không** làm tab-recap tắt (chỉ `.pp-kpis` ≥3 ô mới làm) |
| Bộ chọn số kỳ | `.cl-period` (compact-layout) | Không viết adapter đổi default |
| Tab Chính sách nổi bật | `.cl-policy` tự gắn | — |
| Tab lồng | `pane-subtabs.js` (11/16) | Dời node, không clone |
| "Cùng số với …" bằng thẻ dẫn | `a.th-link > small "Xem chart ở …" + b + span` + `link-twin.js` (Cảng, Vận tải biển, Hàng không, Sữa, Đường, Hóa chất) | Ngành khác dùng slot `twin` hoặc `.sp-link`. **Chữ `.sp-link` không được bắt đầu bằng "Xem chart ở"**, nếu không link-twin.js sẽ biến nó thành bản vẽ lại |
| Nhận định AI lưu trong popover ⓘ | `dashboard-ui.js` (`details` "Nhận định lưu từ bản chụp dd/mm/yyyy") | Giữ nguyên ở ngành đã có. `.sp-archive` chỉ dùng cho nhận định cũ đang **nằm ngoài** popover (thẻ luận điểm cũ, đoạn chữ trong card) hoặc ở 5 ngành không nạp dashboard-ui.js |
| Đánh giá ngành | `#sectorAssessment` | Không đụng, không điền |

## 4. Quy tắc bảo toàn (bắt buộc với mọi agent ngành)

1. **Dời, không nhân bản.**
   - `move` / `wrap` dùng `append` lên node thật.
   - Không `cloneNode` node chứa số, không copy HTML số vào config.
   - Không dời chart ra khỏi Bức tranh ngành. Tổng quan tham chiếu chart Bức tranh bằng `twin` hoặc link.
2. **Không sinh số.**
   - Ô số chỉ chép chữ từ node gốc (`from`, `perFrom`). Không tự gõ giá trị, kỳ, % hay "—".
   - Node gốc không có thì ô số ẩn và hiện trong `report()`. Khi đó sửa selector hoặc bỏ ô, không tạo ô rỗng.
3. **Không tạo khung rỗng.**
   - Phân khúc hay chặng không có chart/số sẵn có thì **không khai**. Ghi backlog trong báo cáo ngành.
   - Selector chỉ một phân khúc thì không hiện hàng cấp 1. Chỉ một chặng thì không hiện hàng cấp 2.
4. **Chữ.**
   - Câu hỏi dạng hỏi, trung tính, không khẳng định.
   - Không nhận định, catalyst, điểm số, Buy/Sell.
   - Không gọi sản lượng là tiêu thụ, kim ngạch là doanh thu… (master §3.2).
   - Nhãn ô số, tên chỉ tiêu chép đúng nhãn gốc.
   - `note` của phân khúc chỉ là nhãn sơ đồ có căn cứ trong code/tài liệu.
5. **Không đổi route.**
   - `href` dùng đúng route cũ của ngành: `?sub=<khóa>#mtN`; Viễn thông `?section=`; `?ov=` cho Tổng quan khi engine dùng.
   - `param` của selector để `null` (mặc định), trừ khi lead duyệt.
6. **Hiển thị.**
   - Không bật module/khối đang ẩn có chủ đích. Không ẩn thêm gì.
   - `methods` / `archives` giữ trạng thái gốc: nội dung đang hiện thì `open: true`; nội dung vốn đã gập thì `open: false`.
   - Không gập dòng nguồn (`.pw-src`, `.source-note`, `.chart-source-line`), ghi chú phạm vi, cảnh báo dữ liệu.
7. **Không sửa** `sector-present.*`, file sync-managed (`sector-frame.css`, `sector-overview.js`, `compact-layout.*`, `tab-recap.*`, `site-tidy.*` …), `Dien/`, `data/`, `scripts/`, file `*data*.js`.
8. Theme: chỉ dùng lớp `.sp-*`. Không viết CSS màu riêng cho ngành trong config. Cần biến thể mới thì báo lead.

## 5. Checklist agent ngành

1. Đọc `POWER_REFERENCE_SPEC.md`, mục ngành trong master §7 và MD 16 ngành. Đối chiếu inventory baseline của ngành (`sector-presentation-audit/baseline`).
2. Liệt kê id pane, sub-key, id chart host (`[data-ct-type][id]` có `ChartTypes.model`), selector ô số. Đo trên **trang render** (`?lazy=0`) vì `research-layout.js` dựng lại tab lúc chạy.
3. Viết `app/sector-present-config.js`, rồi thêm 3 thẻ nạp vào `index.html` theo mục 1.
4. Render bằng Playwright cổng được giao, 1440px và 390px, sáng và tối (`localStorage.fs_theme_v1='dark'`). Ép `content-visibility:visible`, cuộn hết trang. Kiểm:
   - `SectorPresent.report()` = `[]`;
   - không có lỗi console mới so với baseline (404 `journal.json` có sẵn từ trước);
   - `document.documentElement.scrollWidth - innerWidth = 0` ở 390px;
   - `Object.keys(Chart.instances).length` = baseline + số twin đang mở;
   - mọi chart / ô số / bảng / ghi chú baseline vẫn còn và truy cập được;
   - các giá trị chữ `.pp-kpis .value` giống hệt baseline;
   - bấm từng chặng / ô số / link: mở đúng tab con, cuộn tới đúng chart; Back không vỡ;
   - deep-link cũ `?sub=…#mt2` vẫn mở đúng pane.
5. Ghi vào báo cáo ngành: các khối đã đổi, cấu hình dùng, backlog (slot không có dữ liệu), issue mới phát hiện (phân loại theo master §8). Chỗ chưa kiểm được ghi `NOT_VERIFIED`.

## 6. Pilot (14/12/2026)

**Cách làm**
- Chép `Cang-bien/`, `Sua/`, `assets/` sang thư mục nháp `C:/Users/bomap/AppData/Local/Temp/claude/s/300396080520/scratchpad/sp-pilot/`.
- Server phủ lớp (`sp-tools/serve.py`):
  - cổng 8975: `/Cang-bien/`, `/Sua/`, `/assets/` lấy từ bản nháp, còn lại lấy từ worktree (chỉ đọc);
  - cổng 8976: worktree gốc làm baseline.
- Thêm thẻ nạp và `sp-config.js` thử **chỉ trong bản nháp**. `Cang-bien/` và `Sua/` thật không bị sửa.

**Cấu hình thử**

| | Cảng biển | Sữa |
|---|---|---|
| `heads` | 2 (01 Toàn ngành, 02 Giá bốc xếp kèm link ngược) | 1 |
| `groups` | 1 | 2 |
| `sections` | 0.2 + 1.1 | 1.1 |
| `kpis` | 1.1: 3 ô trỏ Bức tranh + 1 ô cố ý trỏ node không tồn tại | 1.1: 2 ô |
| `selectors` | Container (3 chặng, 4 twin) / Giá bốc xếp (link) | Sữa tươi (3 chặng) / Sữa bột (2 chặng), 5 twin |
| Khối gập | `archives` (thử cơ chế) | `methods` (thử cơ chế) |

**Kết quả (Playwright, sáng/tối × 1440/390, 8 lượt)**

| Kiểm | Cảng biển | Sữa |
|---|---|---|
| Lớp chạy, khung dựng đủ | ✓ (`report()` chỉ còn ô thử cố ý sai → ô đó ẩn, không tạo ô rỗng) | ✓ `report()=[]` |
| Chart instance (baseline → pilot) | 81 → 82 (+1 twin chặng đang mở) | 56 → 57 (+1) |
| Host chart gốc / `ChartTypes.model` | 18/18 còn nguyên | 25/25 |
| Chữ 13 ô `.pp-kpis` | giống hệt baseline | 8/8 giống hệt |
| `.pp-panel.pp-q`, `.card` | 30 / 113, giống baseline | 24 / 66 |
| Đổi chặng / phân khúc | ✓ (canvas twin vẽ khi mở chặng) | ✓ |
| Ô số 1.1 → Bức tranh | ✓ mở `#mt2` + tab con 01 + cuộn, nháy viền `#cg-q-trade` | ✓ `#rf-q-output`; Back về `?ov=outlook#mt1` |
| Tràn ngang 390px | 0 | 0 |
| Lỗi console | chỉ 404 `journal.json` (có sẵn ở baseline) | như Cảng |
| Không khai SP_CONFIG (file vẫn nạp) | DOM `#pane-mt1/#pane-mt2` trùng baseline (số node, chữ ký class); không gọi lại FsCompact | trùng baseline |

**Lỗi tìm thấy trong pilot và đã sửa trong lớp**
1. Theme làm hỏng kiểu của khung mới:
   - `sector-base.css` cho mọi `header` nền mờ và dính.
   - `fin-success-theme.css` cho `.majorpane h2` nền dạ quang và padding `!important`.
   - Theme tối ép màu h1–h4.
   - Cách sửa: khung `.sp` dùng `div`, kèm luật chặn có độ ưu tiên hai id.
2. `sector-overview.js` đổ lại pane Triển vọng mỗi lần mở, làm mất mục 1.1. Cách sửa: áp lại theo `id` ở mỗi lượt.
3. Ô số dính chữ ("126,4tỷ USD"). Cách sửa: chèn khoảng trắng ở ranh giới `small` / `.unit` / khối.
4. Tiêu đề twin dính "ⓘ". Cách sửa: bỏ chữ của nút khi chép tiêu đề.
5. Ở 390px giá trị ô số bị cắt "…". Cách sửa: cho xuống dòng.

**Ảnh** (nháp, không bền): `sp-tools/shots/` gồm `Cang-bien-sel-*.png`, `Cang-bien-11-*.png`, `Cang-bien-mt2-*.png`, `Sua-sel*.png`.

**Giới hạn còn lại** (agent ngành cần biết)
- Twin hiện lại thanh "Chu kỳ / Số kỳ" riêng của chart, do bản vẽ lại nằm ngoài pane có `.cl-has-period`. Thanh vẫn hoạt động thật và default giữ như chart gốc.
- Twin chỉ dùng được với chart `ChartTypes`. Chart Chart.js thuần, SVG, Leaflet, bảng HTML thì dùng link.
- Nút ngành không nạp `chart-types.js` trong pane (Phân bón, Cao su, Viễn thông, `pkg-frame`) thì kiểm `ChartTypes.model(id)` trước khi khai `twin`.
- Selector viết bằng selector CSS vị trí (`:nth-child`) sẽ vỡ nếu engine đổi thứ tự ô. Ưu tiên `#id`. Mọi chỗ vỡ đều hiện trong `report()`.
- Bộ điều khiển lớp luồng cho sơ đồ 0.1 (kiểu `.vm-ctl` 3 lớp của Điện) **chưa cung cấp**. Sơ đồ `value-chain.js` không có thuộc tính lớp cho từng node, và gán lớp là tạo quan hệ mới. Ngành nào sơ đồ đã có lớp sẵn thì báo lead.
