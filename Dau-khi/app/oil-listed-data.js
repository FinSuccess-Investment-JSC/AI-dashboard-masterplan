/* Dầu khí · Tài chính ngành › 02 Doanh nghiệp niêm yết (30/11/2026, người dùng: tab chưa đạt — chart chỉ 6 mã, GAS trống biên gộp).
   Dựng lại bộ số cho chart "Xu hướng tài chính theo kỳ" (window.COMPANY_QUARTERLY) và bảng "So sánh tài chính & định giá"
   (window.COMPANY_COMPARISON) từ cùng nguồn với sub-tab 01: window.OIL_FIN (BCTC hợp nhất quý, VNDirect finfo, 12 mã, 6 nhóm
   theo mô hình kinh doanh, 2018Q1 →). Thay thế bộ 6 mã Stock Analysis (data/company-quarterly.js, company-comparison.js)
   chỉ trong trang này; P/E, P/B, vốn hóa vẫn lấy từ window.COMPANY_VALUATION (financial-comparison.js ghi đè theo ngày).
   Phải nạp sau data/oil-financials.js, data/company-*.js và trước app/company-trend.js, app/financial-comparison.js. */
(() => {
'use strict';
const D = window.OIL_FIN;
if (!D || !Array.isArray(D.periods) || !D.data) return;
const fin = v => typeof v === 'number' && Number.isFinite(v);
const P = D.periods;                                              // '2025Q4'
const QL = P.map(p => `Q${p.slice(-1)}/${p.slice(0, 4)}`);        // 'Q4/2025' (định dạng company-quarterly.js)
const GL = Object.fromEntries(D.groups.map(g => [g.id, g.label]));
const r3 = v => fin(v) ? Math.round(v * 1000) / 1000 : null;
const r2 = v => fin(v) ? Math.round(v * 100) / 100 : null;
const pct = (a, b) => fin(a) && fin(b) && b ? a / b * 100 : null;
const avg = (a, b) => fin(a) && fin(b) ? (a + b) / 2 : null;
const at = (t, k, i) => { const x = D.data[t]?.[k]?.[i]; return fin(x) ? x : null; };
// LNST cổ đông công ty mẹ; thiếu thì dùng LNST hợp nhất của kỳ đó.
const np = (t, i) => { const a = at(t, 'npat_parent', i); return fin(a) ? a : at(t, 'npat', i); };
const SRC = {vnd: {name: 'BCTC hợp nhất quý (VNDirect finfo)', url: D.url || 'https://api-finfo.vndirect.com.vn/v4/financial_statements'}};

// 1) Chuỗi quý cho chart xu hướng.
const Q = window.COMPANY_QUARTERLY;
const cos = D.companies.map(c => {
  const t = c.ticker, rev = P.map((_, i) => r3(at(t, 'revenue', i))), gp = P.map((_, i) => r3(at(t, 'gross', i))), ni = P.map((_, i) => r3(np(t, i)));
  return {sector: 'oil', symbol: t, group: GL[c.group] || c.group, note: c.note || null, source: 'vnd', revenue: rev, gross_profit: gp, net_income: ni,
    gross_margin: rev.map((v, i) => r2(pct(gp[i], v))), net_margin: rev.map((v, i) => r2(pct(ni[i], v))), audit: P.map(() => null)};
});
// Trạng thái chart lưu ở localStorage (company-trend.js, khóa company_trend_v2:oil) từng ghi theo bộ 23 quý cũ: chỉ số from/to lệch.
// Lần đầu gặp bộ số này thì đặt lại: 6 mã lớn nhất mỗi khâu, biên gộp, 12 quý gần nhất.
try { const K = 'company_trend_v2:oil', M = K + ':src'; if (localStorage.getItem(M) !== 'vnd') {
  localStorage.setItem(K, JSON.stringify({mode: 'Q', metric: 'gross_margin', type: 'line', fit: false, agg: false, yoy: false,
    selected: ['GAS', 'BSR', 'PLX', 'PVS', 'PVD', 'PVT'].filter(t => D.companies.some(c => c.ticker === t)), hidden: [], from: Math.max(0, P.length - 12), to: P.length - 1}));
  localStorage.setItem(M, 'vnd'); } } catch (e) {}
window.COMPANY_QUARTERLY = {schema: 1, source: D.source || SRC.vnd.name, sources: {...(Q?.sources || {}), ...SRC}, captured_at: (D.built_at || '').slice(0, 10),
  unit: 'tỷ VND', quarters: QL, missing: [], companies: cos};

// 2) Bảng so sánh: năm gần nhất đủ 4 quý + quý gần nhất, cùng định nghĩa với bộ Stock Analysis cũ
//    (ROE, ROA = lợi nhuận / bình quân đầu–cuối kỳ; quý không nhân bốn; tiền không cộng đầu tư ngắn hạn).
const years = [...new Set(P.map(p => p.slice(0, 4)))];
const fullY = years.filter(y => P.filter(p => p.startsWith(y)).length === 4);
const Y = fullY.at(-1), YP = fullY.at(-2) || null, iQ = P.length - 1, iQ1 = iQ - 1, iQ4 = iQ - 4;
const qIdx = y => P.map((p, i) => p.startsWith(y) ? i : -1).filter(i => i >= 0);
const sumY = (t, k, y) => { if (!y) return null; const xs = qIdx(y).map(i => k === 'np' ? np(t, i) : at(t, k, i)); return xs.length === 4 && xs.every(fin) ? xs.reduce((a, b) => a + b, 0) : null; };
const endOf = p => `${p.slice(0, 4)}-${{1: '03-31', 2: '06-30', 3: '09-30', 4: '12-31'}[+p.slice(-1)]}`;
const METHOD = 'BCTC hợp nhất quý (VNDirect finfo). Biên = lợi nhuận / doanh thu thuần; LNST lấy phần cổ đông công ty mẹ. ROE, ROA = lợi nhuận kỳ / bình quân vốn chủ (tổng tài sản) đầu và cuối kỳ; quý không nhân bốn. Doanh thu YoY so cùng kỳ năm trước. Nợ vay, tiền là số cuối kỳ; tiền không cộng đầu tư ngắn hạn.';
const rowOf = c => {
  const t = c.ticker, i4 = qIdx(Y).at(-1), i4p = YP ? qIdx(YP).at(-1) : null;
  const R = sumY(t, 'revenue', Y), G = sumY(t, 'gross', Y), N = sumY(t, 'np', Y), RP = sumY(t, 'revenue', YP);
  const year = {end: `${Y}-12-31`, label: `FY ${Y}`, values: {
    gross_margin: r2(pct(G, R)), net_margin: r2(pct(N, R)), roe: r2(pct(N, avg(fin(i4p) ? at(t, 'equity', i4p) : null, at(t, 'equity', i4)))),
    short_debt: r3(at(t, 'st_debt', i4)), long_debt: r3(at(t, 'lt_debt', i4)), cash: r3(at(t, 'cash', i4)), revenue: r3(R), revenue_growth: r2(pct(fin(R) && fin(RP) ? R - RP : null, RP)),
    net_income: r3(N), equity: r3(at(t, 'equity', i4)), roa: r2(pct(N, avg(fin(i4p) ? at(t, 'total_assets', i4p) : null, at(t, 'total_assets', i4)))), cir: null}, source_urls: [], method: METHOD};
  const Rq = at(t, 'revenue', iQ), Gq = at(t, 'gross', iQ), Nq = np(t, iQ), Rq4 = iQ4 >= 0 ? at(t, 'revenue', iQ4) : null;
  const quarter = {end: endOf(P[iQ]), label: `Q${P[iQ].slice(-1)} ${P[iQ].slice(0, 4)}`, values: {
    gross_margin: r2(pct(Gq, Rq)), net_margin: r2(pct(Nq, Rq)), roe: r2(pct(Nq, avg(at(t, 'equity', iQ1), at(t, 'equity', iQ)))),
    short_debt: r3(at(t, 'st_debt', iQ)), long_debt: r3(at(t, 'lt_debt', iQ)), cash: r3(at(t, 'cash', iQ)), revenue: r3(Rq), revenue_growth: r2(pct(fin(Rq) && fin(Rq4) ? Rq - Rq4 : null, Rq4)),
    net_income: r3(Nq), equity: r3(at(t, 'equity', iQ)), roa: r2(pct(Nq, avg(at(t, 'total_assets', iQ1), at(t, 'total_assets', iQ)))), cir: null}, source_urls: [], method: METHOD};
  return {sector: 'oil', symbol: t, exchange: null, group: GL[c.group] || c.group, year, quarter, errors: [], source: 'vnd'};
};
const C = window.COMPANY_COMPARISON;
if (Y) window.COMPANY_COMPARISON = {...(C || {schema: 1}), checked_at: D.built_at || C?.checked_at, oil_source: SRC.vnd,
  companies: [...((C?.companies) || []).filter(r => r.sector !== 'oil'), ...D.companies.map(rowOf)]};
})();
