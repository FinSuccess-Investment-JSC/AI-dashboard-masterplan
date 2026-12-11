/* SI ext · nạp lười derived / flowbreadth / smoothing-backtest + tiện ích cửa sổ thời gian. */
(function (root) {
  'use strict';
  var EXT = root.SI_EXT = root.SI_EXT || {specs: [], controls: [], loaders: {}};
  var BASE = '../data/sector-intel/';
  var DEFS = {
    derived: {file: 'derived.js', global: 'SECTOR_INTEL_DERIVED', schema: /^sector-intel-derived\//},
    flowbreadth: {file: 'flowbreadth.js', global: 'SECTOR_INTEL_FB', schema: /^sector-intel-(fb|flowbreadth)/},
    smb: {file: 'smoothing-backtest.js', global: 'SECTOR_INTEL_SMB', schema: /^sector-intel-(smb|smoothing)/},
    /* Heatmap sức mạnh ngành (percentile): strength.js do build_sector_strength.py; backtest và insights có thể không kèm weeks nên loose = không bắt buộc weeks (có thì vẫn kiểm tra). */
    strength: {file: 'strength.js', global: 'SI_STRENGTH', schema: /^si-strength\//},
    strengthbt: {file: 'strength-backtest.js', global: 'SI_STRENGTH_BT', schema: /^si-strength/, loose: true},
    strengthins: {file: 'strength-insights.js', global: 'SI_STRENGTH_INS', schema: /^si-strength/, loose: true}
  };
  var cache = {}, status = {}, inject = null;
  function nWeeks() { var SI = root.SI; return SI && SI.N ? SI.N : (root.SECTOR_INTEL && root.SECTOR_INTEL.weeks ? root.SECTOR_INTEL.weeks.length : null); }
  function weekIds() { var SI = root.SI; if (SI && SI.weeks) return SI.weeks; var w = root.SECTOR_INTEL && root.SECTOR_INTEL.weeks; return w ? w.map(function (x) { return typeof x === 'string' ? x : x.id; }) : null; }

  /* Kiểm tra: schema, weeks khớp SI, mọi mảng trong series dài đúng số tuần. Trả về mảng lỗi (rỗng = hợp lệ). */
  function validate(name, d) {
    var def = DEFS[name], err = [];
    if (!d || typeof d !== 'object') return ['dữ liệu rỗng'];
    if (def.schema && !(typeof d.schema === 'string' && def.schema.test(d.schema))) err.push('schema lạ: ' + d.schema);
    var N = nWeeks(), W = Array.isArray(d.weeks) ? d.weeks.length : null;
    if (def.loose) { /* weeks tùy chọn, không ép khớp SI */ } else if (W == null) err.push('thiếu weeks'); else if (N != null && W !== N) err.push('số tuần ' + W + ' ≠ ' + N + ' của sector-intel');
    else { var ids = weekIds(); if (ids && d.weeks[W - 1] !== ids[W - 1]) err.push('tuần cuối lệch: ' + d.weeks[W - 1] + ' ≠ ' + ids[W - 1]); }
    if (W != null && d.series && typeof d.series === 'object') {
      var bad = 0, first = '';
      Object.keys(d.series).forEach(function (m) { var s = d.series[m]; if (s && typeof s === 'object' && !Array.isArray(s)) Object.keys(s).forEach(function (k) { if (Array.isArray(s[k]) && s[k].length !== W) { bad++; if (!first) first = m + '.' + k + '(' + s[k].length + ')'; } }); });
      if (bad) err.push(bad + ' mảng sai độ dài, vd ' + first);
    }
    return err;
  }
  function scriptInsert(url) {
    return new Promise(function (res, rej) {
      var s = root.document.createElement('script'); s.src = url; s.async = true;
      s.onload = function () { res(); }; s.onerror = function () { rej(new Error('không tải được ' + url)); };
      root.document.head.appendChild(s);
    });
  }
  /* load('derived') -> Promise<{ok, data, reason}>; không bao giờ reject. */
  function load(name, o) {
    o = o || {}; var def = DEFS[name];
    if (!def) return Promise.resolve({ok: false, data: null, reason: 'không rõ nguồn ' + name});
    if (cache[name]) return cache[name];
    status[name] = 'loading';
    var url = (o.base || BASE) + def.file + (o.v ? '?v=' + o.v : '');
    var existing = root[def.global];
    var p = (existing ? Promise.resolve() : (inject || scriptInsert)(url)).then(function () {
      var d = root[def.global];
      if (!d) throw new Error('file nạp xong nhưng không thấy window.' + def.global);
      var err = validate(name, d);
      if (err.length) { status[name] = 'error'; return {ok: false, data: d, reason: 'Chưa có dữ liệu hợp lệ: ' + err.join('; ')}; }
      status[name] = 'ready'; return {ok: true, data: d, reason: ''};
    }).catch(function (e) { status[name] = 'error'; delete cache[name]; return {ok: false, data: null, reason: 'Chưa có dữ liệu: ' + (e && e.message || e) + ' (nguồn ' + def.file + ' chưa được tạo hoặc không truy cập được)'}; });
    cache[name] = p; return p;
  }
  /* Gắn vào khung chart: hiện trạng thái đang tải / lỗi, gọi render(data) khi sẵn sàng. host: Element. */
  function mount(host, name, render) {
    host.innerHTML = '<div class="si-nodata"><b>Đang tải dữ liệu…</b></div>';
    return load(name).then(function (r) {
      if (!r.ok) { host.innerHTML = '<div class="si-nodata data-gap"><b>Chưa có dữ liệu:</b> ' + String(r.reason).replace(/^Chưa có dữ liệu:?\s*/, '').replace(/[<>&]/g, '') + '</div>'; return r; }
      host.innerHTML = ''; render(r.data, host); return r;
    });
  }

  /* ---- tiện ích cửa sổ thời gian (chỉ hiển thị; không đổi tính toán) ---- */
  var RW = {'26W': 26, '52W': 52, '2Y': 104, '3Y': 156, '5Y': 260, 'All': 1e9};
  /* windowByRange(weeks, range, endIdx?) -> [i0,i1] chỉ số (gồm cả hai đầu); weeks là mảng id hoặc số tuần. */
  function windowByRange(weeks, range, endIdx) {
    var N = Array.isArray(weeks) ? weeks.length : weeks, end = endIdx == null ? N - 1 : Math.min(endIdx, N - 1), n = RW[range] || RW['52W'];
    return [Math.max(0, end - Math.min(n, N) + 1), end];
  }
  function isoWeekMonday(id) {
    var m = /^(\d{4})-W(\d{2})$/.exec(id); if (!m) return null;
    var y = +m[1], w = +m[2], jan4 = Date.UTC(y, 0, 4), dow = (new Date(jan4).getUTCDay() + 6) % 7;
    return new Date(jan4 - dow * 864e5 + (w - 1) * 7 * 864e5);
  }
  /* monthEndDownsample(weeks, [i0,i1]) -> chỉ số tuần cuối cùng của mỗi tháng (theo thứ Sáu của tuần) + luôn giữ tuần cuối. */
  function monthEndDownsample(weeks, win) {
    var i0 = win ? win[0] : 0, i1 = win ? win[1] : weeks.length - 1, out = [], lastM = null, lastI = null;
    for (var i = i0; i <= i1; i++) {
      var d = isoWeekMonday(typeof weeks[i] === 'string' ? weeks[i] : weeks[i].id); if (!d) continue;
      var f = new Date(d.getTime() + 4 * 864e5), m = f.getUTCFullYear() * 12 + f.getUTCMonth();
      if (lastM != null && m !== lastM) out.push(lastI);
      lastM = m; lastI = i;
    }
    if (lastI != null) out.push(lastI);
    return out;
  }
  /* Khung >3 năm thì rút gọn theo tháng để nhẹ chart; <=3 năm giữ nguyên theo tuần. */
  function displayIndices(weeks, range, endIdx) {
    var w = windowByRange(weeks, range, endIdx), n = w[1] - w[0] + 1;
    if (n > 156) return monthEndDownsample(weeks, w);
    var a = []; for (var i = w[0]; i <= w[1]; i++) a.push(i); return a;
  }
  /* alignToWeeks(srcWeeks, srcValues, dstWeeks) -> mảng theo dstWeeks; tuần thiếu = null (không nội suy). */
  function alignToWeeks(srcWeeks, vals, dst) {
    var m = {}; srcWeeks.forEach(function (w, i) { m[typeof w === 'string' ? w : w.id] = vals[i]; });
    return dst.map(function (w) { var v = m[typeof w === 'string' ? w : w.id]; return v == null || (typeof v === 'number' && !isFinite(v)) ? null : v; });
  }
  var api = {load: load, mount: mount, validate: validate, status: function (n) { return status[n] || 'idle'; }, windowByRange: windowByRange, monthEndDownsample: monthEndDownsample, displayIndices: displayIndices, alignToWeeks: alignToWeeks, DEFS: DEFS,
    _setInjector: function (f) { inject = f; }, _reset: function () { cache = {}; status = {}; }};
  EXT.loader = api; EXT.loaders = Object.assign(EXT.loaders || {}, {derived: function () { return load('derived'); }, flowbreadth: function () { return load('flowbreadth'); }, smb: function () { return load('smb'); }, strength: function () { return load('strength'); }, strengthbt: function () { return load('strengthbt'); }, strengthins: function () { return load('strengthins'); }});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
