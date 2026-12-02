/* Cá tra › Tổng quan ngành (00 Bản đồ ngành, 01 Triển vọng) + Tài chính ngành (01 Tài chính ngành, 02 Doanh nghiệp niêm yết).
   02/12/2026. Dữ liệu: window.PANG_OVERVIEW (scripts/build_pangasius_overview.py: VASEP có trích dẫn, WiData lưu nguyên văn,
   BCTN doanh nghiệp) + window.SEAFOOD_FIN (BCTC quý cộng gộp, nạp SAU file này → vẽ lúc DOMContentLoaded).
   Card pg-501…pg-549. Chỉ chart + nhận định tính từ dữ liệu; không có dữ liệu thì không tạo card / gỡ card. */
(() => {
'use strict';
if (document.body.dataset.seafoodLine !== 'pang' || !window.PangKit) return;
const K = window.PangKit, D = window.PANG_OVERVIEW, C = K.C;
const {nf, sg} = K;
const fin = v => typeof v === 'number' && Number.isFinite(v);
const FIRM = {VHC: '#13958a', ANV: '#2f6fd6', IDI: '#e07b1f', ACL: '#7b4fb8', AAM: '#5f7a8c'};
const qLab = p => 'Q' + p.slice(-1) + '/' + p.slice(2, 4);          // 2026Q3 → Q3/26
const ytdLab = m => Number(m.slice(5, 7)) + 'T/' + m.slice(2, 4);   // 2026-10 → 10T/26 (nhãn trục)
const ytdFull = m => Number(m.slice(5, 7)) + 'T/' + m.slice(0, 4);  // 2026-10 → 10T/2026 (câu nhận định)
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const MAP = [], OUT = [], FIN = [], LISTED = [];
const later = [];   // vẽ khi file dữ liệu nạp sau (SEAFOOD_FIN) đã có
const pctAxis = (title, extra) => K.axis(title, Object.assign({ticks: {font: K.font, callback: v => nf(v, 0) + '%'}}, extra || {}));

/* Giá cá tra nguyên liệu bình quân theo quý (từ quan sát tuần WiData). */
function fishQuarter() {
  const m = {};
  (D?.fish_w || []).forEach(([d, v]) => { const q = d.slice(0, 4) + 'Q' + Math.ceil(Number(d.slice(5, 7)) / 3); (m[q] = m[q] || []).push(v); });
  return Object.fromEntries(Object.entries(m).map(([q, a]) => [q, avg(a)]));
}

/* ---------- 00 Bản đồ ngành ---------- */
// pg-501 Kim ngạch xuất khẩu cá tra theo năm / lũy kế 2026 (VASEP).
{const E = D?.exports, fy = (E?.fy || []).filter(r => fin(r[1])), ytd = (E?.ytd || []).filter(r => r[0].startsWith('2026') && fin(r[1]));
 if (fy.length >= 3) {
  const c = K.card('pg-501', 'Kim ngạch xuất khẩu cá tra (triệu USD)', 'Toàn ngành · theo năm hoặc lũy kế từ đầu năm 2026');
  const render = k => {
   const rows = k === 'ytd' ? ytd : fy, labs = rows.map(r => k === 'ytd' ? ytdLab(r[0]) : String(r[0]));
   K.draw(c, {data: {labels: labs, datasets: [
     {type: 'bar', label: k === 'ytd' ? 'Lũy kế 2026 (triệu USD)' : 'Kim ngạch năm (triệu USD)', data: rows.map(r => r[1]), backgroundColor: rows.map((r, i) => i === rows.length - 1 ? C.navy : C.light), borderRadius: 4, yAxisID: 'y', order: 2},
     {type: 'line', label: '% so cùng kỳ', data: rows.map(r => fin(r[2]) ? r[2] : null), borderColor: C.red, backgroundColor: C.red, borderWidth: 2, pointRadius: 3, spanGaps: true, yAxisID: 'y1', order: 1}]},
    options: {plugins: {tooltip: {callbacks: {label: x => x.dataset.yAxisID === 'y1' ? `% so cùng kỳ: ${sg(x.raw, 0)}%` : `${x.dataset.label}: ${nf(x.raw, 0)}`}}},
     scales: {x: K.xAxis(), y: K.axis('triệu USD', {beginAtZero: true}), y1: pctAxis('% so cùng kỳ', {position: 'right', grid: {display: false}})}}});
  };
  if (ytd.length >= 2) K.seg(c, [['fy', 'Theo năm'], ['ytd', 'Lũy kế 2026']], 'fy', render);
  render('fy');
  const last = fy.at(-1), peak = fy.reduce((a, b) => b[1] > a[1] ? b : a), lo = fy.reduce((a, b) => b[1] < a[1] ? b : a), y = ytd.at(-1);
  K.insight(c, `Năm ${last[0]} xuất khẩu cá tra đạt ${nf(last[1], 0)} triệu USD (${sg(last[2], 0)}% so năm trước), ${last === peak ? 'cao nhất' : `thấp hơn đỉnh ${peak[0]} (${nf(peak[1], 0)} triệu USD), cao hơn đáy ${lo[0]} (${nf(lo[1], 0)} triệu USD)`} trong giai đoạn ${fy[0][0]}–${last[0]}.`
   + (y ? ` Lũy kế ${ytdFull(y[0])} đạt ${nf(y[1], 0)} triệu USD, ${sg(y[2], 0)}% so cùng kỳ.` : ''));
  K.src(c, 'VASEP (số Hải quan), bài tổng kết năm và bản tin tháng; lũy kế 10T/2026 theo câu "còn cách mốc 2 tỷ USD 36 triệu USD"');
  MAP.push({q: 'Xuất khẩu cá tra lớn cỡ nào, năm nay đang đi đâu?', id: 'pg-q-501', meta: `triệu USD · năm ${fy[0][0]}–${last[0]} và lũy kế 2026 · toàn ngành`, take: ['pg-501']});
 }}

// pg-502 Doanh nghiệp cá tra niêm yết: doanh thu × biên gộp × LNST (WiData BCTC quý).
{const F = D?.firms || {}, ts = Object.keys(FIRM).filter(t => F[t]);
 const sum = (t, qs) => { const r = qs.map(q => F[t]?.[q]); if (r.some(x => !x || !fin(x[0]) || !fin(x[1]) || !fin(x[2]))) return null; return r.reduce((a, x) => [a[0] + x[0], a[1] + x[1], a[2] + x[2]], [0, 0, 0]); };
 const PER = [['2025', 'Năm 2025', ['2025Q1', '2025Q2', '2025Q3', '2025Q4']], ['9T26', '9T/2026', ['2026Q1', '2026Q2', '2026Q3']]]
  .filter(p => ts.filter(t => sum(t, p[2])).length >= 3);
 if (PER.length) {
  const c = K.card('pg-502', 'Doanh thu và biên gộp doanh nghiệp cá tra niêm yết', 'Trục ngang: doanh thu thuần (tỷ đồng, thang log) · trục dọc: biên gộp (%) · kích thước: LNST cổ đông công ty mẹ');
  c.querySelector('.pang-cv').classList.add('tall');
  const pts = k => { const p = PER.find(x => x[0] === k); return ts.map(t => { const s = sum(t, p[2]); return s && s[0] > 0 ? {t, rev: s[0], gm: s[1] / s[0] * 100, np: s[2]} : null; }).filter(Boolean); };
  const render = k => {
   const P = pts(k), mx = Math.max(...P.map(p => Math.abs(p.np)), 1);
   K.draw(c, {type: 'bubble', data: {datasets: P.map(p => ({label: p.t, data: [{x: p.rev, y: p.gm, r: 5 + 22 * Math.sqrt(Math.abs(p.np) / mx), np: p.np}], backgroundColor: FIRM[p.t] + 'aa', borderColor: FIRM[p.t]}))},
    options: {interaction: {mode: 'nearest', intersect: true}, plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: doanh thu ${nf(x.raw.x, 0)} tỷ đ · biên gộp ${nf(x.raw.y, 1)}% · LNST cổ đông mẹ ${nf(x.raw.np, 0)} tỷ đ`}}},
     scales: {x: K.axis('Doanh thu thuần (tỷ đồng)', {type: 'logarithmic', ticks: {font: K.font, callback: v => [100, 300, 1000, 3000, 10000, 30000].includes(v) ? nf(v, 0) : ''}}), y: pctAxis('Biên gộp (%)', {beginAtZero: true})}}});
   const top = P.reduce((a, b) => b.rev > a.rev ? b : a), hi = P.reduce((a, b) => b.gm > a.gm ? b : a), lo = P.reduce((a, b) => b.gm < a.gm ? b : a);
   K.insight(c, `${PER.find(x => x[0] === k)[1]}: ${top.t} lớn nhất với doanh thu ${nf(top.rev, 0)} tỷ đồng, biên gộp ${nf(top.gm, 1)}%; biên gộp cao nhất là ${hi.t} (${nf(hi.gm, 1)}%), thấp nhất ${lo.t} (${nf(lo.gm, 1)}%).`);
  };
  K.seg(c, PER.map(p => [p[0], p[1]]), PER[0][0], render); render(PER[0][0]);
  K.src(c, 'WiData (BCTC quý hợp nhất; AAM báo cáo riêng lẻ): doanh thu thuần, lợi nhuận gộp, LNST cổ đông công ty mẹ, cộng các quý');
  MAP.push({q: 'Doanh nghiệp cá tra niêm yết lớn cỡ nào, biên gộp ra sao?', id: 'pg-q-502', meta: 'tỷ đồng, % · năm 2025 hoặc 9T/2026 · VHC, ANV, IDI, ACL, AAM', take: ['pg-502']});
 }}

/* ---------- 01 Triển vọng: biến cần theo dõi ---------- */
// pg-511 Giá cá nguyên liệu so với đơn giá EU nhập phi lê từ Việt Nam (% so cùng kỳ).
{const FM = Object.fromEntries((D?.fish_m || []).map(r => [r[0], r[1]])), EU = Object.fromEntries((D?.eu_0304 || []).map(r => [r[0], r[1] / r[2]]));
 const yo = (S, m) => { const p = String(Number(m.slice(0, 4)) - 1) + m.slice(4); return fin(S[m]) && fin(S[p]) && S[p] > 0 ? (S[m] / S[p] - 1) * 100 : null; };
 const ms = [...new Set([...Object.keys(FM), ...Object.keys(EU)])].sort().filter(m => fin(yo(FM, m)) || fin(yo(EU, m))).slice(-24);
 if (ms.length > 6) {
  const c = K.card('pg-511', 'Giá cá nguyên liệu so với giá xuất khẩu (% so cùng kỳ)', 'Giá cá tra thịt trắng (bình quân các tuần trong tháng) và đơn giá EU nhập phi lê cá HS 0304 từ Việt Nam (EUR/kg)');
  const a = ms.map(m => yo(FM, m)), b = ms.map(m => yo(EU, m));
  K.draw(c, {type: 'line', data: {labels: ms.map(m => K.mon(m)), datasets: [
    {label: 'Giá cá tra nguyên liệu', data: a, borderColor: C.gold, backgroundColor: C.gold, borderWidth: 2.4, pointRadius: 0, spanGaps: false},
    {label: 'Đơn giá EU nhập từ Việt Nam', data: b, borderColor: C.navy, backgroundColor: C.navy, borderWidth: 2.4, pointRadius: 0, spanGaps: false}]},
   options: {plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: ${sg(x.raw, 1)}%`}}}, scales: {x: K.xAxis(), y: pctAxis('% so cùng kỳ')}}});
  const both = ms.filter((m, i) => fin(a[i]) && fin(b[i])).at(-1), lf = ms.filter((m, i) => fin(a[i])).at(-1);
  let t = '';
  if (both) { const i = ms.indexOf(both), gap = a[i] - b[i]; t = `${K.mon(both)}: giá cá nguyên liệu ${sg(a[i], 1)}% so cùng kỳ, đơn giá EU ${sg(b[i], 1)}%; mức thay đổi của giá cá ${gap >= 0 ? 'cao hơn' : 'thấp hơn'} giá bán ${nf(Math.abs(gap), 1)} điểm %.`; }
  if (lf && lf !== both) { const i = ms.indexOf(lf); t += ` Giá cá ${K.mon(lf)} ${sg(a[i], 1)}% so cùng kỳ.`; }
  if (t) K.insight(c, t.trim());
  K.src(c, 'WiData (giá cá tra thịt trắng, nghìn đ/kg; EU27 nhập HS 0304 từ Việt Nam: giá trị EUR ÷ khối lượng kg)');
  OUT.push({q: 'Giá cá nguyên liệu có tăng nhanh hơn giá bán?', id: 'pg-q-511', meta: '% so cùng kỳ · theo tháng · HS 0304 là phi lê cá mọi loài, cá tra là phần lớn hàng Việt Nam', take: ['pg-511']});
 }}

// pg-512 Tăng trưởng lũy kế 2026 theo thị trường (VASEP ghi sẵn % so cùng kỳ).
{const M = D?.exports?.mkt_ytd || {}, order = [['TOTAL', C.ink], ['CHN', C.red], ['USA', C.navy], ['BRA', C.gold], ['EU', C.teal]].filter(([k]) => M[k]?.pts?.length);
 const ms = [...new Set(order.flatMap(([k]) => M[k].pts.map(p => p[0])))].sort();
 if (M.TOTAL && order.length >= 2 && ms.length >= 3) {
  const c = K.card('pg-512', 'Tăng trưởng xuất khẩu cá tra lũy kế 2026 theo thị trường (% so cùng kỳ)', 'Lũy kế từ đầu năm · Trung Quốc = đại lục');
  const at = k => Object.fromEntries(M[k].pts.map(p => [p[0], p[1]]));
  K.draw(c, {type: 'line', data: {labels: ms.map(ytdLab), datasets: order.map(([k, col]) => ({label: M[k].name, data: ms.map(m => at(k)[m] ?? null), borderColor: col, backgroundColor: col, borderWidth: k === 'TOTAL' ? 3 : 2, pointRadius: 3, spanGaps: true}))},
   options: {plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: ${sg(x.raw, 0)}%`}}}, scales: {x: K.xAxis(), y: pctAxis('% so cùng kỳ')}}});
  const last = k => M[k]?.pts.at(-1), T = last('TOTAL'), CN = last('CHN'), US = last('USA'), cn0 = M.CHN?.pts[0];
  let t = `Lũy kế ${ytdFull(T[0])}: toàn ngành ${sg(T[1], 0)}%`;
  if (CN) t += `, Trung Quốc ${sg(CN[1], 0)}%${CN[0] !== T[0] ? ` (${ytdFull(CN[0])})` : ''}`;
  if (US) t += `, Mỹ ${sg(US[1], 0)}%${US[0] !== T[0] ? ` (${ytdFull(US[0])})` : ''}`;
  t += '.';
  if (CN && cn0 && cn0 !== CN) t += ` Mức tăng sang Trung Quốc ${CN[1] < cn0[1] ? 'thu hẹp' : 'mở rộng'} từ ${sg(cn0[1], 0)}% (${ytdFull(cn0[0])}).`;
  K.insight(c, t);
  K.src(c, 'VASEP (số Hải quan), bản tin xuất khẩu cá tra hằng tháng 2026');
  OUT.push({q: 'Thị trường nào kéo, thị trường nào ghìm xuất khẩu năm nay?', id: 'pg-q-512', meta: '% lũy kế so cùng kỳ · 2026 · mỗi thị trường theo kỳ VASEP công bố', take: ['pg-512']});
 }}

// pg-513 Biên gộp rổ cá tra (VHC, ANV, IDI) theo quý so với giá cá nguyên liệu bình quân quý — SEAFOOD_FIN nạp sau.
const hasFin = !!document.querySelector('script[src*="seafood-financials"]');
if (hasFin && D?.fish_w?.length) {
 const c = K.card('pg-513', 'Biên gộp doanh nghiệp cá tra và giá cá nguyên liệu theo quý', 'Biên gộp = Σ lãi gộp ÷ Σ doanh thu thuần VHC, ANV, IDI (%) · giá cá tra thịt trắng bình quân quý (nghìn đ/kg)');
 OUT.push({q: 'Biên gộp doanh nghiệp đi theo giá cá nguyên liệu thế nào?', id: 'pg-q-513', meta: '%, nghìn đ/kg · theo quý · BCTC hợp nhất, giá cá bình quân các tuần trong quý', take: ['pg-513']});
 later.push(() => {
  const F = window.SEAFOOD_FIN, P = F?.periods || [], FQ = fishQuarter(), T = ['VHC', 'ANV', 'IDI'].filter(t => F?.data?.[t]);
  if (T.length < 3) { c.remove(); return; }
  const gm = P.map((p, i) => { let r = 0, g = 0; for (const t of T) { const a = F.data[t].revenue?.[i], b = F.data[t].gross?.[i]; if (!fin(a) || !fin(b) || a <= 0) return null; r += a; g += b; } return g / r * 100; });
  const idx = P.map((p, i) => i).filter(i => fin(gm[i]) && fin(FQ[P[i]]));
  if (idx.length < 6) { c.remove(); return; }
  const qs = idx.map(i => P[i]);
  K.draw(c, {data: {labels: qs.map(qLab), datasets: [
    {type: 'line', label: 'Biên gộp VHC + ANV + IDI (%)', data: idx.map(i => gm[i]), borderColor: C.navy, backgroundColor: C.navy, borderWidth: 2.6, pointRadius: 2, yAxisID: 'y'},
    {type: 'line', label: 'Giá cá tra nguyên liệu (nghìn đ/kg)', data: qs.map(q => FQ[q]), borderColor: C.gold, backgroundColor: C.gold, borderWidth: 2, borderDash: [5, 4], pointRadius: 0, yAxisID: 'y1'}]},
   options: {plugins: {tooltip: {callbacks: {label: x => x.dataset.yAxisID === 'y' ? `Biên gộp: ${nf(x.raw, 1)}%` : `Giá cá: ${nf(x.raw, 1)} nghìn đ/kg`}}},
    scales: {x: K.xAxis(), y: pctAxis('Biên gộp (%)'), y1: K.axis('nghìn đ/kg', {position: 'right', grid: {display: false}})}}});
  const q = qs.at(-1), pq = String(Number(q.slice(0, 4)) - 1) + q.slice(4), i = P.indexOf(q), j = P.indexOf(pq);
  let t = `${qLab(q)}: biên gộp rổ ${nf(gm[i], 1)}%`;
  if (j >= 0 && fin(gm[j])) t += ` (cùng kỳ ${nf(gm[j], 1)}%)`;
  t += `, giá cá bình quân ${nf(FQ[q], 1)} nghìn đ/kg`;
  if (fin(FQ[pq])) t += ` (cùng kỳ ${nf(FQ[pq], 1)})`;
  K.insight(c, t + '.');
  K.src(c, 'WiData (BCTC quý hợp nhất VHC, ANV, IDI; giá cá tra thịt trắng)');
 });
}

/* ---------- Tài chính ngành › 01 ---------- */
// pg-531 Số ngày tồn kho / giá trị tồn kho theo doanh nghiệp (SEAFOOD_FIN).
if (hasFin) {
 const c = K.card('pg-531', 'Tồn kho doanh nghiệp cá tra theo quý', 'Số ngày tồn kho = tồn kho cuối quý ÷ giá vốn 4 quý gần nhất × 365 · hoặc giá trị tồn kho (tỷ đồng)');
 FIN.push({q: 'Hàng tồn kho của doanh nghiệp cá tra đang dồn lên hay giải phóng?', num: '1.8', id: 'pg-q-531', meta: 'ngày hoặc tỷ đồng · cuối quý · BCTC hợp nhất', take: ['pg-531']});
 later.push(() => {
  const F = window.SEAFOOD_FIN, P = F?.periods || [], T = ['VHC', 'ANV', 'IDI'].filter(t => F?.data?.[t]?.inventory);
  if (!T.length) { c.remove(); return; }
  const days = t => P.map((p, i) => { const inv = F.data[t].inventory[i], cg = F.data[t].cogs || []; if (i < 3 || !fin(inv)) return null; const s = cg.slice(i - 3, i + 1); if (s.some(v => !fin(v))) return null; const tot = s.reduce((a, b) => a + b, 0); return tot > 0 ? inv / tot * 365 : null; });
  const DY = Object.fromEntries(T.map(t => [t, days(t)]));
  const from = Math.max(0, P.length - 20), qs = P.slice(from);
  const render = k => {
   if (k === 'abs') K.draw(c, {type: 'bar', data: {labels: qs.map(qLab), datasets: T.map(t => ({label: t, data: qs.map((p, j) => F.data[t].inventory[from + j] ?? null), backgroundColor: FIRM[t], stack: 's'}))},
    options: {plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: ${nf(x.raw, 0)} tỷ đ`}}}, scales: {x: K.xAxis({stacked: true}), y: K.axis('tỷ đồng', {stacked: true})}}});
   else K.draw(c, {type: 'line', data: {labels: qs.map(qLab), datasets: T.map(t => ({label: t, data: qs.map((p, j) => DY[t][from + j]), borderColor: FIRM[t], backgroundColor: FIRM[t], borderWidth: 2.2, pointRadius: 0}))},
    options: {plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: ${nf(x.raw, 0)} ngày`}}}, scales: {x: K.xAxis(), y: K.axis('ngày', {beginAtZero: true})}}});
  };
  K.seg(c, [['days', 'Số ngày tồn kho'], ['abs', 'Giá trị tồn kho']], 'days', render); render('days');
  const li = P.length - 1, pi = li - 4, part = T.filter(t => fin(DY[t][li])).map(t => `${t} ${nf(DY[t][li], 0)} ngày${fin(DY[t][pi]) ? ` (${sg(DY[t][li] - DY[t][pi], 0)} ngày so cùng kỳ)` : ''}`);
  if (part.length) K.insight(c, `${qLab(P[li])}: ${part.join(', ')}.`);
  K.src(c, 'WiData (BCTC quý hợp nhất: hàng tồn kho cuối kỳ, giá vốn hàng bán)');
 });
}

/* ---------- Tài chính ngành › 02 Doanh nghiệp niêm yết ---------- */
// pg-541 Cơ cấu thị trường xuất khẩu cá tra của doanh nghiệp so với toàn ngành (BCTN + VASEP).
{const FMK = D?.firm_markets || [], IND = D?.industry_mkt_2025;
 const GRP = [['USA', 'Mỹ', C.navy], ['CHN', 'Trung Quốc', C.red], ['EU', 'EU', C.teal], ['MEX', 'Mexico', C.gold], ['CAN', 'Canada', C.plum], ['GBR', 'Anh', '#5b8def'], ['AUS', 'Australia', '#e08a2e'], ['JPN', 'Nhật Bản', C.light], ['REST', 'Thị trường khác', C.pale]];
 const EUC = new Set(['DEU', 'ESP', 'BEL', 'NLD', 'FRA', 'ITA', 'POL', 'AUT', 'SWE', 'DNK']);
 const key = c => c === 'CHN_HKG' || c === 'CHN' ? 'CHN' : EUC.has(c) ? 'EU' : GRP.some(g => g[0] === c) ? c : 'REST';
 const rows = FMK.map(r => { const v = {}; r.shares.forEach(([code, , pct]) => { const k = key(code); v[k] = (v[k] || 0) + pct; }); const s = Object.values(v).reduce((a, b) => a + b, 0); if (s < 99.5) v.REST = (v.REST || 0) + (100 - s); return {lab: `${r.ticker} ${r.period}`, t: r.ticker, p: r.period, v}; });
 if (IND && IND.total > 0) rows.unshift({lab: 'Toàn ngành 2025', t: 'ALL', p: '2025', v: {USA: IND.USA / IND.total * 100, CHN: IND.CHN / IND.total * 100, REST: 100 - (IND.USA + IND.CHN) / IND.total * 100}});
 if (rows.filter(r => r.t !== 'ALL').length) {
  const c = K.card('pg-541', 'Cơ cấu thị trường xuất khẩu cá tra: doanh nghiệp so với toàn ngành (%)', '% kim ngạch xuất khẩu cá tra · năm · Trung Quốc của doanh nghiệp gồm Hồng Kông');
  c.querySelector('.pang-cv').classList.add('tall');
  const G = GRP.filter(([k]) => rows.some(r => fin(r.v[k])));
  K.draw(c, {type: 'bar', data: {labels: rows.map(r => r.lab), datasets: G.map(([k, n, col]) => ({label: n, data: rows.map(r => fin(r.v[k]) ? r.v[k] : null), backgroundColor: col, stack: 's'}))},
   options: {indexAxis: 'y', interaction: {mode: 'nearest', intersect: true}, plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: ${nf(x.raw, 1)}%`}}},
    scales: {x: pctAxis('', {stacked: true, max: 100, min: 0}), y: K.axis('', {stacked: true, grid: {display: false}})}}});
  const ind = rows.find(r => r.t === 'ALL'), vhc = rows.filter(r => r.t === 'VHC').sort((a, b) => a.p < b.p ? -1 : 1).at(-1);
  if (vhc && ind) K.insight(c, `${vhc.lab}: Mỹ chiếm ${nf(vhc.v.USA, 0)}% kim ngạch cá tra, Trung Quốc ${nf(vhc.v.CHN || 0, 0)}%; toàn ngành năm 2025: Mỹ ${nf(ind.v.USA, 0)}%, Trung Quốc ${nf(ind.v.CHN, 0)}%.`);
  else if (vhc) K.insight(c, `${vhc.lab}: Mỹ chiếm ${nf(vhc.v.USA, 0)}% kim ngạch xuất khẩu cá tra.`);
  K.src(c, 'Báo cáo thường niên Vĩnh Hoàn 2023–2025, I.D.I 2025 (tỷ trọng thị trường xuất khẩu cá tra); VASEP (toàn ngành năm 2025)');
  LISTED.push({q: 'Doanh nghiệp bán cá tra sang đâu, khác toàn ngành thế nào?', id: 'pg-q-541', meta: '% kim ngạch xuất khẩu cá tra · năm · theo báo cáo thường niên', take: ['pg-541']});
 }}

if (MAP.length) K.section('map', MAP);
if (OUT.length) K.section('outlook', OUT);
if (FIN.length) K.section('fin', FIN);
if (LISTED.length) K.section('listed', LISTED);
if (later.length) {
 const go = () => later.forEach(f => { try { f(); } catch (e) { console.error('[pang-overview]', e); } });
 // Script defer chạy lúc readyState = 'interactive', TRƯỚC seafood-financials.js → chờ DOMContentLoaded (sau mọi script defer).
 if (document.readyState !== 'complete' && !window.SEAFOOD_FIN) document.addEventListener('DOMContentLoaded', go); else go();
}
})();
