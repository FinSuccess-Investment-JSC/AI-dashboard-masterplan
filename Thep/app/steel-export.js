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
    // Lũy kế chỉ có giá trị khi đủ mọi tháng từ T1 tới tháng đang xem (tháng nguồn thiếu → để trống, không coi là 0).
    const ytd = new Map(); let acc = 0, cy = null, okY = true, exp = 1;
    months.forEach(d => { const y = d.slice(0, 4); if (y !== cy) { acc = 0; cy = y; okY = true; exp = 1; } if (+d.slice(5, 7) !== exp || !m.has(d)) okY = false; if (okY) acc += m.get(d); exp++; ytd.set(d, okY ? acc : null); });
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
  // Cùng một cửa sổ tháng cho mọi nước: tháng mới nhất mà tất cả đều có số; nước thiếu tháng nào trong cửa sổ thì không xếp hạng (không coi là 0).
  const last = ss.map(s => s.pts.at(-1)[0]).sort()[0], y = +last.slice(0, 4), mth = +last.slice(5, 7);
  const sumY = (s, yr) => { const mm = new Map(s.pts); let t = 0; for (let j = 1; j <= mth; j++) { const v = mm.get(yr + '-' + String(j).padStart(2, '0')); if (!K.fin(v)) return null; t += v; } return t; };
  const rows = ss.map(s => [s.name, sumY(s, y), sumY(s, y - 1)]).filter(r => r[1] != null).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const {bar, body} = K.card(g, {title: `Thị trường xuất khẩu sắt thép lớn nhất, ${mth} tháng đầu năm`, id: 'th-xk-rank', src: ss[0].source, last: K.longLab(last, 'M')});
  const opt = K.baseOpts(''); opt.indexAxis = 'y';
  opt.scales = {x: {grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B', font: {size: 11}}, title: {display: true, text: 'triệu USD', color: '#64748B', font: {size: 11}}}, y: {grid: {display: false}, ticks: {color: '#303540', font: {size: 11.5}}}};
  opt.plugins.tooltip.callbacks = {label: x => x.dataset.label + ': ' + K.nf(x.raw, 1) + ' triệu USD', afterBody: x => { const r = rows[x[0].dataIndex]; return r[2] > 0 ? ['So cùng kỳ: ' + K.pct((r[1] / r[2] - 1) * 100)] : []; }, footer: () => 'Nguồn: ' + ss[0].source};
  K.mk(K.canvas(body, Math.max(300, rows.length * 24 + 50)), {type: 'bar', data: {labels: rows.map(r => r[0]), datasets: [
    {label: `${mth} tháng ${y}`, data: rows.map(r => r[1]), backgroundColor: '#1D2678', borderRadius: 3},
    {label: `${mth} tháng ${y - 1}`, data: rows.map(r => r[2]), backgroundColor: '#c3c9d6', borderRadius: 3}]}, options: opt});
  K.csvBtn(bar, 'xk-sat-thep-xep-hang', () => [['Thị trường', `${mth} tháng ${y}`, `${mth} tháng ${y - 1}`], ...rows, [], ['Nguồn', ss[0].source]]);
}

/* Kim ngạch xuất nhập khẩu sắt thép theo tháng (gộp th-30 và th-xk-total, 07/12/2026).
   Hai chuỗi xuất khẩu cùng chỉ tiêu nhưng khác nguồn: "Hải quan" (bảng xuất nhập khẩu hằng tháng) và "Hải quan qua WiData"; vài tháng chênh nhẹ → chọn chuỗi bằng nút, không nối thay thế nhau. */
function tradeCard(g, all) {
  const M = window.STEEL_PUBLIC?.blocks?.macro?.series || {};
  const mk = (k, name, who) => { const r = (M[k]?.records || []).filter(x => K.fin(x.value)); return r.length ? {name, unit: 'triệu USD', freq: 'M', source: who, status: 'actual', pts: r.map(x => [ym(x.date), x.value])} : null; };
  const WHO = 'Cục Hải quan · số liệu thống kê xuất nhập khẩu hằng tháng';
  const S = {hq: mk('steel_export', 'Xuất khẩu sắt thép (Hải quan)', WHO), wi: all.xk_total, nk: mk('steel_import', 'Nhập khẩu sắt thép (Hải quan)', WHO)};
  if (!S.hq && !S.wi) return;
  let flow = 'xk', src = S.hq ? 'hq' : 'wi', years = 5;
  const diff = (S.hq && S.wi) ? (() => { const w = new Map(S.wi.pts); return S.hq.pts.filter(([d, v]) => w.has(d) && Math.abs(w.get(d) - v) > 0.5).length; })() : 0;
  const cur = () => flow === 'nk' ? S.nk : S[src];
  const first = cur() || S.wi;
  const {bar, body} = K.card(g, {title: 'Kim ngạch xuất nhập khẩu sắt thép theo tháng', id: 'th-30', wide: true, src: first.source, last: K.longLab(first.pts.at(-1)[0], 'M'),
    note: 'Triệu USD, "sắt thép các loại"; không tách HRC, tôn mạ. Hai chuỗi xuất khẩu (Hải quan và Hải quan qua WiData) chênh nhẹ ở ' + diff + ' tháng chồng nhau: hiển thị riêng từng chuỗi, không nối thay thế nhau; chuỗi WiData bắt đầu từ T1/2018. Nhập khẩu chỉ có từ T1/2023.'});
  const pill = K.el('div', 'pw-src cn-src'); bar.after(pill);
  const setPill = t => { pill.textContent = t; pill.dataset.tidied = t; };
  const season = () => {
    const s = S[src] || S.wi, ys = [...new Set(s.pts.map(p => +p[0].slice(0, 4)))].sort().slice(-Math.min(years || 5, 5) - 1), lastY = ys.at(-1), m = new Map(s.pts);
    const COL = ['#c3c9d6', '#9aa3b2', '#2a9fa3', '#c98a00', '#1D2678'], opt = K.baseOpts('triệu USD');
    opt.plugins.tooltip.callbacks = {title: x => 'Tháng ' + (x[0].dataIndex + 1), label: x => x.dataset.label + ': ' + K.nf(x.raw, 1) + ' triệu USD', footer: () => 'Nguồn: ' + s.source};
    K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: Array.from({length: 12}, (_, i) => 'T' + (i + 1)), datasets: ys.map((y, i) => ({label: String(y), data: Array.from({length: 12}, (_, j) => m.get(y + '-' + String(j + 1).padStart(2, '0')) ?? null),
      backgroundColor: y === lastY ? COL[4] : COL[Math.max(0, COL.length - 1 - (ys.length - 1 - i))], borderRadius: 2}))}, options: opt});
    setPill('Xuất khẩu theo tháng, so các năm · Nguồn: ' + s.source + ' · Kỳ cuối: ' + K.longLab(s.pts.at(-1)[0], 'M'));
  };
  const draw = () => {
    if (flow === 'season') return season();
    const s = cur(); if (!s) { body.innerHTML = '<div class="pw-src cn-src">Chưa có chuỗi này.</div>'; return; }
    const pts = K.cutRange(s.pts, years), yo = K.yoyMap(s), opt = K.baseOpts('triệu USD');
    opt.scales.y2 = {position: 'right', grid: {display: false}, border: {display: false}, ticks: {color: '#c98a00', font: {size: 11}, callback: v => v + '%'}};
    opt.plugins.tooltip.callbacks = {title: x => K.longLab(pts[x[0].dataIndex][0], 'M'), label: x => x.datasetIndex ? 'So cùng kỳ: ' + K.pct(x.raw) : K.nf(x.raw, 1) + ' triệu USD', footer: () => 'Nguồn: ' + s.source};
    K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: pts.map(p => K.lab(p[0], 'M')), datasets: [{label: s.name, data: pts.map(p => p[1]), backgroundColor: flow === 'nk' ? '#1D2678' : '#2a9fa3', borderRadius: 2, yAxisID: 'y'},
      {type: 'line', label: 'So cùng kỳ (%, trục phải)', data: pts.map(p => yo.get(p[0]) ?? null), borderColor: '#c98a00', backgroundColor: '#c98a00', pointRadius: 0, borderWidth: 1.6, yAxisID: 'y2', spanGaps: false}]}, options: opt});
    setPill('Nguồn: ' + s.source + ' · Kỳ cuối: ' + K.longLab(s.pts.at(-1)[0], 'M'));
  };
  K.seg(bar, [['xk', 'Xuất khẩu'], ['nk', 'Nhập khẩu'], ['season', 'So các năm']].filter(([k]) => k !== 'nk' || S.nk), flow, v => { flow = v; draw(); });
  if (S.hq && S.wi) K.seg(bar, [['hq', 'Hải quan'], ['wi', 'Hải quan qua WiData']], src, v => { src = v; draw(); });
  K.seg(bar, [[3, '3N'], [5, '5N'], [0, 'Tất cả']], years, y => { years = +y; draw(); });
  K.csvBtn(bar, 'kim-ngach-xnk-sat-thep', () => {
    const ks = ['hq', 'wi', 'nk'].filter(k => S[k]), dates = [...new Set(ks.flatMap(k => S[k].pts.map(p => p[0])))].sort(), mm = ks.map(k => new Map(S[k].pts));
    return [['Kỳ', ...ks.map(k => S[k].name + ' (triệu USD)')], ...dates.map(d => [d, ...mm.map(m => m.get(d) ?? '')]), [], ['Nguồn', ...ks.map(k => S[k].source)]];
  });
  draw();
}

/* Giá HRC Mỹ: tham chiếu quốc tế, dựng trong tab HRC. */
function hrcUs(g) {
  K = window.SteelChina?.kit; if (!K || !window.STEEL_PUBLIC || !window.Chart || g.dataset.usBuilt) return; g.dataset.usBuilt = '1';
  const s = series().hrc_us_px; if (!s) return;
  K.add({hrc_us_px: s});
  K.draw(g, {kind: 'lines', keys: ['hrc_us_px'], title: 'Giá HRC Mỹ, tham chiếu quốc tế (USD/tấn ngắn)', id: 'th-xk-hrcus', years: 5, digits: 0,
    note: 'Hợp đồng tương lai HRC Midwest (CME), phiên cuối mỗi tháng; đơn vị USD/tấn ngắn (907 kg), khác USD/tấn của giá HRC Việt Nam. Chỉ để tham chiếu mặt bằng giá quốc tế.'});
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
  // "Khác" chỉ tính tháng có đủ tổng và mọi thành phần đã liệt kê; tháng thiếu một thị trường để trống ở cả "Khác" và cột chồng.
  const restPts = [...totM.keys()].filter(d => d >= '2018-01' && d <= lastMk && tm.every(m => K.fin(m.get(d)))).map(d => {
    const v = totM.get(d) - tm.reduce((a, m) => a + m.get(d), 0); return v >= 0 ? [d, v] : null; }).filter(Boolean);
  all.xk_other = {name: 'Khác', unit: 'triệu USD', freq: 'M', source: 'Hải quan qua WiData', status: 'derived', method: 'Tổng kim ngạch trừ các thị trường đã liệt kê', pts: restPts};
  // Bản cho cột chồng: cùng các tháng với "Khác" (đủ tổng và mọi thị trường).
  top.forEach((k, i) => { all['xk_s_' + k] = {...all[k], pts: restPts.map(([d]) => [d, tm[i].get(d)])}; });
  K.add(all);
  const root = K.el('div', 'cn-grid xk-grid'); host.append(root);
  tradeCard(root, all);
  K.draw(root, {kind: 'stacked', keys: [...top.map(k => 'xk_s_' + k), 'xk_other'], csv: 'xk-sat-thep-co-cau', title: 'Xuất khẩu sắt thép theo thị trường', id: 'th-xk-stack', wide: true, years: 5,
    note: `${TOP} thị trường lớn nhất 12 tháng gần nhất (số Hải quan theo nước qua WiData); "Khác" = tổng kim ngạch Hải quan trừ các thị trường đã liệt kê (chỉ tháng đủ số của tất cả; tháng thiếu để trống). Cơ cấu % theo tổng. Kỳ mới nhất: tổng ${K.longLab(all.xk_total.pts.at(-1)[0], 'M')}, chi tiết theo nước ${K.longLab(lastMk, 'M')}.`});
  marketYtd(root, mkKeys);
  rankYtd(root, mkKeys);
  // Hàng lẻ: card cuối chiếm cả hàng.
  const cards = [...root.children]; let run = 0; cards.forEach(c => { if (c.matches('.cn-wide')) { if (run % 2) c.previousElementSibling?.classList.add('cn-wide'); run = 0; } else run++; });
  if (run % 2) cards.at(-1).classList.add('cn-wide');
}
window.SteelExport = {build, hrcUs};
})();
