/* Ô tô – Xe máy · Bức tranh ngành › 01 Ô tô: dữ liệu ngành cho phân tích buy-side (02/12/2026).
   Dữ liệu: window.AUTO_SALES (scripts/build_auto_sales.py) + window.AUTO_FIN (BCTC quý) + window.AUTO_MODEL (BCTC năm).
   Chỉ trình bày số liệu: không nhận định, không dự báo. Thiếu số là để trống (null), không nội suy, không tính 0.
   - Doanh số VAMA báo chí dẫn có 3 đoạn định nghĩa (2015–2016 · 2017–03/2025 · từ 04/2025); YoY không nối qua ranh giới.
   - "Doanh số công bố tổng hợp" = VAMA công bố + Hyundai Thành Công + VinFast (hai hãng công bố riêng, ngoài VAMA);
     chỉ cộng khi đủ cả ba nguồn trong tháng.
   - Theo hãng: báo cáo chi tiết của VAMA (thành viên) + Hyundai + VinFast; tỷ trọng là trong tập hãng có số, không phải thị phần toàn thị trường.
   Dựng: AutoSales.mount() gọi từ cấu hình (auto-config.js) khi khung tab đã có thẻ; mỗi chart dựng một lần, đổi bộ chọn thì vẽ lại. */
(() => {
'use strict';
const D = window.AUTO_SALES;
if (!D || document.body.dataset.pkg !== 'auto') return;
const FIN = window.AUTO_FIN, AM = window.AUTO_MODEL || {};
const C = {navy: '#1F2677', blue: '#2938A8', teal: '#23868a', mint: '#59C5C8', green: '#27af95', red: '#d1583f', gold: '#c29100', grey: '#8d96a8', plum: '#861C52', sky: '#6f8fd8'};
const BRAND_C = {VinFast: '#23868a', Toyota: '#1F2677', Honda: '#d1583f', Hyundai: '#6f8fd8', Ford: '#2f6fb0', Mitsubishi: '#c29100', Kia: '#861C52', Mazda: '#8a5a2b', Isuzu: '#4f6d3a',
  Suzuki: '#59C5C8', 'THACO Truck': '#7a7f8c', Lexus: '#3b3b58', Peugeot: '#b07aa1', Hino: '#9c755f', 'THACO Bus': '#a0a7b4', 'BMW & Mini': '#5b6b9a', 'Khác': '#c5cad5'};
const MAIN = ['VinFast', 'Toyota', 'Hyundai', 'Mitsubishi', 'Ford', 'Kia', 'Honda', 'Mazda', 'Isuzu', 'Suzuki'];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '–';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '–';
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const link = (t, u) => u && /^https?:/.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);

/* ---------------- Thời gian ---------------- */
const mAdd = (p, k) => { let [y, m] = p.split('-').map(Number); m += k; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return `${y}-${String(m).padStart(2, '0')}`; };
const mRange = (a, b) => { const out = []; for (let p = a; p <= b; p = mAdd(p, 1)) out.push(p); return out; };
const lab = (p, f = 'M') => f === 'M' ? 'T' + Number(p.slice(5)) + '/' + p.slice(2, 4) : p;
const qOf = p => `Q${Math.ceil(Number(p.slice(5)) / 3)}/${p.slice(0, 4)}`;
const SEG = p => p < '2017-01' ? 'A' : p < '2025-04' ? 'B' : 'C';
const lastOf = o => Object.keys(o || {}).sort().at(-1);
const V = D.vama.reported, HY = D.hyundai.total, VF = D.vinfast.month;
const LAST = lastOf(V);
const S = {range: 5};   // khung thời gian chung (năm); 0 = tất cả
const startOf = (first) => S.range ? [first, mAdd(LAST, -S.range * 12 + 1)].sort().at(-1) : first;

// Gộp chuỗi tháng theo kỳ: Q cần đủ 3 tháng, A đủ 12 tháng; năm đang dở ghi "nT/yyyy" (lũy kế từ T1 nếu đủ tháng).
function agg(series, f, months, ok = () => true) {
  if (f === 'M') return months.map(p => ({k: p, l: lab(p), v: fin(series[p]) && ok(p) ? series[p] : null, ms: [p]}));
  const g = new Map();
  months.forEach(p => { const k = f === 'Q' ? qOf(p) : p.slice(0, 4); if (!g.has(k)) g.set(k, []); g.get(k).push(p); });
  return [...g].map(([k, ms]) => {
    const need = f === 'Q' ? 3 : 12, full = ms.length === need, vs = ms.map(p => fin(series[p]) && ok(p) ? series[p] : null);
    const v = vs.every(fin) ? vs.reduce((a, b) => a + b, 0) : null;
    const l = f === 'A' && !full ? `${ms.length}T/${k}` : k;
    return {k, l, v: (full || f === 'A') ? v : null, ms, partial: !full};
  });
}
// YoY của tổng nhiều thành phần trên kỳ: hợp lệ khi mọi thành phần có số ở cả hai kỳ và cùng đoạn định nghĩa VAMA.
function yoyOf(parts, ms) {
  let cur = 0, prev = 0;
  for (const p of ms) {
    const q = mAdd(p, -12);
    for (const s of parts) {
      if (!fin(s.d[p]) || !fin(s.d[q])) return null;
      if (s.seg && SEG(p) !== SEG(q)) return null;
      cur += s.d[p]; prev += s.d[q];
    }
  }
  return prev > 0 ? (cur / prev - 1) * 100 : null;
}

/* ---------------- Khung thẻ, nguồn, bảng ---------------- */
const charts = {};
function frame(id, opt = {}) {
  const host = document.getElementById(id); if (!host) return null;
  host.innerHTML = ''; host.classList.add('as-host');
  // Chart chính trải cả hàng (đề bài: 01, 04, 05, 08, 13): compact-layout.js nhận .cl-wide-src là khối rộng.
  if (['asHero', 'asWaterfall', 'asShare', 'asSupply', 'asCoGrowth'].includes(id)) host.classList.add('cl-wide-src');
  const ctl = make('div', 'as-ctl'), body = make('div', 'as-body'), tbl = make('div', 'as-tbl'); tbl.hidden = true;
  host.append(ctl, body, tbl);
  const card = host.closest('.card');
  if (card && opt.src && !card.querySelector(':scope > .pw-src.as-src')) card.append(make('div', 'pw-src as-src', 'Nguồn: ' + opt.src));
  if (card) card.dataset.refreshStatus = 'loaded';
  return {host, ctl, body, tbl};
}
function seg(ctl, key, opts, cur, fn) {
  const g = make('div', 'as-seg'); g.dataset.k = key;
  g.innerHTML = opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === cur}">${esc(l)}</button>`).join('');
  g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); fn(b.dataset.v); });
  ctl.append(g); return g;
}
function tableBtn(f, rowsFn) {
  const b = make('button', 'as-tbtn', 'Bảng'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => { const on = f.tbl.hidden; f.tbl.hidden = !on; b.setAttribute('aria-pressed', String(on)); if (on) f.tbl.innerHTML = rowsFn(); });
  f.ctl.append(b); f.refreshTable = () => { if (!f.tbl.hidden) f.tbl.innerHTML = rowsFn(); };
}
const tableHtml = (head, rows) => `<div class="tablewrap"><table class="as-table"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function canvas(f, h = 300) { const w = make('div', 'as-cv'); w.style.height = h + 'px'; const c = make('canvas'); w.append(c); f.body.append(w); return c; }
function draw(key, cv, cfg) { charts[key]?.destroy(); charts[key] = new Chart(cv, cfg); return charts[key]; }
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const baseOpts = (o = {}) => ({responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false},
  plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {callbacks: {}}}, ...o});
// Vạch dọc đánh dấu ngắt phạm vi số liệu và đường 0.
const breakPlugin = labs => ({id: 'asBreak', afterDraw(ch) {
  const {ctx, chartArea: a, scales: {x}} = ch; if (!x) return;
  ctx.save(); ctx.strokeStyle = '#9aa3b5'; ctx.setLineDash([4, 3]); ctx.font = '10px Inter, sans-serif'; ctx.fillStyle = '#7a8496';
  labs.forEach(([l, t]) => { const i = ch.data.labels.indexOf(l); if (i < 0) return; const px = x.getPixelForValue(i) - (x.width / ch.data.labels.length) / 2;
    ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke(); ctx.fillText(t, px + 3, a.top + 10); });
  ctx.restore(); }});
const zeroPlugin = {id: 'asZero', afterDraw(ch) { const y = ch.scales.y || ch.scales.yp; if (!y || y.min > 0 || y.max < 0) return; const {ctx, chartArea: a} = ch; const py = y.getPixelForValue(0); ctx.save(); ctx.strokeStyle = '#8d96a8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.left, py); ctx.lineTo(a.right, py); ctx.stroke(); ctx.restore(); }};
// Trục % theo phân vị 2–98 để vài điểm cực đoan (vd so với đáy giãn cách 08/2021) không đè cả chart; số thật vẫn ở tooltip và Bảng.
const pctRange = vals => { const v = vals.filter(fin).sort((a, b) => a - b); if (v.length < 8) return {}; const q = p => v[Math.min(v.length - 1, Math.max(0, Math.round(p * (v.length - 1))))]; const lo = q(0.02), hi = q(0.98), pad = (hi - lo) * 0.08; return {min: Math.floor((Math.min(lo, 0) - pad) / 10) * 10, max: Math.ceil((hi + pad) / 10) * 10}; };
const breaksFor = (rows, f) => (D.breaks || []).map(b => { const r = rows.find(x => x.ms.includes(b.period)); return r ? [r.l, b.period === '2025-04' ? 'đổi phạm vi VAMA' : 'đổi phạm vi'] : null; }).filter(Boolean);

/* =============== Ô số đầu tab =============== */
function combinedAt(p) { return [V[p], HY[p], VF[p]].every(fin) ? V[p] + HY[p] + VF[p] : null; }
function kpis() {
  const box = make('section', 'grid kpis pp-kpis as-kpis');
  const tile = (label, val, unit, delta, sub, spark, color = C.navy) => {
    const t = make('div', 'kpi as-kpi'); const sv = spark.filter(fin), mx = Math.max(...sv, 0), mn = Math.min(...sv, 0);
    const pts = spark.map((v, i) => fin(v) ? `${(i / Math.max(spark.length - 1, 1) * 100).toFixed(1)},${(28 - (v - mn) / ((mx - mn) || 1) * 26).toFixed(1)}` : null);
    let path = '', pen = false; pts.forEach(q => { if (!q) { pen = false; return; } path += (pen ? 'L' : 'M') + q; pen = true; });
    t.innerHTML = `<div class="label">${esc(label)}</div><div class="value">${val}<span class="unit">${esc(unit)}</span></div><div class="delta">${delta}</div><div class="sub">${esc(sub)}</div>${sv.length > 1 ? `<svg class="as-spark" viewBox="0 0 100 30" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="${color}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>` : ''}`;
    box.append(t);
  };
  const last12 = (fn, end) => mRange(mAdd(end, -11), end).map(fn);
  // 1. Doanh số công bố tổng hợp (tháng mới nhất đủ 3 nguồn).
  const cm = mRange('2025-04', LAST).filter(p => fin(combinedAt(p))).at(-1);
  if (cm) {
    const y = fin(combinedAt(mAdd(cm, -12))) && SEG(cm) === SEG(mAdd(cm, -12)) ? (combinedAt(cm) / combinedAt(mAdd(cm, -12)) - 1) * 100 : null;
    tile('Doanh số công bố tổng hợp', nf(combinedAt(cm)), ' xe', y != null ? sg(y) + '% so cùng kỳ' : 'VAMA + Hyundai + VinFast', `${lab(cm)} · VAMA ${nf(V[cm])} · Hyundai ${nf(HY[cm])} · VinFast ${nf(VF[cm])}`, last12(combinedAt, cm), C.navy);
    // 2. Lũy kế năm (cùng phạm vi, đủ tháng từ T1).
    const y0 = cm.slice(0, 4) + '-01', ms = mRange(y0, cm), all = ms.every(p => fin(combinedAt(p)));
    if (all) { const v = ms.reduce((a, p) => a + combinedAt(p), 0), pv = ms.every(p => fin(combinedAt(mAdd(p, -12))) && SEG(p) === SEG(mAdd(p, -12))) ? ms.reduce((a, p) => a + combinedAt(mAdd(p, -12)), 0) : null;
      tile('Lũy kế năm, công bố tổng hợp', nf(v), ' xe', pv ? sg((v / pv - 1) * 100) + '% so cùng kỳ' : '', `${ms.length}T/${cm.slice(0, 4)}`, ms.map(combinedAt), C.blue); }
    else {
      const vm = mRange(y0, LAST).filter(p => fin(V[p]));
      const v = vm.reduce((a, p) => a + V[p], 0);
      tile('Lũy kế năm, VAMA công bố', nf(v), ' xe', '', `${vm.length} tháng có số · ${y0.slice(0, 4)}`, vm.map(p => V[p]), C.blue);
    }
  }
  // 3. Sản xuất nội địa (NSO).
  const P = D.production, pl = lastOf(P);
  if (pl) tile('Ô tô sản xuất trong nước', nf(P[pl], 1), ' nghìn chiếc', fin(P[mAdd(pl, -12)]) ? sg((P[pl] / P[mAdd(pl, -12)] - 1) * 100) + '% so cùng kỳ' : '', lab(pl) + ' · Cục Thống kê', last12(p => P[p], pl), C.teal);
  // 4. Nhập khẩu nguyên chiếc (xe).
  const IU = D.imports.units, il = lastOf(IU);
  if (il) tile('Ô tô nhập khẩu nguyên chiếc', nf(IU[il]), ' chiếc', fin(IU[mAdd(il, -12)]) ? sg((IU[il] / IU[mAdd(il, -12)] - 1) * 100) + '% so cùng kỳ' : '', lab(il) + ' · Hải quan', last12(p => IU[p], il), C.gold);
  // 5. Tỷ trọng thuần điện (VinFast) trong tập hãng có số theo hãng.
  const bs = brandSum(), bl = Object.keys(bs).filter(p => fin(VF[p])).sort().at(-1);
  if (bl) { const sh = p => fin(bs[p]) && fin(VF[p]) ? VF[p] / bs[p] * 100 : null, pv = sh(mAdd(bl, -12));
    tile('Tỷ trọng xe thuần điện', nf(sh(bl), 1), '%', pv != null ? sg(sh(bl) - pv) + ' điểm % so cùng kỳ' : '', `${lab(bl)} · VinFast / tập hãng có số`, last12(sh, bl), C.teal); }
  // 6. Tỷ trọng CBU trong doanh số VAMA có phân loại nguồn gốc.
  const ck = D.vama.ckd, cb = D.vama.cbu, sh = p => fin(ck[p]) && fin(cb[p]) ? cb[p] / (ck[p] + cb[p]) * 100 : null, ol = Object.keys(cb).filter(p => fin(sh(p))).sort().at(-1);
  if (ol) { const pv = sh(mAdd(ol, -12)) != null && SEG(ol) === SEG(mAdd(ol, -12)) ? sh(mAdd(ol, -12)) : null;
    tile('Tỷ trọng xe nhập khẩu (CBU)', nf(sh(ol), 1), '%', pv != null ? sg(sh(ol) - pv) + ' điểm % so cùng kỳ' : '', `${lab(ol)} · trong doanh số VAMA`, last12(sh, ol), C.gold); }
  // Khung thời gian chung.
  const rg = make('div', 'as-range'); rg.innerHTML = '<span>Khung thời gian</span>';
  seg(rg, 'range', [['3', '3 năm'], ['5', '5 năm'], ['8', '8 năm'], ['10', '10 năm'], ['0', 'Tất cả']], String(S.range), v => { S.range = Number(v); redrawTime(); });
  const wrap = make('div', 'as-top'); wrap.append(box, rg);
  return wrap;
}

/* =============== Hãng: dữ liệu theo tháng =============== */
function brandTable() {
  // brand -> period -> units; Hyundai, VinFast từ nguồn riêng; chỉ tháng có dữ liệu hãng VAMA.
  const out = {}; const B = D.brands.data;
  const ps = new Set(); Object.values(B).forEach(o => Object.keys(o).forEach(p => ps.add(p)));
  Object.entries(B).forEach(([b, o]) => { out[b] = {...o}; });
  out.Hyundai = {}; out.VinFast = {};
  ps.forEach(p => { if (fin(HY[p])) out.Hyundai[p] = HY[p]; if (fin(VF[p])) out.VinFast[p] = VF[p]; });
  return {T: out, periods: [...ps].sort()};
}
const BT = brandTable();
function brandSum() { const o = {}; BT.periods.forEach(p => { if (!fin(HY[p]) || !fin(VF[p])) return; o[p] = Object.values(BT.T).reduce((a, s) => a + (fin(s[p]) ? s[p] : 0), 0); }); return o; }
function brandAgg(b, ms) { const s = BT.T[b] || {}; return ms.every(p => fin(s[p])) ? ms.reduce((a, p) => a + s[p], 0) : null; }

/* =============== 01 Doanh số theo nguồn công bố =============== */
const hero = {src: 'VAMA', f: 'M'};
function chHero() {
  const f = frame('asHero', {src: `báo chí dẫn báo cáo bán hàng VAMA (link từng tháng trong Bảng); Tập đoàn Thành Công (${link('thanhcong.vn', 'https://thanhcong.vn/tin-tuc')}); VinFast qua báo chí; dulieukinhte.com`});
  if (!f) return;
  seg(f.ctl, 'src', [['all', 'Tất cả'], ['novf', 'Không gồm VinFast'], ['VAMA', 'VAMA'], ['HY', 'Hyundai'], ['VF', 'VinFast']], hero.src = 'all', v => { hero.src = v; render(); });
  seg(f.ctl, 'f', [['M', 'Tháng'], ['Q', 'Quý'], ['A', 'Năm']], hero.f, v => { hero.f = v; render(); });
  tableBtn(f, () => {
    const ms = mRange(startOf('2015-01'), LAST).reverse();
    return tableHtml(['Tháng', 'VAMA công bố', 'Phạm vi', 'Hyundai TC', 'VinFast', 'Nguồn VAMA'], ms.map(p => [lab(p), nf(V[p]), SEG(p) === 'A' ? '2015–2016' : SEG(p) === 'B' ? 'thành viên' : 'thành viên + CBU ngoài VAMA', nf(HY[p]), nf(VF[p]), link('bài báo', D.vama.src[p])]));
  });
  const cv = canvas(f, 330);
  function render() {
    const ms = mRange(startOf('2015-01'), LAST);
    const parts = [{k: 'VAMA', n: 'VAMA công bố', d: V, c: C.navy, seg: true}, {k: 'HY', n: 'Hyundai Thành Công', d: HY, c: C.sky}, {k: 'VF', n: 'VinFast (giao tại VN)', d: VF, c: C.teal}]
      .filter(s => hero.src === 'all' || (hero.src === 'novf' ? s.k !== 'VF' : s.k === hero.src));
    const rows = agg(V, hero.f, ms);
    const ds = parts.map(s => ({type: 'bar', label: s.n, data: agg(s.d, hero.f, ms).map(r => fin(r.v) ? r.v / 1000 : null), backgroundColor: s.c, stack: 's', yAxisID: 'y', order: 2}));
    const yoy = rows.map(r => r.partial && hero.f !== 'A' ? null : yoyOf(parts, r.ms));
    ds.push({type: 'line', label: 'Tăng trưởng so cùng kỳ (%, trục phải)', data: yoy, borderColor: C.gold, backgroundColor: C.gold, pointRadius: 0, borderWidth: 2, yAxisID: 'yp', spanGaps: false, order: 1});
    draw('hero', cv, {type: 'bar', data: {labels: rows.map(r => r.l), datasets: ds}, options: baseOpts({scales: {x: {stacked: true, ticks: {maxRotation: 0, autoSkip: true, font: {size: 10}}, grid: {display: false}},
      y: {stacked: true, title: {display: true, text: 'nghìn xe'}, ticks: {font: {size: 10}}}, yp: {...pctRange(yoy), position: 'right', grid: {display: false}, title: {display: true, text: '% so cùng kỳ'}, ticks: {font: {size: 10}}}},
      plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {callbacks: {label: c => `${c.dataset.label}: ${c.dataset.yAxisID === 'yp' ? sg(c.raw) + '%' : nf(c.raw, 1) + ' nghìn xe'}`}}}}),
      plugins: [breakPlugin(breaksFor(rows, hero.f)), zeroPlugin]});
    f.refreshTable?.();
  }
  hero.render = render; render();
}

/* =============== 02 Tăng trưởng, động lượng =============== */
function chGrowth() {
  const f = frame('asGrowth', {src: 'báo chí dẫn báo cáo bán hàng VAMA; tự tính'}); if (!f) return;
  tableBtn(f, () => { const r = rows(); return tableHtml(['Tháng', 'So cùng kỳ', '3 tháng', '12 tháng'], r.map(x => [lab(x.p), sg(x.a) + '%', sg(x.b) + '%', sg(x.c) + '%']).reverse()); });
  const cv = canvas(f, 280);
  const win = (p, n) => { const ms = mRange(mAdd(p, -n + 1), p); return yoyOf([{d: V, seg: true}], ms); };
  const rows = () => mRange(startOf('2016-01'), LAST).map(p => ({p, a: win(p, 1), b: win(p, 3), c: win(p, 12)}));
  function render() {
    const r = rows();
    draw('growth', cv, {type: 'line', data: {labels: r.map(x => lab(x.p)), datasets: [
      {label: 'Tháng so cùng kỳ', data: r.map(x => x.a), borderColor: C.grey, borderWidth: 1.2, pointRadius: 0},
      {label: 'Tổng 3 tháng so cùng kỳ', data: r.map(x => x.b), borderColor: C.blue, borderWidth: 2, pointRadius: 0},
      {label: 'Tổng 12 tháng so cùng kỳ', data: r.map(x => x.c), borderColor: C.gold, borderWidth: 2.2, pointRadius: 0}]},
      options: baseOpts({scales: {x: {ticks: {maxRotation: 0, autoSkip: true, font: {size: 10}}, grid: {display: false}}, y: {...pctRange(r.flatMap(x => [x.a, x.b, x.c])), title: {display: true, text: '%'}, ticks: {font: {size: 10}}}},
        plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {callbacks: {label: c => `${c.dataset.label}: ${sg(c.raw)}%`}}}}), plugins: [zeroPlugin]});
    f.refreshTable?.();
  }
  f.render = render; growthF = f; render();
}
let growthF;

/* =============== 03 Mùa vụ =============== */
function chSeason() {
  const f = frame('asSeason', {src: 'báo chí dẫn báo cáo bán hàng VAMA; tự tính'}); if (!f) return;
  let mode = 'u';
  seg(f.ctl, 'mode', [['u', 'Số xe'], ['y', 'So cùng kỳ'], ['i', 'Chỉ số mùa vụ']], mode, v => { mode = v; render(); });
  const g = make('div', 'as-heat'); f.body.append(g);
  function render() {
    const y0 = Number(startOf('2015-01').slice(0, 4)), y1 = Number(LAST.slice(0, 4));
    let html = '<div class="as-hrow as-hhead"><span></span>' + Array.from({length: 12}, (_, i) => `<span>T${i + 1}</span>`).join('') + '</div>';
    const vals = [];
    const cell = (y, m) => { const p = `${y}-${String(m).padStart(2, '0')}`;
      if (mode === 'u') return V[p] ?? null;
      if (mode === 'y') return yoyOf([{d: V, seg: true}], [p]);
      const ms = mRange(`${y}-01`, `${y}-12`); if (!ms.every(q => fin(V[q]))) return null;
      const avg = ms.reduce((a, q) => a + V[q], 0) / 12; return V[p] / avg * 100; };
    for (let y = y0; y <= y1; y++) for (let m = 1; m <= 12; m++) { const v = cell(y, m); if (fin(v)) vals.push(v); }
    const mx = Math.max(...vals.map(Math.abs)), mn = Math.min(...vals), MX = Math.max(...vals);
    const color = v => { if (!fin(v)) return 'transparent';
      if (mode === 'y') { const t = Math.min(1, Math.abs(v) / Math.min(mx, 80)); return v >= 0 ? `rgba(39,175,149,${0.15 + t * 0.75})` : `rgba(209,88,63,${0.15 + t * 0.75})`; }
      const t = (v - mn) / ((MX - mn) || 1); return `rgba(31,38,119,${0.1 + t * 0.85})`; };
    for (let y = y1; y >= y0; y--) {
      html += `<div class="as-hrow"><span>${y}</span>` + Array.from({length: 12}, (_, i) => { const v = cell(y, i + 1), p = `${y}-${String(i + 1).padStart(2, '0')}`;
        const txt = !fin(v) ? '' : mode === 'u' ? nf(v / 1000, 1) : mode === 'y' ? sg(v, 0) : nf(v, 0);
        const dark = fin(v) && (mode === 'y' ? Math.abs(v) / Math.min(mx, 80) > 0.5 : (v - mn) / ((MX - mn) || 1) > 0.5);
        return `<span class="as-hcell${dark ? ' dk' : ''}" style="background:${color(v)}" title="${esc(lab(p))}: ${fin(v) ? (mode === 'u' ? nf(v) + ' xe' : mode === 'y' ? sg(v) + '% so cùng kỳ' : 'chỉ số ' + nf(v, 0)) : 'chưa có số'}">${txt}</span>`; }).join('') + '</div>';
    }
    g.innerHTML = html + `<div class="as-hnote">${mode === 'u' ? 'nghìn xe' : mode === 'y' ? '% so cùng kỳ (không tính qua ranh giới phạm vi VAMA)' : 'doanh số tháng ÷ bình quân tháng của năm đủ 12 tháng × 100'}</div>`;
  }
  f.render = render; seasonF = f; render();
}
let seasonF;

/* =============== 04 Đóng góp tăng trưởng theo hãng =============== */
function periodsFor(kind) {
  const ok = p => BT.periods.includes(p);
  if (kind === 'M') return BT.periods.filter(p => ok(mAdd(p, -12))).map(p => ({k: p, l: lab(p), cur: [p], base: [mAdd(p, -12)]}));
  if (kind === 'Q') { const qs = []; BT.periods.forEach(p => { if (Number(p.slice(5)) % 3) return; const ms = [mAdd(p, -2), mAdd(p, -1), p]; if (ms.every(ok) && ms.every(q => ok(mAdd(q, -12)))) qs.push({k: qOf(p), l: qOf(p), cur: ms, base: ms.map(q => mAdd(q, -12))}); }); return qs; }
  const ys = []; for (let y = 2024; y <= Number(LAST.slice(0, 4)); y++) { const ms = mRange(`${y}-01`, `${y}-12`); if (ms.every(ok) && ms.every(q => ok(mAdd(q, -12)))) ys.push({k: String(y), l: String(y), cur: ms, base: ms.map(q => mAdd(q, -12))}); }
  return ys;
}
function contrib(pr) {
  const items = [];
  Object.keys(BT.T).forEach(b => { const c = brandAgg(b, pr.cur), s = brandAgg(b, pr.base); if (fin(c) && fin(s)) items.push({b, c, s}); });
  const base = items.reduce((a, x) => a + x.s, 0), cur = items.reduce((a, x) => a + x.c, 0);
  const main = items.filter(x => MAIN.includes(x.b)).sort((a, b) => MAIN.indexOf(a.b) - MAIN.indexOf(b.b));
  const rest = items.filter(x => !MAIN.includes(x.b));
  if (rest.length) main.push({b: `Khác (${rest.length} hãng)`, c: rest.reduce((a, x) => a + x.c, 0), s: rest.reduce((a, x) => a + x.s, 0)});
  const missing = Object.keys(BT.T).filter(b => !items.find(x => x.b === b) && pr.cur.concat(pr.base).some(p => fin(BT.T[b][p])));
  return {base, cur, rows: main, missing};
}
function chWaterfall() {
  const f = frame('asWaterfall', {src: 'báo cáo VAMA chi tiết theo hãng (qua dulieukinhte.com và GitHub Zephyr-Song/sea-auto-market-data); Tập đoàn Thành Công; VinFast qua báo chí'}); if (!f) return;
  let kind = 'M', key = null;
  const sel = make('select', 'as-sel'); sel.setAttribute('aria-label', 'Chọn kỳ');
  seg(f.ctl, 'kind', [['M', 'Tháng so cùng kỳ'], ['Q', 'Quý so cùng kỳ'], ['A', 'Năm so năm trước']].filter(([k]) => periodsFor(k).length), kind, v => { kind = v; key = null; fill(); render(); });
  f.ctl.append(sel); sel.addEventListener('change', () => { key = sel.value; render(); });
  const note = make('div', 'as-note'); f.body.append(note);
  const fill = () => { const ps = periodsFor(kind); sel.innerHTML = ps.map(p => `<option value="${p.k}">${esc(p.l)}</option>`).reverse().join(''); key = key || ps.at(-1)?.k; sel.value = key; };
  tableBtn(f, () => { const pr = periodsFor(kind).find(p => p.k === key); if (!pr) return ''; const r = contrib(pr);
    return tableHtml(['Hãng', 'Kỳ gốc', 'Kỳ hiện tại', 'Chênh lệch (xe)', 'Đóng góp (điểm %)'], r.rows.map(x => [esc(x.b), nf(x.s), nf(x.c), sg(x.c - x.s, 0), sg((x.c - x.s) / r.base * 100, 2)]).concat([['<b>Tổng</b>', nf(r.base), nf(r.cur), sg(r.cur - r.base, 0), sg((r.cur / r.base - 1) * 100, 2)]])); });
  const cv = canvas(f, 320);
  fill();
  function render() {
    const pr = periodsFor(kind).find(p => p.k === key); if (!pr) return;
    const r = contrib(pr); let run = r.base;
    const labels = ['Kỳ gốc', ...r.rows.map(x => x.b), 'Kỳ hiện tại'], data = [[0, r.base]], col = [C.navy];
    r.rows.forEach(x => { const d = x.c - x.s; data.push([run, run + d]); run += d; col.push(d >= 0 ? C.green : C.red); });
    data.push([0, r.cur]); col.push(C.navy);
    const ref = pr.base.length === 1 ? lab(pr.base[0]) : pr.base.length === 3 ? qOf(pr.base[2]) : pr.base[0].slice(0, 4);
    note.innerHTML = `Kỳ gốc ${esc(ref)}: ${nf(r.base)} xe → ${esc(pr.l)}: ${nf(r.cur)} xe (${sg((r.cur / r.base - 1) * 100)}%). Tập hãng có số ở cả hai kỳ; tổng đóng góp khớp đúng chênh lệch.${r.missing.length ? ' Không gồm (thiếu số một trong hai kỳ): ' + esc(r.missing.join(', ')) + '.' : ''}`;
    const lows = data.slice(1, -1).map(d => Math.min(...d)), floor = Math.min(...lows, r.base, r.cur), span = Math.max(...data.slice(1, -1).map(d => Math.max(...d)), r.base, r.cur) - floor;
    const ymin = Math.max(0, Math.floor((floor - Math.max(span, r.base * 0.05) * 0.6) / 1000) * 1000);
    draw('wf', cv, {type: 'bar', data: {labels, datasets: [{label: 'xe', data, backgroundColor: col, borderSkipped: false}]},
      options: baseOpts({interaction: {mode: 'nearest', intersect: true}, scales: {x: {ticks: {font: {size: 10}, maxRotation: 45, autoSkip: false}, grid: {display: false}}, y: {min: ymin, title: {display: true, text: 'xe (trục không bắt đầu từ 0)'}, ticks: {font: {size: 10}}}},
        plugins: {legend: {display: false}, tooltip: {callbacks: {label: c => { const i = c.dataIndex; if (i === 0 || i === labels.length - 1) return nf(c.raw[1]) + ' xe'; const x = r.rows[i - 1], d = x.c - x.s; return `${sg(d, 0)} xe · ${sg(d / r.base * 100, 2)} điểm % (${nf(x.s)} → ${nf(x.c)})`; }}}}})});
    f.refreshTable?.();
  }
  render();
}

/* =============== 05 Dịch chuyển tỷ trọng =============== */
function chShare() {
  const f = frame('asShare', {src: 'báo cáo VAMA (theo hãng, chủng loại, CKD/CBU); Tập đoàn Thành Công; VinFast qua báo chí; tự tính'}); if (!f) return;
  let mode = 'brand';
  seg(f.ctl, 'mode', [['brand', 'Thương hiệu'], ['segm', 'Chủng loại'], ['pt', 'Công nghệ động cơ'], ['orig', 'Nguồn gốc CKD/CBU']], mode, v => { mode = v; render(); });
  const note = make('div', 'as-note'); f.body.append(note);
  const cv = canvas(f, 320);
  tableBtn(f, () => { const g = groups(); return tableHtml(['Kỳ', ...g.sets.map(s => s.n), 'Tổng (xe)'], g.ps.map((p, i) => [lab(p), ...g.sets.map(s => fin(s.d[i]) ? nf(s.d[i] / g.tot[i] * 100, 1) + '%' : '–'), nf(g.tot[i])]).reverse()); });
  function groups() {
    let ps, sets;
    if (mode === 'brand') {
      ps = BT.periods.filter(p => fin(HY[p]) && fin(VF[p]) && p >= startOf(BT.periods[0]));
      const names = [...MAIN.filter(b => BT.T[b]), 'Khác'];
      sets = names.map(b => ({n: b, c: BRAND_C[b], d: ps.map(p => b === 'Khác' ? Object.keys(BT.T).filter(x => !MAIN.includes(x)).reduce((a, x) => a + (fin(BT.T[x][p]) ? BT.T[x][p] : 0), 0) : (BT.T[b][p] ?? null))}));
      note.textContent = 'Tỷ trọng trong tập hãng có số liệu (thành viên VAMA theo báo cáo chi tiết, Hyundai, VinFast); không phải thị phần toàn thị trường. Tháng thiếu số của Hyundai hoặc VinFast không vẽ.';
    } else if (mode === 'segm') {
      const vv = D.vama; ps = Object.keys(vv.passenger).filter(p => fin(vv.commercial[p]) && p >= startOf('2015-01')).sort();
      sets = [['Xe du lịch', vv.passenger, C.navy], ['Xe thương mại', vv.commercial, C.gold], ['Xe chuyên dụng', vv.special, C.grey]].map(([n, d, c]) => ({n, c, d: ps.map(p => d[p] ?? null)}));
      note.textContent = 'Trong doanh số VAMA công bố, theo chủng loại VAMA phân loại.';
    } else if (mode === 'orig') {
      const vv = D.vama; ps = Object.keys(vv.ckd).filter(p => fin(vv.cbu[p]) && p >= startOf('2015-01')).sort();
      sets = [['Lắp ráp trong nước (CKD)', vv.ckd, C.navy], ['Nhập khẩu nguyên chiếc (CBU)', vv.cbu, C.gold]].map(([n, d, c]) => ({n, c, d: ps.map(p => d[p] ?? null)}));
      note.textContent = 'Trong doanh số VAMA công bố có phân loại nguồn gốc.';
    } else {
      ps = BT.periods.filter(p => fin(HY[p]) && fin(VF[p]) && fin(D.hybrid.month[p]) && p >= startOf(BT.periods[0]));
      const bs = brandSum();
      sets = [['Thuần điện (BEV, VinFast)', p => VF[p], C.teal], ['Hybrid (HEV, PHEV)', p => D.hybrid.month[p], C.mint], ['Chưa phân loại', p => bs[p] - VF[p] - D.hybrid.month[p], '#c5cad5']].map(([n, fn, c]) => ({n, c, d: ps.map(fn)}));
      note.textContent = 'Trong tập hãng có số liệu. Hybrid = các mẫu VAMA ghi tên Hybrid/HEV/PHEV (Sorento HEV/PHEV không tách). Phần còn lại chưa phân loại, không mặc định là xe xăng.';
    }
    const tot = ps.map((_, i) => sets.reduce((a, s) => a + (fin(s.d[i]) ? s.d[i] : 0), 0));
    return {ps, sets, tot};
  }
  function render() {
    const g = groups();
    draw('share', cv, {type: 'line', data: {labels: g.ps.map(p => lab(p)), datasets: g.sets.map(s => ({label: s.n, data: s.d.map((v, i) => fin(v) && g.tot[i] ? v / g.tot[i] * 100 : null), backgroundColor: s.c, borderColor: s.c, fill: true, pointRadius: 0, borderWidth: 0.5, stack: 'p'}))},
      options: baseOpts({scales: {x: {ticks: {maxRotation: 0, autoSkip: true, font: {size: 10}}, grid: {display: false}}, y: {stacked: true, min: 0, max: 100, title: {display: true, text: '%'}, ticks: {font: {size: 10}}}},
        plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {callbacks: {label: c => { const i = c.dataIndex, s = g.sets[c.datasetIndex], v = s.d[i], j = i - 12;
          const prev = j >= 0 && fin(s.d[j]) && g.tot[j] ? s.d[j] / g.tot[j] * 100 : null; return `${s.n}: ${nf(c.raw, 1)}% · ${nf(v)} xe${prev != null ? ` · ${sg(c.raw - prev)} điểm % so cùng kỳ` : ''}`; }}}}})});
    f.refreshTable?.();
  }
  f.render = render; shareF = f; render();
}
let shareF;

/* =============== 06 Bản đồ cạnh tranh =============== */
function chBubble() {
  const f = frame('asBubble', {src: 'báo cáo VAMA chi tiết theo hãng; Tập đoàn Thành Công; VinFast qua báo chí; tự tính'}); if (!f) return;
  let kind = 'M', key = null, pick = null;
  const sel = make('select', 'as-sel'); sel.setAttribute('aria-label', 'Chọn kỳ');
  seg(f.ctl, 'kind', [['M', 'Tháng'], ['Q', 'Quý']].filter(([k]) => periodsFor(k).length), kind, v => { kind = v; key = null; fill(); render(); });
  f.ctl.append(sel); sel.addEventListener('change', () => { key = sel.value; render(); });
  const fill = () => { const ps = periodsFor(kind); sel.innerHTML = ps.map(p => `<option value="${p.k}">${esc(p.l)}</option>`).reverse().join(''); key = key || ps.at(-1)?.k; sel.value = key; };
  const cv = canvas(f, 300), hist = make('div', 'as-hist'); f.body.append(hist);
  const cvh = make('canvas'); const hw = make('div', 'as-cv'); hw.style.height = '160px'; hw.append(cvh); hist.append(make('div', 'as-note', 'Doanh số theo tháng của hãng đang chọn (bấm bong bóng để đổi hãng).'), hw);
  tableBtn(f, () => tableHtml(['Hãng', 'Tỷ trọng', 'So cùng kỳ', 'Số xe'], pts().map(x => [esc(x.b), nf(x.x, 1) + '%', sg(x.y) + '%', nf(x.u)])));
  fill();
  function pts() {
    const pr = periodsFor(kind).find(p => p.k === key); if (!pr) return [];
    const r = []; let tot = 0;
    Object.keys(BT.T).forEach(b => { const c = brandAgg(b, pr.cur), s = brandAgg(b, pr.base); if (fin(c)) tot += c; if (fin(c) && fin(s) && s > 0) r.push({b, u: c, y: (c / s - 1) * 100}); });
    return r.map(x => ({...x, x: x.u / tot * 100})).filter(x => x.u >= 150).sort((a, b) => b.u - a.u);
  }
  function render() {
    const P = pts(), mx = Math.max(...P.map(x => x.u), 1);
    draw('bubble', cv, {type: 'bubble', data: {datasets: P.map(x => ({label: x.b, data: [{x: x.x, y: x.y, r: 4 + Math.sqrt(x.u / mx) * 22}], backgroundColor: (BRAND_C[x.b] || C.grey) + 'cc', borderColor: BRAND_C[x.b] || C.grey}))},
      options: baseOpts({interaction: {mode: 'nearest', intersect: true}, onClick: (e, els) => { if (els[0]) { pick = P[els[0].datasetIndex].b; history(); } },
        scales: {x: {title: {display: true, text: 'Tỷ trọng trong tập hãng có số (%)'}, ticks: {font: {size: 10}}}, y: {title: {display: true, text: '% so cùng kỳ'}, ticks: {font: {size: 10}}}},
        plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 10}}}, tooltip: {callbacks: {label: c => { const x = P[c.datasetIndex]; return `${x.b}: ${nf(x.u)} xe · ${nf(x.x, 1)}% · ${sg(x.y)}% so cùng kỳ`; }}}}}), plugins: [zeroPlugin]});
    f.refreshTable?.();
    if (!pick || !P.find(x => x.b === pick)) pick = P[0]?.b;
    if (pick) history();
  }
  function history() {
    const ps = BT.periods.filter(p => fin(BT.T[pick]?.[p]));
    draw('bhist', cvh, {type: 'bar', data: {labels: ps.map(p => lab(p)), datasets: [{label: pick + ' (xe/tháng)', data: ps.map(p => BT.T[pick][p]), backgroundColor: BRAND_C[pick] || C.grey}]},
      options: baseOpts({scales: {x: {ticks: {font: {size: 9}, maxRotation: 0, autoSkip: true}, grid: {display: false}}, y: {ticks: {font: {size: 9}}}}, plugins: {legend: {display: true, labels: {boxWidth: 10, font: {size: 11}}}}})});
  }
  render();
}

/* =============== 07 Chuyển dịch công nghệ động cơ =============== */
function chPower() {
  const f = frame('asPower', {src: 'báo cáo VAMA theo mẫu xe (mẫu ghi Hybrid/HEV/PHEV, qua dulieukinhte.com và GitHub); VinFast qua báo chí; tự tính'}); if (!f) return;
  let mode = 'u';
  seg(f.ctl, 'mode', [['u', 'Số xe'], ['y', 'So cùng kỳ'], ['s', 'Tỷ trọng']], mode, v => { mode = v; render(); });
  const cv = canvas(f, 300);
  const bs = brandSum(), H = D.hybrid.month;
  const ps = () => BT.periods.filter(p => fin(bs[p]) && fin(H[p]) && p >= startOf(BT.periods[0]));
  const series = [['Thuần điện (BEV)', p => VF[p], C.teal], ['Hybrid (HEV, PHEV)', p => H[p], C.mint], ['Chưa phân loại', p => fin(bs[p]) && fin(H[p]) ? bs[p] - VF[p] - H[p] : null, '#c5cad5']];
  tableBtn(f, () => tableHtml(['Tháng', 'BEV', 'Hybrid', 'Chưa phân loại', 'Tỷ trọng BEV'], ps().map(p => [lab(p), nf(VF[p]), nf(H[p]), nf(series[2][1](p)), nf(VF[p] / bs[p] * 100, 1) + '%']).reverse()));
  function render() {
    const P = ps(), val = (fn, p) => { const v = fn(p); if (mode === 'u') return fin(v) ? v : null; if (mode === 's') return fin(v) ? v / bs[p] * 100 : null; const q = mAdd(p, -12), w = fin(bs[q]) && fin(H[q]) ? fn(q) : null; return fin(v) && fin(w) && w > 0 ? (v / w - 1) * 100 : null; };
    const ds = series.map(([n, fn, c]) => ({type: mode === 'y' ? 'line' : 'bar', label: n, data: P.map(p => val(fn, p)), backgroundColor: c, borderColor: c, stack: 's', pointRadius: 0, borderWidth: mode === 'y' ? 2 : 0, yAxisID: 'y'}));
    if (mode === 'u') ds.push({type: 'line', label: 'Tỷ trọng BEV (%, trục phải)', data: P.map(p => VF[p] / bs[p] * 100), borderColor: C.navy, pointRadius: 0, borderWidth: 2, yAxisID: 'yp'});
    draw('power', cv, {type: 'bar', data: {labels: P.map(p => lab(p)), datasets: ds},
      options: baseOpts({scales: {x: {stacked: mode !== 'y', ticks: {maxRotation: 0, autoSkip: true, font: {size: 10}}, grid: {display: false}}, y: {stacked: mode !== 'y', max: mode === 's' ? 100 : undefined, title: {display: true, text: mode === 'u' ? 'xe' : '%'}, ticks: {font: {size: 10}}},
        yp: {display: mode === 'u', position: 'right', grid: {display: false}, title: {display: true, text: '%'}, ticks: {font: {size: 10}}}},
        plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {callbacks: {label: c => `${c.dataset.label}: ${mode === 'u' && c.dataset.yAxisID !== 'yp' ? nf(c.raw) + ' xe' : (mode === 'y' ? sg(c.raw) : nf(c.raw, 1)) + '%'}`}}}}), plugins: [zeroPlugin]});
    f.refreshTable?.();
  }
  f.render = render; powerF = f; render();
}
let powerF;

/* =============== 08 Nguồn cung và doanh số (small multiples) =============== */
function chSupply() {
  const f = frame('asSupply', {src: `Cục Thống kê (sản lượng); Cục Hải quan qua bảng thống kê và báo chí (số xe nhập khẩu, link từng tháng trong Bảng); báo chí dẫn VAMA`}); if (!f) return;
  const grid = make('div', 'as-mult'); f.body.append(grid);
  const panels = [['Sản xuất trong nước (NSO)', p => fin(D.production[p]) ? D.production[p] : null, C.teal],
    ['Nhập khẩu nguyên chiếc (Hải quan)', p => fin(D.imports.units[p]) ? D.imports.units[p] / 1000 : null, C.gold],
    ['Doanh số VAMA công bố', p => fin(V[p]) ? V[p] / 1000 : null, C.navy]];
  const cvs = panels.map(([t]) => { const w = make('div', 'as-mcell'); w.append(make('div', 'as-mt', esc(t) + ' · nghìn xe')); const c = make('div', 'as-cv'); c.style.height = '150px'; const cv = make('canvas'); c.append(cv); w.append(c); grid.append(w); return cv; });
  tableBtn(f, () => { const ms = mRange(startOf('2018-01'), LAST).reverse(); return tableHtml(['Tháng', 'Sản xuất (nghìn)', 'Nhập khẩu (xe)', 'Nguồn nhập khẩu', 'VAMA công bố (xe)'], ms.map(p => [lab(p), nf(D.production[p], 1), nf(D.imports.units[p]), D.imports.units_src[p] ? link('nguồn', D.imports.units_src[p]) : '', nf(V[p])])); });
  function render() {
    const ms = mRange(startOf('2018-01'), LAST);
    panels.forEach(([t, fn, c], i) => draw('sup' + i, cvs[i], {type: 'bar', data: {labels: ms.map(p => lab(p)), datasets: [{label: t, data: ms.map(fn), backgroundColor: c}]},
      options: baseOpts({scales: {x: {ticks: {maxRotation: 0, autoSkip: true, font: {size: 9}}, grid: {display: false}}, y: {beginAtZero: true, ticks: {font: {size: 9}}}}, plugins: {legend: {display: false}, tooltip: {callbacks: {label: x => `${nf(x.raw, 1)} nghìn xe`}}}})}));
    f.refreshTable?.();
  }
  f.render = render; supplyF = f; render();
}
let supplyF;

/* =============== 09 CKD và CBU =============== */
function chOrigin() {
  const f = frame('asOrigin', {src: 'báo chí dẫn báo cáo bán hàng VAMA; tự tính'}); if (!f) return;
  let mode = 'u'; const ck = D.vama.ckd, cb = D.vama.cbu;
  seg(f.ctl, 'mode', [['u', 'Số xe'], ['s', 'Tỷ trọng'], ['y', 'So cùng kỳ']], mode, v => { mode = v; render(); });
  const cv = canvas(f, 300);
  tableBtn(f, () => { const ms = mRange(startOf('2015-01'), LAST).filter(p => fin(ck[p])).reverse(); return tableHtml(['Tháng', 'CKD', 'CBU', 'Tỷ trọng CBU', 'Nguồn'], ms.map(p => [lab(p), nf(ck[p]), nf(cb[p]), nf(cb[p] / (ck[p] + cb[p]) * 100, 1) + '%', link('bài báo', D.vama.src[p])])); });
  function render() {
    const ms = mRange(startOf('2015-01'), LAST), yo = (d, p) => { const q = mAdd(p, -12); return fin(d[p]) && fin(d[q]) && SEG(p) === SEG(q) ? (d[p] / d[q] - 1) * 100 : null; };
    const sh = p => fin(ck[p]) && fin(cb[p]) ? cb[p] / (ck[p] + cb[p]) * 100 : null;
    let ds;
    if (mode === 'u') ds = [{type: 'bar', label: 'Lắp ráp trong nước (CKD)', data: ms.map(p => ck[p] ?? null), backgroundColor: C.navy, stack: 's', yAxisID: 'y'}, {type: 'bar', label: 'Nhập khẩu nguyên chiếc (CBU)', data: ms.map(p => cb[p] ?? null), backgroundColor: C.gold, stack: 's', yAxisID: 'y'},
      {type: 'line', label: 'Tỷ trọng CBU (%, trục phải)', data: ms.map(sh), borderColor: C.red, pointRadius: 0, borderWidth: 2, yAxisID: 'yp'}];
    else if (mode === 's') ds = [{type: 'line', label: 'Tỷ trọng CBU', data: ms.map(sh), borderColor: C.gold, pointRadius: 0, borderWidth: 2, yAxisID: 'y'}];
    else ds = [{type: 'line', label: 'CKD so cùng kỳ', data: ms.map(p => yo(ck, p)), borderColor: C.navy, pointRadius: 0, borderWidth: 2, yAxisID: 'y'}, {type: 'line', label: 'CBU so cùng kỳ', data: ms.map(p => yo(cb, p)), borderColor: C.gold, pointRadius: 0, borderWidth: 2, yAxisID: 'y'}];
    draw('origin', cv, {type: 'bar', data: {labels: ms.map(p => lab(p)), datasets: ds},
      options: baseOpts({scales: {x: {stacked: true, ticks: {maxRotation: 0, autoSkip: true, font: {size: 10}}, grid: {display: false}}, y: {stacked: mode === 'u', title: {display: true, text: mode === 'u' ? 'xe' : '%'}, ticks: {font: {size: 10}}},
        yp: {display: mode === 'u', position: 'right', grid: {display: false}, min: 0, title: {display: true, text: '%'}, ticks: {font: {size: 10}}}},
        plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {callbacks: {label: c => `${c.dataset.label}: ${c.dataset.yAxisID === 'yp' || mode !== 'u' ? (mode === 'y' ? sg(c.raw) : nf(c.raw, 1)) + '%' : nf(c.raw) + ' xe'}`}}}}), plugins: [zeroPlugin]});
    f.refreshTable?.();
  }
  f.render = render; originF = f; render();
}
let originF;

/* =============== 10 Nhập khẩu theo nước =============== */
function chImport() {
  const f = frame('asImport', {src: 'Cục Hải quan qua WiData (kim ngạch nhập khẩu ô tô nguyên chiếc theo nước, USD); tự tính'}); if (!f) return;
  let mode = 'usd';
  seg(f.ctl, 'mode', [['usd', 'Kim ngạch USD'], ['s', 'Tỷ trọng']], mode, v => { mode = v; render(); });
  const BC = D.imports.by_country_usd, TOT = D.imports.usd, CC = {Indonesia: C.navy, 'Thái Lan': C.gold, 'Trung Quốc': C.red, 'Nhật Bản': C.teal, 'Đức': C.plum, 'Hoa Kỳ': C.sky, 'Hàn Quốc': C.mint, 'Ấn Độ': '#9c755f', 'Nước khác': '#c5cad5'};
  const names = Object.keys(BC);
  const wrap = make('div', 'as-imp as-imp-v'), sk = make('div', 'as-sankey'), right = make('div', 'as-impr'); wrap.append(sk, right); f.body.append(wrap);
  const cvw = make('div', 'as-cv'); cvw.style.height = '290px'; const cv = make('canvas'); cvw.append(cv); right.append(cvw);
  const qs = () => { const out = []; mRange(startOf('2018-01'), LAST).forEach(p => { if (Number(p.slice(5)) % 3) return; const ms = [mAdd(p, -2), mAdd(p, -1), p]; if (ms.every(m => fin(TOT[m]))) out.push({k: qOf(p), ms}); }); return out; };
  const val = (n, ms) => n === 'Nước khác' ? ms.reduce((a, m) => a + TOT[m] - names.reduce((b, c) => b + (BC[c][m] || 0), 0), 0) : ms.reduce((a, m) => a + (BC[n][m] || 0), 0);
  tableBtn(f, () => tableHtml(['Quý', ...names, 'Nước khác', 'Tổng (triệu USD)'], qs().map(q => [q.k, ...[...names, 'Nước khác'].map(n => nf(val(n, q.ms), 1)), nf(q.ms.reduce((a, m) => a + TOT[m], 0), 1)]).reverse()));
  function sankey() {
    const ms = mRange(mAdd(LAST, -11), LAST).filter(m => fin(TOT[m])); if (!ms.length) { sk.innerHTML = ''; return; }
    const rows = [...names, 'Nước khác'].map(n => ({n, v: val(n, ms)})).filter(x => x.v > 0.5).sort((a, b) => b.v - a.v), tot = rows.reduce((a, x) => a + x.v, 0);
    const H = 190, W = 520, gap = 3, x0 = 150, x1 = W - 110, avail = H - gap * (rows.length - 1);
    let y = 0, ty = (H - avail) / 2, s = '';
    rows.forEach(r => { const h = Math.max(1.5, r.v / tot * avail), th = r.v / tot * avail;
      s += `<path d="M${x0},${y} C${(x0 + x1) / 2},${y} ${(x0 + x1) / 2},${ty} ${x1},${ty} L${x1},${ty + th} C${(x0 + x1) / 2},${ty + th} ${(x0 + x1) / 2},${y + h} ${x0},${y + h} Z" fill="${CC[r.n] || C.grey}" fill-opacity=".55"><title>${esc(r.n)}: ${nf(r.v, 1)} triệu USD · ${nf(r.v / tot * 100, 1)}%</title></path>`;
      s += `<rect x="${x0 - 6}" y="${y}" width="6" height="${h}" fill="${CC[r.n] || C.grey}"/><text x="${x0 - 10}" y="${y + h / 2 + 4}" text-anchor="end">${esc(r.n)} ${nf(r.v / tot * 100, 0)}%</text>`;
      y += h + gap; ty += th; });
    s += `<rect x="${x1}" y="${(H - avail) / 2}" width="8" height="${avail}" fill="${C.navy}"/><text x="${x1 + 12}" y="${H / 2}" class="b">Việt Nam</text><text x="${x1 + 12}" y="${H / 2 + 14}">${nf(tot, 0)} tr USD</text>`;
    sk.innerHTML = `<div class="as-mt">12 tháng gần nhất (${lab(ms[0])}–${lab(ms.at(-1))}) · triệu USD</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Luồng nhập khẩu ô tô nguyên chiếc theo nước">${s}</svg>`;
  }
  function render() {
    sankey();
    const Q = qs(), all = [...names, 'Nước khác'];
    draw('imp', cv, {type: 'line', data: {labels: Q.map(q => q.k), datasets: all.map(n => ({label: n, data: Q.map(q => { const v = val(n, q.ms), t = q.ms.reduce((a, m) => a + TOT[m], 0); return mode === 's' ? v / t * 100 : v; }), backgroundColor: CC[n] || C.grey, borderColor: CC[n] || C.grey, fill: true, pointRadius: 0, borderWidth: 0.5, stack: 'p'}))},
      options: baseOpts({scales: {x: {ticks: {maxRotation: 0, autoSkip: true, font: {size: 10}}, grid: {display: false}}, y: {stacked: true, max: mode === 's' ? 100 : undefined, title: {display: true, text: mode === 's' ? '%' : 'triệu USD/quý'}, ticks: {font: {size: 10}}}},
        plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 10}}}, tooltip: {callbacks: {label: c => `${c.dataset.label}: ${nf(c.raw, 1)}${mode === 's' ? '%' : ' triệu USD'}`}}}})});
    f.refreshTable?.();
  }
  f.render = render; importF = f; render();
}
let importF;

/* =============== 13–15 Doanh nghiệp niêm yết =============== */
const QP = FIN ? FIN.periods : [];
const qv = (t, k) => FIN?.data?.[t]?.[k] || [];
const qLab = p => p.slice(4) + '/' + p.slice(0, 4);
const qMonths = p => { const y = p.slice(0, 4), q = Number(p.slice(5)); return [1, 2, 3].map(i => `${y}-${String((q - 1) * 3 + i).padStart(2, '0')}`); };
function chCoGrowth() {
  const f = frame('asCoGrowth', {src: 'BCTC hợp nhất quý (VNDirect finfo); báo chí dẫn VAMA; VinFast qua báo chí; tự tính'}); if (!f || !FIN) return;
  let t = 'HAX', mode = 'g';
  seg(f.ctl, 't', [['HAX', 'HAX'], ['SVC', 'SVC'], ['CTF', 'CTF'], ['TMT', 'TMT']], t, v => { t = v; render(); });
  seg(f.ctl, 'mode', [['g', 'Tăng trưởng so cùng kỳ'], ['ttm', 'Doanh thu 4 quý']], mode, v => { mode = v; render(); });
  const cv = canvas(f, 300);
  tableBtn(f, () => { const r = rows(); return tableHtml(['Quý', 'VAMA công bố', 'VinFast', 'Doanh thu', 'LN gộp'], r.map(x => [qLab(x.p), sg(x.ind) + '%', sg(x.vf) + '%', sg(x.rev) + '%', sg(x.gp) + '%']).reverse()); });
  const yq = (arr, i) => fin(arr[i]) && fin(arr[i - 4]) && arr[i - 4] > 0 ? (arr[i] / arr[i - 4] - 1) * 100 : null;
  const rows = () => QP.map((p, i) => ({p, ind: yoyOf([{d: V, seg: true}], qMonths(p)), vf: yoyOf([{d: VF}], qMonths(p)), rev: yq(qv(t, 'revenue'), i), gp: yq(qv(t, 'gross'), i)})).filter(x => x.p >= '2020Q1');
  function render() {
    const r = rows();
    let ds;
    if (mode === 'g') ds = [{label: 'Doanh số VAMA công bố', data: r.map(x => x.ind), borderColor: C.grey, borderDash: [4, 3]}, ...(t === 'HAX' ? [{label: 'VinFast (hãng HAX phân phối)', data: r.map(x => x.vf), borderColor: C.teal, borderDash: [2, 2]}] : []),
      {label: t + ' · doanh thu', data: r.map(x => x.rev), borderColor: C.navy}, {label: t + ' · lợi nhuận gộp', data: r.map(x => x.gp), borderColor: C.gold}];
    else { const rev = qv(t, 'revenue'); ds = [{label: t + ' · doanh thu 4 quý (tỷ đồng)', data: QP.map((p, i) => i >= 3 && [0, 1, 2, 3].every(k => fin(rev[i - k])) ? [0, 1, 2, 3].reduce((a, k) => a + rev[i - k], 0) : null).filter((_, i) => QP[i] >= '2020Q1'), borderColor: C.navy}]; }
    draw('cog', cv, {type: 'line', data: {labels: r.map(x => qLab(x.p)), datasets: ds.map(d => ({pointRadius: 2, borderWidth: 2, spanGaps: false, ...d}))},
      options: baseOpts({scales: {x: {ticks: {maxRotation: 0, autoSkip: true, font: {size: 10}}, grid: {display: false}}, y: {title: {display: true, text: mode === 'g' ? '% so cùng kỳ' : 'tỷ đồng'}, ticks: {font: {size: 10}}}},
        plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {callbacks: {label: c => `${c.dataset.label}: ${mode === 'g' ? sg(c.raw) + '%' : nf(c.raw)}`}}}}), plugins: [zeroPlugin]});
    f.refreshTable?.();
  }
  render();
}
function chCoInv() {
  const f = frame('asCoInv', {src: 'BCTC hợp nhất quý (VNDirect finfo); tự tính'}); if (!f || !FIN) return;
  const T = ['HAX', 'SVC', 'CTF', 'TMT'], TC = {HAX: C.navy, SVC: C.teal, CTF: C.plum, TMT: C.gold};
  let k = 'dio';
  seg(f.ctl, 'k', [['dio', 'Số ngày tồn kho'], ['inv', 'Tồn kho'], ['invy', 'Tồn kho so cùng kỳ'], ['debt', 'Vay ngắn hạn'], ['int', 'Chi phí lãi vay']], k, v => { k = v; render(); });
  const grid = make('div', 'as-mult as-mult4'); f.body.append(grid);
  const cvs = T.map(t => { const w = make('div', 'as-mcell'); w.append(make('div', 'as-mt', t)); const c = make('div', 'as-cv'); c.style.height = '130px'; const cv = make('canvas'); c.append(cv); w.append(c); grid.append(w); return cv; });
  const sc = make('div', 'as-mcell as-scat'); sc.append(make('div', 'as-mt', 'Doanh thu và tồn kho, so cùng kỳ · quý gần nhất · đường Y = X')); const scw = make('div', 'as-cv'); scw.style.height = '240px'; const scv = make('canvas'); scw.append(scv); sc.append(scw); f.body.append(sc);
  const val = (t, i) => { const inv = qv(t, 'inventory'), cogs = qv(t, 'cogs'), yr = p => Number(p.slice(0, 4)), qn = Number(QP[i].slice(5)), days = [90, 91, 92, 92][qn - 1] + (qn === 1 && yr(QP[i]) % 4 === 0 ? 1 : 0);
    if (k === 'dio') return i > 0 && fin(inv[i]) && fin(inv[i - 1]) && cogs[i] > 0 ? (inv[i] + inv[i - 1]) / 2 / cogs[i] * days : null;
    if (k === 'inv') return inv[i] ?? null;
    if (k === 'invy') return fin(inv[i]) && fin(inv[i - 4]) && inv[i - 4] > 0 ? (inv[i] / inv[i - 4] - 1) * 100 : null;
    if (k === 'debt') return qv(t, 'st_debt')[i] ?? null;
    return qv(t, 'interest')[i] ?? null; };
  const unit = () => ({dio: 'ngày', inv: 'tỷ đồng', invy: '%', debt: 'tỷ đồng', int: 'tỷ đồng'})[k];
  tableBtn(f, () => tableHtml(['Quý', ...T], QP.map((p, i) => [qLab(p), ...T.map(t => nf(val(t, i), k === 'invy' ? 1 : 0))]).reverse()));
  function render() {
    const idx = QP.map((p, i) => i).filter(i => QP[i] >= '2020Q1');
    T.forEach((t, j) => draw('inv' + t, cvs[j], {type: k === 'invy' || k === 'dio' ? 'line' : 'bar', data: {labels: idx.map(i => qLab(QP[i])), datasets: [{label: t + ' · ' + unit(), data: idx.map(i => val(t, i)), backgroundColor: TC[t], borderColor: TC[t], pointRadius: 0, borderWidth: 2}]},
      options: baseOpts({scales: {x: {ticks: {maxRotation: 0, autoSkip: true, font: {size: 9}}, grid: {display: false}}, y: {ticks: {font: {size: 9}}}}, plugins: {legend: {display: false}, tooltip: {callbacks: {label: c => `${nf(c.raw, k === 'invy' ? 1 : 0)} ${unit()}`}}}}), plugins: [zeroPlugin]}));
    const i = QP.length - 1, inv = t => qv(t, 'inventory'), rev = t => qv(t, 'revenue');
    const P = T.map(t => ({t, x: fin(rev(t)[i]) && rev(t)[i - 4] > 0 ? (rev(t)[i] / rev(t)[i - 4] - 1) * 100 : null, y: fin(inv(t)[i]) && inv(t)[i - 4] > 0 ? (inv(t)[i] / inv(t)[i - 4] - 1) * 100 : null, s: inv(t)[i]})).filter(p => fin(p.x) && fin(p.y));
    const mxs = Math.max(...P.map(p => p.s), 1), lo = Math.min(...P.flatMap(p => [p.x, p.y]), 0) - 10, hi = Math.max(...P.flatMap(p => [p.x, p.y]), 0) + 10;
    draw('invsc', scv, {type: 'bubble', data: {datasets: [...P.map(p => ({label: p.t, data: [{x: p.x, y: p.y, r: 5 + Math.sqrt(p.s / mxs) * 18}], backgroundColor: TC[p.t] + 'cc', borderColor: TC[p.t]})),
      {type: 'line', label: 'Y = X', data: [{x: lo, y: lo}, {x: hi, y: hi}], borderColor: '#9aa3b5', borderDash: [4, 3], pointRadius: 0, borderWidth: 1}]},
      options: baseOpts({interaction: {mode: 'nearest', intersect: true}, scales: {x: {type: 'linear', min: lo, max: hi, title: {display: true, text: 'Doanh thu, % so cùng kỳ'}, ticks: {font: {size: 10}}}, y: {min: lo, max: hi, title: {display: true, text: 'Tồn kho, % so cùng kỳ'}, ticks: {font: {size: 10}}}},
        plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {callbacks: {label: c => { const p = P[c.datasetIndex]; return p ? `${p.t} ${qLab(QP[i])}: doanh thu ${sg(p.x)}%, tồn kho ${sg(p.y)}% (${nf(p.s)} tỷ)` : 'Y = X'; }}}}})});
    f.refreshTable?.();
  }
  render();
}
function chCoProfit() {
  const f = frame('asCoProfit', {src: 'BCTC hợp nhất quý và năm (VNDirect finfo); báo cáo VAMA theo hãng (Toyota, Honda, Ford); tự tính'}); if (!f || !FIN) return;
  let t = 'HAX', per = 'q';
  seg(f.ctl, 't', [['HAX', 'HAX'], ['SVC', 'SVC'], ['CTF', 'CTF'], ['TMT', 'TMT'], ['VEA', 'VEA']], t, v => { t = v; render(); });
  seg(f.ctl, 'per', [['q', 'Quý'], ['ttm', '4 quý']], per, v => { per = v; render(); });
  const vea = make('div', 'as-note as-vea');
  const grid = make('div', 'as-mult as-mult4'); f.body.append(grid, vea);
  const cells = [0, 1, 2, 3].map(() => { const w = make('div', 'as-mcell'), tt = make('div', 'as-mt'), c = make('div', 'as-cv'); c.style.height = '140px'; const cv = make('canvas'); c.append(cv); w.append(tt, c); grid.append(w); return {tt, cv}; });
  const idx = () => QP.map((p, i) => i).filter(i => QP[i] >= '2020Q1');
  const sum4 = (a, i) => [0, 1, 2, 3].every(k => fin(a[i - k])) ? [0, 1, 2, 3].reduce((s, k) => s + a[i - k], 0) : null;
  const pick = (k, i) => per === 'q' ? (qv(t, k)[i] ?? null) : sum4(qv(t, k), i);
  const ratio = (a, b, i) => { const x = pick(a, i), y = pick(b, i); return fin(x) && y > 0 ? x / y * 100 : null; };
  const coreR = i => { const g = pick('gross', i), s = pick('selling', i), a = pick('admin', i), r = pick('revenue', i); return [g, s, a].every(fin) && r > 0 ? (g - s - a) / r * 100 : null; };
  const brandQ = (b, p) => { const ms = qMonths(p); return ms.every(m => fin(D.brands.data[b]?.[m])) ? ms.reduce((a, m) => a + D.brands.data[b][m], 0) : null; };
  function specs() {
    vea.hidden = t !== 'VEA';
    if (t !== 'VEA') return [['Biên lợi nhuận gộp (%)', i => ratio('gross', 'revenue', i), C.navy, 'line'], ['Biên hoạt động: gộp − bán hàng − quản lý (%)', coreR, C.teal, 'line'],
      ['Chi phí lãi vay / doanh thu (%)', i => ratio('interest', 'revenue', i), C.red, 'line'], ['LNST thuộc cổ đông mẹ (tỷ đồng)', i => pick('npat_parent', i), C.gold, 'bar']];
    return [['Lãi từ liên doanh, liên kết (tỷ đồng)', i => pick('assoc', i), C.plum, 'bar'], ['Lưu chuyển tiền từ hoạt động kinh doanh (tỷ đồng)', i => pick('cfo', i), C.teal, 'bar'],
      ['Lưu chuyển tiền từ hoạt động đầu tư (tỷ đồng) · gồm cổ tức liên doanh nhận', i => pick('cfi', i), C.navy, 'bar'],
      ['Doanh số ô tô Toyota, Honda, Ford theo báo cáo VAMA (xe/quý)', null, null, 'units']];
  }
  function render() {
    const I = idx(), L = I.map(i => qLab(QP[i]));
    specs().forEach(([title, fn, c, kind], j) => {
      cells[j].tt.textContent = title;
      if (kind === 'units') {
        const Q = QP.filter(p => p >= '2024Q1');
        draw('cop' + j, cells[j].cv, {type: 'bar', data: {labels: Q.map(qLab), datasets: [['Toyota', C.navy], ['Honda', C.red], ['Ford', C.sky]].map(([b, col]) => ({label: b, data: Q.map(p => brandQ(b, p)), backgroundColor: col}))},
          options: baseOpts({scales: {x: {ticks: {font: {size: 9}}, grid: {display: false}}, y: {ticks: {font: {size: 9}}}}, plugins: {legend: {position: 'bottom', labels: {boxWidth: 8, font: {size: 10}}}}})});
        return;
      }
      draw('cop' + j, cells[j].cv, {type: kind, data: {labels: L, datasets: [{label: title, data: I.map(fn), backgroundColor: c, borderColor: c, pointRadius: 0, borderWidth: 2}]},
        options: baseOpts({scales: {x: {ticks: {maxRotation: 0, autoSkip: true, font: {size: 9}}, grid: {display: false}}, y: {ticks: {font: {size: 9}}}}, plugins: {legend: {display: false}, tooltip: {callbacks: {label: x => nf(x.raw, /%/.test(title) ? 1 : 0)}}}}), plugins: [zeroPlugin]});
    });
  }
  tableBtn(f, () => { const I = idx(), sp = specs().filter(s => s[1]); return tableHtml(['Quý', ...sp.map(s => s[0])], I.map(i => [qLab(QP[i]), ...sp.map(s => nf(s[1](i), /%/.test(s[0]) ? 1 : 0))]).reverse()); });
  const div = AM.fin?.VEA ? Object.entries(AM.fin.VEA).filter(([y]) => /^\d{4}$/.test(y)).map(([y, r]) => `${y}: lãi liên doanh ${nf(r.assoc)} tỷ · tiền thu lãi, cổ tức ${nf(r.cash_div_int_recv)} tỷ`).slice(-3).join(' · ') : '';
  vea.textContent = div ? 'VEA theo năm (không cộng hai dòng): ' + div : '';
  render();
}

/* =============== Khởi động =============== */
function redrawTime() { hero.render?.(); growthF?.render(); seasonF?.render(); shareF?.render(); powerF?.render(); supplyF?.render(); originF?.render(); importF?.render(); }
const BUILDERS = {asHero: chHero, asGrowth: chGrowth, asSeason: chSeason, asWaterfall: chWaterfall, asShare: chShare, asBubble: chBubble, asPower: chPower,
  asSupply: chSupply, asOrigin: chOrigin, asImport: chImport, asCoGrowth: chCoGrowth, asCoInv: chCoInv, asCoProfit: chCoProfit};
const done = new Set();
function mount() {
  Object.entries(BUILDERS).forEach(([id, fn]) => { const el = document.getElementById(id); if (!el || done.has(id) || !el.offsetParent) return; done.add(id); try { fn(); } catch (e) { console.warn('auto-sales', id, e); } });
}
window.AutoSales = {kpis, mount, data: D};
// Chart chỉ dựng khi thẻ đang hiện (tab con Ô tô mở): lúc dựng trang, sau mỗi lần bấm (đổi tab) và khi đổi địa chỉ.
let tries = 0;
const tick = () => { mount(); if (done.size < Object.keys(BUILDERS).length && ++tries < 8) setTimeout(tick, 500); };
if (window.SectorBoot?.add) SectorBoot.add(9000, tick); else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
document.addEventListener('click', () => setTimeout(mount, 80), true);
addEventListener('popstate', () => setTimeout(mount, 80));
})();
