/* Chăn nuôi · Bức tranh ngành › 02 Chăn nuôi heo (08/12/2026): các chart mới hoặc nâng cấp.
   2.8 chênh lệch giá heo giữa các miền (#chSpread, cn-h9) · 2.9 độ rộng theo tỉnh, cột chồng 100% (#chBreadth, cn-h7)
   2.10 giá heo nhiều năm và mùa vụ P25–P75 (#chHog, cn-10) · 2.16 giá heo so với giá nguyên liệu nhập (#chHogFeed, cn-h10)
   + dòng số ASF theo kỳ công bố ở cn-41 (dời từ Chính sách 2.1, không vẽ chart từ các điểm rời).
   Dữ liệu: window.LIVESTOCK_DATA; phép tính: window.CN_PIC_CALC (livestock-picture-calc.js). Thiếu kỳ → null, không điền 0,
   không forward-fill, không nội suy; không ô nhận định, không dự báo. */
(() => {
'use strict';
const D = window.LIVESTOCK_DATA; if (!D || document.body.dataset.pkg !== 'livestock') return;
const C = window.CN_PIC_CALC; if (!C) return;
const $ = id => document.getElementById(id);
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const fin = Number.isFinite;
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const dmy = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
const my = m => 'T' + Number(m.slice(5, 7)) + '/' + m.slice(2, 4);
const myl = m => 'T' + Number(m.slice(5, 7)) + '/' + m.slice(0, 4);
const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const r1 = v => fin(v) ? Math.round(v * 10) / 10 : null;
const REG = {bac: ['Miền Bắc', '#2938A8'], trung: ['Miền Trung', '#c29100'], nam: ['Miền Nam', '#27af95']};
const SRC = {
  bht: ['Báo Hà Tĩnh – Giá lợn hôm nay', 'https://baohatinh.vn/cong-cu/gia-lon-hom-nay'],
  wi: ['WiData', 'https://widata.vn/'],
  hq: ['Cục Hải quan – số liệu thống kê', 'https://www.customs.gov.vn/index.jsp?pageId=3'],
  sbv: ['NHNN tỷ giá trung tâm', 'https://sbv.gov.vn/vi/t%E1%BB%B7-gi%C3%A1-trung-t%C3%A2m']};

/* ---------- tiện ích thẻ (cùng kiểu hog-dashboard.js) ---------- */
function srcLine(id, parts, period, note) {
  const host = $(id); if (!host) return; const card = host.closest('.card'); if (!card) return;
  card.querySelectorAll(':scope>.hd-src,:scope>.hd-note').forEach(n => n.remove());
  const n = make('div', 'source-note cadence-note hd-src'); n.append('Nguồn: ');
  parts.map(p => typeof p === 'string' ? SRC[p] : p).filter(Boolean).forEach(([name, url], i) => { if (i) n.append(' · '); const a = make('a', '', name); a.href = url; a.target = '_blank'; a.rel = 'noopener'; n.append(a); });
  if (period) n.append(' · Kỳ mới nhất: ' + period);
  const anchor = card.querySelector(':scope>details.dtable'); anchor ? anchor.before(n) : card.append(n);
  if (note) n.after(make('div', 'source-note method-note hd-note', note));
  card.dataset.refreshStatus = 'loaded';
}
// Bỏ điều khiển, chú giải, nhận định cũ quanh chart (do module trước dựng) trước khi dựng lại.
function clean(id) {
  const host = $(id); if (!host) return; const card = host.closest('.card');
  host.parentElement.querySelectorAll(`:scope>.legend[data-for="${id}"]`).forEach(n => n.remove());
  if (card) card.querySelectorAll(':scope>.hd-ctl,:scope>.rf-ctl,:scope>.chart-insight').forEach(n => n.remove());
}
function seg(id, opts, fn, cls = '') {
  const host = $(id); if (!host) return; const bar = make('div', 'rf-ctl hd-ctl ' + cls); host.before(bar);
  opts.forEach(([v, l], i) => { const b = make('button', 'rf-tog' + (i ? '' : ' on'), l); b.type = 'button'; b.dataset.v = v; b.addEventListener('click', () => { [...bar.children].forEach(x => x.classList.toggle('on', x === b)); fn(v); }); bar.append(b); });
  return bar;
}
// Vẽ qua ChartTypes (cột chồng mặc định khi native = 'stack'); không có ChartTypes thì dùng barLineChart của trang.
function plot(id, o) {
  const host = $(id); if (!host) return;
  const page = {categories: o.categories, tickLabels: o.tickLabels, series: o.series, unit: o.unit, digits: o.digits, height: o.height || 260, zeroBase: o.zeroBase, rotateLabels: o.rotateLabels, stackable: o.stackable};
  if (!window.ChartTypes) return barLineChart(id, page);
  const model = {categories: o.categories, tickLabels: o.tickLabels, series: o.series.map(s => ({name: s.name, color: s.color, kind: s.kind, values: s.values, strokeWidth: s.strokeWidth})),
    unit: o.unit, digits: o.digits, zeroBase: o.zeroBase, height: o.height || 260, stackable: !!o.stackable, aria: o.aria, native: o.native, key: id + ':' + (o.key || 'v1')};
  const base = o.native === 'stack' ? () => { host.innerHTML = ChartTypes.render(model, 'stack'); } : () => barLineChartBase(id, page);
  ChartTypes.mount(host, model, base);
}

/* ---------- dữ liệu ngày ---------- */
const H = D.hog?.series || {};
const dayMap = k => Object.fromEntries((H[k]?.points || []).filter(p => fin(p[1])));
const R = Object.fromEntries(Object.keys(REG).map(k => [k, dayMap('region:' + k)]));
const days = [...new Set(Object.values(R).flatMap(m => Object.keys(m)))].sort();
const lastDay = days.at(-1);
// BQ 7 ngày lịch liên tiếp tới d; thiếu ngày → null.
const ma7 = (m, d) => { let s = 0; for (let i = 0; i < 7; i++) { const x = m[addDays(d, -i)]; if (!fin(x)) return null; s += x; } return s / 7; };

/* ---------- 2.8 Chênh lệch giá giữa các miền ---------- */
const PAIRS = [['bac', 'nam', 'Bắc − Nam', '#2938A8'], ['trung', 'nam', 'Trung − Nam', '#c29100'], ['bac', 'trung', 'Bắc − Trung', '#861C52']];
function spreadRows(mode) {
  const val = (k, d) => mode === 'ma' ? ma7(R[k], d) : R[k][d];
  return days.map(d => ({d, v: PAIRS.map(([a, b]) => { const x = val(a, d), y = val(b, d); return fin(x) && fin(y) ? (x - y) / 1000 : null; })}));
}
function spread() {
  const id = 'chSpread'; if (!$(id) || !days.length) return; clean(id);
  let mode = 'day';
  const draw = () => {
    const rows = spreadRows(mode).filter(r => r.v.some(fin));
    plot(id, {categories: rows.map(r => dmy(r.d)), tickLabels: rows.map(r => dm(r.d)), series: PAIRS.map(([, , n, c], i) => ({name: n, color: c, kind: 'line', values: rows.map(r => fin(r.v[i]) ? Math.round(r.v[i] * 100) / 100 : null)})),
      unit: 'nghìn đ/kg', digits: 2, zeroBase: true, rotateLabels: true, key: mode, aria: 'Chênh lệch giá heo hơi giữa các miền'});
    fillTable('tbl-cn-h9', ['Ngày', ...PAIRS.map(p => p[2] + ' (nghìn đ/kg)')], rows.slice().reverse().map(r => [dmy(r.d), ...r.v.map(v => fin(v) ? sg(v, 2) : '—')]));
  };
  seg(id, [['day', 'Giá ngày'], ['ma', 'BQ 7 ngày']], v => { mode = v; draw(); });
  draw();
  srcLine(id, ['bht'], dmy(lastDay), 'Chênh lệch = giá bình quân miền thứ nhất − miền thứ hai (giá bình quân miền do nguồn công bố). Dương: miền thứ nhất cao hơn. Chỉ tính ngày cả hai miền có số; BQ 7 ngày cần đủ 7 ngày lịch liên tiếp, thiếu thì để trống. Lịch sử ngày còn ngắn (nguồn giữ 30 ngày, FinSuccess lưu nối tiếp từ 26/11/2026).');
}

/* ---------- 2.9 Độ rộng theo tỉnh (cột chồng 100%) ---------- */
const provs = Object.entries(H).filter(([k]) => k.startsWith('prov:')).map(([, s]) => Object.fromEntries((s.points || []).filter(p => fin(p[1]))));
function breadthRows() {
  return days.map(d => ({d, ...C.breadth(provs, d, addDays(d, -7))})).filter(r => r.n);
}
function breadth() {
  const id = 'chBreadth'; if (!$(id)) return; const rows = breadthRows(); if (!rows.length) return; clean(id);
  const pc = (x, n) => Math.round(x / n * 1000) / 10;
  plot(id, {categories: rows.map(r => `${dmy(r.d)} · ${r.n} tỉnh`), tickLabels: rows.map(r => dm(r.d)),
    series: [['Tăng', 'up', '#27af95'], ['Đi ngang', 'flat', '#c9cdd6'], ['Giảm', 'down', '#d1583f']].map(([n, k, c]) => ({name: n, color: c, kind: 'bar', values: rows.map(r => pc(r[k], r.n))})),
    unit: '% số tỉnh', digits: 1, zeroBase: true, rotateLabels: true, stackable: true, native: 'stack', key: 'stack100', aria: 'Tỷ lệ tỉnh có giá heo tăng, đi ngang, giảm so với 7 ngày trước'});
  fillTable('tbl-breadth', ['Ngày', 'So với ngày', 'Tăng', 'Đi ngang', 'Giảm', 'Số tỉnh có giá cả hai ngày', '% tăng', '% giảm'],
    rows.slice().reverse().map(r => [dmy(r.d), dmy(addDays(r.d, -7)), r.up, r.flat, r.down, r.n, nf(pc(r.up, r.n), 1), nf(pc(r.down, r.n), 1)]));
  const n = rows.map(r => r.n);
  srcLine(id, ['bht'], dmy(rows.at(-1).d), `So giá từng tỉnh với 7 ngày trước; mẫu số = số tỉnh có giá ở cả hai ngày (${Math.min(...n) === Math.max(...n) ? n[0] : Math.min(...n) + '–' + Math.max(...n)} tỉnh, ghi ở nhãn kỳ và bảng). Ba phần cộng lại 100%. Tỉnh không trọng số theo sản lượng.`);
}

/* ---------- 2.10 Giá heo hơi toàn quốc nhiều năm và mùa vụ ---------- */
const WI = C.toMap(D.hog_monthly_wi?.points || []);
function hogLong() {
  const id = 'chHog'; if (!$(id) || !WI.size) return; clean(id);
  const sp = C.span(WI), ms = C.months(sp.first, sp.last), yNow = +sp.last.slice(0, 4);
  // Năm đủ 12 tháng, trước năm hiện tại → dải phân vị.
  const full = []; for (let y = +sp.first.slice(0, 4); y < yNow; y++) if (C.yearRow(WI, y).every(v => v != null)) full.push(y);
  const y0 = full[0], y1 = full.at(-1);
  let mode = 'long';
  const draw = () => {
    if (mode === 'long') {
      plot(id, {categories: ms.map(myl), tickLabels: ms.map(my), series: [
        {name: 'Giá heo hơi cuối tháng', color: '#d1583f', kind: 'line', values: ms.map(m => r1(WI.get(m)))},
        {name: 'Bình quân 12 tháng', color: '#e9a99b', kind: 'line', strokeWidth: 1.5, values: ms.map(m => r1(C.ma(WI, m, 12)))}],
        unit: 'nghìn đ/kg', digits: 1, zeroBase: false, rotateLabels: true, key: 'long', aria: 'Giá heo hơi toàn quốc, giá phiên cuối tháng'});
      fillTable('tbl-hog', ['Tháng', 'Giá (nghìn đ/kg)', 'Bình quân 12 tháng', 'So cùng kỳ'], ms.slice().reverse().map(m => [myl(m), nf(WI.get(m), 1), nf(C.ma(WI, m, 12), 1), fin(C.yoy(WI, m)) ? sg(C.yoy(WI, m)) + '%' : '—']));
    } else {
      const band = C.seasonalBand(WI, y0, y1), cats = band.map(b => 'T' + b.month);
      plot(id, {categories: cats, series: [
        {name: `P25 (${y0}–${y1})`, color: '#c9cdd6', kind: 'line', strokeWidth: 1.5, values: band.map(b => r1(b.q[0]))},
        {name: `Trung vị (${y0}–${y1})`, color: '#9aa3c7', kind: 'line', strokeWidth: 1.5, values: band.map(b => r1(b.q[1]))},
        {name: `P75 (${y0}–${y1})`, color: '#c9cdd6', kind: 'line', strokeWidth: 1.5, values: band.map(b => r1(b.q[2]))},
        {name: String(yNow - 1), color: '#2938A8', kind: 'line', values: C.yearRow(WI, yNow - 1).map(r1)},
        {name: String(yNow), color: '#d1583f', kind: 'line', strokeWidth: 2.5, values: C.yearRow(WI, yNow).map(r1)}],
        unit: 'nghìn đ/kg', digits: 1, zeroBase: false, rotateLabels: false, key: 'season', aria: 'Mùa vụ giá heo hơi: dải phân vị 25–75% và hai năm gần nhất'});
      fillTable('tbl-hog', ['Tháng', `P25 ${y0}–${y1}`, 'Trung vị', 'P75', 'Số năm', String(yNow - 1), String(yNow)],
        band.map((b, i) => [cats[i], nf(b.q[0], 1), nf(b.q[1], 1), nf(b.q[2], 1), b.n, nf(C.yearRow(WI, yNow - 1)[i], 1), nf(C.yearRow(WI, yNow)[i], 1)]));
    }
  };
  seg(id, [['long', 'Nhiều năm'], ['season', 'Mùa vụ']], v => { mode = v; draw(); });
  draw();
  const partial = sp.last >= new Date().toISOString().slice(0, 7);
  srcLine(id, ['wi'], myl(sp.last) + (partial ? ' (tháng chưa hết)' : ''), `Heo hơi toàn quốc, giá phiên cuối tháng (WiData), ${myl(sp.first)}–${myl(sp.last)}. Tab Chu kỳ ngành dùng bình quân các điểm giá trong tháng nên khác chuỗi này từ 2023-08.`
    + (partial ? ` ${myl(sp.last)} là giá phiên mới nhất đã có trong tháng, chưa phải giá cuối tháng; điểm này cũng nằm trong bình quân 12 tháng và đường mùa vụ của năm hiện tại.` : '')
    + ` Mùa vụ: phân vị 25%, 50%, 75% của từng tháng lịch trên các năm đủ 12 tháng ${y0}–${y1}; chuỗi tháng này khác nguồn với giá ngày ba miền nên không nối hai chuỗi. Bình quân 12 tháng cần đủ 12 tháng.`);
}

/* ---------- 2.16 Giá heo hơi so với giá nguyên liệu thức ăn nhập khẩu ---------- */
function hogFeed() {
  const id = 'chHogFeed'; const FT = D.feed_trade?.series; if (!$(id) || !FT || !WI.size) return; clean(id);
  const FX = C.toMap(D.fx?.points || []);
  const corn = C.toVndKg(C.unitPrice(C.toMap(FT.imp_corn), C.toMap(FT.imp_corn_q)), FX);
  const soy = C.toVndKg(C.unitPrice(C.toMap(FT.imp_soy), C.toMap(FT.imp_soy_q)), FX);
  const hogK = new Map([...WI].map(([k, v]) => [k, v * 1000]));  // nghìn đ/kg → đ/kg
  const BASE = '2023-01', S = [['Heo hơi (WiData)', hogK, '#d1583f'], ['Ngô nhập khẩu', corn, '#c29100'], ['Đậu tương nhập khẩu', soy, '#27af95']];
  const last = [hogK, corn, soy].map(m => C.span(m)?.last).filter(Boolean).sort().at(-1);
  const ms = C.months(BASE, last);
  let mode = 'idx';
  const draw = () => {
    const vals = S.map(([, m]) => { const ix = C.index100(m, BASE); return ms.map(k => r1(mode === 'idx' ? ix.get(k) : C.yoy(m, k))); });
    const show = mode === 'idx' ? ms : ms.filter(k => k >= C.addM(BASE, 12));
    const off = ms.length - show.length;
    plot(id, {categories: show.map(myl), tickLabels: show.map(my), series: S.map(([n, , c], i) => ({name: n, color: c, kind: 'line', values: vals[i].slice(off)})),
      unit: mode === 'idx' ? 'T1/2023 = 100' : '% so cùng kỳ', digits: 1, zeroBase: mode !== 'idx', rotateLabels: true, key: mode, aria: 'Giá heo hơi so với đơn giá ngô, đậu tương nhập khẩu'});
    fillTable('tbl-cn-h10', ['Tháng', 'Heo hơi (đ/kg)', 'Ngô nhập (đ/kg)', 'Đậu tương nhập (đ/kg)', ...S.map(s => s[0] + (mode === 'idx' ? ' · chỉ số' : ' · % so cùng kỳ'))],
      show.slice().reverse().map(k => { const i = ms.indexOf(k); return [myl(k), nf(hogK.get(k)), nf(corn.get(k)), nf(soy.get(k)), ...vals.map(v => nf(v[i], 1))]; }));
  };
  seg(id, [['idx', 'Chỉ số T1/2023 = 100'], ['yoy', '% so cùng kỳ']], v => { mode = v; draw(); });
  draw();
  srcLine(id, ['wi', 'hq', 'sbv'], myl(last), 'Đơn giá nhập = trị giá ÷ lượng nhập trong tháng (Hải quan), quy đổi VND/kg bằng tỷ giá trung tâm bình quân tháng (có từ T1/2023). Đây là giá nguyên liệu tại cửa khẩu, bình quân cả nhóm hàng (đổi cơ cấu cũng làm đơn giá đổi), không phải giá cám thành phẩm; chưa có chuỗi giá cám thành phẩm nhất quán nên không tính tỷ lệ heo/cám, hòa vốn hay biên. Tháng thiếu số để trống.');
}

/* ---------- cn-41: số ASF theo kỳ công bố (dời từ Chính sách 2.1) ---------- */
function asfPeriods() {
  const card = $('chAsf')?.closest('.card'); if (!card || card.querySelector('.cn-asf-periods')) return;
  const n = make('div', 'source-note cn-asf-periods');
  n.innerHTML = 'Heo chết, tiêu hủy do dịch tả heo châu Phi theo kỳ công bố: 2019 gần 6.000 nghìn con · 2020 ≈90 nghìn · 2025 1.270 nghìn (riêng quý III/2025 946 nghìn) · 2T/2026 12,7 nghìn con. Các kỳ khác độ dài nên không vẽ thành chuỗi. Nguồn: Tổng cục Thống kê; Cục Chăn nuôi và Thú y.';
  card.append(n);
}

function run() {
  [spread, breadth, hogLong, hogFeed, asfPeriods].forEach(f => { try { f(); } catch (e) { console.warn('livestock-picture-hog', f.name, e); } });
}
if (window.SectorBoot) SectorBoot.add(1160, run); else run();
})();
