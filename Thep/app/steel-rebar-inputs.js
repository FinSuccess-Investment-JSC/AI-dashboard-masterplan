/* Thép › Thép xây dựng › 03 Nguyên liệu — Steel Raw Materials Market Tracker (05/12/2026).
   Dữ liệu: window.STEEL_INPUTS (data/steel/rebar/inputs-daily.js ← scripts/build_steel_inputs_daily.py), giá NGÀY, EOD;
   chuỗi bình quân tháng cũ (window.STEEL_REBAR) giữ để đối chiếu, không hiển thị mặc định.
   Quy tắc: thuần visualization, không nhận định; không forward-fill, không nội suy, không nối spot với futures hay các benchmark khác nhau;
   không dán nhãn LIVE/DELAYED khi chưa xác minh độ trễ; khoảng trống > 11 ngày lịch vẽ thành đường đứt. */
(() => {
'use strict';
let K = null, R = null, D = null;
const NAVY = '#1D2678', GOLD = '#c98a00', TEAL = '#2a9fa3', PLUM = '#861C52', GREY = '#9aa3b2', UP = '#2a9d6f', DN = '#d1495b';
const T = s => new Date(s + 'T00:00:00Z');
const ymd = d => d.toISOString().slice(0, 10);
const addDays = (s, n) => ymd(new Date(T(s).getTime() + n * 864e5));
const addMon = (s, n) => { const d = T(s); d.setUTCMonth(d.getUTCMonth() + n); return ymd(d); };
const dm = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(2, 4) : '';
const dmy = s => s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);
const mlab = s => 'T' + (+s.slice(5, 7)) + '/' + s.slice(2, 4);
const diff = (a, b) => Math.round((T(b) - T(a)) / 864e5);
const fin = v => typeof v === 'number' && Number.isFinite(v);

/* ---------- chuẩn hóa chuỗi ---------- */
function daily(key) { const s = D?.series?.[key]; return s && s.d?.length ? {...s, key, freq: 'd'} : null; }
function monthly(keys, label) {
  const ss = keys.map(k => R?.series?.[k]).filter(s => s && s.pts?.length); if (!ss.length) return null;
  const m = ss[0];
  return {key: keys[0], monthly: true, name: label, unit: m.unit, symbol: 'Bình quân tháng', kind: 'ref', bench: m.benchmark || m.name, contract: 'Bình quân tháng đã công bố', price_type: 'monthly average (báo cáo / World Bank)',
    source: [...new Set(ss.map(s => s.source))].join(' · '), url: m.url, d: m.pts.map(p => p[0] + '-15'), v: m.pts.map(p => p[1]), lines: ss.map(s => ({name: s.benchmark || s.name, d: s.pts.map(p => p[0] + '-15'), v: s.pts.map(p => p[1])})), freq: 'm'};
}
const CELLS = [
  {id: 'ore', title: 'Quặng sắt', col: NAVY, opts: [['ore_dce', 'Futures DCE', () => daily('ore_dce')], ['ore_spot', 'Spot TQ', () => daily('ore_spot')], ['ore_wb', 'BQ tháng WB', () => monthly(['iron_ore_wb'], 'Quặng sắt 62% Fe CFR (World Bank, bình quân tháng)')]]},
  {id: 'coal', title: 'Than luyện cốc', col: GOLD, opts: [['coal_spot', 'Spot TQ', () => daily('coal_spot')], ['coal_ref', 'BQ tháng FOB Úc', () => monthly(['coking_usd'], 'Than luyện cốc PLV HCC FOB Úc (bình quân tháng, báo cáo)')]]},
  {id: 'scrap', title: 'Thép phế', col: TEAL, opts: [['scrap_lme', 'LME SC (Thổ Nhĩ Kỳ)', () => daily('scrap_lme')], ['scrap_ref', 'BQ tháng HMS', () => monthly(['hms_vn_usd', 'hms_usd'], 'Thép phế HMS 1/2 80:20 (bình quân tháng, báo cáo)')]]},
  {id: 'rebar', title: 'Giá thép xây dựng Trung Quốc – SHFE Futures', col: PLUM, opts: [['rb_shfe', 'SHFE RB', () => daily('rb_shfe')], ['rebar_spot', 'Spot TQ', () => daily('rebar_spot')], ['billet_ref', 'Phôi CFR ĐNA (BQ tháng)', () => monthly(['billet_usd'], 'Phôi thép CFR Đông Nam Á (bình quân tháng, báo cáo)')]]}];

/* ---------- gộp tuần/tháng ---------- */
function agg(s, f) {
  if (f === 'd' || s.monthly) return {d: s.d, v: s.v, o: s.o, h: s.h, l: s.l, c: s.c};
  const key = f === 'w' ? d => { const t = T(d); const wd = (t.getUTCDay() + 6) % 7; return ymd(new Date(t.getTime() - wd * 864e5)); } : d => d.slice(0, 7);
  const out = {d: [], v: [], o: s.o ? [] : undefined, h: s.o ? [] : undefined, l: s.o ? [] : undefined, c: s.o ? [] : undefined}; let cur = null;
  s.d.forEach((d, i) => { const k = key(d);
    if (k !== cur) { cur = k; out.d.push(d); out.v.push(s.v[i]); if (s.o) { out.o.push(s.o[i]); out.h.push(s.h[i]); out.l.push(s.l[i]); out.c.push(s.c[i]); } }
    else { const j = out.d.length - 1; out.d[j] = d; out.v[j] = s.v[i]; if (s.o) { out.h[j] = Math.max(out.h[j] ?? -Infinity, s.h[i] ?? -Infinity); out.l[j] = Math.min(out.l[j] ?? Infinity, s.l[i] ?? Infinity); out.c[j] = s.c[i]; } } });
  return out;
}
const ma = (v, n) => v.map((_, i) => i + 1 < n ? null : v.slice(i + 1 - n, i + 1).reduce((a, b) => a + b, 0) / n);

/* ---------- thống kê biến động ---------- */
function lastOnOrBefore(d, target, tol) { let lo = 0, hi = d.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (d[m] <= target) { r = m; lo = m + 1; } else hi = m - 1; } return r >= 0 && diff(d[r], target) <= tol ? r : -1; }
function stats(s) {
  const n = s.d.length, last = s.d[n - 1], L = s.v[n - 1];
  const pct = i => i >= 0 && i < n - 1 && fin(s.v[i]) && s.v[i] ? (L / s.v[i] - 1) * 100 : null;
  const chain = i => { if (!s.ret) return pct(i); if (i < 0 || i >= n - 1) return null; let p = 1; for (let j = i + 1; j < n; j++) { if (!fin(s.ret[j])) return null; p *= 1 + s.ret[j] / 100; } return (p - 1) * 100; };
  if (s.monthly) { const mo = lastOnOrBefore(s.d, addMon(last, -1), 10), yo = lastOnOrBefore(s.d, addMon(last, -12), 10); return {'1D': null, '1W': null, '1M': pct(mo), '3M': pct(lastOnOrBefore(s.d, addMon(last, -3), 10)), 'YTD': null, 'YoY': pct(yo)}; }
  const prev = n >= 2 && diff(s.d[n - 2], last) <= 6 ? n - 2 : -1;
  return {'1D': chain(prev), '1W': chain(lastOnOrBefore(s.d, addDays(last, -7), 4)), '1M': chain(lastOnOrBefore(s.d, addMon(last, -1), 5)), '3M': chain(lastOnOrBefore(s.d, addMon(last, -3), 7)),
    'YTD': chain(lastOnOrBefore(s.d, (+last.slice(0, 4) - 1) + '-12-31', 7)), 'YoY': chain(lastOnOrBefore(s.d, addMon(last, -12), 7))};
}
function status(s) {
  const today = ymd(new Date()), age = diff(s.d[s.d.length - 1], today), wd = new Date().getUTCDay();
  if (s.monthly) return age > 75 ? ['STALE', 'bad', `Kỳ cuối ${mlab(s.d[s.d.length - 1])}, quá kỳ cập nhật dự kiến`] : ['BÌNH QUÂN THÁNG', 'na', 'Bình quân tháng đã công bố'];
  if (age > 5) return ['STALE', 'bad', `Quan sát cuối ${dmy(s.d[s.d.length - 1])}, trễ ${age} ngày`];
  if ((wd === 0 || wd === 6) && age <= 3) return ['MARKET CLOSED', 'warn', 'Cuối tuần; giá cuối phiên gần nhất'];
  return s.kind === 'spot' ? ['DAILY SPOT', 'ok', 'Giá đánh giá hằng ngày'] : ['EOD', 'ok', 'Giá cuối phiên / thanh toán hằng ngày'];
}

/* ---------- vẽ ---------- */
const RNG = [['1T', 1], ['3T', 3], ['6T', 6], ['1N', 12], ['3N', 36], ['5N', 60], ['Tất cả', 0]];
const fmtN = (v, u) => K.nf(v, v >= 1000 ? 0 : 1);
function candlePlugin(getData) {
  return {id: 'candles', afterDatasetsDraw(ch) { const dd = getData(); if (!dd) return; const x = ch.scales.x, y = ch.scales.y, a = ch.chartArea, c = ch.ctx; const w = Math.max(1.5, Math.min(11, a.width / dd.n * 0.6));
    c.save(); dd.rows.forEach((r, i) => { if (!r) return; const px = x.getPixelForValue(i), up = r.c >= r.o; c.strokeStyle = c.fillStyle = up ? UP : DN; c.lineWidth = 1;
      c.beginPath(); c.moveTo(px, y.getPixelForValue(r.h)); c.lineTo(px, y.getPixelForValue(r.l)); c.stroke();
      const t = y.getPixelForValue(Math.max(r.o, r.c)), b = y.getPixelForValue(Math.min(r.o, r.c)); c.fillRect(px - w / 2, t, w, Math.max(1, b - t)); }); c.restore(); }};
}

function build(g, ctx) {
  K = ctx.K; R = ctx.R; D = window.STEEL_INPUTS;
  const cells = CELLS.map(c => ({...c, srcs: c.opts.map(([k, lbl, fn]) => ({k, lbl, s: fn()})).filter(o => o.s)})).filter(c => c.srcs.length);
  if (!cells.length) return false;
  const allS = cells.flatMap(c => c.srcs.map(o => o.s));
  const lastTxt = cells.map(c => { const s = c.srcs[0].s; return c.title.split(' ').slice(0, 2).join(' ') + ' ' + (s.monthly ? mlab(s.d.at(-1)) : dmy(s.d.at(-1))); }).join(' · ');
  const {c: card, bar, body} = K.card(g, {title: 'Giá nguyên liệu đầu vào ngành thép', id: 'th-rb-29', wide: true, src: [...new Set(allS.map(s => s.source))].join(' · '), last: lastTxt,
    note: 'Giá NGÀY cuối phiên (EOD), không phải giá trong phiên; khi xem theo tháng, chart lấy giá cuối tháng, còn tab Chu kỳ ngành dùng bình quân tháng của giá ngày; thời điểm giá và thời điểm tải dữ liệu (' + (D?.meta?.built ? dmy(D.meta.built.slice(0, 10)) : '—') + ') hiển thị riêng. Mặc định: quặng sắt DCE Iron Ore Futures (CNY/tấn), than luyện cốc giao ngay Trung Quốc (CNY/tấn), thép phế LME Steel Scrap Futures SC = CFR Thổ Nhĩ Kỳ (USD/tấn), thép thanh vằn SHFE RB (CNY/tấn). Chuỗi futures của WiData là chuỗi liên tục do nhà cung cấp dựng (kỳ hạn/rollover không công bố, không điều chỉnh); SHFE RB: hợp đồng chính = open interest lớn nhất, chưa điều chỉnh rollover, biến động ngày tính trên cùng hợp đồng nên không có bước nhảy giả khi chuyển kỳ hạn. Không nối spot với futures hay các benchmark khác nhau; chuỗi giao ngay bỏ thứ 7/CN vì nhà cung cấp lặp giá, giá lặp trong kỳ nghỉ lễ Trung Quốc là giá nhà cung cấp công bố. Khoảng trống dữ liệu dài hơn 11 ngày vẽ đường đứt. Tuần/Tháng = giá cuối kỳ (với SHFE: nến O/H/L/C theo kỳ). MA tính theo số phiên của chuỗi đang xem. Chưa có: quặng SGX FEF, than SGX ACF/HCF, thép phế LME ST Đài Loan và HMS CFR Đông Á giao ngay, phôi Platts/Mysteel hằng ngày (cần giấy phép dữ liệu hoặc nguồn chặn truy cập); các chuỗi bình quân tháng (World Bank, báo cáo thị trường) giữ làm đối chiếu. Không có dữ liệu trong phiên (LIVE/DELAYED) vì chưa xác minh độ trễ.'});
  const st = {freq: 'd', months: 12, ma: new Set(), index: false};
  const wrap = K.el('div', 'rb-sm'); body.append(wrap);
  const idxBox = K.el('div', 'rb-idx'); idxBox.hidden = true; body.append(idxBox);
  const charts = [], cellState = cells.map(c => ({cell: c, sel: 0, type: 'line', curve: false}));

  const sel = cs => cs.cell.srcs[cs.sel].s;
  const windowed = (a, s) => { const lastD = a.d[a.d.length - 1], from = st.months ? addMon(lastD, -st.months) : ''; let i0 = 0; while (i0 < a.d.length && a.d[i0] <= from) i0++; return Math.max(0, i0 - 0); };
  function series(cs) {
    const s = sel(cs), f = s.monthly ? 'm' : st.freq, a = agg(s, f), i0 = windowed(a, s); return {s, f, a, i0};
  }
  function drawCell(cs, host) {
    const {s, f, a, i0} = series(cs), cc = cs.cell;
    host.querySelectorAll('canvas').forEach(c => Chart.getChart(c)?.destroy());
    const cv = host.querySelector('canvas'), wrapEl = cv.parentElement;
    const lab = f === 'm' ? mlab : dm, labels = [], vals = [], dates = [], rows = [], idxMap = [];
    for (let i = i0; i < a.d.length; i++) {
      if (labels.length && diff(dates[dates.length - 1] || a.d[i - 1], a.d[i]) > 11) { labels.push(''); vals.push(null); dates.push(null); rows.push(null); idxMap.push(null); }
      labels.push(lab(a.d[i])); vals.push(a.v[i]); dates.push(a.d[i]); idxMap.push(i);
      rows.push(a.o && fin(a.o[i]) && fin(a.h[i]) && fin(a.l[i]) && fin(a.c[i]) ? {o: a.o[i], h: a.h[i], l: a.l[i], c: a.c[i]} : null);
    }
    const opt = K.baseOpts(''); opt.plugins.legend.display = st.ma.size > 0 && f === 'd' && !s.monthly; opt.plugins.legend.labels.filter = it => it.text !== 'ẩn';
    opt.scales.x.ticks.maxTicksLimit = 8; opt.scales.x.ticks.autoSkip = true;
    const lines = s.monthly && s.lines && s.lines.length > 1 ? s.lines : null;
    const datasets = [];
    const candle = cs.type === 'candle' && !!a.o && !s.monthly;
    if (lines) lines.forEach((l, k) => { const m = new Map(l.d.map((d, j) => [d, l.v[j]])); datasets.push({label: l.name, data: dates.map(d => d ? m.get(d) ?? null : null), borderColor: k ? GREY : cc.col, backgroundColor: k ? GREY : cc.col, borderWidth: 2, pointRadius: 2.5, spanGaps: false}); });
    else datasets.push({label: s.bench, data: candle ? vals.map(() => null) : vals, borderColor: cc.col, backgroundColor: cc.col, borderWidth: 1.8, pointRadius: s.monthly ? 2.5 : 0, spanGaps: false, hidden: false});
    if (!s.monthly && f === 'd') [[20, '#5b6bd6'], [60, GOLD], [200, '#e07b39']].forEach(([n, col]) => { if (!st.ma.has(n)) return; const m = ma(a.v, n); datasets.push({label: 'MA' + n, data: idxMap.map(i => i == null ? null : m[i]), borderColor: col, backgroundColor: col, borderWidth: 1.2, pointRadius: 0, spanGaps: false}); });
    const lo = Math.min(...vals.filter(fin)), hi = Math.max(...vals.filter(fin)); if (candle) { opt.scales.y.min = Math.min(...rows.filter(Boolean).map(r => r.l)); opt.scales.y.max = Math.max(...rows.filter(Boolean).map(r => r.h)); }
    opt.scales.y.title = {display: true, text: s.unit, color: '#64748B', font: {size: 11}};
    opt.plugins.tooltip.callbacks = {title: x => { const d = dates[x[0].dataIndex]; return d ? (s.monthly ? 'Bình quân ' + mlab(d) : f === 'w' ? 'Tuần kết thúc ' + dmy(d) : f === 'm' ? 'Cuối tháng ' + mlab(d) + ' (' + dmy(d) + ')' : dmy(d)) : ''; },
      label: x => { const r = rows[x[0] ? x.dataIndex : 0]; if (candle && x.datasetIndex === 0) return 'O ' + fmtN(rows[x.dataIndex]?.o) + ' · H ' + fmtN(rows[x.dataIndex]?.h) + ' · L ' + fmtN(rows[x.dataIndex]?.l) + ' · C ' + fmtN(rows[x.dataIndex]?.c) + ' ' + s.unit; return x.dataset.label.slice(0, 40) + ': ' + K.nf(x.raw, 1) + (x.dataset.label.startsWith('MA') ? '' : ' ' + s.unit); },
      afterBody: x => { const i = idxMap[x[0].dataIndex]; if (i == null || !s.con || f !== 'd') return []; return ['Hợp đồng chính: RB' + s.con[i] + (s.roll[i] ? ' (ngày chuyển kỳ hạn)' : ''), 'Khối lượng ' + K.nf(s.vol[i], 0) + ' · OI ' + K.nf(s.oi[i], 0)]; },
      footer: () => 'Nguồn: ' + s.source};
    opt.interaction = {mode: 'index', intersect: false};
    const cfg = {type: 'line', data: {labels, datasets}, options: opt, plugins: candle ? [candlePlugin(() => ({rows, n: rows.length}))] : []};
    if (cs.curve && s.curve) return drawCurve(cs, s, wrapEl, cv);
    charts.push(K.mk(cv, cfg));
    return true;
  }
  function drawCurve(cs, s, wrapEl, cv) {
    const days = Object.keys(s.curve).sort(), last = days.at(-1), tg = [[last, NAVY, 'Phiên gần nhất'], [days.filter(d => d <= addMon(last, -1)).at(-1), GOLD, '1 tháng trước'], [days.filter(d => d <= addMon(last, -3)).at(-1), GREY, '3 tháng trước']].filter(x => x[0]);
    const opt = K.baseOpts('CNY/tấn'); opt.scales.x.ticks.maxTicksLimit = 8;
    opt.plugins.tooltip.callbacks = {title: x => 'M' + (x[0].dataIndex + 1), label: x => x.dataset.label + ' (' + dmy(tg[x.datasetIndex][0]) + '): ' + K.nf(x.raw, 0) + ' CNY/tấn', footer: x => { const r = s.curve[last][x[0].dataIndex]; return r ? 'Hợp đồng RB' + r[0] + ' (phiên gần nhất)' : ''; }};
    charts.push(K.mk(cv, {type: 'line', data: {labels: [1, 2, 3, 4, 5, 6].map(i => 'M' + i + (s.curve[last][i - 1] ? ' · RB' + s.curve[last][i - 1][0] : '')), datasets: tg.map(([d, col, nm]) => ({label: nm, data: [0, 1, 2, 3, 4, 5].map(i => s.curve[d][i]?.[1] ?? null), borderColor: col, backgroundColor: col, borderWidth: 2, pointRadius: 3}))}, options: opt}));
    return true;
  }
  function headHtml(cs) {
    const s = sel(cs), S = stats(s), [lbl, cls, tip] = status(s), n = s.d.length, last = s.d[n - 1];
    const chip = (t, v) => `<span class="rb-chg">${t} ${fin(v) ? `<b class="${v >= 0 ? 'up' : 'dn'}">${K.pct(v)}</b>` : '<i>—</i>'}</span>`;
    const conTxt = s.con ? 'RB' + s.con[n - 1] + ' · hợp đồng chính' : s.contract;
    return `<div class="rb-sm-h"><div><b>${K.esc(cs.cell.title)}</b><small>${K.esc(s.bench)}</small><small>Mã ${K.esc(s.symbol)}${s.id ? ' · WiData #' + s.id : ''} · ${K.esc(s.unit)} · ${K.esc(conTxt)}</small></div>` +
      `<div class="rb-sm-v">${K.nf(s.v[n - 1], s.v[n - 1] >= 1000 ? 0 : 1)} <small>${K.esc(s.unit)}</small><span class="rb-sm-d"><span class="rb-st ${cls}" title="${K.esc(tip)}">${lbl}</span> ${s.monthly ? mlab(last) : dmy(last)}</span></div></div>` +
      `<div class="rb-chgs">${['1D', '1W', '1M', '3M', 'YTD', 'YoY'].map(k => chip(k, S[k])).join('')}</div>`;
  }
  function renderCell(cs, el) {
    el.replaceChildren();
    const s = sel(cs);
    el.insertAdjacentHTML('beforeend', headHtml(cs));
    const ctl = K.el('div', 'rb-cctl'); el.append(ctl);
    if (cs.cell.srcs.length > 1) K.seg(ctl, cs.cell.srcs.map((o, i) => [i, o.lbl]), cs.sel, i => { cs.sel = +i; cs.curve = false; renderCell(cs, el); });
    if (s.o && !s.monthly) K.seg(ctl, [['line', 'Line'], ['candle', 'Nến']], cs.type, t => { cs.type = t; cs.curve = false; drawCell(cs, el); });
    if (s.curve) { const b = K.el('button', 'cn-csv rb-curvebtn', 'Đường cong kỳ hạn M1–M6'); b.type = 'button'; b.hidden = !card.classList.contains('fs-zoomed'); b.addEventListener('click', () => { cs.curve = !cs.curve; b.textContent = cs.curve ? 'Quay lại giá theo thời gian' : 'Đường cong kỳ hạn M1–M6'; drawCell(cs, el); }); ctl.append(b); el._curveBtn = b; }
    const w = K.el('div', 'cn-cv'); w.style.height = '210px'; w.append(document.createElement('canvas')); el.append(w);
    el.append(K.el('div', 'rb-sm-s', 'Nguồn: ' + K.esc(s.source) + ' · ' + K.esc(s.price_type) + (s.kind === 'future' && !s.con ? ' · ' + K.esc(s.contract) : '')));
    drawCell(cs, el);
  }
  const els = [];
  function drawAll() {
    charts.splice(0).forEach(ch => ch.destroy());
    wrap.hidden = st.index; idxBox.hidden = !st.index;
    if (st.index) { drawIndex(); return; }
    wrap.replaceChildren(); els.length = 0;
    cellState.forEach(cs => { const el = K.el('div', 'rb-sm-c'); wrap.append(el); els.push(el); renderCell(cs, el); });
  }
  function drawIndex() {
    idxBox.replaceChildren();
    const sers = cellState.map(cs => { const o = cs.cell.srcs.find(x => !x.s.monthly) || cs.cell.srcs[0]; const s = o.s; return {cs, s, a: agg(s, s.monthly ? 'm' : st.freq), name: cs.cell.title + ' · ' + o.lbl}; });
    const lastAll = sers.map(x => x.a.d.at(-1)).sort().at(-1), from = st.months ? addMon(lastAll, -st.months) : '';
    const dates = [...new Set(sers.flatMap(x => x.a.d.filter(d => d > from)))].sort();
    const maps = sers.map(x => new Map(x.a.d.map((d, i) => [d, x.a.v[i]])));
    const base = dates.find(d => maps.every(m => m.has(d)));
    const box = K.el('div', 'cn-cv'); box.style.height = '340px'; const cv = document.createElement('canvas'); box.append(cv); idxBox.append(box);
    if (!base) { idxBox.replaceChildren(K.el('div', 'rb-sm-empty', 'Chưa có ngày chung giữa các chuỗi trong khoảng này')); return; }
    idxBox.append(K.el('div', 'rb-sm-s', `Chỉ số = 100 tại ${dmy(base)} (ngày đầu tiên cả bốn chuỗi cùng có giá trong khoảng đang xem). Mỗi đường là chuỗi mặc định của từng nguyên liệu (futures/giá giao ngay theo từng chart), đơn vị khác nhau nên chỉ so biến động tương đối; không phải chỉ số tổng hợp.`));
    const opt = K.baseOpts('Chỉ số (ngày gốc = 100)'); opt.scales.x.ticks.maxTicksLimit = 8;
    const shown = dates.filter(d => d >= base);
    opt.plugins.tooltip.callbacks = {title: x => dmy(shown[x[0].dataIndex]), label: x => x.dataset.label + ': ' + K.nf(x.raw, 1)};
    charts.push(K.mk(cv, {type: 'line', data: {labels: shown.map(st.freq === 'm' ? mlab : dm), datasets: sers.map((x, k) => ({label: x.name, data: shown.map(d => maps[k].has(d) ? maps[k].get(d) / maps[k].get(base) * 100 : null), borderColor: [NAVY, GOLD, TEAL, PLUM][k], backgroundColor: [NAVY, GOLD, TEAL, PLUM][k], borderWidth: 1.8, pointRadius: 0, spanGaps: false}))}, options: opt}));
  }
  // toolbar chung
  K.seg(bar, [['d', 'Ngày'], ['w', 'Tuần'], ['m', 'Tháng']], st.freq, f => { st.freq = f; drawAll(); });
  K.seg(bar, RNG.map(([t, m]) => [m, t]), st.months, m => { st.months = +m; drawAll(); });
  const maSeg = K.el('span', 'cn-seg'); maSeg.setAttribute('role', 'group');
  [20, 60, 200].forEach(n => { const b = K.el('button', '', 'MA' + n); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.title = 'Đường trung bình động ' + n + ' phiên (chỉ dữ liệu ngày)'; b.addEventListener('click', () => { st.ma.has(n) ? st.ma.delete(n) : st.ma.add(n); b.setAttribute('aria-pressed', String(st.ma.has(n))); if (!st.index) els.forEach((el, i) => drawCell(cellState[i], el)); }); maSeg.append(b); });
  bar.append(maSeg);
  const ib = K.el('span', 'cn-seg'); ib.setAttribute('role', 'group'); const idxBtn = K.el('button', '', 'Chỉ số = 100'); idxBtn.type = 'button'; idxBtn.setAttribute('aria-pressed', 'false');
  idxBtn.addEventListener('click', () => { st.index = !st.index; idxBtn.setAttribute('aria-pressed', String(st.index)); drawAll(); }); ib.append(idxBtn); bar.append(ib);
  K.csvBtn(bar, 'thep-nguyen-lieu-ngay', () => { const rows = [['Kỳ', 'Chuỗi', 'Benchmark', 'Mã', 'Giá trị', 'Đơn vị', 'Tần suất', 'Loại giá', 'Hợp đồng', 'Mở', 'Cao', 'Thấp', 'Đóng', 'Khối lượng', 'Open interest', 'Nguồn', 'URL nguồn']];
    allS.filter((s, i, a) => a.findIndex(x => x.key === s.key) === i).forEach(s => s.d.forEach((d, i) => rows.push([d, s.name, s.bench, s.symbol, s.v[i], s.unit, s.monthly ? 'tháng' : 'ngày', s.price_type, s.con ? 'RB' + s.con[i] : s.contract, s.o?.[i] ?? '', s.h?.[i] ?? '', s.l?.[i] ?? '', s.c?.[i] ?? '', s.vol?.[i] ?? '', s.oi?.[i] ?? '', s.source, s.url || '']))); return rows; });
  // nút đường cong kỳ hạn chỉ hiện trong popup phóng to
  new MutationObserver(() => { const z = card.classList.contains('fs-zoomed'); els.forEach(el => { if (el._curveBtn) el._curveBtn.hidden = !z; }); setTimeout(() => charts.forEach(c => c.resize()), 60); }).observe(card, {attributes: true, attributeFilter: ['class']});
  drawAll();
  return true;
}
window.SteelRebarInputs = {build};
})();
