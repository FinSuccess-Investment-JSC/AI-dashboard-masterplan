/* SI ext · chart nhóm C (Money Flow & Liquidity), E (Breadth theo ngành) và sub-section backtest "Chọn phương pháp làm mượt".
   Đăng ký vào window.SI_EXT.specs (cùng định dạng spec của si-specs.js + trường `group` = tên sub-tab, `insight` = loại câu đọc nhanh).
   Nguồn: derived.json (E2), flowbreadth.json (E4), smoothing-backtest.json (E3) nạp lười qua SI_EXT.loader; thiếu file thì dùng series có sẵn trong sector-intel,
   nếu vẫn thiếu thì hiện lý do (không bịa số). Chỉ dùng thông tin đến tuần t: EMA một chiều, khởi động lại sau khoảng trống > 2 tuần.
   GTGD / tỷ trọng thanh khoản là hoạt động giao dịch, KHÔNG phải dòng tiền mua ròng. */
(function (root) {
  'use strict';
  var EXT = root.SI_EXT = root.SI_EXT || {specs: [], controls: [], loaders: {}};
  var GLOB = {derived: 'SECTOR_INTEL_DERIVED', flowbreadth: 'SECTOR_INTEL_FB', smb: 'SECTOR_INTEL_SMB'};
  var SRC = 'Widata: giá điều chỉnh, GTGD khớp lệnh theo tuần; FinSuccess tính theo rổ mã từng ngành';
  var isNum = function (v) { return typeof v === 'number' && isFinite(v); };
  var miss = function (what) { return {empty: what}; };
  var SIx = function () { return root.SI; };
  var N_TRADE = 'Hoạt động giao dịch, không phải dòng tiền mua ròng';

  /* ---- nạp dữ liệu lười: trả dữ liệu nếu đã có, ngược lại kích hoạt tải và vẽ lại khi xong ---- */
  function ensure(name, c) {
    var g = root[GLOB[name]]; if (g) return g;
    var L = EXT.loader; c._xl = c._xl || {};
    if (L && !c._xl[name]) { c._xl[name] = 1; L.load(name).then(function () { if (root[GLOB[name]]) c.render(); }); }
    return null;
  }
  var tryGet = function (name) { return root[GLOB[name]] || null; };
  /* đường dẫn thật trong flowbreadth.json (E4); mỗi chuỗi dạng {khóa ngành: mảng theo weeks} */
  var P = {
    share: 'money_flow.raw.share_pct', share_ema4: 'money_flow.smoothed.share_ema4', share_ema6: 'money_flow.smoothed.share_ema6',
    share_tsz: 'money_flow.standardized.ts_z.share_52', turn_tsz: 'money_flow.standardized.ts_z.turnover_52',
    rls: 'money_flow.relative_liquidity_strength_pct', mom: 'money_flow.mf_momentum_4w_pp',
    rank_share: 'money_flow.ranking.rank_share_ema6', rank_tsz: 'money_flow.ranking.rank_tsz52_ema6',
    f_net: 'money_flow.foreign.net_pct_of_value', f_ema4: 'money_flow.foreign.net_pct_of_value_ema4',
    n_elig: 'breadth.n_eligible'
  };
  ['pct_out_4', 'pct_out_13', 'pct_out_26', 'pct_above_ma10', 'pct_above_ma40', 'pct_rs_positive', 'pct_momentum_improving'].forEach(function (k) { P[k] = 'breadth.pct.' + k; P[k + '_ema4'] = 'breadth.ema4.' + k; P[k + '_n'] = 'breadth.denominator.' + k; });
  function fbPath(path) { var fb = tryGet('flowbreadth'); if (!fb) return null; var o = fb; path.split('.').forEach(function (k) { o = o && o[k]; }); return o && typeof o === 'object' && Object.keys(o).length ? o : null; }
  function fb(key) { return fbPath(P[key] || key); }
  function derSer(name) { var d = tryGet('derived'); return d && d.series && d.series[name] && Object.keys(d.series[name]).length ? d.series[name] : null; }
  /* ---- EMA một chiều: null đầu vào → null; sau khoảng trống > 2 tuần thì khởi động lại ---- */
  function ema(a, n) {
    var al = 2 / (n + 1), out = new Array(a.length), prev = null, gap = 0;
    for (var i = 0; i < a.length; i++) {
      var v = a[i];
      if (!isNum(v)) { out[i] = null; gap++; if (gap > 2) prev = null; continue; }
      if (gap > 2) prev = null; gap = 0;
      prev = prev == null ? v : al * v + (1 - al) * prev; out[i] = prev;
    }
    return out;
  }
  var smoothMap = function (map, mode) {
    if (!mode || mode === 'raw') return map; var n = +mode.replace('ema', ''), o = {};
    Object.keys(map).forEach(function (k) { o[k] = ema(map[k], n); }); return o;
  };
  var SMOOTH = {id: 'sm', label: 'Làm mượt', opts: function () { return [['ema6', 'EMA 6 tuần'], ['ema4', 'EMA 4 tuần'], ['raw', 'Raw']]; }};
  var secCtl = {id: 'sector', label: 'Ngành', opts: function () { var SI = SIx(); return SI.pool().map(function (k) { return [k, SI.label(k)]; }); }, def: function () { var SI = SIx(); return SI.selected()[0] || SI.leaders(1)[0] || SI.pool()[0]; }};
  var seriesOf = function (map, keys) { var SI = SIx(); return keys.filter(function (k) { return map && map[k]; }).map(function (k) { return {key: k, label: SI.dispLabel(k), color: SI.colorOf(k), v: map[k]}; }); };
  var lastOk = function (a) { for (var i = SIx().lastIdx(); i >= 0; i--) if (isNum(a[i])) return i; return -1; };

  /* ---- đăng ký spec; câu đọc nhanh chèn sau khi chart dựng xong ---- */
  function X(tab, group, id, title, unit, kind, o) {
    var inner = o.draw;
    EXT.specs.push(Object.assign({id: id, tab: tab, group: group, title: title, unit: unit, src: SRC, w: 'half', h: 300, insight: kind || null, ext: true}, o, {
      draw: function (c) {
        var r = inner(c);
        if (kind) Promise.resolve().then(function () { if (EXT.insight) EXT.insight.attach(c, kind); });
        return r;
      }
    }));
  }
  var G_FLOW = 'Tỷ trọng giao dịch (làm mượt)', G_BR = 'Lan tỏa theo ngành';

  /* ======================= C. Money Flow & Liquidity ======================= */
  var BASIS = 'tỷ trọng trong rổ 300 mã theo dõi';
  X('mf', G_FLOW, 'XF01', 'Tỷ trọng thanh khoản theo ngành', '% GTGD của rổ 300 mã theo dõi · ' + N_TRADE, 'liqprice', {
    controls: [{id: 'sm', label: 'Làm mượt', opts: function () { return [['share_ema6', 'EMA 6 tuần'], ['share_ema4', 'EMA 4 tuần'], ['share', 'Raw']]; }}], h: 320,
    how: 'GTGD khớp lệnh của các mã thuộc ngành chính chia tổng GTGD của rổ 300 mã theo dõi (không phải toàn thị trường; mỗi mã tính vào một ngành, không đếm trùng). EMA một chiều, chỉ dùng dữ liệu đến tuần t. Đây là mức tập trung hoạt động giao dịch, không phải dòng tiền mua ròng.',
    draw: function (c) {
      ensure('flowbreadth', c); var m = fb(c.ctl.sm); if (!m) return miss('chưa nạp được flowbreadth.json (money_flow.smoothed / raw.share_pct)');
      var ser = seriesOf(m, SIx().scope(false, 8)); if (!ser.length) return miss('không có ngành nào trong bộ lọc có chuỗi tỷ trọng thanh khoản');
      return SIx().draw.line(c, {series: ser, h: 320, endLabels: true, fmt: function (v) { return SIx().nf(v, 1) + '%'; }});
    }});
  var ZREF = [{y: 2, label: '+2'}, {y: 1, label: '+1'}, {y: -1, label: '-1'}, {y: -2, label: '-2'}];
  function zChart(id, title, unit, how, key) {
    X('mf', G_FLOW, id, title, unit, null, {
      h: 300, how: how,
      draw: function (c) {
        ensure('flowbreadth', c); var m = fb(key); if (!m) return miss('chưa nạp được flowbreadth.json (' + P[key] + ')');
        var ser = seriesOf(m, SIx().scope(false, 8)); if (!ser.length) return miss('không có ngành nào trong bộ lọc có chuỗi này');
        return SIx().draw.line(c, {series: ser, h: 300, endLabels: true, zero: true, fmt: function (v) { return SIx().nf(v, 1); }, ref: ZREF});
      }});
  }
  zChart('XF02', 'Tỷ trọng giao dịch so với lịch sử của chính ngành', 'Time-series Z-score 52 tuần (TS-Z) của ' + BASIS + ' · >+1 cao bất thường, <-1 thấp bất thường',
    'TS-Z = (share hiện tại - trung bình 52 tuần) / độ lệch chuẩn 52 tuần của chính ngành đó (tối thiểu 26 quan sát). Không so chéo giữa các ngành, không phải vùng mua/bán. Share tính trên rổ 300 mã theo dõi.', 'share_tsz');
  zChart('XF03', 'Vòng quay thanh khoản so với lịch sử', 'Turnover Z-score 52 tuần · GTGD tuần / vốn hóa free-float so với lịch sử của ngành',
    'Vòng quay = GTGD tuần / vốn hóa free-float; Z tính theo 52 tuần của chính ngành. Cao nghĩa là giao dịch sôi động hơn thường lệ. Lưu ý: turnover Z và Z của GTGD (log) trùng nhau nhiều (r ≈ 0,92) nên điểm tổng hợp chỉ chọn một.', 'turn_tsz');
  X('mf', G_FLOW, 'XF04', 'Sức mạnh thanh khoản tương đối', '% chênh so với mức nền 52 tuần của chính ngành · 0 = bình thường · ' + N_TRADE, null, {
    h: 300,
    how: 'Relative liquidity strength = GTGD (đã làm mượt) so với nền 52 tuần của chính ngành, tính bằng %. >0 là hoạt động giao dịch cao hơn nền. Chuỗi này tương quan cao với TS-Z của share (r 0,80-0,88) nên không cộng cả hai vào điểm tổng hợp.',
    draw: function (c) {
      ensure('flowbreadth', c); var m = fb('rls'); if (!m) return miss('chưa nạp được flowbreadth.json (' + P.rls + ')');
      var ser = seriesOf(m, SIx().scope(false, 8)); if (!ser.length) return miss('không có ngành nào trong bộ lọc có chuỗi này');
      return SIx().draw.line(c, {series: ser, h: 300, endLabels: true, zero: true, fmt: function (v) { return SIx().nf(v, 0) + '%'; }});
    }});
  X('mf', G_FLOW, 'XF05', 'Động lượng tỷ trọng giao dịch', 'Thay đổi tỷ trọng sau 4 tuần · điểm % của ' + BASIS, null, {
    h: 300,
    how: 'Động lượng = tỷ trọng đã làm mượt tại t trừ tỷ trọng đã làm mượt tại t-4 (điểm %). Dương nghĩa là ngành chiếm tỷ trọng giao dịch lớn dần trong rổ theo dõi. Không phải dòng tiền ròng.',
    draw: function (c) {
      ensure('flowbreadth', c); var m = fb('mom'); if (!m) return miss('chưa nạp được flowbreadth.json (' + P.mom + ')');
      var ser = seriesOf(m, SIx().scope(false, 8)); if (!ser.length) return miss('không có ngành nào trong bộ lọc có chuỗi này');
      return SIx().draw.line(c, {series: ser, h: 300, endLabels: true, zero: true, fmt: function (v) { return SIx().nf(v, 1); }});
    }});
  X('mf', G_FLOW, 'XF06', 'Xếp hạng thanh khoản (đã làm mượt)', 'Hạng 1 = cao nhất · xếp từ chuỗi đã EMA 6 tuần, không smooth trực tiếp trên hạng', null, {
    w: 'full', h: 420,
    controls: [{id: 'rk', label: 'Xếp theo', opts: function () { return [['rank_share', 'Tỷ trọng giao dịch (EMA 6W)'], ['rank_tsz', 'TS-Z 52W (EMA 6W)']]; }}],
    how: 'Mỗi tuần xếp các ngành theo điểm thanh khoản đã làm mượt EMA 6 tuần rồi mới đổi sang hạng, nên đường hạng ít nhảy hơn xếp trên số thô. Hạng theo tỷ trọng ưu tiên ngành lớn; hạng theo TS-Z phản ánh mức sôi động so với lịch sử riêng của ngành.',
    draw: function (c) {
      ensure('flowbreadth', c); var SI = SIx(), m = fb(c.ctl.rk); if (!m) return miss('chưa nạp được flowbreadth.json (money_flow.ranking)');
      var rank = {}, cnt = new Array(SI.N).fill(0); SI.pool().forEach(function (k) { if (m[k]) { rank[k] = m[k]; m[k].forEach(function (v, t) { if (isNum(v) && v > cnt[t]) cnt[t] = v; }); } });
      var keys = SI.scope(false, 8).filter(function (k) { return rank[k]; }); if (!keys.length) return miss('không có ngành nào trong bộ lọc có hạng thanh khoản');
      return SI.draw.bump(c, {keys: keys, rank: rank, n: cnt, h: 420});
    }});
  X('mf', G_FLOW, 'XF07', 'Điểm tổng hợp hoạt động giao dịch', 'Money Flow Composite (derived.json) · 0,4 x thay đổi tỷ trọng + 0,3 x GTGD tương đối + 0,3 x Z vòng quay · ' + N_TRADE, 'liqprice', {
    w: 'full', h: 340,
    how: 'Tổng hợp ba thành phần đã chuẩn hóa theo trọng số cố định của derived.params.mf_weights; thiếu một thành phần thì để trống, không đổi trọng số âm thầm. Mỗi cặp chuỗi trùng nhau (turnover/GTGD log; share TS-Z/relative liquidity) chỉ được chọn một. Chỉ mô tả mức sôi động giao dịch, không phải dòng tiền mua ròng.',
    draw: function (c) {
      ensure('derived', c);
      var d = tryGet('derived'), a = derSer('mf_comp_share_chg'), b = derSer('mf_comp_rel_tv'), t3 = derSer('mf_comp_turnover'); if (!d || !a || !b || !t3) return miss('chưa nạp được ba thành phần mf_comp_* của derived.json');
      var w = d.params.mf_weights, m = {};
      Object.keys(a).forEach(function (k) { if (b[k] && t3[k]) m[k] = a[k].map(function (v, i) { return isNum(v) && isNum(b[k][i]) && isNum(t3[k][i]) ? w.share_chg * v + w.rel_tv * b[k][i] + w.turnover_ts_z * t3[k][i] : null; }); });
      var ser = seriesOf(derSer('mf_z') || m, SIx().scope(false, 8)); if (!ser.length) return miss('không có ngành nào trong bộ lọc có chuỗi này');
      return SIx().draw.line(c, {series: ser, h: 340, endLabels: true, zero: true, fmt: function (v) { return SIx().nf(v, 1); }});
    }});
  X('mf', G_FLOW, 'XF08', 'Khối ngoại mua bán ròng (tách riêng)', '% GTGD ngành · mua ròng của nhà đầu tư nước ngoài · khác hẳn tỷ trọng thanh khoản ở trên', null, {
    h: 300, controls: [{id: 'sm', label: 'Làm mượt', opts: function () { return [['f_ema4', 'EMA 4 tuần'], ['f_net', 'Raw']]; }}],
    how: 'Giá trị mua ròng của khối ngoại cộng theo các mã thuộc ngành chính, chia GTGD ngành (Widata). Đây là dòng mua/bán ròng thật của một nhóm nhà đầu tư, tách riêng khỏi chart tỷ trọng giao dịch. Khoảng 6% mã-tuần thiếu số mua ròng nên tuần đó để trống, không điền 0.',
    draw: function (c) {
      ensure('flowbreadth', c); var m = fb(c.ctl.sm); if (!m) return miss('chưa nạp được flowbreadth.json (money_flow.foreign)');
      var ser = seriesOf(m, SIx().scope(false, 8)).filter(function (s) { return s.v.some(isNum); }); if (!ser.length) return miss('khối ngoại chưa có số liệu cho các ngành đang chọn');
      return SIx().draw.line(c, {series: ser, h: 300, endLabels: true, zero: true, fmt: function (v) { return SIx().nf(v, 1) + '%'; }});
    }});

  /* ======================= E. Breadth theo ngành ======================= */
  var DASH = {'4': '2 3', '13': '', '26': '7 3'};
  function denom(c, k, keys) {
    var SI = SIx(), nm = fb('n_elig'), tot = (SI.byKey[k] && (SI.byKey[k].n_primary || SI.byKey[k].n_stocks)) || null;
    return function (i) {
      var h = '', ne = nm && nm[k] ? nm[k][i] : null;
      keys.forEach(function (d) { var m = fb(d.pk + '_n'), n = m && m[k] ? m[k][i] : null; if (isNum(n)) h += '<div class="m">' + d.label + ': mẫu ' + n + (isNum(ne) && ne !== n ? '/' + ne : '') + ' mã</div>'; });
      return h || (isNum(ne) ? '<div class="m">Mẫu: ' + ne + (tot ? '/' + tot : '') + ' mã đủ điều kiện</div>' : '');
    };
  }
  function withDenom(r, dn) { if (!r || r.empty) return r; var t0 = r.tip; r.tip = function (i) { return t0(i) + dn(i); }; return r; }
  function pctLines(c, defs, o) {
    var k = c.ctl.sector; if (!k) return miss('chưa chọn ngành');
    var SI = SIx(), ser = [], on = c.ctl.ema === 'on';
    defs.forEach(function (d) { var m = fb(d.pk + (on ? '_ema4' : '')); if (!m || !m[k]) return; ser.push({key: d.key, label: d.label, color: SI.colorOf(k), dash: d.dash, v: m[k]}); });
    if (!ser.length) return miss('ngành đã chọn chưa có các chuỗi breadth này (mẫu số < 3 mã hoặc flowbreadth.json chưa nạp)');
    return withDenom(SI.draw.line(c, {series: ser, h: 320, fixed: [0, 100], fmt: function (v) { return SI.nf(v, 0) + '%'; }, ref: [{y: 50, label: '50%'}], unitLabel: o.unitLabel}), denom(c, k, defs));
  }
  var emaCtl = {id: 'ema', label: 'Làm mượt', opts: function () { return [['off', 'Raw (%)'], ['on', 'EMA 4 tuần']]; }};
  X('br', G_BR, 'XB01', 'Bao nhiêu mã trong ngành vượt VN-Index?', '% số mã vượt VN-Index sau 4 / 13 / 26 tuần · thang % gốc', 'breadth', {
    controls: [secCtl, emaCtl], h: 320,
    how: 'Tỷ lệ mã trong ngành có lợi suất cao hơn VN-Index trong 4, 13, 26 tuần gần nhất, trên số mã đủ điều kiện của tuần đó (mẫu số nằm ở tooltip; để trống khi mẫu số dưới 3 mã). Giữ thang % gốc, không chuyển Z.',
    draw: function (c) { ensure('flowbreadth', c); return pctLines(c, [{key: 'o4', pk: 'pct_out_4', label: '4 tuần', dash: DASH['4']}, {key: 'o13', pk: 'pct_out_13', label: '13 tuần'}, {key: 'o26', pk: 'pct_out_26', label: '26 tuần', dash: DASH['26']}], {unitLabel: 'Nét chấm 4W · nét liền 13W · nét đứt 26W'}); }});
  X('br', G_BR, 'XB02', 'Bao nhiêu mã còn trên đường trung bình?', '% số mã trên MA10W (≈ MA50 phiên) và MA40W (≈ MA200 phiên)', 'breadth', {
    controls: [secCtl, emaCtl], h: 320,
    how: 'Tỷ lệ mã đóng cửa trên trung bình động 10 tuần (xấp xỉ MA50 phiên) và 40 tuần (xấp xỉ MA200 phiên) của chính mã đó. Mẫu số là số mã đủ lịch sử để tính MA tại tuần đó.',
    draw: function (c) { ensure('flowbreadth', c); return pctLines(c, [{key: 'm10', pk: 'pct_above_ma10', label: 'Trên MA10W', dash: '2 3'}, {key: 'm40', pk: 'pct_above_ma40', label: 'Trên MA40W'}], {unitLabel: 'Nét chấm MA10W ≈ MA50 phiên · nét liền MA40W ≈ MA200 phiên'}); }});
  X('br', G_BR, 'XB03', 'Mã có RS dương và động lượng cải thiện', '% số mã có RS dương · % số mã có RS cải thiện so với 4 tuần trước', 'breadth', {
    controls: [secCtl, emaCtl], h: 320,
    how: 'RS cổ phiếu = tổ hợp 0,2 x Z4W + 0,5 x Z13W + 0,3 x Z26W của relative return so với VN-Index (Z cắt ngang trên mọi mã đủ điều kiện); RS dương là lớn hơn 0; momentum cải thiện là RS cao hơn 4 tuần trước. % gốc, kèm mẫu số.',
    draw: function (c) { ensure('flowbreadth', c); return pctLines(c, [{key: 'rp', pk: 'pct_rs_positive', label: '% mã RS dương'}, {key: 'mi', pk: 'pct_momentum_improving', label: '% mã momentum cải thiện', dash: '7 3'}], {unitLabel: 'Nét liền RS dương · nét đứt momentum cải thiện'}); }});
  var HM = {pct_out_13: '% mã vượt VN-Index 13 tuần', pct_above_ma10: '% mã trên MA10W', pct_above_ma40: '% mã trên MA40W', pct_rs_positive: '% mã RS dương', pct_momentum_improving: '% mã momentum cải thiện'};
  X('br', G_BR, 'XB04', 'Bản đồ lan tỏa theo ngành và theo tuần', '% số mã đạt điều kiện · xanh đậm = lan tỏa rộng · xám = thiếu dữ liệu', 'breadth', {
    w: 'full', h: 460,
    controls: [{id: 'met', label: 'Chỉ số', opts: function () { return Object.keys(HM).map(function (k) { return [k, HM[k]]; }); }}],
    how: 'Mỗi hàng là một ngành, mỗi cột là một tuần; màu thể hiện % số mã đạt điều kiện (thang 0-100 gốc, không chuẩn hóa chéo ngành). Ô xám = mẫu số dưới 3 mã.',
    draw: function (c) {
      ensure('flowbreadth', c); var SI = SIx(), m = fb(c.ctl.met || 'pct_out_13'); if (!m) return miss('chưa nạp được flowbreadth.json (breadth.pct)');
      var rows = SI.scope(true).filter(function (k) { return m[k]; }).map(function (k) { return {key: k, label: SI.label(k), v: m[k]}; }); if (!rows.length) return miss('không có ngành nào có chuỗi này');
      return SI.draw.heat(c, {rows: rows, scale: {mode: 'seq', lo: 0, hi: 100}, fmt: function (v) { return SI.nf(v, 0) + '%'; }});
    }});

  /* ======================= R. Độ bền chỉ số ngành (thanh khoản / tập trung) ======================= */
  X('mf', 'Độ bền chỉ số ngành', 'XR01', 'Độ tập trung của chỉ số ngành', 'FF-CW (free-float cap-weighted) so với trần 15% và Equal-weight · theo tuần', null, {
    controls: [secCtl, {id: 'met', label: 'Chỉ số', opts: function () { return [['hhi', 'HHI (0-10.000)'], ['top1_weight', 'Tỷ trọng mã lớn nhất'], ['top3_weight', 'Tỷ trọng 3 mã lớn nhất']]; }}], h: 300,
    how: 'Mức tập trung trọng số trong chỉ số ngành. EW (mã có ADTV từ 0,2 tỷ) ổn định và phân tán nhất; FF-CW rất tập trung (HHI trung bình ≈ 3.600, mã lớn nhất ≈ 48%) nên chỉ là góc nhìn thứ hai. Trần 15% giảm tập trung. Free-float hiện tại, không point-in-time; rổ mã hiện hành (survivorship).',
    draw: function (c) {
      ensure('flowbreadth', c); var SI = SIx(), k = c.ctl.sector, met = c.ctl.met || 'hhi', cn = fbPath('liquidity_robustness.concentration'), ec = fbPath('liquidity_robustness.eligible_counts_by_week'); ec = ec && ec['0.2'];
      if (!cn || !k) return miss('chưa nạp được flowbreadth.json (liquidity_robustness.concentration)');
      var sc = met === 'hhi' ? 1 : 100, ser = [];
      ['ffcw', 'cap15'].forEach(function (v) { var a = cn[v] && cn[v][met] && cn[v][met][k]; if (a) ser.push({key: v, label: v === 'ffcw' ? 'FF-CW' : 'Trần 15%', color: v === 'ffcw' ? '#1D2678' : '#59C5C8', v: a.map(function (x) { return isNum(x) ? x * sc : null; })}); });
      var n = ec && ec[k]; if (n) ser.push({key: 'ew', label: 'Trọng số bằng nhau', color: '#8B93A7', dash: '4 3', v: n.map(function (x) { return isNum(x) && x > 0 ? (met === 'hhi' ? 10000 : (met === 'top1_weight' ? 100 : 300)) / x : null; })});
      ser.forEach(function (s) { if (met === 'top3_weight' && s.key === 'ew') s.v = s.v.map(function (v, i) { return isNum(v) && isNum(n[i]) ? Math.min(100, 300 / n[i]) : null; }); });
      if (!ser.length) return miss('ngành đã chọn chưa có chuỗi tập trung');
      return SI.draw.line(c, {series: ser, h: 300, fmt: function (v) { return met === 'hhi' ? SI.nf(v, 0) : SI.nf(v, 0) + '%'; }, fixed: met === 'hhi' ? null : [0, 100]});
    }});

  /* ======================= Backtest: chọn phương pháp làm mượt ======================= */
  /* Nguồn: smoothing-backtest.json (E3): representative.series[cfg].{cum_top,cum_bottom,ic_roll_26,spread_roll_26,win_rate_roll_26,turnover_roll_26,drawdown_net|gross}, summary[], conclusion. */
  var G_BT = 'Chọn phương pháp làm mượt';
  var CFG_COL = {comp_raw: '#8B93A7', comp_ema6: '#1D2678', comp_ema13: '#59C5C8', z13: '#D9822B'};
  var CFG_FALL = ['#861C52', '#2E9E5B', '#B8A12E', '#6171C5'];
  var NO_SMB = 'chưa có smoothing-backtest.json (E3 chưa tạo hoặc chưa nạp được)';
  var rep = function (S) { return S && S.representative && S.representative.series ? S.representative : null; };
  function smbCfgs(S) { var r = rep(S); if (!r) return []; return (r.configs || Object.keys(r.series)).map(function (id, i) { var s = r.series[id] || {}; return {id: id, label: s.label || id, color: CFG_COL[id] || CFG_FALL[i % 4]}; }); }
  function smbAlign(S, a) { var SI = SIx(), L = EXT.loader, w = rep(S).weeks; return w && w.length !== SI.N && L ? L.alignToWeeks(w, a, SI.weeks) : a; }
  function status(S) {
    var cn = S && S.conclusion || {}, prov = cn.default_status === 'provisional' || cn.edge_found === false;
    return {prov: prov, txt: prov ? 'Provisional: chưa cấu hình nào có edge sau hiệu chỉnh đa kiểm định' : ''};
  }
  var NOTE_BT = ' Kết quả provisional: lịch sử ngắn, kỳ nắm giữ chồng lấn, 26 cấu hình được thử (Bonferroni), chi phí 40 bps mỗi chiều; không phải khuyến nghị.';
  function smbMulti(id, title, unit, how, metric, o) {
    X('bt', G_BT, id, title, unit, null, {
      h: 300, how: how + NOTE_BT, controls: o.controls,
      draw: function (c) {
        var S = ensure('smb', c); if (!S || !rep(S)) return miss(NO_SMB);
        var m = typeof metric === 'function' ? metric(c) : metric, ser = [];
        smbCfgs(S).forEach(function (cf) { var a = rep(S).series[cf.id][m]; if (a) ser.push({key: cf.id, label: cf.label, color: cf.color, v: smbAlign(S, a), dash: cf.id === 'comp_raw' ? '4 3' : null}); });
        if (!ser.length) return miss('smoothing-backtest chưa có chuỗi ' + m);
        var p = status(S);
        return SIx().draw.line(c, {series: ser, h: 300, zero: !!o.zero, fmt: o.fmt, ref: o.ref, unitLabel: p.prov ? p.txt : null});
      }});
  }
  /* thanh ngang tĩnh (giá trị có dấu): dùng cho bảng tóm tắt backtest, không phụ thuộc draw.hbars của si-draw */
  function hbarsXS(c, items) {
    var SI = SIx(), W = c.width(), narrow = W < 500, rh = 19, l = narrow ? 128 : 230, r = narrow ? 70 : 90, t = 8, H = c.H(t + items.length * rh + 10), w = W - l - r;
    var lo = Math.min(0, Math.min.apply(null, items.map(function (x) { return x.value; }))), hi = Math.max(0, Math.max.apply(null, items.map(function (x) { return x.value; }))), X = function (v) { return l + (v - lo) / (hi - lo || 1) * w; };
    var esc = SI.esc, s = '<line x1="' + X(0).toFixed(1) + '" x2="' + X(0).toFixed(1) + '" y1="' + t + '" y2="' + (t + items.length * rh) + '" stroke="var(--si-ink)" stroke-width="1" opacity=".5"/>';
    items.forEach(function (x, k) {
      var y = t + k * rh, x0 = X(Math.min(0, x.value)), x1 = X(Math.max(0, x.value)), lab = x.label.length > (narrow ? 20 : 36) ? x.label.slice(0, narrow ? 19 : 35) + '…' : x.label;
      s += '<text x="' + (l - 6) + '" y="' + (y + 13) + '" font-size="11" font-weight="600" fill="var(--si-ink)" text-anchor="end">' + esc(lab) + '</text>';
      s += '<rect x="' + x0.toFixed(1) + '" y="' + (y + 2) + '" width="' + Math.max(1, x1 - x0).toFixed(1) + '" height="' + (rh - 6) + '" rx="2" fill="' + (x.value >= 0 ? '#2938A8' : '#D64545') + '"/>';
      s += '<text x="' + (x.value >= 0 ? x1 + 4 : x0 - 4).toFixed(1) + '" y="' + (y + 13) + '" font-size="10.5" fill="var(--si-ink)" text-anchor="' + (x.value >= 0 ? 'start' : 'end') + '">' + SI.nf(x.value, 3) + (isNum(x.n) ? ' · n=' + x.n : '') + '</text>';
    });
    return {svg: s, H: H, W: W, i0: 0, i1: 0, cells: [], legend: [], tip: null, csv: function () { return {head: ['Cấu hình', 'IC 13W trung bình', 'n'], rows: items.map(function (x) { return [x.label, x.value, x.n]; })}; }};
  }
  var pc = function (d) { return function (v) { return SIx().nf(v * 100, d == null ? 1 : d) + '%'; }; };
  X('bt', G_BT, 'XS01', 'Nhóm mạnh nhất so với nhóm yếu nhất (lũy kế)', 'Lợi suất tương đối so với VN-Index, lũy kế · quintile top và bottom · vào lệnh tuần kế tiếp', null, {
    h: 320, controls: [{id: 'cfg', label: 'Cấu hình', opts: function () { var S = tryGet('smb'); return S && rep(S) ? smbCfgs(S).map(function (x) { return [x.id, x.label]; }) : [['-', 'đang tải']]; }, def: function () { return 'comp_ema6'; }}],
    how: 'Mỗi tuần xếp ngành theo điểm RS của cấu hình đã chọn, giữ quintile cao nhất (top) và thấp nhất (bottom), thực hiện từ tuần kế tiếp, nhân gộp lợi suất tương đối so với VN-Index. Khoảng cách hai đường là spread top - bottom.' + NOTE_BT,
    draw: function (c) {
      var S = ensure('smb', c); if (!S || !rep(S)) return miss(NO_SMB);
      var cf = smbCfgs(S).filter(function (x) { return x.id === c.ctl.cfg; })[0] || smbCfgs(S)[0], s = rep(S).series[cf.id];
      if (!s || !s.cum_top || !s.cum_bottom) return miss('smoothing-backtest chưa có cum_top / cum_bottom');
      var p = status(S);
      return SIx().draw.line(c, {series: [{key: 'top', label: 'Quintile mạnh nhất', color: '#2E9E5B', v: smbAlign(S, s.cum_top)}, {key: 'bot', label: 'Quintile yếu nhất', color: '#D64545', v: smbAlign(S, s.cum_bottom)}], h: 320, zero: true, fmt: pc(0), unitLabel: (p.prov ? 'Provisional · ' : '') + cf.label});
    }});
  smbMulti('XS02', 'Rolling IC theo cách làm mượt', 'Tương quan hạng Spearman giữa điểm RS và relative return kỳ sau · trượt 26 tuần', 'IC > 0 nghĩa là ngành xếp cao có xu hướng vượt thị trường ở kỳ sau.', 'ic_roll_26', {zero: true, fmt: function (v) { return SIx().nf(v, 2); }});
  smbMulti('XS03', 'Chênh lệch nhóm mạnh − nhóm yếu (trung bình trượt)', 'Chênh lệch relative return mỗi tuần giữa nhóm mạnh và yếu · trung bình trượt 26 tuần', 'Spread dương là nhóm mạnh vượt nhóm yếu.', 'spread_roll_26', {zero: true, fmt: pc(2)});
  smbMulti('XS04', 'Tỷ lệ tuần nhóm mạnh thắng nhóm yếu', 'Rolling win rate · trượt 26 tuần · 50% = ngang nhau', 'Win rate trên 50% nghĩa là nhóm mạnh thắng nhiều tuần hơn thua trong cửa sổ.', 'win_rate_roll_26', {fmt: pc(0), ref: [{y: .5, label: '50%'}]});
  smbMulti('XS05', 'Mức đổi danh mục của nhóm top', 'Rolling turnover · % ngành trong nhóm top đổi mỗi tuần · trượt 26 tuần', 'Làm mượt càng mạnh thì danh sách top càng ít đổi; turnover thấp giảm chi phí nhưng có thể chậm tín hiệu.', 'turnover_roll_26', {fmt: pc(0)});
  smbMulti('XS06', 'Sụt giảm của chiến lược top - bottom', 'Drawdown so với đỉnh lũy kế của spread, sau chi phí 40 bps/chiều', 'Mức sụt giảm từ đỉnh lũy kế của spread top - bottom; dùng để so độ êm giữa các cách làm mượt. Chọn "trước chi phí" để xem chênh lệch do phí.', function (c) { return c.ctl.basis === 'gross' ? 'drawdown_gross' : 'drawdown_net'; }, {zero: true, fmt: pc(0), controls: [{id: 'basis', label: 'Chi phí', opts: function () { return [['net', 'Sau chi phí'], ['gross', 'Trước chi phí']]; }}]});
  X('bt', G_BT, 'XS07', 'Tóm tắt: IC 13 tuần của từng cách làm mượt', 'IC trung bình toàn kỳ (n = số tuần quan sát) · 26 cấu hình · provisional', null, {
    h: 560, w: 'full',
    how: 'IC Spearman trung bình với relative return 13 tuần sau, cho toàn bộ cấu hình đã thử (không chọn lọc đẹp). Giá trị gần 0 và t-stat HAC thấp nghĩa là chưa chứng minh khả năng xếp hạng; đọc cùng rolling IC.' + NOTE_BT,
    draw: function (c) {
      var S = ensure('smb', c); if (!S || !S.summary) return miss(NO_SMB);
      var items = S.summary.filter(function (r) { return r.h13 && r.h13.ic && isNum(r.h13.ic.mean); }).map(function (r) { return {label: r.label, value: r.h13.ic.mean, n: r.h13.ic.n}; }).sort(function (a, b) { return b.value - a.value; });
      if (!items.length) return miss('smoothing-backtest chưa có summary[].h13.ic.mean');
      return hbarsXS(c, items);
    }});
  if (typeof module !== 'undefined' && module.exports) module.exports = {ema: ema};
})(typeof window !== 'undefined' ? window : globalThis);
