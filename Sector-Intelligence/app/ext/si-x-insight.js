/* SI ext · Insight Layer: sinh 1–2 câu đọc nhanh từ dữ liệu thật (derived.json + sector-intel.json), không hardcode, không suy diễn nguyên nhân.
   Cách dùng: SI_EXT.insight.lines(kind) -> mảng câu; SI_EXT.insight.attach(chart, kind) chèn khối dưới chart (gọi sau khi chart render).
   kind: strength | duration | turn | breadth | liqprice | hist. Ưu tiên điều mới phát sinh so với tuần trước. */
(function (root) {
  'use strict';
  var EXT = root.SI_EXT = root.SI_EXT || {specs: [], controls: [], loaders: {}};
  var isNum = function (v) { return typeof v === 'number' && isFinite(v); };
  var CSS = '.si-x-insight{margin:6px 2px 2px;padding:7px 10px;border-left:3px solid #6171C5;background:rgba(97,113,197,.07);border-radius:0 6px 6px 0;font-size:12.5px;line-height:1.45;color:var(--si-ink,#1f2a44)}' +
    '.si-x-insight b{font-weight:650;color:#1D2678}.si-x-insight small{display:block;margin-top:2px;color:var(--si-mute,#6b7490);font-size:11px}' +
    '.si-x-prov{display:inline-block;margin-left:6px;padding:0 6px;border-radius:9px;background:#FFF3D6;color:#8a5a00;font-size:10.5px;font-weight:650;vertical-align:1px}';
  function css() { if (root.document && !root.document.getElementById('siXInsightCss')) { var s = root.document.createElement('style'); s.id = 'siXInsightCss'; s.textContent = CSS; root.document.head.appendChild(s); } }

  function ctx() {
    var d = root.SECTOR_INTEL_DERIVED, SI = root.SI;
    if (!d || !d.series || !SI) return null;
    var L = d.weeks.indexOf(d.last_complete_week); if (L < 1) return null;
    return {d: d, S: d.series, SI: SI, L: L, keys: d.sectors.map(function (s) { return s.key; }), wk: d.weeks[L]};
  }
  var at = function (m, k, i) { var a = m && m[k]; return a ? a[i] : null; };
  var nm = function (c, k) { return c.SI.label(k); };
  var list = function (a) { return a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' và ' + a[a.length - 1]; };
  var wkTxt = function (id) { var m = /^(\d{4})-W(\d+)$/.exec(id || ''); return m ? 'T' + m[2] + '/' + m[1] : id; };
  var pct1 = function (v) { return (v >= 0 ? '+' : '') + (v * 100).toFixed(1).replace('.', ',') + '%'; };
  function topN(c, i, n) {
    var rs = c.S.rank_smoothed; return c.keys.filter(function (k) { return isNum(at(rs, k, i)); }).sort(function (a, b) { return at(rs, a, i) - at(rs, b, i); }).slice(0, n);
  }

  var K = {
    strength: function (c) {
      var rs = c.S.rank_smoothed, out = [], now = topN(c, c.L, 5), prev = topN(c, c.L - 1, 5);
      var fresh = now.filter(function (k) { return prev.indexOf(k) < 0; });
      if (fresh.length) out.push('Tuần ' + wkTxt(c.wk) + ': ' + list(fresh.map(function (k) { return nm(c, k); })) + ' mới vào top 5 sức mạnh (hạng đã làm mượt EMA 6 tuần).');
      var mv = c.keys.filter(function (k) { return isNum(at(rs, k, c.L)) && isNum(at(rs, k, c.L - 4)); }).map(function (k) { return {k: k, up: at(rs, k, c.L - 4) - at(rs, k, c.L), r: at(rs, k, c.L)}; }).sort(function (a, b) { return b.up - a.up; });
      var up = mv.filter(function (x) { return x.up >= 3; }).slice(0, 3);
      if (up.length) out.push('Leo hạng nhiều nhất 4 tuần: ' + list(up.map(function (x) { return nm(c, x.k) + ' (+' + x.up + ' bậc, hiện #' + x.r + ')'; })) + '.');
      else if (!fresh.length && now.length) out.push('Top 5 không đổi so với tuần trước: ' + list(now.map(function (k) { return nm(c, k); })) + '.');
      return out.slice(0, 2);
    },
    duration: function (c) {
      var ld = c.S.leadership_dur, out = [], cur = c.keys.filter(function (k) { return isNum(at(ld, k, c.L)) && at(ld, k, c.L) > 0; }).sort(function (a, b) { return at(ld, b, c.L) - at(ld, a, c.L); });
      if (cur.length) out.push(nm(c, cur[0]) + ' đã ở nhóm dẫn đầu (top 25%) ' + at(ld, cur[0], c.L) + ' tuần liên tục' + (cur[1] ? '; kế tiếp ' + nm(c, cur[1]) + ' ' + at(ld, cur[1], c.L) + ' tuần' : '') + '.');
      var ended = c.keys.filter(function (k) { return isNum(at(ld, k, c.L - 1)) && at(ld, k, c.L - 1) >= 4 && at(ld, k, c.L) === 0; });
      if (ended.length) out.unshift(list(ended.map(function (k) { return nm(c, k); })) + ' vừa rời nhóm dẫn đầu sau chuỗi ' + at(ld, ended[0], c.L - 1) + ' tuần.');
      return out.slice(0, 2);
    },
    turn: function (c) {
      var st = c.S.rot_h2, N = {L: 'Dẫn dắt (Leading)', W: 'RS suy yếu (Weakening)', G: 'Tụt hậu (Lagging)', I: 'RS cải thiện (Improving)'}, out = [];
      var ev = [];
      c.keys.forEach(function (k) {
        for (var j = c.L; j > c.L - 3 && j >= 1; j--) { var a = at(st, k, j - 1), b = at(st, k, j); if (a && b && a !== b) { ev.push({k: k, a: a, b: b, j: j}); break; } }
      });
      var up = ev.filter(function (e) { return (e.a === 'I' && e.b === 'L') || (e.a === 'G' && e.b === 'I'); });
      var dn = ev.filter(function (e) { return (e.a === 'L' && e.b === 'W') || (e.a === 'W' && e.b === 'G'); });
      if (up.length) out.push('Chuyển từ yếu sang mạnh (xác nhận 2 tuần, ≤3 tuần gần nhất): ' + list(up.slice(0, 3).map(function (e) { return nm(c, e.k) + ' ' + N[e.a] + '→' + N[e.b] + ' (' + wkTxt(c.d.weeks[e.j]) + ')'; })) + '.');
      if (dn.length) out.push('Chuyển yếu đi: ' + list(dn.slice(0, 3).map(function (e) { return nm(c, e.k) + ' ' + N[e.a] + '→' + N[e.b]; })) + '.');
      if (!out.length) out.push('Không có ngành nào đổi trạng thái luân chuyển được xác nhận trong 3 tuần gần nhất.');
      return out.slice(0, 2);
    },
    breadth: function (c) {
      var b = c.SI.ser('breadth'), m = b && b.pct_out_13, nb = b && b.n_breadth; if (!m) return [];
      var lead = topN(c, c.L, 5).filter(function (k) { return isNum(at(m, k, c.L)); });
      if (!lead.length) return [];
      var wide = lead.filter(function (k) { return at(m, k, c.L) >= 50; }), thin = lead.filter(function (k) { return at(m, k, c.L) < 40; });
      var s = wide.length + '/' + lead.length + ' ngành dẫn đầu có từ 50% mã vượt VN-Index 13 tuần' + (wide.length ? ' (' + list(wide.slice(0, 3).map(function (k) { return nm(c, k) + ' ' + Math.round(at(m, k, c.L)) + '%'; })) + ')' : '') + '.';
      var o = [s];
      if (thin.length) o.push('Dẫn dắt hẹp (dưới 40% mã): ' + list(thin.slice(0, 3).map(function (k) { return nm(c, k) + ' ' + Math.round(at(m, k, c.L)) + '%' + (nb && isNum(at(nb, k, c.L)) ? ' trên ' + at(nb, k, c.L) + ' mã' : ''); })) + '.');
      return o;
    },
    liqprice: function (c) {
      var pl = c.S.pl_state, lead = topN(c, c.L, 5).filter(function (k) { return at(pl, k, c.L); }), out = [];
      if (!lead.length) return [];
      var ss = lead.filter(function (k) { return at(pl, k, c.L) === 'SS'; }), sw = lead.filter(function (k) { return at(pl, k, c.L) === 'SW'; });
      out.push('Trong top 5 sức mạnh, ' + ss.length + ' ngành có thanh khoản (tỷ trọng giao dịch) cũng mạnh' + (ss.length ? ': ' + list(ss.map(function (k) { return nm(c, k); })) : '') + (sw.length ? '; ' + list(sw.map(function (k) { return nm(c, k); })) + ' giá mạnh nhưng thanh khoản yếu' : '') + '.');
      var chg = c.keys.filter(function (k) { var a = at(pl, k, c.L - 1), b = at(pl, k, c.L); return a && b && a !== b && (b === 'SS' || a === 'SS'); });
      if (chg.length) out.push('Đổi trạng thái so với tuần trước: ' + list(chg.slice(0, 3).map(function (k) { return nm(c, k) + ' ' + at(pl, k, c.L - 1) + '→' + at(pl, k, c.L); })) + '.');
      return out.slice(0, 2);
    },
    hist: function (c) {
      var D = c.SI.D, es = D && D.backtest && D.backtest.event_study, sg = (D && D.signals) || [], def = D && D.methodology && D.methodology.signal_definitions || {};
      if (!es) return [];
      var wkIdx = function (s) { return c.SI.weeks.indexOf(s.week); };
      var recent = sg.filter(function (s) { return wkIdx(s) >= c.L - 1 && es[s.type] && es[s.type]['13']; });
      if (!recent.length) return [];
      var cnt = {}; recent.forEach(function (s) { cnt[s.type] = (cnt[s.type] || 0) + 1; });
      var type = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0], e = es[type]['13'], lab = (def[type] && def[type].label) || type;
      var small = e.n < 30, ex = es[type].exploratory;
      return ['Tuần này có ' + cnt[type] + ' tín hiệu "' + lab + '". Trong lịch sử (n=' + e.n + '), relative return forward 13 tuần so với VN-Index trung bình ' + pct1(e.mean) + ', tỷ lệ thắng ' + Math.round(e.hit_rate * 100) + '%' + (small ? ' (mẫu nhỏ, độ tin cậy thấp)' : '') + (ex ? '; tín hiệu thăm dò, chưa kiểm chứng ngoài mẫu.' : '.')];
    }
  };

  var NOTE = {liqprice: 'Thanh khoản = tỷ trọng giá trị giao dịch khớp lệnh, không phải dòng tiền mua ròng; không suy ra nguyên nhân.', hist: 'Số liệu lịch sử mang tính tham khảo, không phải dự báo.'};
  function lines(kind) { var c = ctx(); if (!c || !K[kind]) return []; try { return K[kind](c); } catch (e) { if (root.console) console.error('[SI insight]', kind, e); return []; } }
  function html(kind) {
    var ls = lines(kind); if (!ls.length) return '';
    var esc = function (s) { return String(s).replace(/[&<>]/g, function (x) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;'}[x]; }); };
    return '<b>Đọc nhanh:</b> ' + ls.map(esc).join(' ') + (NOTE[kind] ? '<small>' + esc(NOTE[kind]) + '</small>' : '');
  }
  /* Chèn dưới vùng vẽ của chart (chart.card/.body); tự xóa khối cũ; chart rỗng thì không hiện. */
  function attach(chart, kind) {
    if (!chart || !chart.card) return; css();
    var old = chart.card.querySelector('.si-x-insight'); if (old) old.remove();
    if (!kind || (chart.last && chart.last.empty)) return;
    var h = html(kind); if (!h) return;
    var p = root.document.createElement('p'); p.className = 'si-x-insight'; p.dataset.kind = kind; p.innerHTML = h;
    var anchor = chart.body; anchor.insertAdjacentElement('afterend', p);
  }
  EXT.insight = {lines: lines, html: html, attach: attach, kinds: Object.keys(K)};
  if (typeof module !== 'undefined' && module.exports) module.exports = EXT.insight;
})(typeof window !== 'undefined' ? window : globalThis);
