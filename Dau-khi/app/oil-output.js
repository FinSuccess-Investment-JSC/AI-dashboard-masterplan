/* Dầu khí › Thượng nguồn VN › 2.2 "Sản lượng khai thác dầu khí trong nước đang tăng hay giảm?" (04/12/2026, người dùng giao).
   Hai chart song song, dữ liệu từ data/oil-output.js (scripts/build_oil_output.py):
   · Theo năm (thẻ dau-khi-15, canvas #chVnOutputY): cột nhóm 2 trục Y từ 0 — dầu thô triệu tấn (trái), khí tỷ m³ (phải);
     nút Cả năm | Lũy kế cùng kỳ (11T của ba năm gần nhất, không dự phóng tháng còn lại), Dầu: Trong nước | Tổng khai thác.
   · Theo tháng (canvas #chVnOutputM, thẻ do monthlyCard() dựng, oil-frame.js gọi): cột dầu + đường khí, trục thời gian liên tục
     (tháng thiếu để trống, không nối đường), lọc 12M | 24M | 36M | 5Y | ALL (mặc định 24M), chế độ Sản lượng | YoY (%) | TTM.
   Màu cố định ở cả hai chart: dầu thô xanh tím, khí tự nhiên xanh teal. Không smoothing. */
(() => {
'use strict';
if (window.OilOutput) return;
const D = window.OIL_OUTPUT;
window.OilOutput = {monthlyCard: () => null, clusterCards: () => []};
if (!D || !window.Chart) return;
const OIL = '#2938A8', GAS = '#12A5A0';
const $ = (s, r = document) => r.querySelector(s);
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
const nf = (v, d = 2) => v == null || !isFinite(v) ? '—' : v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const pc = v => v == null || !isFinite(v) ? '—' : (v >= 0 ? '+' : '') + nf(v, 2) + '%';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const SRC = D.meta.sources, ST = D.meta.status_vi;
const dmy = iso => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };
const ym = m => `${m.slice(5)}/${m.slice(0, 4)}`;
const shift = (m, n) => { const t = +m.slice(0, 4) * 12 + (+m.slice(5) - 1) + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`; };
const MONTHS = []; for (let m = D.meta.first; m <= D.meta.last; m = shift(m, 1)) MONTHS.push(m);
const BY = new Map(D.monthly.map(r => [r[0], {oil: r[1], gas: r[2], st: r[3], src: r[4], flags: r[5] || []}]));
const get = (m, k) => BY.get(m)?.[k] ?? null;
// trục nice: 5 khoảng bằng nhau, bắt đầu từ 0 → lưới hai trục trùng nhau
const niceMax = v => { const raw = Math.max(v, 1e-9) * 1.1 / 5, mag = 10 ** Math.floor(Math.log10(raw)); const s = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= raw); return s * 5; };
const hexA = (h, a) => h + Math.round(a * 255).toString(16).padStart(2, '0');

function style() {
  if ($('#oo-style')) return; const st = el('style'); st.id = 'oo-style';
  st.textContent = `.oo-ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:2px 0 8px}
.oo-seg{display:inline-flex;border:1px solid #d5daea;border-radius:8px;overflow:hidden;background:#fff}
.oo-seg button{appearance:none;border:0;background:transparent;font:600 12px/1 Inter,system-ui,sans-serif;color:#46526e;padding:7px 11px;cursor:pointer;white-space:nowrap}
.oo-seg button+button{border-left:1px solid #e3e7f2}.oo-seg button:hover:not(:disabled){background:#eef1fb}
.oo-seg button.on,.oo-seg button.on:hover{background:#2938A8;color:#fff}.oo-seg button:disabled{opacity:.4;cursor:not-allowed}
.oo-seg button:focus-visible{outline:2px solid #2938A8;outline-offset:-2px}
.oo-tools{margin-left:auto;display:inline-flex;gap:6px}
.oo-tb{appearance:none;border:1px solid #d5daea;border-radius:8px;background:#fff;font:600 12px/1 Inter,system-ui,sans-serif;color:#46526e;padding:7px 11px;cursor:pointer}
.oo-tb:hover{background:#eef1fb}.oo-tb[aria-pressed=true],.oo-tb[aria-expanded=true]{background:#eef1fb;border-color:#2938A8;color:#2938A8}.oo-tb:focus-visible{outline:2px solid #2938A8}
.oo-custom{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin:0 0 8px;padding:8px 10px;border:1px solid #e3e7f2;border-radius:8px;background:#f8f9fd;font:600 12px Inter,system-ui,sans-serif;color:#46526e}
.oo-custom[hidden],.oo-table[hidden]{display:none}.oo-custom label{display:inline-flex;align-items:center;gap:8px}
.oo-table{max-height:340px;overflow:auto;border:1px solid #e3e7f2;border-radius:8px}
.oo-table table{width:100%;border-collapse:collapse;font:12.5px Inter,system-ui,sans-serif;color:#2d3652}
.oo-table th{position:sticky;top:0;background:#f1f3f9;text-align:right;font-weight:700;padding:7px 10px;white-space:nowrap}.oo-table th:first-child,.oo-table td:first-child{text-align:left}
.oo-table td{text-align:right;padding:6px 10px;border-top:1px solid #edf0f7;font-variant-numeric:tabular-nums}.oo-table td.st{text-align:left;color:#6b7691;white-space:nowrap}
.oo-leg{display:flex;gap:14px;flex-wrap:wrap;font:600 12px Inter,system-ui,sans-serif;color:#46526e;margin:6px 0 0}
.oo-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}.oo-leg i.l{height:3px;width:16px;border-radius:2px;vertical-align:3px}`;
  document.head.append(st);
}
const seg = (opts, cur, on) => { const g = el('div', 'oo-seg'); g.setAttribute('role', 'group');
  opts.forEach(([v, t, tip]) => { const b = el('button', v === cur ? 'on' : '', t); b.type = 'button'; b.dataset.v = v; b.setAttribute('aria-pressed', String(v === cur)); if (tip) b.title = tip;
    b.addEventListener('click', () => { if (b.disabled || b.classList.contains('on')) return; g.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); on(v); }); g.append(b); });
  return g; };
// Nút Bảng (đổi chart ↔ bảng số) và Tùy chỉnh (kiểu, trục) như các chart cũ của trang. tableHTML() trả <table>; panel = [[nhãn, lựa chọn, hiện tại, onChange]]
function addTools(card, ctl, tableHTML, panel) {
  const canvasBox = $('.ct-canvas', card), tb = el('div', 'oo-tools'), tbl = el('div', 'oo-table'), cus = el('div', 'oo-custom');
  const bT = el('button', 'oo-tb fs-hide-tool', 'Bảng'), bC = el('button', 'oo-tb', 'Tùy chỉnh');
  bT.type = bC.type = 'button'; bT.setAttribute('aria-pressed', 'false'); bC.setAttribute('aria-expanded', 'false'); tbl.hidden = cus.hidden = true;
  panel.forEach(([name, opts, cur, on]) => { const l = el('label', '', `<span>${name}</span>`); l.append(seg(opts, cur, on)); cus.append(l); });
  const refresh = () => { if (!tbl.hidden) tbl.innerHTML = tableHTML(); };
  bT.addEventListener('click', () => { const show = tbl.hidden; tbl.hidden = !show; canvasBox.hidden = show; bT.setAttribute('aria-pressed', String(show)); bT.textContent = show ? 'Biểu đồ' : 'Bảng'; refresh(); });
  bC.addEventListener('click', () => { cus.hidden = !cus.hidden; bC.setAttribute('aria-expanded', String(!cus.hidden)); });
  tb.append(bT, bC); ctl.append(tb); ctl.after(cus); canvasBox.after(tbl);
  return {refresh};
}
const legend = (oilName, gasName, gasLine) => `<div class="oo-leg"><span><i style="background:${OIL}"></i>${oilName}</span><span><i class="${gasLine ? 'l' : ''}" style="background:${GAS}"></i>${gasName}</span></div>`;
const baseOpts = () => ({responsive: true, maintainAspectRatio: false, interaction: {mode: 'index', intersect: false},
  plugins: {legend: {display: false}}, animation: {duration: 250}});
const tickFont = {size: 12}, tickColor = '#6B7392', gridColor = '#EEF0F6';

/* ---------- Chart năm ---------- */
const AN = D.annual, LASTM = D.meta.last, LASTN = +LASTM.slice(5), LASTY = +LASTM.slice(0, 4);
const ytd = (y, n) => { let o = 0, g = 0; for (let i = 1; i <= n; i++) { const m = `${y}-${String(i).padStart(2, '0')}`; const a = get(m, 'oil'), b = get(m, 'gas'); if (a == null || b == null) return null; o += a; g += b; } return {oil: o / 1000, gas: g / 1000}; };
const growth = (a, b) => a == null || b == null || !b ? null : (a / b - 1) * 100;
function annualRows(mode, oilMode) {
  if (mode === 'ytd') return [LASTY - 2, LASTY - 1, LASTY].map(y => { const v = ytd(y, LASTN), p = ytd(y - 1, LASTN), cur = y === LASTY;
    return {label: `${LASTN}T/${y}`, period: `${LASTN}T/${y}`, oil: v?.oil ?? null, gas: v?.gas ?? null, oilYoY: growth(v?.oil, p?.oil), gasYoY: growth(v?.gas, p?.gas), est: cur,
      status: cur ? `ước tính của Cục Thống kê (T${LASTN}/${y} là số ước tính)` : 'số công bố (nguồn thứ cấp, cần đối chiếu báo cáo gốc)', src: 'Cục Thống kê · tổng hợp từ chuỗi tháng', unit: 'triệu tấn'}; });
  const k = oilMode === 'total' ? 'oil_total' : 'oil_domestic';
  return AN.map((r, i) => { const p = AN[i - 1], odd = r.status !== 'reported';
    return {period: String(r.year), label: odd ? `${r.year} (${r.status === 'preliminary' ? 'sơ bộ' : 'ước tính'})` : String(r.year), tick: odd ? [String(r.year), r.status === 'preliminary' ? 'sơ bộ' : 'ước tính'] : null, oil: r[k], gas: r.gas, oilYoY: p ? growth(r[k], p[k]) : null, gasYoY: p ? growth(r.gas, p.gas) : null,
      est: odd, status: r.status_vi, src: r.source_name.split(';')[0] + (oilMode === 'total' && r.year === 2025 ? '; tổng dầu thô: Bộ Công Thương' : ''), unit: 'triệu tấn'}; });
}
function initAnnual() {
  const card = $('[data-block-id="dau-khi-15"]'); if (!card || card.dataset.oo) return; card.dataset.oo = '1';
  card.innerHTML = `<div class="chart-title">Sản lượng khai thác dầu khí trong nước theo năm</div><div class="chart-sub"></div><div class="oo-ctl"></div>
    <div class="ct-canvas" style="position:relative;height:300px"><canvas id="chVnOutputY" role="img" aria-label="Sản lượng khai thác dầu khí trong nước theo năm"></canvas></div><div class="oo-lg"></div><div class="pw-src"></div>`;
  const S = {mode: 'fy', oil: 'domestic'}, sub = $('.chart-sub', card), ctl = $('.oo-ctl', card), src = $('.pw-src', card), lg = $('.oo-lg', card);
  const oilSeg = seg([['domestic', 'Dầu: trong nước', 'Dầu mỏ thô khai thác trong nước'], ['total', 'Dầu: tổng khai thác', 'Gồm khai thác ở nước ngoài; chỉ có số theo năm']], S.oil, v => { S.oil = v; draw(); });
  const perSeg = seg([['fy', 'Cả năm'], ['ytd', 'Lũy kế cùng kỳ']], S.mode, v => { S.mode = v; draw(); });
  ctl.append(perSeg, oilSeg);
  const rowsRef = {rows: []};
  S.kind = 'bar'; S.fit = false; S.vals = true;
  const tools = addTools(card, ctl, () => `<table><thead><tr><th>Kỳ</th><th>Dầu thô (triệu tấn)</th><th>So cùng kỳ</th><th>Khí (tỷ m³)</th><th>So cùng kỳ</th><th>Trạng thái</th></tr></thead><tbody>${rowsRef.rows.map(r =>
    `<tr><td>${esc(r.label)}</td><td>${nf(r.oil, 3)}</td><td>${pc(r.oilYoY)}</td><td>${nf(r.gas, 3)}</td><td>${pc(r.gasYoY)}</td><td class="st">${esc(r.status)}</td></tr>`).join('')}</tbody></table>`,
    [['Kiểu', [['bar', 'Cột'], ['line', 'Đường']], 'bar', v => { S.kind = v; draw(); }], ['Trục', [['zero', 'Từ 0'], ['fit', 'Vừa dữ liệu']], 'zero', v => { S.fit = v === 'fit'; draw(); }],
     ['Số liệu', [['on', 'Hiện'], ['off', 'Ẩn']], 'on', v => { S.vals = v === 'on'; chart.update(); }]]);
  const chart = new Chart($('canvas', card), {type: 'bar', data: {labels: [], datasets: [
      {label: 'Dầu thô (triệu tấn)', data: [], yAxisID: 'y', backgroundColor: OIL, borderColor: OIL, borderWidth: 1, borderRadius: 3, categoryPercentage: .72, barPercentage: .92},
      {label: 'Khí tự nhiên (tỷ m³)', data: [], yAxisID: 'y2', backgroundColor: GAS, borderColor: GAS, borderWidth: 1, borderRadius: 3, categoryPercentage: .72, barPercentage: .92}]},
    options: {...baseOpts(), layout: {padding: {top: 18}},
      plugins: {legend: {display: false}, tooltip: {callbacks: {
        title: items => { const r = rowsRef.rows[items[0].dataIndex]; return r ? `${r.period} · ${r.status}` : ''; },
        label: c => { const r = rowsRef.rows[c.dataIndex], gas = c.datasetIndex === 1; const v = c.parsed.y, y = gas ? r.gasYoY : r.oilYoY;
          return ` ${gas ? 'Khí tự nhiên' : S.oil === 'total' && S.mode === 'fy' ? 'Dầu thô (tổng khai thác)' : 'Dầu thô (trong nước)'}: ${nf(v, 2)} ${gas ? 'tỷ m³' : 'triệu tấn'} · so cùng kỳ năm trước: ${pc(y)}`; },
        footer: items => { const r = rowsRef.rows[items[0].dataIndex]; return r ? 'Nguồn: ' + r.src : ''; }}}},
      scales: {x: {grid: {display: false}, ticks: {color: '#1F2A5C', font: {size: 12.5, weight: 600}}},
        y: {position: 'left', beginAtZero: true, min: 0, grid: {color: gridColor}, ticks: {color: OIL, font: tickFont, callback: v => nf(v, v % 1 ? 1 : 0)}, title: {display: true, text: 'Dầu thô (triệu tấn)', color: OIL, font: {size: 12, weight: 600}}},
        y2: {position: 'right', beginAtZero: true, min: 0, grid: {display: false}, ticks: {color: GAS, font: tickFont, callback: v => nf(v, v % 1 ? 1 : 0)}, title: {display: true, text: 'Khí tự nhiên (tỷ m³)', color: GAS, font: {size: 12, weight: 600}}}}},
    plugins: [{id: 'ooValues', afterDatasetsDraw(ch) { if (!S.vals) return; const {ctx} = ch; ctx.save(); ctx.font = '600 11.5px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ch.data.datasets.forEach((ds, i) => { const meta = ch.getDatasetMeta(i); if (meta.hidden) return; meta.data.forEach((b, j) => { const v = ds.data[j]; if (v == null) return; ctx.fillStyle = i ? '#0E7F7B' : '#1D2678'; ctx.fillText(nf(v, 2), b.x, b.y - 3); }); }); ctx.restore(); }}]});
  function draw() {
    const rows = annualRows(S.mode, S.oil); rowsRef.rows = rows;
    oilSeg.querySelectorAll('button').forEach(b => { b.disabled = S.mode === 'ytd' && b.dataset.v === 'total'; b.title = b.disabled ? 'Tổng khai thác chỉ có số theo năm, không có chuỗi tháng' : b.title; });
    if (S.mode === 'ytd' && S.oil === 'total') { S.oil = 'domestic'; oilSeg.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.v === 'domestic'); b.setAttribute('aria-pressed', String(b.dataset.v === 'domestic')); }); }
    chart.data.labels = rows.map(r => r.tick || r.label);
    const [o, g] = chart.data.datasets, line = S.kind === 'line'; o.data = rows.map(r => r.oil); g.data = rows.map(r => r.gas);
    [o, g].forEach(ds => { ds.type = line ? 'line' : 'bar'; ds.borderWidth = line ? 2.6 : 1; ds.pointRadius = line ? 4 : 0; ds.pointHoverRadius = 5; ds.tension = 0; ds.fill = false; });
    o.borderColor = OIL; g.borderColor = GAS;
    o.backgroundColor = line ? OIL : rows.map(r => r.est ? hexA(OIL, .6) : OIL); g.backgroundColor = line ? GAS : rows.map(r => r.est ? hexA(GAS, .6) : GAS);
    const mo = Math.max(...rows.map(r => r.oil ?? 0)), mg = Math.max(...rows.map(r => r.gas ?? 0)), sc = chart.options.scales;
    sc.y.beginAtZero = sc.y2.beginAtZero = !S.fit; sc.y.min = sc.y2.min = S.fit ? undefined : 0; sc.y.max = S.fit ? undefined : niceMax(mo); sc.y2.max = S.fit ? undefined : niceMax(mg);
    sc.y.ticks.stepSize = S.fit ? undefined : sc.y.max / 5; sc.y2.ticks.stepSize = S.fit ? undefined : sc.y2.max / 5;  // 5 khoảng đều ở cả hai trục
    sc.y.title.text = 'Dầu thô (triệu tấn)'; sc.y2.title.text = 'Khí tự nhiên (tỷ m³)';
    chart.update(); tools.refresh();
    const total = S.oil === 'total' && S.mode === 'fy';
    sub.textContent = S.mode === 'fy' ? `dầu thô${total ? ' tổng khai thác' : ''}: triệu tấn (trái) · khí: tỷ m³ (phải) · cột nhạt: số sơ bộ hoặc ước tính`
      : `lũy kế T1–T${LASTN}, so cùng kỳ ba năm · dầu thô: triệu tấn (trái) · khí: tỷ m³ (phải) · T${LASTN}/${LASTY} là ước tính, không dự phóng cả năm`;
    lg.innerHTML = legend(`Dầu thô${total ? ' (tổng khai thác)' : ' (trong nước)'}`, 'Khí tự nhiên', false);
    if (S.mode === 'fy') {
      const u = {}; AN.forEach(r => { (u[r.source_url] = u[r.source_url] || {name: r.source_name, years: []}).years.push(r.year); });
      src.innerHTML = 'Nguồn: Cục Thống kê (NSO): ' + Object.entries(u).map(([url, v]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(v.name.split(';')[0])}</a> (${v.years.length > 1 ? v.years[0] + '–' + v.years.at(-1) : v.years[0]})`).join(' · ') + '; tổng dầu thô 2025: Bộ Công Thương';
    } else src.innerHTML = `Nguồn: Cục Thống kê (NSO), tổng hợp từ chuỗi tháng · ${esc(SRC.dkt.name)} (từ ${ym('2023-11')}) và ${esc(SRC.wi.name)} (đến ${ym('2023-10')}); nguồn thứ cấp, cần đối chiếu báo cáo gốc`;
  }
  draw();
}

/* ---------- Chart tháng ---------- */
function monthlyCard(host) {
  if (!host || $('#chVnOutputM')) return null;
  const card = el('div', 'card of-wide'); card.dataset.ofAdded = 'chVnOutputM';
  card.innerHTML = `<div class="chart-title">Sản lượng khai thác dầu thô và khí tự nhiên Việt Nam theo tháng</div><div class="chart-sub"></div><div class="oo-ctl"></div>
    <div class="ct-canvas" style="position:relative;height:300px"><canvas id="chVnOutputM" role="img" aria-label="Sản lượng khai thác dầu thô và khí tự nhiên Việt Nam theo tháng"></canvas></div><div class="oo-lg"></div><div class="pw-src"></div>`;
  host.append(card);
  const S = {range: '24M', mode: 'val'}, sub = $('.chart-sub', card), ctl = $('.oo-ctl', card), lg = $('.oo-lg', card), src = $('.pw-src', card);
  const N = {'12M': 12, '24M': 24, '36M': 36, '5Y': 60, ALL: Infinity};
  ctl.append(seg(Object.keys(N).map(k => [k, k]), S.range, v => { S.range = v; draw(); }), seg([['val', 'Sản lượng'], ['yoy', 'So cùng kỳ (%)', 'So với cùng tháng năm trước'], ['ttm', 'TTM', 'Tổng 12 tháng gần nhất, chỉ tính khi đủ 12 tháng']], S.mode, v => { S.mode = v; draw(); }));
  const yoyOf = (m, k) => { const a = get(m, k), b = get(shift(m, -12), k); return a == null || b == null || !b ? null : (a / b - 1) * 100; };
  const ttmOf = (m, k) => { let s = 0; for (let i = 0; i < 12; i++) { const v = get(shift(m, -i), k); if (v == null) return null; s += v; } return s; };
  const view = {ms: []};
  const lab = m => `${m.slice(5)}/${m.slice(2, 4)}`;
  S.kind = 'bar'; S.fit = false;
  const tools = addTools(card, ctl, () => `<table><thead><tr><th>Tháng</th><th>Dầu thô (nghìn tấn)</th><th>So cùng kỳ</th><th>Khí (triệu m³)</th><th>So cùng kỳ</th><th>Trạng thái</th></tr></thead><tbody>${[...view.ms].reverse().map(m => {
      const r = BY.get(m), has = r && r.oil != null; return `<tr><td>${ym(m)}</td><td>${has ? nf(r.oil, 2) : '—'}</td><td>${pc(yoyOf(m, 'oil'))}</td><td>${has ? nf(r.gas, 2) : '—'}</td><td>${pc(yoyOf(m, 'gas'))}</td><td class="st">${has ? esc(ST[r.st] || r.st) + (r.flags.includes('dup_prev') ? ' · khí trùng tháng trước' : '') : 'chưa có số'}</td></tr>`; }).join('')}</tbody></table>`,
    [['Kiểu dầu thô', [['bar', 'Cột'], ['line', 'Đường']], 'bar', v => { S.kind = v; draw(); }], ['Trục', [['zero', 'Từ 0'], ['fit', 'Vừa dữ liệu']], 'zero', v => { S.fit = v === 'fit'; draw(); }]]);
  const chart = new Chart($('canvas', card), {type: 'bar', data: {labels: [], datasets: [
      {type: 'bar', label: 'Dầu thô (nghìn tấn)', data: [], yAxisID: 'y', backgroundColor: hexA(OIL, .5), borderColor: hexA(OIL, .5), borderWidth: 0, borderRadius: 2, categoryPercentage: .9, barPercentage: .86, order: 2},
      {type: 'line', label: 'Khí tự nhiên (triệu m³)', data: [], yAxisID: 'y2', borderColor: GAS, backgroundColor: GAS, borderWidth: 2.8, pointRadius: 0, pointHoverRadius: 4, tension: 0, spanGaps: false, order: 1}]},
    options: {...baseOpts(), plugins: {legend: {display: false}, tooltip: {callbacks: {
        title: items => { const m = view.ms[items[0].dataIndex], r = BY.get(m); return r && r.oil != null ? `${ym(m)} · ${ST[r.st] || r.st}` : `${ym(m)} · chưa có số`; },
        label: c => { const m = view.ms[c.dataIndex], k = c.datasetIndex ? 'gas' : 'oil', name = k === 'oil' ? 'Dầu thô' : 'Khí tự nhiên', unit = k === 'oil' ? 'nghìn tấn' : 'triệu m³', v = c.parsed.y;
          if (v == null) return ` ${name}: chưa có số`;
          if (S.mode === 'yoy') return ` ${name}: ${pc(v)} so cùng tháng năm trước (${nf(get(m, k), 2)} ${unit})`;
          if (S.mode === 'ttm') return ` ${name} TTM: ${nf(v, 0)} ${unit} · so cùng kỳ: ${pc(((a, b) => a == null || b == null ? null : (a / b - 1) * 100)(v, ttmOf(shift(m, -12), k)))}`;
          return ` ${name}: ${nf(v, 2)} ${unit} · so cùng kỳ ${pc(yoyOf(m, k))}`; },
        footer: items => { const m = view.ms[items[0].dataIndex], r = BY.get(m); if (!r || r.oil == null) return ''; const out = ['Nguồn: ' + (SRC[r.src]?.name || r.src)]; if (r.flags.includes('dup_prev')) out.push('Khí trùng giá trị tháng trước: cần đối chiếu báo cáo gốc'); return out; }}}},
      scales: {x: {grid: {display: false}, ticks: {color: tickColor, font: tickFont, maxRotation: 0, autoSkip: true, maxTicksLimit: 12}},
        y: {position: 'left', grid: {color: ctx => S.mode === 'yoy' && ctx.tick.value === 0 ? '#8A93A8' : gridColor}, ticks: {color: OIL, font: tickFont}, title: {display: true, text: '', color: OIL, font: {size: 12, weight: 600}}},
        y2: {position: 'right', grid: {display: false}, ticks: {color: GAS, font: tickFont}, title: {display: true, text: '', color: GAS, font: {size: 12, weight: 600}}}}}});
  function draw() {
    const n = N[S.range], all = MONTHS, ms = n >= all.length ? all : all.slice(-n); view.ms = ms;
    const ser = k => ms.map(m => S.mode === 'yoy' ? yoyOf(m, k) : S.mode === 'ttm' ? ttmOf(m, k) : get(m, k));
    const o = ser('oil'), g = ser('gas'), [d0, d1] = chart.data.datasets;
    chart.data.labels = ms.map(lab); d0.data = o; d1.data = g; d1.pointRadius = ms.length <= 36 ? 3 : 0;
    d0.label = S.mode === 'yoy' ? 'Dầu thô (%)' : 'Dầu thô (nghìn tấn)'; d1.label = S.mode === 'yoy' ? 'Khí tự nhiên (%)' : 'Khí tự nhiên (triệu m³)';
    const ln = S.kind === 'line'; d0.type = S.kind; d0.borderWidth = ln ? 2.6 : 0; d0.pointRadius = ln && ms.length <= 36 ? 3 : 0; d0.tension = 0; d0.spanGaps = false;
    d0.borderColor = ln ? OIL : hexA(OIL, .5); d0.backgroundColor = ln ? OIL : hexA(OIL, .5);
    const sc = chart.options.scales;
    if (S.mode === 'yoy') {  // một trục % chung, 0 ở giữa
      const mx = Math.max(5, ...o.concat(g).filter(v => v != null).map(Math.abs)), step = niceMax(mx) / 5;
      d1.yAxisID = 'y'; sc.y.min = -niceMax(mx); sc.y.max = niceMax(mx); sc.y.beginAtZero = false; sc.y.ticks.stepSize = step; sc.y.ticks.callback = v => nf(v, 0) + '%'; sc.y.ticks.color = '#6B7392';
      sc.y.title.text = 'So cùng tháng năm trước (%)'; sc.y.title.color = '#6B7392'; sc.y2.display = false;
    } else {  // hai trục đều từ 0, lưới trùng nhau
      d1.yAxisID = 'y2'; sc.y2.display = true; sc.y.beginAtZero = sc.y2.beginAtZero = !S.fit; sc.y.min = sc.y2.min = S.fit ? undefined : 0; delete sc.y.ticks.stepSize;
      sc.y.max = S.fit ? undefined : niceMax(Math.max(...o.filter(v => v != null), 0)); sc.y2.max = S.fit ? undefined : niceMax(Math.max(...g.filter(v => v != null), 0));
      sc.y.ticks.stepSize = S.fit ? undefined : sc.y.max / 5; sc.y2.ticks.stepSize = S.fit ? undefined : sc.y2.max / 5;
      sc.y.ticks.callback = v => nf(v, 0); sc.y2.ticks.callback = v => nf(v, 0); sc.y.ticks.color = OIL;
      const tt = S.mode === 'ttm' ? ' · TTM' : '';
      sc.y.title.text = 'Dầu thô (nghìn tấn)' + tt; sc.y.title.color = OIL; sc.y2.title.text = 'Khí tự nhiên (triệu m³)' + tt;
    }
    chart.update(); tools.refresh();
    const kd = S.kind === 'line' ? 'đường' : 'cột';
    sub.textContent = S.mode === 'yoy' ? `so cùng tháng năm trước, % · dầu thô: ${kd} · khí: đường · ${ym(D.meta.last)} là ước tính`
      : `${S.mode === 'ttm' ? 'tổng 12 tháng (TTM) · ' : ''}dầu thô: ${kd}, nghìn tấn (trái) · khí: đường, triệu m³ (phải) · ${ym(D.meta.last)} là ước tính`;
    lg.innerHTML = legend('Dầu thô (cột)', 'Khí tự nhiên (đường)', true);
    src.innerHTML = `Nguồn: Cục Thống kê (NSO), tổng hợp qua <a href="${esc(SRC.dkt.url)}" target="_blank" rel="noopener">Dữ Liệu Kinh Tế</a> (${ym('2023-11')}–${ym(D.meta.last)}, cập nhật ${dmy(SRC.dkt.publication_date)}) và WiData (${ym(D.meta.first)}–${ym('2023-10')}) · nguồn thứ cấp, cần đối chiếu báo cáo gốc`;
  }
  draw();
  return card;
}

/* ---------- Cụm 1.3 / 1.4 (08/12/2026, prompt IV.1): dầu và khí tách hai thẻ, mỗi thẻ Tháng | Quý | Năm | YTD | TTM | Mùa vụ, Sản lượng | YoY ----------
   Một thẻ một đơn vị. Tháng, quý, YTD, TTM, mùa vụ tính từ chuỗi tháng NSO (dầu thô khai thác trong nước; khí thiên nhiên dạng khí);
   Năm lấy bảng niên giám NSO 2014–2025 (dầu: trong nước hoặc tổng gồm nước ngoài, hai phạm vi không cộng/không nối với nhau).
   Quý, YTD, TTM chỉ tính khi đủ tháng; không nội suy. Cột nhạt = có tháng ước tính hoặc năm sơ bộ/ước tính. */
const shortYm = m => `${m.slice(5)}/${m.slice(2, 4)}`;
function clusterCards(host) {
  if (!host || $('#up-oil')) return [];
  const mk = (kind) => {
    const oil = kind === 'oil', C = oil ? OIL : GAS, k = oil ? 'oil' : 'gas';
    const U = {small: oil ? 'nghìn tấn' : 'triệu m³', big: oil ? 'triệu tấn' : 'tỷ m³'}, NAME = oil ? 'Dầu thô' : 'Khí tự nhiên';
    const card = el('div', 'card'); card.id = 'up-' + kind; card.dataset.ofAdded = card.id;
    card.innerHTML = `<div class="chart-title">${oil ? 'Sản lượng khai thác dầu thô' : 'Sản lượng khai thác khí tự nhiên'}</div><div class="chart-sub"></div><div class="oo-ctl"></div>
      <div class="ct-canvas" style="position:relative;height:300px"><canvas id="chUp${oil ? 'Oil' : 'Gas'}" role="img" aria-label="${oil ? 'Sản lượng khai thác dầu thô Việt Nam' : 'Sản lượng khai thác khí tự nhiên Việt Nam'}"></canvas></div><div class="oo-lg"></div><div class="pg-note oo-note" style="font-size:12px;color:#6b7691;margin-top:6px"></div><div class="pw-src"></div>`;
    host.append(card);
    const S = {per: 'm', met: 'val', range: '5Y', scope: 'dom', fit: false};
    const sub = $('.chart-sub', card), ctl = $('.oo-ctl', card), lg = $('.oo-lg', card), note = $('.oo-note', card), src = $('.pw-src', card);
    const perSeg = seg([['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm'], ['ytd', 'YTD', 'Lũy kế từ đầu năm đến tháng mới nhất, so cùng kỳ các năm'], ['ttm', 'TTM', 'Tổng 12 tháng gần nhất'], ['season', 'Mùa vụ', 'Mỗi năm một đường theo tháng']], S.per, v => { S.per = v; draw(); });
    const metSeg = seg([['val', 'Sản lượng'], ['yoy', 'YoY (%)', 'So cùng kỳ năm trước']], S.met, v => { S.met = v; draw(); });
    const rngSeg = seg([['3Y', '3Y'], ['5Y', '5Y'], ['10Y', '10Y'], ['ALL', 'ALL']], S.range, v => { S.range = v; draw(); });
    const scSeg = oil ? seg([['dom', 'Trong nước'], ['tot', 'Tổng, gồm nước ngoài', 'Chỉ có số theo năm (niên giám)']], S.scope, v => { S.scope = v; draw(); }) : null;
    ctl.append(perSeg, metSeg, rngSeg); if (scSeg) ctl.append(scSeg);
    const view = {rows: []};
    const tools = addTools(card, ctl, () => `<table><thead><tr><th>Kỳ</th><th>${NAME} (${view.unit || ''})</th><th>So cùng kỳ</th><th>Trạng thái</th></tr></thead><tbody>${[...view.rows].reverse().filter(r => r.v != null || r.y != null).map(r =>
      `<tr><td>${esc(r.p)}</td><td>${nf(r.v, view.big ? 3 : 1)}</td><td>${pc(r.y)}</td><td class="st">${esc(r.st || '')}</td></tr>`).join('')}</tbody></table>`,
      [['Trục', [['zero', 'Từ 0'], ['fit', 'Vừa dữ liệu']], 'zero', v => { S.fit = v === 'fit'; draw(); }]]);
    const g = (m) => get(m, k), est = m => (BY.get(m)?.st || 'reported') !== 'reported';
    const sumM = (ms) => { let s = 0, e = false; for (const m of ms) { const v = g(m); if (v == null) return null; s += v; e = e || est(m); } return {v: s, e}; };
    const gr = (a, b) => a == null || b == null || !b ? null : (a / b - 1) * 100;
    function rows() {
      const N = {'3Y': 3, '5Y': 5, '10Y': 10, ALL: 99}[S.range];
      if (S.per === 'm') { const out = MONTHS.map(m => { const v = g(m); return {p: ym(m), l: shortYm(m), v, y: gr(v, g(shift(m, -12))), e: v != null && est(m), st: v == null ? 'chưa có số' : ST[BY.get(m).st] || BY.get(m).st, s: SRC[BY.get(m)?.src]?.name}; }); return out.slice(-N * 12); }
      if (S.per === 'ttm') { const out = MONTHS.map(m => { const a = sumM(Array.from({length: 12}, (_, i) => shift(m, -i))), b = sumM(Array.from({length: 12}, (_, i) => shift(m, -12 - i)));
        return {p: `12 tháng đến ${ym(m)}`, l: shortYm(m), v: a ? a.v / 1000 : null, y: gr(a?.v, b?.v), e: !!a?.e, st: a ? (a.e ? 'gồm tháng ước tính' : 'số công bố') : 'chưa đủ 12 tháng', s: 'tổng 12 tháng của chuỗi tháng NSO'}; }).slice(11); return out.slice(-N * 12); }
      if (S.per === 'q') { const qs = []; for (let y = +D.meta.first.slice(0, 4); y <= LASTY; y++) for (let n = 1; n <= 4; n++) { const ms = [1, 2, 3].map(i => `${y}-${String((n - 1) * 3 + i).padStart(2, '0')}`); if (ms[0] < D.meta.first || ms[2] > D.meta.last) continue;
          const a = sumM(ms), b = sumM(ms.map(m => shift(m, -12))); qs.push({p: `Q${n}/${y}`, l: `Q${n}/${String(y).slice(2)}`, v: a?.v ?? null, y: gr(a?.v, b?.v), e: !!a?.e, st: a ? (a.e ? 'gồm tháng ước tính' : 'số công bố') : 'thiếu tháng', s: 'tổng 3 tháng của chuỗi tháng NSO'}); }
        return qs.slice(-N * 4); }
      if (S.per === 'ytd') { const out = []; for (let y = +D.meta.first.slice(0, 4) + 1; y <= LASTY; y++) { const ms = Array.from({length: LASTN}, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`), a = sumM(ms), b = sumM(ms.map(m => shift(m, -12)));
          out.push({p: `${LASTN}T/${y}`, l: `${LASTN}T/${y}`, v: a ? a.v / 1000 : null, y: gr(a?.v, b?.v), e: !!a?.e, st: a ? (a.e ? `T${LASTN}/${y} là ước tính` : 'số công bố') : 'thiếu tháng', s: 'lũy kế chuỗi tháng NSO'}); } return out; }
      if (S.per === 'y') { const key = oil ? (S.scope === 'tot' ? 'oil_total' : 'oil_domestic') : 'gas';
        return AN.map((r, i) => ({p: String(r.year), l: r.status === 'reported' ? String(r.year) : [String(r.year), r.status === 'preliminary' ? 'sơ bộ' : 'ước tính'], v: r[key], y: i ? gr(r[key], AN[i - 1][key]) : null, e: r.status !== 'reported', st: r.status_vi, s: r.source_name.split(';')[0] + (key === 'oil_total' && r.year === 2025 ? '; tổng dầu thô: Bộ Công Thương' : ''), u: r.source_url})); }
      return [];
    }
    const chart = new Chart($('canvas', card), {type: 'bar', data: {labels: [], datasets: [
        {type: 'bar', label: NAME, data: [], yAxisID: 'y', backgroundColor: C, borderColor: C, borderWidth: 0, borderRadius: 2, categoryPercentage: .86, barPercentage: .9, order: 2},
        {type: 'line', label: 'YoY (%)', data: [], yAxisID: 'y2', borderColor: '#C2410C', backgroundColor: '#C2410C', borderWidth: 1.8, pointRadius: 0, pointHoverRadius: 4, tension: 0, spanGaps: false, order: 1}]},
      options: {...baseOpts(), animation: false, plugins: {legend: {display: false}, tooltip: {filter: i => i.parsed.y != null || i.datasetIndex === 0, callbacks: {
          title: items => { const r = view.rows[items[0].dataIndex]; return r ? `${r.p} · ${r.st}` : ''; },
          label: c => { if (S.per === 'season') return c.parsed.y == null ? null : ` ${c.dataset.label}: ${nf(c.parsed.y, 1)} ${U.small}`;
            const r = view.rows[c.dataIndex]; if (c.datasetIndex === 1) return r.y == null ? null : ` So cùng kỳ: ${pc(r.y)}`;
            if (S.met === 'yoy') return r.y == null ? ` ${NAME}: chưa đủ kỳ so sánh` : ` ${NAME}: ${pc(r.y)} so cùng kỳ (${nf(r.v, view.big ? 2 : 1)} ${view.unit})`;
            return r.v == null ? ` ${NAME}: chưa có số` : ` ${NAME}: ${nf(r.v, view.big ? 2 : 1)} ${view.unit}`; },
          footer: items => { if (S.per === 'season') return 'Nguồn: Cục Thống kê (NSO), chuỗi tháng'; const r = view.rows[items[0].dataIndex]; return r?.s ? 'Nguồn: ' + r.s : ''; }}}},
        scales: {x: {grid: {display: false}, ticks: {color: tickColor, font: tickFont, maxRotation: 0, autoSkip: true, maxTicksLimit: 12}},
          y: {position: 'left', grid: {color: ctx => S.met === 'yoy' && ctx.tick.value === 0 ? '#8A93A8' : gridColor}, ticks: {color: tickColor, font: tickFont}, title: {display: true, text: '', color: C, font: {size: 12, weight: 600}}},
          y2: {position: 'right', grid: {display: false}, ticks: {color: '#C2410C', font: tickFont, callback: v => nf(v, 0) + '%'}, title: {display: true, text: 'YoY (%)', color: '#C2410C', font: {size: 12, weight: 600}}}}}});
    const YEARC = ['#C8CCD6', '#AEB4C6', '#8F97AF', '#6B7392', '#4A5172'];
    function draw() {
      const season = S.per === 'season';
      rngSeg.style.display = ['m', 'q', 'ttm'].includes(S.per) ? '' : 'none';
      if (scSeg) scSeg.style.display = S.per === 'y' ? '' : 'none';
      metSeg.querySelectorAll('button').forEach(b => { b.disabled = season && b.dataset.v === 'yoy'; });
      const met = season ? 'val' : S.met, sc = chart.options.scales, ds = chart.data.datasets;
      view.big = ['y', 'ytd', 'ttm'].includes(S.per); view.unit = view.big ? U.big : U.small;
      if (season) {
        const yrs = [...new Set(MONTHS.map(m => +m.slice(0, 4)))].slice(-6);
        chart.data.labels = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
        ds.length = 0; yrs.forEach((y, i) => { const cur = i === yrs.length - 1, col = cur ? C : YEARC[Math.max(0, YEARC.length - (yrs.length - 1 - i))];
          ds.push({type: 'line', label: String(y), data: Array.from({length: 12}, (_, j) => g(`${y}-${String(j + 1).padStart(2, '0')}`)), yAxisID: 'y', borderColor: col, backgroundColor: col, borderWidth: cur ? 3 : 1.6, pointRadius: cur ? 3 : 0, pointHoverRadius: 4, tension: 0, spanGaps: false}); });
        view.rows = []; sc.y2.display = false; sc.y.min = S.fit ? undefined : 0; sc.y.max = undefined; sc.y.ticks.callback = v => nf(v, 0); sc.y.title.text = `${NAME} (${U.small})`; sc.y.title.color = C;
        chart.update();
        sub.textContent = `${U.small}/tháng · mỗi đường một năm, năm ${yrs.at(-1)} đậm · ${ym(D.meta.last)} là ước tính`;
        lg.innerHTML = `<div class="oo-leg">${yrs.map((y, i) => `<span><i class="l" style="background:${ds[i].borderColor}"></i>${y}</span>`).join('')}</div>`;
      } else {
        if (ds.length !== 2 || ds[0].type !== 'bar') { ds.length = 0; ds.push({type: 'bar', label: NAME, data: [], yAxisID: 'y', backgroundColor: C, borderWidth: 0, borderRadius: 2, categoryPercentage: .86, barPercentage: .9, order: 2},
          {type: 'line', label: 'YoY (%)', data: [], yAxisID: 'y2', borderColor: '#C2410C', backgroundColor: '#C2410C', borderWidth: 1.8, pointRadius: 0, pointHoverRadius: 4, tension: 0, spanGaps: false, order: 1}); }
        const rs = rows(); view.rows = rs; chart.data.labels = rs.map(r => r.l);
        const bar = ds[0], line = ds[1];
        if (met === 'yoy') {
          bar.data = rs.map(r => r.y); bar.backgroundColor = rs.map(r => (r.y ?? 0) >= 0 ? hexA(C, r.e ? .55 : 1) : hexA('#B4535B', r.e ? .55 : 1)); line.data = rs.map(() => null); line.hidden = true; sc.y2.display = false;
          const mx = Math.max(5, ...rs.map(r => Math.abs(r.y ?? 0))); sc.y.min = -niceMax(mx); sc.y.max = niceMax(mx); sc.y.ticks.stepSize = niceMax(mx) / 5; sc.y.ticks.callback = v => nf(v, 0) + '%'; sc.y.title.text = 'So cùng kỳ năm trước (%)'; sc.y.title.color = '#6B7392';
        } else {
          bar.data = rs.map(r => r.v); bar.backgroundColor = rs.map(r => r.e ? hexA(C, .5) : C); line.data = rs.map(r => r.y); line.hidden = false; line.pointRadius = rs.length <= 24 ? 3 : 0; sc.y2.display = true;
          delete sc.y.ticks.stepSize; sc.y.min = S.fit ? undefined : 0; sc.y.max = undefined; sc.y.ticks.callback = v => nf(v, view.big && v % 1 ? 1 : 0); sc.y.title.text = `${NAME} (${view.unit}${S.per === 'ttm' ? ', 12 tháng' : ''})`; sc.y.title.color = C;
          const ys = rs.map(r => r.y).filter(v => v != null), m2 = Math.max(5, ...ys.map(Math.abs)); sc.y2.min = -niceMax(m2); sc.y2.max = niceMax(m2);
        }
        chart.update();
        const P = {m: 'theo tháng', q: 'theo quý (tổng 3 tháng)', y: 'theo năm (niên giám)', ytd: `lũy kế T1–T${LASTN} các năm`, ttm: 'tổng 12 tháng gần nhất'}[S.per];
        const sc2 = S.per === 'y' && oil ? (S.scope === 'tot' ? ' · tổng khai thác, gồm ở nước ngoài' : ' · khai thác trong nước') : oil ? ' · khai thác trong nước' : '';
        sub.textContent = met === 'yoy' ? `so cùng kỳ năm trước, % · ${P}${sc2} · cột nhạt: có số ước tính/sơ bộ` : `${view.unit} · ${P}${sc2} · cột: sản lượng, đường: YoY (trục phải) · cột nhạt: có số ước tính/sơ bộ`;
        lg.innerHTML = met === 'yoy' ? '' : `<div class="oo-leg"><span><i style="background:${C}"></i>${NAME} (cột)</span><span><i class="l" style="background:#C2410C"></i>YoY (đường, trục phải)</span></div>`;
      }
      tools.refresh();
      note.textContent = S.per === 'y'
        ? `Bảng năm của niên giám và tổng 12 tháng của chuỗi tháng lệch nhau (khác lần công bố, phạm vi); không điều chỉnh để ép khớp.${oil ? ' Dầu "tổng" gồm khai thác ở nước ngoài của Petrovietnam, không cộng với dầu trong nước.' : ' Khí khai thác tại mỏ, khác lượng khí thương phẩm PV GAS giao cho khách hàng (xem Khí & LNG).'}`
        : `Chuỗi tháng NSO qua nguồn thứ cấp (Dữ Liệu Kinh Tế, WiData), cần đối chiếu báo cáo gốc; trước 2020 dao động tháng lớn. Quý, YTD, TTM chỉ tính khi đủ tháng.${oil ? ' Dầu thô khai thác trong nước, không gồm khai thác ở nước ngoài.' : ' Khí khai thác tại mỏ, khác khí thương phẩm PV GAS.'}`;
      if (S.per === 'y') { const u = {}; AN.forEach(r => { (u[r.source_url] = u[r.source_url] || {name: r.source_name.split(';')[0], years: []}).years.push(r.year); });
        src.innerHTML = 'Nguồn: Cục Thống kê (NSO): ' + Object.entries(u).map(([url, v]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(v.name)}</a> (${v.years.length > 1 ? v.years[0] + '–' + v.years.at(-1) : v.years[0]})`).join(' · ') + (oil && S.scope === 'tot' ? '; tổng dầu thô 2025: Bộ Công Thương' : '');
      } else src.innerHTML = `Nguồn: Cục Thống kê (NSO), qua <a href="${esc(SRC.dkt.url)}" target="_blank" rel="noopener">Dữ Liệu Kinh Tế</a> (${ym('2023-11')}–${ym(D.meta.last)}) và WiData (${ym(D.meta.first)}–${ym('2023-10')}) · cập nhật ${dmy(SRC.dkt.publication_date)}`;
    }
    draw();
    return card;
  };
  return [mk('oil'), mk('gas')];
}

style();
window.OilOutput = {monthlyCard, initAnnual, clusterCards, data: D};
initAnnual();
// Ô KPI "Khai thác dầu thô" (hero Thượng nguồn): lũy kế T1–Tn của chuỗi tháng NSO, so cùng kỳ năm trước; chỉ ghi đè khi đủ tháng cả hai năm.
(() => {
  const tile = $('#kpi-vn-crude'); if (!tile) return;
  const sum = y => { let o = 0; for (let i = 1; i <= LASTN; i++) { const a = get(`${y}-${String(i).padStart(2, '0')}`, 'oil'); if (a == null) return null; o += a; } return o; };
  const cur = sum(LASTY), prev = sum(LASTY - 1); if (cur == null) return;
  const g = prev ? growth(cur, prev) : null, est = BY.get(LASTM)?.st !== 'reported';
  tile.querySelector('.label').textContent = `Khai thác dầu thô T1–T${LASTN}/${LASTY}`;
  tile.querySelector('.value').textContent = nf(cur / 1000, 2) + 'tr';
  const dl = tile.querySelector('.delta'); dl.textContent = g == null ? '—' : `${g >= 0 ? '▲' : '▼'} ${nf(Math.abs(g), 1)}% so cùng kỳ`; dl.className = 'delta ' + (g == null ? '' : g >= 0 ? 'd-good' : 'd-bad');
  const sub = tile.querySelector('.sub'); if (sub) sub.innerHTML = sub.innerHTML.replace(/, T\d+ ước tính$/, '') + (est ? `, T${LASTN} ước tính` : '');
})();
})();
