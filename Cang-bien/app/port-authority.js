/* Cảng · Bức tranh ngành › 01 Toàn ngành › "Giá trị báo cáo theo cảng vụ hàng hải" (07/12/2026).
   Dữ liệu: data/port-authority.js (window.PORT_AUTHORITY) ← scripts/build_port_authority.py ← data/port/authority-monthly-raw.csv (bảng người dùng cung cấp).
   Chỉ tiêu, đơn vị, nguồn gốc, ngày công bố CHƯA xác minh: không gắn đơn vị, không cộng các cảng vụ, không nội suy, null không thành 0.
   Ba thẻ (dời vào đúng câu hỏi bởi port-frame.js theo data-block-id): cg-79 chuỗi tháng (từng cảng vụ / so sánh), cg-81 bảng tháng mới nhất (MoM, YoY có điều kiện),
   cg-80 ma trận độ phủ và cờ đứt gãy. Tháng mở (12/2026) không vào chart tháng đủ, không tính MoM/YoY; hiển thị riêng ở bảng. */
(() => {
'use strict';

/* ---------- Phép tính thuần (kiểm bằng tests/port-authority.test.cjs) ---------- */
const num = v => typeof v === 'number' && Number.isFinite(v);
const firstIndex = values => values.findIndex(num);
const periodIndex = (periods, p) => periods.indexOf(p);
const shiftPeriod = (p, months) => { let [y, m] = p.split('-').map(Number); const t = y * 12 + (m - 1) + months; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); };
// Cờ đứt gãy mức (level_shift) của một cảng vụ, theo mục 7 của file nguồn.
const shiftsOf = (flags, id) => (flags || []).filter(f => f.id === id && f.type === 'level_shift').map(f => f.period);
/* MoM = value(t)/value(t-1) - 1. Không tính khi: tháng mở, thiếu một trong hai kỳ, mẫu số 0, hoặc kỳ t-1 là tháng đầu có số của chuỗi
   mới bắt đầu (có thể chưa đủ tháng; nguồn yêu cầu kiểm riêng tháng đầu). */
function mom(a, i, open) {
  const {periods, values} = a;
  if (i < 1 || periods[i] === open) return {v: null, why: periods[i] === open ? 'open' : 'none'};
  const x = values[i], p = values[i - 1];
  if (!num(x) || !num(p)) return {v: null, why: 'missing'};
  if (p === 0) return {v: null, why: 'zero'};
  const f = firstIndex(values);
  if (f > 0 && i - 1 === f) return {v: null, why: 'first'};
  return {v: x / p - 1, why: null};
}
/* YoY = value(t)/value(t-12) - 1. Thêm điều kiện: khoảng (t-12, t] không chứa mốc đổi mức đã được nguồn nêu (phạm vi có thể khác). */
function yoy(a, i, open, flags) {
  const {periods, values, id} = a;
  if (i < 12 || periods[i] === open) return {v: null, why: periods[i] === open ? 'open' : 'none'};
  const x = values[i], p = values[i - 12];
  if (!num(x) || !num(p)) return {v: null, why: 'missing'};
  if (p === 0) return {v: null, why: 'zero'};
  const from = periods[i - 12];
  const crossed = shiftsOf(flags, id).find(s => s > from && s <= periods[i]);
  if (crossed) return {v: null, why: 'break', at: crossed};
  const f = firstIndex(values);
  if (f > 0 && i - 12 === f) return {v: null, why: 'first'};
  return {v: x / p - 1, why: null};
}
// Chuỗi dùng cho chart tháng đủ: bỏ tháng mở; giữ nguyên null.
const closedSeries = (periods, values, open) => { const n = periods.indexOf(open); const end = n < 0 ? periods.length : n; return {periods: periods.slice(0, end), values: values.slice(0, end)}; };
// Cảng vụ lớn nhất theo giá trị ở tháng đã đóng gần nhất (chỉ để chọn nhóm so sánh, không phải xếp hạng chính thức).
const topAt = (authorities, idx, n) => authorities.filter(a => num(a.values[idx])).sort((x, y) => y.values[idx] - x.values[idx]).slice(0, n);
const calc = {num, shiftPeriod, shiftsOf, mom, yoy, closedSeries, topAt, firstIndex, periodIndex};
if (typeof module !== 'undefined' && module.exports) module.exports = calc;
if (typeof window === 'undefined' || typeof document === 'undefined') return;
window.PortAuthorityCalc = calc;

/* ---------- Giao diện ---------- */
const D = window.PORT_AUTHORITY;
if (document.body.dataset.sector !== 'port' || !D || !document.getElementById('chPortAuth')) return;
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const nf = (v, d = 0) => num(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const pct = v => num(v) ? (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v * 100).toLocaleString('vi-VN', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + '%' : '—';
const mon = p => 'T' + Number(p.slice(5)) + '/' + p.slice(2, 4);
const mfull = p => p.slice(5) + '/' + p.slice(0, 4);
const C = ['#2938A8', '#59C5C8', '#861C52', '#c29100', '#6b7686', '#27af95'];
const OPEN = D.meta.open_calendar_month, LAST = D.meta.latest_closed_calendar_month;
const flags = D.quality.documented_flags;
const auth = D.authorities.map(a => ({...a, periods: D.periods}));
const byId = Object.fromEntries(auth.map(a => [a.id, a]));
const iLast = D.periods.indexOf(LAST), iOpen = D.periods.indexOf(OPEN);
const short = a => a.name.replace(/^Cảng vụ (Hàng hải )?/, '').replace('TP. Hồ Chí Minh', 'TP.HCM');
const cardOf = id => document.getElementById(id)?.closest('.card');
const UNIT_NOTE = 'đơn vị gốc chưa xác minh';

function legend(host, items) { const l = make('div', 'legend'); items.forEach(([n, c]) => { const s = make('span', 'li'), d = make('span', 'dot'); d.style.background = c; s.append(d, n); l.append(s); }); host.after(l); return l; }
function sourceLine(host, text) {
  const n = make('div', 'source-note cadence-note');
  n.append('Nguồn: bảng số liệu theo cảng vụ do người dùng cung cấp (chưa có URL, ngày công bố, định nghĩa chỉ tiêu) · Kỳ quan sát: tháng · Lịch công bố: chưa xác định, theo công bố không cố định · Kỳ cuối đã đóng: ' + mfull(LAST) + (text ? ' · ' + text : ''));
  host.after(n); return n;
}
function note(card, html) { const d = make('details', 'note-icon'); d.append(make('summary', '', 'ⓘ Lưu ý dữ liệu')); const b = make('div'); b.innerHTML = html; d.append(b); card.append(d); }
function insight(card, text) { const n = make('div', 'chart-insight'); n.dataset.inputOwner = 'ai'; n.innerHTML = '<b>Cách hiểu trong bối cảnh ngành · AI:</b> '; n.append(text); card.append(n); }
const hcm = byId.HO_CHI_MINH, dn = byId.DONG_NAI;
const avg = (a, from, to) => { const v = a.values.slice(D.periods.indexOf(from), D.periods.indexOf(to) + 1).filter(num); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };

/* ---- cg-79: chuỗi tháng ---- */
{
  const host = document.getElementById('chPortAuth'), card = cardOf('chPortAuth');
  const controls = document.getElementById('paControls');
  const sel = make('select'); sel.id = 'paSelect'; sel.setAttribute('aria-label', 'Chọn cảng vụ');
  auth.forEach(a => { const o = make('option', '', short(a) + ' (' + a.values.filter(num).length + '/' + D.periods.length + ' tháng có số)'); o.value = a.id; sel.append(o); });
  const mode = make('div', 'ctl'); mode.setAttribute('role', 'group'); mode.setAttribute('aria-label', 'Chế độ xem');
  const bOne = make('button', 'on', 'Từng cảng vụ'), bCmp = make('button', '', 'So sánh 5 cảng vụ lớn nhất');
  [bOne, bCmp].forEach(b => b.type = 'button'); mode.append(bOne, bCmp);
  controls.append(mode, sel);
  let lg = null;
  const top5 = topAt(auth, iLast, 5);
  function draw() {
    const cmp = bCmp.classList.contains('on');
    bOne.setAttribute('aria-pressed', String(!cmp)); bCmp.setAttribute('aria-pressed', String(cmp)); sel.hidden = cmp;
    if (lg) lg.remove();
    const rs = closedSeries(D.periods, D.periods, OPEN).periods;
    let series;
    if (cmp) series = top5.map((a, i) => ({name: short(a), color: C[i], kind: 'line', values: closedSeries(D.periods, a.values, OPEN).values}));
    else { const a = byId[sel.value]; series = [{name: short(a), color: C[0], values: closedSeries(D.periods, a.values, OPEN).values}]; }
    barLineChart('chPortAuth', {categories: rs.map(mon), series, unit: '', digits: 0, height: 260, zeroBase: true, rotateLabels: true, maxLabels: 12, ariaLabel: 'Giá trị báo cáo theo cảng vụ, theo tháng (' + UNIT_NOTE + ')', stackable: false, key: 'chPortAuth|' + (cmp ? 'cmp' : sel.value)});
    if (cmp) lg = legend(host, series.map(s => [s.name, s.color]));
  }
  bOne.addEventListener('click', () => { bOne.classList.add('on'); bCmp.classList.remove('on'); draw(); });
  bCmp.addEventListener('click', () => { bCmp.classList.add('on'); bOne.classList.remove('on'); draw(); });
  sel.addEventListener('change', draw);
  sel.value = 'HAI_PHONG'; draw();

  // Bảng gốc: đủ 37 kỳ, gồm tháng mở; ô thiếu để "—", không đổi thành 0.
  fillTable('tbl-portauth', ['Tháng', ...auth.map(short)], D.periods.map((p, i) => [mon(p) + (p === OPEN ? ' (tháng mở)' : '')].concat(auth.map(a => nf(a.values[i], a.values[i] != null && a.values[i] % 1 ? 2 : 0)))).reverse());
  sourceLine(host, 'Chart vẽ 36 tháng đã đóng; ' + mfull(OPEN) + ' ở bảng dữ liệu, gắn tháng mở');
  host.closest('.card').dataset.refreshStatus = 'snapshot';
  note(card, 'Chỉ tiêu, đơn vị (tấn, TEU, số lượt tàu hay DWT), nguồn gốc và ngày công bố <b>chưa được xác minh</b>; trục Y là giá trị gốc. Đây là cấp cảng vụ, không phải từng bến hay doanh nghiệp: không gán cho GMD, HAH, VSC… và không cộng 14 cảng vụ thành tổng Việt Nam. Khoảng trống = không có số, không phải 0. ' +
    'Tháng ' + mfull(OPEN) + ' chưa kết thúc tại ngày tham chiếu ' + D.meta.reference_date.split('-').reverse().join('/') + ' nên không vào chart tháng đủ, không dùng tính MoM/YoY. ' +
    'Chart đổi kiểu (cột/đường) và xem % MoM/YoY dùng cùng phép chia trên chính các tháng đang hiển thị; không dùng cho tháng thuộc cờ đứt gãy bên dưới.');
  insight(card, 'Mỗi chuỗi là một cảng vụ, nên đọc hình dạng và độ lớn tương đối, chưa đọc là doanh thu cảng. TP.HCM nhảy từ ~' + nf(avg(hcm, '2025-02', '2025-07') / 1e6, 1) + ' triệu lên ~' + nf(avg(hcm, '2025-08', '2026-01') / 1e6, 1) + ' triệu (bình quân 6 tháng trước và sau 08/2025) và giữ mặt bằng mới; một bước nhảy kiểu này thường do đổi phạm vi thống kê chứ không phải tăng trưởng hữu cơ, nên chưa dùng làm tín hiệu cầu cho nhóm cảng khu vực TP.HCM. ' +
    'Điều kiện kiểm chứng: đối chiếu với chỉ tiêu và đơn vị gốc của nguồn, và với số cảng cùng kỳ từ nguồn khác. Cho tới lúc đó chỉ so sánh trong từng chuỗi, trên cùng một đoạn phạm vi.');
}

/* ---- cg-81: tháng mới nhất, MoM / YoY có điều kiện ---- */
{
  const t = document.getElementById('tbl-pa-latest');
  const why = {first: 'tháng đầu có số', missing: 'thiếu số', break: 'qua đứt gãy', zero: 'mẫu số 0', none: '—', open: 'tháng mở'};
  const cell = r => r.v != null ? pct(r.v) : '<span class="pa-na" title="' + (r.why === 'break' ? 'Khoảng so sánh chứa mốc đổi mức ' + mfull(r.at) + '; phạm vi có thể khác nhau' : why[r.why] || '') + '">—</span>';
  const rows = auth.filter(a => num(a.values[iLast])).sort((x, y) => y.values[iLast] - x.values[iLast]);
  const open = a => num(a.values[iOpen]) ? nf(a.values[iOpen], a.values[iOpen] % 1 ? 2 : 0) : '—';
  t.innerHTML = '<thead><tr><th>Cảng vụ</th><th>' + mfull(LAST) + '</th><th>So tháng trước</th><th>So cùng kỳ</th><th>' + mfull(OPEN) + ' (tháng mở)</th><th>Ghi chú</th></tr></thead><tbody>' +
    rows.map(a => {
      const m = mom(a, iLast, OPEN), y = yoy(a, iLast, OPEN, flags), fl = flags.filter(f => f.id === a.id).map(f => f.type === 'series_start' ? 'chuỗi bắt đầu ' + mfull(f.period) : 'đổi mức ' + mfull(f.period)).join('; ');
      return '<tr><td><b>' + short(a) + '</b></td><td class="num">' + nf(a.values[iLast], a.values[iLast] % 1 ? 2 : 0) + '</td><td class="num">' + cell(m) + '</td><td class="num">' + cell(y) + '</td><td class="num pa-open">' + open(a) + '</td><td>' + (fl || '') + '</td></tr>';
    }).join('') + '</tbody>';
  const host = t.closest('.tablewrap'), card = cardOf('tbl-pa-latest');
  sourceLine(host, 'Sắp theo giá trị tháng ' + mfull(LAST) + ', không phải xếp hạng chính thức');
  note(card, 'So tháng trước và so cùng kỳ chỉ tính khi hai kỳ đều có số, kỳ so sánh khác 0, hai kỳ là tháng đã đóng, và khoảng so sánh <b>không chứa mốc đổi mức</b> đã được nguồn nêu (Đồng Nai 07/2026, TP.HCM 08/2025) hay tháng đầu có số của chuỗi mới. Dấu "—" là chưa so sánh được, không phải bằng 0. Không có dòng tổng: chưa xác minh cùng chỉ tiêu, cùng đơn vị và không chồng lấn.');
  insight(card, 'Xếp theo độ lớn cho thấy TP.HCM và Hải Phòng đứng đầu cách xa phần còn lại, nhưng TP.HCM nằm trên mặt bằng mới từ 08/2025 nên so cùng kỳ tháng ' + mfull(LAST) + ' chỉ có nghĩa khi hai kỳ cùng phạm vi (cả hai nằm sau 08/2025, nên được tính). Đồng Nai không được tính so cùng kỳ vì khoảng so sánh đi qua mốc đổi mức 07/2026. Điều kiện kiểm chứng: có nguồn xác nhận phạm vi từng cảng vụ.');
}

/* ---- cg-80: ma trận độ phủ và cờ đứt gãy ---- */
{
  const host = document.getElementById('paMatrix'), card = cardOf('paMatrix');
  const flagAt = {}; flags.forEach(f => { (flagAt[f.id + '|' + f.period] = flagAt[f.id + '|' + f.period] || []).push(f); });
  const years = [...new Set(D.periods.map(p => p.slice(0, 4)))].map(y => [y, D.periods.filter(p => p.startsWith(y)).length]);
  let h = '<table class="pa-matrix" aria-label="Độ phủ dữ liệu theo cảng vụ và tháng"><thead><tr><th class="pa-name"></th>' + years.map(([y, n]) => '<th colspan="' + n + '" class="pa-year"><span class="pa-yt">' + y + '</span></th>').join('') + '<th class="pa-cnt"></th></tr><tr><th class="pa-name">Cảng vụ</th>' +
    D.periods.map(p => '<th class="pa-mo" title="' + mfull(p) + '">' + Number(p.slice(5)) + '</th>').join('') + '<th class="pa-cnt">Có số</th></tr></thead><tbody>';
  auth.forEach(a => {
    h += '<tr><th class="pa-name" scope="row">' + short(a) + '</th>' + D.periods.map((p, i) => {
      const v = a.values[i], f = flagAt[a.id + '|' + p], cls = ['pa-c', v == null ? 'pa-miss' : 'pa-ok', p === OPEN ? 'pa-open' : '', f ? 'pa-flag pa-flag-' + f[0].type : ''].filter(Boolean).join(' ');
      const label = short(a) + ' · ' + mfull(p) + ' · ' + (v == null ? 'không có số' : 'có số') + (p === OPEN ? ' · tháng mở' : '') + (f ? ' · ' + f.map(x => x.type === 'series_start' ? 'tháng đầu có số' : 'đổi mức').join(', ') : '');
      return '<td class="' + cls + '" title="' + label + '"><span class="pa-sr">' + (v == null ? 'thiếu' : 'có') + '</span></td>';
    }).join('') + '<td class="pa-cnt">' + a.values.filter(num).length + '/' + D.periods.length + '</td></tr>';
  });
  h += '</tbody></table>';
  const wrap = make('div', 'tablewrap pa-matrix-wrap'); wrap.dataset.noFold = ''; wrap.innerHTML = h; host.append(wrap);  // ma trận là chart, không gấp như bảng số
  legend(wrap, [['Có số', '#2938A8'], ['Không có số (null)', '#e6e9f1'], ['Tháng mở 12/2026', '#FFD45D'], ['Tháng đầu có số / đổi mức (cờ nguồn)', '#861C52']]);
  const ul = make('ul', 'pa-flags');
  flags.forEach(f => { const li = make('li'); li.innerHTML = '<b>' + short(byId[f.id]) + ' · ' + mfull(f.period) + ':</b> ' + f.note.replace(/&/g, '&amp;').replace(/</g, '&lt;'); ul.append(li); });
  const cov = D.coverage, tot = cov.reduce((s, c) => s + c.provided, 0), cells = cov.reduce((s, c) => s + c.total, 0);
  host.append(make('div', 'pa-summary', 'Độ phủ: ' + tot + '/' + cells + ' ô có số (' + (cells - tot) + ' null); ' + cov.filter(c => c.provided === c.total).length + '/' + cov.length + ' cảng vụ đủ chuỗi; khoảng trống giữa chuỗi: ' + (D.quality.internal_gaps.length ? D.quality.internal_gaps.map(g => g.id).join(', ') : 'không có') + '. Tháng ' + mfull(OPEN) + ': ' + auth.filter(a => num(a.values[iOpen])).length + '/' + auth.length + ' cảng vụ có số.'));
  host.append(ul);
  sourceLine(ul, 'Cờ lấy từ mục 7 của file nguồn; chưa xác định nguyên nhân');
  host.append(make('div', 'pa-scan', 'Quét tự động: ' + D.quality.mom_scan.hits.length + ' cặp tháng đã đóng liền nhau có |MoM| ≥ ' + (D.quality.mom_scan.threshold * 100) + '%. Phần lớn nằm ở tháng đầu của các chuỗi mới (Nghệ An, Thừa Thiên Huế, Quy Nhơn, Thái Bình) và ở bước nhảy TP.HCM 08/2025; các dao động còn lại nằm trong bảng JSON kèm theo, chỉ để kiểm tra, không điều chỉnh số.'));
  note(card, 'Ma trận chỉ thể hiện <b>có hay không có số</b>, không thể hiện độ lớn. Ô trống ở Thái Bình trước 10/2025 và ở Nghệ An, Thừa Thiên Huế, Quy Nhơn trước 07/2026 không có nghĩa cảng vụ không hoạt động. Bốn cảng vụ này ngắn hơn 37 tháng nên không dùng được cho so sánh cùng kỳ dài.');
  const full = cov.filter(c => c.provided === c.total).length;
  insight(card, 'Chuỗi đủ ' + D.periods.length + ' tháng (' + full + '/' + cov.length + ' cảng vụ) là nền an toàn để đọc xu hướng; ' + (cov.length - full) + ' cảng vụ còn lại ngắn hơn và chỉ nên dùng từ tháng thứ hai có số. Hai cờ đổi mức (TP.HCM 08/2025, Đồng Nai 07/2026) đều nằm ở cảng vụ phía Nam, nên mọi so sánh cùng kỳ chạy qua hai mốc này cần nguồn xác nhận phạm vi trước khi dùng làm tín hiệu ngành. Cho tới đó coi đây là điểm cần kiểm tra, chưa phải kết luận.');
}
})();
