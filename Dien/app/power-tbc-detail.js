/* Điện · TBC (CTCP Thủy điện Thác Bà) — Thác Bà 1 (120 MW), dữ liệu quý Q1/2021–Q3/2026 (03/12/2026).
   Dữ liệu: data/hydro-tbc.js (scripts/hydro/build_tbc.py ← data/hydro/tbc_quarterly.csv). Bộ dữ liệu SƠ BỘ, chưa đối chiếu tài liệu gốc:
   mỗi điểm có trạng thái (reported / derived / missing) và nguồn; số suy ngược vẽ nhạt; kỳ thiếu để trống, không nội suy, không chuyển null thành 0. */
(() => {
  'use strict';
  const D = window.HYDRO_TBC;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
  const sg = v => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), 1) + '%' : '—';
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const ST = {reported: 'Công bố trực tiếp', derived: 'Suy ngược', missing: 'Chưa thu thập được'};
  const YC = {2021: '#B7BED9', 2022: '#98A3CC', 2023: '#7C8BC0', 2024: '#2E8B8B', 2025: '#C98A00', 2026: '#861C52'};
  const tint = (hex, a) => { const m = hex.match(/^#(..)(..)(..)$/); return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})`; };

  function mount(host) {
    if (!D) return;
    const P = {}; D.points.forEach(p => { (P[p.period] = P[p.period] || {})[p.metric] = p; });
    const keys = Object.keys(P).sort(), vol = k => P[k]?.volume_million_kwh?.value ?? null, asp = k => P[k]?.asp_vnd_kwh?.value ?? null;
    const prevY = k => `${+k.slice(0, 4) - 1}${k.slice(4)}`;
    const volOK = k => fin(vol(k)), aspOK = k => fin(asp(k));
    const yoy = (f, k) => { const a = f(k), b = f(prevY(k)); return fin(a) && fin(b) && b > 0 ? (a / b - 1) * 100 : null; };
    const latest = keys.filter(volOK).pop(), Y = +latest.slice(0, 4), q = +latest[5];
    const histYears = [2021, 2022, 2023, 2024, 2025];
    const avgQ = n => { const a = histYears.map(y => vol(`${y}Q${n}`)).filter(fin); return a.length ? a.reduce((s, v) => s + v, 0) / a.length : null; };
    const state = {c1avg: true};
    let charts = []; host.innerHTML = '';
    const wrap = el('div', 'tbcd'); host.append(wrap);
    wrap.append(el('div', 'tbcd-head', `<b>TBC · Thủy điện Thác Bà 1</b><span>120 MW · dữ liệu quý ${esc(keys[0].slice(4))}/${keys[0].slice(0, 4)}–${esc(latest.slice(4))}/${latest.slice(0, 4)} · sản lượng điện thương phẩm; không gồm Thác Bà 2, Mường Hum, Bản Xèo</span>`));

    /* ---- chỉ tiêu tính tự động ---- */
    const ytdOf = (y, n, f) => { let s = 0; for (let i = 1; i <= n; i++) { const v = f(`${y}Q${i}`); if (!fin(v)) return null; s += v; } return s; };
    const r4 = (k, f) => { const [y, n] = [+k.slice(0, 4), +k[5]]; let s = 0; for (let i = 0; i < 4; i++) { let yy = y, nn = n - i; if (nn < 1) { nn += 4; yy -= 1; } const v = f(`${yy}Q${nn}`); if (!fin(v)) return null; s += v; } return s; };
    const wAsp = (ks) => { let r = 0, v = 0; for (const k of ks) { if (!volOK(k) || !aspOK(k)) return null; r += vol(k) * asp(k); v += vol(k); } return v ? r / v : null; };
    const rollKs = k => { const [y, n] = [+k.slice(0, 4), +k[5]], out = []; for (let i = 0; i < 4; i++) { let yy = y, nn = n - i; if (nn < 1) { nn += 4; yy -= 1; } out.push(`${yy}Q${nn}`); } return out; };
    const ytdKs = Array.from({length: q}, (_, i) => `${Y}Q${i + 1}`), ytdPrevKs = ytdKs.map(prevY);
    const ytd = ytdOf(Y, q, vol), ytdP = ytdOf(Y - 1, q, vol), roll = r4(latest, vol), rollP = r4(prevY(latest), vol), avgSame = avgQ(q);
    const revQ = volOK(latest) && aspOK(latest) ? vol(latest) * asp(latest) / 1000 : null, revQp = volOK(prevY(latest)) && aspOK(prevY(latest)) ? vol(prevY(latest)) * asp(prevY(latest)) / 1000 : null;
    const revYtd = (() => { let s = 0; for (const k of ytdKs) { if (!volOK(k) || !aspOK(k)) return null; s += vol(k) * asp(k) / 1000; } return s; })();
    const tiles = [
      [`Sản lượng Q${q}/${Y}`, nf(vol(latest), 1), 'triệu kWh', `${sg(yoy(vol, latest))} so cùng kỳ`],
      [`Giá bán bình quân Q${q}/${Y}`, nf(asp(latest), 0), 'đ/kWh', `${sg(yoy(asp, latest))} so cùng kỳ`],
      [`Lũy kế ${q === 1 ? 'Q1' : 'Q1–Q' + q}/${Y}`, nf(ytd, 1), 'triệu kWh', fin(ytd) && fin(ytdP) ? `${sg((ytd / ytdP - 1) * 100)} so cùng kỳ` : '—'],
      ['Rolling 4 quý', nf(roll, 1), 'triệu kWh', fin(roll) && fin(rollP) ? `${sg((roll / rollP - 1) * 100)} so 4 quý trước` : '—'],
      [`So với TB cùng quý (Q${q}, 2021–2025)`, fin(avgSame) && fin(vol(latest)) ? sg((vol(latest) / avgSame - 1) * 100) : '—', '', `TB ${nf(avgSame, 1)} triệu kWh`],
      ['Giá bán bình quân gia quyền (rolling 4 quý)', nf(wAsp(rollKs(latest)), 0), 'đ/kWh', 'theo sản lượng'],
      [`Doanh thu điện ước tính Q${q}/${Y}`, nf(revQ, 1), 'tỷ đồng', fin(revQ) && fin(revQp) ? `${sg((revQ / revQp - 1) * 100)} so cùng kỳ · lũy kế ${nf(revYtd, 1)}` : 'ước tính, không phải doanh thu kế toán']];
    const kp = el('section', 'grid kpis tbcd-kpis', tiles.map(([l, v, u, s]) => `<div class="kpi"><div class="label">${esc(l)}</div><div class="value">${esc(v)}${u ? ` <small>${esc(u)}</small>` : ''}</div><div class="tbcd-sub">${esc(s)}</div></div>`).join(''));
    kp.title = 'Doanh thu điện ước tính = sản lượng × giá bán bình quân ÷ 1.000 (tỷ đồng); khác doanh thu kế toán công bố trong BCTC.'; wrap.append(kp);
    const grid = el('div', 'tbcd-grid'); wrap.append(grid);

    const card = (title, sub, ctl) => { const c = el('div', 'card pp-card tbcd-card'); c.dataset.noRecap = '1';
      c.innerHTML = `<div class="chart-title">${esc(title)}</div>${sub ? `<div class="chart-sub">${esc(sub)}</div>` : ''}<div class="pp-ctl tbcd-ctl"></div><div class="tbcd-cv"><canvas></canvas></div><div class="source-note"></div>`;
      const bar = c.querySelector('.tbcd-ctl'); (ctl || []).forEach(g => bar.append(g)); if (!ctl?.length) bar.remove(); return {el: c, cv: c.querySelector('canvas'), note: c.querySelector('.source-note')}; };
    const mk = (c, cfg) => { charts.push(new Chart(c.cv, cfg)); grid.append(c.el); };
    const opt = {responsive: true, maintainAspectRatio: false, animation: {duration: 200}, interaction: {mode: 'index', intersect: false}};
    const axY = (t, o = {}) => ({grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B'}, title: {display: !!t, text: t, color: '#64748B'}, ...o});
    const axX = (o = {}) => ({grid: {display: false}, ticks: {color: '#64748B', maxRotation: 55, autoSkip: true}, ...o});
    const leg = {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8}};
    const labQ = k => `${k.slice(4)}/${k.slice(0, 4)}`;
    const SRC = 'Nguồn: dữ liệu quý TBC (bộ số liệu sơ bộ tổng hợp từ BCTC, giải trình và báo cáo thường niên TBC/REE; chưa đối chiếu tài liệu gốc).';
    const meta = (k, m) => { const p = P[k]?.[m]; return p ? [`Trạng thái: ${ST[p.data_status]}`, ...(p.calculation_method ? [p.calculation_method] : [])] : []; };
    const pill = (items, cur, set, aria) => { const g = el('div', 'tbcd-pills'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', aria); items.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.setAttribute('aria-pressed', String(k === cur)); b.addEventListener('click', () => { set(k); draw(); }); g.append(b); }); return g; };

    function chart1() {
      const c = card('Sản lượng điện thương phẩm theo quý', 'triệu kWh · cột nhạt: số suy ngược; tooltip có tăng trưởng YoY', [pill([[true, 'Đường trung bình lịch sử'], [false, 'Ẩn đường trung bình']], state.c1avg, k => { state.c1avg = k; }, 'Trung bình')]);
      const all = keys.map(vol).filter(fin), mean = all.reduce((s, v) => s + v, 0) / all.length;
      const ds = [{label: 'Sản lượng thương phẩm', data: keys.map(k => volOK(k) ? vol(k) : null), backgroundColor: keys.map(k => P[k].volume_million_kwh.data_status === 'derived' ? tint('#2938A8', .5) : '#2938A8'), borderRadius: 2, order: 2}];
      if (state.c1avg) ds.push({type: 'line', label: `Trung bình lịch sử ${nf(mean, 1)}`, data: keys.map(() => mean), borderColor: '#64748B', borderDash: [6, 4], borderWidth: 1.8, pointRadius: 0, order: 1});
      mk(c, {type: 'bar', data: {labels: keys.map(labQ), datasets: ds}, options: {...opt, scales: {x: axX(), y: axY('triệu kWh', {beginAtZero: true})}, plugins: {legend: leg, tooltip: {callbacks: {label: i => i.datasetIndex ? `${i.dataset.label} triệu kWh` : `${nf(i.parsed.y, 2)} triệu kWh`, afterLabel: i => i.datasetIndex ? [] : [`YoY: ${sg(yoy(vol, keys[i.dataIndex]))}`, ...meta(keys[i.dataIndex], 'volume_million_kwh')]}}}}});
      c.note.textContent = SRC + ' Trung bình lịch sử là bình quân các quý có số.';
    }
    function chart2() {
      const c = card('Tính mùa vụ sản lượng điện', `triệu kWh · năm ${Y} nổi bật; trung bình 2021–2025; không nối sang quý chưa có số`);
      const Q = ['Q1', 'Q2', 'Q3', 'Q4'], years = [2021, 2022, 2023, 2024, 2025, Y].filter((y, i, a) => a.indexOf(y) === i);
      const ds = years.map(y => ({label: String(y), data: Q.map((_, i) => { const v = vol(`${y}Q${i + 1}`); return fin(v) ? v : null; }), borderColor: y === Y ? YC[2026] : tint(YC[y] || '#98A3CC', .65), backgroundColor: y === Y ? YC[2026] : tint(YC[y] || '#98A3CC', .65), borderWidth: y === Y ? 3.5 : 1.6, pointRadius: y === Y ? 4 : 2, tension: .2, spanGaps: false, order: y === Y ? 1 : 3}));
      ds.push({label: 'Trung bình 2021–2025', data: Q.map((_, i) => avgQ(i + 1)), borderColor: '#111827', borderDash: [6, 4], borderWidth: 2.5, pointRadius: 0, order: 2});
      mk(c, {type: 'line', data: {labels: Q, datasets: ds}, options: {...opt, scales: {x: axX(), y: axY('triệu kWh', {beginAtZero: true})}, plugins: {legend: leg, tooltip: {callbacks: {label: i => `${i.dataset.label}: ${nf(i.parsed.y, 1)}`}}}}});
      c.note.textContent = SRC;
    }
    function chart3() {
      const ks = keys.filter(k => +k.slice(0, 4) >= 2022), c = card('Giá bán điện bình quân', 'đồng/kWh · từ Q1/2022; kỳ thiếu để trống, không nội suy');
      mk(c, {type: 'line', data: {labels: ks.map(labQ), datasets: [{label: 'Giá bán bình quân (đ/kWh)', data: ks.map(k => aspOK(k) ? asp(k) : null), borderColor: '#C98A00', backgroundColor: ks.map(k => aspOK(k) && P[k].asp_vnd_kwh.data_status === 'derived' ? tint('#C98A00', .45) : '#C98A00'), borderWidth: 2.5, pointRadius: 4, pointBorderColor: '#C98A00', tension: .15, spanGaps: false}]},
        options: {...opt, scales: {x: axX(), y: axY('đồng/kWh', {beginAtZero: true})}, plugins: {legend: {display: false}, tooltip: {callbacks: {label: i => `${nf(i.parsed.y, 1)} đ/kWh`, afterLabel: i => [`YoY: ${sg(yoy(asp, ks[i.dataIndex]))}`, ...meta(ks[i.dataIndex], 'asp_vnd_kwh')]}}}}});
      c.note.textContent = SRC + ' Điểm nhạt là số suy ngược.';
    }
    function chart4() {
      const c = card('Sản lượng và giá bán điện', 'cột: sản lượng thương phẩm (triệu kWh, trục trái) · đường: giá bán bình quân (đồng/kWh, trục phải)');
      mk(c, {type: 'bar', data: {labels: keys.map(labQ), datasets: [{label: 'Sản lượng thương phẩm (triệu kWh)', data: keys.map(k => volOK(k) ? vol(k) : null), backgroundColor: keys.map(k => P[k].volume_million_kwh.data_status === 'derived' ? tint('#2938A8', .5) : '#2938A8'), borderRadius: 2, yAxisID: 'y', order: 2},
        {type: 'line', label: 'Giá bán bình quân (đồng/kWh)', data: keys.map(k => aspOK(k) ? asp(k) : null), borderColor: '#C98A00', backgroundColor: '#C98A00', borderWidth: 2.5, pointRadius: 3, yAxisID: 'y2', spanGaps: false, tension: .15, order: 1}]},
        options: {...opt, scales: {x: axX(), y: axY('triệu kWh', {beginAtZero: true}), y2: axY('đồng/kWh', {position: 'right', grid: {drawOnChartArea: false}, beginAtZero: true})}, plugins: {legend: leg, tooltip: {callbacks: {label: i => i.dataset.yAxisID === 'y2' ? `${i.dataset.label}: ${nf(i.parsed.y, 1)}` : `${i.dataset.label}: ${nf(i.parsed.y, 2)}`, afterLabel: i => i.dataset.yAxisID === 'y2' ? meta(keys[i.dataIndex], 'asp_vnd_kwh') : meta(keys[i.dataIndex], 'volume_million_kwh')}}}}});
      c.note.textContent = SRC + ' Doanh thu điện ước tính (sản lượng × giá bán) khác doanh thu kế toán trong BCTC.';
    }
    function draw() { charts.forEach(c => c.destroy()); charts = []; grid.innerHTML = ''; chart1(); chart2(); chart3(); chart4(); }
    draw();
    const dt = el('details', 'tbcd-detail'); dt.innerHTML = '<summary>Nguồn và đối chiếu số năm</summary>';
    dt.append(el('p', 'tbcd-p', `Dữ liệu sơ bộ do người dùng cung cấp ngày 03/12/2026, chưa đối chiếu tài liệu gốc; trạng thái reported/derived chưa được xác nhận trong production. Nguồn tham chiếu: BCTC và giải trình của TBC (thacba.vn), báo cáo thường niên TBC và REE.`));
    const rec = el('div', 'tablewrap'); rec.innerHTML = `<table data-no-fold><thead><tr><th>Năm</th><th>Tổng 4 quý</th><th>Số năm tham chiếu</th><th>Chênh lệch</th><th>Trạng thái số năm</th></tr></thead><tbody>${D.annual_reconciliation.map(r => `<tr><td>${r.year}</td><td>${nf(r.quarterly_sum, 2)}</td><td>${nf(r.annual_reference, 2)}</td><td>${r.diff > 0 ? '+' : ''}${nf(r.diff, 2)} (${sg(r.diff_pct)})</td><td>${esc(ST[r.reference_status] || r.reference_status)} · chưa reconcile</td></tr>`).join('')}</tbody></table>`;
    dt.append(rec, el('p', 'tbcd-p', 'Chênh lệch giữa tổng bốn quý và số năm chưa được phân bổ; cần kiểm tra phạm vi tài sản, định nghĩa sản lượng và làm tròn.')); wrap.append(dt);
  }
  window.PowerTbc = {mount};
  const CSS = `.tbcd-head{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin:0 0 12px}.tbcd-head b{font-size:16px}.tbcd-head span{color:var(--muted,#7a8399);font-size:13px}
.tbcd-kpis{grid-template-columns:repeat(4,minmax(0,1fr));margin:0 0 14px}.tbcd-kpis .kpi .value small{font-size:12px;font-weight:500;color:var(--muted,#7a8399)}.tbcd-sub{font-size:11.5px;color:var(--muted,#7a8399);margin-top:2px}
.tbcd-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.tbcd-grid>.card{margin:0;min-width:0}.tbcd-cv{position:relative;height:300px;margin-bottom:10px}
.tbcd-ctl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0 10px}.tbcd-pills{display:flex;flex-wrap:wrap;gap:6px}.tbcd-pills button{border:1px solid var(--line,#d6dbe8);background:var(--card,#fff);color:var(--ink2,#3b4256);border-radius:999px;padding:4px 11px;font:600 12px Inter,sans-serif;cursor:pointer}.tbcd-pills button[aria-pressed=true]{background:#2938A8;border-color:#2938A8;color:#fff}
.tbcd-detail{margin-top:14px;font-size:13px}.tbcd-detail summary{cursor:pointer;font-weight:600;color:var(--ink2,#3b4256)}.tbcd-p{margin:8px 0;color:var(--muted,#7a8399);font-size:12.5px}
@media (max-width:1100px){.tbcd-grid{grid-template-columns:1fr}.tbcd-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
  const sty = document.createElement('style'); sty.textContent = CSS; document.head.append(sty);
})();
