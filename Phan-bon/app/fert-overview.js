/* Phân bón · Bức tranh ngành › 01 Toàn ngành (Industry Monitor, 04/12/2026, yêu cầu người dùng).
   6 phần: 01 Bức tranh nhanh · 02 Cân đối cung cầu · 03 Mùa vụ và chu kỳ tiêu thụ · 04 Động lực nhu cầu từ nông nghiệp · 05 Thời tiết, nguồn nước · 06 Chu kỳ giá, thương mại toàn cầu.
   Dữ liệu: window.FERT_DATA (scripts/build_fertilizer.py, fetch_fertilizer_extra.py, fetch_fertilizer_crop_progress.py). Không nội suy, không dùng số dự báo.
   Biểu đồ thiếu dữ liệu hiện thẻ "Chưa đủ dữ liệu" kèm nguồn cần bổ sung; không vẽ số minh họa. Không nhắc doanh nghiệp hay mã cổ phiếu.
   Tiêu thụ biểu kiến = sản xuất nội địa + nhập khẩu − xuất khẩu. Sản xuất chỉ gồm urê và NPK (phạm vi Cục Thống kê công bố hằng tháng) nên là proxy, ghi rõ trên thẻ. */
(() => {
'use strict';
const D = window.FERT_DATA; if (!D) return;
const S = D.series || {}, X = D.extra || {}, CP = (D.crop_progress || {}).series || {};
const fin = v => typeof v === 'number' && Number.isFinite(v);
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '–';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '–';
const mL = ym => `T${+ym.slice(5, 7)}/${ym.slice(0, 4)}`;
const ymAdd = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const months = (a, b) => { const o = []; for (let m = a; m <= b; m = ymAdd(m, 1)) o.push(m); return o; };
const C = {prod: '#2938A8', imp: '#C98A00', exp: '#2A9FA3', cons: '#1D2678', gas: '#2938A8', coal: '#4F5D75', pot: '#861C52', npk: '#1E8A8E', grey: '#7F8AA3', cur: '#1D2678', prev: '#C98A00', avg: '#7F8AA3'};
const SRC = {
  hq: '<a href="https://www.customs.gov.vn/index.jsp?pageId=4&cid=1294" target="_blank" rel="noopener">Cục Hải quan · biểu 2X/2N tháng</a>',
  nso: '<a href="https://www.nso.gov.vn/bao-cao-tinh-hinh-kinh-te-xa-hoi-hang-thang/" target="_blank" rel="noopener">Cục Thống kê · số liệu KT-XH tháng</a>',
  wb: '<a href="https://www.worldbank.org/en/research/commodity-markets" target="_blank" rel="noopener">World Bank · Pink Sheet</a>',
  fao: '<a href="https://www.fao.org/faostat/en/#data/QCL" target="_blank" rel="noopener">FAOSTAT · Crops and livestock products</a>',
  faof: '<a href="https://www.fao.org/faostat/en/#data/RFN" target="_blank" rel="noopener">FAOSTAT · Fertilizers by Nutrient</a>',
  wbha: '<a href="https://data.worldbank.org/indicator/AG.CON.FERT.ZS" target="_blank" rel="noopener">World Bank · AG.CON.FERT.ZS</a>',
  noaa: '<a href="https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt" target="_blank" rel="noopener">NOAA CPC · Oceanic Niño Index</a>',
  om: '<a href="https://open-meteo.com/en/docs/historical-weather-api" target="_blank" rel="noopener">Open-Meteo · tái phân tích ERA5</a>',
  giews: '<a href="https://fpma.fao.org/giews/pricetool/" target="_blank" rel="noopener">FAO GIEWS FPMA</a>',
  q4043: 'Quyết định 4043/QĐ-TT-TTBVTV ngày 10/11/2025 của Cục Trồng trọt và Bảo vệ thực vật (quy trình lúa chất lượng cao, phát thải thấp vùng ĐBSCL)',
};

/* ---------- dữ liệu nền ---------- */
const recs = k => (S[k] && S[k].records) || [];
const mapOf = (k, f = 'value') => { const m = {}; recs(k).forEach(r => { if (fin(r[f])) m[r.date] = r[f]; }); return m; };
const obj2 = o => o || {};
const P0 = mapOf('urea_output'), P1 = mapOf('npk_output'), IM = mapOf('imp_fert', 'qty'), EX = mapOf('exp_fert', 'qty');
const PROD = {}, CONS = {};
Object.keys(P0).forEach(m => { if (fin(P1[m])) PROD[m] = P0[m] + P1[m]; });
Object.keys(PROD).forEach(m => { if (fin(IM[m]) && fin(EX[m])) CONS[m] = PROD[m] + IM[m] - EX[m]; });
const lastKey = m => Object.keys(m).sort().at(-1);
const LM = lastKey(CONS);
const PROD19 = Object.fromEntries(Object.entries(PROD).filter(([k]) => k >= '2019-01'));
const MISS = months('2019-01', LM).filter(k => !fin(IM[k]) || !fin(EX[k]));  // tháng mới nhất có đủ sản xuất, nhập khẩu, xuất khẩu
const yoyOf = (m, k) => { const a = m[k], b = m[ymAdd(k, -12)]; return fin(a) && fin(b) && b ? (a / b - 1) * 100 : null; };
const ytdSum = (m, y, M) => { let s = 0; for (let i = 1; i <= M; i++) { const v = m[`${y}-${String(i).padStart(2, '0')}`]; if (!fin(v)) return null; s += v; } return s; };
const ytdYoy = (m, k) => { const y = +k.slice(0, 4), M = +k.slice(5), a = ytdSum(m, y, M), b = ytdSum(m, y - 1, M); return fin(a) && fin(b) && b ? (a / b - 1) * 100 : null; };
const maOf = (m, n) => { const o = {}; Object.keys(m).sort().forEach(k => { let s = 0, ok = true; for (let i = 0; i < n; i++) { const v = m[ymAdd(k, -i)]; if (!fin(v)) { ok = false; break; } s += v; } if (ok) o[k] = s / n; }); return o; };
const yoyMap = m => { const o = {}; Object.keys(m).forEach(k => { const v = yoyOf(m, k); if (fin(v)) o[k] = v; }); return o; };
const q = (arr, p) => { const a = arr.filter(fin).sort((x, y) => x - y); if (!a.length) return null; const i = (a.length - 1) * p, lo = Math.floor(i); return a[lo] + (a[Math.min(lo + 1, a.length - 1)] - a[lo]) * (i - lo); };
const pctRank = (arr, v) => { const a = arr.filter(fin); return a.length ? a.filter(x => x <= v).length / a.length * 100 : null; };
const mean = a => { const b = a.filter(fin); return b.length ? b.reduce((s, v) => s + v, 0) / b.length : null; };
const tail = (m, n, end) => months(ymAdd(end, -(n - 1)), end).map(k => m[k]);

/* ---------- SVG: biểu đồ dùng chung ---------- */
let tipEl;
const tip = () => tipEl || (tipEl = Object.assign(el('div', 'fo-tip'), {hidden: true}), document.body.append(tipEl), tipEl);
function niceTicks(lo, hi, n = 5) {
  if (lo === hi) { hi = lo + 1; }
  const raw = (hi - lo) / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag, st = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
  const a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, t = []; for (let v = a; v <= b + st / 2; v += st) t.push(+v.toFixed(10)); return t;
}
/* spec: {cats, bars:[{n,c,v,st}], lines:[{n,c,v,dash,w}], bands:[{n,c,lo,hi,op}], zones:[{x0,x1,c}], unit, d, zero, h, every, refs:[{y,t}], hlines, ymin, ymax, fmt} */
function plot(host, s) {
  const hidden = host._hid || (host._hid = new Set());
  const W = Math.max(320, host.clientWidth || 760), H = s.h || 280, m = {l: 50, r: 12, t: 8, b: 26};
  const n = s.cats.length, iw = W - m.l - m.r, ih = H - m.t - m.b, d = s.d ?? 0, f = s.fmt || (v => nf(v, d));
  const bars = (s.bars || []).filter(b => !hidden.has(b.n)), lines = (s.lines || []).filter(l => !hidden.has(l.n)), bands = (s.bands || []).filter(b => !hidden.has(b.n));
  let lo = Infinity, hi = -Infinity; const up = v => { if (fin(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } };
  const stacks = {};
  bars.forEach(b => b.v.forEach((v, i) => { if (!fin(v)) return; const k = (b.st || b.n) + (v >= 0 ? '+' : '-') + i; stacks[k] = (stacks[k] || 0) + v; }));
  Object.values(stacks).forEach(up); lines.forEach(l => l.v.forEach(up)); bands.forEach(b => { b.lo.forEach(up); b.hi.forEach(up); });
  if (bars.length || s.zero) up(0);
  (s.refs || []).forEach(r => up(r.y));
  if (s.ymin != null) lo = s.ymin; if (s.ymax != null) hi = s.ymax;
  if (!fin(lo)) { host.querySelector('.fo-svg')?.remove(); return; }
  const tk = niceTicks(lo, hi, 4), y0 = tk[0], y1 = tk.at(-1);
  const Y = v => m.t + ih - (v - y0) / ((y1 - y0) || 1) * ih, st = iw / n, Xc = i => m.l + st * (i + .5);
  let g = '';
  (s.zones || []).forEach(z => { g += `<rect x="${m.l + st * z.x0}" y="${m.t}" width="${st * (z.x1 - z.x0)}" height="${ih}" fill="${z.c}" opacity="${z.op ?? .12}"/>`; });
  tk.forEach(v => { g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" class="fo-grid${v === 0 ? ' z' : ''}"/><text x="${m.l - 6}" y="${Y(v) + 3.5}" text-anchor="end" class="fo-ax">${f(v)}</text>`; });
  const every = s.every || Math.max(1, Math.ceil(n / Math.floor(iw / 54)));
  s.cats.forEach((c, i) => { if (i % every === 0 || s.cats.length <= 14) g += `<text x="${Xc(i)}" y="${H - 8}" text-anchor="middle" class="fo-ax">${esc(c)}</text>`; });
  bands.forEach(b => { let seg = []; const flush = () => { if (seg.length > 1) { const top = seg.map(i => `${Xc(i)},${Y(b.hi[i])}`), bot = seg.slice().reverse().map(i => `${Xc(i)},${Y(b.lo[i])}`); g += `<polygon points="${top.concat(bot).join(' ')}" fill="${b.c}" opacity="${b.op ?? .16}"/>`; } seg = []; }; b.lo.forEach((_, i) => { if (fin(b.lo[i]) && fin(b.hi[i])) seg.push(i); else flush(); }); flush(); });
  const bw = Math.min(26, st * .72), pos = {}, neg = {};
  bars.forEach(b => b.v.forEach((v, i) => { if (!fin(v)) return; const o = v >= 0 ? pos : neg, k = (b.st || b.n) + '|' + i, base = o[k] || 0, a = base, z = base + v; o[k] = z;
    g += `<rect class="fo-bar" x="${Xc(i) - bw / 2}" y="${Math.min(Y(a), Y(z))}" width="${bw}" height="${Math.max(.5, Math.abs(Y(a) - Y(z)))}" fill="${b.c}" rx="1"/>`; }));
  (s.refs || []).forEach(r => { g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(r.y)}" y2="${Y(r.y)}" stroke="${r.c || '#7F8AA3'}" stroke-dasharray="4 4" stroke-width="1"/><text x="${W - m.r - 2}" y="${Y(r.y) - 3}" text-anchor="end" class="fo-ax" fill="${r.c || '#7F8AA3'}">${esc(r.t)}</text>`; });
  lines.forEach(l => { let dd = '', pen = false; l.v.forEach((v, i) => { if (fin(v)) { dd += `${pen ? 'L' : 'M'}${Xc(i).toFixed(1)} ${Y(v).toFixed(1)}`; pen = true; } else pen = false; });
    g += `<path d="${dd}" fill="none" stroke="${l.c}" stroke-width="${l.w || 2}"${l.dash ? ` stroke-dasharray="${l.dash}"` : ''} stroke-linejoin="round" stroke-linecap="round"/>`;
    if (l.dots) l.v.forEach((v, i) => { if (fin(v)) g += `<circle cx="${Xc(i)}" cy="${Y(v)}" r="2.6" fill="${l.c}"/>`; }); });
  g += '<line class="fo-guide" y1="' + m.t + '" y2="' + (m.t + ih) + '" hidden/>';
  let svg = host.querySelector('.fo-svg');
  if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'fo-svg'); host.append(svg); }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', s.aria || 'Biểu đồ');
  svg.innerHTML = g;
  const guide = svg.querySelector('.fo-guide');
  svg.onmousemove = e => {
    const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left - m.l) / st)));
    const rows = [...bars.map(b => [b.n, b.c, b.v[i]]), ...lines.map(l => [l.n, l.c, l.v[i]]), ...bands.map(b => [b.n, b.c, fin(b.lo[i]) ? `${f(b.lo[i])} – ${f(b.hi[i])}` : null])].filter(r2 => fin(r2[2]) || typeof r2[2] === 'string');
    const t = tip(); t.innerHTML = `<b>${esc(s.cats[i])}</b>` + rows.map(([a, c, v]) => `<div><i style="background:${c}"></i>${esc(a)}<span>${typeof v === 'string' ? v : f(v)}${s.unit && !s.noUnitTip ? ' ' + esc(s.unit) : ''}</span></div>`).join(''); t.hidden = false;
    t.style.left = Math.max(8, Math.min(e.clientX + 14, innerWidth - t.offsetWidth - 8)) + 'px'; t.style.top = Math.max(8, e.clientY - t.offsetHeight - 10) + 'px';
    guide.setAttribute('x1', Xc(i)); guide.setAttribute('x2', Xc(i)); guide.removeAttribute('hidden');
  };
  svg.onmouseleave = () => { tip().hidden = true; guide.setAttribute('hidden', ''); };
  // chú giải: bấm để ẩn/hiện chuỗi
  let lg = host.querySelector('.fo-leg');
  if (!lg) { lg = el('div', 'fo-leg'); host.prepend(lg); }
  const all = [...(s.bars || []).map(b => [b.n, b.c, 'b']), ...(s.lines || []).map(l => [l.n, l.c, l.dash ? 'd' : 'l']), ...(s.bands || []).map(b => [b.n, b.c, 'a'])];
  lg.innerHTML = all.map(([nm, c, k]) => `<button type="button" class="fo-lg${hidden.has(nm) ? ' off' : ''}" data-n="${esc(nm)}"><i class="${k}" style="--c:${c}"></i>${esc(nm)}</button>`).join('');
  lg.querySelectorAll('.fo-lg').forEach(b => b.onclick = () => { hidden.has(b.dataset.n) ? hidden.delete(b.dataset.n) : hidden.add(b.dataset.n); plot(host, s); });
}
function tableOf(s) {
  const cols = [...(s.bars || []), ...(s.lines || [])], f = s.fmt || (v => nf(v, s.d ?? 0));
  return `<div class="fo-tbl"><table><thead><tr><th></th>${cols.map(c => `<th>${esc(c.n)}</th>`).join('')}</tr></thead><tbody>${s.cats.map((c, i) => `<tr><th>${esc(c)}</th>${cols.map(cc => `<td>${fin(cc.v[i]) ? f(cc.v[i]) : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/* ---------- thẻ chart ---------- */
function mk(o) {
  const c = el('div', 'card fo-card fs-share-host' + (o.cls ? ' ' + o.cls : '')); c.dataset.blockId = o.id; c.dataset.updateKind = o.kind || 'periodic'; c.dataset.cadence = o.cadence || 'monthly'; c.dataset.refreshStatus = 'loaded';
  if (o.span) c.style.gridColumn = `span ${o.span}`;
  c.innerHTML = `<div class="fo-ch"><div><div class="chart-title">${esc(o.q)}</div><div class="chart-sub">${o.sub || ''}</div></div><div class="fo-tools"></div></div><div class="fo-seg-row"></div>`
    + `<div class="fo-body"></div><div class="fo-ins" hidden></div>${o.note ? `<div class="fo-note"><span class="note-icon" aria-hidden="true">ⓘ</span>${o.note}</div>` : ''}<div class="pw-src">Nguồn: ${o.src || ''}</div>`;
  const body = c.querySelector('.fo-body'), api = {el: c, body, spec: null, sub: t => { c.querySelector('.chart-sub').innerHTML = t; }, ins: t => { const i = c.querySelector('.fo-ins'); i.hidden = !t; i.innerHTML = (t || '').replace(/–%/g, '–'); }};
  api.seg = (opts, def, cb, label) => { const row = c.querySelector('.fo-seg-row'), g = el('div', 'fo-seg'); g.setAttribute('role', 'group'); if (label) g.dataset.l = label;
    g.innerHTML = opts.map(([v, t]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${v === def}">${esc(t)}</button>`).join(''); row.append(g);
    g.onclick = e => { const b = e.target.closest('button'); if (!b) return; g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); cb(b.dataset.v); };
    return g; };
  api.chart = s => { api.spec = s; if (body.dataset.view === 'table') { body.innerHTML = tableOf(s); return; } if (!body.querySelector('.fo-svg')) body.innerHTML = ''; plot(body, s); };
  const tb = el('button', 'fo-tb', 'Bảng'); tb.type = 'button'; tb.setAttribute('aria-pressed', 'false');
  tb.onclick = () => { const on = body.dataset.view !== 'table'; body.dataset.view = on ? 'table' : ''; tb.setAttribute('aria-pressed', String(on)); if (on) body.innerHTML = tableOf(api.spec); else { body.innerHTML = ''; plot(body, api.spec); } };
  if (!o.noTable) c.querySelector('.fo-tools').append(tb);
  if (window.ResizeObserver) { let w = 0; new ResizeObserver(() => { const nw = body.clientWidth; if (nw && Math.abs(nw - w) > 8) { w = nw; if (api.spec && body.dataset.view !== 'table' && body.querySelector('.fo-svg')) plot(body, api.spec); } }).observe(body); }
  return api;
}
const gap = (id, q, why, need, span = 12) => { const c = mk({id, q, span, kind: 'static', cadence: 'rare', src: need.map(n => n[1] ? `<a href="${n[1]}" target="_blank" rel="noopener">${esc(n[0])}</a>` : esc(n[0])).join('; '), noTable: true});
  c.el.classList.add('fo-gap'); c.body.innerHTML = `<div class="data-gap fo-gapbox"><b>Chưa đủ dữ liệu để vẽ biểu đồ này</b><p>${why}</p><p class="fo-need">Nguồn cần bổ sung: ${need.map(n => esc(n[0])).join(' · ')}</p></div>`; c.sub('Chưa có kỳ dữ liệu'); return c; };
const panel = (num, title, sub) => el('section', 'pp-panel fo-sec', `<header class="pp-ph"><span class="pp-num">${num}</span><div><h3>${esc(title)}</h3>${sub ? `<p>${sub}</p>` : ''}</div></header>`);
const grid = (...cards) => { const g = el('div', 'fo-grid12'); cards.forEach(c => g.append(c.el || c)); return g; };
const note = t => `${t}`;

/* ============ 01 BỨC TRANH NHANH ============ */
function kpi(label, val, unit, period, yoy, ytd, spark, color, src, tag) {
  const k = el('div', 'kpi fo-kpi', `<div class="label l">${esc(label)}${tag ? `<em class="fo-tag">${tag}</em>` : ''}</div><div class="value v">${val}<small> ${esc(unit)}</small></div><div class="fo-kp">${esc(period)}</div>`
    + `<div class="fo-kd"><span>YoY <b>${yoy == null ? '–' : sg(yoy) + '%'}</b></span>${ytd !== undefined ? `<span>YTD <b>${ytd == null ? '–' : sg(ytd) + '%'}</b></span>` : ''}</div><div class="fb-spark"></div>`);
  k.title = 'Nguồn: ' + src.replace(/<[^>]+>/g, '');
  if (spark && window.ChartTypes) requestAnimationFrame(() => ChartTypes.spark(k.querySelector('.fb-spark'), spark, color));
  return k;
}
const lastRow = k => { const r = recs(k); return r.at(-1); };
function snapshotArea() {  // diện tích gieo cấy lúa của vụ có mốc công bố gần nhất
  let best = null;
  Object.entries(CP).forEach(([k, v]) => { if (!k.startsWith('sow_') || !k.endsWith('|all')) return; const r = v.at(-1); const t = r.y * 10000 + r.m * 100 + r.d; if (!best || t > best.t) best = {t, k, r}; });
  return best;
}
const SEASON = {dongxuan: 'lúa Đông Xuân', hethu: 'lúa Hè Thu', mua: 'lúa Mùa', thudong: 'lúa Thu Đông', xuan: 'lúa Xuân'};
function section1() {
  const p = panel('01', 'Bức tranh nhanh toàn ngành', 'Quy mô, cung cầu, giá và mùa vụ ở kỳ mới nhất của từng chỉ tiêu.');
  const L = LM, ys = +L.slice(0, 4), fi = X.wb_cmo?.series?.fert_index || {}, FL = lastKey(fi);
  const row = el('div', 'fo-kpis');
  const mk6 = (lab, m, tag, color, src) => { const unit = 'nghìn tấn'; return kpi(lab, nf(m[L], 1), unit, `${mL(L)} · tháng`, yoyOf(m, L), ytdYoy(m, L), tail(m, 12, L), color, src, tag); };
  row.append(
    mk6('Sản xuất nội địa', PROD, 'urê + NPK', C.prod, 'Cục Thống kê (sản lượng urê, NPK)'),
    mk6('Tiêu thụ biểu kiến', CONS, 'proxy', C.cons, 'Tự tính: sản xuất + nhập khẩu − xuất khẩu'),
    mk6('Nhập khẩu', IM, 'lượng', C.imp, 'Cục Hải quan'),
    mk6('Xuất khẩu', EX, 'lượng', C.exp, 'Cục Hải quan'),
    kpi('Chỉ số giá phân bón quốc tế', nf(fi[FL], 1), '2010 = 100', `${mL(FL)} · tháng`, yoyOf(fi, FL), (() => { const y = +FL.slice(0, 4), M = +FL.slice(5), a = mean(months(`${y}-01`, FL).map(k => fi[k])), b = mean(months(`${y - 1}-01`, `${y - 1}-${String(M).padStart(2, '0')}`).map(k => fi[k])); return fin(a) && fin(b) ? (a / b - 1) * 100 : null; })(), tail(fi, 12, FL), C.pot, 'World Bank Pink Sheet', 'YTD: bình quân'));
  const sa = snapshotArea();
  if (sa) { const r = sa.r, seq = CP[sa.k].filter(x => x.y === r.y).map(x => x.cur), ssn = SEASON[sa.k.split('_')[1].split('|')[0]];
    row.append(kpi(`Diện tích gieo cấy ${ssn}`, nf(r.cur, 1), 'nghìn ha', `đến ${r.d}/${r.m}/${r.y} · lũy kế vụ`, r.prev ? (r.cur / r.prev - 1) * 100 : null, undefined, seq.length > 1 ? seq : null, C.npk, 'Cục Thống kê · biểu Sản xuất nông nghiệp đến ngày…', 'so cùng kỳ')); }
  p.append(row);
  // Industry Pulse
  const yy = ytdSum(PROD, ys, +L.slice(5)), M = +L.slice(5), mm = String(M).padStart(2, '0');
  const hist = ys0 => ytdSum(PROD, ys0, M), avg5 = mean([1, 2, 3, 4, 5].map(i => hist(ys - i)));
  const impY = ytdSum(IM, ys, M), impPrev = ytdSum(IM, ys - 1, M), expY = ytdSum(EX, ys, M), expPrev = ytdSum(EX, ys - 1, M);
  const seasIdx = (() => { const v = CONS[L], a = mean([1, 2, 3, 4, 5].map(i => CONS[`${ys - i}-${mm}`])); return fin(v) && a ? (v / a - 1) * 100 : null; })();
  const idxArr = Object.keys(fi).filter(k => k >= ymAdd(FL, -119) && k <= FL).map(k => fi[k]);
  const pr = pctRank(idxArr, fi[FL]);
  const pulse = [
    ['Nguồn cung nội địa', `Sản xuất urê + NPK ${M} tháng ${ys}: <b>${nf(yy)}</b> nghìn tấn (${sg((yy / hist(ys - 1) - 1) * 100)}% so cùng kỳ; bình quân cùng kỳ 5 năm trước ${nf(avg5)} nghìn tấn). Nhập khẩu ${M} tháng ${nf(impY)} nghìn tấn (${sg((impY / impPrev - 1) * 100)}%), xuất khẩu ${nf(expY)} nghìn tấn (${sg((expY / expPrev - 1) * 100)}%).`],
    ['Nhu cầu và mùa vụ', `Tiêu thụ biểu kiến ${mL(L)}: <b>${nf(CONS[L])}</b> nghìn tấn, ${sg(seasIdx)}% so với bình quân cùng tháng 5 năm trước (proxy, chưa điều chỉnh tồn kho).` + (sa ? ` Gieo cấy ${SEASON[sa.k.split('_')[1].split('|')[0]]} đến ${sa.r.d}/${sa.r.m}: ${nf(sa.r.cur, 1)} nghìn ha, ${sg((sa.r.cur / sa.r.prev - 1) * 100)}% so cùng kỳ.` : '')],
    ['Xu hướng mặt bằng giá', `Chỉ số giá phân bón World Bank ${mL(FL)}: <b>${nf(fi[FL], 1)}</b> (2010 = 100), ${sg(yoyOf(fi, FL))}% so cùng kỳ, ở phân vị ${nf(pr, 0)} của 10 năm gần nhất (${nf(Math.min(...idxArr), 1)} – ${nf(Math.max(...idxArr), 1)}).`]];
  p.append(el('div', 'fo-pulse', pulse.map(([t, h]) => `<div class="fo-pu"><b>${t}</b><p>${h.replace(/–%/g, '–')}</p></div>`).join('')));
  return p;
}

/* ============ 02 CÂN ĐỐI CUNG CẦU ============ */
const agg = (m, mode, M0) => {  // trả về {cats, v}
  const ks = Object.keys(m).sort();
  if (mode === 'm') return {cats: ks.map(mL), keys: ks, v: ks.map(k => m[k])};
  const out = {}, cnt = {};
  ks.forEach(k => { const key = mode === 'q' ? `${k.slice(0, 4)}-Q${Math.ceil(+k.slice(5) / 3)}` : k.slice(0, 4); out[key] = (out[key] || 0) + m[k]; cnt[key] = (cnt[key] || 0) + 1; });
  const need = mode === 'q' ? 3 : 12, kk = Object.keys(out).filter(k => cnt[k] === need);
  return {cats: kk.map(k => mode === 'q' ? `Q${k.slice(6)}/${k.slice(0, 4)}` : k), keys: kk, v: kk.map(k => out[k])};
};
function chart21() {
  const c = mk({id: 'pb-all-21', q: 'Nguồn cung phân bón nội địa đang tăng hay giảm so với nhu cầu biểu kiến?', src: `${SRC.nso} (sản lượng urê, NPK); ${SRC.hq} (nhập, xuất khẩu); tự tính`, span: 12,
    note: 'Tiêu thụ biểu kiến = sản xuất nội địa + nhập khẩu − xuất khẩu, chưa điều chỉnh tồn kho, không đồng nhất với lượng nông dân thực dùng. Sản xuất chỉ gồm urê và NPK (Cục Thống kê chưa công bố DAP, supe lân, lân nung chảy theo tháng); nhập khẩu gồm cả nguyên liệu dùng sản xuất NPK. Vì vậy đây là proxy, không phải cân đối đầy đủ. Dữ liệu hải quan nạp được từ 01/2019.' + (MISS.length ? ` Biểu hải quan đã nạp thiếu số nhập khẩu ${MISS.map(mL).join(', ')}, nên các kỳ lũy kế (YTD) chứa tháng này không tính được.` : '')});
  let mode = 'm';
  const draw = () => {
    let cats, P, I, E, Cn, unit = 'nghìn tấn';
    if (mode === 'y0') {  // lũy kế đến cùng tháng
      const M = +LM.slice(5), Y = +LM.slice(0, 4), ys = []; for (let y = 2019; y <= Y; y++) ys.push(y);
      const f = m => ys.map(y => ytdSum(m, y, M));
      cats = ys.map(y => `${M}T/${y}`); P = f(PROD); I = f(IM); E = f(EX); Cn = f(CONS);
    } else { const a = agg(PROD19, mode), g = k => a.keys.map(x => (mode === 'm' ? k[x] : null));
      if (mode === 'm') { cats = a.cats; P = a.keys.map(k => PROD[k]); I = a.keys.map(k => IM[k] ?? null); E = a.keys.map(k => EX[k] ?? null); Cn = a.keys.map(k => CONS[k] ?? null); }
      else { const ap = agg(PROD19, mode), ai = agg(IM, mode), ae = agg(EX, mode), ac = agg(CONS, mode), sel = ap.keys.filter(k => ai.keys.includes(k) && ae.keys.includes(k));
        cats = sel.map(k => ap.cats[ap.keys.indexOf(k)]); P = sel.map(k => ap.v[ap.keys.indexOf(k)]); I = sel.map(k => ai.v[ai.keys.indexOf(k)]); E = sel.map(k => ae.v[ae.keys.indexOf(k)]); Cn = sel.map(k => ac.v[ac.keys.indexOf(k)]); } }
    const s = {cats, h: 330, unit, d: 0, aria: 'Cân đối cung cầu phân bón Việt Nam',
      bars: [{n: 'Sản xuất nội địa (urê + NPK)', c: C.prod, v: P, st: 'p'}, {n: 'Nhập khẩu', c: C.imp, v: I, st: 'p'}, {n: 'Xuất khẩu (âm)', c: C.exp, v: E.map(v => fin(v) ? -v : null), st: 'n'}],
      lines: [{n: 'Tiêu thụ biểu kiến', c: C.cons, v: Cn, w: 2.2, dots: mode !== 'm'}]};
    c.chart(s);
    const i = cats.length - 1; let t = '';
    if (mode === 'm') { const k = LM, v = CONS[k], a5 = mean([1, 2, 3, 4, 5].map(j => CONS[ymAdd(k, -12 * j)])); t = `${mL(k)}: tiêu thụ biểu kiến <b>${nf(v)}</b> nghìn tấn (${sg(yoyOf(CONS, k))}% so cùng kỳ), ${sg((v / a5 - 1) * 100)}% so bình quân cùng tháng 5 năm trước; nhập khẩu ròng (nhập − xuất) ${nf(IM[k] - EX[k])} nghìn tấn.`; }
    else if (mode === 'y0') { const M = +LM.slice(5); t = `${M} tháng ${LM.slice(0, 4)}: tiêu thụ biểu kiến <b>${nf(Cn[i])}</b> nghìn tấn, ${sg((Cn[i] / Cn[i - 1] - 1) * 100)}% so cùng kỳ; sản xuất ${sg((P[i] / P[i - 1] - 1) * 100)}%, nhập khẩu ${sg((I[i] / I[i - 1] - 1) * 100)}%, xuất khẩu ${sg((E[i] / E[i - 1] - 1) * 100)}%.`; }
    else t = `${cats[i]}: tiêu thụ biểu kiến <b>${nf(Cn[i])}</b> nghìn tấn (${sg((Cn[i] / Cn[i - 1] - 1) * 100)}% so kỳ liền trước cùng loại); nhập khẩu chiếm ${nf(I[i] / (P[i] + I[i]) * 100, 0)}% tổng nguồn cung (sản xuất + nhập khẩu).`;
    c.ins(t); c.sub(`nghìn tấn · kỳ mới nhất ${mL(LM)} · ${mode === 'm' ? 'theo tháng' : mode === 'q' ? 'theo quý (quý đủ 3 tháng)' : mode === 'y' ? 'theo năm (năm đủ 12 tháng)' : 'lũy kế từ đầu năm đến cùng tháng'}`);
  };
  c.seg([['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm'], ['y0', 'Lũy kế YTD']], 'm', v => { mode = v; draw(); });
  draw(); return c;
}
function chart22() {
  const c = mk({id: 'pb-all-22', q: 'Động lượng nguồn cung và tiêu thụ biểu kiến đang tăng tốc hay chậm lại?', src: `${SRC.nso}; ${SRC.hq}; tự tính`, span: 12,
    note: 'Bình quân trượt tính trên mức tháng rồi mới so cùng kỳ năm trước, để giảm nhiễu mùa vụ.'});
  let ma = 1;
  const draw = () => {
    const f = m => yoyMap(ma > 1 ? maOf(m, ma) : m), ks = months('2020-01', LM), set = [['Sản xuất (urê + NPK)', PROD, C.prod], ['Nhập khẩu', IM, C.imp], ['Xuất khẩu', EX, C.exp], ['Tiêu thụ biểu kiến', CONS, C.cons]];
    const vs = set.map(([n, m, col]) => { const y = f(m); return {n, c: col, v: ks.map(k => y[k] ?? null), w: n.startsWith('Tiêu') ? 2.4 : 1.6, dash: n.startsWith('Tiêu') ? '' : ''}; });
    c.chart({cats: ks.map(mL), lines: vs, unit: '%', d: 0, zero: true, h: 280, aria: 'Tăng trưởng YoY cung cầu', every: 6, fmt: v => nf(v, 0) + '%', noUnitTip: true,
      refs: []});
    const k = LM; c.ins(`${mL(k)} (${ma === 1 ? 'số tháng' : 'bình quân trượt ' + ma + ' tháng'}): sản xuất ${sg(vs[0].v.at(-1))}%, nhập khẩu ${sg(vs[1].v.at(-1))}%, xuất khẩu ${sg(vs[2].v.at(-1))}%, tiêu thụ biểu kiến ${sg(vs[3].v.at(-1))}% so cùng kỳ.`);
    c.sub(`% so cùng kỳ năm trước · kỳ mới nhất ${mL(LM)}`);
  };
  c.seg([[1, 'Số tháng'], [3, 'Bình quân trượt 3 tháng'], [12, 'Bình quân trượt 12 tháng']], '1', v => { ma = +v; draw(); }); draw(); return c;
}
function section2() {
  const p = panel('02', 'Cân đối cung cầu và cấu trúc thị trường', 'Thị trường đang mở rộng hay thu hẹp, tăng trưởng đến từ đâu, phụ thuộc nguồn cung bên ngoài tới mức nào.');
  p.append(grid(chart21(), chart22(),
    gap('pb-all-23a', 'Nhu cầu phân bón phân bổ theo chủng loại thế nào?', 'Chưa có chuỗi tiêu thụ theo chủng loại (urê, DAP, NPK, kali…) đồng nhất về phạm vi và kỳ; không suy diễn tỷ trọng còn thiếu.', [['Hiệp hội Phân bón Việt Nam / Cục Bảo vệ thực vật', null], ['Hải quan theo mã HS 3102–3105', null]], 6),
    gap('pb-all-23b', 'Nguồn cung nội địa và nhập khẩu khác nhau thế nào theo chủng loại?', 'Sản xuất công bố hằng tháng chỉ có urê và NPK; nhập khẩu theo chủng loại cần bóc từ biểu hải quan theo mã HS. Chưa đủ để ghép cùng cơ sở.', [['Cục Hải quan · nhập khẩu theo mã HS', 'https://www.customs.gov.vn/'], ['Cục Thống kê · sản xuất DAP, lân', null]], 6)));
  return p;
}

/* ============ 03 MÙA VỤ ============ */
const MN = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
const cumDays = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365];
// Khung gieo cấy/thu hoạch suy ra từ các mốc công bố của Cục Thống kê: tháng có tiến độ tăng ≥ 8% tổng vụ (trung bình các năm).
function activity(key) {
  const v = CP[key]; if (!v) return null;
  const byY = {}; v.forEach(r => (byY[r.y] ||= []).push(r));
  const share = {}, n = {}; let pre = null;
  Object.values(byY).forEach(a => { a.sort((x, y) => x.m - y.m || x.d - y.d); const tot = Math.max(...a.map(r => r.cur)); if (!(tot > 0) || a.length < 2) return;
    let prev = 0; a.forEach((r, i) => { const inc = Math.max(0, r.cur - prev) / tot; if (i === 0) { if (inc > .12) pre = Math.min(pre ?? 99, r.m); } else { share[r.m] = (share[r.m] || 0) + inc; n[r.m] = (n[r.m] || 0) + 1; } prev = r.cur; }); });
  const ms = Object.keys(share).map(Number).filter(m => share[m] / n[m] >= .08).sort((a, b) => a - b);
  return ms.length ? {months: ms, pre} : null;
}
const GROW = {};
function gantt() {
  const c = mk({id: 'pb-all-31', q: 'Nhu cầu phân bón phát sinh vào những tháng nào trong năm?', cls: 'fo-wide', span: 12, src: `Gieo cấy, thu hoạch: ${SRC.nso} (biểu Sản xuất nông nghiệp đến ngày…); bón phân lúa ĐBSCL: ${SRC.q4043}; cà phê Tây Nguyên: kết quả mô hình ICM của Viện KHKT Nông Lâm nghiệp Tây Nguyên (<a href="https://b.vjst.vn/index.php/ban_b/article/download/202/194/773" target="_blank" rel="noopener">VJST</a>)`, noTable: true, kind: 'static', cadence: 'rare',
    note: 'Khung gieo cấy và thu hoạch được suy ra từ các mốc công bố tiến độ của Cục Thống kê (tháng có tiến độ tăng từ 8% tổng vụ trở lên); tháng không có mốc công bố thì không hiển thị. “Miền Bắc” và “miền Nam” theo cách chia của Cục Thống kê, không đồng nhất với từng vùng kinh tế. Chỉ vẽ lịch bón phân khi có tài liệu kỹ thuật đã đối chiếu; không gán cường độ nhu cầu. Hàng chưa có tài liệu đối chiếu được ghi rõ.'});
  const A = {dx_s: activity('sow_dongxuan|mekong') || activity('sow_dongxuan|south') || activity('sow_dongxuan|all'), dx_h: activity('harv_dongxuan|mekong'), ht_s: activity('sow_hethu|mekong'), ht_h: activity('harv_hethu|mekong'), td_s: activity('sow_thudong|all'),
    n_x: activity('sow_dongxuan|north'), n_xh: activity('harv_dongxuan|north'), n_m: activity('sow_mua|north'), n_mh: activity('harv_mua|north')};
  const R = [  // vùng, cây, vụ, các lớp [loại, tháng[], nhãn, tooltip, pre?]
    ['ĐBSCL', 'Lúa', 'Đông Xuân', 'dx', A.dx_s, A.dx_h], ['ĐBSCL', 'Lúa', 'Hè Thu', 'ht', A.ht_s, A.ht_h], ['ĐBSCL', 'Lúa', 'Thu Đông', 'td', A.td_s, null],
    ['Miền Bắc (NSO)', 'Lúa', 'Đông Xuân / Xuân', 'nx', A.n_x, A.n_xh], ['Miền Bắc (NSO)', 'Lúa', 'Mùa', 'nm', A.n_m, A.n_mh],
    ['Tây Nguyên', 'Cà phê', 'Quanh năm', 'cf', null, null], ['Tây Nguyên', 'Hồ tiêu', '—', 'hx', null, null], ['Bắc Trung Bộ, Duyên hải miền Trung', 'Lúa và cây khác', '—', 'bt', null, null], ['Đông Nam Bộ', 'Cao su, điều, cây ăn quả', '—', 'dn', null, null]];
  const fertEv = a => { if (!a) return []; const S0 = cumDays[a.months[0] - 1] - (a.pre ? 0 : 0), E0 = cumDays[a.months.at(-1)]; return [['Bón lót (trước sạ)', S0 - 7, S0, 'lot'], ['Bón thúc 1 (7–10 ngày sau sạ)', S0 + 7, E0 + 10, 'thuc'], ['Bón thúc 2 (18–22 ngày sau sạ)', S0 + 18, E0 + 22, 'thuc'], ['Bón thúc 3 (38–42 ngày sau sạ)', S0 + 38, E0 + 42, 'thuc']]; };
  const rows = R.map(([reg, crop, ss, id, sow, harv]) => {
    const bars = [];
    if (sow) { const m0 = sow.months[0], m1 = sow.months.at(-1); bars.push(['sow', cumDays[m0 - 1] - (sow.pre ? 0 : 0), cumDays[m1], 'Xuống giống / gieo cấy', `Tháng ${sow.months.join(', ')} có tiến độ gieo cấy tăng ≥ 8% tổng vụ (NSO)${sow.pre ? `; vụ có thể bắt đầu trước mốc công bố đầu tiên (tháng ${sow.pre})` : ''}.`]); }
    if (harv) { const m0 = harv.months[0], m1 = harv.months.at(-1); bars.push(['harv', cumDays[m0 - 1], cumDays[m1], 'Thu hoạch', `Tháng ${harv.months.join(', ')} có tiến độ thu hoạch tăng ≥ 8% tổng vụ (NSO).`]); }
    if (['dx', 'ht', 'td'].includes(id) && sow) fertEv(sow).forEach(([t, a, b, k]) => bars.push([k, a, b, t, 'Theo ' + SRC.q4043 + ': bón lót lân, vôi, hữu cơ trước sạ; thúc 1 (7–10 ngày): 40% N; thúc 2 (18–22 ngày): 40% N + 40% K₂O; thúc 3 (38–42 ngày): 20% N + 60% K₂O. Khung tháng tính từ khung gieo cấy ở trên.']));
    if (id === 'cf') [[2, 'Đợt bón mùa khô (tháng 2)'], [5, 'Đợt bón 1 mùa mưa (tháng 5)'], [7, 'Đợt bón 2 mùa mưa (tháng 7)'], [9, 'Đợt bón 3 mùa mưa (tháng 9)']].forEach(([m, t]) => bars.push(['thuc', cumDays[m - 1], cumDays[m], t, 'Khuyến cáo ICM của Viện KHKT Nông Lâm nghiệp Tây Nguyên: 4 lần bón (tháng 2, 5, 7, 9), điều chỉnh theo địa phương. Nguồn là kết quả nghiên cứu, không phải quy trình ban hành chính thức.']));
    return {reg, crop, ss, id, bars, noDoc: !bars.length};
  });
  const LAY = [['sow', 'Xuống giống'], ['lot', 'Bón lót'], ['thuc', 'Bón thúc'], ['harv', 'Thu hoạch']];
  const state = {reg: 'all', crop: 'all', on: new Set(LAY.map(x => x[0]))};
  const regs = [...new Set(R.map(r => r[0]))], crops = [...new Set(R.map(r => r[1]))];
  const body = c.body; body.classList.add('fo-gantt');
  const today = new Date(), doy = (today - new Date(today.getFullYear(), 0, 0)) / 864e5;
  const draw = () => {
    const rs = rows.filter(r => (state.reg === 'all' || r.reg === state.reg) && (state.crop === 'all' || r.crop === state.crop));
    let h = `<div class="fo-gf"><label>Vùng <select data-f="reg"><option value="all">Tất cả</option>${regs.map(r => `<option${state.reg === r ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></label><label>Cây trồng <select data-f="crop"><option value="all">Tất cả</option>${crops.map(r => `<option${state.crop === r ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></label>`
      + `<span class="fo-chips">${LAY.map(([k, t]) => `<button type="button" class="fo-chip g-${k}" aria-pressed="${state.on.has(k)}" data-k="${k}"><i></i>${t}</button>`).join('')}</span></div>`;
    h += `<div class="fo-gt"><div class="fo-gh"><span class="fo-gl"></span><div class="fo-gm">${MN.map(m => `<span>${m}</span>`).join('')}</div></div>`;
    h += rs.map(r => `<div class="fo-gr${r.noDoc ? ' nodoc' : ''}"><div class="fo-gl"><b>${esc(r.reg)}</b><span>${esc(r.crop)}${r.ss !== '—' ? ' · ' + esc(r.ss) : ''}</span></div><div class="fo-gc">`
      + r.bars.filter(b => state.on.has(b[0])).flatMap(([k, a, b2, t, tt]) => (b2 > 365 ? [[a, 365], [0, b2 - 365]] : a < 0 ? [[0, b2], [365 + a, 365]] : [[a, b2]]).map(([x0, x1]) => { const l = x0 / 365 * 100, w = (x1 - x0) / 365 * 100; return `<i class="fo-gb g-${k}" style="left:${l}%;width:${w}%" data-t="${esc(t)}" data-d="${esc(tt)}" tabindex="0"></i>`; })).join('')
      + (r.noDoc ? '<em>Chưa có dữ liệu tiến độ hoặc tài liệu kỹ thuật đã đối chiếu</em>' : '') + '</div></div>').join('');
    h += `<div class="fo-now" style="left:calc(var(--gl) + (100% - var(--gl)) * ${(doy / 365).toFixed(4)})" title="Hôm nay"><span>${today.getDate()}/${today.getMonth() + 1}</span></div></div>`;
    body.innerHTML = h;
    body.querySelectorAll('select').forEach(s => s.onchange = () => { state[s.dataset.f] = s.value; draw(); });
    body.querySelectorAll('.fo-chip').forEach(b => b.onclick = () => { const k = b.dataset.k; state.on.has(k) ? state.on.delete(k) : state.on.add(k); draw(); });
    body.querySelectorAll('.fo-gb').forEach(b => { const show = e => { const t = tip(); t.innerHTML = `<b>${esc(b.dataset.t)}</b><div class="fo-td">${esc(b.dataset.d)}</div>`; t.hidden = false; const r = (e.clientX != null && e.type === 'mousemove') ? {x: e.clientX, y: e.clientY} : (() => { const q2 = b.getBoundingClientRect(); return {x: q2.left + q2.width / 2, y: q2.top}; })(); t.style.left = Math.max(8, Math.min(r.x + 12, innerWidth - t.offsetWidth - 8)) + 'px'; t.style.top = Math.max(8, r.y - t.offsetHeight - 10) + 'px'; };
      b.addEventListener('mousemove', show); b.addEventListener('focus', show); b.addEventListener('mouseleave', () => { tip().hidden = true; }); b.addEventListener('blur', () => { tip().hidden = true; }); });
  };
  c.sub(`12 tháng · vạch dọc là ngày hôm nay · khung gieo cấy, thu hoạch suy ra từ mốc công bố ${Object.values(CP).length ? 'đến ' + (() => { const r = Object.values(CP).flat().sort((a, b) => a.y * 1e4 + a.m * 100 + a.d - b.y * 1e4 - b.m * 100 - b.d).at(-1); return r.d + '/' + r.m + '/' + r.y; })() : ''}`);
  draw(); c.ins('Lúa Đông Xuân và Hè Thu ở ĐBSCL dùng quy trình 4043 (bón lót trước sạ, thúc 3 lần trong 42 ngày sau sạ): nhu cầu phân bón của vụ tập trung trong các tháng gieo cấy và 1–2 tháng sau đó. Các hàng khác chưa đối chiếu được tài liệu kỹ thuật.');
  return c;
}
function progress() {
  const c = mk({id: 'pb-all-32', q: 'Tiến độ gieo cấy vụ lúa hiện tại nhanh hay chậm hơn cùng kỳ?', span: 12, src: `${SRC.nso} · biểu Sản xuất nông nghiệp đến ngày… (lũy kế từ đầu vụ)`, kind: 'periodic', cadence: 'monthly',
    note: 'Cục Thống kê công bố theo mốc hằng tháng (ngày 15 hoặc 20), không phải số tuần; các đường nối giữa mốc không phải số quan sát. Dải min–max và bình quân tính trên 5 năm trước tại cùng tháng mốc (cần tối thiểu 3 năm). Chưa có số kế hoạch vụ nên không tính tỷ lệ hoàn thành.'});
  const seas = [['sow_dongxuan', 'Gieo cấy Đông Xuân'], ['sow_hethu', 'Gieo cấy Hè Thu'], ['sow_mua', 'Gieo cấy Mùa'], ['sow_thudong', 'Gieo cấy Thu Đông'], ['harv_dongxuan', 'Thu hoạch Đông Xuân'], ['harv_hethu', 'Thu hoạch Hè Thu'], ['harv_mua', 'Thu hoạch Mùa']];
  const regs = [['all', 'Theo số công bố chung'], ['north', 'Miền Bắc'], ['south', 'Miền Nam'], ['mekong', 'ĐBSCL']];
  const st = {s: (snapshotArea() || {k: 'sow_mua|all'}).k.split('|')[0], r: 'all'};
  const kp = el('div', 'fo-kpis fo-kpis4'); c.el.querySelector('.fo-seg-row').before(kp);
  const draw = () => {
    const v = CP[`${st.s}|${st.r}`]; const box = c.body;
    if (!v || v.length < 3) { c.spec = null; box.innerHTML = '<div class="data-gap fo-gapbox"><b>Chưa có số liệu cho lựa chọn này</b><p>Cục Thống kê không công bố tiến độ cho vùng, vụ đã chọn trong các biểu đã nạp.</p></div>'; kp.innerHTML = ''; c.ins(''); return; }
    if (box.dataset.view === 'table') box.dataset.view = '';
    const yr = Math.max(...v.map(r => r.y)), cur = v.filter(r => r.y === yr).sort((a, b) => a.m - b.m || a.d - b.d);
    const mset = [...new Set(cur.map(r => r.m))], cats = mset.map(m => `${cur.find(r => r.m === m).d}/${m}`);
    const get = (y, m) => v.find(r => r.y === y && r.m === m)?.cur ?? null;
    const prev = mset.map(m => cur.find(r => r.m === m).prev), now = mset.map(m => cur.find(r => r.m === m).cur);
    const hist = mset.map(m => [1, 2, 3, 4, 5].map(i => get(yr - i, m)).filter(fin));
    const ok = hist.map(a => a.length >= 3), avg = hist.map((a, i) => ok[i] ? mean(a) : null), mn = hist.map((a, i) => ok[i] ? Math.min(...a) : null), mx = hist.map((a, i) => ok[i] ? Math.max(...a) : null);
    c.chart({cats, h: 300, d: 0, unit: 'nghìn ha', aria: 'Tiến độ gieo cấy lũy kế', zero: true,
      bands: [{n: 'Khoảng min–max 5 năm trước', c: '#7F8AA3', lo: mn, hi: mx, op: .18}],
      lines: [{n: `Bình quân 5 năm trước`, c: C.avg, v: avg, w: 1.6, dash: '5 4', dots: true}, {n: `Cùng kỳ năm ${yr - 1}`, c: C.prev, v: prev, w: 2, dots: true}, {n: `Vụ hiện tại (${yr})`, c: C.cur, v: now, w: 2.6, dots: true}]});
    const lr = cur.at(-1), i = cur.length - 1, a = avg.at(-1);
    kp.innerHTML = [['Diện tích đã gieo/thu hoạch', nf(lr.cur, 1) + ' nghìn ha'], ['So cùng kỳ năm trước', `${sg(lr.cur - lr.prev, 1)} nghìn ha (${sg((lr.cur / lr.prev - 1) * 100)}%)`], ['Tỷ lệ hoàn thành kế hoạch vụ', 'chưa có số kế hoạch'], ['Mốc công bố mới nhất', `${lr.d}/${lr.m}/${lr.y}`]].map(([t, x]) => `<div class="fo-k4"><span>${t}</span><b>${x}</b></div>`).join('');
    c.ins(`Đến ${lr.d}/${lr.m}/${lr.y}: ${nf(lr.cur, 1)} nghìn ha, ${sg((lr.cur / lr.prev - 1) * 100)}% so cùng kỳ năm trước` + (fin(a) ? `, ${sg((lr.cur / a - 1) * 100)}% so bình quân 5 năm trước (${nf(a, 1)} nghìn ha; dải ${nf(mn.at(-1), 1)} – ${nf(mx.at(-1), 1)}).` : '; chưa đủ 3 năm lịch sử cùng mốc để so với bình quân.'));
    c.sub(`nghìn ha, lũy kế từ đầu vụ · mốc mới nhất ${lr.d}/${lr.m}/${lr.y}`);
  };
  c.seg(seas.map(x => x), st.s, v => { st.s = v; draw(); }, 'Vụ');
  c.seg(regs, 'all', v => { st.r = v; draw(); }, 'Vùng');
  draw(); return c;
}
function heat() {
  const c = mk({id: 'pb-all-33', q: 'Nhu cầu phân bón biểu kiến mạnh nhất vào những tháng nào, năm nào?', span: 12, src: `${SRC.nso}; ${SRC.hq}; tự tính`, noTable: false,
    note: 'Dùng tiêu thụ biểu kiến (sản xuất urê + NPK + nhập khẩu − xuất khẩu), không dùng sản lượng sản xuất làm đại diện cho nhu cầu. Chỉ số mùa vụ chỉ tính cho năm đủ 12 tháng. Dữ liệu từ 01/2019.'});
  let mode = 'abs';
  const draw = () => {
    const Y = [...new Set(Object.keys(CONS).map(k => +k.slice(0, 4)))].sort(), body = c.body;
    const full = y => months(`${y}-01`, `${y}-12`).every(k => fin(CONS[k]));
    const val = (y, m) => { const k = `${y}-${String(m).padStart(2, '0')}`; if (!fin(CONS[k])) return null; if (mode === 'abs') return CONS[k]; if (mode === 'yoy') return yoyOf(CONS, k); if (!full(y)) return null; return CONS[k] / mean(months(`${y}-01`, `${y}-12`).map(x => CONS[x])) * 100; };
    const all = []; Y.forEach(y => MN.forEach((_, i) => { const v = val(y, i + 1); if (fin(v)) all.push(v); }));
    const lo = Math.min(...all), hi = Math.max(...all), mid = mode === 'abs' ? null : mode === 'yoy' ? 0 : 100;
    const col = v => { if (!fin(v)) return '#EEF0F6'; if (mid == null) { const t = (v - lo) / ((hi - lo) || 1); return `rgb(${Math.round(235 - t * 206)},${Math.round(238 - t * 182)},${Math.round(250 - t * 130)})`; }
      const span = Math.max(hi - mid, mid - lo) || 1, t = Math.max(-1, Math.min(1, (v - mid) / span)); return t >= 0 ? `rgb(${Math.round(240 - t * 200)},${Math.round(242 - t * 190)},${Math.round(250 - t * 120)})` : `rgb(${Math.round(250)},${Math.round(240 + t * 70)},${Math.round(232 + t * 130)})`; };
    const f = v => mode === 'abs' ? nf(v) : mode === 'yoy' ? sg(v, 0) : nf(v, 0);
    const dark = v => { const t = mid == null ? (v - lo) / ((hi - lo) || 1) : Math.abs(v - mid) / (Math.max(hi - mid, mid - lo) || 1); return t > .55; };
    body.innerHTML = `<div class="fo-hm"><div class="fo-hr h"><span></span>${MN.map(m => `<span>${m}</span>`).join('')}</div>` + Y.map(y => `<div class="fo-hr"><span class="y">${y}</span>${MN.map((_, i) => { const v = val(y, i + 1); return `<span class="c" style="background:${col(v)};color:${fin(v) && dark(v) ? '#fff' : '#303540'}" title="${i + 1}/${y}: ${fin(v) ? f(v) + (mode === 'abs' ? ' nghìn tấn' : mode === 'yoy' ? '% so cùng kỳ' : ' (bình quân năm = 100)') : 'chưa có số'}">${fin(v) ? f(v) : ''}</span>`; }).join('')}</div>`).join('') + '</div>';
    c.spec = {cats: Y.flatMap(y => MN.map((m) => `${m}/${y}`)), lines: [{n: 'Tiêu thụ biểu kiến', v: Y.flatMap(y => MN.map((_, i) => val(y, i + 1)))}], d: 0};
    const Ly = +LM.slice(0, 4), arr = Y.filter(full).map(y => MN.map((_, i) => CONS[`${y}-${String(i + 1).padStart(2, '0')}`] / mean(months(`${y}-01`, `${y}-12`).map(x => CONS[x])) * 100));
    const avgIdx = MN.map((_, i) => mean(arr.map(a => a[i]))), top = avgIdx.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => MN[x[1]]), bot = avgIdx.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(x => MN[x[1]]);
    c.ins(`Qua ${arr.length} năm đủ 12 tháng (${Y.filter(full)[0]}–${Y.filter(full).at(-1)}), tiêu thụ biểu kiến cao nhất vào ${top.join(', ')} (chỉ số mùa vụ bình quân ${nf(Math.max(...avgIdx), 0)}, bình quân năm = 100) và thấp nhất vào ${bot.join(', ')} (${nf(Math.min(...avgIdx), 0)}).`);
    c.sub(`nghìn tấn · tiêu thụ biểu kiến (proxy) · kỳ mới nhất ${mL(LM)} · ${mode === 'abs' ? 'giá trị tuyệt đối' : mode === 'yoy' ? '% so cùng tháng năm trước' : 'chỉ số mùa vụ, bình quân tháng của năm = 100'}`);
  };
  c.seg([['abs', 'Giá trị tuyệt đối'], ['yoy', 'Tăng trưởng YoY'], ['idx', 'Chỉ số mùa vụ']], 'abs', v => { mode = v; draw(); });
  c.el.querySelector('.fo-tb').onclick = () => {};
  c.el.querySelector('.fo-tb')?.remove();
  draw(); return c;
}
function curve() {
  const c = mk({id: 'pb-all-34', q: 'Nhu cầu hiện tại đang cao hay thấp hơn quy luật mùa vụ thông thường?', span: 12, src: `${SRC.nso}; ${SRC.hq}; tự tính`, note: 'Tiêu thụ biểu kiến (proxy, xem ghi chú ở 2.1). Bình quân 5 năm là 5 năm đủ liền trước năm hiện tại.'});
  const ys = +LM.slice(0, 4), cats = MN, g = y => cats.map((_, i) => CONS[`${y}-${String(i + 1).padStart(2, '0')}`] ?? null);
  const avg = cats.map((_, i) => { const a = [1, 2, 3, 4, 5].map(j => g(ys - j)[i]); return a.every(fin) ? mean(a) : null; });
  c.chart({cats, h: 290, d: 0, unit: 'nghìn tấn', aria: 'Đường cong mùa vụ tiêu thụ', every: 1, lines: [{n: `Bình quân ${ys - 5}–${ys - 1}`, c: C.avg, v: avg, w: 2, dash: '5 4'}, {n: String(ys - 1), c: C.prev, v: g(ys - 1), w: 1.8, dots: true}, {n: String(ys), c: C.cur, v: g(ys), w: 2.6, dots: true}]});
  const M = +LM.slice(5), d = CONS[LM] / avg[M - 1] - 1, cum = ytdSum(CONS, ys, M), cumAvg = mean([1, 2, 3, 4, 5].map(j => ytdSum(CONS, ys - j, M)));
  c.ins(`${mL(LM)}: ${nf(CONS[LM])} nghìn tấn, ${sg(d * 100)}% so bình quân cùng tháng 5 năm trước (${nf(avg[M - 1])}); lũy kế ${M} tháng ${nf(cum)} nghìn tấn, ${sg((cum / cumAvg - 1) * 100)}% so bình quân cùng kỳ 5 năm trước.`);
  c.sub(`nghìn tấn/tháng · kỳ mới nhất ${mL(LM)}`);
  return c;
}
function section3() {
  const p = panel('03', 'Mùa vụ nông nghiệp và chu kỳ tiêu thụ phân bón', 'Phần trọng tâm: khi nào nhu cầu phát sinh, vụ này gieo cấy nhanh hay chậm, và tiêu thụ đang cao hay thấp so với quy luật mùa vụ.');
  p.append(grid(gantt(), progress(), heat(), curve()));
  return p;
}

/* ============ 04 ĐỘNG LỰC NHU CẦU ============ */
const FA = (X.fao_area || {}).series || {};
const CROPS = [['rice', 'Lúa', '#2938A8'], ['maize', 'Ngô', '#C98A00'], ['coffee', 'Cà phê', '#861C52'], ['rubber', 'Cao su', '#4F5D75'], ['pepper', 'Hồ tiêu', '#B5483A'], ['cashew', 'Điều', '#8997D6'], ['fruit', 'Cây ăn quả (nhóm quả)', '#2A9FA3'], ['veg', 'Rau (nhóm rau)', '#7FB069'], ['cassava', 'Sắn', '#D9B97A'], ['sugarcane', 'Mía', '#A6A6A6'], ['tea', 'Chè', '#5E8C61'], ['coconut', 'Dừa', '#B9A57C']];
function chart41() {
  const c = mk({id: 'pb-all-41', q: 'Diện tích các nhóm cây trồng chủ lực đang mở rộng hay thu hẹp?', span: 12, kind: 'periodic', cadence: 'annual', src: SRC.fao,
    note: 'Diện tích thu hoạch (Area harvested) theo FAOSTAT: lúa và rau tính theo từng vụ thu hoạch nên cộng dồn nhiều vụ trong năm; cây lâu năm là diện tích cho thu hoạch, không phải diện tích hiện có hay diện tích đất canh tác. Chỉ so cùng một định nghĩa, không cộng thành “diện tích canh tác”. Số mới nhất của FAOSTAT là năm 2024.'});
  const Ys = months('2010-01', '2024-01').filter(k => k.endsWith('-01')).map(k => k.slice(0, 4)); let mode = 'abs';
  const have = CROPS.filter(([k]) => FA[k]);
  const draw = () => {
    const cats = Ys, vals = k => Ys.map(y => FA[k][y] != null ? FA[k][y] / 1000 : null);  // nghìn ha
    if (mode === 'abs' || mode === 'share') {
      const tot = Ys.map((_, i) => have.reduce((s, [k]) => s + (vals(k)[i] || 0), 0));
      c.body._hid = c.body._hid || new Set();
      c.chart({cats, h: 300, d: mode === 'share' ? 0 : 0, unit: mode === 'share' ? '%' : 'nghìn ha', aria: 'Diện tích thu hoạch theo nhóm cây', every: 1, noUnitTip: false,
        fmt: v => nf(v, 0), bars: have.map(([k, n, col]) => ({n, c: col, st: 's', v: vals(k).map((v, i) => mode === 'share' ? (fin(v) ? v / tot[i] * 100 : null) : v)}))});
    } else if (mode === 'yoy') {
      c.chart({cats: cats.slice(1), h: 300, d: 1, unit: '%', zero: true, every: 1, aria: 'Tăng trưởng diện tích YoY', fmt: v => nf(v, 0) + '%', noUnitTip: true,
        lines: have.slice(0, 8).map(([k, n, col]) => ({n, c: col, v: vals(k).slice(1).map((v, i) => { const p0 = vals(k)[i]; return fin(v) && fin(p0) && p0 ? (v / p0 - 1) * 100 : null; }), w: 1.8}))});
    } else {
      const cg = (k, n) => { const a = vals(k), e = a.at(-1), b = a[a.length - 1 - n]; return fin(e) && fin(b) && b ? (Math.pow(e / b, 1 / n) - 1) * 100 : null; };
      c.chart({cats: have.map(x => x[1].replace(/ \(.*\)/, '')), h: 300, d: 1, unit: '%', zero: true, every: 1, aria: 'CAGR diện tích', fmt: v => nf(v, 1) + '%', noUnitTip: true,
        bars: [{n: 'CAGR 5 năm (2019–2024)', c: C.prod, v: have.map(([k]) => cg(k, 5)), st: 'a'}, {n: 'CAGR 10 năm (2014–2024)', c: C.imp, v: have.map(([k]) => cg(k, 10)), st: 'b'}].map(b => b)});
    }
    const ri = vals('rice'), ci = vals('coffee'), ru = vals('rubber');
    const sh = (k, y0, y1) => { const t = y => have.reduce((s, [kk]) => s + (FA[kk][y] || 0), 0); return FA[k][y1] / t(y1) * 100 - FA[k][y0] / t(y0) * 100; };
    c.ins(`2024 so với 2019: lúa ${sg((FA.rice['2024'] / FA.rice['2019'] - 1) * 100)}% (${nf(FA.rice['2024'] / 1000, 0)} nghìn ha), cà phê ${sg((FA.coffee['2024'] / FA.coffee['2019'] - 1) * 100)}%, cao su ${sg((FA.rubber['2024'] / FA.rubber['2019'] - 1) * 100)}%, hồ tiêu ${sg((FA.pepper['2024'] / FA.pepper['2019'] - 1) * 100)}%; lúa chiếm ${nf(FA.rice['2024'] / have.reduce((s, [k]) => s + FA[k]['2024'], 0) * 100, 0)}% tổng diện tích thu hoạch của 12 nhóm cây này (${sg(sh('rice', '2019', '2024'), 1)} điểm % so 2019).`);
    c.sub(`nghìn ha · diện tích thu hoạch · kỳ mới nhất 2024 · ${mode === 'abs' ? 'tuyệt đối' : mode === 'share' ? 'cơ cấu %' : mode === 'yoy' ? 'YoY (8 nhóm đầu)' : 'CAGR'}`);
  };
  c.seg([['abs', 'Diện tích tuyệt đối'], ['share', 'Cơ cấu'], ['yoy', 'Tăng trưởng YoY'], ['cagr', 'CAGR 5 và 10 năm']], 'abs', v => { mode = v; draw(); });
  draw(); return c;
}
const PX = [['exp_rice', 'Gạo', '#2938A8', 'xuất khẩu'], ['exp_coffee', 'Cà phê', '#861C52', 'xuất khẩu'], ['exp_pepper', 'Hồ tiêu', '#B5483A', 'xuất khẩu'], ['exp_rubber', 'Cao su', '#4F5D75', 'xuất khẩu']];
function chart42() {
  const c = mk({id: 'pb-all-42', q: 'Giá nông sản chủ lực đang hỗ trợ hay gây áp lực lên sức mua phân bón?', span: 12, src: `${SRC.hq} (đơn giá xuất khẩu bình quân = trị giá ÷ lượng); ${SRC.giews} (gạo 5% tấm An Giang)`,
    note: 'Chưa có giá nông sản nội địa tại vùng sản xuất theo tháng cho cà phê, hồ tiêu, cao su và ngô. Đơn giá xuất khẩu hải quan là proxy, chịu ảnh hưởng của cơ cấu chủng loại và thời điểm giao hàng, không phải giá nông dân nhận. Giá gạo bán buôn An Giang là giá nội địa nhưng chỉ có một vùng. Chưa có giá ngô nội địa.'});
  let mode = 'px'; const ks = months('2019-01', LM_PX());
  function LM_PX() { return lastKey(mapOf('exp_rice', 'px')); }
  const draw = () => {
    const cats = ks.map(mL), box = c.body;
    if (mode === 'idx') {
      const base = k => mean(months('2023-01', '2023-12').map(m => mapOf(k, 'px')[m]));
      c.chart({cats, h: 290, d: 0, unit: '2023 = 100', zero: false, aria: 'Giá nông sản chuẩn hóa', every: 6, noUnitTip: true,
        lines: PX.map(([k, n, col]) => { const m = mapOf(k, 'px'), b = base(k); return {n, c: col, v: ks.map(x => fin(m[x]) ? m[x] / b * 100 : null), w: 2}; })});
      c.ins(`Đơn giá xuất khẩu ${mL(ks.at(-1))} so bình quân 2023: ` + PX.map(([k, n]) => `${n.toLowerCase()} ${sg((mapOf(k, 'px')[ks.at(-1)] / base(k) - 1) * 100, 0)}%`).join(', ') + '.');
      c.sub(`chỉ số, bình quân 2023 = 100 · đơn giá xuất khẩu hải quan · kỳ mới nhất ${mL(ks.at(-1))}`); return;
    }
    // small multiples bằng một khối HTML gồm bốn biểu đồ nhỏ
    box.dataset.view = ''; box.innerHTML = '<div class="fo-sm"></div>'; const g = box.firstChild, sm = [];
    PX.concat([['fao_rice5_angiang', 'Gạo 5% tấm An Giang (nội địa)', '#1E8A8E', 'VND/kg']]).forEach(([k, n, col, kind]) => {
      const m = mapOf(k, k.startsWith('fao') ? 'value' : 'px'), last = lastKey(m), v = m[last], mom = fin(m[ymAdd(last, -1)]) ? (v / m[ymAdd(last, -1)] - 1) * 100 : null, yo = yoyOf(m, last), a12 = mean(months(ymAdd(last, -11), last).map(x => m[x]));
      const cell = el('div', 'fo-smc', `<div class="fo-smh"><b>${esc(n)}</b><span>${nf(v, 0)} <small>${k.startsWith('fao') ? 'VND/kg' : 'USD/tấn'}</small></span></div><div class="fo-smd">MoM ${sg(mom)}% · YoY ${sg(yo)}% · TB 12 tháng ${nf(a12, 0)}</div><div class="fo-smp"></div>`);
      g.append(cell); const kk = months('2019-01', last); plot(cell.querySelector('.fo-smp'), {cats: kk.map(mL), h: 130, d: 0, unit: k.startsWith('fao') ? 'VND/kg' : 'USD/tấn', every: 24, zero: false, aria: n, lines: [{n, c: col, v: kk.map(x => m[x] ?? null), w: 1.8}], refs: [{y: a12, t: 'TB 12T', c: '#7F8AA3'}]});
      cell.querySelector('.fo-leg')?.remove(); sm.push([n, v, mom, yo]);
    });
    const ri = mapOf('exp_rice', 'px'), rl = lastKey(ri);
    c.ins(`${mL(rl)}: đơn giá xuất khẩu gạo ${nf(ri[rl], 0)} USD/tấn (${sg(yoyOf(ri, rl))}% so cùng kỳ), cà phê ${sg(yoyOf(mapOf('exp_coffee', 'px'), rl))}%, hồ tiêu ${sg(yoyOf(mapOf('exp_pepper', 'px'), rl))}%, cao su ${sg(yoyOf(mapOf('exp_rubber', 'px'), rl))}% so cùng kỳ; gạo 5% tấm An Giang ${sg(yoyOf(mapOf('fao_rice5_angiang'), lastKey(mapOf('fao_rice5_angiang'))))}%.`);
    c.sub(`đơn giá xuất khẩu hải quan (proxy) · kỳ mới nhất ${mL(rl)} · gạo An Giang ${mL(lastKey(mapOf('fao_rice5_angiang')))}`);
  };
  c.seg([['px', 'Từng nông sản'], ['idx', 'Chuẩn hóa (2023 = 100)']], 'px', v => { mode = v; c.body.innerHTML = ''; draw(); });
  c.el.querySelector('.fo-tb')?.remove(); draw(); return c;
}
function chart43() {
  const c = mk({id: 'pb-all-43', q: 'Người nông dân cần bán bao nhiêu kg nông sản để mua 1 kg phân bón?', span: 12, src: `${SRC.wb} (giá phân bón quốc tế); ${SRC.hq} (đơn giá xuất khẩu nông sản); tự tính`,
    note: 'Đây là proxy, không phải sức mua thực tế của nông dân Việt Nam: giá phân bón là giá quốc tế (FOB, USD/tấn) còn giá nông sản là đơn giá xuất khẩu hải quan (USD/tấn); chưa có giá NPK và giá phân bón bán lẻ nội địa. Cả hai về cùng đơn vị USD/tấn nên tỷ lệ chính là kg nông sản/kg phân. Tỷ lệ tăng = phân bón đắt hơn tương đối; giảm = khả năng chi trả tương đối cải thiện. Trung vị và phân vị tính trên toàn bộ lịch sử có số (từ 01/2019).'});
  const FE = X.wb_cmo?.series || {};
  const PAIRS = [['urea_rice', 'Urê / gạo', FE.urea, 'exp_rice', 'urê (FOB Trung Đông)', 'gạo'], ['dap_coffee', 'DAP / cà phê', FE.dap, 'exp_coffee', 'DAP (FOB Mỹ vùng Vịnh)', 'cà phê'], ['kcl_pepper', 'Kali / hồ tiêu', FE.potash, 'exp_pepper', 'kali clorua (MOP)', 'hồ tiêu'], ['urea_rubber', 'Urê / cao su', FE.urea, 'exp_rubber', 'urê (FOB Trung Đông)', 'cao su']];
  let sel = 'urea_rice';
  const draw = () => {
    const [id, lab, fm, ck, fn, cn] = PAIRS.find(p => p[0] === sel), cm = mapOf(ck, 'px'), ks = months('2019-01', lastKey(cm)).filter(k => fin(fm[k]) && fin(cm[k]));
    const v = ks.map(k => fm[k] / cm[k]), p25 = q(v, .25), med = q(v, .5), p75 = q(v, .75), cur = v.at(-1);
    c.chart({cats: ks.map(mL), h: 290, d: 2, unit: `kg ${cn}/kg phân`, zero: false, every: 6, aria: 'Khả năng chi trả phân bón',
      bands: [{n: 'Vùng P25–P75 lịch sử', c: '#7F8AA3', lo: ks.map(() => p25), hi: ks.map(() => p75), op: .16}], lines: [{n: 'Trung vị lịch sử', c: C.avg, v: ks.map(() => med), dash: '5 4', w: 1.4}, {n: lab, c: C.cons, v, w: 2.2}], fmt: x => nf(x, 2)});
    c.ins(`${mL(ks.at(-1))}: cần ${nf(cur, 2)} kg ${cn} để mua 1 kg ${fn}, ${cur > med ? 'cao hơn' : 'thấp hơn'} trung vị ${nf(med, 2)} (P25–P75: ${nf(p25, 2)} – ${nf(p75, 2)}); ở phân vị ${nf(pctRank(v, cur), 0)} của lịch sử, ${sg((cur / v[v.length - 13] - 1) * 100)}% so cùng kỳ năm trước.`);
    c.sub(`kg nông sản cần bán để mua 1 kg phân bón · kỳ mới nhất ${mL(ks.at(-1))} · proxy giá quốc tế`);
  };
  c.seg(PAIRS.map(p => [p[0], p[1]]), sel, v => { sel = v; draw(); }); draw(); return c;
}
function chart44() {
  const c = mk({id: 'pb-all-44', q: 'Cường độ sử dụng phân bón của Việt Nam so với các nước trong khu vực?', span: 12, kind: 'periodic', cadence: 'annual', src: `${SRC.wbha}; ${SRC.faof}`,
    note: 'Đơn vị là kg chất dinh dưỡng (N + P₂O₅ + K₂O), không phải khối lượng phân bón thương phẩm. World Bank chia cho đất canh tác (arable land), FAOSTAT chia cho đất trồng trọt (cropland, gồm cả cây lâu năm); hai mẫu số khác nhau nên không so trực tiếp giữa hai đường.'});
  const W = (X.wb_fert_ha || {}).series || {}, FF = (X.fao_fert || {}).series || {};
  const Ys = Array.from({length: 25}, (_, i) => String(2000 + i)), nm = {VNM: 'Việt Nam', THA: 'Thái Lan', IDN: 'Indonesia', CHN: 'Trung Quốc', IND: 'Ấn Độ', PHL: 'Philippines', MYS: 'Malaysia', BGD: 'Bangladesh'}, cl = {VNM: '#1D2678', THA: '#C98A00', IDN: '#2A9FA3', CHN: '#861C52', IND: '#7FB069', PHL: '#8997D6', MYS: '#B5483A', BGD: '#A6A6A6'};
  let mode = 'cmp'; c.body._hid = new Set(['Malaysia']);
  const draw = () => {
    if (mode === 'cmp') { c.chart({cats: Ys, h: 300, d: 0, unit: 'kg dinh dưỡng/ha', every: 2, aria: 'Cường độ phân bón theo nước', lines: Object.keys(nm).map(k => ({n: nm[k], c: cl[k], v: Ys.map(y => W[k]?.[y] ?? null), w: k === 'VNM' ? 3 : 1.6}))});
      const v = W.VNM, y = Object.keys(v).sort().at(-1); c.ins(`${y}: Việt Nam ${nf(v[y], 0)} kg dinh dưỡng/ha đất canh tác, so với Thái Lan ${nf(W.THA[y], 0)}, Indonesia ${nf(W.IDN[y], 0)}, Trung Quốc ${nf(W.CHN[y], 0)}, Ấn Độ ${nf(W.IND[y], 0)}; Việt Nam ${sg((v[y] / v[String(+y - 5)] - 1) * 100)}% so với 5 năm trước.`); c.sub(`kg chất dinh dưỡng/ha đất canh tác · kỳ mới nhất ${y} (World Bank)`); }
    else { const ys = Array.from({length: 15}, (_, i) => String(2010 + i)), g = k => ys.map(y => FF[k]?.[y] ?? null), keyN = 'Nutrient nitrogen N (total)|Use per area of cropland|kg/ha', keyP = 'Nutrient phosphate P2O5 (total)|Use per area of cropland|kg/ha', keyK = 'Nutrient potash K2O (total)|Use per area of cropland|kg/ha';
      c.chart({cats: ys, h: 300, d: 0, unit: 'kg/ha đất trồng trọt', every: 1, aria: 'Cường độ N, P2O5, K2O của Việt Nam', bars: [{n: 'N', c: C.gas, st: 'a', v: g(keyN)}, {n: 'P₂O₅', c: C.imp, st: 'a', v: g(keyP)}, {n: 'K₂O', c: C.pot, st: 'a', v: g(keyK)}]});
      const t = i => (g(keyN)[i] || 0) + (g(keyP)[i] || 0) + (g(keyK)[i] || 0), i = ys.length - 1; c.ins(`${ys[i]}: ${nf(t(i), 0)} kg N + P₂O₅ + K₂O/ha đất trồng trọt (N ${nf(g(keyN)[i], 0)}, P₂O₅ ${nf(g(keyP)[i], 0)}, K₂O ${nf(g(keyK)[i], 0)}); ${sg((t(i) / t(i - 5) - 1) * 100)}% so với ${ys[i - 5]}.`); c.sub(`kg chất dinh dưỡng/ha đất trồng trọt · kỳ mới nhất ${ys[i]} (FAOSTAT)`); }
  };
  c.seg([['cmp', 'So sánh khu vực'], ['vn', 'Việt Nam: N, P₂O₅, K₂O']], 'cmp', v => { mode = v; draw(); }); draw(); return c;
}
function section4() {
  const p = panel('04', 'Các động lực nhu cầu từ nông nghiệp', 'Diện tích canh tác, giá nông sản và khả năng chi trả phân bón của nông dân.');
  p.append(grid(chart41(), chart42(), chart43(), chart44())); return p;
}

/* ============ 05 THỜI TIẾT, NGUỒN NƯỚC ============ */
function chart51() {
  const c = mk({id: 'pb-all-51', q: 'ENSO đang ở pha nào của chu kỳ?', span: 12, src: SRC.noaa, note: 'Oceanic Niño Index = chênh lệch nhiệt độ mặt biển vùng Niño 3.4, trung bình trượt 3 tháng; ngưỡng NOAA CPC: ≥ +0,5 °C là El Niño, ≤ −0,5 °C là La Niña. Mỗi điểm đặt tại tháng giữa của kỳ 3 tháng. Không mặc định pha ENSO làm nhu cầu phân bón tăng hay giảm.'});
  const O = X.noaa_oni?.series || {}, ks = Object.keys(O).sort(), v = ks.map(k => O[k]), l = ks.at(-1);
  const zones = []; let st = 0, ph = null; const phase = x => x >= .5 ? 'El' : x <= -.5 ? 'La' : 'N';
  v.forEach((x, i) => { const p0 = phase(x); if (p0 !== ph) { if (ph && ph !== 'N') zones.push({x0: st, x1: i, c: ph === 'El' ? '#C0504D' : '#2938A8', op: .1}); st = i; ph = p0; } }); if (ph !== 'N') zones.push({x0: st, x1: v.length, c: ph === 'El' ? '#C0504D' : '#2938A8', op: .1});
  c.chart({cats: ks.map(k => `${k.slice(5)}/${k.slice(0, 4)}`), h: 280, d: 1, unit: '°C', zero: true, every: 24, aria: 'Oceanic Niño Index', zones, refs: [{y: .5, t: 'El Niño ≥ +0,5', c: '#C0504D'}, {y: -.5, t: 'La Niña ≤ −0,5', c: '#2938A8'}], lines: [{n: 'ONI', c: C.cur, v, w: 2}], fmt: x => nf(x, 1)});
  const cur = O[l], run = (() => { let n = 0; for (let i = ks.length - 1; i >= 0 && phase(O[ks[i]]) === phase(cur); i--) n++; return n; })();
  c.ins(`ONI tháng ${l.slice(5)}/${l.slice(0, 4)} = <b>${nf(cur, 2)} °C</b>: pha ${phase(cur) === 'El' ? 'El Niño' : phase(cur) === 'La' ? 'La Niña' : 'trung tính'}, đã ${nf(run)} kỳ liên tiếp trong pha này; cực đại từ 2010 là ${nf(Math.max(...v), 2)} °C (${ks[v.indexOf(Math.max(...v))].slice(5)}/${ks[v.indexOf(Math.max(...v))].slice(0, 4)}), cực tiểu ${nf(Math.min(...v), 2)} °C.`);
  c.sub(`°C · kỳ mới nhất ${l.slice(5)}/${l.slice(0, 4)} · nền đỏ: El Niño, nền xanh: La Niña`);
  return c;
}
const RAIN = [['mekong', 'Đồng bằng sông Cửu Long'], ['highland', 'Tây Nguyên'], ['southeast', 'Đông Nam Bộ'], ['red', 'Đồng bằng sông Hồng'], ['central', 'Bắc Trung Bộ và Duyên hải miền Trung']];
function chart52() {
  const R = (X.rain || {}).regions || {};
  const c = mk({id: 'pb-all-52', q: 'Mưa các vùng trọng điểm đang cao hay thấp hơn trung bình nhiều năm?', span: 12, src: `${SRC.om} (điểm lưới đại diện mỗi vùng)`, noTable: false,
    note: 'Lượng mưa là số tái phân tích ERA5 tại hai điểm lưới đại diện mỗi vùng (bình quân), không phải số trạm quan trắc của Trung tâm Dự báo KTTV Quốc gia; có thể lệch so với số trạm. Trung bình nhiều năm và biên độ tính trên 1991–năm trước cho cùng tháng. Chỉ nhận tháng đủ ngày.'});
  const box = c.body; let win = 36;
  const draw = () => {
    box.dataset.view = ''; box.innerHTML = '<div class="fo-sm fo-sm3"></div>'; const g = box.firstChild; let rows = [];
    RAIN.forEach(([k, n]) => {
      const s = R[k]?.series; if (!s) return; const last = lastKey(s), ks = months(ymAdd(last, -(win - 1)), last), ly = +last.slice(0, 4);
      const clim = mo => { const a = []; for (let y = 1991; y < ly; y++) { const v = s[`${y}-${String(mo).padStart(2, '0')}`]; if (fin(v)) a.push(v); } return a; };
      const cm = ks.map(m => mean(clim(+m.slice(5)))), mn = ks.map(m => Math.min(...clim(+m.slice(5)))), mx = ks.map(m => Math.max(...clim(+m.slice(5))));
      const dev = (s[last] / cm.at(-1) - 1) * 100, d3 = (() => { const a = months(ymAdd(last, -2), last), x = a.reduce((t, m) => t + s[m], 0), y = a.reduce((t, m) => t + mean(clim(+m.slice(5))), 0); return (x / y - 1) * 100; })();
      const cell = el('div', 'fo-smc', `<div class="fo-smh"><b>${esc(n)}</b><span>${nf(s[last], 0)} <small>mm · ${mL(last)}</small></span></div><div class="fo-smd">so trung bình cùng tháng ${sg(dev, 0)}% · 3 tháng gần nhất ${sg(d3, 0)}%</div><div class="fo-smp"></div>`);
      g.append(cell); plot(cell.querySelector('.fo-smp'), {cats: ks.map(mL), h: 150, d: 0, unit: 'mm', every: Math.ceil(win / 4), zero: true, aria: 'Mưa ' + n, bands: [{n: 'Biên độ 1991–' + (ly - 1), c: '#7F8AA3', lo: mn, hi: mx, op: .18}], lines: [{n: 'Trung bình nhiều năm', c: C.avg, v: cm, dash: '4 3', w: 1.4}, {n: 'Thực tế', c: C.cur, v: ks.map(m => s[m] ?? null), w: 2}]});
      cell.querySelector('.fo-leg')?.remove(); rows.push([n, dev, d3, last]);
    });
    const hi = rows.slice().sort((a, b) => b[2] - a[2]), lo = rows.slice().sort((a, b) => a[2] - b[2]);
    c.ins(`3 tháng gần nhất so với trung bình nhiều năm cùng kỳ: cao nhất ở ${hi[0][0]} (${sg(hi[0][2], 0)}%), thấp nhất ở ${lo[0][0]} (${sg(lo[0][2], 0)}%). Lượng mưa chưa đủ để kết luận về tiến độ canh tác; xem 3.2 để đối chiếu.`);
    c.sub(`mm/tháng · kỳ mới nhất ${mL(rows[0][3])} · cửa sổ ${win / 12} năm`);
  };
  c.seg([[24, '2 năm'], [36, '3 năm'], [60, '5 năm']], '36', v => { win = +v; draw(); }); c.el.querySelector('.fo-tb')?.remove(); draw(); return c;
}
function section5() {
  const p = panel('05', 'Thời tiết, nguồn nước và rủi ro mùa vụ', 'Chỉ báo dẫn dắt về điều kiện canh tác; không mặc định hiện tượng khí hậu làm nhu cầu phân bón tăng hay giảm.');
  p.append(grid(chart51(), chart52(),
    gap('pb-all-53', 'Hạn hán, xâm nhập mặn, nguồn nước và thiên tai đang ở mức nào theo từng vùng?', 'Chưa có chuỗi quan trắc hoặc bản tin cảnh báo công bố dạng dữ liệu có cấu trúc (mực nước sông, độ mặn, hạn, ngập, bão) có thể nạp tự động và đối chiếu ngày công bố. Không vẽ thẻ vùng bằng số ước đoán.', [['Trung tâm Dự báo KTTV Quốc gia', 'https://nchmf.gov.vn/'], ['Bộ Nông nghiệp và Môi trường · bản tin hạn, mặn ĐBSCL', 'https://mae.gov.vn/'], ['Cục Quản lý và Xây dựng công trình thủy lợi', null]]))); return p;
}

/* ============ 06 CHU KỲ GIÁ, THƯƠNG MẠI TOÀN CẦU ============ */
function chart61() {
  const W = X.wb_cmo?.series || {}, fi = W.fert_index || {};
  const c = mk({id: 'pb-all-61', q: 'Mặt bằng giá phân bón thế giới đang ở đâu trong chu kỳ?', span: 12, src: `${SRC.wb} · Fertilizers Index (2010 = 100) và giá urê, DAP, kali (USD/tấn)`, note: 'Chỉ số giá phân bón World Bank gồm trọng số các loại phân đã công bố; đây là số danh nghĩa theo USD. Trung vị và phân vị tính trên toàn bộ chuỗi từ 01/2010.'});
  let mode = 'idx';
  const draw = () => {
    if (mode === 'idx') { const ks = Object.keys(fi).sort(), v = ks.map(k => fi[k]), med = q(v, .5), p25 = q(v, .25), p75 = q(v, .75), cur = v.at(-1), mx = Math.max(...v), mn = Math.min(...v);
      c.chart({cats: ks.map(mL), h: 300, d: 0, unit: '2010 = 100', zero: false, every: 24, aria: 'Chỉ số giá phân bón', bands: [{n: 'Vùng P25–P75 lịch sử', c: '#7F8AA3', lo: ks.map(() => p25), hi: ks.map(() => p75), op: .16}], lines: [{n: 'Trung vị lịch sử', c: C.avg, v: ks.map(() => med), dash: '5 4', w: 1.4}, {n: 'Chỉ số giá phân bón', c: C.cons, v, w: 2.2}], refs: [{y: mx, t: `Cao nhất ${nf(mx, 0)} (${mL(ks[v.indexOf(mx)])})`, c: '#C0504D'}, {y: mn, t: `Thấp nhất ${nf(mn, 0)} (${mL(ks[v.indexOf(mn)])})`, c: '#2A9FA3'}]});
      const l = ks.at(-1); c.ins(`${mL(l)}: ${nf(cur, 1)} (MoM ${sg((cur / v.at(-2) - 1) * 100)}%, YoY ${sg(yoyOf(fi, l))}%), ở phân vị ${nf(pctRank(v, cur), 0)} của lịch sử từ 2010; trung vị ${nf(med, 1)}, P25–P75 ${nf(p25, 1)} – ${nf(p75, 1)}.`); c.sub(`chỉ số, 2010 = 100 · kỳ mới nhất ${mL(l)}`); }
    else { const ks = Object.keys(W.urea).sort(); c.chart({cats: ks.map(mL), h: 300, d: 0, unit: 'USD/tấn', zero: false, every: 24, aria: 'Giá urê, DAP, kali', lines: [['Urê', W.urea, C.gas], ['DAP', W.dap, C.imp], ['Kali clorua (MOP)', W.potash, C.pot]].map(([n, m, col]) => ({n, c: col, v: ks.map(k => m[k] ?? null), w: 1.8}))});
      const l = ks.at(-1); c.ins(`${mL(l)}: urê ${nf(W.urea[l])}, DAP ${nf(W.dap[l])}, kali ${nf(W.potash[l])} USD/tấn (YoY ${sg(yoyOf(W.urea, l))}%, ${sg(yoyOf(W.dap, l))}%, ${sg(yoyOf(W.potash, l))}%). Phân tích từng loại ở các tab riêng.`); c.sub(`USD/tấn · kỳ mới nhất ${mL(l)}`); }
  };
  c.seg([['idx', 'Chỉ số phân bón'], ['px', 'Urê, DAP, kali']], 'idx', v => { mode = v; draw(); }); draw(); return c;
}
function chart62() {
  const W = X.wb_cmo?.series || {}, c = mk({id: 'pb-all-62', q: 'Giá hiện tại cao hay thấp so với các giai đoạn lịch sử?', span: 12, src: SRC.wb, noTable: true, note: 'Mỗi dòng có thang riêng (từ thấp nhất đến cao nhất trong khoảng chọn). Đổi khoảng để kiểm tra ảnh hưởng của giai đoạn giá đột biến 2021–2022; không dùng một năm làm mốc duy nhất.'});
  let hz = 120;
  const rows = [['Chỉ số giá phân bón', W.fert_index, '2010=100', 0], ['Urê', W.urea, 'USD/tấn', 0], ['DAP', W.dap, 'USD/tấn', 0], ['Kali clorua (MOP)', W.potash, 'USD/tấn', 0]];
  const draw = () => {
    const l = lastKey(W.fert_index); c.body.innerHTML = '<div class="fo-pr"></div>'; const box = c.body.firstChild;
    rows.forEach(([n, m, u]) => { const ks = months(ymAdd(l, -(Math.min(hz, 203) - 1)), l).filter(k => fin(m[k])), v = ks.map(k => m[k]), cur = m[l], mn = Math.min(...v), mx = Math.max(...v), p25 = q(v, .25), p75 = q(v, .75), md = q(v, .5), pos = x => ((x - mn) / ((mx - mn) || 1) * 100).toFixed(2);
      box.append(el('div', 'fo-prr', `<div class="fo-prl"><b>${n}</b><span>${nf(cur, u === 'USD/tấn' ? 0 : 1)} ${u}</span></div><div class="fo-prb" title="${n}: hiện ${nf(cur, 1)} · P25 ${nf(p25, 1)} · trung vị ${nf(md, 1)} · P75 ${nf(p75, 1)} · khoảng ${nf(mn, 1)}–${nf(mx, 1)}"><i class="rg"></i><i class="iq" style="left:${pos(p25)}%;width:${pos(p75) - pos(p25)}%"></i><i class="md" style="left:${pos(md)}%"></i><i class="cu" style="left:${pos(cur)}%"></i><span class="lo">${nf(mn, 0)}</span><span class="hi">${nf(mx, 0)}</span></div><div class="fo-prp">phân vị <b>${nf(pctRank(v, cur), 0)}</b></div>`)); });
    const a = rows.map(([n, m]) => { const ks = months(ymAdd(l, -(Math.min(hz, 203) - 1)), l).filter(k => fin(m[k])); return [n, pctRank(ks.map(k => m[k]), m[l])]; });
    c.ins(`Trong ${hz / 12} năm gần nhất, ${mL(l)}: ` + a.map(([n, p]) => `${n.toLowerCase()} ở phân vị ${nf(p, 0)}`).join(', ') + '.'); c.sub(`phân vị giá hiện tại trong khoảng ${hz / 12} năm · kỳ mới nhất ${mL(l)} · vạch đậm: hiện tại, vạch nhạt: trung vị, ô xanh: P25–P75`);
  };
  c.seg([[60, '5 năm'], [120, '10 năm'], [203, 'Toàn chuỗi (từ 2010)']], '120', v => { hz = +v; draw(); }); draw(); return c;
}
function chart64() {
  const c = mk({id: 'pb-all-64', q: 'Dòng chảy thương mại phân bón của Việt Nam đang đổi chiều ra sao?', span: 12, src: SRC.hq, note: 'Đơn giá bình quân = trị giá ÷ lượng của cả nhóm “phân bón các loại”; biến động có thể đến từ thay đổi cơ cấu sản phẩm, không nhất thiết phản ánh giá từng chủng loại. Biểu hải quan đã nạp chưa tách theo quốc gia (cần biểu 5X, 5N theo mặt hàng phân bón).'});
  let mode = 'q';
  const draw = () => {
    const ks = months('2019-01', lastKey(IM)), f = k => ks.map(m => mapOf(k, mode === 'q' ? 'qty' : mode === 'v' ? 'value' : 'px')[m] ?? null);
    if (mode === 'px') c.chart({cats: ks.map(mL), h: 290, d: 0, unit: 'USD/tấn', zero: false, every: 6, aria: 'Đơn giá nhập, xuất khẩu', lines: [{n: 'Đơn giá nhập khẩu', c: C.imp, v: f('imp_fert'), w: 2}, {n: 'Đơn giá xuất khẩu', c: C.exp, v: f('exp_fert'), w: 2}]});
    else c.chart({cats: ks.map(mL), h: 290, d: 0, unit: mode === 'q' ? 'nghìn tấn' : 'triệu USD', every: 6, aria: 'Nhập, xuất khẩu phân bón', bars: [{n: 'Nhập khẩu', c: C.imp, v: f('imp_fert'), st: 'i'}, {n: 'Xuất khẩu', c: C.exp, v: f('exp_fert'), st: 'e'}]});
    const l = lastKey(IM), M = +l.slice(5), ys = +l.slice(0, 4);
    c.ins(`${M} tháng ${ys}: nhập khẩu ${nf(ytdSum(IM, ys, M))} nghìn tấn (${sg((ytdSum(IM, ys, M) / ytdSum(IM, ys - 1, M) - 1) * 100)}%), xuất khẩu ${nf(ytdSum(EX, ys, M))} nghìn tấn (${sg((ytdSum(EX, ys, M) / ytdSum(EX, ys - 1, M) - 1) * 100)}%); đơn giá nhập ${mL(l)} ${nf(mapOf('imp_fert', 'px')[l])} USD/tấn (${sg(yoyOf(mapOf('imp_fert', 'px'), l))}% so cùng kỳ), xuất ${nf(mapOf('exp_fert', 'px')[l])} USD/tấn.`);
    c.sub(`${mode === 'q' ? 'nghìn tấn' : mode === 'v' ? 'triệu USD' : 'USD/tấn'} · theo tháng · kỳ mới nhất ${mL(l)}`);
  };
  c.seg([['q', 'Sản lượng'], ['v', 'Kim ngạch'], ['px', 'Đơn giá bình quân']], 'q', v => { mode = v; draw(); }); draw(); return c;
}
function tradeChart(id, key, q, color, short) {
  const CT = ((D.comtrade || {}).series || {})[key], url = '<a href="https://comtradeplus.un.org/" target="_blank" rel="noopener">UN Comtrade</a>';
  const ks0 = CT ? Object.keys(CT.data).sort() : [];
  if (ks0.length < 30) return gap(id, q, 'Chưa nạp đủ chuỗi tháng từ nguồn thống kê thương mại chính thức; không vẽ số ước tính.', [[short + ' · UN Comtrade (HS 31)', 'https://comtradeplus.un.org/']], 6);
  const c = mk({id, q, span: 6, src: `${url} · HS 31 (phân bón), trị giá USD, số do quốc gia báo cáo`, note: 'Chỉ có trị giá (triệu USD), chưa có khối lượng; trị giá chịu ảnh hưởng của giá phân bón nên không đồng nghĩa với thay đổi sản lượng. Chưa có nguồn chính thức đã đối chiếu cho các mốc thay đổi chính sách hay đấu thầu quy mô lớn nên không đánh dấu annotation.'});
  const m = CT.data, last = ks0.at(-1); let mode = 'm';
  const draw = () => {
    const ks = months(ks0[0], last);
    if (mode === 'y') { const M = +last.slice(5), ys = []; for (let y = +ks0[0].slice(0, 4); y <= +last.slice(0, 4); y++) ys.push(y);
      c.chart({cats: ys.map(y => `${M}T/${y}`), h: 260, d: 0, unit: 'triệu USD', every: 1, aria: short, bars: [{n: `Lũy kế ${M} tháng`, c: color, st: 'a', v: ys.map(y => ytdSum(m, y, M))}]}); }
    else c.chart({cats: ks.map(mL), h: 260, d: 0, unit: 'triệu USD', every: 12, aria: short, bars: [{n: short, c: color, st: 'a', v: ks.map(k => m[k] ?? null)}], lines: [{n: 'Bình quân trượt 12 tháng', c: C.cons, w: 2, v: ks.map(k => maOf(m, 12)[k] ?? null)}]});
    const M = +last.slice(5), y = +last.slice(0, 4), a = ytdSum(m, y, M), b = ytdSum(m, y - 1, M), ma = maOf(m, 12);
    c.ins(`${mL(last)}: ${nf(m[last], 0)} triệu USD (${sg(yoyOf(m, last))}% so cùng kỳ); lũy kế ${M} tháng ${nf(a, 0)} triệu USD (${sg(fin(a) && fin(b) ? (a / b - 1) * 100 : null)}% so cùng kỳ); bình quân trượt 12 tháng ${nf(ma[last], 0)} triệu USD/tháng.`);
    c.sub(`triệu USD · kỳ mới nhất ${mL(last)} · ${mode === 'm' ? 'theo tháng' : 'lũy kế đến cùng tháng'}`);
  };
  c.seg([['m', 'Tháng + bình quân 12 tháng'], ['y', 'Lũy kế YTD']], 'm', v => { mode = v; draw(); }); draw(); return c;
}
function section6() {
  const p = panel('06', 'Chu kỳ giá và thị trường phân bón toàn cầu', 'Giá phân bón đang ở đâu so với lịch sử và dòng chảy thương mại của Việt Nam.');
  p.append(grid(chart61(), chart62(),
    tradeChart('pb-all-63a', 'cn_exp', 'Nguồn cung quốc tế đang mở rộng hay thắt chặt? Xuất khẩu phân bón của Trung Quốc', C.imp, 'Xuất khẩu của Trung Quốc'),
    tradeChart('pb-all-63b', 'in_imp', 'Cầu nhập khẩu lớn nhất thế giới đang mạnh hay yếu? Nhập khẩu phân bón của Ấn Độ', C.pot, 'Nhập khẩu của Ấn Độ'),
    chart64(),
    gap('pb-all-64b', 'Cơ cấu nhập khẩu và xuất khẩu phân bón theo quốc gia', 'Chưa có chuỗi theo quốc gia và mặt hàng phân bón; biểu hải quan 5X chỉ nạp cho một số mặt hàng khác.', [['Cục Hải quan · biểu 5X (xuất khẩu theo nước) và biểu nhập khẩu theo nước', 'https://www.customs.gov.vn/index.jsp?pageId=4&cid=1294']]))); return p;
}

function build(pane) {
  [section1(), section2(), section3(), section4(), section5(), section6()].forEach(s => pane.append(s));
}
window.FertOverview = {build};
})();
