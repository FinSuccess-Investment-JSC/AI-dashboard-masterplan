/* Vật liệu xây dựng · 0.3 Bản đồ tài sản ngành (03/12/2026, người dùng gửi spec "Asset Map").
   Một bản đồ Leaflet chung cho 4 nhóm (xi măng, đá & cát, nhựa đường, kính & gạch) + panel 3 cấp (nhóm → doanh nghiệp → tài sản),
   đồng bộ hai chiều. Dữ liệu: window.VLXD_ASSETS (data/vlxd-assets.js, dựng bởi scripts/build_vlxd_assets.py từ data/vlxd/assets/*.json).
   Quy tắc: không cộng khác đơn vị, chỉ so kích thước trong cùng loại tài sản + cùng đơn vị, thiếu số thì không vẽ kích thước,
   quy mô theo tỷ lệ sở hữu chỉ tính khi có tỷ lệ; nguồn chỉ hiện chữ (không link ra ngoài). Gọi: window.MatAssets.draw(). */
(() => {
'use strict';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d) => fin(v) ? v.toLocaleString('vi-VN', {maximumFractionDigits: d ?? (Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2)}) : '—';
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const LEAF_JS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', LEAF_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
const MC_JS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/leaflet.markercluster.js', MC_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.css';
const load = (u, css) => new Promise((ok, no) => { if (css ? document.querySelector(`link[href="${u}"]`) : document.querySelector(`script[src="${u}"]`)) return ok();
  const n = css ? Object.assign(document.createElement('link'), {rel: 'stylesheet', href: u}) : Object.assign(document.createElement('script'), {src: u}); n.onload = ok; n.onerror = no; document.head.append(n); });

/* ---------- Cấu hình hiển thị (tách khỏi dữ liệu) ---------- */
const IND = {
  cement: {label: 'Xi măng', shape: 'circle', color: '#2938A8', unitLabel: 'nhà máy',
    types: {integrated: ['Nhà máy tích hợp clinker và xi măng', '#1D2678'], clinker: ['Nhà máy clinker', '#4D63C9'], grinding: ['Trạm nghiền xi măng', '#8DA0E0'], project: ['Dự án đang xây dựng, mở rộng', '#9AA3B5']},
    metrics: [['clinker_capacity', 'Công suất clinker'], ['cement_capacity', 'Công suất xi măng']]},
  aggregate: {label: 'Đá & cát', shape: 'triangle', color: '#A18A55', unitLabel: 'mỏ',
    types: {stone_quarry: ['Mỏ đá xây dựng', '#7C6230'], construction_sand: ['Mỏ cát xây dựng', '#C9A55A'], fill_sand: ['Mỏ cát san lấp', '#E3CF96']},
    metrics: [['remaining_reserves', 'Trữ lượng còn lại'], ['licensed_annual_capacity', 'Công suất khai thác được cấp phép'], ['license_years', 'Thời hạn giấy phép còn lại']]},
  asphalt: {label: 'Nhựa đường', shape: 'square', color: '#8C3B2E', unitLabel: 'cơ sở',
    types: {port: ['Cảng, cầu cảng tiếp nhận', '#5E2419'], storage: ['Kho chứa nhựa đường', '#8C3B2E'], blending: ['Cơ sở gia nhiệt, pha chế', '#B5653F'], distribution: ['Trung tâm phân phối', '#D49A7A']},
    metrics: [['storage_capacity', 'Sức chứa kho']]},
  finishing: {label: 'Kính & gạch', shape: 'diamond', color: '#2a9fa3', unitLabel: 'nhà máy',
    types: {glass: ['Nhà máy kính xây dựng', '#1F6F6B'], ceramic: ['Nhà máy gạch ceramic', '#2a9fa3'], granite: ['Nhà máy gạch granite, porcelain', '#6CC3BC'], sanitary: ['Nhà máy sứ vệ sinh', '#6E8FA8']},
    metrics: [['design_capacity', 'Công suất thiết kế']]}
};
const STATUS = {operating: 'Đang hoạt động', construction: 'Đang xây dựng', expansion: 'Đang mở rộng', planned: 'Dự kiến', licensing: 'Đang xin cấp phép, triển khai', expired: 'Hết hạn giấy phép', suspended: 'Ngừng hoạt động'};
const ACC = {exact: 'Tọa độ theo hồ sơ chính thức', approx_commune: 'Vị trí gần đúng cấp xã, khu công nghiệp', approx_district: 'Vị trí gần đúng cấp huyện'};
const MLABEL = {clinker_capacity: 'Công suất clinker', cement_capacity: 'Công suất xi măng', lines: 'Số dây chuyền', licensed_reserves: 'Trữ lượng cấp phép', remaining_reserves: 'Trữ lượng còn lại',
  licensed_annual_capacity: 'Công suất khai thác được cấp phép', actual_production: 'Sản lượng khai thác thực tế', mining_area: 'Diện tích khai thác', license_start: 'Ngày cấp phép', license_expiry: 'Ngày hết hạn giấy phép',
  storage_capacity: 'Sức chứa thiết kế', receiving_facility_type: 'Hình thức tiếp nhận', product_types: 'Loại nhựa đường cung ứng', transport_mode: 'Phương thức vận chuyển', annual_sales: 'Sản lượng bán hằng năm',
  storage_capacity_network_total: 'Tổng sức chứa cả hệ thống (không tách từng kho)', design_capacity: 'Công suất thiết kế', product_type: 'Chủng loại sản phẩm', production_technology: 'Công nghệ sản xuất'};
const CO_COL = ['#2938A8', '#C0272D', '#2a9fa3', '#c29100', '#861C52', '#3B8C3A', '#D2691E', '#5a6682'];
const RG = [['Bắc', 'Miền Bắc'], ['Trung', 'Miền Trung'], ['Nam', 'Miền Nam']];
const VN = [[8.2, 102.1], [23.4, 109.6]];

/* ---------- Đơn vị: chỉ đổi tiền tố (nghìn, triệu) trong cùng một đơn vị gốc; khác đơn vị gốc thì không gộp ---------- */
function unitKey(u) {
  const s = String(u || '').trim(); let f = 1, b = s;
  const m = s.match(/^(triệu|nghìn|ngàn)\s+(.*)$/i); if (m) { f = /triệu/i.test(m[1]) ? 1e6 : 1e3; b = m[2]; }
  return {base: b.toLowerCase(), f};
}
const mval = (a, k) => { const m = a.metrics?.[k]; return m && fin(m.value) ? m : null; };
const yearsLeft = a => { const e = a.metrics?.license_expiry?.value; if (!e) return null; const d = new Date(String(e).length === 4 ? e + '-12-31' : e); if (isNaN(d)) return null; return (d - new Date()) / 31557600000; };
function metricOf(a, k, attr) {
  if (k === 'license_years') { const y = yearsLeft(a); return y == null ? null : {value: Math.max(0, y), unit: 'năm', base: 'năm', f: 1, as_of: 'hôm nay'}; }
  const m = mval(a, k); if (!m) return null; const u = unitKey(m.unit);
  let v = m.value; if (attr) { if (!fin(a.economic_ownership_pct)) return null; v = v * a.economic_ownership_pct / 100; }
  return {value: v, unit: m.unit, base: u.base, f: u.f, as_of: m.as_of};
}
const pname = n => String(n || '').replace(/^(Thành phố|TP\.?)\s+/i, '').trim();
const fmtM = m => m == null ? '—' : fin(m.value) ? `${nf(m.value)} ${esc(m.unit || '')}` : esc(m.value);

/* ---------- Dựng ---------- */
function draw() {
  const D = window.VLXD_ASSETS; if (!D?.assets?.length) return null;
  const A = D.assets.filter(a => IND[a.industry] && fin(a.latitude) && fin(a.longitude));
  const CO = new Map((D.companies || []).map(c => [c.company_id, c]));
  const coName = id => { const c = CO.get(id); return c ? (c.ticker ? `${c.ticker} · ${c.name}` : c.name) : id; };
  // Tên ngắn cho doanh nghiệp chưa niêm yết: bỏ tiền tố pháp lý (Công ty TNHH MTV, CTCP…).
  const strip = n => String(n || '').replace(/^(Tổng\s+)?(Công ty|CTCP|Cty)(\s+(TNHH|Cổ phần|CP))?(\s+(MTV|Một thành viên))?\s+/i, '').replace(/^(Xi măng)\s+/i, 'Xi măng ').trim();
  const coShort = id => CO.get(id)?.ticker || CO.get(id)?.short || strip(CO.get(id)?.name) || id;
  const S = {ind: 'all', cos: [], region: 'all', type: 'all', metric: null, attr: false, asset: null, focusCo: null, q: ''};
  const root = el('div', 'am'); root.setAttribute('role', 'group'); root.setAttribute('aria-label', 'Bản đồ tài sản ngành vật liệu xây dựng');
  root.innerHTML = `<div class="am-bar1" role="tablist" aria-label="Nhóm ngành">${[['all', 'Toàn ngành'], ...Object.entries(IND).map(([k, v]) => [k, v.label])].map(([k, l]) => `<button type="button" role="tab" data-ind="${k}" aria-selected="${k === 'all'}">${esc(l)}</button>`).join('')}</div>
    <div class="am-bar2">
      <div class="am-co"><div class="am-co-box"><span class="am-chips"></span><input type="search" placeholder="Tìm mã, doanh nghiệp, thương hiệu, tài sản" aria-label="Chọn doanh nghiệp"></div><div class="am-co-list" hidden></div></div>
      <label class="am-sel"><span>Khu vực</span><select data-f="region"><option value="all">Toàn quốc</option>${RG.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <label class="am-sel am-type"><span>Loại tài sản</span><select data-f="type"></select></label>
      <label class="am-sel am-met" hidden><span>Kích thước theo</span><select data-f="metric"></select></label>
      <div class="am-attr" hidden role="radiogroup" aria-label="Quy mô"><button type="button" data-attr="0" aria-pressed="true">100% quy mô</button><button type="button" data-attr="1" aria-pressed="false">Theo tỷ lệ sở hữu</button></div>
      <button type="button" class="am-reset">Đặt lại</button>
    </div>
    <div class="am-main"><div class="am-mapbox"><div class="am-map" aria-label="Bản đồ"></div><div class="am-ctl"><button type="button" data-a="home" title="Về toàn quốc">⌂</button><button type="button" data-a="full" title="Toàn màn hình">⤢</button></div><div class="am-leg"></div></div><aside class="am-panel" aria-live="polite"></aside></div>
    <p class="am-src"></p>`;
  const $ = s => root.querySelector(s);
  const panel = $('.am-panel'), leg = $('.am-leg'), list = $('.am-co-list'), input = $('.am-co input'), chips = $('.am-chips');

  // Phạm vi đang lọc (không gồm lựa chọn doanh nghiệp) → danh sách doanh nghiệp; có doanh nghiệp → tài sản trên bản đồ.
  const baseScope = () => A.filter(a => (S.ind === 'all' || a.industry === S.ind) && (S.region === 'all' || a.region === S.region) && (S.type === 'all' || a.asset_type === S.type));
  const scope = () => { const b = baseScope(); return S.cos.length ? b.filter(a => S.cos.includes(a.company_id)) : b; };
  const coColor = id => CO_COL[S.cos.indexOf(id) % CO_COL.length];

  /* ---------- Bản đồ ---------- */
  let L = null, map = null, mk = new Map(), cluster = null, plain = null, labels = null, ready = false, lastKey = '';
  function icon(a, r) {
    const ind = IND[a.industry], shape = ind.shape, cmp = S.cos.length > 1;
    const col = cmp ? coColor(a.company_id) : S.ind === 'all' ? ind.color : (ind.types[a.asset_type]?.[1] || ind.color);
    const hollow = ['licensing', 'planned', 'construction'].includes(a.operational_status) || a.asset_type === 'project', grey = ['expired', 'suspended'].includes(a.operational_status);
    const fill = grey ? '#C3C8D2' : hollow ? '#fff' : col, stroke = grey ? '#8A92A3' : col, d = r * 2 + 4, c = d / 2;
    const sh = shape === 'circle' ? `<circle cx="${c}" cy="${c}" r="${r}"/>` : shape === 'square' ? `<rect x="${c - r * .88}" y="${c - r * .88}" width="${r * 1.76}" height="${r * 1.76}" rx="1.5"/>`
      : shape === 'triangle' ? `<path d="M${c} ${c - r} L${c + r * .95} ${c + r * .72} L${c - r * .95} ${c + r * .72} Z"/>` : `<path d="M${c} ${c - r} L${c + r} ${c} L${c} ${c + r} L${c - r} ${c} Z"/>`;
    return L.divIcon({className: 'am-mk', iconSize: [d, d], iconAnchor: [c, c],
      html: `<svg width="${d}" height="${d}" viewBox="0 0 ${d} ${d}"><g fill="${fill}" fill-opacity="${hollow ? 1 : .82}" stroke="${stroke}" stroke-width="${hollow ? 1.8 : 1.2}"${hollow ? ' stroke-dasharray="3 2"' : ''}>${sh}</g></svg>`});
  }
  // Bán kính: diện tích tỷ lệ với chỉ tiêu, so trong cùng loại tài sản + cùng đơn vị gốc; không có số → điểm nhỏ.
  function radii(list) {
    const R = new Map(); if (!S.metric || S.ind === 'all') { list.forEach(a => R.set(a.asset_id, 6)); return R; }
    const grp = {}; list.forEach(a => { const m = metricOf(a, S.metric, S.attr); if (!m) return; const g = a.asset_type + '|' + m.base; (grp[g] ||= []).push([a, m.value * m.f]); });
    list.forEach(a => R.set(a.asset_id, 4));
    Object.values(grp).forEach(arr => { const mx = Math.max(...arr.map(x => x[1])); arr.forEach(([a, v]) => R.set(a.asset_id, mx > 0 ? 6 + 20 * Math.sqrt(v / mx) : 6)); });
    return R;
  }
  function tipHtml(a) {
    const ind = IND[a.industry], k = S.metric && S.ind !== 'all' ? S.metric : ind.metrics[0][0], m = metricOf(a, k, S.attr && k !== 'license_years');
    return `<b>${esc(a.asset_name)}</b><span>${esc(coShort(a.company_id))} · ${esc(a.province)}</span>${m ? `<span>${esc(MLABEL[k] || ind.metrics.find(x => x[0] === k)?.[1] || k)}: ${fmtM(m)}</span>` : ''}`;
  }
  function render(fit) {
    if (!ready) return;
    const list = scope(), R = radii(list);
    cluster.clearLayers(); plain.clearLayers(); mk.clear();
    const useCluster = S.ind === 'all' && !S.cos.length;
    const ms = list.sort((x, y) => (R.get(y.asset_id) || 0) - (R.get(x.asset_id) || 0)).map(a => {
      const m = L.marker([a.latitude, a.longitude], {icon: icon(a, R.get(a.asset_id)), keyboard: true, title: a.asset_name, riseOnHover: true});
      m.bindTooltip(tipHtml(a), {direction: 'top', className: 'am-tt', offset: [0, -R.get(a.asset_id)]});
      m.on('click', () => openAsset(a.asset_id, false));
      mk.set(a.asset_id, m); return m;
    });
    if (useCluster) cluster.addLayers(ms); else ms.forEach(m => plain.addLayer(m));
    drawLabels();
    // Chỉ dời khung nhìn khi phạm vi tài sản đổi (đổi chỉ tiêu, quy mô thì giữ nguyên zoom).
    const key = list.map(a => a.asset_id).sort().join(',');
    if (fit || key !== lastKey) { lastKey = key; fitTo(list); }
    legend(list); panelRender(); markSel();
  }
  // Bay mượt tới phạm vi tài sản; trình duyệt tạm dừng vẽ (tab nền) thì hiệu ứng không chạy → sau 1 giây đặt thẳng khung nhìn.
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Khung bản đồ đang ẩn (tab chưa mở, kích thước 0) thì Leaflet tính ra tâm NaN → hoãn tới khi khung có kích thước.
  let pendingGo = null;
  const mapHidden = () => { const c = map.getContainer(); return !c.clientWidth || !c.clientHeight; };
  function go(b, zmax) {
    if (mapHidden()) { pendingGo = [b, zmax]; return; }
    const opt = {padding: [36, 36], maxZoom: zmax};
    if (REDUCE) { map.fitBounds(b, {...opt, animate: false}); return; }
    map.flyToBounds(b, {...opt, duration: .6});
    const want = map.getBoundsZoom(b, false, L.point(72, 72)), tgt = b.getCenter();
    setTimeout(() => { if (mapHidden()) { pendingGo = [b, zmax]; return; } if (Math.abs(map.getZoom() - Math.min(want, zmax)) > .6 || map.getCenter().distanceTo(tgt) > 2500) { map.stop(); map.fitBounds(b, {...opt, animate: false}); } }, 1000);
  }
  function fitTo(list) {
    if (!list.length) return;
    const b = L.latLngBounds(list.map(a => [a.latitude, a.longitude]));
    go(list.length === 1 ? b.pad(.02) : b, list.length === 1 ? 10 : 10.5);
  }
  function drawLabels() {
    labels.clearLayers(); if (!ready) return;
    const z = map.getZoom(); if (z < 9 && !(S.cos.length && z >= 8)) return;
    const bb = map.getBounds().pad(.1);
    scope().filter(a => bb.contains([a.latitude, a.longitude])).forEach(a => labels.addLayer(L.marker([a.latitude, a.longitude], {interactive: false, keyboard: false,
      icon: L.divIcon({className: 'am-lbl', html: `<span>${esc(a.asset_name)}</span>`, iconSize: null, iconAnchor: [-10, 7]})})));
  }
  function markSel() { mk.forEach((m, id) => m.getElement()?.classList.toggle('am-sel-mk', id === S.asset)); }
  function hl(id, on) { const m = mk.get(id); const e = m?.getElement(); if (!e) return; e.classList.toggle('am-hl', on); if (on) { m.setZIndexOffset(1000); m.openTooltip(); } else { m.setZIndexOffset(0); m.closeTooltip(); } }
  function hlCo(id) { mk.forEach((m, aid) => { const a = A.find(x => x.asset_id === aid); m.getElement()?.classList.toggle('am-dim', !!id && a?.company_id !== id); }); }

  function initMap() {
    const box = $('.am-map');
    Promise.all([load(LEAF_CSS, true), load(MC_CSS, true), load(LEAF_JS), window.GAS_BASE ? null : load('app/vn-base.js'), window.KCN_PARKS_GEO ? null : load('../data/kcn-parks-geo.js').catch(() => null)]).then(() => load(MC_JS)).then(() => {
      L = window.L;
      map = L.map(box, {zoomSnap: .25, minZoom: 5, maxZoom: 13, attributionControl: false, scrollWheelZoom: false, maxBounds: [[3, 98], [26, 118]], maxBoundsViscosity: .9});
      if (box.clientWidth && box.clientHeight) map.fitBounds(VN, {padding: [6, 6]}); else { map.setView([16, 106], 5); pendingGo = [L.latLngBounds(VN), 6]; }
      L.control.attribution({prefix: false}).addAttribution('Nền, ranh giới tỉnh: Natural Earth, hợp nhất theo NQ 202/2025/QH15').addTo(map);
      L.geoJSON(window.GAS_BASE, {interactive: false, style: f => { const ro = f.properties.role; return ro === 'vn' || ro === 'vn-isl' ? {color: '#b9c3d8', weight: .9, fillColor: '#ffffff', fillOpacity: 1} : {color: '#e1e5ee', weight: .6, fillColor: '#f2f4f8', fillOpacity: 1}; }}).addTo(map);
      // 03/12/2026 người dùng: chia ranh giới địa phương — 34 tỉnh/thành hiện hành (data/kcn-parks-geo.js: Natural Earth 63 tỉnh cũ hợp nhất theo NQ 202/2025/QH15).
      const G = window.KCN_PARKS_GEO;
      if (G?.provinces?.length) {
        const pv = L.geoJSON({type: 'FeatureCollection', features: G.provinces.map(p => ({type: 'Feature', properties: {name: p.name}, geometry: {type: 'MultiPolygon', coordinates: p.polys}}))},
          {style: () => ({color: '#c3cbdc', weight: .8, fillColor: '#ffffff', fillOpacity: .01}), bubblingMouseEvents: false,
           onEachFeature: (f, ly) => {
             ly.bindTooltip(() => { const nm = pname(f.properties.name), n = scope().filter(a => pname(a.province) === nm).length; return `<b>${esc(f.properties.name)}</b><span>${n ? n + ' tài sản trong bộ lọc' : 'Chưa có tài sản trong bộ lọc'}</span>`; }, {sticky: true, className: 'am-tt am-tt-pv', direction: 'top', offset: [0, -8]});
             ly.on('mouseover', () => ly.setStyle({color: '#6f7fa8', weight: 1.4, fillColor: '#eef2fb', fillOpacity: .55}));
             ly.on('mouseout', () => pv.resetStyle(ly));
           }}).addTo(map);
      }
      [['QĐ. Hoàng Sa (Việt Nam)', [16.45, 112.05]], ['QĐ. Trường Sa (Việt Nam)', [9.9, 114.2]]].forEach(([t, p]) => L.marker(p, {interactive: false, icon: L.divIcon({className: 'am-isl', html: esc(t), iconSize: null})}).addTo(map));
      cluster = L.markerClusterGroup({maxClusterRadius: 34, showCoverageOnHover: false, spiderfyOnMaxZoom: true, disableClusteringAtZoom: 10,
        iconCreateFunction: c => { const n = c.getChildCount(), s = n < 10 ? 28 : n < 50 ? 34 : 40; return L.divIcon({className: 'am-cl', html: `<span>${n}</span>`, iconSize: [s, s]}); }}).addTo(map);
      plain = L.layerGroup().addTo(map); labels = L.layerGroup().addTo(map);
      map.on('zoomend moveend', drawLabels);
      new ResizeObserver(() => { map.invalidateSize(); if (pendingGo && !mapHidden()) { const g = pendingGo; pendingGo = null; go(...g); } }).observe(box);
      root._amMap = map; // để kiểm tra (console)
      ready = true; render(true);
    }).catch(() => { box.textContent = 'Không tải được thư viện bản đồ.'; });
  }

  /* ---------- Bộ lọc ---------- */
  function fillType() {
    const sel = $('[data-f="type"]'), ind = IND[S.ind];
    sel.innerHTML = `<option value="all">Tất cả</option>` + (ind ? Object.entries(ind.types).filter(([k]) => A.some(a => a.industry === S.ind && a.asset_type === k)).map(([k, [l]]) => `<option value="${k}">${esc(l)}</option>`).join('') : Object.entries(IND).map(([k, v]) => `<option value="__${k}" disabled>${esc(v.label)}</option>`).join(''));
    sel.value = S.type; $('.am-type').hidden = !ind;
    const ms = $('[data-f="metric"]'), mets = ind ? ind.metrics.filter(([k]) => A.some(a => a.industry === S.ind && metricOf(a, k))) : [];
    ms.innerHTML = mets.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('');
    if (!mets.some(([k]) => k === S.metric)) S.metric = mets[0]?.[0] || null;
    ms.value = S.metric || ''; $('.am-met').hidden = !mets.length;
    const attrOk = !!S.metric && S.metric !== 'license_years' && scope().some(a => fin(a.economic_ownership_pct) && metricOf(a, S.metric));
    $('.am-attr').hidden = !attrOk; if (!attrOk) S.attr = false;
    root.querySelectorAll('.am-attr button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.attr === '1') === S.attr)));
  }
  function coCandidates() {
    const b = baseScope(), q = S.q.trim().toLowerCase(), ids = [...new Set(b.map(a => a.company_id))];
    const hit = id => { if (!q) return true; const c = CO.get(id) || {}; return [c.ticker, c.name, c.short, ...(c.aliases || [])].some(x => String(x || '').toLowerCase().includes(q)) || b.some(a => a.company_id === id && [a.asset_name, ...(a.brands || [])].some(x => String(x || '').toLowerCase().includes(q))); };
    return ids.filter(hit).map(id => [id, b.filter(a => a.company_id === id).length]).sort((x, y) => (CO.get(x[0])?.ticker ? 0 : 1) - (CO.get(y[0])?.ticker ? 0 : 1) || y[1] - x[1]);
  }
  function fillCo() {
    chips.innerHTML = S.cos.map(id => `<span class="am-chip" style="--c:${coColor(id)}">${esc(coShort(id))}<button type="button" data-rm="${esc(id)}" aria-label="Bỏ ${esc(coShort(id))}">×</button></span>`).join('');
    const cand = coCandidates();
    list.innerHTML = (S.cos.length ? `<button type="button" class="am-co-all">Chọn lại toàn bộ doanh nghiệp</button>` : '') + (cand.length ? cand.map(([id, n]) => `<button type="button" class="am-co-it${S.cos.includes(id) ? ' on' : ''}" data-co="${esc(id)}"><b>${esc(CO.get(id)?.ticker || '')}</b><span>${esc(CO.get(id)?.name || id)}</span><em>${n}</em></button>`).join('') : '<p class="am-co-none">Không có doanh nghiệp khớp</p>');
  }
  const update = fit => { fillType(); fillCo(); render(fit); };
  root.querySelector('.am-bar1').addEventListener('click', e => { const b = e.target.closest('[data-ind]'); if (!b) return; root.querySelectorAll('.am-bar1 button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    S.ind = b.dataset.ind; S.type = 'all'; S.asset = null; S.focusCo = null; S.cos = S.cos.filter(id => baseScope().some(a => a.company_id === id)); update(true); });
  root.querySelector('.am-bar2').addEventListener('change', e => { const f = e.target.dataset.f; if (!f) return; S[f] = e.target.value; if (f !== 'metric') S.asset = null; update(f !== 'metric'); });
  root.querySelector('.am-attr').addEventListener('click', e => { const b = e.target.closest('[data-attr]'); if (!b) return; S.attr = b.dataset.attr === '1'; update(false); });
  $('.am-reset').addEventListener('click', () => { Object.assign(S, {ind: 'all', cos: [], region: 'all', type: 'all', metric: null, attr: false, asset: null, focusCo: null, q: ''}); input.value = '';
    root.querySelectorAll('.am-bar1 button').forEach(x => x.setAttribute('aria-selected', String(x.dataset.ind === 'all'))); $('[data-f="region"]').value = 'all'; update(true); });
  input.addEventListener('focus', () => { fillCo(); list.hidden = false; });
  input.addEventListener('input', () => { S.q = input.value; fillCo(); list.hidden = false; });
  input.addEventListener('keydown', e => { if (e.key === 'Escape') { list.hidden = true; input.blur(); } if (e.key === 'Enter') { const f = list.querySelector('.am-co-it'); if (f) f.click(); } });
  document.addEventListener('pointerdown', e => { if (!root.querySelector('.am-co').contains(e.target)) list.hidden = true; });
  list.addEventListener('click', e => {
    if (e.target.closest('.am-co-all')) { S.cos = []; S.asset = null; update(true); return; }
    const b = e.target.closest('[data-co]'); if (!b) return; const id = b.dataset.co;
    S.cos = S.cos.includes(id) ? S.cos.filter(x => x !== id) : [...S.cos, id]; S.asset = null; S.focusCo = null; S.q = ''; input.value = ''; update(true);
  });
  chips.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; S.cos = S.cos.filter(x => x !== b.dataset.rm); S.asset = null; update(true); });
  root.querySelector('.am-ctl').addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a || !ready) return;
    if (a === 'home') go(L.latLngBounds(VN), 6);
    if (a === 'full') { root.classList.toggle('am-full'); document.documentElement.classList.toggle('am-noscroll', root.classList.contains('am-full')); setTimeout(() => { map.invalidateSize(); fitTo(scope()); }, 60); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('am-full')) root.querySelector('[data-a="full"]').click(); });

  /* ---------- Chú giải ---------- */
  function legend(list) {
    const rows = [];
    if (S.cos.length > 1) S.cos.forEach(id => rows.push([coColor(id), coShort(id), IND[list.find(a => a.company_id === id)?.industry]?.shape || 'circle']));
    else if (S.ind === 'all') Object.entries(IND).forEach(([k, v]) => rows.push([v.color, `${v.label} (${list.filter(a => a.industry === k).length})`, v.shape]));
    else Object.entries(IND[S.ind].types).filter(([k]) => list.some(a => a.asset_type === k)).forEach(([k, [l, c]]) => rows.push([c, l, IND[S.ind].shape]));
    const sym = (c, s) => `<svg width="12" height="12" viewBox="0 0 12 12"><g fill="${c}" stroke="${c}">${s === 'circle' ? '<circle cx="6" cy="6" r="5"/>' : s === 'square' ? '<rect x="1.5" y="1.5" width="9" height="9"/>' : s === 'triangle' ? '<path d="M6 1 L11 10.5 L1 10.5Z"/>' : '<path d="M6 .5 L11.5 6 L6 11.5 L.5 6Z"/>'}</g></svg>`;
    const st = list.some(a => ['licensing', 'planned', 'construction'].includes(a.operational_status) || a.asset_type === 'project') ? '<span class="am-lg-st"><i class="h"></i>Đang xây, xin phép</span>' : '';
    const ex = list.some(a => ['expired', 'suspended'].includes(a.operational_status)) ? '<span class="am-lg-st"><i class="g"></i>Hết hạn, ngừng</span>' : '';
    const met = S.metric && S.ind !== 'all' ? `<p>Kích thước: ${esc(IND[S.ind].metrics.find(x => x[0] === S.metric)?.[1] || '')}${S.attr ? ' theo tỷ lệ sở hữu' : ''}; chỉ so trong cùng loại tài sản và đơn vị</p>` : '';
    leg.innerHTML = rows.map(([c, l, s]) => `<span>${sym(c, s)}${esc(l)}</span>`).join('') + st + ex + met;
  }

  /* ---------- Panel 3 cấp ---------- */
  const regionBars = list => { const n = RG.map(([k, l]) => [l, list.filter(a => a.region === k).length]), mx = Math.max(1, ...n.map(x => x[1]));
    return `<div class="am-rg">${n.map(([l, v]) => `<div><span>${l}</span><i style="width:${v / mx * 100}%"></i><b>${v}</b></div>`).join('')}</div>`; };
  // Tổng một chỉ tiêu theo đơn vị gốc (không cộng khác đơn vị); ghi số tài sản có số và các mốc thời điểm.
  function totals(list, k, attr) {
    const g = {}; list.forEach(a => { const m = metricOf(a, k, attr); if (!m) return; const x = (g[m.base] ||= {u: m.unit, f: m.f, v: 0, n: 0, as: new Set()}); if (m.f > x.f) { x.v = x.v * x.f / m.f; x.f = m.f; x.u = m.unit; } x.v += m.value * m.f / x.f; x.n++; if (m.as_of) x.as.add(String(m.as_of).slice(0, 4)); });
    return Object.values(g).map(x => `${nf(x.v)} ${esc(x.u)} <small>(${x.n}/${list.length} tài sản có số${x.as.size > 1 ? `; số tại các thời điểm ${[...x.as].sort().join(', ')}` : x.as.size ? `; ${[...x.as][0]}` : ''})</small>`);
  }
  function statBlock(list, ind) {
    if (!ind) return '';
    return ind.metrics.filter(([k]) => k !== 'license_years').map(([k, l]) => { const t = totals(list, k, S.attr); return t.length ? `<div class="am-kv"><span>${esc(l)}${S.attr ? ' (theo tỷ lệ sở hữu)' : ''}</span>${t.map(x => `<b>${x}</b>`).join('')}</div>` : ''; }).join('');
  }
  const rowMetric = a => { const ind = IND[a.industry], k = S.metric && S.ind === a.industry ? S.metric : ind.metrics[0][0]; return metricOf(a, k, S.attr && k !== 'license_years'); };
  function assetRows(list) {
    const vals = list.map(rowMetric), groups = {}; vals.forEach((m, i) => { if (m) { const g = list[i].asset_type + '|' + m.base; groups[g] = Math.max(groups[g] || 0, m.value * m.f); } });
    return `<ul class="am-list">${list.map((a, i) => { const m = vals[i], g = m && groups[a.asset_type + '|' + m.base], exp = a.metrics?.license_expiry?.value;
      return `<li><button type="button" data-asset="${esc(a.asset_id)}"><b>${esc(a.asset_name)}</b><span>${esc(a.province)}${a.district ? ' · ' + esc(a.district) : ''}${exp ? ` · hết hạn ${esc(String(exp).slice(0, 4))}` : ''}${STATUS[a.operational_status] && a.operational_status !== 'operating' ? ` · ${esc(STATUS[a.operational_status])}` : ''}</span>${m ? `<em>${fmtM(m)}</em><i class="am-mb"><s style="width:${g ? Math.max(3, m.value * m.f / g * 100) : 0}%"></s></i>` : ''}</button></li>`; }).join('')}</ul>`;
  }
  // 03/12/2026 người dùng: ô chọn doanh nghiệp nổi bật ở đầu panel; chọn xong panel hiện ngay nhà máy, mỏ, kho của doanh nghiệp đó.
  function picker() {
    const cos = coCandidates(), cur = S.cos.length === 1 ? S.cos[0] : '';
    const grp = {}; cos.forEach(([id, n]) => { const k = baseScope().find(a => a.company_id === id)?.industry || 'cement'; (grp[k] ||= []).push([id, n]); });
    const opt = ([id, n]) => `<option value="${esc(id)}"${id === cur ? ' selected' : ''}>${esc(CO.get(id)?.ticker ? CO.get(id).ticker + ' — ' + strip(CO.get(id).name) : coShort(id))} (${n})</option>`;
    return `<div class="am-pick"><label for="am-pick-sel">Chọn doanh nghiệp để xem nhà máy, mỏ, kho</label><select id="am-pick-sel" class="am-pick-sel">
      <option value=""${S.cos.length ? '' : ' selected'}>Tất cả doanh nghiệp (${cos.length})</option>${S.cos.length > 1 ? `<option value="__cmp" selected disabled>Đang so sánh: ${esc(S.cos.map(coShort).join(', '))}</option>` : ''}
      ${Object.keys(IND).filter(k => grp[k]).map(k => `<optgroup label="${esc(IND[k].label)}">${grp[k].map(opt).join('')}</optgroup>`).join('')}</select></div>`;
  }
  function panelRender() {
    if (S.asset) return panelAsset(A.find(a => a.asset_id === S.asset));
    const list = scope(), ind = IND[S.ind];
    if (!S.cos.length) {
      panel.innerHTML = picker() + `<header><small>${ind ? 'Nhóm ngành' : 'Toàn ngành'}</small><h4>${esc(ind ? ind.label : 'Vật liệu xây dựng')}</h4></header>
        <div class="am-kv am-kv2"><div><span>Tài sản đã thu thập</span><b>${list.length}</b></div><div><span>Doanh nghiệp</span><b>${new Set(list.map(a => a.company_id)).size}</b></div></div>
        ${S.ind === 'all' ? `<div class="am-kv">${Object.entries(IND).map(([k, v]) => `<span class="am-ind"><i style="background:${v.color}"></i>${esc(v.label)} <b>${list.filter(a => a.industry === k).length}</b> ${esc(v.unitLabel)}</span>`).join('')}</div>` : statBlock(list, ind)}
        <h5>Phân bố theo khu vực</h5>${regionBars(list)}
        <p class="am-note">Phạm vi là các tài sản đã thu thập có nguồn kiểm chứng, không đại diện cho toàn bộ ngành.</p>`;
      return;
    }
    panel.innerHTML = picker() + S.cos.map(id => { const own = list.filter(a => a.company_id === id), op = own.filter(a => a.operational_status === 'operating').length, inds = [...new Set(own.map(a => a.industry))];
      return `<section class="am-cosec${S.focusCo === id ? ' on' : ''}" style="--c:${S.cos.length > 1 ? coColor(id) : '#1D2678'}"><header><button type="button" class="am-coh" data-focus="${esc(id)}" title="Tô sáng và thu phóng tới tài sản"><b>${esc(coName(id))}</b></button><small>${own.length} tài sản đã thống kê · ${op} đang hoạt động</small></header>
        ${inds.map(k => statBlock(own.filter(a => a.industry === k), IND[k])).join('')}${assetRows(own)}</section>`; }).join('');
  }
  function panelAsset(a) {
    if (!a) { S.asset = null; return panelRender(); }
    const ind = IND[a.industry];
    const line = (l, v) => v == null || v === '' ? '' : `<div class="am-dl"><span>${esc(l)}</span><b>${v}</b></div>`;
    const met = Object.entries(a.metrics || {}).filter(([, m]) => m && m.value != null && m.value !== '').map(([k, m]) => line(MLABEL[k] || k, `${fin(m.value) ? nf(m.value) + ' ' + esc(m.unit || '') : esc(m.value)}${m.as_of ? ` <small>(${esc(m.as_of)})</small>` : ''}${m.note ? ` <small>${esc(m.note)}</small>` : ''}`)).join('');
    // Thanh thời hạn giấy phép (mỏ): từ ngày cấp đến ngày hết hạn, đánh dấu hôm nay.
    let tl = ''; const s0 = a.metrics?.license_start?.value, e0 = a.metrics?.license_expiry?.value;
    if (s0 && e0) { const ds = new Date(String(s0).length === 4 ? s0 + '-01-01' : s0), de = new Date(String(e0).length === 4 ? e0 + '-12-31' : e0), now = new Date();
      if (!isNaN(ds) && !isNaN(de) && de > ds) { const p = Math.min(100, Math.max(0, (now - ds) / (de - ds) * 100));
        tl = `<div class="am-tl"><span>${esc(String(s0))}</span><div><i style="width:${p}%"></i><s style="left:${p}%" title="Hôm nay"></s></div><span>${esc(String(e0))}</span></div>`; } }
    const srcs = [...new Set([a.source_document && `${a.source_document}${a.source_page ? ', ' + a.source_page : ''}`, ...Object.values(a.metrics || {}).map(m => m?.source_doc).filter(Boolean)].filter(Boolean))];
    panel.innerHTML = `<button type="button" class="am-back">← Danh sách tài sản</button>
      <header><small style="color:${ind.types[a.asset_type]?.[1] || ind.color}">${esc(ind.types[a.asset_type]?.[0] || ind.label)}</small><h4>${esc(a.asset_name)}</h4></header>
      ${line('Doanh nghiệp', `<button type="button" class="am-lnk" data-pick="${esc(a.company_id)}">${esc(coName(a.company_id))}</button>`)}
      ${a.legal_owner && a.legal_owner !== CO.get(a.company_id)?.name ? line('Chủ sở hữu pháp lý', esc(a.legal_owner)) : ''}${a.operator && a.operator !== a.legal_owner ? line('Đơn vị vận hành', esc(a.operator)) : ''}
      ${a.ultimate_parent ? line('Công ty mẹ cuối cùng', esc(a.ultimate_parent)) : ''}${fin(a.economic_ownership_pct) ? line('Tỷ lệ sở hữu kinh tế', nf(a.economic_ownership_pct, 1) + '%') : ''}
      ${line('Địa chỉ', esc([a.address, a.district, a.province].filter(Boolean).join(', ')) + (a.province_old && a.province_old !== a.province ? ` <small>(trước đây ${esc(a.province_old)})</small>` : ''))}
      ${line('Trạng thái', esc(STATUS[a.operational_status] || a.operational_status))}
      ${met}${tl}
      ${line('Vị trí trên bản đồ', esc(ACC[a.coordinate_accuracy] || ''))}
      <p class="am-note">Nguồn: ${esc(srcs.join('; ') || 'FinSuccess tổng hợp')}${a.reporting_date ? ` · số liệu tại ${esc(a.reporting_date)}` : ''}${a.last_verified ? ` · kiểm tra ${esc(a.last_verified)}` : ''}</p>`;
  }
  function openAsset(id, fly) {
    S.asset = id; const a = A.find(x => x.asset_id === id); panelRender(); markSel();
    if (fly && a && ready) go(L.latLngBounds([[a.latitude, a.longitude], [a.latitude, a.longitude]]).pad(.02), Math.max(map.getZoom(), 10));
  }
  panel.addEventListener('click', e => {
    if (e.target.closest('.am-back')) { S.asset = null; panelRender(); markSel(); return; }
    const as = e.target.closest('[data-asset]'); if (as) { openAsset(as.dataset.asset, true); return; }
    const pk = e.target.closest('[data-pick]'); if (pk) { const id = pk.dataset.pick; if (!S.cos.includes(id)) S.cos = [...S.cos, id]; S.asset = null; update(true); return; }
    const fc = e.target.closest('[data-focus]'); if (fc) { const id = fc.dataset.focus; S.focusCo = S.focusCo === id ? null : id; hlCo(S.focusCo); panelRender(); if (S.focusCo) fitTo(scope().filter(a => a.company_id === id)); }
  });
  panel.addEventListener('change', e => { if (!e.target.matches('.am-pick-sel')) return; const v = e.target.value; if (v === '__cmp') return;
    S.cos = v ? [v] : []; S.asset = null; S.focusCo = null; update(true); panel.scrollTop = 0; });
  panel.addEventListener('pointerover', e => { const b = e.target.closest('[data-asset]'); if (b) hl(b.dataset.asset, true); });
  panel.addEventListener('pointerout', e => { const b = e.target.closest('[data-asset]'); if (b && !b.contains(e.relatedTarget)) hl(b.dataset.asset, false); });

  $('.am-src').textContent = `Nguồn: ${D.source_note || 'Báo cáo thường niên, BCTC, giấy phép khai thác, website doanh nghiệp; FinSuccess tổng hợp'} · kiểm tra đến ${D.last_verified || D.built_at || ''}. Nguồn từng tài sản ở phần chi tiết.`;
  fillType(); fillCo(); panelRender(); legend(scope());
  setTimeout(initMap, 0);
  return root;
}
window.MatAssets = {draw, IND};
})();
