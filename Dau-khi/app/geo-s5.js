/* Geopolitical Energy Monitor · sub-tab 5 An ninh hàng hải (06/12/2026).
   Nguồn: window.GEO_SECURITY.incidents (UKMTO/JMIC/NGA ASAM). Không có incidents → chỉ một dòng "chưa có dữ liệu" + lý do, không dựng chart rỗng.
   Taxonomy (loại sự cố, khu vực, loại tàu) lấy đúng nhãn trong nguồn; thiếu nhãn gom "Không rõ". Không bình luận, không chú thích sự kiện. */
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
const reg = () => window.GeoFlows && window.GeoFlows.register('s5', (root, ctx) => {
  const lz = lazyHost();
  const {util, ui, charts, colors} = ctx, F = util.fmt, T = util.date, isNum = util.isNum;
  const sec = ctx.data.security;
  const inc = sec && Array.isArray(sec.incidents) ? sec.incidents.filter(x => x && /^\d{4}-\d{2}-\d{2}/.test(x.date || '')) : [];
  if (!inc.length) {
    const q0 = ui.question('5.1', 'Có bao nhiêu sự cố an ninh hàng hải?');
    const c = ui.card('Sự cố an ninh hàng hải', '', null, {span: 12});
    c.body.append(ui.note((sec && sec.unavailable) || 'chưa có nguồn sự cố hàng hải được nạp.'));
    q0.append(c.el); return;
  }
  const UNK = 'Không rõ';
  const VI = {'Attack': 'Tấn công', 'Suspicious activity': 'Hoạt động đáng ngờ', 'Boarding': 'Lên tàu', 'Hijacking': 'Cướp tàu', 'Other': 'Khác', 'Persian Gulf': 'Vịnh Ba Tư', 'Hormuz': 'Hormuz', 'Gulf of Oman': 'Vịnh Oman', 'Red Sea': 'Biển Đỏ', 'Gulf of Aden': 'Vịnh Aden', 'Arabian Sea': 'Biển Ả Rập', 'Tanker': 'Tàu dầu', 'Container': 'Tàu container', 'Bulk': 'Tàu hàng rời', 'Unknown': 'Không rõ'};
  const vi = k => VI[k] || k;   // chỉ đổi nhãn hiển thị, giữ khóa gốc để so khớp
  const PREF = {category: ['Attack', 'Suspicious activity', 'Boarding', 'Hijacking', 'Other'], region: ['Persian Gulf', 'Hormuz', 'Gulf of Oman', 'Red Sea', 'Gulf of Aden', 'Arabian Sea'], vessel: ['Tanker', 'Container', 'Bulk', 'Other', 'Unknown']};
  const norm = (v, bad) => { const s = v == null ? '' : String(v).trim(); return !s ? bad : s; };
  const rows = inc.map(x => ({d: x.date.slice(0, 10), cat: norm(x.category, UNK), reg: norm(x.region, UNK), ves: norm(x.vessel_type, UNK)})).sort((a, b) => a.d < b.d ? -1 : 1);
  const last = rows.at(-1).d, pubLast = inc.map(x => (x.pub_date || x.date).slice(0, 10)).sort().at(-1);
  const keysOf = (field, pref) => { const s = new Set(rows.map(r => r[field])); const out = pref.filter(k => s.has(k)); [...s].sort().forEach(k => { if (!out.includes(k)) out.push(k); }); return out; };
  const CATS = keysOf('cat', PREF.category), REGS = keysOf('reg', PREF.region), VES = keysOf('ves', PREF.vessel);
  const pal = colors.series, colOf = (arr, k) => pal[arr.indexOf(k) % pal.length];
  const srcUrl = inc.find(x => x.source_url)?.source_url;
  const meta = sec.meta || {};
  const src = {source: meta.source || (srcUrl ? new URL(srcUrl).hostname : 'Nguồn sự cố hàng hải'), url: srcUrl, asOf: pubLast || last, status: meta.data_status || 'official'};
  const FQ = () => ctx.state.freq === 'D' ? 'W' : ctx.state.freq;
  const step = (s, f) => f === 'W' ? T.addDays(s, 7) : T.addMonths(s, f === 'M' ? 1 : f === 'Q' ? 3 : 12);
  const periods = () => { const f = FQ(), from = util.rangeFrom(ctx.state.range, last), r = from ? rows.filter(x => x.d >= from) : rows; if (!r.length) return {f, ps: []};
    const ps = []; for (let p = T.periodStart(r[0].d, f); p <= last; p = step(p, f)) ps.push(p); return {f, ps, r}; };
  const cMemo = new Map();
  const count = (field, keys) => { const mk = field + '|' + FQ() + '|' + ctx.state.range; if (cMemo.has(mk)) return cMemo.get(mk); const res = count0(field, keys); if (cMemo.size > 40) cMemo.clear(); cMemo.set(mk, res); return res; };
  const count0 = (field, keys) => { const {f, ps, r} = periods(), ix = new Map(ps.map((p, i) => [p, i])), out = keys.map(() => new Array(ps.length).fill(0));
    (r || []).forEach(x => { const i = ix.get(T.periodStart(x.d, f)), k = keys.indexOf(x[field]); if (i != null && k >= 0) out[k][i]++; }); return {f, ps, out}; };
  const items = [];   // {el, body, build(c) → api|null, sigNow}
  const fsig = () => FQ() + '|' + ctx.state.range;   // MA/baseline không ảnh hưởng các chart sự cố
  const add = (host, title, unit, span, build, o) => { const {est, sig, ...co} = o || {}; const c = ui.card(title, unit, src, {span, ...co}); host.append(c.el);
    const it = {el: c.el, body: c.body, est: est || 310, sig: null, api: null, sigNow: sig || fsig,
      render() { try { it.api && it.api.destroy && it.api.destroy(); } catch (e) { /* bo qua */ } c.body.replaceChildren(); c.body.style.minHeight = ''; it.sig = it.sigNow(); it.api = build(c); }};
    items.push(lz.add(it)); };
  const redraw = () => { items.forEach(it => { if (it.sig !== it.sigNow()) lz.stale(it); }); lz.flush(); };
  const stackSpec = (field, keys, id, kind) => c => { const d = count(field, keys); if (!d.ps.length) { c.body.append(ui.note('không có sự cố trong khoảng đã chọn.')); return null; }
    c.chartId = id; return charts[kind](c.body, {id, labels: d.ps, freq: d.f, stack: true, zero: true, format: v => F.num(v, 0), yTitle: 'số vụ',
      series: keys.map(k => ({key: k, label: vi(k), data: d.out[keys.indexOf(k)], color: colOf(keys, k)}))}); };
  /* Tóm tắt: số vụ thật theo ngày sự cố trong nguồn (không suy diễn) */
  const dAgo = n => T.addDays(last, -n), cnt = from => rows.filter(x => x.d > from).length, tot = rows.length;
  const n30 = cnt(dAgo(30)), p30 = rows.filter(x => x.d > dAgo(60) && x.d <= dAgo(30)).length, n365 = cnt(dAgo(365)), nAtk = rows.filter(x => x.cat === 'Attack').length;
  const rc = ui.recap([
    {k: 'Sự cố 30 ngày gần nhất', v: F.num(n30, 0), unit: 'vụ', s: `30 ngày trước đó: ${F.num(p30, 0)} vụ`, target: '#gf-s5-q1'},
    {k: 'Sự cố 12 tháng gần nhất', v: F.num(n365, 0), unit: 'vụ', s: `tính đến ${F.date(last)}`, target: '#gf-s5-q2'},
    {k: 'Tổng số vụ trong nguồn', v: F.num(tot, 0), unit: 'vụ', s: `từ ${F.date(rows[0].d)}`, target: '#gf-s5-q1'},
    {k: 'Trong đó loại Tấn công', v: F.num(nAtk, 0), unit: 'vụ', s: tot ? F.num(nAtk / tot * 100, 0) + '% tổng số vụ' : '', target: '#gf-s5-q1'}]);
  root.append(rc);
  const q1 = ui.question('5.1', 'Có bao nhiêu sự cố an ninh hàng hải?', {id: 'gf-s5-q1'});
  add(q1, 'Sự cố hàng hải theo loại', 'số vụ / kỳ', 6, stackSpec('cat', CATS, 'geo-s5-1-incidents', 'stacked'));
  add(q1, 'Sự cố hàng hải theo khu vực', 'số vụ / kỳ', 6, stackSpec('reg', REGS, 'geo-s5-2-region', 'area'));
  add(q1, 'Bản đồ nhiệt sự cố an ninh theo khu vực', 'số vụ / kỳ', 12, c => { const d = count('reg', REGS); if (!d.ps.length) { c.body.append(ui.note('không có sự cố trong khoảng đã chọn.')); return null; }
    c.chartId = 'geo-s5-3-heatmap'; return charts.heatmap(c.body, {id: 'geo-s5-3-heatmap', rows: REGS.map(vi), cols: d.ps.map(p => F.period(p, d.f)), values: d.out, format: v => F.num(v, 0), unit: 'vụ', min: 0, labelW: 130, cellH: 26}); }, {est: 230});
  const q2 = ui.question('5.2', 'Sự cố so với các năm trước và theo loại tàu?', {id: 'gf-s5-q2'});
  add(q2, 'Sự cố hàng hải lũy kế theo tuần trong năm', 'số vụ lũy kế', 6, c => {
    const by = new Map(); rows.forEach(x => { const y = T.yearOf(x.d), w = Math.min(Math.floor(T.daysBetween(y + '-01-01', x.d) / 7), 52); if (!by.has(y)) by.set(y, new Array(53).fill(0)); by.get(y)[w]++; });
    const years = [...by.keys()].sort(), ly = T.yearOf(last), lw = Math.min(Math.floor(T.daysBetween(ly + '-01-01', last) / 7), 52);
    const series = years.map((y, i) => { let s = 0; return {key: y, label: String(y), color: pal[i % pal.length], width: y === ly ? 3 : 1.6, data: by.get(y).map((n, w) => { s += n; return y === ly && w > lw ? null : s; })}; });
    c.chartId = 'geo-s5-4-cumulative';
    return charts.line(c.body, {id: 'geo-s5-4-cumulative', labels: Array.from({length: 53}, (_, i) => 'Tuần ' + (i + 1)), series, format: v => F.num(v, 0), yTitle: 'số vụ lũy kế', sync: false, group: 'gf-s5-cum'}); }, {sig: () => ''});
  add(q2, 'Sự cố hàng hải theo loại tàu', 'số vụ / kỳ', 6, stackSpec('ves', VES, 'geo-s5-5-vessel', 'stacked'));

  /* 5.6 sự cố vs lượt tàu dầu (hai chart cùng trục thời gian, không kết luận nhân quả) */
  const CH = ctx.data.choke && ctx.data.choke.points;
  const ZONES = [['hormuz', 'Hormuz (Vịnh Ba Tư, Hormuz, Vịnh Oman)', ['persian gulf', 'hormuz', 'gulf of oman']], ['bab_el_mandeb', 'Bab el-Mandeb (Biển Đỏ, Vịnh Aden)', ['red sea', 'gulf of aden']]]
    .filter(z => CH && CH[z[0]] && CH[z[0]].f && Array.isArray(CH[z[0]].f.n_tanker));
  if (ZONES.length) {
    let zone = ZONES[0][0];
    const c = ui.card('Sự cố hàng hải và lượt tàu dầu qua eo biển', 'số vụ/tuần · lượt tàu dầu/ngày (MA7, trung bình tuần) · chỉ số = MA7 / trung bình cùng kỳ các năm trước × 100', null, {span: 12});
    const sel = ui.el('select'); ZONES.forEach(z => { const o = ui.el('option', '', ui.esc(z[1])); o.value = z[0]; sel.append(o); });
    const bar = ui.el('div', 'gf-ctl'); const lab = ui.el('label', '', 'Khu vực '); lab.append(sel); bar.append(lab); c.body.append(bar);
    const host = ui.el('div', 'gf-multi'); c.body.append(host);
    ui.question('5.3', 'Sự cố có đi cùng lưu lượng tàu dầu giảm không?', {id: 'gf-s5-q3'}).append(c.el);
    let apis = []; const zc = {};
    const draw = () => {
      apis.forEach(a => a && a.destroy && a.destroy()); apis = []; host.replaceChildren(); host.style.minHeight = '';
      const pt = CH[zone], z = ZONES.find(x => x[0] === zone), keys = z[2], fq = 'W';
      const Z = zc[zone] || (zc[zone] = (() => {   // phần nặng (MA7, baseline, gộp tuần) không phụ thuộc bộ lọc → tính một lần cho mỗi khu vực
        const arr = pt.f.n_tanker, dates = arr.map((_, i) => T.addDays(pt.start, i)), ma7 = util.ma(arr, 7);
        const idx = util.index(ma7, util.baseline(ma7, dates, 'avg'));
        const wk = (v) => { const g = util.aggregate(dates, v, fq, 'mean', {minCover: 0.4}); return new Map(g.dates.map((d, i) => [d, g.values[i]])); };
        return {arr, dates, lastT: util.lastDate(dates, arr), mMa: wk(ma7), mIdx: wk(idx)}; })());
      const {arr, dates, lastT, mMa, mIdx} = Z, from = util.rangeFrom(ctx.state.range, lastT), inz = new Map();
      rows.forEach(x => { if (keys.includes(x.reg.toLowerCase())) { const p = T.periodStart(x.d, fq); inz.set(p, (inz.get(p) || 0) + 1); } });
      const lo = from ? T.periodStart(from, fq) : T.periodStart(dates[0], fq), hi = T.periodStart(lastT, fq), labels = [];
      for (let p = lo; p <= hi; p = T.addDays(p, 7)) labels.push(p);
      const incs = labels.map(p => p >= T.periodStart(rows[0].d, fq) ? (inz.get(p) || 0) : null), trn = labels.map(p => mMa.get(p) ?? null), ix = labels.map(p => mIdx.get(p) ?? null);
      c.setFooter(`<span>Nguồn: ${ui.esc(src.source)} · IMF PortWatch (${F.date(lastT)})</span><span>Quan sát cuối sự cố: ${F.date(src.asOf)} · lượt tàu: ${F.date(lastT)}</span><span class="gf-st" data-status="estimate">data_status: ${ui.esc(src.status)} / ước tính (AIS)</span>`);
      const common = {labels, freq: fq, group: 'gf-s5-sync', sync: true, zero: true};
      host.append(ui.el('p', 'gf-pt', 'Số sự cố / tuần <small>vụ</small>'));
      apis.push(charts.column(host, {...common, id: 'geo-s5-6a', height: 170, legend: false, format: v => F.num(v, 0), series: [{key: 'inc', label: 'Số sự cố', data: incs, color: pal[2]}]}));
      host.append(ui.el('p', 'gf-pt', 'Lượt tàu dầu MA7 và chỉ số lượt tàu <small>lượt/ngày · chỉ số</small>'));
      apis.push(charts.line(host, {...common, id: 'geo-s5-6b', height: 190, format: v => F.num(v, 0), yTitle: 'lượt tàu dầu/ngày', y1Title: 'chỉ số',
        series: [{key: 'ma', label: 'Lượt tàu dầu MA7 (TB tuần)', data: trn, color: pal[0]}, {key: 'ix', label: 'Chỉ số lượt tàu (cùng kỳ các năm trước = 100)', data: ix, color: pal[3], yAxis: 'y1', dash: [5, 4]}]}));
      apis.forEach(a => a && a.chart && (a.chart.options.scales.y1 && (a.chart.options.scales.y1.grid.drawOnChartArea = false), 0));
    };
    const zit = {el: c.el, body: host, est: 440, sig: null, sigNow: () => zone + '|' + ctx.state.range, render() { zit.sig = zit.sigNow(); draw(); }};
    sel.addEventListener('change', () => { zone = sel.value; lz.stale(zit); lz.flush(); });
    items.push(lz.add(zit));
  }
  lz.first(items);
  ctx.on('change', redraw);
});
if (window.GeoFlows) reg(); else document.addEventListener('DOMContentLoaded', reg);
})();
