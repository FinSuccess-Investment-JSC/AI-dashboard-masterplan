/* Dầu khí · Tổng quan › 02 Hệ thống dầu: bản đồ hệ thống cung cấp dầu Việt Nam (06/12/2026, người dùng yêu cầu).
   Tái dùng khung của app/gas-map.js (Leaflet 1.9.4, nền GAS_BASE, lớp CSS .fb-gm-*, bố cục thanh lọc + bản đồ + thẻ chi tiết);
   dữ liệu: data/oil/oil-system.json (13 nhóm: oil_basins, oil_fields, offshore_facilities, crude_oil_terminals, refineries,
   product_terminals, oil_storage_facilities, distribution_hubs, oil_supply_routes, oil_projects, oil_trade_flows, oil_asset_metrics,
   oil_data_sources). Bể trầm tích đọc lại polygon của data/fertilizer/gas-system.json. Gắn vào #of-mt1-oilmap .of-body.
   Quy tắc: thiếu dữ liệu = null → "N/A"; vị trí gần đúng ghi rõ; tuyến tàu là đường cong nét đứt, chỉ đường ống thật mới nét liền. */
(() => {
'use strict';
const LEAF_JS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
const LEAF_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const load = (src, css) => new Promise((ok, no) => {
  if (css) { if (document.querySelector(`link[href="${src}"]`)) return ok(); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = src; l.onload = ok; l.onerror = no; document.head.append(l); return; }
  const ex = document.querySelector(`script[src="${src}"]`);
  if (ex) return window.L || ex.dataset.ok ? ok() : ex.addEventListener('load', ok);
  const s = document.createElement('script'); s.src = src; s.onload = () => { s.dataset.ok = '1'; ok(); }; s.onerror = no; document.head.append(s);
});

// Màu theo quy chuẩn thiết kế (spec 11/2026).
const COL = {field: '#B7791F', fpso: '#C2410C', refinery: '#2563EB', storage: '#7C3AED', port: '#EA580C', dist: '#15803D', export: '#15803D', future: '#94A3B8', basin: '#2938A8'};
const STATUS = {producing: 'Đang khai thác', operating: 'Đang vận hành', construction: 'Đang triển khai', developing: 'Đang phát triển', approved: 'Đã phê duyệt', preparing: 'Chuẩn bị đầu tư',
  planned: 'Quy hoạch', suspended: 'Tạm dừng', stopped: 'Đã dừng / ngừng khai thác', declining: 'Đang khai thác, sản lượng suy giảm', to_verify: 'Chưa xác minh trạng thái'};
const KIND = {field: 'Mỏ dầu / condensate', fpso: 'FPSO (xử lý, lưu trữ, xuất dầu)', fso: 'FSO (lưu trữ, xuất dầu)', platform: 'Giàn khai thác', buoy: 'Phao / điểm xuất dầu ngoài khơi', crude_term: 'Cảng / phao nhập dầu thô',
  refinery: 'Nhà máy lọc hóa dầu', port: 'Cảng xăng dầu', tank: 'Kho / tổng kho xăng dầu', dist: 'Trung tâm phân phối', project: 'Dự án mới / mở rộng', edge: 'Hướng nhập – xuất', gateway: 'Trade Gateway (nhập – xuất khẩu)'};
const CONN = {physical_pipeline: 'Đường ống thực tế', confirmed_supply_relationship: 'Quan hệ cung ứng đã xác nhận', documented_shipping_route: 'Tuyến tàu có tài liệu',
  schematic_supply_flow: 'Luồng cung ứng sơ đồ (không phải hành trình tàu thực tế)', planned_connection: 'Kết nối dự kiến'};
const VERIFIED_CONN = new Set(['physical_pipeline', 'confirmed_supply_relationship', 'documented_shipping_route']);
const MODE = {pipeline: 'Đường ống', tanker: 'Tàu chở dầu', road: 'Đường bộ', barge: 'Sà lan', mixed: 'Hỗn hợp', offshore: 'Kết nối ngoài khơi (cấu hình ống/phao chưa công bố)', gateway: 'Luồng cung ứng sơ đồ (chỉ hướng hàng hóa)'};
const COMMODITY = {crude: 'Dầu thô', condensate: 'Condensate', product: 'Xăng dầu thành phẩm', gasoline: 'Xăng', diesel: 'Diesel', jet: 'Jet A1', kerosene: 'Dầu hỏa', fo: 'Dầu FO', mixed: 'Nhiều loại'};
const VERIF = {verified: 'Đã đối chiếu nguồn', partial: 'Đối chiếu một phần', to_verify: 'Chưa đối chiếu đủ'};
const ACC = {exact: 'chính xác', approximate: 'gần đúng', approximate_basin: 'gần đúng cấp bể/lô', approximate_city: 'gần đúng cấp thành phố', schematic: 'sơ đồ', schematic_between_nodes: 'sơ đồ nối các nút'};
const FILTERS = [['all', 'Tất cả hệ thống'], ['cuulong', 'Bể Cửu Long'], ['ncs', 'Bể Nam Côn Sơn'], ['malay', 'Bể Malay – Thổ Chu'], ['import', 'Nhập khẩu dầu thô'], ['refining', 'Lọc hóa dầu'], ['depots', 'Kho cảng xăng dầu'], ['distribution', 'Phân phối'], ['projects', 'Dự án mới']];
const LAYERS = [['fields', '01 Mỏ dầu'], ['offshore', '02 FPSO / FSO'], ['flows', '03 Dầu thô nội địa'], ['refinery', '04 Lọc hóa dầu'], ['trade', '05 Xuất nhập khẩu'], ['storage', '06 Kho cảng'], ['distribution', '07 Phân phối'], ['projects', '08 Dự án mới']];
// Preset chế độ hiển thị (07/12/2026): mỗi preset bật một nhóm lớp; 'Bộ lọc nâng cao' giữ bộ lọc bể/lớp chi tiết.
const PRESETS = [['all', 'Tất cả', null], ['domestic', 'Hệ thống nội địa', ['fields', 'offshore', 'flows', 'refinery', 'storage']], ['trade', 'Xuất nhập khẩu', ['trade', 'refinery', 'offshore', 'storage']], ['dist', 'Phân phối xăng dầu', ['storage', 'distribution']]];
const BASIN_FILTER = {cuu_long: 'cuulong', nam_con_son: 'ncs', malay_tho_chu: 'malay'};
const ROUTE_LAYER = {field_to_facility: 'offshore', crude_domestic_to_refinery: 'flows', crude_export: 'trade', crude_import: 'trade', product_import: 'trade', product_pipeline: 'storage', product_logistics: 'storage', distribution: 'distribution', planned: 'projects'};

const ICON = {
  field: c => `<path d="M12 2 7 20h10L12 2z" fill="none" stroke="${c}" stroke-width="2"/><path d="M8.5 14h7M9.7 9.5h4.6" stroke="${c}" stroke-width="1.6"/><path d="M4 21h16" stroke="${c}" stroke-width="2"/>`,
  fieldCond: c => `<path d="M12 2 7 20h10L12 2z" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="3 2"/><path d="M4 21h16" stroke="${c}" stroke-width="2"/>`,
  fpso: c => `<path d="M2 14h20l-3 6H5z" fill="${c}"/><rect x="7" y="8" width="7" height="6" fill="${c}"/><path d="M16 14V5l-1.5 0M14 5h4" stroke="${c}" stroke-width="2" fill="none"/>`,
  fso: c => `<path d="M2 14h20l-3 6H5z" fill="${c}"/><path d="M8 14V9h8v5" stroke="${c}" stroke-width="2" fill="none"/>`,
  platform: c => `<rect x="4" y="8" width="16" height="5" fill="${c}"/><path d="M6 13v8M18 13v8M12 13v8M9 8V4h6v4" stroke="${c}" stroke-width="2" fill="none"/>`,
  buoy: c => `<circle cx="12" cy="12" r="8" fill="#fff" stroke="${c}" stroke-width="3"/><circle cx="12" cy="12" r="3" fill="${c}"/>`,
  crude_term: c => `<circle cx="12" cy="12" r="9" fill="#fff" stroke="${c}" stroke-width="2.4"/><path d="M12 6v10M8 16c0 2 8 2 8 0M9 9h6" stroke="${c}" stroke-width="2" fill="none"/>`,
  refinery: c => `<rect x="2.5" y="11" width="19" height="10" rx="1.5" fill="${c}"/><path d="M6 11V3h3v8M11 11V6h3v5M16 11V8h3v3" stroke="${c}" stroke-width="2" fill="none"/><circle cx="12" cy="16.2" r="2.8" fill="#fff"/>`,
  port: c => `<circle cx="12" cy="12" r="10" fill="${c}"/><path d="M12 5v10M8 9h8M6.5 13c.5 3 3 4.5 5.5 4.5s5-1.500 5.500-4.500" stroke="#fff" stroke-width="2" fill="none"/>`,
  tank: c => `<ellipse cx="12" cy="6" rx="8" ry="3" fill="${c}"/><path d="M4 6v11c0 1.7 3.6 3 8 3s8-1.3 8-3V6" fill="${c}" opacity=".85"/><ellipse cx="12" cy="6" rx="8" ry="3" fill="none" stroke="#fff" stroke-width="1.2"/>`,
  dist: c => `<circle cx="12" cy="12" r="8.5" fill="${c}"/><path d="M12 6v12M6 12h12" stroke="#fff" stroke-width="2.2"/>`,
  project: c => `<path d="M12 2.5 20.5 7.5v9L12 21.5 3.5 16.5v-9z" fill="#fff" stroke="${c}" stroke-width="2.4" stroke-dasharray="3.5 2.5"/><path d="M12 8v8M8 12h8" stroke="${c}" stroke-width="2"/>`,
  edge: c => `<path d="M3 12h14M12 5l8 7-8 7" stroke="${c}" stroke-width="3" fill="none"/>`
};
const SIZE = {refinery: 36, field: 18, fpso: 20, fso: 20, platform: 18, buoy: 17, crude_term: 19, port: 20, tank: 21, dist: 19, project: 21, edge: 22};
const COLOR = (k, a) => k === 'field' ? COL.field : k === 'fpso' || k === 'fso' || k === 'platform' || k === 'buoy' ? COL.fpso : k === 'refinery' ? COL.refinery : k === 'tank' ? COL.storage
  : k === 'port' || k === 'crude_term' ? COL.port : k === 'dist' ? COL.dist : COL.future;
const isLive = s => s === 'producing' || s === 'operating' || s === 'declining';

function build(host, D, GB) {
  if (!D) { host.innerHTML = '<p class="fb-na-p">N/A · chưa có dữ liệu hệ thống dầu (data/oil/oil-system.json).</p>'; return; }
  const card = document.createElement('div'); card.className = 'card fb-gm fb-om'; card.dataset.blockId = 'dau-khi-oil-map'; card.dataset.updateKind = 'static'; card.dataset.cadence = 'event';
  card.innerHTML = `<div class="chart-title">Bản đồ hệ thống cung cấp dầu Việt Nam</div>
    <div class="chart-sub">Mỏ dầu → lưu trữ ngoài khơi → vận chuyển dầu thô → lọc hóa dầu → kho cảng → phân phối xăng dầu. Kéo để di chuyển, cuộn hoặc nút +/− để phóng to; bấm một đối tượng để xem chi tiết và các kết nối đã xác minh.</div>
    <div class="fb-om-presets" role="group" aria-label="Chế độ hiển thị">${PRESETS.map(([k, t], i) => `<button type="button" data-p="${k}" aria-pressed="${i === 0}">${esc(t)}</button>`).join('')}</div>
    <details class="fb-om-adv"><summary>Bộ lọc nâng cao</summary>
    <div class="fb-gm-ctl"><div class="fb-gm-seg fb-gm-sys" role="group" aria-label="Lọc hệ thống dầu">${FILTERS.map(([k, t], i) => `<button type="button" data-v="${k}" aria-pressed="${i === 0}">${esc(t)}</button>`).join('')}</div></div>
    <div class="fb-om-layers" role="group" aria-label="Bật tắt từng lớp">${LAYERS.map(([k, t]) => `<label><input type="checkbox" data-layer="${k}" checked><span>${esc(t)}</span></label>`).join('')}</div>
    </details>
    <div class="fb-gm-wrap"><div class="fb-gm-map" role="application" aria-label="Bản đồ hệ thống dầu Việt Nam"><div class="fb-gm-loading">Đang tải bản đồ…</div></div>
      <div class="fb-om-btns"><button type="button" data-act="reset" title="Về khung nhìn ban đầu, bỏ lọc và bỏ chọn">Đặt lại</button><button type="button" data-act="full" title="Toàn màn hình" aria-pressed="false">Toàn màn hình</button></div>
      <div class="fb-om-legend open"><button type="button" class="fb-om-lgt" aria-expanded="true">Chú giải <i></i></button><div class="fb-om-lgb"></div></div>
      <aside class="fb-gm-side" aria-live="polite"></aside></div>
    <div class="fb-om-note">Mũi tên ở thẻ xuất nhập khẩu chỉ <b>hướng cung ứng</b>, không phải hành trình tàu thực tế; nét đứt = vận chuyển biển theo sơ đồ, nét liền = đường ống có thật. Vị trí ngoài khơi, vị trí thẻ và vị trí cấp thành phố là gần đúng.</div>
    <div class="pw-src">Nguồn: ${esc(D.meta && D.meta.source_note || 'Petrovietnam, Vietsovpetro, PVEP, PTSC, BSR, NSRP, Petrolimex, PVOIL, Bộ Công Thương, Hải quan Việt Nam')} (nguồn, ngày công bố và phạm vi ghi theo từng đối tượng, bấm để xem); nền bản đồ: Natural Earth 1:10m. ${esc(D.meta && D.meta.precision_note || '')}</div>`;
  host.append(card);
  Promise.all([load(LEAF_CSS, true), load(LEAF_JS), window.GAS_BASE ? null : load('../Phan-bon/app/gas-base.js?v=' + encodeURIComponent((D.meta && D.meta.updated) || ''))])
    .then(() => whenVisible(card.querySelector('.fb-gm-map'), () => draw(card, D, GB))).catch(e => { console.error(e); card.querySelector('.fb-gm-loading').textContent = 'Không tải được thư viện bản đồ (Leaflet, cdnjs).'; });
}
function whenVisible(el, fn) {
  if (el.clientWidth > 50) return fn();
  const ro = new ResizeObserver(() => { if (el.clientWidth > 50) { ro.disconnect(); fn(); } });
  ro.observe(el);
}

function draw(card, D, GB) {
  const L = window.L, box = card.querySelector('.fb-gm-map'), side = card.querySelector('.fb-gm-side'), wrap = card.querySelector('.fb-gm-wrap');
  box.innerHTML = '';
  const HOME = [[7.2, 102.6], [21.8, 112.6]];
  const map = L.map(box, {zoomSnap: 0.25, minZoom: 5, maxZoom: 12, attributionControl: false, worldCopyJump: false, zoomControl: true,
    maxBounds: [[3.5, 100.5], [25.5, 120.5]], maxBoundsViscosity: 0.8});
  map.fitBounds(HOME);
  L.control.attribution({prefix: false}).addAttribution('Natural Earth').addTo(map);
  L.geoJSON(window.GAS_BASE, {interactive: false, style: f => { const r = f.properties.role;
    return r === 'vn' || r === 'vn-isl' ? {color: '#9aa6c4', weight: 0.8, fillColor: '#ffffff', fillOpacity: 1} : {color: '#c6ccda', weight: 0.6, fillColor: '#eef0f5', fillOpacity: 1}; }}).addTo(map);
  [[16.45, 112.05, 'QĐ. Hoàng Sa (Việt Nam)'], [9.6, 114.3, 'QĐ. Trường Sa (Việt Nam)']].forEach(([la, lo, t]) => L.marker([la, lo], {interactive: false, icon: L.divIcon({className: 'fb-gm-isl', html: esc(t), iconSize: null})}).addTo(map));
  [[21.6, 104.2, 'VIỆT NAM'], [11.2, 109.9, 'BIỂN ĐÔNG']].forEach(([la, lo, t]) => L.marker([la, lo], {interactive: false, icon: L.divIcon({className: 'fb-gm-cty', html: t, iconSize: null})}).addTo(map));

  const num = v => Number.isFinite(v);
  const layers = [];            // {type:'basin'|'node'|'route', id, layer, obj, ...}
  const N = {};                 // id → bản ghi nút đã chuẩn hóa
  const ROUTES = [];
  const S = {sys: 'all', preset: 'all', sel: null, hl: new Set(), on: Object.fromEntries(LAYERS.map(([k]) => [k, true]))};

  // Bể trầm tích: polygon lấy từ hệ thống khí (đã xác minh), gắn id bể dầu.
  const gb = Object.fromEntries(((GB && GB.basins) || []).map(b => [b.id, b]));
  (D.oil_basins || []).forEach(b => {
    const g = b.poly || (gb[b.geometry_ref || b.id] || {}).poly; if (!g) return;
    const poly = L.polygon(g.map(([lo, la]) => [la, lo]), {color: COL.basin, weight: 1, opacity: .35, fillColor: COL.basin, fillOpacity: .07, dashArray: '3 4'}).addTo(map);
    poly.bindTooltip(esc(b.name), {permanent: true, direction: 'center', className: 'fb-gm-basin'});
    poly.on('click', ev => { L.DomEvent.stopPropagation(ev); show({...b, kind: 'basin'}); });
    layers.push({type: 'basin', id: b.id, layer: 'fields', obj: poly, filters: new Set([BASIN_FILTER[b.id] || b.id])});
  });

  // Nút: duyệt các nhóm tài sản.
  const GROUPS = [['oil_fields', 'field', 'fields'], ['offshore_facilities', null, 'offshore'], ['crude_oil_terminals', 'crude_term', 'flows'], ['refineries', 'refinery', 'refinery'],
    ['product_terminals', 'port', 'storage'], ['oil_storage_facilities', 'tank', 'storage'], ['distribution_hubs', 'dist', 'distribution'], ['oil_projects', 'project', 'projects']];
  const unlocated = [];
  GROUPS.forEach(([g, kind0, layer]) => (D[g] || []).forEach(a => {
    const kind = kind0 || ({fpso: 'fpso', fso: 'fso', platform: 'platform', buoy: 'buoy'}[a.asset_type] || 'platform');
    const o = {...a, kind, group: g, layer};
    N[a.id] = o;
    if ((!num(a.latitude) || !num(a.longitude)) && a.asset_ref && N[a.asset_ref] && num(N[a.asset_ref].latitude)) {   // dự án gắn vào tài sản đã có vị trí: đặt lệch nhẹ để tách ký hiệu
      const r = N[a.asset_ref]; o.latitude = a.latitude = r.latitude + 0.07; o.longitude = a.longitude = r.longitude + 0.09; o.location_accuracy = r.location_accuracy; o.display_offset = true;
    }
    if (!num(a.latitude) || !num(a.longitude)) { unlocated.push(o); return; }
    const sz = SIZE[kind] || 18, live = kind === 'project' ? a.status === 'operating' : true;
    const col = kind === 'project' && !live ? COL.future : COLOR(kind, a);
    const icon = kind === 'field' && /condensate/i.test(a.detail && a.detail.fluid_type || '') ? 'fieldCond' : kind;
    const rank = a.rank || ({refinery: 0, tank: 1, port: 1, crude_term: 1, field: 2, fpso: 2, fso: 2, dist: 2, project: 2, platform: 3, buoy: 3}[kind]);
    const tier = a.zoom || ({refinery: 1, tank: 2, port: 2, field: 2, fpso: 2, fso: 2, crude_term: 2, dist: 2, project: 2, platform: 3, buoy: 3}[kind]);
    const dim = a.status === 'suspended' || a.status === 'stopped' || a.status === 'planned' || a.status === 'to_verify';
    const comps = kind === 'refinery' && (a.detail && a.detail.components || []).length ? `<div class="fb-om-comp"><b>Công trình thành phần (không định vị):</b>${a.detail.components.map(c => `<span>${esc(c)}</span>`).join('')}</div>` : '';
    const big = kind === 'refinery' ? ' big' : '';
    const m = L.marker([a.latitude, a.longitude], {icon: L.divIcon({className: `fb-gm-ic fb-om-ic k-${kind}${live ? '' : ' fb-gm-fut'}${dim ? ' fb-om-dim' : ''}${big}`,
      html: `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" aria-hidden="true">${ICON[icon](col)}</svg><span class="fb-om-lab${big}" data-r="${rank}">${esc(a.short || a.name)}</span>${comps}`, iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2]}),
      zIndexOffset: kind === 'refinery' ? 1000 : kind === 'project' ? 300 : 0, keyboard: true, title: a.name}).addTo(map);
    m.bindTooltip(`<b>${esc(a.name)}</b><br>${esc(KIND[kind])} · ${esc(STATUS[a.status] || a.status || 'N/A')}${a.capacity != null ? `<br>${esc(capText(a))}` : ''}${a.location_accuracy && a.location_accuracy !== 'exact' ? `<br><i>Vị trí ${esc(ACC[a.location_accuracy] || a.location_accuracy)}</i>` : ''}`, {direction: 'top', offset: [0, -sz / 2], className: 'fb-gm-tip'});
    m.on('click', ev => { L.DomEvent.stopPropagation(ev); select(a.id); });
    const rec = {type: 'node', id: a.id, layer, obj: m, a: o, kind, rank, tier, sz, filters: new Set(a.filters || fil(a))};
    layers.push(rec); N[a.id].rec = rec;
  }));
  function fil(a) { const f = []; if (BASIN_FILTER[a.basin_id]) f.push(BASIN_FILTER[a.basin_id]); return f; }
  function capText(a) { return a.capacity == null ? 'N/A' : `${Number(a.capacity).toLocaleString('vi-VN')} ${a.capacity_unit || ''}${a.capacity_type ? ` (${a.capacity_type})` : ''}`; }

  // Luồng nhập – xuất ở rìa bản đồ → tuyến giả lập nối tới nút đích (chỉ khi nguồn nêu đích).
  // Trade Gateway Card (07/12/2026, người dùng): luồng nhập – xuất gộp theo đầu mối thành một thẻ nhỏ ngoài khơi + một mũi tên ngắn; không vẽ tuyến riêng từng quốc gia.
  // Vị trí thẻ chỉ là chỗ đặt gần đầu mối (sơ đồ), không phải vị trí tàu; thẻ chỉ ghi thị trường đã có nguồn trong database.
  const GWS = {};
  (D.oil_trade_flows || []).forEach(f => { const g = f.gateway; if (g && num(g.lat) && num(g.lon)) (GWS[g.group] = GWS[g.group] || {g, flows: []}).flows.push(f); });
  Object.entries(GWS).forEach(([grp, G]) => {
    const fl = G.flows, f0 = fl[0], imp = f0.direction !== 'export', id = 'gw_' + grp, prod = f0.commodity === 'product';
    const col = prod ? COL.storage : imp ? COL.field : COL.export;
    const seen = new Set(), srcAll = fl.flatMap(f => f.sources || []).filter(x => x.url && !seen.has(x.url) && seen.add(x.url));
    const o = {id, name: G.g.title, kind: 'gateway', group: 'oil_trade_flows', layer: 'trade', direction: f0.direction, commodity: f0.commodity, countries: fl.flatMap(f => f.countries || []), breakdown: fl.flatMap(f => f.breakdown || []),
      sources: srcAll, source_url: srcAll[0] && srcAll[0].url, source_date: srcAll[0] && srcAll[0].date, period: fl.map(f => f.period).find(Boolean), location_accuracy: 'schematic', latitude: G.g.lat, longitude: G.g.lon,
      note: [...new Set(fl.map(f => f.note).filter(Boolean))].join(' '), last_verified_at: D.meta && D.meta.updated};
    N[id] = o;
    const names = o.countries.filter(c => c.card).map(c => c.card);
    const m = L.marker([G.g.lat, G.g.lon], {icon: L.divIcon({className: 'fb-om-gwi', iconSize: [0, 0], html: `<div class="fb-om-gw" style="--c:${col}"><b>${esc(G.g.title)}</b>${names.length ? `<span>${names.map(esc).join(' · ')}</span>` : ''}</div>`}),
      zIndexOffset: 400, keyboard: true, title: G.g.title}).addTo(map);
    m.bindTooltip(`<b>${esc(G.g.title)}</b><br>${imp ? 'Nhập khẩu' : 'Xuất khẩu'} · ${esc(COMMODITY[f0.commodity] || '')}${o.period ? ' · ' + esc(o.period) : ''}<br><i>Bấm để xem thị trường, số liệu và nguồn</i>`, {direction: 'top', offset: [0, -14], className: 'fb-gm-tip'});
    m.on('click', ev => { L.DomEvent.stopPropagation(ev); select(id); });
    const rec = {type: 'node', id, layer: 'trade', obj: m, a: o, kind: 'gateway', rank: -1, tier: 1, sz: 30, filters: new Set(fl.flatMap(f => f.filters || ['import']))};
    layers.push(rec); o.rec = rec;
    const targets = [...new Set(fl.flatMap(f => f.target_ids || []))], conn = fl.some(f => f.connection_type === 'confirmed_supply_relationship') ? 'confirmed_supply_relationship' : 'schematic_supply_flow';
    const base = {origin_id: id, transport_mode: 'gateway', commodity_type: f0.commodity, connection_type: conn, geometry_accuracy: 'schematic', operational_status: 'operating', flow_class: prod ? 'product_import' : imp ? 'crude_import' : 'crude_export',
      filters: [...rec.filters], sources: srcAll, source_url: o.source_url, source_date: o.source_date, gateway: true, col, label: G.g.title, note: 'Mũi tên chỉ hướng cung ứng, không phải hành trình tàu.'};
    if (targets.length) targets.forEach(t => ROUTES.push({...base, route_id: 'rt_' + id + '_' + t, destination_id: t}));
    else if (G.g.arrow) { const a = G.g.arrow; ROUTES.push({...base, route_id: 'rt_' + id + '_arrow', destination_id: null, geometry: [[a.from[1], a.from[0]], [a.to[1], a.to[0]]], connection_type: 'schematic_supply_flow'}); }
  });
  (D.oil_supply_routes || []).forEach(r => ROUTES.push(r));

  // Tuyến.
  const arrowLayer = L.layerGroup().addTo(map);
  const colorOf = r => r.col || r.connection_type === 'planned_connection' || r.operational_status === 'planned' ? COL.future : r.commodity_type === 'product' || /product|gasoline|diesel|jet|kerosene|fo/.test(r.commodity_type || '') ? COL.storage : COL.field;
  const dashOf = r => r.gateway ? '5 4' : r.connection_type === 'physical_pipeline' && r.operational_status !== 'planned' ? null : r.connection_type === 'planned_connection' || r.operational_status === 'planned' ? '3 7' : '9 7';
  const pos = id => { const n = N[id]; return n && num(n.latitude) ? [n.latitude, n.longitude] : null; };
  function curve(a, b, bend) {
    const dx = b[1] - a[1], dy = b[0] - a[0], c = [(a[0] + b[0]) / 2 + (-dx) * bend, (a[1] + b[1]) / 2 + dy * bend], pts = [];
    for (let i = 0; i <= 28; i++) { const t = i / 28, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
    return pts;
  }
  ROUTES.forEach((r, i) => {
    const a = pos(r.origin_id), b = pos(r.destination_id);
    let ll = Array.isArray(r.geometry) && r.geometry.length > 1 ? r.geometry.map(([lo, la]) => [la, lo]) : a && b ? (r.transport_mode === 'tanker' || r.curved ? curve(a, b, r.bend != null ? r.bend : .16) : [a, b]) : null;
    if (!ll) return;                      // thiếu tọa độ → không vẽ (không bịa tuyến)
    const col = colorOf(r), layer = r.layer || ROUTE_LAYER[r.flow_class] || 'flows';
    const halo = L.polyline(ll, {color: '#fff', weight: 6, opacity: .85, interactive: false}).addTo(map);
    const line = L.polyline(ll, {color: col, weight: r.connection_type === 'physical_pipeline' ? 3.4 : 2.4, opacity: 1, dashArray: dashOf(r), lineCap: 'round'}).addTo(map);
    line.bindTooltip(`<b>${esc(r.label || r.name || routeName(r))}</b><br>${esc(CONN[r.connection_type] || '')}`, {sticky: true, className: 'fb-gm-tip'});
    line.on('click', ev => { L.DomEvent.stopPropagation(ev); select(r.route_id || 'r' + i, true); });
    const rec = {type: 'route', id: r.route_id || 'r' + i, layer, obj: line, halo, r, col, filters: new Set(r.filters || []), dash: dashOf(r), w: r.connection_type === 'physical_pipeline' ? 3.4 : 2.4};
    layers.push(rec);
  });
  function routeName(r) { const f = id => (N[id] && (N[id].short || N[id].name)) || id; return `${f(r.origin_id)} → ${f(r.destination_id)}`; }
  // Tập tuyến/nút lân cận theo hướng trên – dưới, chỉ đi qua kết nối đã xác minh.
  const ROUTE_BY = Object.fromEntries(layers.filter(l => l.type === 'route').map(l => [l.id, l]));
  function chain(id) {
    const hl = new Set([id]), vr = layers.filter(l => l.type === 'route' && VERIFIED_CONN.has(l.r.connection_type));
    const walk = (dir) => { const q = [id], seen = new Set([id]);
      while (q.length) { const cur = q.shift(); vr.forEach(l => { const from = dir === 'up' ? l.r.destination_id : l.r.origin_id, to = dir === 'up' ? l.r.origin_id : l.r.destination_id;
        if (from === cur) { hl.add(l.id); hl.add(to); if (!seen.has(to)) { seen.add(to); q.push(to); } } }); } };
    walk('up'); walk('down'); return hl;
  }

  function drawArrows() {
    arrowLayer.clearLayers();
    const z = map.getZoom(), every = z >= 8 ? 80 : z >= 7 ? 120 : 170;
    layers.filter(l => l.type === 'route' && l.shown && l.r.connection_type !== 'planned_connection').forEach(l => {
      if (l.r.gateway) { const q = l.obj.getLatLngs(), a = map.latLngToLayerPoint(q[0]), b = map.latLngToLayerPoint(q[q.length - 1]), x = a.x + (b.x - a.x) * .78, y = a.y + (b.y - a.y) * .78, ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        arrowLayer.addLayer(L.marker(map.layerPointToLatLng([x, y]), {interactive: false, keyboard: false, opacity: l.dimmed ? .15 : 1, icon: L.divIcon({className: 'fb-gm-arrow', iconSize: [14, 14], iconAnchor: [7, 7],
          html: `<svg viewBox="0 0 10 10" width="14" height="14" style="transform:rotate(${ang}deg)"><path d="M1 1 9 5 1 9z" fill="${l.col}"/></svg>`})})); return; }
      const pts = l.obj.getLatLngs().map(x => map.latLngToLayerPoint(x)); let acc = every / 2;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], len = a.distanceTo(b);
        while (acc < len) { const t = acc / len, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
          const m = L.marker(map.layerPointToLatLng([x, y]), {interactive: false, keyboard: false, opacity: l.dimmed ? .15 : 1, icon: L.divIcon({className: 'fb-gm-arrow', iconSize: [10, 10], iconAnchor: [5, 5],
            html: `<svg viewBox="0 0 10 10" style="transform:rotate(${ang}deg)"><path d="M1 1 9 5 1 9z" fill="${l.col}"/></svg>`})}); arrowLayer.addLayer(m); acc += every; }
        acc -= len;
      }
    });
  }

  // Hiển thị: lớp bật/tắt + bộ lọc + chọn.
  const filterHit = l => S.sys === 'all' || l.filters.has(S.sys);
  function apply() {
    layers.forEach(l => {
      const shown = S.on[l.layer] !== false;
      if (shown !== !!l.shown) { l.shown = shown; [l.obj, l.halo].forEach(x => x && (shown ? x.addTo(map) : map.removeLayer(x))); }
      if (!shown) return;
      const v = S.sel ? S.hl.has(l.id) : filterHit(l); l.dimmed = !v;
      if (l.type === 'route') { l.obj.setStyle({opacity: v ? 1 : .1, weight: l.w + (S.sel && v ? 1.4 : 0)}); l.halo.setStyle({opacity: v ? .85 : 0}); }
      else if (l.type === 'basin') l.obj.setStyle({opacity: v ? .35 : .1, fillOpacity: v ? .07 : .02});
      else { l.obj.setOpacity(v ? 1 : .16); const e = l.obj.getElement(); if (e) { e.classList.toggle('fb-om-sel', S.sel === l.id); e.classList.toggle('fb-om-off', !v); } }
    });
    drawArrows(); declutter(); projectList();
  }

  // Mật độ theo mức zoom + chống chồng nhãn.
  const tierNow = () => { const z = map.getZoom(); return z >= 8 ? 3 : z >= 6.75 ? 2 : 1; };
  function declutter() {
    const t = tierNow(); box.dataset.z = t; box.classList.toggle('deep', map.getZoom() >= 9);
    const nodes = layers.filter(l => l.type === 'node' && l.shown).sort((a, b) => (a.rank - b.rank) || (a.dimmed - b.dimmed));
    const placed = [], hit = (r, s) => s.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
    nodes.forEach(l => {
      const e = l.obj.getElement(); if (!e) return;
      const focus = S.sel && S.hl.has(l.id);
      const vis = focus || l.tier <= t; e.style.display = vis ? '' : 'none'; if (!vis) return;
      const p = map.latLngToContainerPoint(l.obj.getLatLng());
      if (l.kind === 'gateway') { const g = e.firstElementChild, gw = (g && g.offsetWidth) || 190, gh = (g && g.offsetHeight) || 44; placed.push([p.x - gw / 2, p.y - gh / 2, p.x + gw / 2, p.y + gh / 2]); return; }   // thẻ gateway xếp trước: nhãn khác tránh thẻ
      const h = l.sz / 2, ib = [p.x - h, p.y - h, p.x + h, p.y + h];
      placed.push(ib);
      const lab = e.querySelector('.fb-om-lab'); if (!lab) return;
      lab.classList.remove('lh', 'lf');
      if ((l.dimmed && !focus) || (l.rank > t && !focus)) { lab.classList.add('lh'); return; }   // mức zoom thấp chỉ ghi tên công trình quan trọng
      const w = (lab.textContent.length * (l.kind === 'refinery' ? 7.4 : 6.3)) + 6, hh = 14;
      const R = [p.x + h + 3, p.y - hh / 2, p.x + h + 3 + w, p.y + hh / 2], Lf = [p.x - h - 3 - w, p.y - hh / 2, p.x - h - 3, p.y + hh / 2], pref = l.a && l.a.label_side === 'left' ? [[Lf, true], [R, false]] : [[R, false], [Lf, true]];
      const ok = pref.find(([b]) => !hit(b, placed));
      if (ok) { placed.push(ok[0]); if (ok[1]) lab.classList.add('lf'); } else lab.classList.add('lh');
    });
  }

  function select(id, isRoute) {
    S.sel = id; S.hl = chain(id);
    if (isRoute) { const l = ROUTE_BY[id]; if (l) { S.hl.add(l.r.origin_id); S.hl.add(l.r.destination_id); } }
    apply(); show(isRoute ? {...ROUTE_BY[id].r, kind: 'route'} : N[id]);
  }
  function clearSel() { if (!S.sel) return; S.sel = null; S.hl = new Set(); apply(); side.classList.remove('open'); projectList(); }
  map.on('click', clearSel);

  // Điều khiển: preset (Tất cả | Hệ thống nội địa | Xuất nhập khẩu | Phân phối xăng dầu) + bộ lọc nâng cao thu gọn được (bể, lớp).
  const ctl = card.querySelector('.fb-gm-ctl'), pbar = card.querySelector('.fb-om-presets');
  const markPreset = k => { S.preset = k; pbar.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.p === k))); };
  const syncLayerBoxes = () => card.querySelectorAll('.fb-om-layers input').forEach(c => { c.checked = S.on[c.dataset.layer] !== false; });
  const resetSys = () => ctl.querySelectorAll('button').forEach((x, i) => x.setAttribute('aria-pressed', String(i === 0)));
  pbar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const pr = PRESETS.find(x => x[0] === b.dataset.p); if (!pr) return;
    markPreset(pr[0]); S.sys = 'all'; resetSys(); LAYERS.forEach(([k]) => { S.on[k] = !pr[2] || pr[2].includes(k); }); syncLayerBoxes();
    S.sel = null; S.hl = new Set(); side.classList.remove('open'); apply(); fit();
  });
  ctl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    ctl.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    markPreset(null); S.sys = b.dataset.v; S.sel = null; S.hl = new Set(); side.classList.remove('open'); apply(); fit();
  });
  card.querySelector('.fb-om-layers').addEventListener('change', e => { const c = e.target.closest('input[data-layer]'); if (!c) return; markPreset(null); S.on[c.dataset.layer] = c.checked; if (S.sel && !c.checked) { S.sel = null; S.hl = new Set(); side.classList.remove('open'); } apply(); });
  const fit = () => {
    if (S.sys === 'all') {
      const vis = []; if (S.preset && S.preset !== 'all') layers.forEach(l => { if (l.shown && l.type === 'node') vis.push(l.obj.getLatLng()); });
      if (vis.length > 1) map.flyToBounds(L.latLngBounds(vis).pad(.12), {duration: .5, maxZoom: 8.5}); else map.flyToBounds(HOME, {duration: .5});
      return;
    }
    const pts = [];
    layers.forEach(l => { if (!l.shown || !l.filters.has(S.sys)) return; if (l.type === 'node') pts.push(l.obj.getLatLng()); else if (l.type === 'route') pts.push(...l.obj.getLatLngs()); else if (l.type === 'basin') pts.push(...l.obj.getLatLngs()[0]); });
    if (pts.length > 1) map.flyToBounds(L.latLngBounds(pts).pad(.12), {duration: .5, maxZoom: 9.5}); else if (pts.length === 1) map.flyTo(pts[0], 8, {duration: .5});
  };
  const full = card.querySelector('[data-act="full"]');
  card.querySelector('.fb-om-btns').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'reset') { S.sys = 'all'; S.sel = null; S.hl = new Set(); LAYERS.forEach(([k]) => S.on[k] = true); syncLayerBoxes(); markPreset('all');
      resetSys(); side.classList.remove('open'); apply(); map.flyToBounds(HOME, {duration: .5}); }
    else { const on = !wrap.classList.contains('fs'); wrap.classList.toggle('fs', on); card.classList.toggle('fb-om-fs', on); full.setAttribute('aria-pressed', String(on)); full.textContent = on ? 'Thoát toàn màn hình' : 'Toàn màn hình';
      if (on && wrap.requestFullscreen) wrap.requestFullscreen().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
      setTimeout(() => { map.invalidateSize(); declutter(); }, 120); }
  });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && wrap.classList.contains('fs')) { wrap.classList.remove('fs'); card.classList.remove('fb-om-fs'); full.setAttribute('aria-pressed', 'false'); full.textContent = 'Toàn màn hình'; setTimeout(() => { map.invalidateSize(); declutter(); }, 120); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && wrap.classList.contains('fs') && !document.fullscreenElement) full.click(); });

  // Thẻ chi tiết.
  const na = v => v == null || v === '' || (Array.isArray(v) && !v.length) ? '<span class="fb-gm-na">N/A</span>' : Array.isArray(v) ? v.map(esc).join('<br>') : esc(v);
  const nm = id => (N[id] && N[id].name) || id;
  const dt = (o, k) => (o.detail && o.detail[k]) != null ? o.detail[k] : null;
  const dateOf = o => o.source_date ? ` · ${o.source_date}` : '';
  const ROWS = {
    field: o => [['Tên mỏ', o.name], ['Bể trầm tích', dt(o, 'basin_name')], ['Lô dầu khí', dt(o, 'block')], ['Đơn vị điều hành', o.operator], ['Các bên tham gia và tỷ lệ', dt(o, 'partners')], ['Năm bắt đầu khai thác', o.commissioning_date],
      ['Loại dầu', dt(o, 'fluid_type')], ['Sản lượng gần nhất', dt(o, 'output_latest')], ['Kỳ dữ liệu sản lượng', dt(o, 'output_period') || o.data_period], ['Hệ thống lưu trữ, xử lý, xuất dầu', dt(o, 'handling_system')], ['Trạng thái', STATUS[o.status] || o.status]],
    offshore: o => [['Tên công trình', o.name], ['Loại công trình', KIND[o.kind]], ['Mỏ / cụm mỏ phục vụ', dt(o, 'served_fields')], ['Chủ sở hữu', o.owner], ['Đơn vị vận hành', o.operator], ['Sức chứa dầu (bbl)', dt(o, 'storage_bbl')],
      ['Công suất xử lý dầu (bbl/ngày)', dt(o, 'processing_bpd')], ['Năm vận hành', o.commissioning_date], ['Trạng thái', STATUS[o.status] || o.status]],
    refinery: o => [['Địa điểm', dt(o, 'province')], ['Công suất thiết kế', dt(o, 'design_capacity') || (o.capacity != null ? capText(o) : null)], ['Công suất mục tiêu sau nâng cấp', dt(o, 'target_capacity')],
      ['Công suất vận hành gần nhất', dt(o, 'operating_rate')], ['Sản lượng chế biến dầu thô', dt(o, 'crude_throughput')], ['Sản lượng thành phẩm', dt(o, 'product_output')], ['Kỳ dữ liệu', o.data_period],
      ['Nguồn cung nguyên liệu', dt(o, 'feedstock')], ['Sức chứa dầu thô', dt(o, 'crude_storage')], ['Sức chứa thành phẩm', dt(o, 'product_storage')], ['Tình trạng bảo dưỡng', dt(o, 'maintenance')],
      ['Dự án nâng cấp công suất', dt(o, 'upgrade')], ['Sản phẩm chính', dt(o, 'products')], ['Đơn vị vận hành', o.operator], ['Trạng thái', STATUS[o.status] || o.status]],
    storage: o => [['Tên kho', o.name], ['Địa điểm', dt(o, 'location')], ['Chủ sở hữu', o.owner], ['Đơn vị vận hành', o.operator], ['Loại kho', dt(o, 'storage_type')], ['Tổng sức chứa (m³)', dt(o, 'capacity_m3') != null ? dt(o, 'capacity_m3') : (o.capacity_unit === 'm³' ? capText(o) : null)],
      ['Loại sản phẩm lưu trữ', dt(o, 'products')], ['Năng lực tiếp nhận tàu (DWT)', dt(o, 'vessel_dwt')], ['Phương thức xuất nhập hàng', dt(o, 'handling')], ['Sản lượng thông qua', dt(o, 'throughput')], ['Kỳ dữ liệu', o.data_period], ['Trạng thái', STATUS[o.status] || o.status]],
    crude_term: o => [['Tên', o.name], ['Loại', KIND[o.kind]], ['Phục vụ', dt(o, 'serves')], ['Đơn vị vận hành', o.operator], ['Năng lực tiếp nhận tàu (DWT)', dt(o, 'vessel_dwt')], ['Đường ống nối bờ', dt(o, 'pipeline')], ['Trạng thái', STATUS[o.status] || o.status]],
    dist: o => [['Tên', o.name], ['Địa điểm', dt(o, 'location')], ['Nhóm doanh nghiệp', o.owner], ['Vai trò', dt(o, 'role')], ['Đầu ra phục vụ', dt(o, 'end_use')], ['Trạng thái', STATUS[o.status] || o.status]],
    project: o => [['Tên dự án', o.name], ['Chủ đầu tư', o.owner || o.operator], ['Tổng mức đầu tư', dt(o, 'investment')], ['Công suất bổ sung', dt(o, 'added_capacity') || (o.capacity != null ? capText(o) : null)], ['Trạng thái triển khai', STATUS[o.status] || o.status],
      ['Mốc tiến độ gần nhất', dt(o, 'latest_milestone')], ['First Oil / COD (dự kiến hoặc thực tế)', o.commissioning_date], ['Ngày công bố', dt(o, 'announced')]],
    gateway: o => [['Hướng', o.direction === 'export' ? 'Xuất khẩu' : 'Nhập khẩu'], ['Hàng hóa', COMMODITY[o.commodity]], ['Kỳ dữ liệu', o.period], ['Ghi chú', o.note]]
  };
  const rowsFor = o => o.kind === 'project' ? ROWS.project(o) : (ROWS[o.kind === 'fpso' || o.kind === 'fso' || o.kind === 'platform' || o.kind === 'buoy' ? 'offshore' : o.kind === 'port' || o.kind === 'tank' ? 'storage' : o.kind] || ROWS.storage)(o);
  const srcs = o => (o.sources && o.sources.length ? o.sources : (o.source_url ? [{title: o.source_title || o.source_url, url: o.source_url, date: o.source_date, scope: o.data_period}] : []))
    .map(s => `<li>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a>` : esc(s.title)}${s.date ? ` · ${esc(s.date)}` : ''}${s.scope ? ` · ${esc(s.scope)}` : ''}</li>`).join('');
  function show(o) {
    let html;
    if (o.kind === 'basin') html = `<div class="fb-gm-k">Bể trầm tích</div><h4>${esc(o.name)}</h4><dl><dt>Loại</dt><dd>Bể trầm tích dầu khí</dd><dt>Ghi chú</dt><dd>${na(o.note)}</dd></dl>`;
    else if (o.kind === 'route') {
      const rows = [['Từ', nm(o.origin_id)], ['Đến', nm(o.destination_id)], ['Loại kết nối', CONN[o.connection_type]], ['Phương thức', MODE[o.transport_mode] || o.transport_mode], ['Hàng hóa', COMMODITY[o.commodity_type] || o.commodity_type],
        ['Độ chính xác hình học', ACC[o.geometry_accuracy] || o.geometry_accuracy], ['Trạng thái', STATUS[o.operational_status] || o.operational_status], ['Ghi chú', o.note]];
      html = `<div class="fb-gm-k">Kết nối</div><h4>${esc(o.label || o.name || routeName(o))}</h4><dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${na(v)}</dd>`).join('')}</dl>
        ${o.connection_type === 'schematic_supply_flow' || o.connection_type === 'documented_shipping_route' ? '<p class="fb-gm-warn">Luồng cung ứng sơ đồ, không phải hành trình tàu thực tế.</p>' : ''}
        ${srcs(o) ? `<div class="fb-gm-src"><b>Nguồn dữ liệu</b><ul>${srcs(o)}</ul></div>` : '<p class="fb-gm-na">Chưa có nguồn</p>'}`;
    } else {
      const rows = rowsFor(o), conns = layers.filter(l => l.type === 'route' && (l.r.origin_id === o.id || l.r.destination_id === o.id) && VERIFIED_CONN.has(l.r.connection_type));
      const countries = o.kind === 'gateway' && (o.countries || []).length ? `<div class="fb-om-cty"><b>Quốc gia / thị trường theo số liệu công bố</b><table>${o.countries.map(c => `<tr><td>${esc(c.name)}</td><td>${c.volume != null ? esc(Number(c.volume).toLocaleString('vi-VN')) + ' ' + esc(c.unit || '') : 'N/A'}</td><td>${esc(c.period || '')}</td></tr>`).join('')}</table></div>` : '';
      const brk = o.kind === 'gateway' && (o.breakdown || []).length ? `<div class="fb-om-cty"><b>Cơ cấu sản phẩm theo số liệu công bố</b><table>${o.breakdown.map(c => `<tr><td>${esc(c.name)}</td><td>${c.volume != null ? esc(Number(c.volume).toLocaleString('vi-VN')) + ' ' + esc(c.unit || '') : esc(c.unit || 'N/A')}</td><td>${esc(c.period || '')}</td></tr>`).join('')}</table></div>` : '';
      const mets = (D.oil_asset_metrics || []).filter(m => m.asset_id === o.id); const metH = mets.length ? `<div class="fb-om-cty"><b>Số liệu gần nhất</b><table>${mets.map(m => `<tr><td>${esc(m.metric)}${m.note ? `<br><small>${esc(m.note)}</small>` : ''}</td><td>${esc(Number(m.value).toLocaleString('vi-VN'))} ${esc(m.unit || '')}</td><td>${esc(m.period || '')}</td></tr>`).join('')}</table></div>` : '';
      html = `<button type="button" class="fb-gm-x" aria-label="Đóng">×</button><div class="fb-gm-k">${esc(KIND[o.kind] || '')}</div><h4>${esc(o.name)}</h4>
        ${o.verification && o.verification !== 'verified' ? `<p class="fb-gm-warn">${esc(VERIF[o.verification] || '')}: ô N/A là chưa tìm thấy nguồn công bố.</p>` : ''}
        <dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${na(v)}</dd>`).join('')}</dl>${countries}${brk}${metH}
        ${conns.length ? `<p class="fb-gm-note"><b>Kết nối đã xác minh:</b> ${conns.map(l => esc(routeName(l.r))).join(' · ')}</p>` : '<p class="fb-gm-note">Chưa có kết nối nào được xác minh bằng tài liệu.</p>'}
        ${o.note ? `<p class="fb-gm-note">${esc(o.note)}</p>` : ''}
        <p class="fb-gm-prec">Độ chính xác vị trí: ${esc(ACC[o.location_accuracy] || o.location_accuracy || 'gần đúng')}${o.last_verified_at ? ` · kiểm tra ${esc(o.last_verified_at)}` : ''}${dateOf(o) ? ' · nguồn ' + esc(o.source_date) : ''}</p>
        ${srcs(o) ? `<div class="fb-gm-src"><b>Nguồn dữ liệu</b><ul>${srcs(o)}</ul></div>` : '<p class="fb-gm-na">Chưa có nguồn</p>'}`;
    }
    if (!html.includes('fb-gm-x')) html = `<button type="button" class="fb-gm-x" aria-label="Đóng">×</button>` + html;
    side.innerHTML = html; side.classList.add('open'); side.scrollTop = 0;
    side.querySelector('.fb-gm-x').addEventListener('click', () => { side.classList.remove('open'); clearSel(); });
  }
  // Đối tượng chưa có vị trí xác minh: không vẽ lên bản đồ, liệt kê khi chọn bộ lọc tương ứng.
  function projectList() {
    if (S.sel || S.sys === 'all') return;
    const un = unlocated.filter(u => (u.filters || []).includes(S.sys) && S.on[u.layer] !== false); if (!un.length) return;
    side.innerHTML = `<button type="button" class="fb-gm-x" aria-label="Đóng">×</button><div class="fb-gm-k">Chưa có vị trí xác minh</div><h4>Không vẽ lên bản đồ (${un.length})</h4>
      ${un.map(u => `<div class="fb-gm-sup"><i style="background:${COLOR(u.kind === 'project' ? 'project' : u.kind) }"></i><b>${esc(u.name)}</b><span>${esc(KIND[u.kind] || '')} · ${esc(STATUS[u.status] || u.status || 'N/A')}${u.operator ? ' · ' + esc(u.operator) : ''}${u.commissioning_date ? ' · ' + esc(u.commissioning_date) : ''}${(u.sources && u.sources[0]) ? ` · <a href="${esc(u.sources[0].url)}" target="_blank" rel="noopener">nguồn</a>` : ''}${u.note ? `<br><small>${esc(u.note)}</small>` : ''}</span></div>`).join('')}`;
    side.classList.add('open'); side.querySelector('.fb-gm-x').addEventListener('click', () => side.classList.remove('open'));
  }

  // Chú giải (thu gọn được).
  const sw = (svg, t) => `<span><svg viewBox="0 0 24 24" width="16" height="16">${svg}</svg>${t}</span>`;
  const ln = (c, d, t, w) => `<span><svg viewBox="0 0 34 8" width="34" height="8"><path d="M1 4h32" stroke="${c}" stroke-width="${w || 3}" ${d ? `stroke-dasharray="${d}"` : ''}/></svg>${t}</span>`;
  const grp = (t, items) => `<div class="fb-om-lg"><b>${t}</b>${items.join('')}</div>`;
  const gsw = (c, t) => `<span><i class="fb-om-gwsw" style="--c:${c}"></i>${t}</span>`;
  const offs = [ICON.fpso, ICON.fso, ICON.platform, ICON.buoy].map(f => `<svg viewBox="0 0 24 24" width="15" height="15">${f(COL.fpso)}</svg>`).join('');
  card.querySelector('.fb-om-lgb').innerHTML = [
    grp('Thượng nguồn', [sw(ICON.field(COL.field), 'Mỏ dầu'), sw(ICON.fieldCond(COL.field), 'Mỏ condensate'), `<span>${offs}FPSO · FSO · giàn · phao</span>`]),
    grp('Lọc hóa dầu', [sw(ICON.refinery(COL.refinery), 'Nhà máy lọc hóa dầu'), sw(ICON.crude_term(COL.port), 'Phao nhập dầu thô')]),
    grp('Kho cảng và phân phối', [sw(ICON.port(COL.port), 'Cảng xăng dầu'), sw(ICON.tank(COL.storage), 'Kho / tổng kho'), sw(ICON.dist(COL.dist), 'Phân phối')]),
    grp('Xuất nhập khẩu (thẻ ngoài khơi)', [gsw(COL.field, 'Nhập dầu thô'), gsw(COL.storage, 'Nhập thành phẩm'), gsw(COL.export, 'Xuất khẩu dầu thô')]),
    grp('Kết nối', [ln(COL.storage, '', 'Đường ống thật', 3.4), ln(COL.field, '9 7', 'Vận chuyển biển, sơ đồ'), ln(COL.future, '3 7', 'Dự kiến')]),
    grp('Khác', [sw(ICON.project(COL.future), 'Dự án chưa vận hành'), '<span><i class="fb-gm-basinsw"></i>Bể trầm tích</span>'])].join('');
  const lg = card.querySelector('.fb-om-legend');
  lg.querySelector('.fb-om-lgt').addEventListener('click', e => { const o = lg.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', String(o)); });
  if (innerWidth < 760) lg.querySelector('.fb-om-lgt').click();

  map.on('zoomend', () => { drawArrows(); declutter(); });
  map.on('moveend', declutter);
  apply();
  setTimeout(() => { map.invalidateSize(); declutter(); }, 60);
  window.addEventListener('resize', () => { if (box.offsetParent) { map.invalidateSize(); declutter(); } });
  card._map = map; card._state = S;
}

function mount() {
  const host = document.querySelector('#of-mt1-oilmap .of-body'); if (!host || host.querySelector('.fb-om, .og-om')) return;
  const wrap = document.createElement('div'); wrap.className = 'of-wide og-gm og-om'; host.append(wrap);
  const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  Promise.all([get('../data/oil/oil-system.json'), get('../data/fertilizer/gas-system.json')]).then(([D, GB]) => build(wrap, D, GB));
}
window.addEventListener('oil:frame', mount);
if (document.querySelector('#of-mt1-oilmap .of-body')) mount();
})();
