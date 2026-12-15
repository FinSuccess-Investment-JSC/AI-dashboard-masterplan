/* Thép › tab lớn "Thép Trung Quốc" (#mt15) — 03/12/2026.
   Dữ liệu: window.STEEL_CN (data/steel/china/china-steel.js, dựng bởi scripts/build_china_steel.py từ tệp gốc đã lưu).
   Nguyên tắc: chỉ vẽ chuỗi có số thật; không placeholder, không nhận định; không nội suy; không đổi null thành 0;
   YoY chỉ giữa hai kỳ cùng độ dài (tháng gộp 1–2 so với tháng gộp 1–2); số khảo sát CISA không trộn với số NBS toàn quốc.
   Mỗi chart: nguồn + kỳ cuối, bộ lọc 1N/3N/5N/10N/Tất cả, xuất CSV, tooltip kỳ · giá trị · đơn vị · nguồn. */
(() => {
'use strict';
const NAVY = '#1D2678', BLUE = '#2938A8', TEAL = '#2a9fa3', GOLD = '#c98a00', PLUM = '#861C52', GREY = '#9aa3b2', GREEN = '#5b8c2a', RED = '#d1495b';
const PAL = [NAVY, TEAL, GOLD, PLUM, '#5b6bd6', GREEN, '#e07b39', '#7a5af5', GREY];
const $ = (s, r = document) => r.querySelector(s);
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const pct = v => fin(v) ? (v > 0 ? '+' : '') + nf(v, 1) + '%' : '—';
// Tết Nguyên đán (ngày mùng 1, dương lịch).
const TET = {2015: '2015-02-19', 2016: '2016-02-08', 2017: '2017-01-28', 2018: '2018-02-16', 2019: '2019-02-05', 2020: '2020-01-25', 2021: '2021-02-12', 2022: '2022-02-01', 2023: '2023-01-22', 2024: '2024-02-10', 2025: '2025-01-29', 2026: '2026-02-17', 2027: '2027-02-06'};

let D = null;
// 03/12/2026: bộ chart dùng chung với tab HRC (steel-hrc.js) — chuỗi của module khác đăng ký qua SteelChina.kit.add().
const REG = {series: {}, ranks: {}};
const S = k => { const s = REG.series[k] || (D || window.STEEL_CN)?.series?.[k]; return s && s.pts && s.pts.some(p => fin(p[1])) ? s : null; };
const R = k => { const r = REG.ranks[k] || (D || window.STEEL_CN)?.ranks?.[k]; return r && r.rows && r.rows.length ? r : null; };

/* ---------- thời gian ---------- */
const toDate = d => new Date((d.length === 7 ? d + '-01' : d) + 'T00:00:00Z');
const lab = (d, f) => f === 'M' ? 'T' + (+d.slice(5, 7)) + '/' + d.slice(2, 4) : d.length === 4 ? d : d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4);
const longLab = (d, f, s) => f === 'M' ? ((s?.jf || []).includes(d) ? 'T1–2/' : 'T' + (+d.slice(5, 7)) + '/') + d.slice(0, 4) : d.length === 4 ? 'Năm ' + d : d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
const RANGES = [['1N', 1], ['3N', 3], ['5N', 5], ['10N', 10], ['Tất cả', 0]];
function cutRange(pts, years) {
  if (!years || !pts.length) return pts;
  const last = toDate(pts.at(-1)[0]); const from = new Date(last); from.setUTCFullYear(from.getUTCFullYear() - years);
  return pts.filter(p => toDate(p[0]) > from);
}
// YoY: cùng kỳ năm trước đúng ngày/tháng (chuỗi 10 ngày: cùng kỳ tháng–kỳ), có số ở cả hai kỳ.
function yoyMap(s) {
  const m = new Map(s.pts.map(p => [p[0], p[1]])), out = new Map(), jf = new Set(s.jf || []);
  s.pts.forEach(([d, v]) => { const d0 = String(+d.slice(0, 4) - 1) + d.slice(4), p = m.get(d0);
    if (jf.has(d) !== jf.has(d0)) return;  // không so kỳ gộp tháng 1–2 với tháng lẻ
    if (fin(v) && fin(p) && p) out.set(d, (v / p - 1) * 100); });
  return out;
}

/* ---------- khung card ---------- */
function card(host, o) {
  const c = el('div', 'card cn-card' + (o.wide ? ' cn-wide' : ''));
  if (o.id) c.dataset.blockId = o.id;
  c.append(el('div', 'chart-title', esc(o.title)));
  if (o.note) c.append(el('details', 'note-icon', `<summary>ⓘ Lưu ý dữ liệu</summary><div>${esc(o.note)}</div>`));
  const bar = el('div', 'cn-bar'); c.append(bar);
  const body = el('div', 'cn-body'); c.append(body);
  // Dòng nguồn dựng sẵn dạng .pw-src (đánh dấu đã xử lý) để chart-source.js không cắt mất kỳ cuối.
  if (o.src) { const n = el('div', 'pw-src cn-src', 'Nguồn: ' + esc(o.src) + (o.last ? ' · Kỳ cuối: ' + esc(o.last) : '')); n.dataset.tidied = n.innerHTML; c.append(n); }
  host.append(c);
  return {c, bar, body};
}
function seg(bar, items, cur, onPick, cls = '') {
  const g = el('span', 'cn-seg ' + cls); g.setAttribute('role', 'group');
  items.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', String(String(k) === String(cur)));
    b.addEventListener('click', () => { [...g.children].forEach(x => x.setAttribute('aria-pressed', String(x === b))); onPick(k); }); g.append(b); });
  bar.append(g); return g;
}
function csvBtn(bar, name, rowsFn) {
  const b = el('button', 'cn-csv fs-hide-tool', 'CSV'); b.type = 'button'; b.title = 'Tải dữ liệu CSV';
  b.addEventListener('click', () => {
    const rows = rowsFn(); const txt = '﻿' + rows.map(r => r.map(x => { const s = x == null ? '' : String(x); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], {type: 'text/csv;charset=utf-8'})); a.download = name + '.csv'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  });
  bar.append(b);
}
const seriesCsv = keys => () => {
  const ss = keys.map(S).filter(Boolean), dates = [...new Set(ss.flatMap(s => s.pts.map(p => p[0])))].sort();
  const maps = ss.map(s => new Map(s.pts));
  return [['Kỳ', ...ss.map(s => `${s.name} (${s.unit})`)], ...dates.map(d => [d, ...maps.map(m => m.get(d) ?? '')]), [], ['Nguồn', ...ss.map(s => s.source)], ['Trạng thái', ...ss.map(s => s.status || 'actual')]];
};

/* ---------- Chart.js ---------- */
const charts = new Set();
function canvas(body, h = 300) { body.querySelectorAll('canvas').forEach(c => Chart.getChart(c)?.destroy()); body.innerHTML = ''; const w = el('div', 'cn-cv'); w.style.height = h + 'px'; const cv = document.createElement('canvas'); w.append(cv); body.append(w); return cv; }
const baseOpts = (unit, extra = {}) => ({
  responsive: true, maintainAspectRatio: false, animation: {duration: 200}, interaction: {mode: 'index', intersect: false},
  plugins: {legend: {display: true, position: 'bottom', labels: {boxWidth: 10, boxHeight: 10, usePointStyle: true, font: {size: 11.5}}},
    tooltip: {backgroundColor: NAVY, padding: 10, cornerRadius: 8, titleFont: {weight: '700'}, filter: x => fin(x.raw?.y ?? x.raw)}},
  scales: {x: {grid: {display: false}, ticks: {color: '#64748B', font: {size: 11}, maxRotation: 0, autoSkipPadding: 12}},
    y: {grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B', font: {size: 11}, callback: v => Number(v).toLocaleString('vi-VN', {maximumFractionDigits: 2})}, title: {display: !!unit, text: unit, color: '#64748B', font: {size: 11}}}},
  ...extra});
function mk(cv, cfg) { const ch = new Chart(cv, cfg); charts.add(ch); return ch; }
const tipFooter = srcs => ({footer: () => 'Nguồn: ' + srcs.join(' · ')});

/* Cột (hoặc đường) + YoY trục phải. */
function barYoy(host, o) {
  const s = S(o.key); if (!s) return null;
  const {bar, body} = card(host, {...o, src: s.source, last: longLab(s.pts.at(-1)[0], s.freq, s), note: o.note || s.method});
  let years = o.years ?? 5, mode = 'abs';
  const yo = yoyMap(s);
  const draw = () => {
    const pts = cutRange(s.pts, years), labels = pts.map(p => lab(p[0], s.freq));
    const ds = mode === 'yoy' ? [{type: 'line', label: 'So cùng kỳ (%)', data: pts.map(p => yo.get(p[0]) ?? null), borderColor: o.color || NAVY, backgroundColor: o.color || NAVY, pointRadius: 0, borderWidth: 2, spanGaps: false}]
      : [{type: o.line ? 'line' : 'bar', label: `${s.name} (${s.unit})`, data: pts.map(p => p[1]), backgroundColor: o.color || NAVY, borderColor: o.color || NAVY, pointRadius: 0, borderWidth: o.line ? 2 : 0, borderRadius: 2, yAxisID: 'y'},
        ...(o.noYoy ? [] : [{type: 'line', label: 'So cùng kỳ (%, trục phải)', data: pts.map(p => yo.get(p[0]) ?? null), borderColor: GOLD, backgroundColor: GOLD, pointRadius: 0, borderWidth: 1.6, yAxisID: 'y2', spanGaps: false}])];
    const opt = baseOpts(mode === 'yoy' ? '%' : s.unit);
    if (mode !== 'yoy' && !o.noYoy) opt.scales.y2 = {position: 'right', grid: {display: false}, border: {display: false}, ticks: {color: GOLD, font: {size: 11}, callback: v => v + '%'}};
    opt.plugins.tooltip.callbacks = {title: x => longLab(pts[x[0].dataIndex][0], s.freq, s), label: x => x.dataset.label.replace(/ \(.*\)$/, '') + ': ' + (x.dataset.yAxisID === 'y2' || mode === 'yoy' ? pct(x.raw) : nf(x.raw, o.digits ?? 2) + ' ' + s.unit),
      afterBody: x => s.status && s.status !== 'actual' ? ['Trạng thái: ' + s.status] : [], ...tipFooter([s.source])};
    mk(canvas(body, o.h || 300), {type: 'bar', data: {labels, datasets: ds}, options: opt});
  };
  seg(bar, RANGES.map(([t, y]) => [y, t]), years, y => { years = +y; draw(); });
  if (!o.noYoy) seg(bar, [['abs', 'Giá trị'], ['yoy', 'YoY']], mode, m => { mode = m; draw(); });
  csvBtn(bar, o.csv || o.key, seriesCsv([o.key]));
  draw(); return true;
}

/* Nhiều đường, cùng đơn vị. */
function lines(host, o) {
  const ss = o.keys.map(S).filter(Boolean); if (!ss.length) return null;
  const units = [...new Set(ss.map(s => s.unit))], unit = o.unit && units.length < 2 ? o.unit : units.join(' · '), srcs = [...new Set(ss.map(s => s.source))];
  const lastD = ss.map(s => s.pts.at(-1)[0]).sort().at(-1);
  const {bar, body} = card(host, {...o, src: srcs.join(' · '), last: longLab(lastD, ss[0].freq, ss[0])});
  let years = o.years ?? 5;
  const draw = () => {
    const dates = [...new Set(ss.flatMap(s => cutRange(s.pts, years).map(p => p[0])))].sort();
    const maps = ss.map(s => new Map(s.pts));
    const opt = baseOpts(unit);
    opt.plugins.tooltip.callbacks = {title: x => longLab(dates[x[0].dataIndex], ss[0].freq, ss[0]), label: x => x.dataset.label + ': ' + nf(x.raw, o.digits ?? 1) + ' ' + (ss[x.datasetIndex]?.unit || unit), ...tipFooter(srcs)};
    if (o.ref != null) opt.plugins.annotation = undefined;
    mk(canvas(body, o.h || 300), {type: 'line', data: {labels: dates.map(d => lab(d, ss[0].freq)), datasets: ss.map((s, i) => ({label: o.labels?.[i] || s.name, data: dates.map(d => maps[i].get(d) ?? null), borderColor: PAL[i], backgroundColor: PAL[i], pointRadius: 0, borderWidth: 2, spanGaps: o.gaps !== false}))}, options: opt});
  };
  seg(bar, RANGES.map(([t, y]) => [y, t]), years, y => { years = +y; draw(); });
  csvBtn(bar, o.csv || o.keys[0], seriesCsv(o.keys));
  draw(); return true;
}

/* Cột chồng hoặc miền chồng theo nhóm (vd. nguồn nhập khẩu theo nước). */
function stacked(host, o) {
  const ss = o.keys.map(S).filter(Boolean); if (!ss.length) return null;
  const unit = ss[0].unit, srcs = [...new Set(ss.map(s => s.source))];
  const lastD = ss.map(s => s.pts.at(-1)[0]).sort().at(-1);
  const {bar, body} = card(host, {...o, src: srcs.join(' · '), last: longLab(lastD, ss[0].freq, ss[0])});
  let years = o.years ?? 5, mode = 'abs';
  const draw = () => {
    const dates = [...new Set(ss.flatMap(s => cutRange(s.pts, years).map(p => p[0])))].sort();
    const maps = ss.map(s => new Map(s.pts));
    const tot = dates.map(d => { const v = maps.map(m => m.get(d)).filter(fin); return v.length === maps.length ? v.reduce((a, b) => a + b, 0) : null; });
    const val = (i, j) => { const v = maps[i].get(dates[j]); return mode === 'share' ? (fin(v) && tot[j] ? v / tot[j] * 100 : null) : (v ?? null); };
    const opt = baseOpts(mode === 'share' ? '%' : unit); opt.scales.x.stacked = true; opt.scales.y.stacked = true;
    opt.plugins.tooltip.callbacks = {title: x => longLab(dates[x[0].dataIndex], ss[0].freq, ss[0]), label: x => x.dataset.label + ': ' + (mode === 'share' ? nf(x.raw, 1) + '%' : nf(x.raw, o.digits ?? 1) + ' ' + unit), ...tipFooter(srcs)};
    mk(canvas(body, o.h || 300), {type: o.area ? 'line' : 'bar', data: {labels: dates.map(d => lab(d, ss[0].freq)), datasets: ss.map((s, i) => ({label: o.labels?.[i] || s.name, data: dates.map((_, j) => val(i, j)), backgroundColor: PAL[i] + (o.area ? 'cc' : ''), borderColor: PAL[i], fill: o.area ? (i ? '-1' : 'origin') : undefined, pointRadius: 0, borderWidth: o.area ? 1 : 0}))}, options: opt});
  };
  seg(bar, RANGES.map(([t, y]) => [y, t]), years, y => { years = +y; draw(); });
  seg(bar, [['abs', 'Giá trị'], ['share', 'Cơ cấu %']], mode, m => { mode = m; draw(); });
  csvBtn(bar, o.csv || o.keys[0], seriesCsv(o.keys));
  draw(); return true;
}

/* Thanh ngang xếp hạng (một kỳ). */
function rankBars(host, o) {
  const r = R(o.key); if (!r) return null;
  const {bar, body} = card(host, {...o, src: r.source, last: r.period});
  const rows = r.rows.slice(0, o.top || 10);
  const opt = baseOpts(r.unit); opt.indexAxis = 'y'; opt.plugins.legend.display = false;
  opt.scales = {x: {grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B', font: {size: 11}}, title: {display: true, text: r.unit, color: '#64748B', font: {size: 11}}}, y: {grid: {display: false}, ticks: {color: '#303540', font: {size: 11.5}}}};
  opt.plugins.tooltip.callbacks = {label: x => nf(x.raw, o.digits ?? 1) + ' ' + r.unit, footer: () => 'Nguồn: ' + r.source + ' · ' + r.period};
  mk(canvas(body, Math.max(240, rows.length * 30 + 50)), {type: 'bar', data: {labels: rows.map(x => x[0]), datasets: [{data: rows.map(x => x[1]), backgroundColor: rows.map(x => x[0] === 'Việt Nam' ? GOLD : NAVY), borderRadius: 3}]}, options: opt});
  csvBtn(bar, o.key, () => [['Đối tác', r.unit], ...r.rows, [], ['Kỳ', r.period], ['Nguồn', r.source]]);
  return true;
}

/* Sản lượng TQ và thế giới: cột chồng TQ + phần còn lại, đường tỷ trọng TQ; Tháng | Năm (năm chỉ tính năm đủ 12 tháng). */
function worldShare(host, o) {
  const cn = S(o.cn), w = S(o.world); if (!cn || !w) return null;
  const {bar, body} = card(host, {...o, src: w.source, last: longLab(w.pts.at(-1)[0], 'M')});
  let freq = 'M', years = 5;
  const build = () => {
    const cm = new Map(cn.pts), wm = new Map(w.pts);
    let rows = w.pts.filter(p => fin(cm.get(p[0])) && fin(p[1])).map(p => [p[0], cm.get(p[0]), p[1]]);
    // Năm: cộng các tháng cả hai chuỗi cùng có số; worldsteel không có số riêng tháng 1 của Trung Quốc nên năm = T2–T12 (đủ 11 tháng mới tính).
    if (freq === 'Y') { const by = {}; rows.forEach(([d, c, t]) => { const y = d.slice(0, 4); (by[y] = by[y] || []).push([c, t, d.slice(5)]); });
      rows = Object.keys(by).sort().filter(y => by[y].length >= 11).map(y => [y, by[y].reduce((a, r) => a + r[0], 0), by[y].reduce((a, r) => a + r[1], 0), by[y].length === 12 ? 'cả năm' : 'T2–T12']); }
    return rows;
  };
  const draw = () => {
    let rows = build(); if (freq === 'M') rows = cutRange(rows, years);
    const opt = baseOpts(cn.unit); opt.scales.x.stacked = true; opt.scales.y.stacked = true;
    opt.scales.y2 = {position: 'right', grid: {display: false}, border: {display: false}, min: 0, max: 100, ticks: {color: GOLD, font: {size: 11}, callback: v => v + '%'}};
    opt.plugins.tooltip.callbacks = {title: x => freq === 'Y' ? 'Năm ' + rows[x[0].dataIndex][0] + ' (' + rows[x[0].dataIndex][3] + ', cùng tháng hai chuỗi)' : longLab(rows[x[0].dataIndex][0], 'M'), label: x => x.dataset.label + ': ' + (x.dataset.yAxisID === 'y2' ? nf(x.raw, 1) + '%' : nf(x.raw, 1) + ' ' + cn.unit), ...tipFooter([w.source])};
    mk(canvas(body, 320), {type: 'bar', data: {labels: rows.map(r => freq === 'Y' ? r[0] : lab(r[0], 'M')), datasets: [
      {type: 'line', label: 'Tỷ trọng Trung Quốc (%)', data: rows.map(r => r[1] / r[2] * 100), borderColor: GOLD, backgroundColor: GOLD, pointRadius: 0, borderWidth: 2, yAxisID: 'y2', stack: 'l'},
      {label: 'Trung Quốc', data: rows.map(r => r[1]), backgroundColor: NAVY, stack: 's'},
      {label: 'Phần còn lại của thế giới', data: rows.map(r => r[2] - r[1]), backgroundColor: '#b9c2dc', stack: 's'}]}, options: opt});
  };
  seg(bar, [['M', 'Tháng'], ['Y', 'Năm']], freq, f => { freq = f; rng.hidden = f === 'Y'; draw(); });
  const rng = seg(bar, RANGES.map(([t, y]) => [y, t]), years, y => { years = +y; draw(); });
  csvBtn(bar, 'crude-cn-world', () => [['Kỳ', 'Trung Quốc (triệu tấn)', 'Thế giới (triệu tấn)', 'Tỷ trọng TQ (%)'], ...build().map(r => [r[0], r[1], r[2], (r[1] / r[2] * 100).toFixed(2)]), [], ['Nguồn', w.source]]);
  draw(); return true;
}

/* Small multiples cùng trục thời gian, đồng bộ hover. */
function multiples(host, o) {
  const ss = o.items.map(it => ({...it, s: S(it.key)})).filter(it => it.s); if (ss.length < 2) return null;
  const {bar, body} = card(host, {...o, src: [...new Set(ss.map(it => it.s.source))].join(' · ')});
  let years = 3;
  const draw = () => {
    body.querySelectorAll('canvas').forEach(c => Chart.getChart(c)?.destroy()); body.innerHTML = '';
    const lastAll = ss.map(it => toDate(it.s.pts.at(-1)[0])).sort((a, b) => b - a)[0], from = new Date(lastAll); from.setUTCFullYear(from.getUTCFullYear() - years);
    const minX = from.getTime(), maxX = lastAll.getTime() + 20 * 864e5, group = [];
    ss.forEach((it, i) => {
      const w = el('div', 'cn-mult'); w.append(el('div', 'cn-mult-t', `${esc(it.title || it.s.name)} <span>${esc(it.s.unit)} · ${esc(it.s.source)}</span>`));
      const box = el('div', 'cn-cv'); box.style.height = '150px'; const cv = document.createElement('canvas'); box.append(cv); w.append(box); body.append(w);
      const data = it.s.pts.filter(p => fin(p[1])).map(p => ({x: toDate(p[0]).getTime(), y: p[1], d: p[0]}));
      const opt = baseOpts(''); opt.plugins.legend.display = false; opt.interaction = {mode: 'nearest', axis: 'x', intersect: false};
      opt.scales.x = {type: 'linear', min: minX, max: maxX, grid: {display: false}, ticks: {color: '#64748B', font: {size: 10.5}, maxTicksLimit: 8, callback: v => { const d = new Date(v); return 'T' + (d.getUTCMonth() + 1) + '/' + String(d.getUTCFullYear()).slice(2); }}};
      opt.plugins.tooltip.callbacks = {title: x => longLab(x[0].raw.d, it.s.freq, it.s), label: x => nf(x.raw.y, 1) + ' ' + it.s.unit, footer: () => 'Nguồn: ' + it.s.source};
      opt.onHover = (e, act, ch) => { const xv = ch.scales.x.getValueForPixel(e.x); group.forEach(g => { if (g === ch) return; const ds = g.data.datasets[0].data; let k = -1, best = Infinity; ds.forEach((p, j) => { const dd = Math.abs(p.x - xv); if (dd < best) { best = dd; k = j; } });
        if (k >= 0 && best < 45 * 864e5) { g.setActiveElements([{datasetIndex: 0, index: k}]); g.tooltip.setActiveElements([{datasetIndex: 0, index: k}], {x: g.scales.x.getPixelForValue(ds[k].x), y: g.scales.y.getPixelForValue(ds[k].y)}); } else { g.setActiveElements([]); g.tooltip.setActiveElements([], {x: 0, y: 0}); } g.update('none'); }); };
      const ch = mk(cv, {type: it.bar ? 'bar' : 'line', data: {datasets: [{data, borderColor: PAL[i], backgroundColor: PAL[i], pointRadius: 0, borderWidth: 2, barThickness: 'flex'}]}, options: opt});
      group.push(ch);
    });
    body.addEventListener('mouseleave', () => group.forEach(g => { g.setActiveElements([]); g.tooltip.setActiveElements([], {x: 0, y: 0}); g.update('none'); }), {once: true});
  };
  seg(bar, RANGES.slice(0, 4).map(([t, y]) => [y, t]).concat([[0, 'Tất cả']]), years, y => { years = +y; draw(); });
  csvBtn(bar, 'cn-multiples', seriesCsv(ss.map(it => it.key)));
  draw(); return true;
}

/* Tồn kho: Lịch sử | Theo mùa | Quanh Tết, kỳ 10 ngày (hoặc tuần). */
function seasonal(host, o) {
  const s = S(o.key); if (!s) return null;
  const {bar, body} = card(host, {...o, wide: true, src: s.source, last: longLab(s.pts.at(-1)[0], s.freq, s), note: o.note || s.method});
  const pts = s.pts.filter(p => fin(p[1])), lastY = +pts.at(-1)[0].slice(0, 4), years = [...new Set(pts.map(p => +p[0].slice(0, 4)))];
  const multiYear = years.length >= 2;
  let mode = multiYear ? 'season' : 'hist', hidden = new Set();
  const doy = d => { const t = toDate(d), y0 = Date.UTC(t.getUTCFullYear(), 0, 1); return Math.floor((t - y0) / 864e5) + 1; };
  const lny = d => { const y = +d.slice(0, 4); let t0 = TET[y]; let diff = (toDate(d) - toDate(t0)) / 864e5;
    if (diff > 200 && TET[y + 1]) diff = (toDate(d) - toDate(TET[y + 1])) / 864e5; return diff; };
  const colorOf = y => y === lastY ? NAVY : y === lastY - 1 ? GOLD : '#c3c9d6';
  const draw = () => {
    const opt = baseOpts(s.unit); let datasets;
    if (mode === 'hist') {
      opt.scales.x = {type: 'linear', grid: {display: false}, ticks: {color: '#64748B', font: {size: 11}, maxTicksLimit: 10, callback: v => { const d = new Date(v); return 'T' + (d.getUTCMonth() + 1) + '/' + String(d.getUTCFullYear()).slice(2); }}};
      datasets = [{label: s.name, data: pts.map(p => ({x: toDate(p[0]).getTime(), y: p[1], d: p[0]})), borderColor: NAVY, backgroundColor: NAVY, pointRadius: 0, borderWidth: 2}];
    } else {
      const xf = mode === 'season' ? doy : lny;
      const prev5 = years.filter(y => y < lastY && y >= lastY - 5);
      // Trung bình và min–max 5 năm trước theo cùng vị trí trong năm (gom theo bin 10 ngày, không nội suy).
      const bin = x => Math.round(x / 10), agg = {};
      pts.forEach(p => { const y = +p[0].slice(0, 4); if (!prev5.includes(y)) return; const x = xf(p[0]); if (mode === 'lny' && (x < -60 || x > 150)) return; (agg[bin(x)] = agg[bin(x)] || []).push(p[1]); });
      const ks = Object.keys(agg).map(Number).sort((a, b) => a - b).filter(k => agg[k].length >= 3);
      const band = ks.map(k => ({x: k * 10, lo: Math.min(...agg[k]), hi: Math.max(...agg[k]), m: agg[k].reduce((a, b) => a + b, 0) / agg[k].length}));
      datasets = [
        {label: `Cao nhất 5 năm trước`, data: band.map(b => ({x: b.x, y: b.hi})), borderColor: 'transparent', backgroundColor: 'rgba(41,56,168,.08)', pointRadius: 0, fill: '+1', order: 9},
        {label: `Thấp nhất 5 năm trước`, data: band.map(b => ({x: b.x, y: b.lo})), borderColor: 'transparent', backgroundColor: 'rgba(41,56,168,.08)', pointRadius: 0, fill: false, order: 9},
        {label: `Trung bình ${prev5[0]}–${prev5.at(-1)}`, data: band.map(b => ({x: b.x, y: b.m})), borderColor: '#64748B', borderDash: [5, 4], pointRadius: 0, borderWidth: 1.5, order: 5},
        ...years.filter(y => !hidden.has(y)).map(y => { const ys = pts.filter(p => +p[0].slice(0, 4) === y).map(p => ({x: xf(p[0]), y: p[1], d: p[0]})).filter(p => mode === 'season' || (p.x >= -60 && p.x <= 150));
          const last = y === lastY; return {label: String(y), data: ys, borderColor: colorOf(y), backgroundColor: colorOf(y), borderWidth: last ? 3 : y === lastY - 1 ? 2 : 1, pointRadius: ys.map((_, i) => last && i === ys.length - 1 ? 4 : 0), order: last ? 0 : 3}; })];
      opt.scales.x = {type: 'linear', min: mode === 'season' ? 1 : -60, max: mode === 'season' ? 366 : 150, grid: {display: false}, ticks: {color: '#64748B', font: {size: 11}, stepSize: mode === 'season' ? 30.5 : 14,
        callback: v => mode === 'season' ? 'T' + Math.min(12, Math.floor((v - 1) / 30.5) + 1) : (v === 0 ? 'Tết' : (v > 0 ? '+' : '') + Math.round(v / 7) + 't')}};
    }
    opt.plugins.legend.labels.filter = it => !/nhất 5 năm/.test(it.text);
    opt.interaction = {mode: 'nearest', intersect: false};
    opt.plugins.tooltip.callbacks = {title: x => x[0].raw.d ? longLab(x[0].raw.d, s.freq, s) : (mode === 'lny' ? (x[0].raw.x >= 0 ? '+' : '') + x[0].raw.x + ' ngày quanh Tết' : 'Ngày ' + x[0].raw.x + ' của năm'),
      label: x => x.dataset.label + ': ' + nf(x.raw.y, 1) + ' ' + s.unit, ...tipFooter([s.source])};
    mk(canvas(body, 360), {type: 'line', data: {datasets}, options: opt});
  };
  if (multiYear) seg(bar, [['hist', 'Lịch sử'], ['season', 'Theo mùa'], ['lny', 'Quanh Tết']], mode, m => { mode = m; yb.hidden = m === 'hist'; draw(); });
  const yb = el('span', 'cn-years'); years.forEach(y => { const b = el('button', '', String(y)); b.type = 'button'; b.setAttribute('aria-pressed', 'true'); b.style.setProperty('--c', colorOf(y));
    b.addEventListener('click', () => { hidden.has(y) ? hidden.delete(y) : hidden.add(y); b.setAttribute('aria-pressed', String(!hidden.has(y))); draw(); }); yb.append(b); });
  if (multiYear) bar.append(yb);
  csvBtn(bar, o.key, seriesCsv([o.key]));
  draw(); return true;
}

/* Heatmap: hàng = năm, cột = kỳ trong năm (kỳ 10 ngày: 36 kỳ), màu = lệch so trung bình cùng kỳ các năm có số. */
function heatmap(host, o) {
  const s = S(o.key); if (!s || new Set(s.pts.map(p => p[0].slice(0, 4))).size < 2) return null;  // một năm thì không có trung bình cùng kỳ
  const {bar, body} = card(host, {...o, wide: true, src: s.source, last: longLab(s.pts.at(-1)[0], s.freq, s), note: o.note});
  const per = d => { const m = +d.slice(5, 7), dd = +d.slice(8, 10); return (m - 1) * 3 + (dd <= 10 ? 0 : dd <= 20 ? 1 : 2); };
  const grid = {}, years = [...new Set(s.pts.map(p => +p[0].slice(0, 4)))].sort();
  const all = new Map(s.pts);
  s.pts.forEach(p => { if (fin(p[1])) (grid[p[0].slice(0, 4)] = grid[p[0].slice(0, 4)] || {})[per(p[0])] = p; });
  const mean = Array.from({length: 36}, (_, k) => { const v = years.map(y => grid[y]?.[k]?.[1]).filter(fin); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; });
  let mode = 'dev';
  const draw = () => {
    const vals = years.flatMap(y => Array.from({length: 36}, (_, k) => { const p = grid[y]?.[k]; return p ? (mode === 'dev' ? (p[1] / mean[k] - 1) * 100 : p[1]) : null; })).filter(fin);
    const lo = Math.min(...vals), hi = Math.max(...vals), amax = Math.max(Math.abs(lo), Math.abs(hi));
    const col = v => { if (!fin(v)) return '#f3f4f7'; if (mode === 'dev') { const t = Math.min(1, Math.abs(v) / (amax || 1)); return v >= 0 ? `rgba(198,40,40,${.08 + .72 * t})` : `rgba(41,56,168,${.08 + .72 * t})`; } const t = (v - lo) / ((hi - lo) || 1); return `rgba(29,38,120,${.08 + .82 * t})`; };
    const mh = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
    let h = '<div class="cn-heat"><table><thead><tr><th></th>' + mh.map(m => `<th colspan="3">${m}</th>`).join('') + '</tr></thead><tbody>';
    years.forEach(y => { h += `<tr><th>${y}</th>`; for (let k = 0; k < 36; k++) { const p = grid[y]?.[k];
      if (!p) { h += '<td class="na"></td>'; continue; }
      const prevD = s.pts[s.pts.findIndex(q => q[0] === p[0]) - 1], yo = all.get(String(y - 1) + p[0].slice(4));
      const dv = (p[1] / mean[k] - 1) * 100, v = mode === 'dev' ? dv : p[1];
      const tip = `${longLab(p[0], s.freq)}: ${nf(p[1], 1)} ${s.unit}` + (prevD && fin(prevD[1]) ? ` · so kỳ trước ${pct((p[1] / prevD[1] - 1) * 100)}` : '') + (fin(yo) ? ` · so cùng kỳ ${pct((p[1] / yo - 1) * 100)}` : '') + ` · lệch TB cùng kỳ ${pct(dv)}`;
      h += `<td style="background:${col(v)}" title="${esc(tip)}"></td>`; } h += '</tr>'; });
    h += '</tbody></table><div class="cn-heat-leg">' + (mode === 'dev' ? '<span class="lo"></span>Thấp hơn trung bình cùng kỳ <span class="hi"></span>Cao hơn' : '<span class="lv"></span>Đậm = tồn kho cao') + '</div></div>';
    body.innerHTML = h;
  };
  seg(bar, [['dev', 'Lệch TB cùng kỳ'], ['abs', 'Mức tuyệt đối']], mode, m => { mode = m; draw(); });
  csvBtn(bar, o.key + '-heat', seriesCsv([o.key]));
  draw(); return true;
}

/* KPI nhỏ: giá trị, đơn vị, kỳ, YoY (hoặc so kỳ trước với chuỗi 10 ngày), sparkline. */
function kpis(host, list) {
  const row = el('div', 'cn-kpis kpis');  // .kpis: tab-recap.js bỏ dải tóm tắt tự sinh khi tab đã có KPI
  list.forEach(o => {
    const s = S(o.key); if (!s) return;
    const pts = s.pts.filter(p => fin(p[1])), [d, v] = pts.at(-1), yo = yoyMap(s).get(d), prev = pts.at(-2);
    const chg = o.chg === 'prev' && prev ? ['so kỳ trước', (v / prev[1] - 1) * 100] : ['so cùng kỳ', yo];
    const sp = pts.slice(-(o.n || 24)).map(p => p[1]), mn = Math.min(...sp), mx = Math.max(...sp);
    const path = sp.map((x, i) => `${(i / (sp.length - 1) * 100).toFixed(1)},${(26 - (x - mn) / ((mx - mn) || 1) * 24).toFixed(1)}`).join(' ');
    const k = el('div', 'cn-kpi', `<div class="cn-kpi-t">${esc(o.t)}</div><div class="cn-kpi-v">${nf(v, o.d ?? 1)} <small>${esc(s.unit)}</small></div>
      <div class="cn-kpi-s"><span>${esc(longLab(d, s.freq, s))}</span>${fin(chg[1]) ? `<b class="${chg[1] >= 0 ? 'up' : 'dn'}">${pct(chg[1])}</b> ${chg[0]}` : ''}</div>
      <svg viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><polyline points="${path}" fill="none" stroke="${NAVY}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>
      <div class="cn-kpi-src">${esc(s.source)}</div>`);
    row.append(k);
  });
  if (row.children.length) host.append(row);
}

/* ---------- bố cục ---------- */
const FLOW = [['in', 'Đầu vào'], ['prod', 'Sản xuất'], ['inv', 'Tồn kho'], ['dem', 'Đầu ra · nội địa'], ['trade', 'Đầu ra · thương mại']];
function section(root, id, num, title) {
  const sec = el('section', 'cn-sec'); sec.id = 'cn-' + id;
  sec.append(el('div', 'cn-sec-h', `<span>${num}</span><h2>${esc(title)}</h2>`));
  const g = el('div', 'cn-grid'); sec.append(g); root.append(sec); return g;
}
const drop = g => { if (!g.children.length) g.closest('.cn-sec').remove(); };

function build(host) {
  if (host.dataset.built) { charts.forEach(c => c.resize()); return; }
  D = window.STEEL_CN; if (!D || !window.Chart) return;
  host.dataset.built = '1';
  const root = el('div', 'cn-wrap'); host.append(root);
  // Thanh dòng ngành: bấm để cuộn tới nhóm dữ liệu (không hàm ý mọi hàng hóa đi tuần tự qua các bước).
  const flow = el('nav', 'cn-flow'); flow.setAttribute('aria-label', 'Nhóm dữ liệu');
  FLOW.forEach(([k, t], i) => { const b = el('button', '', `<span>${String(i + 2).padStart(2, '0')}</span>${esc(t)}`); b.type = 'button'; b.dataset.k = k;
    b.addEventListener('click', () => $('#cn-' + k)?.scrollIntoView({behavior: 'smooth', block: 'start'})); flow.append(b); });
  root.append(flow);
  injectPrices();
  const SP = SPECS;
  // 01 Tổng quan
  let g = section(root, 'ov', '01', 'Trung Quốc so với thế giới');
  kpis(g, SP.kpis || []);
  (SP.ov || []).forEach(o => draw(g, o)); drop(g);
  [['in', '02', 'Đầu vào · nguyên liệu'], ['prod', '03', 'Sản xuất'], ['inv', '04', 'Tồn kho'], ['dem', '05', 'Đầu ra · nhu cầu nội địa (bất động sản, hạ tầng)'], ['trade', '06', 'Đầu ra · thương mại (xuất nhập khẩu)']].forEach(([k, n, t]) => {
    const gg = section(root, k, n, t); (SP[k] || []).forEach(o => draw(gg, o)); drop(gg);
  });
  // Ẩn mắt xích không còn section.
  [...flow.children].forEach(b => { if (!$('#cn-' + b.dataset.k)) b.remove(); });
  // Hàng lẻ: card cuối chiếm cả hàng để không để trống nửa hàng.
  root.querySelectorAll('.cn-grid').forEach(gr => { const cs = [...gr.children].filter(c => c.matches('.cn-card') && !c.matches('.cn-wide')); let run = 0;
    [...gr.children].forEach(c => { if (c.matches('.cn-wide,.cn-kpis')) { if (run % 2) c.previousElementSibling?.classList.add('cn-wide'); run = 0; } else run++; });
    if (run % 2) { const last = [...gr.children].reverse().find(c => c.matches('.cn-card')); last?.classList.add('cn-wide'); } });
}
/* Giá nguyên liệu: dùng chuỗi tháng đã có trên trang Thép (window.STEEL_PUBLIC, WiData), không tải lại. */
function injectPrices() {
  const c = window.STEEL_PUBLIC?.blocks?.commodity?.series || {};
  [['px_ore', 'iron_ore_cny', 'Quặng sắt giao ngay'], ['px_coke', 'coke', 'Than cốc'], ['px_scrap', 'scrap', 'Thép phế']].forEach(([k, src, name]) => {
    const r = c[src]; if (!r?.records?.length || D.series[k]) return;
    D.series[k] = {name, unit: r.unit || 'CNY/tấn', freq: 'D', source: 'WiData', status: 'actual', pts: r.records.filter(x => fin(x.value)).map(x => [x.date.slice(0, 10), x.value])};
  });
}
const SPECS = {
  kpis: [{key: 'cn_crude', t: 'Sản lượng thép thô (NBS)', d: 1}, {key: 'cisa_crude_daily', t: 'Thép thô bình quân ngày (CISA)', chg: 'prev', d: 0, n: 36}, {key: 'cisa_inv', t: 'Tồn kho thép tại nhà máy (CISA)', chg: 'prev', d: 2, n: 36},
    {key: 'gacc_exp', t: 'Xuất khẩu thép thành phẩm', d: 2}, {key: 'gacc_ore', t: 'Nhập khẩu quặng sắt', d: 1}, {key: 'pmi', t: 'PMI sản xuất', d: 1}],
  ov: [
    {kind: 'world', cn: 'ws_cn_crude', world: 'ws_world_crude', title: 'Sản lượng thép thô Trung Quốc và thế giới', wide: true, id: 'th-cn-01',
     note: 'worldsteel, khoảng 70 nước báo cáo. Trung Quốc không có số riêng tháng 1 trên worldsteel; chế độ Năm cộng các tháng cả hai chuỗi cùng có số (T2–T12), năm thiếu tháng khác thì bỏ.'}],
  in: [
    {kind: 'barYoy', key: 'gacc_ore', title: 'Nhập khẩu quặng sắt và tinh quặng (khối lượng)', id: 'th-cn-17'},
    {kind: 'barYoy', key: 'gacc_coal', title: 'Nhập khẩu than đá và than non (khối lượng)', id: 'th-cn-18', note: 'Hải quan Trung Quốc gộp than nhiệt và than luyện cốc trong nhóm này; không tách được than luyện cốc.'},
    {kind: 'lines', keys: ['gacc_ore_px', 'gacc_coal_px'], labels: ['Quặng sắt nhập khẩu', 'Than nhập khẩu'], unit: 'USD/tấn', title: 'Đơn giá nhập khẩu bình quân: quặng sắt, than', id: 'th-cn-19', years: 3},
    {kind: 'barYoy', key: 'cn_ore_scrap_val', title: 'Giá trị nhập khẩu quặng kim loại và phế liệu', id: 'th-cn-10'},
    {kind: 'stacked', keys: ['ore_from_australia', 'ore_from_brazil', 'ore_from_nam_phi', 'ore_from_canada', 'ore_from_pêru', 'ore_from_ấn_độ'], area: true, title: 'Nguồn nhập khẩu quặng sắt theo nước (giá trị, HS 2601)', id: 'th-cn-11',
     note: 'Sáu nước cung cấp lớn nhất năm 2025 theo giá trị; không có nhóm còn lại vì nguồn chỉ có số theo từng đối tác. Cơ cấu % tính trên tổng sáu nước.'},
    {kind: 'barYoy', key: 'cn_coal_val', title: 'Giá trị nhập khẩu than', id: 'th-cn-12'},
    {kind: 'stacked', keys: ['coal_from_nga', 'coal_from_australia', 'coal_from_mông_cổ', 'coal_from_indonesia', 'coal_from_canada'], area: true, title: 'Nguồn nhập khẩu than theo nước (giá trị, HS 2701)', id: 'th-cn-13',
     note: 'HS 2701 gồm cả than nhiệt và than luyện cốc. Australia trống 12/2020–02/2023 trong nguồn. Cơ cấu % chỉ tính tháng có đủ số cả năm nước.'},
    {kind: 'barYoy', key: 'cn_ore', title: 'Sản lượng quặng sắt thô nội địa', id: 'th-cn-14'},
    {kind: 'barYoy', key: 'cn_coke', title: 'Sản lượng than cốc', id: 'th-cn-15'},
    {kind: 'lines', keys: ['px_ore', 'px_coke', 'px_scrap'], title: 'Giá quặng sắt, than cốc, thép phế tại Trung Quốc', unit: 'CNY/tấn', id: 'th-cn-16', years: 3, gaps: false,
      note: 'Quặng và than cốc tính bằng CNY/tấn, thép phế bằng USD/tấn (đơn vị từng đường ở tooltip). Chuỗi "Than cốc" ở đây khác chuỗi "Than luyện cốc" (Wi 203131) ở chart Giá nguyên liệu đầu vào (Bức tranh ngành, Toàn ngành): số lệch khoảng 17-22%, chưa chốt chuỗi.'}],
  prod: [
    {kind: 'barYoy', key: 'cn_crude', title: 'Sản lượng thép thô', id: 'th-cn-20'},
    {kind: 'barYoy', key: 'cn_pig', title: 'Sản lượng gang', id: 'th-cn-21'},
    {kind: 'barYoy', key: 'cn_rolled', title: 'Sản lượng thép thành phẩm', id: 'th-cn-22'},
    {kind: 'seasonal', key: 'cisa_crude_daily', title: 'Sản lượng thép thô bình quân ngày, doanh nghiệp trọng điểm CISA', id: 'th-cn-23'},
    {kind: 'seasonal', key: 'cisa_pig_daily', title: 'Sản lượng gang bình quân ngày, doanh nghiệp trọng điểm CISA', id: 'th-cn-24'},
    {kind: 'barYoy', key: 'cn_rebar', title: 'Sản lượng thép thanh vằn (thép xây dựng)', id: 'th-cn-25'},
    {kind: 'barYoy', key: 'cn_wire', title: 'Sản lượng thép dây', id: 'th-cn-26'},
    {kind: 'barYoy', key: 'cn_strip', title: 'Sản lượng thép băng khổ vừa', id: 'th-cn-27'},
    {kind: 'barYoy', key: 'cn_crc', title: 'Sản lượng thép tấm cán nguội', id: 'th-cn-28'},
    {kind: 'barYoy', key: 'cn_pipe', title: 'Sản lượng ống thép hàn', id: 'th-cn-29'}],
  inv: [
    {kind: 'seasonal', key: 'cisa_inv', title: 'Tồn kho thép tại doanh nghiệp trọng điểm CISA', id: 'th-cn-30'},
    {kind: 'heatmap', key: 'cisa_inv', title: 'Tồn kho thép CISA theo kỳ 10 ngày', id: 'th-cn-31', note: 'Mỗi ô là một kỳ 10 ngày (36 kỳ/năm). Màu: lệch so với trung bình cùng kỳ của các năm có số, hoặc mức tuyệt đối. Rê chuột vào ô để xem giá trị, so kỳ trước, so cùng kỳ.'}],
  dem: [
    {kind: 'lines', keys: ['re_start_yoy', 're_uc_yoy', 're_comp_yoy'], labels: ['Khởi công', 'Đang xây dựng', 'Hoàn công'], unit: '%', title: 'Diện tích nhà: khởi công, đang xây, hoàn công (lũy kế, so cùng kỳ)', id: 'th-cn-40', years: 10},
    {kind: 'lines', keys: ['re_inv_yoy', 'infra_yoy'], labels: ['Đầu tư bất động sản', 'Đầu tư hạ tầng công cộng'], unit: '%', title: 'Đầu tư bất động sản và hạ tầng (lũy kế, so cùng kỳ)', id: 'th-cn-41', years: 10},
    {kind: 'barYoy', key: 're_start', title: 'Diện tích nhà khởi công, lũy kế từ đầu năm', id: 'th-cn-42', note: 'Số lũy kế từ đầu năm (không phải phát sinh riêng từng tháng); so cùng kỳ là lũy kế so lũy kế.'},
    {kind: 'barYoy', key: 'cn_cement', title: 'Sản lượng xi măng', id: 'th-cn-43'},
    {kind: 'lines', keys: ['cn_crude_yoy', 'iip_yoy', 'auto_iip_yoy'], labels: ['Thép thô', 'Sản xuất công nghiệp', 'Sản xuất ô tô'], unit: '%', title: 'Thép thô, sản xuất công nghiệp và ô tô (so cùng kỳ)', id: 'th-cn-44', years: 5},
    {kind: 'barYoy', key: 'cn_auto', title: 'Sản lượng xe cơ giới', id: 'th-cn-45'},
    {kind: 'lines', keys: ['pmi'], unit: 'điểm', title: 'PMI sản xuất (NBS)', id: 'th-cn-46', years: 5}],
  trade: [
    {kind: 'barYoy', key: 'gacc_exp', title: 'Xuất khẩu thép thành phẩm (khối lượng)', id: 'th-cn-58'},
    {kind: 'barYoy', key: 'gacc_imp', title: 'Nhập khẩu thép thành phẩm (khối lượng)', id: 'th-cn-59'},
    {kind: 'barYoy', key: 'gacc_net', title: 'Xuất khẩu ròng thép thành phẩm (khối lượng)', id: 'th-cn-60', noYoy: true},
    {kind: 'lines', keys: ['gacc_exp_px', 'gacc_imp_px'], labels: ['Xuất khẩu', 'Nhập khẩu'], unit: 'USD/tấn', title: 'Đơn giá bình quân thép thành phẩm xuất, nhập khẩu', id: 'th-cn-61', years: 3},
    {kind: 'stacked', keys: ['gacc_exp_flat', 'gacc_exp_bar', 'gacc_exp_sec', 'gacc_exp_wire'], title: 'Xuất khẩu theo nhóm sản phẩm (khối lượng)', id: 'th-cn-62',
     note: 'Bốn nhóm hải quan Trung Quốc công bố trong bảng hàng hóa chủ yếu; tổng bốn nhóm nhỏ hơn tổng thép thành phẩm vì còn nhóm khác (ống, thép không gỉ…) không công bố riêng.'},
    {kind: 'barYoy', key: 'gacc_coke_exp', title: 'Xuất khẩu than cốc (khối lượng)', id: 'th-cn-63'},
    {kind: 'barYoy', key: 'cn_exp_val', title: 'Giá trị xuất khẩu sắt thép của Trung Quốc', id: 'th-cn-50'},
    {kind: 'barYoy', key: 'cn_imp_val', title: 'Giá trị nhập khẩu sắt thép của Trung Quốc', id: 'th-cn-51'},
    {kind: 'barYoy', key: 'cn_net_val', title: 'Xuất khẩu ròng sắt thép (giá trị)', id: 'th-cn-52', noYoy: true},
    {kind: 'rank', key: 'rank_7208', title: 'Thị trường nhập thép cán nóng dạng phẳng (HS 7208) từ Trung Quốc', id: 'th-cn-53'},
    {kind: 'rank', key: 'rank_7210', title: 'Thị trường nhập thép phủ, mạ (HS 7210) từ Trung Quốc', id: 'th-cn-54'},
    {kind: 'stacked', keys: ['cn2vn_7208', 'cn2vn_7209', 'cn2vn_7210', 'cn2vn_7213', 'cn2vn_7214', 'cn2vn_7207'], title: 'Trung Quốc xuất sang Việt Nam theo sản phẩm (giá trị)', id: 'th-cn-55', wide: true,
     note: 'Số Trung Quốc báo cáo. HS 7208 gồm mọi thép cán nóng dạng phẳng không hợp kim, không chỉ HRC dạng cuộn. Cơ cấu % chỉ tính tháng có đủ số mọi nhóm.'},
    {kind: 'barYoy', key: 'vn_imp_cn', title: 'Việt Nam nhập khẩu sắt thép từ Trung Quốc (số Việt Nam)', id: 'th-cn-56'},
    {kind: 'lines', keys: ['vn_share_cn'], unit: '%', title: 'Tỷ trọng Trung Quốc trong nhập khẩu sắt thép của Việt Nam', id: 'th-cn-57', years: 10}]
};
const KIND = {barYoy, lines, stacked, rank: rankBars, world: worldShare, multiples, seasonal, heatmap};
function draw(g, o) { try { KIND[o.kind]?.(g, o); } catch (e) { console.warn('steel-china', o.title, e); } }

window.SteelChina = {build, kit: {
  el, esc, fin, nf, pct, lab, longLab, toDate, cutRange, yoyMap, RANGES, PAL, C: {NAVY, BLUE, TEAL, GOLD, PLUM, GREY, GREEN, RED},
  S, R, card, seg, csvBtn, seriesCsv, canvas, baseOpts, mk, tipFooter, kpis, KIND, draw,
  add: (series = {}, ranks = {}) => { Object.assign(REG.series, series); Object.assign(REG.ranks, ranks); },
  section: (root, id, num, title) => { const g = section(root, id, num, title); g.closest('.cn-sec').id = id; return g; }, drop}};
})();
