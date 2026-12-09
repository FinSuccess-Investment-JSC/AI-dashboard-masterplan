/* Điện · tab lớn "Chu kỳ ngành" (#mt15, 09/12/2026, người dùng yêu cầu tab riêng sau Tài chính ngành).
   v2 (09/12/2026, người dùng yêu cầu tái cấu trúc giao diện): 01 Vị trí trong chu kỳ (phase map, bảng trạng thái, KPI) ·
   02 Động lực chu kỳ (sơ đồ chip) · 03 Chỉ báo dẫn dắt · 04 Chu kỳ lợi nhuận (lưới 2×2 quý + đóng góp theo mã) ·
   05 Chu kỳ cổ phiếu (HOOK s5Stock) · 06 Nghiên cứu lịch sử (HOOK s6History) · 07 Dữ liệu và phương pháp (thu gọn).
   Dữ liệu: window.POWER_CYCLE (scripts/build_power_cycle.py, engine scripts/cycle_engine.py) và dữ liệu đã nạp trên trang
   (SECTOR_DAILY: bản tin EVN ngày, ENSO/NOAA, giá LNG JKM; fmpRows trong script cuối Dien/index.html; POWER_FIN).
   Phần tính hiển thị dùng chung ở power-cycle-core.js (window.PowerCycleCore). Không tính lại pha/tín hiệu/xác nhận.
   URL: ?cy=<all|hydro|coal|gas|re>&ev=<chỉ số sự kiện>&asof=YYYY-MM-DD#mt15 (Back/Forward qua popstate).
   Chart chỉ báo và lợi nhuận dùng ChartTypes.mount (thanh công cụ chung); phase map, chế độ "so cùng tháng các năm",
   chart giá và chart tổng hợp cũ vẽ trực tiếp bằng Chart.js 4.4.1. Nguồn ghi bằng chữ, không liên kết ra ngoài. */
(() => {
'use strict';
const P = window.POWER_CYCLE, C = window.PowerCycleCore;
if (!P || !C || !P.views) return;
const {fin, nf, sg, pct, ppt, dmy, mLabel, qLabel} = C;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const ORDER = (P.view_order || ['all', 'hydro', 'coal', 'gas', 're']).filter(k => P.views[k]);
const VIEWS = ORDER.map(k => [k, P.views[k].label]);
const RANGES = [['3y', '3 năm', 36], ['5y', '5 năm', 60], ['10y', '10 năm', 120], ['all', 'Tất cả', 0]];
// Màu chuỗi: bộ 3 đã chạy scripts/validate_palette.js của skill dataviz (light: PASS); rổ dùng bậc #4354B7 của thang FinSuccess.
const COL = {basket: '#4354B7', vn: '#D08700', stock: '#159A9C', op: '#1D2678', op1: '#8997D6', rev: '#4354B7', npat: '#1D2678', neg: '#861C52', up: '#159A9C', down: '#861C52'};
// Màu từng phân ngành trùng Bức tranh ngành (power-picture.js SRC); Toàn ngành dùng navy.
const VCOL = {all: '#1D2678', hydro: '#2938A8', coal: '#3d4653', gas: '#c98a00', re: '#2a9fa3'};
const BAND = {expansion: 'rgba(21,154,156,.13)', recovery: 'rgba(137,151,214,.24)', slowdown: 'rgba(224,161,0,.17)', contraction: 'rgba(134,28,82,.11)'};
const BAND_KEY = {expansion: '#9fd9d9', recovery: '#cdd3ef', slowdown: '#f6dc96', contraction: '#e3c0d1'};
const LATEST = C.latest(P);
const CFG = P.config || {};
const SRC = {fin: P.meta?.sources?.financials || 'BCTC hợp nhất quý (WiData)', px: P.meta?.sources?.prices || 'Giá điều chỉnh (WiData) · VN-Index'};
const finSrc = () => SRC.fin.replace(/, \d{4}-\d\d-\d\d$/, '');
const st = {view: 'all', ev: -1, asof: null, range: '5y', mode: 'level', rev: 'rev', ticker: '', q: null, season: {}};
const V = () => P.views[st.view];
const D = () => st.asof || LATEST;
const evs = () => V().events || [];
const tick = p => p ? p.slice(5, 7) + '/' + p.slice(0, 4) : '';
const charts = {biz: [], px: [], pm: [], ss: [], es: []};
const dark = () => document.documentElement.dataset.theme === 'dark';
let root = null, built = false, lastKey = '';

/* ---------- URL ---------- */
function readUrl() {
  const u = new URL(location.href), v = u.searchParams.get('cy'), a = u.searchParams.get('asof'), e = u.searchParams.get('ev');
  st.view = VIEWS.some(x => x[0] === v) && hasContent(v) ? v : 'all';
  st.asof = /^\d{4}-\d\d-\d\d$/.test(a || '') && a < LATEST ? a : null;
  st.ev = e != null && /^\d+$/.test(e) && +e < evs().length ? +e : -1;
  st.q = null;
}
function writeUrl(push) {
  const u = new URL(location.href);
  u.searchParams.set('cy', st.view);
  if (st.ev >= 0) u.searchParams.set('ev', st.ev); else u.searchParams.delete('ev');
  if (st.asof) u.searchParams.set('asof', st.asof); else u.searchParams.delete('asof');
  const url = u.pathname + u.search + '#mt15';
  if (url === location.pathname + location.search + location.hash) return;
  history[push ? 'pushState' : 'replaceState']({cy: st.view}, '', url);
  lastKey = location.search;
}
const hasContent = v => !!(P.views[v]?.op?.rows?.length && P.views[v]?.basket?.length);
function setView(v) { if (!hasContent(v) || v === st.view) return; st.view = v; st.ev = -1; st.q = null; st.ticker = ''; writeUrl(true); render(); }

/* ---------- dữ liệu đã nạp trên trang (dùng lại, không nhập tay số) ---------- */
const SD = window.SECTOR_DAILY?.sources || {}, recs = k => SD[k]?.records || [];
const glob = name => { try { return Function(`return typeof ${name}==='undefined'?undefined:${name}`)(); } catch (e) { return undefined; } };
const dim = p => +C.monthEnd(p).slice(8, 10);
// Bản tin ngày EVN theo tháng: bình quân ngày từng nguồn, tỷ trọng (chỉ ngày đủ cơ cấu), Pmax tháng (≥90% số ngày).
// Mặt trời = số chung đến 03/06/2024, sau đó trang trại + mái nhà (ước tính thương phẩm), như Bức tranh ngành.
const MD = (() => {
  const g = new Map(), KEYS = ['hydro', 'coal', 'gas', 'wind', 'solar'];
  recs('vn_power_daily').forEach(r => {
    if (!fin(r.output_mkwh)) return;
    const k = r.date.slice(0, 7); let m = g.get(k);
    if (!m) g.set(k, m = {p: k, days: 0, last: '', pmax: null, s: {}, n: {}, mixOut: 0, mixDays: 0, mix: {}});
    m.days++; if (r.date > m.last) m.last = r.date;
    if (fin(r.pmax_mw) && (m.pmax == null || r.pmax_mw > m.pmax)) m.pmax = r.pmax_mw;
    const solar = fin(r.solar) ? r.solar : fin(r.solar_farm) && fin(r.rooftop_solar) ? r.solar_farm + r.rooftop_solar : null;
    const v = {hydro: r.hydro, coal: r.coal, gas: r.gas, wind: r.wind, solar};
    KEYS.forEach(x => { if (fin(v[x])) { m.s[x] = (m.s[x] || 0) + v[x]; m.n[x] = (m.n[x] || 0) + 1; } });
    if (KEYS.every(x => fin(v[x]))) { m.mixDays++; m.mixOut += r.output_mkwh; KEYS.forEach(x => { m.mix[x] = (m.mix[x] || 0) + v[x]; }); }
  });
  return new Map([...g.values()].sort((a, b) => a.p.localeCompare(b.p)).map(m => {
    const cal = dim(m.p), ok = m.days >= 0.7 * cal, avg = {}, share = {};
    KEYS.forEach(x => { avg[x] = ok && m.n[x] ? m.s[x] / m.n[x] : null; share[x] = ok && m.mixOut ? m.mix[x] / m.mixOut * 100 : null; });
    avg.re = fin(avg.wind) && fin(avg.solar) ? avg.wind + avg.solar : null; share.re = fin(share.wind) && fin(share.solar) ? share.wind + share.solar : null;
    return [m.p, {p: m.p, ok, days: m.days, cal, known: C.addDays(m.last, 1), avg, share, pmax: m.days >= 0.9 * cal ? m.pmax : null}];
  }));
})();
// FMP (PGV IR) trong script cuối trang; ngày biết theo nhãn nguồn của bảng FMP trên trang: số đến 2024 từ PGV IR T12/2024, từ 2025 từ PGV IR T10/2026.
const FMP = (glob('fmpRows') || []).filter(r => fin(r.fmp)).map(r => ({p: r.period, v: r.fmp, known: r.year <= 2024 ? '2024-12-31' : '2026-10-31'}));
// LNG JKM (Yahoo Finance, không chính thức): bình quân tháng của các phiên, chỉ tháng đã kết thúc.
const JKM = (() => { const g = new Map(); recs('lng_jkm_history').forEach(r => { if (!fin(r.value)) return; const k = r.date.slice(0, 7), x = g.get(k) || {s: 0, n: 0}; x.s += r.value; x.n++; g.set(k, x); });
  return [...g].sort((a, b) => a[0].localeCompare(b[0])).map(([p, x]) => ({p, v: x.s / x.n, known: C.addDays(C.monthEnd(p), 1)})); })();
const ONI = recs('enso_oni').filter(r => fin(r.oni)).map(r => ({p: r.date.slice(0, 7), v: r.oni, known: C.addDays(r.date, 1), season: r.season}));
// Chuỗi không có ngày công bố riêng: chỉ tháng đã kết thúc trước thời điểm đang chọn.
const endedBy = (p, Dx) => C.monthEnd(p) < Dx;

/* ---------- cửa sổ thời gian (Khoảng) ---------- */
function windowMonths() {
  const end = D().slice(0, 7), n = RANGES.find(r => r[0] === st.range)[2];
  const start = n ? C.mAdd(end, -(n - 1)) : '2013-01';
  const out = []; for (let p = start; p <= end; p = C.mAdd(p, 1)) out.push(p);
  return out;
}

/* ---------- plugin Chart.js: nền pha, mốc, con trỏ đồng bộ, ghi chú điểm (chart tổng hợp cũ, chart giá) ---------- */
const stepPx = (x, n) => n > 1 ? Math.abs(x.getPixelForValue(1) - x.getPixelForValue(0)) : 0;
const cyPlugin = {
  id: 'cyLayer',
  beforeDatasetsDraw(ch) {
    const o = ch.$cy; if (!o) return;
    const {ctx, chartArea: a, scales: {x}} = ch, n = ch.data.labels.length, w = stepPx(x, n);
    ctx.save();
    if (o.bands) o.bands.forEach((c, i) => { if (!c) return; const cx = x.getPixelForValue(i), l = Math.max(a.left, cx - w / 2), r = Math.min(a.right, cx + w / 2); if (r > l) { ctx.fillStyle = c; ctx.fillRect(l, a.top, r - l + 0.5, a.bottom - a.top); } });
    if (o.after != null && o.after < n) { const l = x.getPixelForValue(o.after); ctx.fillStyle = 'rgba(100,116,139,.09)'; ctx.fillRect(l, a.top, a.right - l, a.bottom - a.top); }
    ctx.restore();
  },
  afterDatasetsDraw(ch) {
    const o = ch.$cy; if (!o) return;
    const {ctx, chartArea: a, scales: {x}} = ch;
    ctx.save();
    if (o.after != null && o.after < ch.data.labels.length) {
      const l = x.getPixelForValue(o.after); ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.2; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(l, a.top); ctx.lineTo(l, a.bottom); ctx.stroke(); ctx.setLineDash([]);
      if (o.afterLabel) { ctx.font = '600 11px Inter, system-ui, sans-serif'; ctx.fillStyle = '#475569'; ctx.textAlign = l > a.right - 120 ? 'right' : 'left'; ctx.fillText(o.afterLabel, l + (ctx.textAlign === 'right' ? -4 : 4), a.bottom - 6); }
    }
    (o.marks || []).forEach(m => {
      const px = x.getPixelForValue(m.i); if (px < a.left - 1 || px > a.right + 1) return;
      ctx.strokeStyle = m.color; ctx.globalAlpha = m.sel ? 1 : 0.65; ctx.lineWidth = m.sel ? 2 : 1; ctx.setLineDash(m.kind === 'B' ? [4, 3] : []);
      ctx.beginPath(); ctx.moveTo(px, a.top + (o.markLabels ? 18 : 0)); ctx.lineTo(px, a.bottom); ctx.stroke(); ctx.setLineDash([]);
      if (o.markLabels) {
        const y = a.top + 9; ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(px, y, m.sel ? 9 : 8, 0, Math.PI * 2);
        ctx.fillStyle = m.kind === 'A' ? m.color : '#fff'; ctx.fill(); ctx.lineWidth = m.sel ? 2.5 : 1.5; ctx.strokeStyle = m.sel ? '#1D2678' : m.color; ctx.stroke();
        ctx.fillStyle = m.kind === 'A' ? '#fff' : m.color; ctx.font = '700 10px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(m.kind, px, y + 0.5);
      }
    });
    ctx.globalAlpha = 1;
    (o.notes || []).forEach(t => { const px = x.getPixelForValue(t.i); ctx.font = '600 10.5px Inter, system-ui, sans-serif'; ctx.fillStyle = '#861C52'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(t.text, Math.min(a.right - 24, Math.max(a.left + 24, px)), a.top + 2); });
    ctx.restore();
  },
  afterEvent(ch, args) {
    const g = ch.$cy?.group; if (!g) return;
    const e = args.event;
    if (e.type === 'mouseout') { if (g.idx != null) { g.idx = null; g.charts.forEach(c => c !== ch && c.draw()); g.onMove?.(null); args.changed = true; } return; }
    if (e.type !== 'mousemove' || e.x < ch.chartArea.left || e.x > ch.chartArea.right) return;
    const n = ch.data.labels.length, i = Math.max(0, Math.min(n - 1, Math.round(ch.scales.x.getValueForPixel(e.x))));
    if (i === g.idx) return;
    g.idx = i; g.charts.forEach(c => c !== ch && c.draw()); g.onMove?.(i); args.changed = true;
  },
  afterDraw(ch) {
    const g = ch.$cy?.group; if (!g || g.idx == null) return;
    const {ctx, chartArea: a, scales: {x}} = ch, px = x.getPixelForValue(g.idx);
    ctx.save(); ctx.strokeStyle = 'rgba(29,38,120,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke(); ctx.restore();
  }
};
const yTicks = (unit, d = 0) => ({color: '#475569', font: {size: 12, weight: '600'}, callback: v => nf(v, d)});
function baseOpts(labels, o = {}) {
  return {responsive: true, maintainAspectRatio: false, animation: {duration: 200}, interaction: {mode: o.mode || 'index', intersect: false, axis: 'x'},
    layout: {padding: {top: o.top || 0, right: 8}},
    scales: {
      x: {grid: {display: false}, border: {color: '#D6DDE8'}, offset: o.offset !== false, ticks: {color: '#475569', font: {size: 12, weight: '600'}, maxRotation: 0, autoSkip: true, maxTicksLimit: o.maxTicks || 8, callback: (v, i) => o.tick ? o.tick(labels[i]) : tick(labels[i])}},
      y: {grid: {color: c => c.tick.value === (o.ref ?? 0) ? '#94A3B8' : '#EEF0F6', lineWidth: c => c.tick.value === (o.ref ?? 0) ? 1.2 : 1}, border: {display: false}, beginAtZero: !!o.zero,
        ticks: yTicks(o.unit, o.digits ?? 0), title: {display: !!o.unit, text: o.unit || '', color: '#64748B', font: {size: 11.5, weight: '600'}}}
    },
    plugins: {legend: {display: false}, tooltip: {backgroundColor: '#1D2678', titleFont: {weight: '700'}, padding: 10, cornerRadius: 8, usePointStyle: true, filter: x => fin(x.raw), callbacks: o.cb || {}}},
    onClick: o.onClick};
}
function mk(host, cfg, bag, cy, h = 260) {
  host.querySelectorAll('canvas').forEach(c => window.Chart?.getChart(c)?.destroy());
  host.innerHTML = `<div class="ct-canvas cy-canvas" style="position:relative;height:${h}px"><canvas role="img"></canvas></div>`;
  const cv = host.querySelector('canvas'); cv.setAttribute('aria-label', cfg.aria || '');
  cfg.plugins = [cyPlugin, ...(cfg.extraPlugins || [])]; const ch = new Chart(cv, cfg); ch.$cy = cy; bag.push(ch); return ch;
}
const kill = bag => { bag.splice(0).forEach(c => { try { c.destroy(); } catch (e) { /* đã hủy */ } }); };

/* ---------- thẻ chart dùng chung (cấu trúc .card + .chart-title như các chart khác: phóng to/ghép/chia sẻ do layout chung) ---------- */
function dcard(id, q, sub, src, note, how) {
  const c = el('div', 'card cy-card cy-dcard'); c.dataset.blockId = id; c.dataset.updateKind = 'public'; c.id = 'cy-c-' + id;
  c.innerHTML = `<div class="chart-title">${esc(q)}</div>${how ? `<div class="chart-sub cy-howto"><b>Cách đọc:</b> ${how}</div>` : ''}<div class="chart-sub">${sub}</div><div class="cy-host" id="${id}-host" data-no-recap></div>${note ? `<p class="cy-note">${note}</p>` : ''}<div class="pw-src">Nguồn: ${esc(src)}</div>`;
  return c;
}
function mountLine(c, categories, series, o = {}) {
  const host = c.querySelector('.cy-host');
  host.querySelectorAll('canvas').forEach(x => window.Chart?.getChart(x)?.destroy());
  if (o.time !== false) { // bỏ kỳ đầu/cuối mà mọi chuỗi đều trống
    let k = 0; while (k < categories.length - 1 && series.every(x => !fin(x.values[k]))) k++;
    let e = categories.length; while (e > k + 1 && series.every(x => !fin(x.values[e - 1]))) e--;
    if (k || e < categories.length) { categories = categories.slice(k, e); series = series.map(x => ({...x, values: x.values.slice(k, e)})); }
  }
  if (!series.some(x => x.values.some(fin))) { host.innerHTML = '<p class="cy-empty">Chưa đủ dữ liệu tại thời điểm và khoảng đang chọn.</p>'; return; }
  const model = {key: 'cy-' + c.dataset.blockId + '-' + st.view, categories, series, unit: o.unit || '', digits: o.digits ?? 1, native: o.native || 'line', zeroBase: !!o.zero, stackable: !!o.stackable, time: o.time !== false, aria: o.aria || c.dataset.blockId};
  if (window.ChartTypes) ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, model.native); });
}

/* ---------- khung tab ---------- */
const SECS = [['s1', '01', 'Vị trí trong chu kỳ'], ['s2', '02', 'Động lực chu kỳ'], ['s3', '03', 'Chỉ báo dẫn dắt'], ['s4', '04', 'Chu kỳ lợi nhuận'], ['s5', '05', 'Chu kỳ cổ phiếu'], ['s6', '06', 'Nghiên cứu lịch sử']];
function skeleton() {
  root = el('section', 'section cy-root'); root.id = 'power-cycle'; root.dataset.noRecap = '1';  // tab có KPI riêng theo "Tại thời điểm": không để tab-recap.js tự sinh dải ô số
  root.innerHTML = `<header class="pp-head cy-head"><div><span class="pp-k">CHU KỲ</span><h2>Chu kỳ ngành điện</h2><p>Sản lượng → lợi nhuận → giá cổ phiếu: mỗi phân ngành đang ở pha nào. Mô tả số liệu, không khuyến nghị.</p></div><span class="pp-asof" data-cy="asof"></span></header>
  <div class="cy-filter" role="group" aria-label="Bộ lọc chu kỳ ngành">
    <div class="cy-f"><span class="cy-lb">Phân ngành</span><div class="cy-pills" data-cy="views">${VIEWS.map(([k, t]) => `<button type="button" data-view="${k}"${hasContent(k) ? '' : ' disabled title="Chưa có dữ liệu"'}>${esc(t)}</button>`).join('')}</div></div>
    <div class="cy-f"><span class="cy-lb">Tại thời điểm</span><input type="date" data-cy="date" aria-label="Tại thời điểm" min="2017-01-01" max="${LATEST}"><button type="button" class="cy-btn" data-cy="now">Mới nhất</button></div>
    <div class="cy-f"><span class="cy-lb">Khoảng</span><div class="cy-pills cy-seg" data-cy="range">${RANGES.map(([k, t]) => `<button type="button" data-range="${k}">${t}</button>`).join('')}</div></div>
  </div>
  <p class="cy-asof-note" data-cy="asofnote" hidden></p>
  ${SECS.map(([k, n, t]) => `<section class="pp-panel cy-sec" id="cy-${k}"><header class="pp-ph"><span class="pp-num">${n}</span><div><h3>${t}</h3></div></header><div data-cy="${k}"></div></section>`).join('')}
  <details class="cy-method" id="cy-s7"><summary><span class="pp-num">07</span> Dữ liệu và phương pháp</summary><div data-cy="s7"></div></details>`;
  const q = k => root.querySelector(`[data-cy="${k}"]`);
  q('views').addEventListener('click', e => { const b = e.target.closest('button[data-view]'); if (!b || b.disabled) return; setView(b.dataset.view); });
  q('range').addEventListener('click', e => { const b = e.target.closest('button[data-range]'); if (!b) return; st.range = b.dataset.range; render(); });
  q('date').addEventListener('change', e => { const v = e.target.value; setAsof(v && v < LATEST ? v : null, false); });
  q('now').addEventListener('click', () => setAsof(null, false));
  const setTop = () => { const f = root.querySelector('.cy-filter'); f.style.top = innerWidth > 700 ? 'calc(var(--geography-top, 0px) + 8px)' : '0px'; };
  setTop(); addEventListener('resize', setTop);
  return root;
}
function setAsof(d, keepEv) { st.asof = d; if (!keepEv) st.ev = -1; st.q = null; writeUrl(false); render(); }
function selectEvent(k, which) {
  const e = evs()[k]; if (!e) return;
  st.ev = k; st.q = null; ui5.story = true;
  // B công bố trước A thì sự kiện chỉ thành hình tại A: đặt thời điểm về ngày muộn hơn để câu chuyện không trống.
  const d = which === 'B' && e.B?.date && e.B.date > e.signal_known ? e.B.date : e.signal_known;
  st.asof = d && d < LATEST ? d : null;
  writeUrl(true); render();
  root.querySelector('#cy-s6')?.scrollIntoView({behavior: 'instant', block: 'start'});
}

/* ---------- chữ dùng chung ---------- */
const regText = rg => rg === 'up' ? 'cải thiện' : rg === 'down' ? 'suy yếu' : 'chưa có';
function finShort(r) {
  if (!r) return '—';
  if (r.metric_kind === 'npat' && (r.sign_flip || !(r.npat_base > 0) || Math.abs(r.npat_yoy) > 5)) return `${sg(r.npat_chg, 1)} tỷ đồng so cùng kỳ${r.sign_flip ? ' (chuyển ' + (r.npat > 0 ? 'lỗ sang lãi' : 'lãi sang lỗ') + ')' : ''}`;
  if (r.metric_kind === 'npat') return `${pct(r.npat_yoy)} so cùng kỳ`;
  if (r.metric_kind === 'gross') return `LN gộp ${pct(r.gross_yoy)} (nền LNST ≤ 0)`;
  return 'chưa có số cùng kỳ';
}
const lc = t => String(t).charAt(0).toLowerCase() + String(t).slice(1);
const toneCls = t => t === 'pos' ? 'cy-pos' : t === 'neg' ? 'cy-neg' : 'cy-neu';
// HOOK beta: engine nghiên cứu (scripts/cycle_research.py) sẽ cấp hiệu suất sau điều chỉnh beta; chưa có thì "—" / "chưa có".
const betaAdj = (vk, Dx) => { try { return window.PowerCycleResearch?.betaAdj?.(vk, Dx) ?? null; } catch (e) { return null; } };
const relTr = (lab, v, r) => { const t = C.pxVerdict(r); return `<tr><th scope="row">${lab}<small>${dmy(r.start)}–${dmy(r.end)}</small></th><td>${esc(v.ret)}</td><td>${esc(v.bench)}</td><td class="${toneCls(t?.tone)}"><b>${esc(v.excess)}</b>${t ? `<small>${esc(t.text)}</small>` : ''}</td></tr>`; };

/* ---------- 01. Vị trí trong chu kỳ: cụm Sector Cycle Monitor (3 chart, thay phase map 12/2026) ---------- */
// Cycle Monitor (thanh tăng trưởng 3 tháng theo phân ngành) · bản đồ vị trí (scatter) · heatmap lịch sử pha.
// Pha là field `phase` của op rows (engine scripts/cycle_engine.py classify); trang không tự tính pha.
// Bảng màu pha định nghĩa MỘT chỗ ở đây: [màu chính, nền chip, chữ chip]; CSS dùng qua biến --cy-ph-* (setPhaseVars).
// 'unclear' = engine trả Chưa rõ pha (vùng trung tính hoặc thiếu tháng trước); 'none' = phân ngành no_phase (chưa gán pha).
const PH_COL = {
  light: {expansion: ['#159A9C', '#DDF2F2', '#0B6466'], recovery: ['#2938A8', '#E4E8F8', '#1D2678'], slowdown: ['#D99A00', '#FBF0D2', '#6B4E00'],
    contraction: ['#A8323E', '#F7E3E5', '#8A2632'], unclear: ['#B4BCC8', '#EEF0F4', '#475569'], none: ['#B4BCC8', '#EEF0F4', '#475569']},
  dark: {expansion: ['#3FC1C3', '#133536', '#8FE0E1'], recovery: ['#7B8FF0', '#1C2347', '#B9C4FF'], slowdown: ['#E8B33A', '#3A2E10', '#F3D27D'],
    contraction: ['#E2656F', '#3D1A1E', '#F4A6AC'], unclear: ['#6B7380', '#262A31', '#CBD5E1'], none: ['#6B7380', '#262A31', '#CBD5E1']}
};
const PH4 = ['expansion', 'recovery', 'slowdown', 'contraction'];
const phc = k => PH_COL[dark() ? 'dark' : 'light'][k] || PH_COL[dark() ? 'dark' : 'light'].unclear;
const PH_LAB = {...C.PHASE, unclear: 'Chưa rõ pha', none: 'Chưa gán pha'};
const PH_INK = () => dark() ? {ink: '#E5E7EB', mut: '#A3A3A3', grid: '#2A2A2A', axis: '#6B7280', card: '#161616', halo: 'rgba(22,22,22,.9)'} : {ink: '#334155', mut: '#64748B', grid: '#EEF0F6', axis: '#94A3B8', card: '#ffffff', halo: 'rgba(255,255,255,.92)'};
const SHORT = {all: 'Toàn ngành', hydro: 'Thủy điện', coal: 'Nhiệt điện than', gas: 'Nhiệt điện khí', re: 'Gió & mặt trời'};
const vName = (vk, short) => short && SHORT[vk] || P.views[vk].label;
function setPhaseVars() {
  if (!root) return;
  Object.keys(PH_COL.light).forEach(k => { const c = phc(k); root.style.setProperty(`--cy-ph-${k}`, c[0]); root.style.setProperty(`--cy-ph-${k}-bg`, c[1]); root.style.setProperty(`--cy-ph-${k}-ink`, c[2]); });
}
const phKey = (vk, r) => P.views[vk]?.no_phase ? 'none' : r && PH4.includes(r.phase) ? r.phase : 'unclear';
const BG = () => nf((CFG.band_g ?? 0.01) * 100, 0), BD = () => nf((CFG.band_d ?? 0.01) * 100, 0);
function phWhy(vk, r) {
  if (P.views[vk]?.no_phase) return 'chuỗi bản tin ngày EVN còn ngắn (từ 05/2023), chưa kiểm được quy tắc pha';
  if (!fin(r?.d)) return 'thiếu tăng trưởng tháng trước để tính thay đổi';
  if (r.phase === 'unclear') return `vùng trung tính: |tăng trưởng| < ${BG()}% và |thay đổi| < ${BD()} đ.p.`;
  return C.PHASE_WHY[r.phase] || '';
}
const srcLab = (vk, r) => vk === 'all' ? 'GSO' : r?.src === 'daily' ? 'EVN bản tin ngày' : r?.src === 'report' ? 'EVN báo cáo tháng' : 'EVN';
// Tháng mới nhất có tăng trưởng 3 tháng, chỉ trong số đã biết tại ngày Dx (giống C.summary).
const lastG = (vk, Dx) => { const rows = C.opRows(P, vk, Dx); for (let i = rows.length - 1; i >= 0; i--) if (fin(rows[i].g3)) return rows[i]; return null; };
const phChip = k => `<span class="cy-phc cy-phc-${k}">${esc(PH_LAB[k])}</span>`;
const dTxt = d => fin(d) ? `<span class="cy-cm-d ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d > 0 ? '▲' : d < 0 ? '▼' : '·'} ${sg(d * 100, 1)}</span>` : '<span class="cy-na">—</span>';
const cmState = {trail: 6, hm: 24, ro: null, tip: null, tap: null};

/* Cycle Monitor: một dòng mỗi phân ngành, thanh phân kỳ quanh 0 = tăng trưởng 3 tháng so cùng kỳ, màu theo pha. */
function cycleMonitor(card, Dx) {
  const host = card.querySelector('.cy-host'), ink = PH_INK();
  const items = ORDER.map(vk => ({vk, r: lastG(vk, Dx)}));
  const mx = Math.max(10, ...items.map(x => x.r ? Math.abs(x.r.g3 * 100) : 0)), lim = Math.ceil(mx * 1.04 / 10) * 10;
  const bar = r => {
    const g = r ? Math.max(-lim, Math.min(lim, r.g3 * 100)) : 0, w = Math.abs(g) / lim * 100, x = g < 0 ? 100 - w : 100;
    return `<svg class="chart cy-cm-svg" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
      ${[-0.5, 0.5].map(t => `<line x1="${100 + t * 100}" x2="${100 + t * 100}" y1="0" y2="20" stroke="${ink.grid}" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')}
      ${r ? `<rect x="${x.toFixed(2)}" y="4" width="${Math.max(0.6, w).toFixed(2)}" height="12" fill="${phc(phKey(r.vk || '', r))[0]}"/>` : ''}
      <line x1="100" x2="100" y1="0" y2="20" stroke="${ink.axis}" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>`;
  };
  const rows = items.map(({vk, r}) => {
    const k = r ? phKey(vk, r) : 'none', sel = vk === st.view;
    const svg = bar(r && {...r, vk});
    const tip = r ? `${vName(vk)} · ${mLabel(r.p)}: ${pct(r.g3)} so cùng kỳ (3 tháng); thay đổi ${ppt(fin(r.d) ? r.d * 100 : null)}; ${PH_LAB[k]}${PH4.includes(k) ? '' : ' (' + phWhy(vk, r) + ')'}` : `${vName(vk)}: chưa đủ dữ liệu tại ${dmy(Dx)}`;
    return `<div class="cy-cm-row${sel ? ' on' : ''}${hasContent(vk) ? '' : ' off'}" role="button" tabindex="0" data-view="${vk}" aria-pressed="${sel}" title="${esc(tip)}">
      <span class="cy-cm-n">${esc(vName(vk))}</span>
      <span class="cy-cm-b">${svg}</span>
      <span class="cy-cm-v">${r ? pct(r.g3) : '—'}</span>
      <span class="cy-cm-dd">${r ? dTxt(r.d) : '<span class="cy-na">—</span>'}</span>
      <span class="cy-cm-p">${r ? phChip(k) : '<span class="cy-phc cy-phc-none">Chưa đủ dữ liệu</span>'}</span>
      <span class="cy-cm-k">${r ? `${mLabel(r.p)}<small>${esc(srcLab(vk, r))}</small>` : '—'}</span></div>`;
  }).join('');
  host.innerHTML = `<div class="cy-cm" role="group" aria-label="Tăng trưởng và pha từng phân ngành">
    <div class="cy-cm-row cy-cm-h" aria-hidden="true"><span class="cy-cm-n">Phân ngành</span><span class="cy-cm-b cy-cm-sc"><i>−${lim}%</i><i>0</i><i>+${lim}%</i></span><span class="cy-cm-v">3 tháng so cùng kỳ</span><span class="cy-cm-dd">Δ so tháng trước, đ.p.</span><span class="cy-cm-p">Pha</span><span class="cy-cm-k">Kỳ dữ liệu</span></div>${rows}</div>`;
  host.querySelectorAll('.cy-cm-row[data-view]').forEach(n => {
    const go = () => setView(n.dataset.view);
    n.addEventListener('click', go);
    n.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
}

/* Bản đồ vị trí: X = thay đổi tăng trưởng so tháng trước (đ.p.), Y = tăng trưởng 3 tháng (%); mặc định chỉ điểm mới nhất,
   quỹ đạo 3/6/12 tháng chỉ cho phân ngành đang chọn, tách đoạn ở tháng thiếu dữ liệu. */
const rectHit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
const circHit = (b, c) => { const nx = Math.max(b.l, Math.min(c.x, b.r)), ny = Math.max(b.t, Math.min(c.y, b.b)); return Math.hypot(nx - c.x, ny - c.y) < c.r; };
const posPlugin = {
  id: 'cyPos',
  beforeDatasetsDraw(ch) {
    const o = ch.$pm; if (!o || !ch.chartArea) return;
    const {ctx, chartArea: a, scales: {x, y}} = ch, x0 = x.getPixelForValue(0), y0 = y.getPixelForValue(0), dk = dark();
    ctx.save();
    const q = [['expansion', x0, a.top, a.right - x0, y0 - a.top], ['slowdown', a.left, a.top, x0 - a.left, y0 - a.top], ['contraction', a.left, y0, x0 - a.left, a.bottom - y0], ['recovery', x0, y0, a.right - x0, a.bottom - y0]];
    ctx.globalAlpha = dk ? 0.08 : 0.045;
    q.forEach(([k, l, t, w, h]) => { if (w > 0 && h > 0) { ctx.fillStyle = phc(k)[0]; ctx.fillRect(l, t, w, h); } });
    ctx.globalAlpha = dk ? 0.14 : 0.08; ctx.fillStyle = '#64748B';
    const l = x.getPixelForValue(-o.bandD), r = x.getPixelForValue(o.bandD), t = y.getPixelForValue(o.bandG), b = y.getPixelForValue(-o.bandG);
    ctx.fillRect(l, t, r - l, b - t);
    ctx.globalAlpha = 0.8; ctx.font = '600 11px Inter, system-ui, sans-serif';
    o.qboxes = [];
    const lab = (k, px, py, al, bl) => { ctx.textAlign = al; ctx.textBaseline = bl; ctx.fillStyle = phc(k)[2]; ctx.fillText(PH_LAB[k], px, py);
      const w = ctx.measureText(PH_LAB[k]).width, L = al === 'right' ? px - w : px, T = bl === 'top' ? py : py - 13; o.qboxes.push({l: L - 2, r: L + w + 2, t: T - 2, b: T + 15}); };
    lab('expansion', a.right - 6, a.top + 5, 'right', 'top'); lab('slowdown', a.left + 6, a.top + 5, 'left', 'top');
    lab('contraction', a.left + 6, a.bottom - 5, 'left', 'bottom'); lab('recovery', a.right - 6, a.bottom - 5, 'right', 'bottom');
    ctx.restore();
  },
  afterDatasetsDraw(ch) {
    const o = ch.$pm; if (!o || !ch.chartArea) return;
    const {ctx, chartArea: a} = ch, ink = PH_INK();
    // Vật cản: mọi điểm đang vẽ (kể cả quỹ đạo) và bốn nhãn góc.
    const circles = [];
    ch.data.datasets.forEach((ds, di) => ch.getDatasetMeta(di).data.forEach((pt, i) => { const rr = Array.isArray(ds.pointRadius) ? ds.pointRadius[i] : ds.pointRadius; if (rr > 0) circles.push({x: pt.x, y: pt.y, r: rr + 3, own: ds.$latest ? ds.data[i].vk : null}); }));
    const placed = [...(o.qboxes || [])];
    const di = ch.data.datasets.findIndex(d => d.$latest); if (di < 0) return;
    const ds = ch.data.datasets[di], meta = ch.getDatasetMeta(di);
    const order = ds.data.map((d, i) => i).sort((i, j) => (ds.data[j].sel ? 1 : 0) - (ds.data[i].sel ? 1 : 0));
    const DIRS = [[1, 0], [-1, 0], [0.7, -0.7], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7], [0, -1], [0, 1]];
    ctx.save();
    order.forEach(i => {
      const pt = meta.data[i], d = ds.data[i], sel = d.sel, txt = vName(d.vk, true);
      ctx.font = `${sel ? 700 : 600} ${sel ? 12.5 : 11.5}px Inter, system-ui, sans-serif`;
      const w = ctx.measureText(txt).width, h = sel ? 15 : 14, r0 = (sel ? 8 : 6) + 4;
      const boxAt = (dx, dy, dist) => { const ax = pt.x + dx * dist, ay = pt.y + dy * dist, l = dx > 0.1 ? ax : dx < -0.1 ? ax - w : ax - w / 2, t = dy < -0.1 ? ay - h : dy > 0.1 ? ay : ay - h / 2; return {l, r: l + w, t, b: t + h, ax, ay}; };
      const inside = b => b.l >= a.left + 2 && b.r <= a.right - 2 && b.t >= a.top + 2 && b.b <= a.bottom - 2;
      const free = b => inside(b) && !placed.some(p => rectHit({l: b.l - 4, r: b.r + 4, t: b.t - 1, b: b.b + 1}, p)) && !circles.some(c => c.own !== d.vk && circHit(b, c)) && !circHit(b, {x: pt.x, y: pt.y, r: r0 - 2});
      let best = null, dist = r0;
      for (const dd of [r0, r0 + 16, r0 + 32]) { for (const [dx, dy] of DIRS) { const b = boxAt(dx, dy, dd); if (free(b)) { best = b; dist = dd; break; } } if (best) break; }
      if (!best) { for (const dd of [r0 + 16, r0]) { for (const [dx, dy] of DIRS) { const b = boxAt(dx, dy, dd); if (inside(b)) { best = b; dist = dd; break; } } if (best) break; } }
      if (!best) return;
      placed.push(best);
      if (dist > r0) { // leader line ngắn từ mép điểm tới cạnh gần nhất của nhãn
        const nx = Math.max(best.l, Math.min(pt.x, best.r)), ny = Math.max(best.t, Math.min(pt.y, best.b)), ang = Math.atan2(ny - pt.y, nx - pt.x), rp = sel ? 8 : 6;
        ctx.strokeStyle = ink.mut; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(pt.x + Math.cos(ang) * (rp + 1), pt.y + Math.sin(ang) * (rp + 1)); ctx.lineTo(nx, ny); ctx.stroke();
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = ink.halo; ctx.strokeText(txt, best.l, (best.t + best.b) / 2);
      ctx.fillStyle = sel ? (dark() ? '#F5F5F5' : '#1D2678') : ink.ink; ctx.fillText(txt, best.l, (best.t + best.b) / 2);
    });
    ctx.restore();
  }
};
function posMap(card, Dx) {
  kill(charts.pm);
  const host = card.querySelector('.cy-host'), ink = PH_INK(), n = cmState.trail;
  const latest = ORDER.map(vk => ({vk, r: lastG(vk, Dx)})).filter(x => x.r);
  const plot = latest.filter(x => fin(x.r.d)), noD = latest.filter(x => !fin(x.r.d));
  const note = card.querySelector('[data-cm="note"]');
  if (note) note.textContent = noD.length ? `Không có điểm: ${noD.map(x => vName(x.vk)).join(', ')} (${mLabel(noD[0].r.p)} thiếu tháng trước để tính thay đổi).` : '';
  if (!plot.length) { host.innerHTML = '<p class="cy-empty">Chưa đủ dữ liệu tại thời điểm này.</p>'; return; }
  // Quỹ đạo phân ngành đang chọn: n tháng lịch kết thúc ở tháng mới nhất; tháng thiếu tăng trưởng/thay đổi thì tách đoạn.
  const segs = [], sl = plot.find(x => x.vk === st.view);
  if (sl) {
    const by = new Map(C.opRows(P, st.view, Dx).map(r => [r.p, r])); let cur = [];
    for (let i = n - 1; i >= 0; i--) {
      const p = C.mAdd(sl.r.p, -i), r = by.get(p);
      if (r && fin(r.g3) && fin(r.d)) cur.push({r, age: i}); else if (cur.length) { segs.push(cur); cur = []; }
    }
    if (cur.length) segs.push(cur);
  }
  const trailPts = segs.flat();
  const nice = (v, cap) => { v *= 1.12; const s = v <= 10 ? 5 : v <= 40 ? 10 : 20; return Math.min(cap, Math.max(5, Math.ceil(v / s) * s)); };
  const all = [...plot.map(x => x.r), ...trailPts.map(x => x.r)];
  const limX = nice(Math.max(0, ...all.map(r => Math.abs(r.d * 100))), 50), limY = nice(Math.max(0, ...all.map(r => Math.abs(r.g3 * 100))), 100);
  const clamp = (v, L) => Math.max(-L * 0.97, Math.min(L * 0.97, v));
  const pt = (vk, r, extra) => ({x: clamp(r.d * 100, limX), y: clamp(r.g3 * 100, limY), vk, r, clip: Math.abs(r.d * 100) > limX * 0.97 || Math.abs(r.g3 * 100) > limY * 0.97, ...extra});
  const fade = age => 0.22 + 0.78 * (1 - age / Math.max(1, n - 1));
  const ds = segs.map(sg0 => ({type: 'scatter', showLine: true, data: sg0.map(x => pt(st.view, x.r, {age: x.age, dup: x.age === 0})),
    borderColor: ink.mut, borderWidth: 1.4, tension: 0, order: 2,
    segment: {borderColor: s => hexA(dark() ? '#A3A3A3' : '#64748B', fade(sg0[s.p1DataIndex].age) * 0.8)},
    pointRadius: sg0.map(x => x.age === 0 ? 0 : 3.5), pointHitRadius: sg0.map(x => x.age === 0 ? 0 : 5), pointHoverRadius: sg0.map(x => x.age === 0 ? 0 : 5),
    pointBackgroundColor: sg0.map(x => hexA(phc(phKey(st.view, x.r))[0], fade(x.age))), pointBorderWidth: 0}));
  const L = plot.map(x => pt(x.vk, x.r, {sel: x.vk === st.view, nop: !!P.views[x.vk].no_phase}));
  ds.push({type: 'scatter', $latest: true, data: L, order: 1,
    pointRadius: L.map(d => d.sel ? 8 : 6), pointHoverRadius: L.map(d => d.sel ? 9 : 7), pointHitRadius: 6,
    pointStyle: L.map(d => d.clip ? 'triangle' : 'circle'),
    pointBackgroundColor: L.map(d => d.nop ? ink.card : phc(phKey(d.vk, d.r))[0]),
    pointBorderColor: L.map(d => d.nop ? phc('none')[0] : d.sel ? (dark() ? '#F5F5F5' : '#1D2678') : ink.card),
    pointBorderWidth: L.map(d => d.nop ? 2 : d.sel ? 2.4 : 1.5)});
  host.innerHTML = '<div class="ct-canvas cy-canvas cy-pos" style="position:relative"><canvas role="img" aria-label="Bản đồ vị trí chu kỳ các phân ngành"></canvas></div>';
  const tk = {color: ink.mut, font: {size: 11.5, weight: '600'}};
  const grid = {color: c => c.tick.value === 0 ? ink.axis : ink.grid, lineWidth: c => c.tick.value === 0 ? 1.6 : 1};
  const fmt = v => sg(v, Math.abs(v % 1) > 1e-9 ? 1 : 0);
  const ch = new Chart(host.querySelector('canvas'), {type: 'scatter', data: {datasets: ds}, plugins: [posPlugin],
    options: {responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {top: 4, right: 6}}, interaction: {mode: 'nearest', intersect: true},
      scales: {x: {min: -limX, max: limX, grid, border: {display: false}, ticks: {...tk, stepSize: limX / 2, callback: fmt},
          title: {display: true, text: '← chậm lại · Thay đổi so tháng trước (đ.p.) · nhanh lên →', color: tk.color, font: {size: 11.5, weight: '600'}}},
        y: {min: -limY, max: limY, grid, border: {display: false}, ticks: {...tk, stepSize: limY / 2, callback: v => fmt(v) + '%'},
          title: {display: true, text: 'Tăng trưởng 3 tháng so cùng kỳ (%)', color: tk.color, font: {size: 11.5, weight: '600'}}}},
      plugins: {legend: {display: false}, tooltip: {backgroundColor: dark() ? '#1F1F1F' : '#1D2678', borderColor: dark() ? '#3A3A3A' : '#1D2678', borderWidth: 1, padding: 9, cornerRadius: 6, displayColors: false,
        filter: x => !x.raw.dup, callbacks: {
          title: it => it[0] ? `${vName(it[0].raw.vk)} · ${mLabel(it[0].raw.r.p)}` : '',
          label: x => { const {vk, r} = x.raw, k = phKey(vk, r);
            return [`Tăng trưởng 3 tháng so cùng kỳ: ${pct(r.g3)}`, `Thay đổi so tháng trước: ${ppt(r.d * 100)}`, PH4.includes(k) ? `Pha: ${PH_LAB[k]}` : `${PH_LAB[k]}: ${phWhy(vk, r)}`, `${srcLab(vk, r)} · biết ngày ${dmy(r.known)}`]; }}}},
      onClick: (e, els) => { const h = els.find(x => ch.data.datasets[x.datasetIndex].$latest); if (h) { const vk = ch.data.datasets[h.datasetIndex].data[h.index].vk; setTimeout(() => setView(vk), 0); } },  // trễ một nhịp: không hủy chart giữa lúc Chart.js đang xử lý sự kiện
      onHover: (e, els) => { e.native.target.style.cursor = els.some(x => ch.data.datasets[x.datasetIndex].$latest) ? 'pointer' : 'default'; }}});
  ch.$pm = {bandG: (CFG.band_g ?? 0.01) * 100, bandD: (CFG.band_d ?? 0.01) * 100}; if (ch.chartArea) ch.draw();  // lần vẽ đầu (trong constructor) chưa có $pm
  charts.pm.push(ch);
}

/* Heatmap lịch sử pha: hàng = phân ngành, cột = tháng (12/24/36). Tại ngày quá khứ chỉ tô tháng đã công bố tới ngày đó
   (cửa sổ kết thúc ở tháng mới nhất đã biết; tháng sau đó không hiện). Bấm ô → "Tại thời điểm" = ngày biết của tháng đó. */
function hmTip(html, ev) {
  let t = cmState.tip;
  if (!html) { if (t) t.hidden = true; return; }
  if (!t) { t = cmState.tip = el('div', 'cy-tip'); t.setAttribute('role', 'tooltip'); document.body.append(t); addEventListener('scroll', () => { t.hidden = true; }, {passive: true}); }
  t.innerHTML = html; t.hidden = false; t.classList.toggle('cy-tip-dk', dark());
  const w = t.offsetWidth, h = t.offsetHeight, vw = innerWidth, vh = innerHeight;
  let x = ev.clientX + 14, y = ev.clientY + 14;
  if (x + w > vw - 8) x = Math.max(8, ev.clientX - w - 14);
  if (y + h > vh - 8) y = Math.max(8, ev.clientY - h - 14);
  t.style.left = x + 'px'; t.style.top = y + 'px';
}
function pickAt(vk, known) {
  if (!hasContent(vk)) return;
  st.view = vk; st.ev = -1; st.q = null; st.ticker = ''; st.asof = known && known < LATEST ? known : null;
  hmTip(null); writeUrl(true); render();
}
function heatmap(card, Dx) {
  const host = card.querySelector('.cy-host'), n = cmState.hm;
  const rowsBy = ORDER.map(vk => ({vk, known: new Map(C.opRows(P, vk, Dx).map(r => [r.p, r])), all: new Map(P.views[vk].op.rows.map(r => [r.p, r]))}));
  const end = rowsBy.reduce((m, x) => { const ks = [...x.known.values()].filter(r => fin(r.g3)).map(r => r.p); return ks.length && ks[ks.length - 1] > m ? ks[ks.length - 1] : m; }, '');
  if (!end) { host.innerHTML = '<p class="cy-empty">Chưa đủ dữ liệu tại thời điểm này.</p>'; return; }
  const M = Array.from({length: n}, (_, i) => C.mAdd(end, i - n + 1));
  const draw = () => {
    const W0 = host.clientWidth || 600, narrow = W0 < 520, ink = PH_INK();
    const Lw = narrow ? 92 : 116, top = 30, rh = narrow ? 26 : 24, gap = 3;
    const cw = Math.max(n > 24 ? 7 : 5, (W0 - Lw - 4) / n), W = Math.ceil(Lw + cw * n + 4), yE = top + ORDER.length * (rh + gap) + 14, hE = narrow ? 54 : 62, H = yE + hE + 4;
    const oniM = new Map(ONI.filter(r => r.known <= Dx).map(r => [r.p, r])), OMAX = 2.5, y0 = yE + hE / 2, oy = v => y0 - Math.max(-OMAX, Math.min(OMAX, v)) / OMAX * (hE / 2 - 2);
    const hatch = dark() ? '#4B5563' : '#C4CCDA';
    let s = `<svg class="chart cy-hm-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pha chu kỳ sản lượng theo tháng, ${n} tháng tới ${mLabel(end)}">
      <defs><pattern id="cyHatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="${hatch}" stroke-width="1.3"/></pattern></defs>`;
    // trục tháng: năm ở tháng 1 (và cột đầu), số tháng mỗi 3 tháng nếu đủ chỗ
    M.forEach((p, i) => {
      const x = Lw + i * cw, mm = +p.slice(5, 7);
      if (mm === 1 || (i === 0 && mm <= 10)) { s += `<text x="${x + 1}" y="11" font-size="11" font-weight="700" fill="${ink.ink}">${p.slice(0, 4)}</text>`; if (i) s += `<line x1="${x - 0.5}" x2="${x - 0.5}" y1="2" y2="${H}" stroke="${ink.grid}" stroke-width="1"/>`; }
      if ((mm - 1) % 3 === 0 && cw * 3 >= 18) s += `<text x="${x + (cw - 2) / 2}" y="25" font-size="10.5" font-weight="600" text-anchor="middle" fill="${ink.mut}">${mm}</text>`;
    });
    ORDER.forEach((vk, j) => {
      const y = top + j * (rh + gap), sel = vk === st.view, R = rowsBy[j];
      if (sel) s += `<rect x="0" y="${y - 1}" width="${W}" height="${rh + 2}" fill="${dark() ? 'rgba(255,255,255,.05)' : 'rgba(29,38,120,.05)'}"/><rect x="0" y="${y - 1}" width="2.5" height="${rh + 2}" fill="${dark() ? '#F5F5F5' : '#1D2678'}"/>`;
      s += `<text class="cy-hm-l" data-view="${vk}" x="8" y="${y + rh / 2 + 4}" font-size="${narrow ? 11 : 12}" font-weight="${sel ? 700 : 600}" fill="${sel ? (dark() ? '#F5F5F5' : '#1D2678') : ink.ink}" style="cursor:pointer">${esc(vName(vk, true))}</text>`;
      M.forEach((p, i) => {
        const x = Lw + i * cw, r = R.known.get(p), later = !r && R.all.get(p);
        const st0 = r && fin(r.g3) ? phKey(vk, r) : later && fin(later.g3) ? 'later' : 'miss';
        const a = `data-j="${j}" data-i="${i}" x="${x.toFixed(1)}" y="${y}" width="${Math.max(1, cw - 2).toFixed(1)}" height="${rh}" rx="2"`;
        if (st0 === 'miss') s += `<rect ${a} fill="url(#cyHatch)" stroke="${hatch}" stroke-width=".6"/>`;
        else if (st0 === 'later') s += `<rect ${a} fill="none" stroke="${ink.axis}" stroke-width="1" stroke-dasharray="2 2"/>`;
        else s += `<rect ${a} fill="${phc(st0)[0]}"${PH4.includes(st0) ? '' : ' fill-opacity=".55"'}/>`;
      });
    });
    // Dải ENSO (ONI, NOAA CPC) cùng cột tháng: ±0,5 °C là vùng trung tính; trên = El Niño (thường ít mưa), dưới = La Niña (thường mưa nhiều)
    const oc = dark() ? '#C98BB0' : '#861C52';
    s += `<text x="8" y="${yE + 12}" font-size="${narrow ? 11 : 12}" font-weight="600" fill="${ink.ink}">ENSO (ONI)</text>`
      + `<text x="8" y="${yE + 27}" font-size="10" fill="${ink.mut}">°C · ↑ El Niño</text><text x="8" y="${yE + 40}" font-size="10" fill="${ink.mut}">↓ La Niña</text>`
      + `<rect x="${Lw}" y="${oy(0.5).toFixed(1)}" width="${(cw * n).toFixed(1)}" height="${(oy(-0.5) - oy(0.5)).toFixed(1)}" fill="${dark() ? 'rgba(255,255,255,.05)' : 'rgba(29,38,120,.045)'}"/>`
      + `<line x1="${Lw}" x2="${(Lw + cw * n).toFixed(1)}" y1="${y0}" y2="${y0}" stroke="${ink.axis}" stroke-width="1"/>`;
    M.forEach((p, i) => {
      const r = oniM.get(p), x = Lw + i * cw, w = Math.max(1, cw - 2).toFixed(1);
      if (!r) return;
      const yv = oy(r.v), strong = Math.abs(r.v) >= 0.5;
      s += `<rect data-oni="${i}" x="${x.toFixed(1)}" y="${Math.min(yv, y0).toFixed(1)}" width="${w}" height="${Math.max(1, Math.abs(yv - y0)).toFixed(1)}" fill="${oc}" fill-opacity="${strong ? 0.9 : 0.4}"/>`
        + `<rect data-oni="${i}" x="${x.toFixed(1)}" y="${yE}" width="${w}" height="${hE}" fill="transparent"/>`;
    });
    const xl = Lw + (n - 1) * cw;
    s += `<rect x="${(xl - 1.5).toFixed(1)}" y="${top - 3}" width="${(cw + 1).toFixed(1)}" height="${yE + hE - top + 5}" rx="3" fill="none" stroke="${dark() ? '#F5F5F5' : '#1D2678'}" stroke-width="1.6" pointer-events="none"/></svg>`;
    const sc = host.querySelector('.cy-hm-scroll') || host.appendChild(el('div', 'cy-hm-scroll'));
    sc.innerHTML = s; if (W > W0) sc.scrollLeft = W;
    const svg = sc.querySelector('svg');
    svg.style.setProperty('height', H + 'px', 'important'); svg.style.setProperty('width', W + 'px', 'important');  // khung chung trên mobile có quy tắc cao cho svg
    const info = t => { const j = +t.dataset.j, i = +t.dataset.i, vk = ORDER[j], p = M[i], r = rowsBy[j].known.get(p), lt = rowsBy[j].all.get(p); return {vk, p, r, lt}; };
    const oniTip = i => { const p = M[i], r = oniM.get(p); if (!r) return null; const k = r.v >= 0.5 ? 'nghiêng El Niño (thường ít mưa, nước về hồ kém)' : r.v <= -0.5 ? 'nghiêng La Niña (thường mưa nhiều, nước về hồ tốt)' : 'trung tính';
      return `<b>ENSO · ${mLabel(p)}</b><span>ONI${r.season ? ' (' + esc(r.season) + ')' : ''}: <b>${r.v > 0 ? '+' : ''}${nf(r.v, 2)} °C</b> – ${k}</span><span>Nguồn: NOAA CPC – Oceanic Niño Index</span>`; };
    const tipHtml = ({vk, p, r, lt}, touch) => {
      const head = `<b>${esc(vName(vk))} · ${mLabel(p)}</b>`;
      if (!r || !fin(r.g3)) return lt && fin(lt.g3) ? `${head}<span>Chưa công bố tại ${dmy(Dx)} (ngày biết ${dmy(lt.known)})</span>` : `${head}<span>Thiếu dữ liệu${r?.flag ? ': ' + esc(r.flag) : lt?.flag ? ': ' + esc(lt.flag) : ''}</span>`;
      const k = phKey(vk, r);
      return `${head}<span>Tăng trưởng 3 tháng so cùng kỳ: <b>${pct(r.g3)}</b></span><span>Thay đổi so tháng trước: ${fin(r.d) ? ppt(r.d * 100) : '—'}</span>
        <span>${PH4.includes(k) ? `Pha: <b>${PH_LAB[k]}</b>` : `${PH_LAB[k]}: ${esc(phWhy(vk, r))}`}</span><span>Nguồn: ${esc(srcLab(vk, r))} · ngày biết ${dmy(r.known)}</span>
        <em>${touch ? 'Chạm lần nữa' : 'Bấm'} để xem tại ngày ${dmy(r.known)}</em>`;
    };
    let ptype = 'mouse';
    svg.addEventListener('pointerdown', e => { ptype = e.pointerType; });
    svg.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const o = e.target.closest('rect[data-oni]'); if (o) { hmTip(oniTip(+o.dataset.oni), e); return; } const t = e.target.closest('rect[data-j]'); hmTip(t ? tipHtml(info(t)) : null, e); });
    svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hmTip(null); });
    svg.addEventListener('click', e => {
      const lab = e.target.closest('.cy-hm-l'); if (lab) { setView(lab.dataset.view); return; }
      const o = e.target.closest('rect[data-oni]'); if (o) { cmState.tap = null; hmTip(oniTip(+o.dataset.oni), e); return; }
      const t = e.target.closest('rect[data-j]'); if (!t) { hmTip(null); cmState.tap = null; return; }
      const c = info(t), touch = (e.pointerType || ptype) !== 'mouse', key = t.dataset.j + ':' + t.dataset.i;
      const ok = c.r && fin(c.r.g3) && c.r.known;
      if (touch && cmState.tap !== key) { cmState.tap = key; hmTip(tipHtml(c, true), e); return; }
      cmState.tap = null;
      if (ok) pickAt(c.vk, c.r.known); else if (touch) hmTip(null);
    });
  };
  host.innerHTML = '';
  draw();
  cmState.ro?.disconnect();
  if (window.ResizeObserver) { let w = host.clientWidth; cmState.ro = new ResizeObserver(() => { if (Math.abs(host.clientWidth - w) > 4) { w = host.clientWidth; draw(); } }); cmState.ro.observe(host); }
}
const swatch = (fill, extra = '') => `<svg class="cy-sw" width="14" height="12" viewBox="0 0 14 12" aria-hidden="true"><defs><pattern id="cySwH" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4" stroke="${dark() ? '#4B5563' : '#C4CCDA'}" stroke-width="1.2"/></pattern></defs><rect x=".5" y=".5" width="13" height="11" rx="2" fill="${fill}" ${extra}/></svg>`;
function hmLegend() {
  const ink = PH_INK();
  return [...PH4.map(k => `<span class="cy-key">${swatch(phc(k)[0])}${PH_LAB[k]}</span>`),
    `<span class="cy-key">${swatch(phc('unclear')[0], 'fill-opacity=".55"')}Chưa rõ / chưa gán pha</span>`,
    `<span class="cy-key">${swatch('url(#cySwH)', `stroke="${dark() ? '#4B5563' : '#C4CCDA'}" stroke-width=".6"`)}Thiếu dữ liệu</span>`,
    st.asof ? `<span class="cy-key">${swatch('none', `stroke="${ink.axis}" stroke-dasharray="2 2"`)}Chưa công bố tại ${dmy(st.asof)}</span>` : '',
    `<span class="cy-key">${swatch('none', `stroke="${dark() ? '#F5F5F5' : '#1D2678'}" stroke-width="1.6"`)}Tháng mới nhất</span>`].join('');
}
const seg = (key, opts, cur) => `<div class="cy-pills cy-seg cy-cm-seg" role="group" data-cm="${key}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === cur}">${t}</button>`).join('')}</div>`;
function cycleCluster(Dx) {
  const asofTxt = `số đã biết tại ${dmy(Dx)}`;
  const src = `${esc(P.meta?.sources?.operating_gso || 'GSO')}; ${esc(P.meta?.sources?.operating_evn || 'EVN')}; pha theo quy tắc của engine chu kỳ; tự tính`;
  return `<div class="cy-cm-wrap">
  <div class="card cy-card cy-wide" data-block-id="cy-monitor" id="cy-c-monitor">
    <div class="chart-title">Mỗi phân ngành đang ở pha nào của chu kỳ sản lượng?</div>
    <div class="chart-sub cy-howto"><b>Cách đọc:</b> thanh = sản lượng 3 tháng so cùng kỳ năm trước, màu = pha; bấm một dòng để chọn phân ngành.</div>
    <div class="chart-sub">Toàn ngành: điện sản xuất (GSO); phân ngành: sản lượng theo nguồn (EVN) · ${asofTxt}</div>
    <div class="cy-host" data-cm="monitor" data-no-recap></div>
    <div class="pw-src">Nguồn: ${src}</div></div>
  <div class="cy-cm-pair">
    <div class="card cy-card" data-block-id="cy-posmap" id="cy-c-posmap">
      <div class="chart-title">Vị trí trên bản đồ chu kỳ</div>
      <div class="chart-sub cy-howto"><b>Cách đọc:</b> phải = tăng trưởng nhanh lên, trên = cao hơn cùng kỳ; ô xám giữa = vùng chưa rõ pha.</div>
      <div class="cy-ctl"><span class="cy-lb">Quỹ đạo ${esc(vName(st.view))}</span>${seg('trail', [[3, '3 tháng'], [6, '6 tháng'], [12, '12 tháng']], cmState.trail)}</div>
      <div class="cy-host" data-cm="pos" data-no-recap></div>
      <div class="cy-cm-note" data-cm="note"></div>
      <div class="pw-src">Nguồn: ${src}</div></div>
    <div class="card cy-card" data-block-id="cy-heatmap" id="cy-c-heatmap">
      <div class="chart-title">Pha từng tháng của các phân ngành</div>
      <div class="chart-sub cy-howto"><b>Cách đọc:</b> mỗi ô là pha của một tháng; rê chuột/chạm để xem số, bấm ô để xem trang tại ngày số đó được biết. Dải ENSO bên dưới cùng cột tháng: cột lên = El Niño (thường ít mưa, thủy điện yếu), cột xuống = La Niña (thường mưa nhiều); nền nhạt = vùng trung tính ±0,5 °C.</div>
      <div class="cy-ctl"><span class="cy-lb">Số tháng</span>${seg('hm', [[12, '12'], [24, '24'], [36, '36']], cmState.hm)}</div>
      <div class="cy-host" data-cm="heat" data-no-recap></div>
      <div class="cy-legend cy-hm-lg">${hmLegend()}</div>
      ${st.asof ? `<div class="cy-cm-note">Tại ${dmy(st.asof)}: chỉ tô các tháng đã công bố tới ngày đó; các tháng công bố sau không hiện.</div>` : ''}
      <div class="pw-src">Nguồn: ${src}; ENSO: NOAA CPC – Oceanic Niño Index (ONI, trung bình trượt 3 tháng, đặt ở tháng cuối mùa)</div></div>
  </div></div>`;
}
function drawCluster(host, Dx) {
  setPhaseVars();
  const q = k => host.querySelector(`[data-cm="${k}"]`).closest('.card');
  cycleMonitor(q('monitor'), Dx); posMap(q('pos'), Dx); heatmap(q('heat'), Dx);
  const lg = host.querySelector('.cy-hm-lg'); if (lg) lg.innerHTML = hmLegend();  // theo theme hiện tại
  host.querySelectorAll('.cy-cm-seg').forEach(g => !g.dataset.on && (g.dataset.on = '1') && g.addEventListener('click', e => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    const v = +b.dataset.v, k = g.dataset.cm; if (cmState[k] === v) return; cmState[k] = v;
    g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.v === v)));
    if (k === 'trail') posMap(q('pos'), D()); else heatmap(q('heat'), D());
  }));
}
const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${Math.min(1, a).toFixed(2)})`; };
function kpis(S) {
  const vk = st.view, o = S.op, r = o?.row, f = S.fin?.row, v3 = C.relView(S.px.r3), t3 = C.pxVerdict(S.px.r3), Dx = S.D;
  const all = vk === 'all' ? null : C.summary(P, 'all', st.asof);
  const opsK = C.opRows(P, vk, Dx).filter(x => fin(x.g3)), med5 = C.median(opsK.slice(-60).map(x => x.g3));
  const prevQ = f ? C.finRows(P, vk, Dx).find(x => x.q === C.qAdd(f.q, -1)) : null;
  const allF = all?.fin?.row;
  const k = (lab, val, per, bench, cls = '') => `<div class="cy-kpi ${cls}"><span class="cy-kpi-l">${lab}</span><b class="cy-kpi-v">${val}</b><span class="cy-kpi-p">${per}</span><span class="cy-kpi-b">${bench}</span></div>`;
  const b = betaAdj(vk, Dx);
  return `<div class="cy-kpis2">
    ${k('Sản lượng 3 tháng so cùng kỳ', r ? pct(r.g3) : '—', r ? `3 tháng tới ${mLabel(r.p)} · ${esc(S.opSrc || '')}` : 'chưa đủ dữ liệu',
      vk === 'all' ? (fin(med5) ? `Trung vị 5 năm: ${pct(med5)}` : '') : (all?.op ? `Toàn ngành ${mLabel(all.op.row.p)}: ${pct(all.op.row.g3)}` : ''))}
    ${k('LNST cổ đông mẹ quý so cùng kỳ', f ? esc(finShort(f).replace(/ so cùng kỳ/, '')) : '—', f ? `${qLabel(f.q)} · cùng mẫu ${esc(S.fin.coverage)} mã` : 'chưa có quý đã công bố',
      vk === 'all' ? (prevQ ? `Quý trước (${qLabel(prevQ.q)}): ${esc(finShort(prevQ))}` : '') : (allF ? `Toàn ngành ${qLabel(allF.q)}: ${esc(finShort(allF))}` : ''))}
    ${k('Biên lợi nhuận gộp', f && fin(f.gm) ? nf(f.gm * 100, 1) + '%' : '—', f ? `${qLabel(f.q)} · nhóm ${S.finTickers.length} mã` : '',
      f && fin(f.gm_prev) ? `Cùng kỳ (cùng mẫu): ${nf(f.gm_prev * 100, 1)}% · ${ppt((f.gm - f.gm_prev) * 100)}` : '')}
    ${k('Giá cổ phiếu 3 tháng', v3 ? esc(v3.ret) : '—', v3 ? `Rổ ${S.tickers.length} mã · ${dmy(S.px.r3.start)}–${dmy(S.px.r3.end)}` : 'chưa đủ dữ liệu', v3 ? `VN-Index cùng kỳ: ${esc(v3.bench)}` : '')}
    ${k('So VN-Index 3 tháng', v3 ? esc(v3.excess) : '—', t3 ? esc(t3.text) : '', `Sau điều chỉnh beta: ${b ? esc(b) : 'chưa có'}`, toneCls(t3?.tone))}
  </div>`;
}
function insight1(S) {
  const o = S.op, r = o?.row, f = S.fin?.row, v3 = C.relView(S.px.r3), t3 = C.pxVerdict(S.px.r3);
  if (!r) return '';
  const ph = S.noPhase ? 'chưa gán pha' : `pha ${o.phaseLabel.toLowerCase()}`;
  return `${esc(S.label)}: sản lượng 3 tháng tới ${mLabel(r.p)} ${pct(r.g3)} so cùng kỳ (${ph})${f ? `, LNST cổ đông mẹ ${qLabel(f.q)} ${esc(finShort(f))}` : ''}${v3 ? `; giá rổ 3 tháng ${esc(v3.ret)} (${esc(lc(t3.text))})` : ''}.`;
}
function nextLine(S) {
  const b = C.nextBits(S); if (!b.length) return '';
  return `<details class="cy-how-m cy-next-d"><summary>${st.asof ? 'Lúc đó chờ số nào tiếp?' : 'Kỳ tới xem số nào?'}</summary><ul class="cy-next-l">${b.map(t => `<li>${esc(t.charAt(0).toUpperCase() + t.slice(1))}</li>`).join('')}</ul></details>`;
}
function afterBlock() {
  const rows = [3, 6].map(n => { const r = C.fwd(P, st.view, st.asof, n), v = r && !r.pending ? C.relView(r) : null;
    if (!r) return `<tr><th scope="row">${n} tháng sau</th><td colspan="3" class="cy-na">không có giá tại ngày này</td></tr>`;
    if (r.pending) return `<tr><th scope="row">${n} tháng sau</th><td colspan="3" class="cy-na">chưa đủ thời gian (cần giá tới ${dmy(r.need)})</td></tr>`;
    return relTr(`${n} tháng sau`, v, r); }).join('');
  const now = C.summary(P, st.view, null), o = now.op;
  return `<div class="cy-later"><div class="cy-blk-h cy-blk-later">Kết quả nhìn lại sau này <small>không có ở ngày ${dmy(st.asof)}</small></div>
    <div class="cy-later-g"><div><p class="cy-later-t">Rổ ${V().tickers.length} cổ phiếu và VN-Index sau ngày ${dmy(st.asof)} (từ phiên cuối ≤ ngày chọn)</p><table class="cy-q-t"><thead><tr><th></th><th>Rổ</th><th>VN-Index</th><th>Chênh</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${o ? `<p class="cy-later-t">Số mới nhất hiện nay: sản lượng ${mLabel(o.row.p)} ${now.noPhase ? '' : `ở pha <b>${esc(o.phaseLabel)}</b> `}(${pct(o.row.g3)} so cùng kỳ, 3 tháng)${now.fin ? `; lợi nhuận ${qLabel(now.fin.row.q)}: ${esc(finShort(now.fin.row))}` : ''}.</p>` : ''}</div></div>`;
}
function s1(host) {
  const S = C.summary(P, st.view, st.asof);
  const ins = insight1(S);
  const known = `${ins ? `<p class="cy-insight">${ins}</p>` : ''}${kpis(S)}${nextLine(S)}${cycleCluster(S.D)}`;
  host.innerHTML = st.asof
    ? `<div class="cy-then"><div class="cy-blk-h">Thông tin đã biết lúc ${dmy(st.asof)} <small>chỉ số đã công bố tới ngày này</small></div>${known}</div>${afterBlock()}`
    : known;
  drawCluster(host.querySelector('.cy-cm-wrap'), S.D);
  return S;
}

/* ---------- 02. Động lực chu kỳ: sơ đồ chip ---------- */
// Mỗi chuỗi là một dòng chip nối mũi tên; chip có `to` thì bấm để cuộn tới chart ở mục 03/04.
const DRIVERS = {
  all: [[['Nhu cầu điện', 'pmax'], ['Sản xuất công nghiệp', 'iip']], [['Huy động theo nguồn', 'mix']], [['Sản lượng hệ thống', 'output']], [['Giá thị trường (FMP)', 'fmp']], [['Doanh thu, lợi nhuận nhóm DN', 'q-npat']]],
  hydro: [[['ENSO', 'oni'], ['Lượng mưa', null]], [['Nước về hồ & tích trữ', 'inflow']], [['Sản lượng thủy điện', 'output']], [['Doanh thu', 'q-rev']], [['Lợi nhuận', 'q-npat']]],
  coal: {rows: [
    [[['Nhu cầu điện', 'growth'], ['Huy động nguồn khác (thủy điện, khí)', 'compete']], [['Sản lượng than', 'output']]],
    [[['Giá than', 'coal_px'], ['Suất hao nhiệt', null], ['Cơ chế chuyển giá nhiên liệu', null]], [['Chi phí & biên gộp', 'q-gm']]]],
    end: [['Lợi nhuận', 'q-npat']]},
  gas: {rows: [
    [[['Nhu cầu điện', 'growth'], ['Nguồn cung khí', null], ['Cạnh tranh nguồn khác', 'mix'], ['Hợp đồng (Qc)', null]], [['Sản lượng khí', 'output']]],
    [[['Giá khí/LNG', 'jkm'], ['Cơ chế thanh toán', null]], [['Doanh thu, chi phí', 'q-rev']]]],
    end: [['Lợi nhuận', 'q-npat']]},
  re: {rows: [
    [[['Gió', 'wind'], ['Bức xạ (mặt trời)', 'solar'], ['Công suất vận hành', null]], [['Sản lượng khả dụng', 'growth']]],
    [[['Giải tỏa công suất', null], ['Giá', null], ['Hợp đồng PPA', null]], [['Sản lượng thương phẩm, doanh thu', 'q-rev']]]],
    end: [['Lợi nhuận', 'q-npat']]}
};
function s2(host) {
  const d = DRIVERS[st.view] || DRIVERS.all;
  const chip = ([t, to]) => to ? `<button type="button" class="cy-chip" data-to="${to}">${esc(t)}</button>` : `<span class="cy-chip cy-chip-na" title="Chưa có chuỗi số trên trang">${esc(t)}</span>`;
  const col = arr => `<div class="cy-dcol">${arr.map(chip).join('')}</div>`;
  const chain = cols => cols.map(col).join('<span class="cy-arrow" aria-hidden="true">→</span>');
  const body = Array.isArray(d) ? `<div class="cy-chain">${chain(d)}</div>`
    : `<div class="cy-chain2"><div class="cy-chains">${d.rows.map(r => `<div class="cy-chain">${chain(r)}</div>`).join('')}</div><span class="cy-arrow cy-arrow-j" aria-hidden="true">→</span>${col(d.end)}</div>`;
  host.innerHTML = `<div class="cy-drv" aria-label="Sơ đồ động lực chu kỳ ${esc(V().label)}">${body}</div>
    <p class="cy-drv-k"><span class="cy-chip cy-chip-sm">Chip đậm</span> bấm để tới chart tương ứng · <span class="cy-chip cy-chip-na cy-chip-sm">Chip nhạt</span> chưa có chuỗi số trên trang${st.view === 'coal' ? ' · giá than thế giới là giá tham chiếu, không phải chi phí than thực nhận; giá than tăng không đồng nghĩa biên giảm vì có cơ chế chuyển chi phí nhiên liệu vào giá bán' : ''}</p>`;
  host.querySelectorAll('[data-to]').forEach(b => b.addEventListener('click', () => {
    const c = root.querySelector('#cy-c-' + b.dataset.to); if (!c) return;
    const det = c.closest('details'); if (det && !det.open) det.open = true;
    c.scrollIntoView({behavior: 'smooth', block: 'center'}); c.classList.add('cy-flash'); setTimeout(() => c.classList.remove('cy-flash'), 1400);
  }));
  // Chip không có chart trong phân ngành đang xem (vd. chart nằm ở phân ngành khác) chuyển sang dạng nhạt.
  host.querySelectorAll('[data-to]').forEach(b => { if (!root.querySelector('#cy-c-' + b.dataset.to)) { b.replaceWith(el('span', 'cy-chip cy-chip-na', esc(b.textContent))); } });
}

/* ---------- 03. Chỉ báo dẫn dắt ---------- */
const SEASON_IDS = new Set(['output', 'pmax', 'fmp', 'wind', 'solar']);
const VLAB = {all: 'điện sản xuất toàn quốc', hydro: 'thủy điện', coal: 'nhiệt điện than', gas: 'tua-bin khí (gồm dầu DO)', re: 'gió + mặt trời'};
const SHARE_KEY = {hydro: ['hydro', 'Thủy điện', '#2938A8'], coal: ['coal', 'Nhiệt điện than', '#3d4653'], gas: ['gas', 'Tua-bin khí', '#c98a00'], re: ['re', 'Gió + mặt trời', '#2a9fa3']};
// Chuỗi tháng (đã biết tại D) cho chế độ thời gian và mùa vụ: Map p → giá trị.
function seriesOf(id, vk, Dx) {
  const m = new Map(), latestMode = C.isLatest(P, st.asof);
  const md = f => MD.forEach(r => { if (r.ok && (r.known <= Dx || latestMode && r.known <= LATEST) && fin(f(r))) m.set(r.p, f(r)); });
  if (id === 'output') C.opRows(P, vk, Dx).forEach(r => { if (fin(r.v)) m.set(r.p, r.v); });
  else if (id === 'pmax') md(r => r.pmax);
  else if (id === 'wind') md(r => r.avg.wind);
  else if (id === 'solar') md(r => r.avg.solar);
  else if (id === 'fmp') FMP.forEach(r => { if (r.known <= Dx || latestMode) m.set(r.p, r.v); });
  return m;
}
const unitOf = (id, vk) => id === 'output' ? (vk === 'all' ? 'tỷ kWh' : 'triệu kWh/ngày') : id === 'pmax' ? 'MW' : id === 'fmp' ? 'đ/kWh' : 'triệu kWh/ngày';
function seasonal(card, id, vk, name, color) {
  const host = card.querySelector('.cy-host');
  host.querySelectorAll('canvas').forEach(x => window.Chart?.getChart(x)?.destroy());
  const m = seriesOf(id, vk, D()), unit = unitOf(id, vk);
  const ps = [...m.keys()].sort(); if (!ps.length) { host.innerHTML = '<p class="cy-empty">Chưa đủ dữ liệu.</p>'; return; }
  const cy = +ps[ps.length - 1].slice(0, 4), years = [...new Set(ps.map(p => +p.slice(0, 4)))].filter(y => y < cy);
  const MM = Array.from({length: 12}, (_, i) => String(i + 1).padStart(2, '0'));
  const hist = MM.map(mm => years.map(y => m.get(y + '-' + mm)).filter(fin));
  const enough = hist.filter(a => a.length >= 3).length >= 6;
  const yr = y => MM.map(mm => m.has(y + '-' + mm) ? m.get(y + '-' + mm) : null);
  const ds = [];
  if (enough) {
    ds.push({label: 'Cao nhất các năm trước', data: hist.map(a => a.length >= 3 ? Math.max(...a) : null), borderWidth: 0, pointRadius: 0, backgroundColor: 'rgba(137,151,214,.22)', fill: false, spanGaps: false});
    ds.push({label: 'Thấp nhất các năm trước', data: hist.map(a => a.length >= 3 ? Math.min(...a) : null), borderWidth: 0, pointRadius: 0, backgroundColor: 'rgba(137,151,214,.22)', fill: '-1', spanGaps: false});
    ds.push({label: 'Trung vị các năm trước', data: hist.map(a => a.length >= 3 ? C.median(a) : null), borderColor: '#64748B', backgroundColor: '#64748B', borderDash: [5, 4], borderWidth: 1.6, pointRadius: 0, spanGaps: false});
  }
  if (years.length) ds.push({label: String(cy - 1), data: yr(cy - 1), borderColor: '#8997D6', backgroundColor: '#8997D6', borderWidth: 1.8, pointRadius: 2, spanGaps: false});
  ds.push({label: String(cy), data: yr(cy), borderColor: color, backgroundColor: color, borderWidth: 2.6, pointRadius: 3, spanGaps: false});
  const labels = MM.map(mm => 'T' + (+mm));
  const yrs = years.length ? `${years[0]}–${years[years.length - 1]}` : '';
  const key = `<div class="cy-legend cy-legend-i">${enough ? `<span class="cy-key"><i style="background:rgba(137,151,214,.35)"></i>Dải thấp nhất–cao nhất ${yrs}</span><span class="cy-key"><i class="dash" style="border-color:#64748B"></i>Trung vị ${yrs}</span>` : '<span class="cy-key cy-na">Chưa đủ 3 năm cùng tháng để vẽ dải và trung vị</span>'}${years.length ? `<span class="cy-key"><i style="background:#8997D6"></i>${cy - 1}</span>` : ''}<span class="cy-key"><i style="background:${color}"></i>${cy}</span></div>`;
  host.innerHTML = '';
  const box = el('div'); host.append(box);
  const d = unit === 'tỷ kWh' ? 1 : 0;
  const ch = mk(box, {type: 'line', data: {labels, datasets: ds}, aria: name + ' theo tháng các năm',
    options: baseOpts(labels, {unit, digits: d, tick: l => l, maxTicks: 12, cb: {title: it => `${labels[it[0]?.dataIndex]} · ${name}`, label: x => `${x.dataset.label}: ${nf(x.raw, d === 1 ? 2 : 0)} ${unit}`}})}, charts.ss, null);
  box.insertAdjacentHTML('afterbegin', key);
  return ch;
}
function idxCard(grid, def, defer) {
  const c = dcard(def.id, def.q, def.sub, def.src, def.note || '', def.how);
  grid.append(c);
  const draw = () => {
    if (def.season && st.season[def.id]) { seasonal(c, def.season.id, st.view, def.season.name, def.season.color || '#1D2678'); return; }
    const M = windowMonths();
    mountLine(c, M.map(mLabel), def.series(M), {unit: def.unit, digits: def.digits ?? 1, native: def.native || 'line', stackable: !!def.stack, zero: !!def.zero, aria: def.q});
  };
  if (def.season) {
    const ctl = el('div', 'cy-ctl', `<div class="cy-pills cy-seg" role="group" aria-label="Cách xem"><button type="button" data-k="t" aria-pressed="${!st.season[def.id]}">Theo thời gian</button><button type="button" data-k="s" aria-pressed="${!!st.season[def.id]}">So cùng tháng các năm</button></div>`);
    c.querySelector('.chart-sub:not(.cy-howto)').after(ctl);
    ctl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const on = b.dataset.k === 's'; if (on === !!st.season[def.id]) return; st.season[def.id] = on;
      ctl.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String((x.dataset.k === 's') === on)));
      const h = c.querySelector('.cy-host'); h.querySelectorAll('canvas').forEach(x => window.Chart?.getChart(x)?.destroy()); h.innerHTML = ''; draw(); });
  }
  const run = () => { try { draw(); } catch (e) { console.error('[power-cycle] ' + def.id, e); } };
  if (defer) c.$draw = run; else run();
  return c;
}
function indicatorDefs(vk) {
  const v = P.views[vk], Dx = D(), latestMode = C.isLatest(P, st.asof);
  const opBy = new Map(C.opRows(P, vk, Dx).map(r => [r.p, r]));
  const opG = (M, k) => M.map(p => fin(opBy.get(p)?.[k]) ? +(opBy.get(p)[k] * 100).toFixed(2) : null);
  const mdBy = M => M.map(p => { const r = MD.get(p); return r && r.ok && (r.known <= Dx || latestMode) ? r : null; });
  const evnSrc = 'EVN – bản tin vận hành hệ thống điện hằng ngày (NSMO)';
  const sh = SHARE_KEY[vk];
  const defs = {
    output: {id: 'output', q: vk === 'all' ? 'Điện sản xuất toàn quốc mỗi tháng đang tăng hay giảm?' : `Sản lượng ${VLAB[vk]} mỗi tháng đang cao hay thấp so với các năm trước?`,
      sub: `${esc(v.op.scope)} · ${esc(v.op.label)}, ${vk === 'all' ? 'tỷ kWh/tháng' : 'triệu kWh/ngày (bình quân tháng)'}`, src: v.op.source, unit: unitOf('output', vk), digits: vk === 'all' ? 1 : 0,
      how: 'đường là mức sản lượng từng tháng; chọn "So cùng tháng các năm" để so mỗi tháng với dải thấp nhất–cao nhất và trung vị cùng tháng các năm trước (loại trừ mùa vụ).',
      note: vk === 'all' ? esc(v.op.note) : '', season: {id: 'output', name: v.op.label, color: VCOL[vk]},
      series: M => [{name: v.op.label, color: VCOL[vk], values: M.map(p => fin(opBy.get(p)?.v) ? opBy.get(p).v : null)}]},
    growth: {id: 'growth', q: `Tăng trưởng ${VLAB[vk]} đang nhanh lên hay chậm lại?`,
      sub: `${esc(v.op.scope)} · % so cùng kỳ năm trước: tháng và 3 tháng (cơ sở phân pha)`, src: v.op.source + '; tự tính', unit: '%', digits: 1,
      how: 'đường đậm là tăng trưởng 3 tháng so cùng kỳ (dùng để phân pha), đường nhạt là từng tháng; trên 0 là cao hơn cùng kỳ.',
      note: v.no_phase ? esc(v.op.phase_note) : '',
      series: M => [{name: 'Tăng trưởng 3 tháng', color: VCOL[vk], values: opG(M, 'g3')}, {name: 'Tăng trưởng tháng', color: '#8997D6', values: opG(M, 'g1')}]},
    pmax: {id: 'pmax', q: 'Phụ tải đỉnh (Pmax) có tiếp tục lập mức mới?', sub: 'Toàn hệ thống · công suất lớn nhất trong tháng (MW), tháng có ≥90% số ngày có bản tin', src: evnSrc, unit: 'MW', digits: 0,
      how: 'mỗi điểm là công suất đỉnh cao nhất trong tháng; "So cùng tháng các năm" cho biết đỉnh tháng này cao hay thấp so với cùng tháng các năm trước.',
      note: 'Từ 04/06/2024 EVN ghi Pmax theo cơ sở thương phẩm; trước đó không ghi cơ sở.', season: {id: 'pmax', name: 'Pmax tháng', color: '#1D2678'},
      series: M => [{name: 'Pmax tháng', color: '#1D2678', values: mdBy(M).map(r => r && fin(r.pmax) ? r.pmax : null)}]},
    mix: vk === 'all'
      ? {id: 'mix', q: 'Hệ thống đang huy động nguồn nào nhiều hơn?', sub: 'Toàn hệ thống · tỷ trọng sản lượng theo nguồn (%), bình quân tháng', src: evnSrc + '; tự tính', unit: '%', digits: 1, native: 'stack', stack: true, zero: true,
        how: 'mỗi cột là cơ cấu sản lượng trong tháng; phần còn lại tới 100% là nhập khẩu và nguồn khác.', note: 'Mặt trời gồm mái nhà ước tính (thương phẩm từ 04/06/2024).',
        series: M => { const R = mdBy(M); return ['hydro', 'coal', 'gas', 're'].map(k => ({name: SHARE_KEY[k][1], color: SHARE_KEY[k][2], values: R.map(r => r && fin(r.share[k]) ? +r.share[k].toFixed(2) : null)})); }}
      : {id: 'mix', q: `${SHARE_KEY[vk][1]} chiếm bao nhiêu trong sản lượng toàn hệ thống?`, sub: `Toàn hệ thống · tỷ trọng ${sh[1].toLowerCase()} (% sản lượng), bình quân tháng`, src: evnSrc + '; tự tính', unit: '%', digits: 1,
        how: 'đường đi lên là nguồn này được huy động nhiều hơn so với các nguồn khác.',
        series: M => { const R = mdBy(M); return [{name: 'Tỷ trọng ' + sh[1].toLowerCase(), color: sh[2], values: R.map(r => r && fin(r.share[sh[0]]) ? +r.share[sh[0]].toFixed(2) : null)}]; }},
    fmp: {id: 'fmp', q: 'Giá thị trường điện (FMP) đang lên hay xuống?', sub: 'Giá thị trường toàn phần FMP bình quân tháng (đ/kWh)', src: 'PGV – tài liệu nhà đầu tư (bảng FMP trên trang)', unit: 'đ/kWh', digits: 0,
      how: 'FMP là giá thị trường; chỉ phần sản lượng ngoài hợp đồng (Qc) hưởng trực tiếp, không phải giá bán thực nhận của mọi nhà máy.',
      note: 'Ngày biết theo tài liệu nguồn: số đến 2024 từ PGV IR T12/2024, từ 2025 từ PGV IR T10/2026.', season: {id: 'fmp', name: 'FMP', color: '#2938A8'},
      series: M => { const m = seriesOf('fmp', vk, Dx); return [{name: 'FMP', color: '#2938A8', values: M.map(p => m.has(p) ? m.get(p) : null)}]; }},
    oni: {id: 'oni', q: 'ENSO đang nghiêng về El Niño (khô) hay La Niña (mưa nhiều)?', sub: 'Chỉ số ONI (°C, trung bình trượt 3 tháng, điểm đặt ở tháng cuối mùa)', src: 'NOAA CPC – Oceanic Niño Index', unit: '°C', digits: 2,
      how: 'trên +0,5 là El Niño (thường ít mưa, nước về hồ kém ở Việt Nam), dưới −0,5 là La Niña; tác động tới thủy điện thường trễ vài tháng.',
      series: M => { const m = new Map(ONI.filter(r => r.known <= Dx).map(r => [r.p, r.v])); return [{name: 'ONI', color: '#861C52', values: M.map(p => m.has(p) ? m.get(p) : null)}]; }},
    inflow: {id: 'inflow', q: 'Nước về hồ có cải thiện cùng chiều sản lượng thủy điện?', sub: `Nước về: ${esc(P.drivers.inflow.label)} · sản lượng thủy điện toàn hệ thống · % so cùng kỳ, 3 tháng`, src: `${P.drivers.inflow.source}; ${P.views.hydro.op.source}; tự tính`, unit: '%', digits: 1,
      how: 'hai đường cùng trên 0 hoặc cùng dưới 0 là nước về và sản lượng thủy điện đi cùng chiều; nước về chỉ là chuỗi đối chứng, không dùng để phân pha.',
      series: M => { const inf = new Map(P.drivers.inflow.rows.filter(r => r.known <= Dx).map(r => [r.p, r])), hy = new Map(C.opRows(P, 'hydro', Dx).map(r => [r.p, r]));
        return [{name: 'Nước về hồ', color: '#159A9C', values: M.map(p => fin(inf.get(p)?.g3) ? +(inf.get(p).g3 * 100).toFixed(2) : null)}, {name: 'Sản lượng thủy điện', color: '#2938A8', values: M.map(p => fin(hy.get(p)?.g3) ? +(hy.get(p).g3 * 100).toFixed(2) : null)}]; }},
    coal_px: {id: 'coal_px', q: 'Giá than tham chiếu thế giới đang lên hay xuống?', sub: 'Than Úc (Newcastle), bình quân tháng, USD/tấn', src: `${P.drivers.fuel.source}`, unit: 'USD/tấn', digits: 0,
      how: 'đây là giá tham chiếu thế giới, không phải chi phí than thực nhận của nhà máy (phần lớn than trong nước/TKV, giá theo hợp đồng).',
      note: 'Giá than tăng không đồng nghĩa biên lợi nhuận giảm: nhiệt điện than được chuyển chi phí nhiên liệu vào giá bán theo hợp đồng mua bán điện; xem biên gộp ở mục 04.',
      series: M => { const fu = new Map(P.drivers.fuel.rows.filter(r => endedBy(r.p, Dx)).map(r => [r.p, r])); return [{name: 'Than Úc (Newcastle)', color: '#3d4653', values: M.map(p => fin(fu.get(p)?.coal_au) ? fu.get(p).coal_au : null)}]; }},
    jkm: {id: 'jkm', q: 'Giá LNG giao ngay châu Á (JKM) đang lên hay xuống?', sub: 'LNG JKM, bình quân tháng các phiên, USD/MMBtu', src: SD.lng_jkm_history?.source_name || 'Yahoo Finance (không chính thức)', unit: 'USD/MMBtu', digits: 1,
      how: 'giá LNG nhập là chi phí đầu vào của nhà máy chạy LNG; điện khí trong nước chủ yếu dùng khí mỏ theo giá hợp đồng nên không đi theo JKM từng tháng.',
      series: M => { const m = new Map(JKM.filter(r => endedBy(r.p, Dx)).map(r => [r.p, r.v])); return [{name: 'LNG JKM', color: '#c98a00', values: M.map(p => m.has(p) ? +m.get(p).toFixed(2) : null)}]; }},
    lng_jp: {id: 'lng_jp', q: 'Giá LNG nhập khẩu theo hợp đồng (Nhật Bản) đi thế nào?', sub: 'LNG Nhật Bản (World Bank), bình quân tháng, USD/MMBtu', src: P.drivers.fuel.source, unit: 'USD/MMBtu', digits: 1,
      how: 'giá LNG theo hợp đồng dài hạn, thường trễ và ít biến động hơn JKM giao ngay.',
      series: M => { const fu = new Map(P.drivers.fuel.rows.filter(r => endedBy(r.p, Dx)).map(r => [r.p, r])); return [{name: 'LNG Nhật Bản', color: '#c98a00', values: M.map(p => fin(fu.get(p)?.lng_japan) ? fu.get(p).lng_japan : null)}]; }},
    wind: {id: 'wind', q: 'Sản lượng điện gió mỗi tháng đang cao hay thấp?', sub: 'Toàn hệ thống · điện gió, triệu kWh/ngày (bình quân tháng)', src: evnSrc, unit: 'triệu kWh/ngày', digits: 1,
      how: 'gió theo mùa rõ (cao vào mùa khô cuối năm – đầu năm); xem "So cùng tháng các năm" để loại mùa vụ.', season: {id: 'wind', name: 'Điện gió', color: '#2a9fa3'},
      series: M => [{name: 'Điện gió', color: '#2a9fa3', values: mdBy(M).map(r => r && fin(r.avg.wind) ? +r.avg.wind.toFixed(2) : null)}]},
    solar: {id: 'solar', q: 'Sản lượng điện mặt trời mỗi tháng đang cao hay thấp?', sub: 'Toàn hệ thống · điện mặt trời gồm mái nhà ước tính, triệu kWh/ngày (bình quân tháng)', src: evnSrc, unit: 'triệu kWh/ngày', digits: 1,
      how: 'mặt trời cao vào mùa khô (tháng 3–5); "So cùng tháng các năm" so với cùng tháng các năm trước.', season: {id: 'solar', name: 'Điện mặt trời', color: '#D08700'},
      note: 'Đến 03/06/2024 EVN ghi một số chung (gồm ước tính mái nhà); từ 04/06/2024 là trang trại + mái nhà ước tính thương phẩm.',
      series: M => [{name: 'Điện mặt trời', color: '#D08700', values: mdBy(M).map(r => r && fin(r.avg.solar) ? +r.avg.solar.toFixed(2) : null)}]},
    compete: {id: 'compete', q: 'Than được huy động nhiều hơn khi thủy điện yếu?', sub: 'Toàn hệ thống – theo nguồn phát · tăng trưởng 3 tháng so cùng kỳ (%)', src: `${P.views.coal.op.source}; tự tính`, unit: '%', digits: 1,
      how: 'than trên 0 khi thủy điện dưới 0 là than được huy động bù cho thủy điện.',
      series: M => { const hy = new Map(C.opRows(P, 'hydro', Dx).map(r => [r.p, r])), co = new Map(C.opRows(P, 'coal', Dx).map(r => [r.p, r]));
        return [{name: 'Nhiệt điện than', color: '#3d4653', values: M.map(p => fin(co.get(p)?.g3) ? +(co.get(p).g3 * 100).toFixed(2) : null)}, {name: 'Thủy điện', color: '#2938A8', values: M.map(p => fin(hy.get(p)?.g3) ? +(hy.get(p).g3 * 100).toFixed(2) : null)}]; }},
    iip: {id: 'iip', q: 'Sản lượng điện có đi cùng sản xuất công nghiệp?', sub: 'Điện sản xuất và IIP công nghiệp chế biến, chế tạo, % so cùng tháng năm trước', src: `${P.views.all.op.source}; ${P.drivers.iip_mfg.source}`, unit: '%', digits: 1,
      how: 'hai đường cùng đi lên/xuống là nhu cầu điện đi cùng sản xuất công nghiệp; chỉ mô tả đi cùng nhau, không phải quan hệ nhân quả.',
      series: M => { const iip = new Map(P.drivers.iip_mfg.rows.filter(r => endedBy(r.p, Dx)).map(r => [r.p, r.v])), al = new Map(C.opRows(P, 'all', Dx).map(r => [r.p, r]));
        return [{name: 'Điện sản xuất', color: '#1D2678', values: M.map(p => fin(al.get(p)?.g1) ? +(al.get(p).g1 * 100).toFixed(2) : null)}, {name: 'IIP chế biến, chế tạo', color: '#D08700', values: M.map(p => fin(iip.get(p)) ? iip.get(p) : null)}]; }}
  };
  const SETS = {
    all: [['output', 'growth', 'pmax', 'mix', 'fmp'], ['iip']],
    hydro: [['oni', 'inflow', 'output', 'growth', 'mix', 'fmp'], []],
    coal: [['output', 'growth', 'mix', 'coal_px'], ['compete', 'fmp']],
    gas: [['output', 'growth', 'mix', 'jkm'], ['lng_jp', 'fmp']],
    re: [['wind', 'solar', 'mix', 'growth'], ['output']]
  };
  const [a, b] = SETS[vk] || SETS.all;
  return {main: a.map(k => defs[k]), more: b.map(k => defs[k])};
}
function insight3(vk) {
  // Một câu: tháng mới nhất của chuỗi sản lượng so trung vị cùng tháng các năm trước (≥3 năm).
  const m = seriesOf('output', vk, D()), ps = [...m.keys()].sort(), p = ps[ps.length - 1]; if (!p) return '';
  const prev = [1, 2, 3].map(k => (+p.slice(0, 4) - k) + p.slice(4)).filter(x => m.has(x)).map(x => m.get(x));
  if (prev.length < 3) return '';
  const med = C.median(prev), g = (m.get(p) / med - 1) * 100, v = P.views[vk];
  return `${mLabel(p)}: ${v.op.label.charAt(0).toLowerCase() + v.op.label.slice(1)} ${nf(m.get(p), vk === 'all' ? 1 : 0)} ${unitOf('output', vk)}, ${g >= 0 ? 'cao' : 'thấp'} hơn trung vị cùng tháng ${prev.length} năm trước ${nf(Math.abs(g), 1)}%.`;
}
function s3(host) {
  host.querySelectorAll('canvas').forEach(c => window.Chart?.getChart(c)?.destroy());
  host.innerHTML = '';
  const {main, more} = indicatorDefs(st.view), ins = insight3(st.view);
  if (ins) host.append(el('p', 'cy-insight', esc(ins)));
  const grid = el('div', 'cy-grid2'); host.append(grid);
  main.forEach(d => idxCard(grid, d));
  if (more.length) {
    const det = el('details', 'cy-more-ind', `<summary>Thêm chỉ báo (${more.length})</summary>`); host.append(det);
    const g2 = el('div', 'cy-grid2'); det.append(g2);
    const cards = more.map(d => idxCard(g2, d, true));  // thẻ có sẵn để chip mục 02 cuộn tới; chart dựng khi mở
    let done = false; det.addEventListener('toggle', () => { if (det.open && !done) { done = true; cards.forEach(c => c.$draw()); setTimeout(() => window.dispatchEvent(new Event('resize')), 30); } });
  }
  host.append(el('p', 'cy-foot', 'Chuỗi không có ngày công bố riêng (ONI, giá nhiên liệu, IIP) chỉ lấy các tháng đã kết thúc trước thời điểm đang chọn; bản tin EVN lấy theo ngày bản tin; FMP theo ngày tài liệu nguồn.'));
}

/* ---------- 04. Chu kỳ lợi nhuận ---------- */
// Tăng trưởng LNST % chỉ vẽ khi nền dương, không đổi dấu và |tăng trưởng| ≤ 500%; còn lại ghi chênh lệch tỷ đồng.
const npatPct = r => r && fin(r.npat_yoy) && r.npat_base > 0 && !r.sign_flip && Math.abs(r.npat_yoy) <= 5 ? r.npat_yoy * 100 : null;
// Quy tắc "diện rộng" / "do vài mã chi phối" (công bố ở Cách đọc và mục 07).
const BREADTH_SHARE = 0.6;
function breadth(r) {
  const ks = Object.keys(r.contrib || {}); if (!ks.length) return null;
  const tot = ks.reduce((s, t) => s + r.contrib[t], 0), dir = Math.sign(tot);
  const up = ks.filter(t => r.contrib[t] > 0).length, same = ks.filter(t => Math.sign(r.contrib[t]) === dir && dir !== 0).length;
  const top = r.top, exChg = tot - (r.contrib[top] || 0);
  const pctOk = fin(r.npat_yoy) && fin(r.npat_yoy_ex_top) && r.npat_base > 0 && !r.sign_flip && Math.abs(r.npat_yoy) <= 5 && Math.abs(r.npat_yoy_ex_top) <= 5;
  const a = pctOk ? r.npat_yoy : tot, b = pctOk ? r.npat_yoy_ex_top : exChg;
  const dominated = dir !== 0 && (Math.sign(b) !== Math.sign(a) || Math.abs(b) < Math.abs(a) / 2);
  const label = dominated ? 'Do vài mã chi phối' : same / ks.length >= BREADTH_SHARE ? 'Diện rộng' : 'Phân hóa';
  // Trung vị tăng trưởng từng mã (nền dương), từ BCTC trên trang (POWER_FIN).
  const F = window.POWER_FIN, i = F?.periods?.indexOf(r.q), i0 = F?.periods?.indexOf(C.qAdd(r.q, -4));
  const gs = F && i >= 0 && i0 >= 0 ? ks.map(t => { const a1 = F.data?.[t]?.npat_parent?.[i], b1 = F.data?.[t]?.npat_parent?.[i0]; return fin(a1) && fin(b1) && b1 > 0 ? a1 / b1 - 1 : null; }).filter(fin) : [];
  return {n: ks.length, tot, up, same, top, exChg, pctOk, label, medTicker: gs.length ? C.median(gs) : null, nMed: gs.length};
}
function contribCard(box) {
  if (!box) return null;
  box.querySelectorAll('canvas').forEach(c => window.Chart?.getChart(c)?.destroy());
  box.innerHTML = '';
  const fr = C.finRows(P, st.view, st.asof), withC = fr.filter(r => r.contrib && Object.keys(r.contrib).length);
  if (!withC.length) return null;
  const r = withC.find(x => x.q === st.q) || withC[withC.length - 1], ks = Object.keys(r.contrib), B = breadth(r);
  const grp = npatPct(r) != null ? pct(r.npat_yoy) : `${sg(r.npat_chg, 1)} tỷ đồng`;
  const ex = B.pctOk ? pct(r.npat_yoy_ex_top) : `${sg(B.exChg, 1)} tỷ đồng`;
  const stats = `<div class="cy-cstats">
    <div><small>Tổng thay đổi LNST mẹ</small><b>${sg(r.npat_chg, 1)} tỷ đồng</b><span>Nhóm ${esc(grp)} so cùng kỳ</span></div>
    <div><small>Mã có LNST tăng</small><b>${B.up}/${B.n} mã</b><span>${nf(B.up / B.n * 100, 0)}% số mã cùng mẫu</span></div>
    <div><small>Loại mã đóng góp lớn nhất (${esc(B.top)})</small><b>${esc(ex)}</b><span>${esc(B.top)} đóng góp ${sg(r.contrib[B.top], 1)} tỷ đồng</span></div>
    <div><small>Trung vị tăng trưởng từng mã</small><b>${fin(B.medTicker) ? pct(B.medTicker) : '—'}</b><span>${B.nMed ? `${B.nMed} mã có nền dương` : 'chưa đủ dữ liệu'}</span></div>
    <div class="cy-breadth cy-br-${B.label === 'Diện rộng' ? 'wide' : B.label === 'Phân hóa' ? 'mix' : 'few'}"><small>Kết luận theo quy tắc</small><b>${B.label}</b><span>${B.same}/${B.n} mã cùng chiều nhóm</span></div></div>`;
  const c = dcard('cy-d-contrib', 'Lợi nhuận thay đổi nhờ cả nhóm hay chỉ vài mã?', `Nhóm DN niêm yết trong mẫu · đóng góp từng mã vào thay đổi LNST cổ đông mẹ so cùng kỳ (tỷ đồng), cùng mẫu ${ks.length} mã`, `${finSrc()}; tự tính`, '',
    `mỗi cột là phần một mã làm LNST cổ đông mẹ của cả nhóm tăng (xanh ngọc) hoặc giảm (tím) so cùng kỳ. Quy tắc: <b>Do vài mã chi phối</b> khi bỏ mã đóng góp lớn nhất mà tăng trưởng nhóm đổi dấu hoặc còn chưa tới một nửa; nếu không, <b>Diện rộng</b> khi ≥${BREADTH_SHARE * 100}% số mã cùng chiều nhóm, còn lại là <b>Phân hóa</b>.`);
  c.id = 'cy-c-q-contrib'; box.append(c);
  const sel = el('label', 'cy-sel cy-qsel', `Quý <select>${withC.map(x => `<option value="${x.q}"${x.q === r.q ? ' selected' : ''}>${qLabel(x.q)}</option>`).join('')}</select>`);
  c.querySelector('.chart-sub:not(.cy-howto)').after(sel);
  sel.after(el('div', '', stats));
  sel.querySelector('select').addEventListener('change', e => { st.q = e.target.value; contribCard(box); });
  mountLine(c, ks, [{name: 'Đóng góp tăng', color: COL.up, values: ks.map(t => r.contrib[t] >= 0 ? r.contrib[t] : null)}, {name: 'Đóng góp giảm', color: COL.neg, values: ks.map(t => r.contrib[t] < 0 ? r.contrib[t] : null)}],
    {unit: 'tỷ đồng', digits: 1, native: 'stack', stackable: true, zero: true, time: false, aria: 'Đóng góp vào thay đổi LNST'});
  return {r, B};
}
function s4(host) {
  host.querySelectorAll('canvas').forEach(c => window.Chart?.getChart(c)?.destroy());
  kill(charts.biz);
  host.innerHTML = '';
  const v = V(), Dx = D(), M = windowMonths(), inWin = q => C.qEndMonth(q) >= M[0] && C.qEndMonth(q) <= M[M.length - 1];
  const Q = C.finRows(P, st.view, st.asof).filter(r => inWin(r.q));
  const opBy = new Map(C.opRows(P, st.view, Dx).map(r => [r.p, r]));
  const lab = Q.map(r => qLabel(r.q));
  const ins = el('p', 'cy-insight'); host.append(ins);
  const multi = (v.fin_tickers || []).filter(t => (window.POWER_FIN?.companies || []).find(c => c.ticker === t)?.mixed);
  const sub = `Nhóm DN niêm yết trong mẫu (${v.fin_tickers.length} mã: ${esc(v.fin_tickers.join(', '))}) · BCTC hợp nhất quý, so cùng kỳ trên cùng mẫu hai kỳ`;
  const grid = el('div', 'cy-grid2 cy-grid-q'); host.append(grid);
  if (!Q.length) { grid.innerHTML = '<p class="cy-empty">Chưa có quý BCTC đã công bố trong khoảng đang chọn.</p>'; return; }
  const q1 = dcard('q-op', `Sản lượng ${VLAB[st.view]} theo quý tăng hay giảm so cùng kỳ?`, `${esc(v.op.scope)} · tổng 3 tháng của quý so cùng kỳ năm trước (%)`, `${v.op.source}; tự tính`, v.no_phase ? esc(v.op.phase_note) : '',
    'cột trên 0 là sản lượng quý cao hơn cùng quý năm trước; đặt cạnh doanh thu và lợi nhuận cùng quý ở ba chart bên.'); grid.append(q1);
  mountLine(q1, lab, [{name: 'Sản lượng quý', color: VCOL[st.view], values: Q.map(r => { const o = opBy.get(C.qEndMonth(r.q)); return fin(o?.g3) ? +(o.g3 * 100).toFixed(2) : null; })}], {unit: '%', native: 'bar', zero: true, aria: 'Tăng trưởng sản lượng quý'});
  const q2 = dcard('q-rev', 'Doanh thu nhóm doanh nghiệp tăng hay giảm so cùng kỳ?', sub, `${finSrc()}; tự tính`, '',
    'cột là tăng trưởng doanh thu thuần quý so cùng kỳ (cùng mẫu hai kỳ). Doanh thu nhóm và sản lượng hệ thống khác phạm vi nên không suy ra giá bán từ hai chuỗi này.'); grid.append(q2);
  mountLine(q2, lab, [{name: 'Doanh thu so cùng kỳ', color: COL.rev, values: Q.map(r => fin(r.rev_yoy) ? +(r.rev_yoy * 100).toFixed(2) : null)}], {unit: '%', native: 'bar', zero: true, aria: 'Tăng trưởng doanh thu quý'});
  const q3 = dcard('q-gm', 'Biên lợi nhuận gộp đang mở rộng hay thu hẹp?', sub.replace(', so cùng kỳ trên cùng mẫu hai kỳ', ''), `${finSrc()}; tự tính`, '',
    'đường đậm là biên gộp quý, đường nhạt là biên gộp cùng quý năm trước (cùng mẫu); đường đậm nằm trên là biên đang tốt hơn cùng kỳ.'); grid.append(q3);
  mountLine(q3, lab, [{name: 'Biên gộp', color: COL.rev, values: Q.map(r => fin(r.gm) ? +(r.gm * 100).toFixed(2) : null)}, {name: 'Cùng kỳ năm trước', color: '#8997D6', values: Q.map(r => fin(r.gm_prev) ? +(r.gm_prev * 100).toFixed(2) : null)}], {unit: '%', aria: 'Biên lợi nhuận gộp'});
  const q4 = dcard('q-npat', 'LNST cổ đông mẹ quý này so với cùng quý năm trước?', sub, `${finSrc()}; tự tính`, '',
    'cột đậm là LNST cổ đông mẹ quý này, cột nhạt là cùng quý năm trước, trên cùng mẫu doanh nghiệp có số ở cả hai kỳ.'); grid.append(q4);
  mountLine(q4, lab, [{name: 'Quý này', color: COL.npat, values: Q.map(r => fin(r.npat_base) && fin(r.npat_chg) ? +(r.npat_base + r.npat_chg).toFixed(1) : null)}, {name: 'Cùng kỳ năm trước', color: '#8997D6', values: Q.map(r => fin(r.npat_base) ? r.npat_base : null)}], {unit: 'tỷ đồng', digits: 0, native: 'bar', zero: true, aria: 'LNST cổ đông mẹ quý'});
  const notes = multi.map(t => `${t}: ${(window.POWER_FIN.companies.find(c => c.ticker === t)?.note || '').replace(/\s*~/g, ' ~')}`);
  if (multi.length && st.view !== 'all') grid.after(el('p', 'cy-foot', `Giới hạn: doanh nghiệp nhiều công nghệ (${esc(notes.join('; '))}); lợi nhuận hợp nhất chỉ đại diện gần đúng cho ${esc(v.label.toLowerCase())}.${v.fin_excluded.length ? ` Cộng gộp bỏ công ty con khi công ty mẹ cùng mẫu: ${esc(v.fin_excluded.map(x => x.parent + ' ⊃ ' + x.ticker).join(', '))}.` : ''}`));
  const cb = el('div', 'cy-contrib'); host.append(cb);
  let out = null; try { out = contribCard(cb); } catch (e) { console.error('[power-cycle] contrib', e); }
  if (out) {
    const {r, B} = out, grp = npatPct(r) != null ? pct(r.npat_yoy) : `${sg(r.npat_chg, 1)} tỷ đồng`;
    ins.textContent = `${qLabel(r.q)}: LNST cổ đông mẹ nhóm ${grp} so cùng kỳ; bỏ ${B.top} còn ${B.pctOk ? pct(r.npat_yoy_ex_top) : sg(B.exChg, 1) + ' tỷ đồng'}, ${B.up}/${B.n} mã tăng → ${B.label.toLowerCase()}.`;
  } else ins.remove();
  // Chart tổng hợp cũ (tháng + quý + nền pha + mốc A/B): giữ trong mục thu gọn, chỉ dựng khi mở.
  const det = el('details', 'cy-more-ind cy-old', '<summary>Chart tổng hợp (cũ): sản lượng tháng, doanh thu, LNST quý trên nền pha và mốc A/B</summary><div data-h="old"></div>'); host.append(det);
  det.addEventListener('toggle', () => { if (det.open) { try { legacyBiz(det.querySelector('[data-h="old"]')); } catch (e) { console.error('[power-cycle] old', e); } } else kill(charts.biz); });
}
// Trục tháng của chart tổng hợp cũ.
function monthAxis() {
  const ops = C.opRows(P, st.view, st.asof), fr = C.finRows(P, st.view, st.asof);
  const ends = [ops.length ? ops[ops.length - 1].p : null, fr.length ? C.qEndMonth(fr[fr.length - 1].q) : null].filter(Boolean).sort();
  const firsts = [ops.length ? ops[0].p : null, fr.length ? C.qEndMonth(fr[0].q) : null].filter(Boolean).sort();
  if (!ends.length) return {months: [], ops, fr};
  const end = ends[ends.length - 1], n = RANGES.find(r => r[0] === st.range)[2];
  let start = firsts[0]; if (n) { const s = C.mAdd(end, -(n - 1)); if (s > start) start = s; }
  const months = []; for (let p = start; p <= end; p = C.mAdd(p, 1)) months.push(p);
  return {months, ops, fr};
}
function bizMarks(idx) {
  const Dx = D(), out = [];
  evs().forEach((e, k) => {
    if (!e.signal_known || e.signal_known > Dx) return;
    const color = e.type === 'upturn' ? COL.up : COL.down, sel = k === curEvent();
    if (idx.has(e.signal_period)) out.push({i: idx.get(e.signal_period), kind: 'A', color, sel, k});
    if (e.B?.date && e.B.date <= Dx && e.B.q && idx.has(C.qEndMonth(e.B.q))) out.push({i: idx.get(C.qEndMonth(e.B.q)), kind: 'B', color, sel, k});
  });
  return out;
}
function legacyBiz(host) {
  kill(charts.biz);
  const v = V(), {months, ops, fr} = monthAxis();
  const idx = new Map(months.map((p, i) => [p, i]));
  const opBy = new Map(ops.map(r => [r.p, r])), fq = new Map(fr.map(r => [C.qEndMonth(r.q), r]));
  const yoy = st.mode === 'yoy', gmMode = st.rev === 'gm';
  const unitOp = v.op.unit.replace(' (bình quân tháng)', '');
  host.innerHTML = `<div class="card cy-card cy-wide" data-block-id="cy-business" data-update-kind="public" data-cadence="monthly">
    <div class="chart-title">Vận hành, doanh thu và LNST cổ đông mẹ trên cùng trục thời gian</div>
    <div class="chart-sub cy-howto"><b>Cách đọc:</b> ${yoy ? 'đường trên là tăng trưởng sản lượng 3 tháng (liền) và 1 tháng (đứt) so cùng kỳ; hai chart dưới là tăng trưởng doanh thu/LNST quý so cùng kỳ' : 'đường là sản lượng tháng; cột là doanh thu/lợi nhuận quý'}; nền màu là pha sản lượng; mốc A là ngày tín hiệu sản lượng được biết, B là ngày BCTC xác nhận lợi nhuận.</div>
    <div class="chart-sub">Vận hành: ${esc(v.op.scope)} · ${esc(v.op.label)}, ${esc(v.op.freq.toLowerCase())} · Doanh thu, LNST: Nhóm DN điện niêm yết trong mẫu (${v.fin_tickers.length} mã: ${esc(v.fin_tickers.join(', '))}), theo quý, điểm quý đặt ở tháng cuối quý</div>
    <div class="cy-ctl">
      <div class="cy-pills cy-seg" data-ctl="mode" role="group" aria-label="Cách xem"><button type="button" data-k="level" aria-pressed="${!yoy}">Mức tuyệt đối</button><button type="button" data-k="yoy" aria-pressed="${yoy}">Tăng trưởng so cùng kỳ</button></div>
      <div class="cy-pills cy-seg" data-ctl="rev" role="group" aria-label="Chỉ tiêu doanh thu"><button type="button" data-k="rev" aria-pressed="${!gmMode}">Doanh thu</button><button type="button" data-k="gm" aria-pressed="${gmMode}">Biên gộp</button></div>
    </div>
    <div class="cy-legend">${legendBands(v)}</div>
    <div class="cy-stack">
      <div class="cy-ch"><div class="cy-ch-t">${esc(v.op.label)} <small>(${yoy ? '%, so cùng kỳ' : esc(unitOp)})</small>${yoy ? `<span class="cy-key"><i style="background:${COL.op}"></i>3 tháng</span><span class="cy-key"><i class="dash" style="border-color:${COL.op1}"></i>1 tháng</span>` : ''}</div><div class="cy-host" data-h="op"></div></div>
      <div class="cy-ch"><div class="cy-ch-t">${gmMode ? 'Biên lợi nhuận gộp nhóm' : 'Doanh thu thuần nhóm'} <small>(${gmMode ? (yoy ? 'đ.p., so cùng kỳ' : '%') : (yoy ? '%, so cùng kỳ, cùng mẫu' : 'tỷ đồng')})</small></div><div class="cy-host" data-h="rev"></div></div>
      <div class="cy-ch"><div class="cy-ch-t">LNST cổ đông công ty mẹ nhóm <small>(${yoy ? '%, so cùng kỳ, cùng mẫu' : 'tỷ đồng'})</small></div><div class="cy-host" data-h="npat"></div></div>
    </div>
    <div class="cy-readout" aria-live="polite"></div>
    <div class="pw-src">Nguồn: ${esc(v.op.source)}; ${esc(finSrc())}; tự tính</div>
    <div class="pw-src-note">${esc(v.op.note)}</div>
  </div>`;
  wireLegend(host);
  host.querySelector('[data-ctl="mode"]').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.k !== st.mode) { st.mode = b.dataset.k; legacyBiz(host); } });
  host.querySelector('[data-ctl="rev"]').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.k !== st.rev) { st.rev = b.dataset.k; legacyBiz(host); } });
  if (!months.length) { host.querySelector('.cy-stack').innerHTML = '<p class="cy-empty">Chưa có số đã công bố tại thời điểm này.</p>'; return; }
  const bands = months.map(p => BAND[opBy.get(p)?.phase] || null);
  const qv = f => months.map(p => { const r = fq.get(p); return r ? f(r) : null; });
  const group = {charts: [], idx: null, onMove: i => readout(host.querySelector('.cy-readout'), i == null ? null : months[i], opBy, fq)};
  const finFoot = it => { const r = fq.get(months[it[0]?.dataIndex]); if (!r) return ''; const f = [`Mẫu ${r.n}/${r.n_total} mã có số; tăng trưởng cùng mẫu ${(r.sample || []).length} mã`, r.known ? `Đủ ≥70% số mã: ${dmy(r.known)}` : (r.known_note || 'Chưa có ngày công bố')]; if (r.sign_flip) f.push(`Đổi dấu lãi/lỗ: ${sg(r.npat_chg, 1)} tỷ đồng so cùng kỳ`); return f; };
  const qTitle = it => { const p = months[it[0]?.dataIndex]; const r = fq.get(p); return r ? qLabel(r.q) : tick(p); };
  const opDs = yoy
    ? [{type: 'line', label: 'Tăng trưởng 3 tháng so cùng kỳ', data: months.map(p => fin(opBy.get(p)?.g3) ? opBy.get(p).g3 * 100 : null), borderColor: COL.op, backgroundColor: COL.op, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, spanGaps: false, tension: 0},
       {type: 'line', label: 'Tăng trưởng 1 tháng so cùng kỳ', data: months.map(p => fin(opBy.get(p)?.g1) ? opBy.get(p).g1 * 100 : null), borderColor: COL.op1, backgroundColor: COL.op1, borderWidth: 1.5, borderDash: [4, 3], pointRadius: 0, pointHoverRadius: 3, spanGaps: false, tension: 0}]
    : [{type: 'line', label: v.op.label, data: months.map(p => fin(opBy.get(p)?.v) ? opBy.get(p).v : null), borderColor: COL.op, backgroundColor: COL.op, borderWidth: 2, tension: 0, spanGaps: false,
        pointRadius: months.map(p => opBy.get(p)?.flag ? 3 : 0), pointStyle: 'rectRot', pointHoverRadius: 4}];
  const opCb = {title: it => mLabel(months[it[0]?.dataIndex]), label: x => `${x.dataset.label}: ${yoy ? sg(x.raw, 1) + '%' : nf(x.raw, 1) + ' ' + unitOp}`,
    footer: it => { const r = opBy.get(months[it[0]?.dataIndex]); if (!r) return ''; return [`Pha: ${v.no_phase ? 'chưa gán' : C.PHASE[r.phase] || '—'}${r.signal ? ' · tháng đủ tín hiệu' : ''}`, r.src === 'report' ? 'Nguồn tăng trưởng: báo cáo tháng EVN' : (r.src === 'daily' ? 'Nguồn tăng trưởng: bản tin ngày EVN' : ''), fin(r.cov3) && r.src === 'daily' ? `Độ phủ bản tin 3 tháng: ${nf(r.cov3 * 100, 0)}%` : '', r.flag ? 'Lưu ý: ' + r.flag : '', r.known ? `Ngày biết: ${dmy(r.known)}` : ''].filter(Boolean); }};
  const marks = bizMarks(idx);
  const mkBiz = (h, ds, o, extra = {}) => { const ch = mk(host.querySelector(`[data-h="${h}"]`), {type: 'bar', data: {labels: months, datasets: ds}, options: baseOpts(months, o), aria: o.aria}, charts.biz, {bands, marks, markLabels: h === 'op', group, ...extra}); group.charts.push(ch); return ch; };
  mkBiz('op', opDs, {unit: yoy ? '%' : unitOp, digits: 0, cb: opCb, top: 20, aria: v.op.label});
  const qLine = (label, data, color) => ({type: 'line', label, data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 3, pointHoverRadius: 5, spanGaps: 3, tension: 0});
  const qBar = (label, data, color) => ({type: 'bar', label, data, backgroundColor: color, borderRadius: 3, categoryPercentage: 1, barPercentage: 2.4, maxBarThickness: 22});
  const revDs = gmMode
    ? [qLine(yoy ? 'Thay đổi biên gộp so cùng kỳ' : 'Biên gộp', qv(r => yoy ? (fin(r.gm) && fin(r.gm_prev) ? (r.gm - r.gm_prev) * 100 : null) : (fin(r.gm) ? r.gm * 100 : null)), COL.rev)]
    : [yoy ? qLine('Doanh thu so cùng kỳ (cùng mẫu)', qv(r => fin(r.rev_yoy) ? r.rev_yoy * 100 : null), COL.rev) : qBar('Doanh thu thuần', qv(r => r.revenue), COL.rev)];
  const revUnit = gmMode ? (yoy ? 'đ.p.' : '%') : (yoy ? '%' : 'tỷ đồng');
  mkBiz('rev', revDs, {unit: revUnit, digits: 0, zero: !yoy && !gmMode, mode: 'nearest', aria: 'Doanh thu nhóm', cb: {title: qTitle, label: x => `${x.dataset.label}: ${revUnit === 'tỷ đồng' ? nf(x.raw, 0) + ' tỷ đồng' : revUnit === 'đ.p.' ? sg(x.raw, 1) + ' đ.p.' : (yoy ? sg(x.raw, 1) : nf(x.raw, 1)) + '%'}`, footer: finFoot}});
  const np = qv(r => yoy ? npatPct(r) : r.npat);
  const notes = yoy ? months.map((p, i) => { const r = fq.get(p); return r && fin(r.npat_yoy) && npatPct(r) == null ? {i, text: r.sign_flip ? 'đổi dấu' : 'nền nhỏ'} : null; }).filter(Boolean) : [];
  const npDs = [yoy ? qLine('LNST cổ đông mẹ so cùng kỳ (cùng mẫu)', np, COL.npat) : qBar('LNST cổ đông mẹ', np, np.map(x => fin(x) && x < 0 ? COL.neg : COL.npat))];
  mkBiz('npat', npDs, {unit: yoy ? '%' : 'tỷ đồng', digits: 0, zero: !yoy, mode: 'nearest', aria: 'LNST cổ đông mẹ nhóm', cb: {title: qTitle, label: x => `${x.dataset.label}: ${yoy ? sg(x.raw, 1) + '%' : nf(x.raw, 0) + ' tỷ đồng'}`,
    footer: it => { const r = fq.get(months[it[0]?.dataIndex]); const f = finFoot(it) || []; if (r && yoy && npatPct(r) == null && fin(r.npat_chg)) f.unshift(`Không tính %: ${sg(r.npat_chg, 1)} tỷ đồng so cùng kỳ (nền ${nf(r.npat_base, 1)} tỷ đồng)`); return f; }}}, {notes});
  readout(host.querySelector('.cy-readout'), null, opBy, fq);
}
// Nghĩa từng pha khớp classify() trong scripts/cycle_engine.py: g = tăng trưởng 3 tháng so cùng kỳ, d = g tháng này − g tháng trước;
// g ≥ 0 & d > 0 Mở rộng, g ≥ 0 & d ≤ 0 Giảm tốc, g < 0 & d > 0 Phục hồi, g < 0 & d ≤ 0 Suy giảm; |g| < 1% và |d| < 1 đ.p. Chưa rõ pha.
const PHASE_MEAN = {
  recovery: 'sản lượng 3 tháng vẫn thấp hơn cùng kỳ năm trước nhưng mức giảm đang thu hẹp so với tháng trước.',
  expansion: 'sản lượng 3 tháng cao hơn (hoặc bằng) cùng kỳ năm trước và tốc độ tăng đang nhanh lên.',
  slowdown: 'sản lượng 3 tháng vẫn cao hơn (hoặc bằng) cùng kỳ năm trước nhưng tốc độ tăng đang chậm lại hoặc đứng yên.',
  contraction: 'sản lượng 3 tháng thấp hơn cùng kỳ năm trước và mức giảm đang sâu hơn (hoặc không đổi).',
  A: 'ngày số vận hành của tháng thứ hai liên tiếp cùng chiều được công bố: chế độ sản lượng (cải thiện = Phục hồi/Mở rộng; suy yếu = Giảm tốc/Suy giảm) được xác nhận.',
  B: 'ngày ≥70% số mã trong mẫu đã có BCTC quý cho thấy LNST cổ đông mẹ đi cùng chiều tín hiệu A.'};
function legendBands(v) {
  const btn = (k, inner) => `<button type="button" class="cy-key cy-lgb" data-ph="${k}" aria-expanded="false">${inner}</button>`;
  return `<span class="cy-lg-t">Nền màu = pha của <b>${esc(v.op.label.toLowerCase())}</b> (${esc(v.op.scope)}), theo tăng trưởng 3 tháng so cùng kỳ. Chạm vào từng mục để xem nghĩa:</span>` +
    ['recovery', 'expansion', 'slowdown', 'contraction'].map(k => btn(k, `<i style="background:${BAND_KEY[k]}"></i>${C.PHASE[k]}`)).join('') +
    btn('A', '<b class="cy-ab">A</b>tín hiệu vận hành') + btn('B', '<b class="cy-ab cy-ab-b">B</b>xác nhận lợi nhuận') +
    `<p class="cy-lg-def" aria-live="polite" hidden></p>`;
}
function wireLegend(host) {
  const box = host.querySelector('.cy-legend'); if (!box) return;
  const def = box.querySelector('.cy-lg-def');
  box.addEventListener('click', e => {
    const b = e.target.closest('.cy-lgb'); if (!b) return;
    const on = b.getAttribute('aria-expanded') !== 'true';
    box.querySelectorAll('.cy-lgb').forEach(x => x.setAttribute('aria-expanded', 'false'));
    b.setAttribute('aria-expanded', String(on)); def.hidden = !on;
    if (on) { const k = b.dataset.ph; def.innerHTML = `<b>${esc(k === 'A' ? 'A · tín hiệu vận hành' : k === 'B' ? 'B · xác nhận lợi nhuận' : C.PHASE[k])}:</b> ${esc(PHASE_MEAN[k])}`; }
  });
}
function readout(box, p, opBy, fq) {
  if (!box) return;
  if (!p) { const keys = [...opBy.keys()]; p = keys[keys.length - 1]; if (!p) { box.textContent = ''; return; } }
  const r = opBy.get(p), qk = p.slice(0, 4) + 'Q' + Math.ceil(+p.slice(5, 7) / 3), f = fq.get(C.qEndMonth(qk));
  const opT = r ? `${mLabel(p)}: ${V().no_phase ? 'chưa gán pha' : C.PHASE[r.phase] || '—'} · 3 tháng ${pct(r.g3)}${r.flag ? ' · ' + r.flag : ''}` : `${mLabel(p)}: chưa có số vận hành`;
  const fT = f ? `${qLabel(f.q)}: doanh thu ${nf(f.revenue, 0)} tỷ đồng (${pct(f.rev_yoy)}), biên gộp ${fin(f.gm) ? nf(f.gm * 100, 1) + '%' : '—'}, LNST mẹ ${nf(f.npat, 0)} tỷ đồng (${npatPct(f) != null ? pct(f.npat_yoy) : fin(f.npat_chg) ? sg(f.npat_chg, 1) + ' tỷ đồng' : '—'}) · mẫu ${f.n}/${f.n_total} mã` : `${qLabel(qk)}: chưa có BCTC đã công bố`;
  box.innerHTML = `<span>${esc(opT)}</span><span>${esc(fT)}</span>`;
}

/* ---------- 05. Chu kỳ cổ phiếu ---------- */
/* Dữ liệu nghiên cứu: window.POWER_CYCLE_RESEARCH (scripts/run_power_cycle_research.py, engine scripts/cycle_research.py).
   Rổ tỷ trọng đều price return (giá thô điều chỉnh chia tách/thưởng/quyền, không cộng cổ tức) mới so được với VN-Index (chỉ số giá);
   total return chỉ dùng để đo phần cổ tức. Mọi số đọc từ dữ liệu, không nhập tay. */
const RS = window.POWER_CYCLE_RESEARCH || null;
const NSECT = () => ((RS && RS.views && RS.views.all && RS.views.all.tickers) || []).length;
const RD = RS?.daily_dates || [], RVN = RS?.daily_vnindex || [];
const RV = vk => RS?.views?.[vk || st.view] || null;
const iOn = d => { let lo = 0, hi = RD.length - 1, k = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (RD[m] <= d) { k = m; lo = m + 1; } else hi = m - 1; } return k; };
const wret = (a, i0, i1) => a && fin(a[i0]) && fin(a[i1]) && a[i0] > 0 ? a[i1] / a[i0] - 1 : null;
const p100 = x => fin(x) ? +(x * 100).toFixed(2) : null;
function win3(vk, Dx) {
  const R = RV(vk); if (!R?.daily) return null;
  const i1 = iOn(Dx), i0 = iOn(C.addMonthsDate(Dx, -3)); if (i1 < 0 || i0 < 0 || i0 >= i1) return null;
  const p = wret(R.daily.p, i0, i1), t = wret(R.daily.t, i0, i1), m = wret(RVN, i0, i1);
  return {start: RD[i0], end: RD[i1], p, t, m, ex: fin(p) && fin(m) ? (p - m) * 100 : null, div: fin(p) && fin(t) ? (t - p) * 100 : null};
}
const BETA_NAME = {daily: 'beta ngày (252 phiên)', dimson: 'beta Dimson (252 phiên, có trễ/sớm 1 phiên)', weekly: 'beta tuần (104 tuần)'};
function betaRows(vk) {
  const d = RV(vk)?.decomp_3m; if (!d) return null;
  const rp = d.returns?.ew_price, rm = d.bench_ret;
  const rows = Object.entries(d.betas || {}).filter(([, b]) => b && fin(b.beta)).map(([k, b]) => ({k, name: BETA_NAME[k] || k, beta: b.beta, r2: b.r2, n: b.n,
    ab: fin(rp) && fin(rm) ? (rp - b.beta * rm) * 100 : null, bpp: fin(rm) ? (b.beta - 1) * rm * 100 : null}));
  return rows.length ? {d, rows, rp, rm} : null;
}
// Chuỗi "sau điều chỉnh beta" 3 tháng: khoảng abnormal theo các phương pháp beta (đ.p.), kèm beta và R² lớn nhất; 'N/A' khi không tính được.
function betaAdjText(vk, Dx) {
  const B = betaRows(vk); if (!B || (Dx && Dx < B.d.end)) return 'N/A';
  const ab = B.rows.map(r => r.ab).filter(fin); if (!ab.length) return 'N/A';
  const lo = Math.min(...ab), hi = Math.max(...ab), bs = B.rows.map(r => r.beta), r2 = Math.max(...B.rows.map(r => r.r2).filter(fin));
  const rng = Math.abs(hi - lo) < 0.05 ? ppt(lo) : `${sg(lo, 1)} đến ${ppt(hi)}`;
  return `${rng} (beta ${nf(Math.min(...bs), 2)}–${nf(Math.max(...bs), 2)}, R² ≤ ${nf(r2, 2)}${r2 < 0.1 ? ': beta kém tin cậy' : ''})`;
}
window.PowerCycleResearch = {betaAdj: (vk, Dx) => RS ? betaAdjText(vk, Dx || LATEST) : null, betaRows, win3};
function liqElig(vk, Dx) { let x = null; (RV(vk)?.rebalance_summary?.liq_price?.n_eligible_by_rebalance || []).forEach(r => { if (r[0] <= Dx) x = r; }); return x; }
function liqConfirm(vk, Dx, nMed = 120) {
  const v = RV(vk)?.daily?.v, i = iOn(Dx); if (!v || i < nMed - 1) return null;
  const s20 = v.slice(i - 19, i + 1), sM = v.slice(i - nMed + 1, i + 1);
  if (s20.some(x => !fin(x)) || sM.some(x => !fin(x))) return null;
  const a = s20.reduce((s, x) => s + x, 0) / 20, m = C.median(sM);
  return m > 0 ? {a, m, ratio: a / m, end: RD[i]} : null;
}
function priceWindow() {
  const last = RD[RD.length - 1];
  const end = st.asof ? [last, C.addMonthsDate(st.asof, 7)].sort()[0] : last;
  const n = RANGES.find(r => r[0] === st.range)[2];
  const start = n ? C.addMonthsDate(end, -n) : RD[0];
  return {start, end};
}
const NR = 3;  // rổ lọc thanh khoản cần ≥ 3 mã đạt chuẩn mới đại diện (engine: min_names)
function stockStatus(vk, Dx) {
  const R = RV(vk), w = win3(vk, Dx), b = betaAdjText(vk, Dx), le = liqElig(vk, Dx), lc = liqConfirm(vk, Dx), N = R.tickers.length;
  const t = w && fin(w.p) ? C.pxVerdict({ret: w.p, excess_pp: w.ex}) : null;
  const trend = w && fin(w.p) ? `<b>${w.p >= 0 ? 'Tăng' : 'Giảm'} ${pct(Math.abs(w.p)).replace(/^\+/, '')}</b><small>rổ tỷ trọng đều, price return</small>` : '<span class="cy-na">chưa đủ dữ liệu</span>';
  const rel = w && fin(w.ex) ? `<b>${ppt(w.ex)}</b><small>VN-Index ${pct(w.m)} · ${esc(lc1(t.text))}</small>` : '<span class="cy-na">—</span>';
  const liq = le ? (le[1] < NR ? `<b>N/A</b><small>không đại diện: ${le[1]}/${N} mã đạt chuẩn (cần ≥ ${NR}) tại ${dmy(le[0])}</small>` : `<b>${le[1]}/${N} mã đạt</b><small>tái cân bằng ${dmy(le[0])}</small>`) : '<span class="cy-na">N/A (rổ bắt đầu 2018)</span>';
  const conf = lc ? `<b>${lc.ratio >= 1 ? 'Có' : 'Không'}</b><small>GTGD bình quân 20 phiên ${nf(lc.a, 1)} tỷ = ${nf(lc.ratio, 2)} lần trung vị 120 phiên</small>` : '<b>Chưa đủ dữ liệu</b><small>thiếu GTGD trong 120 phiên</small>';
  const div = w && fin(w.div) ? `<b>${ppt(w.div)}</b><small>total return − price return của rổ</small>` : '<span class="cy-na">—</span>';
  return {w, t, b, le, lc, html: `<div class="tbl-wrap cy-scroll"><table class="cy-tbl cy-s5t"><thead><tr><th>Xu hướng giá tuyệt đối</th><th>So VN-Index (price return, chưa điều chỉnh)</th><th>Sau điều chỉnh beta (abnormal, theo phương pháp beta)</th><th>Rổ lọc thanh khoản</th><th>Xác nhận thanh khoản</th><th>Cổ tức (total − price)</th></tr></thead>
    <tbody><tr><td>${trend}</td><td class="${toneCls(t?.tone)}">${rel}</td><td>${b === 'N/A' ? `<b>N/A</b><small>${st.asof ? 'chỉ tính cho 3 tháng mới nhất' : 'chưa tính được'}</small>` : `<b>${esc(b.split(' (')[0])}</b><small>${esc(b.slice(b.indexOf('(') + 1, -1))}</small>`}</td><td>${liq}</td><td>${conf}</td><td>${div}</td></tr></tbody></table></div>`};
}
const lc1 = t => String(t || '').charAt(0).toLowerCase() + String(t || '').slice(1);
function s5Insight(vk, S) {
  const w = S.w; if (!w || !fin(w.p)) return '';
  const B = betaRows(vk), latest = !st.asof || (B && st.asof >= B.d.end);
  let s = `3 tháng tới ${dmy(w.end)}: rổ ${pct(w.p)} (price return), VN-Index ${pct(w.m)} → ${lc1(S.t.text)}`;
  if (latest && B && S.b !== 'N/A') {
    const ab = B.rows.map(r => r.ab).filter(fin), r2 = Math.max(...B.rows.map(r => r.r2));
    s += `; sau điều chỉnh beta phần còn lại ${ab.every(x => x < 0) ? 'âm' : ab.every(x => x > 0) ? 'dương' : 'đổi dấu theo phương pháp'} (${S.b.split(' (')[0]})${r2 < 0.1 ? ', beta kém tin cậy vì R² thấp' : ''}`;
  }
  return `<p class="cy-insight">${esc(s)}.</p>`;
}
const s5w = {win: '3M'};
function s5WinStart(end, w) {
  if (w === 'YTD') return `${+end.slice(0, 4) - 1}-12-31`;
  const n = {'1M': 1, '3M': 3, '6M': 6, '1Y': 12}[w] || 3, y = +end.slice(0, 4), m = +end.slice(5, 7) - n;
  const yy = y + Math.floor((m - 1) / 12), mm = ((m - 1) % 12 + 12) % 12 + 1;
  return `${yy}-${String(mm).padStart(2, '0')}${end.slice(7)}`;
}
function s5Stock(host) {
  kill(charts.px);
  host.querySelectorAll('canvas').forEach(c => window.Chart?.getChart(c)?.destroy());
  const v = V(), R = RV();
  if (!R || !RD.length) { host.innerHTML = '<p class="cy-empty">Chưa nạp dữ liệu nghiên cứu cổ phiếu (data/power-cycle-research.js).</p>'; return; }
  const Dx = D(), {start, end} = priceWindow(), S = stockStatus(st.view, Dx);
  // Khung ngắn riêng cho chart nhóm so ngành (12/2026): ngành = mọi mã view all, tỷ trọng theo thanh khoản 60 phiên, không trần
  const SEC = RS.views?.all?.daily?.l || [], cut = st.asof ? st.asof : RD[RD.length - 1];
  let i1 = iOn(cut); while (i1 > 0 && !fin(SEC[i1])) i1--;
  const wS = s5WinStart(RD[i1], s5w.win), i0 = Math.max(0, iOn(wS));
  const labels = RD.slice(i0, i1 + 1), vks = st.view === 'all' ? ORDER.filter(k => k !== 'all' && RV(k)?.daily?.l) : [st.view];
  const S0 = SEC.slice(i0, i1 + 1), k0 = Math.max(0, S0.findIndex(fin));
  const idx = arr => { const a = arr.slice(i0, i1 + 1), b0 = a[k0]; return a.map((x, i) => i >= k0 && fin(x) && fin(b0) ? x / b0 * 100 : null); };
  const sec = idx(SEC), grp = vks.map(k => ({k, v: idx(RV(k).daily.l)}));
  const rsOf = g => g.map((b, i) => fin(b) && fin(sec[i]) ? b / sec[i] * 100 : null);
  const lastOf = a => { for (let i = a.length - 1; i >= 0; i--) if (fin(a[i])) return a[i]; return null; };
  const secR = fin(lastOf(sec)) ? lastOf(sec) / 100 - 1 : null;
  const grpR = grp.map(g => ({k: g.k, r: fin(lastOf(g.v)) ? lastOf(g.v) / 100 - 1 : null}));
  const tick2 = d => d ? (s5w.win === '1M' || s5w.win === '3M' ? d.slice(8, 10) + '/' + d.slice(5, 7) : d.slice(5, 7) + '/' + d.slice(0, 4)) : '';
  const idxAfter = d => { let lo = 0, hi = labels.length - 1, k = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (labels[m] > d) { k = m; hi = m - 1; } else lo = m + 1; } return k; };
  const marks = [];
  evs().forEach((e, k) => {
    const color = e.type === 'upturn' ? COL.up : COL.down, sel = k === curEvent();
    const a = e.signal_known && idxAfter(e.signal_known); if (a != null && a >= 0 && e.signal_known >= labels[0]) marks.push({i: a, kind: 'A', color, sel, k, date: e.signal_known});
    const b = e.B?.date && idxAfter(e.B.date); if (b != null && b >= 0 && e.B.date >= labels[0]) marks.push({i: b, kind: 'B', color, sel, k, date: e.B.date});
  });
  const after = null;  // khung kết thúc tại thời điểm đang chọn
  const N = R.tickers.length, lateNote = st.asof ? ` Số mới nhất ${dmy(RS.asof)}, không theo "Tại thời điểm".` : '';
  const vsTxt = vks.length === 1 ? `${esc(v.label)} ${pct(grpR[0].r)} so với ngành điện ${pct(secR)} → ${fin(grpR[0].r) && fin(secR) ? (grpR[0].r >= secR ? 'mạnh hơn ngành ' : 'yếu hơn ngành ') + ppt((grpR[0].r - secR) * 100) : 'chưa đủ dữ liệu'}`
    : `Ngành điện ${pct(secR)}; ${grpR.map(g => `${esc(vName(g.k, true))} ${pct(g.r)}`).join(', ')}`;
  const winLab = {'1M': '1 tháng', '3M': '3 tháng', '6M': '6 tháng', '1Y': '1 năm', 'YTD': 'từ đầu năm'};
  host.innerHTML = `<p class="cy-insight">${winLab[s5w.win]} tới ${dmy(labels[labels.length - 1])} (price return, rổ tỷ trọng theo thanh khoản): ${vsTxt.replace(/\.$/, '')}.</p>
  <div class="card cy-card cy-wide" data-block-id="cy-s5-status"><div class="chart-title">Trạng thái cổ phiếu ${esc(v.label.toLowerCase())}: 3 tháng tới ${S.w ? dmy(S.w.end) : '—'}</div>
    <div class="chart-sub">Rổ ${N} mã (${esc(R.tickers.join(', '))}) · ${S.w ? `${dmy(S.w.start)}–${dmy(S.w.end)}` : ''} · tô xanh chỉ khi giá tăng và vượt VN-Index</div>${S.html}
    <div class="pw-src">Nguồn: ${esc(SRC.px)}; giá thô, khớp lệnh và sự kiện quyền VNDirect; tự tính</div></div>
  <h4 class="cy-h4">Hiệu suất</h4>
  <div class="card cy-card cy-wide" data-block-id="cy-price" data-update-kind="public" data-cadence="daily">
    <div class="chart-title">${vks.length === 1 ? `${esc(v.label)} mạnh hay yếu hơn ngành điện?` : 'Nhóm nào mạnh hơn ngành điện?'} (gốc 100 tại ${dmy(labels[k0])})</div>
    <div class="chart-sub cy-howto"><b>Cách đọc:</b> chart trên là chỉ số giá ${vks.length === 1 ? 'của nhóm' : 'từng nhóm'} và của ngành điện cùng gốc 100; chart dưới trên 100 là nhóm mạnh hơn ngành kể từ ngày gốc; chạm/bấm mốc A, B để mở sự kiện.</div>
    <div class="chart-sub">Ngành điện = ${NSECT()} mã điện niêm yết (gồm REE, HDG xếp thủy điện); nhóm và ngành cùng cách tính: tỷ trọng ∝ trung vị GTGD khớp lệnh 60 phiên (không trần, đặt lại đầu quý), price return</div>
    <div class="cy-ctl"><div class="cy-pills cy-seg" role="group" aria-label="Khung thời gian" data-s5w>${Object.entries(winLab).map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${k === s5w.win}">${t.charAt(0).toUpperCase() + t.slice(1)}</button>`).join('')}</div>
      <span class="cy-legend cy-legend-i"><span class="cy-key"><i style="background:${VCOL.all}"></i>Ngành điện</span>${grp.map(g => `<span class="cy-key"><i style="background:${VCOL[g.k]}"></i>${esc(vName(g.k, true))}</span>`).join('')}${marks.length ? '<span class="cy-key"><b class="cy-ab">A</b><b class="cy-ab cy-ab-b">B</b>bấm mốc để xem sự kiện</span>' : ''}</span></div>
    <div class="cy-ch"><div class="cy-ch-t">Chỉ số giá ${vks.length === 1 ? 'nhóm' : 'các nhóm'} và ngành điện <small>(gốc 100)</small></div><div class="cy-host" data-h="px"></div></div>
    <div class="cy-ch"><div class="cy-ch-t">Sức mạnh tương đối so với ngành điện <small>(100 = bằng ngành)</small></div><div class="cy-host" data-h="rs"></div></div>
    <div class="pw-src">Nguồn: ${esc(SRC.px)}; tự tính</div>
    ${st.asof ? '<div class="pw-src-note">Vùng xám: sau thời điểm đang chọn.</div>' : ''}
  </div>
  <div class="cy-grid2" data-h="perf2"></div>
  <h4 class="cy-h4">Thanh khoản</h4><div class="cy-grid2" data-h="liq"></div>
  <h4 class="cy-h4">Định giá</h4><div class="cy-grid2" data-h="val"></div>
  ${st.view === 'hydro' && RS.decomposition_hydro_3m ? '<div data-h="dec"></div>' : ''}`;
  // chart giá
  if (labels.length >= 2) {
    const group = {charts: [], idx: null};
    const markAt = i => marks.filter(m => Math.abs(m.i - i) <= 2);
    const markFoot = it => markAt(it[0]?.dataIndex).map(m => { const e = evs()[m.k]; return `${m.kind === 'A' ? 'A – tín hiệu vận hành' : 'B – xác nhận lợi nhuận'} (${e.type === 'upturn' ? 'đi lên' : 'đi xuống'}, ${dmy(m.date)}): bấm để xem`; });
    const click = (evt, _els, ch) => { const x = evt.x; let best = null; marks.forEach(m => { const d = Math.abs(ch.scales.x.getPixelForValue(m.i) - x); if (d <= 12 && (!best || d < best.d)) best = {m, d}; }); if (best) selectEvent(best.m.k, best.m.kind); };
    const ln = (label, data, color, w = 2) => ({type: 'line', label, data, borderColor: color, backgroundColor: color, borderWidth: w, pointRadius: 0, pointHoverRadius: 4, tension: 0, spanGaps: true});
    const ret = x => fin(x) ? sg(x - 100, 1) + '%' : '—';
    const o1 = baseOpts(labels, {unit: 'chỉ số', ref: 100, tick: tick2, cb: {title: it => dmy(labels[it[0]?.dataIndex]), label: x => `${x.dataset.label}: ${nf(x.raw, 1)} (${ret(x.raw)} từ ${dmy(labels[k0])})`, footer: it => markFoot(it)}, onClick: click, top: 20, offset: false});
    const c1 = mk(host.querySelector('[data-h="px"]'), {type: 'line', data: {labels, datasets: [ln('Ngành điện', sec, VCOL.all, 2.5), ...grp.map(g => ln(vName(g.k, true), g.v, VCOL[g.k], 1.8))]}, options: o1, aria: 'Chỉ số giá nhóm so với ngành điện'}, charts.px, {marks, markLabels: true, after, afterLabel: st.asof ? 'Tại thời điểm ' + dmy(st.asof) : '', group});
    const o2 = baseOpts(labels, {unit: 'chỉ số', ref: 100, tick: tick2, cb: {title: it => dmy(labels[it[0]?.dataIndex]), label: x => `${x.dataset.label}/ngành = ${nf(x.raw, 1)} (tỷ số, không phải chênh điểm phần trăm)`, footer: it => markFoot(it)}, onClick: click, offset: false, digits: 1});
    const c2 = mk(host.querySelector('[data-h="rs"]'), {type: 'line', data: {labels, datasets: grp.length === 1 ? [{...ln(vName(grp[0].k, true), rsOf(grp[0].v), VCOL[grp[0].k]), fill: {target: {value: 100}, above: 'rgba(21,154,156,.12)', below: 'rgba(134,28,82,.10)'}}] : grp.map(g => ln(vName(g.k, true), rsOf(g.v), VCOL[g.k], 1.8))}, options: o2, aria: 'Sức mạnh tương đối nhóm so với ngành điện'}, charts.px, {marks, after, group});
    group.charts.push(c1, c2);
  }
  host.querySelector('[data-s5w]')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.k === s5w.win) return; s5w.win = b.dataset.k; const y = window.scrollY; s5Stock(host); window.scrollTo(0, y); });
  const safe = (n, f) => { try { f(); } catch (e) { console.error('[power-cycle] s5 ' + n, e); } };
  safe('baskets', () => basketsCard(host.querySelector('[data-h="perf2"]'), start, end));
  safe('contrib', () => stockContribCard(host.querySelector('[data-h="perf2"]'), lateNote));
  safe('svs', () => stockVsSectorCard(host.querySelector('[data-h="perf2"]')));
  safe('liq', () => liqCards(host.querySelector('[data-h="liq"]'), start, end, lateNote));
  safe('val', () => valCards(host.querySelector('[data-h="val"]'), start, Dx));
  if (st.view === 'hydro') safe('dec', () => decompCard(host.querySelector('[data-h="dec"]')));
}
const ui6 = {contrib: '3M', es: 'abs', story: false};
function basketsCard(grid, start, end) {
  const R = RV(), ch = R.chart, Dm = D().slice(0, 7);
  const idx = ch.months.map((m, i) => [m, i]).filter(([m]) => m >= start.slice(0, 7) && m <= end.slice(0, 7) && m <= C.mAdd(Dm, 7)).map(x => x[1]);
  const K = ['ew_price', 'cap_price', 'liq_price'];
  let k0 = idx.find(i => K.every(k => fin(ch[k][i]))); const allThree = k0 != null; if (!allThree) k0 = idx.find(i => fin(ch.ew_price[i]));
  const use = idx.filter(i => i >= k0);
  const reb = k => use.map(i => fin(ch[k][i]) && fin(ch[k][k0]) ? +(ch[k][i] / ch[k][k0] * 100).toFixed(2) : null);
  const nb = (R.rebalance_summary?.liq_price?.n_eligible_by_rebalance || []).filter(r => r[0] >= ch.months[k0] && r[0] <= end), nNR = nb.filter(r => r[1] < NR).length, N = R.tickers.length;
  const le = liqElig(st.view, D());
  const c = dcard('cy-s5-baskets', 'Đổi cách tính trọng số, rổ có đi khác không?', `${ch.liqw_price ? 'Bốn' : 'Ba'} rổ price return cùng gốc 100 tại ${mLabel(ch.months[k0])} · giá trị cuối tháng`, `${SRC.px}; số cp ngầm định VNDirect; tự tính`,
    `Rổ theo thanh khoản: tỷ trọng = trung vị GTGD khớp lệnh 60 phiên / tổng, đặt lại đầu mỗi quý. Rổ vốn hóa dùng vốn hóa thường (giá × số cp lưu hành), <b>không phải free-float</b>, có từ 01/2018. Rổ lọc thanh khoản: mã có trung vị GTGD 60 phiên ≥ 1 tỷ, tần suất giao dịch ≥ 95%, trần 30%/mã, phần còn lại tiền mặt 0%${nb.length ? `; ${nNR}/${nb.length} lần tái cân bằng trong khoảng có &lt; ${NR} mã đạt (không đại diện)` : ''}${le ? `; lần gần nhất ${le[1]}/${N} mã đạt` : ''}.`,
    'các đường cùng gốc 100; khoảng cách giữa các đường là ảnh hưởng của cách đặt trọng số. Khi rổ lọc thanh khoản có dưới 3 mã đạt, đường này chủ yếu là tiền mặt nên không dùng để kết luận.');
  grid.append(c);
  if (k0 == null) { c.querySelector('.cy-host').innerHTML = '<p class="cy-empty">Chưa đủ dữ liệu trong khoảng đang chọn.</p>'; return; }
  mountLine(c, use.map(i => mLabel(ch.months[i])), [{name: 'Tỷ trọng đều', color: COL.basket, values: reb('ew_price')}, {name: 'Vốn hóa thường', color: '#159A9C', values: reb('cap_price')}, ...(ch.liqw_price ? [{name: 'Theo thanh khoản (GTGD 60 phiên)', color: '#861C52', values: reb('liqw_price')}] : []), {name: `Lọc thanh khoản${le && le[1] < NR ? ' (không đại diện)' : ''}`, color: '#D08700', values: reb('liq_price')}],
    {unit: 'chỉ số', digits: 1, aria: 'Ba cách đặt trọng số rổ'});
}
function stockContribCard(grid, lateNote) {
  const R = RV(), W = R.contrib || {}, keys = ['3M', '1Y', '3Y', '5Y'].filter(k => W[k]);
  if (!keys.length) return;
  if (!W[ui6.contrib]) ui6.contrib = keys[0];
  const X0 = W[ui6.contrib], L = X0.liqw, X = L ? {...X0, basket_ret: L.basket_ret, by_ticker: L.by_ticker} : X0;
  const ts = R.tickers.filter(t => fin(X.by_ticker[t])), up = ts.filter(t => X0.ticker_ret[t] > 0).length;
  const wS = L?.w_start || {}, lab = t => fin(wS[t]) ? `${t} (${nf(wS[t] * 100, wS[t] < 0.01 ? 1 : 0)}%)` : t;
  const name = {'3M': '3 tháng', '1Y': '1 năm', '3Y': '3 năm', '5Y': '5 năm'};
  const thin = ts.filter(t => fin(wS[t]) && wS[t] < 0.02);
  const c = dcard('cy-s5-contrib', 'Mã nào kéo lợi suất rổ?', `Đóng góp từng mã vào lợi suất rổ ${L ? 'tỷ trọng theo thanh khoản' : 'tỷ trọng đều'} price return (đ.p.), ${dmy(X.start)}–${dmy(X.end)} · rổ ${pct(X.basket_ret)} · ${up}/${ts.length} mã tăng giá${L ? ' · trong ngoặc: tỷ trọng đầu kỳ' : ''}`, `${SRC.px}; khớp lệnh VNDirect; tự tính`,
    `Tổng các cột bằng lợi suất rổ (kể cả qua tái cân bằng).${L ? ` Tỷ trọng mỗi mã = trung vị GTGD khớp lệnh 60 phiên / tổng của rổ, đặt lại đầu mỗi quý bằng số đã có tới ngày đó; mã gần như không mua bán được nhận tỷ trọng rất nhỏ thay vì chia đều.${thin.length ? ` ${thin.join(', ')} dưới 2% tỷ trọng nên gần như không ảnh hưởng.` : ''} Nếu chia đều 1/N: rổ ${pct(X0.basket_ret)}.` : ''}${lateNote}`,
    'cột trên 0 là mã làm rổ tăng, dưới 0 là mã làm rổ giảm; độ lớn gồm cả tỷ trọng thanh khoản của mã trong kỳ.');
  grid.append(c);
  const ctl = el('div', 'cy-ctl', `<div class="cy-pills cy-seg" role="group" aria-label="Cửa sổ">${keys.map(k => `<button type="button" data-k="${k}" aria-pressed="${k === ui6.contrib}">${name[k]}</button>`).join('')}</div>`);
  c.querySelector('.chart-sub:not(.cy-howto)').after(ctl);
  ctl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.k === ui6.contrib) return; ui6.contrib = b.dataset.k; const g = c.parentNode, nx = c.nextSibling; c.remove(); stockContribCard(g, lateNote); g.insertBefore(g.lastChild, nx); });
  mountLine(c, ts.map(lab), [{name: 'Đóng góp tăng', color: COL.up, values: ts.map(t => X.by_ticker[t] >= 0 ? p100(X.by_ticker[t]) : null)}, {name: 'Đóng góp giảm', color: COL.neg, values: ts.map(t => X.by_ticker[t] < 0 ? p100(X.by_ticker[t]) : null)}],
    {unit: 'đ.p.', digits: 1, native: 'stack', stackable: true, zero: true, time: false, aria: 'Đóng góp lợi suất từng mã'});
}
/* Từng mã so chỉ số ngành điện (mọi mã view all, tỷ trọng theo thanh khoản 60 phiên): khung, cơ sở và mã chọn riêng; trạng thái giữ khi vẽ lại.
   Khung kết thúc ở phiên cuối ≤ "Tại thời điểm" có chỉ số ngành; mã thiếu giá ở đầu/cuối khung thì bỏ, không nội suy. */
const svsUi = {win: '3M', basis: 'p', sel: null, view: null};
const SVS_WIN = [['1M', '1 tháng', 1], ['3M', '3 tháng', 3], ['6M', '6 tháng', 6], ['1Y', '1 năm', 12], ['YTD', 'Từ đầu năm', 0]];
let svsK0 = null;
function stockVsSectorCard(grid) {
  const TD = RS?.tickers_daily, IX = RS?.views?.all?.daily, ALL = RS?.views?.all?.tickers || [];
  if (!grid || !TD || !IX?.l || !ALL.length) return;
  if (svsK0 == null) svsK0 = RD.findIndex(d => d >= RS.tickers_daily_start);
  const grp = () => st.view === 'all' ? ALL.slice() : (RV()?.tickers || ALL).filter(t => ALL.includes(t));
  if (svsUi.view !== st.view || !svsUi.sel) { svsUi.view = st.view; svsUi.sel = new Set(grp()); }
  const b = svsUi.basis, ix = b === 't' ? IX.lt : IX.l, w = SVS_WIN.find(x => x[0] === svsUi.win) || SVS_WIN[1];
  let i1 = iOn(D()); while (i1 >= 0 && !fin(ix[i1])) i1--;
  const i0 = i1 > 0 ? iOn(w[2] ? C.addMonthsDate(RD[i1], -w[2]) : (+RD[i1].slice(0, 4) - 1) + '-12-31') : -1;
  const ok = i0 >= 0 && i0 < i1 && svsK0 >= 0;
  const rI = ok ? wret(ix, i0, i1) : null;
  const tv = (t, i) => { const a = TD[t]?.[b], k = i - svsK0; return a && k >= 0 ? a[k] : null; };
  const L = RS.data_quality?.liquidity_now || {}, sel = ALL.filter(t => svsUi.sel.has(t)), miss = [];
  const rows = [];
  sel.forEach(t => {
    const a0 = ok ? tv(t, i0) : null, a1 = ok ? tv(t, i1) : null, r = fin(a0) && fin(a1) && a0 > 0 ? a1 / a0 - 1 : null;
    if (!fin(r) || !fin(rI)) { miss.push(t); return; }
    rows.push({t, r, ex: Math.round((r - rI) * 1000) / 10 || 0, liq: L[t]?.median_value?.['60']});  // đ.p., làm tròn 1 chữ số để dấu và màu khớp số hiện
  });
  rows.sort((x, y) => y.ex - x.ex);
  const bName = b === 't' ? 'cộng cổ tức (total return)' : 'giá (price return)';
  const sub = ok && fin(rI) ? `Lợi suất mã trừ lợi suất chỉ số ngành điện (đ.p.), ${dmy(RD[i0])}–${dmy(RD[i1])} · ngành ${pct(rI)} · theo ${bName}` : 'Chưa đủ dữ liệu chỉ số ngành tại thời điểm đang chọn';
  const strong = rows.filter(x => x.ex > 0).length;
  const note = [rows.length ? `${strong}/${rows.length} mã đã chọn mạnh hơn ngành.` : '', miss.length ? `Không đủ dữ liệu: ${esc(miss.join(', '))}.` : '',
    'Chỉ số ngành = ' + NSECT() + ' mã điện, tỷ trọng = trung vị GTGD khớp lệnh 60 phiên / tổng, đặt lại đầu mỗi quý, không trần. GTGD trong bảng là trung vị 60 phiên mới nhất (' + dmy(RS.asof) + ').'].filter(Boolean).join(' ');
  const c = dcard('cy-s5-svs', 'Từng cổ phiếu mạnh hay yếu hơn ngành điện?', sub, `${SRC.px}; khớp lệnh VNDirect; tự tính`, note,
    'cột trên 0 là mã mạnh hơn ngành trong khung đã chọn; chỉ số ngành = ' + NSECT() + ' mã điện, tỷ trọng theo thanh khoản 60 phiên.');
  c.classList.add('cy-svs');
  grid.append(c);
  const ctl = el('div', 'cy-ctl cy-svs-ctl', `<div class="cy-pills cy-seg" role="group" aria-label="Khung thời gian">${SVS_WIN.map(([k, n]) => `<button type="button" data-w="${k}" aria-pressed="${k === svsUi.win}">${n}</button>`).join('')}</div>
    <div class="cy-pills cy-seg" role="group" aria-label="Cơ sở lợi suất">${[['p', 'Giá'], ['t', 'Cộng cổ tức']].map(([k, n]) => `<button type="button" data-b="${k}" aria-pressed="${k === b}">${n}</button>`).join('')}</div>
    <div class="cy-svs-tk"><div class="cy-pills" role="group" aria-label="Chọn mã">${ALL.map(t => `<button type="button" data-t="${t}" aria-pressed="${svsUi.sel.has(t)}">${t}</button>`).join('')}</div>
    <span class="cy-svs-act"><button type="button" data-a="grp">Cả nhóm</button><button type="button" data-a="none">Bỏ chọn</button></span></div>`);
  c.querySelector('.chart-sub:not(.cy-howto)').after(ctl);
  ctl.addEventListener('click', e => {
    const x = e.target.closest('button'); if (!x) return;
    if (x.dataset.w) { if (x.dataset.w === svsUi.win) return; svsUi.win = x.dataset.w; }
    else if (x.dataset.b) { if (x.dataset.b === svsUi.basis) return; svsUi.basis = x.dataset.b; }
    else if (x.dataset.t) { if (svsUi.sel.has(x.dataset.t)) svsUi.sel.delete(x.dataset.t); else svsUi.sel.add(x.dataset.t); }
    else if (x.dataset.a) svsUi.sel = new Set(x.dataset.a === 'grp' ? grp() : []);
    else return;
    const g = c.parentNode, nx = c.nextSibling, foc = ['w', 'b', 't', 'a'].map(k => x.dataset[k] ? `[data-${k}="${x.dataset[k]}"]` : '').join('');
    c.remove(); stockVsSectorCard(g); const nc = g.lastChild; g.insertBefore(nc, nx);
    nc.querySelector?.(foc)?.focus({preventScroll: true});
  });
  if (!sel.length) { c.querySelector('.cy-host').innerHTML = '<p class="cy-empty">Chưa chọn mã nào: bấm tên mã hoặc "Cả nhóm".</p>'; return; }
  if (!rows.length) { c.querySelector('.cy-host').innerHTML = '<p class="cy-empty">Chưa đủ dữ liệu trong khung đang chọn.</p>'; return; }
  mountLine(c, rows.map(x => x.t), [{name: 'Mạnh hơn ngành', color: COL.up, values: rows.map(x => x.ex >= 0 ? x.ex : null)}, {name: 'Yếu hơn ngành', color: COL.neg, values: rows.map(x => x.ex < 0 ? x.ex : null)}],
    {unit: 'đ.p.', digits: 1, native: 'stack', stackable: true, zero: true, time: false, aria: 'Lợi suất từng mã trừ lợi suất chỉ số ngành điện'});
  c.querySelector('.cy-host').after(el('div', 'tbl-wrap cy-scroll', `<table class="cy-tbl cy-mini cy-svs-t" data-fs-bars="1"><thead><tr><th>Mã</th><th>Lợi suất mã</th><th>Ngành</th><th>Chênh (đ.p.)</th><th>GTGD 60 phiên (tỷ đồng)</th></tr></thead><tbody>${rows.map(x => `<tr><th scope="row">${x.t}</th><td>${pct(x.r)}</td><td>${pct(rI)}</td><td class="${x.ex > 0 ? 'cy-svs-up' : x.ex < 0 ? 'cy-svs-dn' : ''}"><b>${sg(x.ex, 1)}</b></td><td>${fin(x.liq) ? nf(x.liq / 1e9, 2) : '—'}${fin(x.liq) && x.liq < 1e9 ? ' <small class="cy-na">thanh khoản thấp</small>' : ''}</td></tr>`).join('')}</tbody></table>`));
}
function liqCards(grid, start, end, lateNote) {
  const R = RV(), v = R.daily.v, Dx = D(), g = new Map();
  RD.forEach((d, i) => { if (d < start || d > end) return; const k = d.slice(0, 7); const x = g.get(k) || {s: 0, n: 0, all: 0}; x.all++; if (fin(v[i])) { x.s += v[i]; x.n++; } g.set(k, x); });
  const ms = [...g].filter(([, x]) => x.n >= 0.7 * x.all);
  const lc = liqConfirm(st.view, Dx), l12 = liqConfirm(st.view, Dx, 250);
  const c1 = dcard('cy-s5-liqm', 'Thanh khoản cả rổ đang cao hay thấp?', `GTGD khớp lệnh cộng các mã trong rổ, bình quân ngày theo tháng (tỷ đồng/phiên) · không gồm thỏa thuận`, `${SRC.px}; khớp lệnh VNDirect; tự tính`,
    l12 ? `GTGD bình quân 20 phiên tới ${dmy(l12.end)}: ${nf(l12.a, 1)} tỷ/phiên = ${nf(l12.ratio, 2)} lần trung vị 12 tháng (${nf(l12.m, 1)} tỷ).${lc ? ` So trung vị 120 phiên: ${nf(lc.ratio, 2)} lần.` : ''}` : 'Chưa đủ 12 tháng GTGD để so.',
    'cột là GTGD bình quân một phiên của cả rổ trong tháng; tháng hiện tại có thể chưa trọn.');
  grid.append(c1);
  mountLine(c1, ms.map(([k]) => mLabel(k)), [{name: 'GTGD bình quân/phiên', color: COL.basket, values: ms.map(([, x]) => +(x.s / x.n).toFixed(2))}], {unit: 'tỷ đồng', digits: 1, native: 'bar', zero: true, aria: 'GTGD bình quân ngày theo tháng'});
  const L = RS.data_quality?.liquidity_now || {}, ts = R.tickers.filter(t => L[t]);
  const c2 = dcard('cy-s5-liqt', 'Mã nào giao dịch được, mã nào khó mua bán?', `Trung vị GTGD khớp lệnh (tỷ đồng/phiên) và tỷ lệ phiên không giao dịch, tới ${dmy(RS.asof)}`, `${SRC.px}; khớp lệnh VNDirect; tự tính`,
    `Ngưỡng lọc rổ thanh khoản: trung vị 60 phiên ≥ 1 tỷ đồng. Phiên không giao dịch: có giá tham chiếu nhưng không khớp lệnh (giá giữ nguyên khi định giá).${lateNote}`,
    'cột là trung vị GTGD 20 và 60 phiên; bảng dưới là tỷ lệ phiên không có khớp lệnh trong 120 phiên.');
  grid.append(c2);
  mountLine(c2, ts, [{name: 'Trung vị 20 phiên', color: COL.basket, values: ts.map(t => fin(L[t].median_value?.['20']) ? +(L[t].median_value['20'] / 1e9).toFixed(2) : null)}, {name: 'Trung vị 60 phiên', color: '#8997D6', values: ts.map(t => fin(L[t].median_value?.['60']) ? +(L[t].median_value['60'] / 1e9).toFixed(2) : null)}],
    {unit: 'tỷ đồng', digits: 2, native: 'bar', zero: true, time: false, aria: 'GTGD từng mã'});
  c2.querySelector('.cy-host').after(el('div', 'tbl-wrap cy-scroll', `<table class="cy-tbl cy-mini"><thead><tr><th>Mã</th>${ts.map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody><tr><th scope="row">Phiên không giao dịch (120 phiên)</th>${ts.map(t => `<td>${fin(L[t].stale_share?.['120']) ? nf(L[t].stale_share['120'] * 100, 1) + '%' : '—'}</td>`).join('')}</tr></tbody></table>`));
}
function valCards(grid, start, Dx) {
  const R = RV(), X = R.valuation;
  if (!X?.months?.length) { grid.innerHTML = '<details class="cy-gap"><summary>Định giá: chưa có dữ liệu point-in-time</summary><p>Chưa có chuỗi P/E, P/B tính lại theo ngày công bố cho phân ngành này.</p></details>'; return; }
  const ok = X.months.map((m, i) => [m, i]).filter(([m]) => C.monthEnd(m) <= Dx);
  const inW = ok.filter(([m]) => m >= start.slice(0, 7));
  const N = X.tickers.length, nm = X.tickers.join(', ');
  [['pe', 'P/E TTM', 'Định giá theo lợi nhuận đang cao hay thấp so 5 năm?', 'tổng vốn hóa / tổng LNST cổ đông mẹ 4 quý gần nhất đã công bố'], ['pb', 'P/B', 'Định giá theo giá trị sổ sách đang cao hay thấp so 5 năm?', 'tổng vốn hóa / tổng VCSH cổ đông mẹ quý gần nhất đã công bố']].forEach(([k, lab, q, def]) => {
    const last60 = ok.slice(-60).map(([, i]) => X[k][i]).filter(fin), med = C.median(last60), cur = [...ok].reverse().find(([, i]) => fin(X[k][i]));
    const c = dcard('cy-s5-' + k, q, `${lab} nhóm ${N} mã (${esc(nm)}) · ${def} · cuối tháng`, `${SRC.px}; ${finSrc()}; ngày nạp BCTC VNDirect; tự tính`,
      `${cur ? `${mLabel(cur[0])}: ${nf(X[k][cur[1]], 1)} lần` : ''}${fin(med) ? `; trung vị ${last60.length} tháng gần nhất ${nf(med, 1)} lần` : ''}. Point-in-time: một quý chỉ được dùng sau ngày VNDirect nạp số (cận trên ngày công bố; bỏ quý nạp hàng loạt); vốn hóa = giá thô × số cp ngầm định; bỏ công ty con khi công ty mẹ cùng nhóm; tháng có &lt; 70% số mã đủ số thì bỏ trống. Mẫu số ≤ 0 thì không tính.`,
      'đường đậm là bội số của nhóm; đường nhạt là trung vị 5 năm gần nhất tính tới thời điểm đang chọn.');
    grid.append(c);
    mountLine(c, inW.map(([m]) => mLabel(m)), [{name: lab, color: COL.basket, values: inW.map(([, i]) => X[k][i])}, {name: 'Trung vị 5 năm', color: '#8997D6', values: inW.map(() => fin(med) ? +med.toFixed(2) : null)}], {unit: 'lần', digits: 1, aria: lab});
  });
}
function decompCard(box) {
  const X = RS.decomposition_hydro_3m, c0 = X.components, cd = X.components_dimson, bw = X.beta_weekly_104, rm = X.bench_ret, rp = X.returns?.ew_price;
  const cw = bw && fin(rp) && fin(rm) ? {beta_pp: (bw.beta - 1) * rm * 100, abnormal_pp: (rp - bw.beta * rm) * 100} : null;
  const betas = [['ngày', X.beta], ['Dimson', X.beta_dimson], ['tuần 104', bw]].filter(([, b]) => b), r2max = Math.max(...betas.map(([, b]) => b.r2));
  const bt = betas.map(([n, b]) => `${n} ${nf(b.beta, 3)} (R² ${nf(b.r2, 3)})`).join('; ');
  const cats = ['Chênh theo cách đo cũ', 'Cổ tức', 'Beta thấp: (β − 1) × VN-Index', 'Abnormal: rổ − β × VN-Index'];
  const ser = [{name: 'Beta ngày', color: COL.basket, values: [c0.headline_excess_pp, c0.dividend_pp, c0.beta_pp, c0.abnormal_pp].map(x => fin(x) ? +x.toFixed(2) : null)}];
  if (cd) ser.push({name: 'Beta Dimson', color: '#8997D6', values: [cd.headline_excess_pp, cd.dividend_pp, cd.beta_pp, cd.abnormal_pp].map(x => fin(x) ? +x.toFixed(2) : null)});
  if (cw) ser.push({name: 'Beta tuần', color: '#159A9C', values: [c0.headline_excess_pp, c0.dividend_pp, cw.beta_pp, cw.abnormal_pp].map(x => fin(x) ? +x.toFixed(2) : null)});
  const share = fin(c0.headline_excess_pp) && c0.headline_excess_pp > 0 ? (c0.beta_pp + c0.dividend_pp) / c0.headline_excess_pp : null;
  const ins = `Trong ${ppt(c0.headline_excess_pp)} rổ hơn VN-Index theo cách đo cũ (giá điều chỉnh cổ tức), phần do rổ hầu như không đi theo thị trường (beta thấp) là ${ppt(c0.beta_pp)} và cổ tức ${ppt(c0.dividend_pp)}${fin(share) && share > 0.5 ? ' (phần lớn)' : ''}; phần abnormal còn lại ${ppt(c0.abnormal_pp)}${c0.abnormal_pp < 0 ? ', tức âm' : ''}.`;
  box.innerHTML = `<h4 class="cy-h4">Vì sao rổ thủy điện vượt VN-Index 3 tháng? <small>(phân rã cố định ${dmy(X.start)}–${dmy(X.end)})</small></h4><p class="cy-insight">${esc(ins)}</p><div class="cy-grid2" data-h="dg"></div>`;
  const g = box.querySelector('[data-h="dg"]');
  const c1 = dcard('cy-s5-dec', 'Chênh so VN-Index gồm những phần nào?', `Đồng nhất thức (đ.p.): rổ total − VN-Index = cổ tức + (β − 1) × VN-Index + (rổ price − β × VN-Index); VN-Index ${pct(rm)}, rổ price ${pct(rp)}`, 'giá VNDirect · VN-Index; tự tính',
    `Beta ước lượng trước kỳ (chỉ phiên &lt; ${dmy(X.start)}): ${esc(bt)}.${r2max < 0.1 ? ' <b>Beta ước lượng kém tin cậy (R² thấp)</b>: phần chia giữa "beta" và "abnormal" chỉ mang tính minh họa.' : ''} Rf = 0.`,
    'ba cột đầu cộng lại đúng bằng cột "chênh theo cách đo cũ" trong cùng một phương pháp beta; mỗi màu là một cách ước lượng beta.');
  g.append(c1);
  mountLine(c1, cats, ser, {unit: 'đ.p.', digits: 2, native: 'bar', zero: true, time: false, aria: 'Phân rã chênh lệch so VN-Index'});
  const bt2 = X.by_ticker || {}, ts = Object.keys(bt2), stl = X.stale?.by_ticker || {}, wp = X.weighting_pp || {};
  const c2 = dcard('cy-s5-dec2', 'Mã nào, trọng số và phiên không giao dịch ảnh hưởng ra sao?', 'Đóng góp từng mã vào lợi suất rổ total return (đ.p.) · chẩn đoán, không cộng vào đồng nhất thức', 'giá, khớp lệnh VNDirect; tự tính',
    `Tỷ trọng đều − vốn hóa thường: ${ppt(wp.ew_minus_cap, 2)}; tỷ trọng đều − lọc thanh khoản: ${ppt(wp.ew_minus_liq, 2)} (rổ lọc thanh khoản không đại diện ${nf((wp.liq_not_representative_share || 0) * 100, 0)}% số lần tái cân bằng). Phiên không giao dịch bình quân theo tỷ trọng: ${nf((X.stale?.weighted || 0) * 100, 1)}%; mã có &gt; 5% phiên không giao dịch (${esc((X.stale?.illiquid_tickers || []).join(', ') || 'không có')}) đóng góp ${ppt(X.stale?.illiquid_contribution_pp, 2)}. Giá giữ nguyên ở phiên không giao dịch làm beta ngày thấp hơn thật.`,
    'cột là phần mỗi mã làm rổ tăng/giảm; nhãn dưới cột kèm tỷ lệ phiên không giao dịch trong kỳ.');
  g.append(c2);
  mountLine(c2, ts.map(t => `${t} (${fin(stl[t]) ? nf(stl[t] * 100, 0) + '%' : '—'})`), [{name: 'Đóng góp tăng', color: COL.up, values: ts.map(t => bt2[t] >= 0 ? p100(bt2[t]) : null)}, {name: 'Đóng góp giảm', color: COL.neg, values: ts.map(t => bt2[t] < 0 ? p100(bt2[t]) : null)}],
    {unit: 'đ.p.', digits: 2, native: 'stack', stackable: true, zero: true, time: false, aria: 'Đóng góp từng mã'});
}

/* ---------- 06. Nghiên cứu lịch sử ---------- */
/* HOOK s6History(host): tạm giữ câu chuyện ba mốc (A · Tín hiệu sản lượng → B · Xác nhận lợi nhuận → kết quả rổ 6 tháng) hiện có.
   Engine nghiên cứu sẽ ghép kết quả backtest ở đây; giữ chữ ký s6History(host). Khi chọn "Tại thời điểm" trong quá khứ, phần đến sau
   ngày đó tách sang nhãn "Kết quả nhìn lại sau này". Mọi số đọc từ events. */
const curEvent = () => { if (st.ev >= 0) return st.ev; const Dx = D(), e = evs(); for (let i = e.length - 1; i >= 0; i--) if (e[i].signal_known <= Dx) return i; return st.asof ? -1 : e.length - 1; };
const qText = t => String(t).replace(/(\d{4})Q([1-4])/g, (m, y, q) => `Q${q}/${y}`);
const typeName = t => t === 'upturn' ? 'Đi lên' : 'Đi xuống';
const A_NAME = 'A · Tín hiệu sản lượng', B_NAME = 'B · Xác nhận lợi nhuận';
const pAbs = r => nf(Math.abs(r) * 100, 1) + '%';
const ppAbs = x => nf(Math.abs(x), 1) + ' điểm phần trăm';
const ui5 = {hist: false, alt: false, story: false};
function retCell(p) { return p ? `${pct(p.ret)}<small>${fin(p.excess_pp) ? ppt(p.excess_pp) + ' so VN-Index' : ''}</small>` : '<span class="cy-na">chưa đủ thời gian</span>'; }
const contrary = x => { const p = x.A?.post6; return !!p && fin(p.excess_pp) && (x.type === 'upturn' ? p.excess_pp < 0 : p.excess_pp > 0); };
const bMetric = B => B.metric_kind === 'gross' ? 'lợi nhuận gộp' : 'lợi nhuận thuộc cổ đông công ty mẹ';
const due6 = e => C.addMonthsDate(e.A?.post1?.entry || e.signal_known, 6);
function storySteps(e) {
  const Dx = D(), A = e.A || {}, B = e.B || {}, v = V(), up = e.type === 'upturn', steps = [];
  const opName = String(v.op.label || 'sản lượng').replace(/^./, c => c.toLowerCase());
  const lag = fin(B.lag_days) ? B.lag_days : null;
  steps.push({date: e.signal_known, label: A_NAME, later: false, html:
    `Ngày <b>${dmy(e.signal_known)}</b> số liệu ${esc(opName)} ${mLabel(e.signal_period)} cho thấy chiều <b>${up ? 'đi lên' : 'đi xuống'}</b> đã đủ 2 tháng liên tiếp (tháng đầu ${mLabel(e.first_period)}; pha ${esc(C.PHASE[e.phase_at_signal] || '—')}, tăng trưởng 3 tháng ${pct(e.g_at_signal)} so cùng kỳ).`});
  if (B.date) {
    const m = fin(B.metric) ? B.metric : null, same = m == null ? null : up ? m > 0 : m < 0;
    const fph = (v.fin || []).find(r => r.q === B.q)?.phase, fpl = C.PHASE[fph] ? `, pha ${C.PHASE[fph]}` : '';
    const move = m == null ? `cùng chiều ${up ? 'cải thiện' : 'suy yếu'}${fpl}`
      : same ? `cũng ${up ? 'tăng' : 'giảm'} (${pct(m)} so cùng kỳ${fpl})`
      : `cùng chiều ${up ? 'cải thiện' : 'suy yếu'}: ${m > 0 ? 'vẫn tăng' : 'vẫn giảm'} ${pAbs(m)} so cùng kỳ${fph === 'slowdown' ? ' nhưng chậm lại' : fph === 'recovery' ? ' nhưng thu hẹp' : ''}${fpl}`;
    const cov = B.coverage ? ` (đủ ${esc(B.coverage)} mã)` : '';
    const html = lag != null && lag < 0
      ? `<b>Lợi nhuận đã báo trước ${-lag} ngày:</b> ngày <b>${dmy(B.date)}</b> BCTC ${qLabel(B.q)}${cov} đã cho thấy ${bMetric(B)} ${move}, trước khi số liệu sản lượng chuyển chiều.`
      : `Đến <b>${dmy(B.date)}</b> BCTC ${qLabel(B.q)}${cov} xác nhận ${bMetric(B)} ${move}${lag != null ? `, ${lag} ngày sau tín hiệu sản lượng` : ''}.`;
    steps.push({date: B.date, label: B_NAME, later: B.date > Dx, html});
  } else {
    const s = String(B.status || ''), qs = esc(qText(s));
    let html, later = !!st.asof;
    if (B.pending) html = `<b>Chưa có xác nhận lợi nhuận:</b> đang chờ BCTC ${qLabel(B.q)} để xét xác nhận.`;
    else if (/Ngoài phạm vi/.test(s)) { html = `<b>Không đánh giá được:</b> tín hiệu nằm ngoài phạm vi BCTC của mẫu (${esc(qText(s.replace(/^Ngoài phạm vi BCTC\s*\(?|\)$/g, '')))}).`; later = false; }
    else if (/Không xác nhận/.test(s)) html = `<b>Không xác nhận trong 4 quý:</b> BCTC 4 quý sau tín hiệu không cho thấy lợi nhuận cùng chiều${/\(/.test(s) ? ' (' + esc(qText(s.replace(/^[^(]*\(|\)$/g, ''))) + ')' : ''}.`;
    else html = qs || 'Chưa có thông tin xác nhận lợi nhuận.';
    steps.push({date: null, label: B_NAME, later, html});
  }
  const p6 = A.post6, n = v.tickers.length;
  if (p6) {
    const x = p6.excess_pp;
    steps.push({date: p6.end, label: 'Kết quả cổ phiếu sau 6 tháng', later: p6.end > Dx, html:
      `Sáu tháng sau tín hiệu (${dmy(p6.entry)}–${dmy(p6.end)}), rổ ${n} mã <b>${p6.ret >= 0 ? 'tăng' : 'giảm'} ${pAbs(p6.ret)}</b>${fin(x) ? `, <b>${x >= 0 ? (p6.ret >= 0 ? 'vượt' : 'giảm ít hơn') : (p6.ret >= 0 ? 'tăng ít hơn' : 'kém')} VN-Index ${ppAbs(x)}</b> (VN-Index ${pct(p6.bench)})` : ''}; sụt giảm lớn nhất trong kỳ ${pct(p6.mdd)}.`});
  } else {
    steps.push({date: due6(e), label: 'Kết quả cổ phiếu sau 6 tháng', later: false, html: `<b>Chưa đủ 6 tháng</b> kể từ tín hiệu; đến ngày ${dmy(due6(e))} mới đánh giá được.`});
  }
  if (st.asof && p6 && p6.end > Dx) steps.splice(steps.length - 1, 0, {date: null, label: 'Kết quả cổ phiếu sau 6 tháng', later: false, html: `Tại ${dmy(Dx)} <b>chưa đủ 6 tháng</b>; đến ngày ${dmy(p6.end)} mới đánh giá được.`});
  if (st.asof && steps[1].later) steps.splice(1, 0, {date: null, label: B_NAME, later: false, html: `Tại ${dmy(Dx)} <b>chưa có BCTC xác nhận lợi nhuận</b> cho tín hiệu này.`});
  if (B.date && lag != null && lag < 0) { const i = steps.findIndex(s => s.label === B_NAME && s.date); const [b] = steps.splice(i, 1); steps.unshift(b); }
  return steps;
}
function storyHtml(e) {
  const steps = storySteps(e), now = steps.filter(s => !s.later), later = steps.filter(s => s.later);
  const li = s => `<li class="cy-st"><div class="cy-st-l">${esc(s.label)}${s.date ? ` · ${dmy(s.date)}` : ''}</div><p>${s.html}</p></li>`;
  if (!st.asof) return `<ol class="cy-story">${steps.map(li).join('')}</ol>`;
  return `<div class="cy-st-g"><div class="cy-st-gh">Đã biết tại ${dmy(D())}</div><ol class="cy-story">${now.map(li).join('')}</ol></div>`
    + (later.length ? `<div class="cy-st-g cy-st-later"><div class="cy-st-gh">Kết quả nhìn lại sau này</div><ol class="cy-story" style="counter-reset:cyst ${now.length}">${later.map(li).join('')}</ol></div>` : '');
}
function s6History(host) {
  const E = evs(), v = V(), Dx = D();
  if (!E.length) { kill(charts.es); host.innerHTML = `<p class="cy-empty">${v.no_phase ? esc(v.op.phase_note) : 'Chưa có sự kiện chuyển chế độ trong dữ liệu của phân ngành này.'}</p>`; return; }
  const k = curEvent(), e = E[k];
  const t0 = Date.parse(E[0].signal_known.slice(0, 4) + '-01-01'), t1 = Date.parse(LATEST), span = t1 - t0 || 1;
  const lanes = {upturn: [], downturn: []};
  const chips = E.map((x, i) => {
    const left = (Date.parse(x.signal_known) - t0) / span * 100, lane = lanes[x.type]; let row = 0; while (lane.some(o => o.row === row && Math.abs(o.left - left) < 7)) row++; lane.push({left, row});
    const after = st.asof && x.signal_known > Dx;
    return `<button type="button" class="cy-ev cy-${x.type}${i === k ? ' on' : ''}${after ? ' cy-after' : ''}" data-ev="${i}" style="left:${left.toFixed(2)}%;--row:${row}" aria-pressed="${i === k}" aria-label="${typeName(x.type)}, ${A_NAME} ngày ${dmy(x.signal_known)}${after ? ', sau ngày đang chọn' : ''}" title="${typeName(x.type)} · ${A_NAME} ${dmy(x.signal_known)}${x.B?.date ? ' · ' + B_NAME + ' ' + dmy(x.B.date) : ''}">${x.type === 'upturn' ? '↑' : '↓'} ${x.signal_known.slice(5, 7)}/${x.signal_known.slice(2, 4)}</button>`;
  }).join('');
  const years = []; for (let y = +E[0].signal_known.slice(0, 4); y <= +LATEST.slice(0, 4); y++) years.push(`<span style="left:${((Date.parse(y + '-01-01') - t0) / span * 100).toFixed(2)}%">${y}</span>`);
  const known = E.filter(x => x.signal_known <= Dx).length;
  const alts = E.map((x, i) => [x, i]).filter(([x, i]) => i !== k && contrary(x));
  const altPick = (alts.filter(([x]) => x.signal_known <= Dx).pop() || alts[alts.length - 1]) || null;
  const S = C.stats(E), rng = s => s.n ? `trung vị ${ppt(s.median)} (từ ${ppt(s.min)} đến ${ppt(s.max)}; ${s.n} sự kiện)` : 'chưa có';
  let detail;
  if (!e) detail = `<div class="cy-evd"><p class="cy-empty">Tại ${dmy(Dx)} chưa có sự kiện nào được biết trong phân ngành này; các mốc mờ trên dải là sự kiện đến sau ngày đang chọn.</p></div>`;
  else {
    const A = e.A || {}, w = e.early_vs_wait, h = e.hold_vs_reduce, fk = e.fin_known_at_A;
    const strat = e.type === 'upturn'
      ? (w ? `<b>Mua sớm tại A hay chờ B</b> (cùng ngày kết thúc ${dmy(w.end)}): mua sớm ${pct(w.early)}, chờ ${pct(w.wait)}, chênh ${ppt(w.diff_pp).replace(/\.$/, '')}. ${w.wait_entry ? `Chiến lược chờ mua ngày ${dmy(w.wait_entry)}.` : 'B không đến trong 6 tháng – giữ tiền cả kỳ (lợi suất tiền 0%).'}` : '<b>Mua sớm hay chờ B:</b> chưa đủ 6 tháng sau A.')
      : (h ? `<b>Giữ rổ hay giảm tỷ trọng</b> (${dmy(h.entry)}–${dmy(h.end)}): giữ ${pct(h.hold)}, giảm về tiền 0%, chênh ${ppt(h.diff_pp)}; VN-Index cùng kỳ ${pct(h.bench)}.` : '<b>Giữ hay giảm tỷ trọng:</b> chưa đủ 6 tháng sau A.');
    const isLatest = st.ev < 0;
    detail = `<div class="cy-evd">
      <div class="cy-evd-h"><span class="cy-tag cy-${e.type}">${typeName(e.type)}</span> <b>Sự kiện ${k + 1}/${E.length}</b>${isLatest ? ` · sự kiện gần nhất ${st.asof ? 'đã biết tại ' + dmy(Dx) : 'trong dữ liệu'}` : ''}</div>
      ${storyHtml(e)}
      <details class="cy-more"><summary>Số chi tiết của sự kiện (1, 3, 6 tháng; ${e.type === 'upturn' ? 'mua sớm hay chờ B' : 'giữ hay giảm tỷ trọng'})</summary>
        <dl class="cy-facts">
          <div><dt>BCTC đã biết tại A</dt><dd>${fk ? `${qLabel(fk.q)}: ${fin(fk.npat_yoy) ? 'LNST mẹ ' + pct(fk.npat_yoy) : 'chưa so được'}` : 'chưa có'}</dd></div>
          <div><dt>Rổ 3 tháng trước A</dt><dd>${A.pre3 ? `${pct(A.pre3.ret)} <small>${ppt(A.pre3.excess_pp)} so VN-Index</small>` : '—'}</dd></div>
        </dl>
        <div class="tbl-wrap cy-scroll"><table class="cy-tbl"><thead><tr><th>Sau ${A_NAME}</th><th>Vào</th><th>Kết thúc</th><th>Rổ (chênh VN-Index)</th><th>VN-Index</th><th>Sụt giảm lớn nhất</th></tr></thead><tbody>${[1, 3, 6].map(n => { const p = A['post' + n]; return `<tr><td>${n} tháng</td><td>${p ? dmy(p.entry) : '—'}</td><td>${p ? dmy(p.end) : '—'}</td><td>${retCell(p)}</td><td>${p ? pct(p.bench) : '—'}</td><td>${p ? pct(p.mdd) : '—'}</td></tr>`; }).join('')}</tbody></table></div>
        <p class="cy-strat">${strat}</p>
        <p class="cy-why">${esc(C.explain(e))}</p>
      </details>
    </div>`;
  }
  const alt = altPick ? (() => { const [x, i] = altPick, p = x.A.post6;
    return `<details class="cy-alt" data-cy5="alt"${ui5.alt ? ' open' : ''}><summary>Xem một lần ngược kỳ vọng</summary><div class="cy-evd cy-alt-b">
      <div class="cy-evd-h"><span class="cy-tag cy-${x.type}">${typeName(x.type)}</span> <b>Sự kiện ${i + 1}/${E.length}</b> · tín hiệu ${x.type === 'upturn' ? 'đi lên mà rổ kém' : 'đi xuống mà rổ vẫn hơn'} VN-Index ${esc(ppAbs(p.excess_pp))} sau 6 tháng${x.signal_known > Dx ? ' · sự kiện đến sau ngày đang chọn' : ''}</div>
      ${storyHtml(x)}<button type="button" class="cy-btn cy-alt-go" data-ev="${i}">Mở sự kiện này</button></div></details>`; })() : '';
  host.innerHTML = `<div class="card cy-card cy-wide" data-block-id="cy-events">
    <div class="chart-title">Các lần chuyển chế độ của ${esc(String(v.op.label).replace(/^./, c => c.toLowerCase()))}: tín hiệu, xác nhận lợi nhuận, kết quả cổ phiếu</div>
    <div class="chart-sub">${esc(v.op.scope)} (pha) · rổ ${v.tickers.length} mã, BCTC ${v.fin_tickers.length} mã · mỗi mốc là ngày <b>${A_NAME}</b> (↑ đi lên, ↓ đi xuống); chạm một mốc để xem câu chuyện và đặt "Tại thời điểm" về ngày đó${st.asof ? ` · ${known}/${E.length} sự kiện đã biết tại ${dmy(Dx)}, mốc mờ là sự kiện đến sau` : ''}</div>
    <div class="cy-tl" role="group" aria-label="Dòng thời gian sự kiện: ${A_NAME}"><div class="cy-tl-in"><div class="cy-tl-axis">${years.join('')}</div>${chips}</div></div>
    <details class="cy-more cy-story-d" data-cy5="story"${ui5.story ? ' open' : ''}><summary>Câu chuyện sự kiện đang chọn: A tín hiệu sản lượng → B xác nhận lợi nhuận → kết quả 6 tháng</summary>
    ${detail}
    ${alt}</details>
    <p class="cy-stat"><b>Mẫu nhỏ, xem từng trường hợp; không đọc thành xác suất.</b> Sau tín hiệu đi lên, rổ chênh VN-Index 6 tháng: ${rng(S.upExcess6)}; mua sớm trừ chờ B: ${rng(S.earlyMinusWait)}. Sau tín hiệu đi xuống, rổ chênh VN-Index 6 tháng: ${rng(S.downExcess6)}.${st.asof ? ` <span class="cy-st-note">Tính trên cả ${S.n} sự kiện đến nay, tức là kết quả nhìn lại sau ${dmy(Dx)}.</span>` : ''}</p>
    <details class="cy-hist" data-cy5="hist"${ui5.hist ? ' open' : ''}><summary>Xem toàn bộ bảng lịch sử (${S.n} sự kiện)</summary>
    <div class="chart-sub">${S.n} sự kiện của ${esc(v.label.toLowerCase())}: ${S.up} đi lên, ${S.down} đi xuống · lợi suất rổ tính từ phiên đầu tiên sau A; số nhỏ dưới mỗi ô = rổ – VN-Index (đ.p.)${st.asof ? ` · dòng mờ: sự kiện đến sau ${dmy(Dx)}` : ''} · chạm một dòng để mở câu chuyện</div>
    <div class="tbl-wrap cy-scroll"><table class="cy-tbl cy-all"><thead><tr><th>#</th><th>Loại</th><th>Tháng đầu</th><th>${A_NAME}</th><th>${B_NAME}</th><th>3T trước A</th><th>Sau 1T</th><th>Sau 3T</th><th>Sau 6T</th><th>Sụt giảm 6T</th><th>Sớm – chờ / giữ</th></tr></thead><tbody>${E.map((x, i) => {
      const p6 = x.A?.post6, sw = x.type === 'upturn' ? (x.early_vs_wait ? ppt(x.early_vs_wait.diff_pp) : '—') : (x.hold_vs_reduce ? 'giữ ' + pct(x.hold_vs_reduce.hold) : '—');
      const ex = p => p && fin(p.excess_pp) ? `${pct(p.ret)}<small>${ppt(p.excess_pp)}</small>` : '<span class="cy-na">—</span>';
      const lag = x.B?.date && fin(x.B.lag_days) && x.B.lag_days < 0 ? `<small>báo trước ${-x.B.lag_days} ngày</small>` : '';
      const bCell = x.B?.date ? dmy(x.B.date) + lag : `<span class="cy-na">${esc(x.B?.pending ? 'chờ BCTC ' + qLabel(x.B.q) : /Ngoài phạm vi/.test(x.B?.status || '') ? 'ngoài phạm vi BCTC' : /Không xác nhận/.test(x.B?.status || '') ? 'không xác nhận trong 4 quý' : 'không có')}</span>`;
      return `<tr class="${i === k ? 'on' : ''}${st.asof && x.signal_known > Dx ? ' cy-after' : ''}" data-ev="${i}" tabindex="0"><td>${i + 1}</td><td><span class="cy-tag cy-${x.type}">${typeName(x.type)}</span></td><td>${mLabel(x.first_period)}</td><td>${dmy(x.signal_known)}</td><td>${bCell}</td><td>${ex(x.A?.pre3)}</td><td>${ex(x.A?.post1)}</td><td>${ex(x.A?.post3)}</td><td>${ex(p6)}</td><td>${p6 ? pct(p6.mdd) : '—'}</td><td>${sw}</td></tr>`;
    }).join('')}</tbody></table></div></details>
    <div class="pw-src">Nguồn: ${esc(v.op.source)}; ${esc(finSrc())}; ${esc(SRC.px)}; tự tính</div>
  </div>`;
  host.querySelectorAll('details[data-cy5]').forEach(d => d.addEventListener('toggle', () => { ui5[d.dataset.cy5] = d.open; }));
  host.querySelectorAll('[data-ev]').forEach(n => { const go = () => selectEvent(+n.dataset.ev, 'A'); n.addEventListener('click', go); if (n.tagName === 'TR') n.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }); });
  s6Research(host);
}

/* ---------- 06 (tiếp): nghiên cứu lịch sử từ engine (event study, điều chỉnh, độ nhạy, độ trễ, chi tiết) ---------- */
const ES_X = [-6, -3, -1, 0, 1, 3, 6, 12];
const med = xs => C.median(xs.filter(fin));
function esRows(Dx) {
  const R = RV(); if (!R?.event_study?.rows) return [];
  return R.event_study.rows.filter(r => !st.asof || r.A <= Dx);
}
function esPath(r, kind) {
  return ES_X.map(x => {
    if (x === 0) return 0;
    const w = r.w?.[x]; if (!w) return null;
    const y = kind === 'abs' ? w.absolute : w.abnormal; if (!fin(y)) return null;
    // cửa sổ trước A đo từ −k đến A: quy về mốc A = 0
    if (x < 0) return kind === 'abs' ? (1 / (1 + y) - 1) * 100 : -y * 100;
    return y * 100;
  });
}
function eventStudyCard(grid, Dx) {
  const rows = esRows(Dx), kind = ui6.es;
  const up = rows.filter(r => r.direction === 'up'), dn = rows.filter(r => r.direction === 'down');
  const later = st.asof ? rows.filter(r => C.addMonthsDate(r.entry || r.A, 12) > Dx).length : 0;
  const c = dcard('cy-s6-es', 'Quanh mốc A, rổ thường đi thế nào?', `Rổ tỷ trọng đều price return · X = tháng so với A (A = 0) · ${kind === 'abs' ? 'lợi suất tích lũy (%)' : 'abnormal tích lũy (đ.p., đã trừ β × VN-Index)'} · ${rows.length} sự kiện (${up.length} lên, ${dn.length} xuống)`, `${SRC.px}; tự tính`,
    `${up.length < 5 || dn.length < 5 ? '<b>Mẫu nhỏ, xem từng sự kiện</b> (đường mờ); trung vị chỉ để định hướng, không đọc thành xác suất. ' : ''}Các cửa sổ 6 và 12 tháng của những sự kiện gần nhau chồng lấn nên không độc lập.${st.asof ? ` Chỉ gồm sự kiện có A ≤ ${dmy(Dx)} (đã biết lúc đó); ${later} sự kiện có phần sau A kết thúc sau ngày này: đoạn đó là kết quả nhìn lại sau này.` : ''}`,
    'đường mờ là từng sự kiện, đường đậm là trung vị của tín hiệu đi lên (xanh ngọc) và đi xuống (tím); đoạn trước 0 cho biết rổ đã đi thế nào trước khi tín hiệu xuất hiện.');
  grid.append(c);
  const ctl = el('div', 'cy-ctl', `<div class="cy-pills cy-seg" role="group" aria-label="Thước đo"><button type="button" data-k="abs" aria-pressed="${kind === 'abs'}">Lợi suất tích lũy</button><button type="button" data-k="ab" aria-pressed="${kind === 'ab'}">Abnormal tích lũy</button></div>`);
  c.querySelector('.chart-sub:not(.cy-howto)').after(ctl);
  ctl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.k === ui6.es) return; ui6.es = b.dataset.k; const g = c.parentNode, nx = c.nextSibling; c.remove(); eventStudyCard(g, Dx); g.insertBefore(g.lastChild, nx); });
  const host = c.querySelector('.cy-host');
  if (!rows.length) { host.innerHTML = '<p class="cy-empty">Chưa có sự kiện đã biết tại thời điểm đang chọn.</p>'; return; }
  const ds = [], pt = (ys) => ES_X.map((x, i) => ({x, y: ys[i]})).filter(p => fin(p.y));
  rows.forEach(r => { const col = r.direction === 'up' ? COL.up : COL.down; ds.push({type: 'line', label: `${r.direction === 'up' ? '↑' : '↓'} A ${dmy(r.A)}`, data: pt(esPath(r, kind)), borderColor: hexA(col, 0.28), backgroundColor: hexA(col, 0.28), borderWidth: 1.2, pointRadius: 1.5, tension: 0}); });
  [[up, COL.up, 'Trung vị tín hiệu đi lên'], [dn, COL.down, 'Trung vị tín hiệu đi xuống']].forEach(([g, col, lab]) => { if (!g.length) return; const P = g.map(r => esPath(r, kind)); ds.push({type: 'line', label: `${lab} (n=${g.length})`, data: pt(ES_X.map((_, i) => med(P.map(p => p[i])))), borderColor: col, backgroundColor: col, borderWidth: 3, pointRadius: 3, tension: 0}); });
  const opts = baseOpts([], {unit: kind === 'abs' ? '%' : 'đ.p.', digits: 0, mode: 'nearest', cb: {title: it => { const x = it[0]?.raw?.x; return x === 0 ? 'Mốc A' : `Tháng ${sg(x, 0)} so với A`; }, label: x => `${x.dataset.label}: ${sg(x.raw.y, 1)}${kind === 'abs' ? '%' : ' đ.p.'}`}});
  opts.scales.x = {type: 'linear', min: -6, max: 12, grid: {color: g => g.tick.value === 0 ? '#475569' : '#EEF0F6'}, border: {color: '#D6DDE8'}, ticks: {stepSize: 3, color: '#475569', font: {size: 12, weight: '600'}, callback: v => v === 0 ? 'A' : sg(v, 0)}, title: {display: true, text: 'tháng so với A', color: '#64748B', font: {size: 11.5, weight: '600'}}};
  opts.interaction = {mode: 'nearest', intersect: false};
  mk(host, {type: 'line', data: {datasets: ds}, options: opts, aria: 'Event study quanh mốc A'}, charts.es, null, 300);
}
function adjCard(grid, Dx) {
  const R = RV(), on = (R.old_vs_new || []).filter(r => !st.asof || r.A <= Dx);
  const K = [['new_price_ret', 'Rổ đều · price return'], ['new_total_ret', 'Rổ đều · total return'], ['liq_price_ret', 'Rổ lọc thanh khoản · price'], ['new_abnormal', 'Abnormal (đã trừ β × VN-Index)'], ['new_net', 'Net sau chi phí giao dịch']];
  const g = t => on.filter(r => (r.type === 'upturn') === (t === 'up'));
  const c = dcard('cy-s6-adj', '6 tháng sau A, kết quả thay đổi thế nào theo cách đo?', `Trung vị theo chiều tín hiệu (%), ${on.length} sự kiện · mỗi cột là một định nghĩa riêng, không cộng trừ với nhau`, `${SRC.px}; tự tính`,
    `Price return: giá điều chỉnh chia tách/thưởng/quyền, không cộng cổ tức. Total return: cộng cổ tức tiền tái đầu tư (không so với VN-Index). Rổ lọc thanh khoản: chỉ mã đạt chuẩn GTGD, phần còn lại tiền mặt 0% (thường không đại diện). Abnormal: lợi suất − β × VN-Index, β ước lượng trước A. Net: price return trừ phí, thuế, nửa spread theo giả định. ${on.length < 10 ? '<b>Mẫu nhỏ, không đọc thành xác suất.</b>' : ''}${st.asof ? ` Chỉ gồm sự kiện có A ≤ ${dmy(Dx)}; kết quả 6 tháng kết thúc sau ngày này (${on.filter(r => C.addMonthsDate(r.A, 6) > Dx).length} sự kiện) là nhìn lại sau này.` : ''}`,
    'so các cột của cùng một chiều tín hiệu để thấy kết quả nhạy thế nào với cách đo.');
  grid.append(c);
  const up = g('up'), dn = g('down');
  mountLine(c, K.map(k => k[1]), [{name: `Tín hiệu đi lên (n=${up.length})`, color: COL.up, values: K.map(([k]) => p100(med(up.map(r => r[k]))))}, {name: `Tín hiệu đi xuống (n=${dn.length})`, color: COL.down, values: K.map(([k]) => p100(med(dn.map(r => r[k]))))}],
    {unit: '%', digits: 1, native: 'bar', zero: true, time: false, aria: 'Hiệu suất 6 tháng sau A theo cách đo'});
}
function sensCard(grid) {
  const S = RV()?.sensitivity;
  const c = el('div', 'card cy-card cy-dcard'); c.dataset.blockId = 'cy-s6-sens'; grid.append(c);
  if (!S) { c.innerHTML = `<div class="chart-title">Độ nhạy theo ngưỡng thanh khoản</div><p class="cy-empty">Chỉ tính cho Thủy điện và Toàn ngành (chạy lưới tham số tốn thời gian).</p>`; return; }
  const ix = Object.fromEntries(S.cols.map((k, i) => [k, i])), seen = new Set();
  const rows = S.rows.filter(r => r[ix.lookback] === 60 && r[ix.rebalance] === 'Q').filter(r => { const k = r[ix.threshold] + r[ix.weighting]; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a[ix.weighting].localeCompare(b[ix.weighting]) || a[ix.threshold] - b[ix.threshold]);
  const N = RV().tickers.length;
  c.innerHTML = `<div class="chart-title">Đổi ngưỡng lọc thanh khoản, rổ còn bao nhiêu mã và lợi suất ra sao?</div>
    <div class="chart-sub">Rổ lọc thanh khoản, cửa sổ ${dmy(S.window[0])}–${dmy(S.window[1])} · trung vị GTGD 60 phiên, tái cân bằng quý · price return so VN-Index (${pct(rows[0]?.[ix.bench])}) · không chọn cấu hình "tốt nhất"${st.asof ? ' · cửa sổ cố định theo dữ liệu mới nhất, không theo "Tại thời điểm"' : ''}</div>
    <div class="tbl-wrap cy-scroll"><table class="cy-tbl cy-mini"><thead><tr><th>Ngưỡng</th><th>Trọng số</th><th>Lợi suất rổ</th><th>So VN-Index</th><th>Số mã đạt (ít nhất / bình quân)</th><th>Tiền mặt bình quân</th><th>Đại diện?</th></tr></thead><tbody>
    ${rows.map(r => { const nr = r[ix.not_representative] || r[ix.n_eligible_min] < NR; return `<tr><td>${nf(r[ix.threshold] / 1e9, 1)} tỷ</td><td>${r[ix.weighting] === 'ew' ? 'đều' : 'vốn hóa'}</td><td>${pct(r[ix.ret])}</td><td>${nr ? '<span class="cy-na">không kết luận</span>' : ppt(r[ix.excess_pp])}</td><td>${r[ix.n_eligible_min]} / ${nf(r[ix.n_eligible_avg], 1)} trên ${N}</td><td>${nf(r[ix.cash_avg] * 100, 0)}%</td><td>${nr ? `Không (&lt; ${NR} mã)` : 'Có'}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="cy-note">Khi có dưới ${NR} mã đạt, phần lớn rổ là tiền mặt 0%: lợi suất gần 0 phản ánh tiền mặt, không phải cổ phiếu.</p><div class="pw-src">Nguồn: ${esc(SRC.px)}; khớp lệnh VNDirect; tự tính</div>`;
}
function lagCard(grid, Dx) {
  const E = evs().map((e, i) => [e, i]).filter(([e]) => e.B?.date && fin(e.B.lag_days) && (!st.asof || e.B.date <= Dx));
  const c = dcard('cy-s6-lag', 'Từ tín hiệu sản lượng (A) đến xác nhận lợi nhuận (B) mất bao lâu?', `Số ngày từ A đến B từng sự kiện · ${E.length} sự kiện có B${st.asof ? ` đã biết tại ${dmy(Dx)}` : ''}`, `${V().op.source}; ${finSrc()}; tự tính`,
    E.length ? `Trung vị ${nf(med(E.map(([e]) => e.B.lag_days)), 0)} ngày. Số âm: BCTC đã cho thấy chiều lợi nhuận trước khi sản lượng chuyển chiều.` : '', 'mỗi cột là một sự kiện (↑ đi lên, ↓ đi xuống, tháng/năm của A).');
  grid.append(c);
  if (!E.length) { c.querySelector('.cy-host').innerHTML = '<p class="cy-empty">Chưa có sự kiện có xác nhận lợi nhuận.</p>'; return; }
  mountLine(c, E.map(([e]) => `${e.type === 'upturn' ? '↑' : '↓'} ${e.signal_known.slice(5, 7)}/${e.signal_known.slice(2, 4)}`), [{name: 'Số ngày A → B', color: COL.basket, values: E.map(([e]) => e.B.lag_days)}], {unit: 'ngày', digits: 0, native: 'bar', zero: true, time: false, aria: 'Độ trễ A đến B'});
}
const STRAT = [['buy_hold', 'Mua và giữ'], ['after_A', 'Mua sau A'], ['after_B', 'Mua sau B'], ['after_A_liquid', 'Sau A, rổ lọc thanh khoản'], ['after_A_confirm', 'Sau A, xác nhận giá & thanh khoản']];
function researchDetails() {
  const R = RV(), li = a => (a || []).map(t => `<li>${esc(t)}</li>`).join(''), pc = x => fin(x) ? pct(x) : '—';
  const st1 = STRAT.filter(([k]) => R.strategies?.[k]?.metrics).map(([k, n]) => { const m = R.strategies[k].metrics; return `<tr><th scope="row">${n}</th><td>${pc(m.gross?.mean)}</td><td>${pc(m.gross?.median)}</td><td>${pc(m.net?.median)}</td><td>${pc(m.mdd)}</td><td>${pc(m.vol_annual)}</td><td>${fin(m.sharpe) ? nf(m.sharpe, 2) : '—'}</td><td>${fin(m.abnormal_pos_share) ? nf(m.abnormal_pos_share * 100, 0) + '%' : '—'}</td><td>${m.n_trades}</td><td>${fin(m.coverage) ? nf(m.coverage * 100, 0) + '%' : '—'}</td></tr>`; }).join('');
  const cap = R.capacity, ci = cap ? Object.fromEntries(cap.cols.map((k, i) => [k, i])) : {};
  const capRows = cap ? cap.rows.filter(r => r[ci.participation] === 0.1) : [];
  const ps = R.phase_sensitivity, sv = RS.survivorship, dq = RS.data_quality?.tickers || {};
  return `<details class="cy-more cy-rdet"><summary>Chi tiết nghiên cứu: chiến lược, capacity, cách đo cũ và mới, độ nhạy pha, thiên lệch sống sót, chất lượng dữ liệu, giả định</summary>
  <p class="cy-stat"><b>Mẫu nhỏ, không đọc thành xác suất.</b> Cửa sổ 6–12 tháng của các sự kiện gần nhau chồng lấn nên không độc lập; kết quả là mô tả lịch sử, không khuyến nghị.</p>
  ${st1 ? `<h4>Chiến lược (rổ tỷ trọng đều price return, so VN-Index)</h4><div class="tbl-wrap cy-scroll"><table class="cy-tbl cy-mini"><thead><tr><th>Chiến lược</th><th>Lợi suất/lệnh bình quân</th><th>Trung vị</th><th>Net trung vị</th><th>Sụt giảm lớn nhất</th><th>Biến động năm</th><th>Sharpe (Rf=0)</th><th>Tỷ lệ abnormal dương</th><th>Số lệnh</th><th>Độ phủ</th></tr></thead><tbody>${st1}</tbody></table></div>` : ''}
  ${capRows.length ? `<h4>Capacity (tham gia 10% GTGD phiên, ${dmy(capRows[0][ci.entry])}–${dmy(capRows[0][ci.exit])})</h4><div class="tbl-wrap cy-scroll"><table class="cy-tbl cy-mini"><thead><tr><th>Rổ</th><th>Vốn</th><th>Phiên mua xong</th><th>Phiên bán xong</th><th>Tỷ lệ khớp mua</th><th>Gross</th><th>Net</th><th>Chi phí</th></tr></thead><tbody>${capRows.map(r => `<tr><td>${r[ci.basket] === 'ew_price' ? 'Đều' : 'Lọc thanh khoản'}</td><td>${nf(r[ci.aum] / 1e9, 0)} tỷ</td><td>${r[ci.sessions_to_complete_buy] ?? '—'}</td><td>${r[ci.sessions_to_complete_sell] ?? '—'}</td><td>${fin(r[ci.fill_ratio_buy]) ? nf(r[ci.fill_ratio_buy] * 100, 0) + '%' : '—'}</td><td>${pc(r[ci.gross])}</td><td>${pc(r[ci.net])}</td><td>${pc(r[ci.cost_total_pct])}</td></tr>`).join('')}</tbody></table></div>${R.capacity_flags?.length ? `<p class="cy-foot">${esc(R.capacity_flags.join('; '))}.</p>` : ''}` : ''}
  ${R.old_vs_new?.length ? `<h4>Cách đo cũ (giá điều chỉnh cổ tức) và mới, 6 tháng sau A</h4><div class="tbl-wrap cy-scroll"><table class="cy-tbl cy-mini"><thead><tr><th>A</th><th>Loại</th><th>Cũ: lợi suất</th><th>Cũ: chênh VN-Index</th><th>Mới: price</th><th>Mới: total</th><th>Mới: price − VN-Index</th><th>Abnormal</th><th>Net</th><th>Lọc thanh khoản</th></tr></thead><tbody>${R.old_vs_new.map(r => `<tr><td>${dmy(r.A)}</td><td>${typeName(r.type)}</td><td>${pc(r.old_ret_adclose)}</td><td>${ppt(r.old_excess_pp)}</td><td>${pc(r.new_price_ret)}</td><td>${pc(r.new_total_ret)}</td><td>${ppt(r.new_raw_relative_pp)}</td><td>${pc(r.new_abnormal)}</td><td>${pc(r.new_net)}</td><td>${pc(r.liq_price_ret)}</td></tr>`).join('')}</tbody></table></div>` : ''}
  ${ps?.rows?.length ? `<h4>Độ nhạy định nghĩa pha</h4><p class="cy-foot">${esc(ps.note || '')} Mặc định: cửa sổ ${ps.default.window} tháng, vùng trung tính ±${nf(ps.default.band * 100, 0)}%, xác nhận ${ps.default.confirm} tháng (${ps.n_default_signals} tín hiệu).</p><div class="tbl-wrap cy-scroll"><table class="cy-tbl cy-mini"><thead><tr><th>Cửa sổ</th><th>Vùng</th><th>Xác nhận</th><th>Số tín hiệu (lên/xuống)</th><th>Trùng chế độ với mặc định</th><th>Trùng tín hiệu mặc định</th><th>Độ trễ trung vị</th></tr></thead><tbody>${ps.rows.map(r => `<tr${r.is_default ? ' class="on"' : ''}><td>${r.window} tháng</td><td>±${nf(r.band * 100, 0)}%</td><td>${r.confirm}</td><td>${r.n_signals} (${r.n_up}/${r.n_down})</td><td>${fin(r.regime_agreement) ? nf(r.regime_agreement * 100, 0) + '%' : '—'}</td><td>${fin(r.default_signal_match) ? nf(r.default_signal_match * 100, 0) + '%' : '—'}</td><td>${r.median_lag_months ?? '—'} tháng</td></tr>`).join('')}</tbody></table></div>` : ''}
  ${sv?.rows?.length ? `<h4>Thiên lệch sống sót (Toàn ngành, có/không gồm ${sv.delisted.length} mã đã hủy niêm yết)</h4><div class="tbl-wrap cy-scroll"><table class="cy-tbl cy-mini"><thead><tr><th>Cửa sổ</th><th>Không gồm mã hủy</th><th>Có gồm mã hủy</th><th>Chênh</th><th>Lọc thanh khoản: không gồm / có gồm</th></tr></thead><tbody>${sv.rows.map(r => `<tr><td>${esc(r.window.replace('since_', 'từ '))}</td><td>${pc(r.without_delisted)}</td><td>${pc(r.with_delisted)}</td><td>${ppt(r.diff_pp)}</td><td>${pc(r.liq_filtered_without)} / ${pc(r.liq_filtered_with)}</td></tr>`).join('')}</tbody></table></div><p class="cy-foot">${esc(sv.note || '')}</p>` : ''}
  <h4>Chất lượng dữ liệu sự kiện quyền (mã trong ${esc(V().label.toLowerCase())})</h4><div class="tbl-wrap cy-scroll"><table class="cy-tbl cy-mini"><thead><tr><th>Mã</th><th>Sự kiện có nguồn</th><th>Suy từ adClose (tiền / cổ phiếu)</th><th>Lệch lũy kế total tự dựng − adClose</th></tr></thead><tbody>${R.tickers.filter(t => dq[t]).map(t => `<tr><td>${t}</td><td>${dq[t].n_known_events}</td><td>${dq[t].n_inferred} (${dq[t].n_inferred_cash} / ${dq[t].n_inferred_bonus})</td><td>${ppt(dq[t].crosscheck?.cum_diff_pp, 2)}</td></tr>`).join('')}</tbody></table></div>
  <h4>Giả định</h4><ul>${li(Object.values(RS.assumptions || {}))}<li>${esc(RS.cost_note || '')}</li>${li(RS.notes)}</ul>
  <p class="cy-foot">Dữ liệu nghiên cứu dựng ${dmy((RS.built_at || '').slice(0, 10))}, giá tới ${dmy(RS.asof)}.</p></details>`;
}
function s6Research(box) {
  kill(charts.es);
  const R = RV(); if (!R) return;
  const Dx = D(), g = el('div', 'cy-grid2'); box.append(g);
  const safe = (n, f) => { try { f(); } catch (e) { console.error('[power-cycle] s6 ' + n, e); } };
  safe('es', () => eventStudyCard(g, Dx));
  safe('adj', () => adjCard(g, Dx));
  safe('sens', () => sensCard(g));
  safe('lag', () => lagCard(g, Dx));
  safe('det', () => box.append(el('div', '', researchDetails())));
}

/* ---------- 07. Dữ liệu và phương pháp ---------- */
function s7(host) {
  const v = V(), ops = v.op.rows, conv = P.meta?.conventions || [];
  const li = a => a.map(t => `<li>${esc(t)}</li>`).join('');
  const miss = ops.filter(r => r.flag).map(r => `${mLabel(r.p)}: ${r.flag}`);
  const noKnown = v.fin.filter(r => !r.known).map(r => qLabel(r.q));
  const comp = window.POWER_FIN?.companies || [], mixed = comp.filter(c => c.mixed && ORDER.some(k => P.views[k].fin_tickers?.includes(c.ticker)));
  const outside = comp.filter(c => c.group === 'diversified').map(c => c.ticker);
  host.innerHTML = `<div class="cy-m-grid">
    <div><h4>Công thức pha</h4><ul>
      <li>Tăng trưởng (Growth) = tổng sản lượng 3 tháng / tổng đúng 3 tháng cùng kỳ năm trước − 1; hai cửa sổ phải đủ số.</li>
      <li>Thay đổi (Acceleration) = Growth tháng này − Growth tháng trước (đ.p.).</li>
      <li>Growth ≥ 0 và nhanh lên: Mở rộng; ≥ 0 và chậm lại: Giảm tốc; &lt; 0 và thu hẹp: Phục hồi; &lt; 0 và sâu hơn: Suy giảm. Vùng trung tính: |Growth| &lt; ${nf((CFG.band_g ?? 0.01) * 100, 0)}% và |thay đổi| &lt; ${nf((CFG.band_d ?? 0.01) * 100, 0)} đ.p. là Chưa rõ pha.</li>
      <li>Chế độ (cải thiện = Phục hồi/Mở rộng; suy yếu = Giảm tốc/Suy giảm) chỉ đổi khi giữ ${CFG.confirm || 2} tháng liên tiếp; ngày tín hiệu = ngày số tháng thứ hai được biết.</li>
      ${P.views.re ? `<li>Điện gió &amp; mặt trời: ${esc(P.views.re.op.phase_note || '')}</li>` : ''}</ul>
      <h4>Ngày biết dữ liệu</h4><ul>
      <li>${esc(v.op.label)}: ${esc(v.op.source)}. ${esc(v.op.note)}</li>
      ${st.view === 'all' ? '' : '<li>Toàn ngành dùng điện sản xuất của Cục Thống kê (GSO); ngày biết theo quy ước ngày 6 tháng sau.</li>'}
      <li>Một quý BCTC được coi là đã biết khi ≥${nf((CFG.fin_cov ?? 0.7) * 100, 0)}% số mã trong mẫu đã có số; ngày biết = ngày WiData nạp số lần đầu (cận trên).</li>
      <li>Chuỗi không có ngày công bố riêng (ONI, giá nhiên liệu, IIP, JKM) chỉ lấy tháng đã kết thúc trước thời điểm đang chọn.</li></ul>
      ${miss.length ? `<p><b>Kỳ thiếu hoặc không đủ:</b> ${esc(miss.slice(0, 12).join('; '))}${miss.length > 12 ? ` … (${miss.length} kỳ)` : ''}.</p>` : ''}
      ${noKnown.length ? `<p><b>Quý thiếu ngày công bố</b> (không dùng khi chọn thời điểm, không tính lợi suất B): ${esc(noKnown.join(', '))}.</p>` : ''}</div>
    <div><h4>Ghép nguồn sản lượng</h4><ul>
      <li>Thủy điện, than, khí: bản tin ngày EVN khi đủ ≥70% số ngày ở cả hai năm; trước đó số tháng trong báo cáo tình hình hoạt động EVN (ghi trực tiếp hoặc hiệu lũy kế). Hai năm của một phép so luôn cùng nguồn.</li>
      <li>Toàn ngành: điện sản xuất GSO (tháng 1/2018–2023 bị loại vì lệch tổng quý; cửa sổ kết thúc tháng 3 dùng số Q1).</li></ul>
      <h4>Mã trong ${esc(v.label.toLowerCase())}</h4><p>Rổ giá (${v.tickers.length}): ${esc(v.tickers.join(', '))}.</p><p>Mẫu tài chính (${v.fin_tickers.length}): ${esc(v.fin_tickers.join(', '))}${v.fin_excluded.length ? `. Không cộng công ty con khi công ty mẹ cùng mẫu: ${esc(v.fin_excluded.map(x => x.ticker + ' (thuộc ' + x.parent + ')').join(', '))}` : ''}.</p>
      <h4>Giới hạn</h4><ul>
      ${mixed.length ? `<li>Doanh nghiệp nhiều công nghệ dùng lợi nhuận hợp nhất làm đại diện một phân ngành: ${esc(mixed.map(c => `${c.ticker} (${c.note})`).join('; '))}.</li>` : ''}
      ${outside.length ? `<li>${esc(outside.join(', '))} (đa ngành) không vào phân ngành nào; REE hợp nhất VSH từ Q2/2021 nên không cộng cùng VSH.</li>` : ''}
      <li>Chống đếm trùng: POW ⊃ NT2, PGV ⊃ BTP (cộng gộp bỏ công ty con; rổ giá vẫn gồm cả hai).</li>
      <li>Rổ hồi cứu theo danh sách mã hiện tại: không có mã đã hủy niêm yết → thiên lệch sống sót.</li>
      <li>Giá cổ phiếu là giá điều chỉnh cổ tức (adClose), VN-Index là chỉ số giá: chênh so thị trường nghiêng có lợi cho rổ khoảng bằng tỷ suất cổ tức; chưa điều chỉnh beta.</li>
      <li>Doanh thu nhóm và sản lượng hệ thống khác phạm vi: không suy giá bán điện từ hai chuỗi này.</li></ul></div>
    <div><h4>Quy ước của engine</h4><ul>${li(conv)}</ul>
      <h4>Nguồn</h4><ul>${Object.values(P.meta?.sources || {}).map(t => `<li>${esc(t)}</li>`).join('')}<li>Bản tin ngày EVN, ONI (NOAA CPC), LNG JKM (${esc(SD.lng_jkm_history?.source_name || 'Yahoo Finance')}), FMP (PGV IR): dữ liệu đã nạp trên trang Điện.</li></ul>
      <p>Dữ liệu dựng ${esc(dmy((P.built_at || '').slice(0, 10)))}. Pha và sự kiện tính sẵn bởi build_power_cycle.py; trang chỉ lọc theo ngày, đổi gốc và vẽ.</p>
      <p><button type="button" class="cy-btn" data-cy="csv">Xuất CSV</button> <small>Vận hành, tài chính, giá rổ và VN-Index theo phiên, sự kiện của phân ngành đang chọn.</small></p></div>
  </div>`;
  host.querySelector('[data-cy="csv"]').addEventListener('click', downloadCsv);
}
function downloadCsv() {
  const text = C.csv(P, st.view), blob = new Blob(['﻿' + text], {type: 'text/csv;charset=utf-8'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `chu-ky-nganh-dien-${st.view}-${(P.built_at || '').slice(0, 10)}.csv`;
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ---------- dựng ---------- */
function render() {
  if (!root) return;
  const q = k => root.querySelector(`[data-cy="${k}"]`);
  q('views').querySelectorAll('button').forEach(b => { const on = b.dataset.view === st.view; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('active', on); });
  q('range').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.range === st.range)));
  q('date').value = D(); q('now').disabled = !st.asof;
  const note = q('asofnote'); note.hidden = !st.asof;
  if (st.asof) note.innerHTML = `<b>Đang xem tại thời điểm ${dmy(st.asof)}.</b> Mục 01–04 chỉ dùng số đã công bố tới ngày này (mục 01 tách riêng kết quả nhìn lại sau này); mục 05 và 06 hiện cả diễn biến sau đó để đối chiếu (vùng xám trên chart giá).`;
  kill(charts.pm); kill(charts.ss);
  const S = s1(q('s1'));
  q('asof').textContent = `${st.asof ? 'Dữ liệu đã biết tại ' + dmy(st.asof) : 'Dữ liệu mới nhất'}: vận hành ${mLabel(S.dates.op)} · BCTC ${qLabel(S.dates.fin)} · giá ${dmy(S.dates.price)}`;
  try { s3(q('s3')); } catch (e) { console.error('[power-cycle] s3', e); }
  try { s4(q('s4')); } catch (e) { console.error('[power-cycle] s4', e); }
  try { s2(q('s2')); } catch (e) { console.error('[power-cycle] s2', e); }  // sau 03/04 để biết chip nào có chart
  try { s5Stock(q('s5')); } catch (e) { console.error('[power-cycle] s5', e); }
  try { s6History(q('s6')); } catch (e) { console.error('[power-cycle] s6', e); }
  try { s7(q('s7')); } catch (e) { console.error('[power-cycle] s7', e); }
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
}
function build() {
  const pane = document.getElementById('pane-mt15'); if (!pane || built) return;
  built = true; pane.append(skeleton()); readUrl(); render();
}
function onShow() {
  const pane = document.getElementById('pane-mt15'); if (!pane || pane.hidden) return;
  const key = location.search;
  if (!built) { build(); lastKey = key; return; }
  if (key !== lastKey) { lastKey = key; readUrl(); render(); }
}

/* ---------- thẻ tóm tắt ở Bức tranh ngành › 01 Toàn hệ thống ---------- */
function summaryCard() {
  const S = C.summary(P, 'all'); if (!S) return null;
  const o = S.op, f = S.fin, r = S.px.r6 || S.px.r3, n = S.px.r6 ? 6 : 3, rv = C.relView(r), t = C.pxVerdict(r);
  const sec = el('section', 'pp-cycle-sum'); sec.setAttribute('aria-label', 'Chu kỳ ngành – tóm tắt');
  sec.innerHTML = `<div class="cys-k">Chu kỳ ngành · Toàn ngành</div><div class="cys-items">
    <div><small>Pha vận hành · ${o ? mLabel(o.row.p) : '—'}</small><b>${esc(o?.phaseLabel || '—')}</b><span>${o ? `Điện sản xuất toàn quốc, 3 tháng so cùng kỳ ${pct(o.row.g3)}; chế độ đã xác nhận: ${regText(o.regime)}` : ''}</span></div>
    <div><small>Xác nhận lợi nhuận · ${f ? qLabel(f.row.q) : '—'}</small><b>${esc(f ? (f.row.phase === 'unclear' ? 'Chưa rõ' : f.phaseLabel) : '—')}</b><span>${f ? `${esc(finShort(f.row))}, cùng mẫu ${f.coverage} mã; ${f.regime && o?.regime ? (f.regime === o.regime ? 'cùng chiều vận hành' : 'ngược chiều vận hành') : ''}` : ''}</span></div>
    <div><small>Rổ ${S.tickers.length} mã so VN-Index · ${n} tháng</small><b>${rv ? esc(rv.excess) : '—'}</b><span>${rv ? `${esc(t.text)}: rổ ${esc(rv.ret)}, VN-Index ${esc(rv.bench)} (${dmy(r.start)}–${dmy(r.end)})` : ''}</span></div>
  </div><button type="button" class="cys-go">Xem chu kỳ ngành →</button>`;
  sec.querySelector('.cys-go').addEventListener('click', () => open('all'));
  return sec;
}
function open(view) {
  const u = new URL(location.href); u.searchParams.set('cy', view || 'all'); u.searchParams.delete('ev'); u.searchParams.delete('asof');
  history.pushState({cy: view || 'all'}, '', u.pathname + u.search + '#mt15');
  window.showMajorTab?.('mt15'); window.scrollTo({top: 0, behavior: 'instant'}); onShow();
}

window.PowerCycle = {summaryCard, open, csv: () => C.csv(P, st.view), state: st, render: () => render(), select: selectEvent, setAsof: d => setAsof(d, true), setView: v => { if (hasContent(v)) { st.view = v; st.ev = -1; st.q = null; writeUrl(false); render(); } },
  // HOOK cho mục 05/06: engine nghiên cứu có thể gọi lại hai hàm này sau khi nạp dữ liệu mới.
  sections: {s5Stock: host => s5Stock(host), s6History: host => s6History(host)}};
const start = () => {
  const pane = document.getElementById('pane-mt15'); if (!pane) return;
  new MutationObserver(onShow).observe(pane, {attributes: true, attributeFilter: ['hidden', 'class']});
  // Đổi giao diện sáng/tối: vẽ lại cụm chu kỳ (màu pha, chart canvas/SVG lấy màu theo theme lúc vẽ).
  new MutationObserver(() => { const h = root?.querySelector('.cy-cm-wrap'); if (built && h && !pane.hidden) drawCluster(h, D()); }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  onShow();
};
addEventListener('popstate', () => { if (location.hash === '#mt15') onShow(); });
if (window.DienBoot) DienBoot.add(820, start); else document.addEventListener('DOMContentLoaded', start);
})();
