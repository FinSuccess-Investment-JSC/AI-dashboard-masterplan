/* Sữa › Bức tranh ngành › 02 Nguồn sữa nguyên liệu (02/12/2026).
   Luồng: Đàn bò sữa → Sữa tươi nguyên liệu → Nhập khẩu sữa bù đắp → Mức tự chủ và trang trại doanh nghiệp.
   Dữ liệu: window.DAIRY_SUPPLY (data/dairy-supply.js, scripts/build_dairy_supply.py từ data/dairy/supply/*.json).
   Tổng năm, tỷ trọng thị trường, sữa/con tính tại đây từ số gốc; năm/tháng thiếu để trống, không nội suy, không điền 0.
   Không trùng: giá WMP/SMP/đường/ngô/khô đậu ở sub-tab "input" (sua-20…22); sản lượng sữa tươi/sữa bột CÔNG NGHIỆP theo tháng ở "all" (sua-10…12).
   Gán vào PKG.tree.mt2 sub k:'supply' lúc nạp (trước pkg-frame.js); thẻ dựng ẩn rồi pkg-frame dời vào câu hỏi; chart vẽ trong build(). */
(() => {
'use strict';
const D = window.DAIRY_SUPPLY, P = window.PKG;
if (!D || !P || document.body.dataset.pkg !== 'dairy') return;
const sub = P.tree?.mt2?.subs?.find(s => s.k === 'supply'); if (!sub) return;
const $ = id => document.getElementById(id);
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const chg = (a, b) => fin(a) && fin(b) && a ? (b / a - 1) * 100 : null;
const cagr = (a, b, n) => fin(a) && fin(b) && a > 0 && n > 0 ? (Math.pow(b / a, 1 / n) - 1) * 100 : null;
const C = {navy: '#2938A8', teal: '#59C5C8', plum: '#861C52', gold: '#c29100', grey: '#6b7686', grey2: '#9AA3B5', grey3: '#C9CDD6', sea: '#2a9fa3'};

/* ================= Dữ liệu dẫn xuất ================= */
const HM = Object.fromEntries(D.herd_milk.series.map(s => [s.key, s]));
const HERD = Object.fromEntries(HM.herd.observations.map(o => [o.period, o.value]));
const MILK = Object.fromEntries(HM.milk.observations.map(o => [o.period, o.value]));
const HY = Object.keys(HERD).filter(y => fin(MILK[y])).sort(), HY0 = HY[0], HY1 = HY.at(-1);
const YIELD = Object.fromEntries(HY.map(y => [y, MILK[y] / HERD[y]]));  // nghìn tấn ÷ nghìn con = tấn/con/năm

const IMP = D.imports.total, IT = Object.fromEntries(IMP.observations.map(o => [o.period, o.value]));
const LAST = IMP.observations.at(-1).period, LY = LAST.slice(0, 4), LM = LAST.slice(5, 7), LMn = Number(LM);
const yearSum = (m, y, upTo = '12') => { let s = 0, n = 0; for (let i = 1; i <= Number(upTo); i++) { const v = m[`${y}-${String(i).padStart(2, '0')}`]; if (fin(v)) { s += v; n++; } } return n === Number(upTo) ? s : null; };
const IYRS = [...new Set(IMP.observations.map(o => o.period.slice(0, 4)))].filter(y => fin(yearSum(IT, y))).sort();
const MK = D.imports.markets.map(s => ({key: s.key, name: s.name, m: Object.fromEntries(s.observations.map(o => [o.period, o.value]))}));
const MYRS = IYRS.filter(y => MK.every(k => fin(yearSum(k.m, y))));
const ytdLab = `${LMn}T/${LY}`, ytdPrev = `${LMn}T/${Number(LY) - 1}`;
// Mười nước có thể chậm hơn tổng một kỳ (18/12/2026: tổng T11 đọc thẳng biểu Hải quan, số theo nước còn đến T10): phần thị trường dùng kỳ chung mới nhất.
const MLAST = MK.map(k => Object.keys(k.m).sort().at(-1)).filter(Boolean).reduce((a, b) => b < a ? b : a, LAST), MLY = MLAST.slice(0, 4), MLM = MLAST.slice(5, 7), MLMn = Number(MLM);
const mYtdLab = `${MLMn}T/${MLY}`;
// Nhóm thị trường cho chart tỷ trọng: nước lớn giữ riêng, EU và ASEAN gộp, phần còn lại = tổng − các nước có số.
const GROUPS = [['New Zealand', ['nz'], C.navy], ['Hoa Kỳ', ['us'], C.plum], ['Úc', ['au'], C.gold], ['Đức, Ireland, Pháp, Hà Lan', ['de', 'ie', 'fr', 'nl'], C.teal],
  ['Thái Lan, Singapore, Malaysia', ['th', 'sg', 'my'], C.sea]];
const MKC = {nz: C.navy, us: C.plum, au: C.gold, de: C.teal, ie: C.teal, fr: C.teal, nl: C.teal, th: C.sea, sg: C.sea, my: C.sea};
const periodSum = (m, p) => p.includes('T/') ? yearSum(m, p.split('/')[1], MLM) : yearSum(m, p);
const MPER = [...MYRS, mYtdLab];

const SELF = D.self_sufficiency.observations;
const FARM = D.farms.observations;
const farmOf = (k, p) => FARM.find(o => o.key === k && (!p || o.period === p));

/* ================= Thẻ chart ================= */
const MONTHLY = ['sua-s04', 'sua-s05', 'sua-s06', 'sua-s07'];
const CARDS = [
  ['sua-s01', 'chDSHerd', 'Đàn bò sữa cả nước (nghìn con)', `theo năm · ${HY0}–${HY1} · cả nước`, 'tbl-ds-herd'],
  ['sua-s02', 'chDSMilk', 'Sản lượng sữa bò tươi nguyên liệu (nghìn tấn)', `theo năm · ${HY0}–${HY1} · sữa khai thác từ đàn bò`, 'tbl-ds-milk'],
  ['sua-s03', 'chDSYield', 'Sữa bình quân mỗi con bò sữa (tấn/con/năm)', 'tự tính: sản lượng sữa ÷ đàn bò sữa cùng năm', null],
  ['sua-s04', 'chDSImpYear', 'Nhập khẩu sữa và sản phẩm sữa (triệu USD)', `cả năm ${IYRS[0]}–${IYRS.at(-1)}, lũy kế ${ytdPrev} và ${ytdLab}`, 'tbl-ds-impyear'],
  ['sua-s05', 'chDSImpMonth', 'Nhập khẩu sữa theo tháng (triệu USD)', `cùng tháng ${Number(LY) - 2}, ${Number(LY) - 1}, ${LY}`, null],
  ['sua-s06', 'chDSImpMkt', 'Cơ cấu nhập khẩu sữa theo thị trường (%)', `tỷ trọng kim ngạch · ${MYRS[0]}–${MYRS.at(-1)} và ${mYtdLab}`, 'tbl-ds-impmkt'],
  ['sua-s07', 'chDSImpMkt10', `Nhập khẩu sữa theo nước ${mYtdLab} (triệu USD)`, `lũy kế ${MLMn} tháng · mười nước có số liệu riêng`, null],
  ['sua-s08', 'chDSSelf', 'Mức tự chủ sữa tươi nguyên liệu (%)', 'sữa tươi trong nước so với nhu cầu nguyên liệu của ngành chế biến', null],
  ['sua-s09', 'chDSFarmCo', 'Đàn bò tại trang trại tập trung cuối 2025 (con)', 'đàn bò trong trang trại doanh nghiệp, không gồm nông hộ liên kết', null],
  ['sua-s10', 'chDSVnmFarm', 'Đàn bò trang trại Vinamilk + Mộc Châu Milk (con)', 'năm có số công bố cùng phạm vi trong báo cáo thường niên', null],
];
const hold = make('div', 'ds-hold'); hold.hidden = true;
CARDS.forEach(([bid, cid, title, subt, tbl]) => {
  const c = make('div', 'card ds-card', `<div class="chart-title">${esc(title)}</div><div class="chart-sub">${esc(subt)}</div><div id="${cid}" class="ds-chart"></div>${tbl ? `<details class="dtable"><summary>Chi tiết dữ liệu</summary><div class="tablewrap"><table id="${tbl}"></table></div></details>` : ''}`);
  Object.assign(c.dataset, {blockId: bid, updateKind: MONTHLY.includes(bid) ? 'periodic' : 'document', cadence: MONTHLY.includes(bid) ? 'monthly' : 'annual', refreshStatus: 'snapshot'});
  hold.append(c);
});
document.body.append(hold);

/* ================= Tiện ích thẻ ================= */
// Dòng nguồn chỉ chữ (không link ra ngoài), hiện sẵn dưới chart; ghi chú phạm vi ngắn ngay dưới.
function foot(id, src, note) {
  const card = $(id)?.closest('.card'); if (!card) return;
  card.querySelectorAll(':scope > .pw-src, :scope > .pw-src-note').forEach(n => n.remove());
  const s = make('div', 'pw-src'); s.textContent = 'Nguồn: ' + src; s.dataset.tidied = s.innerHTML; card.append(s);
  if (note) { const n = make('div', 'pw-src-note'); n.textContent = note; card.append(n); }
  card.dataset.refreshStatus = 'loaded';
}
function insight(id, text) { const card = $(id)?.closest('.card'); if (!card || !text || card.querySelector(':scope > .chart-insight')) return; const n = make('div', 'chart-insight'); n.dataset.inputOwner = 'ai'; n.innerHTML = '<b>Cách hiểu trong bối cảnh ngành · AI:</b> '; n.append(text); card.append(n); }
function legend(id, items) { const host = $(id); if (!host || host.nextElementSibling?.classList.contains('legend')) return; const l = make('div', 'legend'); items.forEach(([n, c]) => { const s = make('span', 'li'), d = make('span', 'dot'); d.style.background = c; s.append(d, n); l.append(s); }); host.after(l); }
const table = (id, h, rows) => { if (typeof fillTable === 'function') fillTable(id, h, rows); };
function stackChart(id, o) {
  const host = $(id); if (!host) return;
  if (!window.ChartTypes) return barLineChart(id, o);
  ChartTypes.mount(host, {key: id, categories: o.categories, series: o.series.map(s => ({name: s.name, color: s.color, kind: 'bar', values: s.values})), unit: o.unit, digits: o.digits, zeroBase: true, height: o.height, stackable: true, native: 'stack', aria: o.ariaLabel}, () => barLineChartBase(id, o));
}
// SVG tự vẽ theo bề rộng thật; vẽ lại khi khung đổi cỡ (tab ẩn lúc dựng có bề rộng 0).
const LIVE = {};
function live(id, draw) {
  const host = $(id); if (!host) return;
  const first = !LIVE[id]; LIVE[id] = {draw, w0: -1};
  const go = force => { const L = LIVE[id], w = Math.round(host.clientWidth); if (!force && (!w || Math.abs(w - L.w0) < 8)) return; L.w0 = w; L.draw(Math.max(300, Math.min(w || 560, 900))); };
  go(true); if (first && 'ResizeObserver' in window) new ResizeObserver(() => go(false)).observe(host);
}
const FAO_SRC = 'FAOSTAT (FAO), qua WiData';
const CUS_SRC = 'Hải quan Việt Nam, qua WiData';
const CUS_SRC_T = CUS_SRC + (IMP.observations.at(-1).source_url ? `; T${LMn}/${LY} đọc thẳng biểu sơ bộ Hải quan` : '');

/* ================= 1. Đàn bò ================= */
function herd() {
  barLineChart('chDSHerd', {categories: HY, series: [{name: 'Đàn bò sữa', color: C.navy, values: HY.map(y => HERD[y])}], unit: 'nghìn con', digits: 0, height: 260, ariaLabel: 'Đàn bò sữa cả nước theo năm'});
  table('tbl-ds-herd', ['Năm', 'Đàn bò sữa (nghìn con)', 'So năm trước (%)'], HY.map((y, i) => [y, nf(HERD[y], 1), i ? sg(chg(HERD[HY[i - 1]], HERD[y]), 1) : '—']));
  foot('chDSHerd', FAO_SRC, 'Số bò sữa cả nước theo năm; năm 2020 khớp số Cục Chăn nuôi (331.368 con).');
  const flat = HY.filter(y => y >= '2020').map(y => HERD[y]);
  insight('chDSHerd', `Đàn bò sữa tăng từ ${nf(HERD['2012'], 0)} nghìn con năm 2012 lên ${nf(HERD['2020'], 0)} nghìn con năm 2020, rồi đi ngang trong vùng ${nf(Math.min(...flat), 0)}–${nf(Math.max(...flat), 0)} nghìn con đến ${HY1}.`);
}

/* ================= 2. Sữa tươi nguyên liệu ================= */
function milk() {
  barLineChart('chDSMilk', {categories: HY, series: [{name: 'Sữa bò tươi', color: C.teal, values: HY.map(y => MILK[y])}], unit: 'nghìn tấn', digits: 0, height: 260, ariaLabel: 'Sản lượng sữa bò tươi nguyên liệu theo năm'});
  table('tbl-ds-milk', ['Năm', 'Sữa bò tươi (nghìn tấn)', 'So năm trước (%)', 'Tấn/con/năm (tự tính)'], HY.map((y, i) => [y, nf(MILK[y], 1), i ? sg(chg(MILK[HY[i - 1]], MILK[y]), 1) : '—', nf(YIELD[y], 2)]));
  foot('chDSMilk', FAO_SRC, 'Sữa khai thác từ đàn bò trong nước, khác sản lượng sữa tươi chế biến công nghiệp ở sub-tab Toàn ngành.');
  insight('chDSMilk', `Từ 2020 đến ${HY1} đàn bò gần như không tăng (${sg(chg(HERD['2020'], HERD[HY1]), 1)}%) nhưng sữa tươi vẫn tăng ${sg(cagr(MILK['2020'], MILK[HY1], Number(HY1) - 2020), 1)}%/năm lên ${nf(MILK[HY1], 0)} nghìn tấn: phần tăng đến từ sữa mỗi con.`);

  barLineChart('chDSYield', {categories: HY, series: [{name: 'Sữa mỗi con bò sữa', color: C.plum, kind: 'line', values: HY.map(y => YIELD[y])}], unit: 'tấn/con/năm', digits: 2, height: 220, zeroBase: false, ariaLabel: 'Sữa bình quân mỗi con bò sữa'});
  foot('chDSYield', FAO_SRC + '; FinSuccess tự tính', 'Chia trên tổng đàn bò sữa (gồm bê, bò cạn sữa), không phải năng suất bò đang vắt.');
  insight('chDSYield', `Sữa bình quân mỗi con bò sữa tăng từ ${nf(YIELD['2015'], 1)} tấn năm 2015 lên ${nf(YIELD[HY1], 1)} tấn năm ${HY1}.`);
}

/* ================= 3. Nhập khẩu ================= */
function imports() {
  const ytdP = yearSum(IT, String(Number(LY) - 1), LM), ytdC = yearSum(IT, LY, LM);
  const cats = [...IYRS, ytdPrev, ytdLab], vals = [...IYRS.map(y => yearSum(IT, y)), ytdP, ytdC];
  barLineChart('chDSImpYear', {categories: cats, series: [{name: 'Nhập khẩu sữa và sản phẩm sữa', color: C.navy, values: vals}], unit: 'triệu USD', digits: 0, height: 260, rotateLabels: false, ariaLabel: 'Nhập khẩu sữa theo năm'});
  table('tbl-ds-impyear', ['Kỳ', 'Triệu USD', 'So cùng kỳ (%)'], cats.map((p, i) => [p, nf(vals[i], 1), i && i < IYRS.length ? sg(chg(vals[i - 1], vals[i]), 1) : i === cats.length - 1 ? sg(chg(ytdP, ytdC), 1) : '—']));
  foot('chDSImpYear', CUS_SRC_T, `Cả năm và lũy kế ${LMn} tháng tự cộng từ số tháng; kim ngạch, không phải khối lượng.`);
  const yA = IYRS.at(-1), yB = IYRS.at(-2);
  insight('chDSImpYear', `Nhập khẩu năm ${yA} đạt ${nf(yearSum(IT, yA), 0)} triệu USD (${sg(chg(yearSum(IT, yB), yearSum(IT, yA)), 0)}% so với ${yB}); ${ytdLab} thêm ${sg(chg(ytdP, ytdC), 0)}% so cùng kỳ.`);

  const ys = [String(Number(LY) - 2), String(Number(LY) - 1), LY], cols = [C.grey3, C.grey2, C.navy];
  barLineChart('chDSImpMonth', {categories: Array.from({length: 12}, (_, i) => 'T' + (i + 1)), series: ys.map((y, j) => ({name: y, color: cols[j], kind: 'line', strokeWidth: j === 2 ? 3 : 2, values: Array.from({length: 12}, (_, i) => IT[`${y}-${String(i + 1).padStart(2, '0')}`] ?? null)})), unit: 'triệu USD', digits: 0, height: 240, zeroBase: false, rotateLabels: false, ariaLabel: 'Nhập khẩu sữa theo tháng'});
  legend('chDSImpMonth', ys.map((y, j) => [y, cols[j]]));
  foot('chDSImpMonth', CUS_SRC_T, `Số tháng mới nhất: T${LMn}/${LY}.`);
  const avg = y => { const v = Array.from({length: LMn}, (_, i) => IT[`${y}-${String(i + 1).padStart(2, '0')}`]).filter(fin); return v.reduce((a, x) => a + x, 0) / v.length; };
  insight('chDSImpMonth', `Bình quân ${LMn} tháng đầu năm: ${ys.map(y => `${y} ${nf(avg(y), 0)}`).join(', ')} triệu USD/tháng.`);
}

/* ================= 4. Thị trường nhập khẩu ================= */
function markets() {
  const tot = MPER.map(p => periodSum(IT, p));
  const g = GROUPS.map(([n, ks, c]) => ({name: n, color: c, abs: MPER.map(p => ks.reduce((a, k) => a + periodSum(MK.find(x => x.key === k).m, p), 0))}));
  const listed = MPER.map((p, i) => g.reduce((a, x) => a + x.abs[i], 0));
  g.push({name: 'Nước khác', color: C.grey3, abs: MPER.map((p, i) => tot[i] - listed[i])});
  stackChart('chDSImpMkt', {categories: MPER, series: g.map(x => ({name: x.name, color: x.color, values: x.abs.map((v, i) => v / tot[i] * 100)})), unit: '%', digits: 1, height: 280, rotateLabels: false, ariaLabel: 'Cơ cấu nhập khẩu sữa theo thị trường'});
  legend('chDSImpMkt', g.map(x => [x.name, x.color]));
  table('tbl-ds-impmkt', ['Kỳ', ...g.map(x => x.name + ' (%)'), 'Tổng (triệu USD)'], MPER.map((p, i) => [p, ...g.map(x => nf(x.abs[i] / tot[i] * 100, 1)), nf(tot[i], 1)]));
  foot('chDSImpMkt', CUS_SRC + '; FinSuccess tự tính', '"Nước khác" = tổng nhập khẩu trừ mười nước có số liệu riêng.');
  const nz = g[0], eu = g[3], i0 = 0, i1 = MPER.length - 1;
  insight('chDSImpMkt', `New Zealand vẫn là nguồn lớn nhất (${nf(nz.abs[i1] / tot[i1] * 100, 0)}% ${MPER[i1]}, ${MPER[i0]}: ${nf(nz.abs[i0] / tot[i0] * 100, 0)}%); nhóm Đức, Ireland, Pháp, Hà Lan đi từ ${nf(eu.abs[i0] / tot[i0] * 100, 0)}% lên ${nf(eu.abs[i1] / tot[i1] * 100, 0)}%.`);

  const items = MK.map(k => ({label: k.name, value: periodSum(k.m, mYtdLab), prev: yearSum(k.m, String(Number(MLY) - 1), MLM), color: MKC[k.key]})).filter(x => fin(x.value)).sort((a, b) => b.value - a.value);
  hbarCompare('chDSImpMkt10', {items: items.map(x => ({label: x.label, value: x.value, color: x.color})), unit: 'triệu USD', digits: 0, labelW: 104, ariaLabel: `Nhập khẩu sữa theo nước ${mYtdLab}`});
  foot('chDSImpMkt10', CUS_SRC, `Lũy kế T1–T${MLMn}/${MLY}, tự cộng từ số tháng.`);
  const up = items.filter(x => fin(chg(x.prev, x.value))).sort((a, b) => chg(b.prev, b.value) - chg(a.prev, a.value))[0];
  insight('chDSImpMkt10', `${items[0].label} dẫn đầu với ${nf(items[0].value, 0)} triệu USD; tăng mạnh nhất so cùng kỳ là ${up.label} (${sg(chg(up.prev, up.value), 0)}%).`);
}

/* ================= 5. Tự chủ ================= */
function selfDraw(W) {
  const host = $('chDSSelf'); if (!host) return;
  const rows = SELF, pl = Math.min(130, W * .3), pr = 14, rh = 48, pt = 10, H = pt + rows.length * rh + 24, X = v => pl + (W - pl - pr) * v / 100;
  const grid = [0, 20, 40, 60, 80, 100].map(v => `<line x1="${X(v)}" x2="${X(v)}" y1="${pt - 4}" y2="${H - 22}" stroke="#E3E6EE"/><text x="${X(v)}" y="${H - 8}" text-anchor="${v === 100 ? 'end' : v === 0 ? 'start' : 'middle'}" font-size="11" fill="#6b7686">${v}%</text>`).join('');
  const bars = rows.map((o, i) => {
    const y = pt + i * rh, cur = o.key === 'current', col = cur ? C.navy : C.teal, a = X(o.low), b = X(o.high);
    const lab = o.low === o.high ? `~${o.low}%` : `${o.low}–${o.high}%`, inside = b + 70 > W - pr;
    const vol = o.volume ? ` · ${nf(o.volume, 0)} ${o.volume_unit}` : '';
    return `<text x="${pl - 10}" y="${y + 20}" text-anchor="end" font-size="12.5" font-weight="700" fill="#1f2533">${esc(o.label)}</text>
      <rect x="${X(0)}" y="${y + 8}" width="${Math.max(1, a - X(0))}" height="22" rx="3" fill="${col}" opacity="${cur ? 1 : .55}"><title>${esc(o.label)} (${esc(o.period)}): ${lab}${vol}</title></rect>
      ${b > a ? `<rect x="${a}" y="${y + 8}" width="${b - a}" height="22" rx="3" fill="${col}"/>` : ''}
      <text x="${inside ? a - 8 : b + 8}" y="${y + 24}" text-anchor="${inside ? 'end' : 'start'}" font-size="12.5" font-weight="700" fill="${inside ? '#fff' : '#1f2533'}">${lab}</text>
      ${o.volume ? `<text x="${X(0)}" y="${y + 43}" font-size="10.5" fill="#6b7686">${nf(o.volume, 0)} ${esc(o.volume_unit)}</text>` : ''}`;
  }).join('');
  host.innerHTML = `<svg class="ds-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mức tự chủ sữa tươi nguyên liệu: ${esc(rows.map(o => o.label + ' ' + o.low + (o.high !== o.low ? '–' + o.high : '') + '%').join(', '))}">${grid}${bars}</svg>`;
}
function selfS() {
  live('chDSSelf', selfDraw);
  legend('chDSSelf', [['Hiện nay (khoảng 40%)', C.navy], ['Mục tiêu Quyết định 309/QĐ-TTg', C.teal]]);
  foot('chDSSelf', 'Bộ Công Thương (Quyết định 309/QĐ-TTg ngày 23/2/2026); VnEconomy (hội thảo Viện Nghiên cứu chiến lược, chính sách công thương, 8/2025)', 'Mức hiện nay là số "khoảng 40%" nêu tại hội thảo, không phải thống kê chính thức theo năm.');
  const t = SELF.find(o => o.key === 't2030');
  insight('chDSSelf', `Sữa tươi trong nước mới đáp ứng khoảng 40% nhu cầu chế biến; mục tiêu ${t.low}–${t.high}% vào 2030 ứng với khoảng ${nf(t.volume, 0)} triệu lít/năm, phần thiếu hiện được bù bằng sữa nhập khẩu.`);
}

/* ================= 6. Trang trại doanh nghiệp ================= */
function farms() {
  const th = farmOf('th_farm', '2025'), vn = farmOf('vnm_farm', '2025');
  hbarCompare('chDSFarmCo', {items: [{label: 'TH true MILK', value: th.value, color: C.teal}, {label: 'Vinamilk + Mộc Châu', value: vn.value, color: C.navy}], unit: 'con', digits: 0, labelW: 132, ariaLabel: 'Đàn bò tại trang trại tập trung cuối 2025'});
  foot('chDSFarmCo', 'VCCI (TH true MILK, 16/2/2026); Vinamilk, Báo cáo thường niên 2025', `TH: "hơn ${nf(th.value, 0)} con" chăn nuôi tập trung. Vinamilk + Mộc Châu Milk: ${nf(vn.value, 0)} con tại ${vn.farms} trang trại; tính cả nông hộ bán sữa, tổng đàn trên 130.000 con.`);
  insight('chDSFarmCo', `Đàn bò trang trại của TH gấp khoảng ${nf(th.value / vn.value, 1)} lần hệ thống trang trại Vinamilk + Mộc Châu Milk; Vinamilk dựa thêm vào nông hộ bán sữa.`);

  const vs = FARM.filter(o => o.key === 'vnm_farm').sort((a, b) => a.period.localeCompare(b.period));
  barLineChart('chDSVnmFarm', {categories: vs.map(o => o.period), series: [{name: 'Đàn bò tại trang trại', color: C.navy, values: vs.map(o => o.value)}], unit: 'con', digits: 0, height: 220, rotateLabels: false, ariaLabel: 'Đàn bò tại trang trại Vinamilk và Mộc Châu Milk'});
  foot('chDSVnmFarm', 'Vinamilk, Báo cáo thường niên 2020, 2021, 2024, 2025', '2020, 2021 cộng Bò sữa Việt Nam, Bò sữa Thống Nhất Thanh Hóa và trang trại Mộc Châu Milk; 2022–2023 không có số cùng phạm vi. Không gồm nông hộ (khoảng 90.000 con năm 2024).');
  insight('chDSVnmFarm', `Đàn bò trang trại tăng từ khoảng ${nf(vs[0].value, 0)} con (${vs[0].period}) lên khoảng ${nf(vs.at(-2).value, 0)} con (${vs.at(-2).period}), năm ${vs.at(-1).period} là ${nf(vs.at(-1).value, 0)} con.`);
}

/* ================= Gắn vào sub-tab ================= */
const safe = f => () => { try { f(); } catch (e) { console.warn('dairy-supply', f.name, e); } };
sub.d = 'Đàn bò sữa và sữa tươi trong nước đáp ứng được bao nhiêu, phần thiếu nhập từ đâu?';
sub.asof = () => LAST;
sub.flow = [['herd', 'Đầu vào', 'Đàn bò sữa'], ['milk', 'Sản xuất', 'Sữa tươi nguyên liệu'], ['imp', 'Bù đắp', 'Nhập khẩu sữa'], ['self', 'Tự chủ', 'Mức tự chủ, trang trại doanh nghiệp']];
sub.items = [
  {stage: 'herd'},
  {q: 'Đàn bò sữa cả nước đang tăng hay chững lại?', id: 'rf-q-ds-herd', meta: 'nghìn con · theo năm · FAOSTAT', main: ['sua-s01'], build: safe(herd)},
  {stage: 'milk'},
  {q: 'Sữa tươi nguyên liệu trong nước tăng nhờ đâu?', id: 'rf-q-ds-milk', meta: 'nghìn tấn · theo năm · sữa khai thác từ đàn bò', main: ['sua-s02'], sup: ['sua-s03'], build: safe(milk)},
  {stage: 'imp'},
  {q: 'Ngành phải nhập bao nhiêu sữa mỗi năm?', id: 'rf-q-ds-import', meta: `triệu USD · Hải quan · số tháng mới nhất T${LMn}/${LY}`, main: ['sua-s04'], sup: ['sua-s05'], build: safe(imports)},
  {q: 'Sữa nhập khẩu đến từ đâu?', id: 'rf-q-ds-market', meta: '% kim ngạch · theo nước xuất xứ', main: ['sua-s06'], sup: ['sua-s07'], build: safe(markets)},
  {stage: 'self'},
  {q: 'Sữa tươi trong nước tự chủ được bao nhiêu so với mục tiêu?', id: 'rf-q-ds-self', meta: '% nhu cầu nguyên liệu của ngành chế biến', main: ['sua-s08'], build: safe(selfS)},
  {q: 'Doanh nghiệp nắm bao nhiêu bò trong trang trại tập trung?', id: 'rf-q-ds-farm', meta: 'con · báo cáo doanh nghiệp', main: ['sua-s09'], sup: ['sua-s10'], build: safe(farms)},
];
window.DairySupply = {data: D};
})();
