/* Dashboard Nông nghiệp Việt Nam (Nong-nghiep/, 30/11/2026) theo khung chuẩn Điện (DASHBOARD_WORKFLOW.md §42), dựng từ khuôn Cao su (Cao-su/app/rubber.js).
   Câu hỏi khi mở trang: thay đổi đến từ diện tích, năng suất, lượng, giá hay cơ cấu? Doanh thu tăng ở công đoạn nào, ai hưởng lợi?
   Dữ liệu nào sắp công bố có thể xác nhận/bác bỏ nhận định?
   - Tổng quan ngành: Đánh giá ngành (app/sector-assessment.js, data/sector-assessment/agri.json) · công tắc phạm vi Trồng trọt / Nông–lâm–thủy sản
     + ô số · 00 Bản đồ ngành (0.1 ma trận chuỗi giá trị 9 nông sản: app/agri-chain.js) · 02 Triển vọng (giả thuyết, lịch dữ liệu).
   - Bức tranh ngành: 01 Toàn ngành · 02 Sản xuất & vùng · 03 Giá & đầu vào · 04 Xuất nhập khẩu · 05 Cung cầu & mùa vụ · 06 Chăn nuôi, lâm nghiệp · 07 Chính sách.
   - Tài chính ngành: app/agri-finance.js (01), 02 Doanh nghiệp niêm yết (thẻ theo công đoạn, so sánh, độ nhạy), 03 Định giá (app/peer-valuation.js).
   Chỉ mô tả dữ liệu; nhận định đầu tư thuộc analyst. Liên kết sâu: ?sub=<khóa>&crop=<mặt hàng>&tk=<mã>#mtN.
   Dữ liệu: window.AGRI_DATA (scripts/build_agri.py). */
(() => {
'use strict';
const D = window.AGRI_DATA;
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
const dL = d => d ? d.slice(0, 10).split('-').reverse().join('/') : '';
const C = {navy: '#1D2678', blue: '#2938A8', teal: '#2a9fa3', gold: '#c98a00', plum: '#861C52', grey: '#3d4653', sky: '#8997D6', slate: '#5a6682', bronze: '#b8801f', green: '#3f8f5a'};
const YEARC = ['#C9D0EE', '#8997D6', '#4B5BD4', '#1D2678'];
const a = (href, t) => `<a href="${href}" target="_blank" rel="noopener">${t}</a>`;
const SEED = D.seed.sources;
const srcOf = id => SEED[id] ? a(SEED[id].url, SEED[id].name) + (SEED[id].published_at ? ` (${dL(SEED[id].published_at)})` : '') : id;
const SRC = {
  wb: a('https://www.worldbank.org/en/research/commodity-markets', 'World Bank · Pink Sheet'),
  customs: a('https://www.customs.gov.vn/index.jsp?pageId=4&cid=1294', 'Cục Hải quan · biểu 2X/2N tháng'),
  fao: a('https://fpma.fao.org/giews/pricetool/', 'FAO GIEWS FPMA'),
  vfa: a('https://vietfood.org.vn/gia-lua-gao-noi-dia/', 'Hiệp hội Lương thực Việt Nam (VFA)'),
  psd: a('https://apps.fas.usda.gov/psdonline/app/index.html#/app/downloads', 'USDA FAS PSD Online'),
  sbv: a('https://www.sbv.gov.vn/', 'NHNN · tỷ giá trung tâm'),
  vnd: a('https://api-finfo.vndirect.com.vn/v4/financial_statements', 'BCTC hợp nhất theo quý (VNDirect finfo)'),
};
// Quan sát nền (dạng cột → đối tượng).
const OBS = (() => { const {cols, rows, dict} = D.obs; return rows.map(r => Object.fromEntries(cols.map((c, i) => [c, dict[c] ? dict[c][r[i]] : r[i]]))); })();
const find = f => OBS.filter(o => Object.entries(f).every(([k, v]) => o[k] === v));
const one = f => { const x = find(f); return x.length ? x[0] : null; };
const ov = f => one(f)?.value ?? null;
const recs = k => (S[k] && S[k].records) || [];
const last = k => recs(k).at(-1);
const val = (k, d, f = 'value') => { const r = recs(k).find(x => x.date === d); return r ? r[f] ?? null : null; };
const ymAdd = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const yoy = (k, d, f = 'value') => { const x = val(k, d, f), b = val(k, ymAdd(d, -12), f); return fin(x) && fin(b) && b ? (x / b - 1) * 100 : null; };
const months = (from, to) => { const out = []; for (let m = from; m <= to; m = ymAdd(m, 1)) out.push(m); return out; };
const lastYears = (k, n) => [...new Set(recs(k).map(r => r.date.slice(0, 4)))].slice(-n);
const tail = (k, n, f = 'value') => recs(k).slice(-n).map(r => r[f] ?? null);
const tons = (v, d = 2) => !fin(v) ? '–' : Math.abs(v) >= 1e6 ? nf(v / 1e6, d) + ' triệu tấn' : nf(v / 1e3, 1) + ' nghìn tấn';
const usd = (v, d = 2) => !fin(v) ? '–' : Math.abs(v) >= 1e9 ? nf(v / 1e9, d) + ' tỷ USD' : nf(v / 1e6, 1) + ' triệu USD';
const STATUS = {early_release: 'thông cáo đầu năm', yearbook_release: 'Niên giám', reported: 'công bố', preliminary: 'sơ bộ', estimate: 'ước tính', derived: 'tự tính', forecast: 'dự báo'};
const URLP = new URLSearchParams(location.search);
const state = {scope: URLP.get('scope') === 'broad' ? 'broad' : 'crop', crop: ['rice', 'coffee', 'fruit', 'sugar'].includes(URLP.get('crop')) ? URLP.get('crop') : 'rice'};
const setParam = (k, v) => { const u = new URL(location.href); if (v == null) u.searchParams.delete(k); else u.searchParams.set(k, v); history.replaceState(null, '', u.pathname + u.search + u.hash); };

/* ---------- tải CSV (UTF-8 BOM, dấu phẩy, dấu chấm thập phân — mở được bằng Excel) ---------- */
function download(name, header, rows) {
  const q = v => v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
  const text = '﻿' + [header, ...rows].map(r => r.map(q).join(',')).join('\n');
  const u = URL.createObjectURL(new Blob([text], {type: 'text/csv;charset=utf-8'}));
  const l = el('a'); l.href = u; l.download = name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000);
}
function dlBtn(c, name, get) {
  const b = el('button', 'nn-dl', 'Tải CSV'); b.type = 'button'; b.title = 'Tải đúng chuỗi đang vẽ (UTF-8, mở bằng Excel)';
  b.addEventListener('click', () => { const [h, r] = get(); download(name, h, r); }); c.ctl.append(b);
}

/* ---------- thẻ chart ---------- */
function card(id, title, o = {}) {
  const c = el('div', 'card pp-card fs-share-host' + (o.cls ? ' ' + o.cls : ''));
  c.dataset.blockId = id; c.dataset.updateKind = o.kind || 'public'; c.dataset.cadence = o.cadence || 'monthly'; c.dataset.refreshStatus = 'loaded'; c.id = id;
  c.innerHTML = `<div class="chart-title">${esc(title)}${o.info ? '<button class="chart-info-button fb-info-btn" type="button" aria-expanded="false" aria-label="Cách đọc, cách tính">ⓘ</button>' : ''}</div>`
    + (o.sub ? `<div class="chart-sub">${o.sub}</div>` : '') + (o.info ? `<div class="fb-info" hidden>${o.info}</div>` : '')
    + `<div class="cs-ctl"></div><div class="pp-host" id="${id}-host"></div><div class="pw-src">Nguồn: ${o.source || ''}</div>` + (o.note ? `<div class="pw-src-note">${esc(o.note)}</div>` : '');
  const b = c.querySelector('.fb-info-btn');
  if (b) b.addEventListener('click', () => { const i = c.querySelector('.fb-info'); i.hidden = !i.hidden; b.setAttribute('aria-expanded', String(!i.hidden)); });
  return {el: c, host: c.querySelector('.pp-host'), ctl: c.querySelector('.cs-ctl')};
}
function chart(host, key, categories, series, o = {}) {
  const model = {key, categories, series: series.map(s => ({...s, values: s.values.map(v => fin(v) ? Math.round(v * 1000) / 1000 : null)})), unit: o.unit || '', digits: o.digits ?? 0,
    stackable: !!o.stackable, native: o.native || 'line', zeroBase: o.zeroBase !== false, aria: o.aria || key, flatTicks: !!o.flatTicks, time: o.time !== false};
  if (o.native === 'line' || !o.native) model.series.forEach(s => { s.kind = s.kind || 'line'; });
  if (!window.ChartTypes) return;
  host.innerHTML = '';
  ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, model.native); });
}
function hbar(host, items, o = {}) { if (window.ChartTypes) ChartTypes.hbar(host, {items, unit: o.unit, digits: o.digits ?? 1}); }
function seg(c, name, opts, cur, on) {
  const w = el('div', 'pf-seg pf-box'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', name);
  const multi = Array.isArray(cur), st = multi ? new Set(cur) : {v: cur};
  const paint = () => w.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(multi ? st.has(b.dataset.k) : b.dataset.k === st.v)));
  opts.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.dataset.k = k; b.addEventListener('click', () => {
    if (multi) { if (st.has(k) && st.size > 1) st.delete(k); else st.add(k); on([...st]); } else { st.v = k; on(k); } paint(); }); w.append(b); });
  paint(); c.ctl.append(w); return w;
}
function select(c, name, opts, cur, on) {
  const s = el('select', 'nn-sel'); s.setAttribute('aria-label', name);
  s.innerHTML = opts.map(([k, t]) => `<option value="${esc(k)}"${k === cur ? ' selected' : ''}>${esc(t)}</option>`).join('');
  s.addEventListener('change', () => on(s.value)); c.ctl.append(s); return s;
}
// Thác nước: bước đầu/cuối là mốc tuyệt đối, bước giữa là phần cộng thêm.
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
function flow(p, key, steps) {
  const bar = el('nav', 'pp-flow'); bar.setAttribute('aria-label', 'Các khâu trong sub-tab');
  bar.innerHTML = steps.map(([id, k, t], i) => `${i ? '<span class="pp-flow-ar" aria-hidden="true">→</span>' : ''}<a href="#mt2-pp-${key}-${id}" class="pp-flow-s" data-pp-stage="mt2-pp-${key}-${id}"><small>${k}</small><b>${esc(t)}</b></a>`).join('');
  bar.addEventListener('click', e => { const x = e.target.closest('[data-pp-stage]'); if (x) { e.preventDefault(); document.getElementById(x.dataset.ppStage)?.scrollIntoView({behavior: 'smooth', block: 'start'}); } });
  p.append(bar);
}
function stage(p, key, id, k, t) { const h = el('div', 'pp-stage', `<span>${k}</span><h3>${esc(t)}</h3>`); h.id = `mt2-pp-${key}-${id}`; p.append(h); }
function renum(p, n) { p.querySelectorAll(':scope>.pp-panel .pp-num').forEach((x, i) => { x.textContent = `${n}.${i + 1}`; }); }
function xlink(host, href, where, title, desc) {
  const l = el('a', 'th-link', `<small>${esc(where)}</small><b>${esc(title)} →</b><span>${esc(desc)}</span>`); l.href = href; host.append(l); return l;
}
// Bảng nhỏ trong thẻ (không phải chart): giữ số gốc, kỳ, status.
function table(head, rows, cls = '') {
  return `<div class="nn-tw"><table class="nn-t ${cls}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr${r.cls ? ` class="${r.cls}"` : ''}>${(r.cells || r).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const badge = st => `<span class="nn-st nn-st-${esc(st)}">${esc(STATUS[st] || st)}</span>`;

/* =========================== TỔNG QUAN NGÀNH =========================== */
const KPI = {
  crop: () => {
    const rice = one({product: 'Lúa', metric_id: 'production', source_id: 'NSO_YB25'}), cof = one({product: 'Cà phê', metric_id: 'production', source_id: 'NSO_JAN26'});
    const ns = one({product: 'Nông sản', metric_id: 'export_value', source_id: 'MAE_NOV26'}), rq = one({product: 'Rau quả', metric_id: 'export_value', source_id: 'MAE_NOV26'});
    const g = one({product: 'Gạo', metric_id: 'export_value', source_id: 'MAE_NOV26'}), ip = one({product: 'Nông lâm thủy sản', metric_id: 'input_price_index_growth'});
    return [
      ['Sản lượng lúa 2025', nf(rice.value / 1e6, 1), 'triệu tấn', 'Niên giám; thông cáo 05/01 ghi 43,54', 'NSO_YB25', '?sub=prod#mt2'],
      ['Sản lượng cà phê 2025', nf(cof.value / 1e6, 3), 'triệu tấn', `${sg(cof.yoy_pct)}% so cùng kỳ`, 'NSO_JAN26', '?sub=prod#mt2'],
      ['Xuất khẩu nông sản 11T/2026', nf(ns.value / 1e9, 2), 'tỷ USD', `${sg(ns.yoy_pct)}% so cùng kỳ · ước tính`, 'MAE_NOV26', '?sub=all#mt2'],
      ['Xuất khẩu rau quả 11T/2026', nf(rq.value / 1e9, 2), 'tỷ USD', `${sg(rq.yoy_pct)}% · Trung Quốc ${nf(ov({product: 'Rau quả', metric_id: 'export_destination_share', source_id: 'MAE_NOV26'}), 1)}%`, 'MAE_NOV26', '?sub=trade#mt2'],
      ['Xuất khẩu gạo 11T/2026', nf(g.value / 1e9, 2), 'tỷ USD', `${sg(g.yoy_pct)}% so cùng kỳ`, 'MAE_NOV26', '?sub=trade&crop=rice#mt2'],
      ['Giá NNVL sản phẩm NLTS 9T/2026', sg(ip.value, 2), '%', 'so cùng kỳ (chỉ số tốc độ tăng)', 'NSO_PRICE_Q326', '?sub=price#mt2']];
  },
  broad: () => {
    const g = one({product: 'Nông lâm thủy sản', metric_id: 'real_value_added_growth'}), x = one({product: 'Nông lâm thủy sản', metric_id: 'export_value', source_id: 'MAE_NOV26'});
    const tb = one({product: 'Nông lâm thủy sản', metric_id: 'trade_balance', source_id: 'MAE_NOV26'});
    const pk = one({product: 'Thịt lợn hơi', metric_id: 'liveweight_output', geo_id: 'VN'}), wd = one({product: 'Gỗ', metric_id: 'harvested_wood', period: '2026-01/2026-11'});
    return [
      ['GTTT nông lâm thủy sản 2025', sg(g.value, 2), '%', `tỷ trọng GDP ${nf(ov({metric_id: 'share_of_gdp'}), 2)}% · giá so sánh`, 'NSO_JAN26', '?sub=all#mt2'],
      ['Xuất khẩu NLTS 11T/2026', nf(x.value / 1e9, 2), 'tỷ USD', `${sg(x.yoy_pct)}% so cùng kỳ · ước tính`, 'MAE_NOV26', '?sub=all#mt2'],
      ['Thặng dư thương mại NLTS', nf(tb.value / 1e9, 2), 'tỷ USD', fin(tb.yoy_pct) ? `${sg(tb.yoy_pct)}% · 11T/2026` : '11T/2026 · nguồn chưa nêu % so cùng kỳ', 'MAE_NOV26', '?sub=all#mt2'],
      ['Thịt lợn hơi 2025', nf(pk.value / 1e6, 3), 'triệu tấn', `${sg(pk.yoy_pct)}% · thịt hơi, không phải thịt xẻ`, 'NSO_YB25', '?sub=broad#mt2'],
      ['Gỗ khai thác 11T/2026', nf(wd.value / 1e6, 2), 'triệu m³', `${sg(wd.yoy_pct)}% so cùng kỳ`, 'NSO_NOV26', '?sub=broad#mt2']];
  }
};
function drawKpis() {
  const host = $('#nn-kpis'); if (!host) return;
  host.innerHTML = '';
  KPI[state.scope]().forEach(([t, v, u, s, src, href]) => {
    const c = el('a', 'nn-kpi card', `<div class="nn-kpi-t">${esc(t)}</div><div class="nn-kpi-v">${v}<small> ${esc(u)}</small></div><div class="nn-kpi-s">${esc(s)}</div><div class="nn-kpi-src">${esc(SEED[src]?.name || src)}${SEED[src]?.published_at ? ' · ' + dL(SEED[src].published_at) : ''}</div>`);
    c.href = href; host.append(c);
  });
  host.nextElementSibling?.classList.contains('nn-kpi-scope') && host.nextElementSibling.remove();
  const ts = one({product: 'Thủy sản', metric_id: 'export_value', source_id: 'MAE_NOV26'});
  const nt = el('p', 'pw-src-note nn-kpi-scope', state.scope === 'broad'
    ? `Phạm vi: xuất khẩu và giá trị tăng thêm NLTS gồm cả thủy sản${ts ? ` (xuất khẩu thủy sản ${nf(ts.value / 1e9, 2)} tỷ USD, 11T/2026)` : ''}; thủy sản có dashboard riêng (Cá tra, Tôm), không phân tích sâu ở trang này.`
    : 'Phạm vi Trồng trọt: số xuất khẩu theo rổ nông sản của Bộ NN&MT (không gồm thủy sản, lâm sản, chăn nuôi).');
  host.after(nt);
  $$('.nn-scope [data-scope]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.scope === state.scope)));
  const bt = $('#pane-mt2 .pp-tab[data-sub="broad"]'); if (bt) bt.classList.toggle('nn-dim', state.scope === 'crop');
}

const CROPS = [['rice', 'Lúa gạo'], ['coffee', 'Cà phê'], ['fruit', 'Rau quả'], ['sugar', 'Mía đường']];
const CROP_KEYS = new Set(['rice', 'coffee', 'fruit', 'sugar', 'rubber', 'cashew', 'pepper', 'cassava', 'tea']);
const RELATED = [['Chăn nuôi', '../Chan-nuoi/', 'Thức ăn, heo, gia cầm'], ['Cao su', '../Cao-su/', 'Giá cao su, vườn cây, KCN'], ['Đường', '../Sugar/', 'Mía đường, giá đường'],
  ['Phân bón', '../Phan-bon/', 'Urê, DAP, NPK'], ['Sữa', '../Sua/', 'Sữa, nguyên liệu'], ['Bán lẻ', '../Ban-le/', 'Tiêu dùng thực phẩm']];
function overview() {
  const pane = $('#nn-ov-map'); if (!pane) return;
  // 0.1 ma trận chuỗi giá trị 9 nông sản (app/agri-chain.js + app/agri-chain-data.js, 30/11/2026)
  const s1 = el('section', 'ov-sec', '<header class="ov-sh"><span class="ov-num">0.1</span><div><h3>Ngành trồng trọt kiếm tiền ở khâu nào, ai tham gia, biến số nào quyết định lợi nhuận?</h3></div></header>');
  const c1 = el('div', 'card nn-map'); c1.dataset.blockId = 'nn-02'; c1.dataset.updateKind = 'static'; c1.dataset.cadence = 'rare'; c1.id = 'nn-chain';
  c1.innerHTML = `<div class="chart-title">Chuỗi giá trị nông nghiệp Việt Nam · 9 nông sản</div><div class="chart-sub">Chọn nông sản ở thanh bên dưới để xem chuỗi giá trị · Theo doanh nghiệp: công đoạn từng mã tham gia · Theo biến số: biến số chính và tác động</div><div class="nn-chain-host"></div>`
    + `<div class="pw-src">Nguồn: số liệu ${srcOf('NSO_JAN26')}; ${srcOf('NSO_YB25')}; ${SRC.customs}; ${SRC.wb} · doanh nghiệp theo BCTC, báo cáo thường niên; sàn, trạng thái giao dịch kiểm VNDirect ${dL(window.AGRI_CHAIN?.statusCheckedAt || '')}</div>`;
  s1.append(c1); pane.append(s1);
  if (window.AgriChain) AgriChain.mount(c1.querySelector('.nn-chain-host'));
  // 0.2 cơ cấu: tăng trưởng và quy mô
  const s2 = el('section', 'ov-sec', '<header class="ov-sh"><span class="ov-num">0.2</span><div><h3>Nông nghiệp, lâm nghiệp tăng trưởng bao nhiêu?</h3></div></header>');
  const c2 = card('nn-03', 'Tăng trưởng giá trị tăng thêm 2025 theo khu vực', {sub: '% so năm trước · giá so sánh', source: srcOf('NSO_JAN26'), cadence: 'annual'});
  s2.append(c2.el); pane.append(s2);
  hbar(c2.host, ['Nông nghiệp', 'Lâm nghiệp'].map(p => ({label: p, value: ov({product: p, metric_id: 'real_value_added_growth'}), color: C.sky})), {unit: '%', digits: 2});
  // 0.3 ngành liên quan
  const s3 = el('section', 'ov-sec', '<header class="ov-sh"><span class="ov-num">0.3</span><div><h3>Ngành con nào có dashboard riêng?</h3></div></header>');
  const g = el('div', 'nn-related'); RELATED.forEach(([t, h, d]) => xlink(g, h, 'Dashboard ngành', t, d)); s3.append(g); pane.append(s3);
  outlook();
}
// 02 Triển vọng: giả thuyết cạnh tranh và lịch dữ liệu sắp công bố.
const HYP = [
  ['coffee', 'Cà phê: vì sao lượng và kim ngạch đi khác chiều?', 'Giá bán giảm trong cùng chủng loại (theo Robusta)', 'Dịch chuyển sang thị trường/chủng loại giá thấp', 'Đơn giá Hải quan so với Robusta cùng tháng; HS 0901 × thị trường', 'Hải quan và Pink Sheet tháng kế tiếp', 'Đơn giá hồi về sát Robusta trong khi cơ cấu thị trường không đổi → giả thuyết 2 sai'],
  ['rice', 'Gạo: giá thấp do cung dồi dào hay do cầu nhập khẩu yếu?', 'Cung khu vực dồi dào (Ấn Độ, Thái Lan) kéo giá FOB', 'Nhu cầu của Philippines, Indonesia giảm', 'Chênh VN–Thái, VN–Ấn Độ; lượng nhập của nước mua; tồn kho USDA', 'FAO giá tuần; USDA PSD tháng kế tiếp', 'Chênh VN–Thái thu hẹp khi lượng xuất tăng → cầu không phải nút thắt'],
  ['fruit', 'Rau quả: tăng nhờ hàng đạt chuẩn hay nhờ một thị trường?', 'Thêm vùng trồng/cơ sở đóng gói đạt chuẩn, mix giá cao (sầu riêng)', 'Xuất mạnh vào Trung Quốc, tập trung rủi ro', 'Tỷ trọng Trung Quốc, đơn giá cùng chủng loại, số mã vùng trồng còn hiệu lực', 'Bản tin Bộ tháng kế tiếp; danh sách mã vùng trồng', 'Tỷ trọng Trung Quốc giảm mà kim ngạch vẫn tăng → giả thuyết 2 yếu đi'],
  ['sugar', 'Mía đường: biên nhà máy theo giá đường hay theo sản lượng mía?', 'Giá đường thế giới/nhập khẩu quyết định giá bán', 'Sản lượng mía, chữ đường và ngày chạy quyết định chi phí đơn vị', 'Giá đường WB, tồn kho cuối vụ, biên gộp nhóm mía đường', 'BCTC quý; Pink Sheet', 'Biên gộp tăng khi giá đường giảm → yếu tố sản lượng chi phối'],
];
function outlook() {
  const p = $('#nn-ov-outlook'); if (!p) return;
  const cfQ = one({product: 'Cà phê', metric_id: 'export_quantity', source_id: 'MAE_NOV26'}), cfV = one({product: 'Cà phê', metric_id: 'export_value', source_id: 'MAE_NOV26'});
  const cfTitle = fin(cfQ?.yoy_pct) && fin(cfV?.yoy_pct) ? `Cà phê: vì sao lượng ${sg(cfQ.yoy_pct)}% mà kim ngạch ${sg(cfV.yoy_pct)}% (11T/2026, Bộ NN&MT)?` : null;
  const s1 = el('section', 'ov-sec', '<header class="ov-sh"><span class="ov-num">2.1</span><div><h3>Giả thuyết nào giải thích số mới nhất, kiểm bằng gì?</h3></div></header>');
  const c1 = el('div', 'card'); c1.dataset.blockId = 'nn-06'; c1.dataset.updateKind = 'ai'; c1.dataset.cadence = 'monthly';
  c1.innerHTML = '<div class="chart-title">Hai giả thuyết cạnh tranh cho từng mặt hàng</div><div class="chart-sub">Khung theo dõi do AI dựng từ số liệu ngày 30/11/2026 · chưa phải quan điểm analyst</div>'
    + table(['Mặt hàng', 'Câu hỏi', 'Giả thuyết 1', 'Giả thuyết 2', 'Bằng chứng phân biệt', 'Kỳ xác nhận', 'Dấu hiệu sai'], HYP.map(h => [CROPS.find(c => c[0] === h[0])[1], ...h.slice(1).map((t, i) => esc(h[0] === 'coffee' && i === 0 && cfTitle ? cfTitle : t))]), 'nn-t-wide')
    + `<div class="pw-src">Nguồn số: ${srcOf('MAE_NOV26')}; ${SRC.wb}</div>`;
  s1.append(c1); p.append(s1);
  const s2 = el('section', 'ov-sec', '<header class="ov-sh"><span class="ov-num">2.2</span><div><h3>Dữ liệu nào sắp công bố?</h3></div></header>');
  const c2 = el('div', 'card'); c2.dataset.blockId = 'nn-07'; c2.dataset.updateKind = 'event'; c2.dataset.cadence = 'monthly';
  const CAL = [['Cục Thống kê · báo cáo KTXH tháng', 'đầu tháng sau (kỳ trước 03/11/2026)', 'Tiến độ vụ, chăn nuôi, lâm nghiệp', '?sub=prod#mt2'],
    ['World Bank · Pink Sheet', 'đầu tháng (kỳ trước 03/11/2026)', 'Giá tháng trước: cà phê, gạo, đường, phân bón', '?sub=price#mt2'],
    ['Cục Hải quan · biểu 2X/2N', 'sơ bộ khoảng ngày 5–10 tháng sau; bản sửa sau đó', 'Lượng, trị giá, đơn giá theo nhóm hàng', '?sub=trade#mt2'],
    ['Bộ NN&MT · bản tin thương mại tháng', 'đầu tháng sau (kỳ trước 08/11/2026)', 'Headline xuất khẩu theo rổ của Bộ', '?sub=all#mt2'],
    ['USDA · PSD/GAIN', 'PSD hằng tháng; GAIN Grain and Feed theo quý (kỳ trước 19/10/2026)', 'Cân đối gạo, ngô, lúa mì', '?sub=balance#mt2'],
    ['BCTC quý doanh nghiệp', '≤20 ngày sau quý (công ty mẹ ≤30 ngày)', 'Doanh thu, biên, tồn kho, CFO', '?sub=sector#mt14']];
  c2.innerHTML = '<div class="chart-title">Lịch dữ liệu theo nguồn</div>' + table(['Nguồn', 'Lịch công bố', 'Kiểm chứng gì', 'Xem'], CAL.map(r => [esc(r[0]), esc(r[1]), esc(r[2]), `<a href="${r[3]}">Mở →</a>`]))
    + '<div class="pw-src">Nguồn: trang lịch/ngày đăng của từng nguồn; kỳ trước lấy từ ngày đăng thực tế</div>';
  s2.append(c2); p.append(s2);
}
/* =========================== BỨC TRANH NGÀNH =========================== */
const PIC = {
  all() {
    const p = $('#nn-pp-all');
    const x = one({product: 'Nông lâm thủy sản', metric_id: 'export_value', source_id: 'MAE_NOV26'}), x25 = one({product: 'Nông lâm thủy sản', metric_id: 'export_value', source_id: 'MAE_2025'});
    const tb = one({product: 'Nông lâm thủy sản', metric_id: 'trade_balance', source_id: 'MAE_NOV26'}), g = one({product: 'Nông lâm thủy sản', metric_id: 'real_value_added_growth'}), ip = one({product: 'Nông lâm thủy sản', metric_id: 'input_price_index_growth'});
    p.append(kpiRow([kpi('Xuất khẩu NLTS 11T/2026', nf(x.value / 1e9, 2), 'tỷ USD', `${sg(x.yoy_pct)}% so cùng kỳ`, 'ước tính, Bộ NN&MT'),
      kpi('Cả năm 2025', nf(x25.value / 1e9, 2), 'tỷ USD', `${sg(x25.yoy_pct)}% so 2024`, 'ước tính 31/12/2025; kỳ 12 tháng, không so với 10 tháng'),
      kpi('Thặng dư 11T/2026', nf(tb.value / 1e9, 2), 'tỷ USD', fin(tb.yoy_pct) ? `${sg(tb.yoy_pct)}% so cùng kỳ` : 'nguồn chưa nêu % so cùng kỳ', 'xuất − nhập NLTS'),
      kpi('GTTT NLTS 2025', sg(g.value, 2), '%', 'giá so sánh', `chi phí đầu vào 9T/2026 ${sg(ip.value, 2)}%`)]));
    flow(p, 'all', [['grp', 'Cơ cấu', 'Nhóm hàng'], ['item', 'Mặt hàng', 'Ai kéo, ai cản'], ['prod', 'Sản xuất', 'Sản lượng 2025'], ['cost', 'Chi phí', 'Giá đầu vào']]);
    stage(p, 'all', 'grp', 'Cơ cấu', 'Nhóm hàng của Bộ');
    const q1 = panel('·', 'Xuất khẩu nông sản, lâm sản tăng nhờ nhóm nào?');
    const c1 = card('nn-11', 'Xuất khẩu 11T/2026 theo nhóm của Bộ NN&MT', {sub: 'tỷ USD · % so cùng kỳ trong nhãn', source: srcOf('MAE_NOV26')});
    q1.append(c1.el); p.append(q1);
    const grp = ['Nông sản', 'Lâm sản', 'Sản phẩm chăn nuôi'].map(k => one({product: k, metric_id: 'export_value', source_id: 'MAE_NOV26'}));
    hbar(c1.host, grp.map((o, i) => ({label: `${o.product} (${sg(o.yoy_pct)}%)`, value: o.value / 1e9, color: [C.green, C.bronze, C.gold][i]})), {unit: 'tỷ USD', digits: 2});
    stage(p, 'all', 'item', 'Mặt hàng', 'Ai kéo, ai cản');
    const q2 = panel('·', 'Mặt hàng nào kéo tăng, mặt hàng nào kéo giảm?');
    const c2 = card('nn-12', 'Kim ngạch 11T/2026 so cùng kỳ theo mặt hàng', {sub: '% so cùng kỳ · bản tin làm tròn, chỉ dùng cho headline', source: srcOf('MAE_NOV26')});
    const c2b = card('nn-13', 'Kim ngạch 11T/2026 theo mặt hàng', {sub: 'tỷ USD', source: srcOf('MAE_NOV26')});
    q2.append(c2.el, c2b.el); p.append(q2);
    const IT = ['Rau quả', 'Hồ tiêu', 'Điều', 'Cao su tự nhiên', 'Cà phê', 'Gạo'].map(k => one({product: k, metric_id: 'export_value', source_id: 'MAE_NOV26'})).filter(Boolean).sort((a, b) => b.yoy_pct - a.yoy_pct);
    hbar(c2.host, IT.map(o => ({label: o.product, value: o.yoy_pct, color: o.yoy_pct >= 0 ? C.teal : C.plum})), {unit: '%', digits: 1});
    hbar(c2b.host, [...IT].sort((a, b) => b.value - a.value).map(o => ({label: o.product, value: o.value / 1e9, color: C.navy})), {unit: 'tỷ USD', digits: 2});
    stage(p, 'all', 'prod', 'Sản xuất', 'Sản lượng 2025');
    const q3 = panel('·', 'Sản lượng cây trồng 2025 tăng ở đâu?');
    const c3 = card('nn-14', 'Sản lượng 2025 so năm trước theo cây', {sub: '% · thông cáo đầu năm 05/01/2026 · cây có công bố tốc độ', source: srcOf('NSO_JAN26'), cadence: 'annual'});
    q3.append(c3.el); p.append(q3);
    const PR = find({source_id: 'NSO_JAN26', metric_id: 'production', period_kind: 'year', geo_id: 'VN'}).filter(o => fin(o.yoy_pct) && !/Thủy sản/.test(o.product)).sort((a, b) => b.yoy_pct - a.yoy_pct);
    hbar(c3.host, PR.map(o => ({label: `${o.product} · ${tons(o.value, 3)}`, value: o.yoy_pct, color: o.yoy_pct >= 0 ? C.green : C.plum})), {unit: '%', digits: 1});
    stage(p, 'all', 'cost', 'Chi phí', 'Giá đầu vào');
    const q4 = panel('·', 'Giá nguyên liệu nông sản tăng ở nhóm nào?');
    const c4 = card('nn-15', 'Chỉ số giá nguyên nhiên vật liệu sản phẩm NLTS 9T/2026', {sub: '% so cùng kỳ · nguồn chỉ công bố tốc độ tăng (không có chỉ số mức)', source: srcOf('NSO_PRICE_Q326'), cadence: 'quarterly'});
    q4.append(c4.el); p.append(q4);
    hbar(c4.host, find({metric_id: 'input_price_index_growth'}).filter(o => !/^Thủy sản/.test(o.product)).sort((a, b) => b.value - a.value).map(o => ({label: o.product, value: o.value, color: o.product === 'Nông lâm thủy sản' ? C.navy : C.gold})), {unit: '%', digits: 2});
    finish(p, 1);
  },
  prod() {
    const p = $('#nn-pp-prod');
    const yb = one({product: 'Lúa', metric_id: 'production', source_id: 'NSO_YB25'}), er = one({product: 'Lúa', metric_id: 'production', source_id: 'NSO_JAN26', period_kind: 'year'});
    const yl = one({product: 'Lúa', metric_id: 'yield', source_id: 'NSO_YB25'}), dr = one({product: 'Sầu riêng', metric_id: 'production', geo_id: 'VN'}), cf = one({product: 'Cà phê', metric_id: 'production', geo_id: 'VN'});
    p.append(kpiRow([kpi('Lúa 2025 · Niên giám', nf(yb.value / 1e6, 1), 'triệu tấn', `thông cáo 05/01: ${nf(er.value / 1e6, 2)}`, 'mặc định lấy Niên giám (công bố sau, cùng định nghĩa)'),
      kpi('Năng suất lúa 2025', nf(yl.value * 10, 1), 'tạ/ha', `diện tích ${nf(ov({product: 'Lúa', metric_id: 'sown_area', source_id: 'NSO_YB25'}) / 1e6, 2)} triệu ha gieo trồng`, 'Niên giám; 1 tạ = 0,1 tấn'),
      kpi('Cà phê 2025', nf(cf.value / 1e6, 3), 'triệu tấn', `${sg(cf.yoy_pct)}% so 2024`, 'thông cáo đầu năm'),
      kpi('Sầu riêng 2025', nf(dr.value / 1e6, 3), 'triệu tấn', `${sg(dr.yoy_pct)}% so 2024`, 'thông cáo đầu năm')]));
    flow(p, 'prod', [['ver', 'Số chính thức', 'Hai lần công bố'], ['area', 'Diện tích × năng suất', 'Phân rã sản lượng'], ['season', 'Mùa vụ', 'Vụ và tiến độ'], ['region', 'Vùng', 'Tỉnh trọng điểm']]);
    stage(p, 'prod', 'ver', 'Số chính thức', 'Hai lần công bố');
    const q1 = panel('·', 'Sản lượng lúa 2025 là bao nhiêu, theo bản nào?');
    const c1 = card('nn-20', 'Sản lượng lúa 2025 theo lần công bố', {sub: 'chọn ngày "tính đến" để xem bản có hiệu lực tại thời điểm đó', source: `${srcOf('NSO_JAN26')}; ${srcOf('NSO_YB25')}`, cadence: 'annual',
      info: 'Một chuỗi, hai lần công bố: thông cáo đầu năm (05/01/2026) và Niên giám (30/06/2026). Số mặc định là bản công bố sau cùng định nghĩa. Không ghi đè: bản trước vẫn tra được theo ngày.'});
    q1.append(c1.el); p.append(q1);
    const V = find({product: 'Lúa', geo_id: 'VN', period: '2025', period_kind: 'year'}).filter(o => ['production', 'sown_area', 'yield'].includes(o.metric_id));
    const inp = el('input'); inp.type = 'date'; inp.value = '2026-11-30'; inp.className = 'nn-sel'; inp.setAttribute('aria-label', 'Tính đến ngày'); c1.ctl.append(el('span', 'nn-lab', 'Tính đến'), inp);
    const d1 = () => {
      const asof = inp.value || '2026-11-30', pick = m => V.filter(o => o.metric_id === m && o.published_at && o.published_at <= asof).sort((a, b) => b.published_at.localeCompare(a.published_at))[0];
      const fmt = (m, v) => m === 'production' ? nf(v / 1e6, 2) + ' triệu tấn' : m === 'sown_area' ? nf(v / 1e6, 2) + ' triệu ha' : nf(v * 10, 1) + ' tạ/ha';
      c1.host.innerHTML = table(['Chỉ tiêu', 'Thông cáo 05/01/2026', 'Niên giám 30/06/2026', `Bản có hiệu lực ngày ${dL(asof)}`], ['production', 'sown_area', 'yield'].map(m => {
        const e = V.find(o => o.metric_id === m && o.source_id === 'NSO_JAN26'), y = V.find(o => o.metric_id === m && o.source_id === 'NSO_YB25'), k = pick(m);
        return [{production: 'Sản lượng', sown_area: 'Diện tích gieo trồng', yield: 'Năng suất'}[m], e ? fmt(m, e.value) : '–', y ? fmt(m, y.value) : '–', k ? `<b>${fmt(m, k.value)}</b> ${badge(k.status)}` : '<span class="nn-na">chưa công bố</span>'];
      }));
    };
    inp.addEventListener('change', d1); d1();
    stage(p, 'prod', 'area', 'Diện tích × năng suất', 'Phân rã sản lượng');
    const q2 = panel('·', 'Sản lượng lúa đổi vì diện tích hay năng suất?');
    const c2 = card('nn-21', 'Phân rã thay đổi sản lượng lúa theo niên vụ (USDA Post)', {sub: 'triệu tấn lúa · ΔQ = ΔDT × NS₀ + DT₀ × ΔNS + ΔDT × ΔNS · chọn niên vụ', source: srcOf('USDA_GRAIN_OCT26'), cadence: 'quarterly',
      info: 'Dùng diện tích thu hoạch và năng suất của USDA (niên vụ, cột New Post), khác diện tích gieo trồng năm lịch của Cục Thống kê. 2026/27 là dự báo. Phần tương tác hiện riêng để tổng khép kín.'});
    q2.append(c2.el); p.append(q2);
    const U = m => y => ov({source_id: 'USDA_GRAIN_OCT26', product: 'Lúa', metric_id: m, period: y});
    let y2 = '2025/26';
    const d2 = () => { const y0 = y2 === '2025/26' ? '2024/25' : '2025/26', A0 = U('harvested_area')(y0), A1 = U('harvested_area')(y2), Y0 = U('yield')(y0), Y1 = U('yield')(y2), Q0 = U('production')(y0), Q1 = U('production')(y2);
      waterfall(c2.host, [{label: `Sản lượng ${y0}`, value: Q0 / 1e6, total: true}, {label: 'Diện tích', value: (A1 - A0) * Y0 / 1e6}, {label: 'Năng suất', value: A0 * (Y1 - Y0) / 1e6}, {label: 'Tương tác', value: (A1 - A0) * (Y1 - Y0) / 1e6},
        {label: `Sản lượng ${y2}${y2 === '2026/27' ? ' (dự báo)' : ''}`, value: Q1 / 1e6, total: true}], {unit: 'triệu tấn', digits: 2, zero: false}); };
    seg(c2, 'Niên vụ', [['2025/26', '2024/25 → 2025/26'], ['2026/27', '2025/26 → 2026/27 (dự báo)']], y2, k => { y2 = k; d2(); }); d2();
    const q3 = panel('·', 'Cây hàng năm nào chiếm nhiều đất, cho nhiều sản lượng?');
    const c3 = card('nn-22', 'Diện tích gieo trồng và sản lượng cây hàng năm 2025', {sub: 'nghìn ha · nghìn tấn · năng suất tự tính = sản lượng ÷ diện tích gieo trồng (định nghĩa Cục Thống kê)', source: srcOf('NSO_JAN26'), cadence: 'annual'});
    q3.append(c3.el); p.append(q3);
    const AN = ['Lúa', 'Ngô', 'Rau các loại', 'Khoai lang', 'Lạc', 'Đậu tương'].map(k => [k, ov({product: k, metric_id: 'sown_area', source_id: 'NSO_JAN26'}), ov({product: k, metric_id: 'production', source_id: 'NSO_JAN26', period_kind: 'year'})]);
    c3.host.innerHTML = table(['Cây', 'Diện tích gieo trồng (nghìn ha)', 'Sản lượng (nghìn tấn)', 'Năng suất (tạ/ha)'], AN.map(([k, A, Q]) => [k, nf(A / 1e3, 1), nf(Q / 1e3, 1), nf(Q / A * 10, 1)]));
    stage(p, 'prod', 'season', 'Mùa vụ', 'Vụ và tiến độ');
    const q4 = panel('·', 'Vụ nào đóng góp nhiều nhất cho sản lượng lúa?');
    const c4 = card('nn-23', 'Sản lượng lúa 2025 theo vụ', {sub: 'triệu tấn · thông cáo 05/01/2026 · tổng các vụ có thể lệch tổng năm do làm tròn', source: srcOf('NSO_JAN26'), cadence: 'annual'});
    const c5 = card('nn-24', 'Tiến độ vụ mùa và thu đông 2026 đến 20/11/2026', {sub: 'nghìn ha · số đến ngày chốt, không so với cả vụ', source: srcOf('NSO_NOV26'), cadence: 'monthly'});
    q4.append(c4.el, c5.el); p.append(q4);
    const SE = find({period_kind: 'crop_season', product: 'Lúa'});
    hbar(c4.host, SE.map(o => ({label: o.breakdown, value: o.value / 1e6, color: C.gold})), {unit: 'triệu tấn', digits: 2});
    const sum = SE.reduce((s, o) => s + o.value, 0);
    c4.el.querySelector('.pw-src').insertAdjacentHTML('beforebegin', `<div class="pw-src-note">Tổng bốn vụ ${nf(sum / 1e6, 2)} triệu tấn so với tổng năm ${nf(er.value / 1e6, 2)} triệu tấn (chênh ${nf((sum - er.value) / 1e3, 0)} nghìn tấn, số làm tròn của nguồn)</div>`);
    const AS = find({period_kind: 'as_of', source_id: 'NSO_NOV26'}), TD = D.calc?.rice_thu_dong_sown_yoy_20261120;
    const g = (b, m) => AS.find(o => o.breakdown === b && o.metric_id === m);
    c5.host.innerHTML = table(['Vụ', 'Chỉ tiêu', 'Giá trị', 'So cùng kỳ', 'Tiến độ'], [
      ['Vụ mùa', 'Diện tích gieo cấy', nf(g('Vụ mùa', 'sown_area').value / 1e3, 1), '', ''],
      ['Vụ mùa', 'Đã thu hoạch', nf(g('Vụ mùa', 'harvested_area').value / 1e3, 1), sg(g('Vụ mùa', 'harvested_area').yoy_pct) + '%', `<div class="nn-prog"><i style="width:${g('Vụ mùa', 'harvest_progress').value}%"></i></div>${nf(g('Vụ mùa', 'harvest_progress').value, 1)}%`],
      ['Thu đông', 'Diện tích gieo cấy', nf(g('Vụ thu đông', 'sown_area').value / 1e3, 1), fin(g('Vụ thu đông', 'sown_area').yoy_pct) ? sg(g('Vụ thu đông', 'sown_area').yoy_pct) + '%' : (TD ? `<span title="Số tự tính, không phải số Cục Thống kê công bố">${sg(TD.value)}%*</span>` : '–'), '']]);
    if (TD) c5.el.querySelector('.pw-src').insertAdjacentHTML('beforebegin', `<div class="pw-src-note">* Số tự tính (lớp tính toán, không phải số Cục Thống kê công bố): nguồn ghi "${esc(TD.quote)}"; ${sg(TD.delta / 1e3)} ÷ (${nf(TD.level / 1e3, 1)} ${TD.delta < 0 ? '+' : '−'} ${nf(Math.abs(TD.delta) / 1e3, 1)}) × 100 = ${sg(TD.value, 2)}%.</div>`);
    stage(p, 'prod', 'region', 'Vùng', 'Tỉnh trọng điểm');
    const q5 = panel('·', 'Tỉnh trọng điểm chiếm bao nhiêu sản lượng cả nước?');
    const c6 = card('nn-25', 'Vùng trọng điểm theo tỉnh (địa giới 34 tỉnh, 2025)', {sub: 'chọn tỉnh · tỷ trọng = sản lượng tỉnh ÷ cả nước cùng năm · tỉnh chưa có số để trống', source: srcOf('NSO_DAKLAK_2025') + '; ' + srcOf('NSO_JAN26'), cadence: 'annual',
      info: 'Mã hành chính sau sắp xếp (Nghị quyết 202/2025/QH15). Mới nạp Đắk Lắk (mã 66); 33 tỉnh khác chưa có số trong bộ nền. Diện tích trồng tách khỏi diện tích cho sản phẩm. Không cộng số tỉnh vào toàn quốc, không trộn địa giới 63 và 34 tỉnh.'});
    q5.append(c6.el); p.append(q5);
    const PROV = [['VN-66', 'Đắk Lắk'], ['', 'Lâm Đồng · chưa có số'], ['', 'Gia Lai · chưa có số'], ['', 'An Giang · chưa có số'], ['', 'Đồng Tháp · chưa có số'], ['', 'Cần Thơ · chưa có số']];
    const sel = el('select', 'nn-sel'); sel.setAttribute('aria-label', 'Tỉnh'); sel.innerHTML = PROV.map(([k, t]) => `<option value="${k}"${k ? '' : ' disabled'}>${t}</option>`).join(''); c6.ctl.append(sel);
    const d6 = () => {
      const geo = sel.value, R = find({geo_id: geo}), crops = [...new Set(R.map(o => o.product))];
      c6.host.innerHTML = table(['Cây / chỉ tiêu', 'Diện tích (ha)', 'Diện tích cho sản phẩm (ha)', 'Sản lượng (tấn)', 'So 2024', 'Tỷ trọng cả nước'], crops.map(k => {
        const f = m => R.find(o => o.product === k && o.metric_id === m), pr = f('production') || f('liveweight_output') || f('slaughter_output') || f('harvested_wood');
        const nat = pr && ov({product: k === 'Mủ cao su quy khô' ? 'Cao su' : k, metric_id: pr.metric_id, geo_id: 'VN', source_id: 'NSO_JAN26'}) || (pr && ov({product: k, metric_id: pr.metric_id, geo_id: 'VN', source_id: 'NSO_YB25'}));
        return [esc(k), nf((f('sown_area') || f('planted_area'))?.value), nf(f('bearing_area')?.value), pr ? nf(pr.value) + (pr.unit === 'm3' ? ' m³' : '') : '–', pr && fin(pr.yoy_pct) ? sg(pr.yoy_pct, 2) + '%' : '', nat && pr ? nf(pr.value / nat * 100, 1) + '%' : '<span class="nn-na">—</span>'];
      }));
    };
    sel.addEventListener('change', d6); d6();
    finish(p, 2);
  },
  price() {
    const p = $('#nn-pp-price'), rb = last('wb_coffee_robusta'), rv = last('fao_rice_vn5'), ur = last('wb_urea'), fx = last('pub_usdvnd');
    p.append(kpiRow([kpi('Robusta · ' + mL(rb.date), nf(rb.value, 2), 'USD/kg', `${sg(yoy('wb_coffee_robusta', rb.date))}% so cùng kỳ`, 'World Bank, bình quân tháng', tail('wb_coffee_robusta', 36), C.navy),
      kpi('Gạo VN 5% tấm · ' + mL(rv.date), nf(rv.value, 0), 'USD/tấn', `${sg(yoy('fao_rice_vn5', rv.date))}% so cùng kỳ`, `Thái 5%: ${nf(val('fao_rice_thai5', rv.date), 0)} (FAO)`, tail('fao_rice_vn5', 36), C.gold),
      kpi('Urê · ' + mL(ur.date), nf(ur.value, 0), 'USD/tấn', `${sg(yoy('wb_urea', ur.date))}% so cùng kỳ`, 'World Bank', tail('wb_urea', 36), C.plum),
      kpi('USD/VND · ' + mL(fx.date), nf(fx.value, 0), 'đồng', `${sg(yoy('pub_usdvnd', fx.date))}% so cùng kỳ`, 'tỷ giá trung tâm, bình quân tháng', tail('pub_usdvnd', 36), C.grey)]));
    flow(p, 'price', [['input', 'Đầu vào', 'Phân bón, thức ăn, năng lượng'], ['world', 'Giá thế giới', 'Benchmark theo mặt hàng'], ['rice', 'Gạo', 'Xuất xứ cạnh tranh'], ['dom', 'Trong nước', 'Giá bán buôn ĐBSCL']]);
    stage(p, 'price', 'input', 'Đầu vào', 'Phân bón, thức ăn, năng lượng');
    const q0 = panel('·', 'Chi phí đầu vào đang tăng hay giảm?');
    const c0 = card('nn-30', 'Giá đầu vào quốc tế — chỉ số 100', {sub: 'chỉ số 100 = tháng đầu của khung, chỉ tính khi tháng gốc có số · bình quân tháng', source: SRC.wb,
      info: 'Urê, DAP, kali, TSP là phân bón; ngô, khô đậu, lúa mì là nguyên liệu thức ăn; Brent, khí châu Âu là năng lượng. Benchmark quốc tế, không phải giá nhập về Việt Nam.'});
    q0.append(c0.el); p.append(q0);
    const IN = [['wb_urea', 'Urê', C.plum], ['wb_dap', 'DAP', C.gold], ['wb_kcl', 'Kali', C.bronze], ['wb_maize', 'Ngô', C.green], ['wb_soybean_meal', 'Khô đậu', C.teal], ['wb_wheat_hrw', 'Lúa mì', C.sky], ['wb_brent', 'Brent', C.grey]];
    let w0 = '5y';
    const d0 = () => { const end = last('wb_urea').date, L = months(w0 === '3y' ? ymAdd(end, -35) : w0 === '5y' ? ymAdd(end, -59) : '2010-01', end);
      chart(c0.host, 'nn-30-' + w0, L.map(mL), IN.map(([k, n, col]) => { const b = val(k, L[0]); return {name: n, color: col, values: L.map(m => fin(val(k, m)) && b ? val(k, m) / b * 100 : null)}; }), {unit: `chỉ số (${mL(L[0])} = 100)`, digits: 1, zeroBase: false}); };
    seg(c0, 'Khung', [['3y', '3 năm'], ['5y', '5 năm'], ['all', 'Từ 2010']], w0, k => { w0 = k; d0(); }); d0();
    dlBtn(c0, 'gia-dau-vao.csv', () => { const L = months('2010-01', last('wb_urea').date); return [['thang', ...IN.map(x => x[1] + ' (' + S[x[0]].unit + ')')], L.map(m => [m, ...IN.map(x => val(x[0], m))])]; });
    stage(p, 'price', 'world', 'Giá thế giới', 'Benchmark theo mặt hàng');
    const q1 = panel('·', 'Giá nông sản thế giới đang ở đâu so với mùa vụ các năm trước?');
    const c1 = card('nn-31', 'Benchmark theo mặt hàng và dải mùa vụ 5 năm', {sub: 'bình quân tháng · dải = thấp nhất – cao nhất cùng tháng của 5 năm đủ 12 tháng gần nhất', source: SRC.wb,
      info: 'World Bank Pink Sheet: giá báo tham chiếu theo xuất xứ ghi trong tên chuỗi (vd Robusta, gạo Việt Nam 5%), bình quân tháng; công bố đầu tháng sau. Không phải đơn giá thực hiện của Hải quan. Dải mùa vụ chỉ dựng khi đủ 5 năm.'});
    q1.append(c1.el); p.append(q1);
    const BM = Object.entries(S).filter(([k, s]) => s.kind === 'benchmark').map(([k, s]) => [k, s.name + ' (' + s.unit + ')']);
    let k1 = 'wb_coffee_robusta', v1 = 'season';
    const d1 = () => {
      const R = recs(k1), end = R.at(-1).date, ys = [...new Set(R.map(r => r.date.slice(0, 4)))].filter(y => R.filter(r => r.date.startsWith(y)).length === 12).slice(-5), unit = S[k1].unit;
      if (v1 === 'season') {
        const cats = Array.from({length: 12}, (_, i) => `T${String(i + 1).padStart(2, '0')}`), mm = i => ys.map(y => val(k1, `${y}-${String(i + 1).padStart(2, '0')}`)).filter(fin);
        const cy = end.slice(0, 4), py = String(+cy - 1);
        chart(c1.host, 'nn-31-s-' + k1, cats, [{name: `Thấp nhất ${ys[0]}–${ys.at(-1)}`, color: '#C9D0EE', values: cats.map((_, i) => ys.length >= 5 ? Math.min(...mm(i)) : null)},
          {name: `Cao nhất ${ys[0]}–${ys.at(-1)}`, color: '#8997D6', values: cats.map((_, i) => ys.length >= 5 ? Math.max(...mm(i)) : null)},
          {name: py, color: C.gold, values: cats.map((_, i) => val(k1, `${py}-${String(i + 1).padStart(2, '0')}`))}, {name: cy, color: C.navy, values: cats.map((_, i) => val(k1, `${cy}-${String(i + 1).padStart(2, '0')}`))}], {unit, digits: 2, zeroBase: false, time: false});
      } else {
        const L = months(v1 === '10y' ? ymAdd(end, -119) : ymAdd(end, -35), end);
        chart(c1.host, 'nn-31-' + v1 + k1, L.map(mL), [{name: S[k1].name, color: C.navy, values: L.map(m => val(k1, m))}], {unit, digits: 2, zeroBase: false});
      }
    };
    select(c1, 'Benchmark', BM, k1, k => { k1 = k; d1(); });
    seg(c1, 'Cách xem', [['season', 'Mùa vụ'], ['3y', '3 năm'], ['10y', '10 năm']], v1, k => { v1 = k; d1(); }); d1();
    dlBtn(c1, 'benchmark.csv', () => [['thang', S[k1].name + ' (' + S[k1].unit + ')'], recs(k1).map(r => [r.date, r.value])]);
    const q2 = panel('·', 'Giá Robusta và Arabica đi cùng chiều không?');
    const c2 = card('nn-32', 'Cà phê Robusta và Arabica', {sub: 'USD/kg · bình quân tháng', source: SRC.wb});
    q2.append(c2.el); p.append(q2);
    const L2 = months('2019-01', rb.date);
    chart(c2.host, 'nn-32', L2.map(mL), [{name: 'Robusta', color: C.navy, values: L2.map(m => val('wb_coffee_robusta', m))}, {name: 'Arabica', color: C.gold, values: L2.map(m => val('wb_coffee_arabica', m))}], {unit: 'USD/kg', digits: 2, zeroBase: false});
    stage(p, 'price', 'rice', 'Gạo', 'Xuất xứ cạnh tranh');
    const q3 = panel('·', 'Gạo Việt Nam đắt hay rẻ hơn Thái Lan, Ấn Độ, Pakistan?');
    const c3 = card('nn-33', 'Giá xuất khẩu gạo theo xuất xứ', {sub: 'USD/tấn · bình quân tháng của báo giá tuần · cùng nhóm % tấm khi so', source: SRC.fao,
      info: `FAO GIEWS FPMA: Việt Nam 5% và 25% tấm, Thái Lan 5%, Ấn Độ 25%, Pakistan 25%. Giá báo FOB, không phải đơn giá thực hiện. World Bank cũng có gạo Việt Nam 5% (${nf(last('wb_rice_vn5').value, 1)} USD/tấn ${mL(last('wb_rice_vn5').date)}; FAO ${mL(rv.date)}: ${nf(rv.value, 1)} USD/tấn), khác nguồn nên vẽ riêng ở 3.2. Chỉ báo Chu kỳ dùng chuỗi World Bank.`});
    const c3b = card('nn-34', 'Chênh gạo Việt Nam 5% − Thái Lan 5%', {sub: 'USD/tấn · âm = gạo Việt Nam rẻ hơn', source: SRC.fao + '; tự tính'});
    q3.append(c3.el, c3b.el); p.append(q3);
    const L3 = months('2019-01', rv.date);
    chart(c3.host, 'nn-33', L3.map(mL), [['fao_rice_vn5', 'Việt Nam 5%', C.navy], ['fao_rice_vn25', 'Việt Nam 25%', C.sky], ['fao_rice_thai5', 'Thái Lan 5%', C.gold], ['fao_rice_india25', 'Ấn Độ 25%', C.plum], ['fao_rice_pak25', 'Pakistan 25%', C.teal]]
      .map(([k, n, col]) => ({name: n, color: col, values: L3.map(m => val(k, m))})), {unit: 'USD/tấn', zeroBase: false});
    dlBtn(c3, 'gia-gao-fob.csv', () => [['thang', 'VN 5%', 'VN 25%', 'Thai 5%', 'An Do 25%', 'Pakistan 25%'], L3.map(m => [m, ...['fao_rice_vn5', 'fao_rice_vn25', 'fao_rice_thai5', 'fao_rice_india25', 'fao_rice_pak25'].map(k => val(k, m))])]);
    if (window.ChartTypes) ChartTypes.balance(c3b.host, {labels: L3.map(mL), values: L3.map(m => fin(val('fao_rice_vn5', m)) && fin(val('fao_rice_thai5', m)) ? val('fao_rice_vn5', m) - val('fao_rice_thai5', m) : null), digits: 0, unit: 'USD/tấn', posColor: C.navy, negColor: C.plum});
    stage(p, 'price', 'dom', 'Trong nước', 'Giá bán buôn ĐBSCL');
    const q4 = panel('·', 'Giá gạo trong nước có đi cùng giá xuất khẩu không?');
    const c4 = card('nn-35', 'Gạo 5% tấm bán buôn ĐBSCL', {sub: 'đồng/kg · bình quân tháng của báo giá tuần theo tỉnh', source: SRC.fao + ' (nguồn gốc: báo giá trong nước)',
      info: 'Giá bán buôn gạo 5% tấm tại An Giang, Đồng Tháp, Bạc Liêu. Khác giá lúa tại ruộng; giá tại vườn/ruộng có điểm lấy giá và grade chưa có nguồn máy đọc được.'});
    q4.append(c4.el); p.append(q4);
    const L4 = months('2019-01', last('fao_rice5_angiang').date);
    chart(c4.host, 'nn-35', L4.map(mL), [['fao_rice5_angiang', 'An Giang', C.navy], ['fao_rice5_dongthap', 'Đồng Tháp', C.gold], ['fao_rice5_baclieu', 'Bạc Liêu', C.teal]].map(([k, n, col]) => ({name: n, color: col, values: L4.map(m => val(k, m))})), {unit: 'đồng/kg', zeroBase: false});
    finish(p, 3);
  },
  trade() {
    const p = $('#nn-pp-trade');
    const cf = one({product: 'Cà phê', metric_id: 'export_value', source_id: 'MAE_NOV26'}), rc = one({product: 'Gạo', metric_id: 'export_value', source_id: 'MAE_NOV26'}), rq = one({product: 'Rau quả', metric_id: 'export_value', source_id: 'MAE_NOV26'});
    const lc = last('hq_x_coffee');
    p.append(kpiRow([kpi('Cà phê 11T/2026', nf(cf.value / 1e9, 2), 'tỷ USD', `${sg(cf.yoy_pct)}% · lượng ${sg(ov({product: 'Cà phê', metric_id: 'export_quantity', source_id: 'MAE_NOV26'}) && one({product: 'Cà phê', metric_id: 'export_quantity', source_id: 'MAE_NOV26'}).yoy_pct)}%`, 'Bộ NN&MT, ước tính'),
      kpi('Gạo 11T/2026', nf(rc.value / 1e9, 2), 'tỷ USD', `${sg(rc.yoy_pct)}% · lượng ${sg(one({product: 'Gạo', metric_id: 'export_quantity', source_id: 'MAE_NOV26'}).yoy_pct)}%`, 'Bộ NN&MT, ước tính'),
      kpi('Rau quả 11T/2026', nf(rq.value / 1e9, 2), 'tỷ USD', `${sg(rq.yoy_pct)}% so cùng kỳ`, 'Bộ NN&MT, ước tính'),
      kpi('Cà phê ' + mL(lc.date), nf(lc.value, 1), 'triệu USD', `${sg(yoy('hq_x_coffee', lc.date))}% · đơn giá ${nf(lc.px)} USD/tấn`, `Hải quan, ${lc.status || ''}`, tail('hq_x_coffee', 24), C.navy)]));
    flow(p, 'trade', [['qpv', 'Lượng · giá · kim ngạch', 'Theo tháng'], ['bridge', 'Cầu nối', 'Tháng và lũy kế'], ['bm', 'So benchmark', 'Đơn giá vs giá thế giới'], ['mkt', 'Thị trường', 'Tập trung'], ['tbl', 'Biểu Hải quan', 'Tháng 4/2026'], ['imp', 'Nhập đầu vào', 'Ngô, đậu tương, thức ăn']]);
    stage(p, 'trade', 'qpv', 'Lượng · giá · kim ngạch', 'Theo tháng');
    const CU = {coffee: ['hq_x_coffee', 'Cà phê'], rice: ['hq_x_rice', 'Gạo'], cashew: ['hq_x_cashew', 'Hạt điều'], pepper: ['hq_x_pepper', 'Hạt tiêu'], tea: ['hq_x_tea', 'Chè'],
      cassava: ['hq_x_cassava', 'Sắn & SP sắn'], rubber: ['hq_x_rubber', 'Cao su'], fruit: ['hq_x_fruit', 'Rau quả']};
    Object.keys(CU).forEach(k => { if (!S[CU[k][0]]) delete CU[k]; });
    let k1 = CU[URLP.get('crop')] ? URLP.get('crop') : CU[state.crop] ? state.crop : 'coffee';
    const q1 = panel('·', 'Kim ngạch đổi do lượng hay do đơn giá?');
    const c1 = card('nn-40', 'Lượng, đơn giá và kim ngạch xuất khẩu — chung trục thời gian', {sub: 'theo tháng từ 2019 · đơn giá = trị giá ÷ lượng cùng nhóm Hải quan', source: SRC.customs + '; tự tính',
      info: 'Nhóm hàng theo biểu 2X của Hải quan (vd "Cà phê" gồm mọi chủng loại trong nhóm), bản chính thức thay bản sơ bộ khi có. Đơn giá tổng hợp chịu ảnh hưởng của cơ cấu chủng loại và thị trường. Tháng thiếu số để trống, không nối qua.'});
    q1.append(c1.el); p.append(q1);
    c1.host.classList.add('nn-3p');
    const d1 = () => {
      const [k] = CU[k1], L = months('2019-01', last(k).date);
      c1.host.innerHTML = '<div class="nn-3p-h"></div><div class="nn-3p-h"></div><div class="nn-3p-h"></div>';
      const H = c1.host.children;
      if (!S[k].qty_unit) { H[0].innerHTML = H[1].innerHTML = '<p class="nn-na">Biểu Hải quan không ghi lượng cho nhóm này: chỉ có kim ngạch, không tính đơn giá.</p>'; chart(H[2], 'nn-40v-' + k1, L.map(mL), [{name: 'Kim ngạch (triệu USD)', color: C.navy, kind: 'bar', values: L.map(m => val(k, m))}], {unit: 'triệu USD', digits: 1, native: 'bar'}); return; }
      chart(H[0], 'nn-40q-' + k1, L.map(mL), [{name: 'Lượng (nghìn tấn)', color: C.teal, kind: 'bar', values: L.map(m => val(k, m, 'qty'))}], {unit: 'nghìn tấn', digits: 1, native: 'bar'});
      chart(H[1], 'nn-40p-' + k1, L.map(mL), [{name: 'Đơn giá (USD/tấn)', color: C.gold, values: L.map(m => val(k, m, 'px'))}], {unit: 'USD/tấn', zeroBase: false});
      chart(H[2], 'nn-40v-' + k1, L.map(mL), [{name: 'Kim ngạch (triệu USD)', color: C.navy, kind: 'bar', values: L.map(m => val(k, m))}], {unit: 'triệu USD', digits: 1, native: 'bar'});
    };
    seg(c1, 'Mặt hàng', Object.entries(CU).map(([k, [, n]]) => [k, n]), k1, k => { k1 = k; if (CROP_KEYS.has(k)) state.crop = k; setParam('crop', k); d1(); d1b(); }); d1();
    dlBtn(c1, 'xuat-khau-thang.csv', () => { const [k, n] = CU[k1]; return [['thang', 'mat_hang', 'luong_nghin_tan', 'don_gia_usd_tan', 'kim_ngach_trieu_usd', 'ban_cong_bo'], recs(k).map(r => [r.date, n, r.qty, r.px, r.value, r.status])]; });
    stage(p, 'trade', 'bridge', 'Cầu nối', 'Lượng vs giá');
    const cfq = one({product: 'Cà phê', metric_id: 'export_quantity', source_id: 'MAE_OCT26'}), cf10 = one({product: 'Cà phê', metric_id: 'export_value', source_id: 'MAE_OCT26'}); // cầu nối giữ kỳ 10T (bridge_coffee_10m)
    const BL = D.bridge_coffee, pL = per => { const y = per.split('/')[1]; return `${+y.slice(5)}T/${y.slice(0, 4)}`; };
    const q2 = panel('·', BL ? `Cà phê ${pL(BL.period1)}: lượng ${BL.yoy_q >= 0 ? 'tăng' : 'giảm'} ${nf(Math.abs(BL.yoy_q), 1)}% sao kim ngạch ${BL.yoy_v >= 0 ? 'tăng' : 'giảm'} ${nf(Math.abs(BL.yoy_v), 1)}%?`
      : fin(cfq?.yoy_pct) && fin(cf10.yoy_pct) ? `Cà phê 10 tháng: lượng ${cfq.yoy_pct >= 0 ? 'tăng' : 'giảm'} ${nf(Math.abs(cfq.yoy_pct), 1)}% sao kim ngạch ${cf10.yoy_pct >= 0 ? 'tăng' : 'giảm'} ${nf(Math.abs(cf10.yoy_pct), 1)}%?` : 'Cà phê 10 tháng: lượng và kim ngạch đổi khác nhau vì sao?');
    const B = D.bridge_coffee_10m;
    // Đối chiếu số làm tròn của bản tin Bộ với Hải quan cùng kỳ T1–T10 (hai nguồn lệch nhau, không chọn một: ghi cạnh nhau).
    const hq10 = (y, f) => { let t = 0; for (let i = 1; i <= 10; i++) { const x = val('hq_x_coffee', `${y}-${String(i).padStart(2, '0')}`, f); if (!fin(x)) return null; t += x; } return t; };
    const hv1 = hq10(2026, 'value'), hv0 = hq10(2025, 'value'), hq1 = hq10(2026, 'qty'), hq0 = hq10(2025, 'qty');
    const hqNote = [hv1, hv0, hq1, hq0].every(fin) && hq1 && hq0 ? ` Đối chiếu Hải quan T1–T10 (số cộng tháng): trị giá ${sg((hv1 / hv0 - 1) * 100)}%, lượng ${sg((hq1 / hq0 - 1) * 100)}%, đơn giá ${nf(hv1 / hq1 * 1000, 0)} USD/tấn; đơn giá của cầu nối này là ${nf(B.p1, 0)} USD/tấn do làm tròn lượng. Hai nguồn lệch nhau, cả hai được giữ.` : '';
    const mae11 = [one({product: 'Cà phê', metric_id: 'export_value', source_id: 'MAE_NOV26'}), one({product: 'Cà phê', metric_id: 'export_quantity', source_id: 'MAE_NOV26'})];
    const maeNote = mae11.every(Boolean) ? ` Chuỗi ước tính Bộ NN&MT tách riêng, không dùng trong cầu nối: 11T/2026 ${nf(mae11[0].value / 1e9, 2)} tỷ USD (${sg(mae11[0].yoy_pct)}%), ${nf(mae11[1].value / 1e6, 2)} triệu tấn (${sg(mae11[1].yoy_pct)}%) — số làm tròn. Cầu nối cũ 10T theo bản tin Bộ (kỳ gốc suy từ % làm tròn): ${nf(B.v0 / 1e9, 2)} → ${nf(B.v1 / 1e9, 2)} tỷ USD.` : '';
    const c2 = BL ? card('nn-41', `Cầu nối kim ngạch cà phê ${pL(BL.period0)} → ${pL(BL.period1)}`, {sub: 'tỷ USD · ΔV = (Q₁ − Q₀)·P₀ + Q₁·(P₁ − P₀) · P = trị giá ÷ lượng · hai năm cùng nguồn Hải quan · tổng khép kín', source: srcOf(BL.source0) + '; ' + srcOf(BL.source1) + '; tự tính', cadence: 'monthly',
      info: `Kỳ chọn tự động: kỳ lũy kế chung mới nhất có đủ lượng và trị giá của cả hai năm trong biểu 2X (${pL(BL.period1)} bản ${STATUS[BL.status1] || BL.status1}; ${pL(BL.period0)} bản chính thức). Lượng ${nf(BL.q0)} → ${nf(BL.q1)} tấn (${sg(BL.yoy_q)}%); trị giá ${nf(BL.v0 / 1e6, 1)} → ${nf(BL.v1 / 1e6, 1)} triệu USD (${sg(BL.yoy_v)}%); đơn giá ${nf(BL.p0, 0)} → ${nf(BL.p1, 0)} USD/tấn (${sg(BL.yoy_p)}%). Đóng góp lượng = (Q₁ − Q₀)·P₀ = ${sg(BL.volume / 1e6, 1)} triệu USD; đóng góp giá = Q₁·(P₁ − P₀) = ${sg(BL.price / 1e6, 1)} triệu USD. Đơn giá tổng hợp chịu ảnh hưởng cơ cấu chủng loại và thị trường.${maeNote}`})
      : card('nn-41', 'Cầu nối kim ngạch cà phê 10T/2025 → 10T/2026', {sub: 'tỷ USD · ΔV = ΔQ·P₀ + Q₀·ΔP + ΔQ·ΔP (phần tương tác hiện riêng) · tổng khép kín', source: srcOf('MAE_OCT26') + '; tự tính', cadence: 'monthly',
      info: `Kỳ gốc 10T/2025 suy từ % so cùng kỳ đã làm tròn của bản tin (lượng ${sg(cfq.yoy_pct)}%, trị giá ${sg(cf10.yoy_pct)}%) nên chỉ để giải thích headline. Đơn giá tổng hợp hàm ý ${nf(B.implied_price_pct, 1)}% = (1 ${cf10.yoy_pct >= 0 ? '+' : '−'} ${nf(Math.abs(cf10.yoy_pct) / 100, 2)})/(1 ${cfq.yoy_pct >= 0 ? '+' : '−'} ${nf(Math.abs(cfq.yoy_pct) / 100, 3)}) − 1. Tách giá cùng chủng loại với cơ cấu thị trường cần số HS × thị trường (chưa có nguồn).${hqNote}`});
    const c2b = card('nn-42', 'Cầu nối theo tháng: tháng mới nhất so cùng tháng năm trước', {sub: 'triệu USD · Hải quan · chọn mặt hàng ở 4.1', source: SRC.customs + '; tự tính'});
    q2.append(c2.el, c2b.el); p.append(q2);
    if (BL) waterfall(c2.host, [{label: pL(BL.period0), value: BL.v0 / 1e9, total: true}, {label: 'Lượng', value: BL.volume / 1e9}, {label: 'Giá', value: BL.price / 1e9}, {label: pL(BL.period1) + (BL.status1 === 'preliminary' ? ' (sơ bộ)' : ''), value: BL.v1 / 1e9, total: true}], {unit: 'tỷ USD', digits: 2, zero: false});
    else waterfall(c2.host, [{label: '10T/2025 (suy ra)', value: B.v0 / 1e9, total: true}, {label: 'Lượng', value: B.volume / 1e9}, {label: 'Giá', value: B.price / 1e9}, {label: 'Tương tác', value: B.interaction / 1e9}, {label: '10T/2026', value: B.v1 / 1e9, total: true}], {unit: 'tỷ USD', digits: 2, zero: false});
    const d1b = () => { const [k, n] = CU[k1], m1 = last(k).date, m0 = ymAdd(m1, -12), q0 = val(k, m0, 'qty'), q1v = val(k, m1, 'qty'), p0 = val(k, m0, 'px'), p1 = val(k, m1, 'px');
      if (![q0, q1v, p0, p1].every(fin)) { c2b.host.innerHTML = `<p class="nn-na">${S[k].qty_unit ? 'Thiếu kỳ gốc: không tính so cùng kỳ.' : 'Nhóm không có lượng: không tách lượng – giá.'}</p>`; return; }
      const f = x => x / 1e3; // nghìn tấn × USD/tấn = nghìn USD → triệu USD
      waterfall(c2b.host, [{label: `${n} ${mL(m0)}`, value: f(q0 * p0), total: true}, {label: 'Lượng', value: f((q1v - q0) * p0)}, {label: 'Giá', value: f(q0 * (p1 - p0))}, {label: 'Tương tác', value: f((q1v - q0) * (p1 - p0))}, {label: mL(m1), value: f(q1v * p1), total: true}], {unit: 'triệu USD', digits: 1, zero: false}); };
    d1b();
    const q2y = panel('·', 'Lũy kế từ đầu năm: mặt hàng nào tăng nhờ lượng, mặt hàng nào nhờ giá?');
    const M = last('hq_x_coffee').date, Y = +M.slice(0, 4), MM = +M.slice(5);
    const c2y = card('nn-47', `Xuất khẩu ${MM} tháng ${Y} so cùng kỳ theo nhóm hàng`, {sub: `T1–T${MM} · triệu USD · phân rã ΔV = lượng + giá + tương tác (nhóm có lượng) · năm thiếu một tháng thì để trống`, source: SRC.customs + '; tự tính',
      info: 'Cộng trị giá và lượng các tháng của cùng nhóm; đơn giá bình quân = tổng trị giá ÷ tổng lượng. Đơn giá tổng hợp chịu ảnh hưởng cơ cấu chủng loại, thị trường. Sắn (dòng con) nằm trong "Sắn và sản phẩm sắn", không cộng thêm.'});
    q2y.append(c2y.el); p.append(q2y);
    const ytd = (k, y, f) => { let t = 0; for (let i = 1; i <= MM; i++) { const x = val(k, `${y}-${String(i).padStart(2, '0')}`, f); if (!fin(x)) return null; t += x; } return t; };
    const XR = Object.entries(S).filter(([k, s]) => k.startsWith('hq_x_') && k !== 'hq_x_seafood' && !s.parent).map(([k, s]) => {
      const v1 = ytd(k, Y, 'value'), v0 = ytd(k, Y - 1, 'value'), q1 = s.qty_unit ? ytd(k, Y, 'qty') : null, q0 = s.qty_unit ? ytd(k, Y - 1, 'qty') : null;
      const p1 = fin(q1) && q1 ? v1 / q1 : null, p0 = fin(q0) && q0 ? v0 / q0 : null, dec = [p0, p1].every(fin);
      return {n: s.name, v1, v0, q1, q0, dv: fin(v1) && fin(v0) ? v1 - v0 : null, yv: fin(v1) && v0 ? (v1 / v0 - 1) * 100 : null, yq: fin(q1) && q0 ? (q1 / q0 - 1) * 100 : null, yp: dec ? (p1 / p0 - 1) * 100 : null,
        vol: dec ? (q1 - q0) * p0 : null, pr: dec ? q0 * (p1 - p0) : null, it: dec ? (q1 - q0) * (p1 - p0) : null};
    }).filter(r => fin(r.v1)).sort((a, b) => (b.dv ?? -1e9) - (a.dv ?? -1e9));
    c2y.host.innerHTML = table(['Nhóm hàng', `${MM}T/${Y}`, 'Δ so cùng kỳ', 'Trị giá', 'Lượng', 'Đơn giá', 'Do lượng', 'Do giá', 'Tương tác'], XR.map(r => [esc(r.n), nf(r.v1, 1), sg(r.dv, 1), fin(r.yv) ? sg(r.yv) + '%' : '–', fin(r.yq) ? sg(r.yq) + '%' : '<span class="nn-na">không có lượng</span>', fin(r.yp) ? sg(r.yp) + '%' : '–', sg(r.vol, 1), sg(r.pr, 1), sg(r.it, 1)]));
    dlBtn(c2y, 'xuat-khau-luy-ke.csv', () => [['nhom_hang', 'ytd_trieu_usd', 'ytd_nam_truoc', 'luong_nghin_tan', 'luong_nam_truoc', 'do_luong', 'do_gia', 'tuong_tac'], XR.map(r => [r.n, r.v1, r.v0, r.q1, r.q0, r.vol, r.pr, r.it])]);
    // Tổng 6 nhóm nông sản cốt lõi = chuỗi điều khiển động lượng ở tab Chu kỳ ngành (chỉ tháng đủ cả 6 nhóm, không nội suy).
    const q2t = panel('·', 'Tổng kim ngạch 6 nhóm nông sản cốt lõi đang tăng hay giảm?');
    const c2t = card('nn-48', 'Kim ngạch xuất khẩu 6 nhóm nông sản cốt lõi (tổng)', {sub: 'triệu USD · gạo + cà phê + hồ tiêu + hạt điều + chè + rau quả · tháng thiếu một nhóm thì để trống', source: SRC.customs + '; tự tính',
      info: 'Tổng kim ngạch Hải quan của 6 nhóm, không gồm thủy sản, gỗ, cao su, chăn nuôi. Đây là chuỗi điều khiển động lượng ở tab Chu kỳ ngành (tăng trưởng 3 tháng so cùng kỳ). Tháng cuối là số sơ bộ. Kim ngạch gộp cả lượng và giá nên không tách được hai yếu tố ở mức tổng.'});
    q2t.append(c2t.el); p.append(q2t);
    const CORE6 = ['hq_x_rice', 'hq_x_coffee', 'hq_x_pepper', 'hq_x_cashew', 'hq_x_tea', 'hq_x_fruit'], Lt = months('2019-01', last('hq_x_coffee').date);
    chart(c2t.host, 'nn-48', Lt.map(mL), [{name: 'Tổng 6 nhóm (triệu USD)', color: C.navy, kind: 'bar', values: Lt.map(m => { const v = CORE6.map(k => val(k, m)); return v.every(fin) ? v.reduce((x, y) => x + y, 0) : null; })}], {unit: 'triệu USD', digits: 1, native: 'bar'});
    stage(p, 'trade', 'bm', 'So benchmark', 'Đơn giá vs giá thế giới');
    const q3 = panel('·', 'Đơn giá xuất khẩu đi theo giá thế giới hay lệch đi?');
    const c3 = card('nn-43', 'Đơn giá xuất khẩu Hải quan so với benchmark cùng mặt hàng', {sub: 'USD/tấn · cà phê so Robusta (×1.000), gạo so FAO Việt Nam 5% · benchmark và đơn giá thực hiện là hai chuỗi khác nhau', source: SRC.customs + '; ' + SRC.wb + '; ' + SRC.fao,
      info: 'Đơn giá xuất khẩu là bình quân mọi chủng loại theo ngày tờ khai; hợp đồng thường ký trước giao hàng. Benchmark là giá báo bình quân tháng. Chênh lệch phản ánh cả cơ cấu chủng loại, thị trường và độ trễ hợp đồng.'});
    q3.append(c3.el); p.append(q3);
    let k3 = 'coffee';
    const d3 = () => { const L = months('2019-01', last('hq_x_coffee').date);
      if (k3 === 'coffee') chart(c3.host, 'nn-43c', L.map(mL), [{name: 'Đơn giá xuất khẩu cà phê', color: C.gold, values: L.map(m => val('hq_x_coffee', m, 'px'))}, {name: 'Robusta (World Bank)', color: C.navy, values: L.map(m => fin(val('wb_coffee_robusta', m)) ? val('wb_coffee_robusta', m) * 1000 : null)}], {unit: 'USD/tấn', zeroBase: false});
      else chart(c3.host, 'nn-43r', L.map(mL), [{name: 'Đơn giá xuất khẩu gạo', color: C.gold, values: L.map(m => val('hq_x_rice', m, 'px'))}, {name: 'Gạo Việt Nam 5% (FAO)', color: C.navy, values: L.map(m => val('fao_rice_vn5', m))}, {name: 'Gạo Việt Nam 5% (World Bank)', color: C.sky, values: L.map(m => val('wb_rice_vn5', m))}], {unit: 'USD/tấn', zeroBase: false}); };
    seg(c3, 'Mặt hàng', [['coffee', 'Cà phê'], ['rice', 'Gạo']], k3, k => { k3 = k; d3(); }); d3();
    stage(p, 'trade', 'mkt', 'Thị trường', 'Tập trung');
    const q4 = panel('·', 'Rau quả phụ thuộc thị trường Trung Quốc tới mức nào?');
    const c4 = card('nn-44', 'Cơ cấu thị trường xuất khẩu rau quả 11T/2026', {sub: '% kim ngạch · bản tin chỉ công bố tỷ trọng Trung Quốc; phần còn lại chưa tách theo thị trường', source: srcOf('MAE_NOV26'),
      info: 'Treemap đầy đủ theo thị trường cần số Hải quan theo đối tác (biểu 5X hoặc Comtrade HS 08 × đối tác), chưa có trong bộ nền. HHI chưa tính được khi chưa có thị phần các nước còn lại.'});
    q4.append(c4.el); p.append(q4);
    const cn = ov({product: 'Rau quả', metric_id: 'export_destination_share', source_id: 'MAE_NOV26'});
    c4.host.innerHTML = `<div class="nn-tree"><div class="nn-tree-b" style="flex:${cn};background:${C.navy}"><b>Trung Quốc</b><span>${nf(cn, 1)}% · ≈ ${nf(rq.value * cn / 100 / 1e9, 2)} tỷ USD</span></div><div class="nn-tree-b" style="flex:${100 - cn};background:#B8BFD6;color:#1D2678"><b>Thị trường khác</b><span>${nf(100 - cn, 1)}% · chưa tách</span></div></div>`;
    c4.el.fsCsv = () => [['Thị trường', 'Tỷ trọng kim ngạch (%)', 'Trị giá ước tính (tỷ USD, tự tính)'], ['Trung Quốc', cn, rq.value * cn / 100 / 1e9], ['Thị trường khác (chưa tách)', 100 - cn, null]];
    const MK = find({source_id: 'MOIT_NLTS_1112', product: 'Cà phê', period: '2026-01/2026-11'});
    if (MK.length) {
      const c4b = card('nn-49', 'Cơ cấu thị trường xuất khẩu cà phê 11T/2026', {sub: '10 thị trường lớn nhất và phần còn lại · % trị giá = trị giá thị trường ÷ tổng các dòng chi tiết (không tính dòng tổng) · nghìn tấn, triệu USD', source: srcOf('MOIT_NLTS_1112') + ' (số Cục Hải quan, trang 16); tự tính tỷ trọng',
        info: 'Bảng gốc đơn vị tấn và nghìn USD. Tổng tháng 11/2026 về trị giá cao hơn cộng 10 thị trường và thị trường khác 1 nghìn USD (làm tròn của bảng, giữ nguyên); lũy kế 11 tháng cộng khớp tổng. "Thị trường khác" là phần còn lại, không gán cho quốc gia nào. Đơn giá = 1.000 × trị giá (nghìn USD) ÷ lượng (tấn).'});
      const q4b = panel('·', 'Cà phê xuất đi thị trường nào, đơn giá từng thị trường ra sao?'); q4b.append(c4b.el); p.append(q4b);
      const det = m => MK.filter(o => o.metric_id === m && o.breakdown), tv = det('export_value').reduce((x, o) => x + o.value, 0), tot = m => MK.find(o => o.metric_id === m && !o.breakdown);
      const rowsMK = det('export_value').map(v => { const q = MK.find(o => o.metric_id === 'export_quantity' && o.breakdown === v.breakdown); return [v.breakdown, q, v]; });
      c4b.host.innerHTML = table(['Thị trường', 'Lượng (nghìn tấn)', 'Lượng so cùng kỳ', 'Trị giá (triệu USD)', 'Trị giá so cùng kỳ', 'Đơn giá (USD/tấn)', 'Tỷ trọng trị giá'], [
        ...rowsMK.map(([k, q, v]) => [esc(k), nf(q.value / 1e3, 1), sg(q.yoy_pct) + '%', nf(v.value / 1e6, 1), sg(v.yoy_pct) + '%', nf(v.value / q.value, 0), nf(v.value / tv * 100, 1) + '%']),
        ...[['Tổng (dòng tổng của bảng)', tot('export_quantity'), tot('export_value')]].filter(r => r[1] && r[2]).map(([k, q, v]) => ['<b>' + k + '</b>', nf(q.value / 1e3, 1), sg(q.yoy_pct) + '%', nf(v.value / 1e6, 1), sg(v.yoy_pct) + '%', nf(v.value / q.value, 0), ''])]);
    }
    const CX = ['CUSTOMS_X_1126', 'CUSTOMS_X_0426'].filter(k => find({source_id: k}).length), lastCX = CX[0] || 'CUSTOMS_X_0426';
    const CXP = {CUSTOMS_X_1126: ['CUSTOMS_M_1126', '2026-11', '2026-01/2026-11', 'T11', '11T', 'Tháng 11/2026'], CUSTOMS_X_0426: ['CUSTOMS_M_0426', '2026-04', '2026-01/2026-04', 'T4', '4T', 'Tháng 4/2026']};
    stage(p, 'trade', 'tbl', 'Biểu Hải quan', CXP[lastCX][5]);
    const q5 = panel('·', `${CXP[lastCX][5]}: nhóm hàng nào xuất, nhập nhiều nhất và đơn giá ra sao?`);
    const c5 = card('nn-45', `Biểu 2X/2N ${CXP[lastCX][5].toLowerCase()} và ${CXP[lastCX][4].replace('T', ' tháng')} (sơ bộ)`, {sub: 'tháng và lũy kế lưu riêng · đơn giá = trị giá ÷ lượng cùng dòng · dòng con (Sắn) không cộng vào tổng nhóm · chọn kỳ biểu', source: CX.map(k => srcOf(k) + '; ' + srcOf(CXP[k][0])).join('; '),
      info: `Mỗi kỳ biểu lưu riêng (T11/2026 và T4/2026), không ghi đè; chuỗi Hải quan mới nhất đến ${mL(last('hq_x_coffee').date)} ở 4.1, 4.3 và bảng lũy kế 4.2. Rau quả, gỗ không có lượng trong biểu (để trống, không chia). Số sơ bộ có thể được sửa: cà phê tháng 4 bản sơ bộ 189.894 tấn / 822,54 triệu USD; bản Hải quan công bố sau (bot tải) 191.093 tấn / 826,48 triệu USD — hai bản đều được giữ.`});
    q5.append(c5.el); p.append(q5);
    let f5 = 'export', s5 = lastCX;
    const d5 = () => {
      const [sm, pm, py, lm, ly] = CXP[s5], sid = f5 === 'export' ? s5 : sm, pre = f5 === 'export' ? 'export' : 'import', R = find({source_id: sid}), prods = [...new Set(R.map(o => o.product))].filter(k => !/thủy sản/i.test(k));
      const g = (k, m, per) => R.find(o => o.product === k && o.metric_id === `${pre}_${m}` && o.period === per);
      c5.host.innerHTML = table(['Nhóm hàng', `${lm}: lượng (tấn)`, `${lm}: trị giá (triệu USD)`, `${lm}: đơn giá (USD/tấn)`, `${ly}: trị giá (triệu USD)`, `${ly}: so cùng kỳ`, `${ly}: lượng so cùng kỳ`], prods.map(k => {
        const v = g(k, 'value', pm), q = g(k, 'quantity', pm), u = g(k, 'unit_value', pm), yv = g(k, 'value', py), yq = g(k, 'quantity', py);
        return {cls: v?.parent_row ? 'nn-child' : '', cells: [esc(k) + (v?.parent_row ? ' <small>↳ dòng con</small>' : ''), q ? nf(q.value) : '<span class="nn-na">—</span>', nf(v?.value / 1e6, 1), u ? nf(u.value, 0) : '<span class="nn-na">—</span>', nf(yv?.value / 1e6, 1), yv && fin(yv.yoy_pct) ? sg(yv.yoy_pct) + '%' : '', yq && fin(yq.yoy_pct) ? sg(yq.yoy_pct) + '%' : ''] };
      }));
    };
    seg(c5, 'Chiều', [['export', 'Xuất khẩu'], ['import', 'Nhập khẩu']], f5, k => { f5 = k; d5(); });
    if (CX.length > 1) seg(c5, 'Kỳ biểu', CX.map(k => [k, CXP[k][5]]), s5, k => { s5 = k; d5(); });
    d5();
    stage(p, 'trade', 'imp', 'Nhập đầu vào', 'Ngô, đậu tương, thức ăn');
    const q6 = panel('·', 'Nhập khẩu nguyên liệu đầu vào đang tăng hay giảm?');
    const c6 = card('nn-46', 'Nhập khẩu nguyên liệu nông nghiệp theo tháng', {sub: 'triệu USD · chọn mặt hàng · Hải quan · điều thô nhập để chế biến rồi xuất nhân điều', source: SRC.customs});
    q6.append(c6.el); p.append(q6);
    const IM = [['hq_m_corn', 'Ngô', C.green], ['hq_m_wheat', 'Lúa mì', C.bronze], ['hq_m_soy', 'Đậu tương', C.teal], ['hq_m_cashew', 'Điều thô', C.plum], ['hq_m_fert', 'Phân bón', C.navy],
      ['hq_m_pesticide', 'Thuốc BVTV', C.slate], ['hq_m_feed', 'Thức ăn gia súc & NL', C.gold], ['hq_m_cassava', 'Sắn', C.sky], ['hq_m_cotton', 'Bông', C.grey], ['hq_m_milk', 'Sữa & SP sữa', '#59C5C8']].filter(([k]) => S[k]);
    let g6 = ['hq_m_corn', 'hq_m_wheat', 'hq_m_soy'];
    const d6 = () => { const L = months('2019-01', last('hq_m_corn').date); chart(c6.host, 'nn-46', L.map(mL), IM.filter(([k]) => g6.includes(k)).map(([k, n, col]) => ({name: n, color: col, values: L.map(m => val(k, m))})), {unit: 'triệu USD', digits: 1}); };
    seg(c6, 'Mặt hàng', IM.map(([k, n]) => [k, n]), g6, ks => { g6 = ks; d6(); }); d6();
    finish(p, 4);
  },
  balance() {
    const p = $('#nn-pp-balance'), U = (m, y) => ov({source_id: 'USDA_GRAIN_OCT26', product: 'Gạo xay xát', metric_id: m, period: y});
    const VN = (D.psd_coffee?.vietnam || []), lastC = VN.at(-1);
    p.append(kpiRow([kpi('Xuất khẩu gạo 2026/27', nf(U('export_quantity', '2026/27') / 1e6, 2), 'triệu tấn', `2025/26: ${nf(U('export_quantity', '2025/26') / 1e6, 2)}`, 'USDA Post · dự báo'),
      kpi('Tồn cuối gạo 2026/27', nf(U('ending_stocks', '2026/27') / 1e6, 3), 'triệu tấn', `2025/26: ${nf(U('ending_stocks', '2025/26') / 1e6, 3)}`, 'USDA Post · dự báo'),
      kpi('Tồn/sử dụng 2026/27', nf(U('ending_stocks', '2026/27') / (U('consumption_and_residual', '2026/27') + U('export_quantity', '2026/27')) * 100, 1), '%', 'mẫu số: tiêu dùng + xuất khẩu', 'tự tính'),
      lastC && kpi('Cà phê VN ' + lastC.market_year, nf(lastC.production, 0), 'nghìn bao 60 kg', `xuất khẩu ${nf(lastC.exports, 0)}`, 'USDA PSD · niên vụ 10–9')]));
    flow(p, 'balance', [['rice', 'Gạo', 'Cân đối niên vụ'], ['stu', 'Tồn kho', 'Tồn/sử dụng'], ['coffee', 'Cà phê', 'Cân đối PSD'], ['idx', 'Thế giới', 'Chỉ số giá FAO']]);
    stage(p, 'balance', 'rice', 'Gạo', 'Cân đối niên vụ');
    const q1 = panel('·', 'Cân đối gạo Việt Nam: nguồn cung đi đâu?');
    const c1 = card('nn-50', 'Cân đối gạo Việt Nam theo niên vụ (USDA Post, New Post)', {sub: 'triệu tấn quy gạo xay xát · tồn đầu + sản xuất + nhập = xuất + tiêu dùng & hao hụt + tồn cuối', source: srcOf('USDA_GRAIN_OCT26'), cadence: 'quarterly',
      info: 'Niên vụ theo nhãn báo cáo, bắt đầu tháng 1 (2024/25 bắt đầu 01/2025). 2024/25, 2025/26 là ước tính, 2026/27 là dự báo; cùng một vintage báo cáo 19/10/2026. Lần dự báo trước cần PSD Online API (chưa nạp).'});
    q1.append(c1.el); p.append(q1);
    let y1 = '2026/27';
    const d1 = () => { const g = m => U(m, y1) / 1e6;
      waterfall(c1.host, [{label: 'Tồn đầu', value: g('beginning_stocks'), total: true}, {label: 'Sản xuất', value: g('production')}, {label: 'Nhập khẩu', value: g('import_quantity')}, {label: 'Tổng cung', value: g('total_supply'), total: true},
        {label: 'Xuất khẩu', value: -g('export_quantity')}, {label: 'Tiêu dùng & hao hụt', value: -g('consumption_and_residual')}, {label: `Tồn cuối${y1 === '2026/27' ? ' (dự báo)' : ''}`, value: g('ending_stocks'), total: true}], {unit: 'triệu tấn', digits: 2}); };
    seg(c1, 'Niên vụ', [['2024/25', '2024/25 (ước)'], ['2025/26', '2025/26 (ước)'], ['2026/27', '2026/27 (dự báo)']], y1, k => { y1 = k; d1(); }); d1();
    stage(p, 'balance', 'stu', 'Tồn kho', 'Tồn/sử dụng');
    const q2 = panel('·', 'Tồn kho gạo cuối vụ đang mỏng đi hay dày lên?');
    const c2 = card('nn-51', 'Tồn cuối và tỷ lệ tồn/sử dụng', {sub: 'tồn cuối: triệu tấn (cột) · tồn/sử dụng: % (đường), cùng một trục nên đọc giá trị ở tooltip · mẫu số chọn được', source: srcOf('USDA_GRAIN_OCT26') + '; tự tính', cadence: 'quarterly'});
    q2.append(c2.el); p.append(q2);
    const YS = ['2024/25', '2025/26', '2026/27'];
    let v2 = 'total';
    const d2 = () => chart(c2.host, 'nn-51-' + v2, YS.map(y => y + (y === '2026/27' ? ' (dự báo)' : '')), [{name: 'Tồn cuối (triệu tấn)', color: C.navy, kind: 'bar', values: YS.map(y => U('ending_stocks', y) / 1e6)},
      {name: v2 === 'total' ? 'Tồn / (tiêu dùng + xuất khẩu), %' : 'Tồn / tiêu dùng nội địa, %', color: C.gold, kind: 'line', values: YS.map(y => U('ending_stocks', y) / (U('consumption_and_residual', y) + (v2 === 'total' ? U('export_quantity', y) : 0)) * 100)}], {unit: '', digits: 1, native: 'bar', time: false});
    seg(c2, 'Mẫu số', [['total', 'Tổng sử dụng'], ['dom', 'Tiêu dùng nội địa']], v2, k => { v2 = k; d2(); }); d2();
    const q3 = panel('·', 'Sản lượng lúa theo Cục Thống kê và USDA khác nhau thế nào?');
    const c3 = card('nn-52', 'Sản lượng lúa: Cục Thống kê (năm lịch) và USDA (niên vụ)', {sub: 'triệu tấn lúa · khác định nghĩa kỳ và diện tích, không cộng hay trừ chéo', source: srcOf('NSO_YB25') + '; ' + srcOf('USDA_GRAIN_OCT26'), cadence: 'annual'});
    q3.append(c3.el); p.append(q3);
    c3.host.innerHTML = table(['Nguồn', 'Kỳ', 'Diện tích (triệu ha)', 'Năng suất (tấn/ha)', 'Sản lượng lúa (triệu tấn)', 'Trạng thái'], [
      ...find({product: 'Lúa', metric_id: 'production', geo_id: 'VN', period_kind: 'year'}).map(o => ['Cục Thống kê · ' + (o.source_id === 'NSO_YB25' ? 'Niên giám' : 'thông cáo đầu năm'), 'năm 2025 (gieo trồng)', nf(ov({product: 'Lúa', metric_id: 'sown_area', source_id: o.source_id}) / 1e6, 2), nf(ov({product: 'Lúa', metric_id: 'yield', source_id: o.source_id}), 2), nf(o.value / 1e6, 2), badge(o.status)]),
      ...YS.map(y => { const o = one({source_id: 'USDA_GRAIN_OCT26', product: 'Lúa', metric_id: 'production', period: y}); return ['USDA Post', `niên vụ ${y} (thu hoạch)`, nf(U2('harvested_area', y) / 1e6, 2), nf(U2('yield', y), 3), nf(o.value / 1e6, 2), badge(o.status)]; })]);
    function U2(m, y) { return ov({source_id: 'USDA_GRAIN_OCT26', product: 'Lúa', metric_id: m, period: y}); }
    stage(p, 'balance', 'coffee', 'Cà phê', 'Cân đối PSD');
    const q4 = panel('·', 'Sản lượng và xuất khẩu cà phê Việt Nam theo niên vụ ra sao?');
    const c4 = card('nn-53', 'Cà phê Việt Nam: sản xuất, xuất khẩu, tồn cuối (USDA PSD)', {sub: 'nghìn bao 60 kg · niên vụ tháng 10 – tháng 9 · niên vụ gần nhất có thể là ước tính/dự báo', source: SRC.psd, cadence: 'semiannual'});
    q4.append(c4.el); p.append(q4);
    chart(c4.host, 'nn-53', VN.map(r => r.market_year), [{name: 'Sản xuất', color: C.navy, kind: 'bar', values: VN.map(r => r.production)}, {name: 'Xuất khẩu', color: C.gold, kind: 'bar', values: VN.map(r => r.exports)}, {name: 'Tồn cuối', color: C.teal, kind: 'line', values: VN.map(r => r.ending_stocks)}], {unit: 'nghìn bao', native: 'bar', time: false});
    stage(p, 'balance', 'idx', 'Thế giới', 'Chỉ số giá FAO');
    const q5 = panel('·', 'Giá lương thực thế giới đang ở mức nào?');
    const PI = find({metric_id: 'price_index'}), piLast = PI.reduce((m, o) => o.period > m ? o.period : m, '');
    const c5 = card('nn-54', `FAO Food Price Index và All Rice Price Index ${mL(piLast)}`, {sub: 'điểm, 2014–2016 = 100 · hai chuỗi tách riêng · mỗi bản công bố giữ một dòng (bản đầu và bản điều chỉnh)', source: [...new Set(PI.map(o => o.source_id))].map(srcOf).join('; '), cadence: 'monthly',
      info: 'Trang FAO chặn truy cập tự động (HTTP 403). FFPI tháng 11/2026 và tháng 10 điều chỉnh đối chiếu câu chữ thông cáo 04/12/2026 qua bản đăng lại và Reuters. FARPI tháng 11 theo trang GIEWS (+4,8% so tháng 10 khớp thông cáo); FARPI tháng 10 bản điều chỉnh chưa đọc được nên giữ bản đầu, không suy từ % làm tròn.'});
    q5.append(c5.el); p.append(q5);
    c5.host.innerHTML = ['FAO FFPI', 'FAO FARPI'].map(k => { const R = PI.filter(o => o.breakdown === k).sort((x, y) => (x.period + (x.published_at || '')).localeCompare(y.period + (y.published_at || '')));
      return `<p class="pw-src-note"><b>${k === 'FAO FFPI' ? 'FAO Food Price Index (FFPI)' : 'FAO All Rice Price Index (FARPI)'}</b></p>` + table(['Tháng', 'Điểm', 'So cùng kỳ', 'Bản công bố', 'Ghi chú'], R.map(o => [mL(o.period), nf(o.value, 1), fin(o.yoy_pct) ? sg(o.yoy_pct) + '%' : '–', o.published_at ? dL(o.published_at) : 'chưa xác nhận ngày', esc(o.note || '')])); }).join('');
    // Chuỗi tháng dùng cho tab Chu kỳ (data/cycle/agri.js): FFPI ngũ cốc và ONI, để chỉ báo Chu kỳ có chart gốc ở Bức tranh ngành.
    const cyc = id => (window.SECTOR_CYCLE?.agri?.indicators || []).find(i => i.id === id)?.rows?.filter(r => fin(r.v)) || [];
    const ff = cyc('ffpi_cereals'), on = cyc('noaa_oni');
    if (ff.length) {
      const c55 = card('nn-55', 'Chỉ số giá ngũ cốc FAO theo tháng', {sub: 'điểm, 2014–2016 = 100 · chuỗi tháng', source: a('https://www.fao.org/worldfoodsituation/foodpricesindex/en/', 'FAO · Food Price Index') + '; chuỗi dùng ở tab Chu kỳ ngành',
        info: 'Chỉ số giá ngũ cốc thế giới (danh nghĩa), thành phần của FAO Food Price Index. Là chỉ báo dẫn dắt giả thuyết ở tab Chu kỳ ngành; kiểm định lag chưa xác nhận quan hệ với doanh thu hay biên của rổ niêm yết.'});
      q5.append(c55.el);
      chart(c55.host, 'nn-55', ff.map(r => mL(r.p)), [{name: 'FFPI ngũ cốc', color: C.navy, values: ff.map(r => r.v)}], {unit: 'điểm', digits: 1, zeroBase: false});
    }
    if (on.length) {
      const c56 = card('nn-56', 'Chỉ số ENSO (ONI) theo tháng', {sub: '°C · trung bình trượt 3 tháng · El Niño khi ONI ≥ +0,5; La Niña khi ≤ −0,5', source: a('https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt', 'NOAA CPC · ONI') + '; chuỗi dùng ở tab Chu kỳ ngành',
        info: 'ONI là anomaly nhiệt độ mặt biển vùng Niño 3.4, trung bình trượt 3 tháng. Chuỗi chép từ bộ Phân bón; quy ước nhãn tháng và ngày biết chưa xác minh được offline. Hạn, xâm nhập mặn tác động tới sản lượng sau nhiều tháng; kiểm định ở tab Chu kỳ chưa xác nhận quan hệ với doanh thu rổ.'});
      q5.append(c56.el);
      chart(c56.host, 'nn-56', on.map(r => mL(r.p)), [{name: 'ONI', color: C.plum, values: on.map(r => r.v)}], {unit: '°C', digits: 2, zeroBase: false});
    }
    finish(p, 5);
  },
  broad() {
    const p = $('#nn-pp-broad'), pk = one({product: 'Thịt lợn hơi', metric_id: 'liveweight_output', geo_id: 'VN'});
    const wd = one({product: 'Gỗ', metric_id: 'harvested_wood', period: '2026-01/2026-11'}), fo = one({product: 'Rừng trồng', metric_id: 'new_concentrated_forest_area', period: '2026-01/2026-11'});
    p.append(kpiRow([kpi('Thịt lợn hơi 2025', nf(pk.value / 1e6, 3), 'triệu tấn', `${sg(pk.yoy_pct)}%`, 'Niên giám; thịt hơi'),
      kpi('Gỗ khai thác 11T/2026', nf(wd.value / 1e6, 2), 'triệu m³', `${sg(wd.yoy_pct)}%`, 'sơ bộ'), kpi('Rừng trồng mới 11T/2026', nf(fo.value / 1e3, 1), 'nghìn ha', `${sg(fo.yoy_pct)}%`, 'rừng tập trung')]));
    flow(p, 'broad', [['live', 'Chăn nuôi', 'Thịt hơi'], ['forest', 'Lâm nghiệp', 'Rừng, gỗ']]);
    stage(p, 'broad', 'live', 'Chăn nuôi', 'Thịt hơi');
    const q1 = panel('·', 'Thịt hơi xuất chuồng 2025 tăng ở loài nào?');
    const c1 = card('nn-60', 'Sản lượng thịt hơi xuất chuồng 2025', {sub: 'nghìn tấn thịt hơi (không phải thịt xẻ) · % so 2024 trong nhãn', source: srcOf('NSO_YB25'), cadence: 'annual'});
    q1.append(c1.el); p.append(q1);
    hbar(c1.host, find({metric_id: 'liveweight_output', geo_id: 'VN'}).sort((a, b) => b.value - a.value).map(o => ({label: `${o.product} (${sg(o.yoy_pct)}%)`, value: o.value / 1e3, color: C.bronze})), {unit: 'nghìn tấn', digits: 1});
    xlink(q1, '../Chan-nuoi/', 'Dashboard ngành', 'Chăn nuôi', 'Giá heo hơi, thức ăn, tổng đàn, doanh nghiệp');
    stage(p, 'broad', 'forest', 'Lâm nghiệp', 'Rừng, gỗ');
    const q3 = panel('·', 'Khai thác gỗ và trồng rừng mới đang đi thế nào?');
    const c3 = card('nn-62', 'Rừng trồng mới tập trung và gỗ khai thác', {sub: 'nghìn ha · nghìn m³ · năm 2025 và 11T/2026', source: srcOf('NSO_JAN26') + '; ' + srcOf('NSO_YB25') + '; ' + srcOf('NSO_NOV26'), cadence: 'monthly'});
    q3.append(c3.el); p.append(q3);
    c3.host.innerHTML = table(['Chỉ tiêu', 'Kỳ', 'Giá trị', 'So cùng kỳ', 'Nguồn'], find({metric_id: 'new_concentrated_forest_area'}).concat(find({metric_id: 'harvested_wood', geo_id: 'VN'})).filter(o => o.source_id !== 'NSO_OCT26').map(o =>
      [o.metric_id === 'harvested_wood' ? 'Gỗ khai thác' : 'Rừng trồng mới tập trung', esc(o.period), o.unit === 'm3' ? nf(o.value / 1e3, 1) + ' nghìn m³' : nf(o.value / 1e3, 1) + ' nghìn ha', fin(o.yoy_pct) ? sg(o.yoy_pct) + '%' : '', `${esc(SEED[o.source_id].name)} ${badge(o.status)}`]));
    finish(p, 6);
  },
  policy() { /* 02/12/2026: tab Chính sách do app/agri-policy.js dựng từ data/agri-policy.js (khung tĩnh trong index.html) */ },
};
// Chuẩn §42: mỗi câu hỏi có chart chính .pp-main (thẻ đầu), chart phụ .pp-sup1, phần còn lại .pp-more.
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
function finish(p, n) { mainify(p); renum(p, n); }
const BUILT = new Set();
function showPic(key, write = true) {
  if (!PIC[key]) key = 'all';
  $$('#pane-mt2 .pp-pane').forEach(p => { p.hidden = p.dataset.sub !== key; });
  $$('#pane-mt2 .pp-tab').forEach(b => { const on = b.dataset.sub === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  if (!BUILT.has(key)) { BUILT.add(key); try { PIC[key](); } catch (e) { console.error(e); } }
  if (write) setParam('sub', key);
}

/* =========================== TÀI CHÍNH NGÀNH › 02 =========================== */
// P/E trailing của VNDirect: N/M khi LNST mẹ TTM của chính BCTC trên trang <= 0; gắn cờ khi P/E > 100x (LNST nhỏ) hoặc khi một quý trong 4 quý TTM lớn hơn 2 lần trung vị 4 quý (có thể gồm khoản một lần, trang chưa tách được).
function peCell(c, pe) {
  if (c.p != null && fin(c.p) && c.p <= 0) return `<span title="LNST cổ đông mẹ TTM ${nf(c.p, 1)} tỷ đồng (từ BCTC trên trang): P/E không có nghĩa">N/M</span>`;
  if (!fin(pe) || pe <= 0) return '–';
  const q = (F.data[c.ticker]?.npat_parent || []).slice(-4).filter(fin), md = q.length === 4 ? [...q].sort((a, b) => a - b).slice(1, 3).reduce((x, y) => x + y, 0) / 2 : null;
  const spike = md > 0 && q.some(v => v > 2 * md), tip = [];
  if (pe > 100) tip.push('P/E trên 100x: LNST TTM rất nhỏ, ít ý nghĩa');
  if (spike) tip.push('Một quý trong 4 quý TTM lớn hơn 2 lần trung vị: LNST TTM có thể gồm khoản không thường xuyên (chưa tách được)');
  return tip.length ? `<span title="${esc(tip.join('. '))}">${nf(pe, 1)}x *</span>` : nf(pe, 1) + 'x';
}
function listed() {
  const pane = $('#nn-fin-listed'); if (!pane || !E) return;
  const i = F.periods.length - 1, T = m => E.total(m, E.tickers, 'ttm').per;
  const rev = T('revenue'), np = T('npat_parent'), gr = T('gross'), cfo = T('cfo'), inv = E.total('inventory', E.tickers, 'q').per;
  const box = el('div', 'card fb-co-wrap'); box.dataset.blockId = 'nn-80'; box.dataset.updateKind = 'public'; box.dataset.cadence = 'quarterly'; box.id = 'nn-80';
  const V = window.COMPANY_VALUATION?.companies || {};
  box.innerHTML = `<div class="chart-title">Doanh nghiệp theo công đoạn chuỗi giá trị</div><div class="chart-sub">4 quý gần nhất đến ${qL(F.periods[i])} · tỷ đồng · bấm nhóm để lọc · đường nhỏ: LNST cổ đông mẹ 12 quý</div><div class="nn-grp"></div><div class="fb-co-grid"></div><div class="pw-src">Nguồn: ${SRC.vnd}; P/E theo phiên VNDirect; tự tính</div><div class="pw-src-note">${esc(F.source_note || '')}. TAR, LTG, HNG không có giá giao dịch gần nên không có P/E.</div>`;
  const grid = box.querySelector('.fb-co-grid'), gl = Object.fromEntries(F.groups.map(g => [g.id, g]));
  const want = (URLP.get('tk') || '').toUpperCase();
  let on = new Set(F.groups.filter(g => g.default).map(g => g.id));
  const gb = box.querySelector('.nn-grp');
  gb.innerHTML = F.groups.map(g => `<button type="button" data-g="${g.id}" style="--c:${g.color}">${esc(g.label)}</button>`).join('');
  const paint = () => { gb.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', String(on.has(b.dataset.g)))); grid.querySelectorAll('.fb-co').forEach(t => { t.hidden = !on.has(t.dataset.g); }); };
  gb.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g; on.has(g) && on.size > 1 ? on.delete(g) : on.add(g); paint(); });
  F.companies.map(c => ({...c, r: rev[c.ticker][i], p: np[c.ticker][i], m: fin(gr[c.ticker][i]) && rev[c.ticker][i] ? gr[c.ticker][i] / rev[c.ticker][i] * 100 : null, cf: cfo[c.ticker][i], iv: inv[c.ticker][i]}))
    .sort((x, y) => (F.groups.findIndex(g => g.id === x.group) - F.groups.findIndex(g => g.id === y.group)) || ((y.r ?? 0) - (x.r ?? 0))).forEach(c => {
      const g = gl[c.group], pe = V[c.ticker]?.pe;
      const t = el('div', 'fb-co' + (c.ticker === want ? ' nn-want' : ''), `<div class="fb-co-h"><b>${c.ticker}</b><span class="fb-co-g" style="--c:${g.color}">${esc(g.label)}</span></div><p>${esc(c.note || '')}</p>
        <dl><div><dt>Doanh thu</dt><dd>${nf(c.r)}</dd></div><div><dt>LNST cổ đông mẹ</dt><dd>${nf(c.p)}</dd></div><div><dt>Biên gộp</dt><dd>${nf(c.m, 1)}%</dd></div><div><dt>CFO</dt><dd>${nf(c.cf)}</dd></div><div><dt>Tồn kho cuối kỳ</dt><dd>${nf(c.iv)}</dd></div><div><dt>P/E (trailing)</dt><dd>${peCell(c, pe)}</dd></div></dl><div class="fb-spark"></div>`);
      t.dataset.code = c.ticker; t.dataset.g = c.group; t.id = 'nn-co-' + c.ticker; grid.append(t);
      if (window.ChartTypes) requestAnimationFrame(() => ChartTypes.spark(t.querySelector('.fb-spark'), F.data[c.ticker].npat_parent.slice(-12), g.color));
    });
  if (want && F.companies.some(c => c.ticker === want)) on.add(F.companies.find(c => c.ticker === want).group);
  paint();
  const q = panel('·', 'Doanh nghiệp ở công đoạn nào lớn nhất, lãi nhất?'); q.append(box); pane.append(q);
  if (want) setTimeout(() => document.getElementById('nn-co-' + want)?.scrollIntoView({behavior: 'smooth', block: 'center'}), 400);
  if (window.ListedCompare) ListedCompare.mount(F, {prefix: 'nn-fin-dn', src: SRC.vnd}).forEach(x => pane.append(x));
  sensitivity(pane);
  mainify(pane); renum(pane, 2);
}
// Độ nhạy lợi nhuận gộp theo ±5%, ±10% của ASP, sản lượng, giá nguyên liệu, tỷ giá — mô phỏng có nhãn giả định, số gốc là BCTC TTM của chính doanh nghiệp.
function sensitivity(pane) {
  const q = panel('·', 'Lợi nhuận gộp nhạy thế nào với giá bán, sản lượng, nguyên liệu, tỷ giá?');
  const c = card('nn-81', 'Độ nhạy lợi nhuận gộp TTM (mô phỏng)', {sub: 'tỷ đồng · số gốc = doanh thu, giá vốn, lãi gộp TTM của doanh nghiệp chọn · các tỷ lệ là giả định chỉnh được', source: SRC.vnd + '; mô phỏng', cadence: 'quarterly', kind: 'analyst',
    info: 'Giá bán ±x%: Δ lãi gộp = doanh thu × x (giả định giá vốn không đổi). Sản lượng ±x%: Δ = lãi gộp × x (biên không đổi). Nguyên liệu ±x%: Δ = −giá vốn × tỷ trọng nguyên liệu × x. Tỷ giá ±x%: Δ = doanh thu × tỷ trọng doanh thu USD × x − giá vốn × tỷ trọng giá vốn USD × x. Không áp hệ số của doanh nghiệp này cho doanh nghiệp khác; không phải dự báo.'});
  q.append(c.el); pane.append(q);
  const tks = F.companies.map(x => [x.ticker, `${x.ticker} · ${F.groups.find(g => g.id === x.group).label}`]);
  let tk = (URLP.get('tk') || '').toUpperCase(); if (!F.companies.some(x => x.ticker === tk)) tk = 'TAR';
  const P = {raw: 60, usdR: 50, usdC: 20};
  select(c, 'Doanh nghiệp', tks, tk, k => { tk = k; setParam('tk', k); draw(); });
  const inputs = el('div', 'nn-asm', `<label>Tỷ trọng nguyên liệu trong giá vốn <input type="number" min="0" max="100" data-k="raw" value="${P.raw}">%</label><label>Doanh thu bằng USD <input type="number" min="0" max="100" data-k="usdR" value="${P.usdR}">%</label><label>Giá vốn bằng USD <input type="number" min="0" max="100" data-k="usdC" value="${P.usdC}">%</label><span class="nn-tag">Giả định</span>`);
  c.ctl.after(inputs); inputs.addEventListener('input', e => { const k = e.target.dataset.k; if (k) { P[k] = Math.max(0, Math.min(100, +e.target.value || 0)); draw(); } });
  function draw() {
    const i = F.periods.length - 1, R = E.total('revenue', [tk], 'ttm').per[tk][i], G = E.total('gross', [tk], 'ttm').per[tk][i];
    if (!fin(R) || !fin(G)) { c.host.innerHTML = '<p class="nn-na">Thiếu doanh thu hoặc lãi gộp TTM.</p>'; return; }
    const Cg = R - G, rows = [['Giá bán (ASP)', x => R * x], ['Sản lượng', x => G * x], ['Giá nguyên liệu', x => -Cg * P.raw / 100 * x], ['Tỷ giá USD/VND', x => R * P.usdR / 100 * x - Cg * P.usdC / 100 * x]];
    c.host.innerHTML = `<p class="nn-base">TTM đến ${qL(F.periods[i])}: doanh thu ${nf(R)} · giá vốn ${nf(Cg)} · lãi gộp ${nf(G)} tỷ đồng (biên ${nf(G / R * 100, 1)}%)</p>`
      + table(['Biến', '−10%', '−5%', '+5%', '+10%', 'Δ lãi gộp/±10% so lãi gộp'], rows.map(([n, f]) => [n, ...[-.1, -.05, .05, .1].map(x => `<span class="${f(x) >= 0 ? 'nn-ok' : 'nn-bad'}">${sg(f(x), 0)}</span>`), nf(Math.abs(f(.1)) / Math.abs(G) * 100, 1) + '%']));
  }
  draw();
}
const FIN_SUBS = ['sector', 'listed'];
let LISTED_DONE = false;
function showFin(key, write = true) {
  if (!FIN_SUBS.includes(key)) key = 'sector';
  const sec = $('#pane-mt14 .pp-nav')?.parentElement; if (!sec) return;
  // 02/12/2026: script bố cục có thể dời pane khỏi cha chung của .pp-nav → tìm mọi pane trong #pane-mt14 (trước đây bấm 02 không mở được).
  document.querySelectorAll('#pane-mt14 .pp-pane').forEach(p => { p.hidden = p.dataset.fin !== key; p.style.display = p.dataset.fin ? '' : 'none'; });
  sec.querySelectorAll('.pp-nav .pp-tab').forEach(b => { const on = b.dataset.fin === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); });
  if (key === 'sector' && window.AgriFinance && !$('#nn-fin-root').childElementCount) { AgriFinance.build($('#nn-fin-root')); mainify($('#nn-fin-root')); }
  if (key === 'listed' && !LISTED_DONE) { LISTED_DONE = true; listed(); }
  if (write) setParam('sub', key);
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
}
function showOv(key) {
  $$('#pane-mt1 .ov-pane').forEach(p => { p.hidden = p.dataset.ov !== key; });
  $$('#pane-mt1 .ov-tab').forEach(b => { const on = b.dataset.ov === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
}
// Tài chính ngành › Sức mạnh giá (11/12/2026): sub-tab cuối thanh, dựng khi mở lần đầu bằng window.RSFlow; Định giá do peer-valuation.js gắn sau nên giữ Sức mạnh giá ở cuối.
function rsFlowTab() {
  const nav = $('#pane-mt14 .pp-nav'); if (!nav || nav.querySelector('[data-sub="rsflow"]')) return;
  const sec = nav.parentElement, b = document.createElement('button'); b.className = 'tabbtn pp-tab'; b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.sub = 'rsflow'; b.setAttribute('aria-selected', 'false');
  const p = document.createElement('div'); p.className = 'pane-subpane pp-pane'; p.id = 'of-mt14-rsflow'; p.dataset.sub = 'rsflow'; p.hidden = true; p.setAttribute('role', 'tabpanel');
  p.innerHTML = '<header class="pp-head"><div><span class="pp-k"></span><h2>Sức mạnh giá</h2><p>Cổ phiếu nông nghiệp mạnh hay yếu hơn ngành và thị trường.</p></div></header>';
  const last = [...sec.querySelectorAll(':scope > .pp-pane')].pop(); (last || nav).after(p); nav.append(b);
  let built = false;
  const renum = () => { if (b !== nav.lastElementChild) nav.append(b); [...nav.children].forEach((x, i) => { const sp = x.querySelector('span'), w = String(i + 1).padStart(2, '0'); if (sp && sp.textContent !== w) sp.textContent = w; }); const k = p.querySelector('.pp-k'); if (k) k.textContent = b.querySelector('span')?.textContent || ''; };
  if (!b.firstChild) b.innerHTML = '<span></span>Sức mạnh giá';
  new MutationObserver(renum).observe(nav, {childList: true}); renum();
  const show = on => { if (on) { sec.querySelectorAll(':scope > .pp-pane').forEach(x => { if (x !== p) { x.hidden = true; x.style.display = 'none'; } }); nav.querySelectorAll('.pp-tab').forEach(t => { const o = t === b; t.classList.toggle('active', o); t.setAttribute('aria-selected', String(o)); });
      p.hidden = false; p.style.display = ''; if (!built) { built = true; try { window.RSFlow?.build(p, window.RS_FLOW?.agri); } catch (e) { console.error('RSFlow', e); } } setParam('sub', 'rsflow'); setTimeout(() => window.dispatchEvent(new Event('resize')), 30); }
    else { p.hidden = true; p.style.display = 'none'; b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); } };
  nav.addEventListener('click', e => { const t = e.target.closest('.pp-tab'); if (t) show(t === b); }, true);
  if (URLP.get('sub') === 'rsflow') { showTab('mt14'); show(true); }
}
const TAB_ALIAS = {mt3: 'mt14', mt4: 'mt2', mt5: 'mt1', mt6: 'mt14', mt8: 'mt1', mt10: 'mt2', mt11: 'mt2'};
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
  const pub = id => SEED[id]?.published_at ? dL(SEED[id].published_at) : '';
  const t = {all: () => `${pub('MAE_NOV26')} (Bộ NN&MT, 11T/2026) · ${pub('NSO_PRICE_Q326')} (giá NNVL)`,
    prod: () => `20/11/2026 (tiến độ vụ, ${pub('NSO_NOV26') || 'NSO'}) · ${pub('NSO_YB25')} (Niên giám 2025)`,
    price: () => `${mL(last('wb_coffee_robusta').date)} (World Bank, ${D.series.wb_coffee_robusta.release?.replace('Updated on ', '') || ''}) · ${mL(last('fao_rice_vn5').date)} (FAO)`,
    trade: () => `${mL(last('hq_x_coffee').date)} (Hải quan) · ${pub('MAE_NOV26')} (Bộ NN&MT)`, balance: () => `${pub('USDA_GRAIN_OCT26')} (USDA GAIN) · PSD cà phê ${dL(D.psd_coffee?.checked)}`,
    broad: () => `${pub('NSO_YB25')} (Niên giám) · 11T/2026 (Cục Thống kê)`, policy: () => 'rà ngày 18/12/2026',
    fin: () => F ? `BCTC đến ${qL(F.periods.at(-1))} · tải ${dL(F.captured)}` : '', listed: () => { const v = Object.values(window.COMPANY_VALUATION?.companies || {}).map(c => c && c.date).filter(Boolean).sort().at(-1); return `BCTC ${F ? qL(F.periods.at(-1)) : ''}${v ? ' · P/E ' + dL(v) : ''}`; }};
  $$('[data-asof]').forEach(n => { try { n.textContent = t[n.dataset.asof] ? 'Dữ liệu mới nhất: ' + t[n.dataset.asof]() : ''; } catch (e) { n.textContent = ''; } });
}
window.AgriKit = {OBS, find, one, PIC};
function init() {
  drawKpis(); overview(); asof();
  $$('.nn-scope [data-scope]').forEach(b => b.addEventListener('click', () => { state.scope = b.dataset.scope; setParam('scope', state.scope === 'broad' ? 'broad' : null); drawKpis(); }));
  $$('#pane-mt1 .ov-tab').forEach(b => b.addEventListener('click', () => showOv(b.dataset.ov)));
  $$('#pane-mt2 .pp-tab').forEach(b => b.addEventListener('click', () => { showPic(b.dataset.sub); setTimeout(() => window.dispatchEvent(new Event('resize')), 30); }));
  $$('#pane-mt14 .pp-tab[data-fin]').forEach(b => b.addEventListener('click', () => showFin(b.dataset.fin)));
  $$('.majortabbtn').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if ($(`.majorpane[data-tab="${TAB_ALIAS[h] || h}"]`)) showTab(h); else if (h) { const t = document.getElementById(h); if (t) { const pn = t.closest('.pp-pane'); if (pn?.dataset.sub) { showTab('mt2'); showPic(pn.dataset.sub); } t.scrollIntoView({behavior: 'smooth', block: 'start'}); } } });
  // Đường dẫn sâu: ?sub=<khóa>#mt2 (Bức tranh), ?sub=sector|listed|valuation#mt14, ?ov=map|chain|outlook|data#mt1.
  const sub = URLP.get('sub') || '', hash = TAB_ALIAS[location.hash.slice(1)] || location.hash.slice(1), finSub = ['sector', 'listed', 'valuation'].includes(sub);
  showOv(['map', 'outlook'].includes(URLP.get('ov')) ? URLP.get('ov') : 'map');
  showPic(finSub ? 'all' : sub || 'all', !finSub);
  if (finSub && sub !== 'valuation') showFin(sub);
  try { window.PeerValuation?.auto?.(); } catch (e) { console.error(e); }
  rsFlowTab();
  $('#pane-mt14 .pp-nav')?.addEventListener('click', e => { if (e.target.closest('[data-sub="valuation"]')) setTimeout(() => $$('#of-mt14-valuation canvas').forEach(c => window.Chart?.getChart?.(c)?.resize()), 80); });
  showTab(finSub && (!hash || hash === 'mt2') ? 'mt14' : hash || 'mt1');
  $$('#pane-mt1 .ov-pane a[href^="?"], #pane-mt2 a[href^="?"]').forEach(() => {});
  document.addEventListener('click', e => { const l = e.target.closest('a[href^="?"]'); if (!l || e.metaKey || e.ctrlKey) return; e.preventDefault(); const u = new URL(l.href); history.pushState(null, '', u.pathname + u.search + u.hash); route(); });
  addEventListener('popstate', route);
}
// Điều hướng nội bộ không tải lại trang: đọc lại sub/crop/tk/hash.
function route() {
  const P = new URLSearchParams(location.search), sub = P.get('sub') || '', h = TAB_ALIAS[location.hash.slice(1)] || location.hash.slice(1);
  if (P.get('crop') && CROP_KEYS.has(P.get('crop'))) state.crop = P.get('crop');
  if (['sector', 'listed', 'valuation'].includes(sub)) { showTab('mt14'); if (sub === 'valuation') $('#pane-mt14 [data-sub="valuation"]')?.click(); else showFin(sub, false);
    const tk = (P.get('tk') || '').toUpperCase(); if (tk) setTimeout(() => document.getElementById('nn-co-' + tk)?.scrollIntoView({behavior: 'smooth', block: 'center'}), 300); return; }
  if (h === 'mt2' || PIC[sub]) { showTab('mt2'); showPic(PIC[sub] ? sub : 'all', false); window.scrollTo({top: $('#pane-mt2').offsetTop - 80, behavior: 'smooth'}); return; }
  showTab(h || 'mt1');
}
if (window.SectorBoot) SectorBoot.add(10, init); else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
