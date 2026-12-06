/* Điện › Bức tranh ngành › Gió & mặt trời › Tài nguyên bức xạ và tiềm năng phát điện mặt trời.
   Dữ liệu: window.SOLAR_POTENTIAL (data/solar-potential.js, hợp đồng ở data/solar/SCHEMA.md §3; scripts/build_solar_potential.py, pvlib).
   Mọi chỉ số (lệch, percentile, suất phát điện, benchmark) tính sẵn ở backend; giao diện chỉ hiển thị, không tự suy diễn số.
   Tiềm năng phát điện là kWh/kWp mô hình (pvlib) từ bức xạ + nhiệt độ, KHÔNG phải sản lượng thương mại thực tế (chưa có curtailment, bảo trì, sự cố).
   Mức C (chỉ có tọa độ): chỉ hiện bức xạ và chỉ số tương đối, không GWh, không suất phát điện tuyệt đối.
   Thiếu dữ liệu: ghi "chưa có dữ liệu", không số giả. Thực tế/hậu kiểm (reanalysis) và dự báo luôn tách màu, tách nhãn. Chart.js có sẵn trên trang. */
(() => {
  const host = document.getElementById('solar-potential');
  if (!host) return;
  const SP = window.SOLAR_POTENTIAL, META = SP?.meta || {}, PL = SP?.plants || {}, CO = SP?.companies || {};
  const REGIONS = ['Bắc Bộ', 'Bắc Trung Bộ', 'Nam Trung Bộ', 'Tây Nguyên', 'Đông Nam Bộ', 'Đồng bằng sông Cửu Long'];
  const C = {cur: '#35378F', prev: '#80AAA6', avg: '#A38B48', band: '#929AC5', dry: '#B4652B', wet: '#23898A', fc: '#9DB4E3'};
  const LVD = {A: 'Mức A: đủ công suất DC/AC, tấm pin, inverter và hệ số nhiệt', B: 'Mức B: có công suất, thiếu một phần thông số kỹ thuật (dùng cấu hình tham chiếu cho phần thiếu)', C: 'Mức C: chỉ có tọa độ; chỉ hiện bức xạ và chỉ số tương đối, không có sản lượng tuyệt đối'};
  const shortName = n => String(n).replace(/^Nhà máy (điện mặt trời|ĐMT)\s+/i, '').replace(/^Điện mặt trời\s+/i, '');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fin = v => v != null && isFinite(v);
  const nf = (v, d = 1) => !fin(v) ? 'N/A' : v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
  const sg = (v, d = 1, u = '') => !fin(v) ? 'N/A' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) + u;
  const dm = iso => `${+iso.slice(8, 10)}/${+iso.slice(5, 7)}`, dmy = iso => iso ? `${dm(iso)}/${iso.slice(0, 4)}` : '—';
  const addD = (iso, k) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); };
  const doy = iso => Math.round((Date.UTC(2000, +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - Date.UTC(2000, 0, 1)) / 864e5); // chỉ số ngày trong năm nhuận (366)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prettyId = id => String(id).replace(/^solar-/, '').split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const btnGroup = (cls, items, cur, label) => `<div class="rm-filter ${cls}" role="group" aria-label="${esc(label)}">${items.map(([k, t]) => `<button type="button" data-v="${esc(k)}" aria-pressed="${String(k) === String(cur)}">${esc(t)}</button>`).join('')}</div>`;

  if (!SP || !(Object.keys(PL).length || Object.keys(CO).length)) {
    host.innerHTML = '<div class="rm-empty">Chưa có dữ liệu bức xạ và tiềm năng phát điện mặt trời (chưa dựng được chuỗi khí tượng và mô hình theo nhà máy). Module không hiển thị số giả định.</div>';
    return;
  }

  const BN = {'5y': META.benchmarks?.['5y'] || '2021–2025', '10y': META.benchmarks?.['10y'] || '2016–2025'};
  let mode = 'plant', view = 'all', region = 'all', win = '30', metric = 'yield', bench = '5y', sel = null, fcH = 7, fcSort = 'abs', seas = 'yield', dayM = 'yield', heatPer = 'week', heatVar = 'yield';
  const MET = {ghi: 'Bức xạ', yield: 'Tiềm năng phát điện'};

  const SRC = '<a href="https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels" target="_blank" rel="noopener">ECMWF ERA5</a> / <a href="https://power.larc.nasa.gov/" target="_blank" rel="noopener">NASA POWER</a> (lịch sử) · <a href="https://www.ncei.noaa.gov/products/weather-climate-models/global-forecast" target="_blank" rel="noopener">NOAA GFS</a> (dự báo) · <a href="https://pvlib-python.readthedocs.io/" target="_blank" rel="noopener">pvlib</a> (mô hình)';
  const srcLine = `Nguồn: ${SRC}`;
  host.innerHTML = `
    <div class="sp-bar">
      <span class="sp-bar-l">Đối tượng</span>${btnGroup('sp-f-mode', [['plant', 'Theo nhà máy'], ['company', 'Theo doanh nghiệp']], mode, 'Xem theo nhà máy hoặc doanh nghiệp')}
      <span class="sp-bar-l sp-view-l" hidden>Phạm vi</span><span class="sp-view" hidden>${btnGroup('sp-f-view', [['all', 'Toàn bộ công suất'], ['equity', 'Theo tỷ lệ sở hữu']], view, 'Phạm vi công suất của doanh nghiệp')}</span>
      <span class="sp-bar-l sp-reg-l">Vùng</span><span class="sp-reg">${btnGroup('sp-f-region', [['all', 'Tất cả'], ...REGIONS.map(r => [r, r])], region, 'Lọc theo vùng')}</span>
      <span class="sp-bar-l">Kỳ cộng dồn</span>${btnGroup('sp-f-win', [['7', '7 ngày'], ['14', '14 ngày'], ['30', '30 ngày'], ['90', '90 ngày']], win, 'Kỳ cộng dồn')}
      <span class="sp-bar-l">Chỉ tiêu</span>${btnGroup('sp-f-metric', [['ghi', 'Bức xạ'], ['yield', 'Tiềm năng phát điện']], metric, 'Chỉ tiêu hiển thị')}
      <span class="sp-bar-l">Benchmark</span>${btnGroup('sp-f-bench', [['5y', '5 năm ' + BN['5y']], ['10y', '10 năm ' + BN['10y']]], bench, 'Benchmark')}
    </div>
    <div class="sp-top">
      <div class="rm-col">
        <div class="chart-title sp-1a-title"></div>
        <div class="chart-sub sp-1a-sub"></div>
        <div class="rm-list sp-list sp-1a" role="listbox" aria-label="Chọn nhà máy hoặc doanh nghiệp"></div>
      </div>
      <div class="rm-col">
        <div class="chart-title sp-1b-title"></div>
        <div class="chart-sub sp-1b-sub"></div>
        <div class="rm-kpis sp-1b-kpis"></div>
        <div class="sp-sort"><span class="sp-bar-l">Đường</span><span class="sp-seas"></span></div>
        <div class="rm-hist-box"><canvas role="img" class="sp-1b"></canvas></div>
        <div class="rm-lg sp-1b-lg" role="group" aria-label="Bật/tắt đường"></div>
      </div>
    </div>
    <div class="sp-row2">
      <div class="chart-title">Diễn biến tiềm năng phát điện mặt trời theo nhà máy</div>
      <div class="chart-sub sp-2-sub"></div>
      <div class="sp-sort">${btnGroup('sp-f-hper', [['week', 'Theo tuần'], ['month', 'Theo tháng']], heatPer, 'Đơn vị cột')}${btnGroup('sp-f-hvar', [['ghi', 'Bức xạ bất thường'], ['yield', 'Tiềm năng phát điện bất thường']], heatVar, 'Chỉ tiêu heatmap')}</div>
      <div class="sp-heat"><div class="sp-hg" role="grid" aria-label="Heatmap độ lệch so với lịch sử theo nhà máy"></div></div>
      <div class="sp-scale sp-2-scale"></div>
    </div>
    <div class="sp-row3">
      <div class="sp-fc">
        <div class="rm-col">
          <div class="chart-title">Triển vọng suất phát điện theo nhà máy</div>
          <div class="chart-sub sp-3a-sub"></div>
          <div class="sp-sort">${btnGroup('sp-f-fh', [['7', '7 ngày tới'], ['14', '14 ngày tới']], fcH, 'Horizon dự báo')}${btnGroup('sp-f-fs', [['abs', 'Theo kWh/kWp'], ['anom', 'Theo lệch lịch sử']], fcSort, 'Sắp xếp')}</div>
          <div class="rm-list sp-list sp-3a" role="list"></div>
          <div class="sp-note sp-3a-src"></div>
        </div>
        <div class="rm-col">
          <div class="chart-title sp-3b-title"></div>
          <div class="chart-sub sp-3b-sub"></div>
          <div class="rm-kpis sp-3b-kpis"></div>
          <div class="sp-sort"><span class="sp-bar-l">Chỉ tiêu</span><span class="sp-dm"></span></div>
          <div class="rm-hist-box"><canvas role="img" class="sp-3b"></canvas></div>
          <div class="rm-lg sp-3b-lg"></div>
          <div class="sp-note sp-3b-src"></div>
        </div>
      </div>
    </div>
    <div class="sp-row4" hidden>
      <div class="chart-title sp-4-title">Ảnh hưởng của nhiệt độ</div>
      <div class="chart-sub sp-4-sub"></div>
      <div class="rm-kpis sp-4-kpis"></div>
      <div class="rm-hist-box sp-4-box"><canvas role="img" class="sp-4"></canvas></div>
      <div class="rm-lg sp-4-lg"></div>
      <div class="sp-note">Hiệu ứng nhiệt độ là ước lượng của mô hình (hệ số nhiệt của tấm pin × nhiệt độ môi trường), không phải tổn thất vận hành hay sản lượng bị mất thực tế.</div>
    </div>
    <div class="sp-foot sp-note sp-asof"></div>
    <details class="rm-method"><summary>Dữ liệu &amp; phương pháp</summary><div class="sp-method"></div></details>`;
  const $ = s => host.querySelector(s);

  /* ---- thực thể (nhà máy hoặc doanh nghiệp) ---- */
  function ents() {
    if (mode === 'plant') return Object.entries(PL).map(([id, p]) => ({id, name: shortName(p.name_vi || p.name || prettyId(id)), tk: p.ticker || null, region: p.region || 'Khác', o: p, lv: p.level || null}));
    return Object.entries(CO).map(([tk, c]) => { const v = c.views?.[view] || null; return {id: tk, name: tk, tk: null, region: 'Doanh nghiệp', o: v, lv: v?.level || null, cov: c.covered_pct, co: c}; });
  }
  const inRegion = e => mode === 'company' || region === 'all' || e.region === region;
  const M = e => e?.o?.metrics?.[win]?.[bench] || null;
  const isC = e => e?.lv === 'C';
  const av = (e, m) => m ? (metric === 'ghi' ? m.ghi_anomaly_pct : m.anomaly_pct) : null;
  const byId = id => ents().find(e => e.id === id) || null;
  const lvChip = e => e.lv ? `<em class="sp-lv sp-lv-${esc(e.lv)}" title="${esc(LVD[e.lv] || '')}">${esc(e.lv)}</em>` : '';
  const covChip = e => e.cov != null ? `<em class="sp-cov" title="Tỷ lệ công suất của doanh nghiệp đã có dữ liệu mô hình">phủ ${nf(e.cov, 0)}%</em>` : '';
  const chip = prov => prov ? '<em class="sp-chip prov" title="Có ngày dùng dữ liệu sơ bộ (ERA5T/GFS phân tích) chưa được cố định">Sơ bộ</em>' : '';
  const nameCell = e => `<span class="rm-name"><span>${esc(e.name)}</span>${e.tk ? `<em>${esc(e.tk)}</em>` : ''}${mode === 'company' ? covChip(e) : lvChip(e)}</span>`;
  const idx = (m, c) => m && m.index != null ? `chỉ số tương đối ${nf(m.index, 0)} (lịch sử = 100)` : 'chỉ số tương đối N/A';

  /* ---- tooltip tự dựng (hover, focus, bàn phím) ---- */
  const tipEl = document.createElement('div'); tipEl.className = 'sp-tip'; tipEl.setAttribute('role', 'tooltip'); tipEl.hidden = true; document.body.appendChild(tipEl);
  const tipShow = (t, x, y) => {
    const lines = t.dataset.tip.split('\n'); tipEl.innerHTML = lines.map((l, i) => i ? `<div>${esc(l)}</div>` : `<b>${esc(l)}</b>`).join('');
    tipEl.hidden = false; const r = tipEl.getBoundingClientRect(); let px = x + 14, py = y + 14;
    if (px + r.width > innerWidth - 8) px = Math.max(8, x - r.width - 14); if (py + r.height > innerHeight - 8) py = Math.max(8, y - r.height - 14);
    tipEl.style.left = px + 'px'; tipEl.style.top = py + 'px';
  };
  const tipHide = () => { tipEl.hidden = true; };
  host.addEventListener('mouseover', e => { const t = e.target.closest('[data-tip]'); if (t) tipShow(t, e.clientX, e.clientY); });
  host.addEventListener('mousemove', e => { const t = e.target.closest('[data-tip]'); if (t) tipShow(t, e.clientX, e.clientY); else tipHide(); });
  host.addEventListener('mouseleave', tipHide);
  host.addEventListener('focusin', e => { const t = e.target.closest('[data-tip]'); if (t) { const r = t.getBoundingClientRect(); tipShow(t, r.left + r.width / 2, r.top); } });
  host.addEventListener('focusout', tipHide);
  host.addEventListener('keydown', e => { if (e.key === 'Escape') tipHide(); });
  addEventListener('scroll', tipHide, {passive: true});

  const bind = (cls, fn) => $('.' + cls).querySelectorAll('button').forEach(b => b.addEventListener('click', () => { $('.' + cls).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); fn(b.dataset.v); }));
  const pick = id => { const e = byId(id); if (!e || !M(e)) return; sel = id; renderAll(); };
  const selE = () => byId(sel);
  const rowClicks = root => root.querySelectorAll('[data-id]').forEach(r => { r.addEventListener('click', () => pick(r.dataset.id)); r.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(r.dataset.id); } }); });
  const asofOf = e => e?.o?.asof || META.asof_actual;
  const kpiHtml = list => list.map(([k, v, prov]) => `<div class="rm-kpi"><small>${esc(k)}</small><b>${esc(v)}${chip(prov)}</b></div>`).join('');

  /* ---- 1A ---- */
  function row1A() {
    const all = ents().filter(inRegion), ok = all.filter(e => fin(av(e, M(e)))), na = all.filter(e => !ok.includes(e));
    if (!ok.some(e => e.id === sel)) sel = ok.length ? ok[0].id : null;
    const sorted = [...ok].sort((a, b) => av(a, M(a)) - av(b, M(b)));
    const vals = ok.map(e => Math.abs(av(e, M(e))));
    const hi = Math.max(20, Math.min(100, Math.ceil(Math.max(0, ...vals) / 10) * 10));
    const X = v => 50 + Math.max(-hi, Math.min(hi, v)) / hi * 50;
    const what = metric === 'ghi' ? 'bức xạ (GHI)' : 'tiềm năng phát điện';
    $('.sp-1a-title').textContent = `Độ lệch ${what} so với lịch sử cùng kỳ`;
    $('.sp-1a-sub').textContent = `Lệch so với trung bình ${BN[bench]} cùng kỳ · cộng dồn ${win} ngày kết thúc ${dmy(asofOf(selE()) || META.asof_actual)} · % (thanh trái: thấp hơn lịch sử, phải: cao hơn) · * có ngày sơ bộ${mode === 'company' ? ' · "phủ" = phần công suất có dữ liệu' : ' · A/B/C = mức tin cậy mô hình'}`;
    const one = e => {
      const m = M(e), nm = nameCell(e);
      if (!ok.includes(e)) return `<div class="sp-row na sp-row2c" role="listitem">${nm}<span class="sp-na">chưa có dữ liệu</span></div>`;
      const p = av(e, m), prov = (e.o.provisional_days || 0) > 0, c = isC(e);
      const tip = [`${e.name}${e.tk ? ' (' + e.tk + ')' : ''} · ${win} ngày kết thúc ${dmy(asofOf(e))}`,
        `Bức xạ tích lũy: ${nf(m.ghi_kwh_m2, 1)} kWh/m²`,
        `Bức xạ so lịch sử ${BN[bench]}: ${nf(m.ghi_hist_kwh_m2, 1)} kWh/m² (${sg(m.ghi_anomaly_pct, 1, '%')})`,
        `Nhiệt độ môi trường: ${nf(m.temp_c, 1)} °C`,
        c ? `Tiềm năng phát điện: ${idx(m)}; không có suất phát điện tuyệt đối` : `Suất phát điện tiềm năng: ${nf(m.yield_kwh_kwp, 1)} kWh/kWp (lịch sử ${nf(m.yield_hist_kwh_kwp, 1)})`,
        `Độ lệch tiềm năng phát điện: ${sg(m.anomaly_pct, 1, '%')}${m.percentile != null ? ' · percentile ' + nf(m.percentile, 0) : ''}`,
        mode === 'plant' ? `Độ tin cậy mô hình: ${LVD[e.lv] || 'N/A'}` : `Phủ công suất: ${nf(e.cov, 0)}%`,
        prov ? `Gồm ${e.o.provisional_days} ngày sơ bộ` : ''].filter(Boolean).join('\n');
      const bar = `<i class="sp-b ${p < 0 ? 'sp-bar-neg' : 'sp-bar-pos'}" style="left:${X(Math.min(0, p))}%;width:${Math.abs(X(p) - 50)}%"></i>`;
      return `<div class="sp-row${e.id === sel ? ' on' : ''}" role="option" tabindex="0" aria-selected="${e.id === sel}" data-id="${esc(e.id)}" data-tip="${esc(tip)}" aria-label="${esc(tip.replace(/\n/g, '. '))}">${nm}<span class="rm-track"><b class="rm-z" style="left:50%"></b>${bar}</span><span class="rm-val">${esc(sg(p, 0, '%'))}${prov ? '*' : ''}</span></div>`;
    };
    const L = $('.sp-1a'), t = L.scrollTop;
    L.innerHTML = [...sorted, ...na].map(one).join('') || '<div class="rm-empty">N/A</div>';
    L.scrollTop = t; rowClicks(L);
  }

  /* ---- 1B ---- */
  let c1 = null, on1 = {}, p1 = 1, h1 = null, first1 = true;
  const tipBase = {backgroundColor: '#1B2150', titleFont: {family: 'Inter', weight: '700', size: 12}, bodyFont: {family: 'Inter', size: 12}, padding: 10, boxWidth: 10, boxHeight: 2};
  const axis = {font: {family: 'Inter', size: 11}, color: '#7a8399'};
  const SEAS = {ghi: ['daily_ghi', 'Bức xạ tích lũy', 'kWh/m²', 1], yield: ['daily_yield', 'Suất phát điện', 'kWh/kWp', 1], cf: ['daily_cf', 'Hệ số công suất', '%', 1]};
  // Chuỗi mùa vụ backend là giá trị theo ngày (366 phần tử): tích lũy trượt `win` ngày = TB các ngày có số × win (cf: trung bình). Ngày chưa có số thì để trống.
  const roll = (arr, w, avgOnly) => !arr ? null : arr.map((v, i) => { if (!fin(v)) return null; let s = 0, n = 0; for (let k = Math.max(0, i - w + 1); k <= i; k++) if (fin(arr[k])) { s += arr[k]; n++; } return n >= Math.min(w, 3) ? (s / n) * (avgOnly ? 1 : w) : null; });
  const seasOK = (e, k) => !!e?.o?.seasonal?.[SEAS[k][0]] && (k === 'ghi' || !isC(e));
  function seasButtons(e) {
    if (!seasOK(e, seas)) seas = 'ghi';
    const items = Object.keys(SEAS).filter(k => k === 'ghi' || k === 'yield' || (k === 'cf' && !isC(e) && e?.o?.seasonal?.daily_cf));
    $('.sp-seas').innerHTML = `<div class="rm-filter sp-f-seas" role="group" aria-label="Chỉ tiêu biểu đồ mùa vụ">${items.map(k => `<button type="button" data-v="${k}" aria-pressed="${k === seas}"${seasOK(e, k) ? '' : ' disabled title="Không có cho mức C hoặc chưa có dữ liệu"'}>${esc(SEAS[k][1] + ' (' + SEAS[k][2] + ')')}</button>`).join('')}</div>`;
    $('.sp-f-seas').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { seas = b.dataset.v; row1B(); }));
  }
  function row1B() {
    const e = selE(), m = M(e), root = $('.sp-1b');
    if (!e || !m) { if (c1) { c1.destroy(); c1 = null; } $('.sp-1b-title').textContent = 'Diễn biến theo mùa vụ'; $('.sp-1b-sub').textContent = 'Chưa chọn được nhà máy có dữ liệu.'; $('.sp-1b-kpis').innerHTML = ''; $('.sp-1b-lg').innerHTML = ''; $('.sp-seas').innerHTML = ''; return; }
    seasButtons(e);
    if (!window.Chart) return;
    const sc = e.o.seasonal || {}, key = SEAS[seas][0], S = sc[key], unit = SEAS[seas][2], avgOnly = seas === 'cf';
    const prov = (e.o.provisional_days || 0) > 0, asof = asofOf(e), Y = asof ? +asof.slice(0, 4) : new Date().getFullYear();
    const w = +win, labels = Array.from({length: 366}, (_, i) => addD('2000-01-01', i));
    $('.sp-1b-title').textContent = `Diễn biến ${SEAS[seas][1].toLowerCase()}${seas === 'ghi' ? '' : seas === 'cf' ? ' trung bình' : ' tích lũy'} ${win} ngày · ${e.name}`;
    $('.sp-1b-sub').textContent = `${unit}, ${avgOnly ? 'trung bình' : 'cộng dồn'} trượt ${win} ngày · ${Y} so với ${Y - 1}, trung bình và dải thấp nhất – cao nhất ${BN[bench]} (cùng ngày–tháng) · hậu kiểm ERA5/NASA POWER, không gồm dự báo`;
    const c = isC(e);
    $('.sp-1b-kpis').innerHTML = kpiHtml([
      [`Bức xạ tích lũy ${win} ngày đến ${asof ? dm(asof) : '—'}`, fin(m.ghi_kwh_m2) ? nf(m.ghi_kwh_m2, 1) + ' kWh/m²' : 'N/A', prov],
      ['Bức xạ so lịch sử ' + BN[bench], fin(m.ghi_anomaly_pct) ? `${sg(m.ghi_anomaly_pct, 1, '%')} (lịch sử ${nf(m.ghi_hist_kwh_m2, 1)})` : 'N/A'],
      [c ? 'Tiềm năng phát điện (chỉ số tương đối)' : 'Suất phát điện so lịch sử', c ? (fin(m.index) ? `${nf(m.index, 0)} · ${sg(m.anomaly_pct, 1, '%')}` : 'N/A') : (fin(m.anomaly_pct) ? `${sg(m.anomaly_pct, 1, '%')} (${nf(m.yield_kwh_kwp, 1)} kWh/kWp)` : 'N/A')]]);
    const cur = roll(S?.cur ? S.cur : null, w, avgOnly), prev = roll(S?.prev, w, avgOnly), mean = roll(S?.['mean' + bench], w, avgOnly), mn = roll(S?.['min' + bench], w, avgOnly), mx = roll(S?.['max' + bench], w, avgOnly);
    const DS = [{key: 'max', label: 'Cao nhất ' + BN[bench], data: mx || [], borderColor: 'transparent', backgroundColor: C.band + '30', pointRadius: 0, fill: '+1', order: 4},
      {key: 'min', label: 'Thấp nhất ' + BN[bench], data: mn || [], borderColor: 'transparent', backgroundColor: 'transparent', pointRadius: 0, fill: false, order: 4},
      {key: 'avg', label: 'TB ' + BN[bench], data: mean || [], borderColor: C.avg, borderWidth: 2, borderDash: [6, 4], pointRadius: 0, fill: false, order: 3},
      {key: 'prev', label: String(Y - 1), data: prev || [], borderColor: C.prev, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, fill: false, order: 2},
      {key: 'cur', label: String(Y), data: cur || [], borderColor: C.cur, borderWidth: 3, pointRadius: 0, pointHoverRadius: 5, fill: false, order: 1}];
    DS.forEach(d => { d.tension = 0; d.spanGaps = false; d.hidden = on1[d.key === 'min' ? 'max' : d.key] === false; });
    const plug = {id: 'spHist', beforeDatasetsDraw(ch) { const {ctx, chartArea: a} = ch; if (h1 != null) { const x = ch.scales.x.getPixelForValue(h1); ctx.save(); ctx.strokeStyle = '#c9cfdd'; ctx.beginPath(); ctx.moveTo(x, a.top); ctx.lineTo(x, a.bottom); ctx.stroke(); ctx.restore(); }
      ctx.save(); ctx.beginPath(); ctx.rect(a.left - 6, a.top - 10, (a.width + 12) * p1, a.height + 20); ctx.clip(); }, afterDatasetsDraw(ch) { ch.ctx.restore(); }};
    if (c1) c1.destroy();
    root.setAttribute('aria-label', `${SEAS[seas][1]} ${win} ngày của ${e.name}: ${Y}, ${Y - 1}, trung bình và dải ${BN[bench]}`);
    const dec = seas === 'cf' ? 1 : 0;
    c1 = new Chart(root, {type: 'line', plugins: [plug], data: {labels, datasets: DS},
      options: {responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {top: 4, right: 6}}, interaction: {mode: 'index', intersect: false},
        onHover: (ev, els) => { const i = els.length ? els[0].index : null; if (i !== h1) { h1 = i; c1.draw(); } },
        scales: {x: {grid: {display: false}, ticks: {...axis, autoSkip: false, maxRotation: 0, callback(v) { const d = this.getLabelForValue(v); return d.slice(8) === '01' ? 'T' + +d.slice(5, 7) : ''; }}},
          y: {ticks: {...axis, callback: v => nf(v, dec)}, grid: {color: '#eceff5'}, border: {display: false}, title: {display: true, text: unit, color: '#7a8399', font: {family: 'Inter', size: 11}}}},
        plugins: {legend: {display: false}, tooltip: {...tipBase, filter: it => it.raw != null && it.dataset.key !== 'min' && it.dataset.key !== 'max', itemSort: (a, b) => a.dataset.order - b.dataset.order,
          callbacks: {title: it => dm(labels[it[0].dataIndex]), label: it => `${it.dataset.label}: ${nf(it.raw, dec)} ${unit}`, afterBody: it => { const i = it[0].dataIndex; return mn && mn[i] != null && on1.max !== false ? [`Dải ${BN[bench]}: ${nf(mn[i], dec)} – ${nf(mx[i], dec)} ${unit}`] : []; },
            labelColor: it => ({borderColor: it.dataset.borderColor, backgroundColor: it.dataset.borderColor})}}}}});
    root.onmouseleave = () => { h1 = null; c1.draw(); };
    const items = [['cur', String(Y), C.cur, 3, ''], ['prev', String(Y - 1), C.prev, 2, ''], ['avg', 'TB ' + BN[bench], C.avg, 2, '6 4'], ['max', `Dải thấp nhất – cao nhất ${BN[bench]}`, C.band, 0, '']];
    const lg = $('.sp-1b-lg');
    lg.innerHTML = items.map(([k, t, col, wd, d]) => `<button type="button" data-k="${k}" aria-pressed="${on1[k] !== false}">${wd ? `<svg width="24" height="8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4" stroke="${col}" stroke-width="${wd}" stroke-dasharray="${d}"/></svg>` : `<i style="background:${col}50"></i>`}${esc(t)}</button>`).join('');
    lg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const k = b.dataset.k, v = on1[k] === false; on1[k] = v; b.setAttribute('aria-pressed', String(v)); c1.data.datasets.forEach(d => { if (d.key === k || (k === 'max' && d.key === 'min')) d.hidden = !v; }); c1.update('none'); }));
    if (!reduce && first1) { first1 = false; p1 = 0; const t0 = performance.now(); const step = now => { p1 = Math.min(1, (now - t0) / 800); c1.draw(); if (p1 < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  }

  /* ---- Hàng 2: heatmap ---- */
  const HEAT = [[-50, '#B4652B', 'Dưới −50%'], [-20, '#E3B58C', '−50% đến −20%'], [20, '#E9ECF3', '−20% đến +20%'], [50, '#9ACFCB', '+20% đến +50%'], [1e9, '#23898A', 'Trên +50%']];
  const heatColor = v => fin(v) ? HEAT.find(([t]) => v < t)[1] : null;
  const cellsOf = e => { const o = e?.o; return (heatPer === 'week' ? (o?.week26?.[bench] || []).slice(-26) : (o?.month12?.[bench] || [])); };
  const cellLabel = c => heatPer === 'week' ? c.week_start : null;
  const monthNum = v => { const s = String(v); return +(s.length > 2 ? s.slice(5, 7) : s); };
  function row2() {
    const list = ents().filter(inRegion), ref = list.map(cellsOf).find(a => a.length) || [];
    const what = heatVar === 'ghi' ? 'Bức xạ (GHI)' : 'Tiềm năng phát điện';
    $('.sp-2-sub').textContent = `${what} ${heatPer === 'week' ? 'mỗi tuần (cột ghi ngày đầu tuần), 26 tuần gần nhất' : '12 tháng gần nhất'} so với trung bình ${BN[bench]} cùng kỳ · % lệch · nhà máy nhóm theo vùng · ô viền trắng = tuần/tháng có dữ liệu sơ bộ`;
    const g = $('.sp-hg'); g.style.setProperty('--n', Math.max(1, ref.length));
    let html = `<div></div>${ref.map((c, i) => `<div class="sp-hh">${heatPer === 'week' ? (i % 4 === 3 || i === ref.length - 1 ? dm(c.week_start) : '') : 'T' + monthNum(c.month)}</div>`).join('')}`;
    const groups = mode === 'company' ? ['Doanh nghiệp'] : (region === 'all' ? REGIONS.concat(['Khác']) : [region]);
    groups.forEach(rg => {
      const rows = list.filter(e => e.region === rg).sort((a, b) => a.name.localeCompare(b.name, 'vi')); if (!rows.length) return;
      html += `<div class="sp-hg-reg">${esc(rg)}</div>`;
      rows.forEach(e => {
        const cells = cellsOf(e), ok = cells.length > 0;
        html += `<div class="sp-hn${e.id === sel ? ' on' : ''}${ok ? '' : ' na'}" ${ok ? `data-id="${esc(e.id)}" role="button" tabindex="0"` : ''} title="${esc(e.name)}${ok ? '' : ': chưa có dữ liệu'}"><span>${esc(e.name)}</span>${e.tk ? `<em>${esc(e.tk)}</em>` : ''}${mode === 'company' ? covChip(e) : ''}</div>`;
        ref.forEach((rc, i) => {
          const c = cells[i], v = c ? (heatVar === 'ghi' ? c.ghi_anomaly_pct : c.anomaly_pct) : null, col = heatColor(v);
          const per = heatPer === 'week' ? `tuần từ ${dmy(rc.week_start)}` : `tháng ${monthNum(rc.month)}`;
          const tip = !c || v == null ? `${e.name} · ${per}\nChưa có dữ liệu` : `${e.name} · ${per}\n${what}: ${sg(v, 1, '%')} so với trung bình ${BN[bench]}\n${isC(e) && heatVar === 'yield' ? 'Mức C: chỉ số tương đối, không phải sản lượng' : ''}${c.provisional ? '\nSơ bộ: có ngày chưa được cố định' : ''}`.replace(/\n+$/, '').replace(/\n\n/g, '\n');
          html += `<div class="sp-hc${col ? '' : ' na'}${e.id === sel ? ' sel' : ''}${c?.provisional ? ' prov' : ''}" ${col ? `style="background:${col}"` : ''} data-tip="${esc(tip)}"></div>`;
        });
      });
    });
    g.innerHTML = ref.length ? html : '<div class="sp-hg-none" style="grid-column:1/-1">Chưa có dữ liệu cho heatmap.</div>';
    g.querySelectorAll('.sp-hn[data-id]').forEach(x => { x.addEventListener('click', () => pick(x.dataset.id)); x.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(x.dataset.id); } }); });
    $('.sp-2-scale').innerHTML = HEAT.map(([, c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('') + '<span><i style="background:repeating-linear-gradient(135deg,#dfe3ed 0 3px,#eef0f6 3px 6px)"></i>Chưa có dữ liệu</span><span><i class="sp-prov-i"></i>Sơ bộ (chưa cố định)</span>';
  }

  /* ---- Hàng 3 ---- */
  const FC = e => e?.o?.forecast || null;
  const fcH_ = (e, h) => FC(e)?.['h' + h] || null;
  const anyFc = () => ents().some(e => FC(e)?.days?.length);
  function row3a() {
    const fcAny = anyFc();
    $('.sp-3a-sub').textContent = `Suất phát điện tiềm năng dự báo ${fcH} ngày tới (thanh) và trung bình lịch sử ${BN[bench]} cùng kỳ (vạch) · kWh/kWp · dự báo mô hình, chưa xảy ra · chỉ nhà máy mức A/B; mức C không có suất phát điện tuyệt đối`;
    $('.sp-3a-src').innerHTML = fcAny ? `Dự báo: NOAA GFS${FC(selE())?.run_utc || META.forecast_run_utc ? ' · chạy ' + esc(String(FC(selE())?.run_utc || META.forecast_run_utc).replace('T', ' ').slice(0, 16)) + ' UTC' : ''}. Dự báo mô hình, khác nguồn với dữ liệu hậu kiểm; ${srcLine.replace('Nguồn: ', 'nguồn: ')}` : 'Chưa có dữ liệu dự báo (NOAA GFS chưa được nạp). Không điền số thay thế.';
    const L = $('.sp-3a');
    if (!fcAny) { L.innerHTML = '<div class="sp-fcnote">Chưa có dữ liệu dự báo suất phát điện theo nhà máy. Khi chuỗi dự báo được nạp, biểu đồ này hiển thị suất phát điện dự báo và mốc lịch sử cùng kỳ.</div>'; return; }
    const all = ents().filter(inRegion).map(e => ({e, f: fcH_(e, fcH)}));
    const okF = x => x.f && fin(x.f.yield) && !isC(x.e);
    const ok = all.filter(okF).sort((a, b) => fcSort === 'abs' ? b.f.yield - a.f.yield : (b.f.anomaly_pct ?? -1e9) - (a.f.anomaly_pct ?? -1e9));
    const rel = all.filter(x => !okF(x) && x.f && fin(x.f.anomaly_pct) && isC(x.e)), na = all.filter(x => !okF(x) && !rel.includes(x));
    const mx = Math.max(1, ...ok.flatMap(x => [x.f.yield, x.f.yield_hist ?? 0])), X = v => v / mx * 100;
    const row = ({e, f}) => {
      const nm = nameCell(e);
      if (okF({e, f})) { const tip = `${e.name}${e.tk ? ' (' + e.tk + ')' : ''} · dự báo ${fcH} ngày\nSuất phát điện dự báo: ${nf(f.yield, 1)} kWh/kWp\nLịch sử cùng kỳ: ${nf(f.yield_hist, 1)} kWh/kWp\nLệch: ${sg(f.anomaly_pct, 1, '%')}\nDự báo mô hình, chưa xảy ra`;
        return `<div class="sp-row${e.id === sel ? ' on' : ''}" role="listitem" tabindex="0" data-id="${esc(e.id)}" data-tip="${esc(tip)}" aria-label="${esc(tip.replace(/\n/g, '. '))}">${nm}<span class="rm-track"><i class="sp-fbar" style="width:${X(f.yield)}%"></i>${fin(f.yield_hist) ? `<b class="sp-ref" style="left:${X(f.yield_hist)}%"></b>` : ''}</span><span class="rm-val">${nf(f.yield, 1)}${fin(f.anomaly_pct) ? `<br><small class="${f.anomaly_pct < 0 ? 'neg' : 'pos'}">${sg(f.anomaly_pct, 0, '%')}</small>` : ''}</span></div>`; }
      if (rel.some(x => x.e === e)) return `<div class="sp-row na sp-row2c" role="listitem" data-tip="${esc(`${e.name} · mức C\nChỉ có độ lệch tương đối so với lịch sử: ${sg(f.anomaly_pct, 1, '%')}\nKhông có suất phát điện tuyệt đối`)}">${nm}<span class="sp-na">chỉ số tương đối ${sg(f.anomaly_pct, 0, '%')}</span></div>`;
      return `<div class="sp-row na sp-row2c" role="listitem">${nm}<span class="sp-na">chưa có dự báo</span></div>`;
    };
    L.innerHTML = [...ok, ...rel, ...na].map(row).join('') || '<div class="rm-empty">N/A</div>'; rowClicks(L);
  }
  let c3 = null;
  const ensV = (e, i, mk) => { const en = FC(e)?.ensemble; if (!en) return null; const a = en.days?.[i]; const p = k => a?.[(mk === 'ghi' ? 'ghi_' : '') + k] ?? en[(mk === 'ghi' ? 'ghi_' : '') + k]?.[i] ?? null; const lo = p('p10') ?? p('lo'), hi = p('p90') ?? p('hi'); return fin(lo) && fin(hi) ? [lo, hi] : null; };
  function dayButtons(e) {
    if (isC(e) && dayM !== 'ghi') dayM = 'ghi';
    $('.sp-dm').innerHTML = `<div class="rm-filter sp-f-dm" role="group" aria-label="Chỉ tiêu biểu đồ ngày">${[['ghi', 'Bức xạ (kWh/m²)'], ['yield', 'Suất phát điện (kWh/kWp)']].map(([k, t]) => `<button type="button" data-v="${k}" aria-pressed="${k === dayM}"${k === 'yield' && isC(e) ? ' disabled title="Mức C: không có suất phát điện tuyệt đối"' : ''}>${esc(t)}</button>`).join('')}</div>`;
    $('.sp-f-dm').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { dayM = b.dataset.v; row3b(); }));
  }
  function row3b() {
    const e = selE(), root = $('.sp-3b');
    if (!e || !M(e)) { if (c3) { c3.destroy(); c3 = null; } $('.sp-3b-title').textContent = 'Diễn biến theo ngày'; $('.sp-3b-sub').textContent = 'Chưa chọn được nhà máy có dữ liệu.'; $('.sp-3b-kpis').innerHTML = ''; $('.sp-dm').innerHTML = ''; $('.sp-3b-lg').innerHTML = ''; $('.sp-3b-src').textContent = ''; return; }
    dayButtons(e);
    if (!window.Chart) return;
    const act = e.o.daily14 || [], fd = (FC(e)?.days || []).slice(0, 14), c = isC(e), k = dayM, mk = 'mean' + bench;
    const unit = k === 'ghi' ? 'kWh/m²' : 'kWh/kWp', sc = e.o.seasonal?.[k === 'ghi' ? 'daily_ghi' : 'daily_yield'], ben = sc?.[mk];
    const last = act.length ? act[act.length - 1].date : (e.o.asof || META.asof_actual);
    const fl = last ? Array.from({length: 14}, (_, i) => addD(last, i + 1)) : [];
    const labels = [...act.map(d => d.date), ...fl], nA = act.length;
    const A = [...act.map(d => d[k]), ...fl.map(() => null)];
    const fv = i => { const d = fd.find(x => x.date === fl[i]) || fd[i]; return d ? d[k] : null; };
    const F = [...act.map(() => null), ...fl.map((_, i) => fv(i) ?? null)];
    const bn = labels.map((d, i) => { const s = ben?.[doy(d)]; if (fin(s)) return s; if (i >= nA) { const f = fd.find(x => x.date === d) || fd[i - nA]; const h = f?.[k === 'ghi' ? 'ghi_hist' : 'yield_hist']; return fin(h) ? h : null; } return null; });
    const ens = k === 'yield' || k === 'ghi' ? fl.map((_, i) => ensV(e, i, k)) : [];
    const hasEns = ens.some(Boolean), lo = [...act.map(() => null), ...ens.map(x => x ? x[0] : null)], hi = [...act.map(() => null), ...ens.map(x => x ? x[1] : null)];
    const a7 = act.slice(-7), sum7 = (arr, key) => arr.length === 7 && arr.every(d => fin(d[key])) ? arr.reduce((s, d) => s + d[key], 0) : null;
    const prov7 = a7.some(d => d.kind === 'provisional'), h7 = fcH_(e, 7), h14 = fcH_(e, 14);
    const fSum = (n, key) => { const d = fd.slice(0, n); return d.length === n && d.every(x => fin(x[key])) ? d.reduce((s, x) => s + x[key], 0) : null; };
    $('.sp-3b-title').textContent = `${k === 'ghi' ? 'Bức xạ' : 'Suất phát điện tiềm năng'} theo ngày · ${e.name}`;
    $('.sp-3b-sub').textContent = `${unit}/ngày · ${nA} ngày gần nhất (hậu kiểm, đến ${nA ? dmy(last) : '—'}) và 14 ngày dự báo · đường nét đứt: trung bình ${BN[bench]} cùng ngày${hasEns ? ' · dải: độ bất định của tập dự báo' : ''}`;
    $('.sp-3b-kpis').innerHTML = kpiHtml(c ? [
      ['Bức xạ 7 ngày gần nhất', fin(sum7(a7, 'ghi')) ? nf(sum7(a7, 'ghi'), 1) + ' kWh/m²' : 'N/A', prov7], ['Bức xạ dự báo 7 ngày tới', fin(fSum(7, 'ghi')) ? nf(fSum(7, 'ghi'), 1) + ' kWh/m²' : 'N/A'],
      ['Bức xạ dự báo 14 ngày tới', fin(fSum(14, 'ghi')) ? nf(fSum(14, 'ghi'), 1) + ' kWh/m²' : 'N/A'], ['Dự báo 14 ngày so lịch sử (chỉ số tương đối)', h14 && fin(h14.anomaly_pct) ? sg(h14.anomaly_pct, 1, '%') : 'N/A']] : [
      ['Suất phát điện 7 ngày gần nhất', fin(sum7(a7, 'yield')) ? nf(sum7(a7, 'yield'), 1) + ' kWh/kWp' : 'N/A', prov7], ['Dự báo 7 ngày tới', h7 && fin(h7.yield) ? nf(h7.yield, 1) + ' kWh/kWp' : 'N/A'],
      ['Dự báo 14 ngày tới', h14 && fin(h14.yield) ? nf(h14.yield, 1) + ' kWh/kWp' : 'N/A'], ['Dự báo 14 ngày so lịch sử', h14 && fin(h14.anomaly_pct) ? `${sg(h14.anomaly_pct, 1, '%')}${fin(h14.yield_hist) ? ' (lịch sử ' + nf(h14.yield_hist, 1) + ')' : ''}` : 'N/A']]);
    $('.sp-3b-src').innerHTML = fd.length ? `Hậu kiểm: ERA5/NASA POWER. Dự báo: NOAA GFS${FC(e)?.run_utc ? ' · chạy ' + esc(String(FC(e).run_utc).replace('T', ' ').slice(0, 16)) + ' UTC' : ''} (khác nguồn với hậu kiểm).` : 'Hậu kiểm: ERA5/NASA POWER. Chưa có dữ liệu dự báo.';
    const plug = {id: 'spFc', beforeDatasetsDraw(ch) { const {ctx, chartArea: a, scales: {x}} = ch; if (nA >= labels.length || !nA) return; const x0 = (x.getPixelForValue(nA - 1) + x.getPixelForValue(nA)) / 2;
        ctx.save(); ctx.fillStyle = 'rgba(146,154,197,.10)'; ctx.fillRect(x0, a.top, a.right - x0, a.bottom - a.top); ctx.strokeStyle = '#8a92a6'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, a.top); ctx.lineTo(x0, a.bottom); ctx.stroke();
        ctx.font = '600 11px Inter, system-ui, sans-serif'; ctx.fillStyle = '#6b7389'; ctx.textAlign = 'left'; ctx.fillText('Dự báo →', x0 + 6, a.top + 12); ctx.textAlign = 'right'; ctx.fillText('← Hậu kiểm', x0 - 6, a.top + 12);
        if (!fd.length) { ctx.textAlign = 'center'; ctx.fillText('Chưa có dữ liệu dự báo', (x0 + a.right) / 2, (a.top + a.bottom) / 2); } ctx.restore(); }};
    if (c3) c3.destroy();
    root.setAttribute('aria-label', `${k === 'ghi' ? 'Bức xạ' : 'Suất phát điện'} theo ngày của ${e.name}: ${nA} ngày hậu kiểm và 14 ngày dự báo`);
    const ds = [{type: 'bar', label: 'Hậu kiểm', data: A, backgroundColor: act.map(d => d.kind === 'provisional' ? C.cur + '99' : C.cur), borderRadius: 2, order: 3, key: 'act'},
      {type: 'bar', label: 'Dự báo', data: F, backgroundColor: C.fc, borderRadius: 2, order: 3, key: 'fc'},
      {type: 'line', label: 'TB lịch sử cùng ngày', data: bn, borderColor: C.avg, borderWidth: 2, borderDash: [6, 4], pointRadius: 0, spanGaps: false, tension: 0, order: 1, key: 'mean'}];
    if (hasEns) ds.push({type: 'line', label: 'P90 dự báo', data: hi, borderColor: 'transparent', backgroundColor: C.fc + '55', pointRadius: 0, fill: '+1', order: 4, key: 'hi'}, {type: 'line', label: 'P10 dự báo', data: lo, borderColor: 'transparent', backgroundColor: 'transparent', pointRadius: 0, fill: false, order: 4, key: 'lo'});
    c3 = new Chart(root, {type: 'bar', plugins: [plug], data: {labels, datasets: ds},
      options: {responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {top: 6, right: 6}}, interaction: {mode: 'index', intersect: false},
        scales: {x: {grid: {display: false}, ticks: {...axis, maxRotation: 0, autoSkip: true, maxTicksLimit: 10, callback(v) { return dm(this.getLabelForValue(v)); }}}, y: {min: 0, ticks: {...axis, callback: v => nf(v, 1)}, grid: {color: '#eceff5'}, border: {display: false}, title: {display: true, text: unit + '/ngày', color: '#7a8399', font: {family: 'Inter', size: 11}}}},
        plugins: {legend: {display: false}, tooltip: {...tipBase, filter: it => it.raw != null && it.dataset.key !== 'hi' && it.dataset.key !== 'lo', callbacks: {title: it => { const i = it[0].dataIndex; return dmy(labels[i]) + (i >= nA ? ' · dự báo' : ' · hậu kiểm' + (act[i]?.kind === 'provisional' ? ' (sơ bộ)' : '')); }, label: it => `${it.dataset.label}: ${nf(it.raw, 2)} ${unit}`,
          afterBody: it => { const i = it[0].dataIndex - nA; return hasEns && i >= 0 && ens[i] ? [`Dải P10–P90: ${nf(ens[i][0], 2)} – ${nf(ens[i][1], 2)} ${unit}`] : []; }}}}}});
    $('.sp-3b-lg').innerHTML = [['Hậu kiểm (ERA5/NASA POWER)', C.cur, 'bar'], ['Dự báo (GFS)', C.fc, 'bar'], ['TB lịch sử cùng ngày', C.avg, 'line']].map(([t, col, kd]) => `<span class="rm-lg-ref">${kd === 'bar' ? `<i style="width:12px;height:10px;border-radius:2px;background:${col};display:inline-block"></i>` : `<svg width="24" height="8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4" stroke="${col}" stroke-width="2" stroke-dasharray="6 4"/></svg>`}${esc(t)}</span>`).join('') + '<span class="rm-lg-ref" style="border-style:solid">Cột nhạt = ngày sơ bộ</span>' + (hasEns ? `<span class="rm-lg-ref"><i style="width:14px;height:10px;background:${C.fc}55;display:inline-block"></i>Dải P10–P90 dự báo</span>` : '');
  }

  /* ---- Ảnh hưởng của nhiệt độ (chỉ khi nhà máy mức A có temp30) ---- */
  let c4 = null;
  function row4() {
    const e = selE(), t30 = mode === 'plant' && e?.lv === 'A' ? e.o.temp30 : (mode === 'company' && e?.o?.temp30) || null, box = $('.sp-row4');
    if (!e || !Array.isArray(t30) || !t30.length) { box.hidden = true; if (c4) { c4.destroy(); c4 = null; } return; }
    box.hidden = false; if (!window.Chart) return;
    const m = M(e), labels = t30.map(d => d.date), ref = t30.map(d => d.yield_ref_temp ?? null), adj = t30.map(d => d.yield_temp_adj ?? null);
    $('.sp-4-title').textContent = `Ảnh hưởng của nhiệt độ lên suất phát điện · ${e.name}`;
    $('.sp-4-sub').textContent = `kWh/kWp/ngày · 30 ngày gần nhất · so cùng bức xạ ở nhiệt độ tham chiếu 25 °C (đường tham chiếu) và ở nhiệt độ môi trường thực (đường điều chỉnh) · ước lượng mô hình, không phải tổn thất vận hành`;
    $('.sp-4-kpis').innerHTML = kpiHtml([[`Hiệu ứng nhiệt độ ${win} ngày (ước lượng)`, fin(m?.temp_effect_pct) ? sg(m.temp_effect_pct, 1, '%') : 'N/A'], ['Nhiệt độ môi trường TB', fin(m?.temp_c) ? nf(m.temp_c, 1) + ' °C' : 'N/A']]);
    if (c4) c4.destroy();
    const cv = $('.sp-4'); cv.setAttribute('aria-label', `Suất phát điện ${e.name} ở nhiệt độ tham chiếu so với đã điều chỉnh theo nhiệt độ, 30 ngày`);
    c4 = new Chart(cv, {type: 'line', data: {labels, datasets: [
      {label: 'Ở nhiệt độ tham chiếu', data: ref, borderColor: C.cur, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 4, tension: 0, fill: '+1', backgroundColor: C.dry + '33', order: 1},
      {label: 'Đã điều chỉnh theo nhiệt độ', data: adj, borderColor: C.dry, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 4, tension: 0, fill: false, order: 2}]},
      options: {responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {top: 4, right: 6}}, interaction: {mode: 'index', intersect: false},
        scales: {x: {grid: {display: false}, ticks: {...axis, maxRotation: 0, autoSkip: true, maxTicksLimit: 8, callback(v) { return dm(this.getLabelForValue(v)); }}}, y: {ticks: {...axis, callback: v => nf(v, 1)}, grid: {color: '#eceff5'}, border: {display: false}, title: {display: true, text: 'kWh/kWp/ngày', color: '#7a8399', font: {family: 'Inter', size: 11}}}},
        plugins: {legend: {display: false}, tooltip: {...tipBase, callbacks: {title: it => dmy(labels[it[0].dataIndex]), label: it => `${it.dataset.label}: ${nf(it.raw, 2)} kWh/kWp`, afterBody: it => { const i = it[0].dataIndex; return fin(ref[i]) && fin(adj[i]) ? [`Chênh ước lượng: ${sg(adj[i] - ref[i], 2, ' kWh/kWp')}`] : []; }}}}}});
    $('.sp-4-lg').innerHTML = [['Ở nhiệt độ tham chiếu', C.cur], ['Đã điều chỉnh theo nhiệt độ', C.dry]].map(([t, col]) => `<span class="rm-lg-ref"><svg width="24" height="8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4" stroke="${col}" stroke-width="2.5"/></svg>${esc(t)}</span>`).join('') + `<span class="rm-lg-ref"><i style="width:14px;height:10px;background:${C.dry}33;display:inline-block"></i>Chênh lệch do nhiệt độ (ước lượng)</span>`;
  }

  /* ---- chân trang, phương pháp ---- */
  function foot() {
    const fin_ = META.asof_final, act = META.asof_actual, cov = META.coverage;
    $('.sp-asof').innerHTML = `Dữ liệu hậu kiểm mới nhất: ${act ? dmy(act) : '—'}${fin_ && act && fin_ < act ? ` (đã cố định đến ${dmy(fin_)}, các ngày sau là sơ bộ)` : ''} · ${META.forecast_run_utc ? 'dự báo GFS chạy ' + esc(String(META.forecast_run_utc).replace('T', ' ').slice(0, 16)) + ' UTC' : 'dự báo: chưa có dữ liệu'}${META.generated_utc ? ' · tính lúc ' + esc(String(META.generated_utc).replace('T', ' ').slice(0, 16)) + ' UTC' : ''}${cov && fin(cov.pct) ? ` · phủ ${nf(cov.pct, 0)}% công suất theo dõi (${nf(cov.mwp_with_data, 0)}/${nf(cov.mwp_total, 0)} MWp)` : ''} · ${srcLine}`;
    const notes = (META.notes || []).map(n => `<li>${esc(n)}</li>`).join('');
    const rc = META.reference_config && META.reference_config.level_B_C, ra = META.reference_config && META.reference_config.level_A;
    const nv = v => String(v).replace('.', ',');
    const refTxt = rc ? ` Khi nhà máy thiếu thông số, mô hình dùng cấu hình tham chiếu: tấm cố định, nghiêng theo vĩ độ, hướng chính nam (${esc(nv(rc.azimuth_deg))}°), hệ số nhiệt ${esc(nv(rc.temp_coeff_pct_per_c))}%/°C, tổn thất hệ thống ${esc(nv(rc.system_loss_pct))}%, albedo (độ phản xạ mặt đất) ${esc(nv(rc.albedo))}, không tính cắt công suất AC. Đây là giả định chuẩn hóa, không phải thông số của nhà máy.` : '';
    $('.sp-method').innerHTML = `
      <p><b>Dữ liệu thời tiết lấy từ đâu?</b></p>
      <ul>
        <li><b>Lịch sử và hậu kiểm:</b> tái phân tích ${'<a href="https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels" target="_blank" rel="noopener">ECMWF ERA5</a>'}, hoặc ${'<a href="https://power.larc.nasa.gov/" target="_blank" rel="noopener">NASA POWER</a>'} khi chưa có khóa ERA5.${META.hist_source ? ' Nguồn đang dùng: ' + esc(META.hist_source) + '.' : ''}</li>
        <li><b>Dự báo:</b> NOAA GFS.</li>
        <li><b>Cần lưu ý:</b> tái phân tích là ước lượng từ vệ tinh và mô hình có đồng hóa quan trắc, không phải đo trực tiếp tại nhà máy, nên sai số theo mây và địa hình. GFS có thể lệch hệ thống so với ERA5, vì vậy hai nguồn không được cộng nối trực tiếp với nhau.</li>
        <li><b>Ngày</b> tính theo giờ Việt Nam (UTC+7).</li>
      </ul>
      <p><b>Cách tính tiềm năng phát điện.</b> Dùng thư viện ${esc(META.model || 'pvlib')}: từ bức xạ (GHI, DNI, DHI), nhiệt độ và gió, mô hình tính ra suất phát điện (kWh/kWp) theo cấu hình từng nhà máy: góc nghiêng, hướng tấm pin, hệ số nhiệt và tổn thất hệ thống${ra ? '. Với nhà máy đủ thông tin, tổn thất ngoài inverter là 11,8% và công suất AC bị cắt theo MW AC của inverter' : ''}.${refTxt} Một số nhà máy chỉ có GHI nên DNI và DHI được tách bằng mô hình Erbs (có cờ trong dữ liệu).</p>
      <p>Khi gộp nhiều nhà máy, kết quả được gia quyền theo MWp DC (không lấy trung bình đơn giản); hệ số công suất tính theo MW AC. Tiềm năng phát điện không phải sản lượng thương mại thực tế vì chưa tính cắt giảm công suất, bảo trì, sự cố, giá hay hợp đồng.</p>
      <p><b>Benchmark.</b> Có hai lựa chọn: ${BN['5y']} (5 năm) hoặc ${BN['10y']} (10 năm). Với mỗi năm trong kỳ, lấy đúng quãng cộng dồn kết thúc cùng ngày–tháng với kỳ đang xem, rồi tính trung bình, thấp nhất, cao nhất. Độ lệch (%) và percentile so với các năm này; vì chỉ có ít năm nên percentile chỉ mang tính tham khảo. Chuỗi theo mùa được hiển thị dưới dạng cộng dồn hoặc trung bình trượt theo kỳ đang chọn.</p>
      <p><b>Mức tin cậy của mô hình</b> (phụ thuộc vào thông tin nhà máy):</p>
      <ul>
        <li><b>A:</b> đủ công suất DC/AC, loại tấm pin, inverter và hệ số nhiệt.</li>
        <li><b>B:</b> có công suất nhưng thiếu một phần thông số kỹ thuật; phần thiếu dùng cấu hình tham chiếu. GWh và hệ số công suất AC là ước tính, chưa tính cắt AC.</li>
        <li><b>C:</b> chỉ có tọa độ. Chỉ hiện bức xạ và chỉ số tương đối so với lịch sử; không hiện GWh, suất phát điện tuyệt đối hay ảnh hưởng của nhiệt độ. Nếu tọa độ là ước lượng thì được ghi trong dữ liệu nhà máy.</li>
      </ul>
      <p>Mức B và C dùng chung một cấu hình tham chiếu nên là giả định.</p>
      <p><b>Số sơ bộ và dự báo.</b> Ngày gắn nhãn "Sơ bộ" (viền trắng trong heatmap) dùng dữ liệu chưa cố định (ví dụ ERA5T) và có thể được hiệu chỉnh sau. Dự báo là kết quả mô hình thời tiết số, luôn tách màu riêng với hậu kiểm. Dải P10–P90 chỉ vẽ khi dữ liệu có tập dự báo (ensemble); nếu không có thì không vẽ.</p>
      ${notes ? '<p><b>Chi tiết xử lý số liệu.</b></p><ul>' + notes + '</ul>' : ''}
      <p><b>Dữ liệu theo doanh nghiệp.</b> Chọn "Toàn bộ công suất" hoặc "Theo tỷ lệ sở hữu". Phần "phủ" cho biết tỷ lệ công suất của doanh nghiệp đã có dữ liệu mô hình; phần còn lại không được ngoại suy.</p>
      <p><b>Giới hạn và giấy phép.</b> Số liệu phục vụ theo dõi tương đối, không phải khuyến nghị. Dữ liệu ERA5 (Copernicus), NASA POWER và NOAA GFS dùng theo điều khoản công bố của từng nguồn. Nhà máy, công suất và tỷ lệ sở hữu lấy từ nguồn công khai và có thể chưa được cập nhật.</p>`;
  }

  /* ---- điều phối ---- */
  let built = false;
  function syncBar() {
    $('.sp-view').hidden = $('.sp-view-l').hidden = mode !== 'company';
    $('.sp-reg').hidden = $('.sp-reg-l').hidden = mode === 'company';
  }
  function renderAll() { syncBar(); row1A(); row2(); row3a(); if (built) { row1B(); row3b(); row4(); } else { const e = selE(); seasButtons(e || {}); dayButtons(e || {}); } }
  bind('sp-f-mode', v => { mode = v; sel = null; renderAll(); });
  bind('sp-f-view', v => { view = v; renderAll(); });
  bind('sp-f-region', v => { region = v; renderAll(); });
  bind('sp-f-win', v => { win = v; renderAll(); });
  bind('sp-f-metric', v => { metric = v; seas = v; dayM = v; heatVar = v; $('.sp-f-hvar').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v))); renderAll(); });
  bind('sp-f-bench', v => { bench = v; renderAll(); });
  bind('sp-f-hper', v => { heatPer = v; row2(); });
  bind('sp-f-hvar', v => { heatVar = v; row2(); });
  bind('sp-f-fh', v => { fcH = +v; row3a(); });
  bind('sp-f-fs', v => { fcSort = v; row3a(); });
  foot(); renderAll();
  // Chart.js dựng khi khối hiện ra lần đầu (sub-tab đang ẩn thì chờ), giống hydro-rainfall.js.
  const build = () => { if (built || !window.Chart) return; built = true; row1B(); row3b(); row4(); };
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); build(); } }, {threshold: 0.1}); io.observe(host);
  const iv = setInterval(() => { if (built) { clearInterval(iv); return; } if (host.checkVisibility && host.checkVisibility() && host.getBoundingClientRect().height > 0 && host.getBoundingClientRect().top < innerHeight) { clearInterval(iv); build(); } }, 800);
})();
