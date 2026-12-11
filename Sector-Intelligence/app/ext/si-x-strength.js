/* SI ext · Sector Strength Percentile Heatmap (12/2026).
   - OV01 và RS02 (tab Tổng quan / Sức mạnh tương đối) được thay bằng heatmap bảng: Rank | Ngành | SLCP | các tuần | Δ4W | Δ13W | Độ tin cậy.
   - Click hàng mở drill-down 6 chart bên dưới. Tab "Kiểm chứng định lượng": 6 chart backtest + bảng compact + phương pháp thu gọn.
   - Đọc window.SI_STRENGTH / SI_STRENGTH_BT / SI_STRENGTH_INS qua SI_EXT.loader (nạp lười). Chưa có file thì hiện "chưa có dữ liệu" kèm lý do; không có mock.
   Giả định (ghi trong báo cáo): "SLCP" = số cổ phiếu đủ điều kiện (eligible_n) kèm Effective N (effective_n);
   ret_*, ex_*, top1_w, top3_w là tỷ lệ (0,05 = 5%); các trường *_pct của độ rộng/thanh khoản tự nhận 0–1 hoặc 0–100. */
(function (root) {
  'use strict';
  var EXT = root.SI_EXT = root.SI_EXT || {specs: [], controls: [], loaders: {}};
  EXT.specs = EXT.specs || [];
  var SRC = 'Widata: giá điều chỉnh, GTGD khớp lệnh theo tuần; FinSuccess tính (strength.json: percentile cắt ngang các ngành, chỉ dùng thông tin đến cuối mỗi tuần)';
  var PAL = ['#2938A8', '#59C5C8', '#861C52', '#c98a00', '#3d4653', '#6C7BC9'];
  var METRICS = [['strength', 'Sức mạnh tổng hợp'], ['momentum', 'Động lượng giá'], ['breadth', 'Độ rộng'], ['trading', 'Hoạt động giao dịch']];
  var RANGES = [['13W', 13], ['26W', 26], ['52W', 52], ['104W', 104], ['Tất cả', 1e9]];
  var SORTS = [['last', 'Điểm tuần mới nhất'], ['d4', 'Δ4W (tăng nhiều nhất)'], ['d13', 'Δ13W (tăng nhiều nhất)'], ['breadth', 'Độ rộng (breadth)'], ['trading', 'Giao dịch (trading)'], ['hist', 'Historical percentile 156 tuần'], ['rel', 'Độ tin cậy'], ['neff', 'Effective N'], ['name', 'Tên ngành (A–Z)']];
  var REL = {high: ['Cao', 'hi', 3], medium: ['Trung bình', 'md', 2], low: ['Thấp', 'lo', 1], insufficient: ['Không đủ dữ liệu', 'na', 0]};
  var ROT = {leading: 'Dẫn dắt', weakening: 'Suy yếu', lagging: 'Tụt hậu', improving: 'Cải thiện', stable: 'Ổn định'};
  var isNum = function (v) { return typeof v === 'number' && isFinite(v); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var nf = function (v, dp) { return isNum(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: dp == null ? 1 : dp, maximumFractionDigits: dp == null ? 1 : dp}) : '–'; };
  var sgn = function (v, dp) { return isNum(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), dp == null ? 0 : dp) : '–'; };
  var frac = function (v, dp) { return isNum(v) ? nf(v * 100, dp == null ? 1 : dp) + '%' : null; };
  var S = function () { return root.SI; };
  var any = function (a) { return Array.isArray(a) && a.some(isNum); };

  /* ---------- nạp dữ liệu ---------- */
  var RES = {}, WAIT = {};
  function done(name) { var w = WAIT[name] || []; WAIT[name] = []; w.forEach(function (fn) { try { fn(); } catch (e) { console.error('[SI strength]', e); } }); }
  /* Trả {empty} khi chưa dùng được; null khi sẵn sàng. cb gọi lại khi tải xong. */
  function ensure(name, cb) {
    var L = EXT.loader; if (!L) return {empty: 'chưa nạp ext/si-x-loader.js'};
    var r = RES[name];
    if (r === undefined) { RES[name] = 'loading'; WAIT[name] = [cb]; L.load(name).then(function (x) { RES[name] = x; done(name); }); return {empty: 'Đang tải dữ liệu…'}; }
    if (r === 'loading') { WAIT[name].push(cb); return {empty: 'Đang tải dữ liệu…'}; }
    if (!r.ok) return {empty: String(r.reason).replace(/^Chưa có dữ liệu:?\s*/, '').replace(/[<>]/g, '')};
    return null;
  }
  var soft = function (name, cb) { if (RES[name] === undefined) { RES[name] = 'loading'; WAIT[name] = [cb]; EXT.loader.load(name).then(function (x) { RES[name] = x; done(name); }); } else if (RES[name] === 'loading') WAIT[name].push(cb); };
  var dataOf = function (name) { return RES[name] && RES[name].ok ? RES[name].data : null; };
  var rerender = function (c) { return function () { if (c.body && c.body.isConnected) c.render(); }; };

  /* ---------- tiện ích dữ liệu ---------- */
  var ser = function (D, f, k) { var m = D.series && D.series[f]; return m && Array.isArray(m[k]) ? m[k] : null; };
  var mser = function (D, m, k) { var x = D.series && D.series.metric_pct && D.series.metric_pct[m]; if (x && Array.isArray(x[k])) return x[k]; if (m === 'strength') return ser(D, 'pct_xs', k); return null; };
  var lastIdx = function (D) { var i = D.weeks.indexOf(D.last_complete_week); return i >= 0 ? i : D.weeks.length - 1; };
  var wkLabel = function (id) { return String(id).replace(/^(\d{4})-W(\d+)$/, 'T$2/$1'); };
  var secOf = function (D, k) { for (var i = 0; i < D.sectors.length; i++) if (D.sectors[i].key === k) return D.sectors[i]; return {key: k, label: k}; };
  function hrefOf(sec) {
    var si = S(), h = si && si.hrefOf ? si.hrefOf(sec.key) : null; if (h) return h;
    if (sec.route_key && root.DashboardSite) { try { return root.DashboardSite.href(sec.route_key); } catch (e) { /* bỏ */ } }
    return null;
  }
  var scaleArr = function (a, mode) {
    if (!a) return null; var f = 1;
    if (mode === 'x100') f = 100; else if (mode === 'auto') { var mx = 0; a.forEach(function (v) { if (isNum(v) && Math.abs(v) > mx) mx = Math.abs(v); }); f = mx > 0 && mx <= 1.0001 ? 100 : 1; }
    return f === 1 ? a : a.map(function (v) { return isNum(v) ? v * f : v; });
  };
  var bucket = function (v) { return v < 20 ? 1 : v < 40 ? 2 : v < 60 ? 3 : v < 80 ? 4 : 5; };

  /* ---------- tooltip dùng chung (#siTip) ---------- */
  function showTip(e, html) {
    var t = document.getElementById('siTip'); if (!t) return; if (!html) { t.hidden = true; return; }
    t.innerHTML = html; t.hidden = false;
    var w = t.offsetWidth, h = t.offsetHeight, x = e.clientX + 16, y = e.clientY + 14;
    if (x + w > innerWidth - 8) x = e.clientX - w - 16; if (y + h > innerHeight - 8) y = Math.max(8, innerHeight - h - 8);
    t.style.left = Math.max(8, x) + 'px'; t.style.top = y + 'px';
  }
  var hideTip = function () { var t = document.getElementById('siTip'); if (t) t.hidden = true; };

  /* ---------- heatmap ---------- */
  var ST = {};
  function stateOf(id, metric) { return ST[id] || (ST[id] = {metric: metric, range: '26W', sort: {k: 'last', dir: -1}, sel: null, scroll: null, atEnd: true}); }

  function buildRows(D, metric) {
    var li = lastIdx(D), rows = D.sectors.map(function (sec) {
      var a = mser(D, metric, sec.key), v = a && isNum(a[li]) ? a[li] : null;
      var d = function (n) { return a && li - n >= 0 && isNum(a[li]) && isNum(a[li - n]) ? a[li] - a[li - n] : null; };
      var rl = ser(D, 'reliability', sec.key), fl = ser(D, 'reliability_flags', sec.key);
      return {sec: sec, key: sec.key, label: sec.label || sec.key, a: a, last: v, d4: d(4), d13: d(13), elig: (ser(D, 'eligible_n', sec.key) || [])[li], eff: (ser(D, 'effective_n', sec.key) || [])[li], rel: rl ? rl[li] : null, flags: fl ? fl[li] : null};
    });
    rows.forEach(function (r) { var g = function (f) { var s = ser(D, f, r.key), x = s ? s[li] : null; return isNum(x) ? x : null; }; r.breadth = g('breadth_raw'); r.trading = g('trading_raw'); r.hist = g('pct_hist_156'); });
    var vals = rows.filter(function (r) { return isNum(r.last); });
    rows.forEach(function (r) { r.rank = isNum(r.last) ? 1 + vals.filter(function (o) { return o.last > r.last; }).length : null; });
    return rows;
  }
  function sortRows(rows, sort) {
    var k = sort.k, dir = sort.dir, cmpNull = function (x, y) { var nx = !isNum(x), ny = !isNum(y); return nx && ny ? 0 : nx ? 1 : ny ? -1 : null; };
    var val = {last: function (r) { return r.last; }, d4: function (r) { return r.d4; }, d13: function (r) { return r.d13; }, neff: function (r) { return r.eff; }, breadth: function (r) { return r.breadth; }, trading: function (r) { return r.trading; }, hist: function (r) { return r.hist; }, rank: function (r) { return r.last; }, slcp: function (r) { return r.elig; }, rel: function (r) { return REL[r.rel] ? REL[r.rel][2] : null; }};
    return rows.slice().sort(function (p, q) {
      if (k === 'name') return dir * p.label.localeCompare(q.label, 'vi');
      var f = val[k] || val.last, x = f(p), y = f(q), n = cmpNull(x, y); if (n !== null) return n;
      if (x !== y) return dir < 0 ? y - x : x - y;
      var l = cmpNull(p.last, q.last); if (l !== null) return l; return q.last - p.last || p.label.localeCompare(q.label, 'vi');
    });
  }

  function tipCell(D, metric, key, wi) {
    var sec = secOf(D, key), a = mser(D, metric, key), v = a ? a[wi] : null, h = '<div class="h">' + esc(sec.label || key) + ' · ' + esc(wkLabel(D.weeks[wi])) + '</div>', n = 0;
    var add = function (l, val) { if (val != null && val !== '' && val !== '–') { h += '<div class="r"><span>' + l + '</span><b>' + esc(val) + '</b></div>'; n++; } };
    var at = function (f) { var s = ser(D, f, key); return s && isNum(s[wi]) ? s[wi] : null; };
    var mlabel = METRICS.filter(function (m) { return m[0] === metric; })[0][1];
    if (!isNum(v)) return h + '<div class="m">Thiếu dữ liệu (không đủ mã đủ điều kiện hoặc chưa đủ lịch sử); không nội suy.</div>';
    add('Percentile · ' + mlabel, nf(v, 1));
    var cnt = 0, rk = 1; D.sectors.forEach(function (o) { var b = mser(D, metric, o.key); if (b && isNum(b[wi])) { cnt++; if (b[wi] > v) rk++; } }); add('Hạng', rk + '/' + cnt);
    add('Điểm tổng hợp (đã làm mượt)', isNum(at('composite_smoothed')) ? nf(at('composite_smoothed'), 2) : null);
    var d4 = a && wi >= 4 && isNum(a[wi - 4]) ? v - a[wi - 4] : null, d13 = a && wi >= 13 && isNum(a[wi - 13]) ? v - a[wi - 13] : null;
    add('Δ 4 tuần (điểm percentile)', isNum(d4) ? sgn(d4, 1) : null); add('Δ 13 tuần', isNum(d13) ? sgn(d13, 1) : null);
    add('Đóng góp: sức mạnh tương đối', isNum(at('contrib_rs')) ? sgn(at('contrib_rs'), 2) : null); add('Đóng góp: độ rộng', isNum(at('contrib_breadth')) ? sgn(at('contrib_breadth'), 2) : null); add('Đóng góp: giao dịch', isNum(at('contrib_trading')) ? sgn(at('contrib_trading'), 2) : null);
    add('Historical percentile 156 tuần', isNum(at('pct_hist_156')) ? nf(at('pct_hist_156'), 1) : null); add('Historical percentile 260 tuần', isNum(at('pct_hist_260')) ? nf(at('pct_hist_260'), 1) : null);
    add('RS 4W (điều chỉnh rủi ro)', isNum(at('ra_rs_4w')) ? nf(at('ra_rs_4w'), 2) : null); add('RS 13W', isNum(at('ra_rs_13w')) ? nf(at('ra_rs_13w'), 2) : null); add('RS 26W', isNum(at('ra_rs_26w')) ? nf(at('ra_rs_26w'), 2) : null);
    add('Độ rộng (giá trị gốc)', isNum(at('breadth_raw')) ? nf(at('breadth_raw'), 2) : null); add('Giao dịch (giá trị gốc)', isNum(at('trading_raw')) ? nf(at('trading_raw'), 2) : null);
    add('Lợi suất 4W', isNum(at('ret_4w')) ? frac(at('ret_4w')) : null); add('Lợi suất 13W', isNum(at('ret_13w')) ? frac(at('ret_13w')) : null);
    add('Vượt VN-Index 13W', isNum(at('ex_13w')) ? sgn(at('ex_13w') * 100, 1) + ' đ.%' : null);
    add('Số cổ phiếu đủ điều kiện', isNum(at('eligible_n')) ? nf(at('eligible_n'), 0) : null); add('Effective N', isNum(at('effective_n')) ? nf(at('effective_n'), 1) : null);
    add('Tỷ trọng mã lớn nhất', frac(at('top1_w'))); add('Tỷ trọng 3 mã lớn nhất', frac(at('top3_w')));
    var rs = ser(D, 'rotation_state', key); add('Trạng thái luân chuyển', rs && rs[wi] ? (ROT[rs[wi]] || rs[wi]) : null);
    var rl = ser(D, 'reliability', key); if (rl && rl[wi]) add('Độ tin cậy', (REL[rl[wi]] ? REL[rl[wi]][0] : rl[wi]));
    var fl = ser(D, 'reliability_flags', key); if (fl && Array.isArray(fl[wi]) && fl[wi].length) add('Cờ độ tin cậy', fl[wi].join(', '));
    var mm = at('model_pct_median'), lo = at('model_pct_min'), hi = at('model_pct_max');
    add('Mô hình A/B/C: trung vị (min–max)', isNum(mm) ? nf(mm, 0) + (isNum(lo) && isNum(hi) ? ' (' + nf(lo, 0) + '–' + nf(hi, 0) + ')' : '') : null);
    var ta = ser(D, 'top_quintile_agree', key); if (ta && ta[wi] != null) add('Mô hình đồng thuận nhóm mạnh nhất', typeof ta[wi] === 'boolean' ? (ta[wi] ? 'Có' : 'Không') : isNum(ta[wi]) ? (ta[wi] <= 1 ? frac(ta[wi], 0) : nf(ta[wi], 0)) : String(ta[wi]));
    return h;
  }

  function heatHtml(D, stt, rows, cols) {
    var li = lastIdx(D), ths = '', body = '', many = cols.length > 60, arrow = function (k) { return stt.sort.k === k ? (stt.sort.dir < 0 ? ' ▼' : ' ▲') : ''; };
    var ariaS = function (k) { return stt.sort.k === k ? (stt.sort.dir < 0 ? 'descending' : 'ascending') : 'none'; };
    var prevY = null;
    cols.forEach(function (wi, j) {
      var id = D.weeks[wi], m = /^(\d{4})-W(\d+)$/.exec(id), y = m ? m[1] : '', wn = m ? 'T' + m[2] : id, sub = '';
      if (many) { sub = y !== prevY ? y : ''; } else { var d = root.SI && root.SI.dates ? root.SI.dates[wi] : null; sub = d ? d.getUTCDate() + '/' + (d.getUTCMonth() + 1) : ''; }
      prevY = y;
      ths += '<th class="sx-wk' + (wi === li ? ' sx-lastc' : '') + '" scope="col" title="' + esc(wkLabel(id)) + '"><b>' + wn + '</b><small>' + sub + '</small></th>';
    });
    var head = '<tr><th class="sx-f1 sx-rk" scope="col" data-sort="rank" aria-sort="' + ariaS('last') + '" title="Hạng theo điểm tuần mới nhất">Rank</th>'
      + '<th class="sx-f2 sx-nm" scope="col" data-sort="name" aria-sort="' + ariaS('name') + '">Ngành' + arrow('name') + '</th>'
      + '<th class="sx-f3 sx-sl" scope="col" data-sort="neff" aria-sort="' + ariaS('neff') + '" title="SLCP: số cổ phiếu đủ điều kiện / Effective N (số mã hiệu dụng sau trọng số)">SLCP<small>ĐK / Eff.N</small></th>' + ths
      + '<th class="sx-dc" scope="col" data-sort="d4" aria-sort="' + ariaS('d4') + '" title="Thay đổi điểm percentile so với 4 tuần trước">Δ4W' + arrow('d4') + '</th><th class="sx-dc" scope="col" data-sort="d13" aria-sort="' + ariaS('d13') + '" title="Thay đổi điểm percentile so với 13 tuần trước">Δ13W' + arrow('d13') + '</th>'
      + '<th class="sx-rl" scope="col" data-sort="rel" aria-sort="' + ariaS('rel') + '">Độ tin cậy' + arrow('rel') + '</th></tr>';
    var dcell = function (v) { return '<td class="sx-dc ' + (!isNum(v) ? 'sx-na' : Math.round(v) > 0 ? 'sx-up' : Math.round(v) < 0 ? 'sx-dn' : '') + '">' + (isNum(v) ? (Math.round(v) > 0 ? '▲ +' : Math.round(v) < 0 ? '▼ −' : '') + Math.abs(Math.round(v)) : '–') + '</td>'; };
    rows.forEach(function (r, ri) {
      var href = hrefOf(r.sec), nm = '<span class="sx-dot" style="background:' + (root.SI && root.SI.colorOf ? root.SI.colorOf(r.key) : '#2938A8') + '"></span>' + (href ? '<a href="' + esc(href) + '" title="Mở dashboard ' + esc(r.label) + '">' + esc(r.label) + '</a>' : '<span>' + esc(r.label) + '</span>');
      var rl = REL[r.rel], cells = '';
      cols.forEach(function (wi) {
        var v = r.a ? r.a[wi] : null, last = wi === li ? ' sx-lastc' : '';
        cells += isNum(v) ? '<td class="sx-c sx-b' + bucket(v) + last + '" data-w="' + wi + '">' + Math.round(v) + '</td>' : '<td class="sx-c sx-nd' + last + '" data-w="' + wi + '">–</td>';
      });
      body += '<tr class="sx-row' + (stt.sel === r.key ? ' sx-sel' : '') + '" data-k="' + esc(r.key) + '" tabindex="0" aria-label="Mở chi tiết ' + esc(r.label) + '">'
        + '<th class="sx-f1 sx-rk" scope="row">' + (isNum(r.rank) ? r.rank : '–') + '</th><th class="sx-f2 sx-nm" scope="row">' + nm + '</th>'
        + '<td class="sx-f3 sx-sl">' + (isNum(r.elig) ? nf(r.elig, 0) : '–') + '<small>' + (isNum(r.eff) ? nf(r.eff, 1) : '–') + '</small></td>' + cells + dcell(r.d4) + dcell(r.d13)
        + '<td class="sx-rl' + (rl ? '' : ' sx-na') + '">' + (rl ? '<span class="sx-rb sx-rb-' + rl[1] + '" title="' + esc(Array.isArray(r.flags) && r.flags.length ? 'Cờ: ' + r.flags.join(', ') : 'Độ tin cậy độc lập với điểm số') + '">' + rl[0] + '</span>' : '–') + '</td></tr>';
    });
    return '<table class="sx-tbl" aria-label="Heatmap percentile sức mạnh các ngành"><thead>' + head + '</thead><tbody>' + body + '</tbody></table>';
  }

  /* ---------- drill-down 6 chart ---------- */
  function miniChart(host, title, sub, makeO, win, emptyMsg) {
    var card = document.createElement('div'); card.className = 'card si-card w-half sx-mini';
    card.innerHTML = '<div class="chart-title"><span>' + esc(title) + '</span></div><div class="chart-sub">' + esc(sub) + '</div><div class="si-legend"></div><div class="si-plot"></div>';
    host.appendChild(card);
    var ch = new root.SI.Chart({id: 'STRDD', title: title, unit: sub, draw: function (c) {
      var o = makeO(); if (!o) return {empty: (emptyMsg && emptyMsg()) || 'ngành này chưa có chuỗi cho chart (strength.json không có hoặc toàn null trong khoảng đang xem)'};
      var si = root.SI, z = si.state.zoom; si.state.zoom = [win[0], win[1]];
      try { return si.draw.line(c, o); } finally { si.state.zoom = z; }
    }}, card);
    card._ch = ch;
    ch.bindSvg = function (r) {   // chỉ hover + tooltip: kéo-zoom của chart nhỏ không đổi bộ lọc toàn trang
      var svg = this.svg, self = this; if (!svg) return;
      svg.addEventListener('pointermove', function (e) { var ov = e.target.closest && e.target.closest('.si-ov'); if (!ov) return; var q = svg.getBoundingClientRect(); var i = self.idxAt(e.clientX - q.left, +ov.dataset.l, +ov.dataset.w, r); self.setCross(i); showTip(e, r.tip ? r.tip(i, 0, 0, +ov.dataset.c) : ''); });
      svg.addEventListener('pointerleave', function () { hideTip(); self.setCross(null); });
    };
    ch.render(); return ch;
  }
  function drilldown(D, stt, host) {
    var key = stt.sel, sec = secOf(D, key), li = lastIdx(D), win = stt.win, href = hrefOf(sec);
    var mk = function (defs, extra) { return function () {
      var series = []; defs.forEach(function (d, i) { var a = scaleArr(d.f === 'M' ? mser(D, d.m, key) : ser(D, d.f, key), d.sc); if (a && a.slice(win[0], win[1] + 1).some(isNum)) series.push({key: d.f + (d.m || ''), label: d.l, color: d.c || PAL[i % PAL.length], v: a, dash: d.dash}); });
      if (!series.length) return null; return Object.assign({series: series, h: 250, endLabels: false}, typeof extra === 'function' ? extra(series) : extra);
    }; };
    var pf = function (v) { return nf(v, 0); }, p1 = function (v) { return nf(v, 1) + '%'; };
    host.innerHTML = '<div class="sx-dd-head"><div><b>' + esc(sec.label || key) + '</b> · chi tiết ' + esc(wkLabel(D.weeks[win[0]])) + ' – ' + esc(wkLabel(D.weeks[win[1]])) + (href ? ' · <a href="' + esc(href) + '">Mở dashboard ngành ›</a>' : '') + '</div><button type="button" class="si-btn sm sx-close" data-sx="close" aria-label="Đóng chi tiết">Đóng ×</button></div><div class="si-grid sx-dd-grid"></div>';
    var g = host.querySelector('.sx-dd-grid');
    var ref = [{y: 80, label: '80', color: '#5B66AD'}, {y: 20, label: '20', color: '#C8553D'}];
    miniChart(g, 'Percentile theo bốn nhóm điểm', 'Thang 0–100 so với các ngành cùng tuần · đường tham chiếu 80 và 20', mk(METRICS.map(function (m, i) { return {f: 'M', m: m[0], l: m[1], c: PAL[i]}; }), {fixed: [0, 100], fmt: pf, ref: ref}), win);
    miniChart(g, 'Sức mạnh tổng hợp và vùng các mô hình', 'Percentile mô hình chính; vùng = min–max của các mô hình A/B/C, nét đứt = trung vị', function () {
      var base = mk([{f: 'M', m: 'strength', l: 'Sức mạnh tổng hợp', c: PAL[0]}], {fixed: [0, 100], fmt: pf, ref: ref})(); if (!base) return null;
      var lo = ser(D, 'model_pct_min', key), hi = ser(D, 'model_pct_max', key), md = ser(D, 'model_pct_median', key); if (lo && hi && any(lo) && any(hi)) base.band = {lo: lo, hi: hi, mid: md || null, color: '#8997D6'}; return base;
    }, win);
    miniChart(g, 'Đóng góp vào điểm tổng hợp', 'Điểm z đã trọng số: sức mạnh tương đối, độ rộng, giao dịch', mk([{f: 'contrib_rs', l: 'Sức mạnh tương đối', c: PAL[0]}, {f: 'contrib_breadth', l: 'Độ rộng', c: PAL[1]}, {f: 'contrib_trading', l: 'Giao dịch', c: PAL[3]}], {zero: true, fmt: function (v) { return nf(v, 2); }}), win);
    miniChart(g, 'Lợi suất vượt VN-Index', 'Điểm phần trăm, cửa sổ 4, 13 và 26 tuần', mk([{f: 'ex_4w', l: '4W', sc: 'x100', c: PAL[1]}, {f: 'ex_13w', l: '13W', sc: 'x100', c: PAL[0]}, {f: 'ex_26w', l: '26W', sc: 'x100', c: PAL[2]}], {zero: true, fmt: function (v) { return nf(v, 1); }}), win);
    var eligMsg = function () {
      var e = ser(D, 'eligible_n', key), mx = null; if (e) for (var i = win[0]; i <= win[1]; i++) if (isNum(e[i]) && (mx == null || e[i] > mx)) mx = e[i];
      return isNum(mx) && mx < 3 ? 'Ngành chỉ có ' + nf(mx, 0) + ' mã đủ điều kiện thanh khoản; cần ≥ 3 để tính độ rộng.' : null;
    };
    miniChart(g, 'Độ rộng của ngành', '% cổ phiếu vượt VN-Index 13W, trên MA10, trên MA26, mới đỉnh 26 tuần', mk([{f: 'out13_pct', l: 'Vượt VN-Index 13W', sc: 'auto', c: PAL[0]}, {f: 'ma10_pct', l: 'Trên MA10', sc: 'auto', c: PAL[1]}, {f: 'ma26_pct', l: 'Trên MA26', sc: 'auto', c: PAL[2]}, {f: 'new_high26_pct', l: 'Mới đỉnh 26 tuần', sc: 'auto', c: PAL[3]}], {fixed: [0, 100], fmt: p1}), win, eligMsg);
    var tradeSub = ' · hoạt động giao dịch, không phải dòng tiền mua ròng';
    miniChart(g, 'Hoạt động giao dịch: thị phần GTGD', 'Tỷ trọng GTGD của ngành trong toàn thị trường (%)' + tradeSub, mk([{f: 'val_share', l: 'Thị phần GTGD', sc: 'auto', c: PAL[0]}], {fmt: p1}), win);
    miniChart(g, 'Hoạt động giao dịch: khối lượng tương đối', 'GTGD tuần so với trung vị 26 tuần của chính ngành (lần); đường 1 = bằng trung vị', mk([{f: 'rel_volume26', l: 'Relative volume 26W', c: PAL[1]}], {ref: [{y: 1, label: '1', color: '#8A93A6'}], fmt: function (v) { return nf(v, 2) + '×'; }}), win);
    miniChart(g, 'Hoạt động giao dịch: vòng quay free-float', 'GTGD tuần / vốn hóa free-float (%, theo free-float hiện tại, không point-in-time)', mk([{f: 'turnover_ff', l: 'Turnover free-float', c: PAL[3]}], {fmt: function (v) { return nf(v, 2) + '%'; }}), win);
    miniChart(g, 'Đối chiếu: lợi suất vượt VN-Index 4W', 'Xem cùng các chart giao dịch ở trên: thanh khoản tăng khi giá vượt trội hay khi bán tháo (điểm phần trăm)', mk([{f: 'ex_4w', l: 'Vượt VN-Index 4W', sc: 'x100', c: PAL[2]}], {zero: true, fmt: function (v) { return nf(v, 1); }}), win);
  }

  function insightsHtml(D) {
    var I = dataOf('strengthins'); if (!I) return '';
    var items = Array.isArray(I.insights) ? I.insights : Array.isArray(I.items) ? I.items : [];
    items = items.slice(0, 6).map(function (x) { var t = typeof x === 'string' ? x : (x && (x.text || x.summary || x.vi)); if (!t) return ''; var sec = x && x.sector ? secOf(D, x.sector) : null, href = sec ? hrefOf(Object.assign({route_key: x.route_key}, sec)) : (x && x.route_key && root.DashboardSite ? (function () { try { return root.DashboardSite.href(x.route_key); } catch (e) { return null; } })() : null);
      return '<li>' + (sec ? (href ? '<a class="sx-chip" href="' + esc(href) + '">' + esc(sec.label) + '</a> ' : '<span class="sx-chip">' + esc(sec.label) + '</span> ') : '') + esc(sec && t.indexOf(sec.label) === 0 ? t.slice(sec.label.length).replace(/^\s*[:\-–,]?\s*/, '') || t : t) + '</li>'; }).filter(Boolean);
    return items.length ? '<ul class="sx-ins" aria-label="Nhận định tự động">' + items.join('') + '</ul>' : '';
  }

  function drawHeat(spec) {
    return function (c) {
      var wait = ensure('strength', rerender(c)); if (wait) return wait;
      var D = dataOf('strength'); if (!D || !Array.isArray(D.weeks) || !D.sectors || !D.series) return {empty: 'strength.js có cấu trúc lạ (thiếu weeks/sectors/series)'};
      var stt = stateOf(spec.id, spec.metric), li = lastIdx(D), W = c.width();
      soft('strengthins', rerender(c));
      var out = {svg: '', W: W, H: 20, i0: 0, i1: 0, cells: [], legend: [], csv: function () {
        var rows = buildRows(D, stt.metric), cols = colsOf(D, stt); return {head: ['Ngành'].concat(cols.map(function (i) { return D.weeks[i]; })).concat(['Δ4W', 'Δ13W', 'Số CP đủ ĐK', 'Effective N', 'Độ tin cậy']), rows: sortRows(rows, stt.sort).map(function (r) { return [r.label].concat(cols.map(function (i) { return r.a && isNum(r.a[i]) ? +r.a[i].toFixed(2) : ''; })).concat([isNum(r.d4) ? +r.d4.toFixed(2) : '', isNum(r.d13) ? +r.d13.toFixed(2) : '', isNum(r.elig) ? r.elig : '', isNum(r.eff) ? +r.eff.toFixed(2) : '', r.rel || '']); })}; }};
      Promise.resolve().then(function () { if (c.body.isConnected) mountHeat(c, D, spec, stt); });
      return out;
    };
  }
  function colsOf(D, stt) {
    var li = lastIdx(D), n = RANGES.filter(function (r) { return r[0] === stt.range; })[0][1], first = 0;
    for (; first <= li; first++) { var ok = false; for (var s = 0; s < D.sectors.length && !ok; s++) { var a = mser(D, stt.metric, D.sectors[s].key); if (a && isNum(a[first])) ok = true; } if (ok) break; }
    var i0 = Math.max(first > li ? li : first, li - Math.min(n, li + 1) + 1), cols = []; for (var i = i0; i <= li; i++) cols.push(i); return cols;
  }
  function mountHeat(c, D, spec, stt) {
    var host = c.body, prev = host.querySelector('.sx-scroll'); if (prev) { stt.scroll = prev.scrollLeft; stt.atEnd = prev.scrollLeft + prev.clientWidth >= prev.scrollWidth - 4; }
    var rows = sortRows(buildRows(D, stt.metric), stt.sort), cols = colsOf(D, stt), li = lastIdx(D);
    stt.win = [cols[0], li];
    var seg = function (attr, list, cur) { return '<div class="seg" role="group">' + list.map(function (x) { return '<button type="button" ' + attr + '="' + esc(x[0]) + '" aria-pressed="' + (x[0] === cur) + '">' + esc(x[1] != null && typeof x[1] === 'string' ? x[1] : x[0]) + '</button>'; }).join('') + '</div>'; };
    var nNull = rows.filter(function (r) { return !isNum(r.last); }).length;
    host.innerHTML = '<div class="sx-root"><div class="sx-bar"><div class="sx-grp"><span>Khoảng</span>' + seg('data-sx-range', RANGES.map(function (r) { return [r[0], r[0]]; }), stt.range) + '</div>'
      + '<div class="sx-grp"><span>Điểm</span>' + seg('data-sx-metric', METRICS, stt.metric) + '</div>'
      + '<label class="sx-grp"><span>Sắp xếp</span><select data-sx-sort>' + SORTS.map(function (s) { return '<option value="' + s[0] + '"' + (stt.sort.k === s[0] ? ' selected' : '') + '>' + esc(s[1]) + '</option>'; }).join('') + '</select></label></div>'
      + '<div class="sx-legend" aria-label="Thang màu percentile"><span>Percentile 0–100 so với các ngành cùng tuần:</span>' + [[1, '0–19'], [2, '20–39'], [3, '40–59'], [4, '60–79'], [5, '80–100']].map(function (b) { return '<i class="sx-b' + b[0] + '"></i>' + b[1]; }).join(' ') + '<i class="sx-nd"></i>thiếu dữ liệu</div>'
      + insightsHtml(D)
      + '<div class="sx-scroll" tabindex="0" role="region" aria-label="Bảng heatmap, cuộn ngang để xem các tuần">' + heatHtml(D, stt, rows, cols) + '</div>'
      + '<p class="sx-note"><a href="#bt" data-sx-bt>Xem kiểm chứng định lượng của Sức mạnh ngành (IC, nhóm ngũ phân vị, chi phí)</a>. Tuần mới nhất đủ dữ liệu: <b>' + esc(wkLabel(D.weeks[li])) + '</b> (in đậm). Hàng xếp theo điểm tuần mới nhất; click tên ngành để mở dashboard ngành, click hàng để xem chi tiết. SLCP = số cổ phiếu đủ điều kiện của ngành / Effective N. Ô "–" = thiếu dữ liệu, không nội suy.' + (nNull ? ' ' + nNull + ' ngành chưa có điểm ở tuần mới nhất.' : '') + '</p>'
      + '<p class="sx-note">Mô hình chính thức hiện là A (100% sức mạnh tương đối điều chỉnh rủi ro, làm mượt EMA3; tạm thời). Độ rộng và Hoạt động giao dịch là chỉ báo xác nhận riêng. Percentile là thứ hạng tương đối giữa các ngành, không phải xác suất tăng giá; xem <a href="#bt" data-sx-bt>tab kiểm chứng</a>.</p>'
      + '<div class="sx-dd" id="sxdd-' + esc(spec.id) + '"></div></div>';
    var bl = host.querySelector('[data-sx-bt]'); if (bl) bl.addEventListener('click', function () { var n = 0, go = function () { var bs = document.querySelectorAll('#siSub .tabbtn'), b = null; for (var i = 0; i < bs.length; i++) if (/Kiểm chứng Sức mạnh/.test(bs[i].textContent)) b = bs[i]; if (b) b.click(); else if (n++ < 20) setTimeout(go, 100); }; setTimeout(go, 50); });
    var sc = host.querySelector('.sx-scroll'); sc.scrollLeft = stt.atEnd !== false || stt.scroll == null ? sc.scrollWidth : stt.scroll;
    if (stt.sel && rows.some(function (r) { return r.key === stt.sel; })) drilldown(D, stt, host.querySelector('.sx-dd'));
    var again = function () { mountHeat(c, D, spec, stt); };
    host.onclick = function (e) {
      var t = e.target, b;
      if ((b = t.closest('[data-sx-range]'))) { stt.range = b.dataset.sxRange; stt.atEnd = true; return again(); }
      if ((b = t.closest('[data-sx-metric]'))) { stt.metric = b.dataset.sxMetric; return again(); }
      if ((b = t.closest('[data-sx="close"]'))) { stt.sel = null; return again(); }
      if ((b = t.closest('th[data-sort]'))) { var k = b.dataset.sort === 'rank' ? 'last' : b.dataset.sort; stt.sort = stt.sort.k === k ? {k: k, dir: -stt.sort.dir} : {k: k, dir: k === 'name' ? 1 : -1}; return again(); }
      if (t.closest('a')) return;
      if ((b = t.closest('tr.sx-row'))) { stt.sel = stt.sel === b.dataset.k ? null : b.dataset.k; stt.scrollY = null; again(); var dd = host.querySelector('.sx-dd'); if (stt.sel && dd && dd.scrollIntoView) dd.scrollIntoView({block: 'nearest', behavior: 'smooth'}); }
    };
    host.onchange = function (e) { var s = e.target.closest('[data-sx-sort]'); if (s) { stt.sort = {k: s.value, dir: s.value === 'name' ? 1 : -1}; again(); } };
    host.onkeydown = function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('sx-row')) { e.preventDefault(); e.target.click(); } };
    host.onmousemove = function (e) {
      var td = e.target.closest && e.target.closest('td.sx-c'); if (!td) { var h = e.target.closest && e.target.closest('td.sx-dc,td.sx-sl,td.sx-rl'); if (!h) return hideTip(); return showTip(e, rowTip(D, stt, h.parentNode.dataset.k, h)); }
      showTip(e, tipCell(D, stt.metric, td.parentNode.dataset.k, +td.dataset.w));
    };
    host.onmouseleave = hideTip;
  }
  function rowTip(D, stt, key, td) {
    var sec = secOf(D, key), li = lastIdx(D), h = '<div class="h">' + esc(sec.label || key) + ' · ' + esc(wkLabel(D.weeks[li])) + '</div>';
    if (td.classList.contains('sx-sl')) { var el = ser(D, 'eligible_n', key), ef = ser(D, 'effective_n', key), t1 = ser(D, 'top1_w', key), t3 = ser(D, 'top3_w', key); return h + '<div class="r"><span>Số cổ phiếu đủ điều kiện</span><b>' + (el && isNum(el[li]) ? nf(el[li], 0) : '–') + '</b></div><div class="r"><span>Effective N</span><b>' + (ef && isNum(ef[li]) ? nf(ef[li], 1) : '–') + '</b></div>' + (t1 && isNum(t1[li]) ? '<div class="r"><span>Tỷ trọng mã lớn nhất</span><b>' + frac(t1[li]) + '</b></div>' : '') + (t3 && isNum(t3[li]) ? '<div class="r"><span>Tỷ trọng 3 mã lớn nhất</span><b>' + frac(t3[li]) + '</b></div>' : '') + '<div class="m">Effective N thấp: điểm ngành bị chi phối bởi vài mã.</div>'; }
    if (td.classList.contains('sx-rl')) { var rl = ser(D, 'reliability', key), fl = ser(D, 'reliability_flags', key); var f = fl && Array.isArray(fl[li]) && fl[li].length ? fl[li].join(', ') : null; return h + '<div class="r"><span>Độ tin cậy</span><b>' + (rl && REL[rl[li]] ? REL[rl[li]][0] : '–') + '</b></div>' + (f ? '<div class="r"><span>Cờ</span><b>' + esc(f) + '</b></div>' : '') + '<div class="m">Đánh giá độc lập, không cộng vào điểm sức mạnh.</div>'; }
    return h + '<div class="m">Thay đổi điểm percentile (đơn vị: điểm) so với 4 hoặc 13 tuần trước; "–" nếu thiếu một trong hai tuần.</div>';
  }

  /* ---------- tab Kiểm chứng: chart backtest ---------- */
  var fmtOf = function (f) { return f === 'pct' ? function (v) { return nf(v, 1) + '%'; } : f === 'int' ? function (v) { return nf(v, 0); } : f === 'num3' ? function (v) { return nf(v, 3); } : function (v) { return nf(v, 2); }; };
  function btSeries(B, ch) {
    var si = S(), W = si.weeks, aligned = B.weeks && EXT.loader && !(B.weeks.length === W.length && B.weeks[B.weeks.length - 1] === W[W.length - 1]);
    return (ch.series || []).map(function (s, i) {
      var v = Array.isArray(s.v) ? s.v : []; if (aligned) v = EXT.loader.alignToWeeks(B.weeks, v, W);
      return {key: s.key || s.id || ('s' + i), label: s.label || s.key || ('Chuỗi ' + (i + 1)), color: s.color || PAL[i % PAL.length], dash: s.dash, w: s.w, v: v};
    }).filter(function (s) { return any(s.v); });
  }

  /* Bộ chuyển đổi: strength-backtest.js (si-strength-backtest/1) -> charts/table mà UI dùng. Nếu file đã có sẵn charts thì giữ nguyên. */
  function adaptBt(B) {
    if (!B) return B; if (B.charts || !B.cum_performance) return B; if (B._sx) return B._sx;
    var W = B.weeks || [], cp = B.cum_performance, idx = {}; W.forEach(function (w, i) { idx[w] = i; });
    var expand = function (a, cw) { var o = new Array(W.length).fill(null); (a || []).forEach(function (v, j) { var i = idx[(cw || cp.weeks)[j]]; if (i != null && isNum(v)) o[i] = v; }); return o; };
    var km = (B.key_models && B.key_models.length ? B.key_models : ['A_raw']), mid = km[0], M = cp.models[mid] || {};
    var lab = function (id) { var c = (B.candidates || []).filter(function (x) { return x.id === id; })[0]; return c ? c.label.replace(/:.*$/, '') + ' · ' + id : id; };
    var col = {Q5: PAL[0], Q1: PAL[2], bm: '#8a92a3', a: PAL[0], c: PAL[1], s: PAL[3]};
    var x100 = function (a) { return a.map(function (v) { return isNum(v) ? v * 100 : null; }); };
    var q = function (h, part) { var g = B.quintiles && B.quintiles[mid] && B.quintiles[mid][h] && B.quintiles[mid][h][part]; return g ? ['Q1', 'Q2', 'Q3', 'Q4', 'Q5'].map(function (k) { return g.groups[k] && isNum(g.groups[k].mean_excess) ? g.groups[k].mean_excess * 100 : null; }) : []; };
    var gp = function (id, k, f) { var g = cp.models[id] && cp.models[id].groups[k]; return expand(g && g[f]); };
    var bm = expand(cp.benchmark_vnindex), sp = function (f) { var a = gp(mid, 'Q5', f), b = gp(mid, 'Q1', f); return a.map(function (v, i) { return isNum(v) && isNum(b[i]) ? v - b[i] : null; }); };
    var roll = function (id, h, w, f) { var r = B.rolling && B.rolling[id] && B.rolling[id][h] && B.rolling[id][h][w]; return r ? r[f] || [] : []; };
    var ma13 = function (a) { return a.map(function (v, i) { if (i < 12) return null; var t = 0, n = 0; for (var j = i - 12; j <= i; j++) if (isNum(a[j])) { t += a[j]; n++; } return n === 13 ? t / n : null; }); };
    var mname = lab(mid);
    var charts = [
      {id: 'bt_quintile', type: 'bar', fmt: 'pct', sub: 'Lợi suất vượt VN-Index trung bình sau tín hiệu, theo nhóm điểm (' + mname + ') · Q1 yếu nhất, Q5 mạnh nhất', categories: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5'], series: [{key: 'f13', label: '13 tuần, toàn mẫu', color: PAL[0], v: q('13', 'full')}, {key: 't13', label: '13 tuần, đoạn kiểm tra ngoài mẫu', color: PAL[2], v: q('13', 'test')}, {key: 'f4', label: '4 tuần, toàn mẫu', color: PAL[1], v: q('4', 'full')}]},
      {id: 'bt_cum', type: 'line', fmt: 'num2', sub: 'Chỉ số 100 = đầu kỳ · ' + mname + ' · giá điều chỉnh, VN-Index là chỉ số giá nên chênh lệch có lợi cho nhóm ngành · net đã trừ phí và trượt giá', series: [{key: 'q5g', label: 'Q5 gross', color: PAL[0], dash: '4 3', v: gp(mid, 'Q5', 'gross')}, {key: 'q5n', label: 'Q5 net', color: PAL[0], v: gp(mid, 'Q5', 'net')}, {key: 'q1n', label: 'Q1 net', color: PAL[2], v: gp(mid, 'Q1', 'net')}, {key: 'bm', label: 'VN-Index', color: col.bm, v: bm}]},
      {id: 'bt_spread', type: 'line', fmt: 'num2', zero: true, sub: 'Chênh lệch điểm chỉ số Q5 trừ Q1 (tính từ hai đường tích lũy) · chỉ để chẩn đoán, ngành không bán khống được', series: [{key: 'sg', label: 'Q5 − Q1 gross', color: PAL[0], dash: '4 3', v: sp('gross')}, {key: 'sn', label: 'Q5 − Q1 net', color: PAL[0], v: sp('net')}]},
      {id: 'bt_ic', type: 'line', fmt: 'num3', zero: true, sub: 'Hệ số tương quan hạng giữa điểm tuần t và lợi suất forward 13 tuần (' + mname + '), cửa sổ cuốn 26 và 52 tuần · quan sát chồng lấn nên các tuần kề nhau không độc lập', series: [{key: 'ic26', label: 'IC cuốn 26 tuần', color: PAL[0], v: roll(mid, '13', '26', 'rank_ic')}, {key: 'ic52', label: 'IC cuốn 52 tuần', color: PAL[1], v: roll(mid, '13', '52', 'rank_ic')}]},
      {id: 'bt_turnover', type: 'line', fmt: 'pct', sub: 'Tỷ trọng danh mục Q5 phải thay mỗi tuần (một chiều), trung bình trượt 13 tuần', series: km.map(function (id, i) { return {key: 'to' + id, label: lab(id), color: PAL[i % PAL.length], v: ma13(x100(gp(id, 'Q5', 'turnover')))}; })},
      {id: 'bt_models', type: 'line', fmt: 'num2', sub: 'Q5 net của từng mô hình và baseline động lượng 13 tuần, chỉ số 100 = đầu kỳ', series: km.map(function (id, i) { return {key: 'm' + id, label: lab(id), color: PAL[i % PAL.length], v: gp(id, 'Q5', 'net')}; }).concat([{key: 'bm2', label: 'VN-Index', color: col.bm, dash: '4 3', v: bm}])}
    ];
    var rows = [], pc = function (v) { return isNum(v) ? v * 100 : null; };
    km.forEach(function (id) { [4, 13].forEach(function (h) {
      var c = B.comparison && B.comparison[id] && B.comparison[id][h], ps = B.portfolio_stats && B.portfolio_stats[id] && B.portfolio_stats[id].Q5, n = ps && ps.net || {};
      if (!c || !c.full) return; var ic = c.full.ic || {}, spd = c.full.spread || {}, te = c.test && c.test.ic || {};
      rows.push({model: lab(id), h: h + 'W', ic: ic.mean, t: ic.hac_t, p: ic.hac_p, ph: ic.hac_p_holm, ci: isNum(ic.boot_ci_lo) && isNum(ic.boot_ci_hi) ? nf(ic.boot_ci_lo, 3) + ' đến ' + nf(ic.boot_ci_hi, 3) : null, pos: pc(ic.pct_pos), spd: pc(spd.mean), oos: te.mean, cagr: pc(n.cagr), sh: n.sharpe, mdd: pc(n.max_drawdown), ir: n.info_ratio});
    }); });
    var table = {columns: [{k: 'model', label: 'Mô hình'}, {k: 'h', label: 'Forward'}, {k: 'ic', label: 'IC trung bình', fmt: 'num3', tip: 'Hệ số tương quan hạng điểm với lợi suất vượt trội forward, toàn mẫu'}, {k: 't', label: 't (HAC)', fmt: 'num2', tip: 'Thống kê t hiệu chỉnh tự tương quan (Newey-West)'}, {k: 'p', label: 'p (HAC)', fmt: 'num3'}, {k: 'ph', label: 'p sau Holm', fmt: 'num3', tip: 'Đã hiệu chỉnh cho nhiều kiểm định'}, {k: 'ci', label: 'Khoảng bootstrap 95%', tip: 'Moving block bootstrap'}, {k: 'pos', label: '% tuần IC dương', fmt: 'pct'}, {k: 'spd', label: 'Q5 − Q1 forward', fmt: 'pct', tip: 'Chênh lệch lợi suất vượt trội trung bình, Q5 trừ Q1'}, {k: 'oos', label: 'IC ngoài mẫu', fmt: 'num3', tip: 'Đoạn kiểm tra giữ kín, báo một lần'}, {k: 'cagr', label: 'CAGR Q5 net', fmt: 'pct'}, {k: 'sh', label: 'Sharpe Q5 net', fmt: 'num2'}, {k: 'mdd', label: 'MDD Q5 net', fmt: 'pct'}], rows: rows,
      note: 'Quan sát forward chồng lấn nên p dùng HAC và bootstrap theo khối; sau hiệu chỉnh Holm cho ' + ((B.multiple_testing && B.multiple_testing.n_tests_ic_family) || '?') + ' kiểm định, p cao hơn p thô. CAGR so với VN-Index (chỉ số giá) thiên lệch có lợi cho nhóm ngành.'};
    B._sx = Object.assign({}, B, {charts: charts, table: table, methodology: (B.assumptions || []).concat(B.splits ? ['Chia mẫu: phát triển ' + B.splits.dev.from + ' đến ' + B.splits.dev.to + '; kiểm tra ngoài mẫu ' + B.splits.test.from + ' đến ' + B.splits.test.to + ' (' + B.splits.test.n_weeks + ' tuần), embargo ' + B.splits.embargo_weeks + ' tuần.'] : [])});
    return B._sx;
  }
  function drawBars(c, ch, fmt) {
    var cats = ch.categories || [], ser0 = (ch.series || []).filter(function (s) { return any(s.v); });
    if (!cats.length || !ser0.length) return {empty: 'chart chưa có categories/series'};
    var W = c.width(), H = c.H(ch.h || 280), l = 54, r = 12, t = 14, b = 44, w = W - l - r, h = H - t - b, lo = 0, hi = 0;
    ser0.forEach(function (s) { s.v.forEach(function (v) { if (isNum(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }); });
    var sc = root.SI.nice(lo, hi), Y = function (v) { return t + (1 - (v - sc.lo) / (sc.hi - sc.lo)) * h; }, s = '';
    sc.t.forEach(function (v) { s += '<line x1="' + l + '" x2="' + (l + w) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="var(--si-grid)"/><text x="' + (l - 7) + '" y="' + (Y(v) + 4).toFixed(1) + '" font-size="11" fill="var(--si-mute)" text-anchor="end">' + esc(fmt(v)) + '</text>'; });
    var gw = w / cats.length, bw = Math.min(34, gw * .78 / ser0.length), y0 = Y(0);
    cats.forEach(function (cat, i) {
      ser0.forEach(function (q, j) { var v = q.v[i]; if (!isNum(v)) return; var x = l + i * gw + (gw - bw * ser0.length) / 2 + j * bw, y = Y(v), col = q.color || PAL[j % PAL.length];
        s += '<rect x="' + x.toFixed(1) + '" y="' + Math.min(y, y0).toFixed(1) + '" width="' + (bw - 2).toFixed(1) + '" height="' + Math.max(1, Math.abs(y - y0)).toFixed(1) + '" fill="' + col + '" rx="2"><title>' + esc(cat + ' · ' + (q.label || '') + ': ' + fmt(v)) + '</title></rect>'; });
      s += '<text x="' + (l + i * gw + gw / 2).toFixed(1) + '" y="' + (H - b + 16) + '" font-size="11" fill="var(--si-mute)" text-anchor="middle">' + esc(String(cat).slice(0, 14)) + '</text>';
    });
    s += '<line x1="' + l + '" x2="' + (l + w) + '" y1="' + y0.toFixed(1) + '" y2="' + y0.toFixed(1) + '" stroke="var(--si-ink)" opacity=".55"/>';
    return {svg: s, W: W, H: H, i0: 0, i1: 0, cells: [], legend: ser0.map(function (q, j) { return {key: q.key || ('s' + j), label: q.label, color: q.color || PAL[j % PAL.length], static: true}; }),
      csv: function () { return {head: ['Nhóm'].concat(ser0.map(function (q) { return q.label; })), rows: cats.map(function (cat, i) { return [cat].concat(ser0.map(function (q) { return isNum(q.v[i]) ? q.v[i] : ''; })); })}; }};
  }
  function drawBt(id) {
    return function (c) {
      var wait = ensure('strengthbt', rerender(c)); if (wait) return wait;
      var B = adaptBt(dataOf('strengthbt')), ch = B && (B.charts || []).filter(function (x) { return x.id === id; })[0];
      if (!ch) return {empty: 'strength-backtest.js chưa có chart "' + id + '" (build_sector_strength_backtest.py chưa xuất mục này)'};
      var sub = c.card.querySelector('.chart-sub'); if (sub && ch.sub) sub.textContent = ch.sub;
      var fmt = fmtOf(ch.fmt);
      if (ch.type === 'bar') return drawBars(c, ch, fmt);
      var series = btSeries(B, ch); if (!series.length) return {empty: 'chart "' + id + '" chưa có chuỗi hợp lệ'};
      var lo = Infinity, hi = -1; series.forEach(function (s) { s.v.forEach(function (v, i) { if (isNum(v)) { if (i < lo) lo = i; if (i > hi) hi = i; } }); });
      var si = root.SI, z = si.state.zoom; si.state.zoom = [lo, hi];
      try { return si.draw.line(c, {series: series, h: ch.h || 280, fmt: fmt, zero: !!ch.zero, ref: ch.ref, fixed: ch.fixed, endLabels: false}); } finally { si.state.zoom = z; }
    };
  }
  function htmlOnly(c, build) {   // thẻ chứa HTML thay vì SVG: dựng ngay sau khi Chart.render xong
    var W = c.width();
    Promise.resolve().then(function () { if (c.body.isConnected) c.body.innerHTML = build(); });
    return {svg: '', W: W, H: 20, i0: 0, i1: 0, cells: [], legend: []};
  }
  function drawTable(c) {
    var wait = ensure('strengthbt', rerender(c)); if (wait) return wait;
    var B = adaptBt(dataOf('strengthbt')), T = B && B.table; if (!T || !Array.isArray(T.columns) || !Array.isArray(T.rows) || !T.rows.length) return {empty: 'strength-backtest.js chưa có bảng tổng hợp (table.columns / table.rows)'};
    var cell = function (col, row) { var v = row[col.k]; if (v == null || v === '') return '–'; if (typeof v === 'number') return col.fmt === 'pct' ? nf(v, 1) + '%' : col.fmt === 'int' ? nf(v, 0) : col.fmt === 'num3' ? nf(v, 3) : nf(v, 2); return esc(v); };
    var out = {csv: function () { return {head: T.columns.map(function (x) { return x.label || x.k; }), rows: T.rows.map(function (r) { return T.columns.map(function (x) { return r[x.k] == null ? '' : r[x.k]; }); })}; }};
    return Object.assign(htmlOnly(c, function () {
      return '<div class="sx-tw"><table class="sx-bt"><thead><tr>' + T.columns.map(function (x, j) { return '<th class="' + (j ? 'n' : '') + '"' + (x.tip ? ' title="' + esc(x.tip) + '"' : '') + '>' + esc(x.label || x.k) + '</th>'; }).join('') + '</tr></thead><tbody>'
        + T.rows.map(function (r) { return '<tr>' + T.columns.map(function (x, j) { return '<td class="' + (j ? 'n' : '') + '">' + cell(x, r) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' + (T.note ? '<p class="sx-note">' + esc(T.note) + '</p>' : '');
    }), out);
  }
  function drawMeth(c) {
    var wait = ensure('strength', rerender(c)); if (wait) return wait;
    soft('strengthbt', rerender(c));
    var D = dataOf('strength'), B = adaptBt(dataOf('strengthbt')), cf = D.config || {}, li = [];
    var w = cf.weights ? 'Điểm tổng hợp = ' + Object.keys(cf.weights).map(function (k) { return ({rs: 'sức mạnh tương đối', breadth: 'độ rộng', trading: 'giao dịch'}[k] || k) + ' ' + Math.round(cf.weights[k] * 100) + '%'; }).join(' + ') + '.' : null;
    if (w) li.push(w);
    if (cf.std) li.push('Chuẩn hóa chéo ngành: ' + cf.std + '; percentile = 100 × (N − hạng) / (N − 1), đồng hạng lấy hạng trung bình, N < 2 thì để trống.');
    if (cf.smoothing) li.push('Làm mượt: ' + cf.smoothing + ' (áp trên điểm tổng hợp, không làm mượt hạng).');
    if (cf.primary_index) li.push('Chỉ số ngành chính: ' + (typeof cf.primary_index === 'string' ? cf.primary_index : JSON.stringify(cf.primary_index)) + '.');
    li.push('Chỉ dùng thông tin đến cuối tuần t; tuần chưa hoàn thành không đưa vào lịch sử chính thức và không vào backtest.');
    li.push('Độ tin cậy được đánh giá độc lập (số mã đủ điều kiện, Effective N, độ tập trung, bất đồng giữa các mô hình) và không cộng vào điểm.');
    var lim = (D.limitations || []).concat(B && Array.isArray(B.limitations) ? B.limitations : []);
    var bm = B && B.methodology ? (Array.isArray(B.methodology) ? B.methodology : [B.methodology]) : [];
    return htmlOnly(c, function () {
      return '<details class="sx-meth"><summary>Phương pháp và giới hạn của backtest</summary><ul>' + li.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'
        + (bm.length ? '<h4>Thiết kế backtest</h4><ul>' + bm.map(function (x) { var t = typeof x === 'string' ? x : (x.title ? x.title + ': ' : '') + (x.text || ''); return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '<p class="sx-note">Chưa có mô tả thiết kế backtest (strength-backtest.js chưa nạp được).</p>')
        + (B && Array.isArray(B.conclusion) && B.conclusion.length ? '<h4>Kết luận kiểm chứng (tự động từ kết quả backtest)</h4><ul>' + B.conclusion.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '')
        + (lim.length ? '<h4>Hạn chế</h4><ul>' + lim.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '</details>';
    });
  }

  /* ---------- đăng ký spec ---------- */
  function reg(sp) { sp.order = sp.order == null ? 700 + EXT.specs.length : sp.order; sp.src = sp.src || SRC; sp.source = sp.src; EXT.specs.push(sp); return sp; }
  var HOW = 'Mỗi ô là percentile (0–100) của ngành so với các ngành khác trong cùng tuần, tính từ điểm tổng hợp = sức mạnh tương đối + độ rộng + hoạt động giao dịch (chuẩn hóa chéo ngành, làm mượt, không look-ahead). Ô trống "–" là thiếu dữ liệu, không nội suy. Δ4W/Δ13W là thay đổi điểm percentile. SLCP = số cổ phiếu đủ điều kiện / Effective N. Độ tin cậy đánh giá độc lập, không cộng vào điểm. Chỉ mang tính mô tả và nghiên cứu, không phải khuyến nghị đầu tư.';
  var h1 = {id: 'OV01', replaces: 'OV01', tab: 'ov', sub: '', title: 'Heatmap sức mạnh các ngành (percentile)', unit: 'Percentile 0–100 theo tuần · điểm tổng hợp sức mạnh, động lượng, độ rộng, giao dịch', w: 'full', h: 520, how: HOW, metric: 'strength'}; h1.draw = drawHeat(h1); reg(h1);
  var h2 = {id: 'RS02', replaces: 'RS02', tab: 'rs', sub: 'Hạng & hiệu suất', title: 'Heatmap động lượng giá theo tuần (percentile)', unit: 'Percentile 0–100 theo tuần · mặc định điểm Động lượng giá, chuyển được sang các điểm khác', w: 'full', h: 520, how: HOW, metric: 'momentum'}; h2.draw = drawHeat(h2); reg(h2);
  var BT = [['STR_BT01', 'Lợi suất forward theo nhóm ngũ phân vị', 'Trung bình lợi suất vượt trội theo từng nhóm sức mạnh (Q1 yếu nhất, Q5 mạnh nhất)', 'bt_quintile'],
    ['STR_BT02', 'Hiệu suất tích lũy theo nhóm (gross và net)', 'Nhóm mạnh nhất, nhóm yếu nhất và trung bình · gross và net sau chi phí', 'bt_cum'],
    ['STR_BT03', 'Chênh lệch nhóm mạnh trừ nhóm yếu (tích lũy)', 'Chênh lệch Q5 − Q1 tích lũy, gross và net', 'bt_spread'],
    ['STR_BT04', 'Hệ số tương quan hạng (IC) trượt', 'IC trượt 26 và 52 tuần giữa điểm tuần t và lợi suất tuần kế tiếp', 'bt_ic'],
    ['STR_BT05', 'Vòng quay danh mục', 'Tỷ lệ thay đổi nhóm mạnh nhất theo tuần, ảnh hưởng đến chi phí giao dịch', 'bt_turnover'],
    ['STR_BT06', 'So sánh mô hình A/B/C và baseline động lượng', 'Mô hình A, B, C, làm mượt khác nhau và baseline động lượng đơn giản', 'bt_models']];
  BT.forEach(function (b) { reg({id: b[0], tab: 'bt', sub: 'Kiểm chứng Sức mạnh ngành', title: b[1], unit: b[2], w: 'half', h: 300, how: 'Backtest điểm sức mạnh ngành tuần t với lợi suất tuần t+1 trở đi (forward tách riêng khỏi bảng điểm). Chỉ dùng tuần đã hoàn thành; kiểm chứng ngoài mẫu, có chi phí và độ trễ khi ghi rõ. Chỉ mang tính nghiên cứu.', draw: drawBt(b[3])}); });
  reg({id: 'STR_BT_TBL', tab: 'bt', sub: 'Kiểm chứng Sức mạnh ngành', title: 'Bảng tổng hợp kiểm chứng', unit: 'IC, ICIR, kiểm định có hiệu chỉnh tự tương quan, chênh lệch nhóm, vòng quay, kết quả sau chi phí', w: 'full', h: 120, how: 'Bảng compact của các thước đo backtest theo mô hình và khung thời gian. Xem phần Phương pháp ngay bên dưới.', draw: drawTable});
  reg({id: 'STR_BT_METH', tab: 'bt', sub: 'Kiểm chứng Sức mạnh ngành', title: 'Phương pháp và giới hạn', unit: 'Thu gọn/mở rộng', w: 'full', h: 60, how: HOW, draw: drawMeth});

  var api = {_state: ST, _res: RES, bucket: bucket, buildRows: buildRows, sortRows: sortRows, tipCell: tipCell};
  EXT.strength = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
