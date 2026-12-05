/* Điện › Bức tranh ngành › Thủy văn › 2.3 Lượng mưa trên lưu vực hồ thủy điện (dưới 2.2 Mực nước).
   Dữ liệu: window.HYDRO_RAIN (scripts/build_hydro_rain_metrics.py: NASA GPM IMERG V07 gộp theo diện tích lưu vực HydroBASINS, chỉ số tính sẵn ở backend;
   dự báo NOAA GFS nằm ở reservoirs[tên].forecast = {days:[{date,mm,cov,mean5y?,mean10y?}]} khi có). Danh mục hồ, vùng và mã cổ phiếu tái dùng
   HYDRO_RESERVOIRS / POWER_HYDRO_ASSETS (như hydro-reservoirs.js). Hồ chưa có lưu vực/mưa hiện "chưa có dữ liệu", không số giả; thực tế và dự báo luôn tách.
   Bộ lọc riêng, không đụng module mực nước. Chart.js có sẵn trên trang. */
(() => {
  const host = document.getElementById('hydro-rainfall');
  if (!host) return;
  const RN = window.HYDRO_RAIN, HR = window.HYDRO_RESERVOIRS, META = RN?.meta || {};
  const REGIONS = ['Tây Bắc Bộ', 'Đông Bắc Bộ', 'Bắc Trung Bộ', 'Tây Nguyên', 'Nam Trung Bộ', 'Đông Nam Bộ'];
  const C = {cur: '#35378F', prev: '#80AAA6', avg: '#A38B48', band: '#929AC5', dry: '#B4652B', wet: '#23898A', fc: '#9DB4E3'};
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const nf = (v, d = 1) => v == null || !isFinite(v) ? 'N/A' : v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
  const sg = (v, d = 1, u = '') => v == null || !isFinite(v) ? 'N/A' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) + u;
  const dm = iso => `${+iso.slice(8, 10)}/${+iso.slice(5, 7)}`, dmy = iso => `${dm(iso)}/${iso.slice(0, 4)}`;
  const addD = (iso, k) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tkOf = n => (window.POWER_HYDRO_ASSETS?.rows || []).find(a => a.reservoir === (n === 'Vĩnh Sơn' ? 'Vĩnh Sơn A' : n) && a.ticker && a.status === 'Đã xác minh')?.ticker;
  const minMean = n => Math.max(5, .5 * n);

  // Danh mục = danh mục hồ đã có (EVN); hồ nào thiếu trong HYDRO_RAIN vẫn hiện, ghi chưa có dữ liệu.
  const regionOf = new Map(); (HR?.monthly || []).forEach(r => regionOf.set(r.reservoir, r.region));
  const have = {...(RN?.reservoirs || {})};
  // Vĩnh Sơn A/B/C dùng chung một lưu vực (cùng một số mưa) → hiển thị MỘT dòng "Vĩnh Sơn" (người dùng chốt 05/12/2026).
  const VS = ['Vĩnh Sơn A', 'Vĩnh Sơn B', 'Vĩnh Sơn C'], vsRegion = regionOf.get('Vĩnh Sơn A') || 'Tây Nguyên';
  if (have['Vĩnh Sơn A']) have['Vĩnh Sơn'] = {...have['Vĩnh Sơn A'], basin: {...have['Vĩnh Sơn A'].basin, shared_with: null}};
  VS.forEach(n => { delete have[n]; regionOf.delete(n); });
  if (have['Vĩnh Sơn'] || (HR?.monthly || []).some(r => VS.includes(r.reservoir))) regionOf.set('Vĩnh Sơn', vsRegion);
  Object.keys(have).forEach(n => { if (!regionOf.has(n)) regionOf.set(n, 'Khác'); });
  const NAMES = [...regionOf.keys()];
  const hasData = n => !!have[n];

  let region = 'all', win = '30', bench = '5y', sel = have['Hòa Bình'] ? 'Hòa Bình' : Object.keys(have)[0] || null, fcH = 7, fcSort = 'mm', heatMode = 'pct';
  const BN = {'5y': META.benchmarks?.['5y'] || '2021–2025', '10y': META.benchmarks?.['10y'] || '2016–2025'};
  const asofOf = n => have[n]?.asof;
  const M = n => have[n]?.metrics?.[win]?.[bench] || null;
  const chip = st => st ? `<em class="hr-chip${st === 'final' ? '' : ' prov'}" title="${st === 'final' ? 'IMERG Final Run' : 'Có ngày IMERG Early/Late chưa hiệu chỉnh cuối cùng'}">${st === 'final' ? 'Final' : 'Sơ bộ'}</em>` : '';
  const btnGroup = (cls, items, cur, label) => `<div class="rm-filter ${cls}" role="group" aria-label="${esc(label)}">${items.map(([k, t]) => `<button type="button" data-v="${esc(k)}" aria-pressed="${String(k) === String(cur)}">${esc(t)}</button>`).join('')}</div>`;

  if (!RN || !Object.keys(have).length) {
    host.innerHTML = '<div class="rm-empty">Chưa có dữ liệu lượng mưa lưu vực (chưa dựng được chuỗi IMERG theo lưu vực). Module không hiển thị số giả định.</div>';
    return;
  }

  const SRC_IM = '<a href="https://gpm.nasa.gov/data/imerg" target="_blank" rel="noopener">NASA GPM IMERG V07</a>', SRC_HB = '<a href="https://www.hydrosheds.org/products/hydrobasins" target="_blank" rel="noopener">HydroBASINS</a>';
  const srcLine = `Nguồn: ${SRC_IM} (thực tế) · ${META.forecast_model ? esc(META.forecast_model) + ' (dự báo)' : 'NOAA GFS (dự báo)'} · ranh giới lưu vực ${SRC_HB}`;
  host.innerHTML = `
    <div class="hr-bar">
      <span class="hr-bar-l">Vùng</span>${btnGroup('hr-f-region', [['all', 'Tất cả'], ...REGIONS.map(r => [r, r])], region, 'Lọc theo vùng')}
      <span class="hr-bar-l">Kỳ cộng dồn</span>${btnGroup('hr-f-win', [['7', '7 ngày'], ['14', '14 ngày'], ['30', '30 ngày'], ['90', '90 ngày']], win, 'Kỳ cộng dồn')}
      <span class="hr-bar-l">Benchmark</span>${btnGroup('hr-f-bench', [['5y', '5 năm ' + BN['5y']], ['10y', '10 năm ' + BN['10y']]], bench, 'Benchmark')}
    </div>
    <div class="hr-top">
      <div class="rm-col">
        <div class="chart-title">Lượng mưa lưu vực so với lịch sử cùng kỳ</div>
        <div class="chart-sub hr-1a-sub"></div>
        <div class="rm-list hr-list" role="listbox" aria-label="Chọn hồ"></div>
      </div>
      <div class="rm-col">
        <div class="chart-title hr-1b-title"></div>
        <div class="chart-sub hr-1b-sub"></div>
        <div class="rm-kpis hr-1b-kpis"></div>
        <div class="rm-hist-box"><canvas role="img" class="hr-1b"></canvas></div>
        <div class="rm-lg hr-1b-lg" role="group" aria-label="Bật/tắt đường"></div>
      </div>
    </div>
    <div class="hr-row2">
      <div class="chart-title">Diễn biến lượng mưa bất thường theo lưu vực hồ thủy điện</div>
      <div class="chart-sub hr-2-sub"></div>
      <div class="hr-sort">${btnGroup('hr-f-heat', [['pct', 'Lệch so lịch sử (%)'], ['rank', 'Percentile']], heatMode, 'Kiểu heatmap')}</div>
      <div class="hr-heat"><div class="hr-hg" role="grid" aria-label="Heatmap lượng mưa 7 ngày so với lịch sử theo tuần"></div></div>
      <div class="hr-scale hr-2-scale"></div>
    </div>
    <div class="hr-row3">
      <div class="hr-fc">
        <div class="rm-col">
          <div class="chart-title">Triển vọng lượng mưa theo hồ</div>
          <div class="chart-sub hr-3a-sub"></div>
          <div class="hr-sort">${btnGroup('hr-f-fh', [['7', '7 ngày tới'], ['14', '14 ngày tới']], fcH, 'Horizon dự báo')}${btnGroup('hr-f-fs', [['mm', 'Theo mm'], ['anom', 'Theo lệch lịch sử']], fcSort, 'Sắp xếp')}</div>
          <div class="rm-list hr-list hr-3a" role="list"></div>
          <div class="hr-note hr-3a-src">${srcLine}</div>
        </div>
        <div class="rm-col">
          <div class="chart-title hr-3b-title"></div>
          <div class="chart-sub hr-3b-sub"></div>
          <div class="rm-kpis hr-3b-kpis"></div>
          <div class="rm-hist-box"><canvas role="img" class="hr-3b"></canvas></div>
          <div class="rm-lg hr-3b-lg"></div>
          <div class="hr-note hr-3b-src">${srcLine}</div>
        </div>
      </div>
    </div>
    <div class="hr-foot hr-note hr-asof"></div>
    <details class="rm-method"><summary>Dữ liệu &amp; phương pháp</summary><div>
      <p><b>Lưu vực.</b> Ranh giới là toàn bộ lưu vực thượng nguồn của từng hồ (kể cả phần ngoài Việt Nam), dựng từ ${SRC_HB} cấp 12 bằng cách đi ngược theo dòng chảy từ điểm đập; hồ bậc thang (Lai Châu – Sơn La – Hòa Bình) hiển thị tổng lưu vực thượng nguồn nên lưu vực chồng lấn, không cộng mưa giữa các hồ. Điểm đập lấy từ OpenStreetMap (tâm đường đập, chưa phải tim đập đo đạc; Sông Tranh 2 dùng điểm nhà máy vì OpenStreetMap không có đập). Diện tích tính được đã đối chiếu với số công bố có nguồn cho 7 hồ (lệch ≤10%); các hồ còn lại chưa đối chiếu.</p>
      <p><b>Mưa bình quân lưu vực</b> = Σ(mưa ô lưới × diện tích giao nhau) ÷ Σ(diện tích giao nhau); trọng số tính sẵn một lần. Mưa thực tế: ${SRC_IM}, lưới 0,1°, Final khi đã có, chưa có thì Late rồi Early (nhãn "Sơ bộ"). Ngày thiếu hoặc độ phủ dưới ${META.min_coverage_pct ?? 90}% là thiếu số, không phải 0 mm; cộng dồn chỉ tính khi đủ số ngày.</p>
      <p><b>Benchmark</b> ${BN['5y']} (5 năm) hoặc ${BN['10y']} (10 năm): với mỗi năm lấy đúng kỳ cộng dồn kết thúc cùng ngày–tháng, rồi lấy trung bình, thấp nhất, cao nhất; percentile là vị trí trong các năm đó (ít năm nên thô). Khi trung bình benchmark quá nhỏ (mùa khô) không hiện % mà hiện chênh lệch mm và percentile.</p>
      <p><b>Giới hạn.</b> Sản phẩm ngày của IMERG tính theo ngày UTC (lệch 7 giờ so với ngày Việt Nam) và là ước lượng vệ tinh, có sai số theo địa hình và cường độ mưa. Dự báo là mô hình thời tiết số, không phải dữ liệu đã xảy ra, và có thể lệch hệ thống so với IMERG nên không cộng nối trực tiếp hai nguồn. Mưa không được suy thành sản lượng điện hay nước về hồ vì chưa có mô hình thủy văn được kiểm định; màu sắc chỉ phản ánh điều kiện mưa, không phải khuyến nghị.</p>
    </div></details>`;
  const $ = s => host.querySelector(s);

  /* ---- lọc ---- */
  const inRegion = n => region === 'all' || regionOf.get(n) === region;
  const bind = (cls, fn) => $('.' + cls).querySelectorAll('button').forEach(b => b.addEventListener('click', () => { $('.' + cls).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); fn(b.dataset.v); }));
  const pick = n => { if (!hasData(n)) return; sel = n; renderAll(); };

  /* ---- 1A ---- */
  function row1A() {
    const vis = NAMES.filter(inRegion), ok = vis.filter(n => M(n)), na = vis.filter(n => !M(n));
    if (!ok.some(n => n === sel) && ok.length) sel = ok[0];
    const sorted = [...ok].sort((a, b) => (M(a).anom_pct ?? 1e9) - (M(b).anom_pct ?? 1e9) || (M(a).anom_mm ?? 0) - (M(b).anom_mm ?? 0));
    const vals = ok.map(n => M(n).anom_pct).filter(v => v != null);
    const hi = Math.max(50, Math.min(200, ...[Math.max(0, ...vals.map(Math.abs))].map(v => Math.ceil(v / 10) * 10)));
    const X = v => 50 + Math.max(-hi, Math.min(hi, v)) / hi * 50;
    $('.hr-1a-sub').textContent = `Lệch so với trung bình ${BN[bench]} cùng kỳ · cộng dồn ${win} ngày kết thúc ${dmy(asofOf(sel) || META.daily_last || '')} · % (thanh trái: ít mưa hơn, phải: nhiều mưa hơn) · * có ngày sơ bộ (Early/Late)`;
    const one = n => { const m = M(n), tk = tkOf(n), nm = `<span class="rm-name"><span>${esc(n)}</span>${tk ? `<em>${esc(tk)}</em>` : ''}</span>`;
      if (!m) return `<div class="hr-row na hr-row2c" role="listitem" title="${esc(n)}: ${hasData(n) ? 'chưa đủ dữ liệu cho kỳ này (thiếu ngày hoặc độ phủ)' : 'chưa xác minh lưu vực / chưa có dữ liệu mưa'}">${nm}<span class="hr-na">chưa có dữ liệu</span></div>`;
      const p = m.anom_pct, tip = `${n} · ${win} ngày kết thúc ${dmy(asofOf(n))}: thực tế ${nf(m.mm, 0)} mm${m.mean != null ? `; benchmark ${BN[bench]} ${nf(m.mean, 0)} mm (thấp nhất ${nf(m.min, 0)}, cao nhất ${nf(m.max, 0)}); lệch ${sg(m.anom_mm, 0, ' mm')}${p != null ? ' (' + sg(p, 0, '%') + ')' : ' (không hiện % vì benchmark quá nhỏ)'}; percentile ${nf(m.percentile, 0)}` : '; chưa đủ năm benchmark'}${m.status === 'provisional' ? ' · sơ bộ (Early/Late)' : ''}${have[n]?.basin?.area_km2 ? ` · lưu vực ${nf(have[n].basin.area_km2, 0)} km², ${have[n].basin.n_cells} ô lưới 0,1°${have[n].basin.low_cells ? ' (ít ô: mưa bình quân kém đại diện)' : ''}${have[n].basin.shared_with ? ' · dùng chung lưu vực với ' + have[n].basin.shared_with.join(', ') + ' (cùng một số mưa)' : ''}` : ''}`;
      const bar = p == null ? '' : `<i class="hr-b ${p < 0 ? 'hr-bar-neg' : 'hr-bar-pos'}" style="left:${X(Math.min(0, p))}%;width:${Math.abs(X(p) - 50)}%"></i>`;
      const txt = p != null ? sg(p, 0, '%') : m.anom_mm != null ? `${sg(m.anom_mm, 0, ' mm')}${m.percentile != null ? ' · P' + nf(m.percentile, 0) : ''}` : 'N/A';
      return `<div class="hr-row${n === sel ? ' on' : ''}" role="option" tabindex="0" aria-selected="${n === sel}" data-n="${esc(n)}" title="${esc(tip)}">${nm}<span class="rm-track"><b class="rm-z" style="left:50%"></b>${bar}</span><span class="rm-val">${esc(txt)}${m.status === 'provisional' ? '*' : ''}</span></div>`; };
    const L = $('.hr-list'), t = L.scrollTop;
    L.innerHTML = [...sorted, ...na].map(one).join('') || '<div class="rm-empty">N/A</div>';
    L.scrollTop = t;
    L.querySelectorAll('.hr-row[data-n]').forEach(r => { r.addEventListener('click', () => pick(r.dataset.n)); r.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(r.dataset.n); } }); });
  }

  /* ---- 1B ---- */
  let c1 = null, on1 = {}, p1 = 1, h1 = null;
  const tipBase = {backgroundColor: '#1B2150', titleFont: {family: 'Inter', weight: '700', size: 12}, bodyFont: {family: 'Inter', size: 12}, padding: 10, boxWidth: 10, boxHeight: 2};
  const axis = {font: {family: 'Inter', size: 11}, color: '#7a8399'};
  function row1B() {
    const r = have[sel]; if (!r || !window.Chart) { if (c1) { c1.destroy(); c1 = null; } return; }
    const s = r.series?.[win]; if (!s) return;
    const Y = +r.asof.slice(0, 4), n = s.cur.length, labels = Array.from({length: n}, (_, i) => addD(`${Y}-01-01`, i));
    const idx = labels.indexOf(r.asof), m = M(sel);
    $('.hr-1b-title').textContent = `Diễn biến lượng mưa tích lũy ${win} ngày trên lưu vực hồ ${sel}`;
    $('.hr-1b-sub').textContent = `mm, cộng dồn trượt ${win} ngày · ${Y} so với ${Y - 1}, trung bình và dải thấp nhất – cao nhất ${BN[bench]} (cùng ngày–tháng)`;
    const cur = idx >= 0 ? s.cur[idx] : null, prevV = idx >= 0 ? s.prev[idx] : null, dPrev = cur != null && prevV != null ? cur - prevV : null;
    const kp = [[`${win} ngày đến ${dm(r.asof)}`, cur != null ? nf(cur, 0) + ' mm' : 'N/A', m?.status], ['So TB ' + BN[bench], m?.mean != null ? sg(m.anom_mm, 0, ' mm') + (m.anom_pct != null ? ` (${sg(m.anom_pct, 0, '%')})` : ` · P${nf(m.percentile, 0)}`) : 'N/A'],
      [`So cùng kỳ ${Y - 1}`, dPrev != null ? sg(dPrev, 0, ' mm') + (prevV >= minMean(+win) ? ` (${sg((cur / prevV - 1) * 100, 0, '%')})` : '') : 'N/A']];
    $('.hr-1b-kpis').innerHTML = kp.map(([k, v, st]) => `<div class="rm-kpi"><small>${esc(k)}</small><b>${esc(v)}${chip(st)}</b></div>`).join('');
    const mk = 'm' + bench, lk = 'lo' + bench, hk = 'hi' + bench;
    const DS = [{key: 'max', label: 'Cao nhất ' + BN[bench], data: s[hk], borderColor: 'transparent', backgroundColor: C.band + '30', pointRadius: 0, fill: '+1', order: 4},
      {key: 'min', label: 'Thấp nhất ' + BN[bench], data: s[lk], borderColor: 'transparent', backgroundColor: 'transparent', pointRadius: 0, fill: false, order: 4},
      {key: 'avg', label: 'TB ' + BN[bench], data: s[mk], borderColor: C.avg, borderWidth: 2, borderDash: [6, 4], pointRadius: 0, fill: false, order: 3},
      {key: 'prev', label: String(Y - 1), data: s.prev, borderColor: C.prev, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, fill: false, order: 2},
      {key: 'cur', label: String(Y), data: s.cur, borderColor: C.cur, borderWidth: 3, pointRadius: 0, pointHoverRadius: 5, fill: false, order: 1}];
    DS.forEach(d => { d.tension = 0; d.spanGaps = false; d.hidden = on1[d.key === 'min' ? 'max' : d.key] === false; });
    const plug = {id: 'hrHist', beforeDatasetsDraw(ch) { const {ctx, chartArea: a} = ch; if (h1 != null) { const x = ch.scales.x.getPixelForValue(h1); ctx.save(); ctx.strokeStyle = '#c9cfdd'; ctx.beginPath(); ctx.moveTo(x, a.top); ctx.lineTo(x, a.bottom); ctx.stroke(); ctx.restore(); }
      ctx.save(); ctx.beginPath(); ctx.rect(a.left - 6, a.top - 10, (a.width + 12) * p1, a.height + 20); ctx.clip(); }, afterDatasetsDraw(ch) { ch.ctx.restore(); }};
    if (c1) c1.destroy();
    const cv = $('.hr-1b'); cv.setAttribute('aria-label', `Mưa cộng dồn ${win} ngày lưu vực hồ ${sel}: ${Y}, ${Y - 1}, trung bình và dải ${BN[bench]}`);
    c1 = new Chart(cv, {type: 'line', plugins: [plug], data: {labels, datasets: DS},
      options: {responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {top: 4, right: 6}}, interaction: {mode: 'index', intersect: false},
        onHover: (e, els) => { const i = els.length ? els[0].index : null; if (i !== h1) { h1 = i; c1.draw(); } },
        scales: {x: {grid: {display: false}, ticks: {...axis, autoSkip: false, maxRotation: 0, callback(v) { const d = this.getLabelForValue(v); return d.slice(8) === '01' ? 'T' + +d.slice(5, 7) : ''; }}},
          y: {min: 0, ticks: {...axis, callback: v => nf(v, 0)}, grid: {color: '#eceff5'}, border: {display: false}, title: {display: true, text: 'mm', color: '#7a8399', font: {family: 'Inter', size: 11}}}},
        plugins: {legend: {display: false}, tooltip: {...tipBase, filter: it => it.raw != null && it.dataset.key !== 'min' && it.dataset.key !== 'max', itemSort: (a, b) => a.dataset.order - b.dataset.order,
          callbacks: {title: it => dmy(labels[it[0].dataIndex]), label: it => `${it.dataset.label}: ${nf(it.raw, 0)} mm`, afterBody: it => { const i = it[0].dataIndex; return s[lk][i] != null && on1.max !== false ? [`Dải ${BN[bench]}: ${nf(s[lk][i], 0)} – ${nf(s[hk][i], 0)} mm`] : []; },
            labelColor: it => ({borderColor: it.dataset.borderColor, backgroundColor: it.dataset.borderColor})}}}}});
    cv.onmouseleave = () => { h1 = null; c1.draw(); };
    const items = [['cur', String(Y), C.cur, 3, ''], ['prev', String(Y - 1), C.prev, 2, ''], ['avg', 'TB ' + BN[bench], C.avg, 2, '6 4'], ['max', `Dải thấp nhất – cao nhất ${BN[bench]}`, C.band, 0, '']];
    const lg = $('.hr-1b-lg');
    lg.innerHTML = items.map(([k, t, c, w, d]) => `<button type="button" data-k="${k}" aria-pressed="${on1[k] !== false}">${w ? `<svg width="24" height="8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d}"/></svg>` : `<i style="background:${c}50"></i>`}${esc(t)}</button>`).join('');
    lg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const k = b.dataset.k, v = on1[k] === false; on1[k] = v; b.setAttribute('aria-pressed', String(v)); c1.data.datasets.forEach(d => { if (d.key === k || (k === 'max' && d.key === 'min')) d.hidden = !v; }); c1.update('none'); }));
    if (!reduce && first1) { first1 = false; p1 = 0; const t0 = performance.now(); const step = now => { p1 = Math.min(1, (now - t0) / 800); c1.draw(); if (p1 < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  }
  let first1 = true;

  /* ---- Hàng 2: heatmap ---- */
  const HEAT = {pct: [[-50, '#B4652B', 'Dưới −50%'], [-20, '#E3B58C', '−50% đến −20%'], [20, '#E9ECF3', '−20% đến +20%'], [50, '#9ACFCB', '+20% đến +50%'], [1e9, '#23898A', 'Trên +50%']],
    rank: [[10, '#B4652B', 'P < 10 (rất khô)'], [30, '#E3B58C', 'P 10–30'], [70, '#E9ECF3', 'P 30–70'], [90, '#9ACFCB', 'P 70–90'], [1e9, '#23898A', 'P > 90 (rất ẩm)']]};
  const heatColor = c => { if (!c) return null; const v = heatMode === 'pct' ? c.anom_pct : c.percentile; if (v == null) return null; return (HEAT[heatMode].find(([t]) => v < t) || HEAT[heatMode][4])[1]; };
  function row2() {
    const wk = n => have[n]?.heat?.[bench] || [];
    const ref = NAMES.filter(hasData).map(wk).find(a => a.length), ends = ref ? ref.map(w => w.end) : [];
    $('.hr-2-sub').textContent = `Mưa cộng dồn 7 ngày (mỗi cột là một tuần kết thúc ở ngày ghi trên đầu cột) so với trung bình ${BN[bench]} đúng tuần tương ứng · 26 tuần gần nhất · hồ nhóm theo vùng`;
    const g = $('.hr-hg'); let html = `<div></div>${ends.map((e, i) => `<div class="hr-hh">${i % 4 === 3 || i === ends.length - 1 ? dm(e) : ''}</div>`).join('')}`;
    (region === 'all' ? REGIONS.concat(['Khác']) : [region]).forEach(rg => {
      const all = NAMES.filter(n => regionOf.get(n) === rg), ns = all.filter(hasData), none = all.filter(n => !hasData(n)); if (!all.length) return;
      html += `<div class="hr-hg-reg">${esc(rg)}</div>`;
      ns.forEach(n => { const tk = tkOf(n), cells = wk(n), ok = hasData(n);
        html += `<div class="hr-hn${n === sel ? ' on' : ''}${ok ? '' : ' na'}" data-n="${esc(n)}" title="${esc(n)}${ok ? '' : ': chưa có dữ liệu mưa lưu vực'}"><span>${esc(n)}</span>${tk ? `<em>${esc(tk)}</em>` : ''}</div>`;
        ends.forEach((e, i) => { const c = cells[i], col = ok && c ? heatColor(c) : null, st = new Date(e + 'T00:00:00Z'); st.setUTCDate(st.getUTCDate() - 6);
          const s0 = st.toISOString().slice(0, 10);
          const tip = !ok ? `${n}: chưa có dữ liệu` : !c || c.mm == null ? `${n} · ${dm(s0)}–${dmy(e)}: thiếu số (đủ 7 ngày và độ phủ mới tính)` :
            `${n} · tuần ${dm(s0)}–${dmy(e)}: ${nf(c.mm, 0)} mm${c.mean != null ? `; TB lịch sử ${nf(c.mean, 0)} mm, lệch ${sg(c.anom_mm, 0, ' mm')}${c.anom_pct != null ? ' (' + sg(c.anom_pct, 0, '%') + ')' : ' (không hiện % vì benchmark quá nhỏ)'}; percentile ${nf(c.percentile, 0)}` : '; chưa đủ năm benchmark'}${c.status === 'provisional' ? ' · sơ bộ' : ''}`;
          html += `<div class="hr-hc${col ? '' : ' na'}${n === sel ? ' sel' : ''}${c?.status === 'provisional' ? ' prov' : ''}" ${col ? `style="background:${col}"` : ''} title="${esc(tip)}"></div>`; }); });
      if (none.length) html += `<div class="hr-hg-none">Chưa có dữ liệu mưa lưu vực: ${none.map(esc).join(', ')}</div>`;
    });
    g.innerHTML = html;
    g.querySelectorAll('.hr-hn[data-n]').forEach(x => x.addEventListener('click', () => pick(x.dataset.n)));
    $('.hr-2-scale').innerHTML = HEAT[heatMode].map(([, c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('') + '<span><i style="background:repeating-linear-gradient(135deg,#dfe3ed 0 3px,#eef0f6 3px 6px)"></i>Thiếu số / benchmark quá nhỏ (đổi sang Percentile)</span><span>Viền trắng trong ô = có ngày sơ bộ</span>';
  }

  /* ---- Hàng 3 ---- */
  const fcDays = n => have[n]?.forecast?.days || [];
  const fcSum = (n, h) => { const d = fcDays(n).slice(0, h); if (d.length < h || d.some(x => x.mm == null)) return null;
    const mk = 'mean' + bench, mean = d.every(x => x[mk] != null) ? d.reduce((a, x) => a + x[mk], 0) : null, mm = d.reduce((a, x) => a + x.mm, 0); return {mm, mean, anom: mean != null ? mm - mean : null}; };
  const anyFc = NAMES.some(n => fcDays(n).length);
  function row3a() {
    $('.hr-3a-sub').textContent = `Mưa dự báo tích lũy ${fcH} ngày tới (thanh) và trung bình lịch sử ${BN[bench]} cùng kỳ (vạch) · mm · dự báo, chưa xảy ra`;
    $('.hr-3a-src').innerHTML = anyFc ? `Dự báo: ${esc(META.forecast_model || 'NOAA GFS')}${META.forecast_run_at ? ' · chạy ' + esc(META.forecast_run_at) : ''}. Dự báo mô hình, khác nguồn với mưa thực tế.` : 'Chưa có dữ liệu dự báo (NOAA GFS chưa được nạp). Không điền số thay thế.';
    const L = $('.hr-3a'); if (!anyFc) { L.innerHTML = '<div class="hr-fcnote">Chưa có dữ liệu dự báo lượng mưa theo lưu vực. Khi chuỗi NOAA GFS được nạp, biểu đồ này hiển thị mưa dự báo và mốc lịch sử cùng kỳ cho từng hồ.</div>'; return; }
    const vis = NAMES.filter(inRegion).map(n => ({n, f: fcSum(n, fcH)}));
    const ok = vis.filter(x => x.f).sort((a, b) => fcSort === 'mm' ? b.f.mm - a.f.mm : (b.f.anom ?? -1e9) - (a.f.anom ?? -1e9)), na = vis.filter(x => !x.f);
    const mx = Math.max(1, ...ok.flatMap(x => [x.f.mm, x.f.mean ?? 0])), X = v => v / mx * 100;
    L.innerHTML = [...ok, ...na].map(({n, f}) => { const tk = tkOf(n), nm = `<span class="rm-name"><span>${esc(n)}</span>${tk ? `<em>${esc(tk)}</em>` : ''}</span>`;
      if (!f) return `<div class="hr-row na hr-row2c" role="listitem">${nm}<span class="hr-na">chưa có dự báo</span></div>`;
      return `<div class="hr-row${n === sel ? ' on' : ''}" role="listitem" tabindex="0" data-n="${esc(n)}" title="${esc(`${n}: dự báo ${fcH} ngày ${nf(f.mm, 0)} mm${f.mean != null ? `; lịch sử cùng kỳ ${nf(f.mean, 0)} mm; lệch ${sg(f.anom, 0, ' mm')}` : '; chưa có mốc lịch sử cùng kỳ'}`)}">${nm}<span class="rm-track"><i class="hr-fbar" style="width:${X(f.mm)}%"></i>${f.mean != null ? `<b class="hr-ref" style="left:${X(f.mean)}%"></b>` : ''}</span><span class="rm-val">${nf(f.mm, 0)}${f.anom != null ? `<br><small>${sg(f.anom, 0, ' mm')}</small>` : ''}</span></div>`; }).join('');
    L.querySelectorAll('.hr-row[data-n]').forEach(r => { r.addEventListener('click', () => pick(r.dataset.n)); r.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(r.dataset.n); } }); });
  }
  let c3 = null;
  function row3b() {
    const r = have[sel]; if (!r || !window.Chart) { if (c3) { c3.destroy(); c3 = null; } return; }
    const act = r.daily || [], fd = fcDays(sel).slice(0, 14), mk = 'mean' + bench;
    const last = act.length ? act[act.length - 1].date : r.asof, fl = Array.from({length: 14}, (_, i) => addD(last, i + 1));
    const labels = [...act.map(d => d.date), ...fl];
    const A = [...act.map(d => d.mm), ...fl.map(() => null)], Fc = [...act.map(() => null), ...fl.map((d, i) => fd[i] && fd[i].date === d ? fd[i].mm : fd[i]?.mm ?? null)];
    const Mn = [...act.map(d => d[mk]), ...fl.map((d, i) => fd[i]?.[mk] ?? null)];
    const a7 = act.slice(-7), s7 = a7.length === 7 && a7.every(d => d.mm != null) ? a7.reduce((s, d) => s + d.mm, 0) : null, st7 = a7.some(d => d.run === 'E' || d.run === 'L') ? 'provisional' : 'final';
    const f7 = fcSum(sel, 7), f14 = fcSum(sel, 14);
    $('.hr-3b-title').textContent = `Lượng mưa theo ngày tại lưu vực hồ ${sel}`;
    $('.hr-3b-sub').textContent = `mm/ngày · ${act.length} ngày thực tế gần nhất (đến ${act.length ? dmy(last) : '—'}) và 14 ngày dự báo · đường nét đứt: trung bình ${BN[bench]} cùng ngày`;
    $('.hr-3b-kpis').innerHTML = [['Mưa thực tế 7 ngày gần nhất', s7 != null ? nf(s7, 0) + ' mm' : 'N/A', s7 != null ? st7 : null], ['Mưa dự báo 7 ngày tới', f7 ? nf(f7.mm, 0) + ' mm' : 'N/A'], ['Mưa dự báo 14 ngày tới', f14 ? nf(f14.mm, 0) + ' mm' : 'N/A'],
      ['Dự báo 14 ngày so với lịch sử', f14?.anom != null ? `${sg(f14.anom, 0, ' mm')}${f14.mean >= minMean(14) ? ` (${sg((f14.mm / f14.mean - 1) * 100, 0, '%')})` : ''}` : 'N/A']].map(([k, v, st]) => `<div class="rm-kpi"><small>${esc(k)}</small><b>${esc(v)}${chip(st)}</b></div>`).join('');
    $('.hr-3b-src').innerHTML = fd.length ? `Thực tế: ${SRC_IM}. Dự báo: ${esc(META.forecast_model || 'NOAA GFS')}${META.forecast_run_at ? ' · chạy ' + esc(META.forecast_run_at) : ''} (khác nguồn với mưa thực tế).` : `Thực tế: ${SRC_IM}. Chưa có dữ liệu dự báo.`;
    const nA = act.length, plug = {id: 'hrFc', beforeDatasetsDraw(ch) { const {ctx, chartArea: a, scales: {x}} = ch; if (nA >= labels.length) return; const x0 = (x.getPixelForValue(nA - 1) + x.getPixelForValue(nA)) / 2;
        ctx.save(); ctx.fillStyle = 'rgba(146,154,197,.10)'; ctx.fillRect(x0, a.top, a.right - x0, a.bottom - a.top); ctx.strokeStyle = '#8a92a6'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, a.top); ctx.lineTo(x0, a.bottom); ctx.stroke();
        ctx.font = '600 11px Inter, system-ui, sans-serif'; ctx.fillStyle = '#6b7389'; ctx.textAlign = 'left'; ctx.fillText('Dự báo →', x0 + 6, a.top + 12); ctx.textAlign = 'right'; ctx.fillText('← Thực tế', x0 - 6, a.top + 12);
        if (!fd.length) { ctx.textAlign = 'center'; ctx.fillText('Chưa có dữ liệu dự báo', (x0 + a.right) / 2, (a.top + a.bottom) / 2); } ctx.restore(); }};
    if (c3) c3.destroy();
    const cv = $('.hr-3b'); cv.setAttribute('aria-label', `Mưa theo ngày lưu vực hồ ${sel}: 14 ngày thực tế và 14 ngày dự báo`);
    c3 = new Chart(cv, {type: 'bar', plugins: [plug], data: {labels, datasets: [
      {type: 'bar', label: 'Thực tế', data: A, backgroundColor: act.map(d => d.run === 'F' ? C.cur : C.cur + 'B3'), borderRadius: 2, order: 2, key: 'act'},
      {type: 'bar', label: 'Dự báo', data: Fc, backgroundColor: C.fc, borderRadius: 2, order: 2, key: 'fc'},
      {type: 'line', label: 'TB lịch sử cùng ngày', data: Mn, borderColor: C.avg, borderWidth: 2, borderDash: [6, 4], pointRadius: 0, spanGaps: false, tension: 0, order: 1, key: 'mean'}]},
      options: {responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {top: 6, right: 6}}, interaction: {mode: 'index', intersect: false},
        scales: {x: {grid: {display: false}, ticks: {...axis, maxRotation: 0, autoSkip: true, maxTicksLimit: 10, callback(v) { return dm(this.getLabelForValue(v)); }}}, y: {min: 0, ticks: {...axis, callback: v => nf(v, 0)}, grid: {color: '#eceff5'}, border: {display: false}, title: {display: true, text: 'mm/ngày', color: '#7a8399', font: {family: 'Inter', size: 11}}}},
        plugins: {legend: {display: false}, tooltip: {...tipBase, filter: it => it.raw != null, callbacks: {title: it => { const i = it[0].dataIndex; return dmy(labels[i]) + (i >= nA ? ' · dự báo' : ' · thực tế' + (act[i]?.run && act[i].run !== 'F' ? ' (sơ bộ)' : '')); }, label: it => `${it.dataset.label}: ${nf(it.raw, 1)} mm`}}}}});
    $('.hr-3b-lg').innerHTML = [['Thực tế', C.cur, 'bar'], ['Dự báo', C.fc, 'bar'], ['TB lịch sử cùng ngày', C.avg, 'line']].map(([t, c, k]) => `<span class="rm-lg-ref">${k === 'bar' ? `<i style="width:12px;height:10px;border-radius:2px;background:${c};display:inline-block"></i>` : `<svg width="24" height="8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4" stroke="${c}" stroke-width="2" stroke-dasharray="6 4"/></svg>`}${esc(t)}</span>`).join('') + '<span class="rm-lg-ref" style="border-style:solid">Cột nhạt = ngày sơ bộ (Early/Late)</span>';
  }

  function foot() {
    const fr = anyFc ? `Dự báo ${esc(META.forecast_model || 'NOAA GFS')}${META.forecast_run_at ? ' chạy ' + esc(META.forecast_run_at) : ''}` : 'dự báo: chưa có dữ liệu';
    // Cảnh báo quá hạn (05/12/2026, người dùng cần biết khi pipeline ngừng, vd hết hạn token Earthdata): mưa thực tế > 5 ngày, dự báo > 3 ngày so với hôm nay.
    const age = iso => iso ? Math.floor((Date.now() - Date.parse(iso.length <= 10 ? iso + 'T00:00:00Z' : iso)) / 864e5) : null;
    const aR = age(META.daily_last), aF = anyFc ? age(META.forecast_run_at) : null, msg = [];
    if (aR != null && aR > 5) msg.push(`Mưa thực tế dừng ở ${dmy(META.daily_last)} (${aR} ngày trước): nguồn IMERG chưa được cập nhật, các chart thực tế không phản ánh những ngày sau đó.`);
    if (aF != null && aF > 3) msg.push(`Dự báo GFS lấy từ lần chạy ${esc(String(META.forecast_run_at).slice(0, 10))} (${aF} ngày trước), không còn là dự báo hiện tại.`);
    host.querySelector('.hr-stale')?.remove();
    if (msg.length) host.insertAdjacentHTML('afterbegin', `<div class="hr-stale" role="status"><b>Dữ liệu quá hạn.</b> ${msg.join(' ')}</div>`);
    $('.hr-asof').innerHTML = `Dữ liệu mưa thực tế mới nhất: ${META.daily_last ? dmy(META.daily_last) : '—'}${META.daily_updated_at ? ' (cập nhật ' + esc(META.daily_updated_at.replace('T', ' ').slice(0, 16)) + ' UTC)' : ''} · ${fr} · ${srcLine.replace(/^Nguồn: /, 'Nguồn: ')}`;
  }

  let built = false;
  function renderAll() { row1A(); row2(); row3a(); if (built) { row1B(); row3b(); } }
  bind('hr-f-region', v => { region = v; renderAll(); });
  bind('hr-f-win', v => { win = v; renderAll(); });
  bind('hr-f-bench', v => { bench = v; renderAll(); });
  bind('hr-f-heat', v => { heatMode = v; row2(); });
  bind('hr-f-fh', v => { fcH = +v; row3a(); });
  bind('hr-f-fs', v => { fcSort = v; row3a(); });
  foot(); renderAll();
  // Chart.js dựng khi khối hiện ra lần đầu (sub-tab Thủy văn đang ẩn thì chờ), giống hydro-reservoirs.js.
  const build = () => { if (built || !window.Chart) return; built = true; row1A(); row1B(); row3b(); };
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); build(); } }, {threshold: 0.1}); io.observe(host);
  const iv = setInterval(() => { if (built) { clearInterval(iv); return; } if (host.checkVisibility && host.checkVisibility() && host.getBoundingClientRect().height > 0 && host.getBoundingClientRect().top < innerHeight) { clearInterval(iv); build(); } }, 800);
})();
