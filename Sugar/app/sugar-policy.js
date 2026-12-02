/* Đường · Bức tranh ngành › 04 Chính sách (02/12/2026) — dựng theo khuôn tab Chính sách ngành Điện (Dien/app/power-policy.js):
   nhóm dạng nút → mục lục trái → module (số + câu hỏi, 1 dòng insight có số, chart, chip hướng tác động, kênh tài chính, mã niêm yết,
   phần gập "Giải thích & căn cứ"). Nội dung lấy từ data/sugar-policy.js (window.SUGAR_POLICY, dựng từ data/sugar/policy.json bằng
   scripts/build_sugar_policy.py). Chart là SVG vẽ theo đúng bề rộng khung (vẽ lại khi đổi cỡ, khi mở sub-tab) nên chữ không bị thu nhỏ ở 390px.
   Trạng thái nhóm/module ở ?policy=&m= như Điện. */
(() => {
'use strict';
const P = window.SUGAR_POLICY, root = document.getElementById('sugar-policy');
if (!P || !root) return;

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const nfa = v => nf(v, Number.isInteger(v) ? 0 : 2).replace(/(,\d*?)0+$/, '$1').replace(/,$/, '');
const dmy = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : (s || '');
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } }};
const tw = (s, px = 12) => String(s).length * px * 0.56;  // ước bề rộng chữ (Inter)
const T = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const MODS = Object.fromEntries(P.modules.map(m => [m.id, m]));
const GROUPS = P.groups || [];
const NOW = P.as_of;
const svg = (W, H, aria, body) => `<svg class="chart sp-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}">${body}</svg>`;
const txt = (x, y, s, cls = 'lb', anchor = 'start', extra = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${cls}" text-anchor="${anchor}"${extra}>${esc(s)}</text>`;
function niceMax(v, steps = 5) { const raw = v / steps, p = 10 ** Math.floor(Math.log10(raw)), m = [1, 2, 2.5, 5, 10].find(k => k * p >= raw); return {max: m * p * steps, step: m * p}; }
// Gán nhãn vào làn (lane) để không chồng nhau: trả về chỉ số làn cho từng [x0, x1].
function lanes(spans, maxLane = 3) { const ends = []; return spans.map(([a, b]) => { let i = ends.findIndex(e => e + 8 < a); if (i < 0) { i = ends.length < maxLane ? ends.length : ends.indexOf(Math.min(...ends)); } ends[i] = b; return i; }); }
function yearTicks(t0, t1, X, minGap = 42) {
  const y0 = new Date(t0).getUTCFullYear(), y1 = new Date(t1).getUTCFullYear(), out = [];
  const every = (X(Date.UTC(y0 + 1, 0, 1)) - X(Date.UTC(y0, 0, 1))) >= minGap ? 1 : 2;
  for (let y = y0; y <= y1; y++) { const t = Date.UTC(y, 0, 1); if (t >= t0 && t <= t1 && (y - y0) % every === 0) out.push([y, X(t)]); }
  return out;
}

/* ---------- chart: bậc thang theo thời gian (thuế suất) ---------- */
function stepChart(c, W) {
  const narrow = W < 560, L = 34, R = 14, top = 30, H = narrow ? 260 : 300, B = H - 26;
  const t0 = T(c.x0), t1 = T(c.x1), X = t => L + (W - L - R) * (t - t0) / (t1 - t0);
  const {max, step} = niceMax(c.ymax || 100, 4), Y = v => B - (B - top) * v / max;
  let g = '';
  for (let v = 0; v <= max + 1e-9; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/>` + txt(L - 6, Y(v) + 4, nf(v) + (v === max ? '%' : ''), 'ax', 'end');
  yearTicks(t0, t1, X).forEach(([y, x]) => { g += `<line x1="${x}" x2="${x}" y1="${B}" y2="${B + 4}" class="axl"/>` + txt(x, B + 17, narrow ? `'${String(y).slice(2)}` : y, 'ax', 'middle'); });
  g += `<line x1="${L}" x2="${W - R}" y1="${B}" y2="${B}" class="axl"/>`;
  if (c.band) { const a = X(T(c.band.from)), b = X(T(c.band.to)); g = `<rect x="${a}" y="${top}" width="${b - a}" height="${B - top}" class="band"/>` + g + txt((a + b) / 2, top + 13, c.band.label, 'bl', 'middle'); }
  // Mốc: vạch chấm + nhãn trên đầu, xếp làn để không đè nhau.
  const marks = c.marks || [], mx = marks.map(m => X(T(m.date)));
  const ml = lanes(mx.map((x, i) => { const w = tw(marks[i].label, 11); return [x - w / 2, x + w / 2]; }), 2);
  marks.forEach((m, i) => { const x = mx[i]; g += `<line x1="${x}" x2="${x}" y1="${top - 2 + ml[i] * 0}" y2="${B}" class="mk"/>` + txt(Math.min(Math.max(x, L + tw(m.label, 11) / 2), W - R - tw(m.label, 11) / 2), 11 + ml[i] * 13, m.label, 'mkl', 'middle'); });
  if (c.ref) { const y = Y(c.ref.value); g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="${c.ref.color || '#861C52'}" stroke-width="1.6" stroke-dasharray="6 4"/>` + txt(L + 6, y - 6, (c.ref.short || c.ref.label), 'vl', 'start', ` fill="${c.ref.color || '#861C52'}"`); }
  (c.series || []).forEach((s, si) => {
    const pts = s.points, path = []; let last = null;
    pts.forEach(([d, v], i) => {
      const x = X(T(d));
      if (last != null) path.push(`H${x.toFixed(1)}`);
      if (v == null) return;
      path.push(`${last == null ? 'M' : 'V'}${last == null ? x.toFixed(1) + ' ' : ''}${Y(v).toFixed(1)}`);
      last = v;
      const nx = pts[i + 1] ? X(T(pts[i + 1][0])) : W - R, seg = nx - x;
      if (v > 0 && seg > tw(nfa(v) + '%', 11) + 8) {
        const below = si === 2;
        g += txt(x + 5, Y(v) + (below ? 14 : -6), nfa(v) + '%', 'vl', 'start', ` fill="${s.color}"`);
      }
    });
    const endP = pts[pts.length - 1];
    g += `<path d="${path.join(' ')}" fill="none" stroke="${s.color}" stroke-width="2.4"${s.dash ? ' stroke-dasharray="5 4"' : ''}><title>${esc(s.name)}</title></path>`;
    if (endP[1] == null && last != null) g += `<circle cx="${X(T(endP[0]))}" cy="${Y(last)}" r="3.5" fill="#fff" stroke="${s.color}" stroke-width="2"/>`;
  });
  if (c.now) { const x = X(T(NOW)); g += `<line x1="${x}" x2="${x}" y1="${top}" y2="${B}" class="now"/>` + txt(x + 4, B - 6, 'Nay', 'nowl'); }
  return svg(W, H, c.title, g);
}

/* ---------- chart: dòng thời gian các mốc văn bản ---------- */
function timelineChart(c, W) {
  const ev = c.events || [], KC = {key: '#1D2678', start: '#8997D6', review: '#59C5C8', end: '#861C52'};
  if (W < 600) {  // điện thoại: trục dọc, mỗi mốc một dòng
    const L = 86, rh = 46, H = ev.length * rh + 10;
    let g = `<line x1="${L}" x2="${L}" y1="14" y2="${H - 14}" class="axl"/>`;
    ev.forEach((e, i) => {
      const y = 20 + i * rh, col = KC[e.kind] || '#2938A8';
      g += txt(L - 12, y + 4, dmy(e.date), 'tdl', 'end');
      g += e.kind === 'end' ? `<circle cx="${L}" cy="${y}" r="6" fill="#fff" stroke="${col}" stroke-width="2.5"/>` : `<circle cx="${L}" cy="${y}" r="${e.kind === 'key' ? 7 : 5}" fill="${col}"/>`;
      g += txt(L + 14, y + 4, e.label, e.kind === 'key' ? 'tkl' : 'tll') + (e.doc ? txt(L + 14, y + 20, e.doc, 'ax') : '');
    });
    return svg(W, H, c.title, g);
  }
  const L = 16, R = 16, H = 290, AY = 140, t0 = T(c.x0), t1 = T(c.x1), X = t => L + (W - L - R) * (t - t0) / (t1 - t0);
  let g = `<line x1="${L}" x2="${W - R}" y1="${AY}" y2="${AY}" class="axb"/>`;
  yearTicks(t0, t1, X, 50).forEach(([y, x]) => { g += `<line x1="${x}" x2="${x}" y1="${AY - 4}" y2="${AY + 4}" class="axl"/>` + txt(x, AY + 18, y, 'ax', 'middle'); });
  if (c.now) { const x = X(T(NOW)); g += `<line x1="${x}" x2="${x}" y1="${AY - 16}" y2="${AY + 22}" class="now"/>` + txt(x + 4, AY - 8, 'Nay', 'nowl'); }
  // Nhãn luân phiên trên/dưới trục, mỗi phía tối đa 2 làn.
  const xs = ev.map(e => X(T(e.date))), side = ev.map((_, i) => i % 2 ? 1 : -1);
  const wOf = e => Math.max(tw(e.label, 12), tw(dmy(e.date) + (e.doc ? ' · ' + e.doc : ''), 11)) + 8;
  const spanOf = (e, x) => x + wOf(e) > W - R ? [x - 6 - wOf(e), x + 4] : [x - 4, x + wOf(e)];
  const laneUp = lanes(ev.map((e, i) => side[i] < 0 ? spanOf(e, xs[i]) : [1e9, 1e9]), 3);
  const laneDn = lanes(ev.map((e, i) => side[i] > 0 ? spanOf(e, xs[i]) : [1e9, 1e9]), 3);
  ev.forEach((e, i) => {
    const x = xs[i], col = KC[e.kind] || '#2938A8', up = side[i] < 0, ln = up ? laneUp[i] : laneDn[i];
    const y1 = up ? AY - 30 - ln * 40 : AY + 46 + ln * 40, w = wOf(e), anchorRight = x + w > W - R, tx = anchorRight ? x - 6 : x + 6, an = anchorRight ? 'end' : 'start';
    g += `<line x1="${x}" x2="${x}" y1="${AY}" y2="${up ? y1 + 6 : y1 - 16}" stroke="${col}" stroke-width="1.2" opacity=".55"/>`;
    g += e.kind === 'end' ? `<circle cx="${x}" cy="${AY}" r="6" fill="#fff" stroke="${col}" stroke-width="2.5"/>` : `<circle cx="${x}" cy="${AY}" r="${e.kind === 'key' ? 7 : 5}" fill="${col}"/>`;
    g += txt(tx, y1 - 12, dmy(e.date) + (e.doc ? ' · ' + e.doc : ''), 'tdl', an) + txt(tx, y1 + 3, e.label, e.kind === 'key' ? 'tkl' : 'tll', an);
  });
  return svg(W, H, c.title, g);
}

/* ---------- chart: thanh ngang (1 chuỗi hoặc cộng dồn) ---------- */
function hbarChart(c, W) {
  const stack = c.type === 'stack', rows = c.rows || [], narrow = W < 520;
  const tot = r => stack ? r.values.reduce((a, b) => a + b, 0) : r.value;
  const lab = r => r.text || (nfa(tot(r)) + (c.unit === '%' ? '%' : ''));
  const lw = narrow ? 0 : Math.min(230, Math.max(...rows.map(r => tw(r.label, 12))) + 14), vw = Math.max(...rows.map(r => tw(lab(r), 11.5))) + 12;
  const rh = narrow ? 44 : 32, top = 6, H = top + rows.length * rh + 6, x0 = lw, span = W - lw - vw - 4;
  const max = Math.max(...rows.map(tot)) || 1, X = v => x0 + span * v / max;
  let g = '';
  rows.forEach((r, i) => {
    const y = top + i * rh, by = narrow ? y + 20 : y + 8, bh = narrow ? 14 : 16;
    g += narrow ? txt(0, y + 13, r.label, 'lb') : txt(lw - 10, y + 20, r.label, 'lb', 'end');
    if (stack) {
      let acc = 0;
      r.values.forEach((v, k) => { if (!v) return; const a = X(acc), b = X(acc + v); g += `<rect x="${a.toFixed(1)}" y="${by}" width="${Math.max(1, b - a).toFixed(1)}" height="${bh}" fill="${c.keys[k].color}"${k ? '' : ' rx="2"'}><title>${esc(r.label)} · ${esc(c.keys[k].name)}: ${nfa(v)}%</title></rect>`; if (b - a > tw(nfa(v) + '%', 10.5) + 8) g += txt((a + b) / 2, by + bh - 3.5, nfa(v) + '%', 'inl', 'middle'); acc += v; });
      g += txt(X(acc) + 6, by + bh - 3, lab(r), 'vl', 'start', ` fill="${c.keys[r.values[1] ? 1 : 0].color}"`);
    } else {
      const col = r.color || '#1D2678';
      g += `<rect x="${x0}" y="${by}" width="${Math.max(1, X(r.value) - x0).toFixed(1)}" height="${bh}" rx="3" fill="${col}"><title>${esc(r.label)}: ${esc(lab(r))}</title></rect>` + txt(X(r.value) + 6, by + bh - 3, lab(r), 'vl', 'start', ` fill="${col}"`);
    }
  });
  return svg(W, H, c.title, g);
}

/* ---------- chart: cột đứng (+ đường tỷ lệ trục phải, + vạch tham chiếu) ---------- */
function colChart(c, W) {
  const combo = c.type === 'combo', cats = c.categories, narrow = W < 520;
  const bars = combo ? c.bars : [{name: c.title, color: c.color, values: c.values}];
  const L = 40, R = combo ? 40 : 12, top = 22, H = 270, B = H - 24;
  const peak = Math.max(...bars.flatMap(b => b.values), c.ref?.value || 0);
  const {max, step} = niceMax(peak * 1.12, 4), Y = v => B - (B - top) * v / max, band = (W - L - R) / cats.length;
  let g = '';
  for (let v = 0; v <= max + 1e-9; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/>` + txt(L - 6, Y(v) + 4, nf(v), 'ax', 'end');
  const gw = Math.min(band * 0.74, 34 * bars.length), bw = gw / bars.length;
  cats.forEach((cat, i) => {
    const cx = L + band * (i + 0.5);
    g += txt(cx, B + 17, cat, 'ax', 'middle');
    bars.forEach((b, k) => {
      const v = b.values[i], x = cx - gw / 2 + k * bw;
      g += `<rect x="${x.toFixed(1)}" y="${Y(v).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${(B - Y(v)).toFixed(1)}" rx="2" fill="${b.color}"><title>${esc(cat)} · ${esc(b.name)}: ${nfa(v)} ${esc(c.unit || '')}</title></rect>`;
      if (!narrow || !combo) g += txt(x + (bw - 2) / 2, Y(v) - 4, nfa(v), 'cvl', 'middle');
    });
  });
  g += `<line x1="${L}" x2="${W - R}" y1="${B}" y2="${B}" class="axl"/>`;
  if (c.ref) { const y = Y(c.ref.value); g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#861C52" stroke-width="1.6" stroke-dasharray="6 4"/>` + txt(L + 4, y - 6, c.ref.label, 'vl', 'start', ' fill="#861C52"'); }
  if (combo) {
    const ln = c.line, Y2 = v => B - (B - top) * v / 100;
    for (let v = 0; v <= 100; v += 25) g += txt(W - R + 6, Y2(v) + 4, v + '%', 'ax');
    const pts = ln.values.map((v, i) => [L + band * (i + 0.5), Y2(v)]);
    g += `<polyline points="${pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${ln.color}" stroke-width="2.2"/>`;
    pts.forEach(([x, y], i) => { g += `<circle cx="${x}" cy="${y}" r="4" fill="${ln.color}"/>` + `<rect x="${x - 21}" y="${y - 23}" width="42" height="16" rx="8" class="pill"/>` + txt(x, y - 11, nf(ln.values[i], 1).replace(/,0$/, '') + '%', 'pvl', 'middle', ` fill="${ln.color}"`); });
  }
  return svg(W, H, c.title, g);
}

const DRAW = {step: stepChart, timeline: timelineChart, hbars: hbarChart, stack: hbarChart, combo: colChart, vbars: colChart};
const legendOf = c => {
  const it = [];
  if (c.type === 'step') { (c.series || []).forEach(s => it.push([s.color, s.name, 'line'])); if (c.band) it.push(['band', c.band.label, 'band']); if (c.ref) it.push([c.ref.color || '#861C52', c.ref.label, 'dash']); }
  if (c.type === 'combo') { c.bars.forEach(b => it.push([b.color, b.name, 'box'])); it.push([c.line.color, c.line.name + ' (trục phải)', 'line']); }
  if (c.type === 'stack') c.keys.forEach(k => it.push([k.color, k.name, 'box']));
  if (c.type === 'timeline') it.push(['#1D2678', 'Quyết định áp dụng, gia hạn', 'dot'], ['#59C5C8', 'Rà soát', 'dot'], ['#861C52', 'Hết hạn', 'ring']);
  if (!it.length) return '';
  return `<div class="sp-legend">${it.map(([col, name, kind]) => `<span><i class="k-${kind}"${kind === 'band' ? '' : ` style="--c:${col}"`}></i>${esc(name)}</span>`).join('')}</div>`;
};

/* ---------- vẽ theo bề rộng thật, vẽ lại khi đổi cỡ / mở sub-tab ---------- */
const hosts = [];
function draw(host) {
  const w = Math.round(host.clientWidth); if (!w || w === +host.dataset.w) return;
  host.dataset.w = w;
  try { host.innerHTML = DRAW[host._c.type](host._c, Math.max(300, w)); } catch (e) { console.error('sugar-policy chart', host._c.title, e); }
}
const ro = 'ResizeObserver' in window ? new ResizeObserver(es => es.forEach(e => draw(e.target))) : null;
function mountChart(box, c) {
  const host = box.querySelector('.sp-chart'); host._c = c; hosts.push(host);
  if (ro) ro.observe(host); draw(host);
}

/* ---------- module ---------- */
const ARROW = {up: '▲', down: '▼', flat: '←'};
const EXPO = {direct: 'Trực tiếp', indirect: 'Gián tiếp', potential: 'Tiềm năng'};
function renderModule(m) {
  const host = root.querySelector(`.sp-module[data-mod="${m.id}"]`); if (!host) return;
  const vis = m.charts.map((c, i) => `<div class="viz-block sp-viz"><div class="chart-title">${esc(c.title)}</div>${c.sub ? `<div class="chart-sub">${esc(c.sub)}</div>` : ''}<div class="sp-chart" data-ci="${i}"></div>${c.chips ? `<div class="sp-cchips">${c.chips.map(k => `<span>${esc(k)}</span>`).join('')}${c.chip_value ? `<b>${esc(c.chip_value)}</b>` : ''}</div>` : ''}${legendOf(c)}<div class="sp-src">Nguồn: ${esc(c.source)}</div></div>`).join('');
  const who = (m.affected || []).filter(a => a.n);
  host.innerHTML = `<header class="sp-mh"><span class="sp-code">${esc(m.id)}</span><h3 class="sp-title">${esc(m.title)}</h3>${m.badge ? `<span class="sp-badge b-${esc(m.badge.kind)}">${esc(m.badge.text)}</span>` : ''}</header>
    <p class="sp-concl">${esc(m.insight)}</p>
    <div class="sp-vis${m.charts.length > 1 ? ' sp-two' : ''}">${vis}</div>
    <div class="sp-dchips">${m.dirs.map(d => `<span class="sp-dc d-${esc(d.dir)}" title="${esc(d.text || '')}" tabindex="0"><b aria-hidden="true">${ARROW[d.dir]}</b>${esc(d.src)}<small>${esc(d.label)}</small></span>`).join('')}</div>
    <div class="sp-foot">${m.channels.map(c => `<span class="sp-chan">${esc(c)}</span>`).join('')}<span class="sp-sep"></span>${m.affected.map(a => `<span class="sp-chip t-${esc(a.k)}" title="${esc(EXPO[a.k])}${a.n ? ': ' + esc(a.n) : ''}">${esc(a.t)}</span>`).join('')}</div>
    <details class="sp-detail"><summary>Giải thích & căn cứ</summary><div class="sp-detail-b">
      ${m.explain.map(p => `<p>${esc(p)}</p>`).join('')}
      ${m.dirs.some(d => d.text) ? `<div class="sp-dirs">${m.dirs.map(d => `<p class="d-${esc(d.dir)}"><b>${ARROW[d.dir]} ${esc(d.src)}</b> ${esc(d.text || '')}</p>`).join('')}</div>` : ''}
      <dl class="sp-kv">${m.basis.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      ${who.length ? `<p class="sp-who">${who.map(a => `<b>${esc(a.t)}</b> ${esc(a.n)}`).join(' · ')}</p>` : ''}
      <p class="sp-srcs">Nguồn: ${m.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a> (${dmy(s.date)})`).join(' · ')}</p>
    </div></details>`;
  host.querySelectorAll('.sp-viz').forEach((box, i) => mountChart(box, m.charts[i]));
}

/* ---------- khung trang: mỗi nhóm một pane gồm mục lục trái + các module ---------- */
root.innerHTML = GROUPS.map(g => `<div class="sp-pane" id="sp-pane-${g.id}" data-group="${g.id}" hidden><div class="sp-layout"><aside class="sp-toc" aria-label="Các câu hỏi trong nhóm"></aside><div class="sp-mods">${g.modules.map(id => `<article class="sp-module" data-mod="${id}" data-block-id="${esc(MODS[id]?.block)}" data-update-kind="event" data-cadence="event" data-refresh-status="snapshot"></article>`).join('')}</div></div></div>`).join('');

/* ---------- nhóm, mục lục, trạng thái URL ---------- */
let nav, panes = [];
function setParam(g, mod) {
  try { const u = new URL(location.href); u.searchParams.set('policy', g); if (mod) u.searchParams.set('m', mod); else u.searchParams.delete('m'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch { /* file:// */ }
}
function showGroup(id, opts = {}) {
  if (!panes.some(p => p.dataset.group === id)) id = GROUPS[0].id;
  panes.forEach(p => { p.hidden = p.dataset.group !== id; });
  nav.querySelectorAll('button').forEach(b => { const on = b.dataset.go === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  store.set('sp-group', id);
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
  nav.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; const bs = [...nav.children], i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const n = bs[(i + d + bs.length) % bs.length]; n.click(); n.focus(); });
  root.prepend(nav);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const id = e.target.dataset.mod; e.target.closest('.sp-pane')?.querySelectorAll('.sp-toc a').forEach(a => a.classList.toggle('active', a.dataset.mod === id)); }), {rootMargin: '-35% 0px -55% 0px'});
    root.querySelectorAll('.sp-module[data-mod]').forEach(m => io.observe(m));
  }
}

P.modules.forEach(m => { try { renderModule(m); } catch (e) { console.error('sugar-policy', m.id, e); } });
build();
const q = new URLSearchParams(location.search), qg = q.get('policy'), qm = q.get('m');
const start = GROUPS.some(g => g.id === qg) ? qg : qm && MODS[qm] ? GROUPS.find(g => g.modules.includes(qm))?.id : store.get('sp-group');
showGroup(start, {silent: true});
// Link sâu ?m=2.1: cuộn sau khi khung trang (sugar-frame.js) đã mở đúng sub-tab.
if (qm && MODS[qm]) { const go = () => setTimeout(() => { if (root.offsetParent) root.querySelector(`.sp-module[data-mod="${qm}"]`)?.scrollIntoView({block: 'start'}); }, 400); if (document.readyState === 'complete') go(); else addEventListener('load', go, {once: true}); }
// Sub-tab đang ẩn lúc dựng: vẽ khi được mở (ResizeObserver lo phần lớn; thêm lượt quét cho trình duyệt cũ) và gắn nút chia sẻ ảnh.
addEventListener('resize', () => hosts.forEach(draw));
document.addEventListener('click', () => setTimeout(() => hosts.forEach(draw), 60), true);
setTimeout(() => window.FinShareImage?.scan(root), 1600);
})();
