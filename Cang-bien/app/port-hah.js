/* Cảng › Bức tranh ngành › Cước & vận tải biển › 3.4 HAH: Fleet & Charter Tracker (04/12/2026, thay bảng Trước – Sau – Ý nghĩa).
   Thẻ: cg-16 (số tóm tắt + Gantt lịch đầu tư và bàn giao tàu mới) · cg-76 (công suất đội tàu: Gross / quy đổi lợi ích HAH)
   · cg-77 (giá thuê tàu container thị phần, USD/ngày) · cg-78 (Gantt hợp đồng cho thuê từng tàu).
   Dữ liệu: window.PORT_HAH (data/port-hah.js, dựng bởi scripts/build_port_hah.py từ data/port/hah/*.json). Không số tự tạo:
   trường chưa có dữ liệu thì ẩn; chỉ vẽ thanh thời gian khi có đủ ngày; chỉ có năm thì vẽ vùng nét đứt; không lấy giá thuê trung bình gán cho từng tàu.
   Equity-equivalent TEU = Σ TEU từng tàu × tỷ lệ lợi ích kinh tế HAH (chỉ tiêu phân tích, không phải công suất hợp nhất). */
(() => {
'use strict';
const D = window.PORT_HAH;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const B = {g1: $('[data-block-id="cg-16"]'), gr: $('[data-block-id="cg-76"]'), rt: $('[data-block-id="cg-77"]'), g2: $('[data-block-id="cg-78"]')};
if (!D || !B.g1) return;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '';
const TODAY = new Date(), TM = TODAY.getFullYear() * 12 + TODAY.getMonth() + (TODAY.getDate() - 1) / 30.4;
const C = {direct: '#4B2A7B', BCC: '#388B91', green_shipping: '#B8A15A', unknown: '#9AA3B2', ink: '#1E293B', mut: '#64748B', line: '#E2E8F0'};
const INV = {direct: 'HAH đầu tư trực tiếp', BCC: 'Hợp tác kinh doanh (BCC)', green_shipping: 'Hải An Green Shipping Lines', unknown: 'Chưa xác định hình thức đầu tư'};
const OWN = {owned: 'direct', bareboat: 'direct', direct: 'direct', BCC: 'BCC', green_shipping: 'green_shipping', associate: 'green_shipping'};

/* ---------- ngày ---------- */
// "YYYY" → cả năm, "YYYY-MM" → cả tháng, "YYYY-MM-DD" → ngày. edge: 's' đầu kỳ, 'e' cuối kỳ. Trả số tháng (thập phân) từ năm 0.
function mo(str, edge = 's') {
  const m = String(str || '').match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/); if (!m) return null;
  const y = +m[1];
  if (!m[2]) return y * 12 + (edge === 'e' ? 12 : 0);
  const k = y * 12 + (+m[2] - 1);
  if (!m[3]) return k + (edge === 'e' ? 1 : 0);
  return k + (+m[3] - 1) / 30.4;
}
const prec = str => !str ? null : /^\d{4}$/.test(str) ? 'year' : /^\d{4}-\d{2}$/.test(str) ? 'month' : 'day';
const fmtD = str => { const m = String(str || '').match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/); return !m ? '' : m[3] ? `${m[3]}/${m[2]}/${m[1]}` : m[2] ? `${m[2]}/${m[1]}` : m[1]; };
const daysTo = str => { const e = mo(str, 'e'); return e == null ? null : Math.round((e - TM) * 30.4); };
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
const SN = [[/mpc-?(container|capital)/, 'MPC Container Ships'], [/loadstar/, 'The Loadstar'], [/kbsec|kbsv/, 'KBSV'], [/elibook/, 'Elibook'], [/baophapluat/, 'Báo Pháp Luật'], [/baodautu/, 'Báo Đầu tư'], [/24hmoney/, '24hMoney'], [/thuonghieucongluan/, 'Thương hiệu & Công luận'], [/tapchicongthuong/, 'Tạp chí Công Thương'], [/acbs/, 'ACBS'], [/tcbs|edocs\/22812|vietstock.*HAH/i, 'TCBS'], [/vdsc/, 'Rồng Việt'], [/haiants|haian/, 'Hải An'], [/fpts|cafef/, 'FPTS'], [/linerlytica/, 'Linerlytica'], [/harperpetersen/, 'Harper Petersen'],
  [/vhbs|contex/, 'New ConTex'], [/shinhan/, 'Shinhan'], [/mekongasean/, 'MekongAsean'], [/vietstock/, 'Vietstock'], [/vneconomy/, 'VnEconomy'], [/cafef/, 'CafeF'], [/hsx|hnx/, 'Công bố thông tin'], [/marinetraffic/, 'MarineTraffic'], [/vesselfinder/, 'VesselFinder'], [/equasis/, 'Equasis']];
const srcName = u => (SN.find(([r]) => r.test(u || '')) || [0, hostOf(u).replace(/\.(com|vn|org|net)(\.vn)?$/, '')])[1];
function srcLine(urls) {
  const seen = new Map(); urls.filter(Boolean).forEach(u => { const n = srcName(u); if (n && !seen.has(n)) seen.set(n, u); });
  const a = [...seen].slice(0, 6).map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`);
  return a.length ? `<div class="source-note">Nguồn: ${a.join(' · ')}</div>` : '';
}

/* ---------- dữ liệu dẫn xuất ---------- */
const fleet = D.fleet || [], NB = D.newbuilds || [], CT = D.contracts || [], RATES = D.rates || [], vById = new Map(fleet.map(v => [v.vessel_id, v]));
const invOf = n => n.investment_type && INV[n.investment_type] ? n.investment_type : 'unknown';
const nbSorted = NB.slice().sort((a, b) => (mo(a.expected_delivery_date, 'e') - (prec(a.expected_delivery_date) === 'year' ? 6 : 0)) - (mo(b.expected_delivery_date, 'e') - (prec(b.expected_delivery_date) === 'year' ? 6 : 0)));
const existing = fleet.filter(v => v.fleet_status !== 'sold' && v.fleet_status !== 'disposed' && fin(v.capacity_teu));
const HIST = (D.history || []).filter(h => fin(h.year) && fin(h.teu)).sort((a, b) => a.year - b.year);
const isDerived = h => /^(TÍNH LẠI|Derived|Cộng derived)/i.test(h.note || '');
// Số tổng công bố mới nhất (website, báo cáo thường niên) làm gốc; không có thì cộng từng tàu.
const pubLast = HIST.filter(h => !isDerived(h)).at(-1);
const sumTeu = existing.reduce((s, v) => s + v.capacity_teu, 0);
const existTeu = pubLast && pubLast.year === TODAY.getFullYear() ? pubLast.teu : sumTeu;
const existShips = pubLast && pubLast.year === TODAY.getFullYear() && fin(pubLast.ships) ? pubLast.ships : existing.length;
const greenTeu = existing.filter(v => v.ownership_type === 'green_shipping').reduce((s, v) => s + v.capacity_teu, 0);
const nbTeu = NB.reduce((s, n) => s + (fin(n.capacity_teu) ? n.capacity_teu : 0), 0);
const yearOf = s => +(String(s || '').slice(0, 4)) || null;

/* ---------- tooltip ---------- */
let tip;
function showTip(e, html) {
  if (!html) return; tip = tip || Object.assign(document.createElement('div'), {className: 'hh-tip'}); if (!tip.isConnected) document.body.append(tip);
  tip.innerHTML = html; tip.hidden = false;
  const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8), y = e.clientY + 18 + tip.offsetHeight > innerHeight ? e.clientY - tip.offsetHeight - 12 : e.clientY + 18;
  tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, y) + 'px';
}
const hideTip = () => { if (tip) tip.hidden = true; };
const tr = (k, v) => v === '' || v == null || v === false ? '' : `<div class="hh-tr"><span>${esc(k)}</span><b>${v}</b></div>`;
function bindTips(root) {
  root.addEventListener('pointermove', e => { const t = e.target.closest('[data-tip]'); if (t) showTip(e, t.dataset.tip); else hideTip(); });
  root.addEventListener('pointerleave', hideTip);
}

/* ---------- Gantt dùng chung ---------- */
const ZOOM = {y: ['Năm', null], q: ['Quý', 26], m: ['Tháng', 46]};
function gantt(el, cfg, st) {
  const [y0, y1] = cfg.years, M0 = y0 * 12, months = (y1 - y0 + 1) * 12, leftW = cfg.cols.reduce((s, c) => s + c.w, 0);
  const W = Math.max(320, el.clientWidth || 900), fit = Math.max(10, (W - leftW - 4) / months);
  const ppm = st.zoom === 'y' ? fit : ZOOM[st.zoom][1], trackW = Math.round(ppm * months);
  const X = m => (m - M0) * ppm;
  let hd1 = '', hd2 = '', hd3 = '';
  for (let y = y0; y <= y1; y++) { hd1 += `<div class="hh-yr" style="width:${12 * ppm}px">${y}</div>`; for (let q = 0; q < 4; q++) hd2 += `<div class="hh-q" style="width:${3 * ppm}px">${ppm >= 9 ? 'Q' + (q + 1) : ''}</div>`; }
  if (st.zoom === 'm') for (let i = 0; i < months; i++) hd3 += `<div class="hh-mo" style="width:${ppm}px">${i % 12 + 1}</div>`;
  const headL = cfg.cols.map(c => `<div class="hh-c" style="width:${c.w}px${c.right ? ';text-align:right' : ''}">${esc(c.h)}</div>`).join('');
  const rows = cfg.rows.map(r => `<div class="hh-r${r.cls ? ' ' + r.cls : ''}" data-id="${esc(r.id)}"><div class="hh-l" style="width:${leftW}px">${r.cells.map((h, i) => `<div class="hh-c${cfg.cols[i].cls ? ' ' + cfg.cols[i].cls : ''}" style="width:${cfg.cols[i].w}px${cfg.cols[i].right ? ';text-align:right' : ''}">${h}</div>`).join('')}</div>
      <div class="hh-t" style="width:${trackW}px">${(r.items || []).map(it => item(it, X, ppm)).join('')}</div></div>`).join('');
  const tx = X(TM);
  el.innerHTML = `<div class="hh-sc"><div class="hh-in" style="width:${leftW + trackW}px;--q:${3 * ppm}px;--y:${12 * ppm}px">
      <div class="hh-hd"><div class="hh-l" style="width:${leftW}px">${headL}</div><div class="hh-t hh-ht" style="width:${trackW}px"><div class="hh-h1">${hd1}</div><div class="hh-h2">${hd2}</div>${hd3 ? `<div class="hh-h3">${hd3}</div>` : ''}</div></div>
      <div class="hh-rows">${rows}</div>${tx >= 0 && tx <= trackW ? `<div class="hh-today" style="left:${leftW + tx}px"><span>Hôm nay</span></div>` : ''}</div></div>`;
  const sc = $('.hh-sc', el); st.sc = sc; st.todayX = leftW + tx; st.leftW = leftW;
  if (st.zoom !== 'y' && !st.scrolled) { st.scrolled = true; sc.scrollLeft = Math.max(0, st.todayX - leftW - (sc.clientWidth - leftW) * 0.3); }
  else if (st.keep != null) sc.scrollLeft = st.keep;
  sc.addEventListener('scroll', () => { st.keep = sc.scrollLeft; });
  bindTips(sc);
}
function item(it, X, ppm) {
  const tip = it.tip ? ` data-tip="${esc(it.tip)}"` : '';
  if (it.type === 'bar') { const x = X(it.s), w = Math.max(3, X(it.e) - x); return `<div class="hh-bar ${it.cls || ''}${it.dashed ? ' dashed' : ''}" style="left:${x}px;width:${w}px;--c:${it.c}"${tip}>${w > 70 && it.label ? `<span>${esc(it.label)}</span>` : ''}</div>`; }
  if (it.type === 'band') { const x = X(it.s), w = X(it.e) - x; return `<div class="hh-band" style="left:${x}px;width:${w}px;--c:${it.c}"${tip}></div>`; }
  if (it.type === 'seg') { const x = X(it.s), w = X(it.e) - x; return `<div class="hh-seg" style="left:${x}px;width:${w}px;--c:${it.c}"></div>`; }
  if (it.type === 'dot') return `<div class="hh-dot" style="left:${X(it.d)}px;--c:${it.c}"${tip}></div>`;
  if (it.type === 'dia') return `<div class="hh-dia ${it.cls || ''}" style="left:${X(it.d)}px;--c:${it.c}"${tip}></div>`;
  return '';
}
function controls(root, st, redraw, extra = '') {
  return `<div class="hh-ctl">${extra}<span class="hh-sp"></span><span class="hh-zb" role="group" aria-label="Thu phóng">${Object.entries(ZOOM).map(([k, [t]]) => `<button type="button" data-z="${k}" class="${st.zoom === k ? 'on' : ''}">${t}</button>`).join('')}<button type="button" data-zr="today">Hôm nay</button><button type="button" data-zr="reset">Đặt lại</button></span></div>`;
}
function wireCtl(card, st, redraw) {
  card.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.z) { st.zoom = b.dataset.z; st.scrolled = false; st.keep = null; redraw(); }
    else if (b.dataset.zr === 'today') { if (st.sc) st.sc.scrollTo({left: Math.max(0, st.todayX - st.leftW - (st.sc.clientWidth - st.leftW) * 0.3), behavior: 'smooth'}); }
    else if (b.dataset.zr === 'reset') { st.zoom = 'y'; st.scrolled = false; st.keep = null; redraw(); } });
}

/* ---------- 01 Gantt lịch bàn giao tàu mới ---------- */
const S1 = {zoom: 'y'};
function g1Rows() {
  return nbSorted.map(n => {
    const inv = invOf(n), c = C[inv], eP = n.date_precision || prec(n.expected_delivery_date), alias = n.spec_alias && n.spec_alias !== n.vessel_id ? n.spec_alias : '', name = alias || n.vessel_id;
    const st = n.project_status, hollow = !st || st === 'planned', delayed = st === 'delayed', done = st === 'delivered';
    const del = done && n.actual_delivery_date ? n.actual_delivery_date : n.expected_delivery_date;
    const hist = (n.delivery_history || []).filter(h => h.expected_delivery && !String(h.expected_delivery).startsWith(n.expected_delivery_date)).slice(0, 2);
    const cv = n.contract_value != null ? (n.currency === 'USD' && n.contract_value < 1e4 ? nf(n.contract_value, 1) + ' triệu USD' : nf(n.contract_value) + (n.currency ? ' ' + n.currency : '')) : '';
    const tip = [`<div class="hh-th">${esc(name)}</div>`, tr('Mã thân tàu', alias ? esc(n.vessel_id) : ''),
      tr('Nhà máy đóng tàu', esc(n.shipyard || '')), tr('Công suất', fin(n.capacity_teu) ? nf(n.capacity_teu) + ' TEU' + (fin(n.design_teu) && n.design_teu !== n.capacity_teu ? ` (thiết kế ${nf(n.design_teu)})` : '') : ''),
      tr('Giá trị hợp đồng', esc(cv)), tr('Lợi ích kinh tế HAH', fin(n.economic_interest_pct) ? nf(n.economic_interest_pct) + '%' : ''),
      tr('Hình thức đầu tư', inv === 'unknown' ? '' : esc(INV[inv])), tr('Tiến độ thanh toán', esc(n.payment_progress || '')),
      tr('Ký hợp đồng', esc(fmtD(n.contract_date))), tr('Khởi công', esc(fmtD(n.construction_start))), tr('Đặt ky', esc(fmtD(n.keel_laying_date))), tr('Hạ thủy', esc(fmtD(n.launching_date))),
      tr('Bàn giao dự kiến', esc(fmtD(n.expected_delivery_date)) + (eP === 'year' ? ' (chỉ rõ năm)' : '')), tr('Bàn giao thực tế', esc(fmtD(n.actual_delivery_date))),
      hist.length ? tr('Nguồn khác ghi', hist.map(h => `${esc(h.expected_delivery)} (${esc(srcName(h.source_url))})`).join('; ')) : '',
      n.source_url ? tr('Nguồn', esc(srcName(n.source_url)) + (n.publication_date ? ' · ' + esc(fmtD(n.publication_date)) : '')) : ''].join('');
    const items = []; const pts = [['contract_date', 'Ký hợp đồng'], ['construction_start', 'Khởi công'], ['keel_laying_date', 'Đặt ky'], ['launching_date', 'Hạ thủy']].filter(([k]) => n[k] && prec(n[k]) !== 'year');
    if (pts.length) { items.push({type: 'seg', s: mo(n[pts[0][0]]), e: mo(del, 's'), c}); pts.forEach(([k, l]) => items.push({type: 'dot', d: mo(n[k]), c, tip: `<div class="hh-th">${esc(l)}</div>${tr('Ngày', esc(fmtD(n[k])))}`})); }
    if (eP === 'year') items.push({type: 'band', s: mo(del, 's'), e: mo(del, 'e'), c, tip});
    else items.push({type: 'dia', d: eP === 'day' ? mo(del, 's') : mo(del, 's') + 0.5, c, cls: (hollow ? 'hollow ' : '') + (delayed ? 'delayed ' : '') + (done ? 'done' : ''), tip});
    return {id: n.vessel_id, cells: [`<b>${esc(name)}</b>`, fin(n.capacity_teu) ? nf(n.capacity_teu) : '', fin(n.economic_interest_pct) ? nf(n.economic_interest_pct) + '%' : ''], items};
  });
}
function legendInv() { const used = [...new Set(NB.map(invOf))]; return `<div class="hh-lg">${used.map(k => `<span><i style="background:${C[k]}"></i>${INV[k]}</span>`).join('')}<span><i class="dia hollow"></i>Kế hoạch</span><span><i class="dash"></i>Chỉ rõ năm bàn giao</span></div>`; }
function drawG1() {
  const card = B.g1;
  if (!card.dataset.ready) {
    card.dataset.ready = 1;
    const stats = [existShips ? [nf(existShips), 'tàu hiện hữu' + (greenTeu ? ' (gồm tàu Hải An Green)' : '')] : null, existTeu ? [nf(existTeu), 'TEU hiện hữu'] : null, NB.length ? [nf(NB.length), 'tàu đóng mới'] : null, nbTeu ? ['+' + nf(nbTeu), 'TEU đóng mới (danh nghĩa)'] : null].filter(Boolean);
    card.innerHTML = `<div class="chart-title">Đội tàu và thị trường cho thuê tàu HAH</div>
      <div class="hh-stats">${stats.map(([v, l]) => `<span><b>${v}</b> ${l}</span>`).join('<i></i>')}</div>
      <div class="hh-h"><span>01</span>Lịch đầu tư và bàn giao tàu mới</div>${controls(card, S1, drawG1)}<div class="hh-g1"></div>${legendInv()}
      ${srcLine([...NB.map(n => n.source_url), ...fleet.map(v => v.source_url)])}`;
    wireCtl(card, S1, drawG1);
    window.addEventListener('resize', () => { clearTimeout(drawG1.t); drawG1.t = setTimeout(drawG1, 150); });
  }
  const cfg = {years: [2026, 2030], cols: [{h: 'Tàu / mã thân tàu', w: 160}, {h: 'TEU', w: 62, right: 1}, {h: 'Lợi ích HAH', w: 84, right: 1}], rows: g1Rows()};
  gantt($('.hh-g1', card), cfg, S1);
  $$('[data-z]', card).forEach(b => b.classList.toggle('on', b.dataset.z === S1.zoom));
}

/* ---------- 02 công suất đội tàu ---------- */
const SG = {mode: 'gross'};
function growthData() {
  const yrs = [...new Set(NB.filter(n => fin(n.capacity_teu) && yearOf(n.expected_delivery_date)).map(n => yearOf(n.expected_delivery_date)))].sort();
  if (!existTeu || !yrs.length) return null;
  const base = TODAY.getFullYear(); let cum = 0, cumEq = 0;
  const cols = HIST.filter(h => h.year < base).map(h => ({y: h.year, label: String(h.year), exist: h.teu, add: 0, addY: 0, eq: 0, eqY: 0, n: 0, forecast: false, hist: true, derived: isDerived(h), ships: h.ships}));
  cols.push({y: base, label: String(base), exist: existTeu, add: 0, addY: 0, eq: 0, eqY: 0, n: 0, forecast: false, ships: existShips, green: greenTeu});
  yrs.forEach(y => { const ns = NB.filter(n => yearOf(n.expected_delivery_date) === y && fin(n.capacity_teu)), add = ns.reduce((s, n) => s + n.capacity_teu, 0);
    const known = ns.every(n => fin(n.economic_interest_pct)), eq = ns.reduce((s, n) => s + n.capacity_teu * (fin(n.economic_interest_pct) ? n.economic_interest_pct : 0) / 100, 0);
    cum += add; cumEq += eq; cols.push({y, label: y + 'F', exist: existTeu, add: cum, addY: add, eq: cumEq, eqY: eq, n: ns.length, forecast: true, eqKnown: known}); });
  const fullEq = existing.length && existing.every(v => fin(v.economic_interest_pct));
  const existEq = fullEq ? existing.reduce((s, v) => s + v.capacity_teu * v.economic_interest_pct / 100, 0) : null;
  return {cols, fullEq, existEq};
}
function drawGrowth() {
  const card = B.gr, g = growthData(); if (!g) { card.hidden = true; return; } card.hidden = false;
  const eqMode = SG.mode === 'eq';
  if (!card.dataset.ready) { card.dataset.ready = 1;
    card.innerHTML = `<div class="chart-title">Tăng trưởng công suất đội tàu container</div><div class="chart-sub" data-sub></div>
      <div class="hh-ctl"><span class="hh-zb" role="group"><button type="button" data-m="gross" class="on">Gross TEU</button><button type="button" data-m="eq">Quy đổi lợi ích HAH</button></span></div><div class="hh-ch"></div>
      <div class="hh-lg"><span><i style="background:#315B91"></i>Hiện hữu (số công bố)</span>${HIST.some(isDerived) ? '<span><i style="background:#8FA9C8"></i>Tính lại từ mốc mua tàu</span>' : ''}<span><i class="hatch"></i>Bổ sung dự kiến</span></div>${srcLine(NB.map(n => n.source_url))}`;
    card.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { SG.mode = b.dataset.m; $$('[data-m]', card).forEach(x => x.classList.toggle('on', x === b)); drawGrowth(); } });
    bindTips(card);
  }
  const first = g.cols.find(c => !c.hist), last = g.cols.at(-1), W = 520, H = 250, L = 46, R = 12, T = 22, Bt = 30, ph = H - T - Bt;
  if (eqMode) g.cols = g.cols.filter(c => !c.hist);  // chuỗi lịch sử chỉ có TEU danh nghĩa, không có lợi ích kinh tế từng năm
  const vals = g.cols.map(c => eqMode ? (g.fullEq ? g.existEq * 1 + c.eq : c.eq) : c.exist + c.add), mx = Math.max(...vals, 1) * 1.1, Y = v => T + ph - v / mx * ph, bw = Math.min(70, (W - L - R) / g.cols.length * 0.6);
  const raw = mx / 4, mag = Math.pow(10, Math.floor(Math.log10(raw))), nice = (raw / mag <= 1 ? 1 : raw / mag <= 2 ? 2 : raw / mag <= 2.5 ? 2.5 : raw / mag <= 5 ? 5 : 10) * mag, tk = []; for (let v = 0; v <= mx; v += nice) tk.push(v);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Công suất đội tàu theo năm"><defs><pattern id="hh-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><line x1="0" y1="0" x2="0" y2="6" stroke="#4B2A7B" stroke-width="2.6"/></pattern></defs>`;
  tk.forEach(v => { s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="hh-gl"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" class="hh-ax">${nf(v)}</text>`; });
  g.cols.forEach((c, i) => {
    const x = L + (W - L - R) / g.cols.length * (i + 0.5) - bw / 2;
    const exV = eqMode ? (g.fullEq ? g.existEq : 0) : c.exist, adV = eqMode ? c.eq : c.add, total = exV + adV;
    const tipH = `<div class="hh-th">${esc(c.label)}${c.hist ? (c.derived ? ' · tính lại từ mốc mua tàu' : ' · số công bố') : ''}</div>${c.ships ? tr('Số tàu', nf(c.ships) + (c.green ? ` (gồm ${nf(c.green)} TEU tàu Hải An Green, HAH 40%)` : '')) : ''}${tr('Công suất hiện hữu', eqMode && !g.fullEq ? '' : nf(Math.round(exV)) + ' TEU')}${c.forecast ? tr('Tàu nhận mới trong năm', nf(c.n) + ' tàu') + tr('TEU bổ sung trong năm (gross)', nf(c.addY)) + (eqMode || c.eqKnown ? tr('TEU bổ sung quy đổi lợi ích HAH', nf(Math.round(c.eqY))) : '') + tr('Tổng bổ sung lũy kế', nf(Math.round(adV)) + ' TEU') : ''}${tr(eqMode ? 'Tổng quy đổi' : 'Tổng cuối kỳ', nf(Math.round(total)) + ' TEU')}${c.forecast && !eqMode ? tr('Tăng so với hiện hữu', '+' + nf(c.add / c.exist * 100, 1) + '%') : ''}`;
    s += `<g data-tip="${esc(tipH)}">`;
    if (exV) s += `<rect x="${x}" y="${Y(exV)}" width="${bw}" height="${Math.max(0, Y(0) - Y(exV))}" fill="${c.derived ? '#8FA9C8' : '#315B91'}"/>`;
    if (adV) s += `<rect x="${x}" y="${Y(exV + adV)}" width="${bw}" height="${Math.max(0, Y(exV) - Y(exV + adV))}" fill="url(#hh-hatch)" stroke="#4B2A7B" stroke-width="1" stroke-dasharray="3 2"/>`;
    s += `<text x="${x + bw / 2}" y="${Y(total) - 6}" text-anchor="middle" class="hh-vl">${nf(Math.round(total))}</text><text x="${x + bw / 2}" y="${H - 10}" text-anchor="middle" class="hh-ax">${esc(c.label)}</text><rect x="${x - 6}" y="${T}" width="${bw + 12}" height="${ph + Bt}" fill="transparent"/></g>`; });
  $('.hh-ch', card).innerHTML = s + '</svg>';
  const growth = last.add / first.exist * 100;
  $('[data-sub]', card).textContent = eqMode ? (g.fullEq ? 'TEU quy đổi theo tỷ lệ lợi ích kinh tế HAH, toàn đội tàu' : 'TEU quy đổi lợi ích HAH, chỉ phần tàu mới; chưa đủ dữ liệu sở hữu của đội tàu hiện hữu')
    : `TEU danh nghĩa (gross); bổ sung ${nf(last.add)} TEU, +${nf(growth, 1)}% so với hiện hữu, chưa trừ tàu thanh lý. Từ 2026 gồm 3 tàu Hải An Green (HAH 40%)`;
  $$('[data-m="eq"]', card).forEach(b => b.hidden = !NB.some(n => fin(n.economic_interest_pct)));
}

/* ---------- 03 giá thuê thị trường ---------- */
const GRP = [['g1', '1.000–1.100 TEU', 900, 1150], ['g2', '1.700 TEU', 1500, 1900], ['g3', '2.500 TEU', 2200, 2700], ['g4', '2.800–3.000 TEU', 2701, 3200], ['g5', '3.500 TEU', 3300, 3800], ['g6', '4.250 TEU', 4000, 4500], ['g7', '7.000 TEU trở lên', 6500, 1e9]];
const GCOL = {g1: '#94A3B8', g2: '#315B91', g3: '#388B91', g4: '#527D72', g5: '#4B2A7B', g6: '#B8A15A', g7: '#C2410C'};
const grpOf = teu => (GRP.find(([, , a, b]) => teu >= a && teu <= b) || [])[0];
const SR = {off: new Set(), yoy: false};
const rateRows = () => RATES.filter(r => r.unit === 'USD/day' && fin(r.market_rate) && mo(r.date) != null && grpOf(r.vessel_size_teu));
function drawRates() {
  const card = B.rt, rows = rateRows(); if (!rows.length) { card.hidden = true; return; } card.hidden = false;
  // Mỗi nguồn là một chuỗi riêng: chỉ nối đường giữa các điểm cùng nguồn (khác nguồn, khác kỳ hạn thì chỉ đặt điểm, không nối).
  const famOf = r => /Clarksons/.test(r.source) ? 'clk' : /MPC/.test(r.source) ? 'mpc' : /HARPEX/.test(r.source) ? 'hp' : /ConTex/.test(r.source) ? 'vhbs' : /Linerlytica/.test(r.source) ? 'lin' : 'oth';
  const by = {}; rows.forEach(r => (by[grpOf(r.vessel_size_teu)] = by[grpOf(r.vessel_size_teu)] || []).push({m: mo(r.date), d: r.date, v: r.market_rate, r, fam: famOf(r)}));
  Object.values(by).forEach(a => a.sort((p, q) => p.m - q.m));
  const gs = GRP.filter(([k]) => by[k]);
  const hah = gs.map(([k]) => k);
  if (!card.dataset.ready) { card.dataset.ready = 1;
    card.innerHTML = `<div class="chart-title">Giá thuê tàu container theo kích cỡ (time charter)</div><div class="chart-sub" data-sub>USD/ngày</div>
      <div class="hh-ctl"><span class="hh-chips"></span><span class="hh-sp"></span><span class="hh-zb"><button type="button" data-y="0" class="on">Giá tuyệt đối</button><button type="button" data-y="1">So cùng kỳ</button></span></div><div class="hh-ch"></div>${srcLine(rows.map(r => r.source_url))}`;
    card.addEventListener('click', e => { const g = e.target.closest('[data-g]'), y = e.target.closest('[data-y]');
      if (g) { SR.off.has(g.dataset.g) ? SR.off.delete(g.dataset.g) : SR.off.add(g.dataset.g); drawRates(); } else if (y) { SR.yoy = y.dataset.y === '1'; $$('[data-y]', card).forEach(x => x.classList.toggle('on', x === y)); drawRates(); } });
    bindTips(card); }
  $('.hh-chips', card).innerHTML = gs.map(([k, n]) => `<button type="button" data-g="${k}" class="hh-chip${SR.off.has(k) ? '' : ' on'}" style="--c:${GCOL[k]}">${n}</button>`).join('');
  const hasYoy = gs.some(([k]) => by[k].some(p => by[k].some(q => q.fam === p.fam && Math.abs(q.m - (p.m - 12)) < 0.8)));
  $$('[data-y="1"]', card).forEach(b => { b.hidden = !hasYoy; }); if (!hasYoy) SR.yoy = false;
  const series = gs.filter(([k]) => !SR.off.has(k)).map(([k, n]) => ({k, n, pts: by[k].map(p => { if (!SR.yoy) return {m: p.m, v: p.v, d: p.d, fam: p.fam, r: p.r}; const prev = by[k].find(q => q.fam === p.fam && Math.abs(q.m - (p.m - 12)) < 0.8); return prev ? {m: p.m, v: (p.v / prev.v - 1) * 100, d: p.d, fam: p.fam, r: p.r} : null; }).filter(Boolean)}));
  const all = series.flatMap(s => s.pts); if (!all.length) { $('.hh-ch', card).innerHTML = ''; return; }
  const W = 520, H = 250, L = 52, R = 12, T = 12, Bt = 28, ph = H - T - Bt, x0 = Math.min(...all.map(p => p.m)), x1 = Math.max(...all.map(p => p.m), x0 + 1);
  const lo = SR.yoy ? Math.min(0, ...all.map(p => p.v)) : 0, hi = Math.max(...all.map(p => p.v)) * 1.08, X = m => L + (m - x0) / (x1 - x0) * (W - L - R), Y = v => T + ph - (v - lo) / (hi - lo || 1) * ph;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Giá thuê tàu container">`;
  for (let i = 0; i <= 4; i++) { const v = lo + (hi - lo) / 4 * i; s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="hh-gl"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" class="hh-ax">${SR.yoy ? nf(v, 0) + '%' : nf(Math.round(v / 100) * 100)}</text>`; }
  for (let y = Math.ceil(x0 / 12); y <= x1 / 12; y++) s += `<text x="${X(y * 12)}" y="${H - 8}" text-anchor="middle" class="hh-ax">${y}</text>`;
  series.forEach(se => { [...new Set(se.pts.map(p => p.fam))].forEach(f => { const a = se.pts.filter(p => p.fam === f).sort((p, q) => p.m - q.m);
      if (a.length > 1) s += `<path d="M${a.map(p => X(p.m).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('L')}" fill="none" stroke="${GCOL[se.k]}" stroke-width="2" stroke-linejoin="round"/>`; });
    se.pts.forEach(p => { const src = p.r ? `${srcName(p.r.source_url) || p.r.source}${p.r.charter_duration ? ' · kỳ hạn ' + esc(p.r.charter_duration) : ''}` : '';
      s += `<circle cx="${X(p.m)}" cy="${Y(p.v)}" r="3.5" fill="${GCOL[se.k]}" stroke="#fff" stroke-width="1"/><circle cx="${X(p.m)}" cy="${Y(p.v)}" r="8" fill="transparent" data-tip="${esc(`<div class="hh-th">${se.n}${p.r && p.r.vessel_size_teu ? ' · tàu ' + nf(p.r.vessel_size_teu) + ' TEU' : ''}</div>${tr(fmtD(p.d), SR.yoy ? (p.v > 0 ? '+' : '') + nf(p.v, 1) + '%' : nf(p.v) + ' USD/ngày')}${tr('Nguồn', src)}`)}"/>`; }); });
  if (!SR.yoy) CT.filter(c => fin(c.charter_rate_usd_day) && c.start_date && grpOf(c.capacity_teu || (vById.get(c.vessel_id) || {}).capacity_teu)).forEach(c => {
    const k = grpOf(c.capacity_teu || vById.get(c.vessel_id).capacity_teu); if (SR.off.has(k) || !by[k]) return; const m = mo(c.start_date); if (m < x0 || m > x1) return;
    const near = by[k].reduce((b, p) => Math.abs(p.m - m) < Math.abs((b || {m: 1e9}).m - m) ? p : b, null), ok = near && Math.abs(near.m - m) <= 1.6, diff = ok ? (c.charter_rate_usd_day / near.v - 1) * 100 : null;
    s += `<rect x="${X(m) - 4.5}" y="${Y(c.charter_rate_usd_day) - 4.5}" width="9" height="9" transform="rotate(45 ${X(m)} ${Y(c.charter_rate_usd_day)})" fill="#fff" stroke="${GCOL[k]}" stroke-width="2" data-tip="${esc(`<div class="hh-th">${esc(c.vessel_id)} · hợp đồng ${esc(fmtD(c.start_date))}</div>${tr('Giá thuê hợp đồng', nf(c.charter_rate_usd_day) + ' USD/ngày')}${ok ? tr('Giá thị trường cùng nhóm', nf(near.v) + ' USD/ngày (' + fmtD(near.d) + ')') + tr('Chênh lệch', (diff > 0 ? '+' : '') + nf(diff, 1) + '%') : ''}`)}"/>`; });
  $('.hh-ch', card).innerHTML = s + '</svg>';
  $('[data-sub]', card).innerHTML = SR.yoy ? 'Thay đổi so với cùng kỳ năm trước, %' : 'USD/ngày' + (CT.some(c => fin(c.charter_rate_usd_day)) ? ' · <span class="hh-mk"></span> giá hợp đồng HAH tại thời điểm ký' : '');
}

/* ---------- 04 Gantt hợp đồng cho thuê ---------- */
const S2 = {zoom: 'y', f: 'all'};
const FILT = [['all', 'Tất cả tàu'], ['out', 'Tàu đang cho thuê'], ['self', 'Tàu tự khai thác'], ['e3', 'Hết hạn trong 3 tháng'], ['e6', 'Hết hạn trong 6 tháng'], ['dir', 'Đầu tư trực tiếp'], ['bcc', 'BCC và liên kết']];
function cState(c) {
  const s = mo(c.start_date, 's'), e = mo(c.end_date, 'e');
  if (s == null || e == null) return 'none';
  if (c.contract_status === 'unverified' || c.data_status === 'unverified') return 'unv';
  if (e < TM) return 'ended';
  const left = (e - TM) * 30.4;
  if (c.renewal_status === 'renewed' && s <= TM) return 'new';
  if (left <= 90) return 'r90'; if (left <= 180) return 'r180';
  return s > TM ? 'future' : 'active';
}
const CC = {active: '#4B2A7B', future: '#6D5A92', ended: '#B5BCC8', r180: '#D9822B', r90: '#B4525B', new: '#388B91', unv: '#9AA3B2'};
const CL = {active: 'Đang hiệu lực', future: 'Sắp hiệu lực', ended: 'Đã kết thúc', r180: 'Hết hạn trong 180 ngày', r90: 'Hết hạn trong 90 ngày', new: 'Mới tái ký', unv: 'Chưa xác minh thời gian'};
function vesselRows() {
  const ids = [...new Set([...CT.map(c => c.vessel_id), ...fleet.filter(v => v.operation_type === 'self_operated').map(v => v.vessel_id)])];
  return ids.map(id => { const v = vById.get(id) || {}, cs = CT.filter(c => c.vessel_id === id).sort((a, b) => (mo(a.start_date) ?? 1e9) - (mo(b.start_date) ?? 1e9));
    const cur = cs.filter(c => ['active', 'r90', 'r180', 'new'].includes(cState(c))).pop() || cs.filter(c => cState(c) === 'future')[0] || cs.at(-1);
    const nextEnd = cs.map(c => ({c, st: cState(c)})).filter(x => ['active', 'r90', 'r180', 'new'].includes(x.st)).map(x => mo(x.c.end_date, 'e')).sort()[0];
    return {id, v, cs, cur, nextEnd, teu: v.capacity_teu ?? (cs.find(c => fin(c.capacity_teu)) || {}).capacity_teu, own: OWN[v.ownership_type] || 'unknown'}; });
}
function applyFilter(rs) {
  const f = S2.f, left = r => r.nextEnd == null ? null : (r.nextEnd - TM) * 30.4;
  return rs.filter(r => f === 'all' ? 1 : f === 'out' ? r.cs.length && r.v.operation_type !== 'self_operated' : f === 'self' ? r.v.operation_type === 'self_operated' : f === 'e3' ? left(r) != null && left(r) <= 92 : f === 'e6' ? left(r) != null && left(r) <= 183 : f === 'dir' ? r.own === 'direct' : (r.own === 'BCC' || r.own === 'green_shipping'));
}
function g2Rows(rs) {
  return rs.map(r => {
    const items = r.cs.map((c, i) => { const st = cState(c); if (st === 'none') return null; const prev = r.cs[i - 1], d = prev && fin(prev.charter_rate_usd_day) && fin(c.charter_rate_usd_day) ? (c.charter_rate_usd_day / prev.charter_rate_usd_day - 1) * 100 : null;
      const mk = r.teu && grpOf(r.teu) && rateRows().length ? (() => { const k = grpOf(r.teu), a = rateRows().filter(x => grpOf(x.vessel_size_teu) === k); const m = mo(c.start_date), n = a.reduce((b, x) => Math.abs(mo(x.date) - m) < Math.abs((b ? mo(b.date) : 1e9) - m) ? x : b, null); return n && Math.abs(mo(n.date) - m) <= 1.6 ? n : null; })() : null;
      const dl = daysTo(c.end_date);
      const tip = [`<div class="hh-th">${esc(r.v.vessel_name || r.id)}</div>`, tr('IMO', esc(r.v.imo || '')), tr('Công suất', fin(r.teu) ? nf(r.teu) + ' TEU' : ''), tr('Tuổi tàu', fin(r.v.build_year) ? TODAY.getFullYear() - r.v.build_year + ' năm (đóng ' + r.v.build_year + ')' : ''),
        tr('Khách hàng thuê', esc(c.charterer || '')), tr('Giá thuê', fin(c.charter_rate_usd_day) ? nf(c.charter_rate_usd_day) + ' USD/ngày' : ''), tr('Hợp đồng trước', prev && fin(prev.charter_rate_usd_day) ? nf(prev.charter_rate_usd_day) + ' USD/ngày' : ''),
        tr('Thay đổi giá khi tái ký', d != null ? (d > 0 ? '+' : '') + nf(d, 1) + '%' : ''), tr('Bắt đầu', esc(fmtD(c.start_date))), tr('Hết hạn', esc(fmtD(c.end_date))),
        tr('Số ngày còn lại', st !== 'ended' && st !== 'future' && dl != null ? nf(Math.max(0, dl)) + ' ngày' : ''), tr('Trạng thái', esc(CL[st] || '')),
        c.renewal_status === 'renewed' && c.renewal_term_months ? tr('Tái ký 2026', `khoảng ${nf(c.renewal_term_months)} tháng` + (c.renewal_avg_rate_usd_day_all3 ? `; giá bình quân 3 tàu tái ký ~${nf(c.renewal_avg_rate_usd_day_all3)} USD/ngày (không phải giá riêng từng tàu)` : '')) : '',
        mk ? tr('Giá thuê thị trường tương đương', nf(mk.market_rate) + ' USD/ngày (' + esc(fmtD(mk.date)) + (mk.charter_duration ? ', kỳ hạn ' + esc(mk.charter_duration) : '') + ')') + (fin(c.charter_rate_usd_day) ? tr('Chênh so với thị trường', (c.charter_rate_usd_day / mk.market_rate > 1 ? '+' : '') + nf((c.charter_rate_usd_day / mk.market_rate - 1) * 100, 1) + '%') : '') : '',
        tr('Nguồn', c.source_url ? esc(srcName(c.source_url)) + (c.as_of_date ? ' · ' + esc(fmtD(c.as_of_date)) : '') : '')].join('');
      return {type: 'bar', s: mo(c.start_date, 's'), e: mo(c.end_date, 'e'), c: CC[st], dashed: st === 'unv', label: fin(c.charter_rate_usd_day) ? nf(c.charter_rate_usd_day) : '', tip}; }).filter(Boolean);
    const lastC = r.cs.at(-1), renewedTag = r.cs.some(c => c.renewal_status === 'renewed') && !r.cs.some(c => c.renewal_status !== 'renewed' && (mo(c.start_date) ?? 0) > (mo(lastC.start_date) ?? 0) && c !== lastC)
      ? '<span class="hh-tag">Đã tái ký</span>' : r.cs.some(c => cState(c) === 'none' && c.contract_status === 'active') ? '<span class="hh-tag mut">Đang thuê</span>' : r.v.operation_type === 'self_operated' && !r.cs.length ? '<span class="hh-tag mut">Tự khai thác</span>' : '';
    const rate = r.cur && fin(r.cur.charter_rate_usd_day) ? nf(r.cur.charter_rate_usd_day) : '';
    return {id: r.id, cls: items.length ? '' : 'empty', cells: [`<b>${esc((r.v.vessel_name || r.id).replace(/\s*\(.*$/, '').trim())}</b>`, fin(r.teu) ? nf(r.teu) : '', `<span>${esc(((r.cur && r.cur.charterer) || '').replace(/\s*\(.*$/, ''))}</span>` + renewedTag, rate], items};
  });
}
function drawG2() {
  const card = B.g2, all = vesselRows(); if (!all.length) { card.hidden = true; return; } card.hidden = false;
  if (!card.dataset.ready) { card.dataset.ready = 1;
    card.innerHTML = `<div class="chart-title">Hợp đồng cho thuê tàu HAH</div><div class="hh-h"><span>04</span>Lịch hết hạn và tái ký hợp đồng cho thuê tàu</div>
      <div class="hh-ctl hh-fl"><span class="hh-chips">${FILT.map(([k, t]) => `<button type="button" data-f="${k}" class="hh-chip on0">${t}</button>`).join('')}</span><span class="hh-sp"></span><span class="hh-zb" role="group">${Object.entries(ZOOM).map(([k, [t]]) => `<button type="button" data-z="${k}">${t}</button>`).join('')}<button type="button" data-zr="today">Hôm nay</button><button type="button" data-zr="reset">Đặt lại</button></span></div>
      <div class="hh-g2"></div><div class="hh-lg" data-lg></div>${srcLine([...CT.map(c => c.source_url), ...(RATES.length ? RATES.map(r => r.source_url) : [])])}`;
    card.addEventListener('click', e => { const f = e.target.closest('[data-f]'); if (f) { S2.f = f.dataset.f; S2.keep = null; drawG2(); } });
    wireCtl(card, S2, drawG2);
    window.addEventListener('resize', () => { clearTimeout(drawG2.t); drawG2.t = setTimeout(drawG2, 150); });
  }
  const sorted = all.slice().sort((a, b) => (a.nextEnd ?? 1e9) - (b.nextEnd ?? 1e9) || String(a.id).localeCompare(b.id)), rs = applyFilter(sorted);
  const has = {out: all.some(r => r.cs.length && r.v.operation_type !== 'self_operated'), self: all.some(r => r.v.operation_type === 'self_operated'), dir: all.some(r => r.own === 'direct'), bcc: all.some(r => r.own === 'BCC' || r.own === 'green_shipping')};
  $$('[data-f]', card).forEach(b => { b.classList.toggle('on', b.dataset.f === S2.f); b.hidden = (b.dataset.f === 'self' && !has.self) || (b.dataset.f === 'bcc' && !has.bcc) || (b.dataset.f === 'dir' && !has.dir) || (b.dataset.f === 'out' && !has.out); });
  $$('[data-z]', card).forEach(b => b.classList.toggle('on', b.dataset.z === S2.zoom));
  const cfg = {years: [2024, 2030], cols: [{h: 'Tàu', w: 124}, {h: 'TEU', w: 56, right: 1}, {h: 'Khách thuê', w: 118, cls: 'wrap'}, {h: 'USD/ngày', w: 78, right: 1}], rows: g2Rows(rs)};
  gantt($('.hh-g2', card), cfg, S2);
  const used = [...new Set(CT.map(cState))].filter(k => CC[k]);
  $('[data-lg]', card).innerHTML = used.map(k => `<span><i style="background:${CC[k]}${k === 'unv' ? ';opacity:.6' : ''}"></i>${CL[k]}</span>`).join('');
}

/* ---------- dựng ---------- */
function go() {
  // Khung dời thẻ theo thứ tự main / sup / more: ở đây xếp lại thành một cột: Gantt 01 → hai biểu đồ cùng hàng → Gantt hợp đồng, mỗi khối đủ rộng.
  const panel = document.getElementById('cg-q-hah');
  if (panel && !panel.querySelector('.hh-stack')) {
    const wrap = document.createElement('div'); wrap.className = 'hh-stack'; panel.append(wrap);
    wrap.append(B.g1);
    const row = document.createElement('div'); row.className = 'hh-row2'; wrap.append(row); row.append(B.gr, B.rt);
    wrap.append(B.g2);
    Object.values(B).forEach(c => { c.style.marginTop = '0'; });
    panel.querySelectorAll(':scope > .pp-main, :scope > .pp-sup1, :scope > .pp-more, :scope > .pp-sup').forEach(g => { if (!g.querySelector('[data-block-id]')) g.remove(); });
  }
  drawG1(); drawGrowth(); drawRates(); drawG2();
  const row2 = document.querySelector('.hh-row2'); if (row2) row2.hidden = B.gr.hidden && B.rt.hidden;
}
if (window.SectorBoot) SectorBoot.add(1700, go); else addEventListener('load', () => setTimeout(go, 1800));
})();
