/* Bản đồ KCN của doanh nghiệp niêm yết (Tổng quan ngành › 00 Bản đồ ngành, dưới chuỗi giá trị), 01/12/2026.
   Dữ liệu: window.KCN_PARKS (data/kcn-parks.js, scripts/build_kcn_parks.py từ data/kcn/parks.json): park (KCN) / phase (giai đoạn) /
   relation (quan hệ mã–KCN), sổ nguồn. window.KCN_PARKS_GEO (data/kcn-parks-geo.js): 34 tỉnh hiện hành hợp nhất từ 63 tỉnh cũ, nạp khi mở.
   Leaflet 1.9.4 (cdnjs) chỉ tải khi khối bản đồ hiện ra; lỗi tải thì vẫn có danh sách. Không có ảnh nền, không lớp vệ tinh.
   Quy tắc: đếm KCN theo park_id duy nhất; mã chưa có danh mục cấp dự án không tô tỉnh và không hiện "0 KCN"; số ha thiếu để trống;
   dự án chỉ biết tỉnh không có ghim (tâm tỉnh chỉ đặt nhãn tổng hợp cấp tỉnh). Chỉ dữ liệu, nguồn, phạm vi; không nhận định đầu tư.
   URL: ?ov=map&kmap_ticker=IDC&kmap_layer=province&kmap_region=N&kmap_status=active&kmap_rel=invest&kmap_prov=<tỉnh>#mt1 */
(() => {
'use strict';
const K = window.KCN_PARKS;
if (!K || document.body.dataset.sector !== 'industrial') return;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fin = v => typeof v === 'number' && Number.isFinite(v);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: 0, maximumFractionDigits: d}) : '';
const dmy = s => { if (!s) return ''; const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(s); return m ? (m[3] ? `${m[3]}/${m[2]}/${m[1]}` : `${m[2]}/${m[1]}`) : s; };
const LEAF = {js: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', jsI: 'sha512-puJW3E/qXDqYp9IfhAI54BJEaWIfloJ7JWs7OeD5i6ruC9JZL1gERT1wjtwXFlh7CjE7ZJ+/vcRZRkIYIb6p4g==',
  css: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css', cssI: 'sha512-h9FcoyWjHcOcmEVkxOfTLnmZFWIH0iZhZT1H2TbOq55xssQGEJHEaIm+PgoUaZbRvQTNTluNOEfb1ZRy6D3BOw=='};
const GEO_SRC = '../data/kcn-parks-geo.js' + (K.meta.geo_v ? '?v=' + K.meta.geo_v : '');
const VN = [[8.3, 102.1], [23.4, 109.6]];
const NAVY = '#1D2678';
const BINS = [[1, '#DCE1F5'], [2, '#B3BDE8'], [4, '#7E8BD3'], [7, '#4354B7'], [Infinity, '#1D2678']];
const BIN_L = ['1 KCN', '2 KCN', '3–4 KCN', '5–7 KCN', 'Từ 8 KCN'];
const binColor = n => BINS.find(b => n <= b[0])[1];
const STATUS_GRP = {operating: 'active', full: 'active', infra: 'dev', clearance: 'dev', approved: 'dev', unknown: 'unknown'};
const STATUS_F = [['all', 'Mọi trạng thái'], ['active', 'Đang hoạt động / đã lấp đầy'], ['dev', 'Đang phát triển (chủ trương, GPMB, hạ tầng)'], ['unknown', 'Chưa đủ dữ liệu trạng thái']];
const REL_F = [['all', 'Mọi quan hệ'], ['invest', 'Đầu tư / phát triển (không gồm thuê lại)']];
const REGIONS = [['vn', 'Việt Nam'], ['N', 'Miền Bắc'], ['C', 'Miền Trung'], ['S', 'Miền Nam']];
const AREA_KEYS = ['gross_ha', 'industrial_ha', 'commercial_ha', 'leased_ha', 'unleased_est_ha', 'ready_to_handover_ha'];
const AREA_SHORT = {gross_ha: 'Tổng dự án', industrial_ha: 'Đất công nghiệp', commercial_ha: 'Thương phẩm', leased_ha: 'Đã cho thuê', unleased_est_ha: 'Chưa lấp đầy (ước tính)', ready_to_handover_ha: 'Đất sạch sẵn sàng bàn giao'};

/* ---------- dữ liệu ---------- */
const PARK = new Map(K.parks.map(p => [p.park_id, p]));
const PHASES = K.parks.reduce((m, p) => m.set(p.park_id, K.phases.filter(f => f.park_id === p.park_id)), new Map());
const PROV = new Map(K.provinces.map(p => [p.name, p]));
const TICKERS = K.scope.slice();
// 02/12/2026: chọn mã bằng ô tick (nhiều mã); st.ticker = 'all' hoặc 'IDC,KBC'. Không tick mã nào = tất cả mã.
const tks = () => (st.ticker === 'all' ? [] : st.ticker.split(','));
const one = () => (tks().length === 1 ? tks()[0] : null);
const hasCat = t => K.relations.some(r => r.ticker === t);
const srcName = id => (id || '').startsWith('PS:') ? 'Văn bản gốc của dự án (sổ trạng thái dự án KCN)' : (K.sources[id] || id || '');
const shortProv = n => String(n || '').replace(/^Thành phố /, 'TP. ').replace('TP. Hồ Chí Minh', 'TP.HCM');

const st = {region: 'vn', ticker: 'all', status: 'all', rel: 'all', layer: 'province', prov: null, sel: null, metric: 'gross_ha', q: '', infra: []};
// 02/12/2026: lớp hạ tầng (OpenStreetMap, data/kcn-infra-geo.js, scripts/build_kcn_infra.py), mặc định tắt, nạp khi bật lần đầu.
const INFRA = [['mw', 'Cao tốc'], ['rail', 'Đường sắt'], ['air', 'Sân bay'], ['port', 'Cảng']];
const INFRA_SRC = '../data/kcn-infra-geo.js';
const IC = {mw: '#B45309', rail: '#3F4756', air: '#1D2678', port: '#0E7C86'};
const P_KEYS = {region: 'kmap_region', ticker: 'kmap_ticker', status: 'kmap_status', rel: 'kmap_rel', layer: 'kmap_layer', prov: 'kmap_prov'};
function readUrl() {
  const u = new URL(location.href).searchParams;
  st.region = REGIONS.some(r => r[0] === u.get(P_KEYS.region)) ? u.get(P_KEYS.region) : 'vn';
  const t = TICKERS.filter(x => (u.get(P_KEYS.ticker) || '').toUpperCase().split(',').includes(x)); st.ticker = t.length ? t.join(',') : 'all';
  st.status = STATUS_F.some(s => s[0] === u.get(P_KEYS.status)) ? u.get(P_KEYS.status) : 'all';
  st.rel = u.get(P_KEYS.rel) === 'invest' ? 'invest' : 'all';
  st.layer = u.get(P_KEYS.layer) === 'site' ? 'site' : 'province';
  st.prov = PROV.has(u.get(P_KEYS.prov)) ? u.get(P_KEYS.prov) : null;
  st.infra = (u.get('kmap_infra') || '').split(',').filter(x => INFRA.some(i => i[0] === x));
}
function writeUrl() {
  const u = new URL(location.href), def = {region: 'vn', ticker: 'all', status: 'all', rel: 'all', layer: 'province', prov: null};
  Object.entries(P_KEYS).forEach(([k, p]) => { if (st[k] && st[k] !== def[k]) u.searchParams.set(p, st[k]); else u.searchParams.delete(p); });
  if (st.infra.length) u.searchParams.set('kmap_infra', st.infra.join(',')); else u.searchParams.delete('kmap_infra');
  if (!u.searchParams.get('ov')) u.searchParams.set('ov', 'map');
  if (u.href !== location.href) history.pushState({kmap: 1}, '', u);
}

// Hàng = quan hệ mã–KCN × giai đoạn liên quan (quan hệ có phase_id chỉ gắn giai đoạn đó).
function relRows(r) { const ph = PHASES.get(r.park_id) || []; return (r.phase_id ? ph.filter(f => f.phase_id === r.phase_id) : ph).map(f => ({r, f, p: PARK.get(r.park_id)})); }
const ALL = K.relations.flatMap(relRows);
function rows(ignoreProv) {
  return ALL.filter(({r, f, p}) => (st.ticker === 'all' || tks().includes(r.ticker)) && (st.rel === 'all' || r.invest) && (st.region === 'vn' || p.region === st.region)
    && (st.status === 'all' || STATUS_GRP[f.status] === st.status) && (ignoreProv || !st.prov || p.province === st.prov));
}
// Gom theo park_id: một thẻ / một điểm cho mỗi KCN, kể cả khi nhiều mã liên quan.
function parksOf(rs) {
  const m = new Map();
  rs.forEach(x => { const o = m.get(x.p.park_id) || {p: x.p, rels: new Map(), phases: new Map()}; o.rels.set(x.r.ticker + '|' + x.r.relation, x.r); o.phases.set(x.f.phase_id, x.f); m.set(x.p.park_id, o); });
  return [...m.values()].sort((a, b) => a.p.province.localeCompare(b.p.province, 'vi') || a.p.name.localeCompare(b.p.name, 'vi'));
}
const byProv = ps => ps.reduce((m, o) => m.set(o.p.province, (m.get(o.p.province) || 0) + 1), new Map());

/* ---------- khung ---------- */
let L = null, G = null, map = null, lay = {}, root = null, moved = false;
function skeleton(pane, num) {
  const s = el('section', 'ov-sec km'); s.id = 'ov-kmap';
  s.innerHTML = `<header class="ov-sh"><span class="ov-num">${esc(num)}</span><div><h3>Bản đồ KCN của doanh nghiệp niêm yết</h3></div></header>
  <div class="km-tks" role="group" aria-label="Chọn mã"><span class="km-tkl">Mã</span><div class="km-tkb"></div></div>
  <div class="km-bar" role="group" aria-label="Bộ lọc bản đồ">
    <div class="km-seg" data-k="region" role="group" aria-label="Vùng"></div>
    <label><span>Trạng thái</span><select data-k="status" aria-label="Trạng thái dự án"></select></label>
    <label><span>Quan hệ</span><select data-k="rel" aria-label="Loại quan hệ"></select></label>
    <div class="km-seg" data-k="layer" role="group" aria-label="Lớp dữ liệu"></div>
  </div>
  <div class="km-tks km-infra" role="group" aria-label="Lớp hạ tầng"><span class="km-tkl">Hạ tầng</span><div class="km-ifb"></div></div>
  <div class="km-grid">
    <div class="card km-mapcard" data-block-id="kcn-map" data-update-kind="manual" data-cadence="quarterly" data-refresh-status="snapshot">
      <div class="km-map" tabindex="0" aria-label="Bản đồ KCN theo tỉnh"></div>
      <div class="km-status">Đang tải bản đồ…</div>
      <div class="km-tools"><button type="button" data-t="in" title="Phóng to" aria-label="Phóng to">+</button><button type="button" data-t="out" title="Thu nhỏ" aria-label="Thu nhỏ">−</button>
        <button type="button" data-t="reset" title="Về khung mặc định" aria-label="Về khung mặc định">⟲</button><button type="button" data-t="fs" title="Toàn màn hình" aria-label="Toàn màn hình">⛶</button></div>
      <div class="km-legend" aria-live="polite"></div>
    </div>
    <aside class="card km-side" aria-label="Danh sách KCN">
      <div class="km-sel"></div>
      <div class="km-kpis"></div>
      <div class="km-sum"></div>
      <div class="km-list" tabindex="0"></div>
      <!-- 15/12/2026 (người dùng): bỏ nút Tải CSV trên chart -->
    </aside>
  </div>
  <div class="pw-src km-src"></div>`;
  return s;
}
function controls() {
  const seg = (k, opts) => { const w = $(`.km-seg[data-k="${k}"]`, root); w.innerHTML = opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${st[k] === v}">${esc(t)}</button>`).join(''); };
  seg('region', REGIONS); seg('layer', [['province', 'Hiện diện theo tỉnh'], ['site', 'Vị trí KCN']]);
  const sel = (k, opts) => { $(`select[data-k="${k}"]`, root).innerHTML = opts.map(([v, t]) => `<option value="${v}"${st[k] === v ? ' selected' : ''}>${esc(t)}</option>`).join(''); };
  sel('status', STATUS_F); sel('rel', REL_F);
  $('.km-tkb', root).innerHTML = `<button type="button" class="km-tkall" aria-pressed="${st.ticker === 'all'}">Tất cả mã</button>` +
    TICKERS.map(t => `<label class="km-tkc${tks().includes(t) ? ' on' : ''}${hasCat(t) ? '' : ' km-nocat'}"${hasCat(t) ? '' : ' title="Chưa đủ dữ liệu cấp dự án"'}><input type="checkbox" value="${t}"${tks().includes(t) ? ' checked' : ''}><span>${t}</span></label>`).join('');
  $('.km-ifb', root).innerHTML = INFRA.map(([k, t]) => `<label class="km-tkc km-if${st.infra.includes(k) ? ' on' : ''}"><input type="checkbox" value="${k}"${st.infra.includes(k) ? ' checked' : ''}><i class="km-ifi km-ifi-${k}" aria-hidden="true"></i><span>${t}</span></label>`).join('');
}
function bind() {
  root.addEventListener('click', e => {
    const b = e.target.closest('.km-seg button'); if (b) { const k = b.parentElement.dataset.k; if (st[k] !== b.dataset.v) { st[k] = b.dataset.v; if (k === 'region') { st.prov = null; moved = false; } update(true, k === 'region'); } return; }
    if (e.target.closest('.km-unprov')) { st.prov = null; update(true); return; }
    if (e.target.closest('.km-tkall')) { pickTicker([]); return; }
    if (e.target.closest('.km-csv')) { csv(); return; }
    const c = e.target.closest('[data-km-park]'); if (c && e.target.closest('summary')) { st.sel = c.dataset.kmPark; focusPark(st.sel); }
  });
  root.addEventListener('change', e => {
    const s = e.target.closest('select[data-k]'); if (s) { st[s.dataset.k] = s.value; update(true); return; }
    const fi = e.target.closest('.km-ifb input'); if (fi) { st.infra = $$('.km-ifb input:checked', root).map(x => x.value); $$('.km-ifb label', root).forEach(l => l.classList.toggle('on', l.querySelector('input').checked)); writeUrl(); infra(); return; }
    const t = e.target.closest('.km-tkb .km-tkc input'); if (t) pickTicker($$('.km-tkb .km-tkc input:checked', root).map(x => x.value));
  });
  addEventListener('popstate', () => { if (!root?.isConnected) return; readUrl(); controls(); moved = false; update(false, true); });
}
function pickTicker(list) {
  const sel = TICKERS.filter(x => list.includes(x)), t = sel.length ? sel.join(',') : 'all';
  if (t === st.ticker) return; st.ticker = t; st.sel = null; moved = false; update(true, true);
}

/* ---------- render ---------- */
function update(push, fit) {
  if (push) writeUrl();
  $$('.km-seg button', root).forEach(b => b.setAttribute('aria-pressed', String(st[b.parentElement.dataset.k] === b.dataset.v)));
  $$('select[data-k]', root).forEach(s => { s.value = st[s.dataset.k]; });
  $$('.km-tkb .km-tkc input', root).forEach(x => { x.checked = tks().includes(x.value); x.parentElement.classList.toggle('on', x.checked); });
  $('.km-tkall', root).setAttribute('aria-pressed', String(st.ticker === 'all'));
  panel(); if (map) { drawMap(); if (fit) fitView(); }
}
function noCat() { return tks().length > 0 && tks().every(t => !hasCat(t)); }
function panel() {
  const all = parksOf(rows(true)), ps = parksOf(rows(false)), act = ps.filter(o => [...o.phases.values()].some(f => STATUS_GRP[f.status] === 'active')).length,
    dev = ps.filter(o => [...o.phases.values()].some(f => STATUS_GRP[f.status] === 'dev')).length;
  const scope = [st.ticker === 'all' ? 'Tất cả mã' : tks().join(', '), REGIONS.find(r => r[0] === st.region)[1], STATUS_F.find(s => s[0] === st.status)[1], st.rel === 'invest' ? 'Không gồm thuê lại' : null].filter(Boolean).join(' · ');
  $('.km-sel', root).innerHTML = `<div class="km-scope">${esc(scope)}</div>` + (st.prov ? `<div class="km-provf"><b>${esc(st.prov)}</b><button type="button" class="km-unprov">Bỏ lọc tỉnh</button></div>` : '');
  const pub = one() && K.published_counts.find(c => c.ticker === one()), miss = tks().filter(t => !hasCat(t));
  if (noCat()) {
    $('.km-kpis', root).innerHTML = `<p class="km-gap">Chưa đủ dữ liệu cấp dự án</p><p class="km-note">${esc(tks().map(t => t + ': ' + (K.no_catalogue[t] || '')).join(' '))}</p>`;
    $('.km-sum', root).innerHTML = ''; $('.km-list', root).innerHTML = ''; $('.km-csv', root)?.setAttribute('disabled', ''); return;
  }
  { const kb = $('.km-csv', root); if (kb) kb.disabled = !ps.length; }
  $('.km-kpis', root).innerHTML = `<dl><div><dt>KCN đã xác minh trong dữ liệu</dt><dd>${nf(ps.length)}</dd></div><div><dt>Tỉnh/thành có hiện diện</dt><dd>${nf(byProv(ps).size)}</dd></div>` +
    `<div><dt>Đang hoạt động / đang phát triển</dt><dd>${nf(act)} / ${nf(dev)}</dd></div></dl>` +
    (miss.length ? `<p class="km-note">${esc(miss.join(', '))}: Chưa đủ dữ liệu cấp dự án</p>` : '') + (pub ? `<p class="km-note" title="${esc(srcName(pub.src))}">Công bố: "${esc(pub.text)}" · Đã xác minh trong dữ liệu: ${nf(all.length)} KCN</p>` : '');
  // Tổng ha của đúng một chỉ tiêu; ghi độ phủ; không gồm phần thuê lại.
  const own = ps.filter(o => [...o.rels.values()].some(r => r.relation !== 'sublease'));
  const has = own.filter(o => [...o.phases.values()].some(f => fin(f.areas[st.metric]?.v)));
  const tot = has.reduce((s, o) => s + [...o.phases.values()].reduce((t, f) => t + (fin(f.areas[st.metric]?.v) ? f.areas[st.metric].v : 0), 0), 0);
  $('.km-sum', root).innerHTML = `<label>Tổng diện tích theo <select class="km-metric" aria-label="Chỉ tiêu diện tích">${AREA_KEYS.map(k => `<option value="${k}"${k === st.metric ? ' selected' : ''}>${esc(AREA_SHORT[k])}</option>`).join('')}</select></label>` +
    `<b>${has.length ? nf(tot, 1) + ' ha' : '—'}</b><span>có số tại ${has.length}/${own.length} KCN · không gồm đất thuê lại</span>`;
  $('.km-metric', root).onchange = e => { st.metric = e.target.value; panel(); };
  $('.km-list', root).innerHTML = ps.length ? ps.map(cardHtml).join('') : '<p class="km-note">Không có KCN trong bộ lọc.</p>';
  if (st.sel) { const c = $(`[data-km-park="${CSS.escape(st.sel)}"]`, root); if (c) { c.open = true; c.classList.add('km-on'); } }
}
function areaLine(areas, occ) {
  const a = AREA_KEYS.filter(k => fin(areas[k]?.v)).map(k => `${esc(AREA_SHORT[k])} ${nf(areas[k].v, 2)} ha`);
  if (occ && fin(occ.v)) a.push(`Lấp đầy ${nf(occ.v * 100, 1)}%`);
  return a.join(' · ');
}
function cardHtml(o) {
  const p = o.p, phs = [...o.phases.values()], rels = [...o.rels.values()];
  const stt = [...new Set(phs.map(f => `${f.status_label}${f.status_date ? ' · ' + dmy(f.status_date) : ''}`))];
  const prov = shortProv(p.province) + (p.province_doc ? ` · hồ sơ ghi ${esc(p.province_doc)}` : '');
  const relChips = rels.map(r => `<span class="km-rel${r.relation === 'sublease' ? ' km-sub' : ''}"><b>${esc(r.ticker)}</b> ${esc(r.relation_label)}</span>`).join('');
  const one = phs.length === 1 ? areaLine(phs[0].areas, phs[0].occ) : '';
  const subA = rels.filter(r => r.areas && Object.keys(r.areas).length).map(r => `<div class="km-l">${esc(r.ticker)} (phần thuê lại): ${areaLine(r.areas, r.occ)}</div>`).join('');
  const det = phs.map(f => `<div class="km-ph">${phs.length > 1 ? `<b>${esc(f.name)}</b>` : ''}<dl>
      <dt>Trạng thái</dt><dd>${esc(f.status_label)}${f.status_date ? ' · ' + esc(dmy(f.status_date)) : ''}${f.status_text ? ` <span class="km-mut">(${esc(f.status_text)})</span>` : ''}</dd>
      ${f.doc ? `<dt>Mốc tiến độ</dt><dd>${esc(f.doc.type || '')}${f.doc.issuer ? ' · ' + esc(f.doc.issuer) : ''}${f.doc.date ? ' · ' + esc(dmy(f.doc.date)) : ''}</dd>` : ''}
      ${AREA_KEYS.map(k => `<dt>${esc(K.area_labels[k])}</dt><dd>${fin(f.areas[k]?.v) ? `${nf(f.areas[k].v, 2)} ha <span class="km-mut">· ${esc(f.areas[k].label || '')}${f.areas[k].derived ? ' · ước tính' : ''}</span>` : '<span class="km-mut">Chưa công bố</span>'}</dd>`).join('')}
      ${f.occ && fin(f.occ.v) ? `<dt>Lấp đầy</dt><dd>${nf(f.occ.v * 100, 1)}%</dd>` : ''}
      ${f.area_note ? `<dt>Định nghĩa</dt><dd class="km-mut">${esc(f.area_note)}</dd>` : ''}
      ${f.note ? `<dt>Ghi chú</dt><dd class="km-mut">${esc(f.note)}</dd>` : ''}
      <dt>Nguồn</dt><dd class="km-mut">${esc([...new Set([f.status_src, ...AREA_KEYS.map(k => f.areas[k]?.src)].filter(Boolean).map(srcName))].join(' · '))}${f.as_of_note ? ' · ' + esc(f.as_of_note) : ''}</dd></dl></div>`).join('');
  const relDet = rels.map(r => `<li><b>${esc(r.ticker)}</b> · ${esc(r.relation_label)}${r.entity ? ' · ' + esc(r.entity) : ''}${r.wording ? ` · <span class="km-mut">"${esc(r.wording)}"</span>` : ''}${fin(r.interest) ? ` · lợi ích ${nf(r.interest * 100, 1)}%` : ''} · <span class="km-mut">${esc(srcName(r.src))}</span></li>`).join('');
  return `<details class="km-card" data-km-park="${esc(p.park_id)}"><summary><span class="km-n">${esc(phs.length === 1 && phs[0].name ? phs[0].name : p.name)}</span><span class="km-p">${prov}</span>
    <span class="km-st">${stt.map(s => `<i class="km-chip">${esc(s)}</i>`).join('')}</span><span class="km-rels">${relChips}</span>${one ? `<span class="km-a">${one}</span>` : ''}${p.location_precision === 'province_only' ? '<span class="km-loc">Vị trí cấp tỉnh</span>' : ''}</summary>
    <div class="km-d">${subA}<ul class="km-rl">${relDet}</ul>${det}${p.note ? `<p class="km-mut">${esc(p.note)}</p>` : ''}<p class="km-mut">park_id: ${esc(p.park_id)}</p></div></details>`;
}

/* ---------- bản đồ ---------- */
function loadScript(src, integrity) {
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; if (integrity) { s.integrity = integrity; s.crossOrigin = 'anonymous'; } s.onload = ok; s.onerror = () => no(new Error('Không tải được ' + src)); document.head.append(s); });
}
function loadCss(href, integrity) {
  if ($(`link[href="${href}"]`)) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; if (integrity) { l.integrity = integrity; l.crossOrigin = 'anonymous'; } document.head.append(l);
}
async function boot() {
  try {
    loadCss(LEAF.css, LEAF.cssI);
    await Promise.all([window.L ? null : loadScript(LEAF.js, LEAF.jsI), window.KCN_PARKS_GEO ? null : loadScript(GEO_SRC)]);
    L = window.L; G = window.KCN_PARKS_GEO; if (!L || !G) throw new Error('thiếu thư viện hoặc ranh giới');
    initMap(); $('.km-status', root).remove(); drawMap(); fitView();
  } catch (e) {
    const s = $('.km-status', root); if (s) s.textContent = 'Không tải được bản đồ; danh sách bên cạnh vẫn dùng được.';
    root.classList.add('km-nomap'); console.warn(e);
  }
}
function initMap() {
  const box = $('.km-map', root);
  map = L.map(box, {zoomControl: false, attributionControl: true, minZoom: 4, maxZoom: 12, zoomSnap: 0.25, preferCanvas: true});
  map.attributionControl.setPrefix('').addAttribution('Ranh giới: Natural Earth · NQ 202/2025/QH15');
  map.createPane('kmLand').style.zIndex = 300; map.createPane('kmProv').style.zIndex = 400; map.createPane('kmInfra').style.zIndex = 430; map.getPane('kmInfra').style.pointerEvents = 'none'; /* canvas hạ tầng phủ cả bản đồ: không chặn rê chuột/bấm tỉnh (02/12/2026) */ map.createPane('kmTop').style.zIndex = 450; map.getPane('kmTop').style.pointerEvents = 'none'; /* chỉ chấm/ghim nhận chuột (leaflet-interactive), nền pane không chặn tỉnh */
  const css = getComputedStyle(root);
  L.geoJSON({type: 'FeatureCollection', features: G.land.map(f => ({type: 'Feature', properties: {code: f.code}, geometry: {type: 'MultiPolygon', coordinates: f.polys}}))},
    {renderer: L.canvas({pane: 'kmLand'}), pane: 'kmLand', interactive: false, style: f => ({color: css.getPropertyValue('--km-cty').trim() || '#9aa3b2', weight: 0.8, fillColor: f.properties.code === 'VNM' ? 'transparent' : (css.getPropertyValue('--km-land').trim() || '#eef0f3'), fillOpacity: 1})}).addTo(map);
  lay.prov = L.geoJSON({type: 'FeatureCollection', features: G.provinces.map(p => ({type: 'Feature', properties: {name: p.name}, geometry: {type: 'MultiPolygon', coordinates: p.polys}}))},
    {renderer: L.canvas({pane: 'kmProv', padding: 0.3}), pane: 'kmProv',
     onEachFeature: (f, ly) => {
       ly.bindTooltip(() => tipProv(f.properties.name), {sticky: true, className: 'km-tip', direction: 'top', offset: [0, -6]});
       ly.on('mouseover', () => ly.setStyle({weight: 2, color: NAVY}));
       ly.on('mouseout', () => styleProv());
       ly.on('click', e => { if (noCat()) return; const n = f.properties.name; st.prov = st.prov === n ? null : n; st.sel = null; update(true); provPop(st.prov, e.latlng); });
     }}).addTo(map);
  lay.top = L.layerGroup().addTo(map);
  Object.values(G.meta.islands || {}).forEach(i => L.marker(i.at, {interactive: false, icon: L.divIcon({className: 'km-label isl', html: esc(i.name), iconSize: null})}).addTo(lay.top));
  lay.marks = L.layerGroup().addTo(map);
  lay.infra = L.layerGroup().addTo(map); lay.rInfra = L.canvas({pane: 'kmInfra'});
  // Chấm vị trí KCN: SVG thay canvas (preferCanvas tạo canvas phủ cả bản đồ ở z 450, chặn rê chuột/bấm tỉnh sau khi mở lớp dự án).
  lay.rTop = L.svg({pane: 'kmTop'}).addTo(map);
  const tools = $('.km-tools', root), card = $('.km-mapcard', root);
  tools.addEventListener('click', e => {
    const t = e.target.closest('button')?.dataset.t; if (!t) return;
    if (t === 'in') map.zoomIn(); if (t === 'out') map.zoomOut();
    if (t === 'reset') { moved = false; st.prov = null; st.sel = null; update(true); fitView(); }
    if (t === 'fs') { if (document.fullscreenElement) document.exitFullscreen(); else card.requestFullscreen?.(); }
  });
  document.addEventListener('fullscreenchange', () => setTimeout(() => map.invalidateSize(), 80));
  map.on('dragstart', () => { moved = true; });
  map.on('zoomend', () => { if (st.layer === 'site') drawMarks(); });
  const refit = () => { if (box.offsetWidth) { map.invalidateSize(); if (!moved) fitView(); } };
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting && refit())).observe(box);
  let last = 0; new ResizeObserver(() => { const w = box.offsetWidth; if (!w || Math.abs(w - last) < 30) return; last = w; refit(); }).observe(box);
}
/* Bấm tỉnh: hiện ngay KCN của (các) doanh nghiệp đang chọn trong tỉnh đó; bấm KCN trong hộp để mở thẻ chi tiết (03/12/2026). */
function provPop(name, at) {
  map.closePopup(); if (!name) return;
  const ps = parksOf(rows(false)); if (!ps.length) return;
  const li = ps.map(o => `<li><a href="#" class="km-pp" data-id="${esc(o.p.park_id)}"><b>${esc(o.p.name)}</b></a> <span class="km-mut">${[...new Set([...o.rels.values()].map(r => r.ticker))].join(', ')} · ${esc([...new Set([...o.phases.values()].map(f => f.status_label))].join(', '))}</span></li>`).join('');
  const pop = L.popup({className: 'km-pop', maxWidth: 320, autoPan: true}).setLatLng(at).setContent(`<b>${esc(name)}</b><div class="km-mut">${ps.length} KCN${st.ticker === 'all' ? '' : ' · ' + esc(tks().join(', '))}</div><ul class="km-pplist">${li}</ul>`).openOn(map);
  pop.getElement()?.addEventListener('click', e => { const a = e.target.closest('.km-pp'); if (!a) return; e.preventDefault(); st.sel = a.dataset.id; panel(); scrollCard(st.sel); });
}
function tipProv(name) {
  const pv = PROV.get(name), n = noCat() ? null : byProv(parksOf(rows(true))).get(name) || 0;
  const old = (pv?.old || []).filter(o => o !== name.replace(/^Thành phố /, ''));
  return `<b>${esc(name)}</b>${old.length ? `<div class="km-mut">Gồm địa giới cũ: ${esc(pv.old.join(', '))}</div>` : ''}` +
    (n == null ? '<div>Chưa đủ dữ liệu cấp dự án</div>' : `<div>${n ? nf(n) + ' KCN đã xác minh trong bộ lọc' : 'Chưa có KCN đã xác minh trong bộ lọc'}</div>`);
}
function styleProv() {
  const cnt = noCat() ? new Map() : byProv(parksOf(rows(true))), css = getComputedStyle(root);
  const land = css.getPropertyValue('--km-land').trim() || '#eef0f3', line = css.getPropertyValue('--km-border').trim() || '#c6ccd6';
  lay.prov.eachLayer(ly => {
    const n = ly.feature.properties.name, v = cnt.get(n) || 0, inReg = st.region === 'vn' || PROV.get(n)?.region === st.region;
    const fill = !v ? land : one() ? NAVY : binColor(v);
    ly.setStyle({fillColor: fill, fillOpacity: inReg ? (v ? (st.layer === 'site' ? 0.35 : 0.88) : 1) : 0.45, color: n === st.prov ? '#c98a00' : line, weight: n === st.prov ? 2.6 : 0.7});
    if (n === st.prov) ly.bringToFront();
  });
}
function drawMap() { styleProv(); drawMarks(); legend(); infra(); }
/* ---------- lớp hạ tầng (OSM) ---------- */
let infraLoading = null;
function infra() {
  if (!map || !lay.infra) return;
  if (st.infra.length && !window.KCN_INFRA) { if (!infraLoading) infraLoading = loadScript(INFRA_SRC).then(() => { map.attributionControl.addAttribution('Hạ tầng: © OpenStreetMap'); infra(); }).catch(() => { infraLoading = null; }); return; }
  lay.infra.clearLayers(); legend();
  const I = window.KCN_INFRA; if (!I || !st.infra.length) return;
  const line = (pts, k, build) => L.polyline(pts, {renderer: lay.rInfra, pane: 'kmInfra', interactive: false, color: IC[k], weight: k === 'mw' ? 1.8 : 1.4, opacity: build ? 0.8 : 0.9, dashArray: build ? (k === 'mw' ? '6 5' : '3 4') : null}).addTo(lay.infra);
  ['mw', 'rail'].filter(k => st.infra.includes(k)).forEach(k => { (I.lines[k + '_open'] || []).forEach(p => line(p, k, false)); (I.lines[k + '_build'] || []).forEach(p => line(p, k, true)); });
  const pin = (at, k, label, tip) => L.marker(at, {pane: 'kmTop', keyboard: false, icon: L.divIcon({className: 'km-ifm km-ifm-' + k, html: label, iconSize: [18, 18], iconAnchor: [9, 9]})}).bindTooltip(tip, {className: 'km-tip', direction: 'top', offset: [0, -8]}).addTo(lay.infra);
  if (st.infra.includes('air')) I.airports.forEach(a => pin(a.at, 'air', '✈', `<b>${esc(a.name || a.iata)}</b><div class="km-mut">Mã IATA ${esc(a.iata)}</div>`));
  if (st.infra.includes('port')) I.ports.forEach(p => pin(p.at, 'port', '⚓', `<b>${esc(p.name)}</b>`));
}
function drawMarks() {
  lay.marks.clearLayers();
  if (noCat()) return;
  const ps = parksOf(rows(true)), cnt = byProv(ps);
  if (st.layer === 'province') {
    cnt.forEach((n, name) => { const c = PROV.get(name)?.center; if (!c) return;
      const html = one() ? `${esc(one())}${n > 1 ? ' · ' + n : ''}` : String(n);
      L.marker(c, {interactive: false, icon: L.divIcon({className: 'km-badge' + (one() ? ' tk' : ''), html, iconSize: null})}).addTo(lay.marks); });
    return;
  }
  // Vị trí KCN: điểm có tọa độ xác minh, gom theo ô lưới màn hình khi zoom xa; KCN chỉ biết tỉnh → nhãn tổng hợp "Vị trí cấp tỉnh".
  const pts = ps.filter(o => o.p.location_precision === 'verified_site'), z = map.getZoom(), cell = z >= 9 ? 0 : 46, groups = new Map();
  pts.forEach(o => { const pt = map.latLngToLayerPoint([o.p.lat, o.p.lon]), k = cell ? `${Math.floor(pt.x / cell)}:${Math.floor(pt.y / cell)}` : o.p.park_id; (groups.get(k) || groups.set(k, []).get(k)).push(o); });
  groups.forEach(g => {
    if (g.length === 1) { const o = g[0];
      const m = L.circleMarker([o.p.lat, o.p.lon], {radius: 6, color: '#fff', weight: 1.5, fillColor: NAVY, fillOpacity: 1, pane: 'kmTop', renderer: lay.rTop}).addTo(lay.marks);
      m.bindPopup(popup(o), {className: 'km-pop'}); m.on('click', () => { st.sel = o.p.park_id; panel(); scrollCard(o.p.park_id); });
    } else { const lat = g.reduce((s, o) => s + o.p.lat, 0) / g.length, lon = g.reduce((s, o) => s + o.p.lon, 0) / g.length;
      L.marker([lat, lon], {icon: L.divIcon({className: 'km-badge cl', html: String(g.length), iconSize: null})}).addTo(lay.marks).on('click', () => map.setView([lat, lon], Math.min(z + 2, 12))); }
  });
  const po = byProv(ps.filter(o => o.p.location_precision !== 'verified_site'));
  po.forEach((n, name) => { const c = PROV.get(name)?.center; if (c) L.marker(c, {interactive: false, icon: L.divIcon({className: 'km-badge pl', html: `${n}`, iconSize: null})}).addTo(lay.marks); });
}
function popup(o) {
  return `<b>${esc(o.p.name)}</b><div class="km-mut">${esc(shortProv(o.p.province))}</div><ul>${[...o.rels.values()].map(r => `<li><b>${esc(r.ticker)}</b> · ${esc(r.relation_label)}</li>`).join('')}</ul>`;
}
function legend() {
  const lg = $('.km-legend', root); if (!lg) return;
  if (noCat()) { lg.innerHTML = `<b>${esc(tks().join(', '))}</b><small>Chưa đủ dữ liệu cấp dự án; không tô tỉnh.</small>`; return; }
  const ps = parksOf(rows(true)), pts = ps.filter(o => o.p.location_precision === 'verified_site').length;
  const sw = (c, t, cls = '') => `<div class="km-sw"><i class="${cls}" style="background:${c}"></i>${esc(t)}</div>`;
  lg.innerHTML = st.layer === 'province'
    ? (one() ? `<b>Hiện diện theo tỉnh · ${esc(one())}</b>${sw(NAVY, 'Tỉnh/thành có ít nhất một KCN đã xác minh')}<small>Nhãn: mã · số KCN</small>`
      : `<b>Số KCN đã xác minh theo tỉnh${tks().length ? ' · ' + esc(tks().join(', ')) : ''}</b>${BIN_L.map((t, i) => sw(BINS[i][1], t)).join('')}`)
    : `<b>Vị trí KCN</b>${sw(NAVY, `Có tọa độ xác minh: ${pts} KCN`, 'c')}${sw('#fff', `Vị trí cấp tỉnh: ${ps.length - pts} KCN (số trên tỉnh)`, 'c pl')}<small>Không đặt ghim cho KCN chỉ biết tỉnh.</small>`;
  if (st.infra.length && window.KCN_INFRA) {
    const ln = (k, t, dash) => `<div class="km-sw"><i class="km-ln" style="border-top:${k === 'mw' ? 2.5 : 2}px ${dash ? 'dashed' : 'solid'} ${IC[k]}"></i>${esc(t)}</div>`;
    lg.innerHTML += '<b class="km-lgh">Hạ tầng</b>' + (st.infra.includes('mw') ? ln('mw', 'Cao tốc đang khai thác') + ln('mw', 'Cao tốc đang xây dựng', true) : '') + (st.infra.includes('rail') ? ln('rail', 'Đường sắt') + ln('rail', 'Đường sắt đang xây dựng', true) : '')
      + (st.infra.includes('air') ? '<div class="km-sw"><i class="km-ifi km-ifi-air"></i>Sân bay (có mã IATA)</div>' : '') + (st.infra.includes('port') ? '<div class="km-sw"><i class="km-ifi km-ifi-port"></i>Cảng</div>' : '')
      + `<small>Hạ tầng: OpenStreetMap, trích ${esc((window.KCN_INFRA.meta.fetched || '').split('-').reverse().join('/'))}; trạng thái theo nhãn OSM</small>`;
  }
  lg.innerHTML += '<small>Ranh giới 34 tỉnh hiện hành</small>';
}
function fitView() {
  if (!map) return;
  const want = new Set(noCat() ? [] : parksOf(rows(true)).map(o => o.p.province));
  let b = null;
  // Căn theo phần đất liền: bỏ vòng polygon quần đảo (Hoàng Sa, Trường Sa thuộc Đà Nẵng, Khánh Hòa) để khung không lệch ra biển.
  const rings = a => (a.length && a[0] instanceof L.LatLng ? [a] : a.flatMap(rings));
  lay.prov.eachLayer(ly => { const n = ly.feature.properties.name; if (!((st.ticker !== 'all' && want.has(n)) || (st.ticker === 'all' && st.region !== 'vn' && PROV.get(n)?.region === st.region))) return;
    rings(ly.getLatLngs()).filter(r => r.reduce((s, p) => s + p.lng, 0) / r.length < 110.2).forEach(r => { const rb = L.latLngBounds(r); b = b ? b.extend(rb) : rb; }); });
  if (b) map.fitBounds(b, {padding: [24, 24], maxZoom: 9}); else map.fitBounds(VN);
}
function focusPark(id) {
  const p = PARK.get(id); if (!p) return;
  $$('.km-card.km-on', root).forEach(c => { if (c.dataset.kmPark !== id) c.classList.remove('km-on'); });
  $(`[data-km-park="${CSS.escape(id)}"]`, root)?.classList.add('km-on');
  if (!map) return;
  if (p.location_precision === 'verified_site') { map.setView([p.lat, p.lon], Math.max(map.getZoom(), 10)); return; }
  // Chỉ biết tỉnh: làm nổi bật tỉnh, không zoom tới điểm.
  lay.prov.eachLayer(ly => { if (ly.feature.properties.name === p.province) { ly.setStyle({color: '#c98a00', weight: 3}); ly.bringToFront(); setTimeout(styleProv, 1600); } });
}
function scrollCard(id) { const c = $(`[data-km-park="${CSS.escape(id)}"]`, root); if (c) { c.open = true; c.scrollIntoView({block: 'nearest', behavior: 'smooth'}); } }

/* ---------- CSV ---------- */
function csv() {
  const head = ['park_id (khóa đếm KCN duy nhất; mỗi dòng là một quan hệ mã–KCN–giai đoạn)', 'phase_id', 'ten_kcn', 'ten_giai_doan', 'ma', 'quan_he', 'phap_nhan', 'tinh_hien_hanh', 'tinh_theo_tai_lieu', 'vung',
    'trang_thai', 'ngay_trang_thai', ...AREA_KEYS, 'lap_day', 'do_chinh_xac_vi_tri', 'lat', 'lon', 'nguon_quan_he', 'nguon_dien_tich_trang_thai'];
  const q = v => { const s = v == null ? '' : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines = rows(false).map(({r, f, p}) => [p.park_id, f.phase_id, p.name, f.name, r.ticker, r.relation_label, r.entity, p.province, p.province_doc, K.regions[p.region], f.status_label, f.status_date,
    ...AREA_KEYS.map(k => (r.relation === 'sublease' ? r.areas?.[k]?.v : f.areas[k]?.v)), f.occ?.v, p.location_precision, p.lat, p.lon, srcName(r.src),
    [...new Set([f.status_src, ...AREA_KEYS.map(k => f.areas[k]?.src)].filter(Boolean).map(srcName))].join(' | ')].map(q).join(','));
  const blob = new Blob(['﻿' + [head.map(q).join(',')].concat(lines).join('\r\n')], {type: 'text/csv;charset=utf-8'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `kcn-doanh-nghiep-niem-yet${st.ticker !== 'all' ? '-' + tks().join('-') : ''}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- gắn vào trang ---------- */
function mount(pane) {
  if (!pane || $('#ov-kmap', pane)) return;
  const secs = $$(':scope > .ov-sec', pane), chain = $('#ov-chain', pane) || secs[secs.length - 1];
  const num = '0.' + (secs.length + 1);
  root = skeleton(pane, num);
  if (chain) chain.after(root); else pane.append(root);
  readUrl(); controls(); bind(); update(false);
  $('.km-src', root).textContent = 'Nguồn: BCTN 2025 của doanh nghiệp; website Sài Gòn VRG (SIP) và Viglacera IP (VGC), đọc 01/12/2026; văn bản dự án; ranh giới Natural Earth hợp nhất theo Nghị quyết 202/2025/QH15.';
  const box = $('.km-map', root);
  // Nạp Leaflet + ranh giới khi khối bản đồ hiện ra (mở Bản đồ ngành): IntersectionObserver, hoặc dự phòng khi khối có kích thước thật.
  let booted = false; const go = () => { if (booted) return; booted = true; io.disconnect(); clearInterval(tm); boot(); };
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) go(); }, {rootMargin: '300px'});
  io.observe(box);
  const tm = setInterval(() => { if (box.offsetWidth > 0 && box.getClientRects().length) go(); }, 1500);
}
window.KcnMap = {mount, state: st, rows, parksOf, get map() { return map; }};
// Trang dựng Bản đồ ngành ở SectorBoot 800 (kcn-overview.js); gắn sau đó, và gắn lại nếu pane được dựng lại.
const tryMount = () => { const pane = $('#ov-chain')?.parentElement || $('#ov-fisc')?.parentElement; if (pane) mount(pane); return !!pane; };
if (window.SectorBoot) SectorBoot.add(850, () => { if (!tryMount()) { let n = 0; const t = setInterval(() => { if (tryMount() || ++n > 40) clearInterval(t); }, 250); } });
else addEventListener('load', () => setTimeout(tryMount, 1200));
})();
