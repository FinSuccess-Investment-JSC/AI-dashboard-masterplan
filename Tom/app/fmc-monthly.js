/* Tôm › Bức tranh ngành › Sản lượng doanh nghiệp (08/12/2026): bản tin hoạt động tháng của FMC (Sao Ta) từ window.FMC_MONTHLY
   (data/fmc-monthly.js do scripts/update_fmc_monthly.py dựng; mỗi số có URL, ngày công bố, câu trích). app/seafood-frame.js gọi FMCMonthlyDashboard.mount().
   Chuỗi doanh số tháng (row.chart_sales): số FMC công bố › doanh thu FMC công bố › số báo chí dẫn/suy ra; YoY, YTD, rolling, mùa vụ tính trên chuỗi này. */
(() => {
  'use strict';
  const {rows, coverage} = window.FMC_MONTHLY || {};
  const latest = rows?.findLast(row => Object.keys(row.evidence).length);
  if (!latest) return;

  const fmt = (value, digits = 1) => value == null ? '—' : value.toLocaleString('vi-VN', {maximumFractionDigits: digits});
  const pct = value => value == null ? '—' : `${value > 0 ? '+' : ''}${fmt(value)}%`;
  const millions = value => value == null ? null : value / 1e6;
  const date = value => value?.split('-').reverse().join('/');
  const palette = ['#2938a8', '#118075', '#bd7618', '#ba4867', '#69768c', '#9aa3b2'];
  const GROUPS = {
    sales: {label: 'Doanh số FMC công bố', metric: 'sales_usd', color: 0},
    consolidated_revenue: {label: 'Doanh thu FMC công bố (bản tin ghi "doanh thu hợp nhất")', metric: 'bulletin_consolidated_revenue_usd', color: 2},
    reference: {label: 'Số báo chí dẫn lại / suy ra', metric: 'reference_sales_usd', color: 5},
  };
  const SCOPE = {consolidated: 'Hợp nhất', unclear: 'Chưa rõ phạm vi', parent: 'Công ty mẹ'};
  const STATUS = {reported: 'Đã công bố', preliminary: 'Sơ bộ', estimate: 'Ước tính', derived: 'Suy ra từ hai kỳ lũy kế'};
  const labels = [
    'Doanh số tiêu thụ', 'Tôm sản xuất', 'Tôm tiêu thụ', 'Nông sản sản xuất', 'Nông sản tiêu thụ',
    'Doanh số riêng mảng tôm', 'Doanh số riêng mảng nông sản', 'Tôm tự nuôi thu hoạch',
    'Diện tích vùng nuôi', 'Doanh thu hợp nhất theo nhãn bản tin',
  ];

  function el(tag, cls, content) {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = content || '';
    return node;
  }

  function sourceLink(url, label) {
    const anchor = el('a', '', label);
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    return anchor;
  }

  function picker(items, active, action, label) {
    const bar = el('div', 'axis-mode fmc-picker');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', label);
    for (const [value, label] of items) {
      const button = el('button', 'axis-btn', label);
      button.type = 'button';
      button.classList.toggle('active', value === active);
      button.setAttribute('aria-pressed', String(value === active));
      button.addEventListener('click', () => {
        for (const child of bar.children) {
          child.classList.toggle('active', child === button);
          child.setAttribute('aria-pressed', String(child === button));
        }
        action(value);
      });
      bar.append(button);
    }
    return bar;
  }

  function plot(label, value, color, type = 'line', axis = 'y', extra = {}) {
    return {label, value, color: palette[color], type, axis, extra};
  }

  // Ô sản lượng không do bản tin tháng công bố trực tiếp: phương pháp + công thức
  const byPeriod = new Map((rows || []).map(r => [r.period, r]));
  function methodLines(e) {
    if (!e || !['derived', 'estimate'].includes(e.status)) return [];
    const lines = [e.status === 'estimate' ? 'Ước tính (không phải số công bố)' : 'Tính từ quyết toán quý (BCTC hợp nhất) trừ các tháng đã công bố'];
    if (e.quote) lines.push(e.quote);
    if (e.notes) lines.push(e.notes);
    return lines;
  }
  function yoyInputs(row, metric) {
    if (!row || row.yoy_pct?.[metric] == null) return [];
    const [y, m] = row.period.split('-');
    const base = byPeriod.get(`${+y - 1}-${m}`);
    const flag = [[row, 'kỳ này'], [base, 'kỳ gốc']].filter(([r]) => ['derived', 'estimate'].includes(r?.evidence?.[metric]?.status))
      .map(([r, label]) => `${label} ${date(r.period)} ${r.evidence[metric].status === 'estimate' ? 'là số ước tính' : 'là số tính từ quyết toán quý'}`);
    return flag.length ? ['Có đầu vào không công bố trực tiếp: ' + flag.join('; ')] : [];
  }

  // Tooltip của cột doanh số: nhãn gốc, phạm vi, trạng thái, nguồn, ngày công bố, YoY FMC công bố
  function salesDetail(row) {
    const c = row?.chart_sales;
    const e = c && row.evidence[c.metric];
    if (!e) return [];
    const lines = [`Nhãn: ${e.label_text || GROUPS[c.group].label}`, `Phạm vi: ${SCOPE[e.scope] || (c.group === 'reference' ? SCOPE.unclear : SCOPE.consolidated)}`,
      `Trạng thái: ${STATUS[e.status] || e.status}`];
    lines.push(`Nguồn: ${e.outlet || 'FMC · bản tin tháng'}${e.publication_date ? ` · CB ${date(e.publication_date)}` : ''}`);
    if (e.disclosed_yoy_pct != null) lines.push(`YoY FMC công bố: ${e.disclosed_yoy_qualifier ? e.disclosed_yoy_qualifier + ' ' : ''}${pct(e.disclosed_yoy_pct)}`);
    if (e.alternates?.length) lines.push(`Nguồn khác: ${e.alternates.map(a => `${fmt(millions(a.value), 2)} (${a.outlet || 'không rõ'})`).join('; ')}`);
    return lines;
  }

  function mount() {
    const root = el('div', 'fmc-monthly');
    const draws = [];
    const range = 36;   // 36 tháng gần nhất
    const selection = () => rows.filter(row => row.period <= latest.period).slice(-range);
    const redraw = () => draws.forEach(draw => draw(selection()));
    // Chuỗi doanh số tháng đang hiển thị (số FMC công bố, kèm số suy ra/báo chí dẫn ở tháng FMC chưa công bố riêng); YoY, YTD, rolling, mùa vụ đều tính trên chuỗi này
    const shownValue = new Map(rows.map(r => [r.period, r.chart_sales ? r.chart_sales.value_usd : null]));
    const back = (period, k) => { const [y, m] = period.split('-').map(Number), n = y * 12 + m - 1 - k; return `${Math.floor(n / 12)}-${String(n % 12 + 1).padStart(2, '0')}`; };
    const change = (a, b) => a == null || b == null || b === 0 ? null : (a / b - 1) * 100;
    const shownYoY = period => change(shownValue.get(period), shownValue.get(back(period, 12)));
    const rollingShown = (period, n) => {
      let sum = 0;
      for (let k = 0; k < n; k++) { const v = shownValue.get(back(period, k)); if (v == null) return null; sum += v; }
      return sum;
    };
    const ytdShown = period => rollingShown(period, +period.slice(5));
    const ref = Object.values(latest.evidence).sort((a, b) => b.publication_date.localeCompare(a.publication_date))[0];
    const header = el('p', 'chart-sub', `Kỳ ${date(latest.period)} · Công bố ${date(ref.publication_date)} · `);
    header.append(sourceLink(ref.source_url, 'Bản tin FMC'));
    const kpis = el('div', 'grid kpis fmc-kpis');
    const latestSales = shownValue.get(latest.period);
    for (const [label, value, note] of [
      ['Doanh số tháng', latestSales == null ? '—' : `${fmt(millions(latestSales), 2)} triệu USD`, 'Theo bản tin tháng'],
      ['Doanh số YoY', pct(shownYoY(latest.period)), 'So cùng tháng năm trước'],
      ['Tôm tiêu thụ', latest.shrimp_sales_tonnes == null ? '—' : `${fmt(latest.shrimp_sales_tonnes, 0)} tấn`, 'Tôm thành phẩm'],
      ['Tôm tiêu thụ YoY', pct(latest.yoy_pct.shrimp_sales_tonnes), 'So cùng tháng'],
      ['Doanh số YTD', ytdShown(latest.period) == null ? '—' : `${fmt(millions(ytdShown(latest.period)), 2)} triệu USD`, 'Từ tháng 1'],
      ['Doanh số YTD YoY', pct(change(ytdShown(latest.period), ytdShown(back(latest.period, 12)))), 'So cùng số tháng'],
    ]) {
      if (value === '—') continue;   // không hiện ô trống (vd YTD khi tháng 1 dùng nhãn doanh thu hợp nhất)
      const tile = el('div', 'card kpi');
      tile.append(el('div', 'label', label), el('div', 'value', value), el('div', 'chart-sub', note));
      kpis.append(tile);
    }
    root.append(header, kpis);

    function section(title) {
      const grid = el('div', 'grid two');
      root.append(el('h3', 'subhead', title), grid);
      return grid;
    }

    function card(parent, id, title, unit, lines, opts = {}) {
      if (!rows.some(row => lines.some(spec => spec.value(row) != null))) return;
      const article = el('article', 'card fmc-card');
      article.dataset.blockId = 'fmc-' + id;
      article.dataset.updateKind = 'document';
      article.dataset.cadence = 'monthly';
      article.append(el('div', 'chart-title', title), el('div', 'chart-sub', unit));
      let mode = 'absolute';
      if (opts.modes) article.append(picker([['absolute', 'Giá trị'], ['yoy', 'YoY']], mode,
        value => { mode = value; draw(selection()); }, title));
      const holder = el('div', 'fmc-canvas');
      const canvas = el('canvas', '');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', title);
      holder.append(canvas);
      const source = el('div', 'source-note');
      article.append(holder);
      if (opts.sourceExtra) article.append(el('div', 'chart-sub fmc-mixnote', opts.sourceExtra));
      article.append(source);
      if (opts.note) {
        const details = el('details', 'note-icon');
        details.append(el('summary', '', 'ⓘ Lưu ý dữ liệu'), el('div', '', opts.note));
        if (opts.noteExtra) details.append(opts.noteExtra);
        article.append(details);
      }
      parent.append(article);

      let chart;
      function draw(selected) {
        if (opts.matched) selected = selected.filter(opts.matched);
        const metric = opts.metric || 'sales_usd';
        const last = selected.findLast(r => r.evidence[metric]);
        const evidence = last?.evidence[metric];
        opts.onDraw?.(selected);
        source.replaceChildren('Nguồn: ', evidence ? sourceLink(evidence.source_url, 'FMC · Bản tin') : 'FMC · Bản tin');
        if (evidence) source.append(` · Kỳ ${date(last.period)} · CB ${date(evidence.publication_date)}`);
        const industry = selected.findLast(r => r.vn_shrimp_export_yoy_pct != null && r.industry_source_url);
        if (opts.industry && industry) source.append(' · ', sourceLink(industry.industry_source_url, 'VASEP'));
        if (!window.Chart) return;
        let ticks = selected.map(row => date(row.period));
        let chosen = mode === 'yoy' ? opts.modes : lines;
        if (opts.overlay) {
          ticks = Array.from({length: 12}, (_, i) => 'T' + (i + 1));
          const years = [...new Set(selected.map(row => row.period.slice(0, 4)))];
          chosen = years.flatMap((year, i) => {
            const entries = selected.filter(row => row.period.startsWith(year));
            if (!entries.some(row => lines[0].value(row) != null)) return [];
            return [plot(year, tick => {
              const entry = entries.find(row => +row.period.slice(-2) === +tick.slice(1));
              return entry ? lines[0].value(entry) : null;
            }, year === latest.period.slice(0, 4) ? 0 : 1 + i % 4)];
          });
        }
        const axis = mode === 'yoy' ? '%' : unit;
        chart?.destroy();
        const points = opts.overlay ? ticks : selected;
        const empty = !chosen.some(spec => points.some(point => spec.value(point) != null));
        article.hidden = empty && !opts.modes;
        if (article.hidden) return;
        chart = new Chart(canvas, {
          type: 'line',
          data: {labels: ticks, datasets: chosen.map(spec => ({
            label: spec.label, type: spec.type, yAxisID: spec.axis,
            data: points.map(spec.value),
            backgroundColor: spec.type === 'bar' ? spec.color + 'b3' : spec.color,
            borderColor: spec.color, borderWidth: spec.type === 'bar' ? 0 : 2,
            pointRadius: ticks.length > 45 ? 1 : 2, spanGaps: false,
            unit: spec.axis === 'y1' ? opts.right : axis, ...spec.extra,
          }))},
          options: {animation: false, responsive: true, maintainAspectRatio: false,
            interaction: {mode: 'index', intersect: false},
            plugins: {legend: {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8}},
              tooltip: {callbacks: {label: ctx => {
                  const e = ctx.dataset.metric && points[ctx.dataIndex]?.evidence?.[ctx.dataset.metric];
                  const digits = ctx.dataset.unit === 'tấn' ? 0 : 2;   // tấn: lưu phần thập phân, chỉ làm tròn khi hiển thị
                  return `${ctx.dataset.label}: ${e?.status === 'estimate' ? '≈' : ''}${fmt(ctx.parsed.y, digits)} ${ctx.dataset.unit}`;
                },
                afterLabel: ctx => {
                  if (opts.detail && ctx.dataset.type === 'bar') return opts.detail(points[ctx.dataIndex]);
                  if (ctx.dataset.metric) return methodLines(points[ctx.dataIndex]?.evidence?.[ctx.dataset.metric]);
                  if (ctx.dataset.yoyOf) return yoyInputs(points[ctx.dataIndex], ctx.dataset.yoyOf);
                  return [];
                }}}},
            scales: {x: {ticks: {maxTicksLimit: 12, maxRotation: 0}, grid: {display: false}},
              y: {beginAtZero: opts.zero ?? false, title: {display: true, text: axis}},
              ...(opts.right ? {y1: {position: 'right', grid: {drawOnChartArea: false},
                title: {display: true, text: opts.right}}} : {})}},
        });
      }
      draws.push(draw);
    }

    const sales = section('Doanh số và sức cầu');
    const shown = coverage.chart_sales?.all;
    const mixed = 'Bao gồm số suy ra (từ bản tin lũy kế của FMC) và số báo chí dẫn lại bên cạnh số doanh nghiệp công bố; chi tiết từng tháng xem tooltip và "Lưu ý dữ liệu".';
    const salesNote = 'YoY, lũy kế và rolling tính trên chuỗi doanh số tháng đang hiển thị; tháng trống là chưa tìm được số riêng tháng. YoY FMC công bố (nếu có) xem trong tooltip.';
    const mixNote = 'Mỗi tháng lấy số FMC công bố trong bản tin tháng; tháng FMC không công bố riêng thì dùng số báo chí dẫn lại hoặc số suy ra từ bản tin lũy kế. '
      + 'YoY so với cùng tháng năm trước trên chính chuỗi này. '
      + (shown ? `Độ phủ: ${shown.with_bar}/${shown.months} tháng có số. ` : '')
      + 'Tháng trống là chưa tìm được số riêng tháng.';
    const refList = el('div', 'fmc-refs');
    card(sales, 'sales', 'Doanh số theo tháng', 'triệu USD', [
      plot('Doanh số tháng', r => millions(shownValue.get(r.period)), 0, 'bar'),
      plot('YoY', r => shownYoY(r.period), 1, 'line', 'y1'),
    ], {right: '% YoY', zero: true, note: mixNote, noteExtra: refList, detail: salesDetail, sourceExtra: mixed, onDraw: selected => {
      const items = selected.filter(r => r.chart_sales && r.chart_sales.group !== 'sales');
      refList.hidden = !items.length;
      const list = el('ul', '');
      for (const r of items.slice().reverse()) {
        const e = r.evidence[r.chart_sales.metric];
        const li = el('li', '', `${date(r.period)} · ${fmt(millions(r.chart_sales.value_usd), 2)} triệu USD · ${GROUPS[r.chart_sales.group].label} · ${STATUS[e.status] || e.status} · `);
        li.append(sourceLink(e.source_url, e.outlet || 'Bản tin FMC'));
        if (e.publication_date) li.append(` · CB ${date(e.publication_date)}`);
        list.append(li);
      }
      refList.replaceChildren(el('b', '', `Các tháng dùng số báo chí dẫn lại hoặc số suy ra, trong khoảng đang xem (${items.length} tháng)`), list);
    }});
    const windows = [3, 12].filter(n => rows.some(r => rollingShown(r.period, n) != null));
    const rollingTitle = windows.length === 2 ? 'Doanh số 3 và 12 tháng gần nhất' : 'Doanh số 3 tháng gần nhất';
    card(sales, 'rolling', rollingTitle, 'triệu USD',
      windows.map((n, i) => plot(`Rolling ${n}M`, r => millions(rollingShown(r.period, n)), i)),
      {modes: windows.map((n, i) => plot(`Rolling ${n}M`, r => change(rollingShown(r.period, n), rollingShown(back(r.period, 12), n)), i)), sourceExtra: mixed,
        note: 'Cộng các tháng của chuỗi doanh số tháng (cần đủ mọi tháng trong cửa sổ); so cùng kỳ là so với cùng cửa sổ năm trước.'});
    card(sales, 'season', 'Mùa vụ doanh số', 'triệu USD',
      [plot('Doanh số', r => millions(shownValue.get(r.period)), 0)], {overlay: true, note: salesNote, sourceExtra: mixed});

    const shrimp = section('Sản lượng và hiệu suất tiêu thụ');
    const shrimpMetric = 'shrimp_sales_tonnes';
    card(shrimp, 'volume', 'Tôm thành phẩm sản xuất và tiêu thụ', 'tấn', [
      plot('Sản xuất', r => r.shrimp_production_tonnes, 0, 'bar', 'y', {metric: 'shrimp_production_tonnes'}),
      plot('Tiêu thụ', r => r.shrimp_sales_tonnes, 1, 'bar', 'y', {metric: 'shrimp_sales_tonnes'}),
    ], {zero: true, metric: shrimpMetric});
    card(shrimp, 'volume-yoy', 'Tăng trưởng sản lượng tôm', '%', [
      plot('Sản xuất', r => r.yoy_pct.shrimp_production_tonnes, 0),
      plot('Tiêu thụ', r => r.yoy_pct.shrimp_sales_tonnes, 1),
    ], {metric: shrimpMetric});
    if (rows.some(r => r.agricultural_sales_tonnes != null)) {
      card(section('Nông sản'), 'agri', 'Nông sản thành phẩm sản xuất và tiêu thụ', 'tấn', [
        plot('Sản xuất', r => r.agricultural_production_tonnes, 0, 'bar', 'y', {metric: 'agricultural_production_tonnes'}),
        plot('Tiêu thụ', r => r.agricultural_sales_tonnes, 1, 'bar', 'y', {metric: 'agricultural_sales_tonnes'}),
        plot('Tiêu thụ YoY', r => r.yoy_pct.agricultural_sales_tonnes, 2, 'line', 'y1', {yoyOf: 'agricultural_sales_tonnes'}),
      ], {metric: 'agricultural_sales_tonnes', zero: true, right: '% YoY'});
    }
    if (rows.some(r => shownYoY(r.period) != null && r.vn_shrimp_export_yoy_pct != null)) {
      const industry = section('FMC và xuất khẩu tôm Việt Nam');
      const note = 'Doanh số FMC có thể gồm nông sản và bán nội địa. VASEP đo kim ngạch xuất khẩu tôm của cả nước. Biểu đồ chỉ hiện các tháng đủ hai vế.';
      card(industry, 'industry', 'Tăng trưởng FMC và kim ngạch xuất khẩu tôm', '% YoY', [
        plot('Doanh số FMC', r => shownYoY(r.period), 0, 'bar'),
        plot('Xuất khẩu tôm Việt Nam', r => r.vn_shrimp_export_yoy_pct, 1, 'bar'),
      ], {industry: true, matched: r => shownYoY(r.period) != null && r.vn_shrimp_export_yoy_pct != null, note, sourceExtra: mixed});
    }
    const details = el('details', 'dtable fmc-coverage');
    const table = el('table', '');
    const h = table.createTHead().insertRow();
    for (const label of ['Chỉ tiêu (bản tin tháng FMC)', 'Số tháng', 'Kỳ đầu', 'Kỳ cuối', 'Tháng thiếu']) h.append(el('th', '', label));
    const body = table.createTBody();
    Object.values(coverage.metrics).forEach((stats, i) => {
      const row = body.insertRow();
      const missing = stats.missing.length === coverage.target ? 'Toàn bộ kỳ mục tiêu' : stats.missing.join(', ');
      for (const value of [labels[i], `${stats.present}/${coverage.target}`, stats.first, stats.last, missing]) row.append(el('td', '', value || '—'));
    });
    if (coverage.reference?.present) {
      const stats = coverage.reference, row = body.insertRow();
      for (const value of ['Doanh số báo chí dẫn lại / suy ra', `${stats.present}/${coverage.target}`, stats.first, stats.last, stats.missing.join(', ')])
        row.append(el('td', '', value || '—'));
    }
    const wrap = el('div', 'tablewrap');
    wrap.append(table);
    const reviewNote = coverage.cross_label_checks?.filter(x => Math.abs(x.gap_pp) > 3)
      .map(x => `${date(x.period)}: FMC công bố ${pct(x.disclosed_yoy_pct)}, tính trên chuỗi ra ${pct(x.implied_yoy_pct)}`);
    details.append(el('summary', '', `Độ phủ · ${shown ? `${shown.with_bar}/${shown.months}` : `${coverage.any_p0}/${coverage.target}`} tháng có doanh số`), wrap);
    if (reviewNote?.length) details.append(el('p', 'chart-sub', 'YoY FMC công bố khác YoY tính trên chuỗi doanh số tháng (kỳ gốc dùng nhãn khác hoặc số báo chí dẫn): ' + reviewNote.join('; ') + '.'));
    root.append(details);
    const observer = new ResizeObserver(entries => {
      if (entries[0].contentRect.width <= 0) return;
      observer.disconnect();
      redraw();
    });
    observer.observe(root);
    return root;
  }
  window.FMCMonthlyDashboard = {mount};
})();
