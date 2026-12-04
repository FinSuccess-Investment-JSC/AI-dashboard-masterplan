/* Vietnam Fuel Distribution Tracker (Dầu khí › Bức tranh ngành › 05). Dữ liệu: window.FUEL (scripts/build_fuel_tracker.py).
   Nhóm 01 nguồn cung và giá nhập khẩu · nhóm 02 cầu, sản lượng PLX/OIL, mạng lưới · nhóm 03 giá thế giới, giá bán lẻ, quỹ BOG.
   Chỉ vẽ dòng có status reported / official_estimate / reported_approx / reported_lower_bound (cờ hiện ở tooltip). Không nội suy, null giữ null. */
(function () {
  const F = () => window.FUEL, nf = (v, d = 0) => v == null ? '—' : v.toLocaleString('vi-VN', {maximumFractionDigits: d, minimumFractionDigits: d});
  const lab = m => `T${+m.slice(5)}/${m.slice(2, 4)}`, dmy = d => d.split('-').reverse().join('/'), dm = d => dmy(d).slice(0, 5);
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const A = (u, t) => u ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : t;
  const sgn = v => (v >= 0 ? '+' : '') + nf(v, 1), arrow = v => v > 0 ? '▲' : v < 0 ? '▼' : '■';
  const C = {plx: '#5B3FD0', oil: '#D4A72C', ron92: '#2E9E6B', ron95: '#2938A8', diesel: '#C0504D', mazut: '#6B7392', ink: '#2938A8', teal: '#59C5C8'};
  const CUS = A('https://www.customs.gov.vn/', 'Cục Hải quan') + ' · số xuất nhập khẩu hằng tháng (2015–2018 qua WiData, lượng suy từ trị giá và giá bình quân)';
  const MOIT = A('https://moit.gov.vn/tin-tuc/thong-bao', 'Bộ Công Thương · thông báo điều hành giá xăng dầu');
  const rows = g => (F()[g] || []).filter(r => r.chart);
  const T = r => r.flag ? ` (${r.flag})` : '';

  const series = () => { const im = F().import_monthly; return im.months.map((m, i) => Object.assign({m}, im.rows[i])); };
  const yoy = (rs, i, k) => { const p = rs.find(r => r.m === (+rs[i].m.slice(0, 4) - 1) + rs[i].m.slice(4)); return p ? (rs[i][k] / p[k] - 1) * 100 : null; };

  /* ---------- KPI (tab-recap tự dựng từ chart; hàm này giữ cho hàng KPI ẩn của khung) ---------- */
  function kpi(key) {
    const f = F(); if (!f) return null; const rs = series(), i = rs.length - 1, r = rs[i];
    const tile = (l, v, d, s) => el('div', 'kpi dk-kpi', `<div class="label l">${l}</div><div class="value v">${v}</div><div class="delta">${d}</div><div class="sub s">${s}</div>`);
    if (key === 'cons') { const c = rows('market').find(x => x.metric === 'consumption' && x.period === '2025' && x.unit === 'triệu m³/tấn'); return c ? tile('Tiêu thụ xăng dầu nội địa', nf(c.value, 1), 'ước thực hiện năm 2025', `triệu m³/tấn · ${A(c.source_url, 'Bộ Công Thương')}`) : null; }
    if (key === 'imp') { const y = yoy(rs, i, 'qty_kt'); return tile('Nhập khẩu xăng dầu thành phẩm', nf(r.qty_kt), y == null ? '' : `${arrow(y)} ${sgn(y)}% so cùng kỳ`, `nghìn tấn · ${lab(r.m)} · ${A('https://www.customs.gov.vn/', 'Hải quan')}`); }
    if (key === 'ipx') { const y = yoy(rs, i, 'price'); return tile('Giá nhập khẩu bình quân', nf(r.price), y == null ? '' : `${arrow(y)} ${sgn(y)}% so cùng kỳ`, `USD/tấn = trị giá ÷ lượng · ${lab(r.m)}`); }
    if (key === 'ret') { const rt = f.retail, a = rt.at(-1), p = rt.at(-2), d = a.e5 - p.e5; return tile('Giá xăng E5 RON 92-II (Vùng 1)', nf(a.e5), `${arrow(d)} ${d >= 0 ? '+' : ''}${nf(d)} đ so kỳ ${dm(p.date)}`, `đồng/lít · kỳ ${dmy(a.date)} · ${A('https://home.petrolimex.com.vn/ndi/thong-cao-bao-chi.html', 'Petrolimex')}`); }
    return null;
  }

  /* ---------- tiện ích dựng card, chip, CSV ---------- */
  function card(id, title, sub, src, h) {
    const c = el('div', 'card', `<div class="chart-title">${title}</div><div class="chart-sub">${sub}</div><div class="pw-fuel-bar" style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0;align-items:center"></div><div class="ct-canvas" style="position:relative;height:${h || 320}px"><canvas id="${id}" role="img" aria-label="${title}"></canvas></div><div class="pw-src">Nguồn: ${src}</div>`);
    c.id = id + '-card'; return c;
  }
  const opts = (o = {}) => ({responsive: true, maintainAspectRatio: false, interaction: {mode: 'index', intersect: false},
    plugins: {legend: {display: o.legend !== false, position: 'bottom', labels: {usePointStyle: true, boxWidth: 8, color: '#3B4256'}}, tooltip: {callbacks: Object.assign({label: c => ` ${c.dataset.label}: ${nf(c.parsed.y, o.d)}${o.u ? ' ' + o.u : ''}`}, o.cb || {})}},
    scales: Object.assign({x: {stacked: !!o.stack, grid: {display: false}, ticks: {color: '#6B7392', maxRotation: 0, autoSkip: true, maxTicksLimit: o.ticks || 10}}, y: {stacked: !!o.stack, beginAtZero: !!o.zero, grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392', callback: v => nf(v, o.d)}, title: o.t ? {display: true, text: o.t, color: '#6B7392'} : undefined}}, o.scales || {})});
  const chip = (t, on, fn, col) => { const b = el('button', '', t); b.type = 'button'; b.style.cssText = `border:1px solid #C9CEE0;border-radius:14px;padding:2px 10px;cursor:pointer;font-size:12.5px;background:${on ? col : '#fff'};color:${on ? '#fff' : '#3B4256'}`; b.onclick = fn; return b; };
  function csvBtn(bar, name, group) {
    const b = el('button', '', 'Tải CSV'); b.type = 'button'; b.style.cssText = 'margin-left:auto;border:1px solid #C9CEE0;border-radius:14px;padding:2px 10px;cursor:pointer;font-size:12.5px;background:#fff;color:#3B4256';
    b.onclick = () => {
      const cols = ['period', 'entity', 'metric', 'product', 'value', 'unit', 'scope', 'source_url', 'publication_date', 'status', 'note'], q = v => v == null ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v;
      const rs = [].concat(...[].concat(group).map(g => F()[g] || []));
      const blob = new Blob(['﻿' + [cols.join(',')].concat(rs.map(r => cols.map(k => q(r[k])).join(','))).join('\n')], {type: 'text/csv;charset=utf-8'});
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    };
    bar.append(b);
  }
  const inMil = r => { const u = r.unit; return /^nghìn/.test(u) ? r.value / 1000 : /^triệu/.test(u) ? r.value : /^m³/.test(u) ? r.value / 1e6 : null; };  // → triệu m³/tấn

  /* ---------- nhóm 01: nhập khẩu, giá nhập khẩu ---------- */
  function importCard() {
    const c = card('fuel-imp', 'Nhập khẩu xăng dầu thành phẩm theo tháng', '', CUS), cv = c.querySelector('canvas'), bar = c.querySelector('.pw-fuel-bar');
    let ch, mode = 'qty', from = 2015;
    const draw = () => {
      const all = series(), s = all.filter(r => +r.m.slice(0, 4) >= from), last = all.at(-1);
      const val = r => {
        const i = all.indexOf(r);
        if (mode === 'qty') return r.qty_kt; if (mode === 'val') return r.value;
        if (mode === 'yoy') return yoy(all, i, 'qty_kt');
        const w = all.slice(Math.max(0, i - 11), i + 1); return w.length < 12 ? null : w.reduce((a, x) => a + x.qty_kt, 0);
      };
      const unit = {qty: 'nghìn tấn', val: 'triệu USD', yoy: '% so cùng kỳ', ttm: 'nghìn tấn, tổng 12 tháng'}[mode];
      c.querySelector('.chart-sub').textContent = `${unit} · ${lab(last.m)}: ${nf(last.qty_kt)} nghìn tấn, ${nf(last.value)} triệu USD, đơn giá ${nf(last.price)} USD/tấn`;
      const ds = {label: unit, data: s.map(val), borderColor: C.ink, pointRadius: 0};
      if (mode === 'ttm') Object.assign(ds, {borderWidth: 2, backgroundColor: C.ink});
      else Object.assign(ds, {borderWidth: 0, backgroundColor: mode === 'yoy' ? s.map(r => (val(r) ?? 0) >= 0 ? C.ink : C.oil) : C.ink});
      if (ch) ch.destroy();
      ch = new Chart(cv, {type: mode === 'ttm' ? 'line' : 'bar', data: {labels: s.map(r => lab(r.m)), datasets: [ds]}, options: opts({u: unit, zero: mode !== 'ttm', t: unit, legend: false})});
      bar.innerHTML = '';
      [['qty', 'Sản lượng'], ['yoy', 'So cùng kỳ'], ['ttm', 'TTM'], ['val', 'Giá trị']].forEach(([k, t]) => bar.append(chip(t, k === mode, () => { mode = k; draw(); }, C.ink)));
      bar.append(el('span', '', '·'));
      [[2015, 'Từ 2015'], [2019, 'Từ 2019'], [2024, '2024 trở đi']].forEach(([y, t]) => bar.append(chip(t, y === from, () => { from = y; draw(); }, '#3a8f92')));
    };
    if (window.Chart) draw();
    return c;
  }
  function priceCard() {
    const rs = series(), c = card('fuel-ipx', 'Giá nhập khẩu bình quân xăng dầu thành phẩm', `USD/tấn · ${lab(rs.at(-1).m)}: ${nf(rs.at(-1).price)} (trị giá ÷ lượng; không phải giá vốn của doanh nghiệp)`, CUS);
    if (window.Chart) new Chart(c.querySelector('canvas'), {type: 'line', data: {labels: rs.map(r => lab(r.m)), datasets: [{label: 'USD/tấn', data: rs.map(r => r.price), borderColor: '#7C3AED', backgroundColor: '#7C3AED', borderWidth: 2, pointRadius: 0, tension: .2}]}, options: opts({u: 'USD/tấn', t: 'USD/tấn', legend: false})});
    return c;
  }

  /* ---------- nhóm 02: cung – cầu 2025 ---------- */
  const BAL = [['consumption', 'Tiêu thụ nội địa', 'Tiêu thụ xăng dầu cả nước (ước thực hiện)', C.ink], ['supply_traders', 'Tổng nguồn · thương nhân đầu mối', 'Nhập khẩu và mua trong nước theo báo cáo thương nhân đầu mối', C.teal],
    ['supply_production_trade', 'Tổng nguồn · sản xuất + nhập khẩu − xuất khẩu', 'Phương pháp vật chất, khác phạm vi với số thương nhân đầu mối', C.teal], ['refinery_output', 'Sản xuất hai nhà máy lọc dầu', 'Sản lượng sản xuất Dung Quất và Nghi Sơn', C.plx],
    ['refinery_domestic_sales', 'Hai nhà máy xuất bán nội địa', 'Phần sản lượng hai nhà máy bán trong nước', C.plx], ['imports', 'Nhập khẩu', 'Nhập khẩu thành phẩm cả nước', C.oil], ['inventory', 'Tồn kho', 'Tồn kho cuối kỳ; không cộng vào nguồn cung khi chưa rõ định nghĩa', C.mazut]];
  function balCard() {
    const rs = rows('market').filter(r => r.period === '2025' && r.unit === 'triệu m³/tấn');
    const pick = m => rs.find(r => r.metric === m), data = BAL.map(b => ({b, r: pick(b[0])})).filter(x => x.r);
    if (!data.length) return null;
    const c = card('fuel-bal', 'Cung – cầu xăng dầu Việt Nam năm 2025', `triệu m³/tấn · số ước thực hiện của Bộ Công Thương (họp 26/12/2025); các chỉ tiêu khác phạm vi nên không cộng với nhau`, A(data[0].r.source_url, 'Bộ Công Thương · làm việc với doanh nghiệp xăng dầu'), 330);
    if (window.Chart) new Chart(c.querySelector('canvas'), {type: 'bar', data: {labels: data.map(x => x.b[1]), datasets: [{label: 'triệu m³/tấn', data: data.map(x => x.r.value), backgroundColor: data.map(x => x.b[3]), borderWidth: 0}]},
      options: Object.assign(opts({legend: false, d: 2, u: 'triệu m³/tấn', t: 'triệu m³/tấn', cb: {label: ctx => ` ${nf(ctx.parsed.x, 2)} triệu m³/tấn · ${data[ctx.dataIndex].b[2]}${T(data[ctx.dataIndex].r)}`}}), {indexAxis: 'y', scales: {x: {beginAtZero: true, grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392'}}, y: {grid: {display: false}, ticks: {color: '#3B4256'}}}})});
    csvBtn(c.querySelector('.pw-fuel-bar'), 'fuel_market', 'market'); return c;
  }

  /* ---------- nhóm 02: sản lượng PLX, OIL ---------- */
  function volCard() {
    const V = rows('volumes').filter(r => /^\d{4}$/.test(r.period) && r.value != null && r.chart);
    const modes = {total: ['Tổng sản lượng', 'sales_total'], dom: ['Nội địa', 'sales_domestic'], ret: ['Bán lẻ', 'sales_retail']};
    const years = [...new Set(V.map(r => r.period))].sort(), c = card('fuel-vol', 'Sản lượng xăng dầu của Petrolimex và PVOIL', '', A('https://www.pvoil.com.vn/bao-cao-thuong-nien', 'Báo cáo thường niên Petrolimex, PVOIL') + ' · số công bố, không tự tính thị phần'), bar = c.querySelector('.pw-fuel-bar');
    let ch, mode = 'total';
    const get = (ent, m, y) => { const f = V.find(r => r.entity === ent && r.metric === m && r.period === y); return f ? {v: inMil(f), r: f} : null; };
    const draw = () => {
      const m = modes[mode][1], ds = [['PLX', 'Petrolimex', C.plx], ['OIL', 'PVOIL', C.oil]].map(([e, n, col]) => ({label: n, data: years.map(y => get(e, m, y)?.v ?? null), backgroundColor: col, borderWidth: 0}));
      c.querySelector('.chart-sub').textContent = `triệu m³/tấn · ${mode === 'total' ? 'tổng sản lượng; phạm vi PLX gồm xuất khẩu quốc tế và tái xuất, OIL toàn hệ thống' : mode === 'dom' ? 'bán nội địa theo số công bố' : 'bán lẻ theo kênh phân phối, không cộng thêm vào phân loại theo địa lý'}; năm không có số công bố để trống`;
      if (ch) ch.destroy();
      ch = new Chart(c.querySelector('canvas'), {type: 'bar', data: {labels: years, datasets: ds}, options: opts({d: 2, u: 'triệu m³/tấn', t: 'triệu m³/tấn', zero: true, cb: {label: x => { const e = x.datasetIndex ? 'OIL' : 'PLX', cur = get(e, m, years[x.dataIndex]), pr = get(e, m, String(+years[x.dataIndex] - 1)); return ` ${x.dataset.label}: ${nf(x.parsed.y, 2)}${T(cur.r)}${pr ? ` · ${sgn((cur.v / pr.v - 1) * 100)}% so năm trước` : ''}`; }}})});
      bar.innerHTML = ''; Object.entries(modes).forEach(([k, [t]]) => bar.append(chip(t, k === mode, () => { mode = k; draw(); }, C.plx))); csvBtn(bar, 'fuel_volumes', 'volumes');
    };
    if (window.Chart && years.length) draw(); return c;
  }
  function mixCard() {
    const V = rows('volumes').filter(r => /^\d{4}$/.test(r.period)), c = card('fuel-mix', 'Cơ cấu sản lượng Petrolimex và tỷ trọng bán lẻ', '', A('https://www.pvoil.com.vn/bao-cao-thuong-nien', 'Báo cáo thường niên Petrolimex, PVOIL'), 320), bar = c.querySelector('.pw-fuel-bar');
    const g = (e, m, y) => V.find(r => r.entity === e && r.metric === m && r.period === y && r.value != null);
    const ys = [...new Set(V.filter(r => r.entity === 'PLX' && r.metric === 'sales_domestic').map(r => r.period))].sort();
    let ch, mode = 'geo';
    const draw = () => {
      if (ch) ch.destroy(); let cfg;
      if (mode === 'geo') {
        c.querySelector('.chart-sub').textContent = 'triệu m³/tấn · PLX theo địa lý (nội địa + quốc tế + tái xuất); bán lẻ là kênh phân phối riêng nên không đưa vào cột';
        cfg = {type: 'bar', data: {labels: ys, datasets: [['sales_domestic', 'Nội địa', C.plx], ['sales_international', 'Quốc tế', '#9C8BE3'], ['sales_reexport_transit', 'Tái xuất, chuyển khẩu', '#C9CEE0']].map(([m, n, col]) => ({label: n, data: ys.map(y => g('PLX', m, y) ? g('PLX', m, y).value / 1e6 : null), backgroundColor: col, borderWidth: 0}))}, options: opts({stack: true, d: 2, u: 'triệu m³/tấn', t: 'triệu m³/tấn'})};
      } else if (mode === 'retail') {
        const plx = ys.map(y => g('PLX', 'sales_retail', y) && g('PLX', 'sales_domestic', y) ? g('PLX', 'sales_retail', y).value / g('PLX', 'sales_domestic', y).value * 100 : null), oy = ['2022', '2023', '2024', '2025'], all = [...new Set([...ys, ...oy])].sort();
        c.querySelector('.chart-sub').textContent = '% · PLX = bán lẻ ÷ bán nội địa (tính từ số công bố); PVOIL = tỷ trọng bán lẻ do doanh nghiệp công bố, mẫu số khác nên không so trực tiếp';
        cfg = {type: 'line', data: {labels: all, datasets: [{label: 'Petrolimex (tính)', data: all.map(y => { const i = ys.indexOf(y); return i < 0 ? null : plx[i]; }), borderColor: C.plx, backgroundColor: C.plx, borderWidth: 2, pointRadius: 5}, {label: 'PVOIL (công bố)', data: all.map(y => g('OIL', 'retail_share', y)?.value ?? null), borderColor: C.oil, backgroundColor: C.oil, borderWidth: 2, pointRadius: 5, spanGaps: true}]}, options: opts({d: 1, u: '%', t: '%', zero: true})};
      } else {
        const sh = V.concat(rows('volumes')).filter(r => r.metric === 'market_share'), ls = sh.map(r => `${r.entity === 'PLX' ? 'Petrolimex' : 'PVOIL'} ${r.period}`);
        c.querySelector('.chart-sub').textContent = '% thị phần · số công bố chính thức, khác năm và khác phạm vi giữa hai doanh nghiệp nên không cộng thành 100%';
        cfg = {type: 'bar', data: {labels: ls, datasets: [{label: 'Thị phần', data: sh.map(r => r.value), backgroundColor: sh.map(r => r.entity === 'PLX' ? C.plx : C.oil), borderWidth: 0}]}, options: opts({legend: false, d: 0, u: '%', t: '%', zero: true, cb: {label: x => ` ${nf(x.parsed.y, 0)}%${T(sh[x.dataIndex])} · ${sh[x.dataIndex].scope}`}})};
      }
      ch = new Chart(c.querySelector('canvas'), cfg);
      bar.innerHTML = ''; [['geo', 'Theo địa lý'], ['retail', 'Tỷ trọng bán lẻ'], ['share', 'Thị phần']].forEach(([k, t]) => bar.append(chip(t, k === mode, () => { mode = k; draw(); }, C.plx))); csvBtn(bar, 'fuel_volumes', 'volumes');
    };
    if (window.Chart) draw(); return c;
  }

  /* ---------- nhóm 02: mạng lưới cửa hàng ---------- */
  const SK = {'2022': '2022-12', '2023': '2023-12', '2024': '2024-12', '2025': '2025-12', '2025-04': '2025-04', '2026-H1': '2026-06', '2026-9M': '2026-09'};
  const SL = {'2022': '2022', '2023': '2023', '2024': '2024', '2025': '2025', '2025-04': 'T4/2025', '2026-H1': '6T/2026', '2026-9M': '9T/2026'};
  const storeRows = () => rows('stores').filter(r => r.entity === 'OIL' && r.metric === 'stores_direct' && SK[r.period]).sort((a, b) => SK[a.period] < SK[b.period] ? -1 : 1);
  function storeCard() {
    const s = storeRows(); if (s.length < 2) return null;
    const c = card('fuel-store', 'Mạng lưới cửa hàng xăng dầu trực thuộc PVOIL', `cửa hàng · mới nhất ${SL[s.at(-1).period]}: ${nf(s.at(-1).value)}; số 2021 có hai giá trị lệch nhau (610 và 611) nên chưa đưa lên chart`, A('https://www.pvoil.com.vn/media/7/vi_baocaothuongnien_2025pdf.pdf', 'Báo cáo thường niên PVOIL 2025, báo cáo 6 tháng và 9 tháng 2026'), 300);
    if (window.Chart) new Chart(c.querySelector('canvas'), {type: 'line', data: {labels: s.map(r => SL[r.period]), datasets: [{label: 'PVOIL · cửa hàng trực thuộc', data: s.map(r => r.value), borderColor: C.oil, backgroundColor: C.oil, borderWidth: 2.5, pointRadius: 5}]}, options: opts({legend: false, u: 'cửa hàng', t: 'cửa hàng', cb: {label: x => ` ${nf(x.parsed.y)} cửa hàng · ${s[x.dataIndex].scope}`}})});
    csvBtn(c.querySelector('.pw-fuel-bar'), 'fuel_stores', 'stores'); return c;
  }
  function netCard() {
    const s = storeRows().filter(r => r.period !== '2025-04'); if (s.length < 2) return null;
    const d = s.slice(1).map((r, i) => ({l: r.period === '2026-H1' ? '6T/2026 so cuối 2025' : r.period === '2026-9M' ? 'Quý 3/2026' : `Năm ${r.period}`, v: r.value - s[i].value}));
    const c = card('fuel-net', 'Số cửa hàng PVOIL tăng ròng giữa các kỳ', `cửa hàng · chênh lệch giữa hai mốc liên tiếp có số công bố; kỳ ngắn hơn một năm nên không so trực tiếp với năm`, A('https://www.pvoil.com.vn/media/7/vi_baocaothuongnien_2025pdf.pdf', 'Báo cáo thường niên PVOIL 2025, báo cáo 6 tháng và 9 tháng 2026'), 300);
    if (window.Chart) new Chart(c.querySelector('canvas'), {type: 'bar', data: {labels: d.map(x => x.l), datasets: [{label: 'Tăng ròng', data: d.map(x => x.v), backgroundColor: C.oil, borderWidth: 0}]}, options: opts({legend: false, u: 'cửa hàng', t: 'cửa hàng', zero: true})});
    return c;
  }

  /* ---------- nhóm 03: giá thế giới và giá bán lẻ (trục thời gian đồng bộ) ---------- */
  const RANGES = [['1M', 31], ['3M', 92], ['6M', 183], ['YTD', 'ytd'], ['1Y', 366], ['3Y', 1096], ['5Y', 1827], ['ALL', 0]];
  const PROD = {RON92: ['Xăng RON 92', C.ron92], RON95: ['Xăng RON 95', C.ron95], 'DO 0.05S': ['Dầu DO 0,05S', C.diesel], 'FO 180CST 3.5S': ['Mazut 3,5S (USD/tấn)', C.mazut]};
  const ST = {rng: 'ALL', on: {RON92: 1, RON95: 1, 'DO 0.05S': 1, 'FO 180CST 3.5S': 1}, daily: 1};
  const redraws = [];
  function axisDates() {
    const w = rows('world').map(r => r.period), d = F().retail.map(r => r.date), dom = rows('domestic').map(r => r.period), all = [...new Set([...w, ...d, ...dom])].sort();
    const end = all.at(-1), r = RANGES.find(x => x[0] === ST.rng)[1]; if (!r) return all;
    const from = r === 'ytd' ? end.slice(0, 4) + '-01-01' : new Date(Date.parse(end) - r * 864e5).toISOString().slice(0, 10);
    return all.filter(x => x >= from);
  }
  function rangeBar(bar) {
    bar.append(el('span', '', ''));
    RANGES.forEach(([k]) => bar.append(chip(k, k === ST.rng, () => { ST.rng = k; redraws.forEach(f => f()); }, C.ink)));
  }
  function worldCard() {
    const c = card('fuel-world', 'Giá xăng dầu thế giới theo kỳ điều hành', '', MOIT + ' · công văn điều hành từng kỳ (số bình quân giữa hai kỳ, số ngày theo phụ lục)', 330), bar = c.querySelector('.pw-fuel-bar'); let ch;
    const W = rows('world');
    const draw = () => {
      const ax = axisDates(), av = W.filter(r => r.metric === 'world_price_avg'), dl = W.filter(r => r.metric === 'world_price_daily');
      const line = (p, kind, dash) => ({label: PROD[p][0] + (kind === 'd' ? ' · theo ngày' : ''), data: ax.map(d => (kind === 'd' ? dl : av).find(r => r.period === d && r.product === p)?.value ?? null), borderColor: PROD[p][1], backgroundColor: PROD[p][1], borderWidth: kind === 'd' ? 1.2 : 2.4, pointRadius: kind === 'd' ? 2 : 4, borderDash: dash || [], spanGaps: kind !== 'd', yAxisID: p.startsWith('FO') ? 'y2' : 'y'});
      const ds = []; Object.keys(PROD).forEach(p => { if (!ST.on[p]) return; ds.push(line(p, 'a')); if (ST.daily) ds.push(line(p, 'd', [3, 3])); });
      const lastP = av.map(r => r.period).sort().at(-1);
      c.querySelector('.chart-sub').textContent = `USD/thùng (mazut: USD/tấn, trục phải) · kỳ gần nhất ${lastP ? dmy(lastP) : '—'}; dầu hỏa không còn giá cơ sở theo Thông tư 21/2026/TT-BCT từ 29/04/2026`;
      if (ch) ch.destroy();
      ch = new Chart(c.querySelector('canvas'), {type: 'line', data: {labels: ax.map(dm), datasets: ds}, options: opts({u: '', d: 1, t: 'USD/thùng', legend: true, cb: {title: i => dmy(ax[i[0].dataIndex]), label: x => { const u = x.dataset.yAxisID === 'y2' ? 'USD/tấn' : 'USD/thùng', i = x.dataIndex, prev = x.dataset.data.slice(0, i).reverse().find(v => v != null); return ` ${x.dataset.label}: ${nf(x.parsed.y, 1)} ${u}${prev != null ? ` · ${sgn(x.parsed.y - prev)} so điểm trước` : ''}`; }}, scales: {y2: {position: 'right', grid: {display: false}, ticks: {color: '#6B7392'}, title: {display: true, text: 'USD/tấn (mazut)', color: '#6B7392'}}}})});
      bar.innerHTML = ''; Object.keys(PROD).forEach(p => bar.append(chip(PROD[p][0].replace(' (USD/tấn)', ''), !!ST.on[p], () => { ST.on[p] = ST.on[p] ? 0 : 1; redraws.forEach(f => f()); }, PROD[p][1])));
      bar.append(chip('Giá theo ngày', !!ST.daily, () => { ST.daily = ST.daily ? 0 : 1; draw(); }, '#6B7392')); rangeBar(bar); csvBtn(bar, 'fuel_world_prices', 'world');
    };
    redraws.push(() => window.Chart && draw()); if (window.Chart) draw(); return c;
  }
  function retailCard() {
    const rt = F().retail, c = card('fuel-retail', 'Giá bán lẻ xăng dầu trong nước theo kỳ điều hành', '', A('https://home.petrolimex.com.vn/ndi/thong-cao-bao-chi.html', 'Petrolimex · thông cáo giá từng kỳ') + '; ' + MOIT + ' (giá tối đa kỳ 26/11/2026)', 320), bar = c.querySelector('.pw-fuel-bar'); let ch;
    const ceil = rows('domestic').filter(r => r.metric === 'retail_price_ceiling');
    const COL = {e5: ['Xăng E5 RON 92-II', C.ron92, 'E5RON92'], ron95: ['Xăng E10 RON 95-III', C.ron95, 'E10RON95-III'], diesel: ['Dầu DO 0,05S-II', C.diesel, 'DO 0.05S']};
    const draw = () => {
      const ax = axisDates(), first = rt[0].date, last = rt.at(-1).date;
      const step = k => ({label: COL[k][0] + ' · Vùng 1 Petrolimex', data: ax.map(d => { if (d < first) return null; const x = rt.filter(r => r.date <= d).at(-1); return d > last ? null : x[k]; }), borderColor: COL[k][1], backgroundColor: COL[k][1], borderWidth: 2.2, pointRadius: 0, stepped: 'after', spanGaps: true});
      const pts = k => ({label: COL[k][0] + ' · giá tối đa Bộ Công Thương', data: ax.map(d => ceil.find(r => r.period === d && r.product === COL[k][2])?.value ?? null), borderColor: COL[k][1], backgroundColor: '#fff', borderWidth: 2, pointRadius: 6, pointStyle: 'rectRot', showLine: false});
      if (ch) ch.destroy();
      c.querySelector('.chart-sub').textContent = `đồng/lít · giá Vùng 1 của Petrolimex giữ nguyên đến kỳ sau (${rt.length} kỳ từ ${dmy(first)}); điểm rỗng là giá tối đa Bộ Công Thương kỳ 26/11, không phải giá vùng của Petrolimex; chưa có chuỗi trước ${dmy(first)}`;
      ch = new Chart(c.querySelector('canvas'), {type: 'line', data: {labels: ax.map(dm), datasets: [...Object.keys(COL).map(step), ...Object.keys(COL).map(pts)]}, options: opts({u: 'đ/lít', t: 'đồng/lít', legend: true, cb: {title: i => dmy(ax[i[0].dataIndex]), label: x => { const v = x.parsed.y, i = x.dataIndex, prev = x.dataset.data.slice(0, i).reverse().find(q => q != null && q !== v); return x.parsed.y == null ? '' : ` ${x.dataset.label}: ${nf(v)} đ/lít${prev != null ? ` · ${v - prev >= 0 ? '+' : ''}${nf(v - prev)} so kỳ trước` : ''}`; }}})});
      bar.innerHTML = ''; rangeBar(bar); csvBtn(bar, 'fuel_domestic_prices', ['domestic']);
    };
    redraws.push(() => window.Chart && draw()); if (window.Chart) draw(); return c;
  }

  /* ---------- nhóm 03: quỹ BOG và thuế ---------- */
  function bogCard() {
    const R = rows('components'), b = R.filter(r => r.metric === 'bog_contribution'), tx = R.filter(r => r.metric === 'excise_tax');
    if (!b.length) return null;
    const c = card('fuel-bog', 'Trích lập Quỹ bình ổn giá và thuế tiêu thụ đặc biệt', `đồng/lít (mazut: đồng/kg) · mức trích lập kỳ ${dmy(b[0].period)}; chưa đủ cấu phần để dựng waterfall giá bán lẻ nên chỉ hiện các cấu phần có số công bố`, MOIT + ' · công văn 10094/BCT-TTTN', 300);
    if (window.Chart) new Chart(c.querySelector('canvas'), {type: 'bar', data: {labels: b.map(r => `${r.product}${/kg/.test(r.unit) ? ' (đ/kg)' : ' (đ/lít)'}`), datasets: [{label: 'Trích lập quỹ BOG', data: b.map(r => r.value), backgroundColor: C.plx, borderWidth: 0}]}, options: opts({legend: false, u: '', zero: true, t: 'đồng', cb: {label: x => ` ${nf(x.parsed.y)} ${b[x.dataIndex].unit}${b[x.dataIndex].note ? ' · ' + b[x.dataIndex].note : ''}`}})});
    const tl = el('div', 'pw-fuel-tl'); tl.style.cssText = 'margin-top:8px;font-size:13px;color:#3B4256;border-top:1px dashed #C9CEE0;padding-top:6px';
    tl.innerHTML = tx.map(r => `<div><b>${dmy(r.period)}</b> · thuế tiêu thụ đặc biệt ${r.product === 'gasoline' ? 'xăng' : r.product}: ${nf(r.value)}% · ${r.note}</div>`).join('');
    c.insertBefore(tl, c.querySelector('.pw-src')); csvBtn(c.querySelector('.pw-fuel-bar'), 'fuel_components', 'components'); return c;
  }

  function mount(host) {
    if (!host || !F() || host.querySelector('#fuel-imp-card')) return;
    const wrap = el('div', 'fuel-cards'); wrap.style.display = 'none'; host.append(wrap);
    [importCard(), priceCard(), balCard(), volCard(), mixCard(), storeCard(), netCard(), worldCard(), retailCard(), bogCard()].forEach(x => x && wrap.append(x));
  }
  window.FuelTracker = {mount, kpi};
})();
