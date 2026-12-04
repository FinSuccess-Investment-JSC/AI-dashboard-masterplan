/* Xuất khẩu hàng dệt, may: kim ngạch năm (dm-42, #txAnnual) và cơ cấu thị trường (dm-43, #txMarkets).
   Dữ liệu: window.TEXTILE_EXPORT (data/textile-export.js ← data/textile/export_markets.json,
   scripts/build_textile_export.py), lưu triệu USD; đổi sang tỷ USD chỉ khi hiển thị.
   Tỷ trọng luôn chia cho tổng cả nước; "Khác" = tổng cả nước − các thị trường đang hiện.
   Năm dở (ytd) chỉ ở dải lũy kế và bộ chọn kỳ, không vào chuỗi năm; chỉ so cùng kỳ.
   Chỉ mô tả dữ liệu, không nhận định. Kiểu chung: app/textile-export.css (.txf-*, .txm-*). */
(() => {
'use strict';
if (document.body.dataset.sector !== 'textile') return;
const D = window.TEXTILE_EXPORT;
if (!D || !(D.annual || []).length) return;

const NS = 'http://www.w3.org/2000/svg';
const NAVY = '#315C91', ORANGE = '#E07B24';
const nf = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => Number.isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const bn = v => v / 1000;
const cls = v => v > 0 ? 'up' : v < 0 ? 'dn' : '';
const make = (tag, c, html) => { const n = document.createElement(tag); if (c) n.className = c; if (html != null) n.innerHTML = html; return n; };
const svgEl = (tag, a, text) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (text != null) n.textContent = text; return n; };
const tipOn = (e, title, rows) => typeof showTip === 'function' && showTip(e, title, rows);
const tipMove = e => typeof moveTip === 'function' && moveTip(e);
const tipOff = () => typeof hideTip === 'function' && hideTip();
function hover(node, fn) {
  node.addEventListener('pointerenter', e => fn(e));
  node.addEventListener('pointermove', tipMove);
  node.addEventListener('pointerleave', tipOff);
  node.addEventListener('focus', () => { const b = node.getBoundingClientRect(); fn({clientX: b.left + b.width / 2, clientY: b.top + 30}); });
  node.addEventListener('blur', tipOff);
}
function seg(label, list, get, set) {
  const g = make('div', 'txf-seg'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label);
  list.forEach(([k, t]) => { const b = make('button', '', t); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', String(get() === k));
    b.addEventListener('click', () => { set(k); g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.k === k))); });
    g.append(b); });
  return g;
}
function niceStep(span, n) { const raw = (span || 1) / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), k = raw / mag; return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 2.5 ? 2.5 : k <= 5 ? 5 : 10) * mag; }
function sizer(plot, draw) {  // vẽ theo chiều rộng thật; khung ẩn (0px) thì chờ tới khi hiện
  let lastW = -1;
  const redraw = () => { const w = Math.round(plot.clientWidth); if (w > 0 && Math.abs(w - lastW) > 8) { lastW = w; draw(); } };
  draw();
  if (window.ResizeObserver) new ResizeObserver(redraw).observe(plot); else window.addEventListener('resize', redraw);
}
function source(card, period) {
  if (!card) return;
  const s = D.sources || [], a = x => `<a href="${x.url}" target="_blank" rel="noopener">${x.name}</a>`;
  const rest = s.slice(1).filter((x, i, arr) => arr.findIndex(z => z.name === x.name) === i);  // một link mỗi nguồn
  const n = make('div', 'pw-src', `Nguồn: ${a(s[0])}, tổng hợp qua ${rest.map(a).join(', ')} · Nhóm “Hàng dệt, may” · Kỳ cuối: ${period}`);
  card.append(n); card.dataset.refreshStatus = 'loaded';
}

/* ---------- Số dẫn xuất ---------- */
const TOT = {}; D.annual.forEach(r => { TOT[r.year] = r.total; });
const AN = D.annual.map(r => {
  const p = TOT[r.year - 1];
  return {year: r.year, total: r.total, yoy: p ? (r.total / p - 1) * 100 : null, diff: p ? r.total - p : null};
});
const FIRST = AN[0], LAST = AN.at(-1), Y = D.ytd || null;
const cagr = (a, b) => b.year > a.year && a.total > 0 ? (Math.pow(b.total / a.total, 1 / (b.year - a.year)) - 1) * 100 : null;
const ROUNDED = new Set(Object.keys(D.notes || {}).flatMap(k => { const m = k.match(/^(\d{4})-(\d{4})$/); return m ? Array.from({length: m[2] - m[1] + 1}, (_, i) => +m[1] + i) : []; }));

/* ---------- Module 1 · Kim ngạch năm ---------- */
(function annual() {
  const host = document.getElementById('txAnnual'); if (!host) return;
  const card = host.closest('.card');
  const sub = card?.querySelector('.chart-sub'); if (sub) sub.textContent = `Việt Nam | ${FIRST.year}–${LAST.year}`;
  const st = {range: 'all'};
  const legend = make('div', 'txf-legend', `<span class="li"><span class="dot" style="background:${NAVY}"></span>Kim ngạch (tỷ USD)</span><span class="li"><span class="ln" style="background:${ORANGE}"></span>Tăng trưởng so với năm trước (trục phải)</span>`);
  const plot = make('div', 'txf-plot');
  const bar = make('div', 'txf-bar');
  bar.append(legend, make('span', 'txf-gap'), seg('Khoảng thời gian', [['5', '5 năm'], ['10', '10 năm'], ['all', 'Tất cả']], () => st.range, k => { st.range = k; draw(); }));
  host.replaceChildren(bar, plot);
  if (Y && Number.isFinite(Y.total)) host.append(make('div', 'txf-ytd', `<strong>${Y.period}</strong><span><i>Kim ngạch</i> <b>${nf(bn(Y.total), 2)} tỷ USD</b>${Number.isFinite(Y.yoy) ? ` <em class="${cls(Y.yoy)}">${sg(Y.yoy, 1)}% so với cùng kỳ</em>` : ''}</span>`));
  source(card, Y ? Y.period : String(LAST.year));

  function tip(e, r) {
    const rows = [{label: 'Kim ngạch', value: `${nf(bn(r.total), 2)} tỷ USD`, color: NAVY}];
    if (Number.isFinite(r.yoy)) rows.push({label: 'Tăng trưởng so với năm trước', value: `${sg(r.yoy, 1)}%`, color: ORANGE});
    if (Number.isFinite(r.diff)) rows.push({label: 'Tăng/giảm so với năm trước', value: `${sg(bn(r.diff), 2)} tỷ USD`});
    if (ROUNDED.has(r.year)) rows.push({label: 'Ghi chú', value: 'số làm tròn'});
    tipOn(e, `Năm ${r.year}`, rows);
  }
  function draw() {
    const rs = st.range === 'all' ? AN : AN.slice(-Number(st.range));
    const W = Math.max(320, Math.round(plot.clientWidth) || 960), narrow = W < 560, H = narrow ? 300 : 350;
    const padL = 40, padR = 46, padT = 24, padB = 28, pw = W - padL - padR, ph = H - padT - padB;
    const n = rs.length, band = pw / n, bw = Math.min(52, band * 0.64);
    const maxV = Math.max(...rs.map(r => bn(r.total))), stepL = niceStep(maxV * 1.12, 4), topL = Math.ceil(maxV * 1.12 / stepL) * stepL;
    const ys = rs.map(r => r.yoy).filter(Number.isFinite);
    const lo0 = Math.min(0, ...ys), hi0 = Math.max(0, ...ys), stepR = niceStep(hi0 - lo0 || 10, 4);
    const loR = Math.floor(lo0 / stepR) * stepR, hiR0 = Math.ceil(hi0 / stepR) * stepR;
    const hiR = hiR0 + (hiR0 - loR) * 0.45;  // chừa phần trên cho nhãn kim ngạch
    const yL = v => padT + ph - v / topL * ph, yR = v => padT + ph - (v - loR) / (hiR - loR) * ph;
    const svg = svgEl('svg', {viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, class: 'chartsvg txf-svg', role: 'img', 'aria-label': 'Kim ngạch xuất khẩu hàng dệt may theo năm, tỷ USD, và tăng trưởng so với năm trước'});
    for (let v = 0; v <= topL + 1e-9; v += stepL) {
      svg.append(svgEl('line', {x1: padL, x2: W - padR, y1: yL(v), y2: yL(v), class: v ? 'txf-grid' : 'txf-axis'}));
      svg.append(svgEl('text', {x: padL - 6, y: yL(v) + 3.5, 'text-anchor': 'end', class: 'txf-tick'}, nf(v, stepL < 1 ? 1 : 0)));
    }
    for (let v = loR; v <= hiR0 + 1e-9; v += stepR) svg.append(svgEl('text', {x: W - padR + 6, y: yR(v) + 3.5, class: 'txf-tick'}, `${v > 0 ? '+' : ''}${nf(v, 0)}%`));
    svg.append(svgEl('text', {x: 2, y: 11, class: 'txf-unit'}, 'tỷ USD'));
    svg.append(svgEl('text', {x: W - 2, y: 11, 'text-anchor': 'end', class: 'txf-unit'}, '%'));
    const showAll = band >= 30;
    rs.forEach((r, i) => {
      const cx = padL + band * i + band / 2, y1 = yL(bn(r.total));
      svg.append(svgEl('rect', {x: cx - bw / 2, y: y1, width: bw, height: yL(0) - y1, rx: 2, fill: NAVY}));
      if (showAll || i === n - 1) svg.append(svgEl('text', {x: cx, y: y1 - 6, 'text-anchor': 'middle', class: 'txf-bar-v'}, nf(bn(r.total), 1)));
      svg.append(svgEl('text', {x: cx, y: H - 9, 'text-anchor': 'middle', class: 'txf-cat'}, narrow && n > 6 ? `'${String(r.year).slice(2)}` : r.year));
    });
    svg.append(svgEl('line', {x1: padL, x2: W - padR, y1: yR(0), y2: yR(0), class: 'txf-zero'}));
    const pts = rs.map((r, i) => Number.isFinite(r.yoy) ? [padL + band * i + band / 2, yR(r.yoy)] : null);
    let d = '', pen = false;
    pts.forEach(p => { if (!p) { pen = false; return; } d += `${pen ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; pen = true; });
    if (d) svg.append(svgEl('path', {d, fill: 'none', stroke: ORANGE, 'stroke-width': 2.2, 'stroke-linejoin': 'round'}));
    pts.forEach(p => p && svg.append(svgEl('circle', {cx: p[0], cy: p[1], r: 3.4, fill: ORANGE, class: 'txf-mk'})));
    rs.forEach((r, i) => { const hb = svgEl('rect', {x: padL + band * i, y: padT, width: band, height: ph, fill: 'transparent', class: 'hitband', tabindex: '0', 'aria-label': `Năm ${r.year}`}); hover(hb, e => tip(e, r)); svg.append(hb); });
    plot.replaceChildren(svg);
  }
  sizer(plot, draw);
})();

/* ---------- Ô số đầu sub-tab Toàn ngành (textile-frame.js gọi TX_KPIS) ----------
   Gộp ô số của 1.1 (kim ngạch, tăng trưởng, CAGR) và 1.2 (FDI, trong nước, tỷ trọng FDI); tính từ dữ liệu, không nhập tay. */
window.TX_KPIS = function () {
  const F = window.TX_FDI?.rows, f = F && F.at(-1), cg = cagr(FIRST, LAST);
  if (!Number.isFinite(LAST.total)) return null;
  const tile = (label, val, unit, delta, sub) => `<div class="kpi pp-kpi"><div class="label l">${label}</div><div class="value v">${val}${unit ? `<small> ${unit}</small>` : ''}</div><div class="delta">${delta || ''}</div><div class="sub s">${sub || ''}</div></div>`;
  const vs = `so với ${LAST.year - 1}`, same = f && f.year === LAST.year;
  const g = make('section', 'grid kpis pp-kpis txk');
  g.innerHTML = [
    tile(`Kim ngạch xuất khẩu · ${LAST.year}`, nf(bn(LAST.total), 2), 'tỷ USD', Number.isFinite(LAST.yoy) ? `${sg(LAST.yoy, 1)}%${Number.isFinite(LAST.diff) ? ` (${sg(bn(LAST.diff), 2)} tỷ USD)` : ''} ${vs}` : '', ''),
    tile(`CAGR ${FIRST.year}–${LAST.year}`, nf(cg, 1), '%/năm', '', `${LAST.year - FIRST.year} năm`),
    same ? tile(`Xuất khẩu FDI · ${f.year}`, nf(bn(f.fdi), 2), 'tỷ USD', Number.isFinite(f.yoyFdi) ? `${sg(f.yoyFdi, 1)}% ${vs}` : '', '') : '',
    same ? tile(`Xuất khẩu trong nước · ${f.year}`, nf(bn(f.domestic), 2), 'tỷ USD', Number.isFinite(f.yoyDom) ? `${sg(f.yoyDom, 1)}% ${vs}` : '', '') : '',
    same ? tile(`Tỷ trọng FDI · ${f.year}`, nf(f.share, 1), '%', Number.isFinite(f.dShare) ? `${sg(f.dShare, 1)} điểm % ${vs}` : '', '') : '',
  ].join('');
  return g;
};

/* ---------- Module 2 · Thị trường ---------- */
(function markets() {
  const host = document.getElementById('txMarkets'); if (!host || !(D.markets || []).length) return;
  const card = host.closest('.card');
  const MK = D.markets, GROUPS = (D.market_groups || []).filter(g => MK.some(m => m.market === g));
  const YEARS = [...new Set(MK.flatMap(m => Object.keys(m.values).map(Number)))].filter(y => TOT[y]).sort((a, b) => a - b);
  const COLORS = ['#315C91', '#D99A35', '#4FA3A5', '#C2453A', '#8E6BB8', '#7FA650'], REST = '#B9C0CF';
  const color = g => COLORS[GROUPS.indexOf(g)] || REST;
  const sub = card?.querySelector('.chart-sub'); if (sub) sub.textContent = `Việt Nam | ${YEARS[0]}–${YEARS.at(-1)}${Y ? ' và ' + Y.period : ''}`;
  const st = {period: String(YEARS.at(-1)), top: '10', mode: 'pct', sel: null};

  // Một kỳ: giá trị, tỷ trọng (mẫu số = tổng cả nước), YoY, thay đổi tỷ trọng so với kỳ tương đương.
  // Lũy kế năm dở: kỳ trước suy từ YoY công bố (giá trị / (1 + YoY)) nên thay đổi tỷ trọng đánh dấu "≈".
  function period(p) {
    if (p === 'ytd' && Y) {
      const total = Y.total, pTotal = Number.isFinite(Y.yoy) ? total / (1 + Y.yoy / 100) : null;
      const rows = (Y.markets || []).map(m => { const prev = Number.isFinite(m.yoy) ? m.value / (1 + m.yoy / 100) : null;
        return {market: m.market, value: m.value, prev, yoy: m.yoy}; });
      return {label: Y.period, total, pTotal, rows, approx: true};
    }
    const y = Number(p), total = TOT[y], pTotal = TOT[y - 1] || null;
    const rows = MK.filter(m => Number.isFinite(m.values[y])).map(m => { const v = m.values[y], pv = m.values[y - 1];
      return {market: m.market, value: v, prev: Number.isFinite(pv) ? pv : null, yoy: Number.isFinite(pv) && pv ? (v / pv - 1) * 100 : null}; });
    return {label: String(y), total, pTotal, rows, approx: false};
  }
  function ranked(P) {
    const rows = P.rows.map(r => ({...r, share: r.value / P.total * 100,
      dShare: Number.isFinite(r.prev) && P.pTotal ? r.value / P.total * 100 - r.prev / P.pTotal * 100 : null}))
      .sort((a, b) => b.value - a.value);
    const shown = st.top === 'all' ? rows : rows.slice(0, Number(st.top));
    const sum = shown.reduce((s, r) => s + r.value, 0), other = P.total - sum;
    const prevOK = P.pTotal && shown.every(r => Number.isFinite(r.prev));
    const pOther = prevOK ? P.pTotal - shown.reduce((s, r) => s + r.prev, 0) : null;
    if (other > 0.5) shown.push({market: 'Khác', other: true, value: other, share: other / P.total * 100,
      yoy: Number.isFinite(pOther) && pOther > 0 ? (other / pOther - 1) * 100 : null,
      dShare: Number.isFinite(pOther) ? other / P.total * 100 - pOther / P.pTotal * 100 : null});
    return shown;
  }

  const grid = make('div', 'txm');
  const left = make('div', 'txm-p'), right = make('div', 'txm-p');
  left.append(make('h4', 'txm-h', 'Thị trường xuất khẩu chủ lực'));
  const tools = make('div', 'txm-tools');
  const sel = make('select'); sel.setAttribute('aria-label', 'Kỳ thống kê');
  [...YEARS].reverse().forEach(y => sel.append(new Option(String(y), String(y))));
  if (Y && (Y.markets || []).length) sel.prepend(new Option(Y.period, 'ytd'));
  sel.value = st.period;
  sel.addEventListener('change', () => { st.period = sel.value; drawLeft(); });
  tools.append(sel, seg('Số thị trường', [['5', 'Top 5'], ['10', 'Top 10'], ['all', 'Tất cả']], () => st.top, k => { st.top = k; drawLeft(); }));
  const list = make('div', 'txm-rows'); list.setAttribute('role', 'list');
  left.append(tools, list);

  right.append(make('h4', 'txm-h', 'Sự dịch chuyển cơ cấu thị trường'));
  const rtools = make('div', 'txm-tools');
  rtools.append(seg('Chế độ hiển thị', [['pct', 'Tỷ trọng %'], ['abs', 'Tỷ USD']], () => st.mode, k => { st.mode = k; drawRight(); }));
  const legend = make('div', 'txf-legend');
  legend.innerHTML = [...GROUPS, 'Các thị trường còn lại'].map(g => `<span class="li"><span class="dot" style="background:${color(g)}"></span>${g}</span>`).join('');
  const plot = make('div', 'txf-plot');
  right.append(rtools, plot, legend);
  grid.append(left, right);
  host.replaceChildren(grid);
  source(card, Y ? Y.period : String(YEARS.at(-1)));

  function rowTip(e, r, P) {
    const rows = [{label: 'Kim ngạch', value: `${nf(bn(r.value), 2)} tỷ USD`},
      {label: 'Tỷ trọng trên tổng xuất khẩu', value: `${nf(r.share, 1)}%`}];
    if (Number.isFinite(r.yoy)) rows.push({label: P.approx ? 'So với cùng kỳ' : 'So với năm trước', value: `${sg(r.yoy, 1)}%`});
    if (Number.isFinite(r.dShare)) rows.push({label: 'Thay đổi tỷ trọng', value: `${P.approx ? '≈ ' : ''}${sg(r.dShare, 1)} điểm %`});
    tipOn(e, `${r.market} · ${P.label}`, rows);
  }
  function drawLeft() {
    const P = period(st.period), rows = ranked(P), max = Math.max(...rows.map(r => r.share));
    list.replaceChildren(...rows.map(r => {
      const b = make('button', `txm-row${r.other ? ' oth' : ''}${st.sel === r.market ? ' on' : ''}`);
      b.type = 'button'; b.setAttribute('role', 'listitem');
      b.innerHTML = `<span class="txm-name">${r.market}</span><span class="txm-track"><span class="txm-fill" style="width:${(r.share / max * 100).toFixed(1)}%"></span></span>` +
        `<span class="txm-num">${nf(bn(r.value), 2)} tỷ<s>·</s>${nf(r.share, 1)}%<s>·</s>${Number.isFinite(r.yoy) ? `<em class="${cls(r.yoy)}">${sg(r.yoy, 1)}%</em>` : '<em>—</em>'}</span>`;
      hover(b, e => rowTip(e, r, P));
      if (!r.other) b.addEventListener('click', () => { st.sel = st.sel === r.market ? null : r.market; drawLeft(); drawRight(); });
      return b;
    }));
  }
  function drawRight() {
    const pct = st.mode === 'pct', ys = YEARS;
    const data = ys.map(y => { const g = GROUPS.map(n => MK.find(m => m.market === n).values[y]);
      const rest = TOT[y] - g.reduce((s, v) => s + (Number.isFinite(v) ? v : 0), 0);
      return {year: y, total: TOT[y], parts: [...g, rest]}; });
    const W = Math.max(280, Math.round(plot.clientWidth) || 560), H = 300;
    const padL = 36, padR = 8, padT = 12, padB = 24, pw = W - padL - padR, ph = H - padT - padB;
    const n = data.length, band = pw / n, bw = Math.min(34, band * 0.72);
    const maxV = Math.max(...data.map(d => bn(d.total))), step = pct ? 25 : niceStep(maxV * 1.08, 4), top = pct ? 100 : Math.ceil(maxV * 1.08 / step) * step;
    const yv = v => padT + ph - v / top * ph;
    const svg = svgEl('svg', {viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, class: 'chartsvg txf-svg', role: 'img', 'aria-label': 'Cơ cấu thị trường xuất khẩu dệt may theo năm'});
    for (let v = 0; v <= top + 1e-9; v += step) {
      svg.append(svgEl('line', {x1: padL, x2: W - padR, y1: yv(v), y2: yv(v), class: v ? 'txf-grid' : 'txf-axis'}));
      svg.append(svgEl('text', {x: padL - 5, y: yv(v) + 3.5, 'text-anchor': 'end', class: 'txf-tick'}, pct ? `${v}%` : nf(v, 0)));
    }
    const names = [...GROUPS, 'Các thị trường còn lại'], hl = st.sel && GROUPS.includes(st.sel) ? st.sel : null;
    data.forEach((d, i) => {
      const cx = padL + band * i + band / 2; let acc = 0;
      d.parts.forEach((v, k) => {
        if (!Number.isFinite(v)) return;
        const h = pct ? v / d.total * 100 : bn(v), y0 = yv(acc), y1 = yv(acc + h); acc += h;
        const r = svgEl('rect', {x: cx - bw / 2, y: y1, width: bw, height: Math.max(0, y0 - y1), fill: color(names[k])});
        if (hl) { if (names[k] === hl) r.setAttribute('class', 'txm-hl'); else r.setAttribute('opacity', '0.3'); }
        svg.append(r);
        if (pct && k === 0 && y0 - y1 > 16 && bw >= 22) svg.append(svgEl('text', {x: cx, y: (y0 + y1) / 2 + 4, 'text-anchor': 'middle', class: 'txf-in txf-in-d'}, nf(v / d.total * 100, 0)));
      });
      svg.append(svgEl('text', {x: cx, y: H - 8, 'text-anchor': 'middle', class: 'txf-cat'}, n > 6 && band < 40 ? `'${String(d.year).slice(2)}` : d.year));
      const hb = svgEl('rect', {x: padL + band * i, y: padT, width: band, height: ph, fill: 'transparent', class: 'hitband', tabindex: '0', 'aria-label': `Năm ${d.year}`});
      hover(hb, e => tipOn(e, `Năm ${d.year} · tổng ${nf(bn(d.total), 2)} tỷ USD`, d.parts.map((v, k) => ({label: names[k], color: color(names[k]),
        value: Number.isFinite(v) ? `${nf(bn(v), 2)} tỷ USD · ${nf(v / d.total * 100, 1)}%` : '—'}))));
      svg.append(hb);
    });
    plot.replaceChildren(svg);
  }
  drawLeft();
  sizer(plot, drawRight);
})();
})();
