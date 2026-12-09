/* Geopolitical Energy Monitor · sub-tab 2 «Eo biển & Tuyến vận tải» (Dầu khí › Bức tranh ngành › 07 Dòng chảy thương mại).
   Dữ liệu: GEO_CHOKE (IMF PortWatch, lượt tàu/ngày theo loại tàu từ AIS). Không bảng dữ liệu, không bình luận, không nội suy; ngày thiếu = null (màu xám riêng).
   Baseline: trung bình / trung vị các năm trước (cùng ngày lịch ±3 ngày, bỏ năm bất thường), 90 ngày trước đó, cố định trước sự kiện (khoảng ngày tự chọn), hoặc khoảng năm tự chọn.
   Thiếu hụt gộp = SUM(MAX(B−A,0)); ròng = SUM(A−B). Hai metric lưu riêng, chỉ là chỉ báo lượt tàu, không quy đổi thành lượng dầu. */
(() => {
'use strict';
const G = window.GeoFlows; if (!G) return;
const MAJOR = ['hormuz', 'bab_el_mandeb', 'suez', 'malacca', 'cape_good_hope', 'bosporus', 'oresund', 'panama', 'taiwan', 'sunda', 'lombok'];
const TYPES = [['n_tanker', 'Tàu dầu'], ['n_container', 'Tàu container'], ['n_dry_bulk', 'Tàu hàng rời khô'], ['n_general_cargo', 'Tàu hàng tổng hợp'], ['n_roro', 'Tàu Ro-Ro'], ['n_total', 'Tất cả loại tàu']];
const CAPF = {n_tanker: 'capacity_tanker', n_container: 'capacity_container', n_dry_bulk: 'capacity_dry_bulk', n_general_cargo: 'capacity_general_cargo', n_roro: 'capacity_roro', n_total: 'capacity'};
const COMP = [['n_tanker', 'Tàu dầu', '#2938A8'], ['n_container', 'Tàu container', '#59C5C8'], ['n_dry_bulk', 'Tàu hàng rời khô', '#C29100'], ['n_general_cargo', 'Tàu hàng tổng hợp', '#861C52'], ['n_roro', 'Tàu Ro-Ro', '#6171C5']];
const BMODES = [['prev', 'Cùng kỳ năm trước'], ['avg', 'TB các năm trước (theo mùa vụ)'], ['median', 'Trung vị các năm trước (theo mùa vụ)'], ['trailing', '90 ngày trước đó'], ['fixed', 'Cố định (trước sự kiện)'], ['custom', 'Tự chọn (khoảng năm)']];
const YEAR_COLORS = ['#9AA3B5', '#59C5C8', '#C29100', '#861C52', '#6171C5', '#2B8E91', '#8997D6', '#B45309'];
const NGAY = {raw: 1, ma7: 7, ma14: 14, ma30: 30};
const isNum = v => v != null && typeof v === 'number' && isFinite(v);
const isDark = () => document.documentElement.dataset.theme === 'dark';
const mixc = (a, b, f) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * f).toString(16).padStart(2, '0')).join(''); };
const quant = (arr, q) => { const x = arr.filter(isNum).sort((a, b) => a - b); if (!x.length) return null; const p = (x.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p); return x[lo] + (x[hi] - x[lo]) * (p - lo); };

G.register('s2', (root, ctx) => {
  const {data, util, ui, charts, colors, state} = ctx;
  const D = util.date, fmt = util.fmt, num = util.num, signed = util.signed, dmy = util.fmtDate, el = ui.el;
  const CH = () => data.choke, meta = () => (CH() && CH().meta) || {};
  let HOST = root; const live = [], thisYear = new Date().getFullYear(), years = []; for (let y = 2019; y < thisYear; y++) years.push(y);
  const L = {type: 'n_tanker', fixedFrom: '2025-01-01', fixedTo: '2026-02-27', cFrom: 2019, cTo: thisYear - 1, cum: 'gross', cumRange: 'YTD', cumFrom: '', cumTo: '', comp: 'abs', calYear: null};

  /* ---------- dữ liệu ---------- */
  const hasData = key => { const p = CH() && CH().points && CH().points[key]; return !!(p && p.f && Array.isArray(p.f.n_tanker) && p.f.n_tanker.filter(isNum).length >= 120); };
  const keys = () => { const ks = (CH() && CH().points) ? Object.keys(CH().points).filter(hasData) : []; return [...MAJOR.filter(k => ks.includes(k)), ...ks.filter(k => !MAJOR.includes(k)).sort((a, b) => CH().points[a].vi.localeCompare(CH().points[b].vi, 'vi'))]; };
  const route = () => { const ks = keys(); return ks.includes(state.route) ? state.route : (ks.includes('hormuz') ? 'hormuz' : ks[0]); };
  const datesOf = p => Array.from({length: p.f.n_tanker.length}, (_, i) => D.addDays(p.start, i));
  const typesOf = p => TYPES.filter(([f]) => Array.isArray(p.f[f]) && p.f[f].filter(isNum).length >= 60);
  const typeName = f => (TYPES.find(t => t[0] === f) || [])[1] || f;
  const ltn = (t, cap) => { const lc = t.charAt(0).toLowerCase() + t.slice(1); return t === 'Tất cả loại tàu' ? (cap ? 'tàu' : 'Lượt tàu') : (cap ? lc : 'Lượt ' + lc) };
  const lastIdx = arr => { for (let i = arr.length - 1; i >= 0; i--) if (isNum(arr[i])) return i; return -1; };
  const sm = (arr, n) => n > 1 ? util.ma(arr, n, 0.6) : arr;
  const pctChg = (a, b) => isNum(a) && isNum(b) && b > 0 ? (a / b - 1) * 100 : null;
  const portSrc = asOf => ({source: 'IMF PortWatch (AIS)', url: meta().url, asOf: asOf || meta().asof, status: meta().stale ? 'stale' : 'estimate'});
  const mode = () => BMODES.some(m => m[0] === state.baselineMode) ? state.baselineMode : 'prev';
  function baselineOf(A, dates, win = 3) {
    const m = mode(), ex = state.excludedYears || [];
    if (m === 'fixed') return util.baseline(A, dates, 'fixed', {from: L.fixedFrom, to: L.fixedTo});
    if (m === 'custom') return util.baseline(A, dates, 'avg', {excludedYears: ex, fromYear: L.cFrom, toYear: L.cTo, window: win});
    if (m === 'trailing') return util.baseline(A, dates, 'trailing', {days: 90});
    return util.baseline(A, dates, m, {excludedYears: ex, window: win});
  }
  function load() {
    const key = route(), p = CH().points[key], dates = datesOf(p), tys = typesOf(p);
    if (!tys.some(t => t[0] === L.type)) L.type = tys.length ? tys[0][0] : 'n_tanker';
    const A = p.f[L.type].slice(), B = baselineOf(A, dates), ia = lastIdx(A);
    if (!L.cumFrom || !L.cumTo) { L.cumTo = dates[Math.max(ia, 0)]; L.cumFrom = D.addDays(L.cumTo, -89); }
    return {key, p, dates, A, B, ia, anchor: dates[Math.max(ia, 0)], types: tys, name: p.vi};
  }

  /* ---------- thanh bộ lọc bổ sung ---------- */
  function extras(R) {
    const out = [], mk = (label, node) => { const g = el('label', 'gf-grp', label + ' '); g.append(node); return g; };
    const rs = el('select'); keys().forEach(k => { const o = el('option', '', ui.esc(CH().points[k].vi)); o.value = k; rs.append(o); }); rs.value = R.key;
    rs.addEventListener('change', () => ctx.setState({route: rs.value})); out.push(mk('Eo biển', rs));
    const ts = el('select'); R.types.forEach(([f, t]) => { const o = el('option', '', t); o.value = f; ts.append(o); }); ts.value = L.type;
    ts.addEventListener('change', () => { L.type = ts.value; rerender(); }); out.push(mk('Loại tàu', ts));
    const bs = el('select'); BMODES.forEach(([v, t]) => { const o = el('option', '', t); o.value = v; bs.append(o); }); bs.value = mode();
    bs.addEventListener('change', () => ctx.setState({baselineMode: bs.value})); out.push(mk('Cơ sở (baseline)', bs));
    const m = mode(), dateIn = (v, on) => { const i = el('input', 'gfs-date'); i.type = 'date'; i.value = v; i.addEventListener('change', () => i.value && on(i.value)); return i; };
    if (m === 'fixed') { const g = el('span', 'gf-grp', 'Từ '); g.append(dateIn(L.fixedFrom, v => { L.fixedFrom = v; rerender(); }), document.createTextNode(' đến '), dateIn(L.fixedTo, v => { L.fixedTo = v; rerender(); })); out.push(g); }
    if (m === 'custom') { const yIn = (v, on) => { const i = el('input', 'gfs-num'); i.type = 'number'; i.min = 2019; i.max = thisYear; i.value = v; i.addEventListener('change', () => on(+i.value)); return i; };
      const g = el('span', 'gf-grp', 'Năm '); g.append(yIn(L.cFrom, v => { L.cFrom = v; rerender(); }), document.createTextNode(' – '), yIn(L.cTo, v => { L.cTo = v; rerender(); })); out.push(g); }
    if (m === 'avg' || m === 'median' || m === 'custom') {
      const g = el('span', 'gf-grp', 'Loại năm'); out.push(g);
      years.forEach(y => { const c = el('button', 'gf-chip', String(y)); c.type = 'button'; c.setAttribute('aria-pressed', String((state.excludedYears || []).includes(y)));
        c.addEventListener('click', () => { const s = new Set(state.excludedYears || []); s.has(y) ? s.delete(y) : s.add(y); ctx.setState({excludedYears: [...s].sort()}); }); out.push(c); });
    }
    return out;
  }
  const seg = (items, cur, on) => { const g = el('div', 'gf-seg'); items.forEach(([k, t]) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', String(k === cur)); b.addEventListener('click', () => on(k)); g.append(b); }); return g; };
  const ctl = (card, ...nodes) => { const c = el('div', 'gfs-ctl'); nodes.forEach(n => c.append(n)); card.body.append(c); return c; };
  const view = (R, series, how, st) => util.view(R.dates, series, st || {range: state.range, freq: state.freq, ma: 'raw'}, how);
  const unitDay = () => state.freq === 'D' ? 'lượt/ngày' : 'lượt/ngày (TB theo kỳ)';
  const newCard = (title, unit, R, span, o) => { const c = ui.card(title, unit, portSrc(R.anchor), {span, ...(o || {})}); HOST.append(c.el); return c; };
  const add = c => { if (c) live.push(c); return c; };

  /* ---------- KPI ---------- */
  function cumWin(R) {
    const to = L.cumRange === 'Custom' ? L.cumTo : R.anchor;
    const from = L.cumRange === 'YTD' ? R.anchor.slice(0, 4) + '-01-01' : L.cumRange === '30D' ? D.addDays(R.anchor, -29) : L.cumRange === '90D' ? D.addDays(R.anchor, -89) : L.cumFrom;
    return {from, to};
  }
  function cumData(R) {
    const w = cumWin(R), i0 = R.dates.findIndex(d => d >= w.from), i1 = R.dates.findIndex(d => d > w.to), s = Math.max(i0, 0), e = i1 < 0 ? R.dates.length : i1;
    const A = R.A.slice(s, e), B = R.B.slice(s, e), cd = util.cumulativeDeficit(A, B);
    return {...w, dates: R.dates.slice(s, e), A, B, cd};
  }
  function kpis(R) {
    const tn = typeName(L.type), m7 = sm(R.A, 7), m30 = sm(R.A, 30), b7 = sm(R.B, 7), i = R.ia; if (i < 0) return;
    const i7 = lastIdx(m7), i30 = lastIdx(m30), idxv = i7 >= 0 && isNum(b7[i7]) && b7[i7] > 0 ? m7[i7] / b7[i7] * 100 : null, yy = util.yoy(R.dates, m7)[i7];
    const dc = idxv == null ? colors.gap : idxv < 98 ? colors.neg : idxv > 102 ? colors.pos : colors.baseline, cum = cumData(R), items = [
      ui.kpi(`${tn} · ngày gần nhất`, num(R.A[i], 0), {unit: 'lượt', note: dmy(R.dates[i]), color: dc}),
      ui.kpi(`${tn} · MA7`, i7 >= 0 ? num(m7[i7], 1) : '—', {unit: 'lượt/ngày', delta: pctChg(m7[i7], m7[i7 - 7]), deltaLabel: 'so với 7 ngày trước', note: i7 >= 0 ? dmy(R.dates[i7]) : '', color: dc}),
      ui.kpi(`${tn} · MA30`, i30 >= 0 ? num(m30[i30], 1) : '—', {unit: 'lượt/ngày', delta: pctChg(m30[i30], m30[i30 - 30]), deltaLabel: 'so với 30 ngày trước', note: i30 >= 0 ? dmy(R.dates[i30]) : '', color: dc}),
      ui.kpi('Chỉ số lượt tàu MA7', isNum(idxv) ? num(idxv, 0) : '—', {unit: '(cơ sở = 100)', delta: isNum(idxv) ? idxv - 100 : null, deltaLabel: 'so với cơ sở', note: i7 >= 0 ? dmy(R.dates[i7]) : '', color: dc}),
      ui.kpi('YoY (MA7)', isNum(yy) ? signed(yy, 1) : '—', {unit: '%', delta: yy, deltaText: isNum(yy) ? 'so với cùng ngày năm trước' : '—', note: i7 >= 0 ? dmy(R.dates[i7]) : '', color: dc}),
      ui.kpi(`Thiếu hụt lượt tàu lũy kế (${L.cumRange === 'Custom' ? 'tự chọn' : L.cumRange})`, isNum(cum.cd.gross) ? '−' + num(cum.cd.gross, 0) : '—', {unit: 'lượt tàu (gộp)', note: `Ròng: ${isNum(cum.cd.net) ? signed(cum.cd.net, 0) : '—'} lượt · ${dmy(cum.from)}–${dmy(cum.to)}`, color: dc})];
    HOST.append(ui.kpiRow(items));
  }

  /* ---------- 2.3 Daily transits ---------- */
  function dailyCard(R) {
    const tn = typeName(L.type), m7 = sm(R.A, 7), m30 = sm(R.A, 30), v = view(R, [R.A, m7, m30, R.B], 'mean');
    const c = newCard(`${ltn(tn)} qua eo biển theo ngày · ${R.name}`, `${unitDay()} · cột = thực tế, đường = MA7 / MA30, nét đứt = cơ sở`, R, 12);
    add(charts.column(c.body, {id: 'geo-s2-daily', labels: v.labels, freq: state.freq, tall: true, group: 'geo-s2-d', format: x => num(x, 1), yTitle: unitDay(),
      series: [{key: 'a', label: tn, data: v.values[0], type: 'bar', color: '#AAB4DC'}, {key: 'm7', label: 'MA7', data: v.values[1], type: 'line', color: '#2938A8', width: 2},
        {key: 'm30', label: 'MA30', data: v.values[2], type: 'line', color: '#C29100', width: 2}, {key: 'b', label: 'Cơ sở (baseline)', data: v.values[3], type: 'line', baseline: true}]}));
  }

  /* ---------- 2.4 Seasonality ---------- */
  function seasonCard(R) {
    const n = Math.max(7, NGAY[state.ma] || 1), tn = typeName(L.type), S = util.seasonal(R.dates, sm(R.A, n)), cy = D.yearOf(R.anchor), ex = new Set((state.excludedYears || []).map(Number));
    const pool = S.series.filter(s => s.year !== cy && !ex.has(s.year) && (mode() !== 'custom' || (s.year >= L.cFrom && s.year <= L.cTo)));
    const band = S.labels.map((_, i) => { const vs = pool.map(s => s.data[i]).filter(isNum); return vs.length >= 2 ? [quant(vs, .25), quant(vs, .5), quant(vs, .75)] : [null, null, null]; });
    const c = newCard(`Tính mùa vụ · ${R.name} · ${tn}`, `${tn} MA${n} (lượt/ngày), mỗi năm một đường · năm ${cy} nổi bật · vùng p25–p75 và trung vị của các năm trước (không gồm năm bị loại)`, R, 6);
    const ys = S.series.slice().sort((a, b) => a.year - b.year), others = ys.filter(s => s.year !== cy);
    const series = [{key: 'p25', label: 'p25', data: band.map(b => b[0]), color: 'rgba(0,0,0,0)', width: 0}, {key: 'p75', label: 'Vùng p25–p75', data: band.map(b => b[2]), color: 'rgba(138,147,166,.55)', width: 1},
      {key: 'med', label: 'Trung vị', data: band.map(b => b[1]), color: '#1F2A5C', width: 1.6, dash: [6, 4]},
      ...others.map((s, i) => ({key: 'y' + s.year, label: String(s.year) + (ex.has(s.year) ? ' (loại)' : ''), data: s.data, color: ex.has(s.year) ? '#C9CEDA' : YEAR_COLORS[i % YEAR_COLORS.length], width: 1.1, dash: ex.has(s.year) ? [2, 3] : undefined})),
      ...ys.filter(s => s.year === cy).map(s => ({key: 'y' + cy, label: String(cy), data: s.data, color: '#D6454B', width: 3}))];
    const ch = charts.line(c.body, {id: 'geo-s2-season', labels: S.labels, freq: 'D', tall: true, group: 'geo-s2-s', sync: false, format: x => num(x, 1), yTitle: 'lượt/ngày', series});
    if (ch) { const ds = ch.chart.data.datasets; ds.forEach(d => { d.spanGaps = true; }); ds[1].fill = {target: 0, above: 'rgba(138,147,166,.22)', below: 'rgba(138,147,166,.22)'}; ch.chart.update('none'); add(ch); const b0 = c.body.querySelector('.gf-legend button'); if (b0) b0.hidden = true; }
  }

  /* ---------- 2.5 Deviation ---------- */
  function devCard(R) {
    const n = NGAY[state.ma] || 1, tn = typeName(L.type), v = view(R, [sm(R.A, n), sm(R.B, n)], 'mean');
    const dev = v.values[0].map((a, i) => isNum(a) && isNum(v.values[1][i]) && v.values[1][i] > 0 ? (a / v.values[1][i] - 1) * 100 : null);
    const c = newCard(`Độ lệch lượt tàu qua eo biển so với cơ sở · ${R.name}`, `% lệch ${tn} so với cơ sở = (Thực tế / Cơ sở − 1) × 100 · ${state.freq === 'D' ? 'theo ngày' : 'theo kỳ'}${n > 1 ? ' · MA' + n : ''}`, R, 6);
    const ch = charts.column(c.body, {id: 'geo-s2-dev', labels: v.labels, freq: state.freq, tall: true, group: 'geo-s2-v', sync: false, format: x => signed(x, 0) + '%', yTitle: '% so với cơ sở', legend: false,
      series: [{key: 'dev', label: '% lệch', data: dev, type: 'bar', color: colors.pos}]});
    if (ch) { ch.chart.data.datasets[0].backgroundColor = dev.map(x => !isNum(x) ? colors.gap : x < 0 ? colors.neg : colors.pos); ch.chart.update('none'); add(ch); }
  }

  /* ---------- 2.6 Cumulative deficit ---------- */
  function cumCard(R) {
    const cum = cumData(R), tn = typeName(L.type), neg = L.cum === 'gross';
    const c = newCard(`Thiếu hụt lượt tàu lũy kế · ${R.name}`, neg ? 'lượt tàu · gộp: ΣMAX(B − A, 0), vẽ âm' : 'lượt tàu · ròng: Σ(A − B), âm = thiếu so với cơ sở', R, 12);
    const rg = seg([['YTD', 'YTD'], ['30D', '30D'], ['90D', '90D'], ['Custom', 'Tự chọn']], L.cumRange, v => { L.cumRange = v; rerender(); }), md = seg([['gross', 'Gộp (Σ MAX(B−A,0))'], ['net', 'Ròng (Σ (A−B))']], L.cum, v => { L.cum = v; rerender(); });
    const nodes = [rg, md];
    if (L.cumRange === 'Custom') { const mkd = (v, on) => { const i = el('input', 'gfs-date'); i.type = 'date'; i.value = v; i.addEventListener('change', () => i.value && on(i.value)); return i; };
      nodes.push(mkd(L.cumFrom, v => { L.cumFrom = v; rerender(); }), mkd(L.cumTo, v => { L.cumTo = v; rerender(); })); }
    ctl(c, ...nodes);
    const series = neg ? cum.cd.grossSeries.map(x => isNum(x) ? -x : null) : cum.cd.netSeries;
    c.body.append(el('p', 'gf-kpi-n', `${dmy(cum.from)} – ${dmy(cum.to)} · gộp: ${isNum(cum.cd.gross) ? '−' + num(cum.cd.gross, 0) : '—'} lượt · ròng: ${isNum(cum.cd.net) ? signed(cum.cd.net, 0) : '—'} lượt · ${cum.cd.days} ngày có đủ A và B`));
    add(charts.area(c.body, {id: 'geo-s2-cum', labels: cum.dates, freq: 'D', group: 'geo-s2-c', sync: false, legend: false, format: x => num(x, 0), yTitle: 'lượt tàu',
      series: [{key: 'c', label: neg ? 'Thiếu hụt gộp (cộng dồn)' : 'Lệch ròng (cộng dồn)', data: series, color: colors.neg, fill: true, width: 1.8}]}));
  }

  /* ---------- 2.7 / 2.8 Capacity ---------- */
  function capCards(R) {
    const f = CAPF[L.type], cap = R.p.f[f]; if (!Array.isArray(cap) || !cap.some(x => isNum(x) && x > 0)) return;
    const tn = typeName(L.type), n7 = Math.max(7, NGAY[state.ma] || 1), cm = sm(cap, n7), v = view(R, [cap, cm], 'mean');
    const src = {...portSrc(R.anchor)};
    const c1 = newCard(`Sức chở ${ltn(tn, 1)} ước tính · ${R.name}`, `DWT/ngày${state.freq === 'D' ? '' : ' (TB theo kỳ)'} · tổng tải trọng ước tính (DWT) của tàu qua eo, KHÔNG phải lượng hàng thực chở`, R, 6);
    add(charts.column(c1.body, {id: 'geo-s2-cap', labels: v.labels, freq: state.freq, group: 'geo-s2-cap', format: x => util.fmt.compact(x), yTitle: 'DWT/ngày',
      series: [{key: 'cap', label: 'Tải trọng ước tính', data: v.values[0], type: 'bar', color: '#AAB4DC'}, {key: 'ma', label: 'MA' + n7, data: v.values[1], type: 'line', color: '#2938A8', width: 2}]}));
    const cnt = R.p.f[L.type], rt = util.index(sm(cap, n7), sm(cnt, n7)).map(x => isNum(x) ? x / 100 : null), v2 = view(R, rt, 'mean');
    const c2 = newCard(`Sức chở bình quân mỗi lượt · ${R.name}`, `DWT/lượt · MA${n7} tải trọng ÷ MA${n7} số lượt (${tn})`, R, 6);
    add(charts.line(c2.body, {id: 'geo-s2-cappt', labels: v2.labels, freq: state.freq, group: 'geo-s2-cap', format: x => util.fmt.compact(x), yTitle: 'DWT/lượt', legend: false,
      series: [{key: 'pt', label: 'DWT/lượt', data: v2.values, color: '#2B8E91', width: 2}]}));
  }

  /* ---------- 2.9 Daily vessel crossings (cột chồng theo loại tàu + đường tổng; tuyệt đối / 100%) ---------- */
  function compCard(R) {
    const pct = L.comp === 'pct', cs = ctx.state;
    if (!pct) { const c = G.crossings && G.crossings(ctx, HOST, live, R.key, {span: 12, height: 320, title: `${R.name} — Lượt tàu qua eo biển theo ngày (theo loại tàu)`, id: 'geo-s2-comp'});
      if (c) { const bar = el('div', 'gfs-ctl'); bar.append(seg([['abs', 'Tuyệt đối'], ['pct', '100%']], L.comp, k => { L.comp = k; rerender(); })); c.body.prepend(bar); return; } }
    const comps = COMP.filter(([f]) => Array.isArray(R.p.f[f]) && R.p.f[f].filter(isNum).length >= 60); if (comps.length < 2) return;
    const v = view(R, comps.map(([f]) => R.p.f[f]), 'mean', {range: cs.range, freq: cs.freq, ma: cs.ma});
    const vals = v.values.map(arr => arr.map((x, i) => { const t = v.values.reduce((s, a) => s + (isNum(a[i]) ? a[i] : 0), 0); return isNum(x) && t > 0 ? x / t * 100 : null; }));
    const c = newCard(`Cơ cấu lưu lượng tàu · ${R.name}`, '% tổng lượt tàu (5 loại tàu)', R, 12);
    ctl(c, seg([['abs', 'Tuyệt đối'], ['pct', '100%']], L.comp, k => { L.comp = k; rerender(); }));
    add(charts.area(c.body, {id: 'geo-s2-comp', labels: v.labels, freq: state.freq, stacked: true, group: 'geo-s2-m', format: x => num(x, 0) + '%', yTitle: '%', min: 0, max: 100,
      series: comps.map(([f, t, col], i) => ({key: f, label: t, data: vals[i], color: col, width: 1, fill: true}))}));
  }

  /* ---------- 2.10 Calendar heatmap ---------- */
  function calCard(R) {
    const yrs = [...new Set(R.dates.filter((d, i) => isNum(R.A[i])).map(D.yearOf))].sort(); if (!yrs.length) return;
    if (!yrs.includes(L.calYear)) L.calYear = yrs.includes(D.yearOf(R.anchor)) ? D.yearOf(R.anchor) : yrs.at(-1);
    const tn = typeName(L.type), c = newCard(`Bản đồ nhiệt theo lịch · ${R.name}`, `Chỉ số lượt tàu (${tn}) theo ngày (cơ sở = 100; đỏ < 100, xanh > 100, xám = thiếu dữ liệu)`, R, 12);
    const ys = el('select'); yrs.forEach(y => { const o = el('option', '', String(y)); o.value = y; ys.append(o); }); ys.value = L.calYear; ys.addEventListener('change', () => { L.calYear = +ys.value; rerender(); });
    const lb = el('label', 'gf-grp', 'Năm '); lb.append(ys); ctl(c, lb);
    const y = L.calYear, d0 = y + '-01-01', end = y === D.yearOf(R.anchor) ? R.anchor : y + '-12-31', byDate = new Map(R.dates.map((d, i) => [d, i]));
    const W = 1000, Lm = 34, T = 22, cw = (W - Lm - 4) / 54, cs = Math.min(cw, 17), H = T + 7 * (cs + 1.5) + 4, dark = isDark(), neutral = dark ? '#232636' : '#F4F5F8';
    const dow0 = (new Date(D.d2t(d0)).getUTCDay() + 6) % 7, rows = [];
    let s = `<svg class="gfs-cal gf-svg" viewBox="0 0 ${W} ${H.toFixed(0)}" role="img">`;
    ['T2', 'T4', 'T6', 'CN'].forEach((t, k) => { s += `<text x="${Lm - 6}" y="${(T + [0, 2, 4, 6][k] * (cs + 1.5) + cs * .75).toFixed(1)}" font-size="10" text-anchor="end">${t}</text>`; });
    let lastM = -1;
    for (let d = d0; d <= end; d = D.addDays(d, 1)) {
      const off = D.daysBetween(d0, d) + dow0, wk = Math.floor(off / 7), dw = off % 7, x = Lm + wk * (cw), yy = T + dw * (cs + 1.5), i = byDate.get(d), a = i != null ? R.A[i] : null, b = i != null ? R.B[i] : null;
      const idx = isNum(a) && isNum(b) && b > 0 ? a / b * 100 : null, f = isNum(idx) ? Math.min(Math.abs(idx - 100) / 100, 1) : 0;
      const col = !isNum(idx) ? colors.gap : mixc(neutral, idx < 100 ? colors.neg : colors.pos, f);
      const mo = +d.slice(5, 7); if (mo !== lastM && dw < 4) { lastM = mo; s += `<text x="${x.toFixed(1)}" y="12" font-size="10">T${mo}</text>`; }
      s += `<rect class="gfs-day" x="${x.toFixed(1)}" y="${yy.toFixed(1)}" width="${(cs).toFixed(1)}" height="${cs.toFixed(1)}" rx="2" fill="${col}" data-d="${d}"/>`;
      rows.push([d, a, b, idx]);
    }
    const wrap = el('div', 'gf-chart', s + '</svg>'); wrap.style.height = 'auto'; c.body.append(wrap);
    const sv = wrap.firstChild, info = new Map(rows.map(r => [r[0], r]));
    sv.addEventListener('mousemove', e => { const t = e.target.closest('.gfs-day'); if (!t) return ui.tooltip.hide(); const r = info.get(t.dataset.d);
      ui.tooltip.show(`<b>${dmy(r[0])} · ${ui.esc(R.name)}</b><div>${ui.esc(tn)}: <span>${isNum(r[1]) ? num(r[1], 0) + ' lượt' : 'thiếu dữ liệu'}</span></div><div>Cơ sở (baseline): <span>${isNum(r[2]) ? num(r[2], 1) : '—'}</span></div><div>Chỉ số lượt tàu: <span>${isNum(r[3]) ? num(r[3], 0) : '—'}</span></div><div>Nguồn: IMF PortWatch</div>`, e.clientX, e.clientY); });
    sv.addEventListener('mouseleave', ui.tooltip.hide);
    const lg = el('div', 'gf-scale', `<span>0</span>` + [0, .25, .5, .75, 1].map(f => `<i style="background:${mixc(neutral, colors.neg, 1 - f)}"></i>`).join('') + `<i style="background:${neutral}"></i>` + [.25, .5, .75, 1].map(f => `<i style="background:${mixc(neutral, colors.pos, f)}"></i>`).join('') + `<span>200</span><i style="background:${colors.gap};margin-left:10px"></i><span>thiếu dữ liệu</span>`);
    wrap.after(lg);
    live.push({destroy() { ui.tooltip.hide(); }});
  }

  /* ---------- dựng ---------- */
  function build() {
    if (!CH() || !CH().points || !keys().length) { const w = el('div', 'gf-c12'); w.append(ui.note('chưa nạp được GEO_CHOKE (IMF PortWatch).')); root.append(w); return; }
    const R = load(); ui.filterBar({routes: null, extra: extras(R)});
    if (R.ia < 0) { const w = el('div', 'gf-c12'); w.append(ui.note('không có quan sát nào cho ' + R.name + ' · ' + typeName(L.type) + '.')); root.append(w); return; }
    const Q = (n, title, id) => { HOST = ui.question(n, title, {id}); return HOST; };
    Q('2.1', `${R.name} có bao nhiêu lượt tàu qua mỗi ngày?`); kpis(R); dailyCard(R);
    Q('2.2', 'So với mùa vụ và mức cơ sở, lưu lượng đang cao hay thấp?'); seasonCard(R); devCard(R);
    // 07/12/2026 (người dùng): bỏ 2.3 chart thiếu hụt lũy kế (cumCard() giữ lại, không gọi); ô KPI thiếu hụt lũy kế giữ ở hàng KPI.
    Q('2.3', 'Cơ cấu loại tàu và nhịp lưu thông theo ngày ra sao?'); compCard(R); calCard(R);
    Q('2.4', 'Tải trọng tàu qua eo biển lớn đến mức nào?'); capCards(R);
    // 07/12/2026 (người dùng): chuyển câu 'Dòng LNG qua Hormuz so với dầu thô' từ sub-tab Dòng dầu thô & LNG (đã bỏ) sang đây; chỉ hiện khi đang chọn eo Hormuz (dữ liệu WTO chỉ có Hormuz).
    if (R.key === 'hormuz') try { window.GeoFlows.embed && window.GeoFlows.embed.s3 && window.GeoFlows.embed.s3(root, ctx, '2.5'); } catch (e) { console.error('[geo-s2 embed s3]', e); }
  }
  function rerender() {
    while (live.length) { const x = live.pop(); try { x.destroy && x.destroy(); } catch (e) { /* bo qua */ } }
    root.replaceChildren();
    try { build(); } catch (e) { console.error('[geo-s2]', e); root.replaceChildren(); const w = el('div', 'gf-c12'); w.append(ui.note('không dựng được mục này (' + (e && e.message || e) + ').')); root.append(w); }
  }
  ctx.on('change', rerender);
  new MutationObserver(() => { if (root.isConnected) rerender(); }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  rerender();
});
})();
