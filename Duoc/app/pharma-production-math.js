/* Dược & y tế · sub-tab "Sản xuất dược": phần tính thuần (không đụng DOM) để kiểm bằng tests/pharma-production.test.cjs.
   Quy ước: thiếu số = null, không đổi thành 0; so cùng kỳ chỉ tính khi có đủ kỳ gốc dương. */
(() => {
'use strict';
const fin = v => typeof v === 'number' && Number.isFinite(v);
const key = d => d.slice(0, 7);
const prevYear = d => String(Number(d.slice(0, 4)) - 1) + d.slice(4, 7);

// records: [[date, value], …] theo tháng (có thể thiếu tháng). Trả về mảng cùng độ dài.
function monthMap(records) { const m = new Map(); records.forEach(([d, v]) => { if (fin(v)) m.set(key(d), v); }); return m; }
function addMonths(ym, n) { let y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + String(m + 1).padStart(2, '0'); }
function monthSpan(records) { const k = records.map(r => key(r[0])).sort(); const out = []; if (!k.length) return out; for (let c = k[0]; c <= k.at(-1); c = addMonths(c, 1)) out.push(c); return out; }

// Lũy kế từ đầu năm: chỉ khi đủ mọi tháng từ tháng 1 đến tháng đó.
function ytd(records) {
  const m = monthMap(records);
  return monthSpan(records).map(ym => { const y = ym.slice(0, 4), n = Number(ym.slice(5, 7)); let s = 0;
    for (let i = 1; i <= n; i++) { const v = m.get(y + '-' + String(i).padStart(2, '0')); if (!fin(v)) return [ym, null]; s += v; } return [ym, s]; });
}
// 12 tháng gần nhất: tổng 12 tháng liền, đủ cả 12.
function ttm12(records) {
  const m = monthMap(records);
  return monthSpan(records).map(ym => { let s = 0; for (let i = 0; i < 12; i++) { const v = m.get(addMonths(ym, -i)); if (!fin(v)) return [ym, null]; s += v; } return [ym, s]; });
}
// So cùng kỳ (%) giữa hai kỳ cùng tháng của hai năm; kỳ gốc phải dương.
function yoy(series) {
  const m = new Map(series.filter(r => fin(r[1])).map(r => [key(r[0]), r[1]]));
  return series.map(([d, v]) => { const p = m.get(prevYear(key(d))); return [d, fin(v) && fin(p) && p > 0 ? (v / p - 1) * 100 : null]; });
}
// Trung bình 3 tháng gần nhất của một chuỗi (đủ 3 tháng liền).
function avg3(series) {
  const m = new Map(series.filter(r => fin(r[1])).map(r => [key(r[0]), r[1]]));
  return series.map(([d]) => { const v = [0, 1, 2].map(i => m.get(addMonths(key(d), -i))); return [d, v.every(fin) ? (v[0] + v[1] + v[2]) / 3 : null]; });
}

// Cầu nối lợi nhuận gộp: LNG kỳ trước → ảnh hưởng doanh thu → ảnh hưởng biên → LNG kỳ nay.
// Ảnh hưởng doanh thu = (DT_nay − DT_trước) × Biên_trước; Ảnh hưởng biên = DT_nay × (Biên_nay − Biên_trước). Tổng khớp tuyệt đối.
function bridge(rev0, gp0, rev1, gp1) {
  if (![rev0, gp0, rev1, gp1].every(fin) || rev0 <= 0 || rev1 <= 0) return null;
  const m0 = gp0 / rev0, m1 = gp1 / rev1, revEffect = (rev1 - rev0) * m0, marginEffect = rev1 * (m1 - m0);
  return {start: gp0, revEffect, marginEffect, end: gp1, m0: m0 * 100, m1: m1 * 100, check: gp0 + revEffect + marginEffect - gp1};
}
// Biên gộp gia quyền = Σ lợi nhuận gộp ÷ Σ doanh thu thuần, chỉ doanh nghiệp có đủ cả hai số cùng kỳ.
function weightedMargin(rows) {
  const ok = rows.filter(r => fin(r.gross) && fin(r.revenue));
  const rev = ok.reduce((a, r) => a + r.revenue, 0);
  return ok.length && rev > 0 ? {value: ok.reduce((a, r) => a + r.gross, 0) / rev * 100, n: ok.length} : null;
}
// Vốn lưu động (ngày) trên cùng tập doanh nghiệp có đủ mọi số cùng kỳ: DIO, DSO, DPO (giá vốn làm mẫu), CCC = DIO + DSO − DPO.
function workingCapital(rows) {
  const ok = rows.filter(r => [r.inv, r.rec, r.pay, r.cogs].every(fin) && r.cogs > 0 && fin(r.rev) && r.rev > 0);
  if (!ok.length) return null;
  const S = k => ok.reduce((a, r) => a + r[k], 0), dio = S('inv') / S('cogs') * 365, dso = S('rec') / S('rev') * 365, dpo = S('pay') / S('cogs') * 365;
  return {dio, dso, dpo, ccc: dio + dso - dpo, n: ok.length};
}
window.PharmaProductionMath = {fin, monthMap, monthSpan, addMonths, ytd, ttm12, yoy, avg3, bridge, weightedMargin, workingCapital};
})();
