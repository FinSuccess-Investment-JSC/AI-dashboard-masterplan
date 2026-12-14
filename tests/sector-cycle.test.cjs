// Test node cho assets/sector-cycle-core.js (phần tính hiển thị thuần của tab Chu kỳ ngành dùng chung). Chạy: node tests/sector-cycle.test.cjs
const assert = require('assert');
const C = require('../assets/sector-cycle-core.js');
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };

t('định dạng số/ngày', () => {
  assert.strictEqual(C.pct(0.1234), '+12,3%'); assert.strictEqual(C.pct(-0.05), '−5,0%'); assert.strictEqual(C.pct(null), '—');
  assert.strictEqual(C.dmy('2026-12-09'), '09/12/2026'); assert.strictEqual(C.mLabel('2026-03'), 'T3/2026'); assert.strictEqual(C.qLabel('2026Q3'), 'Q3/2026');
  assert.strictEqual(C.mAdd('2026-01', -2), '2025-11'); assert.strictEqual(C.qAdd('2026Q1', -1), '2025Q4'); assert.strictEqual(C.monthEnd('2024-02'), '2024-02-29');
});
const P = {mode: 'cycle', asof: {price: '2026-12-09'}, built_at: '2026-12-09T00:00:00Z', view_order: ['all'], vn_index: [['2025-12-01', 100], ['2026-06-01', 110]],
  views: {all: {label: 'Toàn ngành', tickers: ['A'], op: {label: 'Sản lượng', unit: 'kt', rows: [
    {p: '2026-01', v: 1, g3: 0.1, d: 0.02, phase: 'expansion', known: '2026-02-06'}, {p: '2026-02', v: 1, g3: 0.12, d: 0.02, phase: 'expansion', known: '2026-03-06'}]},
    basket: [['2025-12-01', 10], ['2026-06-01', 12]], fin: [{q: '2025Q4', known: '2026-02-20', metric_kind: 'npat', npat: 10, npat_yoy: 0.5, npat_base: 6.6, npat_chg: 3.4}]}}};
t('không look-ahead: chỉ kỳ đã biết tại D', () => {
  assert.strictEqual(C.opRows(P, 'all', '2026-02-10').length, 1); assert.strictEqual(C.opRows(P, 'all', '2026-12-09').length, 2);
  assert.strictEqual(C.finRows(P, 'all', '2026-02-01').length, 0); assert.strictEqual(C.finRows(P, 'all', '2026-12-09').length, 1);
});
t('lợi suất rổ so VN-Index', () => {
  const r = C.rel(P, 'all', '2026-06-01', 6); assert.ok(Math.abs(r.ret - 0.2) < 1e-9); assert.ok(Math.abs(r.excess_pp - 10) < 1e-6);
  assert.strictEqual(C.pxVerdict(r).tone, 'pos'); assert.ok(C.fwd(P, 'all', '2025-12-01', 12).pending);
});
t('summary + chế độ momentum', () => {
  const S = C.summary(P, 'all'); assert.strictEqual(S.op.phaseLabel, 'Mở rộng'); assert.strictEqual(S.fin.row.q, '2025Q4');
  const M = {...P, mode: 'momentum'}; const S2 = C.summary(M, 'all'); assert.ok(S2.noPhase);
  assert.strictEqual(C.momKey({g3: 0.1, momentum: 'accel'}), 'accel'); assert.strictEqual(C.momKey({g3: null}), 'none');
});
t('chỉ báo: chuỗi đã biết, YoY, vùng, điểm ngoặt', () => {
  const rows = []; for (let i = 0; i < 48; i++) rows.push({p: C.mAdd('2022-01', i), v: 100 + 10 * Math.sin(i / 3) + i, known: C.addDays(C.monthEnd(C.mAdd('2022-01', i)), 5)});
  const ind = {id: 'x', freq: 'M', transform: 'level', unit: 'u', rows};
  const S = C.indSeries(P, ind, '2024-01-10'); assert.ok(S.pts.length < 48 && S.pts.every(x => x.known <= '2024-01-10'));
  const Sall = C.indSeries(P, ind, null); assert.strictEqual(Sall.pts.length, 48);
  const y = C.yoyOf(Sall); assert.strictEqual(y.pts[0].v, null); assert.ok(Math.abs(y.pts[12].v - (Sall.pts[12].v / Sall.pts[0].v - 1)) < 1e-12);
  const z = C.zones(Sall.pts.map(x => x.v)); assert.ok(z.lo < z.mid && z.mid < z.hi);
  assert.ok(C.turning(Sall.pts.map(x => x.v)).length > 0); assert.strictEqual(C.zoneLabel(0.9).tone, 'hi');
  const D = C.indSeries(P, {freq: 'D', rows: [{p: '2026-01-01', v: 2, known: '2026-01-02'}, {p: '2026-01-02', v: 4, known: '2026-01-03'}]}, null); assert.deepStrictEqual(D.pts.map(x => x.v), [3]);
});
t('kiểm định: verdict lạ -> insufficient, lọc theo view', () => {
  const Q = {validation: {items: [{indicator: 'a', view: 'all', verdict: 'supported'}, {indicator: 'b', view: 'x', verdict: 'zzz'}]}};
  assert.strictEqual(C.validationItems(Q, 'all').length, 1); assert.strictEqual(C.validationItems(Q, 'x')[0].verdict, 'insufficient');
});
t('CSV', () => { const s = C.csv(P, 'all'); assert.ok(s.includes('p,v,sum3') && s.includes('2026-01')); });
t('indSeries giữ cờ dữ liệu của điểm và verdict sign_only có nhãn', () => {
  const ind = {freq: 'M', rows: [{p: '2026-01', v: 1, known: '2026-02-01'}, {p: '2026-02', v: 1, known: '2026-03-01', flag: 'lặp đúng số tháng trước'}]};
  const S = C.indSeries(P, ind, '2026-12-09'); assert.strictEqual(S.pts[0].flag, null); assert.strictEqual(S.pts[1].flag, 'lặp đúng số tháng trước');
  assert.strictEqual(C.VERDICT.sign_only, 'Dấu dương, chưa kiểm định'); assert.strictEqual(C.validationItems({validation: {items: [{indicator: 'a', verdict: 'sign_only'}]}}, null)[0].verdict, 'sign_only');
});
console.log(n + ' test đạt');
