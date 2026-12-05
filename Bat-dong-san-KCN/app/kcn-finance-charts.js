/* BĐS KCN · Tài chính ngành › 01: bộ chart tổng hợp theo mẫu báo cáo ngành (05/12/2026).
   Cột + đường tỷ lệ trục phải (nhãn đường trong khung), cột chồng, cột nhóm; chỉ số thực tế, KHÔNG có dự báo.
   Số = tổng các doanh nghiệp trong mẫu đang chọn (window.KCN_FIN qua IndustryFin; theo mảng: window.KCN_SEG).
   Quy tắc: mỗi kỳ chỉ cộng các mã CÓ ĐỦ mọi khoản mục của chart đó (like-for-like), kỳ không mã nào đủ thì bỏ; tooltip và dòng
   chú thích ghi "x/y mã". Tỷ lệ = tổng tử ÷ tổng mẫu trên cùng tập mã; mẫu số ≤ 0 thì không vẽ. Không nội suy, null ≠ 0. */
(() => {
'use strict';
window.KcnFinBlocks = window.KcnFinBlocks || [];
const fin = v => typeof v === 'number' && Number.isFinite(v);
const sum = a => a.reduce((x, y) => x + y, 0);
const NAVY = '#1D2678', STEEL = '#4f7396', SKY = '#8fb3d1', LINEC = '#5aa83c', AMBER = '#c98a00', PLUM = '#861C52', TEAL = '#2a9fa3', GREY = '#9aa3b2';

function install(ctx) {
  const {D, E, S, sel, esc, nf, el, qLabel} = ctx;
  const M = {mode: 'y'};                       // chart có khóa Năm / Quý riêng, mặc định Năm như mẫu
  const charts = new Map();                    // id → Chart.js instance
  const lbl = (mode, i) => mode === 'y' ? E.years[i] : qLabel(D.periods[i]);

  // like-for-like: mỗi kỳ cộng các mã có đủ mọi khoản mục
  function like(ms, mode = M.mode) {
    const s = sel(), L = E.labels(mode), pv = Object.fromEntries(ms.map(m => [m, E.per(m, s, mode)]));
    const out = {labels: L, n: [], tot: Object.fromEntries(ms.map(m => [m, []])), set: []};
    L.forEach((_, i) => {
      const ts = s.filter(t => ms.every(m => fin(pv[m][t][i])));
      out.set.push(ts); out.n.push(ts.length);
      ms.forEach(m => out.tot[m].push(ts.length ? sum(ts.map(t => pv[m][t][i])) : null));
    });
    return out;
  }
  const ratio = (a, b, sc = 100) => a.map((v, i) => fin(v) && fin(b[i]) && b[i] > 0 ? v / b[i] * sc : null);
  const r2 = v => fin(v) ? Math.round(v * 100) / 100 : null;

  // Cắt kỳ đầu / cuối không có số nào.
  function cut(labels, series, n) {
    let a = 0, b = labels.length - 1;
    const any = i => series.some(s => fin(s.values[i]));
    while (a <= b && !any(a)) a++; while (b > a && !any(b)) b--;
    return {labels: labels.slice(a, b + 1), n: n.slice(a, b + 1), series: series.map(s => ({...s, values: s.values.slice(a, b + 1).map(r2)}))};
  }

  /* ---------- Bộ vẽ: cột (nhóm / chồng) + đường tỷ lệ trục phải ---------- */
  const boxLabels = {id: 'kfBox', afterDatasetsDraw(ch) {
    const c = ch.ctx;
    ch.data.datasets.forEach((d, k) => {
      if (d.type !== 'line' || !d.$box || !ch.isDatasetVisible(k)) return;
      const meta = ch.getDatasetMeta(k), many = d.data.length > 12;
      c.save(); c.font = '600 11px Inter,Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      meta.data.forEach((p, i) => {
        const v = d.data[i]; if (!fin(v) || (many && i % Math.ceil(d.data.length / 10) !== 0)) return;
        const t = d.$fmt(v), w = c.measureText(t).width + 10;
        c.fillStyle = 'rgba(255,255,255,.94)'; c.strokeStyle = d.borderColor; c.lineWidth = 1.2;
        c.beginPath(); c.roundRect ? c.roundRect(p.x - w / 2, p.y - 18, w, 17, 3) : c.rect(p.x - w / 2, p.y - 18, w, 17); c.fill(); c.stroke();
        c.fillStyle = '#26324a'; c.fillText(t, p.x, p.y - 9.5);
      });
      c.restore();
    });
  }};
  function draw(id, host, cfg) {
    charts.get(id)?.destroy(); charts.delete(id);
    const {labels, series, n} = cfg, bars = series.filter(s => s.type !== 'line'), lines = series.filter(s => s.type === 'line');
    const stacked = !!cfg.stacked, many = labels.length > 14;
    const uL = cfg.unit || 'tỷ đồng', uR = cfg.unitR || '%';
    host.innerHTML = `<div class="kf-cv"><canvas role="img" aria-label="${esc(cfg.aria || cfg.title || '')}"></canvas></div><div class="kf-lg">${series.map(s => `<span><i class="${s.type === 'line' ? 'ln' : ''}" style="background:${s.color}"></i>${esc(s.name)}${s.type === 'line' ? ' - bên phải' : ''}</span>`).join('')}</div>`;
    if (!window.Chart) return;
    const sets = [...bars.map(s => ({type: 'bar', label: s.name, data: s.values, backgroundColor: s.color, borderRadius: 2, maxBarThickness: many ? 18 : 46, stack: stacked ? 's' : undefined, yAxisID: 'y', order: 2})),
      ...lines.map(s => ({type: 'line', label: s.name, data: s.values, borderColor: s.color, backgroundColor: s.color, borderWidth: 2.6, pointRadius: many ? 2 : 4, pointBackgroundColor: s.color, tension: .3, spanGaps: true, yAxisID: 'y1', order: 1, $box: !cfg.noBox, $fmt: v => nf(v, cfg.dR ?? 0) + uR}))];
    const d = cfg.dec ?? 0, fmtL = v => nf(v, d);
    const tick = {color: '#64748B', font: {size: 11.5}};
    const hasR = lines.length > 0;
    const rMax = hasR ? Math.max(...lines.flatMap(s => s.values).filter(fin), 1) : 1, rMin = hasR ? Math.min(...lines.flatMap(s => s.values).filter(fin), 0) : 0;
    const ch = new Chart(host.querySelector('canvas'), {type: 'bar', data: {labels, datasets: sets}, plugins: [boxLabels], options: {
      responsive: true, maintainAspectRatio: false, animation: {duration: 200}, interaction: {mode: 'index', intersect: false},
      layout: {padding: {top: hasR ? 14 : 4}},
      scales: {
        x: {stacked, grid: {display: false}, border: {color: '#D6DDE8'}, ticks: {...tick, maxRotation: many ? 60 : 0, autoSkip: true, autoSkipPadding: 6}},
        y: {stacked, beginAtZero: true, grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {...tick, callback: v => nf(v, 0)}, title: {display: true, text: uL, color: '#64748B', font: {size: 11}}},
        y1: {display: hasR, position: 'right', beginAtZero: rMin >= 0, suggestedMax: rMax * 1.15, grid: {drawOnChartArea: false}, border: {display: false}, ticks: {...tick, callback: v => nf(v, 0) + uR}}
      },
      plugins: {legend: {display: false}, tooltip: {backgroundColor: '#1D2678', padding: 10, cornerRadius: 8, usePointStyle: true,
        filter: x => fin(x.raw),
        callbacks: {title: x => `${labels[x[0].dataIndex]}${n && fin(n[x[0].dataIndex]) ? ` · ${n[x[0].dataIndex]}/${cfg.of} mã` : ''}`,
          label: x => `${x.dataset.label}: ${x.dataset.type === 'line' ? nf(x.raw, cfg.dR ?? 1) + uR : fmtL(x.raw) + ' ' + (cfg.unitShort || 'tỷ')}`}}}}});
    charts.set(id, ch);
  }

  /* ---------- Dựng khối: card + render ---------- */
  const REG = [];
  function add(id, title, sub, fn) {
    const c = ctx.card(id, title, sub);
    c.el.classList.add('kf-card');
    const run = () => {
      const st = sel();
      try {
        const cfg = fn(st);
        if (!cfg || !cfg.series.some(s => s.values.some(fin))) { charts.get(id)?.destroy(); charts.delete(id); c.host.innerHTML = '<p class="kc-gap">Chưa có số đủ khoản mục cho các mã đang chọn.</p>'; c.extra.innerHTML = ''; ctx.foot(c, ''); return; }
        const t = cut(cfg.labels, cfg.series, cfg.n || cfg.labels.map(() => null));
        cfg.of = st.length; draw(id, c.host, {...cfg, ...t});
        const nn = t.n.filter(fin); const last = nn.length ? nn[nn.length - 1] : null, mn = nn.length ? Math.min(...nn) : null;
        c.extra.innerHTML = `<div class="kf-cov">${cfg.note ? esc(cfg.note) + ' · ' : ''}${last != null ? `độ phủ ${mn === last ? last : mn + '–' + last}/${st.length} mã (kỳ cuối ${last}/${st.length})` : ''}</div>`;
        ctx.foot(c, cfg.unit || '');
      } catch (e) { c.host.innerHTML = `<p class="kc-gap">Không dựng được: ${esc(e.message)}</p>`; console.error(id, e); }
    };
    ctx.renders.push(run); REG.push(run);
    return c;
  }

  /* ---------- Khai báo chart ---------- */
  // A. Quy mô và lợi nhuận
  const cRev = add('kf-rev', 'Doanh thu thuần và biên lợi nhuận gộp', 'Tổng doanh thu thuần các doanh nghiệp trong mẫu; đường: LN gộp ÷ doanh thu · BCTC toàn doanh nghiệp', () => {
    const k = like(['revenue', 'gross']);
    return {labels: k.labels, n: k.n, series: [{name: 'Doanh thu thuần', color: NAVY, values: k.tot.revenue}, {name: 'Biên lợi nhuận gộp', type: 'line', color: LINE_C(), values: ratio(k.tot.gross, k.tot.revenue)}], aria: 'Doanh thu thuần và biên lợi nhuận gộp'};
  });
  const cProf = add('kf-prof', 'Lợi nhuận gộp, trước thuế, sau thuế', 'Các cột là tổng tỷ đồng; đường: LNST ÷ doanh thu thuần (biên LNST)', () => {
    const k = like(['revenue', 'gross', 'pbt', 'npat']);
    return {labels: k.labels, n: k.n, series: [{name: 'Lợi nhuận gộp', color: NAVY, values: k.tot.gross}, {name: 'Lợi nhuận trước thuế', color: STEEL, values: k.tot.pbt}, {name: 'Lợi nhuận sau thuế', color: SKY, values: k.tot.npat}, {name: 'Biên LNST', type: 'line', color: LINE_C(), values: ratio(k.tot.npat, k.tot.revenue)}], aria: 'Lợi nhuận gộp, trước thuế, sau thuế'};
  });
  const cGrp = add('kf-grp', 'Doanh thu theo nhóm doanh nghiệp', 'Cột chồng theo nhóm: KCN miền Bắc · KCN miền Nam · Đa ngành có mảng KCN', st => {
    const L = E.labels(M.mode), pv = E.per('revenue', st, M.mode);
    const series = D.groups.filter(g => ctx.S.groups.includes(g.id)).map(g => ({name: g.label, color: g.color, values: L.map((_, i) => { const v = st.filter(t => E.groupOf[t] === g.id).map(t => pv[t][i]).filter(fin); return v.length ? sum(v) : null; })}));
    const n = L.map((_, i) => st.filter(t => fin(pv[t][i])).length);
    return {labels: L, n, stacked: true, series, aria: 'Doanh thu thuần theo nhóm'};
  });
  // Doanh thu theo mảng (thuyết minh BCTC; chỉ kỳ đã đối chiếu tổng với doanh thu thuần)
  const SD = window.KCN_SEG || {cats: [], rev_cost: []};
  const cSeg = add('kf-seg', 'Doanh thu theo mảng kinh doanh', 'Theo thuyết minh doanh thu BCTC; mỗi cột chỉ cộng mã có số mảng khớp doanh thu thuần · năm và 9 tháng không cộng lẫn', st => {
    const catOf = c => c === 'adj' ? 'other' : c, cats = SD.cats.filter(c => c.id !== 'adj');
    const groups = [['Y2024', 'Năm 2024'], ['Y2025', 'Năm 2025'], ['9M2025', '9T/2025'], ['9M2026', '9T/2026']];
    const ok = (t, key) => SD.rev_cost.find(r => r.t === t && r.key === key && r.rev_status === 'ok');
    const labels = [], n = [], cols = cats.map(c => ({name: c.label, color: c.color, id: c.id, values: []}));
    // Năm: chỉ mã có cả 2024 và 2025 (cùng tập); 9T: mã có cả 9T/2025 và 9T/2026
    const pairs = [[['Y2024', 'Y2025']], [['9M2025', '9M2026']]];
    pairs.forEach(([[k0, k1]]) => {
      const ts = st.filter(t => ok(t, k0) && ok(t, k1));
      [k0, k1].forEach(key => {
        if (!ts.length) return;
        labels.push(`${groups.find(g => g[0] === key)[1]}`); n.push(ts.length);
        cols.forEach(c => { const v = sum(ts.map(t => sum(ok(t, key).rev.filter(x => x.add && catOf(x.cat) === c.id).map(x => x.v)))); c.values.push(v || null); });
      });
    });
    return {labels, n, stacked: true, series: cols.filter(c => c.values.some(v => fin(v) && v > 0)), aria: 'Doanh thu thuần theo mảng', note: 'năm: các mã có cả hai năm, 9T: các mã có cả hai kỳ 9T'};
  });

  // B. Chất lượng lợi nhuận: thu nhập tài chính, dòng tiền
  const cFin = add('kf-fin', 'Doanh thu tài chính so với LNTT', 'Doanh thu tài chính + lãi từ công ty liên kết; đường: tổng ÷ LNTT (chỉ vẽ khi tổng LNTT > 0)', () => {
    const k = like(['fin_income', 'assoc', 'pbt']);
    const asd = k.tot.assoc;
    return {labels: k.labels, n: k.n, stacked: true, series: [{name: 'Doanh thu hoạt động tài chính', color: NAVY, values: k.tot.fin_income}, {name: 'Lãi từ công ty liên kết, liên doanh', color: STEEL, values: asd}, {name: '(DTTC + liên kết) / LNTT', type: 'line', color: LINE_C(), values: ratio(k.tot.fin_income.map((v, i) => fin(v) && fin(asd[i]) ? v + asd[i] : null), k.tot.pbt)}], aria: 'Cơ cấu doanh thu tài chính'};
  });
  const cCf = add('kf-cf', 'Lưu chuyển tiền thuần: CFO, CFI, CFF', 'Tổng CFO · CFI · CFF của các mã có đủ cả ba (BCTC năm; quý chỉ khi có đủ ba dòng)', () => {
    const k = like(['cfo', 'cfi', 'cff']);
    return {labels: k.labels, n: k.n, series: [{name: 'CFO', color: LINE_C(), values: k.tot.cfo}, {name: 'CFI', color: NAVY, values: k.tot.cfi}, {name: 'CFF', color: SKY, values: k.tot.cff}], aria: 'Lưu chuyển tiền thuần'};
  });

  // C. Vốn nằm ở đâu
  const cCash = add('kf-cash', 'Cơ cấu tiền và đầu tư ngắn hạn', 'Cột chồng: tiền và tương đương tiền · đầu tư tài chính ngắn hạn (tiền gửi > 3 tháng); đường: tổng ÷ tổng tài sản', () => {
    const k = like(['cash', 'st_invest', 'total_assets']);
    return {labels: k.labels, n: k.n, stacked: true, series: [{name: 'Tiền và tương đương tiền', color: NAVY, values: k.tot.cash}, {name: 'Đầu tư tài chính ngắn hạn', color: STEEL, values: k.tot.st_invest}, {name: 'Tỷ trọng tiền + ĐTTC ngắn hạn / tổng tài sản', type: 'line', color: LINE_C(), values: ratio(k.tot.cash.map((v, i) => fin(v) && fin(k.tot.st_invest[i]) ? v + k.tot.st_invest[i] : null), k.tot.total_assets)}], aria: 'Cơ cấu tiền và đầu tư ngắn hạn', note: 'chưa có đầu tư tài chính dài hạn trong nguồn'};
  });
  const cAst = add('kf-ast', 'Cơ cấu tài sản (% tổng tài sản)', 'Cột chồng 100%: tiền + ĐTTC ngắn hạn · phải thu · hàng tồn kho & dở dang · xây dựng cơ bản dở dang · TSCĐ + BĐS đầu tư · khác', () => {
    const ms = ['cash', 'st_invest', 'receivables', 'receivables_lt', 'inventory', 'wip_lt', 'cip', 'ppe_net', 'inv_property', 'total_assets'];
    const k = like(ms), T = k.tot, g = (...a) => T.total_assets.map((_, i) => a.every(m => fin(T[m][i])) ? sum(a.map(m => T[m][i])) : null);
    const part = [['Tiền và đầu tư ngắn hạn', NAVY, g('cash', 'st_invest')], ['Phải thu (ngắn + dài hạn)', AMBER, g('receivables', 'receivables_lt')], ['Hàng tồn kho và chi phí dở dang dài hạn', TEAL, g('inventory', 'wip_lt')], ['Xây dựng cơ bản dở dang', PLUM, g('cip')], ['TSCĐ và BĐS đầu tư', STEEL, g('ppe_net', 'inv_property')]];
    const rows = part.map(([name, color, v]) => ({name, color, values: ratio(v, T.total_assets)}));
    const other = T.total_assets.map((_, i) => rows.every(r => fin(r.values[i])) ? Math.max(0, 100 - sum(rows.map(r => r.values[i]))) : null);
    return {labels: k.labels, n: k.n, stacked: true, unit: '% tổng tài sản', unitShort: '%', series: [...rows, {name: 'Khác', color: GREY, values: other}], dec: 1, aria: 'Cơ cấu tài sản'};
  });
  const cAdv = add('kf-adv', 'Tiền khách trả trước, doanh thu chưa thực hiện', 'Người mua trả tiền trước + doanh thu chưa thực hiện ngắn hạn và dài hạn (số dư cuối kỳ)', () => {
    const k = like(['adv_customers', 'unearned_st', 'unearned_lt']);
    return {labels: k.labels, n: k.n, stacked: true, series: [{name: 'Người mua trả tiền trước', color: NAVY, values: k.tot.adv_customers}, {name: 'Doanh thu chưa thực hiện ngắn hạn', color: STEEL, values: k.tot.unearned_st}, {name: 'Doanh thu chưa thực hiện dài hạn', color: SKY, values: k.tot.unearned_lt}], aria: 'Tiền khách hàng trả trước'};
  });

  // D. Nợ và tài trợ
  const cDebt = add('kf-debt', 'Cơ cấu vay nợ', 'Cột chồng: vay ngắn hạn · vay dài hạn; đường: nợ vay ÷ tổng tài sản', () => {
    const k = like(['st_debt', 'lt_debt', 'total_assets']);
    return {labels: k.labels, n: k.n, stacked: true, series: [{name: 'Vay dài hạn', color: STEEL, values: k.tot.lt_debt}, {name: 'Vay ngắn hạn', color: NAVY, values: k.tot.st_debt}, {name: 'Nợ vay / tổng tài sản', type: 'line', color: LINE_C(), values: ratio(k.tot.st_debt.map((v, i) => fin(v) && fin(k.tot.lt_debt[i]) ? v + k.tot.lt_debt[i] : null), k.tot.total_assets)}], aria: 'Cơ cấu vay nợ', dR: 1};
  });
  const cNet = add('kf-net', 'Nợ vay ròng và vốn chủ sở hữu', 'Nợ vay ròng = vay − tiền − ĐTTC ngắn hạn (âm = tiền ròng); đường: nợ vay ròng ÷ vốn chủ sở hữu', () => {
    const k = like(['net_debt', 'equity']);
    return {labels: k.labels, n: k.n, series: [{name: 'Nợ vay ròng', color: NAVY, values: k.tot.net_debt}, {name: 'Vốn chủ sở hữu', color: SKY, values: k.tot.equity}, {name: 'Nợ vay ròng / VCSH', type: 'line', color: LINE_C(), values: k.tot.net_debt.map((v, i) => fin(v) && fin(k.tot.equity[i]) && k.tot.equity[i] > 0 ? v / k.tot.equity[i] * 100 : null)}], aria: 'Nợ vay ròng và vốn chủ', dR: 0};
  });
  function LINE_C() { return LINEC; }

  /* ---------- Khung khối ---------- */
  function build() {
    const wrap = el('div', 'kf-wrap');
    const bar = el('div', 'kf-bar');
    bar.innerHTML = `<b>Chart tổng hợp theo mẫu báo cáo ngành</b><span class="pf-seg pf-box" role="group" aria-label="Chu kỳ chart">${[['y', 'Năm'], ['q', 'Quý']].map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${M.mode === k}">${t}</button>`).join('')}</span><span class="kf-hint">Chỉ số thực tế đến BCTC mới nhất, không có dự báo · mẫu và nhóm theo bộ lọc phía trên</span>`;
    bar.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { M.mode = b.dataset.k; bar.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.k === M.mode))); REG.forEach(f => f()); }));
    wrap.append(bar);
    const sec = (num, q, ...cs) => { const s = ctx.section(num || '·', q); s.append(ctx.grid2(...cs)); wrap.append(s); };
    sec('1', 'Doanh thu và lợi nhuận đến từ đâu, biên lợi nhuận ra sao?', cRev, cProf);
    sec('2', 'Doanh thu phân theo nhóm doanh nghiệp và theo mảng kinh doanh', cGrp, cSeg);
    sec('3', 'Lợi nhuận có được chuyển thành tiền và có phụ thuộc thu nhập tài chính không?', cFin, cCf);
    sec('4', 'Vốn đang nằm ở đâu: tiền, phải thu, tồn kho, xây dựng dở dang, tài sản cố định?', cCash, cAst);
    sec('5', 'Nguồn tài trợ cho vốn: tiền khách trả trước, vay nợ, nợ vay ròng', cAdv, cDebt, cNet);
    style();
    return wrap;
  }
  function style() {
    if (document.getElementById('kf-style')) return;
    const st = document.createElement('style'); st.id = 'kf-style';
    st.textContent = `.kf-bar{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:14px 0 4px;font-size:13px}.kf-hint{color:var(--muted,#7a8399);font-size:11.5px}
.kf-cv{position:relative;height:300px}.kf-lg{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:8px;font-size:12px;color:var(--ink2,#3b4256)}.kf-lg span{display:inline-flex;align-items:center;gap:6px}.kf-lg i{width:11px;height:11px;border-radius:2px;display:inline-block}.kf-lg i.ln{height:3px;width:16px;border-radius:2px}
.kf-cov{margin-top:6px;font-size:11px;color:var(--muted,#7a8399)}.kf-wrap .chart-sub{font-size:12px}`;
    document.head.append(st);
  }
  return {build};
}
let K = null;
window.KcnFinBlocks.push({id: 'charts', order: 15, build: ctx => (K || (K = install(ctx))).build()});
})();
