/* Xuất khẩu hàng dệt, may theo loại hình doanh nghiệp (FDI – trong nước) · thẻ dm-41.
   Dữ liệu: window.TEXTILE_FDI_EXPORT (data/textile-fdi-export.js ← data/textile/fdi_export.json,
   scripts/build_textile_fdi_export.py), lưu triệu USD; đổi sang tỷ USD chỉ khi hiển thị.
   Thứ tự: ô số năm cuối → cột chồng FDI/trong nước + đường tỷ trọng FDI (hoặc cơ cấu 100%) → dải lũy kế năm dở → nguồn.
   Mọi số (tỷ trọng, YoY, điểm %) tính từ dataset; năm thiếu không đổi thành 0, không nội suy.
   Chỉ mô tả dữ liệu, không nhận định. Vẽ SVG theo chiều rộng thật của khung, vẽ lại khi đổi cỡ. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'textile') return;
const D = window.TEXTILE_FDI_EXPORT;
const host = document.getElementById('txFdi');
if (!D || !host || !(D.annual || []).length) return;

const C = {fdi: '#315C91', dom: '#9ABEDB', share: '#D99A35'};
const NS = 'http://www.w3.org/2000/svg';
const nf = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => Number.isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const bn = v => v / 1000;  // triệu → tỷ USD
const make = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const svgEl = (tag, a, text) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (text != null) n.textContent = text; return n; };

/* ---------- Số dẫn xuất (công thức ở đây, không ở giao diện) ---------- */
const ROWS = D.annual.map((r, i, a) => {
  const share = r.total ? r.fdi / r.total * 100 : null;
  const p = a[i - 1] && a[i - 1].year === r.year - 1 ? a[i - 1] : null;
  const pShare = p && p.total ? p.fdi / p.total * 100 : null;
  const yoy = k => p && p[k] ? (r[k] / p[k] - 1) * 100 : null;
  return {...r, share, domShare: share == null ? null : 100 - share,
    yoyTotal: yoy('total'), yoyFdi: yoy('fdi'), yoyDom: yoy('domestic'),
    dShare: pShare == null || share == null ? null : share - pShare,
    contribFdi: p && p.total ? (r.fdi - p.fdi) / p.total * 100 : null,
    contribDom: p && p.total ? (r.domestic - p.domestic) / p.total * 100 : null};
});
const LAST = ROWS.at(-1);
window.TX_FDI = {rows: ROWS, ytd: D.ytd || null};  // cho kiểm tra

/* ---------- Khung ---------- */
const card = host.closest('.card');
const sub = card?.querySelector('.chart-sub');
if (sub) sub.textContent = `Việt Nam | ${ROWS[0].year}–${LAST.year}`;
host.classList.add('txf');

const kpis = make('div', 'txf-kpis');
const KPI = [
  ['Tổng kim ngạch xuất khẩu', `${nf(bn(LAST.total), 2)} tỷ USD`, LAST.yoyTotal, '%'],
  ['Xuất khẩu FDI', `${nf(bn(LAST.fdi), 2)} tỷ USD`, LAST.yoyFdi, '%'],
  ['Xuất khẩu trong nước', `${nf(bn(LAST.domestic), 2)} tỷ USD`, LAST.yoyDom, '%'],
  ['Tỷ trọng FDI', `${nf(LAST.share, 1)}%`, LAST.dShare, ' điểm %'],
];
KPI.forEach(([l, v, d, u]) => kpis.append(make('div', 'txf-kpi',
  `<span class="txf-kl">${l} · ${LAST.year}</span><b class="txf-kv">${v}</b>` +
  (Number.isFinite(d) ? `<span class="txf-kd ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${sg(d, 1)}${u} so với ${LAST.year - 1}</span>` : ''))));

const bar = make('div', 'txf-bar');
const rangeSeg = make('div', 'txf-seg'); rangeSeg.setAttribute('role', 'group'); rangeSeg.setAttribute('aria-label', 'Khoảng thời gian');
const modeSeg = make('div', 'txf-seg'); modeSeg.setAttribute('role', 'group'); modeSeg.setAttribute('aria-label', 'Chế độ hiển thị');
const state = {range: 'all', mode: 'abs'};
const RANGES = [['5', '5 năm'], ['10', '10 năm'], ['all', 'Tất cả']];
const MODES = [['abs', 'Giá trị'], ['pct', 'Cơ cấu %']];
function segBtns(seg, list, key) {
  list.forEach(([k, t]) => { const b = make('button', '', t); b.type = 'button'; b.dataset.k = k;
    b.setAttribute('aria-pressed', String(state[key] === k));
    b.addEventListener('click', () => { state[key] = k; seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.k === k))); draw(); });
    seg.append(b); });
}
segBtns(rangeSeg, RANGES, 'range'); segBtns(modeSeg, MODES, 'mode');
const legend = make('div', 'txf-legend');
bar.append(legend, make('span', 'txf-gap'), rangeSeg, modeSeg);

const plot = make('div', 'txf-plot');
host.replaceChildren(kpis, bar, plot);

const y = D.ytd;
if (y && Number.isFinite(y.total)) {
  const ys = y.fdi / y.total * 100, yy = y.yoy || {};
  const part = (l, v, d) => `<span><i>${l}</i> <b>${v}</b>${Number.isFinite(d) ? ` <em class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${sg(d, 1)}% so với cùng kỳ</em>` : ''}</span>`;
  host.append(make('div', 'txf-ytd', `<strong>${y.period}</strong>` +
    part('Tổng xuất khẩu', `${nf(bn(y.total), 2)} tỷ USD`, yy.total) +
    part('FDI', `${nf(bn(y.fdi), 2)} tỷ USD`, yy.fdi) +
    part('Trong nước', `${nf(bn(y.domestic), 2)} tỷ USD`, yy.domestic) +
    `<span><i>Tỷ trọng FDI</i> <b>${nf(ys, 1)}%</b></span>`));
}
// Dòng nguồn chuẩn (.pw-src, con trực tiếp của thẻ) như các chart khác; .source-note bị gom vào nút ⓘ.
const src = make('div', 'pw-src txf-src');
src.innerHTML = `Nguồn: <a href="${D.source.customs_url}" target="_blank" rel="noopener">Cục Hải quan</a>, tổng hợp qua <a href="${D.source.url}" target="_blank" rel="noopener">nmquan.vn</a> · Nhóm “Hàng dệt, may”, không gồm xơ sợi, vải, nguyên phụ liệu · Kỳ cuối: ${y ? y.period : LAST.year}`;
(card || host).append(src);
if (card) card.dataset.refreshStatus = 'loaded';

/* ---------- Chart ---------- */
function rowsInRange() { return state.range === 'all' ? ROWS : ROWS.slice(-Number(state.range)); }
function niceStep(max, n) { const raw = max / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), k = raw / mag; return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 2.5 ? 2.5 : k <= 5 ? 5 : 10) * mag; }
function tip(e, r) {
  if (typeof showTip !== 'function') return;
  const rows = [
    {label: 'Tổng xuất khẩu', value: `${nf(bn(r.total), 2)} tỷ USD`},
    {label: 'FDI', value: `${nf(bn(r.fdi), 2)} tỷ USD`, color: C.fdi},
    {label: 'Trong nước', value: `${nf(bn(r.domestic), 2)} tỷ USD`, color: C.dom},
    {label: 'Tỷ trọng FDI', value: `${nf(r.share, 1)}%`, color: C.share},
    {label: 'Tỷ trọng trong nước', value: `${nf(r.domShare, 1)}%`},
  ];
  if (Number.isFinite(r.yoyTotal)) rows.push({label: 'YoY tổng', value: `${sg(r.yoyTotal, 1)}%`});
  if (Number.isFinite(r.yoyFdi)) rows.push({label: 'YoY FDI', value: `${sg(r.yoyFdi, 1)}%`});
  if (Number.isFinite(r.yoyDom)) rows.push({label: 'YoY trong nước', value: `${sg(r.yoyDom, 1)}%`});
  if (Number.isFinite(r.dShare)) rows.push({label: 'Tỷ trọng FDI so năm trước', value: `${sg(r.dShare, 1)} điểm %`});
  showTip(e, `Năm ${r.year}`, rows);
}
function draw() {
  const rs = rowsInRange(), pct = state.mode === 'pct';
  legend.innerHTML = [['FDI', C.fdi], ['Trong nước', C.dom]].concat(pct ? [] : [['Tỷ trọng FDI (trục phải)', C.share]])
    .map(([n, c], i) => `<span class="li"><span class="${i === 2 ? 'ln' : 'dot'}" style="background:${c}"></span>${n}</span>`).join('');
  const W = Math.max(320, Math.round(plot.clientWidth) || 960);
  const narrow = W < 560, H = narrow ? 320 : 370;
  const padL = 44, padR = pct ? 12 : 44, padT = 26, padB = 28;
  const pw = W - padL - padR, ph = H - padT - padB;
  const n = rs.length, band = pw / n, bw = Math.min(56, band * 0.62);
  const maxV = pct ? 100 : Math.max(...rs.map(r => bn(r.total)));
  const step = pct ? 25 : niceStep(maxV * 1.12, 4), top = pct ? 100 : Math.ceil(maxV * 1.12 / step) * step;
  const yL = v => padT + ph - v / top * ph, yR = v => padT + ph - v / 100 * ph;
  const svg = svgEl('svg', {viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, class: 'chartsvg txf-svg', role: 'img',
    'aria-label': pct ? 'Cơ cấu xuất khẩu dệt may FDI và trong nước, %' : 'Xuất khẩu dệt may FDI và trong nước, tỷ USD, và tỷ trọng FDI'});
  for (let v = 0; v <= top + 1e-9; v += step) {
    const yy = yL(v);
    svg.append(svgEl('line', {x1: padL, x2: W - padR, y1: yy, y2: yy, class: v ? 'txf-grid' : 'txf-axis'}));
    svg.append(svgEl('text', {x: padL - 6, y: yy + 3.5, 'text-anchor': 'end', class: 'txf-tick'}, pct ? `${v}%` : nf(v, step < 1 ? 1 : 0)));
  }
  svg.append(svgEl('text', {x: 2, y: 11, class: 'txf-unit'}, pct ? '%' : 'tỷ USD'));
  if (!pct) {
    for (let v = 0; v <= 100; v += 25) svg.append(svgEl('text', {x: W - padR + 6, y: yR(v) + 3.5, class: 'txf-tick txf-r'}, `${v}%`));
  }
  const pts = [], tops = [];
  rs.forEach((r, i) => {
    const cx = padL + band * i + band / 2, x = cx - bw / 2;
    const a = pct ? r.share : bn(r.fdi), b = pct ? r.domShare : bn(r.domestic);
    const y0 = yL(0), y1 = yL(a), y2 = yL(a + b);
    svg.append(svgEl('rect', {x, y: y1, width: bw, height: Math.max(0, y0 - y1), fill: C.fdi}));
    svg.append(svgEl('rect', {x, y: y2, width: bw, height: Math.max(0, y1 - y2), fill: C.dom}));
    if (pct) {
      if (y0 - y1 > 14 && bw > 26) svg.append(svgEl('text', {x: cx, y: (y0 + y1) / 2 + 4, 'text-anchor': 'middle', class: 'txf-in txf-in-d'}, nf(r.share, 1)));
      if (y1 - y2 > 14 && bw > 26) svg.append(svgEl('text', {x: cx, y: (y1 + y2) / 2 + 4, 'text-anchor': 'middle', class: 'txf-in txf-in-l'}, nf(r.domShare, 1)));
    } else {
      svg.append(svgEl('text', {x: cx, y: y2 - 6, 'text-anchor': 'middle', class: 'txf-total'}, nf(bn(r.total), 1)));
      tops.push(y2 - 6); pts.push([cx, yR(r.share), r.share]);
    }
    svg.append(svgEl('text', {x: cx, y: H - 9, 'text-anchor': 'middle', class: 'txf-cat'}, narrow && n > 6 ? `'${String(r.year).slice(2)}` : r.year));
  });
  if (!pct && pts.length) {
    svg.append(svgEl('path', {d: pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(''), fill: 'none', stroke: C.share, 'stroke-width': 2.2, 'stroke-linejoin': 'round'}));
    const showLab = band >= 34;
    pts.forEach(([x, yy, v], i) => {
      svg.append(svgEl('circle', {cx: x, cy: yy, r: 3.6, fill: C.share, class: 'txf-mk'}));
      if (!showLab && i !== pts.length - 1) return;
      // Nhãn % trên điểm; nếu sát nhãn tổng của cột thì đặt dưới điểm.
      let ly = yy - 9; if (Math.abs(ly - tops[i]) < 15) ly = yy + 17;
      const t = `${nf(v, 1)}%`, w = t.length * 6.2 + 8;
      svg.append(svgEl('rect', {x: x - w / 2, y: ly - 11, width: w, height: 15, rx: 4, class: 'txf-pill'}));
      svg.append(svgEl('text', {x, y: ly, 'text-anchor': 'middle', class: 'txf-pct'}, t));
    });
  }
  rs.forEach((r, i) => {
    const hb = svgEl('rect', {x: padL + band * i, y: padT, width: band, height: ph, fill: 'transparent', class: 'hitband', tabindex: '0', 'aria-label': `Năm ${r.year}`});
    hb.addEventListener('pointerenter', e => tip(e, r));
    hb.addEventListener('pointermove', e => typeof moveTip === 'function' && moveTip(e));
    hb.addEventListener('pointerleave', () => typeof hideTip === 'function' && hideTip());
    hb.addEventListener('focus', () => { const b = hb.getBoundingClientRect(); tip({clientX: b.left + b.width / 2, clientY: b.top + 40}, r); });
    hb.addEventListener('blur', () => typeof hideTip === 'function' && hideTip());
    svg.append(hb);
  });
  plot.replaceChildren(svg);
}

const st = make('style');
st.textContent = `
.txf-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:4px 0 12px}
.txf-kpi{border:1px solid var(--line,#E3E7F0);border-radius:10px;padding:9px 12px;background:var(--card,#fff);display:flex;flex-direction:column;gap:2px;min-width:0}
.txf-kl{font-size:11.5px;color:var(--muted,#6b7686);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.txf-kv{font-size:19px;font-weight:700;color:var(--ink,#1D2433);font-variant-numeric:tabular-nums}
.txf-kd{font-size:11.5px;color:var(--muted,#6b7686);font-variant-numeric:tabular-nums}
.txf-kd.up,.txf-ytd em.up{color:#1F8A6E}.txf-kd.dn,.txf-ytd em.dn{color:#C2453A}
.txf-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px}
.txf-gap{flex:1}
.txf-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--ink2,#3b4256)}
.txf-legend .li{display:inline-flex;align-items:center;gap:6px}
.txf-legend .dot{width:10px;height:10px;border-radius:2px;display:inline-block}
.txf-legend .ln{width:16px;height:3px;border-radius:2px;display:inline-block}
.txf-seg{display:inline-flex;border:1px solid var(--line,#D6DBE8);border-radius:8px;overflow:hidden}
.txf-seg button{font:500 12px/1 Inter,system-ui,sans-serif;padding:6px 10px;border:0;background:var(--card,#fff);color:var(--ink2,#3b4256);cursor:pointer}
.txf-seg button+button{border-left:1px solid var(--line,#D6DBE8)}
.txf-seg button[aria-pressed=true]{background:#E8ECFB;color:#1D2678;font-weight:700}
.txf-plot{width:100%}
.txf-svg text{font-family:Inter,system-ui,sans-serif}
.txf-grid{stroke:var(--line,#E3E7F0);stroke-width:1}.txf-axis{stroke:var(--muted,#9AA3B5);stroke-width:1}
.txf-tick,.txf-cat,.txf-unit{font-size:11px;fill:var(--muted,#6b7686)}
.txf-total{font-size:11.5px;font-weight:700;fill:var(--ink,#1D2433)}
.txf-pill{fill:var(--card,#fff);stroke:#D99A35;stroke-width:1}
.txf-pct{font-size:11px;font-weight:700;fill:#8A5A12}
.txf-mk{stroke:var(--card,#fff);stroke-width:1.5}
.txf-in{font-size:11px;font-weight:700}.txf-in-d{fill:#fff}.txf-in-l{fill:#1D2433}
.txf-ytd{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:baseline;margin-top:8px;padding:8px 12px;border-radius:8px;background:var(--soft,#F4F6FB);font-size:12.5px;color:var(--ink2,#3b4256)}
.txf-ytd strong{color:#1D2678}.txf-ytd i{font-style:normal;color:var(--muted,#6b7686)}.txf-ytd b{font-variant-numeric:tabular-nums}.txf-ytd em{font-style:normal;font-size:11.5px}
:root[data-theme=dark] .txf-seg button[aria-pressed=true]{background:#2938A8;color:#fff}
:root[data-theme=dark] .txf-ytd{background:#1A1D29}:root[data-theme=dark] .txf-pct{fill:#F2C26B}:root[data-theme=dark] .txf-in-l{fill:#0E1424}
`;
document.head.append(st);

// Vẽ theo chiều rộng thật; khung đang ẩn (0px) thì chờ, vẽ lại khi tab hiện ra hoặc đổi cỡ.
let lastW = -1;
const redraw = () => { const w = Math.round(plot.clientWidth); if (w > 0 && Math.abs(w - lastW) > 8) { lastW = w; draw(); } };
draw();
if (window.ResizeObserver) new ResizeObserver(redraw).observe(plot);
else window.addEventListener('resize', redraw);
})();
