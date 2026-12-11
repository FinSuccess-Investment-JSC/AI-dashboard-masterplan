/* Cá tra › Bức tranh ngành › 03 Chuỗi cá tra (02/12/2026): xem app/pang-kit.js.
   Dữ liệu: window.PANG_CHAIN (scripts/build_pangasius_chain.py: WiData giá tuần cá giống, cá nguyên liệu, bã đậu nành, ngô CBOT,
   tỷ giá trung tâm; FRED/IMF bột cá; NOAA FOSS đơn giá Mỹ nhập phi lê cá tra Việt Nam; Cục Thống kê sản lượng cá tra lũy kế).
   Thứ tự khâu: Đầu vào → Sản xuất → Đầu ra. Mọi nhận định tính từ chính dữ liệu của chart; thiếu dữ liệu thì không tạo card. */
(() => {
'use strict';
if (document.body.dataset.seafoodLine !== 'pang' || !window.PangKit) return;
const D = window.PANG_CHAIN?.blocks; if (!D) return;
const K = window.PangKit, {C, nf, sg, mon, day} = K;
const fin = Number.isFinite;
const pct = (a, b) => fin(a) && fin(b) && b ? (a / b - 1) * 100 : NaN;
const line = (label, data, color, extra) => Object.assign({type: 'line', label, data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0, spanGaps: false, yAxisID: 'y'}, extra || {});
const lastIdx = a => { for (let i = a.length - 1; i >= 0; i--) if (fin(a[i])) return i; return -1; };
const range = (s, e) => Array.from({length: e - s + 1}, (_, k) => s + k);
const MONTHS = Array.from({length: 12}, (_, i) => 'T' + (i + 1));
const YEAR_COL = ['#c8cde6', C.light, C.blue, C.navy];
const yearColor = (k, n) => YEAR_COL[YEAR_COL.length - n + k];
const items = {in: [], prod: [], out: []};

/* ---------- dữ liệu tuần (lưới tuần chung, ô trống = tuần không có quan sát) ---------- */
const W = D.weekly || {}, WK = W.weeks || [], WS = W.series || {};
const weekTitle = it => 'Tuần từ ' + it[0].label;
/* [chỉ số đầu, chỉ số cuối] của cửa sổ n tháng tính lùi từ tuần cuối có số */
function windowFrom(keys, months) {
  const end = Math.max(...keys.map(k => lastIdx(WS[k] || [])));
  if (months === 'all') return [Math.min(...keys.map(k => (WS[k] || []).findIndex(fin)).filter(i => i >= 0)), end];
  const d = new Date(WK[end] + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - Number(months));
  const from = d.toISOString().slice(0, 10);
  return [Math.max(0, WK.findIndex(w => w >= from)), end];
}
/* cùng tuần năm trước = 52 tuần trước trên lưới tuần (chỉ khi tuần đó có quan sát) */
const yearAgo = (a, i) => i >= 52 ? a[i - 52] : null;
function drawWeekly(c, s, e, datasets, opts) {
  K.draw(c, {data: {labels: range(s, e).map(i => day(WK[i])), datasets}, options: opts});
}

/* ===== Đầu vào ===== */

/* pg-301 Giá cá tra giống */
{const F = WS.fry || [];
 if (F.filter(fin).length >= 26) {
  const c = K.card('pg-301', 'Giá cá tra giống (nghìn đ/kg)', 'giá theo tuần · Đồng Tháp, giá thấp trong khoảng giá VASEP · đường xám: cùng tuần năm trước');
  let mode = 'time', span = '36', spanCtl = null;
  const drawTime = () => {
    const [s, e] = windowFrom(['fry'], span), idx = range(s, e);
    drawWeekly(c, s, e, [
      line('Cá tra giống', idx.map(i => F[i]), C.gold, {borderWidth: 2.4}),
      line('Cùng tuần năm trước', idx.map(i => yearAgo(F, i)), C.grey, {borderDash: [4, 3], borderWidth: 1.4})],
      {plugins: {tooltip: {callbacks: {title: weekTitle, label: x => `${x.dataset.label}: ${nf(x.parsed.y, 1)} nghìn đ/kg`}}},
       scales: {x: K.xAxis(), y: K.axis('nghìn đ/kg', {beginAtZero: false})}});
  };
  const drawSeason = () => {
    const byYM = {};
    WK.forEach((w, i) => { if (fin(F[i])) (byYM[w.slice(0, 7)] = byYM[w.slice(0, 7)] || []).push(F[i]); });
    const years = [...new Set(Object.keys(byYM).map(m => m.slice(0, 4)))].sort().slice(-4);
    const avg = m => { const a = byYM[m]; return a ? a.reduce((x, y) => x + y, 0) / a.length : null; };
    K.draw(c, {data: {labels: MONTHS, datasets: years.map((y, k) => line(y, MONTHS.map((_, i) => avg(`${y}-${String(i + 1).padStart(2, '0')}`)), yearColor(k, years.length),
        {borderWidth: k === years.length - 1 ? 2.6 : 1.8, pointRadius: 2}))},
      options: {plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: ${nf(x.parsed.y, 1)} nghìn đ/kg (bình quân tháng)`}}},
        scales: {x: K.xAxis(), y: K.axis('nghìn đ/kg', {beginAtZero: false})}}});
  };
  const render = () => { if (spanCtl) spanCtl.hidden = mode !== 'time'; (mode === 'time' ? drawTime : drawSeason)(); };
  K.seg(c, [['time', 'Theo tuần'], ['season', 'Theo mùa vụ']], mode, k => { mode = k; render(); });
  spanCtl = K.seg(c, [['12', '1 năm'], ['36', '3 năm'], ['all', 'Tất cả']], span, k => { span = k; render(); });
  render();
  K.src(c, 'WiData (giá cá tra giống, theo tuần)');
  const e = lastIdx(F), L = F[e], P = yearAgo(F, e), y = WK[e].slice(0, 4);
  const yr = WK.map((w, i) => w.slice(0, 4) === y ? F[i] : null).filter(fin);
  K.insight(c, `Tuần từ ${day(WK[e])}: cá giống ${nf(L, 0)} nghìn đ/kg` + (fin(P) ? ` (${sg(pct(L, P), 0)}% so cùng tuần năm trước)` : '') +
    `; từ đầu năm ${y} giá dao động ${nf(Math.min(...yr), 0)}–${nf(Math.max(...yr), 0)} nghìn đ/kg.`);
  items.in.push({q: 'Giá cá giống đang cao hay thấp so với các năm trước?', id: 'pg-q-301', meta: `nghìn đ/kg · tuần, đến tuần ${day(WK[e])} · Đồng Tháp`, take: ['pg-301']});
 }}

/* pg-302 Bã đậu nành và ngô CBOT */
{const S = WS.soymeal || [], O = WS.corn || [];
 if (S.filter(fin).length >= 26) {
  const c = K.card('pg-302', 'Giá bã đậu nành và ngô CBOT', 'hợp đồng tương lai sàn Chicago · đóng cửa cuối tuần · bã đậu nành trục trái (USD/short ton), ngô trục phải (US cent/bushel) · tab Chu kỳ dùng khô đậu IMF/FRED (USD/tấn), số khác nguồn này');
  const render = span => {
    const [s, e] = windowFrom(['soymeal', 'corn'], span), idx = range(s, e);
    drawWeekly(c, s, e, [
      line('Bã đậu nành (USD/short ton)', idx.map(i => S[i]), C.navy, {spanGaps: true}),
      line('Ngô (US cent/bushel)', idx.map(i => O[i]), C.gold, {spanGaps: true, yAxisID: 'y1'})],
      {plugins: {tooltip: {callbacks: {title: weekTitle, label: x => `${x.dataset.label}: ${nf(x.parsed.y, 1)}`}}},
       scales: {x: K.xAxis(), y: K.axis('USD/short ton', {beginAtZero: false}), y1: K.axis('US cent/bushel', {position: 'right', beginAtZero: false, grid: {display: false}})}});
  };
  K.seg(c, [['6', '6 tháng'], ['12', '1 năm'], ['36', '3 năm'], ['all', 'Tất cả']], '12', render); render('12');
  K.src(c, 'WiData (CBOT, hợp đồng tương lai bã đậu nành và ngô)');
  const e = lastIdx(S), eo = lastIdx(O);
  K.insight(c, `Tuần từ ${day(WK[e])}: bã đậu nành ${nf(S[e], 1)} USD/short ton (${sg(pct(S[e], yearAgo(S, e)), 1)}% so cùng kỳ), ngô ${nf(O[eo], 1)} US cent/bushel (${sg(pct(O[eo], yearAgo(O, eo)), 1)}%).`);
  items.in.push({q: 'Nguyên liệu đạm thực vật của thức ăn cá đang rẻ hay đắt?', id: 'pg-q-302', meta: `USD/short ton · US cent/bushel · tuần, đến tuần ${day(WK[e])} · CBOT`, take: ['pg-302']});
 }}

/* ---------- dữ liệu tháng ---------- */
const M = D.monthly || {}, MS = M.months || [];
const col = k => M[k] || [];

/* pg-303 Bột cá */
{const F = col('fishmeal_usd'), e = lastIdx(F);
 if (e >= 24) {
  const c = K.card('pg-303', 'Giá bột cá thế giới (USD/tấn)', 'bình quân tháng · đường xám: cùng tháng năm trước');
  const render = span => {
    const s = span === 'all' ? F.findIndex(fin) : Math.max(0, e - Number(span) + 1), idx = range(s, e);
    K.draw(c, {data: {labels: idx.map(i => mon(MS[i])), datasets: [
        line('Bột cá', idx.map(i => F[i]), C.teal, {borderWidth: 2.4}),
        line('Cùng tháng năm trước', idx.map(i => i >= 12 ? F[i - 12] : null), C.grey, {borderDash: [4, 3], borderWidth: 1.4})]},
      options: {plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: ${nf(x.parsed.y, 0)} USD/tấn`}}}, scales: {x: K.xAxis(), y: K.axis('USD/tấn', {beginAtZero: false})}}});
  };
  K.seg(c, [['24', '2 năm'], ['60', '5 năm'], ['all', 'Tất cả']], '60', render); render('60');
  K.src(c, 'FRED (IMF, giá bột cá)');
  const prevMax = Math.max(...F.slice(0, e).filter(fin));
  K.insight(c, `${mon(MS[e])}: bột cá ${nf(F[e], 0)} USD/tấn, ${sg(pct(F[e], F[e - 12]), 0)}% so cùng kỳ` +
    (F[e] >= prevMax ? `, cao nhất từ ${mon(MS[F.findIndex(fin)])}.` : `; đỉnh trước đó ${nf(prevMax, 0)} USD/tấn.`));
  items.in.push({q: 'Bột cá, nguồn đạm đắt nhất trong thức ăn, biến động thế nào?', id: 'pg-q-303', meta: `USD/tấn · tháng, đến ${mon(MS[e])} · giá thế giới`, take: ['pg-303']});
 }}
// Theo yêu cầu người dùng (09/12/2026): mục cơ cấu chi phí đặt cuối tab.
const costQ = ({q: 'Chi phí nuôi và thức ăn gồm những gì?', id: 'pg-q-304', meta: '% tổng chi phí nuôi · % chi phí nguyên liệu thức ăn', take: ['ts-18', 'ts-19'], pair: true});

/* ===== Sản xuất ===== */

/* pg-311 Sản lượng cá tra lũy kế (Cục Thống kê) */
{const R = D.output?.rows || [];
 if (R.length >= 6) {
  const c = K.card('pg-311', 'Sản lượng cá tra lũy kế từ đầu năm (nghìn tấn)', 'mỗi điểm là một kỳ Cục Thống kê công bố · % so cùng kỳ theo số công bố');
  const years = [...new Set(R.map(r => r[0].slice(0, 4)))].sort().slice(-4);
  const at = (y, m) => R.find(r => r[0] === `${y}-${String(m).padStart(2, '0')}`);
  const render = k => {
    const yoy = k === 'yoy', unit = yoy ? '%' : 'nghìn tấn';
    c.querySelector('.chart-title').textContent = yoy ? 'Tăng trưởng sản lượng cá tra lũy kế so cùng kỳ (%)' : 'Sản lượng cá tra lũy kế từ đầu năm (nghìn tấn)';
    K.draw(c, {data: {labels: MONTHS.map(t => t.slice(1) + 'T'), datasets: years.map((y, j) => line(y, MONTHS.map((_, i) => at(y, i + 1)?.[yoy ? 3 : 2] ?? null),
        yearColor(j, years.length), {spanGaps: true, pointRadius: 3.5, pointHoverRadius: 5, borderWidth: j === years.length - 1 ? 2.6 : 1.8}))},
      options: {interaction: {mode: 'nearest', intersect: true}, plugins: {tooltip: {callbacks: {
          title: it => it[0].label + '/' + it[0].dataset.label,
          label: x => { const r = at(x.dataset.label, x.dataIndex + 1); return r ? `${nf(r[2], 1)} nghìn tấn` + (fin(r[3]) ? `, ${sg(r[3], 1)}% so cùng kỳ` : '') : ''; }}}},
        scales: {x: K.xAxis(), y: K.axis(unit, {beginAtZero: !yoy})}}});
  };
  K.seg(c, [['level', 'Sản lượng'], ['yoy', '% so cùng kỳ']], 'level', render); render('level');
  K.src(c, 'Cục Thống kê (báo cáo tình hình kinh tế – xã hội hằng tháng, quý)');
  const L = R.at(-1), Y = R.filter(r => r[1] === 12).at(-1);
  K.insight(c, `${L[1]}T/${L[0].slice(0, 4)} sản lượng cá tra ước ${nf(L[2], 1)} nghìn tấn, ${sg(L[3], 1)}% so cùng kỳ` +
    (Y && Y[0].slice(0, 4) !== L[0].slice(0, 4) ? `; cả năm ${Y[0].slice(0, 4)} đạt ${nf(Y[2], 1)} nghìn tấn (${sg(Y[3], 1)}%).` : '.'));
  items.prod.push({q: 'Sản lượng cá tra nuôi tăng bao nhiêu?', id: 'pg-q-311', meta: `nghìn tấn · lũy kế, đến ${L[1]}T/${L[0].slice(0, 4)} · cả nước`, take: ['pg-311']});
 }}

/* pg-312 Giá cá tra nguyên liệu */
{const F = WS.raw || [];
 if (F.filter(fin).length >= 26) {
  const c = K.card('pg-312', 'Giá cá tra nguyên liệu (nghìn đ/kg)', 'cá tra thịt trắng · giá theo tuần · Đồng Tháp, giá thấp trong khoảng giá VASEP · đường xám: cùng tuần năm trước');
  const render = span => {
    const [s, e] = windowFrom(['raw'], span), idx = range(s, e);
    drawWeekly(c, s, e, [
      line('Cá tra nguyên liệu', idx.map(i => F[i]), C.navy, {borderWidth: 2.4}),
      line('Cùng tuần năm trước', idx.map(i => yearAgo(F, i)), C.grey, {borderDash: [4, 3], borderWidth: 1.4})],
      {plugins: {tooltip: {callbacks: {title: weekTitle, label: x => `${x.dataset.label}: ${nf(x.parsed.y, 1)} nghìn đ/kg`}}},
       scales: {x: K.xAxis(), y: K.axis('nghìn đ/kg', {beginAtZero: false})}});
  };
  K.seg(c, [['12', '1 năm'], ['36', '3 năm'], ['all', 'Tất cả']], '36', render); render('36');
  K.src(c, 'WiData (giá cá tra thịt trắng, theo tuần)');
  const e = lastIdx(F), P = yearAgo(F, e), prevMax = Math.max(...F.slice(0, e).filter(fin)), first = WK[F.findIndex(fin)];
  K.insight(c, `Tuần từ ${day(WK[e])}: cá nguyên liệu ${nf(F[e], 1)} nghìn đ/kg` + (fin(P) ? ` (${sg(pct(F[e], P), 1)}% so cùng tuần năm trước)` : '') +
    (F[e] >= prevMax ? `, cao nhất kể từ ${first.slice(0, 4)}.` : `; đỉnh trước đó ${nf(prevMax, 1)} nghìn đ/kg.`));
  items.prod.push({q: 'Giá cá nguyên liệu đang ở đâu so với cùng kỳ?', id: 'pg-q-312', meta: `nghìn đ/kg · tuần, đến tuần ${day(WK[e])} · Đồng Tháp`, take: ['pg-312']});
 }}
// 02/12: bỏ ts-17 (cá giống dịch 7 tháng) — chuỗi dịch làm ô tóm tắt đầu tab đọc thành tháng tương lai; pg-301 đã có giá giống.

/* ===== Đầu ra ===== */

/* pg-321 Đơn giá phi lê cá tra vào Mỹ và giá cá nguyên liệu quy USD (không giả định tỷ lệ phi lê) */
{const V = col('us_fillet_usd'), Q = col('us_fillet_kg'), R = col('raw_vnd'), X = col('fx');
 const exp = MS.map((_, i) => fin(V[i]) && Q[i] ? V[i] / Q[i] : null), raw = MS.map((_, i) => fin(R[i]) && fin(X[i]) ? R[i] * 1000 / X[i] : null);
 const ratio = MS.map((_, i) => fin(exp[i]) && fin(raw[i]) ? exp[i] / raw[i] : null), e = lastIdx(ratio);
 if (ratio.filter(fin).length >= 12) {
  const c = K.card('pg-321', 'Giá phi lê cá tra vào Mỹ và giá cá nguyên liệu (USD/kg)', 'phi lê: đơn giá Mỹ nhập từ Việt Nam · cá nguyên liệu: nguyên con, quy USD theo tỷ giá trung tâm · trục phải: số lần');
  const render = span => {
    const s = span === 'all' ? ratio.findIndex(fin) : Math.max(0, e - Number(span) + 1), idx = range(s, e);
    K.draw(c, {data: {labels: idx.map(i => mon(MS[i])), datasets: [
        line('Phi lê cá tra vào Mỹ', idx.map(i => exp[i]), C.navy, {borderWidth: 2.4}),
        line('Cá nguyên liệu (nguyên con)', idx.map(i => raw[i]), C.gold, {borderWidth: 2.4}),
        line('Phi lê ÷ cá nguyên liệu (lần)', idx.map(i => ratio[i]), C.red, {yAxisID: 'y1', borderDash: [4, 3], borderWidth: 1.6})]},
      options: {plugins: {tooltip: {callbacks: {label: x => x.dataset.yAxisID === 'y1' ? `Phi lê ÷ cá nguyên liệu: ${nf(x.parsed.y, 2)} lần` : `${x.dataset.label}: ${nf(x.parsed.y, 2)} USD/kg`}}},
        scales: {x: K.xAxis(), y: K.axis('USD/kg', {beginAtZero: true}), y1: K.axis('lần', {position: 'right', beginAtZero: false, grid: {display: false}})}}});
  };
  K.seg(c, [['24', '2 năm'], ['36', '3 năm'], ['all', 'Tất cả']], '36', render); render('36');
  K.src(c, 'NOAA Fisheries (FOSS, nhập khẩu của Mỹ); WiData (giá cá tra thịt trắng, tỷ giá trung tâm)');
  const p = e - 12;
  K.insight(c, `${mon(MS[e])}: phi lê cá tra vào Mỹ ${nf(exp[e], 2)} USD/kg, cá nguyên liệu ${nf(raw[e], 2)} USD/kg, gấp ${nf(ratio[e], 2)} lần` +
    (p >= 0 && fin(ratio[p]) ? ` (cùng tháng năm trước ${nf(ratio[p], 2)} lần).` : '.'));
  items.out.push({q: 'Giá bán phi lê gấp mấy lần giá cá nguyên liệu?', id: 'pg-q-321', meta: `USD/kg · tháng, đến ${mon(MS[e])} · hàng vào Mỹ`, take: ['pg-321']});
 }}

/* pg-322 Giá cá nguyên liệu so với giá nguyên liệu thức ăn (quy VND, chỉ số đầu kỳ = 100; không gán tỷ trọng) */
{const R = col('raw_vnd'), X = col('fx'), S = col('soymeal_usd'), O = col('corn_usc'), F = col('fishmeal_usd');
 const vnd = a => MS.map((_, i) => fin(a[i]) && fin(X[i]) ? a[i] * X[i] : null);
 const SER = [['Cá tra nguyên liệu', R, C.navy, 2.6], ['Bã đậu nành', vnd(S), C.gold, 1.8], ['Ngô', vnd(O), C.light, 1.8], ['Bột cá', vnd(F), C.teal, 1.8]];
 const e = lastIdx(R);
 if (e >= 24) {
  const c = K.card('pg-322', 'Giá cá nguyên liệu so với giá nguyên liệu thức ăn (chỉ số)', 'tháng đầu kỳ = 100 · bã đậu nành (CBOT), ngô, bột cá: giá thế giới quy VND theo tỷ giá trung tâm · tab Chu kỳ dùng khô đậu IMF/FRED, hai nguồn cho số khác nhau');
  const render = span => {
    let s = Math.max(0, e - Number(span) + 1);
    while (s < e && !SER.every(x => fin(x[1][s]))) s++;
    const idx = range(s, e);
    K.draw(c, {data: {labels: idx.map(i => mon(MS[i])), datasets: SER.map(([n, a, cl, w]) => line(n, idx.map(i => fin(a[i]) ? a[i] / a[s] * 100 : null), cl, {borderWidth: w}))},
      options: {plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: ${nf(x.parsed.y, 0)}`}}}, scales: {x: K.xAxis(), y: K.axis(`${mon(MS[s])} = 100`, {beginAtZero: false})}}});
    const chg = ([n, a]) => { const j = lastIdx(a.slice(0, e + 1)); return `${n.toLowerCase()} ${sg(pct(a[j], a[s]), 0)}%`; };
    K.insight(c, `Từ ${mon(MS[s])} đến ${mon(MS[e])}: giá ${chg(SER[0])}, so với ${SER.slice(1).map(chg).join(', ')} (quy VND; bột cá đến ${mon(MS[lastIdx(F)])}).`);
  };
  K.seg(c, [['13', '1 năm'], ['37', '3 năm'], ['61', '5 năm']], '37', render); render('37');
  K.src(c, 'WiData (giá cá tra thịt trắng, CBOT, tỷ giá trung tâm); FRED (IMF, giá bột cá)');
  items.out.push({q: 'Giá cá có theo kịp chi phí thức ăn?', id: 'pg-q-322', meta: `chỉ số · tháng, đến ${mon(MS[e])}`, take: ['pg-322']});
 }}

const out = [];
for (const k of ['in', 'prod', 'out']) if (items[k].length) out.push({stage: k}, ...items[k]);
if (out.length) out.push(costQ); else out.push({stage: 'in'}, costQ);
K.section('chain', out);
})();
