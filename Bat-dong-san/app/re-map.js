/* Bản đồ dự án nhà ở của doanh nghiệp niêm yết (BĐS dân dụng › Tổng quan ngành › 00 Bản đồ ngành, dưới chuỗi giá trị), 02/12/2026.
   Dữ liệu: window.RE_MAP (data/re-map.js, scripts/build_re_map.py từ data/realestate/map/du-lieu-ban-do-bds-dan-dung.json).
   Ranh giới 34 tỉnh hiện hành: data/kcn-parks-geo.js (dùng chung với bản đồ KCN), nạp cùng Leaflet khi khối bản đồ hiện ra.
   Quy tắc: đơn vị đếm = hồ sơ cấp tổng hợp (khóa dự án gốc top_id), phân khu không tăng bộ đếm; nhóm Nhà ở bật mặc định,
   Nghỉ dưỡng & hỗn hợp / Lịch sử bật riêng, Đang rà soát chỉ hiện danh sách; dữ liệu chỉ cấp tỉnh thì không có ghim;
   số thiếu để trống; nguồn ghi chữ, không link. Chỉ dữ liệu, mốc, nguồn; không nhận định đầu tư.
   URL: ?sub=map&remap_ticker=NLG&remap_province=tay-ninh&remap_region=S&remap_seg=…&remap_state=…&remap_show=hosp,hist,review&remap_layer=site&remap_q=…#mt1 */
(() => {
'use strict';
const M = window.RE_MAP;
if (!M) return;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fin = v => typeof v === 'number' && Number.isFinite(v);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: 0, maximumFractionDigits: d}) : '';
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const when = s => { if (!s) return ''; let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (m) return `${m[3]}/${m[2]}/${m[1]}`; m = /^(\d{4})-(\d{2})$/.exec(s); if (m) return `${m[2]}/${m[1]}`;
  m = /^(\d{4})Q([1-4])$/.exec(s); if (m) return `Q${m[2]}/${m[1]}`; m = /^(\d{4})M(\d{1,2})$/.exec(s); if (m) return `${m[2]}T/${m[1]}`; return s; };
const LEAF = {js: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', jsI: 'sha512-puJW3E/qXDqYp9IfhAI54BJEaWIfloJ7JWs7OeD5i6ruC9JZL1gERT1wjtwXFlh7CjE7ZJ+/vcRZRkIYIb6p4g==',
  css: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css', cssI: 'sha512-h9FcoyWjHcOcmEVkxOfTLnmZFWIH0iZhZT1H2TbOq55xssQGEJHEaIm+PgoUaZbRvQTNTluNOEfb1ZRy6D3BOw=='};
const GEO_SRC = '../data/kcn-parks-geo.js' + (M.meta.geo_v ? '?v=' + M.meta.geo_v : '');
const VN = [[8.3, 102.1], [23.4, 109.6]], NAVY = '#1D2678';
const BINS = [[1, '#E6E1F3'], [3, '#C3B8E4'], [6, '#8E7CC9'], [12, '#5B4AA8'], [Infinity, '#2E2470']];
const BIN_L = ['1 hồ sơ', '2–3', '4–6', '7–12', 'Từ 13'];
const binColor = n => BINS.find(b => n <= b[0])[1];
const REGIONS = [['vn', 'Việt Nam'], ['N', 'Bắc'], ['C', 'Trung'], ['S', 'Nam']];
const SHOW = [['hosp', 'hospitality_mixed', 'Nghỉ dưỡng và hỗn hợp'], ['hist', 'historical', 'Lịch sử'], ['review', 'review', 'Đang rà soát (chỉ danh sách)']];
const AREA_TOT = /^Toàn khu/;  // tổng ha chỉ cộng diện tích toàn khu của hồ sơ gốc
// 02/12/2026: lớp hạ tầng (OpenStreetMap, data/re-infra-geo.js, scripts/build_re_infra.py), mặc định tắt, nạp khi bật lần đầu. Theo mẫu kcn-map.js.
// Khác KCN: mỗi đường là {n: tên hoặc '', p: [[lat, lon], …]}; vành đai, metro có tên thì rê chuột hiện tên + trạng thái.
const INFRA = [['mw', 'Cao tốc'], ['ring', 'Vành đai'], ['metro', 'Metro'], ['air', 'Sân bay']];
const INFRA_SRC = '../data/re-infra-geo.js';
const IC = {mw: '#B45309', ring: '#7C3AED', metro: '#0E7C86', air: '#1D2678'};
const IW = {mw: 2.0, ring: 2.2, metro: 3.0}, IDASH = {mw: '6 5', ring: '6 4', metro: '4 4'};

/* ---------- dữ liệu ---------- */
const PRJ = new Map(M.projects.map(p => [p.id, p]));
const KIDS = M.projects.reduce((m, p) => { if (p.parent) (m.get(p.parent) || m.set(p.parent, []).get(p.parent)).push(p); return m; }, new Map());
const PROV = new Map(M.provinces.map(p => [p.name, p]));
const PSLUG = new Map(M.provinces.map(p => [p.slug, p.name]));
const STATE_L = Object.fromEntries(M.state_cat);
const srcTxt = id => { const s = M.sources[id]; return s ? `${s.source_name}${s.publication_or_observation ? ' (' + when(s.publication_or_observation) + ')' : ''}${s.tier === 'secondary' ? ' · nguồn thứ cấp' : ''}` : id; };
const shortProv = n => String(n || '').replace(/^Thành phố /, 'TP. ').replace('TP. Hồ Chí Minh', 'TP.HCM');
// Tìm theo tên thương mại, tên hồ sơ/alias ghi trong nguồn, mã, địa danh (kể cả địa danh cũ). Không quét cả câu ghi chú để tránh khớp nhầm ("Tách khỏi Gladia").
const alias = p => [...String(p.note || '').matchAll(/(?:Tên hồ sơ|Alias)\s+([^.]+)/g)].map(m => m[1]).join(' ');
const hay = p => fold([p.name, p.id, p.locality, alias(p), p.links.map(l => l.ticker).join(' '), (p.relations || []).map(r => r.legal_or_related_entity).join(' ')].join(' '));
const HAY = new Map(M.projects.map(p => [p.id, hay(p)]));

const st = {region: 'vn', prov: null, ticker: 'all', seg: 'all', state: 'all', show: [], layer: 'province', q: '', sel: null, infra: []};
const tks = () => (st.ticker === 'all' ? [] : st.ticker.split(','));
const one = () => (tks().length === 1 ? tks()[0] : null);
const P = {region: 'remap_region', prov: 'remap_province', ticker: 'remap_ticker', seg: 'remap_seg', state: 'remap_state', show: 'remap_show', layer: 'remap_layer', q: 'remap_q', infra: 'remap_infra'};
function readUrl() {
  const u = new URL(location.href).searchParams;
  st.region = REGIONS.some(r => r[0] === u.get(P.region)) ? u.get(P.region) : 'vn';
  st.prov = PSLUG.get(u.get(P.prov)) || null;
  const t = M.tickers.filter(x => (u.get(P.ticker) || '').toUpperCase().split(',').includes(x)); st.ticker = t.length ? t.join(',') : 'all';
  st.seg = M.segments.includes(u.get(P.seg)) ? u.get(P.seg) : 'all';
  st.state = STATE_L[u.get(P.state)] ? u.get(P.state) : 'all';
  st.show = (u.get(P.show) || '').split(',').filter(x => SHOW.some(s => s[0] === x));
  st.layer = u.get(P.layer) === 'site' ? 'site' : 'province';
  st.q = u.get(P.q) || '';
  st.infra = (u.get(P.infra) || '').split(',').filter(x => INFRA.some(i => i[0] === x));
}
function writeUrl(replace) {  // replace: đổi lớp hạ tầng không tạo bước Back (Back giữ nguyên khung nhìn)
  const u = new URL(location.href);
  const val = {region: st.region === 'vn' ? '' : st.region, prov: st.prov ? PROV.get(st.prov)?.slug : '', ticker: st.ticker === 'all' ? '' : st.ticker, seg: st.seg === 'all' ? '' : st.seg,
    state: st.state === 'all' ? '' : st.state, show: st.show.join(','), layer: st.layer === 'province' ? '' : st.layer, q: st.q.trim(), infra: st.infra.join(',')};
  Object.entries(P).forEach(([k, p]) => { if (val[k]) u.searchParams.set(p, val[k]); else u.searchParams.delete(p); });
  if (u.href !== location.href) history[replace ? 'replaceState' : 'pushState']({remap: 1}, '', u);
}
const groupOn = g => g === 'housing' || st.show.includes(SHOW.find(s => s[1] === g)?.[0]);
// Hồ sơ khớp bộ lọc. onMap = chỉ hồ sơ được tô/đếm trên bản đồ (bỏ nhóm Đang rà soát, bỏ hồ sơ chưa rõ tỉnh).
function match(ignoreProv) {
  const q = fold(st.q.trim());
  return M.projects.filter(p => groupOn(p.display_group) && (st.ticker === 'all' || p.links.some(l => tks().includes(l.ticker)))
    && (st.region === 'vn' || p.region === st.region) && (ignoreProv || !st.prov || p.province === st.prov)
    && (st.seg === 'all' || p.segment === st.seg) && (st.state === 'all' || p.state_cat === st.state) && (!q || HAY.get(p.id).includes(q)));
}
// Gom theo khóa dự án gốc: một thẻ, một lần đếm cho mỗi top_id.
function tops(rs) {
  const m = new Map();
  rs.forEach(p => { const o = m.get(p.top_id) || {top: PRJ.get(p.top_id), hit: []}; o.hit.push(p); m.set(p.top_id, o); });
  return [...m.values()].sort((a, b) => (a.top.province || 'zz').localeCompare(b.top.province || 'zz', 'vi') || a.top.name.localeCompare(b.top.name, 'vi'));
}
const onMap = o => o.top.display_group !== 'review' && o.top.province;
const byProv = ts => ts.filter(onMap).reduce((m, o) => m.set(o.top.province, (m.get(o.top.province) || 0) + 1), new Map());

/* ---------- khung ---------- */
let L = null, G = null, map = null, lay = {}, root = null, moved = false;
function skeleton() {
  const s = el('section', 'rm-sec km of-wide'); s.id = 're-map';
  s.innerHTML = `<header class="rm-h"><h3>Bản đồ dự án nhà ở của doanh nghiệp niêm yết</h3><p>Dữ liệu khởi tạo ${esc(when(M.meta.reviewed_on))}, danh mục chưa đầy đủ; vị trí cấp tỉnh.</p></header>
  <div class="km-bar" role="group" aria-label="Bộ lọc bản đồ">
    <div class="km-seg" data-k="region" role="group" aria-label="Vùng"></div>
    <label><span>Tỉnh/thành</span><select data-k="prov" aria-label="Tỉnh/thành"></select></label>
    <label><span>Loại sản phẩm</span><select data-k="seg" aria-label="Loại sản phẩm"></select></label>
    <label><span>Trạng thái</span><select data-k="state" aria-label="Trạng thái"></select></label>
    <label class="km-q"><span>Tìm</span><input type="search" placeholder="Tên dự án, mã, địa danh cũ…" aria-label="Tìm dự án"></label>
    <button type="button" class="km-clear">Xóa bộ lọc</button>
  </div>
  <div class="km-tks" role="group" aria-label="Chọn mã"><span class="km-tkl">Mã</span><div class="km-tkb"></div></div>
  <div class="km-bar km-bar2"><div class="km-show" role="group" aria-label="Nhóm hiển thị"></div><div class="km-seg" data-k="layer" role="group" aria-label="Lớp dữ liệu"></div></div>
  <div class="km-tks km-infra" role="group" aria-label="Lớp hạ tầng"><span class="km-tkl">Hạ tầng</span><div class="km-ifb"></div></div>
  <div class="km-grid">
    <div class="card km-mapcard" data-block-id="re-map" data-update-kind="periodic" data-cadence="quarterly" data-refresh-status="snapshot">
      <div class="km-map" tabindex="0" aria-label="Bản đồ dự án nhà ở theo tỉnh"></div>
      <div class="km-status">Đang tải bản đồ…</div>
      <div class="km-tools"><button type="button" data-t="in" title="Phóng to" aria-label="Phóng to">+</button><button type="button" data-t="out" title="Thu nhỏ" aria-label="Thu nhỏ">−</button>
        <button type="button" data-t="reset" title="Về khung mặc định" aria-label="Về khung mặc định">⟲</button><button type="button" data-t="fs" title="Toàn màn hình" aria-label="Toàn màn hình">⛶</button></div>
      <div class="km-legend" aria-live="polite"></div>
    </div>
    <aside class="card km-side" aria-label="Danh sách dự án">
      <div class="km-sel"></div><div class="km-kpis"></div><div class="km-sum"></div>
      <div class="km-list" tabindex="0"></div>
      <div class="km-foot"><button type="button" class="km-csv">Tải CSV theo bộ lọc</button></div>
    </aside>
  </div>
  <div class="pw-src km-src"></div>`;
  return s;
}
function controls() {
  const seg = (k, opts) => { $(`.km-seg[data-k="${k}"]`, root).innerHTML = opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${st[k] === v}">${esc(t)}</button>`).join(''); };
  seg('region', REGIONS); seg('layer', [['province', 'Hiện diện theo tỉnh'], ['site', 'Vị trí dự án']]);
  const sel = (k, opts) => { $(`select[data-k="${k}"]`, root).innerHTML = opts.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join(''); };
  sel('prov', [['', 'Mọi tỉnh/thành']].concat(M.provinces.filter(p => M.projects.some(x => x.province === p.name)).sort((a, b) => a.name.localeCompare(b.name, 'vi')).map(p => [p.name, shortProv(p.name)])));
  sel('seg', [['all', 'Mọi loại']].concat(M.segments.map(s => [s, s])));
  sel('state', [['all', 'Mọi trạng thái']].concat(M.state_cat));
  const core = M.tickers.filter(t => M.core.includes(t)), ext = M.tickers.filter(t => !M.core.includes(t));
  const chip = t => `<label class="km-tkc" title="${esc(M.exchange[t] || '')}"><input type="checkbox" value="${t}"><span>${t}</span></label>`;
  $('.km-tkb', root).innerHTML = `<button type="button" class="km-tkall">Tất cả mã</button>${core.map(chip).join('')}<span class="km-tksep">Mở rộng</span>${ext.map(chip).join('')}`;
  $('.km-show', root).innerHTML = '<span class="km-chip km-on1">Nhà ở</span>' + SHOW.map(([k, , t]) => `<label class="km-tkc"><input type="checkbox" value="${k}"><span>${esc(t)}</span></label>`).join('');
  $('.km-ifb', root).innerHTML = INFRA.map(([k, t]) => `<label class="km-tkc km-if${st.infra.includes(k) ? ' on' : ''}"><input type="checkbox" value="${k}"${st.infra.includes(k) ? ' checked' : ''}><i class="km-ifi km-ifi-${k}" aria-hidden="true"></i><span>${esc(t)}</span></label>`).join('');
  $('.km-q input', root).value = st.q;
}
function bind() {
  root.addEventListener('click', e => {
    const b = e.target.closest('.km-seg button'); if (b) { const k = b.parentElement.dataset.k; if (st[k] !== b.dataset.v) { st[k] = b.dataset.v; if (k === 'region') { st.prov = null; moved = false; } update(true, k === 'region'); } return; }
    if (e.target.closest('.km-unprov')) { st.prov = null; update(true); return; }
    if (e.target.closest('.km-tkall')) { setTk([]); return; }
    if (e.target.closest('.km-clear')) { Object.assign(st, {region: 'vn', prov: null, ticker: 'all', seg: 'all', state: 'all', show: [], q: '', sel: null}); $('.km-q input', root).value = ''; moved = false; update(true, true); return; }
    if (e.target.closest('.km-csv')) { csv(); return; }
    const c = e.target.closest('[data-rm-top]'); if (c && e.target.closest('summary') && !e.target.closest('.km-kid')) { st.sel = c.dataset.rmTop; focusTop(st.sel); }
  });
  root.addEventListener('change', e => {
    // Lớp hạ tầng: chỉ vẽ lại lớp đường/ghim + chú giải, không đụng bộ lọc hồ sơ, không căn lại khung.
    if (e.target.closest('.km-ifb input')) { st.infra = $$('.km-ifb input:checked', root).map(x => x.value); $$('.km-ifb label', root).forEach(l => l.classList.toggle('on', l.querySelector('input').checked)); writeUrl(true); infraFailed = false; infra(); return; }
    const s =e.target.closest('select[data-k]'); if (s) { st[s.dataset.k] = s.value || (s.dataset.k === 'prov' ? null : 'all'); if (s.dataset.k === 'prov') moved = false; update(true, s.dataset.k === 'prov'); return; }
    if (e.target.closest('.km-tkb input')) { setTk($$('.km-tkb input:checked', root).map(x => x.value)); return; }
    if (e.target.closest('.km-show input')) { st.show = $$('.km-show input:checked', root).map(x => x.value); update(true); }
  });
  let tq; $('.km-q input', root).addEventListener('input', e => { clearTimeout(tq); tq = setTimeout(() => { st.q = e.target.value; update(true); }, 250); });
  addEventListener('popstate', () => { if (!root?.isConnected) return; readUrl(); $('.km-q input', root).value = st.q; moved = false; update(false, true); });
}
function setTk(list) { const sel = M.tickers.filter(x => list.includes(x)), t = sel.length ? sel.join(',') : 'all'; if (t === st.ticker) return; st.ticker = t; st.sel = null; moved = false; update(true, true); }
function update(push, fit) {
  if (push) writeUrl();
  $$('.km-seg button', root).forEach(b => b.setAttribute('aria-pressed', String(st[b.parentElement.dataset.k] === b.dataset.v)));
  $('select[data-k="prov"]', root).value = st.prov || ''; $('select[data-k="seg"]', root).value = st.seg; $('select[data-k="state"]', root).value = st.state;
  $$('.km-tkb input', root).forEach(x => { x.checked = tks().includes(x.value); x.parentElement.classList.toggle('on', x.checked); });
  $('.km-tkall', root).setAttribute('aria-pressed', String(st.ticker === 'all'));
  $$('.km-show input', root).forEach(x => { x.checked = st.show.includes(x.value); x.parentElement.classList.toggle('on', x.checked); });
  $$('.km-ifb input', root).forEach(x => { x.checked = st.infra.includes(x.value); x.parentElement.classList.toggle('on', x.checked); });
  panel(); if (map) { drawMap(); if (fit) fitView(); }
}

/* ---------- panel ---------- */
function panel() {
  const all = tops(match(false)), rev = all.filter(o => o.top.display_group === 'review'), ts0 = all.filter(o => o.top.display_group !== 'review'), mapped = ts0.filter(onMap), withDate = ts0.filter(o => o.hit.some(p => p.as_of)).length, ts = all;
  const scope = [st.ticker === 'all' ? 'Tất cả mã' : tks().join(', '), REGIONS.find(r => r[0] === st.region)[1], st.seg === 'all' ? null : st.seg, st.state === 'all' ? null : STATE_L[st.state],
    ['Nhà ở'].concat(SHOW.filter(s => st.show.includes(s[0])).map(s => s[2].replace(' (chỉ danh sách)', ''))).join(' + '), st.q.trim() ? `"${st.q.trim()}"` : null].filter(Boolean).join(' · ');
  $('.km-sel', root).innerHTML = `<div class="km-scope">${esc(scope)}</div>` + (st.prov ? `<div class="km-provf"><b>${esc(st.prov)}</b><button type="button" class="km-unprov">Bỏ lọc tỉnh</button></div>` : '');
  $('.km-csv', root).disabled = !ts.length;
  const cos = tks().map(t => M.companies.find(c => c.ticker === t)).filter(Boolean);
  $('.km-kpis', root).innerHTML = `<dl><div><dt>Hồ sơ cấp tổng hợp</dt><dd>${nf(ts0.length)}</dd></div><div><dt>Tỉnh/thành</dt><dd>${nf(byProv(ts).size)}</dd></div>` +
    `<div><dt>Hồ sơ có mốc (ngày/kỳ)</dt><dd>${nf(withDate)}</dd></div></dl>` +
    `<p class="km-note">Đếm theo khóa dự án gốc; phân khu không tăng bộ đếm. Xác định được tỉnh: ${nf(mapped.length)} · đủ để vẽ vị trí chi tiết: ${nf(ts0.filter(o => o.top.location_precision === 'verified_site').length)}.${rev.length ? ` Đang rà soát (chỉ danh sách, không đếm): ${nf(rev.length)}.` : ''}</p>` +
    (cos.length ? `<p class="km-note">${cos.map(c => `${esc(c.ticker)}: ${nf(c.project_and_phase_records)} dòng hồ sơ trong dữ liệu${c.is_complete_portfolio ? '' : ', chưa phải danh mục đầy đủ'}`).join(' · ')}</p>` : '');
  // Tổng ha: chỉ diện tích toàn khu của hồ sơ gốc, ghi độ phủ n/N.
  const tot = ts0.filter(o => fin(o.top.area_ha) && AREA_TOT.test(o.top.area_scope || '') && o.hit.includes(o.top));
  const n = ts0.filter(o => o.hit.includes(o.top)).length;
  $('.km-sum', root).innerHTML = `<span>Diện tích toàn khu</span><b>${tot.length ? nf(tot.reduce((s, o) => s + o.top.area_ha, 0), 1) + ' ha' : '—'}</b><span>có số tại ${tot.length}/${n} hồ sơ gốc; không cộng phân khu</span>`;
  $('.km-list', root).innerHTML = ts.length ? ts.map(cardHtml).join('') : '<p class="km-note">Không có hồ sơ trong bộ lọc.</p>';
  if (st.sel) { const c = $(`[data-rm-top="${CSS.escape(st.sel)}"]`, root); if (c) { c.open = true; c.classList.add('km-on'); } }
}
const areaTxt = p => (fin(p.area_ha) ? `${nf(p.area_ha, 2)} ha · ${esc(p.area_scope || 'chưa ghi loại diện tích')}` : '');
const linkTxt = p => p.links.map(l => `<span class="km-rel${l.owner ? '' : ' km-sub'}"><b>${esc(l.ticker)}</b> ${esc(l.role)}</span>`).join('');
function detail(p) {
  const rel = (p.relations || []).map(r => `<li><b>${esc(r.ticker)}</b> · ${esc(r.legal_or_related_entity)} · ${esc(r.role)}${r.effective_from ? ' · từ ' + esc(when(r.effective_from)) : ''}${r.effective_to ? ' · đến ' + esc(when(r.effective_to)) : ''}<br><span class="km-mut">${esc(r.note || '')} · ${esc(srcTxt(r.source_id))}</span></li>`).join('');
  const obs = (p.observations || []).map(o => `<li>${esc(o.metric)}: <b>${nf(o.value, 2)} ${esc(o.unit)}</b> · ${esc(when(o.period))}<br><span class="km-mut">${esc(o.note || '')} · ${esc(srcTxt(o.source_id))}</span></li>`).join('');
  return `<dl>
    <dt>Địa bàn</dt><dd>${esc(p.province ? shortProv(p.province) : 'Chưa xác minh')}${p.locality ? ` · hồ sơ ghi: ${esc(p.locality)}` : ''}</dd>
    <dt>Loại sản phẩm</dt><dd>${esc(p.segment)} · ${esc(M.groups[p.display_group])}</dd>
    <dt>Trạng thái</dt><dd>${esc(p.state)}${p.as_of ? ' · ' + esc(when(p.as_of)) : ''}</dd>
    <dt>Diện tích</dt><dd>${areaTxt(p) || '<span class="km-mut">Chưa có số</span>'}${p.area_source_id ? ` <span class="km-mut">· ${esc(srcTxt(p.area_source_id))}</span>` : ''}</dd>
    <dt>Vị trí</dt><dd>${p.location_precision === 'province_only' ? 'Cấp tỉnh, không đặt ghim' : esc(p.location_precision)}</dd>
    ${p.note ? `<dt>Ghi chú nguồn</dt><dd class="km-mut">${esc(p.note)}</dd>` : ''}
    <dt>Nguồn</dt><dd class="km-mut">${esc(p.source_ids.map(srcTxt).join(' · '))}</dd></dl>
    ${rel ? `<div class="km-h5">Pháp nhân, quyền lợi</div><ul class="km-rl">${rel}</ul>` : ''}${obs ? `<div class="km-h5">Số liệu cấp ${p.parent ? 'phân khu' : 'hồ sơ'}</div><ul class="km-rl">${obs}</ul>` : ''}
    <p class="km-mut">Khóa: ${esc(p.id)}${p.parent ? ' · thuộc ' + esc(p.parent) : ''}</p>`;
}
function cardHtml(o) {
  const t = o.top, selfHit = o.hit.includes(t), kids = KIDS.get(t.id) || [], hitKids = o.hit.filter(p => p !== t);
  const head = selfHit ? t : hitKids[0];
  const title = selfHit ? t.name : hitKids.map(p => p.name).join(', ');
  const crumb = selfHit ? '' : `<span class="km-crumb">Thuộc dự án mẹ: ${esc(t.name)} (${esc(t.ticker)})</span>`;
  const kidList = kids.length ? `<div class="km-h5">Phân khu, giai đoạn (${kids.length})</div>` + kids.map(k => `<details class="km-kid${o.hit.includes(k) ? ' km-hit' : ''}"><summary><b>${esc(k.name)}</b> <span class="km-mut">${esc(k.segment)} · ${esc(k.state)}${k.as_of ? ' · ' + esc(when(k.as_of)) : ''}</span>${k.links.some(l => !l.owner) ? ' ' + linkTxt(k) : ''}</summary>${detail(k)}</details>`).join('') : '';
  return `<details class="km-card" data-rm-top="${esc(t.id)}"><summary><span class="km-n">${esc(title)}</span>${crumb}
    <span class="km-p">${esc(head.province ? shortProv(head.province) : 'Địa bàn chờ xác minh')}${head.locality ? ' · ' + esc(head.locality) : ''}</span>
    <span class="km-st"><i class="km-chip">${esc(head.segment)}</i><i class="km-chip">${esc(head.state)}${head.as_of ? ' · ' + esc(when(head.as_of)) : ''}</i>${head.display_group !== 'housing' ? `<i class="km-chip km-g">${esc(M.groups[head.display_group])}</i>` : ''}</span>
    <span class="km-rels">${linkTxt(head)}</span>${fin(head.area_ha) ? `<span class="km-a">${areaTxt(head)}</span>` : ''}${head.province ? '<span class="km-loc">Vị trí cấp tỉnh</span>' : ''}</summary>
    <div class="km-d">${detail(t)}${kidList}</div></details>`;
}

/* ---------- bản đồ ---------- */
function loadScript(src, integrity) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; if (integrity) { s.integrity = integrity; s.crossOrigin = 'anonymous'; } s.onload = ok; s.onerror = () => no(new Error('Không tải được ' + src)); document.head.append(s); }); }
function loadCss(href, integrity) { if ($(`link[href="${href}"]`)) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; if (integrity) { l.integrity = integrity; l.crossOrigin = 'anonymous'; } document.head.append(l); }
async function boot() {
  try {
    loadCss(LEAF.css, LEAF.cssI);
    await Promise.all([window.L ? null : loadScript(LEAF.js, LEAF.jsI), window.KCN_PARKS_GEO ? null : loadScript(GEO_SRC)]);
    L = window.L; G = window.KCN_PARKS_GEO; if (!L || !G) throw new Error('thiếu thư viện hoặc ranh giới');
    initMap(); $('.km-status', root)?.remove(); drawMap(); fitView();
  } catch (e) { const s = $('.km-status', root); if (s) s.textContent = 'Không tải được bản đồ; danh sách bên cạnh vẫn dùng được.'; root.classList.add('km-nomap'); console.warn(e); }
}
function initMap() {
  const box = $('.km-map', root);
  map = L.map(box, {zoomControl: false, attributionControl: true, minZoom: 4, maxZoom: 12, zoomSnap: 0.25, preferCanvas: true});
  map.attributionControl.setPrefix('').addAttribution('Ranh giới: Natural Earth, hợp nhất 34 tỉnh theo Nghị quyết 202/2025/QH15');
  map.createPane('kmLand').style.zIndex = 300; map.createPane('kmProv').style.zIndex = 400;
  const css = getComputedStyle(root);
  L.geoJSON({type: 'FeatureCollection', features: G.land.map(f => ({type: 'Feature', properties: {code: f.code}, geometry: {type: 'MultiPolygon', coordinates: f.polys}}))},
    {renderer: L.canvas({pane: 'kmLand'}), pane: 'kmLand', interactive: false, style: f => ({color: css.getPropertyValue('--km-cty').trim() || '#9aa3b2', weight: 0.8, fillColor: f.properties.code === 'VNM' ? 'transparent' : (css.getPropertyValue('--km-land').trim() || '#eef0f3'), fillOpacity: 1})}).addTo(map);
  lay.prov = L.geoJSON({type: 'FeatureCollection', features: G.provinces.map(p => ({type: 'Feature', properties: {name: p.name}, geometry: {type: 'MultiPolygon', coordinates: p.polys}}))},
    {renderer: L.canvas({pane: 'kmProv', padding: 0.3}), pane: 'kmProv', onEachFeature: (f, ly) => {
      ly.bindTooltip(() => tipProv(f.properties.name), {sticky: true, className: 'km-tip', direction: 'top', offset: [0, -6]});
      ly.on('mouseover', () => ly.setStyle({weight: 2, color: NAVY})); ly.on('mouseout', () => styleProv());
      ly.on('click', () => { const n = f.properties.name; st.prov = st.prov === n ? null : n; st.sel = null; update(true); });
    }}).addTo(map);
  lay.top = L.layerGroup().addTo(map);
  Object.values(G.meta.islands || {}).forEach(i => L.marker(i.at, {interactive: false, icon: L.divIcon({className: 'km-label isl', html: esc(i.name), iconSize: null})}).addTo(lay.top));
  lay.marks = L.layerGroup().addTo(map);
  // Canvas phủ kín khung nên chặn rê chuột/bấm vào tỉnh ở lớp dưới: tắt nhận chuột cả pane; đường có tên (vành đai, metro) vẽ bằng SVG
  // cùng pane vì path .leaflet-interactive vẫn nhận chuột. Thêm canvas trước SVG để đường có tên luôn nằm trên.
  const ip = map.createPane('kmInfra'); ip.style.zIndex = 430; ip.style.pointerEvents = 'none';
  lay.infra = L.layerGroup().addTo(map); lay.rInfra = L.canvas({pane: 'kmInfra'}).addTo(map); lay.rInfraHit = L.svg({pane: 'kmInfra'}).addTo(map);
  const card = $('.km-mapcard', root);
  $('.km-tools', root).addEventListener('click', e => {
    const t = e.target.closest('button')?.dataset.t; if (!t) return;
    if (t === 'in') map.zoomIn(); if (t === 'out') map.zoomOut();
    if (t === 'reset') { moved = false; st.prov = null; st.sel = null; update(true); fitView(); }
    if (t === 'fs') { if (document.fullscreenElement) document.exitFullscreen(); else card.requestFullscreen?.(); }
  });
  document.addEventListener('fullscreenchange', () => setTimeout(() => map.invalidateSize(), 80));
  map.on('dragstart', () => { moved = true; });
  const refit = () => { if (box.offsetWidth) { map.invalidateSize(); if (!moved) fitView(); } };
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting && refit())).observe(box);
  let last = 0; new ResizeObserver(() => { const w = box.offsetWidth; if (!w || Math.abs(w - last) < 30) return; last = w; refit(); }).observe(box);
}
function tipProv(name) {
  const pv = PROV.get(name), n = byProv(tops(match(true))).get(name) || 0;
  return `<b>${esc(name)}</b>${(pv?.old || []).length > 1 ? `<div class="km-mut">Gồm địa giới cũ: ${esc(pv.old.join(', '))}</div>` : ''}` +
    `<div>${n ? nf(n) + ' hồ sơ cấp tổng hợp trong bộ lọc' : 'Chưa có dữ liệu trong phạm vi theo dõi'}</div>`;
}
function styleProv() {
  const cnt = byProv(tops(match(true))), css = getComputedStyle(root), land = css.getPropertyValue('--km-land').trim() || '#eef0f3', line = css.getPropertyValue('--km-border').trim() || '#c6ccd6';
  lay.prov.eachLayer(ly => {
    const n = ly.feature.properties.name, v = cnt.get(n) || 0, inReg = st.region === 'vn' || PROV.get(n)?.region === st.region;
    ly.setStyle({fillColor: !v ? land : one() ? NAVY : binColor(v), fillOpacity: inReg ? (v ? (st.layer === 'site' ? 0.35 : 0.88) : 1) : 0.45, color: n === st.prov ? '#c98a00' : line, weight: n === st.prov ? 2.6 : 0.7});
    if (n === st.prov) ly.bringToFront();
  });
}
function drawMap() { styleProv(); drawMarks(); legend(); infra(); }
/* ---------- lớp hạ tầng (OSM) ---------- */
let infraLoading = null, infraKey = null, infraAttr = false, infraFailed = false;  // infraFailed: tải hỏng thì chỉ thử lại khi người dùng bấm chip
function infra() {
  if (!map || !lay.infra) return;
  if (st.infra.length && !window.RE_INFRA) { if (!infraLoading && !infraFailed) infraLoading = loadScript(INFRA_SRC).then(() => infra()).catch(e => { infraLoading = null; infraFailed = true; console.warn(e); }); return; }
  const I = window.RE_INFRA;
  if (I && !infraAttr) { infraAttr = true; map.attributionControl.addAttribution('Hạ tầng: © OpenStreetMap contributors'); }
  // Đường/ghim không phụ thuộc bộ lọc hồ sơ: chỉ vẽ lại khi đổi lớp bật.
  const key = I ? st.infra.join(',') : ''; if (key === infraKey) return; infraKey = key;
  lay.infra.clearLayers(); legend();
  if (!I || !st.infra.length) return;
  const line = (e, k, build) => {
    if (!e || !Array.isArray(e.p) || e.p.length < 2) return;
    const tip = (k === 'ring' || k === 'metro') && e.n;
    const pl = L.polyline(e.p, {renderer: tip ? lay.rInfraHit : lay.rInfra, pane: 'kmInfra', interactive: !!tip, color: IC[k], weight: IW[k], opacity: 0.9, dashArray: build ? IDASH[k] : null});
    if (tip) pl.bindTooltip(`<b>${esc(e.n)}</b><div class="km-mut">${build ? 'Đang xây dựng' : 'Đang khai thác'}</div>`, {sticky: true, className: 'km-tip', direction: 'top', offset: [0, -6]});
    pl.addTo(lay.infra);
  };
  // Thứ tự vẽ: cao tốc, vành đai, metro trên cùng.
  ['mw', 'ring', 'metro'].filter(k => st.infra.includes(k)).forEach(k => { ((I.lines || {})[k + '_open'] || []).forEach(e => line(e, k, false)); ((I.lines || {})[k + '_build'] || []).forEach(e => line(e, k, true)); });
  if (st.infra.includes('air')) (I.airports || []).filter(a => Array.isArray(a.at)).forEach(a => L.marker(a.at, {pane: 'markerPane', keyboard: false, icon: L.divIcon({className: 'km-ifm km-ifm-air', html: '✈', iconSize: [18, 18], iconAnchor: [9, 9]})})
    .bindTooltip(`<b>${esc(a.name || a.iata)}</b>${a.iata ? `<div class="km-mut">Mã IATA ${esc(a.iata)}</div>` : ''}`, {className: 'km-tip', direction: 'top', offset: [0, -8]}).addTo(lay.infra));
}
function drawMarks() {
  lay.marks.clearLayers();
  const cnt = byProv(tops(match(true)));
  // Không có tọa độ xác minh trong dữ liệu: cả hai lớp chỉ đặt nhãn tổng hợp ở tâm tỉnh, không ghim dự án.
  cnt.forEach((n, name) => { const c = PROV.get(name)?.center; if (!c) return;
    const html = st.layer === 'province' && one() ? `${esc(one())}${n > 1 ? ' · ' + n : ''}` : String(n);
    L.marker(c, {interactive: false, icon: L.divIcon({className: 'km-badge' + (st.layer === 'site' ? ' pl' : one() ? ' tk' : ''), html, iconSize: null})}).addTo(lay.marks); });
}
function legend() {
  const lg = $('.km-legend', root); if (!lg) return;
  const sw = (c, t, cls = '') => `<div class="km-sw"><i class="${cls}" style="background:${c}"></i>${esc(t)}</div>`;
  lg.innerHTML = (st.layer === 'province'
    ? (one() ? `<b>Hiện diện theo tỉnh · ${esc(one())}</b>${sw(NAVY, 'Tỉnh/thành có hồ sơ trong bộ lọc')}<small>Nhãn: mã · số hồ sơ</small>`
      : `<b>Hồ sơ cấp tổng hợp theo tỉnh</b>${BIN_L.map((t, i) => sw(BINS[i][1], t)).join('')}`)
    : `<b>Vị trí dự án</b>${sw(NAVY, 'Có tọa độ xác minh: 0 hồ sơ', 'c')}${sw('#fff', 'Vị trí cấp tỉnh (số trên tỉnh)', 'c pl')}<small>Dữ liệu chỉ cấp tỉnh nên chưa có ghim dự án.</small>`) +
    `${sw(getComputedStyle(root).getPropertyValue('--km-land').trim() || '#eef0f3', 'Chưa có dữ liệu trong phạm vi theo dõi')}`;
  const I = window.RE_INFRA;
  if (st.infra.length && I) {
    const ln = (k, t, dash) => `<div class="km-sw"><i class="km-ln" style="border-top:${k === 'metro' ? 3 : 2.5}px ${dash ? 'dashed' : 'solid'} ${IC[k]}"></i>${esc(t)}</div>`;
    const both = k => { const t = INFRA.find(i => i[0] === k)[1]; return st.infra.includes(k) ? ln(k, t + ' đang khai thác') + ln(k, t + ' đang xây dựng', true) : ''; };
    lg.innerHTML += '<b class="km-lgh">Hạ tầng</b>' + both('mw') + both('ring') + both('metro')
      + (st.infra.includes('air') ? '<div class="km-sw"><i class="km-ifi km-ifi-air"></i>Sân bay (có mã IATA)</div>' : '')
      + `<small>Hạ tầng: OpenStreetMap, trích ${esc(((I.meta || {}).fetched || '').split('-').reverse().join('/'))}; trạng thái theo nhãn OSM</small>`;
  }
  lg.innerHTML += '<small>Ranh giới 34 tỉnh hiện hành</small>';
}
function fitView() {
  if (!map) return;
  const want = new Set(tops(match(true)).filter(onMap).map(o => o.top.province)); let b = null;
  const rings = a => (a.length && a[0] instanceof L.LatLng ? [a] : a.flatMap(rings));
  const pick = n => (st.ticker !== 'all' || st.q.trim() || st.seg !== 'all' || st.state !== 'all') ? want.has(n) : (st.region !== 'vn' && PROV.get(n)?.region === st.region);
  lay.prov.eachLayer(ly => { const n = ly.feature.properties.name; if (!pick(n)) return;
    rings(ly.getLatLngs()).filter(r => r.reduce((s, p) => s + p.lng, 0) / r.length < 110.2).forEach(r => { const rb = L.latLngBounds(r); b = b ? b.extend(rb) : rb; }); });
  if (b) map.fitBounds(b, {padding: [24, 24], maxZoom: 8}); else map.fitBounds(VN);
}
function focusTop(id) {
  const t = PRJ.get(id); if (!t) return;
  $$('.km-card.km-on', root).forEach(c => { if (c.dataset.rmTop !== id) c.classList.remove('km-on'); });
  $(`[data-rm-top="${CSS.escape(id)}"]`, root)?.classList.add('km-on');
  if (!map || !t.province) return;
  if (t.location_precision === 'verified_site' && t.latitude) { map.setView([t.latitude, t.longitude], Math.max(map.getZoom(), 11)); return; }
  lay.prov.eachLayer(ly => { if (ly.feature.properties.name === t.province) { ly.setStyle({color: '#c98a00', weight: 3}); ly.bringToFront(); setTimeout(styleProv, 1600); } });
}

/* ---------- CSV ---------- */
function csv() {
  const head = ['top_id (khóa đếm hồ sơ cấp tổng hợp)', 'project_id', 'parent_id', 'ten_du_an', 'ma', 'vai_tro_ma', 'phap_nhan_lien_quan', 'tinh_hien_hanh', 'tinh_theo_nguon', 'dia_danh_ho_so', 'vung',
    'loai_san_pham', 'nhom_hien_thi', 'trang_thai_nguon', 'nhom_trang_thai', 'ngay_hoac_ky', 'dien_tich_ha', 'pham_vi_dien_tich', 'nguon_dien_tich', 'do_chinh_xac_vi_tri', 'vi_do', 'kinh_do',
    'so_lieu (chi tiêu=giá trị đơn vị, kỳ, loại bản ghi)', 'nguon', 'co_du_lieu (cấp nguồn)', 'ngay_ra_soat'];
  const q = v => { const s = v == null ? '' : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const rows = match(false).flatMap(p => p.links.filter(l => st.ticker === 'all' || tks().includes(l.ticker)).map(l => [p.top_id, p.id, p.parent, p.name, l.ticker, l.role,
    (p.relations || []).filter(r => r.ticker === l.ticker).map(r => r.legal_or_related_entity).join(' | '), p.province, p.province_src, p.locality, M.regions[p.region], p.segment, M.groups[p.display_group],
    p.state, STATE_L[p.state_cat], p.as_of, p.area_ha, p.area_scope, p.area_source_id, p.location_precision, p.latitude, p.longitude,
    (p.observations || []).map(o => `${o.metric}=${o.value} ${o.unit}, ${o.period}, ${o.record_type}`).join(' | '), p.source_ids.join(' | '),
    [...new Set(p.source_ids.map(s => M.sources[s]?.tier))].join(' | '), p.reviewed_on].map(q).join(',')));
  const blob = new Blob(['﻿' + [head.map(q).join(',')].concat(rows).join('\r\n')], {type: 'text/csv;charset=utf-8'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `bds-dan-dung-du-an${st.ticker !== 'all' ? '-' + tks().join('-') : ''}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- gắn vào trang ---------- */
// Chèn ngay dưới chuỗi giá trị (.value-chain-card) trong 00 Bản đồ ngành, trước khung pháp lý.
function mount() {
  const pane = document.getElementById('of-mt1-map'); if (!pane || $('#re-map', pane)) return !!pane;
  const body = $('.of-body', pane) || pane, vc = $('.value-chain-card', body);
  let anchor = vc; while (anchor && anchor.parentElement !== body) anchor = anchor.parentElement;
  root = skeleton();
  if (anchor) anchor.after(root); else body.prepend(root);
  readUrl(); controls(); bind(); update(false);
  $('.km-src', root).textContent = `Nguồn: gói dữ liệu dự án BĐS dân dụng FinSuccess ${when(M.meta.reviewed_on)} (BCTN, BCTC, IR, tài liệu ĐHĐCĐ, trang dự án của doanh nghiệp; nguồn thứ cấp ghi riêng trên từng hồ sơ); ranh giới Natural Earth hợp nhất theo Nghị quyết 202/2025/QH15.`;
  const box = $('.km-map', root);
  let booted = false; const go = () => { if (booted) return; booted = true; io.disconnect(); clearInterval(tm); boot(); };
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) go(); }, {rootMargin: '300px'}); io.observe(box);
  const tm = setInterval(() => { if (box.offsetWidth > 0 && box.getClientRects().length) go(); }, 1500);
  return true;
}
window.ReMap = {mount, state: st, match, tops, get map() { return map; }};
if (window.SectorBoot) SectorBoot.add(1700, () => { if (!mount()) { let n = 0; const t = setInterval(() => { if (mount() || ++n > 40) clearInterval(t); }, 250); } });  // sau re-frame.js (1600)
else addEventListener('load', () => setTimeout(mount, 1500));
})();
