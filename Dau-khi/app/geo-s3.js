/* Geopolitical Energy Monitor · sub-tab 3 "Dòng dầu thô & LNG" (Dầu khí › Bức tranh ngành › 07, 06/12/2026).
   Nguồn: GEO_FLOWS (WTO/AXSMarine chỉ số Hormuz theo ngày; EIA/Vortexa theo kỳ). Đăng ký qua GeoFlows.register('s3', fn).
   WTO chỉ là CHỈ SỐ (trung bình 2025 = 100), không quy đổi mb/d; EIA là mb/d (dầu) và Bcf/d (LNG) theo kỳ năm/bán niên, không nội suy.
   Không bảng, không bình luận. Chart nào thiếu nguồn thì ẩn (3.9 Sankey: nguồn không có ma trận O–D → không vẽ). */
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
// Tương đương util.maByDate trên mảng ngày liên tiếp (dense), nhưng cùng thứ tự cộng nên kết quả giống từng bit, nhưng không dùng Map/phép cộng ngày dạng chuỗi.
const maDense = (v, n, minCover = 0.6) => v.map((_, i) => { let s = 0, c = 0; for (let k = 0; k < n && i - k >= 0; k++) { const x = v[i - k]; if (typeof x === 'number' && isFinite(x)) { s += x; c++; } } return c / n >= minCover && c ? s / c : null; });
const uidOf = (() => { const w = new WeakMap(); let n = 0; return o => { let v = w.get(o); if (!v) w.set(o, v = ++n); return v; }; })();
const boot = () => {
  if (!window.GeoFlows) return setTimeout(boot, 50);
  window.GeoFlows.register('s3', build);
  window.GeoFlows.embed = Object.assign(window.GeoFlows.embed || {}, {s3: (root, ctx, n) => build(root, ctx, n)});
};

function build(root, ctx, embed) {   // embed = số câu hỏi (vd '2.5'): chỉ dựng câu 'Dòng LNG qua Hormuz so với dầu thô' vào thân sub-tab chủ (07/12/2026, người dùng chuyển từ sub-tab 3 sang Eo biển & Tuyến vận tải)
  const {util, ui, charts, colors} = ctx, F = () => ctx.data.flows, st = ctx.state;
  const {el, esc} = ui, {isNum, fmt} = util, num = fmt.num, dmy = util.fmtDate;
  const live = [], lazyItems = [], lz = lazyHost();      // live: chart cần cập nhật khi đổi bộ lọc; chart dựng lazy khi tới gần viewport
  const fsig = () => st.freq + '|' + st.range;   // WTO index/deficit luôn dùng MA raw nên không phụ thuộc st.ma
  // Đăng ký một chart lazy: make() dựng lần đầu; nếu có spec thì các lần sau chỉ api.update(spec()) khi sig (bộ lọc liên quan) đổi.
  const lazy = (c, est, sigNow, make, spec) => { const it = {el: c.el, body: c.body, est, sig: null, api: null, sigNow,
    render() { it.sig = sigNow(); c.body.style.minHeight = ''; if (it.api && spec) it.api.update(spec()); else it.api = make(); }};
    c.el.addEventListener('click', e => { if (e.target.closest('.gf-tools')) lz.now(it); }, true);   // CSV/PNG khi chart chưa dựng
    lz.add(it); lazyItems.push(it); if (spec) live.push(it); return it; };
  let cur = null;   // host của câu hỏi đang dựng (ctx.ui.question); null → gắn thẳng vào thân sub-tab
  const wrap = (node, span = 12) => { const w = el('div', 'gf-c' + span); w.append(node); (cur || root).append(w); return w; };
  const missing = msg => wrap(ui.note(msg), 12);
  const flows = F();
  if (!flows) { ctx.ui.filterBar({}); missing('chưa nạp data/geo-flows.js (WTO, EIA).'); return; }
  if (!embed) ui.filterBar({});

  const ESTATE = {source_estimated: 'estimate', observed: 'live', official: 'official', derived: 'proxy', provisional: 'proxy'};
  function foot(c, o) {
    const link = o.url ? `<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.source)}</a>` : esc(o.source);
    const rs = o.status || 'source_estimated';
    c.foot.innerHTML = `<span>Nguồn: ${link}</span><span>${o.obsLabel || 'Quan sát cuối'}: ${esc(o.obs || '—')}</span><span class="gf-st" data-status="${ESTATE[rs] || 'gap'}">data_status: ${esc(rs)}</span>` + (o.extra ? `<span>${o.extra}</span>` : '');
  }
  const place = c => (cur || root).append(c.el);

  /* ---------- WTO: chỉ số Hormuz theo ngày ---------- */
  const wtoMemo = {};
  const wto = key => {
    if (key in wtoMemo) return wtoMemo[key];
    const s = flows.wto && flows.wto[key]; if (!s || !Array.isArray(s.dates) || !s.dates.length || !Array.isArray(s.values)) return (wtoMemo[key] = null);
    const d = util.dense(s.dates, s.values); return (wtoMemo[key] = {...s, dates: d.dates, values: d.values});
  };
  const wtoFoot = (c, s) => foot(c, {source: 'WTO · Theo dõi thương mại eo Hormuz (AXSMarine/Signal)', url: s.page_url || flows.wto.source_url, obs: dmy(s.asof), status: flows.wto.data_status,
    extra: s.last_nonzero_date && s.last_nonzero_date < s.asof ? `Giá trị 0 sau ${dmy(s.last_nonzero_date)} là quan sát của nguồn` : ''});
  const baseUnit = s => 'Chỉ số, ' + (s.base_period ? String(s.base_period).replace(/average/i, 'trung bình') : 'trung bình 2025 = 100');
  const flat100 = a => a.map(() => 100);
  const view = (dates, cols, o = {}) => util.view(dates, cols, {...st, ma: o.ma || 'raw'}, 'mean', {anchor: o.anchor});

  function indexChart(key, title, color, id, span) {
    const s = wto(key); if (!s) return;
    const c = ui.card(title, baseUnit(s), null, {span, chartId: id}); place(c); wtoFoot(c, s);
    let ma7, ma30, b;   // tính khi dựng lần đầu
    const spec = () => { if (!ma7) { ma7 = maDense(s.values, 7); ma30 = maDense(s.values, 30); b = flat100(s.dates); }
      const v = view(s.dates, [s.values, ma7, ma30, b], {anchor: s.asof});
      return {id, freq: st.freq, labels: v.labels, yTitle: 'Chỉ số (2025 = 100)', format: x => num(x, 1), series: [
        {key: 'raw', label: st.freq === 'D' ? 'Chỉ số ngày' : 'Chỉ số (TB kỳ)', type: 'bar', data: v.values[0], color},
        {key: 'ma7', label: 'MA7', type: 'line', data: v.values[1], color: colors.series[0], width: 2},
        {key: 'ma30', label: 'MA30', type: 'line', data: v.values[2], color: colors.series[2], width: 2},
        {key: 'base', label: 'Cơ sở 100', baseline: true, type: 'line', data: v.values[3]}]}; };
    lazy(c, 300, fsig, () => charts.column(c.body, spec()), spec);
  }
  /* ---------- Tóm tắt (số mới nhất có thật; bấm để tới chart) ---------- */
  const lastNum = a => { for (let i = a.length - 1; i >= 0; i--) if (isNum(a[i])) return [i, a[i]]; return null; };
  const ep0 = Array.isArray(flows.eia && flows.eia.periods) ? flows.eia.periods.filter(p => p.chokepoints) : [];
  const lp0 = Array.isArray(flows.lng && flows.lng.periods) ? flows.lng.periods.filter(p => p.chokepoints) : [];
  const tiles = [];
  [['crude', 'Dòng dầu thô qua Hormuz', '3-1-hormuz-crude-flow-index'], ['lng', 'Dòng LNG qua Hormuz', '3-2-hormuz-lng-flow-index']].forEach(([key, k, id]) => {
    const s = wto(key), l = s && lastNum(s.values); if (!l) return;
    const m7 = maDense(s.values, 7)[l[0]], dd = isNum(m7) ? m7 - 100 : null;
    tiles.push({k, v: num(l[1], 1), unit: 'chỉ số', s: `${dmy(s.dates[l[0]])} · MA7 ${isNum(m7) ? num(m7, 1) : '—'}${dd != null ? ` (${util.signed(dd, 1)}% so với TB 2025)` : ''}${s.last_nonzero_date && s.last_nonzero_date < s.dates[l[0]] ? ` · nguồn ghi 0 sau ${dmy(s.last_nonzero_date)}` : ''}`, target: `[data-chart-id="${id}"]`}); });
  if (ep0.length) { const p = ep0.at(-1), h = p.chokepoints.hormuz; if (h && isNum(h.total)) tiles.push({k: 'Hormuz · dầu thô + sản phẩm (EIA)', v: num(h.total, 1), unit: 'mb/d', s: `Kỳ ${esc(p.label)}` + (isNum(h.crude) && isNum(h.products) ? ` · thô ${num(h.crude, 1)} + sản phẩm ${num(h.products, 1)}` : ''), target: '[data-chart-id="3-6-petroleum-chokepoint-flows"]'}); }
  if (lp0.length) { const p = lp0.at(-1), v = p.chokepoints.hormuz; if (isNum(v)) tiles.push({k: 'Hormuz · LNG (EIA)', v: num(v, 1), unit: 'Bcf/d', s: `Kỳ ${esc(p.label)}`, target: '[data-chart-id="3-8-lng-chokepoint-exposure"]'}); }
  if (tiles.length && !embed) root.append(ui.recap(tiles));

  const Q = [];
  const ask = (n, t) => (Q.push(cur = ui.question(n, t)), cur);
  if (!embed) {
    ask('3.1', 'Dòng dầu thô qua Hormuz đang ở đâu so với mức 2025?');
    indexChart('crude', 'Chỉ số dòng dầu thô qua Hormuz', colors.crude, '3-1-hormuz-crude-flow-index', 12);
  }
  ask(embed || '3.2', 'Dòng LNG qua Hormuz thì sao, so với dầu thô?');
  indexChart('lng', 'Chỉ số dòng LNG qua Hormuz', colors.lng, '3-2-hormuz-lng-flow-index', 6);

  /* 3.3 Crude vs LNG, cùng kỳ cơ sở */
  const sc = wto('crude'), sl = wto('lng');
  if (sc && sl) {
    const same = (sc.base_period || '') === (sl.base_period || '');
    if (!same) missing('Dầu thô và LNG có kỳ cơ sở khác nhau, không ghép chung một trục.');
    else {
      const c = ui.card('Chỉ số dòng dầu thô so với LNG', baseUnit(sc), null, {span: 6, chartId: '3-3-crude-vs-lng-flow-index'}); place(c);
      foot(c, {source: 'WTO · Theo dõi thương mại eo Hormuz (AXSMarine/Signal)', url: sc.page_url, obs: dmy(sc.asof > sl.asof ? sl.asof : sc.asof), status: flows.wto.data_status});
      const start = sc.dates[0] < sl.dates[0] ? sc.dates[0] : sl.dates[0];
      const dates = util.dense([start, sc.dates.at(-1) > sl.dates.at(-1) ? sc.dates.at(-1) : sl.dates.at(-1)], [0, 0]).dates;
      const mc = new Map(sc.dates.map((d, i) => [d, sc.values[i]])), ml = new Map(sl.dates.map((d, i) => [d, sl.values[i]]));
      const A = dates.map(d => mc.has(d) ? mc.get(d) : null), B = dates.map(d => ml.has(d) ? ml.get(d) : null);
      const spec = () => { const v = util.view(dates, [A, B, flat100(dates)], st, 'mean', {anchor: sc.asof < sl.asof ? sc.asof : sl.asof});
        return {id: '3-3-crude-vs-lng-flow-index', freq: st.freq, labels: v.labels, yTitle: 'Chỉ số (2025 = 100)', format: x => num(x, 1), series: [
          {key: 'crude', label: 'Dầu thô', data: v.values[0], color: colors.crude, width: 2}, {key: 'lng', label: 'LNG', data: v.values[1], color: colors.lng, width: 2},
          {key: 'base', label: 'Cơ sở 100', baseline: true, data: v.values[2]}]}; };
      lazy(c, 310, () => fsig() + '|' + st.ma, () => charts.line(c.body, spec()), spec);
    }
  }

  /* 3.4 / 3.5 thiếu hụt tích lũy: Σ max(100 − chỉ số, 0), cộng dồn từ đầu khoảng thời gian đang chọn */
  function deficitChart(key, title, color, id) {
    const s = wto(key); if (!s) return;
    const c = ui.card(title, 'chỉ số-ngày · Σ max(100 − chỉ số, 0), cộng dồn từ đầu khoảng chọn', null, {span: 6, chartId: id}); place(c); wtoFoot(c, s);
    const spec = () => { const v = util.view(s.dates, [s.values, flat100(s.dates)], {...st, freq: 'D', ma: 'raw'}, 'mean', {anchor: s.asof});
      let cum = util.cumulativeDeficit(v.values[0], v.values[1]).grossSeries, lab = v.labels;
      if (st.freq !== 'D') { const g = util.aggregate(lab, cum, st.freq, 'last', {daily: true}); lab = g.dates; cum = g.values; }
      return {id, freq: st.freq, labels: lab, yTitle: 'chỉ số-ngày', format: x => num(x, 0), legend: false, series: [{key: 'cum', label: 'Thiếu hụt tích lũy (chỉ số-ngày)', data: cum, color, fill: true, width: 2}]}; };
    lazy(c, 300, fsig, () => charts.area(c.body, spec()), spec);
  }
  if (embed) { Q.forEach(h => { if (!h.children.length) h.panel.remove(); }); lz.first(lazyItems); return; }   // sub-tab 3 đã bỏ: chỉ giữ câu 3.2
  ask('3.3', 'Đã thiếu hụt bao nhiêu so với cơ sở?');
  deficitChart('crude', 'Thiếu hụt chỉ số dầu thô lũy kế', colors.crude, '3-4-cumulative-crude-index-deficit');
  deficitChart('lng', 'Thiếu hụt chỉ số LNG lũy kế', colors.lng, '3-5-cumulative-lng-index-deficit');

  /* ---------- EIA theo kỳ ---------- */
  const eia = flows.eia || {}, periods = Array.isArray(eia.periods) ? eia.periods : [];
  const CP = [['malacca', 'Malacca'], ['hormuz', 'Hormuz'], ['suez_sumed', 'Suez/SUMED'], ['bab_el_mandeb', 'Bab el-Mandeb'], ['danish_straits', 'Eo biển Đan Mạch'],
    ['turkish_straits', 'Eo biển Thổ Nhĩ Kỳ'], ['cape_of_good_hope', 'Mũi Hảo Vọng'], ['panama', 'Panama (năm TC)']];
  const eiaFoot = (c, last, extra) => foot(c, {source: 'EIA · Các điểm nghẽn vận chuyển dầu thế giới (Vortexa)', url: eia.source_url, obs: last ? last.label : '—', obsLabel: 'Kỳ cuối', status: eia.data_status, extra});
  const lerp = (a, b, f) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * f).toString(16).padStart(2, '0')).join(''); };
  const seg = (items, cur, on) => { const g = el('div', 'gf-seg'); items.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', String(k === cur));
    b.addEventListener('click', () => { g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); on(k); }); g.append(b); }); g.style.margin = '0 0 8px'; return g; };
  const hasMetric = (p, k, m) => p.chokepoints && p.chokepoints[k] && isNum(p.chokepoints[k][m]);

  ask('3.4', 'Dầu khí đi qua các điểm nghẽn nào, bao nhiêu?');
  if (periods.length && periods.some(p => p.chokepoints)) {
    const last = periods.at(-1);
    /* 3.6 grouped bar: điểm nghẽn × kỳ */
    {
      const c = ui.card('Lưu lượng dầu khí qua các điểm nghẽn toàn cầu', 'triệu thùng/ngày (mb/d) · dầu thô + condensate và sản phẩm dầu, theo kỳ EIA', null, {span: 12, chartId: '3-6-petroleum-chokepoint-flows'}); place(c);
      eiaFoot(c, last, 'Panama theo năm tài khóa (FY)');
      let metric = 'total';
      const order = CP.filter(([k]) => periods.some(p => hasMetric(p, k, 'total'))).sort((a, b) => (last.chokepoints[b[0]]?.total ?? -1) - (last.chokepoints[a[0]]?.total ?? -1));
      const spec = () => ({id: '3-6-petroleum-chokepoint-flows', sync: false, freq: null, labels: order.map(x => x[1]), yTitle: 'mb/d', format: x => num(x, 1), height: 340,
        series: periods.map((p, i) => ({key: p.period, label: p.label.replace(/\s*\(.*\)/, ''), data: order.map(([k]) => hasMetric(p, k, metric) ? p.chokepoints[k][metric] : null), color: lerp('#C4CBEE', '#1D2678', periods.length > 1 ? i / (periods.length - 1) : 1)}))});
      let api = null;
      lazy(c, 390, () => '', () => { c.body.append(seg([['total', 'Tổng'], ['crude', 'Dầu thô + condensate'], ['products', 'Sản phẩm dầu']], metric, k => { metric = k; api.update(spec()); }));
        return (api = charts.column(c.body, spec())); });
    }
    /* 3.7 cấu trúc lịch sử: small multiples, mỗi eo một thẻ, trục Y chung, không cộng các eo */
    {
      const pts = CP.filter(([k]) => periods.some(p => hasMetric(p, k, 'crude') && hasMetric(p, k, 'products')));
      const ymax = Math.ceil(Math.max(...periods.flatMap(p => pts.map(([k]) => (p.chokepoints[k]?.crude ?? 0) + (p.chokepoints[k]?.products ?? 0)))) / 5) * 5;
      const head = el('div', 'gf-c12'); head.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;margin-top:6px';
      head.innerHTML = '<h3 class="gf-card-title" style="margin:0">Cơ cấu lịch sử dòng dầu</h3><span class="gf-card-unit" style="margin:0">mb/d · từng eo một thang Y chung; không cộng các eo thành tổng cung toàn cầu</span>';
      cur.append(head); const minis = []; let curHid = new Set();
      pts.forEach(([k, name]) => {
        const id = '3-7-structure-' + k, c = ui.card(name, 'mb/d · dầu thô + condensate so với sản phẩm', null, {span: 3, chartId: id}); place(c); eiaFoot(c, last);
        lazy(c, 215, () => '', () => { const api = charts.stacked(c.body, {id, sync: false, freq: null, legend: false, height: 200, max: ymax, min: 0, labels: periods.map(p => p.period), yTitle: '', format: x => num(x, 0),
          series: [{key: 'crude', label: 'Dầu thô + condensate', hidden: curHid.has('crude'), data: periods.map(p => hasMetric(p, k, 'crude') ? p.chokepoints[k].crude : null), color: colors.crude},
            {key: 'products', label: 'Sản phẩm dầu', hidden: curHid.has('products'), data: periods.map(p => hasMetric(p, k, 'products') ? p.chokepoints[k].products : null), color: colors.product}]});
          if (api) minis.push(api); return api; });
      });
      const lg = ui.legendToggle(null, [{key: 'crude', label: 'Dầu thô + condensate', color: colors.crude, box: true}, {key: 'products', label: 'Sản phẩm dầu', color: colors.product, box: true}], hid => {
        curHid = hid; minis.forEach(m => { ['crude', 'products'].forEach((kk, i) => m.chart.setDatasetVisibility(i, !hid.has(kk))); m.chart.update('none'); }); });
      lg.style.margin = '0'; head.append(lg);
    }
  } else if (!periods.length) missing('chưa có số EIA theo điểm nghẽn.');

  /* 3.8 LNG chokepoint exposure (Bcf/d; nguồn không có mẫu số LNG toàn cầu → không vẽ tỷ trọng) */
  const lngP = (flows.lng && Array.isArray(flows.lng.periods)) ? flows.lng.periods.filter(p => p.chokepoints) : [];
  if (lngP.length) {
    const c = ui.card('Mức độ phụ thuộc điểm nghẽn của LNG', 'tỷ feet khối/ngày (Bcf/d), theo kỳ EIA', null, {span: 6, chartId: '3-8-lng-chokepoint-exposure'}); place(c);
    let cur = lngP.at(-1);
    foot(c, {source: 'EIA · Các điểm nghẽn vận chuyển dầu thế giới (Vortexa)', url: flows.lng.source_url || eia.source_url, obs: cur.label, obsLabel: 'Kỳ cuối', status: flows.lng.data_status});
    const data = p => CP.filter(([k]) => isNum(p.chokepoints[k])).map(([k, n]) => [n, p.chokepoints[k]]).sort((a, b) => b[1] - a[1]);
    const spec = p => { const r = data(p); return {id: '3-8-lng-chokepoint-exposure', labels: r.map(x => x[0]), values: r.map(x => x[1]), colors: r.map(() => colors.lng), unit: 'Bcf/d', format: x => num(x, 1)}; };
    let api = null;
    lazy(c, 330, () => '', () => { c.body.append(seg(lngP.map(p => [p.period, p.period]), cur.period, k => { cur = lngP.find(p => p.period === k); api.update(spec(cur)); }));
      return (api = charts.diverging(c.body, spec(cur))); });
  }

  /* 3.9 Sankey O–D: chỉ vẽ khi GEO_FLOWS.od.matrix có ma trận thật; hiện nguồn chỉ có phân bổ biên → ẩn. */

  Q.forEach(h => { if (!h.children.length) h.panel.remove(); });
  lz.first(lazyItems);
  const apply = () => { live.forEach(it => { if (it.sig !== it.sigNow()) lz.stale(it); }); lz.flush(); };
  ctx.on('change', apply);
}
boot();
})();
