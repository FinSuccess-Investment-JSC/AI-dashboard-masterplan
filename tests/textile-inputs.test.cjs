// Dệt may · Đầu vào: phép tính thuần (Det-may/app/textile-inputs-calc.js) và số liệu thật trong data/textile-inputs.js.
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.join(__dirname, '..');
const C = require(path.join(root, 'Det-may/app/textile-inputs-calc.js'));
const ctx = {window: {}}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'data/textile-inputs.js'), 'utf8'), ctx);
const IN = ctx.window.TEXTILE_INPUTS;

// annualAvgStep: bình quân gia quyền theo số ngày; chỉ trả số khi phủ đủ năm
const recs = [{effective: '2020-01-01', v: 100}, {effective: '2022-07-01', v: 200}];
assert.strictEqual(C.annualAvgStep(recs, r => r.v, 2021), 100);
assert.ok(Math.abs(C.annualAvgStep(recs, r => r.v, 2022) - (100 * 181 + 200 * 184) / 365) < 1e-9);
assert.strictEqual(C.annualAvgStep(recs, r => r.v, 2019), null, 'năm trước mốc đầu tiên không đủ dữ liệu');
assert.strictEqual(C.annualAvgStep(recs, r => r.v, 2030), 200, 'mức cuối giữ nguyên đến mốc kế tiếp');

// annualAvgMonthly: đủ 12 tháng
const m = Array.from({length: 12}, (_, i) => ({period: `2024-${String(i + 1).padStart(2, '0')}`, value: i + 1}));
assert.strictEqual(C.annualAvgMonthly(m, 2024), 6.5);
assert.strictEqual(C.annualAvgMonthly(m.slice(1), 2024), null);

// indexTo / yoyAnnual
const ix = C.indexTo({2015: 50, 2016: 55, 2017: 75}, 2015);
[[ix[2015], 100], [ix[2016], 110], [ix[2017], 150]].forEach(([g, e]) => assert.ok(Math.abs(g - e) < 1e-9));
assert.strictEqual(C.indexTo({2016: 55}, 2015), null);
assert.deepStrictEqual(Object.keys(C.indexTo({2014: 40, 2016: 55}, 2016)), ['2016'], 'chỉ từ năm gốc trở đi');
const y = C.yoyAnnual([{year: 2018, value: 10}, {year: 2019, value: 12}, {year: 2021, value: 15}]);
assert.strictEqual(y[0].yoy, null); assert.ok(Math.abs(y[1].yoy - 20) < 1e-9); assert.strictEqual(y[2].yoy, null, 'không nối năm không liền nhau');

// growthMonthly: YoY tháng và 3 tháng so cùng kỳ
const months = []; for (let yy = 2023; yy <= 2024; yy++) for (let mm = 1; mm <= 12; mm++) months.push(`${yy}-${String(mm).padStart(2, '0')}`);
const val = k => (k.startsWith('2024') ? 120 : 100), has = k => months.includes(k);
assert.ok(Math.abs(C.growthMonthly(val, has, '2024-06', 'm') - 20) < 1e-9);
assert.ok(Math.abs(C.growthMonthly(val, has, '2024-06', '3m') - 20) < 1e-9);
assert.strictEqual(C.growthMonthly(val, has, '2023-06', 'm'), null);
assert.strictEqual(C.growthMonthly(val, has, '2024-02', '3m'), null, '3 tháng cần đủ cả kỳ gốc');

// Số thật
const W = IN.vietnam_regional_minimum_wage.records, W15 = (k, yy) => C.annualAvgStep(W.filter(r => r.effective <= '2026-12-03'), r => r[k], yy);
assert.strictEqual(W15('r1', 2015), 3100000);
assert.ok(Math.abs(W15('r1', 2022) - (4420000 * 181 + 4680000 * 184) / 365) < 1e-6, 'NĐ 38/2022 từ 01/07/2022');
assert.ok(Math.abs(W15('r1', 2024) - (4680000 * 182 + 4960000 * 184) / 366) < 1e-6, 'NĐ 74/2024 từ 01/07/2024');
const T = IN.vietnam_industrial_electricity_tariff.records.filter(r => r.regime !== 'new');
assert.ok(Math.abs(C.annualAvgStep(T, r => r.v22.normal, 2015) - (1283 * 74 + 1405 * 291) / 365) < 1e-9, 'QĐ 2256 từ 16/03/2015');
assert.strictEqual(C.annualAvgStep(T, r => r.v22.normal, 2020), 1555, 'QĐ 648 giữ nguyên 2020–04/2023');
// CPI: lạm phát bình quân năm tính từ chuỗi chỉ số khớp số NSO công bố
const cpi = IN.vietnam_cpi_index.records;
const NSO = {2016: 2.66, 2017: 3.53, 2018: 3.54, 2019: 2.79, 2020: 3.23, 2021: 1.84, 2022: 3.15, 2023: 3.25, 2024: 3.63};
Object.entries(NSO).forEach(([yy, v]) => { const g = (C.annualAvgMonthly(cpi, +yy) / C.annualAvgMonthly(cpi, +yy - 1) - 1) * 100; assert.ok(Math.abs(g - v) < 0.03, `CPI bình quân ${yy}: ${g.toFixed(2)} ≠ ${v}`); });
assert.ok(!cpi.some(r => r.period === '2026-11'), 'tháng 11/2026 chưa đối chiếu NSO nên không đưa vào');
console.log('PASS: textile-inputs calc + dữ liệu thật (lương, biểu giá điện, CPI)');
