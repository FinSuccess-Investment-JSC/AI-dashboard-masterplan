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
    if (key === 'net') { const S = f.supply?.rows?.filter(x => x.net != null) || []; const a = S.at(-1); if (!a) return null; const p = S.find(x => x.m === (+a.m.slice(0, 4) - 1) + a.m.slice(4)), y = p ? (a.net / p.net - 1) * 100 : null;
      return tile('Nguồn cung xăng dầu ròng', nf(a.net), y == null ? 'sản xuất + nhập khẩu − xuất khẩu' : `${arrow(y)} ${sgn(y)}% so cùng kỳ`, `nghìn tấn · ${lab(a.m)} · ${A('https://www.nso.gov.vn/', 'NSO')}, ${A('https://www.customs.gov.vn/', 'Hải quan')}`); }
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

  /* ---------- 08/12/2026 · 5.2 nhập khẩu + giá nhập khẩu trong một card (thay #fuel-imp-card, #fuel-ipx-card) ---------- */
  const seg = (bar, items, cur, fn, col) => items.forEach(([k, t]) => bar.append(chip(t, k === cur, () => fn(k), col)));
  const sum = xs => xs.reduce((a, x) => a + x, 0);
  const ymBack = (m, k) => { const t = +m.slice(0, 4) * 12 + +m.slice(5) - 1 - k; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`; };
  const pgNote = (c, t) => { const n = el('div', 'pg-note', t); n.style.cssText = 'font-size:12.5px;color:#6B7392;margin:6px 0 0'; c.insertBefore(n, c.querySelector('.pw-src')); };
  const yAx = (t, o = {}) => Object.assign({beginAtZero: !!o.zero, grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392', callback: v => nf(v, o.d || 0)}, title: {display: true, text: t, color: '#6B7392'}}, o.pos ? {position: o.pos, grid: {display: false}} : {});
  function importPriceCard() {
    const c = card('fuel-impx', 'Nhập khẩu xăng dầu thành phẩm: lượng và đơn giá', '', CUS, 330), cv = c.querySelector('canvas'), bar = c.querySelector('.pw-fuel-bar');
    let ch, mode = 'm', from = 2019;
    const all = series(), last = all.at(-1), idx = new Map(all.map((r, i) => [r.m, i]));
    const ttm = (i, k) => { const w = all.slice(Math.max(0, i - 11), i + 1); return w.length < 12 || w[0].m !== ymBack(all[i].m, 11) ? null : sum(w.map(x => x[k])); };
    const draw = () => {
      if (ch) ch.destroy(); let cfg, sub;
      const s = all.filter(r => +r.m.slice(0, 4) >= from), L = s.map(r => lab(r.m));
      if (mode === 'm' || mode === 'val') {
        const q = mode === 'm';
        sub = `${q ? 'nghìn tấn (cột) · USD/tấn (đường, trục phải)' : 'triệu USD'} · ${lab(last.m)}: ${nf(last.qty_kt)} nghìn tấn, ${nf(last.value)} triệu USD, đơn giá ${nf(last.price)} USD/tấn`;
        const ds = [{type: 'bar', label: q ? 'Lượng (nghìn tấn)' : 'Kim ngạch (triệu USD)', data: s.map(r => q ? r.qty_kt : r.value), backgroundColor: q ? C.ink : C.teal, borderWidth: 0, yAxisID: 'y', order: 2}];
        if (q) ds.push({type: 'line', label: 'Đơn giá (USD/tấn)', data: s.map(r => r.price), borderColor: '#7C3AED', backgroundColor: '#7C3AED', borderWidth: 2, pointRadius: 0, tension: .2, yAxisID: 'y2', order: 1, spanGaps: false});
        cfg = {type: 'bar', data: {labels: L, datasets: ds}, options: opts({d: 0, legend: q, scales: Object.assign({y: yAx(q ? 'nghìn tấn' : 'triệu USD', {zero: true})}, q ? {y2: yAx('USD/tấn', {pos: 'right'})} : {})})};
      } else if (mode === 'yoy') {
        sub = '% so cùng kỳ năm trước · cột: lượng nhập khẩu; đường: đơn giá';
        const y = k => s.map(r => yoy(all, idx.get(r.m), k)), yq = y('qty_kt');
        cfg = {type: 'bar', data: {labels: L, datasets: [{type: 'bar', label: 'Lượng', data: yq, backgroundColor: yq.map(v => (v ?? 0) >= 0 ? C.ink : C.oil), borderWidth: 0, order: 2},
          {type: 'line', label: 'Đơn giá', data: y('price'), borderColor: '#7C3AED', backgroundColor: '#7C3AED', borderWidth: 2, pointRadius: 0, order: 1, spanGaps: false}]}, options: opts({d: 1, u: '%', t: '% so cùng kỳ'})};
      } else if (mode === 'ttm') {
        sub = 'tổng 12 tháng gần nhất · lượng (nghìn tấn, trục trái); đơn giá 12 tháng = trị giá ÷ lượng (USD/tấn, trục phải)';
        const q = s.map(r => ttm(idx.get(r.m), 'qty_kt')), v = s.map(r => ttm(idx.get(r.m), 'value'));
        cfg = {type: 'line', data: {labels: L, datasets: [{label: 'Lượng 12 tháng (nghìn tấn)', data: q, borderColor: C.ink, backgroundColor: C.ink, borderWidth: 2.2, pointRadius: 0, yAxisID: 'y', spanGaps: false},
          {label: 'Đơn giá 12 tháng (USD/tấn)', data: q.map((x, i) => x && v[i] != null ? v[i] / x * 1000 : null), borderColor: '#7C3AED', backgroundColor: '#7C3AED', borderWidth: 2, pointRadius: 0, yAxisID: 'y2', spanGaps: false}]},
          options: opts({d: 0, scales: {y: yAx('nghìn tấn'), y2: yAx('USD/tấn', {pos: 'right'})}})};
      } else if (mode === 'ytd') {
        const mm = +last.m.slice(5), ys = [...new Set(all.map(r => r.m.slice(0, 4)))].filter(y => +y >= from);
        const d = ys.map(y => { const w = all.filter(r => r.m.slice(0, 4) === y && +r.m.slice(5) <= mm); return w.length === mm ? {q: sum(w.map(r => r.qty_kt)), v: sum(w.map(r => r.value))} : null; });
        sub = `lũy kế ${mm} tháng đầu mỗi năm · lượng (nghìn tấn) và đơn giá bình quân lũy kế (USD/tấn); năm thiếu tháng để trống`;
        cfg = {type: 'bar', data: {labels: ys.map(y => `${mm}T/${y}`), datasets: [{type: 'bar', label: 'Lượng lũy kế (nghìn tấn)', data: d.map(x => x?.q ?? null), backgroundColor: C.ink, borderWidth: 0, yAxisID: 'y', order: 2},
          {type: 'line', label: 'Đơn giá lũy kế (USD/tấn)', data: d.map(x => x ? x.v / x.q * 1000 : null), borderColor: '#7C3AED', backgroundColor: '#7C3AED', borderWidth: 2, pointRadius: 4, yAxisID: 'y2', order: 1, spanGaps: false}]},
          options: opts({d: 0, cb: {label: x => { const i = x.dataIndex, p = i ? d[i - 1] : null, cur = d[i]; return ` ${x.dataset.label}: ${nf(x.parsed.y)}${x.datasetIndex === 0 && p && cur ? ` · ${sgn((cur.q / p.q - 1) * 100)}% so cùng kỳ` : ''}`; }}, scales: {y: yAx('nghìn tấn', {zero: true}), y2: yAx('USD/tấn', {pos: 'right'})}})};
      } else {  // mùa vụ: lượng theo tháng, mỗi năm một đường
        const ys = [...new Set(all.map(r => r.m.slice(0, 4)))].filter(y => +y >= Math.max(from, 2019)), pal = ['#D9DDEA', '#C9CEE0', '#AEB6D6', '#8997D6', '#6D7CC9', '#59C5C8', '#3a8f92', C.oil, C.ink];
        const col = j => pal[Math.max(0, pal.length - ys.length + j)];
        sub = 'nghìn tấn · lượng nhập khẩu theo tháng trong năm, mỗi đường một năm (năm gần nhất đậm)';
        cfg = {type: 'line', data: {labels: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'], datasets: ys.map((y, j) => ({label: y, data: Array.from({length: 12}, (_, k) => all.find(r => r.m === `${y}-${String(k + 1).padStart(2, '0')}`)?.qty_kt ?? null), borderColor: col(j), backgroundColor: col(j), borderWidth: j === ys.length - 1 ? 3 : 1.6, pointRadius: j === ys.length - 1 ? 3 : 0, spanGaps: false}))}, options: opts({d: 0, u: 'nghìn tấn', t: 'nghìn tấn'})};
      }
      c.querySelector('.chart-sub').textContent = sub;
      ch = new Chart(cv, cfg);
      bar.innerHTML = '';
      seg(bar, [['m', 'Tháng'], ['yoy', 'So cùng kỳ'], ['ytd', 'Lũy kế năm'], ['ttm', '12 tháng'], ['sea', 'Mùa vụ'], ['val', 'Kim ngạch']], mode, k => { mode = k; draw(); }, C.ink);
      bar.append(el('span', '', '·'));
      seg(bar, [[2015, 'Từ 2015'], [2019, 'Từ 2019'], [2023, 'Từ 2023']], from, y => { from = y; draw(); }, '#3a8f92');
    };
    pgNote(c, 'Đơn giá = trị giá ÷ lượng cả nhóm xăng dầu, không phải giá vốn doanh nghiệp. 2015–2018: lượng suy từ trị giá (WiData).');
    if (window.Chart) draw();
    return c;
  }

  /* ---------- 08/12/2026 · 5.1 cân đối nguồn cung: sản xuất + nhập khẩu − xuất khẩu (nghìn tấn) ---------- */
  const NSO = A('https://www.nso.gov.vn/', 'Cục Thống kê') + ' (sản xuất "Xăng, dầu"; xuất khẩu xăng dầu, biểu số liệu tháng)';
  function supplyCard() {
    const S = F().supply; if (!S || !S.rows?.some(r => r.net != null)) return null;
    const R = S.rows, c = card('fuel-supply', 'Cân đối nguồn cung xăng dầu Việt Nam', '', `${NSO}; ${A('https://www.customs.gov.vn/', 'Cục Hải quan')} (nhập khẩu)`, 340), bar = c.querySelector('.pw-fuel-bar');
    let ch, mode = 'm', from = 2023;
    const lastF = R.filter(r => r.net != null).at(-1);
    // Năm: mỗi vế chỉ cộng khi đủ 12 tháng của vế đó; nguồn cung ròng chỉ khi đủ cả ba vế (không cộng năm thiếu tháng).
    const yrs = () => [...new Set(R.map(r => r.m.slice(0, 4)))].filter(y => R.filter(r => r.m.slice(0, 4) === y && r.prod != null && r.imp != null).length === 12);
    const agg = rs => { const t = k => rs.length === 12 && rs.every(r => r[k] != null) ? sum(rs.map(r => r[k])) : null; return {prod: t('prod'), imp: t('imp'), exp: t('exp'), net: t('net')}; };
    const stackDs = (d, pts) => [
      {type: 'bar', label: 'Sản xuất trong nước', data: d.map(x => x?.prod ?? null), backgroundColor: C.plx, borderWidth: 0, stack: 's', order: 2},
      {type: 'bar', label: 'Nhập khẩu', data: d.map(x => x?.imp ?? null), backgroundColor: C.ink, borderWidth: 0, stack: 's', order: 2},
      {type: 'bar', label: 'Xuất khẩu (trừ)', data: d.map(x => x?.exp != null ? -x.exp : null), backgroundColor: C.oil, borderWidth: 0, stack: 's', order: 2},
      {type: 'line', label: 'Nguồn cung ròng', data: d.map(x => x?.net ?? null), borderColor: '#1F2A5C', backgroundColor: '#1F2A5C', borderWidth: 2.2, pointRadius: 3, pointHoverRadius: 5, order: 1, spanGaps: false, stack: 'net'}];
    const draw = () => {
      if (ch) ch.destroy(); let L, d, sub, cfg;
      const s = R.filter(r => +r.m.slice(0, 4) >= from && r.m <= lastF.m);
      if (mode === 'm' || mode === 'ttm' || mode === 'y') {
        if (mode === 'm') { L = s.map(r => lab(r.m)); d = s; sub = `nghìn tấn/tháng · ${lab(lastF.m)}: sản xuất ${nf(lastF.prod)}, nhập khẩu ${nf(lastF.imp)}, xuất khẩu ${nf(lastF.exp)} → nguồn cung ròng ${nf(lastF.net)}`; }
        else if (mode === 'ttm') { L = s.map(r => lab(r.m)); d = s.map(r => { const i = R.indexOf(r); return i >= 11 ? agg(R.slice(i - 11, i + 1)) : null; }); sub = 'nghìn tấn, tổng 12 tháng gần nhất; mỗi vế chỉ tính khi đủ 12 tháng'; }
        else { L = yrs(); d = L.map(y => agg(R.filter(r => r.m.slice(0, 4) === y))); sub = 'nghìn tấn/năm · năm đủ 12 tháng sản xuất và nhập khẩu; xuất khẩu và nguồn cung ròng chỉ hiện khi đủ 12 tháng số đã kiểm chéo'; }
        cfg = {type: 'bar', data: {labels: L, datasets: stackDs(d, mode === 'y')}, options: opts({stack: true, d: 0, u: 'nghìn tấn', t: 'nghìn tấn', cb: {label: x => { const r = d[x.dataIndex]; return ` ${x.dataset.label}: ${nf(Math.abs(x.parsed.y))}${mode === 'm' && x.datasetIndex === 0 && r?.prod_st ? ` (${{uoc_tinh: 'NSO ước tính', so_bo: 'NSO sơ bộ', nso_cung_ky: 'NSO tính lại khi so cùng kỳ'}[r.prod_st] || ''})` : ''}${mode === 'm' && x.datasetIndex === 2 && r?.exp_src ? (r.exp_src === 'customs' ? ' (Hải quan)' : ' (NSO sơ bộ)') : ''}`; }}})};
      } else {  // tỷ trọng nhập khẩu: cùng đơn vị tấn, cùng nhóm "xăng, dầu"
        L = s.map(r => lab(r.m));
        const w = s.map(r => { const i = R.indexOf(r), win = R.slice(i - 11, i + 1); return i >= 11 && win.every(x => x.prod != null && x.imp != null) ? win : null; });
        sub = '% · nhập khẩu ÷ (sản xuất + nhập khẩu) theo tháng; đường: tổng 12 tháng khi đủ 12 tháng liên tiếp; cùng đơn vị tấn và nhóm "xăng, dầu"';
        cfg = {type: 'bar', data: {labels: L, datasets: [{type: 'bar', label: 'Tháng', data: s.map(r => r.prod != null && r.imp != null ? r.imp / (r.prod + r.imp) * 100 : null), backgroundColor: '#AEB6D6', borderWidth: 0, order: 2},
          {type: 'line', label: '12 tháng', data: w.map(x => x ? sum(x.map(r => r.imp)) / sum(x.map(r => r.prod + r.imp)) * 100 : null), borderColor: C.ink, backgroundColor: C.ink, borderWidth: 2.2, pointRadius: 3, order: 1, spanGaps: false}]}, options: opts({d: 1, u: '%', t: '% tổng nguồn', zero: true})};
      }
      c.querySelector('.chart-sub').textContent = sub;
      ch = new Chart(c.querySelector('canvas'), cfg);
      bar.innerHTML = ''; seg(bar, [['m', 'Tháng'], ['sh', 'Tỷ trọng nhập khẩu']].concat(yrs().length ? [['y', 'Năm']] : []), mode, k => { mode = k; draw(); }, C.plx);
      if (mode !== 'y') { bar.append(el('span', '', '·')); seg(bar, [[2019, 'Từ 2019'], [2023, 'Từ 2023']], from, y => { from = y; draw(); }, '#3a8f92'); }
    };
    const ro = rows('market').find(r => r.metric === 'refinery_output' && r.unit === 'triệu tấn'), roY = ro && R.filter(r => r.m.slice(0, 4) === ro.period && r.prod != null);
    const roTxt = ro && roY.length === 12 ? ` Sản lượng NSO ${ro.period} (${nf(sum(roY.map(r => r.prod)) / 1000, 2)} triệu tấn) rộng hơn số hai nhà máy lọc dầu (${nf(ro.value, 2)} triệu tấn).` : '';
    pgNote(c, `Nguồn cung ròng = sản xuất + nhập khẩu − xuất khẩu, chưa trừ tồn kho. Sản xuất theo NSO (tháng mới nhất là ước tính), nhập khẩu theo Hải quan; thiếu một vế thì để trống.${roTxt}`);
    if (window.Chart) draw(); return c;
  }

  /* ---------- 08/12/2026 · 5.6 chỉ báo nhu cầu (YoY), không phải sản lượng tiêu thụ ---------- */
  const DEM_COL = {road_tkm: C.ink, road_t: '#8997D6', road_paxkm: C.teal, air_pax: '#7C3AED', iip_mfg: C.ron92, vama: C.oil};
  const DEM_SHORT = {road_tkm: 'Luân chuyển hàng hóa đường bộ', road_t: 'Hàng hóa đường bộ (tấn)', road_paxkm: 'Luân chuyển hành khách đường bộ', air_pax: 'Khách hàng không', iip_mfg: 'IIP chế biến, chế tạo', vama: 'Doanh số ô tô (VAMA)'};
  function demandCard() {
    const D = F().demand; if (!D || !Object.keys(D).length) return null;
    const keys = Object.keys(D), on = {road_tkm: 1, air_pax: 1, iip_mfg: 1}, c = card('fuel-demand', 'Chỉ báo nhu cầu nhiên liệu trong nước', '', `${A('https://www.nso.gov.vn/', 'Cục Thống kê')} (vận tải, hàng không, IIP); ${A('https://vama.org.vn/', 'VAMA')} (doanh số ô tô)`, 330), bar = c.querySelector('.pw-fuel-bar');
    let ch, from = 2023;
    const draw = () => {
      if (ch) ch.destroy();
      const sel = keys.filter(k => on[k]), ms = [...new Set(keys.flatMap(k => Object.keys(D[k].yoy)))].filter(m => +m.slice(0, 4) >= from).sort();
      const ds = sel.map(k => ({label: DEM_SHORT[k] || D[k].name, data: ms.map(m => D[k].yoy[m] ?? null), borderColor: DEM_COL[k] || C.ink, backgroundColor: DEM_COL[k] || C.ink, borderWidth: 2, pointRadius: 0, spanGaps: false}));
      c.querySelector('.chart-sub').textContent = '% so cùng kỳ năm trước theo tháng · chỉ báo hoạt động đi cùng nhu cầu nhiên liệu, không phải sản lượng tiêu thụ xăng dầu';
      ch = new Chart(c.querySelector('canvas'), {type: 'line', data: {labels: ms.map(lab), datasets: ds}, options: opts({d: 1, u: '%', t: '% so cùng kỳ', cb: {label: x => ` ${x.dataset.label}: ${sgn(x.parsed.y)}% (${D[sel[x.datasetIndex]].basis})`}})});
      bar.innerHTML = ''; keys.forEach(k => bar.append(chip(DEM_SHORT[k] || D[k].name, !!on[k], () => { on[k] = on[k] ? 0 : 1; draw(); }, DEM_COL[k] || C.ink)));
      bar.append(el('span', '', '·')); seg(bar, [[2019, 'Từ 2019'], [2023, 'Từ 2023'], [2025, 'Từ 2025']], from, y => { from = y; draw(); }, '#3a8f92');
    };
    pgNote(c, '% so cùng kỳ theo NSO và VAMA (số ước tính); không dùng để suy ra lượng xăng dầu tiêu thụ.');
    if (window.Chart) draw(); return c;
  }

  /* ---------- 08/12/2026 · 5.13 biên gộp hợp nhất PLX, OIL; 5.14 số dư Quỹ BOG tại doanh nghiệp ---------- */
  function marginCard() {
    const f = F().fin; if (!f?.PLX?.revenue) return null;
    const P = f.periods, c = card('fuel-margin', 'Biên lợi nhuận gộp Petrolimex và PVOIL', '', 'BCTC hợp nhất theo quý (WiData) · cùng bộ số tab Tài chính ngành', 320), bar = c.querySelector('.pw-fuel-bar');
    let ch, mode = 'gm', from = 2019;
    const qL = p => `Q${p.slice(5)}/${p.slice(2, 4)}`;
    const draw = () => {
      if (ch) ch.destroy();
      const ix = P.map((p, i) => i).filter(i => +P[i].slice(0, 4) >= from), L = ix.map(i => qL(P[i]));
      const val = (t, i) => { const r = f[t].revenue, g = f[t].gross;
        if (mode === 'gp') return g[i] ?? null;
        if (mode === 'gm') return r[i] && g[i] != null ? g[i] / r[i] * 100 : null;
        if (i < 3) return null; const R4 = r.slice(i - 3, i + 1), G4 = g.slice(i - 3, i + 1); return R4.concat(G4).some(v => v == null) ? null : sum(G4) / sum(R4) * 100; };
      const ds = [['PLX', 'Petrolimex', C.plx], ['OIL', 'PVOIL', C.oil]].map(([t, n, col]) => ({type: mode === 'gp' ? 'bar' : 'line', label: n, data: ix.map(i => val(t, i)), borderColor: col, backgroundColor: col, borderWidth: mode === 'gp' ? 0 : 2.2, pointRadius: 0, spanGaps: false}));
      const u = mode === 'gp' ? 'tỷ đồng' : '%';
      c.querySelector('.chart-sub').textContent = `${mode === 'gp' ? 'lợi nhuận gộp, tỷ đồng/quý' : mode === 'gm' ? '% · lợi nhuận gộp ÷ doanh thu thuần theo quý' : '% · biên gộp 12 tháng (tổng 4 quý)'}; hợp nhất toàn doanh nghiệp, gồm cả mảng ngoài xăng dầu`;
      ch = new Chart(c.querySelector('canvas'), {type: mode === 'gp' ? 'bar' : 'line', data: {labels: L, datasets: ds}, options: opts({d: mode === 'gp' ? 0 : 1, u, t: u, zero: mode === 'gp'})});
      bar.innerHTML = ''; seg(bar, [['gm', 'Biên gộp quý'], ['ttm', 'Biên gộp 12 tháng'], ['gp', 'Lợi nhuận gộp']], mode, k => { mode = k; draw(); }, C.plx);
      bar.append(el('span', '', '·')); seg(bar, [[2018, 'Từ 2018'], [2022, 'Từ 2022']], from, y => { from = y; draw(); }, '#3a8f92');
    };
    pgNote(c, 'Biên gộp hợp nhất gồm lãi/lỗ tồn kho và các mảng ngoài xăng dầu; không quy ra lãi gộp/lít.');
    if (window.Chart) draw(); return c;
  }
  function bogBalanceCard() {
    const b = F().bog_balance; if (!b?.periods?.length) return null;
    const L = b.periods.map(p => `Q${p.slice(5)}/${p.slice(2, 4)}`), k = b.periods.length - 1;
    const c = card('fuel-bogbal', 'Số dư Quỹ bình ổn giá tại Petrolimex và PVOIL', `tỷ đồng, cuối quý · ${L[k]}: Petrolimex ${nf(b.PLX[k])}, PVOIL ${nf(b.OIL[k])}; số âm là quỹ đã chi vượt phần trích lập`, 'WiData · BCTC hợp nhất, khoản mục Quỹ bình ổn giá', 300);
    if (window.Chart) new Chart(c.querySelector('canvas'), {type: 'bar', data: {labels: L, datasets: [['PLX', 'Petrolimex', C.plx], ['OIL', 'PVOIL', C.oil]].map(([t, n, col]) => ({label: n, data: b[t], backgroundColor: col, borderWidth: 0}))}, options: opts({d: 0, u: 'tỷ đồng', t: 'tỷ đồng', ticks: 12})});
    pgNote(c, 'Số dư cuối kỳ trên bảng cân đối từng doanh nghiệp, không phải số dư Quỹ toàn quốc.');
    return c;
  }

  /* ---------- nhóm 02: cung – cầu 2025 ---------- */
  // 18/12/2026: gọn lại — 3 nhóm màu (cầu / tổng nguồn / nguồn từ đâu), nhãn ngắn, số và % so tiêu thụ ghi ngay đầu thanh; sản lượng sản xuất của hai nhà máy đưa vào tooltip (gần bằng số bán nội địa).
  const G = {dem: C.ink, sup: C.teal, src: C.plx, imp: C.oil, inv: C.mazut};
  const BAL = [['consumption', 'Tiêu thụ nội địa', 'Tiêu thụ xăng dầu cả nước (ước thực hiện)', G.dem], ['supply_traders', 'Tổng nguồn (thương nhân đầu mối)', 'Nhập khẩu và mua trong nước theo báo cáo thương nhân đầu mối', G.sup],
    ['supply_production_trade', 'Tổng nguồn (SX + NK − XK)', 'Phương pháp vật chất, khác phạm vi với số thương nhân đầu mối', G.sup],
    ['refinery_domestic_sales', 'Lọc dầu trong nước bán ra', 'Dung Quất và Nghi Sơn bán nội địa', G.src], ['imports', 'Nhập khẩu', 'Nhập khẩu thành phẩm cả nước', G.imp], ['inventory', 'Tồn kho', 'Tồn kho cuối kỳ; không cộng vào nguồn cung khi chưa rõ định nghĩa', G.inv]];
  function balCard() {
    const rs = rows('market').filter(r => r.period === '2025' && r.unit === 'triệu m³/tấn');
    const pick = m => rs.find(r => r.metric === m), data = BAL.map(b => ({b, r: pick(b[0])})).filter(x => x.r);
    if (!data.length) return null;
    const cons = pick('consumption'), ref = pick('refinery_domestic_sales'), out = pick('refinery_output');
    const ttl = cons && ref ? `Lọc dầu trong nước đáp ứng ~${nf(ref.value / cons.value * 100)}% tiêu thụ xăng dầu 2025` : 'Tiêu thụ và tổng nguồn xăng dầu theo Bộ Công Thương';
    const c = card('fuel-bal', ttl, '', A(data[0].r.source_url, 'Bộ Công Thương · làm việc với doanh nghiệp xăng dầu'), 330), bar = c.querySelector('.pw-fuel-bar');
    // 08/12/2026 (5.5): thêm chế độ "Các kỳ" — mỗi loại chỉ tiêu một màu riêng, không thay thế cho nhau; lũy kế và cả năm tách nhóm.
    const H = rows('market').filter(r => r.unit === 'triệu m³/tấn' && ['consumption', 'supply_traders', 'supply_production_trade'].includes(r.metric));
    const PER = [['2023-H1', '6T/2023'], ['2024-H1', '6T/2024'], ['2023-8M', '8T/2023'], ['2024-8M', '8T/2024'], ['2023', 'Năm 2023'], ['2024', 'Năm 2024'], ['2025', 'Năm 2025']].filter(([p]) => H.some(r => r.period === p));
    const KIND = [['consumption', 'Tiêu thụ nội địa (báo cáo của Bộ)', C.ink], ['supply_traders', 'Tổng nguồn thương nhân đầu mối đã cung ứng', C.teal], ['supply_production_trade', 'Tổng nguồn sản xuất + nhập khẩu − xuất khẩu', '#9C8BE3']];
    let ch, mode = 'y25';
    const draw = () => {
      if (ch) ch.destroy();
      if (mode === 'y25') {
        c.querySelector('.chart-title').textContent = ttl;
        c.querySelector('.chart-sub').textContent = 'triệu m³/tấn · ước thực hiện 2025, Bộ Công Thương họp 26/12/2025 · % là so với tiêu thụ nội địa';
        const pct = x => cons && x.b[0] !== 'consumption' && x.b[0] !== 'inventory' ? ` · ${nf(x.r.value / cons.value * 100)}%` : '';
        const vl = {id: 'fuelBalVal', afterDatasetsDraw(chart) { const g = chart.ctx, m = chart.getDatasetMeta(0); g.save(); g.font = '600 12.5px Inter, sans-serif'; g.fillStyle = '#3B4256'; g.textBaseline = 'middle';
          m.data.forEach((e, i) => g.fillText(nf(data[i].r.value, 1) + pct(data[i]), e.x + 6, e.y)); g.restore(); }};
        ch = new Chart(c.querySelector('canvas'), {type: 'bar', data: {labels: data.map(x => x.b[1]), datasets: [{label: 'triệu m³/tấn', data: data.map(x => x.r.value), backgroundColor: data.map(x => x.b[3]), borderWidth: 0, borderRadius: 3, barPercentage: 0.7}]}, plugins: [vl],
          options: Object.assign(opts({legend: false, d: 2, u: 'triệu m³/tấn', cb: {label: ctx => { const x = data[ctx.dataIndex]; return ` ${nf(ctx.parsed.x, 2)} triệu m³/tấn · ${x.b[2]}${x.b[0] === 'refinery_domestic_sales' && out ? ` (sản xuất ${nf(out.value, 2)})` : ''}${T(x.r)}`; }}}), {indexAxis: 'y', layout: {padding: {right: 90}}, scales: {x: {beginAtZero: true, grid: {display: false}, ticks: {display: false}, border: {display: false}}, y: {grid: {display: false}, ticks: {color: '#3B4256'}}}})});
      } else {
        c.querySelector('.chart-title').textContent = 'Tiêu thụ và tổng nguồn xăng dầu theo các kỳ';
        c.querySelector('.chart-sub').textContent = 'triệu m³/tấn · các kỳ Bộ Công Thương công bố; lũy kế 6 và 8 tháng không so với cả năm; kỳ không có số để trống';
        const ds = KIND.map(([m, n, col]) => { const rr = PER.map(([p]) => H.find(r => r.period === p && r.metric === m) || null); return {label: n, data: rr.map(r => r?.value ?? null), backgroundColor: col, borderWidth: 0, _r: rr}; });
        ch = new Chart(c.querySelector('canvas'), {type: 'bar', data: {labels: PER.map(x => x[1]), datasets: ds}, options: opts({d: 2, u: 'triệu m³/tấn', t: 'triệu m³/tấn', zero: true, cb: {label: x => { const r = x.dataset._r[x.dataIndex]; return r ? ` ${x.dataset.label}: ${nf(r.value, 2)}${T(r)}` : ''; }}})});
      }
      bar.innerHTML = ''; seg(bar, [['y25', 'Năm 2025 chi tiết'], ['hist', 'Các kỳ']], mode, k => { mode = k; draw(); }, C.ink);
      if (mode === 'y25') [['Cầu', G.dem], ['Tổng nguồn', G.sup], ['Lọc dầu trong nước', G.src], ['Nhập khẩu', G.imp], ['Tồn kho', G.inv]].forEach(([t, col]) => bar.append(el('span', '', `<i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${col};margin:0 4px 0 6px"></i>${t}`)));
      csvBtn(bar, 'fuel_market', 'market');
    };
    pgNote(c, 'Các thanh khác phạm vi, không cộng với nhau. Chưa có số kế hoạch phân giao.');
    if (window.Chart) draw(); return c;
  }

  /* ---------- nhóm 02: sản lượng PLX, OIL ---------- */
  function volCard() {
    const V = rows('volumes').filter(r => /^\d{4}$/.test(r.period) && r.value != null && r.chart);
    const modes = {total: ['Tổng sản lượng', 'sales_total'], dom: ['Nội địa', 'sales_domestic'], ret: ['Bán lẻ', 'sales_retail'], intl: ['Quốc tế (PLX)', 'sales_international']};
    const years = [...new Set(V.map(r => r.period))].sort(), c = card('fuel-vol', 'Sản lượng xăng dầu của Petrolimex và PVOIL', '', A('https://www.pvoil.com.vn/bao-cao-thuong-nien', 'Báo cáo thường niên Petrolimex, PVOIL') + ' · số công bố, không tự tính thị phần'), bar = c.querySelector('.pw-fuel-bar');
    let ch, mode = 'total', gr = 0;
    const get = (ent, m, y) => { const f = V.find(r => r.entity === ent && r.metric === m && r.period === y); return f ? {v: inMil(f), r: f} : null; };
    const draw = () => {
      const m = modes[mode][1], g1 = (e, y) => { const a = get(e, m, y), b = get(e, m, String(+y - 1)); return a && b ? (a.v / b.v - 1) * 100 : null; };
      const ds = [['PLX', 'Petrolimex', C.plx], ['OIL', 'PVOIL', C.oil]].map(([e, n, col]) => ({label: n, data: years.map(y => gr ? g1(e, y) : get(e, m, y)?.v ?? null), backgroundColor: col, borderWidth: 0}));
      c.querySelector('.chart-sub').textContent = `${gr ? '% so năm trước' : 'triệu m³/tấn'} · ${mode === 'total' ? 'tổng sản lượng; phạm vi PLX gồm quốc tế và tái xuất, OIL toàn hệ thống' : mode === 'dom' ? 'bán nội địa theo số công bố' : mode === 'intl' ? 'Petrolimex bán ra quốc tế (ngoài Việt Nam), PVOIL không công bố riêng' : 'bán lẻ theo kênh phân phối, không cộng thêm vào phân loại theo địa lý'}; số liệu cấp tập đoàn (hợp nhất) theo báo cáo thường niên, năm không có số công bố để trống`;
      if (ch) ch.destroy();
      ch = new Chart(c.querySelector('canvas'), {type: 'bar', data: {labels: years, datasets: ds}, options: opts({d: gr ? 1 : 2, u: gr ? '%' : 'triệu m³/tấn', t: gr ? '% so năm trước' : 'triệu m³/tấn', zero: true, cb: {label: x => { if (gr) return ` ${x.dataset.label}: ${sgn(x.parsed.y)}% so năm trước`; const e = x.datasetIndex ? 'OIL' : 'PLX', cur = get(e, m, years[x.dataIndex]), pr = get(e, m, String(+years[x.dataIndex] - 1)); return ` ${x.dataset.label}: ${nf(x.parsed.y, 2)}${T(cur.r)}${pr ? ` · ${sgn((cur.v / pr.v - 1) * 100)}% so năm trước` : ''}`; }}})});
      bar.innerHTML = ''; Object.entries(modes).forEach(([k, [t]]) => bar.append(chip(t, k === mode, () => { mode = k; draw(); }, C.plx)));
      bar.append(el('span', '', '·')); bar.append(chip('Tăng trưởng %', !!gr, () => { gr = gr ? 0 : 1; draw(); }, '#3a8f92')); csvBtn(bar, 'fuel_volumes', 'volumes');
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
      } else if (mode === 'geo100') {
        const parts = [['sales_domestic', 'Nội địa', C.plx], ['sales_international', 'Quốc tế', '#9C8BE3'], ['sales_reexport_transit', 'Tái xuất, chuyển khẩu', '#C9CEE0']];
        const okY = ys.filter(y => parts.every(([m]) => g('PLX', m, y)));  // chỉ năm đủ ba nhóm, để tổng 100% đúng nghĩa
        c.querySelector('.chart-sub').textContent = `% tổng sản lượng PLX theo địa lý · chỉ năm công bố đủ ba nhóm (${okY.join(', ') || 'chưa có'})`;
        cfg = {type: 'bar', data: {labels: okY, datasets: parts.map(([m, n, col]) => ({label: n, data: okY.map(y => g('PLX', m, y).value / parts.reduce((a, [q]) => a + g('PLX', q, y).value, 0) * 100), backgroundColor: col, borderWidth: 0}))}, options: opts({stack: true, d: 1, u: '%', t: '%', scales: {y: {stacked: true, max: 100, grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392'}}}})};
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
      bar.innerHTML = ''; [['geo', 'Theo địa lý'], ['geo100', '100% theo địa lý'], ['retail', 'Tỷ trọng bán lẻ'], ['share', 'Thị phần']].forEach(([k, t]) => bar.append(chip(t, k === mode, () => { mode = k; draw(); }, C.plx))); csvBtn(bar, 'fuel_volumes', 'volumes');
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
    // 08/12/2026: gộp chế độ "Tăng ròng" (thẻ #fuel-net-card cũ) vào cùng card.
    const bar = c.querySelector('.pw-fuel-bar'), sn = s.filter(r => r.period !== '2025-04');
    const net = sn.slice(1).map((r, i) => ({l: r.period === '2026-H1' ? '6T/2026 so cuối 2025' : r.period === '2026-9M' ? 'Quý 3/2026' : `Năm ${r.period}`, v: r.value - sn[i].value}));
    let ch, mode = 'lvl';
    const draw = () => {
      if (ch) ch.destroy();
      const lv = mode === 'lvl';
      c.querySelector('.chart-sub').textContent = lv ? `cửa hàng · mới nhất ${SL[s.at(-1).period]}: ${nf(s.at(-1).value)}; số 2021 có hai giá trị lệch nhau (610 và 611) nên chưa đưa lên chart` : 'cửa hàng · chênh lệch giữa hai mốc liên tiếp có số công bố; kỳ ngắn hơn một năm nên không so trực tiếp với năm';
      ch = lv ? new Chart(c.querySelector('canvas'), {type: 'line', data: {labels: s.map(r => SL[r.period]), datasets: [{label: 'PVOIL · cửa hàng trực thuộc', data: s.map(r => r.value), borderColor: C.oil, backgroundColor: C.oil, borderWidth: 2.5, pointRadius: 5}]}, options: opts({legend: false, u: 'cửa hàng', t: 'cửa hàng', cb: {label: x => ` ${nf(x.parsed.y)} cửa hàng · ${s[x.dataIndex].scope}`}})})
        : new Chart(c.querySelector('canvas'), {type: 'bar', data: {labels: net.map(x => x.l), datasets: [{label: 'Tăng ròng', data: net.map(x => x.v), backgroundColor: C.oil, borderWidth: 0}]}, options: opts({legend: false, u: 'cửa hàng', t: 'cửa hàng', zero: true})});
      bar.innerHTML = ''; seg(bar, [['lvl', 'Số cửa hàng'], ['net', 'Tăng ròng']], mode, k => { mode = k; draw(); }, C.oil); csvBtn(bar, 'fuel_stores', 'stores');
    };
    const plx = rows('stores').filter(r => r.entity === 'PLX'), pn = plx.filter(r => r.metric === 'stores_new').map(r => `${r.period}: ${nf(r.value)}`).join(', '), pt = plx.find(r => r.metric === 'stores_network');
    pgNote(c, `Petrolimex chưa công bố chuỗi số cửa hàng cùng phạm vi${pt ? ` (${pt.period}: hơn ${nf(pt.value)} cửa hàng toàn quốc)` : ''}${pn ? `; cửa hàng mới ${pn}` : ''}.`);
    if (window.Chart) draw(); return c;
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
  const ST = {rng: 'ALL', on: {RON92: 1, RON95: 1, 'DO 0.05S': 1, 'FO 180CST 3.5S': 1}, daily: 1, fo: 0};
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
      // 08/12/2026 (5.10): mazut USD/tấn không vẽ chung trục với xăng, dầu USD/thùng; chọn một nhóm đơn vị mỗi lần.
      const grp = Object.keys(PROD).filter(p => ST.fo ? p.startsWith('FO') : !p.startsWith('FO'));
      const ds = []; grp.forEach(p => { if (!ST.on[p] && !ST.fo) return; const a = line(p, 'a'); a.yAxisID = 'y'; ds.push(a); if (ST.daily) { const d = line(p, 'd', [3, 3]); d.yAxisID = 'y'; ds.push(d); } });
      const lastP = av.map(r => r.period).sort().at(-1), u = ST.fo ? 'USD/tấn' : 'USD/thùng';
      c.querySelector('.chart-sub').textContent = `${ST.fo ? 'USD/tấn · mazut 180CST 3,5S' : 'USD/thùng · xăng RON 92, RON 95, dầu DO 0,05S'} · kỳ gần nhất ${lastP ? dmy(lastP) : '—'}; dầu hỏa không còn giá cơ sở theo Thông tư 21/2026/TT-BCT từ 29/04/2026`;
      if (ch) ch.destroy();
      ch = new Chart(c.querySelector('canvas'), {type: 'line', data: {labels: ax.map(dm), datasets: ds}, options: opts({u: '', d: 1, t: u, legend: true, cb: {title: i => dmy(ax[i[0].dataIndex]), label: x => { const i = x.dataIndex, prev = x.dataset.data.slice(0, i).reverse().find(v => v != null); return ` ${x.dataset.label.replace(' (USD/tấn)', '')}: ${nf(x.parsed.y, 1)} ${u}${prev != null ? ` · ${sgn(x.parsed.y - prev)} so điểm trước` : ''}`; }}})});
      bar.innerHTML = ''; seg(bar, [[0, 'Xăng, dầu (USD/thùng)'], [1, 'Mazut (USD/tấn)']], ST.fo, k => { ST.fo = k; draw(); }, C.ink); bar.append(el('span', '', '·'));
      if (!ST.fo) Object.keys(PROD).filter(p => !p.startsWith('FO')).forEach(p => bar.append(chip(PROD[p][0], !!ST.on[p], () => { ST.on[p] = ST.on[p] ? 0 : 1; redraws.forEach(f => f()); }, PROD[p][1])));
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
    // 09/12/2026: ghi chú ngắn một hai dòng; khung chart giãn theo chiều cao thẻ để hai thẻ cùng hàng khớp đáy
    if (!document.getElementById('fuel-style')) document.head.append(Object.assign(el('style'), {id: 'fuel-style', textContent: 'html.fs-compact .card[id^="fuel-"]>.ct-canvas{flex:1 1 auto;min-height:260px}'}));
    const wrap = el('div', 'fuel-cards'); wrap.style.display = 'none'; host.append(wrap);
    [supplyCard(), importPriceCard(), importCard(), priceCard(), balCard(), demandCard(), volCard(), mixCard(), storeCard(), netCard(), worldCard(), retailCard(), marginCard(), bogBalanceCard(), bogCard()].forEach(x => x && wrap.append(x));
  }
  window.FuelTracker = {mount, kpi};
})();
