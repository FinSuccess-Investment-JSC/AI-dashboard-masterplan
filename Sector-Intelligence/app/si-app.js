/* Sector Intelligence · giao diện: tab, bộ lọc dính đồng bộ, thẻ chart, drawer phương pháp / chất lượng dữ liệu, tín hiệu (10/12/2026). */
(() => {
  'use strict';
  const SI = window.SI, D = SI.D, SPECS = SI.specs, {esc, isNum, nf, pf, dmy} = SI;
  const TABS = [['ov', 'Tổng quan ngành'], ['rs', 'Sức mạnh tương đối'], ['mf', 'Dòng tiền'], ['rot', 'Luân chuyển ngành'], ['br', 'Độ rộng thị trường'], ['fv', 'Cơ bản & định giá'], ['bt', 'Kiểm chứng định lượng']];
  const QTXT = {ov: 'Ngành nào đang dẫn dắt, dòng tiền đi đâu và thị trường đang luân chuyển thế nào?', rs: 'Ngành nào mạnh hơn thị trường và sức mạnh đó đang tăng hay giảm?', mf: 'Dòng tiền và thanh khoản đang dịch chuyển giữa các ngành ra sao?', rot: 'Mỗi ngành đang ở pha nào của chu kỳ luân chuyển?', br: 'Sức mạnh có lan rộng trong từng ngành hay chỉ vài mã kéo?', fv: 'Định giá và nền tảng cơ bản của từng ngành đang ở đâu so với lịch sử?', bt: 'Điểm số và tín hiệu này đã từng có sức dự báo hay chưa?'};
  const INTRO = {
    ov: 'Bảy chart chính: ngành nào đang mạnh lên, dòng tiền đi đâu, thị trường rộng hay hẹp và đang luân chuyển thế nào.',
    rs: 'Sức mạnh tương đối: relative return (tỷ số so benchmark), hạng theo cửa sổ, điểm RS tổ hợp 4/13/26/52W và tín hiệu thăm dò.',
    mf: 'Dòng tiền: thị phần thanh khoản, thay đổi thị phần, GTGD tương đối, vòng quay và khối ngoại.',
    rot: 'Luân chuyển (theo giá tương đối, tuần): Dẫn dắt (Leading) / RS cải thiện (Improving) / RS suy yếu (Weakening) / Tụt hậu (Lagging); khác pha vận hành của tab Chu kỳ.',
    br: 'Độ rộng: tỷ lệ mã trên MA10/MA40, vượt benchmark và điểm tổng hợp độ rộng.',
    fv: 'Định giá và nền tảng cơ bản: P/E, P/B, percentile lịch sử, tăng trưởng doanh thu và lợi nhuận quý.',
    bt: 'Backtest định lượng của các điểm số và tín hiệu: chỉ mang tính nghiên cứu, đã trừ chi phí khi ghi rõ.'
  };
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // ---- Khung trang ----
  const app = $('#siApp');
  const lastIdx = () => SI.lastIdx();
  function metaLine() {
    if (!D) return 'Chưa có dữ liệu: không tải được data/sector-intel/sector-intel.js';
    const i = lastIdx(), m = SI.weekMeta(i), gen = D.generated ? new Date(D.generated) : null;
    return `Tuần mới nhất đủ dữ liệu: ${esc(SI.weekLabel(i))} · ${SI.sectors.length} ngành · benchmark mặc định VN-Index · cập nhật ${gen && isFinite(gen) ? dmy(gen) : '–'}`;
  }
  const TABBAR = $('#siTabs');
  TABBAR.innerHTML = TABS.map(([k, l]) => `<button type="button" role="tab" class="majortabbtn" data-tab="${k}" id="tab-${k}">${l}</button>`).join('');
  const wk0 = (SI.weeks[lastIdx()] || '').replace(/^(\d{4})-W(\d+)$/, 'T$2/$1');
  app.innerHTML = `<div id="siSub"></div><div class="si-bar"><button type="button" class="si-filter-toggle" id="siFT" aria-expanded="false" aria-controls="siFilters">Bộ lọc <span id="siFTsum"></span> <b aria-hidden="true">▾</b></button><button type="button" class="si-link" id="siDq">Phương pháp &amp; chất lượng dữ liệu</button><span class="cl-asof" id="siMeta">Dữ liệu mới nhất: tuần ${esc(wk0)}${D && D.generated ? ' · cập nhật ' + esc(dmy(new Date(D.generated))) : ''}</span></div>
    <div class="si-sticky" id="siSticky"><div class="si-filters-wrap"><div class="si-filters" id="siFilters"></div></div></div>
    <div class="si-status" id="siStatus" hidden></div><main class="si-body" id="siBody" role="tabpanel"></main>
    <aside class="si-drawer" id="siDrawer" hidden aria-label="Chi tiết"><div class="si-drawer-in"><button type="button" class="si-x" id="siDrawerX" aria-label="Đóng">×</button><div id="siDrawerBody"></div></div></aside><div class="si-tip" id="siTip" hidden></div>`;
  // Chiều cao thanh tab lớn → thanh bộ lọc dính ngay bên dưới.
  // Đường dẫn "Ngành › Sector Intelligence" như các trang ngành (site-sidebar chỉ dựng khi ngành nằm trong cây con; trang tổng quan là gốc nên tự gắn).
  const mountCrumb = () => { const inner = document.querySelector('.fs-brandbar .in'); if (!inner) return false; if (inner.querySelector('.fs-navpath')) return true;
    const c = document.createElement('nav'); c.className = 'fs-navpath'; c.setAttribute('aria-label', 'Đang xem'); c.innerHTML = '<span>Ngành</span><b aria-hidden="true">›</b><span aria-current="page">Sức mạnh và luân chuyển ngành</span>'; inner.prepend(c); return true; };
  [0, 150, 500, 1200, 2500].forEach(ms => setTimeout(mountCrumb, ms));
  const measureTabs = () => document.documentElement.style.setProperty('--si-tabs-h', TABBAR.offsetHeight + 'px');
  measureTabs(); addEventListener('resize', measureTabs); addEventListener('load', measureTabs);

  // ---- Bộ lọc ----
  const F = $('#siFilters'); let secLabelFn = () => {};
  const sel = (id, label, opts, val) => `<label class="f"><span>${label}</span><select id="${id}">${opts.map(([v, l, dis]) => `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}${dis ? ' disabled' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  // Control chung thêm bằng SI.controls.push({id, label, opts: () => [[giá trị, nhãn]], def: () => giá trị}); giá trị lưu ở SI.state[id] và phát sự kiện 'filter'.
  SI.controls = SI.controls || [];
  function buildFilters() {
    const st = SI.state, hasVn = !!SI.vnindex();
    const covOn = SI.coverageAvailable();
    F.innerHTML = `<div class="f"><span>Khoảng thời gian</span><div class="seg" id="fRange" role="group" aria-label="Khoảng thời gian">${SI.RANGE_UI.map(r => `<button type="button" data-r="${r}" aria-pressed="${st.range === r && !st.zoom}">${r}</button>`).join('')}</div></div>
      ${sel('fBench', 'Chỉ số so sánh', [['VNINDEX', 'VN-Index', !hasVn], ['EW', 'Trung bình ngành (EW)']], hasVn ? st.bench : 'EW')}
      <div class="f secf"><span>Ngành</span><button type="button" class="si-btn sm" id="fSecBtn" aria-haspopup="true" aria-expanded="false"></button>
        <div class="si-pop" id="fSecPop" hidden><input type="search" id="fSecQ" placeholder="Tìm ngành…" aria-label="Tìm ngành"><div class="acts"><button type="button" id="fSecAll">Tất cả</button><button type="button" id="fSecNone">Bỏ chọn</button><button type="button" id="fSecTop">Top 8 hiện tại</button></div><div class="list" id="fSecList"></div></div></div>
      <div class="f"><span>Trọng số chỉ số</span><div class="seg" id="fW" role="group" aria-label="Trọng số"><button type="button" data-w="ew" aria-pressed="${st.weight === 'ew'}">EW</button><button type="button" data-w="cw" aria-pressed="${st.weight === 'cw'}"${SI.cwOk() ? ' title="Free-float market-cap-weighted (free-float hiện tại, không point-in-time)"' : ' disabled title="CW chưa khả dụng: chưa có dữ liệu vốn hóa"'}>CW</button></div>${st.weight === 'cw' ? '<small class="cwnote">CW = Free-float market-cap-weighted (free-float hiện tại, không point-in-time)</small>' : ''}</div>
      ${sel('fWin', 'Lợi suất tương đối', [[1, '1W'], [4, '4W'], [13, '13W'], [26, '26W'], [52, '52W']], st.win)}
      ${sel('fLiq', 'Thanh khoản', [['all', 'Tất cả ngành'], ['p25', 'Bỏ 25% thấp nhất'], ['p50', 'Chỉ nửa cao nhất']], st.liq)}
      ${sel('fCov', 'Độ phủ dữ liệu', [[0, 'Tất cả'], [3, '≥ 3 mã đủ điều kiện'], [5, '≥ 5 mã (bỏ low coverage)'], [8, '≥ 8 mã']].map(o => covOn ? o : [o[0], o[1], o[0] !== 0]), st.cov)}
      ${(SI.controls || []).map(k => sel('fX_' + k.id, k.label, k.opts(), st[k.id] != null ? st[k.id] : (k.def ? k.def() : (k.opts()[0] || [])[0]))).join('')}
      <div class="f zoomchip" id="fZoom" hidden></div><div class="si-xbar" id="siXBar"></div>`;
    (SI.controls || []).forEach(k => { const e = $('#fX_' + k.id); if (e) e.onchange = () => { SI.state[k.id] = e.value; SI.save(); SI.emit('filter'); }; });
    $('#fRange').onclick = e => { const b = e.target.closest('button[data-r]'); if (!b) return; SI.state.range = b.dataset.r; SI.state.zoom = null; SI.save(); SI.emit('filter'); };
    $('#fBench').onchange = e => { SI.state.bench = e.target.value; SI.save(); SI.emit('filter'); };
    $('#fW').onclick = e => { const b = e.target.closest('button[data-w]'); if (!b || b.disabled) return; SI.state.weight = b.dataset.w; SI.save(); SI.emit('filter'); };
    $('#fWin').onchange = e => { SI.state.win = +e.target.value; SI.save(); SI.emit('filter'); };
    $('#fLiq').onchange = e => { SI.state.liq = e.target.value; SI.save(); SI.emit('filter'); };
    $('#fCov').onchange = e => { SI.state.cov = +e.target.value; SI.save(); SI.emit('filter'); };
    // Chọn ngành
    const pop = $('#fSecPop'), btn = $('#fSecBtn');
    const secLabel = secLabelFn = () => { const n = SI.selected().length; btn.innerHTML = (n ? `${n} ngành đã chọn` : `Tất cả ngành (${SI.pool().length})`) + ' <b aria-hidden="true">▾</b>'; };
    const listHtml = q => { const sels = new Set(SI.state.sel), pool = new Set(SI.pool()); q = (q || '').toLocaleLowerCase('vi');
      return SI.sectors.slice().sort((a, b) => a.label.localeCompare(b.label, 'vi')).filter(s => !q || s.label.toLocaleLowerCase('vi').includes(q) || s.key.includes(q)).map(s => `<label class="${pool.has(s.key) ? '' : 'out'}"><input type="checkbox" value="${esc(s.key)}"${sels.has(s.key) ? ' checked' : ''}><i style="background:${SI.colorOf(s.key)}"></i><span>${esc(s.label)}</span>${pool.has(s.key) ? '' : '<small>ngoài bộ lọc</small>'}${SI.hrefOf(s.key) ? `<a class="go" href="${esc(SI.hrefOf(s.key))}" title="Mở dashboard ${esc(s.label)}" aria-label="Mở dashboard ${esc(s.label)}">↗</a>` : ''}</label>`).join('') || '<p class="none">Không có ngành phù hợp</p>'; };
    const refreshList = () => { $('#fSecList').innerHTML = listHtml($('#fSecQ').value); };
    btn.onclick = () => { const open = pop.hidden; pop.hidden = !open; btn.setAttribute('aria-expanded', String(open)); if (open) { refreshList(); $('#fSecQ').focus(); } };
    $('#fSecQ').oninput = refreshList;
    $('#fSecList').onchange = e => { const k = e.target.value, s = new Set(SI.state.sel); e.target.checked ? s.add(k) : s.delete(k); SI.state.sel = [...s]; SI.save(); secLabel(); SI.emit('filter'); };
    $('#fSecAll').onclick = () => { SI.state.sel = []; SI.save(); refreshList(); secLabel(); SI.emit('filter'); };
    $('#fSecNone').onclick = () => { SI.state.sel = []; SI.save(); refreshList(); secLabel(); SI.emit('filter'); };
    $('#fSecTop').onclick = () => { SI.state.sel = SI.leaders(8); SI.save(); refreshList(); secLabel(); SI.emit('filter'); };
    document.addEventListener('click', e => { if (!pop.hidden && !e.target.closest('.secf')) { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { const fsCard = document.querySelector('.si-card.si-fs'); if (fsCard) { const b = fsCard.querySelector('[data-a=fs]'); if (b) b.click(); } pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); closeDrawer(); } });
    secLabel(); zoomChip();
  }
  function syncFilters() {
    const st = SI.state;
    document.querySelectorAll('#fRange button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.r === st.range && !st.zoom)));
    document.querySelectorAll('#fW button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.w === st.weight)));
    $('#fBench').value = SI.vnindex() ? st.bench : 'EW'; $('#fWin').value = st.win; $('#fLiq').value = st.liq; $('#fCov').value = st.cov;
    const wf = $('#fW').parentElement; let n = wf.querySelector('.cwnote');
    if (st.weight === 'cw' && !n) wf.insertAdjacentHTML('beforeend', '<small class="cwnote">CW = Free-float market-cap-weighted (free-float hiện tại, không point-in-time)</small>'); else if (st.weight !== 'cw' && n) n.remove();
    secLabelFn(); zoomChip();
  }
  function zoomChip() {
    const z = $('#fZoom'), st = SI.state; if (!z) return;
    z.hidden = !st.zoom; if (!st.zoom) { z.innerHTML = ''; return; }
    z.innerHTML = `<span>Đang zoom</span><div class="seg"><button type="button" id="zL" aria-label="Lùi">◀</button><span class="zr">${esc(dmy(SI.dates[st.zoom[0]]))} – ${esc(dmy(SI.dates[st.zoom[1]]))}</span><button type="button" id="zR" aria-label="Tiến">▶</button><button type="button" id="zX">✕ Bỏ zoom</button></div>`;
    const pan = d => { const [a, b] = st.zoom, w = b - a, sh = Math.max(1, Math.round(w / 4)) * d, a2 = Math.max(0, Math.min(lastIdx() - w, a + sh)); SI.setZoom([a2, a2 + w]); };
    $('#zL').onclick = () => pan(-1); $('#zR').onclick = () => pan(1); $('#zX').onclick = () => SI.setZoom(null);
  }
  function filterSummary() { const s = SI.state; return `${s.range} · ${s.win}W · ${SI.benchName().replace(/ \(.*/, '')}`; }
  $('#siFT').onclick = () => { const o = F.classList.toggle('open'); $('#siFT').setAttribute('aria-expanded', String(o)); };

  // ---- Thẻ chart ----
  // Thẻ chart theo khung chung của các ngành: .card > .chart-title + .chart-sub + chart + .chart-footer (nguồn một hàng, ⓘ Insight, Chi tiết dữ liệu).
  const ICO = {csv: '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M8 2v8m0 0L5 7m3 3 3-3M3 13h10" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    png: '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><circle cx="6" cy="7" r="1.2" fill="currentColor"/><path d="m3 12 3.5-3.5L9 11l1.8-1.8L14 12" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linejoin="round"/></svg>',
    fs: '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
  // Thẻ chart theo khung Điện: .card > .chart-title (tiêu đề + ⓘ, công cụ 32×32 ở góc) + .chart-sub + legend + chart + .pw-src một dòng + details.dtable.
  function makeCard(sp) {
    const card = el('div', 'card si-card ' + (sp.w === 'full' ? 'w-full' : 'w-half') + (sp.hero ? ' hero' : ''));
    card.id = sp.id; card.dataset.id = sp.id; card.dataset.updateKind = 'derived'; card.dataset.cadence = 'weekly';
    const i = lastIdx(), kỳ = SI.weeks[i] ? SI.weeks[i].replace(/^(\d{4})-W(\d+)$/, 'T$2/$1') : '–';
    const prov = D && D.provisional && D.provisional[0] ? ` · tuần ${esc(D.provisional[0].week)} dở dang, không vẽ` : '';
    card.innerHTML = `<div class="si-tools" role="group" aria-label="Công cụ chart"><button type="button" class="ic" data-a="csv" title="Tải bảng CSV" aria-label="Tải CSV">${ICO.csv}</button><button type="button" class="ic" data-a="png" title="Tải ảnh PNG" aria-label="Tải ảnh">${ICO.png}</button><button type="button" class="ic" data-a="fs" title="Phóng to" aria-label="Phóng to">${ICO.fs}</button></div>
      <div class="chart-title"><span>${esc(sp.title)}</span><button type="button" class="chart-info-button chart-source-action fs-title-info" data-a="info" aria-label="Ghi chú và nguồn: ${esc(sp.title)}">ⓘ</button></div>
      <div class="chart-sub">${esc(sp.unit)}</div>${(sp.controls || []).length ? `<div class="si-ctls">${sp.controls.map(k => `<label class="ctl"><span>${esc(k.label)}</span><select data-c="${k.id}"></select></label>`).join('')}</div>` : ''}
      <div class="si-legend"></div><div class="si-plot"></div>
      <p class="pw-src">Nguồn: ${esc(sp.src)} · kỳ ${esc(kỳ)} · công bố theo tuần${prov}</p>
      <details class="dtable"><summary>Xem phương pháp và hạn chế dữ liệu</summary><div class="source-details-body source-info-panel"><p>${esc(sp.how || 'Xem METHODOLOGY.md trong data/sector-intel.')}</p>${limitNote()}</div></details>`;
    return card;
  }
  const limitNote = () => { const L = D && D.methodology && D.methodology.limitations; return L && L.length ? `<details class="note-icon"><summary>ⓘ Lưu ý dữ liệu</summary><div><ul>${L.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></details>` : ''; };
  function fillControls(card, ch) {
    (ch.spec.controls || []).forEach(k => {
      const s = card.querySelector(`select[data-c="${k.id}"]`), opts = k.opts(); if (!s) return;
      if (!opts.some(o => String(o[0]) === String(ch.ctl[k.id]))) ch.ctl[k.id] = k.def ? k.def() : (opts[0] || [])[0];
      s.innerHTML = opts.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(ch.ctl[k.id]) ? ' selected' : ''}>${esc(l)}</option>`).join('');
      s.onchange = () => { ch.ctl[k.id] = s.value; ch.render(); };
    });
  }
  // Sub-tab (kiểu .supply-tabs.pane-subtabs): mỗi tab lớn gom chart thành vài nhóm, chỉ dựng nhóm đang mở.
  const GROUPS = {
    rs: [['Hạng & hiệu suất', ['RS01', 'RS02', 'RS03', 'RS09', 'RS10']], ['Bản đồ nhiệt & so sánh', ['RS04', 'RS05', 'RS06', 'RS07']], ['Phân bổ & tín hiệu', ['RS08', 'RS11', 'RS12']]],
    mf: [['Thị phần & điểm', ['MF01', 'MF02', 'MF03', 'MF04', 'MF09']], ['GTGD & vòng quay', ['MF05', 'MF06', 'MF07', 'MF08', 'MF13']], ['Khối ngoại & tín hiệu', ['MF10', 'MF11', 'MF12', 'MF14']]],
    rot: [['Trạng thái', ['ROT01', 'ROT02', 'ROT03', 'ROT04']], ['Điểm & tín hiệu', ['ROT05', 'ROT06', 'ROT07', 'ROT08', 'ROT09']]],
    br: [['Điểm & hạng', ['BR01', 'BR02', 'BR09', 'BR10', 'BR08']], ['Tỷ lệ mã', ['BR03', 'BR04', 'BR05', 'BR07', 'BR11', 'BR12']], ['Toàn thị trường', ['BR06']]],
    fv: [['Định giá', ['FV01', 'FV02', 'FV05', 'FV06', 'FV07']], ['Phân vị lịch sử', ['FV03', 'FV04', 'FV08', 'FV09', 'FV10']], ['Nền tảng cơ bản', ['FV11', 'FV12', 'FV13', 'FV14', 'FV15']]],
    bt: [['Điểm số', ['BT01', 'BT02', 'BT03', 'BT04', 'BT05', 'BT06', 'BT07', 'BT08']], ['Kiểm định theo năm', ['BT09', 'BT10']], ['Tín hiệu', ['BT11', 'BT12', 'BT13', 'BT14', 'BT15']]]
  };
  SI.groups = GROUPS;
  SI.addToGroup = (tab, gi, id) => { const g = GROUPS[tab] && GROUPS[tab][gi]; if (g && !g[1].includes(id)) g[1].push(id); };

  // ---- Cắm SI_EXT (U1–U3): gộp spec, một thanh lọc, đồng bộ khoảng thời gian và chọn ngành ----
  const X = window.SI_EXT;
  function wrapExt(spec) {
    const d0 = spec.draw;
    spec.draw = c => {
      const sub = c.card.querySelector('.chart-sub');
      if (sub) sub.innerHTML = esc(spec.subtitleFn ? spec.subtitleFn(c) : (spec.unit || '')) + (X.controlBar && spec.supports ? ' ' + X.controlBar.badge(spec) : '');
      return d0(c);
    };
  }
  function mergeExt() {
    if (!X || !Array.isArray(X.specs)) return;
    X.specs.forEach(sp => {
      const list = SPECS[sp.tab]; if (!list || sp._merged) return; sp._merged = true;
      const spec = Object.assign({}, sp); if (spec.draw) wrapExt(spec);
      const idx = sp.replaces ? list.findIndex(x => x.id === sp.replaces) : list.findIndex(x => x.id === sp.id);
      if (idx >= 0) { spec.id = list[idx].id; spec.order = list[idx].order; list[idx] = spec; return; }
      list.push(spec);
      const gname = sp.group || sp.sub, gl = GROUPS[sp.tab];
      if (gl && gname) { let g = gl.find(x => x[0] === gname); if (!g) { g = [gname, []]; gl.push(g); } if (!g[1].includes(spec.id)) g[1].push(spec.id); }
    });
  }
  mergeExt();
  // ---- Danh sách tín hiệu: lọc theo loại / ngành / trạng thái, phân trang (không dựng cả nghìn dòng) ----
  const SL = {type: '', sector: '', status: '', page: 0, size: 20};
  function signalList() {
    const card = el('div', 'card si-card w-full si-signals'); card.id = 'BT16';
    const all = (D && D.signals) || [], def = (D && D.methodology && D.methodology.signal_definitions) || {};
    if (!all.length) { card.innerHTML = '<div class="chart-title"><span>Danh sách tín hiệu thăm dò</span></div><div class="si-nodata data-gap"><b>Chưa có dữ liệu:</b> signals rỗng trong sector-intel.</div>'; return card; }
    const types = [...new Set(all.map(x => x.type))].sort(), secs = [...new Set(all.map(x => x.sector))].sort((a, b) => SI.label(a).localeCompare(SI.label(b), 'vi'));
    const draw = () => {
      const rows = all.filter(x => (!SL.type || x.type === SL.type) && (!SL.sector || x.sector === SL.sector) && (!SL.status || x.status === SL.status)).sort((a, b) => b.week.localeCompare(a.week));
      const pages = Math.max(1, Math.ceil(rows.length / SL.size)); SL.page = Math.min(SL.page, pages - 1);
      const f = (o, h) => o && isNum(o[h]) ? pf(o[h] * 100, 1) : '–';
      card.innerHTML = `<div class="chart-title"><span>Danh sách tín hiệu <span class="si-badge">Thăm dò (exploratory)</span></span></div><div class="chart-sub">${rows.length.toLocaleString('vi-VN')} / ${all.length.toLocaleString('vi-VN')} tín hiệu · relative return forward so với VN-Index · không phải khuyến nghị đầu tư</div>
        <div class="si-ctls"><label class="ctl"><span>Loại</span><select data-f="type"><option value="">Tất cả</option>${types.map(t => `<option value="${esc(t)}"${t === SL.type ? ' selected' : ''}>${esc(SI.sigLabel(t))}</option>`).join('')}</select></label>
        <label class="ctl"><span>Ngành</span><select data-f="sector"><option value="">Tất cả</option>${secs.map(k => `<option value="${esc(k)}"${k === SL.sector ? ' selected' : ''}>${esc(SI.label(k))}</option>`).join('')}</select></label>
        <label class="ctl"><span>Trạng thái</span><select data-f="status"><option value="">Tất cả</option><option value="active"${SL.status === 'active' ? ' selected' : ''}>Đang hiệu lực</option><option value="closed"${SL.status === 'closed' ? ' selected' : ''}>Đã đóng</option></select></label></div>
        <div class="tw si-sigtw"><table><thead><tr><th>Tuần</th><th>Ngành</th><th>Loại tín hiệu</th><th>Trạng thái</th><th>Sau 4 tuần</th><th>Sau 13 tuần</th><th></th></tr></thead><tbody>${rows.slice(SL.page * SL.size, (SL.page + 1) * SL.size).map(x => `<tr><td>${esc(x.week)}</td><td>${SI.hrefOf(x.sector) ? `<a href="${esc(SI.hrefOf(x.sector))}">${esc(SI.dispLabel(x.sector))}</a>` : esc(SI.dispLabel(x.sector))}</td><td>${esc(SI.sigLabel(x.type))}</td><td>${x.status === 'active' ? 'đang hiệu lực' : 'đã đóng'}</td><td>${f(x.fwd, '4')}</td><td>${f(x.fwd, '13')}</td><td><button type="button" class="si-link" data-sig="${esc(x.id)}">Chi tiết</button></td></tr>`).join('') || '<tr><td colspan="7">Không có tín hiệu phù hợp bộ lọc</td></tr>'}</tbody></table></div>
        <div class="si-pager"><button type="button" class="si-btn sm" data-p="-1"${SL.page === 0 ? ' disabled' : ''}>◀ Trước</button><span>Trang ${SL.page + 1}/${pages}</span><button type="button" class="si-btn sm" data-p="1"${SL.page >= pages - 1 ? ' disabled' : ''}>Sau ▶</button></div>`;
    };
    card.addEventListener('change', e => { const k = e.target.dataset.f; if (!k) return; SL[k] = e.target.value; SL.page = 0; draw(); });
    card.addEventListener('click', e => { const p = e.target.closest('[data-p]'); if (p) { SL.page += +p.dataset.p; draw(); } const g = e.target.closest('[data-sig]'); if (g) SI.openSignal(g.dataset.sig); });
    draw(); return card;
  }
  const subOf = {};
  function renderTab() {
    const tab = SI.state.tab, body = $('#siBody'); SI.charts.length = 0; body.innerHTML = '';
    TABBAR.querySelectorAll('.majortabbtn').forEach(b => { const on = b.dataset.tab === tab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; b.classList.toggle('active', on); });
    body.setAttribute('aria-labelledby', 'tab-' + tab);
    const st = $('#siStatus'); st.hidden = !!D;
    if (!D) st.innerHTML = '<b>Chưa có dữ liệu Sector Intelligence.</b> Không tải được <code>data/sector-intel/sector-intel.js</code>. Các chart bên dưới hiển thị lý do thiếu dữ liệu; không có số liệu nào được bịa.';
    const sub = $('#siSub'), groups = GROUPS[tab]; let specs = SPECS[tab], gi = 0;
    if (groups) {
      gi = Math.min(subOf[tab] || 0, groups.length - 1);
      sub.innerHTML = `<div class="cl-navhost"><nav class="pp-nav ov-nav cl-nav" role="tablist" aria-label="Mục con">${groups.map(([l], j) => `<button type="button" role="tab" class="tabbtn ov-tab${j === gi ? ' active' : ''}" data-g="${j}" aria-selected="${j === gi}" tabindex="${j === gi ? 0 : -1}"><span>${String(j).padStart(2, '0')}</span>${esc(l)}</button>`).join('')}</nav></div>`;
      specs = groups[gi][1].map(id => SPECS[tab].find(x => x.id === id)).filter(Boolean);
    } else sub.innerHTML = '';
    const kh = SI.kpiHtml ? SI.kpiHtml(tab) : ''; if (kh) body.insertAdjacentHTML('beforeend', kh);
    if (tab === 'ov') body.append(insightsBlock());
    const tn = TABS.findIndex(t => t[0] === tab) + 1, panel = el('section', 'pp-panel pp-q si-panel');
    panel.innerHTML = `<header class="pp-ph"><span class="pp-num">${tn}.${gi + 1}</span><div><h3>${esc(groups ? groups[gi][0] : TABS[tn - 1][1])}</h3><div class="pp-find">${esc(QTXT[tab])}</div></div></header>`;
    body.append(panel);
    const grid = el('div', 'si-grid'); panel.append(grid);
    if (tab === 'bt' && groups && (subOf.bt || 0) === 2) grid.append(signalList());
    specs.forEach(sp => { const card = makeCard(sp); grid.append(card); const ch = new SI.Chart(sp, card); card._ch = ch; SI.charts.push(ch); fillControls(card, ch); });
    SI.charts.forEach(c => c.render());
    $('#siFTsum').textContent = '· ' + filterSummary();
  }
  $('#siSub').addEventListener('click', e => { const b = e.target.closest('.tabbtn'); if (!b) return; subOf[SI.state.tab] = +b.dataset.g; renderTab(); });
  // Dải nhận diện cạnh tên (kiểu compact-layout của Điện: .cl-idrow > h1 + ul.cl-id + .cl-idsrc), số thật từ sector-intel.
  function mountIdStrip() {
    const band = document.querySelector('header.fs-titleband'), h1 = band && band.querySelector('h1'); if (!h1 || !D) return;
    const t = lastIdx(), r = SI.rel(), rel = r && r.map ? SI.pool().map(k => [k, r.map[k] && r.map[k][t]]).filter(x => isNum(x[1])) : [];
    const li = (k, v, title) => `<li${title ? ` title="${esc(title)}"` : ''}><span class="k">${k}</span><span class="v">${v}</span></li>`;
    const top = rel.length ? rel.slice().sort((a, b) => b[1] - a[1])[0] : null, up = rel.filter(x => x[1] > 0).length, wk = (SI.weeks[t] || '').replace(/^(\d{4})-W(\d+)$/, 'T$2/$1');
    const html = li('Số ngành theo dõi', `${SI.sectors.length}<small>ngành</small>`, 'Ngành trong bộ lọc hiện tại: ' + SI.pool().length)
      + (top ? li(`Dẫn đầu ${SI.state.win}W`, `${esc(SI.label(top[0]))}<em>${top[1] > 0 ? '+' : ''}${nf(top[1], 1)}%</em>`, 'Relative return ' + SI.state.win + 'W so với ' + SI.benchName() + ' (tỷ số, không phải hiệu điểm %)') : '')
      + (rel.length ? li(`Vượt ${esc(SI.benchName().replace(/ \(.*/, ''))}`, `${nf(up / rel.length * 100, 0)}<small>% ngành</small><em>${SI.state.win}W</em>`) : '')
      + li('Tuần mới nhất', `${esc(wk)}`);
    let ul = band.querySelector('.cl-id');
    if (ul) { ul.innerHTML = html; return; }
    ul = el('ul', 'cl-id'); ul.setAttribute('aria-label', 'Chỉ số nhanh'); ul.innerHTML = html;
    const row = el('div', 'cl-idrow'); h1.replaceWith(row); const gen = D.generated ? new Date(D.generated) : null;
    row.append(h1, ul, el('span', 'cl-idsrc', 'Nguồn: Widata' + (gen && isFinite(gen) ? ' · ' + dmy(gen) : '')));
  }
  [0, 200, 700, 1500, 3000].forEach(ms => setTimeout(mountIdStrip, ms));
  function rerenderCharts() {
    const kp = document.querySelector('.si-kpis'), nk = SI.kpiHtml ? SI.kpiHtml(SI.state.tab) : ''; if (kp) { if (nk) kp.outerHTML = nk; else kp.remove(); }
    mountIdStrip(); SI.charts.forEach(c => { if (c.card.querySelector('.si-plot')) { fillControls(c.card, c); c.render(); } }); $('#siFTsum').textContent = '· ' + filterSummary(); }

  // ---- Insights ----
  function insightsBlock() {
    const box = el('section', 'si-insights'), ins = D && D.insights; box.setAttribute('aria-label', 'Nhận định tuần (tự động)');
    if (!ins || !ins.items || !ins.items.length) { box.innerHTML = '<h3>Nhận định tuần (tự động)</h3><p class="si-nodata"><b>Chưa có dữ liệu:</b> sector-intel.js chưa có mục insights cho tuần mới nhất.</p>'; return box; }
    const items = ins.items.slice(0, 5);
    box.innerHTML = `<h3>Nhận định tuần (tự động) <small>${esc((ins.week || '').replace(/^(\d{4})-W(\d+)$/, 'Tuần $2/$1'))}</small></h3><ul>${items.map(it => { const href = SI.hrefOf(it.sector); return `<li>${href ? `<a class="chip" href="${esc(href)}" style="--c:${SI.colorOf(it.sector)}">${esc(SI.label(it.sector))}</a>` : `<span class="chip" style="--c:${SI.colorOf(it.sector)}">${esc(SI.label(it.sector))}</span>`}<span>${esc(it.text)}</span></li>`; }).join('')}</ul><p class="note">Câu chữ do quy tắc tự động tạo từ các điểm số trong dữ liệu; không phải khuyến nghị đầu tư.</p>`;
    return box;
  }

  // ---- Drawer ----
  const drawer = $('#siDrawer'), dBody = $('#siDrawerBody');
  function openDrawer(html) { dBody.innerHTML = html; drawer.hidden = false; requestAnimationFrame(() => drawer.classList.add('open')); $('#siDrawerX').focus(); }
  function closeDrawer() { drawer.classList.remove('open'); setTimeout(() => { if (!drawer.classList.contains('open')) drawer.hidden = true; }, 180); }
  $('#siDrawerX').onclick = closeDrawer;
  const dqHtml = () => {
    if (!D) return '<h3>Chất lượng dữ liệu</h3><p class="si-nodata"><b>Chưa có dữ liệu:</b> không tải được sector-intel.js.</p>';
    const cov = SI.sectors.map(s => { const c = SI.coverageInfo(s.key) || {}, f = v => isNum(v) ? nf(v * 100, 0) + '%' : '–'; return `<tr><td>${esc(s.label)}</td><td>${isNum(c.n_eligible_latest) ? c.n_eligible_latest : '–'}/${isNum(c.n_stocks) ? c.n_stocks : '–'}</td><td>${f(c.rs_score)}</td><td>${f(c.mf_score)}</td><td>${f(c.br_score)}</td><td>${f(c.pe)}</td><td>${f(c.fundamental)}</td></tr>`; }).join('');
    const low = SI.sectors.filter(s => { const c = SI.coverageInfo(s.key); return c && c.low_coverage_latest; }).map(s => s.label);
    return `<h3>Chất lượng dữ liệu</h3><ul class="si-dq"><li>Dữ liệu tính lúc ${esc(D.generated || '–')} (giờ UTC); nguồn giá Widata.</li><li>${D.quality ? D.quality.weeks_complete : SI.N} tuần đủ dữ liệu, tuần mới nhất ${esc(SI.weeks[lastIdx()])}${D.provisional && D.provisional[0] ? `; tuần ${esc(D.provisional[0].week)} chưa đủ phiên nên không đưa vào chart` : ''}.</li><li>Bộ lọc hiện tại giữ ${SI.pool().length}/${SI.sectors.length} ngành.</li>${low.length ? `<li>Ngành ít mã (low coverage, &lt; 5 mã đủ điều kiện): ${esc(low.join(', '))}. Điểm số các ngành này nhiễu hơn.</li>` : ''}${(D.quality && D.quality.notes || []).map(n => `<li>${esc(typeof n === 'string' ? n : JSON.stringify(n))}</li>`).join('')}</ul>
      <div class="tw"><table><thead><tr><th>Ngành</th><th>Mã đủ ĐK/tổng</th><th>RS</th><th>MF</th><th>BR</th><th>P/E</th><th>Cơ bản</th></tr></thead><tbody>${cov}</tbody></table></div><p class="si-hint">Các cột % là tỷ lệ tuần có dữ liệu ở mỗi nhóm điểm (quality.coverage_by_sector).</p>`;
  };
  const limitsHtml = () => { const m = D && D.methodology; if (!m) return ''; return `<h4>Hạn chế dữ liệu</h4><ul>${(m.limitations || []).map(l => `<li>${esc(l)}</li>`).join('')}</ul><h4>Tham số chính</h4><p class="si-hint">${esc(`Phiên bản ${m.version || '–'} · benchmark ${m.benchmark || '–'} · ${m.return_basis || ''}`)}</p>`; };
  function openInfo(sp) {
    openDrawer(`<h3>${esc(sp.id + ' · ' + sp.title)}</h3><p class="si-hint">${esc(sp.unit)}</p><h4>Phương pháp</h4><p>${esc(sp.how || 'Xem METHODOLOGY.md trong data/sector-intel.')}</p>
      <h4>Bộ lọc đang áp dụng</h4><p>Khoảng ${esc(SI.state.zoom ? 'zoom' : SI.state.range)} · relative return ${SI.state.win}W so với ${esc(SI.benchName())} · chỉ số ${SI.state.weight === 'cw' ? 'Free-float market-cap-weighted (free-float hiện tại, không point-in-time)' : 'EW (bình quân, mặc định)'} · ${SI.pool().length}/${SI.sectors.length} ngành.</p>
      <h4>Nguồn</h4><p>${esc(sp.src)}</p>${limitsHtml()}<hr>${dqHtml()}`);
  }
  SI.openSignal = id => {
    const s = ((D && D.signals) || []).find(x => x.id === id); if (!s) return; const def = (D.methodology.signal_definitions || {})[s.type] || {};
    const f = (o, k) => o && isNum(o[k]) ? pf(o[k] * 100, 2) : 'chưa có';
    const vals = Object.entries(s.values || {}).filter(([, v]) => v != null).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${typeof v === 'number' ? (/relret/.test(k) ? pf(v * 100, 1) : nf(v, 1)) : esc(v)}</td></tr>`).join('');
    openDrawer(`<h3>${esc(def.label || s.type)}</h3><p><a href="${esc(SI.hrefOf(s.sector) || '#')}">${esc(SI.label(s.sector))}</a> · ${esc(SI.weekLabel(SI.weeks.indexOf(s.week)))} · ${s.status === 'active' ? 'đang hiệu lực' : 'đã đóng'}</p><p class="si-badge">Thăm dò (exploratory): không phải khuyến nghị đầu tư</p>
      <h4>Điều kiện kích hoạt</h4><p>${esc(def.rule || '–')}</p><h4>Giá trị tại thời điểm phát</h4><div class="tw"><table><tbody>${vals}</tbody></table></div>
      <h4>Relative return forward so với VN-Index</h4><div class="tw"><table><thead><tr><th>Kỳ</th><th>Lý tưởng (vào ngay)</th><th>Có độ trễ 1 tuần</th></tr></thead><tbody>${['1', '4', '13', '26'].map(h => `<tr><td>${h}W</td><td>${f(s.fwd, h)}</td><td>${f(s.fwd_exec, h)}</td></tr>`).join('')}</tbody></table></div><p class="si-hint">“Có độ trễ” = vào lệnh cuối tuần kế tiếp. “Chưa có” = chưa đủ tuần để tính.</p>`);
  };
  $('#siDq').onclick = () => openDrawer(`${limitsHtml()}<hr>${dqHtml()}`);
  document.addEventListener('click', e => { if (!drawer.hidden && drawer.classList.contains('open') && !e.target.closest('#siDrawer,[data-a=info],#siDq,[data-sig]')) closeDrawer(); });

  // ---- Sự kiện chung ----
  app.addEventListener('click', e => {
    const lg = e.target.closest('.si-lg[data-k]'); const card = e.target.closest('.si-card');
    if (lg && card && !e.target.closest('a.go')) { const ch = card._ch, k = lg.dataset.k; clearTimeout(ch._t); ch._t = setTimeout(() => ch.legendClick(k, false), 220); return; }
    const a = e.target.closest('button[data-a]'); if (!a || !card || !card._ch) return; const ch = card._ch;
    ({info: () => openInfo(ch.spec), csv: () => ch.csv(), png: () => ch.png(), fs: () => ch.fullscreen()})[a.dataset.a]();
  });
  app.addEventListener('dblclick', e => { const lg = e.target.closest('.si-lg[data-k]'), card = e.target.closest('.si-card'); if (lg && card) { clearTimeout(card._ch._t); card._ch.legendClick(lg.dataset.k, true); } });
  app.addEventListener('keydown', e => { const lg = e.target.closest('.si-lg[data-k]'); if (lg && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); lg.closest('.si-card')._ch.legendClick(lg.dataset.k, false); } });
  document.addEventListener('fullscreenchange', () => { SI.charts.forEach(c => { const f = document.fullscreenElement === c.card; if (c.fs !== f) { c.fs = f; c.render(); } }); });
  let rz; let lw = innerWidth; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (Math.abs(innerWidth - lw) > 2 || true) { lw = innerWidth; SI.charts.forEach(c => c.render()); } }, 150); });

  // ---- Tab và URL ----
  const tabFromHash = () => { const h = location.hash.replace('#', '').toLowerCase(); return TABS.some(t => t[0] === h) ? h : null; };
  function setTab(t, push) { SI.state.tab = t; if (push && tabFromHash() !== t) history.pushState(null, '', '#' + t); renderTab(); }
  TABBAR.addEventListener('click', e => { const b = e.target.closest('.majortabbtn'); if (b) setTab(b.dataset.tab, true); });
  TABBAR.addEventListener('keydown', e => { const b = e.target.closest('.majortabbtn'); if (!b || !/Arrow/.test(e.key)) return; const i = TABS.findIndex(t => t[0] === b.dataset.tab), n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length][0]; setTab(n, true); $('#tab-' + n).focus(); });
  addEventListener('popstate', () => { const t = tabFromHash() || 'ov'; if (t !== SI.state.tab) setTab(t, false); });
  addEventListener('hashchange', () => { const t = tabFromHash(); if (t && t !== SI.state.tab) setTab(t, false); });

  SI.on(what => {
    if (what === 'zoom') { zoomChip(); document.querySelectorAll('#fRange button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.r === SI.state.range && !SI.state.zoom))); rerenderCharts(); return; }
    syncFilters(); renderTab();
  });

  buildFilters();

  if (X && X.state && X.controlBar) {
    let syncing = false;
    const guard = fn => { if (syncing) return; syncing = true; try { fn(); } finally { syncing = false; } };
    const bar = $('#siXBar');
    X.controlBar.render(bar, {sectors: SI.sectors});
    // Một nguồn khoảng thời gian: SI.state.range ↔ SI_EXT.state.timeRange (cùng giá trị 26W/52W/2Y/3Y/5Y/All).
    guard(() => X.state.set('timeRange', SI.state.range));
    SI.on(() => guard(() => {
      X.state.set('timeRange', SI.state.range);
      const sel = SI.state.sel || [];
      if (sel.length) X.state.set({sectorMode: 'Custom', customSectors: sel.slice()});
      else if (X.state.get('sectorMode') === 'Custom') X.state.set('sectorMode', 'Leaders');
    }));
    X.state.subscribe(changed => {
      if (syncing) return;
      guard(() => {
        const ch = changed || [];
        if (ch.includes('timeRange') && X.state.get('timeRange') !== SI.state.range) { SI.state.range = X.state.get('timeRange'); SI.state.zoom = null; SI.save(); SI.emit('filter'); return; }
        if (ch.includes('sectorMode')) {
          if (X.state.get('sectorMode') !== 'Custom' && (SI.state.sel || []).length) { SI.state.sel = []; SI.save(); SI.emit('filter'); return; }
          if (X.state.get('sectorMode') === 'Custom' && !(SI.state.sel || []).length) { const b = $('#fSecBtn'); if (b) setTimeout(() => b.click(), 0); }
        }
        rerenderCharts();
      });
    });
    // Chart không hỗ trợ bộ lọc nào thì làm mờ control đó trong thanh lọc khi rê chuột/focus vào chart.
    const dim = card => { const ch = card && card._ch; if (ch) X.controlBar.dimFor(bar, ch.spec.supports ? ch.spec : {supports: []}); };
    app.addEventListener('mouseover', e => { const c = e.target.closest('.si-card'); if (c && c._ch && c._ch.spec.ext !== undefined || (c && c._ch && c._ch.spec.supports)) dim(c); });
    app.addEventListener('mouseleave', () => bar.querySelectorAll('[data-x]').forEach(el => { el.style.opacity = ''; }));
    if (X.loader) X.loader.load('derived').then(r => { if (r.ok) rerenderCharts(); });
  }
  SI.state.tab = tabFromHash() || 'ov';
  renderTab();
  window.__SI_READY = true;
})();
