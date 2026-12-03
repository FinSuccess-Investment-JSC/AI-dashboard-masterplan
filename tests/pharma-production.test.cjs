// Kiểm phần tính của sub-tab "Sản xuất dược" (Duoc/app/pharma-production-math.js) và dữ liệu data/pharma-production.js.
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
global.window = {};
const root = p => path.join(__dirname, '..', p);
eval(fs.readFileSync(root('Duoc/app/pharma-production-math.js'), 'utf8'));
eval(fs.readFileSync(root('Duoc/app/industry-fin.js'), 'utf8'));
eval(fs.readFileSync(root('data/pharma-production.js'), 'utf8'));
const M = window.PharmaProductionMath, P = window.PHARMA_PRODUCTION, close = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);

// Cầu nối: tổng khớp tuyệt đối
const b = M.bridge(100, 40, 120, 54);
close(b.revEffect, 8); close(b.marginEffect, 6); close(b.start + b.revEffect + b.marginEffect, 54); close(b.check, 0);
assert.equal(M.bridge(0, 1, 2, 3), null); assert.equal(M.bridge(100, null, 120, 54), null);
// Biên gộp gia quyền, không trung bình cộng
const w = M.weightedMargin([{gross: 10, revenue: 100}, {gross: 90, revenue: 100}, {gross: null, revenue: 500}]);
close(w.value, 50); assert.equal(w.n, 2);
// Lũy kế và 12 tháng đòi đủ tháng; so cùng kỳ cần kỳ gốc dương
const recs = [['2025-01-01', 10], ['2025-02-01', 20], ['2025-04-01', 30], ['2026-01-01', 15], ['2026-02-01', 10]];
assert.deepEqual(M.ytd(recs).filter(r => r[0].startsWith('2025')).map(r => r[1]).slice(0, 4), [10, 30, null, null]);
assert.deepEqual(M.yoy(recs.slice(0, 2).concat([['2026-01-01', 15], ['2026-02-01', 10]])).map(r => r[1] && Math.round(r[1])), [null, null, 50, -50]);
// Vốn lưu động trên cùng tập có đủ số
const wc = M.workingCapital([{inv: 73, rec: 36.5, pay: 18.25, cogs: 365, rev: 365}, {inv: 1, rec: null, pay: 1, cogs: 1, rev: 1}]);
close(wc.dio, 73 / 365 * 365 / 1); assert.equal(wc.n, 1); close(wc.ccc, wc.dio + wc.dso - wc.dpo);

// Dữ liệu thật: metadata, kỳ mới nhất, cơ cấu theo nước
for (const s of Object.values(P.series)) for (const k of ['series_id', 'unit', 'frequency', 'coverage', 'source', 'source_url', 'last_checked', 'methodology', 'data_status']) assert.ok(s[k], `${s.series_id} thiếu ${k}`);
assert.ok(P.series.import_api.coverage.to >= '2026-10-01');
const tot = new Map(P.series.import_api.records);
for (const [d, cn, ind, other] of P.origin.records) { assert.ok(other >= -1e-9, 'khác âm ' + d); close(cn + ind + other, tot.get(d), 1e-4); }
const nine = P.origin.records.filter(r => r[0] >= '2026-01-01' && r[0] <= '2026-09-01'), t9 = nine.reduce((a, r) => a + r[1] + r[2] + r[3], 0);
assert.ok(Math.abs(nine.reduce((a, r) => a + r[1], 0) / t9 * 100 - 76) < 1, 'Trung Quốc 9T khác ~76%');
assert.ok(Math.abs(nine.reduce((a, r) => a + r[2], 0) / t9 * 100 - 12.7) < 0.5, 'Ấn Độ 9T khác ~12,7%');
// Cầu nối trên BCTC thật: mọi doanh nghiệp, mọi quý có đủ số
const E = window.IndustryFin.create(P.financial), T = P.financial.companies.map(c => c.ticker), R = E.per('revenue', T, 'q'), G = E.per('gross', T, 'q');
let n = 0;
for (const t of T) for (let i = 4; i < E.periods.length; i++) { const r = M.bridge(R[t][i - 4], G[t][i - 4], R[t][i], G[t][i]); if (!r) continue; close(r.start + r.revEffect + r.marginEffect, G[t][i], 1e-6); n++; }
assert.ok(n > 100, 'ít cầu nối kiểm được');
// Tổng mẫu: cộng lợi nhuận gộp và doanh thu trên cùng tập vẫn khớp
const i = E.periods.length - 1, ok = T.filter(t => [R[t][i], G[t][i], R[t][i - 4], G[t][i - 4]].every(M.fin)), S = (X, k) => ok.reduce((a, t) => a + X[t][k], 0), bt = M.bridge(S(R, i - 4), S(G, i - 4), S(R, i), S(G, i));
close(bt.start + bt.revEffect + bt.marginEffect, S(G, i), 1e-6);
console.log('pharma-production ok:', n, 'cầu nối doanh nghiệp,', ok.length, 'doanh nghiệp kỳ', E.periods[i], '| nhập khẩu nguyên liệu tới', P.series.import_api.coverage.to);
