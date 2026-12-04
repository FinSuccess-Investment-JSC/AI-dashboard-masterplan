/* Điện · CHP (CTCP Thủy điện Miền Trung): dữ liệu vận hành A Lưới (thủy điện) và Cư Jút (điện mặt trời) — 03/12/2026.
   Dữ liệu: data/hydro-chp.js (scripts/hydro/build_chp.py). Mỗi chỉ tiêu có trạng thái và nguồn riêng; không nội suy tháng từ quý;
   số ước tính/đọc từ biểu đồ/tính từ số khác luôn có nhãn và vẽ nhạt. Dùng ở nhóm Thủy điện (A Lưới) và nhóm Điện mặt trời (Cư Jút). */
(() => {
  'use strict';
  const D = window.HYDRO_CHP;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
  const sg = v => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), 1) + '%' : '—';
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const ST = {reported: 'Công bố trực tiếp', chart_extracted: 'Đọc từ biểu đồ FPTS', derived: 'Tính từ số công bố khác', estimated: 'Ước tính', estimated_zero: 'Ước tính (dừng phát điện)', pre_cod: 'Chưa vận hành thương mại', missing: 'Thiếu số'};
  const SOFT = new Set(['chart_extracted', 'estimated', 'estimated_zero']);  // vẽ nhạt: không phải số công bố trực tiếp
  const YC = {2019: '#C7CCE4', 2020: '#B0B8DA', 2021: '#9AA5D0', 2022: '#7F8CC2', 2023: '#6171C5', 2024: '#2E8B8B', 2025: '#C98A00', 2026: '#861C52'};
  const PL = Object.fromEntries((D?.plants || []).map(p => [p.plant_id, p]));
  const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dim = (y, m) => new Date(y, m, 0).getDate();
  const day = s => new Date(s + 'T00:00:00').getTime() / 864e5;
  const qDays = (y, q) => [1, 2, 3].reduce((s, i) => s + dim(y, 3 * (q - 1) + i), 0);
  const SRC = id => D.sources[id];

  function mount(host, pid) {
    if (!D || !PL[pid]) return;
    const plant = PL[pid], solar = plant.energy_type === 'solar', cod = plant.cod.length === 7 ? plant.cod + '-01' : plant.cod;
    const rows = D.generation.filter(r => r.plant_id === pid), qrows = rows.filter(r => r.frequency === 'quarter'), qmap = Object.fromEntries(qrows.map(r => [r.period, r]));
    const qkeys = qrows.map(r => r.period).sort();
    const yComm = Object.fromEntries(rows.filter(r => r.frequency === 'year' && fin(r.commercial_generation_gwh)).map(r => [r.period, r]));
    const yProd = Object.fromEntries(rows.filter(r => r.frequency === 'year' && fin(r.generation_gwh)).map(r => [r.period, r]));
    const revQ = Object.fromEntries(D.revenue.filter(r => r.plant_id === pid && r.frequency === 'quarter').map(r => [r.period, r]));
    const revY = Object.fromEntries(D.revenue.filter(r => r.plant_id === pid && r.frequency === 'year').map(r => [r.period, r]));
    const state = {c1: 'abs', c3: 'prod', c3y: false, c4: 'year', c6: 'q', c7: 'q', exclude: true, range: 'all'};
    let charts = []; host.innerHTML = '';
    const wrap = el('div', 'chpd'); host.append(wrap);
    wrap.append(el('div', 'chpd-head', `<b>${esc(plant.plant_name)}</b><span>${solar ? 'Điện mặt trời' : 'Thủy điện'} · ${nf(plant.capacity_mw_ac, 0)} MW${solar ? ` AC / ${nf(plant.capacity_mwp_dc, 3)} MWp DC` : ''} · COD ${esc(plant.cod.split('-').reverse().join('/'))} · thiết kế ${nf(plant.design_generation_gwh_per_year, 2)} triệu kWh/năm${plant.regime ? ' · ' + esc(plant.regime) + ', dung tích hữu ích hồ ' + nf(plant.reservoir_useful_capacity_mcm, 1) + ' triệu m³' : ''}</span>`));
    const grid = el('div', 'chpd-grid'); wrap.append(grid);
    const destroy = () => { charts.forEach(c => c.destroy()); charts = []; };

    function card(title, sub, ctl) {
      const c = el('div', 'card pp-card chpd-card'); c.dataset.noRecap = '1';
      c.innerHTML = `<div class="chart-title">${esc(title)}</div>${sub ? `<div class="chart-sub">${esc(sub)}</div>` : ''}<div class="pp-ctl chpd-ctl"></div><div class="chpd-cv"><canvas></canvas></div><div class="source-note"></div>`;
      const bar = c.querySelector('.chpd-ctl'); (ctl || []).forEach(g => bar.append(g)); if (!ctl?.length) bar.remove();
      return {el: c, cv: c.querySelector('canvas'), note: c.querySelector('.source-note')};
    }
    const pills = (items, cur, set, aria) => { const g = el('div', 'chpd-pills'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', aria); items.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.setAttribute('aria-pressed', String(k === cur)); b.addEventListener('click', () => { set(k); draw(); }); g.append(b); }); return g; };
    const opt = {responsive: true, maintainAspectRatio: false, animation: {duration: 200}, interaction: {mode: 'index', intersect: false}};
    const axY = (t, o = {}) => ({grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B'}, title: {display: !!t, text: t, color: '#64748B'}, ...o});
    const axX = (o = {}) => ({grid: {display: false}, ticks: {color: '#64748B', maxRotation: 55, autoSkip: true}, ...o});
    const tint = (hex, a) => { const m = hex.match(/^#(..)(..)(..)$/); return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})`; };
    const mk = (c, cfg) => { c.el.querySelector('.chpd-cv').style.height = (cfg.h || 300) + 'px'; charts.push(new Chart(c.cv, cfg)); grid.append(c.el); };
    const src = (...ids) => 'Nguồn: ' + [...new Set(ids)].map(i => SRC(i)?.document).filter(Boolean).join('; ');
    const metaLines = r => r ? [`Loại sản lượng: ${r.metric_definition}`, `Trạng thái: ${ST[r.data_status] || r.data_status}`, `Nguồn: ${r.source_id}`, ...(r.notes ? [r.notes] : [])] : [];
    const prevQ = k => `${+k.slice(0, 4) - 1}${k.slice(4)}`;
    const qv = k => { const r = qmap[k]; return r && fin(r.generation_gwh) ? r.generation_gwh : null; };
    const yoyQ = k => { const a = qv(k), b = qv(prevQ(k)); return fin(a) && fin(b) && b > 0 && qmap[prevQ(k)].data_status !== 'pre_cod' ? (a / b - 1) * 100 : null; };

    function chart1() {
      const c = card(`Sản lượng điện theo quý — ${plant.plant_name}`, state.c1 === 'abs' ? 'triệu kWh' : '% so cùng quý năm trước', [pills([['abs', 'Sản lượng'], ['yoy', 'Tăng trưởng YoY']], state.c1, k => { state.c1 = k; }, 'Chỉ tiêu')]);
      const vals = qkeys.map(k => state.c1 === 'abs' ? (fin(qv(k)) ? qv(k) : null) : yoyQ(k));
      const col = qkeys.map(k => { const s = qmap[k].data_status; return SOFT.has(s) ? tint('#2938A8', .45) : s === 'derived' ? tint('#2938A8', .75) : '#2938A8'; });
      const o = {...opt, scales: {x: axX(), y: axY(state.c1 === 'abs' ? 'triệu kWh' : '%')}, plugins: {legend: {display: false}, tooltip: {callbacks: {label: i => state.c1 === 'abs' ? `${nf(i.parsed.y, 1)} triệu kWh` : sg(i.parsed.y), afterLabel: i => metaLines(qmap[qkeys[i.dataIndex]])}}}};
      mk(c, {type: 'bar', data: {labels: qkeys.map(k => `${k.slice(4)}/${k.slice(0, 4)}`), datasets: [{data: vals, backgroundColor: col, borderRadius: 2}]}, options: o});
      c.note.textContent = src('S01', 'S04', 'S06') + '. Cột nhạt: số đọc từ biểu đồ hoặc ước tính; chưa có công bố Q4/2026 nên không vẽ.';
    }

    function chart2() {
      const years = [...new Set(qkeys.map(k => +k.slice(0, 4)))], cur = Math.max(...years);
      const full = y => ['Q1', 'Q2', 'Q3', 'Q4'].every(q => fin(qv(`${y}${q}`)) && qmap[`${y}${q}`].data_status !== 'pre_cod');
      const badYear = solar ? 2019 : 2021, hist = years.filter(y => y < cur && full(y) && (state.range === 'all' || y >= cur - 5) && !(state.exclude && y === badYear));
      const c = card('Mùa vụ sản lượng theo quý', `triệu kWh · mỗi năm một đường; đường trung bình tính từ ${hist.length} năm đủ 4 quý${state.exclude ? ` (đã loại ${badYear}${solar ? ': chưa hoạt động đủ 12 tháng' : ': nhà máy dừng phát điện do sự cố'})` : ''}`, [
        pills([['all', 'Tất cả các năm'], ['5y', '5 năm gần nhất']], state.range, k => { state.range = k; }, 'Giai đoạn trung bình'),
        pills([[true, `Loại ${badYear} khỏi trung bình`], [false, `Gồm ${badYear}`]], state.exclude, k => { state.exclude = k; }, 'Năm bất thường')]);
      const Q = ['Q1', 'Q2', 'Q3', 'Q4'], ds = years.map(y => ({label: String(y), data: Q.map(q => { const v = qv(`${y}${q}`); return fin(v) ? v : null; }), borderColor: y === cur ? YC[2026] : tint(YC[y] || '#9AA5D0', .55), backgroundColor: y === cur ? YC[2026] : tint(YC[y] || '#9AA5D0', .55), borderWidth: y === cur ? 3.5 : 1.5, pointRadius: y === cur ? 4 : 2, tension: .2, order: y === cur ? 1 : 3}));
      ds.push({label: 'Trung bình lịch sử', data: Q.map((q, i) => hist.length ? hist.reduce((s, y) => s + qv(`${y}${q}`), 0) / hist.length : null), borderColor: '#111827', borderDash: [6, 4], borderWidth: 2.5, pointRadius: 0, order: 2});
      mk(c, {type: 'line', data: {labels: Q, datasets: ds}, options: {...opt, scales: {x: axX(), y: axY('triệu kWh', {beginAtZero: true})}, plugins: {legend: {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8}}, tooltip: {callbacks: {label: i => `${i.dataset.label}: ${nf(i.parsed.y, 1)}`}}}}});
      c.note.textContent = src('S01', 'S06') + `. Năm ${badYear} vẫn hiển thị số thực tế nhưng mặc định không tính vào trung bình; năm ${cur} chưa đủ 4 quý nên không tính.`;
    }

    function chart3() {
      const src3 = state.c3 === 'prod' ? yProd : yComm, ys = Object.keys(src3).sort();
      const c = card(`Sản lượng điện theo năm — ${plant.plant_name}`, 'triệu kWh · cột; đường là tăng trưởng YoY', [pills([['prod', 'Sản xuất'], ['comm', 'Thương phẩm']], state.c3, k => { state.c3 = k; }, 'Loại sản lượng')]);
      const vals = ys.map(y => src3[y].generation_gwh ?? src3[y].commercial_generation_gwh), yoy = ys.map((y, i) => i && ys[i - 1] === String(+y - 1) ? (vals[i] / vals[i - 1] - 1) * 100 : null);
      const col = ys.map(y => SOFT.has(src3[y].data_status) || src3[y].data_status === 'derived' ? tint('#2938A8', .55) : '#2938A8');
      const o = {...opt, scales: {x: axX(), y: axY('triệu kWh', {beginAtZero: true}), y2: axY('YoY (%)', {position: 'right', grid: {drawOnChartArea: false}})}, plugins: {legend: {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8}}, tooltip: {callbacks: {label: i => i.dataset.yAxisID === 'y2' ? `${i.dataset.label}: ${sg(i.parsed.y)}` : `${i.dataset.label}: ${nf(i.parsed.y, 1)} triệu kWh`, afterLabel: i => i.dataset.yAxisID === 'y2' ? [] : metaLines(src3[ys[i.dataIndex]])}}}};
      mk(c, {type: 'bar', data: {labels: ys, datasets: [{label: state.c3 === 'prod' ? 'Sản lượng sản xuất' : 'Sản lượng thương phẩm', data: vals, backgroundColor: col, borderRadius: 2, order: 2}, {type: 'line', label: 'Tăng trưởng YoY (%)', data: yoy, yAxisID: 'y2', borderColor: '#B8443A', backgroundColor: '#B8443A', borderWidth: 2, pointRadius: 3, order: 1}]}, options: o});
      c.note.textContent = src('S04', 'S06') + '. Dùng số năm công bố chính thức, không cộng lại bốn quý; sản lượng sản xuất và thương phẩm lưu riêng. Số 2025 doanh nghiệp công bố ở dạng làm tròn.';
    }

    function chart4() {
      const H = D.hydrology, ys = Object.keys(H.inflow_m3s_year).sort(), per = H.inflow_m3s_period;
      const c = card('Lưu lượng nước về hồ và sản lượng A Lưới', state.c4 === 'year' ? 'cột: sản lượng thương phẩm (triệu kWh) · đường: lưu lượng bình quân năm (m³/s)' : 'lưu lượng bình quân bán niên/quý (m³/s)', [pills([['year', 'Theo năm'], ['per', 'Bán niên / quý']], state.c4, k => { state.c4 = k; }, 'Kỳ')]);
      if (state.c4 === 'year') {
        const o = {...opt, scales: {x: axX(), y: axY('triệu kWh', {beginAtZero: true}), y2: axY('m³/s', {position: 'right', grid: {drawOnChartArea: false}, beginAtZero: true})}, plugins: {legend: {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8}}, tooltip: {callbacks: {label: i => `${i.dataset.label}: ${nf(i.parsed.y, i.dataset.yAxisID === 'y2' ? 2 : 1)}`}}}};
        mk(c, {type: 'bar', data: {labels: ys, datasets: [{label: 'Sản lượng thương phẩm (triệu kWh)', data: ys.map(y => yComm[y]?.commercial_generation_gwh ?? null), backgroundColor: tint('#2938A8', .8), borderRadius: 2, order: 3}, {type: 'line', label: 'Lưu lượng về hồ bình quân (m³/s)', data: ys.map(y => H.inflow_m3s_year[y]), yAxisID: 'y2', borderColor: '#2E8B8B', backgroundColor: '#2E8B8B', borderWidth: 2.5, pointRadius: 4, order: 1},
          {type: 'line', label: `Trung bình nhiều năm ${nf(H.inflow_long_term_avg_m3s, 2)} m³/s`, data: ys.map(() => H.inflow_long_term_avg_m3s), yAxisID: 'y2', borderColor: '#64748B', borderDash: [6, 4], borderWidth: 1.5, pointRadius: 0, order: 2}]}, options: o});
      } else {
        mk(c, {type: 'bar', data: {labels: per.map(p => p.period), datasets: [{label: 'Lưu lượng về hồ (m³/s)', data: per.map(p => p.inflow_m3s), backgroundColor: per.map(p => p.data_status === 'derived' ? tint('#2E8B8B', .5) : '#2E8B8B'), borderRadius: 2}, {type: 'line', label: `Trung bình nhiều năm ${nf(H.inflow_long_term_avg_m3s, 2)} m³/s`, data: per.map(() => H.inflow_long_term_avg_m3s), borderColor: '#64748B', borderDash: [6, 4], borderWidth: 1.5, pointRadius: 0}]},
          options: {...opt, scales: {x: axX(), y: axY('m³/s', {beginAtZero: true})}, plugins: {legend: {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8}}, tooltip: {callbacks: {label: i => `${i.dataset.label}: ${nf(i.parsed.y, 2)}`, afterLabel: i => i.datasetIndex === 0 ? [per[i.dataIndex].data_status === 'derived' ? 'Tính bình quân gia quyền theo số ngày' : 'Công bố trực tiếp'] : []}}}}});
      }
      c.note.textContent = src('S04', 'S06') + '. Chỉ ghép các kỳ cùng thời gian; lưu lượng bình quân không cộng giữa các kỳ (H2/2025 tính bình quân gia quyền theo số ngày). Cột nhạt là số tính từ số khác.';
    }

    function chart5() {
      const Cq = D.curtailment, ys = Object.keys(Cq.curtailed_generation_gwh).sort();
      const c = card('Sản lượng phát điện và sản lượng bị cắt giảm — Cư Jút', 'triệu kWh · tổng hai phần là sản lượng tiềm năng ước tính, không phải sản lượng thực tế');
      const prod = ys.map(y => yProd[y]?.generation_gwh ?? null), cut = ys.map(y => Cq.curtailed_generation_gwh[y]);
      const o = {...opt, scales: {x: axX({stacked: true}), y: axY('triệu kWh', {stacked: true, beginAtZero: true})}, plugins: {legend: {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8}}, tooltip: {callbacks: {label: i => `${i.dataset.label}: ${nf(i.parsed.y, 3)} triệu kWh`, afterBody: it => { const i = it[0].dataIndex, y = ys[i], t = (prod[i] ?? 0) + cut[i], L = []; L.push(`Sản lượng tiềm năng ước tính: ${nf(t, 1)} triệu kWh`); L.push(y === '2025' ? `Tỷ lệ cắt giảm công bố: ${nf(Cq.year_2025.curtailment_rate * 100, 1)}%` : `Tỷ lệ cắt giảm tính (không phải số công bố): ${nf(cut[i] / t * 100, 1)}%`); if (Cq.solar_irradiation_kwh_m2[y]) L.push(`Bức xạ: ${nf(Cq.solar_irradiation_kwh_m2[y], 1)} kWh/m² · doanh thu mất ước tính ${nf(Cq.estimated_lost_revenue_bn[y], 2)} tỷ đồng`); if (y === '2025') L.push(`Điện tự dùng và tổn thất ${nf(Cq.year_2025.self_use_and_loss_rate * 100, 2)}%`); return L; }}}}};
      mk(c, {type: 'bar', data: {labels: ys, datasets: [{label: 'Sản lượng điện sản xuất', data: prod, backgroundColor: '#2938A8', stack: 's'}, {label: 'Sản lượng bị cắt giảm', data: cut, backgroundColor: '#E0A526', stack: 's'}]}, options: o});
      c.note.textContent = src('S04', 'S06') + '. Tỷ lệ cắt giảm 9,3% (2025) là số công bố; các năm khác chỉ hiển thị sản lượng cắt giảm.';
    }

    function chart6() {
      const cap = plant.capacity_mw_ac, hoursQ = k => { const y = +k.slice(0, 4), q = +k[5]; return qDays(y, q) * 24; };
      const hoursFromCod = (start, end) => { const s = Math.max(day(start), day(cod)), e = day(end) + 1; return Math.max(0, e - s) * 24; };
      const c = card(`Hệ số công suất — ${plant.plant_name}`, `% = sản lượng × 1000 ÷ (${nf(cap, 0)} MW × số giờ thực tế của kỳ, kể cả năm nhuận)`, [pills([['q', 'Theo quý'], ['y', 'Theo năm']], state.c6, k => { state.c6 = k; }, 'Kỳ')]);
      let labels, a, b = null, defs;
      if (state.c6 === 'q') {
        labels = qkeys.map(k => `${k.slice(4)}/${k.slice(0, 4)}`);
        const qs = k => { const y = +k.slice(0, 4), q = +k[5]; return [`${y}-${String(3 * (q - 1) + 1).padStart(2, '0')}-01`, `${y}-${String(3 * q).padStart(2, '0')}-${dim(y, 3 * q)}`]; };
        a = qkeys.map(k => fin(qv(k)) ? qv(k) * 1000 / (cap * hoursQ(k)) * 100 : null);
        b = qkeys.map(k => { const [s, e] = qs(k); const h = hoursFromCod(s, e); return fin(qv(k)) && h > 0 && h < hoursQ(k) ? qv(k) * 1000 / (cap * h) * 100 : null; });
        defs = qkeys.map(k => qmap[k].metric_definition);
        if (!b.some(fin)) b = null;
      } else {
        const ys = Object.keys({...yComm, ...yProd}).sort(); labels = ys;
        const g = y => yProd[y]?.generation_gwh ?? yComm[y]?.commercial_generation_gwh ?? null;
        a = ys.map(y => fin(g(y)) ? g(y) * 1000 / (cap * (isLeap(+y) ? 366 : 365) * 24) * 100 : null);
        b = ys.map(y => { const h = hoursFromCod(`${y}-01-01`, `${y}-12-31`); return fin(g(y)) && h > 0 && h < (isLeap(+y) ? 366 : 365) * 24 ? g(y) * 1000 / (cap * h) * 100 : null; });
        defs = ys.map(y => yProd[y] ? 'sản xuất' : 'thương phẩm'); if (!b.some(fin)) b = null;
      }
      const ds = [{label: b ? 'Theo số giờ cả kỳ' : 'Hệ số công suất', data: a, borderColor: '#2938A8', backgroundColor: '#2938A8', borderWidth: 2.5, pointRadius: 3, tension: .2}];
      if (b) ds.push({label: 'Theo số giờ kể từ COD', data: b, borderColor: '#C98A00', backgroundColor: '#C98A00', borderWidth: 2.5, pointRadius: 5, showLine: false});
      mk(c, {type: 'line', data: {labels, datasets: ds}, options: {...opt, scales: {x: axX(), y: axY('%', {beginAtZero: true})}, plugins: {legend: {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8}}, tooltip: {callbacks: {label: i => `${i.dataset.label}: ${nf(i.parsed.y, 1)}%`, afterLabel: i => i.datasetIndex === 0 ? [`Tính theo sản lượng ${defs[i.dataIndex]}`] : []}}}}});
      c.note.textContent = src('S01', 'S04', 'S06') + '. Quý và năm dùng sản lượng công bố của kỳ đó (sản xuất hoặc thương phẩm — xem tooltip); kỳ chỉ có sản lượng thương phẩm thì hệ số công suất tính theo điện thương phẩm.' + (solar ? ' Năm 2019 Cư Jút vận hành từ 20/04: hiển thị cả hệ số theo cả kỳ và theo số giờ kể từ COD.' : '');
    }

    function chart7() {
      const per = state.c7 === 'q' ? Object.keys(revQ).sort() : Object.keys(revY).sort(), R = state.c7 === 'q' ? revQ : revY;
      const c = card('Doanh thu và doanh thu trên mỗi kWh', 'cột: doanh thu (tỷ đồng) · đường: doanh thu ÷ sản lượng (đồng/kWh)', [pills([['q', 'Theo quý'], ['y', 'Theo năm']], state.c7, k => { state.c7 = k; }, 'Kỳ')]);
      const genOf = p => state.c7 === 'q' ? (fin(qv(p)) ? {v: qv(p), d: qmap[p].metric_definition} : null) : (yComm[p] ? {v: yComm[p].commercial_generation_gwh, d: 'thương phẩm'} : null);
      const rpk = per.map(p => { const g = genOf(p); return g && g.v > 0 ? R[p].revenue_bn / g.v * 1000 : null; });
      const yoy = per.map(p => { const pp = state.c7 === 'q' ? prevQ(p) : String(+p - 1); return R[pp] ? (R[p].revenue_bn / R[pp].revenue_bn - 1) * 100 : null; });
      const o = {...opt, scales: {x: axX(), y: axY('tỷ đồng', {beginAtZero: true}), y2: axY('đồng/kWh', {position: 'right', grid: {drawOnChartArea: false}, beginAtZero: true})}, plugins: {legend: {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8}}, tooltip: {callbacks: {label: i => i.dataset.yAxisID === 'y2' ? `${i.dataset.label}: ${nf(i.parsed.y, 0)} đ/kWh` : `${i.dataset.label}: ${nf(i.parsed.y, 2)} tỷ đồng`, afterLabel: i => { const p = per[i.dataIndex], L = []; if (i.datasetIndex === 0) { L.push(`Trạng thái: ${ST[R[p].data_status]}${R[p].notes ? ' — ' + R[p].notes : ''}`); if (fin(yoy[i.dataIndex])) L.push(`YoY doanh thu: ${sg(yoy[i.dataIndex])}`); } else { const g = genOf(p); if (g) L.push(`Tính trên sản lượng ${g.d}: không phải giá bán điện thực tế`); } return L; }}}}};
      mk(c, {type: 'bar', data: {labels: per.map(p => state.c7 === 'q' ? `${p.slice(4)}/${p.slice(0, 4)}` : p), datasets: [{label: 'Doanh thu (tỷ đồng)', data: per.map(p => R[p].revenue_bn), backgroundColor: per.map(p => R[p].data_status === 'derived' ? tint('#2938A8', .55) : '#2938A8'), borderRadius: 2, order: 2}, {type: 'line', label: 'Doanh thu / kWh (đồng)', data: rpk, yAxisID: 'y2', borderColor: '#C98A00', backgroundColor: '#C98A00', borderWidth: 2, pointRadius: 3, order: 1}]}, options: o});
      c.note.textContent = src('S06') + '. Doanh thu trên mỗi kWh = doanh thu ÷ sản lượng cùng kỳ; kỳ dùng sản lượng sản xuất thì đó là doanh thu trên mỗi kWh sản xuất, không phải giá bán điện. Cột nhạt: doanh thu tính từ số công bố khác.';
    }

    function csvRows() {
      const H = ['ticker', 'plant_id', 'plant_name', 'energy_type', 'period', 'frequency', 'capacity_mw_ac', 'capacity_mwp_dc', 'generation_gwh', 'commercial_generation_gwh', 'revenue_bn', 'inflow_m3s', 'curtailed_generation_gwh', 'metric_definition', 'data_status', 'source_id', 'notes'];
      const base = {ticker: 'CHP', plant_id: pid, plant_name: plant.plant_name, energy_type: plant.energy_type, capacity_mw_ac: plant.capacity_mw_ac, capacity_mwp_dc: plant.capacity_mwp_dc};
      const out = rows.map(r => ({...base, period: r.period, frequency: r.frequency, generation_gwh: r.generation_gwh, commercial_generation_gwh: r.commercial_generation_gwh, metric_definition: r.metric_definition, data_status: r.data_status, source_id: r.source_id, notes: r.notes}));
      D.revenue.filter(r => r.plant_id === pid).forEach(r => out.push({...base, period: r.period, frequency: r.frequency, revenue_bn: r.revenue_bn, metric_definition: 'doanh thu', data_status: r.data_status, source_id: r.source_id, notes: r.notes}));
      if (!solar) { Object.entries(D.hydrology.inflow_m3s_year).forEach(([y, v]) => out.push({...base, period: y, frequency: 'year', inflow_m3s: v, metric_definition: 'lưu lượng nước về hồ bình quân', data_status: 'reported', source_id: 'S06'})); D.hydrology.inflow_m3s_period.forEach(p => out.push({...base, period: p.period, frequency: p.period.includes('H') ? 'half_year' : 'quarter', inflow_m3s: p.inflow_m3s, metric_definition: 'lưu lượng nước về hồ bình quân', data_status: p.data_status, source_id: 'S06'})); }
      else Object.entries(D.curtailment.curtailed_generation_gwh).forEach(([y, v]) => out.push({...base, period: y, frequency: 'year', curtailed_generation_gwh: v, metric_definition: 'sản lượng bị cắt giảm', data_status: 'reported', source_id: 'S06'}));
      return {H, out};
    }
    function detail() {
      const d = el('details', 'chpd-detail'); d.innerHTML = '<summary>Xem bảng dữ liệu và nguồn</summary>';
      const {H, out} = csvRows(), tb = el('div', 'tablewrap'); tb.innerHTML = `<table data-no-fold><thead><tr>${['Kỳ', 'Tần suất', 'Chỉ tiêu', 'Giá trị', 'Trạng thái', 'Nguồn'].map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${out.map(r => { const v = r.generation_gwh ?? r.commercial_generation_gwh ?? r.revenue_bn ?? r.inflow_m3s ?? r.curtailed_generation_gwh; return `<tr><td>${esc(r.period)}</td><td>${esc(r.frequency)}</td><td>${esc(r.metric_definition)}</td><td>${nf(v, 3)}</td><td>${esc(ST[r.data_status] || r.data_status)}</td><td>${esc(r.source_id)}</td></tr>`; }).join('')}</tbody></table>`;
      const csv = [H.join(','), ...out.map(r => H.map(k => { const v = r[k]; return v == null ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v; }).join(','))].join('\n');
      const a = el('a', 'chpd-csv', 'Tải dữ liệu CSV'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], {type: 'text/csv;charset=utf-8'})); a.download = `${pid}.csv`;
      const sl = el('ul', 'chpd-src', Object.entries(D.sources).map(([id, s]) => `<li><b>${id}</b> ${esc(s.document)}${s.pages ? ` — ${esc(s.pages)}` : ''}</li>`).join(''));
      d.append(a, tb, sl); return d;
    }

    function draw() {
      destroy(); grid.innerHTML = '';
      chart1(); chart2(); chart3(); if (solar) chart5(); else chart4(); chart6(); chart7();
    }
    draw(); wrap.append(detail());
  }

  window.PowerChp = {mount};
  const CSS = `.chpd-head{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin:0 0 12px}.chpd-head b{font-size:16px}.chpd-head span{color:var(--muted,#7a8399);font-size:13px}
.chpd-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.chpd-grid>.card{margin:0;min-width:0}.chpd-cv{position:relative;margin-bottom:10px}
.chpd-ctl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0 10px}.chpd-pills{display:flex;flex-wrap:wrap;gap:6px}.chpd-pills button{border:1px solid var(--line,#d6dbe8);background:var(--card,#fff);color:var(--ink2,#3b4256);border-radius:999px;padding:4px 11px;font:600 12px Inter,sans-serif;cursor:pointer}.chpd-pills button[aria-pressed=true]{background:#2938A8;border-color:#2938A8;color:#fff}
.chpd-detail{margin-top:14px;font-size:13px}.chpd-detail summary{cursor:pointer;font-weight:600;color:var(--ink2,#3b4256)}.chpd-csv{display:inline-block;margin:8px 0;font-weight:600}.chpd-detail .tablewrap{max-height:320px;overflow:auto}.chpd-src{margin:8px 0 0;padding-left:18px;color:var(--muted,#7a8399);font-size:12px}
@media (max-width:1100px){.chpd-grid{grid-template-columns:1fr}}`;
  const sty = document.createElement('style'); sty.textContent = CSS; document.head.append(sty);
})();
