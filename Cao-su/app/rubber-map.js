/* Bản đồ vùng trồng cao su · Rubber Plantation Map (Tổng quan ngành › 00 Bản đồ ngành), 30/11/2026.
   Dữ liệu: window.RUBBER_MAP (data/rubber-map.js, scripts/build_rubber_map.py — số thống kê, doanh nghiệp, chuyển đổi đất, nguồn)
            window.RUBBER_MAP_GEO (data/rubber-map-geo.js, scripts/build_rubber_map_geo.py — ranh giới, lớp vệ tinh, diện tích nhận diện)
   Leaflet 1.9.4 (cdnjs) và lớp địa lý chỉ tải khi mở bản đồ. Không có tile nền: đất/biển vẽ từ ranh giới Natural Earth.
   Quy tắc hiển thị: số thiếu là "–", không thay bằng 0; vị trí cấp tỉnh/vùng (bong bóng, nhãn mã) là tâm đơn vị hành chính, không phải tọa độ
   vườn cây; diện tích nhận diện qua vệ tinh tách khỏi diện tích thống kê; insight chỉ tính từ số đang có trên bản đồ. */
(() => {
'use strict';
const M = window.RUBBER_MAP;
if (!M) return;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fin = v => typeof v === 'number' && Number.isFinite(v);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '–';
const pct = (v, d = 1) => fin(v) ? nf(v, d) + '%' : '–';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) + '%' : '–';
const link = (u, t) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
const LEAF = {js: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', jsI: 'sha512-puJW3E/qXDqYp9IfhAI54BJEaWIfloJ7JWs7OeD5i6ruC9JZL1gERT1wjtwXFlh7CjE7ZJ+/vcRZRkIYIb6p4g==',
  css: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css', cssI: 'sha512-h9FcoyWjHcOcmEVkxOfTLnmZFWIH0iZhZT1H2TbOq55xssQGEJHEaIm+PgoUaZbRvQTNTluNOEfb1ZRy6D3BOw=='};
// Mã khối (registry rubber.manual.plantation-map)
const BLOCK = {map: 'cs-map', table: 'cs-map-tbl'};
const GEO_SRC = '../data/rubber-map-geo.js' + (M.meta?.geo_v ? '?v=' + M.meta.geo_v : '');

/* ---------- thang màu ---------- */
const AREA_BINS = [[1e4, '#DCFCE7'], [5e4, '#86EFAC'], [1e5, '#22C55E'], [2e5, '#15803D'], [Infinity, '#14532D']];
const AREA_LBL = ['Dưới 10.000 ha', '10.000 – dưới 50.000 ha', '50.000 – dưới 100.000 ha', '100.000 – dưới 200.000 ha', 'Từ 200.000 ha'];
const NODATA = '#d5d8de', ZERO = 'transparent';
const areaColor = v => !fin(v) ? NODATA : v === 0 ? ZERO : AREA_BINS.find(b => v < b[0])[1];
const YIELD_C = [[-25, '#c2410c'], [-10, '#f59e0b'], [-3, '#fde68a'], [3, '#e5e7eb'], [10, '#86EFAC'], [25, '#22C55E'], [Infinity, '#15803D']];
const YIELD_L = ['Thấp hơn > 25%', '10–25% thấp hơn', '3–10% thấp hơn', '±3% bình quân', '3–10% cao hơn', '10–25% cao hơn', 'Cao hơn > 25%'];
const yieldColor = d => !fin(d) ? NODATA : YIELD_C.find(b => d < b[0])[1];
const REG_C = {dnb: '#1D2678', tn: '#2938A8', btb_dhmt: '#59C5C8', tdmnpb: '#861C52'};
const CTY_C = ['#1D2678', '#2938A8', '#4354B7', '#59C5C8', '#861C52', '#6171C5', '#8997D6', '#B3BDE8', '#c98a00'];
const STATUS = Object.fromEntries((M.statuses || []).map(([k, l], i) => [k, {l, i: i + 1}]));

/* ---------- dữ liệu ---------- */
const OBS = M.obs || [];
const REG = M.regions || {};
const XW = M.crosswalk || {};
const METRIC = {area: ['planted_area_ha', 'Diện tích', 'ha'], prod: ['production_tonnes', 'Sản lượng', 'tấn'], yield: ['yield_kg_per_ha', 'Năng suất', 'kg/ha thu hoạch']};
const LAYERS = [['sat', 'Vùng trồng (vệ tinh)'], ['area', 'Diện tích'], ['prod', 'Sản lượng'], ['yield', 'Năng suất'], ['co', 'Doanh nghiệp'], ['land', 'Chuyển đổi đất']];
const SCOPES = [['vn', 'Việt Nam'], ['ic', 'Việt Nam – Lào – Campuchia'], ['sea', 'Đông Nam Á']];
const SCOPE_UNITS = {vn: ['VNM'], ic: ['VNM', 'LAO', 'KHM'], sea: ['VNM', 'LAO', 'KHM', 'THA', 'MMR', 'CHN']};
const SCOPE_BOUNDS = {vn: [[8.2, 102.1], [23.4, 114.4]], ic: [[9.5, 100.0], [23.4, 112.0]], sea: [[-9.5, 92.0], [28.5, 128.0]]};
const ISO2 = {VNM: 'VN', LAO: 'LA', KHM: 'KH', THA: 'TH', MMR: 'MM', CHN: 'CN', MYS: 'MY', IDN: 'ID', PHL: 'PH'};
// Nước trong khung bản đồ Đông Nam Á (Trung Quốc: vùng trồng Vân Nam, Hải Nam). Ấn Độ, Côte d'Ivoire có trong FAOSTAT nhưng ngoài khung, không tính tỷ trọng.
const CNAME = {VNM: 'Việt Nam', LAO: 'Lào', KHM: 'Campuchia', THA: 'Thái Lan', MMR: 'Myanmar', CHN: 'Trung Quốc', MYS: 'Malaysia', IDN: 'Indonesia', PHL: 'Philippines'};
const obsOf = f => OBS.filter(f);
const pick = (rows, y) => rows.find(r => r.year === y);
const years = (rows, key) => [...new Set(rows.filter(r => fin(r[key])).map(r => r.year))].sort((a, b) => a - b);
// Số cả nước: một quan sát chính mỗi năm (primary: VRA ≤ 2023 cùng nguồn số vùng, Cục Thống kê từ 2024).
const NAT = () => obsOf(o => o.level === 'country' && o.country_code === 'VNM' && o.primary);
const national = y => pick(NAT(), y);
const natYears = key => years(NAT(), key);
const regionObs = (id, y) => pick(obsOf(o => o.level === 'region' && o.region_id === id), y);
const provObs = (id, y) => pick(obsOf(o => o.level === 'province' && o.province_id === id), y);
const unitObs = (id, y) => pick(obsOf(o => o.level === 'subnational' && o.province_id === id), y);
const ctyObs = (c, y) => pick(obsOf(o => o.level === 'country' && o.country_code === c && o.dataset === 'faostat'), y);
const regYears = key => years(obsOf(o => o.level === 'region'), key);
const provYears = key => years(obsOf(o => o.level === 'province'), key);
const ctyYears = key => years(obsOf(o => o.level === 'country' && o.dataset === 'faostat'), key);
const growth = (a, b) => fin(a) && fin(b) && b ? (a / b - 1) * 100 : null;
const srcOf = o => o ? (o.source_url ? link(o.source_url, o.source_name) : esc(o.source_name || '')) : '';
const COS = M.companies || [], LAND = M.land || [];
const sitesIn = unitIds => COS.flatMap(c => (c.sites || []).filter(s => (s.province_ids || []).some(i => unitIds.includes(i))).map(s => ({...s, ticker: c.ticker})));

/* ---------- trạng thái ---------- */
const st = {scope: 'vn', layer: 'sat', year: {}, sel: null, ticker: null};
let G = null, map = null, L = null, lay = {};

function loadScript(src, integrity) {
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; if (integrity) { s.integrity = integrity; s.crossOrigin = 'anonymous'; } s.onload = ok; s.onerror = () => no(new Error('Không tải được ' + src)); document.head.append(s); });
}
function loadCss(href, integrity) {
  if ($(`link[href="${href}"]`)) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; if (integrity) { l.integrity = integrity; l.crossOrigin = 'anonymous'; } document.head.append(l);
}

/* ---------- giá trị theo đơn vị đang xem ---------- */
// VN: số tỉnh nếu có cho năm đó, nếu không thì số vùng (gán cho mọi tỉnh trong vùng) — ghi rõ cấp dữ liệu ở chú giải.
// Ưu tiên số vùng (đủ 4 vùng); số tỉnh chỉ tô khi năm đó không có số vùng. Số tỉnh luôn hiện trong tooltip và khi chọn tỉnh.
function vnLevel(key, y) {
  if (obsOf(o => o.level === 'region' && o.year === y && fin(o[key])).length) return 'region';
  if (obsOf(o => o.level === 'province' && o.year === y && fin(o[key])).length) return 'province';
  return null;
}
function yearFor(layer) {
  const key = METRIC[layer]?.[0]; if (!key) return null;
  const ys = st.scope === 'sea' ? ctyYears(key) : [...new Set([...regYears(key), ...provYears(key)])].sort();
  if (!ys.length) return null;
  if (ys.includes(st.year[layer])) return st.year[layer];
  // mặc định: năm mới nhất có số vùng (VN) để cả nước được tô màu
  const ry = st.scope === 'sea' ? [] : regYears(key);
  return ry.length ? ry.at(-1) : ys.at(-1);
}
function unitValue(u, layer, y) {
  const key = METRIC[layer][0];
  if (u.country === 'VNM') {
    const lv = vnLevel(key, y);
    if (lv === 'province') { const o = provObs(u.id, y); return {v: o ? o[key] : null, o, lv}; }
    if (lv === 'region') { const r = XW[u.id]?.region_id; const o = r ? regionObs(r, y) : null; return {v: r ? (o ? o[key] : null) : 0, o, lv: 'region', region: r}; }
    return {v: null, lv: null};
  }
  const o = unitObs(u.id, y); return {v: o ? o[key] : null, o, lv: o ? 'subnational' : null};
}
function natAvgYield(y) { const n = national(y); return n?.yield_kg_per_ha ?? null; }

/* ---------- dựng khung ---------- */
function skeleton(pane) {
  const q = el('section', 'ov-sec rm');
  q.innerHTML = `<header class="ov-sh"><span class="ov-num">0.1</span><div><h3>Nguồn cung cao su nằm ở đâu, vùng nào cho năng suất cao và doanh nghiệp niêm yết hiện diện ở đâu?</h3></div></header>
  <div class="rm-bar">
    <div class="rm-grp"><span class="rm-lbl">Phạm vi</span><div class="rm-seg" data-k="scope"></div></div>
    <div class="rm-grp"><span class="rm-lbl">Lớp dữ liệu</span><div class="rm-seg" data-k="layer"></div></div>
    <div class="rm-grp rm-ygrp"><span class="rm-lbl">Năm</span><select data-k="year" aria-label="Năm dữ liệu"></select></div>
  </div>
  <div class="rm-grid">
    <div class="card rm-mapcard" data-block-id="${BLOCK.map}" data-update-kind="manual" data-cadence="yearly" data-refresh-status="snapshot">
      <div class="rm-map" role="region" aria-label="Bản đồ vùng trồng cao su" tabindex="0"></div>
      <div class="rm-status">Đang tải bản đồ…</div>
      <div class="rm-tools"><button type="button" data-t="in" title="Phóng to" aria-label="Phóng to">+</button><button type="button" data-t="out" title="Thu nhỏ" aria-label="Thu nhỏ">−</button>
        <button type="button" data-t="reset" title="Về khung mặc định" aria-label="Về khung mặc định">⟲</button><button type="button" data-t="fs" title="Toàn màn hình" aria-label="Toàn màn hình">⛶</button>
        <button type="button" data-t="png" title="Lưu ảnh PNG" aria-label="Lưu ảnh PNG">⤓</button></div>
      <div class="rm-legend" aria-live="polite"></div>
    </div>
    <aside class="rm-side" aria-label="Thông tin vùng đang chọn">
      <div class="card"><div class="rm-sel"></div><div class="rm-kpis"></div></div>
      <div class="card rm-hcard" hidden><div class="rm-h4">Lịch sử</div><div class="rm-hist"><canvas></canvas></div><div class="rm-hsel rm-chips"></div></div>
      <div class="card"><div class="rm-h4 rm-rank-t"></div><div class="rm-rank"></div></div>
      <div class="card"><div class="rm-h4 rm-share-t"></div><div class="rm-share"></div><div class="rm-shleg"></div></div>
      <div class="card"><div class="rm-h4 rm-co-t">Doanh nghiệp niêm yết hiện diện</div><div class="rm-chips rm-tk"></div><div class="rm-cos"></div></div>
    </aside>
  </div>
  <div class="pw-src rm-src"></div>`;
  pane.append(q);
  const s2 = el('section', 'ov-sec rm', `<header class="ov-sh"><span class="ov-num">0.2</span><div><h3>Nguồn cung tập trung đến đâu, chênh lệch năng suất và chuyển đổi đất tác động thế nào?</h3></div></header><div class="rm-ins"></div><p class="pw-src-note">Tính tự động từ số liệu đang có trên bản đồ (quy tắc, không phải nhận định); số đổi khi dữ liệu cập nhật.</p>`);
  const s3 = el('section', 'ov-sec rm', `<header class="ov-sh"><span class="ov-num">0.3</span><div><h3>Số liệu vùng trồng chi tiết</h3></div></header>
    <div class="card" data-block-id="${BLOCK.table}" data-update-kind="manual" data-cadence="yearly"><div class="rm-tblbar"><div class="rm-h4" style="margin:0"></div><button type="button" class="rm-csv pf-box">Tải CSV</button></div><div class="tbl-wrap rm-tblw"></div></div>
    <details class="dd rm-more"><summary>Từ điển dữ liệu, nguồn và dữ liệu còn thiếu</summary><div class="body"></div></details>`);
  pane.append(s2, s3);
  return q;
}
function segs(root) {
  const mk = (k, opts, cur, on) => {
    const w = $(`.rm-seg[data-k="${k}"]`, root); w.innerHTML = '';
    opts.forEach(([v, t, dis]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.dataset.v = v; b.disabled = !!dis; b.setAttribute('aria-pressed', String(v === cur)); b.addEventListener('click', () => on(v)); w.append(b); });
  };
  const has = {sat: !!G, area: OBS.some(o => fin(o.planted_area_ha)), prod: OBS.some(o => fin(o.production_tonnes)), yield: OBS.some(o => fin(o.yield_kg_per_ha)), co: COS.some(c => (c.sites || []).length), land: LAND.length > 0};
  mk('scope', SCOPES, st.scope, v => { st.scope = v; st.sel = null; st.moved = false; render(true); });
  mk('layer', LAYERS.map(([k, t]) => [k, t, !has[k]]), st.layer, v => { st.layer = v; render(); });
  const ysel = $('select[data-k="year"]', root), key = METRIC[st.layer]?.[0], y = yearFor(st.layer);
  const ys = key ? (st.scope === 'sea' ? ctyYears(key) : [...new Set([...regYears(key), ...provYears(key)])].sort()) : [];
  $('.rm-ygrp', root).hidden = !ys.length;
  ysel.innerHTML = ys.map(v => `<option value="${v}"${v === y ? ' selected' : ''}>${v}</option>`).join('');
  ysel.onchange = () => { st.year[st.layer] = +ysel.value; render(); };
}

/* ---------- bản đồ ---------- */
function initMap(root) {
  const box = $('.rm-map', root);
  map = L.map(box, {zoomControl: false, attributionControl: true, minZoom: 3, maxZoom: 10, zoomSnap: 0.25, worldCopyJump: false, preferCanvas: true});
  map.attributionControl.setPrefix('').addAttribution('Ranh giới: Natural Earth · Vệ tinh: Ahrends, Harrison et al. (CC BY 4.0)');
  map.createPane('rmLand').style.zIndex = 300; map.createPane('rmSat').style.zIndex = 350; map.createPane('rmUnits').style.zIndex = 400; map.createPane('rmTop').style.zIndex = 450;
  const rLand = L.canvas({pane: 'rmLand'}), rUnits = L.canvas({pane: 'rmUnits', padding: 0.3}), rTop = L.canvas({pane: 'rmTop'});
  const css = getComputedStyle(root);
  lay.land = L.geoJSON({type: 'FeatureCollection', features: G.land.map(f => ({type: 'Feature', properties: {code: f.code, name: f.name}, geometry: {type: 'MultiPolygon', coordinates: f.polys}}))},
    {renderer: rLand, pane: 'rmLand', interactive: true, style: () => ({color: css.getPropertyValue('--rm-cty').trim() || '#7d8697', weight: 1, fillColor: css.getPropertyValue('--rm-land').trim() || '#f1f2f4', fillOpacity: 1})}).addTo(map);
  lay.sat = L.layerGroup(['sea', 'ic'].map(k => { const im = G.meta.images[k]; return L.imageOverlay('../' + im.file, im.bounds, {pane: 'rmSat', opacity: 0.95, alt: 'Vùng cao su nhận diện qua vệ tinh', interactive: false}); }));
  lay.units = L.geoJSON({type: 'FeatureCollection', features: G.units.map(u => ({type: 'Feature', properties: u, geometry: {type: 'MultiPolygon', coordinates: u.polys}}))},
    {renderer: rUnits, pane: 'rmUnits', style: () => ({weight: 0.6, color: '#b9c0cc', fillOpacity: 0}),
     onEachFeature: (f, ly) => {
       ly.on('mouseover', e => { ly.setStyle({weight: 2, color: '#1D2678'}); });
       ly.on('mouseout', () => styleUnits());
       ly.bindTooltip(() => tipUnit(f.properties), {sticky: true, className: 'rm-tip', direction: 'top', offset: [0, -6]});
       ly.on('click', () => select({type: f.properties.country === 'VNM' && st.layer !== 'sat' && unitValue(f.properties, st.layer === 'co' || st.layer === 'land' ? 'area' : st.layer, yearFor(st.layer === 'co' || st.layer === 'land' ? 'area' : st.layer) || 0).lv === 'region' ? 'region' : 'unit', id: f.properties.country === 'VNM' && st.layer !== 'sat' && unitValue(f.properties, 'area', yearFor('area') || 0).lv === 'region' ? XW[f.properties.id]?.region_id : f.properties.id, unit: f.properties.id}));
     }}).addTo(map);
  lay.land.eachLayer(ly => { ly.bindTooltip(() => tipCountry(ly.feature.properties.code), {sticky: true, className: 'rm-tip'}); ly.on('click', () => { if (st.scope === 'sea') select({type: 'country', id: ly.feature.properties.code}); }); });
  lay.top = L.layerGroup().addTo(map); lay.rTop = rTop;
  lay.labels = L.layerGroup().addTo(map);
  const isl = G.meta.islands;
  Object.values(isl).forEach(i => L.marker(i.at, {interactive: false, icon: L.divIcon({className: 'rm-label isl', html: esc(i.name), iconSize: null})}).addTo(lay.labels));
  [['VNM', [14.2, 108.6]], ['LAO', [19.6, 102.5]], ['KHM', [12.8, 104.9]], ['THA', [15.6, 100.9]], ['MMR', [21.0, 95.9]], ['CHN', [24.6, 106.5]], ['MYS', [4.0, 102.0]], ['IDN', [-1.5, 113.5]], ['PHL', [12.5, 122.5]]]
    .forEach(([c, at]) => L.marker(at, {interactive: false, icon: L.divIcon({className: 'rm-label cty', html: esc(CNAME[c]), iconSize: null})}).addTo(lay.labels));
  map.on('click', e => { if (!e.originalEvent?._rmHit) {} });
  map.fitBounds(SCOPE_BOUNDS[st.scope]);
  // khung có thể chưa có kích thước thật lúc dựng (trang ẩn khi khởi động, thẻ 00 ẩn) → đo lại và đặt khung khi hiện ra
  const refit = () => { if (box.offsetWidth) { map.invalidateSize(); if (!st.moved) map.fitBounds(SCOPE_BOUNDS[st.scope]); } };
  addEventListener('sector:ready', () => setTimeout(refit, 50)); setTimeout(refit, 300);
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting && refit())).observe(box);
  map.on('dragstart zoomstart', e => { if (e.originalEvent || e.type === 'dragstart') st.moved = true; });
  const tools = $('.rm-tools', root), card = $('.rm-mapcard', root);
  tools.addEventListener('click', e => {
    const t = e.target.closest('button')?.dataset.t; if (!t) return;
    if (t === 'in') map.zoomIn(); if (t === 'out') map.zoomOut(); if (t === 'reset') { st.sel = null; st.moved = false; map.fitBounds(SCOPE_BOUNDS[st.scope]); render(); }
    if (t === 'fs') { if (document.fullscreenElement) document.exitFullscreen(); else card.requestFullscreen?.(); }
    if (t === 'png') savePng(card);
  });
  document.addEventListener('fullscreenchange', () => setTimeout(() => map.invalidateSize(), 80));
  let last = [0, 0];
  new ResizeObserver(() => { const w = box.offsetWidth, h = box.offsetHeight; if (!w) return; const was = last; last = [w, h]; map.invalidateSize(); if (!st.moved && (Math.abs(w - was[0]) > 40 || Math.abs(h - was[1]) > 40)) map.fitBounds(SCOPE_BOUNDS[st.scope]); }).observe(box);
}

function tipUnit(u) {
  const name = u.country === 'VNM' ? u.name : `${u.name} · ${CNAME[u.country] || u.country}`;
  const sat = G.sat.units[u.id];
  let rows = '', src = '', yr = '';
  if (u.country === 'VNM') {
    const xw = XW[u.id] || {};
    const key = 'planted_area_ha', y = yearFor(st.layer in METRIC ? st.layer : 'area');
    const po = y ? provObs(u.id, y) : null, prev = po ? provObs(u.id, y - 1) : null;
    if (po) {
      rows += dl([['Tổng diện tích', nf(po.planted_area_ha) + ' ha'], ['Tăng trưởng diện tích', sg(growth(po.planted_area_ha, prev?.planted_area_ha))], ['Diện tích thu hoạch', nf(po.harvested_area_ha) + ' ha'],
        ['Sản lượng', nf(po.production_tonnes) + ' tấn'], ['Tăng trưởng sản lượng', sg(growth(po.production_tonnes, prev?.production_tonnes))], ['Năng suất', nf(po.yield_kg_per_ha ?? (fin(po.production_tonnes) && fin(po.harvested_area_ha) && po.harvested_area_ha ? po.production_tonnes / po.harvested_area_ha * 1000 : null)) + ' kg/ha'],
        ['Tỷ trọng sản lượng cả nước', pct(fin(po.production_tonnes) && fin(national(y)?.production_tonnes) ? po.production_tonnes / national(y).production_tonnes * 100 : null)]]);
      src = srcOf(po); yr = `Năm ${y}`;
    } else if (xw.region_id) {
      const ro = y ? regionObs(xw.region_id, y) : null;
      rows += `<div style="margin-top:4px;color:#6b7280">Chưa có số cấp tỉnh đã xác minh. Vùng <b>${esc(REG[xw.region_id])}</b>${ro ? ` năm ${y}: ${nf(ro.planted_area_ha)} ha, ${nf(ro.production_tonnes)} tấn` : ''}.</div>`;
      if (ro) { src = srcOf(ro); }
    } else rows += '<div style="margin-top:4px;color:#6b7280">Không thuộc vùng cao su theo phân vùng thống kê.</div>';
    rows += dl([['Tỉnh từ 01/07/2025', esc(xw.current_province_name || '–')]]);
  } else {
    const y = Math.max(0, ...years(obsOf(o => o.level === 'subnational' && o.province_id === u.id), 'planted_area_ha'), ...years(obsOf(o => o.level === 'subnational' && o.province_id === u.id), 'production_tonnes'));
    const o = y ? unitObs(u.id, y) : null;
    if (o) { rows += dl([['Diện tích trồng', nf(o.planted_area_ha) + ' ha'], ['Diện tích khai thác', nf(o.harvested_area_ha) + ' ha'], ['Sản lượng', nf(o.production_tonnes) + ' tấn']]); src = srcOf(o); yr = `Năm ${y}`; }
  }
  const cos = [...new Set(sitesIn([u.id]).map(s => s.ticker))];
  rows += dl([['Nhận diện qua vệ tinh (~2020)', sat ? nf(sat.ha) + ' ha' : '–'], ['Doanh nghiệp niêm yết', cos.length ? esc(cos.join(', ')) : '–']]);
  const lp = LAND.filter(p => p.province_id === u.id);
  if (lp.length) rows += dl([['Dự án chuyển đổi đất', nf(lp.length) + ' dự án']]);
  return `<b>${esc(name)}</b>${yr ? ` <span style="color:#6b7280">· ${yr}</span>` : ''}${rows}${src ? `<div class="rm-tsrc">Nguồn: ${src}</div>` : ''}`;
}
function tipCountry(c) {
  const key = METRIC[st.layer]?.[0] || 'production_tonnes', y = st.scope === 'sea' ? (yearFor(st.layer in METRIC ? st.layer : 'prod') || ctyYears('production_tonnes').at(-1)) : ctyYears('production_tonnes').at(-1);
  const o = y ? ctyObs(c, y) : null, p = y ? ctyObs(c, y - 1) : null;
  return `<b>${esc(CNAME[c] || c)}</b>${o ? ` <span style="color:#6b7280">· ${y}</span>` : ''}` + dl([['Diện tích thu hoạch', o ? nf(o.harvested_area_ha) + ' ha' : '–'], ['Sản lượng', o ? nf(o.production_tonnes) + ' tấn' : '–'],
    ['Tăng trưởng sản lượng', sg(growth(o?.production_tonnes, p?.production_tonnes))], ['Năng suất', o && fin(o.production_tonnes) && fin(o.harvested_area_ha) ? nf(o.production_tonnes / o.harvested_area_ha * 1000) + ' kg/ha' : '–'],
    ['Nhận diện qua vệ tinh (~2020)', fin(G.sat.countries[c]) ? nf(G.sat.countries[c]) + ' ha' : '–']]) + (o ? `<div class="rm-tsrc">Nguồn: ${srcOf(o)}</div>` : '');
}
const dl = rows => '<dl>' + rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('') + '</dl>';

function styleUnits() {
  const show = new Set(SCOPE_UNITS[st.scope]);
  const layer = st.layer, y = yearFor(layer), nat = natAvgYield(y);
  const coUnits = new Set(COS.filter(c => !st.ticker || c.ticker === st.ticker).flatMap(c => (c.sites || []).flatMap(s => s.province_ids || [])));
  const landUnits = new Set(LAND.map(p => p.province_id).filter(Boolean));
  const selUnits = selectionUnits();
  lay.units.eachLayer(ly => {
    const u = ly.feature.properties, vis = show.has(u.country);
    let s = {weight: 0.6, color: '#b9c0cc', fillOpacity: 0, opacity: vis ? 0.9 : 0, interactive: vis};
    if (vis) {
      if (layer === 'area' || layer === 'yield') {
        const r = unitValue(u, layer === 'yield' ? 'yield' : 'area', y);
        const v = r.v;
        const c = layer === 'area' ? areaColor(v) : (r.lv && r.region === null && u.country === 'VNM' ? ZERO : yieldColor(fin(v) && fin(nat) ? (v / nat - 1) * 100 : null));
        s = {...s, fillColor: c, fillOpacity: c === ZERO ? 0 : (c === NODATA ? 0.55 : 0.9), color: r.lv === 'region' ? (c === NODATA || c === ZERO ? '#c9ced6' : c) : '#9aa3b2', weight: r.lv === 'region' ? 0.4 : 0.6};
        if (u.country !== 'VNM' && !r.o) s = {...s, fillOpacity: 0, color: '#b9c0cc'};
      } else if (layer === 'prod') {
        s = {...s, color: '#b9c0cc'};
      } else if (layer === 'co') {
        if (coUnits.has(u.id)) s = {...s, fillColor: '#8997D6', fillOpacity: 0.45, color: '#1D2678', weight: 1.4};
      } else if (layer === 'land') {
        if (landUnits.has(u.id)) s = {...s, fillColor: '#f5b041', fillOpacity: 0.55, color: '#b9650c', weight: 1.4};
      }
      if (selUnits.has(u.id)) s = {...s, color: '#1D2678', weight: 2.4, opacity: 1};
    }
    ly.setStyle(s);
  });
  lay.land.eachLayer(ly => {
    const c = ly.feature.properties.code, css = getComputedStyle($('.rm'));
    let fill = css.getPropertyValue('--rm-land').trim() || '#f1f2f4';
    if (st.scope === 'sea' && (layer === 'area' || layer === 'yield')) {
      const o = y ? ctyObs(c, y) : null;
      if (layer === 'area') fill = o ? areaColor(o.harvested_area_ha) : fill;
      else { const wy = worldYield(y); fill = o && fin(o.production_tonnes) && fin(o.harvested_area_ha) && wy ? yieldColor((o.production_tonnes / o.harvested_area_ha * 1000 / wy - 1) * 100) : fill; }
    }
    ly.setStyle({fillColor: fill, weight: st.sel?.type === 'country' && st.sel.id === c ? 2.4 : 1, color: st.sel?.type === 'country' && st.sel.id === c ? '#1D2678' : (css.getPropertyValue('--rm-cty').trim() || '#7d8697')});
  });
}
function worldYield(y) { const w = pick(obsOf(o => o.level === 'world'), y); return w && fin(w.production_tonnes) && fin(w.harvested_area_ha) ? w.production_tonnes / w.harvested_area_ha * 1000 : null; }

function drawTop() {
  lay.top.clearLayers();
  const layer = st.layer;
  if (layer === 'prod') {
    const y = yearFor('prod');
    const pts = bubblePoints(y);
    const max = Math.max(1, ...pts.map(p => p.v));
    pts.forEach(p => L.circleMarker(p.at, {renderer: lay.rTop, pane: 'rmTop', radius: 4 + 30 * Math.sqrt(p.v / max), color: '#14532D', weight: 1.2, fillColor: '#22C55E', fillOpacity: 0.55})
      .bindTooltip(`<b>${esc(p.name)}</b> · ${y}<dl><dt>Sản lượng</dt><dd>${nf(p.v)} tấn</dd><dt>Cấp dữ liệu</dt><dd>${esc(p.lvl)}</dd></dl><div class="rm-tsrc">Vị trí bong bóng là tâm vùng/đơn vị hành chính, không phải vị trí vườn cây. Nguồn: ${srcOf(p.o)}</div>`, {className: 'rm-tip', sticky: true})
      .on('click', () => select(p.sel)).addTo(lay.top));
  }
  if (layer === 'co') {
    const byUnit = {};
    COS.filter(c => !st.ticker || c.ticker === st.ticker).forEach(c => (c.sites || []).forEach(s => (s.province_ids || []).forEach(i => (byUnit[i] = byUnit[i] || new Set()).add(c.ticker))));
    Object.entries(byUnit).forEach(([id, set]) => { const u = G.units.find(x => x.id === id); if (!u?.center || !SCOPE_UNITS[st.scope].includes(u.country)) return;
      L.marker([u.center[1], u.center[0]], {pane: 'rmTop', interactive: false, icon: L.divIcon({className: 'rm-label tk', html: esc([...set].join(' · ')), iconSize: null})}).addTo(lay.top); });
  }
  if (layer === 'land') {
    const by = {}; LAND.forEach(p => { if (p.province_id) (by[p.province_id] = by[p.province_id] || []).push(p); });
    Object.entries(by).forEach(([id, ps]) => { const u = G.units.find(x => x.id === id); if (!u?.center) return;
      const ha = ps.reduce((s, p) => s + (fin(p.rubber_area_affected_ha) ? p.rubber_area_affected_ha : fin(p.project_area_ha) ? p.project_area_ha : 0), 0);
      L.marker([u.center[1], u.center[0]], {pane: 'rmTop', interactive: false, icon: L.divIcon({className: 'rm-label tk', html: `${ps.length} dự án${ha ? ' · ' + nf(ha) + ' ha' : ''}`, iconSize: null})}).addTo(lay.top);
      const tk = el('span'); });
    $$('.leaflet-marker-icon.rm-label.tk').forEach(n => { n.style.background = '#b9650c'; });
  }
  if (st.scope !== 'sea' && layer !== 'co' && layer !== 'land' && map.getZoom() >= 6.5) {
    G.units.filter(u => u.country === 'VNM' && u.center && (G.sat.units[u.id]?.ha || 0) > 3000).forEach(u =>
      L.marker([u.center[1], u.center[0]], {pane: 'rmTop', interactive: false, icon: L.divIcon({className: 'rm-label', html: esc(u.name), iconSize: null})}).addTo(lay.top));
  }
}
function bubblePoints(y) {
  const out = [];
  if (st.scope === 'sea') {
    Object.keys(CNAME).forEach(c => { const o = ctyObs(c, y); const lf = G.land.find(l => l.code === c); if (!o || !fin(o.production_tonnes) || !lf) return;
      const at = {VNM: [14.2, 107.8], LAO: [18.5, 103.5], KHM: [12.6, 105.2], THA: [13.5, 100.8], MMR: [17.5, 96.3], CHN: [21.8, 102.8], MYS: [3.6, 102.4], IDN: [-0.8, 102.5], PHL: [8.2, 124.6], IND: [10.0, 76.8]}[c];
      if (at) out.push({at, v: o.production_tonnes, name: CNAME[c], o, lvl: c === 'CHN' ? 'quốc gia (bong bóng đặt ở vùng trồng phía nam)' : 'quốc gia', sel: {type: 'country', id: c}}); });
    return out;
  }
  const lv = vnLevel('production_tonnes', y);
  if (lv === 'province') {
    G.units.filter(u => u.country === 'VNM').forEach(u => { const o = provObs(u.id, y); if (o && fin(o.production_tonnes) && o.production_tonnes > 0) out.push({at: [u.center[1], u.center[0]], v: o.production_tonnes, name: u.name, o, lvl: 'tỉnh', sel: {type: 'unit', id: u.id, unit: u.id}}); });
  } else if (lv === 'region') {
    Object.keys(REG).forEach(r => { const o = regionObs(r, y); if (!o || !fin(o.production_tonnes)) return;
      const us = G.units.filter(u => XW[u.id]?.region_id === r && u.center); const w = us.map(u => (G.sat.units[u.id]?.ha || 0) + 1), W = w.reduce((a, b) => a + b, 0);
      const at = [us.reduce((s, u, i) => s + u.center[1] * w[i], 0) / W, us.reduce((s, u, i) => s + u.center[0] * w[i], 0) / W];
      out.push({at, v: o.production_tonnes, name: REG[r], o, lvl: 'vùng (tâm đặt theo trọng số diện tích nhận diện vệ tinh)', sel: {type: 'region', id: r}}); });
  }
  if (st.scope === 'ic') ['LAO', 'KHM'].forEach(c => { G.units.filter(u => u.country === c).forEach(u => { const ys = years(obsOf(o => o.level === 'subnational' && o.province_id === u.id), 'production_tonnes'); const o = ys.length ? unitObs(u.id, ys.at(-1)) : null;
    if (o && o.production_tonnes > 0) out.push({at: [u.center[1], u.center[0]], v: o.production_tonnes, name: `${u.name} (${o.year})`, o, lvl: 'tỉnh', sel: {type: 'unit', id: u.id, unit: u.id}}); }); });
  return out;
}

function legend() {
  const g = $('.rm-legend'), layer = st.layer, y = yearFor(layer);
  const sw = (c, t, circ) => `<div class="rm-sw"><i class="${circ ? 'c' : ''}" style="background:${c}"></i>${esc(t)}</div>`;
  let h = '';
  if (layer === 'sat') h = `<b>Vùng nhận diện có cao su</b>${sw('#14532D', 'Mật độ cao (> 75% ô 1 km)')}${sw('#22C55E', 'Trung bình')}${sw('#DCFCE7', 'Thấp (rải rác)')}<small>Ảnh vệ tinh Sentinel-2, năm ~2020, lưới 1 km (Đông Dương) / 2 km (Đông Nam Á). Diện tích nhận diện ≠ diện tích thống kê. Ranh giới tỉnh: 63 tỉnh trước 01/07/2025.</small>`;
  if (layer === 'area') { const lv = st.scope === 'sea' ? 'quốc gia (diện tích thu hoạch, FAOSTAT)' : (vnLevel('planted_area_ha', y) === 'province' ? 'tỉnh' : 'vùng (mỗi tỉnh tô màu của vùng)'); h = `<b>Diện tích cao su · ${y ?? '–'}</b>` + AREA_BINS.map((b, i) => sw(b[1], AREA_LBL[i])).join('') + sw(NODATA, 'Không có dữ liệu') + `<small>Đơn vị ha. Cấp dữ liệu: ${esc(lv)}.</small>`; }
  if (layer === 'prod') h = `<b>Sản lượng · ${y ?? '–'}</b>${sw('#22C55E', 'Diện tích vòng tròn tỷ lệ với sản lượng (tấn)', true)}<small>Vị trí vòng tròn là tâm vùng/đơn vị hành chính, không phải vị trí vườn cây.</small>`;
  if (layer === 'yield') { const nat = st.scope === 'sea' ? worldYield(y) : natAvgYield(y); h = `<b>Năng suất so bình quân · ${y ?? '–'}</b>` + YIELD_C.map((b, i) => sw(b[1], YIELD_L[i])).join('') + sw(NODATA, 'Không có dữ liệu') + `<small>Bình quân ${st.scope === 'sea' ? 'thế giới' : 'cả nước'}: ${nf(nat)} kg/ha thu hoạch.</small>`; }
  if (layer === 'co') h = `<b>Doanh nghiệp niêm yết</b>${sw('#8997D6', 'Tỉnh có nông trường/dự án đã xác minh')}<small>Vị trí ở cấp tỉnh theo tài liệu doanh nghiệp; không tự tạo tọa độ nông trường. Bấm mã bên phải để lọc.</small>`;
  if (layer === 'land') h = `<b>Chuyển đổi đất cao su</b>${sw('#f5b041', 'Tỉnh có dự án chuyển đổi đã có văn bản')}<small>Chỉ dự án có tài liệu; không coi mọi vườn cây gần KCN là sẽ chuyển đổi. Trạng thái pháp lý xem ở danh sách bên phải.</small>`;
  g.innerHTML = h;
}

/* ---------- chọn vùng / tỉnh / nước ---------- */
function selectionUnits() {
  const s = st.sel; if (!s) return new Set();
  if (s.type === 'region') return new Set(Object.entries(XW).filter(([, x]) => x.region_id === s.id).map(([k]) => k));
  if (s.type === 'unit') return new Set([s.id]);
  return new Set();
}
function select(s) { st.sel = s; render(); }

function side() {
  const s = st.sel, y = yearFor(st.layer in METRIC ? st.layer : 'area') || natYears('planted_area_ha').at(-1);
  let title = st.scope === 'sea' ? 'Đông Nam Á' : 'Việt Nam', subt = '', o = null, prev = null, units = [];
  if (!s) {
    if (st.scope === 'sea') {
      const ys = ctyYears('production_tonnes'), yy = ys.includes(y) ? y : ys.at(-1);
      const sum = (yr, k) => { const v = Object.keys(CNAME).map(c => ctyObs(c, yr)?.[k]); return v.some(fin) ? v.filter(fin).reduce((a, b) => a + b, 0) : null; };
      o = yy ? {year: yy, harvested_area_ha: sum(yy, 'harvested_area_ha'), production_tonnes: sum(yy, 'production_tonnes'), source_name: 'FAOSTAT (FAO) · QCL, mục 836', source_url: ctyObs('VNM', yy)?.source_url} : null;
      prev = yy ? {harvested_area_ha: sum(yy - 1, 'harvested_area_ha'), production_tonnes: sum(yy - 1, 'production_tonnes')} : null;
      subt = o ? `Tổng ${Object.keys(CNAME).length} nước trên bản đồ · năm ${yy} · FAOSTAT · bấm một nước để xem riêng` : 'Bấm một quốc gia để xem số liệu';
    }
    else { const ys = [...new Set([...natYears('planted_area_ha'), ...natYears('production_tonnes')])].sort(); const yy = ys.includes(y) ? y : ys.at(-1); o = yy ? national(yy) : null; prev = yy ? national(yy - 1) : null; subt = o ? `Toàn quốc · năm ${yy}` : ''; }
    units = G ? G.units.filter(u => u.country === 'VNM').map(u => u.id) : [];
  } else if (s.type === 'region') { o = regionObs(s.id, y) || regionObs(s.id, regYears('planted_area_ha').at(-1)); prev = o ? regionObs(s.id, o.year - 1) : null; title = REG[s.id]; subt = o ? `Vùng · năm ${o.year}` : 'Vùng'; units = [...selectionUnits()]; }
  else if (s.type === 'unit') { const u = G.units.find(x => x.id === s.id); title = u?.country === 'VNM' ? u.name : `${u?.name} · ${CNAME[u?.country] || ''}`;
    const rows = u?.country === 'VNM' ? obsOf(x => x.level === 'province' && x.province_id === s.id) : obsOf(x => x.level === 'subnational' && x.province_id === s.id);
    o = rows.sort((a, b) => b.year - a.year)[0] || null; prev = o ? rows.find(r => r.year === o.year - 1) : null; subt = (u?.country === 'VNM' ? 'Tỉnh (ranh giới trước 01/07/2025' + (XW[s.id] ? '; nay thuộc ' + XW[s.id].current_province_name : '') + ')' : 'Tỉnh/bang') + (o ? ` · năm ${o.year}` : ''); units = [s.id]; }
  else if (s.type === 'country') { const ys = ctyYears('production_tonnes'); const yy = ys.includes(y) ? y : ys.at(-1); o = yy ? ctyObs(s.id, yy) : null; prev = yy ? ctyObs(s.id, yy - 1) : null; title = CNAME[s.id] || s.id; subt = o ? `Quốc gia · năm ${o.year} · FAOSTAT` : 'Quốc gia'; }
  $('.rm-sel').innerHTML = `<div><h3>${esc(title)}</h3><p>${esc(subt)}</p></div>${s ? '<button type="button">Bỏ chọn</button>' : ''}`;
  $('.rm-sel button')?.addEventListener('click', () => select(null));
  const yl = o && fin(o.production_tonnes) && fin(o.harvested_area_ha) && o.harvested_area_ha ? o.production_tonnes / o.harvested_area_ha * 1000 : null;
  const satHa = s?.type === 'country' ? G?.sat.countries[s.id] : !s && st.scope === 'sea' ? Object.keys(CNAME).reduce((a, c) => a + (G?.sat.countries[c] || 0), 0) : units.reduce((a, id) => a + (G?.sat.units[id]?.ha || 0), 0);
  const k = (l, v, u, sub) => `<div class="rm-kpi"><div class="l">${esc(l)}</div><div class="v">${v}<small>${esc(u)}</small></div><div class="s">${sub || ''}</div></div>`;
  $('.rm-kpis').innerHTML = !o && s?.type !== 'country' && !satHa ? '<p class="rm-empty">Chưa có số liệu đã xác minh cho đơn vị này.</p>' :
    k('Tổng diện tích', nf(o?.planted_area_ha), 'ha', fin(o?.planted_area_ha) ? sg(growth(o.planted_area_ha, prev?.planted_area_ha)) + ' so năm trước' : 'Không công bố')
    + k('Diện tích khai thác', nf(o?.harvested_area_ha), 'ha', fin(o?.harvested_area_ha) && fin(o?.planted_area_ha) ? pct(o.harvested_area_ha / o.planted_area_ha * 100) + ' tổng diện tích' : '')
    + k('Sản lượng', nf(o?.production_tonnes), 'tấn', fin(o?.production_tonnes) ? sg(growth(o.production_tonnes, prev?.production_tonnes)) + ' so năm trước' : '')
    + k('Năng suất', nf(o?.yield_kg_per_ha ?? yl), 'kg/ha', fin(o?.yield_kg_per_ha) ? 'theo nguồn' : fin(yl) ? 'tính = sản lượng ÷ diện tích thu hoạch' : '')
    + `<div class="rm-kpi" style="grid-column:1/-1"><div class="l">Nhận diện qua vệ tinh (~2020)</div><div class="v">${nf(satHa)}<small>ha</small></div><div class="s">Không phải số thống kê${o && fin(o.planted_area_ha) && satHa ? ' · bằng ' + pct(satHa / o.planted_area_ha * 100, 0) + ' tổng diện tích ' + o.year : ''}${o ? ' · Nguồn số liệu: ' + srcOf(o) : ''}</div></div>`;
  rank(); share(); companies(units); history();
}
function rank() {
  const layer = st.layer in METRIC ? st.layer : 'area', key = METRIC[layer][0], y = yearFor(layer), host = $('.rm-rank'), unit = METRIC[layer][2];
  let rows = [];
  if (st.layer === 'sat' && G) {
    $('.rm-rank-t').textContent = st.scope === 'sea' ? 'Diện tích nhận diện qua vệ tinh theo nước (ha)' : 'Tỉnh có diện tích nhận diện qua vệ tinh lớn nhất (ha)';
    rows = st.scope === 'sea' ? Object.entries(G.sat.countries).map(([c, v]) => ({n: CNAME[c] || c, v, sel: {type: 'country', id: c}}))
      : G.units.filter(u => SCOPE_UNITS[st.scope].includes(u.country)).map(u => ({n: u.country === 'VNM' ? u.name : `${u.name} (${ISO2[u.country]})`, v: G.sat.units[u.id]?.ha, sel: {type: 'unit', id: u.id}}));
  } else if (st.scope === 'sea') {
    $('.rm-rank-t').textContent = `${METRIC[layer][1]} theo nước · ${y ?? '–'} (${unit})`;
    rows = Object.keys(CNAME).map(c => { const o = y ? ctyObs(c, y) : null; const v = !o ? null : layer === 'yield' ? (fin(o.production_tonnes) && o.harvested_area_ha ? o.production_tonnes / o.harvested_area_ha * 1000 : null) : layer === 'area' ? o.harvested_area_ha : o.production_tonnes; return {n: CNAME[c], v, sel: {type: 'country', id: c}}; });
  } else {
    const lv = vnLevel(key, y);
    $('.rm-rank-t').textContent = `${METRIC[layer][1]} theo ${lv === 'province' ? 'tỉnh' : 'vùng'} · ${y ?? '–'} (${unit})`;
    rows = lv === 'province' ? (G?.units || []).filter(u => u.country === 'VNM').map(u => ({n: u.name, v: provObs(u.id, y)?.[key], sel: {type: 'unit', id: u.id}}))
      : Object.keys(REG).map(r => ({n: REG[r], v: regionObs(r, y)?.[key], sel: {type: 'region', id: r}}));
  }
  rows = rows.filter(r => fin(r.v) && r.v > 0).sort((a, b) => b.v - a.v).slice(0, 12);
  const max = Math.max(1, ...rows.map(r => r.v));
  host.innerHTML = rows.length ? '' : '<p class="rm-empty">Chưa có số liệu.</p>';
  rows.forEach(r => { const b = el('button', '', `<span>${esc(r.n)}</span><span class="bar" style="width:${(r.v / max * 100).toFixed(1)}%"></span><span class="n">${nf(r.v)}</span>`); b.type = 'button';
    b.setAttribute('aria-current', String(!!st.sel && st.sel.type === r.sel.type && st.sel.id === r.sel.id)); b.addEventListener('click', () => select(r.sel)); host.append(b); });
}
function share() {
  const y = yearFor('prod') || regYears('production_tonnes').at(-1);
  let parts = [];
  if (st.scope === 'sea') {
    $('.rm-share-t').textContent = `Tỷ trọng sản lượng các nước trên bản đồ · ${y ?? '–'}`;
    parts = Object.keys(CNAME).map((c, i) => ({n: CNAME[c], v: y ? ctyObs(c, y)?.production_tonnes : null, c: CTY_C[i % CTY_C.length]}));
  } else {
    const lv = vnLevel('production_tonnes', y);
    $('.rm-share-t').textContent = `Tỷ trọng sản lượng theo vùng · ${y ?? '–'}`;
    parts = lv ? Object.keys(REG).map(r => ({n: REG[r], v: lv === 'province' ? (G?.units || []).filter(u => XW[u.id]?.region_id === r).reduce((s, u) => { const v = provObs(u.id, y)?.production_tonnes; return fin(v) ? (s ?? 0) + v : s; }, null) : regionObs(r, y)?.production_tonnes, c: REG_C[r]})) : [];
  }
  parts = parts.filter(p => fin(p.v) && p.v > 0); const T = parts.reduce((s, p) => s + p.v, 0);
  $('.rm-share').innerHTML = parts.map(p => `<i style="width:${(p.v / T * 100).toFixed(2)}%;background:${p.c}" title="${esc(p.n)}: ${pct(p.v / T * 100)}"></i>`).join('');
  $('.rm-shleg').innerHTML = parts.length ? parts.map(p => `<span><i style="background:${p.c}"></i>${esc(p.n)} ${pct(p.v / T * 100)}</span>`).join('') : '<span class="rm-empty">Chưa có số liệu.</span>';
  $('.rm-share').parentElement.querySelector('.rm-shleg').insertAdjacentHTML('beforeend', parts.length ? `<span style="color:var(--rm-muted)">Mẫu số = tổng các ${st.scope === 'sea' ? 'nước có số' : 'vùng'} (có thể lệch nhẹ số cả nước do làm tròn nguồn).</span>` : '');
}
function companies(units) {
  const tk = $('.rm-tk'), list = $('.rm-cos');
  tk.innerHTML = COS.filter(c => (c.sites || []).length).map(c => `<button type="button" data-t="${esc(c.ticker)}" aria-pressed="${st.ticker === c.ticker}">${esc(c.ticker)}</button>`).join('');
  tk.onclick = e => { const b = e.target.closest('button'); if (!b) return; st.ticker = st.ticker === b.dataset.t ? null : b.dataset.t; if (st.ticker && st.layer !== 'co') st.layer = 'co';
    if (st.ticker && map) { const ids = COS.find(c => c.ticker === st.ticker).sites.flatMap(s => s.province_ids || []); const ls = []; lay.units.eachLayer(l => { if (ids.includes(l.feature.properties.id)) ls.push(l); });
      if (ls.length) { const sc = new Set(ls.map(l => l.feature.properties.country)); if (sc.has('THA') || sc.has('MMR')) st.scope = 'sea'; else if (sc.has('LAO') || sc.has('KHM')) st.scope = st.scope === 'sea' ? 'sea' : 'ic';
        map.fitBounds(L.featureGroup(ls).getBounds().pad(0.6), {maxZoom: 7.5}); } }
    render(false); };
  if (st.layer === 'land') { landList(units); return; }
  $('.rm-co-t').textContent = st.ticker ? `${st.ticker}: nông trường, dự án đã xác minh` : st.sel ? 'Doanh nghiệp niêm yết tại vùng đang chọn' : 'Doanh nghiệp niêm yết hiện diện';
  let rows = st.ticker ? COS.find(c => c.ticker === st.ticker).sites.map(s => ({...s, ticker: st.ticker})) : st.sel && st.sel.type !== 'country' ? sitesIn(units) : st.sel?.type === 'country' ? COS.flatMap(c => (c.sites || []).filter(s => s.country_code === ISO2[st.sel.id]).map(s => ({...s, ticker: c.ticker}))) : [];
  if (!st.ticker && !st.sel) {
    list.innerHTML = COS.map(c => { const a = c.area_by_country || {}; return `<div class="rm-co"><b>${esc(c.ticker)}</b> · ${esc(c.name)}${c.exchange ? ` <span style="color:var(--rm-muted)">(${esc(c.exchange)})</span>` : ''}<p>${(c.sites || []).length} nông trường/dự án đã xác minh${fin(a.total) ? ` · ${nf(a.total)} ha (${a.year})` : ''}${fin(c.gvr_ownership_pct) ? ` · GVR sở hữu ${nf(c.gvr_ownership_pct, 2)}%` : ''}</p></div>`; }).join('') || '<p class="rm-empty">Chưa có dữ liệu doanh nghiệp.</p>';
    return;
  }
  list.innerHTML = rows.length ? rows.map(s => `<div class="rm-co"><b>${esc(s.ticker)}</b> · ${esc(s.name)}<p>${esc([s.commune, s.district, s.province_source, {VN: '', LA: 'Lào', KH: 'Campuchia'}[s.country_code]].filter(Boolean).join(', '))}${s.province_level === 'current' ? ' (tên tỉnh sau 01/07/2025)' : ''}${fin(s.rubber_area_ha) ? ` · cao su ${nf(s.rubber_area_ha)} ha` : ''}${fin(s.tapping_area_ha) ? ` · khai thác ${nf(s.tapping_area_ha)} ha` : ''}${fin(s.project_ownership_pct) ? ` · sở hữu ${nf(s.project_ownership_pct, 2)}%` : ''}${s.consolidation ? ` · ${esc({direct: 'trực tiếp quản lý', subsidiary: 'công ty con (hợp nhất)', associate: 'công ty liên kết'}[s.consolidation] || s.consolidation)}` : ''}${s.year ? ` · ${s.year}` : ''}</p><p>Nguồn: ${srcOf(s)}</p></div>`).join('')
    : '<p class="rm-empty">Chưa có nông trường/dự án đã xác minh trong vùng này.</p>';
}
function landList(units) {
  $('.rm-co-t').textContent = st.sel ? 'Dự án chuyển đổi đất trong vùng đang chọn' : 'Dự án chuyển đổi đất cao su';
  const rows = LAND.filter(p => !st.sel || st.sel.type === 'country' || units.includes(p.province_id)).filter(p => !st.ticker || (p.companies || []).some(c => c.ticker === st.ticker));
  $('.rm-cos').innerHTML = rows.length ? rows.map(p => { const s = STATUS[p.status]; return `<div class="rm-proj"><b>${esc(p.project_name)}</b>${s ? `<span class="rm-st s${s.i}">${esc(s.l)}</span>` : ''}<br>
    ${esc((p.companies || []).map(c => c.ticker + (c.role ? ' (' + c.role + (fin(c.ownership_pct) ? ' ' + nf(c.ownership_pct, 2) + '%' : '') + ')' : '')).join(', '))}
    ${esc([p.district, p.province_source].filter(Boolean).join(', '))}<br>
    Đất dự án ${nf(p.project_area_ha)} ha · cao su bị ảnh hưởng ${nf(p.rubber_area_affected_ha)} ha${fin(p.compensation_bvnd) ? ` · bồi thường ${nf(p.compensation_bvnd, 1)} tỷ đồng${p.compensation_status ? ' (' + esc(p.compensation_status) + ')' : ''}` : ''}${p.status_date ? ` · mốc ${esc(p.status_date)}` : ''}${p.decision_no ? ` · ${esc(p.decision_no)}` : ''}${p.timeline ? ` · dự kiến ${esc(p.timeline)}` : ''}<br>Nguồn: ${srcOf(p)}</div>`; }).join('')
    : '<p class="rm-empty">Chưa có dự án đã xác minh trong vùng này.</p>';
}
let hChart = null, hMetric = 'planted_area_ha';
function history() {
  const card = $('.rm-hcard'), s = st.sel;
  let rows = [];
  if (!s && st.scope !== 'sea') rows = NAT();
  else if (s?.type === 'region') rows = obsOf(o => o.level === 'region' && o.region_id === s.id);
  else if (s?.type === 'unit') rows = obsOf(o => (o.level === 'province' || o.level === 'subnational') && o.province_id === s.id);
  else if (s?.type === 'country') rows = obsOf(o => o.level === 'country' && o.country_code === s.id && o.dataset === 'faostat');
  rows = rows.map(r => ({...r, yk: fin(r.yield_kg_per_ha) ? r.yield_kg_per_ha : fin(r.production_tonnes) && r.harvested_area_ha ? r.production_tonnes / r.harvested_area_ha * 1000 : null})).sort((a, b) => a.year - b.year);
  const M3 = [['planted_area_ha', 'Diện tích', 'ha'], ['harvested_area_ha', 'Thu hoạch', 'ha'], ['production_tonnes', 'Sản lượng', 'tấn'], ['yk', 'Năng suất', 'kg/ha']].filter(([k]) => rows.filter(r => fin(r[k])).length >= 2);
  card.hidden = !M3.length || !window.Chart;
  if (card.hidden) return;
  if (!M3.some(m => m[0] === hMetric)) hMetric = M3[0][0];
  $('.rm-hsel').innerHTML = M3.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${k === hMetric}">${esc(t)}</button>`).join('');
  $('.rm-hsel').onclick = e => { const b = e.target.closest('button'); if (b) { hMetric = b.dataset.k; history(); } };
  const m = M3.find(x => x[0] === hMetric), pts = rows.filter(r => fin(r[hMetric]));
  $('.rm-hcard .rm-h4').textContent = `Lịch sử ${m[1].toLowerCase()} (${m[2]})`;
  if (hChart) hChart.destroy();
  hChart = new Chart($('.rm-hist canvas'), {type: 'line', data: {labels: pts.map(r => r.year), datasets: [{data: pts.map(r => r[hMetric]), borderColor: '#15803D', backgroundColor: 'rgba(34,197,94,.15)', fill: true, tension: 0.2, pointRadius: 3}]},
    options: {responsive: true, maintainAspectRatio: false, plugins: {legend: {display: false}, tooltip: {callbacks: {label: c => `${nf(c.raw)} ${m[2]}`, afterLabel: c => (pts[c.dataIndex].data_status === 'preliminary' ? 'Số sơ bộ · ' : '') + (pts[c.dataIndex].source_name || '')}}},
      scales: {x: {grid: {display: false}}, y: {beginAtZero: true, ticks: {callback: v => nf(v)}}}}});
}

/* ---------- insight (tính từ dữ liệu) ---------- */
function insights() {
  const host = $('.rm-ins'); const cards = [];
  const y = regYears('production_tonnes').at(-1);
  if (y) {
    const rs = Object.keys(REG).map(r => ({r, o: regionObs(r, y)})).filter(x => x.o);
    const A = rs.reduce((s, x) => s + (x.o.planted_area_ha || 0), 0), P = rs.reduce((s, x) => s + (x.o.production_tonnes || 0), 0);
    const top = [...rs].sort((a, b) => (b.o.production_tonnes || 0) - (a.o.production_tonnes || 0)).slice(0, 2);
    const sa = top.reduce((s, x) => s + (x.o.planted_area_ha || 0), 0) / A * 100, sp = top.reduce((s, x) => s + (x.o.production_tonnes || 0), 0) / P * 100;
    const hhi = rs.reduce((s, x) => s + Math.pow((x.o.production_tonnes || 0) / P * 100, 2), 0);
    cards.push(['Mức tập trung nguồn cung', pct(sp), `${top.map(x => REG[x.r]).join(' và ')} chiếm ${pct(sa)} diện tích và ${pct(sp)} sản lượng cao su Việt Nam năm ${y}. Chỉ số HHI theo sản lượng 4 vùng: ${nf(hhi)} (trên 2.500 là tập trung cao).`, srcOf(top[0].o)]);
    const yl = rs.map(x => ({r: x.r, v: x.o.yield_kg_per_ha ?? (x.o.harvested_area_ha ? x.o.production_tonnes / x.o.harvested_area_ha * 1000 : null)})).filter(x => fin(x.v)).sort((a, b) => b.v - a.v);
    if (yl.length >= 2) { const hi = yl[0], lo = yl.at(-1), n = natAvgYield(y);
      cards.push(['Chênh lệch năng suất', nf(hi.v / lo.v, 2) + ' lần', `Năng suất ${REG[hi.r]} ${nf(hi.v)} kg/ha so với ${REG[lo.r]} ${nf(lo.v)} kg/ha (${y})${fin(n) ? `; bình quân cả nước ${nf(n)} kg/ha` : ''}. Quy mô diện tích không phản ánh đủ năng lực tạo sản lượng.`, srcOf(regionObs(hi.r, y))]); }
    const n = national(y) || national(natYears('production_tonnes').at(-1));
    if (n && fin(n.harvested_area_ha) && fin(n.production_tonnes)) {
      const d = n.production_tonnes * 0.05;
      cards.push(['Độ nhạy theo năng suất', '±' + nf(d) + ' tấn', `Với diện tích thu hoạch ${nf(n.harvested_area_ha)} ha (${n.year}), năng suất thay đổi 5% làm sản lượng thay đổi khoảng ${nf(d)} tấn (= diện tích thu hoạch × năng suất × 5%).`, srcOf(n)]);
    }
  }
  const satVN = G?.sat.countries.VNM, nl = national(natYears('planted_area_ha').at(-1));
  if (fin(satVN) && nl) cards.push(['Vệ tinh so với thống kê', pct(satVN / nl.planted_area_ha * 100, 0), `Ảnh vệ tinh (~2020) nhận diện ${nf(satVN)} ha cao su ở Việt Nam, bằng ${pct(satVN / nl.planted_area_ha * 100, 0)} tổng diện tích thống kê năm ${nl.year}. Chênh lệch gồm vườn non/bệnh bị bỏ sót, khác năm quan sát và nhầm lẫn phân loại.`, link(G.meta.sat.url, 'Zenodo 21439869') + ' · ' + srcOf(nl)]);
  const lp = LAND.filter(p => fin(p.rubber_area_affected_ha) || fin(p.project_area_ha));
  if (lp.length) {
    const by = {}; lp.forEach(p => { by[p.status] = (by[p.status] || 0) + (fin(p.rubber_area_affected_ha) ? p.rubber_area_affected_ha : p.project_area_ha); });
    const tapped = lp.filter(p => p.tapped_before === true && fin(p.rubber_area_affected_ha));
    const yy = regYears('yield_kg_per_ha').at(-1), dnbY = yy ? regionObs('dnb', yy)?.yield_kg_per_ha : null;
    const lost = tapped.length && fin(dnbY) ? tapped.reduce((s, p) => s + p.rubber_area_affected_ha, 0) * dnbY / 1000 : null;
    cards.push(['Chuyển đổi đất cao su', nf(lp.reduce((s, p) => s + (fin(p.rubber_area_affected_ha) ? p.rubber_area_affected_ha : p.project_area_ha), 0)) + ' ha',
      `${lp.length} dự án có văn bản: ` + Object.entries(by).map(([k, v]) => `${STATUS[k]?.l || k} ${nf(v)} ha`).join('; ') + '.'
      + (fin(lost) ? ` Nếu phần đất đang khai thác (${nf(tapped.reduce((s, p) => s + p.rubber_area_affected_ha, 0))} ha) chuyển hết, sản lượng tiềm năng mất khoảng ${nf(lost)} tấn/năm theo năng suất Miền Nam ${yy}.` : '')
      + ' Tác động với cổ đông còn phụ thuộc bồi thường, dòng tiền khai thác mất đi và tỷ lệ sở hữu tại dự án mới.', 'Tài liệu doanh nghiệp, quyết định của cơ quan nhà nước (từng dự án)']);
  }
  const gvr = COS.find(c => c.ticker === 'GVR'), nv = national(natYears('planted_area_ha').at(-1));
  if (gvr?.area_by_country && fin(gvr.area_by_country.VN) && nv) cards.push(['Quy mô GVR trong nguồn cung', pct(gvr.area_by_country.VN / nv.planted_area_ha * 100),
    `Diện tích GVR tại Việt Nam ${nf(gvr.area_by_country.VN)} ha (${gvr.area_by_country.year}) so với tổng diện tích cả nước ${nf(nv.planted_area_ha)} ha (${nv.year}); GVR còn ${nf(gvr.area_by_country.foreign ?? null)} ha ở Lào, Campuchia. Số GVR đã gồm công ty con (PHR, DPR, TRC…), không cộng thêm.`, srcOf(gvr.area_by_country)]);
  host.innerHTML = cards.map(([t, b, p, s]) => `<div class="card"><h4>${esc(t)}</h4><div class="big">${b}</div><p>${esc(p)}</p><div class="src">Nguồn: ${s}</div></div>`).join('') || '<p class="rm-empty">Chưa đủ dữ liệu để tính.</p>';
}

/* ---------- bảng + CSV + từ điển ---------- */
function table() {
  const y = regYears('planted_area_ha').at(-1), wrap = $('.rm-tblw');
  const lv = provYears('planted_area_ha').length ? 'province' : 'region', yp = provYears('planted_area_ha').at(-1);
  const rows = [];
  if (y) {
    const n = national(y);
    Object.keys(REG).forEach(r => { const o = regionObs(r, y); const sat = Object.entries(XW).filter(([, x]) => x.region_id === r).reduce((s, [id]) => s + (G?.sat.units[id]?.ha || 0), 0);
      rows.push({cap: 'Vùng', ten: REG[r], nam: y, dt: o?.planted_area_ha, th: o?.harvested_area_ha, sl: o?.production_tonnes, ns: o?.yield_kg_per_ha, tt_dt: o && n ? o.planted_area_ha / n.planted_area_ha * 100 : null, tt_sl: o && n ? o.production_tonnes / n.production_tonnes * 100 : null, sat, nguon: o?.source_name, url: o?.source_url}); });
    if (n) rows.push({cap: 'Cả nước', ten: 'Việt Nam', nam: y, dt: n.planted_area_ha, th: n.harvested_area_ha, sl: n.production_tonnes, ns: n.yield_kg_per_ha, tt_dt: 100, tt_sl: 100, sat: G?.sat.countries.VNM, nguon: n.source_name, url: n.source_url});
  }
  if (yp) G?.units.filter(u => u.country === 'VNM').forEach(u => { const o = provObs(u.id, yp); if (o) rows.push({cap: 'Tỉnh (trước 2025)', ten: u.name, nam: yp, dt: o.planted_area_ha, th: o.harvested_area_ha, sl: o.production_tonnes, ns: o.yield_kg_per_ha, tt_dt: null, tt_sl: null, sat: G.sat.units[u.id]?.ha, nguon: o.source_name, url: o.source_url}); });
  $('.rm-tblbar .rm-h4').textContent = `Diện tích, sản lượng, năng suất theo vùng${yp ? ' và tỉnh' : ''} · ha, tấn, kg/ha`;
  wrap.innerHTML = `<table class="rm-tbl"><thead><tr><th>Đơn vị</th><th>Năm</th><th>Diện tích (ha)</th><th>Thu hoạch (ha)</th><th>Sản lượng (tấn)</th><th>Năng suất (kg/ha)</th><th>% diện tích</th><th>% sản lượng</th><th>Vệ tinh ~2020 (ha)</th></tr></thead><tbody>`
    + rows.map(r => `<tr><td>${esc(r.ten)} <span style="color:var(--rm-muted);font-size:11px">${esc(r.cap)}</span></td><td>${r.nam}</td><td>${nf(r.dt)}</td><td>${nf(r.th)}</td><td>${nf(r.sl)}</td><td>${nf(r.ns)}</td><td>${pct(r.tt_dt)}</td><td>${pct(r.tt_sl)}</td><td>${nf(r.sat)}</td></tr>`).join('')
    + '</tbody></table><p class="pw-src-note">Tổng các vùng có thể lệch nhẹ so với số cả nước do sai số nguồn. Diện tích vệ tinh cộng theo ranh giới 63 tỉnh trước 01/07/2025, không cùng năm và định nghĩa với số thống kê.</p>';
  $('.rm-csv').onclick = () => {
    const H = ['cap', 'don_vi', 'nam', 'dien_tich_ha', 'thu_hoach_ha', 'san_luong_tan', 'nang_suat_kg_ha', 'ty_trong_dien_tich_pct', 'ty_trong_san_luong_pct', 've_tinh_2020_ha', 'nguon', 'url'];
    const q = v => v == null ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
    const csv = '﻿' + [H.join(',')].concat(rows.map(r => [r.cap, r.ten, r.nam, r.dt, r.th, r.sl, r.ns, fin(r.tt_dt) ? r.tt_dt.toFixed(2) : '', fin(r.tt_sl) ? r.tt_sl.toFixed(2) : '', r.sat, r.nguon, r.url].map(q).join(','))).join('\n');
    const a = el('a'); a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'})); a.download = 'cao-su-vung-trong.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const more = $('.rm-more .body');
  more.innerHTML = `<div class="rm-dict"><div class="rm-h4">Từ điển dữ liệu</div><table>${(M.dictionary || []).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></div>
    <div class="rm-h4" style="margin-top:14px">Nguồn dữ liệu</div><ul class="rm-gaps">${(M.sources || []).map(s => `<li>${link(s.url, s.name)}${s.licence ? ' · ' + esc(s.licence) : ''}${s.used_for ? ' — ' + esc(s.used_for) : ''}</li>`).join('')}</ul>
    <div class="rm-h4" style="margin-top:14px">Dữ liệu còn thiếu hoặc chưa xác minh</div><ul class="rm-gaps">${(M.gaps || []).map(g => `<li>${esc(g)}</li>`).join('')}</ul>`;
}

/* ---------- xuất PNG (ghép canvas các lớp + ảnh vệ tinh + nhãn) ---------- */
function savePng(card) {
  const box = $('.rm-map', card), R = box.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  const cv = document.createElement('canvas'); cv.width = R.width * dpr; cv.height = R.height * dpr; const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  const css = getComputedStyle(card.closest('.rm')); ctx.fillStyle = css.getPropertyValue('--rm-sea').trim() || '#dde6ee'; ctx.fillRect(0, 0, R.width, R.height);
  const put = n => { const r = n.getBoundingClientRect(); try { ctx.drawImage(n, r.left - R.left, r.top - R.top, r.width, r.height); } catch (e) { /* ảnh chưa tải */ } };
  ['rmLand', 'rmSat', 'rmUnits', 'rmTop'].forEach(p => $$(`.leaflet-${p}-pane canvas, .leaflet-${p}-pane img`, box).forEach(put));
  ctx.font = '600 11px Inter, sans-serif'; ctx.textAlign = 'center';
  $$('.rm-label', box).forEach(n => { const r = n.getBoundingClientRect(); if (r.width === 0) return; ctx.fillStyle = n.classList.contains('tk') ? '#1D2678' : '#3b4252';
    if (n.classList.contains('tk')) { ctx.fillRect(r.left - R.left, r.top - R.top, r.width, r.height); ctx.fillStyle = '#fff'; } ctx.fillText(n.textContent, r.left - R.left + r.width / 2, r.top - R.top + r.height - 4); });
  ctx.textAlign = 'left'; ctx.fillStyle = '#1D2678'; ctx.font = '700 14px Inter, sans-serif';
  ctx.fillText('Bản đồ vùng trồng cao su · ' + (LAYERS.find(l => l[0] === st.layer)[1]) + (yearFor(st.layer) ? ' · ' + yearFor(st.layer) : ''), 12, 22);
  ctx.font = '500 10.5px Inter, sans-serif'; ctx.fillStyle = '#4b5563';
  ctx.fillText('FinSuccess · Ranh giới Natural Earth (Hoàng Sa, Trường Sa thuộc Việt Nam) · Vệ tinh: Ahrends, Harrison et al. 2026 (CC BY 4.0)', 12, R.height - 10);
  cv.toBlob(b => { const a = el('a'); a.href = URL.createObjectURL(b); a.download = `ban-do-cao-su-${st.layer}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
}

/* ---------- vẽ lại ---------- */
function render(refit) {
  const root = $('#cs-ov-map .rm'); if (!root) return;
  segs(root);
  if (map) {
    if (st.layer === 'sat') lay.sat.addTo(map); else lay.sat.remove();
    if (refit) map.fitBounds(SCOPE_BOUNDS[st.scope]);
    styleUnits(); drawTop(); legend();
  }
  side();
  const src = $('.rm-src', root);
  src.innerHTML = 'Nguồn: ' + [M.meta?.src_line, G ? link(G.meta.sat.url, 'Ahrends, Harrison et al. — bản đồ cao su 10 m Đông Nam Á ~2020 (Zenodo, CC BY 4.0)') + ' · ' + link(G.meta.boundaries.url, 'Natural Earth') : ''].filter(Boolean).join(' · ');
}

async function mount() {
  const pane = $('#cs-ov-map'); if (!pane || $('.rm', pane)) return;
  const root = skeleton(pane);
  try {
    loadCss(LEAF.css, LEAF.cssI);
    await Promise.all([window.L ? null : loadScript(LEAF.js, LEAF.jsI), window.RUBBER_MAP_GEO ? null : loadScript(GEO_SRC)]);
    G = window.RUBBER_MAP_GEO; L = window.L;
    if (!G || !L) throw new Error('Thiếu dữ liệu địa lý');
    initMap(root); $('.rm-status', root).remove();
    map.on('zoomend', () => drawTop());
    render(); insightsSafe(); tableSafe();
  } catch (e) {
    console.error(e); const s = $('.rm-status', root); if (s) s.textContent = 'Không tải được bản đồ (' + e.message + '). Số liệu bên phải và bảng phía dưới vẫn dùng được.';
    G = null; if (st.layer === 'sat') st.layer = 'area';
    try { render(); } catch (e2) { console.error(e2); } insightsSafe(); tableSafe();
  }
}
const insightsSafe = () => { try { insights(); } catch (e) { console.error('rubber-map insights', e); } };
const tableSafe = () => { try { table(); } catch (e) { console.error('rubber-map table', e); } };
window.RubberMap = {mount, state: st, get map() { return map; }};
if (window.SectorBoot) SectorBoot.add(20, () => { mount(); }); else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
