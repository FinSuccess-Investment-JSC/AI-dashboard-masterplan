/* Chăn nuôi · Bức tranh ngành (08/12/2026): phép tính thuần cho livestock-picture-feed.js và livestock-picture-hog.js.
   Chạy trong trình duyệt (window.CN_PIC_CALC) và Node (tests/livestock-picture.test.cjs). Không đụng DOM.
   Quy tắc: thiếu kỳ → null (không thành 0), không forward-fill, không nội suy; tổng/lũy kế/trượt chỉ tính khi đủ tháng.
   Khóa tháng 'YYYY-MM'. */
(function (root) {
  'use strict';
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const ym = (y, m) => `${y}-${String(m).padStart(2, '0')}`;
  const addM = (k, n) => { const y = +k.slice(0, 4), m = +k.slice(5, 7) - 1 + n; return ym(y + Math.floor(m / 12), ((m % 12) + 12) % 12 + 1); };

  // [[m, v]] | [{date, value}] → Map 'YYYY-MM' → số (giá trị không hữu hạn bị bỏ).
  function toMap(src) {
    const m = new Map();
    (src || []).forEach(p => { const k = Array.isArray(p) ? p[0] : p && p.date, v = Array.isArray(p) ? p[1] : p && p.value; if (k && fin(v)) m.set(String(k).slice(0, 7), v); });
    return m;
  }
  function months(from, to) { const out = []; if (!from || !to) return out; for (let k = from; k <= to; k = addM(k, 1)) out.push(k); return out; }
  function span(map) { const ks = [...map.keys()].sort(); return ks.length ? {first: ks[0], last: ks.at(-1)} : null; }
  const pct = (a, b) => fin(a) && fin(b) && b ? (a / b - 1) * 100 : null;
  const yoy = (map, k) => pct(map.get(k), map.get(addM(k, -12)));
  const mom = (map, k) => pct(map.get(k), map.get(addM(k, -1)));
  // Bình quân n tháng liền trước tới k (gồm k): thiếu một tháng → null.
  function ma(map, k, n) { let s = 0; for (let i = 0; i < n; i++) { const v = map.get(addM(k, -i)); if (!fin(v)) return null; s += v; } return s / n; }
  // Tổng 12 tháng trượt: thiếu một tháng → null.
  function roll12(map, k) { const a = ma(map, k, 12); return a == null ? null : a * 12; }
  // Lũy kế từ tháng 1 tới tháng của k: thiếu một tháng → null.
  function ytd(map, k) { const y = +k.slice(0, 4), m = +k.slice(5, 7); let s = 0; for (let i = 1; i <= m; i++) { const v = map.get(ym(y, i)); if (!fin(v)) return null; s += v; } return s; }
  // Lũy kế cùng số tháng (tháng 1..M, M = tháng cuối của chuỗi) cho từng năm: [{year, value, prev, yoy, months}].
  function ytdByYear(map) {
    const sp = span(map); if (!sp) return [];
    const M = +sp.last.slice(5, 7), y0 = +sp.first.slice(0, 4), y1 = +sp.last.slice(0, 4), out = [];
    for (let y = y0; y <= y1; y++) { const v = ytd(map, ym(y, M)), p = ytd(map, ym(y - 1, M)); out.push({year: y, value: v, prev: p, yoy: pct(v, p), months: M}); }
    return out;
  }
  // Đơn giá nhập khẩu hàm ý: trị giá (triệu USD) ÷ lượng (tấn) → USD/tấn. Chỉ tháng có cả hai số và lượng > 0.
  function unitPrice(vMap, qMap) {
    const out = new Map();
    for (const [k, v] of vMap) { const q = qMap.get(k); if (fin(v) && fin(q) && q > 0) out.set(k, v * 1e6 / q); }
    return out;
  }
  // Quy đổi USD/tấn → VND/kg bằng tỷ giá tháng (VND/USD): tháng không có tỷ giá → không có số.
  function toVndKg(map, fx) { const out = new Map(); for (const [k, v] of map) { const r = fx.get(k); if (fin(r)) out.set(k, v * r / 1000); } return out; }
  // Chỉ số = 100 tại kỳ gốc; kỳ gốc không có số → Map rỗng.
  function index100(map, base) { const b = map.get(base), out = new Map(); if (!fin(b) || !b) return out; for (const [k, v] of map) out.set(k, v / b * 100); return out; }
  // Phân vị (nội suy tuyến tính giữa hai thống kê thứ tự, cách tính R-7/Excel PERCENTILE.INC).
  function quantile(arr, p) {
    const v = arr.filter(fin).sort((a, b) => a - b); if (!v.length) return null;
    const h = (v.length - 1) * p, lo = Math.floor(h), hi = Math.ceil(h); return v[lo] + (v[hi] - v[lo]) * (h - lo);
  }
  // Mùa vụ: cho từng tháng lịch 1..12, phân vị trên các năm trong [y0, y1] có số tháng đó (không lấp năm thiếu).
  function seasonalBand(map, y0, y1, ps = [0.25, 0.5, 0.75]) {
    return Array.from({length: 12}, (_, i) => { const vals = []; for (let y = y0; y <= y1; y++) { const v = map.get(ym(y, i + 1)); if (fin(v)) vals.push(v); } return {month: i + 1, n: vals.length, q: ps.map(p => quantile(vals, p))}; });
  }
  function yearRow(map, y) { return Array.from({length: 12}, (_, i) => { const v = map.get(ym(y, i + 1)); return fin(v) ? v : null; }); }
  // Chênh lệch hai chuỗi cùng khóa (ngày hoặc tháng): chỉ khi cả hai có số.
  function diff(a, b) { const out = new Map(); for (const [k, v] of a) { const w = b.get(k); if (fin(v) && fin(w)) out.set(k, v - w); } return out; }
  // Độ rộng: so giá từng tỉnh ở ngày d với ngày b; chỉ tỉnh có số ở cả hai ngày. [{up, flat, down, n}]
  function breadth(provMaps, d, b) {
    let up = 0, down = 0, flat = 0;
    provMaps.forEach(p => { const x = p[d], y = p[b]; if (!fin(x) || !fin(y)) return; if (x > y) up++; else if (x < y) down++; else flat++; });
    return {up, flat, down, n: up + flat + down};
  }
  // USDA PSD: tồn kho cuối kỳ ÷ tiêu thụ trong nước × 100; thiếu một vế → null.
  const stocksToUse = r => r && fin(r.ending_stocks) && fin(r.consumption) && r.consumption ? r.ending_stocks / r.consumption * 100 : null;

  const api = {fin, ym, addM, toMap, months, span, pct, yoy, mom, ma, roll12, ytd, ytdByYear, unitPrice, toVndKg, index100, quantile, seasonalBand, yearRow, diff, breadth, stocksToUse};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CN_PIC_CALC = api;
})(typeof window !== 'undefined' ? window : globalThis);
