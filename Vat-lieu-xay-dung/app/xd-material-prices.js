/* VLXD › Bức tranh ngành › 01 Toàn ngành: diễn biến giá vật liệu xây dựng (08/12/2026, yêu cầu người dùng).
   Số lấy từ window.MATERIAL_PRICES (data/material-prices.json, dựng bởi scripts/build_material_prices.py):
   - giá quý theo vùng: báo cáo thị trường VLXD của Viện Kinh tế xây dựng (bảng giá bình quân vùng);
   - giá thép theo hãng: WiData, giá báo trong 7 ngày cuối tháng.
   Chỉ vẽ chuỗi có status PASS / HISTORICAL_ONLY trong coverage audit và không trùng hệt chuỗi khác (identical_to).
   Không nội suy, không ffill: kỳ thiếu để trống. Chuỗi không đạt thì không vẽ (xem data/material-prices/COVERAGE_AUDIT.md). */
(() => {
'use strict';
if (document.body.dataset.sector !== 'construction') return;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const ext = (t, u) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
const qL = p => String(p || '').replace(/^(\d{4})Q([1-4])$/, 'Q$2/$1');
const mL = p => String(p || '').replace(/^(\d{4})-(\d{2})$/, (_, y, m) => 'T' + (+m) + '/' + y);
const dmy = s => s ? String(s).slice(0, 10).split('-').reverse().join('/') : '—';
const OK = new Set(['PASS', 'HISTORICAL_ONLY']);

const MAT_ORDER = ['stone', 'sand', 'steel', 'cement', 'asphalt'];
const MAT_COLOR = {stone: '#c98a00', sand: '#861C52', steel: '#3d4653', cement: '#2a9fa3', asphalt: '#2938A8'};
const GEO_ORDER = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'HN', 'HCM'];
const GEO_COLOR = {V1: '#1D2678', V2: '#2a9fa3', V3: '#861C52', V4: '#c98a00', V5: '#6171C5', V6: '#3d4653', HN: '#59C5C8', HCM: '#B3BDE8'};
const BRAND_COLOR = {hpg: '#1D2678', vd: '#59C5C8', vsing: '#861C52'};
const NEG = '#C2410C', POS = '#2938A8';

let CH = 0;
function build() {
  const D = window.MATERIAL_PRICES, pane = document.getElementById('mt2-xd-industry');
  if (!D || !pane || pane.querySelector('#xd-g-matprice')) return;
  const Q = D.quarterly, P = Q.periods, DV = D.derived, MAT = D.materials, GEO = D.geo;
  const REP = new Map((D.sources?.ivc?.reports || []).map(r => [r.id, r]));
  const geoName = g => GEO[g]?.short || g;
  // Chuỗi được vẽ: đạt audit, không trùng chuỗi khác.
  const drawn = sid => { const s = Q.series[sid]; return s && OK.has(s.status) && !(s.identical_to || []).length; };
  const sids = m => GEO_ORDER.map(g => `ivc.${m}.${g}`).filter(drawn);
  const mats = MAT_ORDER.filter(m => sids(m).length);
  if (!mats.length) return;
  const hist = m => sids(m).every(sid => Q.series[sid].status === 'HISTORICAL_ONLY');
  // Cắt đầu chuỗi trống chung (xi măng chỉ có từ Q1/2024).
  const firstIdx = list => { const i = Math.min(...list.map(v => v.findIndex(fin)).filter(i => i >= 0)); return Number.isFinite(i) ? i : 0; };

  const IVC = D.sources?.ivc || {}, lastRep = [...REP.values()].filter(r => r.period === D.as_of.quarterly).sort((a, b) => (a.report_date < b.report_date ? 1 : -1))[0];
  const SRC_IVC = ext('Viện Kinh tế xây dựng, báo cáo thị trường VLXD quý', IVC.listing);
  const LAST_IVC = lastRep ? `Kỳ mới nhất: ${ext(qL(lastRep.period) + ', báo cáo ngày ' + dmy(lastRep.report_date), lastRep.page_url)}` : '';
  const cap = String(D.brand_monthly?.captured_at || '');
  const LAST_WI = `Tháng mới nhất: ${mL(D.as_of.monthly)}${cap.length === 8 ? ` (lấy dữ liệu ${cap.slice(6, 8)}/${cap.slice(4, 6)}/${cap.slice(0, 4)})` : ''}`;
  const SRC_WI = `${ext('WiData', 'https://widata.vn/')} · giá báo của các hãng thép`;
  const repTxt = id => { const r = REP.get(id); return r ? `báo cáo IVC ${qL(r.period)} (${dmy(r.report_date)})` : ''; };

  /* ---------- khung thẻ ---------- */
  const panel = (id, q, nodes) => {
    const s = el('section', 'pp-panel pp-q'); s.id = 'xd-' + id;
    s.innerHTML = `<header class="pp-ph"><span class="pp-num"></span><div><h3>${esc(q)}</h3></div></header>`;
    nodes.filter(Boolean).forEach((n, k) => { if (k === 0) { const w = el('div', 'pp-main'); w.append(n); s.append(w); } else if (k === 1) { const w = el('div', 'pp-sup1'); w.append(n); s.append(w); } else { let m = s.querySelector(':scope > .pp-more'); if (!m) { m = el('div', 'pp-sup1 pp-more'); s.append(m); } m.append(n); } });
    const m = s.querySelector(':scope > .pp-more'); if (m && m.children.length > 1) m.className = 'grid two g2 pp-sup pp-more';
    return s;
  };
  const seg = (opts, cur, on) => { // [[value, label]]
    const w = el('div', 'seg-share-ctl'); w.setAttribute('role', 'group');
    opts.forEach(([v, l]) => { const b = el('button', v === cur ? 'on' : '', esc(l)); b.type = 'button'; b.dataset.v = v; b.setAttribute('aria-pressed', String(v === cur)); w.append(b); });
    w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; w.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); on(b.dataset.v); });
    return w;
  };
  const csvOf = m => [['Kỳ', ...m.series.map(s => s.name)], ...m.categories.map((c, i) => [c, ...m.series.map(s => fin(s.values[i]) ? s.values[i] : '')])]
    .map(r => r.map(x => /[",;\n]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : x).join(',')).join('\n');
  // Thẻ chart: tiêu đề, phụ đề, (điều khiển), vùng vẽ, nguồn, CSV.
  function chartCard(title, sub, src, controls) {
    const latest = src === SRC_WI ? LAST_WI : LAST_IVC;
    const c = el('div', 'card xd-chart xd-mp', `<div class="chart-title">${esc(title)}</div><div class="chart-sub">${esc(sub || '')}</div>`);
    if (controls?.length) { const bar = el('div', 'xd-mp-ctl'); controls.forEach(x => bar.append(x)); c.append(bar); }
    const h = el('div', 'pp-host'); h.id = 'xd-mp-' + (++CH); c.append(h);
    c.append(el('div', 'pw-src', 'Nguồn: ' + src)); const f = el('div', 'xd-mp-csv', latest ? latest + ' · ' : ''); const a = el('a', '', 'Tải CSV'); a.href = '#'; f.append(a); c.append(f);
    a.addEventListener('click', e => { e.preventDefault(); const m = c._model; if (!m) return; const u = URL.createObjectURL(new Blob(['﻿' + csvOf(m)], {type: 'text/csv;charset=utf-8'})); const l = document.createElement('a'); l.href = u; l.download = (c._csv || 'gia-vat-lieu') + '.csv'; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); });
    c._host = h; return c;
  }
  // Vẽ qua ChartTypes (chú giải bật/tắt, chọn số kỳ, xem bảng) giống các chart khác của trang; tip(name, i) thêm dòng tooltip.
  function draw(c, model, tip, csv) {
    const old = c._host, h = el('div', 'pp-host'); h.id = old.id; old.replaceWith(h); c._host = h; c._model = model; c._csv = csv;
    if (!window.ChartTypes || !model.categories.length) { h.textContent = 'Không có chuỗi số.'; return; }
    ChartTypes.mount(h, model, () => { h.innerHTML = ChartTypes.render(model, model.native); });
    h.addEventListener('ct:render', () => {
      const ch = window.Chart?.getChart(h.querySelector('canvas')); if (!ch) return;
      ch.data.datasets.forEach(d => { d.spanGaps = false; });  // kỳ thiếu để trống, không nối qua
      if (tip) ch.options.plugins.tooltip.callbacks.afterLabel = x => { const i = model.categories.indexOf(String(ch.data.labels[x.dataIndex])); return i >= 0 ? tip(x.dataset.label, i) || '' : ''; };
      ch.update('none');
    });
    h.dispatchEvent(new CustomEvent('ct:render'));
  }
  // Chart cột ngang có màu âm/dương (Chart.js trực tiếp; ChartTypes không tô theo dấu).
  function hbar(c, rows, unit, csv) {
    const old = c._host, h = el('div', 'pp-host'); h.id = old.id; old.replaceWith(h); c._host = h; c._csv = csv;
    c._model = {categories: rows.map(r => r[0]), series: [{name: unit, values: rows.map(r => r[1])}]};
    if (!window.Chart || !rows.length) { h.textContent = 'Không có chuỗi số.'; return; }
    h.innerHTML = `<div style="position:relative;height:${Math.max(220, rows.length * 17 + 50)}px"><canvas role="img" aria-label="${esc(c.querySelector('.chart-title')?.textContent || '')}"></canvas></div>`;
    new Chart(h.querySelector('canvas'), {type: 'bar', data: {labels: rows.map(r => r[0]), datasets: [{data: rows.map(r => r[1]), backgroundColor: rows.map(r => r[1] < 0 ? NEG : POS), borderRadius: 3, maxBarThickness: 16}]},
      options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: {duration: 200}, plugins: {legend: {display: false}, tooltip: {backgroundColor: '#1D2678', padding: 10, cornerRadius: 8, callbacks: {label: x => sg(x.raw, 1) + ' ' + unit, afterLabel: x => rows[x.dataIndex][2] || ''}}},
        scales: {x: {grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B', callback: v => sg(v, 0) + '%'}}, y: {grid: {display: false}, ticks: {color: '#334155', font: {size: 11.5}}}}}});
  }
  const chg = (vals, i, lag) => fin(vals[i]) && fin(vals[i - lag]) && vals[i - lag] ? (vals[i] / vals[i - lag] - 1) * 100 : null;
  const qTip = sid => (name, i) => { const s = Q.series[sid(name)]; if (!s) return ''; const v = s.values;
    return [`QoQ ${sg(chg(v, i, 1), 1)}% · YoY ${sg(chg(v, i, 4), 1)}%`, repTxt(s.src?.[i])].filter(Boolean).join('\n'); };

  /* ---------- 1. Chỉ số giá các nhóm ---------- */
  const idxMats = mats.filter(m => DV.index?.[m] && DV.index[m].base === DV.index_base);
  const IDX_NOTE = `Rổ cố định các vùng có chuỗi đủ (bình quân giản đơn chỉ số từng vùng), ${qL(DV.index_base)} = 100. Không phải chỉ số giá toàn quốc chính thức.`;
  const cIdx = chartCard('Chỉ số giá theo nhóm vật liệu', `${qL(DV.index_base)} = 100 · rổ vùng cố định, bình quân giản đơn`, SRC_IVC);
  const cYoy = chartCard('Giá so cùng kỳ năm trước', '% thay đổi của chỉ số nhóm', SRC_IVC);
  const cMom = chartCard('Vùng nào đang tăng, vùng nào đang giảm?', `kỳ ${qL(D.as_of.quarterly)} · mỗi thanh là một vật liệu tại một vùng`, SRC_IVC, [seg([['qoq', 'So quý trước'], ['yoy', 'So cùng kỳ']], 'qoq', v => momentum(v))]);
  const idxName = m => MAT[m].name + (DV.index[m].regions.length < 6 ? ` (${DV.index[m].regions.length} vùng)` : '');
  {
    const i0 = firstIdx(idxMats.map(m => DV.index[m].values)), cats = P.slice(i0).map(qL);
    draw(cIdx, {key: 'xd-mp-index', categories: cats, series: idxMats.map(m => ({name: idxName(m), values: DV.index[m].values.slice(i0), color: MAT_COLOR[m], kind: 'line'})), unit: '', digits: 1, native: 'line', zeroBase: false},
      (name, i) => { const m = idxMats.find(k => idxName(k) === name), v = m && DV.index[m]; return v ? `QoQ ${sg(v.qoq[i + i0], 1)}% · YoY ${sg(v.yoy[i + i0], 1)}%\nvùng: ${v.regions.map(geoName).join(', ')}` : ''; }, 'chi-so-gia-vat-lieu');
    const yAll = mats.filter(m => DV.index?.[m]), j0 = Math.max(4, firstIdx(yAll.map(m => DV.index[m].yoy)));
    draw(cYoy, {key: 'xd-mp-yoy', categories: P.slice(j0).map(qL), series: yAll.map(m => ({name: MAT[m].name, values: DV.index[m].yoy.slice(j0), color: MAT_COLOR[m], kind: 'line'})), unit: '%', digits: 1, native: 'line', zeroBase: false}, null, 'gia-vat-lieu-yoy');
  }
  function momentum(mode) {
    const last = P.length - 1, rows = [];
    mats.forEach(m => sids(m).forEach(sid => { const v = (mode === 'yoy' ? DV.yoy : DV.qoq)[sid]?.[last]; if (fin(v)) rows.push([`${MAT[m].name} · ${geoName(Q.series[sid].geo)}`, v, `${nf(Q.series[sid].values[last])} ${MAT[m].unit} · ${repTxt(Q.series[sid].src?.[last])}`]); }));
    rows.sort((a, b) => b[1] - a[1]);
    hbar(cMom, rows, '%', 'dong-luc-gia-' + mode);
  }
  momentum('qoq');

  /* ---------- 2. Giá theo vùng ---------- */
  const cReg = chartCard('', '', SRC_IVC, [seg(mats.map(m => [m, MAT[m].name]), mats[0], v => region(v))]);
  const cLast = chartCard('', '', SRC_IVC);
  function region(m) {
    const list = sids(m), i0 = firstIdx(list.map(sid => Q.series[sid].values)), u = MAT[m].unit;
    const same = GEO_ORDER.filter(g => Q.series[`ivc.${m}.${g}`]?.identical_to?.length).map(geoName);
    cReg.querySelector('.chart-title').textContent = `Giá ${MAT[m].name.toLowerCase()} theo vùng (${u})`;
    cReg.querySelector('.chart-sub').textContent = [MAT[m].scope, hist(m) ? `chuỗi ngắn ${qL(P[i0])}–${qL(P.at(-1))}` : '', same.length ? `${same.join(', ')} trùng số vùng nên không vẽ riêng` : ''].filter(Boolean).join(' · ');
    const byName = {}; list.forEach(sid => { byName[geoName(Q.series[sid].geo)] = sid; });
    draw(cReg, {key: 'xd-mp-reg-' + m, categories: P.slice(i0).map(qL), series: list.map(sid => ({name: geoName(Q.series[sid].geo), values: Q.series[sid].values.slice(i0), color: GEO_COLOR[Q.series[sid].geo], kind: 'line'})), unit: u, digits: 0, native: 'line', zeroBase: false},
      (n, i) => qTip(x => byName[x])(n, i + i0), 'gia-' + m + '-theo-vung');
    const last = P.length - 1, rows = list.map(sid => [geoName(Q.series[sid].geo), Q.series[sid].values[last]]).filter(r => fin(r[1])).sort((a, b) => b[1] - a[1]);
    cLast.querySelector('.chart-title').textContent = `Mức giá ${qL(P[last])}: vùng nào đắt nhất?`;
    cLast.querySelector('.chart-sub').textContent = `${MAT[m].name} · ${u}`;
    draw(cLast, {key: 'xd-mp-last-' + m, categories: rows.map(r => r[0]), series: [{name: MAT[m].name, values: rows.map(r => r[1]), color: MAT_COLOR[m]}], unit: u, digits: 0, native: 'hbar', zeroBase: true}, null, 'gia-' + m + '-' + P[last]);
  }
  region(mats[0]);

  /* ---------- 3. Chênh lệch giữa vùng ---------- */
  let spM = mats[0], spRef = 'V2', spMode = 'abs';
  const refSel = el('label', 'xd-mp-sel', 'So với <select></select>'), sel = refSel.querySelector('select');
  sel.addEventListener('change', () => { spRef = sel.value; spread(); });
  const cDisp = chartCard('', '', SRC_IVC, [seg(mats.map(m => [m, MAT[m].name]), spM, v => { spM = v; disp(); spread(); breadth(); })]);
  const cSpread = chartCard('', '', SRC_IVC, [refSel, seg([['abs', 'Chênh tuyệt đối'], ['pct', 'Chênh %']], spMode, v => { spMode = v; spread(); })]);
  const cBr = chartCard('', '', SRC_IVC);
  function disp() {
    const d = DV.dispersion?.[spM] || [], i0 = Math.max(0, d.findIndex(x => x && fin(x.median))), u = MAT[spM].unit, rows = d.slice(i0);
    cDisp.querySelector('.chart-title').textContent = `${MAT[spM].name}: khoảng giá giữa các vùng`;
    cDisp.querySelector('.chart-sub').textContent = `thấp nhất · 25% · trung vị · 75% · cao nhất của ${sids(spM).length} chuỗi vùng (${u})`;
    const ser = [['max', 'Cao nhất', '#B3BDE8'], ['p75', 'Phân vị 75%', '#6171C5'], ['median', 'Trung vị', '#1D2678'], ['p25', 'Phân vị 25%', '#6171C5'], ['min', 'Thấp nhất', '#B3BDE8']];
    draw(cDisp, {key: 'xd-mp-disp-' + spM, categories: P.slice(i0).map(qL), series: ser.map(([k, n, c]) => ({name: n, values: rows.map(x => x?.[k] ?? null), color: c, kind: 'line'})), unit: u, digits: 0, native: 'line', zeroBase: false},
      (n, i) => { const x = rows[i]; return x && fin(x.max) && fin(x.min) && x.min ? `cao nhất / thấp nhất: ${nf(x.max / x.min, 2)} lần` : ''; }, 'phan-tan-' + spM);
  }
  function spread() {
    const list = sids(spM), geos = list.map(sid => Q.series[sid].geo);
    if (!geos.includes(spRef)) spRef = geos.includes('V2') ? 'V2' : geos[0];
    sel.innerHTML = geos.map(g => `<option value="${g}"${g === spRef ? ' selected' : ''}>${esc(geoName(g))}</option>`).join('');
    const ref = Q.series[`ivc.${spM}.${spRef}`].values, i0 = firstIdx([ref]), u = MAT[spM].unit;
    cSpread.querySelector('.chart-title').textContent = `${MAT[spM].name}: chênh lệch so với ${geoName(spRef)}`;
    cSpread.querySelector('.chart-sub').textContent = spMode === 'pct' ? '% cao hơn (+) hoặc thấp hơn (−) vùng tham chiếu' : `${u}, cao hơn (+) hoặc thấp hơn (−) vùng tham chiếu`;
    const sers = list.filter(sid => Q.series[sid].geo !== spRef).map(sid => { const v = Q.series[sid].values;
      return {name: geoName(Q.series[sid].geo), values: v.map((x, i) => fin(x) && fin(ref[i]) && ref[i] ? (spMode === 'pct' ? (x / ref[i] - 1) * 100 : x - ref[i]) : null).slice(i0), color: GEO_COLOR[Q.series[sid].geo], kind: 'line'}; });
    draw(cSpread, {key: `xd-mp-spread-${spM}-${spMode}`, categories: P.slice(i0).map(qL), series: sers, unit: spMode === 'pct' ? '%' : u, digits: spMode === 'pct' ? 1 : 0, native: 'line', zeroBase: false}, null, `chenh-lech-${spM}-${spRef}`);
  }
  function breadth() {
    const b = DV.breadth?.[spM] || [], i0 = Math.max(0, b.findIndex(x => x && x.n)), rows = b.slice(i0);
    cBr.querySelector('.chart-title').textContent = `${MAT[spM].name}: bao nhiêu vùng tăng giá so quý trước?`;
    cBr.querySelector('.chart-sub').textContent = '% số vùng tăng / đi ngang / giảm (đi ngang: giá không đổi)';
    const pct = k => rows.map(x => x && x.n ? x[k] / x.n * 100 : null);
    draw(cBr, {key: 'xd-mp-br-' + spM, categories: P.slice(i0).map(qL), series: [{name: 'Tăng', values: pct('up'), color: POS}, {name: 'Đi ngang', values: pct('flat'), color: '#B3BDE8'}, {name: 'Giảm', values: pct('down'), color: NEG}], unit: '%', digits: 0, native: 'stack', stackable: true, zeroBase: true},
      (n, i) => { const x = rows[i]; return x ? `${x.up} tăng · ${x.flat} ngang · ${x.down} giảm / ${x.n} vùng` : ''; }, 'do-rong-' + spM);
  }
  disp(); spread(); breadth();

  /* ---------- 4. Thép theo thương hiệu (tháng) ---------- */
  const BM = D.brand_monthly, prods = Object.entries(BM?.products || {}).filter(([, p]) => Object.values(p.series).some(s => OK.has(s.status)));
  let brP = prods[0]?.[0], brRef = 'hpg', brMode = 'abs';
  const okBrands = k => Object.entries(BM.products[k].series).filter(([, s]) => OK.has(s.status));
  const bSel = el('label', 'xd-mp-sel', 'So với <select></select>'), bs = bSel.querySelector('select');
  bs.addEventListener('change', () => { brRef = bs.value; brSpread(); });
  const cBr1 = prods.length ? chartCard('', '', SRC_WI, [seg(prods.map(([k, p]) => [k, p.name]), brP, v => { brP = v; brand(); brSpread(); })]) : null;
  const cBr2 = prods.length ? chartCard('', '', SRC_WI, [bSel, seg([['abs', 'Chênh tuyệt đối'], ['pct', 'Chênh %']], brMode, v => { brMode = v; brSpread(); })]) : null;
  function brand() {
    const list = okBrands(brP), M = BM.months;
    cBr1.querySelector('.chart-title').textContent = `${BM.products[brP].name}: giá theo hãng (đồng/kg)`;
    cBr1.querySelector('.chart-sub').textContent = `giá báo cuối tháng · tháng không có báo giá trong 7 ngày cuối tháng để trống · ${mL(M[0])}–${mL(M.at(-1))}`;
    const by = Object.fromEntries(list.map(([c, s]) => [s.brand, s]));
    draw(cBr1, {key: 'xd-mp-brand-' + brP, categories: M.map(mL), series: list.map(([c, s]) => ({name: s.brand, values: s.values, color: BRAND_COLOR[c] || '#6171C5', kind: 'line'})), unit: 'đồng/kg', digits: 0, native: 'line', zeroBase: false},
      (n, i) => { const s = by[n]; if (!s) return ''; return [`MoM ${sg(chg(s.values, i, 1), 1)}% · YoY ${sg(chg(s.values, i, 12), 1)}%`, s.dates?.[i] ? `ngày báo giá ${dmy(s.dates[i])}` : ''].filter(Boolean).join('\n'); }, 'thep-' + brP + '-theo-hang');
  }
  function brSpread() {
    const list = okBrands(brP); if (!list.some(([c]) => c === brRef)) brRef = list[0][0];
    bs.innerHTML = list.map(([c, s]) => `<option value="${c}"${c === brRef ? ' selected' : ''}>${esc(s.brand)}</option>`).join('');
    const ref = BM.products[brP].series[brRef];
    cBr2.querySelector('.chart-title').textContent = `Chênh lệch giá so với ${ref.brand}`;
    cBr2.querySelector('.chart-sub').textContent = `${BM.products[brP].name} · ${brMode === 'pct' ? '%' : 'đồng/kg'}, cao hơn (+) hoặc thấp hơn (−)`;
    draw(cBr2, {key: `xd-mp-bsp-${brP}-${brMode}`, categories: BM.months.map(mL), series: list.filter(([c]) => c !== brRef).map(([c, s]) => ({name: s.brand, values: s.values.map((x, i) => fin(x) && fin(ref.values[i]) && ref.values[i] ? (brMode === 'pct' ? (x / ref.values[i] - 1) * 100 : x - ref.values[i]) : null), color: BRAND_COLOR[c] || '#6171C5', kind: 'line'})), unit: brMode === 'pct' ? '%' : 'đồng/kg', digits: brMode === 'pct' ? 1 : 0, native: 'line', zeroBase: false}, null, `chenh-lech-thep-${brP}-${brRef}`);
  }
  if (prods.length) { brand(); brSpread(); }

  /* ---------- gắn vào trang ---------- */
  const h = el('h3', 'xd-grp', `Diễn biến giá vật liệu xây dựng<small>giá bình quân vùng theo quý (Viện Kinh tế xây dựng, đến ${qL(D.as_of.quarterly)}) · thép theo hãng theo tháng (WiData, đến ${mL(D.as_of.monthly)})</small>`); h.id = 'xd-g-matprice';
  const note = el('details', 'note-icon'); note.innerHTML = `<summary>ⓘ Lưu ý dữ liệu</summary><div>${esc(IDX_NOTE)} Chỉ vẽ chuỗi đủ mọi kỳ, không nội suy. Chưa vẽ: gạch xây (mới có từ Q1/2025), nhựa đường Vùng 3 và Vùng 4 (các bản báo cáo ghi số lệch nhau), xi măng theo nhà máy (bảng dừng ở 2023), thép Việt Ý, VAS, Kyoei, Pomina, Tung Ho, VJS (thiếu tháng). Viện Kinh tế xây dựng chưa đăng báo cáo năm 2026.</div>`;
  const panels = [
    panel('mp-index', 'Mặt bằng giá vật liệu đang đi lên hay đi xuống?', [cIdx, cYoy, cMom]),
    panel('mp-region', 'Giá từng vật liệu khác nhau thế nào giữa các vùng?', [cReg, cLast]),
    panel('mp-spread', 'Chênh lệch giá giữa các vùng đang nới rộng hay thu hẹp?', [cDisp, cSpread, cBr]),
    prods.length ? panel('mp-brand', 'Giá thép giữa các hãng đi cùng nhau hay tách ra?', [cBr1, cBr2]) : null
  ].filter(Boolean);
  pane.append(h, note, ...panels);
  // Đánh số tiếp theo các câu hỏi đã có của sub-tab (xd-frame.js đánh số trước khi module này chạy).
  const nums = [...pane.querySelectorAll('.pp-ph .pp-num')], pre = (nums[0]?.textContent.match(/^(\d+)\./) || [, '1'])[1];
  let k = nums.filter(n => n.textContent).length; panels.forEach(p => { p.querySelector('.pp-num').textContent = `${pre}.${++k}`; });
}
const run = () => { try { build(); } catch (e) { console.error('[xd-material-prices]', e); } };
if (window.SectorBoot) SectorBoot.add(960, run); else document.addEventListener('DOMContentLoaded', run);
})();
