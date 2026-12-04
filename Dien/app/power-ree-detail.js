/* Điện · REE (Cơ điện lạnh) — sản lượng điện theo mảng và danh mục thủy điện, từ model REE-Fisc.xlsx của người dùng (04/12/2026).
   Dữ liệu: data/hydro-ree.js (scripts/hydro/build_ree.py). Số quý của mảng tính từ hiệu số lũy kế trong model; số nhà máy là 100% nhà máy (không phải phần của REE).
   Không cộng REE với VSH, TBC, SBH, CHP, TMP, SHP... (các nhà máy trùng nhau). Số nghi sai được giữ nguyên và để trống trên chart. */
(() => {
  'use strict';
  const D = window.HYDRO_REE;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
  const sg = v => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), 1) + '%' : '—';
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const SEGC = {hydro: '#2938A8', wind: '#2E8B8B', solar: '#E0A526', retail: '#9A5BA5'};
  const YC = {2021: '#B7BED9', 2022: '#98A3CC', 2023: '#7C8BC0', 2024: '#2E8B8B', 2025: '#C98A00'};
  const tint = (hex, a) => { const m = hex.match(/^#(..)(..)(..)$/); return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})`; };

  function mount(host) {
    if (!D) return;
    host.innerHTML = '';
    const SN = D.segments, state = {a: 'abs', c: 'full', m: 'vol', seg: 'wind'};
    let charts = [];
    const wrap = el('div', 'reed'); host.append(wrap);
    wrap.append(el('div', 'reed-head', '<b>REE · Sản lượng điện</b><span>triệu kWh · theo mảng và danh mục thủy điện · số liệu từ model của người dùng</span>'));
    wrap.append(el('p', 'reed-note', 'Sản lượng các nhà máy thủy điện ở đây là số 100% nhà máy và trùng với VSH, TBC, SBH, CHP, TMP, SHP… trong các nhóm khác, nên không cộng REE với các doanh nghiệp đó.'));
    const grid = el('div', 'reed-grid'); wrap.append(grid);
    const card = (title, sub, ctl) => { const c = el('div', 'card pp-card reed-card'); c.dataset.noRecap = '1';
      c.innerHTML = `<div class="chart-title">${esc(title)}</div>${sub ? `<div class="chart-sub">${esc(sub)}</div>` : ''}<div class="pp-ctl reed-ctl"></div><div class="reed-cv"><canvas></canvas></div><div class="source-note"></div>`;
      const bar = c.querySelector('.reed-ctl'); (ctl || []).forEach(g => bar.append(g)); if (!ctl?.length) bar.remove(); return {el: c, cv: c.querySelector('canvas'), note: c.querySelector('.source-note')}; };
    const pill = (items, cur, set, aria) => { const g = el('div', 'reed-pills'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', aria); items.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.setAttribute('aria-pressed', String(k === cur)); b.addEventListener('click', () => { set(k); draw(); }); g.append(b); }); return g; };
    const opt = {responsive: true, maintainAspectRatio: false, animation: {duration: 200}, interaction: {mode: 'index', intersect: false}};
    const axY = (t, o = {}) => ({grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B'}, title: {display: !!t, text: t, color: '#64748B'}, ...o});
    const axX = (o = {}) => ({grid: {display: false}, ticks: {color: '#64748B', maxRotation: 55, autoSkip: true}, ...o});
    const leg = {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8}};
    const mk = (c, cfg) => { c.el.querySelector('.reed-cv').style.height = (cfg.h || 320) + 'px'; charts.push(new Chart(c.cv, cfg)); grid.append(c.el); };
    const SRC = 'Nguồn: model REE (REE-Fisc.xlsx) do người dùng cung cấp, chưa đối chiếu độc lập với báo cáo của REE.';

    function chartAnnual() {
      const ys = ['2021', '2022', '2023', '2024', '2025'], segs = ['hydro', 'wind', 'solar', 'retail'];
      const c = card('Sản lượng điện của REE theo mảng — theo năm', state.a === 'abs' ? 'triệu kWh · cột chồng' : '% tổng các mảng có số', [pill([['abs', 'Sản lượng'], ['pct', 'Cơ cấu %']], state.a, k => { state.a = k; }, 'Cách xem')]);
      const val = (s, y) => D.annual[s]?.[y]?.value ?? null, tot = y => segs.reduce((s, k) => s + (val(k, y) ?? 0), 0);
      const ds = segs.map(s => ({label: SN[s], backgroundColor: SEGC[s], stack: 's', data: ys.map(y => { const v = val(s, y); return v == null ? null : state.a === 'abs' ? v : v / tot(y) * 100; })}));
      const o = {...opt, scales: {x: axX({stacked: true}), y: axY(state.a === 'abs' ? 'triệu kWh' : '%', {stacked: true, max: state.a === 'pct' ? 100 : undefined})}, plugins: {legend: leg, tooltip: {callbacks: {label: i => `${i.dataset.label}: ${nf(i.parsed.y, state.a === 'abs' ? 0 : 1)}${state.a === 'abs' ? ' triệu kWh' : '%'}`}}}};
      mk(c, {type: 'bar', data: {labels: ys, datasets: ds}, options: o});
      c.note.textContent = SRC + ' Điện bán lẻ chỉ có số từ 2023; mảng thủy điện lệch nhẹ so với tổng danh mục Track hydro (khác phạm vi), giữ nguyên số gốc.';
    }

    function chartQuarter() {
      const ps = [...new Set(Object.values(D.quarter_calculated).flatMap(o => Object.keys(o)))].sort(), segs = ['hydro', 'wind', 'solar'];
      const c = card('Sản lượng điện của REE theo mảng — theo quý', 'triệu kWh · tính từ hiệu số lũy kế từ đầu năm trong model; quý thiếu số để trống');
      const ds = segs.map(s => ({label: SN[s], data: ps.map(p => D.quarter_calculated[s]?.[p]?.value ?? null), borderColor: SEGC[s], backgroundColor: SEGC[s], borderWidth: 2.5, pointRadius: 3, tension: .15, spanGaps: false}));
      const o = {...opt, scales: {x: axX(), y: axY('triệu kWh', {beginAtZero: true})}, plugins: {legend: leg, tooltip: {callbacks: {label: i => `${i.dataset.label}: ${nf(i.parsed.y, 0)} triệu kWh`, afterLabel: i => { const s = segs[i.datasetIndex], p = ps[i.dataIndex], cu = D.cumulative_ytd_by_quarter[s]?.[p]; return cu ? [`Tính từ lũy kế ${nf(cu.value, 0)} (Q${p[5]} lũy kế)`] : []; }}}}};
      mk(c, {type: 'line', data: {labels: ps.map(p => `Q${p[5]}/${p.slice(2, 4)}`), datasets: ds}, options: o});
      c.note.textContent = SRC + ' Số quý = lũy kế quý này trừ lũy kế quý trước cùng năm.';
    }

    function chartAsp() {
      const A = D.asp_quarter_vnd_kwh, segs = Object.keys(A).filter(s => Object.keys(A[s]).length); if (!segs.length) return;
      if (!segs.includes(state.seg)) state.seg = segs[0];
      const s = state.seg, ps = Object.keys(A[s]).sort(), Q = D.quarter_calculated[s];
      const c = card('Sản lượng và giá bán điện theo quý', 'cột: sản lượng quý (triệu kWh, trục trái) · đường: giá bán bình quân (đồng/kWh, trục phải)', [pill(segs.map(k => [k, SN[k]]), s, k => { state.seg = k; }, 'Mảng')]);
      const o = {...opt, scales: {x: axX(), y: axY('triệu kWh', {beginAtZero: true}), y2: axY('đồng/kWh', {position: 'right', grid: {drawOnChartArea: false}, beginAtZero: true})}, plugins: {legend: leg, tooltip: {callbacks: {label: i => i.dataset.yAxisID === 'y2' ? `${i.dataset.label}: ${nf(i.parsed.y, 0)} đ/kWh` : `${i.dataset.label}: ${nf(i.parsed.y, 0)} triệu kWh`, afterLabel: i => i.dataset.yAxisID === 'y2' ? [`Doanh thu quý ${nf(A[s][ps[i.dataIndex]].revenue_bn, 0)} tỷ đồng`] : []}}}};
      mk(c, {type: 'bar', data: {labels: ps.map(p => `Q${p[5]}/${p.slice(2, 4)}`), datasets: [{label: 'Sản lượng quý (triệu kWh)', data: ps.map(p => Q[p].value), backgroundColor: SEGC[s], borderRadius: 2, order: 2}, {type: 'line', label: 'Giá bán bình quân (đồng/kWh)', data: ps.map(p => A[s][p].value), yAxisID: 'y2', borderColor: '#B8443A', backgroundColor: '#B8443A', borderWidth: 2.5, pointRadius: 3, tension: .15, order: 1}]}, options: o});
      c.note.textContent = SRC + ' Giá bán = doanh thu của mảng trong quý ÷ sản lượng quý × 1.000 (số tính toán, không phải giá hợp đồng). Thủy điện không có giá bán theo quý: doanh thu mảng là số hợp nhất còn sản lượng gồm cả công ty liên kết nên chia ra không phải giá bán; giá bán thủy điện xem theo năm ở biểu đồ danh mục bên dưới.';
    }

    function chartPortfolio() {
      const P = D.hydro_portfolio.plants, ys = ['2021', '2022', '2023', '2024', '2025'], price = state.m === 'price', share = !price && state.c === 'share', AS = D.hydro_portfolio.asp_annual_vnd_kwh;
      const c = card(price ? 'Giá bán điện bình quân từng nhà máy thủy điện trong danh mục REE — theo năm' : 'Sản lượng từng nhà máy thủy điện trong danh mục REE — theo năm', price ? 'đồng/kWh = doanh thu ÷ sản lượng của nhà máy (theo model)' : share ? 'triệu kWh · phần quy theo % sở hữu của REE (tính toán, không phải số REE công bố)' : 'triệu kWh · số 100% nhà máy', [pill([['vol', 'Sản lượng'], ['price', 'Giá bán bình quân']], state.m, k => { state.m = k; }, 'Chỉ tiêu'), ...(price ? [] : [pill([['full', '100% nhà máy'], ['share', 'Quy theo % sở hữu REE']], state.c, k => { state.c = k; }, 'Phạm vi')])]);
      const ds = ys.map(y => ({label: y, backgroundColor: YC[y], borderRadius: 2, data: P.map(p => { if (price) return AS[p.code]?.[y] ?? null; const v = p.output_gwh[y]; return v == null ? null : share ? v * (p.ree_pct ?? 0) : v; })}));
      const o = {...opt, scales: {x: axX(), y: axY(price ? 'đồng/kWh' : 'triệu kWh', {beginAtZero: true})}, plugins: {legend: leg, tooltip: {callbacks: {title: it => { const p = P[it[0].dataIndex]; return `${p.code} · ${p.name} (${nf(p.mw, 1)} MW · REE ${nf(p.ree_pct * 100, 1)}%)`; }, label: i => `${i.dataset.label}: ${nf(i.parsed.y, price || !share ? 0 : 1)} ${price ? 'đ/kWh' : 'triệu kWh'}`}}}};
      mk(c, {type: 'bar', data: {labels: P.map(p => p.code), datasets: ds}, options: o, h: 360});
      c.note.textContent = SRC + ' Thác Bà 2 và GE Tây Nguyên mới có số 2025. Số theo nhà máy là 100% nhà máy, trùng với VSH, TBC, SBH, CHP, TMP, SHP… trong các nhóm khác.';
    }
    function draw() { charts.forEach(c => c.destroy()); charts = []; grid.innerHTML = ''; chartAnnual(); chartQuarter(); chartAsp(); chartPortfolio(); }
    draw();
    const dt = el('details', 'reed-detail'); dt.innerHTML = '<summary>Ghi chú dữ liệu</summary>';
    dt.append(el('ul', 'reed-iss', D.issues.map(i => `<li>${esc(i.text)}</li>`).join(''))); wrap.append(dt);
  }
  window.PowerRee = {mount};
  const CSS = `.reed-head{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin:0 0 8px}.reed-head b{font-size:16px}.reed-head span{color:var(--muted,#7a8399);font-size:13px}.reed-note{margin:0 0 12px;font-size:12px;color:var(--muted,#7a8399);line-height:1.5}
.reed-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.reed-grid>.card{margin:0;min-width:0}.reed-cv{position:relative;margin-bottom:10px}
.reed-ctl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0 10px}.reed-pills{display:flex;flex-wrap:wrap;gap:6px}.reed-pills button{border:1px solid var(--line,#d6dbe8);background:var(--card,#fff);color:var(--ink2,#3b4256);border-radius:999px;padding:4px 11px;font:600 12px Inter,sans-serif;cursor:pointer}.reed-pills button[aria-pressed=true]{background:#2938A8;border-color:#2938A8;color:#fff}
.reed-detail{margin-top:14px;font-size:13px}.reed-detail summary{cursor:pointer;font-weight:600;color:var(--ink2,#3b4256)}.reed-iss{margin:8px 0 0;padding-left:18px;color:var(--muted,#7a8399);font-size:12.5px;line-height:1.55}
@media (max-width:1100px){.reed-grid{grid-template-columns:1fr}}`;
  const sty = document.createElement('style'); sty.textContent = CSS; document.head.append(sty);
})();
