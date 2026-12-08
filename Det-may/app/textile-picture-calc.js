/* Dệt may · Bức tranh ngành: phép tính thuần cho textile-picture.js (chạy trong trình duyệt và Node: tests/textile-picture.test.cjs).
   Không đụng DOM, không nội suy, không forward-fill, thiếu kỳ thì null (không thành 0).
   - monthMap:   records [{date:'YYYY-MM-DD', value}] → Map 'YYYY-MM' → số (null bỏ qua).
   - aggregate:  chuỗi tháng → tháng / quý / năm / lũy kế (ytd). Quý, năm chỉ có số khi đủ 3, 12 tháng; lũy kế lấy tháng 1..M
                 với M = tháng cuối của năm mới nhất, năm nào thiếu một tháng trong 1..M thì null. YoY so đúng kỳ tương ứng năm trước.
   - mergeAnnual: chuỗi năm dài hơn (bộ dữ liệu năm) + năm cộng từ tháng; năm có cả hai thì giữ số năm, ghi lệch vào mismatch.
   - seasonal:   { năm: [12 giá trị] } để vẽ mùa vụ.
   - contrib:    đóng góp (điểm %) của từng thành phần vào tăng trưởng tổng = Δ thành phần ÷ tổng kỳ gốc × 100;
                 chỉ tính khi tổng các thành phần khớp tổng (sai số ≤ tol) ở cả hai kỳ.
   - shiftShare: phân rã đối xứng A1·B1 − A0·B0 = (A1−A0)(B1+B0)/2 + (B1−B0)(A1+A0)/2 (lượng – giá, nhu cầu – thị phần).
   - volPrice:   trị giá (triệu USD) + lượng (tấn) cùng biểu → theo tần suất: lượng, đơn giá = Σ trị giá ÷ Σ lượng (USD/kg),
                 YoY từng phần và phân rã tăng trưởng trị giá thành hiệu ứng lượng + hiệu ứng giá (điểm %, cộng lại = YoY trị giá).
                 Chỉ dùng tháng có cả trị giá và lượng. */
(function (root) {
  'use strict';
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const ym = (y, m) => `${y}-${String(m).padStart(2, '0')}`;

  function monthMap(records) {
    const m = new Map();
    (records || []).forEach(r => { if (r && fin(r.value) && r.date) m.set(String(r.date).slice(0, 7), r.value); });
    return m;
  }
  function span(map) {
    const keys = [...map.keys()].sort();
    return keys.length ? {first: keys[0], last: keys.at(-1)} : null;
  }
  function sumMonths(map, y, ms) {
    let s = 0;
    for (const m of ms) { const v = map.get(ym(y, m)); if (!fin(v)) return null; s += v; }
    return s;
  }
  const range = n => Array.from({length: n}, (_, i) => i + 1);

  // freq: 'm' | 'q' | 'y' | 'ytd'. Trả [{key, label, value, prev, yoy}] theo thời gian.
  function aggregate(map, freq) {
    const sp = span(map); if (!sp) return [];
    const y0 = +sp.first.slice(0, 4), y1 = +sp.last.slice(0, 4), mLast = +sp.last.slice(5, 7);
    const out = [];
    if (freq === 'm') {
      for (let y = y0; y <= y1; y++) for (let m = 1; m <= 12; m++) {
        const k = ym(y, m); if (k < sp.first || k > sp.last) continue;
        const v = map.has(k) ? map.get(k) : null, p = map.get(ym(y - 1, m));
        out.push({key: k, label: `T${m}/${y}`, value: v, prev: fin(p) ? p : null, yoy: fin(v) && fin(p) && p ? (v / p - 1) * 100 : null});
      }
    } else if (freq === 'q') {
      for (let y = y0; y <= y1; y++) for (let q = 1; q <= 4; q++) {
        const ms = [1, 2, 3].map(i => (q - 1) * 3 + i);
        if (ym(y, ms[2]) < sp.first || ym(y, ms[0]) > sp.last) continue;
        const v = sumMonths(map, y, ms), p = sumMonths(map, y - 1, ms);
        out.push({key: `${y}-Q${q}`, label: `Q${q}/${y}`, value: v, prev: p, yoy: fin(v) && fin(p) && p ? (v / p - 1) * 100 : null});
      }
    } else if (freq === 'y') {
      for (let y = y0; y <= y1; y++) {
        const v = sumMonths(map, y, range(12)), p = sumMonths(map, y - 1, range(12));
        out.push({key: String(y), label: String(y), value: v, prev: p, yoy: fin(v) && fin(p) && p ? (v / p - 1) * 100 : null});
      }
    } else if (freq === 'ytd') {
      const ms = range(mLast);
      for (let y = y0; y <= y1; y++) {
        const v = sumMonths(map, y, ms), p = sumMonths(map, y - 1, ms);
        out.push({key: `${y}-ytd${mLast}`, label: mLast === 12 ? String(y) : `${mLast}T/${y}`, value: v, prev: p, yoy: fin(v) && fin(p) && p ? (v / p - 1) * 100 : null, months: mLast});
      }
    }
    return out;
  }

  // annual: [{year, total}] (dài hơn). fromMonths: kết quả aggregate(map,'y').
  function mergeAnnual(annual, fromMonths, tol = 1) {
    const byY = new Map();
    (annual || []).forEach(r => { if (fin(r.total)) byY.set(r.year, {value: r.total, src: 'annual'}); });
    const mismatch = [];
    (fromMonths || []).forEach(r => {
      const y = +r.key; if (!fin(r.value)) return;
      const a = byY.get(y);
      if (!a) byY.set(y, {value: r.value, src: 'monthly'});
      else if (Math.abs(a.value - r.value) > tol) mismatch.push({year: y, annual: a.value, monthly: r.value});
    });
    const years = [...byY.keys()].sort((a, b) => a - b);
    const rows = years.map(y => {
      const v = byY.get(y).value, p = byY.get(y - 1)?.value;
      return {key: String(y), label: String(y), value: v, prev: fin(p) ? p : null, yoy: fin(p) && p ? (v / p - 1) * 100 : null, src: byY.get(y).src};
    });
    return {rows, mismatch};
  }

  function seasonal(map) {
    const out = {};
    for (const [k, v] of map) { const y = +k.slice(0, 4), m = +k.slice(5, 7); (out[y] = out[y] || Array(12).fill(null))[m - 1] = v; }
    return out;
  }

  // e: {total, totalPrev, parts: {name: {v, p}}} của một kỳ và kỳ đối chiếu (cùng kỳ năm trước hoặc năm trước).
  // Trả {parts: {name: điểm %}, total: % tăng trưởng} hoặc null khi thiếu số / thành phần không khớp tổng (sai số > tol).
  function contrib(e, tol = 1) {
    if (!e || !fin(e.total) || !fin(e.totalPrev) || !e.totalPrev) return null;
    const names = Object.keys(e.parts || {});
    if (!names.length || !names.every(n => fin(e.parts[n].v) && fin(e.parts[n].p))) return null;
    const sv = names.reduce((s, n) => s + e.parts[n].v, 0), sp = names.reduce((s, n) => s + e.parts[n].p, 0);
    if (Math.abs(sv - e.total) > tol || Math.abs(sp - e.totalPrev) > tol) return null;
    const parts = {}; names.forEach(n => { parts[n] = (e.parts[n].v - e.parts[n].p) / e.totalPrev * 100; });
    return {parts, total: (e.total / e.totalPrev - 1) * 100};
  }

  function shiftShare(a0, a1, b0, b1) {
    if (![a0, a1, b0, b1].every(fin)) return null;
    const ea = (a1 - a0) * (b1 + b0) / 2, eb = (b1 - b0) * (a1 + a0) / 2;
    return {a: ea, b: eb, total: a1 * b1 - a0 * b0};
  }

  // vMap: 'YYYY-MM' → triệu USD; qMap: 'YYYY-MM' → tấn. Trả [{key, label, value, qty, price, prevValue, prevQty, prevPrice, yoyV, yoyQ, yoyP, effQ, effP, months?}].
  function volPrice(vMap, qMap, freq) {
    const both = k => fin(vMap.get(k)) && fin(qMap.get(k)) && qMap.get(k) > 0;
    const V = new Map(), Q = new Map();
    for (const k of vMap.keys()) if (both(k)) { V.set(k, vMap.get(k)); Q.set(k, qMap.get(k)); }
    const av = aggregate(V, freq), aq = aggregate(Q, freq);
    const pct = (a, b) => fin(a) && fin(b) && b ? (a / b - 1) * 100 : null;
    const px = (v, q) => fin(v) && fin(q) && q ? v * 1000 / q : null;  // triệu USD ÷ tấn → USD/kg
    return av.map((r, i) => {
      const q = aq[i], price = px(r.value, q.value), prevPrice = px(r.prev, q.prev);
      const ss = shiftShare(q.prev, q.value, prevPrice, price), base = fin(q.prev) && fin(prevPrice) ? q.prev * prevPrice : null;
      return {key: r.key, label: r.label, value: r.value, qty: q.value, price, prevValue: r.prev, prevQty: q.prev, prevPrice,
        yoyV: r.yoy, yoyQ: pct(q.value, q.prev), yoyP: pct(price, prevPrice),
        effQ: ss && base ? ss.a / base * 100 : null, effP: ss && base ? ss.b / base * 100 : null, months: r.months};
    });
  }

  const api = {monthMap, aggregate, mergeAnnual, seasonal, contrib, shiftShare, span, volPrice};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TX_PIC_CALC = api;
})(typeof window !== 'undefined' ? window : globalThis);
