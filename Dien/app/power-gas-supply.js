/* Điện › Bức tranh ngành › Nhiệt điện khí: Theo dõi nguồn cung khí cho nhiệt điện (Gas Supply Monitor, 04/12/2026).
   Dữ liệu: data/gas-supply.js (scripts/build_gas_supply.py ← data/gas/pgv_gas.json từ bản tin nhà đầu tư PGV + sản lượng nhà máy điện khí Đông Nam Bộ).
   Không nội suy, không lấy trung điểm của khoảng công bố, không tính tổng/tỷ trọng LNG khi thiếu một cấu phần, không tự đặt ngưỡng "thiếu khí" (chưa có số liệu nhu cầu khí). */
(() => {
  'use strict';
  const D = window.GAS_SUPPLY;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
  const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) + '%' : '—';
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const dmy = d => d ? d.split('-').reverse().join('/') : null;
  const lab = m => 'T' + +m.slice(5, 7) + '/' + m.slice(2, 4);
  const days = m => new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
  const prevYear = m => `${+m.slice(0, 4) - 1}${m.slice(4)}`;
  const addM = (m, k) => { const i = +m.slice(0, 4) * 12 + +m.slice(5, 7) - 1 + k; return `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`; };
  const tint = (hex, a) => { const m = hex.match(/^#(..)(..)(..)$/); return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})`; };
  const YC = {2019: '#C7CCE4', 2020: '#B0B8DA', 2021: '#9AA5D0', 2022: '#7F8CC2', 2023: '#6171C5', 2024: '#2E8B8B', 2025: '#C98A00', 2026: '#861C52'};

  const ETYPE = {supply_restriction: 'hạn chế/suy giảm cấp khí', lng: 'LNG', maintenance: 'bảo dưỡng', new_source: 'nguồn khí mới'};
  function mount(host) {
    if (!D || !D.records?.length) { host.innerHTML = ''; return; }
    host.innerHTML = '';
    const R = Object.fromEntries(D.records.map(r => [r.period, r]));
    const last = D.records.at(-1).period;
    const st = {n: 24, c1: 'abs', ma3: false, ma12: false, scope: new Set(D.plants.map(p => p.id)), c4: 'price'};
    let charts = [];
    const wrap = el('section', 'gsm'); host.append(wrap);
    wrap.append(el('div', 'gsm-title', 'Theo dõi nguồn cung khí cho nhiệt điện'));

    /* ---- chuỗi dữ liệu ---- */
    // Trước 2024 bản tin ghi khả năng cấp khí của cả khu vực Đông Nam Bộ (15–18 triệu m³/ngày), từ 2024 ghi "nội địa" (8–10): khác định nghĩa nên tách riêng, không dùng chung cho MoM/YoY/trung bình
    const legacy = r => !!r && r.period < '2024-01';
    const sPointRaw = r => r && fin(r.domestic_gas_supply_point_mcmd) ? r.domestic_gas_supply_point_mcmd : null;
    const sPoint = r => legacy(r) ? null : sPointRaw(r);
    const sDerived = r => r && !legacy(r) && sPointRaw(r) == null && fin(r.domestic_gas_supply_mcm) ? r.domestic_gas_supply_mcm / days(r.period) : null;  // công bố tổng tháng: quy ra bình quân ngày (số quy đổi)
    const sLegacyPt = r => legacy(r) ? sPointRaw(r) : null;
    const sLegacyRange = r => legacy(r) && sPointRaw(r) == null && fin(r.domestic_gas_supply_min_mcmd) && fin(r.domestic_gas_supply_max_mcmd) ? [r.domestic_gas_supply_min_mcmd, r.domestic_gas_supply_max_mcmd] : null;
    const sMin = r => r && !legacy(r) && fin(r.domestic_gas_supply_min_mcmd) ? r.domestic_gas_supply_min_mcmd : null, sMax = r => r && !legacy(r) && fin(r.domestic_gas_supply_max_mcmd) ? r.domestic_gas_supply_max_mcmd : null;
    const isRange = r => r && sPoint(r) == null && fin(sMin(r)) && fin(sMax(r)) && sMin(r) !== sMax(r);
    const sVal = r => sPoint(r) ?? sDerived(r) ?? (r && fin(sMin(r)) && sMin(r) === sMax(r) ? sMin(r) : null);  // chỉ số một giá trị; khoảng thì không có
    const cMcm = r => !r ? null : fin(r.phumy_domestic_gas_consumption_mcm) ? {v: r.phumy_domestic_gas_consumption_mcm, derived: false} : fin(r.phumy_domestic_gas_consumption_mcmd) ? {v: r.phumy_domestic_gas_consumption_mcmd * days(r.period), derived: true} : null;
    const lng = r => r && fin(r.phumy_lng_consumption_mcm) ? r.phumy_lng_consumption_mcm : null;
    const months = () => { const first = D.records.find(r => fin(r.domestic_gas_supply_point_mcmd) || fin(r.domestic_gas_supply_mcm) || fin(r.domestic_gas_supply_min_mcmd) || fin(r.phumy_domestic_gas_consumption_mcmd) || fin(r.phumy_domestic_gas_consumption_mcm) || fin(r.domestic_gas_price_usd_mmbtu)).period, all = []; for (let m = first; m <= last; m = addM(m, 1)) all.push(m); return st.n ? all.slice(-st.n) : all; };
    const mom = m => { const a = sVal(R[m]), b = sVal(R[addM(m, -1)]); return fin(a) && fin(b) && b ? (a / b - 1) * 100 : null; };
    const yoy = m => { const a = sVal(R[m]), b = sVal(R[prevYear(m)]); return fin(a) && fin(b) && b ? (a / b - 1) * 100 : null; };
    const ma = (m, n) => { let s = 0; for (let i = 0; i < n; i++) { const v = sVal(R[addM(m, -i)]); if (!fin(v)) return null; s += v; } return s / n; };
    const meta = r => r ? [`Bản tin PGV ${r.bulletin || ''}${r.publication_date ? ' · công bố ' + dmy(r.publication_date) : ''}`] : [];

    /* ---- KPI + cảnh báo suy giảm ---- */
    const L = last, rL = R[L];
    const ref3 = (() => { const a = [1, 2, 3].map(i => sVal(R[addM(L, -i)])); return a.every(fin) ? a.reduce((s, v) => s + v, 0) / 3 : null; })();
    const lo = isRange(rL) ? sMin(rL) : sVal(rL), hi = isRange(rL) ? sMax(rL) : sVal(rL), ly = sVal(R[prevYear(L)]);
    const chg = (x, ref) => fin(x) && fin(ref) && ref ? (x / ref - 1) * 100 : null;
    const yL = chg(lo, ly), yH = chg(hi, ly), tL = chg(lo, ref3), tH = chg(hi, ref3);
    const rng = (a, b) => !fin(a) ? '—' : isRange(rL) ? `${sg(a)} … ${sg(b)}` : sg(a);
    // Cảnh báo chỉ nói về suy giảm nguồn cung (không phải thiếu khí): cả hai đầu của giá trị mới nhất đều thấp hơn cùng kỳ và thấp hơn trung bình 3 tháng trước
    const warn = fin(yL) && fin(yH) && fin(tL) && fin(tH) && yH < 0 && tH < 0;
    const lngShare = m => { const c = cMcm(R[m]), l = lng(R[m]); return c && fin(l) ? l / (c.v + l) * 100 : null; };
    const lm = (() => { for (let m = L; m >= D.records[0].period; m = addM(m, -1)) if (fin(lngShare(m))) return m; return null; })();
    const supTxt = isRange(rL) ? `${nf(sMin(rL))}–${nf(sMax(rL))}` : nf(sVal(rL));
    const tiles = [
      [`Khả năng cấp khí nội địa ĐNB ${lab(L)}`, supTxt, 'triệu m³/ngày', warn ? 'Cảnh báo suy giảm nguồn cung' : (fin(yL) || fin(tL) ? 'Chưa có cảnh báo suy giảm' : ''), warn],
      ['Thay đổi so cùng kỳ năm trước', rng(yL, yH), '', ly != null ? `cùng kỳ ${nf(ly)} triệu m³/ngày` : 'thiếu số cùng kỳ'],
      ['So với trung bình 3 tháng trước', rng(tL, tH), '', fin(ref3) ? `TB 3 tháng ${nf(ref3)}` : 'thiếu số 3 tháng trước'],
      [`Tỷ trọng LNG tại Phú Mỹ${lm ? ' ' + lab(lm) : ''}`, lm ? nf(lngShare(lm), 1) : '—', lm ? '%' : '', lm ? 'LNG ÷ (khí nội địa + LNG)' : 'thiếu số khí nội địa hoặc LNG']];
    const kp = el('section', 'grid kpis gsm-kpis', tiles.map(([l, v, u, s, w]) => `<div class="kpi${w ? ' gsm-warn' : ''}"><div class="label">${esc(l)}</div><div class="value">${esc(v)}${u ? ` <small>${esc(u)}</small>` : ''}</div><div class="gsm-sub">${esc(s || '')}</div></div>`).join(''));
    wrap.append(kp);
    wrap.append(el('div', 'gsm-asof', `Kỳ dữ liệu mới nhất: ${lab(L)}${rL?.publication_date ? ' · công bố ' + dmy(rL.publication_date) : ''}${D.source ? ' · ' + esc(D.source) : ''}`));

    /* ---- khung ---- */
    const ctl = el('div', 'pp-ctl gsm-ctl'); wrap.append(ctl);
    const pill = (items, isOn, pick, aria) => { const g = el('div', 'gsm-pills'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', aria); items.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.setAttribute('aria-pressed', String(isOn(k))); b.addEventListener('click', () => { pick(k); draw(); }); g.append(b); }); return g; };
    const grid = el('div', 'gsm-grid'); wrap.append(grid);
    const card = (title, sub, wide, extra) => { const c = el('div', 'card pp-card gsm-card' + (wide ? ' gsm-wide' : '')); c.dataset.noRecap = '1';
      c.innerHTML = `<div class="chart-title">${esc(title)}</div>${sub ? `<div class="chart-sub">${esc(sub)}</div>` : ''}<div class="pp-ctl gsm-cctl"></div><div class="gsm-cv"><canvas></canvas></div><div class="source-note"></div>`;
      const bar = c.querySelector('.gsm-cctl'); (extra || []).forEach(g => bar.append(g)); if (!extra?.length) bar.remove(); return {el: c, cv: c.querySelector('canvas'), note: c.querySelector('.source-note')}; };
    const opt = {responsive: true, maintainAspectRatio: false, animation: {duration: 200}, interaction: {mode: 'index', intersect: false}};
    const axY = (t, o = {}) => ({grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B'}, title: {display: !!t, text: t, color: '#64748B'}, ...o});
    const axX = (o = {}) => ({grid: {display: false}, ticks: {color: '#64748B', maxRotation: 55, autoSkip: true}, ...o});
    const leg = {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8}};
    const mk = (c, cfg, h = 300) => { c.el.querySelector('.gsm-cv').style.height = h + 'px'; charts.push(new Chart(c.cv, cfg)); grid.append(c.el); };
    const srcTxt = extra => { const u = rL?.source_url; return `Nguồn: bản tin nhà đầu tư EVNGENCO3 (PGV)${u ? ` — <a href="${esc(u)}" target="_blank" rel="noopener">bản tin ${esc(rL.bulletin || '')}</a>` : ''}${extra ? '. ' + extra : ''}`; };

    function chart1() {
      const ms = months();
      const c = card('01 · Khả năng cấp khí nội địa Đông Nam Bộ', st.c1 === 'abs' ? 'triệu m³/ngày · số công bố; thanh dọc là khoảng công bố (min–max), không lấy trung điểm' : st.c1 === 'yoy' ? '% so cùng tháng năm trước (chỉ tháng có số một giá trị cả hai năm)' : 'triệu m³/ngày · các năm so sánh theo tháng; thanh dọc là khoảng công bố', true, [
        pill([['abs', 'Giá trị tuyệt đối'], ['yoy', 'Tăng trưởng YoY'], ['season', 'Mùa vụ theo tháng']], k => k === st.c1, k => { st.c1 = k; }, 'Cách xem'),
        ...(st.c1 === 'abs' ? [pill([['ma3', 'TB trượt 3 tháng'], ['ma12', 'TB trượt 12 tháng']], k => st[k], k => { st[k] = !st[k]; }, 'Đường trung bình')] : [])]);
      const U = 'triệu m³/ngày', LEG_NOTE = 'Phạm vi gốc: cả khu vực Đông Nam Bộ — khác phạm vi nội địa từ 2024; không so sánh/tính YoY, MoM, trung bình trượt qua mốc 2023→2024';
      // nguồn công bố riêng của chỉ tiêu cấp khí (bản tin, trang, ngày công bố); thiếu thì lấy của bản ghi
      const supSrc = m => { const r = R[m], g = r?.group_source?.['group:supply_mcmd'] || r; if (!g) return null; const pg = g.source_page ?? g.page ?? r.source_page; return `Nguồn: bản tin PGV ${g.bulletin || r.bulletin || '—'}${pg ? ' · trang ' + pg : ''}${(g.publication_date || r.publication_date) ? ' · công bố ' + dmy(g.publication_date || r.publication_date) : ''}`; };
      const tipInfo = m => [`Kỳ dữ liệu: ${lab(m)}`, ...(legacy(R[m]) ? [LEG_NOTE] : []), ...(sDerived(R[m]) != null ? ['Quy ra bình quân ngày từ tổng tháng bản tin công bố'] : []), supSrc(m)].filter(Boolean);
      // chuỗi theo phạm vi: 2024+ nội địa (một giá trị / khoảng); trước 2024 cả khu vực ĐNB (điểm / khoảng gốc)
      const ptOf = m => legacy(R[m]) ? sLegacyPt(R[m]) : sVal(R[m]);
      const rgOf = m => legacy(R[m]) ? sLegacyRange(R[m]) : (isRange(R[m]) ? [sMin(R[m]), sMax(R[m])] : null);
      let cfg;
      if (st.c1 === 'abs') {
        const BLUE = '#2938A8', GREY = '#94A3B8';
        const hasMain = m => !legacy(R[m]);
        const ds = [{label: 'Khả năng cấp khí nội địa (số công bố)', data: ms.map(m => hasMain(m) ? sVal(R[m]) : null), borderColor: BLUE, backgroundColor: BLUE, borderWidth: 2.5, pointRadius: 3.5, tension: 0, spanGaps: false, order: 1}];
        if (ms.some(m => hasMain(m) && isRange(R[m]))) ds.push({type: 'bar', label: 'Khoảng công bố nội địa (min–max)', data: ms.map(m => hasMain(m) && isRange(R[m]) ? [sMin(R[m]), sMax(R[m])] : null), backgroundColor: tint(BLUE, .35), borderColor: BLUE, borderWidth: 1, barThickness: 14, order: 3});
        if (ms.some(m => legacy(R[m]) && (sLegacyPt(R[m]) != null || sLegacyRange(R[m])))) {
          ds.push({label: 'Cả khu vực ĐNB (trước 2024, khác phạm vi)', data: ms.map(m => sLegacyPt(R[m])), borderColor: GREY, backgroundColor: GREY, borderDash: [4, 4], borderWidth: 2, pointRadius: 3, tension: 0, spanGaps: false, order: 4});
          ds.push({type: 'bar', label: 'Khoảng cả khu vực ĐNB (trước 2024)', data: ms.map(m => sLegacyRange(R[m])), backgroundColor: tint(GREY, .35), borderColor: GREY, borderWidth: 1, barThickness: 12, order: 5});
        }
        if (st.ma3) ds.push({label: 'TB trượt 3 tháng', data: ms.map(m => ma(m, 3)), borderColor: '#C98A00', borderDash: [6, 4], borderWidth: 2, pointRadius: 0, tension: 0, spanGaps: false, order: 2});
        if (st.ma12) ds.push({label: 'TB trượt 12 tháng', data: ms.map(m => ma(m, 12)), borderColor: '#861C52', borderDash: [2, 3], borderWidth: 2, pointRadius: 0, tension: 0, spanGaps: false, order: 2});
        cfg = {type: 'line', data: {labels: ms.map(lab), datasets: ds}, options: {...opt, scales: {x: axX(), y: axY(U, {beginAtZero: false})}, plugins: {legend: leg, tooltip: {callbacks: {label: i => i.dataset.type === 'bar' ? `${i.dataset.label}: ${nf(i.raw?.[0])}–${nf(i.raw?.[1])} ${U}` : `${i.dataset.label}: ${nf(i.parsed.y, 2)} ${U}`, afterBody: it => { const m = ms[it[0].dataIndex]; return [...tipInfo(m), ...(legacy(R[m]) ? [] : [`So tháng trước: ${sg(mom(m))}`, `So cùng kỳ: ${sg(yoy(m))}`])]; }}}}}};
      } else if (st.c1 === 'yoy') {
        cfg = {type: 'bar', data: {labels: ms.map(lab), datasets: [{label: 'Tăng trưởng YoY (%)', data: ms.map(yoy), backgroundColor: ms.map(m => (yoy(m) ?? 0) < 0 ? '#C0392B' : '#1E8E5A'), borderRadius: 2}]}, options: {...opt, scales: {x: axX(), y: axY('%')}, plugins: {legend: {display: false}, tooltip: {callbacks: {label: i => `YoY: ${sg(i.parsed.y)}`, afterBody: it => { const m = ms[it[0].dataIndex], p = prevYear(m); return [`${lab(m)}: ${nf(sVal(R[m]), 2)} ${U}`, `${lab(p)}: ${nf(sVal(R[p]), 2)} ${U}`, ...(sDerived(R[m]) != null || sDerived(R[p]) != null ? ['Có kỳ quy ra bình quân ngày từ tổng tháng'] : []), supSrc(m), supSrc(p)].filter(Boolean); }}}}}};
      } else {
        const win = new Set(ms), cur = +last.slice(0, 4);
        const mm = (y, i) => `${y}-${String(i + 1).padStart(2, '0')}`;
        const years = [...new Set(ms.map(m => +m.slice(0, 4)))].filter(y => Array.from({length: 12}, (_, i) => mm(y, i)).some(m => win.has(m) && (ptOf(m) != null || rgOf(m)))).sort();
        const ds = [];
        years.forEach(y => {
          const old = y < 2024, isCur = y === cur, base = YC[y] || '#9AA5D0', col = isCur ? YC[2026] : tint(base, .85);
          const ms12 = Array.from({length: 12}, (_, i) => mm(y, i)), vis = m => win.has(m);
          ds.push({label: old ? `${y} (cả khu vực ĐNB)` : String(y), year: y, data: ms12.map(m => vis(m) ? ptOf(m) : null), borderColor: col, backgroundColor: col, borderWidth: isCur ? 3.5 : 1.6, borderDash: old ? [4, 4] : [], pointRadius: isCur ? 4 : 2.5, tension: 0, spanGaps: false});
          if (ms12.some(m => vis(m) && rgOf(m))) ds.push({type: 'bar', label: `${y} (khoảng)`, year: y, data: ms12.map(m => vis(m) ? rgOf(m) : null), backgroundColor: tint(isCur ? YC[2026] : base, .35), borderColor: col, borderWidth: 1, barThickness: isCur ? 10 : 7, grouped: false});
        });
        cfg = {type: 'line', data: {labels: Array.from({length: 12}, (_, i) => 'T' + (i + 1)), datasets: ds}, options: {...opt, scales: {x: axX(), y: axY(U, {beginAtZero: false})}, plugins: {legend: {...leg, labels: {...leg.labels, filter: it => !/\(khoảng\)$/.test(it.text)}}, tooltip: {callbacks: {label: i => { const m = mm(i.dataset.year, i.dataIndex), rg = i.dataset.type === 'bar'; return [`${i.dataset.year}: ${rg ? nf(i.raw?.[0]) + '–' + nf(i.raw?.[1]) + ' (khoảng công bố)' : nf(i.parsed.y, 2)} ${U}`, ...tipInfo(m).map(t => '   ' + t)]; }}}}}};
      }
      mk(c, cfg, 340);
      c.note.innerHTML = srcTxt('Từ 2024 là khả năng cấp khí nội địa Đông Nam Bộ; trước 2024 bản tin ghi cả khu vực Đông Nam Bộ (số lớn hơn), vẽ riêng nét đứt, không nối với chuỗi nội địa và không tính YoY/MoM/trung bình xuyên mốc này. Tháng chỉ có tổng tháng được quy ra bình quân ngày. Không đặt ngưỡng thiếu khí vì chưa có số liệu nhu cầu khí cùng phạm vi.');
      if (st.c1 === 'abs' && D.events?.length) {
        const ev = el('div', 'gsm-events');
        ev.innerHTML = '<b>Sự kiện nguồn cung khí</b>' + D.events.slice().sort((a, b) => (a.date_occurred || a.date_planned || '').localeCompare(b.date_occurred || b.date_planned || '')).map(e => `<span class="gsm-ev ${e.status === 'planned' ? 'gsm-ev-plan' : ''}" title="${esc(e.text || '')}${e.published ? ' · công bố ' + dmy(e.published) : ''}"><i></i>${esc(dmy(e.date_occurred || e.date_planned) || '')} ${esc(ETYPE[e.type] || e.type || '')}${e.status === 'planned' ? ' (dự kiến)' : ''}</span>`).join('');
        c.el.querySelector('.gsm-cv').after(ev);
      }
    }

    function chart2() {
      const ms = months().filter(m => cMcm(R[m]) || fin(lng(R[m]))); if (!ms.length) return;
      const c = card('02 · Cơ cấu nhiên liệu tiêu thụ tại cụm điện Phú Mỹ', 'triệu m³/tháng · cột chồng; đường là tỷ trọng LNG (chỉ khi có đủ khí nội địa và LNG)', false);
      const dom = ms.map(m => cMcm(R[m])?.v ?? null), lg = ms.map(m => lng(R[m]));
      const o = {...opt, scales: {x: axX({stacked: true}), y: axY('triệu m³/tháng', {stacked: true, beginAtZero: true}), y2: axY('% LNG', {position: 'right', grid: {drawOnChartArea: false}, beginAtZero: true, max: 100})}, plugins: {legend: leg, tooltip: {callbacks: {label: i => i.dataset.yAxisID === 'y2' ? `${i.dataset.label}: ${nf(i.parsed.y, 1)}%` : `${i.dataset.label}: ${nf(i.parsed.y, 1)} triệu m³`, afterBody: it => { const m = ms[it[0].dataIndex], cc = cMcm(R[m]), l = lng(R[m]), py = prevYear(m), cy = cMcm(R[py]); const L = [`Khí nội địa: ${cc ? nf(cc.v, 1) + (cc.derived ? ' (quy đổi từ bình quân ngày × số ngày)' : '') : '—'}`, `LNG: ${nf(l, 1)}`, `Tổng: ${cc && fin(l) ? nf(cc.v + l, 1) : '—'}`, `Tỷ trọng LNG: ${fin(lngShare(m)) ? nf(lngShare(m), 1) + '%' : '—'}`]; if (cc && cy) L.push(`Khí nội địa YoY: ${sg((cc.v / cy.v - 1) * 100)}`); return [...L, ...meta(R[m])]; }}}}};
      mk(c, {type: 'bar', data: {labels: ms.map(lab), datasets: [{label: 'Khí nội địa', data: dom, backgroundColor: '#2938A8', stack: 's', borderRadius: 2, order: 2}, {label: 'LNG', data: lg, backgroundColor: '#E0A526', stack: 's', borderRadius: 2, order: 2}, {type: 'line', label: 'Tỷ trọng LNG (%)', data: ms.map(lngShare), yAxisID: 'y2', borderColor: '#B8443A', backgroundColor: '#B8443A', borderWidth: 2.5, pointRadius: 3, spanGaps: false, order: 1}]}, options: o});
      c.note.innerHTML = srcTxt('Khí nội địa tháng = bình quân ngày × số ngày khi bản tin chỉ công bố bình quân ngày (số quy đổi). LNG tăng không đồng nghĩa thiếu khí nội địa.');
    }

    function chart3() {
      const ms = months(), P = D.plants.filter(p => st.scope.has(p.id)); if (!P.length) return;
      const out = m => { let s = 0, n = 0; P.forEach(p => { const v = D.output[p.id]?.[m]; if (fin(v)) { s += v; n++; } }); return n === P.length ? s : null; };
      const pl = D.plants.map(p => [p.id, p.name]);
      const c = card('03 · Khả năng cấp khí và huy động nhiệt điện khí', 'cột: sản lượng điện các nhà máy đang chọn (triệu kWh) · đường: khả năng cấp khí nội địa ĐNB (triệu m³/ngày)', false, [pill(pl, k => st.scope.has(k), k => { st.scope.has(k) ? (st.scope.size > 1 && st.scope.delete(k)) : st.scope.add(k); }, 'Nhà máy')]);
      const est = new Set(D.estimated_output || []);
      const o = {...opt, scales: {x: axX(), y: axY('triệu kWh', {beginAtZero: true}), y2: axY('triệu m³/ngày', {position: 'right', grid: {drawOnChartArea: false}})}, plugins: {legend: leg, tooltip: {callbacks: {label: i => i.dataset.yAxisID === 'y2' ? `${i.dataset.label}: ${isRange(R[ms[i.dataIndex]]) ? nf(sMin(R[ms[i.dataIndex]])) + '–' + nf(sMax(R[ms[i.dataIndex]])) : nf(i.parsed.y, 2)}` : `${i.dataset.label}: ${nf(i.parsed.y, 1)} triệu kWh`}}}};
      mk(c, {type: 'bar', data: {labels: ms.map(lab), datasets: [{label: 'Sản lượng điện (triệu kWh)', data: ms.map(out), backgroundColor: ms.map(m => est.has(m) && P.some(p => p.company === 'PGV') ? tint('#2938A8', .45) : '#2938A8'), borderRadius: 2, order: 2}, {type: 'line', label: 'Khả năng cấp khí nội địa ĐNB (triệu m³/ngày)', data: ms.map(m => sVal(R[m])), yAxisID: 'y2', borderColor: '#B8443A', backgroundColor: '#B8443A', borderWidth: 2.5, pointRadius: 3, spanGaps: false, order: 1}]}, options: o});
      c.note.innerHTML = srcTxt('Sản lượng điện từ số liệu nhà máy PGV (Phú Mỹ, Bà Rịa) và POW (Nhơn Trạch); tháng chỉ có đủ khi mọi nhà máy đang chọn có số. Chưa kiểm tra nhu cầu huy động, bảo dưỡng và giá điện nên không kết luận quan hệ nhân quả.');
    }

    function chart4() {
      const ms = months().filter(m => fin(R[m]?.domestic_gas_price_usd_mmbtu) || fin(R[m]?.lng_price_usd_mmbtu)); if (!ms.length) return;
      const hasL = ms.some(m => fin(R[m]?.lng_price_usd_mmbtu));
      const c = card('04 · Giá khí nội địa và giá LNG', 'USD/mmBTU · giá khí nội địa thanh toán bình quân của cụm điện Phú Mỹ' + (hasL ? '; giá LNG giao đến nhà máy' : ''), true);
      const ds = [{label: 'Giá khí nội địa Phú Mỹ', data: ms.map(m => R[m]?.domestic_gas_price_usd_mmbtu ?? null), borderColor: '#2938A8', backgroundColor: '#2938A8', borderWidth: 2.5, pointRadius: 2.5, tension: .15, spanGaps: false}];
      if (hasL) {
        ds.push({label: 'Giá LNG', data: ms.map(m => R[m]?.lng_price_usd_mmbtu ?? null), borderColor: '#E0A526', backgroundColor: '#E0A526', borderWidth: 2.5, pointRadius: 2.5, tension: .15, spanGaps: false});
        ds.push({label: 'Chênh lệch LNG − khí nội địa', data: ms.map(m => fin(R[m]?.lng_price_usd_mmbtu) && fin(R[m]?.domestic_gas_price_usd_mmbtu) ? R[m].lng_price_usd_mmbtu - R[m].domestic_gas_price_usd_mmbtu : null), borderColor: '#B8443A', borderDash: [6, 4], borderWidth: 2, pointRadius: 0, spanGaps: false});
      }
      mk(c, {type: 'line', data: {labels: ms.map(lab), datasets: ds}, options: {...opt, scales: {x: axX(), y: axY('USD/mmBTU')}, plugins: {legend: leg, tooltip: {callbacks: {label: i => `${i.dataset.label}: ${nf(i.parsed.y, 2)}`, afterBody: it => meta(R[ms[it[0].dataIndex]])}}}}}, 300);
      c.note.innerHTML = srcTxt(hasL ? 'Giá LNG là giá giao đến nhà máy theo bản tin, không phải giá benchmark quốc tế.' : 'Bản tin PGV chưa công bố giá LNG giao đến nhà máy nên chưa vẽ giá LNG và chênh lệch; giá benchmark quốc tế (JKM, Henry Hub) xem ở mục Giá khí & LNG quốc tế.');
    }

    function draw() {
      charts.forEach(c => c.destroy()); charts = []; grid.innerHTML = ''; ctl.innerHTML = '';
      ctl.append(pill([[12, '12 tháng'], [24, '24 tháng'], [36, '36 tháng'], [60, '60 tháng'], [0, 'Tất cả']], k => k === st.n, k => { st.n = k; }, 'Khoảng thời gian'));
      [chart1, chart2, chart3, chart4].forEach(f => { try { f(); } catch (e) { console.error('[gas-supply]', f.name, e); } });
    }
    draw();
  }
  window.PowerGasSupply = {mount};
  const CSS = `.gsm{margin:0 0 26px}.gsm-title{font:700 17px Inter,sans-serif;margin:0 0 12px;color:var(--ink,#1d2333)}.gsm-asof{font-size:12px;color:var(--muted,#7a8399);margin:-4px 0 10px}
.gsm-kpis{grid-template-columns:repeat(4,minmax(0,1fr));margin:0 0 6px}.gsm-kpis .kpi .value small{font-size:12px;font-weight:500;color:var(--muted,#7a8399)}.gsm-sub{font-size:11.5px;color:var(--muted,#7a8399);margin-top:2px}.gsm-warn{border-color:#C98A00}.gsm-warn .gsm-sub{color:#9a6a00;font-weight:600}
.gsm-ctl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0 10px}.gsm-cctl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0 10px}.gsm-pills{display:flex;flex-wrap:wrap;gap:6px}
.gsm-pills button{border:1px solid var(--line,#d6dbe8);background:var(--card,#fff);color:var(--ink2,#3b4256);border-radius:999px;padding:4px 11px;font:600 12px Inter,sans-serif;cursor:pointer}.gsm-pills button[aria-pressed=true]{background:#2938A8;border-color:#2938A8;color:#fff}
.gsm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.gsm-grid>.card{margin:0;min-width:0}.gsm-wide{grid-column:1/-1}.gsm-cv{position:relative;margin-bottom:10px}
.gsm-events{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin:0 0 10px;font-size:12px;color:var(--ink2,#3b4256)}.gsm-ev{display:inline-flex;align-items:center;gap:5px}.gsm-ev i{width:9px;height:9px;border-radius:50%;background:#B8443A}.gsm-ev-plan i{background:transparent;border:2px solid #B8443A}
@media (max-width:1100px){.gsm-grid{grid-template-columns:1fr}.gsm-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
  const sty = document.createElement('style'); sty.textContent = CSS; document.head.append(sty);
})();
