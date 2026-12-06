/* Nguồn cung khí tự nhiên — lõi dùng chung (window.GasCore).
   Dữ liệu: window.GAS_TRACKER (data/gas-tracker.js, dựng bởi scripts/gas_supply/build_bundle.py), mỗi quan sát theo schema chuẩn hoá.
   Nguyên tắc: thiếu ≠ 0; không nội suy, không forward-fill, không nối đường qua khoảng trống; chart không có dữ liệu thì ẩn.
   API: xem data/gas-supply/reports/ui-core-api.md */
(() => {
  'use strict';
  const NS = (window.GasCore = window.GasCore || {});

  /* ---------- màu & định dạng ---------- */
  const C = NS.colors = {
    gas: '#2938A8', lng: '#D98E04', ncs: '#1D2678', cl: '#0891B2', mtc: '#7A3E9D', sh: '#2B8E91',
    pos: '#2E9E6B', neg: '#C62828', base: '#8A93A6', miss: '#D6DAE3', plan: '#9FB0E6', navy: '#1D2678', teal: '#59C5C8', purple: '#861C52', gold: '#E0A800',
    palette: ['#1D2678', '#2938A8', '#59C5C8', '#861C52', '#D98E04', '#0891B2', '#7A3E9D', '#6171C5', '#2B8E91', '#B3BDE8']
  };
  NS.basinColor = id => ({ basin_nam_con_son: C.ncs, basin_cuu_long: C.cl, basin_malay_tho_chu: C.mtc, basin_song_hong: C.teal }[id]);
  const dark = () => document.documentElement.dataset.theme === 'dark';
  const ink = () => (dark() ? '#C9CEE6' : '#334155');
  const grid = () => (dark() ? 'rgba(255,255,255,.09)' : 'rgba(51,65,85,.10)');
  NS.fmt = (v, d) => {
    if (v == null || !isFinite(v)) return 'N/A';
    const a = Math.abs(v);
    const dec = d != null ? d : a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 1 : a >= 1 ? 2 : 3;
    return v.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: dec });
  };
  NS.pct = (v, d = 1) => (v == null || !isFinite(v) ? 'N/A' : (v > 0 ? '+' : '') + v.toLocaleString('vi-VN', { maximumFractionDigits: d, minimumFractionDigits: d }) + '%');
  NS.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const esc = NS.esc;
  /* Việt hoá đơn vị hiển thị (giá trị gốc trong dữ liệu vẫn giữ nguyên tiếng Anh/viết tắt). */
  const UNIT_EXACT = { kt: 'nghìn tấn', mt: 'triệu tấn', musd: 'triệu USD', maud: 'triệu AUD', tonnes: 'tấn', tonne: 'tấn', 'usd/tonne': 'USD/tấn', 'usd/t': 'USD/tấn', mmcf: 'triệu ft³ (MMcf)', 'mmscf/day': 'MMscf/ngày', 'boe/day': 'BOE/ngày', 'usd/mcf': 'USD/nghìn ft³', pct: '%', percent: '%', mtpa: 'triệu tấn/năm' };
  NS.unitLabel = u => {
    let s = String(u || '').trim(); if (!s) return '';
    const ex = UNIT_EXACT[s.toLowerCase()]; if (ex) return ex;
    s = s.replace(/_/g, ' ').replace(/\bSm3\b/g, 'Sm³').replace(/m3/g, 'm³').replace(/Sm³/gi, 'Sm³').replace(/^million /i, 'triệu ').replace(/^billion /i, 'tỷ ').replace(/^thousand /i, 'nghìn ')
      .replace(/\b(per day|\/day)\b/gi, '/ngày').replace(/\bper year\b|\/year\b/gi, '/năm').replace(/\bper month\b|\/month\b/gi, '/tháng').replace(/\btonnes?\b/gi, 'tấn').replace(/\bmm3 per day\b/gi, 'triệu m³/ngày');
    return s.replace(/\s+\//g, '/').replace(/\s{2,}/g, ' ');
  };
  /* Tên tài sản/đối tác bằng tiếng Việt, ưu tiên bảng này rồi mới tới asset_name trong dữ liệu. */
  const ISO = { idn: 'Indonesia', mys: 'Malaysia', usa: 'Hoa Kỳ', aus: 'Úc', qat: 'Qatar', rus: 'Nga', are: 'UAE', brn: 'Brunei', sgp: 'Singapore', kor: 'Hàn Quốc', jpn: 'Nhật Bản', chn: 'Trung Quốc', tha: 'Thái Lan', ind: 'Ấn Độ', png: 'Papua New Guinea', omn: 'Oman', nga: 'Nigeria', ago: 'Angola', dza: 'Algeria', ven: 'Venezuela', mex: 'Mexico', can: 'Canada', nor: 'Na Uy', gbr: 'Anh', fra: 'Pháp', deu: 'Đức', twn: 'Đài Loan', phl: 'Philippines', world: 'Toàn thế giới' };
  const VI_ASSET = { vn_total: 'Toàn quốc', region_dong_nam_bo: 'Đông Nam Bộ', region_tay_nam_bo: 'Tây Nam Bộ', basin_cuu_long: 'Bể Cửu Long', basin_nam_con_son: 'Bể Nam Côn Sơn', basin_malay_tho_chu: 'Bể Malay–Thổ Chu', basin_song_hong: 'Bể Sông Hồng', pm3_caa: 'PM3–CAA', vsp: 'Vietsovpetro', terminal_thi_vai: 'LNG Thị Vải', terminal_cai_mep: 'LNG Cái Mép', world: 'Toàn thế giới' };
  NS.countryName = iso => ISO[String(iso || '').toLowerCase()] || String(iso || '').toUpperCase();
  NS.viAsset = VI_ASSET;
  /* Nhãn trạng thái số liệu (data_status) bằng tiếng Việt. */
  NS.STATUS_LABEL = { 'reported actual': 'Số thực hiện công bố', 'official preliminary': 'Số sơ bộ chính thức', 'official estimated actual': 'Ước thực hiện do nguồn công bố', 'derived from reported data': 'Tính từ số liệu công bố', 'planned capacity': 'Công suất kế hoạch', 'planned milestone': 'Mốc kế hoạch', 'vendor estimated': 'Ước tính của nhà cung cấp', missing: 'Thiếu số liệu' };
  NS.statusLabel = s => NS.STATUS_LABEL[String(s || '').toLowerCase()] || String(s || '');
  /* Phạm vi (scope) trong dữ liệu có thể là tiếng Anh: dịch các cụm đã biết, giữ nguyên phần còn lại. */
  const SCOPE_VI = [[/Vietnam national/gi, 'Toàn quốc'], [/\bPM3[ -–]CAA PSC\b/g, 'Hợp đồng chia sản phẩm PM3–CAA'], [/\(Hibiscus-reported\)/gi, '(số do Hibiscus công bố)'], [/\bsouth[- ]?east(?:ern)?\b/gi, 'Đông Nam Bộ'], [/\bsouth[- ]?west(?:ern)?\b/gi, 'Tây Nam Bộ'], [/\bnational\b/gi, 'toàn quốc'], [/\bgross\b/gi, 'gộp (gross)'], [/\bnet entitlement\b/gi, 'phần hưởng (net entitlement)'], [/\bnet\b/gi, 'ròng (net)']];
  NS.scopeLabel = t => SCOPE_VI.reduce((a, [re, to]) => a.replace(re, to), String(t || ''));
  NS.h = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const h = NS.h;

  /* ---------- thời gian ---------- */
  const STEP = { monthly: 1, quarterly: 3, semiannual: 6, annual: 12 };
  NS.STEP = STEP;
  NS.FREQ_LABEL = { daily: 'Ngày', weekly: 'Tuần', monthly: 'Tháng', quarterly: 'Quý', semiannual: 'Bán niên', annual: 'Năm' };
  const mkey = d => String(d || '').slice(0, 7);
  NS.mkey = mkey;
  NS.addM = (k, n) => { const y = +k.slice(0, 4), m = +k.slice(5, 7) - 1 + n; const yy = y + Math.floor(m / 12), mm = ((m % 12) + 12) % 12; return yy + '-' + String(mm + 1).padStart(2, '0'); };
  const addM = NS.addM;
  NS.diffM = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
  NS.dim = k => new Date(+k.slice(0, 4), +k.slice(5, 7), 0).getDate();
  NS.label = (k, freq) => {
    const y = k.slice(0, 4), m = +k.slice(5, 7);
    if (freq === 'annual') return y;
    if (freq === 'quarterly') return 'Q' + Math.ceil(m / 3) + '/' + y.slice(2);
    if (freq === 'semiannual') return (m <= 6 ? '6T đầu/' : '6T cuối/') + y.slice(2);
    return String(m).padStart(2, '0') + '/' + y.slice(2);
  };
  /* Nhãn kỳ đầy đủ năm cho chân card, caption và CSV: T11/2026 · Q3/2026 · 6T đầu/2026 · 2026. */
  NS.periodLabel = (end, freq) => {
    const s = String(end || ''); if (!/^\d{4}/.test(s)) return s;
    const y = s.slice(0, 4), m = +s.slice(5, 7) || 1;
    if (freq === 'annual') return y;
    if (freq === 'quarterly') return 'Q' + Math.ceil(m / 3) + '/' + y;
    if (freq === 'semiannual') return (m <= 6 ? '6T đầu/' : '6T cuối/') + y;
    if (freq === 'monthly') return 'T' + m + '/' + y;
    return s.length >= 10 ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + y : (s.length >= 7 ? 'T' + m + '/' + y : y);
  };
  NS.dateVi = d => { const s = String(d || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : String(d || ''); };
  NS.axis = (keys, freq) => {
    const ks = keys.filter(Boolean).sort(); if (!ks.length) return [];
    const st = STEP[freq] || 1, out = []; let k = ks[0];
    while (k <= ks[ks.length - 1]) { out.push(k); k = addM(k, st); }
    return out;
  };

  /* ---------- dữ liệu ---------- */
  const ACTUAL = ['reported actual', 'official preliminary', 'official estimated actual', 'derived from reported data'];
  NS.ACTUAL = ACTUAL;
  let _all = null;
  NS.reload = () => { _all = null; NS._mp = null; };
  const G = () => window.GAS_TRACKER || {};
  NS.assets = () => { const m = {}, g = G(), list = g.asset_master || (g.assets && g.assets.assets) || (Array.isArray(g.assets) ? g.assets : []); list.forEach(a => { if (a && a.asset_id) m[a.asset_id] = a; }); return m; };
  NS.assetName = id => {
    if (VI_ASSET[id]) return VI_ASSET[id];
    const m = String(id || '').match(/^partner_(.+)$/); if (m) return NS.countryName(m[1]);
    const a = NS.assets()[id]; return (a && a.asset_name) || String(id || '').replace(/^(basin|field|region|project|terminal)_/, '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  };
  function all() {
    if (_all) return _all;
    const g = G(), rows = [];
    Object.keys(g).forEach(ds => {
      if (ds[0] === '_' || ds === 'asset_master') return;
      const d = g[ds], list = Array.isArray(d) ? d : d && d.observations;
      if (!Array.isArray(list)) return;
      list.forEach(o => {
        if (!o) return;
        let v = o.value == null || o.value === '' ? null : +o.value;
        const isMs = /^milestone/.test(o.metric_id || '') || /milestones$/.test(ds);
        let end = String(o.period_end || o.observation_date || o.date || '').slice(0, 10);
        if (end.length === 4) end += '-01-01'; else if (end.length === 7) end += '-01';
        if (!end && !isMs && o.target_year) end = o.target_year + '-12-31';
        if (!end && !isMs) end = String(o.retrieved_at || '').slice(0, 10);
        if (v == null && isMs) v = 0; // mốc tiến độ không có giá trị số
        if (v == null && o.value_min != null && o.value_max != null && isFinite(+o.value_min)) v = +o.value_min; // khoảng công bố: v = cận dưới, cận trên ở raw.value_max (UI-C)
        if (v == null || !isFinite(v) || !end) return; // thiếu ≠ 0: bỏ khỏi chuỗi số
        rows.push({
          ds, metric: o.metric_id, asset: o.asset_id, end, start: String(o.period_start || end).slice(0, 10), k: mkey(end),
          freq: String(o.frequency || 'monthly').toLowerCase(), v, unit: o.unit || '', unit0: o.original_unit || '',
          status: String(o.data_status || 'reported actual').toLowerCase(), scope: o.scope || '', basis: o.measurement_basis || '',
          fiscal: o.original_fiscal_period || '', url: o.source_url || '', src: o.source_id || '', doc: o.source_document || '',
          page: o.source_page || '', pub: String(o.publication_date || ''), got: String(o.retrieved_at || ''), rev: o.revision_id == null ? '' : String(o.revision_id), raw: o
        });
      });
    });
    // phiên bản mới nhất (theo ngày công bố rồi revision) thắng
    const best = new Map();
    rows.forEach(r => {
      const id = [r.ds, r.metric, r.asset, r.freq, r.end, r.scope, r.raw.milestone_type || '', r.raw.series_id || '', r.status === 'official preliminary' ? 'p' : 'f'].join('|');
      const o = best.get(id);
      if (!o || (r.pub + '~' + r.rev) >= (o.pub + '~' + o.rev)) best.set(id, r);
    });
    // số chính thức/thực hiện thay số sơ bộ cùng kỳ
    const final = new Set([...best.values()].filter(r => r.status !== 'official preliminary').map(r => [r.metric, r.asset, r.freq, r.end, r.scope].join('|')));
    _all = [...best.values()].filter(r => r.status !== 'official preliminary' || !final.has([r.metric, r.asset, r.freq, r.end, r.scope].join('|'))).sort((a, b) => (a.end < b.end ? -1 : a.end > b.end ? 1 : 0));
    return _all;
  }
  NS.hasData = () => all().length > 0;
  /* obs({metric, asset, assetPrefix, freq, status:'actual'|'any'|[...], ds, where}) → mảng quan sát đã chuẩn hoá, tăng dần theo kỳ. */
  /* Bí danh metric_id: tên chuẩn → các metric_id thực tế trong dữ liệu (ưu tiên theo thứ tự). */
  NS.alias = {};
  const metricsPresent = () => (NS._mp = NS._mp || [...new Set(all().map(r => r.metric))]);
  NS.resolve = name => { const al = [name, ...(NS.alias[name] || [])], mp = metricsPresent(); return al.find(a => mp.includes(a)) || name; };
  NS.obs = (f = {}) => {
    const expand = m => (f.exact ? [m] : [m, ...(NS.alias[m] || [])]);
    const ms = f.metric == null ? null : [].concat(f.metric).flatMap(expand);
    const st = f.status == null || f.status === 'actual' ? ACTUAL : f.status === 'any' ? null : [].concat(f.status).map(s => s.toLowerCase());
    return all().filter(r => (!ms || ms.includes(r.metric)) && (f.asset == null || r.asset === f.asset) && (!f.assetPrefix || String(r.asset).startsWith(f.assetPrefix)) &&
      (!f.freq || r.freq === f.freq) && (!f.ds || r.ds === f.ds) && (!st || st.includes(r.status)) && (!f.where || f.where(r)));
  };
  NS.groupBy = (list, fn) => { const m = new Map(); list.forEach(r => { const k = fn(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); }); return m; };
  NS.freqs = list => { const s = new Set(list.map(r => r.freq)); return ['daily', 'weekly', 'monthly', 'quarterly', 'semiannual', 'annual'].filter(f => s.has(f)); };
  /* Giữ một đơn vị duy nhất (đơn vị của quan sát mới nhất) để không trộn đơn vị. */
  NS.oneUnit = list => { if (!list.length) return list; const u = list[list.length - 1].unit; return list.filter(r => r.unit === u); };
  NS.toMap = list => { const m = new Map(); list.forEach(r => m.set(r.k, r.v)); return m; };
  NS.align = (map, keys) => keys.map(k => (map.has(k) ? map.get(k) : null));
  NS.meta = list => {
    const l = list.filter(Boolean); if (!l.length) return {};
    const last = l.reduce((a, b) => (b.end > a.end ? b : a));
    const pubs = l.map(r => r.pub).filter(Boolean).sort();
    return { first: l[0].end, last: last.end, freq: last.freq, pub: pubs[pubs.length - 1] || '', status: last.status, prelim: l.some(r => r.end === last.end && r.status === 'official preliminary'), est: l.some(r => r.end === last.end && r.status === 'official estimated actual') };
  };
  NS.srcNames = { pgv_investor_bulletin: 'PGV · Bản tin nhà đầu tư', hibiscus_cbu: 'Hibiscus Petroleum · CBU', nso: 'Cục Thống kê', petrovietnam: 'Petrovietnam', pvgas: 'PV GAS', vietsovpetro: 'Vietsovpetro', un_comtrade: 'UN Comtrade', comtrade: 'UN Comtrade', un_comtrade_mirror: 'UN Comtrade (số liệu phía đối tác)', customs: 'Hải quan Việt Nam', eia: 'EIA (Mỹ)', eia_ng_move_poe2: 'EIA (Mỹ)', abs: 'Cơ quan Thống kê Úc (ABS)', abs_merch_exp: 'Cơ quan Thống kê Úc (ABS)', dosm: 'DOSM (Malaysia)', giignl: 'GIIGNL', giignl_annual_report: 'GIIGNL · Báo cáo thường niên', nso_monthly_report: 'Cục Thống kê · Báo cáo KT-XH hàng tháng', wi_industry_1265367: 'WiData (EIA khí khô)', pvgas_press: 'PV GAS (thông tin công bố)', pvgas_ktn_via_press: 'PV GAS · Chi nhánh Khí Tây Nam Bộ', vietsovpetro_press: 'Vietsovpetro (thông tin công bố)', associated_gas_press: 'Petrovietnam/Vietsovpetro (thông tin công bố)', petrovietnam_via_moit: 'Petrovietnam · Bộ Công Thương', derived_sum_of_monthly: 'Cục Thống kê (tổng 12 tháng, tính toán)', derived: 'Tính toán từ số liệu công bố', goget: 'Global Energy Monitor', wi: 'WiData', wimcp: 'WiData' };
  NS.srcName = id => (id ? NS.srcNames[id] || String(id).replace(/_/g, ' ') : '');
  /* Chỉ ghi tên nguồn (chuẩn power-chart-source.js: không tên file, không diễn giải); trùng tên thì gộp, giữ liên kết đầu tiên. */
  NS.sources = list => {
    const seen = new Map();
    list.forEach(r => { const label = NS.srcName(r.src) || ((r.url || '').match(/\/\/([^/]+)/) || [])[1] || ''; if (!label) return; seen.delete(label); seen.set(label, { label, url: r.url || '', doc: '' }); });
    return [...seen.values()].slice(-3);
  };

  /* ---------- tính toán chuỗi (mảng theo trục liên tục, null = thiếu) ---------- */
  const num = v => typeof v === 'number' && isFinite(v);
  NS.num = num;
  NS.lagArr = (a, n) => a.map((_, i) => (i - n >= 0 ? a[i - n] : null));
  NS.yoy = (a, lag = 12) => a.map((v, i) => (i >= lag && num(v) && num(a[i - lag]) && a[i - lag] !== 0 ? (v / a[i - lag] - 1) * 100 : null));
  NS.chg = (a, lag = 12) => a.map((v, i) => (i >= lag && num(v) && num(a[i - lag]) ? v - a[i - lag] : null));
  NS.ma = (a, n) => a.map((_, i) => { if (i < n - 1) return null; let s = 0; for (let j = i - n + 1; j <= i; j++) { if (!num(a[j])) return null; s += a[j]; } return s / n; });
  NS.sumWin = (a, n) => NS.ma(a, n).map(v => (v == null ? null : v * n));
  NS.cagr = (v0, v1, years) => (num(v0) && num(v1) && v0 > 0 && v1 > 0 && years > 0 ? (Math.pow(v1 / v0, 1 / years) - 1) * 100 : null);
  NS.pctile = (arr, p) => { const a = arr.filter(num).sort((x, y) => x - y); if (!a.length) return null; const i = (a.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); };
  NS.mean = a => { const b = a.filter(num); return b.length ? b.reduce((x, y) => x + y, 0) / b.length : null; };
  /* Gộp chuỗi tháng thành quý/năm bằng cách cộng, chỉ khi đủ các tháng của kỳ. keys liên tục. */
  NS.aggregate = (map, freq) => {
    const st = STEP[freq]; if (!st || st === 1) return map;
    const out = new Map(), ends = new Set([...map.keys()].map(k => { const m = +k.slice(5, 7), e = Math.ceil(m / st) * st; return k.slice(0, 4) + '-' + String(e).padStart(2, '0'); }));
    ends.forEach(e => { let s = 0, ok = true; for (let i = 0; i < st; i++) { const v = map.get(addM(e, -i)); if (!num(v)) { ok = false; break; } s += v; } if (ok) out.set(e, s); });
    return out;
  };
  NS.tonUnit = unit => (/million.*m3|triệu.*m3|triệu.*m³|million.*m³/i.test(unit) ? { div: 1000, unit: 'tỷ m³' } : null);

  /* ---------- bộ lọc thời gian toàn cục ---------- */
  const state = NS.range = { mode: '5Y', from: '', to: '' };
  const listeners = new Set();
  NS.onRange = fn => listeners.add(fn);
  NS.clipKeys = keys => {
    if (!keys.length) return keys;
    const last = keys[keys.length - 1];
    if (state.mode === 'All') return keys;
    if (state.mode === 'custom') return keys.filter(k => (!state.from || k >= state.from) && (!state.to || k <= state.to));
    const yrs = { '1Y': 1, '3Y': 3, '5Y': 5, '10Y': 10 }[state.mode] || 5, from = addM(last, -yrs * 12 + 1);
    return keys.filter(k => k >= from);
  };
  NS.clipYears = years => {
    if (!years.length || state.mode === 'All') return years;
    const last = Math.max(...years);
    if (state.mode === 'custom') return years.filter(y => (!state.from || y >= +state.from.slice(0, 4)) && (!state.to || y <= +state.to.slice(0, 4)));
    const yrs = { '1Y': 1, '3Y': 3, '5Y': 5, '10Y': 10 }[state.mode] || 5;
    return years.filter(y => y > last - yrs);
  };
  NS.timeBar = () => {
    const bar = h('div', 'gas-timebar');
    const TB = { '1Y': '1 năm', '3Y': '3 năm', '5Y': '5 năm', '10Y': '10 năm', All: 'Tất cả' };
    bar.innerHTML = '<span class="gas-tb-l">Khoảng thời gian</span>' + ['1Y', '3Y', '5Y', '10Y', 'All'].map(m => `<button type="button" data-m="${m}" class="${state.mode === m ? 'on' : ''}">${TB[m]}</button>`).join('') +
      '<button type="button" data-m="custom" class="' + (state.mode === 'custom' ? 'on' : '') + '">Tuỳ chọn</button><span class="gas-tb-c" hidden><input type="month" data-f="from" aria-label="Từ tháng"> – <input type="month" data-f="to" aria-label="Đến tháng"></span>';
    const cust = bar.querySelector('.gas-tb-c');
    const sync = () => { bar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.m === state.mode)); cust.hidden = state.mode !== 'custom'; };
    bar.addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (!b) return; state.mode = b.dataset.m; sync(); listeners.forEach(f => f()); });
    bar.addEventListener('change', e => { const i = e.target.closest('input[data-f]'); if (!i) return; state[i.dataset.f] = i.value; listeners.forEach(f => f()); });
    return bar;
  };

  /* ---------- Chart.js ---------- */
  const groups = new Map();
  const crossPlugin = {
    id: 'gasCross',
    afterEvent(ch, args) {
      const o = ch.options.plugins.gasCross; if (!o || !o.group) return;
      const e = args.event;
      if (e.type === 'mouseout') { (groups.get(o.group) || []).forEach(c => { if (c.$gasX != null) { c.$gasX = null; c.draw(); } }); return; }
      if (e.type !== 'mousemove') return;
      const els = ch.getElementsAtEventForMode(e, 'index', { intersect: false }, false);
      if (!els.length) return;
      const lab = ch.data.labels[els[0].index];
      (groups.get(o.group) || []).forEach(c => { const i = c.data.labels.indexOf(lab); const x = i >= 0 ? c.scales.x.getPixelForValue(i) : null; if (c.$gasX !== x) { c.$gasX = x; if (c !== ch) c.draw(); } });
    },
    afterDatasetsDraw(ch) {
      const o = ch.options.plugins.gasCross; if (!o || !o.group || ch.$gasX == null) return;
      const { ctx, chartArea: a } = ch; ctx.save(); ctx.strokeStyle = dark() ? 'rgba(255,255,255,.35)' : 'rgba(29,38,120,.35)'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(ch.$gasX, a.top); ctx.lineTo(ch.$gasX, a.bottom); ctx.stroke(); ctx.restore();
    },
    afterDestroy(ch) { const o = ch.options.plugins.gasCross; if (o && o.group && groups.has(o.group)) groups.set(o.group, groups.get(o.group).filter(c => c !== ch)); }
  };
  const zoomPlugin = {
    id: 'gasZoom',
    afterDatasetsDraw(ch) { const s = ch.$gasSel; if (!s) return; const { ctx, chartArea: a } = ch; ctx.save(); ctx.fillStyle = 'rgba(41,56,168,.12)'; ctx.fillRect(Math.min(s.x0, s.x1), a.top, Math.abs(s.x1 - s.x0), a.bottom - a.top); ctx.restore(); }
  };
  if (window.Chart) { try { Chart.register(crossPlugin, zoomPlugin); } catch (e) { /* đã đăng ký */ } }

  NS.hatch = (color) => {
    const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d');
    x.fillStyle = 'rgba(255,255,255,.0)'; x.fillRect(0, 0, 8, 8); x.strokeStyle = color; x.lineWidth = 2; x.beginPath(); x.moveTo(-2, 10); x.lineTo(10, -2); x.stroke();
    return x.createPattern(c, 'repeat');
  };

  /* spec: {labels, datasets:[{label,data,color,type:'bar'|'line',fill,stack,y:'y'|'y2',dash,width,hidden,posneg,tip:[],hatch,point,colors:[],order}],
            y:{title,fmt,pct,min,max,suggestedMin,zero}, y2:{...}, stacked, horizontal, ref:[{y,label,color}], group, freq, legend, onZoom} */
  NS.cartesian = (host, s) => {
    const cv = h('canvas'); const wrap = h('div', 'gas-cv'); wrap.append(cv); host.append(wrap);
    const T = ink(), horizontal = !!s.horizontal;
    const mk = (d, i) => {
      const col = d.color || C.palette[i % C.palette.length], isBar = (d.type || 'line') === 'bar';
      const o = { type: isBar ? 'bar' : 'line', label: d.label, data: d.data, yAxisID: d.y || 'y', order: d.order != null ? d.order : (isBar ? 2 : 1), hidden: !!d.hidden, spanGaps: false, tip: d.tip };
      if (d.stack) o.stack = d.stack;
      if (isBar) {
        o.backgroundColor = d.hatch ? NS.hatch(col) : d.posneg ? d.data.map(v => (v == null ? col : v >= 0 ? C.pos : C.neg)) : d.colors || col;
        o.borderColor = d.hatch ? col : 'transparent'; o.borderWidth = d.hatch ? 1.2 : 0; o.borderRadius = 2; o.maxBarThickness = 28; o.categoryPercentage = .82; o.barPercentage = .9;
      } else {
        o.borderColor = col; o.backgroundColor = d.fill ? col + '33' : col; o.borderWidth = d.width != null ? d.width : 2; o.borderDash = d.dash || []; o.pointRadius = d.point != null ? d.point : (d.data.length > 40 ? 0 : 2.5); o.pointHoverRadius = 4; o.tension = 0; o.fill = d.fill ? (d.fill === true ? 'origin' : d.fill) : false;
      }
      return o;
    };
    const idx = horizontal ? 'y' : 'x', val = horizontal ? 'x' : 'y';
    const ax = (t, o, pos) => ({ position: pos, title: { display: !!(o && o.title), text: o && o.title, color: T, font: { size: 11, weight: 600 } }, grid: { color: grid(), drawOnChartArea: pos !== 'right' }, border: { display: false }, ticks: { color: T, font: { size: 11, weight: 600 }, callback: v => (o && o.tick ? o.tick(v) : NS.fmt(v, o && o.pct ? 0 : undefined) + (o && o.pct ? '%' : '')) }, min: o && o.min, max: o && o.max, suggestedMin: o && o.suggestedMin, suggestedMax: o && o.suggestedMax, beginAtZero: o && o.zero !== false && !(o && (o.min != null || o.suggestedMin != null)), stacked: !!s.stacked });
    const scales = {};
    scales[idx] = { stacked: !!s.stacked, grid: { display: false }, border: { color: grid() }, ticks: { color: T, font: { size: 11, weight: 600 }, maxRotation: 0, autoSkip: true, autoSkipPadding: 8 }, reverse: horizontal };
    scales[val] = ax(val, s.y, horizontal ? 'bottom' : 'left');
    if (s.y2) { scales.y2 = ax('y2', s.y2, 'right'); scales.y2.beginAtZero = s.y2.zero === true; scales.y2.stacked = false; }
    const refPlugin = { id: 'gasRef', afterDatasetsDraw(ch) { (s.ref || []).forEach(r => { const sc = ch.scales[r.axis || (horizontal ? 'x' : 'y')]; if (!sc) return; const p = sc.getPixelForValue(r.y), a = ch.chartArea, ctx = ch.ctx; ctx.save(); ctx.strokeStyle = r.color || C.base; ctx.lineWidth = 1.2; ctx.setLineDash(r.dash === false ? [] : [5, 4]); ctx.beginPath(); if (horizontal) { ctx.moveTo(p, a.top); ctx.lineTo(p, a.bottom); } else { ctx.moveTo(a.left, p); ctx.lineTo(a.right, p); } ctx.stroke(); if (r.label) { ctx.fillStyle = r.color || C.base; ctx.font = '600 10px Inter,sans-serif'; ctx.textAlign = 'right'; ctx.fillText(r.label, a.right - 4, p - 4); } ctx.restore(); }); } };
    const cfg = {
      data: { labels: horizontal ? s.labels.map(l => String(l).split(' · ')) : s.labels, datasets: s.datasets.map(mk) },
      plugins: [refPlugin],
      options: {
        responsive: true, maintainAspectRatio: false, animation: false, indexAxis: horizontal ? 'y' : 'x', interaction: { mode: 'index', intersect: false },
        layout: { padding: { top: 4, right: 4 } },
        plugins: {
          legend: { display: s.legend !== false, position: 'bottom', labels: { filter: it => s.datasets[it.datasetIndex].legend !== false, color: T, usePointStyle: true, pointStyle: 'rectRounded', boxWidth: 8, boxHeight: 8, padding: 12, font: { size: 11, weight: 600 } } },
          gasCross: s.group ? { group: s.group } : {},
          tooltip: {
            backgroundColor: dark() ? '#0F1226' : '#1D2678', titleFont: { size: 11 }, bodyFont: { size: 11 }, padding: 8, filter: it => it.raw != null && !s.datasets[it.datasetIndex].notip,
            callbacks: {
              label: it => { const d = s.datasets[it.datasetIndex], ax = d.y === 'y2' ? s.y2 : s.y, v = it.raw; if (d.tiponly) return ' ' + d.label + ': ' + ((d.tip && d.tip[it.dataIndex]) || ''); const f = ax && ax.tipfmt ? ax.tipfmt(v) : NS.fmt(v) + (ax && ax.pct ? '%' : ''); return ' ' + d.label + ': ' + f + (ax && !ax.pct && ax.unit ? ' ' + ax.unit : '') + (d.tip && d.tip[it.dataIndex] ? ' · ' + d.tip[it.dataIndex] : ''); }
            }
          }
        },
        scales
      }
    };
    const ch = new Chart(cv, cfg);
    if (s.group) { if (!groups.has(s.group)) groups.set(s.group, []); groups.get(s.group).push(ch); }
    // kéo chọn để zoom, bấm đúp để về mặc định
    if (!horizontal && s.onZoom) {
      let down = null;
      cv.addEventListener('mousedown', e => { const r = cv.getBoundingClientRect(); down = e.clientX - r.left; });
      cv.addEventListener('mousemove', e => { if (down == null) return; const r = cv.getBoundingClientRect(); ch.$gasSel = { x0: down, x1: e.clientX - r.left }; ch.draw(); });
      window.addEventListener('mouseup', e => {
        if (down == null) return; const r = cv.getBoundingClientRect(), x1 = e.clientX - r.left, x0 = down; down = null; ch.$gasSel = null;
        if (Math.abs(x1 - x0) < 12) { ch.draw(); return; }
        const i0 = Math.max(0, Math.round(ch.scales.x.getValueForPixel(Math.min(x0, x1)))), i1 = Math.min(s.labels.length - 1, Math.round(ch.scales.x.getValueForPixel(Math.max(x0, x1))));
        if (i1 > i0) s.onZoom(i0, i1);
      });
      cv.addEventListener('dblclick', () => s.onZoom(null, null));
    }
    return ch;
  };

  /* ---------- SVG tuỳ biến ---------- */
  const svgNS = 'http://www.w3.org/2000/svg';
  const S = (tag, attrs, text) => { const n = document.createElementNS(svgNS, tag); Object.keys(attrs || {}).forEach(k => n.setAttribute(k, attrs[k])); if (text != null) n.textContent = text; return n; };
  NS.S = S;
  const tip = (() => {
    let t; return {
      show(e, html) { if (!t) { t = h('div', 'gas-tip'); document.body.append(t); } t.innerHTML = html; t.style.display = 'block'; const w = t.offsetWidth; t.style.left = Math.min(innerWidth - w - 8, e.clientX + 12) + 'px'; t.style.top = (e.clientY + 14) + 'px'; },
      hide() { if (t) t.style.display = 'none'; }
    };
  })();
  NS.tip = tip;
  const lerp = (a, b, t) => Math.round(a + (b - a) * t);
  const mix = (c0, c1, t) => `rgb(${lerp(c0[0], c1[0], t)},${lerp(c0[1], c1[1], t)},${lerp(c0[2], c1[2], t)})`;
  const lum = c => { const m = c.match(/\d+/g).map(Number); return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255; };

  /* heatmap: {rows:[{label,cells:[{v,text?,tip?}|null]}], cols:[label], diverging, fmt, unit, scheme:'blue'|'amber'} */
  NS.heatmap = (host, s) => {
    const avail = Math.max(host.clientWidth || 0, host.parentElement ? host.parentElement.clientWidth : 0) || 1400, cw = s.cols.length > 14 ? Math.max(26, Math.min(44, 900 / s.cols.length)) : Math.max(56, Math.min(160, (avail - 78 - 8) / s.cols.length)), rh = 30, lw = 78, th = 24; /* 07/12/2026: viewBox ≈ bề rộng thật để chữ không bị phóng to ~2,5 lần */
    const W = lw + cw * s.cols.length + 8, Hh = th + rh * s.rows.length + 6;
    const svg = S('svg', { viewBox: `0 0 ${W} ${Hh}`, class: 'gas-svg', role: 'img' });
    const vals = []; s.rows.forEach(r => r.cells.forEach(c => { if (c && num(c.v)) vals.push(c.v); }));
    const lo = Math.min(...vals), hi = Math.max(...vals), mx = Math.max(Math.abs(lo), Math.abs(hi)) || 1;
    const lowC = dark() ? [28, 34, 70] : [236, 240, 252], hiC = s.scheme === 'amber' ? [217, 142, 4] : [29, 38, 120];
    s.cols.forEach((c, j) => svg.append(S('text', { x: lw + cw * j + cw / 2, y: 15, 'text-anchor': 'middle', class: 'gas-ax' }, c)));
    s.rows.forEach((r, i) => {
      svg.append(S('text', { x: lw - 8, y: th + rh * i + rh / 2 + 4, 'text-anchor': 'end', class: 'gas-ax' }, r.label));
      r.cells.forEach((c, j) => {
        const x = lw + cw * j, y = th + rh * i; let fill = C.miss, txt = '';
        if (c && num(c.v)) {
          if (s.diverging) { const t = Math.min(1, Math.abs(c.v) / mx); fill = c.v >= 0 ? mix([240, 248, 244], [46, 158, 107], t) : mix([252, 240, 240], [198, 40, 40], t); } else fill = mix(lowC, hiC, hi === lo ? .5 : (c.v - lo) / (hi - lo));
          txt = c.text != null ? c.text : (s.fmt || NS.fmt)(c.v);
        }
        const g = S('g', {}); const rect = S('rect', { x: x + 1, y: y + 1, width: cw - 2, height: rh - 2, rx: 3, fill, 'fill-opacity': c && num(c.v) ? 1 : (dark() ? .25 : .7) }); g.append(rect);
        if (txt) g.append(S('text', { x: x + cw / 2, y: y + rh / 2 + 4, 'text-anchor': 'middle', class: 'gas-hv', fill: dark() && lum(fill) > .5 ? '#10122A' : lum(fill) > .55 ? '#1D2678' : '#fff' }, txt));
        const html = `<b>${esc(r.label)} · ${esc(s.cols[j])}</b><br>${c && num(c.v) ? esc(c.tip || txt) + (s.unit ? ' ' + esc(s.unit) : '') : 'Không có số liệu'}`;
        rect.addEventListener('mousemove', e => tip.show(e, html)); rect.addEventListener('mouseleave', tip.hide);
        svg.append(g);
      });
    });
    host.append(svg); return svg;
  };

  /* waterfall: {steps:[{label,v,total:bool}], unit, fmt} */
  NS.waterfall = (host, s) => {
    const n = s.steps.length, W = Math.max(520, n * 78), Hh = 300, L = 54, B = 56, T = 18, R = 8, pw = W - L - R, ph = Hh - T - B;
    let run = 0; const bars = s.steps.map(st => { if (st.total) { run = st.v; return { ...st, y0: 0, y1: st.v, end: st.v }; } const y0 = run; run += st.v; return { ...st, y0, y1: run, end: run }; });
    const mn = Math.min(0, ...bars.map(b => Math.min(b.y0, b.y1))), mxv = Math.max(...bars.map(b => Math.max(b.y0, b.y1))), span = (mxv - mn) || 1;
    const lo = s.baseline != null ? s.baseline : (mn < 0 ? mn - span * .05 : Math.max(0, Math.min(...bars.filter(b => b.total).map(b => b.v)) - span * 0.6)), hi = mxv + span * .08;
    const Y = v => T + ph - ((v - lo) / (hi - lo)) * ph, fm = s.fmt || NS.fmt;
    const svg = S('svg', { viewBox: `0 0 ${W} ${Hh}`, class: 'gas-svg', role: 'img' });
    for (let i = 0; i <= 4; i++) { const v = lo + ((hi - lo) * i) / 4, y = Y(v); svg.append(S('line', { x1: L, x2: W - R, y1: y, y2: y, class: 'gas-grid' })); svg.append(S('text', { x: L - 6, y: y + 4, 'text-anchor': 'end', class: 'gas-ax' }, fm(v, 0))); }
    const bw = pw / n;
    bars.forEach((b, i) => {
      const x = L + bw * i + bw * .18, w = bw * .64, ya = Y(b.y0), yb = Y(b.y1), top = Math.min(ya, yb), hh = Math.max(1.5, Math.abs(ya - yb));
      const col = b.total ? (b.color || C.gas) : b.v >= 0 ? C.pos : C.neg;
      const r = S('rect', { x, y: top, width: w, height: hh, rx: 2, fill: col }); const html = `<b>${esc(b.label)}</b><br>${b.total ? '' : (b.v > 0 ? '+' : '')}${fm(b.v)} ${esc(s.unit || '')}`;
      r.addEventListener('mousemove', e => tip.show(e, html)); r.addEventListener('mouseleave', tip.hide); svg.append(r);
      svg.append(S('text', { x: x + w / 2, y: top - 5, 'text-anchor': 'middle', class: 'gas-hv', fill: ink() }, (b.total ? '' : b.v > 0 ? '+' : '') + fm(b.v)));
      if (i < n - 1) svg.append(S('line', { x1: x + w, x2: L + bw * (i + 1) + bw * .18, y1: Y(b.end), y2: Y(b.end), class: 'gas-conn' }));
      const lab = String(b.label), parts = lab.length > 14 ? [lab.slice(0, lab.lastIndexOf(' ', 14) > 4 ? lab.lastIndexOf(' ', 14) : 14), lab.slice(lab.lastIndexOf(' ', 14) > 4 ? lab.lastIndexOf(' ', 14) + 1 : 14)] : [lab];
      parts.forEach((p, k) => svg.append(S('text', { x: x + w / 2, y: Hh - B + 16 + k * 13, 'text-anchor': 'middle', class: 'gas-ax' }, p.length > 17 ? p.slice(0, 16) + '…' : p)));
    });
    host.append(svg); return svg;
  };

  /* gantt: {rows:[{label, sub?, items:[{date:'YYYY-MM-DD', label, done:bool}]}], min?, max?} — thanh nối các mốc: đặc = đã xong, nhạt = kế hoạch. */
  NS.gantt = (host, s) => {
    const dts = []; s.rows.forEach(r => r.items.forEach(i => { dts.push(Date.parse(i.date)); if (i.end) dts.push(Date.parse(i.end)); })); dts.push(Date.now());
    const y0 = new Date(Math.min(...dts)).getFullYear(), y1 = new Date(Math.max(...dts)).getFullYear() + 1, t0 = Date.UTC(s.min || y0, 0, 1), t1 = Date.UTC(s.max || y1, 0, 1);
    const L = 200, R = 20, rh = 54, T = 26, W = 1100, Hh = T + rh * s.rows.length + 10, X = t => L + ((t - t0) / (t1 - t0)) * (W - L - R);
    const svg = S('svg', { viewBox: `0 0 ${W} ${Hh}`, class: 'gas-svg gas-gantt', role: 'img' });
    const span = (s.max || y1) - (s.min || y0), stepY = span > 14 ? 2 : 1;
    for (let y = s.min || y0; y <= (s.max || y1); y += stepY) { const x = X(Date.UTC(y, 0, 1)); svg.append(S('line', { x1: x, x2: x, y1: T - 6, y2: Hh - 6, class: 'gas-grid' })); svg.append(S('text', { x, y: 14, 'text-anchor': 'middle', class: 'gas-ax' }, y)); }
    s.rows.forEach((r, i) => {
      const cy = T + rh * i + rh / 2; if (i % 2 === 0) svg.append(S('rect', { x: 0, y: T + rh * i, width: W, height: rh, class: 'gas-band' }));
      svg.append(S('text', { x: 8, y: cy - 2, class: 'gas-rl' }, r.label.length > 30 ? r.label.slice(0, 29) + '…' : r.label)); if (r.sub) svg.append(S('text', { x: 8, y: cy + 13, class: 'gas-ax' }, r.sub));
      const it = r.items.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
      const itb = it.filter(m => !m.old); for (let k = 0; k < itb.length - 1; k++) { const a = itb[k], b = itb[k + 1], done = a.done && b.done; svg.append(S('line', { x1: X(Date.parse(a.date)), x2: X(Date.parse(b.date)), y1: cy, y2: cy, class: done ? 'gas-gbar' : 'gas-gbar plan' })); }
      let lab = 0;
      it.forEach((m, k) => {
        const x = X(Date.parse(m.date)); if (m.end && m.end > m.date) { const x2 = X(Date.parse(m.end)); if (x2 - x > 3) svg.append(S('rect', { x, y: cy - 5, width: x2 - x, height: 10, rx: 3, class: m.done ? 'gas-dia done' : 'gas-dia plan', opacity: .35 })); }
        const d = S('path', m.old ? { d: `M${x} ${cy - 6}l6 6l-6 6l-6 -6z`, class: 'gas-dia plan', opacity: .45, 'stroke-dasharray': '2 2' } : { d: `M${x} ${cy - 8}l8 8l-8 8l-8 -8z`, class: m.done ? 'gas-dia done' : 'gas-dia plan' });
        const html = `<b>${esc(m.label)}</b><br>${esc(r.label)}<br>${esc(m.txt || m.date)} · ${m.old ? 'Kế hoạch đã được thay bằng mốc mới hơn' : m.done ? 'Đã hoàn thành' : 'Kế hoạch công bố'}${m.src ? '<br>' + esc(m.src) : ''}`;
        d.addEventListener('mousemove', e => tip.show(e, html)); d.addEventListener('mouseleave', tip.hide); svg.append(d);
        if (m.old) return; const up = lab++ % 2 === 0; svg.append(S('text', { x: m.end && m.end > m.date ? (x + X(Date.parse(m.end))) / 2 : x, y: up ? cy - 13 : cy + 24, 'text-anchor': 'middle', class: 'gas-gl' }, m.short || m.label));
      });
    });
    const xn = X(Date.now()); svg.append(S('line', { x1: xn, x2: xn, y1: T - 6, y2: Hh - 6, class: 'gas-today' })); svg.append(S('text', { x: xn + 3, y: Hh - 1, class: 'gas-ax' }, 'Hôm nay'));
    host.append(svg); return svg;
  };

  /* sankey: {cols:[[{id,label}]], links:[{s,t,v}], unit, fmt} — cột trái→phải; độ cao nút theo tổng dòng chảy. */
  NS.sankey = (host, s) => {
    const W = 900, Hh = 320, pad = 10, nw = 14, T = 10, fm = s.fmt || NS.fmt; const nodes = {}; s.cols.forEach((col, ci) => col.forEach(n => { nodes[n.id] = { ...n, col: ci, in: 0, out: 0 }; }));
    s.links.forEach(l => { if (nodes[l.s] && nodes[l.t]) { nodes[l.s].out += l.v; nodes[l.t].in += l.v; } });
    const tot = n => Math.max(n.in, n.out), maxCol = Math.max(...s.cols.map(c => c.reduce((a, n) => a + tot(nodes[n.id]), 0) + pad * (c.length - 1))), k = (Hh - 2 * T) / maxCol;
    const X = ci => 10 + ci * ((W - 20 - nw - 170) / Math.max(1, s.cols.length - 1));
    s.cols.forEach((col, ci) => { const used = col.reduce((a, n) => a + tot(nodes[n.id]) * k, 0) + pad * (col.length - 1); let y = T + (Hh - 2 * T - used) / 2; col.forEach(n => { const nd = nodes[n.id]; nd.x = X(ci); nd.y = y; nd.h = Math.max(2, tot(nd) * k); nd.oy = nd.y; nd.iy = nd.y; y += nd.h + pad; }); });
    const svg = S('svg', { viewBox: `0 0 ${W} ${Hh}`, class: 'gas-svg', role: 'img' });
    s.links.forEach(l => {
      const a = nodes[l.s], b = nodes[l.t]; if (!a || !b) return; const w = l.v * k, y0 = a.oy + w / 2, y1 = b.iy + w / 2, x0 = a.x + nw, x1 = b.x, cx = (x0 + x1) / 2; a.oy += w; b.iy += w;
      const p = S('path', { d: `M${x0} ${y0}C${cx} ${y0} ${cx} ${y1} ${x1} ${y1}`, fill: 'none', stroke: l.color || C.gas, 'stroke-opacity': .3, 'stroke-width': Math.max(1, w), class: 'gas-link' });
      const html = `<b>${esc(a.label)} → ${esc(b.label)}</b><br>${fm(l.v)} ${esc(s.unit || '')}`; p.addEventListener('mousemove', e => tip.show(e, html)); p.addEventListener('mouseleave', tip.hide); svg.append(p);
    });
    Object.values(nodes).forEach(n => { svg.append(S('rect', { x: n.x, y: n.y, width: nw, height: n.h, rx: 2, fill: n.color || C.navy })); const left = n.col === s.cols.length - 1; svg.append(S('text', { x: left ? n.x + nw + 6 : n.x + nw + 6, y: n.y + n.h / 2 + 4, class: 'gas-rl' }, n.label + ' · ' + fm(tot(n)))); });
    host.append(svg); return svg;
  };

  NS.sparkline = (vals, color) => {
    const v = vals.filter(num); const svg = S('svg', { viewBox: '0 0 100 26', class: 'gas-spark', preserveAspectRatio: 'none' }); if (v.length < 2) return svg;
    const lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1; let d = '', pen = false;
    vals.forEach((x, i) => { if (!num(x)) { pen = false; return; } d += (pen ? 'L' : 'M') + (i / (vals.length - 1) * 100).toFixed(1) + ' ' + (24 - ((x - lo) / sp) * 22).toFixed(1); pen = true; });
    svg.append(S('path', { d, fill: 'none', stroke: color || C.gas, 'stroke-width': 1.6, 'vector-effect': 'non-scaling-stroke' })); return svg;
  };

  /* KPI: {label, value, unit, dec, period, deltas:[{l,v,abs?,pct?}], spark:[], source:{label,url}, color} — thiếu dữ liệu → N/A */
  NS.kpi = k => {
    const el = h('div', 'gas-kpi' + (k.value == null ? ' na' : ''));
    const dl = (k.deltas || []).filter(d => d && num(d.v)).map(d => `<span class="${d.v >= 0 ? 'up' : 'dn'}">${esc(d.l)} ${d.abs ? NS.fmt(d.v) : NS.pct(d.v)}</span>`).join('');
    el.innerHTML = `<div class="gas-kpi-l">${esc(k.label)}</div><div class="gas-kpi-v">${k.value == null ? 'N/A' : NS.fmt(k.value, k.dec)}<small>${k.value == null ? '' : esc(k.unit || '')}</small></div>` +
      `<div class="gas-kpi-p">${k.period ? 'Kỳ: ' + esc(k.period) : 'Chưa có số liệu'}</div><div class="gas-kpi-d">${dl || '<span class="muted">—</span>'}</div>`;
    const sp = h('div', 'gas-kpi-s'); if (k.value != null && k.spark) sp.append(NS.sparkline(k.spark, k.color)); el.append(sp);
    const src = k.source && (k.source.url ? `<a href="${esc(k.source.url)}" target="_blank" rel="noopener">${esc(k.source.label || 'Nguồn')}</a>` : esc(k.source.label || ''));
    el.append(h('div', 'gas-kpi-src', src ? 'Nguồn: ' + src : ''));
    return el;
  };

  /* ---------- thẻ chart ---------- */
  /* Chuẩn Điện (rút từ share-image.js, chart-cards.js, power-chart-source.js):
     - thẻ là .viz-block có canvas/svg → FinShareImage.scan tự gắn thanh "Phóng to · Ghép · Chia sẻ ảnh" (PNG có logo FinSuccess, tiêu đề, kỳ, nguồn);
     - dòng .chart-source-line "Kỳ … · Công bố: …" để caption/ảnh đọc được kỳ dữ liệu; dòng .pw-src "Nguồn: …" nằm cuối thẻ, canh phải;
     - CSV: BOM UTF-8, dấu phẩy, ngoặc kép khi có , ; " hoặc xuống dòng, tên file dien-<mô-tả>-<yyyymmdd>.csv; nút "Tải CSV" nằm chung thanh công cụ. */
  const cards = [];
  const download = (name, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  const slug = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
  const stamp = () => { const d = new Date(); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };
  const q = v => { const s = v == null ? '' : String(v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  /* Nhãn kỳ trong CSV: tránh Excel đọc "12/21" thành ngày → T12/2021, Q3/2026, 6T đầu/2026. */
  const csvLabel = l => { const t = String(l).replace(/\n/g, ' ').trim(); let m;
    if ((m = t.match(/^(\d{2})\/(\d{2})$/))) return 'T' + (+m[1]) + '/20' + m[2];
    if ((m = t.match(/^Q(\d)\/(\d{2})$/))) return 'Q' + m[1] + '/20' + m[2];
    if ((m = t.match(/^(6T (?:đầu|cuối))\/(\d{2})$/))) return m[1] + '/20' + m[2];
    return t; };
  /* Trả về mảng dòng CSV (mảng ô) hoặc [] nếu chart không có bảng số để xuất. model.csvRows (header ở dòng đầu) được ưu tiên. */
  const csvTable = (m) => {
    const rows = [], unitOf = (d, p) => (d.y === 'y2' ? p.y2 && p.y2.title : p.y && p.y.title) || m.unit || '';
    const head = (d, p) => { const u = unitOf(d, p); return d.label + (u ? ' (' + u + ')' : ''); };
    const addC = (name, p) => {
      if (name) rows.push([name]);
      rows.push(['Kỳ', ...p.datasets.map(d => head(d, p))]);
      p.labels.forEach((l, i) => rows.push([csvLabel(l), ...p.datasets.map(d => { const v = d.data[i]; return v == null ? '' : typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v; })]));
    };
    if (m.csvRows) return m.csvRows.slice();
    if (m.panels) m.panels.forEach((p, i) => { if (i) rows.push([]); addC(p.title || '', p); });
    else if (m.labels && m.datasets) addC('', m);
    return rows;
  };
  /* Phần chú thích sau bảng số: tiêu đề, đơn vị, nguồn, kỳ, phạm vi — cách một dòng trống để bảng số vẫn đọc được bằng pandas/Excel. */
  const csvOf = (m, title) => {
    const t = csvTable(m); if (!t.length) return '';
    const meta = m.meta || {}, srcs = (m.sources || []).map(s => s.label + (s.url ? ' – ' + s.url : '')).join('; ');
    const note = [['Biểu đồ', title], ['Đơn vị', m.unit || ''], ['Nguồn', srcs], ['Kỳ cuối quan sát', m.period || NS.periodLabel(meta.last, meta.freq)], ['Ngày công bố', NS.dateVi(meta.pub)],
      ['Trạng thái kỳ cuối', meta.prelim ? 'Số sơ bộ' : meta.est ? 'Ước thực hiện do nguồn công bố' : (meta.status ? NS.statusLabel(meta.status) : '')], ['Phạm vi', NS.scopeLabel(m.scope)], ['Ghi chú', m.note || ''], ['Xuất từ', 'FinSuccess Research · fisc.vn · ' + NS.dateVi(new Date().toISOString())]].filter(r => r[1]);
    return [...t.map(r => r.map(q).join(',')), '', ...note.map(r => r.map(q).join(','))].join('\n');
  };
  NS.csvOf = csvOf;
  const ICON_DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14"/></svg>';

  /* def: {id, title, unit, span:'full', build(st)->model|null, init:{...}}
     model: {labels,datasets,...}(cartesian) | {custom(host)} | {panels:[{title,labels,datasets,...}], layout:'grid'|'col'} ;
            thêm: controls:[{id,label,options:[{id,label,off?}],multi?}], sources:[], meta:{first,last,pub,prelim,est,freq}, period, unit, csvRows, minH, scope, note */
  NS.card = def => {
    const el = h('article', 'gas-card viz-block' + (def.span === 'full' ? ' full' : '')); el.id = 'gas-' + def.id;
    const head = h('header', 'gas-card-h'), title = h('h3', '', esc(def.title)), unit = h('span', 'gas-unit'), ctl = h('div', 'gas-ctl'), tools = h('div', 'gas-tools');
    tools.innerHTML = '<button type="button" data-a="rz" title="Đặt lại thu phóng" aria-label="Đặt lại thu phóng" hidden>↺ Đặt lại</button><button type="button" data-a="csv" class="gas-csv-fb" title="Tải dữ liệu chart (CSV)" aria-label="Tải dữ liệu chart (CSV)" hidden>' + ICON_DL + '<span>Tải CSV</span></button>';
    const top = h('div', 'gas-card-t'); top.append(title, unit); head.append(top, tools);
    /* id bắt đầu bằng "ch" để FinShareImage nhận cả chart SVG (heatmap, waterfall, gantt, sankey) */
    const body = h('div', 'gas-card-b'); body.id = 'chgas-' + def.id;
    const foot = h('footer', 'gas-card-f'), srcLine = h('div', 'pw-src'), noteLine = h('div', 'pw-src-note chart-caveat');
    el.append(head, ctl, body, foot, srcLine, noteLine); el.hidden = true;
    const st = Object.assign({ zoom: null }, def.init || {}); let charts = [], model = null;
    const api = { el, def, st, visible: false };
    const doCsv = () => { if (!model) return; const txt = csvOf(model, def.title); if (txt) download('dien-nguon-cung-khi-' + slug(def.title) + '-' + stamp() + '.csv', new Blob(['﻿' + txt], { type: 'text/csv;charset=utf-8' })); };
    /* nút CSV nằm chung thanh .fs-tools của FinShareImage (Phóng to · Ghép · Chia sẻ ảnh · Tải CSV); chưa có thanh đó thì dùng nút dự phòng ở tiêu đề */
    const fb = tools.querySelector('.gas-csv-fb'); fb.onclick = doCsv;
    const mountCsv = () => {
      const can = !!model && csvTable(model).length > 0, bar = el.querySelector(':scope > .fs-tools');
      let b = bar && bar.querySelector('[data-act=csv]');
      if (bar && !b) { b = document.createElement('button'); b.type = 'button'; b.dataset.act = 'csv'; b.title = 'Tải dữ liệu chart (CSV)'; b.setAttribute('aria-label', 'Tải dữ liệu chart (CSV)'); b.innerHTML = ICON_DL + '<span>Tải CSV</span>'; b.onclick = e => { e.stopPropagation(); doCsv(); }; bar.append(b); }
      if (b) b.style.display = can ? '' : 'none';
      fb.hidden = !(can && !bar && !window.FinShareImage);
    };
    new MutationObserver(mountCsv).observe(el, { childList: true });
    function draw() {
      charts.forEach(c => { try { c.destroy(); } catch (e) { /* đã huỷ */ } }); charts = []; body.innerHTML = '';
      let m = null; try { m = def.build(st); } catch (err) { console.warn('[gas] ' + def.id, err); }
      model = m; api.visible = !!m; el.hidden = !m; if (!m) { api.onVis && api.onVis(); return; }
      unit.textContent = m.unit || def.unit || '';
      ctl.innerHTML = ''; (m.controls || []).forEach(c => {
        const g = h('div', 'gas-seg' + (c.multi ? ' multi' : '')); if (c.label) g.append(h('span', 'gas-seg-l', esc(c.label)));
        c.options.forEach(o => { const b = h('button', 'gas-opt' + ((c.multi ? (st[c.id] || []).includes(o.id) : st[c.id] === o.id) ? ' on' : ''), esc(o.label)); b.type = 'button'; if (o.off) b.disabled = true; b.title = o.title || ''; b.onclick = () => { if (c.multi) { const a = (st[c.id] || []).slice(), i = a.indexOf(o.id); if (i >= 0) a.splice(i, 1); else a.push(o.id); st[c.id] = a; } else st[c.id] = o.id; st.zoom = null; draw(); }; g.append(b); });
        ctl.append(g);
      });
      ctl.hidden = !ctl.children.length;
      const rz = tools.querySelector('[data-a=rz]'); rz.hidden = !st.zoom; rz.onclick = () => { st.zoom = null; draw(); };
      const mkZoom = labels => def.zoom === false ? undefined : (i0, i1) => { st.zoom = i0 == null ? null : { a: labels[i0], b: labels[i1] }; draw(); };
      const clip = p => { if (!st.zoom) return p; const i0 = Math.max(0, p.labels.indexOf(st.zoom.a)), i1 = p.labels.indexOf(st.zoom.b); if (i1 < 0) return p; return { ...p, labels: p.labels.slice(i0, i1 + 1), datasets: p.datasets.map(d => ({ ...d, data: d.data.slice(i0, i1 + 1), tip: d.tip && d.tip.slice(i0, i1 + 1) })) }; };
      if (m.custom) { const host = h('div', 'gas-custom'); body.append(host); m.custom(host); }
      else if (m.panels) {
        const g = h('div', 'gas-multi ' + (m.layout === 'col' ? 'col' : 'grid')); body.append(g);
        m.panels.forEach(p => { const cell = h('div', 'gas-mini'); cell.style.setProperty('--h', (p.h || m.panelH || (m.layout === 'col' ? 190 : 200)) + 'px'); if (p.title) cell.append(h('div', 'gas-mini-t', esc(p.title))); g.append(cell); charts.push(NS.cartesian(cell, { ...clip(p), group: m.group, legend: p.legend != null ? p.legend : m.legend })); });
      } else { const host = h('div', 'gas-plot'); host.style.setProperty('--h', (m.h || 300) + 'px'); body.append(host); const cp = clip(m); charts.push(NS.cartesian(host, { ...cp, onZoom: mkZoom(m.labels) })); }
      const meta = m.meta || {}, srcs = (m.sources || []).map(s => s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}${s.doc ? ' · ' + esc(s.doc) : ''}</a>` : esc(s.label)).join('; ');
      const per = m.period || (meta.last ? NS.periodLabel(meta.last, meta.freq || m.freq) : ''), pub = meta.pub ? NS.dateVi(meta.pub) : '';
      foot.innerHTML = '';
      const line = h('div', 'chart-source-line');
      /* như chart-cards.js: liên kết nguồn chính nằm trong .chart-source-line để caption "Nguồn: …" của FinShareImage đọc được (ẩn vì dòng .pw-src bên dưới đã hiện nguồn) */
      if ((m.sources || []).length) { const a = h('a', 'chart-primary-source'); a.textContent = m.sources.map(x => x.label).join('; '); if (m.sources[0].url) a.href = m.sources[0].url; line.append(a); }
      if (per) line.append(h('span', '', 'Kỳ ' + esc(per)));
      if (pub) line.append(h('span', '', 'Công bố: ' + esc(pub)));
      if (meta.freq && NS.FREQ_LABEL[meta.freq]) line.append(h('span', '', 'Tần suất: ' + esc(NS.FREQ_LABEL[meta.freq].toLowerCase())));
      foot.append(line); foot.hidden = !(per || pub || (meta.freq && NS.FREQ_LABEL[meta.freq]));
      srcLine.innerHTML = 'Nguồn: ' + (srcs || 'N/A');
      noteLine.textContent = [m.scope ? 'Phạm vi: ' + NS.scopeLabel(m.scope) + '.' : '', meta.prelim ? 'Kỳ cuối là số sơ bộ.' : '', meta.est ? 'Kỳ cuối là ước thực hiện do nguồn công bố.' : '', m.note || ''].filter(Boolean).join(' ');
      noteLine.hidden = !noteLine.textContent;
      mountCsv(); api.onVis && api.onVis();
    }
    api.refresh = draw; api.destroy = () => charts.forEach(c => c.destroy());
    if (def.time !== false) listeners.add(() => { st.zoom = null; draw(); });
    cards.push(api); return api;
  };
  NS.cards = cards;
  NS.refreshAll = () => cards.forEach(c => c.refresh());
  /* mục: tiêu đề + lưới thẻ; tự ẩn khi mọi thẻ con ẩn */
  NS.section = (title, defs, opt = {}) => {
    const sec = h('section', 'gas-sec'), hd = h('h2', 'gas-sec-h', esc(title)), g = h('div', 'gas-grid2');
    sec.append(hd, g); const list = defs.map(d => NS.card(d)); list.forEach(c => { g.append(c.el); c.onVis = () => { sec.hidden = !list.some(x => x.visible); }; });
    sec.hidden = true; sec.cards = list; return sec;
  };
  NS.emptyNote = text => h('div', 'gas-empty', esc(text || 'N/A — chưa đủ dữ liệu xác minh để hiển thị.'));
  if (window.MutationObserver) new MutationObserver(() => NS.refreshAll()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
