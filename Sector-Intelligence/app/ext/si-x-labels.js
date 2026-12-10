/* SI ext · tránh chồng nhãn cuối đường + đường tham chiếu Z. API thuần, không phụ thuộc DOM. */
(function (root) {
  'use strict';
  var EXT = root.SI_EXT = root.SI_EXT || {specs: [], controls: [], loaders: {}};
  /* items: [{key, y, h?}] (y = vị trí lý tưởng theo pixel). Trả về [{key, y, y0, moved}] theo thứ tự đầu vào.
     Đẩy dọc tối thiểu (isotonic / pool-adjacent) để khoảng cách >= minGap, giới hạn trong [top,bottom]. */
  function layoutEndLabels(items, o) {
    o = o || {}; var gap = o.minGap == null ? 12 : o.minGap, top = o.top == null ? -Infinity : o.top, bot = o.bottom == null ? Infinity : o.bottom;
    var idx = items.map(function (it, i) { return i; }).sort(function (a, b) { return items[a].y - items[b].y || a - b; });
    var n = idx.length, out = new Array(items.length);
    if (n * gap > bot - top && isFinite(bot - top)) gap = (bot - top) / Math.max(1, n); /* không đủ chỗ: nén khoảng cách */
    /* chuyển z_i = y_i - i*gap, rồi làm tăng đơn điệu tối thiểu bình phương (PAV) */
    var blocks = [];
    idx.forEach(function (id, i) {
      blocks.push({sum: items[id].y - i * gap, cnt: 1, from: i});
      while (blocks.length > 1) {
        var b = blocks[blocks.length - 1], a = blocks[blocks.length - 2];
        if (a.sum / a.cnt > b.sum / b.cnt) { a.sum += b.sum; a.cnt += b.cnt; blocks.pop(); } else break;
      }
    });
    var ys = [];
    blocks.forEach(function (b) { var v = b.sum / b.cnt; for (var k = 0; k < b.cnt; k++) ys.push(v + (b.from + k) * gap); });
    /* kẹp biên: dịch cả chuỗi nếu tràn */
    var shift = 0; if (n) { if (ys[n - 1] > bot) shift = bot - ys[n - 1]; if (ys[0] + shift < top) shift = top - ys[0]; }
    idx.forEach(function (id, i) { var y = ys[i] + shift; out[id] = {key: items[id].key, y: y, y0: items[id].y, moved: Math.abs(y - items[id].y) > 0.5}; });
    return out;
  }
  /* Thu gọn tên theo độ rộng ký tự tối đa (bỏ phần trong ngoặc, rồi cắt + …). */
  function shortName(name, maxChars) {
    var s = String(name == null ? '' : name).replace(/\s*\(.*?\)\s*/g, ' ').trim(); maxChars = maxChars || 14;
    return s.length <= maxChars ? s : s.slice(0, Math.max(1, maxChars - 1)).trim() + '…';
  }
  /* Vùng Z mô tả (không phải vùng mua/bán). scaleY: z -> pixel. */
  var ZB = [
    {from: 2, to: Infinity, label: 'Vượt trội (>+2)', tone: 'strong'},
    {from: 1, to: 2, label: 'Mạnh (+1…+2)', tone: 'pos'},
    {from: 0, to: 1, label: 'Trên TB (0…+1)', tone: 'pos-light'},
    {from: -1, to: 0, label: 'Dưới TB (−1…0)', tone: 'neg-light'},
    {from: -2, to: -1, label: 'Yếu (−2…−1)', tone: 'neg'},
    {from: -Infinity, to: -2, label: 'Đặc biệt yếu (<−2)', tone: 'weak'}
  ];
  var FILL = {strong: 'rgba(46,158,91,.10)', pos: 'rgba(46,158,91,.06)', 'pos-light': 'rgba(46,158,91,.025)', 'neg-light': 'rgba(214,69,69,.025)', neg: 'rgba(214,69,69,.06)', weak: 'rgba(214,69,69,.10)'};
  /* Trả về {lines:[{z,y,dash,label}], bands:[{y0,y1,fill,label}]}; bands cắt trong [yTop,yBottom] nếu có. */
  function zBands(scaleY, o) {
    o = o || {}; var top = o.yTop, bot = o.yBottom, zmin = o.zMin == null ? -3 : o.zMin, zmax = o.zMax == null ? 3 : o.zMax;
    var lines = [-2, -1, 0, 1, 2].map(function (z) { return {z: z, y: scaleY(z), dash: z === 0 ? '' : '3 3', label: z === 0 ? '0' : (z > 0 ? '+' + z : '−' + Math.abs(z))}; });
    var bands = ZB.map(function (b) {
      var a = scaleY(Math.min(b.to, zmax)), c = scaleY(Math.max(b.from, zmin)), y0 = Math.min(a, c), y1 = Math.max(a, c);
      if (top != null) y0 = Math.max(y0, top); if (bot != null) y1 = Math.min(y1, bot);
      return {y0: y0, y1: y1, fill: FILL[b.tone], label: b.label};
    }).filter(function (b) { return b.y1 > b.y0; });
    return {lines: lines, bands: bands};
  }
  var api = {layoutEndLabels: layoutEndLabels, shortName: shortName, zBands: zBands, Z_BANDS: ZB};
  EXT.labels = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
