/* Bất động sản KCN · tab 04 Giá thuê (kcn-workspace.js gọi KcnRent.render khi chọn đất KCN).
   Câu hỏi: "Giá thuê KCN đang tăng ở đâu và có được nhu cầu thực hỗ trợ không?"
   4 ô số, 4 chart (hai hàng, mỗi hàng hai chart cao bằng nhau) và heatmap exposure doanh nghiệp niêm yết.
   Dữ liệu: window.KCN_MARKET (data/kcn-market.js, sinh từ workbook) + tùy chọn window.KCN_RENT_HIST (data/kcn-rent-history.js, chỉ dòng data_status="published").
   Quy tắc: không nối chuỗi qua mốc đổi phạm vi C&W (Q3/2025) hay đổi tiền tệ USD→VND (Q3/2026); YoY/QoQ chỉ lấy số hãng công bố
   hoặc tự tính khi cùng nguồn, cùng phạm vi, cùng tiền tệ, đúng 4 quý; thiếu số thì để trống hoặc ghi N/A, không nội suy. */
(() => {
  'use strict';
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const RS = {mode: 'abs', win: 'ALL', cur: 'usd', gm: 'yoy', pm: 'yoy', pp: null, traj: false, sm: 'sd', sv: 'region'};
  let H, D, K, st;
  const NA = 'N/A';
  const sgn = (v, d = 1) => (v > 0 ? '+' : '') + H.nf(v, d);
  const pcn = (v, d = 1) => (fin(v) ? sgn(v, d) + '%' : NA);   // v đã ở đơn vị %
  const frac = (v, d = 1) => (fin(v) ? pcn(v * 100, d) : NA);  // v là tỷ lệ (0,075)
  const alpha = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const cohortTxt = c => (c === 'PRE' ? 'Trước sáp nhập' : c === 'POST' ? 'Sau sáp nhập' : String(c || '').slice(0, 70));
  const NOTPUB = /không phải riêng quý|không phải số công bố|suy từ|9T|9 tháng|YTD/i; // ghi chú báo số không phải số quý công bố
  const colorR = r => (r === 'North' ? H.C.blue : H.C.teal);
  const curUnit = cur => (cur === 'usd' ? 'USD/m²/kỳ thuê' : 'triệu đ/m²/kỳ thuê');
  const fmtP = (v, cur) => H.nf(v, cur === 'usd' ? 1 : 3);
  const TT = {backgroundColor: '#1D2678', padding: 10, cornerRadius: 8}, TT2 = {...TT, displayColors: false};
  const RED = '#e7a29b';
  const NORTH_PROV = ['Bắc Ninh', 'Hải Phòng', 'Ninh Bình', 'Phú Thọ', 'Thái Nguyên', 'Quảng Ninh', 'Hưng Yên', 'Hà Nội', 'Hải Dương', 'Vĩnh Phúc', 'Lạng Sơn'];
  const regionOfProv = n => { const r = (D.province.find(p => p.province_vi === n) || {}).region; return r || (NORTH_PROV.some(x => n.includes(x)) ? 'North' : 'South'); };

  /* ---------- Dữ liệu ---------- */
  // Dòng lịch sử đã công bố (tùy chọn). File rỗng hoặc không có thì mọi hàm trả mảng rỗng và tab chạy bằng dữ liệu workbook.
  function hist() { const h = window.KCN_RENT_HIST; return h && Array.isArray(h.rows) ? h.rows.filter(r => r && (r.data_status == null || r.data_status === 'published') && /^\d{4}Q[1-4]$/.test(r.period || '')) : []; }
  const histLand = r => !r.property_type || /land|đất/i.test(r.property_type);
  const srcKey = () => (st.src === 'cbre' ? 'CBRE' : 'CW');          // bộ lọc Nguồn: C&W (mặc định, cả "tất cả") hoặc CBRE; không ghép nguồn
  const srcOrg = () => (st.src === 'cbre' ? 'CBRE' : 'Cushman & Wakefield');
  const rebaseK = () => K.qk(D.rebase);
  const cohortOf = p => (K.qk(p) < rebaseK() ? 'PRE' : 'POST');
  function rangeK() { const Q = H.QUARTERS; return [st.from !== Q[0] ? K.qk(st.from) : -1e9, st.to !== Q[Q.length - 1] ? K.qk(st.to) : 1e9]; }
  const inR = p => { const [lo, hi] = rangeK(), k = K.qk(p); return k >= lo && k <= hi; };

  // Giá chào thuê đất theo vùng và tiền tệ: [{period, v, cohort, src, ...}] (USD/m² hoặc triệu đ/m² cho cả kỳ thuê còn lại).
  function priceRows(region, cur) {
    const out = new Map();
    if (srcKey() === 'CW') D.market.filter(m => m.region === region && fin(cur === 'usd' ? m.ask_usd : m.ask_vnd)).forEach(m => out.set(m.period, {period: m.period, region, cur, v: cur === 'usd' ? m.ask_usd : m.ask_vnd / 1e6, cohort: m.cohort, src: m.src}));
    hist().filter(r => r.source === srcKey() && r.market_level === 'region' && r.region === region && histLand(r) && String(r.currency).toUpperCase() === cur.toUpperCase() && fin(r.asking_rent) && !out.has(r.period))
      .forEach(r => out.set(r.period, {period: r.period, region, cur, v: cur === 'usd' ? r.asking_rent : r.asking_rent / 1e6, cohort: srcKey() === 'CBRE' ? (r.geographic_scope || 'CBRE') : cohortOf(r.period), src: r.source_doc || r.source, hist: r}));
    return [...out.values()].sort((a, b) => K.qk(a.period) - K.qk(b.period));
  }
  // Số YoY/QoQ do hãng công bố của vùng ở một kỳ (tỷ lệ, 0,018 = 1,8%), kèm tiền tệ của số đó.
  function regPub(region, period, field) {
    if (field === 'rent_yoy') { const r = D.reported.find(x => x.region === region && x.period === period && x.metric === 'rent_yoy' && x.reporter === (srcKey() === 'CW' ? 'C&W' : 'CBRE')); if (r && fin(r.value)) return {v: r.value, cur: String(r.unit).toLowerCase(), by: 'C&W công bố'}; }
    const h = hist().find(r => r.source === srcKey() && r.market_level === 'region' && r.region === region && r.period === period && fin(r[field === 'rent_yoy' ? 'rent_yoy' : 'rent_qoq']));
    return h ? {v: h[field === 'rent_yoy' ? 'rent_yoy' : 'rent_qoq'], cur: String(h.currency || '').toLowerCase(), by: srcOrg() + ' công bố'} : null;
  }
  // Bản ghi theo tỉnh/thành: số của workbook, bổ sung dòng lịch sử cấp tỉnh/thành khi có.
  function provRecords() {
    const out = new Map(), key = (n, p) => n + '|' + p;
    if (srcKey() === 'CW') D.province.forEach(p => out.set(key(p.province_vi, p.period), {name: p.province_vi, region: p.region, period: p.period, occ: p.occ, usd: p.ask_usd, vnd: fin(p.ask_vnd) ? p.ask_vnd / 1e6 : null, yoy: p.rent_yoy, qoq: null, geo: p.geo, src: p.src}));
    hist().filter(r => r.source === srcKey() && (r.market_level === 'province' || r.market_level === 'city') && histLand(r)).forEach(r => {
      const n = H.PROV_NORM(r.market), k = key(n, r.period), o = out.get(k) || {name: n, region: r.region || regionOfProv(n), period: r.period, occ: null, usd: null, vnd: null, yoy: null, qoq: null, geo: cohortOf(r.period), src: r.source_doc || r.source};
      const cur = String(r.currency).toUpperCase();
      if (fin(r.asking_rent) && cur === 'USD' && !fin(o.usd)) o.usd = r.asking_rent;
      if (fin(r.asking_rent) && cur === 'VND' && !fin(o.vnd)) o.vnd = r.asking_rent / 1e6;
      ['yoy', 'qoq'].forEach(f => { if (fin(r['rent_' + f]) && !fin(o[f])) o[f] = r['rent_' + f]; });
      if (fin(r.occupancy_rate) && !fin(o.occ)) o.occ = r.occupancy_rate;
      out.set(k, o);
    });
    return [...out.values()].sort((a, b) => K.qk(a.period) - K.qk(b.period));
  }
  const marketAt = (region, period) => D.market.find(m => m.region === region && m.period === period) || null;
  const pipeAt = name => D.pipe_area.find(a => a.province_vi === name) || null;

  /* ---------- Điều khiển và vẽ lại tại chỗ ---------- */
  const grp = (key, opts, cur, label) => `<span class="kr-grp" role="group" aria-label="${H.esc(label)}">${opts.map(([v, t, dis, tip]) => `<button type="button" data-kr="${key}:${v}" aria-pressed="${String(cur) === String(v)}"${dis ? ' disabled' : ''}${tip ? ` title="${H.esc(tip)}"` : ''}>${H.esc(t)}</button>`).join('')}</span>`;
  function wire(c, redraw) {
    c.addEventListener('click', e => {
      const b = e.target.closest('[data-kr]'); if (!b || b.disabled || !c.contains(b)) return;
      const i = b.dataset.kr.indexOf(':'), k = b.dataset.kr.slice(0, i), v = b.dataset.kr.slice(i + 1);
      RS[k] = k === 'traj' ? v === 'on' : v; if (k === 'pm' || k === 'cur') RS.pp = null; redraw();
    });
    c.addEventListener('change', e => { const s = e.target.closest('[data-kr-sel]'); if (!s || !c.contains(s)) return; RS[s.dataset.krSel] = s.value; redraw(); });
  }
  function show(h, msg) { // khung trống có lý do; _kcCfg phải rỗng để refit không dựng chart trên node đã bỏ
    $destroy(h); h._kcCfg = null; h._kcChart = null; h.innerHTML = `<p class="kc-gap kr-empty">${H.esc(msg)}</p>`;
  }
  function $destroy(h) { const cv = h.querySelector('canvas'); const ch = cv && window.Chart && Chart.getChart(cv); if (ch) ch.destroy(); }
  function paintCard(c, o) { // o: {ctl, legend, cfg | msg | html}
    const h = c.querySelector('.kc-plot'), ctl = c.querySelector('.kc-ctl'), lg = c.querySelector('.kc-legend');
    if (ctl && o.ctl != null) ctl.innerHTML = o.ctl;
    if (lg && o.legend != null) lg.innerHTML = o.legend;
    if (o.cfg) H.draw(h, o.cfg);
    else if (o.html != null) { $destroy(h); h._kcCfg = null; h._kcChart = null; h.innerHTML = o.html; }
    else show(h, o.msg || 'Chưa có số công bố.');
  }
  const dot = (c, t) => `<span><i style="background:${c}"></i>${H.esc(t)}</span>`;
  const note = t => `<span class="kr-note">${H.esc(t)}</span>`;

  // Nguồn của card theo bộ lọc Nguồn: CBRE là chuỗi riêng, không ghi nhãn C&W.
  const lastCbre = () => { const k = hist().filter(r => r.source === 'CBRE').map(r => K.qk(r.period)); return k.length ? K.kOf(Math.max(...k)) : null; };
  const srcOpts = (ids, last) => (srcKey() === 'CBRE' ? {srcs: [], srcHtml: 'CBRE' + (lastCbre() ? ' · cập nhật ' + H.QL(lastCbre()) : '')} : {srcs: ids, srcText: 'cập nhật ' + H.QL(last)});

  /* ===================== Chart 01 · Diễn biến giá thuê ===================== */
  function trendModel() {
    const cur = RS.cur, regs = ['North', 'South'].filter(H.regOn), [lo0, hi] = rangeK();
    const per = regs.map(r => ({r, rows: priceRows(r, cur).filter(p => K.qk(p.period) <= hi)}));
    const ks = per.flatMap(x => x.rows.map(p => K.qk(p.period)));
    if (!ks.length) return null;
    const N = {'2Y': 8, '3Y': 12, '5Y': 20}[RS.win], lastK = Math.max(...ks), lo = Math.max(lo0, N ? lastK - N + 1 : -1e9);
    const rowsIn = per.map(x => ({...x, all: x.rows, rows: x.rows.filter(p => K.qk(p.period) >= lo)})), kk = rowsIn.flatMap(x => x.rows.map(p => K.qk(p.period)));
    if (!kk.length) return null;
    const labels = []; for (let k = Math.min(...kk); k <= Math.max(...kk); k++) labels.push(K.kOf(k));
    const sets = rowsIn.map(x => {
      const at = q => x.rows.find(p => p.period === q), prevOf = p => x.all.find(q => K.qk(q.period) === K.qk(p.period) - 4 && q.cohort === p.cohort);
      const data = labels.map((q, i) => {
        const p = at(q); if (!p) return null;
        if (RS.mode === 'abs') return p.v;
        if (RS.mode === 'idx') { // kỳ đầu của đoạn liên tục cùng phạm vi = 100
          let j = i; while (j > 0 && at(labels[j - 1]) && at(labels[j - 1]).cohort === p.cohort) j--;
          return p.v / at(labels[j]).v * 100;
        }
        const pub = regPub(x.r, q, 'rent_yoy'); if (pub && pub.cur === cur && fin(pub.v)) return pub.v * 100;
        const pv = prevOf(p); return pv ? (p.v / pv.v - 1) * 100 : null;
      });
      const meta = labels.map(q => { const p = at(q); if (!p) return null; const pub = regPub(x.r, q, 'rent_yoy'), pv = prevOf(p); return {p, how: RS.mode === 'yoy' ? (pub && pub.cur === cur ? pub.by : pv ? 'tự tính, cùng phạm vi và tiền tệ, đúng 4 quý' : '') : ''}; });
      return {r: x.r, data, meta, cohort: labels.map(q => (at(q) || {}).cohort || null), rows: x.rows};
    });
    return {labels, sets, cur};
  }
  function trendCfg(m) {
    const fmt = v => (RS.mode === 'yoy' ? pcn(v) : RS.mode === 'idx' ? H.nf(v, 1) : fmtP(v, m.cur));
    const ds = m.sets.map(s => ({label: 'Miền ' + H.REG[s.r], data: s.data, borderColor: colorR(s.r), backgroundColor: colorR(s.r), borderWidth: 2.4, tension: 0, spanGaps: false, pointRadius: s.data.map(v => (v == null ? 0 : 3.5)), pointHoverRadius: 6,
      kcMeta: s.meta, kcCohort: s.cohort, segment: {borderColor: c => (s.cohort[c.p0DataIndex] && s.cohort[c.p1DataIndex] && s.cohort[c.p0DataIndex] !== s.cohort[c.p1DataIndex] ? 'rgba(0,0,0,0)' : undefined), borderDash: c => (s.cohort[c.p1DataIndex] === 'PRE' ? [5, 4] : undefined)}}));
    const gi = m.labels.indexOf(D.rebase), hasBoth = gi > 0 && m.sets.some(s => s.cohort.slice(0, gi).includes('PRE')) && m.sets.some(s => s.cohort.slice(gi).includes('POST'));
    const fill = {id: 'krFill', beforeDatasetsDraw(ch) {
      if (RS.mode === 'yoy' || ch.data.datasets.length < 2) return; const [a, b] = ch.data.datasets, ma = ch.getDatasetMeta(0).data, mb = ch.getDatasetMeta(1).data, ctx = ch.ctx;
      let i = 0; while (i < a.data.length) {
        if (a.data[i] == null || b.data[i] == null) { i++; continue; }
        let j = i; while (j + 1 < a.data.length && a.data[j + 1] != null && b.data[j + 1] != null && a.kcCohort[j + 1] === a.kcCohort[i] && b.kcCohort[j + 1] === b.kcCohort[i]) j++;
        if (j > i) { ctx.save(); ctx.fillStyle = 'rgba(89,197,200,.10)'; ctx.beginPath(); ctx.moveTo(ma[i].x, ma[i].y); for (let k = i + 1; k <= j; k++) ctx.lineTo(ma[k].x, ma[k].y); for (let k = j; k >= i; k--) ctx.lineTo(mb[k].x, mb[k].y); ctx.closePath(); ctx.fill(); ctx.restore(); }
        i = j + 1;
      }
    }};
    const ends = {id: 'krEnds', afterDatasetsDraw(ch) {
      const ctx = ch.ctx; ctx.save(); ctx.font = '700 11.5px Inter,Arial,sans-serif'; ctx.textBaseline = 'middle';
      const used = [];
      ch.data.datasets.forEach((d, k) => { let i = d.data.length - 1; while (i >= 0 && d.data[i] == null) i--; if (i < 0) return; const p = ch.getDatasetMeta(k).data[i]; let y = p.y;
        while (used.some(u => Math.abs(u - y) < 13)) y += 13; used.push(y);
        ctx.fillStyle = d.borderColor; ctx.textAlign = 'left'; ctx.fillText(fmt(d.data[i]), p.x + 8, y); });
      ctx.restore();
    }};
    const rb = {id: 'krRebase', afterDatasetsDraw(ch) {
      if (!hasBoth) return; const x = ch.scales.x, a = ch.chartArea, ctx = ch.ctx, px = (x.getPixelForValue(gi) + x.getPixelForValue(gi - 1)) / 2;
      ctx.save(); ctx.strokeStyle = '#7a8399'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#5a6682'; ctx.font = '600 10.5px Inter,Arial,sans-serif'; ctx.textBaseline = 'top'; ctx.textAlign = 'right'; ctx.fillText('Trước sáp nhập', px - 6, a.top + 2); ctx.textAlign = 'left'; ctx.fillText('Sau sáp nhập', px + 6, a.top + 2); ctx.restore();
    }};
    const unit = RS.mode === 'yoy' ? '% so cùng kỳ' : RS.mode === 'idx' ? 'chỉ số, kỳ đầu đoạn liên tục = 100' : curUnit(m.cur);
    return {type: 'line', data: {labels: m.labels.map(H.QL), datasets: ds}, plugins: [fill, ends, rb],
      options: {responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false}, layout: {padding: {right: 54, top: 16}},
        scales: {x: {grid: {display: false}, border: {color: '#D6DDE8'}, ticks: {color: '#475069', font: {size: 12}, autoSkip: true, maxRotation: 40}},
          y: {beginAtZero: false, grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#475069', font: {size: 12}, callback: v => (RS.mode === 'yoy' ? H.nf(v, 1) + '%' : H.nf(v, m.cur === 'vnd' && RS.mode === 'abs' ? 2 : RS.mode === 'abs' ? 0 : 0))},
            title: {display: true, text: unit, color: '#5a6682', font: {size: 11.5, weight: '600'}}}},
        plugins: {legend: {display: false}, tooltip: {...TT, filter: c => fin(c.raw),
          callbacks: {title: x => (x[0] ? x[0].label : ''), label: c => `${c.dataset.label}: ${fmt(c.raw)}${RS.mode === 'abs' ? ' ' + curUnit(m.cur) : ''}`,
            afterLabel: c => { const mt = c.dataset.kcMeta[c.dataIndex]; if (!mt) return []; const o = [`Phạm vi: ${cohortTxt(mt.p.cohort)}`, `Nguồn: ${typeof mt.p.src === 'string' && D.sources[mt.p.src] ? H.srcName(mt.p.src) : mt.p.src}`]; if (RS.mode !== 'abs') o.push(`Giá: ${fmtP(mt.p.v, m.cur)} ${curUnit(m.cur)}`); if (mt.how) o.push('YoY: ' + mt.how); return o; }}}}}};
  }
  function trendCard() {
    const ctl = () => grp('mode', [['abs', 'Giá tuyệt đối'], ['yoy', 'YoY (%)'], ['idx', 'Chỉ số giá']], RS.mode, 'Chế độ hiển thị') + grp('win', [['2Y', '2Y'], ['3Y', '3Y'], ['5Y', '5Y'], ['ALL', 'ALL']], RS.win, 'Cửa sổ thời gian') + grp('cur', [['usd', 'USD'], ['vnd', 'VND']], RS.cur, 'Tiền tệ');
    const lastQ = (() => { const k = D.market.map(m => K.qk(m.period)).filter(x => x != null); return K.kOf(Math.max(...k)); })();
    const cardEl = H.card({id: 'kcn-re-trend', title: 'Diễn biến giá thuê đất KCN theo quý', unit: 'USD/m² hoặc triệu đ/m² cho cả kỳ thuê còn lại · giá chào, không phải giá giao dịch', controls: ctl(), legend: '<span></span>', height: 330,
      qa: ['RENT_CURRENCY_CHANGE', 'GEOGRAPHY_REBASE', 'ASKING_VS_EXECUTION'], ...srcOpts(D.market.map(m => m.src), lastQ),
      table: () => { const m = trendModel(); return {head: ['Kỳ', 'Vùng', 'Phạm vi', 'Giá (' + curUnit(RS.cur) + ')', 'Chỉ số / YoY theo chế độ đang chọn', 'Source_ID'], rows: m ? m.sets.flatMap(s => m.labels.map((q, i) => (s.meta[i] ? [H.QL(q), 'Miền ' + H.REG[s.r], cohortTxt(s.meta[i].p.cohort), s.meta[i].p.v, s.data[i] == null ? null : H.nf(s.data[i], 2), s.meta[i].p.src] : null)).filter(Boolean)) : []}; },
      draw: (h, c) => { if (!c._krW) { c._krW = 1; wire(c, () => redraw(c)); } redraw(c); }});
    function redraw(c) {
      const m = trendModel(), lg = m ? m.sets.map(s => dot(colorR(s.r), 'Miền ' + H.REG[s.r])).join('') + (srcKey() === 'CBRE' ? note('CBRE Tier 1, USD; đường ngắt tại mốc đổi phạm vi khảo sát của CBRE') : RS.cur === 'usd' ? note('USD đến Q2/2026; từ Q3/2026 C&W chỉ báo giá VND, không quy đổi') : note('VND chỉ có từ Q3/2026; không nối với chuỗi USD')) : '';
      if (!m) return paintCard(c, {ctl: ctl(), legend: '', msg: srcKey() === 'CBRE' ? 'CBRE chưa có chuỗi giá thuê đất trong dữ liệu của trang.' : `Chưa có giá chào thuê bằng ${RS.cur.toUpperCase()} trong khoảng đã chọn.`});
      if (RS.mode === 'yoy' && m.sets.every(s => s.data.every(v => v == null))) return paintCard(c, {ctl: ctl(), legend: lg, msg: 'Chưa có số so cùng kỳ cùng phạm vi và tiền tệ trong khoảng đã chọn (hãng chỉ công bố một số kỳ).'});
      paintCard(c, {ctl: ctl(), legend: lg, cfg: trendCfg(m)});
    }
    return cardEl;
  }

  /* ===================== Chart 02 · Tăng trưởng theo địa phương ===================== */
  function growthModel() {
    const gm = RS.gm, rec = provRecords().filter(p => H.regOn(p.region) && inR(p.period)), regs = ['North', 'South'].filter(H.regOn);
    let ents = [], reg = [], period = null, cur = null, why = '';
    const provEnt = (p, value, extra) => {
      const pa = pipeAt(p.name), rp = (c => { const r = priceRows(p.region, c).find(x => x.period === p.period); return r ? r.v : null; });
      const c = fin(p.vnd) ? 'vnd' : 'usd', price = c === 'vnd' ? p.vnd : p.usd, rv = rp(c), prem = fin(price) && rv ? (price / rv - 1) * 100 : null;
      return {name: p.name, region: p.region, value, price, cur: c, yoy: p.yoy, qoq: p.qoq, prem, occ: p.occ, src: p.src, period: p.period, level: 'tỉnh', ...extra};
    };
    if (gm === 'yoy' || gm === 'qoq') {
      const f = gm === 'yoy' ? 'yoy' : 'qoq', rows = rec.filter(p => fin(p[f]));
      period = rows.length ? rows.map(p => p.period).sort((a, b) => K.qk(b) - K.qk(a))[0] : null;
      if (period) ents = rows.filter(p => p.period === period).map(p => provEnt(p, p[f] * 100));
      regs.forEach(r => { const per = period || (gm === 'yoy' ? (D.reported.filter(x => x.region === r && x.metric === 'rent_yoy' && x.reporter === 'C&W').map(x => x.period).sort((a, b) => K.qk(b) - K.qk(a))[0]) : null); if (!per || !inR(per)) return;
        const pub = regPub(r, per, gm === 'yoy' ? 'rent_yoy' : 'rent_qoq'); if (pub) reg.push({name: 'Miền ' + H.REG[r] + ' (vùng)', region: r, value: pub.v * 100, period: per, level: 'vùng', cur: pub.cur, src: pub.by, price: null, yoy: gm === 'yoy' ? pub.v : null, qoq: gm === 'qoq' ? pub.v : null}); });
      if (!period && reg.length) period = reg[0].period;
      if (!ents.length && !reg.length) why = gm === 'qoq' ? 'Chưa có số QoQ do hãng công bố cho giá thuê theo địa phương.' : 'Chưa có số giá thuê so cùng kỳ trong khoảng đã chọn.';
    } else {
      const withP = rec.filter(p => fin(p.vnd) || fin(p.usd));
      const vp = withP.filter(p => fin(p.vnd)).map(p => p.period).sort((a, b) => K.qk(b) - K.qk(a))[0], up = withP.map(p => p.period).sort((a, b) => K.qk(b) - K.qk(a))[0];
      period = vp || up; cur = vp ? 'vnd' : 'usd';
      const rows = withP.filter(p => p.period === period && fin(cur === 'vnd' ? p.vnd : p.usd));
      if (gm === 'abs') ents = rows.map(p => provEnt({...p}, cur === 'vnd' ? p.vnd : p.usd, {cur}));
      else ents = rows.map(p => provEnt(p, null, {cur})).filter(e => fin(e.prem)).map(e => ({...e, value: e.prem}));
      ents.forEach(e => { e.cur = cur; });
      if (gm === 'abs') regs.forEach(r => { const x = priceRows(r, cur).find(q => q.period === period); if (x) reg.push({name: 'Miền ' + H.REG[r] + ' (vùng)', region: r, value: x.v, price: x.v, cur, period, level: 'vùng', src: x.src, yoy: (regPub(r, period, 'rent_yoy') || {}).v}); });
      if (!ents.length) why = gm === 'prem' ? 'Chưa có tỉnh nào cùng kỳ, cùng tiền tệ với giá vùng để tính premium.' : 'Chưa có giá chào thuê theo tỉnh trong khoảng đã chọn.';
    }
    ents.sort((a, b) => b.value - a.value); reg.sort((a, b) => b.value - a.value);
    const needNote = H.regOn('North') && !ents.some(e => e.region === 'North');
    return {ents, reg, period, cur, why: ents.length || reg.length ? '' : why, needNote, gm};
  }
  function growthCfg(m) {
    const gm = m.gm, all = [...m.ents, ...(m.ents.length && m.reg.length ? [{spacer: true}] : []), ...m.reg];
    const isPct = gm !== 'abs', cur = m.cur;
    const col = e => (gm === 'abs' ? colorR(e.region) : e.value >= 0 ? H.C.teal : RED);
    const fmt = v => (gm === 'abs' ? fmtP(v, cur) : pcn(v));
    const vals = all.map(e => (e.spacer ? null : e.value)), ext = vals.filter(fin);
    let mn = Math.min(0, ...ext), mx = Math.max(0, ...ext); const pad = (mx - mn) * 0.22 || 1; if (isPct || mn < 0) mn = mn < 0 ? mn - pad : 0; mx += pad;
    const zero = {id: 'krZero', beforeDatasetsDraw(ch) { if (!isPct) return; const x = ch.scales.x, a = ch.chartArea, ctx = ch.ctx, px = x.getPixelForValue(0); ctx.save(); ctx.strokeStyle = '#5a6682'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke(); ctx.restore(); }};
    const lab = {id: 'krLab', afterDatasetsDraw(ch) { const ctx = ch.ctx; ctx.save(); ctx.font = '700 11.5px Inter,Arial,sans-serif'; ctx.fillStyle = '#303540'; ctx.textBaseline = 'middle';
      ch.getDatasetMeta(0).data.forEach((p, i) => { const v = vals[i]; if (!fin(v)) return; if (v >= 0) { ctx.textAlign = 'left'; ctx.fillText(fmt(v), p.x + 5, p.y); } else { ctx.textAlign = 'right'; ctx.fillText(fmt(v), p.x - 5, p.y); } }); ctx.restore(); }};
    return {type: 'bar', plugins: [zero, lab], data: {labels: all.map(e => (e.spacer ? ' ' : e.name)), datasets: [{data: vals, backgroundColor: all.map(e => (e.spacer ? 'transparent' : col(e))), borderColor: all.map(e => (!e.spacer && (e.level === 'vùng' || e.name === st.prov) ? H.C.navy : 'transparent')), borderWidth: all.map(e => (!e.spacer && (e.level === 'vùng' || e.name === st.prov) ? 1.6 : 0)), borderRadius: 3, maxBarThickness: 26, kcEnts: all}]},
      options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {right: 8, top: 6}},
        scales: {y: {grid: {display: false}, border: {color: '#D6DDE8'}, ticks: {color: '#475069', font: {size: 12}}}, x: {min: mn, max: mx, grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#475069', font: {size: 12}, callback: v => (isPct ? H.nf(v, 1) + '%' : H.nf(v, cur === 'usd' ? 0 : 1))}, title: {display: true, text: gm === 'abs' ? curUnit(cur) : gm === 'prem' ? 'premium so với giá vùng (%)' : gm === 'qoq' ? '% so quý trước' : '% so cùng kỳ', color: '#5a6682', font: {size: 11.5, weight: '600'}}}},
        plugins: {legend: {display: false}, tooltip: {...TT2, filter: c => fin(c.raw), callbacks: {title: x => { const e = all[x[0].dataIndex]; return e && !e.spacer ? `${e.name} · ${H.QL(e.period)}` : ''; }, label: () => '',
          afterBody: x => { const e = all[x[0].dataIndex]; if (!e || e.spacer) return []; const o = [];
            if (fin(e.price)) o.push(`Giá hiện tại: ${fmtP(e.price, e.cur)} ${curUnit(e.cur)}`);
            if (fin(e.yoy)) o.push(`YoY: ${frac(e.yoy)}`); if (fin(e.qoq)) o.push(`QoQ: ${frac(e.qoq)}`);
            if (fin(e.prem) && e.level === 'tỉnh') o.push(`Premium so với giá vùng: ${pcn(e.prem)}`);
            if (fin(e.occ)) o.push(`Lấp đầy: ${H.pf(e.occ, 1, false)}`);
            o.push(`Nguồn: ${D.sources[e.src] ? H.srcName(e.src) : e.src || '—'}`); return o; }}}}}};
  }
  function growthCard() {
    const ctl = () => grp('gm', [['yoy', 'YoY'], ['qoq', 'QoQ'], ['abs', 'Giá tuyệt đối'], ['prem', 'Premium so với vùng']], RS.gm, 'Chỉ tiêu');
    const c = H.card({id: 'kcn-re-growth', title: 'Tăng trưởng giá thuê theo địa phương', unit: 'tỉnh xếp từ cao xuống thấp; cấp vùng tách riêng bên dưới', controls: ctl(), legend: '<span></span>', height: 330,
      qa: ['RENT_CURRENCY_CHANGE', 'PROVINCE_OCCUPANCY_REVISION'], ...srcOpts(D.province.map(p => p.src), D.province.map(p => p.period).sort((a, b) => K.qk(b) - K.qk(a))[0]),
      table: () => { const m = growthModel(); return {head: ['Địa phương', 'Cấp', 'Kỳ', 'Chỉ tiêu đang chọn', 'Giá (' + (m.cur ? curUnit(m.cur) : '') + ')', 'YoY', 'QoQ', 'Premium so với giá vùng (%)', 'Lấp đầy', 'Source_ID'], rows: [...m.ents, ...m.reg].map(e => [e.name, e.level, H.QL(e.period), e.value == null ? null : H.nf(e.value, 2), fin(e.price) ? e.price : null, fin(e.yoy) ? frac(e.yoy) : null, fin(e.qoq) ? frac(e.qoq) : null, fin(e.prem) && e.level === 'tỉnh' ? H.nf(e.prem, 1) : null, fin(e.occ) ? H.pf(e.occ, 1, false) : null, e.src])}; },
      draw: (h, c) => { if (!c._krW) { c._krW = 1; wire(c, () => redraw(c)); } redraw(c); }});
    function redraw(c) {
      const m = growthModel(), nt = [];
      if (m.period) nt.push(`Kỳ ${H.QL(m.period)}${m.cur ? ' · ' + curUnit(m.cur) : ''}`);
      if (m.needNote) nt.push(RS.gm === 'abs' || RS.gm === 'prem' ? 'Miền Bắc: giá cấp tỉnh chỉ có Q1/2025 (USD), khác kỳ nên không xếp chung' : 'Miền Bắc: chưa có tỉnh nào có số, hãng chỉ công bố cấp vùng');
      if (RS.gm === 'yoy') nt.push('YoY cấp tỉnh chỉ có 3 tỉnh miền Nam ở Q3/2026');
      const lg = nt.map(note).join('');
      if (m.why) return paintCard(c, {ctl: ctl(), legend: lg, msg: m.why});
      paintCard(c, {ctl: ctl(), legend: lg, cfg: growthCfg(m)});
    }
    return c;
  }

  /* ===================== Chart 03 · Pricing Power Matrix ===================== */
  function powerModel() {
    const ym = RS.pm, rec = provRecords().filter(p => H.regOn(p.region) && inR(p.period) && fin(p.occ));
    const perCur = per => (rec.some(p => p.period === per && fin(p.vnd)) ? 'vnd' : 'usd');
    const yOf = (p, cur) => (ym === 'yoy' ? (fin(p.yoy) ? p.yoy * 100 : null) : ym === 'qoq' ? (fin(p.qoq) ? p.qoq * 100 : null) : cur === 'vnd' ? p.vnd : p.usd);
    const periods = [...new Set(rec.filter(p => fin(yOf(p, perCur(p.period)))).map(p => p.period))].sort((a, b) => K.qk(a) - K.qk(b));
    if (!periods.length) return {periods, pts: [], ym};
    if (!periods.includes(RS.pp)) RS.pp = periods[periods.length - 1];
    const pp = RS.pp, cur = perCur(pp), pts = rec.filter(p => p.period === pp && fin(yOf(p, cur))).map(p => ({x: p.occ * 100, y: yOf(p, cur), rec: p}));
    // quỹ đạo: cùng tỉnh, cùng phạm vi địa giới, cùng tiền tệ (chế độ giá tuyệt đối), tối đa 8 quý đến kỳ đang chọn
    const traj = pts.map(pt => { const h = rec.filter(p => p.name === pt.rec.name && p.geo === pt.rec.geo && K.qk(p.period) <= K.qk(pp) && K.qk(p.period) > K.qk(pp) - 8 && (ym !== 'abs' || fin(cur === 'vnd' ? p.vnd : p.usd)) && fin(yOf(p, ym === 'abs' ? cur : null))).sort((a, b) => K.qk(a.period) - K.qk(b.period)); return {name: pt.rec.name, region: pt.rec.region, pts: h.map(p => ({x: p.occ * 100, y: yOf(p, cur), rec: p}))}; }).filter(t => t.pts.length >= 2);
    const regs = [...new Set(pts.map(p => p.rec.region))];
    let bx = null, bl = '';
    if (regs.length === 1) { const mk = marketAt(regs[0], pp); if (mk && fin(mk.occ)) { bx = mk.occ * 100; bl = `Lấp đầy vùng ${H.REG[regs[0]]} ${H.nf(bx, 1)}%`; } }
    if (bx == null) { bx = st.mOcc * 100; bl = `Ngưỡng quy ước ${H.nf(bx, 0)}%`; }
    return {periods, pts, pp, cur, ym, traj, bx, bl};
  }
  function powerCfg(m) {
    const quad = m.ym !== 'abs', ys = m.pts.map(p => p.y), xs = m.pts.map(p => p.x).concat(m.bx);
    let ymin = Math.min(...ys, quad ? 0 : Infinity), ymax = Math.max(...ys, quad ? 0 : -Infinity); const yp = (ymax - ymin) * 0.18 || (quad ? 2 : ymax * 0.05 || 1); ymin -= yp; ymax += yp;
    const xmin = Math.max(0, Math.floor(Math.min(...xs) - 8)), xmax = Math.min(100, Math.ceil(Math.max(...xs) + 8));
    const hl = st.prov !== 'all' ? st.prov : null, dim = name => hl && name !== hl;
    const byReg = r => m.pts.filter(p => p.rec.region === r);
    const ds = ['North', 'South'].filter(r => byReg(r).length).map(r => ({label: 'Miền ' + H.REG[r], type: 'scatter', data: byReg(r).map(p => ({x: p.x, y: p.y, rec: p.rec})), backgroundColor: byReg(r).map(p => alpha(colorR(r), dim(p.rec.name) ? 0.28 : 0.9)), borderColor: byReg(r).map(p => (p.rec.name === hl ? H.C.navy : colorR(r))), borderWidth: byReg(r).map(p => (p.rec.name === hl ? 3 : 1.5)), pointRadius: 9, pointHoverRadius: 11}));
    if (RS.traj) m.traj.forEach(t => ds.push({label: t.name + ' · quỹ đạo', type: 'scatter', kcTraj: true, showLine: true, data: t.pts.map(p => ({x: p.x, y: p.y, rec: p.rec})), borderColor: alpha(colorR(t.region), 0.55), backgroundColor: alpha(colorR(t.region), 0.45), borderDash: [4, 3], borderWidth: 1.6, pointRadius: 3.5, order: 5}));
    const unitY = m.ym === 'abs' ? curUnit(m.cur) : m.ym === 'qoq' ? '% so quý trước' : '% so cùng kỳ';
    const bg = {id: 'krQuad', beforeDatasetsDraw(ch) {
      const {x, y} = ch.scales, a = ch.chartArea, ctx = ch.ctx, px = x.getPixelForValue(m.bx), py = quad ? y.getPixelForValue(0) : null;
      ctx.save();
      if (quad) { const R = (c, x0, y0, x1, y1) => { ctx.fillStyle = c; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); };
        R('rgba(89,197,200,.10)', px, a.top, a.right, py); R('rgba(201,138,0,.07)', a.left, a.top, px, py); R('rgba(161,53,43,.07)', a.left, py, px, a.bottom); R('rgba(41,56,168,.06)', px, py, a.right, a.bottom); }
      ctx.strokeStyle = '#7a8399'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); if (quad) { ctx.moveTo(a.left, py); ctx.lineTo(a.right, py); } ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#5a6682'; ctx.font = '600 10px Inter,Arial,sans-serif';
      const wide = a.right - a.left >= 430, lab = (t, X, Y, al) => { ctx.textAlign = al; const w = ctx.measureText(t).width; if (wide || w < (a.right - a.left) / 2 - 8) ctx.fillText(t, X, Y); else { const ws = t.split(' '), k = Math.ceil(ws.length / 2); ctx.fillText(ws.slice(0, k).join(' '), X, Y); ctx.fillText(ws.slice(k).join(' '), X, Y + 11); } };
      ctx.textBaseline = 'top'; if (quad) { lab('Tăng giá, cần kiểm chứng cầu', a.left + 6, a.top + 5, 'left'); lab('Sức mạnh định giá tiềm năng', a.right - 6, a.top + 5, 'right'); ctx.textBaseline = 'bottom'; lab('Áp lực cạnh tranh', a.left + 6, a.bottom - 14, 'left'); lab('Giữ khách hoặc đổi cơ cấu cung', a.right - 6, a.bottom - 14, 'right'); }
      ctx.textBaseline = 'bottom'; ctx.textAlign = px > (a.left + a.right) / 2 ? 'right' : 'left'; ctx.fillStyle = '#7a8399'; ctx.font = '600 10px Inter,Arial,sans-serif'; ctx.fillText(m.bl, px + (px > (a.left + a.right) / 2 ? -4 : 4), a.bottom - 2);
      ctx.restore();
    }, afterDatasetsDraw(ch) {
      const ctx = ch.ctx, boxes = []; ctx.save(); ctx.font = '700 11.5px Inter,Arial,sans-serif'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1D2678';
      ch.data.datasets.forEach((d, k) => { if (d.kcTraj) return; ch.getDatasetMeta(k).data.forEach((p, i) => { const r = d.data[i]; if (!r) return; const t = r.rec.name, w = ctx.measureText(t).width; let side = 1, X = p.x + 13, Y = p.y;
        const hit = (X0, Y0) => boxes.some(b => X0 < b.x1 && X0 + w > b.x0 && Math.abs(Y0 - b.y) < 13);
        if (X + w > ch.chartArea.right) { side = -1; X = p.x - 13 - w; }
        let tries = 0; while (hit(X, Y) && tries++ < 6) Y += 13;
        boxes.push({x0: X, x1: X + w, y: Y}); ctx.globalAlpha = dim(t) ? 0.4 : 1; ctx.textAlign = 'left'; ctx.fillText(t, X, Y); }); }); ctx.restore();
    }};
    return {type: 'scatter', data: {datasets: ds}, plugins: [bg],
      options: {responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {right: 14, top: 8}},
        onClick: (e, els, ch) => { const el = els.find(x => !ch.data.datasets[x.datasetIndex].kcTraj); if (!el) return; const name = ch.data.datasets[el.datasetIndex].data[el.index].rec.name; if (!H.PROVS.includes(name)) return; st.prov = st.prov === name ? 'all' : name; setTimeout(() => H.rerender(), 0); },
        onHover: (e, els, ch) => { ch.canvas.style.cursor = els.some(x => !ch.data.datasets[x.datasetIndex].kcTraj) ? 'pointer' : 'default'; },
        scales: {x: {min: xmin, max: xmax, grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#475069', font: {size: 12}, maxTicksLimit: 7, callback: v => v + '%'}, title: {display: true, text: 'Lấp đầy (%)', color: '#5a6682', font: {size: 11.5, weight: '600'}}},
          y: {min: ymin, max: ymax, grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#475069', font: {size: 12}, callback: v => (m.ym === 'abs' ? H.nf(v, m.cur === 'usd' ? 0 : 2) : H.nf(v, 1) + '%')}, title: {display: true, text: unitY, color: '#5a6682', font: {size: 11.5, weight: '600'}}}},
        plugins: {legend: {display: false}, tooltip: {...TT2, callbacks: {title: x => (x[0] ? x[0].raw.rec.name + ' · ' + H.QL(x[0].raw.rec.period) : ''), label: () => '',
          afterBody: x => { const r = x[0].raw.rec, o = [], c = fin(r.vnd) ? 'vnd' : 'usd', pa = pipeAt(r.name), mk = marketAt(r.region, r.period);
            const price = c === 'vnd' ? r.vnd : r.usd; if (fin(price)) o.push(`Giá chào thuê: ${fmtP(price, c)} ${curUnit(c)}`);
            if (fin(r.yoy)) o.push('Giá so cùng kỳ: ' + frac(r.yoy)); if (fin(r.qoq)) o.push('Giá so quý trước: ' + frac(r.qoq));
            if (fin(r.occ)) o.push('Lấp đầy: ' + H.pf(r.occ, 1, false));
            if (pa) o.push(`Cung dự kiến 2026–2028: ${H.nf(pa.implied_ha)} ha (${H.pf(pa.share, 0, false)} của vùng, ước tính từ tỷ trọng)`);
            o.push(`Nguồn: ${D.sources[r.src] ? H.srcName(r.src) : r.src || '—'}`); return o; }}}}}};
  }
  function powerCard() {
    const ctl = () => { const m = powerModel(), tr = m.traj ? m.traj.length > 0 : false;
      const reason = !m.pts || !m.pts.length ? 'Chưa có điểm để vẽ' : 'Cần ≥2 quý cùng phạm vi, cùng tiền tệ có đủ lấp đầy và ' + (RS.pm === 'abs' ? 'giá' : RS.pm === 'qoq' ? 'QoQ' : 'YoY');
      return grp('pm', [['yoy', 'Giá YoY'], ['qoq', 'Giá QoQ'], ['abs', 'Giá tuyệt đối']], RS.pm, 'Trục Y') +
        (m.periods && m.periods.length ? `<label class="kr-sel">Kỳ <select data-kr-sel="pp">${m.periods.map(p => `<option value="${p}"${p === m.pp ? ' selected' : ''}>${H.QL(p)}</option>`).join('')}</select></label>` : '') +
        grp('traj', [['off', 'Không quỹ đạo'], ['on', 'Quỹ đạo 4–8 quý', !tr, reason]], RS.traj && tr ? 'on' : 'off', 'Quỹ đạo'); };
    const c = H.card({id: 'kcn-re-power', title: 'Ma trận sức mạnh định giá (Pricing Power Matrix)', unit: 'X: lấp đầy (%) · Y: giá thuê · mỗi điểm là một tỉnh, cùng kích thước · bấm điểm để chọn tỉnh · ngưỡng chia ô là quy ước minh họa, chưa kiểm định', controls: ctl(), legend: '<span></span>', height: 330,
      qa: ['PROVINCE_OCCUPANCY_REVISION', 'RENT_CURRENCY_CHANGE'], ...srcOpts(D.province.map(p => p.src), D.province.map(p => p.period).sort((a, b) => K.qk(b) - K.qk(a))[0]),
      table: () => { const m = powerModel(); return {head: ['Tỉnh', 'Vùng', 'Kỳ', 'Lấp đầy', 'Giá YoY', 'Giá QoQ', 'Giá (' + curUnit(m.cur || 'vnd') + ')', 'Source_ID'], rows: (m.pts || []).map(p => [p.rec.name, H.REG[p.rec.region], H.QL(p.rec.period), H.pf(p.rec.occ, 1, false), fin(p.rec.yoy) ? frac(p.rec.yoy) : null, fin(p.rec.qoq) ? frac(p.rec.qoq) : null, m.cur === 'vnd' ? p.rec.vnd : p.rec.usd, p.rec.src])}; },
      draw: (h, c) => { if (!c._krW) { c._krW = 1; wire(c, () => redraw(c)); } redraw(c); }});
    function redraw(c) {
      const m = powerModel(), lg = dot(H.C.blue, 'Miền Bắc') + dot(H.C.teal, 'Miền Nam') + note(m.bl ? `Đường dọc: ${m.bl}` : '') + (m.ym === 'abs' ? '' : note('Đường ngang: giá không đổi (0%)'));
      if (!m.pts || !m.pts.length) return paintCard(c, {ctl: ctl(), legend: '', msg: m.ym === 'yoy' ? 'Chưa có tỉnh nào có đủ lấp đầy và giá so cùng kỳ trong khoảng đã chọn.' : m.ym === 'qoq' ? 'Chưa có tỉnh nào có số giá so quý trước do hãng công bố.' : 'Chưa có tỉnh nào có đủ lấp đầy và giá trong khoảng đã chọn.'});
      paintCard(c, {ctl: ctl(), legend: lg + (m.cur && m.ym === 'abs' ? note('Kỳ ' + H.QL(m.pp) + ' · ' + curUnit(m.cur)) : note('Kỳ ' + H.QL(m.pp))), cfg: powerCfg(m)});
    }
    return c;
  }

  /* ===================== Chart 04 · Nhu cầu có theo kịp nguồn cung mới không? ===================== */
  function absorbCalc(region) {
    const rows = K.marketRows(D, region).filter(m => srcKey() === 'CW');
    return rows.map((m, i) => {
      const o = {period: m.period, region, years: null, why: ''};
      if (i < 3) { o.why = 'Chưa đủ 4 quý dữ liệu'; return o; }
      const w = rows.slice(i - 3, i + 1);
      if (!w.every((x, j) => K.qk(x.period) === K.qk(m.period) - 3 + j)) o.why = 'Thiếu quý liên tiếp';
      else if (!w.every(x => x.cohort === m.cohort)) o.why = '4 quý nằm ở hai phạm vi khảo sát';
      else if (!w.every(x => fin(x.abs_ha))) o.why = 'C&W chưa công bố hấp thụ: ' + w.filter(x => !fin(x.abs_ha)).map(x => H.QL(x.period)).join(', ');
      else if (!fin(m.stock_ha) || !fin(m.occ)) o.why = 'Thiếu nguồn cung hoặc lấp đầy';
      else { const sum = w.reduce((a, x) => a + x.abs_ha, 0); if (sum <= 0) o.why = 'Hấp thụ 12 tháng không dương'; else { o.sum = sum; o.vacant = m.stock_ha * (1 - m.occ); o.years = o.vacant / sum; } }
      return o;
    });
  }
  function supplyCfg() {
    const regs = ['North', 'South'].filter(H.regOn);
    if (RS.sm === 'sd') {
      const cb = srcKey() === 'CBRE', C = window.KCN_CBRE_ABS;
      let labels, sets = [];
      const hp = (r, q, f) => (hist().find(x => x.source === srcKey() && x.market_level === 'region' && x.region === r && x.period === q && fin(x[f]) && !NOTPUB.test(x.note || '')) || {})[f] ?? null;
      const occLine = (r, q0s) => { const co = q0s.map(q => (hist().find(x => x.source === 'CBRE' && x.market_level === 'region' && x.region === r && x.period === q) || {}).geographic_scope || null);
        return {label: `Lấp đầy · Miền ${H.REG[r]}`, type: 'line', data: q0s.map(q => { const v = hp(r, q, 'occupancy_rate'); return v == null ? null : v * 100; }), borderColor: colorR(r), backgroundColor: '#fff', borderWidth: 2, borderDash: [5, 3], pointRadius: 3.5, pointBackgroundColor: '#fff', tension: 0, spanGaps: false, yAxisID: 'y2', order: 0, kcLab: '%',
          segment: {borderColor: c => (co[c.p0DataIndex] && co[c.p1DataIndex] && co[c.p0DataIndex] !== co[c.p1DataIndex] ? 'rgba(0,0,0,0)' : undefined)}}; };
      if (cb && C) { labels = C.quarters.filter(inR);
        regs.forEach(r => { const sp = labels.map(q => hp(r, q, 'new_supply_ha')); if (sp.some(fin)) sets.push({label: `Nguồn cung mới CBRE · Miền ${H.REG[r]}`, type: 'bar', data: sp, backgroundColor: alpha(colorR(r), 0.35), borderColor: colorR(r), borderWidth: 1.2, borderRadius: 3, maxBarThickness: 26, yAxisID: 'y', kcLab: 'ha'}); });
        regs.forEach(r => sets.push({label: `Hấp thụ ròng CBRE · Miền ${H.REG[r]}`, type: 'bar', data: labels.map(q => C[r][C.quarters.indexOf(q)]), backgroundColor: colorR(r), borderRadius: 3, maxBarThickness: 26, yAxisID: 'y', kcLab: 'ha'}));
        regs.forEach(r => { const ol = occLine(r, labels); if (ol.data.some(fin)) sets.push(ol); }); }
      else {
        labels = [...new Set(D.market.map(m => m.period).concat(hist().filter(x => x.source === 'CW' && x.market_level === 'region').map(x => x.period)))].sort((a, b) => K.qk(a) - K.qk(b)).filter(inR)
          .filter(q => D.market.some(m => m.period === q) || hist().some(x => x.source === 'CW' && x.market_level === 'region' && x.period === q && (fin(x.new_supply_ha) || fin(x.net_absorption_ha) || fin(x.occupancy_rate))));  // bỏ quý không có số nào (04/12/2026)
        const at = (r, q) => D.market.find(m => m.region === r && m.period === q);
        const histAt = (r, q, f) => (srcKey() === 'CW' ? (hist().find(x => x.source === 'CW' && x.market_level === 'region' && x.region === r && x.period === q && fin(x[f]) && !NOTPUB.test(x.note || '')) || {})[f] : null);
        const sup = regs.map(r => labels.map(q => histAt(r, q, 'new_supply_ha') ?? null));
        regs.forEach((r, i) => { if (sup[i].some(fin)) sets.push({label: `Nguồn cung mới · Miền ${H.REG[r]}`, type: 'bar', data: sup[i], backgroundColor: alpha(colorR(r), 0.35), borderColor: colorR(r), borderWidth: 1.2, borderRadius: 3, maxBarThickness: 26, yAxisID: 'y', kcLab: 'ha'}); });
        regs.forEach(r => sets.push({label: `Hấp thụ ròng · Miền ${H.REG[r]}`, type: 'bar', data: labels.map(q => { const m = at(r, q); return m && fin(m.abs_ha) ? m.abs_ha : (histAt(r, q, 'net_absorption_ha') ?? null); }), backgroundColor: colorR(r), borderRadius: 3, maxBarThickness: 26, yAxisID: 'y', kcLab: 'ha'}));
        regs.forEach(r => { const co = labels.map(q => (at(r, q) || {}).cohort || null); sets.push({label: `Lấp đầy · Miền ${H.REG[r]}`, type: 'line', data: labels.map(q => { const m = at(r, q); return m && fin(m.occ) ? m.occ * 100 : null; }), borderColor: colorR(r), backgroundColor: '#fff', borderWidth: 2, borderDash: [5, 3], pointRadius: 3.5, pointBackgroundColor: '#fff', tension: 0, spanGaps: false, yAxisID: 'y2', order: 0, kcLab: '%',
          segment: {borderColor: c => (co[c.p0DataIndex] && co[c.p1DataIndex] && co[c.p0DataIndex] !== co[c.p1DataIndex] ? 'rgba(0,0,0,0)' : undefined)}}); });
      }
      const lv = sets.filter(s => s.type === 'line').flatMap(s => s.data).filter(fin), y2r = lv.length ? [Math.max(0, Math.floor(Math.min(...lv) / 5) * 5 - 5), Math.min(100, Math.ceil(Math.max(...lv) / 5) * 5 + 5)] : [50, 90];
      const hasLine = sets.some(s => s.type === 'line'), gi = labels.indexOf(D.rebase);
      const rb = {id: 'krRb2', afterDatasetsDraw(ch) { if (cb || gi <= 0) return; const x = ch.scales.x, a = ch.chartArea, ctx = ch.ctx, px = (x.getPixelForValue(gi) + x.getPixelForValue(gi - 1)) / 2; ctx.save(); ctx.strokeStyle = '#7a8399'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#5a6682'; ctx.font = '600 10.5px Inter,Arial,sans-serif'; ctx.textBaseline = 'top'; ctx.textAlign = 'right'; ctx.fillText('Trước sáp nhập', px - 6, a.top + 2); ctx.textAlign = 'left'; ctx.fillText('Sau sáp nhập', px + 6, a.top + 2); ctx.restore(); }};
      return {type: 'bar', data: {labels: labels.map(H.QL), datasets: sets}, plugins: [rb],
        options: {responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false}, layout: {padding: {top: 14}},
          scales: {x: {grid: {display: false}, border: {color: '#D6DDE8'}, ticks: {color: '#475069', font: {size: 12}, autoSkip: true, maxRotation: 40}},
            y: {beginAtZero: true, grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#475069', font: {size: 12}}, title: {display: true, text: 'ha/quý', color: '#5a6682', font: {size: 11.5, weight: '600'}}},
            ...(hasLine ? {y2: {position: 'right', min: y2r[0], max: y2r[1], grid: {display: false}, border: {display: false}, ticks: {color: '#475069', font: {size: 12}, callback: v => v + '%'}, title: {display: true, text: 'lấp đầy (%)', color: '#5a6682', font: {size: 11.5, weight: '600'}}}} : {})},
          plugins: {legend: {display: false}, tooltip: {...TT, filter: c => fin(c.raw), callbacks: {label: c => `${c.dataset.label}: ${H.nf(c.raw, c.dataset.kcLab === '%' ? 1 : 0)} ${c.dataset.kcLab}`}}}}, _sets: sets};
    }
    if (RS.sm === 'pr') {
      let items = [];
      if (RS.sv === 'prov') items = D.pipe_area.filter(a => H.regOn(a.region)).map(a => ({name: a.province_vi, v: a.implied_ha, sub: `${H.pf(a.share, 0, false)} cung dự kiến miền Nam (tự tính từ tỷ trọng)`, col: colorR(a.region), src: a.src})).sort((a, b) => b.v - a.v);
      else items = K.pipelineRatios(D).filter(p => H.regOn(p.region) && fin(p.ratio)).map(p => { const f = D.pipeline.find(x => x.region === p.region && x.stage === 'REGIONAL_FORECAST'), yr = (/(\d{4})-(\d{4})/.exec(f.project) || []).slice(1).join('–');
        return {name: 'Miền ' + H.REG[p.region], v: p.ratio * 100, sub: `${H.nf(p.pipeline)} ha cung dự kiến ${yr} / ${H.nf(p.stock)} ha nguồn cung ${H.QL(p.stockPeriod)} (tự tính)`, col: colorR(p.region), src: p.src, stated: (/Pipeline ~(\d+)%/.exec((hist().find(x => x.source === 'CW' && x.market_level === 'region' && x.region === p.region && x.period === f.period && fin(x.future_supply_ha)) || {}).note || '') || [])[1]}; });
      if (!items.length) return null;
      const lab = {id: 'krLab2', afterDatasetsDraw(ch) { const ctx = ch.ctx; ctx.save(); ctx.font = '700 11.5px Inter,Arial,sans-serif'; ctx.fillStyle = '#303540'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ch.getDatasetMeta(0).data.forEach((p, i) => ctx.fillText(RS.sv === 'prov' ? H.nf(items[i].v) + ' ha' : H.nf(items[i].v, 1) + '%', p.x + 6, p.y)); ctx.restore(); }};
      return {type: 'bar', data: {labels: items.map(i => i.name), datasets: [{data: items.map(i => i.v), backgroundColor: items.map(i => i.col), borderRadius: 3, maxBarThickness: 34}]}, plugins: [lab],
        options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {right: 56, top: 6}},
          scales: {y: {grid: {display: false}, border: {color: '#D6DDE8'}, ticks: {color: '#475069', font: {size: 12}}}, x: {beginAtZero: true, grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#475069', font: {size: 12}, callback: v => (RS.sv === 'prov' ? H.nf(v) : v + '%')}, title: {display: true, text: RS.sv === 'prov' ? 'ha, cung dự kiến 2026–2028 theo tỉnh (ước tính)' : 'cung dự kiến 2026–2028 / nguồn cung hiện hữu (%)', color: '#5a6682', font: {size: 11.5, weight: '600'}}}},
          plugins: {legend: {display: false}, tooltip: {...TT2, callbacks: {label: c => items[c.dataIndex].sub, afterLabel: c => [...(items[c.dataIndex].stated ? [`C&W công bố: ~${items[c.dataIndex].stated}% nguồn cung hiện hữu`] : []), `Nguồn: ${D.sources[items[c.dataIndex].src] ? H.srcName(items[c.dataIndex].src) : items[c.dataIndex].src}`, 'Dự phóng, chưa phải cung chắc chắn']}}}}, _items: items};
    }
    return null;
  }
  function yearsGrid() {
    const regs = ['North', 'South'].filter(H.regOn), res = regs.map(absorbCalc), qs = res[0] ? res[0].map(x => x.period).filter(inR) : [];
    const cell = (r, q) => { const o = (r || []).find(x => x.period === q) || {}; return o.years != null ? `<td class="kr-ok" title="Vacant ${H.nf(o.vacant)} ha / hấp thụ ròng 4 quý ${H.nf(o.sum)} ha"><b>${H.nf(o.years, 1)}</b> năm</td>` : `<td class="kr-na" title="${H.esc(o.why || 'Thiếu số')}"><b>N/A</b><small>${H.esc(o.why || 'Thiếu số')}</small></td>`; };
    const any = res.some(r => r.some(x => x.years != null));
    return {html: `<div class="tablewrap kr-ygrid" data-no-fold><table class="kc-t" data-no-fold><thead><tr><th>Quý cuối</th>${regs.map(r => `<th>Miền ${H.REG[r]}</th>`).join('')}</tr></thead><tbody>${qs.slice().reverse().map(q => `<tr><th>${H.QL(q)}</th>${res.map(r => cell(r, q)).join('')}</tr>`).join('')}</tbody></table></div>`, any, res, qs, regs};
  }
  function supplyCard() {
    const ctl = () => grp('sm', [['sd', 'Cung – cầu'], ['pr', 'Áp lực nguồn cung'], ['yr', 'Số năm hấp thụ']], RS.sm, 'Chế độ') + (RS.sm === 'pr' ? grp('sv', [['region', 'Theo vùng'], ['prov', 'Miền Nam theo tỉnh', !H.regOn('South'), 'Cần chọn miền Nam']], RS.sv, 'Mức chi tiết') : '');
    const c = H.card({id: 'kcn-re-supply', title: 'Nhu cầu có theo kịp nguồn cung mới không?', unit: 'ha', controls: ctl(), legend: '<span></span>', height: 330,
      qa: ['GEOGRAPHY_REBASE', 'ABSORPTION_GAPS', 'PROJECT_VS_REGIONAL_PIPELINE'], ...srcOpts(D.market.map(m => m.src).concat(D.pipeline.filter(p => p.stage === 'REGIONAL_FORECAST').map(p => p.src)), D.pipeline.filter(p => p.stage === 'REGIONAL_FORECAST')[0].period),
      table: () => {
        if (RS.sm === 'yr') { const g = yearsGrid(); return {head: ['Quý cuối', 'Vùng', 'Số năm hấp thụ', 'Vacant (ha)', 'Hấp thụ ròng 4 quý (ha)', 'Lý do N/A'], rows: g.res.flatMap(r => r.filter(x => inR(x.period)).map(x => [H.QL(x.period), 'Miền ' + H.REG[x.region], x.years == null ? NA : H.nf(x.years, 2), x.vacant ? Math.round(x.vacant) : null, x.sum ?? null, x.why || null]))}; }
        if (RS.sm === 'pr') { const cfg = supplyCfg(); return {head: ['Đối tượng', RS.sv === 'prov' ? 'Cung dự kiến 2026–2028 (ha, ước tính)' : 'Cung dự kiến / nguồn cung (%)', 'Cách tính', 'Source_ID'], rows: cfg ? cfg._items.map(i => [i.name, H.nf(i.v, RS.sv === 'prov' ? 0 : 1), i.sub, i.src]) : []}; }
        const cfg = supplyCfg(), labels = cfg.data.labels; return {head: ['Kỳ', 'Chỉ tiêu', 'Giá trị'], rows: cfg._sets.flatMap(s => labels.map((q, i) => (fin(s.data[i]) ? [q, s.label, s.data[i]] : null)).filter(Boolean))};
      },
      draw: (h, cc) => { if (!cc._krW) { cc._krW = 1; wire(cc, () => redraw(cc)); } redraw(cc); }});
    function redraw(cc) {
      if (RS.sm === 'sd') { const cfg = supplyCfg(), sets = cfg._sets, hasSup = sets.some(s => /Nguồn cung mới/.test(s.label)), hasAbs = sets.some(s => /Hấp thụ/.test(s.label));
        const lg = regsLegend() + (srcKey() === 'CBRE' ? note('CBRE Tier 1, số hóa từ biểu đồ, ±1 ha; không cộng với C&W') : '') + (hasSup ? '' : note('Chưa có số nguồn cung thương phẩm mới theo quý do hãng công bố')) + (srcKey() === 'CW' && hasAbs ? note('Quý không có cột: C&W chưa công bố hấp thụ') : '');
        return paintCard(cc, {ctl: ctl(), legend: lg, cfg: hasAbs ? cfg : null, msg: 'Chưa có số hấp thụ ròng trong khoảng đã chọn.'}); }
      if (RS.sm === 'pr') { const cfg = supplyCfg(); return paintCard(cc, {ctl: ctl(), legend: note(RS.sv === 'prov' ? 'Tỷ trọng tỉnh trong cung dự kiến miền Nam theo C&W Q3/2026; ha là số tự tính' : 'Tự tính từ cung dự kiến C&W Q3/2026 và nguồn cung cùng kỳ') + note('Dự phóng, chưa phân biệt dự án đã/đang/chưa hoàn tất pháp lý vì nguồn không gắn nhãn'), cfg, msg: 'Chưa có cung dự kiến theo vùng trong bộ lọc.'}); }
      const g = yearsGrid();
      paintCard(cc, {ctl: ctl(), legend: note('Số năm = đất trống ÷ hấp thụ ròng 12 tháng; đất trống = nguồn cung × (1 − lấp đầy)') + (g.any ? '' : note('Chưa quý nào đủ 4 quý hấp thụ cùng phạm vi, nên chưa tính được')), html: g.html});
    }
    const regsLegend = () => ['North', 'South'].filter(H.regOn).map(r => dot(colorR(r), 'Miền ' + H.REG[r])).join('');
    return c;
  }

  /* ===================== Heatmap 05 · Exposure doanh nghiệp niêm yết ===================== */
  const WANT = ['KBC', 'IDC', 'BCM', 'SIP', 'PHR', 'NTC', 'SZC', 'LHG', 'VGC', 'GVR', 'DPR', 'D2D', 'SZL', 'SNZ', 'ITA'];
  const METHOD = {commercial_x_unoccupied: 'ước tính = thương phẩm × (1 − lấp đầy)', commercial_minus_leased: 'thương phẩm − đã cho thuê'};
  function heatModel() {
    const lb = D.landbank, have = WANT.filter(t => lb.some(l => l.ticker === t)), missing = WANT.filter(t => !have.includes(t));
    const cells = new Map(), provs = new Map();
    lb.filter(l => have.includes(l.ticker)).forEach(l => { const p = H.PROV_NORM(l.province), reg = regionOfProv(p); if (!H.regOn(reg)) return; provs.set(p, reg); const k = l.ticker + '|' + p; (cells.get(k) || cells.set(k, []).get(k)).push(l); });
    const total = p => [...cells].filter(([k]) => k.endsWith('|' + p)).reduce((s, [, a]) => s + a.reduce((q, l) => q + (fin(l.unleased_est_ha) ? l.unleased_est_ha : 0), 0), 0);
    const cols = [...provs].map(([p, r]) => ({p, r, t: total(p)})).sort((a, b) => (a.r === b.r ? b.t - a.t : a.r === 'North' ? -1 : 1));
    const rows = have.filter(t => cols.some(c => cells.has(t + '|' + c.p)));
    const val = (t, p) => { const a = cells.get(t + '|' + p); if (!a) return null; const v = a.filter(l => fin(l.unleased_est_ha)); return {n: a.length, nv: v.length, sum: v.reduce((s, l) => s + l.unleased_est_ha, 0), list: a}; };
    const max = Math.max(1, ...rows.flatMap(t => cols.map(c => { const v = val(t, c.p); return v && v.nv ? v.sum : 0; })));
    const yoyOf = p => { const r = provRecords().filter(x => x.name === p && fin(x.yoy)).sort((a, b) => K.qk(b.period) - K.qk(a.period))[0]; return r || null; };
    return {have, missing, cols, rows, val, max, yoyOf};
  }
  function tipHtml(t, p, v) {
    const f = (l) => { const o = []; if (fin(l.commercial_ha)) o.push(`thương phẩm ${H.nf(l.commercial_ha, 1)} ha`); if (fin(l.unleased_est_ha)) o.push(`còn lại ${H.nf(l.unleased_est_ha, 1)} ha`); if (fin(l.ready_ha)) o.push(`sẵn sàng bàn giao ${H.nf(l.ready_ha, 1)} ha`); return `<li><b>${H.esc(l.project)}</b>${o.length ? ': ' + o.join(' · ') : ': chưa có số diện tích'}</li>`; };
    const a = v.list, com = a.filter(l => fin(l.commercial_ha)).reduce((s, l) => s + l.commercial_ha, 0), rd = a.filter(l => fin(l.ready_ha)), meth = [...new Set(a.map(l => METHOD[l.unleased_method]).filter(Boolean))];
    return `<b>${H.esc(t)} · ${H.esc(p)}</b><ul>${a.map(f).join('')}</ul>` +
      `<div>Thương phẩm: ${com ? H.nf(com, 1) + ' ha' : NA} · Còn lại có thể cho thuê: ${v.nv ? (v.nv < v.n ? '≥ ' : '') + H.nf(v.sum, 1) + ' ha' : NA}${v.nv && v.nv < v.n ? ` (${v.nv}/${v.n} dự án có số)` : ''}</div>` +
      (rd.length ? `<div>Sẵn sàng bàn giao: ${H.nf(rd.reduce((s, l) => s + l.ready_ha, 0), 1)} ha</div>` : '') + (meth.length ? `<div>Cách tính: ${H.esc(meth.join('; '))}</div>` : '') +
      `<div>Sở hữu: ${H.esc([...new Set(a.map(l => l.ownership).filter(Boolean))].join('; ') || NA)}</div><div>Nguồn: ${H.esc([...new Set(a.map(l => l.base).filter(Boolean))].join('; ') || NA)}</div>`;
  }
  function heatCard() {
    const m0 = heatModel();
    const body = () => { const m = heatModel(); if (!m.rows.length) return '<p class="kc-gap">Chưa có dự án nào trong vùng đã chọn.</p>';
      const bgOf = v => `rgba(41,56,168,${(0.1 + 0.62 * Math.pow(v / m.max, 0.6)).toFixed(2)})`;
      const head = m.cols.map(c => `<th class="${c.p === st.prov ? 'kr-hl' : ''}" scope="col">${H.esc(c.p)}<small>${H.REG[c.r]}</small></th>`).join('');
      const yo = m.cols.map(c => { const r = m.yoyOf(c.p); return r ? `<td class="${c.p === st.prov ? 'kr-hl' : ''}" title="${H.esc('Giá chào thuê so cùng kỳ ' + H.QL(r.period) + ', C&W công bố')}">${frac(r.yoy)}</td>` : `<td class="kr-na" title="Chưa có số công bố">—</td>`; }).join('');
      const rows = m.rows.map(t => `<tr><th scope="row"><b>${H.esc(t)}</b></th>${m.cols.map(c => { const v = m.val(t, c.p), hl = c.p === st.prov ? ' kr-hl' : ''; if (!v) return `<td class="kr-empty-c${hl}"></td>`;
        if (!v.nv) return `<td class="kr-cell kr-nv${hl}" tabindex="0" data-kr-tip="${H.esc(tipHtml(t, c.p, v))}">—</td>`;
        return `<td class="kr-cell${hl}" tabindex="0" style="--b:${bgOf(v.sum)};color:${v.sum / m.max > 0.45 ? '#fff' : '#1D2678'}" data-kr-tip="${H.esc(tipHtml(t, c.p, v))}">${v.nv < v.n ? '≥' : ''}${H.nf(v.sum, 0)}</td>`; }).join('')}</tr>`).join('');
      return `<div class="tablewrap kr-hm-wrap" data-no-fold><table class="kc-t kr-hm" data-no-fold><thead><tr><th scope="col" class="kr-corner">Mã</th>${head}</tr></thead><tbody><tr class="kr-yoyrow"><th scope="row">Giá thuê so cùng kỳ</th>${yo}</tr>${rows}</tbody></table></div>` +
        `<div class="kr-defs"><span>Ô = diện tích thương phẩm còn lại có thể cho thuê (ha), cộng các dự án của mã trong tỉnh; "—" = dự án có nhưng chưa có số; "≥" = chỉ cộng các dự án đã có số.</span>` +
        `<span>Cách tính: ${H.esc([...new Set(D.landbank.map(l => METHOD[l.unleased_method]).filter(Boolean))].join('; '))}. Diện tích sẵn sàng bàn giao hiện chưa có số ở dự án nào.</span>` +
        (m.missing.length ? `<span>Chưa có dữ liệu cấp dự án: ${H.esc(m.missing.join(', '))}</span>` : '') + `</div>`; };
    const c = H.card({id: 'kcn-re-expo', title: 'Exposure doanh nghiệp niêm yết theo thị trường', unit: 'ha thương phẩm còn lại có thể cho thuê, theo tỉnh/thành hiện hành (địa giới sau sáp nhập)', wide: true, body: body(), qa: ['FULL_LANDBANK_VS_READY', 'PROJECT_VS_REGIONAL_PIPELINE'], srcs: [], srcText: 'BCTN 2025 của từng doanh nghiệp; giá thuê từ C&W',
      table: () => { const m = heatModel(); return {head: ['Mã', 'Tỉnh/thành', 'Dự án', 'Thương phẩm (ha)', 'Còn lại có thể cho thuê (ha)', 'Sẵn sàng bàn giao (ha)', 'Cách tính', 'Sở hữu', 'Nguồn'], rows: m.rows.flatMap(t => m.cols.flatMap(col => (m.val(t, col.p) ? m.val(t, col.p).list : []).map(l => [t, col.p, l.project, fin(l.commercial_ha) ? l.commercial_ha : null, fin(l.unleased_est_ha) ? l.unleased_est_ha : null, fin(l.ready_ha) ? l.ready_ha : null, METHOD[l.unleased_method] || null, l.ownership, l.base])))}; }});
    c._krBody = body; tipWire(c); return c;
  }
  let tip;
  function tipWire(c) {
    const place = (td) => { if (!tip) { tip = H.el('div', 'kr-tip'); tip.setAttribute('role', 'tooltip'); document.body.append(tip); document.addEventListener('click', e => { if (!e.target.closest('[data-kr-tip]')) tip.hidden = true; }); }
      tip.innerHTML = td.dataset.krTip; tip.hidden = false; const r = td.getBoundingClientRect(), w = Math.min(340, innerWidth - 16); tip.style.width = w + 'px';
      tip.style.left = Math.max(8, Math.min(r.left + scrollX, innerWidth - w - 8 + scrollX)) + 'px'; const h = tip.offsetHeight; tip.style.top = (r.top + scrollY - h - 8 < scrollY ? r.bottom + scrollY + 8 : r.top + scrollY - h - 8) + 'px'; };
    c.addEventListener('mouseover', e => { const td = e.target.closest('[data-kr-tip]'); if (td && c.contains(td)) place(td); });
    c.addEventListener('mouseout', e => { if (tip && !e.relatedTarget?.closest?.('[data-kr-tip]')) tip.hidden = true; });
    c.addEventListener('focusin', e => { const td = e.target.closest('[data-kr-tip]'); if (td) place(td); });
    c.addEventListener('click', e => { const td = e.target.closest('[data-kr-tip]'); if (td && c.contains(td)) place(td); });
  }

  /* ===================== KPI ===================== */
  function kpiList() {
    const regs = ['North', 'South'], [lo, hi] = rangeK();
    const latest = r => { const rows = ['vnd', 'usd'].flatMap(cur => priceRows(r, cur)).filter(p => K.qk(p.period) >= lo && K.qk(p.period) <= hi).sort((a, b) => K.qk(b.period) - K.qk(a.period) || (a.cur === 'vnd' ? -1 : 1)); return rows[0] || null; };
    const L = {North: H.regOn('North') ? latest('North') : null, South: H.regOn('South') ? latest('South') : null};
    const one = r => {
      const p = L[r], name = 'Miền ' + H.REG[r]; if (!p) return {label: `Giá thuê ${name}`, value: NA, sub: H.regOn(r) ? 'Chưa có giá chào thuê trong khoảng đã chọn' : 'Ngoài bộ lọc vùng'};
      const pub = regPub(r, p.period, 'rent_yoy'), ok = pub && pub.cur === p.cur;
      return {label: `Giá thuê ${name} ${H.QL(p.period)}`, value: `${fmtP(p.v, p.cur)} ${p.cur === 'usd' ? 'USD/m²/kỳ' : 'triệu đ/m²/kỳ'}`, delta: ok ? `${frac(pub.v)} so cùng kỳ` : 'YoY: chưa có số công bố', dcls: ok ? (pub.v < 0 ? 'dn' : 'up') : '', sub: `${ok ? pub.by : srcOrg()} · giá chào, cho cả kỳ thuê còn lại`};
    };
    let prem;
    if (L.North && L.South && L.North.period === L.South.period && L.North.cur === L.South.cur) { const v = (L.South.v / L.North.v - 1) * 100; prem = {label: `Premium miền Nam so với Bắc ${H.QL(L.North.period)}`, value: pcn(v), delta: `Nam ${fmtP(L.South.v, L.South.cur)} / Bắc ${fmtP(L.North.v, L.North.cur)}`, sub: 'tự tính, cùng kỳ và tiền tệ · ' + srcOrg()}; }
    else prem = {label: 'Premium miền Nam so với Bắc', value: NA, sub: !(H.regOn('North') && H.regOn('South')) ? 'Cần chọn cả hai vùng' : 'Hai vùng chưa có giá cùng kỳ, cùng tiền tệ'};
    const rec = provRecords().filter(p => H.regOn(p.region) && fin(p.yoy) && inR(p.period)); let top;
    if (rec.length) { const per = rec.map(p => p.period).sort((a, b) => K.qk(b) - K.qk(a))[0], at = rec.filter(p => p.period === per).sort((a, b) => b.yoy - a.yoy), regsN = [...new Set(at.map(p => 'miền ' + H.REG[p.region]))].join(', ');
      top = {label: `Tỉnh tăng giá mạnh nhất ${H.QL(per)}`, value: `${at[0].name} ${frac(at[0].yoy)}`, delta: 'so cùng kỳ', dcls: at[0].yoy < 0 ? 'dn' : 'up', sub: `chỉ ${at.length} tỉnh ${regsN} có số YoY; miền Bắc chưa có · ${srcOrg()}`}; }
    else top = {label: 'Tỉnh tăng giá mạnh nhất', value: NA, sub: H.regOn('South') ? 'Chưa có tỉnh nào có giá so cùng kỳ trong khoảng đã chọn' : 'Chỉ miền Nam có số YoY cấp tỉnh; hãy chọn miền Nam'};
    return [one('North'), one('South'), prem, top];
  }

  /* ===================== Điểm vào ===================== */
  function render(box, helpers) {
    H = helpers; D = H.D; K = H.K; st = H.st;
    box.append(H.el('div', 'kr-kpiwrap', H.kpis(kpiList()).replace('pp-kpis', 'pp-kpis kr-kpis')));  // class kr-kpis: index.html gỡ ẩn riêng hàng ô số này (04/12/2026)
    box.append(H.section('A', 'Giá thuê KCN đang tăng ở đâu và có được nhu cầu thực hỗ trợ không?', 'Đất KCN: giá chào cho cả thời hạn thuê còn lại, không phải tiền thuê hằng tháng; giá giao dịch chưa có nguồn công khai.'));
    const g1 = H.el('div', 'kc-grid kc-mk2'), g2 = H.el('div', 'kc-grid kc-mk2');
    g1.append(trendCard(), growthCard()); g2.append(powerCard(), supplyCard());
    box.append(g1, g2, heatCard());
  }
  window.KcnRent = {render};
})();
