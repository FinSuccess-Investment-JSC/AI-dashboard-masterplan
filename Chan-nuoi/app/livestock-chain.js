/* Chăn nuôi heo · Bản đồ chuỗi giá trị đa tầng (Multi-layer Industry Value Chain Map) + Corporate Value Chain Footprint (03/12/2026).
   Thay sơ đồ ValueChain.draw cũ (người dùng giao thiết kế lại). Chỉ trực quan hóa cấu trúc ngành; không KPI, không chart số liệu.
   · Lưới CSS 3 vùng 30/35/35 (Upstream · Midstream · Downstream) + lớp SVG phủ vẽ đường nối, tính từ bounding box thực của node,
     vẽ lại khi đổi kích thước (ResizeObserver). Không hardcode tọa độ.
   · Mã cổ phiếu trên sơ đồ và thanh Footprint đọc từ window.LIVESTOCK_DATA.footprint (data/livestock/footprint.json: phạm vi tham gia
     từng công đoạn kèm tài liệu gốc). Chỉ ghi "tham gia" khi có tài liệu; chưa xác minh hiển thị riêng.
   · Tương tác: rê node → sáng dòng sản phẩm liên quan; rê/bấm mã → sáng mắt xích doanh nghiệp tham gia + thanh Footprint;
     điểm sáng chạy theo dòng chỉ khi rê (tắt khi prefers-reduced-motion); toàn màn hình; bố cục dọc trên điện thoại.
   Tooltip chỉ dùng số đã xác minh (VCBS 11/05/2023, giá heo ngày, nhập khẩu HS 0203 của Bộ Công Thương). */
(() => {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const C = {up: '#45858D', feed: '#B08B43', mid: '#54845E', down: '#626BA5', imp: '#AD737C', flow: '#82909E'};
const STAGES = [['ingredient', 'Nguyên liệu', C.up], ['feed', 'Thức ăn', C.feed], ['breed', 'Con giống', C.up], ['farm', 'Chăn nuôi', C.mid], ['slaughter', 'Giết mổ', C.down], ['process', 'Chế biến', C.down], ['distribution', 'Phân phối', C.down]];
const STATUS = {direct: 'Hoạt động trực tiếp', subsidiary: 'Qua công ty con', affiliate: 'Liên kết, thuê ngoài hoặc kênh liên quan', none: 'Không tham gia', unverified: 'Chưa xác minh'};
const ACTIVE = new Set(['direct', 'subsidiary', 'affiliate']);
// công đoạn của doanh nghiệp → các node sáng trên sơ đồ
const STAGE_NODES = {ingredient: ['ing_corn', 'ing_soy', 'ing_add'], feed: ['feed'], breed: ['breed'], farm: ['farm_ind'], slaughter: ['ind_slaughter'], process: ['ind_pack', 'ind_processed'], distribution: ['ind_channels']};
const PARENT = {ing_corn: 'ing', ing_soy: 'ing', ing_add: 'ing', trad_hog: 'trad', trad_trader: 'trad', trad_slaughter: 'trad', trad_hot: 'trad', trad_market: 'trad',
  ind_hog: 'ind', ind_slaughter: 'ind', ind_fillet: 'ind', ind_pack: 'ind', ind_fresh: 'ind', ind_processed: 'ind', ind_channels: 'ind'};
// Cạnh vẽ bằng SVG: a→b, cạnh gắn (as, bs) = mặt node ra/vào (r,l,t,b); f = vị trí làn trong khoảng trống; pa/pb = điểm neo dọc theo mặt;
// dot = chấm nối tại điểm rẽ nhánh (start) hoặc hội tụ (end). dash = nét đứt (nhập khẩu).
const DRAWN = [
  {id: 'ing_corn>feed', a: 'ing_corn', b: 'feed', as: 'b', bs: 't', c: C.up, f: .5, dot: 'end'},
  {id: 'ing_soy>feed', a: 'ing_soy', b: 'feed', as: 'b', bs: 't', c: C.up, f: .5, dot: 'end'},
  {id: 'ing_add>feed', a: 'ing_add', b: 'feed', as: 'b', bs: 't', c: C.up, f: .5, dot: 'end'},
  {id: 'feed>farm_ind', a: 'feed', b: 'farm_ind', as: 'r', bs: 'l', c: C.feed, f: .64, pb: .2, dot: 'start'},
  {id: 'feed>farm_hh', a: 'feed', b: 'farm_hh', as: 'r', bs: 'l', c: C.feed, f: .64, pb: .2},
  {id: 'breed>farm_ind', a: 'breed', b: 'farm_ind', as: 'r', bs: 'l', c: C.up, f: .44, pb: .5, dot: 'start'},
  {id: 'breed>farm_hh', a: 'breed', b: 'farm_hh', as: 'r', bs: 'l', c: C.up, f: .44, pb: .5},
  {id: 'vet>farm_ind', a: 'vet', b: 'farm_ind', as: 'r', bs: 'l', c: C.up, f: .24, pb: .8, dot: 'start'},
  {id: 'vet>farm_hh', a: 'vet', b: 'farm_hh', as: 'r', bs: 'l', c: C.up, f: .24, pb: .8},
  {id: 'farm_ind>hog', a: 'farm_ind', b: 'hog', as: 'r', bs: 'l', c: C.mid, f: .5, dot: 'end'},
  {id: 'farm_hh>hog', a: 'farm_hh', b: 'hog', as: 'r', bs: 'l', c: C.mid, f: .5, dot: 'end'},
  {id: 'hog>trad_hog', a: 'hog', b: 'trad_hog', as: 'r', bs: 'l', c: C.flow, f: .5, dot: 'start'},
  {id: 'hog>ind_hog', a: 'hog', b: 'ind_hog', as: 'r', bs: 'l', c: C.flow, f: .5},
  {id: 'import>ind_processed', a: 'import', b: 'ind_processed', as: 't', bs: 'b', c: C.imp, dash: true, f: .5},
  {id: 'import>ind_channels', a: 'import', b: 'ind_channels', as: 't', bs: 'b', c: C.imp, dash: true, f: .5},
];
// Cạnh logic (mũi tên CSS trong panel) — dùng để lan highlight dọc dòng sản phẩm
const LOGIC = ['trad_hog>trad_trader', 'trad_trader>trad_slaughter', 'trad_slaughter>trad_hot', 'trad_hot>trad_market',
  'ind_hog>ind_slaughter', 'ind_slaughter>ind_fillet', 'ind_fillet>ind_pack', 'ind_pack>ind_fresh', 'ind_pack>ind_processed', 'ind_fresh>ind_channels', 'ind_processed>ind_channels'];
const EDGES = DRAWN.map(e => [e.a, e.b]).concat(LOGIC.map(s => s.split('>')));

/* ---------- Icon outline (24×24, nét 1.7) ---------- */
const ICON = {
  wheat: '<path d="M12 22V9M12 9c-2.2-.8-3.2-2.6-3.2-5 2.2 0 3.2 1.8 3.2 5zM12 9c2.2-.8 3.2-2.6 3.2-5-2.2 0-3.2 1.8-3.2 5zM12 15c-2.2-.8-3.2-2.6-3.2-5M12 15c2.2-.8 3.2-2.6 3.2-5M12 21c-2.2-.8-3.2-2.6-3.2-5M12 21c2.2-.8 3.2-2.6 3.2-5"/>',
  bean: '<path d="M10.5 3.5c3.6-1.1 8 1.5 9 5.5s-2 7.2-6 8.2c-4 1-8.6-1-9.2-5s2.6-7.2 6.2-8.7z"/><path d="M9 11c1.6.6 3.2.4 4.3-.9"/>',
  flask: '<path d="M9 3h6M10 3v6l-5.4 9.4A1.6 1.6 0 0 0 6 21h12a1.6 1.6 0 0 0 1.4-2.6L14 9V3"/><path d="M7.5 15h9"/>',
  factory: '<path d="M3 21V11l5 3v-3l5 3V5h3v16zM3 21h18M18 21V9h3v12"/>',
  dna: '<path d="M5 3c0 5 14 5 14 9s-14 4-14 9M19 3c0 5-14 5-14 9s14 4 14 9M8.5 6.5h7M8.5 17.5h7M7 12h10"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  pill: '<rect x="3" y="9" width="18" height="7" rx="3.5" transform="rotate(-35 12 12.5)"/><path d="M9.5 8.5l5 7"/>',
  home: '<path d="M3 11l9-7 9 7v10H3zM9 21v-6h6v6"/>',
  truck: '<path d="M2 7h11v9H2zM13 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  store: '<path d="M4 10h16l-1-5H5zM5 10v10h14V10M9 20v-5h6v5"/>',
  ship: '<path d="M3 15l2 5h14l2-5zM6 15V9h12v6M12 9V4M9 6h6"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',
  cut: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>',
  snow: '<path d="M12 2v20M4.9 7l14.2 10M19.1 7L4.9 17M9 3.5l3 2 3-2M9 20.5l3-2 3 2"/>',
  pig: '<path d="M4 12c0-3.5 3.5-6 8-6s8 2.5 8 6-3 6-8 6-8-2.5-8-6zM6 8L4.5 5.5M18 8l1.5-2.5"/><circle cx="9.5" cy="11" r=".8"/><circle cx="14.5" cy="11" r=".8"/><path d="M10.5 14.5h3"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  shrink: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
};
const ic = n => `<svg class="lc-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- Dữ liệu doanh nghiệp (footprint.json) ---------- */
function footprint() {
  const f = window.LIVESTOCK_DATA?.footprint;
  if (f?.companies?.length) return f;
  return {checked: null, companies: ['DBC', 'BAF', 'HPA', 'HAG', 'MML'].map(t => ({ticker: t, name: t, cells: {}}))};
}
const cellOf = (co, st) => co.cells?.[st] || {s: 'unverified', note: 'Chưa có tài liệu xác minh'};

/* ---------- Tooltip nội dung (chỉ số đã xác minh) ---------- */
function tips() {
  const D = window.LIVESTOCK_DATA || {}, T = {};
  T.feed = ['Nhà máy thức ăn chăn nuôi', 'Thức ăn ≈ 64% chi phí nuôi một con heo 10→100 kg (VCBS 11/05/2023, trại chuyên nghiệp T5/2023, số lịch sử).'];
  T.breed = ['Con giống', 'Con giống ≈ 29% chi phí nuôi một con heo (VCBS 11/05/2023, trại chuyên nghiệp T5/2023, số lịch sử).'];
  T.vet = ['Thú y và an toàn sinh học', 'Thú y + nhân công ≈ 7% chi phí nuôi một con heo (VCBS 11/05/2023, trại chuyên nghiệp T5/2023, số lịch sử).'];
  T.farm_ind = ['Chăn nuôi công nghiệp', 'Chi phí nuôi một con heo 10→100 kg ≈ 4,2 triệu đồng (VCBS, T5/2023, chưa gồm khấu hao nái, chuồng trại).'];
  T.farm_hh = ['Gia trại và hộ chăn nuôi', 'Hộ đơn lẻ ≈ 4,69 triệu đồng/con, thú y cao hơn trại lớn; hộ chiếm ≈ 38% nguồn cung thịt heo (ANOVA FEED qua VCBS, 05/2023).'];
  const rg = ['bac', 'trung', 'nam'].map(k => D.hog?.series?.['region:' + k]?.points?.at(-1)).filter(Boolean);
  if (rg.length === 3) T.hog = ['Heo hơi xuất chuồng', `Giá tại chuồng ${rg[0][0].slice(8, 10)}/${rg[0][0].slice(5, 7)}/${rg[0][0].slice(0, 4)}: Bắc ${nf(rg[0][1] / 1000)} · Trung ${nf(rg[1][1] / 1000)} · Nam ${nf(rg[2][1] / 1000)} nghìn đ/kg (Báo Hà Tĩnh).`];
  const ob = (D.evidence?.observations || []).filter(o => o.indicator === 'imp_hs0203_t' && o.area === 'Tổng' && /^\d{4}-\d+M$/.test(o.period)).sort((a, b) => (a.published || '') < (b.published || '') ? -1 : 1).at(-1);
  if (ob) { const u = (D.evidence.observations || []).find(o => o.indicator === 'imp_hs0203_usd' && o.area === 'Tổng' && o.period === ob.period);
    T.import = ['Thịt heo nhập khẩu (HS 0203)', `Lũy kế ${ob.period.slice(5).replace('M', 'T')}/${ob.period.slice(0, 4)}: ${nf(ob.value / 1000)} nghìn tấn${u ? ', ' + nf(u.value / 1e6, 2) + ' triệu USD' : ''} (Bộ Công Thương, số sơ bộ).`]; }
  return T;
}

/* ---------- Markup ---------- */
const chips = st => `<div class="lc-chips" data-chips="${st}"></div>`;
const nh = (icon, title, extra = '') => `<div class="lc-nh">${ic(icon)}<b>${title}</b>${extra}</div>`;
const arr = (e, cls = '') => `<i class="lc-arr ${cls}" data-e="${e}" aria-hidden="true"></i>`;
const step = (id, txt, st) => `<div class="lc-step" data-node="${id}" tabindex="0"><span class="lc-st" data-anchor>${txt}</span>${st ? chips(st) : ''}</div>`;
const mini = (items, cls = '') => `<div class="lc-mf ${cls}">${items.map((t, i) => (i ? '<i class="lc-mfa" aria-hidden="true"></i>' : '') + `<span class="lc-pill">${t}</span>`).join('')}</div>`;
const tag = t => `<span class="lc-tag">${t}</span>`;
const life = items => `<div class="lc-life">${items.map((t, i) => (i ? '<i class="lc-sa" aria-hidden="true"></i>' : '') + `<span class="lc-pill">${t}</span>`).join('')}</div>`;

function markup() {
  return `<div class="lc-bar"><button type="button" class="lc-fsbtn" aria-label="Mở rộng sơ đồ toàn màn hình" data-fs>${ic('expand')}<span>Toàn màn hình</span></button></div>
<div class="lc-map"><svg class="lc-svg" aria-hidden="true"></svg>
<div class="lc-grid">
 <section class="lc-zone lc-up" style="--zc:${C.up}">
  <header class="lc-zh"><span class="lc-zn">01</span><b>UPSTREAM</b><span>Đầu vào</span></header>
  <div class="lc-cap">A · Thức ăn chăn nuôi</div>
  <div class="lc-ing" data-node="ing">
   <div class="lc-n lc-mn" data-node="ing_corn" tabindex="0" style="--nc:${C.up}">${ic('wheat')}<b>Ngô</b><span>Nguồn năng lượng</span></div>
   <div class="lc-n lc-mn" data-node="ing_soy" tabindex="0" style="--nc:${C.up}">${ic('bean')}<b>Khô đậu tương</b><span>Nguồn protein</span></div>
   <div class="lc-n lc-mn" data-node="ing_add" tabindex="0" style="--nc:${C.up}">${ic('flask')}<b>Phụ gia, nguyên liệu khác</b><span>Bổ sung dinh dưỡng</span></div>
  </div>
  ${chips('ingredient')}
  <div class="lc-n lc-feed" data-node="feed" tabindex="0" style="--nc:${C.feed}">${nh('factory', 'Nhà máy thức ăn chăn nuôi')}${mini(['Phối trộn', 'Ép viên', 'Thức ăn thành phẩm'])}${chips('feed')}</div>
  <div class="lc-cap">B · Con giống</div>
  <div class="lc-n" data-node="breed" tabindex="0" style="--nc:${C.up}">${nh('dna', 'Hệ thống nhân giống')}${mini(['Giống ông bà', 'Giống bố mẹ', 'Heo con thương phẩm'])}<div class="lc-tags">${tag('Tự chủ con giống')}${tag('Mua giống bên ngoài')}</div>${chips('breed')}</div>
  <div class="lc-cap">C · Thú y và an toàn sinh học</div>
  <div class="lc-n" data-node="vet" tabindex="0" style="--nc:${C.up}">${nh('shield', 'Thú y, an toàn sinh học')}<div class="lc-grid4"><span>${ic('pill')}Vaccine</span><span>${ic('flask')}Thuốc thú y</span><span>${ic('shield')}Kiểm soát dịch bệnh</span><span>${ic('home')}An toàn sinh học</span></div></div>
 </section>
 <section class="lc-zone lc-mid" style="--zc:${C.mid}">
  <header class="lc-zh"><span class="lc-zn">02</span><b>MIDSTREAM</b><span>Chăn nuôi</span></header>
  <div class="lc-mid-body">
   <div class="lc-farms">
    <div class="lc-n lc-farm" data-node="farm_ind" tabindex="0" style="--nc:${C.mid}">${nh('home', 'Chăn nuôi công nghiệp, doanh nghiệp')}<div class="lc-fbody">${life(['Trại nái', 'Heo con', 'Cai sữa', 'Nuôi heo thịt', 'Xuất chuồng'])}<div class="lc-fside"><div class="lc-tags">${tag('Quy mô công nghiệp')}${tag('An toàn sinh học')}${tag('Tích hợp dọc')}${tag('Tự chủ đầu vào tùy doanh nghiệp')}</div>${chips('farm')}</div></div></div>
    <div class="lc-n lc-farm lc-neutral" data-node="farm_hh" tabindex="0" style="--nc:#8A94A3">${nh('home', 'Gia trại và hộ chăn nuôi')}<div class="lc-fbody">${life(['Con giống + Thức ăn', 'Chăn nuôi', 'Xuất chuồng'])}<div class="lc-fside"><div class="lc-tags">${tag('Quy mô đa dạng')}${tag('Nguồn cung phân mảnh')}${tag('Mức tự chủ đầu vào khác nhau')}</div></div></div></div>
   </div>
   <div class="lc-n lc-hog" data-node="hog" tabindex="0" style="--nc:${C.mid}">${ic('pig')}<b>HEO HƠI XUẤT CHUỒNG</b></div>
  </div>
 </section>
 <section class="lc-zone lc-down" style="--zc:${C.down}">
  <header class="lc-zh"><span class="lc-zn">03</span><b>DOWNSTREAM</b><span>Chế biến và tiêu thụ</span></header>
  <div class="lc-n lc-panel" data-node="trad" tabindex="0" style="--nc:${C.down}">${nh('store', 'Chuỗi thịt truyền thống')}
   <div class="lc-chain">${step('trad_hog', 'Heo hơi')}${arr('trad_hog>trad_trader')}${step('trad_trader', 'Thương lái')}${arr('trad_trader>trad_slaughter')}${step('trad_slaughter', 'Lò giết mổ')}${arr('trad_slaughter>trad_hot')}${step('trad_hot', 'Thịt nóng')}${arr('trad_hot>trad_market')}${step('trad_market', 'Chợ truyền thống, cửa hàng thịt')}</div></div>
  <div class="lc-n lc-panel" data-node="ind" tabindex="0" style="--nc:${C.down}">${nh('factory', 'Chuỗi thịt công nghiệp')}
   <div class="lc-chain">${step('ind_hog', 'Heo hơi')}${arr('ind_hog>ind_slaughter')}${step('ind_slaughter', 'Nhà máy giết mổ', 'slaughter')}${arr('ind_slaughter>ind_fillet')}${step('ind_fillet', 'Pha lóc')}${arr('ind_fillet>ind_pack')}${step('ind_pack', 'Đóng gói, chế biến', 'process')}</div>
   ${arr('ind_pack>ind_fresh ind_pack>ind_processed', 'lc-arr-d')}
   <div class="lc-ind-body">
    <div class="lc-prod">
     <div class="lc-grp" data-node="ind_fresh" tabindex="0">${ic('box')}<div><b>Thịt mát, thịt tươi đóng gói</b></div></div>
     <div class="lc-grp" data-node="ind_processed" tabindex="0">${ic('cut')}<div><b>Thịt chế biến</b></div></div>
    </div>
    ${arr('ind_fresh>ind_channels ind_processed>ind_channels', 'lc-arr-x')}
    <div class="lc-grp lc-chan" data-node="ind_channels" tabindex="0"><div class="lc-gh">${ic('store')}<b>Kênh phân phối</b></div>
     <div class="lc-chl"><span>Siêu thị</span><span>Chuỗi cửa hàng thực phẩm</span><span>Nhà hàng và HORECA</span><span>Kênh bán lẻ khác</span></div>${chips('distribution')}</div>
   </div>
  </div>
  <div class="lc-n lc-import" data-node="import" tabindex="0" style="--nc:${C.imp}">${nh('ship', 'THỊT HEO NHẬP KHẨU')}<div class="lc-impl"><span>${ic('snow')}Thịt đông lạnh</span><span>${ic('cut')}Thịt pha lóc</span><span>${ic('box')}Phụ phẩm</span></div></div>
 </section>
</div></div>`;
}

function footprintMarkup(fp) {
  const head = STAGES.map(([k, t, c]) => `<div class="fp-h" data-stage="${k}" style="--sc:${c}"><i></i>${t}</div>`).join('');
  const rows = fp.companies.map(co => {
    const act = STAGES.map(([k]) => ACTIVE.has(cellOf(co, k).s));
    const cells = STAGES.map(([k, t, c], i) => {
      const cell = cellOf(co, k), s = cell.s in STATUS ? cell.s : 'unverified';
      const tip = `${co.ticker} · ${t}: ${STATUS[s]}${cell.note ? ' — ' + cell.note : ''}${cell.doc ? ' · ' + cell.doc : ''}`;
      const run = ACTIVE.has(s) ? ` ${act[i - 1] ? 'run-l' : ''} ${act[i + 1] ? 'run-r' : ''}` : '';
      return `<div class="fp-c s-${s}${run}" data-stage="${k}" data-co="${co.ticker}" data-ftip="${esc(tip)}" style="--sc:${c}"><span class="fp-bar">${s === 'unverified' ? '?' : ''}</span></div>`;
    }).join('');
    return `<div class="fp-r" data-row="${co.ticker}"><button type="button" class="lc-co fp-t" data-co="${co.ticker}" aria-pressed="false" title="${esc(co.name || co.ticker)}"><b>${co.ticker}</b><small>${esc(co.short || '')}</small></button>${cells}</div>`;
  }).join('');
  const lg = [['direct', 'Hoạt động trực tiếp'], ['subsidiary', 'Qua công ty con'], ['affiliate', 'Liên kết, thuê ngoài, kênh liên quan'], ['none', 'Không tham gia'], ['unverified', 'Chưa xác minh']]
    .map(([s, t]) => `<span class="fp-lg"><i class="fp-c s-${s}" style="--sc:${C.mid}"><span class="fp-bar">${s === 'unverified' ? '?' : ''}</span></i>${t}</span>`).join('');
  return `<div class="lc-fp"><div class="lc-fp-t">Corporate Value Chain Footprint<small>Phạm vi tham gia chuỗi của doanh nghiệp niêm yết${fp.checked ? ' · kiểm ' + fp.checked.split('-').reverse().join('/') : ''}</small></div>
<div class="fp-grid"><div class="fp-corner"></div>${head}${rows}</div><div class="fp-legend">${lg}</div></div>`;
}

/* ---------- Đường nối ---------- */
function rounded(pts, r = 9) {
  const P = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > .5);
  const q = P.filter((p, i) => i === 0 || i === P.length - 1 || !((P[i - 1][0] === p[0] && p[0] === P[i + 1][0]) || (P[i - 1][1] === p[1] && p[1] === P[i + 1][1])));
  let d = `M${q[0][0].toFixed(1)},${q[0][1].toFixed(1)}`;
  for (let i = 1; i < q.length - 1; i++) {
    const p0 = q[i - 1], p1 = q[i], p2 = q[i + 1], l1 = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]), l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), rr = Math.min(r, l1 / 2, l2 / 2);
    const a = [p1[0] + (p0[0] - p1[0]) / l1 * rr, p1[1] + (p0[1] - p1[1]) / l1 * rr], b = [p1[0] + (p2[0] - p1[0]) / l2 * rr, p1[1] + (p2[1] - p1[1]) / l2 * rr];
    d += ` L${a[0].toFixed(1)},${a[1].toFixed(1)} Q${p1[0].toFixed(1)},${p1[1].toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`;
  }
  const z = q.at(-1); return d + ` L${z[0].toFixed(1)},${z[1].toFixed(1)}`;
}

function build(host) {
  const fp = footprint(), TIP = tips();
  host.innerHTML = `<div class="lc" data-lc>${markup()}${footprintMarkup(fp)}<div class="lc-tip" role="tooltip" hidden></div></div>`;
  const root = host.querySelector('.lc'), map = root.querySelector('.lc-map'), svg = root.querySelector('.lc-svg'), tip = root.querySelector('.lc-tip');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const nodes = new Map(); root.querySelectorAll('[data-node]').forEach(el => nodes.set(el.dataset.node, {el, anchor: el.querySelector(':scope > [data-anchor]') || el}));
  // mã cổ phiếu trên sơ đồ: theo footprint (trực tiếp, công ty con, liên kết)
  const chipCls = s => ({direct: 'co-d', subsidiary: 'co-s', affiliate: 'co-a'})[s];
  STAGES.forEach(([st]) => {
    const box = root.querySelector(`.lc-chips[data-chips="${st}"]`); if (!box) return;
    fp.companies.forEach(co => { const s = cellOf(co, st).s; if (!ACTIVE.has(s)) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lc-co ' + chipCls(s); b.dataset.co = co.ticker; b.setAttribute('aria-pressed', 'false'); b.title = `${co.name || co.ticker} — ${STATUS[s]}`; b.innerHTML = `<b>${co.ticker}</b>`; box.append(b); });
    if (!box.children.length) box.remove();
  });
  // ---- vẽ đường nối từ bounding box ----
  const defs = document.createElementNS(NS, 'defs');
  [...new Set(DRAWN.map(e => e.c))].forEach(c => { const m = document.createElementNS(NS, 'marker'); m.id = 'lc-ar-' + c.slice(1); m.setAttribute('viewBox', '0 0 10 10'); m.setAttribute('refX', '8'); m.setAttribute('refY', '5'); m.setAttribute('markerWidth', '6.5'); m.setAttribute('markerHeight', '6.5'); m.setAttribute('orient', 'auto');
    m.innerHTML = `<path d="M1 1.5L8.5 5L1 8.5z" fill="${c}"/>`; defs.append(m); });
  const gEdges = document.createElementNS(NS, 'g'), gDots = document.createElementNS(NS, 'g'), gFlow = document.createElementNS(NS, 'g'); svg.replaceChildren(defs, gEdges, gDots, gFlow);
  const pathEls = new Map(), dotEls = [];
  DRAWN.forEach(e => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'lc-edge'); p.dataset.edge = e.id; p.setAttribute('fill', 'none'); p.setAttribute('stroke', e.c); p.setAttribute('stroke-width', e.dash ? 1.6 : 1.8); p.setAttribute('stroke-linecap', 'round'); if (e.dash) p.setAttribute('stroke-dasharray', '5 5'); p.setAttribute('marker-end', `url(#lc-ar-${e.c.slice(1)})`); gEdges.append(p); pathEls.set(e.id, p); });
  const side = (r, s, k = .5) => s === 'r' ? [r.r, r.t + r.h * k] : s === 'l' ? [r.l, r.t + r.h * k] : s === 't' ? [r.l + r.w * k, r.t] : [r.l + r.w * k, r.b];
  function layout() {
    const mr = map.getBoundingClientRect(); if (!mr.width || getComputedStyle(svg).display === 'none') return;
    svg.setAttribute('viewBox', `0 0 ${mr.width} ${mr.height}`); svg.setAttribute('width', mr.width); svg.setAttribute('height', mr.height);
    const R = id => { const n = nodes.get(id); if (!n) return null; const r = n.anchor.getBoundingClientRect(); return {l: r.left - mr.left, r: r.right - mr.left, t: r.top - mr.top, b: r.bottom - mr.top, w: r.width, h: r.height}; };
    gDots.replaceChildren();
    DRAWN.forEach(e => {
      const A = R(e.a), B = R(e.b), p = pathEls.get(e.id); if (!A || !B || !A.w || !B.w) { p.setAttribute('d', ''); return; }
      let pts, dot = null;
      if (e.as === 'r' && e.bs === 'l') {
        const [x1, y1] = side(A, 'r', e.pa), [x2, y2] = side(B, 'l', e.pb), lx = x1 + (x2 - x1) * (e.f ?? .5);
        pts = Math.abs(y1 - y2) < 1 ? [[x1, y1], [x2, y2]] : [[x1, y1], [lx, y1], [lx, y2], [x2, y2]];
        dot = e.dot === 'start' ? [lx, y1] : e.dot === 'end' ? [lx, y2] : null;
      } else if (e.as === 'b' && e.bs === 't') {
        const [x1, y1] = side(A, 'b', e.pa), [x2, y2] = side(B, 't', e.pb), ly = y1 + (y2 - y1) * (e.f ?? .5);
        pts = Math.abs(x1 - x2) < 1 ? [[x1, y1], [x2, y2]] : [[x1, y1], [x1, ly], [x2, ly], [x2, y2]];
        dot = e.dot === 'end' ? [x2, ly] : e.dot === 'start' ? [x1, ly] : null;
      } else if (e.as === 't' && e.bs === 'b') {
        // đi lên: neo trên node nguồn ngay dưới tâm node đích (cùng x) để đường thẳng đứng, không cắt chữ
        const cx = Math.min(Math.max(B.l + B.w / 2, A.l + 18), A.r - 18), [x1, y1] = [cx, A.t], [x2, y2] = [B.l + B.w / 2, B.b], ly = y1 + (y2 - y1) * (e.f ?? .5);
        pts = Math.abs(x1 - x2) < 1 ? [[x1, y1], [x2, y2]] : [[x1, y1], [x1, ly], [x2, ly], [x2, y2]];
      }
      if (!pts) return;
      p.setAttribute('d', rounded(pts));
      if (dot) { const c = document.createElementNS(NS, 'circle'); c.setAttribute('class', 'lc-jn'); c.dataset.edge = e.id; c.setAttribute('cx', dot[0].toFixed(1)); c.setAttribute('cy', dot[1].toFixed(1)); c.setAttribute('r', 3.4); c.setAttribute('fill', e.c); gDots.append(c); }
    });
    paintState(current);   // giữ highlight (và điểm sáng) sau khi vẽ lại
  }
  let raf = 0; const relayout = () => { clearTimeout(raf); raf = setTimeout(layout, 24); };  // setTimeout, không rAF: pane ẩn vẫn dựng được
  if (window.ResizeObserver) { const ro = new ResizeObserver(relayout); ro.observe(map); ro.observe(map.querySelector('.lc-grid')); }
  addEventListener('resize', relayout); document.fonts?.ready?.then(relayout);

  /* ---------- Highlight ---------- */
  const fwd = new Map(), bwd = new Map(); EDGES.forEach(([a, b]) => { (fwd.get(a) || fwd.set(a, []).get(a)).push(b); (bwd.get(b) || bwd.set(b, []).get(b)).push(a); });
  const kids = new Map(); Object.entries(PARENT).forEach(([k, p]) => (kids.get(p) || kids.set(p, []).get(p)).push(k));
  const walk = (seeds, g) => { const seen = new Set(seeds), q = [...seeds]; while (q.length) { const n = q.pop(); (g.get(n) || []).forEach(m => { if (!seen.has(m)) { seen.add(m); q.push(m); } }); } return seen; };
  const stateOfNode = id => { const seeds = [id, ...(kids.get(id) || [])], set = new Set([...walk(seeds, fwd), ...walk(seeds, bwd)]);
    const stages = STAGES.map(s => s[0]).filter(st => STAGE_NODES[st].some(n => seeds.includes(n)));
    return {kind: 'node', id, nodes: set, stages}; };
  const stateOfCo = t => { const co = fp.companies.find(c => c.ticker === t); if (!co) return null; const set = new Set(), stages = [];
    STAGES.forEach(([st]) => { if (ACTIVE.has(cellOf(co, st).s)) { stages.push(st); STAGE_NODES[st].forEach(n => set.add(n)); } });
    return {kind: 'co', id: t, nodes: set, stages}; };
  let hover = null, pin = null, current = null;
  const flows = [];
  function paintState(st) {
    current = st; root.classList.toggle('lc-dim', !!st);
    const on = new Set(st?.nodes || []), has = new Set(); on.forEach(n => { if (PARENT[n]) has.add(PARENT[n]); });
    nodes.forEach((n, id) => { n.el.classList.toggle('lc-on', on.has(id)); n.el.classList.toggle('lc-has', has.has(id) && !on.has(id)); });
    const edgeOn = id => { const [a, b] = id.split('>'); return !!st && on.has(a) && on.has(b); };
    pathEls.forEach((p, id) => p.classList.toggle('lc-on', edgeOn(id)));
    gDots.querySelectorAll('.lc-jn').forEach(c => c.classList.toggle('lc-on', edgeOn(c.dataset.edge)));
    root.querySelectorAll('.lc-arr').forEach(a => a.classList.toggle('lc-on', !!st && a.dataset.e.split(' ').some(edgeOn)));
    root.querySelectorAll('[data-co]').forEach(el => { const m = st?.kind === 'co' && el.dataset.co === st.id; el.classList.toggle('lc-on', m); });
    root.querySelectorAll('.fp-r').forEach(r => r.classList.toggle('lc-on', st?.kind === 'co' && r.dataset.row === st.id));
    root.querySelectorAll('.fp-h, .fp-c').forEach(el => el.classList.toggle('lc-col', !!st && st.stages.includes(el.dataset.stage)));
    root.classList.toggle('lc-has-co', st?.kind === 'co'); root.classList.toggle('lc-has-node', st?.kind === 'node');
    // điểm sáng chạy theo dòng — chỉ khi rê, tắt khi giảm chuyển động hoặc đang ghim
    gFlow.replaceChildren(); flows.length = 0;
    if (st && !reduce.matches && hover && getComputedStyle(svg).display !== 'none') pathEls.forEach((p, id) => { if (!edgeOn(id) || !p.getAttribute('d')) return;
      const d = DRAWN.find(e => e.id === id); const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 3.6); c.setAttribute('fill', d.c); c.setAttribute('class', 'lc-fl');
      const am = document.createElementNS(NS, 'animateMotion'); am.setAttribute('dur', '1.9s'); am.setAttribute('repeatCount', 'indefinite'); am.setAttribute('path', p.getAttribute('d')); c.append(am); gFlow.append(c); });
  }
  const refresh = () => paintState(hover || pin);
  const nodeEl = t => t.closest('[data-node]'), coEl = t => t.closest('[data-co]');
  root.addEventListener('pointerover', e => {
    const co = coEl(e.target), n = nodeEl(e.target);
    if (co) hover = stateOfCo(co.dataset.co); else if (n) hover = stateOfNode(n.dataset.node); else hover = null;
    refresh();
  });
  root.addEventListener('pointerleave', () => { hover = null; refresh(); tip.hidden = true; });
  root.addEventListener('focusin', e => { const n = nodeEl(e.target), co = coEl(e.target); hover = co ? stateOfCo(co.dataset.co) : n ? stateOfNode(n.dataset.node) : null; refresh(); });
  root.addEventListener('focusout', () => { hover = null; refresh(); });
  root.addEventListener('click', e => {
    const co = coEl(e.target); if (e.target.closest('[data-fs]')) return toggleFs();
    if (co) { const same = pin?.kind === 'co' && pin.id === co.dataset.co; pin = same ? null : stateOfCo(co.dataset.co); root.querySelectorAll('button[data-co]').forEach(b => b.setAttribute('aria-pressed', String(!!pin && b.dataset.co === pin.id))); hover = pin; refresh(); if (!pin) hover = null, refresh(); }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && pin) { pin = null; hover = null; root.querySelectorAll('button[data-co]').forEach(b => b.setAttribute('aria-pressed', 'false')); refresh(); } });
  // tooltip
  function showTip(e) {
    const f = e.target.closest('[data-ftip]'), n = nodeEl(e.target), t = f ? [null, f.dataset.ftip] : (n && !coEl(e.target) ? TIP[n.dataset.node] : null);
    if (!t) { tip.hidden = true; return; }
    tip.innerHTML = (t[0] ? `<b>${esc(t[0])}</b>` : '') + esc(t[1]); tip.hidden = false;
    const rr = root.getBoundingClientRect(); let x = e.clientX - rr.left + 14, y = e.clientY - rr.top + 16; const w = tip.offsetWidth, h = tip.offsetHeight;
    if (x + w > rr.width - 6) x = e.clientX - rr.left - w - 14; if (y + h > rr.height - 6) y = e.clientY - rr.top - h - 14; tip.style.left = Math.max(4, x) + 'px'; tip.style.top = Math.max(4, y) + 'px';
  }
  root.addEventListener('pointermove', showTip);
  // toàn màn hình
  function toggleFs() {
    const on = !(document.fullscreenElement === root || root.classList.contains('lc-full'));
    if (on) { if (root.requestFullscreen) root.requestFullscreen().catch(() => root.classList.add('lc-full')); else root.classList.add('lc-full'); }
    else { if (document.fullscreenElement === root) document.exitFullscreen(); root.classList.remove('lc-full'); }
    setTimeout(() => { sync(); relayout(); }, 120);
  }
  const sync = () => { const fs = document.fullscreenElement === root || root.classList.contains('lc-full'); root.classList.toggle('lc-fs', fs); const b = root.querySelector('[data-fs]'); b.innerHTML = ic(fs ? 'shrink' : 'expand') + `<span>${fs ? 'Thu nhỏ' : 'Toàn màn hình'}</span>`; b.setAttribute('aria-label', fs ? 'Thoát toàn màn hình' : 'Mở rộng sơ đồ toàn màn hình'); };
  document.addEventListener('fullscreenchange', () => { sync(); relayout(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('lc-full')) { root.classList.remove('lc-full'); sync(); relayout(); } });
  relayout(); setTimeout(relayout, 400);
  host.dataset.lcReady = '1';
}

window.CN_DRAW_CHAIN = () => { const host = document.getElementById('cnVcHost'); if (!host || host.dataset.done) return; host.dataset.done = '1'; build(host); };
})();
