/* Cá tra › Thị trường xuất khẩu (Global Pangasius Market Intelligence) — giai đoạn 2: sub-tab EU & Anh, Mỹ Latinh, ASEAN.
   Đăng ký qua window.PangGMI.register (app/pang-gmi.js), dùng PangGMI.lib. Dữ liệu: UN Comtrade, nước nhập báo cáo (CIF),
   HS6 cá da trơn 030462/030324 = proxy cá tra (Level B, không phải số cá tra chính xác); không trộn với xuất khẩu FOB Việt Nam.
   Chart chỉ dựng khi core.chart_plan (scripts/build_pangasius_gmi.py) báo đủ dữ liệu; lý do chưa dựng ở data/pangasius/market/coverage.md.
   EU27 là phạm vi cố định (nhập ngoài khối); không cộng thương mại nội khối. Nước thành viên chỉ có dòng nhập từ Việt Nam/Trung Quốc. */
(() => {
'use strict';
const G = window.PangGMI; if (!G || !G.lib) return;
const L = G.lib, { CORE, K, st, load, has, mlist, A, pad, roll, yoy, div, lastI, sumArr, cut, win, pc, pp, newCard, reg, tracker, shareArea, pctLine, heatmap, kpi, el, summary, grid, holidayCard, seasonCard, marketSummary, lineDs, barDs, tipPct, PCOL } = L;
const { C, nf, sg, mon } = K;
if (!CORE || !CORE.chart_plan) return;
const fin = Number.isFinite;
const CAT = ['h030462', 'h030324'], FIL = ['h030462'], WHL = ['h030324'], TIL = ['h030461', 'h030323'];
const WH = [['h030462', 'Cá da trơn phi lê', C.navy], ['h030461', 'Rô phi phi lê', C.red], ['h030471', 'Cá tuyết phi lê', C.plum], ['h030472', 'Haddock phi lê', C.grey], ['h030474', 'Hake phi lê', C.teal], ['h030475', 'Minh thái phi lê', C.gold]];
const WINS = { '1Y': 12, '3Y': 36, '5Y': 60, '10Y': 120, All: 1e9 };
const winN = () => WINS[st.win] || 60;
const plan = (tab, id) => (CORE.chart_plan[tab] || []).find(c => c.id === id && c.ok);
const tabOK = tab => (CORE.chart_plan[tab] || []).some(c => c.ok);
const ok = t => (t && !/NaN|Infinity|undefined|—/.test(t)) ? t : '';
const r3yoy = a => yoy(roll(a, 3));
const LVB = '<span class="gmi-lv">Level B</span>';

/* nạp mọi thị trường mà kế hoạch chart của sub-tab dùng; mảng cùng trục tháng từ 2015-01 */
async function loadTab(tab) {
  const ks = [...new Set((CORE.chart_plan[tab] || []).filter(c => c.ok).flatMap(c => c.markets))].filter(has);
  const order = (CORE.tabs.find(t => t.k === tab) || {}).markets || ks;
  const raws = await Promise.all(ks.map(load)), N = Math.max(...raws.map(r => r.n)), months = mlist('2015-01', N), M = {};
  raws.forEach(r => {
    const j = Math.max(0, order.indexOf(r.market));
    M[r.market] = { mk: r.market, r, label: CORE.markets[r.market].label, color: PCOL[j % PCOL.length], last: r.last_i, first: r.mask.findIndex(x => !x),
      g: (prods, pt, f) => pad(A(r, prods.filter(p => r.series[p + '|' + pt]), pt, f), N), hasP: (p, pt) => !!r.series[p + '|' + pt] };
  });
  const rank = m => { const a = roll(m.g(CAT, 'VN', 'q'), 12), i = lastI(a); return i < 0 ? 0 : a[i]; };
  const list = id => { const p = plan(tab, id); return p ? p.markets.filter(k => M[k]).map(k => M[k]).sort((a, b) => rank(b) - rank(a)) : []; };
  return { M, N, months, list };
}
function foot(c, ms, months, extra) {
  /* chart-source.js rút gọn dòng nguồn (bỏ kỳ, ngoặc) nên kỳ dữ liệu ghi ở dòng phụ dưới tiêu đề */
  K.src(c, `UN Comtrade, nước nhập báo cáo, giá CIF; Level B: HS6 cá da trơn là proxy, không phải số cá tra chính xác${extra ? '; ' + extra : ''}`);
  const sub = c.querySelector('.chart-sub') || c.querySelector('.chart-title').insertAdjacentElement('afterend', el('chart-sub'));
  sub.querySelector('.gmi-per')?.remove();
  sub.append(el('gmi-per', ` · Kỳ dữ liệu: ${ms.map(m => `${m.label} ${mon(months[m.first])}–${mon(months[m.last])}`).join(', ')} · cập nhật ${ms[0].r.fetched.split('-').reverse().join('/')}`, 'span'));
}
/* nút chọn thị trường trong card; trả về getter. redraw gắn sau khi chart đăng ký */
function picker(c, ms) {
  const o = { cur: ms[0].mk, redraw: null };
  if (ms.length > 1) K.seg(c, ms.map(m => [m.mk, m.label]), o.cur, k => { o.cur = k; o.redraw && o.redraw(); });
  return o;
}
const lastReg = tab => st.redraw[tab].at(-1);
function trackIns(label) {
  return D => {
    const s = D.series[0], v3 = roll(s.v, 3), q3 = roll(s.q, 3), i = Math.min(lastI(v3), D.last); if (i < 12) return '';
    if (!(v3[i - 12] > 0 && q3[i - 12] > 0 && q3[i] > 0)) return '';
    const yv = v3[i] / v3[i - 12] - 1, yq = q3[i] / q3[i - 12] - 1, up = (v3[i] / q3[i]) / (v3[i - 12] / q3[i - 12]) - 1;
    return ok(`${label || s.label}, 3 tháng đến ${mon(D.months[i])}: ${nf(v3[i] / 1e6, 2)} triệu USD (${pc(yv, 0)} so cùng kỳ), sản lượng ${pc(yq, 0)}, đơn giá ${nf(v3[i] / q3[i], 2)} USD/kg (${pc(up, 0)}).` +
      (Math.abs(yq) > Math.abs(up) ? ' Biến động chủ yếu do sản lượng.' : ' Biến động chủ yếu do đơn giá.'));
  };
}
/* tracker một thị trường chọn được: VN vs mọi nước */
function marketTracker(tab, c, ms, months, title, prods) {
  const o = picker(c, ms), m = () => ms.find(x => x.mk === o.cur);
  tracker(tab, c, () => ({ months, last: m().last, series: [{ label: `${m().label} — từ Việt Nam`, v: m().g(prods, 'VN', 'v'), q: m().g(prods, 'VN', 'q'), color: C.navy },
    ...(m().hasP(prods[0], 'ALL') ? [{ label: `${m().label} — mọi nước`, v: m().g(prods, 'ALL', 'v'), q: m().g(prods, 'ALL', 'q'), color: C.light }] : []),
    ...(m().hasP(prods[0], 'CN') ? [{ label: `${m().label} — từ Trung Quốc`, v: m().g(prods, 'CN', 'v'), q: m().g(prods, 'CN', 'q'), color: C.red }] : [])] }),
  { title, insight: D => trackIns(`${m().label}: nhập từ Việt Nam`)(D) });
  o.redraw = lastReg(tab); return o;
}
/* heatmap R3M YoY theo nước (sửa lại class để vẽ lại được khi đổi khung thời gian) */
function heat(tab, c, ms, months) {
  let hm = 'v';
  const f = m => { const v = roll(m.g(CAT, 'VN', 'v'), 3), q = roll(m.g(CAT, 'VN', 'q'), 3); return yoy(hm === 'v' ? v : hm === 'q' ? q : div(v, q)); };
  const d = () => {
    const h = c.querySelector('.gmi-heat'); if (h) h.className = 'pang-cv';
    const rows = ms.map(m => ({ label: m.label, a: f(m) })); heatmap(c, months, rows, Math.min(36, winN()));
    const t = rows.map(r => ({ r, i: lastI(r.a) })).filter(z => z.i >= 0).map(z => ({ ...z, y: z.r.a[z.i] })).sort((a, b) => b.y - a.y);
    if (t.length > 1) K.insight(c, ok(`Kỳ mới nhất từng nước: ${t[0].r.label} ${pc(t[0].y, 0)} (${mon(months[t[0].i])}), ${t.at(-1).r.label} ${pc(t.at(-1).y, 0)} (${mon(months[t.at(-1).i])}) so cùng kỳ (R3M, ${hm === 'v' ? 'kim ngạch' : hm === 'q' ? 'sản lượng' : 'đơn giá'}).`));
  };
  K.seg(c, [['v', 'Kim ngạch'], ['q', 'Sản lượng'], ['p', 'Đơn giá']], 'v', k => { hm = k; d(); });
  reg(tab, d);
}
/* đóng góp tăng trưởng R3M YoY (kim ngạch nhập từ VN) — chỉ các tháng mọi nước đều có số */
function contribIdx(ms, from, to) {
  const r3 = ms.map(m => roll(m.g(CAT, 'VN', 'v'), 3)), idx = [];
  for (let i = Math.max(from, 14); i <= to; i++) if (r3.every(a => a[i] != null && a[i - 12] != null) && r3.reduce((s, a) => s + a[i - 12], 0) > 0) idx.push(i);
  return { r3, idx };
}
function contrib(tab, c, ms, months, region) {
  reg(tab, () => {
    const ref = Math.min(...ms.map(m => m.last)), [i0, i1] = win(months.length, ref), { r3, idx } = contribIdx(ms, i0, i1); if (!idx.length) return;
    const bse = idx.map(i => r3.reduce((s, a) => s + a[i - 12], 0));
    const ds = ms.map((m, j) => barDs(m.label, idx.map((i, k) => (r3[j][i] - r3[j][i - 12]) / bse[k] * 100), m.color, { stack: 'a' }));
    const tot = idx.map((_, k) => ds.reduce((s, d) => s + d.data[k], 0));
    K.draw(c, { data: { labels: idx.map(i => mon(months[i])), datasets: [...ds, lineDs('Tổng', tot, C.ink, { borderWidth: 1.6, order: 0 })] }, options: { plugins: { tooltip: { callbacks: { label: x => x.raw == null ? null : `${x.dataset.label}: ${sg(x.raw, 1)} điểm %` } } }, scales: { x: K.xAxis({ stacked: true }), y: K.axis('điểm %', { stacked: true }) } } });
    const k = idx.length - 1, best = ds.map((d, j) => ({ j, v: d.data[k] })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
    K.insight(c, ok(`${mon(months[idx[k]])}: nhập từ Việt Nam của ${ms.length} nước ${region} ${sg(tot[k], 1)}% so cùng kỳ (R3M), trong đó ${ms[best.j].label} đóng góp ${sg(best.v, 1)} điểm %.`));
  });
}
/* thị phần Việt Nam theo nước */
function vnShare(tab, c, ms, months, prods, what) {
  const last = Math.max(...ms.map(m => m.last));
  pctLine(tab, c, () => ({ months, last, series: ms.map(m => ({ label: m.label, color: m.color, a: div(roll(m.g(prods, 'VN', 'q'), 3), roll(m.g(prods, 'ALL', 'q'), 3)) })) }), { unit: '% sản lượng nhập', insight: D => {
    const t = D.series.map((s, j) => ({ s, i: lastI(s.a) })).filter(z => z.i >= 0);
    if (!t.length) return '';
    const a = t.sort((x, y) => y.s.a[y.i] - x.s.a[x.i]), d = a[0].s.a[a[0].i - 12];
    return ok(`Việt Nam chiếm ${nf(a[0].s.a[a[0].i] * 100, 0)}% sản lượng ${what} nhập vào ${a[0].s.label} (3 tháng đến ${mon(months[a[0].i])}${d != null ? `; ${pp(a[0].s.a[a[0].i] - d)} so cùng kỳ` : ''})` + (a.length > 1 ? `, thấp nhất ${a.at(-1).s.label} ${nf(a.at(-1).s.a[a.at(-1).i] * 100, 0)}%.` : '.'));
  } });
}
/* giá tương đối các loại cá thịt trắng (mọi nước) của một thị trường chọn được */
function relPrice(tab, c, ms, months, title) {
  const o = picker(c, ms), m = () => ms.find(x => x.mk === o.cur), prods = () => WH.filter(([p]) => m().hasP(p, 'ALL') && lastI(m().g([p], 'ALL', 'q')) >= 0);
  tracker(tab, c, () => ({ months, last: m().last, series: prods().map(([p, label, color]) => ({ label, v: m().g([p], 'ALL', 'v'), q: m().g([p], 'ALL', 'q'), color })) }), { title, metric: 'p', mode: 'r3', metrics: ['p'], insight: D => {
    const a = D.series.map(s => { const u = div(roll(s.v, 3), roll(s.q, 3)); return { s, p: u[D.last] }; }).filter(z => fin(z.p) && z.p > 0).sort((x, y) => x.p - y.p);
    const cat = a.find(z => z.s.label.startsWith('Cá da trơn'));
    if (a.length < 2) return '';
    return ok(`${m().label}, 3 tháng đến ${mon(months[D.last])}: rẻ nhất ${a[0].s.label} ${nf(a[0].p, 2)} USD/kg, đắt nhất ${a.at(-1).s.label} ${nf(a.at(-1).p, 2)} USD/kg.` + (cat && cat !== a.at(-1) ? ` Cá da trơn rẻ hơn ${a.at(-1).s.label.toLowerCase()} ${nf((1 - cat.p / a.at(-1).p) * 100, 0)}%.` : ''));
  } });
  o.redraw = lastReg(tab);
}
/* cầu cá thịt trắng (sản lượng) */
function whiteDemand(tab, c, ms, months, title) {
  const o = picker(c, ms), m = () => ms.find(x => x.mk === o.cur), prods = () => WH.filter(([p]) => m().hasP(p, 'ALL') && lastI(m().g([p], 'ALL', 'q')) >= 0);
  tracker(tab, c, () => ({ months, last: m().last, series: prods().map(([p, label, color]) => ({ label, v: m().g([p], 'ALL', 'v'), q: m().g([p], 'ALL', 'q'), color })) }), { title, metric: 'q', mode: 'r3', insight: D => {
    const a = D.series.map(s => ({ s, y: r3yoy(s.q)[D.last] })).filter(z => fin(z.y)).sort((x, y) => y.y - x.y);
    return a.length > 1 ? ok(`${m().label}, 3 tháng đến ${mon(months[D.last])}: ${a[0].s.label} ${pc(a[0].y, 0)}, ${a.at(-1).s.label} ${pc(a.at(-1).y, 0)} so cùng kỳ (sản lượng nhập, mọi nước).`) : '';
  } });
  o.redraw = lastReg(tab);
}
/* KPI + tóm tắt cho thị trường lớn nhất */
function kpis(pane, m, months, scopeNote) {
  const v = m.g(CAT, 'VN', 'v'), q = m.g(CAT, 'VN', 'q'), v3 = roll(v, 3), q3 = roll(q, 3), i = lastI(q3); if (i < 0 || !(q3[i] > 0)) return;
  const y = (a, b) => (a[i - 12] > 0 && b ? a[i] / a[i - 12] - 1 : null), u = v3[i] / q3[i], u0 = q3[i - 12] > 0 ? v3[i - 12] / q3[i - 12] : null;
  const hasAll = m.hasP('h030462', 'ALL') || m.hasP('h030324', 'ALL'), sh = hasAll ? div(q3, roll(m.g(CAT, 'ALL', 'q'), 3))[i] : null;
  const kp = el('gmi-kpis');
  kp.append(kpi(`${m.label}: kim ngạch từ VN (3T)`, nf(v3[i] / 1e6, 2), 'triệu USD', y(v3, true)), kpi('Sản lượng (3T)', nf(q3[i] / 1e3, 0), 'tấn', y(q3, true)),
    kpi('Đơn giá nhập (CIF)', nf(u, 2), 'USD/kg', u0 ? u / u0 - 1 : null), ...(sh != null ? [kpi('Thị phần Việt Nam (3T)', nf(sh * 100, 0) + '%', '', null)] : []),
    kpi('Kỳ mới nhất', mon(months[i]), scopeNote || '', null));
  pane.append(kp);
}
function sumFor(pane, m, extra) {
  const r = m.r, q = A(r, CAT, 'VN', 'q'), Q = A(r, CAT, 'ALL', 'q'), i = lastI(q), q3 = roll(q, 3), Q3 = roll(Q, 3);
  const base = [extra];
  if (i >= 12 && q3[i - 12] > 0 && Q3[i - 12] > 0 && r.series['h030462|ALL']) {
    const items = (marketSummary(r, { prods: CAT, basketLabel: 'cá da trơn (phi lê + nguyên con)' }) || []).map(ok).filter(Boolean);
    if (items.length) items[0] = `${m.label} — ${items[0]}`;
    base.push(...items);
  }
  const items = base.filter(Boolean); if (items.length) pane.prepend(summary(items));
}

/* ======================= EU & Anh ======================= */
async function renderEU(pane) {
  const { M, months, list } = await loadTab('eu'), tab = 'eu';
  const core = ['eu', 'uk'].filter(k => M[k]), mem = Object.values(M).filter(m => CORE.markets[m.mk].region === 'EU & Anh' && !['eu', 'uk'].includes(m.mk));
  pane.append(el('gmi-note', `${LVB}<b>EU & Anh</b> — EU27 là phạm vi cố định: chỉ nhập khẩu ngoài khối do EU báo cáo, không cộng thương mại nội khối; Anh tách khỏi EU27. HS6 cá da trơn (030462, 030324) là proxy, không phải số cá tra chính xác. Nước nhập khẩu không phải nước tiêu thụ: Hà Lan (Rotterdam) và Bỉ (Antwerp) là cảng trung chuyển, phần lớn hàng đi tiếp sang nước EU khác. Nước thành viên chỉ dùng dòng nhập trực tiếp từ Việt Nam/Trung Quốc (tổng "World" của từng nước gồm cả nội khối nên không dùng).${!core.length ? ' Chuỗi EU (nhập ngoài khối) và Anh chưa nạp: phần tổng cầu, giá tương đối, thị phần Việt Nam và so sánh EU–Anh chưa dựng.' : ''}`));
  if (core.length) kpis(pane, M[core[0]], months, 'CIF');
  let ms;
  if ((ms = list('tracker')).length) { const c = newCard(tab, 'EU & UK Pangasius Import Tracker', 'cá da trơn (HS 030462 + 030324): nhập từ Việt Nam, mọi nước và Trung Quốc'); marketTracker(tab, c, ms, months, 'EU & Anh nhập cá da trơn', CAT); foot(c, ms, months); pane.append(c); }
  if ((ms = list('members')).length) {
    const c = newCard(tab, 'Nhập từ Việt Nam theo nước thành viên EU', 'cá da trơn (HS 030462 + 030324) nhập trực tiếp từ Việt Nam; "Tất cả" = mỗi nước một đường, không cộng (tránh trùng hàng trung chuyển)');
    const o = { cur: 'all', redraw: null }; K.seg(c, [['all', 'Tất cả'], ...ms.map(m => [m.mk, m.label])], 'all', k => { o.cur = k; o.redraw(); });
    tracker(tab, c, () => { if (o.cur === 'all') return { months, last: Math.max(...ms.map(m => m.last)), series: ms.map(m => ({ label: m.label, v: m.g(CAT, 'VN', 'v'), q: m.g(CAT, 'VN', 'q'), color: m.color })) };
      const m = M[o.cur]; return { months, last: m.last, series: [{ label: `${m.label} — từ Việt Nam`, v: m.g(CAT, 'VN', 'v'), q: m.g(CAT, 'VN', 'q'), color: C.navy }, ...(m.hasP('h030462', 'CN') || m.hasP('h030324', 'CN') ? [{ label: `${m.label} — từ Trung Quốc`, v: m.g(CAT, 'CN', 'v'), q: m.g(CAT, 'CN', 'q'), color: C.red }] : [])] }; },
    { title: 'Nhập cá da trơn từ Việt Nam', metric: 'q', mode: 'r3', insight: D => {
      if (o.cur !== 'all') return trackIns(`${M[o.cur].label}: nhập từ Việt Nam`)(D);
      const a = D.series.map(s => { const q = roll(s.q, 12), i = lastI(q); return { s, q: q[i], i }; }).filter(z => z.i >= 0 && z.q > 0).sort((x, y) => y.q - x.q);
      const t = a.reduce((s, z) => s + z.q, 0);
      return a.length > 1 ? ok(`12 tháng gần nhất từng nước: ${a[0].s.label} nhập ${nf(a[0].q / 1e3, 0)} tấn, bằng ${nf(a[0].q / t * 100, 0)}% tổng ${a.length} nước theo dõi.${a[0].s.label === 'Hà Lan' || a[0].s.label === 'Bỉ' ? ' Đây là cảng trung chuyển nên không phản ánh tiêu thụ tại chỗ.' : ''}`) : '';
    } });
    o.redraw = lastReg(tab); foot(c, ms, months, 'nhập trực tiếp từ Việt Nam/Trung Quốc'); pane.append(c);
  }
  const row1 = [];
  if ((ms = list('heatmap')).length) { const c = newCard(tab, 'EU Country Demand Heatmap — R3M YoY nhập từ Việt Nam', 'theo nước thành viên; xanh = tăng, đỏ = giảm so cùng kỳ; tối đa 36 tháng'); heat(tab, c, ms, months); foot(c, ms, months, 'Hà Lan/Bỉ là cảng trung chuyển'); row1.push(c); }
  if ((ms = list('pricecountry')).length) {
    const c = newCard(tab, 'Pangasius Import Price by Country', 'đơn giá CIF phi lê cá da trơn (HS 030462) nhập từ Việt Nam, USD/kg = Σ kim ngạch ÷ Σ sản lượng');
    const last = Math.max(...ms.map(m => m.last));
    tracker(tab, c, () => ({ months, last, series: ms.map(m => ({ label: m.label, v: m.g(FIL, 'VN', 'v'), q: m.g(FIL, 'VN', 'q'), color: m.color })) }), { title: 'Đơn giá phi lê nhập từ Việt Nam', metric: 'p', mode: 'r3', metrics: ['p'], insight: D => {
      const a = D.series.map(s => { const u = div(roll(s.v, 3), roll(s.q, 3)), i = lastI(u); return { s, i, p: u[i] }; }).filter(z => z.i >= 0 && fin(z.p)).sort((x, y) => y.p - x.p);
      return a.length > 1 ? ok(`3 tháng gần nhất từng nước: cao nhất ${a[0].s.label} ${nf(a[0].p, 2)} USD/kg (${mon(months[a[0].i])}), thấp nhất ${a.at(-1).s.label} ${nf(a.at(-1).p, 2)} USD/kg (${mon(months[a.at(-1).i])}). Chênh lệch gồm cước, cơ cấu cỡ/mạ băng, không chỉ giá bán.`) : '';
    } });
    foot(c, ms, months); row1.push(c);
  }
  if (row1.length) pane.append(grid(row1.length > 1, ...row1));
  const row2 = [];
  if ((ms = list('whitefish')).length) { const c = newCard(tab, 'EU & UK Whitefish Demand', 'phi lê đông lạnh nhập khẩu, mọi nước (EU: chỉ ngoài khối)'); whiteDemand(tab, c, ms, months, 'Nhập cá thịt trắng'); foot(c, ms, months); row2.push(c); }
  if ((ms = list('relprice')).length) { const c = newCard(tab, 'Whitefish Relative Price', 'đơn giá CIF phi lê đông lạnh theo loài (USD/kg), mọi nước'); relPrice(tab, c, ms, months, 'Giá nhập cá thịt trắng'); foot(c, ms, months); row2.push(c); }
  if (row2.length) pane.append(grid(row2.length > 1, ...row2));
  const row3 = [];
  if ((ms = list('vnshare')).length) { const c = newCard(tab, 'Vietnam Supplier Share', 'Việt Nam ÷ tổng nhập phi lê cá da trơn (HS 030462), theo sản lượng (R3M)'); vnShare(tab, c, ms, months, FIL, 'phi lê cá da trơn'); foot(c, ms, months); row3.push(c); }
  if ((ms = list('divergence')).length >= 2) {
    const c = newCard(tab, 'EU vs UK Divergence', 'tăng trưởng sản lượng nhập cá da trơn từ Việt Nam, R3M so cùng kỳ');
    pctLine(tab, c, () => ({ months, last: Math.max(...ms.map(m => m.last)), series: ms.map(m => ({ label: m.label, color: m.mk === 'eu' ? C.navy : C.red, a: r3yoy(m.g(CAT, 'VN', 'q')) })) }), { unit: '% so cùng kỳ', insight: D => {
      const i = Math.min(...D.series.map(s => lastI(s.a))); if (i < 0) return '';
      const [a, b] = D.series; return ok(`3 tháng đến ${mon(months[i])}: ${a.label} ${pc(a.a[i], 0)}, ${b.label} ${pc(b.a[i], 0)} so cùng kỳ (chênh ${nf(Math.abs(a.a[i] - b.a[i]) * 100, 0)} điểm %).`);
    } });
    foot(c, ms, months); row3.push(c);
  }
  if (row3.length) pane.append(grid(row3.length > 1, ...row3));
  if (core.length) sumFor(pane, M[core[0]], null);
  else if (mem.length) pane.prepend(summary([`Phạm vi hiện có: ${mem.map(m => `${m.label} (${mon(months[m.first])}–${mon(months[m.last])})`).join(', ')} — chỉ nhập trực tiếp từ Việt Nam/Trung Quốc; chưa có tổng EU27 ngoài khối và Anh.`]));
}

/* ======================= Mỹ Latinh ======================= */
async function renderLatam(pane) {
  const { M, months, list } = await loadTab('latam'), tab = 'latam', all = Object.values(M);
  pane.append(el('gmi-note', `${LVB}<b>Mỹ Latinh</b> (không gồm Brazil — xem sub-tab riêng) — ${all.map(m => `${m.label}: ${mon(months[m.first])}–${mon(months[m.last])}`).join(' · ')}. Nhập khẩu do nước nhập báo cáo qua UN Comtrade (CIF), HS6 cá da trơn là proxy cá tra; độ trễ công bố khác nhau giữa các nước nên kỳ mới nhất không trùng nhau. Không nội suy tháng thiếu.`));
  const top = list('tracker')[0]; if (top) kpis(pane, top, months, 'CIF');
  let ms;
  if ((ms = list('tracker')).length) { const c = newCard(tab, 'LatAm Pangasius Import Tracker', 'cá da trơn (HS 030462 + 030324) theo nước: từ Việt Nam, mọi nước, từ Trung Quốc'); marketTracker(tab, c, ms, months, 'Mỹ Latinh nhập cá da trơn', CAT); foot(c, ms, months); pane.append(c); }
  const r1 = [];
  if ((ms = list('heatmap')).length >= 2) { const c = newCard(tab, 'LatAm Growth Heatmap — R3M YoY nhập từ Việt Nam', 'xanh = tăng, đỏ = giảm so cùng kỳ; tối đa 36 tháng'); heat(tab, c, ms, months); foot(c, ms, months); r1.push(c); }
  if ((ms = list('contrib')).length >= 2 && contribIdx(ms, 0, Math.min(...ms.map(m => m.last))).idx.length) { const c = newCard(tab, 'Country Growth Contribution (điểm %)', 'đóng góp vào tăng trưởng kim ngạch nhập từ Việt Nam (R3M YoY) = Δ của nước ÷ tổng kỳ gốc; chỉ các tháng mọi nước đều có số'); contrib(tab, c, ms, months, 'Mỹ Latinh'); foot(c, ms, months); r1.push(c); }
  if (r1.length) pane.append(grid(r1.length > 1, ...r1));
  const r2 = [];
  if ((ms = list('tilapia')).length) {
    const c = newCard(tab, 'Pangasius vs Tilapia', 'sản lượng nhập, mọi nước: cá da trơn (030462 + 030324) và rô phi (030461 + 030323)');
    const o = picker(c, ms), m = () => ms.find(x => x.mk === o.cur);
    tracker(tab, c, () => ({ months, last: m().last, series: [{ label: 'Cá da trơn', v: m().g(CAT, 'ALL', 'v'), q: m().g(CAT, 'ALL', 'q'), color: C.navy }, { label: 'Rô phi', v: m().g(TIL, 'ALL', 'v'), q: m().g(TIL, 'ALL', 'q'), color: C.red }] }), { title: 'Cá da trơn vs rô phi', metric: 'q', mode: 'r3', insight: D => {
      const a = roll(D.series[0].q, 3), b = roll(D.series[1].q, 3), i = D.last; if (!(b[i] > 0)) return '';
      return ok(`${m().label}, 3 tháng đến ${mon(months[i])}: sản lượng cá da trơn bằng ${nf(a[i] / b[i] * 100, 0)}% rô phi` + (b[i - 12] > 0 && a[i - 12] != null ? ` (cùng kỳ ${nf(a[i - 12] / b[i - 12] * 100, 0)}%).` : '.'));
    } });
    o.redraw = lastReg(tab); foot(c, ms, months); r2.push(c);
  }
  if ((ms = list('relprice')).length) { const c = newCard(tab, 'Whitefish Relative Price', 'đơn giá CIF phi lê đông lạnh theo loài (USD/kg), mọi nước'); relPrice(tab, c, ms, months, 'Giá nhập cá thịt trắng'); foot(c, ms, months); r2.push(c); }
  if (r2.length) pane.append(grid(r2.length > 1, ...r2));
  const r3 = [];
  if ((ms = list('vnshare')).length) { const c = newCard(tab, 'Vietnam Supplier Share', 'Việt Nam ÷ tổng nhập cá da trơn (030462 + 030324), theo sản lượng (R3M)'); vnShare(tab, c, ms, months, CAT, 'cá da trơn'); foot(c, ms, months); r3.push(c); }
  if ((ms = list('penetration')).length) {
    const c = newCard(tab, 'Pangasius Import Penetration', 'cá da trơn phi lê ÷ rổ phi lê thịt trắng nhập khẩu được theo dõi (cá da trơn, rô phi, cá tuyết, haddock, hake, minh thái), theo sản lượng R3M');
    const last = Math.max(...ms.map(m => m.last));
    pctLine(tab, c, () => ({ months, last, series: ms.map(m => ({ label: m.label, color: m.color, a: div(roll(m.g(FIL, 'ALL', 'q'), 3), roll(m.g(WH.map(w => w[0]), 'ALL', 'q'), 3)) })) }), { unit: '% rổ phi lê', insight: D => {
      const a = D.series.map(s => ({ s, i: lastI(s.a) })).filter(z => z.i >= 0).sort((x, y) => y.s.a[y.i] - x.s.a[x.i]); if (!a.length) return '';
      return ok(`${a.length > 1 ? 'Cao nhất ' : ''}${a[0].s.label}: cá da trơn chiếm ${nf(a[0].s.a[a[0].i] * 100, 0)}% sản lượng rổ phi lê nhập (${mon(months[a[0].i])})` + (a.length > 1 ? `; thấp nhất ${a.at(-1).s.label} ${nf(a.at(-1).s.a[a.at(-1).i] * 100, 0)}%.` : '.') + ' Rổ không gồm cá tươi, chế biến, sản xuất trong nước.');
    } });
    foot(c, ms, months, 'nhập khẩu, không phải tiêu thụ'); r3.push(c);
  }
  if (r3.length) pane.append(grid(r3.length > 1, ...r3));
  if ((ms = list('easter')).length) {
    const c = newCard(tab, 'Easter Import Seasonality', 'sản lượng nhập cá da trơn từ Việt Nam theo tháng so với tháng Phục sinh từng năm (ngày lễ thực tế); T = tháng có lễ');
    const o = picker(c, ms);
    holidayCard(tab, c, () => M[o.cur].g(CAT, 'VN', 'q'), () => months, CORE.holidays.easter, [-4, -3, -2, -1, 0, 1], 'Phục sinh', 'Mùa Chay và Phục sinh: nhu cầu cá trước lễ đọc từ T−3 đến T−1.');
    o.redraw = lastReg(tab); foot(c, ms, months); pane.append(c);
  }
  if (top) sumFor(pane, top, `Phạm vi: ${all.map(m => m.label).join(', ')} (không gồm Brazil); thị trường lớn nhất theo sản lượng nhập từ Việt Nam 12 tháng gần nhất: ${top.label}.`);
}

/* ======================= ASEAN ======================= */
async function renderASEAN(pane) {
  const { M, months, list } = await loadTab('asean'), tab = 'asean', all = Object.values(M);
  pane.append(el('gmi-note', `${LVB}<b>ASEAN</b> — ${all.map(m => `${m.label}: ${mon(months[m.first])}–${mon(months[m.last])}`).join(' · ')}. Nhập khẩu do nước nhập báo cáo qua UN Comtrade (CIF), HS6 cá da trơn là proxy cá tra (gồm cả cá trê, cá nheo…). Singapore là đầu mối tái xuất. Kỳ mới nhất khác nhau giữa các nước; không nội suy.`));
  const top = list('tracker')[0]; if (top) kpis(pane, top, months, 'CIF');
  let ms;
  if ((ms = list('tracker')).length) { const c = newCard(tab, 'ASEAN Pangasius Import Tracker', 'cá da trơn (HS 030462 + 030324) theo nước: từ Việt Nam, mọi nước, từ Trung Quốc'); marketTracker(tab, c, ms, months, 'ASEAN nhập cá da trơn', CAT); foot(c, ms, months); pane.append(c); }
  if ((ms = list('country')).length >= 2) {
    const c = newCard(tab, 'Volume & Price by Country', 'nhập cá da trơn từ Việt Nam, 12 tháng gần nhất của từng nước: sản lượng (cột, tấn) và đơn giá CIF (điểm, USD/kg)');
    reg(tab, () => {
      const rows = ms.map(m => { const q = roll(m.g(CAT, 'VN', 'q'), 12), v = roll(m.g(CAT, 'VN', 'v'), 12), i = lastI(q); return { m, i, q: q[i], p: q[i] > 0 ? v[i] / q[i] : null }; }).filter(z => z.i >= 0).sort((a, b) => b.q - a.q);
      if (!rows.length) return;
      K.draw(c, { data: { labels: rows.map(z => `${z.m.label} (12T đến ${mon(months[z.i])})`), datasets: [barDs('Sản lượng 12T (tấn)', rows.map(z => z.q / 1e3), rows.map(z => z.m.color)), lineDs('Đơn giá (USD/kg)', rows.map(z => z.p), C.gold, { yAxisID: 'y1', showLine: false, pointRadius: 6, pointStyle: 'rectRot' })] },
        options: { plugins: { tooltip: { callbacks: { label: x => x.raw == null ? null : `${x.dataset.label}: ${nf(x.raw, x.dataset.yAxisID === 'y1' ? 2 : 0)}` } } }, scales: { x: K.xAxis(), y: K.axis('tấn (12 tháng)', { beginAtZero: true }), y1: K.axis('USD/kg', { position: 'right', grid: { display: false }, beginAtZero: true }) } } });
      const hi = [...rows].filter(z => z.p).sort((a, b) => b.p - a.p);
      K.insight(c, ok(`${rows[0].m.label} nhập nhiều nhất: ${nf(rows[0].q / 1e3, 0)} tấn trong 12 tháng đến ${mon(months[rows[0].i])}` + (hi.length > 1 ? `; đơn giá cao nhất ${hi[0].m.label} ${nf(hi[0].p, 2)} USD/kg, thấp nhất ${hi.at(-1).m.label} ${nf(hi.at(-1).p, 2)} USD/kg.` : '.')));
    });
    foot(c, ms, months, 'ảnh chụp 12 tháng gần nhất, không theo khung thời gian'); pane.append(c);
  }
  const r1 = [];
  if ((ms = list('mix')).length) {
    const c = newCard(tab, 'Freshwater Whitefish Import Mix', 'cơ cấu sản lượng nhập, mọi nước: cá da trơn (030462 + 030324) và rô phi (030461 + 030323), R3M');
    const o = picker(c, ms), m = () => ms.find(x => x.mk === o.cur);
    shareArea(tab, c, () => ({ months, last: m().last, series: [{ label: 'Cá da trơn', color: C.navy, x: roll(m().g(CAT, 'ALL', 'q'), 3) }, { label: 'Rô phi', color: C.red, x: roll(m().g(TIL, 'ALL', 'q'), 3) }] }), { insight: (D, tot) => { const i = m().last; return tot[i] > 0 ? ok(`${m().label}, 3 tháng đến ${mon(months[i])}: cá da trơn chiếm ${nf(D.series[0].x[i] / tot[i] * 100, 0)}% sản lượng cá nước ngọt (da trơn + rô phi) nhập` + (tot[i - 12] > 0 ? ` (cùng kỳ ${nf(D.series[0].x[i - 12] / tot[i - 12] * 100, 0)}%).` : '.')) : ''; } });
    o.redraw = lastReg(tab); foot(c, ms, months); r1.push(c);
  }
  if ((ms = list('form')).length) {
    const c = newCard(tab, 'Whole Fish vs Fillet', 'cơ cấu sản lượng cá da trơn nhập từ Việt Nam: phi lê (030462) và nguyên con (030324), R3M');
    const o = picker(c, ms), m = () => ms.find(x => x.mk === o.cur);
    shareArea(tab, c, () => ({ months, last: m().last, series: [{ label: 'Phi lê', color: C.navy, x: roll(m().g(FIL, 'VN', 'q'), 3) }, { label: 'Nguyên con', color: C.gold, x: roll(m().g(WHL, 'VN', 'q'), 3) }] }), { insight: (D, tot) => { const i = m().last; return tot[i] > 0 ? ok(`${m().label}, 3 tháng đến ${mon(months[i])}: phi lê chiếm ${nf(D.series[0].x[i] / tot[i] * 100, 0)}% sản lượng cá da trơn nhập từ Việt Nam` + (tot[i - 12] > 0 ? ` (cùng kỳ ${nf(D.series[0].x[i - 12] / tot[i - 12] * 100, 0)}%).` : '.')) : ''; } });
    o.redraw = lastReg(tab); foot(c, ms, months); r1.push(c);
  }
  if (r1.length) pane.append(grid(r1.length > 1, ...r1));
  const r2 = [];
  if ((ms = list('vnshare')).length) { const c = newCard(tab, 'Vietnam Supplier Share', 'Việt Nam ÷ tổng nhập cá da trơn (030462 + 030324), theo sản lượng (R3M)'); vnShare(tab, c, ms, months, CAT, 'cá da trơn'); foot(c, ms, months); r2.push(c); }
  if ((ms = list('contrib')).length >= 2 && contribIdx(ms, 0, Math.min(...ms.map(m => m.last))).idx.length) { const c = newCard(tab, 'Country Growth Contribution (điểm %)', 'đóng góp vào tăng trưởng kim ngạch nhập từ Việt Nam (R3M YoY); chỉ các tháng mọi nước đều có số'); contrib(tab, c, ms, months, 'ASEAN'); foot(c, ms, months); r2.push(c); }
  if (r2.length) pane.append(grid(r2.length > 1, ...r2));
  const r3 = [];
  if ((ms = list('heatmap')).length >= 2) { const c = newCard(tab, 'ASEAN Growth Heatmap — R3M YoY nhập từ Việt Nam', 'xanh = tăng, đỏ = giảm so cùng kỳ; tối đa 36 tháng'); heat(tab, c, ms, months); foot(c, ms, months); r3.push(c); }
  if ((ms = list('season')).length) {
    const c = newCard(tab, 'Import Seasonality', 'sản lượng cá da trơn nhập từ Việt Nam: lệch so với trung bình cùng tháng các năm trước (cần ≥3 năm)');
    const o = picker(c, ms);
    seasonCard(tab, c, () => M[o.cur].g(CAT, 'VN', 'q'), () => months);
    o.redraw = lastReg(tab); foot(c, ms, months); r3.push(c);
  }
  if (r3.length) pane.append(grid(r3.length > 1, ...r3));
  if (top) sumFor(pane, top, `Phạm vi: ${all.map(m => m.label).join(', ')}; thị trường lớn nhất theo sản lượng nhập từ Việt Nam 12 tháng gần nhất: ${top.label}.`);
}

G.register('eu', renderEU, () => tabOK('eu'));
G.register('latam', renderLatam, () => tabOK('latam'));
G.register('asean', renderASEAN, () => tabOK('asean'));
})();
