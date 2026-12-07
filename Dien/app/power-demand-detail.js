/* Điện › Bức tranh ngành › 01 Toàn hệ thống › sub-tab "Chi tiết cấu phần ngành điện" (nội dung "Nhu cầu sử dụng điện").
   Dữ liệu: window.ELEC_CONSUMPTION (data/electricity-consumption.js, hợp đồng data/electricity-consumption/SCHEMA.md mục 8; pipeline dựng, giao diện chỉ đọc).
   Nguyên tắc: thiếu ≠ 0; không nội suy; không nối đường qua kỳ thiếu hay mốc đổi scope; khu vực thiếu hiện trạng thái thiếu, không thay bằng khu vực khác;
   YoY/MoM/QoQ/rolling/đóng góp lấy sẵn từ bundle. Giao diện chỉ tính Indexed 100 (theo kỳ gốc chung do bộ lọc quyết định) và GWh/ngày khi bundle chưa có gpd.
   Chế độ thử: ?demandFixture=1 nạp tests/fixtures/electricity-consumption-FIXTURE.js (dữ liệu GIẢ, có biểu ngữ cảnh báo); không có tham số thì không bao giờ nạp.
   API: window.PowerDemandDetail.mount(host) do power-picture.js gọi khi mở sub-tab lần đầu. */
(() => {
  'use strict';
  const FIX = /[?&]demandFixture=1(?:&|$|#)/.test(location.search);
  const NSEG = ['INDUSTRY_CONSTRUCTION', 'RESIDENTIAL_ADMIN', 'COMMERCIAL_SERVICES', 'AGRICULTURE', 'OTHER'];
  const SEG_FALLBACK = { INDUSTRY_CONSTRUCTION: 'Công nghiệp và xây dựng', RESIDENTIAL_ADMIN: 'Quản lý và tiêu dùng dân cư', COMMERCIAL_SERVICES: 'Thương nghiệp, nhà hàng, khách sạn', AGRICULTURE: 'Nông, lâm nghiệp và thủy sản', OTHER: 'Các hoạt động khác', TOTAL: 'Tổng điện thương phẩm' };
  const SEG_SHORT = { INDUSTRY_CONSTRUCTION: 'Công nghiệp & xây dựng', RESIDENTIAL_ADMIN: 'Dân cư', COMMERCIAL_SERVICES: 'Thương mại & dịch vụ', AGRICULTURE: 'Nông lâm thủy sản', OTHER: 'Khác', TOTAL: 'Tổng' };
  const SEG_COLOR_FALLBACK = { INDUSTRY_CONSTRUCTION: '#1D2678', RESIDENTIAL_ADMIN: '#59C5C8', COMMERCIAL_SERVICES: '#861C52', AGRICULTURE: '#D98E04', OTHER: '#8A93A6', TOTAL: '#303540' };
  const GEO_STD = [['VN', 'Toàn quốc'], ['EVNNPC', 'EVNNPC'], ['EVNSPC', 'EVNSPC'], ['EVNCPC', 'EVNCPC'], ['EVNHCMC', 'EVNHCMC'], ['EVNHANOI', 'EVNHANOI']];
  const REG_PALETTE = ['#1D2678', '#59C5C8', '#861C52', '#D98E04', '#0891B2', '#7A3E9D', '#2B8E91', '#6171C5', '#B3BDE8', '#C62828'];
  const IIP_COLOR = { IIP_TOTAL: '#D98E04', IIP_MANUFACTURING: '#7A3E9D' };

  /* ---------- tiện ích ---------- */
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const h = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const num = v => v != null && typeof v === 'number' && isFinite(v);
  const nf = (v, d) => (!num(v) ? '—' : v.toLocaleString('vi-VN', { minimumFractionDigits: d != null ? d : 0, maximumFractionDigits: d != null ? d : (Math.abs(v) < 100 ? 1 : 0) }));
  const pct = (v, d = 1) => (!num(v) ? '—' : (v > 0 ? '+' : '') + nf(v, d) + '%');
  const dark = () => document.documentElement.dataset.theme === 'dark';
  const ink = () => (dark() ? '#C9CEE6' : '#334155');
  const gridc = () => (dark() ? 'rgba(255,255,255,.09)' : 'rgba(51,65,85,.10)');
  const dateVi = d => { const s = String(d || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : String(d || ''); };
  // kỳ
  const pi = (p, f) => (f === 'Q' ? +p.slice(0, 4) * 4 + (+p.slice(6) - 1) : +p.slice(0, 4) * 12 + (+p.slice(5, 7) - 1));
  const pk = (i, f) => (f === 'Q' ? Math.floor(i / 4) + '-Q' + ((i % 4) + 1) : Math.floor(i / 12) + '-' + String((i % 12) + 1).padStart(2, '0'));
  const plabel = (p, f) => (f === 'Q' ? 'Q' + p.slice(6) + '/' + p.slice(2, 4) : p.slice(5, 7) + '/' + p.slice(2, 4));
  const pfull = (p, f) => (f === 'Q' ? 'Quý ' + p.slice(6) + '/' + p.slice(0, 4) : 'Tháng ' + (+p.slice(5, 7)) + '/' + p.slice(0, 4));
  const dim = p => new Date(+p.slice(0, 4), +p.slice(5, 7), 0).getDate();

  /* ---------- dữ liệu ---------- */
  let B = null, IDX = new Map(), IIPX = new Map(), GEO = new Map(), SEG = new Map();
  function setBundle(b) {
    B = b || { schema: 1, segments: [], geographies: [], sources: {}, series: [], iip: [] };
    IDX = new Map(); IIPX = new Map(); GEO = new Map(); SEG = new Map();
    (B.segments || []).forEach(s => SEG.set(s.id, s));
    (B.geographies || []).forEach(g => { const o = GEO.get(g.id); GEO.set(g.id, o ? Object.assign({}, o, { available: o.available !== false || g.available !== false }) : g); });
    GEO_STD.forEach(([id, name]) => { if (!GEO.has(id)) GEO.set(id, { id, name_vi: name, available: false, type: id === 'VN' ? 'NATIONAL' : 'UTILITY', note: '' }); });
    (B.series || []).forEach(s => {
      const k = s.geo + '|' + s.seg + '|' + s.freq; let e = IDX.get(k); if (!e) IDX.set(k, e = { pts: new Map(), scopes: new Set(), geo: s.geo, seg: s.seg, freq: s.freq });
      e.scopes.add(s.scope || '');
      (s.points || []).forEach(pt => { if (pt && pt.p) e.pts.set(pt.p, Object.assign({}, pt, { scope: s.scope || '' })); });
    });
    (B.iip || []).forEach(s => {
      const k = s.seg + '|' + s.freq; let e = IIPX.get(k); if (!e) IIPX.set(k, e = { pts: new Map(), scopes: new Set(['']), seg: s.seg, freq: s.freq });
      (s.points || []).forEach(pt => { if (pt && pt.p) e.pts.set(pt.p, Object.assign({}, pt, { scope: '' })); });
    });
  }
  const get = (geo, seg, f) => IDX.get(geo + '|' + seg + '|' + f) || null;
  const getIip = (seg, f) => IIPX.get(seg + '|' + f) || null;
  const val = (pt, f) => (pt && num(pt[f]) ? pt[f] : null);
  const segName = id => (SEG.get(id) && SEG.get(id).name_vi) || SEG_FALLBACK[id] || id;
  const segColor = id => (SEG.get(id) && SEG.get(id).color) || SEG_COLOR_FALLBACK[id] || '#6171C5';
  const geoName = id => (GEO.get(id) && GEO.get(id).name_vi) || id;
  const geoShort = id => (/^EVN/.test(id) ? id : geoName(id));
  const hasAnyData = geo => [...IDX.values()].some(e => e.geo === geo && (e.freq === 'M' || e.freq === 'Q') && e.pts.size);
  const geoScore = geo => { let n = 0; IDX.forEach(e => { if (e.geo === geo && e.freq === 'M' && NSEG.includes(e.seg)) e.pts.forEach(pt => { if (num(pt.gwh) || num(pt.yoy) || num(pt.sh) || num(pt.shy) || num(pt.yy)) n++; }); }); return n; };
  const geoHasData = geo => !!(GEO.get(geo) && GEO.get(geo).available !== false && hasAnyData(geo));
  const regionIds = () => {
    const out = []; GEO.forEach((g, id) => { if (id === 'VN' || id === 'EVN' || id === 'TRACKED_SUM') return; if (g.type === 'NATIONAL') return; out.push(id); });
    const rank = id => { const i = GEO_STD.findIndex(x => x[0] === id); return i < 0 ? 99 : i; };
    return out.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  };
  const geoOrder = () => ['VN', 'EVN'].filter(id => GEO.has(id)).concat(regionIds());
  const geoHasGroups = id => geoHasData(id) && geoScore(id) > 0;
  const defaultGeo = () => { const c = geoOrder().filter(geoHasGroups).map(id => [id, geoScore(id)]).sort((a, b) => b[1] - a[1]); return c.length ? c[0][0] : (geoOrder().find(geoHasData) || 'VN'); };
  const geoScope = geo => { const s = new Set(); IDX.forEach(e => { if (e.geo === geo && e.freq === 'M') e.scopes.forEach(x => x && s.add(x)); }); return [...s].sort(); };

  /* ---------- bộ lọc chung ---------- */
  const G = { geo: 'VN', freq: 'M', range: '3Y', from: '', to: '', mode: 'def' };
  const cards = [];
  const modeFld = () => ({ gwh: 'gwh', yoy: 'yoy', yy: 'yy', mom: G.freq === 'Q' ? 'qoq' : 'mom', r12: 'r12', r3: 'r3', share: 'sh' });
  function axisOf(entries, f) {
    let lo = Infinity, hi = -Infinity;
    entries.forEach(e => { if (!e) return; e.pts.forEach((pt, p) => { const i = pi(p, f); if (i < lo) lo = i; if (i > hi) hi = i; }); });
    if (!isFinite(lo)) return [];
    const per = f === 'Q' ? 4 : 12;
    if (G.range === 'CUSTOM') {
      const cv = s => { if (!/^\d{4}-\d{2}$/.test(s)) return null; return f === 'Q' ? +s.slice(0, 4) * 4 + Math.floor((+s.slice(5, 7) - 1) / 3) : +s.slice(0, 4) * 12 + (+s.slice(5, 7) - 1); };
      const a = cv(G.from), b = cv(G.to); if (a != null) lo = Math.max(lo, a); if (b != null) hi = Math.min(hi, b);
    } else if (G.range !== 'ALL') { const n = { '1Y': 1, '3Y': 3, '5Y': 5 }[G.range] * per; lo = Math.max(lo, hi - n + 1); }
    const out = []; for (let i = lo; i <= hi; i++) out.push(pk(i, f)); return out;
  }
  const vals = (e, per, fld) => per.map(p => (e ? val(e.pts.get(p), fld) : null));
  const metaOf = (e, per) => ({ src: per.map(p => (e && e.pts.get(p) && e.pts.get(p).src) || []), st: per.map(p => (e && e.pts.get(p) && e.pts.get(p).st) || ''), scope: per.map(p => (e && e.pts.get(p) && e.pts.get(p).scope) || '') });
  const anyVal = a => a.some(num);
  const ds = (label, e, per, fld, extra) => Object.assign({ label, data: vals(e, per, fld) }, metaOf(e, per), extra || {});
  const geoGate = () => {
    if (!B || !(B.series || []).length) return 'gói dữ liệu nhu cầu điện chưa có số liệu (series rỗng)';
    const g = GEO.get(G.geo);
    if (!g || g.available === false || !hasAnyData(G.geo)) return geoName(G.geo) + ' chưa có số liệu điện thương phẩm theo nhóm khách hàng' + (g && g.note ? ' (' + g.note + ')' : '');
    return null;
  };
  const missNames = ids => ids.map(id => SEG_SHORT[id] || segName(id)).join(', ');

  /* ---------- chart (Chart.js) ---------- */
  const zeroPlugin = {
    id: 'pddZero',
    afterDatasetsDraw(ch) {
      const o = ch.options.plugins.pddZero; if (!o || !o.on) return; const y = ch.scales.y; if (!y || y.min > 0 || y.max < 0) return;
      const { ctx, chartArea: a } = ch, p = y.getPixelForValue(0); ctx.save(); ctx.strokeStyle = dark() ? 'rgba(255,255,255,.45)' : 'rgba(29,38,120,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a.left, p); ctx.lineTo(a.right, p); ctx.stroke(); ctx.restore();
    }
  };
  const shortOrg = o => String(o).replace(/^Cục Thống kê \(NSO\)( qua WiData)?/, 'NSO').replace(/^Bộ Công Thương - /, '').replace(/\s+qua WiData$/, '').trim();
  const srcText = ids => { const o = []; ids.forEach(id => { const s = B.sources && B.sources[id]; const t = s ? [s.org, s.doc].filter(Boolean).join(' · ') : id; if (t && !o.includes(t)) o.push(t); }); return o; };
  const STATUS = { P: 'sơ bộ', E: 'ước tính do nguồn', D: 'tính từ lũy kế' };
  const fv = (v, unit, signed) => (unit === 'idx' ? nf(v, 1) : unit === '%' ? (signed === false ? nf(v, 1) + '%' : pct(v, 1)) : nf(v) + (unit ? ' ' + unit : ''));
  function plot(host, m, onToggle) {
    if (!window.Chart) { host.append(h('div', 'pdd-empty', 'Chưa tải được thư viện chart.')); return null; }
    const cv = h('canvas'), w = h('div', 'pdd-cv'); w.append(cv); host.append(w);
    const T = ink();
    const mk = d => {
      const isBar = d.type === 'bar';
      const o = { type: isBar ? 'bar' : 'line', label: d.label, data: d.data, yAxisID: d.y || 'y', order: d.order != null ? d.order : (isBar ? 2 : 1), spanGaps: false, hidden: !!d.hidden };
      if (d.stack) o.stack = d.stack;
      if (isBar) { o.backgroundColor = d.color; o.borderWidth = 0; o.maxBarThickness = 26; o.categoryPercentage = .88; o.barPercentage = .94; }
      else {
        o.borderColor = d.color; o.backgroundColor = d.color; o.borderWidth = d.width != null ? d.width : 2; o.borderDash = d.dash || []; o.tension = 0;
        o.pointRadius = d.point != null ? d.point : (d.data.filter(num).length > 40 ? 0 : 2.5); o.pointHoverRadius = 4;
        if (d.scope) o.segment = { borderColor: c => (d.scope[c.p0DataIndex] !== d.scope[c.p1DataIndex] ? 'transparent' : undefined) };
      }
      return o;
    };
    const axis = (o, pos) => ({
      position: pos, stacked: !!m.stacked && pos === 'left', title: { display: !!(o && o.title), text: o && o.title, color: T, font: { size: 11 } },
      grid: { color: gridc(), drawOnChartArea: pos !== 'right' }, border: { display: false },
      ticks: { color: T, font: { size: 11.5 }, callback: v => (o && o.pct ? nf(v, 0) + '%' : nf(v)) },
      beginAtZero: !!(o && o.zero), min: o && o.min, max: o && o.max, grace: o && o.grace, suggestedMax: o && o.smax
    });
    const scales = { x: { stacked: !!m.stacked, grid: { display: false }, border: { color: gridc() }, ticks: { color: T, font: { size: 11.5 }, maxRotation: 0, autoSkip: true, autoSkipPadding: 10 } }, y: axis(m.y, 'left') };
    if (m.y2) { scales.y2 = axis(m.y2, 'right'); scales.y2.stacked = false; }
    const titleOf = i => (m.titleFn ? m.titleFn(i) : pfull(m.periods[i], m.freq));
    const ch = new Chart(cv, {
      data: { labels: m.labels, datasets: m.datasets.map(mk) }, plugins: [zeroPlugin],
      options: {
        responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false }, layout: { padding: { top: 4, right: 4 } },
        plugins: {
          pddZero: { on: !!m.zeroLine },
          legend: {
            display: m.legend !== false, position: 'bottom', title: { display: !!m.legendTitle, text: m.legendTitle, color: T, font: { size: 11, weight: '600' } },
            labels: { filter: it => m.datasets[it.datasetIndex].legend !== false, color: T, usePointStyle: true, pointStyle: 'rectRounded', boxWidth: 8, boxHeight: 8, padding: 12, font: { size: 11.5 } },
            onClick: (e, it, lg) => { const d = m.datasets[it.datasetIndex]; if (onToggle && d.key) { onToggle(d.key); return; } const c = lg.chart; c.setDatasetVisibility(it.datasetIndex, !c.isDatasetVisible(it.datasetIndex)); c.update(); }
          },
          tooltip: {
            backgroundColor: dark() ? '#0F1226' : '#1D2678', titleFont: { size: 12 }, bodyFont: { size: 12 }, footerFont: { size: 10.5, weight: '400' }, padding: 8, filter: it => num(it.raw),
            callbacks: {
              title: its => (its.length ? titleOf(its[0].dataIndex) : ''),
              label: it => { const d = m.datasets[it.datasetIndex], unit = d.unit || ((d.y === 'y2' ? m.y2 : m.y) || {}).unit; const s = d.st && d.st[it.dataIndex]; return ' ' + d.label + ': ' + fv(it.raw, unit, d.signed) + (STATUS[s] ? ' (' + STATUS[s] + ')' : '') + (d.tag ? ' · ' + d.tag : ''); },
              afterBody: its => {
                if (!its.length) return [];
                const out = []; const mi = m.missAt && m.missAt[its[0].dataIndex]; if (mi && mi.length) out.push('Thiếu nhóm: ' + mi.join(', '));
                if (!m.sumTip) return out;
                let t = 0, n = 0; m.datasets.forEach((d, k) => { if (d.type === 'bar' && ch.isDatasetVisible(k) && num(d.data[its[0].dataIndex])) { t += d.data[its[0].dataIndex]; n++; } });
                if (n) out.push('Tổng các nhóm hiển thị: ' + fv(t, m.sumTip) + ' (' + n + ' nhóm có số)'); return out;
              },
              footer: its => {
                if (!its.length) return []; const ids = []; its.forEach(it => { const d = m.datasets[it.datasetIndex]; ((d.src && d.src[it.dataIndex]) || []).forEach(x => { if (!ids.includes(x)) ids.push(x); }); });
                const t = srcText(ids), sc = []; its.forEach(it => { const d = m.datasets[it.datasetIndex], x = d.scope && d.scope[it.dataIndex]; if (x && !sc.includes(x)) sc.push(x); }); const o = t.length ? ['Nguồn: ' + t.slice(0, 3).join('; ') + (t.length > 3 ? '…' : '')] : []; if (sc.length) o.push('Phạm vi (scope): ' + sc.join(', ')); return o;
              }
            }
          }
        },
        scales
      }
    });
    return ch;
  }

  /* ---------- thẻ chart ---------- */
  const modeOptions = () => [['def', 'Theo từng chart'], ['gwh', 'GWh'], ['yoy', 'YoY %'], ['yy', 'YoY lũy kế từ đầu năm (công bố)'], ['mom', G.freq === 'Q' ? 'QoQ %' : 'MoM %'], ['r12', 'Rolling 12M GWh'], ['r3', 'Rolling 3M YoY %'], ['share', 'Cơ cấu %']];
  const tip = (() => { let t; return { show(e, html) { if (!t) { t = h('div', 'pdd-tip'); document.body.append(t); } t.innerHTML = html; t.style.display = 'block'; const w = t.offsetWidth; t.style.left = Math.max(4, Math.min(innerWidth - w - 8, e.clientX + 12)) + 'px'; t.style.top = (e.clientY + 14) + 'px'; }, hide() { if (t) t.style.display = 'none'; } }; })();

  function makeCard(def) {
    const el = h('article', 'card pdd-card viz-block' + (def.span === 'full' ? ' full' : '')); el.id = 'pdd-' + def.id; el.dataset.noRecap = '1';  // không để tab-recap dựng thẻ KPI trùng chart (spec: không KPI card trùng lặp)
    const title = h('h3', 'chart-title', esc(def.title)), sub = h('div', 'chart-sub pdd-unit'), ctl = h('div', 'pdd-ctl'), body = h('div', 'pdd-body'); body.id = 'chpdd-' + def.id;
    const foot = h('footer', 'pdd-foot'), srcLine = h('div', 'pw-src'), noteLine = h('div', 'pw-src-note chart-caveat');
    el.append(title, sub, ctl, body, foot, srcLine, noteLine);
    const st = Object.assign({ v: def.v, off: [] }, def.init || {}); let chart = null;
    const api = { el, def, st, draw: null };
    const redraw = () => draw();
    function toggle(key) { const i = st.off.indexOf(key); if (i >= 0) st.off.splice(i, 1); else st.off.push(key); redraw(); }
    function draw() {
      if (chart) { try { chart.destroy(); } catch (e) { /* đã huỷ */ } chart = null; }
      body.innerHTML = ''; tip.hide();
      // chỉ giữ chế độ có dữ liệu thật cho lựa chọn hiện tại (bỏ chế độ vô hiệu hoặc dựng ra rỗng, không làm mờ)
      let opts = def.options ? def.options(st) : [];
      if (opts.length) {
        opts = opts.filter(o => { if (o.off) return false; try { const r = def.build(Object.assign({}, st, { v: o.id })); return !!(r && (!r.empty || r.keep)); } catch (err) { return false; } });
        if (opts.length && !opts.find(o => o.id === st.v)) { const d0 = opts.find(o => o.id === def.v); st.v = (d0 || opts[0]).id; }
      }
      let m; try { m = def.build(st); } catch (err) { console.warn('[demand] ' + def.id, err); m = { empty: 'lỗi dựng chart (' + err.message + ')' }; }
      sub.textContent = (m && m.sub) || def.sub || ''; sub.hidden = !sub.textContent;
      ctl.innerHTML = '';
      const specs = [];
      if (opts.length) specs.push({ kind: 'seg', label: def.optLabel || '', options: opts, get: id => st.v === id, click: id => { st.v = id; redraw(); } });
      (def.extraControls ? def.extraControls(st, toggle, redraw) : []).forEach(c => specs.push(c));
      specs.forEach(c => {
        const vis = c.options.filter(o => !o.off); if (vis.length < 2) return;  // chỉ liệt kê lựa chọn có số; một lựa chọn duy nhất thì không cần bộ chọn
        const g = h('div', 'pdd-seg' + (c.kind === 'chips' ? ' chips' : '')); if (c.label) g.append(h('span', 'pdd-seg-l', esc(c.label)));
        vis.forEach(o => {
          const b = h('button', 'pdd-opt' + (c.get(o.id) ? ' on' : '') + (o.color ? ' chip' : ''), (o.color ? `<i style="background:${o.color}"></i>` : '') + esc(o.label)); b.type = 'button';
          b.setAttribute('aria-pressed', String(!!c.get(o.id))); if (o.off) { b.disabled = true; } if (o.title) b.title = o.title; b.onclick = () => c.click(o.id); g.append(b);
        });
        ctl.append(g);
      });
      ctl.hidden = !ctl.children.length;
      if (m && !m.empty && !m.toggle) m.toggle = toggle;
      const plotH = (m && m.h) || def.h || 300;
      // không có số liệu thật cho lựa chọn hiện tại: ẩn hẳn thẻ (không placeholder); chỉ giữ thẻ khi rỗng do người dùng tắt hết chip (m.keep) để còn bộ chọn bật lại
      const gone = !m || (m.empty && !m.keep);
      el.style.display = gone ? 'none' : '';
      if (gone || m.empty) { foot.hidden = true; srcLine.textContent = ''; noteLine.hidden = true; if (!gone) { const e = h('div', 'pdd-empty-keep', esc(m.empty)); e.style.padding = '10px 2px'; body.append(e); } syncVis(); return; }
      const host = h('div', 'pdd-plot'); host.style.setProperty('--h', plotH + 'px'); body.append(host);
      if (m.custom) m.custom(host); else chart = plot(host, m, m.toggle);
      // chân thẻ: kỳ cuối, ngày công bố, nguồn từ các điểm đang hiển thị
      const ids = [], stSet = new Set(); let lastP = null;
      (m.datasets || m.srcSets || []).forEach(d => { if (d.hidden) return; (d.data || []).forEach((v, i) => { if (!num(v) && v !== 1) return; ((d.src && d.src[i]) || []).forEach(x => { if (!ids.includes(x)) ids.push(x); }); if (d.st && d.st[i]) stSet.add(d.st[i]); if (m.periods && (lastP == null || pi(m.periods[i], m.freq) > pi(lastP, m.freq))) lastP = m.periods[i]; }); });
      if (m.lastPeriod) lastP = m.lastPeriod;
      (m.extraSrc || []).forEach(x => { if (!ids.includes(x)) ids.push(x); });
      const srcs = ids.map(id => B.sources && B.sources[id]).filter(Boolean);
      // nguồn rút gọn: gộp theo đơn vị công bố (tên ngắn), link tới bài/tài liệu mới nhất của đơn vị đó; chi tiết từng điểm nằm trong tooltip
      const byOrg = new Map(); ids.forEach(id => { const s = B.sources && B.sources[id]; if (!s) return; const o = shortOrg(s.org || id), cur = byOrg.get(o); if (!cur || (s.published_at || '') > (cur.published_at || '') || (!cur.url && s.url)) byOrg.set(o, s); });
      const links = [...byOrg.entries()].map(([o, s]) => (s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener"${s.doc ? ` title="${esc(s.doc)}"` : ''}>${esc(o)}</a>` : esc(o)));
      const pub = srcs.map(s => s.published_at).filter(Boolean).sort().pop();
      foot.innerHTML = ''; const line = h('div', 'chart-source-line');
      if (lastP) line.append(h('span', '', 'Kỳ cuối ' + esc(pfull(lastP, m.freq))));
      if (pub) line.append(h('span', '', 'Công bố: ' + esc(dateVi(pub))));
      line.append(h('span', '', 'Tần suất: ' + (m.freq === 'Q' ? 'quý' : 'tháng')));
      foot.append(line); foot.hidden = false;
      const kind = ['số công bố của đơn vị'].concat(stSet.has('D') ? ['có kỳ tính từ lũy kế'] : []).join(', ');
      srcLine.innerHTML = 'Nguồn: ' + (links.length ? links.slice(0, 5).join(', ') + (links.length > 5 ? ' (+' + (links.length - 5) + ')' : '') + ' · ' + kind : 'chưa có nguồn');
      const notes = [];
      if (m.scopeNote) notes.push(m.scopeNote); if (stSet.has('P')) notes.push('Có kỳ là số sơ bộ.'); if (stSet.has('E')) notes.push('Có kỳ là ước tính do nguồn công bố.'); if (stSet.has('D')) notes.push('Có kỳ tính từ lũy kế (DERIVED).');
      if (m.note) notes.push(m.note); noteLine.textContent = notes.join(' '); noteLine.hidden = !noteLine.textContent;
      syncVis();
    }
    api.draw = draw; api.toggle = toggle; cards.push(api); return api;
  }
  const scopeNote = (es, per) => { const s = new Set(); es.forEach(e => { if (e) per.forEach(p => { const pt = e.pts.get(p); if (pt && pt.scope) s.add(pt.scope); }); }); return s.size > 1 ? 'Có đổi phạm vi (scope) trong kỳ hiển thị: đường ngắt tại mốc đổi, không so xuyên mốc.' : ''; };
  const lastNonNull = a => { for (let i = a.length - 1; i >= 0; i--) if (num(a[i])) return i; return -1; };

  /* ---------- định nghĩa 13 chart ---------- */
  const freqOpts = (base, noQ) => base.map(o => (noQ.includes(o.id) && G.freq === 'Q' ? Object.assign({}, o, { off: true, title: 'Chỉ có theo tháng' }) : o));
  const NUMF = ['gwh', 'yoy', 'mom', 'qoq', 'r3', 'r12', 'sh', 'shy', 'yy'];
  // chip nhóm chỉ hiện khi nhóm có ít nhất một số trong khoảng thời gian đang chọn
  const segChips = (st, toggle, avail) => { const f = G.freq, per = new Set(axisOf(NSEG.map(id => get(G.geo, id, f)), f)); const has = id => { const e = get(G.geo, id, f); return !!(e && avail(id) && [...e.pts].some(([p, pt]) => per.has(p) && NUMF.some(k => num(pt[k])))); }; return [{ kind: 'chips', label: 'Nhóm', options: NSEG.map(id => ({ id, label: SEG_SHORT[id], color: segColor(id), off: !has(id) })), get: id => !st.off.includes(id), click: toggle }]; };

  // (1) stacked column sản lượng 5 thành phần; thiếu GWh thì vẽ cột chồng bằng tỷ trọng công bố (sh đơn kỳ, nếu không có thì shy lũy kế), không suy GWh
  const hasGwh = () => NSEG.some(id => { const e = get(G.geo, id, G.freq); return !!(e && [...e.pts.values()].some(pt => num(pt.gwh))); });
  const c1 = {
    id: 'stack', title: 'Sản lượng điện thương phẩm theo nhóm khách hàng', span: 'full', h: 340, v: 'gwh', map: { gwh: 'gwh', share: 'share', r12: 'r12' },
    options: () => { const g = hasGwh(); return freqOpts([{ id: 'gwh', label: 'Tuyệt đối GWh', off: !g, title: g ? '' : 'Chưa có GWh theo nhóm cho khu vực này' }, { id: 'share', label: '100% cơ cấu' }, { id: 'r12', label: 'Rolling 12M', off: !g, title: g ? '' : 'Chưa có GWh theo nhóm cho khu vực này' }], ['r12']); },
    extraControls: (st, toggle) => segChips(st, toggle, id => { const e = get(G.geo, id, G.freq); return !!(e && e.pts.size); }),
    build(st) {
      const gate = geoGate(); if (gate) return { empty: gate };
      const f = G.freq, es = NSEG.map(id => get(G.geo, id, f)), per = axisOf(es, f);
      if (!per.length) return { empty: 'chưa có số liệu theo nhóm khách hàng cho ' + geoName(G.geo) + ' ở tần suất ' + (f === 'Q' ? 'quý' : 'tháng') };
      const anyIn = fld => es.some(e => e && per.some(p => num(val(e.pts.get(p), fld))));
      let mode = st.v, fld = { gwh: 'gwh', share: 'sh', r12: 'r12' }[mode], tag = '', ltitle = '', subTxt = '';
      const noG = !anyIn('gwh');
      if (mode !== 'share' && noG) mode = 'share';
      if (mode === 'share') {
        if (anyIn('sh')) fld = 'sh'; else if (anyIn('shy')) fld = 'shy'; else fld = null;
        if (!fld) return { empty: 'chưa có GWh theo nhóm và cũng chưa có tỷ trọng công bố cho ' + geoName(G.geo) + ' trong khoảng đã chọn' };
        if (noG) { tag = fld === 'shy' ? 'tỷ trọng công bố, lũy kế từ đầu năm' : 'tỷ trọng công bố'; ltitle = tag; }
        subTxt = noG ? (fld === 'shy' ? 'Tỷ trọng công bố · lũy kế từ đầu năm (không có GWh theo nhóm; không suy ra GWh)' : 'Tỷ trọng công bố (không có GWh theo nhóm; không suy ra GWh)') : 'Cơ cấu % (nhóm ÷ tổng điện thương phẩm cùng phạm vi, đã tính sẵn trong bundle)';
      }
      const datasets = [], miss = [];
      NSEG.forEach((id, i) => { const d = ds(SEG_SHORT[id], es[i], per, fld, { type: 'bar', color: segColor(id), stack: 'g', key: id, hidden: st.off.includes(id), signed: mode !== 'share', tag, unit: mode === 'share' ? '%' : 'GWh' }); if (!anyVal(d.data)) { miss.push(id); return; } datasets.push(d); });
      if (!datasets.length) return { empty: 'không nhóm nào có số liệu trong khoảng thời gian đã chọn' };
      const missAt = mode === 'share' ? per.map((p, k) => { const have = datasets.filter(d => num(d.data[k])).length; return have ? NSEG.filter(id => { const d = datasets.find(x => x.key === id); return !d || !num(d.data[k]); }).map(id => SEG_SHORT[id]) : []; }) : null;
      return { freq: f, periods: per, labels: per.map(p => plabel(p, f)), datasets, stacked: true, sumTip: mode === 'share' ? null : 'GWh', missAt, legendTitle: ltitle,
        y: mode === 'share' ? { pct: true, unit: '%', signed: false, zero: true, max: Math.max(100, Math.ceil(Math.max(0, ...per.map((p, k) => datasets.reduce((t, d) => t + (d.hidden || !num(d.data[k]) ? 0 : d.data[k]), 0))))), title: fld === 'shy' ? '% tổng (lũy kế từ đầu năm)' : '% tổng điện thương phẩm' } : { unit: 'GWh', zero: true, title: mode === 'r12' ? 'GWh (12 tháng gần nhất)' : 'GWh' },
        sub: mode === 'share' ? subTxt : mode === 'r12' ? 'GWh · tổng 12 tháng gần nhất' : 'GWh',
        note: [mode === 'share' && noG ? 'Tổng các nhóm có thể khác 100% do làm tròn hoặc thiếu nhóm; không chuẩn hóa lại.' : '', miss.length ? 'Nhóm chưa có số liệu: ' + missNames(miss) + ' — cột chỉ gồm các nhóm có số, không nội suy.' : '', scopeNote(es, per)].filter(Boolean).join(' ') };
    }
  };
  // (2) multi-line YoY 5 nhóm
  const c2 = {
    id: 'yoy', title: 'Tăng trưởng điện thương phẩm theo nhóm khách hàng', h: 300, v: 'yoy', map: { yoy: 'yoy', yy: 'yy', r3: 'r3', mom: 'mom' },
    options: () => freqOpts([{ id: 'yoy', label: 'YoY kỳ đơn' }, { id: 'yy', label: 'Lũy kế từ đầu năm (công bố)' }, { id: 'r3', label: 'Rolling 3M YoY' }, { id: 'mom', label: G.freq === 'Q' ? 'QoQ' : 'MoM' }], ['r3', 'yy']),
    extraControls: (st, toggle) => segChips(st, toggle, id => { const e = get(G.geo, id, G.freq); return !!(e && e.pts.size); }),
    build(st) {
      const gate = geoGate(); if (gate) return { empty: gate };
      const f = G.freq, fld = modeFld()[st.v], es = NSEG.map(id => get(G.geo, id, f)), per = axisOf(es, f);
      if (!per.length) return { empty: 'chưa có số liệu cho ' + geoName(G.geo) };
      const datasets = [], miss = [];
      NSEG.forEach((id, i) => { const d = ds(SEG_SHORT[id], es[i], per, fld, { color: segColor(id), key: id, hidden: st.off.includes(id), unit: '%' }); if (!anyVal(d.data)) { miss.push(id); return; } datasets.push(d); });
      if (!datasets.length) return { empty: 'chưa có số ' + ({ yoy: 'YoY', yy: 'YoY lũy kế công bố', r3: 'Rolling 3M YoY', mom: 'MoM/QoQ' }[st.v]) + ' cho nhóm nào (thiếu kỳ cùng kỳ năm trước hoặc đủ kỳ thành phần)' };
      return { freq: f, periods: per, labels: per.map(p => plabel(p, f)), datasets, zeroLine: true, y: { pct: true, unit: '%', title: st.v === 'yoy' ? '% so cùng kỳ' : st.v === 'yy' ? '% so cùng kỳ lũy kế từ đầu năm' : st.v === 'r3' ? '% (3 tháng gần nhất so cùng kỳ)' : '% so kỳ trước' },
        sub: { yoy: '% so cùng kỳ năm trước', yy: '% so cùng kỳ lũy kế từ đầu năm (số công bố)', r3: '% · tổng 3 tháng gần nhất so cùng kỳ', mom: G.freq === 'Q' ? '% so quý trước' : '% so tháng trước' }[st.v],
        note: [miss.length ? 'Chưa có số: ' + missNames(miss) + '.' : '', scopeNote(es, per)].filter(Boolean).join(' ') };
    }
  };
  // (3) đóng góp tăng trưởng
  const c3 = {
    id: 'contrib', title: 'Đóng góp của từng nhóm vào tăng trưởng điện thương phẩm', h: 300, v: 'gwh', map: { gwh: 'gwh', yoy: 'pp' },
    options: () => [{ id: 'gwh', label: 'GWh' }, { id: 'pp', label: 'Điểm % (pp)' }],
    build(st) {
      const gate = geoGate(); if (gate) return { empty: gate };
      const f = G.freq;
      const fld = st.v === 'pp' ? 'cpp' : 'ac', es = NSEG.map(id => get(G.geo, id, f)), T = get(G.geo, 'TOTAL', f), per = axisOf(es.concat([T]), f);
      const need = NSEG.filter((id, i) => !es[i] || !es[i].pts.size);
      if (need.length) return { empty: 'cần đủ 5 nhóm cùng phạm vi; thiếu ' + missNames(need) };
      if (!T || !T.pts.size) return { empty: 'thiếu tổng điện thương phẩm ' + geoName(G.geo) + ' (mẫu số) nên chưa công bố được đóng góp' };
      const ok = per.map(p => NSEG.every((id, i) => num(val(es[i].pts.get(p), fld))) && num(val(T.pts.get(p), st.v === 'pp' ? 'yoy' : 'ac')));
      if (!ok.some(Boolean)) return { empty: 'không kỳ nào đủ cả 5 nhóm và tổng cùng kỳ năm trước trong khoảng đã chọn' };
      const datasets = NSEG.map((id, i) => { const d = ds(SEG_SHORT[id], es[i], per, fld, { type: 'bar', color: segColor(id), stack: 'c', unit: st.v === 'pp' ? 'pp' : 'GWh' }); d.data = d.data.map((v, k) => (ok[k] ? v : null)); return d; });
      const line = ds('Tăng trưởng tổng', T, per, st.v === 'pp' ? 'yoy' : 'ac', { type: 'line', color: dark() ? '#FFFFFF' : '#303540', width: 2, point: 2.5, order: 0, unit: st.v === 'pp' ? '%' : 'GWh' }); line.data = line.data.map((v, k) => (ok[k] ? v : null));
      datasets.push(line);
      return { freq: f, periods: per, labels: per.map(p => plabel(p, f)), datasets, stacked: true, zeroLine: true, y: { unit: st.v === 'pp' ? 'pp' : 'GWh', zero: true, title: st.v === 'pp' ? 'điểm % đóng góp vào tăng trưởng' : 'GWh tăng/giảm so cùng kỳ' },
        sub: st.v === 'pp' ? 'điểm % · đường: tăng trưởng điện thương phẩm tổng (%)' : 'GWh so cùng kỳ năm trước · đường: chênh lệch tổng (GWh)', note: 'Chỉ vẽ kỳ đủ 5 nhóm và có tổng cùng kỳ năm trước.' + (scopeNote(es, per) ? ' ' + scopeNote(es, per) : '') };
    }
  };
  // (4)-(7) cột GWh + đường YoY (đơn kỳ hoặc lũy kế công bố); thiếu GWh thì chỉ vẽ đường YoY công bố
  const segCard = (n, seg, nm) => ({
    id: 'seg-' + seg.toLowerCase(), title: nm, h: 270, v: 'gwh', map: { gwh: 'gwh', r12: 'r12' }, mapLine: { yoy: 'yoy', yy: 'yy' }, init: { line: 'yoy' },
    options: () => freqOpts([{ id: 'gwh', label: G.freq === 'Q' ? 'GWh quý' : 'GWh tháng' }, { id: 'r12', label: 'Rolling 12M' }], ['r12']),
    extraControls: st => [{ kind: 'seg', label: 'Đường', options: [{ id: 'yoy', label: 'YoY kỳ đơn' }, { id: 'yy', label: 'Lũy kế từ đầu năm (công bố)', off: G.freq === 'Q' || !(get(G.geo, seg, 'M') && [...get(G.geo, seg, 'M').pts.values()].some(pt => num(pt.yy))) }], get: id => (st.line === 'yy' && G.freq === 'Q' ? 'yoy' : st.line) === id, click: id => { st.line = id; cards.find(c => c.def.id === 'seg-' + seg.toLowerCase()).draw(); } }],
    build(st) {
      const gate = geoGate(); if (gate) return { empty: gate };
      const f = G.freq, e = get(G.geo, seg, f); if (!e || !e.pts.size) return { empty: geoName(G.geo) + ' chưa có số liệu nhóm "' + segName(seg) + '"' };
      const per = axisOf([e], f), bar = st.v === 'r12' ? 'r12' : 'gwh', lineFld = st.line === 'yy' && f === 'M' ? 'yy' : 'yoy';
      const b = ds(st.v === 'r12' ? 'Rolling 12M' : (f === 'Q' ? 'GWh quý' : 'GWh tháng'), e, per, bar, { type: 'bar', color: segColor(seg), unit: 'GWh' });
      const l = ds(lineFld === 'yy' ? 'YoY lũy kế từ đầu năm (công bố)' : (f === 'Q' ? 'YoY quý' : 'YoY tháng'), e, per, lineFld, { type: 'line', color: dark() ? '#E5E7F2' : '#303540', y: 'y2', unit: '%', point: 2.2 });
      const hasB = anyVal(b.data); if (!hasB && !anyVal(l.data)) return { empty: 'không có số liệu trong khoảng thời gian đã chọn' };
      const datasets = hasB ? [b, l] : [l];
      if (!hasB) l.y = 'y';
      return { freq: f, periods: per, labels: per.map(p => plabel(p, f)), datasets, zeroLine: !hasB, y: hasB ? { unit: 'GWh', zero: true, title: 'GWh' } : { pct: true, unit: '%', title: lineFld === 'yy' ? '% so cùng kỳ lũy kế' : '% so cùng kỳ' }, y2: hasB ? { pct: true, unit: '%', title: lineFld === 'yy' ? 'YoY lũy kế %' : 'YoY %' } : undefined,
        sub: hasB ? 'cột: GWh · đường: ' + (lineFld === 'yy' ? '% so cùng kỳ lũy kế từ đầu năm, số công bố' : '% so cùng kỳ') + ' (trục phải)' : 'Chưa có GWh nhóm này; chỉ vẽ ' + (lineFld === 'yy' ? 'YoY lũy kế từ đầu năm (số công bố)' : 'YoY công bố'), note: scopeNote([e], per) };
    }
  });
  // (8) heatmap YoY
  const c8 = {
    id: 'heat', title: 'Bản đồ nhiệt tăng trưởng theo nhóm khách hàng', span: 'full', h: 215, v: 'yoy', map: { yoy: 'yoy', yy: 'yy', r3: 'r3' },
    options: () => freqOpts([{ id: 'yoy', label: 'YoY kỳ đơn' }, { id: 'yy', label: 'Lũy kế từ đầu năm (công bố)' }, { id: 'r3', label: 'Rolling 3M YoY' }], ['r3', 'yy']),
    build(st) {
      const gate = geoGate(); if (gate) return { empty: gate };
      const f = G.freq, fld = st.v === 'r3' ? 'r3' : st.v === 'yy' ? 'yy' : 'yoy', es = NSEG.map(id => get(G.geo, id, f)), per = axisOf(es, f);
      if (!per.length) return { empty: 'chưa có số liệu cho ' + geoName(G.geo) };
      const grid = es.map(e => per.map(p => { const pt = e && e.pts.get(p); return { v: val(pt, fld), gwh: val(pt, 'gwh'), src: (pt && pt.src) || [], st: (pt && pt.st) || '' }; }));
      const all = grid.flat().map(c => c.v).filter(num);
      if (!all.length) return { empty: 'không nhóm nào có ' + (fld === 'r3' ? 'Rolling 3M YoY' : fld === 'yy' ? 'YoY lũy kế từ đầu năm (công bố)' : 'YoY') + ' trong khoảng đã chọn' };
      const abs = all.map(Math.abs).sort((a, b) => a - b), cap = Math.max(5, Math.min(40, Math.ceil(abs[Math.floor(abs.length * 0.95)] || 5)));
      const ids = []; grid.flat().forEach(c => { if (c.v != null) c.src.forEach(x => { if (!ids.includes(x)) ids.push(x); }); });
      const srcSets = [{ data: [1], src: [ids] }];
      const lc = per.map((p, c) => (grid.some(r => num(r[c].v)) ? p : null)).filter(Boolean).pop();
      return { freq: f, periods: per, srcSets, lastPeriod: lc, sub: (fld === 'r3' ? 'Rolling 3M YoY %' : fld === 'yy' ? 'YoY lũy kế từ đầu năm (số công bố) %' : 'YoY %') + ' · thang phân kỳ tâm 0%: xanh dương tăng, đỏ giảm, xám = thiếu số liệu', custom: host => drawHeat(host, { per, f, es, grid, cap, fld }) };
    }
  };
  function drawHeat(host, o) {
    const W = Math.max(320, host.clientWidth || 900), n = o.per.length, lw = Math.min(190, Math.round(W * 0.3)), rh = 30, top = 4, ax = 24, lg = 34, cw = (W - lw - 6) / n, Hh = top + NSEG.length * rh + ax + lg;
    const dk = dark(), neutral = dk ? [38, 43, 66] : [244, 246, 251], pos = dk ? [110, 140, 235] : [41, 56, 168], neg = dk ? [235, 110, 110] : [198, 40, 40], miss = dk ? '#2B2F40' : '#E1E4EC';
    const mix = (a, b, t) => 'rgb(' + [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t)).join(',') + ')';
    const col = v => { const t = Math.max(-1, Math.min(1, v / o.cap)); return t >= 0 ? mix(neutral, pos, t) : mix(neutral, neg, -t); };
    const S = (t, a, txt) => { const x = document.createElementNS('http://www.w3.org/2000/svg', t); Object.keys(a || {}).forEach(k => x.setAttribute(k, a[k])); if (txt != null) x.textContent = txt; return x; };
    const svg = S('svg', { viewBox: `0 0 ${W} ${Hh}`, width: '100%', height: Hh, class: 'chart pdd-heat', role: 'img', 'aria-label': 'Bản đồ nhiệt tăng trưởng điện theo nhóm khách hàng' }); svg.style.display = 'block';
    const txt = dk ? '#C9CEE6' : '#334155';
    NSEG.forEach((id, r) => {
      const y = top + r * rh, nm = SEG_SHORT[id]; svg.append(S('text', { x: lw - 8, y: y + rh / 2 + 4, 'text-anchor': 'end', 'font-size': 11.5, fill: txt }, nm.length > Math.floor(lw / 6.2) ? nm.slice(0, Math.floor(lw / 6.2) - 1) + '…' : nm));
      o.per.forEach((p, c) => {
        const cell = o.grid[r][c], x = lw + c * cw, has = num(cell.v);
        const rect = S('rect', { x: x + .5, y: y + 1, width: Math.max(1, cw - 1), height: rh - 2, rx: 1.5, fill: has ? col(cell.v) : miss, 'data-r': r, 'data-c': c }); svg.append(rect);
        if (has && cw >= 34) svg.append(S('text', { x: x + cw / 2, y: y + rh / 2 + 3.5, 'text-anchor': 'middle', 'font-size': 10, fill: Math.abs(cell.v) / o.cap > .55 ? '#fff' : txt, 'pointer-events': 'none' }, nf(cell.v, 1)));
      });
    });
    const step = Math.max(1, Math.ceil(46 / cw)); o.per.forEach((p, c) => { if (c % step === 0) svg.append(S('text', { x: lw + c * cw + cw / 2, y: top + NSEG.length * rh + 15, 'text-anchor': 'middle', 'font-size': 10.5, fill: txt }, plabel(p, o.f))); });
    const ly = top + NSEG.length * rh + ax + 6, lx = lw, lwid = Math.min(220, W - lw - 130), gid = 'pdd-hg-' + Math.random().toString(36).slice(2, 7);
    const defs = S('defs'), lgd = S('linearGradient', { id: gid }); [[0, neg], [.5, neutral], [1, pos]].forEach(([t, c]) => lgd.append(S('stop', { offset: t * 100 + '%', 'stop-color': 'rgb(' + c.join(',') + ')' }))); defs.append(lgd); svg.append(defs);
    svg.append(S('rect', { x: lx, y: ly, width: lwid, height: 9, rx: 2, fill: `url(#${gid})` }), S('text', { x: lx, y: ly + 21, 'font-size': 10.5, fill: txt }, '-' + o.cap + '%'), S('text', { x: lx + lwid / 2, y: ly + 21, 'font-size': 10.5, 'text-anchor': 'middle', fill: txt }, '0%'), S('text', { x: lx + lwid, y: ly + 21, 'font-size': 10.5, 'text-anchor': 'end', fill: txt }, '+' + o.cap + '%'),
      S('rect', { x: lx + lwid + 18, y: ly, width: 14, height: 9, rx: 2, fill: miss }), S('text', { x: lx + lwid + 37, y: ly + 8, 'font-size': 10.5, fill: txt }, 'Thiếu số liệu'));
    host.append(svg);
    const onMove = ev => {
      const t = ev.target; if (!t.dataset || t.dataset.r == null) { tip.hide(); return; }
      const r = +t.dataset.r, c = +t.dataset.c, cell = o.grid[r][c], p = o.per[c], id = NSEG[r], st = srcText(cell.src);
      tip.show(ev, `<b>${esc(pfull(p, o.f))}</b><br>${esc(segName(id))}<br>Sản lượng: ${num(cell.gwh) ? nf(cell.gwh) + ' GWh' : 'thiếu số liệu'}<br>${o.fld === 'r3' ? 'Rolling 3M YoY' : o.fld === 'yy' ? 'YoY lũy kế từ đầu năm (công bố)' : 'YoY'}: ${num(cell.v) ? pct(cell.v, 1) : 'thiếu số liệu'}${STATUS[cell.st] ? ' (' + STATUS[cell.st] + ')' : ''}<br><span class="pdd-tip-s">Nguồn: ${st.length ? esc(st.slice(0, 2).join('; ')) : 'không có'}</span>`);
    };
    svg.addEventListener('mousemove', onMove); svg.addEventListener('mouseleave', () => tip.hide());
  }
  // (9) YoY điện công nghiệp - xây dựng vs IIP
  const c9 = {
    id: 'iip', title: 'Điện công nghiệp - xây dựng so với chỉ số sản xuất công nghiệp (IIP)', span: 'full', h: 280, v: 'yoy', map: { yoy: 'yoy', r3: 'r3' },
    options: () => freqOpts([{ id: 'yoy', label: 'YoY thực' }, { id: 'r3', label: 'Rolling 3M' }], ['r3']),
    build(st) {
      if (G.geo !== 'VN') return { empty: 'IIP là chỉ số toàn quốc, chỉ so với điện thương phẩm toàn quốc; phạm vi đang chọn là ' + geoName(G.geo) };
      const gate = geoGate(); if (gate) return { empty: gate };
      const f = G.freq, e = get('VN', 'INDUSTRY_CONSTRUCTION', f), a = getIip('IIP_TOTAL', f), b = getIip('IIP_MANUFACTURING', f), per = axisOf([e, a, b], f);
      if (!per.length) return { empty: 'chưa có số liệu điện công nghiệp - xây dựng hoặc IIP' };
      const eFld = st.v === 'r3' ? 'r3' : 'yoy', datasets = [];
      const d1 = ds('Điện công nghiệp - xây dựng', e, per, eFld, { color: segColor('INDUSTRY_CONSTRUCTION'), width: 2.4, unit: '%' });
      const d2 = ds('IIP toàn ngành', a, per, 'yoy', { color: IIP_COLOR.IIP_TOTAL, dash: [6, 3], unit: '%' }), d3 = ds('IIP chế biến, chế tạo', b, per, 'yoy', { color: IIP_COLOR.IIP_MANUFACTURING, dash: [2, 3], unit: '%' });
      const miss = []; if (!anyVal(d1.data)) miss.push('điện công nghiệp - xây dựng'); if (!anyVal(d2.data)) miss.push('IIP toàn ngành'); if (!anyVal(d3.data)) miss.push('IIP chế biến, chế tạo');
      [d1, d2, d3].forEach(d => { if (anyVal(d.data)) datasets.push(d); });
      if (st.v === 'r3') { /* IIP chỉ công bố YoY: không tự tính Rolling 3M từ YoY */ }
      if (!anyVal(d1.data) || datasets.length < 2) return { empty: 'cần ít nhất điện công nghiệp - xây dựng và một chỉ số IIP; thiếu ' + miss.join(', ') };
      return { freq: f, periods: per, labels: per.map(p => plabel(p, f)), datasets, zeroLine: true, y: { pct: true, unit: '%', title: '% so cùng kỳ' }, sub: '% so cùng kỳ năm trước · IIP: Cục Thống kê (NSO)',
        note: [st.v === 'r3' ? 'Rolling 3M chỉ áp cho điện; IIP nguồn chỉ công bố YoY nên giữ YoY thực.' : '', miss.length ? 'Chưa có số: ' + miss.join(', ') + '.' : '', 'Không dùng IIP để suy ra sản lượng điện.'].filter(Boolean).join(' '), scopeNote: scopeNote([e], per) };
    }
  };
  // (10)-(12) phân hóa theo khu vực
  const regCard = (seg, title) => ({
    id: 'reg-' + seg.toLowerCase(), title, h: 290, geoFree: true, v: 'yoy', map: { gwh: 'gwh', yoy: 'yoy' },
    options: () => [{ id: 'yoy', label: 'YoY %' }, { id: 'gwh', label: 'GWh' }, { id: 'idx', label: 'Indexed 100' }],
    extraControls: (st, toggle) => [{ kind: 'chips', label: 'Khu vực', options: regionIds().map((id, i) => { const e = get(id, seg, G.freq), has = !!(e && e.pts.size); return { id, label: geoShort(id), color: REG_PALETTE[i % REG_PALETTE.length], off: !has, title: has ? '' : 'Chưa có số liệu nhóm này' }; }), get: id => !st.off.includes(id), click: toggle }],
    build(st) {
      if (!B || !(B.series || []).length) return { empty: 'gói dữ liệu nhu cầu điện chưa có số liệu (series rỗng)' };
      const f = G.freq, ids = regionIds(), es = ids.map(id => get(id, seg, f)), have = ids.filter((id, i) => es[i] && es[i].pts.size), lack = ids.filter(id => !have.includes(id));
      if (!have.length) return { empty: 'chưa khu vực nào có số liệu nhóm "' + (SEG_SHORT[seg]) + '"; thiếu ' + lack.map(geoShort).join(', ') };
      const act = have.filter(id => !st.off.includes(id));
      if (!act.length) return { empty: 'Chưa chọn khu vực nào để so sánh.', keep: true };
      const per = axisOf(act.map(id => get(id, seg, f)), f); if (!per.length) return { empty: 'không có số liệu trong khoảng thời gian đã chọn' };
      const fld = st.v === 'yoy' ? 'yoy' : 'gwh';
      const datasets = ids.map((id, i) => { if (!have.includes(id)) return null; const d = ds(geoShort(id), es[i], per, fld, { color: REG_PALETTE[i % REG_PALETTE.length], key: id, hidden: st.off.includes(id), unit: st.v === 'yoy' ? '%' : 'GWh' }); return anyVal(d.data) ? d : null; }).filter(Boolean);
      let baseNote = '';
      if (st.v === 'idx') {
        const live = datasets.filter(d => !d.hidden);
        const bi = per.findIndex((p, k) => live.length && live.every(d => num(d.data[k]) && d.data[k] > 0));
        if (bi < 0) return { empty: 'không có kỳ gốc mà tất cả khu vực đang so sánh đều có số liệu; bỏ bớt khu vực thiếu hoặc mở rộng khoảng thời gian' };
        datasets.forEach(d => { const b = d.data[bi]; d.data = d.data.map((v, k) => (k >= bi && num(v) && num(b) ? v / b * 100 : null)); d.unit = 'idx'; d.signed = false; });
        baseNote = 'Kỳ gốc ' + plabel(per[bi], f) + ' = 100 (kỳ đầu tiên mà mọi khu vực đang bật đều có số thật).';
      }
      if (!datasets.some(d => !d.hidden && anyVal(d.data))) return { empty: 'khu vực đã chọn chưa có ' + (st.v === 'yoy' ? 'YoY' : 'số liệu') + ' trong khoảng thời gian' };
      return { freq: f, periods: per, labels: per.map(p => plabel(p, f)), datasets, zeroLine: st.v === 'yoy',
        y: st.v === 'yoy' ? { pct: true, unit: '%', title: '% so cùng kỳ' } : st.v === 'idx' ? { unit: 'idx', title: 'chỉ số, kỳ gốc = 100' } : { unit: 'GWh', zero: true, title: 'GWh' },
        sub: st.v === 'yoy' ? '% so cùng kỳ năm trước' : st.v === 'idx' ? 'Indexed 100' : 'GWh',
        note: [baseNote, lack.length ? 'Chưa có số: ' + lack.map(geoShort).join(', ') + '.' : '', scopeNote(es, per)].filter(Boolean).join(' ') };
    }
  });
  // (13) mùa vụ
  const c13 = {
    id: 'season', title: 'Tính mùa vụ của nhu cầu điện', span: 'full', h: 300, v: 'gwh', map: { gwh: 'gwh' }, init: { seg: 'INDUSTRY_CONSTRUCTION', segUser: false },
    options: () => [{ id: 'gwh', label: 'GWh/tháng' }, { id: 'gpd', label: 'GWh/ngày bình quân tháng' }],
    extraControls: (st) => [{ kind: 'seg', label: 'Nhóm', options: NSEG.concat(['TOTAL']).map(id => ({ id, label: SEG_SHORT[id], off: !(get(G.geo, id, 'M') && [...get(G.geo, id, 'M').pts.values()].some(pt => num(pt.gwh))) })), get: id => st.seg === id, click: id => { st.seg = id; st.segUser = true; cards.find(c => c.def.id === 'season').draw(); } }],
    build(st) {
      const gate = geoGate(); if (gate) return { empty: gate };
      const okSeg = id => { const x = get(G.geo, id, 'M'); return !!(x && [...x.pts.values()].some(pt => num(pt.gwh))); };
      if (!st.segUser && !okSeg(st.seg)) { const alt = NSEG.concat(['TOTAL']).find(okSeg); if (alt) st.seg = alt; }
      let seg = st.seg; const e = get(G.geo, seg, 'M'); if (!e || !e.pts.size) return { empty: geoName(G.geo) + ' chưa có số liệu theo tháng nhóm "' + segName(seg) + '"' };
      if (!okSeg(seg)) return { empty: geoName(G.geo) + ' chưa có GWh theo tháng nhóm "' + segName(seg) + '" (chỉ có tăng trưởng/tỷ trọng công bố)' };
      const byY = new Map(); e.pts.forEach((pt, p) => { const v = st.v === 'gpd' ? (num(pt.gpd) ? pt.gpd : (num(pt.gwh) ? pt.gwh / dim(p) : null)) : val(pt, 'gwh'); if (v == null) return; const y = p.slice(0, 4); if (!byY.has(y)) byY.set(y, new Array(12).fill(null)); byY.get(y)[+p.slice(5, 7) - 1] = { v, pt, p }; });
      const years = [...byY.keys()].sort().slice(-5); if (!years.length) return { empty: 'chưa có số liệu tháng' };
      const col = segColor(seg), datasets = years.map((y, i) => {
        const arr = byY.get(y), last = i === years.length - 1, a = last ? 1 : 0.22 + 0.5 * (i / Math.max(1, years.length - 1));
        const hex = col.replace('#', ''), rgb = [0, 2, 4].map(k => parseInt(hex.substr(k, 2), 16));
        return { label: y, data: arr.map(c => (c ? c.v : null)), color: last ? col : `rgba(${rgb.join(',')},${a.toFixed(2)})`, width: last ? 3.2 : 1.6, point: last ? 3 : 0, order: last ? 0 : 1, unit: st.v === 'gpd' ? 'GWh/ngày' : 'GWh', src: arr.map(c => (c && c.pt.src) || []), st: arr.map(c => (c && c.pt.st) || ''), scope: arr.map(c => (c && c.pt.scope) || '') };
      });
      const lastPeriod = (() => { const y = years[years.length - 1], a = byY.get(y); let mi = -1; a.forEach((c, i) => { if (c) mi = i; }); return y + '-' + String(mi + 1).padStart(2, '0'); })();
      return { freq: 'M', periods: null, lastPeriod, labels: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'], titleFn: i => 'Tháng ' + (i + 1), datasets, y: { unit: st.v === 'gpd' ? 'GWh/ngày' : 'GWh', title: st.v === 'gpd' ? 'GWh/ngày (bình quân tháng)' : 'GWh', zero: false },
        sub: (st.v === 'gpd' ? 'GWh/ngày bình quân tháng' : 'GWh/tháng') + ' · tối đa 5 năm gần nhất có số liệu · luôn theo tháng, không phụ thuộc Tần suất và Khoảng thời gian', note: 'Năm gần nhất đậm, năm cũ mờ dần; tháng chưa có số để trống.' };
    }
  };

  /* ---------- khung giao diện ---------- */
  const DEFS = () => [
    { grp: 'Cơ cấu và tăng trưởng', defs: [c1, c2, c3] },
    { grp: 'Theo nhóm khách hàng', defs: [segCard(4, 'INDUSTRY_CONSTRUCTION', 'Công nghiệp và xây dựng'), segCard(5, 'RESIDENTIAL_ADMIN', 'Quản lý và tiêu dùng dân cư'), segCard(6, 'COMMERCIAL_SERVICES', 'Thương nghiệp, nhà hàng, khách sạn'), segCard(7, 'AGRICULTURE', 'Nông, lâm nghiệp và thủy sản')], grid: 2 },
    { grp: 'Nhịp tăng trưởng và đối chiếu', defs: [c8, c9] },
    { grp: 'Phân hóa nhu cầu điện theo khu vực', defs: [regCard('INDUSTRY_CONSTRUCTION', 'So sánh các tổng công ty: điện công nghiệp và xây dựng'), regCard('RESIDENTIAL_ADMIN', 'So sánh các tổng công ty: điện dân cư'), regCard('COMMERCIAL_SERVICES', 'So sánh các tổng công ty: điện thương mại và dịch vụ')], grid: 2, firstFull: true },
    { grp: 'Mùa vụ', defs: [c13] }
  ];
  let root = null, built = false;
  let scopeLine = null;
  const updScope = () => { if (!scopeLine) return; const sc = geoScope(G.geo); scopeLine.innerHTML = 'Đang xem: <b>' + esc(geoName(G.geo)) + '</b> · phạm vi (scope) ' + (sc.length ? esc(sc.join(', ')) : 'chưa rõ') + (G.auto ? ' · chưa có số công bố toàn quốc theo nhóm' : ''); };
  /* ---------- khả dụng theo dữ liệu thật: lựa chọn nào không dựng ra được chart có số thì không được liệt kê ---------- */
  const AV = { geo: [], freq: ['M', 'Q'], range: ['1Y', '3Y', '5Y'], mode: [] };
  const MODE_IDS = ['gwh', 'yoy', 'yy', 'mom', 'r12', 'r3', 'share'];
  const buildOk = (def, s) => { try { const m = def.build(s); return !!(m && !m.empty); } catch (e) { return false; } };
  // số chart có dữ liệu (ít nhất một chế độ con dựng được) nếu G bị ghi đè bởi `over`; skipFree: bỏ chart không phụ thuộc khu vực (so sánh các tổng công ty)
  function probe(over, skipFree) {
    const sv = { geo: G.geo, freq: G.freq, range: G.range }; Object.assign(G, over); let n = 0;
    try { cards.forEach(c => { if (skipFree && c.def.geoFree) return; const st = Object.assign({}, c.st, { off: [] }), opts = (c.def.options ? c.def.options(st) : []).filter(o => !o.off); if (opts.length ? opts.some(o => buildOk(c.def, Object.assign({}, st, { v: o.id }))) : buildOk(c.def, st)) n++; }); } finally { Object.assign(G, sv); }
    return n;
  }
  // chế độ chung `mode` có dữ liệu nếu ít nhất một chart ánh xạ chế độ đó dựng ra được số
  const modeOk = mode => cards.some(c => { const to = c.def.map && c.def.map[mode]; if (!to) return false; const st = Object.assign({}, c.st, { off: [] }), o = (c.def.options ? c.def.options(st) : []).find(x => x.id === to); return !!o && !o.off && buildOk(c.def, Object.assign(st, { v: to })); });
  function normalize() {
    if (!cards.length) return;
    const geoOk = id => probe({ geo: id, freq: 'M', range: 'ALL' }, true) > 0 || probe({ geo: id, freq: 'Q', range: 'ALL' }, true) > 0;
    AV.geo = geoOrder().filter(geoOk);
    if (AV.geo.length && !AV.geo.includes(G.geo)) { G.geo = AV.geo.map(id => [id, geoScore(id)]).sort((a, b) => b[1] - a[1])[0][0]; G.auto = G.geo !== 'VN' && !AV.geo.includes('VN'); }
    AV.freq = ['M', 'Q'].filter(f => probe({ freq: f, range: 'ALL' }) > 0);
    if (AV.freq.length && !AV.freq.includes(G.freq)) G.freq = AV.freq[0];
    AV.range = ['1Y', '3Y', '5Y'].filter(r => probe({ range: r }) > 0);
    if (G.range !== 'ALL' && G.range !== 'CUSTOM' && !AV.range.includes(G.range)) G.range = 'ALL';  // khoảng ngắn không có số: dùng All
    AV.mode = MODE_IDS.filter(modeOk);
    if (G.mode !== 'def' && !AV.mode.includes(G.mode)) { G.mode = 'def'; broadcast(); }
  }
  let secs = [], noneEl = null;
  function syncVis() {
    if (!secs.length) return; let any = false, k = 0;
    secs.forEach(s => { const v = s.cards.some(c => c.el.style.display !== 'none'); s.sec.style.display = v ? '' : 'none'; if (v) { any = true; k++; const n = s.sec.querySelector('.pp-num'); if (n) n.textContent = '1.' + k; } });
    if (noneEl) noneEl.style.display = any ? 'none' : '';
  }
  let barEl = null;
  const refreshAll = () => { normalize(); if (barEl && barEl._sync) barEl._sync(); updScope(); cards.forEach(c => c.draw()); syncVis(); };
  function filterBar() {
    const bar = h('div', 'pdd-filters'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Bộ lọc chung của các chart');
    const seg = (label, key, opts, onPick, isOn) => { const g = h('div', 'pdd-seg'); g.append(h('span', 'pdd-seg-l', esc(label))); opts.forEach(([id, lab, off, title]) => { const b = h('button', 'pdd-opt' + (isOn(id) ? ' on' : ''), esc(lab)); b.type = 'button'; b.dataset.k = key; b.dataset.id = id; b.setAttribute('aria-pressed', String(isOn(id))); if (off) b.disabled = true; if (title) b.title = title; b.onclick = () => onPick(id); g.append(b); }); return g; };
    const geoSel = h('div', 'pdd-seg'); geoSel.append(h('span', 'pdd-seg-l', 'Khu vực'));
    const sel = h('select', 'pdd-select'); sel.setAttribute('aria-label', 'Khu vực');
    // chỉ liệt kê khu vực thực sự có số liệu (AV.geo do normalize() tính từ dữ liệu thật)
    const fillGeo = () => { sel.replaceChildren(); AV.geo.forEach(id => { const o = h('option', '', esc(geoName(id))); o.value = id; sel.append(o); }); sel.value = G.geo; geoSel.style.display = AV.geo.length ? '' : 'none'; };
    sel.onchange = () => { G.geo = sel.value; G.auto = false; refreshAll(); };
    geoSel.append(sel);
    const fr = () => seg('Tần suất', 'freq', [['M', 'Tháng'], ['Q', 'Quý']].filter(([id]) => AV.freq.includes(id)), id => { G.freq = id; sync(); refreshAll(); }, id => G.freq === id);
    const rg = () => seg('Khoảng thời gian', 'range', [['1Y', '1Y'], ['3Y', '3Y'], ['5Y', '5Y'], ['ALL', 'All'], ['CUSTOM', 'Tùy chọn']].filter(([id]) => id === 'ALL' || id === 'CUSTOM' || AV.range.includes(id)), id => { G.range = id; sync(); refreshAll(); }, id => G.range === id);
    const md = () => { const g = h('div', 'pdd-seg'); g.append(h('span', 'pdd-seg-l', 'Chế độ')); const ms = h('select', 'pdd-select'); ms.setAttribute('aria-label', 'Chế độ hiển thị chung'); modeOptions().filter(([id]) => id === 'def' || AV.mode.includes(id)).forEach(([id, lab]) => { const o = h('option', '', esc(lab)); o.value = id; ms.append(o); }); ms.value = G.mode; ms.onchange = () => { G.mode = ms.value; broadcast(); sync(); refreshAll(); }; g.append(ms); return g; };
    const slots = { fr: h('div', 'pdd-slot'), rg: h('div', 'pdd-slot'), md: h('div', 'pdd-slot') };
    const cust = h('div', 'pdd-seg pdd-custom'); cust.innerHTML = '<span class="pdd-seg-l">Từ</span><input type="month" aria-label="Từ tháng"><span class="pdd-seg-l">đến</span><input type="month" aria-label="Đến tháng">';
    const [i1, i2] = cust.querySelectorAll('input'); i1.onchange = () => { G.from = i1.value; refreshAll(); }; i2.onchange = () => { G.to = i2.value; refreshAll(); };
    function sync() {
      fillGeo(); slots.fr.replaceChildren(fr()); slots.rg.replaceChildren(rg()); slots.md.replaceChildren(md()); cust.hidden = G.range !== 'CUSTOM';
      slots.fr.style.display = AV.freq.length < 2 ? 'none' : ''; slots.md.style.display = AV.mode.length < 1 ? 'none' : '';
    }
    bar.append(geoSel, slots.fr, slots.rg, cust, slots.md); sync(); bar._sync = sync; return bar;
  }
  function broadcast() {
    cards.forEach(c => {
      if (G.mode === 'def') { c.st.v = c.def.v; if (c.def.mapLine) c.st.line = 'yoy'; return; }
      const to = c.def.map && c.def.map[G.mode]; if (to) c.st.v = to;
      const tl = c.def.mapLine && c.def.mapLine[G.mode]; if (tl) c.st.line = tl;
    });
  }

  function build(host) {
    if (built) return; built = true;
    G.geo = defaultGeo(); G.auto = G.geo !== 'VN' && !geoHasGroups('VN');
    root = h('div', 'pdd-root'); host.classList.add('pdd-host'); host.append(root);
    if (FIX || (B && B.fixture)) root.append(h('div', 'pdd-banner', '<b>FIXTURE — DỮ LIỆU GIẢ.</b> Chỉ để thử giao diện (?demandFixture=1). Mọi số trên trang này KHÔNG phải số liệu thật.'));
    else if (!B || !(B.series || []).length) root.append(h('div', 'pdd-banner pdd-banner-gap', '<b>Chưa có dữ liệu thật.</b> Gói dữ liệu nhu cầu sử dụng điện chưa có chuỗi nào (series rỗng).'));
    const secEls = [];
    DEFS().forEach((g, gi) => {
      const sec = h('section', 'pp-panel pdd-sec'), hd = h('header', 'pp-ph'), grid = h('div', 'pdd-grid' + (g.grid === 2 ? ' two' : ' one'));
      hd.innerHTML = '<span class="pp-num">1.' + (gi + 1) + '</span><div><h3>' + esc(g.grp) + '</h3></div>';
      sec.append(hd, grid);
      const cs = g.defs.map((d, i) => { const c = makeCard(d); if (g.firstFull && i === 0) c.el.classList.add('full'); grid.append(c.el); return c; });
      secEls.push({ sec, cards: cs });
    });
    secs = secEls; normalize();  // khu vực/tần suất/khoảng/chế độ khả dụng tính từ dữ liệu thật trước khi dựng bộ lọc
    const fb = filterBar(); barEl = fb; root.append(fb); scopeLine = h('div', 'pdd-scopeline'); root.append(scopeLine); updScope();
    secEls.forEach(s => root.append(s.sec));
    noneEl = h('div', 'pdd-none', 'Chưa có số liệu công bố cho lựa chọn này'); noneEl.style.cssText = 'display:none;padding:18px 2px;opacity:.75'; root.append(noneEl);
    cards.forEach(c => c.draw()); syncVis();
    try { window.FinShareImage && window.FinShareImage.scan(root); } catch (e) { /* chưa tải */ }
    if (window.MutationObserver) new MutationObserver(() => refreshAll()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    let rw = 0, tm = 0; addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(() => { const w = root.clientWidth; if (w && w !== rw) { rw = w; cards.forEach(c => { if (c.def.id === 'heat' && c.el.offsetParent) c.draw(); }); } }, 160); });
  }
  function loadData() {
    return new Promise(res => {
      if (!FIX) { res(window.ELEC_CONSUMPTION || null); return; }
      if (window.ELEC_CONSUMPTION_FIXTURE) { res(window.ELEC_CONSUMPTION_FIXTURE); return; }
      const s = document.createElement('script'); s.src = '../tests/fixtures/electricity-consumption-FIXTURE.js?v=' + Date.now(); s.onload = () => res(window.ELEC_CONSUMPTION_FIXTURE || null); s.onerror = () => res(null); document.head.append(s);
    });
  }
  function mount(host) {
    if (!host || host.dataset.pddMounted) return; host.dataset.pddMounted = '1';
    host.append(h('div', 'pdd-loading', 'Đang tải dữ liệu nhu cầu điện…'));
    loadData().then(b => { setBundle(b); host.querySelector('.pdd-loading')?.remove(); try { build(host); } catch (e) { console.error(e); host.append(h('div', 'pdd-empty', '<b>Chưa đủ dữ liệu:</b> lỗi dựng sub-tab (' + esc(e.message) + ')')); } });
  }
  window.PowerDemandDetail = { mount, _state: G, _cards: cards, fixtureMode: FIX };
})();
