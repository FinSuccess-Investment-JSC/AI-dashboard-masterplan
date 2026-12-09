/* Điện · tab lớn "Chu kỳ ngành" (#mt15, 09/12/2026, người dùng yêu cầu tab riêng sau Tài chính ngành).
   Dữ liệu: window.POWER_CYCLE (scripts/build_power_cycle.py, engine scripts/cycle_engine.py). Phần tính hiển thị dùng chung
   ở power-cycle-core.js (window.PowerCycleCore) để thẻ tóm tắt ở Bức tranh ngành › 01 và tab này đọc cùng một kết quả.
   Không tính lại pha/tín hiệu/xác nhận: chỉ lọc theo ngày đã biết, đổi gốc 100, chọn khoảng thời gian, xuất CSV.
   URL: ?cy=<all|hydro|gas|coal>&ev=<chỉ số sự kiện>&asof=YYYY-MM-DD#mt15 (Back/Forward qua popstate).
   Chart vẽ trực tiếp bằng Chart.js 4.4.1 (nền pha, mốc A/B, con trỏ đồng bộ là plugin nhỏ trong file); chart giải thích ở mục 4
   dùng ChartTypes.mount như các chart khác của trang. Nguồn ghi bằng chữ, không liên kết ra ngoài. */
(() => {
'use strict';
const P = window.POWER_CYCLE, C = window.PowerCycleCore;
if (!P || !C || !P.views) return;
const {fin, nf, sg, pct, ppt, dmy, mLabel, qLabel} = C;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const VIEWS = [['all', 'Toàn ngành'], ['hydro', 'Thủy điện'], ['gas', 'Điện khí'], ['coal', 'Điện than']];
const RANGES = [['3y', '3 năm', 36], ['5y', '5 năm', 60], ['all', 'Tất cả', 0]];
// Màu chuỗi: bộ 3 đã chạy scripts/validate_palette.js của skill dataviz (light: PASS); rổ dùng bậc #4354B7 của thang FinSuccess.
const COL = {basket: '#4354B7', vn: '#D08700', stock: '#159A9C', op: '#1D2678', op1: '#8997D6', rev: '#4354B7', npat: '#1D2678', neg: '#861C52', up: '#159A9C', down: '#861C52'};
const BAND = {expansion: 'rgba(21,154,156,.13)', recovery: 'rgba(137,151,214,.24)', slowdown: 'rgba(224,161,0,.17)', contraction: 'rgba(134,28,82,.11)'};
const BAND_KEY = {expansion: '#9fd9d9', recovery: '#cdd3ef', slowdown: '#f6dc96', contraction: '#e3c0d1'};
const LATEST = C.latest(P);
const SRC = {fin: P.meta?.sources?.financials || 'BCTC hợp nhất quý (WiData)', px: P.meta?.sources?.prices || 'Giá điều chỉnh (WiData) · VN-Index'};
const st = {view: 'all', ev: -1, asof: null, range: '5y', mode: 'level', rev: 'rev', ticker: '', q: null};
const V = () => P.views[st.view];
const D = () => st.asof || LATEST;
const evs = () => V().events || [];
const tick = p => p ? p.slice(5, 7) + '/' + p.slice(0, 4) : '';
const charts = {biz: [], px: []};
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

/* ---------- plugin Chart.js: nền pha, mốc, con trỏ đồng bộ, ghi chú điểm ---------- */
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
function mk(host, cfg, bag, cy) {
  host.querySelectorAll('canvas').forEach(c => window.Chart?.getChart(c)?.destroy());
  host.innerHTML = '<div class="ct-canvas cy-canvas" style="position:relative;height:260px"><canvas role="img"></canvas></div>';
  const cv = host.querySelector('canvas'); cv.setAttribute('aria-label', cfg.aria || '');
  cfg.plugins = [cyPlugin]; const ch = new Chart(cv, cfg); ch.$cy = cy; bag.push(ch); return ch;
}
const kill = bag => { bag.splice(0).forEach(c => { try { c.destroy(); } catch (e) { /* đã hủy */ } }); };

/* ---------- khung tab ---------- */
function skeleton() {
  root = el('section', 'section cy-root'); root.id = 'power-cycle';
  root.innerHTML = `<header class="pp-head cy-head"><div><span class="pp-k">CHU KỲ</span><h2>Chu kỳ ngành điện</h2><p>Vận hành → lợi nhuận → giá cổ phiếu: ngành đang ở pha nào và các lần chuyển pha trước đã diễn ra thế nào. Mô tả số liệu, không khuyến nghị.</p></div><span class="pp-asof" data-cy="asof"></span></header>
  <div class="cy-filter" role="group" aria-label="Bộ lọc chu kỳ ngành">
    <div class="cy-f"><span class="cy-lb">Góc nhìn</span><div class="cy-pills" data-cy="views">${VIEWS.map(([k, t]) => `<button type="button" data-view="${k}"${hasContent(k) ? '' : ' disabled title="Chưa có dữ liệu"'}>${t}</button>`).join('')}</div></div>
    <div class="cy-f"><span class="cy-lb">Tại thời điểm</span><input type="date" data-cy="date" aria-label="Tại thời điểm" min="2017-01-01" max="${LATEST}"><button type="button" class="cy-btn" data-cy="now">Mới nhất</button></div>
    <div class="cy-f"><span class="cy-lb">Khoảng</span><div class="cy-pills cy-seg" data-cy="range">${RANGES.map(([k, t]) => `<button type="button" data-range="${k}">${t}</button>`).join('')}</div></div>
  </div>
  <p class="cy-asof-note" data-cy="asofnote" hidden></p>
  <section class="pp-panel cy-sec" id="cy-s1"><header class="pp-ph"><span class="pp-num">1</span><div><h3>Kết luận hiện tại</h3></div></header><div data-cy="s1"></div></section>
  <section class="pp-panel cy-sec" id="cy-s2"><header class="pp-ph"><span class="pp-num">2</span><div><h3>Chu kỳ kinh doanh: vận hành, doanh thu, lợi nhuận</h3></div></header><div data-cy="s2"></div></section>
  <section class="pp-panel cy-sec" id="cy-s3"><header class="pp-ph"><span class="pp-num">3</span><div><h3>Chu kỳ giá: rổ cổ phiếu so với VN-Index</h3></div></header><div data-cy="s3"></div></section>
  <section class="pp-panel cy-sec" id="cy-s4"><header class="pp-ph"><span class="pp-num">4</span><div><h3>Vì sao pha thay đổi?</h3></div></header><div data-cy="s4"></div></section>
  <section class="pp-panel cy-sec" id="cy-s5"><header class="pp-ph"><span class="pp-num">5</span><div><h3>Học từ các chu kỳ trước</h3></div></header><div data-cy="s5"></div></section>
  <details class="cy-method" id="cy-s6"><summary><span class="pp-num">6</span> Dữ liệu và phương pháp</summary><div data-cy="s6"></div></details>`;
  const q = k => root.querySelector(`[data-cy="${k}"]`);
  q('views').addEventListener('click', e => { const b = e.target.closest('button[data-view]'); if (!b || b.disabled || b.dataset.view === st.view) return; st.view = b.dataset.view; st.ev = -1; st.q = null; st.ticker = ''; writeUrl(true); render(); });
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
  st.ev = k; st.q = null;
  const d = which === 'B' && e.B?.date ? e.B.date : e.signal_known;
  st.asof = d && d < LATEST ? d : null;
  writeUrl(true); render();
  root.querySelector('#cy-s5')?.scrollIntoView({behavior: 'instant', block: 'start'});
}

/* ---------- 1. Kết luận hiện tại ---------- */
const kpi = (label, value, delta, sub) => `<div class="kpi"><div class="label l">${esc(label)}</div><div class="value v">${value}</div>${delta ? `<div class="delta pp-neutral">${delta}</div>` : ''}<div class="sub s">${sub || ''}</div></div>`;
function finShort(r) {
  if (!r) return '—';
  if (r.metric_kind === 'npat' && (r.sign_flip || !(r.npat_base > 0) || Math.abs(r.npat_yoy) > 5)) return `${sg(r.npat_chg, 1)} tỷ đồng so cùng kỳ${r.sign_flip ? ' (chuyển ' + (r.npat > 0 ? 'lỗ sang lãi' : 'lãi sang lỗ') + ')' : ''}`;
  if (r.metric_kind === 'npat') return `LNST mẹ ${pct(r.npat_yoy)} so cùng kỳ`;
  if (r.metric_kind === 'gross') return `LN gộp ${pct(r.gross_yoy)} (nền LNST ≤ 0)`;
  return 'chưa có số cùng kỳ';
}
function s1(host) {
  const S = C.summary(P, st.view, st.asof);
  const o = S.op, f = S.fin, r3 = S.px.r3, r6 = S.px.r6;
  host.innerHTML = `<section class="grid kpis cy-kpis">${[
    kpi(`Pha vận hành · ${o ? mLabel(o.row.p) : '—'}`, esc(o?.phaseLabel || '—'), o ? `3 tháng so cùng kỳ ${pct(o.row.g3)}` : '', o ? `Chế độ đã xác nhận: ${esc(o.regime === 'up' ? 'cải thiện' : o.regime === 'down' ? 'suy yếu' : 'chưa có')}` : ''),
    kpi(`Lợi nhuận · ${f ? qLabel(f.row.q) : '—'}`, esc(f ? (f.row.phase === 'unclear' ? 'Chưa rõ' : f.phaseLabel) : '—'), f ? esc(finShort(f.row)) : '', f ? `Cùng mẫu ${f.coverage} mã${f.row.known ? ' · đủ số ' + dmy(f.row.known) : ''}` : ''),
    kpi('Rổ so VN-Index · 3 tháng', r3 ? esc(ppt(r3.excess_pp)) : '—', r3 ? `Rổ ${pct(r3.ret)} · VN-Index ${pct(r3.bench)}` : '', r3 ? `${dmy(r3.start)}–${dmy(r3.end)}` : ''),
    kpi('Rổ so VN-Index · 6 tháng', r6 ? esc(ppt(r6.excess_pp)) : '—', r6 ? `Rổ ${pct(r6.ret)} · VN-Index ${pct(r6.bench)}` : '', r6 ? `${dmy(r6.start)}–${dmy(r6.end)}` : '')
  ].join('')}</section>
  <div class="cy-concl">${C.sentences(S).map(t => `<p>${esc(t)}</p>`).join('')}</div>
  <p class="cy-dates"><b>Mốc dữ liệu</b> · vận hành ${esc(mLabel(S.dates.op))}${o?.last?.known ? ' (biết từ ' + dmy(o.last.known) + ')' : ''} · BCTC ${esc(qLabel(S.dates.fin))}${S.dates.finKnown ? ' (đủ ≥70% số mã ' + dmy(S.dates.finKnown) + ')' : ''} · giá ${esc(dmy(S.dates.price))}</p>`;
  return S;
}

/* ---------- 2. Chu kỳ kinh doanh ---------- */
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
// Tăng trưởng LNST % chỉ vẽ khi nền dương, không đổi dấu và |tăng trưởng| ≤ 500%; còn lại ghi chênh lệch tỷ đồng.
const npatPct = r => r && fin(r.npat_yoy) && r.npat_base > 0 && !r.sign_flip && Math.abs(r.npat_yoy) <= 5 ? r.npat_yoy * 100 : null;
function bizMarks(idx, isQ) {
  const Dx = D(), out = [];
  evs().forEach((e, k) => {
    if (!e.signal_known || e.signal_known > Dx) return;
    const color = e.type === 'upturn' ? COL.up : COL.down, sel = k === curEvent();
    if (idx.has(e.signal_period)) out.push({i: idx.get(e.signal_period), kind: 'A', color, sel, k});
    if (e.B?.date && e.B.date <= Dx && e.B.q && idx.has(C.qEndMonth(e.B.q))) out.push({i: idx.get(C.qEndMonth(e.B.q)), kind: 'B', color, sel, k});
  });
  return out;
}
function s2(host) {
  kill(charts.biz);
  const v = V(), {months, ops, fr} = monthAxis();
  const idx = new Map(months.map((p, i) => [p, i]));
  const opBy = new Map(ops.map(r => [r.p, r])), fq = new Map(fr.map(r => [C.qEndMonth(r.q), r]));
  const yoy = st.mode === 'yoy', gmMode = st.rev === 'gm';
  const unitOp = v.op.unit.replace(' (bình quân tháng)', '');
  host.innerHTML = `<div class="card cy-card cy-wide" data-block-id="cy-business" data-update-kind="public" data-cadence="monthly">
    <div class="chart-title">Vận hành, doanh thu và LNST cổ đông mẹ trên cùng trục thời gian</div>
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
    <div class="pw-src">Nguồn: ${esc(v.op.source)}; ${esc(SRC.fin.replace(/, \d{4}-\d\d-\d\d$/, ''))}; tự tính</div>
    <div class="pw-src-note">${esc(v.op.note)}</div>
  </div>`;
  host.querySelector('[data-ctl="mode"]').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.k !== st.mode) { st.mode = b.dataset.k; s2(host); } });
  host.querySelector('[data-ctl="rev"]').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.k !== st.rev) { st.rev = b.dataset.k; s2(host); } });
  if (!months.length) { host.querySelector('.cy-stack').innerHTML = '<p class="cy-empty">Chưa có số đã công bố tại thời điểm này.</p>'; return; }
  const bands = months.map(p => BAND[opBy.get(p)?.phase] || null);
  const qv = f => months.map(p => { const r = fq.get(p); return r ? f(r) : null; });
  const group = {charts: [], idx: null, onMove: i => readout(host.querySelector('.cy-readout'), i == null ? null : months[i], opBy, fq)};
  const finFoot = it => { const r = fq.get(months[it[0]?.dataIndex]); if (!r) return ''; const f = [`Mẫu ${r.n}/${r.n_total} mã có số; tăng trưởng cùng mẫu ${(r.sample || []).length} mã`, r.known ? `Đủ ≥70% số mã: ${dmy(r.known)}` : (r.known_note || 'Chưa có ngày công bố')]; if (r.sign_flip) f.push(`Đổi dấu lãi/lỗ: ${sg(r.npat_chg, 1)} tỷ đồng so cùng kỳ`); return f; };
  const qTitle = it => { const p = months[it[0]?.dataIndex]; const r = fq.get(p); return r ? qLabel(r.q) : tick(p); };
  // Vận hành
  const opDs = yoy
    ? [{type: 'line', label: 'Tăng trưởng 3 tháng so cùng kỳ', data: months.map(p => fin(opBy.get(p)?.g3) ? opBy.get(p).g3 * 100 : null), borderColor: COL.op, backgroundColor: COL.op, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, spanGaps: false, tension: 0},
       {type: 'line', label: 'Tăng trưởng 1 tháng so cùng kỳ', data: months.map(p => fin(opBy.get(p)?.g1) ? opBy.get(p).g1 * 100 : null), borderColor: COL.op1, backgroundColor: COL.op1, borderWidth: 1.5, borderDash: [4, 3], pointRadius: 0, pointHoverRadius: 3, spanGaps: false, tension: 0}]
    : [{type: 'line', label: v.op.label, data: months.map(p => fin(opBy.get(p)?.v) ? opBy.get(p).v : null), borderColor: COL.op, backgroundColor: COL.op, borderWidth: 2, tension: 0, spanGaps: false,
        pointRadius: months.map(p => opBy.get(p)?.flag ? 3 : 0), pointStyle: 'rectRot', pointHoverRadius: 4}];
  const opCb = {title: it => mLabel(months[it[0]?.dataIndex]), label: x => `${x.dataset.label}: ${yoy ? sg(x.raw, 1) + '%' : nf(x.raw, 1) + ' ' + unitOp}`,
    footer: it => { const r = opBy.get(months[it[0]?.dataIndex]); if (!r) return ''; return [`Pha: ${C.PHASE[r.phase] || '—'}${r.signal ? ' · tháng đủ tín hiệu' : ''}`, r.src === 'report' ? 'Nguồn tăng trưởng: báo cáo tháng EVN' : (r.src === 'daily' ? 'Nguồn tăng trưởng: bản tin ngày EVN' : ''), fin(r.cov3) && r.src === 'daily' ? `Độ phủ bản tin 3 tháng: ${nf(r.cov3 * 100, 0)}%` : '', r.flag ? 'Lưu ý: ' + r.flag : '', r.known ? `Ngày biết: ${dmy(r.known)}` : ''].filter(Boolean); }};
  const marks = bizMarks(idx);
  const mkBiz = (h, ds, o, extra = {}) => { const ch = mk(host.querySelector(`[data-h="${h}"]`), {type: 'bar', data: {labels: months, datasets: ds}, options: baseOpts(months, o), aria: o.aria}, charts.biz, {bands, marks, markLabels: h === 'op', group, ...extra}); group.charts.push(ch); return ch; };
  mkBiz('op', opDs, {unit: yoy ? '%' : unitOp, digits: yoy ? 0 : (st.view === 'all' ? 0 : 0), zero: !yoy && false, cb: opCb, top: 20, aria: v.op.label});
  // Doanh thu / biên gộp
  const qLine = (label, data, color) => ({type: 'line', label, data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 3, pointHoverRadius: 5, spanGaps: 3, tension: 0});
  const qBar = (label, data, color) => ({type: 'bar', label, data, backgroundColor: Array.isArray(color) ? color : color, borderRadius: 3, categoryPercentage: 1, barPercentage: 2.4, maxBarThickness: 22});
  const revDs = gmMode
    ? [qLine(yoy ? 'Thay đổi biên gộp so cùng kỳ' : 'Biên gộp', qv(r => yoy ? (fin(r.gm) && fin(r.gm_prev) ? (r.gm - r.gm_prev) * 100 : null) : (fin(r.gm) ? r.gm * 100 : null)), COL.rev)]
    : [yoy ? qLine('Doanh thu so cùng kỳ (cùng mẫu)', qv(r => fin(r.rev_yoy) ? r.rev_yoy * 100 : null), COL.rev) : qBar('Doanh thu thuần', qv(r => r.revenue), COL.rev)];
  const revUnit = gmMode ? (yoy ? 'đ.p.' : '%') : (yoy ? '%' : 'tỷ đồng');
  mkBiz('rev', revDs, {unit: revUnit, digits: 0, zero: !yoy && !gmMode, mode: 'nearest', aria: 'Doanh thu nhóm', cb: {title: qTitle, label: x => `${x.dataset.label}: ${revUnit === 'tỷ đồng' ? nf(x.raw, 0) + ' tỷ đồng' : revUnit === 'đ.p.' ? sg(x.raw, 1) + ' đ.p.' : (yoy ? sg(x.raw, 1) : nf(x.raw, 1)) + '%'}`, footer: finFoot}});
  // LNST
  const np = qv(r => yoy ? npatPct(r) : r.npat);
  const notes = yoy ? months.map((p, i) => { const r = fq.get(p); return r && fin(r.npat_yoy) && npatPct(r) == null ? {i, text: r.sign_flip ? 'đổi dấu' : 'nền nhỏ'} : null; }).filter(Boolean) : [];
  const npDs = [yoy ? qLine('LNST cổ đông mẹ so cùng kỳ (cùng mẫu)', np, COL.npat) : qBar('LNST cổ đông mẹ', np, np.map(x => fin(x) && x < 0 ? COL.neg : COL.npat))];
  mkBiz('npat', npDs, {unit: yoy ? '%' : 'tỷ đồng', digits: 0, zero: !yoy, mode: 'nearest', aria: 'LNST cổ đông mẹ nhóm', cb: {title: qTitle, label: x => `${x.dataset.label}: ${yoy ? sg(x.raw, 1) + '%' : nf(x.raw, 0) + ' tỷ đồng'}`,
    footer: it => { const r = fq.get(months[it[0]?.dataIndex]); const f = finFoot(it) || []; if (r && yoy && npatPct(r) == null && fin(r.npat_chg)) f.unshift(`Không tính %: ${sg(r.npat_chg, 1)} tỷ đồng so cùng kỳ (nền ${nf(r.npat_base, 1)} tỷ đồng)`); return f; }}}, {notes});
  readout(host.querySelector('.cy-readout'), null, opBy, fq, months);
}
function legendBands(v) {
  return `<span class="cy-lg-t">Nền màu = pha của <b>${esc(v.op.label.toLowerCase())}</b> (${esc(v.op.scope)}), theo tăng trưởng 3 tháng so cùng kỳ:</span>` +
    ['recovery', 'expansion', 'slowdown', 'contraction'].map(k => `<span class="cy-key"><i style="background:${BAND_KEY[k]}"></i>${C.PHASE[k]}</span>`).join('') +
    `<span class="cy-key"><b class="cy-ab">A</b>tín hiệu vận hành</span><span class="cy-key"><b class="cy-ab cy-ab-b">B</b>xác nhận lợi nhuận</span>`;
}
function readout(box, p, opBy, fq, months) {
  if (!box) return;
  if (!p) { const keys = [...opBy.keys()]; p = keys[keys.length - 1]; if (!p) { box.textContent = ''; return; } }
  const r = opBy.get(p), qk = p.slice(0, 4) + 'Q' + Math.ceil(+p.slice(5, 7) / 3), f = fq.get(C.qEndMonth(qk));
  const opT = r ? `${mLabel(p)}: ${C.PHASE[r.phase] || '—'} · 3 tháng ${pct(r.g3)}${r.flag ? ' · ' + r.flag : ''}` : `${mLabel(p)}: chưa có số vận hành`;
  const fT = f ? `${qLabel(f.q)}: doanh thu ${nf(f.revenue, 0)} tỷ đồng (${pct(f.rev_yoy)}), biên gộp ${fin(f.gm) ? nf(f.gm * 100, 1) + '%' : '—'}, LNST mẹ ${nf(f.npat, 0)} tỷ đồng (${npatPct(f) != null ? pct(f.npat_yoy) : fin(f.npat_chg) ? sg(f.npat_chg, 1) + ' tỷ đồng' : '—'}) · mẫu ${f.n}/${f.n_total} mã` : `${qLabel(qk)}: chưa có BCTC đã công bố`;
  box.innerHTML = `<span>${esc(opT)}</span><span>${esc(fT)}</span>`;
}

/* ---------- 3. Chu kỳ giá ---------- */
function priceWindow() {
  const B = V().basket, last = B[B.length - 1][0];
  const end = st.asof ? [last, C.addMonthsDate(st.asof, 7)].sort()[0] : last;
  const n = RANGES.find(r => r[0] === st.range)[2];
  const start = n ? C.addMonthsDate(end, -n) : B[0][0];
  return {start, end};
}
function s3(host) {
  kill(charts.px);
  const v = V(), B = v.basket, {start, end} = priceWindow();
  const rows = B.filter(x => x[0] >= start && x[0] <= end);
  const vnMap = new Map(P.vn_index); let lastVn = null;
  const labels = rows.map(x => x[0]), vn = rows.map(x => { const y = vnMap.get(x[0]); if (fin(y)) lastVn = y; return lastVn; });
  const b0 = rows[0]?.[1], v0 = vn.find(fin);
  const bas = rows.map(x => x[1] / b0 * 100), vni = vn.map(y => fin(y) ? y / v0 * 100 : null), rs = bas.map((b, i) => fin(vni[i]) ? b / vni[i] * 100 : null);
  const tick2 = d => d ? d.slice(5, 7) + '/' + d.slice(0, 4) : '';
  const idxAfter = d => { let lo = 0, hi = labels.length - 1, k = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (labels[m] > d) { k = m; hi = m - 1; } else lo = m + 1; } return k; };
  const marks = [];
  evs().forEach((e, k) => {
    const color = e.type === 'upturn' ? COL.up : COL.down, sel = k === curEvent();
    const a = e.signal_known && idxAfter(e.signal_known); if (a != null && a >= 0 && e.signal_known >= start) marks.push({i: a, kind: 'A', color, sel, k, date: e.signal_known});
    const b = e.B?.date && idxAfter(e.B.date); if (b != null && b >= 0 && e.B.date >= start) marks.push({i: b, kind: 'B', color, sel, k, date: e.B.date});
  });
  const after = st.asof && idxAfter(st.asof) >= 0 ? idxAfter(st.asof) : null;
  // Mã đơn lẻ (giá tuần) để so cổ phiếu – rổ – VN-Index.
  let stock = null;
  if (st.ticker && P.weekly_prices[st.ticker]) {
    const W = P.weekly_prices[st.ticker], i0 = C.onOrBefore(W, labels[0]);
    const base = i0 >= 0 ? W[i0][1] : (W.find(x => x[0] >= labels[0]) || [])[1];
    const L1 = labels.map(l => [l]), at = new Map(); W.forEach(([d, y]) => { if (d >= labels[0] && d <= labels[labels.length - 1]) { const j = C.onOrBefore(L1, d); if (j >= 0) at.set(j, y / base * 100); } });
    stock = labels.map((_, i) => at.has(i) ? at.get(i) : null);
  }
  const stockOpts = v.tickers.filter(t => P.weekly_prices[t]);
  host.innerHTML = `<div class="card cy-card cy-wide" data-block-id="cy-price" data-update-kind="public" data-cadence="daily">
    <div class="chart-title">Rổ cổ phiếu ${esc(v.label.toLowerCase())} so với VN-Index (gốc 100 tại ${dmy(labels[0])})</div>
    <div class="chart-sub">Nhóm DN điện niêm yết trong mẫu (${v.tickers.length} mã: ${esc(v.tickers.join(', '))}), rổ tỷ trọng đều, tái cân bằng đầu quý · VN-Index là chỉ số giá</div>
    <div class="cy-ctl"><label class="cy-sel">So thêm một mã <select data-ctl="ticker"><option value="">(không)</option>${stockOpts.map(t => `<option value="${t}"${t === st.ticker ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <span class="cy-legend cy-legend-i"><span class="cy-key"><i style="background:${COL.basket}"></i>Rổ ${esc(v.label.toLowerCase())}</span><span class="cy-key"><i style="background:${COL.vn}"></i>VN-Index</span>${stock ? `<span class="cy-key"><i style="background:${COL.stock}"></i>${esc(st.ticker)} (giá tuần)</span>` : ''}<span class="cy-key"><b class="cy-ab">A</b><b class="cy-ab cy-ab-b">B</b>bấm mốc để xem sự kiện</span></span></div>
    <div class="cy-ch"><div class="cy-ch-t">Lợi suất rổ / VN-Index <small>(chỉ số, gốc 100)</small></div><div class="cy-host" data-h="px"></div></div>
    <div class="cy-ch"><div class="cy-ch-t">Sức mạnh tương đối rổ / VN-Index <small>(100 = bằng thị trường; trên 100 = rổ vượt)</small></div><div class="cy-host" data-h="rs"></div></div>
    <div class="pw-src">Nguồn: ${esc(SRC.px)}; tự tính</div>
    <div class="pw-src-note">Giá cổ phiếu là giá điều chỉnh cổ tức (gần lợi suất tổng), VN-Index là chỉ số giá không gồm cổ tức: phần vượt thị trường nghiêng có lợi cho rổ khoảng bằng tỷ suất cổ tức. Mốc A đặt ở phiên đầu tiên sau ngày tín hiệu, B ở phiên đầu tiên sau ngày đủ ≥70% số mã có BCTC.${st.asof ? ' Vùng xám: sau thời điểm đang chọn.' : ''}</div>
  </div>`;
  host.querySelector('[data-ctl="ticker"]').addEventListener('change', e => { st.ticker = e.target.value; s3(host); });
  if (labels.length < 2) return;
  const group = {charts: [], idx: null};
  const markAt = i => marks.filter(m => Math.abs(m.i - i) <= 2);
  const markFoot = it => markAt(it[0]?.dataIndex).map(m => { const e = evs()[m.k]; return `${m.kind === 'A' ? 'A – tín hiệu vận hành' : 'B – xác nhận lợi nhuận'} (${e.type === 'upturn' ? 'đi lên' : 'đi xuống'}, ${dmy(m.date)}): bấm để xem`; });
  const click = (evt, _els, ch) => { const x = evt.x; let best = null; marks.forEach(m => { const d = Math.abs(ch.scales.x.getPixelForValue(m.i) - x); if (d <= 12 && (!best || d < best.d)) best = {m, d}; }); if (best) selectEvent(best.m.k, best.m.kind); };
  const ln = (label, data, color, w = 2) => ({type: 'line', label, data, borderColor: color, backgroundColor: color, borderWidth: w, pointRadius: 0, pointHoverRadius: 4, tension: 0, spanGaps: true});
  const dsPx = [ln('Rổ ' + v.label.toLowerCase(), bas, COL.basket), ln('VN-Index', vni, COL.vn)];
  if (stock) dsPx.push({...ln(st.ticker + ' (giá tuần)', stock, COL.stock, 1.6), spanGaps: 8});
  const ret = x => fin(x) ? sg(x - 100, 1) + '%' : '—';
  const o1 = baseOpts(labels, {unit: 'chỉ số', ref: 100, tick: tick2, cb: {title: it => dmy(labels[it[0]?.dataIndex]), label: x => `${x.dataset.label}: ${nf(x.raw, 1)} (lợi suất ${ret(x.raw)} từ ${dmy(labels[0])})`, footer: it => ['Lợi suất rổ / VN-Index kể từ ngày gốc', ...markFoot(it)]}, onClick: click, top: 20, offset: false});
  const c1 = mk(host.querySelector('[data-h="px"]'), {type: 'line', data: {labels, datasets: dsPx}, options: o1, aria: 'Rổ cổ phiếu so với VN-Index'}, charts.px, {marks, markLabels: true, after, afterLabel: st.asof ? 'Tại thời điểm ' + dmy(st.asof) : '', group});
  const o2 = baseOpts(labels, {unit: 'chỉ số', ref: 100, tick: tick2, cb: {title: it => dmy(labels[it[0]?.dataIndex]), label: x => `Sức mạnh tương đối: ${nf(x.raw, 1)} (rổ ${x.raw >= 100 ? 'hơn' : 'kém'} VN-Index ${nf(Math.abs(x.raw - 100), 1)}% so ngày gốc)`, footer: it => markFoot(it)}, onClick: click, offset: false});
  const c2 = mk(host.querySelector('[data-h="rs"]'), {type: 'line', data: {labels, datasets: [{...ln('Sức mạnh tương đối', rs, COL.basket), fill: {target: {value: 100}, above: 'rgba(21,154,156,.12)', below: 'rgba(134,28,82,.10)'}}]}, options: o2, aria: 'Sức mạnh tương đối rổ so với VN-Index'}, charts.px, {marks, after, group});
  group.charts.push(c1, c2);
  [c1, c2].forEach(c => { c.canvas.style.cursor = 'default'; c.canvas.addEventListener('mousemove', e => { const r = c.canvas.getBoundingClientRect(), x = e.clientX - r.left; c.canvas.style.cursor = marks.some(m => Math.abs(c.scales.x.getPixelForValue(m.i) - x) <= 12) ? 'pointer' : 'default'; }); });
}

/* ---------- 4. Vì sao pha thay đổi? ---------- */
function dcard(id, q, sub, src, note) {
  const c = el('div', 'card cy-card cy-dcard'); c.dataset.blockId = id; c.dataset.updateKind = 'public';
  c.innerHTML = `<div class="chart-title">${esc(q)}</div><div class="chart-sub">${sub}</div><div class="cy-host" id="${id}-host" data-no-recap></div>${note ? `<p class="cy-note">${note}</p>` : ''}<div class="pw-src">Nguồn: ${esc(src)}</div>`;
  return c;
}
function mountLine(c, categories, series, o = {}) {
  const host = c.querySelector('.cy-host');
  if (o.time !== false) { // bỏ các kỳ đầu mà mọi chuỗi đều trống (chuỗi EVN bắt đầu 05/2023)
    let k = 0; while (k < categories.length - 1 && series.every(x => !fin(x.values[k]))) k++;
    if (k) { categories = categories.slice(k); series = series.map(x => ({...x, values: x.values.slice(k)})); }
  }
  const model = {key: 'cy-' + c.dataset.blockId + '-' + st.view, categories, series, unit: o.unit || '', digits: o.digits ?? 1, native: o.native || 'line', zeroBase: !!o.zero, stackable: !!o.stackable, time: o.time !== false, aria: o.aria || c.dataset.blockId};
  if (window.ChartTypes) ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, model.native); });
}
function s4(host) {
  host.querySelectorAll('canvas').forEach(c => window.Chart?.getChart(c)?.destroy());
  host.innerHTML = '';
  const vk = st.view, v = V(), Dx = D(), {months, ops, fr} = monthAxis();
  if (!months.length) { host.innerHTML = '<p class="cy-empty">Chưa có số tại thời điểm này.</p>'; return; }
  const inWin = p => p >= months[0] && p <= months[months.length - 1];
  const known = r => r.known ? r.known <= Dx : C.monthEnd(r.p) < Dx;  // cả chế độ mới nhất: bỏ tháng đang chạy dở (ngày biết sau hôm nay)
  const M = months, lab = M.map(mLabel), byP = rows => new Map(rows.filter(r => inWin(r.p) && known(r)).map(r => [r.p, r]));
  const opBy = new Map(ops.map(r => [r.p, r])), opG3 = M.map(p => fin(opBy.get(p)?.g3) ? +(opBy.get(p).g3 * 100).toFixed(2) : null);
  const Dr = P.drivers;
  const grid = el('div', 'cy-grid2'); host.append(grid);
  const same = (a, b) => { let n = 0, k = 0; a.forEach((x, i) => { if (fin(x) && fin(b[i])) { n++; if (Math.sign(x) === Math.sign(b[i])) k++; } }); return n ? `Cùng dấu ${k}/${n} tháng có đủ hai chuỗi trong khoảng đang xem (chỉ mô tả đi cùng nhau, không phải quan hệ nhân quả).` : 'Chưa có tháng nào đủ cả hai chuỗi trong khoảng đang xem.'; };
  const add = c => { grid.append(c); return c; };
  const quarters = fr.filter(r => inWin(C.qEndMonth(r.q))), qLab = quarters.map(r => qLabel(r.q));
  // Doanh thu nhờ sản lượng hay biên: tăng trưởng sản lượng (3 tháng tới tháng cuối quý) vs doanh thu, LN gộp (cùng mẫu).
  const revQ = () => {
    const c = add(dcard('cy-d-rev', 'Doanh thu tăng nhờ sản lượng hay nhờ biên?', `Sản lượng: ${esc(v.op.scope)} · Doanh thu, LN gộp: nhóm DN niêm yết trong mẫu (${v.fin_tickers.length} mã), % so cùng kỳ, cùng mẫu hai kỳ`, `${v.op.source}; ${SRC.fin.replace(/, \d{4}-\d\d-\d\d$/, '')}; tự tính`,
      'LN gộp tăng nhanh hơn doanh thu nghĩa là biên gộp mở rộng; doanh thu tăng chậm hơn sản lượng thường đi kèm giá bán bình quân thấp hơn. Chỉ mô tả, không tách được tác động giá – sản lượng từ số cộng gộp.'));
    mountLine(c, qLab, [{name: 'Sản lượng (3 tháng tới cuối quý)', color: COL.op, kind: 'line', values: quarters.map(r => { const o = opBy.get(C.qEndMonth(r.q)); return fin(o?.g3) ? +(o.g3 * 100).toFixed(2) : null; })},
      {name: 'Doanh thu', color: COL.basket, kind: 'line', values: quarters.map(r => fin(r.rev_yoy) ? +(r.rev_yoy * 100).toFixed(2) : null)},
      {name: 'Lợi nhuận gộp', color: COL.vn, kind: 'line', values: quarters.map(r => fin(r.gross_yoy) && Math.abs(r.gross_yoy) <= 5 ? +(r.gross_yoy * 100).toFixed(2) : null)}], {unit: '%', aria: 'Tăng trưởng sản lượng, doanh thu, lợi nhuận gộp'});
  };
  // Lợi nhuận nhờ cả nhóm hay một mã: đóng góp từng mã vào thay đổi LNST mẹ của quý chọn.
  const contribQ = () => {
    const withC = fr.filter(r => r.contrib && Object.keys(r.contrib).length);
    if (!withC.length) return;
    const r = withC.find(x => x.q === st.q) || withC[withC.length - 1];
    const ks = Object.keys(r.contrib), exTop = fin(r.npat_yoy_ex_top) && Math.abs(r.npat_yoy_ex_top) <= 5 ? pct(r.npat_yoy_ex_top) : null;
    const note = `${qLabel(r.q)}: tổng thay đổi ${sg(r.npat_chg, 1)} tỷ đồng; ${esc(r.top)} đóng góp ${sg(r.contrib[r.top], 1)} tỷ đồng${fin(r.top_share) && Math.abs(r.top_share) <= 1.5 ? ` (${nf(r.top_share * 100, 0)}% tổng thay đổi)` : ''}. ${npatPct(r) != null ? `LNST mẹ nhóm ${pct(r.npat_yoy)} so cùng kỳ` : 'LNST mẹ nhóm không so % (nền nhỏ hoặc đổi dấu)'}${exTop ? `; bỏ ${esc(r.top)} còn ${exTop}` : ''}.`;
    const c = add(dcard('cy-d-contrib', 'Lợi nhuận thay đổi nhờ cả nhóm hay một mã?', `Nhóm DN niêm yết trong mẫu · đóng góp từng mã vào thay đổi LNST cổ đông mẹ so cùng kỳ (tỷ đồng), cùng mẫu ${ks.length} mã`, `${SRC.fin.replace(/, \d{4}-\d\d-\d\d$/, '')}; tự tính`, note));
    const sel = el('label', 'cy-sel cy-qsel', `Quý <select>${withC.map(x => `<option value="${x.q}"${x.q === r.q ? ' selected' : ''}>${qLabel(x.q)}</option>`).join('')}</select>`);
    c.querySelector('.chart-sub').after(sel);
    sel.querySelector('select').addEventListener('change', e => { st.q = e.target.value; s4(host); });
    mountLine(c, ks, [{name: 'Đóng góp tăng', color: COL.up, values: ks.map(t => r.contrib[t] >= 0 ? r.contrib[t] : null)}, {name: 'Đóng góp giảm', color: COL.neg, values: ks.map(t => r.contrib[t] < 0 ? r.contrib[t] : null)}],
      {unit: 'tỷ đồng', digits: 1, native: 'stack', stackable: true, zero: true, time: false, aria: 'Đóng góp vào thay đổi LNST'});
  };
  const mixRows = byP(Dr.mix.rows), mixQ = (keys, q, sub) => {
    const c = add(dcard('cy-d-mix', q, `Toàn hệ thống điện Việt Nam · ${sub} (% sản lượng huy động, bình quân tháng)`, Dr.mix.source));
    const NM = {hydro: ['Thủy điện', COL.stock], coal: ['Nhiệt điện than', COL.basket], gas: ['Tua-bin khí', COL.vn]};
    mountLine(c, lab, keys.map(k => ({name: NM[k][0], color: NM[k][1], kind: 'line', values: M.map(p => fin(mixRows.get(p)?.[k]) ? +(mixRows.get(p)[k] * 100).toFixed(2) : null)})), {unit: '%', aria: q});
  };
  const fuelQ = (key, q, unit) => {
    const fu = new Map(Dr.fuel.rows.filter(r => inWin(r.p) && C.monthEnd(r.p) < Dx).map(r => [r.p, r]));
    const c = add(dcard('cy-d-fuel', q, `Giá thế giới, bình quân tháng (${unit}) · biên gộp nhóm xem ở chart bên cạnh`, Dr.fuel.source));
    mountLine(c, lab, [{name: key === 'coal_au' ? 'Than Úc (Newcastle)' : 'LNG Nhật Bản', color: COL.vn, kind: 'line', values: M.map(p => fin(fu.get(p)?.[key]) ? fu.get(p)[key] : null)}], {unit, digits: 1, aria: q});
  };
  const gmQ = q => {
    const c = add(dcard('cy-d-gm', q, `Nhóm DN niêm yết trong mẫu (${v.fin_tickers.length} mã) · biên lợi nhuận gộp theo quý (%)`, `${SRC.fin.replace(/, \d{4}-\d\d-\d\d$/, '')}; tự tính`));
    mountLine(c, qLab, [{name: 'Biên gộp', color: COL.basket, kind: 'line', values: quarters.map(r => fin(r.gm) ? +(r.gm * 100).toFixed(2) : null)}, {name: 'Cùng kỳ năm trước', color: '#8997D6', kind: 'line', values: quarters.map(r => fin(r.gm_prev) ? +(r.gm_prev * 100).toFixed(2) : null)}], {unit: '%', aria: q});
  };
  if (vk === 'hydro') {
    const inf = byP(Dr.inflow.rows), a = M.map(p => fin(inf.get(p)?.g3) ? +(inf.get(p).g3 * 100).toFixed(2) : null);
    const c = add(dcard('cy-d-inflow', 'Nước về các hồ EVN có cải thiện cùng chiều sản lượng thủy điện?', `Nước về: ${esc(Dr.inflow.label)} · Sản lượng thủy điện: toàn hệ thống · tăng trưởng 3 tháng so cùng kỳ (%)`, `${Dr.inflow.source}; ${v.op.source}; tự tính`,
      esc(same(a, opG3)) + ' Nước về chỉ là chuỗi đối chứng, không dùng để xác định pha.'));
    mountLine(c, lab, [{name: 'Nước về hồ', color: COL.stock, kind: 'line', values: a}, {name: 'Sản lượng thủy điện', color: COL.op, kind: 'line', values: opG3}], {unit: '%', aria: 'Nước về và sản lượng thủy điện'});
    contribQ(); revQ(); mixQ(['hydro'], 'Thủy điện chiếm bao nhiêu trong huy động toàn hệ thống?', 'tỷ trọng thủy điện');
  } else if (vk === 'gas') {
    mixQ(['gas'], 'Tỷ trọng điện khí trong huy động có tăng?', 'tỷ trọng tua-bin khí (gồm dầu DO)');
    fuelQ('lng_japan', 'Giá LNG đi cùng hay ngược biên gộp nhóm điện khí?', 'USD/MMBtu');
    gmQ('Biên gộp nhóm điện khí đang mở rộng hay thu hẹp?'); contribQ();
  } else if (vk === 'coal') {
    const hy = new Map(C.opRows(P, 'hydro', st.asof).map(r => [r.p, r])), h = M.map(p => fin(hy.get(p)?.g3) ? +(hy.get(p).g3 * 100).toFixed(2) : null);
    const c = add(dcard('cy-d-compete', 'Than được huy động nhiều hơn khi thủy điện yếu?', 'Toàn hệ thống – theo nguồn phát · tăng trưởng 3 tháng so cùng kỳ (%) của nhiệt điện than và thủy điện (nguồn cạnh tranh)', `${v.op.source}; tự tính`,
      esc(same(opG3, h.map(x => fin(x) ? -x : null)).replace('Cùng dấu', 'Ngược dấu')) ));
    mountLine(c, lab, [{name: 'Nhiệt điện than', color: COL.op, kind: 'line', values: opG3}, {name: 'Thủy điện', color: COL.stock, kind: 'line', values: h}], {unit: '%', aria: 'Than và thủy điện'});
    fuelQ('coal_au', 'Giá than nhập đang lên hay xuống?', 'USD/tấn');
    gmQ('Biên gộp nhóm nhiệt điện than có cải thiện?'); contribQ();
  } else {
    const iip = new Map(Dr.iip_mfg.rows.filter(r => inWin(r.p) && C.monthEnd(r.p) < Dx).map(r => [r.p, r]));
    const a = M.map(p => fin(iip.get(p)?.v) ? iip.get(p).v : null);
    const g1 = M.map(p => fin(opBy.get(p)?.g1) ? +(opBy.get(p).g1 * 100).toFixed(2) : null);
    const c = add(dcard('cy-d-iip', 'Sản lượng điện có đi cùng sản xuất công nghiệp?', 'Toàn hệ thống điện Việt Nam · điện sản xuất và IIP công nghiệp chế biến, chế tạo, % so cùng tháng năm trước', `${v.op.source}; ${Dr.iip_mfg.source}`,
      esc(same(a, g1).replace('Cùng dấu', 'Cùng dấu tăng trưởng')) ));
    mountLine(c, lab, [{name: 'Điện sản xuất', color: COL.op, kind: 'line', values: g1}, {name: 'IIP chế biến, chế tạo', color: COL.vn, kind: 'line', values: a}], {unit: '%', aria: 'Điện sản xuất và IIP'});
    mixQ(['hydro', 'coal', 'gas'], 'Cơ cấu huy động đang nghiêng về nguồn nào?', 'tỷ trọng theo nguồn');
    contribQ(); revQ();
  }
  host.append(el('p', 'cy-foot', 'Chuỗi không có ngày công bố riêng (giá nhiên liệu, IIP) chỉ lấy các tháng đã kết thúc trước thời điểm đang chọn.'));
}

/* ---------- 5. Học từ các chu kỳ trước ---------- */
const curEvent = () => { if (st.ev >= 0) return st.ev; const Dx = D(), e = evs(); for (let i = e.length - 1; i >= 0; i--) if (e[i].signal_known <= Dx) return i; return e.length - 1; };
const qText = t => String(t).replace(/(\d{4})Q([1-4])/g, 'Q$2/$1');
const typeName = t => t === 'upturn' ? 'Đi lên' : 'Đi xuống';
function retCell(p) { return p ? `${pct(p.ret)}<small>${fin(p.excess_pp) ? ppt(p.excess_pp) + ' so VN-Index' : ''}</small>` : '<span class="cy-na">chưa đủ thời gian</span>'; }
function s5(host) {
  const E = evs(), v = V();
  if (!E.length) { host.innerHTML = '<p class="cy-empty">Chưa có sự kiện chuyển chế độ trong dữ liệu của góc nhìn này.</p>'; return; }
  const k = curEvent(), e = E[k];
  const t0 = Date.parse(E[0].signal_known.slice(0, 4) + '-01-01'), t1 = Date.parse(LATEST), span = t1 - t0 || 1;
  const lanes = {upturn: [], downturn: []};
  const chips = E.map((x, i) => {
    const left = (Date.parse(x.signal_known) - t0) / span * 100, lane = lanes[x.type]; let row = 0; while (lane.some(o => o.row === row && Math.abs(o.left - left) < 7)) row++; lane.push({left, row});
    return `<button type="button" class="cy-ev cy-${x.type}${i === k ? ' on' : ''}" data-ev="${i}" style="left:${left.toFixed(2)}%;--row:${row}" aria-pressed="${i === k}" title="${typeName(x.type)} · A ${dmy(x.signal_known)}">${x.type === 'upturn' ? '↑' : '↓'} ${x.signal_known.slice(5, 7)}/${x.signal_known.slice(2, 4)}</button>`;
  }).join('');
  const years = []; for (let y = +E[0].signal_known.slice(0, 4); y <= +LATEST.slice(0, 4); y++) years.push(`<span style="left:${((Date.parse(y + '-01-01') - t0) / span * 100).toFixed(2)}%">${y}</span>`);
  const A = e.A || {}, B = e.B || {}, w = e.early_vs_wait, h = e.hold_vs_reduce;
  const lag = fin(B.lag_days) ? (B.lag_days >= 0 ? `${B.lag_days} ngày sau A` : `${-B.lag_days} ngày trước A`) : '—';
  const fk = e.fin_known_at_A;
  const strat = e.type === 'upturn'
    ? (w ? `<b>Mua sớm tại A hay chờ B</b> (cùng ngày kết thúc ${dmy(w.end)}): mua sớm ${pct(w.early)}, chờ ${pct(w.wait)}, chênh ${ppt(w.diff_pp).replace(/\.$/, '')}. ${w.wait_entry ? `Chiến lược chờ mua ngày ${dmy(w.wait_entry)}.` : 'B không đến trong 6 tháng – giữ tiền cả kỳ (lợi suất tiền 0%).'}` : '<b>Mua sớm hay chờ B:</b> chưa đủ 6 tháng sau A.')
    : (h ? `<b>Giữ rổ hay giảm tỷ trọng</b> (${dmy(h.entry)}–${dmy(h.end)}): giữ ${pct(h.hold)}, giảm về tiền 0%, chênh ${ppt(h.diff_pp)}; VN-Index cùng kỳ ${pct(h.bench)}.` : '<b>Giữ hay giảm tỷ trọng:</b> chưa đủ 6 tháng sau A.');
  const S = C.stats(E), rng = s => s.n ? `trung vị ${ppt(s.median)} (từ ${ppt(s.min)} đến ${ppt(s.max)}; ${s.n} sự kiện)` : 'chưa có';
  host.innerHTML = `<div class="card cy-card cy-wide" data-block-id="cy-events">
    <div class="chart-title">Các lần chuyển chế độ của ${esc(v.op.label.toLowerCase())} và diễn biến giá sau đó</div>
    <div class="chart-sub">${esc(v.op.scope)} (pha) · Nhóm DN niêm yết trong mẫu (rổ ${v.tickers.length} mã, BCTC ${v.fin_tickers.length} mã) · bấm một mốc để xem chi tiết và đặt "Tại thời điểm" về ngày A</div>
    <div class="cy-tl" role="group" aria-label="Dòng thời gian sự kiện"><div class="cy-tl-in"><div class="cy-tl-axis">${years.join('')}</div>${chips}</div></div>
    <div class="cy-evd">
      <div class="cy-evd-h"><span class="cy-tag cy-${e.type}">${typeName(e.type)}</span> <b>Sự kiện ${k + 1}/${E.length}</b> · tháng vận hành đầu tiên ${mLabel(e.first_period)}, đủ 2 tháng ở ${mLabel(e.signal_period)} (pha ${esc(C.PHASE[e.phase_at_signal] || '—')}, tăng trưởng 3 tháng ${pct(e.g_at_signal)})</div>
      <dl class="cy-facts">
        <div><dt>A · tín hiệu vận hành</dt><dd>${dmy(A.date)}</dd></div>
        <div><dt>B · xác nhận lợi nhuận</dt><dd>${B.date ? dmy(B.date) + ' (' + qLabel(B.q) + ', ' + esc(B.coverage || '') + ' mã)' : esc(qText(B.status || '—'))}</dd></div>
        <div><dt>Độ trễ B so A</dt><dd>${B.date ? lag : '—'}</dd></div>
        <div><dt>BCTC đã biết tại A</dt><dd>${fk ? `${qLabel(fk.q)}: ${fin(fk.npat_yoy) ? 'LNST mẹ ' + pct(fk.npat_yoy) : 'chưa so được'}` : 'chưa có'}</dd></div>
        <div><dt>Rổ 3 tháng trước A</dt><dd>${A.pre3 ? `${pct(A.pre3.ret)} <small>${ppt(A.pre3.excess_pp)} so VN-Index</small>` : '—'}</dd></div>
      </dl>
      <div class="tbl-wrap"><table class="cy-tbl"><thead><tr><th>Sau A</th><th>Vào</th><th>Kết thúc</th><th>Rổ (vượt VN-Index)</th><th>VN-Index</th><th>Sụt giảm lớn nhất</th></tr></thead><tbody>${[1, 3, 6].map(n => { const p = A['post' + n]; return `<tr><td>${n} tháng</td><td>${p ? dmy(p.entry) : '—'}</td><td>${p ? dmy(p.end) : '—'}</td><td>${retCell(p)}</td><td>${p ? pct(p.bench) : '—'}</td><td>${p ? pct(p.mdd) : '—'}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="cy-strat">${strat}</p>
      <p class="cy-why">${esc(C.explain(e))}</p>
    </div>
  </div>
  <div class="card cy-card cy-wide" data-block-id="cy-events-table">
    <div class="chart-title">Tất cả sự kiện của góc nhìn ${esc(v.label.toLowerCase())} (mẫu nhỏ)</div>
    <div class="chart-sub">${S.n} sự kiện: ${S.up} đi lên, ${S.down} đi xuống · lợi suất rổ tính từ phiên đầu tiên sau A; vượt = rổ – VN-Index (đ.p.)</div>
    <div class="tbl-wrap"><table class="cy-tbl cy-all"><thead><tr><th>#</th><th>Loại</th><th>Tháng đầu</th><th>A</th><th>B</th><th>3T trước A</th><th>Sau 1T</th><th>Sau 3T</th><th>Sau 6T</th><th>Sụt giảm 6T</th><th>Sớm – chờ / giữ</th></tr></thead><tbody>${E.map((x, i) => {
      const p6 = x.A?.post6, sw = x.type === 'upturn' ? (x.early_vs_wait ? ppt(x.early_vs_wait.diff_pp) : '—') : (x.hold_vs_reduce ? 'giữ ' + pct(x.hold_vs_reduce.hold) : '—');
      const ex = p => p && fin(p.excess_pp) ? `${pct(p.ret)}<small>${ppt(p.excess_pp)}</small>` : '<span class="cy-na">—</span>';
      return `<tr class="${i === k ? 'on' : ''}" data-ev="${i}" tabindex="0"><td>${i + 1}</td><td><span class="cy-tag cy-${x.type}">${typeName(x.type)}</span></td><td>${mLabel(x.first_period)}</td><td>${dmy(x.signal_known)}</td><td>${x.B?.date ? dmy(x.B.date) : `<span class="cy-na">${esc(x.B?.pending ? 'chờ ' + qLabel(x.B.q) : /Ngoài phạm vi/.test(x.B?.status || '') ? 'ngoài phạm vi BCTC' : 'không có')}</span>`}</td><td>${ex(x.A?.pre3)}</td><td>${ex(x.A?.post1)}</td><td>${ex(x.A?.post3)}</td><td>${ex(p6)}</td><td>${p6 ? pct(p6.mdd) : '—'}</td><td>${sw}</td></tr>`;
    }).join('')}</tbody></table></div>
    <p class="cy-stat"><b>Mẫu nhỏ, xem từng trường hợp; không đọc thành xác suất.</b> Sau tín hiệu đi lên, rổ vượt VN-Index 6 tháng: ${rng(S.upExcess6)}; mua sớm trừ chờ B: ${rng(S.earlyMinusWait)}. Sau tín hiệu đi xuống, rổ vượt VN-Index 6 tháng: ${rng(S.downExcess6)}.</p>
    <div class="pw-src">Nguồn: ${esc(v.op.source)}; ${esc(SRC.fin.replace(/, \d{4}-\d\d-\d\d$/, ''))}; ${esc(SRC.px)}; tự tính</div>
  </div>`;
  host.querySelectorAll('[data-ev]').forEach(n => { const go = () => selectEvent(+n.dataset.ev, 'A'); n.addEventListener('click', go); if (n.tagName === 'TR') n.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }); });
}

/* ---------- 6. Dữ liệu và phương pháp ---------- */
function s6(host) {
  const v = V(), ops = v.op.rows;
  const miss = ops.filter(r => r.flag).map(r => `${mLabel(r.p)}: ${r.flag}`);
  const noKnown = v.fin.filter(r => !r.known).map(r => qLabel(r.q));
  host.innerHTML = `<div class="cy-m-grid">
    <div><h4>Mã trong góc nhìn ${esc(v.label.toLowerCase())}</h4><p>Rổ giá (${v.tickers.length}): ${esc(v.tickers.join(', '))}.</p><p>Mẫu tài chính (${v.fin_tickers.length}): ${esc(v.fin_tickers.join(', '))}${v.fin_excluded.length ? `. Không cộng công ty con khi công ty mẹ cùng mẫu: ${esc(v.fin_excluded.map(x => x.ticker + ' (thuộc ' + x.parent + ')').join(', '))}` : ''}.</p>
      <h4>Chuỗi vận hành</h4><p>${esc(v.op.label)} · ${esc(v.op.unit)} · ${esc(v.op.scope)} · ${esc(v.op.freq)}.</p><p>${esc(v.op.note)}</p>
      ${miss.length ? `<p><b>Kỳ thiếu hoặc không đủ:</b> ${esc(miss.slice(0, 12).join('; '))}${miss.length > 12 ? ` … (${miss.length} kỳ)` : ''}.</p>` : ''}
      ${noKnown.length ? `<p><b>Quý thiếu ngày công bố</b> (không dùng khi chọn thời điểm, không tính lợi suất B): ${esc(noKnown.join(', '))}.</p>` : ''}</div>
    <div><h4>Quy ước</h4><ul>${(P.meta?.conventions || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>
    <div><h4>Nguồn</h4><ul>${Object.values(P.meta?.sources || {}).map(t => `<li>${esc(t)}</li>`).join('')}</ul><p>Dữ liệu dựng ${esc(dmy((P.built_at || '').slice(0, 10)))}. Pha và sự kiện tính sẵn bởi build_power_cycle.py; trang chỉ lọc theo ngày, đổi gốc và vẽ.</p>
      <p><button type="button" class="cy-btn" data-cy="csv">Xuất CSV</button> <small>Vận hành, tài chính, giá rổ và VN-Index theo phiên, sự kiện của góc nhìn đang chọn.</small></p></div>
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
  if (st.asof) note.innerHTML = `<b>Đang xem tại thời điểm ${dmy(st.asof)}.</b> Mục 1, 2 và 4 chỉ dùng số đã công bố tới ngày này; mục 3 và 5 hiện cả diễn biến sau đó để đối chiếu (vùng xám trên chart giá).`;
  const S = s1(q('s1'));
  q('asof').textContent = `Dữ liệu mới nhất: vận hành ${mLabel(S.dates.op)} · BCTC ${qLabel(S.dates.fin)} · giá ${dmy(S.dates.price)}`;
  try { s2(q('s2')); } catch (e) { console.error('[power-cycle] s2', e); }
  try { s3(q('s3')); } catch (e) { console.error('[power-cycle] s3', e); }
  try { s4(q('s4')); } catch (e) { console.error('[power-cycle] s4', e); }
  try { s5(q('s5')); } catch (e) { console.error('[power-cycle] s5', e); }
  try { s6(q('s6')); } catch (e) { console.error('[power-cycle] s6', e); }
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
  const o = S.op, f = S.fin, r = S.px.r6 || S.px.r3, n = S.px.r6 ? 6 : 3;
  const sec = el('section', 'pp-cycle-sum'); sec.setAttribute('aria-label', 'Chu kỳ ngành – tóm tắt');
  sec.innerHTML = `<div class="cys-k">Chu kỳ ngành · Toàn ngành</div><div class="cys-items">
    <div><small>Pha vận hành · ${o ? mLabel(o.row.p) : '—'}</small><b>${esc(o?.phaseLabel || '—')}</b><span>${o ? `Điện sản xuất toàn quốc, 3 tháng so cùng kỳ ${pct(o.row.g3)}; chế độ đã xác nhận: ${o.regime === 'up' ? 'cải thiện' : o.regime === 'down' ? 'suy yếu' : 'chưa có'}` : ''}</span></div>
    <div><small>Xác nhận lợi nhuận · ${f ? qLabel(f.row.q) : '—'}</small><b>${esc(f ? (f.row.phase === 'unclear' ? 'Chưa rõ' : f.phaseLabel) : '—')}</b><span>${f ? `${esc(finShort(f.row))}, cùng mẫu ${f.coverage} mã; ${f.regime && o?.regime ? (f.regime === o.regime ? 'cùng chiều vận hành' : 'ngược chiều vận hành') : ''}` : ''}</span></div>
    <div><small>Rổ ${S.tickers.length} mã so VN-Index · ${n} tháng</small><b>${r ? esc(ppt(r.excess_pp)) : '—'}</b><span>${r ? `Rổ ${pct(r.ret)}, VN-Index ${pct(r.bench)} (${dmy(r.start)}–${dmy(r.end)})` : ''}</span></div>
  </div><button type="button" class="cys-go">Xem chu kỳ ngành →</button>`;
  sec.querySelector('.cys-go').addEventListener('click', () => open('all'));
  return sec;
}
function open(view) {
  const u = new URL(location.href); u.searchParams.set('cy', view || 'all'); u.searchParams.delete('ev'); u.searchParams.delete('asof');
  history.pushState({cy: view || 'all'}, '', u.pathname + u.search + '#mt15');
  window.showMajorTab?.('mt15'); window.scrollTo({top: 0, behavior: 'instant'}); onShow();
}

window.PowerCycle = {summaryCard, open, csv: () => C.csv(P, st.view), state: st, render: () => render(), select: selectEvent, setAsof: d => setAsof(d, true), setView: v => { if (hasContent(v)) { st.view = v; st.ev = -1; st.q = null; writeUrl(false); render(); } }};
const start = () => {
  const pane = document.getElementById('pane-mt15'); if (!pane) return;
  new MutationObserver(onShow).observe(pane, {attributes: true, attributeFilter: ['hidden', 'class']});
  onShow();
};
addEventListener('popstate', () => { if (location.hash === '#mt15') onShow(); });
if (window.DienBoot) DienBoot.add(820, start); else document.addEventListener('DOMContentLoaded', start);
})();
