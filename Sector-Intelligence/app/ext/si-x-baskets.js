/* Danh sách mã theo nhóm ngành, cuối trang Sức mạnh và luân chuyển ngành.
   Dữ liệu: window.SI_BASKETS (data/sector-intel/baskets.js, build_sector_baskets.py). Thiếu số thì hiện "–", không điền 0. */
(function (root) {
  'use strict';
  var KEY = 'si-basket-sector';
  var COLS = [
    ['t', 'Mã', 'text'], ['c', 'Giá (nghìn đ)', 'num', 2], ['r4', '4 tuần', 'pct'], ['r13', '13 tuần', 'pct'], ['r52', '52 tuần', 'pct'],
    ['mc', 'Vốn hóa (tỷ đ)', 'num', 0], ['adtv', 'GTGD/phiên 13 tuần (tỷ đ)', 'num', 1], ['ff', 'Free-float', 'ff'],
    ['pe', 'P/E', 'num', 1], ['pb', 'P/B', 'num', 2], ['el', 'Đủ ĐK', 'el']
  ];
  var st = {sector: null, sort: {k: 'mc', dir: -1}};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function nf(v, d) { return isNum(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '–'; }
  function labelOf(B, k) { for (var i = 0; i < B.sectors.length; i++) if (B.sectors[i].key === k) return B.sectors[i].label; return k; }
  function hrefOf(k) { try { return root.SI && root.SI.hrefOf ? root.SI.hrefOf(k) : null; } catch (e) { return null; } }
  function cell(r, c) {
    var v = r[c[0]];
    if (c[2] === 'text') return v;
    if (c[2] === 'pct') return isNum(v) ? '<span class="' + (v > 0 ? 'bk-up' : v < 0 ? 'bk-dn' : '') + '">' + (v > 0 ? '+' : '') + nf(v * 100, 1) + '%</span>' : '–';
    if (c[2] === 'ff') return isNum(v) ? nf(v * 100, 0) + '%' : '–';
    if (c[2] === 'el') return v ? '<span class="bk-ok" title="Đủ điều kiện, được tính vào chỉ số ngành">✓</span>' : '<span class="bk-no" title="Chưa đủ điều kiện thanh khoản/lịch sử, không tính vào chỉ số ngành">–</span>';
    return nf(v, c[3]);
  }
  function rowsOf(B) {
    var list = [];
    B.sectors.forEach(function (s) {
      if (st.sector !== '*' && s.key !== st.sector) return;
      s.rows.forEach(function (r) { if (st.sector === '*' && r.ps) return; list.push(Object.assign({sk: s.key}, r)); });
    });
    var k = st.sort.k, d = st.sort.dir;
    return list.sort(function (a, b) {
      var x = a[k], y = b[k];
      if (k === 't') return d * String(x).localeCompare(String(y));
      if (k === 'sk') return d * labelOf(B, x).localeCompare(labelOf(B, y), 'vi');
      if (k === 'el') { x = x ? 1 : 0; y = y ? 1 : 0; }
      var nx = !isNum(x), ny = !isNum(y); if (nx || ny) return nx === ny ? 0 : nx ? 1 : -1;
      return d * (x - y);
    });
  }
  function render(host, B) {
    var all = st.sector === '*', rows = rowsOf(B), sec = all ? null : B.sectors.filter(function (s) { return s.key === st.sector; })[0];
    var opts = '<option value="*"' + (all ? ' selected' : '') + '>Tất cả ngành (' + B.sectors.reduce(function (a, s) { return a + s.rows.filter(function (r) { return !r.ps; }).length; }, 0) + ' mã)</option>'
      + B.sectors.slice().sort(function (a, b) { return a.label.localeCompare(b.label, 'vi'); }).map(function (s) { return '<option value="' + esc(s.key) + '"' + (s.key === st.sector ? ' selected' : '') + '>' + esc(s.label) + ' (' + s.n + ' mã)</option>'; }).join('');
    var head = COLS.map(function (c) {
      var on = st.sort.k === c[0];
      return '<th scope="col" data-bk-sort="' + c[0] + '" class="' + (c[2] === 'text' ? 'bk-l' : '') + '" aria-sort="' + (on ? (st.sort.dir < 0 ? 'descending' : 'ascending') : 'none') + '">' + esc(c[1]) + (on ? (st.sort.dir < 0 ? ' ▾' : ' ▴') : '') + '</th>';
    }).join('') + (all ? '<th scope="col" class="bk-l" data-bk-sort="sk">Ngành</th>' : '');
    var body = rows.map(function (r) {
      var tag = r.ps ? ' <small class="bk-tag" title="Ngành chính: ' + esc(labelOf(B, r.ps)) + '. Không tính vào chỉ số của ngành này.">ngành chính: ' + esc(labelOf(B, r.ps)) + '</small>' : '';
      var sk = all ? (function () { var h = hrefOf(r.sk), l = esc(labelOf(B, r.sk)); return '<td class="bk-l">' + (h ? '<a href="' + esc(h) + '">' + l + '</a>' : l) + '</td>'; })() : '';
      return '<tr' + (r.ps ? ' class="bk-sec"' : '') + '>' + COLS.map(function (c) { return '<td class="' + (c[2] === 'text' ? 'bk-l bk-t' : '') + '">' + (c[0] === 't' ? esc(r.t) + tag : cell(r, c)) + '</td>'; }).join('') + sk + '</tr>';
    }).join('');
    var h = sec ? hrefOf(sec.key) : null;
    var sum = all ? rows.length + ' mã (mỗi mã tính một lần theo ngành chính)'
      : (sec.n + ' mã, ' + sec.n_el + ' mã đủ điều kiện tính chỉ số' + (h ? ' · <a href="' + esc(h) + '">Mở dashboard ' + esc(sec.label) + ' →</a>' : ''));
    host.querySelector('.bk-ctl').innerHTML = '<label class="ctl"><span>Nhóm ngành</span><select data-bk-sector aria-label="Chọn nhóm ngành">' + opts + '</select></label><span class="bk-sum">' + sum + '</span>';
    host.querySelector('.bk-wrap').innerHTML = '<table class="bk-tbl"><thead><tr>' + head + '</tr></thead><tbody>' + (body || '<tr><td colspan="' + (COLS.length + 1) + '">Không có mã.</td></tr>') + '</tbody></table>';
  }
  function mount() {
    var B = root.SI_BASKETS, app = document.getElementById('siApp');
    if (!B || !B.sectors || !B.sectors.length || !app || document.getElementById('siBaskets')) return;
    var saved = null; try { saved = sessionStorage.getItem(KEY); } catch (e) {}
    st.sector = saved && (saved === '*' || B.sectors.some(function (s) { return s.key === saved; })) ? saved : B.sectors[0].key;
    var wk = String(B.week || '').replace(/^(\d{4})-W(\d+)$/, 'T$2/$1');
    var card = document.createElement('section');
    card.id = 'siBaskets'; card.className = 'card si-card w-full bk-card'; card.setAttribute('aria-label', 'Danh sách mã theo nhóm ngành');
    card.innerHTML = '<div class="chart-title"><span>Danh sách mã theo nhóm ngành</span></div>'
      + '<div class="chart-sub">Rổ mã dùng để dựng chỉ số ngành · số liệu tuần ' + esc(wk) + ' · bấm tiêu đề cột để sắp xếp</div>'
      + '<div class="si-ctls bk-ctl"></div><div class="bk-wrap" tabindex="0" role="region" aria-label="Bảng danh sách mã"></div>'
      + '<p class="pw-src">Nguồn: ' + esc(B.source) + ' · kỳ ' + esc(wk) + ' · công bố theo tuần</p>'
      + '<details class="dtable"><summary>Xem cách tính</summary><div class="source-details-body source-info-panel"><p>Giá đóng cửa tuần, hiệu suất theo giá điều chỉnh. GTGD/phiên = tổng GTGD khớp lệnh 13 tuần / số phiên. Vốn hóa và P/E, P/B lấy số gần nhất trong 4 tuần. ' + esc(B.rule) + '. Mã gắn "ngành chính" nằm trong rổ của ngành này nhưng được tính vào chỉ số ở ngành chính để không đếm trùng.</p></div></details>';
    app.parentNode.insertBefore(card, app.nextSibling);
    render(card, B);
    card.addEventListener('change', function (e) { var s = e.target.closest('[data-bk-sector]'); if (!s) return; st.sector = s.value; try { sessionStorage.setItem(KEY, s.value); } catch (x) {} render(card, B); });
    card.addEventListener('click', function (e) {
      var th = e.target.closest('[data-bk-sort]'); if (!th) return;
      var k = th.dataset.bkSort; st.sort = st.sort.k === k ? {k: k, dir: -st.sort.dir} : {k: k, dir: k === 't' || k === 'sk' ? 1 : -1}; render(card, B);
    });
    // Chọn một ngành trên heatmap thì bảng mã đổi theo.
    document.addEventListener('si:sector', function (e) { var k = e.detail; if (!k || !B.sectors.some(function (s) { return s.key === k; })) return; st.sector = k; try { sessionStorage.setItem(KEY, k); } catch (x) {} render(card, B); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(mount, 0); }); else setTimeout(mount, 0);
  root.SIBaskets = {mount: mount, _state: st};
})(window);
