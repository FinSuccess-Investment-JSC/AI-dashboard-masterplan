/* Dệt may · Đầu vào: phần tính toán thuần của textile-inputs.js (chạy được cả trong trình duyệt và Node để kiểm thử: tests/textile-inputs.test.cjs).
   Không đụng DOM. Công thức:
   - annualAvgStep:  mức theo ngày hiệu lực → bình quân gia quyền theo số ngày của năm dương lịch; chỉ trả số khi các mốc phủ đủ cả năm.
   - annualAvgMonthly: bình quân 12 tháng; thiếu tháng thì bỏ trống, không nội suy.
   - indexTo:  chỉ số = giá trị năm t ÷ giá trị năm gốc × 100 (chỉ từ năm gốc trở đi); không có số năm gốc thì null.
   - yoyAnnual: tăng trưởng so với năm trước, chỉ khi hai năm liền nhau cùng có số.
   - growthMonthly: YoY tháng, hoặc 3 tháng gần nhất so với đúng 3 tháng cùng kỳ năm trước (mode '3m'); thiếu tháng thì null. */
(function (root) {
  'use strict';
  const DAY = 864e5;
  const T = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +(s.slice(8, 10) || 1));
  function annualAvgStep(recs, getVal, year) {
    const a = Date.UTC(year, 0, 1), b = Date.UTC(year + 1, 0, 1);
    let sum = 0, days = 0;
    for (let i = 0; i < recs.length; i++) {
      const s = Math.max(T(recs[i].effective), a), e = Math.min(i + 1 < recs.length ? T(recs[i + 1].effective) : Infinity, b);
      if (e <= s) continue;
      const v = getVal(recs[i]);
      if (v == null) return null;
      sum += v * (e - s) / DAY; days += (e - s) / DAY;
    }
    return Math.abs(days - (b - a) / DAY) < 1e-9 ? sum / days : null;
  }
  function annualAvgMonthly(records, year) {
    const v = records.filter(r => r.period.startsWith(year + '-') && Number.isFinite(r.value));
    return v.length === 12 && new Set(v.map(r => r.period)).size === 12 ? v.reduce((s, r) => s + r.value, 0) / 12 : null;
  }
  function indexTo(values, base) {
    const b = values[base];
    if (!(b > 0)) return null;
    const out = {};
    Object.keys(values).forEach(y => { if (+y >= base && Number.isFinite(values[y])) out[y] = values[y] / b * 100; });
    return out;
  }
  function yoyAnnual(points) {
    const out = [];
    points.forEach((p, i) => { const q = points[i - 1]; out.push({year: p.year, yoy: q && q.year === p.year - 1 && q.value > 0 ? (p.value / q.value - 1) * 100 : null}); });
    return out;
  }
  const addM = (m, k) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + k, 1)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`; };
  function growthMonthly(valueOf, has, m, mode) {
    if (mode !== '3m') { const p = addM(m, -12); return has(m) && has(p) ? (valueOf(m) / valueOf(p) - 1) * 100 : null; }
    const a = [0, 1, 2].map(k => addM(m, -k)), b = a.map(x => addM(x, -12));
    return [...a, ...b].every(has) ? (a.reduce((t, x) => t + valueOf(x), 0) / b.reduce((t, x) => t + valueOf(x), 0) - 1) * 100 : null;
  }
  root.TXIN_CALC = {T, annualAvgStep, annualAvgMonthly, indexTo, yoyAnnual, growthMonthly, addM};
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TXIN_CALC;
})(typeof window !== 'undefined' ? window : globalThis);
