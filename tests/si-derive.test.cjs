'use strict';
const assert = require('assert');
const path = require('path');
const D = require('../Sector-Intelligence/app/si-derive.js');
const V = require('./si-derive-vectors.json');
const E = V.expected, EPS = 1e-9;
function eq(a, b, name) {
  assert.strictEqual(a.length, b.length, name + ' length');
  a.forEach((x, i) => {
    if (b[i] === null || x === null) assert.strictEqual(x, b[i], name + '[' + i + ']');
    else assert.ok(Math.abs(x - b[i]) < EPS, name + '[' + i + '] ' + x + ' vs ' + b[i]);
  });
}
eq(D.ema(V.series, 6), E.ema6, 'ema6');
eq(D.ema(V.series, 13, 0), E.ema13_gap0, 'ema13_gap0');
const z = D.xsZ(V.matrix, 8);
Object.keys(E.xsz).forEach(k => eq(z[k], E.xsz[k], 'xsz ' + k));
eq(D.tsZ(V.series, 20, 10), E.tsz, 'tsz');
eq(D.composite(V.zh, V.weights), E.composite, 'composite');
eq(D.rank(V.rank_values, 'min'), E.rank_min, 'rank_min');
eq(D.rank(V.rank_values, 'avg'), E.rank_avg, 'rank_avg');
[[2, E.hyst2], [3, E.hyst3]].forEach(([c, e]) => {
  const h = D.hysteresis(V.raw_states, c);
  assert.deepStrictEqual(h.states, e[0], 'hyst states ' + c);
  assert.deepStrictEqual(h.durations, e[1], 'hyst dur ' + c);
});
console.log('si-derive JS khớp Python: OK');
