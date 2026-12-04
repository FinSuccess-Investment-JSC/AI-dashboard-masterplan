/* Thép › Bức tranh ngành › 01 Toàn ngành › Đầu ra — Xuất khẩu sắt thép theo thị trường (04/12/2026).
   Dữ liệu: window.STEEL_PUBLIC
     export_markets.xk_total_wi tổng kim ngạch XK sắt thép (Hải quan qua WiData, tháng)
     export_markets.xk_*        XK sắt thép các loại sang từng nước (Hải quan qua WiData, bảng 87; data/steel-wi-contract.json → export_markets)
     commodity.hrc_us           giá HRC Mỹ (CME, bảng giá hàng hóa Vĩ mô FinSuccess, phiên cuối tháng)
   Bộ chart dùng chung window.SteelChina.kit. Chỉ số thật; "Khác" = tổng − các nước đã liệt kê, chỉ tháng có đủ cả hai. Không nhận định. */
(() => {
'use strict';
let K = null;
const ym = d => d.slice(0, 7);
const TOP = 8;

function series() {
  const B = window.STEEL_PUBLIC?.blocks || {}, out = {};
  // Tổng và từng thị trường cùng một nguồn (Hải quan qua WiData) để "Khác" và cơ cấu % khớp kỳ; tổng WiData trùng số Cục Hải quan ở 1.5.
  const mk = B.export_markets?.series || {}, tot = mk.xk_total_wi;
  if (tot?.records?.length) out.xk_total = {name: 'Xuất khẩu sắt thép', unit: 'triệu USD', freq: 'M', source: 'Hải quan qua WiData', status: 'actual',
    pts: tot.records.filter(r => K.fin(r.value)).map(r => [ym(r.date), r.value])};
  Object.entries(mk).forEach(([k, s]) => { if (k !== 'xk_total_wi' && s.records?.length) out[k] = {name: s.name, unit: 'triệu USD', freq: 'M', source: 'Hải quan qua WiData', status: 'actual',
    pts: s.records.filter(r => K.fin(r.value)).map(r => [ym(r.date), r.value])}; });
  const us = B.commodity?.series?.hrc_us;
  if (us?.records?.length) out.hrc_us_px = {name: 'HRC Mỹ (CME, hợp đồng gần)', unit: 'USD/tấn ngắn', freq: 'M', source: 'CME qua bảng giá hàng hóa Vĩ mô FinSuccess', status: 'actual',
    pts: us.records.filter(r => K.fin(r.value)).map(r => [ym(r.date), r.value])};
  return out;
}
const sum12 = s => s.pts.slice(-12).reduce((a, p) => a + p[1], 0);

/* Theo tháng, so các năm: cột nhóm T1–T12, mỗi năm một màu. */
function yearBars(g, s) {
  const {bar, body} = K.card(g, {title: 'Xuất khẩu sắt thép theo tháng, so các năm', id: 'th-xk-season', src: s.source, last: K.longLab(s.pts.at(-1)[0], 'M')});
  const ys = [...new Set(s.pts.map(p => +p[0].slice(0, 4)))].sort(), lastY = ys.at(-1), m = new Map(s.pts);
  let n = 4;
  const COL = ['#c3c9d6', '#9aa3b2', '#2a9fa3', '#c98a00', '#1D2678'];
  const draw = () => {
    const yrs = ys.slice(-n), opt = K.baseOpts('triệu USD');
    opt.plugins.tooltip.callbacks = {title: x => 'Tháng ' + (x[0].dataIndex + 1), label: x => x.dataset.label + ': ' + K.nf(x.raw, 1) + ' triệu USD', footer: () => 'Nguồn: ' + s.source};
    K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: Array.from({length: 12}, (_, i) => 'T' + (i + 1)),
      datasets: yrs.map((y, i) => ({label: String(y), data: Array.from({length: 12}, (_, j) => m.get(y + '-' + String(j + 1).padStart(2, '0')) ?? null),
        backgroundColor: y === lastY ? COL[4] : COL[Math.max(0, COL.length - 1 - (yrs.length - i))], borderRadius: 2}))}, options: opt});
  };
  K.seg(bar, [[3, '3 năm'], [4, '4 năm'], [5, '5 năm']], n, v => { n = +v; draw(); });
  K.csvBtn(bar, 'xk-sat-thep-theo-thang', K.seriesCsv(['xk_total']));
  draw();
}

/* Một thị trường: tháng hoặc lũy kế từ đầu năm, cột + so cùng kỳ (trục phải). */
function marketYtd(g, keys) {
  const S = K.S, first = S(keys[0]);
  const {bar, body, c} = K.card(g, {title: 'Xuất khẩu sắt thép sang từng thị trường', id: 'th-xk-mkt', wide: true, src: first.source, last: K.longLab(first.pts.at(-1)[0], 'M'),
    note: 'Lũy kế = cộng các tháng từ tháng 1 đến tháng đang xem của cùng năm; so cùng kỳ = lũy kế năm nay so lũy kế cùng tháng năm trước. Tháng nguồn không có số coi như không có, không nội suy.'});
  let key = keys[0], mode = 'ytd', years = 5;
  const draw = () => {
    const s = S(key), m = new Map(s.pts);
    const all = [...m.keys()].sort(), from = +all.at(-1).slice(0, 4) - years + 1;
    const months = [];
    for (let y = +all[0].slice(0, 4); y <= +all.at(-1).slice(0, 4); y++) for (let j = 1; j <= 12; j++) { const d = y + '-' + String(j).padStart(2, '0'); if (d >= all[0] && d <= all.at(-1)) months.push(d); }
    const ytd = new Map(); let acc = 0, cy = null;
    months.forEach(d => { const y = d.slice(0, 4); if (y !== cy) { acc = 0; cy = y; } acc += m.get(d) || 0; ytd.set(d, acc); });
    const val = mode === 'ytd' ? ytd : new Map(months.map(d => [d, m.get(d) ?? null]));
    const yoy = d => { const p = (+d.slice(0, 4) - 1) + d.slice(4), a = val.get(d), b = val.get(p); return K.fin(a) && K.fin(b) && b > 0 ? (a / b - 1) * 100 : null; };
    const shown = months.filter(d => +d.slice(0, 4) >= from);
    const opt = K.baseOpts('triệu USD');
    opt.scales.y2 = {position: 'right', grid: {display: false}, border: {display: false}, ticks: {color: '#c98a00', font: {size: 11}, callback: v => v + '%'}};
    opt.plugins.tooltip.callbacks = {title: x => K.longLab(shown[x[0].dataIndex], 'M'), label: x => x.datasetIndex ? 'So cùng kỳ: ' + K.pct(x.raw) : (mode === 'ytd' ? 'Lũy kế: ' : 'Tháng: ') + K.nf(x.raw, 1) + ' triệu USD', footer: () => 'Nguồn: ' + s.source};
    K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: shown.map(d => K.lab(d, 'M')), datasets: [
      {label: (mode === 'ytd' ? 'Lũy kế từ đầu năm' : 'Theo tháng') + ' — ' + s.name, data: shown.map(d => val.get(d)), backgroundColor: '#5BB8E8', borderRadius: 2, yAxisID: 'y'},
      {type: 'line', label: 'So cùng kỳ (%, trục phải)', data: shown.map(yoy), borderColor: '#c98a00', backgroundColor: '#c98a00', pointRadius: 0, borderWidth: 1.6, yAxisID: 'y2', spanGaps: false}]}, options: opt});
  };
  const pick = K.el('select', 'cn-pick'); pick.setAttribute('aria-label', 'Chọn thị trường');
  keys.forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = S(k).name; pick.append(o); });
  pick.addEventListener('change', () => { key = pick.value; draw(); }); bar.append(pick);
  K.seg(bar, [['ytd', 'Lũy kế'], ['m', 'Tháng']], mode, v => { mode = v; draw(); });
  K.seg(bar, [[3, '3N'], [5, '5N'], [9, 'Tất cả']], years, v => { years = +v; draw(); });
  K.csvBtn(bar, 'xk-sat-thep-thi-truong', () => K.seriesCsv([key])());
  draw();
}

/* Xếp hạng thị trường: lũy kế năm nay so cùng kỳ năm trước (cùng số tháng). */
function rankYtd(g, keys) {
  const ss = keys.map(K.S).filter(Boolean);
  const last = ss.map(s => s.pts.at(-1)[0]).sort().at(-1), y = +last.slice(0, 4), mth = +last.slice(5, 7);
  const sumY = (s, yr) => s.pts.filter(p => +p[0].slice(0, 4) === yr && +p[0].slice(5, 7) <= mth).reduce((a, p) => a + p[1], 0);
  const rows = ss.map(s => [s.name, sumY(s, y), sumY(s, y - 1)]).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const {bar, body} = K.card(g, {title: `Thị trường xuất khẩu sắt thép lớn nhất, ${mth} tháng đầu năm`, id: 'th-xk-rank', src: ss[0].source, last: K.longLab(last, 'M')});
  const opt = K.baseOpts(''); opt.indexAxis = 'y';
  opt.scales = {x: {grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B', font: {size: 11}}, title: {display: true, text: 'triệu USD', color: '#64748B', font: {size: 11}}}, y: {grid: {display: false}, ticks: {color: '#303540', font: {size: 11.5}}}};
  opt.plugins.tooltip.callbacks = {label: x => x.dataset.label + ': ' + K.nf(x.raw, 1) + ' triệu USD', afterBody: x => { const r = rows[x[0].dataIndex]; return r[2] > 0 ? ['So cùng kỳ: ' + K.pct((r[1] / r[2] - 1) * 100)] : []; }, footer: () => 'Nguồn: ' + ss[0].source};
  K.mk(K.canvas(body, Math.max(300, rows.length * 24 + 50)), {type: 'bar', data: {labels: rows.map(r => r[0]), datasets: [
    {label: `${mth} tháng ${y}`, data: rows.map(r => r[1]), backgroundColor: '#1D2678', borderRadius: 3},
    {label: `${mth} tháng ${y - 1}`, data: rows.map(r => r[2]), backgroundColor: '#c3c9d6', borderRadius: 3}]}, options: opt});
  K.csvBtn(bar, 'xk-sat-thep-xep-hang', () => [['Thị trường', `${mth} tháng ${y}`, `${mth} tháng ${y - 1}`], ...rows, [], ['Nguồn', ss[0].source]]);
}

function build(host) {
  if (host.dataset.built) return;
  K = window.SteelChina?.kit; if (!K || !window.STEEL_PUBLIC || !window.Chart) return;
  const all = series(); if (!all.xk_total) return;
  host.dataset.built = '1';
  const mkKeys = Object.keys(all).filter(k => /^xk_(?!total)/.test(k)).sort((a, b) => sum12(all[b]) - sum12(all[a]));
  // Cơ cấu: TOP nước lớn nhất 12 tháng gần nhất + "Khác" = tổng − các nước đã liệt kê (chỉ tháng tổng có số).
  const top = mkKeys.slice(0, TOP), totM = new Map(all.xk_total.pts);
  const tm = top.map(k => new Map(all[k].pts)), lastMk = top.map(k => all[k].pts.at(-1)[0]).sort().at(-1);
  const restPts = [...totM.keys()].filter(d => d >= '2018-01' && d <= lastMk).map(d => {
    const v = totM.get(d) - tm.reduce((a, m) => a + (m.get(d) || 0), 0); return v >= 0 ? [d, v] : null; }).filter(Boolean);
  all.xk_other = {name: 'Khác', unit: 'triệu USD', freq: 'M', source: 'Hải quan qua WiData', status: 'derived', method: 'Tổng kim ngạch trừ các thị trường đã liệt kê', pts: restPts};
  // Bản cho cột chồng: tháng nguồn không ghi số của một nước = 0 (để cơ cấu % không bị khuyết cả tháng).
  top.forEach((k, i) => { all['xk_s_' + k] = {...all[k], pts: restPts.map(([d]) => [d, tm[i].get(d) || 0])}; });
  K.add(all);
  const root = K.el('div', 'cn-grid xk-grid'); host.append(root);
  K.draw(root, {kind: 'barYoy', key: 'xk_total', title: 'Kim ngạch xuất khẩu sắt thép theo tháng', id: 'th-xk-total', years: 5, digits: 1});
  yearBars(root, all.xk_total);
  K.draw(root, {kind: 'stacked', keys: [...top.map(k => 'xk_s_' + k), 'xk_other'], csv: 'xk-sat-thep-co-cau', title: 'Xuất khẩu sắt thép theo thị trường', id: 'th-xk-stack', wide: true, years: 5,
    note: `${TOP} thị trường lớn nhất 12 tháng gần nhất (số Hải quan theo nước qua WiData); "Khác" = tổng kim ngạch Hải quan trừ các thị trường đã liệt kê (tháng nguồn không ghi số cho một nước tính là không xuất). Cơ cấu % theo tổng.`});
  marketYtd(root, mkKeys);
  rankYtd(root, mkKeys);
  if (all.hrc_us_px) K.draw(root, {kind: 'lines', keys: ['hrc_us_px'], title: 'Giá thép cán nóng HRC tại Mỹ', id: 'th-xk-hrcus', years: 5, digits: 0,
    note: 'Hợp đồng tương lai HRC Midwest (CME), phiên cuối mỗi tháng; đơn vị USD/tấn ngắn (907 kg).'});
  // Hàng lẻ: card cuối chiếm cả hàng.
  const cards = [...root.children]; let run = 0; cards.forEach(c => { if (c.matches('.cn-wide')) { if (run % 2) c.previousElementSibling?.classList.add('cn-wide'); run = 0; } else run++; });
  if (run % 2) cards.at(-1).classList.add('cn-wide');
}
window.SteelExport = {build};
})();
