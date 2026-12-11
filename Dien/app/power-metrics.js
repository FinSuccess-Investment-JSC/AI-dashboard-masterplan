/* PowerMetrics: bộ chỉ tiêu so sánh doanh nghiệp ngành Điện (gắn vào Dien/app/power-company-workspace.js, 11/12/2026).
   Phụ thuộc: window.COMPANY_QUARTERLY, window.POWER_FIN, window.IndustryFin (Dien/app/industry-fin.js);
   tùy chọn window.VALUATION_DAILY (data/valuation-daily/power.js) cho nhóm E.
   Lưới kỳ = COMPANY_QUARTERLY.quarters ('Q1/2021'…). Thiếu số = null (không bao giờ 0). Hệ số có mẫu số <= 0 = null, cờ nm().
   Mặc định opts.strict=true: loại các ô LCTT/khấu hao nghi sai (xem quality()); strict:false = đúng logic cũ của company-trend.js. */
(() => {
'use strict';
const fin = v => typeof v === 'number' && Number.isFinite(v);
const r2 = v => fin(v) ? Math.round(v * 100) / 100 : null;
const r3 = v => fin(v) ? Math.round(v * 1000) / 1000 : null;
const sum = a => a.reduce((x, y) => x + y, 0);
const qlabel = p => `Q${p.slice(-1)}/${p.slice(0, 4)}`;           // 2021Q3 -> Q3/2021
const plabel = q => `${q.slice(3)}Q${q[1]}`;                       // Q3/2021 -> 2021Q3
function quantile(arr, q) { const a = arr.filter(fin).sort((x, y) => x - y); if (!a.length) return null; const i = (a.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); }

/* ---- Danh mục chỉ tiêu ---- */
// F = dòng/số dư lấy từ IndustryFin.series; R = hệ số num/den qua IndustryFin.ratio; G = tăng trưởng cùng kỳ; V = định giá
const DEFS = [
  // A. Kết quả kinh doanh
  {key:'revenue', label:'Doanh thu thuần', unit:'tỷ đ', group:'A', kind:'flow', yoyMode:'pct', aggregable:true, F:{m:'revenue', mode:'q'}, base:'revenue'},
  {key:'gross_profit', label:'Lãi gộp', unit:'tỷ đ', group:'A', kind:'flow', yoyMode:'pct', aggregable:true, F:{m:'gross', mode:'q'}, base:'gross_profit'},
  {key:'ebitda', label:'EBITDA (lãi gộp − CPBH − CPQLDN + khấu hao)', unit:'tỷ đ', group:'A', kind:'flow', yoyMode:'pct', aggregable:true, F:{m:'ebitda', mode:'q'}},
  {key:'net_income', label:'LNST cổ đông công ty mẹ', unit:'tỷ đ', group:'A', kind:'flow', yoyMode:'pct', aggregable:true, F:{m:'npat_parent', mode:'q'}, base:'net_income'},
  {key:'revenue_yoy', label:'Tăng trưởng doanh thu so cùng kỳ', unit:'%', group:'A', kind:'ratio', yoyMode:'none', aggregable:true, G:'revenue'},
  {key:'net_income_yoy', label:'Tăng trưởng LNST so cùng kỳ', unit:'%', group:'A', kind:'ratio', yoyMode:'none', aggregable:true, G:'net_income'},
  {key:'revenue_ttm', label:'Doanh thu TTM', unit:'tỷ đ', group:'A', kind:'flow', yoyMode:'pct', aggregable:true, F:{m:'revenue', mode:'ttm'}},
  {key:'net_income_ttm', label:'LNST cổ đông mẹ TTM', unit:'tỷ đ', group:'A', kind:'flow', yoyMode:'pct', aggregable:true, F:{m:'npat_parent', mode:'ttm'}},
  // B. Khả năng sinh lời
  {key:'gross_margin', label:'Biên gộp', unit:'%', group:'B', kind:'ratio', yoyMode:'pp', aggregable:true, R:{num:{m:'gross'}, den:{m:'revenue'}, mode:'q', scale:100}, base:'gross_margin'},
  {key:'ebitdam', label:'Biên EBITDA (TTM)', unit:'%', group:'B', kind:'ratio', yoyMode:'pp', aggregable:true, R:{num:{m:'ebitda'}, den:{m:'revenue'}, mode:'ttm', scale:100}},
  {key:'net_margin', label:'Biên ròng', unit:'%', group:'B', kind:'ratio', yoyMode:'pp', aggregable:true, R:{num:{m:'npat_parent'}, den:{m:'revenue'}, mode:'q', scale:100}, base:'net_margin'},
  {key:'roe', label:'ROE (TTM, VCSH bình quân)', unit:'%', group:'B', kind:'ratio', yoyMode:'pp', aggregable:true, R:{num:{m:'npat'}, den:{m:'equity', avg:true}, mode:'ttm', scale:100}},
  {key:'roa', label:'ROA (TTM, tổng tài sản bình quân)', unit:'%', group:'B', kind:'ratio', yoyMode:'pp', aggregable:true, R:{num:{m:'npat'}, den:{m:'total_assets', avg:true}, mode:'ttm', scale:100}},
  // C. Sức khỏe tài chính
  {key:'debt', label:'Tổng nợ vay', unit:'tỷ đ', group:'C', kind:'stock', yoyMode:'pct', aggregable:true, F:{m:'debt', mode:'q'}},
  {key:'net_debt', label:'Nợ vay ròng', unit:'tỷ đ', group:'C', kind:'stock', yoyMode:'pct', aggregable:true, F:{m:'net_debt', mode:'q'}},
  {key:'ndebitda', label:'Nợ vay ròng/EBITDA', unit:'lần', group:'C', kind:'ratio', yoyMode:'none', aggregable:true, R:{num:{m:'net_debt'}, den:{m:'ebitda'}, mode:'ttm', scale:1}},
  {key:'de', label:'Nợ vay/VCSH', unit:'lần', group:'C', kind:'ratio', yoyMode:'none', aggregable:true, R:{num:{m:'debt'}, den:{m:'equity'}, mode:'q', scale:1}},
  {key:'icr', label:'Khả năng trả lãi (EBIT TTM / lãi vay TTM)', unit:'lần', group:'C', kind:'ratio', yoyMode:'none', aggregable:true, R:{num:{m:'ebit'}, den:{m:'interest'}, mode:'ttm', scale:1, posDen:true}},
  {key:'interest', label:'Chi phí lãi vay (quý)', unit:'tỷ đ', group:'C', kind:'flow', yoyMode:'pct', aggregable:true, F:{m:'interest', mode:'q'}},
  {key:'cfo', label:'Dòng tiền kinh doanh CFO (quý)', unit:'tỷ đ', group:'C', kind:'flow', yoyMode:'none', aggregable:true, F:{m:'cfo', mode:'q'}},
  {key:'cfo_ttm', label:'CFO TTM', unit:'tỷ đ', group:'C', kind:'flow', yoyMode:'none', aggregable:true, F:{m:'cfo', mode:'ttm'}},
  {key:'capex', label:'CAPEX tiền mặt (quý)', unit:'tỷ đ', group:'C', kind:'flow', yoyMode:'pct', aggregable:true, F:{m:'capex', mode:'q'}},
  {key:'fcf', label:'FCF giản lược = CFO − CAPEX (quý)', unit:'tỷ đ', group:'C', kind:'flow', yoyMode:'none', aggregable:true, F:{m:'fcf', mode:'q'}},
  {key:'fcf_ttm', label:'FCF giản lược TTM', unit:'tỷ đ', group:'C', kind:'flow', yoyMode:'none', aggregable:true, F:{m:'fcf', mode:'ttm'}},
  // D. Cơ cấu lợi nhuận
  {key:'assocpbt', label:'Lãi liên kết/LNTT (TTM)', unit:'%', group:'D', kind:'ratio', yoyMode:'pp', aggregable:true, R:{num:{m:'assoc'}, den:{m:'pbt'}, mode:'ttm', scale:100}},
  {key:'op_profit', label:'LN thuần từ hoạt động kinh doanh', unit:'tỷ đ', group:'D', kind:'flow', yoyMode:'none', aggregable:true, F:{m:'op_profit', mode:'q'}},
  {key:'assoc', label:'Lãi/lỗ công ty liên kết', unit:'tỷ đ', group:'D', kind:'flow', yoyMode:'none', aggregable:true, F:{m:'assoc', mode:'q'}},
  {key:'fin_income', label:'Doanh thu hoạt động tài chính', unit:'tỷ đ', group:'D', kind:'flow', yoyMode:'pct', aggregable:true, F:{m:'fin_income', mode:'q'}},
  // E. Định giá (điểm quan sát tại ngày BCTC quý đã chắc chắn công bố; xem spec.md)
  {key:'pe', label:'P/E (VNDirect, tại ngày công bố BCTC quý)', unit:'lần', group:'E', kind:'ratio', yoyMode:'pct', aggregable:false, V:'pe'},
  {key:'pb', label:'P/B (VNDirect, tại ngày công bố BCTC quý)', unit:'lần', group:'E', kind:'ratio', yoyMode:'pct', aggregable:false, V:'pb'},
  {key:'ev_ebitda', label:'EV/EBITDA (ước tính: vốn hóa suy từ P/B × VCSH mẹ)', unit:'lần', group:'E', kind:'ratio', yoyMode:'pct', aggregable:false, V:'ev_ebitda'},
  {key:'pe_pct', label:'Phân vị P/E so 5 năm trước đó (PIT)', unit:'%', group:'E', kind:'ratio', yoyMode:'pp', aggregable:false, V:'pe_pct'},
  {key:'pb_pct', label:'Phân vị P/B so 5 năm trước đó (PIT)', unit:'%', group:'E', kind:'ratio', yoyMode:'pp', aggregable:false, V:'pb_pct'}
];
const DEF = Object.fromEntries(DEFS.map(d => [d.key, d]));
const UNAVAILABLE = {
  roic: 'Không nhất quán: vốn đầu tư (VCSH + nợ vay − tiền) gồm khoản đầu tư vào công ty liên kết, XDCB dở dang và nhiều DN có miễn giảm thuế; EBIT hoạt động không gồm lãi liên kết; thuế suất hiệu dụng thất thường',
  dividend_yield: 'Không có chuỗi cổ tức/cp (DPS, ngày GDKHQ) trong dữ liệu; "cổ tức đã trả" trong LCTT gồm trả cho cổ đông thiểu số của công ty con, lệch kỳ chi trả, không chia được cho vốn hóa lịch sử',
  ev_ebitda_exact: 'Không có vốn hóa theo ngày cho từng mã trước 06/10/2026 (company-valuation.history chỉ 45 phiên, DTK/PGV 11 phiên); ev_ebitda dùng vốn hóa suy từ P/B x VCSH mẹ nên chỉ là ước tính',
  tang_truong_ebitda: 'Chưa liệt kê trong yêu cầu; dùng ebitda + chế độ so cùng kỳ (yoyMode pct)'
};

/* ---- Dữ liệu và engine ---- */
function ctx() {
  const CQ = window.COMPANY_QUARTERLY, D = window.POWER_FIN, IF = window.IndustryFin;
  if (!CQ || !D || !IF) throw new Error('PowerMetrics: thiếu COMPANY_QUARTERLY / POWER_FIN / IndustryFin');
  if (ctx.c && ctx.c.CQ === CQ && ctx.c.D === D) return ctx.c;
  const Q = CQ.quarters, P = D.periods, pl = P.map(qlabel);
  const map = Q.map(q => pl.indexOf(q));                       // chỉ số kỳ POWER_FIN ứng với từng kỳ CQ
  const c = {CQ, D, IF, Q, P, map, cq: Object.fromEntries(CQ.companies.filter(x => x.sector === 'power').map(x => [x.symbol, x])), E: {}, qual: null, cache: {}};
  c.qual = buildQuality(D);
  return (ctx.c = c);
}
// Ô nghi sai trong số quý LCTT/khấu hao: tổng 4 quý lệch số năm > 5%, hoặc khấu hao = 0 (DN điện luôn có khấu hao).
function buildQuality(D) {
  const out = {}, items = ['da', 'cfo', 'capex'];
  Object.keys(D.data).forEach(t => {
    const bad = {}; items.forEach(m => bad[m] = new Set());
    const issues = [];
    items.forEach(m => {
      const s = D.data[t][m] || []; if (!s.length) return;
      D.years.forEach((y, yi) => {
        const idx = [1, 2, 3, 4].map(k => D.periods.indexOf(`${y}Q${k}`)); if (idx.some(i => i < 0)) return;
        const v = idx.map(i => s[i]), a = D.cf_annual?.[t]?.[m]?.[yi];
        if (v.every(fin) && fin(a) && Math.abs(sum(v) - a) > Math.max(1, Math.abs(a) * 0.05)) { idx.forEach(i => bad[m].add(i)); issues.push({item: m, year: y, reason: `tổng 4 quý ${r2(sum(v))} lệch số năm ${r2(a)} > 5%`}); }
      });
      if (m === 'da') s.forEach((v, i) => { if (v === 0) bad.da.add(i); });
    });
    const zero = [...bad.da].filter(i => D.data[t].da[i] === 0).map(i => D.periods[i]);
    if (zero.length) issues.push({item: 'da', year: '', reason: `khấu hao = 0 tại ${zero.length} quý (${zero[0]}…${zero[zero.length - 1]}) coi là chưa báo cáo`});
    out[t] = {bad, issues};
  });
  return out;
}
function engine(strict) {
  const c = ctx(), k = strict ? 'S' : 'L';
  if (c.E[k]) return c.E[k];
  let D = c.D;
  if (strict) {
    const data = {};
    Object.keys(c.D.data).forEach(t => { data[t] = {...c.D.data[t]}; Object.entries(c.qual[t].bad).forEach(([m, set]) => { if (set.size && data[t][m]) data[t][m] = data[t][m].map((v, i) => set.has(i) ? null : v); }); });
    D = {...c.D, data};
  }
  return (c.E[k] = c.IF.create(D));
}
const align = (c, arr, rnd) => c.map.map(i => i >= 0 && arr ? rnd(arr[i]) : null);

/* ---- Định giá: điểm quan sát PIT ---- */
const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
function pubDate(q) { const y = +q.slice(3), k = +q[1], end = [`${y}-03-31`, `${y}-06-30`, `${y}-09-30`, `${y}-12-31`][k - 1]; return addDays(end, k === 4 ? 90 : 45); }
function valuation(sym, strict) {
  const c = ctx(), VD = window.VALUATION_DAILY, n = c.Q.length, nulls = () => Array(n).fill(null);
  const res = {pe: nulls(), pb: nulls(), ev_ebitda: nulls(), pe_pct: nulls(), pb_pct: nulls(), nm: {pe: Array(n).fill(false), pb: Array(n).fill(false), ev_ebitda: Array(n).fill(false)}, date: nulls()};
  const tk = VD?.tickers?.[sym]; if (!tk) return res;
  const E = engine(strict), D = c.D, dates = VD.dates, last = dates[dates.length - 1];
  const eq = E.series(sym, 'equity', 'q', false, [sym]), nci = E.series(sym, 'nci', 'q', false, [sym]), nd = E.series(sym, 'net_debt', 'q', false, [sym]), eb = E.series(sym, 'ebitda', 'ttm', false, [sym]);
  const pct = (arr, di, v) => { const lo = addDays(dates[di], -1826); const a = []; for (let j = di - 1; j >= 0 && dates[j] >= lo; j--) if (fin(arr[j]) && arr[j] > 0) a.push(arr[j]); if (a.length < 750) return null; let lt = 0, eqc = 0; a.forEach(x => { if (x < v) lt++; else if (x === v) eqc++; }); return (lt + eqc / 2) / a.length * 100; };
  c.Q.forEach((q, qi) => {
    const pd = pubDate(q); if (pd > last) return;
    let di = dates.findIndex(d => d >= pd); if (di < 0) return;
    const pe = tk.pe[di], pb = tk.pb[di], i = c.map[qi]; res.date[qi] = dates[di];
    if (fin(pe) && pe > 0) { res.pe[qi] = r2(pe); res.pe_pct[qi] = r2(pct(tk.pe, di, pe)); } else res.nm.pe[qi] = true;
    if (fin(pb) && pb > 0) { res.pb[qi] = r2(pb); res.pb_pct[qi] = r2(pct(tk.pb, di, pb)); } else res.nm.pb[qi] = true;
    if (i >= 0 && fin(pb) && pb > 0 && fin(eq[i]) && fin(nci[i]) && fin(nd[i]) && fin(eb[i])) {
      const mcap = pb * (eq[i] - nci[i]), ev = mcap + nd[i] + nci[i];
      if (eb[i] > 0 && ev > 0) res.ev_ebitda[qi] = r2(ev / eb[i]); else res.nm.ev_ebitda[qi] = true;
    }
  });
  return res;
}

/* ---- Chuỗi theo mã ---- */
function compute(sym, strict) {
  const c = ctx(), E = engine(strict), n = c.Q.length, out = {}, nm = {}, inD = c.D.companies.some(x => x.ticker === sym), base = c.cq[sym];
  const empty = () => Array(n).fill(null);
  const fseries = (m, mode) => E.series(sym, m, mode, false, [sym]);
  DEFS.forEach(d => {
    nm[d.key] = Array(n).fill(false);
    if (d.V) return;
    if (!inD) { out[d.key] = empty(); return; }
    if (d.F) { out[d.key] = align(c, fseries(d.F.m, d.F.mode), r3); }
    else if (d.R) {
      const r = d.R, opts = r.posDen === undefined ? {} : {posDen: r.posDen};
      const each = E.ratio({m: r.num.m, avg: r.num.avg}, {m: r.den.m, avg: r.den.avg}, [sym], r.mode, r.scale, opts).each[sym] || [];
      out[d.key] = align(c, each, r2);
      const pd = opts.posDen ?? ['equity', 'ebitda'].includes(r.den.m), a = E.per(r.num.m, [sym], r.mode, r.num.avg)[sym], b = E.per(r.den.m, [sym], r.mode, r.den.avg)[sym];
      if (pd) nm[d.key] = c.map.map(i => i >= 0 && fin(a[i]) && fin(b[i]) && b[i] <= 0);
    } else if (d.G) {
      const m = {revenue: 'revenue', net_income: 'npat_parent'}[d.G], s = fseries(m, 'q');
      const g = s.map((v, i) => i >= 4 && fin(v) && fin(s[i - 4]) && s[i - 4] > 0 ? (v / s[i - 4] - 1) * 100 : null);
      out[d.key] = align(c, g, r2);
      nm[d.key] = c.map.map(i => i >= 4 && fin(s[i]) && fin(s[i - 4]) && s[i - 4] <= 0);
    }
  });
  // Hệ số gốc của trang (company-trend.js) lấy thẳng từ COMPANY_QUARTERLY để khớp từng con số
  if (base) DEFS.forEach(d => { if (d.base && Array.isArray(base[d.base])) out[d.key] = base[d.base].map(v => fin(v) ? v : null); });
  if (inD || base) { const v = valuation(sym, strict); ['pe', 'pb', 'ev_ebitda', 'pe_pct', 'pb_pct'].forEach(k => out[k] = v[k]); ['pe', 'pb', 'ev_ebitda'].forEach(k => nm[k] = v.nm[k]); out.__valuation_date = v.date; }
  else DEFS.filter(d => d.V).forEach(d => { out[d.key] = empty(); });
  return {out, nm};
}
const store = (sym, strict) => { const c = ctx(), k = sym + (strict ? '|S' : '|L'); return c.cache[k] ||= compute(sym, strict); };

/* ---- Benchmark / tổng hợp ---- */
function benchmark(seriesBySymbol, symbols, metricKey) {
  const n = Math.max(0, ...symbols.map(s => seriesBySymbol[s]?.[metricKey]?.length || 0));
  const med = [], p25 = [], p75 = [], cnt = [];
  for (let i = 0; i < n; i++) {
    const v = symbols.map(s => seriesBySymbol[s]?.[metricKey]?.[i]).filter(fin);
    cnt.push(v.length); med.push(v.length ? quantile(v, .5) : null);
    p25.push(v.length >= 5 ? quantile(v, .25) : null); p75.push(v.length >= 5 ? quantile(v, .75) : null);
  }
  return {median: med, p25, p75, n: cnt};
}
function overlaps() {
  const D = ctx().D;
  return {
    consolidated: (D.consolidation || []).map(x => ({parent: x.parent, child: x.child, ownership: x.ownership, since: x.since, handling: 'aggregate trừ số công ty con khỏi công ty mẹ từ kỳ since khi cả hai cùng được chọn'})),
    associates: (D.associates || []).map(x => ({holder: x.parent, investee: x.child, ownership: x.ownership, handling: 'chỉ cảnh báo: lãi liên kết nằm trong LNST bên nắm giữ, không tách được chính xác theo kỳ; LNST/LNTT/ROE gộp có thể tính trùng phần lãi liên kết'}))
  };
}
function aggregate(symbols, metricKey, opts = {}) {
  const c = ctx(), d = DEF[metricKey], strict = opts.strict !== false; if (!d) throw new Error('metric lạ: ' + metricKey);
  const E = engine(strict), n = c.Q.length, sel = [...new Set(symbols)].filter(s => c.D.companies.some(x => x.ticker === s));
  const ov = overlaps(), set = new Set(sel);
  const active = ov.consolidated.filter(x => set.has(x.parent) && set.has(x.child));
  const warn = ov.associates.filter(x => set.has(x.holder) && set.has(x.investee));
  const res = {key: metricKey, labels: c.Q, values: Array(n).fill(null), cov: Array(n).fill(0), members: sel, deduped: active, associate_warnings: warn, n: sel.length};
  if (!d.aggregable || !sel.length) { res.note = 'Chỉ tiêu không cộng gộp được'; return res; }
  const al = (arr, rnd) => align(c, arr, rnd);
  const full = (vals, cov, rnd) => { res.values = al(vals.map((v, i) => cov[i] === sel.length ? v : null), rnd); res.cov = al(cov, x => x ?? 0); };
  if (d.F) { const t = E.total(d.F.m, sel, d.F.mode); full(t.values, t.cov, r3); }
  else if (d.R) { const r = d.R, x = E.ratio({m: r.num.m, avg: r.num.avg}, {m: r.den.m, avg: r.den.avg}, sel, r.mode, r.scale, r.posDen === undefined ? {} : {posDen: r.posDen}); full(x.values, x.cov, r2); }
  else if (d.G) {
    const m = {revenue: 'revenue', net_income: 'npat_parent'}[d.G], t = E.total(m, sel, 'q'), g = t.values.map((v, i) => i >= 4 && t.cov[i] === sel.length && t.cov[i - 4] === sel.length && fin(v) && fin(t.values[i - 4]) && t.values[i - 4] > 0 ? (v / t.values[i - 4] - 1) * 100 : null);
    res.values = al(g, r2); res.cov = al(t.cov, x => x ?? 0);
  }
  return res;
}

window.PowerMetrics = {
  list: () => DEFS.map(({key, label, unit, group, kind, yoyMode, aggregable}) => ({key, label, unit, group, kind, yoyMode, aggregable})),
  unavailable: () => ({...UNAVAILABLE}),
  quarters: () => ctx().Q.slice(),
  symbols: () => { const c = ctx(); return [...new Set([...Object.keys(c.cq), ...c.D.companies.map(x => x.ticker)])]; },
  series: (symbol, opts = {}) => { const o = store(symbol, opts.strict !== false).out; return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.slice()])); },
  nm: (symbol, opts = {}) => store(symbol, opts.strict !== false).nm,
  quality: symbol => ctx().qual[symbol]?.issues || [],
  benchmark, aggregate, overlaps,
  _quantile: quantile
};
})();
