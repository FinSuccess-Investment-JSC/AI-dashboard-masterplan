/* Chăn nuôi · Bức tranh ngành › Chính sách (02/12/2026) — dựng theo khuôn tab Chính sách ngành Điện / Dược / Đường:
   nhóm dạng nút → mục lục trái → module (số + câu hỏi, 1 dòng insight có số, chart, chip hướng tác động, kênh tài chính, mã niêm yết,
   phần gập "Giải thích & căn cứ"). Nội dung lấy từ data/livestock-policy.js (window.LIVESTOCK_POLICY, dựng từ data/livestock/policy.json
   bằng scripts/build_livestock_policy.py). Chart là SVG vẽ theo đúng bề rộng khung (vẽ lại khi đổi cỡ, khi mở sub-tab) nên chữ không bị
   thu nhỏ ở 390px. Trạng thái nhóm/module ở ?policy=&m= như Điện. */
(() => {
'use strict';
const P = window.LIVESTOCK_POLICY;
if (!P) return;
window.CN_POLICY_MOUNT = root => {  // pkg-frame.js tạo div#livestock-policy trong sub-tab Chính sách rồi gọi hàm này

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const nfa = v => nf(v, Number.isInteger(v) ? 0 : 2).replace(/(,\d*?)0+$/, '$1').replace(/,$/, '');
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } }};
const tw = (s, px = 12) => String(s).length * px * 0.56;
const MODS = Object.fromEntries(P.modules.map(m => [m.id, m]));
const GROUPS = P.groups || [];
const COL = {navy: '#1D2678', blue: '#2938A8', lblue: '#8997D6', teal: '#59C5C8', plum: '#861C52', gold: '#D9A400', grey: '#A8B0BF'};
const col = c => COL[c] || c || COL.blue;
const svg = (W, H, aria, body) => `<svg class="chart sp-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}">${body}</svg>`;
const txt = (x, y, s, cls = 'lb', anchor = 'start', extra = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${cls}" text-anchor="${anchor}"${extra}>${esc(s)}</text>`;
const wrap = (s, n) => { const out = []; let cur = ''; String(s).split(' ').forEach(w => { if (cur && (cur + ' ' + w).length > n) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }); if (cur) out.push(cur); return out; };
const maxc = W => Math.max(22, Math.floor((W - 12) / 6.4));
const lbl = r => r.text || nfa(r.value);

/* ---------- thanh ngang (dải xám giá tùy chọn) ---------- */
function hbarChart(c, W) {
  const rows = c.rows, narrow = W < 520;
  const lw = narrow ? 0 : Math.min(250, Math.max(...rows.map(r => tw(r.label, 12))) + 14), vw = Math.max(...rows.map(r => tw(lbl(r), 11.5))) + 12;
  const rh = narrow ? 44 : 34, top = c.band ? 26 : 6, x0 = lw, span = W - lw - vw - 4;
  const max = Math.max(c.max || 0, ...rows.map(r => r.value)) || 1, X = v => x0 + span * v / max, H = top + rows.length * rh + 6;
  let g = '';
  if (c.band) g += `<rect x="${X(c.band.low).toFixed(1)}" y="${top - 6}" width="${(X(c.band.high) - X(c.band.low)).toFixed(1)}" height="${H - top}" class="band"/>` + txt(Math.min(W - 4, X(c.band.high) + 8), top - 12, c.band.text, 'bl', 'end');
  rows.forEach((r, i) => {
    const y = top + i * rh, by = narrow ? y + 20 : y + 8, bh = narrow ? 14 : 18, cc = col(r.color);
    g += narrow ? txt(0, y + 13, r.label, 'lb') : txt(lw - 10, y + 21, r.label, 'lb', 'end');
    g += `<rect x="${x0}" y="${by}" width="${Math.max(1, X(r.value) - x0).toFixed(1)}" height="${bh}" rx="3" fill="${cc}"><title>${esc(r.label)}: ${esc(lbl(r))}</title></rect>` + txt(X(r.value) + 6, by + bh - 3, lbl(r), 'vl', 'start', ` fill="${cc}"`);
  });
  return svg(W, H, c.title, g);
}

/* ---------- trước / sau (quả tạ, trước có thể là dải) ---------- */
function dumbbellChart(c, W) {
  const rows = c.rows, L = 10, R = 60, tr0 = L + 4, tr1 = W - R;
  const hi = r => Array.isArray(r.before) ? r.before[1] : r.before, lo = r => Array.isArray(r.before) ? r.before[0] : r.before;
  const max = Math.ceil(Math.max(...rows.map(hi), ...rows.map(r => r.after)) + 1), X = v => tr0 + (tr1 - tr0) * v / max;
  let y = 8, g = '';
  rows.forEach(r => {
    wrap(r.label, maxc(W)).forEach((l, i) => { g += txt(L, y + 12 + i * 15, l, 'lb'); y += i ? 15 : 0; }); y += 24;
    const cy = y + 6, b0 = lo(r), b1 = hi(r), bt = b0 === b1 ? nfa(b1) + '%' : nfa(b0) + '–' + nfa(b1) + '%';
    g += `<line x1="${tr0}" x2="${tr1}" y1="${cy}" y2="${cy}" class="axb"/>`;
    g += `<line x1="${X(Math.min(b0, r.after))}" x2="${X(b1)}" y1="${cy}" y2="${cy}" stroke="${COL.lblue}" stroke-width="5" stroke-linecap="round" opacity=".85"/>`;
    g += `<circle cx="${X(b1)}" cy="${cy}" r="7" fill="#fff" stroke="${COL.lblue}" stroke-width="3"><title>Trước: ${bt}</title></circle><circle cx="${X(r.after)}" cy="${cy}" r="6.5" fill="${COL.blue}"><title>Sau: ${nfa(r.after)}%</title></circle>`;
    g += txt(X(b1), cy - 13, 'Trước ' + bt, 'ax', 'middle') + txt(X(r.after) - 2, cy + 24, 'Sau ' + nfa(r.after) + '%', 'vl', 'start', ` fill="${COL.navy}"`);
    y += 40;
  });
  g += [0, max].map(v => txt(X(v), y + 2, v + '%', 'ax', v ? 'end' : 'start')).join('');
  return svg(W, y + 10, c.title, g);
}

/* ---------- cột đứng (xếp chồng) ---------- */
function barsChart(c, W) {
  const cats = c.categories, narrow = W < 520, L = 8, R = 8, top = 30, H = narrow ? 250 : 290, B = H - 30;
  const tot = cats.map((_, i) => c.series.reduce((a, s) => a + (s.values[i] || 0), 0)), max = Math.max(...tot) * 1.1;
  const slot = (W - L - R) / cats.length, bw = Math.min(90, slot * .6), Y = v => B - (B - top) * v / max;
  let g = `<line x1="${L}" x2="${W - R}" y1="${B}" y2="${B}" class="axl"/>`;
  cats.forEach((cat, i) => {
    const x = L + slot * i + (slot - bw) / 2; let acc = 0;
    c.series.forEach(s => {
      const v = s.values[i]; if (!v) return;
      const y0 = Y(acc + v), h = Y(acc) - y0, cc = col(s.color), t = s.labels?.[i] ?? nfa(v);
      g += `<rect x="${x.toFixed(1)}" y="${y0.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(.8, h).toFixed(1)}" fill="${cc}"><title>${esc(cat)} · ${esc(s.name)}: ${esc(t)}</title></rect>`;
      if (h > 20 && t && c.series.filter(q => q.values[i]).length > 1) g += txt(x + bw / 2, y0 + h / 2 + 4, t, 'inl', 'middle');
      acc += v;
    });
    g += txt(x + bw / 2, Y(tot[i]) - 7, c.totals?.[i] ?? nfa(tot[i]), 'vl', 'middle', ` fill="${COL.navy}"`) + txt(x + bw / 2, B + 18, cat, 'ax', 'middle');
  });
  return svg(W, H, c.title, g);
}

/* ---------- đường bậc thang theo năm ---------- */
function stepsChart(c, W) {
  const cats = c.categories, narrow = W < 520, L = 34, R = 14, top = 26, H = narrow ? 250 : 290, B = H - 28;
  const max = Math.ceil(Math.max(...c.series.flatMap(s => s.values.filter(v => v != null)))), slot = (W - L - R) / cats.length;
  const Y = v => B - (B - top) * v / max, X = i => L + slot * (i + .5), d = c.digits ?? 1;
  let g = '';
  [0, .5, 1].forEach(f => { const v = max * f; g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/>` + txt(L - 6, Y(v) + 4, nf(v, 0) + '%', 'ax', 'end'); });
  const cur = cats.indexOf('2026'); if (cur >= 0) g += `<rect x="${L + slot * cur}" y="${top}" width="${slot}" height="${B - top}" class="band"/>`;
  cats.forEach((k, i) => { g += txt(X(i), B + 18, k, 'ax', 'middle'); });
  c.series.forEach((s, si) => {
    const cc = col(s.color), off = (si - (c.series.length - 1) / 2) * 2.2;
    let d0 = ''; s.values.forEach((v, i) => { const x = X(i) - slot / 2 + 4, x2 = X(i) + slot / 2 - 4; d0 += `${i ? 'L' : 'M'}${x.toFixed(1)},${(Y(v) + off).toFixed(1)}L${x2.toFixed(1)},${(Y(v) + off).toFixed(1)}`; });
    g += `<path d="${d0}" fill="none" stroke="${cc}" stroke-width="3" stroke-linejoin="round"/>`;
    s.values.forEach((v, i) => { g += `<circle cx="${X(i)}" cy="${(Y(v) + off).toFixed(1)}" r="3.6" fill="${cc}"><title>${esc(s.name)} · ${esc(cats[i])}: ${nf(v, d)}%</title></circle>`; });
  });
  // nhãn số: mỗi cột một dãy nhãn, tách nhau ≥ 12px; số trùng nhau chỉ ghi một lần
  cats.forEach((_, i) => {
    const pts = c.series.map((s, si) => ({v: s.values[i], si, y: Y(s.values[i])})).sort((a, b) => a.y - b.y), used = [];
    pts.forEach(p => { if (used.some(u => u.v === p.v)) return; let y = p.y - 9; if (used.some(u => Math.abs(u.y - y) < 12)) y = p.y + 16; while (used.some(u => Math.abs(u.y - y) < 12)) y -= 12; used.push({v: p.v, y}); g += txt(X(i), y, nf(p.v, d) + '%', 'vl', 'middle', ` fill="${col(c.series[p.si].color)}"`); });
  });
  return svg(W, H, c.title, g);
}

/* ---------- cơ cấu 100% theo hàng ---------- */
function share100Chart(c, W) {
  const cats = c.categories, narrow = W < 520, lw = narrow ? 0 : 180, rh = narrow ? 64 : 56, bh = 30, x0 = lw, w = W - lw - 6;
  let g = '';
  cats.forEach((cat, i) => {
    const y = 8 + i * rh, by = narrow ? y + 20 : y + 4;
    g += narrow ? txt(0, y + 13, cat, 'lb') : wrap(cat, 24).map((l, k) => txt(lw - 10, y + 17 + k * 14, l, 'lb', 'end')).join('');
    let acc = 0;
    c.series.forEach(s => {
      const v = s.values[i]; if (!v) return;
      const x = x0 + w * acc / 100, ww = w * v / 100; acc += v;
      g += `<rect x="${x.toFixed(1)}" y="${by}" width="${ww.toFixed(1)}" height="${bh}" fill="${col(s.color)}" stroke="var(--sp-card)" stroke-width="1.5"><title>${esc(cat)} · ${esc(s.name)}: ${nf(v, 1)}%</title></rect>`;
      if (ww > 34) g += txt(x + ww / 2, by + 19, nf(v, 1) + '%', 'inl', 'middle');
    });
  });
  return svg(W, 12 + cats.length * rh, c.title, g);
}

/* ---------- các giai đoạn áp dụng theo tháng + dải ước tính ---------- */
const mi = s => +s.slice(0, 4) * 12 + (+s.slice(5, 7) - 1);
function regimeChart(c, W) {
  const m0 = mi(c.from), m1 = mi(c.to) + 1, n = m1 - m0, narrow = W < 600, L = 4, R = 8, X = m => L + (W - L - R) * (m - m0) / n;
  let y = 14, g = '';
  for (let m = m0; m < m1; m++) if (m % 12 === 0 || m === m0) { g += `<line x1="${X(m)}" x2="${X(m)}" y1="${y}" y2="${y + 4}" class="axl"/>` + txt(X(m) + 3, y + 2, String(Math.floor(m / 12)), 'ax'); }
  y += 14;
  const top = y;
  c.rows.forEach(r => {
    wrap(r.label, maxc(W)).forEach((l, i) => { g += txt(L, y + 12 + i * 15, l, 'lb'); y += i ? 15 : 0; }); y += 20;
    r.spans.forEach(s => {
      const a = X(mi(s.from)), b = X(mi(s.to) + 1);
      g += `<rect x="${a.toFixed(1)}" y="${y}" width="${(b - a).toFixed(1)}" height="30" rx="4" fill="${col(s.color)}" stroke="var(--sp-card)" stroke-width="1.5" class="tip"><title>${esc(s.text)}${s.tip ? ' — ' + esc(s.tip) : ''}</title></rect>`;
      if (!narrow || b - a > 150) { const fit = Math.max(6, Math.floor((b - a - 10) / 6.4)), t = s.text.length > fit ? s.text.slice(0, Math.max(1, fit - 1)).trimEnd() + '…' : s.text; if (fit > 8) g += txt(a + 6, y + 19, t, 'inl', 'start'); }
    });
    y += 40;
    if (narrow) { r.spans.forEach(s => { wrap(s.text, maxc(W) - 4).forEach((l, i) => { g += (i ? '' : `<rect x="${L}" y="${y - 9}" width="10" height="10" rx="2" fill="${col(s.color)}"/>`) + txt(L + 16, y, l, 'tll'); y += 15; }); y += 4; }); }
  });
  const mk = c.marks || [], yEnd = y;
  mk.forEach(k => { const x = X(mi(k.date) + .5); g += `<line x1="${x}" x2="${x}" y1="${top - 2}" y2="${yEnd}" class="mk"/>`; });
  mk.forEach(k => { const x = X(mi(k.date) + .5), end = x > W * .55, ls = wrap(k.text, narrow ? 22 : 34); ls.forEach((l, j) => { g += txt(end ? x - 5 : x + 5, y + 14 + j * 14, l, 'mkl', end ? 'end' : 'start'); }); y += 14 * ls.length; });
  y += 22;
  if (c.range) {
    const r = c.range, tr0 = 4, tr1 = W - 60, RX = v => tr0 + (tr1 - tr0) * v / r.max;
    g += txt(L, y, r.label, 'tkl') + txt(L, y + 15, r.note || '', 'ax'); y += 36;
    g += `<line x1="${tr0}" x2="${tr1}" y1="${y}" y2="${y}" class="axb"/><rect x="${RX(r.low)}" y="${y - 8}" width="${RX(r.high) - RX(r.low)}" height="16" rx="8" fill="${COL.plum}"><title>${r.low}–${r.high}${r.unit}</title></rect>`;
    g += txt(RX(r.high) + 10, y + 4, `${r.low}–${r.high}${r.unit}`, 'vl', 'start', ` fill="${COL.plum}"`) + txt(tr0, y + 24, '0', 'ax') + txt(tr1, y + 24, r.max + r.unit, 'ax', 'end'); y += 32;
  }
  return svg(W, y + 4, c.title, g);
}

const DRAW = {hbar: hbarChart, dumbbell: dumbbellChart, bars: barsChart, steps: stepsChart, share100: share100Chart, regime: regimeChart};
const kk = (cls, color, t) => `<span><i class="${cls}" style="--c:${color}"></i>${t}</span>`;
function legendOf(c) {
  let items = [];
  if (c.kind === 'dumbbell') items = [kk('k-ring', COL.lblue, 'Trước'), kk('k-dot', COL.blue, 'Sau')];
  else if (c.kind === 'hbar' && c.legend) items = c.legend.map(([k, t]) => kk('', col(k), esc(t)));
  else if (c.series) items = c.series.map(s => kk(c.kind === 'steps' ? 'k-line' : '', col(s.color), esc(s.name)));
  return items.length ? `<div class="sp-legend">${items.join('')}</div>` : '';
}

/* ---------- module ---------- */
const ARROW = {up: '▲', down: '▼', flat: '←'};
function renderModule(m) {
  const host = root.querySelector(`.sp-module[data-mod="${m.id}"]`); if (!host) return;
  const vizs = m.viz.map(c => `<div class="viz-block sp-viz"><div class="chart-title">${esc(c.title)}</div>${c.sub ? `<div class="chart-sub">${esc(c.sub)}</div>` : ''}<div class="sp-chart"></div>${legendOf(c)}<div class="sp-src">Nguồn: ${esc(c.source)}</div></div>`).join('');
  host.innerHTML = `<header class="sp-mh"><span class="sp-code">${esc(m.id)}</span><h3 class="sp-title">${esc(m.title)}</h3>${m.badge ? `<span class="sp-badge">${esc(m.badge)}</span>` : ''}</header>
    <p class="sp-concl">${esc(m.insight)}</p>
    <div class="sp-vis${m.viz.length > 1 ? ' sp-two' : ''}">${vizs}</div>
    <div class="sp-dchips">${m.impacts.map(d => `<span class="sp-dc d-${esc(d.dir)}" title="${esc(d.text)}" tabindex="0"><b aria-hidden="true">${ARROW[d.dir]}</b>${esc(d.who)}</span>`).join('')}</div>
    <div class="sp-foot">${m.channels.map(x => `<span class="sp-chan">${esc(x)}</span>`).join('')}<span class="sp-sep"></span>${m.tickers.map(x => `<span class="sp-chip t-${esc(x.k)}">${esc(x.t)}</span>`).join('')}</div>
    <details class="sp-detail"><summary>Giải thích & căn cứ</summary><div class="sp-detail-b">
      <p>${esc(m.explain)}</p>${m.pitfall ? `<p class="sp-pit">${esc(m.pitfall)}</p>` : ''}
      <dl class="sp-kv">${(m.legal || []).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
      <p class="sp-srcs">Nguồn: ${m.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join(' · ')}</p>
    </div></details>`;
  host.querySelectorAll('.sp-viz').forEach((box, i) => mountChart(box, m.viz[i]));
}

/* ---------- vẽ theo bề rộng thật, vẽ lại khi đổi cỡ / mở sub-tab ---------- */
const hosts = [];
function draw(host) {
  const w = Math.round(host.clientWidth); if (!w || w === +host.dataset.w) return;
  host.dataset.w = w;
  try { host.innerHTML = DRAW[host._c.kind](host._c, Math.max(300, w)); } catch (e) { console.error('livestock-policy chart', host._c.title, e); }
}
const ro = 'ResizeObserver' in window ? new ResizeObserver(es => es.forEach(e => draw(e.target))) : null;
function mountChart(box, c) { const host = box.querySelector('.sp-chart'); host._c = c; hosts.push(host); if (ro) ro.observe(host); draw(host); }

/* ---------- khung trang ---------- */
root.innerHTML = GROUPS.map(g => `<div class="sp-pane" id="sp-pane-${g.id}" data-group="${g.id}" hidden><div class="sp-layout"><aside class="sp-toc" aria-label="Các câu hỏi trong nhóm"></aside><div class="sp-mods">${g.modules.map(id => `<article class="sp-module" data-mod="${id}" data-block-id="${esc(MODS[id]?.block)}" data-update-kind="event" data-cadence="event" data-refresh-status="snapshot"></article>`).join('')}</div></div></div>`).join('');

let nav, panes = [];
function setParam(g, mod) {
  try { const u = new URL(location.href); u.searchParams.set('policy', g); if (mod) u.searchParams.set('m', mod); else u.searchParams.delete('m'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch { /* file:// */ }
}
function showGroup(id, opts = {}) {
  if (!panes.some(p => p.dataset.group === id)) id = GROUPS[0].id;
  panes.forEach(p => { p.hidden = p.dataset.group !== id; });
  nav.querySelectorAll('button').forEach(b => { const on = b.dataset.go === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  store.set('cn-sp-group', id);
  if (!opts.silent) setParam(id, opts.mod);
  hosts.forEach(draw);
  if (opts.mod) requestAnimationFrame(() => root.querySelector(`.sp-module[data-mod="${opts.mod}"]`)?.scrollIntoView({block: 'start'}));
}
function build() {
  nav = el('nav', 'sp-groups'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Nhóm chính sách');
  GROUPS.forEach(g => {
    const b = el('button', '', `${g.n}. ${esc(g.label)}`); b.type = 'button'; b.dataset.go = g.id; b.id = 'sp-tab-' + g.id; b.setAttribute('role', 'tab');
    const pane = root.querySelector(`.sp-pane[data-group="${g.id}"]`);
    if (pane) { b.setAttribute('aria-controls', pane.id); pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', b.id); panes.push(pane); }
    b.addEventListener('click', () => showGroup(g.id));
    nav.append(b);
    const toc = pane?.querySelector('.sp-toc');
    if (toc) {
      toc.innerHTML = `<ol>${g.modules.map(id => `<li><a href="#sp-m-${id.replace('.', '-')}" data-mod="${id}"><span>${id}</span>${esc(MODS[id]?.short || '')}</a></li>`).join('')}</ol>`;
      toc.addEventListener('click', e => { const a = e.target.closest('a[data-mod]'); if (!a) return; e.preventDefault(); root.querySelector(`.sp-module[data-mod="${a.dataset.mod}"]`)?.scrollIntoView({block: 'start', behavior: 'smooth'}); setParam(g.id, a.dataset.mod); });
    }
  });
  nav.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; const bs = [...nav.children], i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const n = bs[(i + d + bs.length) % bs.length]; n.focus(); n.click(); });
  root.prepend(nav);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const id = e.target.dataset.mod; e.target.closest('.sp-pane')?.querySelectorAll('.sp-toc a').forEach(a => a.classList.toggle('active', a.dataset.mod === id)); }), {rootMargin: '-20% 0px -65% 0px'});
    root.querySelectorAll('.sp-module[data-mod]').forEach(m => io.observe(m));
  }
}

P.modules.forEach(m => { try { renderModule(m); } catch (e) { console.error('livestock-policy', m.id, e); } });
build();
const q = new URLSearchParams(location.search), qg = q.get('policy'), qm = q.get('m');
const start = GROUPS.some(g => g.id === qg) ? qg : qm && MODS[qm] ? GROUPS.find(g => g.modules.includes(qm))?.id : store.get('cn-sp-group');
showGroup(start, {silent: true});
if (qm && MODS[qm]) { const go = () => setTimeout(() => { if (root.offsetParent) root.querySelector(`.sp-module[data-mod="${qm}"]`)?.scrollIntoView({block: 'start'}); }, 600); if (document.readyState === 'complete') go(); else addEventListener('load', go, {once: true}); }
addEventListener('resize', () => hosts.forEach(draw));
document.addEventListener('click', () => setTimeout(() => hosts.forEach(draw), 60), true);
setTimeout(() => window.FinShareImage?.scan(root), 1600);
};
})();
