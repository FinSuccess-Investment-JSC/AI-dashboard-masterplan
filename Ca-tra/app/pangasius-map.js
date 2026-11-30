/* Cá tra · Bản đồ xuất khẩu cá tra Việt Nam — Vietnam Pangasius Export Map (30/11/2026, đề bài người dùng).
   Đặt ở Bức tranh ngành › Thị trường xuất khẩu (thẻ ts-24). Dữ liệu: window.PANGASIUS_MAP (data/pangasius-map.js, dựng bởi
   scripts/build_pangasius_map.py từ data/pangasius/*.json, mỗi dòng có nguồn). Nền: window.WORLD_BASE (app/world-base.js,
   Natural Earth 1:110m, châu Mỹ dời +360° kinh độ). Leaflet nạp từ cdnjs khi thẻ mở lần đầu (như bản đồ Hàng không, Phân bón).
   Quy tắc: chỉ hiện chỉ tiêu, kỳ, ô có số; null không thành 0; khối (EU, ASEAN, Trung Đông) không cộng với nước thành viên;
   số tính toán ghi rõ trong tooltip; ba loại tỷ trọng (tỷ trọng ngành / exposure DN / thị phần DN) không dùng thay nhau. */
(() => {
'use strict';
const D = window.PANGASIUS_MAP, W = window.WORLD_BASE;
const host = document.getElementById('pg-map-root');
if (!D || !W || !host) return;
const LEAF_JS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
const LEAF_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
const $ = (s, r = host) => r.querySelector(s), $$ = (s, r = host) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const mUSD = v => Number.isFinite(v) ? nf(v / 1e6, Math.abs(v) >= 1e8 ? 0 : 1) : '—';
const sgn = (v, d = 1) => Number.isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const bloc = m => m && m.type === 'group' && !m.combo;   // khối/khu vực (EU, ASEAN…), không gồm 'Trung Quốc & Hồng Kông'
const M = D.markets, COS = D.companies.listed, COLOR = Object.fromEntries(COS.map(c => [c.ticker, c.color]));
const NAVY = '#1D2678', TEAL = '#1a8f9c', UP = '#1a7a50', DOWN = '#b3303f', FLAT = '#8a94a6', GREY = '#e6eaf1';
const load = (src, css) => new Promise((ok, no) => {
  if (css) { if (document.querySelector(`link[href="${src}"]`)) return ok(); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = src; l.onload = ok; l.onerror = no; document.head.append(l); return; }
  if (window.L) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s);
});

/* ---------- Kỳ, bản ghi ---------- */
const pkey = r => r.period + '|' + r.period_type;
const plabel = r => {
  if (r.period_label) return r.period_label;
  const [y, m] = String(r.period).split('-');
  return r.period_type === 'FY' ? 'Năm ' + y : r.period_type === 'YTD' ? `${+m}T/${y}` : r.period_type === 'M' ? `T${+m}/${y}` : r.period_type === 'Q' ? `${m}/${y}` : r.period;
};
const PORDER = {FY: 0, YTD: 1, Q: 2, M: 3};
const sortP = (a, b) => String(b.split('|')[0]).localeCompare(String(a.split('|')[0])) || PORDER[a.split('|')[1]] - PORDER[b.split('|')[1]];
const vis = r => !r.hidden && M[r.market_code] && !M[r.market_code].overlap;
const indRows = pk => D.industry.filter(r => pkey(r) === pk && vis(r));
const comRows = (t, pk) => D.company.filter(r => r.ticker === t && pkey(r) === pk && vis(r));
const indPeriods = () => [...new Set(D.industry.map(pkey))].sort(sortP);
const comPeriods = t => [...new Set(D.company.filter(r => r.ticker === t).map(pkey))].sort(sortP);
const withData = COS.filter(c => D.company.some(r => r.ticker === c.ticker));
const labelOf = pk => { const r = [...D.industry, ...D.company].find(x => pkey(x) === pk); return r ? plabel(r) : pk; };
const total = pk => D.industry.find(r => pkey(r) === pk && r.market_code === 'TOTAL');
const comTotal = (t, pk) => (D.company_totals || []).find(x => x.ticker === t && pkey(x) === pk);
// Thị trường hiển thị được (không TOTAL, không khối chồng lấn); nước đã có khối chứa cùng kỳ thì vẫn hiện nhưng không cộng.
const markets = rows => rows.filter(r => r.market_code !== 'TOTAL');

/* ---------- Trạng thái ---------- */
const richest = () => indPeriods().slice().sort((a, b) => indRows(b).length - indRows(a).length)[0];
const S = {entity: 'IND', cmp: [], period: richest(), metric: 'value', market: null, all: false, heat: 'share'};
const METRICS = [['value', 'Kim ngạch'], ['share', 'Tỷ trọng'], ['yoy', 'Tăng trưởng YoY'], ['delta', 'Giá trị tăng thêm'], ['volume', 'Sản lượng'], ['asp', 'Giá XK bình quân'], ['mshare', 'Thị phần DN']];
function rowsNow() {
  if (S.entity === 'IND') return markets(indRows(S.period));
  if (S.entity === 'CMP') return S.cmp.flatMap(t => markets(comRows(t, S.period)));
  return markets(comRows(S.entity, S.period));
}
const metricOf = (r, m = S.metric) => m === 'value' ? r.export_value_usd : m === 'share' ? (S.entity === 'IND' ? r.industry_share_pct : r.company_export_share_pct)
  : m === 'yoy' ? r.yoy_pct : m === 'delta' ? r.delta_usd : m === 'volume' ? r.volume_kg : m === 'asp' ? r.asp_usd_kg : m === 'mshare' ? mshareOf(r) : null;
function mshareOf(r) { const x = D.share.find(s => s.ticker === r.ticker && s.scope_market === r.market_code && s.period === r.period); return x ? x.share_pct : null; }
const available = () => METRICS.filter(([k]) => rowsNow().some(r => Number.isFinite(metricOf(r, k))));
const fmtMetric = (v, m = S.metric) => !Number.isFinite(v) ? '—' : m === 'value' ? mUSD(v) : m === 'delta' ? sgn(v / 1e6, Math.abs(v) >= 1e8 ? 0 : 1)
  : m === 'yoy' ? sgn(v, 0) + '%' : m === 'volume' ? nf(v / 1e3, 0) : m === 'asp' ? nf(v, 2) : nf(v, v < 10 ? 1 : 0) + '%';
const unitOf = (m = S.metric) => ({value: 'triệu USD', delta: 'triệu USD', yoy: '%', share: '%', volume: 'tấn', asp: 'USD/kg', mshare: '%'})[m];

/* ---------- Khung HTML ---------- */
host.innerHTML = `
<div class="pg-head"><div><h3>Bản đồ xuất khẩu cá tra Việt Nam</h3><span class="pg-en">Vietnam Pangasius Export Map</span></div><div class="pg-asof" id="pg-asof"></div></div>
<div class="pg-kpis" id="pg-kpis"></div>
<div class="pg-ctl">
  <div class="pg-seg" id="pg-ent" role="group" aria-label="Doanh nghiệp"></div>
  <label class="pg-sel">Kỳ <select id="pg-per"></select></label>
  <label class="pg-sel">Chỉ tiêu <select id="pg-met"></select></label>
</div>
<div class="pg-main">
  <div class="pg-mapbox"><div id="pg-map" class="pg-map" role="img" aria-label="Bản đồ luồng xuất khẩu cá tra"></div>
    <div class="pg-maptools"><button type="button" data-act="reset" title="Về khung ban đầu">⟲</button><button type="button" data-act="full" title="Toàn màn hình">⤢</button><button type="button" data-act="all" id="pg-allbtn"></button></div>
    <div class="pg-legend" id="pg-legend"></div></div>
  <div class="pg-rank"><div class="pg-rank-h"><b id="pg-rank-t"></b><button type="button" id="pg-csv" title="Tải CSV dữ liệu đang hiển thị">CSV</button></div><table id="pg-rank"></table><button type="button" class="pg-more" id="pg-more"></button></div>
</div>
<div class="pg-panel" id="pg-panel" hidden></div>
<div class="pg-sec"><div class="pg-sec-h"><b>Mức độ phụ thuộc thị trường của doanh nghiệp</b><div class="pg-seg pg-seg-s" id="pg-heat-m"></div></div><div class="pg-heatwrap"><table class="pg-heat" id="pg-heat"></table></div>
  <p class="pg-key" id="pg-heat-key"></p></div>
<div class="pg-charts">
  <div class="pg-chart"><div class="pg-sec-h"><b id="pg-hist-t"></b></div><div id="pg-hist"></div></div>
  <div class="pg-chart" id="pg-contrib-box"><div class="pg-sec-h"><b id="pg-contrib-t">Thị trường nào đóng góp tăng trưởng?</b></div><div id="pg-contrib"></div></div>
</div>
<div class="pg-sens" id="pg-sens"></div>
<div class="pg-src" id="pg-src"></div>`;

/* ---------- Bộ lọc ---------- */
function drawControls() {
  const ent = $('#pg-ent');
  const btn = (k, t, on, col) => `<button type="button" data-ent="${k}" aria-pressed="${on}"${col ? ` style="--c:${col}"` : ''}>${col ? '<i></i>' : ''}${t}</button>`;
  ent.innerHTML = btn('IND', 'Toàn ngành', S.entity === 'IND') + COS.map(c => btn(c.ticker, c.ticker, S.entity === c.ticker || (S.entity === 'CMP' && S.cmp.includes(c.ticker)), c.color)).join('')
    + (withData.length > 1 ? btn('CMP', 'So sánh', S.entity === 'CMP') : '');
  $$('button', ent).forEach(b => { const t = b.dataset.ent; if (t !== 'IND' && t !== 'CMP' && !withData.some(c => c.ticker === t)) { b.disabled = true; b.title = 'Chưa có cơ cấu thị trường có nguồn'; } });
  const pers = S.entity === 'IND' ? indPeriods() : S.entity === 'CMP' ? commonPeriods() : comPeriods(S.entity);
  if (!pers.includes(S.period)) S.period = pers[0];
  $('#pg-per').innerHTML = pers.map(p => `<option value="${p}"${p === S.period ? ' selected' : ''}>${esc(labelOf(p))}</option>`).join('');
  const av = available(); if (!av.some(([k]) => k === S.metric)) S.metric = av[0]?.[0] || 'value';
  $('#pg-met').innerHTML = av.map(([k, t]) => `<option value="${k}"${k === S.metric ? ' selected' : ''}>${t}</option>`).join('');
}
function commonPeriods() { const sets = S.cmp.map(comPeriods); return sets.length ? sets[0].filter(p => sets.every(s => s.includes(p))) : []; }
host.addEventListener('click', e => {
  const b = e.target.closest('[data-ent]'); if (b && !b.disabled) {
    const t = b.dataset.ent;
    if (t === 'IND') { S.entity = 'IND'; S.cmp = []; }
    else if (t === 'CMP') { S.entity = 'CMP'; const num = withData.filter(c => D.company.some(r => r.ticker === c.ticker && Number.isFinite(r.company_export_share_pct))); S.cmp = (num.length >= 2 ? num : withData).slice(0, 2).map(c => c.ticker); }
    else if (S.entity === 'CMP') { S.cmp = S.cmp.includes(t) ? S.cmp.filter(x => x !== t) : [...S.cmp, t].slice(-3); if (!S.cmp.length) S.cmp = [t]; }
    else S.entity = t;
    S.market = null; render(); return;
  }
  const a = e.target.closest('[data-act]'); if (a) { act(a.dataset.act); return; }
  const r = e.target.closest('[data-mk]'); if (r) { selectMarket(r.dataset.mk); return; }
  const c = e.target.closest('[data-cell]'); if (c) { const [t, pk, mk] = c.dataset.cell.split('~'); S.entity = t; S.cmp = []; S.period = pk; S.market = mk; render(); return; }
  const h = e.target.closest('[data-heat]'); if (h) { S.heat = h.dataset.heat; drawHeat(); }
});
$('#pg-per').addEventListener('change', e => { S.period = e.target.value; S.market = null; render(); });
$('#pg-met').addEventListener('change', e => { S.metric = e.target.value; render(); });
function selectMarket(mk) { S.market = S.market === mk ? null : mk; render(); }

/* ---------- KPI ---------- */
function drawKpis() {
  const k = [], rows = rowsNow().filter(r => !r.overlaps);
  const top = (arr, f) => arr.filter(r => Number.isFinite(f(r))).sort((a, b) => f(b) - f(a));
  if (S.entity === 'IND') {
    const t = total(S.period);
    if (t?.export_value_usd) k.push(['Tổng kim ngạch', mUSD(t.export_value_usd), 'triệu USD · ' + labelOf(S.period), t]);
    if (Number.isFinite(t?.yoy_pct)) k.push(['Tăng trưởng so cùng kỳ', sgn(t.yoy_pct, 0) + '%', labelOf(S.period), t]);
    const big = top(rows, r => r.export_value_usd)[0];
    if (big) k.push(['Thị trường lớn nhất', M[big.market_code].vi, mUSD(big.export_value_usd) + ' triệu USD' + (Number.isFinite(big.industry_share_pct) ? ` · ${nf(big.industry_share_pct, 0)}% tổng` : ''), big]);
    const con = top(rows, r => r.delta_usd)[0];
    if (con && rows.filter(r => Number.isFinite(r.delta_usd)).length >= 3) k.push(['Đóng góp tăng trưởng lớn nhất', M[con.market_code].vi, sgn(con.delta_usd / 1e6, 0) + ' triệu USD (tính từ YoY)', con]);
    const t3 = top(rows, r => r.export_value_usd).slice(0, 3);
    if (t?.export_value_usd && t3.length === 3) k.push(['Tỷ trọng top 3 thị trường', nf(t3.reduce((a, r) => a + r.export_value_usd, 0) / t.export_value_usd * 100, 0) + '%', t3.map(r => M[r.market_code].vi).join(', ')]);
  } else if (S.entity !== 'CMP') {
    const ct = comTotal(S.entity, S.period);
    if (ct?.export_value_usd) k.push(['Kim ngạch XK cá tra', mUSD(ct.export_value_usd), 'triệu USD · ' + labelOf(S.period), ct]);
    const big = top(rows, r => r.company_export_share_pct).filter(r => r.market_code !== 'OTHER')[0];
    if (big) k.push(['Thị trường lớn nhất', M[big.market_code].vi, (big.share_qualifier || '') + nf(big.company_export_share_pct, 0) + '% XK cá tra của ' + S.entity, big]);
    const t3 = top(rows.filter(r => r.market_code !== 'OTHER'), r => r.company_export_share_pct).slice(0, 3);
    if (t3.length === 3 && !t3.some(r => r.share_qualifier)) k.push(['Tỷ trọng top 3 thị trường', nf(t3.reduce((a, r) => a + r.company_export_share_pct, 0), 0) + '%', t3.map(r => M[r.market_code].vi).join(', ')]);
    const n = rows.filter(r => r.market_code !== 'OTHER').length;
    if (n) k.push(['Số thị trường công bố', String(n), 'không gồm nhóm "khác"']);
  }
  $('#pg-kpis').innerHTML = k.map(([l, v, s]) => `<div class="pg-kpi"><span>${esc(l)}</span><b>${esc(v)}</b><small>${esc(s)}</small></div>`).join('');
  $('#pg-kpis').hidden = !k.length;
  const src = [...new Set(rowsNow().map(r => r.source_date).filter(Boolean))].sort().pop();
  $('#pg-asof').innerHTML = `Kỳ: <b>${esc(labelOf(S.period))}</b>${src ? ` · cập nhật ${esc(src.split('-').reverse().join('/'))}` : ''}`;
}

/* ---------- Bản đồ ---------- */
let map, Lb, layer, labels = [], baseLayer, fitB;
const ORIGIN = [D.origin.lat, D.origin.lon];
function curve(a, b, k = 0) {
  const [y1, x1] = a, [y2, x2] = b, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len, ny = dx / len; if (ny < 0) { nx = -nx; ny = -ny; }   // cong lên phía bắc
  const off = len * (0.18 + k * 0.06), cx = mx + nx * off, cy = my + ny * off, pts = [];
  for (let i = 0; i <= 36; i++) { const t = i / 36, u = 1 - t; pts.push([u * u * y1 + 2 * u * t * cy + t * t * y2, u * u * x1 + 2 * u * t * cx + t * t * x2]); }
  return pts;
}
function arrow(pts, w) {
  const [ya, xa] = pts[pts.length - 3], [yb, xb] = pts[pts.length - 1], ang = Math.atan2(yb - ya, xb - xa), s = 1.4 + w * 0.18;
  return [[yb, xb], [yb - s * Math.sin(ang - 0.45), xb - s * Math.cos(ang - 0.45)], [yb - s * Math.sin(ang + 0.45), xb - s * Math.cos(ang + 0.45)]];
}
async function ensureMap() {
  if (map) return;
  try { await load(LEAF_CSS, true); await load(LEAF_JS); } catch (e) { $('#pg-map').innerHTML = '<p class="pg-err">Không tải được thư viện bản đồ (Leaflet).</p>'; return; }
  Lb = window.L;
  map = Lb.map($('#pg-map'), {zoomSnap: 0.25, minZoom: 1, maxZoom: 6, attributionControl: false, worldCopyJump: false, scrollWheelZoom: false});
  const gj = {type: 'FeatureCollection', features: W.features.map(f => ({type: 'Feature', properties: {id: f.id, n: f.n}, geometry: {type: 'MultiPolygon', coordinates: f.p}}))};
  baseLayer = Lb.geoJSON(gj, {style: {color: '#ffffff', weight: 0.6, fillColor: GREY, fillOpacity: 1}, interactive: true,
    onEachFeature: (f, l) => l.on('click', () => { const mk = f.properties.id === 'CHN' && hasCode('CHN_HKG') ? 'CHN_HKG' : f.properties.id; if (M[mk] && rowsNow().some(r => r.market_code === mk)) selectMarket(mk); })}).addTo(map);
  fitB = Lb.latLngBounds([[-48, -20], [70, 330]]);
  map.fitBounds(fitB);
  map.on('zoomend', drawLabels);
  // Cuộn chuột chỉ zoom khi bản đồ đang được chọn (bấm vào), để không cản cuộn trang.
  map.on('click', () => map.scrollWheelZoom.enable());
  map.getContainer().addEventListener('focus', () => map.scrollWheelZoom.enable());
  map.getContainer().addEventListener('blur', () => map.scrollWheelZoom.disable());
  new ResizeObserver(() => map.invalidateSize()).observe($('#pg-map'));
}
const hasCode = c => rowsNow().some(r => r.market_code === c);
function act(a) {
  if (a === 'reset' && map) { map.fitBounds(fitB); S.market = null; render(); }
  if (a === 'full') { host.classList.toggle('pg-full'); setTimeout(() => map?.invalidateSize(), 60); }
  if (a === 'all') { S.all = !S.all; render(); }
}
function drawMap() {
  if (!map) return;
  layer?.remove(); layer = Lb.layerGroup().addTo(map); labels = [];
  const all = rowsNow(), rows = all.filter(r => M[r.market_code]?.lat != null && !r.overlaps);
  const val = r => Math.abs(metricOf(r, S.metric === 'yoy' ? 'value' : S.metric) ?? NaN);
  const ranked = rows.filter(r => Number.isFinite(val(r))).sort((a, b) => val(b) - val(a));
  const shown = new Set((S.all ? ranked : ranked.slice(0, 10)).map(r => r));
  rows.filter(r => !Number.isFinite(val(r)) && r.presence_status).forEach(r => shown.add(r));   // chỉ có bằng chứng hiện diện
  const max = Math.max(...ranked.map(val), 1);
  // Tô nền: nước có số (và nước thành viên của khối có số) tô nhạt; nước đang chọn tô đậm.
  const tint = new Map();
  rows.forEach(r => { const m = M[r.market_code]; (m.members || [r.market_code === 'CHN_HKG' ? 'CHN' : r.market_code]).forEach(c => tint.set(c, r.market_code)); });
  baseLayer.setStyle(f => { const mk = tint.get(f.properties.id); const sel = mk && (mk === S.market || (S.market && M[S.market]?.members?.includes(f.properties.id)));
    return {fillColor: sel ? '#9fb3e3' : mk ? '#d5ddee' : GREY, color: '#fff', weight: 0.6, fillOpacity: 1}; });
  const order = S.entity === 'CMP' ? S.cmp : [null];
  [...shown].forEach(r => {
    const m = M[r.market_code], dest = [m.lat, m.lon], v = val(r), pres = !Number.isFinite(v);
    const ci = S.entity === 'CMP' ? order.indexOf(r.ticker) : 0;
    const col = S.entity === 'IND' ? (S.metric === 'yoy' || S.metric === 'delta' ? (Number.isFinite(r[S.metric === 'yoy' ? 'yoy_pct' : 'delta_usd']) ? (r[S.metric === 'yoy' ? 'yoy_pct' : 'delta_usd'] > 0.5 ? UP : r[S.metric === 'yoy' ? 'yoy_pct' : 'delta_usd'] < -0.5 ? DOWN : FLAT) : FLAT) : TEAL)
      : COLOR[r.ticker] || TEAL;
    const w = pres ? 1.2 : 1.2 + 7.8 * Math.sqrt(v / max), sel = S.market === r.market_code;
    const pts = curve(ORIGIN, dest, ci), op = S.market && !sel ? 0.25 : 0.85;
    Lb.polyline(pts, {color: col, weight: w, opacity: op, dashArray: pres || bloc(m) ? '5 5' : null, interactive: false}).addTo(layer);
    Lb.polygon(arrow(pts, w), {color: col, fillColor: col, fillOpacity: op, weight: 0, interactive: false}).addTo(layer);
    const rad = pres ? 5 : Math.max(3, 24 * Math.sqrt(v / max));
    const c = Lb.circleMarker(dest, {radius: rad, color: col, weight: sel ? 2.5 : 1.2, fillColor: col, fillOpacity: pres ? 0 : op * 0.35, dashArray: bloc(m) ? '3 3' : null})
      .bindTooltip(tip(r), {sticky: true, className: 'pg-tip'}).on('click', () => selectMarket(r.market_code)).addTo(layer);
    labels.push({c, r, v: pres ? 0 : v, name: m.vi});
  });
  const t = S.entity === 'IND' ? total(S.period) : S.entity !== 'CMP' ? comTotal(S.entity, S.period) : null;
  Lb.circleMarker(ORIGIN, {radius: 7, color: NAVY, weight: 2, fillColor: '#fff', fillOpacity: 1})
    .bindTooltip(`<b>Việt Nam</b> · ${esc(D.origin.note)}${t?.export_value_usd ? `<br>Tổng: ${mUSD(t.export_value_usd)} triệu USD (${esc(labelOf(S.period))})` : ''}`, {className: 'pg-tip'}).addTo(layer);
  drawLabels();
  $('#pg-allbtn').textContent = S.all ? 'Top 10' : `Tất cả (${ranked.length})`;
  $('#pg-allbtn').hidden = ranked.length <= 10;
  legend();
}
let lblLayer;
function drawLabels() {
  if (!map) return;
  lblLayer?.remove(); lblLayer = Lb.layerGroup().addTo(map);
  const z = map.getZoom(), n = z < 2.5 ? 6 : z < 3.5 ? 12 : 99;   // thu nhỏ: chỉ nhãn thị trường lớn
  [...labels].sort((a, b) => b.v - a.v).slice(0, n).forEach(x => Lb.tooltip({permanent: true, direction: 'right', className: 'pg-lbl', offset: [x.c.getRadius() + 2, 0], interactive: false})
    .setLatLng(x.c.getLatLng()).setContent(esc(x.name)).addTo(lblLayer));
}
function tip(r) {
  const m = M[r.market_code], L = [];
  L.push(`<b>${esc(r.ticker ? r.ticker + ' → ' : '')}${esc(m.vi)}</b>${bloc(m) ? ' <small>(khối)</small>' : ''} · ${esc(plabel(r))}`);
  if (Number.isFinite(r.export_value_usd)) L.push(`Kim ngạch: <b>${mUSD(r.export_value_usd)}</b> triệu USD${r.value_status ? ' <small>(tính từ tỷ trọng)</small>' : ''}`);
  if (Number.isFinite(r.yoy_pct)) L.push(`So cùng kỳ: <b>${sgn(r.yoy_pct, 0)}%</b>`);
  if (S.entity === 'IND' && Number.isFinite(r.industry_share_pct)) L.push(`Tỷ trọng trong XK cá tra Việt Nam: ${nf(r.industry_share_pct, 1)}%`);
  if (r.ticker && Number.isFinite(r.company_export_share_pct)) L.push(`Tỷ trọng trong XK cá tra của ${esc(r.ticker)}: <b>${esc(r.share_qualifier || '')}${nf(r.company_export_share_pct, 0)}%</b>${r.share_note ? `<br><small>${esc(r.share_note)}</small>` : ''}`);
  const ms = r.ticker && sharesAt(r.market_code).find(s => s.ticker === r.ticker);
  if (ms) L.push(`Thị phần tại thị trường: ${nf(ms.share_pct, 1)}% (${esc(ms.period_label || ms.period)})`);
  if (Number.isFinite(r.volume_kg)) L.push(`Sản lượng: ${nf(r.volume_kg / 1e3, 0)} tấn`);
  if (Number.isFinite(r.asp_usd_kg)) L.push(`Giá XK bình quân: ${nf(r.asp_usd_kg, 2)} USD/kg`);
  if (S.entity === 'IND') { const ex = exporters(r.market_code); if (ex) L.push('DN lớn: ' + ex); }
  if (!Number.isFinite(r.export_value_usd) && !Number.isFinite(r.company_export_share_pct) && r.presence_status) L.push('Có xuất khẩu, chưa công bố tỷ trọng');
  if (r.overlaps) L.push(`<small>Nằm trong ${esc(M[r.overlaps].vi)}: không cộng hai số</small>`);
  L.push(`<small>Nguồn: ${esc(r.source_name)}${r.source_page ? ', tr. ' + esc(r.source_page) : ''}</small>`);
  return L.join('<br>');
}
// Thị phần DN tại một thị trường: chỉ kỳ mới nhất có công bố (số lịch sử, ghi rõ kỳ).
const pord = x => (x.period || '') + (x.period_type === 'FY' ? '-99' : '');
function sharesAt(mk) { const all = D.share.filter(x => x.scope_market === mk); if (!all.length) return []; const last = all.map(pord).sort().pop(); return all.filter(x => pord(x) === last).sort((a, b) => b.share_pct - a.share_pct); }
function exporters(mk) {
  const s = sharesAt(mk).slice(0, 3);
  return s.length ? s.map(x => `${esc(x.ticker || x.company)} ${nf(x.share_pct, 0)}%`).join(', ') + ` <small>(${esc(s[0].period_label || s[0].period)})</small>` : '';
}
function legend() {
  const L = [];
  if (S.entity === 'CMP') S.cmp.forEach(t => L.push(`<span><i style="background:${COLOR[t]}"></i>${t}</span>`));
  else if (S.entity === 'IND' && (S.metric === 'yoy' || S.metric === 'delta')) L.push(`<span><i style="background:${UP}"></i>Tăng</span><span><i style="background:${DOWN}"></i>Giảm</span><span><i style="background:${FLAT}"></i>Đi ngang/chưa có</span>`);
  L.push('<span><i class="dash"></i>Khối/khu vực hoặc chỉ có bằng chứng hiện diện</span>');
  $('#pg-legend').innerHTML = L.join('') + '<span class="pg-note">Độ dày đường, diện tích vòng ∝ ' + esc((METRICS.find(m => m[0] === (S.metric === 'yoy' ? 'value' : S.metric)) || [])[1] || '').toLowerCase() + ' (căn bậc hai) · đường cong chỉ biểu thị quan hệ thương mại, không phải tuyến vận tải</span>';
}

/* ---------- Xếp hạng ---------- */
let csvRows = [];
function drawRank() {
  const m = S.metric, rows = rowsNow().filter(r => Number.isFinite(metricOf(r)) || r.presence_status);
  rows.sort((a, b) => (a.market_code === 'OTHER') - (b.market_code === 'OTHER') || (metricOf(b) ?? -1e18) - (metricOf(a) ?? -1e18));
  const lim = S.all ? rows.length : 8;
  $('#pg-rank-t').textContent = (METRICS.find(x => x[0] === m) || [])[1] + ' · ' + unitOf(m);
  const second = m === 'value' ? (S.entity === 'IND' ? 'yoy' : 'share') : 'value';
  $('#pg-rank').innerHTML = `<thead><tr><th>Thị trường</th>${S.entity === 'CMP' ? '<th>DN</th>' : ''}<th>${esc((METRICS.find(x => x[0] === m) || [])[1])}</th><th>${second === 'yoy' ? 'YoY' : second === 'share' ? 'Tỷ trọng' : 'Kim ngạch'}</th></tr></thead><tbody>`
    + rows.slice(0, lim).map(r => `<tr data-mk="${r.market_code}" class="${S.market === r.market_code ? 'on' : ''}${r.overlaps ? ' pg-ov' : ''}"><td>${esc(M[r.market_code].vi)}${bloc(M[r.market_code]) ? ' <small>khối</small>' : ''}</td>${S.entity === 'CMP' ? `<td><i class="dot" style="background:${COLOR[r.ticker]}"></i>${r.ticker}</td>` : ''}<td class="n">${S.metric === 'share' && r.share_qualifier ? r.share_qualifier : ''}${fmtMetric(metricOf(r))}</td><td class="n">${fmtMetric(metricOf(r, second), second)}</td></tr>`).join('') + '</tbody>';
  $('#pg-more').hidden = rows.length <= 8; $('#pg-more').textContent = S.all ? 'Thu gọn' : `Xem tất cả ${rows.length} thị trường`;
  $('#pg-more').onclick = () => { S.all = !S.all; render(); };
  csvRows = rows.map(r => ({entity: r.ticker || 'Toàn ngành', period: plabel(r), market: M[r.market_code].vi, market_code: r.market_code, geography_type: M[r.market_code].type,
    export_value_usd: r.export_value_usd ?? '', yoy_pct: r.yoy_pct ?? '', industry_share_pct: r.industry_share_pct ?? '', company_export_share_pct: r.company_export_share_pct ?? '',
    data_status: r.value_status || r.data_status, source: r.source_name, source_url: r.source_url}));
}
$('#pg-csv').addEventListener('click', () => {
  if (!csvRows.length) return; const cols = Object.keys(csvRows[0]);
  const csv = '﻿' + [cols.join(','), ...csvRows.map(r => cols.map(c => `"${String(r[c]).replace(/"/g, '""')}"`).join(','))].join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'})); a.download = `xuat-khau-ca-tra-${S.entity}-${S.period.replace('|', '-')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

/* ---------- Bảng thị trường được chọn ---------- */
function drawPanel() {
  const p = $('#pg-panel'), mk = S.market;
  if (!mk) { const sh = S.entity === 'IND' ? sharesAt('TOTAL') : []; if (!sh.length) { p.hidden = true; return; }
    const mx = sh[0].share_pct;
    p.innerHTML = `<div class="pg-panel-h"><b>Thị phần trong xuất khẩu cá tra Việt Nam</b><small>${esc(sh[0].period_label || sh[0].period)} · <a href="${esc(sh[0].source_url)}" target="_blank" rel="noopener">${esc(sh[0].source_name)}</a> · bấm một thị trường để xem thị phần tại đó</small></div><div class="pg-bars">${sh.map(s => `<div><span>${esc(s.ticker || s.company)}${s.ticker ? '' : ' <small>chưa niêm yết</small>'}</span><i style="width:${s.share_pct / mx * 100}%;background:${s.ticker ? COLOR[s.ticker] || NAVY : '#aab3c5'}"></i><b>${nf(s.share_pct, 1)}%</b></div>`).join('')}</div>`;
    p.hidden = false; return; }
  const parts = [];
  const acc = D.access.filter(a => a.market_code === mk || (mk === 'CHN_HKG' && a.market_code === 'CHN')).slice(0, 3);
  if (acc.length) parts.push(`<div><b>Tiếp cận thị trường</b><ul>${acc.map(a => `<li>${esc(a.text)} <a href="${esc(a.source_url)}" target="_blank" rel="noopener">${esc(a.source_name)}</a></li>`).join('')}</ul></div>`);
  const expo = latestExposure().filter(x => x.cells[mk]).map(x => [x.c, x.cells[mk]]).filter(([, c]) => Number.isFinite(c.share)).sort((a, b) => b[1].share - a[1].share);
  if (expo.length) parts.push(`<div><b>Doanh nghiệp phụ thuộc thị trường này</b><ul>${expo.map(([c, x]) => `<li><i class="dot" style="background:${c.color}"></i>${c.ticker}: ${x.ge ? '≥' : ''}${nf(x.share, 0)}% XK cá tra (${esc(x.label)})</li>`).join('')}</ul></div>`);
  const sh = sharesAt(mk);
  if (sh.length) { const mx = sh[0].share_pct;
    parts.push(`<div><b>Thị phần xuất khẩu cá tra tại ${esc(M[mk].vi)}</b> <small>${esc(sh[0].period_label || sh[0].period)} · <a href="${esc(sh[0].source_url)}" target="_blank" rel="noopener">${esc(sh[0].source_name)}</a></small><div class="pg-bars">${sh.map(s => `<div><span>${esc(s.ticker || s.company)}${s.ticker ? '' : ' <small>chưa niêm yết</small>'}</span><i style="width:${s.share_pct / mx * 100}%;background:${s.ticker ? COLOR[s.ticker] || NAVY : '#aab3c5'}"></i><b>${nf(s.share_pct, 1)}%</b></div>`).join('')}</div></div>`); }
  if (S.entity === 'CMP') { const rows = S.cmp.map(t => comRows(t, S.period).find(r => r.market_code === mk)).filter(Boolean);
    if (rows.length) parts.push(`<div><b>So sánh tại ${esc(M[mk].vi)}</b><table class="pg-cmp"><tr><th>DN</th><th>Kim ngạch (tr. USD)</th><th>Tỷ trọng trên XK cá tra DN</th><th>Thị phần tại thị trường</th><th>YoY</th></tr>${rows.map(r => `<tr><td><i class="dot" style="background:${COLOR[r.ticker]}"></i>${r.ticker}</td><td class="n">${mUSD(r.export_value_usd)}</td><td class="n">${fmtMetric(r.company_export_share_pct, 'share')}</td><td class="n">${fmtMetric(mshareOf(r), 'share')}</td><td class="n">${fmtMetric(r.yoy_pct, 'yoy')}</td></tr>`).join('')}</table></div>`); }
  p.innerHTML = parts.length ? `<div class="pg-panel-h"><b>${esc(M[mk].vi)}</b><button type="button" data-mk="${mk}" title="Bỏ chọn">×</button></div><div class="pg-panel-b">${parts.join('')}</div>` : '';
  p.hidden = !parts.length;
}

/* ---------- Ma trận exposure ---------- */
const HCOLS = ['USA', 'CHN', 'BRA', 'MEX', 'EU', 'GBR', 'ASEAN', 'MIDEAST', 'CAN', 'AUS', 'JPN'];
function latestExposure() {
  return COS.map(c => {
    const pk = comPeriods(c.ticker).find(p => p.endsWith('|FY')) || comPeriods(c.ticker)[0];
    const rows = pk ? comRows(c.ticker, pk) : [], cells = {};
    rows.forEach(r => { const k = r.market_code === 'CHN_HKG' ? 'CHN' : r.market_code; cells[k] = {q: r.share_qualifier || '', share: r.company_export_share_pct, value: r.export_value_usd, yoy: r.yoy_pct, pres: r.presence_status, label: plabel(r), r}; });
    ['EU', 'ASEAN', 'MIDEAST'].forEach(g => { if (cells[g]) return; const mem = rows.filter(r => M[r.market_code].in?.includes(g));
      if (mem.length) { const hasOther = rows.some(r => r.market_code === 'OTHER'); const s = mem.map(r => r.company_export_share_pct).filter(Number.isFinite);
        cells[g] = {share: s.length ? s.reduce((a, b) => a + b, 0) : null, value: mem.every(r => Number.isFinite(r.export_value_usd)) ? mem.reduce((a, r) => a + r.export_value_usd, 0) : null, ge: hasOther, label: plabel(mem[0]), r: mem[0], sum: mem.map(r => M[r.market_code].vi).join(' + ')}; } });
    return {c, pk, cells};
  });
}
function drawHeat() {
  const ex = latestExposure(), modes = [['share', 'Tỷ trọng xuất khẩu'], ['value', 'Kim ngạch'], ['mshare', 'Thị phần tại thị trường'], ['yoy', 'Tăng trưởng YoY']];
  const val = (x, mk, c) => S.heat === 'share' ? x.share : S.heat === 'value' ? x.value : S.heat === 'yoy' ? x.yoy : (sharesAt(mk).find(s => s.ticker === c.ticker)?.share_pct ?? (mk === 'CHN' ? sharesAt('CHN_HKG').find(s => s.ticker === c.ticker)?.share_pct : null) ?? null);
  const okModes = modes.filter(([k]) => ex.some(e => Object.entries(e.cells).some(([mk, x]) => Number.isFinite((() => { const s = S.heat; S.heat = k; const v = val(x, mk, e.c); S.heat = s; return v; })()))));
  if (!okModes.some(([k]) => k === S.heat)) S.heat = okModes[0]?.[0] || 'share';
  $('#pg-heat-m').innerHTML = okModes.length > 1 ? okModes.map(([k, t]) => `<button type="button" data-heat="${k}" aria-pressed="${k === S.heat}">${t}</button>`).join('') : '';
  const cols = HCOLS.filter(mk => ex.some(e => e.cells[mk]));
  const bucket = v => v < 5 ? 1 : v < 15 ? 2 : v < 30 ? 3 : v < 50 ? 4 : 5;
  const maxV = Math.max(1, ...ex.flatMap(e => cols.map(mk => e.cells[mk] ? Math.abs(val(e.cells[mk], mk, e.c) ?? 0) : 0)));
  $('#pg-heat').innerHTML = `<thead><tr><th>Doanh nghiệp</th>${cols.map(mk => `<th>${esc(M[mk].vi)}</th>`).join('')}</tr></thead><tbody>` + ex.map(e => `<tr><th><i class="dot" style="background:${e.c.color}"></i>${e.c.ticker}${e.pk ? ` <small>${esc(labelOf(e.pk))}</small>` : ''}</th>${cols.map(mk => {
    const x = e.cells[mk]; if (!x) return '<td></td>';
    const v = val(x, mk, e.c);
    if (!Number.isFinite(v)) return x.pres ? `<td data-cell="${e.c.ticker}~${e.pk}~${x.r.market_code}" title="Có xuất khẩu, chưa công bố tỷ trọng"><span class="pg-pres">●</span></td>` : '<td></td>';
    const lvl = S.heat === 'share' || S.heat === 'mshare' ? bucket(v) : S.heat === 'yoy' ? 0 : Math.min(5, 1 + Math.floor(Math.sqrt(Math.abs(v) / maxV) * 4.99));
    const cls = S.heat === 'yoy' ? (v > 0 ? 'up' : v < 0 ? 'dn' : '') : 'h' + lvl;
    const txt = S.heat === 'value' ? mUSD(v) : S.heat === 'yoy' ? sgn(v, 0) + '%' : (S.heat === 'share' ? (x.ge ? '≥' : x.q || '') : '') + nf(v, v < 10 ? 1 : 0) + '%';
    const title = `${e.c.ticker} → ${M[mk].vi} · ${x.label}${x.sum ? ` · cộng ${x.sum}${x.ge ? '; nhóm "khác" có thể chứa thêm nước EU' : ''}` : ''}${x.r?.value_status && S.heat === 'value' ? ' · tính từ tỷ trọng × tổng' : ''}`;
    return `<td class="${cls}" data-cell="${e.c.ticker}~${e.pk}~${x.r.market_code}" title="${esc(title)}">${txt}</td>`;
  }).join('')}</tr>`).join('') + '</tbody>';
  $('#pg-heat-key').innerHTML = S.heat === 'share' || S.heat === 'mshare' ? '<span class="h1">&lt;5%</span><span class="h2">5–15%</span><span class="h3">15–30%</span><span class="h4">30–50%</span><span class="h5">≥50%</span><span><span class="pg-pres">●</span> có xuất khẩu, chưa công bố tỷ trọng</span><span>Ô trống: chưa có số</span>'
    : '<span>Ô trống: chưa có số</span>';
  $('#pg-heat-key').dataset.def = S.heat === 'share' ? 'Exposure = kim ngạch cá tra DN sang thị trường ÷ tổng XK cá tra của DN' : S.heat === 'mshare' ? 'Thị phần = kim ngạch cá tra DN sang thị trường ÷ tổng XK cá tra Việt Nam sang thị trường đó' : '';
}

/* ---------- Biểu đồ ---------- */
function svgBars(items, {unit, fmt, signed} = {}) {
  // items: [{label, v, col, hatch, title}] — thanh ngang, có trục 0 khi có số âm
  if (!items.length) return '';
  const W0 = 520, rowH = 24, padL = 140, padR = 70, H = items.length * rowH + 8;
  const mn = Math.min(0, ...items.map(i => i.v)), mx = Math.max(0, ...items.map(i => i.v)), span = (mx - mn) || 1, x = v => padL + (v - mn) / span * (W0 - padL - padR);
  return `<svg viewBox="0 0 ${W0} ${H}" class="pg-svg" role="img">${items.map((it, i) => { const y = 4 + i * rowH, x0 = x(0), x1 = x(it.v);
    return `<g><title>${esc(it.title || '')}</title><text x="${padL - 8}" y="${y + 15}" text-anchor="end" class="l">${esc(it.label)}</text><rect x="${Math.min(x0, x1)}" y="${y + 4}" width="${Math.max(1, Math.abs(x1 - x0))}" height="${rowH - 10}" rx="3" fill="${it.col}"${it.hatch ? ' fill-opacity=".45" stroke="' + it.col + '" stroke-dasharray="3 2"' : ''}/><text x="${Math.max(x0, x1) + 6}" y="${y + 15}" class="v">${esc(fmt(it.v))}</text></g>`; }).join('')}${mn < 0 ? `<line x1="${x(0)}" x2="${x(0)}" y1="0" y2="${H}" class="ax"/>` : ''}</svg>`;
}
function drawHist() {
  const t = $('#pg-hist-t'), h = $('#pg-hist');
  if (S.entity === 'IND') {
    const mk = S.market || 'TOTAL', name = mk === 'TOTAL' ? 'toàn ngành' : M[mk].vi;
    const all = D.industry.filter(r => r.market_code === mk && !r.hidden && Number.isFinite(r.export_value_usd));
    const typ = all.some(r => r.period_type === 'FY') ? 'FY' : S.period.split('|')[1];
    const rows = all.filter(r => r.period_type === typ && (typ === 'FY' || r.period.slice(5) === S.period.split('|')[0].slice(5))).sort((a, b) => a.period.localeCompare(b.period));
    const items = []; rows.forEach(r => { if (Number.isFinite(r.prior_value_usd) && r.period_type === 'FY' && !rows.some(x => x.period_type === 'FY' && +x.period === +r.period - 1))
      items.push({label: 'Năm ' + (+r.period - 1), v: r.prior_value_usd, col: TEAL, hatch: true, title: 'Tính ngược từ kim ngạch và YoY công bố'});
      if (Number.isFinite(r.export_value_usd)) items.push({label: plabel(r), v: r.export_value_usd, col: TEAL, title: r.source_name}); });
    t.textContent = `Kim ngạch xuất khẩu cá tra ${mk === 'TOTAL' ? 'toàn ngành' : 'sang ' + name} qua các năm (triệu USD)`;
    h.innerHTML = items.length ? svgBars(items, {fmt: v => mUSD(v)}) + (items.some(i => i.hatch) ? '<p class="pg-mini">Thanh nhạt: năm trước tính ngược từ YoY công bố. Kỳ lũy kế (YTD) và cả năm không so trực tiếp.</p>' : '') : '';
  } else {
    const tk = S.entity === 'CMP' ? S.cmp[0] : S.entity, pers = comPeriods(tk);
    t.textContent = `Cơ cấu thị trường xuất khẩu cá tra của ${tk} (% tổng XK cá tra DN)`;
    const rows = comRows(tk, S.period).filter(r => Number.isFinite(r.company_export_share_pct)).sort((a, b) => b.company_export_share_pct - a.company_export_share_pct);
    let html = svgBars(rows.map(r => ({label: M[r.market_code].vi, v: r.company_export_share_pct, col: COLOR[tk], title: `${r.source_name}${r.source_page ? ', tr. ' + r.source_page : ''}`})), {fmt: v => nf(v, 0) + '%'});
    if (pers.length > 1) { // nhiều kỳ: thanh 100% theo kỳ
      const mk = [...new Set(pers.flatMap(p => comRows(tk, p).map(r => r.market_code)))];
      html += `<div class="pg-stack">${pers.slice().reverse().map(p => { const rs = comRows(tk, p).filter(r => Number.isFinite(r.company_export_share_pct)); return `<div><span>${esc(labelOf(p))}</span><div>${rs.map(r => `<i title="${esc(M[r.market_code].vi)} ${nf(r.company_export_share_pct, 0)}%" style="width:${r.company_export_share_pct}%;background:${mk.indexOf(r.market_code) % 2 ? COLOR[tk] : COLOR[tk] + 'aa'}"></i>`).join('')}</div></div>`; }).join('')}</div>`;
    }
    h.innerHTML = html;
  }
  t.parentElement.parentElement.hidden = !h.innerHTML;
}
function drawContrib() {
  const box = $('#pg-contrib-box');
  if (S.entity !== 'IND') { box.hidden = true; return; }
  const rows = indRows(S.period).filter(r => r.market_code !== 'TOTAL' && Number.isFinite(r.delta_usd) && !r.overlaps).sort((a, b) => b.delta_usd - a.delta_usd);
  if (rows.length < 3) { box.hidden = true; return; }
  box.hidden = false;
  $('#pg-contrib').innerHTML = svgBars(rows.map(r => ({label: M[r.market_code].vi, v: r.delta_usd, col: r.delta_usd >= 0 ? UP : DOWN, title: `${sgn(r.yoy_pct, 0)}% YoY`})), {fmt: v => sgn(v / 1e6, 0)})
    + `<p class="pg-mini">Triệu USD so cùng kỳ = kim ngạch − kim ngạch ÷ (1 + YoY); chỉ thị trường có cả hai số, khối và nước không cộng lẫn.</p>`;
}

/* ---------- Độ nhạy cơ học ---------- */
function drawSens() {
  const box = $('#pg-sens'), ex = latestExposure().filter(e => Object.values(e.cells).some(x => Number.isFinite(x.share) && !x.sum));
  if (!ex.length) { box.innerHTML = ''; return; }
  const cur = ex.find(e => e.c.ticker === (S.entity !== 'IND' && S.entity !== 'CMP' ? S.entity : '')) || ex[0];
  const mks = Object.entries(cur.cells).filter(([k, x]) => Number.isFinite(x.share) && !x.sum && k !== 'OTHER').sort((a, b) => b[1].share - a[1].share);
  const prev = box.querySelector('#pg-s-mk')?.value, mk = mks.some(([k]) => k === prev) ? prev : mks[0][0];
  const chg = +(box.querySelector('#pg-s-chg')?.value ?? 10);
  const sh = cur.cells[mk].share, impact = sh * chg / 100;
  box.innerHTML = `<div class="pg-sec-h"><b>Độ nhạy cơ học</b></div><div class="pg-s-row">
    <label>Doanh nghiệp <select id="pg-s-tk">${ex.map(e => `<option${e === cur ? ' selected' : ''}>${e.c.ticker}</option>`).join('')}</select></label>
    <label>Thị trường <select id="pg-s-mk">${mks.map(([k]) => `<option value="${k}"${k === mk ? ' selected' : ''}>${esc(M[k === 'CHN' && cur.cells.CHN?.r.market_code === 'CHN_HKG' ? 'CHN_HKG' : k].vi)}</option>`).join('')}</select></label>
    <label>Thay đổi kim ngạch tại thị trường <input id="pg-s-chg" type="number" step="1" value="${chg}"> %</label>
    <p class="pg-s-out">${cur.c.ticker} có <b>${nf(sh, 0)}%</b> kim ngạch cá tra từ ${esc(M[mk].vi)} (${esc(cur.cells[mk].label)}) → các thị trường khác giữ nguyên, tổng kim ngạch xuất khẩu cá tra của ${cur.c.ticker} thay đổi <b>${sgn(impact, 1)}%</b>.</p></div>
    <p class="pg-mini">Chỉ là độ nhạy cơ học của kim ngạch xuất khẩu cá tra, không phải dự báo doanh thu hợp nhất hay lợi nhuận.</p>`;
  box.querySelector('#pg-s-tk').onchange = e => { S.entity = e.target.value; S.cmp = []; S.market = null; render(); };
  box.querySelector('#pg-s-mk').onchange = drawSens;
  box.querySelector('#pg-s-chg').oninput = () => { const v = box.querySelector('#pg-s-chg').value; drawSens(); const i = box.querySelector('#pg-s-chg'); i.focus(); i.value = v; };
}

/* ---------- Nguồn ---------- */
function drawSrc() {
  const rows = [...rowsNow(), ...(S.entity === 'IND' ? [total(S.period)].filter(Boolean) : [])], m = new Map();
  rows.forEach(r => m.set(r.source_url, r.source_name + (r.source_date ? ' ' + r.source_date.split('-').reverse().join('/') : '')));
  $('#pg-src').innerHTML = '<div class="pw-src">Nguồn: ' + [...m].map(([u, n]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('; ') + '</div>'
    + `<p class="pg-def">Tỷ trọng ngành = kim ngạch sang thị trường ÷ tổng XK cá tra Việt Nam · Exposure DN = kim ngạch cá tra DN sang thị trường ÷ tổng XK cá tra của DN · Thị phần DN = kim ngạch cá tra DN sang thị trường ÷ tổng XK cá tra Việt Nam sang thị trường đó.</p>`;
}

/* ---------- Dựng ---------- */
function render() {
  drawControls(); drawKpis(); drawRank(); drawPanel(); drawHeat(); drawHist(); drawContrib(); drawSens(); drawSrc();
  ensureMap().then(drawMap);
}
// Leaflet cần khung đang hiện: dựng bản đồ khi thẻ vào màn hình lần đầu; render bảng ngay.
drawControls(); drawKpis(); drawRank(); drawHeat(); drawHist(); drawContrib(); drawSens(); drawSrc();
let starting = false;
const tryMap = () => { if (map) { map.invalidateSize(); return; } if (starting || !host.offsetParent) return; starting = true; ensureMap().then(() => { map?.invalidateSize(); drawMap(); }); };
new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) tryMap(); }).observe(host);
addEventListener('resize', tryMap);             // khung dời/đổi sub-tab (seafood-frame.js phát resize khi mở tab)
addEventListener('sector:ready', tryMap);
})();
