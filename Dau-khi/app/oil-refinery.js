/* Dầu khí › Bức tranh ngành › 04 Lọc dầu — Vietnam Refinery Intelligence (04/12/2026).
   Dựng các thẻ vào vùng chờ #rf-stage; oil-frame.js (PICT, mục 'refining') dời từng thẻ vào câu hỏi đánh số.
   Chỉ dùng dữ liệu đã có hoặc đã mở nguồn (data/oil/refinery/*.json → data/oil-refinery.js):
   · nhập khẩu dầu thô: window.OIL_PUBLIC (Cục Hải quan) · Brent/Dubai tháng: Pink Sheet (OIL_REFINERY)
   · crack Singapore (KNOC Opinet), giá EIA (Brent, xăng, diesel USGC), tồn kho Mỹ: window.SECTOR_DAILY
   · BCTC hợp nhất BSR theo quý: window.OIL_FIN (VNDirect finfo)
   Không nội suy, không dự báo. Chart nào thiếu dữ liệu đã kiểm chứng thì không dựng (xem #rf-gaps). */
(() => {
'use strict';
if (!document.querySelector('#chCurve')) return;  // chỉ trang Dầu khí
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
const $ = s => document.querySelector(s);
const nf = (v, d = 1) => v == null || !isFinite(v) ? '—' : v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const C = {bsr: '#2938A8', ns: '#2BA5A8', crude: '#6E8CA0', diesel: '#0F766E', gas: '#B8962E', jet: '#2F6FDB', other: '#8A93A8', neg: '#C0504D', pos: '#2E8B6E', ink: '#1F2A5C'};
const PK = {m: d => d.slice(0, 7), q: d => d.slice(0, 4) + 'Q' + (Math.floor((+d.slice(5, 7) - 1) / 3) + 1), y: d => d.slice(0, 4), d: d => d};
const LB = {m: k => `T${+k.slice(5, 7)}/${k.slice(2, 4)}`, q: k => `Q${k[5]}/${k.slice(2, 4)}`, y: k => k, d: k => k.slice(8, 10) + '/' + k.slice(5, 7) + '/' + k.slice(2, 4)};
const vnd = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const link = (u, t) => u ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : t;

const R = window.OIL_REFINERY || {}, P = window.OIL_PUBLIC, SD = window.SECTOR_DAILY?.sources || {}, FIN = window.OIL_FIN;
const state = {from: '2019'};
const cards = [];  // {refresh}
let stage;
function ensureStage() { if (!stage) { stage = document.getElementById('rf-stage') || el('div'); stage.id = 'rf-stage'; stage.setAttribute('aria-hidden', 'true'); if (!stage.parentNode) document.body.append(stage); } return stage; }

/* ---------- gộp kỳ, tiện ích chuỗi ---------- */
function agg(recs, f, freq) {
  const m = new Map();
  for (const r of recs) { const v = f(r); if (v == null || !isFinite(v)) continue; const k = PK[freq](r.date); const a = m.get(k) || {s: 0, n: 0, first: r.date, last: r.date}; a.s += v; a.n++; a.last = r.date; m.set(k, a); }
  return new Map([...m].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, a]) => [k, {v: a.s / a.n, n: a.n, first: a.first, last: a.last}]));
}
const inRange = k => k.slice(0, 4) >= state.from;
const prevYear = k => (+k.slice(0, 4) - 1) + k.slice(4);
let _us;
function usCracks() {  // crack USGC − Brent, ngày có đủ ba chuỗi EIA (cùng công thức data-math.cracks)
  if (_us) return _us;
  const g = new Map((SD.gasoline?.records || []).map(r => [r.date, r.value])), d = new Map((SD.diesel?.records || []).map(r => [r.date, r.value]));
  _us = []; (SD.brent?.records || []).forEach(r => { const gv = g.get(r.date), dv = d.get(r.date); if (gv == null || dv == null) return; _us.push({date: r.date, diesel: dv * 42 - r.value, gasoline: gv * 42 - r.value, c321: (2 * gv + dv) * 42 / 3 - r.value}); });
  return _us;
}
let _sg;
const sgRecs = () => {  // lịch sử KNOC Opinet 2015→nay (refinery_crack_spreads); thiếu thì dùng chuỗi 09/2024→nay của SECTOR_DAILY
  if (_sg) return _sg; const H = R.refinery_crack_spreads;
  if (!H?.dates?.length) return _sg = SD.singapore_cracks?.records || [];
  const c = (a, i) => a[i] != null && H.dubai[i] != null ? +(a[i] - H.dubai[i]).toFixed(2) : null;
  return _sg = H.dates.map((d, i) => ({date: d, dubai: H.dubai[i], gasoil_crack: c(H.gasoil_001, i), gasoline_crack: c(H.ron92, i), ron95_crack: c(H.ron95, i), jet_crack: c(H.kerosene, i), fo_crack: c(H.fuel_oil, i)}));
};

/* ---------- thẻ, điều khiển, biểu đồ ---------- */
function mkCard(id, o) {
  const c = el('div', 'card of-wide rf-card' + (o.wide ? ' cl-wide-src' : '')); c.dataset.ofAdded = id; c.id = 'rfc-' + id;
  c.innerHTML = `<div class="chart-title">${o.title}${o.badge ? `<span class="rf-badge">${o.badge}</span>` : ''}</div><div class="chart-sub" data-sub>${o.sub || ''}</div>
    <div class="rf-ctl"></div><div class="ct-canvas" style="position:relative;height:${o.h || 320}px"><canvas id="${id}" role="img" aria-label="${esc(o.title)}"></canvas></div>
    ${o.note ? `<div class="rf-note">${o.note}</div>` : ''}<div class="pw-src">Nguồn: ${o.src}</div>
    <details class="dtable"><summary>Xem bảng dữ liệu</summary><div class="tablewrap"><table></table></div></details>`;
  ensureStage().append(c); return c;
}
// Điều khiển dạng nút phân đoạn. groups: [{g, label, opts:[[k, nhãn]], def}] → trả {get(g), set(g,k), disable(g,k,bool)}
function controls(card, groups, onChange) {
  const box = card.querySelector('.rf-ctl'), val = {}, segs = {};
  groups.forEach(gr => {
    val[gr.g] = gr.def; const w = el('div', 'rf-seg'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', gr.label);
    w.innerHTML = (gr.label ? `<span class="rf-seg-l">${gr.label}</span>` : '') + gr.opts.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${k === gr.def}">${t}</button>`).join('');
    w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; set(gr.g, b.dataset.k); onChange(gr.g); });
    box.append(w); segs[gr.g] = w;
  });
  const set = (g, k) => { val[g] = k; segs[g].querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k))); };
  return {get: g => val[g], set, disable: (g, k, f) => { const b = segs[g].querySelector(`[data-k="${k}"]`); if (b) b.disabled = !!f; }};
}
function draw(card, cfg) {
  if (!window.Chart) return; const cv = card.querySelector('canvas'); window.Chart.getChart(cv)?.destroy(); new window.Chart(cv, cfg);
}
// Bảng "Xem bảng dữ liệu" nằm trong <details> đang đóng: chỉ dựng khi mở ra (22/12/2026, mở trang tốn ~0,2 giây cho bảng không ai xem)
function fillTable(card, labels, ds, maxRows = 240) {
  const t = card.querySelector('table'); if (!t) return; const dt = t.closest('details');
  if (dt && !dt.open) { t._fill = () => fillTable(card, labels, ds, maxRows); if (!dt._lazy) { dt._lazy = 1; dt.addEventListener('toggle', () => { if (dt.open && t._fill) { const f = t._fill; t._fill = null; f(); } }); } return; }
  t._fill = null; const n = labels.length, from = Math.max(0, n - maxRows);
  const cols = ds.filter(d => d.table !== false);
  t.innerHTML = `<thead><tr><th>Kỳ</th>${cols.map(d => `<th>${esc(d.label)}</th>`).join('')}</tr></thead><tbody>${labels.slice(from).map((l, i) => `<tr><td>${esc(l)}</td>${cols.map(d => `<td>${nf(d.data[i + from], d.dig ?? 1)}</td>`).join('')}</tr>`).join('')}</tbody>`
    + (from ? `<caption>Hiển thị ${maxRows} kỳ gần nhất; chart có đủ ${n} kỳ.</caption>` : '');
}
// ds: [{label,data,color,type,axis,dash,fill,w,colors,dig,unit,order,hideLegend,pr}]
function render(card, labels, ds, o = {}) {
  const dg = o.digits ?? 1, many = labels.length > 60;
  const sets = ds.map((d, i) => ({label: d.label, data: d.data, type: d.type || 'line', yAxisID: d.axis || 'y', order: d.order ?? (d.type === 'bar' ? 2 : 1),
    borderColor: d.color, backgroundColor: d.colors || d.fill || (d.type === 'bar' ? d.color + 'B3' : d.color), borderWidth: d.w ?? 2, borderDash: d.dash, fill: d.fillTo ?? false, pointRadius: d.pr ?? (many ? 0 : 2.5), pointHoverRadius: 4,
    tension: 0, spanGaps: d.span ?? o.span ?? false, borderRadius: d.type === 'bar' ? 3 : 0, maxBarThickness: 36, stack: o.stacked && d.type === 'bar' ? 's' : undefined, _dig: d.dig, _unit: d.unit}));
  const zeroGrid = {color: c => c.tick && c.tick.value === 0 ? '#8791B5' : '#EEF0F6', lineWidth: c => c.tick && c.tick.value === 0 ? 1.4 : 1};
  const y = {position: 'left', beginAtZero: !!o.zero, stacked: !!o.stacked, grid: zeroGrid, border: {display: false}, ticks: {color: '#6B7392', font: {size: 12}, callback: v => nf(v, Number.isInteger(v) ? 0 : 1)}, title: o.yTitle ? {display: true, text: o.yTitle, color: '#6B7392', font: {size: 12}} : undefined};
  if (o.ymin != null) y.suggestedMin = o.ymin;
  if (o.yMax != null) y.max = o.yMax;
  const scales = {x: {grid: {display: false}, stacked: !!o.stacked, ticks: {color: '#6B7392', maxRotation: 0, autoSkip: !o.noSkip, maxTicksLimit: o.xTicks || 11, font: {size: 12}}}, y};
  if (o.xCb) scales.x.ticks.callback = o.xCb;
  if (ds.some(d => d.axis === 'y2')) scales.y2 = {position: 'right', beginAtZero: !!o.zero2, grid: {display: false}, border: {display: false}, ticks: {color: '#6B7392', font: {size: 12}, callback: v => nf(v, o.y2d ?? 0)}, title: o.y2Title ? {display: true, text: o.y2Title, color: '#6B7392', font: {size: 12}} : undefined};
  draw(card, {type: 'bar', data: {labels, datasets: sets}, options: {responsive: true, maintainAspectRatio: false, animation: {duration: 320}, interaction: {mode: 'index', intersect: false},
    plugins: {legend: {display: sets.length > 1, position: 'bottom', labels: {usePointStyle: true, boxWidth: 8, color: '#3B4256', font: {size: 12.5}, filter: it => !ds[it.datasetIndex]?.hideLegend}},
      tooltip: {backgroundColor: '#1D2678', padding: 10, cornerRadius: 8, filter: it => it.parsed.y != null && !ds[it.datasetIndex]?.hideTip, callbacks: {label: c => ` ${c.dataset.label}: ${nf(c.parsed.y, c.dataset._dig ?? dg)}${(c.dataset._unit ?? o.unit) ? ' ' + (c.dataset._unit ?? o.unit) : ''}`}}}, scales}});
  fillTable(card, labels, ds);
}
const setSub = (card, h) => { const s = card.querySelector('[data-sub]'); if (s) s.innerHTML = h; };

/* ---------- Bộ lọc thời gian dùng chung ---------- */
function rangeBar() {
  const b = el('div', 'rf-range'); b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Khoảng thời gian chung');
  b.innerHTML = '<span>Chuỗi thời gian từ</span>' + ['2015', '2019', '2022', '2024'].map(y => `<button type="button" data-y="${y}" aria-pressed="${y === state.from}">${y}</button>`).join('') + '<em>áp cho các chart theo tháng/quý; chart nào bắt đầu muộn hơn thì hiển thị từ năm có số</em>';
  b.addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; state.from = x.dataset.y; b.querySelectorAll('button').forEach(k => k.setAttribute('aria-pressed', String(k === x))); cards.forEach(c => c.refresh()); });
  return b;
}

/* ================= 01 NGUYÊN LIỆU ================= */
function chartImport() {
  const cu = P?.customs?.series; if (!cu?.imp_crude || !cu?.imp_crude_q) return;
  const card = mkCard('chRfImport', {title: 'Nhập khẩu dầu thô Việt Nam', sub: '', h: 330,
    note: 'Đơn giá = trị giá ÷ khối lượng nhập khẩu, bình quân Hải quan gồm cước và bảo hiểm; toàn bộ dầu thô nhập khẩu của Việt Nam.',
    src: link(P.customs.url, 'Cục Hải quan · số liệu xuất nhập khẩu hằng tháng') + ' · khối lượng và trị giá cùng bản báo cáo; đơn giá, YoY, TTM tự tính'});
  const ms = Object.keys(cu.imp_crude).filter(m => cu.imp_crude_q[m] > 0).sort();
  const vol = m => cu.imp_crude_q[m] / 1000, val = m => cu.imp_crude[m], price = m => val(m) / vol(m) * 1000;
  const ttm = (m, f) => { const i = ms.indexOf(m); if (i < 11) return null; const w = ms.slice(i - 11, i + 1); return (+w[11].slice(0, 4) * 12 + +w[11].slice(5)) - (+w[0].slice(0, 4) * 12 + +w[0].slice(5)) === 11 ? f(w) : null; };
  const yoy = (m, f) => { const p = prevYear(m); return cu.imp_crude[p] && cu.imp_crude_q[p] ? (f(m) / f(p) - 1) * 100 : null; };
  const ctl = controls(card, [{g: 'v', label: '', def: 'combo', opts: [['combo', 'Lượng + đơn giá'], ['vol', 'Khối lượng'], ['val', 'Giá trị'], ['price', 'Đơn giá'], ['yoy', 'Tăng trưởng YoY'], ['ttm', 'Lũy kế 12T']]}], () => paint());
  function paint() {
    const L = ms.filter(m => m.slice(0, 4) >= state.from), v = ctl.get('v'), lb = L.map(m => LB.m(m)), last = ms.at(-1);
    const bar = (label, f, color, ax, unit, dig) => ({label, data: L.map(f), color, type: 'bar', axis: ax, unit, dig});
    const line = (label, f, color, ax, unit, dig, extra) => ({label, data: L.map(f), color, type: 'line', axis: ax, unit, dig, ...extra});
    let ds, o = {unit: ''};
    if (v === 'combo') { ds = [bar('Khối lượng (nghìn tấn)', vol, C.crude, 'y', 'nghìn tấn', 0), line('Đơn giá (USD/tấn)', price, C.ink, 'y2', 'USD/tấn', 0)]; o = {yTitle: 'nghìn tấn', y2Title: 'USD/tấn', zero: true, digits: 0}; }
    else if (v === 'vol') { ds = [bar('Khối lượng (nghìn tấn)', vol, C.crude, 'y', 'nghìn tấn', 0)]; o = {yTitle: 'nghìn tấn', zero: true, digits: 0}; }
    else if (v === 'val') { ds = [bar('Giá trị nhập khẩu (triệu USD)', val, C.crude, 'y', 'triệu USD', 0)]; o = {yTitle: 'triệu USD', zero: true, digits: 0}; }
    else if (v === 'price') { ds = [line('Đơn giá nhập khẩu (USD/tấn)', price, C.ink, 'y', 'USD/tấn', 0)]; o = {yTitle: 'USD/tấn', digits: 0}; }
    else if (v === 'yoy') { ds = [bar('Khối lượng YoY (%)', m => yoy(m, vol), C.crude, 'y', '%', 1), line('Giá trị YoY (%)', m => yoy(m, val), C.ink, 'y', '%', 1)]; o = {yTitle: '% so cùng kỳ', digits: 1}; }
    else { ds = [bar('Khối lượng 12 tháng (nghìn tấn)', m => ttm(m, w => w.reduce((s, x) => s + vol(x), 0)), C.crude, 'y', 'nghìn tấn', 0), line('Đơn giá 12 tháng (USD/tấn)', m => ttm(m, w => w.reduce((s, x) => s + val(x), 0) / w.reduce((s, x) => s + vol(x), 0) * 1000), C.ink, 'y2', 'USD/tấn', 0)]; o = {yTitle: 'nghìn tấn', y2Title: 'USD/tấn', zero: true, digits: 0}; }
    render(card, lb, ds, o);
    const yo = yoy(last, vol);
    setSub(card, `Tháng ${LB.m(last).slice(1)}: ${nf(vol(last), 0)} nghìn tấn · ${nf(val(last), 0)} triệu USD · ${nf(price(last), 0)} USD/tấn${yo == null ? '' : ` · khối lượng ${yo >= 0 ? '+' : ''}${nf(yo, 0)}% so cùng kỳ`}`);
  }
  cards.push({refresh: paint}); paint();
}
function chartBrentDubai() {
  const rec = R.refinery_crude_benchmarks?.records; if (!rec?.length) return;
  const m = R.refinery_crude_benchmarks;
  const card = mkCard('chRfBrentDubai', {title: 'Chênh lệch giá dầu thô Brent – Dubai', h: 330, badge: 'Giá tham chiếu',
    note: 'Chênh lệch giữa hai giá dầu chuẩn, bình quân tháng trong cùng một file; không phải mức chênh giá mua thực tế của BSR hoặc NSRP. Pink Sheet không có Oman nên chưa thêm. Brent và Dubai cùng lấy từ Pink Sheet để chênh lệch cùng cơ sở nên Brent ở đây lệch vài USD so với Brent EIA ở chart Brent/WTI; Dubai ở chart Crack là giá KNOC Opinet cùng ngày với giá sản phẩm Singapore, khác Dubai Pink Sheet nên hai chart không so trực tiếp.',
    src: link(m.source_url, m.source + ' · Monthly Prices (cập nhật ' + m.last_updated + ')') + ' · chênh lệch tự tính'});
  const ctl = controls(card, [{g: 'v', label: '', def: 'price', opts: [['price', 'Giá tuyệt đối'], ['spread', 'Chênh lệch Brent − Dubai'], ['hist', 'So với lịch sử']]}], () => paint());
  const allSp = rec.map(r => r.brent - r.dubai), mean = allSp.reduce((a, b) => a + b, 0) / allSp.length, sd = Math.sqrt(allSp.reduce((a, b) => a + (b - mean) ** 2, 0) / allSp.length);
  function paint() {
    const L = rec.filter(r => r.period.slice(0, 4) >= state.from), lb = L.map(r => LB.m(r.period)), v = ctl.get('v'), last = rec.at(-1);
    const sp = L.map(r => +(r.brent - r.dubai).toFixed(2)), flat = x => L.map(() => +x.toFixed(2));
    const ds = v === 'price' ? [{label: 'Brent', data: L.map(r => r.brent), color: C.bsr, unit: 'USD/thùng'}, {label: 'Dubai', data: L.map(r => r.dubai), color: C.ns, unit: 'USD/thùng'}]
      : [{label: 'Brent − Dubai', data: sp, type: 'bar', color: C.bsr, colors: sp.map(x => x >= 0 ? C.bsr + 'B3' : C.neg + 'B3'), unit: 'USD/thùng', dig: 2},
        ...(v === 'hist' ? [{label: `TB ${rec[0].period.slice(0, 4)}–nay: ${nf(mean, 2)}`, data: flat(mean), color: C.ink, dash: [6, 4], w: 1.6, pr: 0, unit: 'USD/thùng', dig: 2},
          {label: '± 1 độ lệch chuẩn', data: flat(mean + sd), color: '#8A93A8', dash: [2, 4], w: 1.2, pr: 0, unit: 'USD/thùng', dig: 2}, {label: '− 1 độ lệch chuẩn', data: flat(mean - sd), color: '#8A93A8', dash: [2, 4], w: 1.2, pr: 0, unit: 'USD/thùng', dig: 2, hideLegend: true}] : [])];
    render(card, lb, ds, {yTitle: 'USD/thùng', digits: 1, unit: 'USD/thùng'});
    const pct = allSp.filter(x => x <= last.brent - last.dubai).length / allSp.length * 100;
    setSub(card, `USD/thùng, bình quân tháng · ${LB.m(last.period).slice(1)}: Brent ${nf(last.brent)}, Dubai ${nf(last.dubai)}, chênh ${last.brent - last.dubai >= 0 ? '+' : ''}${nf(last.brent - last.dubai)}${v === 'hist' ? ` · cao hơn ${nf(pct, 0)}% số tháng từ ${rec[0].period.slice(0, 4)}` : ''}`);
  }
  cards.push({refresh: paint}); paint();
}

/* ================= 02 CÔNG SUẤT & VẬN HÀNH ================= */
function assets() {
  const M = R.refinery_master?.refineries; if (!M) return;
  const dq = M.find(x => x.id === 'dung-quat'), ns = M.find(x => x.id === 'nghi-son'), O = R.refinery_outages?.events || [];
  const op = (r, m, p) => r.operations.find(x => x.metric === m && (!p || x.period === p));
  const gauge = (pct, peak) => { const max = 140; return `<div class="rf-gauge" role="img" aria-label="Công suất vận hành ${pct}% công suất thiết kế"><i class="rf-g-fill" style="width:${Math.min(pct, max) / max * 100}%"></i>${peak ? `<i class="rf-g-peak" style="left:${peak / max * 100}%" title="Đỉnh ${peak}%"></i>` : ''}<i class="rf-g-ref" style="left:${100 / max * 100}%"></i><span class="rf-g-t" style="left:${100 / max * 100}%">100%</span></div>`; };
  const row = (k, v) => `<div class="rf-as-r"><span>${k}</span><b>${v}</b></div>`;
  const dqOp = op(dq, 'operating_rate_pct', '2025'), dqP = op(dq, 'production_mt', '2025'), dqC = op(dq, 'consumption_mt', '2025'), dqP9 = op(dq, 'production_mt', '9T2026'), dqC9 = op(dq, 'consumption_mt', '9T2026');
  const nsOp = op(ns, 'operating_rate_pct'), nsPk = op(ns, 'operating_rate_peak_pct');
  const nextNs = O.find(e => e.id === 'ns-ta2027');
  const cap = (r, a, b) => `${nf(r.capacity.find(x => x.metric === a).value, a === 'crude_capacity_bpd' ? 0 : 1)} ${a === 'crude_capacity_bpd' ? 'thùng/ngày' : 'triệu tấn/năm'}`;
  const c = el('div', 'card of-wide rf-card rf-assets cl-wide-src'); c.id = 'rf-assets'; c.dataset.ofAdded = 'rf-assets';
  c.innerHTML = `<div class="chart-title">Dung Quất và Nghi Sơn: công suất thiết kế và mức vận hành</div><div class="chart-sub">Tách bốn chỉ tiêu: công suất thiết kế (dầu thô) · dầu thô chế biến · sản lượng sản phẩm · tỷ lệ vận hành do doanh nghiệp công bố. Vạch 100% là công suất thiết kế</div>
  <div class="rf-as-grid">
    <section class="rf-as" style="--ac:${C.bsr}"><h4><i></i>Dung Quất · BSR</h4>
      ${row('1 · Công suất thiết kế (dầu thô)', `${cap(dq, 'crude_capacity_mtpa')} · ${cap(dq, 'crude_capacity_bpd')}`)}
      ${row(`2 · Dầu thô chế biến ${dqP.period}`, 'chưa có số công bố đã đối chiếu')}
      ${row(`3 · Sản lượng sản phẩm sản xuất ${dqP.period}`, `${nf(dqP.value, 2)} triệu tấn (tiêu thụ ${nf(dqC.value, 2)})`)}
      ${row('3 · Sản xuất, tiêu thụ lũy kế 9T2026 (báo chí trích BSR)', `~${nf(dqP9.value, 2)} · ~${nf(dqC9.value, 2)} triệu tấn`)}
      <div class="rf-as-k">4 · Tỷ lệ vận hành bình quân năm ${dqOp.period} do BSR công bố <b>trên ${dqOp.value}%</b></div>${gauge(dqOp.value)}
      ${row('Bảo dưỡng tiếp theo', 'TA6 năm 2027 · chưa công bố ngày')}
    </section>
    <section class="rf-as" style="--ac:${C.ns}"><h4><i></i>Nghi Sơn · NSRP</h4>
      ${row('1 · Công suất thiết kế (dầu thô)', `${cap(ns, 'crude_capacity_bpd')} · ${nf(ns.capacity.find(x => x.metric === 'crude_capacity_mtpa').value, 0)} triệu tấn/năm <sup title="Con số triệu tấn/năm chưa đối chiếu được trên trang NSRP">*</sup>`)}
      ${row('2 · Dầu thô chế biến', 'NSRP chưa công bố số kỳ gần nhất')}
      ${row('3 · Sản lượng sản phẩm, tiêu thụ', 'NSRP chưa công bố số kỳ gần nhất')}
      <div class="rf-as-k">4 · Tỷ lệ vận hành bình quân 8T2026 do NSRP công bố <b>${nf(nsOp.value, 1)}%</b> · đỉnh ${nsPk.value}%</div>${gauge(nsOp.value, nsPk.value)}
      ${row('Bảo dưỡng tiếp theo', `từ ${vnd(nextNs.start)} · khoảng ${nextNs.duration_days} ngày (kế hoạch)`)}
    </section>
  </div>
  <div class="pw-src">Nguồn: ${link(dq.capacity[0].source_url, 'BSR · Báo cáo thường niên 2025')} (công suất, vận hành, sản xuất, tiêu thụ 2025) · ${link(dqP9.source_url, 'Giáo dục & Thời đại 15/10/2026')} (9T2026) · ${link(nsOp.source_url, 'Vietnam News 14/10/2026')} (Nghi Sơn vận hành, bảo dưỡng) · ${link(ns.capacity[0].source_url, 'The Investor')} (200.000 thùng/ngày). Tỷ lệ vận hành giữ nguyên số doanh nghiệp công bố, không tự tính bằng sản lượng sản phẩm chia công suất dầu thô; bình quân kỳ khác đỉnh tại một thời điểm. * 10 triệu tấn/năm chưa đối chiếu trang NSRP.</div>`;
  stage.append(c);
}

/* ---------- Gantt dùng chung ---------- */
let tip;
function showTip(e, html) {
  if (!tip) { tip = el('div', 'rf-tip'); tip.setAttribute('role', 'tooltip'); document.body.append(tip); tip.addEventListener('mouseleave', () => tip.hidden = true); }
  tip.innerHTML = html; tip.hidden = false; const r = e.currentTarget.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = (r.bottom + h + 12 > innerHeight ? r.top - h - 8 : r.bottom + 8) + 'px';
}
const hideTip = () => { if (tip) tip.hidden = true; };
const T0 = (y, iso) => { const d = iso ? Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) : Date.now(); return (d - Date.UTC(y, 0, 1)) / (365.25 * 864e5); };
// o: {id,title,sub,from,to,rows:[{name,sub,items}],pal:{done,plan},src,lw}; item: {kind:bar|ms|zone, start,end,date, status, unc, label, tip}
function gantt(id, o) {
  const c = el('div', 'card of-wide rf-card rf-gantt cl-wide-src'); c.id = id; c.dataset.ofAdded = id;
  c.innerHTML = `<div class="chart-title">${o.title}</div><div class="chart-sub">${o.sub}</div>
    <div class="rf-ctl"><div class="rf-seg"><span class="rf-seg-l">Thang thời gian</span>${[['year', 'Năm'], ['quarter', 'Quý'], ['month', 'Tháng']].map(([k, t]) => `<button type="button" data-z="${k}" aria-pressed="${k === 'year'}">${t}</button>`).join('')}</div>
      <div class="rf-leg">${o.legend || `<span><i class="lg done"></i>${o.pal.doneLabel}</span><span><i class="lg plan"></i>Theo kế hoạch</span>`}<span><i class="lg unc"></i>Chưa xác định chính xác</span><span><i class="lg now"></i>Hôm nay</span></div></div>
    <div class="rf-g-wrap" tabindex="0" aria-label="${esc(o.title)}"></div>${o.note ? `<div class="rf-note">${o.note}</div>` : ''}<div class="pw-src">Nguồn: ${o.src}</div>`;
  const wrap = c.querySelector('.rf-g-wrap'), PXY = {year: 60, quarter: 250, month: 700}; let zoom = 'year', lastW = 0;
  const years = o.to - o.from + 1, LW = o.lw || 200;
  function paint() {
    const avail = Math.max(300, (wrap.clientWidth || 1100) - LW - 4), py = Math.max(PXY[zoom], avail / years), W = py * years, X = iso => (T0(o.from, iso)) * py;
    const ticks = [];
    for (let y = o.from; y <= o.to; y++) {
      if (zoom === 'year') ticks.push([`${y}`, X(`${y}-01-01`), py]);
      else if (zoom === 'quarter') for (let q = 0; q < 4; q++) ticks.push([q ? `Q${q + 1}` : `Q1 ${y}`, X(`${y}-${String(q * 3 + 1).padStart(2, '0')}-01`), py / 4]);
      else for (let m = 1; m <= 12; m++) ticks.push([m === 1 ? `T1 ${y}` : `T${m}`, X(`${y}-${String(m).padStart(2, '0')}-01`), py / 12]);
    }
    const nowIso = new Date().toISOString().slice(0, 10), nowX = X(nowIso), inH = nowX >= 0 && nowX <= W;
    const lane = r => `<div class="rf-g-lane" style="width:${W}px">${ticks.map(t => `<i class="rf-g-grid" style="left:${t[1]}px"></i>`).join('')}${inH ? `<i class="rf-g-now" style="left:${nowX}px"></i>` : ''}${r.items.map((it, n) => {
      const cls = `${it.status === 'done' ? 'done' : 'plan'}${it.unc ? ' unc' : ''}`;
      const tipHtml = encodeURIComponent(it.tip || '');
      if (it.kind === 'ms') { const x = X(it.date); return `<span class="rf-g-ms ${cls}" tabindex="0" style="left:${x - 7}px" data-tip="${tipHtml}"></span><span class="rf-g-lb" style="left:${x + 12}px">${esc(it.label)}</span>`; }
      const a = X(it.start), b = X(it.end), w = Math.max(b - a, 7);
      if (it.kind === 'zone') return `<span class="rf-g-zone ${cls}" tabindex="0" style="left:${a}px;width:${w}px" data-tip="${tipHtml}"><b>${esc(it.label)}</b></span>`;
      return `<span class="rf-g-bar ${cls}" tabindex="0" style="left:${a}px;width:${w}px" data-tip="${tipHtml}"></span><span class="rf-g-lb" style="left:${a + w + 8}px">${esc(it.label)}</span>`;
    }).join('')}</div>`;
    wrap.innerHTML = `<div class="rf-g" style="--lw:${LW}px;--w:${W}px"><div class="rf-g-head"><div class="rf-g-corner">${o.corner || 'Nhà máy'}</div><div class="rf-g-axis" style="width:${W}px">${ticks.map(t => `<span style="left:${t[1]}px;width:${t[2]}px">${t[0]}</span>`).join('')}${inH ? `<em class="rf-g-nowh" style="left:${nowX}px">Hôm nay</em>` : ''}</div></div>
      ${o.rows.map(r => `<div class="rf-g-row"><div class="rf-g-name"><b>${esc(r.name)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</div>${lane(r)}</div>`).join('')}</div>`;
    wrap.querySelectorAll('[data-tip]').forEach(n => { const h = decodeURIComponent(n.dataset.tip); n.addEventListener('mouseenter', e => showTip(e, h)); n.addEventListener('focus', e => showTip(e, h)); n.addEventListener('mouseleave', hideTip); n.addEventListener('blur', hideTip); });
    if (zoom !== 'year' && inH) wrap.scrollLeft = Math.max(0, nowX - (wrap.clientWidth - LW) / 2);
    lastW = wrap.clientWidth;
  }
  c.querySelector('.rf-ctl').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; zoom = b.dataset.z; c.querySelectorAll('[data-z]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); paint(); });
  stage.append(c); paint();
  if (window.ResizeObserver) new ResizeObserver(() => { if (Math.abs(wrap.clientWidth - lastW) > 24) paint(); }).observe(wrap);
}
const tipHtml = (t, lines, src) => `<b>${esc(t)}</b>${lines.filter(Boolean).map(l => `<div>${l}</div>`).join('')}${src ? `<div class="rf-tip-s">Nguồn: ${src}</div>` : ''}`;
function outageGantt() {
  const E = R.refinery_outages?.events; if (!E?.length) return;
  // 08/12/2026: mỗi nhà máy hai hàng — kế hoạch (cửa sổ dừng công bố) và thực tế (dừng → khởi động lại); mốc ◆ là ngày khởi động lại.
  const nm = {'dung-quat': ['Dung Quất · BSR', '6,5 triệu tấn/năm'], 'nghi-son': ['Nghi Sơn · NSRP', '200.000 thùng/ngày']};
  const short = e => e.title.match(/\((.*?)\)/)?.[1] || e.title.replace('Bảo dưỡng tổng thể lần ', 'Lần ');
  const tipOf = (e, head) => tipHtml(`${e.title} · ${head}`, [e.announced && `Công bố: ${esc(e.announced)}`, e.expected && `Kế hoạch: ${esc(e.expected)}`, `Thực tế: ${esc(e.actual || 'chưa diễn ra')}`, e.scope && `Phạm vi: ${esc(e.scope)}`, `Trạng thái dữ liệu: ${esc(e.data_status)}`], link(e.source_url, esc(e.source)));
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const rows = [];
  Object.keys(nm).forEach(k => {
    const ev = E.filter(e => e.refinery === k), plan = [], act = [];
    ev.forEach(e => {
      const p = e.plan;
      if (p) { const yr = p.precision === 'year';
        plan.push({kind: yr ? 'zone' : 'bar', status: 'plan', unc: yr || p.precision === 'calc', start: p.start, end: p.end, label: `${short(e)}${yr ? ' · chưa có ngày' : ` · ${days(p.start, p.end)} ngày`}`,
          tip: tipOf(e, 'kế hoạch') + `<div>Cửa sổ kế hoạch: ${yr ? 'năm ' + p.start.slice(0, 4) : `${vnd(p.start)} → ${vnd(p.end)}`}${p.note ? ' · ' + esc(p.note) : ''}</div>`}); }
      const w = e.actual_window;
      if (w) act.push({kind: 'bar', status: 'done', unc: w.precision !== 'day', start: w.start, end: w.end, label: `${short(e)} · ${days(w.start, w.end)} ngày${w.precision === 'restart' ? ' đến khi CDU chạy lại' : ''}`,
        tip: tipOf(e, 'thực tế') + `<div>Dừng thực tế: ${vnd(w.start)} → ${vnd(w.end)}${w.note ? ' · ' + esc(w.note) : ''}</div>`});
      (e.restarts || []).forEach(r => act.push({kind: 'ms', status: 'done', date: r.date, label: '', tip: tipHtml(r.label, [vnd(r.date), e.title], link(e.source_url, esc(e.source)))}));
    });
    rows.push({name: nm[k][0], sub: 'Kế hoạch · ' + nm[k][1], items: plan}, {name: nm[k][0], sub: 'Thực tế · dừng → khởi động lại', items: act});
  });
  gantt('rf-outage', {title: 'Lịch bảo dưỡng tổng thể: kế hoạch và thực tế', sub: 'Hàng trên: cửa sổ dừng đã công bố · hàng dưới: ngày dừng và khởi động lại thực tế (◆) · viền nét đứt hoặc sọc: ngày chưa xác định chính xác', from: 2018, to: 2030, rows, pal: {doneLabel: 'Thực tế'},
    legend: '<span><i class="lg plan"></i>Kế hoạch</span><span><i class="lg done"></i>Thực tế (dừng)</span><span><i class="lg done" style="width:10px;height:10px;transform:rotate(45deg)"></i>Khởi động lại</span>',
    note: 'Chưa có gián đoạn đột xuất hoặc giai đoạn giảm công suất nào có nguồn đủ chắc nên chưa vẽ; không giả định nhà máy dừng 100% công suất suốt thời gian bảo dưỡng.',
    src: 'BSR, NSRP qua báo chí trích doanh nghiệp · mở từng mốc để xem liên kết gốc'});
}
function expansion() {
  const X = R.dung_quat_expansion_timeline; if (!X) return;
  const items = X.milestones.map(m => {
    const done = m.status === 'done', unc = m.kind === 'zone' || m.precision === 'approx' || m.end_precision === 'approx';
    const when = m.kind === 'ms' || m.kind === 'milestone' ? (m.precision === 'approx' ? `Khoảng ${vnd(m.date)} (ngày chính xác chưa công bố)` : vnd(m.date)) : m.kind === 'zone' ? `Năm ${m.start.slice(0, 4)} — chưa công bố ngày` : `${vnd(m.start)} → khoảng ${vnd(m.end)} (kết thúc chưa công bố chính xác)`;
    return {row: m.title, kind: m.kind === 'milestone' ? 'ms' : m.kind, status: m.status, unc, date: m.date, start: m.start, end: m.end, label: m.kind === 'milestone' ? vnd(m.date) : m.kind === 'zone' ? m.start.slice(0, 4) : '',
      tip: tipHtml(m.title, [`Thời gian: ${when}`, m.note && esc(m.note), m.contractor && `Nhà thầu: ${esc(m.contractor)}`, `Ngày đăng tin nguồn: ${vnd(m.published?.length === 10 ? m.published : '') || esc(m.published || '')}`], link(m.source_url, esc(m.source)))};
  });
  const rows = items.map(i => ({name: i.row, items: [i]}));
  const sum = el('div', 'rf-exp-sum');
  sum.innerHTML = `<div><span>Công suất dầu thô</span><b>${nf(X.capacity.before_bpd, 0)} → ${nf(X.capacity.after_bpd, 0)}</b><small>thùng/ngày · sau mở rộng theo kế hoạch, chưa vận hành</small></div>
    <div><span>Công suất triệu tấn/năm</span><b>${nf(X.capacity.before_mtpa, 1)} → chưa công bố</b><small>quy đổi 171.000 thùng/ngày chưa có số chính thức</small></div>
    <div><span>Tổng mức đầu tư</span><b>${nf(X.investment_vnd_bn, 0)} tỷ đồng</b><small>≈ ${nf(X.investment_usd_bn, 2)} tỷ USD</small></div>
    <div><span>Hợp đồng EPC</span><b>${X.epc_term_months} tháng</b><small>kể từ ngày hiệu lực · mục tiêu vận hành ${X.target_operation}</small></div>`;
  gantt('rf-expansion', {title: 'Dự án nâng cấp, mở rộng Nhà máy Lọc dầu Dung Quất', sub: 'Chỉ mốc đã thực hiện và kế hoạch BSR công bố; thanh tiến độ chỉ có khi nguồn cho cả ngày bắt đầu và kết thúc', from: 2024, to: 2030, rows, corner: 'Mốc dự án', lw: 270, pal: {doneLabel: 'Đã thực hiện'},
    note: 'Chưa công bố nên chưa hiển thị: ' + X.not_published.map(s => s.charAt(0).toLowerCase() + s.slice(1)).join('; ') + '.',
    src: [...new Map(X.milestones.map(m => [m.source_url, m])).values()].map(m => link(m.source_url, esc(m.source))).join(' · ')});
  const c = $('#rf-expansion'); c.querySelector('.chart-sub').after(sum);
}

/* ================= 03 SẢN PHẨM ================= */
function chartVnOutput() {
  // 08/12/2026 (4.6): sản lượng xăng dầu, LPG sản xuất trong nước theo tháng — Cục Thống kê. Chỉ có tổng xăng dầu (không tách xăng, diesel, Jet).
  const V = R.refinery_vn_output?.series; if (!V?.fuel_output) return;
  const card = mkCard('chRfVnOutput', {title: 'Sản lượng xăng dầu sản xuất trong nước', h: 330, badge: 'Cục Thống kê',
    note: 'Sản phẩm công nghiệp chủ yếu của Cục Thống kê: "Xăng, dầu" là tổng các loại, không tách xăng, diesel, Jet, dầu FO và không tách nhà máy; LPG gồm cả nhà máy xử lý khí. Mỗi tháng là số sơ bộ ở biểu tháng sau, tháng mới nhất là ước tính (cột nhạt). Để trống các tháng biểu NSO chép nguyên số tháng trước, tháng 1 lệch quá 25% với lũy kế tháng 1, và lũy kế lệch quá 8% so với cộng số các tháng (nhiều tháng năm 2021). Số tháng 11/2025 (843 nghìn tấn, biểu tháng 12/2025) thấp bất thường so với ước tính 1.532 trong biểu tháng 11; giữ nguyên số đã công bố.',
    src: link(V.fuel_output.latest_file?.[1] || R.refinery_vn_output.source_url, 'Cục Thống kê · biểu số liệu kinh tế – xã hội hằng tháng') + ' (Sản phẩm công nghiệp chủ yếu, Chỉ số sản xuất công nghiệp) · YoY, 12 tháng tự tính; lũy kế, cả năm theo cột cộng dồn của biểu'});
  const ctl = controls(card, [{g: 'p', label: 'Sản phẩm', def: 'fuel', opts: [['fuel', 'Xăng, dầu các loại'], ['lpg', 'LPG']]},
    {g: 'v', label: 'Dạng xem', def: 'm', opts: [['m', 'Tháng + YoY'], ['ytd', 'Lũy kế từ đầu năm'], ['ttm', '12 tháng'], ['y', 'Cả năm'], ['iip', 'Chỉ số IIP']]}], () => paint());
  const mo = k => +k.slice(0, 4) * 12 + +k.slice(5, 7), shift = (k, n) => { const t = mo(k) - 1 + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`; };
  function paint() {
    const pk = ctl.get('p'), v = ctl.get('v'), S_ = V[pk + '_output'], Y = V[pk + '_output_ytd'] || {values: {}}, nm = pk === 'fuel' ? 'Xăng, dầu các loại' : 'LPG';
    ctl.disable('p', 'lpg', v === 'iip'); ctl.disable('p', 'fuel', false);
    const yv = k => Y.flags?.[k] ? null : (Y.values[k] ?? null);
    const val = k => S_.flags?.[k] ? null : (S_.values[k] ?? null), all = Object.keys(S_.values).sort(), last = all.at(-1);
    const keys = []; for (let k = all[0]; k <= last; k = shift(k, 1)) keys.push(k);
    const L = keys.filter(k => k.slice(0, 4) >= state.from), est = k => S_.status?.[k] === 'ước tính';
    const yoy = k => { const a = val(k), b = val(shift(k, -12)); return a != null && b ? +((a / b - 1) * 100).toFixed(1) : null; };
    if (v === 'm') { const d = L.map(val);
      render(card, L.map(k => LB.m(k) + (est(k) ? '*' : '')), [{label: `${nm} (nghìn tấn)`, data: d, type: 'bar', color: C.bsr, colors: L.map(k => est(k) ? C.bsr + '55' : C.bsr + 'B3'), unit: 'nghìn tấn', dig: 0},
        {label: 'So cùng kỳ (%)', data: L.map(yoy), color: C.gas, axis: 'y2', unit: '%', dig: 1, pr: 2}], {yTitle: 'nghìn tấn', y2Title: '% so cùng kỳ', zero: true, digits: 0, y2d: 0}); }
    else if (v === 'ttm') { const t = L.map(k => { const w = Array.from({length: 12}, (_, i) => val(shift(k, -i))); return w.every(x => x != null) ? +w.reduce((a, b) => a + b, 0).toFixed(0) : null; });
      render(card, L.map(k => LB.m(k)), [{label: `${nm}: tổng 12 tháng (nghìn tấn)`, data: t, color: C.bsr, unit: 'nghìn tấn', dig: 0}], {yTitle: 'nghìn tấn', digits: 0}); }
    else if (v === 'ytd') { const ys = [...new Set(Object.keys(Y.values).map(k => k.slice(0, 4)))].filter(y => y >= state.from).sort(), pal = ['#C9CFE8', '#AAB3D6', '#8A93A8', C.ns, C.gas, C.jet, C.diesel, C.bsr];
      render(card, Array.from({length: 12}, (_, i) => 'T' + (i + 1)), ys.map((y, i) => ({label: y, data: Array.from({length: 12}, (_, m) => yv(`${y}-${String(m + 1).padStart(2, '0')}`)), color: pal[Math.max(0, pal.length - ys.length + i)], w: y === ys.at(-1) ? 3 : 1.6, unit: 'nghìn tấn', dig: 0})), {yTitle: 'nghìn tấn, cộng dồn', digits: 0, noSkip: true}); }
    else if (v === 'y') { const ys = [...new Set(Object.keys(Y.values).map(k => k.slice(0, 4)))].filter(y => yv(`${y}-12`) != null && y >= state.from).sort();
      const d = ys.map(y => yv(`${y}-12`));
      render(card, ys, [{label: `${nm}: cả năm (nghìn tấn)`, data: d, type: 'bar', color: C.bsr, unit: 'nghìn tấn', dig: 0}, {label: 'So năm trước (%)', data: ys.map(y => { const b = yv(`${+y - 1}-12`); return b ? +((yv(`${y}-12`) / b - 1) * 100).toFixed(1) : null; }), color: C.gas, axis: 'y2', unit: '%', dig: 1, pr: 3}], {yTitle: 'nghìn tấn', y2Title: '% so năm trước', zero: true, digits: 0, noSkip: true}); }
    else { const I = V.iip_refined_yoy?.values || {}, d = L.map(k => I[k] ?? null);
      render(card, L.map(k => LB.m(k)), [{label: 'IIP sản xuất than cốc, sản phẩm dầu mỏ tinh chế (% so cùng kỳ)', data: d, type: 'bar', color: C.ns, colors: d.map(x => x == null || x >= 0 ? C.ns + 'B3' : C.neg + 'B3'), unit: '%', dig: 1}], {yTitle: '% so cùng kỳ', digits: 1}); }
    const yo = yoy(last), yl = yv(last), yp = yv(shift(last, -12));
    setSub(card, v === 'iip' ? `Chỉ số sản xuất công nghiệp ngành lọc hóa dầu, % so cùng tháng năm trước · ${LB.m(last).slice(1)}: ${nf(V.iip_refined_yoy?.values?.[last], 1)}%`
      : `nghìn tấn · ${LB.m(last).slice(1)}${est(last) ? ' (ước tính)' : ''}: ${nf(val(last), 0)}${yo == null ? '' : ` (${yo >= 0 ? '+' : ''}${nf(yo, 1)}% so cùng kỳ)`}${yl ? ` · lũy kế ${+last.slice(5)} tháng ${nf(yl, 0)}${yp ? ` (${yl >= yp ? '+' : ''}${nf((yl / yp - 1) * 100, 1)}%)` : ''}` : ''}`);
  }
  cards.push({refresh: paint}); paint();
}

/* ================= 04 CRACK SPREAD & TỒN KHO ================= */
function chartCrack() {
  if (!sgRecs().length) return;
  const last = sgRecs().at(-1);
  const card = mkCard('chRfCrack', {wide: true, title: 'Crack spread: Singapore là chuẩn chính, Mỹ là thị trường tham chiếu', h: 400, badge: 'USD/thùng',
    note: 'Singapore: giá FOB Singapore (KNOC Opinet) trừ Dubai cùng ngày, USD/thùng — gasoil 0,001%S (10 ppm), xăng RON 92/95, kerosene/Jet, dầu FO (KNOC không ghi độ nhớt, hàm lượng lưu huỳnh trên bảng USD). Mỹ: giá giao ngay Bờ Vịnh (EIA, USD/gallon × 42) trừ Brent cùng ngày, chỉ là thị trường tham chiếu, không phải crack BSR hưởng. Không cộng hay lấy bình quân crack các sản phẩm vì chưa có trọng số công bố.',
    src: link('https://www.opinet.co.kr/glopopdSelect.do', 'KNOC Opinet · giá sản phẩm Singapore, Dubai') + ' · ' + link('https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=RBRTE&f=D', 'EIA · Brent, xăng, diesel USGC') + ' · trung bình kỳ, YoY, trượt tự tính từ giá ngày'});
  const ctl = controls(card, [
    {g: 'mk', label: 'Thị trường', def: 'sg', opts: [['sg', 'Singapore'], ['us', 'Mỹ'], ['cmp', 'So sánh khu vực']]},
    {g: 'pd', label: 'Sản phẩm', def: 'all', opts: [['all', 'Tất cả'], ['diesel', 'Diesel'], ['gas', 'Xăng'], ['jet', 'Jet/Kerosene'], ['fo', 'Dầu FO']]},
    {g: 'fr', label: 'Tần suất', def: 'm', opts: [['d', 'Ngày'], ['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm']]},
    {g: 'ms', label: 'Chỉ tiêu', def: 'lv', opts: [['lv', 'Mức'], ['yoy', 'Thay đổi YoY'], ['ma', 'Trung bình trượt 3T']]},
    {g: 'av', label: '', def: 'off', opts: [['off', 'Ẩn TB lịch sử'], ['on', 'So với TB lịch sử']]}], g => { if (g === 'ms' && ctl.get('ms') !== 'lv' && ctl.get('fr') !== 'm') { ctl.set('fr', 'm'); } paint(); });
  // [tên, màu, hàm, nhóm sản phẩm]; không cộng hay lấy bình quân crack các sản phẩm (chưa có trọng số công bố)
  const SG = [['Diesel (gasoil 0,001%S) Singapore − Dubai', C.diesel, r => r.gasoil_crack, 'diesel'], ['Xăng RON 92 Singapore − Dubai', C.gas, r => r.gasoline_crack, 'gas']];
  const SG_X = R.refinery_crack_spreads ? [['Kerosene/Jet Singapore − Dubai', C.jet, r => r.jet_crack, 'jet'], ['Xăng RON 95 Singapore − Dubai', '#8A6D1F', r => r.ron95_crack, 'gas'], ['Dầu FO Singapore − Dubai', C.other, r => r.fo_crack, 'fo']] : [];
  const US = [['Diesel ULSD Mỹ − Brent', C.diesel, r => r.diesel, 'diesel'], ['Xăng Mỹ − Brent', C.gas, r => r.gasoline, 'gas'], ['Crack 3-2-1 Mỹ', C.bsr, r => r.c321, 'all']];
  function paint() {
    let fr = ctl.get('fr'), ms = ctl.get('ms'), mk = ctl.get('mk'), av = ctl.get('av') === 'on', pd = ctl.get('pd');
    ['jet', 'fo'].forEach(k => ctl.disable('pd', k, mk !== 'sg' || !SG_X.length));
    if (mk !== 'sg' && (pd === 'jet' || pd === 'fo')) { pd = 'all'; ctl.set('pd', 'all'); }
    const keep = x => pd === 'all' || x[3] === pd;
    if (ms !== 'lv' && fr !== 'm') { fr = 'm'; ctl.set('fr', 'm'); }
    ['d', 'q', 'y'].forEach(k => ctl.disable('fr', k, ms !== 'lv')); ctl.disable('ms', 'yoy', fr === 'd'); ctl.disable('ms', 'ma', fr !== 'm');
    if (fr === 'd' && ms !== 'lv') { ctl.set('ms', 'lv'); ms = 'lv'; }
    const defs = mk === 'sg' ? [...SG, ...SG_X].filter(keep).map(x => ({n: x[0], c: x[1], f: x[2], src: sgRecs()})) : mk === 'us' ? US.filter(keep).map(x => ({n: x[0], c: x[1], f: x[2], src: usCracks()}))
      : [{n: SG[0][0], c: C.diesel, f: SG[0][2], src: sgRecs(), p: 'diesel'}, {n: US[0][0], c: C.diesel, f: US[0][2], src: usCracks(), dash: [6, 4], p: 'diesel'}, {n: SG[1][0], c: C.gas, f: SG[1][2], src: sgRecs(), p: 'gas'}, {n: US[1][0], c: C.gas, f: US[1][2], src: usCracks(), dash: [6, 4], p: 'gas'}].filter(d => pd === 'all' || d.p === pd);
    const maps = defs.map(d => agg(d.src, d.f, fr));
    let keys = [...new Set(maps.flatMap(m => [...m.keys()]))].sort().filter(k => inRange(k));
    const lastKeyAll = {m: PK[fr](last.date)}.m;
    const ds = [];
    defs.forEach((d, i) => {
      const m = maps[i], val = k => m.get(k)?.v ?? null, avg = [...m.values()].reduce((s, x) => s + x.v, 0) / (m.size || 1);
      if (ms === 'lv') ds.push({label: d.n, data: keys.map(val), color: d.c, dash: d.dash, w: mk === 'cmp' ? 2.2 : 2, unit: 'USD/thùng'});
      else if (ms === 'yoy') ds.push({label: d.n + ' · thay đổi YoY', data: keys.map(k => m.has(k) && m.has(prevYear(k)) ? val(k) - val(prevYear(k)) : null), color: d.c, dash: d.dash, type: 'bar', unit: 'USD/thùng'});
      else { const idx = [...m.keys()].sort(); const ma = k => { const j = idx.indexOf(k); if (j < 2) return null; const w = idx.slice(j - 2, j + 1), mo = x => +x.slice(0, 4) * 12 + +x.slice(5); return mo(w[2]) - mo(w[0]) === 2 ? (m.get(w[0]).v + m.get(w[1]).v + m.get(w[2]).v) / 3 : null; };
        if (mk !== 'cmp') ds.push({label: d.n + ' · tháng', data: keys.map(val), color: d.c + '66', w: 1.3, hideLegend: true, unit: 'USD/thùng'});
        ds.push({label: d.n + ' · TB trượt 3T', data: keys.map(ma), color: d.c, dash: d.dash, w: 2.6, unit: 'USD/thùng'}); }
      if (av && ms === 'lv') ds.push({label: `TB toàn chuỗi ${d.n.split(' ')[0]} ${d.n.includes('Singapore') ? 'SG' : 'Mỹ'}: ${nf(avg)}`, data: keys.map(() => +avg.toFixed(2)), color: d.c, dash: [2, 4], w: 1.3, pr: 0, hideTip: false, unit: 'USD/thùng'});
    });
    const lb = keys.map((k, i) => LB[fr](k) + (k === lastKeyAll && fr !== 'd' ? '*' : ''));
    render(card, lb, ds, {yTitle: ms === 'yoy' ? 'USD/thùng so cùng kỳ' : 'USD/thùng', digits: 1, unit: 'USD/thùng', xTicks: fr === 'd' ? 9 : 12, span: fr === 'd' && mk === 'cmp'});
    const q3 = [agg(sgRecs(), r => r.gasoil_crack, 'q').get('2026Q3'), agg(sgRecs(), r => r.gasoline_crack, 'q').get('2026Q3')];
    setSub(card, `${mk === 'us' ? 'Mỹ (EIA)' : mk === 'sg' ? 'Singapore (KNOC Opinet)' : 'Singapore và Mỹ, mỗi bên theo dầu chuẩn riêng'} · mới nhất Singapore ${vnd(last.date)}: diesel ${nf(last.gasoil_crack)}, xăng RON 92 ${nf(last.gasoline_crack)} USD/thùng · bình quân Q3/2026 (chuỗi KNOC): diesel ${nf(q3[0]?.v)}, RON 92 ${nf(q3[1]?.v)}${fr !== 'd' ? ' · (*) kỳ cuối chưa đủ' : ''}`);
  }
  cards.push({refresh: paint}); paint();
}
function chartStock() {
  // 08/12/2026: gộp tồn kho xăng, distillate (chuyển từ Dầu thô toàn cầu) + jet fuel, dầu FO cặn; chế độ theo mùa, so TB 5 năm, YoY, thay đổi tuần.
  const US_ = R.refinery_us_product_stocks?.series || {}, toRec = a => (a || []).map(([date, value]) => ({date, value}));
  const P = {dist: {n: 'Distillate (diesel, dầu đốt)', s: SD.distillate_stock?.records, u: 'https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=WDISTUS1&f=W'},
    gas: {n: 'Xăng', s: SD.gasoline_stock?.records, u: 'https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=WGTSTUS1&f=W'},
    jet: {n: 'Jet fuel', s: toRec(US_.jet?.records), u: 'https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=WKJSTUS1&f=W'},
    resid: {n: 'Dầu FO cặn', s: toRec(US_.resid?.records), u: 'https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=WRESTUS1&f=W'}};
  Object.keys(P).forEach(k => { if (!P[k].s?.length) delete P[k]; }); if (!P.dist) return;
  const card = mkCard('chRfStock', {wide: true, title: 'Tồn kho sản phẩm lọc dầu Mỹ: theo mùa, so TB 5 năm, cùng kỳ', h: 340, badge: 'Phạm vi Mỹ (EIA)',
    note: 'Tồn kho thương mại cuối tuần của Mỹ (EIA), không phải châu Á; chưa có nguồn miễn phí chính thức, ổn định cho tồn kho Singapore, Nhật, Hàn theo tuần. TB 5 năm và vùng min–max tính từ cùng tuần của 5 năm trước; YoY so với tuần gần nhất cách 52 tuần.',
    src: 'EIA, tồn kho tuần: ' + Object.values(P).map(p => link(p.u, p.n)).join(', ') + ' · chênh lệch, so cùng kỳ, thay đổi tuần tự tính'});
  const ctl = controls(card, [{g: 'p', label: 'Sản phẩm', def: 'dist', opts: Object.keys(P).map(k => [k, P[k].n])},
    {g: 'v', label: 'Dạng xem', def: 'season', opts: [['season', 'Theo mùa'], ['dev', 'So TB 5 năm'], ['yoy', 'So cùng kỳ'], ['chg', 'Thay đổi tuần'], ['hist', 'Chuỗi lịch sử']]}], () => paint());
  const wkOf = d => { const y = +d.slice(0, 4), doy = Math.floor((Date.UTC(y, +d.slice(5, 7) - 1, +d.slice(8, 10)) - Date.UTC(y, 0, 1)) / 864e5); return Math.min(51, Math.floor(doy / 7)); };
  const mCb = function (v) { const w = +v, m = Math.floor(w * 7 / 30.4375); return !w || m !== Math.floor((w - 1) * 7 / 30.4375) ? 'T' + (m + 1) : ''; };
  function paint() {
    const pk = ctl.get('p'), src = P[pk].s, nm = P[pk].n, last = src.at(-1), ly = +last.date.slice(0, 4), v = ctl.get('v');
    const by = new Map(); src.forEach(r => { const y = +r.date.slice(0, 4); (by.get(y) || by.set(y, Array(52).fill(null)).get(y))[wkOf(r.date)] = r.value; });
    const base5 = (y, w) => { const xs = [1, 2, 3, 4, 5].map(i => by.get(y - i)?.[w]).filter(x => x != null); return xs.length >= 3 ? xs.reduce((s, x) => s + x, 0) / xs.length : null; };
    const L = src.filter(r => r.date.slice(0, 4) >= state.from), lbD = L.map(r => LB.d(r.date)), U = {unit: 'triệu thùng'};
    if (v === 'hist') render(card, lbD, [{label: `Tồn kho ${nm} Mỹ`, data: L.map(r => r.value), color: C.bsr, ...U}], {yTitle: 'triệu thùng', digits: 1, unit: 'triệu thùng', xTicks: 9});
    else if (v === 'dev') { const dv = L.map(r => { const b = base5(+r.date.slice(0, 4), wkOf(r.date)); return b == null ? null : +(r.value - b).toFixed(2); });
      render(card, lbD, [{label: `${nm} − TB 5 năm cùng tuần`, data: dv, type: 'bar', color: C.bsr, colors: dv.map(x => x == null || x >= 0 ? C.bsr + 'B3' : C.neg + 'B3'), ...U, dig: 1}], {yTitle: 'triệu thùng so TB 5 năm', digits: 1, unit: 'triệu thùng', xTicks: 9}); }
    else if (v === 'yoy') { const idx = new Map(src.map((r, i) => [r.date, i])); const yo = L.map(r => { const i = idx.get(r.date), j = i - 52; if (j < 0) return null; const gap = (Date.parse(r.date) - Date.parse(src[j].date)) / 864e5; return gap >= 357 && gap <= 371 ? +(r.value - src[j].value).toFixed(2) : null; });
      render(card, lbD, [{label: `${nm}: thay đổi so cùng kỳ năm trước`, data: yo, type: 'bar', color: C.ns, colors: yo.map(x => x == null || x >= 0 ? C.ns + 'B3' : C.neg + 'B3'), ...U, dig: 1}], {yTitle: 'triệu thùng so cùng kỳ', digits: 1, unit: 'triệu thùng', xTicks: 9}); }
    else if (v === 'chg') { const ch = (y, w) => { const a = by.get(y)?.[w], b = w ? by.get(y)?.[w - 1] : by.get(y - 1)?.[51]; return a != null && b != null ? a - b : null; };
      const wk = Array.from({length: 52}, (_, w) => w), cur = wk.map(w => ch(ly, w)), avg = wk.map(w => { const xs = [1, 2, 3, 4, 5].map(i => ch(ly - i, w)).filter(x => x != null); return xs.length >= 3 ? +(xs.reduce((s, x) => s + x, 0) / xs.length).toFixed(2) : null; });
      render(card, wk.map(w => 'Tuần ' + (w + 1)), [{label: `${ly}: thay đổi tuần`, data: cur.map(x => x == null ? null : +x.toFixed(2)), type: 'bar', color: C.bsr, colors: cur.map(x => x == null || x >= 0 ? C.bsr + 'B3' : C.neg + 'B3'), ...U, dig: 1},
        {label: `TB thay đổi cùng tuần ${ly - 5}–${ly - 1}`, data: avg, color: C.ink, w: 1.8, pr: 0, ...U, dig: 1}], {yTitle: 'triệu thùng/tuần', digits: 1, unit: 'triệu thùng', xCb: mCb, xTicks: 52}); }
    else {
      const base = [1, 2, 3, 4, 5].map(i => ly - i).filter(y => by.has(y)), wk = Array.from({length: 52}, (_, w) => w);
      const stat = w => { const xs = base.map(y => by.get(y)[w]).filter(x => x != null); return xs.length >= 3 ? {a: xs.reduce((s, x) => s + x, 0) / xs.length, lo: Math.min(...xs), hi: Math.max(...xs)} : null; };
      const st = wk.map(stat), cur = by.get(ly), prev = by.get(ly - 1) || [];
      const ds = [{label: 'min', data: st.map(s => s && s.lo), color: '#C9CFE8', w: 0, pr: 0, hideLegend: true, hideTip: true, table: false}, {label: `Vùng min–max ${base.length} năm (${base.at(-1)}–${base[0]})`, data: st.map(s => s && s.hi), color: '#C9CFE8', fill: 'rgba(120,130,190,.16)', fillTo: '-1', w: 0, pr: 0, hideTip: true, table: false},
        {label: `Trung bình ${base.length} năm`, data: st.map(s => s && +s.a.toFixed(2)), color: '#7A84A6', dash: [6, 4], w: 2, ...U}, {label: String(ly - 1), data: wk.map(w => prev[w] ?? null), color: C.ns, w: 2, ...U}, {label: String(ly), data: wk.map(w => cur[w] ?? null), color: C.bsr, w: 3, ...U}];
      render(card, wk.map(w => 'Tuần ' + (w + 1)), ds, {yTitle: 'triệu thùng', digits: 1, unit: 'triệu thùng', xCb: mCb, xTicks: 52});
    }
    const b5 = base5(ly, wkOf(last.date)), prevW = src.at(-2), ya = src.at(-53);
    setSub(card, `triệu thùng, tuần · ${vnd(last.date)}: ${nm.toLowerCase()} Mỹ ${nf(last.value)}${b5 ? `, ${last.value >= b5 ? 'cao hơn' : 'thấp hơn'} TB 5 năm cùng tuần ${nf(Math.abs(last.value / b5 - 1) * 100, 1)}%` : ''}${prevW ? ` · tuần qua ${last.value - prevW.value >= 0 ? '+' : ''}${nf(last.value - prevW.value)}` : ''}${ya ? ` · so cùng kỳ ${last.value - ya.value >= 0 ? '+' : ''}${nf(last.value - ya.value)}` : ''}`);
  }
  cards.push({refresh: paint}); paint();
}

/* ================= 05 HIỆU QUẢ BSR ================= */
const qDays = q => { const y = +q.slice(0, 4), n = +q[5], m0 = (n - 1) * 3; return Math.round((Date.UTC(y, m0 + 3, 1) - Date.UTC(y, m0, 1)) / 864e5); };
function chartMargin() {
  const b = FIN?.data?.BSR; if (!b || !FIN.periods) return;
  const P_ = FIN.periods, idx = new Map(P_.map((p, i) => [p, i]));
  const card = mkCard('chRfMargin', {title: 'Biên lợi nhuận gộp BSR và crack spread', h: 340, badge: 'BCTC hợp nhất',
    note: 'Biên gộp = lãi gộp ÷ doanh thu theo BCTC hợp nhất từng quý; không phải GRM.',
    src: 'BCTC hợp nhất BSR theo quý (VNDirect finfo, chụp ' + FIN.captured + ') · ' + link('https://bsr.com.vn/bao-cao-tai-chinh', 'BSR · báo cáo tài chính') + ' · crack: KNOC Opinet, EIA'});
  const ctl = controls(card, [{g: 'v', label: '', def: 'cmp', opts: [['cmp', 'So với crack thị trường'], ['margin', 'Biên lợi nhuận gộp'], ['gross', 'Lãi gộp tuyệt đối'], ['lag', 'Kiểm định độ trễ 0–2 quý']]}], () => paint());
  const qFull = (recs, f) => { const m = agg(recs, f, 'q'); [...m].forEach(([k, a]) => { const y = +k.slice(0, 4), q = +k[5], qs = `${y}-${String((q - 1) * 3 + 1).padStart(2, '0')}-10`, qe = `${y}-${String(q * 3).padStart(2, '0')}-20`; if (a.n < 45 || a.first > qs || a.last < qe) m.delete(k); }); return m; };
  const crU = qFull(usCracks(), r => r.c321), crS = qFull(sgRecs(), r => r.gasoil_crack);
  function paint() {
    const v = ctl.get('v'), qs = P_.filter(p => p.slice(0, 4) >= state.from), key = p => p.slice(0, 4) + 'Q' + p[5];
    const mg = qs.map(p => { const i = idx.get(p); return b.revenue[i] ? b.gross[i] / b.revenue[i] * 100 : null; }), gr = qs.map(p => b.gross[idx.get(p)]);
    const lb = qs.map(p => LB.q(key(p)));
    let ds, o = {digits: 1};
    if (v === 'lag') {  // tương quan Pearson biên gộp quý t với crack quý t − L; chỉ để kiểm định, không chọn độ trễ theo r cao nhất
      const keyOf = p => p.slice(0, 4) + 'Q' + p[5], prevQ = (k, n) => { let y = +k.slice(0, 4), q = +k[5] - n; while (q < 1) { q += 4; y--; } return y + 'Q' + q; };
      const corr = (cr, L) => { const xs = [], ys = []; P_.forEach((p, i) => { const m = b.revenue[i] ? b.gross[i] / b.revenue[i] * 100 : null, c = cr.get(prevQ(keyOf(p), L))?.v; if (m != null && c != null) { xs.push(c); ys.push(m); } });
        const n = xs.length; if (n < 8) return {r: null, n}; const mx = xs.reduce((a, x) => a + x, 0) / n, my = ys.reduce((a, x) => a + x, 0) / n;
        const cv = xs.reduce((a, x, j) => a + (x - mx) * (ys[j] - my), 0), sx = Math.sqrt(xs.reduce((a, x) => a + (x - mx) ** 2, 0)), sy = Math.sqrt(ys.reduce((a, y) => a + (y - my) ** 2, 0)); return {r: +(cv / sx / sy).toFixed(2), n}; };
      const L3 = [0, 1, 2], rs = L3.map(L => corr(crS, L)), ru = L3.map(L => corr(crU, L));
      render(card, L3.map(L => `Trễ ${L} quý`), [{label: 'Crack diesel Singapore', data: rs.map(x => x.r), type: 'bar', color: C.diesel, unit: '', dig: 2}, {label: 'Crack 3-2-1 Mỹ', data: ru.map(x => x.r), type: 'bar', color: C.gas, unit: '', dig: 2}], {yTitle: 'hệ số tương quan r', digits: 2, ymin: -1, noSkip: true});
      setSub(card, `Tương quan Pearson giữa biên gộp quý t và crack bình quân quý t − L, toàn bộ quý có đủ số (Singapore n = ${rs.map(x => x.n).join('/')}, Mỹ n = ${ru.map(x => x.n).join('/')}) · chỉ để kiểm định, không chọn độ trễ theo r lớn nhất; tương quan không phải quan hệ nhân quả`);
      return;
    }
    if (v === 'gross') { ds = [{label: 'Lãi gộp (tỷ đồng)', data: gr, type: 'bar', color: C.bsr, colors: gr.map(x => x >= 0 ? C.bsr + 'B3' : C.neg + 'B3'), unit: 'tỷ đồng', dig: 0}]; o = {yTitle: 'tỷ đồng', digits: 0}; }
    else if (v === 'margin') { ds = [{label: 'Biên lợi nhuận gộp (%)', data: mg, type: 'bar', color: C.bsr, colors: mg.map(x => x >= 0 ? C.bsr + 'B3' : C.neg + 'B3'), unit: '%'}]; o = {yTitle: '%', digits: 1}; }
    else { ds = [{label: 'Biên lợi nhuận gộp (%)', data: mg, type: 'bar', color: C.bsr, colors: mg.map(x => x >= 0 ? C.bsr + 'B3' : C.neg + 'B3'), unit: '%'},
      {label: 'Crack 3-2-1 Mỹ (USD/thùng)', data: qs.map(p => crU.get(key(p))?.v ?? null), color: C.gas, axis: 'y2', unit: 'USD/thùng', pr: 3},
      {label: 'Crack diesel Singapore (USD/thùng)', data: qs.map(p => crS.get(key(p))?.v ?? null), color: C.diesel, axis: 'y2', unit: 'USD/thùng', pr: 3}]; o = {yTitle: 'Biên gộp (%)', y2Title: 'Crack (USD/thùng)', digits: 1, y2d: 0}; }
    render(card, lb, ds, o);
    const li = idx.get(P_.at(-1)), pi = li - 4;
    setSub(card, `${LB.q(key(P_.at(-1)))}: biên gộp ${nf(b.gross[li] / b.revenue[li] * 100)}% (lãi gộp ${nf(b.gross[li], 0)} tỷ đồng) so với ${nf(b.gross[pi] / b.revenue[pi] * 100)}% cùng kỳ ${LB.q(key(P_.at(-5)))}`);
  }
  cards.push({refresh: paint}); paint();
}
function chartInventory() {
  const b = FIN?.data?.BSR; if (!b || !FIN.periods) return;
  const P_ = FIN.periods, idx = new Map(P_.map((p, i) => [p, i])), key = p => p.slice(0, 4) + 'Q' + p[5];
  const card = mkCard('chRfInvBsr', {title: 'Hàng tồn kho BSR và số ngày tồn kho', h: 320, badge: 'BCTC hợp nhất',
    note: 'Tồn kho thuần trên bảng cân đối; số ngày tồn kho (DIO) = (tồn kho đầu quý + cuối quý) ÷ 2 ÷ giá vốn quý × số ngày của quý. Cơ cấu theo thuyết minh: hàng mua đang đi đường, nguyên liệu, công cụ – phụ tùng, dở dang, thành phẩm (giá gốc) và dự phòng giảm giá; BCTC không tách riêng dầu thô, không quy đổi giá trị tồn kho ra số thùng.',
    src: 'WiData: BCTC hợp nhất BSR theo quý (chụp ' + FIN.captured + '), ' + link(R.bsr_inventory_breakdown?.source_url || 'https://bsr.com.vn/bao-cao-tai-chinh', 'thuyết minh hàng tồn kho') + ' · Brent: ' + link('https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=RBRTE&f=D', 'EIA') + ' bình quân quý'});
  const IB = new Map((R.bsr_inventory_breakdown?.records || []).map(r => [r.period, r]));
  const ctl = controls(card, [{g: 'v', label: '', def: 'val', opts: [['val', 'Giá trị tồn kho'], ...(IB.size ? [['mix', 'Cơ cấu tồn kho']] : []), ['days', 'Số ngày tồn kho'], ['oil', 'So với giá Brent']]}], () => paint());
  const brent = agg(SD.brent?.records || [], r => r.value, 'q');
  function paint() {
    const v = ctl.get('v'), qs = P_.filter(p => p.slice(0, 4) >= state.from), lb = qs.map(p => LB.q(key(p)));
    const inv = qs.map(p => b.inventory[idx.get(p)]), days = qs.map(p => { const i = idx.get(p); return i > 0 && b.cogs[i] ? (b.inventory[i] + b.inventory[i - 1]) / 2 / b.cogs[i] * qDays(key(p)) : null; });
    const br = qs.map(p => brent.get(key(p))?.v ?? null);
    let ds, o;
    if (v === 'val') { ds = [{label: 'Tồn kho thuần (tỷ đồng)', data: inv, type: 'bar', color: C.crude, unit: 'tỷ đồng', dig: 0}]; o = {yTitle: 'tỷ đồng', digits: 0, zero: true}; }
    else if (v === 'mix') { const qk = qs.filter(p => IB.has(key(p))), g = f => qk.map(p => { const r = IB.get(key(p)); return f(r); });
      const parts = [['in_transit', 'Hàng mua đang đi đường', C.crude], ['materials', 'Nguyên liệu, vật liệu', C.bsr], ['tools_spares', 'Công cụ, phụ tùng', '#AAB3D6'], ['wip', 'Dở dang', C.gas], ['finished', 'Thành phẩm', C.diesel], ['other', 'Hàng hóa, khác', C.other]];
      const sets = parts.map(([f, n, c]) => ({label: n, data: g(r => r[f]), type: 'bar', color: c, colors: qk.map(() => c + 'CC'), unit: 'tỷ đồng', dig: 0}));
      sets.push({label: 'Dự phòng giảm giá', data: g(r => -r.provision), type: 'bar', color: C.neg, colors: qk.map(() => C.neg + 'CC'), unit: 'tỷ đồng', dig: 0});
      render(card, qk.map(p => LB.q(key(p))), sets, {yTitle: 'tỷ đồng, giá gốc', digits: 0, stacked: true});
      const lr = IB.get(key(qk.at(-1)));
      setSub(card, `${LB.q(lr.period)}: giá gốc ${nf(lr.gross_total, 0)} tỷ đồng, trong đó hàng đi đường ${nf(lr.in_transit, 0)}, nguyên liệu ${nf(lr.materials, 0)}, dở dang ${nf(lr.wip, 0)}, thành phẩm ${nf(lr.finished, 0)} · dự phòng ${nf(lr.provision, 0)} · có thuyết minh từ ${LB.q(IB.keys().next().value)}`);
      return; }
    else if (v === 'days') { ds = [{label: 'Số ngày tồn kho', data: days, color: C.ink, unit: 'ngày', dig: 0, pr: 3}]; o = {yTitle: 'ngày', digits: 0}; }
    else { ds = [{label: 'Tồn kho thuần (tỷ đồng)', data: inv, type: 'bar', color: C.crude, unit: 'tỷ đồng', dig: 0}, {label: 'Brent bình quân quý (USD/thùng)', data: br, color: C.gas, axis: 'y2', unit: 'USD/thùng', dig: 1, pr: 3}]; o = {yTitle: 'tỷ đồng', y2Title: 'USD/thùng', digits: 0, zero: true}; }
    render(card, lb, ds, o);
    const li = P_.at(-1), i = idx.get(li);
    setSub(card, `${LB.q(key(li))}: tồn kho thuần ${nf(b.inventory[i], 0)} tỷ đồng · ${nf((b.inventory[i] + b.inventory[i - 1]) / 2 / b.cogs[i] * qDays(key(li)), 0)} ngày giá vốn`);
  }
  cards.push({refresh: paint}); paint();
}


function chartProduct() {
  // 08/12/2026 (4.12): thêm các kỳ BCTC có bảng doanh thu, giá vốn theo sản phẩm (năm 2021, 2022; 6 tháng 2022, 2023) và chế độ cơ cấu qua các kỳ.
  // Kỳ dài khác nhau (năm, 6 tháng, 9 tháng lũy kế): không trừ nhau để suy ra quý; 9T2026 theo báo chí trích BCTC.
  const D_ = R.refinery_product_profitability, SEG = R.bsr_product_segments?.periods || []; if (!D_ && !SEG.length) return;
  const NM = {diesel: 'Diesel', ron95: 'Xăng RON 95', ron92: 'Xăng RON 92', jet: 'Jet A-1', jetk: 'Jet A-1K', lpg: 'LPG', pp: 'Polypropylene', fo: 'Dầu FO', e5: 'Xăng E5', rest: 'Còn lại'};
  const col = {diesel: C.diesel, ron95: C.gas, ron92: '#D3BD6B', jet: C.jet, jetk: '#8DB1EE', lpg: '#7C5CBF', pp: '#C2410C', fo: '#6E8CA0', e5: '#9BBF6A', rest: C.other};
  const PER = SEG.map(p => { const items = Object.entries(p.products).map(([id, x]) => ({id, name: NM[id] || id, revenue: x.revenue, gp: x.revenue - x.cogs, gm: (x.revenue - x.cogs) / x.revenue * 100}));
    const listed = items.reduce((a, x) => a + x.revenue, 0); items.push({id: 'rest', name: 'Còn lại (dịch vụ, khác)', revenue: p.total_gross_revenue - listed, gp: null, gm: null});
    return {k: p.period, label: p.label, total: p.total_gross_revenue, items, src: link(p.source_url_revenue, p.doc), press: false}; });
  if (D_) { const items = D_.products.map(p => ({id: p.id, name: p.id === 'ron92' ? 'Xăng E5 RON 92' : NM[p.id] || p.name, revenue: p.revenue, gm: p.gross_margin_pct, gp: p.gross_profit ?? (p.gross_margin_pct != null ? p.revenue * p.gross_margin_pct / 100 : null)}));
    const listed = items.reduce((a, x) => a + x.revenue, 0); items.push({id: 'rest', name: 'Còn lại (LPG, PP, khác)', revenue: D_.total_revenue - listed, gp: null, gm: null});
    PER.push({k: D_.period, label: '9 tháng 2026', total: D_.total_revenue, items, src: link(D_.source_url, D_.source), press: true}); }
  const card = mkCard('chRfProduct', {title: 'Doanh thu và biên lợi nhuận gộp theo sản phẩm BSR', h: 330, badge: 'Nhiều kỳ',
    note: 'Năm 2021, 2022 và 6 tháng 2022, 2023: thuyết minh doanh thu, giá vốn theo sản phẩm trong BCTC hợp nhất BSR (lãi gộp sản phẩm = doanh thu − giá vốn cùng dòng; chưa phân bổ dự phòng tồn kho, chi phí dừng máy). 9T2026: báo chí trích BCTC quý 3/2026, chưa đối chiếu PDF; xăng RON 92 kỳ này là E5 RON 92. Từ BCTC 2023 chưa tìm thấy bảng theo sản phẩm. Các kỳ dài khác nhau nên chỉ so tỷ trọng, biên; không suy ra số quý.',
    src: [...new Set(PER.map(p => p.src))].join(' · ') + ' · tỷ trọng, lãi gộp, biên tự tính'});
  const ctl = controls(card, [{g: 'k', label: 'Kỳ', def: PER.at(-1).k, opts: PER.map(p => [p.k, p.label])},
    {g: 'v', label: '', def: 'rev', opts: [['rev', 'Doanh thu'], ['share', 'Tỷ trọng doanh thu'], ['gp', 'Lãi gộp'], ['gm', 'Biên gộp sản phẩm'], ['mix', 'Cơ cấu qua các kỳ']]}], () => paint());
  function paint() {
    const v = ctl.get('v');
    if (v === 'mix') {
      const ids = ['diesel', 'ron95', 'ron92', 'e5', 'jet', 'jetk', 'lpg', 'pp', 'fo', 'rest'].filter(id => PER.some(p => p.items.some(x => x.id === id)));
      const ds = ids.map(id => ({label: NM[id], data: PER.map(p => { const x = p.items.find(i => i.id === id); return x ? +(x.revenue / p.total * 100).toFixed(1) : null; }), type: 'bar', color: col[id], colors: PER.map(() => col[id] + 'D9'), unit: '%', dig: 1}));
      render(card, PER.map(p => p.label + (p.press ? '*' : '')), ds, {digits: 1, zero: true, noSkip: true, stacked: true, yMax: 100, yTitle: '% tổng doanh thu bán hàng'});
      setSub(card, 'Tỷ trọng doanh thu theo sản phẩm qua các kỳ có công bố · (*) 9T2026: LPG, PP nằm trong "Còn lại"'); return;
    }
    const P0 = PER.find(p => p.k === ctl.get('k')), it = P0.items, lb = it.map(p => p.name), cl = it.map(p => (col[p.id] || C.other) + 'E6');
    const set = (label, f, unit, dig) => [{label, data: it.map(f), type: 'bar', color: C.bsr, colors: cl, unit, dig}];
    let ds, o = {digits: 0, zero: true, noSkip: true};
    if (v === 'rev') { ds = set(`Doanh thu ${P0.label} (tỷ đồng)`, p => p.revenue, 'tỷ đồng', 0); o.yTitle = 'tỷ đồng'; }
    else if (v === 'share') { ds = set('Tỷ trọng doanh thu (%)', p => p.revenue / P0.total * 100, '%', 1); o = {digits: 1, zero: true, noSkip: true, yTitle: '% doanh thu'}; }
    else if (v === 'gp') { ds = set(`Lãi gộp (tỷ đồng${P0.press ? '; diesel, Jet ước' : ''})`, p => p.gp, 'tỷ đồng', 0); o.yTitle = 'tỷ đồng'; }
    else { ds = set('Biên lợi nhuận gộp (%)', p => p.gm, '%', 1); o = {digits: 1, noSkip: true, yTitle: '%'}; }
    render(card, lb, ds, o);
    const d = it.find(x => x.id === 'diesel');
    setSub(card, `${P0.label}${P0.press ? ' (báo chí trích BCTC)' : ' (BCTC hợp nhất)'} · tổng doanh thu ${nf(P0.total, 0)} tỷ đồng · diesel ${nf(d.revenue / P0.total * 100, 1)}% doanh thu, biên ${nf(d.gm, 1)}%`);
  }
  paint();
}

/* ================= KPI, ghi chú dữ liệu ================= */
function kpis() {
  const S_ = el('section', 'grid kpis rf-kpis'); S_.id = 'rf-kpis'; S_.dataset.ofAdded = 'rf-kpis'; const t = [];
  const cu = P?.customs?.series;
  if (cu?.imp_crude_q) { const ms = Object.keys(cu.imp_crude_q).sort(), m = ms.at(-1), p = prevYear(m), v = cu.imp_crude_q[m] / 1000, vp = cu.imp_crude_q[p] / 1000; t.push(['Nhập khẩu dầu thô', nf(v, 0), 'nghìn tấn', `${LB.m(m)}${vp ? ` · ${v >= vp ? '+' : ''}${nf((v / vp - 1) * 100, 0)}% cùng kỳ` : ''}`]); }
  const dq = R.refinery_master?.refineries?.[0]; const cons = dq?.operations.find(x => x.metric === 'consumption_mt' && x.period === '2025');
  if (cons) t.push(['Tiêu thụ BSR', nf(cons.value, 2), 'triệu tấn', 'năm 2025 · BCTN BSR']);
  const sg = sgRecs().at(-1); if (sg) { const yr = sgRecs().filter(r => r.date <= `${+sg.date.slice(0, 4) - 1}${sg.date.slice(4)}`).at(-1); t.push(['Crack diesel Singapore', nf(sg.gasoil_crack, 1), 'USD/thùng', `${vnd(sg.date).slice(0, 5)}${yr ? ` · ${sg.gasoil_crack >= yr.gasoil_crack ? '+' : ''}${nf(sg.gasoil_crack - yr.gasoil_crack, 1)} so cùng kỳ` : ''}`]); }
  const b = FIN?.data?.BSR; if (b) { const P_ = FIN.periods, i = P_.length - 1; t.push(['Biên gộp BSR', nf(b.gross[i] / b.revenue[i] * 100, 1), '%', `${LB.q(P_[i].slice(0, 4) + 'Q' + P_[i][5])} · cùng kỳ ${nf(b.gross[i - 4] / b.revenue[i - 4] * 100, 1)}%`]); }
  S_.innerHTML = t.map(([k, v, u, s]) => `<div class="rf-kpi"><span>${k}</span><b>${v}<small>${u}</small></b><em>${s}</em></div>`).join('');
  stage.append(S_); S_.prepend(rangeBar());
}
function gaps() {
  const g = el('aside', 'rf-gaps'); g.id = 'rf-gaps'; g.dataset.ofAdded = 'rf-gaps';
  g.innerHTML = `<b>Chưa dựng vì chưa có số liệu đã đối chiếu nguồn gốc</b><ul>
    <li>Cơ cấu nguyên liệu đầu vào BSR (dầu thô nội địa, nhập khẩu, nguyên liệu khác) và lượng dầu thô chế biến theo kỳ: chưa có bảng công bố đã đối chiếu.</li>
    <li>Brent – Dubai theo premium thực mua của BSR, NSRP; Oman/Murban bình quân tháng (Pink Sheet không có, chưa có nguồn miễn phí ổn định).</li>
    <li>Tỷ lệ vận hành BSR, Nghi Sơn theo tháng/quý; sản lượng theo sản phẩm (xăng, diesel, Jet, FO) theo tháng: Cục Thống kê chỉ công bố tổng "Xăng, dầu"; JODI không có số Việt Nam cho sản phẩm.</li>
    <li>Cơ cấu sản lượng (tấn) theo sản phẩm từng nhà máy; doanh thu theo sản phẩm BSR sau năm 2022 (chưa tìm thấy bảng trong BCTC 2023–2026 đã tra).</li>
    <li>Gián đoạn đột xuất, giai đoạn giảm công suất có nguồn; sản lượng tiêu thụ BSR theo quý.</li>
    <li>Weighted crack spread (chưa có trọng số sản lượng sản phẩm công bố); tồn kho sản phẩm Singapore, Nhật, Hàn theo tuần từ nguồn miễn phí chính thức.</li></ul>`;
  stage.append(g);
}

let built = false;
function build() {
  if (built) return; built = true; ensureStage();
  const safe = f => { try { f(); } catch (e) { console.error('[oil-refinery]', f.name, e); } };
  [kpis, chartImport, chartBrentDubai, assets, outageGantt, chartVnOutput, chartCrack, chartStock, chartProduct, chartMargin, chartInventory, gaps].forEach(safe);
  window.dispatchEvent(new Event('oil:refinery'));
}
// Bộ dựng chart dùng chung cho các module cùng trang (vd. app/gas-output.js)
window.RfKit = {el, nf, esc, link, vnd, C, PK, LB, agg, mkCard, controls, render, draw, setSub, ensureStage};
if (window.SectorBoot) SectorBoot.add(1590, build);
else if (document.readyState === 'complete') setTimeout(build, 1500); else window.addEventListener('load', () => setTimeout(build, 1500));
})();
