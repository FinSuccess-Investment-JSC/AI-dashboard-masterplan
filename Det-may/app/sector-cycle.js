/* Chu kỳ ngành dùng chung (10/12/2026): tab lớn "Chu kỳ ngành" cho mọi trang ngành, khái quát hóa Dien/app/power-cycle.js.
   Dữ liệu: window.SECTOR_CYCLE[key] (data/cycle/<key>.js, scripts/sector_cycle_build.py) và window.SECTOR_CYCLE_RESEARCH[key] (data/cycle/<key>-research.js, tùy chọn).
   key lấy từ window.SECTOR_CYCLE_KEY hoặc data-key của thẻ <script>; id tab từ window.SECTOR_CYCLE_TAB hoặc data-tab (mặc định mt15).
   Phần tính hiển thị ở assets/sector-cycle-core.js (window.SectorCycleCore). Không tính lại pha; không số nhập tay: nhãn, màu, đơn vị, nguồn đều lấy từ dữ liệu.
   5 khu: 01 Vị trí trong chu kỳ · 02 Động lực chu kỳ · 03 Chỉ báo dẫn dắt · 04 Kiểm định chu kỳ lợi nhuận · 05 Chu kỳ cổ phiếu / backtest.
   Chế độ mode:"momentum" ẩn 4 pha, hiện động lượng và biểu đồ tăng trưởng. Tự gắn tab (mountTab) vào mọi dạng layout: tab bar `.majortabbtn`, pane `.majorpane`.
   URL: ?cy=<view>&asof=YYYY-MM-DD#<tab> (Back/Forward qua popstate). Chart.js 4.x đã có trong trang. Nguồn ghi bằng chữ, không liên kết ra ngoài. */
(() => {
'use strict';
const C = window.SectorCycleCore, SCR = document.currentScript;
const KEY = window.SECTOR_CYCLE_KEY || SCR?.dataset.key, TAB = window.SECTOR_CYCLE_TAB || SCR?.dataset.tab || 'mt15';
const P = window.SECTOR_CYCLE?.[KEY], RS = window.SECTOR_CYCLE_RESEARCH?.[KEY] || null;
if (!P || !C || !P.views) return;
const {fin, nf, sg, pct, ppt, dmy, mLabel, qLabel} = C;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const ORDER = C.viewOrder(P), MOMENTUM = C.isMomentum(P), LATEST = C.latest(P);
const hasContent = v => C.hasContent(P, v);
const VIEWS = ORDER.map(k => [k, P.views[k].label]);
const SECTOR = P.label || KEY;
const RANGES = [['3y', '3 năm', 36], ['5y', '5 năm', 60], ['10y', '10 năm', 120], ['all', 'Tất cả', 0]];
const COL = {basket: '#4354B7', vn: '#D08700', stock: '#159A9C', rev: '#4354B7', npat: '#1D2678', neg: '#861C52', up: '#159A9C', prev: '#8997D6'};
const FALLBACK = ['#1D2678', '#2938A8', '#3d4653', '#c98a00', '#2a9fa3', '#861C52', '#4354B7', '#159A9C'];
const vcol = vk => P.views[vk]?.color || FALLBACK[Math.max(0, ORDER.indexOf(vk)) % FALLBACK.length];
const SRC = {fin: P.meta?.sources?.financials || 'BCTC hợp nhất quý (WiData)', px: P.meta?.sources?.prices || 'Giá điều chỉnh (WiData) · VN-Index'};
const finSrc = () => SRC.fin.replace(/, \d{4}-\d\d-\d\d$/, '');
const st = {view: (ORDER.includes(window.SECTOR_CYCLE_VIEW) ? window.SECTOR_CYCLE_VIEW : ORDER[0]) || 'all', asof: null, range: '5y', mode: {}, q: null, win: '3M'};
const V = () => P.views[st.view];
const D = () => st.asof || LATEST;
const tick = p => !p ? '' : /^\d{4}Q\d$/.test(p) ? qLabel(p) : /^\d{4}-\d\d/.test(p) ? p.slice(5, 7) + '/' + p.slice(0, 4) : p;
const charts = {pm: [], ind: [], q: [], px: [], bt: []};
const dark = () => document.documentElement.dataset.theme === 'dark';
const ID = 'sector-cycle';
let root = null, built = false, lastKey = '';
// Địa chỉ lúc mở trang: router riêng của một số trang (vd. Viễn thông) ghi đè #<tab> lạ về #mt1 trước khi tab này gắn; lấy lại từ Navigation Timing.
const NAV0 = (() => { try { return new URL(performance.getEntriesByType('navigation')[0]?.name || location.href); } catch (e) { return new URL(location.href); } })();
const WANT = NAV0.hash === '#' + TAB; let userNav = false;
const kill = bag => { bag.splice(0).forEach(c => { try { c.destroy(); } catch (e) { /* đã hủy */ } }); };
const killIn = host => host.querySelectorAll('canvas').forEach(c => window.Chart?.getChart(c)?.destroy());

/* ---------- URL ---------- */
let built0 = false;
function readUrl() {
  const u = !built0 && WANT && !new URL(location.href).searchParams.get('cy') ? NAV0 : new URL(location.href), v = u.searchParams.get('cy'), a = u.searchParams.get('asof'); built0 = true;
  const dv = window.SECTOR_CYCLE_VIEW; st.view = VIEWS.some(x => x[0] === v) && hasContent(v) ? v : (VIEWS.some(x => x[0] === dv) && hasContent(dv) ? dv : (ORDER.find(hasContent) || ORDER[0]));
  st.asof = /^\d{4}-\d\d-\d\d$/.test(a || '') && a < LATEST ? a : null;
  st.q = null;
}
function writeUrl(push) {
  const u = new URL(location.href);
  u.searchParams.set('cy', st.view);
  if (st.asof) u.searchParams.set('asof', st.asof); else u.searchParams.delete('asof');
  const url = u.pathname + u.search + '#' + TAB;
  if (url === location.pathname + location.search + location.hash) return;
  history[push ? 'pushState' : 'replaceState']({sc: TAB, cy: st.view, url}, '', url);
  lastKey = location.search;
}
function setView(v) { if (!hasContent(v) || v === st.view) return; st.view = v; st.q = null; writeUrl(true); render(); }
function setAsof(d) { st.asof = d; st.q = null; writeUrl(false); render(); }

/* ---------- cửa sổ thời gian ---------- */
function windowMonths() {
  const end = D().slice(0, 7), n = RANGES.find(r => r[0] === st.range)[2];
  const start = n ? C.mAdd(end, -(n - 1)) : '2005-01';
  const out = []; for (let p = start; p <= end; p = C.mAdd(p, 1)) out.push(p);
  return out;
}
const endM = p => /Q/.test(p) ? C.qEndMonth(p) : p.slice(0, 7);

/* ---------- plugin Chart.js: nền pha, mốc, con trỏ ---------- */
const stepPx = (x, n) => n > 1 ? Math.abs(x.getPixelForValue(1) - x.getPixelForValue(0)) : 0;
const BAND = {expansion: 'rgba(21,154,156,.13)', recovery: 'rgba(137,151,214,.24)', slowdown: 'rgba(224,161,0,.17)', contraction: 'rgba(134,28,82,.11)'};
const cyPlugin = {
  id: 'cyLayer',
  beforeDatasetsDraw(ch) {
    const o = ch.$cy; if (!o?.bands) return;
    const {ctx, chartArea: a, scales: {x}} = ch, n = ch.data.labels.length, w = stepPx(x, n);
    ctx.save();
    o.bands.forEach((c, i) => { if (!c) return; const cx = x.getPixelForValue(i), l = Math.max(a.left, cx - w / 2), r = Math.min(a.right, cx + w / 2); if (r > l) { ctx.fillStyle = c; ctx.fillRect(l, a.top, r - l + 0.5, a.bottom - a.top); } });
    ctx.restore();
  },
  afterDatasetsDraw(ch) {
    const o = ch.$cy; if (!o) return;
    const {ctx, chartArea: a, scales: {x, y}} = ch;
    ctx.save();
    (o.turns || []).forEach(t => {
      const px = x.getPixelForValue(t.i), v = ch.data.datasets[0].data[t.i], py = y.getPixelForValue(v); if (px < a.left || px > a.right || !fin(v)) return;
      const up = t.kind === 'peak', c = up ? '#A8323E' : '#159A9C', dy = up ? -9 : 9;
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(px, py + dy + (up ? 5 : -5)); ctx.lineTo(px - 4.5, py + dy + (up ? -3 : 3)); ctx.lineTo(px + 4.5, py + dy + (up ? -3 : 3)); ctx.closePath(); ctx.fill();
    });
    ctx.restore();
  }
};
const yTicks = (d = 0) => ({color: dark() ? '#C7CDD8' : '#475569', font: {size: 12, weight: '600'}, callback: v => nf(v, d)});
function baseOpts(labels, o = {}) {
  const gridC = dark() ? '#2A2F3A' : '#EEF0F6', axC = dark() ? '#6B7280' : '#94A3B8';
  return {responsive: true, maintainAspectRatio: false, animation: {duration: 200}, interaction: {mode: o.mode || 'index', intersect: false, axis: 'x'},
    layout: {padding: {top: o.top || 0, right: 8}},
    scales: {
      x: {grid: {display: false}, border: {color: dark() ? '#3A3F4B' : '#D6DDE8'}, offset: o.offset !== false, ticks: {color: dark() ? '#C7CDD8' : '#475569', font: {size: 12, weight: '600'}, maxRotation: 0, autoSkip: true, maxTicksLimit: o.maxTicks || 8, callback: (v, i) => o.tick ? o.tick(labels[i]) : tick(labels[i])}},
      y: {grid: {color: c => c.tick.value === (o.ref ?? 0) ? axC : gridC, lineWidth: c => c.tick.value === (o.ref ?? 0) ? 1.2 : 1}, border: {display: false}, beginAtZero: !!o.zero,
        ticks: yTicks(o.digits ?? 0), title: {display: !!o.unit, text: o.unit || '', color: dark() ? '#A3ABB8' : '#64748B', font: {size: 11.5, weight: '600'}}}
    },
    plugins: {legend: {display: false}, tooltip: {backgroundColor: '#1D2678', titleFont: {weight: '700'}, padding: 10, cornerRadius: 8, usePointStyle: true, filter: x => fin(x.raw), callbacks: o.cb || {}}}};
}
function mk(host, cfg, bag, cy, h = 260) {
  killIn(host);
  host.innerHTML = `<div class="ct-canvas cy-canvas" style="position:relative;height:${h}px"><canvas role="img"></canvas></div>`;
  const cv = host.querySelector('canvas'); cv.setAttribute('aria-label', cfg.aria || '');
  cfg.plugins = [cyPlugin, ...(cfg.extraPlugins || [])]; const ch = new Chart(cv, cfg); ch.$cy = cy; bag.push(ch); return ch;
}
const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${Math.min(1, a).toFixed(2)})`; };

/* ---------- thẻ chart chung (.card + .chart-title: phóng to/ghép/chia sẻ do layout chung của trang) ---------- */
function dcard(id, q, sub, src, note, how) {
  const c = el('div', 'card cy-card cy-dcard'); c.dataset.blockId = id; c.dataset.updateKind = 'public'; c.id = 'cy-c-' + id;
  c.innerHTML = `<div class="chart-title">${esc(q)}</div>${how ? `<div class="chart-sub cy-howto"><b>Cách đọc:</b> ${how}</div>` : ''}<div class="chart-sub">${sub}</div><div class="cy-host" id="${id}-host" data-no-recap></div>${note ? `<p class="cy-note">${note}</p>` : ''}<div class="pw-src">Nguồn: ${esc(src)}</div>`;
  return c;
}
// Chart đường/cột Chart.js một lớp (một chuỗi = một màu); bỏ kỳ đầu/cuối mà mọi chuỗi đều trống.
function mountLine(c, categories, series, o = {}) {
  const host = c.querySelector('.cy-host'); killIn(host);
  if (o.time !== false) {
    let k = 0; while (k < categories.length - 1 && series.every(x => !fin(x.values[k]))) k++;
    let e = categories.length; while (e > k + 1 && series.every(x => !fin(x.values[e - 1]))) e--;
    if (k || e < categories.length) { categories = categories.slice(k, e); series = series.map(x => ({...x, values: x.values.slice(k, e)})); }
  }
  if (!series.some(x => x.values.some(fin))) { host.innerHTML = '<p class="cy-empty">Chưa đủ dữ liệu tại thời điểm và khoảng đang chọn.</p>'; return null; }
  const bar = o.native === 'bar' || o.native === 'stack';
  const ds = series.map(s => bar ? {type: 'bar', label: s.name, data: s.values, backgroundColor: s.color, borderRadius: 3, categoryPercentage: 0.9, barPercentage: 0.85, maxBarThickness: 26, stack: o.native === 'stack' ? 's' : undefined}
    : {type: 'line', label: s.name, data: s.values, borderColor: s.color, backgroundColor: s.color, borderWidth: s.w || 2, borderDash: s.dash, pointRadius: categories.length > 60 ? 0 : 2.5, pointHoverRadius: 4, tension: 0, spanGaps: false});
  const d = o.digits ?? 1;
  const opts = baseOpts(categories, {unit: o.unit, digits: d, zero: !!o.zero, tick: o.tickFn || (o.time === false ? (l => l) : undefined), maxTicks: o.maxTicks, cb: {label: x => `${x.dataset.label}: ${nf(x.raw, Math.max(d, 1))} ${o.unit || ''}`.trim()}});
  if (o.native === 'stack') { opts.scales.x.stacked = true; opts.scales.y.stacked = true; }
  if (series.length > 1) opts.plugins.legend = {display: true, labels: {boxWidth: 12, color: dark() ? '#C7CDD8' : '#475569', font: {size: 12, weight: '600'}}};
  const ch = mk(host, {type: bar ? 'bar' : 'line', data: {labels: categories, datasets: ds}, options: opts, aria: o.aria || c.dataset.blockId}, o.bag || charts.q, o.cy || null, o.h || 260);
  return ch;
}
const seg = (key, opts, cur, cls = '') => `<div class="cy-pills cy-seg ${cls}" role="group" data-k="${key}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
const toneCls = t => t === 'pos' ? 'cy-pos' : t === 'neg' ? 'cy-neg' : 'cy-neu';
const none = (m = 'Chưa đủ dữ liệu tại thời điểm này.') => `<p class="cy-empty">${m}</p>`;

/* ---------- khung tab ---------- */
const SECS = [['s1', '01', 'Vị trí trong chu kỳ'], ['s2', '02', 'Động lực chu kỳ'], ['s3', '03', 'Chỉ báo dẫn dắt'], ['s4', '04', 'Kiểm định chu kỳ lợi nhuận'], ['s5', '05', MOMENTUM ? 'Cổ phiếu và động lượng' : 'Chu kỳ cổ phiếu và backtest']];
function skeleton() {
  root = el('section', 'section cy-root'); root.id = ID; root.dataset.noRecap = '1';
  root.innerHTML = `<header class="pp-head cy-head"><div><span class="pp-k">CHU KỲ</span><h2>Chu kỳ ngành ${esc(SECTOR.toLowerCase())}</h2><p>${MOMENTUM ? 'Động lượng vận hành → lợi nhuận → giá cổ phiếu: ngành tăng trưởng cấu trúc nên không ép vào 4 pha chu kỳ.' : 'Chỉ báo dẫn dắt → lợi nhuận → giá cổ phiếu: ngành đang ở pha nào.'} Mô tả số liệu, không khuyến nghị.</p></div><span class="pp-asof" data-cy="asof"></span></header>
  <div class="cy-filter" role="group" aria-label="Bộ lọc chu kỳ ngành">
    ${VIEWS.length > 1 ? `<div class="cy-f"><span class="cy-lb">Phân ngành</span><div class="cy-pills" data-cy="views">${VIEWS.map(([k, t]) => `<button type="button" data-view="${k}"${hasContent(k) ? '' : ' disabled title="Chưa có dữ liệu"'}>${esc(t)}</button>`).join('')}</div></div>` : '<div data-cy="views" hidden></div>'}
    <div class="cy-f"><span class="cy-lb">Tại thời điểm</span><input type="date" data-cy="date" aria-label="Tại thời điểm" min="2010-01-01" max="${LATEST}"><button type="button" class="cy-btn" data-cy="now">Mới nhất</button></div>
    <div class="cy-f"><span class="cy-lb">Khoảng</span><div class="cy-pills cy-seg" data-cy="range">${RANGES.map(([k, t]) => `<button type="button" data-range="${k}">${t}</button>`).join('')}</div></div>
  </div>
  <p class="cy-asof-note" data-cy="asofnote" hidden></p>
  ${SECS.map(([k, n, t]) => `<section class="pp-panel cy-sec" id="cy-${k}"><header class="pp-ph"><span class="pp-num">${n}</span><div><h3>${t}</h3></div></header><div data-cy="${k}"></div></section>`).join('')}
  <details class="cy-method" id="cy-s6"><summary><span class="pp-num">06</span> Dữ liệu và phương pháp</summary><div data-cy="s6"></div></details>`;
  const q = k => root.querySelector(`[data-cy="${k}"]`);
  q('views').addEventListener('click', e => { const b = e.target.closest('button[data-view]'); if (!b || b.disabled) return; setView(b.dataset.view); });
  q('range').addEventListener('click', e => { const b = e.target.closest('button[data-range]'); if (!b) return; st.range = b.dataset.range; render(); });
  q('date').addEventListener('change', e => { const v = e.target.value; setAsof(v && v < LATEST ? v : null); });
  q('now').addEventListener('click', () => setAsof(null));
  const setTop = () => { const f = root.querySelector('.cy-filter'); f.style.top = innerWidth > 700 ? 'calc(var(--geography-top, 0px) + 8px)' : '0px'; };
  setTop(); addEventListener('resize', setTop);
  return root;
}

/* ---------- pha, màu, nhãn ---------- */
const PH_COL = {
  light: {expansion: ['#159A9C', '#DDF2F2', '#0B6466'], recovery: ['#2938A8', '#E4E8F8', '#1D2678'], slowdown: ['#D99A00', '#FBF0D2', '#6B4E00'], contraction: ['#A8323E', '#F7E3E5', '#8A2632'],
    accel: ['#159A9C', '#DDF2F2', '#0B6466'], stable: ['#8997D6', '#E4E8F8', '#1D2678'], decel: ['#D99A00', '#FBF0D2', '#6B4E00'], unclear: ['#B4BCC8', '#EEF0F4', '#475569'], none: ['#B4BCC8', '#EEF0F4', '#475569']},
  dark: {expansion: ['#3FC1C3', '#133536', '#8FE0E1'], recovery: ['#7B8FF0', '#1C2347', '#B9C4FF'], slowdown: ['#E8B33A', '#3A2E10', '#F3D27D'], contraction: ['#E2656F', '#3D1A1E', '#F4A6AC'],
    accel: ['#3FC1C3', '#133536', '#8FE0E1'], stable: ['#7B8FF0', '#1C2347', '#B9C4FF'], decel: ['#E8B33A', '#3A2E10', '#F3D27D'], unclear: ['#6B7380', '#262A31', '#CBD5E1'], none: ['#6B7380', '#262A31', '#CBD5E1']}
};
const PH4 = ['expansion', 'recovery', 'slowdown', 'contraction'], MK = ['accel', 'stable', 'decel'];
const phc = k => PH_COL[dark() ? 'dark' : 'light'][k] || PH_COL[dark() ? 'dark' : 'light'].unclear;
const PH_LAB = {...C.PHASE, ...(P.phases || {}), ...C.MOM, ...(P.meta?.momentum_labels || {}), unclear: 'Chưa rõ pha', none: MOMENTUM ? 'Chưa đủ dữ liệu' : 'Chưa gán pha'};
const PH_INK = () => dark() ? {ink: '#E5E7EB', mut: '#A3A3A3', grid: '#2A2A2A', axis: '#6B7280', card: '#161616', halo: 'rgba(22,22,22,.9)'} : {ink: '#334155', mut: '#64748B', grid: '#EEF0F6', axis: '#94A3B8', card: '#ffffff', halo: 'rgba(255,255,255,.92)'};
const vName = vk => P.views[vk]?.label || vk;
function setPhaseVars() {
  if (!root) return;
  Object.keys(PH_COL.light).forEach(k => { const c = phc(k); root.style.setProperty(`--cy-ph-${k}`, c[0]); root.style.setProperty(`--cy-ph-${k}-bg`, c[1]); root.style.setProperty(`--cy-ph-${k}-ink`, c[2]); });
}
// Khóa màu/nhãn: mode cycle = pha engine (không tự tính); mode momentum = nhãn động lượng engine.
const phKey = (vk, r) => MOMENTUM ? (r && fin(r.g3) ? C.momKey(r) : 'none') : P.views[vk]?.no_phase ? 'none' : r && PH4.includes(r.phase) ? r.phase : 'unclear';
const keyLab = (k, r) => MOMENTUM && r?.momentum_label && k !== 'none' ? r.momentum_label : PH_LAB[k];
const BG = () => nf((P.config?.band_g ?? 0.01) * 100, 0), BD = () => nf((P.config?.band_d ?? 0.01) * 100, 0);
function phWhy(vk, r) {
  if (P.views[vk]?.no_phase) return P.views[vk].no_phase_reason || 'chưa gán pha';
  if (!fin(r?.d)) return 'thiếu tăng trưởng kỳ trước để tính thay đổi';
  if (r.phase === 'unclear') return `vùng trung tính: |tăng trưởng| < ${BG()}% và |thay đổi| < ${BD()} đ.p.`;
  return C.PHASE_WHY[r.phase] || '';
}
const lastG = (vk, Dx) => { const rows = C.opRows(P, vk, Dx); for (let i = rows.length - 1; i >= 0; i--) if (fin(rows[i].g3)) return rows[i]; return null; };
const phChip = (k, r) => `<span class="cy-phc cy-phc-${k}">${esc(keyLab(k, r))}</span>`;
const dTxt = d => fin(d) ? `<span class="cy-cm-d ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d > 0 ? '▲' : d < 0 ? '▼' : '·'} ${sg(d * 100, 1)}</span>` : '<span class="cy-na">—</span>';
const srcLab = vk => String(P.views[vk]?.op?.source || '').split(' – ')[0] || '';
const cmState = {trail: 6, hm: 24, ro: null, tip: null, tap: null};
const opName = (vk = st.view) => C.lc(P.views[vk]?.op?.label || 'chỉ báo vận hành');

/* ---------- 01. Vị trí trong chu kỳ ---------- */
function cycleMonitor(card, Dx) {
  const host = card.querySelector('.cy-host'), ink = PH_INK();
  const items = ORDER.map(vk => ({vk, r: lastG(vk, Dx)}));
  const mx = Math.max(10, ...items.map(x => x.r ? Math.abs(x.r.g3 * 100) : 0)), lim = Math.ceil(mx * 1.04 / 10) * 10;
  const bar = (r, vk) => {
    const g = r ? Math.max(-lim, Math.min(lim, r.g3 * 100)) : 0, w = Math.abs(g) / lim * 100, x = g < 0 ? 100 - w : 100;
    return `<svg class="chart cy-cm-svg" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
      ${[-0.5, 0.5].map(t => `<line x1="${100 + t * 100}" x2="${100 + t * 100}" y1="0" y2="20" stroke="${ink.grid}" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')}
      ${r ? `<rect x="${x.toFixed(2)}" y="4" width="${Math.max(0.6, w).toFixed(2)}" height="12" fill="${phc(phKey(vk, r))[0]}"/>` : ''}
      <line x1="100" x2="100" y1="0" y2="20" stroke="${ink.axis}" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>`;
  };
  const rows = items.map(({vk, r}) => {
    const k = r ? phKey(vk, r) : 'none', sel = vk === st.view;
    const tip = r ? `${vName(vk)} · ${mLabel(r.p)}: ${pct(r.g3)} so cùng kỳ (3 tháng); thay đổi ${ppt(fin(r.d) ? r.d * 100 : null)}; ${keyLab(k, r)}${PH4.includes(k) ? '' : MOMENTUM ? '' : ' (' + phWhy(vk, r) + ')'}` : `${vName(vk)}: chưa đủ dữ liệu tại ${dmy(Dx)}`;
    return `<div class="cy-cm-row${sel ? ' on' : ''}${hasContent(vk) ? '' : ' off'}" role="button" tabindex="0" data-view="${vk}" aria-pressed="${sel}" title="${esc(tip)}">
      <span class="cy-cm-n">${esc(vName(vk))}</span><span class="cy-cm-b">${bar(r, vk)}</span><span class="cy-cm-v">${r ? pct(r.g3) : '—'}</span>
      <span class="cy-cm-dd">${r ? dTxt(r.d) : '<span class="cy-na">—</span>'}</span>
      <span class="cy-cm-p">${r ? phChip(k, r) : '<span class="cy-phc cy-phc-none">Chưa đủ dữ liệu</span>'}</span>
      <span class="cy-cm-k">${r ? `${mLabel(r.p)}<small>${esc(srcLab(vk))}</small>` : '—'}</span></div>`;
  }).join('');
  host.innerHTML = `<div class="cy-cm" role="group" aria-label="Tăng trưởng và ${MOMENTUM ? 'động lượng' : 'pha'} từng phân ngành">
    <div class="cy-cm-row cy-cm-h" aria-hidden="true"><span class="cy-cm-n">Phân ngành</span><span class="cy-cm-b cy-cm-sc"><i>−${lim}%</i><i>0</i><i>+${lim}%</i></span><span class="cy-cm-v">3 tháng so cùng kỳ</span><span class="cy-cm-dd">Δ so kỳ trước, đ.p.</span><span class="cy-cm-p">${MOMENTUM ? 'Động lượng' : 'Pha'}</span><span class="cy-cm-k">Kỳ dữ liệu</span></div>${rows}</div>`;
  host.querySelectorAll('.cy-cm-row[data-view]').forEach(n => {
    const go = () => setView(n.dataset.view);
    n.addEventListener('click', go);
    n.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
}

const rectHit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
const circHit = (b, c) => { const nx = Math.max(b.l, Math.min(c.x, b.r)), ny = Math.max(b.t, Math.min(c.y, b.b)); return Math.hypot(nx - c.x, ny - c.y) < c.r; };
const posPlugin = {
  id: 'cyPos',
  beforeDatasetsDraw(ch) {
    const o = ch.$pm; if (!o || !ch.chartArea) return;
    const {ctx, chartArea: a, scales: {x, y}} = ch, x0 = x.getPixelForValue(0), y0 = y.getPixelForValue(0), dk = dark();
    ctx.save();
    const q = [['expansion', x0, a.top, a.right - x0, y0 - a.top], ['slowdown', a.left, a.top, x0 - a.left, y0 - a.top], ['contraction', a.left, y0, x0 - a.left, a.bottom - y0], ['recovery', x0, y0, a.right - x0, a.bottom - y0]];
    ctx.globalAlpha = dk ? 0.08 : 0.045;
    q.forEach(([k, l, t, w, h]) => { if (w > 0 && h > 0) { ctx.fillStyle = phc(k)[0]; ctx.fillRect(l, t, w, h); } });
    ctx.globalAlpha = dk ? 0.14 : 0.08; ctx.fillStyle = '#64748B';
    const l = x.getPixelForValue(-o.bandD), r = x.getPixelForValue(o.bandD), t = y.getPixelForValue(o.bandG), b = y.getPixelForValue(-o.bandG);
    ctx.fillRect(l, t, r - l, b - t);
    ctx.globalAlpha = 0.8; ctx.font = '600 11px Inter, system-ui, sans-serif';
    o.qboxes = [];
    const lab = (k, px, py, al, bl) => { ctx.textAlign = al; ctx.textBaseline = bl; ctx.fillStyle = phc(k)[2]; ctx.fillText(PH_LAB[k], px, py);
      const w = ctx.measureText(PH_LAB[k]).width, L = al === 'right' ? px - w : px, T = bl === 'top' ? py : py - 13; o.qboxes.push({l: L - 2, r: L + w + 2, t: T - 2, b: T + 15}); };
    lab('expansion', a.right - 6, a.top + 5, 'right', 'top'); lab('slowdown', a.left + 6, a.top + 5, 'left', 'top');
    lab('contraction', a.left + 6, a.bottom - 5, 'left', 'bottom'); lab('recovery', a.right - 6, a.bottom - 5, 'right', 'bottom');
    ctx.restore();
  },
  afterDatasetsDraw(ch) {
    const o = ch.$pm; if (!o || !ch.chartArea) return;
    const {ctx, chartArea: a} = ch, ink = PH_INK();
    const circles = [];
    ch.data.datasets.forEach((ds, di) => ch.getDatasetMeta(di).data.forEach((pt, i) => { const rr = Array.isArray(ds.pointRadius) ? ds.pointRadius[i] : ds.pointRadius; if (rr > 0) circles.push({x: pt.x, y: pt.y, r: rr + 3, own: ds.$latest ? ds.data[i].vk : null}); }));
    const placed = [...(o.qboxes || [])];
    const di = ch.data.datasets.findIndex(d => d.$latest); if (di < 0) return;
    const ds = ch.data.datasets[di], meta = ch.getDatasetMeta(di);
    const order = ds.data.map((d, i) => i).sort((i, j) => (ds.data[j].sel ? 1 : 0) - (ds.data[i].sel ? 1 : 0));
    const DIRS = [[1, 0], [-1, 0], [0.7, -0.7], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7], [0, -1], [0, 1]];
    ctx.save();
    order.forEach(i => {
      const pt = meta.data[i], d = ds.data[i], sel = d.sel, txt = vName(d.vk);
      ctx.font = `${sel ? 700 : 600} ${sel ? 12.5 : 11.5}px Inter, system-ui, sans-serif`;
      const w = ctx.measureText(txt).width, h = sel ? 15 : 14, r0 = (sel ? 8 : 6) + 4;
      const boxAt = (dx, dy, dist) => { const ax = pt.x + dx * dist, ay = pt.y + dy * dist, l = dx > 0.1 ? ax : dx < -0.1 ? ax - w : ax - w / 2, t = dy < -0.1 ? ay - h : dy > 0.1 ? ay : ay - h / 2; return {l, r: l + w, t, b: t + h}; };
      const inside = b => b.l >= a.left + 2 && b.r <= a.right - 2 && b.t >= a.top + 2 && b.b <= a.bottom - 2;
      const free = b => inside(b) && !placed.some(p => rectHit({l: b.l - 4, r: b.r + 4, t: b.t - 1, b: b.b + 1}, p)) && !circles.some(c => c.own !== d.vk && circHit(b, c)) && !circHit(b, {x: pt.x, y: pt.y, r: r0 - 2});
      let best = null, dist = r0;
      for (const dd of [r0, r0 + 16, r0 + 32]) { for (const [dx, dy] of DIRS) { const b = boxAt(dx, dy, dd); if (free(b)) { best = b; dist = dd; break; } } if (best) break; }
      if (!best) { for (const dd of [r0 + 16, r0]) { for (const [dx, dy] of DIRS) { const b = boxAt(dx, dy, dd); if (inside(b)) { best = b; dist = dd; break; } } if (best) break; } }
      if (!best) return;
      placed.push(best);
      if (dist > r0) { const nx = Math.max(best.l, Math.min(pt.x, best.r)), ny = Math.max(best.t, Math.min(pt.y, best.b)), ang = Math.atan2(ny - pt.y, nx - pt.x), rp = sel ? 8 : 6;
        ctx.strokeStyle = ink.mut; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(pt.x + Math.cos(ang) * (rp + 1), pt.y + Math.sin(ang) * (rp + 1)); ctx.lineTo(nx, ny); ctx.stroke(); }
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = ink.halo; ctx.strokeText(txt, best.l, (best.t + best.b) / 2);
      ctx.fillStyle = sel ? (dark() ? '#F5F5F5' : '#1D2678') : ink.ink; ctx.fillText(txt, best.l, (best.t + best.b) / 2);
    });
    ctx.restore();
  }
};
function posMap(card, Dx) {
  kill(charts.pm);
  const host = card.querySelector('.cy-host'), ink = PH_INK(), n = cmState.trail;
  const latest = ORDER.map(vk => ({vk, r: lastG(vk, Dx)})).filter(x => x.r);
  const plot = latest.filter(x => fin(x.r.d)), noD = latest.filter(x => !fin(x.r.d));
  const note = card.querySelector('[data-cm="note"]');
  if (note) note.textContent = noD.length ? `Không có điểm: ${noD.map(x => vName(x.vk)).join(', ')} (${mLabel(noD[0].r.p)} thiếu kỳ trước để tính thay đổi).` : '';
  if (!plot.length) { host.innerHTML = none(); return; }
  const segs = [], sl = plot.find(x => x.vk === st.view);
  if (sl) {
    const by = new Map(C.opRows(P, st.view, Dx).map(r => [r.p, r])); let cur = [];
    for (let i = n - 1; i >= 0; i--) { const p = C.mAdd(sl.r.p, -i), r = by.get(p); if (r && fin(r.g3) && fin(r.d)) cur.push({r, age: i}); else if (cur.length) { segs.push(cur); cur = []; } }
    if (cur.length) segs.push(cur);
  }
  const trailPts = segs.flat();
  const nice = (v, cap) => { v *= 1.12; const s = v <= 10 ? 5 : v <= 40 ? 10 : 20; return Math.min(cap, Math.max(5, Math.ceil(v / s) * s)); };
  const all = [...plot.map(x => x.r), ...trailPts.map(x => x.r)];
  const limX = nice(Math.max(0, ...all.map(r => Math.abs(r.d * 100))), 50), limY = nice(Math.max(0, ...all.map(r => Math.abs(r.g3 * 100))), 100);
  const clamp = (v, L) => Math.max(-L * 0.97, Math.min(L * 0.97, v));
  const pt = (vk, r, extra) => ({x: clamp(r.d * 100, limX), y: clamp(r.g3 * 100, limY), vk, r, clip: Math.abs(r.d * 100) > limX * 0.97 || Math.abs(r.g3 * 100) > limY * 0.97, ...extra});
  const fade = age => 0.22 + 0.78 * (1 - age / Math.max(1, n - 1));
  const ds = segs.map(sg0 => ({type: 'scatter', showLine: true, data: sg0.map(x => pt(st.view, x.r, {age: x.age, dup: x.age === 0})), borderColor: ink.mut, borderWidth: 1.4, tension: 0, order: 2,
    segment: {borderColor: s => hexA(dark() ? '#A3A3A3' : '#64748B', fade(sg0[s.p1DataIndex].age) * 0.8)},
    pointRadius: sg0.map(x => x.age === 0 ? 0 : 3.5), pointHitRadius: sg0.map(x => x.age === 0 ? 0 : 5), pointHoverRadius: sg0.map(x => x.age === 0 ? 0 : 5),
    pointBackgroundColor: sg0.map(x => hexA(phc(phKey(st.view, x.r))[0], fade(x.age))), pointBorderWidth: 0}));
  const L = plot.map(x => pt(x.vk, x.r, {sel: x.vk === st.view, nop: !!P.views[x.vk].no_phase}));
  ds.push({type: 'scatter', $latest: true, data: L, order: 1, pointRadius: L.map(d => d.sel ? 8 : 6), pointHoverRadius: L.map(d => d.sel ? 9 : 7), pointHitRadius: 6,
    pointStyle: L.map(d => d.clip ? 'triangle' : 'circle'), pointBackgroundColor: L.map(d => d.nop ? ink.card : phc(phKey(d.vk, d.r))[0]),
    pointBorderColor: L.map(d => d.nop ? phc('none')[0] : d.sel ? (dark() ? '#F5F5F5' : '#1D2678') : ink.card), pointBorderWidth: L.map(d => d.nop ? 2 : d.sel ? 2.4 : 1.5)});
  host.innerHTML = '<div class="ct-canvas cy-canvas cy-posmap" style="position:relative"><canvas role="img" aria-label="Bản đồ vị trí chu kỳ các phân ngành"></canvas></div>';
  const tk = {color: ink.mut, font: {size: 11.5, weight: '600'}};
  const grid = {color: c => c.tick.value === 0 ? ink.axis : ink.grid, lineWidth: c => c.tick.value === 0 ? 1.6 : 1};
  const fmt = v => sg(v, Math.abs(v % 1) > 1e-9 ? 1 : 0);
  const ch = new Chart(host.querySelector('canvas'), {type: 'scatter', data: {datasets: ds}, plugins: [posPlugin],
    options: {responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {top: 4, right: 6}}, interaction: {mode: 'nearest', intersect: true},
      scales: {x: {min: -limX, max: limX, grid, border: {display: false}, ticks: {...tk, stepSize: limX / 2, callback: fmt}, title: {display: true, text: '← chậm lại · Thay đổi so kỳ trước (đ.p.) · nhanh lên →', color: tk.color, font: {size: 11.5, weight: '600'}}},
        y: {min: -limY, max: limY, grid, border: {display: false}, ticks: {...tk, stepSize: limY / 2, callback: v => fmt(v) + '%'}, title: {display: true, text: 'Tăng trưởng 3 tháng so cùng kỳ (%)', color: tk.color, font: {size: 11.5, weight: '600'}}}},
      plugins: {legend: {display: false}, tooltip: {backgroundColor: dark() ? '#1F1F1F' : '#1D2678', borderColor: dark() ? '#3A3A3A' : '#1D2678', borderWidth: 1, padding: 9, cornerRadius: 6, displayColors: false, filter: x => !x.raw.dup, callbacks: {
        title: it => it[0] ? `${vName(it[0].raw.vk)} · ${mLabel(it[0].raw.r.p)}` : '',
        label: x => { const {vk, r} = x.raw, k = phKey(vk, r); return [`Tăng trưởng 3 tháng so cùng kỳ: ${pct(r.g3)}`, `Thay đổi so kỳ trước: ${ppt(r.d * 100)}`, PH4.includes(k) ? `Pha: ${PH_LAB[k]}` : `${PH_LAB[k]}: ${phWhy(vk, r)}`, `${srcLab(vk)} · biết ngày ${dmy(r.known)}`]; }}}},
      onClick: (e, els) => { const h = els.find(x => ch.data.datasets[x.datasetIndex].$latest); if (h) { const vk = ch.data.datasets[h.datasetIndex].data[h.index].vk; setTimeout(() => setView(vk), 0); } },
      onHover: (e, els) => { e.native.target.style.cursor = els.some(x => ch.data.datasets[x.datasetIndex].$latest) ? 'pointer' : 'default'; }}});
  ch.$pm = {bandG: (P.config?.band_g ?? 0.01) * 100, bandD: (P.config?.band_d ?? 0.01) * 100}; if (ch.chartArea) ch.draw();
  charts.pm.push(ch);
}
// Chế độ momentum: thay bản đồ pha bằng đường tăng trưởng 3 tháng của các phân ngành.
function growthLines(card, Dx) {
  kill(charts.pm);
  const host = card.querySelector('.cy-host'), M = windowMonths().slice(-(cmState.trail * 6 || 36));
  const ser = ORDER.filter(hasContent).map(vk => { const by = new Map(C.opRows(P, vk, Dx).map(r => [r.p, r])); return {name: vName(vk), color: vcol(vk), w: vk === st.view ? 3 : 1.6, values: M.map(p => fin(by.get(p)?.g3) ? +(by.get(p).g3 * 100).toFixed(2) : null)}; });
  const c = {dataset: {blockId: 'cy-growth'}, querySelector: s => host};
  mountLine(c, M.map(mLabel), ser, {unit: '%', digits: 1, aria: 'Tăng trưởng 3 tháng so cùng kỳ theo phân ngành', bag: charts.pm});
}

function hmTip(html, ev) {
  let t = cmState.tip;
  if (!html) { if (t) t.hidden = true; return; }
  if (!t) { t = cmState.tip = el('div', 'cy-tip'); t.setAttribute('role', 'tooltip'); document.body.append(t); addEventListener('scroll', () => { t.hidden = true; }, {passive: true}); }
  t.innerHTML = html; t.hidden = false; t.classList.toggle('cy-tip-dk', dark());
  const w = t.offsetWidth, h = t.offsetHeight, vw = innerWidth, vh = innerHeight;
  let x = ev.clientX + 14, y = ev.clientY + 14;
  if (x + w > vw - 8) x = Math.max(8, ev.clientX - w - 14);
  if (y + h > vh - 8) y = Math.max(8, ev.clientY - h - 14);
  t.style.left = x + 'px'; t.style.top = y + 'px';
}
function pickAt(vk, known) {
  if (!hasContent(vk)) return;
  st.view = vk; st.q = null; st.asof = known && known < LATEST ? known : null;
  hmTip(null); writeUrl(true); render();
}
// Dải ENSO chỉ khi ngành có chuỗi tương tự: chỉ báo id "oni"/"enso*" (ONI, NOAA CPC).
const ENSO = (P.indicators || []).find(i => /^(oni|enso)/i.test(i.id)) || null;
function heatmap(card, Dx) {
  const host = card.querySelector('.cy-host'), n = cmState.hm;
  const rowsBy = ORDER.map(vk => ({vk, known: new Map(C.opRows(P, vk, Dx).map(r => [r.p, r])), all: new Map(P.views[vk].op.rows.map(r => [r.p, r]))}));
  const end = rowsBy.reduce((m, x) => { const ks = [...x.known.values()].filter(r => fin(r.g3)).map(r => r.p); return ks.length && ks[ks.length - 1] > m ? ks[ks.length - 1] : m; }, '');
  if (!end) { host.innerHTML = none(); return; }
  const M = Array.from({length: n}, (_, i) => C.mAdd(end, i - n + 1));
  const oniS = ENSO ? C.indSeries(P, ENSO, Dx).pts.filter(x => fin(x.v)) : [];
  const draw = () => {
    const W0 = host.clientWidth || 600, narrow = W0 < 520, ink = PH_INK(), hasE = oniS.length > 0;
    const Lw = Math.max(narrow ? 92 : 116, Math.min(narrow ? 120 : 170, Math.max(...ORDER.map(v => vName(v).length)) * (narrow ? 6.2 : 6.6) + 18)), top = 30, rh = narrow ? 26 : 24, gap = 3;
    const cw = Math.max(n > 24 ? 7 : 5, (W0 - Lw - 4) / n), W = Math.ceil(Lw + cw * n + 4), yE = top + ORDER.length * (rh + gap) + 14, hE = hasE ? (narrow ? 54 : 62) : 0, H = (hasE ? yE + hE : yE - 10) + 4;
    const oniM = new Map(oniS.map(r => [r.p, r])), OMAX = 2.5, y0 = yE + hE / 2, oy = v => y0 - Math.max(-OMAX, Math.min(OMAX, v)) / OMAX * (hE / 2 - 2);
    const hatch = dark() ? '#4B5563' : '#C4CCDA', uid = 'cyHatch' + (host.dataset.u = host.dataset.u || Math.random().toString(36).slice(2, 7));
    let s = `<svg class="chart cy-hm-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${MOMENTUM ? 'Động lượng' : 'Pha chu kỳ'} theo tháng, ${n} tháng tới ${mLabel(end)}">
      <defs><pattern id="${uid}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="${hatch}" stroke-width="1.3"/></pattern></defs>`;
    M.forEach((p, i) => {
      const x = Lw + i * cw, mm = +p.slice(5, 7);
      if (mm === 1 || (i === 0 && mm <= 10)) { s += `<text x="${x + 1}" y="11" font-size="11" font-weight="700" fill="${ink.ink}">${p.slice(0, 4)}</text>`; if (i) s += `<line x1="${x - 0.5}" x2="${x - 0.5}" y1="2" y2="${H}" stroke="${ink.grid}" stroke-width="1"/>`; }
      if ((mm - 1) % 3 === 0 && cw * 3 >= 18) s += `<text x="${x + (cw - 2) / 2}" y="25" font-size="10.5" font-weight="600" text-anchor="middle" fill="${ink.mut}">${mm}</text>`;
    });
    ORDER.forEach((vk, j) => {
      const y = top + j * (rh + gap), sel = vk === st.view, R = rowsBy[j];
      if (sel) s += `<rect x="0" y="${y - 1}" width="${W}" height="${rh + 2}" fill="${dark() ? 'rgba(255,255,255,.05)' : 'rgba(29,38,120,.05)'}"/><rect x="0" y="${y - 1}" width="2.5" height="${rh + 2}" fill="${dark() ? '#F5F5F5' : '#1D2678'}"/>`;
      s += `<text class="cy-hm-l" data-view="${vk}" x="8" y="${y + rh / 2 + 4}" font-size="${narrow ? 11 : 12}" font-weight="${sel ? 700 : 600}" fill="${sel ? (dark() ? '#F5F5F5' : '#1D2678') : ink.ink}" style="cursor:pointer">${esc(vName(vk).slice(0, narrow ? 19 : 26))}</text>`;
      M.forEach((p, i) => {
        const x = Lw + i * cw, r = R.known.get(p), later = !r && R.all.get(p);
        const st0 = r && fin(r.g3) ? phKey(vk, r) : later && fin(later.g3) ? 'later' : 'miss';
        const a = `data-j="${j}" data-i="${i}" x="${x.toFixed(1)}" y="${y}" width="${Math.max(1, cw - 2).toFixed(1)}" height="${rh}" rx="2"`;
        if (st0 === 'miss') s += `<rect ${a} fill="url(#${uid})" stroke="${hatch}" stroke-width=".6"/>`;
        else if (st0 === 'later') s += `<rect ${a} fill="none" stroke="${ink.axis}" stroke-width="1" stroke-dasharray="2 2"/>`;
        else s += `<rect ${a} fill="${phc(st0)[0]}"${PH4.includes(st0) || MK.includes(st0) ? '' : ' fill-opacity=".55"'}/>`;
      });
    });
    if (hasE) {
      const oc = dark() ? '#C98BB0' : '#861C52';
      s += `<text x="8" y="${yE + 12}" font-size="${narrow ? 11 : 12}" font-weight="600" fill="${ink.ink}">${esc(ENSO.label.slice(0, 16))}</text><text x="8" y="${yE + 27}" font-size="10" fill="${ink.mut}">${esc(ENSO.unit)} · ↑ dương</text><text x="8" y="${yE + 40}" font-size="10" fill="${ink.mut}">↓ âm</text>`
        + `<rect x="${Lw}" y="${oy(0.5).toFixed(1)}" width="${(cw * n).toFixed(1)}" height="${(oy(-0.5) - oy(0.5)).toFixed(1)}" fill="${dark() ? 'rgba(255,255,255,.05)' : 'rgba(29,38,120,.045)'}"/>`
        + `<line x1="${Lw}" x2="${(Lw + cw * n).toFixed(1)}" y1="${y0}" y2="${y0}" stroke="${ink.axis}" stroke-width="1"/>`;
      M.forEach((p, i) => { const r = oniM.get(p), x = Lw + i * cw, w = Math.max(1, cw - 2).toFixed(1); if (!r) return; const yv = oy(r.v), strong = Math.abs(r.v) >= 0.5;
        s += `<rect data-oni="${i}" x="${x.toFixed(1)}" y="${Math.min(yv, y0).toFixed(1)}" width="${w}" height="${Math.max(1, Math.abs(yv - y0)).toFixed(1)}" fill="${oc}" fill-opacity="${strong ? 0.9 : 0.4}"/><rect data-oni="${i}" x="${x.toFixed(1)}" y="${yE}" width="${w}" height="${hE}" fill="transparent"/>`; });
    }
    const xl = Lw + (n - 1) * cw;
    s += `<rect x="${(xl - 1.5).toFixed(1)}" y="${top - 3}" width="${(cw + 1).toFixed(1)}" height="${(hasE ? yE + hE : yE - 10) - top + 5}" rx="3" fill="none" stroke="${dark() ? '#F5F5F5' : '#1D2678'}" stroke-width="1.6" pointer-events="none"/></svg>`;
    const sc = host.querySelector('.cy-hm-scroll') || host.appendChild(el('div', 'cy-hm-scroll'));
    sc.innerHTML = s; if (W > W0) sc.scrollLeft = W;
    const svg = sc.querySelector('svg');
    svg.style.setProperty('height', H + 'px', 'important'); svg.style.setProperty('width', W + 'px', 'important');
    const info = t => { const j = +t.dataset.j, i = +t.dataset.i, vk = ORDER[j], p = M[i]; return {vk, p, r: rowsBy[j].known.get(p), lt: rowsBy[j].all.get(p)}; };
    const oniTip = i => { const p = M[i], r = oniM.get(p); if (!r) return null; return `<b>${esc(ENSO.label)} · ${mLabel(p)}</b><span>${nf(r.v, 2)} ${esc(ENSO.unit)}</span><span>Nguồn: ${esc(ENSO.source)}</span>`; };
    const tipHtml = ({vk, p, r, lt}, touch) => {
      const head = `<b>${esc(vName(vk))} · ${mLabel(p)}</b>`;
      if (!r || !fin(r.g3)) return lt && fin(lt.g3) ? `${head}<span>Chưa công bố tại ${dmy(Dx)} (ngày biết ${dmy(lt.known)})</span>` : `${head}<span>Thiếu dữ liệu${r?.flag ? ': ' + esc(r.flag) : lt?.flag ? ': ' + esc(lt.flag) : ''}</span>`;
      const k = phKey(vk, r);
      return `${head}<span>Tăng trưởng 3 tháng so cùng kỳ: <b>${pct(r.g3)}</b></span><span>Thay đổi so kỳ trước: ${fin(r.d) ? ppt(r.d * 100) : '—'}</span>
        <span>${PH4.includes(k) || MK.includes(k) ? `${MOMENTUM ? 'Động lượng' : 'Pha'}: <b>${esc(keyLab(k, r))}</b>` : `${esc(PH_LAB[k])}: ${esc(phWhy(vk, r))}`}</span><span>Nguồn: ${esc(srcLab(vk))} · ngày biết ${dmy(r.known)}</span>
        <em>${touch ? 'Chạm lần nữa' : 'Bấm'} để xem tại ngày ${dmy(r.known)}</em>`;
    };
    let ptype = 'mouse';
    svg.addEventListener('pointerdown', e => { ptype = e.pointerType; });
    svg.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const o = e.target.closest('rect[data-oni]'); if (o) { hmTip(oniTip(+o.dataset.oni), e); return; } const t = e.target.closest('rect[data-j]'); hmTip(t ? tipHtml(info(t)) : null, e); });
    svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hmTip(null); });
    svg.addEventListener('click', e => {
      const lab = e.target.closest('.cy-hm-l'); if (lab) { setView(lab.dataset.view); return; }
      const o = e.target.closest('rect[data-oni]'); if (o) { cmState.tap = null; hmTip(oniTip(+o.dataset.oni), e); return; }
      const t = e.target.closest('rect[data-j]'); if (!t) { hmTip(null); cmState.tap = null; return; }
      const c = info(t), touch = (e.pointerType || ptype) !== 'mouse', key = t.dataset.j + ':' + t.dataset.i, ok = c.r && fin(c.r.g3) && c.r.known;
      if (touch && cmState.tap !== key) { cmState.tap = key; hmTip(tipHtml(c, true), e); return; }
      cmState.tap = null;
      if (ok) pickAt(c.vk, c.r.known); else if (touch) hmTip(null);
    });
  };
  host.innerHTML = '';
  draw();
  cmState.ro?.disconnect();
  if (window.ResizeObserver) { let w = host.clientWidth; cmState.ro = new ResizeObserver(() => { if (Math.abs(host.clientWidth - w) > 4) { w = host.clientWidth; draw(); } }); cmState.ro.observe(host); }
}
const swatch = (fill, extra = '') => `<svg class="cy-sw" width="14" height="12" viewBox="0 0 14 12" aria-hidden="true"><defs><pattern id="cySwH" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4" stroke="${dark() ? '#4B5563' : '#C4CCDA'}" stroke-width="1.2"/></pattern></defs><rect x=".5" y=".5" width="13" height="11" rx="2" fill="${fill}" ${extra}/></svg>`;
function hmLegend() {
  const ink = PH_INK(), keys = MOMENTUM ? MK : PH4;
  return [...keys.map(k => `<span class="cy-key">${swatch(phc(k)[0])}${esc(PH_LAB[k])}</span>`),
    `<span class="cy-key">${swatch(phc('unclear')[0], 'fill-opacity=".55"')}Chưa rõ / chưa gán</span>`,
    `<span class="cy-key">${swatch('url(#cySwH)', `stroke="${dark() ? '#4B5563' : '#C4CCDA'}" stroke-width=".6"`)}Thiếu dữ liệu</span>`,
    st.asof ? `<span class="cy-key">${swatch('none', `stroke="${ink.axis}" stroke-dasharray="2 2"`)}Chưa công bố tại ${dmy(st.asof)}</span>` : '',
    `<span class="cy-key">${swatch('none', `stroke="${dark() ? '#F5F5F5' : '#1D2678'}" stroke-width="1.6"`)}Kỳ mới nhất</span>`].join('');
}
function cycleCluster(Dx) {
  const src = `${esc(P.views[st.view]?.op?.source || 'nguồn vận hành')}; ${MOMENTUM ? 'nhãn động lượng' : 'pha'} theo quy tắc của engine chu kỳ; tự tính`;
  const what = MOMENTUM ? 'động lượng' : 'pha';
  return `<div class="cy-cm-wrap">
  <div class="card cy-card cy-wide" data-block-id="cy-monitor" id="cy-c-monitor">
    <div class="chart-title">${MOMENTUM ? 'Động lượng vận hành từng phân ngành đang thế nào?' : 'Mỗi phân ngành đang ở pha nào của chu kỳ?'}</div>
    <div class="chart-sub cy-howto"><b>Cách đọc:</b> thanh = ${esc(opName('' + ORDER[0]))} 3 tháng so cùng kỳ năm trước, màu = ${what}; bấm một dòng để chọn phân ngành.</div>
    <div class="chart-sub">${esc(P.views[ORDER[0]]?.op?.label || '')} · số đã biết tại ${dmy(Dx)}${MOMENTUM ? ' · ' + esc(P.meta?.mode_reason || 'ngành tăng trưởng cấu trúc, không ép 4 pha chu kỳ') : ''}</div>
    <div class="cy-host" data-cm="monitor" data-no-recap></div><div class="pw-src">Nguồn: ${src}</div></div>
  <div class="cy-cm-pair">
    <div class="card cy-card" data-block-id="cy-posmap" id="cy-c-posmap">
      ${MOMENTUM ? `<div class="chart-title">Tăng trưởng 3 tháng theo thời gian</div><div class="chart-sub cy-howto"><b>Cách đọc:</b> mỗi đường là một phân ngành, đường đậm là phân ngành đang chọn; trên 0 là cao hơn cùng kỳ năm trước.</div>
      <div class="chart-sub">Tăng trưởng ${esc(opName())} 3 tháng so cùng kỳ (%), theo khoảng đang chọn</div><div class="cy-host" data-cm="pos" data-no-recap></div><div class="cy-cm-note" data-cm="note"></div>`
      : `<div class="chart-title">Vị trí trên bản đồ chu kỳ</div>
      <div class="chart-sub cy-howto"><b>Cách đọc:</b> phải = tăng trưởng nhanh lên, trên = cao hơn cùng kỳ; ô xám giữa = vùng chưa rõ pha.</div>
      <div class="cy-ctl"><span class="cy-lb">Quỹ đạo ${esc(vName(st.view))}</span>${seg('trail', [[3, '3 tháng'], [6, '6 tháng'], [12, '12 tháng']], cmState.trail)}</div>
      <div class="cy-host" data-cm="pos" data-no-recap></div><div class="cy-cm-note" data-cm="note"></div>`}
      <div class="pw-src">Nguồn: ${src}</div></div>
    <div class="card cy-card" data-block-id="cy-heatmap" id="cy-c-heatmap">
      <div class="chart-title">${MOMENTUM ? 'Động lượng' : 'Pha'} từng tháng của các phân ngành</div>
      <div class="chart-sub cy-howto"><b>Cách đọc:</b> mỗi ô là ${what} của một tháng; rê chuột/chạm để xem số, bấm ô để xem trang tại ngày số đó được biết.${ENSO ? ` Dải dưới là ${esc(ENSO.label)} (${esc(ENSO.unit)}) cùng cột tháng.` : ''}</div>
      <div class="cy-ctl"><span class="cy-lb">Số tháng</span>${seg('hm', [[12, '12'], [24, '24'], [36, '36']], cmState.hm)}</div>
      <div class="cy-host" data-cm="heat" data-no-recap></div><div class="cy-legend cy-hm-lg">${hmLegend()}</div>
      ${st.asof ? `<div class="cy-cm-note">Tại ${dmy(st.asof)}: chỉ tô các tháng đã công bố tới ngày đó; các tháng công bố sau không hiện.</div>` : ''}
      <div class="pw-src">Nguồn: ${src}${ENSO ? '; ' + esc(ENSO.source) : ''}</div></div>
  </div></div>`;
}
function drawCluster(host, Dx) {
  setPhaseVars();
  const q = k => host.querySelector(`[data-cm="${k}"]`).closest('.card');
  cycleMonitor(q('monitor'), Dx); (MOMENTUM ? growthLines : posMap)(q('pos'), Dx); heatmap(q('heat'), Dx);
  const lg = host.querySelector('.cy-hm-lg'); if (lg) lg.innerHTML = hmLegend();
  host.querySelectorAll('.cy-cm-pair .cy-seg').forEach(g => !g.dataset.on && (g.dataset.on = '1') && g.addEventListener('click', e => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    const v = +b.dataset.v, k = g.dataset.k; if (cmState[k] === v) return; cmState[k] = v;
    g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.v === v)));
    if (k === 'trail') posMap(q('pos'), D()); else heatmap(q('heat'), D());
  }));
}
function kpis(S) {
  const vk = st.view, o = S.op, r = o?.row, f = S.fin?.row, v3 = C.relView(S.px.r3), t3 = C.pxVerdict(S.px.r3);
  const all = vk === ORDER[0] ? null : C.summary(P, ORDER[0], st.asof);
  const opsK = C.opRows(P, vk, S.D).filter(x => fin(x.g3)), med5 = C.median(opsK.slice(-60).map(x => x.g3));
  const prevQ = f ? C.finRows(P, vk, S.D).find(x => x.q === C.qAdd(f.q, -1)) : null, allF = all?.fin?.row;
  const k = (lab, val, per, bench, cls = '') => `<div class="cy-kpi ${cls}"><span class="cy-kpi-l">${lab}</span><b class="cy-kpi-v">${val}</b><span class="cy-kpi-p">${per}</span><span class="cy-kpi-b">${bench}</span></div>`;
  return `<div class="cy-kpis2">
    ${k(`${esc(S.op?.label || 'Vận hành')} 3 tháng so cùng kỳ`, r ? pct(r.g3) : '—', r ? `3 tháng tới ${mLabel(r.p)} · ${esc(S.opSrc || '')}` : 'chưa đủ dữ liệu', vk === ORDER[0] ? (fin(med5) ? `Trung vị 5 năm: ${pct(med5)}` : '') : (all?.op ? `${esc(all.label)} ${mLabel(all.op.row.p)}: ${pct(all.op.row.g3)}` : ''))}
    ${k('LNST cổ đông mẹ quý so cùng kỳ', f ? esc(C.finShort(f).replace(/ so cùng kỳ/, '')) : '—', f ? `${qLabel(f.q)} · cùng mẫu ${esc(S.fin.coverage)} mã` : 'chưa có quý đã công bố', vk === ORDER[0] ? (prevQ ? `Quý trước (${qLabel(prevQ.q)}): ${esc(C.finShort(prevQ))}` : '') : (allF ? `${esc(all.label)} ${qLabel(allF.q)}: ${esc(C.finShort(allF))}` : ''))}
    ${k('Biên lợi nhuận gộp', f && fin(f.gm) ? nf(f.gm * 100, 1) + '%' : '—', f ? `${qLabel(f.q)} · nhóm ${S.finTickers.length} mã` : '', f && fin(f.gm_prev) ? `Cùng kỳ (cùng mẫu): ${nf(f.gm_prev * 100, 1)}% · ${ppt((f.gm - f.gm_prev) * 100)}` : '')}
    ${k('Giá cổ phiếu 3 tháng', v3 ? esc(v3.ret) : '—', v3 ? `Rổ ${S.tickers.length} mã · ${dmy(S.px.r3.start)}–${dmy(S.px.r3.end)}` : 'chưa có giá hoặc chưa đủ dữ liệu', v3 ? `VN-Index cùng kỳ: ${esc(v3.bench)}` : '')}
    ${k('So VN-Index 3 tháng', v3 ? esc(v3.excess) : '—', t3 ? esc(t3.text) : '', 'Chưa điều chỉnh beta/thanh khoản (xem mục 05)', toneCls(t3?.tone))}
  </div>`;
}
function insight1(S) {
  const o = S.op, r = o?.row, f = S.fin?.row, v3 = C.relView(S.px.r3), t3 = C.pxVerdict(S.px.r3); if (!r) return '';
  const ph = MOMENTUM ? `động lượng: ${C.lc(o.phaseLabel)}` : S.noPhase ? 'chưa gán pha' : `pha ${C.lc(o.phaseLabel)}`;
  return `${esc(S.label)}: ${esc(C.lc(o.label))} 3 tháng tới ${mLabel(r.p)} ${pct(r.g3)} so cùng kỳ (${esc(ph)})${f ? `, LNST cổ đông mẹ ${qLabel(f.q)} ${esc(C.finShort(f))}` : ''}${v3 ? `; giá rổ 3 tháng ${esc(v3.ret)} (${esc(C.lc(t3.text))})` : ''}.`;
}
function afterBlock() {
  const rows = [3, 6].map(n => { const r = C.fwd(P, st.view, st.asof, n), v = r && !r.pending ? C.relView(r) : null;
    if (!r) return `<tr><th scope="row">${n} tháng sau</th><td colspan="3" class="cy-na">không có giá tại ngày này</td></tr>`;
    if (r.pending) return `<tr><th scope="row">${n} tháng sau</th><td colspan="3" class="cy-na">chưa đủ thời gian (cần giá tới ${dmy(r.need)})</td></tr>`;
    const t = C.pxVerdict(r); return `<tr><th scope="row">${n} tháng sau<small>${dmy(r.start)}–${dmy(r.end)}</small></th><td>${esc(v.ret)}</td><td>${esc(v.bench)}</td><td class="${toneCls(t?.tone)}"><b>${esc(v.excess)}</b>${t ? `<small>${esc(t.text)}</small>` : ''}</td></tr>`; }).join('');
  const now = C.summary(P, st.view, null), o = now.op;
  return `<div class="cy-later"><div class="cy-blk-h cy-blk-later">Kết quả nhìn lại sau này <small>không có ở ngày ${dmy(st.asof)}</small></div>
    <div class="cy-later-g"><div><p class="cy-later-t">Rổ ${V().tickers?.length || 0} cổ phiếu và VN-Index sau ngày ${dmy(st.asof)} (từ phiên cuối ≤ ngày chọn)</p><table class="cy-q-t"><thead><tr><th></th><th>Rổ</th><th>VN-Index</th><th>Chênh</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${o ? `<p class="cy-later-t">Số mới nhất hiện nay: ${esc(C.lc(o.label))} ${mLabel(o.row.p)} ${now.noPhase && !MOMENTUM ? '' : `ở ${MOMENTUM ? 'trạng thái' : 'pha'} <b>${esc(o.phaseLabel)}</b> `}(${pct(o.row.g3)} so cùng kỳ, 3 tháng)${now.fin ? `; lợi nhuận ${qLabel(now.fin.row.q)}: ${esc(C.finShort(now.fin.row))}` : ''}.</p>` : ''}</div></div>`;
}
function s1(host) {
  const S = C.summary(P, st.view, st.asof), ins = insight1(S);
  const known = `${ins ? `<p class="cy-insight">${ins}</p>` : ''}${S.noPhase && !MOMENTUM && V().no_phase_reason ? `<p class="cy-note">${esc(V().no_phase_reason)}</p>` : ''}${kpis(S)}${cycleCluster(S.D)}`;
  host.innerHTML = st.asof ? `<div class="cy-then"><div class="cy-blk-h">Thông tin đã biết lúc ${dmy(st.asof)} <small>chỉ số đã công bố tới ngày này</small></div>${known}</div>${afterBlock()}` : known;
  drawCluster(host.querySelector('.cy-cm-wrap'), S.D);
  return S;
}

/* ---------- 02. Động lực chu kỳ: chuỗi Economic driver → Volume/ASP/Cost → Margin → Earnings ---------- */
const STAGE_COLS = [['economic', 'Động lực kinh tế', ['economic']], ['vpc', 'Sản lượng · Giá · Chi phí', ['volume', 'price', 'cost']], ['margin', 'Biên lợi nhuận', ['margin']], ['earnings', 'Lợi nhuận', ['earnings']]];
function s2(host) {
  const dr = (Array.isArray(P.drivers) ? P.drivers : []).filter(d => d && d.label);
  if (!dr.length) { host.innerHTML = none('Chưa có sơ đồ động lực chu kỳ cho ngành này.'); return; }
  const have = new Set(C.indsFor(P, st.view).map(i => i.id));
  const col = ([id, name, stages]) => { const ds = dr.filter(d => stages.includes(d.stage)); if (!ds.length) return '';
    return `<div class="cy-dcol cy-dcol-${id}"><div class="cy-dcol-h">${name}</div>${ds.map(d => { const ids = (d.indicators || []).filter(i => have.has(i));
      return `<${ids.length ? 'button type="button"' : 'div'} class="cy-chip cy-chip-x${ids.length ? '' : ' cy-chip-na'}"${ids.length ? ` data-to="${esc(ids[0])}"` : ' title="Chưa có chuỗi số trên trang"'}><b>${esc(d.label)}</b>${d.text ? `<span>${esc(d.text)}</span>` : ''}</${ids.length ? 'button' : 'div'}>`; }).join('')}</div>`; };
  const cols = STAGE_COLS.map(col).filter(Boolean);
  host.innerHTML = `<div class="cy-drv" aria-label="Sơ đồ động lực chu kỳ ${esc(SECTOR)}"><div class="cy-chain cy-chain-x">${cols.join('<span class="cy-arrow" aria-hidden="true">→</span>')}</div></div>
    <p class="cy-drv-k"><span class="cy-chip cy-chip-sm">Ô đậm</span> bấm để tới chart chỉ báo tương ứng · <span class="cy-chip cy-chip-na cy-chip-sm">Ô nhạt</span> chưa có chuỗi số trên trang.</p>`;
  host.querySelectorAll('[data-to]').forEach(b => b.addEventListener('click', () => {
    const c = root.querySelector('#cy-c-ind-' + b.dataset.to); if (!c) return;
    const det = c.closest('details'); if (det && !det.open) det.open = true;
    c.scrollIntoView({behavior: 'smooth', block: 'center'}); c.classList.add('cy-flash'); setTimeout(() => c.classList.remove('cy-flash'), 1400);
  }));
}

/* ---------- 03. Chỉ báo dẫn dắt ---------- */
const BIN = {line: '#1D2678'};
function indCard(grid, ind, defer) {
  const sub = `${esc(ind.unit)} · ${C.FREQ[ind.freq] || ''} · ${esc(C.ROLE[ind.role] || '')}${fin(ind.known_lag_days) ? ` · công bố trễ ~${ind.known_lag_days} ngày` : ''}${ind.status && ind.status !== 'actual' ? ` · <b class="cy-flag">${esc(C.STATUS[ind.status] || ind.status)}</b>` : ''}`;
  const how = `đường là mức của chỉ báo; nền màu là ${MOMENTUM ? 'trạng thái' : 'pha'} ${esc(C.lc(opName()))} cùng kỳ; đường nét đứt là vùng cao/thấp lịch sử (phân vị 80% / 20%); ▼ đỉnh, ▲ đáy cục bộ.${ind.direction === 1 ? ' Chỉ báo tăng thường đi cùng lợi nhuận tăng.' : ind.direction === -1 ? ' Chỉ báo tăng thường đi cùng lợi nhuận giảm.' : ''}`;
  const c = dcard('ind-' + ind.id, ind.label, sub, `${ind.source || ''}${ind.status === 'proxy' ? ' (chuỗi thay thế)' : ''}`, [ind.formula ? `Công thức: ${esc(ind.formula)}.` : '', ind.note ? esc(ind.note) : ''].filter(Boolean).join(' '), how);
  c.querySelector('.cy-host').after(el('div', 'cy-readout', ''));
  const modes = [['lv', 'Mức dài hạn'], ['gr', 'Tốc độ thay đổi'], ...(ind.season && ind.freq !== 'Q' ? [['se', 'So cùng tháng các năm']] : [])];
  const ctl = el('div', 'cy-ctl', seg('m', modes, st.mode[ind.id] || 'lv'));
  c.querySelector('.chart-sub:not(.cy-howto)').after(ctl);
  ctl.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; st.mode[ind.id] = b.dataset.v; ctl.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === b.dataset.v))); drawInd(c, ind); });
  grid.append(c);
  const run = () => { try { drawInd(c, ind); } catch (e) { console.error('[sector-cycle] ' + ind.id, e); } };
  if (defer) c.$draw = run; else run();
  return c;
}
// Chuỗi trong khoảng đang chọn + nền pha theo tháng của phân ngành đang xem.
function inWin(S, extra) {
  const M = windowMonths(), a = M[0], b = M[M.length - 1];
  return S.pts.map(x => ({...x, ...(extra ? extra(x) : {})})).filter(x => endM(x.p) >= a && endM(x.p) <= b);
}
function drawInd(c, ind) {
  const host = c.querySelector('.cy-host'), ro = c.querySelector('.cy-readout'), mode = st.mode[ind.id] || 'lv';
  const S = C.indSeries(P, ind, st.asof), all = S.pts.filter(x => fin(x.v));
  killIn(host);
  if (all.length < 2) { host.innerHTML = none('Chưa đủ dữ liệu tại thời điểm và khoảng đang chọn.'); ro.textContent = ''; return; }
  const ph = C.phaseMap(P, st.view, D()), band = x => { const ph0 = ph.get(endM(x.p)); return ph0 && !MOMENTUM ? BAND[ph0] : null; };
  const unit = ind.unit, d = ind.unit === '%' || /^%/.test(ind.unit) ? 1 : Math.abs(all[all.length - 1].v) >= 100 ? 0 : Math.abs(all[all.length - 1].v) >= 10 ? 1 : 2;
  const z = C.zones(all.map(x => x.v)), rank = C.pctRank(all.map(x => x.v)), lastRow = (ind.rows || []).filter(r => fin(r.pct) && (C.isLatest(P, st.asof) || (r.known && r.known <= D()))).pop();
  const rk = fin(lastRow?.pct) ? (lastRow.pct > 1 ? lastRow.pct / 100 : lastRow.pct) : rank, zl = C.zoneLabel(rk);
  const lab = x => S.freq === 'Q' ? qLabel(x.p) : mLabel(x.p), lag = Array.isArray(ind.lag_range) ? ` · dẫn trước lợi nhuận khoảng ${ind.lag_range[0] === ind.lag_range[1] ? ind.lag_range[0] : ind.lag_range[0] + '–' + ind.lag_range[1]} tháng` : '';
  const last = all[all.length - 1];
  ro.innerHTML = `<span>Mới nhất ${lab(last)}: <b>${nf(last.v, d)} ${esc(unit)}</b></span>${zl ? `<span>Phân vị lịch sử: <b>${nf(rk * 100, 0)}%</b> → <b class="cy-z cy-z-${zl.tone}">${zl.t}</b></span>` : '<span class="cy-na">Chưa đủ 24 điểm để xác định vùng cao/thấp</span>'}${last.known ? `<span>Biết ngày ${dmy(last.known)}</span>` : ''}${lag ? `<span>${lag.slice(3)}</span>` : ''}`;
  if (mode === 'se') { seasonCard(host, ind, S); return; }
  if (mode === 'gr') {
    const g = C.growthOf(ind, S), pts = inWin({pts: g.pts}), gp = g.unit === '%' ? 100 : 1;
    if (!pts.some(x => fin(x.v))) { host.innerHTML = none('Chưa đủ dữ liệu để tính tốc độ thay đổi (cần cùng kỳ năm trước).'); return; }
    const labels = pts.map(x => x.p), vals = pts.map(x => fin(x.v) ? +(x.v * gp).toFixed(2) : null), du = g.unit === '%' ? '%' : unit;
    const o = baseOpts(labels, {unit: du, digits: 1, zero: false, tick: tick, cb: {title: it => lab(pts[it[0]?.dataIndex]), label: x => `${ind.label} (${g.note}): ${g.unit === '%' ? sg(x.raw, 1) + '%' : nf(x.raw, d) + ' ' + unit}`}});
    mk(host, {type: 'bar', data: {labels, datasets: [{type: 'bar', label: ind.label, data: vals, backgroundColor: BIN.line, borderRadius: 2, categoryPercentage: 0.95, barPercentage: 0.9, maxBarThickness: 18}]}, options: o, aria: `${ind.label}, ${g.note}`}, charts.ind, {bands: pts.map(band)});
    return;
  }
  const pts = inWin(S), labels = pts.map(x => x.p), vals = pts.map(x => fin(x.v) ? +x.v.toFixed(4) : null);
  const turns = C.turning(S.pts.map(x => x.v)).map(t => ({...t, p: S.pts[t.i].p})).map(t => ({...t, i: labels.indexOf(t.p)})).filter(t => t.i >= 0);
  const ds = [{type: 'line', label: ind.label, data: vals, borderColor: BIN.line, backgroundColor: BIN.line, borderWidth: 2.2, pointRadius: pts.length > 80 ? 0 : 2, pointHoverRadius: 4, tension: 0, spanGaps: false, order: 1}];
  if (z) [['hi', z.hi, 'Vùng cao (phân vị 80%)'], ['lo', z.lo, 'Vùng thấp (phân vị 20%)']].forEach(([k, v, n]) => ds.push({type: 'line', label: n, data: labels.map(() => +v.toFixed(4)), borderColor: dark() ? '#94A3B8' : '#64748B', borderDash: [5, 4], borderWidth: 1.3, pointRadius: 0, pointHoverRadius: 0, order: 3}));
  const o = baseOpts(labels, {unit, digits: d, tick: tick, cb: {title: it => lab(pts[it[0]?.dataIndex]), label: x => `${x.dataset.label}: ${nf(x.raw, d)} ${unit}`}});
  mk(host, {type: 'line', data: {labels, datasets: ds}, options: o, aria: `${ind.label} dài hạn`}, charts.ind, {bands: pts.map(band), turns});
}
function seasonCard(host, ind, S) {
  const se = C.seasonOf(S), color = BIN.line;
  if (!se) { host.innerHTML = none('Chỉ báo không có chuỗi tháng để so cùng tháng.'); return; }
  const {cy, years, MM, hist, enough} = se, ds = [];
  if (enough) {
    ds.push({label: 'Cao nhất các năm trước', data: hist.map(a => a.length >= 3 ? Math.max(...a) : null), borderWidth: 0, pointRadius: 0, backgroundColor: 'rgba(137,151,214,.22)', fill: false});
    ds.push({label: 'Thấp nhất các năm trước', data: hist.map(a => a.length >= 3 ? Math.min(...a) : null), borderWidth: 0, pointRadius: 0, backgroundColor: 'rgba(137,151,214,.22)', fill: '-1'});
    ds.push({label: 'Trung vị các năm trước', data: hist.map(a => a.length >= 3 ? C.median(a) : null), borderColor: '#64748B', backgroundColor: '#64748B', borderDash: [5, 4], borderWidth: 1.6, pointRadius: 0});
  }
  if (years.length) ds.push({label: String(cy - 1), data: se.cur(cy - 1), borderColor: '#8997D6', backgroundColor: '#8997D6', borderWidth: 1.8, pointRadius: 2});
  ds.push({label: String(cy), data: se.cur(cy), borderColor: color, backgroundColor: color, borderWidth: 2.6, pointRadius: 3});
  const labels = MM.map(mm => 'T' + (+mm)), yrs = years.length ? `${years[0]}–${years[years.length - 1]}` : '';
  const key = `<div class="cy-legend cy-legend-i">${enough ? `<span class="cy-key"><i style="background:rgba(137,151,214,.35)"></i>Dải thấp nhất–cao nhất ${yrs}</span><span class="cy-key"><i class="dash" style="border-color:#64748B"></i>Trung vị ${yrs}</span>` : '<span class="cy-key cy-na">Chưa đủ 3 năm cùng tháng để vẽ dải và trung vị</span>'}${years.length ? `<span class="cy-key"><i style="background:#8997D6"></i>${cy - 1}</span>` : ''}<span class="cy-key"><i style="background:${color}"></i>${cy}</span></div>`;
  host.innerHTML = ''; const box = el('div'); host.append(box);
  const d = Math.abs(S.pts[S.pts.length - 1]?.v) >= 100 ? 0 : 1;
  mk(box, {type: 'line', data: {labels, datasets: ds}, aria: ind.label + ' theo tháng các năm', options: baseOpts(labels, {unit: ind.unit, digits: d, tick: l => l, maxTicks: 12, cb: {title: it => `${labels[it[0]?.dataIndex]} · ${ind.label}`, label: x => `${x.dataset.label}: ${nf(x.raw, d + 1)} ${ind.unit}`}})}, charts.ind, null);
  box.insertAdjacentHTML('afterbegin', key);
}
function insight3() {
  const inds = C.indsFor(P, st.view).slice(0, 8);
  const parts = inds.map(ind => { const S = C.indSeries(P, ind, st.asof), v = S.pts.filter(x => fin(x.v)); const rk = C.pctRank(v.map(x => x.v)), zl = C.zoneLabel(rk); return zl && zl.tone !== 'mid' ? `${ind.label} ${C.lc(zl.t)}` : null; }).filter(Boolean);
  return parts.length ? `Vị trí so lịch sử: ${parts.join('; ')}.` : '';
}
function s3(host) {
  killIn(host); host.innerHTML = ''; kill(charts.ind);
  const inds = C.indsFor(P, st.view).slice(0, 8);
  if (!inds.length) {
    const lbl = VIEWS.find(x => x[0] === st.view)?.[1] || '', home = ORDER[0];
    host.innerHTML = none(`Phân ngành${lbl ? ' “' + esc(lbl) + '”' : ''} chưa có chỉ báo dẫn dắt riêng (không liên quan tới ngày đang chọn). Chỉ báo của cả ngành xem ở phân ngành khác.`);
    if (home && home !== st.view && hasContent(home)) { const b = el('button', 'cy-btn', 'Xem chỉ báo ' + esc(VIEWS.find(x => x[0] === home)?.[1] || 'toàn ngành')); b.type = 'button'; b.addEventListener('click', () => setView(home)); host.append(b); }
    return;
  }
  const ins = insight3(); if (ins) host.append(el('p', 'cy-insight', esc(ins)));
  const grid = el('div', 'cy-grid2'); host.append(grid);
  const main = inds.slice(0, 6), more = inds.slice(6);
  main.forEach(i => indCard(grid, i));
  if (more.length) {
    const det = el('details', 'cy-more-ind', `<summary>Thêm chỉ báo (${more.length})</summary>`); host.append(det);
    const g2 = el('div', 'cy-grid2'); det.append(g2);
    const cards = more.map(i => indCard(g2, i, true)); let done = false;
    det.addEventListener('toggle', () => { if (det.open && !done) { done = true; cards.forEach(c => c.$draw()); setTimeout(() => window.dispatchEvent(new Event('resize')), 30); } });
  }
  host.append(el('p', 'cy-foot', 'Chỉ báo chỉ dùng điểm đã công bố tới thời điểm đang chọn (ngày biết ghi trong dữ liệu); chỉ báo gián tiếp hoặc ngắn được gắn nhãn. Thiếu số để trống, không nội suy. Phân vị lịch sử cần tối thiểu 24 điểm.'));
}

/* ---------- 04. Kiểm định chu kỳ lợi nhuận ---------- */
const BREADTH_SHARE = 0.6;
function breadth(r) {
  const ks = Object.keys(r.contrib || {}); if (!ks.length) return null;
  const tot = ks.reduce((s, t) => s + r.contrib[t], 0), dir = Math.sign(tot);
  const up = ks.filter(t => r.contrib[t] > 0).length, same = ks.filter(t => Math.sign(r.contrib[t]) === dir && dir !== 0).length;
  const top = r.top, exChg = tot - (r.contrib[top] || 0);
  const pctOk = fin(r.npat_yoy) && fin(r.npat_yoy_ex_top) && r.npat_base > 0 && !r.sign_flip && Math.abs(r.npat_yoy) <= 5 && Math.abs(r.npat_yoy_ex_top) <= 5;
  const a = pctOk ? r.npat_yoy : tot, b = pctOk ? r.npat_yoy_ex_top : exChg;
  const dominated = dir !== 0 && (Math.sign(b) !== Math.sign(a) || Math.abs(b) < Math.abs(a) / 2);
  return {n: ks.length, tot, up, same, top, exChg, pctOk, label: dominated ? 'Do vài mã chi phối' : same / ks.length >= BREADTH_SHARE ? 'Diện rộng' : 'Phân hóa'};
}
function contribCard(box) {
  killIn(box); box.innerHTML = '';
  const fr = C.finRows(P, st.view, st.asof), withC = fr.filter(r => r.contrib && Object.keys(r.contrib).length);
  if (!withC.length) return null;
  const r = withC.find(x => x.q === st.q) || withC[withC.length - 1], ks = Object.keys(r.contrib).sort((a, b) => r.contrib[b] - r.contrib[a]), B = breadth(r);
  const grp = C.npatPct(r) != null ? pct(r.npat_yoy) : `${sg(r.npat_chg, 1)} tỷ đồng`, ex = B.pctOk ? pct(r.npat_yoy_ex_top) : `${sg(B.exChg, 1)} tỷ đồng`;
  const stats = `<div class="cy-cstats">
    <div><small>Tổng thay đổi LNST mẹ</small><b>${sg(r.npat_chg, 1)} tỷ đồng</b><span>Nhóm ${esc(grp)} so cùng kỳ</span></div>
    <div><small>Mã có LNST tăng</small><b>${B.up}/${B.n} mã</b><span>${nf(B.up / B.n * 100, 0)}% số mã cùng mẫu</span></div>
    <div><small>Bỏ mã đóng góp lớn nhất (${esc(B.top)})</small><b>${esc(ex)}</b><span>${esc(B.top)} đóng góp ${sg(r.contrib[B.top], 1)} tỷ đồng</span></div>
    <div class="cy-breadth cy-br-${B.label === 'Diện rộng' ? 'wide' : B.label === 'Phân hóa' ? 'mix' : 'few'}"><small>Kết luận theo quy tắc</small><b>${B.label}</b><span>${B.same}/${B.n} mã cùng chiều nhóm</span></div></div>`;
  const c = dcard('cy-d-contrib', 'Lợi nhuận thay đổi nhờ cả nhóm hay chỉ vài mã?', `Nhóm DN niêm yết trong mẫu · đóng góp từng mã vào thay đổi LNST cổ đông mẹ so cùng kỳ (tỷ đồng), cùng mẫu ${ks.length} mã`, `${finSrc()}; tự tính`, '',
    `mỗi cột là phần một mã làm LNST cổ đông mẹ của cả nhóm tăng (xanh ngọc) hoặc giảm (tím). Quy tắc: <b>Do vài mã chi phối</b> khi bỏ mã đóng góp lớn nhất mà tăng trưởng nhóm đổi dấu hoặc còn chưa tới một nửa; nếu không, <b>Diện rộng</b> khi ≥${BREADTH_SHARE * 100}% số mã cùng chiều nhóm, còn lại là <b>Phân hóa</b>.`);
  c.id = 'cy-c-q-contrib'; box.append(c);
  const sel = el('label', 'cy-sel cy-qsel', `Quý <select>${withC.map(x => `<option value="${x.q}"${x.q === r.q ? ' selected' : ''}>${qLabel(x.q)}</option>`).join('')}</select>`);
  c.querySelector('.chart-sub:not(.cy-howto)').after(sel); sel.after(el('div', '', stats));
  sel.querySelector('select').addEventListener('change', e => { st.q = e.target.value; contribCard(box); });
  mountLine(c, ks, [{name: 'Đóng góp tăng', color: COL.up, values: ks.map(t => r.contrib[t] >= 0 ? r.contrib[t] : null)}, {name: 'Đóng góp giảm', color: COL.neg, values: ks.map(t => r.contrib[t] < 0 ? r.contrib[t] : null)}],
    {unit: 'tỷ đồng', digits: 1, native: 'stack', zero: true, time: false, aria: 'Đóng góp vào thay đổi LNST'});
  return {r, B};
}
// Hàng kiểm định: thanh CI 95% trong [-1, 1]. Chưa đủ bằng chứng thì không hiện số (dấu —) và không tô màu.
function ciBar(v) {
  if (v.verdict === 'insufficient' || !fin(v.corr) || !Array.isArray(v.ci95) || !fin(v.ci95[0]) || !fin(v.ci95[1])) return '<span class="cy-na">—</span>';
  const X = x => (Math.max(-1, Math.min(1, x)) + 1) / 2 * 100;
  return `<svg class="cy-ci" viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden="true"><line x1="50" x2="50" y1="0" y2="14" stroke="currentColor" opacity=".35" vector-effect="non-scaling-stroke"/><line x1="${X(v.ci95[0])}" x2="${X(v.ci95[1])}" y1="7" y2="7" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke"/><circle cx="${X(v.corr)}" cy="7" r="3.2" fill="currentColor"/></svg>`;
}
function validationCard(host) {
  const items = C.validationItems(P, st.view), ind = new Map((P.indicators || []).map(i => [i.id, i]));
  if (!items.length) { host.append(el('p', 'cy-note', 'Chưa có kiểm định chỉ báo → lợi nhuận cho ngành này (không đủ chuỗi quý hoặc chưa chạy).')); return; }
  const rows = items.map(v => { const i = ind.get(v.indicator), ok = v.verdict !== 'insufficient';
    return `<tr class="cy-v-${v.verdict}"><th scope="row">${esc(i?.label || v.indicator)}<small>${esc(C.ROLE[i?.role] || '')}${i?.status && i.status !== 'actual' ? ' · ' + esc(C.STATUS[i.status] || '') : ''}</small></th><td>${esc(C.targetLabel(v.target))}</td>
      <td>${fin(v.lag_m) ? v.lag_m + ' tháng' : '—'}</td><td>${ok && fin(v.corr) ? nf(v.corr, 2) : '—'}</td><td class="cy-ci-c">${ciBar(v)}${ok && Array.isArray(v.ci95) && fin(v.ci95[0]) ? `<small>${nf(v.ci95[0], 2)} đến ${nf(v.ci95[1], 2)}</small>` : ''}</td>
      <td>${fin(v.n) ? v.n : '—'}</td><td>${ok && fin(v.p_adj) ? nf(v.p_adj, 3) : '—'}</td><td><span class="cy-vd cy-vd-${v.verdict}">${esc(C.VERDICT[v.verdict])}</span>${v.note ? `<small>${esc(v.note)}</small>` : ''}</td></tr>`; }).join('');
  const m = P.validation?.method;
  const c = dcard('cy-d-validation', 'Chỉ báo nào thực sự báo trước lợi nhuận?', `Tương quan quý (YoY) chỉ báo → ${(P.validation?.targets || []).map(C.targetLabel).join(', ') || 'doanh thu, LNST, biên'} của nhóm ${esc(V().label)}, độ trễ riêng từng chỉ báo`, `${finSrc()}; chỉ báo theo mục 03; tự tính`,
    m ? esc(typeof m === 'string' ? m : (m.text || m.description || Object.values(m).filter(x => typeof x === 'string').join('. '))) : '',
    '<b>Được ủng hộ</b> khi đủ số quý, p đã hiệu chỉnh kiểm định bội &lt; 0,05, khoảng tin cậy 95% không chứa 0 và đúng dấu kỳ vọng; <b>Yếu</b> khi đủ số quý nhưng không đạt; <b>Chưa đủ bằng chứng</b> khi thiếu số quý: không hiện hệ số để tránh tô đẹp.');
  host.append(c);
  const hc = c.querySelector('.cy-host'); hc.innerHTML = `<div class="tbl-wrap cy-scroll"><table class="cy-tbl cy-vt"><thead><tr><th>Chỉ báo</th><th>Mục tiêu</th><th>Độ trễ</th><th>Hệ số tương quan</th><th>Khoảng tin cậy 95%</th><th>Số quý</th><th>p hiệu chỉnh</th><th>Kết luận</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function s4(host) {
  killIn(host); kill(charts.q); host.innerHTML = '';
  const v = V(), M = windowMonths(), Dx = D(), inW = q => C.qEndMonth(q) >= M[0] && C.qEndMonth(q) <= M[M.length - 1];
  const Q = C.finRows(P, st.view, st.asof).filter(r => inW(r.q)), opBy = new Map(C.opRows(P, st.view, Dx).map(r => [r.p, r])), lab = Q.map(r => qLabel(r.q));
  const ins = el('p', 'cy-insight'); host.append(ins);
  const sub = `Nhóm DN niêm yết trong mẫu (${(v.fin_tickers || []).length} mã: ${esc((v.fin_tickers || []).join(', '))}) · BCTC hợp nhất quý, so cùng kỳ trên cùng mẫu hai kỳ`;
  const grid = el('div', 'cy-grid2 cy-grid-q'); host.append(grid);
  if (!Q.length) grid.innerHTML = '<p class="cy-empty">Chưa có quý BCTC đã công bố trong khoảng đang chọn.</p>';
  else {
    const q1 = dcard('q-op', `${C.uc(v.op?.label || 'Vận hành')} theo quý tăng hay giảm so cùng kỳ?`, `${esc(v.op?.scope || '')} · tổng 3 tháng của quý so cùng kỳ năm trước (%)`, `${v.op?.source || ''}; tự tính`, v.no_phase ? esc(v.no_phase_reason || v.op?.phase_note || '') : '', 'cột trên 0 là quý cao hơn cùng quý năm trước; đặt cạnh doanh thu và lợi nhuận cùng quý ở ba chart còn lại.'); grid.append(q1);
    mountLine(q1, lab, [{name: 'Vận hành quý', color: vcol(st.view), values: Q.map(r => { const o = opBy.get(C.qEndMonth(r.q)); return fin(o?.g3) ? +(o.g3 * 100).toFixed(2) : null; })}], {unit: '%', native: 'bar', zero: true, aria: 'Tăng trưởng vận hành quý'});
    const q2 = dcard('q-rev', 'Doanh thu nhóm doanh nghiệp tăng hay giảm so cùng kỳ?', sub, `${finSrc()}; tự tính`, '', 'cột là tăng trưởng doanh thu thuần quý so cùng kỳ (cùng mẫu hai kỳ).'); grid.append(q2);
    mountLine(q2, lab, [{name: 'Doanh thu so cùng kỳ', color: COL.rev, values: Q.map(r => fin(r.rev_yoy) ? +(r.rev_yoy * 100).toFixed(2) : null)}], {unit: '%', native: 'bar', zero: true, aria: 'Tăng trưởng doanh thu quý'});
    const q3 = dcard('q-gm', 'Biên lợi nhuận gộp đang mở rộng hay thu hẹp?', sub.replace(', so cùng kỳ trên cùng mẫu hai kỳ', ''), `${finSrc()}; tự tính`, '', 'đường đậm là biên gộp quý, đường nhạt là biên gộp cùng quý năm trước (cùng mẫu).'); grid.append(q3);
    mountLine(q3, lab, [{name: 'Biên gộp', color: COL.rev, values: Q.map(r => fin(r.gm) ? +(r.gm * 100).toFixed(2) : null)}, {name: 'Cùng kỳ năm trước', color: COL.prev, values: Q.map(r => fin(r.gm_prev) ? +(r.gm_prev * 100).toFixed(2) : null)}], {unit: '%', aria: 'Biên lợi nhuận gộp'});
    const q4 = dcard('q-npat', 'LNST cổ đông mẹ quý này so với cùng quý năm trước?', sub, `${finSrc()}; tự tính`, '', 'cột đậm là LNST cổ đông mẹ quý này, cột nhạt là cùng quý năm trước, trên cùng mẫu doanh nghiệp có số ở cả hai kỳ.'); grid.append(q4);
    mountLine(q4, lab, [{name: 'Quý này', color: COL.npat, values: Q.map(r => fin(r.npat_base) && fin(r.npat_chg) ? +(r.npat_base + r.npat_chg).toFixed(1) : null)}, {name: 'Cùng kỳ năm trước', color: COL.prev, values: Q.map(r => fin(r.npat_base) ? r.npat_base : null)}], {unit: 'tỷ đồng', digits: 0, native: 'bar', zero: true, aria: 'LNST cổ đông mẹ quý'});
    const fx = v.fin_excluded || [], fxp = fx.filter(x => x.parent), fxr = fx.filter(x => !x.parent);
    if (fxp.length) grid.after(el('p', 'cy-foot', `Cộng gộp bỏ công ty con khi công ty mẹ cùng mẫu: ${esc(fxp.map(x => x.parent + ' ⊃ ' + x.ticker).join(', '))}.`));
    if (fxr.length) grid.after(el('p', 'cy-foot', `Cộng gộp bỏ các mã thiếu báo cáo tài chính: ${esc(fxr.map(x => x.ticker + (x.reason ? ' (' + x.reason + ')' : '')).join(', '))}.`));
  }
  const cb = el('div', 'cy-contrib'); host.append(cb);
  let out = null; try { out = contribCard(cb); } catch (e) { console.error('[sector-cycle] contrib', e); }
  if (out) { const {r, B} = out, grp = C.npatPct(r) != null ? pct(r.npat_yoy) : `${sg(r.npat_chg, 1)} tỷ đồng`;
    ins.textContent = `${qLabel(r.q)}: LNST cổ đông mẹ nhóm ${grp} so cùng kỳ; bỏ ${B.top} còn ${B.pctOk ? pct(r.npat_yoy_ex_top) : sg(B.exChg, 1) + ' tỷ đồng'}, ${B.up}/${B.n} mã tăng → ${B.label.toLowerCase()}.`;
  } else ins.remove();
  validationCard(host);
}

/* ---------- 05. Chu kỳ cổ phiếu và backtest ---------- */
const RV = vk => RS?.views?.[vk] || null;
const BTV = vk => RS?.phase_backtest?.views?.[vk] || null;
const winName = w => { const m = String(w).match(/^(\d+)M_to_(\d{4}-\d\d-\d\d)$/); if (m) return `${m[1]} tháng tới ${dmy(m[2])}`; return ({'1Y': '1 năm', '3Y': '3 năm', '5Y': '5 năm', since_2016: 'Từ 2016', since_start: 'Từ đầu mẫu', since_2018: 'Từ 2018', YTD: 'Từ đầu năm'})[w] || w; };
const bt = {dim: null, h: '6', basket: 'ew'};
const BASKET_LAB = {ew: 'Rổ nghiên cứu (tỷ trọng đều)', ff: 'Rổ free-float', liq: 'Rổ điều chỉnh thanh khoản'};
const verdictChip = v => `<span class="cy-vd cy-vd-${v || 'insufficient'}">${esc(({...C.VERDICT, contrary: 'Ngược kỳ vọng'})[v] || 'Chưa đủ bằng chứng')}</span>`;
const hasBt = vk => { const b = BTV(vk); return !!(b && b.dims && Object.keys(b.dims).length); };
function stockStatus(vk, Dx) {
  const S = C.summary(P, vk, Dx), r3 = S.px.r3, v3 = C.relView(r3), t3 = C.pxVerdict(r3), R = RV(vk), N = (V().tickers || []).length;
  let liq = '<span class="cy-na">N/A (chưa có dữ liệu thanh khoản)</span>';
  const e = (R?.rebalance_summary?.liq_price?.n_eligible_by_rebalance || []).filter(x => x[0] <= Dx).pop();
  if (e) liq = e[1] < 3 ? `<b>N/A</b><small>không đại diện: ${e[1]}/${N} mã đạt chuẩn (cần ≥ 3) tại ${dmy(e[0])}</small>` : `<b>${e[1]}/${N} mã đạt</b><small>tái cân bằng ${dmy(e[0])}</small>`;
  const trend = r3 && fin(r3.ret) ? `<b>${r3.ret >= 0 ? 'Tăng' : 'Giảm'} ${C.pctPlain(Math.abs(r3.ret))}</b><small>rổ tỷ trọng đều, price return</small>` : '<span class="cy-na">chưa có giá hoặc chưa đủ dữ liệu</span>';
  const rel = v3 && fin(r3.excess_pp) ? `<b>${esc(v3.excess)}</b><small>VN-Index ${esc(v3.bench)} · ${esc(C.lc(t3.text))}</small>` : '<span class="cy-na">—</span>';
  const cmp = (R?.compare || []).find(x => /^3M/.test(x.window)), lw = cmp && fin(cmp.liqw_price_excess_pp) ? `<b>${esc(sg(cmp.liqw_price_excess_pp, 1))} đ.p.</b><small>rổ trọng số thanh khoản, ${esc(winName(cmp.window))}</small>` : '<span class="cy-na">N/A</span>';
  return {S, r3, html: `<div class="tbl-wrap cy-scroll"><table class="cy-tbl cy-s5t"><thead><tr><th>Xu hướng giá tuyệt đối (3 tháng)</th><th>So VN-Index (price return)</th><th>Sau điều chỉnh thanh khoản</th><th>Rổ lọc thanh khoản</th></tr></thead>
    <tbody><tr><td>${trend}</td><td class="${toneCls(t3?.tone)}">${rel}</td><td>${lw}</td><td>${liq}</td></tr></tbody></table></div>`};
}
// Chart hiệu suất lũy kế từ chuỗi tháng của nghiên cứu: rổ tỷ trọng đều, rổ trọng số thanh khoản (trước/sau điều chỉnh thanh khoản) và VN-Index cùng gốc 100.
function cumCard(grid) {
  const R = RV(st.view), ch = R?.chart; if (!ch?.months?.length) return;
  const Dm = D().slice(0, 7), M = windowMonths(), a = M[0];
  const idx = ch.months.map((m, i) => [m, i]).filter(([m]) => m >= a && m <= Dm).map(x => x[1]);
  const keys = ['ew_price', 'liqw_price', 'vnindex'].filter(k => Array.isArray(ch[k]));
  const k0 = idx.find(i => keys.every(k => fin(ch[k][i]))); if (k0 == null) return;
  const use = idx.filter(i => i >= k0), reb = k => use.map(i => fin(ch[k][i]) && fin(ch[k][k0]) ? +(ch[k][i] / ch[k][k0] * 100).toFixed(2) : null);
  const ph = C.phaseMap(P, st.view, D());
  const c = dcard('cy-s5-cum', 'Rổ cổ phiếu so với VN-Index: trước và sau điều chỉnh thanh khoản', `Rổ ${(R.tickers || V().tickers || []).length} mã price return, cùng gốc 100 tại ${mLabel(ch.months[k0])} · giá trị cuối tháng${MOMENTUM ? '' : ' · nền màu = pha vận hành'}`, `${SRC.px}; tự tính`,
    'Rổ trọng số thanh khoản: tỷ trọng ∝ trung vị GTGD khớp lệnh 60 phiên, đặt lại đầu quý. Nếu đường tỷ trọng đều vượt xa đường trọng số thanh khoản thì phần vượt trội đến từ mã kém thanh khoản, khó thực hiện được trên thị trường.',
    'đường đậm là rổ tỷ trọng đều, đường nhạt là rổ điều chỉnh thanh khoản, đường cam nét đứt là VN-Index; khoảng cách giữa các đường là ảnh hưởng của cách đặt trọng số.');
  grid.append(c);
  const labels = use.map(i => ch.months[i]);
  const ds = [{n: 'Tỷ trọng đều', k: 'ew_price', c: COL.basket, w: 2.4}, {n: 'Trọng số thanh khoản', k: 'liqw_price', c: '#861C52', w: 1.8}, {n: 'VN-Index', k: 'vnindex', c: COL.vn, w: 1.8, dash: [5, 4]}].filter(x => keys.includes(x.k))
    .map(x => ({type: 'line', label: x.n, data: reb(x.k), borderColor: x.c, backgroundColor: x.c, borderWidth: x.w, borderDash: x.dash, pointRadius: 0, pointHoverRadius: 4, tension: 0, spanGaps: false}));
  const host = c.querySelector('.cy-host'), o = baseOpts(labels, {unit: 'chỉ số', ref: 100, digits: 0, tick: tick, cb: {title: it => mLabel(labels[it[0]?.dataIndex]), label: x => `${x.dataset.label}: ${nf(x.raw, 1)} (${sg(x.raw - 100, 1)}% từ gốc)`}});
  o.plugins.legend = {display: true, labels: {boxWidth: 12, color: dark() ? '#C7CDD8' : '#475569', font: {size: 12, weight: '600'}}};
  mk(host, {type: 'line', data: {labels, datasets: ds}, options: o, aria: 'Hiệu suất lũy kế rổ so với VN-Index'}, charts.px, {bands: labels.map(m => !MOMENTUM && ph.get(m) ? BAND[ph.get(m)] : null)});
}
function compareCard(grid) {
  const R = RV(st.view), rows = (R?.compare || []).filter(x => x.window); if (!rows.length) return;
  const f = x => fin(x) ? sg(x * 100, 1) + '%' : '—', pp = x => fin(x) ? sg(x, 1) : '—';
  const c = dcard('cy-s5-compare', 'Hiệu suất rổ theo kỳ: trước và sau điều chỉnh thanh khoản', `Lợi suất price return và chênh so VN-Index (đ.p.) theo cách đặt trọng số · tới ${dmy(RS.asof)}`, `${SRC.px}; tự tính`,
    'Cột "Lọc thanh khoản" chỉ có nghĩa khi đủ ≥ 3 mã đạt chuẩn; khi rổ chủ yếu là tiền mặt, kết quả ghi "không đại diện".', 'chênh dương là rổ hơn VN-Index; so hai cột tỷ trọng đều và trọng số thanh khoản để thấy phần vượt trội có dồn ở mã kém thanh khoản hay không.');
  grid.append(c);
  c.querySelector('.cy-host').innerHTML = `<div class="tbl-wrap cy-scroll"><table class="cy-tbl"><thead><tr><th>Kỳ</th><th>VN-Index</th><th>Tỷ trọng đều</th><th>Chênh (đ.p.)</th><th>Trọng số thanh khoản</th><th>Chênh (đ.p.)</th><th>Lọc thanh khoản</th></tr></thead><tbody>${rows.map(x =>
    `<tr><th scope="row">${esc(winName(x.window))}</th><td>${f(x.vnindex)}</td><td>${f(x.ew_price)}</td><td class="${x.ew_price_excess_pp > 0 ? 'cy-pos' : x.ew_price_excess_pp < 0 ? 'cy-neg' : ''}">${pp(x.ew_price_excess_pp)}</td><td>${f(x.liqw_price)}</td><td class="${x.liqw_price_excess_pp > 0 ? 'cy-pos' : x.liqw_price_excess_pp < 0 ? 'cy-neg' : ''}">${pp(x.liqw_price_excess_pp)}</td><td>${x.liq_not_representative ? '<span class="cy-na">không đại diện</span>' : `${f(x.liq_price)}<small>${pp(x.liq_price_excess_pp)} đ.p.</small>`}</td></tr>`).join('')}</tbody></table></div>`;
}
const H_LAB = {1: '1 tháng', 3: '3 tháng', 6: '6 tháng', 12: '12 tháng'};
function backtestBlock(host) {
  const B = BTV(st.view);
  if (MOMENTUM || !B || !hasBt(st.view)) {
    host.append(el('div', 'card cy-card cy-wide cy-gapcard', `<div class="chart-title">Backtest theo pha chu kỳ: ${MOMENTUM ? 'không áp dụng' : 'Chưa đủ bằng chứng'}</div><p class="cy-note">${MOMENTUM ? 'Ngành tăng trưởng cấu trúc (chế độ động lượng): không ép vào 4 pha nên không backtest theo pha. ' + esc(P.meta?.mode_reason || '') : B?.no_phase ? 'Phân ngành này không có pha để backtest. ' + esc(V().no_phase_reason || '') : 'Chưa có kết quả backtest theo pha cho phân ngành này (thiếu giá, thiếu số quan sát hoặc chưa chạy nghiên cứu). Không hiển thị win rate khi chưa kiểm định được.'}</p>`));
    return;
  }
  const dims = Object.keys(B.dims); if (!B.dims[bt.dim]) bt.dim = dims.includes('phase') ? 'phase' : dims[0];
  const hs = (RS.phase_backtest.horizons_m || [1, 3, 6, 12]).map(String); if (!hs.includes(bt.h)) bt.h = hs.includes('6') ? '6' : hs[0];
  const X = B.dims[bt.dim], order = ['expansion', 'recovery', 'slowdown', 'contraction', 'up', 'down'];
  const sts = Object.entries(X.states || {}).sort((a, b) => (order.indexOf(a[0]) + 1 || 9) - (order.indexOf(b[0]) + 1 || 9));
  const stName = s => PH_LAB[s] || ({up: 'Cải thiện', down: 'Suy yếu'})[s] || s;
  const card = dcard('cy-s5-bt', 'Mua rổ khi ngành ở pha nào thì thắng VN-Index?', '', `${SRC.px}; backtest tự tính theo ngày đã biết`,
    esc((RS.phase_backtest.notes || []).slice(0, 2).join(' ')), 'mỗi hàng là một trạng thái đã công bố; số chỉ hiện khi đủ quan sát và số chu kỳ độc lập, kết luận đã hiệu chỉnh kiểm định bội. Lợi suất tính từ phiên đầu tiên sau ngày công bố, không dùng thông tin tương lai.');
  card.classList.add('cy-wide'); host.append(card);
  const ctl = el('div', 'cy-ctl', `${dims.length > 1 ? seg('dim', dims.map(d => [d, d === 'phase' ? 'Theo pha' : 'Theo chế độ đã xác nhận']), bt.dim) : ''}${seg('h', hs.map(h => [h, H_LAB[h] || h + ' tháng']), bt.h)}${seg('basket', ['ew', 'liq'].map(k => [k, k === 'ew' ? 'Trước điều chỉnh thanh khoản' : 'Sau điều chỉnh thanh khoản']), bt.basket)}`);
  card.querySelector('.cy-host').before(ctl);
  const subEl = [...card.querySelectorAll('.chart-sub')].find(x => !x.classList.contains('cy-howto'));
  const draw = () => {
    const X2 = B.dims[bt.dim], sts2 = Object.entries(X2.states || {}).sort((a, b) => (order.indexOf(a[0]) + 1 || 9) - (order.indexOf(b[0]) + 1 || 9));
    const cell = (s, h, b) => X2.states[s]?.by_horizon?.[h]?.[b] || null, cur = X2.current;
    const rows = sts2.map(([s, info]) => { const c = cell(s, bt.h, bt.basket), by = info.by_horizon?.[bt.h] || {}, ok = c && c.verdict !== 'insufficient' && fin(c.mean_excess), inv = by.investable;
      return `<tr class="${cur?.state === s ? 'cy-bt-cur' : ''}"><th scope="row"><span class="cy-phc cy-phc-${PH4.includes(s) ? s : 'none'}">${esc(stName(s))}</span>${cur?.state === s ? '<small>trạng thái hiện tại</small>' : ''}<small>${info.n_months} tháng · ${info.n_episodes_total} chu kỳ</small></th>
        <td>${c ? `${c.n_obs}<small>${c.n_nonoverlap} cửa sổ độc lập</small>` : '—'}</td>
        ${ok ? `<td>${pct(c.mean_ret)}<small>trung vị ${pct(c.median_ret)}</small></td><td class="${c.mean_excess >= 0 ? 'cy-pos' : 'cy-neg'}"><b>${sg(c.mean_excess * 100, 1)} đ.p.</b><small>${Array.isArray(c.ci_excess) ? `CI ${sg(c.ci_excess[0] * 100, 1)} đến ${sg(c.ci_excess[1] * 100, 1)}` : ''}</small></td>
          <td>${fin(c.win_abs) ? nf(c.win_abs * 100, 0) + '%' : '—'}<small>tương đối ${fin(c.win_rel) ? nf(c.win_rel * 100, 0) + '%' : '—'}</small></td><td>${fin(c.mdd_mean) ? pct(c.mdd_mean) : '—'}<small>xấu nhất ${fin(c.mdd_worst) ? pct(c.mdd_worst) : '—'}</small></td>`
        : `<td colspan="4" class="cy-na"><b>Chưa đủ bằng chứng</b>${c?.reason ? `<small>${esc(String(c.reason).replace(/^Chưa đủ bằng chứng:\s*/, ''))}</small>` : ''}</td>`}
        <td>${verdictChip(c?.verdict)}${inv === false ? '<small class="cy-neg">Không khả thi đầu tư: lợi thế dồn ở mã kém thanh khoản hoặc bị chi phí xóa</small>' : inv === true ? '<small>Còn lợi thế trên rổ thanh khoản, sau chi phí</small>' : ''}</td></tr>`; }).join('');
    if (subEl) subEl.textContent = `${BASKET_LAB[bt.basket]} · ${B.n_tickers || (V().tickers || []).length} mã · lợi suất ${H_LAB[bt.h] || bt.h + ' tháng'} sau khi biết trạng thái, so VN-Index`;
    card.querySelector('.cy-host').innerHTML = `<div class="tbl-wrap cy-scroll"><table class="cy-tbl cy-bt"><thead><tr><th>Trạng thái</th><th>Số quan sát</th><th>Lợi suất TB</th><th>Vượt VN-Index (TB)</th><th>Win rate tuyệt đối</th><th>Sụt giảm tối đa TB</th><th>Kết luận</th></tr></thead><tbody>${rows}</tbody></table></div><div class="cy-bt-ch" data-h="btx"></div>`;
    kill(charts.bt);
    const pts = sts2.filter(([s]) => ['ew', 'liq'].some(b => { const c = cell(s, bt.h, b); return c && c.verdict !== 'insufficient' && fin(c.mean_excess); }));
    const tgt = card.querySelector('[data-h="btx"]');
    if (!pts.length) { tgt.innerHTML = '<p class="cy-empty"><b>Chưa đủ bằng chứng</b> ở khung này: không vẽ vượt trội và win rate khi chưa đủ quan sát hoặc chu kỳ độc lập.</p>'; return; }
    const val = (b, f, k) => pts.map(([s]) => { const c = cell(s, bt.h, b); return c && c.verdict !== 'insufficient' && fin(c[f]) ? +(c[f] * k).toFixed(2) : null; });
    const cats = pts.map(([s]) => stName(s));
    const wrap = el('div', 'cy-grid2'); tgt.append(wrap);
    const a = el('div', 'cy-ch', '<div class="cy-ch-t">Vượt VN-Index trung bình <small>(đ.p., trước và sau điều chỉnh thanh khoản)</small></div><div class="cy-host"></div>'), b2 = el('div', 'cy-ch', '<div class="cy-ch-t">Tỷ lệ thắng tương đối <small>(% quan sát hơn VN-Index)</small></div><div class="cy-host"></div>'); wrap.append(a, b2);
    mountLine({dataset: {blockId: 'cy-bt-x'}, querySelector: () => a.querySelector('.cy-host')}, cats, [{name: 'Trước điều chỉnh thanh khoản', color: COL.basket, values: val('ew', 'mean_excess', 100)}, {name: 'Sau điều chỉnh thanh khoản', color: '#861C52', values: val('liq', 'mean_excess', 100)}], {unit: 'đ.p.', digits: 1, native: 'bar', zero: true, time: false, bag: charts.bt, aria: 'Vượt VN-Index theo pha', h: 240});
    mountLine({dataset: {blockId: 'cy-bt-w'}, querySelector: () => b2.querySelector('.cy-host')}, cats, [{name: 'Trước điều chỉnh thanh khoản', color: COL.basket, values: val('ew', 'win_rel', 100)}, {name: 'Sau điều chỉnh thanh khoản', color: '#861C52', values: val('liq', 'win_rel', 100)}], {unit: '%', digits: 0, native: 'bar', zero: true, time: false, bag: charts.bt, aria: 'Tỷ lệ thắng tương đối theo pha', h: 240});
  };
  ctl.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; const k = b.closest('[data-k]').dataset.k; bt[k] = b.dataset.v; b.closest('.cy-seg').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); });
  draw();
  const cur = X.current;
  if (cur) card.querySelector('.cy-host').before(el('p', 'cy-insight', `Trạng thái hiện tại (${esc(V().label)}): <b>${esc(stName(cur.state))}</b>, công bố ${dmy(cur.known)}${cur.since_known ? `, giữ từ ${dmy(cur.since_known)}` : ''}. Số mẫu nhỏ: một lần đảo chiều chỉ là một chu kỳ độc lập, nên các ô ít chu kỳ được ghi "Chưa đủ bằng chứng".`));
}
// So phân ngành với nhóm ngành chung (chỉ khi có nhiều hơn một view): chỉ số giá rổ từng phân ngành cùng gốc 100 và sức mạnh tương đối so toàn ngành.
function groupCard(grid) {
  const vks = ORDER.filter(vk => (P.views[vk].basket || []).length > 1); if (vks.length < 2) return;
  const ref = vks[0], end = D(), M = windowMonths(), start = M[0] + '-01';
  const rows = vks.map(vk => P.views[vk].basket.filter(x => x[0] <= end && x[0] >= start)), common = rows[0].map(x => x[0]).filter(d => rows.every(r => r.some(x => x[0] === d)));
  if (common.length < 2) return;
  const maps = vks.map((vk, i) => new Map(rows[i])), d0 = common[0], labels = common;
  const idx = vk => { const m = maps[vks.indexOf(vk)], b = m.get(d0); return labels.map(d => { const v = m.get(d); return fin(v) && fin(b) && b > 0 ? +(v / b * 100).toFixed(2) : null; }); };
  const c = dcard('cy-s5-group', st.view === ref ? `Các phân ngành mạnh hay yếu hơn ${C.lc(vName(ref))}?` : `${vName(st.view)} mạnh hay yếu hơn ${C.lc(vName(ref))}?`, `Chỉ số giá rổ từng phân ngành (tỷ trọng đều) và sức mạnh tương đối so ${esc(C.lc(vName(ref)))}, gốc 100 tại ${dmy(d0)}`, `${SRC.px}; tự tính`, '', 'chart trên là chỉ số giá từng nhóm cùng gốc 100; chart dưới trên 100 là nhóm đang chọn mạnh hơn cả ngành kể từ ngày gốc.');
  c.classList.add('cy-wide'); grid.append(c);
  const host = c.querySelector('.cy-host'); host.innerHTML = '<div class="cy-ch"><div class="cy-ch-t">Chỉ số giá các phân ngành <small>(gốc 100)</small></div><div class="cy-host" data-h="g1"></div></div><div class="cy-ch"><div class="cy-ch-t">Sức mạnh tương đối so toàn ngành <small>(100 = bằng ngành)</small></div><div class="cy-host" data-h="g2"></div></div>';
  const ln = (n, data, color, w) => ({type: 'line', label: n, data, borderColor: color, backgroundColor: color, borderWidth: w, pointRadius: 0, pointHoverRadius: 4, tension: 0, spanGaps: true});
  const t2 = d => d ? d.slice(5, 7) + '/' + d.slice(0, 4) : '';
  const o1 = baseOpts(labels, {unit: 'chỉ số', ref: 100, tick: t2, offset: false, digits: 0, cb: {title: it => dmy(labels[it[0]?.dataIndex]), label: x => `${x.dataset.label}: ${nf(x.raw, 1)}`}}); o1.plugins.legend = {display: true, labels: {boxWidth: 12, font: {size: 12, weight: '600'}, color: dark() ? '#C7CDD8' : '#475569'}};
  mk(host.querySelector('[data-h="g1"]'), {type: 'line', data: {labels, datasets: vks.map(vk => ln(vName(vk), idx(vk), vcol(vk), vk === st.view ? 3 : 1.6))}, options: o1, aria: 'Chỉ số giá các phân ngành'}, charts.px, null);
  const rs = st.view === ref ? vks.filter(v => v !== ref) : [st.view], base = idx(ref);
  const o2 = baseOpts(labels, {unit: 'chỉ số', ref: 100, tick: t2, offset: false, digits: 0, cb: {title: it => dmy(labels[it[0]?.dataIndex]), label: x => `${x.dataset.label}/${vName(ref)} = ${nf(x.raw, 1)}`}}); o2.plugins.legend = o1.plugins.legend;
  mk(host.querySelector('[data-h="g2"]'), {type: 'line', data: {labels, datasets: rs.map(vk => ln(vName(vk), idx(vk).map((x, i) => fin(x) && fin(base[i]) && base[i] > 0 ? +(x / base[i] * 100).toFixed(2) : null), vcol(vk), 2))}, options: o2, aria: 'Sức mạnh tương đối so toàn ngành'}, charts.px, null);
}
function s5(host) {
  killIn(host); kill(charts.px); kill(charts.bt); host.innerHTML = '';
  const v = V(), S0 = stockStatus(st.view, D());
  if (!(v.basket || []).length && !RV(st.view)) { host.innerHTML = none('Chưa có dữ liệu giá cổ phiếu cho ngành này (thiếu rổ cổ phiếu hoặc chưa tải giá). Không hiển thị hiệu suất hay win rate khi chưa có giá.'); return; }
  const r3 = S0.r3, v3 = C.relView(r3);
  host.insertAdjacentHTML('beforeend', `${v3 ? `<p class="cy-insight">3 tháng tới ${dmy(r3.end)} (price return, rổ ${(v.tickers || []).length} mã tỷ trọng đều): rổ ${esc(v3.ret)}, VN-Index ${esc(v3.bench)} → ${esc(C.lc(C.pxVerdict(r3).text))}.</p>` : ''}
    <div class="card cy-card cy-wide" data-block-id="cy-s5-status"><div class="chart-title">Trạng thái cổ phiếu ${esc(C.lc(v.label))}: 3 tháng tới ${r3 ? dmy(r3.end) : '—'}</div>
    <div class="chart-sub">Rổ ${(v.tickers || []).length} mã (${esc((v.tickers || []).join(', '))}) · ${r3 ? `${dmy(r3.start)}–${dmy(r3.end)}` : ''} · tô xanh chỉ khi giá tăng và vượt VN-Index</div>${S0.html}
    <div class="pw-src">Nguồn: ${esc(SRC.px)}; tự tính</div></div>`);
  if (!RS) host.append(el('p', 'cy-note', 'Chưa nạp dữ liệu nghiên cứu cổ phiếu (data/cycle/' + esc(KEY) + '-research.js): chưa có so sánh trước/sau điều chỉnh thanh khoản và backtest theo pha.'));
  const grid = el('div', 'cy-grid2'); host.append(grid);
  const safe = (n, f) => { try { f(); } catch (e) { console.error('[sector-cycle] s5 ' + n, e); } };
  safe('cum', () => cumCard(grid)); safe('compare', () => compareCard(grid)); safe('group', () => groupCard(host));
  safe('bt', () => backtestBlock(host));
  if (RS?.survivorship?.note) host.append(el('p', 'cy-foot', esc(RS.survivorship.note)));
  if (RS?.cost_note) host.append(el('p', 'cy-foot', esc(RS.cost_note)));
}

/* ---------- 06. Dữ liệu và phương pháp ---------- */
function s6(host) {
  const dq = P.data_quality || {}, ind = P.indicators || [];
  const li = a => (a || []).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('');
  const src = Object.values(P.meta?.sources || {}).map(t => `<li>${esc(t)}</li>`).join('');
  const dqRows = ind.map(i => { const q = dq.indicators?.[i.id] || {}; return `<tr><th scope="row">${esc(i.label)}</th><td>${esc(C.STATUS[q.status || i.status] || '')}</td><td>${esc(q.first || '—')}</td><td>${esc(q.last || '—')}</td><td>${fin(q.n) ? q.n : '—'}</td><td>${Array.isArray(q.gaps) ? q.gaps.length : fin(q.gaps) ? q.gaps : '—'}</td></tr>`; }).join('');
  host.innerHTML = `<div class="cy-m-grid">
    <div><h4>Cách đọc</h4><ul>${li([MOMENTUM ? `Chế độ động lượng: ${P.meta?.mode_reason || 'ngành tăng trưởng cấu trúc, không ép vào 4 pha'}.` : `Pha theo tăng trưởng 3 tháng so cùng kỳ và thay đổi so kỳ trước (ngưỡng ±${BG()}%): Mở rộng, Giảm tốc, Suy giảm, Phục hồi; chế độ chỉ đổi khi đủ ${P.config?.confirm || 2} kỳ liên tiếp.`, ...(P.meta?.conventions || [])])}</ul></div>
    <div><h4>Nguồn dữ liệu</h4><ul>${src}</ul></div>
    <div><h4>Giới hạn</h4><ul>${li([...(P.meta?.notes || []), ...(dq.notes || []), ...(RS?.notes || [])])}${RS?.assumptions?.phase_backtest ? `<li>${esc(RS.assumptions.phase_backtest)}</li>` : ''}</ul></div></div>
    ${dqRows ? `<div class="tbl-wrap cy-scroll"><table class="cy-tbl cy-mini"><thead><tr><th>Chỉ báo</th><th>Trạng thái</th><th>Kỳ đầu</th><th>Kỳ cuối</th><th>Số kỳ</th><th>Lỗ hổng</th></tr></thead><tbody>${dqRows}</tbody></table></div>` : ''}
    <p class="cy-foot">Dữ liệu dựng ${esc((P.built_at || '').slice(0, 10))}. <button type="button" class="cy-btn cy-csv">Tải CSV phân ngành đang chọn</button></p>`;
  host.querySelector('.cy-csv')?.addEventListener('click', downloadCsv);
}
function downloadCsv() {
  const text = C.csv(P, st.view), blob = new Blob(['﻿' + text], {type: 'text/csv;charset=utf-8'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `chu-ky-nganh-${KEY}-${st.view}-${(P.built_at || '').slice(0, 10)}.csv`;
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ---------- dựng ---------- */
function render() {
  if (!root) return;
  const q = k => root.querySelector(`[data-cy="${k}"]`);
  q('views').querySelectorAll('button').forEach(b => { const on = b.dataset.view === st.view; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('active', on); });
  q('range').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.range === st.range)));
  q('date').value = D(); q('now').disabled = !st.asof;
  const note = q('asofnote'); note.hidden = !st.asof;
  if (st.asof) note.innerHTML = `<b>Đang xem tại thời điểm ${dmy(st.asof)}.</b> Mục 01–04 chỉ dùng số đã công bố tới ngày này (mục 01 tách riêng kết quả nhìn lại sau này); backtest ở mục 05 là kết quả toàn mẫu, không đổi theo ngày chọn.`;
  kill(charts.pm); kill(charts.ind); kill(charts.q);
  let S = null;
  try { S = s1(q('s1')); } catch (e) { console.error('[sector-cycle] s1', e); }
  if (S) q('asof').textContent = `${st.asof ? 'Dữ liệu đã biết tại ' + dmy(st.asof) : 'Dữ liệu mới nhất'}: vận hành ${mLabel(S.dates.op)}${S.dates.fin ? ' · BCTC ' + qLabel(S.dates.fin) : ''}${S.dates.price ? ' · giá ' + dmy(S.dates.price) : ''}`;
  try { s3(q('s3')); } catch (e) { console.error('[sector-cycle] s3', e); }
  try { s4(q('s4')); } catch (e) { console.error('[sector-cycle] s4', e); }
  try { s2(q('s2')); } catch (e) { console.error('[sector-cycle] s2', e); }
  try { s5(q('s5')); } catch (e) { console.error('[sector-cycle] s5', e); }
  try { s6(q('s6')); } catch (e) { console.error('[sector-cycle] s6', e); }
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
}
function build() {
  const pane = document.getElementById('pane-' + TAB); if (!pane || built) return;
  built = true; pane.append(skeleton()); readUrl(); render();
}
function onShow() {
  const pane = document.getElementById('pane-' + TAB); if (!pane || pane.hidden) return;
  const key = location.search;
  if (!built) { build(); lastKey = key; return; }
  if (key !== lastKey) { lastKey = key; readUrl(); render(); }
}

/* ---------- tự gắn tab vào trang ngành (mọi dạng layout) ---------- */
// Trang có thể (1) dựng thanh tab bằng research-layout.js (routes đóng kín, không biết tab này), (2) tab dựng sẵn trong HTML + router riêng,
// (3) steel-frame / seafood-frame... Cách làm không phụ thuộc layout: thêm nút `.majortabbtn` + `.majorpane`, tự bật/tắt bằng hidden/.active/aria-selected
// trên mọi nút và pane, và đọc hash/popstate. Trang đã có sẵn nút/pane mang id này (Điện) thì dùng lại, không thêm.
const GROUP = () => document.querySelector('.majortabbtn')?.parentElement || null;
const allPanes = () => [...document.querySelectorAll('.majorpane')];
const allBtns = () => [...document.querySelectorAll('.majortabbtn')];
function setActive(on) {
  const pane = document.getElementById('pane-' + TAB), btn = document.querySelector(`.majortabbtn[data-tab="${TAB}"]`);
  if (!pane) return;
  if (on) {
    allPanes().forEach(p => { const a = p === pane; p.hidden = !a; p.classList.toggle('active', a); });
    allBtns().forEach(b => { const a = b === btn; b.classList.toggle('active', a); b.setAttribute('aria-selected', String(a)); b.tabIndex = a ? 0 : -1; });
    onShow(); setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
  } else if (!pane.hidden || pane.classList.contains('active')) {
    pane.hidden = true; pane.classList.remove('active');
    if (btn) { btn.classList.remove('active'); btn.setAttribute('aria-selected', 'false'); btn.tabIndex = -1; }
  }
}
function openTab(push) {
  const u = new URL(location.href), cy0 = u.searchParams.get('cy'), dv = window.SECTOR_CYCLE_VIEW; u.searchParams.set('cy', !built && VIEWS.some(x => x[0] === cy0) ? cy0 : (st.view || (VIEWS.some(x => x[0] === dv) ? dv : ORDER[0]))); u.searchParams.delete('sub');
  const url = u.pathname + u.search + '#' + TAB;
  if (url !== location.pathname + location.search + location.hash) history[push ? 'pushState' : 'replaceState']({sc: TAB, cy: st.view, url}, '', url);
  setActive(true);
}
function mountTab() {
  const bar = GROUP(); if (!bar) return false;
  let pane = document.getElementById('pane-' + TAB);
  if (!pane) { const last = allPanes().pop(); if (!last) return false; pane = el('div', 'majorpane'); pane.dataset.tab = TAB; pane.id = 'pane-' + TAB; pane.hidden = true; last.after(pane); }
  pane.setAttribute('role', 'tabpanel');
  let btn = bar.querySelector(`.majortabbtn[data-tab="${TAB}"]`);
  if (!btn) {
    const ref = bar.querySelector('.majortabbtn[data-tab="mt14"]') || [...bar.querySelectorAll('.majortabbtn')].pop();
    btn = el('button', 'majortabbtn'); btn.type = 'button'; btn.dataset.tab = TAB; btn.id = 'research-tab-' + TAB; btn.setAttribute('role', 'tab'); btn.setAttribute('aria-selected', 'false'); btn.tabIndex = -1; btn.setAttribute('aria-controls', pane.id);
    btn.textContent = 'Chu kỳ ngành'; ref.after(btn);
    pane.setAttribute('aria-labelledby', btn.id);
    btn.addEventListener('click', () => { openTab(true); window.scrollTo({top: 0, behavior: 'instant'}); });
    btn.addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return; const bs = allBtns(), i = bs.indexOf(btn), j = e.key === 'Home' ? 0 : e.key === 'End' ? bs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length; if (bs[j] === btn) return; e.preventDefault(); bs[j].click(); bs[j].focus(); });
  }
  // Số thứ tự: nếu mọi nút có dạng "n. tên" thì đánh lại theo vị trí (nút này chèn giữa dãy).
  const bs = allBtns(), numbered = bs.filter(b => b !== btn).every(b => /^\s*\d+\.\s/.test(b.textContent));
  if (numbered) bs.forEach((b, i) => { b.textContent = `${i + 1}. ${b === btn ? 'Chu kỳ ngành' : b.textContent.replace(/^\s*\d+\.\s*/, '')}`; });
  if (!mountTab.done) {
    mountTab.done = true;
    // Chọn tab khác (trang tự xử lý) thì tắt tab này; kể cả khi router của trang không biết tab này.
    bar.addEventListener('click', e => { userNav = true; const b = e.target.closest('.majortabbtn'); if (b && b !== btn) setActive(false); }, true);
    const sync = e => { const own = e?.type === 'popstate' && e.state?.sc === TAB && e.state.url;  // router riêng của trang có thể đã ghi đè #<tab> lạ về #mt1: khôi phục từ state của mục lịch sử
      if (location.hash === '#' + TAB || own) setTimeout(() => { if (own && location.hash !== '#' + TAB) history.replaceState(e.state, '', own); setActive(true); if (built) { const k = location.search; if (k !== lastKey) { lastKey = k; readUrl(); render(); } } }, 0); else setActive(false); };
    addEventListener('hashchange', sync); addEventListener('popstate', sync);
    const prev = window.showMajorTab;
    window.showMajorTab = k => { if (k === TAB) { openTab(true); return k; } setActive(false); return prev ? prev(k) : k; };
    // Trang dựng lại thanh tab sau khi ta gắn (research-layout.js làm replaceChildren): gắn lại nút.
    let busy = false;
    new MutationObserver(() => { if (busy) return; if (!bar.contains(btn) || !document.getElementById('pane-' + TAB)) { busy = true; try { mountTab(); } finally { busy = false; } } }).observe(bar, {childList: true});
    // Đổi giao diện sáng/tối: vẽ lại (màu pha, chart lấy màu theo theme lúc vẽ).
    new MutationObserver(() => { const p = document.getElementById('pane-' + TAB); if (built && p && !p.hidden) render(); }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  }
  const again = () => { if (!userNav && (WANT || location.hash === '#' + TAB) && !pane.classList.contains('active')) openTab(false); };
  setTimeout(again, 0); addEventListener('load', () => setTimeout(again, 400), {once: true});
  // Tải lạnh trực tiếp vào #<tab>: sector-overview.js / khung ngành bấm thử các nút Tổng quan (~1,5-3 s) làm khung chuyển về mt1 dù hash vẫn là #<tab>.
  // Trong ~8 s đầu, nếu pane khác bật lên mà người dùng chưa thao tác thì mở lại tab này (không đụng thao tác thật: userNav, hoặc hash đã đổi).
  if (WANT && !mountTab.guard) {
    mountTab.guard = true; const t0 = performance.now(); let q = false;
    const mo = new MutationObserver(() => {
      if (userNav || performance.now() - t0 > 8000) { mo.disconnect(); return; }
      if (q || location.hash !== '#' + TAB) return;
      const p = document.getElementById('pane-' + TAB); if (!p || p.classList.contains('active')) return;
      q = true; setTimeout(() => { q = false; if (!userNav && location.hash === '#' + TAB && !p.classList.contains('active')) setActive(true); }, 60);
    });
    allPanes().forEach(x => mo.observe(x, {attributes: true, attributeFilter: ['class', 'hidden']}));
    setTimeout(() => mo.disconnect(), 8000);
  }
  return true;
}
// Trang tự dựng thanh tab: thử lại tới khi có (research-layout.js có thể chạy sau); dừng sau ~6 giây.
let tries = 0;
const boot = () => { try { if (mountTab()) return; } catch (e) { console.error('[sector-cycle] mount', e); } if (++tries < 40) setTimeout(boot, 150); };
window.SectorCycle = {key: KEY, tab: TAB, state: st, render: () => render(), setView: v => { if (hasContent(v)) { st.view = v; st.q = null; writeUrl(false); render(); } }, setAsof: d => setAsof(d), open: () => openTab(true), csv: () => C.csv(P, st.view)};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
window.addEventListener('load', () => { if (!document.querySelector(`.majortabbtn[data-tab="${TAB}"]`) && GROUP()) { try { mountTab(); } catch (e) { console.error('[sector-cycle] mount', e); } } });
})();
