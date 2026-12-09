/* Dược & y tế · Bức tranh ngành › 05 An sinh xã hội (09/12/2026, người dùng yêu cầu).
   Bốn cụm theo mạch Khả năng chi trả → Nhu cầu KCB → Chi tiêu thuốc → Năng lực y tế & chính sách:
     5.1 Bảo hiểm y tế & khả năng chi trả · 5.2 Nhu cầu khám chữa bệnh · 5.3 Chi tiêu dược phẩm · 5.4 Năng lực y tế & catalyst chính sách.
   Số đọc từ window.PHARMA_SOCIAL (data/pharma-social.js ← scripts/build_pharma_social.py ← data/pharma/social/*.json, chép tay có trích nguyên văn).
   Chart nào chưa có số xác minh thì không dựng (không nội suy, không ép đủ 12 chart). Mỗi chart: tiêu đề, đơn vị, kỳ mới nhất, chú giải, tooltip, nguồn.
   Mục tiêu (data_status = target) luôn là chuỗi riêng nét đứt, không nối vào chuỗi thực hiện. Trục thời gian đủ mọi kỳ (kỳ thiếu để trống). */
(() => {
'use strict';
const S = window.PHARMA_SOCIAL;
if (!S || document.body.dataset.sector !== 'pharma' || !window.Chart) return;
const host = document.getElementById('pharma-social') || (() => { const n = document.createElement('div'); n.id = 'pharma-social'; n.hidden = true; (document.querySelector('.majorpane[data-tab="mt2"]') || document.body).append(n); return n; })();
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const link = (t, u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
const NAVY = '#2938A8', TEAL = '#59C5C8', GOLD = '#c29100', PLUM = '#861C52', GREY = '#8b95a8', RED = '#d1583f', LIGHT = '#aab3e6', GREEN = '#27af95', SAND = '#d9c58c';
const YOY = RED, TARGET = GREY;
const STATUS = {actual: 'thực hiện', preliminary: 'ước thực hiện', target: 'mục tiêu'};
const OBS = S.observations || [], DV = S.derived || {};

/* ---------- Truy vấn ---------- */
const obs = (sid, f = {}) => OBS.filter(r => r.series_id === sid && (f.part == null || (r.part || 'total') === f.part) && (f.basis == null || r.basis === f.basis)
  && (f.cost_type == null || (r.cost_type || '') === f.cost_type) && (f.target ? r.data_status === 'target' : r.data_status !== 'target'))
  .sort((a, b) => a.period < b.period ? -1 : 1);
const yoyOf = (sid, f = {}) => new Map((DV.yoy || []).filter(r => r.series_id === sid && r.part === (f.part || 'total') && r.basis === f.basis && (f.cost_type == null || r.cost_type === f.cost_type)).map(r => [r.period, r.value]));
const costTypes = sid => [...new Set(OBS.filter(r => r.series_id === sid).map(r => r.cost_type || ''))];
const mainCostType = (sid, basis) => { const c = costTypes(sid).map(t => [t, obs(sid, {basis, cost_type: t, part: 'total'}).length]).sort((a, b) => b[1] - a[1]); return c[0]?.[0] ?? ''; };

/* ---------- Kỳ & nhãn ---------- */
const pad = n => String(n).padStart(2, '0');
function months(a, b) { const out = []; let [y, m] = a.split('-').map(Number); const [Y, M] = b.split('-').map(Number); while (y < Y || (y === Y && m <= M)) { out.push(`${y}-${pad(m)}`); m === 12 ? (y++, m = 1) : m++; } return out; }
function years(a, b) { const out = []; for (let y = +a; y <= +b; y++) out.push(String(y)); return out; }
function quarters(a, b) { const out = []; let y = +a.slice(0, 4), q = +a.slice(5); const Y = +b.slice(0, 4), Q = +b.slice(5); while (y < Y || (y === Y && q <= Q)) { out.push(`${y}Q${q}`); q === 4 ? (y++, q = 1) : q++; } return out; }
function lab(p, basis) {
  let m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(p); if (m) return `${+m[3]}/${+m[2]}/${m[1].slice(2)}`;
  m = /^(\d{4})-(\d\d)$/.exec(p); if (m) return basis === 'ytd' ? `${+m[2]}T/${m[1].slice(2)}` : `T${+m[2]}/${m[1].slice(2)}`;
  m = /^(\d{4})Q(\d)$/.exec(p); if (m) return `Q${m[2]}/${m[1].slice(2)}`;
  m = /^(\d{4})H1$/.exec(p); if (m) return `6T/${m[1].slice(2)}`;
  return p;
}
const longLab = (p, basis) => { const s = lab(p, basis); return s.replace(/\/(\d\d)$/, '/20$1'); };
const axisOf = (pers, basis) => { if (!pers.length) return []; const a = pers[0], b = pers.at(-1);
  if (/^\d{4}-\d\d$/.test(a)) return months(a, b); if (/^\d{4}$/.test(a)) return years(a, b); if (/^\d{4}Q\d$/.test(a)) return quarters(a, b); return pers; };

/* ---------- CSS (chỉ trong #pharma-social, cùng kiểu thẻ với 04 Nhà thuốc & dịch vụ y tế) ---------- */
const css = el('style'); css.id = 'pharma-social-style';
css.textContent = `#pharma-social{display:block}#pharma-social .ps-sec{display:block;margin-top:18px;scroll-margin-top:calc(var(--of-top,120px) + 12px)}
#pharma-social .ps-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:stretch;margin:0 0 14px}
#pharma-social .ps-row>.card{margin:0;min-width:0;display:flex;flex-direction:column}#pharma-social .ps-row>.card:only-child{grid-column:1/-1}
#pharma-social .ps-ctl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0 8px;min-height:0}#pharma-social .ps-ctl:empty{display:none}
#pharma-social .ps-seg{display:inline-flex;border:1px solid #D5DAEC;border-radius:8px;overflow:hidden}
#pharma-social .ps-seg button{border:0;background:#fff;color:#4a5578;font:600 12px Inter,sans-serif;padding:5px 10px;cursor:pointer}
#pharma-social .ps-seg button+button{border-left:1px solid #D5DAEC}#pharma-social .ps-seg button[aria-pressed="true"]{background:#2938A8;color:#fff}
#pharma-social .ps-host{position:relative;height:290px;min-width:0;flex:0 0 auto}#pharma-social .ps-host canvas{max-width:100%}
#pharma-social .ps-meta{font:11.5px Inter,sans-serif;color:#7a84a6;margin:2px 0 0}
@media (max-width:900px){#pharma-social .ps-row{grid-template-columns:minmax(0,1fr)}#pharma-social .ps-host{height:260px}}`;
document.head.append(css);

/* ---------- Thẻ ---------- */
function card(id, title, o = {}) {
  const c = el('section', 'card ps-card');
  Object.assign(c.dataset, {blockId: id, updateKind: 'periodic', cadence: o.cadence || 'monthly', refreshStatus: 'loaded', sourceIds: 'public'});
  c.innerHTML = `<div class="chart-title">${esc(title)}</div><div class="chart-sub">${esc(o.sub || '')}</div><div class="ps-ctl"></div><div class="ps-host"><canvas aria-label="${esc(title)}" role="img"></canvas></div>`
    + `<div class="pw-src">Nguồn: ${o.src || ''}</div>${o.latest ? `<div class="ps-meta">Kỳ mới nhất: ${esc(o.latest)}</div>` : ''}${o.info ? `<details class="note-icon"><summary>ⓘ Phạm vi và phương pháp</summary><div>${o.info}</div></details>` : ''}`;
  return {el: c, id, canvas: c.querySelector('canvas'), ctl: c.querySelector('.ps-ctl'), sub: c.querySelector('.chart-sub'), chart: null};
}
function seg(cd, name, opts, init, on) {
  if (opts.length < 2) return;
  const w = el('div', 'ps-seg'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', name);
  w.innerHTML = opts.map(([k, t]) => `<button type="button" data-k="${esc(k)}" aria-pressed="${k === init}">${esc(t)}</button>`).join('');
  w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; w.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); on(b.dataset.k); });
  cd.ctl.append(w);
}
const font = {family: 'Inter, sans-serif', size: 12};
const xAx = (extra = {}) => ({grid: {display: false}, border: {color: '#D6DDE8'}, ticks: {color: '#64748B', font, maxRotation: 0, autoSkip: true, autoSkipPadding: 10}, ...extra});
const yAx = (title, extra = {}) => ({grid: {color: '#EEF0F6'}, border: {display: false}, beginAtZero: true, title: {display: !!title, text: title, color: '#64748B', font: {...font, size: 11}},
  ticks: {color: '#64748B', font, callback: v => Number(v).toLocaleString('vi-VN', {maximumFractionDigits: 2})}, ...extra});
const bar = (label, data, color, x = {}) => ({type: 'bar', label, data, backgroundColor: color, borderRadius: 3, maxBarThickness: 34, yAxisID: 'y', order: 2, ...x});
const line = (label, data, color, x = {}) => ({type: 'line', label, data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 2.5, pointHoverRadius: 4, spanGaps: true, tension: 0, yAxisID: 'y', order: 1, ...x});
const dashed = (label, data, color = TARGET, x = {}) => line(label, data, color, {borderDash: [6, 4], borderWidth: 1.6, pointRadius: 3, pointStyle: 'rectRot', ...x});
/* meta[i] cho mỗi điểm: {status, src, note} → tooltip ghi trạng thái số và nguồn. */
function draw(cd, cfg, metaBy = {}) {
  if (cd.chart) cd.chart.destroy();
  const fmt = cfg.fmt || {};
  cd.chart = new Chart(cd.canvas, {type: 'bar', data: {labels: cfg.labels, datasets: cfg.datasets}, options: {
    responsive: true, maintainAspectRatio: false, animation: {duration: 250}, interaction: {mode: 'index', intersect: false},
    plugins: {legend: {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8, boxHeight: 8, font, color: '#334155'}},
      tooltip: {callbacks: {
        title: it => cfg.titles ? cfg.titles[it[0].dataIndex] : it[0].label,
        label: x => { if (x.raw == null) return null; const f = fmt[x.dataset.label] || fmt._ || [1, '']; return `${x.dataset.label}: ${f[2] ? sg(x.raw, f[0]) : nf(x.raw, f[0])}${f[1] ? ' ' + f[1] : ''}`; },
        afterBody: it => { const out = []; it.forEach(x => { const m = metaBy[x.dataset.label]?.[x.dataIndex]; if (m && x.raw != null) { if (m.status && m.status !== 'actual') out.push(`${x.dataset.label}: số ${STATUS[m.status] || m.status}`); if (m.note) out.push(m.note); } }); return [...new Set(out)]; }}}},
    scales: cfg.scales || {x: xAx(), y: yAx()}, ...(cfg.options || {})}});
}
function latestTxt(list, basis) { const l = list.at(-1); return l ? longLab(l.period, basis || l.basis) + (l.data_status === 'preliminary' ? ' (ước)' : '') : ''; }
const PUB = {'baohiemxahoi.gov.vn': 'BHXH Việt Nam', 'danang.baohiemxahoi.gov.vn': 'BHXH Đà Nẵng', 'nhandan.vn': 'Nhân Dân', 'thanhtra.com.vn': 'Thanh tra', 'mekongasean.vn': 'Mekong ASEAN', 'anninhthudo.vn': 'An ninh Thủ đô',
  'suckhoedoisong.vn': 'Sức khỏe & Đời sống', 'ansinh.tapchikinhtetaichinh.vn': 'Tạp chí Kinh tế – Tài chính', 'vietnamplus.vn': 'Vietnam+', 'vneconomy.vn': 'VnEconomy', 'tuoitre.vn': 'Tuổi Trẻ', 'baotintuc.vn': 'Báo Tin tức (TTXVN)',
  'luatvietnam.vn': 'Luật Việt Nam', 'daidoanket.vn': 'Đại Đoàn Kết', 'baohatinh.vn': 'Báo Hà Tĩnh', 'baolamdong.vn': 'Báo Lâm Đồng', 'daibieunhandan.vn': 'Đại biểu Nhân dân', 'congly.vn': 'Công lý', 'baochinhphu.vn': 'Báo Chính phủ',
  'baolaocai.vn': 'Báo Lào Cai', 'thitruongtaichinhtiente.vn': 'Thị trường Tài chính Tiền tệ', 'lsvn.vn': 'Luật sư Việt Nam', 'dantri.com.vn': 'Dân trí', 'sggp.org.vn': 'Sài Gòn Giải Phóng', 'vietbao.vn': 'Việt Báo', 'hatinh.gov.vn': 'Cổng TTĐT Hà Tĩnh',
  'datafiles.chinhphu.vn': 'Cổng TTĐT Chính phủ', 'voh.com.vn': 'VOH', 'baoquocte.vn': 'Báo Quốc tế', 'tapchitoaan.vn': 'Tạp chí Tòa án', 'vov.vn': 'VOV', 'baophapluat.vn': 'Báo Pháp luật', 'caselaw.vn': 'Caselaw', 'thoibaotaichinhvietnam.vn': 'Thời báo Tài chính', 'nhandan.vn/ocop': 'Nhân Dân', 'moh.gov.vn': 'Bộ Y tế', 'nso.gov.vn': 'Cục Thống kê'};
const pub = u => { let h = ''; try { h = new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } return PUB[h] || h; };
/* Nguồn: tên cơ quan/báo (link tới bài mới nhất của nơi đó dùng trong chart), tối đa n nơi. */
function sources(list, n = 5) { const m = new Map(); [...list].sort((a, b) => (b.publication_date || '') < (a.publication_date || '') ? -1 : 1).forEach(r => { const k = pub(r.source_url); if (!m.has(k)) m.set(k, r); });
  const out = [...m.entries()].slice(0, n).map(([k, r]) => link(k, r.source_url)).join(' · '); return m.size > n ? out + ` · và ${m.size - n} nguồn khác` : out; }
const noteOf = r => [r.lower_bound ? 'Nguồn ghi "trên/hơn" (số tối thiểu).' : '', r.note || r.method || ''].filter(Boolean).join(' ');
const metaOf = (axis, list) => { const by = new Map(list.map(r => [r.period, r])); return axis.map(p => { const r = by.get(p); return r ? {status: r.data_status, note: noteOf(r)} : null; }); };
const valsOf = (axis, list, f = v => v) => { const by = new Map(list.map(r => [r.period, r.value])); return axis.map(p => by.has(p) ? f(by.get(p)) : null); };
const row = (...cs) => { const r = el('div', 'ps-row'); cs.filter(Boolean).forEach(c => r.append(c.el)); return r.children.length ? r : null; };
function section(id, num, title) { const s = el('section', 'pp-panel pp-q ps-sec'); s.id = id; s.style.setProperty('display', 'block', 'important');
  s.innerHTML = `<header class="pp-ph"><span class="pp-num">${num}</span><div><h3>${esc(title)}</h3></div></header>`; return s; }

/* Lũy kế theo tháng T1–T12, cột nhóm theo năm (tối đa 3 năm gần nhất), đường YoY của năm mới nhất (trục phải). */
function ytdCompare(cd, list, yoy, o) {
  const ys = [...new Set(list.map(r => r.period.slice(0, 4)))].sort().slice(-3), col = [LIGHT, TEAL, o.color || NAVY].slice(-ys.length), M = Array.from({length: 12}, (_, i) => pad(i + 1));
  const by = new Map(list.map(r => [r.period, r])), last = ys.at(-1);
  const ds = ys.map((y, i) => (o.asLine ? line : bar)(y, M.map(m => by.get(`${y}-${m}`)?.value ?? null), col[i], o.asLine ? {spanGaps: true, borderWidth: y === last ? 2.6 : 1.8} : {maxBarThickness: 18}));
  if (o.asLine) ds.reverse();  // năm mới nhất đứng đầu (xem budgetCard)
  const yv = M.map(m => yoy.has(`${last}-${m}`) ? yoy.get(`${last}-${m}`) : null), hasY = yv.some(v => v != null);
  if (hasY) ds.push(line(`So cùng kỳ ${last}`, yv, YOY, {yAxisID: 'y1', spanGaps: true, pointRadius: 3}));
  const meta = Object.fromEntries(ys.map(y => [y, M.map(m => { const r = by.get(`${y}-${m}`); return r ? {status: r.data_status, note: noteOf(r)} : null; })]));
  draw(cd, {labels: M.map(m => 'T' + +m), titles: M.map(m => `Lũy kế đến hết tháng ${+m}`), datasets: ds, fmt: {_: [o.digits ?? 1, o.unit], [`So cùng kỳ ${last}`]: [1, '%', true]},
    scales: {x: xAx(), y: yAx(o.unit, o.asLine ? {beginAtZero: false} : {}), y1: yAx('%', {position: 'right', beginAtZero: false, grid: {display: false}, display: hasY})}}, meta);
}
/* Cột + đường YoY (trục phải). */
function combo(cd, axis, basis, list, yoy, o) {
  const titles = axis.map(p => longLab(p, basis));
  draw(cd, {labels: axis.map(p => lab(p, basis)), titles, datasets: [
    bar(o.name, valsOf(axis, list), o.color || NAVY),
    line('So cùng kỳ', axis.map(p => yoy.has(p) ? yoy.get(p) : null), YOY, {yAxisID: 'y1', pointRadius: 2.5})],
    fmt: {[o.name]: [o.digits ?? 1, o.unit], 'So cùng kỳ': [1, '%', true]},
    scales: {x: xAx(), y: yAx(o.unit), y1: yAx('%', {position: 'right', beginAtZero: false, grid: {display: false}})}}, {[o.name]: metaOf(axis, list)});
}

/* ================= 5.1 Bảo hiểm y tế & khả năng chi trả ================= */
function participantsCard() {
  // Trục từ T12/2019 (người dùng: lịch sử tháng/quý từ 2019); trước 2026 BHXH chủ yếu công bố số cuối năm nên các tháng khác để trống.
  const L = obs('bhyt_participants', {basis: 'month'}).filter(r => r.period >= '2019-12'); if (L.length < 3) return null;
  const axis = axisOf(L.map(r => r.period)), yoy = yoyOf('bhyt_participants', {basis: 'month'});
  L.forEach(r => { if (!yoy.has(r.period) && fin(r.yoy_published)) { yoy.set(r.period, r.yoy_published); r.note = [r.note, 'So cùng kỳ do nguồn công bố.'].filter(Boolean).join(' '); } });
  const cd = card('duoc-s-501', 'Số người tham gia bảo hiểm y tế', {sub: 'triệu người · % so cùng kỳ · theo tháng', latest: latestTxt(L, 'month'), src: sources(L),
    info: esc('Số người tham gia BHYT cuối tháng theo báo cáo giao ban của BHXH Việt Nam. So cùng kỳ chỉ tính khi có số cùng tháng năm trước. Tháng không có số công bố để trống, không nội suy.') + (L.some(r => r.note) ? ' ' + esc([...new Set(L.map(r => r.note).filter(Boolean))].join(' ')) : '')});
  combo(cd, axis, 'month', L, yoy, {name: 'Người tham gia BHYT', unit: 'triệu người', digits: 2});
  return cd;
}
function coverageCard() {
  const L = obs('bhyt_coverage', {basis: 'year'}), T = obs('bhyt_coverage', {basis: 'year', target: true}); if (L.length < 3) return null;
  const axis = years(L[0].period, (T.at(-1)?.period > L.at(-1).period ? T.at(-1) : L.at(-1)).period);
  const cd = card('duoc-s-502', 'Tỷ lệ bao phủ bảo hiểm y tế', {cadence: 'annual', sub: '% dân số · theo năm', latest: latestTxt(L, 'year'), src: sources([...L, ...T]),
    info: esc('Số người tham gia BHYT trên tổng dân số. Mục tiêu là chỉ tiêu chính thức trong văn bản ghi ở nguồn, vẽ riêng nét đứt, không phải số thực hiện.')});
  const ds = [line('Tỷ lệ bao phủ', valsOf(axis, L), NAVY, {spanGaps: false})];
  if (T.length) ds.push(dashed('Mục tiêu', valsOf(axis, T), TARGET, {spanGaps: true}));
  // Số trong năm (BHXH công bố giữa kỳ): điểm riêng đặt ở năm tương ứng, không nối vào chuỗi cuối năm.
  const Mo = obs('bhyt_coverage', {basis: 'month'}), mo = Mo.at(-1), moName = mo ? `Trong năm (${longLab(mo.period, 'month')})` : '';
  if (mo && axis.includes(mo.period.slice(0, 4))) ds.push(line(moName, axis.map(y => y === mo.period.slice(0, 4) ? mo.value : null), TEAL, {showLine: false, pointRadius: 5, pointHoverRadius: 6, pointStyle: 'circle'}));
  const mm = mo ? {[moName]: axis.map(y => y === mo.period.slice(0, 4) ? {status: mo.data_status, note: noteOf(mo)} : null)} : {};
  draw(cd, {labels: axis, datasets: ds, fmt: {_: [2, '%']}, scales: {x: xAx(), y: yAx('%', {beginAtZero: false})}}, {'Tỷ lệ bao phủ': metaOf(axis, L), 'Mục tiêu': metaOf(axis, T), ...mm});
  return cd;
}
function provinceBudgetCard() {
  const L = obs('kcb_budget_usage_province', {basis: 'ytd'}); if (L.length < 2) return null;
  const per = L.map(r => r.period).sort().at(-1), rows = L.filter(r => r.period === per).sort((a, b) => b.value - a.value);
  const nat = obs('kcb_budget_usage', {basis: 'ytd'}).find(r => r.period === per);
  const items = [...rows.map(r => ({name: r.part, r})), ...(nat ? [{name: 'Toàn quốc', r: nat}] : [])];
  const cd = card('duoc-s-513', 'Tỷ lệ sử dụng dự toán chi KCB BHYT theo địa phương', {sub: `% dự toán được giao · lũy kế ${longLab(per, 'ytd')} · ${rows.length} địa phương nguồn nêu tên và toàn quốc`, latest: longLab(per, 'ytd'), src: sources([...rows, ...(nat ? [nat] : [])], 2),
    info: esc(`Phạm vi địa lý: chỉ ${rows.length} địa phương được BHXH Việt Nam nêu tên (cao nhất là ${rows[0].part}); nguồn cho biết 14 tỉnh, thành cao hơn bình quân chung và 20 địa phương thấp hơn nhưng không nêu tên, nên đây không phải bảng xếp hạng đủ 34 địa phương. Số địa phương không cộng thành số toàn quốc. Toàn quốc là tỷ lệ BHXH công bố, không tính lại.`)});
  draw(cd, {labels: items.map(x => x.name), datasets: [bar('Sử dụng dự toán', items.map(x => x.r.value), items.map(x => x.name === 'Toàn quốc' ? NAVY : LIGHT), {maxBarThickness: 22})],
    fmt: {_: [1, '%']}, options: {indexAxis: 'y', plugins: {legend: {display: false}}},
    scales: {x: yAx('% dự toán', {beginAtZero: false, suggestedMin: 90}), y: xAx({ticks: {color: '#334155', font, autoSkip: false}})}}, {'Sử dụng dự toán': items.map(x => ({status: x.r.data_status, note: noteOf(x.r)}))});
  return cd;
}
function budgetCard() {
  const L = obs('kcb_budget_usage', {basis: 'ytd'}); if (L.length < 3) return null;
  const ys = [...new Set(L.map(r => r.period.slice(0, 4)))].sort().slice(-4); if (ys.length < 2) return null;
  const col = [LIGHT, TEAL, GOLD, NAVY].slice(-ys.length), M = Array.from({length: 12}, (_, i) => pad(i + 1));
  const B = obs('kcb_budget', {basis: 'year'});
  const bud = ys.map(y => B.filter(r => r.period === y).map(r => `${y}: ${({initial: 'giao ', adjusted: 'điều chỉnh ', adjusted_final: 'điều chỉnh cuối năm '}[r.part] || '') + nf(r.value, 1)} nghìn tỷ`).join(', ')).filter(Boolean);
  const cd = card('duoc-s-503', 'Tiến độ sử dụng dự toán chi khám chữa bệnh BHYT', {sub: '% dự toán được giao · lũy kế từ đầu năm', latest: latestTxt(L, 'ytd'), src: sources([...L, ...B]),
    info: esc('Tỷ lệ chi KCB BHYT lũy kế trên dự toán chi KCB được giao trong năm, theo số BHXH Việt Nam công bố. Đường 100% là toàn bộ dự toán.') + (bud.length ? ' Dự toán: ' + esc(bud.join('; ')) + '.' : '')});
  // Năm mới nhất đứng đầu: dải tóm tắt đầu tab (tab-recap.js) lấy 2 chuỗi đầu của chart nhiều đường.
  const ds = ys.map((y, i) => line('Năm ' + y, M.map(m => L.find(r => r.period === `${y}-${m}`)?.value ?? null), col[i], {spanGaps: true, borderWidth: y === ys.at(-1) ? 2.6 : 1.8})).reverse();
  ds.push(dashed('100% dự toán', M.map(() => 100), TARGET, {pointRadius: 0, borderWidth: 1.2}));
  const meta = Object.fromEntries(ys.map(y => ['Năm ' + y, M.map(m => { const r = L.find(x => x.period === `${y}-${m}`); return r ? {status: r.data_status, note: noteOf(r)} : null; })]));
  draw(cd, {labels: M.map(m => 'T' + +m), datasets: ds, fmt: {_: [1, '%']}, scales: {x: xAx(), y: yAx('%', {suggestedMax: 105})}}, meta);
  return cd;
}

/* ================= 5.2 Nhu cầu khám chữa bệnh ================= */
/* Loại chi phí KCB (người dùng 09/12/2026): không ghép các loại vào một chuỗi. */
const CTN = {de_nghi: 'Đề nghị thanh toán', thuc_hien: 'Chi thực hiện', du_toan: 'Sử dụng dự toán'};
const CTD = {de_nghi: 'chi phí các cơ sở KCB đề nghị quỹ BHYT thanh toán', thuc_hien: 'tổng chi/số tiền thanh toán KCB thực hiện từ quỹ BHYT', du_toan: 'số chi KCB tính vào sử dụng dự toán được giao',
  gom_dong_chi_tra: 'tổng chi phí gồm phần người bệnh cùng chi trả', chua_ro: 'nguồn không nêu loại chi phí'};
function flowCard(sid, id, title, unit, digits) {
  const isCost = sid === 'kcb_cost';
  const cts = isCost ? Object.keys(CTN).filter(t => obs(sid, {basis: 'ytd', part: 'total', cost_type: t}).length >= 2) : [''];
  const Yof = ct => obs(sid, {basis: 'ytd', part: 'total', cost_type: isCost ? ct : undefined});
  const Qof = ct => (DV[sid + '_quarter'] || []).filter(r => r.part === 'total' && (!isCost || r.cost_type === ct));
  const actA = isCost ? mainCostType(sid, 'year') : '';
  const A = obs(sid, {basis: 'year', part: 'total', cost_type: isCost ? actA : undefined});
  const viewsOf = ct => [Yof(ct).length >= 2 ? ['ytd', 'Lũy kế'] : null, Qof(ct).length >= 2 ? ['q', 'Trong quý'] : null, A.length >= 3 ? ['y', 'Cả năm'] : null].filter(Boolean);
  if (!cts.length || !viewsOf(cts[0]).length) return null;
  const other = isCost ? OBS.filter(r => r.series_id === sid && (r.part || 'total') === 'total' && r.cost_type && !CTN[r.cost_type]) : [];
  const cd = card(id, title, {sub: '', src: sources(OBS.filter(r => r.series_id === sid && (r.part || 'total') === 'total' && r.data_status !== 'target'), 6),
    info: esc(isCost ? 'Mỗi loại chi là một chuỗi riêng, không ghép: ' + cts.map(t => `${CTN[t]} = ${CTD[t]}`).join('; ') + `. Cả năm: ${CTD[actA] || 'số BHXH công bố'}.`
      + (other.length ? ' Không vẽ: ' + other.map(r => `${longLab(r.period, r.basis)} ${nf(r.value, 1)} nghìn tỷ (${CTD[r.cost_type]})`).join('; ') + '.' : '') + ' ' : 'Lượt KCB (không phải số người). ')
      + esc('Trong quý = lũy kế cuối quý trừ lũy kế cuối quý trước cùng năm, cùng phạm vi; không tính từ số nguồn ghi "trên/hơn". So cùng kỳ: ưu tiên % nguồn công bố, không có thì tính từ cùng kỳ năm trước cùng loại số liệu.')});
  const meta = el('div', 'ps-meta'); cd.el.querySelector('.pw-src').before(meta);
  const name = isCost ? 'Chi phí KCB BHYT' : 'Lượt KCB BHYT';
  let ct = cts[0], v = viewsOf(ct)[0][0];
  const render = () => {
    const Y = Yof(ct), Q = Qof(ct), tag = isCost && v !== 'y' ? ' · ' + CTN[ct].toLowerCase() : isCost ? ' · ' + (CTN[actA] || '').toLowerCase() : '';
    if (v === 'ytd') { cd.sub.textContent = `${unit}${tag} · lũy kế từ đầu năm, so cùng tháng các năm · % so cùng kỳ`; meta.textContent = 'Kỳ mới nhất: ' + latestTxt(Y, 'ytd');
      ytdCompare(cd, Y, yoyOf(sid, {basis: 'ytd', cost_type: isCost ? ct : undefined}), {unit, digits}); }
    else if (v === 'q') { const axis = axisOf(Q.map(r => r.period)); cd.sub.textContent = `${unit}${tag} · trong quý (tính từ lũy kế) · % so cùng kỳ`; meta.textContent = 'Kỳ mới nhất: ' + longLab(Q.at(-1).period);
      combo(cd, axis, 'quarter', Q.map(r => ({...r, data_status: 'actual', note: 'Tính từ hai mốc lũy kế ' + (r.from || []).map(p => lab(p, 'ytd')).join(' và ')})), new Map(Q.filter(r => fin(r.yoy_pct)).map(r => [r.period, r.yoy_pct])), {name: name + ' (trong quý)', unit, digits}); }
    else { const axis = axisOf(A.map(r => r.period)); cd.sub.textContent = `${unit}${tag} · cả năm · % so năm trước`; meta.textContent = 'Kỳ mới nhất: ' + latestTxt(A, 'year');
      combo(cd, axis, 'year', A, yoyOf(sid, {basis: 'year', cost_type: isCost ? actA : undefined}), {name: name + ' (cả năm)', unit, digits}); }
  };
  const controls = () => { cd.ctl.replaceChildren(); const vs = viewsOf(ct); if (!vs.some(x => x[0] === v)) v = vs[0][0];
    seg(cd, 'Kỳ', vs, v, k => { v = k; controls(); render(); });
    if (cts.length > 1 && v !== 'y') seg(cd, 'Loại chi phí', cts.map(t => [t, CTN[t]]), ct, k => { ct = k; controls(); render(); }); };
  controls(); render();
  return cd;
}
function perVisitCard() {
  const P = (DV.cost_per_visit || []).filter(r => r.part === 'total' && r.cost_type === 'de_nghi'); if (P.length < 2) return null;
  const bases = [...new Set(P.map(r => r.basis))], views = [['ytd', 'Bình quân lũy kế'], ['year', 'Cả năm']].filter(([k]) => P.filter(r => r.basis === k).length >= 2);
  if (!views.length) return null;
  const cd = card('duoc-s-506', 'Chi phí bình quân mỗi lượt khám chữa bệnh BHYT', {sub: 'nghìn đồng/lượt · chi đề nghị thanh toán ÷ lượt', src: sources(OBS.filter(r => r.series_id === 'kcb_cost' && (r.part || 'total') === 'total' && r.cost_type === 'de_nghi'), 4),
    info: esc('Chi phí KCB BHYT đề nghị thanh toán ÷ tổng lượt KCB BHYT, cùng kỳ, cùng cơ quan công bố; số nguồn ghi "trên/hơn" chỉ dùng khi lượt và chi cùng một bài. Chuỗi lũy kế là bình quân lũy kế từ đầu năm, không phải bình quân từng tháng. Bình quân theo nội trú/ngoại trú: xem thẻ Cơ cấu nội trú và ngoại trú.')});
  const meta = el('div', 'ps-meta'); cd.el.querySelector('.pw-src').before(meta);
  const render = v => { const L = P.filter(r => r.basis === v), axis = axisOf(L.map(r => r.period)); meta.textContent = 'Kỳ mới nhất: ' + longLab(L.at(-1).period, v);
    const yoy = new Map(L.filter(r => fin(r.yoy_pct)).map(r => [r.period, r.yoy_pct]));
    if (v === 'ytd') { ytdCompare(cd, L, yoy, {unit: 'nghìn đồng/lượt', digits: 0, asLine: true}); return; }
    draw(cd, {labels: axis.map(p => lab(p, v)), titles: axis.map(p => longLab(p, v)), datasets: [line('Chi phí bình quân/lượt', valsOf(axis, L), NAVY, {spanGaps: false}), ...(yoy.size ? [bar('So cùng kỳ', axis.map(p => yoy.get(p) ?? null), 'rgba(209,88,63,.35)', {yAxisID: 'y1'})] : [])],
      fmt: {'Chi phí bình quân/lượt': [0, 'nghìn đồng'], 'So cùng kỳ': [1, '%', true]},
      scales: {x: xAx(), y: yAx('nghìn đồng/lượt', {beginAtZero: false}), y1: yAx('%', {position: 'right', grid: {display: false}, display: yoy.size > 0})}}, {'Chi phí bình quân/lượt': axis.map(p => { const r = L.find(x => x.period === p); return r ? {note: r.method} : null; })}); };
  seg(cd, 'Kỳ', views, views[0][0], render); render(views[0][0]); void bases;
  return cd;
}
function mixCard() {
  const pick = sid => { const out = new Map(); OBS.filter(r => r.series_id === sid && r.data_status !== 'target' && (r.part === 'in' || r.part === 'out')).forEach(r => {
    const k = r.basis + '|' + r.period + '|' + (r.cost_type || ''); const e = out.get(k) || {basis: r.basis, period: r.period, ct: r.cost_type || '', src: r}; e[r.part] = r.value; out.set(k, e); }); return [...out.values()].filter(e => fin(e.in) && fin(e.out)); };
  const V = pick('kcb_visits'), C = pick('kcb_cost');
  // Tỷ lệ nội trú trên tổng lượt BHXH công bố trực tiếp (kỳ không có số tuyệt đối): ngoại trú = 100 − nội trú.
  obs('kcb_inpatient_share').forEach(r => { if (!V.some(e => e.period === r.period && e.basis === r.basis)) V.push({basis: r.basis, period: r.period, ct: '', src: r, in: r.value, out: 100 - r.value, shareOnly: true}); });
  if (!V.length && !C.length) return null;
  const order = e => e.period + (e.basis === 'year' ? '-13' : '');
  const lbl = e => e.basis === 'year' ? 'Năm ' + e.period : longLab(e.period, e.basis);
  const cd = card('duoc-s-507', 'Cơ cấu khám chữa bệnh nội trú và ngoại trú', {cadence: 'quarterly', sub: '% tổng · nội trú / ngoại trú', src: sources([...V, ...C].map(e => e.src), 4),
    info: esc('Tỷ trọng tính từ số nội trú, ngoại trú BHXH công bố cùng kỳ. Tooltip ghi chi phí bình quân mỗi lượt khi có cả lượt và chi phí cùng kỳ, cùng nguồn.')});
  const meta = el('div', 'ps-meta'); cd.el.querySelector('.pw-src').before(meta);
  const per = (e, part) => { const v = V.find(x => x.period === e.period && x.basis === e.basis && !x.shareOnly), c = C.find(x => x.period === e.period && x.basis === e.basis);
    return v && c ? c[part] * 1e3 / v[part] : null; };
  // Bình quân/lượt theo loại điều trị: chi ÷ lượt cùng phần (nội/ngoại trú), cùng kỳ, cùng bài (derived.cost_per_visit).
  const PV = (DV.cost_per_visit || []).filter(r => r.part === 'in' || r.part === 'out');
  const pvPers = [...new Set(PV.map(r => r.basis + '|' + r.period))].map(k => { const [basis, period] = k.split('|'); const g = p => PV.find(r => r.basis === basis && r.period === period && r.part === p);
    return {basis, period, in: g('in'), out: g('out')}; }).filter(e => e.in && e.out).sort((a, b) => order(a) < order(b) ? -1 : 1);
  const yoyPub = (sid, e, part) => OBS.find(r => r.series_id === sid && r.part === part && r.period === e.period && r.basis === e.basis && fin(r.yoy_published))?.yoy_published;
  const renderPer = () => { const e = pvPers.at(-1); meta.textContent = 'Kỳ mới nhất: ' + lbl(e); cd.sub.textContent = 'triệu đồng/lượt · chi thực hiện ÷ lượt, cùng phần, cùng kỳ';
    const tipOf = part => { const yv = yoyPub('kcb_visits', e, part), yc = yoyPub('kcb_cost', e, part);
      return {status: 'actual', note: [fin(yv) && fin(yc) ? `So cùng kỳ (nguồn công bố): lượt ${sg(yv)}%, chi ${sg(yc)}%` : '', (e[part].method || '')].filter(Boolean).join(' · ')}; };
    draw(cd, {labels: ['Ngoại trú', 'Nội trú'], titles: ['Ngoại trú · ' + lbl(e), 'Nội trú · ' + lbl(e)], datasets: [bar('Bình quân/lượt', [e.out.value / 1e3, e.in.value / 1e3], [TEAL, NAVY], {maxBarThickness: 60})],
      fmt: {_: [2, 'triệu đồng/lượt']}, options: {plugins: {legend: {display: false}}}, scales: {x: xAx(), y: yAx('triệu đồng/lượt')}}, {'Bình quân/lượt': [tipOf('out'), tipOf('in')]}); };
  const render = k => { if (k === 'p') return renderPer(); cd.sub.textContent = '% tổng · nội trú / ngoại trú'; const L = (k === 'v' ? V : C).slice().sort((a, b) => order(a) < order(b) ? -1 : 1); meta.textContent = 'Kỳ mới nhất: ' + lbl(L.at(-1));
    const share = (e, p) => e[p] / (e.in + e.out) * 100;
    const notes = L.map(e => { const a = per(e, 'in'), b = per(e, 'out'); return {status: e.src.data_status, note: [e.shareOnly ? 'BHXH công bố tỷ lệ nội trú trên tổng lượt' : k === 'v' ? `Lượt: nội trú ${nf(e.in, 2)}, ngoại trú ${nf(e.out, 2)} triệu` : `Chi: nội trú ${nf(e.in, 2)}, ngoại trú ${nf(e.out, 2)} nghìn tỷ`, fin(a) ? `Bình quân/lượt: nội trú ${nf(a, 0)}, ngoại trú ${nf(b, 0)} nghìn đồng` : ''].filter(Boolean).join(' · ')}; });
    draw(cd, {labels: L.map(lbl), datasets: [bar('Ngoại trú', L.map(e => share(e, 'out')), TEAL, {stack: 's'}), bar('Nội trú', L.map(e => share(e, 'in')), NAVY, {stack: 's'})], fmt: {_: [1, '%']},
      scales: {x: xAx({stacked: true}), y: yAx('%', {stacked: true, max: 100})}}, {'Nội trú': notes}); };
  const views = [V.length ? ['v', 'Số lượt'] : null, C.length ? ['c', 'Chi phí'] : null, pvPers.length ? ['p', 'Bình quân/lượt'] : null].filter(Boolean);
  if (views.length > 1) seg(cd, 'Góc nhìn', views, views[0][0], render); render(views[0][0]);
  return cd;
}

/* ================= 5.3 Chi tiêu dược phẩm ================= */
function drugCard() {
  const A = obs('drug_cost', {basis: 'year'}), Sh = obs('drug_share', {basis: 'year'}); if (A.length < 2 && Sh.length < 2) return null;
  const cd = card('duoc-s-508', 'Chi phí thuốc trong khám chữa bệnh BHYT', {cadence: 'annual', sub: '', src: sources([...A, ...Sh], 6),
    info: esc('Chi phí thuốc trong KCB BHYT theo số BHXH Việt Nam, Bộ Y tế công bố. 2024–2025: Vụ BHYT ghi rõ gồm cả phần đồng chi trả của người bệnh (cột đậm); 2020–2023: nguồn không nêu có gồm đồng chi trả hay không (cột nhạt). % so năm trước chỉ tính giữa hai năm cùng phạm vi. Tỷ trọng = chi phí thuốc / tổng chi phí KCB BHYT cùng năm, theo số nguồn công bố.')});
  const meta = el('div', 'ps-meta'); cd.el.querySelector('.pw-src').before(meta);
  const render = v => {
    if (v === 'abs') { const axis = axisOf(A.map(r => r.period)); cd.sub.textContent = 'nghìn tỷ đồng · % so năm trước cùng phạm vi'; meta.textContent = 'Kỳ mới nhất: ' + latestTxt(A, 'year');
      const G = A.filter(r => r.cost_type === 'gom_dong_chi_tra'), N = A.filter(r => r.cost_type !== 'gom_dong_chi_tra'), yoy = yoyOf('drug_cost', {basis: 'year'});
      const nG = 'Gồm đồng chi trả', nN = 'Chưa nêu phạm vi đồng chi trả';
      draw(cd, {labels: axis, datasets: [bar(nN, valsOf(axis, N), 'rgba(134,28,82,.45)', {stack: 's'}), bar(nG, valsOf(axis, G), PLUM, {stack: 's'}),
        line('So năm trước', axis.map(p => yoy.has(p) ? yoy.get(p) : null), YOY, {yAxisID: 'y1', spanGaps: false})],
        fmt: {_: [1, 'nghìn tỷ đồng'], 'So năm trước': [1, '%', true]}, scales: {x: xAx({stacked: true}), y: yAx('nghìn tỷ đồng', {stacked: true}), y1: yAx('%', {position: 'right', beginAtZero: false, grid: {display: false}})}},
        {[nG]: metaOf(axis, G), [nN]: metaOf(axis, N)}); }
    else { const axis = axisOf(Sh.map(r => r.period)); cd.sub.textContent = '% tổng chi phí KCB BHYT'; meta.textContent = 'Kỳ mới nhất: ' + latestTxt(Sh, 'year');
      draw(cd, {labels: axis, datasets: [line('Tỷ trọng chi phí thuốc', valsOf(axis, Sh), PLUM, {spanGaps: false})], fmt: {_: [2, '%']}, scales: {x: xAx(), y: yAx('%', {beginAtZero: false})}}, {'Tỷ trọng chi phí thuốc': metaOf(axis, Sh)}); }
  };
  const views = [A.length >= 2 ? ['abs', 'Giá trị'] : null, Sh.length >= 2 ? ['share', 'Tỷ trọng'] : null].filter(Boolean);
  seg(cd, 'Đơn vị', views, views[0][0], render); render(views[0][0]);
  return cd;
}
const PARTCOL = [PLUM, NAVY, TEAL, GOLD, GREEN, LIGHT, SAND, GREY, RED];
function structureCard(sid, id, title, o = {}) {
  const L = OBS.filter(r => r.series_id === sid && r.data_status !== 'target'); if (!L.length) return null;
  const pers = [...new Set(L.map(r => r.period))].sort(), parts = [...new Set(L.map(r => r.part))];
  const per = pers.at(-1), last = L.filter(r => r.period === per);
  const cd = card(id, title, {cadence: o.cadence || 'annual', sub: o.sub || '% tổng', latest: longLab(per, L[0].basis), src: sources(L, 4), info: o.info});
  const col = Object.fromEntries(parts.map((p, i) => [p, PARTCOL[i % PARTCOL.length]]));
  if (pers.length >= 2) {
    draw(cd, {labels: pers.map(p => lab(p, L[0].basis)), titles: pers.map(p => longLab(p, L[0].basis)), datasets: parts.map(p => bar(p, pers.map(q => L.find(r => r.period === q && r.part === p)?.value ?? null), col[p], {stack: 's'})),
      fmt: {_: [1, o.unit || '%']}, scales: {x: xAx({stacked: true}), y: yAx(o.unit || '%', {stacked: true, ...(o.unit && o.unit !== '%' ? {} : {max: 100})})}});
  } else {
    if (cd.chart) cd.chart.destroy();
    cd.chart = new Chart(cd.canvas, {type: 'doughnut', data: {labels: last.map(r => r.part), datasets: [{data: last.map(r => r.value), backgroundColor: last.map(r => col[r.part]), borderColor: '#fff', borderWidth: 2}]},
      options: {responsive: true, maintainAspectRatio: false, cutout: '58%', plugins: {legend: {position: 'right', labels: {usePointStyle: true, boxWidth: 8, font, color: '#334155'}},
        tooltip: {callbacks: {label: x => `${x.label}: ${nf(x.raw, 1)} ${o.unit || '%'}`}}}}});
  }
  return cd;
}

/* ================= 5.4 Năng lực y tế & catalyst chính sách ================= */
function annualLine(sid, id, title, unit, color, o = {}) {
  const L = obs(sid, {basis: 'year'}), T = obs(sid, {basis: 'year', target: true}); if (L.length < 3) return null;
  const end = [L.at(-1).period, T.at(-1)?.period].filter(Boolean).sort().at(-1), axis = years(L[0].period, end);
  const cd = card(id, title, {cadence: 'annual', sub: unit + ' · theo năm', latest: latestTxt(L, 'year'), src: sources([...L, ...T]), info: o.info});
  const ds = [line(o.name || title, valsOf(axis, L), color, {spanGaps: false})];
  if (T.length) ds.push(dashed('Kế hoạch/mục tiêu', valsOf(axis, T)));
  draw(cd, {labels: axis, datasets: ds, fmt: {_: [1, unit]}, scales: {x: xAx(), y: yAx(unit, {beginAtZero: false})}}, {[o.name || title]: metaOf(axis, L), 'Kế hoạch/mục tiêu': metaOf(axis, T)});
  return cd;
}
function elderlyCard() {
  const W = obs('elderly_bhyt'), N = obs('elderly_total'), Z = obs('elderly_share_pop', {basis: 'year'}); if (!W.length && Z.length < 2) return null;
  const pairs = W.map(w => ({w, n: N.find(n => n.period === w.period && n.source_url === w.source_url) || N.find(n => n.period === w.period)})).filter(x => x.n);
  const cd = card('duoc-s-511', 'Người cao tuổi và độ phủ bảo hiểm y tế', {cadence: 'annual', sub: '', src: sources([...W, ...N, ...Z], 5),
    info: esc('Người cao tuổi: từ đủ 60 tuổi trở lên (Luật Người cao tuổi). "Chưa có BHYT" = tổng số người cao tuổi − số có BHYT, cùng kỳ công bố.')});
  const meta = el('div', 'ps-meta'); cd.el.querySelector('.pw-src').before(meta);
  const render = v => {
    if (v === 'cov') { cd.sub.textContent = 'triệu người'; meta.textContent = 'Kỳ mới nhất: ' + longLab(pairs.at(-1).w.period, pairs.at(-1).w.basis);
      if (pairs.length >= 2) draw(cd, {labels: pairs.map(x => lab(x.w.period, x.w.basis)), titles: pairs.map(x => longLab(x.w.period, x.w.basis)), datasets: [bar('Có BHYT', pairs.map(x => x.w.value), NAVY, {stack: 's'}), bar('Chưa có BHYT', pairs.map(x => +(x.n.value - x.w.value).toFixed(3)), SAND, {stack: 's'})], fmt: {_: [2, 'triệu người']}, scales: {x: xAx({stacked: true}), y: yAx('triệu người', {stacked: true})}});
      else { const x = pairs[0]; if (cd.chart) cd.chart.destroy();
        cd.chart = new Chart(cd.canvas, {type: 'doughnut', data: {labels: ['Có BHYT', 'Chưa có BHYT'], datasets: [{data: [x.w.value, +(x.n.value - x.w.value).toFixed(3)], backgroundColor: [NAVY, SAND], borderColor: '#fff', borderWidth: 2}]},
          options: {responsive: true, maintainAspectRatio: false, cutout: '60%', plugins: {legend: {position: 'right', labels: {usePointStyle: true, boxWidth: 8, font, color: '#334155'}}, tooltip: {callbacks: {label: c => `${c.label}: ${nf(c.raw, 2)} triệu người (${nf(c.raw / x.n.value * 100, 1)}%)`}}}}}); } }
    else { const axis = axisOf(Z.map(r => r.period)); cd.sub.textContent = '% tổng dân số · theo năm'; meta.textContent = 'Kỳ mới nhất: ' + latestTxt(Z, 'year');
      draw(cd, {labels: axis, datasets: [line('Người cao tuổi / dân số', valsOf(axis, Z), PLUM, {spanGaps: false})], fmt: {_: [1, '%']}, scales: {x: xAx(), y: yAx('%', {beginAtZero: false})}}, {'Người cao tuổi / dân số': metaOf(axis, Z)}); }
  };
  const views = [pairs.length ? ['cov', 'Độ phủ BHYT'] : null, Z.length >= 2 ? ['share', 'Tỷ trọng trong dân số'] : null].filter(Boolean); if (!views.length) return null;
  seg(cd, 'Góc nhìn', views, views[0][0], render); render(views[0][0]);
  return cd;
}
function healthCheckCard() {
  const P = obs('health_check_people'), R = obs('health_check_coverage', {basis: 'point'}), T = obs('health_check_coverage', {target: true}); if (P.length + R.length < 2) return null;
  // Mốc theo ngày công bố không đều nhau → trục x tuyến tính theo ngày (mốc "đến tháng" đặt ở ngày cuối tháng).
  const day = p => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?$/.exec(p); const d = m[3] ? Date.UTC(+m[1], m[2] - 1, +m[3]) : Date.UTC(+m[1], +m[2], 0); return d / 864e5; };
  const dl = v => { const d = new Date(v * 864e5); return d.getUTCDate() === 1 ? 'T' + (d.getUTCMonth() + 1) : `${d.getUTCDate()}/${d.getUTCMonth() + 1}`; };
  const pl = p => /^\d{4}-\d\d$/.test(p) ? 'T' + +p.slice(5) + '/' + p.slice(0, 4) : p.slice(8) + '/' + p.slice(5, 7) + '/' + p.slice(0, 4);
  const pts = L => L.map(r => ({x: day(r.period), y: r.value, r}));
  const all = [...P, ...R].map(r => r.period).sort((a, b) => day(a) - day(b)), lastP = all.at(-1);
  const tg = T.filter(r => r.period === lastP.slice(0, 4)).at(-1);
  const cd = card('duoc-s-512', 'Tiến độ khám sức khỏe định kỳ, sàng lọc toàn dân', {cadence: 'monthly', sub: 'triệu người · % dân số · cộng dồn năm 2026', latest: pl(lastP), src: sources([...P, ...R, ...T], 5),
    info: esc('Số người đã được khám sức khỏe định kỳ hoặc khám sàng lọc miễn phí theo Nghị quyết 72-NQ/TW, cộng dồn trong năm, theo số Bộ Y tế công bố tại từng mốc. Trục ngang theo ngày thật của mốc. Mục tiêu vẽ nét đứt riêng, không gộp với số thực hiện.')
      + (T.length ? ' Mục tiêu: ' + esc(T.map(r => `${r.period}: ${nf(r.value, 0)}% (${r.evidence_quote.slice(0, 120)})`).join('; ')) : '')});
  const x0 = Math.min(...all.map(day)) - 10, x1 = Math.max(Date.UTC(+lastP.slice(0, 4), 11, 31) / 864e5, Math.max(...all.map(day)) + 10);
  const tip = r => r ? {status: r.data_status, note: [r.note, r.source_document].filter(Boolean).join(' · ')} : null;
  const ds = [bar('Số người đã khám', pts(P), TEAL, {barThickness: 22}), line('Tỷ lệ dân số', pts(R), NAVY, {yAxisID: 'y1', spanGaps: true})];
  if (tg) ds.push(dashed(`Mục tiêu hết ${tg.period}`, [{x: x0, y: tg.value}, {x: x1, y: tg.value}], TARGET, {yAxisID: 'y1', pointRadius: 0}));
  if (cd.chart) cd.chart.destroy();
  cd.chart = new Chart(cd.canvas, {type: 'bar', data: {datasets: ds}, options: {responsive: true, maintainAspectRatio: false, animation: {duration: 250}, parsing: {xAxisKey: 'x', yAxisKey: 'y'},
    interaction: {mode: 'nearest', axis: 'x', intersect: false},
    plugins: {legend: {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8, boxHeight: 8, font, color: '#334155'}},
      tooltip: {callbacks: {title: it => { const r = it[0].raw?.r; return r ? 'Đến ' + pl(r.period) : ''; },
        label: x => x.raw?.r ? `${x.dataset.label}: ${nf(x.raw.y, x.dataset.yAxisID === 'y1' ? 1 : 2)} ${x.dataset.yAxisID === 'y1' ? '%' : 'triệu người'}` : `${x.dataset.label}: ${nf(x.raw.y, 0)}%`,
        afterLabel: x => { const m = tip(x.raw?.r); return m && m.status !== 'actual' ? 'Số ' + STATUS[m.status] : (x.raw?.r?.note || ''); }}}},
    scales: {x: {type: 'linear', min: x0, max: x1, grid: {display: false}, border: {color: '#D6DDE8'}, ticks: {color: '#64748B', font, callback: v => dl(v)}, afterBuildTicks: ax => { const out = []; const a = new Date(ax.min * 864e5); for (let y = a.getUTCFullYear(), m = a.getUTCMonth() + 1; ; m === 11 ? (y++, m = 0) : m++) { const v = Date.UTC(y, m, 1) / 864e5; if (v > ax.max) break; out.push({value: v}); } ax.ticks = out; }},
      y: yAx('triệu người'), y1: yAx('%', {position: 'right', grid: {display: false}, max: 100})}}});
  return cd;
}
function groupGrowthCard() {
  const L = OBS.filter(r => r.series_id === 'kcb_cost_growth_by_group'); if (L.length < 3) return null;
  const pers = [...new Set(L.map(r => r.period))].sort().reverse();
  const cd = card('duoc-s-520', 'Tăng trưởng chi phí KCB BHYT theo nhóm chi phí', {cadence: 'annual', sub: '', latest: longLab(pers[0], 'ytd'), src: sources(L, 3),
    info: esc('Tăng trưởng chi phí theo từng nhóm so với cùng kỳ năm trước, theo số BHXH Việt Nam (Trung tâm Kiểm soát thanh toán BHXH, BHYT điện tử) công bố. Mỗi kỳ giữ đúng cách chia nhóm của nguồn (9T/2025 tách xét nghiệm và chẩn đoán hình ảnh; 11T/2025 gộp), không ghép nhóm giữa hai kỳ. ')
      + esc(pers.map(p => `${longLab(p, 'ytd')}: ${L.find(r => r.period === p).scope}`).join('; ') + '.')});
  const render = per => { const rows = L.filter(r => r.period === per).sort((a, b) => b.value - a.value); cd.sub.textContent = '% so cùng kỳ · lũy kế ' + longLab(per, 'ytd');
    draw(cd, {labels: rows.map(r => r.part), datasets: [bar('So cùng kỳ', rows.map(r => r.value), rows.map(r => /^Tổng/.test(r.part) ? NAVY : r.part === 'Thuốc' ? PLUM : LIGHT), {maxBarThickness: 22})],
      fmt: {_: [1, '%', true]}, options: {indexAxis: 'y', plugins: {legend: {display: false}}},
      scales: {x: yAx('%'), y: xAx({ticks: {color: '#334155', font, autoSkip: false}})}}, {'So cùng kỳ': rows.map(r => ({status: r.data_status, note: noteOf(r)}))}); };
  seg(cd, 'Kỳ', pers.map(p => [p, lab(p, 'ytd')]), pers[0], render); render(pers[0]);
  return cd;
}
function hanoiDrugCard() {
  const L = obs('hn_drug_cost', {basis: 'ytd'}); if (!L.length) return null;
  const per = L.map(r => r.period).sort().at(-1), R = L.filter(r => r.period === per), tot = R.find(r => /^Tổng/.test(r.part)), grp = R.filter(r => r !== tot);
  if (!tot || !grp.length) return null;
  const rest = +(tot.value - grp.reduce((s, r) => s + r.value, 0)).toFixed(3);
  const labels = [...grp.map(r => r.part), 'Nhóm khác (tổng − nhóm nêu tên)'], vals = [...grp.map(r => r.value), rest];
  const cd = card('duoc-s-514', 'Chi phí thuốc BHYT theo nhóm điều trị tại Hà Nội', {sub: `nghìn tỷ đồng · lũy kế ${longLab(per, 'ytd')} · TP. Hà Nội`, latest: longLab(per, 'ytd'), src: sources(R, 2),
    info: esc(`Phạm vi địa lý: TP. Hà Nội, số BHXH TP. Hà Nội, không phải số toàn quốc. Tổng chi phí thuốc tân dược ${nf(tot.value, 3)} nghìn tỷ đồng (nguồn ghi "gần 9.876 tỷ"); nguồn chỉ nêu riêng nhóm thuốc điều trị ung thư và điều hòa miễn dịch (khoảng 3.452 tỷ, ≈35%). "Nhóm khác" = tổng − nhóm nêu tên, không phải số nguồn chia nhóm. Nguồn không nêu đây là chi đề nghị thanh toán hay quỹ đã chi.`)});
  if (cd.chart) cd.chart.destroy();
  cd.chart = new Chart(cd.canvas, {type: 'doughnut', data: {labels, datasets: [{data: vals, backgroundColor: [PLUM, SAND], borderColor: '#fff', borderWidth: 2}]},
    options: {responsive: true, maintainAspectRatio: false, cutout: '58%', plugins: {legend: {position: 'right', labels: {usePointStyle: true, boxWidth: 8, font, color: '#334155'}},
      tooltip: {callbacks: {label: x => `${x.label}: ${nf(x.raw, 2)} nghìn tỷ đồng (${nf(x.raw / tot.value * 100, 0)}%)`, afterLabel: x => x.dataIndex === labels.length - 1 ? 'Tính = tổng tân dược − nhóm nêu tên' : 'Nguồn ghi "khoảng"'}}}}});
  return cd;
}

/* ---------- Dựng ---------- */
function build() {
  host.replaceChildren();
  const add = (sec, ...rows) => { const rs = rows.filter(Boolean); if (rs.length) { rs.forEach(r => sec.append(r)); host.append(sec); } };
  add(section('duoc-ps-1', '5.1', 'Bảo hiểm y tế & khả năng chi trả'), row(participantsCard(), coverageCard()), row(budgetCard(), provinceBudgetCard()));
  add(section('duoc-ps-2', '5.2', 'Nhu cầu khám chữa bệnh'), row(flowCard('kcb_visits', 'duoc-s-504', 'Lượt khám chữa bệnh BHYT', 'triệu lượt', 2), flowCard('kcb_cost', 'duoc-s-505', 'Chi phí khám chữa bệnh BHYT', 'nghìn tỷ đồng', 2)), row(perVisitCard(), mixCard()));
  const niche = (S.meta?.['drug-spend.json']?.niche || []).map((n, i) => structureCard(n.series_id, 'duoc-s-5' + (20 + i), n.title, n)).filter(Boolean);
  const drugRows = [drugCard(), structureCard('kcb_cost_structure', 'duoc-s-509', 'Cơ cấu chi phí khám chữa bệnh BHYT', {sub: '% tổng chi phí KCB BHYT đề nghị thanh toán', info: esc('Tỷ trọng các nhóm chi phí trong tổng chi phí KCB BHYT đề nghị thanh toán (84.765,8 tỷ đồng 6 tháng 2026), số Vụ BHYT – Bộ Y tế nêu tại hội thảo 12/11/2026; tổng các phần bằng 100%.')}), groupGrowthCard(), hanoiDrugCard(), ...niche];
  const rr = []; for (let i = 0; i < drugRows.filter(Boolean).length; i += 2) rr.push(row(...drugRows.filter(Boolean).slice(i, i + 2)));
  add(section('duoc-ps-3', '5.3', 'Chi tiêu dược phẩm'), ...rr);
  const capRows = [annualLine('beds_per_10k', 'duoc-s-510a', 'Số giường bệnh trên 10.000 dân', 'giường/vạn dân', NAVY, {name: 'Giường bệnh/vạn dân', info: esc('Theo số Bộ Y tế, Cục Thống kê công bố; định nghĩa giường bệnh ghi ở nguồn (thực hiện hay kế hoạch ghi trong tooltip).')}),
    annualLine('doctors_per_10k', 'duoc-s-510b', 'Số bác sĩ trên 10.000 dân', 'bác sĩ/vạn dân', TEAL, {name: 'Bác sĩ/vạn dân', info: esc('Theo số Bộ Y tế, Cục Thống kê công bố.')}),
    elderlyCard(), healthCheckCard()].filter(Boolean);
  const cr = []; for (let i = 0; i < capRows.length; i += 2) cr.push(row(...capRows.slice(i, i + 2)));
  add(section('duoc-ps-4', '5.4', 'Năng lực y tế & catalyst chính sách'), ...cr);
}
try { build(); } catch (e) { console.error('pharma-social', e); }
// Chart.js đo kích thước khi thẻ còn ẩn → vẽ lại khi sub-tab mở.
window.addEventListener('resize', () => host.querySelectorAll('canvas').forEach(c => { const ch = Chart.getChart(c); if (ch && c.offsetParent) ch.resize(); }));
})();
