/* Dashboard ngành Phân bón (Phan-bon/) theo khung trang Điện (25/11/2026):
   - Tổng quan ngành: Bản tin dữ liệu (câu mô tả + 4 ô số có đường nhỏ), sub-tab 00 Bản đồ ngành (sơ đồ chuỗi giá trị tương tác
     ValueChain.draw như Điện, tỷ trọng doanh thu, sản lượng năm) và 01 Doanh nghiệp niêm yết (thẻ từng mã).
   - Bức tranh ngành: thanh pp-nav theo loại phân 01 Phân đạm · 02 Phân lân & DAP · 03 NPK & kali · 04 Nguồn khí · 05 Ma trận tác động (26/11/2026, bỏ Chính sách & thuế); mỗi sub-tab có
     hàng KPI, nhóm câu hỏi đánh số (pp-panel) với chart chính + chart phụ (so cùng tháng theo năm, bảng nhiệt so cùng kỳ).
   - Tài chính ngành: app/fertilizer-finance.js (chép bộ Tài chính ngành của Điện qua BĐS KCN).
   Chart vẽ bằng ChartTypes (app/chart-types.js, như Điện): nút Số kỳ, Bảng, Tùy chỉnh; dòng "Nguồn:" hiện sẵn ở góc phải dưới.
   Chỉ mô tả dữ liệu, không nhận định. Dữ liệu: window.FERT_DATA (scripts/build_fertilizer.py). */
(() => {
'use strict';
const D = window.FERT_DATA;
if (!D) return;
const S = D.series || {}, F = D.fin;
const E = F && window.IndustryFin ? IndustryFin.create(F) : null;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fin = v => typeof v === 'number' && Number.isFinite(v);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '–';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '–';
const mL = ym => `T${+ym.slice(5, 7)}/${ym.slice(0, 4)}`;
const qL = p => `Q${p.slice(5)}/${p.slice(0, 4)}`;
const dL = d => d.slice(0, 10).split('-').reverse().join('/');
const C = {navy: '#1D2678', blue: '#2938A8', teal: '#2a9fa3', gold: '#c98a00', plum: '#861C52', grey: '#3d4653', sky: '#8997D6', slate: '#5a6682', bronze: '#b8801f'};
const YEARC = ['#C9D0EE', '#8997D6', '#4B5BD4', '#1D2678'];  // màu năm cũ → năm mới (như chart so cùng tháng của Điện)
const SRC = {
  wb: '<a href="https://www.worldbank.org/en/research/commodity-markets" target="_blank" rel="noopener">World Bank · Pink Sheet</a>',
  zce: '<a href="https://finance.sina.com.cn/futures/quotes/UR0.shtml" target="_blank" rel="noopener">Sina Finance · Sở GDHH Trịnh Châu (UR0)</a>',
  nso: '<a href="https://www.nso.gov.vn/bao-cao-tinh-hinh-kinh-te-xa-hoi-hang-thang/" target="_blank" rel="noopener">Cục Thống kê · số liệu KT-XH tháng</a>',
  vnd: '<a href="https://api-finfo.vndirect.com.vn/v4/financial_statements" target="_blank" rel="noopener">BCTC hợp nhất theo quý (VNDirect finfo)</a>',
  ar: 'Báo cáo thường niên, website doanh nghiệp',
};
const recs = k => (S[k] && S[k].records) || [];
const last = k => recs(k).at(-1);
const val = (k, d) => { const r = recs(k).find(x => x.date === d); return r ? r.value : null; };
const ymAdd = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const yoy = (k, d) => { const a = val(k, d), b = val(k, ymAdd(d, -12)); return fin(a) && fin(b) && b ? (a / b - 1) * 100 : null; };
const months = (from, to) => { const out = []; for (let m = from; m <= to; m = ymAdd(m, 1)) out.push(m); return out; };
const ytd = (k, y, M) => { let s = 0; for (let m = 1; m <= M; m++) { const v = val(k, `${y}-${String(m).padStart(2, '0')}`); if (!fin(v)) return null; s += v; } return s; };

/* ---------- thẻ chart (cùng cấu trúc thẻ của Điện) ---------- */
function card(id, title, o = {}) {
  const c = el('div', 'card pp-card fs-share-host' + (o.cls ? ' ' + o.cls : ''));
  c.dataset.blockId = id; c.dataset.updateKind = o.kind || 'public'; c.dataset.cadence = o.cadence || 'monthly'; c.dataset.refreshStatus = 'loaded';
  c.innerHTML = `<div class="chart-title">${esc(title)}${o.info ? '<button class="chart-info-button fb-info-btn" type="button" aria-expanded="false" aria-label="Cách đọc, cách tính">ⓘ</button>' : ''}</div>`
    + (o.sub ? `<div class="chart-sub">${o.sub}</div>` : '') + (o.info ? `<div class="fb-info" hidden>${o.info}</div>` : '')
    + `<div class="pp-host" id="${id}-host"></div><div class="pw-src">Nguồn: ${o.source || ''}</div>` + (o.note ? `<div class="pw-src-note">${esc(o.note)}</div>` : '');
  const b = c.querySelector('.fb-info-btn');
  if (b) b.addEventListener('click', () => { const i = c.querySelector('.fb-info'); i.hidden = !i.hidden; b.setAttribute('aria-expanded', String(!i.hidden)); });
  return {el: c, host: c.querySelector('.pp-host')};
}
function chart(host, key, categories, series, o = {}) {
  const model = {key, categories, series: series.map(s => ({...s, values: s.values.map(v => fin(v) ? Math.round(v * 100) / 100 : null)})), unit: o.unit || '', digits: o.digits ?? 0,
    stackable: !!o.stackable, native: o.native || 'line', zeroBase: o.zeroBase !== false, aria: o.aria || key};
  if (o.native === 'line' || !o.native) model.series.forEach(s => { s.kind = s.kind || 'line'; });
  if (!window.ChartTypes) return;
  ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, model.native); });
}
// Bảng nhiệt so cùng kỳ năm × tháng (kiểu .pv-hm của Điện).
function heat(id, title, sub, k, years, source) {
  const cell = v => v == null ? '#EEF0F6' : v >= 30 ? '#1D2678' : v >= 15 ? '#2938A8' : v >= 5 ? '#6171C5' : v >= 0 ? '#B3BDE8' : v >= -15 ? '#f3c3ad' : '#dd7f4e';
  const c = el('div', 'card pv-hm'); c.dataset.blockId = id; c.dataset.updateKind = 'public'; c.dataset.cadence = 'monthly';
  const rows = years.map(y => `<div class="pv-hm-row"><span class="pv-hm-y">${y}</span>${Array.from({length: 12}, (_, i) => {
    const m = `${y}-${String(i + 1).padStart(2, '0')}`, v = yoy(k, m);
    return `<span class="pv-hm-c" style="background:${cell(v)};color:${v != null && v >= 5 ? '#fff' : '#303540'}" title="${i + 1}/${y}: ${v == null ? 'chưa có số' : sg(v) + '% so cùng kỳ'}">${v == null ? '' : sg(v, 0)}</span>`; }).join('')}</div>`).join('');
  c.innerHTML = `<div class="chart-title">${esc(title)}</div><div class="chart-sub">${sub}</div>
    <div class="pv-hm-grid"><div class="pv-hm-row pv-hm-head"><span class="pv-hm-y"></span>${Array.from({length: 12}, (_, i) => `<span>T${i + 1}</span>`).join('')}</div>${rows}</div>
    <div class="pw-src">Nguồn: ${source}; tự tính so cùng tháng năm trước</div>`;
  return c;
}
// Chart "so cùng tháng": mỗi năm một chuỗi, trục T1…T12 (như chart sản lượng tháng của Điện).
function seasonal(host, key, k, years, o = {}) {
  const cats = Array.from({length: 12}, (_, i) => `T${String(i + 1).padStart(2, '0')}`);
  const cols = YEARC.slice(-years.length);
  chart(host, key, cats, years.map((y, j) => ({name: String(y), color: cols[j], kind: o.native === 'line' ? 'line' : 'bar', values: cats.map((_, i) => val(k, `${y}-${String(i + 1).padStart(2, '0')}`))})),
    {unit: o.unit, digits: o.digits, native: o.native || 'bar', zeroBase: o.zeroBase});
}
const panel = (num, q, sub) => el('section', 'pp-panel pp-q', `<header class="pp-ph"><span class="pp-num">${num}</span><div><h3>${esc(q)}</h3>${sub ? `<p>${sub}</p>` : ''}</div></header>`);
const two = (...cards) => { const g = el('div', 'grid two g2'); cards.forEach(c => g.append(c.el || c)); return g; };
// Ô KPI có đường nhỏ (giống hàng KPI đầu sub-tab của Điện).
function kpi(label, value, unit, delta, sub, spark, color) {
  const k = el('div', 'kpi pp-kpi', `<div class="label l">${esc(label)}</div><div class="value v">${value}${unit ? `<small> ${esc(unit)}</small>` : ''}</div><div class="delta pp-neutral">${delta || ''}</div><div class="sub s">${sub || ''}</div><div class="fb-spark"></div>`);
  if (spark && window.ChartTypes) requestAnimationFrame(() => ChartTypes.spark(k.querySelector('.fb-spark'), spark, color || C.blue));
  return k;
}
const kpiRow = items => { const g = el('section', 'grid kpis pp-kpis'); items.forEach(i => g.append(i)); return g; };
const tail = (k, n) => recs(k).slice(-n).map(r => r.value);
const lastYears = (k, n) => { const ys = [...new Set(recs(k).map(r => r.date.slice(0, 4)))]; return ys.slice(-n); };

/* =========================== TỔNG QUAN NGÀNH =========================== */
function brief() {
  const host = $('#dataBrief'); if (!host) return;
  const u = last('urea'), dap = last('dap'), g = last('gas_eu'), o = last('urea_output'), M = +o.date.slice(5), y = +o.date.slice(0, 4);
  const uo = ytd('urea_output', y, M), uo0 = ytd('urea_output', y - 1, M), no = ytd('npk_output', y, M), no0 = ytd('npk_output', y - 1, M);
  const lead = `Giá urê thế giới ${mL(u.date)} ${nf(u.value)} USD/tấn (${sg(yoy('urea', u.date))}% so cùng kỳ), DAP ${nf(dap.value)} USD/tấn (${sg(yoy('dap', dap.date))}%); `
    + `khí châu Âu ${nf(g.value, 1)} USD/MMBtu (${sg(yoy('gas_eu', g.date), 0)}%); sản lượng urê ${M} tháng ${nf(uo)} nghìn tấn (${sg((uo / uo0 - 1) * 100)}%), NPK ${nf(no)} nghìn tấn (${sg((no / no0 - 1) * 100)}%).`;
  const tiles = [
    ['Giá urê thế giới', nf(u.value), 'USD/tấn', `${sg(yoy('urea', u.date))}% so cùng kỳ · ${mL(u.date)}`, tail('urea', 36), C.blue, SRC.wb],
    ['Giá DAP', nf(dap.value), 'USD/tấn', `${sg(yoy('dap', dap.date))}% so cùng kỳ · ${mL(dap.date)}`, tail('dap', 36), C.gold, SRC.wb],
    ['Khí châu Âu (TTF)', nf(g.value, 1), 'USD/MMBtu', `${sg(yoy('gas_eu', g.date), 0)}% so cùng kỳ · ${mL(g.date)}`, tail('gas_eu', 36), C.grey, SRC.wb],
    [`Sản lượng urê ${M} tháng`, nf(uo), 'nghìn tấn', `${sg((uo / uo0 - 1) * 100)}% so cùng kỳ · 01–${String(M).padStart(2, '0')}/${y}`, tail('urea_output', 36), C.teal, SRC.nso],
  ];
  host.innerHTML = `<div class="db-l"><div class="db-k"><span class="db-dot"></span>Bản tin dữ liệu</div><div class="db-tk">Phân bón</div><p class="db-lead">${esc(lead)}</p></div><div class="db-r"></div>`;
  tiles.forEach(([t, v, un, s, sp, col, src]) => {
    const c = el('div', 'db-c card', `<div class="db-ch">${esc(t)}</div><div class="db-v">${v}<span class="db-u">${esc(un)}</span></div><div class="db-s">${esc(s)}</div><div class="db-spark"></div><div class="pw-src">Nguồn: ${src}</div>`);
    host.querySelector('.db-r').append(c);
    if (window.ChartTypes) requestAnimationFrame(() => ChartTypes.spark(c.querySelector('.db-spark'), sp, col));
  });
}
// Tỷ trọng doanh thu 4 quý gần nhất theo nhóm sản phẩm (chip % và độ dày luồng trên sơ đồ).
function groupShare() {
  if (!E) return {};
  const r = E.byGroup('revenue', E.tickers, 'ttm'), i = r.labels.length - 1, tot = r.groups.reduce((a, g) => a + (g.values[i] || 0), 0);
  return Object.fromEntries(r.groups.map(g => [g.id, tot ? g.values[i] / tot * 100 : null]));
}
function chain(host) {
  if (!window.ValueChain) return;
  const K = {gas: C.blue, coal: C.grey, phos: C.gold, pot: C.plum, npk: C.teal, out: C.slate, pol: C.bronze}, H = 74, share = groupShare();
  const N = [
    ['gas', 20, 40, 230, K.gas, 'gas', 'Khí tự nhiên', 'Mỏ khí trong nước'],
    ['coal', 20, 140, 230, K.coal, 'coal', 'Than', 'Than antraxit trong nước'],
    ['apatit', 20, 240, 230, K.phos, 'box', 'Quặng apatit • lưu huỳnh', 'Apatit Lào Cai'],
    ['potash', 20, 340, 230, K.pot, 'ship', 'Kali (MOP)', 'Nhập khẩu'],
    ['urea_gas', 318, 40, 262, K.gas, 'factory', 'Đạm urê từ khí', 'DPM • DCM'],
    ['urea_coal', 318, 140, 262, K.coal, 'factory', 'Đạm urê từ than', 'DHB'],
    ['phosphate', 318, 240, 262, K.phos, 'refinery', 'DAP • supe lân • lân nung chảy', 'DDV • LAS • VAF • NFC'],
    ['npk', 318, 340, 262, K.npk, 'factory', 'NPK phối trộn', 'BFC • SFG'],
    ['import', 672, 40, 218, K.pot, 'ship', 'Phân bón nhập khẩu', 'Urê • DAP • kali • NPK'],
    ['dist', 672, 190, 218, K.out, 'truck', 'Phân phối • đại lý', 'Tổng công ty • đại lý cấp 1–2'],
    ['export', 672, 340, 218, K.out, 'ship', 'Xuất khẩu', 'Thị trường nước ngoài'],
    ['policy', 935, 40, 222, K.pol, 'law', 'Chính sách', 'Thuế GTGT 5% • giá khí'],
    ['farm', 935, 190, 222, K.out, 'leaf', 'Nông dân', 'Lúa • cà phê • cây ăn trái'],
  ];
  const into = (id, c, o) => [id, 'dist', c, (R, cy) => `M${R(id)} ${cy(id)} C626 ${cy(id)},626 ${cy('dist') + o},672 ${cy('dist') + o}`];
  const E2 = [
    ['gas', 'urea_gas', K.gas], ['coal', 'urea_coal', K.coal], ['apatit', 'phosphate', K.phos], ['potash', 'npk', K.pot],
    into('urea_gas', K.gas, -18), into('urea_coal', K.coal, -6), into('phosphate', K.phos, 6), into('npk', K.npk, 18),
    ['urea_gas', 'npk', K.gas, () => `M${318 + 262} ${40 + H / 2 + 14} H606 V${340 + H / 2 - 10} H${318 + 262}`],
    ['phosphate', 'npk', K.phos, () => `M${318 + 262} ${240 + H / 2 + 14} H598 V${340 + H / 2 + 8} H${318 + 262}`],
    ['npk', 'export', K.npk], ['import', 'dist', K.pot, () => `M${672 + 109} ${40 + H} V190`],
    ['dist', 'farm', K.out], ['policy', 'farm', K.pol, () => `M${935 + 111} ${40 + H} V190`, true],
  ];
  const pct = id => ({urea_gas: share.urea_gas, urea_coal: share.urea_coal, phosphate: share.phosphate, npk: share.npk})[id] ?? null;
  const fig = ValueChain.draw({N, E: E2, H, height: 440, pct, width: (a, b) => b === 'dist' && fin(pct(a)) ? (3 + pct(a) * .3).toFixed(1) : null, table: 'pb-04',
    lanes: [['NGUYÊN LIỆU', 0, 270, '#eef3fb', '#1D2678'], ['SẢN XUẤT PHÂN BÓN', 285, 320, '#eefaf9', '#2a9fa3'], ['PHÂN PHỐI · TIÊU THỤ', 620, 550, '#fbf6ea', '#b8801f']],
    labels: [[781, 176, 'bán buôn'], [1046, 166, 'chi phí đầu vào, giá bán']],
    legend: [[K.gas, 'Khí → urê'], [K.coal, 'Than → urê'], [K.phos, 'Apatit → lân, DAP'], [K.pot, 'Kali, hàng nhập'], [K.npk, 'NPK'], [K.out, 'Phân phối'], [K.pol, 'Chính sách', true]],
    title: 'Chuỗi giá trị ngành phân bón', desc: 'Khí và than đi vào nhà máy đạm urê; quặng apatit và lưu huỳnh đi vào nhà máy DAP và lân; urê, lân và kali nhập khẩu được phối trộn thành NPK; phân bón qua hệ thống phân phối, đại lý tới nông dân, một phần xuất khẩu.',
    foot: E ? `<div class="vc-day">Độ dày luồng và chip % = tỷ trọng doanh thu 4 quý gần nhất (đến ${qL(F.periods.at(-1))}) của 9 doanh nghiệp niêm yết, theo nhóm sản phẩm chính</div>` : ''});
  host.replaceChildren(fig);
}
function overview() {
  const pane = $('#fb-ov-map'); if (!pane) return;
  const s1 = el('section', 'ov-sec', `<header class="ov-sh"><span class="ov-num">0.1</span><div><h3>Phân bón đi từ nguyên liệu nào, qua nhà máy nào, tới ai?</h3><p>Rê chuột vào một khâu để xem luồng; bấm khâu để xem các mã niêm yết.</p></div></header>`);
  const c1 = el('div', 'card value-chain-card'); c1.dataset.blockId = 'pb-01'; c1.dataset.updateKind = 'static'; c1.dataset.cadence = 'rare';
  c1.innerHTML = '<h3 class="chart-title" style="margin-top:0;font-size:13.5px">Chuỗi giá trị và vị trí doanh nghiệp niêm yết</h3><div class="fb-chain"></div><div class="pw-src">Nguồn: ' + SRC.ar + '; ' + SRC.vnd + '</div>';
  s1.append(c1); pane.append(s1); chain(c1.querySelector('.fb-chain'));
  // 0.2 Doanh thu/LNST theo nhóm và 0.3 Sản lượng theo năm bỏ 25/11/2026 (theo yêu cầu người dùng).
  // 0.2 Bản đồ nhà máy (app/fertilizer-map.js); cơ cấu công suất và ma trận cấu trúc sản xuất dời sang sub-tab 01 Năng lực sản xuất (26/11/2026).
  if (window.FertMap) { try { FertMap.build(pane, $('#fb-ov-cap')); } catch (e) { console.error(e); } }
}
// Doanh nghiệp niêm yết: thẻ từng mã (như bảng doanh nghiệp của Điện, rút gọn), bấm một khâu trên sơ đồ để lọc.
// 28/11/2026: dời từ Tổng quan (sub-tab 02 cũ) sang Tài chính ngành › 02, câu 2.1 (§42: Doanh nghiệp niêm yết thuộc Tài chính ngành).
function listed() {
  const pane = $('#fb-fin-listed'); if (!pane || !E) return;
  const i = F.periods.length - 1, T = m => E.total(m, E.tickers, 'ttm').per;
  const rev = T('revenue'), np = T('npat_parent'), gr = T('gross'), nd = E.total('net_debt', E.tickers, 'q').per;
  const box = el('div', 'card fb-co-wrap'); box.dataset.blockId = 'pb-04'; box.dataset.updateKind = 'public'; box.dataset.cadence = 'quarterly';
  box.innerHTML = `<div class="chart-title">Doanh nghiệp niêm yết</div><div class="chart-sub">4 quý gần nhất đến ${qL(F.periods[i])} · tỷ đồng · đường nhỏ: doanh thu 12 quý</div><div class="fb-co-filter" hidden></div><div class="fb-co-grid"></div><div class="pw-src">Nguồn: ${SRC.vnd}; tự tính</div>`;
  const grid = box.querySelector('.fb-co-grid'), gl = Object.fromEntries(F.groups.map(g => [g.id, g]));
  const rows = F.companies.map(c => ({...c, r: rev[c.ticker][i], p: np[c.ticker][i], m: fin(gr[c.ticker][i]) && rev[c.ticker][i] ? gr[c.ticker][i] / rev[c.ticker][i] * 100 : null, d: nd[c.ticker][i]})).sort((a, b) => (b.r ?? 0) - (a.r ?? 0));
  rows.forEach(c => {
    const g = gl[c.group], t = el('div', 'fb-co', `<div class="fb-co-h"><b>${c.ticker}</b><span class="fb-co-g" style="--c:${g.color}">${esc(g.label)}</span></div><p>${esc(c.note || '')}</p>
      <dl><div><dt>Doanh thu</dt><dd>${nf(c.r)}</dd></div><div><dt>LNST cổ đông mẹ</dt><dd>${nf(c.p)}</dd></div><div><dt>Biên gộp</dt><dd>${nf(c.m, 1)}%</dd></div><div><dt>Nợ vay ròng</dt><dd>${nf(c.d)}</dd></div></dl><div class="fb-spark"></div>`);
    t.dataset.code = c.ticker; grid.append(t);
    if (window.ChartTypes) requestAnimationFrame(() => ChartTypes.spark(t.querySelector('.fb-spark'), F.data[c.ticker].revenue.slice(-12), g.color));
  });
  const q = panel('·', 'Doanh nghiệp nào đóng góp nhiều doanh thu, lợi nhuận nhất?'); q.append(box); pane.append(q);
  // Bấm một khâu trên sơ đồ chuỗi giá trị → chỉ hiện các mã của khâu đó.
  document.addEventListener('vc:select', e => {
    const codes = e.detail?.codes, f = box.querySelector('.fb-co-filter');
    grid.querySelectorAll('.fb-co').forEach(t => { t.hidden = !!codes && !codes.includes(t.dataset.code); });
    f.hidden = !codes; f.innerHTML = codes ? `Đang lọc theo <b>${esc(e.detail.label)}</b> · <button type="button">Bỏ lọc</button>` : '';
    f.querySelector('button')?.addEventListener('click', () => document.dispatchEvent(new CustomEvent('vc:select', {detail: {}})));
  });
}

/* =========================== BỨC TRANH NGÀNH =========================== */
const BUILT = new Set();
const PIC = {
  // 01 Toàn ngành (28/11/2026, khung chuẩn Điện): giá phân bón, nguyên liệu so với 2024 và ma trận tác động lên doanh nghiệp (sub-tab Ma trận tác động cũ).
  all() {
    const p = $('#fb-pp-all'), u = last('urea'), d = last('dap'), k = last('potash'), g = last('gas_eu');
    p.append(kpiRow([
      kpi('Urê thế giới · ' + mL(u.date), nf(u.value), 'USD/tấn', `${sg(yoy('urea', u.date))}% so cùng kỳ`, 'FOB Trung Đông · World Bank', tail('urea', 24), C.blue),
      kpi('DAP · ' + mL(d.date), nf(d.value), 'USD/tấn', `${sg(yoy('dap', d.date))}% so cùng kỳ`, 'FOB Mỹ vùng Vịnh · World Bank', tail('dap', 24), C.gold),
      kpi('Kali clorua · ' + mL(k.date), nf(k.value), 'USD/tấn', `${sg(yoy('potash', k.date))}% so cùng kỳ`, 'MOP · World Bank', tail('potash', 24), C.plum),
      kpi('Khí châu Âu (TTF) · ' + mL(g.date), nf(g.value, 1), 'USD/MMBtu', `${sg(yoy('gas_eu', g.date))}% so cùng kỳ`, 'World Bank', tail('gas_eu', 24), C.grey)]));
    p.append(el('div', 'pp-grp', 'Giá phân bón và nguyên liệu'));
    if (window.FertCost) FertCost.render('npkIn', p);
    p.append(el('div', 'pp-grp', 'Tác động lên doanh nghiệp niêm yết'));
    if (window.FertCost) FertCost.render('matrix', p);
    finish(p, 1);
  },
  // 02–04 từng loại phân theo luồng Đầu vào → Sản xuất → Đầu ra (như Điện, 26/11/2026). Khâu không có chart thì không hiện.
  urea() {
    const p = $('#fb-pp-urea'), u = last('urea'), z = last('urea_zce_daily'), o = last('urea_output'), M = +o.date.slice(5), y = +o.date.slice(0, 4), b = last('brent');
    if (window.FertChains) FertChains.build('urea', p);  // 02/12/2026: sơ đồ chuỗi giá trị sản xuất đầu tab
    const zy = (() => { const t = ymAdd(z.date.slice(0, 7), -12); const r = val('urea_zce', t); return fin(r) ? (z.value / r - 1) * 100 : null; })();
    const uy = ytd('urea_output', y, M), uy0 = ytd('urea_output', y - 1, M);
    p.append(kpiRow([
      kpi('Dầu Brent · ' + mL(b.date), nf(b.value, 1), 'USD/thùng', `${sg(yoy('brent', b.date))}% so cùng kỳ`, 'đầu vào · công thức giá khí gắn giá dầu', tail('brent', 24), C.grey),
      kpi(`Sản lượng urê ${M} tháng`, nf(uy), 'nghìn tấn', `${sg((uy / uy0 - 1) * 100)}% so cùng kỳ`, 'sản xuất · lũy kế từ đầu năm', tail('urea_output', 24), C.sky),
      kpi('Urê thế giới · ' + mL(u.date), nf(u.value), 'USD/tấn', `${sg(yoy('urea', u.date))}% so cùng kỳ`, 'đầu ra · FOB Trung Đông', tail('urea', 24), C.blue),
      kpi('Urê Trịnh Châu · ' + dL(z.date), nf(z.value), 'CNY/tấn', `${sg(zy)}% so cuối tháng cùng kỳ`, 'đầu ra · hợp đồng UR0', tail('urea_zce_daily', 120), C.navy)]));
    flow(p, 'urea', [['in', 'Đầu vào', 'Khí & than'], ['make', 'Sản xuất', 'Sản lượng và công suất urê'], ['out', 'Đầu ra', 'Giá bán & biên gộp']]);
    // Đầu vào: giá khí và giá dầu ở 05 Nguồn khí (thẻ dẫn, không nhân bản); giá than ở đây.
    stage(p, 'urea', 'in', 'Đầu vào', 'Khí & than');
    // 02/12/2026 (người dùng: "show chart giá khí ra luôn"): thay thẻ dẫn sang 05 Nguồn khí bằng chart vẽ lại tại chỗ (bản twin, không mang data-block-id).
    {
      const q = panel('·', 'Giá khí và giá dầu, nguyên liệu của urê, đang ở đâu?');
      const L = months('2019-01', last('gas_eu').date), LB = months('2021-01', last('brent').date);
      const g = twinCard(card('pb-u-gas-t', 'Giá khí tự nhiên theo khu vực', {sub: 'USD/MMBtu · bình quân tháng', source: SRC.wb}));
      const b = twinCard(card('pb-u-brent-t', 'Dầu Brent, bình quân tháng', {sub: 'USD/thùng · đại diện nhóm giá dầu trong công thức giá khí', source: SRC.wb, info: 'Brent không phải giá FO Singapore; chỉ thể hiện xu hướng nhóm giá dầu.'}));
      q.append(g.el, b.el); p.append(q);
      chart(g.host, 'pb-u-gas-t', L.map(mL), [['gas_eu', 'Châu Âu (TTF)', C.blue], ['lng_jp', 'LNG Nhật Bản', C.gold], ['gas_us', 'Mỹ (Henry Hub)', C.teal]].map(([key, n, col]) => ({name: n, color: col, values: L.map(m => val(key, m))})), {unit: 'USD/MMBtu', digits: 2, zeroBase: false});
      chart(b.host, 'pb-u-brent-t', LB.map(mL), [{name: 'Brent', color: C.grey, values: LB.map(m => val('brent', m))}], {unit: 'USD/thùng', digits: 1, zeroBase: false});
    }
    if (window.FertCost) FertCost.render('coalIn', p);
    // Sản xuất
    stage(p, 'urea', 'make', 'Sản xuất', 'Sản lượng và công suất urê');
    output(p, 'urea_output', 'Phân urê', 'pb-30', 'pb-32', 'pb-31', C.blue);
    capacity(p, 'pb-u-cap', 'Urê', ['Urê']);
    // Đầu ra
    stage(p, 'urea', 'out', 'Đầu ra', 'Giá bán & biên gộp');
    const q1 = panel('·', 'Giá urê thế giới năm nay cao hay thấp hơn các năm trước?');
    const a = card('pb-10', 'Giá urê thế giới — so cùng tháng', {sub: 'USD/tấn · bình quân tháng · FOB Trung Đông', source: SRC.wb, info: 'Số bình quân tháng World Bank công bố đầu tháng sau. Mỗi cột một năm để so cùng tháng.'});
    const ys = lastYears('urea', 4);
    q1.append(a.el, heat('pb-13', 'Giá urê tăng giảm bao nhiêu so cùng kỳ, từng tháng', '% · so cùng tháng năm trước', 'urea', ys.slice(-3), SRC.wb)); p.append(q1); seasonal(a.host, 'pb-10', 'urea', ys, {unit: 'USD/tấn'});
    const q2 = panel('·', 'Giá urê tương lai ở Trung Quốc đang tăng hay giảm?');
    const c = card('pb-11', 'Urê tương lai Trịnh Châu — 1 năm', {sub: 'CNY/tấn · giá đóng cửa ngày', cadence: 'daily', source: SRC.zce, info: 'Hợp đồng urê liên tục UR0 trên Sở Giao dịch hàng hóa Trịnh Châu. Hợp đồng liên tục chuyển kỳ hạn nên chênh lệch qua ngày chuyển có thể gồm khoảng chênh giữa hai kỳ hạn.'});
    q2.append(c.el); p.append(q2);
    const R = recs('urea_zce_daily'); chart(c.host, 'pb-11', R.map(r => dL(r.date)), [{name: 'Urê ZCE', color: C.navy, values: R.map(r => r.value)}], {unit: 'CNY/tấn', zeroBase: false});
    if (window.FertCost) { FertCost.render('ureaMargin', p); FertCost.render('coalMargin', p); }
    finish(p, 2);
  },
  phos() {
    const p = $('#fb-pp-phos'), d = last('dap'), t = last('tsp'), r = last('phosrock');
    if (window.FertChains) FertChains.build('dap', p);  // 02/12/2026: sơ đồ chuỗi giá trị sản xuất đầu tab
    const gmT = tk => E ? E.ratio({m: 'gross'}, {m: 'revenue'}, [tk], 'q', 100).values : [];
    p.append(kpiRow([
      kpi('Quặng phosphate · ' + mL(r.date), nf(r.value), 'USD/tấn', `${sg(yoy('phosrock', r.date))}% so cùng kỳ`, 'đầu vào · Morocco · World Bank', tail('phosrock', 24), C.grey),
      kpi('DAP · ' + mL(d.date), nf(d.value), 'USD/tấn', `${sg(yoy('dap', d.date))}% so cùng kỳ`, 'đầu ra · FOB Mỹ vùng Vịnh', tail('dap', 24), C.gold),
      kpi('TSP · ' + mL(t.date), nf(t.value), 'USD/tấn', `${sg(yoy('tsp', t.date))}% so cùng kỳ`, 'đầu ra · supe lân kép', tail('tsp', 24), C.plum),
      E ? kpi('Biên gộp DDV · ' + qL(F.periods.at(-1)), nf(gmT('DDV').at(-1), 1), '%', '', 'đầu ra · BCTC hợp nhất', gmT('DDV').slice(-12), C.gold) : null].filter(Boolean)));
    flow(p, 'phos', [['in', 'Đầu vào', 'Quặng phosphate'], ['make', 'Sản xuất', 'Công suất DAP & lân'], ['out', 'Đầu ra', 'Giá DAP & biên gộp']]);
    stage(p, 'phos', 'in', 'Đầu vào', 'Quặng phosphate');
    if (window.FertCost) FertCost.render('phosIn', p);
    stage(p, 'phos', 'make', 'Sản xuất', 'Công suất DAP & lân');
    // 02/12/2026: thay chart cột nhóm bằng thanh ngang theo dây chuyền + bộ lọc sản phẩm + KPI (app/fertilizer-phoscap.js, data/fertilizer/phosphate-capacity.json).
    if (window.FertPhosCap) { const q = panel('·', 'Năng lực sản xuất DAP, MAP và phân lân tại Việt Nam'); p.append(q); FertPhosCap.build(q); }
    else capacity(p, 'pb-p-cap', 'DAP & phân lân', ['DAP', 'Supe lân', 'Lân nung chảy']);
    stage(p, 'phos', 'out', 'Đầu ra', 'Giá DAP & biên gộp');
    const q1 = panel('·', 'Giá DAP thế giới năm nay cao hay thấp hơn các năm trước?');
    const a = card('pb-15', 'Giá DAP thế giới — so cùng tháng', {sub: 'USD/tấn · bình quân tháng · FOB Mỹ vùng Vịnh', source: SRC.wb});
    const ys = lastYears('dap', 4);
    q1.append(a.el, heat('pb-16', 'Giá DAP tăng giảm bao nhiêu so cùng kỳ, từng tháng', '% · so cùng tháng năm trước', 'dap', ys.slice(-3), SRC.wb)); p.append(q1); seasonal(a.host, 'pb-15', 'dap', ys, {unit: 'USD/tấn'});
    if (window.FertCost) FertCost.render('phosMargin', p);
    finish(p, 4);
  },
  npk() {
    const p = $('#fb-pp-npk'), k = last('potash'), n = last('npk_output'), M = +n.date.slice(5), y = +n.date.slice(0, 4);
    if (window.FertChains) FertChains.build('npk', p);  // 02/12/2026: sơ đồ chuỗi giá trị sản xuất đầu tab
    const ny = ytd('npk_output', y, M), ny0 = ytd('npk_output', y - 1, M);
    const gmT = tk => E ? E.ratio({m: 'gross'}, {m: 'revenue'}, [tk], 'q', 100).values : [];
    p.append(kpiRow([
      kpi('Kali clorua · ' + mL(k.date), nf(k.value), 'USD/tấn', `${sg(yoy('potash', k.date))}% so cùng kỳ`, 'đầu vào · MOP · World Bank', tail('potash', 24), C.plum),
      kpi('Sản lượng NPK · ' + mL(n.date), nf(n.value, 1), 'nghìn tấn', `${sg(yoy('npk_output', n.date))}% so cùng kỳ`, 'sản xuất · tháng gần nhất là ước tính', tail('npk_output', 24), C.teal),
      kpi(`Sản lượng NPK ${M} tháng`, nf(ny), 'nghìn tấn', `${sg((ny / ny0 - 1) * 100)}% so cùng kỳ`, 'sản xuất · lũy kế từ đầu năm', null),
      E ? kpi('Biên gộp BFC · ' + qL(F.periods.at(-1)), nf(gmT('BFC').at(-1), 1), '%', '', 'đầu ra · BCTC hợp nhất', gmT('BFC').slice(-12), C.teal) : null].filter(Boolean)));
    flow(p, 'npk', [['in', 'Đầu vào', 'Kali, urê, DAP'], ['make', 'Sản xuất', 'Sản lượng và công suất NPK'], ['out', 'Đầu ra', 'Biên gộp & tồn kho']]);
    stage(p, 'npk', 'in', 'Đầu vào', 'Kali, urê, DAP');
    const q3 = panel('·', 'Giá kali thế giới năm nay cao hay thấp hơn các năm trước?');
    const a = card('pb-17', 'Giá kali clorua thế giới — so cùng tháng', {sub: 'USD/tấn · bình quân tháng · MOP', source: SRC.wb});
    const ys = lastYears('potash', 4);
    q3.append(a.el, heat('pb-18', 'Giá kali tăng giảm bao nhiêu so cùng kỳ, từng tháng', '% · so cùng tháng năm trước', 'potash', ys.slice(-3), SRC.wb)); p.append(q3); seasonal(a.host, 'pb-17', 'potash', ys, {unit: 'USD/tấn'});
    // Chỉ số giá urê, DAP, kali (pb-c-npk-idx) dời lên 01 Toàn ngành (28/11/2026): ở đây là thẻ dẫn.
    // 02/12/2026: chỉ số giá urê, DAP, kali vẽ lại tại chỗ thay thẻ dẫn sang 01 Toàn ngành (bản twin, không mang data-block-id).
    {
      const q = panel('·', 'Giá urê, DAP, kali đang cao hay thấp so với năm 2024?');
      const L = months('2021-01', last('urea').date);
      const base = key => { const v = months('2024-01', '2024-12').map(m => val(key, m)).filter(fin); return v.length === 12 ? v.reduce((a, b) => a + b, 0) / 12 : null; };
      const c = twinCard(card('pb-n-idx-t', 'Chỉ số giá nguyên liệu NPK (bình quân 2024 = 100)', {sub: 'từng chuỗi riêng, không phải chi phí rổ', source: SRC.wb + '; tự tính', info: 'Chỉ số = giá tháng ÷ giá bình quân năm 2024 × 100, tính riêng từng nguyên liệu.'}));
      q.append(c.el); p.append(q);
      chart(c.host, 'pb-n-idx-t', L.map(mL), [['urea', 'Urê', C.blue], ['dap', 'DAP', C.gold], ['potash', 'Kali', C.plum]].map(([key, n, col]) => { const b0 = base(key); return {name: n, color: col, values: L.map(m => { const v = val(key, m); return fin(v) && b0 ? v / b0 * 100 : null; })}; }), {unit: 'điểm', digits: 1, zeroBase: false});
    }
    stage(p, 'npk', 'make', 'Sản xuất', 'Sản lượng và công suất NPK');
    output(p, 'npk_output', 'Phân NPK', 'pb-33', 'pb-34', 'pb-35', C.teal);
    capacity(p, 'pb-n-cap', 'NPK', ['NPK']);
    stage(p, 'npk', 'out', 'Đầu ra', 'Biên gộp & tồn kho');
    if (window.FertCost) FertCost.render('npkMargin', p);
    finish(p, 5);
  },
  gas() {
    const p = $('#fb-pp-gas'), e = last('gas_eu'), us = last('gas_us'), j = last('lng_jp'), b = last('brent');
    p.append(kpiRow([
      kpi('Khí châu Âu (TTF) · ' + mL(e.date), nf(e.value, 2), 'USD/MMBtu', `${sg(yoy('gas_eu', e.date))}% so cùng kỳ`, 'World Bank', tail('gas_eu', 24), C.blue),
      kpi('LNG Nhật Bản · ' + mL(j.date), nf(j.value, 2), 'USD/MMBtu', `${sg(yoy('lng_jp', j.date))}% so cùng kỳ`, 'World Bank', tail('lng_jp', 24), C.gold),
      kpi('Khí Mỹ (Henry Hub) · ' + mL(us.date), nf(us.value, 2), 'USD/MMBtu', `${sg(yoy('gas_us', us.date))}% so cùng kỳ`, 'World Bank', tail('gas_us', 24), C.teal),
      kpi('Dầu Brent · ' + mL(b.date), nf(b.value, 1), 'USD/thùng', `${sg(yoy('brent', b.date))}% so cùng kỳ`, 'World Bank', tail('brent', 24), C.grey)]));
    flow(p, 'gas', [['world', 'Thị trường', 'Giá khí theo khu vực'], ['oil', 'Công thức giá', 'Giá dầu trong giá khí'], ['grid', 'Cung cấp', 'Hệ thống khí tới nhà máy đạm']]);
    const tmp = el('div'); if (window.FertCost) FertCost.render('gas', tmp);
    const [qw, qo] = tmp.querySelectorAll(':scope > .pp-panel');
    stage(p, 'gas', 'world', 'Thị trường', 'Giá khí theo khu vực');
    if (qw) p.append(qw);
    // Giá dầu: Brent tháng (pb-u-brent, dời từ Phân đạm 28/11/2026) là chart chính, Brent quý là chart phụ.
    stage(p, 'gas', 'oil', 'Công thức giá', 'Giá dầu trong giá khí');
    const cb = card('pb-u-brent', 'Dầu Brent, bình quân tháng', {sub: 'USD/thùng · Proxy cho nhóm giá dầu trong công thức giá khí', source: SRC.wb, info: 'Brent không phải giá FO Singapore; chỉ thể hiện xu hướng nhóm giá dầu.'});
    const qb = qo || panel('·', 'Giá dầu trong công thức giá khí đang tăng hay giảm?');
    qb.querySelector('.pp-ph').after(cb.el); p.append(qb);
    const LB = months('2021-01', b.date);
    chart(cb.host, 'pb-u-brent', LB.map(mL), [{name: 'Brent', color: C.grey, values: LB.map(m => val('brent', m))}], {unit: 'USD/thùng', digits: 1, zeroBase: false});
    // Bản đồ hệ thống cung cấp khí (app/fertilizer-gasmap.js): nạp Leaflet khi mở sub-tab.
    stage(p, 'gas', 'grid', 'Cung cấp', 'Hệ thống khí tới nhà máy đạm');
    const q = panel('·', 'Khí đi từ mỏ nào, qua đường ống nào, tới nhà máy đạm nào?');
    p.append(q); if (window.FertGasMap) FertGasMap.build(q);
    finish(p, 3);
  }
};
// Chuẩn §42 (28/11/2026): mỗi câu hỏi có chart chính .pp-main (thẻ đầu), chart phụ .pp-sup1, phần còn lại .pp-more; điều khiển đặt trước thẻ đầu giữ nguyên chỗ.
function mainify(root) {
  root.querySelectorAll('.pp-panel').forEach(q => {
    const hasMain = !!q.querySelector(':scope > .pp-main'), cards = [], after = []; let seen = hasMain;
    [...q.children].filter(n => !n.matches('header.pp-ph, .pp-main, .pp-sup1, .pp-more')).forEach(n => {
      if (n.matches('.card')) { cards.push(n); seen = true; }
      else if (n.matches('.grid') && n.querySelector(':scope > .card')) { cards.push(...n.children); n.remove(); seen = true; }
      else if (seen) after.push(n);
    });
    if (!cards.length) return;
    const out = [], rest = hasMain ? cards : cards.slice(1);
    if (!hasMain) { const m = el('div', 'pp-main'); m.append(cards[0]); out.push(m); }
    if (rest.length === 1) { const w = el('div', 'pp-sup1'); w.append(rest[0]); out.push(w); }
    else if (rest.length === 2) { const w = el('div', 'grid two g2 pp-sup pp-more'); w.append(...rest); out.push(w); }
    else if (rest.length > 2) { const w = el('div', 'pp-sup1'); w.append(rest[0]); const g = el('div', 'grid two g2 pp-sup pp-more'); g.append(...rest.slice(1)); out.push(w, g); }
    q.append(...out, ...after);
  });
}
// Thẻ dẫn sang chart ở sub-tab khác (dời, không nhân bản): bấm thì mở sub-tab và cuộn tới thẻ.
// Bản vẽ lại tại chỗ của chart ở sub-tab khác: không mang data-block-id (registry chỉ đếm bản gốc).
const twinCard = c => { c.el.removeAttribute('data-block-id'); return c; };
function xlink(p, sub, where, title, desc, block) {
  const a = el('a', 'th-link', `<small>Xem chart ở ${esc(where)}</small><b>${esc(title)} →</b><span>${esc(desc)}</span>`);
  a.href = `?sub=${sub}#mt2`; a.dataset.goSub = sub; if (block) a.dataset.goBlock = block; p.append(a);
}
function finish(p, n) { mainify(p); renum(p, n); }
// Thanh luồng Đầu vào → Sản xuất → Đầu ra và tiêu đề khâu (cùng .pp-flow/.pp-stage của Điện).
function flow(p, key, steps) {
  const bar = el('nav', 'pp-flow'); bar.setAttribute('aria-label', 'Luồng đầu vào, sản xuất, đầu ra');
  bar.innerHTML = steps.map(([id, k, t], i) => `${i ? '<span class="pp-flow-ar" aria-hidden="true">→</span>' : ''}<a href="#mt2-pp-${key}-${id}" class="pp-flow-s" data-pp-stage="mt2-pp-${key}-${id}"><small>${k}</small><b>${esc(t)}</b></a>`).join('');
  bar.addEventListener('click', e => { const a = e.target.closest('[data-pp-stage]'); if (a) { e.preventDefault(); document.getElementById(a.dataset.ppStage)?.scrollIntoView({behavior: 'smooth', block: 'start'}); } });
  p.append(bar);
}
function stage(p, key, id, k, t) { const h = el('div', 'pp-stage', `<span>${k}</span><h3>${esc(t)}</h3>`); h.id = `mt2-pp-${key}-${id}`; p.append(h); }
// Đánh lại số câu hỏi theo sub-tab (1.1, 1.2…).
function renum(p, n) { p.querySelectorAll(':scope>.pp-panel .pp-num').forEach((x, i) => { x.textContent = `${n}.${i + 1}`; }); }
// Công suất thiết kế theo nhà máy (data/fertilizer/plants.json), cột chồng theo sản phẩm. Không phải sản lượng thực tế.
function capacity(p, id, name, prods) {
  const P = (D.plants && D.plants.plants) || [];
  const capOf = (pl, pr) => (pl.products || []).filter(x => x.product === pr && fin(x.capacity_kt)).reduce((s, x) => s + x.capacity_kt, 0);
  const rows = P.map(pl => ({pl, v: prods.map(pr => capOf(pl, pr)), t: prods.reduce((s, pr) => s + capOf(pl, pr), 0)})).filter(r => r.t > 0).sort((a, b) => b.t - a.t);
  if (!rows.length) return;
  const q = panel('·', `Công suất ${name} tập trung ở nhà máy nào?`);
  const c = card(id, `Công suất thiết kế ${name} theo nhà máy`, {sub: 'nghìn tấn/năm', cadence: 'event', kind: 'static', source: 'BCTN, website doanh nghiệp, Petrovietnam, Vinachem (nguồn từng nhà máy ở bản đồ Tổng quan 0.2)', info: 'Nhà máy chưa có số công suất có nguồn thì không vẽ. Xem nguồn và kỳ số liệu từng nhà máy ở Tổng quan › Bản đồ ngành.'});
  q.append(c.el); p.append(q);
  const PC = {'Urê': C.blue, 'DAP': C.gold, 'Supe lân': C.teal, 'Lân nung chảy': C.plum, 'NPK': C.teal};
  chart(c.host, id, rows.map(r => (r.pl.ticker ? r.pl.ticker + ' · ' : '') + (r.pl.short || r.pl.plant).replace(/^Nhà máy /, '')), prods.map((pr, j) => ({name: pr, color: PC[pr] || C.grey, kind: 'bar', values: rows.map(r => r.v[j] || null)})), {unit: 'nghìn tấn/năm', native: 'bar', stackable: prods.length > 1});
}
// Sản lượng một loại phân (28/11/2026 gộp một câu hỏi): so cùng tháng (chính) → lũy kế từ đầu năm qua các năm (phụ) → bảng nhiệt so cùng kỳ (Cục Thống kê).
function output(p, k, name, id, hid, yid, color) {
  const info = 'Sản lượng sản phẩm công nghiệp chủ yếu do Cục Thống kê công bố hằng tháng. Tháng gần nhất là số ước tính; số sơ bộ của tháng trước thay số ước tính khi có biểu tháng sau. Tháng không có số để trống.';
  const lc = name.replace(/^Phân/, 'phân'), o = last(k), M = +o.date.slice(5), y = +o.date.slice(0, 4);
  const pn = panel('·', `Sản lượng ${lc} năm nay cao hay thấp hơn các năm trước?`), a = card(id, `Sản lượng ${lc} — so cùng tháng`, {sub: 'nghìn tấn', source: SRC.nso, info});
  // Lũy kế: năm thiếu một tháng thì để trống.
  const c = card(yid, `Sản lượng ${lc} lũy kế ${M} tháng đầu năm`, {sub: 'nghìn tấn', source: SRC.nso, info: `Cộng tháng 1 đến tháng ${M} của từng năm. Năm thiếu số một tháng thì để trống, không ước lượng.`});
  pn.append(a.el, c.el, heat(hid, `Sản lượng ${lc} tăng giảm bao nhiêu so cùng kỳ, từng tháng`, '% · sản lượng so cùng tháng năm trước', k, lastYears(k, 3), SRC.nso)); p.append(pn);
  seasonal(a.host, id, k, lastYears(k, 4), {unit: 'nghìn tấn', digits: 1});
  const ys = []; for (let yy = 2019; yy <= y; yy++) ys.push(yy);
  chart(c.host, yid, ys.map(yy => `${M}T/${yy}`), [{name, color, kind: 'bar', values: ys.map(yy => ytd(k, yy, M))}], {unit: 'nghìn tấn', native: 'bar'});
}
function showPic(key, write = true) {
  if (key === 'matrix') key = 'all';  // khóa cũ: sub-tab Ma trận tác động nay ở 01 Toàn ngành
  if (!PIC[key]) key = 'all';
  $$('#pane-mt2 .pp-pane').forEach(p => { p.hidden = p.dataset.sub !== key; });
  $$('#pane-mt2 .pp-tab').forEach(b => { const on = b.dataset.sub === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  if (!BUILT.has(key)) { BUILT.add(key); try { PIC[key](); } catch (e) { console.error(e); } }
  if (write) { const u = new URL(location.href); u.searchParams.set('sub', key); history.replaceState(null, '', u.pathname + u.search + u.hash); }
}
// Tài chính ngành › 01 Tài chính ngành · 02 Doanh nghiệp niêm yết (03 Định giá do app/peer-valuation.js tự thêm, khóa valuation).
const FIN_SUBS = ['sector', 'listed'];
function showFin(key, write = true) {
  if (!FIN_SUBS.includes(key)) key = 'sector';
  const sec = $('#pane-mt14 .pp-nav')?.parentElement; if (!sec) return;
  sec.querySelectorAll(':scope > .pp-pane').forEach(p => { const on = p.dataset.fin === key; p.hidden = !on; if (!p.dataset.fin) p.style.display = 'none'; });
  sec.querySelectorAll('.pp-nav .pp-tab').forEach(b => { const on = b.dataset.fin === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); });
  if (key === 'sector' && window.FertFinance && !$('#fb-fin-root').childElementCount) { FertFinance.build($('#fb-fin-root')); mainify($('#fb-fin-root')); }
  if (key === 'listed' && !LISTED_DONE) { LISTED_DONE = true; buildListed(); }
  if (write) { const u = new URL(location.href); u.searchParams.set('sub', key); history.replaceState(null, '', u.pathname + u.search + u.hash); }
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
}
let LISTED_DONE = false;
function buildListed() {
  const pane = $('#fb-fin-listed'); if (!pane || !window.ListedCompare || !F) return;
  ListedCompare.mount(F, {prefix: 'pb-fin-dn', src: SRC.vnd}).forEach(q => pane.append(q));
  mainify(pane); renum(pane, 2);
}
function showOv(key) {
  $$('#pane-mt1 .ov-pane').forEach(p => { p.hidden = p.dataset.ov !== key; });
  $$('#pane-mt1 .ov-tab').forEach(b => { const on = b.dataset.ov === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
}

/* =========================== NGUỒN DỮ LIỆU =========================== */
function sources() {
  const host = $('#fb-sources'); if (!host) return;
  const rows = [
    ['Giá urê, DAP, TSP, quặng phosphate, kali; khí TTF, Henry Hub, LNG Nhật; Brent; than Úc', SRC.wb + ' (bình quân tháng)', 'đến ' + mL(last('urea').date), 'scripts/fetch_fertilizer_markets.py'],
    ['Urê tương lai Trịnh Châu (UR0)', SRC.zce, 'đến ' + dL(last('urea_zce_daily').date), 'scripts/fetch_fertilizer_markets.py'],
    ['Sản lượng phân urê, phân NPK', SRC.nso, 'đến ' + mL(last('urea_output').date), 'scripts/fetch_fertilizer_nso.py'],
    ['BCTC hợp nhất theo quý: DPM, DCM, DHB, DDV, LAS, VAF, NFC, BFC, SFG', SRC.vnd, F ? 'đến ' + qL(F.periods.at(-1)) : '', 'scripts/fetch_fertilizer_financials.py'],
    ['Nhà máy, công suất thiết kế, vùng nguyên liệu, quan hệ cung ứng, cơ chế giá khí', 'BCTN, website doanh nghiệp, Petrovietnam, Vinachem, báo chuyên ngành (nguồn từng dòng)', D.plants ? 'tài liệu 2012–2026, kỳ ghi từng nhà máy' : 'N/A', 'nhập tay · data/fertilizer/plants.json'],
    ['Hệ thống cung cấp khí: bể, mỏ, đường ống, kho LNG, hộ tiêu thụ; hợp đồng khí DPM, DCM', 'PV GAS, Petrovietnam, PVEP, Bộ Công Thương, Tạp chí Dầu khí, tài liệu ĐHĐCĐ DPM, DCM, báo cáo CTCK (nguồn từng đối tượng, bấm trên bản đồ 4.3); nền bản đồ Natural Earth 1:10m', D.gas ? 'tra cứu ' + dL(D.gas.meta.updated) : 'N/A', 'nhập tay · data/fertilizer/gas-system.json; nền: scripts/build_gas_basemap.py'],
    ['Tỷ giá trung tâm USD/VND', 'Ngân hàng Nhà nước', recs('usdvnd').length ? 'đến ' + mL(last('usdvnd').date) : 'N/A', 'scripts/fetch_sbv.py (bot)'],
  ];
  host.innerHTML = `<div class="chart-title">Nguồn dữ liệu</div><div class="chart-sub">Mỗi chart ghi nguồn ngay dưới chart; bảng dưới gom lại nguồn, kỳ số mới nhất và cách lấy.</div><div class="tbl-wrap"><table class="compare-table fb-src-table"><thead><tr><th>Dữ liệu</th><th>Nguồn</th><th>Kỳ</th><th>Cách lấy</th></tr></thead><tbody>`
    + rows.map(r => `<tr><td>${esc(r[0])}</td><td>${r[1]}</td><td>${esc(r[2])}</td><td><code>${esc(r[3])}</code></td></tr>`).join('') + `</tbody></table></div>`
    + (D.plants && D.plants.gaps && D.plants.gaps.length ? `<div class="chart-title" style="margin-top:16px">Dữ liệu chưa thu thập được</div><ul class="fb-gaps">${D.plants.gaps.map(g => `<li>${esc(g)}</li>`).join('')}<li>Giá urê, DAP nội địa (Phú Mỹ, Cà Mau, Đình Vũ): WiData hết hạn mức tuần này, làm mới 27/11/2026</li><li>Giá FO/MFO Singapore, lưu huỳnh, amoniac: chưa có nguồn công khai miễn phí</li><li>Xuất nhập khẩu phân bón (Hải quan): bản PDF đọc ra số không ổn định, chưa dùng</li></ul>` : '')
    + (D.gas && D.gas.gaps && D.gas.gaps.length ? `<div class="chart-title" style="margin-top:16px">Bản đồ hệ thống khí: dữ liệu chưa thu thập được</div><ul class="fb-gaps">${D.gas.gaps.map(g => `<li>${esc(g)}</li>`).join('')}</ul>` : '')
    + `<div class="pw-src">Dữ liệu dựng lại bằng scripts/build_fertilizer.py · ${esc(dL(D.built_at))}</div>`;
}

/* =========================== khung trang =========================== */
// Link cũ: #mt3 (Tài chính ngành trước 28/11/2026) → #mt14.
const TAB_ALIAS = {mt3: 'mt14'};
function showTab(key) {
  key = TAB_ALIAS[key] || key;
  if (!$(`.majorpane[data-tab="${key}"]`)) key = 'mt1';
  $$('.majorpane').forEach(p => p.classList.toggle('active', p.dataset.tab === key));
  $$('.majortabbtn').forEach(b => { const on = b.dataset.tab === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); });
  if (location.hash !== '#' + key) history.replaceState(null, '', location.pathname + location.search + '#' + key);
  if (key === 'mt14') { const cur = $('#pane-mt14 .pp-nav .pp-tab[aria-selected="true"]')?.dataset.fin; if (cur) showFin(cur, false); }
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
}
function asof() {
  const q = F ? qL(F.periods.at(-1)) : '';
  const t = {all: () => `${mL(last('urea').date)} (World Bank) · BCTC ${q}`, urea: () => mL(last('urea').date) + ' (World Bank) · ' + dL(last('urea_zce_daily').date) + ' (Trịnh Châu)',
    dap: () => `${mL(last('dap').date)} (World Bank) · BCTC ${q}`, npk: () => `${mL(last('npk_output').date)} (Cục Thống kê, World Bank)`, gas: () => mL(last('gas_eu').date) + ' (World Bank)',
    fin: () => F ? `BCTC đến ${q} · tải ${dL(F.captured)}` : '', listed: () => { const v = window.COMPANY_VALUATION?.companies?.DPM?.date; return `BCTC ${q}${v ? ' · P/E phiên ' + dL(v) : ''}`; }};
  $$('[data-asof]').forEach(n => { try { n.textContent = 'Dữ liệu mới nhất: ' + t[n.dataset.asof](); } catch (e) { n.textContent = ''; } });
}
function init() {
  brief(); overview(); listed(); asof();  // 26/11/2026: bỏ tab Nguồn dữ liệu (như Điện); nguồn ghi dưới từng chart
  $$('#pane-mt1 .ov-tab').forEach(b => b.addEventListener('click', () => showOv(b.dataset.ov)));
  $$('#pane-mt2 .pp-tab').forEach(b => b.addEventListener('click', () => { showPic(b.dataset.sub); setTimeout(() => window.dispatchEvent(new Event('resize')), 30); }));
  $$('#pane-mt14 .pp-tab[data-fin]').forEach(b => b.addEventListener('click', () => showFin(b.dataset.fin)));
  $$('.majortabbtn').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  addEventListener('hashchange', () => showTab(location.hash.slice(1)));
  document.addEventListener('click', e => {
    // Nút "Xem bảng →" của sơ đồ chuỗi giá trị: mở Tài chính ngành › 02 Doanh nghiệp niêm yết (28/11/2026, trước là Tổng quan › 02).
    if (e.target.closest('.vc-status button')) { showTab('mt14'); showFin('listed'); setTimeout(() => $('[data-block-id="pb-04"]')?.scrollIntoView({behavior: 'smooth', block: 'start'}), 60); return; }
    // Thẻ dẫn sang sub-tab khác của Bức tranh ngành.
    const a = e.target.closest('a.th-link[data-go-sub]'); if (!a) return;
    e.preventDefault(); showTab('mt2'); showPic(a.dataset.goSub); setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
    const t = a.dataset.goBlock && $(`#pane-mt2 [data-block-id="${a.dataset.goBlock}"]`);
    setTimeout(() => (t || $('#pane-mt2 .pp-nav'))?.scrollIntoView({behavior: 'smooth', block: 'start'}), 60);
  });
  showOv('map');
  const sub = new URLSearchParams(location.search).get('sub') || '', hash = TAB_ALIAS[location.hash.slice(1)] || location.hash.slice(1);
  const finSub = ['sector', 'listed', 'valuation'].includes(sub);
  showPic(finSub ? 'all' : sub || 'all', !finSub);
  if (finSub && sub !== 'valuation') showFin(sub);
  // 03 Định giá (app/peer-valuation.js): gắn ngay khi dựng trang thay vì chờ sự kiện load (trang nặng thì load đến muộn);
  // chart dựng lúc sub-tab ẩn nên vẽ lại kích thước khi mở sub-tab.
  try { window.PeerValuation?.auto?.(); } catch (e) { console.error(e); }
  $('#pane-mt14 .pp-nav')?.addEventListener('click', e => { if (e.target.closest('[data-sub="valuation"]')) setTimeout(() => $$('#of-mt14-valuation canvas').forEach(c => window.Chart?.getChart?.(c)?.resize()), 80); });
  showTab(finSub && !hash ? 'mt14' : hash || 'mt1');
}
window.FertKit = {card, chart, panel, kpi, kpiRow, el, esc, nf, sg, mL, qL, dL, last, recs, yoy, val, months, ymAdd, heat, two, lastYears, SRC, C, E, F, D};
if (window.SectorBoot) SectorBoot.add(10, init); else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
