/* Sector Intelligence · lõi dữ liệu và bộ lọc dùng chung (10/12/2026).
   Đọc window.SECTOR_INTEL (data/sector-intel/sector-intel.js). Không dựng dữ liệu: thiếu = null/"chưa có dữ liệu".
   Mọi con số tương đối (relative return, hạng) được tính lại ở đây từ chỉ số ngành để bộ lọc benchmark / EW-CW / cửa sổ chạy thật. */
(() => {
  'use strict';
  const D = window.SECTOR_INTEL || null;
  const SI = window.SI = {D, state: null, charts: [], cache: {}, listeners: []};
  const KEY = 'si_filters_v1';
  const RANGES = {'3M': 13, '6M': 26, '1Y': 52, '2Y': 104, '3Y': 156, '5Y': 260, 'MAX': 99999};
  const STATE_COLORS = {L: '#2E9E5B', I: '#2B6CD8', W: '#F2B705', G: '#D64545'};
  const STATE_NAMES = {L: 'Dẫn dắt (Leading)', I: 'Cải thiện (Improving)', W: 'Suy yếu (Weakening)', G: 'Tụt hậu (Lagging)'};
  const MISSING = '#D5D9E2';
  Object.assign(SI, {RANGES, STATE_COLORS, STATE_NAMES, MISSING});

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const isNum = v => typeof v === 'number' && isFinite(v);
  const nf = (v, dp = 1) => isNum(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: dp, maximumFractionDigits: dp}) : '–';
  const pf = (v, dp = 1) => isNum(v) ? (v > 0 ? '+' : '') + nf(v, dp) + '%' : '–';
  const dmy = d => d ? String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear() : '';
  Object.assign(SI, {esc, isNum, nf, pf, dmy});

  // ---- Tuần ----
  const wk = (D && Array.isArray(D.weeks)) ? D.weeks : [];
  function monday(id) {
    const m = /^(\d{4})-W(\d{2})$/.exec(String(id)); if (!m) return null;
    const jan4 = Date.UTC(+m[1], 0, 4), dow = (new Date(jan4).getUTCDay() + 6) % 7;
    return new Date(jan4 - dow * 864e5 + (+m[2] - 1) * 7 * 864e5);
  }
  const meta = D && Array.isArray(D.weeks_meta) ? D.weeks_meta : [];
  SI.weeks = wk.map(w => typeof w === 'string' ? w : (w.id || ''));
  SI.dates = wk.map((w, i) => { const m = meta[i] || (typeof w === 'object' ? w : null), s = m && m.start ? new Date(m.start + 'T00:00:00Z') : monday(SI.weeks[i]); return s && isFinite(s) ? s : null; });
  SI.weekMeta = i => meta[i] || null;
  SI.N = SI.weeks.length;
  SI.weekLabel = i => { const d = SI.dates[i]; if (!d) return SI.weeks[i] || ''; const e = new Date(d.getTime() + 4 * 864e5); return SI.weeks[i].replace(/^(\d{4})-W(\d+)$/, 'T$2/$1') + ' (' + dmy(d).slice(0, 5) + '–' + dmy(e) + ')'; };

  // ---- Ngành, màu cố định ----
  SI.sectors = D && Array.isArray(D.sectors) ? D.sectors : [];
  SI.byKey = {}; SI.sectors.forEach(s => { SI.byKey[s.key] = s; });
  // Bảng màu phân biệt, tránh dải xanh lá / xanh dương / vàng / đỏ dành cho 4 trạng thái; màu gán theo thứ tự ngành trong dữ liệu nên không đổi giữa các chart.
  const HUES = [24, 172, 272, 336, 190, 292, 76, 252, 312];
  const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
  SI.colorOf = key => {
    const i = Math.max(0, SI.sectors.findIndex(s => s.key === key));
    return hsl(HUES[i % 9], i >= 27 ? 80 : 62, [40, 54, 28][Math.floor(i / 9) % 3] + (i >= 27 ? 12 : 0));
  };
  // Cờ ít mã (low coverage): hiển thị cạnh tên ngành.
  SI.lowCov = key => { const c = SI.coverageInfo ? SI.coverageInfo(key) : null; if (c && c.low_coverage_latest != null) return !!c.low_coverage_latest; const lc = SI.ser('low_coverage'); const a = lc && lc[key]; if (!a) return false; for (let i = a.length - 1; i >= 0; i--) if (a[i] != null) return !!a[i]; return false; };
  SI.dispLabel = key => SI.label(key) + (SI.lowCov(key) ? ' ⚠' : '');
  SI.label = key => (SI.byKey[key] && SI.byKey[key].label) || key;
  SI.hrefOf = key => {
    const s = SI.byKey[key]; if (!s || !s.route_key || !window.DashboardSite) return null;
    try { return window.DashboardSite.href(s.route_key); } catch (e) { return null; }
  };

  // ---- Bộ lọc ----
  const defaults = {tab: 'ov', range: '1Y', bench: 'VNINDEX', weight: 'ew', win: 13, sel: [], liq: 'all', cov: 0, zoom: null, hover: null};
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { /* mặc định */ }
  SI.state = Object.assign({}, defaults, saved, {zoom: null, hover: null});
  if (!RANGES[SI.state.range]) SI.state.range = '1Y';
  SI.save = () => { try { const {tab, zoom, hover, ...rest} = SI.state; localStorage.setItem(KEY, JSON.stringify(rest)); } catch (e) { /* chỉ phiên này */ } };
  SI.on = fn => SI.listeners.push(fn);
  SI.dirty = () => { SI.cache = {}; };
  SI.emit = what => { SI.dirty(); SI.listeners.forEach(f => f(what)); };

  SI.view = () => {
    const z = SI.state.zoom; if (z) return [z[0], z[1]];
    const n = Math.min(RANGES[SI.state.range], SI.N);
    const end = SI.lastIdx();
    return [Math.max(0, end - n + 1), end];
  };
  // Tuần cuối có dữ liệu (bỏ qua các tuần cuối rỗng).
  SI.lastIdx = () => {
    if (SI.cache.last != null) return SI.cache.last;
    let last = SI.N - 1; const idx = SI.indexMap();
    const lc = D && D.last_complete_week ? SI.weeks.indexOf(D.last_complete_week) : -1; if (lc >= 0) last = lc;
    if (idx) { const keys = Object.keys(idx); while (last > 0 && !keys.some(k => isNum(idx[k][last]))) last--; }
    return SI.cache.last = last;
  };

  // ---- Truy cập chuỗi ----
  SI.ser = name => (D && D.series && D.series[name]) || null;
  SI.has = name => { const s = SI.ser(name); return !!s && Object.keys(s).length > 0; };
  SI.hasWin = (name, win) => { const s = SI.ser(name); return !!(s && s[String(win)] && Object.keys(s[String(win)]).length); };
  SI.indexMap = () => {
    const w = SI.state.weight;
    if (w === 'cw' && SI.ser('index_cw')) return SI.ser('index_cw');
    return SI.ser('index_ew') || null;
  };
  SI.cwOk = () => !!SI.ser('index_cw') && Object.keys(SI.ser('index_cw')).length > 0;
  const vnArr = () => { const m = D && D.market && D.market.vnindex; return Array.isArray(m) ? m : (m && Array.isArray(m.c) ? m.c : null); };
  SI.vnindex = vnArr;
  // 0..1 → 0..100 khi dữ liệu ở thang phân số.
  SI.serPct = name => { const s = SI.ser(name); if (!s) return null; const k = 'sp_' + name; return SI.cache[k] || (SI.cache[k] = SI.pct100Of(s)); };
  SI.pct100Of = map => {
    let mx = 0; Object.values(map).forEach(a => Array.isArray(a) && a.forEach(v => { if (isNum(v) && Math.abs(v) > mx) mx = Math.abs(v); }));
    return mx > 0 && mx <= 1.0001 ? Object.fromEntries(Object.entries(map).map(([k, a]) => [k, a.map(v => isNum(v) ? v * 100 : v)])) : map;
  };

  // ---- Danh sách ngành sau lọc (thanh khoản, coverage) ----
  const avgIn = (arr, i0, i1) => { let s = 0, n = 0; for (let i = i0; i <= i1; i++) if (isNum(arr && arr[i])) { s += arr[i]; n++; } return n ? s / n : null; };
  // Coverage = số mã đủ điều kiện ở tuần mới nhất (quality.coverage_by_sector[key].n_eligible_latest).
  SI.coverageInfo = key => { const q = D && D.quality && D.quality.coverage_by_sector; return q ? (Array.isArray(q) ? q.find(x => x.key === key || x.sector === key) : q[key]) || null : null; };
  SI.coverageOf = key => { const v = SI.coverageInfo(key); return v && isNum(v.n_eligible_latest) ? v.n_eligible_latest : null; };
  SI.liqMetric = () => SI.ser('liq_share_4w') || SI.ser('rel_trading_value') || SI.ser('turnover');
  SI.scaled = (map, f) => map && Object.fromEntries(Object.entries(map).map(([k, a]) => [k, Array.isArray(a) ? a.map(v => isNum(v) ? f(v) : v) : a]));
  SI.coverageAvailable = () => SI.sectors.some(s => SI.coverageOf(s.key) != null);
  SI.pool = () => {
    if (SI.cache.pool) return SI.cache.pool;
    let list = SI.sectors.slice();
    const [i0, i1] = [Math.max(0, SI.lastIdx() - 12), SI.lastIdx()];
    const lm = SI.liqMetric();
    if (SI.state.liq !== 'all' && lm) {
      const vals = list.map(s => [s.key, avgIn(lm[s.key], i0, i1)]).filter(x => x[1] != null).sort((a, b) => a[1] - b[1]);
      const drop = SI.state.liq === 'p25' ? Math.floor(vals.length * .25) : Math.floor(vals.length * .5);
      const out = new Set(vals.slice(0, drop).map(x => x[0]));
      list = list.filter(s => !out.has(s.key));
    }
    if (SI.state.cov > 0 && SI.coverageAvailable()) list = list.filter(s => { const c = SI.coverageOf(s.key); return c != null && c >= SI.state.cov; });
    return SI.cache.pool = list.map(s => s.key);
  };
  SI.selected = () => { const sel = SI.state.sel.filter(k => SI.byKey[k]); return sel.length ? sel : []; };
  // Ngành dùng cho chart: đã chọn (giao với pool) hoặc toàn pool (all=true), hoặc nhóm dẫn đầu.
  SI.scope = (all, n = 8) => {
    const pool = SI.pool(), sel = SI.selected().filter(k => pool.includes(k));
    if (sel.length) return sel; if (all) return pool;
    return SI.leaders(n);
  };

  // ---- Relative return, hạng ----
  const benchSeries = (idx, pool) => {
    if (SI.state.bench === 'VNINDEX' && vnArr()) return vnArr();
    // EW: bình quân lợi suất tuần của các ngành trong pool, cộng dồn base 100.
    const out = new Array(SI.N).fill(null); out[0] = 100; let prev = 100;
    for (let t = 1; t < SI.N; t++) {
      let s = 0, n = 0; pool.forEach(k => { const a = idx[k]; if (a && isNum(a[t]) && isNum(a[t - 1]) && a[t - 1] > 0) { s += a[t] / a[t - 1] - 1; n++; } });
      if (n) { prev = prev * (1 + s / n); out[t] = prev; } else out[t] = null;
    }
    return out;
  };
  SI.benchName = () => SI.state.bench === 'VNINDEX' && vnArr() ? 'VN-Index' : 'Trung bình ngành (EW)';
  SI.bench = () => { const idx = SI.indexMap(); if (!idx) return null; const k = 'bench' + SI.state.bench + SI.state.weight + SI.state.liq + SI.state.cov; return SI.cache[k] || (SI.cache[k] = benchSeries(idx, SI.pool())); };
  // Relative return (điểm %) theo cửa sổ win tuần so với benchmark. Trả {map, src}.
  SI.rel = (win = SI.state.win) => {
    const ck = 'rel' + win + SI.state.bench + SI.state.weight + SI.state.liq + SI.state.cov; if (SI.cache[ck]) return SI.cache[ck];
    const idx = SI.indexMap(), pool = SI.pool(), out = {};
    let res;
    if (idx) {
      const b = SI.bench();
      pool.forEach(k => {
        const a = idx[k]; if (!a) return;
        out[k] = a.map((v, t) => {
          if (t < win || !isNum(v) || !isNum(a[t - win]) || a[t - win] <= 0) return null;
          const r = (v / a[t - win] - 1) * 100;
          if (!b) return r;
          return isNum(b[t]) && isNum(b[t - win]) && b[t - win] > 0 ? r - (b[t] / b[t - win] - 1) * 100 : null;
        });
      });
      res = {map: out, src: 'computed'};
    } else if (SI.hasWin('rs_ret', win)) {
      const p = SI.ser('rs_ret')[String(win)];
      pool.forEach(k => { if (p[k]) out[k] = p[k]; });
      let mx = 0; Object.values(out).forEach(a => a.forEach(v => { if (isNum(v) && Math.abs(v) > mx) mx = Math.abs(v); }));
      if (mx > 0 && mx <= 3) Object.keys(out).forEach(k => { out[k] = out[k].map(v => isNum(v) ? v * 100 : v); });
      res = {map: out, src: 'precomputed'};
    } else res = {map: null, src: null};
    return SI.cache[ck] = res;
  };
  // Hạng (1 = mạnh nhất) mỗi tuần trong tập keys.
  SI.rank = (map, keys) => {
    const out = {}, cnt = new Array(SI.N).fill(0); keys.forEach(k => { out[k] = new Array(SI.N).fill(null); });
    for (let t = 0; t < SI.N; t++) {
      const arr = []; keys.forEach(k => { const v = map[k] && map[k][t]; if (isNum(v)) arr.push([k, v]); });
      arr.sort((a, b) => b[1] - a[1]);
      // Đồng hạng (chênh < 1e-9) cùng nhận hạng nhỏ nhất của nhóm: 1, 2, 2, 4.
      arr.forEach(([k, v], r) => { out[k][t] = r > 0 && Math.abs(arr[r - 1][1] - v) < 1e-9 ? out[arr[r - 1][0]][t] : r + 1; }); cnt[t] = arr.length;
    }
    return {rank: out, n: cnt};
  };
  SI.relRank = () => {
    const ck = 'rr' + SI.state.win + SI.state.bench + SI.state.weight + SI.state.liq + SI.state.cov; if (SI.cache[ck]) return SI.cache[ck];
    const r = SI.rel(); let res = null;
    if (r.map) res = SI.rank(r.map, Object.keys(r.map));
    else if (SI.ser('rs_rank')) {
      const pool = SI.pool(), rk = {}; pool.forEach(k => { if (SI.ser('rs_rank')[k]) rk[k] = SI.ser('rs_rank')[k]; });
      const n = new Array(SI.N).fill(0); for (let t = 0; t < SI.N; t++) Object.values(rk).forEach(a => { if (isNum(a[t])) n[t] = Math.max(n[t], a[t]); });
      res = {rank: rk, n};
    }
    return SI.cache[ck] = res;
  };
  SI.leaders = (n = 8) => {
    const rr = SI.relRank(), pool = SI.pool(); if (!rr) return pool.slice(0, n);
    const t = SI.lastIdx();
    return Object.keys(rr.rank).map(k => [k, rr.rank[k][Math.min(t, SI.N - 1)]]).filter(x => isNum(x[1])).sort((a, b) => a[1] - b[1]).slice(0, n).map(x => x[0]);
  };
  // Hạng hiện tại, leo hạng (so với `back` tuần trước).
  SI.rankMove = (back = 13) => {
    const rr = SI.relRank(); if (!rr) return null; const t = SI.lastIdx();
    return Object.keys(rr.rank).map(k => { const a = rr.rank[k], now = a[t], was = a[Math.max(0, t - back)]; return {key: k, now, was, move: isNum(now) && isNum(was) ? was - now : null}; }).filter(x => isNum(x.now));
  };

  SI.view1 = () => SI.view();
  SI.setHover = (i, from) => {
    if (SI.state.hover === i) return; SI.state.hover = i;
    SI.charts.forEach(c => { if (c !== from) { c.setCross && c.setCross(i); c.onHover && c.onHover(i); } });
  };
  SI.setZoom = z => { SI.state.zoom = z; SI.emit('zoom'); };
})();
