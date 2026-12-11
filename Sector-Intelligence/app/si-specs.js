/* Sector Intelligence · danh sách chart theo tab (OV, RS01–12, MF01–14, ROT01–09, BR01–12, FV01–15, BT01–15).
   Mỗi chart đọc đúng series trong sector-intel; thiếu dữ liệu thì draw trả {empty: lý do} và trang hiện khối "Chưa có dữ liệu". Không bịa số. */
(() => {
  'use strict';
  const SI = window.SI, D = SI.D, {isNum, nf, pf, esc} = SI, draw = SI.draw;
  const SPECS = SI.specs = {ov: [], rs: [], mf: [], rot: [], br: [], fv: [], bt: []};
  const SRC = 'Widata: giá điều chỉnh, GTGD khớp lệnh theo tuần; FinSuccess tính theo rổ mã từng ngành';
  const miss = (what) => ({empty: what});
  const winLabel = () => SI.state.win + 'W';
  const winTxt = () => `cửa sổ ${winLabel()} so với ${SI.benchName()}`;

  // ---- tiện ích ----
  const seriesOf = (map, keys) => keys.filter(k => map && map[k]).map(k => ({key: k, label: SI.dispLabel(k), color: SI.colorOf(k), v: map[k]}));
  const rowsOf = (map, keys) => keys.filter(k => map && map[k]).map(k => ({key: k, label: SI.label(k), v: map[k]}));
  const avgOf = (map, keys) => Array.from({length: SI.N}, (_, t) => { let s = 0, n = 0; keys.forEach(k => { const v = map[k] && map[k][t]; if (isNum(v)) { s += v; n++; } }); return n ? s / n : null; });
  const pctile = (vals, p) => { const a = vals.filter(isNum).sort((x, y) => x - y); if (!a.length) return null; const q = (a.length - 1) * p, f = Math.floor(q); return a[f] + (a[Math.min(a.length - 1, f + 1)] - a[f]) * (q - f); };
  const weekIdx = w => typeof w === 'number' ? w : SI.weeks.indexOf(w);
  const sortKeys = (keys, mode) => {
    if (mode === 'abc') return keys.slice().sort((a, b) => SI.label(a).localeCompare(SI.label(b), 'vi'));
    const mv = {}; (SI.rankMove(13) || []).forEach(x => { mv[x.key] = x; });
    const key = mode === 'climb' ? (k => mv[k] && isNum(mv[k].move) ? -mv[k].move : 1e9) : (k => mv[k] ? mv[k].now : 1e9);
    return keys.slice().sort((a, b) => key(a) - key(b));
  };
  const sortCtl = {id: 'sort', label: 'Sắp xếp', opts: () => [['now', 'Theo hạng hiện tại'], ['climb', 'Theo leo hạng 13W'], ['abc', 'ABC']]};
  const sectorCtl = {id: 'sector', label: 'Ngành', opts: () => SI.pool().map(k => [k, SI.label(k)]), def: () => SI.selected()[0] || SI.leaders(1)[0] || SI.pool()[0]};
  const need = (...names) => names.filter(n => !SI.has(n));
  const needMsg = names => `series ${names.map(n => '"' + n + '"').join(', ')} chưa có trong sector-intel.js (chưa được engine tính hoặc thiếu dữ liệu nguồn)`;
  const nmap = name => SI.serPct(name);   // chuẩn hóa 0..1 → 0..100

  let n = 0;
  const add = (tab, id, title, unit, o) => SPECS[tab].push(Object.assign({id, tab, title, unit, src: SRC, w: 'half', h: 300, order: n++}, o));
  // Registry: chart mới thêm bằng SI.addSpec(tab, id, title, unit, {draw, how, controls…}) rồi SI.addToGroup(tab, groupIndex, id) (si-app.js); không cần sửa mã dựng thẻ.
  SI.addSpec = add;

  // ---- khối dựng chung ----
  const lineOfMap = (name, o = {}) => c => {
    const m = o.pct ? nmap(name) : SI.ser(name); if (!m) return miss(needMsg([name]));
    const keys = SI.scope(false, o.top || 8), series = seriesOf(m, keys); if (!series.length) return miss('không có ngành nào trong bộ lọc hiện tại có chuỗi ' + name);
    return draw.line(c, Object.assign({series, h: o.h || 300, fmt: o.fmt, zero: o.zero, fixed: o.fixed, ref: o.ref, endLabels: false}, o.extra || {}));
  };
  const heatOfMap = (name, o = {}) => c => {
    const m = o.pct ? nmap(name) : SI.ser(name); if (!m) return miss(needMsg([name]));
    const keys = sortKeys(SI.scope(true), c.ctl.sort || 'now'), rows = rowsOf(m, keys); if (!rows.length) return miss('không có ngành nào có chuỗi ' + name);
    return draw.heat(c, {rows, scale: o.scale, fmt: o.fmt});
  };
  const multOfMap = (name, o = {}) => c => {
    const m = o.pct ? nmap(name) : SI.ser(name); if (!m) return miss(needMsg([name]));
    return draw.multiples(c, {items: seriesOf(m, SI.scope(true).slice(0, o.max || 12)), fmt: o.fmt, zero: o.zero, fixed: o.fixed});
  };
  const barsOfMap = (name, o = {}) => c => {
    const m = o.pct ? nmap(name) : SI.ser(name); if (!m) return miss(needMsg([name]));
    let rows = rowsOf(m, SI.scope(true)); if (o.shift != null) rows = rows.map(r => ({...r, v: r.v.map(v => isNum(v) ? v - o.shift : v)}));
    return draw.barsAt(c, {rows, fmt: o.fmt});
  };
  const bumpOfRank = (name, o = {}) => c => {
    const m = SI.ser(name); if (!m) return miss(needMsg([name]));
    const pool = SI.pool(), keys = SI.scope(false, 8).filter(k => m[k]), rank = {}, cnt = new Array(SI.N).fill(0);
    pool.forEach(k => { if (m[k]) { rank[k] = m[k]; m[k].forEach((v, t) => { if (isNum(v)) cnt[t] = Math.max(cnt[t], v); }); } });
    if (!keys.length) return miss('không có ngành nào có chuỗi ' + name);
    return draw.bump(c, {keys, rank, n: cnt, h: o.h || 400});
  };
  const bandOfMap = (name, o = {}) => c => {
    const m = o.pct ? nmap(name) : SI.ser(name); if (!m) return miss(needMsg([name]));
    const k = c.ctl.sector; if (!k || !m[k]) return miss('ngành đã chọn chưa có chuỗi ' + name);
    const pool = SI.pool().filter(x => m[x]), lo = [], hi = [], mid = [];
    for (let t = 0; t < SI.N; t++) { const vs = pool.map(x => m[x][t]); lo.push(pctile(vs, .25)); hi.push(pctile(vs, .75)); mid.push(pctile(vs, .5)); }
    return draw.line(c, {series: seriesOf(m, [k]), band: {lo, hi, mid, color: '#8997D6'}, h: o.h || 300, fmt: o.fmt, fixed: o.fixed, unitLabel: 'Băng = P25–P75 các ngành, nét đứt = trung vị'});
  };
  // Chuỗi base 100 so với benchmark, neo tại tuần đầu của khoảng xem.
  function base100(keys, vsBench) {
    const [i0] = SI.view(), idx = SI.indexMap(), b = vsBench ? SI.bench() : null, out = [];
    if (!idx) {
      const pre = SI.ser('rel_base100'); if (!pre || !vsBench) return null;
      keys.forEach(k => { const a = pre[k]; if (!a) return; let j = i0; while (j < SI.N && !isNum(a[j])) j++; if (j >= SI.N) return; out.push({key: k, label: SI.label(k), color: SI.colorOf(k), v: a.map((v, t) => t >= j && isNum(v) ? v / a[j] * 100 : null)}); });
      return out;
    }
    keys.forEach(k => {
      const a = idx[k]; if (!a) return; let j = i0; while (j < SI.N && !(isNum(a[j]) && (!b || isNum(b[j])))) j++; if (j >= SI.N) return;
      out.push({key: k, label: SI.label(k), color: SI.colorOf(k), v: a.map((v, t) => t >= j && isNum(v) && (!b || isNum(b[t])) ? (b ? (v / b[t]) / (a[j] / b[j]) : v / a[j]) * 100 : null)});
    });
    return out;
  }
  const regimeRows = (mode = 'conf') => {
    const m = SI.ser('rot_state'); if (!m) return null; const raw = SI.ser('rot_raw'), keys = SI.scope(true);
    if (mode === 'raw') return raw ? rowsOf(raw, keys) : null;
    if (mode === 'both' && raw) return keys.filter(k => m[k]).flatMap(k => [{key: k, label: SI.label(k), v: m[k]}, {key: k, label: SI.label(k), v: raw[k] || [], tag: 'thô · '}]);
    return rowsOf(m, keys);
  };
  const rotCtl = {id: 'rk', label: 'Trạng thái', opts: () => [['conf', 'Xác nhận'], ['raw', 'Thô'], ['both', 'Cả hai']], def: () => SI.ser('rot_raw') ? 'both' : 'conf'};
  // Nhóm tín hiệu theo loại engine phát (methodology.signal_definitions).
  const SIG_GROUP = {rs: /^(leadership_breakout|leadership_breakdown|emerging_leader|persistent_leader)$/, mf: /^(liquidity_rotation|liquidity_first|price_liquidity_divergence)$/, rot: /^(emerging_leader|emerging_weakness|persistent_leader|leadership_breakdown)$/, all: /./};
  const SIG_VI = {emerging_leader: 'Ngành dẫn đầu mới nổi', leadership_breakout: 'Bứt phá vào nhóm dẫn đầu', persistent_leader: 'Dẫn đầu bền vững', liquidity_rotation: 'Thanh khoản dịch chuyển', broad_based_strength: 'Sức mạnh lan tỏa rộng', triple_confirmation: 'Xác nhận ba chiều (giá, dòng tiền, độ rộng)', liquidity_first: 'Thanh khoản đi trước giá', price_liquidity_divergence: 'Phân kỳ giá và thanh khoản', narrow_leadership: 'Dẫn dắt hẹp (ít mã kéo)', fundamental_confirmation: 'Cơ bản xác nhận', fundamental_divergence: 'Cơ bản phân kỳ', valuation_stretch: 'Định giá căng (P/E chưa PIT)', leadership_breakdown: 'Mất vị thế dẫn đầu', emerging_weakness: 'Bắt đầu suy yếu'};
  const sigLabel = t => { if (SIG_VI[t]) return SIG_VI[t]; const d = D && D.methodology && D.methodology.signal_definitions && D.methodology.signal_definitions[t]; return d ? d.label : t; };
  SI.sigLabel = sigLabel;
  const signalChart = (group, name, o = {}) => c => {
    const sigs = (D && D.signals) || [], k = c.ctl.sector;
    if (!sigs.length) return miss('danh sách signals rỗng trong sector-intel (engine chưa phát tín hiệu)');
    const m = SI.ser(name); if (!m || !m[k]) return miss(needMsg([name]));
    const mine = sigs.filter(s => s.sector === k && SIG_GROUP[group].test(String(s.type)));
    const markers = mine.map(s => ({i: weekIdx(s.week), id: s.id, title: `${sigLabel(s.type)} · ${SI.weeks[weekIdx(s.week)] || ''}`, color: s.status === 'closed' ? '#8997D6' : '#1D2678'})).filter(x => x.i >= 0);
    const r = draw.line(c, {series: seriesOf(m, [k]), markers, h: o.h || 320, fmt: o.fmt, fixed: o.fixed, unitLabel: markers.length ? `▲ ${markers.length} tín hiệu thăm dò (bấm để xem chi tiết)` : 'Không có tín hiệu loại này ở ngành đang chọn'});
    return r;
  };
  const eventBars = (c, valueFn, fmt) => {
    // hbars tĩnh theo kỳ nắm giữ: items [{label, value, n}]
    const items = valueFn(); if (!items || !items.length) return miss('chưa đủ tín hiệu có kết quả forward để tính');
    return draw.hbars(c, {items, fmt});
  };

  // ============ OVERVIEW ============
  add('ov', 'OV01', 'Lịch sử hạng sức mạnh ngành (bump chart)', 'Hạng 1 = mạnh nhất · relative return theo cửa sổ lọc', {
    w: 'full', h: 500, hero: true, how: 'Mỗi tuần xếp hạng các ngành theo relative return (tỷ số (1+lợi suất ngành)/(1+lợi suất benchmark) − 1, không phải hiệu điểm %) trong cửa sổ đã chọn (mặc định 13 tuần). Hạng 1 là mạnh nhất. Vùng xanh = Top 25%, vùng đỏ nhạt = Bottom 25%. Chế độ: Dẫn đầu (8 ngành hạng cao nhất hiện tại), Mới nổi (leo hạng nhiều nhất 13 tuần), Tụt hạng (tụt hạng nhiều nhất), Tất cả, Tùy chọn (ngành chọn ở bộ lọc).',
    controls: [{id: 'mode', label: 'Chế độ', opts: () => [['lead', 'Dẫn đầu'], ['emg', 'Mới nổi'], ['weak', 'Tụt hạng'], ['all', 'Tất cả'], ['custom', 'Tùy chọn']]}],
    draw: c => {
      const rr = SI.relRank(); if (!rr) return miss('chưa có chỉ số ngành (series index_ew) hoặc rs_rank để xếp hạng');
      const mv = SI.rankMove(13) || [], mode = c.ctl.mode; let keys;
      if (mode === 'all') keys = Object.keys(rr.rank);
      else if (mode === 'emg') keys = mv.filter(x => isNum(x.move)).sort((a, b) => b.move - a.move).slice(0, 8).map(x => x.key);
      else if (mode === 'weak') keys = mv.filter(x => isNum(x.move)).sort((a, b) => a.move - b.move).slice(0, 8).map(x => x.key);
      else if (mode === 'custom') keys = SI.selected().filter(k => rr.rank[k]).slice(0, 12); else keys = SI.leaders(8);
      if (mode === 'custom' && !keys.length) keys = SI.leaders(8);
      if (SI.rel().src === 'precomputed' && SI.state.win !== 13) c.note = 'rs_rank dựng sẵn';
      return draw.bump(c, {keys, rank: rr.rank, n: rr.n, val: SI.rel().map, h: 500});
    }});
  add('ov', 'OV02', 'Bản đồ nhiệt lợi suất tương đối theo ngành', '% so với benchmark · xám = thiếu dữ liệu', {
    w: 'full', controls: [sortCtl], how: 'Mỗi hàng là một ngành (thứ tự hàng không đổi theo thời gian, sắp theo lựa chọn), mỗi cột là một tuần. Màu thể hiện relative return trong cửa sổ đã chọn: xanh = vượt benchmark, đỏ = kém benchmark, xám = thiếu dữ liệu hoặc ngành chưa đủ mã hợp lệ tuần đó.',
    draw: c => { const r = SI.rel(); if (!r.map) return miss('chưa có chỉ số ngành (index_ew) hay rs_ret để tính relative return'); return draw.heat(c, {rows: rowsOf(r.map, sortKeys(SI.scope(true), c.ctl.sort || 'now')), fmt: v => pf(v)}); }});
  add('ov', 'OV03', 'Hiệu suất tương đối ngành (base 100 so với benchmark)', 'Base 100 tại đầu khoảng xem · >100 = vượt benchmark', {
    h: 340, how: 'Chỉ số ngành chia cho benchmark, đặt = 100 tại tuần đầu của khoảng thời gian đang xem. Đường đi lên nghĩa là ngành chạy nhanh hơn benchmark. Mặc định hiện nhóm dẫn đầu; chọn ngành ở bộ lọc để so sánh ngành bất kỳ.',
    draw: c => { const s = base100(SI.scope(false, 8), true); if (!s) return miss(needMsg(['index_ew'])); return draw.line(c, {series: s, h: 340, endLabels: true, ref: [{y: 100, label: 'Benchmark'}]}); }});
  add('ov', 'OV04', 'Thị phần thanh khoản theo ngành (100% stacked)', '% tổng GTGD khớp lệnh các ngành · trung bình 4 tuần', {
    h: 340, how: 'Tỷ trọng giá trị giao dịch khớp lệnh của từng ngành trong tổng các ngành đang hiển thị, chuẩn hóa về 100% mỗi tuần. Dùng liq_share_4w (trung bình 4 tuần) nếu có, nếu không dùng GTGD tuần.',
    draw: c => { const m = SI.ser('liq_share_4w') || SI.ser('turnover'); if (!m) return miss(needMsg(['liq_share_4w'])); const keys = SI.scope(true); keys.sort((a, b) => { const f = k => { const a2 = m[k] || []; let s = 0, nn = 0; a2.forEach(v => { if (isNum(v)) { s += v; nn++; } }); return nn ? s / nn : 0; }; return f(b) - f(a); }); return draw.area100(c, {series: seriesOf(m, keys), h: 340}); }});
  add('ov', 'OV05', 'Timeline trạng thái luân chuyển ngành', '4 trạng thái giá tương đối · xanh lá Dẫn dắt, xanh dương RS cải thiện, vàng RS suy yếu, đỏ Tụt hậu · xác nhận trễ 2 tuần; quadrant chỉ dựa relative return 13W, không đồng nghĩa top RS', {
    w: 'full', how: 'Mỗi ngành được gán một trong 4 trạng thái mỗi tuần dựa trên mức sức mạnh tương đối và động lượng của nó (quy tắc nằm trong METHODOLOGY; trạng thái thô chưa lọc, trạng thái xác nhận đòi 2 tuần liên tiếp nên trễ 2 tuần): Dẫn dắt (Leading: mạnh và đang tăng), RS cải thiện (Improving: yếu nhưng đang cải thiện), RS suy yếu (Weakening: mạnh nhưng đang suy), Tụt hậu (Lagging: yếu và đang giảm). Đây là vị trí giá tương đối theo tuần, không phải pha Cải thiện/Suy yếu của chu kỳ vận hành theo tháng. Xám = thiếu dữ liệu.',
    controls: [rotCtl], draw: c => { const r = regimeRows(c.ctl.rk); if (!r) return miss(needMsg(['rot_state', 'rot_raw'])); if (!r.length) return miss('không có ngành nào có trạng thái'); return draw.regime(c, {rows: r, dur: SI.ser('state_dur')}); }});
  const breadthMkt = c => {
    const bs = D && D.market && D.market.breadth_sector; if (!bs || !(bs.above_ma10 || bs.above_ma40)) return miss('market.breadth_sector chưa có trong sector-intel');
    const series = []; if (bs.above_ma10) series.push({key: 'ma10', label: '% ngành trên MA10W', color: '#59C5C8', v: bs.above_ma10}); if (bs.above_ma40) series.push({key: 'ma40', label: '% ngành trên MA40W', color: '#2938A8', v: bs.above_ma40}); if (bs.out_13) series.push({key: 'out13', label: '% ngành vượt VN-Index 13W', color: '#C29100', v: bs.out_13});
    const vn = SI.vnindex(); return draw.line(c, {series, h: 340, fixed: [0, 100], fmt: v => nf(v, 0) + '%', y2: vn ? {series: [{key: 'vn', label: 'VN-Index', color: '#861C52', v: vn}], label: 'VN-Index', fmt: v => nf(v, 0)} : null, ref: [{y: 50, label: '50%'}]});
  };
  add('ov', 'OV06', 'Độ rộng thị trường và VN-Index', '% số ngành có chỉ số ngành trên MA10W / MA40W / vượt VN-Index 13W · VN-Index trục phải', {
    h: 340, how: 'Tỷ lệ số ngành (trong toàn bộ rổ, không phụ thuộc bộ lọc ngành) có chỉ số ngành nằm trên đường trung bình 10 tuần / 40 tuần hoặc vượt VN-Index 13 tuần (market.breadth_sector). So với VN-Index để nhận ra phân kỳ: chỉ số tăng nhưng ít ngành tham gia là dấu hiệu thị trường hẹp.', draw: breadthMkt});
  add('ov', 'OV07', 'Mức độ tập trung dẫn dắt', 'Top 3 / Top 5 / HHI / độ phân tán relative return', {
    h: 340, controls: [{id: 'm', label: 'Chỉ tiêu', opts: () => [['top3', 'Top 3 ngành chiếm GTGD'], ['top5', 'Top 5 ngành chiếm GTGD'], ['hhi', 'HHI thanh khoản'], ['dispersion_std', 'Độ phân tán relative return (độ lệch chuẩn)'], ['dispersion_iqr', 'Độ phân tán relative return (IQR)']]}],
    how: 'Top 3/Top 5: tỷ trọng giá trị giao dịch của 3/5 ngành lớn nhất; HHI: chỉ số Herfindahl-Hirschman của thị phần thanh khoản; Độ phân tán: độ lệch chuẩn relative return giữa các ngành. Tập trung càng cao, thị trường càng phụ thuộc vài ngành dẫn dắt.',
    draw: c => { const cn = D && D.market && D.market.concentration; if (!cn || !cn[c.ctl.m]) return miss('market.concentration.' + c.ctl.m + ' chưa có trong sector-intel'); const lab = {top3: '3 ngành đầu (% GTGD)', top5: 'Top 5 (% GTGD)', hhi: 'HHI (0–10000)', dispersion_std: 'Độ lệch chuẩn (điểm %)', dispersion_iqr: 'IQR (điểm %)'}[c.ctl.m], pctPts = /dispersion/.test(c.ctl.m), v = pctPts ? cn[c.ctl.m].map(x => isNum(x) ? x * 100 : x) : cn[c.ctl.m]; return draw.line(c, {series: [{key: c.ctl.m, label: lab, color: '#2938A8', v}], h: 340, fmt: x => nf(x, pctPts ? 1 : 0)}); }});

  // ============ RELATIVE STRENGTH ============
  add('rs', 'RS01', 'Hiệu suất tương đối so với benchmark (base 100)', 'Base 100 tại đầu khoảng xem so với benchmark', {h: 340, how: 'Như OV03: chỉ số ngành / benchmark, base 100 tại đầu khoảng xem.', draw: SPECS.ov[2].draw});
  add('rs', 'RS02', 'Hạng RS theo thời gian', 'Hạng 1 = mạnh nhất · relative return ' + '13W (mặc định)', {w: 'full', h: 420, how: 'Hạng relative return (cửa sổ và benchmark theo bộ lọc, tỷ số (1+lợi suất ngành)/(1+lợi suất benchmark) − 1, không phải hiệu điểm %) mỗi tuần.', draw: c => { const rr = SI.relRank(); if (!rr) return miss('chưa có chỉ số ngành để xếp hạng'); return draw.bump(c, {keys: SI.scope(false, 8).filter(k => rr.rank[k]), rank: rr.rank, n: rr.n, val: SI.rel().map, h: 420}); }});
  add('rs', 'RS03', 'Điểm RS tổ hợp (0–100)', 'Tổ hợp 4/13/26/52W · so VN-Index cố định', {how: 'Điểm RS tổ hợp (rs_score) do engine tính: percentile liên ngành của relative return 4/13/26/52W (trọng số 0,25/0,35/0,25/0,15), thang 0–100, cố định so VN-Index. Khác hạng relative return một cửa sổ ở bộ lọc.', draw: lineOfMap('rs_score', {fixed: [0, 100], ref: [{y: 50, label: '50'}]})});
  add('rs', 'RS04', 'Bản đồ nhiệt lợi suất tương đối', '% so với benchmark · xám = thiếu', {w: 'full', controls: [sortCtl], draw: SPECS.ov[1].draw, how: SPECS.ov[1].how});
  add('rs', 'RS05', 'Lợi suất tương đối từng ngành (ô nhỏ)', '% so với benchmark · mỗi ô một ngành', {controls: [{id: 'win', label: 'Cửa sổ', opts: () => [['4', '4W'], ['13', '13W'], ['26', '26W'], ['52', '52W']], def: () => String(SI.state.win >= 4 ? SI.state.win : 13)}], h: 420, how: 'Mỗi ô là relative return của một ngành theo cửa sổ chọn (bỏ qua cửa sổ ở bộ lọc), thang riêng từng ô, có đường 0.',
    draw: c => { const r = SI.rel(+c.ctl.win); if (!r.map) return miss('chưa có chỉ số ngành để tính relative return'); const keys = SI.scope(true).slice(0, 12); return draw.multiples(c, {items: seriesOf(r.map, keys), zero: true, fmt: v => pf(v), ch: 96}); }});
  add('rs', 'RS06', 'Relative return theo ngành tại tuần chọn', '% so với benchmark · rê chuột lên chart khác để đổi tuần', {hoverRedraw: true, h: 480, how: 'Bar phân kỳ: ngành vượt benchmark (xanh) và kém benchmark (đỏ) ở tuần đang rê chuột trên các chart khác (mặc định tuần cuối).', draw: c => { const r = SI.rel(); if (!r.map) return miss('chưa có chỉ số ngành để tính relative return'); return draw.barsAt(c, {rows: rowsOf(r.map, SI.scope(true)), fmt: v => pf(v)}); }});
  add('rs', 'RS07', 'Leo/tụt hạng 4 tuần', 'Số bậc thay đổi so với 4 tuần trước · dương = leo hạng', {w: 'full', controls: [sortCtl], how: 'Hạng tuần t trừ hạng tuần t−4 (đảo dấu): xanh = leo hạng, đỏ = tụt hạng. Hạng theo relative return (cửa sổ và benchmark theo bộ lọc), không phải điểm RS tổ hợp.',
    draw: c => { const rr = SI.relRank(); if (!rr) return miss('chưa có chỉ số ngành để xếp hạng'); const mv = {}; Object.keys(rr.rank).forEach(k => { mv[k] = rr.rank[k].map((v, t) => isNum(v) && isNum(rr.rank[k][t - 4]) ? rr.rank[k][t - 4] - v : null); }); return draw.heat(c, {rows: rowsOf(mv, sortKeys(SI.scope(true), c.ctl.sort || 'now')), fmt: v => (v > 0 ? '+' : '') + nf(v, 0) + ' bậc'}); }});
  add('rs', 'RS08', 'RS score với băng percentile', 'Điểm 0–100 · băng P25–P75 các ngành', {controls: [sectorCtl], how: 'Đường RS score của ngành chọn so với băng giữa phân vị 25 và 75 của tất cả ngành trong bộ lọc, nét đứt là trung vị.', draw: bandOfMap('rs_score', {fixed: [0, 100]})});
  add('rs', 'RS09', 'Chỉ số ngành (base 100, tuyệt đối)', 'Base 100 tại đầu khoảng xem · ' + 'theo trọng số EW/CW', {h: 340, how: 'Chỉ số giá ngành (EW = bình quân các mã, CW = theo vốn hóa nếu có), base 100 tại đầu khoảng xem, chưa trừ benchmark.', draw: c => { const s = base100(SI.scope(false, 8), false); if (!s) return miss(needMsg(['index_ew'])); return draw.line(c, {series: s, h: 340, endLabels: true}); }});
  add('rs', 'RS10', 'So sánh EW và CW (một ngành)', 'Base 100 tại đầu khoảng xem', {controls: [sectorCtl], how: 'So chỉ số bình quân đều (EW) với chỉ số theo vốn hóa (CW) của cùng một ngành để thấy mức độ chi phối của vài mã lớn.', draw: c => {
    const ew = SI.ser('index_ew'), cw = SI.ser('index_cw'); if (!cw || !Object.keys(cw).length) return miss('index_cw = null (chưa có vốn hóa/free-float thật nên không dựng chỉ số CW)'); if (!ew) return miss(needMsg(['index_ew']));
    const k = c.ctl.sector, [i0] = SI.view(), rb = a => { if (!a) return null; let j = i0; while (j < SI.N && !isNum(a[j])) j++; return a.map((v, t) => t >= j && isNum(v) ? v / a[j] * 100 : null); };
    return draw.line(c, {series: [{key: k + 'e', label: 'EW', color: '#2938A8', v: rb(ew[k])}, {key: k + 'c', label: 'CW', color: '#861C52', v: rb(cw[k])}].filter(s => s.v), h: 300}); }});
  add('rs', 'RS11', 'Độ phân tán relative return giữa các ngành', 'Độ lệch chuẩn (điểm %)', {how: 'Độ phân tán cao = thị trường phân hóa mạnh, lợi thế của việc chọn ngành lớn hơn.', draw: c => { const cn = D && D.market && D.market.concentration; if (!cn || !cn.dispersion_std) return miss('market.concentration.dispersion_std chưa có trong sector-intel'); return draw.line(c, {series: [{key: 'd', label: 'Độ lệch chuẩn', color: '#2938A8', v: cn.dispersion_std.map(x => isNum(x) ? x * 100 : x)}, {key: 'q', label: 'IQR', color: '#59C5C8', v: (cn.dispersion_iqr || []).map(x => isNum(x) ? x * 100 : x)}], h: 300, fmt: x => nf(x, 1)}); }});
  add('rs', 'RS12', 'Tín hiệu sức mạnh tương đối (thăm dò)', 'RS score kèm tín hiệu · bấm ▲ xem chi tiết', {controls: [sectorCtl], how: 'Tín hiệu thăm dò (exploratory): sự kiện RS do engine phát hiện, kèm lợi suất forward 1/4/13/26 tuần. Không phải khuyến nghị đầu tư.', draw: signalChart('rs', 'rs_score', {fixed: [0, 100]})});

  // ============ MONEY FLOW ============
  add('mf', 'MF01', 'Thị phần thanh khoản (100% stacked)', '% tổng GTGD · trung bình 4 tuần', {h: 340, how: SPECS.ov[3].how, draw: SPECS.ov[3].draw});
  add('mf', 'MF02', 'Thay đổi thị phần thanh khoản', 'Điểm % so với 4 tuần trước · xám = thiếu', {w: 'full', controls: [sortCtl], draw: heatOfMap('liq_share_chg', {pct: false, fmt: v => (v > 0 ? '+' : '') + nf(v, 2) + ' đ.%'}), how: 'Chênh lệch thị phần thanh khoản hiện tại so với 4 tuần trước: xanh = hút thêm dòng tiền, đỏ = bị rút.'});
  add('mf', 'MF03', 'Điểm dòng tiền (0–100)', 'Điểm dòng tiền tổng hợp', {draw: lineOfMap('mf_score', {fixed: [0, 100]}), how: 'mf_score: tổng hợp thị phần thanh khoản, thay đổi thị phần và GTGD tương đối, quy về 0–100 theo percentile.'});
  add('mf', 'MF04', 'Hạng dòng tiền', 'Hạng 1 = dòng tiền mạnh nhất', {h: 400, draw: bumpOfRank('mf_rank'), how: 'Hạng theo mf_score mỗi tuần.'});
  add('mf', 'MF05', 'GTGD tương đối so với trung bình', 'Lần so với TB (1 = trung bình)', {draw: lineOfMap('rel_trading_value', {fmt: v => nf(v, 2) + 'x', ref: [{y: 1, label: 'TB'}]}), how: 'GTGD tuần chia cho trung bình dài hạn của chính ngành.'});
  add('mf', 'MF06', 'Vòng quay thanh khoản theo ngành', '% vốn hóa · GTGD 4 tuần / vốn hóa', {draw: c => { const m = SI.ser('turnover'); if (!m) return miss(needMsg(['turnover'])); const s = seriesOf(SI.scaled(m, v => v * 100), SI.scope(false, 8)); if (!s.length) return miss('không có ngành nào có turnover'); return draw.line(c, {series: s, h: 300, fmt: v => nf(v, 1) + '%'}); }, how: 'GTGD khớp lệnh 4 tuần chia vốn hóa toàn bộ (không điều chỉnh free-float). Tuần nào thiếu vốn hóa thì để trống.'});
  add('mf', 'MF07', 'Thay đổi thị phần tại tuần chọn', 'Điểm % · rê chuột lên chart khác để đổi tuần', {hoverRedraw: true, h: 480, draw: barsOfMap('liq_share_chg', {fmt: v => (v > 0 ? '+' : '') + nf(v, 2) + ' đ.%'}), how: 'Bar phân kỳ thay đổi thị phần tại tuần đang rê chuột (mặc định tuần cuối).'});
  add('mf', 'MF08', 'Thị phần thanh khoản từng ngành (ô nhỏ)', '% tổng GTGD', {h: 420, draw: multOfMap('liq_share_4w', {fmt: v => nf(v > 1 ? v : v * 100, 1) + '%'}), how: 'Thị phần thanh khoản 4 tuần của từng ngành, thang riêng.'});
  add('mf', 'MF09', 'Bản đồ nhiệt điểm dòng tiền', 'Thang 0–100 · xám = thiếu', {w: 'full', controls: [sortCtl], draw: heatOfMap('mf_score', {scale: {mode: 'seq', lo: 0, hi: 100}, fmt: v => nf(v, 0)}), how: 'Điểm dòng tiền của từng ngành theo tuần.'});
  const fgn = (field, scale, fmt, lab) => c => { const f = SI.ser('foreign'); if (!f || !f[field]) return miss('foreign.' + field + ' chưa có trong sector-intel (chưa có nguồn khối ngoại theo mã)'); const m = scale ? SI.scaled(f[field], scale) : f[field]; const s = seriesOf(m, SI.scope(false, 8)); if (!s.length) return miss('không có ngành nào có dữ liệu khối ngoại'); return draw.line(c, {series: s, h: 300, zero: true, fmt}); };
  add('mf', 'MF10', 'Khối ngoại mua bán ròng 4 tuần', 'Tỷ đồng · lũy kế 4 tuần', {draw: fgn('net_value_4w', v => v / 1e9, v => nf(v, 0)), how: 'Khối ngoại mua trừ bán (giá trị) của các mã primary trong ngành, cộng dồn 4 tuần. Không đưa vào Money Flow Score theo thiết kế.'});
  add('mf', 'MF11', 'Khối ngoại ròng so với GTGD', '% GTGD ngành · 4 tuần', {draw: fgn('net_pct_of_value_4w', null, v => nf(v, 1) + '%'), how: 'Mua bán ròng khối ngoại chia tổng GTGD của ngành trong 4 tuần.'});
  add('mf', 'MF12', 'Giao dịch thỏa thuận theo ngành', 'Tỷ đồng · tổng 4 tuần', {draw: c => { const ng = SI.ser('negotiated'), m = ng && ng.value_4w; if (!m) return miss('series "negotiated" (GTGD thỏa thuận theo ngành) không có nguồn trong sector-intel'); const ser = seriesOf(m, SI.scope(false)).map(x => ({...x, v: x.v.map(v => isNum(v) ? v / 1e9 : null)})); if (!ser.length) return miss('không có ngành nào trong bộ lọc có GTGD thỏa thuận'); return draw.line(c, {series: ser, h: 300, fmt: v => nf(v, 0), endLabels: false}); }, how: 'Giá trị giao dịch thỏa thuận tổng 4 tuần theo ngành (tỷ đồng); dễ bị vài thương vụ lớn chi phối.'});
  add('mf', 'MF13', 'Money flow score với băng percentile', 'Điểm 0–100 · băng P25–P75', {controls: [sectorCtl], draw: bandOfMap('mf_score', {fixed: [0, 100]}), how: 'Điểm dòng tiền của ngành chọn so với băng P25–P75 các ngành.'});
  add('mf', 'MF14', 'Tín hiệu dòng tiền (thăm dò)', 'Money flow score kèm tín hiệu', {controls: [sectorCtl], draw: signalChart('mf', 'mf_score', {fixed: [0, 100]}), how: 'Tín hiệu thăm dò dựa trên dòng tiền; không phải khuyến nghị.'});

  // ============ SECTOR ROTATION ============
  add('rot', 'ROT01', 'Timeline trạng thái luân chuyển: thô và xác nhận', '4 trạng thái theo tuần · xác nhận trễ 2 tuần; quadrant chỉ dựa RelRet 13W, không đồng nghĩa top RS', {w: 'full', controls: [rotCtl], draw: SPECS.ov[4].draw, how: SPECS.ov[4].how});
  const stateCount = () => { const m = SI.ser('rot_state'); if (!m) return null; const keys = SI.scope(true), out = {L: [], I: [], W: [], G: []}; for (let t = 0; t < SI.N; t++) Object.keys(out).forEach(s => { out[s][t] = keys.filter(k => m[k] && m[k][t] === s).length; }); return out; };
  add('rot', 'ROT02', 'Số ngành theo từng trạng thái', '% số ngành · 100% stacked', {h: 320, draw: c => { const sc = stateCount(); if (!sc) return miss(needMsg(['rot_state'])); return draw.area100(c, {series: Object.keys(sc).map(s => ({key: s, label: SI.STATE_NAMES[s], color: SI.STATE_COLORS[s], v: sc[s]})), h: 320}); }, how: 'Phân bổ số ngành theo 4 trạng thái mỗi tuần: nhiều ngành Leading = thị trường rộng, nhiều Lagging = thị trường yếu.'});
  add('rot', 'ROT03', 'Thời gian ở trạng thái hiện tại', 'Số tuần liên tiếp', {draw: lineOfMap('state_dur', {fmt: v => nf(v, 0)}), how: 'Số tuần ngành đã ở nguyên một trạng thái; chuyển trạng thái đưa về 1.'});
  add('rot', 'ROT04', 'Số ngành mới vào trạng thái Leading', 'Số ngành/tuần', {h: 300, draw: c => { const m = SI.ser('rot_state'); if (!m) return miss(needMsg(['rot_state'])); const keys = SI.scope(true), v = Array.from({length: SI.N}, (_, t) => t ? keys.filter(k => m[k] && m[k][t] === 'L' && m[k][t - 1] && m[k][t - 1] !== 'L').length : null); return draw.line(c, {series: [{key: 'n', label: 'Ngành vào Leading', color: '#2E9E5B', v}], h: 300, fmt: x => nf(x, 0), zero: true}); }, how: 'Đếm ngành chuyển từ trạng thái khác sang Leading ở tuần đó: luân chuyển dòng tiền sang nhóm mới.'});
  add('rot', 'ROT05', 'Điểm sức mạnh tương đối từng ngành (ô nhỏ)', 'Điểm 0–100', {h: 420, draw: multOfMap('rs_score', {fixed: [0, 100], fmt: v => nf(v, 0)}), how: 'RS score từng ngành, thang 0–100.'});
  add('rot', 'ROT06', 'Bản đồ nhiệt điểm sức mạnh tương đối theo ngành', 'Điểm 0–100', {w: 'full', controls: [sortCtl], draw: heatOfMap('rs_score', {scale: {mode: 'seq', lo: 0, hi: 100}, fmt: v => nf(v, 0)}), how: 'Heatmap RS score của mọi ngành, giữ thứ tự hàng.'});
  add('rot', 'ROT07', 'RS score ngành tại tuần chọn', 'Điểm 0–100 (trừ 50) · rê chuột đổi tuần', {hoverRedraw: true, h: 480, draw: barsOfMap('rs_score', {shift: 50, fmt: v => (v > 0 ? '+' : '') + nf(v, 0)}), how: 'Bar phân kỳ quanh mốc 50 của RS score tại tuần đang rê chuột.'});
  add('rot', 'ROT08', 'Tín hiệu luân chuyển (thăm dò)', 'RS score kèm tín hiệu chuyển trạng thái', {controls: [sectorCtl], draw: signalChart('rot', 'rs_score', {fixed: [0, 100]}), how: 'Tín hiệu thăm dò về chuyển trạng thái; không phải khuyến nghị.'});
  add('rot', 'ROT09', 'Relative return 4 tuần sau khi vào trạng thái', 'TB điểm % so với benchmark', {h: 260, how: 'Event study tính từ rot_state và chỉ số ngành: trung bình relative return 4 tuần kế tiếp tính từ tuần ngành chuyển sang mỗi trạng thái, trên toàn bộ lịch sử trong bộ lọc. Không loại chi phí giao dịch.',
    draw: c => { const m = SI.ser('rot_state'), idx = SI.indexMap(); if (!m || !idx) return miss(needMsg(['rot_state', 'index_ew'])); const b = SI.bench(), keys = SI.scope(true), acc = {L: [], I: [], W: [], G: []};
      keys.forEach(k => { for (let t = 1; t < SI.N - 4; t++) { const s = m[k] && m[k][t]; if (!s || s === m[k][t - 1] || !idx[k]) continue; const a0 = idx[k][t], a1 = idx[k][t + 4]; if (!isNum(a0) || !isNum(a1) || !(a0 > 0)) continue; let r = (a1 / a0 - 1) * 100; if (b) { if (!isNum(b[t]) || !isNum(b[t + 4])) continue; r -= (b[t + 4] / b[t] - 1) * 100; } acc[s].push(r); } });
      const items = Object.keys(acc).filter(s => acc[s].length).map(s => ({label: SI.STATE_NAMES[s], color: SI.STATE_COLORS[s], value: acc[s].reduce((x, y) => x + y, 0) / acc[s].length, n: acc[s].length})); if (!items.length) return miss('chưa đủ lượt chuyển trạng thái để tính'); return draw.hbars(c, {items, fmt: v => pf(v)}); }});

  // ============ MARKET BREADTH ============
  add('br', 'BR01', 'Điểm độ rộng (0–100)', 'Điểm độ rộng từng ngành · tuần', {draw: lineOfMap('br_score', {fixed: [0, 100]}), how: 'br_score: tổng hợp % mã trên MA10/MA40 và % mã vượt benchmark 13 tuần, quy về 0–100.'});
  add('br', 'BR02', 'Hạng độ rộng', 'Hạng 1 = độ rộng tốt nhất', {h: 400, draw: bumpOfRank('br_rank'), how: 'Hạng theo br_score mỗi tuần.'});
  add('br', 'BR03', '% mã trên MA10', '% số mã của ngành', {draw: lineOfMap('pct_above_ma10', {pct: true, fixed: [0, 100], fmt: v => nf(v, 0) + '%'}), how: 'Tỷ lệ mã trong rổ ngành có giá đóng cửa tuần trên đường trung bình 10 tuần.'});
  add('br', 'BR04', '% mã trên MA40', '% số mã của ngành', {draw: lineOfMap('pct_above_ma40', {pct: true, fixed: [0, 100], fmt: v => nf(v, 0) + '%'}), how: 'Tỷ lệ mã trên đường trung bình 40 tuần (xu hướng dài).'});
  add('br', 'BR05', '% mã vượt benchmark 13 tuần', '% số mã của ngành', {draw: lineOfMap('pct_out_13', {pct: true, fixed: [0, 100], fmt: v => nf(v, 0) + '%'}), how: 'Tỷ lệ mã có lợi suất 13 tuần cao hơn benchmark.'});
  add('br', 'BR06', 'Độ rộng thị trường và VN-Index', '% số ngành trên MA10W / MA40W · VN-Index trục phải', {h: 340, draw: breadthMkt, how: SPECS.ov[5].how});
  add('br', 'BR07', 'Bản đồ nhiệt % mã trên MA40', 'Thang 0–100 · xám = thiếu', {w: 'full', controls: [sortCtl], draw: heatOfMap('pct_above_ma40', {pct: true, scale: {mode: 'seq', lo: 0, hi: 100}, fmt: v => nf(v, 0) + '%'}), how: 'Độ rộng xu hướng dài của mọi ngành.'});
  add('br', 'BR08', 'Bản đồ nhiệt điểm độ rộng', 'Thang 0–100 · xám = thiếu', {w: 'full', controls: [sortCtl], draw: heatOfMap('br_score', {scale: {mode: 'seq', lo: 0, hi: 100}, fmt: v => nf(v, 0)}), how: 'br_score mọi ngành theo tuần.'});
  add('br', 'BR09', 'Điểm sức mạnh thị trường tổng hợp', 'Điểm 0–100 (tổng hợp RS, dòng tiền, độ rộng)', {draw: lineOfMap('ms_score', {fixed: [0, 100]}), how: 'ms_score: điểm tổng hợp từ rs_score, mf_score và br_score với trọng số trong METHODOLOGY.'});
  add('br', 'BR10', 'Hạng market strength', 'Hạng 1 = mạnh nhất', {h: 400, draw: bumpOfRank('ms_rank'), how: 'Hạng theo ms_score mỗi tuần.'});
  add('br', 'BR11', '% mã trên MA40 từng ngành (ô nhỏ)', '% số mã', {h: 420, draw: multOfMap('pct_above_ma40', {pct: true, fixed: [0, 100], fmt: v => nf(v, 0) + '%'}), how: 'Độ rộng xu hướng dài từng ngành.'});
  add('br', 'BR12', '% mã trên MA40 tại tuần chọn (so với 50%)', 'Điểm % so với 50% · rê chuột đổi tuần', {hoverRedraw: true, h: 480, draw: barsOfMap('pct_above_ma40', {pct: true, shift: 50, fmt: v => (v > 0 ? '+' : '') + nf(v, 0) + ' đ.%'}), how: 'Bar phân kỳ quanh mốc 50%: xanh = đa số mã trên MA40.'});

  // ============ FUNDAMENTAL & VALUATION ============
  const val = name => D && D.valuation && D.valuation[name];
  const valLine = (name, o = {}) => c => { const m = val(name); if (!m) return miss('valuation.' + name + ' chưa có trong sector-intel (thiếu P/E, P/B ngày theo rổ mã)'); const s = seriesOf(m, SI.scope(false, 8)); if (!s.length) return miss('không có ngành nào có valuation.' + name); return draw.line(c, {series: s, h: 300, fmt: o.fmt || (v => nf(v, 1)), zero: false}); };
  const valHeat = name => c => { const m = val(name); if (!m) return miss('valuation.' + name + ' chưa có trong sector-intel'); const mm = SI.pct100Of(m); return draw.heat(c, {rows: rowsOf(mm, sortKeys(SI.scope(true), c.ctl.sort || 'now')), scale: {mode: 'seq', lo: 0, hi: 100}, fmt: v => 'P' + nf(v, 0)}); };
  const valBand = name => c => { const m = val(name); if (!m) return miss('valuation.' + name + ' chưa có trong sector-intel'); const k = c.ctl.sector, a = m[k]; if (!a) return miss('ngành đã chọn chưa có valuation.' + name); const vs = a.filter(isNum); if (vs.length < 20) return miss('lịch sử ngành quá ngắn để dựng băng percentile'); const p10 = pctile(vs, .1), p90 = pctile(vs, .9), p50 = pctile(vs, .5), flat = x => new Array(SI.N).fill(x);
    return draw.line(c, {series: seriesOf(m, [k]), band: {lo: flat(p10), hi: flat(p90), mid: flat(p50), color: '#59C5C8'}, h: 300, unitLabel: 'Băng = P10–P90, nét đứt = trung vị của toàn bộ lịch sử có dữ liệu'}); };
  add('fv', 'FV01', 'P/E theo ngành', 'Lần · P/E điều hòa EW theo rổ mã, chưa PIT', {draw: valLine('pe'), how: 'P/E điều hòa EW của rổ mã ngành (chỉ mã P/E>0, từ dữ liệu P/E ngày của từng mã), giá trị cuối tuần; chưa PIT (P/E vendor, free-float hiện tại) nên có thể lệch P/E tổng hợp theo vốn hóa ở tab Định giá của ngành. Cách gộp ghi trong METHODOLOGY.'});
  add('fv', 'FV02', 'P/B theo ngành', 'Lần', {draw: valLine('pb'), how: 'P/B rổ mã ngành, cuối tuần.'});
  add('fv', 'FV03', 'Bản đồ nhiệt phân vị P/E', 'Percentile lịch sử 0–100', {w: 'full', controls: [sortCtl], draw: valHeat('pct_pe'), how: 'Vị trí P/E điều hòa EW hiện tại trong 260 tuần gần nhất (gồm tuần hiện tại, tối thiểu 104 quan sát) của chính ngành: gần 100 = đắt nhất, gần 0 = rẻ nhất. Chưa PIT; có thể lệch percentile ở tab Định giá.'});
  add('fv', 'FV04', 'Bản đồ nhiệt phân vị P/B', 'Percentile lịch sử 0–100', {w: 'full', controls: [sortCtl], draw: valHeat('pct_pb'), how: 'Tương tự FV03 cho P/B.'});
  add('fv', 'FV05', 'P/E với băng percentile lịch sử', 'Lần · băng P10–P90', {controls: [sectorCtl], draw: valBand('pe'), how: 'P/E của ngành chọn so với băng P10–P90 và trung vị của chính lịch sử có dữ liệu.'});
  add('fv', 'FV06', 'P/B với băng percentile lịch sử', 'Lần · băng P10–P90', {controls: [sectorCtl], draw: valBand('pb'), how: 'P/B của ngành chọn so với băng P10–P90 và trung vị lịch sử.'});
  add('fv', 'FV07', 'P/E so với trung vị các ngành', 'Lần so với trung vị (1 = bằng trung vị)', {draw: c => { const m = val('pe'); if (!m) return miss('valuation.pe chưa có trong sector-intel'); const pool = SI.pool().filter(k => m[k]), med = Array.from({length: SI.N}, (_, t) => pctile(pool.map(k => m[k][t]), .5)); const rel = {}; pool.forEach(k => { rel[k] = m[k].map((v, t) => isNum(v) && isNum(med[t]) && med[t] > 0 ? v / med[t] : null); }); return draw.line(c, {series: seriesOf(rel, SI.scope(false, 8).filter(k => rel[k])), h: 300, ref: [{y: 1, label: 'Trung vị'}], fmt: v => nf(v, 2) + 'x'}); }, how: 'P/E ngành chia cho trung vị P/E các ngành trong bộ lọc cùng tuần.'});
  add('fv', 'FV08', 'P/E từng ngành (ô nhỏ)', 'Lần', {h: 420, draw: c => { const m = val('pe'); if (!m) return miss('valuation.pe chưa có trong sector-intel'); return draw.multiples(c, {items: seriesOf(m, SI.scope(true).slice(0, 12)), fmt: v => nf(v, 1) + 'x'}); }, how: 'P/E từng ngành, thang riêng.'});
  add('fv', 'FV09', 'P/B từng ngành (ô nhỏ)', 'Lần', {h: 420, draw: c => { const m = val('pb'); if (!m) return miss('valuation.pb chưa có trong sector-intel'); return draw.multiples(c, {items: seriesOf(m, SI.scope(true).slice(0, 12)), fmt: v => nf(v, 2) + 'x'}); }, how: 'P/B từng ngành, thang riêng.'});
  add('fv', 'FV10', 'Percentile P/E tại tuần chọn (so với 50)', 'Điểm so với 50 · rê chuột đổi tuần', {hoverRedraw: true, h: 480, draw: c => { const m = val('pct_pe'); if (!m) return miss('valuation.pct_pe chưa có trong sector-intel'); const mm = SI.pct100Of(m); return draw.barsAt(c, {rows: rowsOf(mm, SI.scope(true)).map(r => ({...r, v: r.v.map(v => isNum(v) ? v - 50 : v)})), fmt: v => (v > 0 ? '+' : '') + nf(v, 0)}); }, how: 'Bar phân kỳ: dương = P/E đắt hơn trung bình lịch sử của ngành (percentile chưa PIT, xem FV03).'});
  const fund = (names, scale, fmt) => c => {
    const f = D && D.fundamentals; if (!f) return miss('fundamentals = null: chưa có BCTC quý theo ngành trong sector-intel');
    const key = names.find(a => f[a]); if (!key) return miss('fundamentals chưa có chỉ tiêu ' + names[0]);
    const m = scale ? SI.scaled(f[key], scale) : f[key], s = seriesOf(m, SI.scope(false, 8)).filter(x => Array.isArray(x.v)); if (!s.length) return miss('không có ngành nào có fundamentals.' + key);
    return draw.line(c, {series: s, h: 300, fmt});
  };
  add('fv', 'FV11', 'Tăng trưởng doanh thu quý YoY', '% so với cùng kỳ · tổng hợp rổ mã (có độ trễ công bố 60 ngày)', {draw: fund(['rev_yoy'], v => v * 100, v => nf(v, 0) + '%'), how: 'Tăng trưởng doanh thu quý so với cùng kỳ, tổng hợp theo ngành từ BCTC quý các mã có dữ liệu. Ngày công bố giả định = cuối quý + 60 ngày (không có ngày công bố thực).'});
  add('fv', 'FV12', 'Tăng trưởng LNST quý YoY', '% so với cùng kỳ (chỉ khi cơ sở dương)', {draw: fund(['ni_yoy'], v => v * 100, v => nf(v, 0) + '%'), how: 'Tăng trưởng lợi nhuận sau thuế quý so với cùng kỳ, chỉ tính khi kỳ gốc dương; giá trị cực đoan có thể xuất hiện khi nền thấp.'});
  add('fv', 'FV13', 'Thay đổi biên lợi nhuận gộp YoY', 'Điểm % so với cùng kỳ', {draw: fund(['gm_chg_pp'], null, v => nf(v, 1) + ' đ.%'), how: 'Biên gộp quý trừ biên gộp cùng kỳ năm trước, tổng hợp theo ngành.'});
  add('fv', 'FV14', 'Điểm cơ bản (0–100)', 'Percentile cross-section của tăng trưởng doanh thu, LNST và thay đổi biên', {draw: fund(['score'], null, v => nf(v, 0)), fixed: [0, 100], how: 'Điểm cơ bản (tăng trưởng, quý) = trung bình percentile của tăng trưởng doanh thu YoY, tăng trưởng LNST YoY và thay đổi biên gộp giữa các ngành; không gộp vào RS/MF/Breadth.'});
  add('fv', 'FV15', 'ROE và đòn bẩy tài chính theo ngành', 'Lần / %', {draw: c => { const F = D && D.fundamentals_extra; if (!F || !F.roe_pct) return miss('fundamentals_extra (ROE, nợ/vốn chủ) chưa có trong sector-intel'); const keys = SI.scope(false, 6).filter(k => F.roe_pct[k]), un = F.unavailable_by_sector || {}; if (!keys.length) { const r = SI.scope(false).map(k => un[k]).find(Boolean); return miss(r || 'không có ngành nào trong bộ lọc có ROE'); }
      const roe = seriesOf(F.roe_pct, keys), de = seriesOf(F.debt_to_equity, keys).map(x => ({...x, dash: '5 3'}));
      return draw.line(c, {series: roe, h: 300, fmt: v => nf(v, 1) + '%', endLabels: false, y2: de.length ? {series: de, fmt: v => nf(v, 2), label: 'D/E (lần)'} : null}); }, how: 'ROE (%, nét liền, trục trái) và nợ/vốn chủ (lần, nét đứt, trục phải) theo ngành, chỉ gồm mã thuộc ngành chính có BCTC quý. Giả định công bố = cuối quý + 60 ngày. Ngân hàng, chứng khoán, bảo hiểm và một số ngành chưa có BCTC không tính được.'});

  // ============ BACKTEST ============
  // Dữ liệu backtest là thống kê theo kỳ nắm giữ (không phải chuỗi tuần): vẽ cột nhóm theo kỳ / năm / loại tín hiệu.
  const bt = () => D && D.backtest;
  const btMiss = () => { const b = bt(); if (!b) return 'backtest chưa có trong sector-intel'; if (b.unavailable) return 'backtest không khả dụng: ' + (b.reason || 'engine chưa đủ dữ liệu'); return null; };
  const HZ = ['1', '4', '13', '26'], HZL = HZ.map(h => h + 'W'), SCORES = [['rs_score', 'Điểm RS', '#2938A8'], ['ms_score', 'Điểm tổng hợp (MS)', '#59C5C8']];
  const byScore = (sc, h, part = 'full') => { const b = bt(); return b && b.by_score && b.by_score[sc] && b.by_score[sc][h] && b.by_score[sc][h][part] || null; };
  const colsByHorizon = (field, scale, fmt, parts) => c => {
    const m = btMiss(); if (m) return miss(m);
    const series = (parts || SCORES.map(x => ({sc: x[0], label: x[1], color: x[2], part: 'full'}))).map(x => ({label: x.label, color: x.color, v: HZ.map(h => { const r = byScore(x.sc, h, x.part); return r && isNum(r[field]) ? r[field] * scale : null; })}));
    if (!series.some(x => x.v.some(isNum))) return miss('backtest.by_score chưa có trường ' + field);
    return draw.cols(c, {cats: HZL, series, fmt});
  };
  const scoreCtl = {id: 'score', label: 'Điểm', opts: () => SCORES.map(x => [x[0], x[1]]), def: () => 'rs_score'};
  const BTNOTE = ' Kết quả backtest chỉ mang tính nghiên cứu: tín hiệu chốt cuối tuần t, vào lệnh cuối tuần t+1, lợi suất tương đối so với VN-Index; chi phí một chiều ' + (D && D.backtest && D.backtest.params && D.backtest.params.round_trip_cost_one_leg != null ? nf(D.backtest.params.round_trip_cost_one_leg * 100, 1) + '%' : 'theo METHODOLOGY') + '.';
  add('bt', 'BT01', 'Hệ số tương quan hạng (IC) trung bình theo kỳ nắm giữ', 'Hệ số tương quan hạng (điểm tuần t với lợi suất tương đối forward)', {how: 'Tương quan hạng giữa điểm ngành cuối tuần t và relative return các tuần kế tiếp, lấy trung bình theo thời gian. Gần 0 nghĩa là điểm chưa chứng minh được sức dự báo.' + BTNOTE, draw: colsByHorizon('ic_mean', 1, v => nf(v, 3))});
  add('bt', 'BT02', 'IC-IR (độ ổn định của IC)', 'IC trung bình / độ lệch chuẩn IC', {how: 'IC-IR cao hơn nghĩa là IC ổn định qua các tuần.' + BTNOTE, draw: colsByHorizon('ic_ir', 1, v => nf(v, 2))});
  add('bt', 'BT03', 'Chênh lệch nhóm mạnh − nhóm yếu: gộp và ròng chi phí', '% mỗi kỳ · quartile trên trừ quartile dưới', {controls: [scoreCtl], how: 'Chênh lệch lợi suất tương đối trung bình giữa quartile điểm cao nhất và thấp nhất, trước và sau chi phí giao dịch.' + BTNOTE,
    draw: c => { const m = btMiss(); if (m) return miss(m); const g = HZ.map(h => byScore(c.ctl.score, h)); if (!g.some(x => x)) return miss('backtest.by_score chưa có ' + c.ctl.score); return draw.cols(c, {cats: HZL, series: [{label: 'Gộp', color: '#2938A8', v: g.map(x => x && isNum(x.spread_gross_mean) ? x.spread_gross_mean * 100 : null)}, {label: 'Ròng chi phí', color: '#861C52', v: g.map(x => x && isNum(x.spread_net_mean) ? x.spread_net_mean * 100 : null)}], fmt: v => nf(v, 2) + '%'}); }});
  add('bt', 'BT04', 'Lợi suất tương đối TB của quartile cao nhất', '% mỗi kỳ so với VN-Index', {how: 'Relative return trung bình của nhóm ngành quartile điểm cao nhất ở mỗi kỳ nắm giữ.' + BTNOTE, draw: colsByHorizon('top_quartile_mean', 100, v => nf(v, 2) + '%')});
  add('bt', 'BT05', 'Tỷ lệ thắng của nhóm quartile cao nhất', '% tuần vượt benchmark', {how: 'Tỷ lệ quan sát mà nhóm quartile cao nhất vượt VN-Index.' + BTNOTE, draw: colsByHorizon('hit_rate', 100, v => nf(v, 0) + '%')});
  add('bt', 'BT06', 'IC trong mẫu và ngoài mẫu', 'Hệ số tương quan hạng · chia mốc ' + (D && D.backtest && D.backtest.split_week || ''), {controls: [scoreCtl], how: 'Tách mẫu theo thời gian (hold-out): trong mẫu trước mốc chia, ngoài mẫu sau mốc chia. Tham số không được tối ưu trên mẫu.' + BTNOTE,
    draw: c => { const m = btMiss(); if (m) return miss(m); return draw.cols(c, {cats: HZL, series: [['in_sample', 'Trong mẫu', '#6171C5'], ['out_of_sample', 'Ngoài mẫu', '#59C5C8']].map(([p, l, col]) => ({label: l, color: col, v: HZ.map(h => { const r = byScore(c.ctl.score, h, p); return r && isNum(r.ic_mean) ? r.ic_mean : null; })})), fmt: v => nf(v, 3)}); }});
  add('bt', 'BT07', 'Chênh lệch ròng chi phí trong mẫu và ngoài mẫu', '% mỗi kỳ', {controls: [scoreCtl], how: 'Chênh lệch quartile trên − dưới sau chi phí, trong mẫu và ngoài mẫu.' + BTNOTE,
    draw: c => { const m = btMiss(); if (m) return miss(m); return draw.cols(c, {cats: HZL, series: [['in_sample', 'Trong mẫu', '#6171C5'], ['out_of_sample', 'Ngoài mẫu', '#59C5C8']].map(([p, l, col]) => ({label: l, color: col, v: HZ.map(h => { const r = byScore(c.ctl.score, h, p); return r && isNum(r.spread_net_mean) ? r.spread_net_mean * 100 : null; })})), fmt: v => nf(v, 2) + '%'}); }});
  add('bt', 'BT08', 'Turnover của nhóm quartile cao nhất', '% danh mục đổi mỗi tuần', {how: 'Tỷ lệ ngành trong nhóm quartile cao nhất bị thay mỗi tuần: càng cao chi phí giao dịch càng lớn.' + BTNOTE, draw: colsByHorizon('mean_weekly_top_turnover', 100, v => nf(v, 0) + '%')});
  const wf = (field, scale, fmt) => c => { const b = bt(), m = btMiss(); if (m) return miss(m); const w = b.walk_forward_by_year_h4; if (!w) return miss('backtest.walk_forward_by_year_h4 chưa có trong sector-intel'); const yrs = Object.keys(w).sort();
    return draw.cols(c, {cats: yrs, series: SCORES.map(x => ({label: x[1], color: x[2], v: yrs.map(y => { const r = w[y] && w[y][x[0]]; return r && isNum(r[field]) ? r[field] * scale : null; })})), fmt}); };
  add('bt', 'BT09', 'Kiểm định theo năm: IC (kỳ 4 tuần)', 'Hệ số tương quan hạng', {how: 'IC tính riêng từng năm kalender, kỳ nắm giữ 4 tuần: xem sức dự báo có ổn định hay chỉ đến từ vài năm.' + BTNOTE, draw: wf('ic_mean', 1, v => nf(v, 3))});
  add('bt', 'BT10', 'Kiểm định theo năm: chênh lệch ròng (kỳ 4 tuần)', '% mỗi kỳ', {how: 'Chênh lệch quartile trên − dưới sau chi phí theo từng năm, kỳ 4 tuần.' + BTNOTE, draw: wf('spread_net_mean', 100, v => nf(v, 2) + '%')});
  const ev = (field, scale, fmt) => c => { const b = bt(), m = btMiss(); if (m) return miss(m); const e = b.event_study; if (!e) return miss('backtest.event_study chưa có trong sector-intel'); const h = c.ctl.h;
    const items = Object.keys(e).map(t => { const r = e[t] && e[t][h]; return r && isNum(r[field]) ? {label: sigLabel(t) + ' (n=' + r.n + ')', value: r[field] * scale, n: r.n, color: r[field] * scale >= (field === 'hit_rate' ? 50 : 0) ? '#2938A8' : '#D64545'} : null; }).filter(Boolean).sort((a, z) => z.value - a.value);
    return items.length ? draw.hbars(c, {items, fmt}) : miss('event_study chưa có kỳ ' + h + 'W'); };
  const hCtl = {id: 'h', label: 'Kỳ', opts: () => HZ.map(h => [h, h + 'W']), def: () => '4'};
  add('bt', 'BT11', 'Event study: lợi suất TB sau tín hiệu', '% relative return forward trung bình · theo loại tín hiệu (thăm dò)', {h: 460, controls: [hCtl], how: 'Trung bình relative return forward (so VN-Index) sau mỗi loại tín hiệu, lấy từ backtest.event_study. Các tín hiệu chồng lấn nhau nên n hiệu dụng thấp hơn; không phải khuyến nghị.' + BTNOTE, draw: ev('mean', 100, v => pf(v, 2))});
  add('bt', 'BT12', 'Event study: tỷ lệ thắng theo loại tín hiệu', '% tín hiệu có relative return forward > 0', {h: 460, controls: [hCtl], how: 'Tỷ lệ tín hiệu vượt benchmark. Cột xanh khi > 50%.' + BTNOTE, draw: ev('hit_rate', 100, v => nf(v, 0) + '%')});
  add('bt', 'BT13', 'Event study: trung vị theo loại tín hiệu', '% relative return forward · trung vị (ít nhạy với giá trị cực đoan)', {h: 460, controls: [hCtl], how: 'Trung vị relative return forward của từng loại tín hiệu.' + BTNOTE, draw: ev('median', 100, v => pf(v, 2))});
  add('bt', 'BT14', 'Số tín hiệu phát ra theo tuần', 'Số tín hiệu/tuần (thăm dò)', {h: 280, how: 'Đếm tín hiệu trong signals theo tuần phát. Chỉ để kiểm tra tần suất, không nói gì về hiệu quả.', draw: c => { const sg = (D && D.signals) || []; if (!sg.length) return miss('signals rỗng trong sector-intel'); const v = new Array(SI.N).fill(0); sg.forEach(x => { const i = weekIdx(x.week); if (i >= 0) v[i]++; }); return draw.line(c, {series: [{key: 'n', label: 'Số tín hiệu', color: '#2938A8', v}], h: 280, fmt: x => nf(x, 0), zero: true}); }});
  add('bt', 'BT15', 'Tín hiệu thăm dò theo ngành', 'Chỉ số ngành base 100 kèm tín hiệu · bấm ▲ xem chi tiết', {controls: [sectorCtl], how: 'Mọi loại tín hiệu của ngành chọn trên đường chỉ số ngành (base 100 tại đầu khoảng xem). Bấm ▲ xem điều kiện, giá trị các điểm số và lợi suất forward.', draw: c => { const sigs = (D && D.signals) || []; if (!sigs.length) return miss('signals rỗng trong sector-intel'); const k = c.ctl.sector, s = base100([k], false); if (!s || !s.length) return miss('ngành chưa có chỉ số (index_ew)'); const markers = sigs.filter(x => x.sector === k).map(x => ({i: weekIdx(x.week), id: x.id, title: sigLabel(x.type), color: '#1D2678'})).filter(x => x.i >= 0); return draw.line(c, {series: s, markers, h: 320, unitLabel: markers.length ? '▲ ' + markers.length + ' tín hiệu thăm dò' : 'Ngành chưa có tín hiệu'}); }});


  // ---- Backtest theo tuần: backtest.weekly_series.by_score.rs_score (trục riêng weekly_series.weeks) thay cột tĩnh bằng line chuỗi thời gian ----
  const WS = () => { const b = bt(), w = b && b.weekly_series; return w && Array.isArray(w.weeks) && w.by_score && w.by_score.rs_score ? w : null; };
  const wsAlign = arr => { const w = WS(); if (!w || !Array.isArray(arr)) return null; const m = new Map(w.weeks.map((x, i) => [typeof x === 'string' ? x : x && x.id, i])); return SI.weeks.map(x => { const i = m.get(x); return i != null && isNum(arr[i]) ? arr[i] : null; }); };
  const BTP = {q1: ['Q1 (điểm cao nhất)', '#2938A8'], q2: ['Q2', '#59C5C8'], q3: ['Q3', '#D6893B'], q4: ['Q4 (điểm thấp nhất)', '#861C52']};
  const wsDef = (id, o) => { const sp = SPECS.bt.find(x => x.id === id); if (!sp || !WS()) return; const old = sp.draw;
    Object.assign(sp, {title: o.title, unit: o.unit, how: o.how + BTNOTE + ' Trục thời gian: các tuần thực hiện (từ ' + WS().weeks[0] + '), tín hiệu chốt sớm hơn 2 tuần.', controls: undefined});
    sp.draw = c => { const w = WS(); if (!w) return old(c); const rs = w.by_score.rs_score;
      const series = o.f.map(([k, lab, col, dash]) => { const raw = k.indexOf('.') > 0 ? (rs[k.split('.')[0]] || {})[k.split('.')[1]] : rs[k], v = wsAlign(raw); return v && v.some(isNum) ? {key: 'ws' + k, label: lab, color: col, dash, v: v.map(x => isNum(x) ? x * (o.scale || 1) : null)} : null; }).filter(Boolean);
      if (!series.length) return miss('backtest.weekly_series chưa có ' + o.f.map(x => x[0]).join(', '));
      return draw.line(c, {series, h: 300, fmt: o.fmt, zero: o.zero !== false, ref: o.ref, endLabels: false}); }; };
  const P2 = v => nf(v, 1) + '%';
  wsDef('BT01', {title: 'Lợi suất tương đối lũy kế theo quartile điểm RS', unit: '% lũy kế so với VN-Index · xấp xỉ nhân gộp', scale: 100, fmt: P2, f: ['q1', 'q2', 'q3', 'q4'].map(q => ['quartile_cum_excess.' + q, BTP[q][0], BTP[q][1]]), how: 'Lợi suất tương đối lũy kế của từng quartile ngành xếp theo điểm RS (Q1 là nhóm điểm cao nhất). Lũy kế là xấp xỉ nhân gộp.'});
  wsDef('BT02', {title: 'Chênh lệch Q1 − Q4 lũy kế: gộp và ròng chi phí', unit: '% lũy kế', scale: 100, fmt: P2, f: [['spread_cum_gross', 'Gộp', '#2938A8'], ['spread_cum_net', 'Ròng chi phí', '#861C52']], how: 'Chênh lệch lợi suất lũy kế giữa quartile cao nhất và thấp nhất. Chi phí = 2 × 40bps × (turnover top + bottom), nên spread ròng thấp hơn nhiều so với gộp và khác công thức khứ hồi theo chu kỳ giữ của backtest.by_score.'});
  wsDef('BT03', {title: 'Tỷ lệ thắng cuốn chiếu của quartile cao nhất', unit: '% tuần vượt benchmark · cửa sổ 26W và 52W', scale: 100, fmt: v => nf(v, 0) + '%', zero: false, ref: [{y: 50, label: '50%'}], f: [['win_rate_roll_26', '26 tuần', '#2938A8'], ['win_rate_roll_52', '52 tuần', '#59C5C8']], how: 'Tỷ lệ tuần quartile cao nhất vượt VN-Index trong cửa sổ trượt 26 và 52 tuần.'});
  wsDef('BT04', {title: 'IC cuốn chiếu 26W và 52W', unit: 'Hệ số tương quan hạng', fmt: v => nf(v, 3), f: [['ic_roll_26', '26 tuần', '#2938A8'], ['ic_roll_52', '52 tuần', '#59C5C8']], how: 'Trung bình IC Spearman theo cửa sổ trượt: nếu thường xuyên quanh 0 thì điểm chưa có sức dự báo ổn định.'});
  wsDef('BT05', {title: 'IC-IR cuốn chiếu 26W', unit: 'IC trung bình / độ lệch chuẩn IC', fmt: v => nf(v, 2), f: [['ic_ir_roll_26', 'IC-IR 26 tuần', '#2938A8']], how: 'Độ ổn định của IC trong cửa sổ trượt 26 tuần.'});
  wsDef('BT06', {title: 'Information ratio của spread (cuốn chiếu 26W, quy năm)', unit: 'Lần', fmt: v => nf(v, 2), f: [['spread_ir_roll_26_ann', 'IR spread 26 tuần', '#2938A8']], how: 'Spread tuần Q1 − Q4 chia độ lệch chuẩn trong cửa sổ 26 tuần, quy năm.'});
  wsDef('BT07', {title: 'Drawdown của chênh lệch Q1 − Q4', unit: '% từ đỉnh lũy kế', scale: 100, fmt: P2, f: [['drawdown_gross', 'Gộp', '#2938A8'], ['drawdown_net', 'Ròng chi phí', '#861C52']], how: 'Mức sụt giảm của đường spread lũy kế so với đỉnh trước đó.'});
  wsDef('BT08', {title: 'Turnover nhóm cao nhất và thấp nhất', unit: '% danh mục đổi mỗi tuần', scale: 100, fmt: v => nf(v, 0) + '%', zero: false, f: [['turnover_top', 'Quartile cao nhất', '#2938A8'], ['turnover_bottom', 'Quartile thấp nhất', '#861C52']], how: 'Tỷ lệ ngành bị thay trong mỗi nhóm mỗi tuần; chi phí giao dịch tỷ lệ với turnover.'});
  wsDef('BT09', {title: 'Chi phí giao dịch lũy kế (drag)', unit: '% lũy kế', scale: 100, fmt: P2, f: [['cost_cum_drag', 'Chi phí lũy kế', '#861C52']], how: 'Tổng chi phí giao dịch ước tính cộng dồn (2 × 40bps × turnover top + bottom mỗi tuần).'});

  // ---- cột nhóm theo danh mục (kỳ nắm giữ, năm) ----
  draw.cols = (c, o) => {
    const W = c.width(), H = c.H(o.h || 300), b = {l: 56, r: 16, t: 14, bb: 30}, w = W - b.l - b.r, h = H - b.t - b.bb, cats = o.cats, ser = o.series;
    const all = ser.flatMap(x => x.v).filter(isNum); if (!all.length) return {empty: 'Không có số liệu.'};
    const sc = SI.nice(Math.min(0, ...all), Math.max(0, ...all), 5); let lo = sc.lo, hi = sc.hi; if (hi === lo) hi = lo + 1;
    const Y = v => b.t + (1 - (v - lo) / (hi - lo)) * h, f = o.fmt || (v => nf(v, 2)), gw = w / cats.length, bw = Math.min(46, gw * .7 / ser.length);
    let s = '';
    sc.t.forEach(v => { s += `<line x1="${b.l}" x2="${b.l + w}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--si-grid)"/><text x="${b.l - 7}" y="${(Y(v) + 4).toFixed(1)}" font-size="11" fill="var(--si-mute)" text-anchor="end">${esc(f(v))}</text>`; });
    s += `<line x1="${b.l}" x2="${b.l + w}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="var(--si-ink)" opacity=".6"/>`;
    cats.forEach((ct, i) => { const cx = b.l + gw * i + gw / 2; s += `<text x="${cx.toFixed(1)}" y="${H - 9}" font-size="12" font-weight="600" fill="var(--si-ink)" text-anchor="middle">${esc(ct)}</text>`;
      ser.forEach((x, k) => { const v = x.v[i]; if (!isNum(v)) return; const bx = cx - (ser.length * bw) / 2 + k * bw, y0 = Y(0), y1 = Y(v);
        s += `<rect x="${bx.toFixed(1)}" y="${Math.min(y0, y1).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${Math.max(1, Math.abs(y1 - y0)).toFixed(1)}" rx="2" fill="${x.color}" style="pointer-events:auto"><title>${esc(x.label + ' · ' + ct + ': ' + f(v))}</title></rect><text x="${(bx + bw / 2 - 1).toFixed(1)}" y="${(v >= 0 ? y1 - 4 : y1 + 12).toFixed(1)}" font-size="10.5" font-weight="600" fill="var(--si-ink)" text-anchor="middle">${esc(f(v))}</text>`; }); });
    return {svg: s, H, W, i0: 0, i1: 0, cells: [], tip: null, legend: ser.length > 1 ? ser.map(x => ({key: x.label, label: x.label, color: x.color, static: true})) : [], csv: () => ({head: ['Nhóm'].concat(ser.map(x => x.label)), rows: cats.map((ct, i) => [ct].concat(ser.map(x => isNum(x.v[i]) ? +x.v[i].toFixed(5) : '')))})};
  };

  // ---- hbars: thanh ngang tĩnh cho event study (không phải chuỗi thời gian) ----
  draw.hbars = (c, o) => {
    const items = o.items, W = c.width(), rh = 30, b = {l: Math.min(250, Math.round(W * .42)), r: Math.min(80, Math.round(W * .18)), t: 10}, H = c.H(b.t + items.length * rh + 14), w = W - b.l - b.r, mx = Math.max(...items.map(x => Math.abs(x.value))) || 1, mid = items.some(x => x.value < 0 || o.base) ? b.l + w / 2 : b.l, scale = (items.some(x => x.value < 0) ? w / 2 : w) - 4;
    let s = `<line x1="${mid}" x2="${mid}" y1="${b.t}" y2="${b.t + items.length * rh}" stroke="var(--si-ink)" opacity=".5"/>`;
    items.forEach((x, k) => { const y = b.t + k * rh, len = Math.abs(x.value) / mx * scale;
      s += `<text x="${b.l - 8}" y="${y + 19}" font-size="12" font-weight="600" fill="var(--si-ink)" text-anchor="end">${esc(x.label.length > (W < 500 ? 22 : 38) ? x.label.slice(0, W < 500 ? 21 : 37) + '…' : x.label)}</text><rect x="${(x.value >= 0 ? mid : mid - len).toFixed(1)}" y="${y + 5}" width="${len.toFixed(1)}" height="${rh - 10}" rx="3" fill="${x.color || '#2938A8'}"/><text x="${(x.value >= 0 ? mid + len + 5 : mid - len - 5).toFixed(1)}" y="${y + 19}" font-size="11.5" font-weight="650" fill="var(--si-ink)" text-anchor="${x.value >= 0 ? 'start' : 'end'}">${esc(o.fmt ? o.fmt(x.value) : nf(x.value, 1))}</text>`; });
    return {svg: s, H, W, i0: 0, i1: 0, cells: [], legend: [], tip: null, csv: () => ({head: ['Nhóm', 'Giá trị', 'Số mẫu'], rows: items.map(x => [x.label, +x.value.toFixed(4), x.n ?? ''])})};
  };
  SI.helpers = {seriesOf, rowsOf, avgOf, miss, sortKeys, sortCtl, sectorCtl, lineOfMap, heatOfMap, multOfMap, barsOfMap, bumpOfRank, nmap, nf, pf};
})();
