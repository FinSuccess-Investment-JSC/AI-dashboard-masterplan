/* Dệt may · Bức tranh ngành › Dệt nhuộm – May › ĐẦU VÀO – Nguyên liệu và chi phí sản xuất (03/12/2026).
   3.1 Diễn biến nhập khẩu nguyên liệu:  chart 1 giá trị nhập khẩu (cột chồng, bộ chart chung ChartTypes, lọc 1Y–ALL, tooltip tổng + tỷ trọng)
                                         chart 2 tăng trưởng nhập khẩu (đường, YoY tháng hoặc 3 tháng so cùng kỳ).
   3.2 Áp lực chi phí sản xuất:          chart 3 lương tối thiểu vùng · chart 4 thu nhập bình quân · chart 5 biểu giá điện sản xuất ·
                                         chart 6 chỉ số chi phí đầu vào (cùng kỳ gốc = 100).
   Dữ liệu: nhập khẩu = window.TEXTILE_PUBLIC (customs-monthly + customs-history), phần còn lại = window.TEXTILE_INPUTS
   (data/textile/inputs.json → scripts/build_textile_inputs.py). Số chính sách giữ nguyên mức đến ngày điều chỉnh kế tiếp (không nội suy);
   chuỗi thu nhập không ghép các nguồn khác định nghĩa. Chỉ mô tả dữ liệu. Chart 2–6 vẽ SVG theo chiều rộng thật, đổi cỡ thì vẽ lại.
   Kiểu chung với app/textile-export.css (.txf-seg, .txf-legend) và app/textile-inputs.css (.tix-*). */
(() => {
'use strict';
if (document.body.dataset.sector !== 'textile') return;
const PUB = window.TEXTILE_PUBLIC, IN = window.TEXTILE_INPUTS;
const NS = 'http://www.w3.org/2000/svg';
const COL = {navy: '#2938A8', gold: '#c29100', teal: '#59C5C8', plum: '#861C52', grey: '#6b7686', orange: '#E07B24'};
const nf = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => Number.isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const make = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const svgEl = (tag, a, text) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (text != null) n.textContent = text; return n; };
const T = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +(s.slice(8, 10) || 1));
const YEAR_MS = 365.25 * 864e5;
const dmy = t => { const d = new Date(t); return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`; };
const monLab = t => { const d = new Date(t); return `T${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`; };
const TODAY = (() => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); })();
const tipOn = (e, title, rows) => typeof showTip === 'function' && showTip(e, title, rows);
const tipMove = e => typeof moveTip === 'function' && moveTip(e);
const tipOff = () => typeof hideTip === 'function' && hideTip();
function seg(label, list, get, set) {
  const g = make('div', 'txf-seg'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label);
  list.forEach(([k, t, title]) => { const b = make('button', '', esc(t)); b.type = 'button'; b.dataset.k = k; if (title) b.title = title; b.setAttribute('aria-pressed', String(get() === k));
    b.addEventListener('click', () => { if (get() === k) return; set(k); g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.k === k))); }); g.append(b); });
  return g;
}
const foot = (host, html) => { const card = host.closest('.card'); if (!card) return; card.querySelector(':scope > .pw-src')?.remove(); card.append(make('div', 'pw-src', html)); card.dataset.refreshStatus = 'loaded'; };
const note = (host, html) => { const card = host.closest('.card'); if (!card) return; card.querySelector(':scope > .note-icon')?.remove(); const d = make('details', 'note-icon', `<summary>ⓘ Lưu ý dữ liệu</summary><div>${html}</div>`); (card.querySelector(':scope > .pw-src') || null) ? card.querySelector(':scope > .pw-src').before(d) : card.append(d); };
const srcLink = (name, url) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a>` : esc(name);
function sizer(el, draw) {  // vẽ theo chiều rộng thật; khung ẩn (0px) thì chờ tới khi hiện
  let last = -1; const re = () => { const w = Math.round(el.clientWidth); if (w > 0 && Math.abs(w - last) > 8) { last = w; draw(); } };
  re(); if (window.ResizeObserver) new ResizeObserver(re).observe(el); addEventListener('resize', re);  // thêm resize cửa sổ làm đường dự phòng khi trình duyệt hoãn ResizeObserver
  return () => { last = Math.round(el.clientWidth) || last; draw(); };
}
function niceStep(span, n) { const raw = (span || 1) / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), k = raw / mag; return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 2.5 ? 2.5 : k <= 5 ? 5 : 10) * mag; }
function spread(items, minGap, lo, hi) {  // đẩy nhãn cuối đường ra xa nhau, không chồng
  items.sort((a, b) => a.y - b.y);
  for (let it = 0; it < 30; it++) { let moved = false; for (let i = 1; i < items.length; i++) { const d = items[i].y - items[i - 1].y; if (d < minGap) { const m = (minGap - d) / 2; items[i - 1].y -= m; items[i].y += m; moved = true; } }
    items.forEach(a => { a.y = Math.max(lo, Math.min(hi, a.y)); }); if (!moved) break; }
}
const stepAt = (pts, t) => { let v = null; for (const p of pts) { if (p[0] <= t) v = p; else break; } return v; };  // mốc đang hiệu lực tại t

/* ================= bộ vẽ SVG dùng chung =================
   spec: {x0,x1,xpad,height,cat:boolean (nhãn trục x theo từng kỳ),axisL:{zero,fmt,unit},axisR:{zero,fmt,unit,zeroLine},
          series:[{id,label,color,kind:'step'|'line'|'col',axis,dash,visible,points:[[t,v]],breakAt,endLabel}],
          marks:[{t,label}], endFmt(v,s), tip(t,mark)->{title,rows}, snap:[t...]} */
function draw(el, spec) {
  const W = Math.max(220, Math.round(el.clientWidth) || 560), H = spec.height || 290;
  const padL = 48, padR = (spec.axisR ? 44 : 0) + (spec.endLabels === false ? 12 : 66), padT = spec.marks?.length && spec.markLabels ? 44 : 22, padB = 26;
  const pw = W - padL - padR, ph = H - padT - padB;
  const x0 = spec.x0 - (spec.xpad || 0), x1 = spec.x1 + (spec.xpad || 0);
  const xs = t => padL + (t - x0) / (x1 - x0) * pw;
  const svg = svgEl('svg', {viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, class: 'chartsvg tix-svg', role: 'img', 'aria-label': spec.aria || ''});
  const vis = spec.series.filter(s => s.visible !== false && s.points.length);
  if (!vis.length) { el.replaceChildren(make('p', 'tix-empty', 'Chọn ít nhất một chuỗi để hiển thị.')); return null; }
  const axis = a => {
    const cfg = spec['axis' + a]; if (!cfg) return null;
    const v = []; vis.filter(s => (s.axis || 'L') === a).forEach(s => s.points.forEach(p => { if (p[1] != null && p[0] <= spec.x1 + (spec.xpad || 0) && p[0] >= spec.x0 - (spec.xpad || 0)) v.push(p[1]); }));
    if (!v.length) return null;
    let lo = Math.min(...v), hi = Math.max(...v); if (cfg.zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    const step = niceStep((hi - lo) * 1.08 || 1, 4); lo = cfg.zero && lo >= 0 ? 0 : Math.floor((lo - (hi - lo) * 0.04) / step) * step; hi = Math.ceil((hi + (hi - lo) * 0.06) / step) * step;
    return {lo, hi, step, y: x => padT + ph - (x - lo) / (hi - lo) * ph, cfg};
  };
  const AL = axis('L'), AR = axis('R'), ax = s => ((s.axis || 'L') === 'R' ? AR : AL);
  for (let v = AL.lo; v <= AL.hi + 1e-9; v += AL.step) {
    svg.append(svgEl('line', {x1: padL, x2: padL + pw, y1: AL.y(v), y2: AL.y(v), class: Math.abs(v) < 1e-9 && AL.cfg.zero ? 'txf-axis' : 'txf-grid'}));
    svg.append(svgEl('text', {x: padL - 6, y: AL.y(v) + 3.5, 'text-anchor': 'end', class: 'txf-tick'}, AL.cfg.fmt(v)));
  }
  if (AR) {
    for (let v = AR.lo; v <= AR.hi + 1e-9; v += AR.step) svg.append(svgEl('text', {x: padL + pw + 6, y: AR.y(v) + 3.5, class: 'txf-tick'}, AR.cfg.fmt(v)));
    if (AR.cfg.zeroLine && AR.lo < 0 && AR.hi > 0) svg.append(svgEl('line', {x1: padL, x2: padL + pw, y1: AR.y(0), y2: AR.y(0), class: 'txf-zero'}));
  }
  if (spec.refY != null && spec.refY > AL.lo && spec.refY < AL.hi) svg.append(svgEl('line', {x1: padL, x2: padL + pw, y1: AL.y(spec.refY), y2: AL.y(spec.refY), class: 'txf-zero'}));
  if (AL.cfg.unit) svg.append(svgEl('text', {x: 2, y: 9, class: 'txf-unit'}, AL.cfg.unit));
  if (AR?.cfg.unit) svg.append(svgEl('text', {x: W - 2, y: 9, 'text-anchor': 'end', class: 'txf-unit'}, AR.cfg.unit));
  // trục x
  const y0 = new Date(spec.x0).getUTCFullYear(), y1 = new Date(spec.x1).getUTCFullYear(), ny = y1 - y0 + 1, every = pw / ny < 30 ? (pw / ny < 16 ? 4 : 2) : 1;
  if (spec.cat) {
    const ref = vis[0].points, k = Math.max(1, Math.ceil(ref.length / Math.max(2, Math.floor(pw / 38))));
    ref.forEach((p, i) => { if ((ref.length - 1 - i) % k === 0) svg.append(svgEl('text', {x: xs(p[0]), y: H - 8, 'text-anchor': 'middle', class: 'txf-cat'}, new Date(p[0]).getUTCFullYear())); });
  } else {
    for (let y = y0; y <= y1 + 1; y++) { const t = Date.UTC(y, 0, 1); if (t < x0 || t > x1 + 1) continue;
      svg.append(svgEl('line', {x1: xs(t), x2: xs(t), y1: padT + ph, y2: padT + ph + 4, class: 'txf-axis'}));
      if ((y - y0) % every === 0) svg.append(svgEl('text', {x: xs(t), y: H - 8, 'text-anchor': 'middle', class: 'txf-cat'}, y)); }
  }
  // annotation: vạch chấm + mốc nhỏ trên trục; nhãn ngắn xen hai hàng khi đủ chỗ
  const marks = (spec.marks || []).filter(m => m.t >= x0 && m.t <= x1);
  let lastEnd = [-1e9, -1e9];
  marks.forEach((m, i) => {
    const x = xs(m.t); m.x = x;
    svg.append(svgEl('line', {x1: x, x2: x, y1: padT, y2: padT + ph, class: 'tix-mark'}));
    svg.append(svgEl('path', {d: `M${x - 3.5},${padT + ph + 1} L${x + 3.5},${padT + ph + 1} L${x},${padT + ph - 5} Z`, class: 'tix-mk', fill: m.color || COL.orange}));
    if (spec.markLabels && m.label) { const row = i % 2, w = m.label.length * 5.1; if (x + 3 > lastEnd[row] + 4 && x + 3 + w < padL + pw + 40) { svg.append(svgEl('text', {x: x + 3, y: padT - 9 - row * 11, class: 'tix-ml'}, m.label)); lastEnd[row] = x + 3 + w; } }
  });
  // chuỗi
  const ends = [];
  const ordered = [...vis.filter(s => s.kind === 'col'), ...vis.filter(s => s.kind !== 'col')];
  ordered.forEach(s => {
    const A = ax(s); if (!A) return;
    const pts = s.points.filter(p => p[1] != null && p[0] <= spec.x1 + (spec.xpad || 0));
    if (s.kind === 'col') {
      const bw = Math.min(46, pw / Math.max(pts.length, 1) * 0.62);
      pts.forEach(p => { const x = xs(p[0]), y = A.y(Math.max(p[1], A.lo)), yb = A.y(0 > A.lo ? 0 : A.lo); svg.append(svgEl('rect', {x: x - bw / 2, y: Math.min(y, yb), width: bw, height: Math.abs(yb - y), rx: 2, fill: s.color}));
        if (s.labelFmt && bw >= 18 && yb - y > 20) svg.append(svgEl('text', {x, y: Math.min(y, yb) + 14, 'text-anchor': 'middle', class: 'tix-collab'}, s.labelFmt(p[1]))); });
      return;
    }
    let paths = [], cur = '', dash = false;
    if (s.kind === 'step') {
      pts.forEach((p, i) => {
        const x = xs(Math.max(p[0], spec.x0)), y = A.y(p[1]);
        if (!i) cur = `M${x.toFixed(1)},${y.toFixed(1)}`;
        else if (s.breakAt && p[0] === s.breakAt) { cur += ` H${xs(p[0]).toFixed(1)}`; paths.push([cur, false]); cur = `M${xs(p[0]).toFixed(1)},${y.toFixed(1)}`; dash = true; }
        else cur += ` H${x.toFixed(1)} V${y.toFixed(1)}`;
      });
      cur += ` H${xs(spec.x1).toFixed(1)}`; paths.push([cur, dash]);
    } else {
      let pen = false; cur = '';
      pts.forEach(p => { const x = xs(p[0]), y = A.y(p[1]); cur += `${pen ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; pen = true; }); paths.push([cur, false]);
    }
    paths.forEach(([d, dd]) => svg.append(svgEl('path', {d, fill: 'none', stroke: s.color, 'stroke-width': s.width || 2.1, 'stroke-linejoin': 'round', 'stroke-dasharray': dd || s.dash ? '5 3' : 'none'})));
    if (s.kind === 'line' && s.dots) pts.forEach(p => svg.append(svgEl('circle', {cx: xs(p[0]), cy: A.y(p[1]), r: 2.6, fill: s.color, class: 'txf-mk'})));
    const last = pts.at(-1); if (last && spec.endLabels !== false && s.endLabel !== false) ends.push({y: A.y(last[1]), text: (spec.endFmt || (v => nf(v, 1)))(last[1], s), color: s.color, x: xs(s.kind === 'step' ? spec.x1 : last[0])});
  });
  if (ends.length) { const lab = ends.map(e => ({...e, y0: e.y})); spread(lab, 14, padT + 6, padT + ph); lab.forEach(e => svg.append(svgEl('text', {x: padL + pw + 6 + (AR ? 38 : 0), y: e.y + 3.5, class: 'tix-end', fill: e.color}, e.text))); }
  // rê chuột
  const guide = svgEl('line', {y1: padT, y2: padT + ph, class: 'tix-guide', visibility: 'hidden'}), dots = svgEl('g', {});
  svg.append(guide, dots);
  const hit = svgEl('rect', {x: padL, y: padT, width: pw, height: ph + 14, fill: 'transparent', class: 'hitband', tabindex: '0', 'aria-label': spec.aria || 'Biểu đồ'});
  const valAt = (s, t) => { if (s.kind === 'step') { const p = stepAt(s.points, t); return p ? p[1] : null; } const p = s.points.find(q => q[0] === t); return p ? p[1] : null; };
  const resolve = clientX => {
    const r = hit.getBoundingClientRect(); let t = x0 + Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * (x1 - x0);
    if (spec.snap?.length) t = spec.snap.reduce((b, c) => Math.abs(c - t) < Math.abs(b - t) ? c : b);
    return t;
  };
  const show = e => {
    const t0 = resolve(e.clientX), near = marks.find(m => Math.abs(m.x - xs(t0)) < 5), t = near ? near.t : t0, x = xs(t);
    guide.setAttribute('x1', x); guide.setAttribute('x2', x); guide.setAttribute('visibility', 'visible'); dots.replaceChildren();
    vis.forEach(s => { const v = valAt(s, t), A = ax(s); if (v != null && A) dots.append(svgEl('circle', {cx: x, cy: A.y(v), r: 3.4, fill: s.color, class: 'txf-mk'})); });
    const o = spec.tip(t, near); if (o) tipOn(e, o.title, o.rows);
  };
  hit.addEventListener('pointermove', e => { show(e); tipMove(e); });
  hit.addEventListener('pointerenter', show);
  hit.addEventListener('pointerleave', () => { guide.setAttribute('visibility', 'hidden'); dots.replaceChildren(); tipOff(); });
  hit.addEventListener('focus', () => { const b = hit.getBoundingClientRect(); show({clientX: b.right - 8, clientY: b.top + 30}); });
  hit.addEventListener('blur', () => { guide.setAttribute('visibility', 'hidden'); dots.replaceChildren(); tipOff(); });
  svg.append(hit);
  el.replaceChildren(svg);
  return svg;
}
// Khung một chart: hàng điều khiển (chú giải bật/tắt chuỗi, lựa chọn), vùng vẽ, bảng dữ liệu (nút Bảng).
function mountChart(host, cfg) {
  host.classList.add('tix-host');
  const bar = make('div', 'tix-bar'), plotEl = make('div', 'tix-plot'), tbl = make('div', 'tix-table'); tbl.hidden = true;
  const tb = make('button', 'tix-tb', 'Bảng'); tb.type = 'button'; tb.setAttribute('aria-pressed', 'false');
  const legend = make('div', 'txf-legend tix-lg');
  const ctrl = make('div', 'tix-ctrl');
  const render = () => {
    legend.replaceChildren(...cfg.legend().map(l => { const b = make('button', 'li tix-li', `<span class="${l.kind === 'line' ? 'ln' : 'dot'}" style="background:${l.color}"></span>${esc(l.label)}`);
      b.type = 'button'; b.setAttribute('aria-pressed', String(l.on)); if (l.title) b.title = l.title; if (l.disabled) b.disabled = true; b.addEventListener('click', () => { l.toggle(); redraw(); }); return b; }));
    if (!tbl.hidden) fillTable();
  };
  const fillTable = () => { const t = cfg.table(); tbl.innerHTML = `<table><thead><tr>${t.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${c ?? '—'}</td>`).join('')}</tr>`).join('')}</tbody></table>`; };
  tb.addEventListener('click', () => { tbl.hidden = !tbl.hidden; tb.setAttribute('aria-pressed', String(!tbl.hidden)); if (!tbl.hidden) fillTable(); });
  (cfg.controls ? cfg.controls(() => redraw()) : []).forEach(c => ctrl.append(c));
  ctrl.append(tb);
  bar.append(legend, make('span', 'txf-gap'), ctrl);
  host.replaceChildren(bar, plotEl, tbl);
  let drawer; const redraw = () => { render(); drawer && drawer(); };
  drawer = sizer(plotEl, () => { const spec = cfg.spec(); if (spec) draw(plotEl, spec); else plotEl.replaceChildren(make('p', 'tix-empty', 'Chưa có số liệu.')); });
  render();
  return {redraw};
}

/* ================= dữ liệu nhập khẩu (Hải quan) ================= */
const S = k => PUB?.blocks?.macro?.series?.[k]?.records || [];
const IMP = [['imp_fabric', 'Vải', COL.navy], ['imp_materials', 'Nguyên phụ liệu dệt, may, da, giày', COL.gold], ['imp_cotton', 'Bông', COL.teal], ['imp_yarn', 'Xơ, sợi', COL.plum]];
const IMP_MAP = IMP.map(([k]) => Object.fromEntries(S(k).map(r => [r.date.slice(0, 7), r.value])));
const IMP_MONTHS = [...new Set(S('imp_fabric').map(r => r.date.slice(0, 7)))].filter(m => IMP_MAP.every(mp => Number.isFinite(mp[m]))).sort();
const impVal = (i, m) => IMP_MAP[i][m];
const impTotal = m => IMP_MAP.reduce((s, mp) => s + mp[m], 0);
const addM = (m, k) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + k, 1)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`; };
const customsSrc = srcLink('Hải quan Việt Nam', S('imp_fabric').length ? PUB.blocks.macro.series.imp_fabric.url : 'https://www.customs.gov.vn/');

/* ---- chart 1: giá trị nhập khẩu (bộ chart chung ChartTypes: cột chồng, Bảng, Tùy chỉnh) ---- */
(function imports() {
  const host = document.getElementById('chImport'); if (!host || !IMP_MONTHS.length || !window.ChartTypes) return;
  const RANGES = [['12', '1Y'], ['36', '3Y'], ['60', '5Y'], ['120', '10Y'], ['0', 'ALL']];
  const st = {n: 36}, card = host.closest('.card');
  const lab = m => `T${+m.slice(5)}/${m.slice(2, 4)}`;
  let from = 0;
  function paint() {
    const ms = st.n ? IMP_MONTHS.slice(-st.n) : IMP_MONTHS; from = IMP_MONTHS.length - ms.length;
    const model = {key: 'chImport-v2', categories: ms.map(lab), series: IMP.map(([, n, c], i) => ({name: n, color: c, values: ms.map(m => impVal(i, m))})), unit: 'triệu USD', digits: 0, aria: 'Giá trị nhập khẩu nguyên liệu dệt may theo tháng', native: 'stack', stackable: true};
    ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, 'stack'); });
  }
  const head = card.querySelector('.chart-title');
  const bar = make('div', 'tix-range'); bar.append(seg('Khoảng thời gian', RANGES.map(([k, t]) => [k, t]), () => String(st.n), k => { st.n = +k; paint(); }));
  head.after(card.querySelector('.chart-sub')); card.querySelector('.chart-sub').after(bar);
  card.querySelector('.chart-sub').textContent = `triệu USD · tháng · ${lab(IMP_MONTHS[0]).replace('/', '/20')} – ${lab(IMP_MONTHS.at(-1)).replace('/', '/20')}`;
  card.querySelector('details.dtable')?.remove();
  paint();
  // Tooltip (Chart.js của bộ chart chung): thêm tỷ trọng vào từng dòng và dòng tổng bốn nhóm; áp dụng cho mọi lần vẽ lại (đổi kiểu, bật/tắt nhóm).
  if (window.Chart && !window.__tixImpTip) {
    window.__tixImpTip = true;
    const monthOf = x => { const m = /^T(\d+)\/(\d+)$/.exec(String(x.chart.data.labels[x.dataIndex])); return m ? `20${m[2]}-${m[1].padStart(2, '0')}` : null; };
    Chart.register({id: 'tixImpTip', beforeUpdate(ch) {
      if (!ch.canvas.closest('#chImport')) return;
      const tt = ch.options.plugins.tooltip; if (tt.__tix) return; tt.__tix = true;
      const old = tt.callbacks || {};
      tt.callbacks = {...old,
        label: x => { const base = old.label ? old.label(x) : '', m = monthOf(x), i = IMP.findIndex(r => r[1] === x.dataset.label); return m && i >= 0 && impTotal(m) ? `${base} · ${nf(impVal(i, m) / impTotal(m) * 100, 1)}%` : base; },
        footer: items => { const m = items[0] && monthOf(items[0]); return m ? `Tổng bốn nhóm: ${nf(impTotal(m), 0)} triệu USD` : ''; }};
    }});
  }
  card.querySelector('.pw-src')?.remove();
  foot(host, `Nguồn: ${customsSrc} · Kỳ cuối: ${monLab(T(IMP_MONTHS.at(-1) + '-01'))}`);
  note(host, 'Giá trị nhập khẩu theo kim ngạch (USD), chưa loại trừ biến động giá. Nhóm “Nguyên phụ liệu dệt, may, da, giày” có phạm vi rộng hơn riêng ngành dệt may (gồm cả nguyên phụ liệu da, giày). Bốn nhóm là các dòng riêng trong biểu Hải quan, không cộng trùng.');
})();

/* ---- chart 2: tăng trưởng nhập khẩu (đường) ---- */
(function importGrowth() {
  const host = document.getElementById('chImpYoy'); if (!host || IMP_MONTHS.length < 14) return;
  const SER = [{id: 'total', label: 'Tổng 4 nhóm (gồm nguyên phụ liệu)', color: COL.grey, get: m => impTotal(m)}, {id: 'in3', label: 'Vải + bông + xơ sợi (3 nhóm, như chỉ báo Chu kỳ)', color: COL.orange, get: m => impVal(0, m) + impVal(2, m) + impVal(3, m)}, ...IMP.map(([k, n, c], i) => ({id: k, label: n, color: c, get: m => impVal(i, m)}))];
  const st = {mode: 'm', on: new Set(['total', 'in3', 'imp_fabric'])};
  const C = window.TXIN_CALC, has = m => IMP_MONTHS.includes(m);
  const growth = (s, m) => C.growthMonthly(s.get, has, m, st.mode);
  const points = s => IMP_MONTHS.map(m => { const g = growth(s, m); return g == null ? null : [T(m + '-01'), g]; }).filter(Boolean);
  const mode = () => st.mode === 'm' ? 'YoY tháng' : '3 tháng gần nhất so với cùng kỳ';
  mountChart(host, {
    legend: () => SER.map(s => ({label: s.label, color: s.color, kind: 'line', on: st.on.has(s.id), toggle: () => { st.on.has(s.id) ? st.on.delete(s.id) : st.on.add(s.id); }})),
    controls: redraw => [seg('Cách tính', [['m', 'YoY tháng'], ['3m', '3 tháng so cùng kỳ', '3 tháng gần nhất so với đúng 3 tháng cùng kỳ năm trước']], () => st.mode, k => { st.mode = k; redraw(); })],
    spec: () => {
      const series = SER.map(s => ({id: s.id, label: s.label, color: s.color, kind: 'line', axis: 'L', visible: st.on.has(s.id), points: points(s), width: s.id === 'total' || s.id === 'in3' ? 2.6 : 1.9}));
      const first = series.find(s => s.points.length)?.points[0][0] ?? T('2016-01-01');
      return {x0: first, x1: T(IMP_MONTHS.at(-1) + '-01'), height: 290, aria: 'Tăng trưởng nhập khẩu nguyên liệu dệt may so với cùng kỳ, %', axisL: {zero: true, fmt: v => `${v > 0 ? '+' : ''}${nf(v, 0)}%`, unit: '% so cùng kỳ'}, series, snap: IMP_MONTHS.map(m => T(m + '-01')),
        endFmt: v => `${sg(v, 1)}%`, tip: t => { const m = new Date(t).toISOString().slice(0, 7), rows = series.filter(s => s.visible).map(s => { const g = (s.points.find(p => p[0] === t) || [])[1]; return {label: s.label, color: s.color, value: g == null ? '—' : `${sg(g, 1)}%`}; });
          rows.push({label: 'Kim ngạch tổng 4 nhóm', value: `${nf(impTotal(m), 0)} triệu USD`}, {label: 'Kim ngạch 3 nhóm (vải, bông, xơ sợi)', value: `${nf(impVal(0, m) + impVal(2, m) + impVal(3, m), 0)} triệu USD`}, {label: 'Cách tính', value: mode()}); return {title: monLab(t), rows}; }};
    },
    table: () => ({head: ['Tháng', ...SER.map(s => s.label)], rows: IMP_MONTHS.slice().reverse().map(m => [monLab(T(m + '-01')), ...SER.map(s => { const g = growth(s, m); return g == null ? null : `${sg(g, 1)}%`; })])})
  });
  foot(host, `Nguồn: ${customsSrc} · Kỳ cuối: ${monLab(T(IMP_MONTHS.at(-1) + '-01'))}`);
  note(host, 'Tăng trưởng kim ngạch nhập khẩu (giá × lượng), không phải tăng trưởng khối lượng nguyên liệu. “3 tháng so cùng kỳ”: tổng kim ngạch 3 tháng gần nhất so với đúng 3 tháng năm trước. Nhóm “Nguyên phụ liệu dệt, may, da, giày” có phạm vi rộng hơn riêng ngành dệt may. Đường “3 nhóm” (vải + bông + xơ sợi, không gồm nguyên phụ liệu) cùng định nghĩa với chỉ báo “Nhập khẩu vải, bông, xơ sợi” ở tab Chu kỳ ngành; đường “Tổng 4 nhóm” là số mặc định của chart này nên hai tab có thể cho tăng trưởng khác nhau.');
})();


/* ================= 3.2 Áp lực chi phí sản xuất ================= */
const C = window.TXIN_CALC;
const sd = d => { const m = /^(NĐ|QĐ)\s+(\d+)\/(\d{4})?/.exec(d || ''); return m ? `${m[1]} ${m[2]}${m[1] === 'NĐ' && m[3] ? '/' + m[3] : ''}` : String(d || ''); };
const docNote = r => r.doc_checked === false ? [{label: 'Ghi chú', value: 'chưa đọc toàn văn gốc; số khớp ở nhiều nguồn'}] : [];
const aLink = (name, url) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a>` : esc(name);
const WAGES = IN?.vietnam_regional_minimum_wage, TARIFF = IN?.vietnam_industrial_electricity_tariff, CPI = IN?.vietnam_cpi_index, INCOME = IN?.textile_average_worker_income;
const WREC = WAGES ? WAGES.records.filter(r => T(r.effective) <= TODAY) : [];
const REG = [['r1', 'Vùng I', COL.navy], ['r2', 'Vùng II', COL.teal], ['r3', 'Vùng III', COL.gold], ['r4', 'Vùng IV', COL.plum]];
const X15 = T('2015-01-01');

/* ---- chart 3: lương tối thiểu theo vùng (đường bậc thang theo ngày hiệu lực) ---- */
(function minWage() {
  const host = document.getElementById('chMinWage'); if (!host || !WAGES) return;
  const future = WAGES.records.filter(r => T(r.effective) > TODAY), on = new Set(REG.map(r => r[0]));
  const pts = k => { const o = []; WREC.forEach(r => { const t = T(r.effective); if (t <= X15) { o.length = 0; o.push([X15, r[k] / 1e6]); } else o.push([t, r[k] / 1e6]); }); return o; };
  const marks = WREC.filter(r => T(r.effective) >= X15).map(r => ({t: T(r.effective), label: sd(r.decision), rec: r}));
  mountChart(host, {
    legend: () => REG.map(([k, n, c]) => ({label: n, color: c, kind: 'line', on: on.has(k), toggle: () => { on.has(k) ? on.delete(k) : on.add(k); }})),
    spec: () => ({x0: X15, x1: TODAY, height: 290, markLabels: true, marks, aria: 'Lương tối thiểu tháng theo vùng I–IV, triệu đồng, theo ngày hiệu lực', axisL: {zero: false, fmt: v => nf(v, 1), unit: 'triệu đồng/tháng'},
      series: REG.map(([k, n, c]) => ({id: k, label: n, color: c, kind: 'step', axis: 'L', visible: on.has(k), points: pts(k)})), endFmt: v => nf(v, 2),
      tip: (t, near) => { const i = WREC.reduce((b, r, j) => T(r.effective) <= t ? j : b, -1); if (i < 0) return null; const r = WREC[i], p = WREC[i - 1];
        const rows = REG.filter(([k]) => on.has(k)).map(([k, n, c]) => ({label: n, color: c, value: `${nf(r[k] / 1e6, 2)} triệu đồng` + (p ? ` · ${sg((r[k] - p[k]) / 1000, 0)} nghìn (${sg((r[k] / p[k] - 1) * 100, 1)}%)` : '')}));
        rows.push({label: 'Văn bản', value: r.decision}, {label: 'Hiệu lực từ', value: dmy(T(r.effective))}, ...docNote(r));
        return {title: near ? `Điều chỉnh ${dmy(near.t)}` : dmy(t), rows}; }}),
    table: () => ({head: ['Hiệu lực từ', 'Văn bản', 'Vùng I', 'Vùng II', 'Vùng III', 'Vùng IV'], rows: [...future, ...WREC.slice().reverse()].map(r => [dmy(T(r.effective)) + (T(r.effective) > TODAY ? ' (chưa hiệu lực)' : ''), aLink(r.decision, r.url) + (r.doc_checked === false ? ' *' : ''), ...['r1', 'r2', 'r3', 'r4'].map(k => nf(r[k] / 1e6, 2))])})
  });
  foot(host, `Nguồn: ${srcLink('Cổng thông tin điện tử Chính phủ', 'https://vanban.chinhphu.vn/')} · ${srcLink('CSDL quốc gia về văn bản pháp luật', 'https://vbpl.vn/')} · hiệu lực mới nhất ${dmy(T(WREC.at(-1).effective))}`);
  const unchecked = WREC.filter(r => r.doc_checked === false && T(r.effective) >= X15).map(r => sd(r.decision));
  note(host, 'Mức lương tối thiểu theo quy định (mức sàn), không phải tiền lương hay thu nhập thực tế của người lao động. Giữ nguyên mức đến ngày điều chỉnh kế tiếp, không nội suy; mốc theo ngày bắt đầu áp dụng mức (có thể khác ngày nghị định có hiệu lực).' +
    (future.length ? ` ${future.map(r => `${esc(sd(r.decision))} đã ban hành, từ ${dmy(T(r.effective))}: vùng I ${nf(r.r1 / 1e6, 2)}, II ${nf(r.r2 / 1e6, 2)}, III ${nf(r.r3 / 1e6, 2)}, IV ${nf(r.r4 / 1e6, 2)} triệu đồng (chưa có hiệu lực nên chưa vẽ)`).join('; ')}.` : '') +
    (unchecked.length ? ` ${unchecked.join(', ')}: chưa mở được toàn văn gốc, bốn mức đọc từ bản tin và báo chí khớp nhau (bảng đánh dấu *).` : ''));
})();

/* ---- chart 4: thu nhập bình quân người lao động (cột) + tăng trưởng so năm trước (đường) ---- */
(function income() {
  const host = document.getElementById('chIncome'); if (!host || !INCOME?.series?.length) return;
  const SER = INCOME.series, st = {key: SER.find(s => s.key === 'tcm') ? 'tcm' : SER[0].key, yoy: true};
  const cur = () => SER.find(s => s.key === st.key);
  const sel = make('select', 'tix-sel'); sel.setAttribute('aria-label', 'Chuỗi thu nhập');
  [...new Set(SER.map(s => s.group))].forEach(g => { const og = document.createElement('optgroup'); og.label = g; SER.filter(s => s.group === g).forEach(s => og.append(new Option(s.label, s.key))); sel.append(og); });
  sel.value = st.key;
  const scopeEl = make('div', 'tix-scope');
  const refresh = () => {
    const s = cur(); scopeEl.innerHTML = `<b>Phạm vi:</b> ${esc(s.scope)}`;
    foot(host, `Nguồn: ${esc(s.group)} · ${esc(s.label)} · ${s.records.slice(0, 1).concat(s.records.slice(-1)).map(r => aLink(r.period, r.url)).join(' … ')}`);
    note(host, `<b>Định nghĩa của chuỗi:</b> ${esc(s.definition)}${s.note ? ' ' + esc(s.note) : ''}<br>Mỗi chuỗi một nguồn và một định nghĩa riêng, không ghép. Chưa có số liệu chính thức riêng ngành dệt may: NSO không tách dệt hay may mặc. ` +
      `Số “khoảng 11,7 triệu đồng/tháng” (2025) từng hiện trên dashboard: ${esc(INCOME.claim_checked.result)}`);
  };
  mountChart(host, {
    legend: () => [{label: 'Thu nhập bình quân (cột)', color: COL.navy, kind: 'dot', on: true, disabled: true}, {label: 'Tăng trưởng so với năm trước (đường, trục phải)', color: COL.orange, kind: 'line', on: st.yoy, toggle: () => { st.yoy = !st.yoy; }}],
    controls: redraw => { sel.addEventListener('change', () => { st.key = sel.value; refresh(); redraw(); }); return [sel]; },
    spec: () => { const s = cur(), pts = s.records.map(r => [Date.UTC(+r.period, 6, 1), r.value]), yo = C.yoyAnnual(s.records.map(r => ({year: +r.period, value: r.value}))).filter(y => y.yoy != null).map(y => [Date.UTC(y.year, 6, 1), y.yoy]);
      return {x0: pts[0][0], x1: pts.at(-1)[0], xpad: 200 * 864e5, cat: true, endLabels: false, height: 290, aria: `Thu nhập bình quân người lao động: ${s.label}`, axisL: {zero: true, fmt: v => nf(v, 0), unit: s.unit}, axisR: yo.length ? {zero: true, fmt: v => `${sg(v, 0)}%`, unit: '% YoY', zeroLine: true} : null,
        series: [{id: 'inc', label: 'Thu nhập bình quân', color: COL.navy, kind: 'col', axis: 'L', points: pts, labelFmt: v => nf(v, 1)}, {id: 'yoy', label: 'Tăng trưởng so với năm trước', color: COL.orange, kind: 'line', dots: true, axis: 'R', visible: st.yoy, points: yo}], snap: pts.map(p => p[0]),
        tip: t => { const r = s.records.find(q => Date.UTC(+q.period, 6, 1) === t), y = (yo.find(p => p[0] === t) || [])[1]; if (!r) return null;
          const rows = [{label: s.label, color: COL.navy, value: `${nf(r.value, 2)} ${s.unit}`}]; if (y != null) rows.push({label: 'So với năm trước', color: COL.orange, value: `${sg(y, 1)}%`}); else rows.push({label: 'So với năm trước', value: 'không có số năm liền trước'});
          if (r.note) rows.push({label: 'Ghi chú', value: r.note}); return {title: `Năm ${r.period}`, rows}; }}; },
    table: () => { const s = cur(), yo = Object.fromEntries(C.yoyAnnual(s.records.map(r => ({year: +r.period, value: r.value}))).map(y => [y.year, y.yoy])); return {head: ['Năm', `Thu nhập (${s.unit})`, 'So với năm trước', 'Nguồn'], rows: s.records.slice().reverse().map(r => [r.period, nf(r.value, 2), yo[+r.period] == null ? null : `${sg(yo[+r.period], 1)}%`, aLink('mở nguồn', r.url)])}; }
  });
  host.querySelector('.tix-plot').before(scopeEl); refresh();
})();

/* ---- chart 5: biểu giá điện ngành sản xuất (đường bậc thang theo ngày hiệu lực) ---- */
(function power() {
  const host = document.getElementById('chPower'); if (!host || !TARIFF) return;
  const TR = TARIFF.records, RA = TARIFF.retail_avg_extra, st = {lv: 'v110', on: new Set(['normal', 'off', 'peak'])};
  const NEW_T = TR.find(r => r.regime === 'new') ? T(TR.find(r => r.regime === 'new').effective) : null;
  const SLOTS = [['normal', 'Giờ bình thường', COL.navy], ['off', 'Giờ thấp điểm', COL.teal], ['peak', 'Giờ cao điểm', '#d1583f']];
  const LV = [['v110', '≥ 110 kV', 'Từ 110 kV trở lên (từ 01/11/2026: từ 220 kV trở lên)'], ['v22', '22–<110 kV', 'Từ 22 kV đến dưới 110 kV (từ 01/11/2026: trên 35 kV đến dưới 220 kV)'], ['v6', '6–<22 kV', 'Từ 6 kV đến dưới 22 kV (từ 01/11/2026: trên 1 kV đến 35 kV)'], ['vlow', '< 6 kV', 'Dưới 6 kV (từ 01/11/2026: đến 1 kV)'], ['avg', 'Bình quân bán lẻ', 'Giá bán lẻ điện bình quân toàn quốc (không phải giá nhà máy dệt may phải trả)']];
  const lvName = (lv, r) => TARIFF.levels[r.regime === 'new' ? 'new' : 'old'][lv];
  const carry = (arr, get) => { const o = []; arr.forEach(r => { const t = T(r.effective); if (t <= X15) { o.length = 0; o.push([X15, get(r)]); } else o.push([t, get(r)]); }); return o; };
  const marksOf = arr => arr.filter(r => T(r.effective) >= X15).map(r => ({t: T(r.effective), label: sd(r.decision) + (r.regime === 'new' ? ' · đổi cấp điện áp' : ''), rec: r}));
  const shortDec = r => r.decision.replace(/\s*\(cùng.*$/, '');
  mountChart(host, {
    legend: () => st.lv === 'avg' ? [{label: 'Giá bán lẻ điện bình quân', color: COL.gold, kind: 'line', on: true, disabled: true}] : SLOTS.map(([k, n, c]) => ({label: n, color: c, kind: 'line', on: st.on.has(k), toggle: () => { st.on.has(k) ? st.on.delete(k) : st.on.add(k); }})),
    controls: redraw => [seg('Cấp điện áp', LV.map(([k, t, ti]) => [k, t, ti]), () => st.lv, k => { st.lv = k; redraw(); })],
    spec: () => {
      if (st.lv === 'avg') { const pts = carry(RA, r => r.price);
        return {x0: X15, x1: TODAY, height: 290, markLabels: true, marks: RA.filter(r => T(r.effective) >= X15).map(r => ({t: T(r.effective), label: sd(r.decision), rec: r})), aria: 'Giá bán lẻ điện bình quân, đồng/kWh, theo ngày hiệu lực', axisL: {zero: false, fmt: v => nf(v, 0), unit: 'đồng/kWh'},
          series: [{id: 'avg', label: 'Giá bán lẻ bình quân', color: COL.gold, kind: 'step', axis: 'L', points: pts}], endFmt: v => nf(v, 0),
          tip: (t, near) => { const r = RA.reduce((b, q) => T(q.effective) <= t ? q : b, null); if (!r) return null; return {title: near ? `Điều chỉnh ${dmy(near.t)}` : dmy(t), rows: [{label: 'Giá bán lẻ bình quân', color: COL.gold, value: `${nf(r.price, 2)} đồng/kWh`}, {label: 'Thay đổi', value: String(r.change)}, {label: 'Văn bản', value: r.decision}, {label: 'Hiệu lực từ', value: dmy(T(r.effective))}, ...docNote(r)]}; }}; }
      const series = SLOTS.map(([k, n, c]) => ({id: k, label: n, color: c, kind: 'step', axis: 'L', visible: st.on.has(k), points: carry(TR, r => r[st.lv][k]), breakAt: NEW_T}));
      return {x0: X15, x1: TODAY, height: 290, markLabels: true, marks: marksOf(TR), aria: `Biểu giá điện ngành sản xuất, cấp điện áp ${LV.find(l => l[0] === st.lv)[1]}, đồng/kWh`, axisL: {zero: false, fmt: v => nf(v, 0), unit: 'đồng/kWh, chưa gồm VAT'}, series, endFmt: v => nf(v, 0),
        tip: (t, near) => { const r = TR.reduce((b, q) => T(q.effective) <= t ? q : b, null); if (!r) return null; const p = TR[TR.indexOf(r) - 1];
          const rows = SLOTS.filter(([k]) => st.on.has(k)).map(([k, n, c]) => ({label: n, color: c, value: `${nf(r[st.lv][k], 0)} đồng/kWh` + (p && p.regime === r.regime ? ` (${sg((r[st.lv][k] / p[st.lv][k] - 1) * 100, 1)}%)` : '')}));
          rows.push({label: 'Cấp điện áp', value: lvName(st.lv, r) + (r.regime === 'new' ? ' · cấp mới, không tương đương cấp cũ' : '')}, {label: 'Văn bản', value: shortDec(r)}, {label: 'Hiệu lực từ', value: dmy(T(r.effective))}, ...docNote(r));
          return {title: near ? `Điều chỉnh ${dmy(near.t)}` : dmy(t), rows}; }};
    },
    table: () => st.lv === 'avg' ? {head: ['Hiệu lực từ', 'Văn bản', 'Giá bình quân (đồng/kWh)', 'Thay đổi'], rows: RA.slice().reverse().map(r => [dmy(T(r.effective)), aLink(r.decision, r.url) + (r.doc_checked === false ? ' *' : ''), nf(r.price, 2), esc(r.change)])}
      : {head: ['Hiệu lực từ', 'Văn bản', 'Cấp điện áp', 'Bình thường', 'Thấp điểm', 'Cao điểm'], rows: TR.slice().reverse().map(r => [dmy(T(r.effective)), aLink(shortDec(r), r.url) + (r.doc_checked === false ? ' *' : ''), esc(lvName(st.lv, r)), nf(r[st.lv].normal, 0), nf(r[st.lv].off, 0), nf(r[st.lv].peak, 0)])}
  });
  foot(host, `Nguồn: ${srcLink('Bộ Công Thương', 'https://moit.gov.vn/')} · ${srcLink('EVN', 'https://www.evn.com.vn/')} · các quyết định giá bán điện (số văn bản từng mốc ở tooltip, link ở bảng) · hiệu lực mới nhất ${dmy(T(TR.at(-1).effective))}`);
  note(host, 'Biểu giá bán lẻ điện ngành sản xuất (đồng/kWh, chưa gồm VAT), giữ nguyên đến ngày điều chỉnh kế tiếp. Đây không phải giá điện thực tế nhà máy dệt may phải trả: chưa có cơ cấu tiêu thụ theo khung giờ và cấp điện áp. ' +
    (NEW_T ? `Từ ${dmy(NEW_T)} cấp điện áp chia lại (từ 220 kV trở lên; trên 35 kV đến dưới 220 kV; trên 1 kV đến 35 kV; đến 1 kV) và khung giờ đổi, nên đoạn nét đứt không tương đương cấp cũ cùng vị trí. ` : '') +
    (TR.some(r => r.doc_checked === false) ? `Mốc ${TR.filter(r => r.doc_checked === false).map(r => sd(r.decision)).join(', ')} chưa mở được văn bản gốc, bảng giá khớp ở ba nguồn (bảng đánh dấu *).` : ''));
})();

/* ---- chart 6: chỉ số chi phí đầu vào (cùng kỳ gốc = 100, bình quân năm) ---- */
(function costIndex() {
  const host = document.getElementById('chCostIdx'); if (!host || !WAGES || !TARIFF || !CPI) return;
  const inc = INCOME?.series || [], oldTR = TARIFF.records.filter(r => r.regime !== 'new'), newRec = TARIFF.records.find(r => r.regime === 'new'), NEW_YEAR = newRec ? +newRec.effective.slice(0, 4) : 9999;
  const cpiYears = [...new Set(CPI.records.map(r => +r.period.slice(0, 4)))].filter(y => C.annualAvgMonthly(CPI.records, y) != null);
  const LAST = Math.min(cpiYears.at(-1), NEW_YEAR - 1, new Date(TODAY).getUTCFullYear() - 1), YEARS = Array.from({length: LAST - 2015 + 1}, (_, i) => 2015 + i);
  const st = {base: 'auto', inc: inc.find(s => s.key === 'tcm') ? 'tcm' : inc[0]?.key, on: new Set(['r1', 'inc', 'pw', 'cpi'])};
  const incSeries = () => inc.find(s => s.key === st.inc);
  const raw = {};
  REG.forEach(([k]) => { raw[k] = Object.fromEntries(YEARS.map(y => [y, C.annualAvgStep(WREC, r => r[k], y)])); });
  raw.pw = Object.fromEntries(YEARS.map(y => [y, C.annualAvgStep(oldTR, r => r.v22.normal, y)]));
  raw.cpi = Object.fromEntries(YEARS.map(y => [y, C.annualAvgMonthly(CPI.records, y)]));
  const incRaw = () => Object.fromEntries((incSeries()?.records || []).map(r => [+r.period, r.value]).filter(([y]) => y <= LAST));
  const ALL = () => [...REG.map(([k, n, c]) => ({id: k, label: `Lương ${n.replace('Vùng', 'vùng')}`, color: c, vals: raw[k], fmt: v => `${nf(v / 1e6, 2)} triệu đồng`})),
    ...(inc.length ? [{id: 'inc', label: `Thu nhập BQ (${incSeries().label.split(' · ')[0]})`, color: '#27af95', vals: incRaw(), fmt: v => `${nf(v, 1)} triệu đồng`}] : []),
    {id: 'pw', label: 'Giá điện sản xuất (giờ bình thường)', color: COL.orange, vals: raw.pw, fmt: v => `${nf(v, 0)} đồng/kWh`},
    {id: 'cpi', label: 'CPI', color: COL.grey, vals: raw.cpi, fmt: v => nf(v, 1)}];
  const firstYear = s => { const y = Object.keys(s.vals).filter(k => s.vals[k] != null).map(Number); return y.length ? Math.min(...y) : 9999; };
  const autoBase = () => Math.max(...ALL().filter(s => st.on.has(s.id)).map(firstYear), 2015);
  const baseYear = () => st.base === 'auto' ? autoBase() : +st.base;
  const idxOf = s => C.indexTo(Object.fromEntries(Object.entries(s.vals).filter(([, v]) => v != null)), baseYear());
  const sel = inc.length ? make('select', 'tix-sel') : null;
  if (sel) { inc.forEach(s => sel.append(new Option('Thu nhập: ' + s.label, s.key))); sel.value = st.inc; sel.setAttribute('aria-label', 'Chuỗi thu nhập dùng cho chỉ số'); }
  let baseSeg;
  const upd = () => { const b = baseSeg?.querySelector('[data-k="auto"]'); if (b) b.textContent = `Đủ dữ liệu (${autoBase()})`; };
  mountChart(host, {
    legend: () => ALL().map(s => { const ok = !!idxOf(s); return {label: s.label, color: s.color, kind: 'line', on: st.on.has(s.id) && ok, disabled: !ok, title: ok ? '' : `Không có số năm gốc ${baseYear()}`, toggle: () => { st.on.has(s.id) ? st.on.delete(s.id) : st.on.add(s.id); }}; }),
    controls: redraw => { baseSeg = seg('Năm gốc', [['2015', 'Gốc 2015'], ['2020', 'Gốc 2020'], ['auto', 'Đủ dữ liệu']], () => st.base, k => { st.base = k; redraw(); }); const out = [baseSeg];
      if (sel) { sel.addEventListener('change', () => { st.inc = sel.value; redraw(); }); out.push(sel); } return out; },
    spec: () => { upd(); const b = baseYear(), series = ALL().map(s => { const ix = idxOf(s), pts = ix ? YEARS.filter(y => ix[y] != null).map(y => [Date.UTC(y, 6, 1), ix[y]]) : [];
        return {id: s.id, label: s.label, color: s.color, kind: 'line', dots: true, axis: 'L', visible: st.on.has(s.id) && !!ix, points: pts, _s: s}; });
      return {x0: Date.UTC(b, 6, 1), x1: Date.UTC(LAST, 6, 1), xpad: 120 * 864e5, cat: true, height: 290, refY: 100, aria: `Chỉ số chi phí đầu vào, năm gốc ${b} = 100`, axisL: {zero: false, fmt: v => nf(v, 0), unit: `chỉ số, ${b} = 100`}, series, endFmt: v => nf(v, 0), snap: YEARS.filter(y => y >= b).map(y => Date.UTC(y, 6, 1)),
        tip: t => { const y = new Date(t).getUTCFullYear(), rows = series.filter(s => s.visible).map(s => { const p = s.points.find(q => q[0] === t); if (!p) return {label: s.label, color: s.color, value: '—'}; const ss = s._s;
            return {label: s.label, color: s.color, value: `${nf(p[1], 1)} (${sg(p[1] - 100, 1)}% từ ${b}) · ${ss.fmt(ss.vals[b])} → ${ss.fmt(ss.vals[y])}`}; });
          return {title: `Năm ${y} · năm gốc ${b} = 100`, rows}; }}; },
    table: () => { const b = baseYear(), vs = ALL().filter(s => st.on.has(s.id) && idxOf(s)); return {head: ['Năm', ...vs.map(s => s.label)], rows: YEARS.filter(y => y >= b).reverse().map(y => [String(y), ...vs.map(s => { const ix = idxOf(s); return ix[y] == null ? null : `${nf(ix[y], 1)} (${s.fmt(s.vals[y])})`; })])}; }
  });
  foot(host, `Nguồn: ${srcLink('Chính phủ', 'https://vanban.chinhphu.vn/')} (lương) · ${srcLink('Bộ Công Thương', 'https://moit.gov.vn/')}, ${srcLink('EVN', 'https://www.evn.com.vn/')} (giá điện) · ${srcLink('Cục Thống kê', CPI.source.url)} qua WiData (CPI) · thu nhập: nguồn của chuỗi đang chọn`);
  note(host, `Chỉ số = giá trị năm t ÷ giá trị năm gốc × 100, tính trên <b>bình quân năm</b>: lương và giá điện là mức theo ngày hiệu lực, bình quân gia quyền theo số ngày trong năm; CPI là bình quân 12 tháng của chuỗi chỉ số (không dùng lạm phát YoY); thu nhập là số công bố của năm. ` +
    `Đến năm ${LAST} (năm gần nhất đủ số liệu mọi chuỗi). Thu nhập chỉ phản ánh phạm vi của chuỗi đang chọn, không đại diện toàn ngành. Đây không phải chỉ số tổng chi phí sản xuất ngành dệt may vì chưa có trọng số chi phí thực tế.`);
})();
})();
