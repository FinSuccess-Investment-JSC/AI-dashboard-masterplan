/* SI ext · store trạng thái dùng chung (pub/sub, localStorage, URL query). Không đụng SI.state của si-core. */
(function (root) {
  'use strict';
  var EXT = root.SI_EXT = root.SI_EXT || {specs: [], controls: [], loaders: {}};
  var KEY = 'si_ext_v1', QP = 'six_';
  var OPTS = {
    timeRange: ['26W', '52W', '2Y', '3Y', '5Y', 'All'],
    rsWindow: ['4W', '13W', '26W', '52W', 'Composite'],
    smoothing: ['Raw', 'EMA4', 'EMA6', 'EMA8', 'EMA13', 'EMA26'],
    metricMode: ['Raw', 'Z-score', 'Percentile', 'Rank'],
    sectorMode: ['Leaders', 'Laggards', 'Improving', 'Deteriorating', 'Custom'],
    historyMode: ['Historical', 'Current'],
    rawOverlay: ['Off', 'On']
  };
  var DEFAULTS = {timeRange: '52W', rsWindow: 'Composite', smoothing: 'EMA6', metricMode: 'Z-score', sectorMode: 'Leaders', historyMode: 'Historical', topN: 5, customSectors: [], benchmark: 'VNINDEX', rawOverlay: 'Off'};
  var WEEKS = {'26W': 26, '52W': 52, '2Y': 104, '3Y': 156, '5Y': 260, 'All': 1e9};
  var FILTER_LABEL = {smoothing: 'Làm mượt', metricMode: 'Chuẩn hóa', rsWindow: 'Cửa sổ RS', sectorMode: 'Chọn ngành', rawOverlay: 'Đường raw', timeRange: 'Khung thời gian', benchmark: 'Chỉ số so sánh'};
  var cur = {}, subs = [], ls = null;
  try { ls = root.localStorage || null; } catch (e) { ls = null; }

  function valid(k, v) {
    if (k === 'topN') return typeof v === 'number' && v >= 1 && v <= 28;
    if (k === 'customSectors') return Array.isArray(v) && v.every(function (x) { return typeof x === 'string'; });
    if (k === 'benchmark') return typeof v === 'string' && v.length > 0;
    return OPTS[k] ? OPTS[k].indexOf(v) >= 0 : false;
  }
  function clone(v) { return Array.isArray(v) ? v.slice() : v; }
  function init() {
    cur = {}; Object.keys(DEFAULTS).forEach(function (k) { cur[k] = clone(DEFAULTS[k]); });
    var o = {};
    try { o = JSON.parse((ls && ls.getItem(KEY)) || '{}') || {}; } catch (e) { o = {}; }
    Object.keys(o).forEach(function (k) { if (k in DEFAULTS && valid(k, o[k])) cur[k] = o[k]; });
    try {
      var q = new URLSearchParams((root.location && root.location.search) || '');
      Object.keys(DEFAULTS).forEach(function (k) {
        var s = q.get(QP + k); if (s == null) return;
        var v = k === 'customSectors' ? (s ? s.split(',') : []) : k === 'topN' ? +s : s;
        if (valid(k, v)) cur[k] = v;
      });
    } catch (e) { /* không có URL */ }
  }
  function persist() {
    try { if (ls) ls.setItem(KEY, JSON.stringify(cur)); } catch (e) { /* chỉ phiên này */ }
    try {
      if (root.history && root.history.replaceState && root.location) {
        var u = new URL(root.location.href), q = u.searchParams;
        Object.keys(DEFAULTS).forEach(function (k) {
          var v = cur[k], d = DEFAULTS[k], same = Array.isArray(v) ? v.join() === d.join() : v === d;
          if (same) q.delete(QP + k); else q.set(QP + k, Array.isArray(v) ? v.join(',') : String(v));
        });
        root.history.replaceState(root.history.state, '', u.pathname + (q.toString() ? '?' + q : '') + u.hash);
      }
    } catch (e) { /* bỏ qua */ }
  }
  function emit(changed) { subs.slice().forEach(function (f) { try { f(changed, cur); } catch (e) { if (root.console) console.error(e); } }); }

  var state = {
    OPTIONS: OPTS, DEFAULTS: DEFAULTS, FILTER_LABEL: FILTER_LABEL,
    get: function (k) { return k == null ? Object.assign({}, cur) : clone(cur[k]); },
    /* set('smoothing','EMA8') hoặc set({smoothing:'EMA8', ...}); giá trị sai bị bỏ qua. Trả về danh sách khóa đã đổi. */
    set: function (k, v) {
      var patch = typeof k === 'object' ? k : {[k]: v}, ch = [];
      Object.keys(patch).forEach(function (key) {
        var nv = patch[key];
        if (!(key in DEFAULTS) || !valid(key, nv)) return;
        if (JSON.stringify(cur[key]) === JSON.stringify(nv)) return;
        cur[key] = clone(nv); ch.push(key);
      });
      if (ch.length) { persist(); emit(ch); }
      return ch;
    },
    reset: function () { try { if (ls) ls.setItem(KEY, '{}'); } catch (e) { /* bỏ qua */ } cur = {}; Object.keys(DEFAULTS).forEach(function (k) { cur[k] = clone(DEFAULTS[k]); }); persist(); emit(Object.keys(DEFAULTS)); },
    subscribe: function (fn) { subs.push(fn); return function () { subs = subs.filter(function (f) { return f !== fn; }); }; },
    /* số tuần của khung thời gian */
    rangeWeeks: function (r) { return WEEKS[r || cur.timeRange]; },
    /* spec.supports = ['smoothing','metricMode',...]. Trả về giá trị áp thật + danh sách bộ lọc không hỗ trợ (để mờ/tooltip). */
    effective: function (spec) {
      var sup = (spec && spec.supports) || [], eff = {}, ignored = [];
      ['smoothing', 'metricMode', 'rsWindow', 'rawOverlay', 'sectorMode', 'benchmark'].forEach(function (k) {
        if (sup.indexOf(k) >= 0) eff[k] = clone(cur[k]);
        else { eff[k] = clone(DEFAULTS[k]); if (JSON.stringify(cur[k]) !== JSON.stringify(DEFAULTS[k])) ignored.push(k); }
      });
      eff.timeRange = cur.timeRange; /* khung thời gian luôn áp dụng (chỉ hiển thị) */
      return {values: eff, ignored: ignored};
    },
    supports: function (spec, k) { return !!(spec && spec.supports && spec.supports.indexOf(k) >= 0); },
    unsupportedReason: function (k) { return FILTER_LABEL[k] + ' không áp dụng cho chart này (chart không khai báo hỗ trợ); chart hiển thị theo cấu hình riêng.'; },
    /* màu ngành cố định: chỉ đọc từ SI hiện có */
    colorOf: function (key) { var SI = root.SI; return SI && SI.colorOf ? SI.colorOf(key) : '#8A94A6'; },
    _reinit: init
  };
  init();
  EXT.state = state;
  if (typeof module !== 'undefined' && module.exports) module.exports = state;
})(typeof window !== 'undefined' ? window : globalThis);
