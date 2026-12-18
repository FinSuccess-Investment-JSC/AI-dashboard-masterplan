/* Sữa › Bức tranh ngành › 04 Thị trường & tiêu dùng (02/12/2026).
   Dữ liệu: window.DAIRY_MARKET (data/dairy-market.js ← scripts/build_dairy_market.py ← data/dairy/market/*.json).
   Luồng: Nhân khẩu → Tiêu dùng bình quân → Thị trường (giá trị bán lẻ) → Doanh nghiệp đầu ngành (Vinamilk trong nước / nước ngoài).
   Mọi số dẫn xuất (số trẻ sinh, chỉ số 2012 = 100, tăng trưởng, tỷ trọng) tính ở đây từ số gốc; năm thiếu để trống, không nội suy.
   Gán items/flow/asof vào sub-tab k:'market' lúc nạp (trước pkg-frame.js); chart vẽ trong build() sau khi pane đã gắn vào trang. */
(() => {
'use strict';
const M = window.DAIRY_MARKET, P = window.PKG;
if (!M || !P || document.body.dataset.pkg !== 'dairy') return;
const sub = P.tree?.mt2?.subs?.find(s => s.k === 'market'); if (!sub) return;
const C = {navy: '#2938A8', teal: '#59C5C8', plum: '#861C52', gold: '#c29100', grey: '#6b7686', g2: '#9AA3B5', g3: '#C9CDD6'};
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const $ = id => document.getElementById(id);
const ser = (grp, key) => M[grp].series.find(s => s.key === key);
const map = s => Object.fromEntries((s?.observations || []).map(o => [o.period, o.value]));

/* ---------- số gốc + dẫn xuất ---------- */
const CBR = map(ser('demography', 'cbr')), TFR = map(ser('demography', 'tfr')), POP = map(ser('demography', 'pop')), GDP = map(ser('demography', 'gdppc'));
// Số Cục Thống kê (điều tra biến động dân số 01/4) để chuỗi riêng, không nối vào WDI; chỉ ghi ở dòng nguồn.
const NSO_CBR = map(ser('demography', 'cbr_nso')), NSO_TFR = map(ser('demography', 'tfr_nso'));
const nsoTxt = (m, unit, d) => { const y = Object.keys(m).sort().at(-1); return y ? `; Cục Thống kê (chuỗi riêng, không nối WDI): năm ${y} ${nf(m[y], d)}${unit}` : ''; };
const DY = Object.keys(CBR).filter(y => POP[y]).sort();
const BIRTH = Object.fromEntries(DY.map(y => [y, CBR[y] * POP[y] / 1000 / 1000])); // nghìn trẻ
const FR = M.consumption.series, FY = [...new Set(FR.flatMap(s => s.observations.map(o => o.period)))].sort();
const VN = map(FR.find(s => s.country === 'VNM'));
const MG = map(ser('market_growth', 'dairy_value_growth'));
const DOM = map(ser('vnm_geo', 'domestic')), OVS0 = map(ser('vnm_geo', 'overseas')), TOT = map(ser('vnm_geo', 'total'));
const GY = Object.keys(TOT).sort();
const OVS = Object.fromEntries(GY.map(y => [y, fin(OVS0[y]) ? OVS0[y] : (fin(TOT[y]) && fin(DOM[y]) ? TOT[y] - DOM[y] : null)]));
const yoy = (m, y) => { const p = String(Number(y) - 1); return fin(m[y]) && fin(m[p]) && m[p] ? (m[y] / m[p] - 1) * 100 : null; };
const cagr = (a, b, n) => fin(a) && fin(b) && a > 0 && n > 0 ? (Math.pow(b / a, 1 / n) - 1) * 100 : null;

/* ---------- thẻ ---------- */
const hold = document.createElement('div'); hold.hidden = true; hold.className = 'sua-m-hold';
function card(id, chart, title, note) {
  const c = document.createElement('div'); c.className = 'card sua-m';
  Object.assign(c.dataset, {blockId: id, updateKind: 'document', cadence: 'annual', refreshStatus: 'snapshot'});
  c.innerHTML = `<div class="chart-title">${esc(title)}</div>${note ? `<div class="chart-sub">${esc(note)}</div>` : ''}<div id="${chart}" class="sua-m-chart"></div>`;
  hold.append(c); return c;
}
function src(chart, text) { const c = $(chart)?.closest('.card'); if (!c || c.querySelector(':scope > .pw-src')) return; const n = document.createElement('div'); n.className = 'pw-src'; n.textContent = 'Nguồn: ' + text; n.dataset.tidied = n.innerHTML; c.append(n); c.dataset.refreshStatus = 'loaded'; }
function insight(chart, text) { const c = $(chart)?.closest('.card'); if (!c || !text || c.querySelector(':scope > .chart-insight')) return; const n = document.createElement('div'); n.className = 'chart-insight'; n.dataset.inputOwner = 'ai'; n.innerHTML = '<b>Cách hiểu trong bối cảnh ngành · AI:</b> '; n.append(text); c.append(n); }
function table(chart, head, rows) {
  const c = $(chart)?.closest('.card'); if (!c || c.querySelector(':scope > details.dtable')) return;
  const d = document.createElement('details'); d.className = 'dtable';
  d.innerHTML = `<summary>Chi tiết dữ liệu</summary><div class="sua-m-tw"><table class="fintbl"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const s = c.querySelector(':scope > .pw-src'); s ? s.before(d) : c.append(d);
}
function mount(id, model) {
  const host = $(id); if (!host || host.dataset.done) return; host.dataset.done = '1';
  const m = {key: id, zeroBase: true, height: 270, ...model};
  if (window.ChartTypes?.mount) ChartTypes.mount(host, m, () => { host.innerHTML = ChartTypes.render(m, m.native || 'bar'); });
  else if (window.barLineChart) barLineChart(id, m);
}

const CY = FY.filter(y => FR.every(s => s.observations.some(o => o.period === y))).at(-1) || FY.at(-1);
card('sua-m01', 'chDMBirth', 'Số trẻ sinh ra mỗi năm (nghìn trẻ)', 'Việt Nam · tỷ suất sinh thô × dân số');
card('sua-m02', 'chDMTfr', 'Tổng tỷ suất sinh (con/phụ nữ)', 'Việt Nam · mức thay thế 2,1');
card('sua-m03', 'chDMPc', 'Tiêu thụ sữa tươi bình quân (kg/người/năm)', 'Việt Nam · sữa nước, sữa chua, kem sữa; không gồm sữa bột, phô mai, bơ');
card('sua-m04', 'chDMIdx', 'Sữa tươi bình quân và GDP đầu người (2012 = 100)', 'Việt Nam · chỉ số');
card('sua-m05', 'chDMCmp', 'Tiêu thụ sữa tươi bình quân 8 nước châu Á (kg/người/năm)', 'năm ' + CY);
card('sua-m06', 'chDMCmpT', 'Tiêu thụ sữa tươi bình quân theo năm (kg/người/năm)', 'Việt Nam so với Thái Lan, Trung Quốc, Nhật Bản');
card('sua-m07', 'chDMMkt', 'Tăng trưởng giá trị ngành sữa và doanh thu trong nước Vinamilk (%)', 'so với năm trước');
card('sua-m08', 'chDMGeo', 'Doanh thu thuần Vinamilk theo thị trường (tỷ đồng)', 'hợp nhất · trong nước / nước ngoài');
card('sua-m09', 'chDMOvs', 'Tỷ trọng doanh thu nước ngoài của Vinamilk (%)', 'nước ngoài ÷ doanh thu thuần hợp nhất');
(document.body || document.documentElement).append(hold);

/* ---------- vẽ ---------- */
const WB = 'World Bank (WDI)', OF = 'OECD-FAO Agricultural Outlook 2026–2035', VNMS = 'Vinamilk, BCTC kiểm toán và báo cáo thường niên';
function drawBirth() {
  mount('chDMBirth', {categories: DY, series: [{name: 'Số trẻ sinh', color: C.navy, kind: 'bar', values: DY.map(y => BIRTH[y])}], unit: 'nghìn trẻ', digits: 0, aria: 'Số trẻ sinh mỗi năm'});
  src('chDMBirth', WB + '; FinSuccess tính' + nsoTxt(NSO_CBR, '‰ (tỷ suất sinh thô)', 1));
  table('chDMBirth', ['Năm', 'Tỷ suất sinh thô (‰)', 'Dân số (triệu)', 'Số trẻ sinh (nghìn)'], DY.map(y => [y, nf(CBR[y], 2), nf(POP[y] / 1e6, 2), nf(BIRTH[y], 0)]));
  const a = DY[0], b = DY.at(-1), pk = DY.reduce((x, y) => BIRTH[y] > BIRTH[x] ? y : x, a);
  insight('chDMBirth', `Số trẻ sinh đạt đỉnh ${nf(BIRTH[pk], 0)} nghìn năm ${pk}, còn ${nf(BIRTH[b], 0)} nghìn năm ${b} (${sg((BIRTH[b] / BIRTH[pk] - 1) * 100, 0)}%): nhóm khách hàng của sữa bột trẻ em thu hẹp dần dù dân số vẫn tăng.`);
}
function drawTfr() {
  const ys = Object.keys(TFR).sort();
  mount('chDMTfr', {categories: ys, series: [{name: 'Tổng tỷ suất sinh', color: C.plum, kind: 'line', values: ys.map(y => TFR[y])}, {name: 'Mức sinh thay thế', color: C.g2, kind: 'line', values: ys.map(() => 2.1)}], unit: 'con/phụ nữ', digits: 2, zeroBase: false, aria: 'Tổng tỷ suất sinh'});
  src('chDMTfr', WB + nsoTxt(NSO_TFR, ' con/phụ nữ', 2));
}
function drawPc() {
  mount('chDMPc', {categories: FY, series: [{name: 'Việt Nam', color: C.navy, kind: 'bar', values: FY.map(y => VN[y] ?? null)}], unit: 'kg/người/năm', digits: 1, aria: 'Tiêu thụ sữa tươi bình quân Việt Nam'});
  src('chDMPc', OF);
  table('chDMPc', ['Năm', 'kg/người/năm', 'So năm trước (%)'], FY.map(y => [y, nf(VN[y], 2), sg(yoy(VN, y), 1)]));
  const a = FY[0], b = FY.at(-1);
  insight('chDMPc', `Bình quân mỗi người Việt dùng ${nf(VN[b], 1)} kg sản phẩm sữa tươi năm ${b}, gấp ${nf(VN[b] / VN[a], 1)} lần năm ${a} (${sg(cagr(VN[a], VN[b], b - a), 1)}%/năm); từ 2020 tốc độ chậm lại còn ${sg(cagr(VN['2020'], VN[b], b - 2020), 1)}%/năm.`);
}
function drawIdx() {
  const ys = FY.filter(y => fin(GDP[y]) && fin(VN[y])), a = ys[0], ix = (m, y) => m[y] / m[a] * 100;
  mount('chDMIdx', {categories: ys, series: [{name: 'Sữa tươi bình quân', color: C.navy, kind: 'line', values: ys.map(y => ix(VN, y))}, {name: 'GDP đầu người (USD)', color: C.gold, kind: 'line', values: ys.map(y => ix(GDP, y))}], unit: a + ' = 100', digits: 0, zeroBase: false, aria: 'Chỉ số tiêu thụ sữa tươi và GDP đầu người'});
  src('chDMIdx', OF + '; ' + WB);
  table('chDMIdx', ['Năm', 'Sữa tươi (kg/người)', 'GDP đầu người (USD)'], ys.map(y => [y, nf(VN[y], 2), nf(GDP[y], 0)]));
}
function drawCmp() {
  const rows = FR.map(s => [s.title, map(s)[CY], s.country]).filter(r => fin(r[1])).sort((p, q) => q[1] - p[1]);
  mount('chDMCmp', {categories: rows.map(r => r[0]), series: [{name: 'Năm ' + CY, color: C.navy, kind: 'bar', values: rows.map(r => r[1])}], unit: 'kg/người/năm', digits: 1, native: 'hbar', time: false, aria: 'So sánh tiêu thụ sữa tươi bình quân'});
  src('chDMCmp', OF);
  const v = x => rows.find(r => r[2] === x)?.[1];
  insight('chDMCmp', `Năm ${CY}, Việt Nam (${nf(v('VNM'), 1)} kg) chỉ sau Nhật Bản (${nf(v('JPN'), 1)}), Trung Quốc (${nf(v('CHN'), 1)}) và Thái Lan (${nf(v('THA'), 1)}) trong nhóm; Malaysia, Philippines thấp vì dùng chủ yếu sữa bột hoàn nguyên, không tính vào nhóm sữa tươi.`);
}
function drawCmpT() {
  const pick = ['VNM', 'THA', 'CHN', 'JPN'], col = {VNM: C.navy, THA: C.teal, CHN: C.plum, JPN: C.g2};
  mount('chDMCmpT', {categories: FY, series: pick.map(k => { const s = FR.find(x => x.country === k), m = map(s); return {name: s.title, color: col[k], kind: 'line', values: FY.map(y => m[y] ?? null)}; }), unit: 'kg/người/năm', digits: 1, aria: 'Tiêu thụ sữa tươi bình quân theo năm'});
  src('chDMCmpT', OF);
  table('chDMCmpT', ['Nước', ...FY], FR.map(s => { const m = map(s); return [s.title, ...FY.map(y => nf(m[y], 1))]; }));
}
function drawMkt() {
  const ys = [...new Set([...Object.keys(MG), ...GY.slice(1)])].sort();
  mount('chDMMkt', {categories: ys, series: [{name: 'Giá trị ngành sữa (NielsenIQ)', color: C.navy, kind: 'bar', values: ys.map(y => MG[y] ?? null)}, {name: 'Doanh thu trong nước Vinamilk', color: C.gold, kind: 'line', values: ys.map(y => yoy(DOM, y))}], unit: '%', digits: 1, aria: 'Tăng trưởng ngành sữa và doanh thu trong nước Vinamilk'});
  src('chDMMkt', 'Vinamilk, báo cáo thường niên (dẫn NielsenIQ); ' + VNMS);
  table('chDMMkt', ['Năm', 'Ngành sữa (%)', 'Vinamilk trong nước (%)'], ys.map(y => [y, fin(MG[y]) ? sg(MG[y], 1) : '—', sg(yoy(DOM, y), 1)]));
  const ks = Object.keys(MG).sort(), neg = ks.filter(y => MG[y] < 0);
  insight('chDMMkt', `Giá trị ngành sữa giảm ở ${neg.length}/${ks.length} năm có số (${neg.join(', ')}), trong khi doanh thu trong nước của Vinamilk đi ngang quanh ${nf(DOM[GY.at(-1)] / 1000, 0)} nghìn tỷ đồng (năm ${GY.at(-1)}): ở các năm có số, thị trường trong nước chưa tăng về giá trị; chưa gồm kết quả quý của năm đang chạy.`);
}
function drawGeo() {
  mount('chDMGeo', {categories: GY, series: [{name: 'Trong nước', color: C.navy, kind: 'bar', values: GY.map(y => DOM[y])}, {name: 'Nước ngoài', color: C.teal, kind: 'bar', values: GY.map(y => OVS[y])}], unit: 'tỷ đồng', digits: 0, stackable: true, native: 'stack', aria: 'Doanh thu Vinamilk theo thị trường'});
  src('chDMGeo', VNMS);
  table('chDMGeo', ['Năm', 'Trong nước', 'Nước ngoài', 'Tổng', 'Cách lấy nước ngoài'], GY.map(y => [y, nf(DOM[y], 0), nf(OVS[y], 0), nf(TOT[y], 0), fin(OVS0[y]) ? 'bảng bộ phận BCTC' : 'tổng − trong nước']));
  const a = GY[0], b = GY.at(-1), n = b - a;
  insight('chDMGeo', `${a}–${b}, doanh thu trong nước ${sg(cagr(DOM[a], DOM[b], n), 1)}%/năm còn nước ngoài ${sg(cagr(OVS[a], OVS[b], n), 1)}%/năm: phần tăng thêm của Vinamilk chủ yếu đến từ thị trường ngoài Việt Nam.`);
}
function drawOvs() {
  mount('chDMOvs', {categories: GY, series: [{name: 'Tỷ trọng nước ngoài', color: C.teal, kind: 'line', values: GY.map(y => fin(OVS[y]) && TOT[y] ? OVS[y] / TOT[y] * 100 : null)}], unit: '%', digits: 1, zeroBase: false, aria: 'Tỷ trọng doanh thu nước ngoài'});
  src('chDMOvs', VNMS + '; FinSuccess tính');
}

/* ---------- cây sub-tab ---------- */
sub.d = 'Ai mua sữa, mua bao nhiêu và thị trường đang tăng hay giảm: nhân khẩu học, tiêu thụ bình quân, giá trị ngành, doanh thu trong nước – nước ngoài của doanh nghiệp đầu ngành.';
sub.asof = () => [DY.at(-1), FY.at(-1), Object.keys(MG).sort().at(-1), GY.at(-1)].filter(Boolean).sort().at(-1) || '';
sub.flow = [['dem', 'Nhân khẩu', 'Trẻ sinh, mức sinh'], ['cons', 'Tiêu dùng', 'Sữa tươi bình quân đầu người'], ['mkt', 'Thị trường', 'Giá trị bán lẻ ngành sữa'], ['firm', 'Doanh nghiệp', 'Vinamilk trong nước · nước ngoài']];
sub.items = [
  {stage: 'dem'},
  {q: 'Số trẻ sinh ra, khách hàng của sữa bột trẻ em, đang giảm bao nhiêu?', id: 'rf-q-mbirth', meta: 'nghìn trẻ · World Bank, FinSuccess tính', main: ['sua-m01'], sup: ['sua-m02'], build: () => { drawBirth(); drawTfr(); }},
  {stage: 'cons'},
  {q: 'Mỗi người Việt dùng bao nhiêu sữa tươi một năm?', id: 'rf-q-mpc', meta: 'kg/người/năm · OECD-FAO', main: ['sua-m03'], sup: ['sua-m04'], build: () => { drawPc(); drawIdx(); }},
  {q: 'Mức tiêu thụ đó cao hay thấp so với khu vực?', id: 'rf-q-mcmp', meta: 'kg/người/năm · OECD-FAO, cùng định nghĩa cho mọi nước', main: ['sua-m05'], sup: ['sua-m06'], build: () => { drawCmp(); drawCmpT(); }},
  {stage: 'mkt'},
  {q: 'Giá trị thị trường sữa đang tăng hay giảm?', id: 'rf-q-mmkt', meta: '% so năm trước · NielsenIQ qua báo cáo thường niên Vinamilk', main: ['sua-m07'], build: drawMkt},
  {stage: 'firm'},
  {q: 'Doanh nghiệp đầu ngành tăng trưởng nhờ trong nước hay nước ngoài?', id: 'rf-q-mgeo', meta: 'tỷ đồng · Vinamilk hợp nhất, theo vị trí khách hàng', main: ['sua-m08'], sup: ['sua-m09'], build: () => { drawGeo(); drawOvs(); }},
];
})();
