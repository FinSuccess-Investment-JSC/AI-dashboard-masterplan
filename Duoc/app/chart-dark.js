// Chế độ tối cho mọi chart Chart.js (11/12/2026). Màu trục, lưới, legend và series navy được nhiều module đặt cứng
// cho nền trắng → trên nền tối (#161616) gần như không thấy. Plugin này chỉ chạy khi html[data-theme="dark"]:
// đổi các màu tối/nhạt quen thuộc sang bản sáng tương ứng, lưu màu gốc để trả lại nguyên vẹn khi về chế độ sáng.
// Không đổi dữ liệu, loại chart hay màu series khác. Nguồn duy nhất: assets/chart-dark.js → <Ngành>/app/.
(function () {
  'use strict';
  if (window.__fsChartDark) return; window.__fsChartDark = 1;
  var dark = function () { return document.documentElement.dataset.theme === 'dark'; };
  var norm = function (c) { return typeof c === 'string' ? c.trim().toLowerCase() : c; };
  var SERIES = {'#1d2678': '#8D9BF0', '#2938a8': '#7F8FF0', '#4354b7': '#95A3F2', '#303540': '#D4D4D4', '#334155': '#D4D4D4'};
  var TEXT = {'#64748b': '#A3A3A3', '#334155': '#D4D4D4', '#596272': '#A3A3A3', '#465064': '#A3A3A3', '#303540': '#D4D4D4', '#1d2678': '#C7CEF7', '#0f172a': '#E5E5E5', '#475569': '#A3A3A3', '#6b7280': '#A3A3A3', '#666': '#A3A3A3', '#666666': '#A3A3A3'};
  var GRID = {'#eef0f6': '#2A2A2A', '#e8ebf3': '#2A2A2A', '#e9ecf3': '#2A2A2A', '#d6dde8': '#333333', '#e3e8f0': '#2A2A2A', '#dce1e9': '#2A2A2A', '#e5e7eb': '#2A2A2A', '#eef1f6': '#2A2A2A', '#f1f5f9': '#2A2A2A'};
  var ORIG = '__fsOrig';
  function swap(obj, key, map, on) {
    if (!obj || typeof obj !== 'object') return;
    var store = obj[ORIG] || (Object.defineProperty(obj, ORIG, {value: {}, enumerable: false}), obj[ORIG]);
    if (on) {
      var v = obj[key], m = typeof v === 'string' && map[norm(v)];
      if (m) { if (!(key in store)) store[key] = v; obj[key] = m; }
      else if (Array.isArray(v) && v.some(function (x) { return map[norm(x)]; })) { if (!(key in store)) store[key] = v.slice(); obj[key] = v.map(function (x) { return map[norm(x)] || x; }); }
    } else if (key in store) { obj[key] = store[key]; delete store[key]; }
  }
  function apply(chart) {
    var on = dark(), o = chart.options || {}, d = (chart.data && chart.data.datasets) || [];
    d.forEach(function (ds) { ['borderColor', 'backgroundColor', 'pointBackgroundColor', 'pointBorderColor'].forEach(function (k) { swap(ds, k, SERIES, on); }); });
    var sc = o.scales || {};
    Object.keys(sc).forEach(function (k) { var s = sc[k] || {}; swap(s.ticks, 'color', TEXT, on); swap(s.title, 'color', TEXT, on); swap(s.grid, 'color', GRID, on); swap(s.border, 'color', GRID, on); });
    var pl = o.plugins || {};
    if (pl.legend && pl.legend.labels) swap(pl.legend.labels, 'color', TEXT, on);
    if (pl.title) swap(pl.title, 'color', TEXT, on);
  }
  function ready(C) {
    C.register({id: 'fsChartDark', beforeUpdate: apply});
    var sync = function () {
      if (C.defaults) { if (dark()) { C.defaults.__fsc = C.defaults.__fsc || [C.defaults.color, C.defaults.borderColor]; C.defaults.color = '#A3A3A3'; C.defaults.borderColor = '#2A2A2A'; } else if (C.defaults.__fsc) { C.defaults.color = C.defaults.__fsc[0]; C.defaults.borderColor = C.defaults.__fsc[1]; } }
      var all = C.instances || {}; Object.keys(all).forEach(function (k) { try { all[k].update('none'); } catch (e) { /* chart đã hủy */ } });
    };
    sync();
    new MutationObserver(sync).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  }
  var n = 0; (function wait() { if (window.Chart && window.Chart.register) return ready(window.Chart); if (n++ < 200) setTimeout(wait, 100); })();
})();
