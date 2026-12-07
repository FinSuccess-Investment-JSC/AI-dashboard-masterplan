/* Điện › Bức tranh ngành › 06 Sản lượng doanh nghiệp › Thủy điện: Hydropower Generation Monitor (03/12/2026).
   Dữ liệu: data/hydro-monitor.js (scripts/build_hydro_monitor.py ← data/hydro/*.json ← scripts/hydro/fetch_*.py). Chỉ số liệu công bố của doanh nghiệp;
   không nội suy, không cộng tháng chưa hết kỳ; kỳ thiếu để trống. Quy ước đơn vị: GWh, MW, tỷ đồng, đồng/kWh, m³/s, m. */
(() => {
  'use strict';
  const D = window.HYDRO_MONITOR;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
  const sgn = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) + '%' : '—';
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const PAL = ['#1D2678', '#2E8B8B', '#C98A00', '#861C52', '#6171C5', '#B8443A', '#7FB7B7', '#E0A526', '#4B6BC9', '#9A5BA5', '#5E7D3A', '#A0784B'];
  const KIND = {generated: 'sản lượng phát', commercial: 'sản lượng thương phẩm'};
  const SRC_NAME = {REE: 'REE', SBH: 'SBH', VSH: 'VSH', SHP: 'SHP', SBA: 'SBA', SJD: 'SJD', POW: 'PV Power', DRL: 'DRL', TDB: 'TDB', PGV: 'EVNGENCO3'};

  const MONTH_DAYS = (y, m) => new Date(y, m, 0).getDate();
  const pl = id => D.plants[id];
  const hoursOf = (freq, key) => {
    if (freq === 'm') return MONTH_DAYS(+key.slice(0, 4), +key.slice(5, 7)) * 24;
    if (freq === 'q') { const y = +key.slice(0, 4), q = +key[5]; return [1, 2, 3].reduce((s, i) => s + MONTH_DAYS(y, 3 * (q - 1) + i), 0) * 24; }
    const y = +key; return (MONTH_DAYS(y, 2) + 337) * 24;  // 365 hoặc 366 ngày
  };
  const prevKey = (freq, key) => freq === 'm' ? `${+key.slice(0, 4) - 1}${key.slice(4)}` : freq === 'q' ? `${+key.slice(0, 4) - 1}${key.slice(4)}` : String(+key - 1);
  const label = (freq, k) => freq === 'm' ? `T${+k.slice(5)}/${k.slice(2, 4)}` : freq === 'q' ? `Q${k[5]}/${k.slice(2, 4)}` : k;
  const get = (pid, freq, k) => D.series[pid]?.[freq]?.[k] || null;
  const range = pid => { const s = D.series[pid]; return Object.keys(s.m).length ? s.m : s.q; };

  const OFF0 = ['pgv-lienket', 'pow-nam-non'];
  const COS = D.companies.filter(c => !c.hidden);  // VSH ẩn khỏi bộ lọc (đã nằm trong dòng liên kết gộp của PGV)
  // Nhóm theo tần suất dữ liệu công bố mịn nhất của từng doanh nghiệp: tháng / quý / năm. Không trộn số tháng với số quý hay số năm trong cùng một chart.
  const finest = c => { const n = f => c.plants.reduce((mx, p) => Math.max(mx, Object.keys(D.series[p][f] || {}).length), 0); return n('m') >= 12 ? 'm' : n('q') >= 2 ? 'q' : 'y'; };
  COS.forEach(c => { c.grp = finest(c); });
  const GRP = {m: ['Số liệu tháng', ['m', 'q', 'y'], 24], q: ['Số liệu quý', ['q', 'y'], 16], y: ['Số liệu năm', ['y'], 0]};
  const grpCos = g => COS.filter(c => c.grp === g);
  const grpMain = g => grpCos(g).filter(c => !c.overlap);  // "Toàn bộ nhóm" không gồm doanh nghiệp trùng phạm vi với doanh nghiệp khác (REE)
  const st = {grp: 'm', co: new Set(grpMain('m').map(c => c.code)), off: new Set(OFF0),  // mặc định tắt: công ty liên kết của PGV (đã gồm VSH, tránh cộng trùng) và Nậm Nơn (POW chỉ có số làm tròn từ biểu đồ, thiếu nhiều tháng nên làm tổng của POW bị đứt)
     freq: 'm', n: 24, c1: 'abs', c2: 'abs', c4: 'yoy', c8: null, qcDiff: false, hy: null, hyN: 180, planYear: null};
  let host, charts = [];
  const sel = () => COS.filter(c => st.co.has(c.code));
  const selPlants = () => sel().flatMap(c => c.plants.filter(p => !st.off.has(p)));

  /* ---- giá trị cấp công ty: chỉ cộng khi mọi nhà máy đang chọn (và đã có số lịch sử ở kỳ đó) đều có số ---- */
  function compVal(c, freq, k) {
    const ps = c.plants.filter(p => !st.off.has(p));
    if (!ps.length) return null;
    if (c.total && freq !== 'm' && ps.length === c.plants.length) { const t = get(c.total, freq, k); if (t) return t; }
    let sum = 0, fl = 0, n = 0;
    for (const p of ps) {
      const s = D.series[p][freq], keys = Object.keys(s);
      if (!keys.length || k < keys[0] || k > keys[keys.length - 1]) continue;  // ngoài phạm vi lịch sử của nhà máy (chưa vận hành / chưa có số)
      const v = s[k]; if (!v) return null;  // thiếu số: cả công ty thiếu
      sum += v[0]; fl = Math.max(fl, v[1]); n++;
    }
    return n ? [Math.round(sum * 1000) / 1000, fl] : null;
  }
  function periodKeys(freq) {
    const set = new Set(); sel().forEach(c => { c.plants.forEach(p => Object.keys(D.series[p][freq] || {}).forEach(k => set.add(k))); if (c.total && freq !== 'm') Object.keys(D.series[c.total][freq] || {}).forEach(k => set.add(k)); });
    const ks = [...set].sort(); return st.n ? ks.slice(-st.n) : ks;
  }
  const yoyOf = (freq, v, pv) => v && pv && v[1] !== 1 && pv[1] !== 1 && pv[0] > 0 ? (v[0] / pv[0] - 1) * 100 : null;
  const kinds = () => [...new Set(selPlants().map(p => KIND[pl(p).kind]).filter(Boolean))];
  const srcLine = () => `Nguồn: công bố của ${sel().map(c => SRC_NAME[c.code] || c.code).join(', ')} (${kinds().join(' / ') || 'sản lượng'}). Phạm vi là các doanh nghiệp trong bộ theo dõi, không phải toàn ngành thủy điện.`;

  /* ---- khung card ---- */
  function card(title, sub, ctl) {
    const c = el('div', 'card pp-card phm-card'); Object.assign(c.dataset, {noRecap: '1', updateKind: 'public', cadence: 'daily', refreshStatus: 'snapshot'});
    c.innerHTML = `<div class="chart-title">${esc(title)}</div>${sub ? `<div class="chart-sub">${esc(sub)}</div>` : ''}<div class="pp-ctl phm-ctl"></div><div class="phm-body"></div><div class="source-note"></div>`;
    const bar = c.querySelector('.phm-ctl'); (ctl || []).forEach(g => bar.append(g)); if (!ctl?.length) bar.remove();
    return {el: c, body: c.querySelector('.phm-body'), note: c.querySelector('.source-note')};
  }
  function pills(items, isOn, onPick, aria) {
    const g = el('div', 'phm-pills'); g.setAttribute('role', 'group'); if (aria) g.setAttribute('aria-label', aria);
    items.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.setAttribute('aria-pressed', String(isOn(k))); b.addEventListener('click', () => { onPick(k); paint(); }); g.append(b); }); return g;
  }
  const canvas = (c, h = 320) => { const w = el('div', 'phm-cv'); w.style.height = h + 'px'; const cv = document.createElement('canvas'); w.append(cv); c.body.append(w); return cv; };
  const base = (extra = {}) => ({responsive: true, maintainAspectRatio: false, animation: {duration: 200}, interaction: {mode: 'index', intersect: false},
    plugins: {legend: {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8, font: {size: 12}}}, tooltip: {callbacks: {}}}, ...extra});
  const scaleY = (title, o = {}) => ({grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B'}, title: {display: !!title, text: title, color: '#64748B'}, ...o});
  const scaleX = o => ({grid: {display: false}, ticks: {color: '#64748B', maxRotation: 55, autoSkip: true, maxTicksLimit: 14}, ...o});
  const mk = (cv, cfg) => { const ch = new Chart(cv, cfg); charts.push(ch); return ch; };
  const tint = (hex, a) => { const m = hex.match(/^#(..)(..)(..)$/); return m ? `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})` : hex; };

  /* ---- KPI ---- */
  function kpis() {
    const ps = selPlants().filter(p => Object.keys(D.series[p].m).length); if (!ps.length) return null;
    // kỳ chung mới nhất: tháng đủ kỳ có số ở mọi nhà máy có chuỗi tháng và còn cập nhật
    const lastOf = p => Object.keys(D.series[p].m).filter(k => D.series[p].m[k][1] !== 1).pop();
    const lasts = ps.map(lastOf).filter(Boolean).sort(); if (!lasts.length) return null;
    const idx = k => +k.slice(0, 4) * 12 + +k.slice(5) - 1, fromIdx = i => `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`;
    const latest = lasts[lasts.length - 1], live = ps.filter(p => lastOf(p) && idx(lastOf(p)) >= idx(latest) - 3);  // nguồn còn cập nhật trong 3 tháng gần nhất
    let ref = latest;  // kỳ chung mới nhất: tháng gần nhất đủ kỳ mà ít nhất 60% nhà máy còn cập nhật đã có số
    for (let i = idx(latest); i >= idx(latest) - 3; i--) { const k = fromIdx(i); if (live.filter(p => { const v = get(p, 'm', k); return v && v[1] !== 1; }).length >= Math.ceil(live.length * .6)) { ref = k; break; } }
    const use = live.filter(p => { const v = get(p, 'm', ref); return v && v[1] !== 1; }), m = ref;
    const tot = k => { let s = 0; for (const p of use) { const v = get(p, 'm', k); if (!v) return null; s += v[0]; } return s; };
    const cur = tot(m), prev = tot(prevKey('m', m));
    const y = m.slice(0, 4), mo = +m.slice(5);
    let ytd = 0, ytdP = 0, okY = true, okP = true;
    for (let i = 1; i <= mo; i++) {
      const k = `${y}-${String(i).padStart(2, '0')}`, t = tot(k), tp = tot(prevKey('m', k));
      if (t == null) okY = false; else ytd += t; if (tp == null) okP = false; else ytdP += tp;
    }
    const capH = use.reduce((s, p) => s + (pl(p).cap ? pl(p).cap * hoursOf('m', m) : 0), 0), capOk = use.filter(p => pl(p).cap);
    const cf = capOk.length === use.length && capH ? capOk.reduce((s, p) => s + get(p, 'm', m)[0], 0) * 1000 / capH * 100 : null;
    let plan = 0, havePlan = true; for (const p of use) { const v = D.plan[p]?.[y]; if (!fin(v)) { havePlan = false; break; } plan += v; }
    const rev = use.map(p => [D.revenue[p]?.[m], get(p, 'm', m)?.[0]]); const price = rev.every(([r, g]) => fin(r) && fin(g)) && rev.length ? rev.reduce((s, [r]) => s + r, 0) * 1e9 / (rev.reduce((s, [, g]) => s + g, 0) * 1e6) : null;
    const T = [['Sản lượng ' + label('m', m), nf(cur, 1), 'GWh', `${use.length}/${ps.length} nhà máy đã công bố`], ['Tăng trưởng YoY', sgn(cur != null && prev ? (cur / prev - 1) * 100 : null), '', 'so cùng tháng'],
      ['Lũy kế năm ' + y, okY ? nf(ytd, 1) : '—', okY ? 'GWh' : '', okY && okP && ytdP ? sgn((ytd / ytdP - 1) * 100) + ' so cùng kỳ' : 'thiếu tháng'],
      ['Capacity Factor', fin(cf) ? nf(cf, 1) : '—', fin(cf) ? '%' : '', 'theo sản lượng và công suất đặt'], ['Hoàn thành kế hoạch năm', havePlan && okY && plan ? nf(ytd / plan * 100, 0) : '—', havePlan && okY && plan ? '%' : '', havePlan ? 'lũy kế / kế hoạch năm' : 'chưa có kế hoạch'],
      ['Giá bán bình quân', fin(price) ? nf(price, 0) : '—', fin(price) ? 'đ/kWh' : '', fin(price) ? 'doanh thu / sản lượng' : 'chưa có doanh thu']];
    const g = el('section', 'grid kpis phm-kpis');
    g.innerHTML = T.map(([l, v, u, s]) => `<div class="kpi"><div class="label">${esc(l)}</div><div class="value">${esc(v)}${u ? ` <small>${esc(u)}</small>` : ''}</div><div class="phm-sub">${esc(s || '')}</div></div>`).join('');
    g.title = `Nhà máy tính: ${use.map(p => pl(p).name).join(', ')}`; return g;
  }

  /* ---- Chart 1: sản lượng theo doanh nghiệp (+ YoY) ---- */
  function chart1(out) {
    const ks = periodKeys(st.freq), cos = sel();
    const c = card('Sản lượng thủy điện theo doanh nghiệp', st.c1 === 'abs' ? 'GWh · cột; đường là tăng trưởng YoY của tổng các doanh nghiệp có số' : '% so cùng kỳ năm trước', [
      pills([['abs', 'Sản lượng'], ['yoy', 'Tăng trưởng YoY']], k => k === st.c1, k => { st.c1 = k; }, 'Chỉ tiêu')]);
    const val = (co, k) => compVal(co, st.freq, k), yoy = (co, k) => yoyOf(st.freq, val(co, k), val(co, prevKey(st.freq, k)));
    const ds = cos.map((co, i) => ({label: co.code, backgroundColor: st.c1 === 'abs' ? ks.map(k => { const v = val(co, k); return v && v[1] === 1 ? tint(PAL[i % PAL.length], .45) : PAL[i % PAL.length]; }) : PAL[i % PAL.length], borderRadius: 2,
      data: ks.map(k => st.c1 === 'abs' ? (val(co, k)?.[0] ?? null) : yoy(co, k)), stack: 's', order: 2}));
    if (!ds.some(d => d.data.some(fin))) return;
    if (st.c1 === 'abs') {
      const all = ks.map(k => { let s = 0; for (const co of cos) { const v = val(co, k); if (!v) return null; s += v[0]; } return s; });
      const tp = ks.map(k => { let a = 0, b = 0; for (const co of cos) { const v = val(co, k), p = val(co, prevKey(st.freq, k)); if (!v || !p || v[1] === 1 || p[1] === 1) return null; a += v[0]; b += p[0]; } return b ? (a / b - 1) * 100 : null; });
      if (tp.some(fin)) ds.push({type: 'line', label: 'Tăng trưởng YoY (%)', data: tp, yAxisID: 'y2', borderColor: '#B8443A', backgroundColor: '#B8443A', pointRadius: 2, borderWidth: 2, tension: .25, order: 1, spanGaps: false});
    } else ds.forEach(d => { d.stack = undefined; });
    const o = base({scales: {x: scaleX({stacked: st.c1 === 'abs'}), y: scaleY(st.c1 === 'abs' ? 'GWh' : '%', {stacked: st.c1 === 'abs'}), ...(ds.some(d => d.yAxisID) ? {y2: scaleY('YoY (%)', {position: 'right', grid: {drawOnChartArea: false}})} : {})}});
    o.plugins.tooltip.callbacks.label = i => `${i.dataset.label}: ${i.dataset.yAxisID === 'y2' || st.c1 === 'yoy' ? sgn(i.parsed.y) : nf(i.parsed.y, 1) + ' GWh'}`;
    mk(canvas(c), {type: 'bar', data: {labels: ks.map(k => label(st.freq, k)), datasets: ds}, options: o});
    c.note.textContent = srcLine() + ' Cột nhạt là tháng/quý chưa hết kỳ hoặc số tạm tính; YoY chỉ tính khi cả hai kỳ là số công bố đủ kỳ.'; out.push(c.el);
  }

  /* ---- Chart 2: theo nhà máy ---- */
  function chart2(out) {
    const ks = periodKeys(st.freq), ps = selPlants().filter(p => Object.keys(D.series[p][st.freq] || {}).length);
    if (!ps.length) return;
    const c = card('Sản lượng theo từng nhà máy', st.c2 === 'abs' ? 'GWh · cột chồng' : '% tổng sản lượng các nhà máy đang chọn', [pills([['abs', 'Sản lượng tuyệt đối'], ['pct', 'Cơ cấu %']], k => k === st.c2, k => { st.c2 = k; }, 'Cách xem')]);
    const tot = ks.map(k => ps.reduce((s, p) => { const v = get(p, st.freq, k); return v ? s + v[0] : s; }, 0));
    const ds = ps.map((p, i) => ({label: pl(p).name, backgroundColor: PAL[i % PAL.length], stack: 's', data: ks.map((k, j) => { const v = get(p, st.freq, k); return v == null ? null : st.c2 === 'abs' ? v[0] : (tot[j] ? v[0] / tot[j] * 100 : null); })}));
    const o = base({scales: {x: scaleX({stacked: true}), y: scaleY(st.c2 === 'abs' ? 'GWh' : '%', {stacked: true, max: st.c2 === 'pct' ? 100 : undefined})}});
    o.plugins.tooltip.callbacks.label = i => `${i.dataset.label}: ${nf(i.parsed.y, st.c2 === 'abs' ? 1 : 0)}${st.c2 === 'abs' ? ' GWh' : '%'}`;
    mk(canvas(c), {type: 'bar', data: {labels: ks.map(k => label(st.freq, k)), datasets: ds}, options: o});
    c.note.textContent = srcLine() + ' Kỳ nhà máy chưa có số công bố để trống, không tính bằng 0.'; out.push(c.el);
  }

  /* ---- Chart 3: mùa vụ ---- */
  function chart3(out) {
    const ps = selPlants().filter(p => Object.keys(D.series[p].m).length); if (!ps.length) return;
    const years = [...new Set(ps.flatMap(p => Object.keys(D.series[p].m).map(k => +k.slice(0, 4))))].sort((a, b) => a - b);
    const monthSum = (y, m) => { let s = 0, n = 0; for (const p of ps) { const ks = Object.keys(D.series[p].m); if (y < +ks[0].slice(0, 4) || y > +ks[ks.length - 1].slice(0, 4)) continue; const v = get(p, 'm', `${y}-${String(m).padStart(2, '0')}`); if (!v || v[1] === 1) return null; s += v[0]; n++; } return n ? s : null; };
    const lastFull = years.slice().reverse().find(y => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].some(m => monthSum(y, m) != null)); if (lastFull == null) return;
    const cy = lastFull, hist = years.filter(y => y < cy).slice(-5);
    const M = Array.from({length: 12}, (_, i) => i + 1), pick = y => M.map(m => monthSum(y, m));
    const hv = M.map(m => hist.map(y => monthSum(y, m)).filter(fin)), enough = hv.map(a => a.length >= 3);
    const ds = [
      {label: 'Cao nhất lịch sử', data: hv.map((a, i) => enough[i] ? Math.max(...a) : null), borderColor: 'rgba(0,0,0,0)', backgroundColor: 'rgba(97,113,197,.16)', fill: '+1', pointRadius: 0, order: 4},
      {label: 'Thấp nhất lịch sử', data: hv.map((a, i) => enough[i] ? Math.min(...a) : null), borderColor: 'rgba(0,0,0,0)', backgroundColor: 'rgba(97,113,197,.16)', fill: false, pointRadius: 0, order: 4},
      {label: `Trung bình ${hist.length} năm`, data: hv.map((a, i) => enough[i] ? a.reduce((s, v) => s + v, 0) / a.length : null), borderColor: '#64748B', borderDash: [6, 4], borderWidth: 2, pointRadius: 0, tension: .25, order: 3},
      {label: String(cy - 1), data: pick(cy - 1), borderColor: '#2E8B8B', backgroundColor: '#2E8B8B', borderWidth: 2, pointRadius: 2, tension: .25, order: 2},
      {label: String(cy), data: pick(cy), borderColor: '#861C52', backgroundColor: '#861C52', borderWidth: 3, pointRadius: 3, tension: .25, order: 1}];
    const c = card('Mùa vụ sản lượng thủy điện', 'GWh theo tháng · năm gần nhất so với năm trước, trung bình và biên Min–Max lịch sử', []);
    const o = base({scales: {x: scaleX({}), y: scaleY('GWh', {beginAtZero: true})}}); o.plugins.legend.labels.filter = l => !/lịch sử$/.test(l.text) || /Cao nhất/.test(l.text);
    o.plugins.tooltip.callbacks.label = i => `${i.dataset.label}: ${nf(i.parsed.y, 1)} GWh`;
    mk(canvas(c), {type: 'line', data: {labels: M.map(m => 'T' + m), datasets: ds}, options: o});
    c.note.textContent = srcLine() + ` Chỉ tính các tháng đủ kỳ có số ở mọi nhà máy đang chọn; trung bình và Min–Max lấy từ tối đa 5 năm trước ${cy} (cần ít nhất 3 năm). Tháng chưa kết thúc không đưa vào.`; out.push(c.el);
  }

  /* ---- Chart 4: tăng trưởng YoY (đường) ---- */
  function cfOf(p, freq, k) { const v = get(p, freq, k), cap = pl(p).cap; return v && cap && v[1] !== 1 ? v[0] * 1000 / (cap * hoursOf(freq, k)) * 100 : null; }
  function chart4(out) {
    // Tăng trưởng sản lượng so cùng kỳ: đường theo từng nhà máy (tối đa 6), nhiều hơn thì theo doanh nghiệp. Chỉ tính khi cả hai kỳ là số đủ kỳ.
    const ks = periodKeys(st.freq), ps = selPlants().filter(p => Object.keys(D.series[p][st.freq] || {}).length); if (!ps.length) return;
    const byCo = ps.length > 6, cos = sel();
    const c = card('Tăng trưởng sản lượng so cùng kỳ', `% so với cùng kỳ năm trước · đường ${byCo ? 'theo doanh nghiệp' : 'theo nhà máy'}; kỳ thiếu số để trống`, []);
    const series = byCo ? cos.map(co => ({name: co.code, f: k => compVal(co, st.freq, k), pf: k => compVal(co, st.freq, prevKey(st.freq, k))})) : ps.map(p => ({name: pl(p).name, f: k => get(p, st.freq, k), pf: k => get(p, st.freq, prevKey(st.freq, k))}));
    const ds = series.map((s, i) => ({label: s.name, data: ks.map(k => yoyOf(st.freq, s.f(k), s.pf(k))), borderColor: PAL[i % PAL.length], backgroundColor: PAL[i % PAL.length], borderWidth: 2, pointRadius: 2.5, tension: .2, spanGaps: false, _s: s}));
    if (!ds.some(d => d.data.some(fin))) return;
    const o = base({scales: {x: scaleX({}), y: scaleY('%', {grid: {color: ctx => ctx.tick.value === 0 ? '#64748B' : '#EEF0F6', lineWidth: ctx => ctx.tick.value === 0 ? 1.5 : 1}})}});
    o.plugins.tooltip.callbacks.label = i => { const s = i.dataset._s, k = ks[i.dataIndex], v = s.f(k), pv = s.pf(k); return `${i.dataset.label}: ${sgn(i.parsed.y)}${v && pv ? ` (${nf(v[0], 1)} so ${nf(pv[0], 1)} GWh)` : ''}`; };
    mk(canvas(c), {type: 'line', data: {labels: ks.map(k => label(st.freq, k)), datasets: ds}, options: o});
    c.note.textContent = srcLine() + ' YoY chỉ tính khi cả hai kỳ là số công bố đủ kỳ; tháng/quý chưa hết kỳ không đưa vào.'; out.push(c.el);
  }

  /* ---- Chart 5: Capacity Factor ---- */
  function chart5(out) {
    const ks = periodKeys(st.freq), ps = selPlants().filter(p => pl(p).cap && Object.keys(D.series[p][st.freq] || {}).length); if (!ps.length) return;
    const c = card('Capacity Factor theo nhà máy', '% công suất đặt · số giờ thực tế của từng kỳ (kể cả năm nhuận)', []);
    const ds = ps.map((p, i) => ({label: pl(p).name, data: ks.map(k => cfOf(p, st.freq, k)), borderColor: PAL[i % PAL.length], backgroundColor: PAL[i % PAL.length], borderWidth: 2, pointRadius: 2, tension: .2, spanGaps: false}));
    // CF cấp doanh nghiệp: tổng sản lượng ÷ tổng (công suất × giờ), không lấy trung bình CF từng nhà máy
    if (sel().length === 1 && ps.length > 1) ds.unshift({label: 'Cả doanh nghiệp', data: ks.map(k => { let g = 0, h = 0; for (const p of ps) { const v = get(p, st.freq, k); if (!v || v[1] === 1) return null; g += v[0]; h += pl(p).cap * hoursOf(st.freq, k); } return h ? g * 1000 / h * 100 : null; }), borderColor: '#111827', backgroundColor: '#111827', borderWidth: 3, pointRadius: 0, tension: .2, borderDash: [5, 3]});
    const o = base({scales: {x: scaleX({}), y: scaleY('%', {beginAtZero: true})}}); o.plugins.tooltip.callbacks.label = i => `${i.dataset.label}: ${nf(i.parsed.y, 1)}%`;
    mk(canvas(c), {type: 'line', data: {labels: ks.map(k => label(st.freq, k)), datasets: ds}, options: o});
    const k2 = kinds(); c.note.textContent = srcLine() + (k2.includes('sản lượng thương phẩm') ? ' CF của nguồn công bố thương phẩm tính theo sản lượng thương phẩm. ' : ' ') + 'Công suất đặt theo trang giới thiệu/báo cáo của doanh nghiệp; nhà máy chưa có công suất không có đường.'; out.push(c.el);
  }

  /* ---- Chart 6: tiến độ kế hoạch năm ---- */
  function chart6(out) {
    const ps = selPlants().filter(p => D.plan[p] && Object.keys(D.series[p].m).length); if (!ps.length) return;
    const years = [...new Set(ps.flatMap(p => Object.keys(D.plan[p])))].sort(); const yr = years.includes(st.planYear) ? st.planYear : years[years.length - 1]; st.planYear = yr;
    const rows = ps.map(p => {
      let ytd = 0, last = 0; for (let m = 1; m <= 12; m++) { const v = get(p, 'm', `${yr}-${String(m).padStart(2, '0')}`); if (!v || v[1] === 1) break; ytd += v[0]; last = m; }
      const full = get(p, 'm', `${yr}-12`) && last === 12; return fin(D.plan[p][yr]) && last ? {p, ytd, plan: D.plan[p][yr], last, full} : null;
    }).filter(Boolean);
    if (!rows.length) return;
    const c = card(`Tiến độ hoàn thành kế hoạch sản lượng năm ${yr}`, 'lũy kế đủ tháng / kế hoạch năm doanh nghiệp công bố', [pills(years.slice(-6).map(y => [y, y]), k => k === yr, k => { st.planYear = k; }, 'Năm')]);
    const w = el('div', 'phm-bullets'); w.innerHTML = rows.map(r => { const pc = r.ytd / r.plan * 100; return `<div class="phm-bl"><span class="phm-bn">${esc(pl(r.p).name)}</span><div class="phm-bt"><i style="width:${Math.min(100, pc)}%"></i>${pc > 100 ? `<b style="left:${100 / pc * 100}%"></b>` : ''}</div><span class="phm-bv">${nf(pc, 0)}%</span><small>${nf(r.ytd, 1)} / ${nf(r.plan, 1)} GWh${r.full ? '' : ` · đến T${r.last}`}</small></div>`; }).join(''); c.body.append(w);
    c.note.textContent = srcLine() + ' Mốc dọc là 100% kế hoạch khi vượt kế hoạch. Phiên bản kế hoạch (đầu năm hay điều chỉnh) theo nguồn công bố, không tự dự phóng.'; out.push(c.el);
  }

  /* ---- Chart 7: thủy văn + sản lượng ngày ---- */
  function chart7(out) {
    const dp = selPlants().filter(p => D.daily[p] || D.hyd?.[p]); if (!dp.length) return;
    if (!dp.includes(st.hy)) st.hy = dp[0];
    const modes = [...(D.daily[st.hy] ? [['day', 'Theo ngày']] : []), ...(D.hyd?.[st.hy] ? [['month', 'Theo tháng']] : [])];
    if (!modes.some(x => x[0] === st.hyMode)) st.hyMode = modes[0][0];
    if (st.hyMode === 'month') return chart7m(out, dp, modes);
    const d = D.daily[st.hy], N = Math.min(st.hyN, d.gen.length), a = d.gen.length - N, dates = [], t0 = new Date(d.from + 'T00:00:00');
    for (let i = a; i < d.gen.length; i++) dates.push(new Date(t0.getTime() + i * 864e5).toISOString().slice(0, 10));
    const sl = arr => arr ? arr.slice(a) : null, gen = sl(d.gen);
    const ma7 = gen.map((_, i) => { const w = gen.slice(Math.max(0, i - 6), i + 1); return w.length === 7 && w.every(fin) ? w.reduce((s, v) => s + v, 0) / 7 : null; });
    const c = card('Thủy văn và sản lượng phát điện theo ngày', 'trên: mực nước và lưu lượng · dưới: sản lượng ngày', [pills(dp.map(p => [p, pl(p).name]), k => k === st.hy, k => { st.hy = k; }, 'Nhà máy'), ...(modes.length > 1 ? [pills(modes, k => k === st.hyMode, k => { st.hyMode = k; }, 'Chế độ')] : []), pills([[90, '90 ngày'], [180, '180 ngày'], [365, '1 năm'], [760, 'Tất cả']], k => k === st.hyN, k => { st.hyN = k; }, 'Khoảng')]);
    const top = [];
    if (d.inflow) top.push({label: 'Lưu lượng nước về hồ (m³/s)', data: sl(d.inflow), borderColor: '#2E8B8B', backgroundColor: '#2E8B8B', yAxisID: 'y', pointRadius: 0, borderWidth: 1.6, spanGaps: false});
    if (d.discharge) top.push({label: 'Lưu lượng xả (m³/s)', data: sl(d.discharge), borderColor: '#C98A00', backgroundColor: '#C98A00', yAxisID: 'y', pointRadius: 0, borderWidth: 1.2, spanGaps: false});
    if (d.rain) top.push({type: 'bar', label: 'Lượng mưa (mm)', data: sl(d.rain), backgroundColor: 'rgba(97,113,197,.55)', yAxisID: 'y', order: 5});
    if (d.level) top.push({label: 'Mực nước hồ (m)', data: sl(d.level), borderColor: '#1D2678', backgroundColor: '#1D2678', yAxisID: 'y2', pointRadius: 0, borderWidth: 2, spanGaps: false});
    const lab = dates.map(x => `${x.slice(8)}/${x.slice(5, 7)}/${x.slice(2, 4)}`);
    if (top.length) {
      const o = base({scales: {x: scaleX({}), y: scaleY(d.inflow || d.discharge ? 'm³/s · mm' : 'mm', {beginAtZero: true}), ...(d.level ? {y2: scaleY('m', {position: 'right', grid: {drawOnChartArea: false}})} : {})}}); o.plugins.tooltip.callbacks.label = i => `${i.dataset.label}: ${nf(i.parsed.y, 1)}`;
      mk(canvas(c, 240), {type: 'line', data: {labels: lab, datasets: top}, options: o});
    }
    const o2 = base({scales: {x: scaleX({}), y: scaleY('GWh/ngày', {beginAtZero: true})}}); o2.plugins.tooltip.callbacks.label = i => `${i.dataset.label}: ${nf(i.parsed.y, 2)} GWh`;
    mk(canvas(c, 220), {type: 'bar', data: {labels: lab, datasets: [{label: 'Sản lượng ngày (GWh)', data: gen, backgroundColor: 'rgba(41,56,168,.55)', order: 2}, {type: 'line', label: 'Trung bình 7 ngày', data: ma7, borderColor: '#861C52', backgroundColor: '#861C52', pointRadius: 0, borderWidth: 2, order: 1, spanGaps: false}]}, options: o2});
    c.note.textContent = srcLine() + ' Chỉ vẽ ngày có số; ngày chưa công bố để trống. Lưu lượng nước về hồ không đồng nghĩa nước đi qua turbine.'; out.push(c.el);
  }

  function chart7m(out, dp, modes) {
    const h = D.hyd[st.hy], ks = Object.keys(h.m).slice(-(st.hyM || 36));
    const c = card('Thủy văn và sản lượng phát điện theo tháng', 'trên: mực nước hồ, nước về và xả (bình quân tháng) · dưới: sản lượng tháng', [pills(dp.map(p => [p, pl(p).name]), k => k === st.hy, k => { st.hy = k; }, 'Nhà máy'),
      ...(modes.length > 1 ? [pills(modes, k => k === st.hyMode, k => { st.hyMode = k; }, 'Chế độ')] : []), pills([[12, '12 tháng'], [24, '24 tháng'], [36, '36 tháng'], [0, 'Tất cả']], k => k === (st.hyM ?? 36), k => { st.hyM = k; }, 'Khoảng')]);
    const lab = ks.map(k => label('m', k)), top = [];
    top.push({label: 'Nước về hồ (m³/s)', data: ks.map(k => h.m[k][1]), borderColor: '#2E8B8B', backgroundColor: '#2E8B8B', yAxisID: 'y', pointRadius: 2, borderWidth: 2, tension: .2, spanGaps: false});
    if (ks.some(k => fin(h.m[k][2]) && h.m[k][2] > 0)) top.push({label: 'Lưu lượng xả (m³/s)', data: ks.map(k => h.m[k][2]), borderColor: '#C98A00', backgroundColor: '#C98A00', yAxisID: 'y', pointRadius: 2, borderWidth: 1.6, tension: .2, spanGaps: false});
    top.push({label: 'Mực nước hồ (m)', data: ks.map(k => h.m[k][0]), borderColor: '#1D2678', backgroundColor: '#1D2678', yAxisID: 'y2', pointRadius: 2, borderWidth: 2, tension: .2, spanGaps: false});
    const o = base({scales: {x: scaleX({}), y: scaleY('m³/s', {beginAtZero: true}), y2: scaleY('m', {position: 'right', grid: {drawOnChartArea: false}})}}); o.plugins.tooltip.callbacks.label = i => `${i.dataset.label}: ${nf(i.parsed.y, 1)}`;
    mk(canvas(c, 240), {type: 'line', data: {labels: lab, datasets: top}, options: o});
    const gen = ks.map(k => { const v = get(st.hy, 'm', k); return v ? v[0] : null; });
    if (gen.some(fin)) {
      const o2 = base({scales: {x: scaleX({}), y: scaleY('GWh', {beginAtZero: true})}}); o2.plugins.tooltip.callbacks.label = i => `${i.dataset.label}: ${nf(i.parsed.y, 1)} GWh`;
      mk(canvas(c, 200), {type: 'bar', data: {labels: lab, datasets: [{label: 'Sản lượng tháng (GWh)', data: gen, backgroundColor: ks.map(k => { const v = get(st.hy, 'm', k); return v && v[1] === 1 ? 'rgba(41,56,168,.35)' : 'rgba(41,56,168,.7)'; }), borderRadius: 2}]}, options: o2});
    } else c.body.append(el('p', 'phm-foot', 'Nhà máy này chưa có sản lượng theo tháng.'));
    c.note.textContent = `Nguồn: mực nước, nước về, xả theo số liệu EVN (hồ ${h.reservoir}, một quan sát 00h mỗi ngày, bình quân tháng; chỉ tháng có từ 20 ngày); ${srcLine().replace(/^Nguồn: /, 'sản lượng: ')} Lưu lượng nước về hồ không đồng nghĩa nước đi qua turbine.`; out.push(c.el);
  }

  /* ---- Chart 8: doanh thu & giá bán ---- */
  function chart8(out) {
    const ps = selPlants().filter(p => D.revenue[p]); if (!ps.length) return;
    if (!ps.includes(st.c8)) st.c8 = ps.length > 1 ? 'all' : ps[0];
    const use = st.c8 === 'all' ? ps : [st.c8];
    const ks = [...new Set(use.flatMap(p => Object.keys(D.revenue[p])))].sort().slice(-(st.n || 999));
    const c = card('Doanh thu và giá bán điện bình quân', 'cột: doanh thu phát điện (tỷ đồng) · đường: giá bình quân (đồng/kWh) = doanh thu ÷ sản lượng', [pills([['all', 'Tổng'], ...ps.map(p => [p, pl(p).name])].slice(0, ps.length > 1 ? 99 : 0), k => k === st.c8, k => { st.c8 = k; }, 'Nhà máy')]);
    const rev = ks.map(k => { let s = 0; for (const p of use) { const v = D.revenue[p][k]; if (!fin(v)) return null; s += v; } return s; });
    const price = ks.map(k => { let r = 0, g = 0; for (const p of use) { const v = D.revenue[p][k], gv = get(p, 'm', k); if (!fin(v) || !gv || gv[1] === 1) return null; r += v; g += gv[0]; } return g > 0 ? r * 1e9 / (g * 1e6) : null; });
    const o = base({scales: {x: scaleX({}), y: scaleY('tỷ đồng', {beginAtZero: true}), y2: scaleY('đồng/kWh', {position: 'right', grid: {drawOnChartArea: false}})}});
    o.plugins.tooltip.callbacks.label = i => i.dataset.yAxisID === 'y2' ? `${i.dataset.label}: ${nf(i.parsed.y, 0)} đ/kWh` : `${i.dataset.label}: ${nf(i.parsed.y, 1)} tỷ đồng`;
    mk(canvas(c), {type: 'bar', data: {labels: ks.map(k => label('m', k)), datasets: [{label: 'Doanh thu phát điện (tỷ đồng)', data: rev, backgroundColor: 'rgba(41,56,168,.7)', borderRadius: 2, order: 2},
      {type: 'line', label: 'Giá bán bình quân (đ/kWh)', data: price, yAxisID: 'y2', borderColor: '#C98A00', backgroundColor: '#C98A00', borderWidth: 2, pointRadius: 2, tension: .2, order: 1}]}, options: o});
    c.note.textContent = srcLine() + ' Doanh thu theo bản tin của doanh nghiệp (SHP: doanh thu phát điện, chưa rõ VAT; PV Power: doanh thu bán điện tạm tính trên thị trường điện, chưa VAT, không phải doanh thu kế toán). Giá bình quân là số tính toán, không phải giá PPA hay giá thị trường.'; out.push(c.el);
  }

  /* ---- Chart 9: thực tế và Qc ---- */
  function chart9(out) {
    const ps = selPlants().filter(p => D.qc[p]); if (!ps.length) return;
    const ks = [...new Set(ps.flatMap(p => Object.keys(D.qc[p])))].sort().slice(-(st.n || 999));
    const c = card('Sản lượng thực tế và sản lượng hợp đồng Qc', 'GWh theo tháng', [pills([[0, 'Chỉ hai cột'], [1, 'Kèm chênh lệch']], k => k === +st.qcDiff, k => { st.qcDiff = !!k; }, 'Hiển thị')]);
    const act = ks.map(k => { let s = 0; for (const p of ps) { const v = get(p, 'm', k); if (!v) return null; s += v[0]; } return s; }), qc = ks.map(k => { let s = 0; for (const p of ps) { const v = D.qc[p][k]; if (!fin(v)) return null; s += v; } return s; });
    const ds = [{label: 'Sản lượng thực tế', data: act, backgroundColor: '#2938A8', borderRadius: 2}, {label: 'Sản lượng hợp đồng Qc', data: qc, backgroundColor: '#C98A00', borderRadius: 2}];
    if (st.qcDiff) ds.push({type: 'line', label: 'Chênh lệch (thực tế − Qc)', data: ks.map((_, i) => fin(act[i]) && fin(qc[i]) ? act[i] - qc[i] : null), borderColor: '#861C52', backgroundColor: '#861C52', pointRadius: 2, borderWidth: 2, tension: .2});
    const o = base({scales: {x: scaleX({}), y: scaleY('GWh', {beginAtZero: true})}}); o.plugins.tooltip.callbacks.label = i => `${i.dataset.label}: ${nf(i.parsed.y, 1)} GWh`;
    mk(canvas(c), {type: 'bar', data: {labels: ks.map(k => label('m', k)), datasets: ds}, options: o});
    c.note.textContent = srcLine() + ' Chỉ nhà máy có Qc trong thông cáo của PV Power; Qc trước 05/2022 không công bố nên để trống. Phần chênh lệch không đồng nghĩa với sản lượng bán theo giá thị trường giao ngay.'; out.push(c.el);
  }

  function destroy() { charts.forEach(c => { try { c.destroy(); } catch (e) { /* đã hủy */ } }); charts = []; }
  // Bấm chip dựng lại cả khối nên trang co lại rồi nhảy lên đầu: giữ chiều cao tối thiểu và neo vị trí khối host trong khung nhìn.
  let quiet = false;  // đang đồng bộ từ chip của bản đồ: không đẩy ngược lại bản đồ
  function paint() {
    const se = document.scrollingElement, t0 = host.getBoundingClientRect().top; host.style.minHeight = host.offsetHeight + 'px';
    try { paintInner(); } finally { se.scrollTop += host.getBoundingClientRect().top - t0; requestAnimationFrame(() => { host.style.minHeight = ''; }); }
    const cos = grpCos(st.grp), main = cos.filter(c => !c.overlap), all = main.every(c => st.co.has(c.code)) && !cos.some(c => c.overlap && st.co.has(c.code)), codes = all ? null : [...st.co];
    if (quiet) return;
    (window.CorpCo = window.CorpCo || {}).hydro = codes; window.dispatchEvent(new CustomEvent('corp-co', {detail: {group: 'hydro', codes}}));  // bản đồ theo doanh nghiệp đang chọn (null = tất cả)
  }
  // Chip doanh nghiệp trên bản đồ (corp-map.js) điều khiển ngược lại Monitor: chỉ lấy các mã có trong nhóm dữ liệu đang xem; không có mã nào thì giữ nguyên.
  window.addEventListener('corp-co-ui', e => {
    if (!host || e.detail?.group !== 'hydro') return;
    const have = new Set(grpCos(st.grp).map(c => c.code)), codes = e.detail.codes.filter(c => have.has(c));
    if (!codes.length || (codes.length === st.co.size && codes.every(c => st.co.has(c)))) return;
    st.co = new Set(codes); st.off.clear(); st.off.add('pow-nam-non'); if (!(st.co.size === 1 && st.co.has('PGV'))) st.off.add('pgv-lienket');
    quiet = true; try { paint(); } finally { quiet = false; }
  });
  function paintInner() {
    destroy(); host.innerHTML = '';
    const cos = grpCos(st.grp), bar = el('div', 'phm-filter');
    const rowG = el('div', 'phm-row'); rowG.append(el('span', 'phm-l', 'Nhóm dữ liệu'));
    rowG.append(pills(Object.keys(GRP).filter(g => grpCos(g).length).map(g => [g, GRP[g][0]]), k => k === st.grp, k => { st.grp = k; st.co = new Set(grpMain(k).map(c => c.code)); st.off = new Set(OFF0); st.freq = GRP[k][1][0]; st.n = GRP[k][2]; st.hy = null; st.planYear = null; }, 'Nhóm dữ liệu')); bar.append(rowG);
    const row1 = el('div', 'phm-row'); row1.append(el('span', 'phm-l', 'Doanh nghiệp'));
    const main = cos.filter(c => !c.overlap), all = main.every(c => st.co.has(c.code)) && !cos.some(c => c.overlap && st.co.has(c.code));
    const mkp = (t, on, fn) => { const b = el('button', '', esc(t)); b.type = 'button'; b.setAttribute('aria-pressed', String(on)); b.addEventListener('click', () => { fn(); paint(); }); return b; };
    const g1 = el('div', 'phm-pills'); g1.append(mkp('Toàn bộ nhóm', all, () => { st.co = new Set(main.map(c => c.code)); st.off.clear(); OFF0.forEach(p => st.off.add(p)); }));
    cos.forEach(c => g1.append(mkp(c.code, !all && st.co.has(c.code), () => { if (all || c.overlap || cos.some(x => x.overlap && st.co.has(x.code))) { st.co.clear(); } st.co.has(c.code) && !all ? (st.co.size > 1 && st.co.delete(c.code)) : st.co.add(c.code); st.off.clear(); st.off.add('pow-nam-non'); if (!(st.co.size === 1 && st.co.has('PGV'))) st.off.add('pgv-lienket'); })));
    row1.append(g1); bar.append(row1);
    const row2 = el('div', 'phm-row'); row2.append(el('span', 'phm-l', 'Nhà máy'));
    const g2 = el('div', 'phm-pills'); sel().forEach(c => c.plants.forEach(p => g2.append(mkp(pl(p).name, !st.off.has(p), () => { st.off.has(p) ? st.off.delete(p) : (selPlants().length > 1 && st.off.add(p)); })))); if (sel().length <= 3) { row2.append(g2); bar.append(row2); }
    if (st.co.has('PGV') && st.co.size < cos.length) bar.append(el('p', 'phm-note', esc(D.notes?.VSH || '')));
    const row3 = el('div', 'phm-row'); row3.append(el('span', 'phm-l', 'Kỳ'));
    row3.append(pills([['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm']].filter(x => GRP[st.grp][1].includes(x[0])), k => k === st.freq, k => { st.freq = k; st.n = k === 'm' ? 24 : k === 'q' ? 16 : 0; }, 'Tần suất'));
    const nOpts = st.freq === 'm' ? [[12, '12'], [24, '24'], [36, '36'], [60, '60'], [0, 'Tất cả']] : st.freq === 'q' ? [[8, '8'], [16, '16'], [32, '32'], [0, 'Tất cả']] : [[5, '5'], [10, '10'], [0, 'Tất cả']];
    row3.append(el('span', 'phm-l', 'Số kỳ')); row3.append(pills(nOpts, k => k === st.n, k => { st.n = k; }, 'Số kỳ')); bar.append(row3);
    host.append(bar);
    const k = kpis(); if (k) host.append(k);
    const cards = []; [chart1, chart2, chart3, chart4, chart5, chart6, chart7, chart8, chart9].forEach(f => { try { f(cards); } catch (e) { console.error('[hydro-monitor]', f.name, e); } });
    const grid = el('div', 'phm-grid'); cards.forEach(c => grid.append(c)); host.append(grid);
    if (st.co.has('TBC') && window.PowerTbc) { const box = el('div', 'phm-chp'); box.append(el('h3', 'phm-h3', 'TBC · Thác Bà 1 — dữ liệu quý')); const w = el('div'); box.append(w); host.append(box); window.PowerTbc.mount(w); }
    if (st.co.has('REE') && window.PowerRee) { const box = el('div', 'phm-chp'); box.append(el('h3', 'phm-h3', 'REE · danh mục thủy điện')); const w = el('div'); box.append(w); host.append(box); window.PowerRee.mountHydro(w); }
    if (st.co.has('CHP') && window.PowerChp) { const box = el('div', 'phm-chp'); box.append(el('h3', 'phm-h3', 'CHP · A Lưới — dữ liệu vận hành chi tiết')); const w = el('div'); box.append(w); host.append(box); window.PowerChp.mount(w, 'chp-a-luoi'); }
    host.append(el('p', 'phm-foot', `Dữ liệu cập nhật đến ${esc((D.as_of || '').split('-').reverse().join('/'))}. Phạm vi là các doanh nghiệp trong bộ theo dõi (${COS.map(c => c.code).join(', ')}), không phải toàn ngành thủy điện. ${esc(D.notes?.PGV || '')}`));
  }

  function mount(pane) {
    if (!pane || pane.dataset.phmDone || !D) return;
    pane.dataset.phmDone = '1'; host = el('div', 'phm'); pane.append(host); paint();
  }
  window.PowerHydroMonitor = {mount};
  const CSS = `.phm-filter{display:grid;gap:8px;margin:0 0 14px;padding:12px 14px;border:1px solid var(--line,#e3e7f0);border-radius:12px;background:var(--card,#fff)}
.phm-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}.phm-l{font-size:12px;color:var(--muted,#7a8399);min-width:84px}.phm-pills{display:flex;flex-wrap:wrap;gap:6px}
.phm-pills button,.phm-ctl button{border:1px solid var(--line,#d6dbe8);background:var(--card,#fff);color:var(--ink2,#3b4256);border-radius:999px;padding:4px 11px;font:600 12px Inter,sans-serif;cursor:pointer}
.phm-pills button[aria-pressed=true]{background:#2938A8;border-color:#2938A8;color:#fff}.phm-ctl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0 10px}
.phm-kpis{grid-template-columns:repeat(6,minmax(0,1fr));margin:0 0 14px}.phm-kpis .kpi .value small{font-size:12px;font-weight:500;color:var(--muted,#7a8399)}.phm-sub{font-size:11.5px;color:var(--muted,#7a8399);margin-top:2px}
.phm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.phm-grid>.card{margin:0;min-width:0}.phm-cv{position:relative;margin-bottom:10px}
.phm-heat{overflow-x:auto}.phm-heat table{border-collapse:separate;border-spacing:2px;font-size:11.5px;width:100%}.phm-heat th{font-weight:600;color:var(--ink2,#3b4256);text-align:center;padding:2px 3px;white-space:nowrap}.phm-heat th:first-child,.phm-heat tbody th{text-align:left;position:sticky;left:0;background:var(--card,#fff)}.phm-heat td{text-align:center;padding:7px 3px;border-radius:3px;min-width:34px;font-variant-numeric:tabular-nums}
.phm-bullets{display:grid;gap:10px}.phm-bl{display:grid;grid-template-columns:minmax(110px,170px) 1fr 48px;gap:2px 10px;align-items:center;font-size:13px}.phm-bl small{grid-column:2/4;color:var(--muted,#7a8399);font-size:11.5px}.phm-bn{font-weight:600}
.phm-bt{position:relative;height:14px;border-radius:7px;background:#E9ECF6;overflow:visible}.phm-bt i{display:block;height:100%;border-radius:7px;background:#2938A8}.phm-bt b{position:absolute;top:-3px;width:2px;height:20px;background:#111827}.phm-bv{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
.phm-chp{margin-top:22px}.phm-h3{font-size:15.5px;margin:0 0 10px}.phm-note{margin:0;font-size:12px;color:var(--muted,#7a8399);line-height:1.5}.phm-foot{font-size:12px;color:var(--muted,#7a8399);margin:14px 0 0}
@media (max-width:1100px){.phm-grid{grid-template-columns:1fr}.phm-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}}@media (max-width:640px){.phm-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
  const sty = document.createElement('style'); sty.textContent = CSS; document.head.append(sty);
})();
