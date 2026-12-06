/* Geopolitical Energy Monitor · sub-tab 6 Giá năng lượng & Cước vận tải (06/12/2026).
   Nguồn: window.GEO_MARKET (prices, freight, curves, unavailable) + GEO_CHOKE/GEO_FLOWS cho các chart đối chiếu dòng chảy.
   Chart thiếu nguồn hợp lệ bị ẩn hẳn (Brent term structure, calendar spread, cước LNG khi chưa có chuỗi thật); lý do gom thành một dòng cuối trang.
   Mỗi đơn vị/index một trục riêng; giá không bao giờ được đổi đơn vị khi nguồn không có tỷ giá. Không bình luận, không chú thích sự kiện. */
(() => {
'use strict';
/* Hiệu năng (06/12/2026): chart dưới màn hình dựng lazy (khung có chiều cao ước lượng, dựng khi tới gần viewport, chia qua rAF),
   chỉ dựng lại khi bộ lọc liên quan đến chart đó đổi, cache merge/diff/view theo (series, freq, range, ma). */
const lazyHost = () => {
  const queue = []; let raf = 0;
  const run = it => { it.dirty = false; try { it.render(); } catch (e) { console.error('[geo-lazy]', e); } };
  const pump = () => { raf = 0; const t0 = performance.now();
    while (queue.length && performance.now() - t0 < 18) { const it = queue.shift(); it.q = false; if (it.dirty && it.near) run(it); }
    if (queue.length) raf = requestAnimationFrame(pump); };
  const enq = it => { if (!it.q) { it.q = true; queue.push(it); } if (!raf) raf = requestAnimationFrame(pump); };
  const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => es.forEach(e => { const it = e.target.__lz; if (!it) return; it.near = e.isIntersecting; if (it.near && it.dirty) enq(it); }), {rootMargin: '500px 0px'}) : null;
  const nearNow = el => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top < innerHeight + 500 && r.bottom > -500; };
  return {
    add(it) { it.dirty = true; it.near = !io; it.el.__lz = it; if (it.body && it.est) it.body.style.minHeight = it.est + 'px'; if (io) io.observe(it.el); return it; },
    first(items) { items.forEach(it => { if (it.dirty && (it.near = it.near || nearNow(it.el))) run(it); }); },
    stale(it) { it.dirty = true; if (it.near) enq(it); },
    flush() { if (queue.length) { if (raf) cancelAnimationFrame(raf); pump(); } },
    now(it) { if (it.dirty) run(it); }
  };
};
const uidOf = (() => { const w = new WeakMap(); let n = 0; return o => { let v = w.get(o); if (!v) w.set(o, v = ++n); return v; }; })();
const reg = () => window.GeoFlows && window.GeoFlows.register('s6', (root, ctx) => {
  root.dataset.gfPerf = 'gaps';
  if (window.Chart && !Chart.registry.plugins.get('gfS6Gaps')) Chart.register({id: 'gfS6Gaps', beforeUpdate(ch) { const cv = ch.canvas; if (!cv || !cv.closest('[data-gf-perf="gaps"]')) return; ch.data.datasets.forEach(d => { d.spanGaps = true; }); ch.options.normalized = true; }});
  const lz = lazyHost();
  const {util, ui, charts, colors} = ctx, F = util.fmt, T = util.date, isNum = util.isNum, pal = colors.series, esc = ui.esc;
  const M = ctx.data.market || {}, CH = ctx.data.choke && ctx.data.choke.points, FL = ctx.data.flows && ctx.data.flows.wto;
  const P = M.prices || {}, FR = M.freight || {}, UN = M.unavailable || {};
  const ok = o => o && Array.isArray(o.dates) && o.dates.length && Array.isArray(o.values);
  const gp = k => ok(P[k]) ? P[k] : null, gf = k => ok(FR[k]) ? FR[k] : null;
  // Chuỗi dòng chảy: Hormuz tanker (PortWatch), WTO crude/LNG index → cùng dạng {name,unit,source,source_url,freq,dates,values,data_status}.
  const choke = (() => { const p = CH && CH.hormuz; if (!p || !p.f || !Array.isArray(p.f.n_tanker)) return null;
    const arr = p.f.n_tanker; let dts = null; return {name: 'Hormuz · lượt tàu dầu qua eo (IMF PortWatch)', unit: 'lượt/ngày', source: 'IMF PortWatch', source_url: 'https://portwatch.imf.org/', freq: 'daily', data_status: 'estimate (AIS)', get dates() { return dts || (dts = arr.map((_, i) => T.addDays(p.start, i))); }, values: arr}; })();
  const wto = k => { const o = FL && FL[k]; return o && ok(o) ? {name: 'Hormuz · ' + (k === 'lng' ? 'LNG' : 'dầu thô') + ' xuất đi (WTO/AXSMarine)', unit: 'chỉ số (2025 = 100)', source: 'WTO / AXSMarine', source_url: o.page_url || o.source_url, freq: 'daily', data_status: FL.data_status || 'estimate', dates: o.dates, values: o.values} : null; };
  const wtoC = wto('crude'), wtoL = wto('lng');
  const COL = {brent: pal[0], wti: pal[1], dubai: pal[3], jkm: pal[2], hh: pal[1], ttf: pal[4], b1: pal[0], b2: pal[3], b3: pal[2], flow: colors.crude, lng: colors.lng};
  const dtype = s => /unofficial|sparse|estimate|proxy/i.test(String(s || '')) ? 'estimate' : 'official';

  /* ---------- tiện ích dữ liệu ---------- */
  const merge0 = list => { const set = new Set(); list.forEach(o => o.dates.forEach(d => set.add(d))); const dates = [...set].sort();
    const cols = list.map(o => { const m = new Map(o.dates.map((d, i) => [d, o.values[i]])); return dates.map(d => isNum(m.get(d)) ? m.get(d) : null); }); return {dates, cols}; };
  const memoMap = (cap = 80) => { const m = new Map(); return (k, fn) => { let r = m.get(k); if (r === undefined) { if (m.size >= cap) m.clear(); r = fn(); m.set(k, r); } return r; }; };
  const mMerge = memoMap(), mDiff = memoMap(), mView = memoMap(60);
  const merge = list => mMerge(list.map(o => uidOf(o.dates) + ':' + uidOf(o.values)).join(','), () => merge0(list));
  const diff = (a, b) => mDiff(uidOf(a) + '-' + uidOf(b), () => a.map((v, i) => isNum(v) && isNum(b[i]) ? v - b[i] : null));   // chỉ ngày có cả hai
  const vw = (dates, cols, st, how, o) => mView([uidOf(dates), ...cols.map(uidOf), st.freq, st.range, st.ma, JSON.stringify(how), o && o.minCover].join('|'), () => util.view(dates, cols, st, how, o));
  const hasAny = a => a.some(isNum);
  const rebase = (cols, baseIdx) => cols.map(c => { let i = Math.max(baseIdx, 0); while (i < c.length && !isNum(c[i])) i++; const b = c[i]; return c.map((v, j) => isNum(v) && isNum(b) && b !== 0 && j >= i ? v / b * 100 : null); });
  const monthly = o => /month/i.test(o.freq || '');
  const sparse = o => /weekly|sparse/i.test(o.freq || '') || o.dates.length < 60;
  const ST = () => ctx.state;
  const srcFoot = defs => {   // defs: [{ds, label}]
    const seen = new Set(), links = []; defs.forEach(d => { const k = d.ds.source; if (seen.has(k)) return; seen.add(k); links.push(d.ds.source_url ? `<a href="${esc(d.ds.source_url)}" target="_blank" rel="noopener">${esc(d.ds.source)}</a>` : esc(d.ds.source)); });
    const obs = defs.map(d => `${esc(d.label)} ${F.date(util.lastDate(d.ds.dates, d.ds.values))}`).join(' · ');
    const stats = [...new Set(defs.map(d => String(d.ds.data_status || 'chưa rõ')))].join(', '), worst = defs.some(d => dtype(d.ds.data_status) === 'estimate') ? 'estimate' : 'official';
    return `<span>Nguồn: ${links.join(', ')}</span><span>Quan sát cuối: ${obs}</span><span class="gf-st" data-status="${worst}">data_status: ${esc(stats)}</span>`; };
  const mk = (kind, host, spec) => charts[kind](host, spec);

  const items = [];
  const gsig = () => ST().freq + '|' + ST().range + '|' + ST().ma;
  const qs = {}, QD = {q1: ['6.1', 'Giá dầu thô thế giới đang ở đâu?'], q2: ['6.2', 'Giá khí và LNG thì sao?'], q3: ['6.3', 'Cước tàu dầu đang tăng hay giảm?'], q4: ['6.4', 'Giá, cước và dòng chảy vật chất có đi cùng nhau không?']};
  const qh = k => qs[k] || (qs[k] = ui.question(QD[k][0], QD[k][1], {id: 'gf-s6-' + k}));
  const add = (qk, title, unit, span, build, o) => { const {est, ...co} = o || {}; const c = ui.card(title, unit, null, {span, ...co}); qh(qk).append(c.el);
    const it = {el: c.el, body: c.body, est: est || 310, local: 0, sig: null, apis: [], sigNow: () => gsig() + '|' + it.local,
      render() { it.apis.forEach(a => { try { a && a.destroy && a.destroy(); } catch (e) { /* bo qua */ } }); it.apis = [];
        c.body.replaceChildren(); c.el.hidden = false; c.body.style.minHeight = ''; it.sig = it.sigNow();
        const r = build(c); if (r === false) c.el.hidden = true; else if (r) it.apis = Array.isArray(r) ? r : [r]; }};
    c.redo = () => { it.local++; lz.stale(it); lz.flush(); };
    items.push(lz.add(it)); return c; };
  const refresh = () => { items.forEach(it => { if (it.sig !== it.sigNow()) lz.stale(it); }); lz.flush(); };
  const empty = (c, m) => { c.body.append(ui.note(m || 'không có quan sát trong khoảng đã chọn.')); return null; };

  // Dựng chart thời gian từ các định nghĩa series. defs: [{key,label,ds,data?,color,yAxis,dash}] ; data (nếu có) căn theo dates đã merge.
  const timeChart = (c, id, kind, defs, o = {}) => {
    const st = {...ST()}, ds = defs.map(d => d.ds), allSparse = ds.every(sparse), allMonthly = ds.every(monthly);
    const m = o.merged || merge(ds), cols = defs.map((d, i) => d.data || m.cols[i]);
    if (allSparse || allMonthly) st.ma = 'raw';
    if (allMonthly && (st.freq === 'D' || st.freq === 'W')) st.freq = 'M';
    const v = vw(m.dates, cols, st, o.how || 'last');
    if (!v.labels.length || !v.values.some(hasAny)) return empty(c);
    c.chartId = id; c.setFooter(srcFoot(o.foot || defs.filter(d => d.ds).map(d => ({ds: d.ds, label: d.label}))));
    return mk(kind, c.body, {id, labels: v.labels, freq: st.freq, format: o.format || (x => F.num(x, 2)), yTitle: o.yTitle, zero: o.zero, group: o.group || id, sync: o.sync, legend: o.legend,
      series: defs.map((d, i) => ({key: d.key, label: d.label, data: v.values[i], color: d.color, yAxis: d.yAxis, dash: d.dash}))});
  };
  const hidden = [];

  const recapAt = ui.el('div'); root.append(recapAt);
  /* 6.1 Brent / WTI / Dubai */
  const brent = gp('brent_spot'), wti = gp('wti_spot'), dubai = gp('dubai_spot');
  const crude = [[brent, 'Brent (EIA)', COL.brent, 'brent'], [wti, 'WTI Cushing (EIA)', COL.wti, 'wti'], [dubai, 'Dubai (KNOC Opinet)', COL.dubai, 'dubai']].filter(x => x[0]);
  if (crude.length) add('q1', 'Giá dầu thô: Brent, WTI, Dubai', 'USD/thùng', 6, c => timeChart(c, 'geo-s6-1-crude', 'line', crude.map(x => ({key: x[3], label: x[1], ds: x[0], color: x[2]})), {yTitle: 'USD/thùng'}));
  /* 6.2 spread */
  if (brent && wti) add('q1', 'Chênh lệch giá Brent − WTI', 'USD/thùng · cùng nguồn EIA, giá giao ngay', 6, c => { const m = merge([brent, wti]);
    return timeChart(c, 'geo-s6-2a-spread', 'line', [{key: 'bw', label: 'Brent − WTI', ds: brent, data: diff(m.cols[0], m.cols[1]), color: pal[3]}], {merged: m, yTitle: 'USD/thùng', foot: [{ds: brent, label: 'Brent'}, {ds: wti, label: 'WTI'}], legend: false}); });
  const bW = gp('brent_wb_monthly'), dW = gp('dubai_wb_monthly'), wW = gp('wti_wb_monthly');
  if (bW && dW && wW) add('q1', 'Chênh lệch Brent − Dubai và Dubai − WTI', 'USD/thùng · bình quân tháng, cùng cơ sở World Bank', 6, c => { const m = merge([bW, dW, wW]);
    return timeChart(c, 'geo-s6-2b-spread-wb', 'line', [{key: 'bd', label: 'Brent − Dubai', ds: bW, data: diff(m.cols[0], m.cols[1]), color: pal[0]}, {key: 'dw', label: 'Dubai − WTI', ds: dW, data: diff(m.cols[1], m.cols[2]), color: pal[3]}], {merged: m, yTitle: 'USD/thùng', foot: [{ds: bW, label: 'Brent'}, {ds: dW, label: 'Dubai'}, {ds: wW, label: 'WTI'}]}); });   // đã bỏ đường Brent − WTI (trùng thẻ Brent − WTI giao ngay, thẻ này không còn hiển thị)
  /* 6.3, 6.4 đường cong kỳ hạn Brent: chỉ khi có chuỗi theo kỳ hạn thật */
  const brentCurve = M.curves && (M.curves.brent_ice || M.curves.brent);
  if (!brentCurve) { hidden.push(['q1', 'Cấu trúc kỳ hạn Brent và chênh lệch kỳ hạn M1−M2/M3/M6/M12: ' + (UN.brent_curve || 'chưa có chuỗi theo kỳ hạn thật của Brent.')]); }

  /* 6.5 giá khí */
  const jkm = gp('lng_jkm'), hh = gp('henry_hub'), ttf = gp('ttf_front_futures');
  let gasMode = 'raw';
  if (jkm || hh) add('q2', 'Giá khí và LNG: JKM, TTF, Henry Hub', gasMode === 'raw' ? 'USD/MMBtu' : 'Chỉ số (ngày cơ sở = 100)', 6, c => {
    const bar = ui.el('div', 'gf-ctl'); [['raw', 'Giá gốc USD/MMBtu'], ['idx', 'Chỉ số = 100']].forEach(([k, t]) => { const b = ui.el('button', 'gf-chip', t); b.type = 'button'; b.setAttribute('aria-pressed', String(gasMode === k)); b.addEventListener('click', () => { gasMode = k; c.redo(); }); bar.append(b); });
    const unit = c.el.querySelector('.gf-card-unit'); if (unit) unit.textContent = gasMode === 'raw' ? 'USD/MMBtu' : 'Chỉ số (ngày cơ sở chung = 100)';
    c.body.append(bar);
    const defs = [[jkm, 'JKM (tháng gần)', COL.jkm, 'jkm'], [hh, 'Henry Hub (EIA)', COL.hh, 'hh'], ...(gasMode === 'idx' ? [[ttf, 'TTF (tháng gần, EUR/MWh)', COL.ttf, 'ttf']] : [])].filter(x => x[0]);
    if (gasMode === 'raw' && ttf) bar.append(ui.el('span', '', 'TTF niêm yết EUR/MWh, nguồn không có tỷ giá để đổi USD/MMBtu: xem ở chế độ Chỉ số = 100.'));
    if (gasMode === 'raw') return timeChart(c, 'geo-s6-5-gas', 'line', defs.map(x => ({key: x[3], label: x[1], ds: x[0], color: x[2]})), {yTitle: 'USD/MMBtu'});
    const m = merge(defs.map(x => x[0])), st = ST(), v = vw(m.dates, m.cols, st, 'last');
    if (!v.labels.length) return empty(c);
    let bi = v.labels.findIndex((_, i) => v.values.every(col => isNum(col[i]))); if (bi < 0) bi = 0;
    const rb = rebase(v.values, bi); c.chartId = 'geo-s6-5-gas-index'; c.setFooter(srcFoot(defs.map(x => ({ds: x[0], label: x[1]}))));
    return mk('line', c.body, {id: 'geo-s6-5-gas-index', labels: v.labels, freq: st.freq, format: x => F.num(x, 1), yTitle: 'Chỉ số (' + F.date(v.labels[bi]) + ' = 100)', group: 'gf-s6-gas', series: defs.map((x, i) => ({key: x[3], label: x[1], data: rb[i], color: x[2]}))});
}, {est: 350});
  /* 6.6 spread khí */
  if (jkm && hh) add('q2', 'Chênh lệch giá LNG châu Á − Mỹ (JKM − Henry Hub)', 'USD/MMBtu · cùng đơn vị, giao ngay/tháng gần', 6, c => { const m = merge([jkm, hh]);
    return timeChart(c, 'geo-s6-6a-gas-spread', 'line', [{key: 'jh', label: 'JKM − Henry Hub', ds: jkm, data: diff(m.cols[0], m.cols[1]), color: pal[2]}], {merged: m, yTitle: 'USD/MMBtu', legend: false, foot: [{ds: jkm, label: 'JKM'}, {ds: hh, label: 'Henry Hub'}]}); });
  const tW = gp('gas_europe_wb_monthly'), uW = gp('gas_us_wb_monthly'), jW = gp('lng_japan_wb_monthly');
  if (tW && uW && jW) add('q2', 'Chênh lệch giá khí theo khu vực', 'USD/MMBtu · bình quân tháng, cùng cơ sở World Bank', 6, c => { const m = merge([tW, uW, jW]);
    return timeChart(c, 'geo-s6-6b-gas-spread-wb', 'line', [{key: 'tu', label: 'TTF châu Âu − Henry Hub', ds: tW, data: diff(m.cols[0], m.cols[1]), color: pal[4]}, {key: 'ju', label: 'LNG Nhật − Henry Hub', ds: jW, data: diff(m.cols[2], m.cols[1]), color: pal[2]}, {key: 'jt', label: 'LNG Nhật − TTF', ds: jW, data: diff(m.cols[2], m.cols[0]), color: pal[3], dash: [5, 4]}], {merged: m, yTitle: 'USD/MMBtu', foot: [{ds: tW, label: 'TTF'}, {ds: uW, label: 'Henry Hub'}, {ds: jW, label: 'LNG Nhật'}]}); });

  /* 6.7 cước tàu dầu thô — mỗi đơn vị/index một chart/trục riêng */
  const bdti = gf('bdti'), bcti = gf('bcti');
  if (bdti) add('q3', 'Cước tàu dầu thô: chỉ số Baltic Dirty Tanker (BDTI)', 'điểm chỉ số', 6, c => timeChart(c, 'geo-s6-7a-bdti', 'line', [{key: 'bdti', label: 'BDTI', ds: bdti, color: pal[0]}], {yTitle: 'điểm', format: x => F.num(x, 0), legend: false}));
  const tc = [['tc1y_vlcc', 'VLCC TC 1 năm', pal[0]], ['tc1y_suezmax', 'Suezmax TC 1 năm', pal[3]], ['tc1y_aframax', 'Aframax TC 1 năm', pal[2]]].map(x => [gf(x[0]), x[1], x[2], x[0]]).filter(x => x[0]);
  if (tc.length) add('q3', 'Cước thuê năm tàu dầu: VLCC, Suezmax, Aframax', 'nghìn USD/ngày · Fearnleys, tàu hiện đại', 6, c => timeChart(c, 'geo-s6-7b-tc1y', 'line', tc.map(x => ({key: x[3], label: x[1], ds: x[0], color: x[2]})), {yTitle: 'nghìn USD/ngày', format: x => F.num(x, 1)}));
  const tce = [['tce_td3c', 'VLCC TD3C Trung Đông − Trung Quốc', pal[0]], ['tce_td20', 'Suezmax TD20 Tây Phi − châu Âu', pal[3]], ['tce_td7', 'Aframax TD7 Biển Bắc', pal[2]]].map(x => [gf(x[0]), x[1], x[2], x[0]]).filter(x => x[0]);
  if (tce.length) add('q3', 'TCE theo tuyến: VLCC, Suezmax, Aframax', 'USD/ngày · tuần, chuỗi mới có từ tháng 10/2026', 6, c => timeChart(c, 'geo-s6-7c-tce', 'line', tce.map(x => ({key: x[3], label: x[1], ds: x[0], color: x[2]})), {yTitle: 'USD/ngày', format: x => F.num(x, 0)}));
  /* 6.8 tàu dầu thành phẩm, 6.9 LNG */
  if (bcti) add('q3', 'Cước tàu dầu thành phẩm: chỉ số Baltic Clean Tanker (BCTI)', 'điểm chỉ số', 6, c => timeChart(c, 'geo-s6-8-bcti', 'line', [{key: 'bcti', label: 'BCTI', ds: bcti, color: pal[4]}], {yTitle: 'điểm', format: x => F.num(x, 0), legend: false}));
  /* Thẻ gộp cước tàu dầu (hiển thị): chỉ số Baltic BDTI/BCTI (điểm) hoặc TCE theo tuyến (USD/ngày); mỗi chế độ một đơn vị/trục. Các thẻ BDTI, BCTI, TC 1 năm, TCE riêng ở trên vẫn dựng nhưng không hiển thị. */
  let frMode = 'idx';
  if (bdti || bcti || tce.length) add('q3', 'Cước tàu dầu: BDTI, BCTI và TCE theo tuyến', 'điểm chỉ số (Baltic) hoặc USD/ngày (TCE)', 12, c => {
    const modes = [...(bdti || bcti ? [['idx', 'Chỉ số Baltic: BDTI, BCTI']] : []), ...(tce.length ? [['tce', 'TCE theo tuyến (USD/ngày)']] : [])]; if (!modes.some(m => m[0] === frMode)) frMode = modes[0][0];
    const bar = ui.el('div', 'gf-ctl'); modes.forEach(([k, t]) => { const b = ui.el('button', 'gf-chip', t); b.type = 'button'; b.setAttribute('aria-pressed', String(frMode === k)); b.addEventListener('click', () => { frMode = k; c.redo(); }); bar.append(b); }); c.body.append(bar);
    const unit = c.el.querySelector('.gf-card-unit'); if (unit) unit.textContent = frMode === 'idx' ? 'điểm chỉ số · Baltic Exchange' : 'USD/ngày · theo tuần, chuỗi mới có từ tháng 10/2026';
    if (frMode === 'idx') return timeChart(c, 'geo-s6-7d-freight-idx', 'line', [[bdti, 'BDTI (tàu dầu thô)', pal[0], 'bdti'], [bcti, 'BCTI (tàu dầu thành phẩm)', pal[4], 'bcti']].filter(x => x[0]).map(x => ({key: x[3], label: x[1], ds: x[0], color: x[2]})), {yTitle: 'điểm', format: x => F.num(x, 0)});
    return timeChart(c, 'geo-s6-7d-freight-tce', 'line', tce.map(x => ({key: x[3], label: x[1], ds: x[0], color: x[2]})), {yTitle: 'USD/ngày', format: x => F.num(x, 0)});
  });
  if (UN.lng_charter) hidden.push(['q3', 'Cước vận tải LNG: ' + UN.lng_charter]);

  /* 6.10 cross-asset normalized */
  const CAND = [['brent', 'Brent', brent, pal[0]], ['wti', 'WTI', wti, pal[1]], ['dubai', 'Dubai', dubai, pal[3]], ['jkm', 'JKM', jkm, pal[2]], ['hh', 'Henry Hub', hh, '#6B7392'], ['ttf', 'TTF', ttf, pal[4]], ['bdti', 'BDTI', bdti, '#1D2678'], ['bcti', 'BCTI', bcti, '#2B8E91'],
    ['hormuz', 'Hormuz lượt tàu dầu', choke, colors.crude], ['hcrude', 'Hormuz dòng dầu thô (WTO)', wtoC, '#8A5A00'], ['hlng', 'Hormuz dòng LNG (WTO)', wtoL, colors.lng]].filter(x => x[2]);
  const sel = new Set(['brent', 'jkm', 'bdti', 'hormuz'].filter(k => CAND.some(x => x[0] === k))); let baseDate = '';
  if (CAND.length > 1) add('q4', 'Theo dõi chéo thị trường năng lượng (chuẩn hóa về ngày cơ sở = 100)', 'Chỉ số (ngày cơ sở = 100)', 12, c => {
    const bar = ui.el('div', 'gf-ctl'); CAND.forEach(x => { const b = ui.el('button', 'gf-chip', `<i style="--c:${x[3]}"></i>${esc(x[1])}`); b.type = 'button'; b.setAttribute('aria-pressed', String(sel.has(x[0])));
      b.addEventListener('click', () => { sel.has(x[0]) ? sel.delete(x[0]) : sel.add(x[0]); c.redo(); }); bar.append(b); });
    const lab = ui.el('label', '', 'Ngày cơ sở '), inp = ui.el('input'); inp.type = 'date'; inp.value = baseDate; lab.append(inp); bar.append(lab);
    inp.addEventListener('change', () => { baseDate = inp.value; c.redo(); }); c.body.append(bar);
    const defs = CAND.filter(x => sel.has(x[0])); if (!defs.length) return empty(c, 'chọn ít nhất một chuỗi.');
    const m = merge(defs.map(x => x[2])), st = {...ST()}, v = vw(m.dates, m.cols, st, defs.map(x => /flow|Hormuz|Transit/.test(x[1]) ? 'mean' : 'last'));
    if (!v.labels.length || !v.values.some(hasAny)) return empty(c);
    let bi = baseDate ? v.labels.findIndex(l => l >= baseDate) : 0; if (bi < 0) bi = 0;
    const rb = rebase(v.values, bi); c.chartId = 'geo-s6-10-cross'; c.setFooter(srcFoot(defs.map(x => ({ds: x[2], label: x[1]}))));
    return mk('line', c.body, {id: 'geo-s6-10-cross', labels: v.labels, freq: st.freq, format: x => F.num(x, 1), yTitle: 'Chỉ số (' + F.date(v.labels[bi]) + ' = 100)', group: 'gf-s6-cross', sync: false, tall: true,
      series: defs.map((x, i) => ({key: x[0], label: x[1], data: rb[i], color: x[3]}))});
}, {est: 540});

  /* 6.11 small multiples: dòng chảy vật lý vs giá năng lượng, đồng bộ crosshair */
  const PANELS0 = [['Hormuz · dòng dầu thô xuất đi', 'chỉ số (2025 = 100)', wtoC, colors.crude, 'mean'], ['Brent giao ngay', 'USD/thùng', brent, pal[0], 'last'], ['Cước tàu dầu thô BDTI', 'điểm', bdti, pal[4], 'last'],
    ['Hormuz · dòng LNG xuất đi', 'chỉ số (2025 = 100)', wtoL, colors.lng, 'mean'], ['LNG JKM (tháng gần)', 'USD/MMBtu', jkm, pal[2], 'last']];
  /* Hai thẻ: (1) dầu thô qua Hormuz vs Brent vs BDTI (hiển thị); (2) LNG qua Hormuz vs JKM (dựng lazy, không hiển thị). Mỗi panel một đơn vị, đồng bộ crosshair. */
  const smCard = (title, idxs, gid, est) => {
    const P = idxs.map(i => PANELS0[i]).filter(p => p[2]); if (P.length < 2) return;
    add('q4', title, 'mỗi panel một đơn vị · đồng bộ crosshair theo thời gian', 12, c => {
      const host = ui.el('div', 'gf-multi'); c.body.append(host);
      const m = merge(P.map(p => p[2])), st = ST(), v = vw(m.dates, m.cols, st, P.map(p => p[4]));
      if (!v.labels.length) return empty(c);
      const use = P.map((p, i) => i).filter(i => hasAny(v.values[i])); if (!use.length) return empty(c);
      const out = [];
      use.forEach(i => { const p = P[i]; host.append(ui.el('p', 'gf-pt', `${esc(p[0])} <small>${esc(p[1])}</small>`));
        out.push(mk('line', host, {id: 'geo-s6-11-' + gid + i, labels: v.labels, freq: st.freq, group: 'gf-s6-sm-' + gid, sync: true, legend: false, height: 150, format: x => F.num(x, p[1].startsWith('USD') ? 2 : 1),
          series: [{key: 'v' + i, label: p[0], data: v.values[i], color: p[3]}]})); });
      c.setFooter(srcFoot(use.map(i => ({ds: P[i][2], label: P[i][0]}))));
      return out;
    }, {est});
  };
  smCard('Dòng dầu thô qua Hormuz, Brent và cước BDTI', [0, 1, 2], 'crude', 560);
  smCard('Dòng LNG qua Hormuz và giá LNG JKM', [3, 4], 'lng', 400);
  /* Tóm tắt: số mới nhất có thật của từng chuỗi và % đổi so với quan sát cách đó ≥ 7 ngày (cùng chuỗi, cùng đơn vị) */
  const lastPt = ds => { for (let i = ds.values.length - 1; i >= 0; i--) if (isNum(ds.values[i])) return i; return -1; };
  const tile = (k, ds, unit, dg, target) => { if (!ds) return null; const i = lastPt(ds); if (i < 0) return null; const d0 = ds.dates[i], cut = T.addDays(d0, -7); let j = -1;
    for (let q = i - 1; q >= 0; q--) if (isNum(ds.values[q]) && ds.dates[q] <= cut) { j = q; break; }
    const ch = j >= 0 && ds.values[j] ? (ds.values[i] / ds.values[j] - 1) * 100 : null;
    return {k, v: F.num(ds.values[i], dg), unit, s: (ch == null ? 'chưa đủ 7 ngày lịch sử' : (ch > 0 ? '▲ ' : ch < 0 ? '▼ ' : '■ ') + F.num(Math.abs(ch), 1) + '% / 7 ngày') + ' · ' + F.date(d0), target}; };
  const rcItems = [tile('Brent giao ngay', brent, 'USD/thùng', 2, '#gf-s6-q1'), tile('WTI giao ngay', wti, 'USD/thùng', 2, '#gf-s6-q1'), tile('LNG JKM', jkm, 'USD/MMBtu', 2, '#gf-s6-q2'),
    tile('TTF tháng gần', ttf, 'EUR/MWh', 2, '#gf-s6-q2'), tile('BDTI', bdti, 'điểm', 0, '#gf-s6-q3')].filter(Boolean);
  if (rcItems.length) recapAt.replaceWith(ui.recap(rcItems)); else recapAt.remove();

  /* Mục ẩn do thiếu nguồn hợp lệ: báo ngay trong câu hỏi liên quan */
  hidden.forEach(([k, m]) => { const w = ui.el('div', 'gf-miss'); w.style.gridColumn = '1 / -1'; w.append(ui.note(m)); qh(k).append(w); });
  if (!items.length) { root.querySelectorAll('.gf-recap').forEach(n => n.remove()); if (!hidden.length) { const q = qh('q1'); const w = ui.el('div', 'gf-miss'); w.style.gridColumn = '1 / -1'; w.append(ui.note('chưa có dữ liệu giá và cước (GEO_MARKET).')); q.append(w); } return; }
  lz.first(items); ctx.on('change', refresh);
});
if (window.GeoFlows) reg(); else document.addEventListener('DOMContentLoaded', reg);
})();
