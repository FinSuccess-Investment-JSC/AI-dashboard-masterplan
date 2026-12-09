// Formula audit tests (data-platform/quality/FORMULA_AUDIT.md / .csv).
// Run: node tests/platform/formula_audit.test.cjs
// Loads the REAL module code (whole file, or one function cut out of its IIFE by brace matching) and checks
// normal / missing-comparison-period / zero-denominator / edge cases. Confirmed bugs live in KNOWN_BUGS: they print
// their status instead of asserting, so the suite stays green while the bug stays visible. When a bug is fixed the
// entry prints "FIXED" — then move it into the asserted tests and update the audit CSV.
'use strict';
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('PASS', name); };
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

// Cut `startRe ... {balanced}` out of a source file (functions living inside an IIFE that are not exported).
function extract(src, startRe) {
  const m = startRe.exec(src); if (!m) throw new Error('not found: ' + startRe);
  let i = src.indexOf('{', m.index + m[0].length - 1), d = 0, j = i;
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } }
  return src.slice(m.index, j + 1);
}

// Minimal browser globals so the IIFE modules can be evaluated in Node without running their DOM code.
global.window = globalThis;
global.document = {currentScript: null, readyState: 'loading', querySelectorAll: () => [], querySelector: () => null, getElementById: () => ({}), addEventListener() {}, createElement: () => ({}), head: {append() {}}};
globalThis.addEventListener = () => {};

function loadIndustryFin(rel) { delete globalThis.IndustryFin; eval(read(rel)); return globalThis.IndustryFin; }
const IF_BASE = loadIndustryFin('Ban-le/app/industry-fin.js');      // 25 identical copies
const IF_HK = loadIndustryFin('Hang-khong/app/industry-fin.js');    // diverged copy (posDen option)
globalThis.IndustryFin = IF_BASE;

const KNOWN_BUGS = [];
const known = (id, where, desc, run) => KNOWN_BUGS.push({id, where, desc, run});

/* ------------------------------------------------------------------ data-math.js (assets + 22 identical copies) */
const M = require(path.join(ROOT, 'assets/data-math.js'));
test('data-math: monthly mean / last, non-finite rows skipped', () => {
  const rows = [{date: '2026-01-02', value: 1}, {date: '2026-01-30', value: 3}, {date: '2026-01-15', value: null}, {date: '2026-02-01', value: 5}];
  assert.deepEqual(M.aggregate(rows).map(r => r.value), [2, 5]);
  assert.deepEqual(M.aggregate(rows, 'value', 'month', 'last').map(r => r.value), [3, 5]);
  assert.deepEqual(M.aggregate([]), []);
});
test('data-math: 7-day rolling mean is null when any calendar day is missing (no shrinking window)', () => {
  const rows = Array.from({length: 8}, (_, i) => ({date: `2026-03-0${i + 1}`, value: i})).filter(r => r.date !== '2026-03-04');
  assert.equal(M.rolling(rows).at(-1).average, null);
});
test('data-math: join keeps only dates where every series is finite; signal() missing on NaN', () => {
  assert.deepEqual(M.join([[{date: 'a', value: 1}, {date: 'b', value: 2}], [{date: 'b', value: 0}]]), [{date: 'b', values: [2, 0]}]);
  assert.equal(M.signal(NaN, 1, 2), 'missing'); assert.equal(M.signal(Infinity, 1, 2), 'missing');
});
test('data-math RISK: periodClose returns null for a week whose LAST row is null even if an earlier close exists', () => {
  const r = M.periodClose([{date: '2026-01-05', value: 3}, {date: '2026-01-06', value: null}], 'week');
  assert.equal(r[0].value, null); // documented behaviour ("null observations remain gaps"), flagged RISK, not BUG
});

/* ------------------------------------------------------------------ industry-fin.js */
const P8 = ['2024Q1', '2024Q2', '2024Q3', '2024Q4', '2025Q1', '2025Q2', '2025Q3', '2025Q4'];
const D = {
  periods: P8, years: ['2024', '2025'], groups: [{id: 'g', label: 'G'}],
  companies: ['A', 'GAP', 'ZERO', 'NEGB', 'NEGEQ', 'EBN'].map(t => ({ticker: t, group: 'g', name: t})),
  items: [{id: 'npat', kind: 'flow'}, {id: 'revenue', kind: 'flow'}, {id: 'gross', kind: 'flow'}, {id: 'equity', kind: 'stock'}],
  data: {
    A: {npat: [10, 10, 10, 10, 12, 12, 12, 12], revenue: [100, 100, 100, 100, 120, 120, 120, 120], gross: [20, 20, 20, 20, 30, 30, 30, 30], equity: [100, 100, 100, 100, 140, 140, 140, 140]},
    GAP: {npat: [5, null, 5, 5, 6, 6, 6, 6], equity: [50, 50, 50, 50, 50, 50, 50, 50]},
    ZERO: {npat: [0, 0, 0, 0, 5, 5, 5, 5], equity: [0, 0, 0, 0, 0, 0, 0, 0]},
    NEGB: {npat: [-10, -10, -10, -10, 5, 5, 5, 5]},
    NEGEQ: {npat: [-10, -10, -10, -10, -10, -10, -10, -10], equity: [-200, -200, -200, -200, -200, -200, -200, -200], revenue: [50, 50, 50, 50, 50, 50, 50, 50], gross: [5, 5, 5, 5, 5, 5, 5, 5]},
    EBN: {gross: [1, 1, 1, 1, 1, 1, 1, 1], selling: [2, 2, 2, 2, 2, 2, 2, 2], admin: [1, 1, 1, 1, 1, 1, 1, 1], da: [1, 1, 1, 1, 1, 1, 1, 1],
      st_debt: [50, 50, 50, 50, 50, 50, 50, 50], lt_debt: [50, 50, 50, 50, 50, 50, 50, 50], cash: [10, 10, 10, 10, 10, 10, 10, 10], st_invest: [10, 10, 10, 10, 10, 10, 10, 10], revenue: [10, 10, 10, 10, 10, 10, 10, 10]}
  }
};
const E = IF_BASE.create(D), EHK = IF_HK.create(D);
test('industry-fin TTM: sum of 4 consecutive quarters, null before 4 quarters and when one quarter is missing', () => {
  const t = E.total('npat', ['A'], 'ttm').values;
  assert.equal(t[2], null); assert.equal(t[3], 40); assert.equal(t[7], 48);
  const g = E.total('npat', ['GAP'], 'ttm').values;
  assert.equal(g[3], null); assert.equal(g[4], null); assert.equal(g[5], 22); // window Q3/24..Q2/25 no longer contains the gap
});
test('industry-fin YoY (growth, q): same quarter one year earlier; null when comparison period missing / zero / negative', () => {
  const a = E.growth('npat', ['A'], 'q').values;
  assert.equal(a[3], null); close(a[4], 20);
  assert.equal(E.growth('npat', ['GAP'], 'q').values[5], null);   // base 2024Q2 missing -> null, no fallback to 2024Q1
  assert.equal(E.growth('npat', ['ZERO'], 'q').values[4], null);  // base 0
  assert.equal(E.growth('npat', ['NEGB'], 'q').values[4], null);  // base negative
  close(E.growth('npat', ['A'], 'y').values[1], 20);              // annual = sum of 4 quarters
});
test('industry-fin ratio: zero denominator -> null (aggregate and per company)', () => {
  const r = E.ratio({m: 'npat'}, {m: 'equity'}, ['ZERO'], 'q', 100);
  assert.equal(r.values[4], null); assert.equal(r.each.ZERO[4], null);
});
test('industry-fin ratio: aggregate = sum(num)/sum(den) on the same companies (not average of ratios)', () => {
  const r = E.ratio({m: 'npat'}, {m: 'equity'}, ['A', 'GAP'], 'q', 100);
  close(r.values[1], 10 / 100 * 100);           // GAP has no npat in 2024Q2 -> excluded from both sides
  close(r.values[0], (10 + 5) / (100 + 50) * 100);
});
test('industry-fin: average balance for TTM = (end + same quarter last year)/2; annual flow needs 4 quarters; annual stock = Q4', () => {
  assert.equal(E.total('equity', ['A'], 'ttm', {avg: true}).values[7], 120);
  assert.equal(E.total('equity', ['A'], 'ttm', {avg: true}).values[3], null);
  assert.deepEqual(E.total('npat', ['GAP'], 'y').values, [null, 24]);
  assert.deepEqual(E.total('equity', ['A'], 'y').values, [100, 140]);
});
test('industry-fin DIVERGED_COPY Hang-khong: posDen=true -> null on negative denominator; default identical to base', () => {
  assert.equal(EHK.ratio({m: 'npat'}, {m: 'equity', avg: true}, ['NEGEQ'], 'ttm', 100, {posDen: true}).each.NEGEQ[7], null);
  assert.equal(EHK.ratio({m: 'npat'}, {m: 'equity', avg: true}, ['NEGEQ'], 'ttm', 100).each.NEGEQ[7], E.ratio({m: 'npat'}, {m: 'equity', avg: true}, ['NEGEQ'], 'ttm', 100).each.NEGEQ[7]);
});
known('F-IF-03', 'Ban-le/app/industry-fin.js:94-95 (25 copies)', 'ratio() divides by a NEGATIVE denominator: loss + negative equity -> positive ROE',
  () => ({observed: E.ratio({m: 'npat'}, {m: 'equity', avg: true}, ['NEGEQ'], 'ttm', 100).each.NEGEQ[7], expected: null}));

/* ------------------------------------------------------------------ peer-valuation.js (metrics identical in all 27 copies) */
eval(read('assets/peer-valuation.js'));
const PV = globalThis.PeerValuation;
globalThis.COMPANY_VALUATION = {companies: {A: {market_cap: 1000, pe: 10, pb: 2, close: 10}, NEGEQ: {market_cap: 100, pe: -5, pb: -0.5}}};
const PM = Object.fromEntries(PV.metrics(D, E).map(r => [r.t, r]));
test('peer-valuation: ROE = TTM npat / average equity; gross margin TTM; P/E <= 0 dropped', () => {
  close(PM.A.roe, 48 / 120 * 100); close(PM.A.gm, 120 / 480 * 100);
  assert.equal(PM.NEGEQ.pe, null); assert.equal(PM.NEGEQ.pb, null);
});
test('peer-valuation RISK: EV silently treats a missing balance sheet as zero debt and zero cash (EV = market cap)', () => {
  assert.equal(PM.A.ev, 1000);   // A has no st_debt/lt_debt/cash data at all
  assert.equal(PM.A.nd, null);   // the profile EV (evn) correctly stays null
});
known('F-PV-01', 'assets/peer-valuation.js:113,119,133 (27 copies)', 'ROE shown for negative-equity company (loss / negative equity = +20%); only |ROE|>100 is hidden',
  () => ({observed: PM.NEGEQ.roe, expected: null}));

/* ------------------------------------------------------------------ company-trend.js */
eval(read('assets/company-trend.js'));
const CT = globalThis.CompanyTrend;
test('company-trend XM roe/ebitdam: per-company series from IndustryFin, zero denominator -> null', () => {
  close(CT.XM.roe[3](E, 'A')[7], 40); assert.equal(CT.XM.roe[3](E, 'ZERO')[7], null);
});
known('F-CT-02', 'assets/company-trend.js:52 via industry-fin ratio (25 copies)', 'Net debt / EBITDA with NEGATIVE EBITDA returns a negative multiple (reads like net cash)',
  () => ({observed: CT.XM.ndebitda[3](E, 'EBN')[7], expected: null}));
known('F-CT-03', 'assets/company-trend.js:50 via industry-fin ratio (25 copies)', 'ROE (TTM) line for negative-equity company plots +20%',
  () => ({observed: CT.XM.roe[3](E, 'NEGEQ')[7], expected: null}));
const annual = eval('(' + extract(read('assets/company-trend.js'), /function annual\(data,cs\)/).replace(/^function annual/, 'function') + ')');
global.finite = v => typeof v === 'number' && Number.isFinite(v);
test('company-trend annual(): only years with 4 quarters; sum needs all 4; zero revenue -> null margin', () => {
  const q = ['Q1/2024', 'Q2/2024', 'Q3/2024', 'Q4/2024', 'Q1/2025', 'Q2/2025', 'Q3/2025', 'Q4/2025', 'Q1/2026'];
  const y = annual({quarters: q}, [{symbol: 'X', revenue: [1, 1, 1, 1, 0, 0, 0, 0, 5], gross_profit: [1, 1, 1, 1, 1, 1, 1, 1, 1], net_income: [1, null, 1, 1, 1, 1, 1, 1, 1]}]);
  assert.deepEqual(y.labels, ['2024', '2025']);
  assert.deepEqual(y.companies[0].revenue, [4, 0]); assert.deepEqual(y.companies[0].net_income, [null, 4]);
  assert.deepEqual(y.companies[0].gross_margin, [100, null]); assert.deepEqual(y.companies[0].net_margin, [null, null]);
});

/* ------------------------------------------------------------------ sector-companies.js (25 identical copies) */
const scSrc = read('Ban-le/app/sector-companies.js');
const rowsOf = (() => { const fin = v => typeof v === 'number' && Number.isFinite(v), qLab = p => p;
  return eval('(' + extract(scSrc, /function rowsOf\(D, V\)/).replace(/^function rowsOf/, 'function') + ')'); })();
const scD = {periods: P8, companies: ['UP', 'Z', 'MISS', 'TURN', 'WORSE'].map(t => ({ticker: t, group: 'g'})), data: {
  UP: {npat_parent: [10, 10, 10, 10, 12, 12, 12, 12]}, Z: {npat_parent: [1, 1, 1, 0, 1, 1, 1, 5]},
  MISS: {npat_parent: [1, 1, 1, null, 1, 1, 1, 5]}, TURN: {npat_parent: [1, 1, 1, -10, 1, 1, 1, 5]}, WORSE: {npat_parent: [1, 1, 1, -10, 1, 1, 1, -20]}}};
const SC = Object.fromEntries(rowsOf(scD, {companies: {}}).map(r => [r.t, r]));
test('sector-companies: quarterly YoY vs same quarter last year; base 0 or missing -> null; TTM needs 4 quarters', () => {
  close(SC.UP.yoy, 20); assert.equal(SC.Z.yoy, null); assert.equal(SC.MISS.yoy, null);
  assert.equal(SC.UP.ttm, 48); assert.equal(SC.UP.ttmPrev, 40); assert.equal(SC.MISS.ttmPrev, null);
});
// F-SC-01 / F-SC-02 fixed 2026-12-09: growth = (cur - base) / |base| (loss -> profit is growth).
test('sector-companies: YoY with loss base keeps the economic sign (F-SC-01 regression)', () => {
  close(SC.TURN.yoy, 150); close(SC.WORSE.yoy, -100);
});
const grpExpr = /pc\((\(tt - tp\) \/ Math\.abs\(tp\) \* 100)/.exec(scSrc);
assert.ok(grpExpr, 'group growth expression not found in sector-companies.js');
const grpGrowth = new Function('tt', 'tp', 'return ' + grpExpr[1] + ';');
test('sector-companies group card: TTM profit growth, positive and loss base (F-SC-02 regression)', () => {
  close(grpGrowth(120, 100), 20); close(grpGrowth(5, -10), 150); close(grpGrowth(-14, -10), -40);
});
const scCopies = fs.readdirSync(ROOT).filter(d => fs.existsSync(path.join(ROOT, d, 'app/sector-companies.js')));
test('sector-companies: all copies identical (fix applied everywhere)', () => {
  for (const d of scCopies) assert.equal(read(d + '/app/sector-companies.js'), scSrc, d);
});

/* ------------------------------------------------------------------ sector-visuals.js yoyAt (base 18 copies, Duoc diverged) */
const yoyOf = rel => eval('(' + extract(read(rel), /const yoyAt = \(s, i\) =>/).replace(/^const yoyAt = /, '') + ')');
const yoyBase = yoyOf('assets/sector-visuals.js'), yoyDuoc = yoyOf('Duoc/app/sector-visuals.js');
const ser = (unit, pts, basis) => ({unit, pts, basis});
test('sector-visuals yoyAt: matches same month by label (gap-safe), missing/zero base -> null, % series -> points', () => {
  const s = ser('tấn', [['2025-01', 100], ['2025-03', 50], ['2026-01', 110], ['2026-02', 1], ['2026-03', 60]]);
  close(yoyBase(s, 2), 10); assert.equal(yoyBase(s, 3), null); close(yoyBase(s, 4), 20);
  assert.equal(yoyBase(ser('tấn', [['2025-01', 0], ['2026-01', 5]]), 1), null);
  close(yoyBase(ser('%', [['2025-01', 3], ['2026-01', 5]]), 1), 2);
});
test('sector-visuals DIVERGED_COPY Duoc: series already in % YoY (basis yoy_pct) is passed through, base copy would re-YoY it', () => {
  const s = ser('% so cùng kỳ', [['2025-01', 10], ['2026-01', 12]], 'yoy_pct');
  assert.equal(yoyDuoc(s, 1), 12); close(yoyBase(s, 1), 20);
});
known('F-SV-01', 'assets/sector-visuals.js:23-27 (18 copies + Duoc)', 'yoyAt with NEGATIVE base: -10 -> 5 gives -150% (sign inverted)',
  () => ({observed: yoyBase(ser('tỷ USD', [['2025-01', -10], ['2026-01', 5]]), 1), expected: null}));

/* ------------------------------------------------------------------ chart-types.js viewModel calc (6 variants, calc block identical in 29) */
const ctSrc = read('assets/chart-types.js');
const viewModel = (() => { const num = v => typeof v === 'number' && Number.isFinite(v), fitAllowed = () => false;
  const a = ctSrc.indexOf('  const periodKey'), b = ctSrc.indexOf('  function viewModel');
  return eval('(() => {' + ctSrc.slice(a, b) + ' return ' + extract(ctSrc, /function viewModel\(entry, width\)/).replace(/^function viewModel/, 'function') + '; })()'); })();
const calc = (cats, values, c) => viewModel({model: {categories: cats, series: [{name: 's', values}], time: true}, hidden: new Set(), calc: c, type: 'line'}, 600).series[0].values;
test('chart-types: "%Δ cùng kỳ" on Q-labels same quarter, "%Δ kỳ trước" lag 1, zero base -> null, rebase 100', () => {
  const q = ['Q1/24', 'Q2/24', 'Q3/24', 'Q4/24', 'Q1/25'];
  assert.deepEqual(calc(q, [10, 0, 1, 1, 12], 'yoy').map(v => v == null ? null : Math.round(v)), [null, null, null, null, 20]);
  assert.deepEqual(calc(q, [10, 0, 1, 1, 12], 'pct').slice(1, 3), [-100, null]);
  assert.deepEqual(calc(['2024', '2025'], [50, 100], 'rebase'), [100, 200]);
});
// F-CHT-01/02/03 fixed 2026-12-09: comparison period found by label; negative base -> (v - p) / |p|.
const ann = Array.from({length: 14}, (_, i) => String(2012 + i)), annV = ann.map((_, i) => 100 + i);
test('chart-types F-CHT-01 regression: annual YoY compares with previous year', () => { close(calc(ann, annV, 'yoy')[13], (113 / 112 - 1) * 100); });
test('chart-types F-CHT-02 regression: "2024Q1" labels use same quarter last year', () => {
  assert.equal(calc(['2023Q1', '2023Q2', '2023Q3', '2023Q4', '2024Q1'], [10, 10, 10, 10, 12], 'yoy')[4], 20); });
test('chart-types: monthly YoY with a gap matches the same month, missing comparison -> null', () => {
  const v = calc(['2025-01', '2025-03', '2026-01', '2026-02', '2026-03'], [100, 50, 110, 1, 60], 'yoy');
  close(v[2], 10); assert.equal(v[3], null); close(v[4], 20); });
test('chart-types F-CHT-03 regression: negative base keeps economic sign', () => { close(calc(['Q1/24', 'Q2/24'], [-10, 5], 'pct')[1], 150); });
const ctCopies = fs.readdirSync(ROOT).filter(d => fs.existsSync(path.join(ROOT, d, 'app/chart-types.js')));
test('chart-types: YoY block identical in every copy', () => {
  const blk = s => s.slice(s.indexOf('  const periodKey'), s.indexOf('  function viewModel'));
  for (const d of ctCopies) assert.equal(blk(read(d + '/app/chart-types.js')), blk(ctSrc), d); });

/* ------------------------------------------------------------------ tab-recap.js tileFrom (lag block identical in 26 copies) */
const trSrc = read('Ban-le/app/tab-recap.js');
const tileFrom = (() => { const start = trSrc.indexOf('const MAX = 6;'), fn = extract(trSrc, /function tileFrom\(ch, card, pick\)/);
  return eval('(function(){' + trSrc.slice(start, trSrc.indexOf('function tileFrom(ch, card, pick)')) + fn + '; return tileFrom; })()'); })();
const tile = (title, labels, data) => tileFrom({data: {labels, datasets: [{label: 'Sản lượng', data}]}, options: {}}, {querySelector: s => /chart-title/.test(s) ? {textContent: title} : null});
const mLab = n => Array.from({length: n}, (_, i) => `T${(i % 12) + 1}/${24 + Math.floor(i / 12)}`);
test('tab-recap: monthly tile compares with 12 periods earlier (cùng kỳ); falls back to kỳ trước only when history < 13', () => {
  const t = tile('Sản lượng thép (tấn)', mLab(13), [...Array(12).fill(100), 110]);
  close(t.delta, 10); assert.equal(t.basis, 'cùng kỳ');
  const s = tile('Sản lượng thép (tấn)', mLab(6), [1, 1, 1, 1, 100, 110]);
  close(s.delta, 10); assert.equal(s.basis, 'kỳ trước');
});
test('tab-recap: negative/zero base switches to absolute difference instead of a % change', () => {
  const t = tile('Cán cân thương mại (tỷ USD)', mLab(13), [-10, ...Array(11).fill(1), 5]);
  assert.equal(t.delta, 15); assert.equal(t.abs, true);
});
test('tab-recap RISK: previous period null -> compares with the last non-null period but still labels it "kỳ trước"', () => {
  const t = tile('Sản lượng thép (tấn)', mLab(6), [1, 1, 1, 100, null, 110]);
  close(t.delta, 10); assert.equal(t.basis, 'kỳ trước'); // compared with T4, two periods back
});
test('tab-recap RISK: YoY lag is positional; a gap in the monthly labels shifts the comparison month', () => {
  const labels = mLab(14).filter(l => l !== 'T6/24'); // 13 labels, T6/24 missing
  const t = tile('Sản lượng thép (tấn)', labels, labels.map(l => l === 'T1/24' ? 200 : l === 'T2/25' ? 110 : 100));
  assert.equal(t.basis, 'cùng kỳ'); close(t.delta, -45); // T2/25 compared with T1/24 (index-12) instead of T2/24 (+10%)
});

/* ------------------------------------------------------------------ CAGR (Bia beer-market, Det-may textile-export) */
const cagrBeer = (() => { const fin = v => typeof v === 'number' && Number.isFinite(v); return eval('(' + /const cagr = (\(a, b, n\) => [^;]+);/.exec(read('Bia/app/beer-market.js'))[1] + ')'); })();
const cagrTx = eval('(' + /const cagr = (\(a, b\) => [^;]+);/.exec(read('Det-may/app/textile-export.js'))[1] + ')');
test('CAGR: n = end year - start year; zero/negative start or n<=0 -> null', () => {
  close(cagrBeer(100, 121, 2), 10); assert.equal(cagrBeer(0, 121, 2), null); assert.equal(cagrBeer(-5, 121, 2), null); assert.equal(cagrBeer(100, 121, 0), null);
  close(cagrTx({year: 2020, total: 100}, {year: 2022, total: 121}), 10); assert.equal(cagrTx({year: 2020, total: 0}, {year: 2022, total: 5}), null);
  assert.equal(cagrTx({year: 2022, total: 1}, {year: 2022, total: 5}), null);
});
test('CAGR RISK: negative END value returns NaN instead of null (both copies)', () => {
  assert.ok(Number.isNaN(cagrBeer(100, -5, 2))); assert.ok(Number.isNaN(cagrTx({year: 2020, total: 100}, {year: 2022, total: -5})));
});

/* ------------------------------------------------------------------ financial-comparison.js compare (23 identical copies) */
test('financial-comparison compare: missing values sort last in both directions, zero/negative kept', () => {
  const {compare} = require(path.join(ROOT, 'assets/financial-comparison.js'));
  assert.deepEqual([null, 2, -1, 0].sort((a, b) => compare(a, b, -1)), [2, 0, -1, null]);
});

/* ------------------------------------------------------------------ report */
console.log(`\n${passed} formula tests passed.\nKNOWN_BUGS (documented, not asserted):`);
for (const b of KNOWN_BUGS) {
  let r; try { r = b.run(); } catch (e) { r = {observed: 'ERROR ' + e.message, expected: '?'}; }
  const fixed = r.observed === r.expected || (r.observed === null && String(r.expected).includes('null')) || String(r.expected).split(' or ').some(x => x !== 'null' && Number(x) === Math.round(r.observed));
  console.log(`  [${fixed ? 'FIXED - update audit' : 'STILL PRESENT'}] ${b.id} ${b.where}\n      ${b.desc}\n      observed=${r.observed} expected=${r.expected}`);
}
