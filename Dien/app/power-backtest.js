/* Điện · Chu kỳ ngành · mục 06 "Kiểm chứng đầu tư qua các chu kỳ lịch sử (Historical Backtest)" (SPEC_POWER_BACKTEST.md).
   Khung mục, filter bar, nút Phương pháp, chart 01 NAV, 04A, 05 rolling excess, 07 drawdown, 08 thanh khoản & chi phí.
   Chart 02/03/04B do window.PowerBtEvtUI (power-backtest-evt-ui.js) vẽ vào thẻ .card được cấp; thiếu thì bỏ qua êm.
   Dữ liệu: window.POWER_BT_NAV, window.POWER_BT_EVT. Chart.js 4.4.1. Không animation. */
(() => {
'use strict';
const fin = v => typeof v === 'number' && Number.isFinite(v);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const pct = (v, d = 1) => fin(v) ? (v >= 0 ? '+' : '') + nf(v * 100, d) + '%' : '—';
const dmy = s => s ? String(s).slice(8, 10) + '/' + String(s).slice(5, 7) + '/' + String(s).slice(0, 4) : '—';
const isDark = () => document.documentElement.dataset.theme === 'dark';

const LIGHT = {early: '#159A9C', confirm: '#2938A8', bh: '#5B7083', bench: '#8A8F98', up: '#159A9C', down: '#861C52', ink: '#334155', mut: '#64748B', grid: '#EEF0F6', axis: '#94A3B8', tip: '#1D2678',
  phUp: 'rgba(21,154,156,.10)', phDn: 'rgba(134,28,82,.09)', pos: 'rgba(21,154,156,.18)', neg: 'rgba(134,28,82,.16)'};
const DARKC = {early: '#3FC1C3', confirm: '#7B8FF0', bh: '#94A3B8', bench: '#A3A3A3', up: '#3FC1C3', down: '#E08AB5', ink: '#E5E7EB', mut: '#A3A3A3', grid: '#2A2A2A', axis: '#6B7280', tip: '#1F1F1F',
  phUp: 'rgba(63,193,195,.12)', phDn: 'rgba(224,138,181,.11)', pos: 'rgba(63,193,195,.22)', neg: 'rgba(224,138,181,.20)'};
const col = () => isDark() ? DARKC : LIGHT;
const VCOL = {all: '#1D2678', hydro: '#2938A8', coal: '#3d4653', gas: '#c98a00', re: '#2a9fa3'};
const VCOL_D = {all: '#B9C4FF', hydro: '#7B8FF0', coal: '#A3AAB5', gas: '#E8B33A', re: '#3FC1C3'};
const vcol = k => (isDark() ? VCOL_D : VCOL)[k] || '#64748B';

/* trạng thái bộ lọc (giữ qua các lần render) */
const F = {sigType: 'all', method: 'A', range: 'max', hold: '6', bench: 'vnindex', liq: 'all', rollW: '12'};
const RANGES = [['3y', '3Y', 3], ['5y', '5Y', 5], ['10y', '10Y', 10], ['max', 'Max', 0]];
const ui = {host: null, ctx: null, charts: [], group: {date: null, charts: []}, popOpen: false};

const lastLE = (arr, d) => { let lo = 0, hi = arr.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m] <= d) { r = m; lo = m + 1; } else hi = m - 1; } return r; };
const phKind = p => { const s = String(p || '').toLowerCase(); if (/recover|expan|up|tang|phuc|cai thien|cải thiện|phục|mở rộng/.test(s)) return 'up'; if (/slow|contract|down|giam|suy|giảm/.test(s)) return 'dn'; return null; };

/* ---------- plugin: nền pha, marker, crosshair đồng bộ ---------- */
const btPlugin = {
  id: 'btLayer',
  beforeDatasetsDraw(ch) {
    const o = ch.$bt; if (!o?.phases) return;
    const {ctx, chartArea: a, scales: {x}} = ch, L = ch.data.labels, c = col(); ctx.save();
    o.phases.forEach(p => {
      const k = phKind(p.phase); if (!k) return;
      const i0 = Math.max(0, lastLE(L, p.start)), i1 = lastLE(L, p.end); if (i1 < 0 || i1 < i0) return;
      const l = Math.max(a.left, x.getPixelForValue(i0)), r = Math.min(a.right, x.getPixelForValue(i1));
      if (r > l) { ctx.fillStyle = k === 'up' ? c.phUp : c.phDn; ctx.fillRect(l, a.top, r - l, a.bottom - a.top); }
    });
    ctx.restore();
  },
  afterDatasetsDraw(ch) {
    const o = ch.$bt; if (!o?.marks) return;
    const {ctx, chartArea: a, scales: {x, y}} = ch, c = col(); ctx.save();
    const tri = (px, py, up, fill, s = 5) => { ctx.beginPath(); if (up) { ctx.moveTo(px, py - s); ctx.lineTo(px - s, py + s * .7); ctx.lineTo(px + s, py + s * .7); } else { ctx.moveTo(px, py + s); ctx.lineTo(px - s, py - s * .7); ctx.lineTo(px + s, py - s * .7); } ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = isDark() ? '#161616' : '#fff'; ctx.stroke(); };
    o.marks.forEach(m => {
      const px = x.getPixelForValue(m.i); if (px < a.left || px > a.right) return;
      if (m.kind === 'buy' || m.kind === 'sell') { if (!fin(m.y)) return; tri(px, y.getPixelForValue(m.y) + (m.kind === 'buy' ? 8 : -8), m.kind === 'buy', m.kind === 'buy' ? c.early : c.down); }
      else { const A = m.kind[0] === 'A', py = a.bottom - (A ? 7 : 19), up = m.kind.endsWith('up'); ctx.beginPath(); ctx.moveTo(px, py - 5); ctx.lineTo(px + 5, py); ctx.lineTo(px, py + 5); ctx.lineTo(px - 5, py); ctx.closePath(); if (A) { ctx.fillStyle = up ? c.early : c.down; ctx.fill(); } else { ctx.lineWidth = 1.6; ctx.strokeStyle = up ? c.confirm : c.down; ctx.stroke(); } }
    });
    ctx.restore();
  },
  afterEvent(ch, args) {
    const g = ch.$bt?.group; if (!g) return;
    const e = args.event;
    if (e.type === 'mouseout') { if (g.date != null) { g.date = null; g.charts.forEach(c => c !== ch && c.draw()); } return; }
    if (e.type !== 'mousemove' || e.x < ch.chartArea.left || e.x > ch.chartArea.right) return;
    const L = ch.data.labels, i = Math.max(0, Math.min(L.length - 1, Math.round(ch.scales.x.getValueForPixel(e.x)))), d = L[i];
    if (d === g.date) return; g.date = d; g.charts.forEach(c => c !== ch && c.draw());
  },
  afterDraw(ch) {
    const g = ch.$bt?.group; if (!g || g.date == null) return;
    const L = ch.data.labels, i = lastLE(L, g.date); if (i < 0 || g.date > L[L.length - 1]) return;
    const {ctx, chartArea: a, scales: {x}} = ch, px = x.getPixelForValue(i);
    ctx.save(); ctx.strokeStyle = isDark() ? 'rgba(229,231,235,.4)' : 'rgba(29,38,120,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke(); ctx.restore();
  }
};

/* ---------- helper chart dùng chung (cũng trao cho PowerBtEvtUI) ---------- */
function axis(o = {}) {
  const c = col();
  return {
    x: o.x || {grid: {display: false}, border: {color: c.grid}, ticks: {color: c.mut, font: {size: 11.5, weight: '600'}, maxRotation: 0, autoSkip: true, maxTicksLimit: o.maxTicks || 8, callback(v) { const s = this.getLabelForValue(v); return /^\d{4}-\d\d/.test(s) ? s.slice(5, 7) + '/' + s.slice(0, 4) : s; }}},
    y: {grid: {color: x => x.tick.value === (o.ref ?? 0) ? c.axis : c.grid, lineWidth: x => x.tick.value === (o.ref ?? 0) ? 1.2 : 1}, border: {display: false}, beginAtZero: !!o.zero, min: o.min, max: o.max,
      ticks: {color: c.mut, font: {size: 11.5, weight: '600'}, callback: v => nf(v, o.digits ?? 0) + (o.suffix || '')}, title: {display: !!o.unit, text: o.unit || '', color: c.mut, font: {size: 11, weight: '600'}}}
  };
}
function tooltip(extra = {}) {
  const c = col();
  return {backgroundColor: c.tip, borderColor: isDark() ? '#3A3A3A' : c.tip, borderWidth: 1, titleFont: {weight: '700'}, padding: 10, cornerRadius: 8, usePointStyle: true, boxPadding: 3, ...extra};
}
function mk(host, cfg, o = {}) {
  host.querySelectorAll('canvas').forEach(c => window.Chart?.getChart(c)?.destroy());
  host.innerHTML = `<div class="bt-canvas" style="height:${o.h || 280}px"><canvas role="img" aria-label="${esc(cfg.aria || '')}"></canvas></div>`;
  const cv = host.querySelector('canvas');
  cfg.options = {responsive: true, maintainAspectRatio: false, animation: false, ...cfg.options};
  cfg.plugins = [btPlugin, ...(cfg.plugins || [])];
  const ch = new Chart(cv, cfg);
  ch.$bt = {group: o.sync ? ui.group : null, phases: o.phases, marks: o.marks};
  if (o.sync) ui.group.charts.push(ch);
  ui.charts.push(ch);
  return ch;
}
const na = (host, why) => { host.innerHTML = `<div class="bt-na"><b>Data Unavailable</b>${why ? `<span>${esc(why)}</span>` : ''}</div>`; };
function legend(box, ch, items) { // items: [{label,color,dash,idx(s)}]
  box.innerHTML = items.map((it, k) => `<button type="button" class="bt-lg" data-k="${k}" aria-pressed="${it.hidden ? 'false' : 'true'}"><i style="background:${it.color};${it.dash ? 'background:repeating-linear-gradient(90deg,' + it.color + ' 0 4px,transparent 4px 7px);' : ''}"></i>${esc(it.label)}</button>`).join('');
  box.onclick = e => {
    const b = e.target.closest('.bt-lg'); if (!b) return; const it = items[+b.dataset.k], on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on)); (it.idx || []).forEach(i => ch.setDatasetVisibility(i, on)); ch.update('none');
  };
}
const card = (id, num, title, sub) => {
  const c = el('div', 'card bt-card'); c.dataset.blockId = 'bt-' + id; c.dataset.noRecap = '1';
  c.innerHTML = `<div class="bt-h"><span class="bt-n">${num}</span><div><div class="bt-t">${esc(title)}</div><div class="bt-s">${sub || ''}</div></div></div><div class="bt-ctl"></div><div class="bt-lgd"></div><div class="bt-host"></div>`;
  return c;
};

/* ---------- cắt dữ liệu theo As-of và khoảng ---------- */
function frame(NV, ctx) {
  const D = NV.dates, asof = ctx.asof();
  let end = D.length - 1; if (asof) end = lastLE(D, asof);
  if (end < 0) return null;
  const r = RANGES.find(x => x[0] === F.range);
  let start = 0; if (r[2]) { const t = new Date(D[end] + 'T00:00:00Z'); t.setUTCFullYear(t.getUTCFullYear() - r[2]); start = Math.max(0, lastLE(D, t.toISOString().slice(0, 10)) + 1); }
  return {start, end, labels: D.slice(start, end + 1)};
}
const cut = (arr, fr) => Array.isArray(arr) ? arr.slice(fr.start, fr.end + 1).map(v => fin(v) ? v : null) : null;
function rebase(a) { const k = a.findIndex(fin); if (k < 0) return a; const b = a[k]; return a.map(v => fin(v) ? v / b * 100 : null); }
function ddOf(a) { let pk = -Infinity; return a.map(v => { if (!fin(v)) return null; pk = Math.max(pk, v); return (v / pk - 1) * 100; }); }

/* ---------- 01 NAV ---------- */
function chart01(c, cx) {
  const {V, fr, evtV} = cx, S = V.strategies, host = c.querySelector('.bt-host'), cl = col();
  if (!S || !S.early?.nav) return na(host, V.unavailable?.strategies || V.unavailable?.nav || '');
  const benchKey = F.bench === 'sector_bh' && S.sector_bh?.nav ? 'sector_bh' : 'vnindex';
  const defs = [['early', S.early, cl.early, 2.4], ['confirm', S.confirm, cl.confirm, 2], ['buyhold', S.buyhold, cl.bh, 1.8]]
    .concat([[benchKey, benchKey === 'sector_bh' ? S.sector_bh : cx.N.bench?.vnindex, cl.bench, 1.6]]).filter(d => d[1]?.nav);
  const ds = defs.map(([k, s, color, w]) => ({label: `${s.label || k}${s.basis ? ' (' + s.basis + ')' : ''}`, k, data: rebase(cut(s.nav, fr)), gross: s.nav_gross ? rebase(cut(s.nav_gross, fr)) : null, pos: s.pos ? cut(s.pos, fr) : null,
    borderColor: color, backgroundColor: color, borderWidth: w, pointRadius: 0, pointHoverRadius: 3, tension: 0, spanGaps: false, borderDash: k === 'vnindex' || k === 'sector_bh' ? [5, 3] : []}));
  if (!ds.some(d => d.data.some(fin))) return na(host);
  const early = ds[0].data, evMap = new Map((evtV?.events || []).map(e => [e.id, e]));
  const t = F.sigType, keep = k => t === 'all' || (t === 'up' ? /up|buy/.test(k) : /down|sell/.test(k));
  const asof = cx.asof, marks = (V.markers || []).filter(m => keep(m.kind) && m.date >= fr.labels[0] && m.date <= fr.labels[fr.labels.length - 1] && (!asof || m.date <= asof))
    .map(m => { const i = lastLE(fr.labels, m.date); return {i, kind: m.kind, id: m.event_id, entry: m.entry, date: m.date, y: early[i]}; }).filter(m => m.i >= 0);
  const byIdx = new Map(); marks.forEach(m => { (byIdx.get(m.i) || byIdx.set(m.i, []).get(m.i)).push(m); });
  const KN = {A_up: 'Tín hiệu A tăng', A_down: 'Tín hiệu A giảm', B_up: 'Xác nhận B tăng', B_down: 'Xác nhận B giảm', buy: 'Mua', sell: 'Bán'};
  const ch = mk(host, {type: 'line', data: {labels: fr.labels, datasets: ds}, aria: 'NAV các chiến lược so với benchmark',
    options: {interaction: {mode: 'index', intersect: false, axis: 'x'}, scales: axis({digits: 0}), plugins: {legend: {display: false}, tooltip: tooltip({
      callbacks: {title: it => dmy(it[0]?.label), label: x => fin(x.raw) ? `${x.dataset.label}: ${nf(x.raw, 1)}` : null,
        afterBody: it => {
          const i = it[0]?.dataIndex, out = [];
          [0, 1].forEach(k => { const d = ds[k]; if (d && d.pos && fin(d.pos[i])) out.push(`${d.k === 'early' ? 'Sớm' : 'Xác nhận'}: ${d.pos[i] ? 'đang nắm cổ phiếu' : 'tiền mặt'}${d.gross && fin(d.gross[i]) ? ` (trước chi phí ${nf(d.gross[i], 1)})` : ''}`); });
          for (let j = i - 1; j <= i + 1; j++) (byIdx.get(j) || []).forEach(m => { const e = evMap.get(m.id); out.push(`${KN[m.kind] || m.kind} ${dmy(m.date)}${m.entry ? ' · vào lệnh ' + dmy(m.entry) : ''}${e ? ` · ${e.type === 'upturn' ? 'đi lên' : 'đi xuống'}, A ${dmy(e.A)}${e.B ? ', B ' + dmy(e.B) : ', chưa có B'}` : ''}`); });
          return out;
        }}})}}}, {h: 340, sync: true, phases: V.phases, marks});
  legend(c.querySelector('.bt-lgd'), ch, ds.map((d, i) => ({label: d.label, color: d.borderColor, dash: d.borderDash.length > 0, idx: [i]})).concat([{label: 'Nền: phục hồi / suy giảm', color: cl.up, idx: []}]));
  c.querySelector('.bt-lgd').insertAdjacentHTML('beforeend', `<span class="bt-mk">▲ mua · ▼ bán · ◆ tín hiệu A · ◇ xác nhận B</span>`);
  return ch;
}

/* ---------- 04A ---------- */
function chart04A(c, cx) {
  const host = c.querySelector('.bt-host'), sub = cx.E?.views?.all?.subsector?.cum_excess;
  if (!sub?.dates) return na(host, cx.E?.views?.all?.unavailable?.subsector || '');
  const D = sub.dates, asof = cx.asof;
  let end = asof ? lastLE(D, asof) : D.length - 1; if (end < 0) return na(host);
  const rg = RANGES.find(x => x[0] === F.range); let start = 0; if (rg[2]) { const t = new Date(D[end] + 'T00:00:00Z'); t.setUTCFullYear(t.getUTCFullYear() - rg[2]); start = Math.max(0, lastLE(D, t.toISOString().slice(0, 10)) + 1); }
  const fr = {start, end}, labels = D.slice(start, end + 1);
  const keys = Object.keys(sub).filter(k => k !== 'dates' && Array.isArray(sub[k])), names = {};
  keys.forEach(k => { names[k] = cx.E.views?.[k]?.label || cx.N.views?.[k]?.label || k; });
  const scale = Math.max(...keys.flatMap(k => cut(sub[k], fr).filter(fin).map(Math.abs)), 0) > 5 ? 1 : 100;
  const ds = keys.map(k => { const a = cut(sub[k], fr), b = a.find(fin); return {label: names[k], data: a.map(v => fin(v) && fin(b) ? ((1 + v / (scale === 1 ? 100 : 1)) / (1 + b / (scale === 1 ? 100 : 1)) - 1) * 100 : null), borderColor: vcol(k), backgroundColor: vcol(k), borderWidth: k === cx.view ? 2.6 : 1.8, pointRadius: 0, pointHoverRadius: 3, tension: 0, spanGaps: false}; });
  if (!ds.some(d => d.data.some(fin))) return na(host);
  const ch = mk(host, {type: 'line', data: {labels, datasets: ds}, aria: 'Lợi suất vượt trội lũy kế theo nhóm nguồn điện',
    options: {interaction: {mode: 'index', intersect: false, axis: 'x'}, scales: axis({digits: 0, suffix: '%', unit: 'vượt VN-Index, lũy kế (%)'}), plugins: {legend: {display: false}, tooltip: tooltip({filter: x => fin(x.raw), callbacks: {title: it => dmy(it[0]?.label), label: x => `${x.dataset.label}: ${nf(x.raw, 1)}%`}})}}}, {sync: true});
  legend(c.querySelector('.bt-lgd'), ch, ds.map((d, i) => ({label: d.label, color: d.borderColor, idx: [i]})));
  return ch;
}

/* ---------- 05 rolling excess ---------- */
function chart05(c, cx) {
  const {V, fr} = cx, host = c.querySelector('.bt-host'), cl = col(), R = V.rolling?.[F.rollW];
  const ctl = c.querySelector('.bt-ctl');
  ctl.innerHTML = `<div class="cy-pills cy-seg" role="group" aria-label="Cửa sổ trượt">${['3', '6', '12', '24'].map(w => `<button type="button" data-w="${w}" aria-pressed="${F.rollW === w}">${w}M</button>`).join('')}</div>`;
  ctl.onclick = e => { const b = e.target.closest('button[data-w]'); if (b) { F.rollW = b.dataset.w; rerender(); } };
  if (!R) return na(host, V.unavailable?.rolling || '');
  const defs = [['early', 'Sớm', cl.early, 2.2], ['confirm', 'Xác nhận', cl.confirm, 1.8], ['buyhold', 'Mua và giữ', cl.bh, 1.6]].filter(d => R[d[0]]);
  const sc = 100;
  const ds = defs.map(([k, l, color, w], i) => ({label: l, data: cut(R[k], fr).map(v => fin(v) ? v * sc : null), borderColor: color, backgroundColor: color, borderWidth: w, pointRadius: 0, pointHoverRadius: 3, tension: 0, spanGaps: false,
    fill: i === 0 ? {target: {value: 0}, above: cl.pos, below: cl.neg} : false}));
  if (!ds.some(d => d.data.some(fin))) return na(host, `Chưa đủ cửa sổ ${F.rollW} tháng`);
  const ch = mk(host, {type: 'line', data: {labels: fr.labels, datasets: ds}, aria: 'Lợi suất vượt trội VN-Index trên cửa sổ trượt',
    options: {interaction: {mode: 'index', intersect: false, axis: 'x'}, scales: axis({digits: 0, suffix: '%', unit: `vượt VN-Index, ${F.rollW} tháng (%)`}), plugins: {legend: {display: false}, tooltip: tooltip({filter: x => fin(x.raw), callbacks: {title: it => `${dmy(it[0]?.label)} · cửa sổ ${F.rollW} tháng`, label: x => `${x.dataset.label}: ${(x.raw >= 0 ? '+' : '') + nf(x.raw, 1)}%`}})}}}, {sync: true, phases: V.phases});
  legend(c.querySelector('.bt-lgd'), ch, ds.map((d, i) => ({label: d.label, color: d.borderColor, idx: [i]})));
  return ch;
}

/* ---------- 07 drawdown ---------- */
function chart07(c, cx) {
  const {V, fr} = cx, host = c.querySelector('.bt-host'), cl = col(), S = V.strategies;
  if (!S?.early?.nav) return na(host, V.unavailable?.drawdown || '');
  const benchKey = F.bench === 'sector_bh' && S.sector_bh?.nav ? 'sector_bh' : 'vnindex', bn = benchKey === 'sector_bh' ? S.sector_bh : cx.N.bench?.vnindex;
  const defs = [['early', 'Sớm', S.early, cl.early, 2.2], ['confirm', 'Xác nhận', S.confirm, cl.confirm, 1.8], ['buyhold', 'Mua và giữ', S.buyhold, cl.bh, 1.6], [benchKey, bn?.label || 'VN-Index', bn, cl.bench, 1.5]].filter(d => d[2]?.nav);
  const ds = defs.map(([k, l, s, color, w], i) => ({label: l, data: ddOf(cut(s.nav, fr)), borderColor: color, backgroundColor: i === 0 ? cl.neg : color, borderWidth: w, pointRadius: 0, pointHoverRadius: 3, tension: 0, spanGaps: false, fill: i === 0 ? 'origin' : false, borderDash: i === 3 ? [5, 3] : []}));
  if (!ds.some(d => d.data.some(fin))) return na(host);
  const eps = (V.drawdown?.episodes || []).filter(e => !cx.asof || e.peak <= cx.asof);
  const ch = mk(host, {type: 'line', data: {labels: fr.labels, datasets: ds}, aria: 'Mức sụt giảm từ đỉnh',
    options: {interaction: {mode: 'index', intersect: false, axis: 'x'}, scales: axis({digits: 0, suffix: '%', max: 0, unit: 'sụt giảm từ đỉnh (%)'}), plugins: {legend: {display: false}, tooltip: tooltip({filter: x => fin(x.raw),
      callbacks: {title: it => dmy(it[0]?.label), label: x => `${x.dataset.label}: ${nf(x.raw, 1)}%`,
        afterBody: it => { const d = it[0]?.label, o = []; eps.forEach(e => { if (d >= e.peak && (!e.recovered || d <= e.recovered)) o.push(`Giai đoạn ${e.series === 'early' ? 'Sớm' : e.series}: đỉnh ${dmy(e.peak)}, đáy ${dmy(e.trough)} (${pct(e.depth)}, ${e.weeks_peak_to_trough ?? '—'} tuần), ${e.recovered ? 'phục hồi ' + dmy(e.recovered) + ' sau ' + e.weeks_to_recover + ' tuần' : 'chưa phục hồi'}`); }); return o; }}})}}}, {sync: true, phases: V.phases});
  legend(c.querySelector('.bt-lgd'), ch, ds.map((d, i) => ({label: d.label, color: d.borderColor, dash: i === 3, idx: [i]})));
  return ch;
}

/* ---------- 08 thanh khoản & chi phí ---------- */
function chart08(c, cx) {
  const {V, fr} = cx, host = c.querySelector('.bt-host'), cl = col(), L = V.liquidity;
  if (!L?.variants) return na(host, V.unavailable?.liquidity || '');
  const lv = L.variants, P = cx.N.params || {};
  const all = [['none', 'Không lọc', cl.bh, 2], ['adv1', 'ADV ≥ 1 tỷ', '#159A9C', 1.8], ['adv3', 'ADV ≥ 3 tỷ', '#2938A8', 1.8], ['adv5', 'ADV ≥ 5 tỷ', '#861C52', 1.8], ['adv1_net', 'ADV ≥ 1 tỷ, sau chi phí', '#159A9C', 1.4, 1], ['adv3_net', 'ADV ≥ 3 tỷ, sau chi phí', '#2938A8', 1.4, 1]];
  const sel = F.liq === 'all' ? null : 'adv' + F.liq;
  const defs = all.filter(d => lv[d[0]]?.nav && (!sel || d[0] === 'none' || d[0] === sel || d[0] === sel + '_net'));
  const dk = isDark(), ds = defs.map(([k, l, color, w, dash]) => ({label: l, k, data: rebase(cut(lv[k].nav, fr)), borderColor: dk && color === '#2938A8' ? '#7B8FF0' : dk && color === '#861C52' ? '#E08AB5' : dk && color === '#159A9C' ? '#3FC1C3' : color, borderWidth: w, pointRadius: 0, pointHoverRadius: 3, tension: 0, spanGaps: false, borderDash: dash ? [5, 3] : [], hidden: !sel && !!dash}));
  if (!ds.length || !ds.some(d => d.data.some(fin))) return na(host, V.unavailable?.liquidity || '');
  const un = L.universe_n || {};
  const ch = mk(host, {type: 'line', data: {labels: fr.labels, datasets: ds}, aria: 'NAV chiến lược sớm theo ngưỡng thanh khoản và chi phí',
    options: {interaction: {mode: 'index', intersect: false, axis: 'x'}, scales: axis({digits: 0}), plugins: {legend: {display: false}, tooltip: tooltip({filter: x => fin(x.raw),
      callbacks: {title: it => dmy(it[0]?.label), label: x => `${x.dataset.label}: ${nf(x.raw, 1)}`,
        afterBody: it => { const i = it[0]?.dataIndex + fr.start, o = []; ['adv1', 'adv3', 'adv5'].forEach(k => { if ((!sel || sel === k) && fin(un[k]?.[i]) && ds.some(d => d.k === k)) o.push(`Số mã đạt ${k.replace('adv', 'ADV ≥ ')} tỷ: ${un[k][i]}`); }); return o; }}})}}}, {sync: true, phases: V.phases});
  legend(c.querySelector('.bt-lgd'), ch, ds.map((d, i) => ({label: d.label, color: d.borderColor, dash: !!d.borderDash.length, idx: [i], hidden: d.hidden})));
  return ch;
}

/* ---------- khung, filter bar, Phương pháp ---------- */
const FILTERS = [
  ['sigType', 'Tín hiệu', [['all', 'Tất cả'], ['up', 'Đi lên'], ['down', 'Đi xuống']], 'Áp dụng cho marker chart 01, 02, 03, 04B'],
  ['method', 'Phương pháp', [['A', 'Sớm (A)'], ['B', 'Xác nhận (B)']], 'Áp dụng cho chart 02, 03, 04B'],
  ['range', 'Khoảng', RANGES.map(r => [r[0], r[1]]), 'Áp dụng cho chart theo thời gian: 01, 04A, 05, 07, 08'],
  ['bench', 'Benchmark', [['vnindex', 'VN-Index'], ['sector_bh', 'B&H ngành']], 'Áp dụng cho chart 01, 07'],
  ['liq', 'Thanh khoản', [['all', 'Tất cả'], ['1', '≥1 tỷ'], ['3', '≥3 tỷ'], ['5', '≥5 tỷ']], 'Áp dụng cho chart 02 (rổ lọc thanh khoản) và 08']
];
function methodText(N, E) {
  const P = N?.params || {}, cs = P.cost || {}, li = a => (a || []).filter(Boolean).map(t => `<li>${esc(t)}</li>`).join('');
  const cost = Object.keys(cs).length ? Object.entries(cs).map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join('; ') : '';
  return `<ul>
    <li>Tín hiệu A (sản lượng) dùng ngày công bố; B (xác nhận lợi nhuận) dùng ngày công bố BCTC thực tế; vào lệnh ở phiên khả thi kế tiếp. Không dùng dữ liệu sau ngày đó.</li>
    <li>Tiền mặt lãi 0%, không đòn bẩy, không bán khống.</li>
    <li>Tần suất chart: tuần. Benchmark VN-Index là chỉ số giá (price); NAV rổ là total return khi có cổ tức. Mỗi series ghi cơ sở (basis) trong chú giải.</li>
    ${P.weights ? `<li>Tái cân bằng ${esc(P.rebalance || '')}, trọng số ${esc(P.weights)}.</li>` : ''}
    ${P.adv_window ? `<li>Lọc thanh khoản: ADV trung vị ${P.adv_window} phiên trước ngày chọn mã, ngưỡng ${esc((P.adv_levels_bn || []).join(', '))} tỷ${fin(P.max_adv_pct) ? `, tối đa ${P.max_adv_pct}% ADV/phiên` : ''}.</li>` : ''}
    ${cost ? `<li>Chi phí: ${esc(cost)}.</li>` : ''}
    ${li(N?.notes)}${li(E?.notes)}</ul>`;
}
function buildBar(ctx) {
  const bar = el('div', 'bt-filter'), f = ctx.view ? ctx.viewKeys() : [];
  const vp = `<div class="cy-f"><span class="cy-lb">Nhóm nguồn điện</span><div class="cy-pills" data-f="view">${f.map(([k, t, ok]) => `<button type="button" data-v="${k}" aria-pressed="${k === ctx.view()}"${ok ? '' : ' disabled title="Chưa có dữ liệu"'}>${esc(t)}</button>`).join('')}</div></div>`;
  bar.innerHTML = vp + FILTERS.map(([k, lb, opts, tip]) => `<div class="cy-f" title="${esc(tip)}"><span class="cy-lb">${lb}</span><div class="cy-pills cy-seg" data-f="${k}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(F[k]) === v}">${t}</button>`).join('')}</div></div>`).join('')
    + `<div class="cy-f bt-metw"><button type="button" class="bt-met" aria-expanded="false" aria-haspopup="true">Phương pháp</button><div class="bt-pop" role="dialog" aria-label="Phương pháp" hidden>${methodText(window.POWER_BT_NAV, window.POWER_BT_EVT)}</div></div>`;
  bar.addEventListener('click', e => {
    const b = e.target.closest('.cy-pills button'); if (b && !b.disabled) {
      const k = b.parentNode.dataset.f; if (k === 'view') { ctx.setView(b.dataset.v); return; } F[k] = b.dataset.v; rerender(); return;
    }
    const m = e.target.closest('.bt-met'); if (m) { const p = bar.querySelector('.bt-pop'); p.hidden = !p.hidden; m.setAttribute('aria-expanded', String(!p.hidden)); }
  });
  return bar;
}
document.addEventListener('click', e => { const p = document.querySelector('.bt-pop:not([hidden])'); if (p && !e.target.closest('.bt-metw')) { p.hidden = true; p.parentNode.querySelector('.bt-met')?.setAttribute('aria-expanded', 'false'); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const p = document.querySelector('.bt-pop:not([hidden])'); if (p) { p.hidden = true; p.parentNode.querySelector('.bt-met')?.setAttribute('aria-expanded', 'false'); } } });

// Câu kết luận mục 06, sinh từ dữ liệu NAV và event study của nhóm đang chọn (không hardcode số); bỏ khi xem "tại thời điểm" vì số cả mẫu có thể nhìn trước ngày chọn.
function conclText(cx) {
  const {N, E, V, evtV} = cx, S = V.strategies; if (!S?.early?.nav) return '';
  const last = a => { for (let i = (a || []).length - 1; i >= 0; i--) if (fin(a[i])) return a[i]; return null; };
  const e = last(S.early.nav), b = last(S.buyhold?.nav), x = last(N.bench?.vnindex?.nav); if (!fin(e)) return '';
  const rel = (w, nm) => fin(w) ? `${e < w ? 'thấp hơn' : 'cao hơn'} ${nm} ${nf(w, 1)}` : '';
  let s = `Toàn mẫu từ ${dmy(N.dates[0])} (gốc 100; rổ tính total return, VN-Index là chỉ số giá): Mua sớm theo tín hiệu A kết thúc ở ${nf(e, 1)}, ${[rel(b, 'Mua & giữ'), rel(x, 'VN-Index')].filter(Boolean).join(', ')}.`;
  const i = (E?.rel_weeks || []).indexOf(26), ex = evtV?.event_study?.excess;
  if (ex && i >= 0) {
    const up = ex.up?.A, dn = ex.down?.A, md = o => o && fin(o.median?.[i]) ? o.median[i] * 100 : null, mu = md(up), mdn = md(dn), sg = v => (v >= 0 ? '+' : '') + nf(v, 2);
    if (mu != null && mdn != null) s += ` Event study, vượt VN-Index sau 26 tuần (trung vị): sau tín hiệu đi xuống ${sg(mdn)} đ.p. (n=${dn.cnt?.[i]}), sau tín hiệu đi lên ${sg(mu)} đ.p. (n=${up.cnt?.[i]})${mdn >= mu ? '; tín hiệu đi xuống không kém tín hiệu đi lên nên A chưa phân biệt được hướng' : ''}.`;
  }
  const ne = (evtV?.events || []).length; if (ne) s += ` Mẫu ${ne} sự kiện${ne < 30 ? ' (nhỏ)' : ''}: chỉ mô tả.`;
  return s;
}
function destroyAll() { ui.charts.splice(0).forEach(c => { try { c.destroy(); } catch (e) { /* đã hủy */ } }); ui.group.charts = []; ui.group.date = null; }
function rerender() { if (ui.host?.isConnected && ui.ctx) mount(ui.host, ui.ctx); }

function mount(host, ctx) {
  ui.host = host; ui.ctx = ctx; destroyAll();
  const N = window.POWER_BT_NAV, E = window.POWER_BT_EVT, view = ctx.view();
  ctx.viewKeys = ctx.viewKeys || (() => (window.PowerCycle?.views || ['all', 'hydro', 'coal', 'gas', 're']).map(k => [k, ({all: 'Toàn ngành', hydro: 'Thủy điện', coal: 'Nhiệt điện than', gas: 'Nhiệt điện khí', re: 'Điện gió & mặt trời'})[k] || k, true]));
  const keep = host.scrollTop; host.innerHTML = '';
  const wrap = el('div', 'bt-root'); host.append(wrap);
  wrap.append(buildBar({...ctx, view: ctx.view, setView: ctx.setView}));
  if (!N?.dates?.length) { wrap.append(el('div', 'bt-na', '<b>Data Unavailable</b><span>Chưa có dữ liệu backtest (power-backtest-nav.js)</span>')); return; }
  const V = N.views?.[view], fr = frame(N, ctx);
  if (!V || !fr) { wrap.append(el('div', 'bt-na', `<b>Data Unavailable</b><span>${esc(V?.unavailable ? Object.values(V.unavailable)[0] : 'Chưa có dữ liệu cho nhóm này')}</span>`)); return; }
  const asofTxt = ctx.asof() ? `<span class="bt-asof">As-of ${dmy(ctx.asof())}: chỉ dùng dữ liệu đã biết đến ngày này</span>` : '';
  if (asofTxt) wrap.firstChild.insertAdjacentHTML('beforeend', asofTxt);
  const evtV = E?.views?.[view];
  const cx = {N, E, V, fr, evtV, view, asof: ctx.asof()};
  if (!cx.asof) { try { const t = conclText(cx); if (t) wrap.append(el('p', 'bt-concl cy-insight', esc(t))); } catch (err) { console.error('[power-backtest] kết luận', err); } }
  const grid = el('div', 'bt-grid'); wrap.append(grid);
  const sub = n => ({
    '01': `NAV chuẩn hóa 100 tại đầu kỳ · ${esc(V.label || '')} · nền xanh/đỏ = pha phục hồi/suy giảm`,
    '04A': 'Lợi suất vượt VN-Index lũy kế từng nhóm, chuẩn hóa 0 tại đầu kỳ',
    '05': 'Lợi suất chiến lược trừ VN-Index trên cửa sổ trượt; vùng xanh dương, đỏ âm (chiến lược Sớm)',
    '07': 'Mức sụt giảm từ đỉnh gần nhất trong khoảng đang chọn',
    '08': 'Chiến lược Sớm, rổ lọc theo ADV trung vị 60 phiên trước ngày chọn mã; NAV chuẩn hóa 100'}[n]);
  const defs = [['01', 'NAV: Sớm, Xác nhận, Mua và giữ so với VN-Index', chart01], ['02', 'Event study quanh tín hiệu', 'chart02', 'Lợi suất tích lũy tương đối quanh T0 (tuần)'], ['03', 'Sớm so với Xác nhận', 'chart03', 'Cùng sự kiện, hai thời điểm vào lệnh'],
    ['04A', 'Lợi suất vượt trội lũy kế theo nhóm nguồn điện', chart04A], ['04B', 'Event study theo nhóm nguồn điện', 'chart04B', 'Trung vị vượt VN-Index quanh T0 theo từng nhóm'],
    ['05', 'Lợi suất vượt trội theo cửa sổ trượt', chart05],
    ['07', 'Sụt giảm từ đỉnh (Drawdown)', chart07], ['08', 'Thanh khoản và chi phí giao dịch', chart08]];
  const UI = window.PowerBtEvtUI, helpers = {col, dark: isDark, mk, axis, tooltip, dmy, nf, pct, esc, el, legend, na, group: ui.group, plugin: btPlugin, lastLE};
  const ectx = {E, N, f: {view, sigType: F.sigType, method: F.method, range: F.range, hold: F.hold, bench: F.bench, liq: F.liq, asof: cx.asof}, view, asof: cx.asof, helpers};
  defs.forEach(([n, title, fn, s2]) => {
    const full = n === '01';
    const c = typeof fn === 'function' ? card(n, n, title, sub(n)) : el('div', 'card bt-card'); c.classList.toggle('bt-full', full);
    if (typeof fn !== 'function') { c.dataset.blockId = 'bt-' + n; c.dataset.noRecap = '1'; if (!UI?.[fn]) return; }
    grid.append(c);
    try {
      if (typeof fn === 'function') { fn(c, cx); }
      else { const out = UI[fn](c, ectx); (Array.isArray(out) ? out : out ? [out] : []).forEach(x => { ui.charts.push(x); }); }
    } catch (err) { console.error('[power-backtest] chart ' + n, err); if (typeof fn === 'function') na(c.querySelector('.bt-host'), ''); }
  });
  host.scrollTop = keep;
}
new MutationObserver(() => { if (ui.host?.isConnected && ui.ctx) { try { mount(ui.host, ui.ctx); } catch (e) { console.error('[power-backtest] theme', e); } } }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
window.PowerBacktest = {mount, state: F, helpers: {col, axis, mk}};
})();
