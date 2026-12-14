/* So sánh doanh nghiệp (11/12/2026, người dùng yêu cầu thiết kế lại khu vực so sánh tài chính ngành Điện).
   Một thanh lọc chung (phân ngành, khoảng thời gian, tần suất, benchmark), chip mã dùng chung cho mọi chart,
   lưới 2×2 chart (đổi chỉ tiêu từng ô, thêm/bớt chart), phóng lớn một chart, tùy chọn nâng cao gom vào một nút.
   Chỉ thay lớp trình bày: số quý vẫn lấy từ window.COMPANY_QUARTERLY (giữ nguyên giá trị), chỉ tiêu riêng ngành
   từ window.PowerMetrics (BCTC quý, IndustryFin). Thiếu số để trống, không vẽ 0, không nối qua kỳ trống.
   Thay cho company-trend.js ở trang Điện; các ngành khác vẫn dùng company-trend.js. */
(() => {
'use strict';
const KEY = 'power_cws_v1';
const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
const finite = v => typeof v === 'number' && Number.isFinite(v);
const r2 = v => Math.round(v * 100) / 100;
const fmt = (v, d) => v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const dark = () => document.documentElement.dataset.theme === 'dark';
// Màu cố định theo mã (thứ tự trong dữ liệu): mỗi nhóm dùng một dải màu tách bạch, ưu tiên bộ Okabe–Ito cho người khó phân biệt màu.
const PAL = ['#0072B2', '#E69F00', '#009E73', '#CC79A7', '#56B4E9', '#D55E00',
  '#1D2678', '#B8860B', '#2A9D8F', '#861C52', '#6A994E', '#E76F51',
  '#7B2CBF', '#3D4653', '#C9A227', '#0B6E4F', '#9C6644', '#5E60CE'];
const GROUP_COLORS = ['#2938A8', '#c98a00', '#2a9fa3', '#861C52', '#3d4653', '#5b8c2a'];
const TAX = [['A', 'Kết quả kinh doanh'], ['B', 'Khả năng sinh lời'], ['C', 'Sức khỏe tài chính'], ['D', 'Cơ cấu lợi nhuận'], ['E', 'Định giá']];
const BASE = [
  {key: 'revenue', label: 'Doanh thu', unit: 'tỷ đ', group: 'A', kind: 'flow'},
  {key: 'gross_profit', label: 'Lãi gộp', unit: 'tỷ đ', group: 'A', kind: 'flow'},
  {key: 'net_income', label: 'LNST cổ đông công ty mẹ', short: 'Lợi nhuận ròng', unit: 'tỷ đ', group: 'A', kind: 'flow'},
  {key: 'rev_yoy', label: 'Tăng trưởng doanh thu YoY', unit: '%', group: 'A', kind: 'growth', src: 'revenue'},
  {key: 'ni_yoy', label: 'Tăng trưởng LNST YoY', unit: '%', group: 'A', kind: 'growth', src: 'net_income'},
  {key: 'rev_ttm', label: 'Doanh thu TTM', unit: 'tỷ đ', group: 'A', kind: 'ttm', src: 'revenue'},
  {key: 'ni_ttm', label: 'LNST TTM', unit: 'tỷ đ', group: 'A', kind: 'ttm', src: 'net_income'},
  {key: 'gross_margin', label: 'Biên lợi nhuận gộp', unit: '%', group: 'B', kind: 'ratio', num: 'gross_profit', den: 'revenue'},
  {key: 'net_margin', label: 'Biên lợi nhuận ròng', unit: '%', group: 'B', kind: 'ratio', num: 'net_income', den: 'revenue'}
];
const FREQ = [['Q', 'Quý'], ['Y', 'Năm'], ['T', 'TTM']];
const HZ = [['1N', 1], ['2N', 2], ['3N', 3], ['5N', 5], ['all', Infinity]];
const TYPES = [['line', 'Đường'], ['bar', 'Cột'], ['area', 'Miền']];
const BENCH = [['off', 'Không benchmark'], ['med', 'Trung vị nhóm'], ['band', 'Trung vị + P25–P75']];
const DEFAULT_PANELS = ['revenue', 'net_income', 'gross_margin', 'roe'];

function niceStep(span, target = 4) { const raw = span / target, mag = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / mag; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag; }
function scale(values, clamp, fit) {
  let lo = Math.min(...values), hi = Math.max(...values);
  if (!fit) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
  if (clamp) { lo = Math.max(lo, clamp[0]); hi = Math.min(hi, clamp[1]); }
  if (hi === lo) { hi += 1; lo -= 1; }
  const step = niceStep(hi - lo);
  return {lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step, step};
}
const quant = (s, p) => { const k = (s.length - 1) * p, f = Math.floor(k); return f + 1 < s.length ? s[f] + (s[f + 1] - s[f]) * (k - f) : s[f]; };

/* BCTC quý của trang (window.POWER_FIN) nạp sau bảng so sánh: trả khung ngay, dựng nội dung khi trang nạp xong. */
function mount(host, {sector}) {
  const data = window.COMPANY_QUARTERLY;
  if (sector !== 'power' || !data?.companies?.some(c => c.sector === sector)) return null;
  const root = make('div', 'cws');
  root.id = 'power-cws';
  root.append(make('div', 'cws-loading', 'Đang tải dữ liệu so sánh doanh nghiệp…'));
  let done = false;
  const go = () => { if (done) return; done = true; root.replaceChildren(); build(root, data, sector); };
  if (document.readyState === 'complete') setTimeout(go, 0); else window.addEventListener('load', go);
  return root;
}
function build(root, data, sector) {
  const Q = data.quarters, NQ = Q.length;
  const base = data.companies.filter(c => c.sector === sector);
  const known = Object.fromEntries(base.map(c => [c.symbol, c]));
  const groups = [...new Set(base.map(c => c.group))];
  const color = Object.fromEntries(base.map((c, i) => [c.symbol, PAL[i % PAL.length]]));
  const groupColor = Object.fromEntries(groups.map((g, i) => [g, GROUP_COLORS[i % GROUP_COLORS.length]]));
  const YEARS = [...new Set(Q.map(q => q.split('/')[1]))].filter(y => Q.filter(q => q.endsWith('/' + y)).length === 4);
  const YI = Object.fromEntries(YEARS.map(y => [y, Q.map((q, i) => q.endsWith('/' + y) ? i : -1).filter(i => i >= 0)]));

  // Danh mục chỉ tiêu: chỉ tiêu gốc + chỉ tiêu riêng ngành (PowerMetrics); chỉ tiêu không có số nào bị khóa trong danh sách.
  const PM = window.PowerMetrics;
  const pmCache = {};
  // strict:false = đúng số đang hiển thị trước đây (khấu hao quý ghi 0 của CHP, SBA vẫn giữ, ghi chú ở phần nguồn).
  const pmSeries = sym => pmCache[sym] || (pmCache[sym] = (PM && PM.series(sym, {strict: false})) || {});
  const METRICS = [...BASE];
  // Bỏ: trùng chỉ tiêu tự tính ở trên; EV/EBITDA chỉ là ước tính (vốn hóa suy từ P/B) nên chưa đưa vào.
  const SKIP = new Set(['revenue_yoy', 'net_income_yoy', 'revenue_ttm', 'net_income_ttm', 'ev_ebitda']);
  const TTM_FLOW = new Set(['cfo_ttm', 'fcf_ttm']);
  const SHORT = {ebitda: 'EBITDA', ebitdam: 'Biên EBITDA (TTM)', roe: 'ROE (TTM)', roa: 'ROA (TTM)', icr: 'Khả năng trả lãi (EBIT/lãi vay, TTM)', interest: 'Chi phí lãi vay',
    cfo: 'Dòng tiền kinh doanh (CFO)', capex: 'CAPEX', fcf: 'FCF (CFO − CAPEX)', op_profit: 'LN thuần từ HĐKD', assoc: 'Lãi/lỗ công ty liên kết', fin_income: 'Doanh thu tài chính',
    pe: 'P/E', pb: 'P/B', pe_pct: 'Phân vị P/E (5 năm trước đó)', pb_pct: 'Phân vị P/B (5 năm trước đó)', de: 'Nợ vay/VCSH', debt: 'Tổng nợ vay', net_debt: 'Nợ vay ròng'};
  if (PM) PM.list().forEach(m => { if (SKIP.has(m.key) || METRICS.some(x => x.key === m.key)) return; METRICS.push({...m, short: SHORT[m.key], kind: m.kind === 'flow' && !TTM_FLOW.has(m.key) ? 'flow' : 'point', pm: true}); });
  const MI = Object.fromEntries(METRICS.map(m => [m.key, m]));
  const compSrc = c => ({sym: c.symbol, get: k => (k in c && Array.isArray(c[k])) ? c[k] : pmSeries(c.symbol)[k] || null});
  const has = Object.fromEntries(METRICS.map(m => [m.key, base.some(c => (values(compSrc(c), m, 'Q') || []).some(finite))]));

  /* Giá trị theo tần suất. Quý: số quý (biên lấy đúng số đã lưu); Năm: tổng 4 quý, chỉ năm đủ 4 quý, biên = tổng lãi ÷ tổng doanh thu,
     chỉ tiêu TTM/số dư lấy quý 4; TTM: tổng 4 quý liền nhau (thiếu một quý thì trống), biên tính trên tổng 4 quý. */
  function values(src, m, freq) {
    const sumR = (a, idx) => { let t = 0; for (const i of idx) { if (!finite(a[i])) return null; t += a[i]; } return Math.round(t * 1000) / 1000; };
    const ttm = a => a.map((_, i) => i < 3 ? null : sumR(a, [i - 3, i - 2, i - 1, i]));
    const yr = a => YEARS.map(y => sumR(a, YI[y]));
    const q4 = a => YEARS.map(y => { const i = Q.indexOf('Q4/' + y); return i >= 0 && finite(a[i]) ? a[i] : null; });
    const ratio = (a, b) => a.map((x, i) => finite(x) && finite(b[i]) && (src.agg ? b[i] > 0 : b[i] !== 0) ? Math.round(x / b[i] * 10000) / 100 : null);
    const flowF = a => !a ? null : freq === 'Y' ? yr(a) : freq === 'T' ? ttm(a) : a;
    const get = k => src.get(k);
    switch (m.kind) {
      case 'flow': return flowF(get(m.key));
      case 'ratio': { if (freq === 'Q' && !src.agg && get(m.key)) return get(m.key); const a = flowF(get(m.num)), b = flowF(get(m.den)); return a && b ? ratio(a, b) : null; }
      case 'ttm': { const a = get(m.src); return !a ? null : freq === 'Y' ? yr(a) : ttm(a); }
      case 'growth': { const a = flowF(get(m.src)); if (!a) return null; const lag = freq === 'Y' ? 1 : 4; return a.map((x, i) => { const p = a[i - lag]; return finite(x) && finite(p) && p > 0 ? r2((x / p - 1) * 100) : null; }); }
      default: { const a = get(m.key); return !a ? null : freq === 'Y' ? q4(a) : a.slice(); }
    }
  }
  // So cùng kỳ: tỷ lệ % → chênh lệch điểm %; số tiền → % thay đổi khi kỳ gốc dương; bội số, số ngày, chỉ tiêu tăng trưởng → không áp dụng.
  const yoyMode = m => m.kind === 'growth' ? 'none' : m.unit === '%' ? 'pp' : m.unit === 'tỷ đ' ? 'pct' : 'none';
  const yoyT = (a, mode, freq) => { const lag = freq === 'Y' ? 1 : 4; return a.map((x, i) => { const p = a[i - lag]; if (!finite(x) || !finite(p)) return null; return mode === 'pp' ? r2(x - p) : p > 0 ? r2((x / p - 1) * 100) : null; }); };

  // ---- Trạng thái (lưu trên trình duyệt; đổi chỉ tiêu không làm mất bộ lọc) ----
  const firstGroup = groups[0];
  const defaults = () => ({scope: firstGroup, selected: base.filter(c => c.group === firstGroup).map(c => c.symbol), freq: 'Q', hz: '3N', from: null, to: null,
    type: 'line', fit: false, yoy: false, agg: false, bench: 'off', phide: [], panels: DEFAULT_PANELS.filter(k => MI[k] && has[k]), single: -1, adv: false});
  let S = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && Array.isArray(s.panels) && Array.isArray(s.selected)) {
      S = {...S, ...s, selected: s.selected.filter(x => known[x]), panels: s.panels.filter(k => MI[k] && has[k]).slice(0, 8)};
      if (!FREQ.some(f => f[0] === S.freq)) S.freq = 'Q';
      if (!HZ.some(h => h[0] === S.hz)) S.hz = '3N';
      if (!TYPES.some(t => t[0] === S.type)) S.type = 'line';
      if (!BENCH.some(b => b[0] === S.bench)) S.bench = 'off';
      if (!(S.scope === 'all' || groups.includes(S.scope))) S.scope = 'all';
      if (!S.panels.length) S.panels = defaults().panels;
      if (!(S.single >= 0 && S.single < S.panels.length)) S.single = -1;
      S.phide = Array.isArray(s.phide) ? s.phide.slice(0, S.panels.length).map(a => Array.isArray(a) ? a.filter(x => typeof x === 'string') : []) : [];
    }
  } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const labelsOf = f => f === 'Y' ? YEARS : Q;
  const range = () => {
    const L = labelsOf(S.freq), N = L.length;
    if (S.hz === 'custom' && finite(S.from) && finite(S.to) && S.from <= S.to && S.to < N) return [S.from, S.to];
    const yrs = (HZ.find(h => h[0] === S.hz) || HZ[2])[1], len = S.freq === 'Y' ? yrs : yrs * 4;
    const first = S.freq === 'T' ? 3 : 0;
    return [Math.max(first, N - Math.min(len, N)), N - 1];
  };
  const scopeSyms = () => S.scope === 'all' ? base.map(c => c.symbol) : base.filter(c => c.group === S.scope).map(c => c.symbol);

  // ---- Khung ----
  // Khung ngoài không phải .card: share-image.js gắn nút Phóng to / Ghép / Chia sẻ ảnh vào từng chart (.card.cws-panel).
  const head = make('div', 'cws-head');
  const lastQ = (() => { for (let i = NQ - 1; i >= 0; i--) if (base.some(c => finite(c.revenue[i]))) return Q[i]; return Q[NQ - 1]; })();
  const meta = make('div', 'cws-meta');
  meta.append(make('span', '', 'Kỳ gần nhất ' + lastQ), make('span', 'cws-meta-freq', ''), make('span', '', 'Nguồn: Widata · BCTC hợp nhất'));
  head.append(meta);

  const bar = make('div', 'cws-bar');
  const field = (label, node, cls) => { const w = make('div', 'cws-field' + (cls ? ' ' + cls : '')); w.append(make('span', 'cws-flabel', label), node); return w; };
  const seg = (name, opts, onPick) => { const w = make('div', 'cws-seg'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', name);
    opts.forEach(([k, t, tip]) => { const b = make('button', '', t); b.type = 'button'; b.dataset.k = k; if (tip) b.title = tip; b.onclick = () => onPick(k); w.append(b); }); return w; };
  const scopeSel = make('select', 'cws-select');
  scopeSel.setAttribute('aria-label', 'Phân ngành');
  [['all', 'Tất cả doanh nghiệp (' + base.length + ')'], ...groups.map(g => [g, g + ' (' + base.filter(c => c.group === g).length + ')'])].forEach(([v, t]) => { const o = make('option', '', t); o.value = v; scopeSel.append(o); });
  scopeSel.onchange = () => { S.scope = scopeSel.value; S.selected = scopeSyms(); syncTable(); update(); };
  const hzSeg = seg('Khoảng thời gian', HZ.map(([k]) => [k, k === 'all' ? 'All' : k, k === 'all' ? 'Toàn bộ' : k.replace('N', ' năm')]), k => { S.hz = k; update(); });
  const freqSeg = seg('Tần suất', FREQ.map(([k, t]) => [k, t, k === 'T' ? 'Tổng 4 quý gần nhất cho chỉ tiêu dòng (doanh thu, lãi); chỉ tiêu TTM và số dư giữ nguyên' : '']), k => { if (S.hz === 'custom') S.hz = '3N'; S.freq = k; update(); });
  const benchSel = make('select', 'cws-select');
  benchSel.setAttribute('aria-label', 'Benchmark nhóm');
  BENCH.forEach(([v, t]) => { const o = make('option', '', t); o.value = v; benchSel.append(o); });
  benchSel.onchange = () => { S.bench = benchSel.value; update(); };
  const advBtn = make('button', 'cws-advbtn', 'Tùy chọn nâng cao');
  advBtn.type = 'button';
  advBtn.setAttribute('aria-expanded', 'false');
  advBtn.onclick = () => { S.adv = !S.adv; update(); };
  bar.append(field('Phân ngành', scopeSel), field('Thời gian', hzSeg), field('Tần suất', freqSeg), field('Benchmark', benchSel), advBtn);

  // Tùy chọn nâng cao: khoảng kỳ chính xác, trục, so cùng kỳ, cộng gộp, loại chart, bộ chart.
  const adv = make('div', 'cws-adv');
  adv.hidden = true;
  const fromS = make('select', 'cws-select'), toS = make('select', 'cws-select');
  fromS.setAttribute('aria-label', 'Từ kỳ'); toS.setAttribute('aria-label', 'Đến kỳ');
  const setFT = () => { const [a, b] = [+fromS.value, +toS.value]; S.hz = 'custom'; S.from = Math.min(a, b); S.to = Math.max(a, b); update(); };
  fromS.onchange = setFT; toS.onchange = setFT;
  const axisSeg = seg('Trục giá trị', [['zero', 'Từ 0'], ['fit', 'Vừa dữ liệu']], k => { S.fit = k === 'fit'; update(); });
  const yoySeg = seg('Giá trị', [['0', 'Theo kỳ'], ['1', 'So cùng kỳ', 'Số tiền: % thay đổi so cùng kỳ năm trước (chỉ khi kỳ gốc dương); tỷ lệ %: chênh lệch điểm %; bội số không áp dụng']], k => { S.yoy = k === '1'; update(); });
  const aggSeg = seg('Hiển thị', [['0', 'Từng DN'], ['1', 'Cộng gộp nhóm', 'Cộng các doanh nghiệp đang chọn trong cùng nhóm; tỷ lệ = tổng tử số ÷ tổng mẫu số']], k => { S.agg = k === '1'; update(); });
  const typeSeg = seg('Loại chart', TYPES, k => { S.type = k; update(); });
  const PRESETS = [
    ['default', 'KQKD & sinh lời', ['revenue', 'net_income', 'gross_margin', 'roe']],
    ['growth', 'Tăng trưởng', ['rev_yoy', 'ni_yoy', 'rev_ttm', 'ni_ttm']],
    ['health', 'Sức khỏe tài chính', ['net_debt', 'ndebitda', 'de', 'icr']],
    ['profit', 'Cơ cấu lợi nhuận', ['ebitdam', 'net_margin', 'assocpbt', 'fin_income']],
    ['valuation', 'Định giá', ['pe', 'pb', 'pe_pct', 'pb_pct']]
  ].map(([k, t, ks]) => [k, t, ks.filter(x => MI[x] && has[x])]).filter(p => p[2].length);
  const presetSel = make('select', 'cws-select');
  presetSel.setAttribute('aria-label', 'Bộ chart');
  const o0 = make('option', '', 'Chọn bộ chart…'); o0.value = ''; presetSel.append(o0);
  PRESETS.forEach(([k, t, ks]) => { const o = make('option', '', t + ' (' + ks.length + ')'); o.value = k; presetSel.append(o); });
  presetSel.onchange = () => { const p = PRESETS.find(x => x[0] === presetSel.value); if (p) { S.panels = [...p[2]]; S.phide = []; S.single = -1; } presetSel.value = ''; update(); };
  const resetBtn = make('button', 'cws-link', 'Đặt lại mặc định');
  resetBtn.type = 'button';
  resetBtn.onclick = () => { S = {...defaults(), adv: true}; syncTable(); update(); };
  adv.append(field('Từ kỳ', fromS), field('Đến kỳ', toS), field('Trục', axisSeg), field('Giá trị', yoySeg), field('Hiển thị', aggSeg), field('Loại chart', typeSeg), field('Bộ chart', presetSel), resetBtn);

  const chips = make('div', 'cws-chips');
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', 'Chọn doanh nghiệp hiển thị trên mọi chart');

  const grid = make('div', 'cws-grid');
  const addBtn = make('button', 'cws-add', '+ Thêm chart');
  addBtn.type = 'button';
  addBtn.onclick = () => { const k = METRICS.find(m => has[m.key] && !S.panels.includes(m.key))?.key || S.panels[0]; S.panels.push(k); update(); };
  const backBtn = make('button', 'cws-back', '← Về lưới chart');
  backBtn.type = 'button';
  backBtn.onclick = () => { S.single = -1; update(); };

  const src = make('details', 'cws-src');
  const used = [...new Set(base.map(c => c.source || 'vnd'))];
  src.append(make('summary', '', 'Nguồn: Widata · BCTC hợp nhất'));
  const srcBody = make('div', 'cws-src-body');
  const pSrc = make('p');
  pSrc.append('Nguồn số quý: ');
  used.forEach((k, i) => { const info = data.sources?.[k] || {}; const a = make('a', '', k === 'vnd' ? 'Widata · BCTC hợp nhất quý' : info.name || k); a.href = info.url || '#'; a.target = '_blank'; a.rel = 'noopener'; if (i) pSrc.append(' · '); pSrc.append(a); });
  const day = (used.includes('vnd') ? data.captured_at : data.sa_checked_at || data.captured_at) || '';
  pSrc.append('. Cập nhật ' + day.split('-').reverse().join('/') + '. Kỳ dữ liệu ' + Q[0] + ' → ' + lastQ + '; quý mới nhất có thể chưa kiểm toán.');
  srcBody.append(pSrc,
    make('p', '', 'Công thức: biên = lợi nhuận ÷ doanh thu thuần (tự tính); LNST là lợi nhuận sau thuế thuộc cổ đông công ty mẹ. Năm = tổng 4 quý, chỉ năm có đủ 4 quý; chỉ tiêu TTM và số dư lấy giá trị quý 4. TTM = tổng 4 quý liền nhau, thiếu quý nào thì để trống. Tăng trưởng YoY chỉ tính khi kỳ gốc dương.'),
    make('p', '', 'Quy tắc tổng hợp: cộng gộp nhóm = tổng các doanh nghiệp đang chọn; tỷ lệ cộng gộp = tổng tử số ÷ tổng mẫu số, không lấy trung bình các tỷ lệ; kỳ thiếu số của bất kỳ thành viên nào thì để trống. Trung vị nhóm và P25–P75 tính trên giá trị đang hiển thị của các doanh nghiệp trong phân ngành có số ở kỳ đó (P25–P75 khi có từ 5 doanh nghiệp); trung vị khác cộng gộp.'),
    make('p', '', 'Hạn chế: không nội suy, không làm mượt, không loại điểm bất thường; điểm vượt thang được vẽ tại mép và liệt kê dưới chart. Thiếu số thì để trống, không coi là 0.'));
  if (PM) {
    srcBody.append(make('p', '', 'Chỉ tiêu riêng ngành (EBITDA, ROE, ROA, nợ vay, dòng tiền, cơ cấu lợi nhuận) tự tính từ BCTC hợp nhất quý: TTM = tổng 4 quý; số dư lấy cuối quý; ROE, ROA dùng LNST hợp nhất và VCSH/tổng tài sản bình quân; EBITDA = lãi gộp − chi phí bán hàng − chi phí quản lý + khấu hao; FCF giản lược = CFO − CAPEX tiền mặt; tỷ số có mẫu số không dương để trống (N/M).'),
      make('p', '', 'Định giá: P/E, P/B theo ngày của VNDirect, đọc tại ngày BCTC quý chắc chắn đã công bố (cuối quý + 45 ngày, quý 4 + 90 ngày) để tránh dùng số chưa công bố; phân vị so với lịch sử 5 năm trước ngày quan sát của chính mã đó (cần tối thiểu 750 phiên). Chưa có EV/EBITDA và tỷ suất cổ tức vì thiếu lịch sử vốn hóa và cổ tức trên mỗi cổ phần; chưa có ROIC vì vốn đầu tư gồm khoản đầu tư liên kết và XDCB dở dang chưa tạo EBIT.'),
      make('p', '', 'Hạn chế: khấu hao quý của CHP (từ Q2/2021) và SBA (từ 2021) ghi 0 trong nguồn nên EBITDA của hai mã này thực chất là EBIT; GEX có năm số quý lệch số năm. Giữ nguyên số nguồn, không tự sửa.'));
    const ov = PM.overlaps();
    srcBody.append(make('p', '', 'Cộng gộp nhóm không đếm trùng công ty con đã hợp nhất: ' + ov.consolidated.map(x => x.child + ' trong ' + x.parent + ' (' + x.ownership + '%)').join(', ') + '. Công ty liên kết (' + ov.associates.map(x => x.child || x.investee).map((v, i) => v + '←' + ov.associates[i].holder).join(', ') + ') chỉ cảnh báo, không trừ được chính xác theo kỳ. Trung vị nhóm không loại trùng.'));
  }
  base.filter(c => c.note).forEach(c => srcBody.append(make('p', '', c.symbol + ': ' + c.note)));
  src.append(srcBody);

  root.append(head, bar, adv, chips, backBtn, grid, addBtn, src);

  // ---- Đồng bộ với bảng so sánh bên dưới (lọc nhóm) ----
  function syncTable() {
    const g = document.getElementById('comparison-group');
    if (g && [...g.options].some(o => o.value === S.scope) && g.value !== S.scope) { g.value = S.scope; g.dispatchEvent(new Event('change')); }
  }

  // ---- Chart.js: đường dóng chung giữa các chart, nhãn cuối đường khi phóng lớn ----
  const WS = {charts: [], idx: null};
  const syncPlugin = {
    id: 'cwsSync',
    afterEvent(chart, args) {
      const e = args.event;
      if (e.type === 'mouseout') { if (WS.idx !== null) { WS.idx = null; WS.charts.forEach(c => c !== chart && c.draw()); } return; }
      if (e.type !== 'mousemove') return;
      const els = chart.getElementsAtEventForMode(e, 'index', {intersect: false}, false);
      const i = els.length ? els[0].index : null;
      if (i !== WS.idx) { WS.idx = i; WS.charts.forEach(c => c !== chart && c.draw()); }
    },
    afterDatasetsDraw(chart) {
      if (WS.idx === null || chart.tooltip?.getActiveElements?.().length) return;
      const x = chart.scales.x.getPixelForValue(WS.idx), {top, bottom} = chart.chartArea, ctx = chart.ctx;
      if (!finite(x)) return;
      ctx.save(); ctx.strokeStyle = dark() ? 'rgba(255,255,255,.35)' : 'rgba(29,38,120,.35)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke(); ctx.restore();
    }
  };
  const endLabels = {
    id: 'cwsEnd',
    afterDatasetsDraw(chart, _a, o) {
      if (!o?.on) return;
      const ctx = chart.ctx, pts = [];
      chart.data.datasets.forEach((d, di) => {
        if (d.bench || !chart.isDatasetVisible(di)) return;
        const meta = chart.getDatasetMeta(di);
        for (let i = d.data.length - 1; i >= 0; i--) if (d.data[i] != null) { const p = meta.data[i]; if (p) pts.push({y: p.y, x: p.x, t: d.label, c: d.borderColor}); break; }
      });
      pts.sort((a, b) => a.y - b.y);
      for (let i = 1; i < pts.length; i++) if (pts[i].y - pts[i - 1].y < 12) pts[i].y = pts[i - 1].y + 12;
      ctx.save(); ctx.font = '600 11px Inter, Arial, sans-serif'; ctx.textBaseline = 'middle';
      pts.forEach(p => { ctx.fillStyle = p.c; ctx.fillText(p.t, p.x + 6, p.y); });
      ctx.restore();
    }
  };

  function linesFor(m) {
    const picked = base.filter(c => S.selected.includes(c.symbol));
    if (!S.agg) return {lines: picked.map(c => ({label: c.symbol, color: color[c.symbol], src: compSrc(c), note: c.note})), picked};
    const lines = [], skipped = [];
    groups.forEach(g => {
      const mem = picked.filter(c => c.group === g);
      if (!mem.length) return;
      let get, info = null;
      const syms = mem.map(c => c.symbol);
      if (m.pm) {
        const a = PM?.aggregate && m.aggregable ? PM.aggregate(syms, m.key, {strict: false}) : null;
        if (!a || a.note) { skipped.push(g); return; }
        info = a;
        get = k => k === m.key ? a.values : null;
      } else if (PM?.aggregate) {
        // Doanh thu, lãi gộp, LNST: cộng qua PowerMetrics để không đếm trùng công ty con đã hợp nhất (POW–NT2, PGV–BTP, REE–VSH).
        const cache = {};
        get = k => { if (!['revenue', 'gross_profit', 'net_income'].includes(k)) return null; const a = cache[k] || (cache[k] = PM.aggregate(syms, k, {strict: false})); info = info || a; return a.values; };
      } else {
        get = k => { const arrs = mem.map(c => c[k]); if (!arrs.every(Array.isArray)) return null; return Array.from({length: NQ}, (_, i) => arrs.every(a => finite(a[i])) ? Math.round(arrs.reduce((s, a) => s + a[i], 0) * 1000) / 1000 : null); };
      }
      lines.push({label: g + ' (' + mem.length + ' DN)', color: groupColor[g], src: {agg: true, get}, members: mem, info: () => info});
    });
    return {lines, picked, skipped};
  }

  function panelData(m) {
    const L = labelsOf(S.freq), [from, to] = range(), idx = [];
    for (let i = from; i <= to; i++) idx.push(i);
    const mode = S.yoy ? yoyMode(m) : 'none';
    const tf = a => !a ? L.map(() => null) : mode === 'none' ? a : yoyT(a, mode, S.freq);
    const {lines, picked, skipped} = linesFor(m);
    lines.forEach(l => { l.v = tf(values(l.src, m, S.freq)); });
    let bench = null;
    if (S.bench !== 'off' && !S.agg) {
      const peers = scopeSyms().map(s => known[s]).map(c => tf(values(compSrc(c), m, S.freq)));
      bench = {med: [], p25: [], p75: [], n: []};
      L.forEach((_, i) => {
        const s = peers.map(a => a[i]).filter(finite).sort((a, b) => a - b);
        bench.n.push(s.length);
        bench.med.push(s.length >= 3 ? r2(quant(s, .5)) : null);
        bench.p25.push(S.bench === 'band' && s.length >= 5 ? r2(quant(s, .25)) : null);
        bench.p75.push(S.bench === 'band' && s.length >= 5 ? r2(quant(s, .75)) : null);
      });
    }
    const pct = m.unit === '%';
    const unitS = mode === 'pp' ? ' điểm %' : mode === 'pct' ? '%' : pct ? '%' : m.unit === 'lần' ? 'x' : m.unit === 'ngày' ? ' ngày' : '';
    const dig = pct || mode !== 'none' ? 1 : m.unit === 'lần' ? 2 : 0;
    const clamp = mode === 'pp' ? [-50, 50] : mode === 'pct' || m.kind === 'growth' ? [-100, 300] : pct ? [-30, 100] : null;
    return {L, idx, lines, picked, skipped: skipped || [], bench, mode, unitS, dig, clamp};
  }

  function unitLine(m, P) {
    const u = P.mode === 'pp' ? 'chênh lệch điểm % so cùng kỳ' : P.mode === 'pct' ? '% thay đổi so cùng kỳ' : m.unit === 'tỷ đ' ? 'tỷ đồng' : m.unit === 'lần' ? 'lần' : m.unit;
    const f = S.freq === 'Q' ? (m.kind === 'ttm' ? 'TTM, theo quý' : 'Quý') : S.freq === 'Y' ? 'Năm' : 'TTM';
    return u + ' · ' + f + ' · ' + P.L[P.idx[0]] + ' → ' + P.L[P.idx[P.idx.length - 1]];
  }

  function metricSelect(cur, onPick) {
    const s = make('select', 'cws-metric');
    s.setAttribute('aria-label', 'Chỉ tiêu của chart');
    TAX.forEach(([g, gl]) => {
      const ms = METRICS.filter(m => m.group === g);
      if (!ms.length) return;
      const og = document.createElement('optgroup'); og.label = gl;
      ms.forEach(m => { const o = make('option', '', m.label); o.value = m.key; if (!has[m.key]) { o.disabled = true; o.textContent += ' (chưa có số)'; } og.append(o); });
      s.append(og);
    });
    // Ô chọn luôn hiện "Đổi chỉ tiêu", tên chỉ tiêu đang xem nằm ở tiêu đề chart (không lặp hai lần).
    const ph0 = make('option', '', 'Đổi chỉ tiêu ▾'); ph0.value = ''; ph0.hidden = true; s.prepend(ph0);
    [...s.querySelectorAll('option')].forEach(o => { if (o.value === cur) o.textContent = '✓ ' + o.textContent; });
    s.value = '';
    s.onchange = () => { if (s.value) onPick(s.value); };
    return s;
  }

  function drawPanel(i, cell) {
    const k = S.panels[i], m = MI[k], single = S.single === i;
    // Giữ nút do share-image.js gắn (.fs-tools, tay kéo), chỉ thay phần của chart.
    [...cell.children].forEach(n => { if (!/(^|\s)fs-/.test(n.className)) n.remove(); });
    cell.classList.toggle('is-single', single);
    cell.dataset.metric = k;
    const ph = make('div', 'cws-ph');
    const title = make('div', 'chart-title cws-ptitle', m.short || m.label);
    const sel = metricSelect(k, v => { S.panels[i] = v; save(); drawPanel(i, cell); });
    const btns = make('div', 'cws-pbtns');
    const big = make('button', 'cws-ibtn cws-wide', single ? 'Thu nhỏ' : 'Mở rộng');
    big.type = 'button'; big.title = single ? 'Về lưới chart' : 'Mở rộng chart này hết chiều ngang (các chart khác tạm ẩn, giữ nguyên bộ lọc)'; big.setAttribute('aria-label', big.title);
    big.onclick = () => { S.single = single ? -1 : i; update(); };
    btns.append(big);
    if (S.panels.length > 1) { const x = make('button', 'cws-ibtn', '×'); x.type = 'button'; x.title = 'Bỏ chart này'; x.setAttribute('aria-label', 'Bỏ chart ' + m.label);
      x.onclick = () => { S.panels.splice(i, 1); S.phide.splice(i, 1); if (S.single >= S.panels.length || S.single === i) S.single = -1; update(); }; btns.append(x); }
    const P = panelData(m);
    // Bật/tắt từng doanh nghiệp trong riêng chart này (11/12/2026): bấm mã ở chú giải để ẩn/hiện, trục co theo các mã còn lại; bấm đúp = chỉ xem mã đó.
    if (!S.phide) S.phide = [];
    const hid = new Set((S.phide[i] || []).filter(x => P.lines.some(l => l.label === x)));
    const shown = P.lines.filter(l => !hid.has(l.label));
    const sub = make('div', 'chart-sub cws-unit', unitLine(m, P));
    ph.append(sub, sel, btns);
    const box = make('div', 'cws-canvas');
    const note = make('div', 'cws-note');
    const srcN = make('div', 'source-note cws-psrc', 'Nguồn: Widata · BCTC hợp nhất quý' + (m.pm ? '; tự tính' : m.kind !== 'flow' ? '; tự tính' : ''));
    // Chú giải gọn: chỉ các đường đang vẽ (để ảnh chia sẻ / phóng to vẫn đọc được), không liệt kê mã đang tắt.
    const leg = make('div', 'cws-legend');
    cell.append(title, ph, leg, box, note, srcN);
    const setHid = arr => { S.phide[i] = arr; save(); drawPanel(i, cell); };
    P.lines.forEach(l => {
      const on = !hid.has(l.label), it = make('button', 'cws-li' + (on ? '' : ' off'));
      it.type = 'button'; it.setAttribute('aria-pressed', String(on));
      it.title = (on ? 'Bấm để ẩn ' : 'Bấm để hiện ') + l.label + ' trong chart này · bấm đúp: chỉ xem ' + l.label;
      const d = make('span', 'cws-dot'); d.style.background = l.color; it.append(d, l.label);
      let t = 0;
      it.onclick = () => { clearTimeout(t); t = setTimeout(() => { const n = new Set(hid); on ? n.add(l.label) : n.delete(l.label); setHid([...n]); }, 220); };
      it.ondblclick = () => { clearTimeout(t); const solo = on && hid.size === P.lines.length - 1; setHid(solo ? [] : P.lines.filter(x => x !== l).map(x => x.label)); };
      leg.append(it);
    });
    if (hid.size) { const r = make('button', 'cws-link cws-li-reset', 'Hiện lại tất cả'); r.type = 'button'; r.onclick = () => setHid([]); leg.append(r); }
    const old = cell._chart; if (old) { old.destroy(); WS.charts = WS.charts.filter(c => c !== old); }
    const vals = [...shown.flatMap(l => P.idx.map(j => l.v[j])), ...(P.bench ? P.idx.flatMap(j => [P.bench.med[j], P.bench.p25[j], P.bench.p75[j]]) : [])].filter(finite);
    const notes = [];
    if (S.yoy && P.mode === 'none') notes.push('So cùng kỳ không áp dụng cho chỉ tiêu này; đang hiện giá trị theo kỳ.');
    if (P.skipped.length) notes.push('Chưa cộng gộp được chỉ tiêu này cho: ' + P.skipped.join(', ') + '.');
    if (!P.picked.length || !P.lines.length || !vals.length) {
      box.append(make('div', 'gap-empty', !P.picked.length ? 'Chưa chọn doanh nghiệp nào. Bấm mã ở thanh trên.' : P.lines.length && !shown.length ? 'Đã ẩn hết doanh nghiệp trong chart này. Bấm mã ở chú giải để hiện lại.' : 'Không có dữ liệu trong khoảng đã chọn.'));
      if (notes.length) note.textContent = notes.join(' ');
      return;
    }
    const fit = S.fit && S.type !== 'bar', sc = scale(vals, P.clamp, fit), clipped = [];
    shown.forEach(l => P.idx.forEach(j => { const v = l.v[j]; if (P.clamp && finite(v) && (v < sc.lo || v > sc.hi)) clipped.push(l.label + ' ' + P.L[j] + ': ' + fmt(v, 1) + P.unitS); }));
    if (clipped.length) notes.push('Ngoài thang (vẽ tại mép): ' + clipped.slice(0, 6).join('; ') + (clipped.length > 6 ? ' và ' + (clipped.length - 6) + ' điểm khác' : '') + '.');
    if (!S.agg) P.lines.filter(l => l.note).forEach(l => notes.push(l.label + ': ' + l.note));
    if (S.agg) P.lines.forEach(l => { if (!l.members) return; const need = m.kind === 'ratio' ? [m.num, m.den] : m.src ? [m.src] : [m.key]; const miss = l.members.filter(c => P.idx.some(j => S.freq === 'Q' && need.some(n => Array.isArray(c[n]) && !finite(c[n][j])))); if (miss.length) notes.push(l.label + ': có kỳ trống do thiếu số của ' + miss.map(c => c.symbol).join(', ') + '.'); });
    if (S.agg) P.lines.forEach(l => { const a = l.info && l.info(); if (!a) return;
      if (a.deduped?.length) notes.push(l.label + ': đã trừ số công ty con hợp nhất ' + a.deduped.map(x => x.child + ' (trong ' + x.parent + ')').join(', ') + ' để không đếm trùng.');
      if (a.associate_warnings?.length) notes.push(l.label + ': lãi liên kết ' + a.associate_warnings.map(x => x.investee + '←' + x.holder).join(', ') + ' có thể tính trùng trong LNST gộp.'); });
    if (notes.length) note.textContent = notes.join(' ');
    if (!window.Chart) { box.append(make('div', 'gap-empty', 'Không tải được thư viện chart.')); return; }
    box.style.height = (single ? 460 : 270) + 'px';
    const cv = document.createElement('canvas');
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', m.label + ' · ' + shown.map(l => l.label).join(', '));
    box.append(cv);
    const clampV = v => finite(v) ? Math.min(Math.max(v, sc.lo), sc.hi) : null;
    const isBar = S.type === 'bar';
    const ds = shown.map(l => ({label: l.label, data: P.idx.map(j => clampV(l.v[j])), raw: P.idx.map(j => l.v[j]), borderColor: l.color,
      backgroundColor: S.type === 'area' ? l.color + '26' : l.color, borderWidth: S.agg ? 2.25 : 1.75, fill: S.type === 'area' ? 'origin' : false,
      pointRadius: P.idx.length > 14 ? 0 : 2, pointHoverRadius: 3.5, tension: 0, spanGaps: false, borderRadius: 2, maxBarThickness: 20}));
    if (P.bench) {
      const grey = dark() ? '#9AA3B2' : '#6B7280', band = dark() ? 'rgba(154,163,178,.16)' : 'rgba(107,114,128,.12)';
      const bds = (lab, arr, extra) => ({type: 'line', label: lab, bench: true, data: P.idx.map(j => clampV(arr[j])), raw: P.idx.map(j => arr[j]), n: P.idx.map(j => P.bench.n[j]),
        borderColor: grey, backgroundColor: band, borderWidth: 1.5, pointRadius: 0, pointHoverRadius: 0, tension: 0, spanGaps: false, fill: false, order: -1, ...extra});
      if (S.bench === 'band') ds.push(bds('P75 nhóm', P.bench.p75, {borderWidth: 0, fill: '+1'}), bds('P25 nhóm', P.bench.p25, {borderWidth: 0}));
      ds.push(bds('Trung vị nhóm', P.bench.med, {borderDash: [5, 4]}));
    }
    const ink = dark() ? '#C6CCD8' : '#4B5563', gridC = dark() ? 'rgba(255,255,255,.07)' : '#EEF0F6';
    const yTick = v => (P.mode !== 'none' && v > 0 ? '+' : '') + fmt(v, sc.step < 1 ? 1 : 0) + (P.mode === 'pp' ? 'đ' : P.mode === 'pct' || m.unit === '%' ? '%' : m.unit === 'lần' ? 'x' : '');
    const ch = new Chart(cv, {type: isBar ? 'bar' : 'line', data: {labels: P.idx.map(j => P.L[j]), datasets: ds},
      options: {responsive: true, maintainAspectRatio: false, animation: {duration: 200}, interaction: {mode: 'index', intersect: false},
        layout: {padding: {right: single && !isBar ? 46 : 4}},
        scales: {x: {grid: {display: false}, ticks: {color: ink, autoSkipPadding: 10, maxRotation: 0, font: {size: 11}}},
          y: {min: sc.lo, max: sc.hi, grid: {color: gridC}, border: {display: false}, ticks: {color: ink, font: {size: 11}, maxTicksLimit: 6, callback: yTick}, afterFit: s => { s.width = Math.max(s.width, 48); }}},
        plugins: {legend: {display: false}, cwsEnd: {on: single && !isBar},
          tooltip: {backgroundColor: '#1D2678', padding: 9, cornerRadius: 6, boxPadding: 3, itemSort: (a, b) => (b.dataset.bench ? -1e15 : (b.dataset.raw[b.dataIndex] ?? -1e15)) - (a.dataset.bench ? -1e15 : (a.dataset.raw[a.dataIndex] ?? -1e15)),
            filter: x => x.dataset.raw[x.dataIndex] != null,
            callbacks: {title: it => it[0] ? it[0].label + ' · ' + (m.short || m.label) : '',
              label: x => { const r = x.dataset.raw[x.dataIndex]; return x.dataset.label + (x.dataset.bench ? ' (n=' + x.dataset.n[x.dataIndex] + ')' : '') + ': ' + (P.mode !== 'none' && r > 0 ? '+' : '') + fmt(r, P.dig) + P.unitS; }}}}},
      plugins: [syncPlugin, endLabels]});
    cell._chart = ch;
    if (P.bench) { const it = make('span', 'cws-li cws-li-b'); it.append(make('span', 'cws-dash'), S.bench === 'band' ? 'Trung vị nhóm · vùng P25–P75' : 'Trung vị nhóm'); leg.append(it); }
    WS.charts.push(ch);
  }

  function update() {
    const L = labelsOf(S.freq), [from, to] = range();
    scopeSel.value = S.scope;
    benchSel.value = S.bench;
    meta.querySelector('.cws-meta-freq').textContent = FREQ.find(f => f[0] === S.freq)[1] === 'TTM' ? 'TTM' : 'Theo ' + FREQ.find(f => f[0] === S.freq)[1].toLowerCase();
    const press = (w, on) => [...w.querySelectorAll('button')].forEach(b => { const v = on(b.dataset.k); b.classList.toggle('on', v); b.setAttribute('aria-pressed', String(v)); });
    press(hzSeg, k => k === S.hz); press(freqSeg, k => k === S.freq); press(axisSeg, k => (k === 'fit') === S.fit);
    press(yoySeg, k => (k === '1') === S.yoy); press(aggSeg, k => (k === '1') === S.agg); press(typeSeg, k => k === S.type);
    axisSeg.querySelector('[data-k="fit"]').disabled = S.type === 'bar';
    benchSel.disabled = S.agg; benchSel.title = S.agg ? 'Benchmark nhóm tắt khi đang cộng gộp nhóm' : '';
    adv.hidden = !S.adv; advBtn.setAttribute('aria-expanded', String(S.adv)); advBtn.classList.toggle('on', S.adv);
    for (const s of [fromS, toS]) s.replaceChildren(...L.map((q, i) => { const o = make('option', '', q); o.value = String(i); if (S.freq === 'T' && i < 3) o.disabled = true; return o; }));
    fromS.value = String(from); toS.value = String(to);
    // Chip mã: chỉ các mã trong phân ngành đang chọn; màu cố định theo mã ở mọi chart.
    chips.replaceChildren();
    const inScope = scopeSyms();
    const showSyms = [...new Set([...inScope, ...S.selected])];
    base.filter(c => showSyms.includes(c.symbol)).forEach(c => {
      const on = S.selected.includes(c.symbol);
      const b = make('button', 'cws-chip' + (on ? ' on' : ''));
      b.type = 'button'; b.title = c.group + (on ? ' · bấm để ẩn' : ' · bấm để hiện'); b.setAttribute('aria-pressed', String(on));
      const dot = make('span', 'cws-dot'); dot.style.background = S.agg ? groupColor[c.group] : color[c.symbol];
      b.style.setProperty('--c', color[c.symbol]);
      b.append(dot, c.symbol);
      b.onclick = () => { S.selected = on ? S.selected.filter(x => x !== c.symbol) : [...S.selected, c.symbol]; update(); };
      chips.append(b);
    });
    const all = make('button', 'cws-link', 'Chọn tất cả'); all.type = 'button'; all.onclick = () => { S.selected = [...new Set([...S.selected, ...inScope])]; update(); };
    const none = make('button', 'cws-link', 'Bỏ chọn'); none.type = 'button'; none.onclick = () => { S.selected = []; update(); };
    chips.append(make('span', 'cws-sep'), all, none);
    // Lưới / một chart.
    root.classList.toggle('is-single', S.single >= 0);
    backBtn.hidden = S.single < 0;
    addBtn.hidden = S.single >= 0 || S.panels.length >= 8;
    WS.charts.forEach(c => c.destroy()); WS.charts = []; WS.idx = null;
    grid.replaceChildren();
    S.panels.forEach((k, i) => { const cell = make('div', 'card cws-panel'); grid.append(cell); if (S.single >= 0 && S.single !== i) { cell.hidden = true; return; } drawPanel(i, cell); });
    save();
  }
  update();
  if (S.scope !== 'all') setTimeout(syncTable, 0);
  window.addEventListener('fs-theme', () => update());
}
if (typeof window !== 'undefined') window.PowerCompanyWorkspace = {mount};
})();
