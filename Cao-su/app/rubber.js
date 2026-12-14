/* Dashboard ngành Cao su (Cao-su/, 26/11/2026) theo khung trang Điện / Phân bón, viết sẵn bố cục cuối.
   Trình tự đọc: giá → lượng & tồn kho → biên lợi nhuận → tiền mặt.
   - Tổng quan ngành: Bản tin dữ liệu (4 ô: SVR 10, TSR 20, lượng và đơn giá xuất khẩu so cùng kỳ), 00 Bản đồ ngành (0.1 chuỗi giá trị
     ValueChain, 0.2–0.4 bản đồ vùng trồng app/rubber-map.js từ 30/11/2026),
     01 Doanh nghiệp niêm yết.
   - Bức tranh ngành: 01 Giá cao su · 02 Xuất khẩu Việt Nam · 03 Cầu Trung Quốc · 04 Cung & tồn kho · 05 Doanh nghiệp: ASP & biên
     (03–05 ở app/rubber-more.js, dựng từ khối nhập tay có nguồn).
   - Tài chính ngành: app/rubber-finance.js.
   Chart vẽ bằng ChartTypes (Số kỳ, Bảng, Tùy chỉnh); dòng "Nguồn:" hiện sẵn dưới mọi chart. Chỉ mô tả dữ liệu.
   Dữ liệu: window.RUBBER_DATA (scripts/build_rubber.py).
   28/11/2026 khung chuẩn Điện (DASHBOARD_WORKFLOW.md §42): Tổng quan chỉ còn 00 Bản đồ ngành; Bức tranh 01 Giá · 02 Xuất khẩu · 03 Cầu Trung Quốc ·
   04 Cung & tồn kho, mỗi câu hỏi có .pp-main → .pp-sup1 → .pp-more (mainify); sub-tab 05 Doanh nghiệp (số doanh nghiệp) và cs-04 dời sang
   Tài chính ngành #mt14 (link cũ #mt3) › 02 Doanh nghiệp niêm yết (+ app/listed-compare.js); 03 Định giá do app/peer-valuation.js thêm. */
(() => {
'use strict';
const D = window.RUBBER_DATA;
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
const C = {navy: '#1D2678', blue: '#2938A8', teal: '#2a9fa3', gold: '#c98a00', plum: '#861C52', grey: '#3d4653', sky: '#8997D6', slate: '#5a6682', bronze: '#b8801f', green: '#3f8f5a'};
const YEARC = ['#C9D0EE', '#8997D6', '#4B5BD4', '#1D2678'];
const a = (href, t) => `<a href="${href}" target="_blank" rel="noopener">${t}</a>`;
const SRC = {
  wb: a('https://www.worldbank.org/en/research/commodity-markets', 'World Bank · Pink Sheet'),
  arbc: a('https://aseanrubber.net/arbc/index.php/rubber-prices/arbc-prices', 'ARBC · giá ngày hội viên (VRA, TRA, GAPKINDO, MRE, RTAS)'),
  sina: a('https://finance.sina.com.cn/futures/quotes/RU0.shtml', 'SHFE / INE qua Sina Finance (HĐ liên tục)'),
  ecb: a('https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html', 'ECB tỷ giá tham chiếu'),
  customs: a('https://www.customs.gov.vn/index.jsp?pageId=4&cid=1294', 'Cục Hải quan · số liệu thống kê'),
  comtrade: a('https://comtradeplus.un.org/', 'UN Comtrade (Trung Quốc khai báo)'),
  vnd: a('https://api-finfo.vndirect.com.vn/v4/financial_statements', 'BCTC hợp nhất theo quý (VNDirect finfo)'),
  ar: 'Báo cáo thường niên, website doanh nghiệp',
};
const recs = k => (S[k] && S[k].records) || [];
const last = k => recs(k).at(-1);
const val = (k, d) => { const r = recs(k).find(x => x.date === d); return r ? r.value : null; };
const ymAdd = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const yoy = (k, d) => { const x = val(k, d), b = val(k, ymAdd(d, -12)); return fin(x) && fin(b) && b ? (x / b - 1) * 100 : null; };
const months = (from, to) => { const out = []; for (let m = from; m <= to; m = ymAdd(m, 1)) out.push(m); return out; };
const sumYtd = (k, y, M) => { let s = 0; for (let m = 1; m <= M; m++) { const v = val(k, `${y}-${String(m).padStart(2, '0')}`); if (!fin(v)) return null; s += v; } return s; };

/* ---------- thẻ chart (cùng cấu trúc thẻ của Điện) ---------- */
function card(id, title, o = {}) {
  const c = el('div', 'card pp-card fs-share-host' + (o.cls ? ' ' + o.cls : ''));
  c.dataset.blockId = id; c.dataset.updateKind = o.kind || 'public'; c.dataset.cadence = o.cadence || 'monthly'; c.dataset.refreshStatus = 'loaded';
  c.innerHTML = `<div class="chart-title">${esc(title)}${o.info ? '<button class="chart-info-button fb-info-btn" type="button" aria-expanded="false" aria-label="Cách đọc, cách tính">ⓘ</button>' : ''}</div>`
    + (o.sub ? `<div class="chart-sub">${o.sub}</div>` : '') + (o.info ? `<div class="fb-info" hidden>${o.info}</div>` : '')
    + `<div class="cs-ctl"></div><div class="pp-host" id="${id}-host"></div><div class="pw-src">Nguồn: ${o.source || ''}</div>` + (o.note ? `<div class="pw-src-note">${esc(o.note)}</div>` : '');
  const b = c.querySelector('.fb-info-btn');
  if (b) b.addEventListener('click', () => { const i = c.querySelector('.fb-info'); i.hidden = !i.hidden; b.setAttribute('aria-expanded', String(!i.hidden)); });
  return {el: c, host: c.querySelector('.pp-host'), ctl: c.querySelector('.cs-ctl')};
}
function chart(host, key, categories, series, o = {}) {
  const model = {key, categories, series: series.map(s => ({...s, values: s.values.map(v => fin(v) ? Math.round(v * 100) / 100 : null)})), unit: o.unit || '', digits: o.digits ?? 0,
    stackable: !!o.stackable, native: o.native || 'line', zeroBase: o.zeroBase !== false, aria: o.aria || key, flatTicks: !!o.flatTicks};
  if (o.native === 'line' || !o.native) model.series.forEach(s => { s.kind = s.kind || 'line'; });
  if (!window.ChartTypes) return;
  host.innerHTML = '';
  ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, model.native); });
}
// Nút chọn trong card (cùng kiểu pf-seg của Tài chính ngành).
function seg(c, name, opts, cur, on) {
  const w = el('div', 'pf-seg pf-box'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', name);
  const multi = Array.isArray(cur), st = multi ? new Set(cur) : {v: cur};
  const paint = () => w.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(multi ? st.has(b.dataset.k) : b.dataset.k === st.v)));
  opts.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.dataset.k = k; b.addEventListener('click', () => {
    if (multi) { if (st.has(k) && st.size > 1) st.delete(k); else st.add(k); on([...st]); } else { st.v = k; on(k); } paint(); }); w.append(b); });
  paint(); c.ctl.append(w); return w;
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
function seasonal(host, key, k, years, o = {}) {
  const cats = Array.from({length: 12}, (_, i) => `T${String(i + 1).padStart(2, '0')}`);
  const cols = YEARC.slice(-years.length);
  chart(host, key, cats, years.map((y, j) => ({name: String(y), color: cols[j], kind: o.native === 'line' ? 'line' : 'bar', values: cats.map((_, i) => val(k, `${y}-${String(i + 1).padStart(2, '0')}`))})),
    {unit: o.unit, digits: o.digits, native: o.native || 'bar', zeroBase: o.zeroBase});
}
// Thác nước (cột nổi): bước đầu/cuối là mốc tuyệt đối, bước giữa là phần cộng thêm.
function waterfall(host, steps, o = {}) {
  if (!window.Chart) return;
  let run = 0;
  const bars = steps.map(s => { if (s.total) { run = s.value; return [0, s.value]; } const a0 = run; run += s.value; return [a0, run]; });
  const f = v => nf(v, o.digits ?? 1);
  host.innerHTML = '<div class="ct-canvas" style="position:relative;height:280px"><canvas role="img"></canvas></div>';
  new Chart(host.querySelector('canvas'), {type: 'bar', data: {labels: steps.map(s => s.label), datasets: [{data: bars, borderRadius: 3, maxBarThickness: 70,
    backgroundColor: steps.map(s => s.total ? C.navy : s.value >= 0 ? C.teal : C.plum)}]},
    options: {responsive: true, maintainAspectRatio: false, animation: {duration: 250}, scales: {x: {grid: {display: false}, ticks: {color: '#64748B'}}, y: {beginAtZero: o.zero !== false, grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B'}}},
      plugins: {legend: {display: false}, tooltip: {backgroundColor: '#1D2678', callbacks: {label: x => { const s = steps[x.dataIndex]; return (s.total ? '' : s.value >= 0 ? '+' : '') + f(s.value) + ' ' + (o.unit || ''); }}}}},
    plugins: [{id: 'wfLabels', afterDatasetsDraw(ch) { const c = ch.ctx; c.save(); c.font = '600 11px Inter,Arial,sans-serif'; c.fillStyle = '#334155'; c.textAlign = 'center';
      ch.getDatasetMeta(0).data.forEach((p, i) => { const s = steps[i]; c.fillText((s.total ? '' : s.value >= 0 ? '+' : '−') + f(Math.abs(s.value)), p.x, Math.min(p.y, p.base) - 5); }); c.restore(); }}]});
}
const panel = (num, q, sub) => el('section', 'pp-panel pp-q', `<header class="pp-ph"><span class="pp-num">${num}</span><div><h3>${esc(q)}</h3>${sub ? `<p>${sub}</p>` : ''}</div></header>`);
const two = (...cards) => { const g = el('div', 'grid two g2'); cards.forEach(c => g.append(c.el || c)); return g; };
function kpi(label, value, unit, delta, sub, spark, color) {
  const k = el('div', 'kpi pp-kpi', `<div class="label l">${esc(label)}</div><div class="value v">${value}${unit ? `<small> ${esc(unit)}</small>` : ''}</div><div class="delta pp-neutral">${delta || ''}</div><div class="sub s">${sub || ''}</div><div class="fb-spark"></div>`);
  if (spark && window.ChartTypes) requestAnimationFrame(() => ChartTypes.spark(k.querySelector('.fb-spark'), spark, color || C.blue));
  return k;
}
const kpiRow = items => { const g = el('section', 'grid kpis pp-kpis'); items.filter(Boolean).forEach(i => g.append(i)); return g; };
const tail = (k, n) => recs(k).slice(-n).map(r => r.value);
const lastYears = (k, n) => [...new Set(recs(k).map(r => r.date.slice(0, 4)))].slice(-n);
// Bình quân tháng (MTD) của tháng gần nhất so cùng tháng năm trước, cho chuỗi ARBC ngày.
function mtdYoy(k) {
  const m = last(k + '_m'); if (!m) return {};
  const p = val(k + '_m', ymAdd(m.date, -12));
  if (m.status === 'MTD') {  // tháng chưa đủ: so cùng số ngày đầu tháng của năm trước (không so với cả tháng)
    const cd = recs(k).filter(r => r.date.startsWith(m.date)), dMax = cd.length ? +cd.at(-1).date.slice(8, 10) : 0, py = ymAdd(m.date, -12);
    const pv = recs(k).filter(r => r.date.startsWith(py) && +r.date.slice(8, 10) <= dMax && fin(r.value)).map(r => r.value);
    if (pv.length >= 3) return {m, y: (m.value / (pv.reduce((s, x) => s + x, 0) / pv.length) - 1) * 100, n: m.n, mtd: true};
  }
  return {m, y: fin(p) && p ? (m.value / p - 1) * 100 : null, n: m.n, mtd: m.status === 'MTD'};
}
const mtdTag = x => x.mtd && x.n ? ` (${x.n} ngày đầu tháng)` : '';
function flow(p, key, steps) {
  const bar = el('nav', 'pp-flow'); bar.setAttribute('aria-label', 'Các khâu trong sub-tab');
  bar.innerHTML = steps.map(([id, k, t], i) => `${i ? '<span class="pp-flow-ar" aria-hidden="true">→</span>' : ''}<a href="#mt2-pp-${key}-${id}" class="pp-flow-s" data-pp-stage="mt2-pp-${key}-${id}"><small>${k}</small><b>${esc(t)}</b></a>`).join('');
  bar.addEventListener('click', e => { const x = e.target.closest('[data-pp-stage]'); if (x) { e.preventDefault(); document.getElementById(x.dataset.ppStage)?.scrollIntoView({behavior: 'smooth', block: 'start'}); } });
  p.append(bar);
}
function stage(p, key, id, k, t) { const h = el('div', 'pp-stage', `<span>${k}</span><h3>${esc(t)}</h3>`); h.id = `mt2-pp-${key}-${id}`; p.append(h); }
function renum(p, n) { p.querySelectorAll(':scope>.pp-panel .pp-num').forEach((x, i) => { x.textContent = `${n}.${i + 1}`; }); }

/* =========================== TỔNG QUAN NGÀNH =========================== */
function brief() {
  const host = $('#dataBrief'); if (!host) return;
  const sv = last('vn_svr10'), svx = mtdYoy('vn_svr10'), {m: svm, y: svy} = svx, t = last('wb_tsr20'), q = last('exp_q'), px = last('exp_px');
  const lead = `SVR 10 Việt Nam ngày ${dL(sv.date)} ${nf(sv.value, 1)} US cent/kg (${nf(sv.value * 10)} USD/tấn), bình quân ${mL(svm.date)}${mtdTag(svx)} ${sg(svy)}% so cùng kỳ; `
    + `TSR 20 thế giới ${mL(t.date)} ${nf(t.value, 2)} USD/kg (${sg(yoy('wb_tsr20', t.date))}%); xuất khẩu cao su ${mL(q.date)} ${nf(q.value, 1)} nghìn tấn (${sg(yoy('exp_q', q.date))}%), `
    + `đơn giá ${nf(px.value)} USD/tấn (${sg(yoy('exp_px', px.date))}%).`;
  const tiles = [
    ['SVR 10 Việt Nam', nf(sv.value, 1), 'US cent/kg', `${dL(sv.date)} · bình quân ${mL(svm.date)}${mtdTag(svx) || ' (đến ngày)'} ${sg(svy)}% so cùng kỳ`, tail('vn_svr10', 250), C.blue, SRC.arbc],
    ['TSR 20 thế giới', nf(t.value, 2), 'USD/kg', `${sg(yoy('wb_tsr20', t.date))}% so cùng kỳ · ${mL(t.date)}`, tail('wb_tsr20', 36), C.navy, SRC.wb],
    ['Lượng xuất khẩu Việt Nam', nf(q.value, 1), 'nghìn tấn', `${sg(yoy('exp_q', q.date))}% so cùng kỳ · ${mL(q.date)}${q.status === 'sơ bộ' ? ' (sơ bộ)' : ''}`, tail('exp_q', 36), C.teal, SRC.customs],
    ['Đơn giá xuất khẩu', nf(px.value), 'USD/tấn', `${sg(yoy('exp_px', px.date))}% so cùng kỳ · ${mL(px.date)}`, tail('exp_px', 36), C.gold, SRC.customs + '; tự tính trị giá ÷ lượng'],
  ];
  host.innerHTML = `<div class="db-l"><div class="db-k"><span class="db-dot"></span>Bản tin dữ liệu</div><div class="db-tk">Cao su</div><p class="db-lead">${esc(lead)}</p></div><div class="db-r"></div>`;
  tiles.forEach(([tt, v, un, s, sp, col, src]) => {
    const c = el('div', 'db-c card', `<div class="db-ch">${esc(tt)}</div><div class="db-v">${v}<span class="db-u">${esc(un)}</span></div><div class="db-s">${esc(s)}</div><div class="db-spark"></div><div class="pw-src">Nguồn: ${src}</div>`);
    host.querySelector('.db-r').append(c);
    if (window.ChartTypes) requestAnimationFrame(() => ChartTypes.spark(c.querySelector('.db-spark'), sp, col));
  });
}
// 30/11/2026 (người dùng): chuỗi giá trị đứng đầu 00 Bản đồ ngành (0.1); bản đồ vùng trồng (app/rubber-map.js, SectorBoot 20) nối sau, 0.2–0.4.
function overview() {
  const pane = $('#cs-ov-map'); if (!pane) return;
  // 02/12/2026: 3 sơ đồ 0.1 Chuỗi giá trị · 0.2 Tài sản vườn cây · 0.3 Hệ sinh thái thị trường (app/rubber-chain.js) thay sơ đồ ValueChain cũ.
  if (window.RubberChain) RubberChain.build(pane);
}
// Doanh nghiệp niêm yết (cs-04): 28/11/2026 dời từ Tổng quan › 01 sang Tài chính ngành › 02, câu 2.1.
function listed() {
  const pane = $('#cs-fin-listed'); if (!pane || !E) return;
  const i = F.periods.length - 1, T = m => E.total(m, E.tickers, 'ttm').per;
  const rev = T('revenue'), np = T('npat_parent'), gr = T('gross'), ot = T('other'), cfo = T('cfo');
  const box = el('div', 'card fb-co-wrap'); box.dataset.blockId = 'cs-04'; box.dataset.updateKind = 'public'; box.dataset.cadence = 'quarterly';
  box.innerHTML = `<div class="chart-title">Doanh nghiệp niêm yết</div><div class="chart-sub">4 quý gần nhất đến ${qL(F.periods[i])} · tỷ đồng · đường nhỏ: LNST cổ đông mẹ 12 quý</div><div class="fb-co-filter" hidden></div><div class="fb-co-grid"></div><div class="pw-src">Nguồn: ${SRC.vnd}; tự tính</div>`;
  const grid = box.querySelector('.fb-co-grid'), gl = Object.fromEntries(F.groups.map(g => [g.id, g]));
  const rows = F.companies.map(c => ({...c, r: rev[c.ticker][i], p: np[c.ticker][i], m: fin(gr[c.ticker][i]) && rev[c.ticker][i] ? gr[c.ticker][i] / rev[c.ticker][i] * 100 : null, o: ot[c.ticker][i]}))
    .sort((x, y) => (F.groups.findIndex(g => g.id === x.group) - F.groups.findIndex(g => g.id === y.group)) || ((y.r ?? 0) - (x.r ?? 0)));
  rows.forEach(c => {
    const g = gl[c.group], t = el('div', 'fb-co', `<div class="fb-co-h"><b>${c.ticker}</b><span class="fb-co-g" style="--c:${g.color}">${esc(g.label)}</span></div><p>${esc(c.note || '')}</p>
      <dl><div><dt>Doanh thu</dt><dd>${nf(c.r)}</dd></div><div><dt>LNST cổ đông mẹ</dt><dd>${nf(c.p)}</dd></div><div><dt>Biên gộp</dt><dd>${nf(c.m, 1)}%</dd></div><div><dt>Lợi nhuận khác</dt><dd>${nf(c.o)}</dd></div></dl><div class="fb-spark"></div>`);
    t.dataset.code = c.ticker; grid.append(t);
    if (window.ChartTypes) requestAnimationFrame(() => ChartTypes.spark(t.querySelector('.fb-spark'), F.data[c.ticker].npat_parent.slice(-12), g.color));
  });
  const q = panel('·', 'Doanh nghiệp nào lớn nhất, lãi nhất trong ngành cao su?'); q.append(box); pane.append(q);
  document.addEventListener('vc:select', e => {
    const codes = e.detail?.codes, f = box.querySelector('.fb-co-filter');
    grid.querySelectorAll('.fb-co').forEach(t => { t.hidden = !!codes && !codes.includes(t.dataset.code); });
    f.hidden = !codes; f.innerHTML = codes ? `Đang lọc theo <b>${esc(e.detail.label)}</b> · <button type="button">Bỏ lọc</button>` : '';
    f.querySelector('button')?.addEventListener('click', () => document.dispatchEvent(new CustomEvent('vc:select', {detail: {}})));
  });
}

/* =========================== BỨC TRANH NGÀNH =========================== */
const ARBC = [['vn_svr10', 'SVR 10 Việt Nam', C.navy], ['th_str20', 'STR 20 Thái Lan', C.teal], ['my_smr20', 'SMR 20 Malaysia', C.gold], ['id_sir20', 'SIR 20 Indonesia', C.plum],
  ['sg_tsr20', 'TSR 20 Singapore', C.sky], ['th_rss3', 'RSS 3 Thái Lan', C.grey], ['sg_rss3', 'RSS 3 Singapore', C.slate]];
const PIC = {
  policy() {
    const root = $('#rubber-policy'); if (root && window.CS_POLICY_MOUNT) window.CS_POLICY_MOUNT(root);
  },
  price() {
    const p = $('#cs-pp-price'), t = last('wb_tsr20'), sv = last('vn_svr10'), sm = last('my_smr20'), ru = last('shfe_ru');
    const svx = mtdYoy('vn_svr10'), smx = mtdYoy('my_smr20'), {y: svy, m: svm} = svx, {y: smy} = smx;
    const ruy = (() => { const b = val('shfe_ru_m', ymAdd(last('shfe_ru_m').date, -12)); return fin(b) ? (last('shfe_ru_m').value / b - 1) * 100 : null; })();
    p.append(kpiRow([
      kpi('SVR 10 Việt Nam · ' + dL(sv.date), nf(sv.value, 1), 'US cent/kg', `bình quân ${mL(svm.date)}${mtdTag(svx)} ${sg(svy)}% so cùng kỳ`, `= ${nf(sv.value * 10)} USD/tấn · VRA`, tail('vn_svr10', 250), C.navy),
      kpi('SMR 20 Malaysia · ' + dL(sm.date), nf(sm.value, 1), 'US cent/kg', `bình quân tháng${mtdTag(smx)} ${sg(smy)}% so cùng kỳ`, `= ${nf(sm.value * 10)} USD/tấn · MRE`, tail('my_smr20', 250), C.gold),
      kpi('TSR 20 thế giới · ' + mL(t.date), nf(t.value, 2), 'USD/kg', `${sg(yoy('wb_tsr20', t.date))}% so cùng kỳ`, 'bình quân tháng · World Bank', tail('wb_tsr20', 36), C.blue),
      kpi('SHFE RU · ' + dL(ru.date), nf(ru.value), 'CNY/tấn', `bình quân tháng ${sg(ruy)}% so cùng kỳ`, 'giá thanh toán HĐ liên tục', tail('shfe_ru', 250), C.plum)]));
    flow(p, 'price', [['world', 'Thế giới', 'TSR 20 & RSS 3'], ['region', 'Khu vực', 'Giá ngày theo grade'], ['fut', 'Sàn tương lai', 'SHFE • INE'], ['syn', 'Thay thế', 'Cao su tổng hợp, dầu']]);
    // --- Thế giới
    stage(p, 'price', 'world', 'Thế giới', 'TSR 20 & RSS 3');
    const q1 = panel('·', 'Giá cao su thế giới đang ở đâu so với các năm trước?');
    const c1 = card('cs-10', 'TSR 20 và RSS 3 — bình quân tháng', {sub: 'USD/kg · World Bank Pink Sheet', source: SRC.wb,
      info: 'World Bank: TSR 20 là giá SGX/SICOM, RSS 3 là giá Singapore, bình quân tháng; công bố đầu tháng sau. Nút: mức giá, % so cùng tháng năm trước, chỉ số 100 tại tháng đầu của khung.'});
    p.append(q1);
    const L1 = months('2019-01', t.date); let v1 = 'lvl';
    const d1 = () => {
      const base = k => { const r = val(k, L1[0]); return v => fin(v) && r ? v / r * 100 : null; };
      const vals = k => v1 === 'yoy' ? L1.map(m => yoy(k, m)) : v1 === 'idx' ? L1.map(m => base(k)(val(k, m))) : L1.map(m => val(k, m));
      chart(c1.host, 'cs-10-' + v1, L1.map(mL), [{name: 'TSR 20', color: C.navy, values: vals('wb_tsr20')}, {name: 'RSS 3', color: C.gold, values: vals('wb_rss3')}],
        {unit: v1 === 'yoy' ? '%' : v1 === 'idx' ? 'chỉ số' : 'USD/kg', digits: v1 === 'lvl' ? 2 : 1, zeroBase: v1 === 'yoy'});
    };
    seg(c1, 'Cách xem', [['lvl', 'Mức giá'], ['yoy', '% so cùng kỳ'], ['idx', `Chỉ số 100 = ${mL(L1[0])}`]], v1, k => { v1 = k; d1(); }); d1();
    const c2 = card('cs-11', 'Chênh RSS 3 − TSR 20', {sub: 'USD/tấn · bình quân tháng', source: SRC.wb + '; tự tính',
      info: 'RSS 3 (tờ xông khói) và TSR 20 (cao su khối) là hai benchmark khác nhau về grade, phương thức định giá và thị trường; chênh lệch không phải một khoản lãi có thể thu được.'});
    const L2 = recs('wb_spread').filter(r => r.date >= '2019-01');
    const ys = lastYears('wb_tsr20', 4), c3 = card('cs-12', 'TSR 20 — so cùng tháng', {sub: 'USD/kg · bình quân tháng', source: SRC.wb});
    q1.append(c1.el, c3.el);  // 28/11/2026: so cùng tháng là chart phụ của câu 1.1
    const q2 = panel('·', 'RSS 3 đắt hơn TSR 20 bao nhiêu?');
    q2.append(c2.el); p.append(q2);
    if (window.ChartTypes) ChartTypes.balance(c2.host, {labels: L2.map(r => mL(r.date)), values: L2.map(r => r.value), digits: 0, unit: 'USD/tấn', posColor: C.gold, negColor: C.plum});
    seasonal(c3.host, 'cs-12', 'wb_tsr20', ys, {unit: 'USD/kg', digits: 2, native: 'line', zeroBase: false});
    // --- Khu vực
    stage(p, 'price', 'region', 'Khu vực', 'Giá ngày theo grade');
    const q3 = panel('·', 'Giá SVR 10 Việt Nam có đi cùng giá các nước trong khu vực không?');
    const c4 = card('cs-13', 'Giá cao su khu vực theo ngày', {sub: 'US cent/kg · chọn grade · 1 US cent/kg = 10 USD/tấn', cadence: 'daily', source: SRC.arbc,
      info: 'Giá ngày hội viên ARBC báo: SVR 10 (VRA), STR 20 và RSS 3 (TRA), SIR 20 (GAPKINDO), SMR 20 (MRE, nguồn MRB), TSR 20 và RSS 3 (RTAS). Các grade và điều kiện giao hàng khác nhau. Ngày nghỉ (M.C.), N.A. và ô lỗi để trống. CSR 10 Campuchia thiếu nhiều kỳ nên không vẽ.'});
    q3.append(c4.el); p.append(q3);
    let g4 = ['vn_svr10', 'th_str20', 'my_smr20'], w4 = '1y';
    const d4 = () => {
      const cut = w4 === '1y' ? 365 : w4 === '3y' ? 1100 : 99999, from = new Date(Date.now() - cut * 864e5).toISOString().slice(0, 10);
      const days = [...new Set(g4.flatMap(k => recs(k).map(r => r.date)))].filter(d => d >= from).sort();
      const ix = Object.fromEntries(g4.map(k => [k, Object.fromEntries(recs(k).map(r => [r.date, r.value]))]));
      chart(c4.host, 'cs-13', days.map(dL), ARBC.filter(([k]) => g4.includes(k)).map(([k, n, col]) => ({name: n, color: col, values: days.map(d => ix[k][d] ?? null)})), {unit: 'US cent/kg', digits: 1, zeroBase: false, flatTicks: true});
    };
    seg(c4, 'Grade', ARBC.map(([k, n]) => [k, n]), g4, ks => { g4 = ks; d4(); });
    seg(c4, 'Khung', [['1y', '1 năm'], ['3y', '3 năm']], w4, k => { w4 = k; d4(); }); d4();
    const q4 = panel('·', 'SVR 10 Việt Nam cao hay thấp hơn mặt bằng TSR khu vực?');
    const c5 = card('cs-14', 'SVR 10 − trung vị (STR 20, SIR 20, SMR 20)', {sub: 'US cent/kg · chỉ ngày có đủ ba báo giá', cadence: 'daily', source: SRC.arbc + '; tự tính',
      info: 'Chênh giữa các báo giá khác grade và điều kiện giao hàng, tính lại theo từng ngày; có thể dương hoặc âm. Không phải chênh lệch cùng một hàng hóa.'});
    const c6 = card('cs-15', 'Giá khu vực — bình quân tháng', {sub: 'US cent/kg · tháng hiện hành là bình quân đến ngày', source: SRC.arbc + '; tự tính'});
    q4.append(two(c5, c6)); p.append(q4);
    let w5 = '1y';
    const d5 = () => { const n = w5 === '1y' ? 250 : 800, R = recs('svr_spread').slice(-n);
      if (window.ChartTypes) ChartTypes.balance(c5.host, {labels: R.map(r => dL(r.date)), values: R.map(r => r.value), digits: 1, unit: 'US cent/kg', posColor: C.navy, negColor: C.plum}); };
    seg(c5, 'Khung', [['1y', '1 năm'], ['3y', '3 năm']], w5, k => { w5 = k; d5(); }); d5();
    const LM = recs('vn_svr10_m').map(r => r.date);
    chart(c6.host, 'cs-15', LM.map(mL), ARBC.slice(0, 5).map(([k, n, col]) => ({name: n, color: col, values: LM.map(m => val(k + '_m', m))})), {unit: 'US cent/kg', digits: 1, zeroBase: false});
    // --- Sàn tương lai
    stage(p, 'price', 'fut', 'Sàn tương lai', 'SHFE • INE');
    const q5 = panel('·', 'Giá sàn Trung Quốc đi nhanh hay chậm hơn giá FOB khu vực?');
    const c7 = card('cs-16', 'SHFE RU, INE NR so với SVR 10 và TSR 20', {sub: 'bình quân tháng · chỉ số 100 hoặc USD/tấn · RU gồm VAT 13%, SVR 10 và TSR 20 là FOB chưa thuế', source: SRC.sina + '; ' + SRC.ecb + '; ' + SRC.arbc + '; tự tính',
      info: 'RU: cao su tự nhiên SHFE, giao tại kho nội địa Trung Quốc, giá gồm VAT 13%. NR: TSR 20 INE, kho ngoại quan, chưa thuế. Hợp đồng liên tục theo Sina (chuyển sang kỳ hạn có khối lượng lớn nhất); giữ giá thanh toán gốc. Chế độ USD/tấn: bình quân tháng CNY/tấn ÷ bình quân tháng tỷ giá CNY/USD (ECB). SVR 10, TSR 20 Singapore là giá FOB, US cent/kg × 10.'});
    q5.append(c7.el); p.append(q5);
    let v7 = 'idx';
    const d7 = () => {
      const L = months('2023-01', last('shfe_ru_usd').date);
      const ser = [['shfe_ru_usd', 'SHFE RU', C.plum, 1], ['ine_nr_usd', 'INE NR (TSR 20)', C.blue, 1], ['vn_svr10_m', 'SVR 10 Việt Nam', C.navy, 10], ['sg_tsr20_m', 'TSR 20 Singapore', C.teal, 10]];
      chart(c7.host, 'cs-16-' + v7, L.map(mL), ser.map(([k, n, col, f]) => { const v = L.map(m => fin(val(k, m)) ? val(k, m) * f : null), b = v.find(fin);
        return {name: n, color: col, values: v7 === 'idx' ? v.map(x => fin(x) ? x / b * 100 : null) : v}; }), {unit: v7 === 'idx' ? `chỉ số (${mL(L[0])} = 100)` : 'USD/tấn', digits: v7 === 'idx' ? 1 : 0, zeroBase: false});
    };
    seg(c7, 'Đơn vị', [['idx', 'Chỉ số 100'], ['usd', 'USD/tấn']], v7, k => { v7 = k; d7(); }); d7();
    const q6 = panel('·', 'Thanh khoản và vị thế mở trên sàn Trung Quốc tăng hay giảm?');
    const c8 = card('cs-17', 'Khối lượng và vị thế mở — 1 năm', {sub: 'hợp đồng · theo ngày · HĐ liên tục', cadence: 'daily', source: SRC.sina,
      info: 'Khối lượng giao dịch và vị thế mở (open interest) của hợp đồng liên tục theo Sina; ngày chuyển kỳ hạn có thể làm vị thế mở nhảy bậc.'});
    q6.append(c8.el); p.append(q6);
    let k8 = 'shfe_ru';
    const d8 = () => { const R = recs(k8).slice(-250);
      chart(c8.host, 'cs-17-' + k8, R.map(r => dL(r.date)), [{name: 'Khối lượng', color: C.sky, kind: 'bar', values: R.map(r => r.volume)}, {name: 'Vị thế mở', color: C.navy, kind: 'line', values: R.map(r => r.oi)}], {unit: 'hợp đồng', native: 'bar', flatTicks: true}); };
    seg(c8, 'Sàn', [['shfe_ru', 'SHFE RU'], ['ine_nr', 'INE NR'], ['shfe_br', 'SHFE BR']], k8, k => { k8 = k; d8(); }); d8();
    // --- Thay thế
    stage(p, 'price', 'syn', 'Thay thế', 'Cao su tổng hợp, dầu');
    const q7 = panel('·', 'Cao su tổng hợp đắt hay rẻ hơn cao su tự nhiên?');
    const c9 = card('cs-18', 'Cao su butadiene SHFE BR so với cao su tự nhiên SHFE RU', {sub: 'USD/tấn · bình quân tháng', source: SRC.sina + '; ' + SRC.ecb + '; tự tính',
      info: 'BR là cao su butadiene (tổng hợp), RU là cao su tự nhiên, cùng sàn SHFE, cùng quy đổi bằng tỷ giá bình quân tháng. Hai loại thay thế một phần trong sản xuất lốp.'});
    const bd = recs('brent_spot_d').length || recs('brent_fut_d').length;
    const c10 = card('cs-19', 'Dầu Brent', bd ? {sub: 'USD/thùng · theo ngày · đầu vào hóa dầu của cao su tổng hợp', cadence: 'daily',
      source: '<a href="https://www.eia.gov/dnav/pet/hist/RBRTED.htm" target="_blank" rel="noopener">EIA · Brent giao ngay</a>; <a href="https://finance.yahoo.com/quote/BZ%3DF/" target="_blank" rel="noopener">Yahoo Finance · hợp đồng tương lai BZ=F</a>',
      info: 'Giá giao ngay EIA công bố hằng tuần (trễ vài ngày); hợp đồng tương lai gần nhất (BZ=F) cập nhật mỗi phiên. Hai chuỗi lệch nhau khi thị trường căng (giá giao ngay cao hơn kỳ hạn). Bot cập nhật 07:30 và 15:30 hằng ngày.'}
      : {sub: 'USD/thùng · bình quân tháng · đầu vào hóa dầu của cao su tổng hợp', source: SRC.wb});
    q7.append(two(c9, c10)); p.append(q7);
    const LB = months(recs('shfe_br_usd')[0].date, last('shfe_br_usd').date);
    chart(c9.host, 'cs-18', LB.map(mL), [{name: 'SHFE BR (tổng hợp)', color: C.grey, values: LB.map(m => val('shfe_br_usd', m))}, {name: 'SHFE RU (tự nhiên)', color: C.plum, values: LB.map(m => val('shfe_ru_usd', m))}], {unit: 'USD/tấn', zeroBase: false});
    if (bd) {
      let w10 = '1y';
      const d10 = () => { const from = new Date(Date.now() - (w10 === '1y' ? 365 : 1100) * 864e5).toISOString().slice(0, 10);
        const ix = k => Object.fromEntries(recs(k).map(r => [r.date, r.value])), sp = ix('brent_spot_d'), fu = ix('brent_fut_d');
        const days = [...new Set([...Object.keys(sp), ...Object.keys(fu)])].filter(x => x >= from).sort();
        chart(c10.host, 'cs-19-' + w10, days.map(dL), [{name: 'Giao ngay (EIA)', color: C.grey, values: days.map(x => sp[x] ?? null)}, {name: 'Hợp đồng gần nhất (BZ=F)', color: C.gold, values: days.map(x => fu[x] ?? null)}], {unit: 'USD/thùng', digits: 1, zeroBase: false, flatTicks: true}); };
      seg(c10, 'Khung', [['1y', '1 năm'], ['3y', '3 năm']], w10, k => { w10 = k; d10(); }); d10();
    } else {
      const LO = months('2021-01', last('brent').date);
      chart(c10.host, 'cs-19', LO.map(mL), [{name: 'Brent', color: C.grey, values: LO.map(m => val('brent', m))}], {unit: 'USD/thùng', digits: 1, zeroBase: false});
    }
    finish(p, 2);
  },
  export() {
    const p = $('#cs-pp-export'), q = last('exp_q'), v = last('exp_v'), px = last('exp_px'), M = +q.date.slice(5), y = +q.date.slice(0, 4);
    const qy = sumYtd('exp_q', y, M), qy0 = sumYtd('exp_q', y - 1, M), vy = sumYtd('exp_v', y, M), vy0 = sumYtd('exp_v', y - 1, M);
    p.append(kpiRow([
      kpi('Lượng xuất khẩu · ' + mL(q.date), nf(q.value, 1), 'nghìn tấn', `${sg(yoy('exp_q', q.date))}% so cùng kỳ`, q.status === 'sơ bộ' ? 'số sơ bộ Hải quan' : 'Hải quan', tail('exp_q', 24), C.teal),
      kpi('Kim ngạch · ' + mL(v.date), nf(v.value, 1), 'triệu USD', `${sg(yoy('exp_v', v.date))}% so cùng kỳ`, 'FOB', tail('exp_v', 24), C.navy),
      kpi('Đơn giá xuất khẩu · ' + mL(px.date), nf(px.value), 'USD/tấn', `${sg(yoy('exp_px', px.date))}% so cùng kỳ`, 'trị giá ÷ lượng', tail('exp_px', 24), C.gold),
      kpi(`Lượng ${M} tháng ${y}`, nf(qy, 0), 'nghìn tấn', `${sg((qy / qy0 - 1) * 100)}% so cùng kỳ`, `kim ngạch ${nf(vy, 0)} triệu USD (${sg((vy / vy0 - 1) * 100)}%)`, null)]));
    const L = months('2019-01', q.date);
    // 28/11/2026: luồng Lượng → Giá → Lũy kế (khung chuẩn Điện), mỗi câu một chart chính.
    flow(p, 'export', [['vol', 'Lượng', 'Lượng xuất khẩu theo tháng'], ['px', 'Giá', 'Đơn giá so với giá thị trường'], ['ytd', 'Lũy kế', 'Từ đầu năm qua các năm']]);
    stage(p, 'export', 'vol', 'Lượng', 'Lượng xuất khẩu theo tháng');
    const q1 = panel('·', 'Lượng xuất khẩu cao su đang tăng hay giảm?');
    const c1 = card('cs-20', 'Lượng xuất khẩu cao su', {sub: 'nghìn tấn · theo tháng', source: SRC.customs,
      info: 'Rổ "Cao su" của Hải quan (cao su tự nhiên, tổng hợp, hỗn hợp; chưa tách theo mã HS trong báo cáo tháng). Bản chính thức thay bản sơ bộ khi Hải quan công bố. Tháng gần nhất có thể là số sơ bộ.'});
    const c5 = card('cs-24', 'Lượng xuất khẩu — so cùng tháng', {sub: 'nghìn tấn', source: SRC.customs});
    q1.append(c1.el, c5.el, heat('cs-25', 'Lượng xuất khẩu tăng giảm bao nhiêu so cùng kỳ, từng tháng', '% · so cùng tháng năm trước', 'exp_q', lastYears('exp_q', 3), SRC.customs)); p.append(q1);
    chart(c1.host, 'cs-20', L.map(mL), [{name: 'Lượng', color: C.teal, kind: 'bar', values: L.map(m => val('exp_q', m))}], {unit: 'nghìn tấn', digits: 1, native: 'bar'});
    seasonal(c5.host, 'cs-24', 'exp_q', lastYears('exp_q', 4), {unit: 'nghìn tấn', digits: 1});
    stage(p, 'export', 'px', 'Giá', 'Đơn giá so với giá thị trường');
    const q4 = panel('·', 'Đơn giá xuất khẩu có đi theo giá thị trường không?');
    const c6 = card('cs-26', 'Đơn giá xuất khẩu so với SVR 10 và TSR 20', {sub: 'USD/tấn · bình quân tháng', source: SRC.customs + '; ' + SRC.arbc + '; ' + SRC.wb + '; tự tính',
      info: 'Đơn giá xuất khẩu là bình quân của mọi chủng loại trong rổ "Cao su", theo ngày tờ khai; hợp đồng thường ký trước giao hàng 1–2 tháng. SVR 10 là bình quân tháng giá ngày VRA báo ARBC (US cent/kg × 10). TSR 20 là bình quân tháng World Bank (USD/kg × 1.000).'});
    const c2 = card('cs-21', 'Đơn giá xuất khẩu cao su', {sub: 'USD/tấn · trị giá ÷ lượng cùng rổ', source: SRC.customs + '; tự tính'});
    q4.append(c6.el, c2.el); p.append(q4);
    const L6 = months('2023-01', q.date);
    chart(c6.host, 'cs-26', L6.map(mL), [{name: 'Đơn giá xuất khẩu', color: C.gold, values: L6.map(m => val('exp_px', m))}, {name: 'SVR 10 Việt Nam', color: C.navy, values: L6.map(m => fin(val('vn_svr10_m', m)) ? val('vn_svr10_m', m) * 10 : null)},
      {name: 'TSR 20 thế giới', color: C.teal, values: L6.map(m => fin(val('wb_tsr20', m)) ? val('wb_tsr20', m) * 1000 : null)}], {unit: 'USD/tấn', zeroBase: false});
    chart(c2.host, 'cs-21', L.map(mL), [{name: 'Đơn giá', color: C.gold, values: L.map(m => val('exp_px', m))}], {unit: 'USD/tấn', zeroBase: false});
    stage(p, 'export', 'ytd', 'Lũy kế', 'Từ đầu năm qua các năm');
    // Lũy kế từ T1 đến tháng mới nhất có số Hải quan (M tự lấy từ dữ liệu, tháng sau tự thành M+1); năm thiếu một tháng thì để trống.
    const q5 = panel('·', `Lũy kế ${M} tháng đầu năm hơn hay kém các năm trước?`);
    const c7 = card('cs-27', `Xuất khẩu cao su lũy kế ${M} tháng đầu năm`, {sub: `T1–T${M} mỗi năm · chọn chỉ tiêu`, source: SRC.customs + '; tự tính',
      info: `Cộng từ tháng 1 đến tháng ${M} (tháng mới nhất có số Hải quan) của từng năm để so cùng kỳ; khi có số tháng sau, chart tự chuyển sang lũy kế ${M + 1} tháng. Đơn giá bình quân = tổng trị giá ÷ tổng lượng của cùng các tháng.`});
    q5.append(c7.el); p.append(q5);
    const YS = []; for (let yy = 2019; yy <= y; yy++) YS.push(yy);
    let v7 = 'q';
    const d7 = () => {
      const Q = YS.map(yy => sumYtd('exp_q', yy, M)), V = YS.map(yy => sumYtd('exp_v', yy, M));
      const o = {q: ['Lượng', C.teal, Q, 'nghìn tấn', 1], v: ['Kim ngạch', C.navy, V, 'triệu USD', 1], p: ['Đơn giá bình quân', C.gold, Q.map((x, i) => fin(x) && x && fin(V[i]) ? V[i] * 1000 / x : null), 'USD/tấn', 0]}[v7];
      chart(c7.host, 'cs-27-' + v7, YS.map(yy => `${M}T/${yy}`), [{name: o[0], color: o[1], kind: 'bar', values: o[2]}], {unit: o[3], digits: o[4], native: 'bar'});
    };
    seg(c7, 'Chỉ tiêu', [['q', 'Lượng'], ['v', 'Kim ngạch'], ['p', 'Đơn giá bình quân']], v7, k => { v7 = k; d7(); }); d7();
    finish(p, 3);
  },
  all() {},  // 01 Toàn ngành (khóa all): chỉ link tới chart đã có, nội dung do sector-present-config.js dựng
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
// Thẻ dẫn sang chart ở sub-tab khác (dời, không nhân bản).
function xlink(p, href, where, title, desc) {
  const a = el('a', 'th-link', `<small>Xem chart ở ${esc(where)}</small><b>${esc(title)} →</b><span>${esc(desc)}</span>`); a.href = href; p.append(a); return a;
}
function finish(p, n) { mainify(p); renum(p, n); }
function showPic(key, write = true) {
  if (!PIC[key]) key = 'price';
  $$('#pane-mt2 .pp-pane').forEach(p => { p.hidden = p.dataset.sub !== key; });
  $$('#pane-mt2 .pp-tab').forEach(b => { const on = b.dataset.sub === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  if (!BUILT.has(key)) { BUILT.add(key); try { PIC[key](); } catch (e) { console.error(e); } }
  if (write) { const u = new URL(location.href); u.searchParams.set('sub', key); history.replaceState(null, '', u.pathname + u.search + u.hash); }
}
const BUILT = new Set();
// Tài chính ngành › 01 Tài chính ngành · 02 Doanh nghiệp niêm yết (03 Định giá do app/peer-valuation.js tự thêm, khóa valuation).
const FIN_SUBS = ['sector', 'listed'];
let LISTED_DONE = false;
function showFin(key, write = true) {
  if (!FIN_SUBS.includes(key)) key = 'sector';
  const sec = $('#pane-mt14 .pp-nav')?.parentElement; if (!sec) return;
  sec.querySelectorAll(':scope > .pp-pane').forEach(p => { p.hidden = p.dataset.fin !== key; if (!p.dataset.fin) p.style.display = 'none'; });
  sec.querySelectorAll('.pp-nav .pp-tab').forEach(b => { const on = b.dataset.fin === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); });
  if (key === 'sector' && window.RubberFinance && !$('#cs-fin-root').childElementCount) { RubberFinance.build($('#cs-fin-root')); mainify($('#cs-fin-root')); }
  if (key === 'listed' && !LISTED_DONE) { LISTED_DONE = true; buildListed(); }
  if (write) { const u = new URL(location.href); u.searchParams.set('sub', key); history.replaceState(null, '', u.pathname + u.search + u.hash); }
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
}
// 02 Doanh nghiệp niêm yết: cs-04 (2.1) → so sánh, xu hướng, P/E (app/listed-compare.js) → vận hành doanh nghiệp (sub-tab 05 cũ của Bức tranh, app/rubber-more.js).
function buildListed() {
  const pane = $('#cs-fin-listed'); if (!pane) return;
  if (window.ListedCompare && F) ListedCompare.mount(F, {prefix: 'cs-fin-dn', src: SRC.vnd}).forEach(q => pane.append(q));
  if (window.RubberCompany) { pane.append(el('div', 'pp-grp', 'Vận hành doanh nghiệp: lượng, giá bán, doanh thu, đất, dòng tiền')); try { RubberCompany(pane); } catch (e) { console.error(e); } }
  mainify(pane); renum(pane, 2);
}
function showOv(key) {
  $$('#pane-mt1 .ov-pane').forEach(p => { p.hidden = p.dataset.ov !== key; });
  $$('#pane-mt1 .ov-tab').forEach(b => { const on = b.dataset.ov === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
}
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
  const DM = (D.demand && D.demand.series) || {}, lastOf = k => ((DM[k] && DM[k].records) || []).at(-1)?.date || '';
  const t = {price: () => `${dL(last('vn_svr10').date)} (ARBC, sàn TQ) · ${mL(last('wb_tsr20').date)} (World Bank)`, export: () => mL(last('exp_q').date) + ' (Hải quan)',
    demand: () => `${mL(lastOf('cn_tire_output'))} (Trung Quốc) · Comtrade ${D.cn_imports?.latest ? mL(String(D.cn_imports.latest).slice(0, 4) + '-' + String(D.cn_imports.latest).slice(4)) : ''}`,
    supply: () => `${dL(lastOf('shfe_ru_stock'))} (kho sàn TQ) · ${mL(lastOf('my_stock'))} (Malaysia)`,
    fin: () => F ? `BCTC đến ${qL(F.periods.at(-1))} · tải ${dL(F.captured)}` : '',
    listed: () => { const v = window.COMPANY_VALUATION?.companies?.PHR?.date, m = D.dpr_monthly?.months?.map(r => r.period).sort().at(-1); return `BCTC ${F ? qL(F.periods.at(-1)) : ''}${m ? ' · DPR ' + mL(m) : ''}${v ? ' · P/E ' + dL(v) : ''}`; }};
  $$('[data-asof]').forEach(n => { try { n.textContent = t[n.dataset.asof] ? 'Dữ liệu mới nhất: ' + t[n.dataset.asof]() : ''; } catch (e) { n.textContent = ''; } });
}
window.RubberKit = {card, chart, seg, panel, kpi, kpiRow, two, heat, seasonal, waterfall, flow, stage, renum, finish, mainify, xlink, el, esc, nf, sg, mL, qL, dL, last, recs, yoy, val, months, ymAdd, lastYears, tail, SRC, C, E, F, D, PIC, $};
function init() {
  brief(); overview(); listed(); asof();
  $$('#pane-mt1 .ov-tab').forEach(b => b.addEventListener('click', () => showOv(b.dataset.ov)));
  $$('#pane-mt2 .pp-tab').forEach(b => b.addEventListener('click', () => { showPic(b.dataset.sub); setTimeout(() => window.dispatchEvent(new Event('resize')), 30); }));
  $$('#pane-mt14 .pp-tab[data-fin]').forEach(b => b.addEventListener('click', () => showFin(b.dataset.fin)));
  $$('.majortabbtn').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  addEventListener('hashchange', () => showTab(location.hash.slice(1)));
  // Nút "Xem bảng →" của sơ đồ chuỗi giá trị: mở Tài chính ngành › 02 Doanh nghiệp niêm yết (28/11/2026, trước là Tổng quan › 01).
  document.addEventListener('click', e => { if (e.target.closest('.vc-status button')) { showTab('mt14'); showFin('listed'); setTimeout(() => $('[data-block-id="cs-04"]')?.scrollIntoView({behavior: 'smooth', block: 'start'}), 60); } });
  showOv('map');
  // Sub-tab không có khối nào (dữ liệu chưa có) thì ẩn nút.
  $$('#pane-mt2 .pp-tab').forEach(b => { if (!PIC[b.dataset.sub]) { b.hidden = true; const pn = $(`#pane-mt2 .pp-pane[data-sub="${b.dataset.sub}"]`); if (pn) pn.hidden = true; } });
  // Link cũ ?sub=company (Bức tranh › 05 Doanh nghiệp) → Tài chính ngành › 02.
  let sub = new URLSearchParams(location.search).get('sub') || '', hash = TAB_ALIAS[location.hash.slice(1)] || location.hash.slice(1);
  if (sub === 'company') { sub = 'listed'; hash = 'mt14'; }
  const finSub = ['sector', 'listed', 'valuation', 'rsflow'].includes(sub);
  showPic(finSub ? 'price' : sub || 'all', !finSub);
  if (!BUILT.has('price')) { BUILT.add('price'); try { PIC.price(); } catch (e) { console.error(e); } }  // Triển vọng đọc số từ Giá cao su: dựng sẵn dù mở 01 Toàn ngành
  if (finSub && sub !== 'valuation' && sub !== 'rsflow') showFin(sub);
  // 03 Định giá (app/peer-valuation.js): gắn ngay khi dựng trang thay vì chờ sự kiện load (trang nặng thì load đến muộn);
  // chart dựng lúc sub-tab ẩn nên vẽ lại kích thước khi mở sub-tab.
  try { window.PeerValuation?.auto?.(); } catch (e) { console.error(e); }
  // Sức mạnh giá (assets/rs-flow.js): sub-tab cuối của Tài chính ngành, dựng lười khi mở lần đầu, luôn đứng sau Định giá.
  (() => { const nav = $('#pane-mt14 .pp-nav'); if (!nav || !window.RSFlow) return; const sec = nav.parentElement;
    const b = el('button', 'tabbtn pp-tab', '<span>04</span>Sức mạnh giá'); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.sub = 'rsflow'; b.id = 'of-mt14-rsflow-tab'; b.setAttribute('aria-selected', 'false');
    const sp = el('div', 'pane-subpane pp-pane'); sp.id = 'of-mt14-rsflow'; sp.dataset.sub = 'rsflow'; sp.setAttribute('role', 'tabpanel'); sp.hidden = true;
    sp.innerHTML = '<header class="pp-head"><div><span class="pp-k">04</span><h2>Sức mạnh giá</h2><p>Cổ phiếu cao su mạnh hay yếu hơn ngành và thị trường.</p></div></header>';
    nav.append(b); sec.append(sp); let built = false;
    const renum = () => { if (b !== nav.lastElementChild) nav.append(b); [...nav.children].forEach((x, i) => { const n = String(i + 1).padStart(2, '0'); const q = x.querySelector('span'); if (q && q.textContent !== n) q.textContent = n; }); const k = sp.querySelector('.pp-k'); if (k) k.textContent = b.querySelector('span').textContent; };
    new MutationObserver(renum).observe(nav, {childList: true}); renum();
    const show = on => { sp.hidden = !on; sp.style.display = on ? '' : 'none'; b.setAttribute('aria-selected', String(on)); b.classList.toggle('active', on);
      if (on) { sec.querySelectorAll(':scope > .pp-pane').forEach(p => { if (p !== sp) { p.hidden = true; p.classList.remove('active'); } }); nav.querySelectorAll('.pp-tab').forEach(x => { if (x !== b) { x.setAttribute('aria-selected', 'false'); x.classList.remove('active'); } });
        if (!built) { built = true; try { window.RSFlow.build(sp, window.RS_FLOW?.rubber); } catch (e) { console.error(e); } }
        const u = new URL(location.href); u.searchParams.set('sub', 'rsflow'); history.replaceState(null, '', u.pathname + u.search + u.hash); setTimeout(() => window.dispatchEvent(new Event('resize')), 30); } };
    nav.addEventListener('click', e => { const t = e.target.closest('.pp-tab'); if (t) show(t === b); }, true);
    if (new URL(location.href).searchParams.get('sub') === 'rsflow') show(true); })();
  $('#pane-mt14 .pp-nav')?.addEventListener('click', e => { if (e.target.closest('[data-sub="valuation"]')) setTimeout(() => $$('#of-mt14-valuation canvas').forEach(c => window.Chart?.getChart?.(c)?.resize()), 80); });
  showTab(finSub && (!hash || hash === 'mt2') ? 'mt14' : hash || 'mt1');
}
if (window.SectorBoot) SectorBoot.add(10, init); else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
