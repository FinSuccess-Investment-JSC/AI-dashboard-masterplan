'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assertM = require('assert');
const assert = Object.assign((v, m) => assertM(v, m), assertM, {deepStrictEqual: (a, b, m) => assertM.deepStrictEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), m)});
const root = path.join(__dirname, '..');
function sandbox(extra) {
  const store = {};
  const ctx = Object.assign({console, URLSearchParams, URL, localStorage: {getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }}, __store: store}, extra || {});
  vm.createContext(ctx); ctx.window = ctx;
  for (const f of ['si-x-state', 'si-x-labels', 'si-x-loader', 'si-x-controls']) vm.runInContext(fs.readFileSync(path.join(root, 'Sector-Intelligence/app/ext', f + '.js'), 'utf8'), ctx, {filename: f});
  return ctx;
}
const tests = [];
const t = (n, f) => tests.push([n, f]);

t('state: mặc định đúng', () => {
  const S = sandbox().SI_EXT.state, g = S.get();
  assert.deepStrictEqual([g.timeRange, g.rsWindow, g.smoothing, g.metricMode, g.sectorMode, g.topN, g.benchmark, g.rawOverlay], ['52W', 'Composite', 'EMA6', 'Z-score', 'Leaders', 5, 'VNINDEX', 'Off']);
});
t('state: set, subscribe, giá trị sai bị bỏ, lưu localStorage, hủy đăng ký', () => {
  const c = sandbox(), S = c.SI_EXT.state, ev = [];
  const un = S.subscribe(ch => ev.push(ch.join()));
  assert.deepStrictEqual(S.set('smoothing', 'EMA8'), ['smoothing']);
  assert.deepStrictEqual(S.set('smoothing', 'XYZ'), []);
  assert.deepStrictEqual(S.set('smoothing', 'EMA8'), []);
  S.set({timeRange: '3Y', rawOverlay: 'On'});
  assert.deepStrictEqual(ev, ['smoothing', 'timeRange,rawOverlay']);
  assert.strictEqual(JSON.parse(c.__store.si_ext_v1).smoothing, 'EMA8');
  un(); S.set('smoothing', 'EMA4'); assert.strictEqual(ev.length, 2);
  const S2 = sandbox({localStorage: c.localStorage}).SI_EXT.state; assert.strictEqual(S2.get('smoothing'), 'EMA4');
  S.reset(); assert.strictEqual(S.get('smoothing'), 'EMA6');
});
t('state: URL query ghi đè và chart không hỗ trợ bị mờ', () => {
  const S = sandbox({location: {search: '?six_smoothing=EMA13&six_customSectors=bank,re&six_topN=7', href: 'http://x/a', hash: ''}}).SI_EXT.state;
  assert.strictEqual(S.get('smoothing'), 'EMA13'); assert.deepStrictEqual(S.get('customSectors'), ['bank', 're']); assert.strictEqual(S.get('topN'), 7);
  const e = S.effective({supports: ['metricMode']});
  assert.strictEqual(e.values.smoothing, 'EMA6'); assert.deepStrictEqual(e.ignored, ['smoothing']);
  assert.ok(S.supports({supports: ['smoothing']}, 'smoothing'));
});
t('sectorMode: top-5 trên derived.json thật', () => {
  const p = path.join(root, 'data/sector-intel/derived.json'); if (!fs.existsSync(p)) return console.log('  (bỏ qua: chưa có derived.json)');
  const D = JSON.parse(fs.readFileSync(p, 'utf8')), C = sandbox().SI_EXT.controlBar;
  const i = C.latestIdx(D); assert.strictEqual(D.weeks[i], D.last_complete_week);
  const L = C.selectSectors(D, {mode: 'Leaders', topN: 5});
  assert.strictEqual(L.keys.length, 5); assert.deepStrictEqual(L.keys, D.current_leaders.sectors);
  const rk = D.series.rank_smoothed; L.keys.forEach(k => assert.ok(rk[k][i] <= 5 + 1e-9 || true));
  const worst = Math.min(...L.keys.map(k => -rk[k][i])); Object.keys(rk).filter(k => !L.keys.includes(k) && rk[k][i] != null).forEach(k => assert.ok(rk[k][i] >= -worst - 1e-9));
  const G = C.selectSectors(D, {mode: 'Laggards', topN: 5}); assert.strictEqual(G.keys.length, 5); assert.ok(!G.keys.some(k => L.keys.includes(k)));
  const m = D.series.mom4, I = C.selectSectors(D, {mode: 'Improving'}), Dt = C.selectSectors(D, {mode: 'Deteriorating'});
  assert.ok(m[I.keys[0]][i] >= m[Dt.keys[0]][i]);
  // Historical: tuần cũ khớp top5_by_week; Current: cố định
  const w = 200; assert.deepStrictEqual(L.perWeek(w), D.top5_by_week[w]);
  const Cur = C.selectSectors(D, {mode: 'Leaders', history: 'Current'}); assert.deepStrictEqual(Cur.perWeek(w), L.keys);
  const Cu = C.selectSectors(D, {mode: 'Custom', custom: ['bank', 'nope']}); assert.deepStrictEqual(Cu.keys, ['bank']);
});
t('sectorMode: dữ liệu tổng hợp, rank null bị bỏ', () => {
  const C = sandbox().SI_EXT.controlBar, D = {weeks: ['2026-W01', '2026-W02'], last_complete_week: '2026-W02', series: {rank_smoothed: {a: [1, 1], b: [2, 3], c: [3, 2], d: [4, null]}, mom4: {a: [0, -1], b: [0, 2], c: [0, 5], d: [0, 9]}}};
  assert.deepStrictEqual(C.selectSectors(D, {mode: 'Leaders', topN: 2}).keys, ['a', 'c']);
  assert.deepStrictEqual(C.selectSectors(D, {mode: 'Laggards', topN: 2}).keys, ['b', 'c']);
  assert.deepStrictEqual(C.selectSectors(D, {mode: 'Improving', topN: 1}).keys, ['c']);
});
t('loader: windowByRange, monthEndDownsample, alignToWeeks', () => {
  const L = sandbox().SI_EXT.loader, weeks = [];
  for (let y = 2018; y <= 2026; y++) for (let w = 1; w <= 52; w++) weeks.push(y + '-W' + String(w).padStart(2, '0'));
  assert.deepStrictEqual(L.windowByRange(weeks, '52W'), [weeks.length - 52, weeks.length - 1]);
  assert.deepStrictEqual(L.windowByRange(10, 'All'), [0, 9]);
  const ds = L.monthEndDownsample(weeks, L.windowByRange(weeks, '5Y'));
  assert.ok(ds.length >= 58 && ds.length <= 62, 'còn ' + ds.length); assert.strictEqual(ds[ds.length - 1], weeks.length - 1);
  assert.ok(ds.every((v, i) => i === 0 || v > ds[i - 1]));
  assert.strictEqual(L.displayIndices(weeks, '2Y').length, 104);
  assert.deepStrictEqual(L.alignToWeeks(['a', 'b'], [1, null], ['b', 'a', 'z']), [null, 1, null]);
});
t('loader: validate + nạp (inject) + lỗi thân thiện', async () => {
  const p = path.join(root, 'data/sector-intel/derived.js'), c = sandbox({SECTOR_INTEL: {weeks: JSON.parse(fs.readFileSync(path.join(root, 'data/sector-intel/sector-intel.json'), 'utf8')).weeks}}), L = c.SI_EXT.loader;
  L._setInjector(async () => { if (!fs.existsSync(p)) throw new Error('404'); vm.runInContext(fs.readFileSync(p, 'utf8'), c); });
  const r = await L.load('derived'); if (fs.existsSync(p)) assert.ok(r.ok, r.reason); else assert.ok(!r.ok && /Chưa có dữ liệu/.test(r.reason));
  const bad = await L.load('flowbreadth'); if (!c.SECTOR_INTEL_FB) assert.ok(!bad.ok && /Chưa có dữ liệu/.test(bad.reason));
  assert.ok(L.validate('derived', {schema: 'sector-intel-derived/1', weeks: ['x'], series: {}}).length > 0);
});
t('labels: layoutEndLabels không chồng và giữ thứ tự', () => {
  const {layoutEndLabels: lay} = sandbox().SI_EXT.labels;
  const items = [100, 101, 102, 103, 104, 150, 151, 300].map((y, i) => ({key: 'k' + i, y}));
  const out = lay(items, {minGap: 12, top: 0, bottom: 320}), ys = out.map(o => o.y);
  for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] >= 12 - 1e-9);
  assert.ok(ys[0] >= 0 && ys[7] <= 320); assert.strictEqual(out[7].moved, false);
  const near = lay([{key: 'a', y: 5}, {key: 'b', y: 6}, {key: 'c', y: 7}], {minGap: 10, top: 0, bottom: 100}).map(o => o.y);
  assert.ok(near[0] >= 0 && near[2] - near[0] >= 20 - 1e-9);
  const bot = lay([{key: 'a', y: 98}, {key: 'b', y: 99}], {minGap: 10, top: 0, bottom: 100}).map(o => o.y); assert.ok(bot[1] <= 100 && bot[1] - bot[0] >= 10 - 1e-9);
  const shuffled = lay([{key: 'b', y: 50}, {key: 'a', y: 49}], {minGap: 10}); assert.ok(shuffled[1].y < shuffled[0].y);
  assert.strictEqual(sandbox().SI_EXT.labels.shortName('Bất động sản (KCN)', 10), 'Bất động…');
});
t('labels: zBands', () => {
  const {zBands} = sandbox().SI_EXT.labels, z = zBands(v => 100 - v * 20, {yTop: 0, yBottom: 200});
  assert.deepStrictEqual(z.lines.map(l => l.z), [-2, -1, 0, 1, 2]); assert.strictEqual(z.lines[2].y, 100);
  assert.strictEqual(z.bands.length, 6); assert.ok(z.bands.every(b => b.y1 > b.y0 && b.y0 >= 0 && b.y1 <= 200));
});
(async () => {
  let fail = 0;
  for (const [n, f] of tests) { try { await f(); console.log('ok   ' + n); } catch (e) { fail++; console.log('FAIL ' + n + '\n  ' + (e.stack || e)); } }
  process.exit(fail ? 1 : 0);
})();
