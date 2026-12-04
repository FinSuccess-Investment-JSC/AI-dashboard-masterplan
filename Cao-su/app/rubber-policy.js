/* Cao su · Bức tranh ngành › 05 Chính sách (02/12/2026) — khuôn tab Chính sách ngành Điện / Nhựa (Nhua/app/plastic-policy.js):
   nhóm dạng nút → mục lục trái → module (số + câu hỏi, 1 dòng nhận định có số, chart, chip hướng tác động, kênh tài chính,
   mã niêm yết, phần gập "Giải thích & căn cứ"). Dữ liệu: window.RUBBER_POLICY (data/rubber-policy.js, dựng bởi scripts/build_rubber_policy.py
   từ data/rubber/policy.json + ops.json + map/land_conversion.json). Chart là SVG vẽ theo bề rộng khung, vẽ lại khi đổi cỡ / mở sub-tab. */
(() => {
'use strict';
const P = window.RUBBER_POLICY;
if (!P) return;
window.CS_POLICY_MOUNT = root => {
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } }};
const tw = (s, px = 12) => String(s).length * px * 0.56;
const MODS = Object.fromEntries(P.modules.map(m => [m.id, m]));
const GROUPS = P.groups || [];
const COL = {navy: '#1D2678', blue: '#2938A8', lblue: '#8997D6', teal: '#59C5C8', plum: '#861C52', gold: '#D9A400', grey: '#A8B0BF'};
const svg = (W, H, aria, body) => `<svg class="chart sp-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}">${body}</svg>`;
const txt = (x, y, s, cls = 'lb', anchor = 'start', extra = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${cls}" text-anchor="${anchor}"${extra}>${esc(s)}</text>`;
const wrap = (s, n) => { const out = []; let cur = ''; String(s).split(' ').forEach(w => { if (cur && (cur + ' ' + w).length > n) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }); if (cur) out.push(cur); return out; };
const maxc = W => Math.max(22, Math.floor((W - 12) / 6.4));
const DAY = 864e5, now = new Date(), todayStr = new Date(now.getTime() - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const dmy = s => s.split('-').reverse().join('/');
const kk = (cls, color, t) => `<span><i class="${cls}" style="--c:${color}"></i>${t}</span>`;

/* ---------- thanh ngang 1–2 dãy: rows = [{label, hl, tip, bars:[{v, color, text, op, tip}]}] ---------- */
function rowsChart(rows, W, aria, o = {}) {
  const narrow = W < 520, bh = o.two ? 14 : 18, gap = o.two ? 3 : 0, per = rows[0].bars.length * bh + (rows[0].bars.length - 1) * gap;
  const lw = narrow ? 0 : Math.min(270, Math.max(...rows.map(r => tw(r.label, 13))) + 14), vw = Math.max(...rows.flatMap(r => r.bars.map(b => tw(b.text, 11.5)))) + 10;
  const span = W - lw - vw - 4, max = Math.max(...rows.flatMap(r => r.bars.map(b => b.v))) || 1;
  let g = '', y0 = 4;
  rows.forEach(r => {
    const lines = narrow ? wrap(r.label, maxc(W)) : wrap(r.label, Math.max(14, Math.floor((lw - 14) / 7.4)));
    const h = narrow ? per + 14 + lines.length * 15 + 8 : Math.max(per + 16, lines.length * 15 + 8);
    const by = narrow ? y0 + 6 + lines.length * 15 : y0 + (h - per) / 2;
    const wt = r.hl ? ' font-weight="800"' : '';
    if (narrow) lines.forEach((l, i) => { g += txt(0, y0 + 13 + i * 15, l, 'lb', 'start', wt); });
    else lines.forEach((l, i) => { g += txt(lw - 10, y0 + h / 2 - (lines.length - 1) * 7.5 + 4 + i * 15, l, 'lb', 'end', wt); });
    r.bars.forEach((b, i) => {
      const yy = by + i * (bh + gap), w = Math.max(1.5, span * b.v / max);
      g += `<rect x="${lw}" y="${yy.toFixed(1)}" width="${w.toFixed(1)}" height="${bh}" rx="3" fill="${b.color}" opacity="${b.op ?? 1}"><title>${esc(r.label)}${r.tip ? ': ' + esc(r.tip) : ''}${b.tip ? ' · ' + esc(b.tip) : ''}</title></rect>` + txt(lw + w + 6, yy + bh - 4, b.text, 'vl', 'start', ` fill="${b.color}"`);
    });
    y0 += h;
  });
  return svg(W, y0 + 4, aria, g);
}

/* ---------- 1.1: cột chồng (bồi thường đất + thanh lý vườn cây) + đường doanh thu KCN ---------- */
function landIncome(d, W, c) {
  const cats = d.categories, narrow = W < 520, L = 50, R = 10, top = 34, H = narrow ? 270 : 310, B = H - 30, n = cats.length;
  const tot = cats.map((_, i) => (d.comp[i] || 0) + (d.liq[i] || 0)), max = Math.ceil(Math.max(...tot, ...d.kcn.filter(Number.isFinite)) * 1.1 / 500) * 500;
  const slot = (W - L - R) / n, bw = Math.min(56, slot * .56), Y = v => B - (B - top) * v / max, X = i => L + slot * (i + .5);
  let g = '';
  [0, .5, 1].forEach(f => { const v = max * f; g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/>` + txt(L - 6, Y(v) + 4, nf(v), 'ax', 'end'); });
  cats.forEach((k, i) => {
    const x = X(i) - bw / 2, q = /^Q/.test(k);
    let acc = 0;
    [['comp', COL.navy, 'Bồi thường, hỗ trợ đất'], ['liq', COL.teal, 'Thanh lý vườn cây']].forEach(([key, color, nm]) => {
      const v = d[key][i] || 0, y1 = Y(acc + v), h = Y(acc) - y1;
      g += `<rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${bw}" height="${Math.max(.8, h).toFixed(1)}" fill="${color}" opacity="${q ? .6 : 1}"><title>${esc(k)} · ${nm}: ${nf(v)} tỷ đồng</title></rect>`;
      acc += v;
    });
    g += txt(X(i), Y(tot[i]) - 6, nf(tot[i]), 'vl', 'middle', ` fill="${COL.navy}"`) + txt(X(i), B + 18, k, 'ax', 'middle');
  });
  const pts = d.kcn.map((v, i) => Number.isFinite(v) ? [X(i), Y(v), v, i] : null).filter(Boolean);
  g += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('')}" fill="none" stroke="${COL.gold}" stroke-width="2.6"/>`;
  pts.forEach(p => { g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="${COL.gold}" stroke="#fff" stroke-width="1.5"><title>${esc(cats[p[3]])} · Doanh thu KCN, hạ tầng: ${nf(p[2])} tỷ đồng</title></circle>`; });
  return svg(W, H, c.title, g);
}

/* ---------- 1.2: tiền trên mỗi ha ---------- */
function perHa(rows, W, c) {
  const r = [...rows].sort((a, b) => b.value - a.value).map(x => ({label: x.label, tip: x.note, bars: [{v: x.value, color: x.kind === 'road' ? COL.grey : COL.navy, text: nf(x.value, x.value < 1 ? 2 : 1) + ' tỷ/ha · ' + nf(x.ha, 0) + ' ha'}]}));
  return rowsChart(r, W, c.title);
}

/* ---------- 1.3: ha theo dự án, màu theo bước ---------- */
const STAGES = {};
function pipeline(rows, W, c) {
  const r = rows.map(x => ({label: x.label + ' (' + x.tickers.join(', ') + ')', tip: STAGES[x.stage]?.label, bars: [{v: x.ha, color: STAGES[x.stage]?.color || COL.grey, op: x.rubber ? 1 : .55, text: nf(x.ha, 0) + ' ha', tip: x.rubber ? 'diện tích cao su bị ảnh hưởng' : 'diện tích dự án'}]}));
  return rowsChart(r, W, c.title);
}

/* ---------- 2.1: mốc áp dụng EUDR ---------- */
const di = s => Date.parse(s) / DAY;
function timeline(d, W, c) {
  const t0 = di('2023-05-01'), t1 = di('2027-09-30'), narrow = W < 560, L = 6, R = 14, X = t => L + (W - L - R) * (t - t0) / (t1 - t0);
  let y = 12, g = '';
  for (let yr = 2023; yr <= 2027; yr++) { const x = X(di(yr + '-01-01')); g += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${y}" y2="${y + 6}" class="axl"/>` + txt(Math.max(L, x) + 3, y + 4, String(yr), 'ax'); }
  y += 14;
  const top = y;
  d.rows.forEach(r => {
    const cur = r.state === 'current', cc = cur ? COL.navy : COL.grey;
    g += txt(L, y + 12, r.label + (cur ? ' · đang áp dụng' : ''), 'lb', 'start', cur ? '' : ' opacity=".8"'); y += 28;
    const a = X(di(r.large)), b = X(di(r.small));
    g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" class="axb"/><line x1="${a.toFixed(1)}" x2="${b.toFixed(1)}" y1="${y}" y2="${y}" stroke="${cc}" stroke-width="5" stroke-linecap="round"/>`;
    g += `<path d="M${a.toFixed(1)},${y - 9}l8,9l-8,9l-8,-9z" fill="${cc}"><title>Doanh nghiệp lớn, vừa: ${dmy(r.large)}</title></path><circle cx="${b.toFixed(1)}" cy="${y}" r="6.5" fill="${cc}"><title>Doanh nghiệp nhỏ, siêu nhỏ: ${dmy(r.small)}</title></circle>`;
    g += txt(a, y + 26, dmy(r.large), 'vl', 'middle', ` fill="${cc}"`) + txt(Math.min(b + 4, W - 50), y + 26, dmy(r.small), 'vl', 'start', ` fill="${cc}"`);
    y += 44;
  });
  const yEnd = y - 8;
  d.events.forEach(e => { const x = X(di(e.date)); g += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${top - 2}" y2="${yEnd}" class="mk"/>`; });
  const xn = X(di(todayStr)); if (xn > L && xn < W - R) g += `<line x1="${xn.toFixed(1)}" x2="${xn.toFixed(1)}" y1="${top - 2}" y2="${yEnd}" class="now"/>`;
  d.events.forEach(e => {
    const x = X(di(e.date)), ls = wrap(dmy(e.date) + ' · ' + e.label, narrow ? 30 : 46);
    ls.forEach((l, j) => { g += txt(Math.min(x + 5, W - 190), y + 14 + j * 14, l, 'mkl', 'start'); });
    y += 14 * ls.length + 4;
  });
  g += `<line x1="${L}" x2="${L + 18}" y1="${y + 14}" y2="${y + 14}" class="now"/>` + txt(L + 24, y + 18, 'Hôm nay ' + dmy(todayStr), 'nowl');
  y += 26;
  return svg(W, y + 4, c.title, g);
}

/* ---------- 2.2: sản lượng theo nước, màu theo nhóm rủi ro ---------- */
function risk(d, W, c) {
  const pct = t => nf(t / d.world_t * 100, 1) + '%';
  const rows = [...d.countries].sort((a, b) => b.t - a.t).map(x => ({label: x.label, hl: x.hl, tip: d.classes[x.cls].label, bars: [{v: x.t / 1000, color: d.classes[x.cls].color, text: nf(x.t / 1000, 0) + ' nghìn tấn · ' + pct(x.t)}]}));
  rows.push({label: 'Nước khác', bars: [{v: d.other_t / 1000, color: d.classes.other.color, text: nf(d.other_t / 1000, 0) + ' nghìn tấn · ' + pct(d.other_t)}]});
  return rowsChart(rows, W, c.title);
}

/* ---------- 2.3: tỷ trọng thị trường nhập, 2 năm ---------- */
function markets(d, W, c) {
  const cs = [COL.grey, COL.navy];
  const rows = [...d.rows].sort((a, b) => (a.key === 'other') - (b.key === 'other') || b.share[1] - a.share[1]).map(x => ({label: x.label, hl: x.hl, tip: nf(x.v[1] / 1000, 1) + ' nghìn tấn năm ' + d.years[1], bars: d.years.map((yr, i) => ({v: x.share[i], color: x.hl ? (i ? COL.plum : '#C7A0B5') : cs[i], text: nf(x.share[i], 1) + '%', tip: yr}))}));
  return rowsChart(rows, W, c.title, {two: true});
}

const DRAW = {land_income: landIncome, per_ha: perHa, pipeline, timeline, risk, markets};
function legendOf(m) {
  const t = m.viz.type, d = m.data;
  let it = [];
  if (t === 'land_income') it = [kk('', COL.navy, 'Bồi thường, hỗ trợ đất'), kk('', COL.teal, 'Thanh lý vườn cây'), kk('k-line', COL.gold, 'Doanh thu KCN, hạ tầng')];
  else if (t === 'per_ha') it = [kk('', COL.navy, 'Giao cho KCN'), kk('', COL.grey, 'Nhà nước thu hồi làm đường')];
  else if (t === 'pipeline') it = m.stages.map(s => kk('', s.color, esc(s.label))).concat(['<span>Nhạt: diện tích dự án (nguồn không tách đất cao su)</span>']);
  else if (t === 'timeline') it = [kk('k-dot', COL.navy, 'Doanh nghiệp nhỏ, siêu nhỏ'), '<span>◆ Doanh nghiệp lớn, vừa</span>'];
  else if (t === 'risk') it = Object.values(d.classes).map(k => kk('', k.color, esc(k.label)));
  else if (t === 'markets') it = [kk('', COL.grey, d.years[0]), kk('', COL.navy, d.years[1])];
  return it.length ? `<div class="sp-legend">${it.join('')}</div>` : '';
}

/* ---------- module ---------- */
const ARROW = {up: '▲', down: '▼', flat: '←'};
function insightOf(m) {
  const eu = Math.ceil((Date.parse('2026-12-30') - Date.parse(todayStr)) / DAY);
  return m.insight.replace('{eudr_days}', eu > 0 ? `còn ${eu} ngày` : 'đã áp dụng');
}
const hosts = [];
const ro = 'ResizeObserver' in window ? new ResizeObserver(es => es.forEach(e => draw(e.target))) : null;
function draw(host) {
  const w = Math.round(host.clientWidth); if (!w || w === +host.dataset.w) return;
  host.dataset.w = w;
  const m = host._m;
  try { host.innerHTML = DRAW[m.viz.type](m.data, Math.max(300, w), m.viz); } catch (e) { console.error('rubber-policy chart', m.id, e); }
}
function renderModule(m) {
  const host = root.querySelector(`.sp-module[data-mod="${m.id}"]`); if (!host) return;
  const v = m.viz;
  host.innerHTML = `<header class="sp-mh"><span class="sp-code">${esc(m.id)}</span><h3 class="sp-title">${esc(m.title)}</h3>${m.badge ? `<span class="sp-badge">${esc(m.badge)}</span>` : ''}</header>
    <p class="sp-concl">${esc(insightOf(m))}</p>
    <div class="sp-vis"><div class="viz-block sp-viz"><div class="chart-title">${esc(v.title)}</div>${v.sub ? `<div class="chart-sub">${esc(v.sub)}</div>` : ''}<div class="sp-chart"></div>${legendOf(m)}<div class="sp-src">Nguồn: ${esc(m.src_line)}</div></div></div>
    <div class="sp-dchips">${m.dirs.map(d => `<span class="sp-dc d-${esc(d.dir)}" title="${esc(d.label)}" tabindex="0"><b aria-hidden="true">${ARROW[d.dir]}</b>${esc(d.src)}<small>${esc(d.label)}</small></span>`).join('')}</div>
    <div class="sp-foot">${m.channels.map(x => `<span class="sp-chan">${esc(x)}</span>`).join('')}<span class="sp-sep"></span>${m.tickers.map(x => `<span class="sp-chip t-${esc(x.k)}">${esc(x.t)}</span>`).join('')}</div>
    <details class="sp-detail"><summary>Giải thích & căn cứ</summary><div class="sp-detail-b">
      <p>${esc(m.quick)}</p>
      <dl class="sp-kv">${(m.framework || []).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
      <p class="sp-srcs">Nguồn: ${m.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join(' · ')}</p>
    </div></details>`;
  const box = host.querySelector('.sp-chart'); box._m = m; hosts.push(box); if (ro) ro.observe(box); draw(box);
}
P.modules.forEach(m => (m.stages || []).forEach(s => { STAGES[s.id] = s; }));

root.innerHTML = GROUPS.map(g => `<div class="sp-pane" id="sp-pane-${g.id}" data-group="${g.id}" hidden><div class="sp-layout"><aside class="sp-toc" aria-label="Các câu hỏi trong nhóm"></aside><div class="sp-mods">${g.modules.map(id => `<article class="sp-module" data-mod="${id}" data-block-id="${esc(MODS[id]?.block)}" data-update-kind="event" data-cadence="event" data-refresh-status="snapshot"></article>`).join('')}</div></div></div>`).join('');

let nav, panes = [];
function setParam(g, mod) {
  try { const u = new URL(location.href); u.searchParams.set('policy', g); if (mod) u.searchParams.set('m', mod); else u.searchParams.delete('m'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch { /* file:// */ }
}
function showGroup(id, opts = {}) {
  if (!panes.some(p => p.dataset.group === id)) id = GROUPS[0].id;
  panes.forEach(p => { p.hidden = p.dataset.group !== id; });
  nav.querySelectorAll('button').forEach(b => { const on = b.dataset.go === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  store.set('cs-sp-group', id);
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

P.modules.forEach(m => { try { renderModule(m); } catch (e) { console.error('rubber-policy', m.id, e); } });
build();
const q = new URLSearchParams(location.search), qg = q.get('policy'), qm = q.get('m');
const start = GROUPS.some(g => g.id === qg) ? qg : qm && MODS[qm] ? GROUPS.find(g => g.modules.includes(qm))?.id : store.get('cs-sp-group');
showGroup(start, {silent: true});
if (qm && MODS[qm]) { const go = () => setTimeout(() => { if (root.offsetParent) root.querySelector(`.sp-module[data-mod="${qm}"]`)?.scrollIntoView({block: 'start'}); }, 600); if (document.readyState === 'complete') go(); else addEventListener('load', go, {once: true}); }
addEventListener('resize', () => hosts.forEach(draw));
document.addEventListener('click', () => setTimeout(() => hosts.forEach(draw), 60), true);
setTimeout(() => window.FinShareImage?.scan(root), 1600);
};
})();
