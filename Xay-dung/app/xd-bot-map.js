/* BOT Monitor · 4.2 Bản đồ tài sản BOT (Leaflet). Tuyến chỉ vẽ khi có hình học thật (data/bot/sources/geo.json, OSM);
   cầu, hầm, trạm thu phí là marker có tọa độ công bố. Không vẽ đường thẳng nối hai địa phương, không dùng tọa độ trụ sở. */
(() => {
'use strict';
if (!window.XdBot || !window.XdBot.register || !window.BOT_DATA) return;
const LEAF_JS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', LEAF_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
const load = (u, css) => new Promise((ok, no) => { if (css ? document.querySelector(`link[href="${u}"]`) : document.querySelector(`script[src="${u}"]`)) return ok();
  const n = css ? Object.assign(document.createElement('link'), {rel: 'stylesheet', href: u}) : Object.assign(document.createElement('script'), {src: u}); n.onload = ok; n.onerror = no; document.head.append(n); });
const VN = [[8.2, 102.1], [23.4, 109.6]];
const LAYERS = [['highway', 'Cao tốc'], ['national_road', 'Quốc lộ'], ['bridge', 'Cầu BOT'], ['tunnel', 'Hầm đường bộ'], ['toll_station', 'Trạm thu phí'], ['construction', 'Đang xây dựng']];

XdBot.register('map', 70, X => {
  const {S, D, P, el, esc, fin, nf, scope, STATUS, DTYPE, owners, colorOf, sec, card, caption, emptyNote, tipRows, onChange, sourceOf, openPanel} = X;
  const feats = (D.geo || []).filter(f => P.has(f.p));
  if (!feats.length && !D.projects.some(p => fin(p.lat) && fin(p.lng))) return null;
  const s = sec('4.6', 'Bản đồ tài sản BOT');
  const c = card('Bản đồ tài sản BOT theo doanh nghiệp'); c.classList.add('xb-wide', 'xb-mapcard');
  const bar = el('div', 'xb-maplayers'); c.append(bar);
  const main = el('div', 'xb-mapmain'); const box = el('div', 'xb-mapbox'); const info = el('div', 'xb-mapinfo'); main.append(box, info); c.append(main);
  s.append(c);
  const on = new Set(LAYERS.map(x => x[0]));
  bar.innerHTML = LAYERS.map(([k, t]) => `<button type="button" data-l="${k}" aria-pressed="true">${t}</button>`).join('');
  bar.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; const k = b.dataset.l; on.has(k) ? on.delete(k) : on.add(k); b.setAttribute('aria-pressed', String(on.has(k))); draw(false); });
  let L, map, layer, ready = false, fitDone = false;
  const typeOfProject = p => p.status === 'under_construction' || p.status === 'preparing' ? 'construction' : (p.type === 'highway' ? 'highway' : 'national_road');
  const colFor = p => { const multi = S.cos.size > 1; if (multi) { const t = [...S.cos].find(c => owners(p).some(o => o.t === c)); if (t) return colorOf(t); } return STATUS[p.status] ? STATUS[p.status][1] : '#8a93a6'; };
  const featLayer = f => f.type === 'route' ? (P.get(f.p).status === 'under_construction' || P.get(f.p).status === 'preparing' ? 'construction' : (P.get(f.p).type === 'highway' ? 'highway' : 'national_road')) : f.type;
  const markerIcon = (f, col, sel) => L.divIcon({className: 'xb-mk', html: `<i style="--c:${col}" class="xb-mk-${f.type}${sel ? ' sel' : ''}"></i>`, iconSize: [16, 16], iconAnchor: [8, 8]});
  function draw(fit) {
    if (!ready) return;
    const sc = scope(), ids = new Set(sc.map(p => p.id));
    layer.clearLayers();
    const bounds = [];
    feats.filter(f => ids.has(f.p) && on.has(featLayer(f))).forEach(f => {
      const p = P.get(f.p), col = colFor(p), sel = S.sel === p.id;
      const tip = `<b>${esc(f.name || p.name)}</b>${tipRows([['Dự án', p.name], ['Doanh nghiệp', owners(p).map(o => o.t).join(', ')], ['Trạng thái', STATUS[p.status] ? STATUS[p.status][0] : ''], ['Độ chính xác tọa độ', f.acc === 'exact' ? 'chính xác theo bản đồ' : f.acc === 'approx_km' ? 'ước theo địa danh (sai số vài km)' : '']])}`;
      if (f.geom.type === 'Point') {
        const ll = [f.geom.coordinates[1], f.geom.coordinates[0]]; bounds.push(ll);
        L.marker(ll, {icon: markerIcon(f, col, sel), keyboard: true, title: f.name}).bindTooltip(tip, {direction: 'top', className: 'xb-leaf-tt', offset: [0, -8]}).on('click', () => openPanel(p.id, 'overview')).addTo(layer);
      } else {
        const gl = L.geoJSON({type: 'Feature', geometry: f.geom}, {style: {color: col, weight: sel ? 6 : 4, opacity: .92, dashArray: p.status === 'under_construction' || p.status === 'preparing' ? '8 6' : null}});
        gl.eachLayer(l => { l.bindTooltip(tip, {sticky: true, className: 'xb-leaf-tt'}); l.on('click', () => openPanel(p.id, 'overview')); bounds.push(...(l.getBounds ? [[l.getBounds().getSouth(), l.getBounds().getWest()], [l.getBounds().getNorth(), l.getBounds().getEast()]] : [])); });
        gl.addTo(layer);
      }
    });
    // dự án chỉ có điểm đại diện công bố (không có hình học): vẽ marker khi tọa độ là của công trình
    sc.filter(p => fin(p.lat) && fin(p.lng) && p.acc && p.acc !== 'unknown' && !feats.some(f => f.p === p.id)).forEach(p => {
      const ll = [p.lat, p.lng]; bounds.push(ll);
      L.marker(ll, {icon: markerIcon({type: 'toll_station'}, colFor(p), S.sel === p.id), title: p.name}).bindTooltip(`<b>${esc(p.name)}</b>${tipRows([['Doanh nghiệp', owners(p).map(o => o.t).join(', ')], ['Tọa độ', p.acc === 'exact' ? 'chính xác' : 'ước theo địa danh (sai số vài km)']])}`, {direction: 'top', className: 'xb-leaf-tt'}).on('click', () => openPanel(p.id, 'overview')).addTo(layer);
    });
    if ((fit || !fitDone) && bounds.length) { fitDone = true; const b = L.latLngBounds(bounds); if (S.cos.size || S.project || S.regions.size || S.status.size) go(b.pad(.25)); else go(L.latLngBounds(VN)); }
    drawInfo(sc);
  }
  function go(b) { map.stop(); map.flyToBounds(b, {maxZoom: 11, duration: .6}); setTimeout(() => { const z = map.getBoundsZoom(b, false); if (Math.abs(map.getZoom() - z) > .6 && map.getZoom() < z - .6) { map.stop(); map.fitBounds(b, {maxZoom: 11, animate: false}); } }, 1000); }
  function drawInfo(sc) {
    const sel = S.sel && P.get(S.sel);
    const noGeo = sc.filter(p => !feats.some(f => f.p === p.id) && !(fin(p.lat) && p.acc && p.acc !== 'unknown')).length;
    if (sel) {
      const rows = [['Vị trí', [sel.route, sel.prov].filter(Boolean).join(' · ')], ['Chiều dài tuyến', fin(sel.km) ? nf(sel.km, 1) + ' km' : ''], ['Tổng mức đầu tư', fin(sel.inv) ? nf(sel.inv, 0) + ' tỷ đồng (toàn dự án)' : ''],
        ['Tỷ lệ sở hữu', owners(sel).map(o => `${o.t} ${[fin(o.direct) ? nf(o.direct, 2).replace(/,00$/, '') + '% trực tiếp' : '', fin(o.indirect) ? nf(o.indirect, 2).replace(/,00$/, '') + '% gián tiếp' : '', !fin(o.direct) && !fin(o.indirect) && fin(o.econ) ? nf(o.econ, 2).replace(/,00$/, '') + '%' : ''].filter(Boolean).join(' + ') || 'chưa công bố tỷ lệ'}`).join('; ')],
        ['Thời hạn thu phí', sel.tollStart || sel.tollEnd ? `${sel.tollStart || '?'} – ${sel.tollEnd || '?'}${sel.dtype ? ' (' + DTYPE[sel.dtype] + ')' : ''}` : ''], ['Trạng thái', STATUS[sel.status] ? STATUS[sel.status][0] : '']];
      const ys = X.periodsOf('year').filter(k => /^\d{4}$/.test(k)).sort().reverse(); let last = null;
      for (const y of ys) { const r = X.opsByPeriod(sel.id, 'year').get(y); if (r && (fin(r.rev) || fin(r.traffic))) { last = [y, r]; break; } }
      if (last) { rows.push(['Doanh thu thu phí gần nhất', fin(last[1].rev) ? `${nf(last[1].rev, 1)} tỷ đồng · năm ${last[0]}${last[1].vat === 'incl_vat' ? ' · gồm VAT' : last[1].vat === 'excl_vat' ? ' · chưa VAT' : ''}` : '']); rows.push(['Lưu lượng gần nhất', fin(last[1].traffic) ? `${nf(last[1].traffic / 1e6, 2)} triệu lượt · năm ${last[0]}` : '']); }
      info.innerHTML = `<div class="xb-mi-h"><small>Dự án đã chọn</small><b>${esc(sel.name)}</b></div><dl class="xb-kv">${rows.filter(r => r[1]).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><button type="button" class="xb-more" data-open="${esc(sel.id)}">Xem chi tiết dự án</button><button type="button" class="xb-link" data-clear>← Danh sách dự án</button>`;
    } else {
      info.innerHTML = `<div class="xb-mi-h"><small>${sc.length} dự án trong bộ lọc</small><b>Chọn dự án trên bản đồ hoặc trong danh sách</b></div><ul class="xb-mi-list">${sc.map(p => `<li><button type="button" data-open="${esc(p.id)}"><i style="background:${STATUS[p.status] ? STATUS[p.status][1] : '#8a93a6'}"></i><span>${esc(p.name)}</span><em>${esc(owners(p).map(o => o.t).join(' · '))}</em></button></li>`).join('')}</ul>${noGeo ? `<p class="xb-na">${noGeo} dự án chưa có hình học hoặc tọa độ công trình đã kiểm chứng nên chưa vẽ.</p>` : ''}`;
    }
  }
  info.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) { openPanel(b.dataset.open, 'overview'); return; } if (e.target.closest('[data-clear]')) X.closePanel(); });
  function init() {
    if (ready || map) return; map = true;
    Promise.all([load(LEAF_CSS, true), load(LEAF_JS), window.GAS_BASE ? null : load('app/vn-base.js'), window.KCN_PARKS_GEO ? null : load('../data/kcn-parks-geo.js').catch(() => null)]).then(() => {
      L = window.L;
      map = L.map(box, {zoomSnap: .25, minZoom: 5, maxZoom: 14, attributionControl: false, scrollWheelZoom: false, maxBounds: [[3, 98], [26, 118]], maxBoundsViscosity: .9});
      map.fitBounds(VN, {padding: [6, 6]});
      L.control.attribution({prefix: false}).addAttribution('Nền, ranh giới tỉnh: Natural Earth · tuyến, trạm: © OpenStreetMap contributors').addTo(map);
      if (window.GAS_BASE) L.geoJSON(window.GAS_BASE, {interactive: false, style: f => { const ro = f.properties.role; return ro === 'vn' || ro === 'vn-isl' ? {color: '#b9c3d8', weight: .9, fillColor: '#ffffff', fillOpacity: 1} : {color: '#e1e5ee', weight: .6, fillColor: '#f2f4f8', fillOpacity: 1}; }}).addTo(map);
      const G = window.KCN_PARKS_GEO;
      if (G && G.provinces) L.geoJSON({type: 'FeatureCollection', features: G.provinces.map(p => ({type: 'Feature', properties: {name: p.name}, geometry: {type: 'MultiPolygon', coordinates: p.polys}}))}, {interactive: false, style: {color: '#c9d0e0', weight: .7, fillOpacity: 0}}).addTo(map);
      [['QĐ. Hoàng Sa (Việt Nam)', [16.45, 112.05]], ['QĐ. Trường Sa (Việt Nam)', [9.9, 114.2]]].forEach(([t, ll]) => L.marker(ll, {interactive: false, icon: L.divIcon({className: 'xb-isl', html: t, iconSize: [140, 14]})}).addTo(map));
      layer = L.layerGroup().addTo(map);
      new ResizeObserver(() => map.invalidateSize()).observe(box);
      ready = true; draw(true);
    }).catch(() => { box.replaceChildren(emptyNote('Không tải được thư viện bản đồ.')); });
  }
  // dựng bản đồ khi khối đã nằm trong trang (tab có thể đang ẩn)
  // Khối gập đóng (Chrome mới: content-visibility) vẫn có offsetParent nhưng khung rộng 0 → Leaflet ra NaN; chỉ dựng khi thật sự thấy.
  const vis = () => !!s.offsetParent && !s.closest('details:not([open])') && box.clientWidth > 0;
  const io = new MutationObserver(() => { if (vis()) { io.disconnect(); init(); } });
  setTimeout(() => { if (vis()) init(); else io.observe(document.body, {attributes: true, subtree: true, attributeFilter: ['hidden', 'class', 'style', 'open']}); }, 0);
  window.addEventListener('xb-show', () => { if (vis()) { init(); if (ready) { map.invalidateSize(); draw(true); } } });
  // bản đồ nằm trong khối gập (details đóng mặc định): dựng/vẽ lại khi mở
  s.addEventListener('xb-fold-open', () => { if (vis()) { init(); if (ready) { map.invalidateSize(); draw(true); } } });
  let lastKey = '';
  onChange(() => { const key = [...S.cos].join() + '|' + [...S.regions].join() + '|' + [...S.status].join() + '|' + S.project; const changed = key !== lastKey; lastKey = key; if (ready && vis()) draw(changed); else drawInfo(scope()); });
  drawInfo(scope());
  return s;
}, true);
})();
