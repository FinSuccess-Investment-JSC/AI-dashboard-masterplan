/* Thép › Bức tranh ngành › 03 HRC (thép cán nóng) — HRC Market Monitor (03/12/2026).
   Dữ liệu: window.STEEL_HRC (data/steel/hrc/hrc-monitor.js, scripts/build_steel_hrc.py), window.STEEL_HRC_SALES (VSA, data/steel/hrc-sales.js),
   window.STEEL_PUBLIC (HRC SHFE, tỷ giá CNY/USD). Bộ chart dùng chung: window.SteelChina.kit (steel-china.js).
   Nguyên tắc: chỉ dựng chart có số thật; không nhận định; không nội suy; giá chào là mức công bố (step), không phải giá giao dịch ngày. */
(() => {
'use strict';
let K = null, H = null;
const QL = q => q.replace(/^(\d{4})-Q(\d)$/, 'Q$2/$1');
const qOf = d => d.slice(0, 4) + '-Q' + Math.ceil(+d.slice(5, 7) / 3);
const ms = d => new Date((d.length === 7 ? d + '-15' : d) + 'T00:00:00Z').getTime();
const dmy = d => d.length === 7 ? 'T' + (+d.slice(5)) + '/' + d.slice(0, 4) : d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
const HPG = '#1D2678', FHS = '#c98a00', CFR = '#2a9fa3', SHFE = '#9aa3b2';

/* ---------- mốc phòng vệ thương mại (vạch dọc, bật/tắt, rê chuột xem chi tiết) ---------- */
const EV_LABEL = {initiation: 'Khởi xướng điều tra', provisional: 'Thuế CBPG tạm thời', final: 'Thuế CBPG chính thức', amendment: 'Sửa đổi / rà soát',
  termination: 'Chấm dứt điều tra', circumvention_initiation: 'Khởi xướng điều tra chống lẩn tránh', circumvention_decision: 'Quyết định chống lẩn tránh'};
function eventPlugin(state) {
  return {id: 'hrcEvents', afterDatasetsDraw(ch) {
    if (!state.on || !H.events?.length) return;
    const x = ch.scales.x, a = ch.chartArea, c = ch.ctx; c.save();
    H.events.forEach(e => { const px = x.getPixelForValue(ms(e.date)); if (px < a.left || px > a.right) return;
      c.strokeStyle = e.case === 'AD20' ? 'rgba(198,40,40,.55)' : 'rgba(134,28,82,.55)'; c.setLineDash([4, 3]); c.lineWidth = 1;
      c.beginPath(); c.moveTo(px, a.top); c.lineTo(px, a.bottom); c.stroke();
      c.setLineDash([]); c.fillStyle = c.strokeStyle; c.font = '600 10px Inter, sans-serif'; c.fillText(e.case === 'AD20' ? 'AD20' : 'AC03', px + 3, a.top + 10); });
    c.restore();
  }};
}
function eventHover(cv, ch, state) {
  let tip = document.querySelector('.hrc-evtip');
  if (!tip) { tip = K.el('div', 'ct-tip hrc-evtip'); tip.hidden = true; document.body.append(tip); }
  cv.addEventListener('mousemove', ev => {
    if (!state.on) { tip.hidden = true; return; }
    const r = cv.getBoundingClientRect(), x = ev.clientX - r.left;
    const hit = H.events.filter(e => Math.abs(ch.scales.x.getPixelForValue(ms(e.date)) - x) <= 5);
    if (!hit.length) { tip.hidden = true; return; }
    tip.innerHTML = hit.map(e => `<div class="ct-tip-title">${K.esc(e.case)} · ${K.esc(EV_LABEL[e.type] || e.type)}</div><div class="ct-tip-row">${K.esc(e.no)} · ${K.esc(e.date_kind)} ${K.esc(dmy(e.date))}</div>` +
      (e.rates ? `<div class="ct-tip-row">${K.esc(e.rates).slice(0, 220)}</div>` : '') + (e.scope ? `<div class="ct-tip-row">Phạm vi: ${K.esc(e.scope).slice(0, 200)}</div>` : '') + `<div class="ct-tip-row">Nguồn: ${K.esc(e.src).slice(0, 120)}</div>`).join('<hr>');
    tip.hidden = false; tip.style.left = Math.min(ev.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = Math.min(ev.clientY + 14, innerHeight - tip.offsetHeight - 8) + 'px';
  });
  cv.addEventListener('mouseleave', () => { tip.hidden = true; });
}
const timeAxis = (min, max) => ({type: 'linear', min, max, grid: {display: false}, ticks: {color: '#64748B', font: {size: 11}, maxTicksLimit: 10, callback: v => { const d = new Date(v); return 'T' + (d.getUTCMonth() + 1) + '/' + String(d.getUTCFullYear()).slice(2); }}});

/* ---------- KPI ---------- */
function kpis(host) {
  const row = K.el('div', 'cn-kpis kpis'); const add = (t, v, unit, per, chg, chgLbl, src, spark) => {
    const k = K.el('div', 'cn-kpi', `<div class="cn-kpi-t">${K.esc(t)}</div><div class="cn-kpi-v">${v} <small>${K.esc(unit)}</small></div>
      <div class="cn-kpi-s"><span>${K.esc(per)}</span>${K.fin(chg) ? `<b class="${chg >= 0 ? 'up' : 'dn'}">${K.pct(chg)}</b> ${K.esc(chgLbl)}` : ''}</div>` +
      (spark && spark.length > 2 ? (() => { const mn = Math.min(...spark), mx = Math.max(...spark); return `<svg viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><polyline points="${spark.map((x, i) => `${(i / (spark.length - 1) * 100).toFixed(1)},${(26 - (x - mn) / ((mx - mn) || 1) * 24).toFixed(1)}`).join(' ')}" fill="none" stroke="#1D2678" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`; })() : '') +
      `<div class="cn-kpi-src">${K.esc(src)}</div>`); row.append(k); };
  const V = window.STEEL_HRC_SALES;
  if (V?.quarterly?.length) { const q = V.quarterly, l = q.at(-1), [y, n] = l.period.split('-Q'), p = q.find(r => r.period === (+y - 1) + '-Q' + n);
    add('Sản lượng bán hàng HRC toàn ngành', K.nf(l.value / 1e6, 2), 'triệu tấn', QL(l.period.replace('-', '-')), p ? (l.value / p.value - 1) * 100 : null, 'so cùng kỳ', 'VSA', q.slice(-12).map(r => r.value)); }
  // KPI nhập khẩu chưa hiện: số nhập khẩu HRC theo nước (Việt Nam báo cáo) mới tới 12/2023.
  [['hpg', 'Giá chào HRC Hòa Phát'], ['fhs', 'Giá chào HRC Formosa']].forEach(([k, t]) => { const s = H.prices[k]; if (!s?.length) return; const l = s.at(-1), p = s.at(-2);
    add(t, K.nf(l.v, 0), 'USD/tấn', 'Chào ' + dmy(l.d) + (l.delivery ? ' · giao ' + l.delivery : ''), p ? (l.v / p.v - 1) * 100 : null, 'so lần chào trước', (l.basis || '') + ' · SteelOrbis, báo chí', s.slice(-12).map(x => x.v)); });
  if (row.children.length) host.append(row);
}

/* ---------- 3.1.3 Sản lượng bán hàng HRC toàn ngành (VSA): Quý | Năm, cột + YoY ---------- */
function vsaSales(g) {
  const V = window.STEEL_HRC_SALES; if (!V?.quarterly?.length) return;
  const {bar, body, c} = K.card(g, {title: 'Sản lượng bán hàng HRC toàn ngành', id: 'th-17', src: 'Hiệp hội Thép Việt Nam (VSA), VietnamBiz, Vietcap, VNDIRECT', last: QL(V.quarterly.at(-1).period),
    note: 'Bán nội địa + xuất khẩu của nhà sản xuất HRC trong nước, không gồm HRC nhập khẩu; không phải sản lượng sản xuất. Quý và năm là hai bộ số độc lập. Số xấp xỉ, số tính từ lũy kế ghi trong tooltip và Bảng.'});
  const ST = {derived: 'Tính từ lũy kế', approximate: 'Số xấp xỉ'};
  let mode = 'q';
  const draw = () => {
    const rows = mode === 'q' ? V.quarterly : V.annual, lag = mode === 'q' ? 4 : 1, lbl = r => mode === 'q' ? QL(r.period) : r.period;
    const yoy = rows.map((r, i) => { const p = rows[i - lag]; const ok = p && (mode === 'q' ? p.period === (+r.period.slice(0, 4) - 1) + r.period.slice(4) : +p.period === +r.period - 1); return ok && p.value ? (r.value / p.value - 1) * 100 : null; });
    const opt = K.baseOpts('triệu tấn'); opt.scales.y2 = {position: 'right', grid: {display: false}, border: {display: false}, ticks: {color: '#c98a00', font: {size: 11}, callback: v => v + '%'}};
    opt.plugins.tooltip.callbacks = {title: x => lbl(rows[x[0].dataIndex]), label: x => x.datasetIndex ? 'So ' + (mode === 'q' ? 'cùng kỳ' : 'năm trước') + ': ' + K.pct(x.raw) : 'Bán hàng: ' + K.nf(x.raw, 2) + ' triệu tấn',
      afterBody: x => { const r = rows[x[0].dataIndex]; return [ST[r.status] ? 'Trạng thái: ' + ST[r.status] + (r.method ? ' — ' + r.method : '') : '', 'Nguồn: ' + ((V.sources?.[r.source] || [])[0] || '')].filter(Boolean); }};
    K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: rows.map(lbl), datasets: [{label: 'Sản lượng bán hàng HRC', data: rows.map(r => r.value / 1e6), backgroundColor: HPG, borderRadius: 2, yAxisID: 'y'},
      {type: 'line', label: 'Tăng trưởng (% , trục phải)', data: yoy, borderColor: '#c98a00', backgroundColor: '#c98a00', pointRadius: 2, borderWidth: 1.6, yAxisID: 'y2', spanGaps: false}]}, options: opt});
  };
  K.seg(bar, [['q', 'Quý'], ['y', 'Năm']], mode, m => { mode = m; draw(); });
  K.csvBtn(bar, 'vsa-hrc-sales', () => [['Kỳ', 'Tấn', 'Trạng thái', 'Cách tính'], ...V.quarterly.map(r => [r.period, r.value, r.status, r.method || '']), [], ...V.annual.map(r => [r.period, r.value, r.status, r.method || ''])]);
  draw();
}

/* ---------- Hòa Phát: HRC bán nội địa và xuất khẩu theo quý ---------- */
function hpgSales(g) {
  const Q = H.hpg?.filter(r => r.sales_total); if (!Q?.length) return;
  const {bar, body} = K.card(g, {title: 'Hòa Phát: sản lượng bán HRC nội địa và xuất khẩu', id: 'th-hrc-hpg', src: 'Hòa Phát, báo cáo CTCK (SBBS, KAFI, VNDIRECT, KBSV, VCBS…)', last: QL(Q.at(-1).q),
    note: 'Tách nội địa / xuất khẩu từ Q2/2024 (số trước đó chỉ có tổng). Một số quý được tính từ lũy kế (ghi trong tooltip). Số của doanh nghiệp, không phải toàn ngành.'});
  let mode = 'abs';
  const draw = () => {
    const lab = Q.map(r => QL(r.q)), split = r => r.sales_domestic && r.sales_export;
    const dom = Q.map(r => split(r) ? r.sales_domestic.v : null), exp = Q.map(r => split(r) ? r.sales_export.v : null), tot = Q.map(r => r.sales_total.v), un = Q.map(r => split(r) ? null : r.sales_total.v);
    const yoy = Q.map((r, i) => { const p = Q.find(x => x.q === (+r.q.slice(0, 4) - 1) + r.q.slice(4)); return p ? (r.sales_total.v / p.sales_total.v - 1) * 100 : null; });
    const opt = K.baseOpts(mode === 'abs' ? 'triệu tấn' : '%'); opt.scales.x.stacked = true; opt.scales.y.stacked = true;
    let ds;
    if (mode === 'abs') { ds = [{label: 'Nội địa', data: dom, backgroundColor: HPG, stack: 's'}, {label: 'Xuất khẩu', data: exp, backgroundColor: FHS, stack: 's'}, {label: 'Chưa tách nội địa/xuất khẩu', data: un, backgroundColor: '#b9c2dc', stack: 's'},
      {type: 'line', label: 'Tăng trưởng tổng (% , trục phải)', data: yoy, borderColor: '#2a9fa3', backgroundColor: '#2a9fa3', pointRadius: 2, borderWidth: 1.6, yAxisID: 'y2', stack: 'l'}];
      opt.scales.y2 = {position: 'right', grid: {display: false}, border: {display: false}, ticks: {color: '#2a9fa3', font: {size: 11}, callback: v => v + '%'}}; }
    else ds = [{label: 'Nội địa', data: dom.map((v, i) => K.fin(v) ? v / tot[i] * 100 : null), backgroundColor: HPG, stack: 's'}, {label: 'Xuất khẩu', data: exp.map((v, i) => K.fin(v) ? v / tot[i] * 100 : null), backgroundColor: FHS, stack: 's'}];
    opt.plugins.tooltip.callbacks = {title: x => lab[x[0].dataIndex], label: x => x.dataset.label + ': ' + (x.dataset.yAxisID === 'y2' ? K.pct(x.raw) : mode === 'share' ? K.nf(x.raw, 1) + '%' : K.nf(x.raw, 3) + ' triệu tấn'),
      afterBody: x => { const r = Q[x[0].dataIndex]; return ['Tổng: ' + K.nf(r.sales_total.v, 3) + ' triệu tấn', 'Nguồn: ' + r.sales_total.src, r.sales_total.status !== 'reported' ? 'Tính từ lũy kế: ' + r.sales_total.note : ''].filter(Boolean); }};
    K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: lab, datasets: ds}, options: opt});
  };
  K.seg(bar, [['abs', 'Khối lượng'], ['share', 'Cơ cấu %']], mode, m => { mode = m; draw(); });
  K.csvBtn(bar, 'hpg-hrc-sales', () => [['Quý', 'Tổng (triệu tấn)', 'Nội địa', 'Xuất khẩu', 'Nguồn tổng', 'Trạng thái'], ...Q.map(r => [r.q, r.sales_total.v, r.sales_domestic?.v ?? '', r.sales_export?.v ?? '', r.sales_total.src, r.sales_total.status])]);
  draw();
}

/* ---------- 3.3.1 Giá HRC nội địa và quốc tế (USD/tấn), mốc phòng vệ thương mại ---------- */
function shfeUsd() {
  const c = window.STEEL_PUBLIC?.blocks?.commodity?.series || {}, h = c.hrc?.records || [], f = c.cny_usd?.records || [];
  const fm = {}; f.forEach(r => { fm[r.date.slice(0, 7)] = r.value; });
  return h.map(r => fm[r.date.slice(0, 7)] ? {d: r.date.slice(0, 10), v: Math.round(r.value / fm[r.date.slice(0, 7)])} : null).filter(Boolean);
}
function priceChart(g) {
  const P = H.prices; if (!P?.hpg?.length && !P?.cfr?.length) return;
  const {bar, body} = K.card(g, {title: 'Giá HRC Việt Nam và nhập khẩu', id: 'th-hrc-px', wide: true, src: 'SteelOrbis, VietnamBiz, Vietstock, SMM (giá chào); SHFE, WiData (HRC Trung Quốc)', last: dmy([P.hpg.at(-1)?.d, P.fhs.at(-1)?.d, P.cfr.at(-1)?.d].filter(Boolean).sort().at(-1)),
    note: 'Giá chào Hòa Phát, Formosa: mức công bố cho kỳ giao hàng (vẽ bậc thang tới lần chào sau), thường CFR/CIF cảng, chưa phải giá giao dịch. Giá nhập khẩu: giá tham chiếu SAE1006 CFR Việt Nam (chủ yếu xuất xứ Trung Quốc), chưa gồm thuế nhập khẩu, thuế chống bán phá giá. SHFE: hợp đồng tương lai HRC Thượng Hải, quy USD theo tỷ giá cuối tháng, gồm VAT Trung Quốc 13% — chỉ để tham chiếu, tắt mặc định. Vạch dọc: mốc AD20 (đỏ), AC03.AD20 (tím); rê chuột lên vạch để xem quyết định.'});
  const state = {on: true}; let years = 3;
  const sh = shfeUsd();
  const draw = () => {
    const all = [...P.hpg, ...P.fhs, ...P.cfr].map(x => ms(x.d)), mx = Math.max(...all), mn = years ? mx - years * 365.25 * 864e5 : Math.min(...all);
    const pt = arr => arr.filter(x => ms(x.d) >= mn).map(x => ({x: ms(x.d), y: x.v, r: x}));
    const opt = K.baseOpts('USD/tấn'); opt.scales.x = timeAxis(mn, mx + 20 * 864e5); opt.interaction = {mode: 'nearest', intersect: false};
    opt.plugins.tooltip.callbacks = {title: x => dmy(x[0].raw.r?.d || new Date(x[0].raw.x).toISOString().slice(0, 10)), label: x => { const r = x.raw.r; return x.dataset.label + ': ' + K.nf(x.raw.y, 0) + ' USD/tấn' + (r && r.lo !== r.hi && r.lo != null ? ` (${r.lo}–${r.hi})` : ''); },
      afterBody: x => { const r = x[0].raw.r; return r ? [r.basis ? 'Điều kiện: ' + r.basis : '', r.delivery ? 'Giao: ' + r.delivery : '', r.grade ? 'Mác: ' + r.grade : '', 'Nguồn: ' + r.src].filter(Boolean) : ['Nguồn: SHFE qua WiData, quy đổi USD']; }, footer: () => ''};
    const ds = [{label: 'Hòa Phát (giá chào)', data: pt(P.hpg), borderColor: HPG, backgroundColor: HPG, stepped: 'after', pointRadius: 3, borderWidth: 2},
      {label: 'Formosa (giá chào)', data: pt(P.fhs), borderColor: FHS, backgroundColor: FHS, stepped: 'after', pointRadius: 3, borderWidth: 2},
      {label: 'HRC nhập khẩu CFR Việt Nam (tham chiếu)', data: pt(P.cfr), borderColor: CFR, backgroundColor: CFR, pointRadius: 1.5, borderWidth: 1.6},
      {label: 'SHFE HRC quy USD (gồm VAT TQ)', data: sh.filter(x => ms(x.d) >= mn).map(x => ({x: ms(x.d), y: x.v})), borderColor: SHFE, backgroundColor: SHFE, pointRadius: 0, borderWidth: 1.4, borderDash: [4, 3], hidden: true}];
    const cv = K.canvas(body, 360); const ch = K.mk(cv, {type: 'line', data: {datasets: ds}, options: opt, plugins: [eventPlugin(state)]}); eventHover(cv, ch, state);
  };
  K.seg(bar, [[1, '1N'], [3, '3N'], [0, 'Tất cả']], years, y => { years = +y; draw(); });
  K.seg(bar, [['on', 'Mốc chính sách'], ['off', 'Ẩn mốc']], 'on', m => { state.on = m === 'on'; draw(); });
  K.csvBtn(bar, 'hrc-prices', () => [['Ngày', 'Loại', 'USD/tấn', 'Thấp', 'Cao', 'Điều kiện', 'Giao', 'Nguồn'], ...[['Hòa Phát', P.hpg], ['Formosa', P.fhs], ['CFR Việt Nam', P.cfr]].flatMap(([n, a]) => a.map(x => [x.d, n, x.v, x.lo ?? '', x.hi ?? '', x.basis, x.delivery, x.src]))]);
  draw();
}

/* ---------- 3.3.2 Chênh lệch giá chào nội địa − giá nhập khẩu CFR (cột quanh 0) ---------- */
function premium(g) {
  const PR = H.premium; if (!PR?.hpg?.length && !PR?.fhs?.length) return;
  const {bar, body} = K.card(g, {title: 'Chênh lệch giá chào nội địa so với HRC nhập khẩu CFR', id: 'th-hrc-prem', src: 'SteelOrbis, báo chí (giá chào, giá tham chiếu CFR)', last: dmy((PR.hpg.at(-1) || PR.fhs.at(-1))[0]),
    note: 'Chênh lệch = mức chào gần nhất trong tháng − bình quân các mức tham chiếu HRC nhập khẩu CFR Việt Nam trong cùng tháng. So với giá CFR chưa gồm thuế nhập khẩu và thuế chống bán phá giá (thiếu dữ liệu để tính giá nhập khẩu sau thuế theo từng xuất xứ, nhà sản xuất). Không phải spread nguyên liệu.'});
  let who = PR.hpg?.length ? 'hpg' : 'fhs', years = 3;
  const draw = () => {
    let rows = PR[who] || []; if (years) { const last = rows.at(-1)?.[0]; if (last) { const y0 = (+last.slice(0, 4) - years) + last.slice(4); rows = rows.filter(r => r[0] > y0); } }
    const opt = K.baseOpts('USD/tấn'); opt.plugins.legend.display = false;
    opt.plugins.tooltip.callbacks = {title: x => dmy(rows[x[0].dataIndex][0]), label: x => { const r = rows[x.dataIndex]; return ['Chênh lệch: ' + (r[1] > 0 ? '+' : '') + K.nf(r[1], 0) + ' USD/tấn', 'Giá chào: ' + K.nf(r[2], 0), 'CFR bình quân tháng: ' + K.nf(r[3], 0) + ' (' + r[4] + ' mức)']; }, footer: () => 'Nguồn: SteelOrbis, báo chí'};
    K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: rows.map(r => 'T' + (+r[0].slice(5)) + '/' + r[0].slice(2, 4)), datasets: [{data: rows.map(r => r[1]), backgroundColor: rows.map(r => r[1] >= 0 ? (who === 'hpg' ? HPG : FHS) : '#d1495b'), borderRadius: 2}]}, options: opt});
  };
  K.seg(bar, [['hpg', 'Hòa Phát'], ['fhs', 'Formosa']].filter(([k]) => PR[k]?.length), who, w => { who = w; draw(); });
  K.seg(bar, [[1, '1N'], [3, '3N'], [0, 'Tất cả']], years, y => { years = +y; draw(); });
  K.csvBtn(bar, 'hrc-premium', () => [['Tháng', 'Doanh nghiệp', 'Chênh lệch USD/tấn', 'Giá chào', 'CFR bình quân', 'Số mức CFR'], ...['hpg', 'fhs'].flatMap(k => (PR[k] || []).map(r => [r[0], k === 'hpg' ? 'Hòa Phát' : 'Formosa', r[1], r[2], r[3], r[4]]))]);
  draw();
}

/* ---------- 3.4 Nhập khẩu theo nước (khi có số) ---------- */
function importCharts(g) {
  const I = H.imports; if (!I) return;
  const top = I.origins.map(o => [o, I.tonnes[o].filter(K.fin).slice(-12).reduce((a, b) => a + b, 0)]).sort((a, b) => b[1] - a[1]);
  const main = top.slice(0, 5).map(x => x[0]), rest = I.origins.filter(o => !main.includes(o));
  const series = {}, keys = [];
  main.concat(rest.length ? ['Khác'] : []).forEach((o, i) => { const k = 'hrc_imp_' + i; keys.push(k);
    const vals = I.periods.map((p, j) => o === 'Khác' ? (() => { const v = rest.map(r => I.tonnes[r][j]).filter(K.fin); return v.length ? v.reduce((a, b) => a + b, 0) : null; })() : I.tonnes[o][j]);
    series[k] = {name: o, unit: 'nghìn tấn', freq: 'M', source: I.source.join(', '), status: 'actual', pts: I.periods.map((p, j) => [p, K.fin(vals[j]) ? vals[j] / 1e3 : null]).filter(x => K.fin(x[1]))}; });
  // Giá nhập khẩu bình quân theo nước = tổng trị giá ÷ tổng khối lượng (USD/tấn).
  main.forEach((o, i) => { series['hrc_uv_' + i] = {name: o, unit: 'USD/tấn', freq: 'M', source: I.source.join(', '), status: 'derived', method: 'Tổng trị giá USD ÷ tổng khối lượng tấn cùng tháng, cùng nước.',
    pts: I.periods.map((p, j) => [p, K.fin(I.tonnes[o][j]) && I.tonnes[o][j] > 0 && K.fin(I.usd[o][j]) && I.usd[o][j] > 0 ? I.usd[o][j] / I.tonnes[o][j] : null]).filter(x => K.fin(x[1]))}; });
  K.add(series);
  K.draw(g, {kind: 'stacked', keys, title: 'Khối lượng HRC nhập khẩu theo xuất xứ', id: 'th-hrc-imp', wide: true, years: 5, note: 'Số Việt Nam báo cáo qua UN Comtrade, mới tới 12/2023. Phạm vi HRC: HS 7208 dạng cuộn (720810, 720825–27, 720836–39) + 722530 (HRC hợp kim bo); không gồm thép tấm, thép băng hẹp. Năm xuất xứ lớn nhất 12 tháng gần nhất, còn lại gộp "Khác".'});
  K.draw(g, {kind: 'lines', keys: main.map((_, i) => 'hrc_uv_' + i), unit: 'USD/tấn', title: 'Giá HRC nhập khẩu bình quân theo xuất xứ', id: 'th-hrc-uv', years: 3, note: 'Tổng trị giá ÷ tổng khối lượng theo thống kê hải quan; chịu ảnh hưởng của cơ cấu mác thép, quy cách — không phải giá giao ngay của một sản phẩm HRC chuẩn.'});
}

/* ---------- 3.4.2 Nhập khẩu, xuất khẩu và nhập khẩu ròng (Việt Nam báo cáo) ---------- */
function netImports(g) {
  const I = H.imports; if (!I?.world_tonnes) return;
  const {bar, body} = K.card(g, {title: 'Nhập khẩu, xuất khẩu và nhập khẩu ròng HRC', id: 'th-hrc-net', src: 'UN Comtrade (Việt Nam báo cáo)', last: dmy(I.periods.at(-1)),
    note: 'Cùng phạm vi mã HS (hs_mapping.csv). Nhập khẩu ròng = nhập khẩu − xuất khẩu cùng tháng. Chưa tính tỷ trọng nhập khẩu trên tiêu thụ biểu kiến vì chưa có chuỗi sản lượng sản xuất HRC theo tháng nhất quán.'});
  let mode = 'M';
  const draw = () => {
    let lab = I.periods, im = I.world_tonnes, ex = I.export_tonnes;
    if (mode !== 'M') { const key = p => mode === 'Q' ? qOf(p) : p.slice(0, 4), ks = [...new Set(I.periods.map(key))], n = mode === 'Q' ? 3 : 12;
      const agg = arr => ks.map(k => { const v = I.periods.map((p, j) => key(p) === k ? arr[j] : undefined).filter(x => x !== undefined); return v.length === n && v.every(K.fin) ? v.reduce((a, b) => a + b, 0) : null; });
      im = agg(im); ex = agg(ex); lab = ks; }
    const net = im.map((v, j) => K.fin(v) && K.fin(ex[j]) ? v - ex[j] : null);
    const L = l => mode === 'M' ? 'T' + (+l.slice(5)) + '/' + l.slice(2, 4) : mode === 'Q' ? QL(l) : l;
    const opt = K.baseOpts('nghìn tấn');
    opt.plugins.tooltip.callbacks = {title: x => L(lab[x[0].dataIndex]), label: x => x.dataset.label + ': ' + K.nf(x.raw, 0) + ' nghìn tấn', afterBody: x => { const j = x[0].dataIndex, lag = mode === 'M' ? 12 : mode === 'Q' ? 4 : 1, p = im[j - lag]; return K.fin(p) && K.fin(im[j]) ? ['Nhập khẩu so cùng kỳ: ' + K.pct((im[j] / p - 1) * 100)] : []; }, footer: () => 'Nguồn: UN Comtrade (Việt Nam báo cáo)'};
    K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: lab.map(L), datasets: [{label: 'Nhập khẩu', data: im.map(v => K.fin(v) ? v / 1e3 : null), backgroundColor: HPG},
      {label: 'Xuất khẩu', data: ex.map(v => K.fin(v) ? v / 1e3 : null), backgroundColor: FHS}, {type: 'line', label: 'Nhập khẩu ròng', data: net.map(v => K.fin(v) ? v / 1e3 : null), borderColor: CFR, backgroundColor: CFR, pointRadius: 1.5, borderWidth: 2}]}, options: opt});
  };
  K.seg(bar, [['M', 'Tháng'], ['Q', 'Quý'], ['Y', 'Năm']], mode, m => { mode = m; draw(); });
  K.csvBtn(bar, 'hrc-net-imports', () => [['Tháng', 'Nhập khẩu (tấn)', 'Xuất khẩu (tấn)'], ...I.periods.map((p, j) => [p, I.world_tonnes[j] ?? '', I.export_tonnes[j] ?? ''])]);
  draw();
}

/* ---------- 3.4.3 Heatmap tăng trưởng nhập khẩu theo xuất xứ (quý, so cùng kỳ) ---------- */
function importHeat(g) {
  const I = H.imports; if (!I) return;
  const qs = [...new Set(I.periods.map(qOf))];
  const full = q => I.periods.filter(p => qOf(p) === q).length === 3;
  const qv = (arr) => Object.fromEntries(qs.map(q => { const v = I.periods.map((p, j) => qOf(p) === q ? arr[j] : undefined).filter(x => x !== undefined && K.fin(x)); return [q, full(q) && v.length ? v.reduce((a, b) => a + b, 0) : null]; }));
  const tot = qv(I.world_tonnes);
  const top = I.origins.map(o => [o, I.tonnes[o].filter(K.fin).reduce((a, b) => a + b, 0)]).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]);
  const {bar, body} = K.card(g, {title: 'Dịch chuyển nguồn nhập khẩu HRC: tăng trưởng theo quý', id: 'th-hrc-heat', wide: true, src: 'UN Comtrade (Việt Nam báo cáo)', last: QL(qs.at(-1)),
    note: 'Ô = khối lượng nhập khẩu quý so cùng kỳ năm trước. Xanh: tăng, đỏ nhạt: giảm, xám: không có số hoặc cùng kỳ bằng 0 (không tính). Tám xuất xứ lớn nhất 2018–2023.'});
  let h = '<div class="cn-heat"><table><thead><tr><th></th>' + qs.map(q => `<th>${QL(q).replace('/20', '/')}</th>`).join('') + '</tr></thead><tbody>';
  top.forEach(o => { const v = qv(I.tonnes[o]), u = qv(I.usd[o]); h += `<tr><th style="width:84px">${K.esc(o)}</th>`;
    qs.forEach(q => { const p = (+q.slice(0, 4) - 1) + q.slice(4), cur = v[q], prev = v[p];
      const y = K.fin(cur) && K.fin(prev) && prev > 0 ? (cur / prev - 1) * 100 : null;
      const col = !K.fin(y) ? '#eceef3' : y >= 0 ? `rgba(31,122,77,${.12 + .7 * Math.min(1, y / 100)})` : `rgba(209,73,91,${.12 + .6 * Math.min(1, -y / 100)})`;
      const tip = `${o} · ${QL(q)}: ` + (K.fin(cur) ? K.nf(cur / 1e3, 1) + ' nghìn tấn' : 'không có số') + (K.fin(y) ? ' · so cùng kỳ ' + K.pct(y) : '') + (K.fin(cur) && tot[q] ? ' · tỷ trọng ' + K.nf(cur / tot[q] * 100, 1) + '%' : '') + (K.fin(cur) && cur > 0 && K.fin(u[q]) ? ' · giá bình quân ' + K.nf(u[q] / cur, 0) + ' USD/tấn' : '');
      h += `<td style="background:${col}" title="${K.esc(tip)}"></td>`; }); h += '</tr>'; });
  body.innerHTML = h + '</tbody></table><div class="cn-heat-leg"><span style="background:rgba(31,122,77,.6)"></span>Tăng so cùng kỳ <span style="background:rgba(209,73,91,.55);margin-left:10px"></span>Giảm <span style="background:#eceef3;margin-left:10px"></span>Không tính được</div></div>';
  K.csvBtn(bar, 'hrc-import-heat', () => [['Xuất xứ', ...qs], ...top.map(o => { const v = qv(I.tonnes[o]); return [o, ...qs.map(q => v[q] ?? '')]; })]);
}

/* ---------- 3.4 Nước xuất khẩu báo cáo xuất HS 7208 sang Việt Nam (2018–2026), mốc phòng vệ thương mại ---------- */
function mirrorChart(g) {
  const M = H.mirror; if (!M) return;
  const names = Object.keys(M.tonnes).filter(n => M.tonnes[n]?.length), col = {'Nhật Bản': '#2a9fa3', 'Hàn Quốc': '#5b6bd6', 'Ấn Độ': '#c98a00'};
  if (names.length) {
    const {bar, body} = K.card(g, {title: 'Nhật, Hàn, Ấn Độ báo cáo xuất thép cán nóng sang Việt Nam', id: 'th-hrc-mirror', wide: true, src: 'WiData (hải quan Nhật Bản, Hàn Quốc, Ấn Độ)',
      last: dmy(names.map(n => M.tonnes[n].at(-1)[0]).sort().at(-1)), note: M.method + ' Vạch dọc: mốc AD20 / AC03.AD20.'});
    const state = {on: true}; let years = 5;
    const draw = () => {
      const mx = Math.max(...names.map(n => ms(M.tonnes[n].at(-1)[0]))), mn = years ? mx - years * 365.25 * 864e5 : Math.min(...names.map(n => ms(M.tonnes[n][0][0])));
      const opt = K.baseOpts('nghìn tấn'); opt.scales.x = timeAxis(mn - 20 * 864e5, mx + 20 * 864e5); opt.interaction = {mode: 'nearest', intersect: false};
      opt.plugins.tooltip.callbacks = {title: x => dmy(x[0].raw.d), label: x => x.dataset.label + ': ' + K.nf(x.raw.y, 1) + ' nghìn tấn', footer: () => 'Nguồn: WiData, số nước xuất khẩu báo cáo'};
      const cv = K.canvas(body, 320); const ch = K.mk(cv, {type: 'line', data: {datasets: names.map(n => ({label: n, data: M.tonnes[n].filter(r => ms(r[0]) >= mn).map(r => ({x: ms(r[0]), y: r[1] / 1e3, d: r[0]})), borderColor: col[n] || '#1D2678', backgroundColor: col[n] || '#1D2678', pointRadius: 0, borderWidth: 2}))}, options: opt, plugins: [eventPlugin(state)]});
      eventHover(cv, ch, state);
    };
    K.seg(bar, [[3, '3N'], [5, '5N'], [0, 'Tất cả']], years, y => { years = +y; draw(); });
    K.seg(bar, [['on', 'Mốc chính sách'], ['off', 'Ẩn mốc']], 'on', m => { state.on = m === 'on'; draw(); });
    K.csvBtn(bar, 'hrc-mirror', () => [['Tháng', ...names.map(n => n + ' (tấn)')], ...[...new Set(names.flatMap(n => M.tonnes[n].map(r => r[0])))].sort().map(p => [p, ...names.map(n => (M.tonnes[n].find(r => r[0] === p) || [])[1] ?? '')])]);
    draw();
  }
  if (M.cn_usd_m?.length) {
    K.add({hrc_cn_mirror: {name: 'Trung Quốc báo cáo xuất HS 7208 + 7225 sang Việt Nam', unit: 'triệu USD', freq: 'M', source: 'WiData (hải quan Trung Quốc)', status: 'actual', pts: M.cn_usd_m,
      method: 'Giá trị USD do Trung Quốc báo cáo; không có khối lượng. Gồm HS 7225 (thép hợp kim cán phẳng) vì giai đoạn 2018–2021 HRC Trung Quốc sang Việt Nam khai chủ yếu dưới mã hợp kim bo.'}});
    K.draw(g, {kind: 'barYoy', key: 'hrc_cn_mirror', title: 'Trung Quốc báo cáo xuất thép cán nóng sang Việt Nam (giá trị)', id: 'th-hrc-cn', years: 5});
  }
}

/* ---------- 3.5.1 HRC được tiêu thụ ở đâu (sơ đồ gọn) ---------- */
function usesMap(g) {
  const G = [['01', 'Cán nguội và tôn mạ', ['CRC', 'Tôn mạ', 'Tôn màu', 'Sản phẩm gia dụng']], ['02', 'Ống thép', ['Ống thép hàn', 'Ống hộp', 'Ống công nghiệp']],
    ['03', 'Gia công cơ khí và kết cấu', ['Kết cấu thép', 'Máy móc', 'Thiết bị công nghiệp']], ['04', 'Sản xuất công nghiệp', ['Ô tô', 'Container', 'Đóng tàu', 'Sản phẩm thép chế tạo khác']]];
  const c = K.el('div', 'card cn-card cn-wide hrc-uses'); c.dataset.blockId = 'th-hrc-uses';
  c.innerHTML = `<div class="chart-title">HRC được tiêu thụ ở đâu?</div><div class="hrc-uses-row"><div class="hrc-uses-src"><b>HRC</b><span>thép cán nóng dạng cuộn</span></div><div class="hrc-uses-ar" aria-hidden="true"></div><div class="hrc-uses-grid">` +
    G.map(([n, t, xs]) => `<div class="hrc-uses-g"><span>${n}</span><b>${K.esc(t)}</b><small>${xs.map(K.esc).join(' · ')}</small></div>`).join('') +
    `</div></div><div class="pw-src cn-src">Ứng dụng tùy mác thép, độ dày và quy cách HRC; chưa có số xác thực về tỷ trọng tiêu thụ theo nhóm.</div>`;
  c.querySelector('.pw-src').dataset.tidied = c.querySelector('.pw-src').innerHTML;
  g.append(c);
}

function build(host) {
  if (host.dataset.built) return;
  K = window.SteelChina?.kit; H = window.STEEL_HRC; if (!K || !H || !window.Chart) return;
  host.dataset.built = '1';
  const root = K.el('div', 'cn-wrap hrc-wrap'); host.append(root);
  kpis(root);
  let g = K.section(root, 'hrc-31', '3.1', 'Cân đối cung cầu HRC'); vsaSales(g); hpgSales(g); K.drop(g);
  g = K.section(root, 'hrc-33', '3.3', 'Giá HRC và cạnh tranh với hàng nhập khẩu'); priceChart(g); premium(g); K.drop(g);
  g = K.section(root, 'hrc-34', '3.4', 'Nhập khẩu HRC và dịch chuyển nguồn cung'); importCharts(g); netImports(g); importHeat(g); mirrorChart(g); K.drop(g);
  g = K.section(root, 'hrc-35', '3.5', 'Nhu cầu HRC từ các ngành hạ nguồn'); usesMap(g); K.drop(g);
  // Hàng lẻ: card cuối chiếm cả hàng.
  root.querySelectorAll('.cn-grid').forEach(gr => { let run = 0; [...gr.children].forEach(c => { if (c.matches('.cn-wide')) { if (run % 2) c.previousElementSibling?.classList.add('cn-wide'); run = 0; } else run++; });
    if (run % 2) [...gr.children].reverse().find(c => c.matches('.cn-card'))?.classList.add('cn-wide'); });
}
window.SteelHRC = {build};
})();
