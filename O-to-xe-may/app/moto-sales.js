/* Ô tô – Xe máy · Bức tranh ngành › 02 Xe máy: dữ liệu ngành cho phân tích buy-side (03/12/2026).
   Dữ liệu: window.MOTO (scripts/build_motorcycle.py): VAMM theo quý, Honda Việt Nam theo tháng, VinFast (Việt Nam và toàn cầu tách riêng),
   NSO sản lượng, Hải quan nhập khẩu (USD), VEA (liên doanh Honda Việt Nam 30%).
   Chỉ trình bày số liệu: không nhận định, không dự báo. Thiếu số là để trống, không nội suy, không chia quý ra tháng.
   - VAMM là doanh số của thành viên hiệp hội, không gồm VinFast và xe điện ngoài hiệp hội; không gọi là toàn thị trường.
   - Tỷ trọng Honda là tỷ trọng trong VAMM (cùng phạm vi), không phải thị phần toàn thị trường.
   - Năm tài chính Honda Việt Nam (tháng 4 → tháng 3) chỉ dùng để lấy số tháng; mọi chart theo năm dương lịch.
   Dựng: MotoSales.kpis() gọi từ cấu hình (auto-config.js); chart dựng khi thẻ hiện, đổi bộ chọn thì vẽ lại. */
(() => {
'use strict';
const D = window.MOTO;
if (!D || document.body.dataset.pkg !== 'auto') return;
const C = {navy: '#1F2677', red: '#b3262d', teal: '#23868a', mint: '#59C5C8', grey: '#9aa3b5', dgrey: '#6b7385', gold: '#c29100', blue: '#2938A8', sky: '#6f8fd8'};
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '–';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '–';
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const link = (t, u) => u && /^https?:/.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
const yoy = (a, b) => fin(a) && fin(b) && b > 0 ? (a / b - 1) * 100 : null;

/* ---------------- Thời gian ---------------- */
const mAdd = (p, k) => { let [y, m] = p.split('-').map(Number); m += k; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return `${y}-${String(m).padStart(2, '0')}`; };
const mRange = (a, b) => { const o = []; for (let p = a; p <= b; p = mAdd(p, 1)) o.push(p); return o; };
const qAdd = (q, k) => { let y = +q.slice(0, 4), n = +q.slice(6) - 1 + k; y += Math.floor(n / 4); n = ((n % 4) + 4) % 4; return `${y}-Q${n + 1}`; };
const qRange = (a, b) => { const o = []; for (let q = a; q <= b; q = qAdd(q, 1)) o.push(q); return o; };
const qOfM = p => `${p.slice(0, 4)}-Q${Math.ceil(+p.slice(5) / 3)}`;
const qMs = q => { const y = q.slice(0, 4), n = +q.slice(6); return [1, 2, 3].map(i => `${y}-${String((n - 1) * 3 + i).padStart(2, '0')}`); };
const qL = q => `Q${q.slice(6)}/${q.slice(0, 4)}`;
const mL = p => `T${+p.slice(5)}/${p.slice(2, 4)}`;
const lastOf = o => Object.keys(o || {}).sort().at(-1);
const firstOf = o => Object.keys(o || {}).sort()[0];
const sumOf = (s, ks) => ks.every(k => fin(s[k])) ? ks.reduce((a, k) => a + s[k], 0) : null;

const VQ = D.vamm.q, VY = D.vamm.y, MEM = D.vamm.members || {};
const HM = D.honda.m, HX = D.honda.exp, HA = D.honda.auto;
const PROD = D.prod || {}, IMP = D.imports || {};
const VFG = D.vinfast.global_q || {}, VFN = D.vinfast.vn || {};
const LQ = lastOf(VQ), LHM = lastOf(HM);
const S = {range: 8};
const yStart = () => S.range ? Math.max(2014, +LQ.slice(0, 4) - S.range + 1) : 2014;
// Chuỗi quý từ tháng: chỉ khi đủ 3 tháng (không ghép quý dở).
const toQ = s => { const o = {}; Object.keys(s).forEach(p => { const q = qOfM(p); if (!(q in o)) o[q] = sumOf(s, qMs(q)); }); Object.keys(o).forEach(q => { if (!fin(o[q])) delete o[q]; }); return o; };
const HQ = toQ(HM), HAQ = toQ(HA), HXQ = toQ(HX);
const PQ = (() => { const o = toQ(PROD); Object.keys(o).forEach(q => { o[q] = o[q] * 1000; }); return o; })();
// Thay đổi số thành viên VAMM (ngắt phạm vi): quý đầu tiên có số thành viên khác quý trước.
const BREAKS = (() => { const ks = Object.keys(MEM).sort(); const o = []; ks.forEach((q, i) => { if (i && MEM[q] !== MEM[ks[i - 1]]) o.push([q, `${MEM[ks[i - 1]]} → ${MEM[q]} thành viên`]); }); return o; })();
const MEM_NOTE = BREAKS.length ? 'Ngắt phạm vi: ' + BREAKS.map(([q, t]) => `${qL(q)} VAMM ${t}`).join('; ') : '';

/* ---------------- Khung thẻ, nguồn, bảng ---------------- */
const charts = {};
const WIDE = ['mHero', 'mProd', 'mVea'];
function frame(id, src) {
  const host = document.getElementById(id); if (!host) return null;
  host.innerHTML = ''; host.classList.add('as-host');
  if (WIDE.includes(id)) host.classList.add('cl-wide-src');
  const ctl = make('div', 'as-ctl'), body = make('div', 'as-body'), tbl = make('div', 'as-tbl'); tbl.hidden = true;
  host.append(ctl, body, tbl);
  const card = host.closest('.card');
  if (card && src && !card.querySelector(':scope > .pw-src.as-src')) card.append(make('div', 'pw-src as-src', 'Nguồn: ' + src));
  if (card) card.dataset.refreshStatus = 'loaded';
  return {host, ctl, body, tbl};
}
function seg(ctl, opts, cur, fn) {
  const g = make('div', 'as-seg');
  g.innerHTML = opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === cur}">${esc(l)}</button>`).join('');
  g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); fn(b.dataset.v); });
  ctl.append(g); return g;
}
function tableBtn(f, rowsFn) {
  const b = make('button', 'as-tbtn fs-hide-tool', 'Bảng'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => { const on = f.tbl.hidden; f.tbl.hidden = !on; b.setAttribute('aria-pressed', String(on)); if (on) f.tbl.innerHTML = rowsFn(); });
  f.ctl.append(b); f.refreshTable = () => { if (!f.tbl.hidden) f.tbl.innerHTML = rowsFn(); };
}
const tableHtml = (head, rows) => `<div class="tablewrap"><table class="as-table"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function canvas(f, h = 300) { const w = make('div', 'as-cv'); w.style.height = h + 'px'; const c = make('canvas'); w.append(c); f.body.append(w); return c; }
function draw(key, cv, cfg) { charts[key]?.destroy(); charts[key] = new Chart(cv, cfg); return charts[key]; }
const ax = {ticks: {maxRotation: 0, autoSkip: true, font: {size: 10}}, grid: {display: false}};
const yax = (t, o = {}) => ({title: {display: true, text: t}, ticks: {font: {size: 10}}, ...o});
const opts = (scales, label, o = {}) => ({responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false}, scales,
  plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {callbacks: {label}}}, ...o});
const zeroPlugin = {id: 'mZero', afterDraw(ch) { const y = ch.scales.yp || ch.scales.y; if (!y || y.min > 0 || y.max < 0) return; const {ctx, chartArea: a} = ch; const py = y.getPixelForValue(0); ctx.save(); ctx.strokeStyle = '#8d96a8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.left, py); ctx.lineTo(a.right, py); ctx.stroke(); ctx.restore(); }};
const breakPlugin = marks => ({id: 'mBreak', afterDraw(ch) {
  const {ctx, chartArea: a, scales: {x}} = ch; if (!x) return;
  ctx.save(); ctx.strokeStyle = '#9aa3b5'; ctx.setLineDash([4, 3]); ctx.font = '10px Inter, sans-serif'; ctx.fillStyle = '#6b7385';
  marks.forEach(([l, t]) => { const i = ch.data.labels.indexOf(l); if (i < 0) return; const px = x.getPixelForValue(i) - (x.width / ch.data.labels.length) / 2;
    ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke(); ctx.textAlign = px > a.right - 120 ? 'right' : 'left'; ctx.fillText(t, px + (ctx.textAlign === 'right' ? -3 : 3), a.top + 10); });
  ctx.restore(); }});
const qBreaks = () => BREAKS.map(([q, t]) => [qL(q), 'VAMM ' + t]);
const pctRange = vals => { const v = vals.filter(fin).sort((a, b) => a - b); if (v.length < 8) return {}; const q = p => v[Math.min(v.length - 1, Math.max(0, Math.round(p * (v.length - 1))))]; const lo = q(0.02), hi = q(0.98), pad = (hi - lo) * 0.08; return {min: Math.floor((Math.min(lo, 0) - pad) / 10) * 10, max: Math.ceil((hi + pad) / 10) * 10}; };
const SRC = {
  vamm: link('VAMM, báo cáo doanh số quý', 'https://vamm.vn/bao-cao-ban-hang/'),
  honda: link('Honda Việt Nam, kết quả kinh doanh tháng', 'https://www.honda.com.vn/tin-tuc/ve-honda') + ' (đăng lại trên vamm.vn, báo chí; link từng tháng trong Bảng)',
  vf: 'VinFast (báo cáo kết quả quý, 6-K gửi SEC, thông cáo)',
  nso: link('Cục Thống kê (NSO)', D.prod_url || 'https://www.nso.gov.vn/'),
  imp: 'Cục Hải quan (qua WiData)', vea: 'BCTC hợp nhất VEA (quý, năm); cổ tức nhận theo BCTC công ty mẹ, báo chí dẫn'};

/* =============== Ô số đầu tab =============== */
function kpis() {
  const box = make('section', 'grid kpis pp-kpis as-kpis ms-kpis');
  const tile = (label, val, unit, delta, sub, spark, color) => {
    const t = make('div', 'kpi as-kpi'); const sv = spark.filter(fin), mx = Math.max(...sv), mn = Math.min(...sv);
    const pts = spark.map((v, i) => fin(v) ? `${(i / Math.max(spark.length - 1, 1) * 100).toFixed(1)},${(28 - (v - mn) / ((mx - mn) || 1) * 26).toFixed(1)}` : null);
    let path = '', pen = false; pts.forEach(q => { if (!q) { pen = false; return; } path += (pen ? 'L' : 'M') + q; pen = true; });
    t.innerHTML = `<div class="label">${esc(label)}</div><div class="value">${val}<span class="unit">${esc(unit)}</span></div><div class="delta">${delta}</div><div class="sub">${esc(sub)}</div>${sv.length > 1 ? `<svg class="as-spark" viewBox="0 0 100 30" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="${color}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>` : ''}`;
    box.append(t);
  };
  const yd = v => fin(v) ? sg(v) + '% so cùng kỳ' : '';
  if (LQ) {
    const ql = qRange(qAdd(LQ, -11), LQ);
    tile('VAMM · quý gần nhất', nf(VQ[LQ]), ' xe', yd(yoy(VQ[LQ], VQ[qAdd(LQ, -4)])), `${qL(LQ)} · thành viên VAMM${MEM[LQ] ? ' (' + MEM[LQ] + ' hãng)' : ''}`, ql.map(q => VQ[q]), C.navy);
    const y = LQ.slice(0, 4), qs = qRange(`${y}-Q1`, LQ), cur = sumOf(VQ, qs), prev = sumOf(VQ, qs.map(q => qAdd(q, -4)));
    if (fin(cur)) tile('VAMM · lũy kế năm', nf(cur), ' xe', yd(yoy(cur, prev)), `${qs.length * 3}T/${y} · cộng các quý VAMM công bố`, qs.map(q => VQ[q]), C.navy);
  }
  if (LHM) tile('Honda Việt Nam · tháng gần nhất', nf(HM[LHM]), ' xe', yd(yoy(HM[LHM], HM[mAdd(LHM, -12)])), `${mL(LHM)} · bán ra trong nước, không gồm xuất khẩu`, mRange(mAdd(LHM, -11), LHM).map(p => HM[p]), C.red);
  const pl = lastOf(PROD);
  if (pl) tile('Sản xuất xe máy (NSO)', nf(PROD[pl], 1), ' nghìn chiếc', yd(yoy(PROD[pl], PROD[mAdd(pl, -12)])), `${mL(pl)} · toàn ngành`, mRange(mAdd(pl, -11), pl).map(p => PROD[p]), C.dgrey);
  const vk = Object.keys(VFN).sort((a, b) => (a.length === 4 ? a + '-Q4' : a).localeCompare(b.length === 4 ? b + '-Q4' : b)).at(-1);
  if (vk) tile('VinFast xe máy điện · Việt Nam', nf(VFN[vk]), ' xe', '', `${vk.length === 4 ? 'Năm ' + vk : qL(vk)} · giao tại Việt Nam, không nằm trong VAMM`, [], C.teal);
  const rg = make('div', 'as-range'); rg.innerHTML = '<span>Khung thời gian</span>';
  seg(rg, [['3', '3 năm'], ['5', '5 năm'], ['8', '8 năm'], ['10', '10 năm'], ['0', 'Tất cả']], String(S.range), v => { S.range = +v; redraw(); });
  const wrap = make('div', 'as-top ms-top'); wrap.append(box, rg);
  return wrap;
}

/* =============== 01 VAMM dài hạn =============== */
function chHero() {
  const f = frame('mHero', SRC.vamm + '; tự tính so cùng kỳ từ số tuyệt đối'); if (!f) return;
  let fr = 'Q';
  seg(f.ctl, [['Q', 'Quý'], ['A', 'Năm'], ['R', '4 quý cộng dồn']], fr, v => { fr = v; render(); });
  const cv = canvas(f, 320);
  const rows = () => {
    const y0 = yStart();
    if (fr === 'A') {
      const ys = Object.keys(VY).filter(y => +y >= y0), out = ys.map(y => ({l: y, v: VY[y], g: yoy(VY[y], VY[String(+y - 1)])}));
      const ly = LQ.slice(0, 4), qs = qRange(`${ly}-Q1`, LQ);
      if (!VY[ly] && qs.length < 4) { const c = sumOf(VQ, qs), p = sumOf(VQ, qs.map(q => qAdd(q, -4))); if (fin(c)) out.push({l: `${qs.length * 3}T/${ly}`, v: c, g: yoy(c, p)}); }
      return out;
    }
    const qs = qRange(firstOf(VQ), LQ).filter(q => +q.slice(0, 4) >= y0);
    if (fr === 'R') return qs.map(q => { const w = qRange(qAdd(q, -3), q), c = sumOf(VQ, w), p = sumOf(VQ, w.map(x => qAdd(x, -4))); return {l: qL(q), v: c, g: yoy(c, p)}; }).filter(r => fin(r.v));
    return qs.map(q => ({l: qL(q), v: VQ[q] ?? null, g: yoy(VQ[q], VQ[qAdd(q, -4)])}));
  };
  tableBtn(f, () => tableHtml(['Kỳ', 'Doanh số VAMM (xe)', 'So cùng kỳ'], rows().map(r => [r.l, nf(r.v), sg(r.g) + '%']).reverse()) +
    `<div class="as-note">Bài công bố từng quý: ${Object.keys(D.vamm.src).sort().reverse().slice(0, 12).map(k => link(k, D.vamm.src[k].url)).join(' · ')}</div>`);
  function render() {
    const r = rows(), g = r.map(x => x.g);
    draw('hero', cv, {type: 'bar', data: {labels: r.map(x => x.l), datasets: [
      {type: 'bar', label: fr === 'R' ? 'Doanh số VAMM 4 quý cộng dồn (nghìn xe)' : 'Doanh số VAMM (nghìn xe)', data: r.map(x => fin(x.v) ? x.v / 1000 : null), backgroundColor: C.navy, yAxisID: 'y', order: 2},
      {type: 'line', label: 'So cùng kỳ (%, trục phải)', data: g, borderColor: C.gold, backgroundColor: C.gold, pointRadius: fr === 'A' ? 3 : 0, borderWidth: 2, yAxisID: 'yp', spanGaps: false, order: 1}]},
      options: opts({x: ax, y: yax('nghìn xe'), yp: {...yax('% so cùng kỳ', pctRange(g)), position: 'right', grid: {display: false}}},
        c => `${c.dataset.label}: ${c.dataset.yAxisID === 'yp' ? sg(c.raw) + '%' : nf(c.raw, 1)}`), plugins: [zeroPlugin, breakPlugin(fr === 'A' ? [] : qBreaks())]});
    f.refreshTable?.();
  }
  f.render = render; F.hero = f; render();
}

/* =============== 02 Honda Việt Nam theo tháng =============== */
function hondaRows(fr) {
  const y0 = yStart(), ms = mRange(firstOf(HM), LHM).filter(p => +p.slice(0, 4) >= y0);
  if (fr === 'M') return ms.map(p => { const w = mRange(mAdd(p, -2), p); return {l: mL(p), k: p, v: HM[p] ?? null, g: yoy(HM[p], HM[mAdd(p, -12)]), g3: yoy(sumOf(HM, w), sumOf(HM, w.map(x => mAdd(x, -12))))}; });
  if (fr === 'Q') return [...new Set(ms.map(qOfM))].map(q => ({l: qL(q), k: q, v: HQ[q] ?? null, g: yoy(HQ[q], HQ[qAdd(q, -4)])}));
  if (fr === 'T') return ms.map(p => { const w = mRange(mAdd(p, -11), p), c = sumOf(HM, w); return {l: mL(p), k: p, v: c, g: yoy(c, sumOf(HM, w.map(x => mAdd(x, -12))))}; }).filter(r => fin(r.v));
  const ys = [...new Set(ms.map(p => p.slice(0, 4)))];
  return ys.map(y => { const w = mRange(`${y}-01`, y === LHM.slice(0, 4) ? LHM : `${y}-12`), c = sumOf(HM, w); return {l: w.length < 12 ? `${w.length}T/${y}` : y, k: y, v: c, g: yoy(c, sumOf(HM, w.map(x => mAdd(x, -12))))}; });
}
function chHonda() {
  const f = frame('mHonda', SRC.honda + '; tự tính'); if (!f) return;
  let fr = 'M';
  seg(f.ctl, [['M', 'Tháng'], ['Q', 'Quý'], ['A', 'Năm'], ['T', '12 tháng cộng dồn']], fr, v => { fr = v; render(); });
  const cv = canvas(f, 300);
  tableBtn(f, () => tableHtml(['Tháng', 'Bán ra trong nước (xe)', 'So cùng kỳ', 'Cộng dồn năm tài chính', 'Xuất khẩu (xe)', 'Nguồn'],
    Object.keys(HM).sort().reverse().map(p => [mL(p), nf(HM[p]) + (D.honda.m_src[p] === 'cum' ? '*' : ''), sg(yoy(HM[p], HM[mAdd(p, -12)])) + '%', nf(D.honda.fy[p]), nf(HX[p]), link('bài', D.honda.src[p])])) +
    '<div class="as-note">* hiệu hai số cộng dồn năm tài chính (tháng 4 → tháng 3) liền kề do Honda công bố.</div>');
  function render() {
    const r = hondaRows(fr), ds = [
      {type: 'bar', label: 'Honda bán ra trong nước (nghìn xe)', data: r.map(x => fin(x.v) ? x.v / 1000 : null), backgroundColor: C.red, yAxisID: 'y', order: 3},
      {type: 'line', label: 'So cùng kỳ (%, trục phải)', data: r.map(x => x.g), borderColor: C.gold, pointRadius: fr === 'A' ? 3 : 0, borderWidth: fr === 'M' ? 1.2 : 2, yAxisID: 'yp', spanGaps: false, order: 1}];
    if (fr === 'M') ds.push({type: 'line', label: 'Tổng 3 tháng so cùng kỳ (%, trục phải)', data: r.map(x => x.g3), borderColor: C.navy, pointRadius: 0, borderWidth: 2, yAxisID: 'yp', spanGaps: false, order: 2});
    const all = r.flatMap(x => [x.g, x.g3]);
    draw('honda', cv, {type: 'bar', data: {labels: r.map(x => x.l), datasets: ds},
      options: opts({x: ax, y: yax('nghìn xe'), yp: {...yax('% so cùng kỳ', pctRange(all)), position: 'right', grid: {display: false}}},
        c => `${c.dataset.label}: ${c.dataset.yAxisID === 'yp' ? sg(c.raw) + '%' : nf(c.raw, 1)}`), plugins: [zeroPlugin]});
    f.refreshTable?.();
  }
  f.render = render; F.honda = f; render();
}

/* =============== 03 Mùa vụ =============== */
function chSeason() {
  const f = frame('mSeason', SRC.honda + '; ' + SRC.vamm + '; tự tính'); if (!f) return;
  let src = 'H', mode = 'u';
  seg(f.ctl, [['H', 'Honda · tháng'], ['V', 'VAMM · quý']], src, v => { src = v; render(); });
  seg(f.ctl, [['u', 'Số xe'], ['y', 'So cùng kỳ']], mode, v => { mode = v; render(); });
  const g = make('div', 'as-heat ms-heat'); f.body.append(g);
  function render() {
    const n = src === 'H' ? 12 : 4, data = src === 'H' ? HM : VQ, last = src === 'H' ? LHM : LQ;
    const key = (y, i) => src === 'H' ? `${y}-${String(i).padStart(2, '0')}` : `${y}-Q${i}`;
    const prevKey = k => src === 'H' ? mAdd(k, -12) : qAdd(k, -4);
    const y0 = Math.max(yStart(), +(src === 'H' ? firstOf(HM) : firstOf(VQ)).slice(0, 4)), y1 = +last.slice(0, 4);
    const cell = k => mode === 'u' ? data[k] ?? null : yoy(data[k], data[prevKey(k)]);
    const vals = []; for (let y = y0; y <= y1; y++) for (let i = 1; i <= n; i++) { const v = cell(key(y, i)); if (fin(v)) vals.push(v); }
    const mn = Math.min(...vals), mx = Math.max(...vals), am = Math.min(Math.max(...vals.map(Math.abs)), 60);
    const t = v => mode === 'y' ? Math.min(1, Math.abs(v) / am) : (v - mn) / ((mx - mn) || 1);
    const color = v => !fin(v) ? 'transparent' : mode === 'y' ? (v >= 0 ? `rgba(39,175,149,${0.15 + t(v) * 0.75})` : `rgba(209,88,63,${0.15 + t(v) * 0.75})`) : src === 'H' ? `rgba(179,38,45,${0.1 + t(v) * 0.85})` : `rgba(31,38,119,${0.1 + t(v) * 0.85})`;
    let html = `<div class="as-hrow ms-h${n}"><span></span>` + Array.from({length: n}, (_, i) => `<span>${src === 'H' ? 'T' : 'Q'}${i + 1}</span>`).join('') + '</div>';
    for (let y = y1; y >= y0; y--) html += `<div class="as-hrow ms-h${n}"><span>${y}</span>` + Array.from({length: n}, (_, i) => { const k = key(y, i + 1), v = cell(k);
      const txt = !fin(v) ? '' : mode === 'u' ? nf(v / 1000, 0) : sg(v, 0);
      return `<span class="as-hcell${fin(v) && t(v) > 0.5 ? ' dk' : ''}" style="background:${color(v)}" title="${esc(src === 'H' ? mL(k) : qL(k))}: ${fin(v) ? (mode === 'u' ? nf(v) + ' xe' : sg(v) + '% so cùng kỳ') : 'không có số công bố'}">${txt}</span>`; }).join('') + '</div>';
    g.innerHTML = html + `<div class="as-hnote">${mode === 'u' ? 'nghìn xe' : '% so cùng kỳ'} · ${src === 'H' ? 'Honda Việt Nam bán ra trong nước theo tháng' : 'VAMM theo quý (không chia ra tháng)'}</div>`;
  }
  f.render = render; F.season = f; render();
}

/* =============== 04 Honda trong VAMM =============== */
const shareQs = () => qRange(firstOf(VQ), LQ).filter(q => fin(VQ[q]) && fin(HQ[q]) && +q.slice(0, 4) >= yStart());
function chShare() {
  const f = frame('mShare', SRC.vamm + '; ' + SRC.honda + '; tự tính (thành viên khác = VAMM − Honda)'); if (!f) return;
  let mode = 's';
  seg(f.ctl, [['s', 'Tỷ trọng'], ['u', 'Số xe']], mode, v => { mode = v; render(); });
  const cv = canvas(f, 300);
  tableBtn(f, () => tableHtml(['Quý', 'VAMM', 'Honda', 'Thành viên khác', 'Honda trong VAMM'], shareQs().map(q => [qL(q), nf(VQ[q]), nf(HQ[q]), nf(VQ[q] - HQ[q]), nf(HQ[q] / VQ[q] * 100, 1) + '%']).reverse()));
  function render() {
    const qs = shareQs(), v = (a, q) => mode === 's' ? a / VQ[q] * 100 : a / 1000;
    draw('share', cv, {type: 'bar', data: {labels: qs.map(qL), datasets: [
      {label: 'Honda Việt Nam', data: qs.map(q => v(HQ[q], q)), backgroundColor: C.red, stack: 's'},
      {label: 'Thành viên VAMM khác', data: qs.map(q => v(VQ[q] - HQ[q], q)), backgroundColor: C.grey, stack: 's'}]},
      options: opts({x: {...ax, stacked: true}, y: yax(mode === 's' ? '% trong doanh số VAMM' : 'nghìn xe', {stacked: true, max: mode === 's' ? 100 : undefined})},
        c => `${c.dataset.label}: ${nf(c.raw, 1)}${mode === 's' ? '% trong VAMM' : ' nghìn xe'}`), plugins: [breakPlugin(qBreaks())]});
    f.refreshTable?.();
  }
  f.render = render; F.share = f; render();
}

/* =============== 05 VAMM và VinFast tại Việt Nam =============== */
function evPairs() {
  return Object.keys(VFN).sort().map(k => {
    const isY = /^\d{4}$/.test(k), vamm = isY ? VY[k] : VQ[k];
    return fin(vamm) ? {k, l: isY ? 'Năm ' + k : qL(k), vamm, vf: VFN[k], honda: isY ? sumOf(HM, mRange(`${k}-01`, `${k}-12`)) : HQ[k]} : null;
  }).filter(Boolean);
}
function chEv() {
  const f = frame('mEv', SRC.vamm + '; ' + SRC.vf + ' (giao tại Việt Nam). Số điểm VinFast còn ít (mốc năm/quý), đọc như mốc, không phải xu hướng'); if (!f) return;
  const cv = canvas(f, 300);
  tableBtn(f, () => tableHtml(['Kỳ', 'VAMM (thành viên)', 'Honda Việt Nam', 'VinFast giao tại Việt Nam', 'Nguồn VinFast'], evPairs().map(r => [r.l, nf(r.vamm), nf(r.honda), nf(r.vf), link('bài', D.vinfast.src['vn:' + r.k]?.url)])));
  function render() {
    const r = evPairs();
    draw('ev', cv, {type: 'bar', data: {labels: r.map(x => x.l), datasets: [
      {label: 'VAMM (5–6 hãng thành viên, xăng)', data: r.map(x => x.vamm / 1000), backgroundColor: C.navy},
      {label: 'trong đó Honda Việt Nam', data: r.map(x => fin(x.honda) ? x.honda / 1000 : null), backgroundColor: C.red},
      {label: 'VinFast xe máy điện (ngoài VAMM)', data: r.map(x => x.vf / 1000), backgroundColor: C.teal}]},
      options: opts({x: ax, y: yax('nghìn xe')}, c => `${c.dataset.label}: ${nf(c.raw, 1)} nghìn xe`)});
    f.refreshTable?.();
  }
  render();
}

/* =============== 06 Cầu nối tăng trưởng VAMM =============== */
function bridgePeriods() {
  const out = [];
  Object.keys(VY).forEach(y => { const c = sumOf(HM, mRange(`${y}-01`, `${y}-12`)), p = sumOf(HM, mRange(`${+y - 1}-01`, `${+y - 1}-12`));
    if (fin(VY[String(+y - 1)]) && fin(c) && fin(p)) out.push({k: y, l: `${+y - 1} → ${y}`, v0: VY[String(+y - 1)], v1: VY[y], h0: p, h1: c}); });
  Object.keys(VQ).sort().forEach(q => { const q0 = qAdd(q, -4); if (fin(VQ[q0]) && fin(HQ[q]) && fin(HQ[q0])) out.push({k: q, l: `${qL(q0)} → ${qL(q)}`, v0: VQ[q0], v1: VQ[q], h0: HQ[q0], h1: HQ[q]}); });
  return out;
}
function chBridge() {
  const f = frame('mBridge', SRC.vamm + '; ' + SRC.honda + '; tự tính'); if (!f) return;
  const ps = bridgePeriods(); if (!ps.length) { f.host.closest('.card')?.setAttribute('hidden', ''); return; }
  let kind = 'Q', key = null;
  const sel = make('select', 'as-sel'); sel.setAttribute('aria-label', 'Chọn kỳ');
  const fill = () => { const list = ps.filter(p => kind === 'A' ? !p.k.includes('Q') : p.k.includes('Q')); sel.innerHTML = list.map(p => `<option value="${p.k}">${esc(p.l)}</option>`).reverse().join(''); key = list.at(-1)?.k; sel.value = key; };
  seg(f.ctl, [['Q', 'Quý'], ['A', 'Năm']], kind, v => { kind = v; fill(); render(); });
  sel.addEventListener('change', () => { key = sel.value; render(); }); f.ctl.append(sel);
  const note = {};
  const cv = canvas(f, 290);
  tableBtn(f, () => tableHtml(['Kỳ', 'VAMM kỳ gốc', 'Δ Honda', 'Δ thành viên khác', 'VAMM kỳ này'], ps.map(p => [p.l, nf(p.v0), sg(p.h1 - p.h0, 0), sg((p.v1 - p.h1) - (p.v0 - p.h0), 0), nf(p.v1)]).reverse()) + '<div class="as-note">VinFast không thuộc VAMM nên không nằm trong cầu nối.</div>');
  fill();
  function render() {
    const p = ps.find(x => x.k === key); if (!p) return;
    const dh = p.h1 - p.h0, dr = (p.v1 - p.h1) - (p.v0 - p.h0);
    const steps = [['VAMM kỳ gốc', 0, p.v0, C.navy], ['Honda Việt Nam', p.v0, p.v0 + dh, dh >= 0 ? C.red : '#e39a93'], ['Thành viên VAMM khác', p.v0 + dh, p.v0 + dh + dr, dr >= 0 ? C.dgrey : '#c9ced8'], ['VAMM kỳ này', 0, p.v1, C.navy]];
    note.textContent = `${p.l}: ${sg(yoy(p.v1, p.v0))}% · Honda ${sg(dh, 0)} xe, thành viên khác ${sg(dr, 0)} xe. VinFast không thuộc VAMM nên không nằm trong cầu nối.`;
    draw('bridge', cv, {type: 'bar', data: {labels: steps.map(s => s[0]), datasets: [{label: 'nghìn xe', data: steps.map(s => [s[1] / 1000, s[2] / 1000]), backgroundColor: steps.map(s => s[3]), borderSkipped: false}]},
      options: opts({x: ax, y: yax('nghìn xe', {beginAtZero: false})}, c => { const s = steps[c.dataIndex]; return c.dataIndex % 3 === 0 ? `${nf(s[2])} xe` : `${sg(s[2] - s[1], 0)} xe`; }, {plugins: {legend: {display: false}, tooltip: {callbacks: {label: c => { const s = steps[c.dataIndex]; return c.dataIndex % 3 === 0 ? `${nf(s[2])} xe` : `${sg(s[2] - s[1], 0)} xe`; }}}}})});
    f.refreshTable?.();
  }
  render();
}

/* =============== 07 VinFast hai bánh toàn cầu =============== */
function chVfGlobal() {
  const f = frame('mVfGlobal', SRC.vf + ' · toàn cầu; tự tính'); if (!f) return;
  const qs = qRange(firstOf(VFG), lastOf(VFG));
  const cv = canvas(f, 300);
  const rows = () => qs.map(q => { const w = qRange(qAdd(q, -3), q); return {q, v: VFG[q] ?? null, g: yoy(VFG[q], VFG[qAdd(q, -4)]), r: sumOf(VFG, w)}; });
  tableBtn(f, () => tableHtml(['Quý', 'Giao toàn cầu (xe)', 'So cùng kỳ', '4 quý cộng dồn', 'Nguồn'], rows().map(r => [qL(r.q), nf(r.v), sg(r.g) + '%', nf(r.r), link('bài', D.vinfast.src['global_q:' + r.q]?.url)]).reverse()));
  function render() {
    const r = rows(), g = r.map(x => x.g);
    draw('vfg', cv, {type: 'bar', data: {labels: r.map(x => qL(x.q)), datasets: [
      {type: 'bar', label: 'Xe hai bánh điện giao toàn cầu (nghìn xe)', data: r.map(x => fin(x.v) ? x.v / 1000 : null), backgroundColor: C.teal, yAxisID: 'y', order: 3},
      {type: 'line', label: '4 quý cộng dồn (nghìn xe)', data: r.map(x => fin(x.r) ? x.r / 1000 : null), borderColor: C.navy, pointRadius: 0, borderWidth: 2, yAxisID: 'y', order: 2},
      {type: 'line', label: 'So cùng kỳ (%, trục phải)', data: g, borderColor: C.gold, pointRadius: 3, borderWidth: 2, yAxisID: 'yp', spanGaps: false, order: 1}]},
      options: opts({x: ax, y: yax('nghìn xe'), yp: {...yax('% so cùng kỳ'), position: 'right', grid: {display: false}}},
        c => `${c.dataset.label}: ${c.dataset.yAxisID === 'yp' ? sg(c.raw, 0) + '%' : nf(c.raw, 1)}`), plugins: [zeroPlugin, breakPlugin([['Q1/2025', 'từ 2025 gồm cả xe đạp điện']])]});
    f.refreshTable?.();
  }
  render();
}

/* =============== 08 Sản xuất và bán ra =============== */
function chProd() {
  const f = frame('mProd', SRC.nso + ' (sản lượng sản xuất, toàn ngành); ' + SRC.vamm + ' (bán ra của thành viên)'); if (!f) return;
  const cv = canvas(f, 300);
  const rows = () => qRange(firstOf(PQ) < firstOf(VQ) ? firstOf(VQ) : firstOf(PQ), [lastOf(PQ), LQ].sort().at(-1)).filter(q => +q.slice(0, 4) >= yStart()).map(q => ({q, p: PQ[q] ?? null, s: VQ[q] ?? null, h: HQ[q] ?? null}));
  tableBtn(f, () => tableHtml(['Quý', 'Sản xuất (NSO, xe)', 'VAMM bán ra (xe)', 'Honda bán ra (xe)'], rows().map(r => [qL(r.q), nf(r.p), nf(r.s), nf(r.h)]).reverse()));
  function render() {
    const r = rows();
    draw('prod', cv, {type: 'bar', data: {labels: r.map(x => qL(x.q)), datasets: [
      {label: 'Sản xuất xe máy (NSO)', data: r.map(x => fin(x.p) ? x.p / 1000 : null), backgroundColor: C.dgrey},
      {label: 'Bán ra thành viên VAMM', data: r.map(x => fin(x.s) ? x.s / 1000 : null), backgroundColor: C.navy}]},
      options: opts({x: ax, y: yax('nghìn xe')}, c => `${c.dataset.label}: ${nf(c.raw, 1)} nghìn xe`), plugins: [breakPlugin(qBreaks())]});
    f.refreshTable?.();
  }
  f.render = render; F.prod = f; render();
}

/* =============== 09 Honda trong nước và xuất khẩu =============== */
function chExport() {
  const f = frame('mExport', SRC.honda + '; tự tính'); if (!f) return;
  let fr = 'Q', mode = 'u';
  seg(f.ctl, [['M', 'Tháng'], ['Q', 'Quý'], ['A', 'Năm']], fr, v => { fr = v; render(); });
  seg(f.ctl, [['u', 'Số xe'], ['y', 'So cùng kỳ'], ['s', 'Tỷ trọng xuất khẩu']], mode, v => { mode = v; render(); });
  const cv = canvas(f, 300);
  const rows = () => {
    const ms = mRange(firstOf(HX), lastOf(HX)).filter(p => +p.slice(0, 4) >= yStart());
    const keys = fr === 'M' ? ms : fr === 'Q' ? [...new Set(ms.map(qOfM))] : [...new Set(ms.map(p => p.slice(0, 4)))].filter(y => ms.filter(p => p.startsWith(y)).length === 12);
    const span = k => fr === 'M' ? [k] : fr === 'Q' ? qMs(k) : mRange(`${k}-01`, `${k}-12`);
    return keys.map(k => { const w = span(k), pw = w.map(x => mAdd(x, -12)), d = sumOf(HM, w), x = sumOf(HX, w);
      return {l: fr === 'M' ? mL(k) : fr === 'Q' ? qL(k) : k, d, x, gd: yoy(d, sumOf(HM, pw)), gx: yoy(x, sumOf(HX, pw))}; }).filter(r => fin(r.d) || fin(r.x));
  };
  tableBtn(f, () => tableHtml(['Kỳ', 'Bán trong nước (xe)', 'Xuất khẩu (xe)', 'Tỷ trọng xuất khẩu', 'Trong nước so cùng kỳ', 'Xuất khẩu so cùng kỳ'], rows().map(r => [r.l, nf(r.d), nf(r.x), fin(r.d) && fin(r.x) ? nf(r.x / (r.d + r.x) * 100, 1) + '%' : '–', sg(r.gd) + '%', sg(r.gx) + '%']).reverse()));
  function render() {
    const r = rows(); let ds, y;
    if (mode === 'u') { ds = [{label: 'Bán ra trong nước', data: r.map(x => fin(x.d) ? x.d / 1000 : null), backgroundColor: C.red, stack: 's'}, {label: 'Xuất khẩu xe nguyên chiếc', data: r.map(x => fin(x.x) ? x.x / 1000 : null), backgroundColor: C.gold, stack: 's'}]; y = yax('nghìn xe', {stacked: true}); }
    else if (mode === 'y') { ds = [{type: 'line', label: 'Trong nước so cùng kỳ', data: r.map(x => x.gd), borderColor: C.red, pointRadius: 2}, {type: 'line', label: 'Xuất khẩu so cùng kỳ', data: r.map(x => x.gx), borderColor: C.gold, pointRadius: 2}]; y = yax('% so cùng kỳ', pctRange(r.flatMap(x => [x.gd, x.gx]))); }
    else { ds = [{type: 'line', label: 'Xuất khẩu / (trong nước + xuất khẩu)', data: r.map(x => fin(x.d) && fin(x.x) ? x.x / (x.d + x.x) * 100 : null), borderColor: C.gold, backgroundColor: 'rgba(194,145,0,.15)', fill: true, pointRadius: 2}]; y = yax('%', {beginAtZero: true}); }
    draw('exp', cv, {type: 'bar', data: {labels: r.map(x => x.l), datasets: ds},
      options: opts({x: {...ax, stacked: mode === 'u'}, y}, c => `${c.dataset.label}: ${mode === 'u' ? nf(c.raw, 1) + ' nghìn xe' : sg(c.raw) + '%'}`), plugins: [zeroPlugin]});
    f.refreshTable?.();
  }
  f.render = render; F.exp = f; render();
}

/* =============== 10 Nhập khẩu xe máy và linh kiện =============== */
function chTrade() {
  const f = frame('mTrade', SRC.imp + '; tự tính'); if (!f) return;
  const cv = canvas(f, 300);
  const rows = () => mRange(firstOf(IMP), lastOf(IMP)).filter(p => +p.slice(0, 4) >= yStart()).map(p => { const w = mRange(mAdd(p, -11), p); return {p, v: IMP[p] ?? null, r: sumOf(IMP, w), g: yoy(sumOf(IMP, w), sumOf(IMP, w.map(x => mAdd(x, -12))))}; });
  tableBtn(f, () => tableHtml(['Tháng', 'Nhập khẩu (triệu USD)', '12 tháng cộng dồn', '12 tháng so cùng kỳ'], rows().map(r => [mL(r.p), nf(r.v, 1), nf(r.r, 0), sg(r.g) + '%']).reverse()));
  function render() {
    const r = rows();
    draw('trade', cv, {type: 'bar', data: {labels: r.map(x => mL(x.p)), datasets: [
      {type: 'bar', label: 'Nhập khẩu xe máy và linh kiện, phụ tùng (triệu USD/tháng)', data: r.map(x => x.v), backgroundColor: C.sky, yAxisID: 'y', order: 2},
      {type: 'line', label: '12 tháng cộng dồn (triệu USD, trục phải)', data: r.map(x => x.r), borderColor: C.navy, pointRadius: 0, borderWidth: 2, yAxisID: 'yp', order: 1}]},
      options: opts({x: ax, y: yax('triệu USD/tháng'), yp: {...yax('triệu USD, 12 tháng'), position: 'right', grid: {display: false}}}, c => `${c.dataset.label}: ${nf(c.raw, 1)}`)});
    f.refreshTable?.();
  }
  f.render = render; F.trade = f; render();
}

/* =============== 12 Honda và VEA =============== */
const VEAQ = D.vea.q || {};
const assocQ = q => VEAQ[q]?.assoc ?? null;
function chLink() {
  const f = frame('mLink', SRC.honda + '; ' + SRC.vea + '; tự tính'); if (!f) return;
  let mode = 'g';
  seg(f.ctl, [['g', 'So cùng kỳ'], ['i', 'Chỉ số (kỳ đầu = 100)']], mode, v => { mode = v; render(); });
  const cv = canvas(f, 300);
  const qs = () => qRange(firstOf(VEAQ), lastOf(VEAQ)).filter(q => +q.slice(0, 4) >= yStart());
  const g = (s, q) => yoy(s(q), s(qAdd(q, -4)));
  const ser = [['Honda bán xe máy (quý)', q => HQ[q] ?? null, C.red], ['Honda bán ô tô (quý)', q => HAQ[q] ?? null, C.sky], ['VEA lãi từ liên doanh, liên kết', assocQ, C.navy]];
  tableBtn(f, () => tableHtml(['Quý', 'Honda xe máy', 'Honda ô tô', 'VEA lãi liên doanh (tỷ đồng)', 'Xe máy so cùng kỳ', 'Ô tô so cùng kỳ', 'Lãi liên doanh so cùng kỳ'],
    qs().map(q => [qL(q), nf(HQ[q]), nf(HAQ[q]), nf(assocQ(q)), ...ser.map(s => sg(g(s[1], q)) + '%')]).reverse()));
  function render() {
    const Q = qs();
    const ds = ser.map(([n, s, c]) => {
      let data;
      if (mode === 'g') data = Q.map(q => g(s, q));
      else { const b = Q.find(q => ser.every(x => fin(x[1](q)))); data = Q.map(q => b && fin(s(q)) && q >= b ? s(q) / s(b) * 100 : null); }
      return {label: n, data, borderColor: c, backgroundColor: c, pointRadius: 2, borderWidth: 2, spanGaps: false};
    });
    draw('link', cv, {type: 'line', data: {labels: Q.map(qL), datasets: ds},
      options: opts({x: ax, y: yax(mode === 'g' ? '% so cùng kỳ' : 'chỉ số', mode === 'g' ? pctRange(ds.flatMap(d => d.data)) : {})}, c => `${c.dataset.label}: ${mode === 'g' ? sg(c.raw) + '%' : nf(c.raw, 1)}`), plugins: [zeroPlugin]});
    f.refreshTable?.();
  }
  f.render = render; F.link = f; render();
}

/* =============== 13 VEA: lãi liên doanh, cổ tức nhận, lợi nhuận =============== */
function chVea() {
  const f = frame('mVea', SRC.vea); if (!f) return;
  let fr = 'A';
  seg(f.ctl, [['A', 'Năm'], ['Q', 'Quý'], ['T', '4 quý cộng dồn']], fr, v => { fr = v; render(); });
  const cv = canvas(f, 300);
  const rows = () => {
    if (fr === 'A') return Object.entries(D.vea.y).filter(([y]) => +y >= yStart()).map(([y, r]) => ({l: y, a: r.assoc, d: r.div_recv, n: r.npat_parent, h: D.vea.honda_div?.[y] ?? null}));
    const Q = qRange(firstOf(VEAQ), lastOf(VEAQ)).filter(q => +q.slice(0, 4) >= yStart());
    if (fr === 'Q') return Q.map(q => ({l: qL(q), a: VEAQ[q]?.assoc ?? null, n: VEAQ[q]?.npat_parent ?? null}));
    const t = (q, k) => { const w = qRange(qAdd(q, -3), q); return w.every(x => fin(VEAQ[x]?.[k])) ? w.reduce((s, x) => s + VEAQ[x][k], 0) : null; };
    return Q.map(q => ({l: qL(q), a: t(q, 'assoc'), n: t(q, 'npat_parent')})).filter(r => fin(r.a));
  };
  tableBtn(f, () => tableHtml(fr === 'A' ? ['Năm', 'Lãi liên doanh, liên kết', 'Cổ tức, lãi nhận bằng tiền', 'trong đó từ Honda Việt Nam', 'LNST cổ đông mẹ'] : ['Kỳ', 'Lãi liên doanh, liên kết', 'LNST cổ đông mẹ'],
    rows().map(r => fr === 'A' ? [r.l, nf(r.a), nf(r.d), nf(r.h), nf(r.n)] : [r.l, nf(r.a), nf(r.n)]).reverse()) + '<div class="as-note">tỷ đồng · VEA sở hữu 30% Honda Việt Nam (hạch toán theo vốn chủ sở hữu)</div>');
  function render() {
    const r = rows(), ds = [{label: 'Lãi từ liên doanh, liên kết', data: r.map(x => x.a), backgroundColor: C.navy}];
    if (fr === 'A') ds.push({label: 'Cổ tức, lãi nhận bằng tiền (công ty mẹ)', data: r.map(x => x.d), backgroundColor: C.mint});
    ds.push({label: 'LNST cổ đông công ty mẹ', data: r.map(x => x.n), backgroundColor: C.gold});
    draw('vea', cv, {type: 'bar', data: {labels: r.map(x => x.l), datasets: ds}, options: opts({x: ax, y: yax('tỷ đồng')}, c => `${c.dataset.label}: ${nf(c.raw)} tỷ đồng`)});
    f.refreshTable?.();
  }
  f.render = render; F.vea = f; render();
}

/* =============== 14 Doanh số Honda và lãi liên doanh VEA =============== */
function chScatter() {
  const f = frame('mScatter', SRC.honda + '; ' + SRC.vea + '; tự tính'); if (!f) return;
  let lag = 0;
  seg(f.ctl, [['0', 'Cùng quý'], ['1', 'Trễ 1 quý'], ['2', 'Trễ 2 quý']], '0', v => { lag = +v; render(); });
  const note = {};
  const cv = canvas(f, 290);
  const pts = () => Object.keys(HQ).sort().map(q => ({q, x: HQ[q], y: assocQ(qAdd(q, lag)), q2: qAdd(q, lag)})).filter(p => fin(p.x) && fin(p.y));
  tableBtn(f, () => tableHtml(['Quý doanh số', 'Honda bán xe máy', 'Quý lãi', 'VEA lãi liên doanh (tỷ đồng)'], pts().map(p => [qL(p.q), nf(p.x), qL(p.q2), nf(p.y)]).reverse()) + `<div class="as-note">${esc(note.textContent || '')}</div>`);
  function render() {
    const P = pts(), n = P.length;
    if (n >= 3) { const mx = P.reduce((a, p) => a + p.x, 0) / n, my = P.reduce((a, p) => a + p.y, 0) / n;
      const sxy = P.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0), sx = Math.sqrt(P.reduce((a, p) => a + (p.x - mx) ** 2, 0)), sy = Math.sqrt(P.reduce((a, p) => a + (p.y - my) ** 2, 0));
      note.textContent = `${n} quý có đủ hai số · hệ số tương quan ${nf(sxy / (sx * sy), 2)} (thống kê mô tả, không phải quan hệ nhân quả).`; } else note.textContent = '';
    draw('scatter', cv, {type: 'scatter', data: {datasets: [{label: 'Mỗi điểm một quý', data: P.map(p => ({x: p.x / 1000, y: p.y, q: p.q, q2: p.q2})), backgroundColor: 'rgba(31,38,119,.6)', pointRadius: 4}]},
      options: opts({x: {title: {display: true, text: 'Honda bán xe máy trong quý (nghìn xe)'}, ticks: {font: {size: 10}}}, y: yax('VEA lãi liên doanh, liên kết (tỷ đồng)')},
        c => `${qL(c.raw.q)}: ${nf(c.raw.x, 1)} nghìn xe · ${qL(c.raw.q2)}: ${nf(c.raw.y)} tỷ đồng`, {interaction: {mode: 'nearest', intersect: true}, plugins: {legend: {display: false}, tooltip: {callbacks: {label: c => `${qL(c.raw.q)}: ${nf(c.raw.x, 1)} nghìn xe · ${qL(c.raw.q2)}: ${nf(c.raw.y)} tỷ đồng`}}}})});
    f.refreshTable?.();
  }
  render();
}

/* =============== Khởi động =============== */
const F = {};
function redraw() { Object.values(F).forEach(f => f?.render?.()); }
// Chart chỉ dựng khi có đủ dữ liệu: thiếu thì ẩn cả thẻ (không để thẻ trống).
const enough = {
  mHonda: () => Object.keys(HM).length >= 24, mSeason: () => Object.keys(HM).length >= 24 || Object.keys(VQ).length >= 8,
  mShare: () => shareQs().length >= 4, mEv: () => evPairs().length >= 2, mBridge: () => bridgePeriods().length >= 1,
  mVfGlobal: () => Object.keys(VFG).length >= 4, mProd: () => Object.keys(PQ).length >= 4, mExport: () => Object.keys(HX).length >= 12,
  mTrade: () => Object.keys(IMP).length >= 24, mLink: () => Object.keys(HQ).length >= 4, mVea: () => Object.keys(D.vea.y || {}).length >= 3,
  mScatter: () => Object.keys(HQ).filter(q => fin(assocQ(q))).length >= 6};
const BUILDERS = {mHero: chHero, mHonda: chHonda, mSeason: chSeason, mShare: chShare, mEv: chEv, mBridge: chBridge, mVfGlobal: chVfGlobal,
  mProd: chProd, mExport: chExport, mTrade: chTrade, mLink: chLink, mVea: chVea, mScatter: chScatter};
const done = new Set();
function mount() {
  Object.entries(BUILDERS).forEach(([id, fn]) => {
    const el = document.getElementById(id); if (!el || done.has(id)) return;
    if (enough[id] && !enough[id]()) { done.add(id); el.closest('.card')?.setAttribute('hidden', ''); return; }
    if (!el.offsetParent) return;
    done.add(id); try { fn(); } catch (e) { console.warn('moto-sales', id, e); }
  });
}
window.MotoSales = {kpis, mount, data: D};
let tries = 0;
const tick = () => { mount(); if (done.size < Object.keys(BUILDERS).length && ++tries < 8) setTimeout(tick, 500); };
if (window.SectorBoot?.add) SectorBoot.add(9001, tick); else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
document.addEventListener('click', () => setTimeout(mount, 80), true);
addEventListener('popstate', () => setTimeout(mount, 80));
})();
