/* Điện › Bức tranh ngành › Thủy điện: mực nước và trạng thái tích nước hồ (Reservoir Monitor, 03/12/2026 theo yêu cầu người dùng).
   Ba hình: (1) vị trí mực nước trong dải vận hành từng hồ, (2) diễn biến mực nước một hồ so lịch sử, (3) nước về so TB 5 năm theo vùng.
   Dữ liệu: window.HYDRO_RESERVOIRS (EVN, một quan sát 00h ±2 giờ mỗi ngày, gộp bình quân tháng), window.HYDRO_RESERVOIR_PARAMS
   (mực nước dâng bình thường, mực nước chết theo trang EVN), window.POWER_HYDRO_ASSETS (mã niêm yết, chỉ dòng "Đã xác minh").
   Không có dung tích hồ: không gọi là dung tích; vị trí = (H − Hc)/(Hdbt − Hc), không cắt về 0–100%. Chart.js có sẵn trên trang. */
(() => {
  const H = window.HYDRO_RESERVOIRS, PRM = window.HYDRO_RESERVOIR_PARAMS?.reservoirs || {}, host = document.getElementById('hydro-monitor');
  if (!host || !H?.monthly?.length) return;
  const REGIONS = ['Tây Bắc Bộ', 'Đông Bắc Bộ', 'Bắc Trung Bộ', 'Tây Nguyên', 'Nam Trung Bộ', 'Đông Nam Bộ'];
  const MACRO = {'Tây Bắc Bộ': 'Bắc', 'Đông Bắc Bộ': 'Bắc', 'Bắc Trung Bộ': 'Bắc', 'Tây Nguyên': 'Trung & Tây Nguyên', 'Nam Trung Bộ': 'Trung & Tây Nguyên', 'Đông Nam Bộ': 'Nam'};
  const MCOL = {'Bắc': '#3F46A8', 'Trung & Tây Nguyên': '#B4652B', 'Nam': '#23898A'};
  const C = {cur: '#35378F', prev: '#80AAA6', avg: '#A38B48', band: '#929AC5'};
  const SRC = `<a href="https://www.evn.com.vn/vi-VN/thong-tin-ho-thuy-dien/Muc-nuoc-cac-ho-thuy-dien-60-123" target="_blank" rel="noopener">EVN · mực nước các hồ thủy điện</a>`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const nf = (v, d = 1) => v == null || !isFinite(v) ? 'N/A' : v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
  const sg = (v, d = 1, u = '') => v == null || !isFinite(v) ? 'N/A' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) + u;
  const ml = m => `T${+m.slice(5)}/${m.slice(0, 4)}`;
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const median = a => { const v = a.filter(x => x != null && isFinite(x)).sort((x, y) => x - y); return v.length ? (v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null; };
  // Không đặt ngưỡng số ngày (03/12/2026 theo yêu cầu người dùng): tháng có bao nhiêu ngày có số thì lấy bình quân các ngày đó.
  // Riêng tháng đang chạy (tháng của ngày quan sát mới nhất) cần ≥7 ngày có số, để vài ngày đầu tháng không thành điểm cuối của chart (03/12/2026).
  const RUN = String(H.last_observation || '').slice(0, 7), RUN_MIN = 7;
  const ok = (r, f) => r && r[f] != null && r[f + '_n'] >= (r.month === RUN ? RUN_MIN : 1);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hồ → {region, m: Map(tháng → dòng)}
  const R = new Map();
  H.monthly.forEach(r => { if (!R.has(r.reservoir)) R.set(r.reservoir, {name: r.reservoir, region: r.region, m: new Map()}); R.get(r.reservoir).m.set(r.month, r); });
  // Mã niêm yết: file sở hữu nạp sau module này nên đọc lúc vẽ.
  const tkOf = n => (window.POWER_HYDRO_ASSETS?.rows || []).find(a => a.reservoir === n && a.ticker && a.status === 'Đã xác minh')?.ticker;
  const months = [...new Set(H.monthly.map(r => r.month))].sort();
  // Tháng tham chiếu: tháng gần nhất có ≥ 60% số hồ đủ ngày (tháng đang chạy thường chưa đủ).
  const refMonth = [...months].reverse().find(m => [...R.values()].filter(x => ok(x.m.get(m), 'level')).length >= .6 * R.size);
  const refY = +refMonth.slice(0, 4), refMM = refMonth.slice(5);
  const yrs = [refY - 5, refY - 4, refY - 3, refY - 2, refY - 1];
  // Chặn số vô lý (EVN có ngày gõ sai mực nước): ngoài [Hc − max(10, dải), Hdbt + max(5, dải/2)] thì bỏ tháng đó.
  const sane = (x, v) => { const p = PRM[x.name]; if (!p || v == null) return v != null; const R = p.hdbt - p.hc; return v >= p.hc - Math.max(10, R) && v <= p.hdbt + Math.max(5, R / 2); };
  const lvl = (x, y, mm) => { const r = x.m.get(`${y}-${mm}`); return ok(r, 'level') && sane(x, r.level) ? r.level : null; };
  const avg5 = (x, mm, y = refY) => { const v = [y - 5, y - 4, y - 3, y - 2, y - 1].map(k => lvl(x, k, mm)).filter(v => v != null); return v.length >= 3 ? mean(v) : null; };
  const pos = (x, h) => { const p = PRM[x.name]; return p && h != null ? (h - p.hc) / (p.hdbt - p.hc) * 100 : null; };
  const rows = [...R.values()].map(x => { const h = lvl(x, refY, refMM), a = avg5(x, refMM); return {...x, h, a, p: pos(x, h), pa: pos(x, a), d: h != null && a != null ? h - a : null}; });
  const withPos = rows.filter(r => PRM[r.name]).length >= .8 * rows.length;  // đủ thông số thì dùng vị trí trong dải vận hành, không thì lệch mét

  let region = 'all', sel = rows.find(r => r.name === 'Hòa Bình' && r.h != null)?.name || rows.find(r => r.h != null)?.name;
  host.innerHTML = `
    <div class="rm-filter" role="group" aria-label="Lọc theo vùng">${[['all', 'Tất cả'], ...REGIONS.map(r => [r, r])].map(([k, t]) => `<button type="button" data-r="${esc(k)}" aria-pressed="${k === 'all'}">${esc(t)}</button>`).join('')}</div>
    <div class="rm-top">
      <div class="rm-col rm-list-col">
        <div class="chart-title">${withPos ? 'Vị trí mực nước trong dải vận hành' : 'Mực nước so với trung bình 5 năm cùng kỳ'}</div>
        <div class="chart-sub">Mực nước bình quân tháng ${ml(refMonth)} · ${withPos ? '0% = mực nước chết, 100% = mực nước dâng bình thường · vạch = TB 5 năm cùng tháng' : 'mét so TB 5 năm cùng tháng'}</div>
        <div class="rm-list" role="listbox" aria-label="Chọn hồ"></div>
        <div class="source-note">Nguồn: ${SRC}</div>
      </div>
      <div class="rm-col rm-hist-col">
        <div class="chart-title rm-hist-title"></div>
        <div class="chart-sub">Mực nước bình quân tháng (m) · dải = thấp nhất – cao nhất ${yrs[0]}–${yrs[4]}</div>
        <div class="rm-kpis"></div>
        <div class="rm-hist-box"><canvas role="img"></canvas></div>
        <div class="rm-lg" role="group" aria-label="Bật/tắt đường"></div>
        <div class="source-note">Nguồn: ${SRC}</div>
      </div>
    </div>
    <div class="rm-col rm-flow-col">
      <div class="chart-title">Nước về hồ so với mức bình thường cùng tháng (%)</div>
      <div class="chart-sub">0% = bằng mức trung bình của đúng tháng đó trong 5 năm trước · dưới 0% là nước về ít hơn bình thường · mỗi vùng lấy giá trị ở giữa (trung vị) của các hồ · 12 tháng gần nhất</div>
      <div class="rm-flow-box"><canvas role="img" aria-label="Nước về hồ so với mức bình thường cùng tháng, theo vùng"></canvas></div>
      <div class="rm-lg rm-flow-lg"></div>
      <div class="source-note">Nguồn: ${SRC}</div>
    </div>
    <details class="rm-method"><summary>Dữ liệu &amp; phương pháp</summary><div>
      <p>EVN công bố số liệu từng hồ nhiều lần trong ngày; trang lưu một quan sát lúc 00h mỗi ngày (chấp nhận lệch ±2 giờ); hồ chỉ báo một lần trong ngày (thường buổi sáng) thì lấy số báo trong ngày đó; rồi lấy bình quân theo tháng. Bình quân tháng lấy trên các ngày có số mới trong tháng, không đặt ngưỡng số ngày (EVN có ngày không báo hoặc vẫn hiện số của ngày trước; số lặp không tính); tháng ít ngày có số thì bình quân kém đại diện hơn; riêng tháng đang chạy chỉ hiện khi đã có ≥7 ngày. Tooltip chart nước về ghi số hồ có số.</p>
      <p>Vị trí trong dải vận hành = (mực nước − mực nước chết) ÷ (mực nước dâng bình thường − mực nước chết). Hai mốc lấy theo trang EVN (${esc(window.HYDRO_RESERVOIR_PARAMS?.captured?.split('-').reverse().join('/') || '')}). Đây là vị trí theo mét, không phải tỷ lệ dung tích; không cắt về 0–100%, nên trên 100% là đang cao hơn mực nước dâng bình thường.</p>
      <p>Trung bình 5 năm và dải thấp nhất – cao nhất dùng 5 năm trước năm đang xét (không gồm năm đang xét), cần ≥3 năm hợp lệ.</p>
      <p>Nước về theo vùng: mỗi hồ tính % lệch so trung bình cùng tháng 5 năm trước (≥3 năm hợp lệ), rồi lấy trung vị các hồ trong vùng; không trọng số theo dung tích. Bắc = Tây Bắc Bộ, Đông Bắc Bộ, Bắc Trung Bộ; Trung &amp; Tây Nguyên = Tây Nguyên, Nam Trung Bộ; Nam = Đông Nam Bộ.</p>
      <p>Mã cổ phiếu chỉ ghi khi quan hệ sở hữu hồ – doanh nghiệp đã được xác minh.</p>
    </div></details>`;
  const $ = s => host.querySelector(s);
  const btns = [...host.querySelectorAll('.rm-filter button')];

  /* ---- (1) Danh sách hồ: thanh bullet ---- */
  function drawList() {
    const vis = rows.filter(r => region === 'all' || r.region === region).sort((a, b) => withPos ? (a.p ?? 1e9) - (b.p ?? 1e9) : (a.d ?? 1e9) - (b.d ?? 1e9));
    if (!vis.some(r => r.name === sel)) sel = vis.find(r => r.h != null)?.name || vis[0]?.name;
    let lo, hi;
    if (withPos) { const v = vis.flatMap(r => [r.p, r.pa]).filter(x => x != null); lo = Math.min(0, ...v); hi = Math.max(100, ...v); }
    else { const v = vis.map(r => Math.abs(r.d ?? 0)); hi = Math.max(1, ...v); lo = -hi; }
    const X = v => (v - lo) / (hi - lo) * 100;
    $('.rm-list').innerHTML = vis.map(r => {
      const val = withPos ? r.p : r.d, ref = withPos ? r.pa : 0, has = val != null;
      const bar = !has ? '' : withPos ? `<i class="rm-bar" style="left:${X(Math.min(0, val))}%;width:${Math.abs(X(val) - X(0))}%"></i>` : `<i class="rm-bar${val < 0 ? ' neg' : ''}" style="left:${X(Math.min(0, val))}%;width:${Math.abs(X(val) - X(0))}%"></i>`;
      const tip = `${r.name} · ${r.region} · ${ml(refMonth)}: ${nf(r.h, 2)} m` + (r.a != null ? `; TB 5 năm ${nf(r.a, 2)} m (${sg(r.d, 2, ' m')})` : '') + (PRM[r.name] ? `; mực nước dâng bình thường ${nf(PRM[r.name].hdbt, 1)} m, mực nước chết ${nf(PRM[r.name].hc, 1)} m` : '');
      return `<div class="rm-row${r.name === sel ? ' on' : ''}" role="option" tabindex="0" aria-selected="${r.name === sel}" data-n="${esc(r.name)}" title="${esc(tip)}">
        <span class="rm-name"><span>${esc(r.name)}</span>${tkOf(r.name) ? `<em>${esc(tkOf(r.name))}</em>` : ''}</span>
        <span class="rm-track">${withPos ? `<b class="rm-z" style="left:${X(0)}%"></b><b class="rm-z" style="left:${X(100)}%"></b>` : `<b class="rm-z" style="left:${X(0)}%"></b>`}${bar}${has && ref != null ? `<b class="rm-ref" style="left:${X(ref)}%"></b>` : ''}</span>
        <span class="rm-val">${has ? (withPos ? nf(val, 0) + '%' : sg(val, 1, ' m')) : 'N/A'}</span></div>`;
    }).join('') || '<div class="rm-empty">N/A</div>';
    // Hồ đang chọn nằm trong khung danh sách (chỉ cuộn danh sách, không cuộn trang).
    const L = $('.rm-list'), on = L.querySelector('.rm-row.on'); if (on && (on.offsetTop < L.scrollTop || on.offsetTop + on.offsetHeight > L.scrollTop + L.clientHeight)) L.scrollTop = on.offsetTop - L.clientHeight / 2;
    $('.rm-list').querySelectorAll('.rm-row').forEach(n => {
      const pick = () => { sel = n.dataset.n; const t = $('.rm-list').scrollTop; drawList(); $('.rm-list').scrollTop = t; if (built) drawHist(); };
      n.addEventListener('click', pick); n.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
  }

  /* ---- (2) Diễn biến mực nước hồ đang chọn so lịch sử ---- */
  let hist = null, histOn = {}, prog = 1, hoverI = null;
  const histPlug = {id: 'rmHist',
    beforeDatasetsDraw(ch) { const {ctx, chartArea: a, scales: {y}} = ch; ctx.save();
      (ch.$ref || []).forEach(([v, t]) => { if (v < y.min || v > y.max) return; const py = y.getPixelForValue(v); ctx.strokeStyle = '#8a92a6'; ctx.setLineDash([2, 3]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.left, py); ctx.lineTo(a.right, py); ctx.stroke();
        ctx.setLineDash([]); ctx.font = '500 10.5px Inter, system-ui, sans-serif'; ctx.fillStyle = '#6b7389'; ctx.textAlign = 'right'; ctx.fillText(t, a.right - 2, py - 4); });
      if (hoverI != null) { const x = ch.scales.x.getPixelForValue(hoverI); ctx.strokeStyle = '#c9cfdd'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, a.top); ctx.lineTo(x, a.bottom); ctx.stroke(); }
      ctx.beginPath(); ctx.rect(a.left - 6, a.top - 10, (a.width + 12) * prog, a.height + 20); ctx.clip(); },
    afterDatasetsDraw(ch) { ch.ctx.restore(); }};
  function drawHist() {
    const x = R.get(sel); if (!x || !window.Chart) return;
    const MM = Array.from({length: 12}, (_, i) => String(i + 1).padStart(2, '0'));
    const cur = MM.map(mm => lvl(x, refY, mm)), prev = MM.map(mm => lvl(x, refY - 1, mm));
    const base = MM.map(mm => yrs.map(y => lvl(x, y, mm)).filter(v => v != null));
    const avg = base.map(v => v.length >= 3 ? mean(v) : null), mn = base.map(v => v.length >= 3 ? Math.min(...v) : null), mx = base.map(v => v.length >= 3 ? Math.max(...v) : null);
    const p = PRM[x.name];
    $('.rm-hist-title').textContent = `Diễn biến mực nước hồ ${x.name} so với lịch sử`;
    const li = [...cur.keys()].reverse().find(i => cur[i] != null);
    $('.rm-kpis').innerHTML = li == null ? '' : [[`Bình quân T${li + 1}/${refY}`, nf(cur[li], 2) + ' m'], ['So TB 5 năm cùng tháng', sg(avg[li] != null ? cur[li] - avg[li] : null, 2, ' m')], [`So T${li + 1}/${refY - 1}`, sg(prev[li] != null ? cur[li] - prev[li] : null, 2, ' m')]]
      .map(([k, v]) => `<div class="rm-kpi"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('');
    const DS = [
      {key: 'max', label: `Cao nhất ${yrs[0]}–${yrs[4]}`, data: mx, borderColor: 'transparent', backgroundColor: C.band + '26', pointRadius: 0, fill: '+1', order: 4, lg: false},
      {key: 'min', label: `Thấp nhất ${yrs[0]}–${yrs[4]}`, data: mn, borderColor: 'transparent', backgroundColor: 'transparent', pointRadius: 0, fill: false, order: 4, lg: false},
      {key: 'avg', label: `TB ${yrs[0]}–${yrs[4]}`, data: avg, borderColor: C.avg, borderWidth: 2, borderDash: [6, 4], pointRadius: 0, fill: false, order: 3},
      {key: 'prev', label: String(refY - 1), data: prev, borderColor: C.prev, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, fill: false, order: 2},
      {key: 'cur', label: String(refY), data: cur, borderColor: C.cur, borderWidth: 3, pointRadius: 3, pointHoverRadius: 5, pointBackgroundColor: C.cur, pointBorderColor: '#fff', fill: false, order: 1}];
    DS.forEach(d => { d.tension = 0; d.spanGaps = false; d.hidden = histOn[d.key === 'min' ? 'max' : d.key] === false; });
    const vals = [...cur, ...prev, ...mn, ...mx, ...avg].filter(v => v != null);
    const refs = p ? [[p.hdbt, `Mực nước dâng bình thường ${nf(p.hdbt, 1)} m`], [p.hc, `Mực nước chết ${nf(p.hc, 1)} m`]] : [];
    let lo = Math.min(...vals), hi = Math.max(...vals); if (p && p.hdbt >= lo - .15 * (hi - lo) && p.hdbt <= hi + .25 * (hi - lo) + 1) hi = Math.max(hi, p.hdbt); if (p && p.hc >= lo - .15 * (hi - lo) - 1) lo = Math.min(lo, p.hc);
    const pad = Math.max(.2, (hi - lo) * .06);
    const cv = $('.rm-hist-box canvas'); cv.setAttribute('aria-label', `Mực nước bình quân tháng hồ ${x.name}: ${refY}, ${refY - 1}, trung bình và dải ${yrs[0]}–${yrs[4]}`);
    if (hist) hist.destroy();
    hist = new Chart(cv, {type: 'line', plugins: [histPlug],
      data: {labels: MM.map(m => 'T' + +m), datasets: DS},
      options: {responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {top: 4, right: 6}}, interaction: {mode: 'index', intersect: false},
        onHover: (e, els) => { const i = els.length ? els[0].index : null; if (i !== hoverI) { hoverI = i; hist.draw(); } },
        scales: {x: {grid: {display: false}, ticks: {font: {family: 'Inter', size: 11}, color: '#7a8399'}},
          y: {min: Math.floor((lo - pad) * 10) / 10, max: Math.ceil((hi + pad) * 10) / 10, ticks: {font: {family: 'Inter', size: 11}, color: '#7a8399', callback: v => nf(v, (hi - lo) < 5 ? 1 : 0)}, grid: {color: '#eceff5'}, border: {display: false}}},
        plugins: {legend: {display: false},
          tooltip: {backgroundColor: '#1B2150', titleFont: {family: 'Inter', weight: '700', size: 12}, bodyFont: {family: 'Inter', size: 12}, padding: 10, boxWidth: 10, boxHeight: 2,
            filter: it => it.raw != null && it.dataset.key !== 'min' && it.dataset.key !== 'max', itemSort: (a, b) => a.dataset.order - b.dataset.order,
            callbacks: {title: it => `Tháng ${it[0].dataIndex + 1}`, label: it => `${it.dataset.label}: ${nf(it.raw, 2)} m`,
              afterBody: it => { const i = it[0].dataIndex; return mn[i] != null && histOn.max !== false ? [`Dải ${yrs[0]}–${yrs[4]}: ${nf(mn[i], 2)} – ${nf(mx[i], 2)} m`] : []; },
              labelColor: it => ({borderColor: it.dataset.borderColor, backgroundColor: it.dataset.borderColor})}}}}});
    hist.$ref = refs;
    cv.onmouseleave = () => { hoverI = null; hist.draw(); };
    const lg = $('.rm-hist-col .rm-lg');
    const items = [['cur', String(refY), C.cur, 3, ''], ['prev', String(refY - 1), C.prev, 2, ''], ['avg', `TB ${yrs[0]}–${yrs[4]}`, C.avg, 2, '6 4'], ['max', `Dải thấp nhất – cao nhất ${yrs[0]}–${yrs[4]}`, C.band, 0, '']];
    lg.innerHTML = items.map(([k, t, c, w, d]) => `<button type="button" data-k="${k}" aria-pressed="${histOn[k] !== false}">${w ? `<svg width="24" height="8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d}"/></svg>` : `<i style="background:${c}40"></i>`}${esc(t)}</button>`).join('') + (refs.length ? '<span class="rm-lg-ref"><svg width="24" height="8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4" stroke="#8a92a6" stroke-width="1" stroke-dasharray="2 3"/></svg>Mốc theo EVN</span>' : '');
    lg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const k = b.dataset.k, on = histOn[k] === false; histOn[k] = on; b.setAttribute('aria-pressed', String(on));
      hist.data.datasets.forEach(d => { if (d.key === k || (k === 'max' && d.key === 'min')) d.hidden = !on; }); hist.update('none'); }));
    if (!reduce && histFirst) { histFirst = false; prog = 0; const t0 = performance.now(); const step = now => { prog = Math.min(1, (now - t0) / 800); hist.draw(); if (prog < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  }
  let histFirst = true;

  /* ---- (3) Nước về so TB 5 năm theo vùng ---- */
  const dev = (x, m) => { const r = x.m.get(m); if (!ok(r, 'inflow')) return null; const y = +m.slice(0, 4), mm = m.slice(5);
    const b = []; for (let k = y - 5; k < y; k++) { const q = x.m.get(`${k}-${mm}`); if (ok(q, 'inflow')) b.push(q.inflow); }
    if (b.length < 3) return null; const a = mean(b); return a > 0 ? (r.inflow / a - 1) * 100 : null; };
  // 12 tháng lịch liên tục, kết thúc ở tháng gần nhất có ≥5 hồ hợp lệ; tháng thiếu số để trống, không bỏ tháng.
  const fMonths = (() => { const last = [...months].reverse().find(m => [...R.values()].filter(x => dev(x, m) != null).length >= 5); if (!last) return [];
    let y = +last.slice(0, 4), m = +last.slice(5); const out = []; for (let k = 0; k < 12; k++) { out.unshift(`${y}-${String(m).padStart(2, '0')}`); if (--m === 0) { m = 12; y--; } } return out; })();
  let flow = null, flowFirst = true, fprog = 1;
  function drawFlow() {
    if (!window.Chart) return;
    const groups = region === 'all' ? ['Bắc', 'Trung & Tây Nguyên', 'Nam'] : [region];
    const inG = (x, g) => region === 'all' ? MACRO[x.region] === g : x.region === g;
    const S = groups.map(g => { const cells = fMonths.map(m => [...R.values()].filter(x => inG(x, g)).map(x => dev(x, m)).filter(v => v != null));
      return {g, color: MCOL[region === 'all' ? g : MACRO[g]], v: cells.map(c => c.length ? Math.round(median(c) * 10) / 10 : null), n: cells.map(c => c.length)}; });
    const vals = S.flatMap(s => s.v).filter(v => v != null), lo = Math.floor(Math.min(0, ...vals) / 20) * 20 - 10, hi = Math.ceil(Math.max(0, ...vals) / 20) * 20 + 10;
    const plug = {id: 'rmFlow',
      beforeDatasetsDraw(ch) { const {ctx, chartArea: a, scales: {y}} = ch; ctx.save(); const y0 = y.getPixelForValue(0); ctx.strokeStyle = '#8a92a6'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a.left, y0); ctx.lineTo(a.right, y0); ctx.stroke();
        ctx.beginPath(); ctx.rect(a.left - 6, a.top - 10, (a.width + 12) * fprog, a.height + 20); ctx.clip(); },
      afterDatasetsDraw(ch) { const {ctx, chartArea: a} = ch; ctx.restore(); if (fprog < 1) return; ctx.save(); ctx.font = '600 11px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle';
        const used = [];
        S.forEach((s, k) => { if (!ch.isDatasetVisible(k)) return; const i = [...s.v.keys()].reverse().find(j => s.v[j] != null); if (i == null) return; const pt = ch.getDatasetMeta(k).data[i]; if (!pt) return;
          const t = sg(s.v[i], 0, '%'), w = ctx.measureText(t).width + 10, h = 18; let by = pt.y - h / 2; while (used.some(u => Math.abs(u - by) < h + 2)) by += h + 2; used.push(by);
          const bx = Math.min(pt.x + 8, a.right - w + 30); ctx.fillStyle = s.color; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, w, h, 4) : ctx.rect(bx, by, w, h); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(t, bx + 5, by + h / 2); });
        ctx.restore(); }};
    if (flow) flow.destroy();
    flow = new Chart($('.rm-flow-box canvas'), {type: 'line', plugins: [plug],
      data: {labels: fMonths.map(m => `T${+m.slice(5)}/${m.slice(2, 4)}`), datasets: S.map(s => ({label: s.g, data: s.v, n: s.n, borderColor: s.color, backgroundColor: s.color, borderWidth: 2.5, pointRadius: 3, pointHoverRadius: 5, pointBorderColor: '#fff', pointBorderWidth: 1, tension: 0, spanGaps: false}))},
      options: {responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {top: 6, right: 44}}, interaction: {mode: 'index', intersect: false},
        scales: {x: {grid: {display: false}, ticks: {font: {family: 'Inter', size: 11}, color: '#7a8399'}}, y: {min: lo, max: hi, ticks: {font: {family: 'Inter', size: 11}, color: '#7a8399', callback: v => v + '%'}, grid: {color: '#eceff5'}, border: {display: false}}},
        plugins: {legend: {display: false}, tooltip: {backgroundColor: '#1B2150', titleFont: {family: 'Inter', weight: '700', size: 12}, bodyFont: {family: 'Inter', size: 12}, padding: 10, boxWidth: 10, boxHeight: 2,
          filter: it => it.raw != null, callbacks: {title: it => 'Tháng ' + fMonths[it[0].dataIndex].slice(5).replace(/^0/, '') + '/' + fMonths[it[0].dataIndex].slice(0, 4),
            label: it => `${it.dataset.label}: ${sg(it.raw, 1, '%')} (${it.dataset.n[it.dataIndex]} hồ)`, labelColor: it => ({borderColor: it.dataset.borderColor, backgroundColor: it.dataset.borderColor})}}}}});
    const lg = $('.rm-flow-lg');
    lg.innerHTML = S.map((s, k) => `<button type="button" data-i="${k}" aria-pressed="true"><svg width="24" height="8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4" stroke="${s.color}" stroke-width="2.5"/></svg>${esc(s.g)}</button>`).join('');
    lg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i, on = !flow.isDatasetVisible(i); flow.setDatasetVisibility(i, on); b.setAttribute('aria-pressed', String(on)); flow.update('none'); }));
    if (!reduce && flowFirst) { flowFirst = false; fprog = 0; const t0 = performance.now(); const step = now => { fprog = Math.min(1, (now - t0) / 800); flow.draw(); if (fprog < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  }

  btns.forEach(b => b.addEventListener('click', () => { region = b.dataset.r; btns.forEach(x => x.setAttribute('aria-pressed', String(x === b))); drawList(); if (built) { drawHist(); drawFlow(); } }));
  drawList();
  // Chart.js dựng khi khối hiện ra lần đầu (sub-tab Thủy điện đang ẩn thì chờ); kiểm định kỳ dự phòng khi IntersectionObserver không báo.
  let built = false;
  const build = () => { if (built || !window.Chart) return; built = true; drawList(); drawHist(); drawFlow(); };  // vẽ lại danh sách khi đã hiện để cuộn tới hồ đang chọn
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); build(); } }, {threshold: 0.15}); io.observe(host);
  const iv = setInterval(() => { if (built) { clearInterval(iv); return; } if (host.checkVisibility ? host.checkVisibility() && host.getBoundingClientRect().height > 0 && host.getBoundingClientRect().top < innerHeight : false) { clearInterval(iv); build(); } }, 800);
})();
