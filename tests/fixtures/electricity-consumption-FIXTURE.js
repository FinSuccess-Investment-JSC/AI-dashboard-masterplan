/* FIXTURE — DỮ LIỆU GIẢ chỉ để thử giao diện "Chi tiết cấu phần ngành điện". KHÔNG phải số liệu thật.
   Chỉ được nạp khi URL có ?demandFixture=1 (power-demand-detail.js nạp bằng script động). Tuyệt đối không đưa vào index.html.
   Cấu trúc đúng bundle ở data/electricity-consumption/SCHEMA.md mục 8; các trường rolling/yoy/đóng góp được tính ở đây theo công thức mục 5
   (giao diện thật chỉ đọc, không tính). Cố ý để thiếu: nông nghiệp VN thiếu 3 tháng 2025, EVNHCMC thiếu nhóm Thương mại,
   EVNSPC chỉ có yoy/yy/shy công bố (không GWh), EVNCPC chỉ có yoy/yy/sh công bố, EVNHANOI available=false, PC_HAIPHONG chỉ có từ 2025. */
(() => {
  'use strict';
  const SEG = [
    ['INDUSTRY_CONSTRUCTION', 'Công nghiệp và xây dựng', '#1D2678', 0.54],
    ['RESIDENTIAL_ADMIN', 'Quản lý và tiêu dùng dân cư', '#59C5C8', 0.33],
    ['COMMERCIAL_SERVICES', 'Thương nghiệp, nhà hàng, khách sạn', '#861C52', 0.06],
    ['AGRICULTURE', 'Nông, lâm nghiệp và thủy sản', '#D98E04', 0.015],
    ['OTHER', 'Các hoạt động khác', '#8A93A6', 0.055]
  ];
  const mk = (y, m) => y + '-' + String(m).padStart(2, '0');
  const idx = p => +p.slice(0, 4) * 12 + (+p.slice(5, 7) - 1);
  const fromIdx = i => mk(Math.floor(i / 12), (i % 12) + 1);
  const dim = p => new Date(+p.slice(0, 4), +p.slice(5, 7), 0).getDate();
  const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
  // Số giả: xu hướng + mùa vụ (hè cao) + dao động tất định.
  const raw = (scale, segW, i, segIdx) => {
    const m = i % 12, y = Math.floor(i / 12) - 2018;
    const season = 1 + 0.13 * Math.sin(((m - 2) / 12) * 2 * Math.PI) - (m === 1 ? 0.07 : 0);
    const growth = Math.pow(1 + 0.075 + 0.01 * ((segIdx * 3) % 5 - 2) * 0.5, y + m / 12);
    const wob = 1 + 0.02 * Math.sin(i * 1.7 + segIdx);
    return scale * segW * season * growth * wob;
  };
  const SRC = { fx_evn: { org: 'FIXTURE (dữ liệu giả)', doc: 'Thông cáo giả lập — KHÔNG phải số thật', url: 'https://example.invalid/fixture', page: 1, published_at: '2026-11-05' }, fx_nso: { org: 'FIXTURE (dữ liệu giả)', doc: 'IIP giả lập — KHÔNG phải số thật', url: 'https://example.invalid/fixture-iip', page: 1, published_at: '2026-11-06' } };

  // gwhMap: Map period -> gwh (chỉ kỳ có số). Trả về điểm tháng/quý đã tính yoy, mom, r3, r12.
  function monthlyPoints(gwhMap, last, prelimLast) {
    const keys = [...gwhMap.keys()].sort(), out = [];
    const g = i => { const v = gwhMap.get(fromIdx(i)); return v == null ? null : v; };
    keys.forEach(p => {
      const i = idx(p), v = gwhMap.get(p), pt = { p, gwh: r1(v), gpd: r2(v / dim(p)) };
      const a = g(i - 12), b = g(i - 1);
      if (a != null) pt.yoy = r2((v / a - 1) * 100);
      if (b != null) pt.mom = r2((v / b - 1) * 100);
      let s3 = 0, s3p = 0, ok3 = true, s12 = 0, ok12 = true;
      for (let k = 0; k < 3; k++) { const x = g(i - k), y = g(i - k - 12); if (x == null || y == null) ok3 = false; else { s3 += x; s3p += y; } }
      if (ok3) pt.r3 = r2((s3 / s3p - 1) * 100);
      for (let k = 0; k < 12; k++) { const x = g(i - k); if (x == null) ok12 = false; else s12 += x; }
      if (ok12) pt.r12 = r1(s12);
      pt.st = p === last && prelimLast ? 'P' : 'A'; pt.cs = 'C'; pt.src = ['fx_evn'];
      out.push(pt);
    });
    return out;
  }
  function quarterPoints(gwhMap) {
    const q = new Map();
    gwhMap.forEach((v, p) => { const k = p.slice(0, 4) + '-Q' + Math.ceil(+p.slice(5, 7) / 3); (q.get(k) || q.set(k, []).get(k)).push(p); });
    const qv = new Map(); q.forEach((ps, k) => { if (ps.length === 3) qv.set(k, ps.reduce((s, p) => s + gwhMap.get(p), 0)); });
    const qi = k => +k.slice(0, 4) * 4 + (+k.slice(6) - 1), qk = i => Math.floor(i / 4) + '-Q' + ((i % 4) + 1);
    return [...qv.keys()].sort().map(k => {
      const v = qv.get(k), a = qv.get(qk(qi(k) - 4)), b = qv.get(qk(qi(k) - 1)), pt = { p: k, gwh: r1(v) };
      if (a != null) pt.yoy = r2((v / a - 1) * 100); if (b != null) pt.qoq = r2((v / b - 1) * 100);
      pt.st = 'D'; pt.cs = 'C'; pt.src = ['fx_evn']; return pt;
    });
  }
  const series = [];
  // maps[geo][seg] = Map(period -> gwh)
  function build(geo, scale, from, to, opts) {
    opts = opts || {};
    const maps = {}; SEG.forEach(([id, , , w], si) => {
      if (opts.skip && opts.skip.includes(id)) return;
      const m = new Map();
      for (let i = idx(from); i <= idx(to); i++) { const p = fromIdx(i); if (opts.gaps && opts.gaps[id] && opts.gaps[id].includes(p)) continue; m.set(p, raw(scale, w, i, si)); }
      maps[id] = m;
    });
    // TOTAL = tổng 5 nhóm chỉ ở kỳ đủ cả 5 nhóm
    if (!opts.noTotal) {
      const tm = new Map(); for (let i = idx(from); i <= idx(to); i++) { const p = fromIdx(i); if (SEG.every(([id]) => maps[id] && maps[id].has(p))) tm.set(p, SEG.reduce((s, [id]) => s + maps[id].get(p), 0)); }
      maps.TOTAL = tm;
    }
    const scope = opts.scope || '2025-07';
    Object.keys(maps).forEach(seg => {
      const pts = monthlyPoints(maps[seg], to, true);
      series.push({ geo, seg, freq: 'M', scope, points: pts });
      series.push({ geo, seg, freq: 'Q', scope, points: quarterPoints(maps[seg]) });
    });
    // share, đóng góp (chỉ khi có TOTAL và đủ 5 nhóm cùng kỳ)
    if (maps.TOTAL) {
      const T = series.find(s => s.geo === geo && s.seg === 'TOTAL' && s.freq === 'M').points, Tm = new Map(T.map(p => [p.p, p]));
      SEG.forEach(([id]) => {
        const s = series.find(x => x.geo === geo && x.seg === id && x.freq === 'M'); if (!s) return;
        s.points.forEach(pt => {
          const t = Tm.get(pt.p), prev = maps[id].get(fromIdx(idx(pt.p) - 12)), tp = maps.TOTAL.get(fromIdx(idx(pt.p) - 12));
          if (t) pt.sh = r2(pt.gwh / t.gwh * 100);
          const full = SEG.every(([k]) => maps[k] && maps[k].has(fromIdx(idx(pt.p) - 12)) && maps[k].has(pt.p));
          if (prev != null && tp != null && full) { pt.ac = r1(pt.gwh - prev); pt.cpp = r2((pt.gwh - prev) / tp * 100); }
        });
      });
      const tp = series.find(s => s.geo === geo && s.seg === 'TOTAL' && s.freq === 'M');
      tp.points.forEach(pt => { const prev = maps.TOTAL.get(fromIdx(idx(pt.p) - 12)); if (prev != null) pt.ac = r1(pt.gwh - prev); });
    }
    // yy (YoY lũy kế từ đầu năm) và shy (tỷ trọng lũy kế từ đầu năm): chỉ khi đủ mọi tháng từ T1 của cả hai năm
    const ytd = (m, y, mo) => { let t = 0; for (let k = 1; k <= mo; k++) { const v = m && m.get(mk(y, k)); if (v == null) return null; t += v; } return t; };
    Object.keys(maps).forEach(seg => {
      const s = series.find(x => x.geo === geo && x.seg === seg && x.freq === 'M');
      s.points.forEach(pt => {
        const y = +pt.p.slice(0, 4), mo = +pt.p.slice(5, 7), a = ytd(maps[seg], y, mo), b = ytd(maps[seg], y - 1, mo);
        if (a != null && b != null) pt.yy = r2((a / b - 1) * 100);
        const ta = maps.TOTAL ? ytd(maps.TOTAL, y, mo) : null; if (a != null && ta != null && seg !== 'TOTAL') pt.shy = r2(a / ta * 100);
      });
    });
    if (opts.pubOnly) {
      // chỉ có số công bố: không có GWh, rolling, đóng góp; kiểu share do opts.pubOnly quyết định ('sh' | 'shy')
      series.filter(x => x.geo === geo).forEach(x => x.points.forEach(pt => {
        ['gwh', 'gpd', 'mom', 'r3', 'r12', 'ac', 'cpp', 'qoq'].forEach(k => delete pt[k]);
        if (opts.pubOnly === 'shy') delete pt.sh; else delete pt.shy;
        if (x.freq === 'M') { pt.st = 'P'; pt.cs = 'G'; }
      }));
      for (let i = series.length - 1; i >= 0; i--) if (series[i].geo === geo && series[i].freq === 'Q') series.splice(i, 1);
    }
  }
  const agrGap = ['2025-04', '2025-05', '2025-06'];
  build('VN', 14500, '2019-01', '2026-10', { gaps: { AGRICULTURE: agrGap } });
  build('EVN', 13000, '2019-01', '2026-10');
  build('EVNNPC', 4500, '2022-01', '2026-10');
  build('EVNSPC', 5200, '2022-01', '2026-10', { pubOnly: 'shy', noTotal: false });
  build('EVNCPC', 1700, '2022-01', '2026-10', { scope: '2025-07', pubOnly: 'sh' });
  build('EVNHCMC', 1900, '2023-01', '2026-10', { skip: ['COMMERCIAL_SERVICES'], noTotal: true });
  build('PC_HAIPHONG', 450, '2025-01', '2026-10');

  const iip = (seg, base) => ({ seg, freq: 'M', points: (() => { const o = []; for (let i = idx('2022-01'); i <= idx('2026-09'); i++) { const p = fromIdx(i); o.push({ p, yoy: r1(base + 4 * Math.sin(i / 3.1) + (i % 5) * 0.4), st: 'A', src: ['fx_nso'] }); } return o; })() });

  window.ELEC_CONSUMPTION_FIXTURE = {
    fixture: true, schema: 1, built_at: '2026-12-07T00:00:00+07:00', unit: 'GWh',
    segments: SEG.map(([id, name_vi, color]) => ({ id, name_vi, color })).concat([{ id: 'TOTAL', name_vi: 'Tổng điện thương phẩm', color: '#303540' }]),
    geographies: [
      { id: 'VN', name_vi: 'Toàn quốc', type: 'NATIONAL', scope_version: '2025-07', effective_from: '2025-07-01', effective_to: null, available: true, note: 'FIXTURE' },
      { id: 'EVN', name_vi: 'Toàn EVN', type: 'UTILITY', scope_version: '2025-07', effective_from: '2025-07-01', effective_to: null, available: true, note: 'FIXTURE' },
      { id: 'EVNNPC', name_vi: 'EVNNPC', type: 'UTILITY', scope_version: '2025-07', effective_from: '2025-07-01', effective_to: null, available: true, note: 'FIXTURE' },
      { id: 'EVNSPC', name_vi: 'EVNSPC', type: 'UTILITY', scope_version: '2025-07', effective_from: '2025-07-01', effective_to: null, available: true, note: 'FIXTURE' },
      { id: 'EVNCPC', name_vi: 'EVNCPC', type: 'UTILITY', scope_version: '2025-07', effective_from: '2025-07-01', effective_to: null, available: true, note: 'FIXTURE' },
      { id: 'EVNHCMC', name_vi: 'EVNHCMC', type: 'UTILITY', scope_version: '2025-07', effective_from: '2025-07-01', effective_to: null, available: true, note: 'FIXTURE: thiếu nhóm Thương mại và tổng' },
      { id: 'EVNHANOI', name_vi: 'EVNHANOI', type: 'UTILITY', scope_version: '2025-07', effective_from: '2025-07-01', effective_to: null, available: false, note: 'FIXTURE: chưa có dữ liệu' },
      { id: 'PC_HAIPHONG', name_vi: 'PC Hải Phòng', type: 'PROVINCIAL_UTILITY', scope_version: '2025-07', effective_from: '2025-07-01', effective_to: null, available: true, note: 'FIXTURE' }
    ],
    sources: SRC, series, iip: [iip('IIP_TOTAL', 7), iip('IIP_MANUFACTURING', 9)], coverage: []
  };
})();
