/* Điện · Chu kỳ ngành · mục 06 — chart event study / early vs confirm / nhóm nguồn / win rate.
   window.PowerBtEvtUI = {chart02, chart03, chart04B, chart06}(card, ctx) -> Chart[]  (Chart.js 4.4.1, không animation) */
(function () {
'use strict';
const COLOR = {early: '#159A9C', confirm: '#2938A8', bh: '#5B7083', bench: '#8A8F98', up: '#159A9C', down: '#861C52',
  grp: {hydro: '#2938A8', coal: '#3d4653', gas: '#c98a00', re: '#2a9fa3'}};
const GLAB = {hydro: 'Thủy điện', coal: 'Nhiệt điện than', gas: 'Nhiệt điện khí', re: 'Điện tái tạo', all: 'Toàn hệ thống'};
const BASIS = [['abs', 'Tuyệt đối'], ['excess', 'Excess vs VN-Index'], ['excess_liq', 'Liquidity-adjusted'], ['paths', 'Individual paths']];
const fin = v => typeof v === 'number' && isFinite(v);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const pctS = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v * 100).toFixed(d).replace('.', ',') + '%' : '—';
const pct0 = (v, d = 0) => fin(v) ? (v * 100).toFixed(d).replace('.', ',') + '%' : '—';
const dmy = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : '—'; };
const ms = s => { const t = Date.parse(s); return fin(t) ? t : null; };
const DAY = 864e5;
const hex = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };

const reg = new Set();   // card -> rebuild khi đổi theme
let obs = null;
function watchTheme(card, rebuild) {
  reg.add({card, rebuild});
  if (obs || typeof MutationObserver === 'undefined') return;
  obs = new MutationObserver(() => reg.forEach(r => { if (!r.card.isConnected) reg.delete(r); else r.rebuild(); }));
  obs.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
}
const isDark = ctx => { try { return ctx.helpers && ctx.helpers.dark ? !!ctx.helpers.dark() : document.documentElement.dataset.theme === 'dark'; } catch (e) { return false; } };
const ink = dk => dk ? {ink: '#E5E7EB', mut: '#A3A3A3', grid: '#2A2A2A', axis: '#6B7280', tipBg: '#1F1F1F', tipBd: '#3A3A3A'} : {ink: '#334155', mut: '#64748B', grid: '#EEF0F6', axis: '#94A3B8', tipBg: '#1D2678', tipBd: '#1D2678'};

/* ---------- khung thẻ ---------- */
function shell(card, title, sub) {
  card.innerHTML = `<div class="pbe-h"><div class="chart-title">${esc(title)}</div><div class="chart-sub">${esc(sub)}</div></div>
    <div class="pbe-ctl"></div><div class="pbe-leg"></div><div class="pbe-cv"></div>`;
  return {ctl: card.querySelector('.pbe-ctl'), leg: card.querySelector('.pbe-leg'), cv: card.querySelector('.pbe-cv')};
}
function seg(host, opts, cur, on, label) {
  const w = document.createElement('div'); w.className = 'pbe-seg'; w.setAttribute('role', 'group'); if (label) w.setAttribute('aria-label', label);
  opts.forEach(([k, t, dis]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.k = k;
    b.className = k === cur ? 'on' : ''; b.setAttribute('aria-pressed', k === cur); if (dis) { b.disabled = true; b.title = dis; }
    b.onclick = () => on(k); w.appendChild(b); });
  host.appendChild(w);
}
function legend(host, items) {
  host.innerHTML = items.map(i => `<span class="pbe-k"><i style="${i.band ? `background:${hex(i.c, .22)};border:1px solid ${hex(i.c, .55)}` : i.dash ? `border-top:2px dashed ${i.c};height:0;background:none` : `background:${i.c}`}"></i>${esc(i.t)}</span>`).join('');
}
function unavailable(cv, why) {
  cv.innerHTML = `<div class="pbe-na"><b>Data Unavailable</b><span>${esc(why || 'Chưa có dữ liệu cho bộ lọc này.')}</span></div>`;
}
function newCanvas(cv) { cv.innerHTML = '<div class="pbe-cw"><canvas></canvas></div>'; return cv.querySelector('canvas'); }
function destroyAll(out) { out.splice(0).forEach(c => { try { c.destroy(); } catch (e) {} }); }

/* ---------- plugin: vạch T0, nền trước T0, đường 0, đường 50% ---------- */
function guides(o) {
  return {id: 'pbeGuides', beforeDatasetsDraw(ch) {
    const {ctx, chartArea: a, scales: {x, y}} = ch; if (!a || !x || !y) return;
    ctx.save();
    if (o.preT0) { const x0 = x.getPixelForValue(0); ctx.fillStyle = o.dk ? 'rgba(255,255,255,.05)' : 'rgba(29,38,120,.045)'; ctx.fillRect(a.left, a.top, Math.max(0, x0 - a.left), a.bottom - a.top); }
    ctx.restore();
  }, afterDatasetsDraw(ch) {
    const {ctx, chartArea: a, scales: {x, y}} = ch; if (!a || !x || !y) return;
    ctx.save(); ctx.lineWidth = 1;
    if (o.zero !== false && y.min <= 0 && y.max >= 0) { const y0 = y.getPixelForValue(0); ctx.strokeStyle = COLOR.bench; ctx.setLineDash([]); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(a.left, y0); ctx.lineTo(a.right, y0); ctx.stroke(); }
    if (fin(o.ref) && y.min <= o.ref && y.max >= o.ref) { const yr = y.getPixelForValue(o.ref); ctx.strokeStyle = COLOR.bench; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a.left, yr); ctx.lineTo(a.right, yr); ctx.stroke(); }
    if (o.preT0) {
      const x0 = x.getPixelForValue(0); ctx.setLineDash([4, 3]); ctx.strokeStyle = o.dk ? '#E5E7EB' : '#1D2678'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(x0, a.top); ctx.lineTo(x0, a.bottom); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '600 11px system-ui,sans-serif'; ctx.fillStyle = o.dk ? '#E5E7EB' : '#1D2678'; ctx.textBaseline = 'top';
      ctx.textAlign = 'left'; ctx.fillText('T0', x0 + 4, a.top + 3);
      ctx.fillStyle = o.dk ? '#A3A3A3' : '#64748B'; ctx.font = '11px system-ui,sans-serif'; ctx.textAlign = 'right';
      const lab = x0 - a.left > 250 ? 'Chỉ để quan sát, không phải lợi suất thực hiện được' : 'Chỉ quan sát';
      if (ctx.measureText(lab).width < x0 - a.left - 12) ctx.fillText(lab, x0 - 6, a.top + 3);
    }
    ctx.restore();
  }};
}

/* ---------- series helpers ---------- */
function bandSets(S, i0) {
  // S: {label,color,x:[],med,p25,p75}; trả 3 dataset: p25 (fill +1), p75, median
  const pts = k => S.x.map((xv, i) => ({x: xv, y: fin(S[k][i]) ? S[k][i] : null}));
  return [
    {label: S.label + ' P25', data: pts('p25'), borderWidth: 0, pointRadius: 0, fill: '+1', backgroundColor: hex(S.color, .14), _band: true, spanGaps: false},
    {label: S.label + ' P75', data: pts('p75'), borderWidth: 0, pointRadius: 0, fill: false, _band: true, spanGaps: false},
    {label: S.label, data: pts('med'), borderColor: S.color, backgroundColor: S.color, borderWidth: 2.2, pointRadius: 0, pointHoverRadius: 3, tension: 0, _med: true, _S: S, spanGaps: false}
  ];
}
function baseOpts(dk, o) {
  const c = ink(dk);
  return {responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false, axis: 'x'},
    layout: {padding: {top: 4, right: 6}},
    plugins: {legend: {display: false}, tooltip: Object.assign({backgroundColor: c.tipBg, borderColor: c.tipBd, borderWidth: 1, padding: 9, cornerRadius: 6, displayColors: true, boxWidth: 8, boxHeight: 8,
      filter: it => !it.dataset._band && !it.dataset._path}, o.tooltip || {})},
    scales: {
      x: Object.assign({type: 'linear', grid: {color: c.grid}, border: {color: c.axis}, ticks: {color: c.mut, font: {size: 11}, maxRotation: 0, autoSkip: true},
        title: {display: !!o.xTitle, text: o.xTitle || '', color: c.mut, font: {size: 11}}}, o.x || {}),
      y: Object.assign({grid: {color: c.grid}, border: {display: false}, ticks: {color: c.mut, font: {size: 11}, callback: v => pct0(v)}}, o.y || {})}};
}
function mkChart(cv, cfg, out, dk, gopt) {
  const cvs = newCanvas(cv);
  cfg.plugins = (cfg.plugins || []).concat([guides(Object.assign({dk}, gopt))]);
  const ch = new Chart(cvs.getContext('2d'), cfg); out.push(ch);
  cvs.setAttribute('role', 'img'); return ch;
}
const tipVal = (it, extra) => ` ${it.dataset.label}: ${pctS(it.parsed.y)}${extra ? ' · ' + extra : ''}`;

/* ---------- lọc sự kiện / tính lại phân vị từ paths theo as-of, range ---------- */
const RANGE_Y = {'3y': 3, '5y': 5, '10y': 10};
function evFilter(E, view, f, asof) {
  const evs = (E.views[view] && E.views[view].events) || [], map = {};
  const lo = asof && RANGE_Y[f.range] ? ms(asof) - RANGE_Y[f.range] * 365.25 * DAY : null;
  evs.forEach(e => map[e.id] = e);
  return {map, evs, lo, asofMs: asof ? ms(asof) : null};
}
function quant(arr, q) {
  const a = arr.filter(fin).sort((x, y) => x - y); if (!a.length) return null;
  const p = (a.length - 1) * q, i = Math.floor(p), r = p - i; return a[i] + (a[i + 1] != null ? (a[i + 1] - a[i]) * r : 0);
}
/* stat gốc {n,median,p25,p75,paths}; trả {n, med, p25, p75, paths(đã lọc)} đã cắt theo as-of/range hoặc null + why */
function groupStat(E, view, grp, sigKey, ctx, rel) {
  const f = ctx.f, asof = ctx.asof || f.asof || null;
  if (!grp || !grp.median) return {why: 'Thiếu chuỗi event study.'};
  const needFilter = !!asof || (RANGE_Y[f.range] && asof) || false;
  const F = evFilter(E, view, f, asof);
  const rangeNeeded = RANGE_Y[f.range] && (asof || E.asof);
  const cut = needFilter || rangeNeeded;
  const paths = Array.isArray(grp.paths) ? grp.paths : null;
  if (!cut || !paths) {
    if (asof && E.asof && ms(asof) < ms(E.asof) && !paths) return {why: 'Thiếu dữ liệu từng sự kiện (paths) để cắt theo ngày As-of.'};
    return {n: grp.n, med: grp.median, p25: grp.p25, p75: grp.p75, paths: paths || []};
  }
  const nowMs = F.asofMs != null ? F.asofMs : ms(E.asof);
  const lo = RANGE_Y[f.range] && nowMs ? nowMs - RANGE_Y[f.range] * 365.25 * DAY : null;
  const keep = [];
  paths.forEach(p => {
    const e = F.map[p.id]; if (!e) { keep.push({id: p.id, path: p.path, ent: null}); return; }
    const ent = ms(sigKey === 'B' ? e.entry_B : e.entry_A); if (ent == null) return;
    if (F.asofMs != null && ent > F.asofMs) return;
    if (lo != null && ent < lo) return;
    keep.push({id: p.id, path: p.path, ent, e});
  });
  const med = [], p25 = [], p75 = [];
  rel.forEach((w, i) => {
    const vals = keep.map(k => {
      const v = k.path[i]; if (!fin(v)) return null;
      if (w > 0 && F.asofMs != null && k.ent != null && k.ent + w * 7 * DAY > F.asofMs) return null;
      return v;
    }).filter(fin);
    const ok = vals.length >= 1; med.push(ok ? quant(vals, .5) : null); p25.push(ok ? quant(vals, .25) : null); p75.push(ok ? quant(vals, .75) : null);
  });
  if (!keep.length) return {why: 'Không có sự kiện nào trong phạm vi/As-of đã chọn.'};
  return {n: keep.length, med, p25, p75, paths: keep};
}
const evtTip = (E, view, id) => { const e = ((E.views[view] || {}).events || []).find(x => x.id === id); return e; };

/* ---------- vùng chọn nhóm tín hiệu (up/down × A/B) ---------- */
function pickGroups(f) {
  const s = f.sigType === 'up' ? ['up'] : f.sigType === 'down' ? ['down'] : ['up', 'down'];
  const m = f.method === 'early' ? ['A'] : f.method === 'confirm' ? ['B'] : f.method === 'bh' ? ['A'] : ['A', 'B'];
  return {s, m};
}
const SIGL = {up: 'Phục hồi', down: 'Suy giảm'}, MET = {A: 'Early', B: 'Confirmation'};

/* ================= chart 02 ================= */
function chart02(card, ctx) {
  const out = [], E = ctx.E || {}, h = ctx.helpers || {};
  let basis = 'abs', mode = 'abs';
  const view = ctx.view || (ctx.f && ctx.f.view) || 'all';
  const draw = () => {
    destroyAll(out); const dk = isDark(ctx), c = ink(dk);
    const V = E.views && E.views[view], es = V && V.event_study, rel = E.rel_weeks;
    const {ctl, leg, cv} = shell(card, 'Event study quanh T0',
      'Lợi suất tích lũy quanh ngày tín hiệu (median, dải P25–P75), chuẩn hóa 0 tại T0 · trục: tuần tương đối');
    seg(ctl, BASIS.map(b => [b[0], b[1]]), mode, k => { mode = k; if (k !== 'paths') basis = k; draw(); }, 'Cơ sở tính');
    if (!V || !es || !Array.isArray(rel) || !rel.length) return unavailable(cv, V && V.unavailable ? V.unavailable : 'Chưa có dữ liệu event study.');
    const grp = es[basis]; if (!grp) return unavailable(cv, 'Thiếu cơ sở ' + basis + '.');
    const {s, m} = pickGroups(ctx.f || {}); const ds = [], items = [], notes = [];
    s.forEach(sg => m.forEach(mt => {
      const raw = grp[sg] && grp[sg][mt]; if (!raw) return;
      const st = groupStat(E, view, raw, mt, ctx, rel); if (st.why) { notes.push(st.why); return; }
      if (!st.n) return;
      const color = (s.length > 1 && m.length === 1) ? COLOR[sg] : m.length > 1 || mt === 'B' ? (mt === 'B' ? COLOR.confirm : COLOR.early) : COLOR.early;
      const col = s.length > 1 && m.length > 1 ? (mt === 'A' ? (sg === 'up' ? COLOR.early : '#0E6E70') : (sg === 'up' ? COLOR.confirm : '#6A74C9')) : color;
      const label = `${SIGL[sg]} · ${MET[mt]} (n=${st.n})`;
      const S = {label, color: col, x: rel, med: st.med, p25: st.p25, p75: st.p75};
      if (mode === 'paths') st.paths.slice(0, 60).forEach(p => ds.push({label: p.id, data: rel.map((w, i) => ({x: w, y: fin(p.path[i]) && !(p.ent != null && ctx.asof && w > 0 && p.ent + w * 7 * DAY > ms(ctx.asof)) ? p.path[i] : null})),
        borderColor: hex(col, .22), borderWidth: 1, pointRadius: 0, tension: 0, _path: true, spanGaps: false}));
      const withBand = mode !== 'paths' && s.length * m.length <= 2;
      if (withBand) bandSets(S).forEach(d => ds.push(d)); else ds.push(bandSets(S)[2]);
      items.push({c: col, t: label}); if (withBand) items.push({c: col, t: 'P25–P75', band: true});
    }));
    if (!ds.length) return unavailable(cv, notes[0] || 'Không đủ sự kiện cho bộ lọc đã chọn.');
    if (mode === 'paths') items.push({c: COLOR.bench, t: 'Từng sự kiện (mờ)'});
    items.push({c: COLOR.bench, t: basis === 'abs' ? 'Mốc 0' : 'Mốc 0 = bằng benchmark', dash: true}); legend(leg, items);
    const nf = v => (v < 0 ? 'T' : 'T+') + v;
    const ch = mkChart(cv, {type: 'line', data: {datasets: ds}, options: baseOpts(dk, {xTitle: 'Tuần tương đối so với T0 (T−13 … T+52)',
      x: {min: rel[0], max: rel[rel.length - 1], ticks: {color: c.mut, font: {size: 11}, stepSize: 13, callback: v => nf(v)}, afterBuildTicks: ax => { ax.ticks = []; for (let v = Math.ceil(rel[0] / 13) * 13; v <= rel[rel.length - 1]; v += 13) ax.ticks.push({value: v}); if (ax.ticks.every(t => t.value !== 0)) ax.ticks.push({value: 0}); }},
      tooltip: {callbacks: {title: its => its.length ? `Tuần ${nf(its[0].parsed.x)}${its[0].parsed.x < 0 ? ' (trước T0 — chỉ quan sát)' : ''}` : '',
        label: it => { const S = it.dataset._S; const i = rel.indexOf(it.parsed.x); return S ? ` ${it.dataset.label}: ${pctS(it.parsed.y)} · P25–P75: ${pctS(S.p25[i])} … ${pctS(S.p75[i])}` : tipVal(it); }}}}), plugins: []}, out, dk, {preT0: true});
    ch.canvas.setAttribute('aria-label', 'Event study quanh T0');
  };
  draw(); watchTheme(card, draw); return out;
}

/* ================= chart 03 ================= */
function chart03(card, ctx) {
  const out = [], E = ctx.E || {};
  let mode = 'same_hold';
  const view = ctx.view || (ctx.f && ctx.f.view) || 'all';
  const draw = () => {
    destroyAll(out); const dk = isDark(ctx), c = ink(dk);
    const V = E.views && E.views[view], ev = V && V.early_vs_confirm;
    const {ctl, leg, cv} = shell(card, 'Early (A) vs Confirmation (B)',
      'Lợi suất tích lũy từ ngày vào lệnh, chỉ các sự kiện có đủ cả hai tín hiệu · median và dải P25–P75 · benchmark = 0');
    seg(ctl, [['same_hold', 'Cùng thời gian nắm giữ'], ['same_end', 'Cùng mốc kết thúc']], mode, k => { mode = k; draw(); }, 'Chế độ so sánh');
    if (!V || !ev || !ev[mode]) return unavailable(cv, V && V.unavailable ? V.unavailable : 'Chưa có dữ liệu so sánh Early và Confirmation.');
    const D = ev[mode], A = D.A, B = D.B;
    if (!A || !B || !A.median || !B.median) return unavailable(cv, 'Thiếu chuỗi Early/Confirmation.');
    const asof = ctx.asof || (ctx.f && ctx.f.asof) || null; let maxW = A.median.length - 1;
    if (asof && E.asof && ms(asof) < ms(E.asof)) {
      const F = evFilter(E, view, ctx.f || {}, asof), ids = ev.paired_ids || [];
      let late = false, lastEnt = 0;
      ids.forEach(id => { const e = F.map[id]; const t = e && ms(e.entry_B); if (t == null || t > F.asofMs) late = true; else lastEnt = Math.max(lastEnt, t); });
      if (late || !ids.length) return unavailable(cv, 'Một số sự kiện chưa được xác nhận tại ngày As-of; cần dữ liệu từng sự kiện để cắt.');
      maxW = Math.min(maxW, Math.floor((F.asofMs - lastEnt) / (7 * DAY)));
      if (maxW < 1) return unavailable(cv, 'Chưa đủ tuần sau vào lệnh tại ngày As-of.');
    }
    const W = (A.weeks && A.weeks.length ? A.weeks : A.median.map((_, i) => i)).slice(0, maxW + 1);
    const mkS = (k, S, col, lab) => ({label: `${lab} (n=${S.n})`, color: col, x: W, med: S.median.slice(0, maxW + 1), p25: (S.p25 || []).slice(0, maxW + 1), p75: (S.p75 || []).slice(0, maxW + 1)});
    const sA = mkS('A', A, COLOR.early, 'Early (A)'), sB = mkS('B', B, COLOR.confirm, 'Confirmation (B)');
    const ds = bandSets(sA).concat(bandSets(sB));
    const unc = (ev.unconfirmed_ids || []).length, pr = (ev.paired_ids || []).length;
    card.querySelector('.chart-sub').textContent += ` · ${pr} cặp so sánh${unc ? `, ${unc} sự kiện chưa được xác nhận (không so sánh)` : ''}`;
    legend(leg, [{c: COLOR.early, t: sA.label}, {c: COLOR.early, t: 'P25–P75', band: true}, {c: COLOR.confirm, t: sB.label}, {c: COLOR.confirm, t: 'P25–P75', band: true}, {c: COLOR.bench, t: 'Benchmark 0', dash: true}]);
    const xt = mode === 'same_end' ? 'Tuần kể từ vào lệnh Early (B giữ tiền mặt đến ngày vào lệnh của B)' : 'Tuần kể từ ngày vào lệnh của chính mỗi tín hiệu';
    mkChart(cv, {type: 'line', data: {datasets: ds}, options: baseOpts(dk, {xTitle: xt, x: {min: 0, max: maxW, ticks: {color: c.mut, font: {size: 11}, stepSize: 13, callback: v => 'T+' + v}},
      tooltip: {callbacks: {title: its => its.length ? `Tuần +${its[0].parsed.x} kể từ vào lệnh` : '',
        label: it => { const S = it.dataset._S, i = it.parsed.x; return S ? ` ${it.dataset.label}: ${pctS(it.parsed.y)} · P25–P75: ${pctS(S.p25[i])} … ${pctS(S.p75[i])}` : tipVal(it); }}}})}, out, dk, {});
  };
  draw(); watchTheme(card, draw); return out;
}

/* ================= chart 04B ================= */
function chart04B(card, ctx) {
  const out = [], E = ctx.E || {};
  let dir = (ctx.f && ctx.f.sigType === 'down') ? 'down' : 'up', sig = 'own';
  const draw = () => {
    destroyAll(out); const dk = isDark(ctx), c = ink(dk), rel = E.rel_weeks;
    const own = (E.signal_scope && E.signal_scope.own_signal_available) || {};
    const anyOwn = ['hydro', 'coal', 'gas', 're'].some(k => own[k]);
    if (!anyOwn) sig = 'system';
    const {ctl, leg, cv} = shell(card, 'Event study theo nhóm nguồn điện',
      'Lợi suất tích lũy vượt VN-Index quanh T0 của từng nhóm (median) · trục: tuần tương đối');
    seg(ctl, [['up', 'Phục hồi'], ['down', 'Suy giảm']], dir, k => { dir = k; draw(); }, 'Loại tín hiệu');
    seg(ctl, [['system', 'Tín hiệu hệ thống'], anyOwn ? ['own', 'Tín hiệu riêng nhóm'] : ['own', 'Tín hiệu riêng nhóm', 'Chưa đủ lịch sử và ngày công bố cho tín hiệu riêng nhóm']], sig, k => { sig = k; draw(); }, 'Nguồn tín hiệu');
    if (!E.views || !Array.isArray(rel)) return unavailable(cv, 'Chưa có dữ liệu event study theo nhóm.');
    const mt = (ctx.f && ctx.f.method === 'confirm') ? 'B' : 'A';
    const ds = [], items = [], miss = [];
    const keys = sig === 'system' ? ['all'] : ['hydro', 'coal', 'gas', 're'];
    keys.forEach(k => {
      const V = E.views[k]; if (!V) return;
      if (sig === 'own' && own[k] === false) { miss.push(GLAB[k]); return; }
      const es = V.event_study;
      const raw = es && es.excess && es.excess[dir] && es.excess[dir][mt]; if (!raw || !raw.median) { miss.push(GLAB[k]); return; }
      const st = groupStat(E, k, raw, mt, ctx, rel); if (st.why || !st.n) { miss.push(GLAB[k]); return; }
      const S = {label: `${GLAB[k]} (n=${st.n})`, color: k === 'all' ? '#1D2678' : COLOR.grp[k], x: rel, med: st.med, p25: st.p25, p75: st.p75};
      ds.push(bandSets(S)[2]); items.push({c: S.color, t: S.label});
    });
    if (!ds.length) return unavailable(cv, sig === 'own' ? 'Chưa có tín hiệu riêng nhóm đủ lịch sử.' : 'Chưa có dữ liệu cho nhóm nguồn điện.');
    if (miss.length) items.push({c: COLOR.bench, t: 'Thiếu: ' + miss.join(', ')});
    items.push({c: COLOR.bench, t: 'Benchmark 0', dash: true}); legend(leg, items);
    const nf = v => (v < 0 ? 'T' : 'T+') + v;
    mkChart(cv, {type: 'line', data: {datasets: ds}, options: baseOpts(dk, {xTitle: 'Tuần tương đối so với T0 (T−13 … T+52)',
      x: {min: rel[0], max: rel[rel.length - 1], ticks: {color: c.mut, font: {size: 11}, callback: v => nf(v)}, afterBuildTicks: ax => { ax.ticks = []; for (let v = Math.ceil(rel[0] / 13) * 13; v <= rel[rel.length - 1]; v += 13) ax.ticks.push({value: v}); if (ax.ticks.every(t => t.value !== 0)) ax.ticks.push({value: 0}); }},
      tooltip: {callbacks: {title: its => its.length ? `Tuần ${nf(its[0].parsed.x)}${its[0].parsed.x < 0 ? ' (chỉ quan sát)' : ''}` : '', label: it => tipVal(it)}}})}, out, dk, {preT0: true});
  };
  draw(); watchTheme(card, draw); return out;
}

/* ================= chart 06 ================= */
const HOLDM = {'1': 1, '3': 3, '6': 6, '12': 12};
function chart06(card, ctx) {
  const out = [], E = ctx.E || {};
  let hold = HOLDM[ctx.f && ctx.f.hold] ? String(ctx.f.hold) : '3';
  const view = ctx.view || (ctx.f && ctx.f.view) || 'all';
  const draw = () => {
    destroyAll(out); const dk = isDark(ctx), c = ink(dk);
    const V = E.views && E.views[view], wr = V && V.winrate, minN = fin(E.min_n) ? E.min_n : 5;
    const {ctl, leg, cv} = shell(card, 'Win rate lũy kế theo thời gian',
      `Tỷ lệ sự kiện vượt VN-Index trong kỳ nắm, lũy kế theo ngày đủ kỳ · chỉ hiện khi n ≥ ${minN} · dải = Wilson 95% (mẫu không chồng lấn)`);
    seg(ctl, [['1', '1M'], ['3', '3M'], ['6', '6M'], ['12', '12M']], hold, k => { hold = k; draw(); }, 'Kỳ nắm giữ');
    const W = wr && wr[hold]; if (!W || !Array.isArray(W.dates)) return unavailable(cv, V && V.unavailable ? V.unavailable : 'Chưa có dữ liệu win rate.');
    const f = ctx.f || {}, asof = ctx.asof || f.asof || null, asofMs = asof ? ms(asof) : null, hm = HOLDM[hold];
    const endMs = asofMs != null ? asofMs : ms(E.asof);
    const lo = RANGE_Y[f.range] && endMs ? endMs - RANGE_Y[f.range] * 365.25 * DAY : null;
    const idx = W.dates.map((d, i) => i).filter(i => {
      const t = ms(W.dates[i]); if (t == null) return false;
      if (asofMs != null && t > asofMs) return false;   // dates = ngày đủ kỳ nắm (kết quả được biết); chưa đủ kỳ tại As-of thì ẩn
      return lo == null || t >= lo;
    });
    const sers = [];
    const want = f.method === 'early' ? ['early'] : f.method === 'confirm' ? ['confirm'] : ['early', 'confirm'];
    want.forEach(k => {
      const S = W[k]; if (!S || !Array.isArray(S.p)) return;
      const pts = idx.map(i => ({x: ms(W.dates[i]), i, p: S.p[i], lo: (S.lo_eff || S.lo || [])[i], hi: (S.hi_eff || S.hi || [])[i], ne: (S.n_eff || [])[i], k: S.k && S.k[i], n: S.n && S.n[i]}))
        .filter(q => fin(q.n) ? q.n >= minN : fin(q.p)).map(q => (fin(q.p) ? q : Object.assign(q, {p: null})));
      if (pts.some(q => fin(q.p))) sers.push({k, col: k === 'early' ? COLOR.early : COLOR.confirm, lab: k === 'early' ? 'Early (A)' : 'Confirmation (B)', pts});
    });
    if (!sers.length) return unavailable(cv, `Chưa đủ mẫu (cần n ≥ ${minN}) ở kỳ nắm ${hold}M.`);
    const ds = [], items = [];
    sers.forEach(S => {
      const a = S.pts.filter(q => fin(q.p));
      ds.push({label: S.lab + ' lo', data: a.map(q => ({x: q.x, y: fin(q.lo) ? q.lo : null})), borderWidth: 0, pointRadius: 0, fill: '+1', backgroundColor: hex(S.col, .13), _band: true, stepped: 'after'});
      ds.push({label: S.lab + ' hi', data: a.map(q => ({x: q.x, y: fin(q.hi) ? q.hi : null})), borderWidth: 0, pointRadius: 0, fill: false, _band: true, stepped: 'after'});
      ds.push({label: S.lab, data: a.map(q => ({x: q.x, y: q.p, q})), borderColor: S.col, backgroundColor: S.col, borderWidth: 2.2, pointRadius: 3, pointHoverRadius: 5, stepped: 'after'});
      items.push({c: S.col, t: S.lab}, {c: S.col, t: 'Wilson 95%', band: true});
    });
    items.push({c: COLOR.bench, t: 'Ngưỡng 50%', dash: true}); legend(leg, items);
    const xs = ds.flatMap(d => d.data.map(p => p.x)).filter(fin), x0 = Math.min.apply(null, xs) - (new Set(xs).size < 2 ? 120 * DAY : 0), x1 = Math.max.apply(null, xs) + (new Set(xs).size < 2 ? 120 * DAY : 0);
    mkChart(cv, {type: 'line', data: {datasets: ds}, options: baseOpts(dk, {
      x: {min: x0, max: x1, ticks: {color: c.mut, font: {size: 11}, callback: v => new Date(v).getUTCFullYear()}, afterBuildTicks: ax => {
        const y0 = new Date(x0).getUTCFullYear(), y1 = new Date(x1).getUTCFullYear(), st = Math.max(1, Math.ceil((y1 - y0 + 1) / 8)); ax.ticks = [];
        for (let y = y0; y <= y1 + 1; y += st) { const v = Date.UTC(y, 0, 1); if (v >= x0 && v <= x1) ax.ticks.push({value: v}); } }},
      y: {min: 0, max: 1, ticks: {color: c.mut, font: {size: 11}, stepSize: .25, callback: v => pct0(v)}},
      tooltip: {mode: 'nearest', callbacks: {title: its => its.length ? `Đủ kỳ nắm ngày ${dmy(new Date(its[0].parsed.x).toISOString())} · kỳ nắm ${hold}M` : '',
        label: it => { const q = it.raw && it.raw.q; return q ? [` ${it.dataset.label}: ${pct0(q.p, 1)} (${q.k}/${q.n} sự kiện vượt VN-Index)`, `  Wilson 95%${fin(q.ne) ? ` (n hiệu dụng ${q.ne})` : ''}: ${pct0(q.lo, 0)} – ${pct0(q.hi, 0)}`, '  Các kỳ nắm giữ có thể chồng lấn nên mẫu không hoàn toàn độc lập'] : tipVal(it); }}}}), plugins: []}, out, dk, {ref: .5, zero: false});
  };
  draw(); watchTheme(card, draw); return out;
}

window.PowerBtEvtUI = {chart02, chart03, chart04B, chart06};
})();
