/* Dầu khí › Bức tranh ngành › 03 Khí & LNG › ĐẦU RA — nhu cầu khí & hiệu quả kinh doanh của PV GAS (04/12/2026).
   Dựng thẻ vào vùng chờ #rf-stage (cùng bộ dựng app/oil-refinery.js, window.RfKit); oil-frame.js (PICT 'gas') dời vào câu hỏi đánh số.
   Dữ liệu dùng lại, không tạo bản trùng: sản lượng điện khí từng nhà máy (POWER_CORP_OUTPUT, PGV + POW), bản tin PGV (GAS_SUPPLY),
   BCTC hợp nhất GAS theo quý (OIL_FIN), giá Brent/JKM (SECTOR_DAILY), FO Singapore (OIL_REFINERY, KNOC Opinet).
   Không nội suy, không dự báo. Chart thiếu dữ liệu đã kiểm chứng không dựng (xem #go-gaps). */
(() => {
'use strict';
const K = window.RfKit; if (!K || !document.querySelector('#chCurve')) return;
const {el, nf, esc, link, vnd, C, LB, PK, agg, mkCard, controls, render, draw, setSub, ensureStage} = K;
const SD = window.SECTOR_DAILY?.sources || {}, FIN = window.OIL_FIN, PCO = window.POWER_CORP_OUTPUT, GS = window.GAS_SUPPLY, R = window.OIL_REFINERY || {};
const G = {dry: '#2938A8', lpg: '#A78BDA', lng: '#2BA5A8', cng: '#8A93A8', brent: '#1F2A5C', fo: '#B8962E', jkm: '#2BA5A8', up: '#2E8B6E', dn: '#C0504D'};
const gas = FIN?.data?.GAS, PER = FIN?.periods || [];
const qkey = p => p.slice(0, 4) + 'Q' + p[5];

/* ---------- sparkline ---------- */
function spark(vs, color) {
  const xs = vs.filter(v => v != null); if (xs.length < 3) return '';
  const lo = Math.min(...xs), hi = Math.max(...xs), W = 96, H = 26, n = vs.length;
  const pts = vs.map((v, i) => v == null ? null : [i / (n - 1) * W, H - 3 - (hi === lo ? .5 : (v - lo) / (hi - lo)) * (H - 6)]).filter(Boolean);
  return `<svg class="go-spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><polyline fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" points="${pts.map(p => p.map(x => x.toFixed(1)).join(',')).join(' ')}"/><circle cx="${pts.at(-1)[0].toFixed(1)}" cy="${pts.at(-1)[1].toFixed(1)}" r="2.4" fill="${color}"/></svg>`;
}
const kpiHtml = t => `<div class="rf-kpi go-kpi"><span>${t.k}</span><b>${t.v}<small>${t.u}</small></b><em>${t.s}</em>${t.sp || ''}</div>`;
const yoyTxt = (a, b) => a == null || !b ? '' : `${a >= b ? '▲ +' : '▼ '}${nf((a / b - 1) * 100, 1)}% YoY`;
function strip(id, tiles) { const s = el('section', 'grid kpis rf-kpis go-kpis'); s.id = id; s.dataset.ofAdded = id; s.innerHTML = tiles.map(kpiHtml).join(''); ensureStage().append(s); return s; }

/* ================= 3.4 NHU CẦU KHÍ ================= */
function demandKpis() {
  const yrs = [2021, 2022, 2023, 2024, 2025], dom = [7386, 7994, 7473, 6400, 5861], lng = [null, null, 85, 400, 539];  // cùng số trên chart Khí vào bờ & LNG (PV GAS)
  const tiles = [{k: 'Khí nội địa vào bờ (PV GAS)', v: nf(dom.at(-1) / 1000, 2), u: 'tỷ m³', s: `năm 2025 · ${yoyTxt(dom.at(-1), dom.at(-2))}`, sp: spark(dom, G.dry)},
    {k: 'LNG nhập khẩu qua kho Thị Vải', v: nf(lng.at(-1) / 1000, 2), u: 'tỷ m³', s: `năm 2025 · ${yoyTxt(lng.at(-1), lng.at(-2))}`, sp: spark(lng, G.lng)}];
  const comp = PCO?.companies; if (comp) {
    const ids = {PGV: ['phumy', 'baria'], POW: ['camau', 'nt1', 'nt2', 'nt34']}, tot = m => { if (Object.keys(ids).some(c => !comp[c].months.includes(m))) return null; let s = 0, n = 0; Object.entries(ids).forEach(([c, ps]) => ps.forEach(p => { const i = comp[c].months.indexOf(m); const v = i < 0 ? null : comp[c].output[p]?.[i]; if (v != null) { s += v; n++; } })); return n ? s : null; };
    const ms = comp.POW.months.filter(m => comp.PGV.months.includes(m)), last = ms.at(-1), prev = ms[ms.indexOf(last) - 12], s12 = ms.slice(-12).map(tot);
    tiles.push({k: 'Điện khí PGV + POW (6 nhà máy)', v: nf(tot(last), 0), u: 'triệu kWh', s: `${LB.m(last)} · ${yoyTxt(tot(last), prev ? tot(prev) : null) || 'chưa đủ kỳ so sánh'}`, sp: spark(s12, G.fo)});
  }
  tiles.push({k: 'Khí khô cấp cho khách hàng điện', v: '~70', u: '% sản lượng', s: 'bình quân 2019–2025 là 76% (FPTS); số tuyệt đối theo nhóm chưa có chuỗi công bố'});
  strip('go-kpi-demand', tiles);
}
const PLANTS = [  // công suất (MW) theo data/power-plants.json; Phú Mỹ = PM1 1.118 + PM2.1 477 + PM2.1 mở rộng 468 + PM4 477 (các tổ máy EVNGENCO3; PM1, PM4 cập nhật 11/12/2026 theo EVNGENCO3), chưa đối chiếu phạm vi số liệu PGV
  {id: 'phumy', c: 'PGV', n: 'Phú Mỹ', mw: 2540, col: '#1D2678'}, {id: 'baria', c: 'PGV', n: 'Bà Rịa', mw: 390, col: '#6171C5'},
  {id: 'nt1', c: 'POW', n: 'Nhơn Trạch 1', mw: 450, col: '#2BA5A8'}, {id: 'nt2', c: 'POW', n: 'Nhơn Trạch 2', mw: 750, col: '#B8962E'},
  {id: 'nt34', c: 'POW', n: 'Nhơn Trạch 3&4 (LNG)', mw: 1624, col: '#861C52'}, {id: 'camau', c: 'POW', n: 'Cà Mau 1&2', mw: 1500, col: '#8A93A8'}];
function chartPower() {
  const comp = PCO?.companies; if (!comp) return;
  const card = mkCard('chGoPower', {wide: true, title: 'Điện khí theo tháng: nhà máy nào đang tăng hoặc giảm nhu cầu khí', h: 360, badge: 'PGV + POW',
    note: 'Chỉ gồm 6 nhà máy PGV và POW. Hệ số huy động = sản lượng ÷ (công suất lắp đặt × giờ trong tháng); * là số ước tính.',
    src: 'PGV, POW · số liệu sản lượng điện từng nhà máy theo tháng (dashboard ngành Điện, cập nhật ' + vnd(PCO.as_of) + ') · YoY, hệ số huy động tự tính'});
  const ctl = controls(card, [{g: 'p', label: 'Nhà máy', def: 'all', opts: [['all', 'Tất cả'], ...PLANTS.map(p => [p.id, p.n.replace(' (LNG)', '')]), ['nt', 'Cụm Nhơn Trạch']]},
    {g: 'v', label: 'Chỉ tiêu', def: 'out', opts: [['out', 'Sản lượng điện'], ['yoy', 'Tăng trưởng YoY'], ['cf', 'Hệ số huy động']]}], () => paint());
  const est = new Set(comp.PGV.estimated || []);
  const val = (p, m) => { const c = comp[p.c], i = c.months.indexOf(m); const v = i < 0 ? null : c.output[p.id]?.[i]; return v ?? null; };
  const months = [...new Set([...comp.PGV.months, ...comp.POW.months])].sort(), days = m => new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
  function paint() {
    const sel = ctl.get('p'), v = ctl.get('v'), ps = sel === 'all' ? PLANTS : sel === 'nt' ? PLANTS.filter(p => p.id.startsWith('nt')) : PLANTS.filter(p => p.id === sel);
    const lb = months.map(m => LB.m(m) + (est.has(m) && ps.some(p => p.c === 'PGV') ? '*' : ''));
    const tot = m => { if (ps.some(p => !comp[p.c].months.includes(m))) return null;  /* một doanh nghiệp chưa công bố tháng này: không cộng thiếu */ let s = 0, n = 0; ps.forEach(p => { const x = val(p, m); if (x != null) { s += x; n++; } }); return n ? s : null; };
    const yoy = (f, m) => { const i = months.indexOf(m); const a = f(m), b = i >= 12 ? f(months[i - 12]) : null; return a != null && b ? +((a / b - 1) * 100).toFixed(1) : null; };
    const cf = (list, m) => { if (list.some(p => !comp[p.c].months.includes(m))) return null; let o = 0, c = 0; list.forEach(p => { const x = val(p, m); if (x != null) { o += x; c += p.mw * days(m) * 24 / 1000; } }); return c ? +(o / c * 100).toFixed(1) : null; };
    let ds, o;
    if (v === 'out') { ds = ps.map(p => ({label: p.n, data: months.map(m => val(p, m)), type: 'bar', color: p.col, unit: 'triệu kWh', dig: 1})); if (ps.length > 1) ds.push({label: 'Tổng', data: months.map(tot), color: '#1F2A5C', w: 2, pr: 0, unit: 'triệu kWh', dig: 0, hideLegend: false}); o = {stacked: true, zero: true, yTitle: 'triệu kWh', digits: 0}; }
    else if (v === 'yoy') { ds = ps.map(p => ({label: p.n + ' · YoY', data: months.map(m => yoy(mm => val(p, mm), m)), color: p.col, unit: '%', dig: 1, pr: 2})); if (ps.length > 1) ds.push({label: 'Tổng · YoY', data: months.map(m => yoy(tot, m)), color: '#1F2A5C', w: 3, unit: '%', dig: 1, pr: 2}); o = {yTitle: '% so cùng kỳ', digits: 1}; }
    else { ds = ps.map(p => ({label: p.n, data: months.map(m => cf([p], m)), color: p.col, unit: '%', dig: 1, pr: 2})); if (ps.length > 1) ds.push({label: 'Nhóm đang chọn', data: months.map(m => cf(ps, m)), color: '#1F2A5C', w: 3, unit: '%', dig: 1, pr: 2}); o = {yTitle: '% công suất lắp đặt', digits: 1}; }
    render(card, lb, ds, o);
    const last = months.filter(m => tot(m) != null).at(-1) || months.at(-1), li = months.indexOf(last), ts = tot(last), tp = li >= 12 ? tot(months[li - 12]) : null;
    setSub(card, `${LB.m(last).slice(1)}: ${nf(ts, 0)} triệu kWh${ts != null && tp ? ` (${ts >= tp ? '+' : ''}${nf((ts / tp - 1) * 100, 1)}% so cùng kỳ)` : ''} · ${sel === 'all' ? '6 nhà máy' : ps.map(p => p.n).join(', ')} · triệu kWh/tháng`);
  }
  paint();
}
function chartBalance() {
  const recs = GS?.records; if (!recs?.length) return;
  const by = new Map(); recs.slice().sort((a, b) => (a.publication_date || '') < (b.publication_date || '') ? -1 : 1).forEach(r => by.set(r.period, r));
  const ms = [...by.keys()].sort().filter(m => m >= '2020-01');
  const card = mkCard('chGoBalance', {title: 'Khí nội địa cấp cho khu vực Đông Nam Bộ và mức dùng của Phú Mỹ', h: 330, badge: 'Bản tin PGV',
    note: 'Chỉ vẽ các kỳ bản tin có số công bố, không nối qua kỳ thiếu.',
    src: link('https://www.genco3.com/', 'EVNGENCO3 (PGV) · bản tin nhà đầu tư') + ' · dữ liệu dashboard ngành Điện (cập nhật ' + vnd(GS.source_generated) + ')'});
  const sup = ms.map(m => by.get(m).domestic_gas_supply_point_mcmd ?? null), pm = ms.map(m => by.get(m).phumy_domestic_gas_consumption_mcmd ?? null);
  render(card, ms.map(m => LB.m(m)), [{label: 'Khả năng cấp khí nội địa (triệu m³/ngày)', data: sup, color: G.dry, pr: 4, w: 0, unit: 'triệu m³/ngày', dig: 1}, {label: 'Phú Mỹ dùng khí nội địa (triệu m³/ngày)', data: pm, color: G.fo, pr: 4, w: 0, unit: 'triệu m³/ngày', dig: 1}], {yTitle: 'triệu m³/ngày', zero: true, digits: 1, xTicks: 10});
  Chart.getChart(card.querySelector('canvas'))?.data.datasets.forEach(d => { d.showLine = false; });
  Chart.getChart(card.querySelector('canvas'))?.update();
  setSub(card, `triệu m³/ngày · ${sup.filter(x => x != null).length} kỳ có khả năng cấp, ${pm.filter(x => x != null).length} kỳ có mức dùng Phú Mỹ (từ 2020)`);
  const ev = (GS.events || []).filter(e => e.type === 'supply_restriction' && e.status === 'occurred').sort((a, b) => (a.date_occurred < b.date_occurred ? 1 : -1)).slice(0, 4);
  if (ev.length) { const d = el('div', 'go-events'); d.innerHTML = '<b>Hạn chế cấp khí do doanh nghiệp công bố</b>' + ev.map(e => `<div><i>${esc(e.date_occurred)}</i> ${esc(e.text.length > 190 ? e.text.slice(0, 187) + '…' : e.text)} ${link(e.source_url, '[PGV ' + esc(e.bulletin) + ']')}</div>`).join(''); card.querySelector('.rf-note').after(d); }
}

/* ================= 3.5 CƠ CẤU LỢI NHUẬN ================= */
function chartMix() {
  const rev = [31, 54, 12, 3], gp = [70, 22, 6, 1], names = ['Khí khô và vận chuyển khí', 'LPG', 'LNG', 'CNG'], cols = [G.dry, G.lpg, G.lng, G.cng];
  const card = mkCard('chGoMix', {title: 'Mảng nào tạo ra lợi nhuận cho GAS? Cơ cấu doanh thu và lợi nhuận gộp', h: 230, badge: 'Năm 2025',
    note: 'Số làm tròn nguyên % theo FPTS (18/11/2026), chưa đối chiếu BCTC.',
    src: link('https://file.fpts.com.vn/FileStore2/File/2026/11/18/GASBC_DGLDGIANGNT2_0743fdd2.pdf', 'FPTS · báo cáo GAS 18/11/2026, biểu đồ 2')});
  card.querySelector('.rf-ctl').remove();
  draw(card, {type: 'bar', data: {labels: ['Cơ cấu doanh thu', 'Cơ cấu lợi nhuận gộp'], datasets: names.map((n, i) => ({label: n, data: [rev[i], gp[i]], backgroundColor: cols[i], borderWidth: 1, borderColor: '#fff', barThickness: 56}))},
    options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: {duration: 320}, plugins: {legend: {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8, color: '#3B4256', font: {size: 12.5}}}, tooltip: {backgroundColor: '#1D2678', callbacks: {label: c => ` ${c.dataset.label}: ${c.parsed.x}%`}}},
      scales: {x: {stacked: true, max: 100, grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392', callback: v => v + '%'}}, y: {stacked: true, grid: {display: false}, ticks: {color: '#3B4256', font: {size: 13, weight: 600}}}}},
    plugins: [{id: 'goPct', afterDatasetsDraw(ch) { const c = ch.ctx; c.save(); c.font = '700 12.5px Inter,sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; ch.data.datasets.forEach((d, k) => ch.getDatasetMeta(k).data.forEach((b, i) => { const v = d.data[i], w = Math.abs(b.width); if (w > 26) c.fillText(v + '%', b.x - b.width / 2, b.y); })); c.restore(); }}]});
  card.querySelector('table').innerHTML = `<thead><tr><th>Mảng</th><th>Doanh thu</th><th>Lợi nhuận gộp</th></tr></thead><tbody>${names.map((n, i) => `<tr><td>${n}</td><td>${rev[i]}%</td><td>${gp[i]}%</td></tr>`).join('')}</tbody>`;
  setSub(card, 'tỷ trọng % · năm 2025 · khí khô chiếm 31% doanh thu nhưng 70% lợi nhuận gộp; LPG 54% doanh thu nhưng 22% lợi nhuận gộp');
}

/* ================= 3.6 GAS EARNINGS MONITOR ================= */
function earnKpis() {
  if (!gas) return;
  const li = PER.length - 1, iy = li - 4, from = PER.indexOf('2019Q1'), last = PER.at(-1);
  const sp = k => gas[k].slice(Math.max(from, li - 11), li + 1);
  const mg = (g, r) => r ? g / r * 100 : null;
  const T = (k, name, color) => ({k: name, v: nf(gas[k][li] / 1000, 2), u: 'nghìn tỷ đồng', s: `${LB.q(qkey(last))} · ${yoyTxt(gas[k][li], gas[k][iy])}`, sp: spark(sp(k), color)});
  strip('go-kpi-earn', [T('revenue', 'Doanh thu thuần', G.dry), T('gross', 'Lợi nhuận gộp', G.lng), T('npat', 'LNST hợp nhất', G.fo), T('npat_parent', 'LNST cổ đông công ty mẹ', G.brent),
    {k: 'Biên lợi nhuận gộp', v: nf(mg(gas.gross[li], gas.revenue[li]), 1), u: '%', s: `${LB.q(qkey(last))} · cùng kỳ ${nf(mg(gas.gross[iy], gas.revenue[iy]), 1)}%`, sp: spark(PER.slice(Math.max(from, li - 11), li + 1).map((p, i) => mg(gas.gross[PER.indexOf(p)], gas.revenue[PER.indexOf(p)])), G.up)}]);
}
const QS = () => PER.filter(p => p >= '2019Q1');
function chartResults() {
  if (!gas) return;
  const card = mkCard('chGoRes', {title: 'Kết quả kinh doanh GAS theo quý', h: 330, badge: 'BCTC hợp nhất',
    note: 'TTM = tổng 4 quý liên tiếp.',
    src: 'BCTC hợp nhất GAS theo quý (VNDirect finfo, chụp ' + FIN.captured + ') · ' + link('https://www.pvgas.com.vn/', 'PV GAS')});
  const ctl = controls(card, [{g: 'm', label: 'Chỉ tiêu', def: 'revenue', opts: [['revenue', 'Doanh thu thuần'], ['gross', 'Lợi nhuận gộp'], ['npat_parent', 'LNST cổ đông công ty mẹ']]}, {g: 'v', label: 'Dạng xem', def: 'abs', opts: [['abs', 'Giá trị'], ['yoy', 'Tăng trưởng YoY'], ['ttm', 'TTM 4 quý']]}], () => paint());
  const col = {revenue: G.dry, gross: G.lng, npat_parent: G.brent}, nm = {revenue: 'Doanh thu thuần', gross: 'Lợi nhuận gộp', npat_parent: 'LNST cổ đông công ty mẹ'};
  function paint() {
    const m = ctl.get('m'), v = ctl.get('v'), qs = QS(), arr = gas[m], at = p => arr[PER.indexOf(p)], idx = p => PER.indexOf(p);
    const f = p => v === 'abs' ? at(p) : v === 'yoy' ? (idx(p) >= 4 && arr[idx(p) - 4] > 0 ? +((at(p) / arr[idx(p) - 4] - 1) * 100).toFixed(1) : null) : (idx(p) >= 3 ? +arr.slice(idx(p) - 3, idx(p) + 1).reduce((s, x) => s + x, 0).toFixed(0) : null);
    const data = qs.map(f), unit = v === 'yoy' ? '%' : 'tỷ đồng';
    render(card, qs.map(p => LB.q(qkey(p))), [{label: nm[m] + (v === 'yoy' ? ' · YoY' : v === 'ttm' ? ' · TTM' : ''), data, type: 'bar', color: col[m], colors: data.map(x => x == null || x >= 0 ? col[m] + 'D9' : G.dn + 'D9'), unit, dig: v === 'yoy' ? 1 : 0}], {yTitle: unit, digits: 0, zero: true, xTicks: 12});
    const li = PER.length - 1; setSub(card, `${LB.q(qkey(PER[li])).slice(0)}: ${nf(arr[li], 0)} tỷ đồng · ${yoyTxt(arr[li], arr[li - 4])} · ${nm[m].toLowerCase()}, nghìn tỷ đồng/quý`);
  }
  paint();
}
function chartMargins() {
  if (!gas) return;
  const card = mkCard('chGoMargin', {title: 'Biên lợi nhuận GAS theo quý', h: 330, badge: 'BCTC hợp nhất',
    note: 'Biên gộp = lãi gộp ÷ doanh thu thuần; biên ròng = LNST hợp nhất ÷ doanh thu thuần.',
    src: 'BCTC hợp nhất GAS theo quý (VNDirect finfo, chụp ' + FIN.captured + ')'});
  const qs = QS(), mg = k => qs.map(p => { const i = PER.indexOf(p); return gas.revenue[i] ? +(gas[k][i] / gas.revenue[i] * 100).toFixed(2) : null; });
  card.querySelector('.rf-ctl').remove();
  render(card, qs.map(p => LB.q(qkey(p))), [{label: 'Biên lợi nhuận gộp (%)', data: mg('gross'), color: G.lng, unit: '%', dig: 1, pr: 3}, {label: 'Biên lợi nhuận ròng (%)', data: mg('npat'), color: G.brent, unit: '%', dig: 1, pr: 3}], {yTitle: '% doanh thu thuần', digits: 1, zero: true, xTicks: 12});
  const li = PER.length - 1; setSub(card, `${LB.q(qkey(PER[li]))}: biên gộp ${nf(gas.gross[li] / gas.revenue[li] * 100)}%, biên ròng ${nf(gas.npat[li] / gas.revenue[li] * 100)}%`);
}
// 08/12/2026 (prompt IV.3, 2.13): gộp kết quả kinh doanh và biên lợi nhuận GAS thành MỘT thẻ có bộ lọc; #chGoRes, #chGoMargin giữ nguyên, rời PICT vào mục ẩn.
function chartFin() {
  if (!gas) return;
  const card = mkCard('chGoFin', {title: 'Kết quả kinh doanh và biên lợi nhuận GAS theo quý', h: 340, badge: 'BCTC hợp nhất',
    note: 'TTM = tổng 4 quý liên tiếp; biên TTM = lãi gộp (LNST) 4 quý ÷ doanh thu thuần 4 quý. Biên gộp = lãi gộp ÷ doanh thu thuần; biên ròng = LNST hợp nhất ÷ doanh thu thuần. Ở chế độ tăng trưởng, biên lợi nhuận hiển thị chênh lệch điểm % so cùng quý. BCTC quý không tách doanh thu, lợi nhuận theo mảng (khí khô, LPG, LNG, vận chuyển) một cách nhất quán nên không vẽ phân khúc.',
    src: 'BCTC hợp nhất GAS theo quý (VNDirect finfo, chụp ' + FIN.captured + ') · ' + link('https://www.pvgas.com.vn/', 'PV GAS')});
  const M = {revenue: ['Doanh thu thuần', G.dry], gross: ['Lợi nhuận gộp', G.lng], npat_parent: ['LNST cổ đông công ty mẹ', G.brent], gm: ['Biên lợi nhuận gộp', G.up], nm: ['Biên lợi nhuận ròng', G.fo]};
  const ctl = controls(card, [{g: 'm', label: 'Chỉ tiêu', def: 'revenue', opts: Object.entries(M).map(([k, [n]]) => [k, n.replace('LNST cổ đông công ty mẹ', 'LNST cổ đông mẹ').replace('Biên lợi nhuận ', 'Biên ')])},
    {g: 'v', label: 'Dạng xem', def: 'abs', opts: [['abs', 'Theo quý'], ['ttm', 'TTM 4 quý'], ['yoy', 'Tăng trưởng YoY']]}], () => paint());
  const sum4 = (k, i) => i >= 3 && gas[k].slice(i - 3, i + 1).every(x => x != null) ? gas[k].slice(i - 3, i + 1).reduce((s, x) => s + x, 0) : null;
  const level = (m, i, ttm) => { const pct = m === 'gm' || m === 'nm', num = m === 'gm' ? 'gross' : m === 'nm' ? 'npat' : m;
    const a = ttm ? sum4(num, i) : gas[num][i]; if (!pct) return a ?? null; const r = ttm ? sum4('revenue', i) : gas.revenue[i]; return a == null || !r ? null : a / r * 100; };
  function paint() {
    const m = ctl.get('m'), v = ctl.get('v'), pct = m === 'gm' || m === 'nm', qs = QS(), [nm, col] = M[m];
    const data = qs.map(p => { const i = PER.indexOf(p);
      if (v !== 'yoy') { const x = level(m, i, v === 'ttm'); return x == null ? null : +x.toFixed(pct ? 2 : 0); }
      const a = level(m, i, false), b = i >= 4 ? level(m, i - 4, false) : null; if (a == null || b == null) return null;
      return pct ? +(a - b).toFixed(2) : b > 0 ? +((a / b - 1) * 100).toFixed(1) : null; });
    const unit = v === 'yoy' ? (pct ? 'điểm %' : '%') : pct ? '%' : 'tỷ đồng', line = pct && v !== 'yoy';
    const ds = [{label: nm + (v === 'yoy' ? (pct ? ' · thay đổi so cùng kỳ' : ' · YoY') : v === 'ttm' ? ' · TTM' : ''), data, type: line ? 'line' : 'bar', color: col, w: 2.5, pr: line ? 3 : undefined,
      colors: line ? undefined : data.map(x => x == null || x >= 0 ? col + 'D9' : G.dn + 'D9'), unit, dig: pct || v === 'yoy' ? 1 : 0}];
    render(card, qs.map(p => LB.q(qkey(p))), ds, {yTitle: {'tỷ đồng': 'tỷ đồng', '%': v === 'yoy' ? '% so cùng quý' : '% doanh thu thuần', 'điểm %': 'điểm % so cùng quý'}[unit], digits: pct ? 1 : 0, zero: true, xTicks: 12});
    const ch = window.Chart?.getChart(card.querySelector('canvas')); if (ch) { ch.data.datasets.forEach(d => { d.spanGaps = false; }); ch.update('none'); }
    const li = PER.length - 1, cur = level(m, li, false), pv = level(m, li - 4, false);
    setSub(card, `${LB.q(qkey(PER[li]))}: ${nm.toLowerCase()} ${pct ? nf(cur, 1) + '%' : nf(cur, 0) + ' tỷ đồng'}${pv != null ? ` (cùng kỳ ${pct ? nf(pv, 1) + '%' : nf(pv, 0)})` : ''} · TTM doanh thu ${nf(sum4('revenue', li) / 1000, 1)} nghìn tỷ, LNST mẹ ${nf(sum4('npat_parent', li) / 1000, 1)} nghìn tỷ đồng`);
  }
  paint();
}
function chartPrice() {
  const brent = agg(SD.brent?.records || [], r => r.value, 'm'), jkm = (() => { const live = SD.lng_jkm?.records || [], cut = live[0]?.date || '9999'; return agg([...(SD.lng_jkm_history?.records || []).filter(r => r.date < cut), ...live], r => r.value, 'm'); })();
  const H = R.refinery_crack_spreads, fo = H ? agg(H.dates.map((d, i) => ({date: d, v: H.fuel_oil[i]})), r => r.v, 'm') : new Map();
  if (!brent.size) return;
  const card = mkCard('chGoPrice', {title: 'Giá năng lượng tham chiếu cho giá khí, LNG, LPG', h: 330, badge: 'Giá thị trường',
    note: 'Giá tham chiếu thị trường bình quân tháng, không phải giá bán thực tế của GAS.',
    src: link('https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=RBRTE&f=D', 'EIA · Brent') + ' · ' + link('https://www.opinet.co.kr/glopopdSelect.do', 'KNOC Opinet · FO Singapore') + ' · ICE · JKM (chuỗi dashboard Khí & LNG)'});
  const ctl = controls(card, [{g: 's', label: 'Giá', def: 'all', opts: [['all', 'Tất cả'], ['brent', 'Brent'], ['fo', 'FO Singapore'], ['jkm', 'LNG JKM']]}, {g: 'v', label: 'Hiển thị', def: 'idx', opts: [['idx', 'Chuẩn hóa Index = 100'], ['abs', 'Giá tuyệt đối']]}], () => paint());
  const all = [['brent', 'Brent (USD/thùng)', G.brent, brent, 'y'], ['fo', 'FO Singapore (USD/thùng)', G.fo, fo, 'y'], ['jkm', 'LNG JKM (USD/MMBtu)', G.jkm, jkm, 'y2']];
  function paint() {
    const s = ctl.get('s'), v = ctl.get('v'), L = [...brent.keys()].filter(k => k >= '2019-01'), sel = all.filter(a => s === 'all' || a[0] === s);
    const ds = sel.map(([k, n, c, m, ax]) => { const base = m.get('2019-01')?.v; return {label: n.replace(/ \(.*\)/, '') + (v === 'idx' ? ' · Index' : ''), data: L.map(x => { const q = m.get(x)?.v; return q == null ? null : v === 'idx' ? (base ? +(q / base * 100).toFixed(1) : null) : +q.toFixed(2); }), color: c, axis: v === 'abs' ? ax : 'y', unit: v === 'idx' ? '' : n.includes('MMBtu') ? 'USD/MMBtu' : 'USD/thùng', dig: v === 'idx' ? 0 : 1, pr: 0}; });
    render(card, L.map(x => LB.m(x)), ds, {yTitle: v === 'idx' ? 'Index (T1/2019 = 100)' : 'USD/thùng', y2Title: 'USD/MMBtu', digits: 1, xTicks: 10});
    setSub(card, `bình quân tháng từ 2019 · ${v === 'idx' ? 'chuẩn hóa tháng 1/2019 = 100 để so xu hướng' : 'giá tuyệt đối, Brent và FO trục trái, JKM trục phải'} · mới nhất ${LB.m(L.at(-1)).slice(1)}: Brent ${nf(brent.get(L.at(-1))?.v)}${jkm.get(L.at(-1)) ? ', JKM ' + nf(jkm.get(L.at(-1)).v) : ''}`);
  }
  paint();
}
function chartWaterfall() {
  if (!gas) return;
  const card = mkCard('chGoWf', {title: 'Phân rã biến động LNST cổ đông công ty mẹ so với cùng kỳ', h: 360, badge: 'BCTC hợp nhất',
    note: 'Mỗi cột là thay đổi khoản mục BCTC so với cùng quý năm trước, quy về LNST cổ đông công ty mẹ.',
    src: 'BCTC hợp nhất GAS theo quý (VNDirect finfo, chụp ' + FIN.captured + ')'});
  const last4 = PER.slice(-4).reverse();
  const ctl = controls(card, [{g: 'q', label: 'Quý', def: PER.at(-1), opts: last4.map(p => [p, LB.q(qkey(p))])}], () => paint());
  const d = (k, i, j) => gas[k][i] - gas[k][j];
  function paint() {
    const p = ctl.get('q'), i = PER.indexOf(p), j = i - 4, nciP = k => gas.npat[k] - gas.npat_parent[k];
    const steps = [['Δ Lãi gộp', d('gross', i, j)], ['Δ Chi phí bán hàng', -d('selling', i, j)], ['Δ Chi phí quản lý', -d('admin', i, j)], ['Δ Doanh thu tài chính', d('fin_income', i, j)], ['Δ Chi phí tài chính', -d('fin_exp', i, j)], ['Δ LN khác và công ty liên kết', d('assoc', i, j) + d('other', i, j)], ['Δ Thuế TNDN', -d('tax', i, j)], ['Δ LN cổ đông không kiểm soát', -(nciP(i) - nciP(j))]];
    const sum = steps.reduce((s, x) => s + x[1], 0), actual = gas.npat_parent[i] - gas.npat_parent[j], res = actual - sum;
    if (Math.abs(res) >= 1) steps.push(['Chênh lệch làm tròn/khác', res]);
    const base = gas.npat_parent[j], labels = [`LNST mẹ ${LB.q(qkey(PER[j]))}`, ...steps.map(x => x[0]), `LNST mẹ ${LB.q(qkey(p))}`];
    let run = base; const bars = [[0, base]]; steps.forEach(([, v]) => { bars.push([run, run + v]); run += v; }); bars.push([0, gas.npat_parent[i]]);
    const colors = bars.map((b, n) => n === 0 || n === bars.length - 1 ? G.dry : (b[1] >= b[0] ? G.up : G.dn)), vals = [base, ...steps.map(x => x[1]), gas.npat_parent[i]];
    draw(card, {type: 'bar', data: {labels, datasets: [{label: 'Tỷ đồng', data: bars, backgroundColor: colors.map(c => c + 'E6'), borderRadius: 3, maxBarThickness: 54}]},
      options: {responsive: true, maintainAspectRatio: false, animation: {duration: 320}, plugins: {legend: {display: false}, tooltip: {backgroundColor: '#1D2678', callbacks: {label: c => { const v = vals[c.dataIndex], tot = c.dataIndex === 0 || c.dataIndex === vals.length - 1; return ` ${tot ? '' : v >= 0 ? '+' : ''}${nf(v, 0)} tỷ đồng`; }}}},
        scales: {x: {grid: {display: false}, ticks: {color: '#3B4256', font: {size: 11.5}, maxRotation: 0, callback(v) { const l = String(this.getLabelForValue(v)); return l.length > 14 ? l.split(' ').reduce((a, w) => (a.at(-1).length + w.length > 14 ? [...a, w] : [...a.slice(0, -1), a.at(-1) + ' ' + w]), ['']) : l; }}}, y: {grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392', callback: v => nf(v, 0)}, title: {display: true, text: 'tỷ đồng', color: '#6B7392'}}}},
      plugins: [{id: 'goVal', afterDatasetsDraw(ch) { const c = ch.ctx; c.save(); c.font = '700 11.5px Inter,sans-serif'; c.fillStyle = '#1F2A5C'; c.textAlign = 'center'; ch.getDatasetMeta(0).data.forEach((b, n) => { const v = vals[n]; c.fillText((n && n < vals.length - 1 && v >= 0 ? '+' : '') + nf(v, 0), b.x, Math.min(b.y, b.base) - 5); }); c.restore(); }}]});
    card.querySelector('table').innerHTML = `<thead><tr><th>Khoản mục</th><th>Tỷ đồng</th></tr></thead><tbody>${labels.map((l, n) => `<tr><td>${esc(l)}</td><td>${nf(vals[n], 0)}</td></tr>`).join('')}</tbody>`;
    setSub(card, `${LB.q(qkey(PER[j]))} → ${LB.q(qkey(p))}: LNST cổ đông công ty mẹ ${nf(base, 0)} → ${nf(gas.npat_parent[i], 0)} tỷ đồng (${actual >= 0 ? '+' : ''}${nf(actual, 0)}) · lãi gộp ${d('gross', i, j) >= 0 ? '+' : ''}${nf(d('gross', i, j), 0)} tỷ đồng${Math.abs(res) < 1 ? ` · sai số làm tròn ${nf(res, 1)}` : ''}`);
  }
  paint();
}
function gaps() {
  const g = el('aside', 'rf-gaps'); g.id = 'go-gaps'; g.dataset.ofAdded = 'go-gaps';
  g.innerHTML = `<b>Chưa dựng vì chưa có số liệu đã đối chiếu nguồn gốc</b><ul>
    <li>Sản lượng khí theo nhóm khách hàng (điện, đạm, công nghiệp) theo năm: các báo cáo tìm được chỉ nêu tỷ trọng bình quân 2019–2025 (76%, 13%, 10%) và vài mốc tổng; PV GAS chặn truy cập trang báo cáo thường niên.</li>
    <li>Cân đối cung – cầu khí cho điện dạng chuỗi (khả năng cấp, nhu cầu đăng ký, thực cấp): chỉ có các kỳ bản tin PGV ở trên.</li>
    <li>Sản lượng kinh doanh theo quý (khí khô, LNG, LPG, CNG), biên gộp theo mảng, giá LPG CP và tỷ trọng điện khí trong sản lượng điện quốc gia.</li></ul>`;
  ensureStage().append(g);
}
function build() {
  const safe = f => { try { f(); } catch (e) { console.error('[gas-output]', f.name, e); } };
  [demandKpis, chartPower, chartBalance, chartMix, earnKpis, chartFin, chartResults, chartMargins, chartPrice, chartWaterfall, gaps].forEach(safe);
  window.dispatchEvent(new Event('oil:gas-output'));
}
if (window.SectorBoot) SectorBoot.add(1591, build);
else if (document.readyState === 'complete') setTimeout(build, 1500); else window.addEventListener('load', () => setTimeout(build, 1500));
})();
