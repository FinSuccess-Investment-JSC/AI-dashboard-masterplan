/* Bia › Bức tranh ngành › 02 Đầu vào & chi phí (02/12/2026).
   Dữ liệu: window.BEER_INPUT (data/beer-input.js, scripts/build_beer_input.py từ data/beer/input/*.json) + window.COMPANY_QUARTERLY (biên gộp quý).
   Luồng: nguyên liệu (lúa mạch/malt, gạo, đường) → bao bì & tỷ giá (nhôm, USD/VND) → chi phí theo yếu tố (SAB, BHN)
   → giá đầu vào tổng hợp (FinSuccess tự tính) đặt cạnh biên gộp → cơ cấu giá một đơn vị bia theo lộ trình thuế TTĐB.
   Chỉ số, tỷ trọng, đơn giá nhập khẩu, tương quan tính tại đây từ số gốc; không nội suy kỳ thiếu, không điền 0.
   Module chạy đồng bộ trước pkg-frame.js: tạo thẻ chart (ẩn) + điền sub-tab k:'input'; chart vẽ trong build(). */
(() => {
'use strict';
const D = window.BEER_INPUT;
const sub = window.PKG?.tree?.mt2?.subs?.find(s => s.k === 'input');
if (!D?.prices || !sub) return;

const C = {navy: '#2938A8', teal: '#59C5C8', plum: '#861C52', gold: '#c29100', grey: '#6b7686', grey2: '#9AA3B5', grey3: '#C9CDD6'};
const $ = id => document.getElementById(id);
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const avg = a => { const v = a.filter(fin); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
const mLabel = p => p.slice(5, 7) + '/' + p.slice(0, 4);

/* ================= Dữ liệu dẫn xuất ================= */
const S = Object.fromEntries(D.prices.map(s => [s.key, s]));
const MAP = Object.fromEntries(D.prices.map(s => [s.key, Object.fromEntries(s.records.map(r => [r.period, r.value]))]));
const B19 = {}, V19 = {};
const base19 = k => B19[k] ??= avg(Object.entries(MAP[k]).filter(([p]) => p.startsWith('2019')).map(([, v]) => v));
const vbase19 = k => V19[k] ??= avg(Object.keys(MAP[k]).filter(q => q.startsWith('2019') && fin(MAP.usdvnd[q])).map(q => MAP[k][q] * MAP.usdvnd[q]));
const months = (keys, from = '2019-01') => [...new Set(keys.flatMap(k => Object.keys(MAP[k])))].filter(p => p >= from && keys.every(k => fin(MAP[k][p]))).sort();
const idx = (k, p) => fin(MAP[k][p]) ? MAP[k][p] / base19(k) * 100 : null;
const vndIdx = (k, p) => fin(MAP[k][p]) && fin(MAP.usdvnd[p]) ? MAP[k][p] * MAP.usdvnd[p] / vbase19(k) * 100 : null;
const lastP = k => S[k]?.records?.at(-1)?.period;
const yoy = (k, p) => { const q = (Number(p.slice(0, 4)) - 1) + p.slice(4); return fin(MAP[k][p]) && fin(MAP[k][q]) ? (MAP[k][p] / MAP[k][q] - 1) * 100 : null; };

// Nhập khẩu malt HS 1107 (UN Comtrade, Việt Nam khai báo)
const MY = [...new Set(D.malt.map(o => o.year))].sort();
const maltTot = y => D.malt.find(o => o.year === y && o.partner_code === 0);
const TOPC = (() => { const s = {}; D.malt.filter(o => o.partner_code).forEach(o => { s[o.partner] = (s[o.partner] || 0) + o.value_usd; }); return Object.entries(s).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]); })();
const maltVal = (y, c) => D.malt.find(o => o.year === y && o.partner === c)?.value_usd ?? null;
const unitVal = y => { const t = maltTot(y); return t && t.net_weight_kg ? t.value_usd / t.net_weight_kg * 1000 : null; };
const barleyYear = y => { const v = Object.entries(MAP.barley).filter(([p]) => p.startsWith(String(y))).map(x => x[1]); return v.length === 12 ? avg(v) : null; };

// Chi phí theo yếu tố
const EL = Object.keys(D.cost_elements), ELC = {materials: C.navy, services: C.teal, labor: C.gold, depreciation: C.plum, other: C.grey3};
const costYears = tk => [...new Set(D.cost.filter(o => o.ticker === tk).map(o => o.year))].sort();
const cost = (tk, y, e) => D.cost.find(o => o.ticker === tk && o.year === y && o.element === e)?.value_vnd ?? null;
const costTot = (tk, y) => EL.reduce((a, e) => a + (cost(tk, y, e) || 0), 0);
const share = (tk, y, e) => { const t = costTot(tk, y); return t ? cost(tk, y, e) / t * 100 : null; };

// Biên gộp quý (BCTC hợp nhất, cùng nguồn chart bia-20)
const CQ = window.COMPANY_QUARTERLY, cq = s => CQ?.companies?.find(c => c.symbol === s);
const QS = CQ?.quarters || [];
const qMonths = q => { const n = Number(q[1]), y = q.slice(3); return [1, 2, 3].map(i => y + '-' + String((n - 1) * 3 + i).padStart(2, '0')); };
const prevQ = (q, k) => { let n = Number(q[1]), y = Number(q.slice(3)); n -= k; while (n < 1) { n += 4; y--; } return 'Q' + n + '/' + y; };
// Giá đầu vào tổng hợp (FinSuccess tự tính): rổ = bình quân chỉ số giá quy VND của lúa mạch, nhôm, gạo (trọng số bằng nhau, 2019 = 100);
// tỷ trọng rổ = tỷ trọng nguyên vật liệu trong chi phí theo yếu tố của SAB năm đó (năm chưa có số dùng năm gần nhất trước đó); phần còn lại giữ 100.
const BASKET = ['barley', 'aluminum', 'rice'];
const sabYears = costYears('SAB');
const wMat = y => { const yy = sabYears.filter(x => x <= y).at(-1) ?? sabYears[0]; return share('SAB', yy, 'materials') / 100; };
const basketQ = q => { const v = qMonths(q).map(p => { const a = BASKET.map(k => vndIdx(k, p)); return a.every(fin) ? avg(a) : null; }); return v.every(fin) ? avg(v) : null; };
const compQ = q => { const b = basketQ(q); if (!fin(b)) return null; const w = wMat(Number(q.slice(3))); return w * b + (1 - w) * 100; };
const gmQ = (s, q) => { const r = cq(s), i = QS.indexOf(q); return r && i >= 0 && fin(r.gross_margin[i]) ? r.gross_margin[i] : null; };
function corr(xs, ys) { const p = xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => fin(x) && fin(y)); if (p.length < 6) return null; const mx = avg(p.map(a => a[0])), my = avg(p.map(a => a[1])); let sxy = 0, sxx = 0, syy = 0; p.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }); return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null; }

// Cơ cấu giá một đơn vị bia (minh họa): giá chưa thuế TTĐB, chưa VAT = 100, giữ nguyên.
const T = D.tax, TY = T.ttdb.map(o => o.year), TR = Object.fromEntries(T.ttdb.map(o => [o.year, o.rate])), VAT = T.vat.rate / 100;
const sabIx = (() => { const r = cq('SAB'); return r ? r.revenue.map((v, i) => i).filter(i => fin(r.revenue[i]) && fin(r.gross_profit[i])).slice(-4) : []; })();
const sabGm4 = sabIx.length === 4 ? sabIx.reduce((a, i) => a + cq('SAB').gross_profit[i], 0) / sabIx.reduce((a, i) => a + cq('SAB').revenue[i], 0) * 100 : null;
const gm4Label = sabIx.length ? QS[sabIx[0]] + '–' + QS[sabIx.at(-1)] : '';
const price = y => { const p0 = T.assumptions.base_price, gm = (sabGm4 ?? 0) / 100, ttdb = p0 * TR[y] / 100, vat = (p0 + ttdb) * VAT; return {cogs: p0 * (1 - gm), gp: p0 * gm, ttdb, vat, total: p0 + ttdb + vat}; };
const hold = y => { const t0 = price(TY[0]).total, p0 = t0 / (1 + VAT) / (1 + TR[y] / 100); return p0 - price(TY[0]).cogs; };

/* ================= Thẻ chart ================= */
const SRC_NAME = {imf: 'IMF Primary Commodity Prices qua FRED', fx: 'NHNN qua WiData', com: 'UN Comtrade (Việt Nam khai báo, HS 1107)', sab: 'Sabeco, thuyết minh chi phí theo yếu tố (BCTN 2020–2025) qua WiData', bhn: 'Habeco, thuyết minh chi phí theo yếu tố (BCTC hợp nhất 2020–2025) qua WiData', cq: 'BCTC hợp nhất quý từng mã', fs: 'FinSuccess tự tính', ttdb: 'Luật Thuế TTĐB số 66/2025/QH15', vat: 'Nghị quyết 204/2025/QH15 (bia không thuộc diện giảm VAT)'};
const BLOCKS = [
  ['bia-i01', 'chBIRaw', 'Giá nguyên liệu bia thế giới (chỉ số, bình quân 2019 = 100)', 'Giá USD bình quân tháng · lúa mạch là nguyên liệu làm malt'],
  ['bia-i02', 'chBIMaltPx', 'Đơn giá malt nhập khẩu và giá lúa mạch (USD/tấn)', 'Đơn giá = giá trị ÷ khối lượng nhập khẩu HS 1107 · lúa mạch bình quân năm'],
  ['bia-i03', 'chBIMalt', 'Nhập khẩu malt theo nước (triệu USD)', 'HS 1107 · giá trị CIF · Việt Nam khai báo'],
  ['bia-i04', 'chBIMaltVol', 'Khối lượng malt nhập khẩu (nghìn tấn)', 'HS 1107 · Việt Nam khai báo'],
  ['bia-i05', 'chBIAlu', 'Giá nhôm theo USD và quy ra VND (chỉ số, bình quân 2019 = 100)', 'Nhôm LME giao ngay bình quân tháng × tỷ giá trung tâm'],
  ['bia-i06', 'chBIFx', 'Tỷ giá trung tâm USD/VND (VND)', 'Bình quân tháng tỷ giá NHNN công bố hằng ngày'],
  ['bia-i07', 'chBICost', 'Cơ cấu chi phí theo yếu tố (%)', 'SAB, BHN · chọn từng hãng hoặc so cạnh nhau · hợp nhất, gồm chi phí bán hàng, quản lý, không riêng giá vốn'],
  ['bia-i08', 'chBICompIn', 'Chỉ số giá đầu vào tổng hợp và biên gộp SAB, BHN theo quý', 'Rổ lúa mạch, nhôm quy VND, gạo (trọng số bằng nhau, 2019 = 100; tỷ trọng nguyên vật liệu theo SAB) · biên gộp BCTC hợp nhất quý'],
  ['bia-i11', 'chBIPrice', 'Cơ cấu giá bán của nhà sản xuất gồm thuế (đồng)', 'Minh họa trên 100 đồng giá chưa thuế · chưa gồm lãi đại lý, bán lẻ'],
];
const CAD = {'bia-i01': 'monthly', 'bia-i05': 'monthly', 'bia-i06': 'monthly'};
const pool = make('div'); pool.hidden = true; pool.dataset.owner = 'beer-input';
BLOCKS.forEach(([bid, cid, title, note]) => {
  const c = make('div', 'card bi-card', `<div class="chart-title">${esc(title)}</div><div class="chart-sub">${esc(note)}</div><div id="${cid}" class="bi-host"></div>`);
  Object.assign(c.dataset, {blockId: bid, updateKind: 'document', cadence: CAD[bid] || 'annual', refreshStatus: 'snapshot'});
  pool.append(c);
});
{ const c = pool.querySelector('[data-block-id="bia-i08"]'); c?.append(make('div', 'bi-host', '')); const h2 = c?.lastElementChild; if (h2) h2.id = 'chBICompGm'; }
document.body.append(pool);

/* ================= Phần chung của thẻ ================= */
function srcLine(id, keys, period) {
  const card = $(id)?.closest('.card'); if (!card || card.querySelector('.pw-src')) return;
  const n = make('div', 'pw-src'); n.textContent = 'Nguồn: ' + keys.map(k => SRC_NAME[k]).join('; ') + (period ? ' · Kỳ: ' + period : '');
  n.dataset.tidied = n.innerHTML; card.append(n); card.dataset.refreshStatus = 'loaded';
}
function method(id, text) { const card = $(id)?.closest('.card'); if (!card || !text || card.querySelector('.bi-method')) return; const n = make('div', 'source-note method-note bi-method', esc(text)); const s = card.querySelector('.pw-src'); s ? card.insertBefore(n, s) : card.append(n); }
function insight(id, text) { const card = $(id)?.closest('.card'); if (!card || !text || card.querySelector('.chart-insight')) return; const n = make('div', 'chart-insight'); n.dataset.inputOwner = 'ai'; n.innerHTML = '<b>Cách hiểu trong bối cảnh ngành · AI:</b> '; n.append(text); card.append(n); }
function dtable(id, head, rows) {
  const card = $(id)?.closest('.card'); if (!card || card.querySelector('details.dtable')) return;
  const d = make('details', 'dtable');
  d.innerHTML = `<summary>Chi tiết dữ liệu</summary><div class="tbl-wrap"><table class="compare-table"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const after = card.querySelector('.legend:not([hidden])') || $(id); after.after(d);
}
function mount(id, model) { const host = $(id); if (host && window.ChartTypes) ChartTypes.mount(host, {key: id, ...model}, () => { host.textContent = ''; }); }
const safe = f => () => { try { f(); } catch (e) { console.warn('beer-input', e); } };

/* ================= Vẽ ================= */
function drawRaw() {
  const ks = ['barley', 'rice', 'sugar'], col = {barley: C.gold, rice: C.teal, sugar: C.plum}, nm = {barley: 'Lúa mạch', rice: 'Gạo', sugar: 'Đường thô'};
  const ms = months(ks), p = ms.at(-1);
  mount('chBIRaw', {categories: ms.map(mLabel), series: ks.map(k => ({name: nm[k], color: col[k], kind: 'line', values: ms.map(q => idx(k, q))})), unit: '2019 = 100', digits: 1, zeroBase: false, native: 'line', aria: 'Chỉ số giá lúa mạch, gạo, đường'});
  dtable('chBIRaw', ['Tháng', 'Lúa mạch (USD/tấn)', 'Gạo (USD/tấn)', 'Đường thô (US cent/pound)'], ms.slice().reverse().map(q => [mLabel(q), nf(MAP.barley[q], 1), nf(MAP.rice[q], 1), nf(MAP.sugar[q], 2)]));
  srcLine('chBIRaw', ['imf'], mLabel(ms[0]) + '–' + mLabel(p));
  method('chBIRaw', 'Chỉ số = giá tháng ÷ giá bình quân 12 tháng năm 2019 × 100, tính từ giá USD. Lúa mạch: giá Canada (Winnipeg); gạo: Thái Lan 5% tấm; đường: ISA No.11. Malt nhập khẩu làm từ lúa mạch; gạo chủ yếu mua trong nước.');
  insight('chBIRaw', `Tháng ${mLabel(p)}: lúa mạch ${sg(yoy('barley', p), 1)}%, gạo ${sg(yoy('rice', p), 1)}%, đường ${sg(yoy('sugar', p), 1)}% so cùng kỳ. Lúa mạch là giá feed barley Canada (IMF), chỉ là proxy cho lúa mạch nấu malt.`);
}
function drawMaltPx() {
  const ys = MY.filter(y => fin(unitVal(y)) && fin(barleyYear(y)));
  mount('chBIMaltPx', {categories: ys.map(String), series: [{name: 'Đơn giá malt nhập khẩu', color: C.navy, kind: 'bar', values: ys.map(unitVal)}, {name: 'Lúa mạch thế giới', color: C.gold, kind: 'line', values: ys.map(barleyYear)}], unit: 'USD/tấn', digits: 0, zeroBase: true, aria: 'Đơn giá malt nhập khẩu và giá lúa mạch'});
  dtable('chBIMaltPx', ['Năm', 'Đơn giá malt (USD/tấn)', 'Lúa mạch (USD/tấn)', 'Chênh (USD/tấn)'], ys.slice().reverse().map(y => [y, nf(unitVal(y), 0), nf(barleyYear(y), 0), nf(unitVal(y) - barleyYear(y), 0)]));
  srcLine('chBIMaltPx', ['com', 'imf'], ys[0] + '–' + ys.at(-1));
  method('chBIMaltPx', 'Đơn giá malt = giá trị nhập khẩu (CIF) ÷ khối lượng tịnh, tính từ UN Comtrade. Lúa mạch: bình quân 12 tháng giá IMF. Chênh lệch gồm chế biến malt, vận chuyển, bảo hiểm.');
  const a = ys.at(-2), b = ys.at(-1);
  insight('chBIMaltPx', `Đơn giá malt nhập khẩu năm ${b} là ${nf(unitVal(b), 0)} USD/tấn, ${sg((unitVal(b) / unitVal(a) - 1) * 100, 1)}% so với ${a}, trong khi lúa mạch thế giới ${sg((barleyYear(b) / barleyYear(a) - 1) * 100, 1)}%: hai chuỗi ${(unitVal(b) / unitVal(a) - 1) * (barleyYear(b) / barleyYear(a) - 1) >= 0 ? 'cùng chiều' : 'ngược chiều'}. Đơn giá malt gồm cước và chế biến, lúa mạch là proxy Canada; chưa kiểm chứng giả thuyết malt trễ vì hợp đồng chốt trước.`);
}
function drawMalt() {
  const col = [C.navy, C.teal, C.gold, C.plum, C.grey], ys = MY;
  const ser = TOPC.map((c, i) => ({name: c, color: col[i], kind: 'bar', values: ys.map(y => fin(maltVal(y, c)) ? maltVal(y, c) / 1e6 : null)}));
  ser.push({name: 'Nước khác', color: C.grey3, kind: 'bar', values: ys.map(y => maltTot(y).value_usd / 1e6 - TOPC.reduce((a, c) => a + (maltVal(y, c) || 0) / 1e6, 0))});
  mount('chBIMalt', {categories: ys.map(String), series: ser, unit: 'triệu USD', digits: 1, zeroBase: true, stackable: true, native: 'stack', aria: 'Nhập khẩu malt theo nước'});
  dtable('chBIMalt', ['Năm', ...TOPC, 'Nước khác', 'Tổng'], ys.slice().reverse().map(y => [y, ...ser.map(s => nf(s.values[ys.indexOf(y)], 1)), nf(maltTot(y).value_usd / 1e6, 1)]));
  srcLine('chBIMalt', ['com'], ys[0] + '–' + ys.at(-1));
  method('chBIMalt', 'Số Việt Nam khai báo với UN Comtrade, mã HS 1107 (malt, rang hoặc chưa rang). "Nước khác" = tổng − năm nước lớn nhất cả giai đoạn.');
  const y = ys.at(-1);
  insight('chBIMalt', `Năm ${y} Việt Nam nhập ${nf(maltTot(y).value_usd / 1e6, 0)} triệu USD malt; Úc chiếm ${nf(maltVal(y, 'Úc') / maltTot(y).value_usd * 100, 0)}%, nên chi phí malt phụ thuộc giá lúa mạch (chuỗi IMF trong trang là Canada, proxy) và tỷ giá USD/VND.`);
}
function drawMaltVol() {
  const ys = MY;
  mount('chBIMaltVol', {categories: ys.map(String), series: [{name: 'Khối lượng', color: C.teal, kind: 'bar', values: ys.map(y => maltTot(y).net_weight_kg / 1e6)}], unit: 'nghìn tấn', digits: 0, zeroBase: true, aria: 'Khối lượng malt nhập khẩu'});
  dtable('chBIMaltVol', ['Năm', 'Khối lượng (nghìn tấn)', 'Giá trị (triệu USD)'], ys.slice().reverse().map(y => [y, nf(maltTot(y).net_weight_kg / 1e6, 1), nf(maltTot(y).value_usd / 1e6, 1)]));
  srcLine('chBIMaltVol', ['com'], ys[0] + '–' + ys.at(-1));
  const lo = ys.reduce((a, y) => maltTot(y).net_weight_kg < maltTot(a).net_weight_kg ? y : a, ys[0]), hi = ys.reduce((a, y) => maltTot(y).net_weight_kg > maltTot(a).net_weight_kg ? y : a, ys[0]);
  insight('chBIMaltVol', `Khối lượng malt nhập cao nhất năm ${hi} (${nf(maltTot(hi).net_weight_kg / 1e6, 0)} nghìn tấn) và thấp nhất năm ${lo} (${nf(maltTot(lo).net_weight_kg / 1e6, 0)} nghìn tấn), đi cùng nhịp sản lượng bia.`);
}
function drawAlu() {
  const ms = months(['aluminum', 'usdvnd']), p = ms.at(-1);
  mount('chBIAlu', {categories: ms.map(mLabel), series: [{name: 'Nhôm theo USD', color: C.grey2, kind: 'line', values: ms.map(q => idx('aluminum', q))}, {name: 'Nhôm quy VND', color: C.navy, kind: 'line', values: ms.map(q => vndIdx('aluminum', q))}], unit: '2019 = 100', digits: 1, zeroBase: false, native: 'line', aria: 'Chỉ số giá nhôm theo USD và VND'});
  dtable('chBIAlu', ['Tháng', 'Nhôm (USD/tấn)', 'Tỷ giá (VND/USD)', 'Nhôm (triệu VND/tấn)'], ms.slice().reverse().map(q => [mLabel(q), nf(MAP.aluminum[q], 0), nf(MAP.usdvnd[q], 0), nf(MAP.aluminum[q] * MAP.usdvnd[q] / 1e6, 1)]));
  srcLine('chBIAlu', ['imf', 'fx'], mLabel(ms[0]) + '–' + mLabel(p));
  method('chBIAlu', 'Nhôm quy VND = giá nhôm USD/tấn × tỷ giá trung tâm bình quân tháng; chỉ số = ÷ bình quân năm 2019 × 100. Lon bia làm từ nhôm tấm; giá lon còn gồm phí cán, gia công của nhà sản xuất lon.');
  insight('chBIAlu', `Tháng ${mLabel(p)} nhôm quy VND ở mức ${nf(vndIdx('aluminum', p), 0)}, cao hơn chỉ số theo USD (${nf(idx('aluminum', p), 0)}) vì VND đã mất giá so với 2019: tỷ giá làm chi phí lon tăng thêm ngay cả khi giá nhôm thế giới đứng yên.`);
}
function drawFx() {
  const ms = months(['usdvnd']), p = ms.at(-1);
  mount('chBIFx', {categories: ms.map(mLabel), series: [{name: 'Tỷ giá trung tâm', color: C.navy, kind: 'line', values: ms.map(q => MAP.usdvnd[q])}], unit: 'VND', digits: 0, zeroBase: false, native: 'line', aria: 'Tỷ giá trung tâm USD/VND'});
  dtable('chBIFx', ['Tháng', 'Tỷ giá trung tâm (VND/USD)', 'So cùng kỳ (%)'], ms.slice().reverse().map(q => [mLabel(q), nf(MAP.usdvnd[q], 0), sg(yoy('usdvnd', q), 1)]));
  srcLine('chBIFx', ['fx'], mLabel(ms[0]) + '–' + mLabel(p));
  insight('chBIFx', `Tháng ${mLabel(p)}: ${sg(yoy('usdvnd', p), 1)}% so cùng kỳ; malt và nhôm mua theo USD nên tỷ giá tác động lên giá vốn, nhưng cũng lên giá bán nên chiều tác động lên biên chưa rõ.`);
}
function drawCost() {
  const id = 'chBICost', host = $(id), card = host?.closest('.card'); if (!host || !card) return;
  const nm = D.cost_elements, yS = costYears('SAB'), yB = costYears('BHN'), yAll = [...new Set([...yS, ...yB])].sort();
  let mode = 'SAB';
  const bar = make('div', 'bi-seg'); bar.style.cssText = 'display:flex;gap:6px;margin:0 0 8px;flex-wrap:wrap';
  [['SAB', 'SAB'], ['BHN', 'BHN'], ['both', 'Cả hai']].forEach(([k, t]) => { const b = make('button', 'pill', t); b.type = 'button'; b.dataset.k = k; b.onclick = () => { mode = k; draw(); }; bar.append(b); });
  host.before(bar);
  function draw() {
    [...bar.children].forEach(b => { const on = b.dataset.k === mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); const dk = document.documentElement.dataset.theme === 'dark'; b.style.cssText = `border:1px solid ${on ? (dk ? '#2938A8' : '#1D2678') : (dk ? '#2A3360' : '#c9cfdd')};background:${on ? (dk ? '#2938A8' : '#1D2678') : (dk ? '#161616' : '#fff')};color:${on ? '#fff' : (dk ? '#B4BBDD' : '#3b4256')};border-radius:999px;padding:3px 14px;font:600 12px Inter,sans-serif;cursor:pointer`; });
    card.querySelectorAll('.pw-src, .bi-method, .chart-insight, details.dtable').forEach(n => n.remove());
    const tks = mode === 'both' ? ['SAB', 'BHN'] : [mode];
    const ys = mode === 'both' ? yAll.filter(y => yS.includes(y) && yB.includes(y)) : costYears(mode);
    const cats = mode === 'both' ? ys.flatMap(y => tks.map(tk => y + ' ' + tk)) : ys.map(String);
    const val = (e, i) => mode === 'both' ? share(tks[i % 2], ys[Math.floor(i / 2)], e) : share(mode, ys[i], e);
    mount(id, {categories: cats, series: EL.map(e => ({name: nm[e], color: ELC[e], kind: 'bar', values: cats.map((_, i) => val(e, i))})), unit: '%', digits: 1, zeroBase: true, stackable: true, native: 'stack', aria: 'Cơ cấu chi phí theo yếu tố ' + tks.join(', ')});
    dtable(id, ['Năm', 'Hãng', ...EL.map(e => nm[e] + ' (tỷ đồng)'), 'Tổng (tỷ đồng)', 'Nguyên vật liệu (%)'], ys.slice().reverse().flatMap(y => tks.map(tk => [y, tk, ...EL.map(e => nf(cost(tk, y, e) / 1e9, 0)), nf(costTot(tk, y) / 1e9, 0), nf(share(tk, y, 'materials'), 1)])));
    srcLine(id, tks.map(tk => tk === 'SAB' ? 'sab' : 'bhn'), ys[0] + '–' + ys.at(-1));
    method(id, 'Thuyết minh "Chi phí sản xuất, kinh doanh theo yếu tố" của BCTC hợp nhất: tổng chi phí phát sinh trong năm (gồm sản xuất, bán hàng, quản lý), không phải riêng giá vốn hàng bán. Tỷ trọng = yếu tố ÷ tổng năm.' + (tks.includes('BHN') ? ' Từ năm 2024 BHN gộp công cụ dụng cụ vào nguyên vật liệu.' : '') + (mode === 'both' ? ' Chế độ "Cả hai" chỉ gồm các năm cả hai hãng đều có số.' : ''));
    const t0 = tks[0], a = ys[0], b = ys.at(-1);
    insight(id, tks.map(tk => `Nguyên vật liệu chiếm ${nf(share(tk, b, 'materials'), 0)}% chi phí của ${tk} năm ${b} (năm ${a}: ${nf(share(tk, a, 'materials'), 0)}%)`).join('; ') + ', là khoản lớn nhất trong chi phí theo yếu tố: giá malt, nhôm, gạo là yếu tố cần theo dõi cho biên (độ dẫn lên biên gộp chưa được kiểm chứng).');
  }
  draw();
}
// Chỉ số giá đầu vào tổng hợp (rổ) đặt cạnh biên gộp SAB, BHN theo quý; hai chart xếp dọc cùng trục quý (khác đơn vị nên không chung trục).
function drawComp() {
  const id1 = 'chBICompIn', id2 = 'chBICompGm', card = $(id1)?.closest('.card'); if (!card || !$(id2) || !QS.length) return;
  const IN = QS.map(compQ), GM = {SAB: QS.map(q => gmQ('SAB', q)), BHN: QS.map(q => gmQ('BHN', q))};
  const lastIn = IN.map((v, i) => fin(v) ? i : -1).filter(i => i >= 0).at(-1);
  mount(id1, {categories: QS, series: [{name: 'Chỉ số giá đầu vào tổng hợp', color: C.navy, kind: 'line', values: IN}], unit: '2019 = 100', digits: 0, zeroBase: false, native: 'line', aria: 'Chỉ số giá đầu vào tổng hợp theo quý'});
  mount(id2, {categories: QS, series: [{name: 'Biên gộp SAB', color: C.gold, kind: 'line', values: GM.SAB}, {name: 'Biên gộp BHN', color: C.teal, kind: 'line', values: GM.BHN}], unit: '%', digits: 1, zeroBase: false, native: 'line', aria: 'Biên gộp SAB, BHN theo quý'});
  dtable(id2, ['Quý', 'Chỉ số đầu vào (2019 = 100)', 'Biên gộp SAB (%)', 'Biên gộp BHN (%)'], QS.map((q, i) => [q, nf(IN[i], 1), nf(GM.SAB[i], 1), nf(GM.BHN[i], 1)]).reverse());
  srcLine(id2, ['imf', 'fx', 'sab', 'cq'], QS[0] + '–' + QS.at(-1));
  method(id2, 'Rổ = bình quân chỉ số giá quy VND của lúa mạch, nhôm, gạo (trọng số bằng nhau), tỷ trọng nguyên vật liệu theo chi phí theo yếu tố của SAB, phần còn lại giữ 100. FinSuccess tự tính, không phải giá vốn thực của hãng.');
  const pair = s => { const xs = [], ys = []; QS.forEach((_, i) => { if (i >= 4 && fin(IN[i]) && fin(IN[i - 4]) && fin(GM[s][i]) && fin(GM[s][i - 4])) { xs.push(IN[i] / IN[i - 4] * 100 - 100); ys.push(GM[s][i] - GM[s][i - 4]); } }); return [corr(xs, ys), xs.length]; };
  const [rS, nS] = pair('SAB'), [rB, nB] = pair('BHN');
  if (lastIn != null) insight(id2, `${QS[lastIn]}: chỉ số đầu vào ${sg(IN[lastIn] / IN[lastIn - 4] * 100 - 100, 1)}% so cùng quý năm trước, biên gộp SAB ${sg(GM.SAB[lastIn] - GM.SAB[lastIn - 4], 1)} điểm %. Tương quan giữa hai mức thay đổi theo năm: SAB ${nf(rS, 2)} (n = ${nS}), BHN ${nf(rB, 2)} (n = ${nB}); mẫu nhỏ, chưa phải bằng chứng nhân quả.`);
}
function drawPrice() {
  const rows = TY.map(price), a = rows[0], b = rows.at(-1);
  mount('chBIPrice', {categories: TY.map(String), series: [{name: 'Giá vốn', color: C.grey2, kind: 'bar', values: rows.map(r => r.cogs)}, {name: 'Lãi gộp', color: C.teal, kind: 'bar', values: rows.map(r => r.gp)}, {name: 'Thuế TTĐB', color: C.plum, kind: 'bar', values: rows.map(r => r.ttdb)}, {name: 'VAT', color: C.gold, kind: 'bar', values: rows.map(r => r.vat)}], unit: 'đồng', digits: 1, zeroBase: true, stackable: true, native: 'stack', aria: 'Cơ cấu giá bán gồm thuế theo năm'});
  dtable('chBIPrice', ['Năm', 'Thuế suất TTĐB (%)', 'Giá vốn', 'Lãi gộp', 'Thuế TTĐB', 'VAT', 'Giá gồm thuế', 'Thuế trong giá (%)'], TY.map((y, i) => { const r = rows[i]; return [y, TR[y], nf(r.cogs, 1), nf(r.gp, 1), nf(r.ttdb, 1), nf(r.vat, 1), nf(r.total, 1), nf((r.ttdb + r.vat) / r.total * 100, 1)]; }));
  srcLine('chBIPrice', ['fs', 'ttdb', 'vat', 'cq'], TY[0] + '–' + TY.at(-1));
  method('chBIPrice', T.assumptions.note + ` Biên gộp SAB 4 quý ${gm4Label}: ${nf(sabGm4, 1)}%.`);
  insight('chBIPrice', `Cùng một giá chưa thuế, thuế TTĐB và VAT chiếm ${nf((a.ttdb + a.vat) / a.total * 100, 0)}% giá gồm thuế năm ${TY[0]} và ${nf((b.ttdb + b.vat) / b.total * 100, 0)}% năm ${TY.at(-1)}; giá gồm thuế phải tăng ${nf((b.total / a.total - 1) * 100, 0)}% chỉ để giữ nguyên phần nhà sản xuất nhận.`);
}
/* ================= Sub-tab ================= */
Object.assign(sub, {
  d: 'Giá lúa mạch, malt, gạo, nhôm và tỷ giá đi vào chi phí, biên gộp của hãng bia thế nào, và thuế chiếm bao nhiêu trong giá bán.',
  asof: () => ['barley', 'aluminum', 'rice', 'sugar', 'usdvnd'].map(lastP).filter(Boolean).sort().at(-1),
  flow: [['raw', 'Nguyên liệu', 'Lúa mạch, malt, gạo, đường'], ['pack', 'Bao bì & tỷ giá', 'Nhôm làm lon, USD/VND'], ['cost', 'Chi phí', 'Cơ cấu chi phí SAB, BHN'], ['price', 'Giá bán', 'Thuế trong giá theo lộ trình']],
  items: [
    {stage: 'raw'},
    {q: 'Giá nguyên liệu bia thế giới đang lên hay xuống?', id: 'rf-q-in-raw', meta: 'chỉ số bình quân 2019 = 100 · giá IMF theo tháng', main: ['bia-i01'], sup: ['bia-i02'], build: safe(() => { drawRaw(); drawMaltPx(); })},
    {q: 'Việt Nam nhập malt từ đâu, bao nhiêu?', id: 'rf-q-in-malt', meta: 'HS 1107 · UN Comtrade, Việt Nam khai báo, theo năm', main: ['bia-i03'], sup: ['bia-i04'], build: safe(() => { drawMalt(); drawMaltVol(); })},
    {stage: 'pack'},
    {q: 'Nhôm làm lon và tỷ giá đẩy chi phí bao bì lên bao nhiêu?', id: 'rf-q-in-pack', meta: 'chỉ số 2019 = 100 · nhôm LME × tỷ giá trung tâm', main: ['bia-i05'], sup: ['bia-i06'], build: safe(() => { drawAlu(); drawFx(); })},
    {stage: 'cost'},
    {q: 'Nguyên vật liệu chiếm bao nhiêu trong chi phí của SAB, BHN?', id: 'rf-q-in-cost', meta: '% tổng chi phí theo yếu tố · thuyết minh BCTC hợp nhất', main: ['bia-i07'], sup: [], build: safe(() => { drawCost(); })},
    {q: 'Giá đầu vào tổng hợp có đi cùng biên gộp không?', id: 'rf-q-in-comp', meta: 'chỉ số rổ 2019 = 100 · biên gộp % · theo quý · FinSuccess tự tính', main: ['bia-i08'], sup: [], build: safe(() => { drawComp(); })},
    {stage: 'price'},
    {q: 'Thuế chiếm bao nhiêu trong giá bia khi thuế TTĐB lên 90%?', id: 'rf-q-in-price', meta: '<b>minh họa</b> trên 100 đồng giá chưa thuế · thuế TTĐB 65% → 90% (2026–2031), VAT 10%', main: ['bia-i11'], sup: [], build: safe(() => { drawPrice(); })},
  ],
});
})();
