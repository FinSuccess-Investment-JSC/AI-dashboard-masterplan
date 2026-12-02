/* Bia › Bức tranh ngành › Thị trường & tiêu dùng (02/12/2026).
   Dữ liệu: window.BEER_DEMAND (data/beer-demand.js, scripts/build_beer_demand.py từ data/beer/demand/*.json).
   Tiêu thụ (Kirin) và sản xuất (NSO) là hai phạm vi khác nhau: vẽ ở hai câu hỏi riêng, không ghép.
   Lít/người = tổng tiêu thụ Kirin ÷ dân số World Bank, tính tại đây cho mọi nước cùng một cách. Không nội suy năm thiếu. */
(() => {
'use strict';
const D = window.BEER_DEMAND, PKG = window.PKG;
if (!D?.datasets || document.body.dataset.pkg !== 'beer') return;
const SUB = PKG?.tree?.mt2?.subs?.find(s => s.k === 'market'); if (!SUB) return;
const $ = id => document.getElementById(id);
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const chg = (a, b) => fin(a) && fin(b) && a ? (b / a - 1) * 100 : null;
const C = {navy: '#2938A8', teal: '#59C5C8', plum: '#861C52', gold: '#c29100', grey: '#9AA3B5', light: '#C9CDD6', muted: '#6b7686'};
const NAME = {VN: 'Việt Nam', CN: 'Trung Quốc', JP: 'Nhật Bản', IN: 'Ấn Độ', KR: 'Hàn Quốc', TH: 'Thái Lan', PH: 'Philippines', LA: 'Lào', ID: 'Indonesia',
  US: 'Mỹ', SG: 'Singapore', KH: 'Campuchia', AU: 'Úc', DE: 'Đức', CZ: 'Séc', BE: 'Bỉ', NL: 'Hà Lan', AT: 'Áo', RU: 'Nga'};

const ds = k => D.datasets[k] || {observations: []};
const byPeriod = (k, ent) => Object.fromEntries(ds(k).observations.filter(o => !ent || o.entity === ent).map(o => [o.period, o.value]));
const byEntity = k => Object.fromEntries(ds(k).observations.map(o => [o.entity, o.value]));
const srcOf = k => [...new Set(ds(k).observations.map(o => o.source))].map(id => D.sources[id]?.name).filter(Boolean);
const range = (a, b) => Array.from({length: b - a + 1}, (_, i) => String(a + i));

/* ---------- Số liệu ---------- */
const CONS = byPeriod('consumption', 'VN'), CY = Object.keys(CONS).sort(), CYS = range(+CY[0], +CY.at(-1));
const RANK = byPeriod('rank', 'VN'), RY = Object.keys(RANK).sort();
const ASIA = byEntity('asia'), POP = byEntity('population'), PCK = byEntity('percap_kirin');
const PC = Object.fromEntries(Object.keys(ASIA).filter(k => POP[k]).map(k => [k, ASIA[k] * 1e6 / POP[k]]));  // nghìn kl → lít, chia dân số
const PROD = byPeriod('production', 'VN'), PY = Object.keys(PROD).sort();
const EXP = byPeriod('trade', 'X'), IMP = byPeriod('trade', 'M'), TY = Object.keys(EXP).sort();
const PART = ds('partners').observations, partners = f => PART.filter(o => o.entity.startsWith(f + ':')).map(o => [o.entity.slice(2), o.value]).sort((a, b) => b[1] - a[1]);
const PART_Y = PART[0]?.period, AY = ds('asia').observations[0]?.period || '';

/* ---------- Thẻ chart (pkg-frame dời vào đúng câu hỏi) ---------- */
const CARDS = [
  ['bia-m01', 'chBDCons', 'Tổng tiêu thụ bia Việt Nam (nghìn kl)', 'Kirin · tiêu thụ, gồm cả bia nhập khẩu'],
  ['bia-m02', 'chBDRank', 'Thứ hạng tiêu thụ bia của Việt Nam trên thế giới (hạng)', 'khoảng 170 nước, vùng lãnh thổ · hạng 1 ở trên cùng'],
  ['bia-m03', 'chBDPerCap', `Tiêu thụ bia bình quân đầu người châu Á ${AY} (lít/người)`, 'tổng tiêu thụ Kirin ÷ dân số World Bank'],
  ['bia-m04', 'chBDAsia', `Tổng tiêu thụ bia một số nước châu Á ${AY} (nghìn kl)`, 'Kirin · Nhật Bản gồm cả happo-shu, bia không malt'],
  ['bia-m05', 'chBDProd', 'Sản lượng sản xuất bia cả năm (triệu lít)', 'NSO · sản xuất, không phải tiêu thụ'],
  ['bia-m06', 'chBDProdYoY', 'Sản lượng sản xuất bia so với năm trước (%)', 'tính từ số cả năm NSO'],
  ['bia-m07', 'chBDTrade', 'Xuất khẩu và nhập khẩu bia HS 2203 (triệu USD)', 'Việt Nam báo cáo với UN Comtrade'],
  ['bia-m08', 'chBDExp', `Thị trường xuất khẩu bia lớn nhất ${PART_Y || ''} (triệu USD)`, '8 thị trường lớn nhất'],
  ['bia-m09', 'chBDImp', `Nguồn nhập khẩu bia lớn nhất ${PART_Y || ''} (triệu USD)`, '8 nguồn lớn nhất']];
const holder = make('div'); holder.hidden = true; holder.id = 'beerDemandCards';
CARDS.forEach(([b, id, t, s]) => {
  const c = make('div', 'card bd-card', `<div class="chart-title">${esc(t)}</div><div class="chart-sub">${esc(s)}</div><div id="${id}" class="bd-host"></div>`);
  Object.assign(c.dataset, {blockId: b, updateKind: 'document', cadence: 'annual', refreshStatus: 'snapshot'}); holder.append(c);
});
document.body.append(holder);

/* ---------- Phụ trợ thẻ ---------- */
const card = id => $(id)?.closest('.card');
function finish(id, srcNames, period, insightText, table) {
  const c = card(id); if (!c || c.dataset.bdDone) return; c.dataset.bdDone = '1';
  if (table) {
    const [head, rows] = table, d = make('details', 'dtable');
    d.innerHTML = `<summary>Chi tiết dữ liệu</summary><div class="bd-tw"><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    c.append(d);
  }
  const n = make('div', 'pw-src'); n.textContent = 'Nguồn: ' + srcNames.join('; ') + (period ? ' · Kỳ: ' + period : ''); n.dataset.tidied = n.innerHTML; c.append(n);
  if (insightText) { const i = make('div', 'chart-insight'); i.dataset.inputOwner = 'ai'; i.innerHTML = '<b>Cách hiểu trong bối cảnh ngành · AI:</b> '; i.append(insightText); c.append(i); }
  c.dataset.refreshStatus = 'loaded';
}
function legend(id, items) { const host = $(id); if (!host || host.nextElementSibling?.classList.contains('legend')) return; const l = make('div', 'legend'); items.forEach(([n, col]) => { const s = make('span', 'li'), d = make('span', 'dot'); d.style.background = col; s.append(d, n); l.append(s); }); host.after(l); }
// SVG tự vẽ theo bề rộng thật; vẽ lại khi khung đổi cỡ (tab ẩn lúc dựng có bề rộng 0).
const LIVE = {};
function live(id, draw) {
  const host = $(id); if (!host) return;
  const first = !LIVE[id]; LIVE[id] = {draw, w0: -1};
  const go = force => { const L = LIVE[id], w = Math.round(host.clientWidth); if (!force && (!w || Math.abs(w - L.w0) < 8)) return; L.w0 = w; L.draw(Math.max(300, Math.min(w || 560, 900))); };
  go(true); if (first && 'ResizeObserver' in window) new ResizeObserver(() => go(false)).observe(host);
}
const ORDER = o => Object.keys(o).sort((a, b) => o[b] - o[a]);

/* ---------- Vẽ ---------- */
function drawCons() {
  barLineChart('chBDCons', {categories: CYS, series: [{name: 'Tiêu thụ (Kirin)', color: C.navy, kind: 'bar', values: CYS.map(y => CONS[y] ?? null)}], unit: 'nghìn kl', digits: 0, height: 270, zeroBase: true, ariaLabel: 'Tổng tiêu thụ bia Việt Nam theo năm'});
  const y1 = CY.at(-1), y0 = CY.at(-2), pk = CY.reduce((a, y) => CONS[y] > CONS[a] ? y : a, CY[0]);
  const prev = y => CONS[String(+y - 1)];
  finish('chBDCons', srcOf('consumption'), `${CY[0]}–${y1}`,
    `Tiêu thụ năm ${y1} khoảng ${nf(CONS[y1] / 1000, 1)} tỷ lít, thấp hơn đỉnh năm ${pk} ${nf(-chg(CONS[pk], CONS[y1]), 1)}% và gần như đi ngang so với ${y0} (${sg(chg(CONS[y0], CONS[y1]), 1)}%); năm 2019 Kirin chỉ công bố mức tăng 3,4%, không có số tuyệt đối nên để trống.`,
    [['Năm', 'Tiêu thụ (nghìn kl)', 'So năm trước (%)', 'Báo cáo Kirin'], CY.map(y => [y, nf(CONS[y], 0), prev(y) ? sg(chg(prev(y), CONS[y]), 1) : '—',
      (D.sources[ds('consumption').observations.find(o => o.period === y).source]?.name || '').replace('Kirin Holdings, ', '')])]);
}
function drawRank() {
  live('chBDRank', W => {
    const H = 230, pl = 40, pr = 16, pt = 26, pb = 30, max = Math.max(12, ...RY.map(y => RANK[y])), X = i => pl + (i + .5) * (W - pl - pr) / RY.length, Y = r => pt + (r - 1) / (max - 1) * (H - pt - pb);
    $('chBDRank').innerHTML = `<svg class="bd-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Thứ hạng tiêu thụ bia của Việt Nam">
      ${[1, 5, 10].map(t => `<line x1="${pl}" x2="${W - pr}" y1="${Y(t)}" y2="${Y(t)}" class="g"/><text x="${pl - 8}" y="${Y(t) + 4}" text-anchor="end">${t}</text>`).join('')}
      <polyline fill="none" stroke="${C.navy}" stroke-width="2.5" points="${RY.map((y, i) => `${X(i)},${Y(RANK[y])}`).join(' ')}"/>
      ${RY.map((y, i) => `<circle cx="${X(i)}" cy="${Y(RANK[y])}" r="5" fill="${C.navy}"><title>${y}: hạng ${RANK[y]}</title></circle><text x="${X(i)}" y="${Y(RANK[y]) - 10}" text-anchor="middle" class="v">${RANK[y]}</text>
        <text x="${X(i)}" y="${H - 8}" text-anchor="middle">${W < 520 ? "'" + y.slice(2) : y}</text>`).join('')}
      <text x="${pl}" y="12" class="u">hạng</text></svg>`;
  });
  const y1 = RY.at(-1), best = Math.min(...RY.map(y => RANK[y]));
  finish('chBDRank', srcOf('rank'), `${RY[0]}–${y1}`, `Việt Nam từ hạng ${RANK[RY[0]]} năm ${RY[0]} vào nhóm 10 nước tiêu thụ bia lớn nhất thế giới, cao nhất hạng ${best} (${RY.filter(y => RANK[y] === best).join(', ')}), năm ${y1} đứng hạng ${RANK[y1]}.`,
    [['Năm', 'Hạng'], RY.map(y => [y, String(RANK[y])])]);
}
function drawPerCap() {
  const ks = ORDER(PC);
  hbarCompare('chBDPerCap', {items: ks.map(k => ({label: NAME[k], value: Math.round(PC[k] * 10) / 10, color: k === 'VN' ? C.navy : C.grey})), unit: 'lít', digits: 1, labelW: 110, ariaLabel: 'Tiêu thụ bia bình quân đầu người châu Á'});
  const vn = PC.VN, below = ks.filter(k => PC[k] < vn).map(k => NAME[k]), above = ks.filter(k => PC[k] > vn).map(k => NAME[k]);
  finish('chBDPerCap', [...srcOf('asia'), ...srcOf('population')], AY,
    `Mỗi người Việt uống khoảng ${nf(vn, 0)} lít bia năm ${AY}, cao hơn ${below.join(', ')}${above.length ? `; trong nhóm này chỉ ${above.join(', ')} cao hơn` : ''}.`,
    [['Nước', 'Tổng tiêu thụ (nghìn kl)', 'Dân số (triệu người)', 'Lít/người (tính)', 'Lít/người Kirin công bố'], ks.map(k => [NAME[k], nf(ASIA[k], 0), nf(POP[k] / 1e6, 1), nf(PC[k], 1), PCK[k] ? nf(PCK[k], 1) : 'không có trong bảng'])]);
}
function drawAsia() {
  const ks = ORDER(ASIA);
  hbarCompare('chBDAsia', {items: ks.map(k => ({label: NAME[k], value: ASIA[k], color: k === 'VN' ? C.navy : C.grey})), unit: 'nghìn kl', digits: 0, labelW: 110, ariaLabel: 'Tổng tiêu thụ bia châu Á'});
  finish('chBDAsia', srcOf('asia'), AY, `Về tổng lượng, Việt Nam đứng thứ ${ks.indexOf('VN') + 1} trong nhóm này, sau Trung Quốc, nhỉnh hơn Nhật Bản dù dân số ít hơn.`,
    [['Nước', `Tổng tiêu thụ ${AY} (nghìn kl)`], ks.map(k => [NAME[k], nf(ASIA[k], 0)])]);
}
function drawProd() {
  barLineChart('chBDProd', {categories: PY, series: [{name: 'Sản lượng sản xuất (NSO)', color: C.teal, kind: 'bar', values: PY.map(y => Math.round(PROD[y]))}], unit: 'triệu lít', digits: 0, height: 270, zeroBase: true, ariaLabel: 'Sản lượng sản xuất bia cả năm'});
  const y1 = PY.at(-1), pk = PY.reduce((a, y) => PROD[y] > PROD[a] ? y : a, PY[0]);
  finish('chBDProd', srcOf('production'), `${PY[0]}–${y1}`,
    `Sản xuất năm ${y1} đạt ${nf(PROD[y1], 0)} triệu lít, vẫn thấp hơn đỉnh năm ${pk} ${nf(-chg(PROD[pk], PROD[y1]), 1)}%: cú giảm năm 2020 (${sg(chg(PROD['2019'], PROD['2020']), 1)}%) trùng Nghị định 100/2019 và COVID-19, sau đó sản lượng dao động quanh 4,4–4,8 tỷ lít.`,
    [['Năm', 'Sản lượng (triệu lít)', 'So năm trước (%)'], PY.map((y, i) => [y, nf(PROD[y], 0), i ? sg(chg(PROD[PY[i - 1]], PROD[y]), 1) : '—'])]);
}
function drawProdYoY() {
  const ys = PY.slice(1), vs = ys.map((y, i) => chg(PROD[PY[i]], PROD[y]));
  live('chBDProdYoY', W => {
    const H = 230, pl = 40, pr = 12, pt = 22, pb = 30, m = Math.ceil(Math.max(...vs.map(Math.abs)) / 5) * 5, Y = v => pt + (m - v) / (2 * m) * (H - pt - pb), bw = (W - pl - pr) / ys.length;
    $('chBDProdYoY').innerHTML = `<svg class="bd-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sản lượng sản xuất bia so với năm trước">
      ${[-m, 0, m].map(t => `<line x1="${pl}" x2="${W - pr}" y1="${Y(t)}" y2="${Y(t)}" class="${t ? 'g' : 'z'}"/><text x="${pl - 6}" y="${Y(t) + 4}" text-anchor="end">${t > 0 ? '+' : t < 0 ? '−' : ''}${Math.abs(t)}</text>`).join('')}
      ${ys.map((y, i) => { const v = vs[i], x = pl + i * bw + bw * .18, w = bw * .64, y0 = Y(Math.max(v, 0)), h = Math.abs(Y(v) - Y(0));
        return `<rect x="${x}" y="${y0}" width="${w}" height="${Math.max(1, h)}" rx="2" fill="${v >= 0 ? C.navy : C.plum}"><title>${y}: ${sg(v, 1)}%</title></rect>
        <text x="${x + w / 2}" y="${v >= 0 ? y0 - 5 : Y(v) + 13}" text-anchor="middle" class="v">${W < 520 ? sg(v, 0) : sg(v, 1)}</text>
        <text x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${W < 520 ? "'" + y.slice(2) : y}</text>`; }).join('')}
      <text x="${pl}" y="12" class="u">%</text></svg>`;
  });
  const neg = ys.filter((y, i) => vs[i] < 0 && y !== '2020');
  finish('chBDProdYoY', srcOf('production'), `${ys[0]}–${ys.at(-1)}`, `Trước 2020 sản xuất tăng liên tục; sau cú giảm năm 2020 còn ${neg.length} năm giảm nữa (${neg.join(', ')}), năm ${ys.at(-1)} tăng lại ${sg(vs.at(-1), 1)}%.`);
}
function drawTrade() {
  barLineChart('chBDTrade', {categories: TY, series: [{name: 'Xuất khẩu', color: C.navy, kind: 'bar', values: TY.map(y => EXP[y] ?? null)}, {name: 'Nhập khẩu', color: C.plum, kind: 'bar', values: TY.map(y => IMP[y] ?? null)}], unit: 'triệu USD', digits: 1, height: 270, zeroBase: true, ariaLabel: 'Xuất khẩu và nhập khẩu bia'});
  legend('chBDTrade', [['Xuất khẩu', C.navy], ['Nhập khẩu', C.plum]]);
  const y1 = TY.at(-1);
  finish('chBDTrade', srcOf('trade'), `${TY[0]}–${y1}`,
    `Xuất khẩu bia năm ${y1} đạt ${nf(EXP[y1], 1)} triệu USD, gấp ${nf(EXP[y1] / IMP[y1], 0)} lần nhập khẩu và tăng vọt từ 2022; nhập khẩu dao động 7–16 triệu USD mỗi năm.`,
    [['Năm', 'Xuất khẩu (triệu USD)', 'Nhập khẩu (triệu USD)', 'Xuất − nhập (triệu USD)'], TY.map(y => [y, nf(EXP[y], 1), nf(IMP[y], 1), nf(EXP[y] - IMP[y], 1)])]);
}
function drawPartners(id, flow, color, text) {
  const rows = partners(flow);
  hbarCompare(id, {items: rows.map(([k, v]) => ({label: NAME[k] || k, value: v, color})), unit: 'triệu USD', digits: 1, labelW: 100, ariaLabel: (flow === 'X' ? 'Thị trường xuất khẩu' : 'Nguồn nhập khẩu') + ' bia ' + PART_Y});
  finish(id, srcOf('partners'), PART_Y, text(rows), [[flow === 'X' ? 'Thị trường' : 'Nguồn', 'Triệu USD'], rows.map(([k, v]) => [NAME[k] || k, nf(v, 2)])]);
}
const drawExp = () => drawPartners('chBDExp', 'X', C.navy, r => `${NAME[r[0][0]]} và ${NAME[r[1][0]]} chiếm ${nf((r[0][1] + r[1][1]) / EXP[PART_Y] * 100, 0)}% kim ngạch xuất khẩu bia năm ${PART_Y}; phần lớn thị trường là các nước Đông Nam Á lân cận.`);
const drawImp = () => drawPartners('chBDImp', 'M', C.plum, r => `${NAME[r[0][0]]} chiếm ${nf(r[0][1] / IMP[PART_Y] * 100, 0)}% kim ngạch nhập khẩu bia năm ${PART_Y}; các nguồn châu Âu (Đức, Séc, Bỉ) mỗi nước dưới 1 triệu USD.`);

/* ---------- Cấu trúc sub-tab ---------- */
const run = (...fs) => () => fs.forEach(f => { try { f(); } catch (e) { console.warn('beer-demand', f.name, e); } });
SUB.d = 'Người Việt uống bao nhiêu bia, so với châu Á ra sao, nhà máy sản xuất bao nhiêu mỗi năm và bia đi ra, đi vào bao nhiêu.';
SUB.asof = () => [CY.at(-1), PY.at(-1), TY.at(-1)].filter(Boolean).sort().at(-1);
SUB.flow = [['use', 'Tiêu dùng', 'Tổng tiêu thụ, thứ hạng thế giới'], ['peer', 'So khu vực', 'Lít/người so với châu Á'], ['prod', 'Sản xuất', 'Sản lượng nhà máy cả năm'], ['trade', 'Xuất nhập khẩu', 'Bia đi ra, bia đi vào']];
SUB.items = [
  {stage: 'use'},
  {q: 'Người Việt uống bao nhiêu bia mỗi năm?', id: 'rf-q-mkt-cons', meta: 'nghìn kl · tiêu thụ theo Kirin (gồm bia nhập khẩu), không phải sản xuất', main: ['bia-m01'], sup: ['bia-m02'], build: run(drawCons, drawRank)},
  {stage: 'peer'},
  {q: 'Mỗi người Việt uống nhiều hay ít so với châu Á?', id: 'rf-q-mkt-percap', meta: `lít/người năm ${AY} · tổng tiêu thụ Kirin ÷ dân số World Bank`, main: ['bia-m03'], sup: ['bia-m04'], build: run(drawPerCap, drawAsia)},
  {stage: 'prod'},
  {q: 'Sản lượng bia cả năm đã về lại đỉnh 2019 chưa?', id: 'rf-q-mkt-prod', meta: 'triệu lít · <b>sản lượng sản xuất</b> cả năm (NSO)', main: ['bia-m05'], sup: ['bia-m06'], build: run(drawProd, drawProdYoY)},
  {stage: 'trade'},
  {q: 'Bia xuất khẩu lớn đến đâu so với nhập khẩu?', id: 'rf-q-mkt-trade', meta: 'triệu USD · HS 2203, UN Comtrade', main: ['bia-m07'], sup: ['bia-m08'], more: ['bia-m09'], build: run(drawTrade, drawExp, drawImp)}];
window.BeerDemand = {data: D};
})();
