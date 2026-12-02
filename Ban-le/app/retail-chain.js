/* Bán lẻ › Tổng quan › Chuỗi giá trị (03/12/2026, người dùng: thay sơ đồ 7 làn ngành hàng).
   01 #blTypeChain: cấu trúc ngành Nguồn cung → Phân phối → Bán lẻ → Người tiêu dùng (sơ đồ cấp ngành, danh sách đại diện).
   02 #blEcon: kinh tế vận hành theo mô hình (Chuỗi bán lẻ | Phân phối | Trang sức | Sản xuất FMCG), bấm khâu → tối đa 2 chart.
   Số chỉ lấy từ dữ liệu đã có trên trang: window.RETAIL_FIN (BCTC quý hợp nhất, WiData), window.COMPANY_QUARTERLY (VNM, SAB),
   window.RETAIL_PUBLIC (giá vàng trong nước, giá nguyên liệu). Không nhập tay số; khâu không có chuỗi tin cậy chỉ giữ nhãn. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'retail' || document.body.dataset.pkg) return;
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const C = {navy: '#2938A8', teal: '#2a9fa3', plum: '#861C52', gold: '#b08000', grey: '#6b7686'};

/* ============ 01 Bản đồ luồng hàng (03/12/2026 bản 2: SVG nối node, hội tụ/phân nhánh, dòng chảy nhẹ, hover theo nhóm ngành) ============
   Quan hệ chỉ ở cấp nhóm ngành (REL), không phải quan hệ cung ứng giữa từng doanh nghiệp. Đường không mã hóa quy mô. */
const SUP = [['tech', 'Công nghệ & điện máy', 'Apple · Samsung · LG'], ['fmcg', 'Hàng tiêu dùng', '<i data-firm="MSN" title="Masan (MSN): Masan Consumer (MCH) sản xuất hàng tiêu dùng, WinCommerce bán lẻ">MCH</i> · VNM · KDC · QNS · SAB'],
  ['pharma', 'Dược phẩm', 'DHG · IMP · DBD'], ['other', 'Vàng, đá quý & hàng hóa khác', 'Vàng nguyên liệu · Đá quý · Thương hiệu thời trang']];
const RETL = [['ict', 'ICT & điện máy', 'MWG · FRT'], ['food', 'Thực phẩm & bách hóa', 'Bách Hóa Xanh · <i data-firm="MSN" title="Masan (MSN): Masan Consumer (MCH) sản xuất hàng tiêu dùng, WinCommerce bán lẻ">WinCommerce</i> · Co.opmart'],
  ['rpharma', 'Dược phẩm', 'Long Châu · Pharmacity · An Khang'], ['gold', 'Vàng & trang sức', '<i data-firm="PNJ" title="PNJ: chế tác, bán sỉ và bán lẻ trang sức">PNJ</i> · DOJI · SJC'], ['rother', 'Bán lẻ chuyên ngành khác', 'Con Cưng · Uniqlo · Zara']];
const REL = {tech: ['ict'], fmcg: ['food'], pharma: ['rpharma'], other: ['gold', 'rother']};
const FIRM = {MSN: ['fmcg', 'food'], PNJ: ['other', 'dist', 'gold']};
function structure(host) {
  host.className = 'rc rc-map cl-wide-src';
  host.setAttribute('role', 'figure');
  host.setAttribute('aria-label', 'Bản đồ luồng hàng ngành bán lẻ: nguồn cung, phân phối, bán lẻ, người tiêu dùng');
  const node = ([k, t, l], cls) => `<div class="rf-n ${cls}" data-k="${k}" tabindex="0"><b>${esc(t)}</b><span>${l}</span></div>`;
  host.innerHTML = `
  <div class="rf-map">
    <div class="rf-hd" style="grid-column:1">Nguồn cung</div><div class="rf-hd" style="grid-column:3">Phân phối</div><div class="rf-hd" style="grid-column:5">Bán lẻ</div><div class="rf-hd" style="grid-column:7">Người tiêu dùng</div>
    <div class="rf-col rf-c1">${SUP.map(s => node(s, 'rf-sup')).join('')}</div>
    <div class="rf-col rf-c2"><div class="rf-n rf-dis" data-k="dist" tabindex="0"><b>Nhà phân phối & bán buôn</b>
      <div class="rf-g"><em>Nhập khẩu & phân phối ICT</em><span>DGW · PET · Synnex FPT</span></div>
      <div class="rf-g"><em>Bán buôn & đại lý</em></div>
      <div class="rf-g"><em>Phân phối chuyên ngành</em><span>dược phẩm · hàng tiêu dùng</span></div></div></div>
    <div class="rf-col rf-c3">${RETL.map(s => node(s, 'rf-ret')).join('')}</div>
    <div class="rf-col rf-c4"><div class="rf-n rf-cons" data-k="cons" tabindex="0"><b>Người tiêu dùng</b><span>Cá nhân · Hộ gia đình</span></div></div>
    <svg class="rf-svg" aria-hidden="true"></svg>
  </div>
  <div class="rf-ch"><small>Kênh bán hàng</small><span>Cửa hàng truyền thống</span><span>Chuỗi bán lẻ hiện đại</span><span>Website / App doanh nghiệp</span><span title="Shopee · Lazada · TikTok Shop · Tiki">Sàn thương mại điện tử</span></div>
  <p class="rc-src">Nguồn: FinSuccess tổng hợp từ công bố doanh nghiệp. Sơ đồ minh họa luồng hàng hóa cấp ngành.</p>`;
  const map = host.querySelector('.rf-map'), svg = host.querySelector('.rf-svg');
  const N = k => map.querySelector(`[data-k="${k}"]`);
  let seenHook = null;
  const draw = () => {
    if (getComputedStyle(svg).display === 'none') { seenHook?.(); return; }
    const R = map.getBoundingClientRect(); if (!R.width) return;
    const box = k => { const r = N(k).getBoundingClientRect(); return {l: r.left - R.left, r: r.right - R.left, t: r.top - R.top, b: r.bottom - R.top, y: (r.top + r.bottom) / 2 - R.top}; };
    const D = box('dist'), C = box('cons');
    const curve = (x1, y1, x2, y2) => { const dx = Math.max(12, (x2 - x1) * .55); return `M${x1.toFixed(1)} ${y1.toFixed(1)}C${(x1 + dx).toFixed(1)} ${y1.toFixed(1)} ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
    const P = [];  // [id, stage, d]
    SUP.forEach(([k]) => { const b = box(k); P.push(['s-' + k, 0, curve(b.r + 2, b.y, D.l - 4, D.y)]); });
    RETL.forEach(([k]) => { const b = box(k); P.push(['d-' + k, 1, curve(D.r + 2, D.y, b.l - 4, b.y)]); P.push(['c-' + k, 2, curve(b.r + 2, b.y, C.l - 4, C.y)]); });
    // Luồng mua trực tiếp: dưới cột nguồn cung → chạy dưới khối phân phối → vào cạnh dưới cột bán lẻ (góc bo).
    const s4 = box('other'), r5 = box('rother'), yb = Math.max(s4.b, D.b, r5.b) + 16, x0 = (s4.l + s4.r) / 2, x1 = r5.l + 22, rr = 8;
    const by = `M${x0} ${s4.b + 2}V${yb - rr}Q${x0} ${yb} ${x0 + rr} ${yb}H${x1 - rr}Q${x1} ${yb} ${x1} ${yb - rr}V${r5.b + 5}`;
    svg.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`); svg.setAttribute('width', R.width); svg.setAttribute('height', R.height);
    svg.innerHTML = `<defs><marker id="rfA" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#A0A8BA"/></marker>
      <marker id="rfAa" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#5555B5"/></marker>
      <marker id="rfAb" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#9298AD"/></marker></defs>
      ${P.map(([id, st, d]) => `<path class="rf-p" data-p="${id}" style="--st:${st}" d="${d}" pathLength="1" marker-end="url(#rfA)"/><path class="rf-fl" data-p="${id}" style="--st:${st}" d="${d}" pathLength="1"/>`).join('')}
      <g class="rf-by"><path class="rf-byp" d="${by}" marker-end="url(#rfAb)"/><path class="rf-hit" d="${by}"><title>Nhà bán lẻ mua hàng trực tiếp từ nhà sản xuất hoặc thương hiệu, không thông qua nhà phân phối độc lập.</title></path>
      <text x="${(x0 + x1) / 2}" y="${yb - 5}" text-anchor="middle">Mua hàng trực tiếp</text></g>`;
  };
  // Hover: tập node + đường liên quan ở cấp nhóm ngành.
  const ALLS = SUP.map(s => s[0]), ALLR = RETL.map(r => r[0]);
  const relOf = k => {
    if (REL[k]) { const rs = REL[k]; return {n: [k, 'dist', ...rs, 'cons'], p: ['s-' + k, ...rs.flatMap(r => ['d-' + r, 'c-' + r])]}; }
    if (ALLR.includes(k)) { const ss = ALLS.filter(s => REL[s].includes(k)); return {n: [...ss, 'dist', k, 'cons'], p: [...ss.map(s => 's-' + s), 'd-' + k, 'c-' + k]}; }
    if (k === 'dist') return {n: [...ALLS, 'dist', ...ALLR], p: [...ALLS.map(s => 's-' + s), ...ALLR.map(r => 'd-' + r)]};
    if (k === 'cons') return {n: [...ALLR, 'cons'], p: ALLR.map(r => 'c-' + r)};
    return null;
  };
  const mark = rel => {
    map.classList.toggle('rf-on', !!rel);
    map.querySelectorAll('[data-k]').forEach(n => n.classList.toggle('act', !!rel && rel.n.includes(n.dataset.k)));
    svg.querySelectorAll('[data-p]').forEach(p => p.classList.toggle('act', !!rel && rel.p.includes(p.dataset.p)));
  };
  const pick = e => {
    const f = e.target.closest?.('[data-firm]');
    if (f) { const ks = FIRM[f.dataset.firm]; return mark({n: ks, p: []}); }
    const n = e.target.closest?.('[data-k]'); mark(n ? relOf(n.dataset.k) : null);
  };
  map.addEventListener('pointerover', pick); map.addEventListener('focusin', pick);
  map.addEventListener('pointerleave', () => mark(null)); map.addEventListener('focusout', () => mark(null));
  draw();
  if ('ResizeObserver' in window) { let w0 = 0, h0 = 0; new ResizeObserver(() => { const w = map.clientWidth, h = map.clientHeight; if (w && (Math.abs(w - w0) > 2 || Math.abs(h - h0) > 2)) { w0 = w; h0 = h; draw(); } seenHook?.(); }).observe(map); }
  // Xuất hiện một lần khi cuộn tới (≤ 800 ms); prefers-reduced-motion: CSS hiện tĩnh ngay.
  // Không dùng IntersectionObserver: khung bị dời DOM khi dựng tab nên IO không báo; kiểm vị trí khi cuộn/đổi cỡ, gỡ nghe sau lần đầu.
  const seen = () => { if (host.classList.contains('rf-in')) return true; const r = map.getBoundingClientRect();
    if (r.width && r.top < innerHeight * .85 && r.bottom > 0) { host.classList.add('rf-in'); draw(); removeEventListener('scroll', seen, true); return true; } return false; };
  addEventListener('scroll', seen, {capture: true, passive: true}); seenHook = seen; seen();
}

/* ============ Dữ liệu ============ */
let F, CQ, RP = {};  // gán trong go(): data/retail-financials.js nạp sau file này
const FROM = '2022Q1';
const per = () => (F?.periods || []);
const qLab = p => 'Q' + p.slice(5) + '/' + p.slice(2, 4);
const fv = (s, k) => F?.data?.[s]?.[k] || [];
const ttm = (a, i) => { let t = 0; for (let j = i - 3; j <= i; j++) { if (!fin(a[j])) return null; t += Math.abs(a[j]); } return t; };
function series(s, f) {  // f(i) → số hoặc null, theo kỳ RETAIL_FIN
  const P = per(), i0 = Math.max(0, P.indexOf(FROM));
  return {cats: P.slice(i0).map(qLab), vals: P.slice(i0).map((_, k) => { const v = f(s, i0 + k); return fin(v) ? v : null; })};
}
const M = {
  gm: (s, i) => { const r = fv(s, 'revenue')[i], g = fv(s, 'gross')[i]; return r > 0 && fin(g) ? g / r * 100 : null; },
  sell: (s, i) => { const r = fv(s, 'revenue')[i], x = fv(s, 'selling')[i]; return r > 0 && fin(x) ? Math.abs(x) / r * 100 : null; },
  rev: (s, i) => { const r = fv(s, 'revenue')[i]; return fin(r) ? r / 1000 : null; },
  inv: (s, i) => { const r = fv(s, 'inventory')[i]; return fin(r) ? r / 1000 : null; },
  dio: (s, i) => { const c = ttm(fv(s, 'cogs'), i), v = fv(s, 'inventory')[i]; return c && fin(v) ? v / c * 365 : null; },
  dso: (s, i) => { const r = ttm(fv(s, 'revenue'), i), v = fv(s, 'receivables')[i]; return r && fin(v) ? v / r * 365 : null; },
  dpo: (s, i) => { const c = ttm(fv(s, 'cogs'), i), v = fv(s, 'payables')[i]; return c && fin(v) ? v / c * 365 : null; },
};
M.ccc = (s, i) => { const a = M.dio(s, i), b = M.dso(s, i), c = M.dpo(s, i); return [a, b, c].every(fin) ? a + b - c : null; };
// VNM, SAB: COMPANY_QUARTERLY (quý dạng 'Q3/2026'), đổi nhãn cho khớp trục 'Q3/26'.
function cqSeries(sym, field, scale = 1) {
  const r = (CQ?.companies || []).find(c => c.symbol === sym); if (!r) return null;
  const qs = CQ.quarters, out = {};
  qs.forEach((q, i) => { const v = r[field]?.[i]; if (fin(v)) out['Q' + q[1] + '/' + q.slice(-2)] = v * scale; });
  return out;
}
function monthly(rec, from = '2022-01') {
  const m = {}; (rec || []).forEach(r => { if (r.date >= from && fin(r.value)) m[r.date.slice(0, 7)] = r.value; });
  return m;
}
const gser = k => (RP.gold?.series?.[k] || RP.commodity?.series?.[k])?.records;

/* ============ Chart SVG gọn (đường / cột nhóm), vẽ theo bề rộng thật ============ */
let seq = 0;
function chart(box, o) {
  const id = 'rc-c' + (++seq), el = document.createElement('div'); el.className = 'rc-chart'; el.id = id;
  el.innerHTML = `<div class="rc-ct">${esc(o.title)}</div><div class="rc-svg"></div><div class="rc-leg">${o.series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div><div class="rc-cs">Nguồn: ${esc(o.src)}</div>`;
  box.append(el);
  const svgBox = el.querySelector('.rc-svg');
  const draw = () => {
    const W = Math.max(280, Math.round(svgBox.clientWidth || 520)), H = 210, L = 40, R = 8, T = 10, B = 26;
    const cats = o.cats, all = o.series.flatMap(s => s.vals).filter(fin);
    if (!all.length) { svgBox.innerHTML = ''; return; }
    let lo = Math.min(...all), hi = Math.max(...all); if (o.zero !== false || o.kind === 'bar') lo = Math.min(0, lo);
    if (hi === lo) hi = lo + 1; const pad = (hi - lo) * .08; hi += pad; if (lo < 0 || o.zero === false) lo -= pad;
    const x = i => L + (W - L - R) * (cats.length === 1 ? .5 : (o.kind === 'bar' ? (i + .5) / cats.length : i / (cats.length - 1)));
    const y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const ticks = Array.from({length: 4}, (_, k) => lo + (hi - lo) * k / 3);
    let g = ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" class="rc-gl"/><text x="${L - 5}" y="${y(t) + 3}" text-anchor="end">${nf(t, o.digits ?? 0)}</text>`).join('');
    const step = Math.ceil(cats.length / Math.max(2, Math.floor((W - L) / 54)));
    g += cats.map((c, i) => i % step ? '' : `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(c)}</text>`).join('');
    if (o.kind === 'bar') {
      const bw = (W - L - R) / cats.length * .72 / o.series.length;
      o.series.forEach((s, k) => s.vals.forEach((v, i) => { if (!fin(v)) return; const x0 = x(i) - bw * o.series.length / 2 + k * bw;
        g += `<rect x="${x0}" y="${Math.min(y(v), y(0))}" width="${Math.max(1, bw - 1)}" height="${Math.abs(y(v) - y(0))}" fill="${s.color}"><title>${esc(s.name)} · ${esc(cats[i])}: ${nf(v, o.digits ?? 1)} ${esc(o.unit)}</title></rect>`; }));
    } else {
      o.series.forEach(s => {
        let d = '', on = false;
        s.vals.forEach((v, i) => { if (!fin(v)) { on = false; return; } d += (on ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); on = true; });
        g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2"/>`;
        s.vals.forEach((v, i) => { if (fin(v)) g += `<circle cx="${x(i)}" cy="${y(v)}" r="6" fill="transparent"><title>${esc(s.name)} · ${esc(cats[i])}: ${nf(v, o.digits ?? 1)} ${esc(o.unit)}</title></circle>`; });
      });
    }
    svgBox.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(o.title)}">${g}</svg>`;
  };
  draw();
  if ('ResizeObserver' in window) { let w0 = 0; new ResizeObserver(() => { const w = svgBox.clientWidth; if (w && Math.abs(w - w0) > 6) { w0 = w; draw(); } }).observe(svgBox); }
}
// Ghép nhiều chuỗi theo khóa kỳ (quý hoặc tháng) về một trục chung.
function merge(maps) {
  const keys = [...new Set(maps.flatMap(m => Object.keys(m)))].sort((a, b) => {
    const k = s => s.includes('/') && s[0] === 'Q' ? s.slice(-2) + s[1] : s; return k(a) < k(b) ? -1 : 1; });
  return {cats: keys, vals: maps.map(m => keys.map(k => fin(m[k]) ? m[k] : null))};
}
const finMap = (s, f) => { const r = series(s, f), m = {}; r.cats.forEach((c, i) => { if (fin(r.vals[i])) m[c] = r.vals[i]; }); return m; };
const SRC_FIN = 'WiData · BCTC hợp nhất quý; FinSuccess tính';
function finChart(box, title, unit, syms, f, o = {}) {
  const maps = syms.map(([s]) => finMap(s, f)); if (!maps.some(m => Object.keys(m).length)) return false;
  const m = merge(maps);
  chart(box, {title: title + ' (' + unit + ')', unit, cats: m.cats, series: syms.map(([s, c, nm], k) => ({name: nm || s, color: c, vals: m.vals[k]})), src: o.src || SRC_FIN, digits: o.digits ?? 1, kind: o.kind, zero: o.zero});
  return true;
}
const last = (s, f) => { const P = per(); for (let i = P.length - 1; i >= 0; i--) { const v = f(s, i); if (fin(v)) return [v, qLab(P[i])]; } return null; };
const kv = (lab, s, f, unit, d = 1) => { const r = last(s, f); return r ? `<li><span>${esc(lab)}</span><b>${nf(r[0], d)}${unit}</b><small>${esc(s)} · ${r[1]}</small></li>` : `<li><span>${esc(lab)}</span></li>`; };

/* ============ 02 Mô hình kinh doanh ============ */
const RET = [['MWG', C.navy], ['FRT', C.teal]];
const MODELS = [
  {k: 'retail', t: 'Chuỗi bán lẻ', firms: 'MWG · FRT · WinCommerce', stages: [
    {t: 'Mua hàng', kpi: () => kv('Biên gộp', 'MWG', M.gm, '%') + kv('Biên gộp', 'FRT', M.gm, '%'),
     draw: b => finChart(b, 'Biên lợi nhuận gộp', '%', RET, M.gm, {zero: false})},
    {t: 'Tồn kho & logistics', kpi: () => kv('Số ngày tồn kho', 'MWG', M.dio, ' ngày', 0) + kv('Số ngày tồn kho', 'FRT', M.dio, ' ngày', 0),
     draw: b => { finChart(b, 'Số ngày tồn kho', 'ngày', RET, M.dio, {digits: 0}); finChart(b, 'Hàng tồn kho cuối quý', 'nghìn tỷ đồng', RET, M.inv, {kind: 'bar'}); }},
    {t: 'Vận hành cửa hàng', kpi: () => kv('Chi phí bán hàng / doanh thu', 'MWG', M.sell, '%') + kv('Chi phí bán hàng / doanh thu', 'FRT', M.sell, '%'),
     draw: b => finChart(b, 'Chi phí bán hàng trên doanh thu', '%', RET, M.sell, {zero: false})},
    {t: 'Bán hàng', kpi: () => kv('Doanh thu quý', 'MWG', M.rev, ' nghìn tỷ') + kv('Doanh thu quý', 'FRT', M.rev, ' nghìn tỷ'),
     draw: b => finChart(b, 'Doanh thu thuần theo quý', 'nghìn tỷ đồng', RET, M.rev, {kind: 'bar'})},
  ]},
  {k: 'dist', t: 'Phân phối', firms: 'DGW · PET', stages: [
    {t: 'Nhập hàng', kpi: () => kv('Biên gộp', 'DGW', M.gm, '%'), draw: b => finChart(b, 'Biên lợi nhuận gộp DGW', '%', [['DGW', C.teal]], M.gm, {zero: false})},
    {t: 'Kho vận', kpi: () => kv('Số ngày tồn kho', 'DGW', M.dio, ' ngày', 0),
     draw: b => finChart(b, 'Số ngày tồn kho DGW', 'ngày', [['DGW', C.teal]], M.dio, {digits: 0})},
    {t: 'Phân phối B2B', kpi: () => kv('Doanh thu quý', 'DGW', M.rev, ' nghìn tỷ'),
     draw: b => finChart(b, 'Doanh thu thuần DGW theo quý', 'nghìn tỷ đồng', [['DGW', C.teal]], M.rev, {kind: 'bar'})},
    {t: 'Thu tiền', kpi: () => kv('Số ngày phải thu', 'DGW', M.dso, ' ngày', 0) + kv('Chu kỳ tiền mặt', 'DGW', M.ccc, ' ngày', 0),
     draw: b => { const m = merge([finMap('DGW', M.dso), finMap('DGW', M.dpo), finMap('DGW', M.dio)]);
       chart(b, {title: 'Tồn kho, phải thu, phải trả DGW (ngày)', unit: 'ngày', digits: 0, cats: m.cats, src: SRC_FIN,
         series: [{name: 'Số ngày tồn kho', color: C.navy, vals: m.vals[2]}, {name: 'Số ngày phải thu', color: C.teal, vals: m.vals[0]}, {name: 'Số ngày phải trả', color: C.grey, vals: m.vals[1]}]});
       finChart(b, 'Chu kỳ chuyển đổi tiền mặt DGW', 'ngày', [['DGW', C.plum, 'Tồn kho + phải thu − phải trả']], M.ccc, {digits: 0}); }},
  ]},
  {k: 'gold', t: 'Trang sức', firms: 'PNJ · DOJI · SJC', stages: [
    {t: 'Nguyên liệu', kpi: () => { const r = gser('gold_sjc')?.at(-1); return r ? `<li><span>Giá vàng miếng SJC</span><b>${nf(r.value / 1000, 1)} triệu/lượng</b><small>${r.date.slice(5, 7)}/${r.date.slice(0, 4)}</small></li>` : ''; },
     draw: b => { const a = monthly(gser('gold_sjc')), c = monthly(gser('gold_ring')); if (!Object.keys(a).length) return;
       const m = merge([a, c]); chart(b, {title: 'Giá vàng trong nước (triệu đồng/lượng)', unit: 'triệu/lượng', digits: 0, zero: false, cats: m.cats.map(k => k.slice(5) + '/' + k.slice(2, 4)), src: 'WiData (giá bán ra cuối tháng)',
         series: [{name: 'Vàng miếng SJC', color: C.gold, vals: m.vals[0].map(v => fin(v) ? v / 1000 : null)}, {name: 'Vàng nhẫn', color: C.grey, vals: m.vals[1].map(v => fin(v) ? v / 1000 : null)}]}); }},
    {t: 'Chế tác'},
    {t: 'Phân phối', kpi: () => kv('Hàng tồn kho', 'PNJ', M.inv, ' nghìn tỷ') + kv('Số ngày tồn kho', 'PNJ', M.dio, ' ngày', 0),
     draw: b => { finChart(b, 'Hàng tồn kho PNJ cuối quý', 'nghìn tỷ đồng', [['PNJ', C.gold]], M.inv, {kind: 'bar'}); finChart(b, 'Số ngày tồn kho PNJ', 'ngày', [['PNJ', C.gold]], M.dio, {digits: 0}); }},
    {t: 'Bán lẻ', kpi: () => kv('Doanh thu quý', 'PNJ', M.rev, ' nghìn tỷ') + kv('Biên gộp', 'PNJ', M.gm, '%'),
     draw: b => { finChart(b, 'Doanh thu thuần PNJ theo quý', 'nghìn tỷ đồng', [['PNJ', C.gold]], M.rev, {kind: 'bar'}); finChart(b, 'Biên lợi nhuận gộp PNJ', '%', [['PNJ', C.gold]], M.gm, {zero: false}); }},
  ]},
  {k: 'fmcg', t: 'Sản xuất FMCG', firms: 'MCH · VNM · KDC · QNS · SAB', stages: [
    {t: 'Nguyên liệu', pills: [['Sữa', [['wmp', 'Sữa bột nguyên kem WMP'], ['smp', 'Sữa bột gầy SMP']], 'VNM'], ['Dầu ăn', [['palm_oil', 'Dầu cọ']], 'KDC'], ['Đường', [['sugar', 'Đường thô']], 'QNS · KDC']],
     draw: (b, pill) => { const [lab, ks] = pill; const maps = ks.map(([k]) => monthly(gser(k))); if (!maps.some(m => Object.keys(m).length)) return;
       const m = merge(maps); const unit = (RP.commodity?.series?.[ks[0][0]]?.unit) || 'USD/tấn';
       chart(b, {title: 'Giá nguyên liệu ' + lab.toLowerCase() + ' (' + unit + ')', unit, digits: 0, zero: false, cats: m.cats.map(k => k.slice(5) + '/' + k.slice(2, 4)), src: 'WiData; FAO, ICE, IMF',
         series: ks.map(([, n], i) => ({name: n, color: [C.plum, C.grey][i], vals: m.vals[i]}))}); }},
    {t: 'Sản xuất', kpi: () => kv('Biên gộp', 'KDC', M.gm, '%'),
     draw: b => { const m = merge([cqSeries('VNM', 'gross_margin') || {}, cqSeries('SAB', 'gross_margin') || {}, finMap('KDC', M.gm)]);
       chart(b, {title: 'Biên lợi nhuận gộp (%)', unit: '%', digits: 0, zero: false, cats: m.cats, src: 'WiData · BCTC hợp nhất quý',
         series: [{name: 'VNM', color: C.navy, vals: m.vals[0]}, {name: 'SAB', color: C.teal, vals: m.vals[1]}, {name: 'KDC', color: C.plum, vals: m.vals[2]}]}); }},
    {t: 'Phân phối', kpi: () => kv('Chi phí bán hàng / doanh thu', 'KDC', M.sell, '%'),
     draw: b => finChart(b, 'Chi phí bán hàng trên doanh thu KDC', '%', [['KDC', C.plum]], M.sell, {zero: false})},
    {t: 'Tiêu thụ', draw: b => { const m = merge([cqSeries('VNM', 'revenue', 1e-3) || {}, cqSeries('SAB', 'revenue', 1e-3) || {}, finMap('KDC', M.rev)]);
       chart(b, {title: 'Doanh thu thuần theo quý (nghìn tỷ đồng)', unit: 'nghìn tỷ', kind: 'bar', cats: m.cats, src: 'WiData · BCTC hợp nhất quý',
         series: [{name: 'VNM', color: C.navy, vals: m.vals[0]}, {name: 'SAB', color: C.teal, vals: m.vals[1]}, {name: 'KDC', color: C.plum, vals: m.vals[2]}]}); }},
  ]},
];

function econ(host) {
  host.className = 'rc rc-econ cl-wide-src';
  let mi = 0, si = 0, pi = 0;
  const render = () => {
    const md = MODELS[mi]; const st = md.stages[si];
    // 03/12/2026: không dựng lại cả khối (trước đây innerHTML cả host làm trang co lại giữa chừng → trình duyệt kéo vị trí cuộn lên).
    // Chỉ thay phần dưới thanh tab, giữ chiều cao cũ trong lúc vẽ và trả lại đúng vị trí cuộn.
    if (!host.firstElementChild) host.innerHTML = `<div class="rc-tabs">${MODELS.map((m, i) => `<button type="button" aria-pressed="false" data-m="${i}">${esc(m.t)}</button>`).join('')}</div><div class="rc-body"></div>`;
    host.querySelectorAll('[data-m]').forEach((b, i) => b.setAttribute('aria-pressed', String(i === mi)));
    const body = host.querySelector('.rc-body'), y = scrollY;
    body.style.minHeight = body.offsetHeight + 'px';
    body.innerHTML = `<ol class="rc-flow">${md.stages.map((s, i) => `<li><button type="button" data-s="${i}" class="${i === si ? 'on' : ''}${s.draw ? '' : ' nodata'}"${s.draw ? '' : ' disabled'}><b>${esc(s.t)}</b>${s.kpi ? `<ul>${s.kpi()}</ul>` : ''}</button></li>`).join('')}</ol>
      ${st.pills ? `<div class="rc-pills">${st.pills.map((p, i) => `<button type="button" data-p="${i}" class="${i === pi ? 'on' : ''}">${esc(p[0])} <small>${esc(p[2])}</small></button>`).join('')}</div>` : ''}
      <div class="rc-charts"></div>
      <p class="rc-firms"><small>Doanh nghiệp</small>${esc(md.firms)}</p>`;
    const box = body.querySelector('.rc-charts');
    if (st.draw) st.draw(box, st.pills?.[pi]);
    box.classList.toggle('one', box.children.length === 1);
    const keep = () => { if (Math.abs(scrollY - y) > 1) scrollTo({top: y, behavior: 'instant'}); };
    keep(); requestAnimationFrame(() => { body.style.minHeight = ''; keep(); });
  };
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !host.contains(b)) return;
    if (b.dataset.m) { mi = +b.dataset.m; si = MODELS[mi].stages.findIndex(s => s.draw); pi = 0; }
    else if (b.dataset.s) { si = +b.dataset.s; pi = 0; }
    else if (b.dataset.p) pi = +b.dataset.p; else return;
    e.preventDefault(); e.stopPropagation();
    const sel = b.dataset.m ? `[data-m="${b.dataset.m}"]` : b.dataset.s ? `[data-s="${b.dataset.s}"]` : `[data-p="${b.dataset.p}"]`;
    render();
    host.querySelector(sel)?.focus({preventScroll: true});
  });
  render();
}

const go = () => { const a = $('blTypeChain'), b = $('blEcon'); if (!a || !b) return false;
  F = window.RETAIL_FIN; CQ = window.COMPANY_QUARTERLY; RP = window.RETAIL_PUBLIC?.blocks || {}; structure(a); econ(b); return true; };
document.addEventListener('DOMContentLoaded', go, {once: true});  // sau mọi script defer (dữ liệu đã nạp)
})();
