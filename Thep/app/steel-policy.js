/* Thép · Bức tranh ngành › 05 Chính sách (02/12/2026). Dữ liệu: data/steel-policy.js (window.STEEL_POLICY) ← data/steel/policy.json.
   Flow như Điện: 3 nhóm theo chỗ chính sách đánh vào chuỗi giá trị → mỗi module = câu hỏi + 1 dòng nhận định có số + 1 chart (phần chính)
   + chip hướng tác động / kênh tài chính / mã; chữ giải thích và căn cứ gập trong "Giải thích & căn cứ". Nhóm/module lưu ở ?policy=&m=. */
(() => {
'use strict';
const P = window.STEEL_POLICY, root = document.getElementById('steel-policy');
if (document.body.dataset.sector !== 'steel' || !P || !root) return;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const COL = {navy: '#1D2678', teal: '#59C5C8', light: '#A9B2E6', grey: '#8A93A6', purple: '#861C52'};
const DIRTXT = {up: ['▲', 'Có lợi'], down: ['▼', 'Bất lợi'], flat: ['←', 'Trung lập']};
const KTXT = {direct: 'Trực tiếp', indirect: 'Gián tiếp', potential: 'Tiềm năng'};
const mods = Object.fromEntries(P.modules.map(m => [m.id, m]));
const dmy = s => /^\d{4}-\d{2}$/.test(s) ? s.slice(5) + '/' + s.slice(0, 4) : s;
const srcLine = c => `<div class="sp-src pw-src">Nguồn: ${(c.sources || []).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join(' · ')}</div>`;
const charts = [];

/* ---------- chart: dải theo doanh nghiệp / so sánh ---------- */
function ranges(c) {
  const d = c.digits ?? 1, top = Math.max(...c.rows.map(r => r.high)) * 1.08, stp = [1, 2, 5, 10, 20, 25, 50].find(s => top / s <= 5) || 50, max = Math.ceil(top / stp) * stp, pct = v => (v / max * 100).toFixed(2) + '%';
  const rows = c.rows.map(r => {
    const single = r.low === r.high, w = Math.max(r.high - r.low, 0) / max * 100;
    const fm = v => v === 0 ? '0' : nf(v, d), val = single ? fm(r.high) : fm(r.low) + '–' + fm(r.high);
    return `<div class="sp-rr${r.hl ? ' hl' : ''}" title="${esc(r.note || '')}"><div class="sp-rl">${esc(r.label)}</div>
      <div class="sp-rt"><span class="sp-rb" style="left:${pct(r.low)};width:${single ? '0' : w.toFixed(2) + '%'};background:${COL[r.color] || COL.navy}"></span>
      ${single ? `<span class="sp-rd" style="left:${pct(r.high)};background:${COL[r.color] || COL.navy}"></span>` : ''}${r.def != null && !single ? `<span class="sp-rd def" style="left:${pct(r.def)}"></span>` : ''}</div>
      <div class="sp-rv">${val}<small>${esc(c.unit)}</small></div></div>`;
  }).join('');
  const ticks = Array.from({length: max / stp + 1}, (_, i) => `<span style="left:${i * stp / max * 100}%">${i * stp}</span>`).join('');
  return `<div class="sp-ranges">${rows}<div class="sp-rr sp-axis"><div></div><div class="sp-ax">${ticks}</div><div></div></div></div>`;
}
/* ---------- chart: cột chồng (nhiều phần) ---------- */
function stack(c) {
  const d = c.digits ?? 1, tot = r => r.values.reduce((a, b) => a + b, 0), max = Math.max(...c.rows.map(tot)) * 1.08;
  const rows = c.rows.map(r => `<div class="sp-rr" title="${esc(r.note || '')}"><div class="sp-rl">${esc(r.label)}</div>
    <div class="sp-rt sp-st">${r.values.map((v, i) => v > 0 ? `<span class="sp-sg" style="width:${(v / max * 100).toFixed(2)}%;background:${COL[c.parts[i][1]]}" title="${esc(c.parts[i][0])}: ${nf(v, d)}${esc(c.unit)}">${v / max > .075 ? nf(v, v % 1 ? 1 : 0) : ''}</span>` : '').join('')}</div>
    <div class="sp-rv">${nf(tot(r), d)}<small>${esc(c.unit)}</small></div></div>`).join('');
  const lg = c.parts.map(p => `<span><i style="background:${COL[p[1]]}"></i>${esc(p[0])}</span>`).join('');
  return `<div class="sp-ranges">${rows}</div><div class="sp-lg">${lg}</div>`;
}
/* ---------- chart: Gantt theo tháng ---------- */
function gantt(c) {
  const mi = s => { const [y, m] = s.split('-').map(Number); return y * 12 + m - 1; };
  const a = mi(c.from), b = mi(c.to), span = b - a, pos = m => Math.min(100, Math.max(0, (m - a) / span * 100));
  const today = mi(P.as_of.slice(0, 7)) + (Number(P.as_of.slice(8)) - 1) / 30;
  const years = []; for (let y = Math.ceil(a / 12); y * 12 < b; y++) years.push(y);
  const ax = years.map(y => `<span style="left:${pos(y * 12)}%">${y}</span>`).join('');
  const grid = years.map(y => `<i class="sp-gl" style="left:${pos(y * 12)}%"></i>`).join('');
  const rows = c.rows.map(r => {
    const s = r.start === 'before' ? a : mi(r.start), e = r.end ? mi(r.end) + 1 : r.est_end ? mi(r.est_end) : b;
    const open = !r.end && !r.est_end ? ' open' : '';
    const geo = `left:${pos(s)}%;width:${Math.max(pos(e) - pos(s), .8)}%`;
    const bar = r.est_end ? `<span class="sp-gb est ${r.kind}" style="${geo}"></span>` : `<span class="sp-gb ${r.kind}${r.start === 'before' ? ' cut' : ''}${open}" style="${geo}"></span>`;
    const ev = (r.events || []).map(x => `<span class="sp-ev" style="left:${pos(mi(x.at) + .5)}%" title="${esc(x.label)}"></span>`).join('');
    return `<div class="sp-gr" title="${esc(r.note || '')}"><div class="sp-rl"><b>${esc(r.label)}</b><small>${esc(r.sub || '')}</small></div><div class="sp-gt">${grid}${bar}${ev}<i class="sp-today" style="left:${pos(today)}%"></i></div></div>`;
  }).join('');
  return `<div class="sp-gantt"><div class="sp-gr sp-gh"><div></div><div class="sp-gt sp-gax">${ax}</div></div>${rows}</div>`;
}
/* ---------- chart: Chart.js (cột, đường) ---------- */
const FONT = {family: 'Inter, system-ui, sans-serif', size: 12};
const markers = {id: 'spMarkers', afterDatasetsDraw(ch, _a, o) {
  const m = o.items || []; if (!m.length) return; const {ctx, chartArea: A, scales: {x}} = ch; ctx.save();
  m.forEach((it, i) => { const px = x.getPixelForValue(it.idx); ctx.setLineDash([4, 3]); ctx.strokeStyle = '#861C52'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(px, A.top + 14); ctx.lineTo(px, A.bottom); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#861C52'; ctx.beginPath(); ctx.arc(px, A.top + 8, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 11px Inter,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i + 1, px, A.top + 8.5); });
  ctx.restore(); }};
function chartData(m) {
  const c = m.chart;
  if (m.id === '1.2') {
    const S = window.STEEL_HRC_SALES, q = (S?.quarterly || []).filter(r => r.period >= c.from_hrc_sales);
    const cats = q.map(r => r.period.slice(5) + '/' + r.period.slice(2, 4));
    return {cats, series: [{name: 'Sản lượng bán HRC', color: 'navy', values: q.map(r => r.value / 1e6), approx: q.map(r => r.status === 'approximate')}],
      marks: (c.markers || []).map(k => ({idx: q.findIndex(r => r.period === k.at), label: k.label})).filter(k => k.idx >= 0)};
  }
  return {cats: c.cats, series: c.series, marks: []};
}
function drawChart(m, canvas) {
  if (!window.Chart) return; const c = m.chart, D = chartData(m), line = c.type === 'lines', d = c.digits ?? 1;
  const dark = document.documentElement.dataset.theme === 'dark', ink = dark ? '#C9CEDC' : '#596272', grid = dark ? '#2A2A2A' : '#E7EAF2';
  const ds = D.series.map(s => { const col = COL[s.color] || COL.navy; return line
    ? {label: s.name, data: s.values, borderColor: col, backgroundColor: col, borderWidth: s.color === 'navy' ? 3 : 2, pointRadius: 0, pointHoverRadius: 4, tension: .25, spanGaps: false}
    : {label: s.name, data: s.values, backgroundColor: s.approx ? s.approx.map(a => a ? '#A9B2E6' : col) : col, borderRadius: 4, maxBarThickness: 44}; });
  const ch = new Chart(canvas, {type: line ? 'line' : 'bar', data: {labels: D.cats, datasets: ds}, plugins: [markers], options: {
    responsive: true, maintainAspectRatio: false, animation: {duration: 350}, interaction: {mode: line ? 'index' : 'nearest', intersect: false},
    plugins: {legend: {display: D.series.length > 1, labels: {color: ink, font: FONT, boxWidth: 12, usePointStyle: true}}, spMarkers: {items: D.marks},
      tooltip: {callbacks: {label: i => `${i.dataset.label}: ${nf(i.parsed.y, d)} ${c.unit}`}}},
    scales: {x: {grid: {display: false}, ticks: {color: ink, font: FONT, maxRotation: 0, autoSkip: true, maxTicksLimit: 12}}, y: {beginAtZero: true, grid: {color: grid}, border: {display: false}, ticks: {color: ink, font: FONT, callback: v => nf(v, v % 1 ? 1 : 0)}, title: {display: true, text: c.unit, color: ink, font: FONT}}}}});
  charts.push(ch);
}
function chartHtml(m) {
  const t = m.chart.type;
  if (t === 'ranges') return ranges(m.chart);
  if (t === 'stack') return stack(m.chart);
  if (t === 'gantt') return gantt(m.chart);
  const D = chartData(m), mk = D.marks.length ? `<ol class="sp-mk">${D.marks.map(k => `<li>${esc(k.label)}</li>`).join('')}</ol>` : '';
  return `<div class="sp-cv"><canvas></canvas></div>${mk}`;
}
function legendFor(m) {
  const c = m.chart;
  if (c.type === 'ranges' && c.legend) return `<div class="sp-lg">${c.legend.map(([k, t]) => `<span><i style="background:${COL[k]}"></i>${esc(t)}</span>`).join('')}<span><i class="def"></i>Mức áp cho doanh nghiệp không có tên</span></div>`;
  if (c.type === 'gantt') return `<div class="sp-lg"><span><i style="background:${COL.navy}"></i>Biện pháp đang áp</span><span><i style="background:${COL.teal}"></i>Điều tra, rà soát</span><span><i style="background:${COL.grey}"></i>Đã chấm dứt</span><span><i class="ev"></i>Mốc (rê chuột để xem)</span><span><i class="td"></i>Hôm nay</span></div>`;
  return '';
}
/* ---------- module ---------- */
function moduleEl(m) {
  const n = el('article', 'sp-mod'); n.id = 'sp-m-' + m.id.replace('.', '-'); n.dataset.blockId = m.block; n.dataset.mod = m.id;
  const c = m.chart, chips = m.impacts.map(i => `<span class="sp-ch d-${i.dir}" title="${esc(i.text)}"><b>${DIRTXT[i.dir][0]}</b> ${esc(i.seg)} · ${esc(i.label)}</span>`).join('');
  const fin = m.channels.map(x => `<span class="sp-ch fin">${esc(x)}</span>`).join('');
  const tk = m.tickers.map(t => `<span class="sp-tk k-${t.k}" title="${esc(KTXT[t.k])}: ${esc(t.n)}">${esc(t.t)}</span>`).join('');
  const badges = (m.badges || []).map(b => `<span class="sp-bd" title="${esc(b.tip || '')}">${esc(b.t)}</span>`).join('');
  const basis = m.basis.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
  const docs = (m.docs || []).map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)}</a>`).join(' · ');
  const evl = c.type === 'gantt' ? `<p class="sp-evl">${c.rows.flatMap(r => (r.events || []).map(e => `<span><b>${esc(dmy(e.at))}</b> ${esc(e.label)}</span>`)).join('')}</p>` : '';
  n.innerHTML = `<header><span class="sp-num">${m.id}</span><h3>${esc(m.title)}</h3>${badges}</header>
    <p class="sp-ins">${esc(m.insight)}</p>
    <div class="viz-block sp-viz"><div class="chart-title">${esc(c.title)}</div><div class="chart-sub">${esc(c.sub)}</div>${chartHtml(m)}${legendFor(m)}${srcLine(c)}</div>
    <div class="sp-chips">${chips}</div><div class="sp-chips"><span class="sp-lab">Kênh tác động</span>${fin}<span class="sp-lab">Mã niêm yết</span>${tk}</div>
    <details class="sp-fold"><summary>Giải thích &amp; căn cứ</summary><div class="sp-body"><p>${esc(m.quick)}</p><p class="sp-pit"><b>Lưu ý:</b> ${esc(m.pitfall)}</p><dl>${basis}</dl>${evl}${docs ? `<p class="sp-docs">Văn bản và bài gốc: ${docs}</p>` : ''}</div></details>`;
  return n;
}
/* ---------- khung: nhóm + cột trái + module ---------- */
const q = new URL(location.href).searchParams;
const st = {g: P.groups.find(g => g.id === q.get('policy'))?.id || P.groups[0].id, m: q.get('m')};
function sync() { const u = new URL(location.href); u.searchParams.set('policy', st.g); if (st.m) u.searchParams.set('m', st.m); else u.searchParams.delete('m'); history.replaceState(null, '', u.pathname + u.search + u.hash); }
function render() {
  charts.splice(0).forEach(c => c.destroy());
  const g = P.groups.find(x => x.id === st.g), id = g.modules.includes(st.m) ? st.m : g.modules[0]; st.m = id;
  root.replaceChildren();
  const tabs = el('div', 'sp-groups'); tabs.setAttribute('role', 'tablist');
  P.groups.forEach(x => { const b = el('button', 'sp-gbtn', `<span>${x.n}.</span> ${esc(x.label)}`); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(x.id === g.id));
    b.addEventListener('click', () => { st.g = x.id; st.m = null; render(); sync(); }); tabs.append(b); });
  const body = el('div', 'sp-layout'), side = el('nav', 'sp-side'); side.setAttribute('aria-label', 'Module của nhóm');
  g.modules.forEach(k => { const mm = mods[k], b = el('button', 'sp-sb' + (k === id ? ' on' : ''), `<span>${k}</span>${esc(mm.short)}`); b.type = 'button';
    b.addEventListener('click', () => { st.m = k; render(); sync(); }); side.append(b); });
  const main = el('div', 'sp-main'), m = mods[id]; main.append(moduleEl(m));
  body.append(side, main); root.append(tabs, body);
  const cv = main.querySelector('canvas'); if (cv) setTimeout(() => drawChart(m, cv), 60);
}
render();
window.addEventListener('resize', () => charts.forEach(c => c.resize()));
new MutationObserver(() => { const m = mods[st.m]; if (m && ['columns', 'lines'].includes(m.chart.type)) render(); }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
})();
