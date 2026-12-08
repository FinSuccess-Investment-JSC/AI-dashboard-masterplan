// Dệt may · Bức tranh ngành: phép tính thuần (Det-may/app/textile-picture-calc.js) và đối chiếu với số liệu thật
// (data/textile-public-data.js, data/textile-export.js, data/textile-fdi-export.js). Chạy: node tests/textile-picture.test.cjs
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.join(__dirname, '..');
const C = require(path.join(root, 'Det-may/app/textile-picture-calc.js'));
const ctx = {window: {}}; vm.createContext(ctx);
['data/textile-public-data.js', 'data/textile-export.js', 'data/textile-fdi-export.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx));
const PUB = ctx.window.TEXTILE_PUBLIC.blocks.macro.series, EXP = ctx.window.TEXTILE_EXPORT, FDI = ctx.window.TEXTILE_FDI_EXPORT;
const fin = v => typeof v === 'number' && Number.isFinite(v);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

// --- aggregate: quý/năm chỉ khi đủ tháng; null không thành 0; lũy kế so đúng số tháng ---
const recs = [];
for (let y = 2023; y <= 2025; y++) for (let m = 1; m <= 12; m++) {
  if (y === 2025 && m > 5) break;
  recs.push({date: `${y}-${String(m).padStart(2, '0')}-01`, value: y === 2024 && m === 2 ? null : 10 * (y - 2022) + m});
}
const M = C.monthMap(recs);
assert.strictEqual(M.has('2024-02'), false, 'null bỏ qua, không thành 0');
const mo = C.aggregate(M, 'm');
assert.strictEqual(mo.find(r => r.key === '2024-02').value, null);
assert.strictEqual(mo.find(r => r.key === '2025-02').yoy, null, 'thiếu kỳ đối chiếu thì không tính YoY');
near(mo.find(r => r.key === '2025-03').yoy, (33 / 23 - 1) * 100, 1e-9, 'YoY tháng');
const q = C.aggregate(M, 'q');
assert.strictEqual(q.find(r => r.key === '2024-Q1').value, null, 'quý thiếu một tháng → null');
assert.strictEqual(q.find(r => r.key === '2023-Q2').value, 14 + 15 + 16);
assert.strictEqual(q.find(r => r.key === '2025-Q2').value, null, 'quý dở (chỉ T4–T5) → null');
const yr = C.aggregate(M, 'y');
assert.strictEqual(yr.find(r => r.key === '2025').value, null, 'năm dở → null');
assert.strictEqual(yr.find(r => r.key === '2024').value, null, 'năm thiếu tháng → null');
assert.strictEqual(yr.find(r => r.key === '2023').value, Array.from({length: 12}, (_, i) => 11 + i).reduce((a, b) => a + b, 0));
const ytd = C.aggregate(M, 'ytd');
assert.ok(ytd.every(r => r.months === 5), 'lũy kế cùng 5 tháng cho mọi năm');
assert.strictEqual(ytd.find(r => r.key.startsWith('2025')).value, 31 + 32 + 33 + 34 + 35);
assert.strictEqual(ytd.find(r => r.key.startsWith('2024')).value, null, '2024 thiếu T2 → lũy kế null');
assert.strictEqual(ytd.find(r => r.key.startsWith('2025')).yoy, null, 'kỳ đối chiếu null → YoY null');

// --- mergeAnnual: giữ lịch sử năm dài hơn, ghi lệch ---
const mg = C.mergeAnnual([{year: 2010, total: 5}, {year: 2023, total: 999}], C.aggregate(M, 'y').filter(r => r.value != null));
assert.deepStrictEqual(mg.rows.map(r => r.key), ['2010', '2023']);
assert.strictEqual(mg.mismatch.length, 1, 'năm có cả hai nguồn mà lệch thì báo');

// --- contrib: đóng góp cộng lại bằng tăng trưởng tổng; thành phần không khớp tổng → null ---
const c1 = C.contrib({total: 110, totalPrev: 100, parts: {a: {v: 70, p: 60}, b: {v: 40, p: 40}}});
near(c1.parts.a + c1.parts.b, c1.total, 1e-9, 'tổng đóng góp = tăng trưởng');
assert.strictEqual(C.contrib({total: 110, totalPrev: 100, parts: {a: {v: 70, p: 60}, b: {v: 30, p: 40}}}), null, 'không khớp tổng');
assert.strictEqual(C.contrib({total: 110, totalPrev: null, parts: {a: {v: 1, p: 1}}}), null);

// --- shiftShare: hai hiệu ứng cộng lại đúng bằng thay đổi tích ---
const ss = C.shiftShare(100, 120, 0.2, 0.25);
near(ss.a + ss.b, 120 * 0.25 - 100 * 0.2, 1e-12, 'phân rã đối xứng');
assert.strictEqual(C.shiftShare(100, null, 0.2, 0.25), null);

// --- volPrice: đơn giá = Σ trị giá ÷ Σ lượng; hiệu ứng lượng + giá = YoY trị giá; tháng thiếu lượng bị loại ---
const vm1 = new Map(), qm1 = new Map();
for (let y = 2023; y <= 2024; y++) for (let m = 1; m <= 12; m++) { const k = `${y}-${String(m).padStart(2, '0')}`; vm1.set(k, y === 2023 ? 100 : 130); qm1.set(k, y === 2023 ? 50000 : 52000); }
qm1.delete('2024-03');
const vpM = C.volPrice(vm1, qm1, 'm');
assert.strictEqual(vpM.find(r => r.key === '2024-03').value, null, 'tháng thiếu lượng → kỳ trống, không thành 0');
const r1 = vpM.find(r => r.key === '2024-01');
near(r1.price, 130 * 1000 / 52000, 1e-12, 'đơn giá USD/kg');
near(r1.effQ + r1.effP, r1.yoyV, 1e-9, 'lượng + giá = tăng trưởng trị giá');
assert.strictEqual(C.volPrice(vm1, qm1, 'y').find(r => r.key === '2024').value, null, 'năm thiếu tháng → null');
const q23 = C.volPrice(vm1, qm1, 'q').find(r => r.key === '2023-Q2');
near(q23.price, 300 * 1000 / 150000, 1e-12, 'đơn giá quý = Σ trị giá ÷ Σ lượng');

// --- Số liệu thật: tháng (Hải quan) cộng lại khớp số năm (bộ năm) → cùng phạm vi, gộp dm-04 vào dm-42 hợp lệ ---
const TOT = C.monthMap(PUB.exp_textile.records);
const fromM = C.aggregate(TOT, 'y').filter(r => r.value != null);
assert.ok(fromM.length >= 5, 'có ít nhất 5 năm đủ tháng');
const merged = C.mergeAnnual(EXP.annual, fromM, 1);
assert.deepStrictEqual(merged.mismatch, [], 'năm cộng từ tháng phải khớp số năm (sai số ≤ 1 triệu USD)');
assert.strictEqual(merged.rows[0].key, String(EXP.annual[0].year), 'giữ lịch sử năm dài hơn');
// Thị trường: tháng cộng lại khớp năm theo thị trường (sai số làm tròn ≤ 5 triệu USD)
[['exp_textile_us', 'Hoa Kỳ'], ['exp_textile_jp', 'Nhật Bản'], ['exp_textile_kr', 'Hàn Quốc'], ['exp_textile_cn', 'Trung Quốc']].forEach(([k, n]) => {
  const mk = EXP.markets.find(m => m.market === n); if (!mk) return;
  C.aggregate(C.monthMap(PUB[k].records), 'y').filter(r => r.value != null).forEach(r => {
    if (mk.values[r.key] != null) near(r.value, mk.values[r.key], 5, `${n} ${r.key}`);
  });
});
// FDI + trong nước = tổng (để tính đóng góp)
FDI.annual.forEach(r => near(r.fdi + r.domestic, r.total, 1, `FDI + trong nước ${r.year}`));
FDI.annual.forEach(r => { const a = EXP.annual.find(x => x.year === r.year); if (a) near(r.total, a.total, 1, `tổng FDI khớp tổng năm ${r.year}`); });

// Lượng Hải quan (tấn) và đơn giá = trị giá ÷ lượng: đơn giá trong khoảng hợp lý, hiệu ứng lượng + giá khớp YoY trị giá
[['imp_cotton', 0.8, 5], ['imp_yarn', 0.8, 8], ['exp_yarn', 0.8, 8]].forEach(([k, lo, hi]) => {
  if (!PUB[`${k}_q`]) return;
  const rows = C.volPrice(C.monthMap(PUB[k].records), C.monthMap(PUB[`${k}_q`].records), 'm');
  assert.ok(rows.length >= 24, `${k}: có ít nhất 24 tháng lượng`);
  rows.forEach(r => { if (fin(r.price)) assert.ok(r.price > lo && r.price < hi, `${k} ${r.key} đơn giá ${r.price}`);
    if (fin(r.effQ)) near(r.effQ + r.effP, r.yoyV, 1e-6, `${k} ${r.key} phân rã`); });
});

// EU (Eurostat): 7 nước cộng lại không vượt tổng nhập từ ngoài EU; phân rã nhu cầu + thị phần = tăng trưởng nhập từ Việt Nam
if (PUB.eu_app_ext) {
  const T = C.monthMap(PUB.eu_app_ext.records), peers = ['vn', 'cn', 'bd', 'tr', 'in', 'kh', 'pk'].map(k => C.monthMap(PUB[`eu_app_${k}`].records));
  for (const [m, t] of T) { const sum = peers.reduce((a, p) => a + (p.get(m) || 0), 0); assert.ok(sum <= t * 1.0001, `EU ${m}: tổng 7 nước ${sum} > ${t}`); }
  const tq = C.aggregate(T, 'q'), vq = C.aggregate(peers[0], 'q');
  tq.forEach((t, i) => { const r = vq[i]; if (![t.value, t.prev, r.value, r.prev].every(fin)) return;
    const ss = C.shiftShare(t.prev, t.value, r.prev / t.prev, r.value / t.value); near((ss.a + ss.b) / r.prev * 100, r.yoy, 1e-6, `EU VN ${t.key}`); });
  const px = C.volPrice(T, C.monthMap(PUB.eu_app_ext_t.records), 'm').filter(r => fin(r.price));
  assert.ok(px.every(r => r.price > 5 && r.price < 60), 'đơn giá EU EUR/kg trong khoảng hợp lý');
}

console.log('textile-picture: OK');
