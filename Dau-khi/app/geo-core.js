/* Geopolitical Energy Monitor · lõi (Dầu khí › Bức tranh ngành › 07 Dòng chảy thương mại, 06/12/2026).
   window.GeoFlows = {register(subKey, fn), ctx, goto, mount, onShow, colors, util, ui, charts}.
   Khung dùng đúng markup chuẩn của trang: header.pp-head, thẻ .card, .kpi.dk-kpi, .tr-recap, .pp-panel.pp-q, .pp-stage (ctx.ui.card/kpi/kpiRow/recap/question/stage/head).
   Module chart (app/geo-s1.js … geo-s6.js) chỉ gọi GeoFlows.register('s1', (root, ctx) => {...}); fn chạy một lần khi sub-tab hiển thị lần đầu.
   Chart dùng Chart.js (thư viện của trang); heatmap và bản đồ vẽ SVG. Không bảng dữ liệu, không bình luận.
   Cách tính: MA theo lịch (ngày thiếu KHÔNG coi là 0, cần phủ tối thiểu); Index = Actual/Baseline×100 (null nếu baseline = 0);
   thiếu hụt gộp = SUM(MAX(B−A,0)), ròng = SUM(A−B). */
(() => {
'use strict';
if (window.GeoFlows) return;

/* ---------- hằng số ---------- */
/* 3 sub-tab hiển thị (A/B/C, góc nhìn nhà đầu tư) lấy thẻ từ 6 module nguồn s1..s6 (module vẫn dựng đủ, chỉ thẻ được chọn mới chuyển lên giao diện; thẻ còn lại nằm trong khung ẩn).
   Tương thích cũ: ?geo=s1..s6 và khóa 'geoflows.v1' ánh xạ sang khóa mới (LEGACY). Cách chọn thẻ: PICKS bên dưới (khớp theo tiêu đề thẻ). */
const SRC = ['s1', 's2', 's3', 's4', 's5', 's6'];
const SUBS = [
  ['risk', 'Rủi ro nguồn cung'], ['price', 'Giá & cước vận tải'], ['lng', 'LNG & khí']];
const SUB_DESC = {
  risk: 'Hormuz, Bab el-Mandeb, Suez: lượng tàu dầu/LNG lệch khỏi mức cơ sở, thiếu hụt và sự cố hàng hải là điểm cần đọc trước khi nhìn BSR (lọc dầu), PVS và PVD (dịch vụ dầu khí).',
  price: 'Giá Brent/WTI/Dubai và cước tàu dầu: giá dầu quyết định biên và tồn kho của BSR, PLX; cước tàu dầu là biến số của PVT.',
  lng: 'JKM, TTF, Henry Hub và mức phụ thuộc điểm nghẽn của LNG: chênh giá khí và rủi ro tuyến LNG là điều kiện đầu vào cho GAS và POW.'};
const SRCS = {risk: ['s1', 's2', 's3', 's4', 's5', 's6'], price: ['s6'], lng: ['s6', 's3']};
const PRIMARY = {risk: 's1', price: 's6', lng: 's3'};   // module nguồn có thanh bộ lọc được đặt lên khung hiển thị
const LEGACY = {s1: 'risk', s2: 'risk', s3: 'risk', s4: 'risk', s5: 'risk', s6: 'price', a: 'risk', b: 'price', c: 'lng'};
const viewKey = k => SUBS.some(x => x[0] === k) ? k : (LEGACY[k] || null);
/* Thẻ hiển thị: {src, re (khớp tiêu đề thẻ hoặc nhãn KPI), kind:'kpi'|undefined, span}. Thứ tự = thứ tự trên trang. */
const PICKS = {
  risk: [
    {src: 's1', kind: 'kpi', re: /^Hormuz · tàu dầu MA7/}, {src: 's1', kind: 'kpi', re: /^Bab el-Mandeb · tàu dầu MA7/}, {src: 's1', kind: 'kpi', re: /^Brent giao ngay/},
    {src: 's1', re: /^Bản đồ điểm nghẽn/, span: 6, key: 'map'},
    {src: 's3', re: /^Chỉ số dòng dầu thô so với LNG/, span: 6},
    {src: 's3', re: /^Lưu lượng dầu khí qua các điểm nghẽn toàn cầu/, span: 6},
    {src: 's2', re: /^Thiếu hụt lượt tàu lũy kế/, span: 6, key: 'cum'},
    {src: 's5', re: /^Sự cố (hàng hải và lượt tàu dầu|an ninh hàng hải)/, span: 12},
    {src: 's4', re: /^Công suất đường ống tránh Hormuz/, span: 6},
    {src: 's4', re: /^Lượt tàu dầu: Biển Đỏ so với Mũi Hảo Vọng/, span: 6}],
  price: [
    {src: 's6', re: /^Giá dầu thô: Brent, WTI, Dubai/, span: 6},
    {src: 's6', re: /^Chênh lệch Brent − Dubai/, span: 6},
    {src: 's6', re: /^Cước tàu dầu: BDTI, BCTI/, span: 12},
    {src: 's6', re: /^Dòng dầu thô qua Hormuz, Brent và cước BDTI/, span: 12}],
  lng: [
    {src: 's6', re: /^Giá khí và LNG: JKM, TTF, Henry Hub/, span: 6},
    {src: 's6', re: /^Chênh lệch giá LNG châu Á − Mỹ/, span: 6},
    {src: 's3', re: /^Mức độ phụ thuộc điểm nghẽn của LNG/, span: 12}]
};
const RANGES = ['7D', '30D', '90D', '180D', 'YTD', '1Y', '3Y', '5Y', 'All'];
const FREQS = [['D', 'Ngày'], ['W', 'Tuần'], ['M', 'Tháng'], ['Q', 'Quý'], ['Y', 'Năm']];
const MAS = [['raw', 'Gốc'], ['ma7', 'MA7'], ['ma14', 'MA14'], ['ma30', 'MA30']];
const BASES = [['avg', 'Trung bình các năm trước'], ['median', 'Trung vị các năm trước'], ['prev', 'Cùng kỳ năm trước'], ['trailing', '90 ngày trước đó']];
const DEFAULTS = {range: '1Y', freq: 'D', ma: 'raw', baselineMode: 'avg', excludedYears: [], route: null};
const COLORS = {crude: '#D98E04', lng: '#2F6FDE', product: '#7E57C2', baseline: '#8A93A6', neg: '#D6454B', pos: '#1E9E62', gap: '#B8BECC',
  series: ['#2938A8', '#59C5C8', '#861C52', '#C29100', '#6171C5', '#2B8E91', '#8997D6', '#1D2678']};
const LS_KEY = 'geoflows.v2', LS_OLD = 'geoflows.v1';

/* ---------- ngày ---------- */
const DAY = 86400000;
const d2t = s => { const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, m[3] ? +m[3] : 1) : NaN; };
const t2d = t => new Date(t).toISOString().slice(0, 10);
const addDays = (s, n) => t2d(d2t(s) + n * DAY);
const addMonths = (s, n) => { const t = new Date(d2t(s)); t.setUTCMonth(t.getUTCMonth() + n); return t2d(+t); };
const addYears = (s, n) => { const d = new Date(d2t(s)); const m = d.getUTCMonth(); d.setUTCFullYear(d.getUTCFullYear() + n); if (d.getUTCMonth() !== m) d.setUTCDate(0); return t2d(+d); };
const daysBetween = (a, b) => Math.round((d2t(b) - d2t(a)) / DAY);
const today = () => new Date().toISOString().slice(0, 10);
const yearOf = s => +String(s).slice(0, 4);
const weekStart = s => { const t = d2t(s), w = (new Date(t).getUTCDay() + 6) % 7; return t2d(t - w * DAY); };
const periodStart = (s, f) => { if (f === 'W') return weekStart(s); if (f === 'M') return s.slice(0, 7) + '-01'; if (f === 'Q') { const m = +s.slice(5, 7); return s.slice(0, 4) + '-' + String(Math.floor((m - 1) / 3) * 3 + 1).padStart(2, '0') + '-01'; } if (f === 'Y') return s.slice(0, 4) + '-01-01'; return s; };
const periodEnd = (s, f) => f === 'W' ? addDays(s, 6) : f === 'M' ? addDays(addMonths(s, 1), -1) : f === 'Q' ? addDays(addMonths(s, 3), -1) : f === 'Y' ? s.slice(0, 4) + '-12-31' : s;
const isNum = v => v != null && typeof v === 'number' && isFinite(v);

/* ---------- định dạng (vi-VN) ---------- */
const num = (v, d = 1) => isNum(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const signed = (v, d = 1) => isNum(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), d) : '—';
const compact = v => { if (!isNum(v)) return '—'; const a = Math.abs(v); return a >= 1e9 ? num(v / 1e9, 1) + ' tỷ' : a >= 1e6 ? num(v / 1e6, 1) + ' tr' : a >= 1e4 ? num(v / 1e3, 0) + ' k' : num(v, a < 10 ? 2 : a < 100 ? 1 : 0); };
const dmy = s => { if (!s) return ''; const [y, m, d] = String(s).slice(0, 10).split('-'); return d ? `${d}/${m}/${y}` : `${m}/${y}`; };
const periodLabel = (s, f) => f === 'W' ? 'Tuần ' + dmy(s).slice(0, 5) : f === 'M' ? `T${+s.slice(5, 7)}/${s.slice(0, 4)}` : f === 'Q' ? `Q${Math.floor((+s.slice(5, 7) - 1) / 3) + 1}/${s.slice(0, 4)}` : f === 'Y' ? s.slice(0, 4) : dmy(s);
const fmt = {num, signed, compact, date: dmy, period: periodLabel, int: v => num(v, 0), pct: (v, d = 1, sg = false) => isNum(v) ? (sg ? signed(v, d) : num(v, d)) + '%' : '—'};

/* ---------- tính toán ---------- */
const sum = a => { let s = 0, n = 0; for (const v of a || []) if (isNum(v)) { s += v; n++; } return n ? s : null; };
const mean = a => { let s = 0, n = 0; for (const v of a) if (isNum(v)) { s += v; n++; } return n ? s / n : null; };
const median = a => { const x = a.filter(isNum).sort((p, q) => p - q); if (!x.length) return null; const m = x.length >> 1; return x.length % 2 ? x[m] : (x[m - 1] + x[m]) / 2; };
// MA trên mảng đã căn theo ngày liên tiếp. Cửa sổ n ngày, tính trung bình các ngày CÓ số; cần ≥ minCover×n ngày có số, không thì null.
function ma(arr, n, minCover = 0.6) {
  const out = new Array(arr.length).fill(null); let s = 0, c = 0;
  for (let i = 0; i < arr.length; i++) {
    if (isNum(arr[i])) { s += arr[i]; c++; }
    const j = i - n; if (j >= 0 && isNum(arr[j])) { s -= arr[j]; c--; }
    if (i >= n - 1 && c / n >= minCover && c > 0) out[i] = s / c;
  }
  return out;
}
// MA theo lịch cho chuỗi thưa: dates tăng dần, kết quả căn theo dates.
function maByDate(dates, values, n, minCover = 0.6) {
  const m = new Map(); dates.forEach((d, i) => { if (isNum(values[i])) m.set(d, values[i]); });
  return dates.map(d => { let s = 0, c = 0; for (let k = 0; k < n; k++) { const v = m.get(addDays(d, -k)); if (v != null) { s += v; c++; } } return c / n >= minCover && c ? s / c : null; });
}
// Điền các ngày thiếu bằng null → {dates, values} liên tiếp từng ngày.
function dense(dates, values) {
  if (!dates.length) return {dates: [], values: []};
  const m = new Map(dates.map((d, i) => [d, values[i]])), out = {dates: [], values: []};
  for (let t = d2t(dates[0]), e = d2t(dates.at(-1)); t <= e; t += DAY) { const d = t2d(t); out.dates.push(d); out.values.push(isNum(m.get(d)) ? m.get(d) : null); }
  return out;
}
const index = (actual, base) => Array.isArray(actual)
  ? actual.map((a, i) => index(a, base[i]))
  : (isNum(actual) && isNum(base) && base !== 0 ? actual / base * 100 : null);
// Baseline căn theo dates. mode: 'avg' | 'median' (cùng ngày lịch các năm khác, ±window ngày, bỏ excludedYears) | 'prev' (năm trước)
// | 'trailing' (days ngày liền trước) | 'fixed' (trung bình from..to, hằng số). opts: {excludedYears, fromYear, toYear, window=3, minYears=1, days=90, minCover=.6, from, to}
const BCACHE = new WeakMap();   // dates -> WeakMap(series -> Map(khoa tham so -> ket qua))
// Duong nhanh cho chuoi ngay lien tiep: tra theo chi so mang thay vi Map + addDays(chuoi). Cung thu tu cong nen ket qua giong het.
function denseTimes(dates) {
  const n = dates.length; if (!n) return null; const t0 = d2t(dates[0]); if (!isFinite(t0)) return null;
  for (let i = 1; i < n; i++) if (d2t(dates[i]) !== t0 + i * DAY) return null;
  return t0;
}
function baselineFast(series, dates, mode, o, t0) {
  const n = dates.length, w = o.window ?? 3, ex = new Set((o.excludedYears || []).map(Number)), yrs = [...new Set(dates.map(yearOf))];
  const leap = y => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const yearValAt = ib => { let s = 0, c = 0; for (let k = -w; k <= w; k++) { const j = ib + k; if (j < 0 || j >= n) continue; const v = series[j]; if (typeof v === 'number' && isFinite(v)) { s += v; c++; } } return c ? s / c : null; };
  const ibOf = (md, y) => { const m = md[0]; let dd = md[1]; if (m === 2 && dd === 29 && !leap(y)) dd = 28; return Math.round((Date.UTC(y, m - 1, dd) - t0) / DAY); };
  const mds = dates.map(d => [+d.slice(5, 7), +d.slice(8, 10)]);
  if (mode === 'trailing') { const nn = o.days || 90, mc = o.minCover ?? 0.6; return dates.map((d, i) => { let s = 0, c = 0; for (let k = 1; k <= nn; k++) { const j = i - k; if (j < 0) break; const v = series[j]; if (typeof v === 'number' && isFinite(v)) { s += v; c++; } } return c / nn >= mc ? s / c : null; }); }
  if (mode === 'prev') return dates.map((d, i) => yearValAt(ibOf(mds[i], yearOf(d) - 1)));
  const agg = mode === 'median' ? median : mean, minY = o.minYears ?? 1;
  return dates.map((d, i) => {
    const y0 = yearOf(d), vals = [];
    for (const y of yrs) { if (y === y0 || ex.has(y) || (o.fromYear && y < o.fromYear) || (o.toYear && y > o.toYear)) continue; const v = yearValAt(ibOf(mds[i], y)); if (v != null) vals.push(v); }
    return vals.length >= minY ? agg(vals) : null;
  });
}
function baseline(series, dates, mode = 'avg', o = {}) {
  if (!Array.isArray(series) || !Array.isArray(dates)) return baselineSlow(series, dates, mode, o);
  let byS = BCACHE.get(dates); if (!byS) BCACHE.set(dates, byS = new WeakMap());
  let mp = byS.get(series); if (!mp) byS.set(series, mp = new Map());
  const key = mode + '|' + JSON.stringify(o), hit = mp.get(key); if (hit && hit.len === series.length) return hit.v.slice();
  const t0 = mode === 'fixed' ? null : denseTimes(dates);
  const v = t0 != null ? baselineFast(series, dates, mode, o, t0) : baselineSlow(series, dates, mode, o);
  mp.set(key, {len: series.length, v}); return v.slice();
}
function baselineSlow(series, dates, mode = 'avg', o = {}) {
  const m = new Map(dates.map((d, i) => [d, series[i]])), w = o.window ?? 3, ex = new Set((o.excludedYears || []).map(Number));
  const yrs = [...new Set(dates.map(yearOf))];
  const sameDay = (d, y) => { let b = y + d.slice(4); if (d.slice(5) === '02-29' && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) b = y + '-02-28'; return b; };
  const yearVal = (d, y) => { const b = sameDay(d, y), x = []; for (let k = -w; k <= w; k++) { const v = m.get(addDays(b, k)); if (isNum(v)) x.push(v); } return x.length ? mean(x) : null; };
  if (mode === 'fixed') { const c = mean(dates.filter(d => d >= o.from && d <= o.to).map(d => m.get(d))); return dates.map(() => c); }
  if (mode === 'trailing') { const n = o.days || 90, mc = o.minCover ?? 0.6; return dates.map(d => { const x = []; for (let k = 1; k <= n; k++) { const v = m.get(addDays(d, -k)); if (isNum(v)) x.push(v); } return x.length / n >= mc ? mean(x) : null; }); }
  if (mode === 'prev') return dates.map(d => yearVal(d, yearOf(d) - 1));
  const agg = mode === 'median' ? median : mean;
  return dates.map(d => {
    const y0 = yearOf(d), vals = [];
    yrs.forEach(y => { if (y === y0 || ex.has(y) || (o.fromYear && y < o.fromYear) || (o.toYear && y > o.toYear)) return; const v = yearVal(d, y); if (v != null) vals.push(v); });
    return vals.length >= (o.minYears ?? 1) ? agg(vals) : null;
  });
}
// YoY (%) so cùng ngày năm trước (hoặc cùng kỳ nếu dates là đầu kỳ). null nếu thiếu hoặc mẫu số 0.
function yoy(dates, values) {
  const m = new Map(dates.map((d, i) => [d, values[i]]));
  return dates.map((d, i) => { const p = m.get(addYears(d, -1)); return isNum(values[i]) && isNum(p) && p !== 0 ? (values[i] / p - 1) * 100 : null; });
}
// Thiếu hụt tích lũy: chỉ cộng ngày có cả A và B. gross = SUM(MAX(B−A,0)); net = SUM(A−B) (âm = thiếu hụt ròng).
function cumulativeDeficit(actual, base) {
  let g = 0, n = 0, days = 0; const gs = [], ns = [];
  for (let i = 0; i < actual.length; i++) {
    const a = actual[i], b = base[i];
    if (isNum(a) && isNum(b)) { g += Math.max(b - a, 0); n += a - b; days++; }
    gs.push(days ? g : null); ns.push(days ? n : null);
  }
  return {gross: days ? g : null, net: days ? n : null, grossSeries: gs, netSeries: ns, days};
}
// Gộp theo kỳ. freq 'D'|'W'|'M'|'Q'|'Y'; how 'sum'|'mean'|'last'. Ngày thiếu bỏ qua (không coi 0). opts.minCover: tỉ lệ ngày có số tối thiểu (mặc định 0.5, chỉ khi dữ liệu theo ngày).
// Trả {dates (đầu kỳ), values, partial (kỳ cuối chưa đủ)}.
function aggregate(dates, values, freq = 'D', how = 'sum', o = {}) {
  if (freq === 'D') return {dates: dates.slice(), values: values.slice(), partial: dates.map(() => false)};
  const mc = o.minCover ?? 0.5, g = new Map(), last = dates.at(-1);
  dates.forEach((d, i) => { const k = periodStart(d, freq); if (!g.has(k)) g.set(k, []); g.get(k).push([d, values[i]]); });
  const od = [], ov = [], op = [];
  [...g.keys()].sort().forEach(k => {
    const rows = g.get(k), xs = rows.filter(r => isNum(r[1])), span = daysBetween(k, periodEnd(k, freq)) + 1;
    const isDaily = dates.length < 2 || daysBetween(dates[0], dates[1]) <= 1 || o.daily;
    let v = null;
    if (xs.length && (!isDaily || xs.length / Math.min(span, daysBetween(k, last) + 1) >= mc)) v = how === 'sum' ? sum(xs.map(r => r[1])) : how === 'mean' ? mean(xs.map(r => r[1])) : xs.at(-1)[1];
    od.push(k); ov.push(v); op.push(periodEnd(k, freq) > last);
  });
  return {dates: od, values: ov, partial: op};
}
// Theo mùa: mỗi năm một đường trên 366 ô MM-DD (dùng cho biểu đồ so sánh năm).
function seasonal(dates, values) {
  const labels = []; for (let t = Date.UTC(2020, 0, 1); t < Date.UTC(2021, 0, 1); t += DAY) labels.push(t2d(t).slice(5));
  const pos = new Map(labels.map((l, i) => [l, i])), by = new Map();
  dates.forEach((d, i) => { if (!isNum(values[i])) return; const y = yearOf(d); if (!by.has(y)) by.set(y, new Array(366).fill(null)); by.get(y)[pos.get(d.slice(5))] = values[i]; });
  const years = [...by.keys()].sort();
  return {labels, years, series: years.map(y => ({year: y, data: by.get(y)}))};
}
// Cắt theo bộ lọc thời gian. Trả chỉ số bắt đầu (end luôn là cuối mảng). anchor = ngày cuối dữ liệu.
function rangeFrom(range, anchor) {
  if (!anchor || range === 'All') return null;
  const n = {'7D': 7, '30D': 30, '90D': 90, '180D': 180}[range];
  if (n) return addDays(anchor, -(n - 1));
  if (range === 'YTD') return anchor.slice(0, 4) + '-01-01';
  const y = {'1Y': 1, '3Y': 3, '5Y': 5}[range]; return y ? addDays(addYears(anchor, -y), 1) : null;
}
const lastDate = (dates, values) => { for (let i = dates.length - 1; i >= 0; i--) if (!values || isNum(values[i])) return dates[i]; return null; };
// Tiện ích dựng dữ liệu hiển thị từ bộ lọc chung: MA (chỉ khi freq=D) → cắt range → gộp kỳ.
// values: mảng hoặc mảng các mảng cùng dates; how: 'sum'|'mean'|'last' hoặc mảng cùng độ dài.
function view(dates, values, st, how = 'mean', o = {}) {
  const multi = values.length > 0 && Array.isArray(values[0]); const V = multi ? values : [values], H = Array.isArray(how) ? how : V.map(() => how);
  const n = {ma7: 7, ma14: 14, ma30: 30}[st.ma];
  let cols = V.map(v => (st.freq === 'D' && n ? maByDate(dates, v, n, o.minCover ?? 0.6) : v));
  const anchor = o.anchor || dates.reduce((a, d, i) => V.some(v => isNum(v[i])) ? d : a, null), from = rangeFrom(st.range, anchor);
  const i0 = from ? dates.findIndex(d => d >= from) : 0, i1 = anchor ? dates.findIndex(d => d > anchor) : -1, ds = dates.slice(Math.max(i0, 0), i1 < 0 ? undefined : i1);
  cols = cols.map(c => c.slice(Math.max(i0, 0), i1 < 0 ? undefined : i1));
  if (st.freq === 'D') return {labels: ds, values: multi ? cols : cols[0], partial: ds.map(() => false), anchor};
  const ag = cols.map((c, k) => aggregate(ds, c, st.freq, H[k], o));
  return {labels: ag[0].dates, values: multi ? ag.map(a => a.values) : ag[0].values, partial: ag[0].partial, anchor};
}
const util = {ma, maByDate, dense, sum, mean, median, index, baseline, yoy, cumulativeDeficit, aggregate, seasonal, view, rangeFrom, lastDate, isNum, fmt,
  date: {d2t, t2d, addDays, addMonths, addYears, daysBetween, today, yearOf, weekStart, periodStart, periodEnd}, fmtDate: dmy, num, signed};

/* ---------- trạng thái ---------- */
const state = {...DEFAULTS, excludedYears: []};
let active = null, version = 0, root = null, mounted = false;
const subs = {};   // module nguồn k (s1..s6) → {pane, slot, body, rendered, fn, handlers, seen, bar}
const views = {};  // sub-tab hiển thị (risk|price|lng) → {btn, pane, head, slot, body, strip, picks, srcs, primary, touched, msg}
const regs = {};   // k → fn
const store = {
  read() { try { const raw = localStorage.getItem(LS_KEY);
      if (raw == null) { const old = JSON.parse(localStorage.getItem(LS_OLD) || '{}') || {}; return old._active && viewKey(old._active) ? {_active: viewKey(old._active)} : {}; }   // bản cũ: chỉ lấy sub-tab đang chọn, bộ lọc về mặc định
      return JSON.parse(raw) || {}; } catch (e) { return {}; } },
  write(o) { try { localStorage.setItem(LS_KEY, JSON.stringify(o)); } catch (e) { /* khong luu duoc */ } }
};
function saveState() { if (!active) return; const o = store.read(); o[active] = {range: state.range, freq: state.freq, ma: state.ma, baselineMode: state.baselineMode, excludedYears: state.excludedYears, route: state.route}; o._active = active; store.write(o); }
function loadState(k) { const o = store.read()[k] || {}; Object.keys(DEFAULTS).forEach(f => { state[f] = o[f] !== undefined ? o[f] : (Array.isArray(DEFAULTS[f]) ? [] : DEFAULTS[f]); }); if (!RANGES.includes(state.range)) state.range = DEFAULTS.range; }
function emit(detail) { version++; const v = views[active]; if (!v) return; v.srcs.forEach(k => { const s = subs[k]; if (!s) return; s.seen = version; s.handlers.slice().forEach(h => { try { h(detail); } catch (e) { console.error('[GeoFlows]', e); } }); }); refreshBar(v.primary); }
function setState(patch, silent) {
  Object.assign(state, patch); saveState();
  if (silent) return;
  emit({type: 'change', patch, state});
}
const ctxFor = k => {
  const s = subs[k];
  return {sub: k, data: dataObj, state, setState, util,
    on(ev, fn) { if (ev !== 'change' && ev !== '*') return () => {}; s.handlers.push(fn); return () => { const i = s.handlers.indexOf(fn); if (i >= 0) s.handlers.splice(i, 1); }; },
    ui: {...ui, filterBar: o => filterBar({...o, sub: k}), card: (t, u, src, o) => card(t, u, src, {...o, sub: k}), question: (n, t, o) => question(n, t, {...o, sub: k}), stage: (l, t, o) => stage(l, t, {...o, sub: k}), head: o => head(o, k)}, charts, colors: COLORS, goto: api.goto};
};
const dataObj = {}; ['choke:GEO_CHOKE', 'flows:GEO_FLOWS', 'market:GEO_MARKET', 'security:GEO_SECURITY'].forEach(p => { const [a, b] = p.split(':'); Object.defineProperty(dataObj, a, {get: () => window[b], enumerable: true}); });

/* ---------- DOM ---------- */
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const isDark = () => document.documentElement.dataset.theme === 'dark';
const theme = () => isDark() ? {text: '#9AA1BC', grid: '#2A2D3E', axis: '#444A60', bg: '#161616'} : {text: '#596272', grid: '#E8EBF3', axis: '#B9C1D0', bg: '#fff'};

/* ----- tooltip dùng chung ----- */
let tipEl = null;
const tooltip = {
  show(html, x, y) { if (!tipEl) { tipEl = el('div', 'gf-tip'); tipEl.hidden = true; document.body.append(tipEl); } tipEl.innerHTML = html; tipEl.hidden = false;
    const w = tipEl.offsetWidth, h = tipEl.offsetHeight; let l = x + 14, t = y + 14; if (l + w > innerWidth - 8) l = x - w - 14; if (t + h > innerHeight - 8) t = y - h - 14; tipEl.style.left = Math.max(4, l) + 'px'; tipEl.style.top = Math.max(4, t) + 'px'; },
  hide() { if (tipEl) tipEl.hidden = true; }
};

/* ----- thanh bộ lọc: kiểu nút liền "Số kỳ" của trang (nhãn nhỏ bên trái, nút nhỏ, nút chọn nền xanh đậm) ----- */
const seg = (items, cur, on, label) => { const g = el('div', 'gf-seg'); g.setAttribute('role', 'group'); if (label) { g.setAttribute('aria-label', label); g.append(el('span', 'gf-seg-l', label)); }
  items.forEach(([k, t]) => { const b = el('button', '', t); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', String(k === cur)); b.addEventListener('click', () => on(k)); g.append(b); }); return g; };
const selSeg = (label, opts, cur, on) => { const g = el('label', 'gf-seg gf-sel'), sel = el('select'); g.append(el('span', 'gf-seg-l', label));
  opts.forEach(([v, t]) => { const op = el('option', '', t); op.value = v; sel.append(op); }); sel.value = cur; sel.addEventListener('change', () => on(sel.value)); g.append(sel); return g; };
function filterBar(o = {}) {
  const k = o.sub || (views[active] && views[active].primary), s = subs[k]; if (s) s.barOpts = o;
  const bar = el('div', 'gf-bar'); bar.dataset.sub = k || '';
  bar.append(seg(RANGES.map(r => [r, r === 'All' ? 'Tất cả' : r]), state.range, v => setState({range: v}), 'Thời gian'));
  bar.append(seg(FREQS, state.freq, v => setState({freq: v}), 'Tần suất'));
  bar.append(seg(MAS, state.ma, v => setState({ma: v}), 'MA'));
  if (o.baseline) {
    bar.append(selSeg('Cơ sở', BASES, state.baselineMode, v => setState({baselineMode: v})));
    const yrs = Array.isArray(o.excludeYears) ? o.excludeYears : (o.excludeYears ? Array.from({length: 6}, (_, i) => new Date().getFullYear() - 6 + i) : []);
    if (yrs.length) { const g = el('div', 'gf-seg gf-years'); g.append(el('span', 'gf-seg-l', 'Loại năm')); yrs.forEach(y => { const c = el('button', '', String(y)); c.type = 'button'; c.setAttribute('aria-pressed', String(state.excludedYears.includes(y)));
      c.addEventListener('click', () => { const x = new Set(state.excludedYears); x.has(y) ? x.delete(y) : x.add(y); setState({excludedYears: [...x].sort()}); }); g.append(c); }); bar.append(g); }
  }
  if (o.routes && o.routes.length) bar.append(selSeg('Tuyến', [['', 'Tất cả'], ...o.routes.map(r => Array.isArray(r) ? r : [r.k, r.t])], state.route || '', v => setState({route: v || null})));
  (o.extra || []).forEach(n => bar.append(n));
  if (s) { s.slot.replaceChildren(bar); }
  return bar;
}
function refreshBar(k) { const s = subs[k]; if (s) filterBar({...(s.barOpts || {}), sub: k}); }

/* ----- thẻ chart (markup thẻ chuẩn của trang), KPI, tóm tắt, câu hỏi ----- */
const STATUS = {live: 'live', official: 'official', estimate: 'estimate', proxy: 'proxy', stale: 'stale', gap: 'gap', missing: 'missing'};
// Dòng nguồn = .pw-src (chuẩn của trang: "Nguồn: …"); ngày quan sát cuối + data_status = .pw-src-note ngay dưới. src: chuỗi HTML hoặc {source,url,asOf,status}.
function footParts(src) {
  if (!src) return {src: '', note: '', asOf: ''};
  if (typeof src === 'string') return {src: /^\s*(<[^>]+>\s*)*Nguồn\s*:/i.test(src) ? src : 'Nguồn: ' + src, note: '', asOf: ''};
  const name = src.url ? `<a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.source || src.url)}</a>` : esc(src.source || '');
  return {src: `Nguồn: ${name || '—'}`, asOf: src.asOf ? String(src.asOf).slice(0, 10) : '',
    note: `Quan sát cuối: ${src.asOf ? dmy(src.asOf) : '—'} · <span class="gf-st" data-status="${esc(STATUS[src.status] || 'gap')}">data_status: ${esc(src.status || 'chưa rõ')}</span>`};
}
// chart-source.js rút gọn mọi .pw-src một lần (xóa ngày, chữ thường sau "·"); đánh dấu đã rút gọn để dòng nguồn của lõi giữ nguyên.
const IH = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
function lockedSrc(node) {
  Object.defineProperty(node, 'innerHTML', {configurable: true, get() { return IH.get.call(this); }, set(v) { IH.set.call(this, v); this.dataset.tidied = IH.get.call(this); }});
  return node;
}
function card(title, unit, source, o = {}) {
  const c = el('div', 'card gf-card gf-c' + (o.span || 6)); if (+o.span === 12) c.classList.add('gf-full'); if (o.chartId) c.dataset.chartId = o.chartId;
  c.innerHTML = `<div class="chart-title gf-card-title">${title}</div><div class="chart-sub gf-card-unit"${unit ? '' : ' hidden'}>${unit || ''}</div><div class="gf-body"></div>`;
  const body = c.querySelector('.gf-body'), foot = lockedSrc(el('div', 'pw-src gf-foot')), note = el('p', 'chart-caveat pw-src-note gf-obs'), tools = el('div', 'gf-tools'); tools.hidden = true;
  c.append(foot, note);
  const setFooter = s => { const p = footParts(s); foot.hidden = !p.src; foot.innerHTML = p.src; note.hidden = !p.note; note.innerHTML = p.note; if (p.asOf) c.dataset.asof = p.asOf; else delete c.dataset.asof; };
  setFooter(source);
  return {el: c, body, foot, note, tools, setFooter, setAsOf(d) { if (d) c.dataset.asof = String(d).slice(0, 10); else delete c.dataset.asof; }, set chartId(v) { c.dataset.chartId = v; }};
}
// Ô số chuẩn .kpi.dk-kpi (label l / value v / delta / sub s). o: {unit, delta, deltaText, deltaDigits, deltaUnit, deltaLabel, invert, sub|note, spark:[số…]}
function kpi(label, value, o = {}) {
  const k = el('div', 'kpi dk-kpi'), d = o.delta, dc = !isNum(d) ? '' : (d > 0 ? 'pos' : d < 0 ? 'neg' : ''), cls = o.invert && dc ? (dc === 'pos' ? 'neg' : 'pos') : dc;
  const arrow = !isNum(d) ? '' : d > 0 ? '▲ ' : d < 0 ? '▼ ' : '■ ';
  const dt = o.deltaText != null ? o.deltaText : isNum(d) ? arrow + signed(d, o.deltaDigits ?? 1) + (o.deltaUnit ?? '%') + (o.deltaLabel ? ' ' + o.deltaLabel : '') : '';
  let sp = '';
  const pts = (o.spark || []).filter(isNum);
  if (pts.length > 2) { const lo = Math.min(...pts), hi = Math.max(...pts), r = hi - lo || 1, up = pts.at(-1) >= pts[0];
    sp = `<div class="mkt-sparkwrap"><svg class="mkt-spark ${up ? 'up' : 'dn'}" viewBox="0 0 100 26" preserveAspectRatio="none" width="100%" height="26" aria-hidden="true"><polyline vector-effect="non-scaling-stroke" points="${pts.map((v, i) => (i / (pts.length - 1) * 100).toFixed(1) + ',' + (24 - (v - lo) / r * 22).toFixed(1)).join(' ')}"/></svg></div>`; }
  k.innerHTML = `<div class="label l">${label}</div><div class="value v">${value}${o.unit ? `<small>${o.unit}</small>` : ''}</div>`
    + `<div class="delta${cls ? ' ' + cls : ''}">${dt}</div><div class="sub s">${o.sub ?? o.note ?? ''}</div>${sp}`;
  return k;
}
const kpiRow = (...items) => { const g = el('section', 'grid kpis pp-kpis gf-kpirow'); items.flat().forEach(n => n && g.append(n)); return g; };
// Dải tóm tắt .tr-recap > button.tr-tile. items [{k, v, unit, s (HTML), onClick | target (phần tử/selector cuộn tới)}]
function recap(items) {
  const box = el('div', 'tr-recap gf-recap'); box.setAttribute('aria-label', 'Tóm tắt số liệu mới nhất, lấy từ các chart bên dưới');
  (items || []).forEach(it => {
    const b = el('button', 'tr-tile', `<span class="tr-k">${it.k ?? ''}</span><span class="tr-v">${it.v ?? '—'}${it.unit ? `<small>${it.unit}</small>` : ''}</span><span class="tr-s">${it.s ?? ''}</span>`); b.type = 'button';
    b.addEventListener('click', () => { if (it.onClick) return it.onClick(it);
      const t = typeof it.target === 'string' ? document.querySelector(it.target) : it.target; const cd = t && (t.closest ? t.closest('.card') || t : t);
      if (cd) { cd.scrollIntoView({behavior: 'smooth', block: 'center'}); cd.classList.remove('tr-flash'); void cd.offsetWidth; cd.classList.add('tr-flash'); } });
    box.append(b);
  });
  return box;
}
// Câu hỏi đánh số: section.pp-panel.pp-q > header.pp-ph + lưới thẻ. Trả host (module gắn card.el vào host); host.panel = section.
// Tự gắn vào thân sub-tab (o.parent đổi nơi gắn). Mặc định 2 cột; card span 12/8 trải cả hàng.
function question(num, title, o = {}) {
  const k = o.sub || active, p = el('section', 'pp-panel pp-q gf-q gf-c12'); if (o.id) p.id = o.id;
  p.innerHTML = `<header class="pp-ph"><span class="pp-num">${esc(num)}</span><div><h3>${title}</h3></div></header>`;
  const host = el('div', 'pp-main gf-qgrid cl-wide-src'); p.append(host); host.panel = p;
  const parent = o.parent || (subs[k] && subs[k].body); if (parent) parent.append(p);
  return host;
}
// Tiêu đề khâu .pp-stage (nhãn nhỏ nền xanh + tiêu đề). Tự gắn vào thân sub-tab.
function stage(label, title, o = {}) {
  const k = o.sub || active, h = el('div', 'pp-stage gf-c12', `<span>${esc(label)}</span><h3>${title}</h3>`); if (o.id) h.id = o.id;
  const parent = o.parent || (subs[k] && subs[k].body); if (parent) parent.append(h); return h;
}
// Đầu sub-tab: ui.head({desc, title, asOf}) ghi đè mô tả/ngày (asOf mặc định = ngày quan sát cuối lớn nhất của các thẻ trong sub-tab).
function head(o = {}, k = active) {
  const v = views[viewKey(k)]; if (!v) return; if (o.desc || o.title || o.asOf !== undefined) Object.assign(v.headOpts, o); refreshHead(v.key);
}
const ASOF_RE = /(?:cuối|mới nhất)[^:]{0,30}:\s*(?:[^\d:]{0,30}?)(\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2}\/\d{4}|\d{4}-\d{2}(?:-\d{2})?)/i;
const toISO = v => { if (!v) return ''; v = String(v); if (/^\d{4}-\d{2}/.test(v)) return v.slice(0, 10); const m = v.split('/').reverse(); return m.length === 3 ? `${m[0]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : m.length === 2 ? `${m[0]}-${m[1].padStart(2, '0')}` : ''; };
function refreshHead(k) {
  const s = views[k]; if (!s) return; const h = s.headOpts; let best = '';
  if (h.asOf !== undefined) best = toISO(h.asOf);
  else s.body.querySelectorAll('.card').forEach(c => { let d = c.dataset.asof || ''; if (!d) { const t = [...c.querySelectorAll(':scope > .pw-src, :scope > .pw-src-note')].map(n => n.textContent).join(' '); const m = ASOF_RE.exec(t); d = m ? toISO(m[1]) : ''; }
    if (d && (!best || d2t(d) > d2t(best))) best = d; });
  const a = s.head.querySelector('.pp-asof'), t = best ? 'Dữ liệu mới nhất: ' + dmy(best) : ''; if (a.textContent !== t) a.textContent = t;
  const p = s.head.querySelector('p'), d = h.desc ?? SUB_DESC[k]; if (p && p.textContent !== d) p.textContent = d;
  const h2 = s.head.querySelector('h2'); if (h2 && h.title && h2.textContent !== h.title) h2.textContent = h.title;
}
const note = msg => el('p', 'gf-note', 'Chưa có dữ liệu: ' + esc(String(msg).replace(/^Chưa có dữ liệu:\s*/i, '')));
// Chú giải bật/tắt chuỗi: kiểu .cts-legend của trang (chấm màu + tên). items [{key,label,color,dash,box}]; onChange(hiddenSet)
function legendToggle(host, items, onChange) {
  const g = el('div', 'cts-legend gf-legend'), hidden = new Set(); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Chú giải, bấm để ẩn/hiện');
  items.forEach(it => { const b = el('button', '', `<i style="${it.dash ? `background:transparent;border:2px dashed ${it.color}` : `background:${it.color}`}${it.box ? ';border-radius:3px' : ''}"></i>${esc(it.label)}`); b.type = 'button'; b.setAttribute('aria-pressed', 'true');
    b.addEventListener('click', () => { const off = !hidden.has(it.key); off ? hidden.add(it.key) : hidden.delete(it.key); b.setAttribute('aria-pressed', String(!off)); b.classList.toggle('off', off); onChange && onChange(hidden); }); g.append(b); });
  host && host.append(g); return g;
}
function fullscreen(node) {   // không còn nút trên giao diện; giữ hàm cho mã cũ
  const c = node.closest('.gf-card') || node, on = !c.classList.contains('gf-fs'); c.classList.toggle('gf-fs', on);
  const esc_ = e => { if (e.key === 'Escape') { c.classList.remove('gf-fs'); document.removeEventListener('keydown', esc_); fire(); } };
  const fire = () => setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
  if (on) document.addEventListener('keydown', esc_); fire();
}

/* ----- xuất dữ liệu ----- */
const REG = new Map();   // chartId → {csv() → mảng dòng}
function download(name, blob) { const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function exportCSV(chartId) {
  const r = REG.get(chartId); if (!r) return;
  const rows = r.csv(), q = v => v == null ? '' : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
  download(`${chartId}.csv`, new Blob(['\ufeff' + rows.map(x => x.map(q).join(',')).join('\n')], {type: 'text/csv;charset=utf-8'}));
}
function exportPNG(node) {
  const c = node.closest('.gf-card') || node, title = c.querySelector('.gf-card-title')?.textContent || 'geo', foot = c.querySelector('.gf-foot')?.textContent || '';
  const cv = c.querySelector('canvas'), sv = c.querySelector('svg.gf-svg'), bg = theme().bg;
  const out = (w, h, draw) => { const o = el('canvas'); o.width = w; o.height = h + 64; const x = o.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, o.width, o.height);
    x.fillStyle = isDark() ? '#E3E6F4' : '#1F2A5C'; x.font = '700 18px Inter,sans-serif'; x.fillText(title, 14, 26);
    draw(x, 40); x.fillStyle = '#6B7392'; x.font = '12px Inter,sans-serif'; x.fillText(foot.slice(0, 160), 14, h + 58); o.toBlob(b => b && download(`${title.replace(/[^\p{L}\p{N}]+/gu, '-')}.png`, b)); };
  if (cv) out(cv.width, cv.height, (x, y) => x.drawImage(cv, 0, y));
  else if (sv) { const vb = sv.viewBox.baseVal, w = 1400, h = Math.round(w * vb.height / vb.width), img = new Image();
    const xml = new XMLSerializer().serializeToString(sv).replace(/var\(--gf-[a-z-]+\)/g, '#596272'); img.onload = () => out(w, h, (x, y) => x.drawImage(img, 0, y, w, h)); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); }
}

/* ---------- chart ---------- */
const ALLCH = new Set();       // chart.js hoặc SVG đã tạo (để cập nhật theme)
const groups = new Map();      // nhóm đồng bộ crosshair: group → Set(chart)
const catIndex = (labels, v) => { let lo = 0, hi = labels.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (labels[m] <= v) { r = m; lo = m + 1; } else hi = m - 1; } return r; };
const crosshair = {
  id: 'gfCross',
  afterEvent(ch, args) {
    const g = ch.$gf; if (!g || !g.sync) return; const e = args.event, set = groups.get(g.group || 'default'); if (!set) return;
    if (e.type === 'mouseout') { set.forEach(c => { if (c.$gf.cross != null) { c.$gf.cross = null; c.draw(); } }); return; }
    if (e.type !== 'mousemove') return;
    const a = ch.chartArea; if (!a || e.x < a.left || e.x > a.right) return;
    const idx = Math.round(ch.scales.x.getValueForPixel(e.x)), lab = g.labels[idx]; if (lab == null) return;
    set.forEach(c => { const i = c === ch ? idx : catIndex(c.$gf.labels, lab); const n = i >= 0 && c.$gf.labels[i] !== undefined ? i : null; if (c.$gf.cross !== n) { c.$gf.cross = n; c.draw(); } });
  },
  afterDatasetsDraw(ch) {
    const g = ch.$gf; if (!g || g.cross == null) return; const x = ch.scales.x.getPixelForValue(g.cross), a = ch.chartArea, c = ch.ctx;
    c.save(); c.strokeStyle = isDark() ? 'rgba(220,224,245,.45)' : 'rgba(41,56,168,.35)'; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x, a.top); c.lineTo(x, a.bottom); c.stroke(); c.restore();
  }
};
const barLabels = {
  id: 'gfBarLabels',
  afterDatasetsDraw(ch) {
    const g = ch.$gf; if (!g || !g.valueLabels) return; const c = ch.ctx, t = theme(); c.save(); c.fillStyle = t.text; c.font = '600 11px Inter,sans-serif'; c.textBaseline = 'middle';
    ch.getDatasetMeta(0).data.forEach((b, i) => { const v = ch.data.datasets[0].data[i]; if (!isNum(v)) return; const s = g.format(v); c.textAlign = v >= 0 ? 'left' : 'right'; c.fillText(s, b.x + (v >= 0 ? 6 : -6), b.y); }); c.restore();
  }
};
const plugins = () => { if (!Chart.registry.plugins.get('gfCross')) Chart.register(crosshair, barLabels); };
function chartHost(host, spec, tall) {
  const w = el('div', 'gf-chart' + (tall ? ' gf-tall' : '')); if (spec.height) w.style.height = spec.height + 'px';
  host.append(w);
  const card_ = host.closest('.gf-card'); if (card_ && spec.id) card_.dataset.chartId = spec.id;
  return w;
}
function xTickFormatter(labels, freq) {
  return v => { const l = labels[v]; if (!l) return ''; if (!/^\d{4}-\d{2}/.test(l)) return l;
    if (freq === 'Y') return l.slice(0, 4); if (freq === 'Q') return periodLabel(l, 'Q'); if (freq === 'M') return `T${+l.slice(5, 7)}/${l.slice(2, 4)}`;
    return labels.length > 400 ? `${l.slice(5, 7)}/${l.slice(0, 4)}` : labels.length > 120 ? `${l.slice(8, 10)}/${l.slice(5, 7)}/${l.slice(2, 4)}` : `${l.slice(8, 10)}/${l.slice(5, 7)}`; };
}
// Biểu đồ trục thời gian/phạm trù: kind 'line' | 'column' | 'area' | 'stacked'.
// spec: {id, labels, series:[{key,label,data,color,dash,type:'line'|'bar',yAxis:'y'|'y1',fill,hidden,baseline,width,format}],
//        yTitle,y1Title,format(v),unit,freq,min,max,zero,sync=true,group,legend=true,stack,height,tall}
function timeChart(kind, host, spec) {
  if (!window.Chart) { host.append(note('thư viện Chart.js chưa nạp.')); return null; }
  const wrap = chartHost(host, spec, spec.tall), cv = el('canvas');
  const lg = spec.legend !== false && (spec.series || []).length > 1 ? el('div') : null; if (lg) wrap.after(lg);
  wrap.append(cv);
  const stacked = kind === 'stacked' || spec.stack || (kind === 'area' && spec.stack !== false && spec.stacked);
  const fm = spec.format || (v => num(v, 1)), hasY1 = (spec.series || []).some(s => s.yAxis === 'y1');
  const colorOf = (s, i) => s.baseline ? COLORS.baseline : s.color || COLORS.series[i % COLORS.series.length];
  const build = () => {
    const t = theme();
    const ds = spec.series.map((s, i) => {
      const bar = s.type ? s.type === 'bar' : (kind === 'column' || kind === 'stacked'), c = colorOf(s, i);
      return {label: s.label, data: s.data, type: bar ? 'bar' : 'line', yAxisID: s.yAxis || 'y', hidden: !!s.hidden, order: bar ? 2 : 1,
        borderColor: c, backgroundColor: bar ? c : (s.fill || kind === 'area') ? c + '33' : c, borderWidth: bar ? 0 : s.width || (s.baseline ? 1.4 : 1.8), borderDash: s.dash || s.baseline ? [6, 4] : [],
        pointRadius: 0, pointHoverRadius: 3, tension: 0, spanGaps: false, fill: !bar && (s.fill || kind === 'area') ? (stacked ? '-1' : 'origin') : false,
        stack: bar && stacked ? (s.stack || 's') : undefined, barPercentage: .85, categoryPercentage: .9, _k: s.key};
    });
    if (kind === 'area' && stacked && ds.length) ds[0].fill = 'origin';
    const axis = (id, title, pos) => ({position: pos, stacked: !!stacked, min: spec.min, max: spec.max, title: {display: !!title, text: title, color: t.text, font: {size: 11, weight: '600'}},
      grid: {color: c => c.tick && c.tick.value === 0 && spec.zero !== false ? t.axis : t.grid, drawOnChartArea: id === 'y'}, border: {display: false}, ticks: {color: t.text, font: {size: 11}, callback: v => fm(v), maxTicksLimit: 6}});
    return {
      type: 'bar', data: {labels: spec.labels, datasets: ds},
      options: {responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false},
        plugins: {legend: {display: false}, tooltip: {enabled: false, external: c => ext(c)}},
        scales: {x: {stacked: !!stacked, grid: {display: false}, border: {color: t.axis}, ticks: {color: t.text, font: {size: 11}, maxTicksLimit: 8, autoSkip: true, maxRotation: 0, callback: xTickFormatter(spec.labels, spec.freq)}},
          y: axis('y', spec.yTitle, 'left'), ...(hasY1 ? {y1: axis('y1', spec.y1Title, 'right')} : {})}}
    };
  };
  const ext = c => { const tt = c.tooltip; if (!tt || tt.opacity === 0) { tooltip.hide(); return; }
    const i = tt.dataPoints?.[0]?.dataIndex; if (i == null) return; const lab = spec.labels[i];
    const head = /^\d{4}-\d{2}/.test(lab || '') ? (spec.freq && spec.freq !== 'D' ? periodLabel(lab, spec.freq) : dmy(lab)) : lab;
    const rows = tt.dataPoints.filter(p => p.dataset.hidden !== true).map(p => { const s = spec.series[p.datasetIndex], f = s.format || fm; return `<div><i style="--c:${p.dataset.borderColor}"></i>${esc(s.label)}<span>${p.raw == null ? 'thiếu dữ liệu' : f(p.raw)}</span></div>`; }).join('');
    const r = c.chart.canvas.getBoundingClientRect(); tooltip.show(`<b>${esc(head)}</b>${rows}`, r.left + tt.caretX, r.top + tt.caretY); };
  plugins(); const chart = new Chart(cv, build()); chart.$gf = {labels: spec.labels, sync: spec.sync !== false, group: spec.group || 'default', cross: null, format: fm};
  cv.addEventListener('mouseleave', () => tooltip.hide());
  const grp = spec.group || 'default'; if (!groups.has(grp)) groups.set(grp, new Set()); groups.get(grp).add(chart);
  if (lg) legendToggle(lg, spec.series.map((s, i) => ({key: s.key || i, label: s.label, color: colorOf(s, i), dash: s.dash || s.baseline, box: (s.type ? s.type === 'bar' : kind === 'column' || kind === 'stacked')})), hid => {
    spec.series.forEach((s, i) => chart.setDatasetVisibility(i, !hid.has(s.key || i))); chart.update('none'); });
  if (spec.id) REG.set(spec.id, {csv: () => [['date', ...spec.series.map(s => s.label)], ...spec.labels.map((l, i) => [l, ...spec.series.map(s => s.data[i])])]});
  const api_ = {chart, el: wrap, type: kind,
    update(next) { Object.assign(spec, next); const cfg = build(); chart.data = cfg.data; chart.options = cfg.options; chart.$gf.labels = spec.labels; chart.update('none'); },
    destroy() { groups.get(grp)?.delete(chart); ALLCH.delete(api_); chart.destroy(); tooltip.hide(); }};
  api_.retheme = () => { const cfg = build(); chart.options = cfg.options; chart.data.datasets.forEach((d, i) => { Object.assign(d, {borderColor: cfg.data.datasets[i].borderColor}); }); chart.update('none'); };
  ALLCH.add(api_); return api_;
}
// Cột ngang lệch: giá trị dương xanh, âm đỏ, null xám. spec: {id, labels:[tên], values, format, unit, colors?, valueLabels=true, height}
function diverging(host, spec) {
  if (!window.Chart) { host.append(note('thư viện Chart.js chưa nạp.')); return null; }
  const wrap = chartHost(host, spec, false), cv = el('canvas'); wrap.append(cv); if (!spec.height) wrap.style.height = Math.max(180, 28 * spec.labels.length + 50) + 'px';
  const fm = spec.format || (v => signed(v, 1)), col = v => !isNum(v) ? COLORS.gap : v < 0 ? COLORS.neg : COLORS.pos;
  const build = () => { const t = theme(); return {type: 'bar', data: {labels: spec.labels, datasets: [{data: spec.values.map(v => isNum(v) ? v : null), backgroundColor: spec.values.map((v, i) => spec.colors?.[i] || col(v)), borderWidth: 0, barPercentage: .7}]},
    options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {right: 40, left: 6}},
      plugins: {legend: {display: false}, tooltip: {enabled: false, external: c => { const tt = c.tooltip; if (!tt || tt.opacity === 0) return tooltip.hide(); const i = tt.dataPoints[0].dataIndex, v = spec.values[i], r = c.chart.canvas.getBoundingClientRect();
        tooltip.show(`<b>${esc(spec.labels[i])}</b><div>${isNum(v) ? fm(v) + (spec.unit ? ' ' + esc(spec.unit) : '') : 'thiếu dữ liệu'}</div>`, r.left + tt.caretX, r.top + tt.caretY); }}},
      scales: {x: {grid: {color: c => c.tick.value === 0 ? t.axis : t.grid}, border: {display: false}, ticks: {color: t.text, font: {size: 11}, callback: v => fm(v), maxTicksLimit: 6}}, y: {grid: {display: false}, ticks: {color: t.text, font: {size: 11.5}}}}}}; };
  plugins(); const chart = new Chart(cv, build()); chart.$gf = {valueLabels: spec.valueLabels !== false, format: fm, labels: spec.labels, sync: false};
  cv.addEventListener('mouseleave', () => tooltip.hide());
  if (spec.id) REG.set(spec.id, {csv: () => [['label', 'value'], ...spec.labels.map((l, i) => [l, spec.values[i]])]});
  const api_ = {chart, el: wrap, type: 'diverging', update(n) { Object.assign(spec, n); const c = build(); chart.data = c.data; chart.options = c.options; chart.$gf.labels = spec.labels; chart.update('none'); },
    destroy() { ALLCH.delete(api_); chart.destroy(); }, retheme() { chart.options = build().options; chart.update('none'); }};
  ALLCH.add(api_); return api_;
}
// Heatmap SVG. spec: {id, rows:[nhãn], cols:[nhãn], values:[[...]] (hàng × cột, null = thiếu), format, unit, mode:'seq'|'div', color (seq), min, max, onClick(r,c,v), cellH}
const mix = (a, b, f) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * f).toString(16).padStart(2, '0')).join(''); };
function heatmap(host, spec) {
  const rows = spec.rows, cols = spec.cols, W = 1000, L = spec.labelW ?? 170, T = 22, ch = spec.cellH || 24, cw = (W - L - 8) / Math.max(cols.length, 1), H = T + rows.length * ch + 4;
  const flat = spec.values.flat().filter(isNum), mode = spec.mode || 'seq', ext_ = Math.max(...flat.map(Math.abs), 1e-9);
  const lo = spec.min ?? (mode === 'div' ? -ext_ : Math.min(...flat, 0)), hi = spec.max ?? (mode === 'div' ? ext_ : Math.max(...flat, 1));
  const base = spec.color || COLORS.crude, fill = v => { if (!isNum(v)) return COLORS.gap; if (mode === 'div') { const f = Math.min(Math.abs(v) / Math.max(Math.abs(lo), Math.abs(hi)), 1); return mix(isDark() ? '#232636' : '#F4F5F8', v < 0 ? COLORS.neg : COLORS.pos, f); } const f = hi === lo ? 1 : Math.min(Math.max((v - lo) / (hi - lo), 0), 1); return mix(isDark() ? '#232636' : '#F1F3F8', base, f); };
  const fm = spec.format || (v => num(v, 1)), wrap = chartHost(host, spec, false); wrap.style.height = 'auto';
  const every = Math.max(1, Math.ceil(cols.length / Math.floor((W - L) / 54)));
  let s = `<svg class="gf-svg" viewBox="0 0 ${W} ${H}" role="img">`;
  cols.forEach((c, j) => { if (j % every === 0) s += `<text x="${L + j * cw + cw / 2}" y="14" font-size="11" text-anchor="middle">${esc(c)}</text>`; });
  rows.forEach((r, i) => { s += `<text x="${L - 8}" y="${T + i * ch + ch / 2 + 4}" font-size="11.5" text-anchor="end">${esc(String(r).slice(0, 26))}</text>`;
    cols.forEach((c, j) => { const v = spec.values[i]?.[j]; s += `<rect class="gf-cell" data-i="${i}" data-j="${j}" x="${L + j * cw + .5}" y="${T + i * ch + .5}" width="${Math.max(cw - 1, 1)}" height="${ch - 1}" rx="2" fill="${fill(v)}"/>`; }); });
  wrap.innerHTML = s + '</svg>';
  const sv = wrap.firstChild;
  sv.addEventListener('mousemove', e => { const t = e.target.closest('.gf-cell'); if (!t) return tooltip.hide(); const i = +t.dataset.i, j = +t.dataset.j, v = spec.values[i][j];
    tooltip.show(`<b>${esc(rows[i])} · ${esc(cols[j])}</b><div>${isNum(v) ? fm(v) + (spec.unit ? ' ' + esc(spec.unit) : '') : 'thiếu dữ liệu'}</div>`, e.clientX, e.clientY); });
  sv.addEventListener('mouseleave', tooltip.hide);
  sv.addEventListener('click', e => { const t = e.target.closest('.gf-cell'); if (t && spec.onClick) spec.onClick(rows[+t.dataset.i], cols[+t.dataset.j], spec.values[+t.dataset.i][+t.dataset.j]); });
  const sc = el('div', 'gf-scale', `<span>${fm(lo)}</span>` + [0, .25, .5, .75, 1].map(f => `<i style="background:${fill(lo + (hi - lo) * f)}"></i>`).join('') + `<span>${fm(hi)}</span><i style="background:${COLORS.gap};margin-left:10px"></i><span>thiếu dữ liệu</span>`); wrap.after(sc);
  if (spec.id) REG.set(spec.id, {csv: () => [['row', 'col', 'value'], ...rows.flatMap((r, i) => cols.map((c, j) => [r, c, spec.values[i]?.[j]]))]});
  const api_ = {el: wrap, type: 'heatmap', destroy() { wrap.remove(); sc.remove(); }};
  return api_;
}
// Bản đồ SVG (equirectangular). spec: {id, bbox:[lonMin,latMin,lonMax,latMax], land (mảng vòng [[lon,lat]…] hoặc window.GEO_LAND),
//  markers:[{key,label,lon,lat,value,size,color,status,tip}], routes:[{key,label,points:[[lon,lat]…],color,width,dash}], onClick(key), legend:[{label,color}], labels:true}
function map(host, spec) {
  const [x0, y0, x1, y1] = spec.bbox || [-12, -12, 135, 48], W = 1000, H = Math.round(W * (y1 - y0) / (x1 - x0)), wrap = chartHost(host, spec, false); wrap.style.height = 'auto';
  const px = lon => (lon - x0) / (x1 - x0) * W, py = lat => (y1 - lat) / (y1 - y0) * H;
  let s = `<svg class="gf-svg" viewBox="0 0 ${W} ${H}" role="img">`;
  for (let lo = Math.ceil(x0 / 20) * 20; lo <= x1; lo += 20) s += `<line class="gf-grat" x1="${px(lo)}" x2="${px(lo)}" y1="0" y2="${H}"/><text x="${px(lo) + 3}" y="${H - 4}" font-size="10">${lo}°</text>`;
  for (let la = Math.ceil(y0 / 10) * 10; la <= y1; la += 10) s += `<line class="gf-grat" y1="${py(la)}" y2="${py(la)}" x1="0" x2="${W}"/><text x="3" y="${py(la) - 3}" font-size="10">${la}°</text>`;
  const land = spec.land || window.GEO_LAND; if (Array.isArray(land)) land.forEach(r => { const ring = r.rings ? r.rings : [r]; ring.forEach(p => { s += `<path class="gf-land" d="M${p.map(q => px(q[0]).toFixed(1) + ' ' + py(q[1]).toFixed(1)).join('L')}Z"/>`; }); });
  (spec.routes || []).forEach(r => { s += `<polyline data-route="${esc(r.key)}" fill="none" stroke="${r.color || COLORS.crude}" stroke-width="${r.width || 2.2}" ${r.dash ? 'stroke-dasharray="6 4"' : ''} stroke-linejoin="round" opacity=".85" points="${r.points.map(q => px(q[0]).toFixed(1) + ',' + py(q[1]).toFixed(1)).join(' ')}"/>`; });
  (spec.markers || []).forEach((m, i) => { if (m.lon < x0 || m.lon > x1 || m.lat < y0 || m.lat > y1) return; const r = m.size || 7, c = m.color || COLORS.series[0];
    s += `<g class="gf-mk" data-i="${i}" tabindex="0" role="button" aria-label="${esc(m.label)}"><circle cx="${px(m.lon).toFixed(1)}" cy="${py(m.lat).toFixed(1)}" r="${r}" fill="${c}" fill-opacity=".85" stroke="#fff" stroke-width="1.5"/>`
      + (spec.labels !== false && m.label ? `<text x="${(px(m.lon) + r + 4).toFixed(1)}" y="${(py(m.lat) + 4).toFixed(1)}" font-size="11" font-weight="600">${esc(m.label)}</text>` : '') + '</g>'; });
  wrap.innerHTML = s + '</svg>';
  const sv = wrap.firstChild, mk = i => (spec.markers || [])[i];
  const hit = e => { const g = e.target.closest('.gf-mk'); return g ? mk(+g.dataset.i) : null; };
  sv.addEventListener('mousemove', e => { const m = hit(e); if (!m) return tooltip.hide(); tooltip.show(`<b>${esc(m.label)}</b>${m.tip ? '<div>' + m.tip + '</div>' : ''}${m.status ? `<div>data_status: ${esc(m.status)}</div>` : ''}`, e.clientX, e.clientY); });
  sv.addEventListener('mouseleave', tooltip.hide);
  const click = m => { if (!m) return; spec.onClick ? spec.onClick(m.key, m) : api.goto('risk', {route: m.key}); };
  sv.addEventListener('click', e => click(hit(e)));
  sv.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const g = e.target.closest('.gf-mk'); if (g) { e.preventDefault(); click(mk(+g.dataset.i)); } } });
  if (!Array.isArray(land)) wrap.after(el('p', 'gf-note', 'Chưa có dữ liệu: chưa có đường bờ biển (GEO_LAND); bản đồ chỉ hiện lưới kinh vĩ độ và các điểm.'));
  if (spec.legend) wrap.after(el('div', 'gf-legend', spec.legend.map(l => `<button type="button" tabindex="-1"><i class="box" style="--c:${l.color}"></i>${esc(l.label)}</button>`).join('')));
  if (spec.id) REG.set(spec.id, {csv: () => [['key', 'label', 'lon', 'lat', 'value'], ...(spec.markers || []).map(m => [m.key, m.label, m.lon, m.lat, m.value])]});
  return {el: wrap, type: 'map', destroy() { wrap.remove(); }};
}
const charts = {
  line: (h, s) => timeChart('line', h, s), column: (h, s) => timeChart('column', h, s), area: (h, s) => timeChart('area', h, s), stacked: (h, s) => timeChart('stacked', h, s),
  diverging, heatmap, map
};

/* ---------- khung sub-tab ---------- */
const ui = {card, kpi, kpiRow, recap, question, stage, head, filterBar, seg, selSeg, legendToggle, tooltip, note, el, esc, exportCSV, exportPNG, fullscreen};   // exportCSV/exportPNG/fullscreen: không còn nút trên giao diện

/* Nạp theo yêu cầu data/geo-chokepoints.js (~4,9 MB): chỉ tải khi mở một sub-tab cần nó (s3 không cần), không chặn trang Dầu khí. */
let chokeLoad = null;
function loadChoke() {
  if (window.GEO_CHOKE) return Promise.resolve(true);
  if (!chokeLoad) chokeLoad = new Promise(res => {
    const rel = document.querySelector('script[data-release]')?.dataset.release || '';
    const sc = document.createElement('script'); sc.src = '../data/geo-chokepoints.js' + (rel ? '?v=' + encodeURIComponent(rel) : '');
    sc.onload = () => res(!!window.GEO_CHOKE); sc.onerror = () => { chokeLoad = null; res(false); }; document.head.append(sc);
  });
  return chokeLoad;
}
const viewsOf = k => SUBS.map(x => views[x[0]]).filter(v => v && v.srcs.includes(k));
function setMsg(v) {   // dòng trạng thái (đang nạp / lỗi) của sub-tab: module nguồn nằm trong khung ẩn nên báo ở đây
  const loading = v.srcs.some(k => subs[k] && subs[k].loading), errs = v.srcs.map(k => subs[k] && subs[k].error).filter(Boolean);
  v.msg.textContent = loading ? 'Đang nạp dữ liệu IMF PortWatch…' : errs.length ? 'Chưa có dữ liệu: không dựng được một số thẻ (' + errs.join('; ') + ').' : ''; v.msg.hidden = !v.msg.textContent;
}
function renderSub(k) {
  const s = subs[k]; if (!s) return;
  if (k !== 's3' && !window.GEO_CHOKE) {
    if (s.loading) return; s.loading = true; viewsOf(k).forEach(setMsg);
    s.body.replaceChildren();
    loadChoke().then(() => { s.loading = false; s.rendered = false; viewsOf(k).forEach(setMsg); if (active && views[active].srcs.includes(k)) show(active); }); return;
  }
  const fn = regs[k];
  if (s.rendered && s.fnUsed === fn) return;
  s.handlers.length = 0; s.body.replaceChildren(); s.error = '';
  s.rendered = true; s.fnUsed = fn;
  if (!fn) { s.error = k + ': chưa có module biểu đồ'; viewsOf(k).forEach(setMsg); return; }
  try { fn(s.body, ctxFor(k)); }
  catch (e) { console.error('[GeoFlows]', k, e); s.body.replaceChildren(); s.error = k + ': ' + (e && e.message || e); }
  viewsOf(k).forEach(setMsg);
}
/* Chuyển thẻ được chọn từ khung ẩn của module nguồn lên sub-tab hiển thị. Gọi lại mỗi khi module nguồn dựng lại (đổi bộ lọc, đổi theme). */
let composeTimer = 0;
function compose(v) {
  let moved = false;
  v.picks.forEach(p => {
    const s = subs[p.src]; if (!s) return;
    let found = null;
    if (p.kind === 'kpi') found = [...s.body.querySelectorAll('.kpi')].find(n => p.re.test(n.querySelector('.label')?.textContent || ''));
    else found = [...s.body.querySelectorAll('.card')].find(c => p.re.test(c.querySelector(':scope > .gf-card-title')?.textContent || ''));
    if (!found) return;
    if (p.span && !p.kind) { found.className = found.className.replace(/\bgf-c\d+\b/g, '').replace(/\bgf-full\b/g, '').replace(/\s+/g, ' ').trim() + ' gf-c' + p.span + (p.span === 12 ? ' gf-full' : ''); }
    if (p.node && p.node !== found) p.node.remove();
    p.ph.after(found); p.node = found; moved = true;
  });
  v.strip.hidden = !v.strip.querySelector('.kpi');
  if (moved) { clearTimeout(composeTimer); composeTimer = setTimeout(() => { window.dispatchEvent(new Event('resize')); refreshHead(v.key); }, 40); }
}
const queueCompose = k => setTimeout(() => viewsOf(k).forEach(v => { if (v.touched) compose(v); }), 0);
function show(k, patch) {
  k = viewKey(k) || 'risk';
  const prev = active; active = k;
  SUBS.forEach(([x]) => { const t = views[x]; t.pane.hidden = x !== k; t.btn.setAttribute('aria-selected', String(x === k)); t.btn.tabIndex = x === k ? 0 : -1; });
  if (prev !== k) loadState(k);
  if (patch) Object.assign(state, patch);
  saveState();
  const v = views[k], ps = subs[v.primary]; v.touched = true; if (!ps.barOpts) ps.barOpts = {}; filterBar({...ps.barOpts, sub: v.primary}); refreshHead(k);
  if (root && root.offsetParent !== null) {
    v.srcs.forEach(sk => {
      const s = subs[sk], first = !s.rendered || s.fnUsed !== regs[sk]; renderSub(sk);
      if (!first && s.seen !== version) { s.seen = version; s.handlers.slice().forEach(h => { try { h({type: 'change', state, reason: 'activate'}); } catch (e) { console.error('[GeoFlows]', e); } }); }
      else if (!first && patch) { s.handlers.slice().forEach(h => { try { h({type: 'change', patch, state}); } catch (e) { console.error('[GeoFlows]', e); } }); }
    });
    compose(v);
    setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
  }
  try { const u = new URL(location.href); u.searchParams.set('geo', k); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) { /* bo qua */ }
}
const api = {
  SUBS, SRC, RANGES, FREQS, MAS, LEGACY, colors: COLORS, util, ui, charts, state, setState,
  ctx: {data: dataObj, state, setState, util, ui, charts, colors: COLORS, on(ev, fn) { const v = views[active]; return v ? ctxFor(v.primary).on(ev, fn) : () => {}; }},
  register(k, fn) { if (!SRC.includes(k) || typeof fn !== 'function') return; regs[k] = fn;
    if (!mounted) return;
    if (active && views[active].srcs.includes(k) && root.offsetParent !== null) { renderSub(k); compose(views[active]); }
    else if (subs[k].rendered && subs[k].fnUsed !== fn) { subs[k].rendered = false; renderSub(k); } },
  // Chuyển tới sub-tab chứa mục k (khóa cũ s1..s6 hoặc mới risk|price|lng) và gộp patch vào bộ lọc (vd goto('s2', {route: 'hormuz'})); mở luôn tab 07 nếu đang ở tab khác.
  // Có patch.route (bấm điểm trên bản đồ): cuộn tới thẻ chi tiết tuyến (thiếu hụt lũy kế) thay vì đầu trang.
  goto(k, patch) {
    const tab = document.querySelector('#of-mt2-geo-tab'); if (tab && document.getElementById('of-mt2-geo')?.hidden) tab.click();
    if (!mounted) return; const vk = viewKey(k) || 'risk'; show(vk, patch);
    const go = () => { const cp = views[vk].picks.find(p => p.key === 'cum'), t = patch && patch.route && cp && cp.node && cp.node.isConnected ? cp.node : root; t.scrollIntoView({block: t === root ? 'start' : 'center', behavior: 'smooth'}); };
    patch && patch.route ? setTimeout(go, 160) : go();
  },
  mount(r) {
    if (mounted || !r) return; root = r; mounted = true;
    // tab-recap.js tự dựng dải tóm tắt ở đầu tab 07 (ngoài khung này) khi sub-tab không có .pp-kpis ≥ 3 ô; khung đã có ui.recap/kpiRow riêng nên bỏ dải tự động.
    const outer = root.closest('.pp-pane'); if (outer) { const rm = () => outer.querySelectorAll(':scope > .tr-recap').forEach(n => n.remove()); rm(); new MutationObserver(rm).observe(outer, {childList: true}); }
    const nav = el('div', 'gf-subnav'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Dòng chảy thương mại'); root.append(nav);
    // Khung ẩn chứa 6 module nguồn: vẫn dựng đủ thẻ, chỉ thẻ được chọn (PICKS) chuyển lên sub-tab hiển thị.
    const src = el('div', 'gf-src'); src.hidden = true; src.setAttribute('aria-hidden', 'true');
    SRC.forEach(k => {
      const pane = el('div', 'gf-pane'), slot = el('div', 'gf-slot'), body = el('div', 'gf-grid gf-body-grid'); pane.id = 'gf-src-' + k; pane.append(slot, body); src.append(pane);
      subs[k] = {key: k, pane, slot, body, rendered: false, handlers: [], seen: 0, barOpts: {}};
      new MutationObserver(() => queueCompose(k)).observe(body, {childList: true, subtree: true});
    });
    SUBS.forEach(([k, t], i) => {
      const b = el('button', '', `<span>${i + 1}</span>${t}`); b.type = 'button'; b.setAttribute('role', 'tab'); b.id = `gf-${k}-tab`; b.dataset.sub = k; b.setAttribute('aria-controls', `gf-${k}`);
      const pane = el('div', 'gf-pane'); pane.id = `gf-${k}`; pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', b.id); pane.hidden = true;
      const hd = el('header', 'pp-head gf-head', `<div><span class="pp-k">07.${i + 1}</span><h2>${t}</h2><p class="gf-sowhat">${SUB_DESC[k] || ''}</p></div><span class="pp-asof"></span>`);
      const body = el('div', 'gf-grid gf-body-grid'), strip = ui.kpiRow(), msg = el('p', 'gf-note gf-msg'); msg.hidden = true; strip.classList.add('gf-c12'); strip.hidden = true;
      const picks = PICKS[k].map(p => ({...p, ph: document.createComment(p.key || ''), node: null}));
      body.append(strip); picks.forEach(p => (p.kind === 'kpi' ? strip : body).append(p.ph));
      pane.append(hd, subs[PRIMARY[k]].slot, msg, body);
      b.addEventListener('click', () => show(k));
      b.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; e.preventDefault(); const j = (i + d + SUBS.length) % SUBS.length; views[SUBS[j][0]].btn.click(); views[SUBS[j][0]].btn.focus(); });
      nav.append(b); root.append(pane);
      views[k] = {key: k, btn: b, pane, head: hd, body, strip, msg, picks, srcs: SRCS[k], primary: PRIMARY[k], headOpts: {}, touched: false};
      let tm = 0; new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(() => refreshHead(k), 120); }).observe(body, {childList: true, subtree: true});
    });
    root.append(src);
    // Thanh sub-tab dính dưới các thanh sticky có sẵn (titleband, nav.tabs, majortabs...): đo chiều cao thực tế khi cuộn.
    let stickyRaf = 0;
    const measureSticky = () => {
      stickyRaf = 0; let off = 0;
      document.querySelectorAll('.titleband, nav.tabs, .majortabs, .ov-nav, .pp-nav, .cl-stack').forEach(n => {
        if (nav.contains(n) || n.contains(nav)) return;
        const cs = getComputedStyle(n); if (cs.position !== 'sticky' && cs.position !== 'fixed') return;
        const r = n.getBoundingClientRect(); if (r.height && r.top <= 120 && r.bottom > off) off = Math.min(r.bottom, 240);
      });
      nav.style.setProperty('--gf-sticky-top', Math.round(off) + 'px');
    };
    const queueSticky = () => { if (!stickyRaf) stickyRaf = requestAnimationFrame(measureSticky); };
    addEventListener('scroll', queueSticky, {passive: true}); addEventListener('resize', queueSticky);
    measureSticky();
    let k0 = 'risk'; try { const q = new URL(location.href).searchParams.get('geo'); k0 = viewKey(q) || viewKey(store.read()._active) || 'risk'; } catch (e) { /* bo qua */ }
    show(k0);
  },
  // oil-frame.js gọi khi tab 07 được mở: dựng sub-tab đang chọn nếu chưa dựng.
  onShow() { if (!mounted) return; show(active || 'risk'); setTimeout(() => ALLCH.forEach(c => c.chart && c.el.offsetParent && c.chart.resize()), 60); }
};
new MutationObserver(() => ALLCH.forEach(c => c.retheme && c.retheme())).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
window.GeoFlows = api;
// Nếu oil-frame.js dựng xong trước khi lõi nạp (thứ tự script khác), tự gắn vào gốc.
document.addEventListener('DOMContentLoaded', () => setTimeout(() => { const r = document.getElementById('of-mt2-geo-root'); if (r && !mounted) api.mount(r); }, 0));
})();
