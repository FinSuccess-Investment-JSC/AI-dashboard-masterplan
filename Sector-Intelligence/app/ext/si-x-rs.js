/* SI ext · chart nhóm A, B, D, F, G (11/12/2026): Z sức mạnh-score, bump hạng đã làm mượt, momentum, rotation, price vs money flow.
   Đăng ký vào window.SI_EXT.specs (cùng định dạng spec của si-specs.js). Cần: si-core, si-draw, ext/si-x-state, ext/si-x-labels, ext/si-x-controls (tùy chọn) và data/sector-intel/derived.js.
   Không tự tính lại số: đọc window.SECTOR_INTEL_DERIVED (scripts/build_sector_derived.py). Thiếu dữ liệu -> {empty: lý do}. Không nội suy, không look-ahead. */
(function (root) {
  'use strict';
  var EXT = root.SI_EXT = root.SI_EXT || {specs: [], controls: [], loaders: {}};
  EXT.specs = EXT.specs || [];
  var NS_SRC = 'Widata: giá điều chỉnh, GTGD khớp lệnh theo tuần; FinSuccess tính (derived.json, EMA/Z-score một chiều, không look-ahead)';
  var NEED = 'chưa nạp data/sector-intel/derived.js (window.SECTOR_INTEL_DERIVED)';
  var INK = 'var(--si-ink)', MUTE = 'var(--si-mute)', GRID = 'var(--si-grid)', FONT = 'Inter,Arial,sans-serif';
  var SI = function () { return root.SI; };
  var D = function () { return root.SECTOR_INTEL_DERIVED || null; };
  var ST = function () { return EXT.state; };
  var isNum = function (v) { return typeof v === 'number' && isFinite(v); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var nf = function (v, dp) { return isNum(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: dp == null ? 1 : dp, maximumFractionDigits: dp == null ? 1 : dp}) : '–'; };
  var zf = function (v, dp) { return isNum(v) ? (v > 0.0049 ? '+' : v < -0.0049 ? '−' : '') + nf(Math.abs(v), dp == null ? 2 : dp) : '–'; };
  var miss = function (what) { return {empty: what}; };
  var der = function (name) { var d = D(); return (d && d.series && d.series[name]) || null; };
  var lastValid = function (a, i1) { for (var i = i1; i >= 0; i--) if (isNum(a[i])) return i; return -1; };
  var noData = 'Không có điểm dữ liệu trong khoảng thời gian đã chọn.';

  /* ---------- tiện ích vẽ (bản gọn của si-draw; cùng token màu) ---------- */
  var T = function (x, y, s, o) { o = o || {}; return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + (o.s || 11) + '" font-weight="' + (o.w || 500) + '" fill="' + (o.c || MUTE) + '" text-anchor="' + (o.a || 'middle') + '"' + (o.extra || '') + '>' + esc(s) + '</text>'; };
  function box(W, H, m, i0, i1) { var b = Object.assign({l: 50, r: 16, t: 12, b: 26}, m); b.W = W; b.H = H; b.w = W - b.l - b.r; b.h = H - b.t - b.b; b.i0 = i0; b.i1 = i1; b.x = function (i) { return b.l + (i1 === i0 ? b.w / 2 : (i - i0) / (i1 - i0) * b.w); }; return b; }
  function xTicks(i0, i1) {
    var S = SI(), span = i1 - i0, step = span <= 30 ? 1 : span <= 80 ? 2 : span <= 140 ? 3 : span <= 300 ? 6 : 12, out = [], last = null;
    for (var i = i0; i <= i1; i++) { var d = S.dates[i]; if (!d) continue; var m = d.getUTCMonth(), y = d.getUTCFullYear(), k = y * 12 + m; if (k !== last) { last = k; if (step === 12 ? m === 0 : m % step === 0) out.push({i: i, label: step === 12 ? String(y) : String(m + 1).padStart(2, '0') + '/' + String(y).slice(2)}); } }
    return out;
  }
  function xAxis(b, grid, yBottom) {
    var all = xTicks(b.i0, b.i1), k = Math.max(1, Math.ceil(all.length * 56 / Math.max(1, b.w))), yb = yBottom == null ? b.t + b.h : yBottom;
    return all.filter(function (t, n) { return n % k === 0; }).map(function (t) { var x = b.x(t.i).toFixed(1); return (grid ? '<line x1="' + x + '" x2="' + x + '" y1="' + b.t + '" y2="' + (b.t + b.h) + '" stroke="' + GRID + '" stroke-width="1" opacity=".5"/>' : '') + (yBottom != null || grid !== 'none' ? T(b.x(t.i), yb + 16, t.label) : ''); }).join('');
  }
  function path(arr, i0, i1, X, Y) { var d = '', pen = false; for (var i = i0; i <= i1; i++) { var v = arr[i]; if (!isNum(v)) { pen = false; continue; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; } return d; }
  function tipRow(color, name, val, extra) { return '<div class="r"><i style="background:' + color + '"></i><span>' + esc(name) + '</span><b>' + esc(val) + '</b>' + (extra ? '<small style="color:' + MUTE + ';margin-left:6px">' + esc(extra) + '</small>' : '') + '</div>'; }
  function nameLink(key, label, x, y, o) {
    o = o || {}; var href = SI().hrefOf(key), txt = '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + (o.s || 11.5) + '" font-weight="650" fill="' + (o.c || INK) + '" text-anchor="' + (o.a || 'start') + '" style="pointer-events:auto;cursor:' + (href ? 'pointer' : 'default') + '">' + esc(label) + (o.suffix ? '<tspan font-weight="500" fill="' + MUTE + '"> ' + esc(o.suffix) + '</tspan>' : '') + '</text>';
    return href ? '<a href="' + esc(href) + '"><title>Mở dashboard ' + esc(label) + '</title>' + txt + '</a>' : txt;
  }
  /* Nhãn cuối đường không chồng: dùng layoutEndLabels của U1 nếu có, nếu không đẩy tuần tự. */
  function endLabels(items, b, gap) {
    gap = gap || 13; if (!items.length) return '';
    var L = EXT.labels, ys;
    if (L && L.layoutEndLabels) ys = L.layoutEndLabels(items.map(function (o) { return {key: o.key, y: o.y}; }), {minGap: gap, top: b.t + 6, bottom: b.t + b.h + 4}).map(function (r) { return r.y; });
    else { var ord = items.map(function (o, i) { return i; }).sort(function (a, c) { return items[a].y - items[c].y; }), last = -1e9; ys = []; ord.forEach(function (i) { ys[i] = Math.max(items[i].y, last + gap); last = ys[i]; }); }
    var avail = Math.max(6, Math.floor((b.W - (b.l + b.w) - 14) / 6.3));
    return items.map(function (o, i) {
      var sfx = o.suffix ? o.suffix.length + 1 : 0, mx = Math.max(5, Math.min(22, avail - sfx)), nm = L && L.shortName ? L.shortName(o.label, mx) : (o.label.length > mx ? o.label.slice(0, mx - 1) + '…' : o.label), ly = ys[i];
      return (Math.abs(ly - o.y) > 2 ? '<path d="M' + (b.l + b.w).toFixed(1) + ' ' + o.y.toFixed(1) + 'L' + (b.l + b.w + 6).toFixed(1) + ' ' + ly.toFixed(1) + '" stroke="' + o.color + '" stroke-width="1" opacity=".5" fill="none"/>' : '') + nameLink(o.key, nm, b.l + b.w + 8, ly + 4, {c: o.color, suffix: o.suffix});
    }).join('');
  }
  function legendOf(list) { return list.map(function (s) { return {key: s.key, label: s.label, color: s.color}; }); }
  function emph(c, key) { return c.hl && c.hl.size ? (c.hl.has(key) ? {o: 1, w: 2.8} : {o: .14, w: 1.2}) : {o: 1, w: 2}; }

  /* ---------- trạng thái dùng chung ---------- */
  function eff(c) { var S = ST(); return S ? S.effective(c.spec).values : {smoothing: 'EMA6', rsWindow: 'Composite', metricMode: 'Z-score', sectorMode: 'Leaders', rawOverlay: 'Off'}; }
  function gget(k, def) { var S = ST(); return S ? S.get(k) : def; }
  var smN = function (sm) { var m = /^EMA(\d+)$/.exec(sm || ''); return m ? +m[1] : null; };
  var smLabel = function (sm) { var n = smN(sm); return n ? 'EMA ' + n + ' tuần' : 'chưa làm mượt (raw)'; };
  /* Z sức mạnh theo cửa sổ + làm mượt. Composite: rs_z_raw | rs_z_ema{n}. Đơn: rs_z{h} | rs_z{h}_ema6 (derived chỉ có EMA 6 cho cửa sổ đơn). */
  function zMap(win, sm) {
    var n = smN(sm), name, rawName;
    if (!win || win === 'Composite') { rawName = 'rs_z_raw'; name = n == null ? rawName : 'rs_z_ema' + n; }
    else { var h = parseInt(win, 10); rawName = 'rs_z' + h; name = n == null ? rawName : 'rs_z' + h + '_ema6'; }
    var m = der(name); if (!m) return {map: null, why: 'derived.series.' + name + ' chưa có'};
    return {map: m, raw: der(rawName), name: name, note: (win && win !== 'Composite' && n != null && n !== 6) ? 'cửa sổ đơn chỉ có EMA 6' : ''};
  }
  function rankMap(sm) { var n = smN(sm); return der(n == null ? 'rank_raw' : (n === 6 ? 'rank_smoothed' : 'rank_smoothed_ema' + n)); }
  var winTxt = function (w) { return !w || w === 'Composite' ? 'Composite 4/13/26W' : w; };

  function lastIdx() { var S = SI(), d = D(), i = d && d.last_complete_week ? d.weeks.indexOf(d.last_complete_week) : -1; return i >= 0 ? i : S.lastIdx(); }
  /* Nhóm ngành hiển thị: dùng EXT.controlBar nếu có, nếu không top-N theo rank_smoothed. */
  function currentKeys(d, mode, n) {
    var CB = EXT.controlBar;
    if (CB && CB.selectSectors) return CB.selectSectors(d, {mode: mode, topN: n, custom: gget('customSectors', []), history: 'Current'});
    var rk = der('rank_smoothed') || {}, t = lastIdx(), ks = Object.keys(rk).filter(function (k) { return isNum(rk[k][t]); }).sort(function (a, b) { return mode === 'Laggards' ? rk[b][t] - rk[a][t] : rk[a][t] - rk[b][t]; });
    return {keys: ks.slice(0, n), perWeek: function () { return ks.slice(0, n); }, note: ''};
  }
  var labelOf = function (key) { return SI().dispLabel ? SI().dispLabel(key) : key; };
  var sectorOpts = function () { var d = D(), S = SI(); return ((d && d.sectors) || []).map(function (s) { return [s.key, S.label(s.key)]; }).sort(function (a, b) { return a[1].localeCompare(b[1], 'vi'); }); };
  var sectorCtl = {id: 'sector', label: 'Ngành', opts: sectorOpts, def: function () { var d = D(); if (!d) return ''; var k = currentKeys(d, 'Leaders', 1).keys[0]; return k || (sectorOpts()[0] || [])[0]; }};

  /* ======================= A · Z sức mạnh-score ======================= */
  function drawRsZ(c) {
    var d = D(), S = SI(); if (!d) return miss(NEED);
    var E = eff(c), isZ = E.metricMode !== 'Raw', zr = zMap(E.rsWindow, E.smoothing), map = isZ ? zr.map : der('rs_comp_raw');
    if (!map) return miss(isZ ? zr.why : 'derived.series.rs_comp_raw chưa có');
    var n = gget('topN', 5), sel = currentKeys(d, E.sectorMode, n), keys = sel.keys.filter(function (k) { return map[k]; });
    if (!keys.length) return miss('chưa chọn được ngành nào có Z sức mạnh-score (kiểm tra bộ lọc chọn ngành)');
    var v = S.view(), i0 = v[0], i1 = v[1], W = c.width(), H = c.H(500), b = box(W, H, {l: 52, r: W < 500 ? 108 : 160, t: 26, b: 28}, i0, i1);
    var showRaw = isZ && E.rawOverlay === 'On' && E.smoothing !== 'Raw' && zr.raw, lo = Infinity, hi = -Infinity;
    keys.forEach(function (k) { [map[k]].concat(showRaw ? [zr.raw[k] || []] : []).forEach(function (a) { for (var i = i0; i <= i1; i++) if (isNum(a[i])) { lo = Math.min(lo, a[i]); hi = Math.max(hi, a[i]); } }); });
    if (!isFinite(lo)) return miss(noData);
    var ticks, s = '';
    if (isZ) { lo = Math.min(-2.5, Math.floor((lo - .15) * 2) / 2); hi = Math.max(2.5, Math.ceil((hi + .15) * 2) / 2); var st = hi - lo > 9 ? 2 : 1; ticks = []; for (var z = Math.ceil(lo); z <= hi; z += st) ticks.push(z); } else { var nc = S.nice(lo, hi); lo = nc.lo; hi = nc.hi; ticks = nc.t; }
    var Y = function (val) { return b.t + (1 - (val - lo) / (hi - lo)) * b.h; };
    if (isZ) {
      var zb = EXT.labels && EXT.labels.zBands ? EXT.labels.zBands(Y, {yTop: b.t, yBottom: b.t + b.h, zMin: lo, zMax: hi}) : null;
      if (zb) zb.bands.forEach(function (bd) { s += '<rect x="' + b.l + '" y="' + bd.y0.toFixed(1) + '" width="' + b.w + '" height="' + (bd.y1 - bd.y0).toFixed(1) + '" fill="' + bd.fill + '"/>'; if (bd.y1 - bd.y0 > 15) s += T(b.l + 6, (bd.y0 + bd.y1) / 2 + 3.5, bd.label, {a: 'start', s: 10, c: MUTE, extra: ' opacity=".75"'}); });
      [-2, -1, 1, 2].forEach(function (zz) { if (zz >= lo && zz <= hi) s += '<line x1="' + b.l + '" x2="' + (b.l + b.w) + '" y1="' + Y(zz).toFixed(1) + '" y2="' + Y(zz).toFixed(1) + '" stroke="' + MUTE + '" stroke-width="1" stroke-dasharray="3 3" opacity=".55"/>'; });
    }
    ticks.forEach(function (tv) { s += (isZ ? '' : '<line x1="' + b.l + '" x2="' + (b.l + b.w) + '" y1="' + Y(tv).toFixed(1) + '" y2="' + Y(tv).toFixed(1) + '" stroke="' + GRID + '"/>') + T(b.l - 7, Y(tv) + 4, isZ ? (tv > 0 ? '+' : tv < 0 ? '−' : '') + Math.abs(tv) : nf(tv, 1), {a: 'end'}); });
    s += xAxis(b, true);
    if (lo < 0 && hi > 0) s += '<line x1="' + b.l + '" x2="' + (b.l + b.w) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="' + INK + '" stroke-width="1.2" opacity=".6"/>';
    s += T(b.l, 14, W < 500 ? (isZ ? 'Z sức mạnh · ' + smLabel(E.smoothing) : 'RS composite thô') : (isZ ? 'Z sức mạnh-score · ' + winTxt(E.rsWindow) + ' · ' + smLabel(E.smoothing) : 'RS composite thô (4/13/26W, chưa chuẩn hóa, chưa làm mượt)') + (zr.note && isZ ? ' · ' + zr.note : '') + (showRaw ? ' · nét mờ = raw' : ''), {a: 'start', s: 11, c: MUTE});
    var ends = [];
    keys.forEach(function (k) {
      var col = S.colorOf(k), e = emph(c, k), a = map[k];
      if (showRaw && zr.raw[k]) s += '<path d="' + path(zr.raw[k], i0, i1, b.x, Y) + '" fill="none" stroke="' + col + '" stroke-width="1" opacity=".3" stroke-linejoin="round"/>';
      s += '<path d="' + path(a, i0, i1, b.x, Y) + '" fill="none" stroke="' + col + '" stroke-width="' + e.w + '" stroke-linejoin="round" stroke-linecap="round" opacity="' + e.o + '"/>';
      var li = lastValid(a, i1); if (li >= i0) { s += '<circle cx="' + b.x(li).toFixed(1) + '" cy="' + Y(a[li]).toFixed(1) + '" r="3.2" fill="' + col + '" opacity="' + e.o + '"/>'; ends.push({key: k, label: labelOf(k), y: Y(a[li]), color: col, suffix: isZ ? zf(a[li], 1) : nf(a[li], 2)}); }
    });
    s += endLabels(ends, b);
    var rk = rankMap(E.smoothing), rawMap = zr.raw;
    return {
      svg: s, H: H, W: W, i0: i0, i1: i1, cells: [{l: b.l, w: b.w, t: b.t, h: b.h}], legend: [],
      csv: function () { var head = ['Tuần']; keys.forEach(function (k) { head.push(S.label(k) + (isZ ? ' · Z' : ' · composite thô')); if (isZ && rawMap) head.push(S.label(k) + ' · Z raw'); if (rk && isZ) head.push(S.label(k) + ' · hạng'); }); var rows = []; for (var i = i0; i <= i1; i++) { var r = [S.weeks[i]]; keys.forEach(function (k) { r.push(isNum(map[k][i]) ? +map[k][i].toFixed(4) : ''); if (isZ && rawMap) r.push(rawMap[k] && isNum(rawMap[k][i]) ? +rawMap[k][i].toFixed(4) : ''); if (rk && isZ) r.push(rk[k] && isNum(rk[k][i]) ? rk[k][i] : ''); }); rows.push(r); } return {head: head, rows: rows}; },
      tip: function (i) {
        var rows = keys.map(function (k) { return [k, map[k][i]]; }).filter(function (x) { return isNum(x[1]); }).sort(function (a, z) { return z[1] - a[1]; });
        return '<div class="h">' + esc(S.weekLabel(i)) + '</div>' + rows.map(function (x) { var k = x[0], rv = rawMap && rawMap[k] && rawMap[k][i], rr = rk && rk[k] && rk[k][i];
          return tipRow(S.colorOf(k), labelOf(k), (isZ ? 'Z ' + zf(x[1]) : nf(x[1], 2)), (isZ && isNum(rv) && E.smoothing !== 'Raw' ? 'raw ' + zf(rv) : '') + (isNum(rr) ? ' · hạng #' + rr : '')); }).join('') + (rows.length ? '' : '<div class="m">Thiếu dữ liệu tuần này</div>') + (isZ ? '<div class="m">Z chéo ngành trên toàn bộ ngành đủ điều kiện; vùng Z chỉ để mô tả.</div>' : '');
      }
    };
  }

  /* ======================= B · Bump hạng từ điểm đã làm mượt ======================= */
  function drawBump(c) {
    var d = D(), S = SI(); if (!d) return miss(NEED);
    var E = eff(c), sm = E.smoothing, pct = E.metricMode === 'Percentile', rk = rankMap(sm), zr = zMap('Composite', sm);
    if (!rk) return miss('derived.series.rank_* chưa có cho ' + sm);
    var nElig = d.n_eligible || [], hist = gget('historyMode', 'Historical') !== 'Current', mode = E.sectorMode, topN = gget('topN', 5);
    var v = S.view(), i0 = v[0], i1 = v[1], W = c.width(), H = c.H(c.spec.h || 500), b = box(W, H, {l: 44, r: W < 500 ? 108 : 160, t: 40, b: 28}, i0, i1);
    var N = 0; for (var i = i0; i <= i1; i++) N = Math.max(N, nElig[i] || 0); if (!N) return miss(noData);
    var allKeys = Object.keys(rk), sel = currentKeys(d, mode, topN), keysCur = sel.keys.filter(function (k) { return rk[k]; });
    var member = null, keys, histMode = hist && mode !== 'Custom';
    if (histMode) {
      var mom = der('mom4') || {}, CB = EXT.controlBar;
      member = function (k, t) {
        var r = rk[k] && rk[k][t], nn = nElig[t]; if (!isNum(r) || !nn) return false;
        if (mode === 'Leaders') return r <= topN; if (mode === 'Laggards') return r > nn - topN;
        return CB && CB.selectSectors ? CB.selectSectors(d, {mode: mode, topN: topN, history: 'Historical'}).perWeek(t).indexOf(k) >= 0 : false;
      };
      keys = allKeys.filter(function (k) { for (var t = i0; t <= i1; t++) if (member(k, t)) return true; return false; });
    } else keys = keysCur;
    if (!keys.length) return miss('không có ngành nào thuộc nhóm đã chọn trong khoảng xem');
    var val = function (a, t) { var r = a && a[t]; if (!isNum(r)) return null; if (!pct) return r; var nn = nElig[t]; return nn > 1 ? (nn - r) / (nn - 1) * 100 : null; };
    var series = {}, rawS = {}, showRaw = E.rawOverlay === 'On' && sm !== 'Raw', rr = der('rank_raw');
    keys.forEach(function (k) { series[k] = rk[k].map(function (r, t) { return histMode && !member(k, t) ? null : val(rk[k], t); }); if (showRaw && rr && rr[k]) rawS[k] = rr[k].map(function (r, t) { return histMode && !member(k, t) ? null : val(rr[k], t); }); });
    var lo, hi, Y, ticks = [], s = '';
    if (pct) { lo = 0; hi = 100; Y = function (x) { return b.t + (1 - (x - lo) / (hi - lo)) * b.h; }; ticks = [0, 25, 50, 75, 100]; }
    else {
      lo = 1; hi = N; if (histMode && mode === 'Leaders') hi = Math.min(N, topN); if (histMode && mode === 'Laggards') lo = Math.max(1, N - topN + 1);
      var pad = .45, y0 = lo - pad, y1 = hi + pad; Y = function (r) { return b.t + (r - y0) / (y1 - y0) * b.h; };
      var span = hi - lo + 1, st = span > 20 ? 5 : span > 10 ? 2 : 1; for (var r = lo; r <= hi; r++) if (r === lo || r === hi || (r - lo) % st === 0) ticks.push(r);
    }
    var q = Math.max(1, Math.ceil(N / 4));
    if (pct) { s += '<rect x="' + b.l + '" y="' + Y(100) + '" width="' + b.w + '" height="' + (Y(75) - Y(100)).toFixed(1) + '" fill="#2E9E5B" opacity=".10"/><rect x="' + b.l + '" y="' + Y(25).toFixed(1) + '" width="' + b.w + '" height="' + (Y(0) - Y(25)).toFixed(1) + '" fill="#D64545" opacity=".09"/>' + T(b.l + 6, Y(100) + 12, 'Top 25%', {a: 'start', s: 10.5, c: '#2E7D4F', w: 650}) + T(b.l + 6, Y(0) - 5, 'Bottom 25%', {a: 'start', s: 10.5, c: '#B23B3B', w: 650}); }
    else {
      if (lo <= q) s += '<rect x="' + b.l + '" y="' + (Y(lo) - 8).toFixed(1) + '" width="' + b.w + '" height="' + (Y(Math.min(q, hi)) - Y(lo) + 16).toFixed(1) + '" fill="#2E9E5B" opacity=".10"/>' + T(b.l + 6, Y(lo) - 1, 'Top 25% (hạng 1–' + q + ')', {a: 'start', s: 10.5, c: '#2E7D4F', w: 650});
      if (hi >= N - q + 1) s += '<rect x="' + b.l + '" y="' + (Y(Math.max(N - q + 1, lo)) - 8).toFixed(1) + '" width="' + b.w + '" height="' + (Y(hi) - Y(Math.max(N - q + 1, lo)) + 16).toFixed(1) + '" fill="#D64545" opacity=".09"/>' + T(b.l + 6, Y(hi) + 14, 'Bottom 25%', {a: 'start', s: 10.5, c: '#B23B3B', w: 650});
    }
    ticks.forEach(function (tv) { s += '<line x1="' + b.l + '" x2="' + (b.l + b.w) + '" y1="' + Y(tv).toFixed(1) + '" y2="' + Y(tv).toFixed(1) + '" stroke="' + GRID + '"/>' + T(b.l - 7, Y(tv) + 4, pct ? String(tv) : String(tv), {a: 'end'}); });
    s += xAxis(b, true);
    var hdr = histMode ? 'Dẫn đầu theo từng thời điểm: ' + ({Leaders: 'top ' + topN, Laggards: 'bottom ' + topN}[mode] || mode) + ' tại từng tuần (thông tin đến thời điểm đó)' : (mode === 'Custom' ? 'Ngành tùy chọn' : 'Lịch sử nhóm đang dẫn đầu: nhóm hiện tại vẽ ngược lịch sử') + (mode === 'Custom' ? '' : ' · thiên lệch survivor, không dùng để backtest');
    s += T(b.l, 13, hdr, {a: 'start', s: 11, c: histMode ? MUTE : '#B23B3B', w: histMode ? 500 : 650}) + T(b.l, 28, (sm === 'Raw' ? 'Hạng từ điểm raw (chưa làm mượt)' : 'Hạng xếp từ điểm RS đã làm mượt (' + smLabel(sm) + '), không EMA trên hạng') + (pct ? ' · percentile (100 = hạng 1)' : ' · hạng 1 = mạnh nhất') + (showRaw ? ' · nét mờ = raw' : ''), {a: 'start', s: 10.5, c: MUTE});
    var ends = [], legend = [];
    keys.forEach(function (k) {
      var a = series[k], col = S.colorOf(k), e = emph(c, k);
      if (showRaw && rawS[k]) s += '<path d="' + path(rawS[k], i0, i1, b.x, Y) + '" fill="none" stroke="' + col + '" stroke-width="1" stroke-dasharray="2 2" opacity=".35"/>';
      s += '<path d="' + path(a, i0, i1, b.x, Y) + '" fill="none" stroke="' + col + '" stroke-width="' + (e.w + .6) + '" stroke-linejoin="round" stroke-linecap="round" opacity="' + e.o + '"/>';
      if (i1 - i0 <= 40 || histMode) for (var t = i0; t <= i1; t++) if (isNum(a[t]) && (i1 - i0 <= 40 || !isNum(a[t - 1]) && !isNum(a[t + 1]))) s += '<circle cx="' + b.x(t).toFixed(1) + '" cy="' + Y(a[t]).toFixed(1) + '" r="2.6" fill="' + col + '" opacity="' + e.o + '"/>';
      var li = lastValid(a, i1); if (li >= i0 && li === lastValid(a, i1) && (li === i1 || !histMode)) { s += '<circle cx="' + b.x(li).toFixed(1) + '" cy="' + Y(a[li]).toFixed(1) + '" r="4" fill="' + col + '" stroke="#fff" stroke-width="1.2" opacity="' + e.o + '"/>'; if (e.o > .5) ends.push({key: k, label: labelOf(k), y: Y(a[li]), color: col, suffix: pct ? nf(a[li], 0) + '%' : '#' + a[li]}); }
      legend.push({key: k, label: labelOf(k), color: col});
    });
    s += endLabels(ends, b, 13);
    var zmap = zr.map;
    return {
      svg: s, H: H, W: W, i0: i0, i1: i1, cells: [{l: b.l, w: b.w, t: b.t, h: b.h}], legend: legend,
      csv: function () { var head = ['Tuần']; keys.forEach(function (k) { head.push(S.label(k) + (pct ? ' · percentile' : ' · hạng')); }); var rows = []; for (var i = i0; i <= i1; i++) { var r = [S.weeks[i]]; keys.forEach(function (k) { r.push(isNum(series[k][i]) ? +series[k][i].toFixed(2) : ''); }); rows.push(r); } return {head: head, rows: rows}; },
      tip: function (i) {
        var rows = keys.map(function (k) { return [k, series[k][i], rk[k][i]]; }).filter(function (x) { return isNum(x[1]); }).sort(function (a, z) { return a[2] - z[2]; });
        return '<div class="h">' + esc(S.weekLabel(i)) + (nElig[i] ? ' · ' + nElig[i] + ' ngành' : '') + '</div>' + rows.map(function (x) { var k = x[0]; var rwv = rr && rr[k] ? rr[k][i] : null;
          return tipRow(S.colorOf(k), '#' + x[2] + ' ' + labelOf(k), pct ? nf(x[1], 0) + '%' : 'Z ' + (zmap && zmap[k] ? zf(zmap[k][i]) : '–'), showRaw && isNum(rwv) ? 'raw #' + rwv : ''); }).join('') + (rows.length ? '' : '<div class="m">Không có ngành thuộc nhóm tại tuần này</div>');
      }
    };
  }

  /* ======================= D · Momentum + Gia tốc ======================= */
  function panels(H, spec) { /* spec: [{share, top?}] -> [{t,h}] */
    var gap = 28, top = 18, bot = 28, avail = H - top - bot - gap * (spec.length - 1), tot = spec.reduce(function (a, p) { return a + p.share; }, 0), y = top, out = [];
    spec.forEach(function (p) { var h = avail * p.share / tot; out.push({t: y, h: h}); y += h + gap; }); return out;
  }
  function drawMomentum(c) {
    var d = D(), S = SI(); if (!d) return miss(NEED);
    var k = c.ctl.sector, m4 = der('mom4'), m13 = der('mom13'), ac = der('accel'), z = der('rs_z_ema6');
    if (!m4 || !ac) return miss('derived.series.mom4/accel chưa có'); if (!k || !m4[k]) return miss('ngành đã chọn chưa có Động lượng RS');
    var v = S.view(), i0 = v[0], i1 = v[1], W = c.width(), H = c.H(520), col = S.colorOf(k);
    var pn = panels(H, [{share: .56}, {share: .36}]), bx = box(W, H, {l: 52, r: 18, t: 0, b: 28}, i0, i1);
    var s = '', cells = [];
    function scaleOf(arrs, zero) { var lo = Infinity, hi = -Infinity; arrs.forEach(function (a) { for (var i = i0; i <= i1; i++) if (isNum(a[i])) { lo = Math.min(lo, a[i]); hi = Math.max(hi, a[i]); } }); if (!isFinite(lo)) return null; if (zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); } return S.nice(lo, hi, 4); }
    var s1 = scaleOf([m4[k]].concat(m13 && m13[k] ? [m13[k]] : []), true), s2 = scaleOf([ac[k]], true); if (!s1 || !s2) return miss(noData);
    [[pn[0], s1, 'Động lượng RS · ' + S.label(k) + ' (thay đổi Z sức mạnh đã làm mượt sau 4 / 13 tuần)'], [pn[1], s2, 'Gia tốc · thay đổi của Động lượng 4W sau 4 tuần']].forEach(function (x, pi) {
      var p = x[0], sc = x[1], Yp = function (val) { return p.t + (1 - (val - sc.lo) / (sc.hi - sc.lo)) * p.h; };
      sc.t.forEach(function (tv) { s += '<line x1="' + bx.l + '" x2="' + (bx.l + bx.w) + '" y1="' + Yp(tv).toFixed(1) + '" y2="' + Yp(tv).toFixed(1) + '" stroke="' + GRID + '"/>' + T(bx.l - 7, Yp(tv) + 4, zf(tv, 1).replace(/^\+0,0$/, '0'), {a: 'end'}); });
      s += '<line x1="' + bx.l + '" x2="' + (bx.l + bx.w) + '" y1="' + Yp(0).toFixed(1) + '" y2="' + Yp(0).toFixed(1) + '" stroke="' + INK + '" stroke-width="1.3" opacity=".7"/>' + T(bx.l + bx.w, Yp(0) - 4, 'mức 0', {a: 'end', s: 10, c: MUTE});
      s += T(bx.l, p.t - 6, x[2], {a: 'start', s: 11, c: MUTE});
      cells.push({l: bx.l, w: bx.w, t: p.t, h: p.h, Y: Yp});
    });
    /* lưới dọc + trục thời gian ở dưới panel cuối */
    var tk = xTicks(i0, i1), kk = Math.max(1, Math.ceil(tk.length * 56 / bx.w)); tk.filter(function (t, n) { return n % kk === 0; }).forEach(function (t) { var X = bx.x(t.i).toFixed(1); cells.forEach(function (cl) { s += '<line x1="' + X + '" x2="' + X + '" y1="' + cl.t + '" y2="' + (cl.t + cl.h) + '" stroke="' + GRID + '" opacity=".5"/>'; }); s += T(bx.x(t.i), pn[1].t + pn[1].h + 16, t.label); });
    var Y1 = cells[0].Y, Y2 = cells[1].Y;
    if (m13 && m13[k]) s += '<path d="' + path(m13[k], i0, i1, bx.x, Y1) + '" fill="none" stroke="#7a8399" stroke-width="1.6" stroke-dasharray="5 3" stroke-linejoin="round"/>';
    s += '<path d="' + path(m4[k], i0, i1, bx.x, Y1) + '" fill="none" stroke="' + col + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>';
    var up = 0, dn = 0;
    for (var i = Math.max(i0, 1); i <= i1; i++) { var a = m4[k][i - 1], bb = m4[k][i]; if (!isNum(a) || !isNum(bb)) continue; if (a <= 0 && bb > 0) { up++; s += '<path d="M' + bx.x(i).toFixed(1) + ' ' + (Y1(0) + 2).toFixed(1) + 'l-5.5 9h11z" fill="#2E9E5B" stroke="#fff" stroke-width="1"><title>Động lượng 4W chuyển dương · ' + esc(S.weeks[i]) + '</title></path>'; } else if (a >= 0 && bb < 0) { dn++; s += '<path d="M' + bx.x(i).toFixed(1) + ' ' + (Y1(0) - 2).toFixed(1) + 'l-5.5 -9h11z" fill="#D64545" stroke="#fff" stroke-width="1"><title>Động lượng 4W chuyển âm · ' + esc(S.weeks[i]) + '</title></path>'; } }
    var bw = Math.max(1, bx.w / Math.max(1, i1 - i0 + 1) * .78), y0 = Y2(0);
    for (var j = i0; j <= i1; j++) { var av = ac[k][j]; if (!isNum(av)) continue; var yy = Y2(av); s += '<rect x="' + (bx.x(j) - bw / 2).toFixed(1) + '" y="' + Math.min(yy, y0).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(.8, Math.abs(yy - y0)).toFixed(1) + '" fill="' + (av >= 0 ? '#2938A8' : '#D64545') + '" opacity=".85"/>'; }
    s += T(bx.l + bx.w, pn[0].t - 6, up + ' lần chuyển dương · ' + dn + ' lần chuyển âm trong khoảng xem', {a: 'end', s: 10.5, c: MUTE});
    var href = S.hrefOf(k);
    return {
      svg: s, H: H, W: W, i0: i0, i1: i1, cells: cells.map(function (q) { return {l: q.l, w: q.w, t: q.t, h: q.h}; }),
      legend: [{key: 'm4', label: 'Động lượng 4 tuần', color: col, static: true}, {key: 'm13', label: 'Động lượng 13 tuần', color: '#7a8399', static: true}, {key: 'up', label: '▲ chuyển dương / ▼ chuyển âm', color: '#2E9E5B', static: true}].concat(href ? [] : []),
      csv: function () { var rows = []; for (var i = i0; i <= i1; i++) rows.push([S.weeks[i], isNum(m4[k][i]) ? +m4[k][i].toFixed(4) : '', m13 && m13[k] && isNum(m13[k][i]) ? +m13[k][i].toFixed(4) : '', isNum(ac[k][i]) ? +ac[k][i].toFixed(4) : '', z && z[k] && isNum(z[k][i]) ? +z[k][i].toFixed(4) : '']); return {head: ['Tuần', 'Động lượng 4W', 'Momentum 13W', 'Gia tốc', 'Z sức mạnh (EMA6)'], rows: rows}; },
      tip: function (i) { var zz = z && z[k] ? z[k][i] : null; return '<div class="h">' + esc(S.weekLabel(i)) + ' · ' + esc(S.label(k)) + '</div>' + tipRow(col, 'Động lượng 4W', zf(m4[k][i])) + (m13 && m13[k] ? tipRow('#7a8399', 'Momentum 13W', zf(m13[k][i])) : '') + tipRow(isNum(ac[k][i]) && ac[k][i] < 0 ? '#D64545' : '#2938A8', 'Gia tốc', zf(ac[k][i])) + (isNum(zz) ? '<div class="m">Z sức mạnh (EMA 6): ' + zf(zz) + '</div>' : ''); }
    };
  }

  /* ======================= F · Rotation ======================= */
  var CONF = [['h2', 'Xác nhận 2 tuần (mặc định)'], ['h3', 'Xác nhận 3 tuần'], ['s0', 'Không xác nhận (0 tuần)'], ['raw', 'Thô (chưa làm mượt)']];
  var CONF_SER = {h2: 'rot_h2', h3: 'rot_h3', s0: 'rot_s0', raw: 'rot_raw'};
  function changesPerYear(map, keys, i0, i1) {
    var ch = 0, n = 0, wk = 0; keys.forEach(function (k) { var a = map && map[k]; if (!a) return; var any = false; for (var i = i0 + 1; i <= i1; i++) if (a[i] && a[i - 1]) { wk++; any = true; if (a[i] !== a[i - 1]) ch++; } if (any) n++; });
    return wk ? ch / (wk / 52) / Math.max(1, n) * n : null;   /* tổng thay đổi / tổng số năm-ngành */
  }
  function sortedByZ(keys) { var z = der('rs_z_ema6') || {}, t = lastIdx(); return keys.slice().sort(function (a, b) { var x = z[a] && z[a][t], y = z[b] && z[b][t]; return (isNum(y) ? y : -1e9) - (isNum(x) ? x : -1e9); }); }
  function drawTimeline(c) {
    var d = D(), S = SI(); if (!d) return miss(NEED);
    var mode = c.ctl.conf || 'h2', m = der(CONF_SER[mode]); if (!m) return miss('derived.series.' + CONF_SER[mode] + ' chưa có');
    var keys = sortedByZ(Object.keys(m).filter(function (k) { return SI().byKey[k]; })), rows = keys.map(function (k) { return {key: k, label: S.label(k), v: m[k]}; });
    var dur = mode === 'h2' ? der('state_dur_h2') : mode === 'h3' ? der('state_dur_h3') : null;
    var r = S.draw.regime(c, {rows: rows, dur: dur || undefined}); if (r.empty) return r;
    var v = S.view(), a = v[0], bnd = v[1], f = function (name) { var x = changesPerYear(der(name), keys, a, bnd); return x == null ? '–' : nf(x, 1); };
    r.legend = (r.legend || []).concat([{key: 'cnt', static: true, color: 'transparent', label: 'Đổi trạng thái/năm/ngành trong khoảng xem: thô ' + f('rot_raw') + ' · làm mượt chưa xác nhận ' + f('rot_s0') + ' · xác nhận 2 tuần ' + f('rot_h2') + ' · xác nhận 3 tuần ' + f('rot_h3')}]);
    return r;
  }
  function drawLeadership(c) {
    var d = D(), S = SI(); if (!d) return miss(NEED);
    var m = der('leadership_dur'); if (!m) return miss('derived.series.leadership_dur chưa có');
    var v = S.view(), i0 = v[0], i1 = v[1], W = c.width(), t = S.state.hover; if (t == null || t < i0 || t > i1) t = i1;
    var rows = Object.keys(m).map(function (k) { return {k: k, v: m[k][t]}; }).filter(function (x) { return isNum(x.v); }).sort(function (a, z) { return z.v - a.v || S.label(a.k).localeCompare(S.label(z.k), 'vi'); });
    if (!rows.length) return miss(noData);
    var narrow = W < 500, rh = 18, b = {l: narrow ? 110 : 140, r: narrow ? 56 : 90, t: 24, bb: 8}, H = c.H(b.t + rows.length * rh + b.bb), w = W - b.l - b.r, mx = Math.max.apply(null, rows.map(function (x) { return x.v; })) || 1;
    var s = T(b.l, 14, 'Tuần ' + S.weekLabel(t) + (S.state.hover == null ? ' · rê chuột lên chart khác để đổi tuần' : '') + ' · số tuần liên tiếp trong top 25% theo hạng đã làm mượt (EMA 6)', {a: 'start', s: 11, c: MUTE});
    s += '<line x1="' + b.l + '" x2="' + b.l + '" y1="' + b.t + '" y2="' + (b.t + rows.length * rh) + '" stroke="' + INK + '" opacity=".5"/>';
    rows.forEach(function (x, kx) { var y = b.t + kx * rh, len = x.v / mx * (w - 4), nm = S.label(x.k).length > (narrow ? 15 : 19) ? S.label(x.k).slice(0, narrow ? 14 : 18) + '…' : S.label(x.k);
      s += nameLink(x.k, nm, b.l - 7, y + 13, {a: 'end'});
      s += '<rect x="' + b.l + '" y="' + (y + 2) + '" width="' + Math.max(x.v ? 2 : 0, len).toFixed(1) + '" height="' + (rh - 5) + '" rx="2" fill="' + S.colorOf(x.k) + '" opacity="' + (x.v ? .9 : .25) + '"/>';
      s += T(b.l + Math.max(2, len) + 5, y + 13, x.v ? x.v + ' tuần' : 'ngoài top 25%', {a: 'start', s: 10.5, c: x.v ? INK : MUTE}); });
    return {svg: s, H: H, W: W, i0: i0, i1: i1, cells: [], legend: [], tip: null, csv: function () { return {head: ['Ngành', 'Số tuần liên tiếp trong top 25% · ' + S.weeks[t]], rows: rows.map(function (x) { return [S.label(x.k), x.v]; })}; }};
  }
  function drawStrengthHeat(c) {
    var d = D(), S = SI(); if (!d) return miss(NEED);
    var E = eff(c), zr = zMap('Composite', E.smoothing === 'Raw' ? 'EMA6' : E.smoothing); if (!zr.map) return miss(zr.why);
    var keys = Object.keys(zr.map).filter(function (k) { return SI().byKey[k]; });
    keys = c.ctl.sort === 'abc' ? keys.sort(function (a, b) { return S.label(a).localeCompare(S.label(b), 'vi'); }) : sortedByZ(keys);
    var rk = rankMap(E.smoothing === 'Raw' ? 'EMA6' : E.smoothing);
    var r = S.draw.heat(c, {rows: keys.map(function (k) { return {key: k, label: S.label(k), v: zr.map[k]}; }), scale: {mode: 'div', abs: 2}, fmt: function (x) { return 'Z ' + zf(x); }, extraTip: function (row, i) { var q = rk && rk[row.key] && rk[row.key][i]; return isNum(q) ? '<div class="m">Hạng #' + q + (d.n_eligible && d.n_eligible[i] ? '/' + d.n_eligible[i] : '') + '</div>' : ''; }});
    if (!r.empty) r.legend = [{key: 'sc', static: true, color: '#2E9E5B', label: 'Màu = Z sức mạnh (đỏ yếu · xanh mạnh, bão hòa tại ±2); thứ tự hàng cố định, không đổi theo tuần'}];
    return r;
  }

  /* ======================= G · Price strength vs Money flow ======================= */
  var PL_COL = {SS: '#1D2678', SW: '#2B9FA3', WS: '#C29100', WW: '#8A94A6'};
  function drawPriceFlow(c) {
    var d = D(), S = SI(); if (!d) return miss(NEED);
    var E = eff(c), zr = zMap('Composite', E.smoothing), liq = der('liq_z'), k = c.ctl.sector;
    if (!zr.map || !liq) return miss(zr.map ? 'derived.series.liq_z chưa có' : zr.why); if (!k || !zr.map[k] || !liq[k]) return miss('ngành đã chọn chưa đủ dữ liệu Z sức mạnh / Z thanh khoản');
    var z = zr.map[k], lq = liq[k], v = S.view(), i0 = v[0], i1 = v[1], W = c.width(), H = c.H(540), col = S.colorOf(k);
    var dv = z.map(function (x, i) { return isNum(x) && isNum(lq[i]) ? x - lq[i] : null; });
    var stt = z.map(function (x, i) { return isNum(x) && isNum(lq[i]) ? (x >= 0 ? 'S' : 'W') + (lq[i] >= 0 ? 'S' : 'W') : null; });
    var plN = (d.params && d.params.pl_states) || {SS: 'RS mạnh + thanh khoản mạnh', SW: 'RS mạnh + thanh khoản yếu', WS: 'RS yếu + thanh khoản mạnh', WW: 'RS yếu + thanh khoản yếu'};
    var strip = 16, pn = panels(H - strip - 8, [{share: .6}, {share: .4}]), bx = box(W, H, {l: 52, r: 18, t: 0, b: 28}, i0, i1), s = '', cells = [], tk;
    function sc(arrs) { var lo = Infinity, hi = -Infinity; arrs.forEach(function (a) { for (var i = i0; i <= i1; i++) if (isNum(a[i])) { lo = Math.min(lo, a[i]); hi = Math.max(hi, a[i]); } }); if (!isFinite(lo)) return null; lo = Math.min(lo, -1.5); hi = Math.max(hi, 1.5); return S.nice(lo, hi, 5); }
    var s1 = sc([z, lq]), s2 = sc([dv]); if (!s1 || !s2) return miss(noData);
    [[pn[0], s1, 'Z sức mạnh (so với các ngành) và Z thanh khoản (so với lịch sử 52 tuần của chính ngành) · hai thang Z khác gốc, chỉ để mô tả'], [pn[1], s2, 'Phân kỳ = Z sức mạnh − Z thanh khoản · dương: giá mạnh hơn thanh khoản · âm: thanh khoản mạnh hơn giá']].forEach(function (x) {
      var p = x[0], scl = x[1], Yp = function (val) { return p.t + (1 - (val - scl.lo) / (scl.hi - scl.lo)) * p.h; };
      scl.t.forEach(function (tv) { s += '<line x1="' + bx.l + '" x2="' + (bx.l + bx.w) + '" y1="' + Yp(tv).toFixed(1) + '" y2="' + Yp(tv).toFixed(1) + '" stroke="' + GRID + '"/>' + T(bx.l - 7, Yp(tv) + 4, zf(tv, 1).replace(/^\+0,0$/, '0'), {a: 'end'}); });
      if (scl.lo < 0 && scl.hi > 0) s += '<line x1="' + bx.l + '" x2="' + (bx.l + bx.w) + '" y1="' + Yp(0).toFixed(1) + '" y2="' + Yp(0).toFixed(1) + '" stroke="' + INK + '" stroke-width="1.2" opacity=".65"/>';
      s += T(bx.l, p.t - 6, x[2], {a: 'start', s: 10.5, c: MUTE}); cells.push({l: bx.l, w: bx.w, t: p.t, h: p.h, Y: Yp});
    });
    var stripT = pn[1].t + pn[1].h + 6;
    tk = xTicks(i0, i1); var kk = Math.max(1, Math.ceil(tk.length * 56 / bx.w)); tk.filter(function (t, n) { return n % kk === 0; }).forEach(function (t) { var X = bx.x(t.i).toFixed(1); cells.forEach(function (cl) { s += '<line x1="' + X + '" x2="' + X + '" y1="' + cl.t + '" y2="' + (cl.t + cl.h) + '" stroke="' + GRID + '" opacity=".5"/>'; }); s += T(bx.x(t.i), stripT + strip + 16, t.label); });
    var Y1 = cells[0].Y, Y2 = cells[1].Y, y0 = Y2(0), bw = Math.max(1, bx.w / Math.max(1, i1 - i0 + 1) * .78);
    s += '<path d="' + path(lq, i0, i1, bx.x, Y1) + '" fill="none" stroke="#59C5C8" stroke-width="2" stroke-linejoin="round"/><path d="' + path(z, i0, i1, bx.x, Y1) + '" fill="none" stroke="' + col + '" stroke-width="2.2" stroke-linejoin="round"/>';
    for (var j = i0; j <= i1; j++) { var av = dv[j]; if (!isNum(av)) continue; var yy = Y2(av); s += '<rect x="' + (bx.x(j) - bw / 2).toFixed(1) + '" y="' + Math.min(yy, y0).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(.8, Math.abs(yy - y0)).toFixed(1) + '" fill="' + (av >= 0 ? '#2938A8' : '#C29100') + '" opacity=".85"/>'; }
    var cw = bx.w / Math.max(1, i1 - i0 + 1), prev = null, rx = i0;
    for (var q = i0; q <= i1 + 1; q++) { var cur = q <= i1 ? stt[q] : undefined; if (cur !== prev || q === i0) { if (prev !== undefined && q > i0) s += '<rect x="' + (bx.l + (rx - i0) * cw).toFixed(2) + '" y="' + stripT + '" width="' + ((q - rx) * cw + .4).toFixed(2) + '" height="' + strip + '" fill="' + (prev ? PL_COL[prev] : 'var(--si-grid)') + '"/>'; prev = cur; rx = q; } }
    s += T(bx.l - 7, stripT + 12, 'Nhãn', {a: 'end', s: 10});
    var li = lastValid(stt.map(function (x) { return x ? 1 : null; }), i1);
    return {
      svg: s, H: H, W: W, i0: i0, i1: i1, cells: cells.map(function (q) { return {l: q.l, w: q.w, t: q.t, h: q.h}; }),
      legend: [{key: 'z', label: 'Z sức mạnh · ' + S.label(k), color: col, static: true}, {key: 'l', label: 'Z thanh khoản', color: '#59C5C8', static: true}].concat(['SS', 'SW', 'WS', 'WW'].map(function (x) { return {key: 'pl' + x, label: plN[x], color: PL_COL[x], static: true}; })),
      csv: function () { var rows = []; for (var i = i0; i <= i1; i++) rows.push([S.weeks[i], isNum(z[i]) ? +z[i].toFixed(4) : '', isNum(lq[i]) ? +lq[i].toFixed(4) : '', isNum(dv[i]) ? +dv[i].toFixed(4) : '', stt[i] || '']); return {head: ['Tuần', 'Z sức mạnh', 'Z thanh khoản', 'Phân kỳ (Z sức mạnh − Liq Z)', 'Nhãn'], rows: rows}; },
      tip: function (i) { return '<div class="h">' + esc(S.weekLabel(i)) + ' · ' + esc(S.label(k)) + '</div>' + tipRow(col, 'Z sức mạnh', zf(z[i])) + tipRow('#59C5C8', 'Z thanh khoản', zf(lq[i])) + tipRow(isNum(dv[i]) && dv[i] < 0 ? '#C29100' : '#2938A8', 'Phân kỳ', zf(dv[i])) + (stt[i] ? tipRow(PL_COL[stt[i]], plN[stt[i]], '') : '<div class="m">Thiếu dữ liệu tuần này</div>') + '<div class="m">Chỉ mô tả; không diễn giải là tích lũy hay phân phối.</div>'; }
    };
  }

  /* ---------- đăng ký ---------- */
  function reg(sp) { sp.order = sp.order == null ? 500 + EXT.specs.length : sp.order; sp.src = sp.src || sp.source; sp.source = sp.source || sp.src; sp.unit = sp.unit || sp.subtitle; EXT.specs.push(sp); return sp; }
  var SUP_A = ['smoothing', 'metricMode', 'sectorMode', 'rsWindow', 'rawOverlay'];
  reg({id: 'RS03', replaces: 'RS03', tab: 'rs', sub: 'Hạng & hiệu suất', title: 'Sức mạnh tương đối giữa các ngành', subtitle: 'Relative Strength Z-score · EMA 6 tuần', w: 'full', h: 500, hero: true, source: NS_SRC, supports: SUP_A, draw: drawRsZ,
    subtitleFn: function (c) { var E = eff(c); return E.metricMode === 'Raw' ? 'RS composite thô (chưa chuẩn hóa)' : 'Relative Strength Z-score · ' + smLabel(E.smoothing); },
    how: 'Z-score chéo ngành: mỗi tuần trừ trung bình và chia độ lệch chuẩn của toàn bộ ngành đủ điều kiện (không chỉ ngành đang hiển thị). Composite = 0,2·Z4W + 0,5·Z13W + 0,3·Z26W (cần đủ 3 thành phần), sau đó làm mượt EMA (α = 2/(N+1), một chiều, không nhìn tương lai) và chuẩn hóa lại. Các đường ±1, ±2 và vùng tô nhạt chỉ để mô tả độ mạnh/yếu, không phải vùng mua/bán. Bật "Đường raw mờ" để so với Z chưa làm mượt. Relative Performance Index base 100 vẫn giữ nguyên ở OV03/RS01.'});
  var bumpHow = 'Hạng xếp từ điểm RS đã làm mượt (EMA N tuần, không EMA trực tiếp trên hạng; Raw = từ điểm chưa làm mượt). Vùng xanh = Top 25%, vùng đỏ = Bottom 25%. Chế độ Percentile quy hạng về 0–100 để so sánh khi số ngành đủ điều kiện đổi. Dẫn đầu theo từng thời điểm: mỗi tuần chọn lại nhóm dẫn đầu bằng thông tin đến tuần đó. Lịch sử nhóm đang dẫn đầu: lấy nhóm dẫn đầu hiện tại vẽ ngược lịch sử, bị thiên lệch survivor, chỉ để mô tả, không dùng để backtest quá khứ.';
  var bumpSub = function (c) { var E = eff(c), pct = E.metricMode === 'Percentile'; return (pct ? 'Phân vị hạng' : 'Hạng 1 = mạnh nhất') + ' · từ điểm ' + (E.smoothing === 'Raw' ? 'raw' : 'đã làm mượt ' + smLabel(E.smoothing)) + ' · ' + (gget('historyMode', 'Historical') === 'Current' ? 'Lịch sử nhóm đang dẫn đầu' : 'Dẫn đầu theo từng thời điểm') + (window.SI && SI.rankTag ? ' · tuần · ' + SI.pool().length + ' ngành · EW · tổ hợp 4/13/26W · so VN-Index' : ''); };
  var SUP_B = ['smoothing', 'metricMode', 'sectorMode', 'rawOverlay'];
  reg({id: 'OV01', replaces: 'OV01', tab: 'ov', sub: '', title: 'Hạng sức mạnh các ngành', subtitle: 'Hạng từ điểm RS đã làm mượt · EMA 6 tuần', w: 'full', h: 500, hero: true, source: NS_SRC, supports: SUP_B, draw: drawBump, subtitleFn: bumpSub, how: bumpHow});
  reg({id: 'RS02', replaces: 'RS02', tab: 'rs', sub: 'Hạng & hiệu suất', title: 'Hạng sức mạnh theo thời gian', subtitle: 'Hạng từ điểm RS đã làm mượt · EMA 6 tuần', w: 'full', h: 450, source: NS_SRC, supports: SUP_B, draw: drawBump, subtitleFn: bumpSub, how: bumpHow});
  reg({id: 'RS07', replaces: 'RS07', tab: 'rs', sub: 'Heatmap & so sánh', title: 'Động lượng sức mạnh ngành', subtitle: 'Động lượng RS 4W / 13W và Gia tốc', w: 'full', h: 520, source: NS_SRC, supports: [], controls: [sectorCtl], draw: drawMomentum,
    how: 'Động lượng RS 4W = Z sức mạnh đã làm mượt (EMA 6) tuần t trừ tuần t−4; 13W tương tự. Gia tốc = Động lượng 4W tuần t trừ Động lượng 4W tuần t−4. Đường zero là ranh giới tăng/giảm tốc; ▲▼ đánh dấu tuần Động lượng 4W đổi dấu. Thay chart đổi hạng 1 tuần vốn nhiễu.'});
  reg({id: 'ROT01', replaces: 'ROT01', tab: 'rot', sub: 'Trạng thái', title: 'Chu kỳ luân chuyển ngành', subtitle: '4 trạng thái từ Z sức mạnh và Momentum · xác nhận 0 / 2 / 3 tuần', w: 'full', source: NS_SRC, supports: [], controls: [{id: 'conf', label: 'Xác nhận', opts: function () { return CONF; }, def: function () { return 'h2'; }}], draw: drawTimeline,
    how: 'Trạng thái giá tương đối (tuần, không phải pha vận hành của Chu kỳ): Dẫn dắt (Leading: Z sức mạnh > 0, Momentum > 0), RS suy yếu (Weakening: Z sức mạnh > 0, Momentum < 0), Tụt hậu (Lagging: cả hai < 0), RS cải thiện (Improving: Z sức mạnh < 0, Momentum > 0), có vùng đệm quanh 0 (0,25). Xác nhận N tuần: chỉ đổi trạng thái khi tín hiệu mới giữ liên tiếp N tuần (trễ N tuần, đổi lấy ít nhiễu hơn). Dòng cuối legend cho số lần đổi trạng thái/năm/ngành ở từng chế độ (thô vs làm mượt vs xác nhận). Trạng thái dựa Z sức mạnh chéo ngành đã làm mượt, không đồng nghĩa khuyến nghị.'});
  reg({id: 'ROT03', replaces: 'ROT03', tab: 'rot', sub: 'Trạng thái', title: 'Thời gian dẫn đầu của ngành', subtitle: 'Số tuần liên tiếp trong nhóm top 25% theo hạng', w: 'half', h: 560, hoverRedraw: true, source: NS_SRC, supports: [], draw: drawLeadership,
    how: 'Thời gian dẫn đầu (Leadership Duration): số tuần liên tiếp ngành đứng trong top 25% hạng sức mạnh (hạng từ điểm EMA 6 tuần). Ra khỏi top 25% thì về 0. Rê chuột lên chart khác để xem tại tuần khác (mặc định tuần mới nhất).'});
  reg({id: 'ROT06', replaces: 'ROT06', tab: 'rot', sub: 'Điểm & tín hiệu', title: 'Bản đồ sức mạnh lịch sử', subtitle: 'Z sức mạnh theo ngành và thời gian · thứ tự hàng cố định', w: 'full', source: NS_SRC, supports: ['smoothing'], controls: [{id: 'sort', label: 'Sắp xếp', opts: function () { return [['z', 'Theo Z sức mạnh hiện tại'], ['abc', 'ABC']]; }, def: function () { return 'z'; }}], draw: drawStrengthHeat,
    subtitleFn: function (c) { var E = eff(c); return 'Z sức mạnh · ' + smLabel(E.smoothing === 'Raw' ? 'EMA6' : E.smoothing) + ' · thứ tự hàng cố định'; },
    how: 'Historical Strength Heatmap: mỗi hàng một ngành, mỗi cột một tuần; màu = Z sức mạnh chéo ngành đã làm mượt (xanh mạnh, đỏ yếu, bão hòa tại ±2; xám = thiếu dữ liệu). Thứ tự hàng được chọn một lần (không xếp lại theo từng tuần) để mắt theo dõi được ngành qua thời gian.'});
  reg({id: 'MF15', replaces: null, tab: 'mf', sub: 'Thị phần & điểm', title: 'Sức mạnh giá và dòng tiền', subtitle: 'Z sức mạnh so với Z thanh khoản · phân kỳ · 4 nhãn trạng thái', w: 'full', h: 540, hero: true, source: NS_SRC, supports: ['smoothing'], controls: [sectorCtl], draw: drawPriceFlow,
    how: 'Hai panel đồng bộ theo thời gian. Trên: Z sức mạnh (chéo ngành, đã làm mượt) và Z thanh khoản (trung bình Z chuỗi thời gian 52 tuần của thị phần GTGD và vòng quay thanh khoản, EMA 5 tuần). Dưới: phân kỳ = Z sức mạnh − Z thanh khoản. Dải nhãn: RS mạnh/yếu (≥ 0 hay < 0) × thanh khoản mạnh/yếu. Hai thang Z khác gốc nên chỉ mô tả; GTGD không phải dòng tiền mua ròng, không diễn giải thành tích lũy hay phân phối.'});

  EXT.rs = {drawRsZ: drawRsZ, drawBump: drawBump, drawMomentum: drawMomentum, drawTimeline: drawTimeline, drawLeadership: drawLeadership, drawStrengthHeat: drawStrengthHeat, drawPriceFlow: drawPriceFlow};
})(typeof window !== 'undefined' ? window : globalThis);
