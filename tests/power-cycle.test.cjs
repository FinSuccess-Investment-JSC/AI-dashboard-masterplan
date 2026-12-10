// Chu kỳ ngành Điện (Dien/app/power-cycle-core.js): lọc theo ngày đã biết, câu kết luận, đổi dấu lợi nhuận, CSV.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const C = require('../Dien/app/power-cycle-core.js');
const P = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/power-cycle.json'), 'utf8'));

// 1. Quý BCTC chỉ hiện từ ngày đủ ≥70% số mã: trước một ngày là quý trước, đúng ngày là quý đó.
{
  const r = P.views.hydro.fin.find(x => x.known && x.q >= '2021Q1');
  const before = C.addDays(r.known, -1);
  assert.notStrictEqual(C.summary(P, 'hydro', before).fin.row.q, r.q);
  assert.strictEqual(C.summary(P, 'hydro', r.known).fin.row.q, r.q);
  assert.ok(C.opRows(P, 'hydro', before).every(x => x.known <= before));
}
// 2. Kết luận đủ vế vận hành, lợi nhuận, giá, số tiếp theo; không có NaN/undefined.
for (const vk of Object.keys(P.views)) {
  const s = C.sentences(C.summary(P, vk));
  assert.strictEqual(s.length, 4, vk);
  s.forEach(t => assert.doesNotMatch(t, /NaN|undefined|null|đ\.p\.\./, vk + ': ' + t));
}
// 3. Đổi dấu hoặc nền ≤ 0: ghi chênh lệch tỷ đồng, không ghi %.
{
  const t = C.npatText({metric_kind: 'npat', sign_flip: true, npat: -44.3, npat_chg: -44.7, npat_base: 0.5, npat_yoy: -96.4});
  assert.match(t, /tỷ đồng/); assert.match(t, /lãi sang lỗ/); assert.doesNotMatch(t, /%\s*so cùng kỳ/);
}
// 4. Giải thích sự kiện và thống kê mẫu nhỏ.
{
  const E = P.views.all.events;
  E.forEach(e => assert.ok(C.explain(e).length > 20));
  const st = C.stats(E); assert.strictEqual(st.n, E.length); assert.strictEqual(st.up + st.down, E.length);
}
// 5. CSV có đủ bốn khối.
{
  const csv = C.csv(P, 'gas');
  ['# Vận hành', '# Tài chính', '# Giá theo phiên', '# Sự kiện'].forEach(h => assert.ok(csv.includes(h), h));
}
// 6. Lợi suất rổ / VN-Index: một nguồn chữ (relView) cho thẻ, câu, thẻ tóm tắt; chênh tính trên số chưa làm tròn.
//    Làm tròn 1 chữ số không cộng trừ khớp thì cả ba số hiện 2 chữ số (hydro 08/12/2026 có REE, HDG, PC1: 3T −3,87/−10,24/+6,37; 6T −6,46/−8,24/+1,78, đều hai chữ số).
{
  const S = C.summary(P, 'hydro', '2026-12-08');
  const v3 = C.relView(S.px.r3), v6 = C.relView(S.px.r6);
  assert.strictEqual(S.px.r3.end, '2026-12-08');
  assert.deepStrictEqual([v3.ret, v3.bench, v3.excess], ['−3,87%', '−10,24%', '+6,37 đ.p.']);
  assert.deepStrictEqual([v6.ret, v6.bench, v6.excess], ['−6,46%', '−8,24%', '+1,78 đ.p.']);
  assert.ok(Math.abs(S.px.r3.excess_pp - (S.px.r3.ret - S.px.r3.bench) * 100) < 1e-9);
  const txt = C.sentences(S).join(' ') + ' ' + C.lead(S).join(' ');
  ['−3,87%', '−10,24%', '+6,37 đ.p.', '6,37 điểm phần trăm', '1,78 đ.p.'].forEach(t => assert.ok(txt.includes(t), t));
  // Khớp khi làm tròn 1 chữ số thì giữ 1 chữ số.
  assert.deepStrictEqual(C.relView({ret: 0.1, bench: 0.05, excess_pp: 5}).excess, '+5,0 đ.p.');
  // Nhìn lại sau ngày đã chọn: chưa đủ giá thì báo chưa đủ thời gian.
  assert.ok(C.fwd(P, 'hydro', '2026-11-01', 6).pending);
  const f = C.fwd(P, 'hydro', '2025-06-15', 3); assert.ok(!f.pending && f.end <= '2025-09-15' && f.start <= '2025-06-15');
}
// 7. v2 (09/12/2026): nhãn giá rổ tách giá tuyệt đối và chênh VN-Index; giá giảm mà giảm ít hơn VN-Index là trung tính, không "vượt".
{
  assert.deepStrictEqual(C.pxVerdict({ret: -0.03, excess_pp: 6}), {text: 'Giá giảm · giảm ít hơn VN-Index', tone: 'neu'});
  assert.deepStrictEqual(C.pxVerdict({ret: 0.05, excess_pp: 2}), {text: 'Giá tăng · vượt VN-Index', tone: 'pos'});
  assert.strictEqual(C.pxVerdict({ret: 0.05, excess_pp: -2}).tone, 'neu');
  assert.strictEqual(C.pxVerdict({ret: -0.05, excess_pp: -2}).tone, 'neg');
  const hy = C.lead(C.summary(P, 'hydro', '2026-12-08')).join(' ');
  assert.doesNotMatch(hy, /vượt VN-Index/);
}
// 8. View 're' (gió + mặt trời): có chuỗi vận hành nhưng không gán pha, không sự kiện; câu chữ không lộ null/undefined.
if (P.views.re) {
  const V = P.views.re;
  assert.ok(V.no_phase && V.op.phase_note && V.events.length === 0);
  assert.ok(V.op.rows.every(r => r.phase == null && r.regime == null));
  assert.ok(V.op.rows.some(r => Number.isFinite(r.g3) && Number.isFinite(r.d)));
  const S = C.summary(P, 're');
  assert.strictEqual(S.op.phaseLabel, 'Chưa gán pha');
  assert.ok(!C.nextBits(S).some(t => /số vận hành/.test(t)));
  assert.deepStrictEqual(P.view_order, ['all', 'hydro', 'coal', 'gas', 're']);
}
// 9. Thứ tự nạp script: dữ liệu (power-cycle.js, power-cycle-research.js) phải trước core và UI (09/12/2026: lỗi rebase làm khối 05 mất phân rã).
{
  const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'Dien', 'index.html'), 'utf8');
  const at = k => html.indexOf(k);
  assert.ok(at('data/power-cycle-research.js') > 0 && at('data/power-cycle-research.js') < at('app/power-cycle-core.js'), 'research data trước core');
  assert.ok(at('data/power-cycle.js') < at('app/power-cycle-core.js') && at('app/power-cycle-core.js') < at('app/power-cycle.js'), 'data → core → UI');
}
console.log('power-cycle: ok');
