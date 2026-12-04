/* Vietnam Fuel Distribution Tracker (Dầu khí › Bức tranh ngành › 05). Dữ liệu: window.FUEL (scripts/build_fuel_tracker.py).
   Giai đoạn 1 (04/12/2026): 4 ô KPI, nhập khẩu thành phẩm + giá nhập khẩu bình quân từ 2015, giá bán lẻ theo kỳ điều hành.
   Chưa có nguồn chính thức để dựng: tiêu thụ nội địa theo năm, thị phần PLX/OIL, mạng lưới cửa hàng, giá thế giới theo thông báo MOIT. */
(function () {
  const F = () => window.FUEL, nf = (v, d = 0) => v == null ? '—' : v.toLocaleString('vi-VN', {maximumFractionDigits: d, minimumFractionDigits: d});
  const lab = m => `T${+m.slice(5)}/${m.slice(2, 4)}`, dmy = d => d.split('-').reverse().join('/');
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const A = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const CUS = A('https://www.customs.gov.vn/', 'Cục Hải quan') + ' · số xuất nhập khẩu hằng tháng (2015–2018 qua WiData, lượng suy từ trị giá và giá bình quân)';
  const sgn = v => (v >= 0 ? '+' : '') + nf(v, 1);
  const arrow = v => v > 0 ? '▲' : v < 0 ? '▼' : '■';

  const series = () => { const im = F().import_monthly; return im.months.map((m, i) => Object.assign({m}, im.rows[i])); };
  const yoy = (rows, i, k) => { const p = rows.find(r => r.m === (+rows[i].m.slice(0, 4) - 1) + rows[i].m.slice(4)); return p ? (rows[i][k] / p[k] - 1) * 100 : null; };

  function kpi(key) {
    const f = F(); if (!f) return null; const rows = series(), i = rows.length - 1, r = rows[i];
    const tile = (l, v, d, s) => el('div', 'kpi dk-kpi', `<div class="label l">${l}</div><div class="value v">${v}</div><div class="delta">${d}</div><div class="sub s">${s}</div>`);
    if (key === 'cons') { const c = f.consumption_2025; return tile('Tiêu thụ xăng dầu nội địa', nf(c.consumption_mt, 1), 'ước cả năm 2025', `triệu m³/tấn · nguồn cung nội địa ${nf(c.supply_mt, 1)} · ${A('https://moit.gov.vn/tin-tuc/hoat-dong/bo-cong-thuong-tong-ket-cong-tac-dieu-hanh-cung-ung-xang-dau-nam-2025-trien-khai-nhiem-vu-nam-2026.html', 'Bộ Công Thương')}`); }
    if (key === 'imp') { const y = yoy(rows, i, 'qty_kt'); return tile('Nhập khẩu xăng dầu thành phẩm', nf(r.qty_kt), y == null ? '' : `${arrow(y)} ${sgn(y)}% so cùng kỳ`, `nghìn tấn · ${lab(r.m)} · ${A('https://www.customs.gov.vn/', 'Hải quan')}`); }
    if (key === 'ipx') { const y = yoy(rows, i, 'price'); return tile('Giá nhập khẩu bình quân', nf(r.price), y == null ? '' : `${arrow(y)} ${sgn(y)}% so cùng kỳ`, `USD/tấn = trị giá ÷ lượng · ${lab(r.m)}`); }
    if (key === 'ret') { const rt = f.retail, a = rt.at(-1), p = rt.at(-2), d = a.e5 - p.e5; return tile('Giá xăng E5 RON 92-II (Vùng 1)', nf(a.e5), `${arrow(d)} ${d >= 0 ? '+' : ''}${nf(d)} đ so kỳ ${dmy(p.date).slice(0, 5)}`, `đồng/lít · kỳ ${dmy(a.date)} · ${A('https://home.petrolimex.com.vn/ndi/thong-cao-bao-chi.html', 'Petrolimex')}`); }
    return null;
  }

  function card(id, title, sub, src, h) {
    const c = el('div', 'card', `<div class="chart-title">${title}</div><div class="chart-sub">${sub}</div><div class="pw-fuel-bar" style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0"></div><div class="ct-canvas" style="position:relative;height:${h || 320}px"><canvas id="${id}" role="img" aria-label="${title}"></canvas></div><div class="pw-src">Nguồn: ${src}</div>`);
    c.id = id + '-card'; return c;
  }
  const opts = (o = {}) => ({responsive: true, maintainAspectRatio: false, interaction: {mode: 'index', intersect: false},
    plugins: {legend: {display: !!o.legend, position: 'bottom', labels: {usePointStyle: true, boxWidth: 8, color: '#3B4256'}}, tooltip: {callbacks: {label: c => ` ${c.dataset.label}: ${nf(c.parsed.y, o.d)}${o.u ? ' ' + o.u : ''}`}}},
    scales: {x: {grid: {display: false}, ticks: {color: '#6B7392', maxRotation: 0, autoSkip: true, maxTicksLimit: 10}}, y: {beginAtZero: !!o.zero, grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392', callback: v => nf(v, o.d)}, title: o.t ? {display: true, text: o.t, color: '#6B7392'} : undefined}}});
  const chip = (t, on, fn, col) => { const b = el('button', '', t); b.type = 'button'; b.style.cssText = `border:1px solid #C9CEE0;border-radius:14px;padding:2px 10px;cursor:pointer;font-size:12.5px;background:${on ? col : '#fff'};color:${on ? '#fff' : '#3B4256'}`; b.onclick = fn; return b; };

  function importCard() {
    const c = card('fuel-imp', 'Nhập khẩu xăng dầu thành phẩm theo tháng', '', CUS), cv = c.querySelector('canvas'), bar = c.querySelector('.pw-fuel-bar');
    let ch, mode = 'qty', from = 2015;
    const draw = () => {
      const all = series(), s = all.filter(r => +r.m.slice(0, 4) >= from), last = all.at(-1);
      const val = r => {
        const i = all.indexOf(r);
        if (mode === 'qty') return r.qty_kt;
        if (mode === 'val') return r.value;
        if (mode === 'yoy') return yoy(all, i, 'qty_kt');
        const w = all.slice(Math.max(0, i - 11), i + 1); return w.length < 12 ? null : w.reduce((a, x) => a + x.qty_kt, 0);
      };
      const unit = {qty: 'nghìn tấn', val: 'triệu USD', yoy: '% so cùng kỳ', ttm: 'nghìn tấn, tổng 12 tháng'}[mode];
      c.querySelector('.chart-sub').textContent = `${unit} · ${lab(last.m)}: ${nf(last.qty_kt)} nghìn tấn, ${nf(last.value)} triệu USD, đơn giá ${nf(last.price)} USD/tấn`;
      const ds = {label: unit, data: s.map(val), borderColor: '#2938A8', pointRadius: 0};
      if (mode === 'ttm') Object.assign(ds, {borderWidth: 2, backgroundColor: '#2938A8'});
      else Object.assign(ds, {borderWidth: 0, backgroundColor: mode === 'yoy' ? s.map(r => (val(r) ?? 0) >= 0 ? '#2938A8' : '#D4A72C') : '#2938A8'});
      if (ch) ch.destroy();
      ch = new Chart(cv, {type: mode === 'ttm' ? 'line' : 'bar', data: {labels: s.map(r => lab(r.m)), datasets: [ds]}, options: opts({u: unit, zero: mode !== 'ttm', t: unit})});
      bar.innerHTML = '';
      [['qty', 'Sản lượng'], ['yoy', 'So cùng kỳ'], ['ttm', 'TTM'], ['val', 'Giá trị']].forEach(([k, t]) => bar.append(chip(t, k === mode, () => { mode = k; draw(); }, '#2938A8')));
      bar.append(el('span', '', '·'));
      [[2015, 'Từ 2015'], [2019, 'Từ 2019'], [2024, '2024 trở đi']].forEach(([y, t]) => bar.append(chip(t, y === from, () => { from = y; draw(); }, '#3a8f92')));
    };
    if (window.Chart) draw();
    return c;
  }
  function priceCard() {
    const rows = series(), c = card('fuel-ipx', 'Giá nhập khẩu bình quân xăng dầu thành phẩm', `USD/tấn · ${lab(rows.at(-1).m)}: ${nf(rows.at(-1).price)} (trị giá ÷ lượng; không phải giá vốn của doanh nghiệp)`, CUS);
    if (window.Chart) new Chart(c.querySelector('canvas'), {type: 'line', data: {labels: rows.map(r => lab(r.m)), datasets: [{label: 'USD/tấn', data: rows.map(r => r.price), borderColor: '#7C3AED', backgroundColor: '#7C3AED', borderWidth: 2, pointRadius: 0, tension: .2}]}, options: opts({u: 'USD/tấn', t: 'USD/tấn'})});
    return c;
  }
  function retailCard() {
    const rt = F().retail, c = card('fuel-retail', 'Giá bán lẻ xăng dầu trong nước theo kỳ điều hành', `đồng/lít, Vùng 1 · ${rt.length} kỳ từ ${dmy(rt[0].date)} đến ${dmy(rt.at(-1).date)}; đường bậc thang giữ giá đến kỳ sau`, A('https://home.petrolimex.com.vn/ndi/thong-cao-bao-chi.html', 'Petrolimex · thông cáo giá từng kỳ'));
    const S = (n, k, col) => ({label: n, data: rt.map(r => r[k]), borderColor: col, backgroundColor: col, borderWidth: 2, pointRadius: 2, stepped: 'after'});
    if (window.Chart) new Chart(c.querySelector('canvas'), {type: 'line', data: {labels: rt.map(r => dmy(r.date).slice(0, 5)), datasets: [S('Xăng E5 RON 92-II', 'e5', '#D4A72C'), S('Xăng E10 RON 95-III', 'ron95', '#7C3AED'), S('Dầu DO 0,05S-II', 'diesel', '#59C5C8')]}, options: opts({legend: true, u: 'đ/lít', t: 'đồng/lít'})});
    return c;
  }
  function mount(host) {
    if (!host || !F() || host.querySelector('#fuel-imp-card')) return;
    const wrap = el('div', 'fuel-cards'); wrap.style.display = 'none'; host.append(wrap);
    wrap.append(importCard(), priceCard(), retailCard());
  }
  window.FuelTracker = {mount, kpi};
})();
