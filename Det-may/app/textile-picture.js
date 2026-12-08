/* Dệt may · Bức tranh ngành: chart gộp và chart dẫn xuất từ dữ liệu đã có (08/12/2026, rà soát tinh gọn tab).
   Cùng bộ giao diện SVG với textile-export.js / textile-fdi.js (lớp .txf-*, tooltip showTip), phép tính ở textile-picture-calc.js.
   - dm-42 #txAnnual  1.1 Kim ngạch xuất khẩu hàng dệt, may: Tháng / Quý / Năm / Lũy kế; cột kim ngạch + đường so cùng kỳ.
                      Tháng: Hải quan qua window.TEXTILE_PUBLIC (exp_textile, 2019→). Năm: window.TEXTILE_EXPORT (2010–2025, dài hơn)
                      — năm cộng từ tháng khớp số năm 2019–2025 (đối chiếu trong tests/textile-picture.test.cjs). Thay dm-04.
   - dm-53 #txSeason  1.2 Mùa vụ: tháng 1–12, mỗi đường một năm, năm mới nhất màu chính.
   - dm-54 #txFdiContrib 1.4 Đóng góp của khối FDI và trong nước vào tăng trưởng (điểm %), từ window.TEXTILE_FDI_EXPORT;
                      chỉ năm mà FDI + trong nước khớp tổng.
   - dm-55 #txMkt     4.7 Xuất khẩu theo thị trường: Tháng / Quý / Năm / Lũy kế × Kim ngạch / Tỷ trọng / So cùng kỳ / Đóng góp,
                      chọn một thị trường. Tháng–quý–lũy kế: 4 thị trường có chuỗi tháng (Mỹ, Nhật, Hàn, Trung Quốc) + còn lại;
                      Năm: 6 thị trường lớn nhất năm cuối trong TEXTILE_EXPORT (2015–2025) + còn lại. Thay dm-05, dm-22, dm-23, dm-43.
   Chỉ mô tả dữ liệu, không nhận định. Thiếu số: bỏ trống, không nối đường qua khoảng trống. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'textile') return;
const C = window.TX_PIC_CALC, PUB = window.TEXTILE_PUBLIC?.blocks?.macro?.series || {}, EXP = window.TEXTILE_EXPORT, FDI = window.TEXTILE_FDI_EXPORT;
if (!C) return;

const NS = 'http://www.w3.org/2000/svg';
const NAVY = '#315C91', ORANGE = '#E07B24', DOM = '#9ABEDB', INK = '#1D2433';
const MKT_COLORS = ['#315C91', '#D99A35', '#4FA3A5', '#C2453A', '#8E6BB8', '#7FA650'], REST = '#B9C0CF';
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const bn = v => fin(v) ? v / 1000 : null;  // triệu → tỷ USD
const make = (tag, c, html) => { const n = document.createElement(tag); if (c) n.className = c; if (html != null) n.innerHTML = html; return n; };
const svgEl = (tag, a, text) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (text != null) n.textContent = text; return n; };
const tipOn = (e, title, rows) => typeof showTip === 'function' && showTip(e, title, rows);
const tipMove = e => typeof moveTip === 'function' && moveTip(e);
const tipOff = () => typeof hideTip === 'function' && hideTip();
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
function hover(node, fn) {
  node.addEventListener('pointerenter', e => fn(e)); node.addEventListener('pointermove', tipMove); node.addEventListener('pointerleave', tipOff);
  node.addEventListener('focus', () => { const b = node.getBoundingClientRect(); fn({clientX: b.left + b.width / 2, clientY: b.top + 30}); });
  node.addEventListener('blur', tipOff);
}
function seg(label, list, get, set) {
  const g = make('div', 'txf-seg'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label);
  const sync = () => g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.k === get())));
  list.forEach(([k, t]) => { const b = make('button', '', t); b.type = 'button'; b.dataset.k = k;
    b.addEventListener('click', () => { set(k); sync(); }); g.append(b); });
  g.sync = sync; sync();
  return g;
}
function select(label, opts, get, set) {
  const s = make('select', 'txp-sel'); s.setAttribute('aria-label', label);
  s.fill = list => { s.replaceChildren(...list.map(([k, t]) => new Option(t, k))); s.value = list.some(([k]) => k === get()) ? get() : list[0][0]; };
  s.fill(opts); s.addEventListener('change', () => set(s.value));
  return s;
}
function niceStep(span, n) { const raw = (span || 1) / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), k = raw / mag; return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 2.5 ? 2.5 : k <= 5 ? 5 : 10) * mag; }
function scale(lo, hi, zero = true, ticks = 4) {
  if (zero) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
  if (lo === hi) { hi = lo + 1; }
  const step = niceStep((hi - lo) * 1.08, ticks);
  return {min: Math.floor(lo / step) * step, max: Math.ceil(hi * (hi > 0 ? 1.04 : 1) / step) * step, step};
}
function sizer(plot, draw) {
  let lastW = -1;
  const redraw = () => { const w = Math.round(plot.clientWidth); if (w > 0 && Math.abs(w - lastW) > 8) { lastW = w; draw(); } };
  draw();
  if (window.ResizeObserver) new ResizeObserver(redraw).observe(plot); else window.addEventListener('resize', redraw);
}
const dec = step => step < 0.1 ? 2 : step < 1 ? 1 : 0;

/* ---------- Khung vẽ chung: trục, nhãn kỳ thưa theo bề rộng ---------- */
function frame(plot, {cats, yL, yR, unitL, unitR, aria, fmtL, fmtR}) {
  const W = Math.max(300, Math.round(plot.clientWidth) || 900), narrow = W < 560, H = narrow ? 290 : 330;
  const padL = 44, padR = yR ? 46 : 12, padT = 22, padB = 28, pw = W - padL - padR, ph = H - padT - padB;
  const n = cats.length, band = pw / Math.max(1, n);
  const svg = svgEl('svg', {viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, class: 'chartsvg txf-svg', role: 'img', 'aria-label': aria});
  const Y = s => v => padT + ph - (v - s.min) / (s.max - s.min) * ph;
  const yl = Y(yL), yr = yR ? Y(yR) : null;
  for (let v = yL.min; v <= yL.max + 1e-9; v += yL.step) {
    svg.append(svgEl('line', {x1: padL, x2: W - padR, y1: yl(v), y2: yl(v), class: Math.abs(v) < 1e-9 ? 'txf-axis' : 'txf-grid'}));
    svg.append(svgEl('text', {x: padL - 6, y: yl(v) + 3.5, 'text-anchor': 'end', class: 'txf-tick'}, (fmtL || (x => nf(x, dec(yL.step))))(v)));
  }
  if (yR) for (let v = yR.min; v <= yR.max + 1e-9; v += yR.step) svg.append(svgEl('text', {x: W - padR + 6, y: yr(v) + 3.5, class: 'txf-tick'}, (fmtR || (x => `${x > 0 ? '+' : ''}${nf(x, 0)}%`))(v)));
  if (unitL) svg.append(svgEl('text', {x: 2, y: 11, class: 'txf-unit'}, unitL));
  if (unitR) svg.append(svgEl('text', {x: W - 2, y: 11, 'text-anchor': 'end', class: 'txf-unit'}, unitR));
  const every = Math.max(1, Math.ceil(n / Math.max(4, Math.floor(pw / (narrow ? 46 : 58)))));
  cats.forEach((c, i) => { if (i % every && i !== n - 1) return; if (i !== n - 1 && n - 1 - i < every && (n - 1) % every) return;
    svg.append(svgEl('text', {x: padL + band * (i + .5), y: H - 9, 'text-anchor': 'middle', class: 'txf-cat'}, c)); });
  const cx = i => padL + band * (i + .5);
  const hit = (i, fn) => { const r = svgEl('rect', {x: padL + band * i, y: padT, width: band, height: ph, fill: 'transparent', class: 'hitband', tabindex: '0', 'aria-label': cats[i]}); hover(r, fn); return r; };
  return {svg, W, H, band, cx, yl, yr, hit, padL, padR};
}
function path(pts) {
  let d = '', pen = false;
  pts.forEach(p => { if (!p) { pen = false; return; } d += `${pen ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; pen = true; });
  return d;
}
// Cột (+ đường trục phải: mặc định so cùng kỳ %, hoặc rKey/unitR/fmtR khác, vd đơn giá). rows: [{label, value, yoy}]; value đã đổi đơn vị.
function drawCombo(plot, {rows, unit, d, aria, tip, color = NAVY, labels = true, rKey = 'yoy', unitR = '%', fmtR = null, rZero = true}) {
  const vals = rows.map(r => r.value).filter(fin), ys = rows.map(r => r[rKey]).filter(fin);
  const yL = scale(Math.min(0, ...vals), Math.max(...vals, 0) * 1.1, true);
  const yR0 = rZero ? scale(Math.min(0, ...ys), Math.max(0, ...ys), true) : scale(Math.min(...ys), Math.max(...ys), false);
  const yR = rZero ? {...yR0, max: yR0.max + (yR0.max - yR0.min) * 0.45} : yR0;  // chừa phần trên cho nhãn cột
  const f = frame(plot, {cats: rows.map(r => r.label), yL, yR: ys.length ? yR : null, unitL: unit, unitR: ys.length ? unitR : '', aria, fmtR: fmtR || (rKey === 'yoy' ? null : (x => nf(x, dec(yR.step))))});
  const bw = Math.min(46, f.band * 0.66), showV = labels && f.band >= 30;
  rows.forEach((r, i) => {
    if (!fin(r.value)) return;
    const y1 = f.yl(Math.max(0, r.value)), y0 = f.yl(Math.min(0, r.value));
    f.svg.append(svgEl('rect', {x: f.cx(i) - bw / 2, y: y1, width: bw, height: Math.max(0.5, y0 - y1), rx: 2, fill: color, opacity: r.partial ? 0.55 : 1}));
    if (showV || i === rows.length - 1) f.svg.append(svgEl('text', {x: f.cx(i), y: y1 - 6, 'text-anchor': 'middle', class: 'txf-bar-v'}, nf(r.value, d)));
  });
  if (ys.length) {
    if (rZero) f.svg.append(svgEl('line', {x1: f.padL, x2: f.W - f.padR, y1: f.yr(0), y2: f.yr(0), class: 'txf-zero'}));
    const pts = rows.map((r, i) => fin(r[rKey]) ? [f.cx(i), f.yr(r[rKey])] : null);
    f.svg.append(svgEl('path', {d: path(pts), fill: 'none', stroke: ORANGE, 'stroke-width': 2, 'stroke-linejoin': 'round'}));
    if (f.band >= 9) pts.forEach(p => p && f.svg.append(svgEl('circle', {cx: p[0], cy: p[1], r: 3, fill: ORANGE, class: 'txf-mk'})));
  }
  rows.forEach((r, i) => f.svg.append(f.hit(i, e => tip(e, r))));
  plot.replaceChildren(f.svg);
}
// Cột chồng (giá trị hoặc 100%). series: [{name, color, values}]; null ở kỳ nào thì cả cột kỳ đó bỏ trống.
function drawStack(plot, {cats, series, pct, unit, d, aria, tip}) {
  const tot = cats.map((_, i) => series.every(s => fin(s.values[i])) ? series.reduce((a, s) => a + s.values[i], 0) : null);
  const yL = pct ? {min: 0, max: 100, step: 25} : scale(0, Math.max(...tot.filter(fin)), true);
  const f = frame(plot, {cats, yL, unitL: pct ? '%' : unit, aria, fmtL: pct ? (v => `${v}%`) : null});
  const bw = Math.min(40, f.band * 0.72);
  cats.forEach((_, i) => {
    if (!fin(tot[i])) return;
    let acc = 0;
    series.forEach(s => { const v = pct ? s.values[i] / tot[i] * 100 : s.values[i]; const y0 = f.yl(acc), y1 = f.yl(acc + v); acc += v;
      f.svg.append(svgEl('rect', {x: f.cx(i) - bw / 2, y: y1, width: bw, height: Math.max(0, y0 - y1), fill: s.color})); });
  });
  cats.forEach((c, i) => f.svg.append(f.hit(i, e => tip(e, i, tot[i]))));
  plot.replaceChildren(f.svg);
}
// Nhiều đường. series: [{name, color, values, width, opacity}]
function drawLines(plot, {cats, series, unit, d, aria, tip, zero = true, fmtL}) {
  const all = series.flatMap(s => s.values.filter(fin));
  const yL = scale(Math.min(...all), Math.max(...all), zero);
  const f = frame(plot, {cats, yL, unitL: unit, aria, fmtL});
  if (yL.min < 0 && yL.max > 0) f.svg.append(svgEl('line', {x1: f.padL, x2: f.W - f.padR, y1: f.yl(0), y2: f.yl(0), class: 'txf-axis'}));
  series.forEach(s => {
    const pts = s.values.map((v, i) => fin(v) ? [f.cx(i), f.yl(v)] : null);
    f.svg.append(svgEl('path', {d: path(pts), fill: 'none', stroke: s.color, 'stroke-width': s.width || 2, opacity: s.opacity ?? 1, 'stroke-linejoin': 'round'}));
    if (s.dots !== false && f.band >= 14) pts.forEach(p => p && f.svg.append(svgEl('circle', {cx: p[0], cy: p[1], r: (s.width || 2) + 0.8, fill: s.color, opacity: s.opacity ?? 1, class: 'txf-mk'})));
  });
  cats.forEach((c, i) => f.svg.append(f.hit(i, e => tip(e, i))));
  plot.replaceChildren(f.svg);
}
// Cột chồng hai chiều (đóng góp, điểm %): dương chồng lên trên 0, âm chồng xuống dưới; chấm = tổng.
function drawDiverge(plot, {cats, series, total, aria, tip}) {
  const pos = cats.map((_, i) => series.reduce((a, s) => a + Math.max(0, s.values[i] ?? 0), 0));
  const neg = cats.map((_, i) => series.reduce((a, s) => a + Math.min(0, s.values[i] ?? 0), 0));
  const yL = scale(Math.min(...neg, ...total.filter(fin)), Math.max(...pos, ...total.filter(fin)), true);
  const f = frame(plot, {cats, yL, unitL: 'điểm %', aria, fmtL: v => `${v > 0 ? '+' : ''}${nf(v, dec(yL.step))}`});
  const bw = Math.min(40, f.band * 0.66);
  cats.forEach((_, i) => {
    if (!series.every(s => fin(s.values[i]))) return;
    let up = 0, dn = 0;
    series.forEach(s => { const v = s.values[i]; const a = v >= 0 ? up : dn, b = a + v; if (v >= 0) up = b; else dn = b;
      const y0 = f.yl(a), y1 = f.yl(b); f.svg.append(svgEl('rect', {x: f.cx(i) - bw / 2, y: Math.min(y0, y1), width: bw, height: Math.max(0.5, Math.abs(y1 - y0)), fill: s.color})); });
    if (fin(total[i])) f.svg.append(svgEl('circle', {cx: f.cx(i), cy: f.yl(total[i]), r: 4, fill: INK, stroke: '#fff', 'stroke-width': 1.5}));
  });
  cats.forEach((c, i) => f.svg.append(f.hit(i, e => tip(e, i))));
  plot.replaceChildren(f.svg);
}

function legendHtml(items) { return items.map(([name, color, kind]) => `<span class="li"><span class="${kind === 'line' ? 'ln' : 'dot'}" style="background:${color}"></span>${esc(name)}</span>`).join(''); }
function setSub(card, text) { const s = card?.querySelector('.chart-sub'); if (s) s.textContent = text; }
function srcLine(card, html) { if (!card) return; card.querySelector(':scope > .pw-src.txp-src')?.remove(); const n = make('div', 'pw-src txp-src', html); card.append(n); card.dataset.refreshStatus = 'loaded'; }
const link = (name, url) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a>` : esc(name);
const CUSTOMS = ['Cục Hải quan', 'https://www.customs.gov.vn/index.jsp?pageId=4&cid=1294'];
const FREQ = [['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm'], ['ytd', 'Lũy kế']];
const FREQ_NAME = {m: 'tháng', q: 'quý', y: 'năm', ytd: 'lũy kế từ đầu năm'};
const RANGES = {m: [['24', '24 tháng'], ['60', '5 năm'], ['all', 'Tất cả']], q: [['12', '12 quý'], ['20', '20 quý'], ['all', 'Tất cả']],
  y: [['5', '5 năm'], ['10', '10 năm'], ['all', 'Tất cả']], ytd: [['5', '5 năm'], ['all', 'Tất cả']]};
const cut = (arr, r) => r === 'all' ? arr : arr.slice(-Number(r));
const vsName = f => f === 'y' ? 'so với năm trước' : 'so với cùng kỳ';

/* ---------- 1.1 Kim ngạch xuất khẩu hàng dệt, may (dm-42) ---------- */
const TOTAL = C.monthMap(PUB.exp_textile?.records);
const ROUNDED = new Set(Object.keys(EXP?.notes || {}).flatMap(k => { const m = k.match(/^(\d{4})-(\d{4})$/); return m ? Array.from({length: m[2] - m[1] + 1}, (_, i) => +m[1] + i) : []; }));
function totalRows(freq) {
  if (freq === 'y') return C.mergeAnnual(EXP?.annual, C.aggregate(TOTAL, 'y').filter(r => fin(r.value))).rows;
  return C.aggregate(TOTAL, freq);
}
(function exportTotal() {
  const host = document.getElementById('txAnnual'); if (!host || (!TOTAL.size && !EXP)) return;
  const card = host.closest('.card');
  const st = {freq: TOTAL.size ? 'm' : 'y', range: 'all'};
  st.range = RANGES[st.freq][0][0];
  const legend = make('div', 'txf-legend', legendHtml([['Kim ngạch (tỷ USD)', NAVY], ['So với cùng kỳ (trục phải)', ORANGE, 'line']]));
  const plot = make('div', 'txf-plot'), bar = make('div', 'txf-bar');
  let rangeSeg = null;
  const mountRange = () => { const r = seg('Khoảng thời gian', RANGES[st.freq], () => st.range, k => { st.range = k; draw(); }); rangeSeg ? rangeSeg.replaceWith(r) : bar.append(r); rangeSeg = r; };
  const freqSeg = seg('Tần suất', TOTAL.size ? FREQ : [['y', 'Năm']], () => st.freq, k => { st.freq = k; st.range = RANGES[k][0][0]; mountRange(); draw(); });
  bar.append(freqSeg, make('span', 'txf-gap')); mountRange();
  host.replaceChildren(bar, plot, legend);
  function draw() {
    const all = totalRows(st.freq).filter((r, i, a) => fin(r.value) || a.slice(i).some(x => fin(x.value)));
    const rows = cut(all.filter((r, i, a) => i >= a.findIndex(x => fin(x.value))), st.range).map(r => ({...r, value: bn(r.value), prevBn: bn(r.prev)}));
    const first = rows.find(r => fin(r.value)), last = [...rows].reverse().find(r => fin(r.value));
    setSub(card, `Việt Nam · ${FREQ_NAME[st.freq]} · ${first?.label || ''}–${last?.label || ''} · tỷ USD`);
    drawCombo(plot, {rows, unit: 'tỷ USD', d: st.freq === 'm' ? 2 : st.freq === 'q' ? 1 : 1, labels: st.freq !== 'm',
      aria: `Kim ngạch xuất khẩu hàng dệt, may theo ${FREQ_NAME[st.freq]}, tỷ USD, và tăng trưởng ${vsName(st.freq)}`,
      tip: (e, r) => {
        const rows2 = [{label: 'Kim ngạch', value: `${nf(r.value, 2)} tỷ USD`, color: NAVY}];
        if (fin(r.yoy)) rows2.push({label: `Tăng trưởng ${vsName(st.freq)}`, value: `${sg(r.yoy, 1)}%`, color: ORANGE});
        if (fin(r.prevBn)) rows2.push({label: st.freq === 'y' ? 'Năm trước' : 'Cùng kỳ năm trước', value: `${nf(r.prevBn, 2)} tỷ USD`});
        if (st.freq === 'y' && ROUNDED.has(+r.key)) rows2.push({label: 'Ghi chú', value: 'số làm tròn'});
        if (st.freq === 'ytd') rows2.push({label: 'Phạm vi', value: `tháng 1–${r.months}`});
        tipOn(e, st.freq === 'y' ? `Năm ${r.label}` : r.label, rows2);
      }});
    const mLast = C.span(TOTAL)?.last;
    srcLine(card, `Nguồn: ${link(...CUSTOMS)} (tháng, đến ${mLast ? `T${+mLast.slice(5, 7)}/${mLast.slice(0, 4)}` : ''}); năm 2010–2018 tổng hợp qua ${(EXP?.sources || []).slice(1, 3).map(s => link(s.name, s.url)).join(', ')} · Nhóm “Hàng dệt, may”${st.freq === 'y' ? ' · 2010–2013 làm tròn' : ''} · Quý, năm, lũy kế chỉ tính khi đủ tháng`);
  }
  sizer(plot, draw);
})();

/* ---------- 1.2 Mùa vụ xuất khẩu (dm-53) ---------- */
(function season() {
  const host = document.getElementById('txSeason'); if (!host || !TOTAL.size) return;
  const card = host.closest('.card'), S = C.seasonal(TOTAL), years = Object.keys(S).map(Number).sort((a, b) => a - b), cur = years.at(-1);
  const st = {n: '5'};
  const plot = make('div', 'txf-plot'), bar = make('div', 'txf-bar'), legend = make('div', 'txf-legend');
  bar.append(seg('Số năm', [['3', '3 năm'], ['5', '5 năm'], ['all', 'Tất cả']], () => st.n, k => { st.n = k; draw(); }));
  host.replaceChildren(bar, plot, legend);
  const GREYS = ['#A7B0C2', '#8E98AE', '#7A859C', '#B9C0CF', '#C9CEDB', '#9AA3B5', '#B0B7C6'];
  function draw() {
    const ys = st.n === 'all' ? years : years.slice(-Number(st.n));
    const series = ys.map((y, i) => ({name: String(y), values: S[y].map(bn), color: y === cur ? NAVY : y === cur - 1 ? ORANGE : GREYS[i % GREYS.length], width: y === cur ? 3 : y === cur - 1 ? 2 : 1.5, opacity: y >= cur - 1 ? 1 : 0.85}));
    setSub(card, `Việt Nam · tháng · ${ys[0]}–${cur} · tỷ USD`);
    legend.innerHTML = legendHtml([...series].reverse().map(s => [s.name, s.color, 'line']));
    drawLines(plot, {cats: Array.from({length: 12}, (_, i) => `T${i + 1}`), series, unit: 'tỷ USD', zero: false,
      aria: 'Kim ngạch xuất khẩu hàng dệt, may theo tháng trong năm, mỗi đường một năm',
      tip: (e, i) => tipOn(e, `Tháng ${i + 1}`, [...series].reverse().map(s => ({label: s.name, color: s.color, value: fin(s.values[i]) ? `${nf(s.values[i], 2)} tỷ USD` : '—'})))});
    srcLine(card, `Nguồn: ${link(...CUSTOMS)} · cùng chuỗi tháng với 1.1 · năm ${cur} đến T${+C.span(TOTAL).last.slice(5, 7)}`);
  }
  sizer(plot, draw);
})();

/* ---------- 1.4 Đóng góp FDI – trong nước vào tăng trưởng (dm-54) ---------- */
(function fdiContrib() {
  const host = document.getElementById('txFdiContrib'); if (!host || !(FDI?.annual || []).length) return;
  const card = host.closest('.card'), A = FDI.annual;
  const rows = A.slice(1).map((r, i) => { const p = A[i]; if (p.year !== r.year - 1) return null;
    const c = C.contrib({total: r.total, totalPrev: p.total, parts: {fdi: {v: r.fdi, p: p.fdi}, dom: {v: r.domestic, p: p.domestic}}}, 1);
    return {year: r.year, c}; }).filter(Boolean);
  const plot = make('div', 'txf-plot'), legend = make('div', 'txf-legend', legendHtml([['Khối FDI', NAVY], ['Khối trong nước', DOM], ['Tăng trưởng tổng', INK]]));
  host.replaceChildren(plot, legend);
  const skipped = rows.filter(r => !r.c).map(r => r.year);
  setSub(card, `Việt Nam · năm · ${rows[0]?.year}–${rows.at(-1)?.year} · điểm % so với năm trước`);
  sizer(plot, () => drawDiverge(plot, {cats: rows.map(r => String(r.year)),
    series: [{name: 'Khối FDI', color: NAVY, values: rows.map(r => r.c?.parts.fdi ?? null)}, {name: 'Khối trong nước', color: DOM, values: rows.map(r => r.c?.parts.dom ?? null)}],
    total: rows.map(r => r.c?.total ?? null), aria: 'Đóng góp của khối FDI và khối trong nước vào tăng trưởng xuất khẩu dệt may, điểm phần trăm',
    tip: (e, i) => { const r = rows[i]; tipOn(e, `Năm ${r.year}`, r.c ? [{label: 'Khối FDI', color: NAVY, value: `${sg(r.c.parts.fdi, 1)} điểm %`},
      {label: 'Khối trong nước', color: DOM, value: `${sg(r.c.parts.dom, 1)} điểm %`}, {label: 'Tăng trưởng tổng', color: INK, value: `${sg(r.c.total, 1)}%`}]
      : [{label: 'Ghi chú', value: 'thành phần không khớp tổng, không tính'}]); }}));
  srcLine(card, `Nguồn: ${link(FDI.source?.name || 'Cục Hải quan', FDI.source?.url)} · cùng dữ liệu với 1.3 · Đóng góp = thay đổi kim ngạch của khối ÷ tổng kim ngạch năm trước; hai khối cộng lại bằng tăng trưởng tổng${skipped.length ? ` · bỏ năm ${skipped.join(', ')} vì thành phần không khớp tổng` : ''}`);
})();

/* ---------- 4.7 Xuất khẩu theo thị trường (dm-55) ---------- */
(function markets() {
  const host = document.getElementById('txMkt'); if (!host) return;
  const card = host.closest('.card');
  const MON = [['Hoa Kỳ', 'exp_textile_us'], ['Nhật Bản', 'exp_textile_jp'], ['Hàn Quốc', 'exp_textile_kr'], ['Trung Quốc', 'exp_textile_cn']]
    .map(([n, k]) => [n, C.monthMap(PUB[k]?.records)]).filter(([, m]) => m.size);
  // Chuỗi tháng thị trường có thể ngắn hơn tổng một tháng: cắt tổng về tháng chung cuối cùng để "còn lại" và lũy kế đúng kỳ.
  const common = MON.length ? MON.map(([, m]) => C.span(m).last).concat(C.span(TOTAL)?.last || []).sort()[0] : null;
  const TOT_C = new Map([...TOTAL].filter(([k]) => common && k <= common));
  const YR = EXP?.markets || [], YTOT = {}; (EXP?.annual || []).forEach(r => { YTOT[r.year] = r.total; });
  const lastY = Math.max(...YR.flatMap(m => Object.keys(m.values).map(Number)).filter(y => YTOT[y]));
  const ORDER = [...new Set([...MON.map(([n]) => n), ...[...YR].sort((a, b) => (b.values[lastY] || 0) - (a.values[lastY] || 0)).map(m => m.market)])];
  const color = n => n === 'Còn lại' ? REST : MKT_COLORS[ORDER.indexOf(n)] || REST;
  const YEAR_MK = [...YR].filter(m => fin(m.values[lastY])).sort((a, b) => b.values[lastY] - a.values[lastY]).slice(0, 6);
  if (!MON.length && !YEAR_MK.length) return;

  // Dữ liệu theo tần suất: {cats, keys, names, val[name][i], prev[name][i], total[i], totalPrev[i]}
  function build(freq) {
    if (freq === 'y') {
      const years = Object.keys(YTOT).map(Number).filter(y => YEAR_MK.some(m => fin(m.values[y]))).sort((a, b) => a - b);
      const names = [...YEAR_MK.map(m => m.market), 'Còn lại'];
      const get = (n, y) => n === 'Còn lại' ? (YEAR_MK.every(m => fin(m.values[y])) && fin(YTOT[y]) ? YTOT[y] - YEAR_MK.reduce((s, m) => s + m.values[y], 0) : null) : (YEAR_MK.find(m => m.market === n).values[y] ?? null);
      return {cats: years.map(String), names, val: Object.fromEntries(names.map(n => [n, years.map(y => get(n, y))])), prev: Object.fromEntries(names.map(n => [n, years.map(y => get(n, y - 1))])),
        total: years.map(y => YTOT[y] ?? null), totalPrev: years.map(y => YTOT[y - 1] ?? null), src: 'year'};
    }
    const T = C.aggregate(TOT_C, freq), names = [...MON.map(([n]) => n), 'Còn lại'];
    const per = Object.fromEntries(MON.map(([n, m]) => [n, Object.fromEntries(C.aggregate(m, freq).map(r => [r.key, r]))]));
    const val = {}, prev = {};
    MON.forEach(([n]) => { val[n] = T.map(t => per[n][t.key]?.value ?? null); prev[n] = T.map(t => per[n][t.key]?.prev ?? null); });
    const rest = (arr, tot) => tot.map((t, i) => fin(t) && MON.every(([n]) => fin(arr[n][i])) ? t - MON.reduce((s, [n]) => s + arr[n][i], 0) : null);
    val['Còn lại'] = rest(val, T.map(t => t.value)); prev['Còn lại'] = rest(prev, T.map(t => t.prev));
    return {cats: T.map(t => t.label), names, val, prev, total: T.map(t => t.value), totalPrev: T.map(t => t.prev), src: 'month', months: T[0]?.months};
  }
  const st = {freq: MON.length ? 'm' : 'y', view: 'abs', mk: 'all', range: 'all'};
  st.range = RANGES[st.freq][0][0];
  const plot = make('div', 'txf-plot'), legend = make('div', 'txf-legend'), bar = make('div', 'txf-bar'), bar2 = make('div', 'txf-bar');
  const VIEWS = [['abs', 'Kim ngạch'], ['pct', 'Tỷ trọng'], ['yoy', 'So cùng kỳ'], ['contrib', 'Đóng góp']];
  const mkSel = select('Thị trường', [['all', 'Tất cả thị trường']], () => st.mk, k => { st.mk = k; draw(); });
  let rangeSeg = null;
  const mountRange = () => { const r = seg('Khoảng thời gian', RANGES[st.freq], () => st.range, k => { st.range = k; draw(); }); rangeSeg ? rangeSeg.replaceWith(r) : bar2.append(r); rangeSeg = r; };
  bar.append(seg('Tần suất', MON.length ? FREQ : [['y', 'Năm']], () => st.freq, k => { st.freq = k; st.range = RANGES[k][0][0]; mountRange(); draw(); }), make('span', 'txf-gap'), mkSel);
  bar2.append(seg('Chỉ tiêu', VIEWS, () => st.view, k => { st.view = k; draw(); }), make('span', 'txf-gap')); mountRange();
  host.replaceChildren(bar, bar2, plot, legend);

  function draw() {
    const B = build(st.freq);
    mkSel.fill([['all', 'Tất cả thị trường'], ...B.names.filter(n => n !== 'Còn lại').map(n => [n, n])]);
    if (st.mk !== 'all' && !B.names.includes(st.mk)) st.mk = 'all';
    // bỏ đầu chuỗi chưa có số, rồi cắt theo khoảng thời gian
    const start = B.total.findIndex(fin), n = B.cats.length, from = Math.max(start, st.range === 'all' ? 0 : n - Number(st.range));
    const idx = Array.from({length: n - from}, (_, i) => from + i);
    const cats = idx.map(i => B.cats[i]), pick = a => idx.map(i => a[i]);
    const names = st.mk === 'all' ? B.names : [st.mk];
    const share = nm => idx.map(i => fin(B.val[nm][i]) && fin(B.total[i]) && B.total[i] ? B.val[nm][i] / B.total[i] * 100 : null);
    const yoy = nm => idx.map(i => fin(B.val[nm][i]) && fin(B.prev[nm][i]) && B.prev[nm][i] ? (B.val[nm][i] / B.prev[nm][i] - 1) * 100 : null);
    const con = idx.map(i => C.contrib({total: B.total[i], totalPrev: B.totalPrev[i], parts: Object.fromEntries(B.names.map(nm => [nm, {v: B.val[nm][i], p: B.prev[nm][i]}]))}, 1.5));
    const unitTxt = {abs: 'tỷ USD', pct: '% tổng xuất khẩu dệt may', yoy: `% ${vsName(st.freq)}`, contrib: `điểm % đóng góp vào tăng trưởng ${vsName(st.freq)}`}[st.view];
    setSub(card, `Việt Nam · ${FREQ_NAME[st.freq]} · ${cats.find((_, j) => fin(B.total[idx[j]])) || ''}–${cats.at(-1) || ''} · ${unitTxt}`);
    const tipRows = i => names.map(nm => { const j = idx[i], v = B.val[nm][j];
      return {label: nm, color: color(nm), value: fin(v) ? `${nf(bn(v), 2)} tỷ USD · ${nf(v / B.total[j] * 100, 1)}%${fin(B.prev[nm][j]) && B.prev[nm][j] ? ` · ${sg((v / B.prev[nm][j] - 1) * 100, 1)}%` : ''}` : '—'}; });
    const head = i => `${cats[i]}${fin(B.total[idx[i]]) ? ` · tổng ${nf(bn(B.total[idx[i]]), 2)} tỷ USD` : ''}`;
    const aria = `Xuất khẩu dệt may theo thị trường, ${FREQ_NAME[st.freq]}, ${unitTxt}`;
    if (st.view === 'abs' && st.mk !== 'all') {
      const rows = idx.map((j, i) => ({label: cats[i], value: bn(B.val[st.mk][j]), yoy: yoy(st.mk)[i], prevBn: bn(B.prev[st.mk][j])}));
      legend.innerHTML = legendHtml([[`${st.mk} (tỷ USD)`, color(st.mk)], [`${vsName(st.freq)} (trục phải)`, ORANGE, 'line']]);
      drawCombo(plot, {rows, unit: 'tỷ USD', d: st.freq === 'm' ? 2 : 1, labels: st.freq !== 'm', color: color(st.mk), aria,
        tip: (e, r) => tipOn(e, `${st.mk} · ${r.label}`, [{label: 'Kim ngạch', value: `${nf(r.value, 2)} tỷ USD`, color: color(st.mk)},
          ...(fin(r.yoy) ? [{label: `Tăng trưởng ${vsName(st.freq)}`, value: `${sg(r.yoy, 1)}%`, color: ORANGE}] : []), ...(fin(r.prevBn) ? [{label: 'Kỳ đối chiếu', value: `${nf(r.prevBn, 2)} tỷ USD`}] : [])])});
    } else if (st.view === 'abs' || (st.view === 'pct' && st.mk === 'all')) {
      const series = names.map(nm => ({name: nm, color: color(nm), values: pick(B.val[nm]).map(bn)}));
      legend.innerHTML = legendHtml(series.map(s => [s.name, s.color]));
      drawStack(plot, {cats, series, pct: st.view === 'pct', unit: 'tỷ USD', aria, tip: (e, i) => tipOn(e, head(i), tipRows(i))});
    } else if (st.view === 'pct' || st.view === 'yoy') {
      const series = names.map(nm => ({name: nm, color: color(nm), values: st.view === 'pct' ? share(nm) : yoy(nm), width: 2}));
      legend.innerHTML = legendHtml(series.map(s => [s.name, s.color, 'line']));
      drawLines(plot, {cats, series, unit: '%', zero: st.view === 'yoy', aria, fmtL: st.view === 'yoy' ? (v => `${v > 0 ? '+' : ''}${nf(v, 0)}`) : null,
        tip: (e, i) => tipOn(e, head(i), series.map(s => ({label: s.name, color: s.color, value: fin(s.values[i]) ? `${st.view === 'yoy' ? sg(s.values[i], 1) : nf(s.values[i], 1)}%` : '—'})))});
    } else {
      const series = names.map(nm => ({name: nm, color: color(nm), values: con.map(c => c ? c.parts[nm] : null)}));
      legend.innerHTML = legendHtml([...series.map(s => [s.name, s.color]), ['Tăng trưởng tổng', INK]]);
      drawDiverge(plot, {cats, series, total: con.map(c => c ? c.total : null), aria,
        tip: (e, i) => tipOn(e, head(i), con[i] ? [...series.map(s => ({label: s.name, color: s.color, value: `${sg(s.values[i], 1)} điểm %`})), {label: 'Tăng trưởng tổng', color: INK, value: `${sg(con[i].total, 1)}%`}] : [{label: 'Ghi chú', value: 'thiếu số kỳ đối chiếu'}])});
    }
    const y = B.src === 'year';
    srcLine(card, `Nguồn: ${link(...CUSTOMS)} · ${y ? `năm: ${(EXP?.sources || []).slice(1, 4).map(s => link(s.name, s.url)).join(', ')}; 6 thị trường lớn nhất năm ${lastY}` : `tháng: có chuỗi riêng cho Mỹ, Nhật Bản, Hàn Quốc, Trung Quốc, đến T${+common.slice(5, 7)}/${common.slice(0, 4)}`} · “Còn lại” = tổng cả nước − các thị trường đang hiện · Đóng góp = thay đổi kim ngạch của thị trường ÷ tổng kim ngạch kỳ đối chiếu`);
  }
  sizer(plot, draw);
})();
/* ---------- 2.3 Bông, xơ sợi nhập khẩu (dm-56) · 2.9–2.10 Xơ, sợi xuất khẩu (dm-57): lượng, đơn giá, phân rã lượng – giá ----------
   Trị giá và lượng cùng một dòng biểu 2N/2X của Hải quan; đơn giá = Σ trị giá ÷ Σ lượng của kỳ (không lấy bình quân các đơn giá tháng). */
// Mỗi luồng: v = chuỗi trị giá (triệu USD/EUR), q = chuỗi khối lượng (tấn), cur = tiền tệ, where = phạm vi (dòng phụ), src = dòng nguồn.
const custom = (v, name, rep, group) => ({v, q: `${v}_q`, name, cur: 'USD', where: 'Việt Nam', src: `${link(...CUSTOMS)} · biểu ${rep}, nhóm “${group}”`,
  mix: 'là bình quân cả nhóm hàng nên đổi cơ cấu loại xơ, sợi cũng làm đơn giá thay đổi'});
const FLOWS = {
  imp_cotton: custom('imp_cotton', 'Bông nhập khẩu', '2N', 'Bông các loại'),
  imp_yarn: custom('imp_yarn', 'Xơ, sợi nhập khẩu', '2N', 'Xơ, sợi dệt các loại'),
  exp_yarn: custom('exp_yarn', 'Xơ, sợi xuất khẩu', '2X', 'Xơ, sợi dệt các loại'),
  eu_app_ext: {v: 'eu_app_ext', q: 'eu_app_ext_t', name: 'EU nhập khẩu may mặc', cur: 'EUR', where: 'EU27 nhập từ ngoài EU · HS 61 + 62',
    src: '', mix: 'là bình quân mọi loại quần áo nên đổi cơ cấu mặt hàng, nước xuất xứ cũng làm đơn giá thay đổi'},
};
const EU_SRC = () => { const s = PUB.eu_app_ext; return s ? `${link('Eurostat Comext DS-059341', s.url)} · EU27, nhập từ ngoài EU, HS 61 (dệt kim) + HS 62 (không dệt kim), EUR theo giá CIF, chưa quy đổi USD` : ''; };
const PRICE = '#D99A35';
function volumeCard(hostId, flows, views) {
  const host = document.getElementById(hostId); if (!host) return;
  const ok = flows.filter(k => PUB[FLOWS[k].v]?.records?.length && PUB[FLOWS[k].q]?.records?.length);
  if (!ok.length) return;  // chưa có lượng: giữ thẻ trống để QA báo, không vẽ dữ liệu thiếu
  const card = host.closest('.card');
  const st = {flow: ok[0], view: views[0][0], freq: 'm', range: RANGES.m[0][0]};
  const plot = make('div', 'txf-plot'), bar = make('div', 'txf-bar'), bar2 = make('div', 'txf-bar'), legend = make('div', 'txf-legend');
  let rangeSeg = null;
  const mountRange = () => { const r = seg('Khoảng thời gian', RANGES[st.freq], () => st.range, k => { st.range = k; draw(); }); rangeSeg ? rangeSeg.replaceWith(r) : bar.append(r); rangeSeg = r; };
  bar.append(seg('Tần suất', FREQ, () => st.freq, k => { st.freq = k; st.range = RANGES[k][0][0]; mountRange(); draw(); }), make('span', 'txf-gap')); mountRange();
  bar2.append(seg('Chỉ tiêu', views, () => st.view, k => { st.view = k; draw(); }));
  if (ok.length > 1) bar2.append(make('span', 'txf-gap'), seg('Mặt hàng', ok.map(k => [k, FLOWS[k].name]), () => st.flow, k => { st.flow = k; draw(); }));
  host.replaceChildren(bar, bar2, plot, legend);
  function draw() {
    const F = FLOWS[st.flow], vMap = C.monthMap(PUB[F.v].records), qMap = C.monthMap(PUB[F.q].records), M = `triệu ${F.cur}`, PK = `${F.cur}/kg`;
    const all = st.view === 'val' ? C.aggregate(vMap, st.freq).map(r => ({...r, yoyV: r.yoy})) : C.volPrice(vMap, qMap, st.freq);
    const startAt = all.findIndex(r => fin(r.value));
    const rows = cut(all.slice(Math.max(0, startAt)), st.range);
    const first = rows.find(r => fin(r.value)), last = [...rows].reverse().find(r => fin(r.value));
    const per = `${FREQ_NAME[st.freq]} · ${first?.label || ''}–${last?.label || ''}`;
    const head = r => st.freq === 'y' ? `Năm ${r.label}` : r.label;
    const scope = r => st.freq === 'ytd' ? [{label: 'Phạm vi', value: `tháng 1–${r.months}`}] : [];
    const aria = `${F.name}, ${FREQ_NAME[st.freq]}`;
    if (st.view === 'val') {
      setSub(card, `${F.where} · ${per} · ${M}`);
      legend.innerHTML = legendHtml([[`Kim ngạch (${M})`, NAVY], [`Tăng trưởng ${vsName(st.freq)} (trục phải)`, ORANGE, 'line']]);
      drawCombo(plot, {rows: rows.map(r => ({...r, yoy: r.yoyV})), unit: M, d: 0, labels: st.freq !== 'm', aria: `${aria}, kim ngạch ${M} và tăng trưởng ${vsName(st.freq)}`,
        tip: (e, r) => tipOn(e, head(r), [{label: 'Kim ngạch', value: `${nf(r.value, 1)} ${M}`, color: NAVY},
          ...(fin(r.yoy) ? [{label: `Tăng trưởng ${vsName(st.freq)}`, value: `${sg(r.yoy, 1)}%`, color: ORANGE}] : []), ...scope(r)])});
    } else if (st.view === 'vp') {
      setSub(card, `${F.where} · ${per} · nghìn tấn · đơn giá ${PK}`);
      legend.innerHTML = legendHtml([['Lượng (nghìn tấn)', NAVY], [`Đơn giá bình quân (${PK}, trục phải)`, PRICE, 'line']]);
      const vr = rows.map(r => ({...r, val: r.value, value: fin(r.qty) ? r.qty / 1000 : null}));
      drawCombo(plot, {rows: vr, unit: 'nghìn tấn', d: 0, labels: st.freq !== 'm', rKey: 'price', unitR: PK, rZero: false, aria: `${aria}, lượng nghìn tấn và đơn giá ${PK}`,
        tip: (e, r) => tipOn(e, head(r), [
          {label: 'Lượng', value: `${nf(r.value, 1)} nghìn tấn`, color: NAVY},
          {label: 'Đơn giá', value: `${nf(r.price, 2)} ${PK}`, color: PRICE},
          {label: 'Trị giá', value: `${nf(r.val, 1)} ${M}`},
          ...(fin(r.yoyQ) ? [{label: `Lượng / đơn giá ${vsName(st.freq)}`, value: `${sg(r.yoyQ, 1)}% / ${sg(r.yoyP, 1)}%`}] : []), ...scope(r)])});
    } else {
      setSub(card, `${F.where} · ${per} · điểm % đóng góp vào tăng trưởng trị giá ${vsName(st.freq)}`);
      legend.innerHTML = legendHtml([['Hiệu ứng lượng', NAVY], ['Hiệu ứng giá', PRICE], ['Tăng trưởng trị giá', INK]]);
      drawDiverge(plot, {cats: rows.map(r => r.label), total: rows.map(r => fin(r.effQ) ? r.yoyV : null), aria: `${aria}, phân rã tăng trưởng trị giá thành hiệu ứng lượng và hiệu ứng giá`,
        series: [{name: 'Hiệu ứng lượng', color: NAVY, values: rows.map(r => r.effQ)}, {name: 'Hiệu ứng giá', color: PRICE, values: rows.map(r => r.effP)}],
        tip: (e, i) => { const r = rows[i]; tipOn(e, head(r), fin(r.effQ) ? [{label: 'Hiệu ứng lượng', color: NAVY, value: `${sg(r.effQ, 1)} điểm %`},
          {label: 'Hiệu ứng giá', color: PRICE, value: `${sg(r.effP, 1)} điểm %`}, {label: 'Tăng trưởng trị giá', color: INK, value: `${sg(r.yoyV, 1)}%`},
          {label: 'Lượng / đơn giá', value: `${sg(r.yoyQ, 1)}% / ${sg(r.yoyP, 1)}%`}, ...scope(r)] : [{label: 'Ghi chú', value: 'thiếu lượng hoặc trị giá kỳ đối chiếu'}]); }});
    }
    const qs = C.span(qMap);
    const mm = k => k ? `T${+k.slice(5, 7)}/${k.slice(0, 4)}` : '';
    srcLine(card, `Nguồn: ${F.src || EU_SRC()}${st.view === 'val' ? '' : ` · khối lượng ${mm(qs?.first)}–${mm(qs?.last)}`}`
      + (st.view === 'val' ? '' : ` · Đơn giá = tổng trị giá ÷ tổng lượng của kỳ; ${F.mix}`)
      + (st.view === 'dec' ? ' · Hiệu ứng lượng = Δlượng × đơn giá bình quân hai kỳ, hiệu ứng giá = Δđơn giá × lượng bình quân hai kỳ, chia trị giá kỳ đối chiếu; hai phần cộng lại bằng tăng trưởng trị giá' : '')
      + ' · Quý, năm, lũy kế chỉ tính khi đủ tháng');
  }
  sizer(plot, draw);
}
volumeCard('txFlowIn', ['imp_cotton', 'imp_yarn'], [['vp', 'Lượng & đơn giá'], ['dec', 'Lượng – giá']]);
volumeCard('txFlowOut', ['exp_yarn'], [['val', 'Kim ngạch'], ['vp', 'Lượng & đơn giá'], ['dec', 'Lượng – giá']]);
volumeCard('txEuDemand', ['eu_app_ext'], [['val', 'Kim ngạch'], ['vp', 'Khối lượng & đơn giá'], ['dec', 'Lượng – giá']]);
/* ---------- 4.5 · 4.8 · 4.9 Vị thế Việt Nam tại EU (dm-59): thị phần, đơn giá, phân rã nhu cầu – thị phần ----------
   EU27 nhập may mặc HS 61 + 62 từ ngoài EU (Eurostat Comext). Thị phần = nhập từ nước ÷ tổng nhập từ ngoài EU cùng kỳ (theo trị giá EUR).
   Phân rã: nhập từ Việt Nam = tổng nhu cầu × thị phần → hiệu ứng nhu cầu + hiệu ứng thị phần (đối xứng), chia trị giá kỳ đối chiếu. */
(function euPosition() {
  const host = document.getElementById('txEuShare'); if (!host || !PUB.eu_app_ext || !PUB.eu_app_vn) return;
  const card = host.closest('.card');
  const P = [['vn', 'Việt Nam', NAVY], ['cn', 'Trung Quốc', '#C2453A'], ['bd', 'Bangladesh', '#4FA3A5'], ['tr', 'Thổ Nhĩ Kỳ', '#8E6BB8'],
    ['in', 'Ấn Độ', '#D99A35'], ['kh', 'Campuchia', '#7FA650'], ['pk', 'Pakistan', '#A7B0C2']].filter(([k]) => PUB[`eu_app_${k}`] && PUB[`eu_app_${k}_t`]);
  const map = k => C.monthMap(PUB[k]?.records);
  const TOT = map('eu_app_ext');
  const st = {view: 'share', freq: 'm', range: RANGES.m[1][0], peers: 'main'};
  const plot = make('div', 'txf-plot'), bar = make('div', 'txf-bar'), bar2 = make('div', 'txf-bar'), legend = make('div', 'txf-legend');
  let rangeSeg = null;
  const mountRange = () => { const r = seg('Khoảng thời gian', RANGES[st.freq], () => st.range, k => { st.range = k; draw(); }); rangeSeg ? rangeSeg.replaceWith(r) : bar.append(r); rangeSeg = r; };
  bar.append(seg('Tần suất', FREQ, () => st.freq, k => { st.freq = k; st.range = RANGES[k][k === 'm' ? 1 : 0][0]; mountRange(); draw(); }), make('span', 'txf-gap')); mountRange();
  const peerSeg = seg('Nước so sánh', [['main', 'Việt Nam, Trung Quốc, Bangladesh'], ['all', 'Tất cả 7 nước']], () => st.peers, k => { st.peers = k; draw(); });
  bar2.append(seg('Chỉ tiêu', [['share', 'Thị phần'], ['price', 'Đơn giá'], ['dec', 'Nhu cầu – thị phần']], () => st.view, k => { st.view = k; draw(); }), make('span', 'txf-gap'), peerSeg);
  host.replaceChildren(bar, bar2, plot, legend);
  function draw() {
    peerSeg.style.display = st.view === 'dec' ? 'none' : '';
    const tot = C.aggregate(TOT, st.freq);
    const start = tot.findIndex(r => fin(r.value)), rows = cut(tot.slice(Math.max(0, start)), st.range), keys = rows.map(r => r.key);
    const cats = rows.map(r => r.label), per = `${FREQ_NAME[st.freq]} · ${cats[0] || ''}–${cats.at(-1) || ''}`;
    const head = i => st.freq === 'y' ? `Năm ${cats[i]}` : cats[i];
    const peers = st.peers === 'main' ? P.filter(([k]) => ['vn', 'cn', 'bd'].includes(k)) : P;
    const at = (arr, i) => arr.find(r => r.key === keys[i]);
    const src = `Nguồn: ${EU_SRC()} · số liệu đến T${+C.span(TOT).last.slice(5, 7)}/${C.span(TOT).last.slice(0, 4)}`;
    if (st.view === 'share') {
      const series = peers.map(([k, n, c]) => { const a = C.aggregate(map(`eu_app_${k}`), st.freq);
        return {name: n, color: c, width: k === 'vn' ? 3 : 2, values: rows.map((t, i) => { const r = at(a, i); return fin(r?.value) && fin(t.value) && t.value ? r.value / t.value * 100 : null; })}; });
      setSub(card, `EU27 nhập may mặc từ ngoài EU · ${per} · % tổng trị giá`);
      legend.innerHTML = legendHtml(series.map(s => [s.name, s.color, 'line']));
      drawLines(plot, {cats, series, unit: '%', zero: true, aria: 'Thị phần các nước trong nhập khẩu may mặc của EU từ ngoài EU, phần trăm',
        tip: (e, i) => tipOn(e, `${head(i)}${fin(rows[i].value) ? ` · EU nhập ${nf(rows[i].value / 1000, 2)} tỷ EUR` : ''}`, series.map(s => ({label: s.name, color: s.color, value: fin(s.values[i]) ? `${nf(s.values[i], 1)}%` : '—'})))});
      srcLine(card, `${src} · Thị phần = nhập từ nước đó ÷ tổng nhập từ ngoài EU cùng kỳ, theo trị giá`);
    } else if (st.view === 'price') {
      const series = [...peers, ['ext', 'Bình quân ngoài EU', INK]].map(([k, n, c]) => { const a = C.volPrice(map(`eu_app_${k}`), map(`eu_app_${k}_t`), st.freq);
        return {name: n, color: c, width: k === 'vn' ? 3 : k === 'ext' ? 1.5 : 2, values: rows.map((_, i) => at(a, i)?.price ?? null)}; });
      setSub(card, `EU27 nhập may mặc · ${per} · EUR/kg`);
      legend.innerHTML = legendHtml(series.map(s => [s.name, s.color, 'line']));
      drawLines(plot, {cats, series, unit: 'EUR/kg', zero: false, aria: 'Đơn giá nhập khẩu may mặc của EU theo nước xuất xứ, EUR/kg',
        tip: (e, i) => tipOn(e, head(i), series.map(s => ({label: s.name, color: s.color, value: fin(s.values[i]) ? `${nf(s.values[i], 2)} EUR/kg` : '—'})))});
      srcLine(card, `${src} · Đơn giá = tổng trị giá ÷ tổng khối lượng của kỳ; là bình quân mọi loại quần áo nên chênh lệch giữa các nước phản ánh cả cơ cấu mặt hàng, không chỉ giá bán`);
    } else {
      const vn = C.aggregate(map('eu_app_vn'), st.freq);
      const d = rows.map((t, i) => { const r = at(vn, i); if (!r || !fin(r.value) || !fin(r.prev) || !fin(t.value) || !fin(t.prev) || !t.value || !t.prev || !r.prev) return null;
        const ss = C.shiftShare(t.prev, t.value, r.prev / t.prev, r.value / t.value); if (!ss) return null;
        return {dem: ss.a / r.prev * 100, sh: ss.b / r.prev * 100, tot: r.yoy, s0: r.prev / t.prev * 100, s1: r.value / t.value * 100, tYoy: t.yoy}; });
      setSub(card, `EU27 nhập may mặc từ Việt Nam · ${per} · điểm % đóng góp vào tăng trưởng ${vsName(st.freq)}`);
      legend.innerHTML = legendHtml([['Hiệu ứng nhu cầu EU', NAVY], ['Hiệu ứng thị phần', PRICE], ['Tăng trưởng nhập từ Việt Nam', INK]]);
      drawDiverge(plot, {cats, total: d.map(x => x ? x.tot : null), aria: 'Phân rã tăng trưởng nhập khẩu may mặc của EU từ Việt Nam thành hiệu ứng nhu cầu và hiệu ứng thị phần',
        series: [{name: 'Hiệu ứng nhu cầu EU', color: NAVY, values: d.map(x => x ? x.dem : null)}, {name: 'Hiệu ứng thị phần', color: PRICE, values: d.map(x => x ? x.sh : null)}],
        tip: (e, i) => { const x = d[i]; tipOn(e, head(i), x ? [{label: 'Hiệu ứng nhu cầu EU', color: NAVY, value: `${sg(x.dem, 1)} điểm %`},
          {label: 'Hiệu ứng thị phần', color: PRICE, value: `${sg(x.sh, 1)} điểm %`}, {label: 'Tăng trưởng nhập từ Việt Nam', color: INK, value: `${sg(x.tot, 1)}%`},
          {label: 'Tổng nhập của EU', value: `${sg(x.tYoy, 1)}%`}, {label: 'Thị phần Việt Nam', value: `${nf(x.s0, 2)}% → ${nf(x.s1, 2)}%`}] : [{label: 'Ghi chú', value: 'thiếu số kỳ đối chiếu'}]); }});
      srcLine(card, `${src} · Nhập từ Việt Nam = tổng nhập của EU từ ngoài EU × thị phần Việt Nam; hiệu ứng nhu cầu = Δtổng × thị phần bình quân hai kỳ, hiệu ứng thị phần = Δthị phần × tổng bình quân hai kỳ, chia trị giá kỳ đối chiếu; hai phần cộng lại bằng tăng trưởng`);
    }
  }
  sizer(plot, draw);
})();
})();
