/* Thép › Bức tranh ngành › 02 Thép xây dựng — Industry Monitor (05/12/2026).
   Dữ liệu: window.STEEL_REBAR (data/steel/rebar/rebar-monitor.js, scripts/build_steel_rebar.py). Bộ chart dùng chung: window.SteelChina.kit (steel-china.js).
   Nguyên tắc: thuần visualization, không nhận định; chỉ dựng chart có số thật, không nội suy, không kéo dài số cuối; tháng thiếu để trống.
   Chart cần số VSA (sản xuất/bán hàng/tồn kho/thị phần...) chưa dựng vì chưa có số công bố dạng bảng: xem STEEL_REBAR.meta.hidden. */
(() => {
'use strict';
let K = null, R = null;
const NAVY = '#1D2678', GOLD = '#c98a00', TEAL = '#2a9fa3';
const per = p => 'T' + (+p.slice(5, 7)) + '/' + p.slice(0, 4);
const perS = p => 'T' + (+p.slice(5, 7)) + '/' + p.slice(2, 4);
const prevY = p => (+p.slice(0, 4) - 1) + p.slice(4);
const prevM = p => { const y = +p.slice(0, 4), m = +p.slice(5, 7); return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); };
const S = k => { const s = R?.series?.[k]; return s && s.pts?.length ? s : null; };
const mp = s => new Map(s.pts);
const chg = (m, p, back) => { const a = m.get(p), b = m.get(back(p)); return K.fin(a) && K.fin(b) && b ? (a / b - 1) * 100 : null; };
const RANGES = [[1, '1N'], [3, '3N'], [0, 'Tất cả']];
const cut = (pts, y) => y ? K.cutRange(pts, y) : pts;
const srcOf = ss => [...new Set(ss.map(s => s.source))].join(' · ');


/* ---------- KPI strip ---------- */
function kpis(root) {
  const row = K.el('div', 'cn-kpis kpis');
  const add = (t, key, scale, unit, digits) => {
    const s = S(key); if (!s) return;
    const m = mp(s), l = s.pts.at(-1), v = l[1] / scale, mo = chg(m, l[0], prevM), yo = chg(m, l[0], prevY);
    const ch = (x, lbl) => K.fin(x) ? `<b class="${x >= 0 ? 'up' : 'dn'}">${K.pct(x)}</b> ${lbl}` : '';
    row.append(K.el('div', 'cn-kpi', `<div class="cn-kpi-t">${K.esc(t)}</div><div class="cn-kpi-v">${K.nf(v, digits)} <small>${K.esc(unit)}</small></div>
      <div class="cn-kpi-s"><span>${per(l[0])}</span>${ch(mo, 'so tháng trước')} ${ch(yo, 'so cùng kỳ')}</div><div class="cn-kpi-src">${K.esc(s.source)}</div>`));
  };
  add('Sản lượng thép thanh, thép góc', 'steel_bar', 1, 'nghìn tấn', 1);
  add('Sản lượng thép cán', 'steel_rolled', 1, 'nghìn tấn', 1);
  add('Giá thép CB300 D10 Hòa Phát', 'cb300_hpg', 1, 'nghìn đ/kg', 2);
  add('Vốn đầu tư thực hiện từ NSNN trong tháng', 'pub_inv', 1000, 'nghìn tỷ đồng', 1);
  if (row.children.length) root.append(row);
}

/* ---------- 2.1 Sản lượng thép cán, thép thanh và thép góc (Cục Thống kê) ---------- */
function outputChart(g) {
  const a = S('steel_rolled'), b = S('steel_bar'); if (!a || !b) return;
  const {bar, body} = K.card(g, {title: 'Sản lượng thép cán, thép thanh và thép góc (nghìn tấn)', id: 'th-rb-21', src: srcOf([a, b]), last: per(a.pts.at(-1)[0]),
    note: 'Số công nghiệp toàn ngành của Cục Thống kê, không phải số bán hàng VSA thành viên. Thép thanh, thép góc là một phần của thép cán. Chuỗi sản xuất–bán hàng–tồn kho theo VSA chưa dựng do chưa có số công bố dạng bảng. Bản số này lấy qua WiData (#82123, #82124); tab Chu kỳ ngành dùng bản NSO khác (data/steel-public-data.json) và hai bản lệch ở nhiều tháng trước 12/2025, chưa chốt phiên bản.'});
  let years = 3; const ma = mp(a), mb = mp(b);
  const draw = () => {
    const pts = cut(a.pts, years), dates = pts.map(p => p[0]), opt = K.baseOpts('nghìn tấn');
    opt.scales.y2 = {position: 'right', grid: {display: false}, border: {display: false}, ticks: {color: GOLD, font: {size: 11}, callback: v => v + '%'}};
    opt.plugins.tooltip.callbacks = {title: x => per(dates[x[0].dataIndex]), label: x => x.dataset.yAxisID === 'y2' ? x.dataset.label + ': ' + K.pct(x.raw) : x.dataset.label + ': ' + K.nf(x.raw, 1) + ' nghìn tấn', footer: () => 'Nguồn: ' + srcOf([a, b])};
    K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: dates.map(perS), datasets: [
      {label: 'Thép cán', data: dates.map(d => ma.get(d) ?? null), backgroundColor: NAVY, borderRadius: 2, yAxisID: 'y'},
      {label: 'Thép thanh, thép góc', data: dates.map(d => mb.get(d) ?? null), backgroundColor: TEAL, borderRadius: 2, yAxisID: 'y'},
      {type: 'line', label: 'Thép thanh, góc so cùng kỳ (%, trục phải)', data: dates.map(d => chg(mb, d, prevY)), borderColor: GOLD, backgroundColor: GOLD, pointRadius: 0, borderWidth: 1.6, yAxisID: 'y2', spanGaps: false}]}, options: opt});
  };
  K.seg(bar, RANGES.map(([y, t]) => [y, t]), years, y => { years = +y; draw(); });
  K.csvBtn(bar, 'thep-san-luong-nso', K.seriesCsv ? () => csvOf(['steel_rolled', 'steel_bar']) : () => []);
  draw();
}

function csvOf(keys) {
  const ss = keys.map(S).filter(Boolean), dates = [...new Set(ss.flatMap(s => s.pts.map(p => p[0])))].sort(), ms = ss.map(mp);
  return [['Kỳ', ...ss.map(s => `${s.name} (${s.unit})`)], ...dates.map(d => [d, ...ms.map(m => m.get(d) ?? '')]), [],
    ['Nguồn', ...ss.map(s => s.source)], ['Nhóm sản phẩm', ...ss.map(s => s.category)], ['Phạm vi', ...ss.map(s => s.coverage)], ['Ngày thu thập', ...ss.map(s => s.pub)], ['Trạng thái', ...ss.map(s => s.status)]];
}

/* ---------- 2.3 Mùa vụ tiêu thụ thép xây dựng (bán hàng VSA theo tháng; thiếu thì dùng sản lượng NSO) ---------- */
function seasonChart(g) {
  const vs = R.meta?.vsa?.sales?.month || {}, useV = Object.keys(vs).length >= 20, nso = S('steel_bar');
  if (!useV && !nso) return;
  const get = useV ? p => vs[p]?.v : p => mp(nso).get(p);
  const lastP = useV ? Object.keys(vs).sort().at(-1) : nso.pts.at(-1)[0], lastY = +lastP.slice(0, 4), ys = []; for (let y = lastY; y > lastY - 5; y--) ys.push(y);
  const used = ys.filter(y => Array.from({length: 12}, (_, j) => get(y + '-' + String(j + 1).padStart(2, '0'))).some(v => v != null));
  const title = useV ? 'Mùa vụ bán hàng thép xây dựng (nghìn tấn)' : 'Mùa vụ sản lượng thép thanh, thép góc (nghìn tấn)';
  const {bar, body} = K.card(g, {title, id: 'th-rb-23', src: useV ? vsaFoot(['sales']) : nso.source, last: per(lastP),
    note: (useV ? vsaNote + ' Mỗi đường một năm; tháng không có số để trống (năm 2025–2026 mới có vài tháng), không nối qua tháng thiếu.' : 'Sản lượng sản xuất (Cục Thống kê), chưa phải bán hàng.') + ' Năm hiện tại dừng ở tháng công bố gần nhất; bấm chú giải để ẩn/hiện từng năm.'});
  const col = [NAVY, GOLD, TEAL, '#9aa3b2', '#c3c9d6'], w = [3.2, 1.8, 1.6, 1.4, 1.4];
  const opt = K.baseOpts('nghìn tấn');
  opt.plugins.tooltip.callbacks = {title: x => 'Tháng ' + x[0].label, label: x => 'Năm ' + x.dataset.label + ': ' + K.nf(x.raw, 1) + ' nghìn tấn', footer: () => 'Nguồn: ' + (useV ? 'VSA' : nso.source)};
  K.mk(K.canvas(body, 320), {type: 'line', data: {labels: Array.from({length: 12}, (_, i) => 'T' + (i + 1)), datasets: used.map((y, i) => ({label: String(y),
    data: Array.from({length: 12}, (_, j) => get(y + '-' + String(j + 1).padStart(2, '0')) ?? null), borderColor: col[ys.indexOf(y)], backgroundColor: col[ys.indexOf(y)], borderWidth: w[ys.indexOf(y)], pointRadius: 3, spanGaps: false, order: i}))}, options: opt});
  K.csvBtn(bar, 'thep-xd-mua-vu', useV ? () => vsaCsv(['sales']) : () => csvOf(['steel_bar']));
}

/* ---------- 2.7 Giá thép xây dựng theo thương hiệu ---------- */
const BRANDS = [['hpg', 'Hòa Phát', NAVY], ['vduc', 'Việt Đức', GOLD], ['vas', 'VAS', TEAL], ['pomina', 'Pomina', '#861C52'], ['kyoei', 'Kyoei', '#5b6bd6'],
  ['viety', 'Việt Ý', '#5b8c2a'], ['vsing', 'Việt Sing', '#e07b39'], ['vjs', 'VJS', '#7a5af5'], ['tungho', 'Tung Ho', '#9aa3b2']];
function brandChart(g) {
  const first = S('cb300_hpg'); if (!first) return;
  const {bar, body} = K.card(g, {title: 'Giá thép xây dựng theo thương hiệu (nghìn đ/kg)', id: 'th-rb-27', src: first.source, last: per(first.pts.at(-1)[0]),
    note: 'Giá niêm yết cuối tháng theo từng thương hiệu (WiData). Nguồn không ghi đồng nhất khu vực, VAT và điều kiện giao hàng giữa thương hiệu; các thương hiệu cùng quy cách D10 (CB300) hoặc D6 (CB240). CB240 chỉ có Hòa Phát; CB400 chưa có số. Từ T7/2026 nhiều thương hiệu không đổi mức niêm yết; tháng không có điểm để trống, không nội suy.'});
  let years = 3, prod = 'cb300';
  const keysOf = p => p === 'cb240' ? [['hpg', 'Hòa Phát', NAVY]] : BRANDS.filter(b => S('cb300_' + b[0]));
  const draw = () => {
    const bs = keysOf(prod).filter(b => S(prod + '_' + b[0])), dates = cut(first.pts, years).map(p => p[0]);
    const opt = K.baseOpts('nghìn đ/kg');
    opt.plugins.tooltip.callbacks = {title: x => per(dates[x[0].dataIndex]), label: x => x.dataset.label + ': ' + K.nf(x.raw, 2) + ' nghìn đ/kg', footer: () => 'Nguồn: ' + first.source};
    K.mk(K.canvas(body, 340), {type: 'line', data: {labels: dates.map(perS), datasets: bs.map(([k, n, c]) => { const m = mp(S(prod + '_' + k));
      return {label: n, data: dates.map(d => m.get(d) ?? null), borderColor: c, backgroundColor: c, borderWidth: k === 'hpg' ? 3 : 1.6, pointRadius: 0, spanGaps: false}; })}, options: opt});
  };
  K.seg(bar, [['cb300', 'Thép thanh CB300'], ['cb240', 'Thép cuộn CB240']], prod, p => { prod = p; draw(); });
  K.seg(bar, RANGES.map(([y, t]) => [y, t]), years, y => { years = +y; draw(); });
  K.csvBtn(bar, 'thep-gia-thuong-hieu', () => csvOf(['cb300_' + 'hpg', ...BRANDS.slice(1).map(b => 'cb300_' + b[0]), 'cb240_hpg']));
  draw();
}

/* ---------- 2.8 Giá thép xây dựng Việt Nam và Trung Quốc ---------- */
function vsChina(g) {
  const v = S('cb300_hpg'), c = S('cn_rebar'); if (!v || !c) return;
  const {bar, body} = K.card(g, {title: 'Giá thép xây dựng Việt Nam và Trung Quốc', id: 'th-rb-28', src: srcOf([v, c]), last: per(c.pts.at(-1)[0]),
    note: 'Việt Nam: thép thanh CB300 D10 Hòa Phát, giá niêm yết cuối tháng (nghìn đ/kg). Trung Quốc: rebar nội địa, giá cuối tháng (CNY/tấn), chưa ghi quy cách và điều kiện giao hàng. Chế độ giá tuyệt đối giữ đơn vị gốc trên hai trục, không quy đổi tiền tệ; chế độ chỉ số lấy tháng đầu của khoảng đang xem (cả hai chuỗi cùng có số) = 100.'});
  let years = 0, mode = 'idx'; const mv = mp(v), mc = mp(c);
  const draw = () => {
    const dates = cut(v.pts, years).map(p => p[0]).filter(d => mc.has(d)), opt = K.baseOpts(mode === 'idx' ? 'Chỉ số (tháng đầu = 100)' : 'nghìn đ/kg');
    const base = dates.find(d => mv.has(d) && mc.has(d)), bv = mv.get(base), bc = mc.get(base);
    const dv = dates.map(d => mv.get(d) ?? null), dc = dates.map(d => mc.get(d) ?? null);
    const cfg = mode === 'idx' ? [dv.map(x => x == null ? null : x / bv * 100), dc.map(x => x == null ? null : x / bc * 100)] : [dv, dc];
    if (mode === 'abs') opt.scales.y2 = {position: 'right', grid: {display: false}, border: {display: false}, title: {display: true, text: 'CNY/tấn', color: '#64748B', font: {size: 11}}, ticks: {color: TEAL, font: {size: 11}}};
    opt.plugins.tooltip.callbacks = {title: x => per(dates[x[0].dataIndex]), label: x => mode === 'idx' ? x.dataset.label + ': ' + K.nf(x.raw, 1) : x.dataset.label + ': ' + K.nf(x.raw, 2) + (x.datasetIndex ? ' CNY/tấn' : ' nghìn đ/kg'),
      footer: () => (mode === 'idx' ? 'Gốc: ' + per(base) + ' = 100 · ' : '') + 'Nguồn: ' + srcOf([v, c])};
    K.mk(K.canvas(body, 340), {type: 'line', data: {labels: dates.map(perS), datasets: [
      {label: 'Việt Nam · CB300 D10 Hòa Phát' + (mode === 'abs' ? ' (nghìn đ/kg)' : ''), data: cfg[0], borderColor: NAVY, backgroundColor: NAVY, borderWidth: 2.4, pointRadius: 0, yAxisID: 'y', spanGaps: false},
      {label: 'Trung Quốc · rebar nội địa' + (mode === 'abs' ? ' (CNY/tấn, trục phải)' : ''), data: cfg[1], borderColor: TEAL, backgroundColor: TEAL, borderWidth: 2.4, pointRadius: 0, yAxisID: mode === 'abs' ? 'y2' : 'y', spanGaps: false}]}, options: opt});
  };
  K.seg(bar, [['idx', 'Chỉ số = 100'], ['abs', 'Giá tuyệt đối']], mode, m => { mode = m; draw(); });
  K.seg(bar, [[1, '1N'], [3, '3N'], [0, 'Tất cả']], years, y => { years = +y; draw(); });
  K.csvBtn(bar, 'thep-viet-nam-trung-quoc', () => csvOf(['cb300_hpg', 'cn_rebar']));
  draw();
}

/* ---------- 2.9 Giá nguyên liệu đầu vào (small multiples, trục thời gian chung, trục giá riêng) ---------- */
const MONTHS_OF = {6: 'T6', 12: '1N', 36: '3N', 60: '5N', 0: 'Tất cả'};
const addM = (p, n) => { const y = +p.slice(0, 4), m = +p.slice(5, 7) - 1 + n; return (y + Math.floor(m / 12)) + '-' + String(((m % 12) + 12) % 12 + 1).padStart(2, '0'); };
const monthRange = (a, b) => { const out = []; for (let p = a; p <= b; p = addM(p, 1)) out.push(p); return out; };
function inputs(g) {
  if (window.STEEL_INPUTS && window.SteelRebarInputs && window.SteelRebarInputs.build(g, {K, R})) return;   // 05/12/2026: Raw Materials Market Tracker (giá ngày); bản bình quân tháng bên dưới là phương án dự phòng
  const cells = [
    {key: 'iron_ore_wb', title: 'Quặng sắt 62% Fe CFR Trung Quốc', col: NAVY, extra: []},
    {key: 'coking_usd', title: 'Than luyện cốc Premium Low Vol FOB Úc', col: GOLD, extra: []},
    {key: 'hms_vn_usd', title: 'Thép phế HMS 1/2 80:20', col: TEAL, extra: [['hms_usd', '#9aa3b2']], brk: [['2025-07', 'T7/2025: Platts đổi cảng tham chiếu Dangjin → Phú Mỹ']]},
    {key: 'billet_usd', title: 'Phôi thép billet CFR Đông Nam Á', col: '#861C52', extra: [], brk: [['2026-05', '4/5/2026: Platts đổi quy cách 130×130 → 150×150 mm']]}].filter(c => S(c.key));
  if (!cells.length) return;
  const all = cells.flatMap(c => [c.key, ...c.extra.map(e => e[0])]).map(S).filter(Boolean);
  const lastTxt = cells.map(c => { const s = S(c.key); return c.title.split(' ').slice(0, 2).join(' ') + ' ' + per(s.pts.at(-1)[0]); }).join(' · ');
  const {bar, body} = K.card(g, {title: 'Giá nguyên liệu đầu vào ngành thép', id: 'th-rb-29', wide: true, src: srcOf(all), last: lastTxt,
    note: 'Mỗi nguyên liệu một trục giá riêng (USD), chung trục thời gian; không gộp các benchmark thành một chuỗi. Quặng sắt: World Bank Pink Sheet, bình quân tháng (đơn vị gốc USD/dmtu), từ 2015. Than luyện cốc, thép phế, phôi thép: bình quân tháng in trong bảng giá nguyên liệu của báo cáo thị trường thép (VietnamBiz; VSA đến T11/2025, VNSteel tổng hợp từ 2026), chưa có chuỗi ngày/tuần nên chỉ xem theo tháng. Thép phế: bảng VSA dùng HMS 1/2 80:20 CFR Đông Á (đến T11/2025), bảng 2026 dùng CFR Việt Nam; hai benchmark được vẽ riêng (đường xám nhạt = CFR Đông Á), MoM/YoY chỉ tính trong cùng benchmark. Than luyện cốc và phôi thép tháng 2–4/2026 lấy từ bảng VNSteel nên YoY dùng số cùng kỳ ghi trong chính bảng đó. Cờ ⚑ trên chart đánh dấu thay đổi phương pháp của Platts đã xác minh qua ghi chú thuê bao công khai (thép phế: từ 2/7/2025 cảng tham chiếu đổi từ Dangjin, Hàn Quốc sang Phú Mỹ, Việt Nam; phôi thép: từ 4/5/2026 quy cách đổi từ 130×130 mm sang 150×150 mm); các bảng báo cáo có thể chưa phản ánh ngay. Tháng không có số để trống (đường đứt), không nội suy; chưa có số từ T5/2026 (báo cáo chưa phát hành) và T12/2024, T12/2025–T1/2026 chưa có số in trong báo cáo đã thu thập; không có Platts/CommodityScope/SteelOrbis (chặn truy cập hoặc trả phí).'});
  let months = 36, charts = [];
  K.seg(bar, [['d', 'Ngày'], ['w', 'Tuần'], ['m', 'Tháng']], 'm', () => {}).querySelectorAll('button').forEach(b => { if (b.dataset.k !== 'm') { b.disabled = true; b.title = 'Chưa có số ngày/tuần có nguồn công khai'; b.style.opacity = '.45'; b.style.cursor = 'not-allowed'; } });
  const wrap = K.el('div', 'rb-sm'); body.append(wrap);
  const yoyOf = (s, p) => { const pm = s.pts_meta?.[p]?.prev; if (K.fin(pm)) return (mp(s).get(p) / pm - 1) * 100; return chg(mp(s), p, prevY); };
  const draw = () => {
    charts.forEach(ch => ch.destroy()); charts = []; wrap.replaceChildren();
    const end = all.map(s => s.pts.at(-1)[0]).sort().at(-1), start = months ? addM(end, -months + 1) : all.map(s => s.pts[0][0]).sort()[0], dates = monthRange(start, end);
    cells.forEach(c => {
      const sers = [[c.key, c.col, true], ...c.extra.map(e => [e[0], e[1], false])].map(([k, col, main]) => ({s: S(k), col, main})).filter(x => x.s);
      const m0 = sers[0].s, mm = mp(m0), l = m0.pts.at(-1), mo = chg(mm, l[0], prevM), yo = yoyOf(m0, l[0]);
      const ch = (x, t) => K.fin(x) ? `<b class="${x >= 0 ? 'up' : 'dn'}">${K.pct(x)}</b> ${t}` : '';
      const cell = K.el('div', 'rb-sm-c', `<div class="rb-sm-h"><div><b>${K.esc(c.title)}</b><small>${K.esc(m0.unit)} · ${K.esc(m0.benchmark || m0.name)}</small>${c.extra.length ? `<small>Nét xám: ${K.esc(S(c.extra[0][0]).benchmark || '')} (đến ${per(S(c.extra[0][0]).pts.at(-1)[0])})</small>` : ''}</div>` +
        `<div class="rb-sm-v">${K.nf(l[1], 1)} <small>${per(l[0])}</small><span class="rb-sm-d">${ch(mo, 'MoM')} · ${ch(yo, 'YoY')}</span></div></div>`);
      const w = K.el('div', 'cn-cv'); w.style.height = '190px'; const cv = document.createElement('canvas'); w.append(cv); cell.append(w);
      cell.append(K.el('div', 'rb-sm-s', 'Nguồn: ' + K.esc(m0.source))); wrap.append(cell);
      if (!sers.some(x => dates.some(d => mp(x.s).has(d)))) { w.replaceChildren(K.el('div', 'rb-sm-empty', 'Chưa có số trong khoảng này (kỳ cuối ' + per(l[0]) + ')')); return; }
      const opt = K.baseOpts(''); opt.plugins.legend.display = false;
      opt.plugins.tooltip.callbacks = {title: x => per(dates[x[0].dataIndex]), label: x => x.dataset.label + ': ' + K.nf(x.raw, 1) + ' ' + m0.unit,
        footer: x => { const s = sers[x[0].datasetIndex].s, pm = s.pts_meta?.[dates[x[0].dataIndex]]; return pm ? 'Nguồn: ' + pm.src : 'Nguồn: ' + s.source; }};
      const brk = (c.brk || []).filter(b => dates.includes(b[0]));
      const brkPlugin = {id: 'brk', afterDatasetsDraw(chart) { if (!brk.length) return; const x = chart.scales.x, a = chart.chartArea, cx = chart.ctx; cx.save(); brk.forEach(b => { const px = x.getPixelForValue(dates.indexOf(b[0])); cx.strokeStyle = 'rgba(134,28,82,.6)'; cx.setLineDash([4, 3]); cx.lineWidth = 1; cx.beginPath(); cx.moveTo(px, a.top); cx.lineTo(px, a.bottom); cx.stroke(); cx.setLineDash([]); cx.fillStyle = 'rgba(134,28,82,.9)'; cx.font = '600 10px Inter, sans-serif'; cx.textAlign = px > (a.left + a.right) / 2 ? 'right' : 'left'; cx.fillText('⚑ ' + b[1], px + (cx.textAlign === 'right' ? -4 : 4), a.top + 10); }); cx.restore(); }};
      charts.push(K.mk(cv, {plugins: [brkPlugin], type: 'line', data: {labels: dates.map(perS), datasets: sers.map(x => { const m = mp(x.s); return {label: x.s.benchmark || x.s.name, data: dates.map(d => m.get(d) ?? null), borderColor: x.col, backgroundColor: x.col,
        borderWidth: x.main ? 2 : 1.6, pointRadius: dates.length <= 40 ? 2.5 : 0, spanGaps: false}; })}, options: opt}));
    });
  };
  K.seg(bar, Object.entries(MONTHS_OF).map(([k, t]) => [k, t]), months, y => { months = +y; draw(); });
  K.csvBtn(bar, 'thep-nguyen-lieu', () => { const rows = [['Kỳ', 'Chuỗi', 'Benchmark', 'Giá trị', 'Đơn vị', 'Tần suất', 'Loại giá', 'Nguồn', 'URL nguồn', 'Ngày công bố', 'Trạng thái']];
    all.forEach(s => s.pts.forEach(([p, v]) => { const pm = s.pts_meta?.[p]; rows.push([p, s.name, s.benchmark || '', v, s.unit, 'tháng', 'bình quân tháng đã công bố', pm ? pm.src : s.source, pm ? pm.url : s.url, pm ? pm.pub : s.pub, 'reported']); })); return rows; });
  draw();
}

/* ---------- 2.10 Vốn đầu tư thực hiện từ NSNN ---------- */
function publicInv(g) {
  const s = S('pub_inv'), yo = S('pub_inv_yoy'); if (!s || !yo) return;
  const {bar, body} = K.card(g, {title: 'Vốn đầu tư thực hiện từ ngân sách nhà nước (nghìn tỷ đồng)', id: 'th-rb-210', wide: true, src: s.source, last: per(s.pts.at(-1)[0]),
    note: 'Vốn đầu tư thực hiện từ NSNN của Cục Thống kê, không phải số giải ngân đầu tư công của Bộ Tài chính; hai chỉ tiêu không nối thành một chuỗi (chưa dựng chuỗi giải ngân Bộ Tài chính). Chế độ lũy kế cộng dồn các tháng trong năm, chỉ tính khi đủ số từ tháng 1; tăng trưởng lũy kế so cùng kỳ chỉ tính khi cả hai năm đủ số.'});
  let years = 5, mode = 'm'; const m = mp(s), my = mp(yo);
  const months = s.pts.map(p => p[0]);
  const cum = new Map(); { const acc = {}; months.forEach(d => { const y = d.slice(0, 4), n = +d.slice(5, 7); acc[y] = acc[y] || {s: 0, n: 0};
    if (acc[y].n === n - 1) { acc[y].s += m.get(d); acc[y].n = n; cum.set(d, acc[y].s); } else acc[y].n = -99; }); }
  const draw = () => {
    const dates = cut(s.pts, years).map(p => p[0]), val = d => mode === 'm' ? m.get(d) : cum.get(d);
    const yoy = d => mode === 'm' ? (my.get(d) ?? null) : (K.fin(cum.get(d)) && K.fin(cum.get(prevY(d))) && cum.get(prevY(d)) ? (cum.get(d) / cum.get(prevY(d)) - 1) * 100 : null);
    const opt = K.baseOpts('nghìn tỷ đồng'); opt.scales.y2 = {position: 'right', grid: {display: false}, border: {display: false}, ticks: {color: GOLD, font: {size: 11}, callback: v => v + '%'}};
    opt.plugins.tooltip.callbacks = {title: x => per(dates[x[0].dataIndex]) + (mode === 'c' ? ' · lũy kế từ T1' : ''), label: x => x.datasetIndex ? 'So cùng kỳ: ' + K.pct(x.raw) : K.nf(x.raw, 1) + ' nghìn tỷ đồng', footer: () => 'Nguồn: ' + s.source};
    K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: dates.map(perS), datasets: [
      {label: mode === 'm' ? 'Vốn thực hiện trong tháng' : 'Vốn thực hiện lũy kế từ đầu năm', data: dates.map(d => { const x = val(d); return K.fin(x) ? x / 1000 : null; }), backgroundColor: NAVY, borderRadius: 2, yAxisID: 'y'},
      {type: 'line', label: 'So cùng kỳ (%, trục phải)', data: dates.map(yoy), borderColor: GOLD, backgroundColor: GOLD, pointRadius: 0, borderWidth: 1.6, yAxisID: 'y2', spanGaps: false}]}, options: opt});
  };
  K.seg(bar, [['m', 'Trong tháng'], ['c', 'Lũy kế từ đầu năm']], mode, x => { mode = x; draw(); });
  K.seg(bar, [[3, '3N'], [5, '5N'], [0, 'Tất cả']], years, y => { years = +y; draw(); });
  K.csvBtn(bar, 'thep-von-nsnn', () => csvOf(['pub_inv', 'pub_inv_yoy']));
  draw();
}

/* ---------- Thị phần bán hàng thép xây dựng 9T/2026 (VSA, một kỳ lũy kế) ---------- */
function shareChartSnapshot(g) {
  const sh = R.meta?.share; if (!sh?.rows?.length) return;
  const {bar, body} = K.card(g, {title: 'Thị phần bán hàng thép xây dựng theo doanh nghiệp (%)', id: 'th-rb-213', wide: true, src: sh.source, last: sh.period,
    note: sh.coverage + '. Chỉ có một kỳ lũy kế, chưa có chuỗi theo thời gian nên chưa vẽ diễn biến thị phần; không áp cơ cấu kỳ này cho kỳ khác. Hòa Phát và VNSTEEL: sản lượng làm tròn theo bài báo (hơn 4,07 và hơn 1,42 triệu tấn).'});
  const rows = sh.rows, opt = K.baseOpts('%'); opt.indexAxis = 'y'; opt.plugins.legend.display = false;
  opt.scales.x = {grid: {color: '#EEF0F6'}, ticks: {color: '#64748B', font: {size: 11}, callback: v => v + '%'}}; delete opt.scales.y.title;
  opt.scales.y = {grid: {display: false}, ticks: {color: '#1b2030', font: {size: 12}}};
  opt.plugins.tooltip.callbacks = {label: x => K.nf(x.raw, 2) + '% · ' + K.nf(rows[x.dataIndex][2], 0) + ' nghìn tấn', footer: () => 'Nguồn: ' + sh.source};
  K.mk(K.canvas(body, 230), {type: 'bar', data: {labels: rows.map(r => r[0]), datasets: [{data: rows.map(r => r[1]), backgroundColor: rows.map(r => r[0] === 'Hòa Phát' ? NAVY : TEAL), borderRadius: 3}]}, options: opt});
  K.csvBtn(bar, 'thep-thi-phan-9t2026', () => [['Doanh nghiệp', 'Thị phần (%)', 'Bán hàng (nghìn tấn)'], ...rows, [], ['Kỳ', sh.period], ['Nguồn', sh.source], ['URL', sh.url], ['Ngày đăng', sh.pub]]);
}

/* ---------- VSA: sản xuất, bán hàng, cơ cấu tiêu thụ (năm, 9 tháng, quý, tháng) ---------- */
const VY = ['2020', '2021', '2022', '2023', '2024', '2025'], V9 = ['2023-9M', '2024-9M', '2025-9M', '2026-9M'];
const VQ = ['2023-Q4', '2024-Q1', '2024-Q2', '2024-Q3', '2024-Q4', '2025-Q1', '2025-Q2', '2025-Q3', '2025-Q4', '2026-Q1'];
const VM = (() => { const a = []; for (let y = 2023; y <= 2026; y++) for (let m = 1; m <= 12; m++) { const k = y + '-' + String(m).padStart(2, '0'); if (k <= '2026-03') a.push(k); } return a; })();
// Tháng cuối lấy theo dữ liệu VSA hiện có (trước đây cắt cứng ở 2026-03 nên ẩn T4–T6/2026).
function extendVM() {
  const ks = Object.values(R.meta?.vsa || {}).flatMap(o => Object.keys(o.month || {})), mx = ks.sort().at(-1); if (!mx) return;
  let [y, m] = VM.at(-1).split('-').map(Number);
  while ((y + '-' + String(m).padStart(2, '0')) < mx) { m++; if (m > 12) { m = 1; y++; } VM.push(y + '-' + String(m).padStart(2, '0')); }
}
// Nhãn kỳ cuối: kỳ muộn nhất có số trong các chuỗi VSA đang vẽ (tháng, quý, lũy kế).
function vsaLast(keys) {
  const end = (mode, p) => mode === 'month' ? p : mode === 'quarter' ? p.slice(0, 4) + '-' + String(+p.slice(6) * 3).padStart(2, '0') : p.slice(0, 4) + '-' + String(parseInt(p.slice(5), 10)).padStart(2, '0');
  let best = null;
  keys.forEach(k => ['month', 'quarter', 'ytd'].forEach(md => Object.keys(R.meta?.vsa?.[k]?.[md] || {}).forEach(p => { const e = end(md, p); if (!best || e > best[0]) best = [e, md, p]; })));
  if (!best) return '';
  const [, md, p] = best;
  return md === 'month' ? per(p) : md === 'quarter' ? 'Q' + p.slice(6) + '/' + p.slice(0, 4) : parseInt(p.slice(5), 10) + 'T/' + p.slice(0, 4) + ' (lũy kế)';
}
const MODES = {y: ['year', VY, 'Năm'], ytd: ['ytd', V9, '9 tháng'], qt: ['quarter', VQ, 'Quý'], m: ['month', VM, 'Tháng']};
const vsaPts = (key, mode) => (R.meta?.vsa?.[key]?.[MODES[mode][0]]) || {};
const vLab = (p, mode) => mode === 'y' ? p : mode === 'ytd' ? '9T/' + p.slice(2, 4) : mode === 'qt' ? p.slice(5) + '/' + p.slice(2, 4) : 'T' + (+p.slice(5)) + '/' + p.slice(2, 4);
const prevP = (p, mode) => mode === 'y' ? String(+p - 1) : (+p.slice(0, 4) - 1) + p.slice(4);
const mainScope = o => /^VSA tổng hợp/.test(o?.sc || '');
const alphaBars = (arr, col) => arr.map(o => o && !mainScope(o) ? col + '88' : col);
const vsaFoot = keys => [...new Set(keys.flatMap(k => Object.keys(MODES).flatMap(m => Object.values(vsaPts(k, m)).map(o => o.src))))].join(' · ');
const vsaNote = 'Số VSA qua VietnamBiz, báo cáo thị trường nội địa 2025 (Chính phủ) và báo chí. Phạm vi khác nhau theo kỳ: 2020 thành viên VSA; 2021–2022 thống kê thị trường theo báo cáo; 2023 trở đi chủ yếu VSA tổng hợp (chưa xác nhận thành viên hay toàn ngành); 9T/2026 theo bảng doanh nghiệp VSA; Q1/2026 thành viên VSA. Cột nhạt = phạm vi khác "VSA tổng hợp"; các kỳ khác phạm vi không nối thành chuỗi và không tính tăng trưởng với nhau. Kỳ không có số để trống, không nội suy; tháng và quý chưa liên tục.';
function vsaCsv(keys) {
  const NM = {prod: 'Sản xuất', sales: 'Bán hàng', dom: 'Nội địa', exp: 'Xuất khẩu'}, out = [['Chỉ tiêu', 'Tần suất', 'Kỳ', 'Giá trị (nghìn tấn)', 'Phạm vi', 'Nguồn', 'URL', 'Ngày đăng', 'Cách tính']];
  keys.forEach(k => Object.entries(MODES).forEach(([m, [f]]) => Object.entries(R.meta.vsa[k]?.[f] || {}).sort().forEach(([p, o]) => out.push([NM[k], f, p, o.v, o.sc, o.src, o.url, o.pub, o.st]))));
  return out;
}
const modeSeg = (bar, mode, cb) => K.seg(bar, Object.entries(MODES).map(([k, v]) => [k, v[2]]), mode, m => cb(m));
const modeTitle = (m, p) => m === 'y' ? 'Năm ' + p : m === 'ytd' ? '9 tháng đầu năm ' + p.slice(0, 4) : m === 'qt' ? 'Quý ' + p.slice(5) + '/' + p.slice(0, 4) : per(p);
const vsaXAxis = opt => { opt.scales.x.ticks.autoSkip = true; opt.scales.x.ticks.maxRotation = 0; };
function vsaChart(g) {
  const P = R.meta?.vsa; if (!P?.prod?.year || !P?.sales?.year) return;
  extendVM();
  const {bar, body} = K.card(g, {title: 'Sản lượng sản xuất và bán hàng thép xây dựng (nghìn tấn)', id: 'th-rb-21v', src: vsaFoot(['prod', 'sales']), last: vsaLast(['prod', 'sales']), note: vsaNote + ' Chế độ "Sản xuất trừ bán hàng": chênh lệch cùng kỳ, cùng phạm vi, không phải tồn kho; dương = sản xuất lớn hơn bán hàng.'});
  let mode = 'y', view = 'sh'; const cov = K.el('div', 'pw-src cn-src'); bar.after(cov);
  const draw = () => {
    const per_ = MODES[mode][1], pp = vsaPts('prod', mode), ss = vsaPts('sales', mode), opt = K.baseOpts('nghìn tấn'); vsaXAxis(opt);
    const nP = per_.filter(p => pp[p]).length, nS = per_.filter(p => ss[p]).length; cov.textContent = 'Kỳ có số (' + MODES[mode][2].toLowerCase() + '): sản xuất ' + nP + '/' + per_.length + ' · bán hàng ' + nS + '/' + per_.length + '. Kỳ không có số để trống, không điền 0.'; cov.dataset.tidied = cov.innerHTML;
    if (view === 'gap') return drawGap(body, mode);
    const yoy = per_.map(p => { const a = ss[p], b = ss[prevP(p, mode)]; return a && b && a.sc === b.sc ? (a.v / b.v - 1) * 100 : null; });
    opt.scales.y2 = {position: 'right', grid: {display: false}, border: {display: false}, ticks: {color: GOLD, font: {size: 11}, callback: v => v + '%'}};
    opt.plugins.tooltip.callbacks = {title: x => modeTitle(mode, per_[x[0].dataIndex]), label: x => x.datasetIndex === 2 ? 'Bán hàng so cùng kỳ (cùng phạm vi): ' + K.pct(x.raw) : x.dataset.label + ': ' + K.nf(x.raw, 0) + ' nghìn tấn',
      afterBody: x => { const o = (x[0].datasetIndex === 0 ? pp : ss)[per_[x[0].dataIndex]]; return o ? ['Phạm vi: ' + o.sc, 'Nguồn: ' + o.src] : []; }};
    K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: per_.map(p => vLab(p, mode)), datasets: [
      {label: 'Sản xuất', data: per_.map(p => pp[p]?.v ?? null), backgroundColor: alphaBars(per_.map(p => pp[p]), NAVY), borderRadius: 2, yAxisID: 'y'},
      {label: 'Bán hàng', data: per_.map(p => ss[p]?.v ?? null), backgroundColor: alphaBars(per_.map(p => ss[p]), TEAL), borderRadius: 2, yAxisID: 'y'},
      {type: 'line', label: 'Bán hàng so cùng kỳ (%, trục phải)', data: yoy, borderColor: GOLD, backgroundColor: GOLD, pointRadius: 3, borderWidth: 1.6, yAxisID: 'y2', spanGaps: false}]}, options: opt});
  };
  K.seg(bar, [['sh', 'Sản xuất / Bán hàng'], ['gap', 'Sản xuất trừ bán hàng']], view, v => { view = v; draw(); });
  modeSeg(bar, mode, m => { mode = m; draw(); });
  K.csvBtn(bar, 'thep-xd-vsa-san-xuat-ban-hang', () => vsaCsv(['prod', 'sales', 'dom', 'exp']));
  draw();
}
function mixChart(g) {
  const P = R.meta?.vsa; if (!P?.dom?.year || !P?.exp?.year) return;
  extendVM();
  const {bar, body} = K.card(g, {title: 'Cơ cấu tiêu thụ thép xây dựng: nội địa và xuất khẩu (nghìn tấn)', id: 'th-rb-22', src: vsaFoot(['dom', 'exp']), last: vsaLast(['dom', 'exp']),
    note: vsaNote + ' Nội địa = bán hàng trừ xuất khẩu trong cùng bảng nguồn; tỷ trọng xuất khẩu = xuất khẩu / (nội địa + xuất khẩu). 9T/2026 chưa có số nội địa và xuất khẩu.'});
  let mode = 'y';
  const draw = () => {
    const per_ = MODES[mode][1], dm = vsaPts('dom', mode), ex = vsaPts('exp', mode), opt = K.baseOpts('nghìn tấn'); vsaXAxis(opt);
    const sh = per_.map(p => dm[p] && ex[p] ? ex[p].v / (dm[p].v + ex[p].v) * 100 : null);
    opt.scales.x.stacked = true; opt.scales.y.stacked = true;
    opt.scales.y2 = {position: 'right', grid: {display: false}, border: {display: false}, min: 0, ticks: {color: GOLD, font: {size: 11}, callback: v => v + '%'}};
    opt.plugins.tooltip.callbacks = {title: x => modeTitle(mode, per_[x[0].dataIndex]), label: x => x.datasetIndex === 2 ? 'Tỷ trọng xuất khẩu: ' + K.nf(x.raw, 1) + '%' : x.dataset.label + ': ' + K.nf(x.raw, 0) + ' nghìn tấn',
      afterBody: x => { const o = dm[per_[x[0].dataIndex]]; return o ? ['Phạm vi: ' + o.sc] : []; }};
    K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: per_.map(p => vLab(p, mode)), datasets: [
      {label: 'Bán hàng nội địa', data: per_.map(p => dm[p]?.v ?? null), backgroundColor: alphaBars(per_.map(p => dm[p]), NAVY), yAxisID: 'y', stack: 's'},
      {label: 'Xuất khẩu', data: per_.map(p => ex[p]?.v ?? null), backgroundColor: alphaBars(per_.map(p => ex[p]), TEAL), yAxisID: 'y', stack: 's'},
      {type: 'line', label: 'Tỷ trọng xuất khẩu (%, trục phải)', data: sh, borderColor: GOLD, backgroundColor: GOLD, pointRadius: 3, borderWidth: 1.6, yAxisID: 'y2', spanGaps: false}]}, options: opt});
  };
  modeSeg(bar, mode, m => { mode = m; draw(); });
  K.csvBtn(bar, 'thep-xd-vsa-co-cau-tieu-thu', () => vsaCsv(['dom', 'exp']));
  draw();
}
function drawGap(body, mode) {
    const per_ = MODES[mode][1], pp = vsaPts('prod', mode), ss = vsaPts('sales', mode), opt = K.baseOpts('nghìn tấn'); vsaXAxis(opt);
    const d = per_.map(p => pp[p] && ss[p] && pp[p].sc === ss[p].sc ? pp[p].v - ss[p].v : null);
    const ma = per_.map((_, i) => i >= 2 && d[i] != null && d[i - 1] != null && d[i - 2] != null && (mode === 'qt' || mode === 'm') ? (d[i] + d[i - 1] + d[i - 2]) / 3 : null);
    opt.plugins.tooltip.callbacks = {title: x => modeTitle(mode, per_[x[0].dataIndex]), label: x => (x.datasetIndex ? 'Trung bình trượt 3 kỳ: ' : 'Sản xuất − bán hàng: ') + K.nf(x.raw, 0) + ' nghìn tấn', afterBody: x => { const o = pp[per_[x[0].dataIndex]]; return o ? ['Phạm vi: ' + o.sc] : []; }};
    const ds = [{label: 'Sản xuất − bán hàng', data: d, backgroundColor: d.map(x => x == null || x >= 0 ? NAVY : '#d1495b'), borderRadius: 2}];
    if (ma.some(x => x != null)) ds.push({type: 'line', label: 'Trung bình trượt 3 kỳ', data: ma, borderColor: GOLD, backgroundColor: GOLD, pointRadius: 2, borderWidth: 1.6, spanGaps: false});
    K.mk(K.canvas(body, 300), {type: 'bar', data: {labels: per_.map(p => vLab(p, mode)), datasets: ds}, options: opt});
}
function shareChart(g) {
  const SH = R.meta?.shares; if (!SH) return;
  const order = ['2023', '2025-01', '2025-11M', '2026-9M'].filter(p => SH[p]); if (!order.length) return;
  const NAMES = ['Hòa Phát', 'VNSTEEL', 'Vina Kyoei', 'Việt Đức', 'Việt Ý', 'Formosa', 'Posco Yamato Vina'], COL = {'Posco Yamato Vina': '#7a5af5', 'Hòa Phát': NAVY, 'VNSTEEL': TEAL, 'Vina Kyoei': GOLD, 'Việt Đức': '#861C52', 'Việt Ý': '#5b8c2a', 'Formosa': '#e07b39', 'Khác': '#c3c9d6'};
  const lab = p => p === '2023' ? 'Năm 2023' : p === '2025-01' ? 'Tháng 1/2025' : p === '2025-11M' ? '11T/2025 (lũy kế)' : '9T/2026 (lũy kế)';
  const {bar, body} = K.card(g, {title: 'Thị phần bán hàng thép xây dựng theo doanh nghiệp (%)', id: 'th-rb-213', wide: true, src: [...new Set(order.map(p => SH[p].src))].join(' · '), last: lab(order.at(-1)),
    note: 'Thị phần VSA tại bốn kỳ có số (năm 2023, tháng 1/2025, 11 tháng 2025, 9 tháng 2026), mỗi cột là một kỳ riêng; chưa có chuỗi liên tục nên chưa vẽ diễn biến và không áp cơ cấu kỳ này cho kỳ khác. Pháp nhân/hợp nhất chưa xác nhận. "Khác" là số VSA công bố khi có, nếu không thì bằng 100% trừ các doanh nghiệp công bố. Doanh nghiệp không có số ở kỳ nào thì không có phần ở kỳ đó (Pomina, VAS chưa có số).'});
  const opt = K.baseOpts('%'); opt.scales.x.stacked = true; opt.scales.y.stacked = true; opt.scales.y.max = 100; opt.scales.y.ticks.callback = v => v + '%';
  const val = (p, n) => { const r = SH[p].rows; if (n === 'Khác') return r['Khác'] ?? Math.max(0, 100 - Object.values(r).reduce((s, v) => s + v, 0)); return r[n] ?? null; };
  opt.plugins.tooltip.callbacks = {title: x => lab(order[x[0].dataIndex]), label: x => x.dataset.label + ': ' + K.nf(x.raw, 2) + '%', footer: x => 'Phạm vi: ' + SH[order[x[0].dataIndex]].sc};
  K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: order.map(lab), datasets: [...NAMES, 'Khác'].map(n => ({label: n, data: order.map(p => val(p, n)), backgroundColor: COL[n], stack: 's'}))}, options: opt});
  K.csvBtn(bar, 'thep-xd-thi-phan', () => [['Kỳ', 'Doanh nghiệp', 'Thị phần (%)', 'Phạm vi', 'Nguồn', 'URL', 'Ngày đăng'], ...order.flatMap(p => Object.entries(SH[p].rows).map(([n, v]) => [p, n, v, SH[p].sc, SH[p].src, SH[p].url, SH[p].pub]))]);
}

function init() { K = window.SteelChina?.kit; R = window.STEEL_REBAR; return !!(K && R && window.Chart); }
// Toàn ngành › Đầu vào: giá nguyên liệu (module dùng chung với Toàn ngành, không dựng hai bản).
function inputsInto(host) { if (host.dataset.built || !init()) return; host.dataset.built = '1'; inputs(host); }
function inputsLink(g) {
  const c = K.el('div', 'card cn-card cn-wide'); c.dataset.blockId = 'th-rb-in';
  c.append(K.el('div', 'chart-title', 'Nguyên liệu: xem biểu đồ giá ở Toàn ngành'));
  const row = K.el('div', 'hrc-uses-grid');
  [['Lò cao', 'Quặng sắt, than luyện cốc'], ['Lò điện', 'Thép phế'], ['Cán từ phôi', 'Giá phôi billet']].forEach(([t, d]) => row.append(K.el('div', 'hrc-uses-g', `<b>${K.esc(t)}</b><small>${K.esc(d)}</small>`)));
  c.append(row);
  const a = K.el('a', 'th-link', '<small>Xem chart ở Toàn ngành</small><b>Giá quặng sắt, than luyện cốc, thép phế, phôi →</b><span>Cùng một biểu đồ giá, có mốc đổi cảng/quy cách tham chiếu.</span>'); a.href = '?sub=all#mt2'; a.dataset.sub = 'all'; c.append(a);
  g.append(c);
}
function build(host) {
  if (host.dataset.built) return;
  if (!init()) return;
  host.dataset.built = '1';
  const root = K.el('div', 'cn-wrap rb-wrap'); host.append(root);
  kpis(root);
  // 07/12/2026: Đầu vào → Sản xuất → Đầu ra. Giá nguyên liệu (th-rb-29) dời sang Toàn ngành › Đầu vào.
  let g = K.section(root, 'th-st-rebar-in', '01', 'Đầu vào'); inputsLink(g); K.drop(g);
  g = K.section(root, 'th-st-rebar-prod', '02', 'Sản xuất'); vsaChart(g); outputChart(g); K.drop(g);
  g = K.section(root, 'th-st-rebar-out', '03', 'Đầu ra'); window.SteelVSA?.product(g, 'rebar'); mixChart(g); brandChart(g); vsChina(g); shareChart(g); K.drop(g);
  g = K.section(root, 'rb-cau', '04', 'Đầu ra · Chỉ báo nhu cầu'); publicInv(g); K.drop(g);
  root.querySelectorAll('.cn-grid').forEach(gr => { const n = [...gr.children].filter(c => !c.matches('.cn-wide')).length; if (n % 2) [...gr.children].reverse().find(c => !c.matches('.cn-wide'))?.classList.add('cn-wide'); });
  if (R.meta?.hidden?.length) { const n = K.el('div', 'pw-src cn-src rb-hidden', 'Chưa hiển thị (chưa có số công bố đủ chuẩn): ' + R.meta.hidden.map(K.esc).join('; ') + '.'); n.dataset.tidied = n.innerHTML; root.append(n); }
}
window.SteelRebar = {build, inputs: inputsInto};
})();
