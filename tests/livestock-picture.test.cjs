// Chăn nuôi · Bức tranh ngành: phép tính thuần (Chan-nuoi/app/livestock-picture-calc.js) và đối chiếu số liệu thật
// (data/livestock-public-data.js). Chạy: node tests/livestock-picture.test.cjs
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.join(__dirname, '..');
const C = require(path.join(root, 'Chan-nuoi/app/livestock-picture-calc.js'));
const ctx = {window: {}}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'data/livestock-public-data.js'), 'utf8'), ctx);
const D = ctx.window.LIVESTOCK_DATA;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

// --- chuỗi có lỗ: không điền 0, không forward-fill ---
const m = new Map();
for (let y = 2023; y <= 2025; y++) for (let i = 1; i <= 12; i++) if (!(y === 2024 && i === 5)) m.set(C.ym(y, i), 100 + i);
assert.strictEqual(C.yoy(m, '2024-05'), null, 'tháng thiếu → YoY null');
assert.strictEqual(C.yoy(m, '2025-05'), null, 'kỳ gốc thiếu → YoY null');
near(C.yoy(m, '2025-06'), 0, 1e-12, 'YoY cùng giá trị = 0');
assert.strictEqual(C.ytd(m, '2024-07'), null, 'lũy kế qua tháng thiếu → null');
assert.strictEqual(C.ytd(m, '2024-04'), 101 + 102 + 103 + 104);
assert.strictEqual(C.roll12(m, '2025-04'), null, '12 tháng trượt chứa tháng thiếu → null');
near(C.roll12(m, '2025-12'), Array.from({length: 12}, (_, i) => 101 + i).reduce((a, b) => a + b), 1e-9, '12 tháng trượt đủ tháng');
const yb = C.ytdByYear(m);
assert.ok(yb.every(r => r.months === 12));
assert.strictEqual(yb.find(r => r.year === 2024).value, null);
assert.strictEqual(C.months('2024-11', '2025-02').join(), '2024-11,2024-12,2025-01,2025-02');

// --- đơn giá = trị giá ÷ lượng; quy đổi VND chỉ khi có tỷ giá ---
const up = C.unitPrice(new Map([['2025-01', 200], ['2025-02', 100], ['2025-03', 50]]), new Map([['2025-01', 800000], ['2025-03', 0]]));
assert.deepStrictEqual([...up.keys()], ['2025-01'], 'chỉ tháng có cả hai số và lượng > 0');
near(up.get('2025-01'), 250, 1e-9, 'triệu USD ÷ tấn → USD/tấn');
const vnd = C.toVndKg(new Map([['2022-12', 250], ['2023-01', 250]]), new Map([['2023-01', 24000]]));
assert.deepStrictEqual([...vnd.keys()], ['2023-01'], 'không có tỷ giá → không có số VND');
near(vnd.get('2023-01'), 6000, 1e-9, 'USD/tấn × VND/USD ÷ 1000 = VND/kg');
assert.strictEqual(C.index100(m, '2024-05').size, 0, 'kỳ gốc thiếu → không dựng chỉ số');
near(C.index100(m, '2023-01').get('2023-01'), 100, 1e-12);

// --- phân vị, mùa vụ, độ rộng, PSD ---
near(C.quantile([1, 2, 3, 4], 0.25), 1.75, 1e-12, 'phân vị R-7');
assert.strictEqual(C.quantile([], 0.5), null);
const band = C.seasonalBand(m, 2023, 2025);
assert.strictEqual(band[4].n, 2, 'T5: 2024 thiếu → chỉ 2 năm');
const br = C.breadth([{a: 2, b: 1}, {a: 1, b: 1}, {a: 1, b: 2}, {a: 1}], 'a', 'b');
assert.deepStrictEqual(br, {up: 1, flat: 1, down: 1, n: 3}, 'tỉnh thiếu một ngày bị loại');
assert.strictEqual(C.stocksToUse({ending_stocks: 10, consumption: null}), null);
near(C.stocksToUse({ending_stocks: 25, consumption: 100}), 25, 1e-12);

// --- số liệu thật ---
const S = D.feed_trade.series, map = k => C.toMap(S[k]);
[['imp_corn', 150, 450], ['imp_soy', 300, 800], ['imp_wheat', 180, 500]].forEach(([k, lo, hi]) => {
  const p = C.unitPrice(map(k), map(k + '_q'));
  assert.ok(p.size >= 90, `${k}: có ít nhất 90 tháng đơn giá`);
  for (const [mo, v] of p) assert.ok(v > lo && v < hi, `${k} ${mo}: ${v}`);
});
// Lượng lũy kế năm đủ 12 tháng = tổng tháng; không năm nào bị tính khi thiếu tháng.
const cq = map('imp_corn_q');
C.ytdByYear(cq).forEach(r => { const all = C.months(C.ym(r.year, 1), C.ym(r.year, r.months)); assert.strictEqual(r.value == null, !all.every(k => cq.has(k)), `ngô ${r.year}`); });
// Độ rộng giá heo: tăng + đi ngang + giảm = n mọi ngày.
const provs = Object.entries(D.hog.series).filter(([k]) => k.startsWith('prov:')).map(([, s]) => Object.fromEntries(s.points));
const days = D.hog.series['region:bac'].points.map(p => p[0]);
days.forEach(d => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - 7); const r = C.breadth(provs, d, t.toISOString().slice(0, 10)); assert.strictEqual(r.up + r.flat + r.down, r.n); });
// PSD: trạng thái đúng quy ước (năm cuối dự báo, liền trước ước tính); tồn kho/tiêu thụ thế giới trong khoảng hợp lý.
Object.entries(D.psd.series).forEach(([com, g]) => {
  const w = g.world; if (!w) return;
  assert.strictEqual(w.at(-1).status, 'forecast', `${com} năm cuối = dự báo`);
  assert.strictEqual(w.at(-2).status, 'estimate', `${com} năm liền trước = ước tính`);
  w.forEach(r => { const s = C.stocksToUse(r); if (s != null) assert.ok(s > 0 && s < 80, `${com} ${r.my}: ${s}`); });
});

console.log('livestock-picture: OK');
