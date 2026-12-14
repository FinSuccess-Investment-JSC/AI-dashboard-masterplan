/* SI ext · thanh lọc dùng chung + logic chọn ngành (Leaders/Laggards/Improving/Deteriorating/Custom). Cần si-x-state.js. */
(function (root) {
  'use strict';
  var EXT = root.SI_EXT = root.SI_EXT || {specs: [], controls: [], loaders: {}};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var isNum = function (v) { return typeof v === 'number' && isFinite(v); };

  /* ---- logic chọn ngành (thuần, dựa derived.json: series.rank_smoothed [1=tốt nhất], series.mom4) ---- */
  function ser(D, name) { return (D && D.series && D.series[name]) || {}; }
  /* tuần hoàn chỉnh mới nhất có dữ liệu xếp hạng */
  function latestIdx(D) {
    var N = D.weeks.length, i = D.last_complete_week ? D.weeks.indexOf(D.last_complete_week) : -1;
    if (i < 0) i = N - 1;
    var rk = ser(D, 'rank_smoothed'), keys = Object.keys(rk);
    for (; i >= 0; i--) if (keys.some(function (k) { return isNum(rk[k][i]); })) return i;
    return -1;
  }
  function pick(D, mode, i, n) {
    var rk = ser(D, 'rank_smoothed'), mom = ser(D, 'mom4'), rows = Object.keys(rk).filter(function (k) { return isNum(rk[k][i]); }).map(function (k) { return {k: k, r: rk[k][i], m: mom[k] ? mom[k][i] : null}; });
    var cmp;
    if (mode === 'Leaders') cmp = function (a, b) { return a.r - b.r; };
    else if (mode === 'Laggards') cmp = function (a, b) { return b.r - a.r; };
    else {
      rows = rows.filter(function (x) { return isNum(x.m); });
      cmp = mode === 'Improving' ? function (a, b) { return b.m - a.m; } : function (a, b) { return a.m - b.m; };
    }
    return rows.sort(function (a, b) { return cmp(a, b) || (a.k < b.k ? -1 : 1); }).slice(0, n).map(function (x) { return x.k; });
  }
  /* selectSectors(D, {mode, topN, custom, history}) ->
     {keys: ngành hiển thị (top-N hiện tại), weekIdx, perWeek(i): ngành thuộc top-N tại tuần i (Dẫn đầu theo từng thời điểm),
      history: 'Historical'|'Current', note}
     'Current': vẽ ngược lịch sử cho đúng nhóm hiện tại (survivor view, ghi rõ); 'Historical': nhóm đổi theo từng tuần (không look-ahead). */
  function selectSectors(D, o) {
    o = o || {}; var mode = o.mode || 'Leaders', n = o.topN || 5, hist = o.history || 'Historical';
    if (!D || !D.weeks || !D.series) return {keys: [], weekIdx: -1, perWeek: function () { return []; }, history: hist, note: 'Chưa có dữ liệu derived'};
    var i = latestIdx(D);
    if (mode === 'Custom') {
      var all = Object.keys(ser(D, 'rank_smoothed')), c = (o.custom || []).filter(function (k) { return all.indexOf(k) >= 0; });
      return {keys: c, weekIdx: i, perWeek: function () { return c; }, history: 'Current', note: 'Ngành do người dùng chọn'};
    }
    var keys = pick(D, mode, i, n), cache = {};
    var perWeek = hist === 'Current' ? function () { return keys; } : function (w) { return cache[w] || (cache[w] = pick(D, mode, w, n)); };
    var note = hist === 'Current' ? 'Lịch sử nhóm ' + mode + ' hiện tại: nhóm ' + mode + ' hiện tại vẽ ngược lịch sử (thiên lệch survivor, chỉ để mô tả).' : 'Historical ' + mode + ': nhóm được chọn lại tại từng tuần theo thông tin đến thời điểm đó.';
    return {keys: keys, weekIdx: i, perWeek: perWeek, history: hist, note: note};
  }
  function currentSelection(D) {
    var S = EXT.state; return selectSectors(D, {mode: S.get('sectorMode'), topN: S.get('topN'), custom: S.get('customSectors'), history: S.get('historyMode')});
  }

  /* ---- DOM ---- */
  var LAB = {timeRange: 'Khung thời gian', rsWindow: 'Cửa sổ RS', smoothing: 'Làm mượt', metricMode: 'Chuẩn hóa', sectorMode: 'Chọn ngành', rawOverlay: 'Đường raw mờ'};
  var VN = {Leaders: 'Dẫn đầu', Laggards: 'Tụt hậu', Improving: 'RS cải thiện', Deteriorating: 'RS xấu đi', Custom: 'Tùy chọn', Historical: 'Lịch sử theo tuần', Current: 'Nhóm hiện tại', Off: 'Tắt', On: 'Bật', Composite: 'Tổng hợp (4/13/26 tuần)', Raw: 'Số gốc', 'Z-score': 'Điểm chuẩn hóa (Z)', Percentile: 'Phân vị', Rank: 'Hạng'};
  function seg(id, key, S) {
    return '<div class="f" data-x="' + key + '"><span>' + LAB[key] + '</span><div class="seg" id="' + id + '" role="group" aria-label="' + LAB[key] + '">' + S.OPTIONS[key].map(function (v) { return '<button type="button" data-k="' + key + '" data-v="' + esc(v) + '" aria-pressed="' + (S.get(key) === v) + '">' + esc(VN[v] || v) + '</button>'; }).join('') + '</div></div>';
  }
  function sel(key, S) {
    return '<label class="f" data-x="' + key + '"><span>' + LAB[key] + '</span><select data-k="' + key + '">' + S.OPTIONS[key].map(function (v) { return '<option value="' + esc(v) + '"' + (S.get(key) === v ? ' selected' : '') + '>' + esc(VN[v] || v) + '</option>'; }).join('') + '</select></label>';
  }
  /* render(host, {sectors:[{key,label}], onChange}) -> {destroy, refresh} */
  function render(host, o) {
    o = o || {}; var S = EXT.state, sectors = o.sectors || (root.SI && root.SI.sectors) || [];
    function html() {
      var cust = S.get('sectorMode') === 'Custom', cs = S.get('customSectors');
      return seg('xRange', 'timeRange', S) + sel('rsWindow', S) + sel('smoothing', S) + sel('metricMode', S) + sel('sectorMode', S) +
        '<label class="f" data-x="historyMode" title="Historical: top-N tại từng tuần. Current: top-N hiện tại vẽ ngược lịch sử (survivor)."><span>Lịch sử nhóm</span><select data-k="historyMode">' + S.OPTIONS.historyMode.map(function (v) { return '<option value="' + v + '"' + (S.get('historyMode') === v ? ' selected' : '') + '>' + VN[v] + '</option>'; }).join('') + '</select></label>' +
        '<label class="f" data-x="rawOverlay"><span>Đường raw mờ</span><select data-k="rawOverlay">' + S.OPTIONS.rawOverlay.map(function (v) { return '<option value="' + v + '"' + (S.get('rawOverlay') === v ? ' selected' : '') + '>' + VN[v] + '</option>'; }).join('') + '</select></label>' +
        (cust ? '<div class="f secf" data-x="custom"><span>Ngành</span><input type="search" id="xSecQ" placeholder="Tìm ngành…" aria-label="Tìm ngành"><div class="list" id="xSecList">' + sectors.slice().sort(function (a, b) { return a.label.localeCompare(b.label, 'vi'); }).map(function (s) { return '<label data-q="' + esc((s.label + ' ' + s.key).toLowerCase()) + '"><input type="checkbox" value="' + esc(s.key) + '"' + (cs.indexOf(s.key) >= 0 ? ' checked' : '') + '><i style="background:' + esc(S.colorOf(s.key)) + '"></i><span>' + esc(s.label) + '</span></label>'; }).join('') + '</div></div>' : '');
    }
    function mount() { host.innerHTML = html(); }
    function onClick(e) { var b = e.target.closest && e.target.closest('button[data-k]'); if (!b) return; S.set(b.dataset.k, b.dataset.v); }
    function onChange(e) {
      var t = e.target;
      if (t.matches && t.matches('select[data-k]')) S.set(t.dataset.k, t.value);
      else if (t.matches && t.matches('#xSecList input')) { var s = new Set(S.get('customSectors')); t.checked ? s.add(t.value) : s.delete(t.value); S.set('customSectors', Array.from(s)); }
    }
    function onInput(e) { if (e.target.id !== 'xSecQ') return; var q = e.target.value.trim().toLowerCase(); host.querySelectorAll('#xSecList label').forEach(function (l) { l.hidden = !!q && l.dataset.q.indexOf(q) < 0; }); }
    mount(); host.addEventListener('click', onClick); host.addEventListener('change', onChange); host.addEventListener('input', onInput);
    var unsub = S.subscribe(function (ch) { var q = (host.querySelector('#xSecQ') || {}).value; mount(); var qi = host.querySelector('#xSecQ'); if (qi && q) { qi.value = q; qi.dispatchEvent(new Event('input', {bubbles: true})); } if (o.onChange) o.onChange(ch); });
    return {refresh: mount, destroy: function () { unsub(); host.removeEventListener('click', onClick); host.removeEventListener('change', onChange); host.removeEventListener('input', onInput); }};
  }
  /* Chart không hỗ trợ bộ lọc: trả HTML badge mờ + tooltip để chèn vào chart-sub; markCard làm mờ control tương ứng của thanh lọc. */
  function badge(spec) {
    var S = EXT.state, ig = S.effective(spec).ignored; if (!ig.length) return '';
    return '<span class="si-badge si-x-ignored" title="' + esc(ig.map(function (k) { return S.unsupportedReason(k); }).join('\n')) + '">Bộ lọc không áp dụng: ' + esc(ig.map(function (k) { return S.FILTER_LABEL[k]; }).join(', ')) + '</span>';
  }
  function dimFor(host, spec) {
    var S = EXT.state, sup = (spec && spec.supports) || [];
    host.querySelectorAll('[data-x]').forEach(function (el) {
      var k = el.dataset.x, applies = k === 'timeRange' || k === 'custom' || k === 'historyMode' ? true : sup.indexOf(k) >= 0;
      if (k === 'historyMode' || k === 'custom') applies = sup.indexOf('sectorMode') >= 0;
      el.style.opacity = applies ? '' : '.45'; el.title = applies ? (el.title || '') : S.unsupportedReason(k === 'historyMode' || k === 'custom' ? 'sectorMode' : k);
    });
  }
  var api = {selectSectors: selectSectors, currentSelection: currentSelection, latestIdx: latestIdx, render: render, badge: badge, dimFor: dimFor};
  EXT.controlBar = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
