/* Hàng không · Bức tranh ngành › Sân bay & Long Thành › Bản đồ cảng hàng không (26/11/2026).
   Nền: GeoJSON Natural Earth 1:10m (app/gas-base.js, chép từ Phan-bon, Hoàng Sa, Trường Sa thuộc Việt Nam); không dùng ảnh nền (tile) bên ngoài.
   01/12/2026: 3 bản đồ Bắc · Trung · Nam.
   Điểm: 22 cảng đang khai thác theo mã IATA, màu theo đơn vị khai thác (ACV / ngoài ACV); dự án đang xây dựng vẽ viền rỗng.
   Tooltip: tên, mã, đơn vị khai thác, công suất và lượng khách nếu có số xác minh (kỳ + nguồn ghi kèm); không có số thì ghi "chưa có số xác minh".
   Dữ liệu: window.AVIATION_DATA.airports (data/aviation/airports.json qua scripts/build_aviation_data.py). Leaflet nạp từ cdnjs khi trang mở. */
(() => {
'use strict';
const LEAF_JS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
const LEAF_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const load = (src, css) => new Promise((ok, no) => {
  if (css) { if (document.querySelector(`link[href="${src}"]`)) return ok(); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = src; l.onload = ok; l.onerror = no; document.head.append(l); return; }
  const had = document.querySelector(`script[src="${src}"]`); if (had) return had.dataset.ok ? ok() : had.addEventListener('load', ok);
  const s = document.createElement('script'); s.src = src; s.onload = () => { s.dataset.ok = '1'; ok(); }; s.onerror = no; document.head.append(s);
});
const COL = {acv: '#2938A8', other: '#c29100', build: '#861C52'};

function tip(a) {
  const rows = [['Mã IATA', a.iata || '—'], ['Đơn vị khai thác', a.operator], ['Loại', a.type]];
  (a.facts || []).forEach(f => rows.push([f.label, `${f.value} <small>(${esc(f.period)} · ${esc(f.source)})</small>`]));
  if (!(a.facts || []).length) rows.push(['Khách, hàng hóa, công suất', '<i>chưa có số xác minh theo từng cảng</i>']);
  return `<b>${esc(a.name)}</b><table>${rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${/<small>|<i>/.test(String(v)) ? v : esc(v)}</td></tr>`).join('')}</table>`;
}

// 01/12/2026: tách 3 bản đồ Bắc · Trung · Nam (như bản đồ nhà máy ngành Điện), mỗi bản đồ khít vùng của nó, ghi mã IATA mọi cảng.
const REG = [['Miền Bắc', a => a.lat > 20.3], ['Miền Trung', a => a.lat <= 20.3 && a.lat > 11.4], ['Miền Nam', a => a.lat <= 11.4]];
const maps = [];
function drawOne(host, A) {
  const L = window.L;
  const map = L.map(host, {zoomSnap: 0.25, minZoom: 4.5, maxZoom: 11, attributionControl: false, scrollWheelZoom: false, maxBounds: [[3.5, 99], [25.5, 121]], maxBoundsViscosity: 0.8});
  const la = A.map(a => a.lat), lo = A.map(a => a.lon), pad = 0.45;
  map.fitBounds([[Math.min(...la) - pad, Math.min(...lo) - pad], [Math.max(...la) + pad, Math.max(...lo) + pad * 2.2]]);
  L.control.attribution({prefix: false}).addAttribution('Natural Earth').addTo(map);
  L.geoJSON(window.GAS_BASE, {interactive: false, style: f => { const r = f.properties.role; return r === 'vn' || r === 'vn-isl' ? {color: '#9aa6c4', weight: 0.8, fillColor: '#ffffff', fillOpacity: 1} : {color: '#c6ccda', weight: 0.6, fillColor: '#eef0f5', fillOpacity: 1}; }}).addTo(map);
  A.forEach(a => {
    const col = a.status === 'construction' ? COL.build : a.operator_group === 'acv' ? COL.acv : COL.other;
    const m = L.circleMarker([a.lat, a.lon], {radius: a.hub ? 10 : 6.5, color: col, weight: 2, fillColor: a.status === 'construction' ? '#fff' : col, fillOpacity: a.status === 'construction' ? 1 : 0.85}).addTo(map);
    m.bindTooltip(tip(a), {className: 'hk-map-tip', direction: 'top', sticky: false});
    L.marker([a.lat, a.lon], {interactive: false, icon: L.divIcon({className: 'hk-map-lab' + (a.hub ? ' hk-map-hub' : ''), html: esc(a.iata || a.short || 'Long Thành'), iconSize: null, iconAnchor: a.status === 'construction' ? [-9, -6] : [-9, 7]})}).addTo(map);
  });
  maps.push(map);
}
function draw(host, A) {
  host.innerHTML = ''; host.classList.add('hk-map3');
  REG.forEach(([name, f]) => {
    const sub = A.filter(f); if (!sub.length) return;
    const acv = sub.filter(a => a.operator_group === 'acv' && a.status !== 'construction').length, live = sub.filter(a => a.status !== 'construction').length;
    const box = document.createElement('section'); box.className = 'hk-mapr';
    box.innerHTML = `<header><b>${esc(name)}</b><span>${live} cảng đang khai thác${acv < live ? ` · ${live - acv} ngoài ACV` : ''}${sub.length > live ? ` · ${sub.length - live} đang xây dựng` : ''}</span></header><div class="hk-mapc"></div>`;
    host.append(box); drawOne(box.querySelector('.hk-mapc'), sub);
  });
  const fix = () => maps.forEach(m => m.invalidateSize());
  setTimeout(fix, 60);
  window.addEventListener('resize', fix);
  document.addEventListener('click', e => { if (e.target.closest('.pp-tab,.majortabbtn,.rf-tab,[data-sub]')) setTimeout(fix, 80); });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(x => x.isIntersecting && fix())).observe(host);
}

function run() {
  const host = document.getElementById('hkMap'); if (!host || host.dataset.done) return; host.dataset.done = '1';
  const A = (window.AVIATION_DATA || {}).airports || [];
  if (!A.length) { host.innerHTML = '<p class="rf-note">Chưa có dữ liệu cảng hàng không.</p>'; return; }
  host.innerHTML = '<div class="hk-map-loading">Đang tải bản đồ…</div>';
  Promise.all([load(LEAF_CSS, true), load(LEAF_JS), window.GAS_BASE ? null : load('app/gas-base.js')]).then(() => draw(host, A)).catch(e => { console.error(e); host.innerHTML = '<p class="rf-note">Không tải được thư viện bản đồ (Leaflet, cdnjs).</p>'; });
  const legend = document.createElement('div'); legend.className = 'legend';
  legend.innerHTML = [['ACV khai thác', COL.acv], ['Ngoài ACV', COL.other], ['Đang xây dựng (viền rỗng)', COL.build]].map(([n, c]) => `<span class="li"><span class="dot" style="background:${c}"></span>${esc(n)}</span>`).join('');
  host.after(legend);
  const meta = (window.AVIATION_DATA || {}).airports_meta || {}, src = document.createElement('div'); src.className = 'pw-src';
  src.innerHTML = 'Nguồn: ' + (meta.sources || []).map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('; ') + '; nền bản đồ: Natural Earth 1:10m. ' + esc(meta.note || '');
  legend.after(src);
}
if (window.SectorBoot) SectorBoot.add(1300, run); else if (document.readyState === 'complete') run(); else window.addEventListener('load', run);
})();
