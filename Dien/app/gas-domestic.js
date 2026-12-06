/* Nguồn cung khí › Khí trong nước: KPI + chart nhóm B–G. Mọi chart tự ẩn khi chưa có dữ liệu xác minh (không demo).
   Quy ước metric_id/asset_id: data/gas-supply/reports/ui-core-api.md */
(() => {
  'use strict';
  const D = window.GasCore; if (!D) return;
  const C = D.colors, { fmt, pct, num, STEP } = D;
  const FQ = ['monthly', 'quarterly', 'semiannual', 'annual'];
  const FN = D.FREQ_LABEL;
  const ASSET_PREFIX_NOT_FIELD = /^(vn_total|basin_|region_|system_|vsp|pm3_caa|terminal_|project_)/;

  /* chuỗi một metric/asset/tần suất, cùng một đơn vị */
  D.alias = Object.assign(D.alias, {
    gas_production: ['natural_gas_production'],
    gas_availability: ['pgv_se_gas_availability_for_power_perday', 'pgv_se_gas_availability_for_power'],
    gross_gas_export_rate: ['pm3_gross_gas_export_rate'], net_gas_export_rate: ['pm3_net_gas_export_rate'],
    gas_sold_gross: ['pm3_total_gas_sold_gross'], gas_sold_net: ['pm3_total_gas_sold_net'], uptime_pct: ['pm3_avg_uptime_pct'],
    gas_collected: ['vsp_gas_collected'], gas_delivered_onshore: ['vsp_gas_delivered_onshore'], natural_gas_extraction: ['vsp_natural_gas_extraction'], associated_gas_collected: ['vsp_associated_gas_block09_1_onshore']
  });
  /* nhãn tiếng Việt cho tài sản mới nạp (06/12/2026); dữ liệu gốc giữ nguyên asset_id */
  Object.assign(D.viAsset, { terminal_son_my: 'Kho LNG Sơn Mỹ', terminal_vung_ang: 'Kho LNG Vũng Áng', field_ca_voi_xanh: 'Cá Voi Xanh (Lô 118)', field_kinh_ngu_trang: 'Kình Ngư Trắng – Kình Ngư Trắng Nam', field_su_tu_trang: 'Sư Tử Trắng (giai đoạn 2B)', field_hai_thach_moc_tinh: 'Hải Thạch – Mộc Tinh', pvgas_group: 'PV GAS (toàn Tổng công ty)', plant_nam_con_son: 'Nhà máy xử lý khí Nam Côn Sơn', pipeline_nam_con_son: 'Đường ống Nam Côn Sơn', pipeline_block_b_o_mon: 'Lô B – Ô Môn (đường ống)' });
  function ser(metric, asset, freq, where) {
    const list = D.oneUnit(D.obs({ metric: D.resolve(metric), asset, freq, where, exact: true })); if (!list.length) return null;
    const keys = D.axis(list.map(r => r.k), freq), map = D.toMap(list), last = list[list.length - 1];
    return { list, keys, map, vals: D.align(map, keys), unit: D.unitLabel(last.unit), unitRaw: last.unit, freq, meta: D.meta(list), src: D.sources(list), fiscal: new Map(list.map(r => [r.k, r.fiscal])) };
  }
  const freqsOf = (metric, asset) => D.freqs(D.obs({ metric: D.resolve(metric), asset, exact: true })).filter(f => FQ.includes(f));
  const finest = fs => FQ.find(f => fs.includes(f));
  /* chọn tần suất theo state; trả về {s, fs, f} */
  function fser(metric, asset, st) {
    const fs = freqsOf(metric, asset); if (!fs.length) return null;
    const f = fs.includes(st.freq) ? st.freq : finest(fs), s = ser(metric, asset, f); return s ? { s, fs, f } : null;
  }
  const freqCtl = (fs, st) => (fs.length > 1 ? [{ id: 'freq', label: 'Tần suất', options: fs.map(f => ({ id: f, label: FN[f] })) }].map(c => { st.freq = fs.includes(st.freq) ? st.freq : finest(fs); return c; }) : []);
  function win(keys) { const c = D.clipKeys(keys); if (!c.length) return { keys: [], cut: a => [] }; const i0 = keys.indexOf(c[0]); return { keys: c, i0, cut: a => a.slice(i0, i0 + c.length) }; }
  const lbls = (keys, f) => keys.map(k => D.label(k, f));
  const base = (s, extra) => ({ sources: s.src, meta: s.meta, unit: s.unit, scope: last(s.list).scope, ...extra });
  const lagMonths = (f) => 12; // so cùng kỳ năm trước = 12 tháng, mọi tần suất
  const yoyAt = (map, k) => { const p = map.get(D.addM(k, -12)), v = map.get(k); return num(v) && num(p) && p !== 0 ? (v / p - 1) * 100 : null; };
  const last = a => a[a.length - 1];

  /* ================= KPI ================= */
  function kpis() {
    const g = D.h('div', 'gas-kpis'), out = [];
    const prod = ser('gas_production', 'vn_total', 'monthly');
    const spark = (s, n = 24) => s.vals.slice(-n);
    const latest = s => { const l = last(s.list); return l; };
    const stdDelta = (s, k, v) => [{ l: 'so cùng kỳ', v: yoyAt(s.map, k) }];
    // Hàng 1
    if (prod) { const l = latest(prod); out.push({ label: 'Sản lượng khí thiên nhiên tháng gần nhất', value: l.v, unit: prod.unit, period: D.label(l.k, 'monthly') + (l.status === 'official preliminary' ? ' · sơ bộ' : ''), deltas: stdDelta(prod, l.k), spark: spark(prod), source: prod.src[0] }); } else out.push({ label: 'Sản lượng khí thiên nhiên tháng gần nhất' });
    if (prod) { const yy = D.yoy(prod.vals), l = last(prod.list), v = yoyAt(prod.map, l.k); out.push({ label: 'Tăng trưởng sản lượng khí so với cùng kỳ', value: v, unit: '%', dec: 1, period: v == null ? '' : D.label(l.k, 'monthly') + ' so với ' + D.label(D.addM(l.k, -12), 'monthly'), spark: yy.slice(-24), source: prod.src[0], color: v != null && v < 0 ? C.neg : C.pos }); } else out.push({ label: 'Tăng trưởng sản lượng khí so với cùng kỳ' });
    if (prod) { const l = last(prod.list), da = prod.vals.map((v, i) => (num(v) ? v / D.dim(prod.keys[i]) : null)), py = prod.map.get(D.addM(l.k, -12)); out.push({ label: 'Sản lượng khí bình quân ngày trong tháng', value: l.v / D.dim(l.k), dec: 2, unit: prod.unit + '/ngày', period: D.label(l.k, 'monthly') + ' · tháng ÷ số ngày', deltas: [{ l: 'so cùng kỳ', v: num(py) ? (l.v / D.dim(l.k)) / (py / D.dim(D.addM(l.k, -12))) * 100 - 100 : null }], spark: da.slice(-24), source: prod.src[0] }); } else out.push({ label: 'Sản lượng khí bình quân ngày trong tháng' });
    if (prod) {
      const t = D.sumWin(prod.vals, 12), n = t.length - 1, v = t[n], u = D.tonUnit(prod.unitRaw), d = u ? u.div : 1, lastK = prod.keys[n];
      if (num(v) && last(prod.list).k === lastK) out.push({ label: 'Sản lượng khí lũy kế 12 tháng gần nhất — TTM', value: v / d, unit: u ? u.unit : prod.unit, dec: 2, period: D.label(prod.keys[n - 11], 'monthly') + '–' + D.label(lastK, 'monthly'), deltas: [{ l: 'so cùng kỳ', v: num(t[n - 12]) ? (v / t[n - 12] - 1) * 100 : null }], spark: t.slice(-24).map(x => (num(x) ? x / d : null)), source: prod.src[0] }); else out.push({ label: 'Sản lượng khí lũy kế 12 tháng gần nhất — TTM' });
    } else out.push({ label: 'Sản lượng khí lũy kế 12 tháng gần nhất — TTM' });
    // Hàng 2
    const gen = (label, metric, asset, color) => {
      const fs = freqsOf(metric, asset); if (!fs.length) return out.push({ label });
      const s = ser(metric, asset, finest(fs)), l = last(s.list), f = s.freq, py = s.map.get(D.addM(l.k, -12)), pq = f === 'quarterly' ? s.map.get(D.addM(l.k, -3)) : null;
      out.push({ label, value: l.v, unit: s.unit, period: D.label(l.k, f) + ' · ' + FN[f].toLowerCase() + (l.status === 'official preliminary' ? ' · sơ bộ' : ''), deltas: [{ l: 'so cùng kỳ', v: num(py) && py ? (l.v / py - 1) * 100 : null }, { l: 'so quý trước', v: num(pq) && pq ? (l.v / pq - 1) * 100 : null }], spark: s.vals.slice(-24), source: s.src[0], color });
    };
    gen('Sản lượng khí về bờ gần nhất', 'gas_landed', 'vn_total');
    gen('Khả năng cấp khí Đông Nam Bộ', 'gas_availability', 'region_dong_nam_bo');
    gen('Khối lượng khí về bờ Tây Nam Bộ', 'gas_inflow_onshore', 'region_tay_nam_bo');
    gen('PM3–CAA: lưu lượng xuất khẩu khí gộp', 'gross_gas_export_rate', 'pm3_caa', C.mtc);
    out.forEach(k => g.append(D.kpi(k)));
    return g;
  }

  /* ================= B. Sản lượng toàn quốc ================= */
  const B = [];
  B.push({ id: 'b1', title: 'B1 · Sản lượng khí thiên nhiên Việt Nam', init: { freq: 'monthly' }, build(st) {
    const s = ser('gas_production', 'vn_total', 'monthly'); if (!s) return null;
    const f = FQ.includes(st.freq) && st.freq !== 'semiannual' ? st.freq : 'monthly'; st.freq = f;
    const map = f === 'monthly' ? s.map : D.aggregate(s.map, f), keys = D.axis([...map.keys()], f); if (!keys.length) return null;
    const vals = D.align(map, keys), w = win(keys), ks = w.keys, cut = w.cut;
    const ds = [{ label: 'Sản lượng (' + FN[f].toLowerCase() + ')', data: cut(vals), color: C.gas, type: 'bar' }];
    if (f === 'monthly') { ds.push({ label: 'TB trượt 3 tháng (MA3)', data: cut(D.ma(vals, 3)), color: C.lng, width: 2 }); ds.push({ label: 'TB trượt 12 tháng (MA12)', data: cut(D.ma(vals, 12)), color: C.base, dash: [6, 4], hidden: true }); }
    return base(s, { labels: lbls(ks, f), datasets: ds, y: { title: s.unit }, controls: [{ id: 'freq', label: 'Tần suất', options: [['monthly', 'Tháng'], ['quarterly', 'Quý (cộng đủ 3 tháng)'], ['annual', 'Năm (đủ 12 tháng)']].map(([id, label]) => ({ id, label })) }], note: f === 'monthly' ? '' : 'Quý/năm chỉ hiển thị khi đủ các tháng' });
  } });
  B.push({ id: 'b2', title: 'B2 · Sản lượng khí thiên nhiên so với cùng kỳ', build() {
    const s = ser('gas_production', 'vn_total', 'monthly'); if (!s) return null; const y = D.yoy(s.vals); if (!y.some(num)) return null; const w = win(s.keys);
    return base(s, { labels: lbls(w.keys, 'monthly'), datasets: [{ label: 'So cùng kỳ (%)', data: w.cut(y), type: 'bar', posneg: true, color: C.pos }], y: { title: '% so với cùng kỳ', pct: true }, ref: [{ y: 0, color: C.base, dash: false }], unit: '%' });
  } });
  B.push({ id: 'b3', title: 'B3 · Sản lượng khí bình quân ngày (tính theo tháng)', build() {
    const s = ser('gas_production', 'vn_total', 'monthly'); if (!s) return null; const da = s.vals.map((v, i) => (num(v) ? v / D.dim(s.keys[i]) : null)), w = win(s.keys);
    return base(s, { labels: lbls(w.keys, 'monthly'), datasets: [{ label: 'Bình quân ngày (tháng ÷ số ngày)', data: w.cut(da), color: C.gas, width: 2 }, { label: 'TB trượt 3 tháng (MA3)', data: w.cut(D.ma(da, 3)), color: C.lng }, { label: 'TB trượt 12 tháng (MA12)', data: w.cut(D.ma(da, 12)), color: C.base, dash: [6, 4] }], y: { title: s.unit + '/ngày', zero: false }, unit: s.unit + '/ngày', note: 'Tính từ sản lượng tháng, không phải số đo hằng ngày' });
  } });
  B.push({ id: 'b4', title: 'B4 · Sản lượng khí lũy kế 12 tháng (TTM)', init: { mode: 'ttm' }, build(st) {
    const s = ser('gas_production', 'vn_total', 'monthly'); if (!s) return null; const t = D.sumWin(s.vals, 12); if (!t.some(num)) return null;
    const u = D.tonUnit(s.unitRaw), d = u ? u.div : 1, uu = u ? u.unit : s.unit, T = t.map(x => (num(x) ? x / d : null)), w = win(s.keys), lab = lbls(w.keys, 'monthly'), m = st.mode;
    const controls = [{ id: 'mode', options: [{ id: 'ttm', label: 'TTM' }, { id: 'yoy', label: 'TTM so cùng kỳ (%)' }, { id: 'abs', label: 'Δ so với TTM cùng kỳ' }] }];
    if (m === 'yoy') return base(s, { labels: lab, datasets: [{ label: 'TTM so cùng kỳ (%)', data: w.cut(D.yoy(T)), type: 'bar', posneg: true }], y: { title: '%', pct: true }, ref: [{ y: 0 }], controls, unit: '%' });
    if (m === 'abs') return base(s, { labels: lab, datasets: [{ label: 'Δ TTM so với cùng kỳ', data: w.cut(D.chg(T)), type: 'bar', posneg: true }], y: { title: uu }, ref: [{ y: 0 }], controls, unit: uu });
    return base(s, { labels: lab, datasets: [{ label: 'TTM (' + uu + ')', data: w.cut(T), color: C.gas, fill: true, width: 2.5 }, { label: 'TTM so cùng kỳ (%)', data: w.cut(D.yoy(T)), color: C.lng, y: 'y2', width: 1.8 }], y: { title: uu, zero: false }, y2: { title: '%', pct: true, zero: false }, controls, unit: uu, note: 'Chỉ hiển thị khi đủ 12 tháng liên tiếp' });
  } });
  const yearsOf = s => [...new Set(s.keys.map(k => +k.slice(0, 4)))];
  const MONTHS = Array.from({ length: 12 }, (_, i) => 'T' + (i + 1));
  const yearArr = (s, y) => Array.from({ length: 12 }, (_, m) => { const v = s.map.get(y + '-' + String(m + 1).padStart(2, '0')); return num(v) ? v : null; });
  B.push({ id: 'b5', title: 'B5 · Tính mùa vụ của sản lượng khí thiên nhiên', time: false, build(st) {
    const s = ser('gas_production', 'vn_total', 'monthly'); if (!s) return null; const ys = yearsOf(s).sort((a, b) => b - a); if (ys.length < 2) return null; const cur = ys[0];
    if (!st.years) st.years = ys.slice(0, 6);
    const sel = st.years.filter(y => ys.includes(y)).sort((a, b) => a - b), hist = ys.filter(y => y < cur), H = hist.map(y => yearArr(s, y));
    const col = i => H.map(r => r[i]), med = MONTHS.map((_, i) => (col(i).filter(num).length >= 3 ? D.pctile(col(i), .5) : null)), p25 = MONTHS.map((_, i) => (col(i).filter(num).length >= 3 ? D.pctile(col(i), .25) : null)), p75 = MONTHS.map((_, i) => (col(i).filter(num).length >= 3 ? D.pctile(col(i), .75) : null));
    const ds = [{ label: 'P25', data: p25, color: C.base, width: 0, point: 0, legend: false, fill: false }, { label: 'Dải P25–P75 (các năm trước)', data: p75, color: C.base, width: 0, point: 0, fill: '-1' }, { label: 'Trung vị các năm trước', data: med, color: C.base, dash: [6, 4], width: 1.8 }];
    sel.forEach((y, i) => ds.push({ label: String(y), data: yearArr(s, y), color: y === cur ? C.navy : C.palette[(i + 2) % C.palette.length], width: y === cur ? 3.5 : 1.6, order: y === cur ? 0 : 1 }));
    return base(s, { labels: MONTHS, datasets: ds.filter(d => d.label !== 'P25' || true), y: { title: s.unit, zero: false }, controls: [{ id: 'years', label: 'Năm', multi: true, options: ys.map(y => ({ id: y, label: String(y) })) }], meta: { ...s.meta }, note: 'Trung vị/P25–P75 tính trên các năm trước năm ' + cur, h: 320 });
  } });
  B.push({ id: 'b6', title: 'B6 · Sản lượng khí lũy kế từ đầu năm (YTD)', time: false, build(st) {
    const s = ser('gas_production', 'vn_total', 'monthly'); if (!s) return null; const ys = yearsOf(s).sort((a, b) => b - a); if (!ys.length) return null; if (!st.years) st.years = ys.slice(0, 6);
    const cum = y => { let r = 0, ok = true; return yearArr(s, y).map(v => { if (!ok || !num(v)) { ok = false; return null; } r += v; return r; }); };
    const sel = st.years.filter(y => ys.includes(y)).sort((a, b) => a - b), cur = ys[0];
    return base(s, { labels: MONTHS, datasets: sel.map((y, i) => ({ label: String(y), data: cum(y), color: y === cur ? C.navy : C.palette[(i + 2) % C.palette.length], width: y === cur ? 3.2 : 1.6 })), y: { title: s.unit }, controls: [{ id: 'years', label: 'Năm', multi: true, options: ys.map(y => ({ id: y, label: String(y) })) }], note: 'Đường dừng tại tháng thiếu số liệu' });
  } });
  B.push({ id: 'b7', title: 'B7 · Bản đồ nhiệt sản lượng khí theo tháng và năm', span: 'full', time: false, init: { mode: 'abs' }, build(st) {
    const s = ser('gas_production', 'vn_total', 'monthly'); if (!s) return null; const ys = yearsOf(s).sort((a, b) => b - a);
    const rows = ys.map(y => ({ label: String(y), cells: MONTHS.map((_, m) => { const k = y + '-' + String(m + 1).padStart(2, '0'), v = s.map.get(k); if (st.mode === 'yoy') { const q = yoyAt(s.map, k); return num(q) ? { v: q, text: q.toFixed(1) } : null; } return num(v) ? { v, text: fmt(v, 0) } : null; }) }));
    if (!rows.some(r => r.cells.some(Boolean))) return null;
    return base(s, { custom: host => D.heatmap(host, { rows, cols: MONTHS.map((_, i) => 'Tháng ' + (i + 1)), diverging: st.mode === 'yoy', unit: st.mode === 'yoy' ? '% so cùng kỳ' : s.unit }), controls: [{ id: 'mode', options: [{ id: 'abs', label: 'Giá trị tuyệt đối' }, { id: 'yoy', label: 'So cùng kỳ (%)' }] }], unit: st.mode === 'yoy' ? '% so với cùng kỳ' : s.unit, csvRows: [['Năm', ...MONTHS], ...rows.map(r => [r.label, ...r.cells.map(c => (c ? c.v : ''))])] });
  } });
  B.push({ id: 'b8', title: 'B8 · Sản lượng khí trong nước theo năm', time: false, init: { mode: 'yoy' }, build(st) {
    const s = ser('gas_production', 'vn_total', 'monthly'), a = ser('gas_production', 'vn_total', 'annual', r => r.raw.series_id === 'vn_gas_production_nso_annual'); if (!s && !a) return null;
    const tot = new Map(); if (s) yearsOf(s).forEach(y => { const r = yearArr(s, y); if (r.every(num)) tot.set(y, r.reduce((x, z) => x + z, 0)); });
    const pub = new Map(); if (a) a.list.forEach(r => { const y = +r.k.slice(0, 4); if (!tot.has(y)) pub.set(y, r.v); });
    const yrs = [...new Set([...tot.keys(), ...pub.keys()])].sort((x, z) => x - z); if (!yrs.length) return null;
    if (s && a && s.unitRaw !== a.unitRaw) pub.clear();
    const val = y => (tot.has(y) ? tot.get(y) : pub.has(y) ? pub.get(y) : null), V = yrs.map(val);
    const line = st.mode === 'cagr' ? yrs.map((y, i) => (i ? D.cagr(V[0], V[i], y - yrs[0]) : null)) : yrs.map((y, i) => (i && yrs[i - 1] === y - 1 && num(V[i - 1]) && V[i - 1] ? (V[i] / V[i - 1] - 1) * 100 : null));
    const src = [...(s ? s.src : []), ...(a ? a.src : [])], unit = (s || a).unit;
    return { labels: yrs.map(String), datasets: [{ label: 'Cộng 12 tháng (số tháng)', data: yrs.map(y => (tot.has(y) ? tot.get(y) : null)), type: 'bar', color: C.gas }, { label: 'Số năm công bố', data: yrs.map(y => (pub.has(y) ? pub.get(y) : null)), type: 'bar', color: C.cl }, { label: st.mode === 'cagr' ? 'CAGR từ ' + yrs[0] + ' %' : 'YoY %', data: line, color: C.lng, y: 'y2' }], y: { title: unit }, y2: { title: '%', pct: true, zero: false }, sources: src, meta: D.meta([...(s ? s.list : []), ...(a ? a.list : [])]), unit, controls: [{ id: 'mode', options: [{ id: 'yoy', label: 'So cùng kỳ (%)' }, { id: 'cagr', label: 'CAGR lũy kế' }] }], note: 'Năm đủ 12 tháng số liệu hoặc số năm công bố' };
  } });

  /* ================= C. Khí về bờ & khả năng cấp khí ================= */
  const C_ = [];
  const colCard = (id, title, metric, asset, color, extra) => ({ id, title, init: {}, build(st) {
    const r = fser(metric, asset, st); if (!r) return null; const { s, f, fs } = r, w = win(s.keys);
    return base(s, { labels: lbls(w.keys, f), datasets: [{ label: extra && extra.label || title, data: w.cut(s.vals), type: 'bar', color, tip: w.cut(s.keys.map(k => s.fiscal.get(k) || '')) }], y: { title: s.unit }, controls: freqCtl(fs, st), ...(extra && extra.model) });
  } });
  C_.push(colCard('c1', 'C1 · Sản lượng khí đưa về bờ Việt Nam', 'gas_landed', 'vn_total', C.sh, { label: 'Khí đưa về bờ' }));
  C_.push({ id: 'c2', title: 'C2 · Khí khai thác so với khí đưa về bờ', init: {}, build(st) {
    const L = fser('gas_landed', 'vn_total', st), P = ser('gas_production', 'vn_total', 'monthly'); if (!L || !P) return null; const { s, f, fs } = L;
    if (s.unitRaw !== P.unitRaw) return null;
    const pm = f === 'monthly' ? P.map : D.aggregate(P.map, f), keys = s.keys.filter(k => pm.has(k) && s.map.has(k)); if (!keys.length) return null; const w = win(keys); if (!w.keys.length) return null;
    return base(s, { labels: lbls(w.keys, f), datasets: [{ label: 'Khí khai thác (toàn quốc)', data: w.keys.map(k => pm.get(k)), type: 'bar', color: C.gas }, { label: 'Khí đưa về bờ', data: w.keys.map(k => s.map.get(k)), type: 'bar', color: C.sh }], y: { title: s.unit }, sources: [...P.src, ...s.src], controls: freqCtl(fs, st), note: 'Chỉ các kỳ có cả hai số; không suy ra thất thoát' });
  } });
  C_.push({ id: 'c3', title: 'C3 · Khả năng cấp khí Đông Nam Bộ', build() {
    const A = 'region_dong_nam_bo', ms = [['gas_availability', 'Khả năng cấp khí', C.gas, null, 2.4], ['gas_availability_plan', 'Kế hoạch', C.base, [6, 4], 1.6], ['gas_availability_actual', 'Thực tế', C.lng, null, 2]];
    const ls = ms.map(m => ({ m, s: null })); const fs = [...new Set(ms.flatMap(m => freqsOf(m[0], A)))]; if (!fs.length) return null; const f = finest(fs);
    ls.forEach(x => { x.s = ser(x.m[0], A, f); }); const main = ls.find(x => x.s); if (!main) return null; const s0 = main.s;
    const sers = ls.filter(x => x.s && x.s.unitRaw === s0.unitRaw), keys = D.axis(sers.flatMap(x => x.s.keys), f), w = win(keys);
    const ds = sers.map(x => ({ label: x.m[1], data: w.cut(D.align(x.s.map, keys)), color: x.m[2], dash: x.m[3], width: x.m[4] }));
    if (f === 'monthly' && sers[0]) ds.push({ label: 'TB trượt 3 tháng (MA3)', data: w.cut(D.ma(D.align(sers[0].s.map, keys), 3)), color: C.base, dash: [2, 3], width: 1.6 });
    return { labels: lbls(w.keys, f), datasets: ds, y: { title: s0.unit, zero: false }, sources: D.sources(sers.flatMap(x => x.s.list)), meta: D.meta(sers.flatMap(x => x.s.list)), unit: s0.unit };
  } });
  C_.push({ id: 'c4', title: 'C4 · Lượng khí Tây Nam Bộ: vào bờ và cung cấp', init: {}, build(st) {
    const A = 'region_tay_nam_bo', a = fser('gas_inflow_onshore', A, st), b = fser('gas_delivered_customers', A, st); if (!a && !b) return null;
    const fs = [...new Set([...(a ? a.fs : []), ...(b ? b.fs : [])])].sort((x, z) => FQ.indexOf(x) - FQ.indexOf(z)), f = fs.includes(st.freq) ? st.freq : finest(fs); st.freq = f;
    const sa = ser('gas_inflow_onshore', A, f), sb0 = ser('gas_delivered_customers', A, f), sb = sb0 && sa && sb0.unitRaw !== sa.unitRaw ? null : sb0, ss = [sa, sb].filter(Boolean); if (!ss.length) return null;
    const keys = D.axis(ss.flatMap(x => x.keys), f), w = win(keys);
    return { labels: lbls(w.keys, f), datasets: [sa && { label: 'Khí vào bờ', data: w.cut(D.align(sa.map, keys)), type: 'bar', color: C.sh }, sb && { label: 'Khí cung cấp cho hộ tiêu thụ', data: w.cut(D.align(sb.map, keys)), type: 'bar', color: C.gas }].filter(Boolean), y: { title: ss[0].unit }, sources: D.sources(ss.flatMap(x => x.list)), meta: D.meta(ss.flatMap(x => x.list)), unit: ss[0].unit, controls: freqCtl(fs, st) };
  } });
  const regionAssets = () => [...new Set(D.obs({ metric: D.resolve('gas_availability'), exact: true }).map(r => r.asset))].filter(a => /^(region_|system_)/.test(a));
  C_.push({ id: 'c5', title: 'C5 · Khả năng cấp khí theo vùng', span: 'full', build() {
    const as = regionAssets(); if (as.length < 2) return null; const panels = [], all = [];
    as.forEach((a, i) => { const fs = freqsOf('gas_availability', a), f = finest(fs), s = ser('gas_availability', a, f); if (!s) return; const w = win(s.keys); all.push(...s.list); panels.push({ title: D.assetName(a) + ' · ' + s.unit + ' · ' + FN[f].toLowerCase(), labels: lbls(w.keys, f), datasets: [{ label: D.assetName(a), data: w.cut(s.vals), color: [C.gas, C.sh, C.mtc, C.cl][i % 4], width: 2.2 }], y: { title: s.unit, zero: false }, legend: false }); });
    return panels.length >= 2 ? { panels, layout: 'grid', sources: D.sources(all), meta: D.meta(all), note: 'Mỗi vùng một thang riêng; không cộng chồng lấn' } : null;
  } });
  C_.push({ id: 'c6', title: 'C6 · Biến động khả năng cấp khí so với cùng kỳ', init: { mode: 'abs' }, build(st) {
    const as = regionAssets(); if (!as.length) return null; const fsAll = as.map(a => finest(freqsOf('gas_availability', a))).filter(Boolean), f = finest(fsAll); if (!f) return null;
    const ss = as.map(a => ({ a, s: ser('gas_availability', a, f) })).filter(x => x.s), keys = D.axis(ss.flatMap(x => x.s.keys), f), w = win(keys), abs = st.mode === 'abs', lag = 12 / STEP[f];
    const ds = ss.map((x, i) => { const v = D.align(x.s.map, keys), c = abs ? D.chg(v, lag) : D.yoy(v, lag); return { label: D.assetName(x.a), data: w.cut(c), type: 'bar', color: [C.gas, C.sh, C.mtc, C.cl][i % 4] }; }).filter(d => d.data.some(num)); if (!ds.length) return null;
    const unit = ss[0].s.unit;
    return { labels: lbls(w.keys, f), datasets: ds, y: abs ? { title: 'Δ ' + unit } : { title: '%', pct: true }, ref: [{ y: 0 }], sources: D.sources(ss.flatMap(x => x.s.list)), meta: D.meta(ss.flatMap(x => x.s.list)), unit: abs ? unit : '%', controls: [{ id: 'mode', options: [{ id: 'abs', label: 'Thay đổi tuyệt đối' }, { id: 'pct', label: 'So cùng kỳ (%)' }] }] };
  } });
  const DEF = [['gas_deliveries_dry_domestic', 'Khí khô nội địa'], ['gas_deliveries_total_incl_lng', 'Tổng khí cung cấp (gồm LNG)'], ['gas_deliveries_commercial', 'Khí thương phẩm'], ['pgv_phu_my_domestic_gas_consumption_perday', 'Khí nội địa tiêu thụ — NMĐ Phú Mỹ (PGV)'], ['pgv_se_power_plants_gas_consumption_perday', 'Khí tiêu thụ — NMĐ Đông Nam Bộ (PGV)']];
  C_.push({ id: 'c7', title: 'C7 · Khí nội địa cung cấp cho khách hàng', init: {}, build(st) {
    const have = DEF.filter(d => D.obs({ metric: d[0], exact: true }).length); if (!have.length) return null; const cur = have.find(d => d[0] === st.def) || have[0]; st.def = cur[0];
    const as = D.groupBy(D.obs({ metric: cur[0], exact: true }), r => r.asset), asset = [...as.entries()].sort((a, b) => b[1].length - a[1].length)[0][0], r = fser(cur[0], asset, st); if (!r) return null; const { s, f, fs } = r, w = win(s.keys);
    return base(s, { labels: lbls(w.keys, f), datasets: [{ label: cur[1], data: w.cut(s.vals), type: 'bar', color: C.gas }, { label: 'So cùng kỳ (%)', data: w.cut(D.yoy(s.vals, 12 / STEP[f])), color: C.lng, y: 'y2' }], y: { title: s.unit }, y2: { title: '%', pct: true, zero: false }, controls: [{ id: 'def', label: 'Định nghĩa', options: have.map(d => ({ id: d[0], label: d[1] })) }, ...freqCtl(fs, st)], note: 'Một định nghĩa mỗi lần, không ghép chuỗi' });
  } });

  /* Ô số "công bố riêng": mỗi ô một số có kỳ, phạm vi, nguồn; không vẽ cột/đường, không cộng, không nối các ô với nhau. */
  const periodTxt = r => { const en = r.end, st = String(r.raw.period_start || '').slice(0, 10);
    if (r.freq === 'annual') return 'Năm ' + en.slice(0, 4);
    if (r.freq === 'cumulative_to_date') return 'Lũy kế đến ' + D.dateVi(en);
    if (r.freq === 'cumulative_ytd') return 'Lũy kế ' + D.dateVi(st).slice(0, 5) + '–' + D.dateVi(en);
    if (r.freq === 'semiannual') return (+en.slice(5, 7) <= 6 ? '6 tháng đầu ' : '6 tháng cuối ') + en.slice(0, 4);
    return st && st !== en ? D.dateVi(st) + '–' + D.dateVi(en) : D.dateVi(en); };
  const tileOf = (r, label, chips) => ({ label, value: r.v, unit: D.unitLabel(r.unit), dec: r.v % 1 ? 2 : 0, period: periodTxt(r), source: D.sources([r])[0], chips: [D.statusLabel(r.status), ...(chips || [])], title: D.scopeLabel(r.scope) + (r.basis ? ' · ' + r.basis : '') });
  const tiles = (host, specs) => { const g = D.h('div', 'gas-kpis'); specs.forEach(sp => { const el = D.kpi(sp); const sl = el.querySelector('.gas-kpi-s'); (sp.chips || []).filter(Boolean).forEach(c => el.insertBefore(D.h('div', 'gas-kpi-p', D.esc(c)), sl)); if (sp.title) el.title = sp.title; g.append(el); }); host.append(g); };
  const tileCsv = (specs, rows) => [['Chỉ tiêu', 'Giá trị', 'Đơn vị', 'Kỳ', 'Trạng thái', 'Phạm vi'], ...specs.map((sp, i) => [sp.label, sp.value, sp.unit, sp.period, D.statusLabel(rows[i].status), D.scopeLabel(rows[i].scope)])];
  const tileCard = (id, title, where, mk) => ({ id, title, span: 'full', time: false, build() {
    const l = D.obs({ status: 'any', where: r => where(r) }); if (!l.length) return null; const rows = mk.order(l), specs = rows.map(r => mk.spec(r));
    return { custom: host => tiles(host, specs), sources: D.sources(l), meta: D.meta(l), unit: mk.unit || '', note: mk.note, csvRows: tileCsv(specs, rows) };
  } });

  const PV_LNG = { pvgas_gas_produced_supplied_incl_lng: 'Khí sản xuất và cung cấp (gồm LNG tái hóa)', pvgas_gas_received_incl_lng: 'Khí tiếp nhận (gồm LNG nhập khẩu)', pvgas_gas_consumption: 'Khí tiêu thụ (gồm LNG tái hóa)' };
  C_.push(tileCard('c8', 'C8 · Số công bố PV GAS toàn Tổng công ty — GỒM LNG tái hóa (không phải khí khô nội địa)', r => r.ds === 'regional_gas_deliveries' && PV_LNG[r.metric] && r.asset === 'pvgas_group',
    { order: l => l.slice().sort((a, b) => (a.metric < b.metric ? -1 : a.metric > b.metric ? 1 : a.end < b.end ? -1 : 1)), spec: r => tileOf(r, PV_LNG[r.metric], ['Gồm LNG tái hóa · không so với NSO/Petrovietnam']), note: 'Mỗi ô là một số công bố riêng, không cộng và không ghép với khí khô nội địa' }));
  C_.push(tileCard('c9', 'C9 · Khí PV GAS cấp cho sản xuất điện theo khu vực (báo cáo PV GAS gửi Bộ Công Thương)', r => r.ds === 'regional_gas_deliveries' && r.metric === 'pvgas_gas_supplied_to_power',
    { order: l => l.slice().sort((a, b) => (a.asset < b.asset ? -1 : a.asset > b.asset ? 1 : a.end < b.end ? -1 : 1)), spec: r => { const m = String(r.basis || '').match(/GỒM\s+([\d.,]+)\s+triệu\s+Sm3\s+LNG/i); return tileOf(r, 'Khí cấp cho sản xuất điện · ' + D.assetName(r.asset), [m ? 'Gồm ' + m[1] + ' triệu Sm³ LNG tái hóa' : r.asset === 'region_dong_nam_bo' ? 'Nguồn không nêu có gồm LNG tái hóa hay không' : '']); }, note: 'Khác chỉ tiêu PGV (chỉ nhà máy của PGV) và khác khí về bờ/khí khai thác' }));

  /* ================= D. Bể & mỏ ================= */
  const D_ = [];
  const gasAssets = fn => [...new Set(D.obs({ metric: 'gas_production' }).map(r => r.asset))].filter(fn);
  const isBasin = a => /^basin_/.test(a), isField = a => !ASSET_PREFIX_NOT_FIELD.test(a);
  const colorOf = (a, i) => D.basinColor(a) || C.palette[i % C.palette.length];
  const panelFor = (a, i, color) => { const fs = D.freqs(D.obs({ metric: 'gas_production', asset: a })).filter(f => FQ.includes(f)), f = finest(fs), s = ser('gas_production', a, f); if (!s || s.list.length < 3) return null; const w = win(s.keys); return { s, panel: { title: D.assetName(a) + ' · ' + s.unit + ' · ' + FN[f].toLowerCase(), labels: lbls(w.keys, f), datasets: [{ label: D.assetName(a), data: w.cut(s.vals), color: color || colorOf(a, i), width: 2.2 }], y: { title: s.unit, zero: false }, legend: false } }; };
  D_.push({ id: 'd1', title: 'D1 · Sản lượng khí trong nước theo bể', span: 'full', build() {
    const as = gasAssets(isBasin); if (!as.length) return null; const ss = as.map(a => ({ a, s: ser('gas_production', a, 'monthly') })).filter(x => x.s);
    const stackable = ss.length >= 2 && ss.length === as.length && new Set(ss.map(x => x.s.unitRaw)).size === 1; let common = [];
    if (stackable) { common = ss[0].s.keys.filter(k => ss.every(x => x.s.map.has(k))); }
    if (stackable && common.length >= 3) { const w = win(common); if (w.keys.length) return { labels: lbls(w.keys, 'monthly'), datasets: ss.map((x, i) => ({ label: D.assetName(x.a), data: w.keys.map(k => x.s.map.get(k)), type: 'bar', stack: 's', color: colorOf(x.a, i) })), stacked: true, y: { title: ss[0].s.unit }, sources: D.sources(ss.flatMap(x => x.s.list)), meta: D.meta(ss.flatMap(x => x.s.list)), unit: ss[0].s.unit, note: 'Chỉ các tháng có đủ mọi bể; tổng các bể ≠ sản lượng toàn quốc' }; }
    const ps = as.map((a, i) => panelFor(a, i)).filter(Boolean); if (!ps.length) return null;
    return { panels: ps.map(p => p.panel), layout: 'grid', sources: D.sources(ps.flatMap(p => p.s.list)), meta: D.meta(ps.flatMap(p => p.s.list)), note: 'Chưa đủ dữ liệu đồng bộ để xếp chồng — hiển thị riêng từng bể' };
  } });
  D_.push({ id: 'd2', title: 'D2 · Theo dõi sản lượng khí theo mỏ', span: 'full', init: { basin: 'all' }, build(st) {
    let as = gasAssets(isField); const am = D.assets(); if (!as.length) return null;
    const basins = [...new Set(as.map(a => (am[a] || {}).basin).filter(Boolean))], ctl = basins.length > 1 ? [{ id: 'basin', label: 'Bể', options: [{ id: 'all', label: 'Tất cả' }, ...basins.map(b => ({ id: b, label: b }))] }] : [];
    if (st.basin !== 'all') as = as.filter(a => (am[a] || {}).basin === st.basin);
    const ps = as.map((a, i) => panelFor(a, i)).filter(Boolean); if (!ps.length) return null;
    return { panels: ps.map(p => p.panel), layout: 'grid', sources: D.sources(ps.flatMap(p => p.s.list)), meta: D.meta(ps.flatMap(p => p.s.list)), controls: ctl, panelH: 170 };
  } });
  /* kỳ chung: (tần suất, kỳ) có nhiều mỏ nhất, kèm kỳ so sánh */
  function fieldCompare(lag) {
    const as = gasAssets(isField), rows = []; as.forEach(a => { D.freqs(D.obs({ metric: 'gas_production', asset: a })).filter(f => FQ.includes(f)).forEach(f => { const s = ser('gas_production', a, f); if (s) rows.push({ a, s, f }); }); });
    const cnt = new Map(); rows.forEach(r => { const k = r.f + '|' + last(r.s.list).k + '|' + r.s.unitRaw; cnt.set(k, (cnt.get(k) || 0) + 1); }); if (!cnt.size) return null;
    const best = [...cnt.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1))[0][0], [f, k, unit] = best.split('|'); return { f, k, unit, rows: rows.filter(r => r.f === f && last(r.s.list).k === k && r.s.unitRaw === unit) };
  }
  D_.push({ id: 'd3', title: 'D3 · Biến động sản lượng khí theo mỏ', init: { mode: 'yoy_abs' }, build(st) {
    const c = fieldCompare(); if (!c) return null; const lag = st.mode === 'qoq' ? 3 : 12, pk = D.addM(c.k, -lag);
    const it = c.rows.map(r => { const v = r.s.map.get(c.k), p = r.s.map.get(pk); if (!num(v) || !num(p)) return null; return { name: D.assetName(r.a), d: st.mode === 'yoy_pct' ? (p ? (v / p - 1) * 100 : null) : v - p, s: r.s }; }).filter(x => x && num(x.d)).sort((a, b) => b.d - a.d); if (!it.length) return null;
    const pctm = st.mode === 'yoy_pct';
    return { labels: it.map(x => x.name), datasets: [{ label: pctm ? '% thay đổi' : 'Thay đổi tuyệt đối', data: it.map(x => x.d), type: 'bar', posneg: true }], horizontal: true, y: pctm ? { title: '%', pct: true } : { title: 'Δ ' + D.unitLabel(c.unit) }, ref: [{ y: 0, color: C.base, dash: false }], legend: false, h: Math.max(240, 40 + it.length * 26), sources: D.sources(it.flatMap(x => x.s.list)), meta: D.meta(it.flatMap(x => x.s.list)), period: D.label(c.k, c.f) + ' vs ' + D.label(pk, c.f), unit: pctm ? '%' : D.unitLabel(c.unit), controls: [{ id: 'mode', options: [{ id: 'yoy_abs', label: 'Thay đổi tuyệt đối so cùng kỳ' }, { id: 'yoy_pct', label: '% so cùng kỳ' }, { id: 'qoq', label: 'So kỳ trước (3 tháng)' }] }], note: 'Chỉ mỏ có số cả hai kỳ' };
  } });
  D_.push({ id: 'd4', title: 'D4 · Cầu nối sản lượng các mỏ được chọn', init: {}, build() {
    const c = fieldCompare(); if (!c) return null; const pk = D.addM(c.k, -12); const rows = c.rows.map(r => ({ r, v: r.s.map.get(c.k), p: r.s.map.get(pk) })).filter(x => num(x.v));
    const both = rows.filter(x => num(x.p)), fresh = rows.filter(x => !num(x.p)); if (!both.length) return null;
    const base0 = both.reduce((a, x) => a + x.p, 0), cur = both.reduce((a, x) => a + x.v, 0) + fresh.reduce((a, x) => a + x.v, 0), u = D.unitLabel(c.unit);
    const dl = both.map(x => ({ label: D.assetName(x.r.a), v: x.v - x.p })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
    const top = dl.slice(0, 10), rest = dl.slice(10).reduce((a, x) => a + x.v, 0), steps = [{ label: 'Kỳ cơ sở ' + D.label(pk, c.f), v: base0, total: true }, ...top, ...(dl.length > 10 ? [{ label: 'Mỏ còn lại', v: rest }] : []), ...(fresh.length ? [{ label: 'Mỏ mới', v: fresh.reduce((a, x) => a + x.v, 0) }] : []), { label: 'Kỳ hiện tại ' + D.label(c.k, c.f), v: cur, total: true }];
    const all = rows.flatMap(x => x.r.s.list);
    return { custom: host => D.waterfall(host, { steps, unit: u }), sources: D.sources(all), meta: D.meta(all), period: D.label(pk, c.f) + ' → ' + D.label(c.k, c.f), unit: u, note: 'Chỉ tập hợp mỏ có dữ liệu; không phải toàn bộ biến động nguồn khí Việt Nam', csvRows: [['Bước', 'Giá trị (' + u + ')'], ...steps.map(s => [s.label, s.v])] };
  } });

  const MK = { associated_gas_cumulative_collected: ['Khí đồng hành thu gom và xử lý lũy kế', 'Khí đồng hành', 0], associated_gas_cumulative_delivered_onshore: ['Khí đồng hành đưa về bờ lũy kế (tập con của mốc thu gom, không cộng)', 'Khí đồng hành', 0], non_associated_gas_cumulative_commercial: ['Khí thương phẩm lũy kế', 'Khí mỏ khí (không đồng hành)', 1], gas_cumulative_output_unclassified: ['Sản lượng khí lũy kế', 'Không phân loại', 2], gas_cumulative_delivered_onshore_unclassified: ['Khí về bờ lũy kế', 'Không phân loại', 2], gas_cumulative_gaslift_unclassified: ['Khí gaslift lũy kế', 'Không phân loại', 2] };
  D_.push(tileCard('d5', 'D5 · Mốc sản lượng khí lũy kế theo công bố (không phải sản lượng theo kỳ, không cộng giữa các ô)', r => r.ds === 'gas_associated_vs_nonassociated' && MK[r.metric],
    { order: l => l.slice().sort((a, b) => MK[a.metric][2] - MK[b.metric][2] || (a.end < b.end ? 1 : -1)), spec: r => tileOf(r, MK[r.metric][0] + ' · ' + D.assetName(r.asset), ['Loại khí: ' + MK[r.metric][1], 'Phạm vi: ' + D.scopeLabel(r.scope).replace(/;.*$/, '').slice(0, 120)]), note: 'Mốc cộng dồn từ khi bắt đầu khai thác đến ngày chốt; các mốc khác phạm vi, khác ngày chốt' }));

  /* ================= E. PM3–CAA ================= */
  const E_ = [], PM = 'pm3_caa';
  const qs = metric => ser(metric, PM, 'quarterly');
  const qTip = s => s.keys.map(k => (s.fiscal.get(k) ? 'Kỳ gốc: ' + s.fiscal.get(k) : ''));
  E_.push({ id: 'e1', title: 'E1 · PM3–CAA: lưu lượng xuất khẩu khí gộp (100% mỏ)', init: { mode: 'abs' }, build(st) {
    const s = qs('gross_gas_export_rate'); if (!s) return null; const w = win(s.keys), m = st.mode, v = m === 'qoq' ? D.yoy(s.vals, 1) : m === 'yoy' ? D.yoy(s.vals, 4) : s.vals;
    return base(s, { labels: lbls(w.keys, 'quarterly'), datasets: [{ label: m === 'abs' ? 'Lưu lượng xuất khẩu khí gộp' : m === 'qoq' ? 'So quý trước (%)' : 'So cùng kỳ (%)', data: w.cut(v), type: 'bar', color: C.mtc, posneg: m !== 'abs', tip: w.cut(qTip(s)) }], y: m === 'abs' ? { title: s.unit } : { title: '%', pct: true }, ref: m === 'abs' ? [] : [{ y: 0 }], unit: m === 'abs' ? s.unit : '%', controls: [{ id: 'mode', options: [{ id: 'abs', label: 'Giá trị tuyệt đối' }, { id: 'qoq', label: 'So quý trước' }, { id: 'yoy', label: 'So cùng kỳ' }] }], note: 'Gross 100% tài sản; kỳ theo quý lịch, kỳ gốc trong tooltip' });
  } });
  E_.push({ id: 'e2', title: 'E2 · PM3–CAA: lưu lượng xuất khẩu khí ròng (phần của Hibiscus)', build() {
    const s = qs('net_gas_export_rate'); if (!s) return null; const w = win(s.keys);
    return base(s, { labels: lbls(w.keys, 'quarterly'), datasets: [{ label: 'Lưu lượng xuất khẩu ròng (phần lợi ích của Hibiscus)', data: w.cut(s.vals), type: 'bar', color: C.cl, tip: w.cut(qTip(s)) }], y: { title: s.unit }, note: 'Phần lợi ích kinh tế của Hibiscus, không phải tổng sản lượng mỏ' });
  } });
  E_.push({ id: 'e3', title: 'E3 · PM3–CAA: khối lượng khí bán', build() {
    const ms = [['gas_sold_gross', 'Khí bán gộp (100% mỏ)', C.mtc], ['gas_sold_net', 'Khí bán ròng (phần Hibiscus)', C.cl], ['gas_sold', 'Tổng khí đã bán', C.gas]], ss = ms.map(m => ({ m, s: qs(m[0]) })).filter(x => x.s); if (!ss.length) return null;
    const u = ss[0].s.unitRaw, use = ss.filter(x => x.s.unitRaw === u), keys = D.axis(use.flatMap(x => x.s.keys), 'quarterly'), w = win(keys);
    return { labels: lbls(w.keys, 'quarterly'), datasets: use.map(x => ({ label: x.m[1], data: w.cut(D.align(x.s.map, keys)), type: 'bar', color: x.m[2] })), y: { title: use[0].s.unit }, unit: use[0].s.unit, sources: D.sources(use.flatMap(x => x.s.list)), meta: D.meta(use.flatMap(x => x.s.list)) };
  } });
  E_.push({ id: 'e4', title: 'E4 · PM3–CAA: thời gian vận hành', build() {
    const s = qs('uptime_pct'); if (!s) return null; const w = win(s.keys), avg = D.mean(s.vals);
    return base(s, { labels: lbls(w.keys, 'quarterly'), datasets: [{ label: 'Thời gian vận hành (%)', data: w.cut(s.vals), color: C.mtc, width: 2.4 }, { label: 'Bình quân lịch sử', data: w.keys.map(() => avg), color: C.base, dash: [6, 4], width: 1.5, point: 0 }], y: { title: '%', pct: true, zero: false, max: 100 }, unit: '%', tip: [] });
  } });
  E_.push({ id: 'e5', title: 'E5 · Lưu lượng xuất khẩu khí và thời gian vận hành', span: 'full', build() {
    const a = qs('gross_gas_export_rate'), b = qs('uptime_pct'); if (!a || !b) return null; const keys = D.axis([...a.keys, ...b.keys], 'quarterly'), w = win(keys), lab = lbls(w.keys, 'quarterly');
    return { panels: [{ title: 'Lưu lượng xuất khẩu khí gộp · ' + a.unit, labels: lab, datasets: [{ label: 'Lưu lượng xuất khẩu khí gộp', data: w.cut(D.align(a.map, keys)), type: 'bar', color: C.mtc }], y: { title: a.unit }, legend: false }, { title: 'Thời gian vận hành · %', labels: lab, datasets: [{ label: 'Thời gian vận hành (%)', data: w.cut(D.align(b.map, keys)), color: C.cl, width: 2.4 }], y: { title: '%', pct: true, zero: false, max: 100 }, legend: false }], layout: 'col', group: 'pm3', sources: D.sources([...a.list, ...b.list]), meta: D.meta([...a.list, ...b.list]), panelH: 170 };
  } });
  E_.push({ id: 'e6', title: 'E6 · PM3–CAA: phân bổ khí theo thị trường', build() {
    const v = qs('gas_allocation_vn'), m = qs('gas_allocation_my'); if (!v || !m || v.unitRaw !== m.unitRaw) return null; const keys = D.axis([...v.keys, ...m.keys], 'quarterly'), w = win(keys);
    return { labels: lbls(w.keys, 'quarterly'), datasets: [{ label: 'Việt Nam', data: w.cut(D.align(v.map, keys)), type: 'bar', stack: 'a', color: C.gas }, { label: 'Malaysia', data: w.cut(D.align(m.map, keys)), type: 'bar', stack: 'a', color: C.mtc }], stacked: true, y: { title: v.unit }, unit: v.unit, sources: D.sources([...v.list, ...m.list]), meta: D.meta([...v.list, ...m.list]) };
  } });

  /* ================= F. Vietsovpetro ================= */
  const F_ = [];
  F_.push(colCard('f1', 'F1 · Vietsovpetro: khí thu gom', 'gas_collected', 'vsp', C.gas, { label: 'Khí thu gom' }));
  F_.push(colCard('f2', 'F2 · Vietsovpetro: khí đưa về bờ', 'gas_delivered_onshore', 'vsp', C.sh, { label: 'Khí đưa về bờ' }));
  F_.push(colCard('f3', 'F3 · Vietsovpetro: khí thiên nhiên khai thác', 'natural_gas_extraction', 'vsp', C.cl, { label: 'Khí thiên nhiên khai thác' }));
  F_.push(colCard('f4', 'F4 · Vietsovpetro: khí đồng hành thu gom', 'associated_gas_collected', 'vsp', C.mtc, { label: 'Khí đồng hành thu gom' }));
  F_.push({ id: 'f5', title: 'F5 · Vietsovpetro: khí đưa về bờ so với cùng kỳ', init: {}, build(st) {
    const r = fser('gas_delivered_onshore', 'vsp', st); if (!r) return null; const { s, f, fs } = r, y = D.yoy(s.vals, 12 / STEP[f]); if (!y.some(num)) return null; const w = win(s.keys);
    return base(s, { labels: lbls(w.keys, f), datasets: [{ label: 'So cùng kỳ (%)', data: w.cut(y), type: 'bar', posneg: true }], y: { title: '%', pct: true }, ref: [{ y: 0 }], unit: '%', controls: freqCtl(fs, st) });
  } });

  /* ================= G. Nguồn khí bổ sung ================= */
  const G_ = [], MS = { fid: 'FID', approval: 'Phê duyệt', epc: 'EPC', construction: 'Thi công', first_gas: 'Khí đầu tiên', cod: 'COD', ramp_up: 'Tăng sản lượng' }, MS_VI = { fid: 'FID', approval: 'Phê duyệt phát triển mỏ', epc: 'EPC', construction: 'Thi công', first_gas: 'Khí đầu tiên (First gas)', cod: 'Vận hành thương mại (COD)', ramp_up: 'Tăng sản lượng (Ramp-up)' };
  const msText = r => String(r.raw.milestone || r.raw.label || String(r.metric).replace(/^milestone:?/, '').replace(/_/g, ' ') || 'Mốc');
  const msShort = t => { const s = t.split(/[:(]/)[0].trim(); return s.length > 16 ? s.slice(0, 15) + '…' : s; };
  const pad2 = n => String(n).padStart(2, '0');
  /* khoảng thời gian theo độ chính xác công bố (date_precision): năm/quý/tháng vẽ thành khoảng, không gán ngày cụ thể */
  const msSpan = r => {
    const p = r.raw.date_precision || 'day', d = String(r.raw.date || r.end).slice(0, 10), y = +d.slice(0, 4), m = +d.slice(5, 7) || 1;
    if (p === 'year') return { date: y + '-01-01', end: y + '-12-31', txt: 'Năm ' + y };
    if (p === 'quarter') { const q0 = Math.floor((m - 1) / 3) * 3 + 1; return { date: y + '-' + pad2(q0) + '-01', end: y + '-' + pad2(q0 + 2) + '-' + pad2(new Date(y, q0 + 2, 0).getDate()), txt: 'Quý ' + Math.ceil(m / 3) + '/' + y }; }
    if (p === 'month') return { date: y + '-' + pad2(m) + '-01', end: y + '-' + pad2(m) + '-' + pad2(new Date(y, m, 0).getDate()), txt: 'Tháng ' + m + '/' + y };
    if (p === 'range' && r.raw.date_end) return { date: d, end: String(r.raw.date_end).slice(0, 10), txt: D.dateVi(d) + ' → ' + D.dateVi(String(r.raw.date_end).slice(0, 10)) };
    return { date: r.end, end: null, txt: D.dateVi(r.end) };
  };
  const msType = t0 => { const t = t0.replace(/\([^)]*\)/g, ' '); return /first oil/i.test(t) ? 'Dầu đầu tiên' : /^\s*(thi công|khởi công)/i.test(t) ? 'Thi công' : /first gas|dòng khí đầu tiên/i.test(t) ? 'Khí đầu tiên' : /FID/.test(t) ? 'FID' : /EPC/.test(t) ? 'Ký EPC' : /COD/.test(t) ? 'COD' : /FDP|phê duyệt/i.test(t) ? 'Duyệt FDP' : /thi công|khởi công|hàn mối/i.test(t) ? 'Thi công' : msShort(t0); };
  const msShortDate = (sp, d) => /^Năm/.test(sp.txt) ? d.slice(0, 4) : /^Quý/.test(sp.txt) ? sp.txt.replace('Quý ', 'Q') : /^Tháng/.test(sp.txt) ? pad2(+d.slice(5, 7)) + '/' + d.slice(2, 4) : sp.txt.slice(0, 5) + '/' + sp.txt.slice(8);
  G_.push({ id: 'g1', title: 'G1 · Tiến độ các dự án khí nội địa', span: 'full', time: false, build() {
    const l = D.obs({ status: 'any', where: r => r.ds === 'gas_project_milestones' }); if (!l.length) return null;
    const hasOld = l.some(r => r.raw.superseded === true), grp = r => r.asset + (/Ô Môn IV/.test(msText(r)) ? '|omon4' : '');
    const rows = [...D.groupBy(l, grp).entries()].map(([g, items]) => {
      const a = g.split('|')[0], down = g.endsWith('|omon4'), mk = items.map(r => { const sp = msSpan(r), t = msText(r), old = r.raw.superseded === true, ty = msType(t); return { date: sp.date, end: sp.end, txt: sp.txt, label: t, short: old ? '' : ty + ' ' + msShortDate(sp, sp.date), done: r.raw.completed != null ? !!r.raw.completed : r.status !== 'planned milestone', old, src: r.url ? 'Nguồn: ' + r.url.replace(/^https?:\/\//, '').slice(0, 48) : '' }; });
      return { label: down ? 'Ô Môn IV · nhà máy điện (hạ nguồn)' : D.assetName(a), sub: down ? 'không phải EPC/first gas của mỏ' : (D.assets()[a] || {}).operator || '', first: items.map(r => r.end).sort()[0], items: mk };
    }).sort((a, b) => (a.first < b.first ? -1 : 1));
    return { custom: host => D.gantt(host, { rows }), sources: D.sources(l), meta: D.meta(l), unit: '◆ đặc = đã hoàn thành · ◇ rỗng = kế hoạch công bố · thanh mờ = khoảng (quý/năm)' + (hasOld ? ' · ◇ mờ nét đứt = kế hoạch đã được thay' : ''), csvRows: [['Dự án', 'Mốc', 'Thời điểm', 'Trạng thái'], ...rows.flatMap(r => r.items.map(i => [r.label, i.label, i.txt, i.old ? 'Kế hoạch đã thay' : i.done ? 'Đã hoàn thành' : 'Kế hoạch']))] };
  } });
  const capObs = () => D.obs({ status: 'any', where: r => r.ds === 'gas_project_capacity' && /planned capacity/.test(r.status) });
  const CAPN = { pipeline_design_capacity: 'công suất đường ống', pipeline_design_capacity_qd338: 'công suất đường ống (QĐ 338/QĐ-TTg)', gas_plant_design_capacity_qd338: 'công suất nhà máy xử lý khí (QĐ 338/QĐ-TTg)', gsa_plateau_volume: 'sản lượng GSA (plateau)', planned_gas_supply: 'nguồn khí kế hoạch' };
  const capName = r => D.assetName(r.asset) + ' · ' + (CAPN[r.metric] || String(r.metric).replace(/_/g, ' '));
  const capUnit = (l, st) => { const us = [...new Set(l.map(r => r.unit))]; const u = us.includes(st.unit) ? st.unit : [...D.groupBy(l, r => r.unit).entries()].sort((a, b) => b[1].length - a[1].length)[0][0]; st.unit = u; return { u, ctl: us.length > 1 ? [{ id: 'unit', label: 'Đơn vị', options: us.map(x => ({ id: x, label: D.unitLabel(x) })) }] : [] }; };
  G_.push({ id: 'g2', title: 'G2 · Công suất nguồn khí nội địa mới (công suất thiết kế)', time: false, init: {}, build(st) {
    const l = capObs(); if (!l.length) return null; const { u, ctl } = capUnit(l, st), use = l.filter(r => r.unit === u), by = new Map(); use.forEach(r => by.set(r.asset + '|' + r.metric, r));
    const isR = r => r.raw.value_max != null && r.raw.value_min != null && r.raw.value == null, hi = r => (isR(r) ? +r.raw.value_max : r.v);
    const it = [...by.values()].sort((a, b) => hi(b) - hi(a)), unit = D.unitLabel(u), tr = it.map(r => (isR(r) ? fmt(+r.raw.value_min) + '–' + fmt(+r.raw.value_max) + ' ' + unit + ' (khoảng công bố)' : null));
    return { labels: it.map(capName), datasets: [
      { label: 'cận dưới', data: it.map(r => (isR(r) ? +r.raw.value_min : null)), type: 'bar', stack: 'c', color: 'rgba(0,0,0,0)', legend: false, notip: true },
      { label: 'Khoảng công suất công bố (cận dưới → cận trên)', data: it.map(r => (isR(r) ? +r.raw.value_max - +r.raw.value_min : null)), type: 'bar', stack: 'c', color: C.cl, hatch: true, tiponly: true, tip: tr },
      { label: 'Công suất thiết kế (kế hoạch)', data: it.map(r => (isR(r) ? null : r.v)), type: 'bar', stack: 'c', color: C.gas, hatch: true }
    ], stacked: true, horizontal: true, y: { title: unit }, sources: D.sources(use), meta: D.meta(use), unit, controls: ctl, h: Math.max(220, 60 + it.length * 34), note: 'Công suất thiết kế/kế hoạch, không phải sản lượng thực tế', csvRows: [['Dự án', 'Chỉ tiêu', 'Giá trị hoặc cận dưới', 'Cận trên', 'Đơn vị'], ...it.map(r => [D.assetName(r.asset), CAPN[r.metric] || r.metric, isR(r) ? r.raw.value_min : r.v, isR(r) ? r.raw.value_max : '', unit])] };
  } });
  G_.push({ id: 'g3', title: 'G3 · Công suất nguồn khí bổ sung (theo năm dự kiến vận hành)', time: false, init: {}, build(st) {
    const l = capObs(); if (!l.length) return null; const { u, ctl } = capUnit(l, st), use = l.filter(r => r.unit === u), yr = r => +(r.raw.target_year || r.raw.expected_year || r.raw.first_gas_year || 0);
    const dated = use.filter(r => yr(r) > 0); if (!dated.length) return null;
    const ys = [...new Set(dated.map(yr))].sort(), as = [...new Set(dated.map(r => r.asset + '|' + r.metric))];
    return { labels: ys.map(String), datasets: as.map((a, i) => ({ label: capName(dated.find(r => r.asset + '|' + r.metric === a)), data: ys.map(y => { const x = dated.filter(r => r.asset + '|' + r.metric === a && yr(r) === y); return x.length ? x.reduce((s, r) => s + r.v, 0) : null; }), type: 'bar', stack: 'c', color: C.palette[(i + 1) % C.palette.length], hatch: true })), stacked: true, y: { title: D.unitLabel(u) }, sources: D.sources(dated), meta: D.meta(dated), unit: D.unitLabel(u), controls: ctl, note: 'Công suất kế hoạch — tách biệt số thực hiện' };
  } });
  G_.push({ id: 'g5', title: 'G5 · Công suất hệ thống khí hiện hữu (công suất thiết kế, không phải khả năng cấp khí)', time: false, init: {}, build(st) {
    const l = D.obs({ status: 'any', where: r => r.ds === 'gas_system_capacity' }); if (!l.length) return null; const { u, ctl } = capUnit(l, st), use = l.filter(r => r.unit === u), unit = D.unitLabel(u);
    const it = use.slice().sort((a, b) => b.v - a.v), nm = { plant_max_capacity: 'công suất xử lý tối đa', pipeline_max_capacity: 'công suất vận chuyển tối đa' };
    return { labels: it.map(r => D.assetName(r.asset) + ' · ' + (nm[r.metric] || String(r.metric).replace(/_/g, ' ')) + ' (' + D.dateVi(r.end).slice(6) + ')'), datasets: [{ label: 'Công suất thiết kế', data: it.map(r => r.v), type: 'bar', color: C.gas }], horizontal: true, legend: false, y: { title: unit }, sources: D.sources(use), meta: D.meta(use), unit, controls: ctl, h: Math.max(180, 60 + it.length * 40), note: 'Công suất tối đa theo công bố, không phải lưu lượng thực tế hay khả năng cấp khí khả dụng' };
  } });
  G_.push({ id: 'g4', title: 'G4 · Sản lượng thực tế các mỏ mới', span: 'full', build() {
    const am = D.assets(), as = gasAssets(a => isField(a) && am[a] && am[a].first_production_date && String(am[a].first_production_date) >= '2020'); if (!as.length) return null;
    const ps = as.map((a, i) => panelFor(a, i)).filter(Boolean); if (!ps.length) return null;
    return { panels: ps.map(p => p.panel), layout: 'grid', sources: D.sources(ps.flatMap(p => p.s.list)), meta: D.meta(ps.flatMap(p => p.s.list)), panelH: 170, note: 'Chỉ mỏ có sản lượng thực hiện đã công bố sau first gas' };
  } });

  /* ================= mount ================= */
  window.GasDomestic = {
    mount(root) {
      root.innerHTML = ''; root.append(D.h('div', 'gas-sec-h', 'Tổng quan · KPI'));
      const kp = D.h('div', 'gas-kpi-wrap'); root.append(kp);
      const sections = [['B · Sản lượng khí toàn quốc', B], ['C · Khí về bờ & khả năng cấp khí', C_], ['D · Tracking theo bể dầu khí và cụm mỏ', D_], ['E · Theo dõi khí PM3–CAA', E_], ['F · Theo dõi khí Vietsovpetro', F_], ['G · Nguồn khí nội địa bổ sung', G_]].map(([t, defs]) => { const sec = D.section(t, defs); root.append(sec); return sec; });
      const render = () => { kp.innerHTML = ''; kp.append(kpis()); };
      render(); sections.forEach(s => s.cards.forEach(c => c.refresh()));
      D.onRange(render);
      const any = () => D.hasData(); if (!any()) { root.append(D.emptyNote('N/A — chưa có số liệu khí trong nước được xác minh trong data/gas-tracker.js.')); }
    }
  };
})();
