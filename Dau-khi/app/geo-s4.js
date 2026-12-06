/* Geopolitical Energy Monitor · sub-tab 4 "Cảng xuất khẩu & Tuyến thay thế" (Dầu khí › Bức tranh ngành › 07, 06/12/2026).
   Nguồn: GEO_PORTS (IMF PortWatch Daily_Ports_Data, scripts/fetch_geo_ports.py), GEO_CHOKE (Daily_Chokepoints_Data), GEO_FLOWS.pipelines (EIA).
   Chỉ dùng cảng có thật trong PortWatch; Mina Abdullah, Mina Al Fahal không có trong nguồn. Số lượt tàu là ước tính AIS, ngày thiếu = null.
   Index = trung bình kỳ thực tế / trung bình kỳ baseline × 100; baseline chỉ lấy các năm TRƯỚC năm đang xét (cài đặt "Baseline" + "Loại năm" của thanh lọc).
   Không bảng, không bình luận; chart thiếu nguồn thì ẩn. */
(() => {
'use strict';
const boot = () => {
  if (!window.GeoFlows) return setTimeout(boot, 50);
  window.GeoFlows.register('s4', build);
};

function loadPorts(cb) {
  if (window.GEO_PORTS) return cb(true);
  const s = document.createElement('script'); s.src = '../data/geo-ports.js'; s.onload = () => cb(!!window.GEO_PORTS); s.onerror = () => cb(false); document.head.append(s);
}

function build(root, ctx) {
  const {util, ui, charts, colors} = ctx, st = ctx.state;
  const {el, esc} = ui, {isNum, fmt} = util, num = fmt.num, dmy = util.fmtDate, D = util.date;
  const live = [];
  const slot = n => { const w = el('div', 'gf-c12'); w.append(n); root.append(w); };
  ui.filterBar({baseline: true, excludeYears: Array.from({length: Math.max(0, new Date().getFullYear() - 2019)}, (_, i) => 2019 + i)});
  const holder = el('div', 'gf-c12', '<p class="gf-note">Đang nạp dữ liệu cảng…</p>'); root.append(holder);
  loadPorts(ok => { holder.remove(); run(ok); });

  function run(portsOk) {
    const P = portsOk ? window.GEO_PORTS : null, CH = ctx.data.choke, FL = ctx.data.flows;
    const cache = new Map(), memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

    /* ---------- tiện ích dữ liệu ---------- */
    const datesOf = (start, n) => util.dense([start, D.addDays(start, n - 1)], [0, 0]).dates;
    const sum = list => { const m = new Map(); let dates = null;
      list.forEach(s => { s.dates.forEach((d, i) => { const v = s.vals[i]; if (isNum(v)) m.set(d, (m.get(d) || 0) + v); }); });
      dates = [...m.keys()].sort(); const d = util.dense([dates[0], dates.at(-1)], [0, 0]).dates; return {dates: d, vals: d.map(x => m.has(x) ? m.get(x) : null)}; };
    // Baseline chỉ từ các năm trước năm đang xét: cắt chuỗi đến hết từng năm rồi lấy phần của năm đó.
    function prevBase(id, s) {
      return memo(`${id}|${st.baselineMode}|${st.excludedYears.join()}`, () => {
        const out = new Array(s.dates.length).fill(null), ys = [...new Set(s.dates.map(D.yearOf))];
        ys.forEach(Y => { const i0 = s.dates.findIndex(d => D.yearOf(d) === Y); let i1 = i0; while (i1 < s.dates.length && D.yearOf(s.dates[i1]) === Y) i1++;
          const b = util.baseline(s.vals.slice(0, i1), s.dates.slice(0, i1), st.baselineMode, {excludedYears: st.excludedYears, window: 3, days: 90});
          for (let i = i0; i < i1; i++) out[i] = b[i]; });
        return out; });
    }
    const idx = (a, b) => isNum(a) && isNum(b) && b > 0 ? a / b * 100 : null;
    const dev = (a, b) => isNum(a) && isNum(b) && b > 0 ? (a / b - 1) * 100 : null;
    const sgn = v => isNum(v) ? util.signed(v, 1) + '%' : '—';
    const effFreq = anchor => { if (st.freq !== 'D') return st.freq; const f = util.rangeFrom(st.range, anchor); return !f || D.daysBetween(f, anchor) > 200 ? 'W' : 'D'; };
    function footer(c, o) {
      const link = o.url ? `<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.source)}</a>` : esc(o.source), rs = o.status || 'source_estimated';
      c.foot.innerHTML = `<span>Nguồn: ${link}</span><span>${o.obsLabel || 'Quan sát cuối'}: ${esc(o.obs || '—')}</span><span class="gf-st" data-status="${{source_estimated: 'estimate', observed: 'live', derived: 'proxy'}[rs] || 'gap'}">data_status: ${esc(rs)}</span>` + (o.extra ? `<span>${o.extra}</span>` : '');
    }
    const redraw = (c, make) => { let api = null; const go = () => { try { api && api.destroy && api.destroy(); } catch (e) { /* bo qua */ }
        [...c.body.children].filter(n => !n.classList.contains('gx-ctl')).forEach(n => n.remove()); try { api = make(c.body); } catch (e) { console.error('[geo-s4]', e); c.body.append(ui.note('không dựng được biểu đồ này.')); } };
      go(); live.push(go); return go; };
    const seg = (items, cur, on) => { const g = el('div', 'gf-seg gx-ctl'); items.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.setAttribute('aria-pressed', String(k === cur));
      b.addEventListener('click', () => { g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); on(k); }); g.append(b); }); g.style.margin = '0 0 8px'; return g; };

    /* ---------- cảng ---------- */
    const CC = {'Saudi Arabia': 'SA', 'Qatar': 'QA', 'Kuwait': 'KW', 'Iran': 'IR', 'United Arab Emirates': 'AE', 'Iraq': 'IQ', 'Oman': 'OM'};
    const SHORT = {ruwais: 'Ruwais', yanbu: 'Yanbu', basrah_oil_terminal: 'Basrah Oil Terminal'};
    const ports = [];
    if (P && P.ports) Object.keys(P.ports).forEach(k => { const p = P.ports[k], a = p.f && p.f.portcalls_tanker; if (!Array.isArray(a) || !a.length) return;
      const m = util.mean(a); if (!isNum(m) || m < 0.1) return;   // AIS gần như không thấy tàu dầu: không dựng index
      ports.push({key: k, name: SHORT[k] || p.name, country: p.country, group: p.group, dates: datesOf(p.start, a.length), vals: a}); });
    ports.sort((a, b) => (a.group === b.group ? 0 : a.group === 'gulf' ? -1 : 1));
    const dropped = P && P.ports ? Object.keys(P.ports).filter(k => !ports.some(p => p.key === k)).map(k => P.ports[k].name) : [];
    const pAsOf = P && P.meta ? P.meta.asof : null, pSrc = {source: 'IMF PortWatch · Daily_Ports_Data (AIS, ước tính)', url: (P && P.meta && P.meta.url) || 'https://portwatch.imf.org/', obs: dmy(pAsOf), status: 'source_estimated'};
    const miss = P && P.meta && P.meta.missing_in_portwatch && P.meta.missing_in_portwatch.length ? 'Không có trong PortWatch: ' + P.meta.missing_in_portwatch.join(', ') : '';
    const pExtra = [miss, dropped.length ? 'Gần như không có tàu dầu trong AIS (bỏ khỏi index): ' + dropped.join(', ') : ''].filter(Boolean).join(' · ');
    const group = g => { const l = ports.filter(p => p.group === g); return l.length ? sum(l) : null; };

    if (ports.length) {
      /* 4.1 Export Terminal Activity Heatmap */
      {
        const id = '4-1-export-terminal-activity-heatmap', c = ui.card('Export Terminal Activity Heatmap', 'Tanker port call index, baseline = 100 (theo cài đặt Baseline) · ô xanh trên 100, đỏ dưới 100', null, {span: 12, chartId: id});
        root.append(c.el); footer(c, {...pSrc, extra: pExtra});
        redraw(c, host => {
          const rows = [], vals = []; let labels = null;
          const anchor = ports[0].dates.at(-1), f = effFreq(anchor);
          ports.forEach(p => { const s = {dates: p.dates, vals: p.vals}, B = prevBase(p.key, s), v = util.view(p.dates, [p.vals, B], {...st, freq: f}, 'mean', {anchor: pAsOf});
            if (!labels) labels = v.labels; rows.push(`${p.name} · ${CC[p.country] || ''}`); vals.push(v.values[0].map((a, i) => idx(a, v.values[1][i]))); });
          const cols = labels.map(l => f === 'D' || f === 'W' ? dmy(l).slice(0, 6) + l.slice(2, 4) : fmt.period(l, f));
          return charts.heatmap(host, {id, rows, cols, values: vals.map(r => r.map(x => isNum(x) ? x - 100 : null)), format: x => num(x + 100, 0), unit: 'index', mode: 'div', min: -100, max: 100, labelW: 190, cellH: 24});
        });
      }
      /* 4.2 theo quốc gia (Selected Ports) */
      {
        const head = el('div', 'gf-c12'); head.style.cssText = 'display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 16px;margin-top:6px';
        head.innerHTML = '<h3 class="gf-card-title" style="margin:0">Selected Ports by Country</h3><span class="gf-card-unit" style="margin:0">lượt tàu dầu (tanker port calls); đường đậm = MA7; tuần/tháng = tổng kỳ; chỉ gồm các cảng được chọn, không phải toàn quốc</span>';
        root.append(head);
        const byC = {}; ports.forEach(p => { (byC[p.country] = byC[p.country] || []).push(p); });
        Object.keys(byC).forEach(ct => {
          const id = '4-2-selected-ports-' + (CC[ct] || ct).toLowerCase(), c = ui.card(`${ct} · Selected Ports`, byC[ct].map(p => p.name).join(', '), null, {span: 4, chartId: id});
          root.append(c.el); footer(c, {...pSrc, extra: miss});
          const S = sum(byC[ct]), M7 = util.maByDate(S.dates, S.vals, 7);
          redraw(c, host => { const v = util.view(S.dates, [S.vals, M7], {...st, ma: 'raw'}, ['sum', 'mean'], {anchor: pAsOf});
            return charts.line(host, {id, group: 's4-country', freq: st.freq, labels: v.labels, legend: false, height: 210, format: x => num(x, st.freq === 'D' ? 1 : 0), yTitle: '',
              series: [{key: 'raw', label: st.freq === 'D' ? 'Lượt/ngày' : 'Lượt/kỳ', data: v.values[0], color: '#9AA3BF', width: 1.2}, {key: 'ma7', label: 'MA7', data: st.freq === 'D' ? v.values[1] : v.values[1].map(() => null), color: colors.series[0], width: 2.2}]}); });
        });
      }
      /* 4.3 Seasonality */
      {
        const br = el('div', 'gf-c12'); br.style.cssText = 'height:0;margin:-14px 0 0'; root.append(br);
        const id = '4-3-port-seasonality', c = ui.card('Seasonality of Tanker Port Calls', 'MA7 lượt tàu dầu/ngày · năm hiện tại vs các năm trước, median và dải P25–P75 (cần ≥ 3 năm lịch sử)', null, {span: 6, chartId: id});
        root.append(c.el); footer(c, {...pSrc, extra: pExtra});
        const opts = [...ports.map(p => [p.key, p.name]), ['_gulf', 'Tổng Gulf (cảng chọn)'], ['_bypass', 'Tổng Bypass (cảng chọn)']].filter(o => o[0] !== '_bypass' || group('bypass'));
        let sel = (ports.find(p => p.key === 'ras_tanura') || ports[0]).key; const excl = new Set();
        const ctl = el('div', 'gf-bar gx-ctl'); ctl.style.padding = '0 0 6px';
        const select = el('select'); opts.forEach(([k, t]) => { const o = el('option', '', esc(t)); o.value = k; select.append(o); }); select.value = sel; select.addEventListener('change', () => { sel = select.value; go(); });
        const lab = el('label', 'gf-grp', 'Chọn '); lab.append(select); ctl.append(lab, el('span', 'gf-grp', 'Loại năm'));
        const years = [...new Set(ports[0].dates.map(D.yearOf))].slice(0, -1);
        years.forEach(y => { const b = el('button', 'gf-chip', String(y)); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { excl.has(y) ? excl.delete(y) : excl.add(y); b.setAttribute('aria-pressed', String(excl.has(y))); go(); }); ctl.append(b); });
        c.body.append(ctl);
        const pct = (arr, q) => { const x = arr.filter(isNum).sort((a, b) => a - b); if (x.length < 3) return null; const i = (x.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return x[lo] + (x[hi] - x[lo]) * (i - lo); };
        const go = redraw(c, host => {
          const s = sel === '_gulf' ? group('gulf') : sel === '_bypass' ? group('bypass') : ports.find(p => p.key === sel); if (!s) return null;
          const M = util.maByDate(s.dates, s.vals, 7), sea = util.seasonal(s.dates, M), Y0 = D.yearOf(s.dates.at(-1));
          const hist = sea.series.filter(x => x.year < Y0 && !excl.has(x.year)), cur = sea.series.find(x => x.year === Y0);
          const p = q => sea.labels.map((_, i) => pct(hist.map(h => h.data[i]), q)), med = sea.labels.map((_, i) => util.median(hist.map(h => h.data[i])));
          const ser = [...hist.map(h => ({key: 'y' + h.year, label: String(h.year), data: h.data, color: h.year === Y0 - 1 ? '#6171C5' : '#B6BDD3', width: h.year === Y0 - 1 ? 1.6 : 1})),
            {key: 'p75', label: 'P75', data: p(.75), color: '#8997D600', width: 0}, {key: 'p25', label: 'P25', data: p(.25), color: '#8997D600', width: 0},
            {key: 'med', label: 'Median các năm trước', data: med.map(v => isNum(v) ? v : null), color: colors.series[3], dash: [5, 3], width: 2},
            {key: 'cur', label: String(Y0), data: cur ? cur.data : [], color: colors.series[0], width: 2.6}];
          const api = charts.line(host, {id, sync: false, freq: null, labels: sea.labels.map(l => l.slice(3) + '/' + l.slice(0, 2)), legend: false, height: 300, format: x => num(x, 1), yTitle: 'lượt/ngày (MA7)', series: ser});
          if (api && api.chart) { const ds = api.chart.data.datasets, i75 = ser.findIndex(x => x.key === 'p75'); ds[i75].fill = '+1'; ds[i75].backgroundColor = 'rgba(97,113,197,.16)'; ds[i75].borderWidth = 0; ds[i75 + 1].borderWidth = 0; api.chart.update('none'); }
          return api; });
      }
      /* 4.4 Gulf vs Bypass */
      {
        const G = group('gulf'), B = group('bypass');
        if (G && B) {
          const id = '4-4-gulf-vs-bypass-index', c = ui.card('Gulf vs Bypass Selected Ports Index', 'Tanker port call index, baseline = 100 (theo cài đặt Baseline); tổng các cảng được chọn, không phải khối lượng dầu', null, {span: 6, chartId: id});
          root.append(c.el); footer(c, {...pSrc, extra: 'Gulf: ' + ports.filter(p => p.group === 'gulf').map(p => p.name).join(', ') + ' · Bypass: ' + ports.filter(p => p.group === 'bypass').map(p => p.name).join(', ')});
          const Gb = prevBase('grp-gulf', G), Bb = prevBase('grp-bypass', B), Ba = alignTo(G.dates, B), Bbb = alignTo(G.dates, {dates: B.dates, vals: Bb});
          redraw(c, host => { const v = util.view(G.dates, [G.vals, Gb, Ba, Bbb], st, 'mean', {anchor: pAsOf});
            return charts.line(host, {id, freq: st.freq, labels: v.labels, format: x => num(x, 0), yTitle: 'Index (baseline = 100)', min: 0, series: [
              {key: 'gulf', label: 'Gulf (cảng chọn)', data: v.values[0].map((a, i) => idx(a, v.values[1][i])), color: colors.series[0], width: 2},
              {key: 'bypass', label: 'Bypass (cảng chọn)', data: v.values[2].map((a, i) => idx(a, v.values[3][i])), color: colors.series[3], width: 2},
              {key: 'base', label: 'Baseline 100', baseline: true, data: v.labels.map(() => 100)}]}); });
        }
      }
    }
    function alignTo(dates, s) { const m = new Map(s.dates.map((d, i) => [d, s.vals[i]])); return dates.map(d => m.has(d) && isNum(m.get(d)) ? m.get(d) : null); }

    /* ---------- tuyến vận tải (GEO_CHOKE) ---------- */
    const routes = [['suez', 'Suez', colors.series[0]], ['bab_el_mandeb', 'Bab el-Mandeb', colors.series[3]], ['cape_good_hope', 'Cape of Good Hope', colors.series[2]]].filter(r => CH && CH.points && CH.points[r[0]] && CH.points[r[0]].f && Array.isArray(CH.points[r[0]].f.n_tanker));
    if (routes.length) {
      const R = routes.map(([k, n, col]) => { const p = CH.points[k], a = p.f.n_tanker; return {key: k, name: n, color: col, dates: datesOf(p.start, a.length), vals: a}; });
      const cAsOf = CH.meta && CH.meta.asof, cSrc = {source: 'IMF PortWatch · Daily_Chokepoints_Data (AIS, ước tính)', url: (CH.meta && CH.meta.url) || 'https://portwatch.imf.org/', obs: dmy(cAsOf), status: 'source_estimated'};
      const dates = R[0].dates;
      const cols = (extraMa) => R.flatMap(r => { const a = alignTo(dates, r); return [extraMa ? util.maByDate(dates, a, 7) : a, extraMa ? util.maByDate(dates, prevBase('ch-' + r.key, r), 7) : alignTo(dates, {dates: r.dates, vals: prevBase('ch-' + r.key, r)})]; });

      /* 4.5 Red Sea vs Cape */
      {
        const id = '4-5-red-sea-vs-cape-tanker-transits', c = ui.card('Red Sea vs Cape of Good Hope Tanker Transits', '', null, {span: 12, chartId: id});
        root.append(c.el); footer(c, cSrc); const unitEl = c.el.querySelector('.gf-card-unit') || (() => { const u = el('span', 'gf-card-unit'); c.el.querySelector('.gf-card-t').append(u); return u; })();
        let mode = 'abs'; const U = {abs: 'lượt tàu dầu/ngày (trung bình kỳ)', idx: 'Index, baseline = 100 (theo cài đặt Baseline)', dev: 'lệch so với baseline, lượt tàu dầu/ngày'};
        c.body.append(seg([['abs', 'Absolute'], ['idx', 'Index'], ['dev', 'Deviation']], mode, k => { mode = k; go(); }));
        const go = redraw(c, host => { unitEl.textContent = U[mode] + (st.ma === 'raw' ? '' : ' · ' + st.ma.toUpperCase());
          const v = util.view(dates, cols(false), st, 'mean', {anchor: cAsOf}), L = v.labels;
          const series = R.map((r, i) => { const a = v.values[2 * i], b = v.values[2 * i + 1];
            return {key: r.key, label: r.name, color: r.color, width: 2, data: mode === 'abs' ? a : mode === 'idx' ? a.map((x, j) => idx(x, b[j])) : a.map((x, j) => isNum(x) && isNum(b[j]) ? x - b[j] : null)}; });
          if (mode === 'idx') series.push({key: 'base', label: 'Baseline 100', baseline: true, data: L.map(() => 100)});
          return charts.line(host, {id, freq: st.freq, labels: L, series, height: 330, format: x => num(x, mode === 'idx' ? 0 : 1), yTitle: mode === 'abs' ? 'lượt/ngày' : mode === 'idx' ? 'Index' : 'lượt/ngày (lệch)', zero: true}); });
      }
      /* 4.6 Alternative Route Traffic Divergence */
      {
        const id = '4-6-alternative-route-divergence', c = ui.card('Alternative Route Traffic Divergence', '% lệch so với baseline (theo cài đặt Baseline), từng tuyến riêng — không cộng gộp', null, {span: 6, chartId: id});
        root.append(c.el); footer(c, cSrc);
        redraw(c, host => { const v = util.view(dates, cols(false), st, 'mean', {anchor: cAsOf});
          return charts.area(host, {id, freq: st.freq, labels: v.labels, height: 300, format: x => sgn(x), yTitle: '% lệch', series: R.map((r, i) => ({key: r.key, label: r.name, color: r.color, fill: true, width: 1.8, data: v.values[2 * i].map((x, j) => dev(x, v.values[2 * i + 1][j]))}))}); });
      }
      /* 4.7 Cape/Suez ratio */
      {
        const cape = R.find(r => r.key === 'cape_good_hope'), suez = R.find(r => r.key === 'suez');
        if (cape && suez) {
          const id = '4-7-cape-suez-ratio', c = ui.card('Cape/Suez Tanker Transit Ratio', 'lần = MA7 lượt tàu dầu qua Cape of Good Hope / MA7 qua Suez; để trống khi mẫu số = 0', null, {span: 6, chartId: id});
          root.append(c.el); footer(c, cSrc);
          const a = util.maByDate(dates, alignTo(dates, cape), 7), b = util.maByDate(dates, alignTo(dates, suez), 7);
          redraw(c, host => { const v = util.view(dates, [a, b], {...st, ma: 'raw'}, 'mean', {anchor: cAsOf});
            return charts.line(host, {id, freq: st.freq, labels: v.labels, legend: false, height: 300, format: x => num(x, 2), yTitle: 'Cape MA7 / Suez MA7', series: [{key: 'ratio', label: 'Cape/Suez (MA7)', color: colors.series[2], width: 2, data: v.values[0].map((x, j) => isNum(x) && isNum(v.values[1][j]) && v.values[1][j] > 0 ? x / v.values[1][j] : null)}]}); });
        }
      }
    }

    /* ---------- 4.8 Oil Pipeline Bypass Capacity ---------- */
    const pipes = FL && Array.isArray(FL.pipelines) ? FL.pipelines.filter(p => p && (isNum(p.design_capacity) || isNum(p.available_capacity) || isNum(p.actual_throughput))) : [];
    if (pipes.length) {
      const id = '4-8-oil-pipeline-bypass-capacity', c = ui.card('Oil Pipeline Bypass Capacity', 'triệu thùng/ngày (mb/d) · design / available / actual, chỉ những giá trị có nguồn', null, {span: 12, chartId: id});
      root.append(c.el);
      const kinds = [['design_capacity', 'Design capacity', '#8997D6'], ['available_capacity', 'Available capacity', '#2938A8'], ['actual_throughput', 'Actual throughput', colors.crude]].filter(k => pipes.some(p => isNum(p[k[0]])));
      const noActual = !pipes.some(p => isNum(p.actual_throughput));
      footer(c, {source: 'EIA · World Oil Transit Chokepoints', url: pipes[0].source_url, obs: pipes[0].as_of || '—', obsLabel: 'Kỳ', status: pipes[0].data_status,
        extra: noActual ? 'Throughput thực tế: nguồn chưa công bố, không vẽ' : ''});
      const wrapTxt = (t, n) => { const w = String(t).split(' '), out = []; let cur = ''; w.forEach(x => { if ((cur + ' ' + x).trim().length > n && cur) { out.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); }); if (cur) out.push(cur); return out; };
      redraw(c, host => {
        if (!window.Chart) { host.append(ui.note('thư viện Chart.js chưa nạp.')); return null; }
        const dark = document.documentElement.dataset.theme === 'dark', t = dark ? {text: '#9AA1BC', grid: '#2A2D3E'} : {text: '#596272', grid: '#E8EBF3'};
        const wrap = el('div', 'gf-chart'); wrap.style.height = Math.max(240, pipes.length * (kinds.length * 22 + 36) + 70) + 'px'; const cv = el('canvas'); wrap.append(cv); host.append(wrap);
        const lg = el('div'); wrap.before(lg); ui.legendToggle(lg, kinds.map(k => ({key: k[0], label: k[1], color: k[2], box: true})), hid => { kinds.forEach((k, i) => chart.setDatasetVisibility(i, !hid.has(k[0]))); chart.update('none'); });
        const vlabels = {id: 'gfPipeVal', afterDatasetsDraw(ch) { const x = ch.ctx; x.save(); x.fillStyle = t.text; x.font = '600 11px Inter,sans-serif'; x.textBaseline = 'middle';
          ch.data.datasets.forEach((d, i) => { if (!ch.isDatasetVisible(i)) return; ch.getDatasetMeta(i).data.forEach((b, j) => { const v = d.data[j]; if (isNum(v)) x.fillText(num(v, 1), b.x + 6, b.y); }); }); x.restore(); }};
        const chart = new Chart(cv, {type: 'bar', plugins: [vlabels], data: {labels: pipes.map(p => wrapTxt(p.name, 34)), datasets: kinds.map(k => ({label: k[1], data: pipes.map(p => isNum(p[k[0]]) ? p[k[0]] : null), backgroundColor: k[2], borderWidth: 0, barPercentage: .85, categoryPercentage: .8}))},
          options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {right: 44}}, interaction: {mode: 'nearest', axis: 'y', intersect: true},
            plugins: {legend: {display: false}, tooltip: {enabled: false, external: cx => { const tt = cx.tooltip; if (!tt || tt.opacity === 0) return ui.tooltip.hide(); const dp = tt.dataPoints && tt.dataPoints[0]; if (!dp) return;
              const p = pipes[dp.dataIndex], rows = kinds.map(k => `<div><i style="--c:${k[2]}"></i>${k[1]}<span>${isNum(p[k[0]]) ? num(p[k[0]], 1) + ' mb/d' : 'chưa có nguồn'}</span></div>`).join(''), r = cx.chart.canvas.getBoundingClientRect();
              ui.tooltip.show(`<b>${esc(p.name)}</b>${p.role ? '<div>' + esc(p.role) + '</div>' : ''}${rows}`, r.left + tt.caretX, r.top + tt.caretY); }}},
            scales: {x: {min: 0, grid: {color: t.grid}, border: {display: false}, title: {display: true, text: 'mb/d', color: t.text, font: {size: 11, weight: '600'}}, ticks: {color: t.text, font: {size: 11}, callback: v => num(v, 1)}}, y: {grid: {display: false}, ticks: {color: t.text, font: {size: 11.5}}}}}});
        cv.addEventListener('mouseleave', () => ui.tooltip.hide());
        c.body.dataset.pipeCsv = '1';
        return {destroy() { chart.destroy(); ui.tooltip.hide(); }};
      });
      // CSV riêng (chart tự dựng)
      const csvBtn = c.tools.querySelector('button'); if (csvBtn && /CSV/.test(csvBtn.textContent)) { const nb = csvBtn.cloneNode(true); csvBtn.replaceWith(nb);
        nb.addEventListener('click', () => { const q = v => v == null ? '' : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
          const rows = [['pipeline', ...kinds.map(k => k[1] + ' (mb/d)'), 'role', 'as_of'], ...pipes.map(p => [p.name, ...kinds.map(k => p[k[0]]), p.role, p.as_of])];
          const a = el('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(q).join(',')).join('\n')], {type: 'text/csv;charset=utf-8'})); a.download = id + '.csv'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }); }
    }

    if (!root.querySelector('.gf-card')) { const n = el('div', 'gf-c12'); n.append(ui.note('chưa có dữ liệu cảng (data/geo-ports.js), chokepoint (data/geo-chokepoints.js) hay đường ống (data/geo-flows.js).')); root.append(n); }
    const obs = new MutationObserver(() => live.forEach(f => f())); obs.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
    ctx.on('change', () => live.forEach(f => f()));
  }
}
boot();
})();
