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

/* ============ 01 Cấu trúc ngành ============ */
function structure(host) {
  const n = (t, l, tag) => `<div class="rc-n"><b>${esc(t)}</b>${l ? `<span>${l}</span>` : ''}${tag ? `<em>${esc(tag)}</em>` : ''}</div>`;
  host.className = 'rc rc-map cl-wide-src';
  host.setAttribute('role', 'figure');
  host.setAttribute('aria-label', 'Cấu trúc ngành bán lẻ: nguồn cung, phân phối, bán lẻ, người tiêu dùng');
  host.innerHTML = `
  <div class="rc-cols">
    <section class="rc-col rc-sup"><h4>Nguồn cung</h4>
      ${n('Công nghệ & điện máy', 'Apple · Samsung · LG')}
      ${n('Hàng tiêu dùng', 'MCH · VNM · KDC · QNS · SAB', 'MSN: MCH sản xuất → WinCommerce bán lẻ')}
      ${n('Dược phẩm', 'DHG · IMP · DBD')}
      ${n('Vàng, đá quý & hàng khác', 'vàng nguyên liệu · đá quý · thời trang')}
    </section>
    <div class="rc-link" aria-hidden="true"><i></i></div>
    <section class="rc-col rc-dis"><h4>Phân phối</h4>
      <div class="rc-n rc-big">
        <b>Nhà phân phối & bán buôn</b>
        <ul><li>Nhập khẩu</li><li>Phân phối ICT <span>DGW · PET · Synnex FPT</span></li><li>Bán buôn & đại lý</li><li>Phân phối chuyên ngành <span>dược · hàng tiêu dùng</span></li></ul>
      </div>
      <div class="rc-n rc-craft"><b>Chế tác trang sức</b><span>PNJ tự chế tác trước khi bán lẻ</span></div>
    </section>
    <div class="rc-link" aria-hidden="true"><i></i></div>
    <section class="rc-col rc-ret"><h4>Bán lẻ</h4>
      ${n('ICT & điện máy', 'MWG · FRT')}
      ${n('Thực phẩm & bách hóa', 'Bách Hóa Xanh · WinCommerce · Co.opmart')}
      ${n('Dược phẩm', 'Long Châu · Pharmacity · An Khang')}
      ${n('Vàng & trang sức', 'PNJ · DOJI · SJC')}
      ${n('Bán lẻ chuyên ngành khác', 'Con Cưng · Uniqlo · Zara')}
    </section>
  </div>
  <div class="rc-direct"><span>Mua hàng trực tiếp từ nhà sản xuất, không qua nhà phân phối độc lập</span></div>
  <div class="rc-foot">
    <div class="rc-ch"><small>Kênh bán</small><span>Cửa hàng truyền thống</span><span>Chuỗi hiện đại</span><span>Website / App</span><span>Sàn TMĐT <i>Shopee · Lazada · TikTok Shop · Tiki</i></span></div>
    <div class="rc-cons"><b>Người tiêu dùng</b><span>cá nhân, hộ gia đình</span></div>
  </div>
  <p class="rc-src">Nguồn: FinSuccess tổng hợp từ công bố doanh nghiệp. Sơ đồ cấp ngành, tên doanh nghiệp là đại diện; mũi tên không thể hiện quy mô luồng hàng.</p>`;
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
    host.innerHTML = `<div class="rc-tabs" role="tablist">${MODELS.map((m, i) => `<button type="button" role="tab" aria-selected="${i === mi}" data-m="${i}">${esc(m.t)}</button>`).join('')}</div>
      <ol class="rc-flow">${md.stages.map((s, i) => `<li><button type="button" data-s="${i}" class="${i === si ? 'on' : ''}${s.draw ? '' : ' nodata'}"${s.draw ? '' : ' disabled'}><b>${esc(s.t)}</b>${s.kpi ? `<ul>${s.kpi()}</ul>` : ''}</button></li>`).join('')}</ol>
      ${st.pills ? `<div class="rc-pills">${st.pills.map((p, i) => `<button type="button" data-p="${i}" class="${i === pi ? 'on' : ''}">${esc(p[0])} <small>${esc(p[2])}</small></button>`).join('')}</div>` : ''}
      <div class="rc-charts"></div>
      <p class="rc-firms"><small>Doanh nghiệp</small>${esc(md.firms)}</p>`;
    const box = host.querySelector('.rc-charts');
    if (st.draw) st.draw(box, st.pills?.[pi]);
    box.classList.toggle('one', box.children.length === 1);
  };
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !host.contains(b)) return;
    if (b.dataset.m) { mi = +b.dataset.m; si = MODELS[mi].stages.findIndex(s => s.draw); pi = 0; }
    else if (b.dataset.s) { si = +b.dataset.s; pi = 0; }
    else if (b.dataset.p) pi = +b.dataset.p; else return;
    render();
  });
  render();
}

const go = () => { const a = $('blTypeChain'), b = $('blEcon'); if (!a || !b) return false;
  F = window.RETAIL_FIN; CQ = window.COMPANY_QUARTERLY; RP = window.RETAIL_PUBLIC?.blocks || {}; structure(a); econ(b); return true; };
document.addEventListener('DOMContentLoaded', go, {once: true});  // sau mọi script defer (dữ liệu đã nạp)
})();
