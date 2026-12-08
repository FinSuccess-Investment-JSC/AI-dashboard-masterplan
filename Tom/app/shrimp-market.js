/* Tôm › Bức tranh ngành (01/12/2026): biểu đồ Thị trường thế giới / Thị trường Việt Nam từ window.SHRIMP_MARKET
   (scripts/build_shrimp_market.py: WiData lưu nguyên văn, FRED, bảng nguồn công khai có URL + trích dẫn).
   Card nào không có dữ liệu thì gỡ card (không để thẻ trống); thiếu dữ liệu báo trong chat, không ghi lên trang. */
(() => {
'use strict';
if (document.body.dataset.seafoodLine !== 'shrimp') return;
const D = window.SHRIMP_MARKET, B = D?.blocks || {};
const NAVY = '#1D2678', RED = '#d32f2f', GOLD = '#c29100', TEAL = '#27af95', GREY = '#8a93a6', PLUM = '#861C52', LIGHT = '#9aa5d8';
const ORG = {VN: ['Việt Nam', NAVY], IN: ['Ấn Độ', GOLD], EC: ['Ecuador', RED]};
const nf = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const mon = m => 'T' + Number(m.slice(5, 7)) + '/' + m.slice(2, 4);
const day = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4);
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const card = id => document.querySelector(`[data-block-id="${id}"]`);
const drop = id => card(id)?.remove();
const src = (c, text) => { if (!c.querySelector(':scope>.pw-src')) c.append(make('div', 'pw-src', 'Nguồn: ' + text)); };
const charts = {};
const font = {family: 'Inter, Arial, sans-serif', size: 11};

function seg(c, opts, on, cb) {
  const w = make('div', 'ctl shm-ctl');
  opts.forEach(([k, t]) => { const b = make('button', k === on ? 'on' : '', t); b.type = 'button'; b.onclick = () => { w.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); cb(k); }; w.append(b); });
  c.querySelector('.shm-ctls')?.append(w);
  return w;
}
function draw(key, host, cfg) {
  if (typeof Chart === 'undefined' || !host) return;
  charts[key]?.destroy();
  let cv = host.querySelector('canvas'); if (!cv) { cv = document.createElement('canvas'); host.append(cv); }
  cfg.options = Object.assign({responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false},
    plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, boxHeight: 10, font}}, tooltip: {backgroundColor: NAVY, padding: 10, cornerRadius: 8}}}, cfg.options || {});
  charts[key] = new Chart(cv, cfg);
}
const axis = (title, extra) => Object.assign({grid: {color: 'rgba(29,38,120,.07)'}, ticks: {font}, title: {display: !!title, text: title, font}}, extra || {});
const xAxis = (extra) => Object.assign({grid: {display: false}, ticks: {font, maxRotation: 0, autoSkip: true, maxTicksLimit: 12}}, extra || {});
function table(c, head, rows) {
  const t = c.querySelector('table'); if (!t) return;
  t.innerHTML = '<thead><tr>' + head.map(h => `<th>${h}</th>`).join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(x => `<td>${x}</td>`).join('') + '</tr>').join('') + '</tbody>';
}

/* (a) ts-74 Giá nguyên liệu thức ăn tôm: khô đậu (USD/tấn, trục trái) và ngô (US cent/bushel, trục phải). */
{const c = card('ts-74'), F = B.feed?.series;
 if (c && F?.soymeal?.length) {
  const all = [...new Set([...F.soymeal, ...F.corn].map(r => r[0]))].sort(), sm = Object.fromEntries(F.soymeal), co = Object.fromEntries(F.corn || []);
  const last = all.at(-1), back = (n) => { const d = new Date(last + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - n); return d.toISOString().slice(0, 10); };
  const render = k => {
   const from = k === 'all' ? '' : back(+k), ds = all.filter(d => d >= from);
   draw('feed', c.querySelector('.shm-cv'), {type: 'line', data: {labels: ds.map(day), datasets: [
     {label: 'Bã đậu nành (USD/tấn)', data: ds.map(d => sm[d] ?? null), borderColor: NAVY, backgroundColor: NAVY, borderWidth: 2, pointRadius: 0, spanGaps: true, yAxisID: 'y'},
     {label: 'Ngô (US cent/bushel)', data: ds.map(d => co[d] ?? null), borderColor: GOLD, backgroundColor: GOLD, borderWidth: 2, pointRadius: 0, spanGaps: true, yAxisID: 'y1'}]},
    options: {scales: {x: xAxis(), y: axis('USD/tấn'), y1: axis('US cent/bushel', {position: 'right', grid: {display: false}})}}});
  };
  seg(c, [['6', '6 tháng'], ['12', '1 năm'], ['36', '3 năm'], ['all', 'Tất cả']], '12', render); render('12');
  table(c, ['Ngày', 'Bã đậu nành (USD/tấn)', 'Ngô (US cent/bushel)'], all.slice().reverse().map(d => [day(d), nf(sm[d], 1), nf(co[d], 2)]));
  src(c, 'WiData · CBOT, hợp đồng tương lai bã đậu nành và ngô · giá đóng cửa cuối tuần');
 } else drop('ts-74');}

/* (c) ts-70 Giá nhập khẩu tôm theo nước xuất xứ, từng thị trường nhập khẩu. */
{const c = card('ts-70'), IP = B.import_price?.markets || {}, US = B.us_price || null;
 const MK = [['US', 'Mỹ'], ['JP', 'Nhật Bản'], ['KR', 'Hàn Quốc'], ['EU', 'EU']].filter(([k]) => k === 'US' ? US && Object.keys(US).length : IP[k]);
 const series = k => k === 'US' ? US : IP[k];
 if (c && MK.length) {
  const render = k => {
   const S = series(k), orgs = Object.keys(ORG).filter(o => S[o]?.length), ms = [...new Set(orgs.flatMap(o => S[o].map(r => r[0])))].sort().slice(-36);
   const at = o => Object.fromEntries(S[o].map(r => [r[0], r[3]]));
   draw('imp', c.querySelector('.shm-cv'), {type: 'line', data: {labels: ms.map(mon), datasets: orgs.map(o => ({label: ORG[o][0], data: ms.map(m => at(o)[m] ?? null), borderColor: ORG[o][1], backgroundColor: ORG[o][1], borderWidth: o === 'VN' ? 2.6 : 1.8, pointRadius: 0, spanGaps: false}))},
    options: {scales: {x: xAxis(), y: axis('USD/kg', {beginAtZero: false})}}});
   table(c, ['Tháng', ...orgs.map(o => ORG[o][0] + ' (USD/kg)')], ms.slice().reverse().map(m => [mon(m), ...orgs.map(o => nf(at(o)[m], 2))]));
  };
  seg(c, MK, MK[0][0], render); render(MK[0][0]);
  src(c, 'WiData (Eurostat, Hải quan Nhật, Hải quan Hàn Quốc)' + (US ? ', US Census Bureau' : '') + '; FRED (tỷ giá)');
 } else drop('ts-70');}

/* (b) ts-73 Giá xuất khẩu tôm Việt Nam theo thị trường = đơn giá nước nhập khẩu ghi nhận hàng từ Việt Nam. */
{const c = card('ts-73'), IP = B.import_price?.markets || {}, US = B.us_price || null;
 const MK = [['US', 'Mỹ', NAVY], ['KR', 'Hàn Quốc', RED], ['JP', 'Nhật Bản', GOLD], ['EU', 'EU', TEAL]].map(([k, n, col]) => [k, n, col, (k === 'US' ? US?.VN : IP[k]?.VN) || []]).filter(x => x[3].length);
 if (c && MK.length) {
  const ms = [...new Set(MK.flatMap(x => x[3].map(r => r[0])))].sort().slice(-36), at = x => Object.fromEntries(x[3].map(r => [r[0], r[3]]));
  draw('vnp', c.querySelector('.shm-cv'), {type: 'line', data: {labels: ms.map(mon), datasets: MK.map(x => ({label: x[1], data: ms.map(m => at(x)[m] ?? null), borderColor: x[2], backgroundColor: x[2], borderWidth: 2, pointRadius: 0}))},
   options: {scales: {x: xAxis(), y: axis('USD/kg', {beginAtZero: false})}}});
  table(c, ['Tháng', ...MK.map(x => x[1] + ' (USD/kg)')], ms.slice().reverse().map(m => [mon(m), ...MK.map(x => nf(at(x)[m], 2))]));
  src(c, 'WiData (Eurostat, Hải quan Nhật, Hải quan Hàn Quốc)' + (US ? ', US Census Bureau' : '') + '; FRED (tỷ giá)');
 } else drop('ts-73');}

/* (d) ts-71 Xuất khẩu tôm theo nước và sản phẩm: Kim ngạch / Sản lượng / Giá bình quân. */
{const c = card('ts-71'), X = B.export_by_country || {};
 const CS = [['VN', 'Việt Nam'], ['IN', 'Ấn Độ'], ['EC', 'Ecuador']].filter(([k]) => X[k] && Object.values(X[k].parts || {}).some(a => a.length));
 if (c && CS.length) {
  let cty = CS[0][0], met = 'value';
  const render = () => {
   const P = X[cty].parts, names = Object.keys(P), ms = [...new Set(names.flatMap(n => P[n].map(r => r[0])))].sort().slice(-36);
   const col = [NAVY, LIGHT, GREY], idx = {value: 1, kg: 2}, at = (n, m) => P[n].find(r => r[0] === m);
   if (met === 'price') {
    const tot = m => { let v = 0, k = 0; names.forEach(n => { const r = at(n, m); if (r && r[2]) { v += r[1]; k += r[2]; } }); return k ? v / k : null; };
    const ds = names.filter(n => P[n].some(r => r[2])).map((n, i) => ({type: 'line', label: X[cty].labels[n], data: ms.map(m => { const r = at(n, m); return r && r[2] ? r[1] / r[2] : null; }), borderColor: col[i], backgroundColor: col[i], borderWidth: 2, pointRadius: 0}));
    if (ds.length > 1) ds.push({type: 'line', label: 'Bình quân', data: ms.map(tot), borderColor: RED, backgroundColor: RED, borderWidth: 2, borderDash: [4, 3], pointRadius: 0});
    draw('xc', c.querySelector('.shm-cv'), {type: 'line', data: {labels: ms.map(mon), datasets: ds}, options: {scales: {x: xAxis(), y: axis('USD/kg', {beginAtZero: false})}}});
   } else {
    const div = met === 'value' ? 1e6 : 1e6, unit = met === 'value' ? 'triệu USD' : 'nghìn tấn';
    draw('xc', c.querySelector('.shm-cv'), {type: 'bar', data: {labels: ms.map(mon), datasets: names.map((n, i) => ({label: X[cty].labels[n], data: ms.map(m => { const r = at(n, m); return r && r[idx[met]] != null ? r[idx[met]] / div : null; }), backgroundColor: col[i], borderRadius: 2, stack: 's'}))},
     options: {scales: {x: xAxis({stacked: true}), y: axis(unit, {stacked: true})}}});
   }
   const kg = hasKg(cty); table(c, ['Tháng', ...names.flatMap(n => [X[cty].labels[n] + ' (triệu USD)', ...(kg ? [X[cty].labels[n] + ' (tấn)'] : [])])], ms.slice().reverse().map(m => [mon(m), ...names.flatMap(n => { const r = at(n, m); return [nf(r?.[1] / 1e6, 1), ...(kg ? [nf(r?.[2] / 1e3, 0)] : [])]; })]));
  };
  const hasKg = k => Object.values(X[k].parts).some(a => a.some(r => r[2]));
  let mseg;
  const sync = () => { const ok = hasKg(cty); mseg.hidden = !ok; if (!ok && met !== 'value') { met = 'value'; mseg.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === 0)); } };
  seg(c, CS, cty, k => { cty = k; sync(); render(); });
  mseg = seg(c, [['value', 'Kim ngạch'], ['kg', 'Sản lượng'], ['price', 'Giá bình quân']], met, k => { met = k; render(); });
  sync(); render();
  src(c, [...new Set(CS.map(([k]) => X[k].source))].join('; '));
 } else drop('ts-71');}

/* (e) ts-72 Kim ngạch xuất khẩu tôm Việt Nam theo tháng, so cùng tháng các năm. */
{const c = card('ts-72'), V = B.vn_monthly;
 if (c && V?.total?.length) {
  // 08/12/2026: cột 4 = data_status. Số đọc từ biểu đồ (chart_digitized) và sơ bộ (preliminary) vẽ nhạt hơn, ghi trong tooltip và ghi chú.
  const tot = Object.fromEntries(V.total.map(r => [r[0], r[1]])), st = Object.fromEntries(V.total.map(r => [r[0], r[3] || 'reported']));
  const years = [...new Set(V.total.map(r => r[0].slice(0, 4)))].sort().slice(-3);
  const col = {[years[0]]: '#c8cde6', [years[1]]: LIGHT, [years[2]]: NAVY};
  const ST = {chart_digitized: 'đọc từ biểu đồ của nguồn', preliminary: 'số sơ bộ', calculated: 'tính từ hai số lũy kế VASEP', reported_rounded: 'số công bố đã làm tròn'};
  const soft = st => st === 'chart_digitized' || st === 'preliminary';
  const key = (y, i) => `${y}-${String(i + 1).padStart(2, '0')}`;
  const ds = years.map(y => ({label: y, data: Array.from({length: 12}, (_, i) => { const v = tot[key(y, i)]; return v != null ? v / 1e6 : null; }),
   backgroundColor: Array.from({length: 12}, (_, i) => soft(st[key(y, i)]) ? col[y] + '80' : col[y]),
   borderColor: Array.from({length: 12}, (_, i) => soft(st[key(y, i)]) ? col[y] : 'transparent'),
   borderWidth: Array.from({length: 12}, (_, i) => soft(st[key(y, i)]) ? 1.5 : 0), borderDash: [3, 2], borderRadius: 2}));
  draw('vnx', c.querySelector('.shm-cv'), {type: 'bar', data: {labels: Array.from({length: 12}, (_, i) => 'T' + String(i + 1).padStart(2, '0')), datasets: ds},
   options: {scales: {x: xAxis(), y: axis('triệu USD')}, plugins: {tooltip: {callbacks: {
    label: x => `${x.dataset.label}: ${nf(x.raw, 1)} triệu USD` + (ST[st[key(x.dataset.label, x.dataIndex)]] ? ` (${ST[st[key(x.dataset.label, x.dataIndex)]]})` : '')}}}}});
  const fmt = m => 'T' + Number(m.slice(5)) + '/' + m.slice(2, 4);
  const lst = k => V.total.filter(r => r[3] === k && years.includes(r[0].slice(0, 4))).map(r => fmt(r[0]));
  const dg = lst('chart_digitized'), pr = lst('preliminary');
  if ((dg.length || pr.length) && !c.querySelector('.shm-st-note')) {
   const parts = [dg.length && `${dg.join(', ')} đọc từ biểu đồ của nguồn (sai số vài triệu USD)`, pr.length && `${pr.join(', ')} là số sơ bộ`].filter(Boolean);
   const n = make('div', 'pg-note shm-st-note', 'Cột nhạt viền đứt: ' + parts.join('; ') + '.'); n.style.cssText = 'font-size:11.5px;color:#5b6478;margin:6px 0 0';
   c.querySelector('.shm-cv')?.after(n);
  }
  table(c, ['Tháng', ...years.map(y => y + ' (triệu USD)')], Array.from({length: 12}, (_, i) => ['T' + (i + 1), ...years.map(y => { const v = tot[key(y, i)]; return v == null ? '—' : nf(v / 1e6, 1) + (soft(st[key(y, i)]) ? (st[key(y, i)] === 'preliminary' ? ' (sơ bộ)' : ' (đọc biểu đồ)') : ''); })]));
  src(c, V.source || 'VASEP');
 } else drop('ts-72');}

window.SHRIMP_CHARTS = charts;
})();
