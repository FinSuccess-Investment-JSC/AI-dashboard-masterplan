/* Nguồn cung khí › LNG nhập khẩu: KPI + chart nhóm B–G. Mọi KPI/chart tự ẩn hoặc N/A khi chưa có số liệu xác minh (không demo).
   Dữ liệu: data/gas-supply/lng_*.json (xem data/gas-supply/reports/ui-core-api.md). Nhập khẩu hải quan ≠ mirror ≠ tiếp nhận ≠ tái hóa: không cộng chéo. */
(() => {
  'use strict';
  const D = window.GasCore; if (!D) return;
  const C = D.colors, { fmt, num } = D, FN = D.FREQ_LABEL;
  const FQ = ['monthly', 'quarterly', 'semiannual', 'annual'];
  const MS = Array.from({ length: 12 }, (_, i) => 'T' + (i + 1));
  const UL = { kt: 'nghìn tấn', musd: 'triệu USD', 'usd/t': 'USD/tấn', t: 'tấn', '%': '%' };
  const ul = u => UL[u] || D.unitLabel(u);
  const last = a => a[a.length - 1];

  D.alias = Object.assign(D.alias, {
    lng_vol: ['lng_import_volume'], lng_val: ['lng_import_value'], lng_uv: ['lng_import_unit_value'],
    lng_receipt: ['lng_cargo_received_tonnes'], lng_regas: ['lng_regasified_volume']
  });

  /* nhãn tiếng Việt cho kho cảng mới (UI-D, 06/12/2026); viAsset là bảng dùng chung của lõi */
  Object.assign(D.viAsset || {}, { terminal_son_my: 'LNG Sơn Mỹ', terminal_vung_ang: 'LNG Vũng Áng' });
  const srcName = u => { const s = String(u || ''); return /pvgas/i.test(s) ? 'PV GAS' : /chinhphu|congbao/i.test(s) ? 'QĐ 338/QĐ-TTg' : /giignl/i.test(s) ? 'GIIGNL' : /agplng/i.test(s) ? 'AG&P LNG' : /petrovietnam/i.test(s) ? 'Petrovietnam' : (s.match(/\/\/(?:www\.)?([^/]+)/) || [, 'nguồn'])[1]; };

  /* ---------- helpers ---------- */
  function ser(ds, metric, asset, freq, where) {
    const list = D.oneUnit(D.obs({ ds, metric: D.resolve(metric), asset, freq, where, exact: true })); if (!list.length) return null;
    const keys = D.axis(list.map(r => r.k), freq), map = D.toMap(list), l = last(list);
    return { list, keys, map, vals: D.align(map, keys), unit: ul(l.unit), unitRaw: l.unit, freq, meta: D.meta(list), src: D.sources(list) };
  }
  const win = keys => { const c = D.clipKeys(keys); if (!c.length) return { keys: [], cut: () => [] }; const i0 = keys.indexOf(c[0]); return { keys: c, cut: a => a.slice(i0, i0 + c.length) }; };
  const lbls = (keys, f) => keys.map(k => D.label(k, f));
  const mk = (s, extra) => ({ sources: s.src, meta: s.meta, unit: s.unit, ...extra });
  const cnt = a => a.filter(num).length;
  const world = (metric) => ser('lng_imports_monthly', metric, 'vn_total', 'monthly');
  const isoOf = a => String(a).replace(/^(partner_|reporter_|country_)/, '').toLowerCase();
  const nameOf = r => (r.raw && (r.raw.partner_name || r.raw.reporter_name || r.raw.country_name)) || D.assetName(r.asset) || isoOf(r.asset).toUpperCase();
  const toKt = u => ({ kt: 1, t: 1e-3, kg: 1e-6, mt: 1e3 }[String(u).toLowerCase()]);
  const yoyAt = (map, k) => { const p = map.get(D.addM(k, -12)), v = map.get(k); return num(v) && num(p) && p !== 0 ? (v / p - 1) * 100 : null; };
  const momAt = (map, k) => { const p = map.get(D.addM(k, -1)), v = map.get(k); return num(v) && num(p) && p !== 0 ? (v / p - 1) * 100 : null; };

  /* nhập khẩu theo nước xuất xứ: {assets (giảm dần theo tổng), maps, unit, list} */
  function partners(metric) {
    const list = D.oneUnit(D.obs({ ds: 'lng_imports_by_origin', metric: D.resolve(metric), assetPrefix: 'partner_', freq: 'monthly', exact: true })); if (!list.length) return null;
    const by = D.groupBy(list, r => r.asset), maps = new Map(), names = new Map(), tot = new Map();
    by.forEach((rows, a) => { maps.set(a, D.toMap(rows)); names.set(a, nameOf(rows[0])); tot.set(a, rows.reduce((s, r) => s + (num(r.v) ? r.v : 0), 0)); });
    const assets = [...by.keys()].sort((a, b) => tot.get(b) - tot.get(a));
    const keys = D.axis(list.map(r => r.k), 'monthly');
    return { list, assets, maps, names, keys, unit: ul(last(list).unit), unitRaw: last(list).unit, src: D.sources(list), meta: D.meta(list) };
  }
  const partVol = () => { const p = partners('lng_vol'); return p && p.assets.length >= 1 ? p : null; };
  const colorOf = i => C.palette[(i + 4) % C.palette.length];
  const aggMap = (m, f) => (f === 'monthly' ? m : D.aggregate(m, f));
  const aggCtl = [{ id: 'freq', label: 'Tần suất', options: [['monthly', 'Tháng'], ['quarterly', 'Quý'], ['annual', 'Năm']].map(([id, label]) => ({ id, label })) }];
  const topSplit = (p, n) => ({ top: p.assets.slice(0, n), rest: p.assets.slice(n) });

  /* ================= KPI ================= */
  function kpis() {
    const g = D.h('div', 'gas-kpis'), out = [], vol = world('lng_vol'), uv = world('lng_uv');
    const NA = label => out.push({ label });
    if (vol) {
      const l = last(vol.list), sp = vol.vals.slice(-24);
      out.push({ label: 'LNG nhập khẩu tháng gần nhất (hải quan)', value: l.v, unit: vol.unit, dec: 1, period: D.label(l.k, 'monthly') + (l.status === 'official preliminary' ? ' · sơ bộ' : ''), deltas: [{ l: 'so cùng kỳ', v: yoyAt(vol.map, l.k) }, { l: 'so tháng trước', v: momAt(vol.map, l.k) }], spark: sp, source: vol.src[0], color: C.lng });
      // YTD: cần đủ mọi tháng từ T1 đến tháng cuối
      const y = l.k.slice(0, 4), m = +l.k.slice(5), mons = Array.from({ length: m }, (_, i) => y + '-' + String(i + 1).padStart(2, '0')), cur = mons.map(k => vol.map.get(k));
      if (cur.every(num)) {
        const s = cur.reduce((a, b) => a + b, 0), pr = mons.map(k => vol.map.get(D.addM(k, -12))), ps = pr.every(num) ? pr.reduce((a, b) => a + b, 0) : null;
        out.push({ label: 'LNG nhập khẩu YTD', value: s, unit: vol.unit, dec: 1, period: 'T1–T' + m + '/' + y, deltas: [{ l: 'so cùng kỳ', v: num(ps) && ps ? (s / ps - 1) * 100 : null }], source: vol.src[0], color: C.lng });
      } else NA('LNG nhập khẩu YTD');
      const t = D.sumWin(vol.vals, 12), n = t.length - 1;
      if (num(t[n]) && last(vol.list).k === vol.keys[n]) out.push({ label: 'LNG nhập khẩu TTM', value: t[n], unit: vol.unit, dec: 1, period: D.label(vol.keys[n - 11], 'monthly') + '–' + D.label(vol.keys[n], 'monthly'), deltas: [{ l: 'so cùng kỳ', v: num(t[n - 12]) && t[n - 12] ? (t[n] / t[n - 12] - 1) * 100 : null }], spark: t.slice(-24), source: vol.src[0], color: C.lng });
      else NA('LNG nhập khẩu TTM');
    } else { NA('LNG nhập khẩu tháng gần nhất (hải quan)'); NA('LNG nhập khẩu YTD'); NA('LNG nhập khẩu TTM'); }
    if (uv) { const l = last(uv.list); out.push({ label: 'Giá nhập khẩu bình quân tháng (đơn giá hải quan)', value: l.v, unit: uv.unit, dec: 0, period: D.label(l.k, 'monthly'), deltas: [{ l: 'so cùng kỳ', v: yoyAt(uv.map, l.k) }, { l: 'so tháng trước', v: momAt(uv.map, l.k) }], spark: uv.vals.slice(-24), source: uv.src[0], color: C.lng }); } else NA('Giá nhập khẩu bình quân tháng (đơn giá hải quan)');
    // Hàng 2
    const ev = receipts();
    if (ev.length) {
      const e = last(ev), age = (Date.now() - Date.parse(e.d)) / 864e5;
      if (age <= 30) { const t = ev.filter(x => Date.parse(x.d) > Date.now() - 30 * 864e5).reduce((s, x) => s + x.kt, 0); out.push({ label: 'LNG tiếp nhận đã xác nhận trong 30 ngày (chưa đầy đủ)', value: t, unit: 'nghìn tấn', dec: 1, period: '30 ngày gần nhất · chỉ lô đã xác nhận', source: ev[0].src, color: C.lng }); } else NA('LNG tiếp nhận đã xác nhận trong 30 ngày (chưa đầy đủ)');
    } else NA('LNG tiếp nhận đã xác nhận trong 30 ngày (chưa đầy đủ)');
    const rg = D.obs({ ds: 'lng_regasified_volume', exact: false }).filter(r => num(r.v));
    if (rg.length) { const l = last(rg.slice().sort((a, b) => (a.end < b.end ? -1 : 1))); out.push({ label: 'LNG tái hóa gần nhất', value: l.v, unit: ul(l.unit), dec: 0, period: (l.freq === 'ytd' ? 'lũy kế đến ' : '') + D.label(l.k, 'monthly'), source: D.sources([l])[0], color: C.lng }); } else NA('LNG tái hóa gần nhất');
    const sh = D.obs({ ds: 'gas_supply_derived_metrics', metric: 'lng_share_of_gas_supplied_pct', exact: true }).filter(r => num(r.v));
    if (sh.length) { const l = last(sh); out.push({ label: 'Tỷ trọng LNG tái hóa trong tổng khí cung cấp', value: l.v, unit: '%', dec: 1, period: (l.freq === 'ytd' ? 'lũy kế đến ' : '') + D.label(l.k, 'monthly') + ' · ' + (l.asset === 'se_region' ? 'Đông Nam Bộ' : D.assetName(l.asset)), source: D.sources([l])[0], color: C.lng }); } else NA('Tỷ trọng LNG tái hóa trong tổng khí cung cấp');
    const rr = D.obs({ ds: 'lng_replacement_metrics', where: r => /ratio/i.test(r.metric) }).filter(r => num(r.v));
    if (rr.length) { const l = last(rr); out.push({ label: 'Tỷ lệ LNG bù đắp khí nội địa', value: l.v, unit: '%', dec: 0, period: D.label(l.k, 'monthly'), spark: rr.map(r => r.v).slice(-24), source: D.sources([l])[0], color: C.lng }); } else NA('LNG Replacement Ratio');
    out.forEach(k => g.append(D.kpi(k)));
    return g;
  }

  /* ================= B. Import tracker ================= */
  const B = [];
  B.push({ id: 'l-b1', title: 'LNG nhập khẩu Việt Nam theo tháng (HS 271111)', build() {
    const s = world('lng_vol'); if (!s || cnt(s.vals) < 2) return null; const w = win(s.keys);
    return mk(s, { labels: lbls(w.keys, 'monthly'), datasets: [{ label: 'LNG nhập khẩu', data: w.cut(s.vals), type: 'bar', color: C.lng }, { label: 'MA3', data: w.cut(D.ma(s.vals, 3)), color: C.gas, width: 2 }], y: { title: s.unit }, note: 'Cơ sở hải quan (Comtrade), khối lượng tịnh' });
  } });
  B.push({ id: 'l-b2', title: 'Tăng trưởng LNG nhập khẩu', init: { mode: 'yoy' }, build(st) {
    const s = world('lng_vol'); if (!s || cnt(s.vals) < 2) return null; const w = win(s.keys), m = st.mode;
    const arr = m === 'mom' ? D.yoy(s.vals, 1) : m === 'abs' ? D.chg(s.vals, 12) : D.yoy(s.vals, 12); if (!arr.some(num)) return null;
    return mk(s, { labels: lbls(w.keys, 'monthly'), datasets: [{ label: m === 'mom' ? 'MoM %' : m === 'abs' ? 'Thay đổi tuyệt đối YoY' : 'YoY %', data: w.cut(arr), type: 'bar', posneg: true, color: C.pos }], y: { title: m === 'abs' ? s.unit : '%', pct: m !== 'abs' }, ref: [{ y: 0, color: C.base }], unit: m === 'abs' ? s.unit : '%', controls: [{ id: 'mode', options: [{ id: 'yoy', label: 'So cùng kỳ (%)' }, { id: 'mom', label: 'So tháng trước (%)' }, { id: 'abs', label: 'Δ tuyệt đối YoY' }] }], note: 'Kỳ trước bằng 0 hoặc thiếu: không tính %' });
  } });
  B.push({ id: 'l-b3', title: 'LNG nhập khẩu 12 tháng liên tiếp (TTM)', build() {
    const s = world('lng_vol'); if (!s) return null; const t = D.sumWin(s.vals, 12); if (!t.some(num)) return null; const w = win(s.keys);
    return mk(s, { labels: lbls(w.keys, 'monthly'), datasets: [{ label: 'TTM', data: w.cut(t), color: C.lng, fill: true, width: 2 }], y: { title: s.unit, zero: false }, note: 'Chỉ tính khi đủ 12 tháng liên tiếp' });
  } });
  const yearsOf = keys => [...new Set(keys.map(k => k.slice(0, 4)))];
  const seasonal = (id, title, cumulative) => ({ id, title, build(st) {
    const s = world('lng_vol'); if (!s || cnt(s.vals) < 2) return null; const ys = yearsOf(s.list.map(r => r.k)); if (!ys.length) return null;
    if (!st.years) st.years = ys.slice(-4);
    const ds = ys.filter(y => st.years.includes(y)).map((y, i, a) => {
      let run = 0, broken = false;
      const data = Array.from({ length: 12 }, (_, m) => {
        const v = s.map.get(y + '-' + String(m + 1).padStart(2, '0'));
        if (!cumulative) return num(v) ? v : null;
        if (broken || !num(v)) { broken = true; return null; } run += v; return run;
      });
      const cur = y === last(ys);
      return { label: y, data, color: cur ? C.lng : C.palette[(ys.indexOf(y) + 1) % C.palette.length], width: cur ? 3 : 1.6, point: true };
    });
    if (!ds.length) return null;
    return mk(s, { labels: MS, datasets: ds, y: { title: s.unit }, controls: [{ id: 'years', label: 'Năm', multi: true, options: ys.map(y => ({ id: y, label: y })) }], time: false, note: cumulative ? 'Lũy kế dừng khi thiếu tháng' : '' });
  }, time: false });
  B.push(seasonal('l-b4', 'LNG nhập khẩu lũy kế từ đầu năm (YTD)', true));
  B.push(seasonal('l-b5', 'LNG nhập khẩu theo mùa vụ (so sánh các năm)', false));
  B.push({ id: 'l-b6', title: 'Kim ngạch LNG nhập khẩu', build() {
    const s = world('lng_val'); if (!s || cnt(s.vals) < 2) return null; const w = win(s.keys);
    return mk(s, { labels: lbls(w.keys, 'monthly'), datasets: [{ label: 'Kim ngạch nhập khẩu', data: w.cut(s.vals), type: 'bar', color: C.lng }], y: { title: s.unit }, legend: false });
  } });
  B.push({ id: 'l-b7', title: 'Đơn giá nhập khẩu LNG bình quân (không phải giá spot/JKM)', build() {
    const s = world('lng_uv'); if (!s || cnt(s.vals) < 2) return null; const w = win(s.keys);
    return mk(s, { labels: lbls(w.keys, 'monthly'), datasets: [{ label: 'Đơn giá nhập khẩu = giá trị USD / khối lượng tịnh', data: w.cut(s.vals), color: C.lng, width: 2.2 }], y: { title: s.unit, zero: false }, note: 'Giá trị ÷ khối lượng hải quan' });
  } });
  B.push({ id: 'l-b8', title: 'Cầu nối kim ngạch LNG nhập khẩu (khối lượng, đơn giá)', init: { mode: 'year' }, build(st) {
    const v = world('lng_vol'), x = world('lng_val'); if (!v || !x) return null;
    const both = k => num(v.map.get(k)) && num(x.map.get(k)), mons = [...v.map.keys()].filter(both).sort();
    let a, b, p0, p1, lab0, lab1;
    const full = y => Array.from({ length: 12 }, (_, i) => y + '-' + String(i + 1).padStart(2, '0')).every(both);
    const years = yearsOf(mons).filter(y => full(y) && full(String(+y - 1)));
    const sum = (m, ks) => ks.reduce((s, k) => s + m.get(k), 0), ks = y => Array.from({ length: 12 }, (_, i) => y + '-' + String(i + 1).padStart(2, '0'));
    let mode = st.mode; if (mode === 'year' && !years.length) mode = 'month';
    if (mode === 'year') { const y = years.includes(st.y) ? st.y : last(years); st.y = y; const y0 = String(+y - 1); a = { Q: sum(v.map, ks(y0)), V: sum(x.map, ks(y0)) }; b = { Q: sum(v.map, ks(y)), V: sum(x.map, ks(y)) }; lab0 = y0; lab1 = y; }
    else { const k1 = last(mons.filter(k => both(D.addM(k, -12)))); if (!k1) return null; const k0 = D.addM(k1, -12); a = { Q: v.map.get(k0), V: x.map.get(k0) }; b = { Q: v.map.get(k1), V: x.map.get(k1) }; lab0 = D.label(k0, 'monthly'); lab1 = D.label(k1, 'monthly'); }
    if (!(a.Q > 0)) return null;
    const P0 = a.V / a.Q, P1 = b.V / b.Q, dQ = b.Q - a.Q, dP = P1 - P0, steps = [{ label: 'Kim ngạch ' + lab0, v: a.V, total: true, color: C.base }, { label: 'Hiệu ứng khối lượng', v: dQ * P0 }, { label: 'Hiệu ứng đơn giá', v: dP * a.Q }, { label: 'Tương tác', v: dP * dQ }, { label: 'Kim ngạch ' + lab1, v: b.V, total: true, color: C.lng }];
    const ctl = [{ id: 'mode', options: [{ id: 'year', label: 'Năm', off: !years.length }, { id: 'month', label: 'Tháng so cùng kỳ' }] }];
    if (mode === 'year' && years.length > 1) ctl.push({ id: 'y', options: years.map(y => ({ id: y, label: y })) });
    return { custom: host => D.waterfall(host, { steps, unit: 'triệu USD' }), controls: ctl, sources: x.src, meta: x.meta, unit: 'triệu USD', period: lab0 + ' → ' + lab1, note: 'Phân rã: hiệu ứng KL = ΔQ×P₀; đơn giá = ΔP×Q₀; tương tác = ΔQ×ΔP', csvRows: [['Bước', 'Triệu USD'], ...steps.map(s => [s.label, s.v])] };
  } });

  B.push({ id: 'l-b9', title: 'LNG nhập khẩu Việt Nam theo năm — nguồn thứ ba (GIIGNL, không phải số hải quan)', time: false, build() {
    const s = ser('lng_imports_thirdparty', 'lng_import_volume_giignl', 'vn_total', 'annual'); if (!s || !cnt(s.vals)) return null;
    return mk(s, { labels: lbls(s.keys, 'annual'), datasets: [{ label: 'LNG nhập khẩu (GIIGNL)', data: s.vals, type: 'bar', color: C.lng }], y: { title: s.unit }, legend: false, note: 'GIIGNL làm tròn 0,1 triệu tấn; series riêng, không cộng với số hải quan/mirror (Comtrade chưa có số Việt Nam từ 2024)' });
  } });

  B.push({ id: 'l-b10', title: 'Cơ cấu nguồn LNG nhập khẩu Việt Nam theo năm (GIIGNL, không phải số hải quan)', time: false, build() {
    const rows = D.oneUnit(D.obs({ ds: 'lng_imports_thirdparty', metric: 'lng_import_volume_giignl_by_origin', assetPrefix: 'partner_', freq: 'annual', exact: true }).filter(r => num(r.v))); if (rows.length < 2) return null;
    const keys = D.axis(rows.map(r => r.k), 'annual'), by = D.groupBy(rows, r => r.asset), as = [...by.keys()].sort((a, b) => by.get(b).reduce((s, r) => s + r.v, 0) - by.get(a).reduce((s, r) => s + r.v, 0));
    return { labels: lbls(keys, 'annual'), datasets: as.map((a, i) => ({ label: D.assetName(a), data: D.align(D.toMap(by.get(a)), keys), type: 'bar', stack: 's', color: colorOf(i) })), stacked: true, y: { title: ul(last(rows).unit) }, sources: D.sources(rows), meta: D.meta(rows), unit: ul(last(rows).unit), note: 'GIIGNL làm tròn 0,1 triệu tấn, theo nguồn cung (nước/khu vực xuất xứ trong ma trận GIIGNL) — không phải số hải quan, không cộng với mirror' };
  } });

  /* ================= C. Origin ================= */
  const C_ = [];
  const stackDs = (p, map, f, n) => {
    const { top, rest } = topSplit(p, n), maps = top.map(a => map(a)), ds = top.map((a, i) => ({ label: p.names.get(a), asset: a, m: maps[i], color: colorOf(i) }));
    if (rest.length) { const m = new Map(); p.keys.forEach(k => { let s = 0, any = false; rest.forEach(a => { const v = p.maps.get(a).get(k); if (num(v)) { s += v; any = true; } }); if (any) m.set(k, s); }); ds.push({ label: 'Nước khác', m: aggMap(m, f), color: C.base }); }
    return ds;
  };
  C_.push({ id: 'l-c1', title: 'LNG nhập khẩu theo quốc gia (đối tác hải quan)', init: { freq: 'monthly' }, build(st) {
    const p = partVol(); if (!p) return null; const f = ['monthly', 'quarterly', 'annual'].includes(st.freq) ? st.freq : 'monthly', ds = stackDs(p, a => aggMap(p.maps.get(a), f), f, 6);
    const all = new Set(); ds.forEach(d => d.m.forEach((v, k) => all.add(k))); const keys = D.axis([...all], f); if (!keys.length) return null; const w = win(keys);
    return { labels: lbls(w.keys, f), datasets: ds.map(d => ({ label: d.label, data: w.cut(D.align(d.m, keys)), type: 'bar', stack: 's', color: d.color })), stacked: true, y: { title: p.unit }, sources: p.src, meta: p.meta, unit: p.unit, controls: aggCtl, note: 'Quốc gia lấy động từ dữ liệu gốc; quý/năm chỉ khi đủ tháng' };
  } });
  C_.push({ id: 'l-c2', title: 'Cơ cấu nước xuất xứ LNG nhập khẩu', init: { freq: 'monthly' }, build(st) {
    const p = partVol(); if (!p) return null; const f = ['monthly', 'quarterly', 'annual'].includes(st.freq) ? st.freq : 'monthly', ds = stackDs(p, a => aggMap(p.maps.get(a), f), f, 6);
    const all = new Set(); ds.forEach(d => d.m.forEach((v, k) => all.add(k))); const keys = D.axis([...all], f); if (!keys.length) return null; const w = win(keys);
    const tot = keys.map(k => ds.reduce((s, d) => s + (num(d.m.get(k)) ? d.m.get(k) : 0), 0));
    return { labels: lbls(w.keys, f), datasets: ds.map(d => ({ label: d.label, data: w.cut(keys.map((k, i) => (num(d.m.get(k)) && tot[i] > 0 ? d.m.get(k) / tot[i] * 100 : null))), type: 'bar', stack: 's', color: d.color })), stacked: true, y: { title: '% tổng nhập khẩu theo đối tác', pct: true, max: 100 }, sources: p.src, meta: p.meta, unit: '%', controls: aggCtl };
  } });
  C_.push({ id: 'l-c3', title: 'Bản đồ nhiệt nhà cung cấp LNG theo tháng', span: 'full', init: { mode: 'abs' }, build(st) {
    const p = partVol(); if (!p) return null; const w = win(p.keys), ks = w.keys.slice(-36); if (!ks.length) return null;
    const as = p.assets.slice(0, 10), tot = ks.map(k => p.assets.reduce((s, a) => s + (num(p.maps.get(a).get(k)) ? p.maps.get(a).get(k) : 0), 0)), sh = st.mode === 'share';
    const rows = as.map(a => ({ label: p.names.get(a), cells: ks.map((k, i) => { const v = p.maps.get(a).get(k); if (!num(v)) return null; return sh ? (tot[i] > 0 ? { v: v / tot[i] * 100, text: (v / tot[i] * 100).toFixed(0) + '%' } : null) : { v, text: fmt(v, v < 10 ? 1 : 0) }; }) }));
    return { custom: host => D.heatmap(host, { rows, cols: ks.map(k => D.label(k, 'monthly')), unit: sh ? '% tổng' : p.unit, scheme: 'amber' }), controls: [{ id: 'mode', options: [{ id: 'abs', label: 'Nghìn tấn' }, { id: 'share', label: 'Tỷ trọng' }] }], sources: p.src, meta: p.meta, unit: sh ? '% tổng nhập khẩu' : p.unit, csvRows: [['Quốc gia', ...ks], ...rows.map(r => [r.label, ...r.cells.map(c => (c ? c.v : ''))])] };
  } });
  C_.push({ id: 'l-c4', title: 'Đơn giá nhập khẩu LNG theo nước xuất xứ', build() {
    const p = partners('lng_uv'); if (!p) return null; const keep = p.assets.filter(a => p.maps.get(a).size >= 6); if (!keep.length) return null; const w = win(p.keys);
    return { labels: lbls(w.keys, 'monthly'), datasets: keep.map((a, i) => ({ label: p.names.get(a), data: w.cut(D.align(p.maps.get(a), p.keys)), color: colorOf(i), width: 2 })), y: { title: p.unit, zero: false }, sources: p.src, meta: p.meta, unit: p.unit, note: 'Ẩn đối tác có dưới 6 tháng số liệu' };
  } });
  C_.push({ id: 'l-c5', title: 'Mức tập trung nhà cung cấp LNG', build() {
    const p = partVol(); if (!p) return null; const th = [], t1 = [], t3 = [], hh = [];
    p.keys.forEach(k => { const vs = p.assets.map(a => p.maps.get(a).get(k)).filter(v => num(v) && v > 0).sort((a, b) => b - a), t = vs.reduce((a, b) => a + b, 0); if (!t) { t1.push(null); t3.push(null); hh.push(null); return; } t1.push(vs[0] / t * 100); t3.push(vs.slice(0, 3).reduce((a, b) => a + b, 0) / t * 100); hh.push(vs.reduce((s, v) => s + Math.pow(v / t * 100, 2), 0)); });
    if (cnt(t1) < 2) return null; const w = win(p.keys);
    return { labels: lbls(w.keys, 'monthly'), datasets: [{ label: 'Nhà cung cấp lớn nhất (%)', data: w.cut(t1), color: C.lng, width: 2 }, { label: '3 nhà cung cấp lớn nhất (%)', data: w.cut(t3), color: C.gas, width: 2 }, { label: 'Chỉ số HHI (0–10.000)', data: w.cut(hh), color: C.mtc, y: 'y2', dash: [5, 3], width: 2 }], y: { title: '% tổng', pct: true, max: 100 }, y2: { title: 'HHI' }, sources: p.src, meta: p.meta, unit: '% / HHI', note: 'Tính từ cơ cấu đối tác thực tế' };
  } });
  C_.push({ id: 'l-c6', title: 'Dòng thương mại LNG (quốc gia → Việt Nam)', span: 'full', time: false, init: {}, build(st) {
    const p = partVol(); if (!p) return null; const ys = yearsOf(p.keys).filter(y => p.assets.some(a => p.maps.get(a).has(y + '-01') || [...p.maps.get(a).keys()].some(k => k.startsWith(y))));
    const y = ys.includes(st.y) ? st.y : last(ys); st.y = y;
    const tots = p.assets.map(a => ({ a, v: [...p.maps.get(a).entries()].filter(([k]) => k.startsWith(y)).reduce((s, [, v]) => s + (num(v) ? v : 0), 0) })).filter(x => x.v > 0); if (!tots.length) return null;
    return { custom: host => D.sankey(host, { cols: [tots.map((x, i) => ({ id: x.a, label: p.names.get(x.a), color: colorOf(i) })), [{ id: 'vn', label: 'Việt Nam', color: C.lng }]], links: tots.map((x, i) => ({ s: x.a, t: 'vn', v: x.v, color: colorOf(i) })), unit: p.unit, fmt: v => fmt(v, 0) }), controls: ys.length > 1 ? [{ id: 'y', label: 'Năm', options: ys.map(v => ({ id: v, label: v })) }] : [], sources: p.src, meta: p.meta, unit: p.unit + ' · năm ' + y, note: 'Chỉ nhánh nước → Việt Nam; chưa có dữ liệu xác nhận cả xuất xứ và kho cảng', csvRows: [['Quốc gia', p.unit], ...tots.map(x => [p.names.get(x.a), x.v])] };
  } });

  /* ================= D. Mirror ================= */
  const D_ = [];
  function mirror() {
    const all = D.obs({ ds: 'lng_mirror_exports', freq: 'monthly' }).filter(r => num(r.v)); if (!all.length) return null;
    const ms = D.groupBy(all, r => r.metric), pick = ms.has('lng_mirror_export_volume') ? 'lng_mirror_export_volume' : [...ms.keys()].find(m => /volume|quantity|qty|weight|net/i.test(m) && !/mmcf/i.test(m)); if (!pick) return null;
    const rows = D.oneUnit(ms.get(pick)), f = toKt(last(rows).unit); if (!f) return null;
    const bySrc = D.groupBy(rows, r => r.asset + '|' + r.src), best = new Map();
    bySrc.forEach((l, key) => { const a = key.split('|')[0]; if (!best.has(a) || best.get(a).length < l.length) best.set(a, l); });
    const assets = [...best.keys()], maps = new Map(), names = new Map();
    best.forEach((l, a) => { const m = new Map(); l.forEach(r => m.set(r.k, r.v * f)); maps.set(a, m); names.set(a, nameOf(l[0])); });
    assets.sort((a, b) => maps.get(b).size - maps.get(a).size);
    return { assets, maps, names, keys: D.axis(rows.map(r => r.k), 'monthly'), list: rows, src: D.sources(rows), meta: D.meta(rows), best };
  }
  D_.push({ id: 'l-d1', title: 'Xuất khẩu LNG sang Việt Nam (mirror — số liệu phía đối tác, series riêng)', build() {
    const m = mirror(); if (!m) return null; const w = win(m.keys), as = m.assets.slice(0, 8);
    return { labels: lbls(w.keys, 'monthly'), datasets: as.map((a, i) => ({ label: m.names.get(a), data: w.cut(D.align(m.maps.get(a), m.keys)), type: 'bar', stack: 's', color: colorOf(i) })), stacked: true, y: { title: 'nghìn tấn' }, sources: m.src, meta: m.meta, unit: 'nghìn tấn', note: 'Không cộng vào nhập khẩu của Việt Nam' };
  } });
  D_.push({ id: 'l-d4', title: 'Xuất khẩu LNG sang Việt Nam theo năm (WITS/Comtrade, phía nước xuất khai báo)', time: false, build() {
    const rows = D.oneUnit(D.obs({ ds: 'lng_mirror_exports', metric: 'lng_mirror_export_volume', freq: 'annual', exact: true, where: r => r.src === 'wits_comtrade_annual' && num(r.v) })); if (rows.length < 2) return null;
    const k = toKt(last(rows).unit); if (!k) return null;
    const keys = D.axis(rows.map(r => r.k), 'annual'), by = D.groupBy(rows, r => r.asset), as = [...by.keys()].sort((a, b) => by.get(b).reduce((s, r) => s + r.v, 0) - by.get(a).reduce((s, r) => s + r.v, 0));
    return { labels: lbls(keys, 'annual'), datasets: as.map((a, i) => ({ label: D.assetName(a), data: D.align(new Map([...D.toMap(by.get(a))].map(([x, v]) => [x, v * k])), keys), type: 'bar', stack: 's', color: colorOf(i) })), stacked: true, y: { title: 'nghìn tấn' }, sources: D.sources(rows), meta: D.meta(rows), unit: 'nghìn tấn', note: 'Số do nước xuất khẩu khai báo (HS 271111), có thể lệch kỳ so với số nhập khẩu của Việt Nam do thời gian vận chuyển và khai báo hải quan; năm không có hàng của một nước = chưa có số, không phải 0; series riêng, không cộng vào nhập khẩu của Việt Nam' };
  } });
  D_.push({ id: 'l-d2', title: 'Xuất khẩu LNG của Mỹ sang Việt Nam (EIA)', build() {
    const rows = D.obs({ ds: 'lng_mirror_exports', freq: 'monthly', where: r => r.src === 'eia' && num(r.v) }); if (rows.length < 2) return null;
    const l = D.oneUnit(rows), keys = D.axis(l.map(r => r.k), 'monthly'), map = D.toMap(l), w = win(keys), u = last(l).unit;
    return { labels: lbls(w.keys, 'monthly'), datasets: [{ label: 'Xuất khẩu LNG Mỹ → Việt Nam', data: w.cut(D.align(map, keys)), type: 'bar', color: C.gas }], y: { title: u }, legend: false, sources: D.sources(l), meta: D.meta(l), unit: u, note: 'Giữ nguyên đơn vị gốc EIA' };
  } });
  D_.push({ id: 'l-d3', title: 'Nhập khẩu (Việt Nam báo) so với xuất khẩu phía đối tác (mirror)', init: {}, build(st) {
    const m = mirror(), p = partVol(); if (!m || !p) return null;
    const pm = new Map(p.assets.map(a => [isoOf(a), a])), common = m.assets.filter(a => pm.has(isoOf(a))); if (!common.length) return null;
    const a = common.includes(st.p) ? st.p : common[0]; st.p = a; const imp = p.maps.get(pm.get(isoOf(a))), mir = m.maps.get(a);
    const ks = D.axis([...imp.keys(), ...mir.keys()], 'monthly'), w = win(ks);
    const k = toKt(p.unitRaw); if (!k) return null;
    return { labels: lbls(w.keys, 'monthly'), datasets: [{ label: 'Việt Nam báo cáo nhập khẩu', data: w.cut(D.align(new Map([...imp].map(([x, v]) => [x, v * k])), ks)), type: 'bar', color: C.lng }, { label: 'Đối tác báo cáo xuất khẩu', data: w.cut(D.align(mir, ks)), type: 'bar', color: C.gas }], y: { title: 'nghìn tấn' }, controls: [{ id: 'p', label: 'Đối tác', options: common.map(x => ({ id: x, label: m.names.get(x) })) }], sources: [...p.src, ...m.src], meta: p.meta, unit: 'nghìn tấn', note: 'Hai cơ sở ghi nhận có thể lệch kỳ do thời gian vận chuyển và khai báo hải quan' };
  } });

  /* ================= E. Confirmed receipts ================= */
  function receipts() {
    return D.obs({ ds: 'lng_confirmed_receipts', metric: 'lng_cargo_received_tonnes', exact: true }).filter(r => num(r.v)).map(r => ({ d: String(r.end).slice(0, 10), kt: r.v * (toKt(r.unit) || 1e-3), asset: r.asset, src: D.sources([r])[0], r })).sort((a, b) => (a.d < b.d ? -1 : 1));
  }
  const evSrc = ev => D.sources(ev.map(e => e.r)), evMeta = ev => D.meta(ev.map(e => e.r));
  const monthsBetween = (a, b) => D.axis([a.slice(0, 7), b.slice(0, 7)], 'monthly');
  const monthEnd = k => { const [y, m] = k.split('-').map(Number); return Date.UTC(y, m, 0); };
  const NOTE_E = 'Tiếp nhận đã xác nhận: chỉ các lô đã xác nhận công khai, chưa đầy đủ — không phải tổng nhập khẩu quốc gia';
  const E_ = [];
  E_.push({ id: 'l-e1', title: 'Lô LNG tiếp nhận đã xác nhận (theo ngày giao nhận, chưa đầy đủ)', time: false, build() {
    const ev = receipts(); if (!ev.length) return null;
    return { labels: ev.map(e => e.d), datasets: [{ label: 'Khối lượng lô đã xác nhận', data: ev.map(e => e.kt), type: 'bar', color: C.lng, tip: ev.map(e => D.assetName(e.asset) + (/gần|khoảng|~/i.test(String((e.r.raw && e.r.raw.note) || '')) ? ' · nguồn nêu "gần/khoảng", khối lượng thực nhận chưa công bố' : '')) }], y: { title: 'nghìn tấn' }, legend: false, sources: evSrc(ev), meta: evMeta(ev), unit: 'nghìn tấn', note: NOTE_E };
  } });
  const rolling = (id, days) => ({ id, title: 'Tiếp nhận LNG đã xác nhận, tổng ' + days + ' ngày gần nhất (chưa đầy đủ)', time: false, build() {
    const ev = receipts(); if (ev.length < 3) return null; const ks = monthsBetween(ev[0].d, last(ev).d), t = ks.map(k => { const e = monthEnd(k); const w = ev.filter(x => Date.parse(x.d) <= e && Date.parse(x.d) > e - days * 864e5); return w.length ? w.reduce((s, x) => s + x.kt, 0) : null; });  /* không có lô xác nhận trong cửa sổ = chưa có số, không phải 0 */
    return { labels: lbls(ks, 'monthly'), datasets: [{ label: 'Tổng ' + days + ' ngày tới cuối tháng', data: t, color: C.lng, width: 2.2, fill: true }], y: { title: 'nghìn tấn' }, legend: false, sources: evSrc(ev), meta: evMeta(ev), unit: 'nghìn tấn', note: NOTE_E };
  } });
  E_.push(rolling('l-e2', 30)); E_.push(rolling('l-e3', 90));
  E_.push({ id: 'l-e4', title: 'Số chuyến LNG tiếp nhận đã xác nhận (theo tháng, chưa đầy đủ)', time: false, build() {
    const ev = receipts(); if (!ev.length) return null; const ks = monthsBetween(ev[0].d, last(ev).d), c = ks.map(k => { const n = ev.filter(e => e.d.startsWith(k)).length; return n || null; });
    return { labels: lbls(ks, 'monthly'), datasets: [{ label: 'Số chuyến đã xác nhận', data: c, type: 'bar', color: C.lng }], y: { title: 'chuyến' }, legend: false, sources: evSrc(ev), meta: evMeta(ev), unit: 'chuyến', note: NOTE_E + '; tháng trống = chưa có lô xác nhận' };
  } });
  E_.push({ id: 'l-e5', title: 'Tiếp nhận LNG đã xác nhận theo kho cảng (chưa đầy đủ)', time: false, build() {
    const ev = receipts(), by = D.groupBy(ev, e => e.asset); if (by.size < 2) return null; const ks = monthsBetween(ev[0].d, last(ev).d);
    return { panels: [...by.entries()].map(([a, l], i) => ({ title: D.assetName(a) + ' · nghìn tấn', labels: lbls(ks, 'monthly'), datasets: [{ label: D.assetName(a), data: ks.map(k => { const s = l.filter(e => e.d.startsWith(k)); return s.length ? s.reduce((x, e) => x + e.kt, 0) : null; }), type: 'bar', color: colorOf(i) }], legend: false })), layout: 'grid', sources: evSrc(ev), meta: evMeta(ev), panelH: 170, note: NOTE_E };
  } });

  /* ================= F. Regas & supply ================= */
  const regas = () => D.obs({ ds: 'lng_regasified_volume' }).filter(r => num(r.v) && FQ.includes(r.freq));
  const F_ = [];
  F_.push({ id: 'l-f1', title: 'Sản lượng LNG tái hóa', init: {}, build(st) {
    const l = regas(), by = D.groupBy(l, r => r.asset + '|' + r.freq), ok = [...by.entries()].filter(([, v]) => v.length >= 2); if (!ok.length) return null;
    const [key, rows0] = ok.find(([k]) => k === st.k) || ok[0]; st.k = key; const [a, f] = key.split('|'), rows = D.oneUnit(rows0), keys = D.axis(rows.map(r => r.k), f), map = D.toMap(rows), w = win(keys);
    return { labels: lbls(w.keys, f), datasets: [{ label: 'LNG tái hóa (sendout)', data: w.cut(D.align(map, keys)), type: 'bar', color: C.lng }], y: { title: ul(last(rows).unit) }, legend: false, controls: ok.length > 1 ? [{ id: 'k', options: ok.map(([k]) => ({ id: k, label: D.assetName(k.split('|')[0]) + ' · ' + FN[k.split('|')[1]] })) }] : [], sources: D.sources(rows), meta: D.meta(rows), unit: ul(last(rows).unit), note: 'Sản lượng tái hóa thực tế, không suy từ lượng nhập khẩu' };
  } });
  F_.push({ id: 'l-f2', title: 'LNG nhập khẩu, tiếp nhận và tái hóa (ba chỉ tiêu riêng)', build() {
    const imp = world('lng_vol'), rg = D.groupBy(regas().filter(r => r.freq === 'monthly'), r => r.asset), ev = receipts(), panels = [], srcs = [];
    const ks0 = [];
    if (imp && cnt(imp.vals) >= 2) { ks0.push(...imp.keys); }
    const rgl = [...rg.values()].find(l => l.length >= 2); if (rgl) ks0.push(...rgl.map(r => r.k));
    if (ev.length >= 2) ks0.push(...ev.map(e => e.d.slice(0, 7)));
    if (!ks0.length) return null; const keys = D.axis(ks0, 'monthly'), w = win(keys), lab = lbls(w.keys, 'monthly');
    if (imp && cnt(imp.vals) >= 2) { panels.push({ title: 'Nhập khẩu hải quan · ' + imp.unit, labels: lab, datasets: [{ label: 'Nhập khẩu', data: w.cut(D.align(imp.map, keys)), type: 'bar', color: C.lng }], legend: false }); srcs.push(...imp.list); }
    if (ev.length >= 2) { const mm = new Map(); ev.forEach(e => { const k = e.d.slice(0, 7); mm.set(k, (mm.get(k) || 0) + e.kt); }); panels.push({ title: 'Tiếp nhận đã xác nhận (một phần) · nghìn tấn', labels: lab, datasets: [{ label: 'Tiếp nhận đã xác nhận', data: w.cut(D.align(mm, keys)), type: 'bar', color: C.gas }], legend: false }); srcs.push(...ev.map(e => e.r)); }
    if (rgl) { const rows = D.oneUnit(rgl); panels.push({ title: 'Tái hóa · ' + ul(last(rows).unit), labels: lab, datasets: [{ label: 'Tái hóa', data: w.cut(D.align(D.toMap(rows), keys)), type: 'bar', color: C.cl }], legend: false }); srcs.push(...rows); }
    if (panels.length < 2) return null;
    return { panels, layout: 'col', group: 'lngf2', panelH: 160, sources: D.sources(srcs), meta: D.meta(srcs), note: 'Mỗi chỉ tiêu một trục riêng; không quy đổi, không suy ra lẫn nhau' };
  } });
  const thr = () => D.obs({ ds: 'lng_terminal_throughput' }).filter(r => num(r.v) && FQ.includes(r.freq));
  F_.push({ id: 'l-f3', title: 'Công suất thực tế qua kho cảng LNG (throughput)', build() {
    const l = thr(); if (!l.length) return null; const by = D.groupBy(l, r => r.asset + '|' + r.metric), ps = [];
    by.forEach((rows0, key) => { const rows = D.oneUnit(rows0), f = FQ.find(q => rows.some(r => r.freq === q)), rr = rows.filter(r => r.freq === f); if (rr.length < 2) return; const keys = D.axis(rr.map(r => r.k), f), w = win(keys); ps.push({ title: D.assetName(key.split('|')[0]) + ' · ' + key.split('|')[1].replace(/_/g, ' ') + ' · ' + ul(last(rr).unit), labels: lbls(w.keys, f), datasets: [{ label: key, data: w.cut(D.align(D.toMap(rr), keys)), type: 'bar', color: C.lng }], legend: false }); });
    return ps.length ? { panels: ps, layout: 'grid', panelH: 170, sources: D.sources(l), meta: D.meta(l), note: 'Throughput nhập kho và sendout là hai chỉ tiêu riêng' } : null;
  } });
  F_.push({ id: 'l-f4', title: 'Hệ số sử dụng kho cảng LNG', build() {
    const t = thr().filter(r => r.freq === 'annual' && toKt(r.unit) && !/sendout|regas/i.test(r.metric)), cap = D.obs({ ds: 'lng_terminal_capacity', metric: 'design_throughput_mtpa', exact: true }).filter(r => num(r.v)); if (t.length < 1 || !cap.length) return null;
    const by = D.groupBy(t, r => r.asset), ps = [];
    by.forEach((rows, a) => { const c = cap.filter(x => x.asset === a); if (!c.length) return; rows.forEach(r => { const cc = last(c.filter(x => x.end <= r.end)); if (cc) ps.push({ k: r.k, a, u: r.v * toKt(r.unit) / 1000 / cc.v * 100, r }); }); });
    if (ps.length < 2) return null; const keys = D.axis(ps.map(p => p.k), 'annual'), map = new Map(ps.map(p => [p.k, p.u])), w = win(keys);
    return { labels: lbls(w.keys, 'annual'), datasets: [{ label: 'Throughput thực tế / công suất thiết kế cùng cơ sở', data: w.cut(D.align(map, keys)), color: C.lng, width: 2.2, point: true }], y: { title: '%', pct: true, min: 0 }, ref: [{ y: 100, color: C.base }], sources: D.sources(t), meta: D.meta(t), unit: '%' };
  } });
  const MSN = { construction_start: 'Khởi công', first_lng_cargo: 'Lô LNG đầu tiên', inauguration: 'Khánh thành', regas_upgrade_7_7: 'Nâng tái hóa 7,7 triệu Sm³/ngày', regas_upgrade_288tph: 'Nâng tái hóa 288 t/giờ', phase2_3mtpa: 'Giai đoạn 2 · mở rộng công suất (kế hoạch)', detail_plan_approved: 'Duyệt quy hoạch chi tiết',
    cai_mep_ops_giignl: 'Vận hành thương mại (theo GIIGNL)', cai_mep_ops_agp: 'Vận hành (theo AG&P LNG)', vung_ang_investment_policy: 'Chủ trương đầu tư', vung_ang_cod_planned: 'Vận hành thương mại (kế hoạch)' };
  const PREC = { quarter: 'theo quý', year: 'theo năm', month: 'theo tháng', range: 'khoảng thời gian' };
  const fm1 = v => String(v).replace('.', ',');
  const msKey = r => String((r.raw && (r.raw.milestone_type || r.raw.metric_id)) || r.metric).replace(/^milestone:/, '');
  F_.push({ id: 'l-f5', title: 'Mở rộng công suất kho cảng LNG', span: 'full', time: false, build() {
    const ms = D.obs({ ds: 'lng_terminal_project_milestones', status: 'any' }), cap = D.obs({ ds: 'lng_terminal_capacity', metric: 'design_throughput_mtpa', exact: true, status: 'any' }).filter(r => num(r.v));
    if (!ms.length && !cap.length) return null;
    /* Mốc có ngày vẽ trên trục thời gian; mốc đã bị thay thế (superseded) không vẽ. Công suất không có ngày hiệu lực (ngày quan sát = ngày đăng) nên KHÔNG đặt lên trục: liệt kê bằng chữ cùng nguồn, kể cả khi các nguồn khác nhau. */
    const items = r => { const p = r.raw && r.raw.date_precision, base = MSN[msKey(r)] || msKey(r).replace(/_/g, ' '); return { date: r.end, label: base + (p && PREC[p] ? ' (' + PREC[p] + ')' : ''), short: base.slice(0, 18), src: D.sources([r])[0] + (r.page ? ' · tr.' + r.page : ''), done: r.raw && r.raw.completed != null ? !!r.raw.completed : r.status !== 'planned milestone' }; };
    const byA = new Map(), ensure = a => { if (!byA.has(a)) byA.set(a, []); return byA.get(a); };
    const dated = r => !!(r.raw && (r.raw.period_end || r.raw.period_start));  /* ngày quan sát ≠ ngày xảy ra mốc: mốc không có ngày xảy ra thì không vẽ lên trục */
    ms.filter(r => !(r.raw && r.raw.superseded)).forEach(r => { if (dated(r)) ensure(r.asset).push(items(r)); else ensure(r.asset); });
    cap.forEach(r => ensure(r.asset));
    const one = r => fm1(r.v) + ' Mt/năm (' + srcName(r.url) + (/next_phase/.test((r.raw && r.raw.measurement_basis) || '') ? ', giai đoạn tiếp theo' : '') + (r.raw && r.raw.superseded ? ', kế hoạch cũ đã được thay' : '') + ')';
    const capTxt = a => { const c = cap.filter(r => r.asset === a), cur = c.filter(r => r.status !== 'planned capacity'), pl = c.filter(r => r.status === 'planned capacity');
      return D.assetName(a) + ': ' + [cur.length ? 'hiện hữu ' + cur.map(one).join(' · ') : '', pl.length ? 'kế hoạch ' + pl.map(one).join(' · ') : ''].filter(Boolean).join('; '); };
    const undated = ms.filter(r => !(r.raw && r.raw.superseded) && !dated(r)).map(r => String((r.raw && r.raw.original_value) || msKey(r)));
    const noteTxt = [...byA.keys()].filter(a => cap.some(r => r.asset === a)).map(capTxt).join(' · ') + (undated.length ? ' — chưa có ngày công bố: ' + undated.join('; ') : '');
    const rows = [...byA.entries()].map(([a, it]) => ({ label: D.assetName(a), sub: it.length ? ((D.assets()[a] || {}).operator || '') : 'chưa có mốc có ngày', first: it.map(i => i.date).sort()[0] || '9999', items: it.sort((x, y) => (x.date < y.date ? -1 : 1)) })).sort((a, b) => (a.first < b.first ? -1 : 1));
    const all = [...ms, ...cap];
    return { custom: host => D.gantt(host, { rows }), sources: D.sources(all), meta: D.meta(all), unit: '◆ đặc = đã hoàn thành / hiện hữu · ◇ rỗng = kế hoạch công bố', note: 'Công suất thiết kế (Mt/năm) theo từng nguồn, không tự chọn khi các nguồn khác nhau — ' + noteTxt, csvRows: [['Kho cảng', 'Mốc', 'Ngày', 'Trạng thái', 'Nguồn'], ...rows.flatMap(r => r.items.map(i => [r.label, i.label, i.date, i.done ? 'Đã hoàn thành' : 'Kế hoạch', i.src])), ...[...byA.keys()].filter(a => cap.some(r => r.asset === a)).map(a => [D.assetName(a), 'Công suất thiết kế', '', '', capTxt(a)])] };
  } });

  /* ================= G. LNG bù đắp khí nội địa ================= */
  /* Cần các metric dẫn xuất cùng phạm vi trong gas_supply_derived_metrics:
     domestic_gas_supplied, lng_regasified_supplied, total_gas_supplied (cùng asset, tần suất, đơn vị). Chưa có thì ẩn nhóm G1/G2/G4/G6. */
  function gset(st) {
    const get = m => D.obs({ ds: 'gas_supply_derived_metrics', metric: m, exact: true }).filter(r => num(r.v) && FQ.includes(r.freq));
    const dom = get('domestic_gas_supplied'), lng = get('lng_regasified_supplied'); if (dom.length < 2 || lng.length < 2) return null;
    const tot = get('total_gas_supplied'), f = FQ.find(q => dom.some(r => r.freq === q) && lng.some(r => r.freq === q)); if (!f) return null;
    const pick = l => D.oneUnit(l.filter(r => r.freq === f)), d = pick(dom), g = pick(lng), t = pick(tot);
    if (d.length < 2 || g.length < 2 || last(d).unit !== last(g).unit || last(d).asset !== last(g).asset) return null;
    const keys = D.axis([...d, ...g].map(r => r.k), f), dm = D.toMap(d), gm = D.toMap(g), tm = t.length ? D.toMap(t) : null;
    return { f, keys, dm, gm, tm, dv: D.align(dm, keys), gv: D.align(gm, keys), tv: tm ? D.align(tm, keys) : null, unit: ul(last(d).unit), all: [...d, ...g, ...t], lag: { monthly: 12, quarterly: 4, semiannual: 2, annual: 1 }[f] };
  }
  const G_ = [];
  const gm = (s, extra) => ({ sources: D.sources(s.all), meta: D.meta(s.all), unit: s.unit, ...extra });
  G_.push({ id: 'l-g1', title: 'Khí nội địa và LNG tái hóa cung cấp', build(st) {
    const s = gset(st); if (!s) return null; const w = win(s.keys);
    return gm(s, { labels: lbls(w.keys, s.f), datasets: [{ label: 'Khí nội địa cung cấp', data: w.cut(s.dv), type: 'bar', stack: 's', color: C.gas }, { label: 'LNG tái hóa cung cấp', data: w.cut(s.gv), type: 'bar', stack: 's', color: C.lng }], stacked: true, y: { title: s.unit } });
  } });
  G_.push({ id: 'l-g2', title: 'Tổng khí cung cấp', build(st) {
    const s = gset(st); if (!s || !s.tv) return null; const w = win(s.keys), yy = D.yoy(s.tv, s.lag);
    return gm(s, { labels: lbls(w.keys, s.f), datasets: [{ label: 'Tổng khí cung cấp (công bố)', data: w.cut(s.tv), type: 'bar', color: C.gas }, { label: 'So cùng kỳ (%)', data: w.cut(yy), color: C.lng, y: 'y2', width: 2 }], y: { title: s.unit }, y2: { title: '% so cùng kỳ', pct: true } });
  } });
  G_.push({ id: 'l-g3', title: 'Tỷ trọng LNG trong tổng khí cung cấp', build(st) {
    const l = D.obs({ ds: 'gas_supply_derived_metrics', metric: 'lng_share_of_gas_supplied_pct', exact: true }).filter(r => num(r.v) && FQ.includes(r.freq)), rows = D.oneUnit(l); if (rows.length < 2) return null;
    const f = FQ.find(q => rows.some(r => r.freq === q)), rr = rows.filter(r => r.freq === f), keys = D.axis(rr.map(r => r.k), f), w = win(keys);
    return { labels: lbls(w.keys, f), datasets: [{ label: 'LNG tái hóa / tổng khí cung cấp', data: w.cut(D.align(D.toMap(rr), keys)), color: C.lng, fill: true, width: 2 }], y: { title: '%', pct: true, min: 0 }, legend: false, sources: D.sources(rr), meta: D.meta(rr), unit: '%', note: 'Tử số là LNG tái hóa, không phải LNG nhập khẩu' };
  } });
  G_.push({ id: 'l-g4', title: 'Khí nội địa suy giảm so với LNG tăng thêm (so cùng kỳ)', build(st) {
    const s = gset(st); if (!s) return null; const w = win(s.keys), a = D.chg(s.dv, s.lag), b = D.chg(s.gv, s.lag); if (!a.some(num)) return null;
    return gm(s, { labels: lbls(w.keys, s.f), datasets: [{ label: 'Δ khí nội địa YoY', data: w.cut(a), type: 'bar', color: C.gas }, { label: 'Δ LNG tái hóa YoY', data: w.cut(b), type: 'bar', color: C.lng }], y: { title: s.unit }, ref: [{ y: 0, color: C.base }] });
  } });
  G_.push({ id: 'l-g5', title: 'Tỷ lệ LNG bù đắp khí nội địa suy giảm', build() {
    const l = D.obs({ ds: 'lng_replacement_metrics', where: r => /ratio/i.test(r.metric) && num(r.v) && FQ.includes(r.freq) }), rows = D.oneUnit(l); if (rows.length < 2) return null;
    const f = FQ.find(q => rows.some(r => r.freq === q)), rr = rows.filter(r => r.freq === f), keys = D.axis(rr.map(r => r.k), f), w = win(keys);
    return { labels: lbls(w.keys, f), datasets: [{ label: 'LNG tái hóa tăng thêm / |khí nội địa suy giảm|', data: w.cut(D.align(D.toMap(rr), keys)), color: C.lng, width: 2.2, point: true }], y: { title: '%', pct: true }, ref: [{ y: 100, label: '100%', color: C.base }], legend: false, sources: D.sources(rr), meta: D.meta(rr), unit: '%', note: 'Chỉ tính khi khí nội địa suy giảm, cùng phạm vi và kỳ' };
  } });
  G_.push({ id: 'l-g6', title: 'Cầu nối tổng khí cung cấp so cùng kỳ', time: false, build(st) {
    const s = gset(st); if (!s || !s.tv) return null; const n = s.keys.length - 1, i = n - s.lag; if (i < 0) return null;
    const v = j => [s.tv[j], s.dv[j], s.gv[j]]; const [t1, d1, g1] = v(n), [t0, d0, g0] = v(i); if (![t1, d1, g1, t0, d0, g0].every(num)) return null;
    const steps = [{ label: 'Tổng kỳ trước', v: t0, total: true, color: C.base }, { label: 'Δ khí nội địa', v: d1 - d0 }, { label: 'Δ LNG tái hóa', v: g1 - g0 }, { label: 'Thành phần khác', v: t1 - t0 - (d1 - d0) - (g1 - g0) }, { label: 'Tổng kỳ này', v: t1, total: true, color: C.gas }];
    return gm(s, { custom: host => D.waterfall(host, { steps, unit: s.unit }), period: D.label(s.keys[i], s.f) + ' → ' + D.label(s.keys[n], s.f), note: 'Reconcile với tổng khí cung cấp công bố', csvRows: [['Bước', s.unit], ...steps.map(x => [x.label, x.v])] });
  } });

  /* ================= mount ================= */
  window.GasLng = {
    mount(root) {
      root.innerHTML = ''; root.append(D.h('div', 'gas-sec-h', 'Tổng quan · KPI'));
      const kp = D.h('div', 'gas-kpi-wrap'); root.append(kp);
      const sections = [['B · Theo dõi LNG nhập khẩu (hải quan · HS 271111)', B], ['C · Nước xuất xứ LNG nhập khẩu', C_], ['D · Thương mại đối chiếu LNG (mirror, phía đối tác)', D_], ['E · Tiếp nhận LNG thực tế — đã xác nhận (chưa đầy đủ)', E_], ['F · LNG tái hóa và cung cấp', F_], ['G · LNG bù đắp nguồn khí nội địa', G_]].map(([t, defs]) => { const sec = D.section(t, defs); root.append(sec); return sec; });
      const render = () => { kp.innerHTML = ''; kp.append(kpis()); };
      render(); sections.forEach(s => s.cards.forEach(c => c.refresh()));
      D.onRange(render);
    }
  };
})();
