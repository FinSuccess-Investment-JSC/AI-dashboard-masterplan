/* Bản JS cùng công thức với scripts/si_derived.py (null = thiếu, không điền 0, không look-ahead).
   Dùng được trong trình duyệt (window.SIDerive) và node (require). Std dạng tổng thể (chia n). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SIDerive = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var ok = function (x) { return x !== null && x !== undefined && !(typeof x === 'number' && isNaN(x)); };

  function ema(series, n, gapRestart) {
    if (gapRestart === undefined) gapRestart = 2;
    var a = 2 / (n + 1), prev = null, gap = 0;
    return series.map(function (x) {
      if (!ok(x)) { gap++; return null; }
      prev = (prev === null || gap > gapRestart) ? x : a * x + (1 - a) * prev;
      gap = 0;
      return prev;
    });
  }
  function meanStd(w) {
    var m = w.reduce(function (s, v) { return s + v; }, 0) / w.length;
    var v = w.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / w.length;
    return [m, Math.sqrt(v)];
  }
  function xsZ(matrix, minSectors) {
    if (minSectors === undefined) minSectors = 8;
    var keys = Object.keys(matrix), L = 0, out = {};
    keys.forEach(function (k) { L = Math.max(L, matrix[k].length); out[k] = new Array(L).fill(null); });
    keys.forEach(function (k) { out[k] = new Array(L).fill(null); });
    for (var t = 0; t < L; t++) {
      var ks = keys.filter(function (k) { return t < matrix[k].length && ok(matrix[k][t]); });
      if (ks.length < minSectors) continue;
      var ms = meanStd(ks.map(function (k) { return matrix[k][t]; }));
      if (ms[1] === 0) continue;
      ks.forEach(function (k) { out[k][t] = (matrix[k][t] - ms[0]) / ms[1]; });
    }
    return out;
  }
  function tsZ(series, windowN, minObs) {
    if (windowN === undefined) windowN = 52;
    if (minObs === undefined) minObs = 26;
    return series.map(function (x, t) {
      if (!ok(x)) return null;
      var w = series.slice(Math.max(0, t - windowN + 1), t + 1).filter(ok);
      if (w.length < minObs) return null;
      var ms = meanStd(w);
      return ms[1] === 0 ? null : (x - ms[0]) / ms[1];
    });
  }
  function composite(zByH, weights) {
    var hs = Object.keys(weights), L = 0;
    hs.forEach(function (h) { L = Math.max(L, zByH[h].length); });
    var out = [];
    for (var t = 0; t < L; t++) {
      var s = 0, miss = false;
      hs.forEach(function (h) { var v = zByH[h][t]; if (!ok(v)) miss = true; else s += weights[h] * v; });
      out.push(miss ? null : s);
    }
    return out;
  }
  function rank(values, ties) {
    var valid = values.filter(ok);
    return values.map(function (v) {
      if (!ok(v)) return null;
      var gt = 0, eq = 0;
      valid.forEach(function (u) { if (u > v) gt++; else if (u === v) eq++; });
      return ties === 'avg' ? gt + (eq + 1) / 2 : gt + 1;
    });
  }
  function hysteresis(raw, confirm) {
    if (confirm === undefined) confirm = 2;
    var st = [], du = [], cur = null, cand = null, cnt = 0, d = 0;
    raw.forEach(function (r) {
      if (r === null || r === undefined) { cur = cand = null; cnt = d = 0; st.push(null); du.push(null); return; }
      if (cur === null) { cur = r; cand = null; cnt = 0; d = 1; }
      else if (r === cur) { cand = null; cnt = 0; d++; }
      else {
        cnt = (r === cand) ? cnt + 1 : 1; cand = r;
        if (cnt >= confirm) { cur = r; cand = null; cnt = 0; d = 1; } else d++;
      }
      st.push(cur); du.push(d);
    });
    return { states: st, durations: du };
  }
  return { ema: ema, xsZ: xsZ, tsZ: tsZ, composite: composite, rank: rank, hysteresis: hysteresis };
});
