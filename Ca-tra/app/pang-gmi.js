/* Cá tra › Bức tranh ngành › Thị trường xuất khẩu (Global Pangasius Market Intelligence).
   Dữ liệu: window.PANG_GMI_CORE (data/pangasius/market/gmi-core.js) + gmi-<thị trường>.js nạp theo sub-tab, dựng bởi
   scripts/build_pangasius_gmi.py (NOAA FOSS, UN Comtrade, VASEP, BCB, Federal Register). Nhập khẩu do nước nhập báo cáo
   (CIF/customs) không trộn với xuất khẩu FOB của Việt Nam. Level A = đúng loài cá tra; B = proxy cá da trơn (HS6).
   Mỗi chart: nguồn + kỳ + trạng thái ở chân, ≤2 câu nhận định tính từ chính chuỗi số. Thiếu dữ liệu thì không tạo chart. */
(() => {
'use strict';
if (document.body.dataset.seafoodLine !== 'pang' || !window.PangKit) return;
const CORE = window.PANG_GMI_CORE; if (!CORE || !CORE.available?.length) return;
const K = window.PangKit, {C, nf, sg, mon} = K;
const fin = Number.isFinite, BASE = '../data/pangasius/market/';
const WINS = [['1Y', 12], ['3Y', 36], ['5Y', 60], ['10Y', 120], ['All', 1e9]];
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* bỏ qua */ } } };
const st = {win: store.get('gmi-win') || '5Y', tab: 'overview', sel: {}, redraw: {}, stale: {}, panes: {}, btn: {}};
const winN = () => (WINS.find(w => w[0] === st.win) || WINS[2])[1];
const OVM = ['us', 'cn', 'hk', 'br', 'mx', 'uk', 'eu'];
const PCOL = [C.navy, C.red, C.gold, C.teal, C.plum, C.light, C.grey, '#5b8def', '#e08a2e'];

/* ---------- nạp dữ liệu (cache) ---------- */
const cache = {};
const mlist = (m0, n) => { const o = []; let y = +m0.slice(0, 4), m = +m0.slice(5, 7); for (let i = 0; i < n; i++) { o.push(`${y}-${String(m).padStart(2, '0')}`); if (++m === 13) { y++; m = 1; } } return o; };
function prep(r) { if (r.months) return r; r.months = mlist(r.m0, r.n); r.mask = Object.values(r.series)[0].v.map(x => x == null); r.last_i = r.n - 1; return r; }
function load(mk) {
  return cache[mk] || (cache[mk] = new Promise((res, rej) => {
    if (window.PANG_GMI_DATA?.[mk]) return res(prep(window.PANG_GMI_DATA[mk]));
    const s = document.createElement('script'); s.src = `${BASE}gmi-${mk}.js?v=${encodeURIComponent(CORE.built)}`;
    s.onload = () => window.PANG_GMI_DATA?.[mk] ? res(prep(window.PANG_GMI_DATA[mk])) : rej(new Error(mk)); s.onerror = () => rej(new Error(mk)); document.head.append(s);
  }));
}
const has = mk => CORE.available.includes(mk);

/* ---------- toán chuỗi (mảng cùng độ dài theo tháng, null = chưa công bố) ---------- */
const A = (r, prods, partner, f) => { const out = r.mask.map(m => m ? null : 0); for (const p of prods) { const s = r.series[p + '|' + partner]; if (!s) continue; const a = s[f]; for (let i = 0; i < out.length; i++) if (out[i] != null) out[i] = a[i] == null ? null : out[i] + a[i]; } return out; };
const pad = (a, n) => a.length >= n ? a : a.concat(Array(n - a.length).fill(null));
const roll = (a, n) => a.map((_, i) => { if (i < n - 1) return null; let s = 0; for (let j = i - n + 1; j <= i; j++) { if (a[j] == null) return null; s += a[j]; } return s; });
const yoy = a => a.map((x, i) => i >= 12 && x != null && a[i - 12] != null && a[i - 12] > 0 ? x / a[i - 12] - 1 : null);
const div = (a, b) => a.map((x, i) => x != null && b[i] != null && b[i] > 0 ? x / b[i] : null);
const lastI = a => { for (let i = a.length - 1; i >= 0; i--) if (a[i] != null) return i; return -1; };
const sumArr = arrs => arrs[0].map((_, i) => arrs.reduce((s, a) => s == null || a[i] == null ? null : s + a[i], 0));
const M = (a, k) => a.map(x => x == null ? null : x / k);
const pc = (x, d = 0) => x == null ? '—' : sg(x * 100, d) + '%';
const win = (n, last) => { const i1 = last == null ? n - 1 : last; return [Math.max(0, i1 - winN() + 1), i1]; };
const cut = (a, i0, i1) => a.slice(i0, i1 + 1);
const pp = x => x == null ? '—' : sg(x * 100, 1) + ' điểm %';

/* ---------- thành phần dùng chung ---------- */
const CID = {};
function newCard(tab, title, sub) { CID[tab] = (CID[tab] || 0) + 1; return K.card(`gmi-${tab}-${CID[tab]}`, title, sub); }
function reg(tab, fn) { (st.redraw[tab] = st.redraw[tab] || []).push(fn); fn(); }
function note(c, text) { c.querySelector(':scope>.pw-src-note')?.remove(); const n = document.createElement('div'); n.className = 'pw-src-note'; n.textContent = text; c.append(n); }
function foot(c, r, extra) {
  const lv = r.level === 'A' ? 'Level A' : 'Level B (proxy cá da trơn HS6)';
  K.src(c, `${r.source}; ${lv}`); note(c, `${r.valuation} · ${mon(r.months[r.mask.indexOf(false)])}–${mon(r.months[r.last_i])} · cập nhật ${r.fetched}${extra ? ' · ' + extra : ''}`);
}
function footMulti(c, raws, extra) { const lasts = raws.map(r => r.months[r.last_i]).sort(); K.src(c, `${[...new Set(raws.map(r => r.source))].join('; ')}; ${raws.every(r => r.level === 'A') ? 'Level A' : 'Level B (proxy cá da trơn HS6)'}`); note(c, `${[...new Set(raws.map(r => r.valuation))].join('/')} · đến ${mon(lasts[0])} · cập nhật ${raws[0].fetched}${extra ? ' · ' + extra : ''}`); }
const tipPct = { callbacks: { label: x => x.raw == null ? null : `${x.dataset.label}: ${nf(x.raw, 1)}%` } };
const lineDs = (label, data, color, extra) => Object.assign({ type: 'line', label, data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0, spanGaps: false, yAxisID: 'y' }, extra || {});
const barDs = (label, data, color, extra) => Object.assign({ type: 'bar', label, data, backgroundColor: color, borderRadius: 2, yAxisID: 'y' }, extra || {});
function setTitle(c, t) { c.querySelector('.chart-title').textContent = t; }
const METRIC = { v: ['Kim ngạch', 'triệu USD', 0, 1e6], q: ['Sản lượng', 'nghìn tấn', 1, 1e6], p: ['Đơn giá', 'USD/kg', 2, 1] };
const MODE = { m: ['Tháng', 1], r3: ['Rolling 3M', 3], r12: ['Rolling 12M', 12] };

/* Tracker: nhiều series, chuyển Kim ngạch/Sản lượng/Đơn giá và Tháng/R3M/R12M. def() → {months, last, series:[{label,color,v,q}]} */
function tracker(tab, c, def, o = {}) {
  let metric = o.metric || 'v', mode = o.mode || 'm';
  const draw = () => {
    const D = def(), [i0, i1] = win(D.months.length, D.last), lab = cut(D.months, i0, i1).map(mon), n = MODE[mode][1];
    const [mn, unit, d, div_] = METRIC[metric];
    const ds = D.series.map((s, j) => {
      const v = n > 1 ? roll(s.v, n) : s.v, q = n > 1 ? roll(s.q, n) : s.q;
      const a = metric === 'p' ? v.map((x, i) => x != null && q[i] > 0 ? x / q[i] : null) : (metric === 'v' ? v : q).map(x => x == null ? null : x / div_);
      return lineDs(s.label, cut(a, i0, i1), s.color || PCOL[j % PCOL.length], { borderWidth: j === 0 ? 2.6 : 1.8 });
    });
    setTitle(c, `${o.title} — ${mn.toLowerCase()} (${unit}${metric !== 'p' && n > 1 ? ', ' + MODE[mode][0] : ''})`);
    K.draw(c, { data: { labels: lab, datasets: ds }, options: { plugins: { tooltip: { callbacks: { label: x => x.raw == null ? null : `${x.dataset.label}: ${nf(x.raw, d)}` } } }, scales: { x: K.xAxis(), y: K.axis(unit, { beginAtZero: metric !== 'p' }) } } });
    const t = o.insight && o.insight(D, metric, mode); if (t) K.insight(c, t);
  };
  K.seg(c, [['v', 'Kim ngạch'], ['q', 'Sản lượng'], ['p', 'Đơn giá']].filter(x => !o.metrics || o.metrics.includes(x[0])), metric, k => { metric = k; draw(); });
  K.seg(c, [['m', 'Tháng'], ['r3', 'R3M'], ['r12', 'R12M']], mode, k => { mode = k; draw(); });
  reg(tab, draw);
}
/* Cơ cấu (stacked area, % tổng): def() → {months,last,series:[{label,color,x:[...]}]} dùng giá trị x (đã làm trơn R3M nếu cần) */
function shareArea(tab, c, def, o = {}) {
  const draw = () => {
    const D = def(), [i0, i1] = win(D.months.length, D.last), lab = cut(D.months, i0, i1).map(mon);
    const tot = D.series[0].x.map((_, i) => D.series.reduce((s, z) => s == null || z.x[i] == null ? null : s + z.x[i], 0));
    const ds = D.series.map((s, j) => lineDs(s.label, cut(s.x.map((x, i) => x != null && tot[i] > 0 ? x / tot[i] * 100 : null), i0, i1), s.color || PCOL[j % PCOL.length], { fill: true, borderWidth: 0.6, stack: 's' }));
    K.draw(c, { data: { labels: lab, datasets: ds }, options: { plugins: { tooltip: tipPct }, scales: { x: K.xAxis(), y: K.axis('% tổng', { stacked: true, min: 0, max: 100 }) } } });
    const t = o.insight && o.insight(D, tot); if (t) K.insight(c, t);
  };
  reg(tab, draw);
}
/* Đường % (thị phần, chiết khấu, tỷ trọng…): def() → {months,last,series:[{label,color,a:[ratio]}]} */
function pctLine(tab, c, def, o = {}) {
  const draw = () => {
    const D = def(), [i0, i1] = win(D.months.length, D.last);
    const ds = D.series.map((s, j) => lineDs(s.label, cut(s.a, i0, i1).map(x => x == null ? null : x * 100), s.color || PCOL[j % PCOL.length], { borderWidth: j === 0 ? 2.6 : 1.8 }));
    K.draw(c, { data: { labels: cut(D.months, i0, i1).map(mon), datasets: ds }, options: { plugins: { tooltip: tipPct }, scales: { x: K.xAxis(), y: K.axis(o.unit || '%') } } });
    const t = o.insight && o.insight(D); if (t) K.insight(c, t);
  };
  reg(tab, draw);
}
/* Heatmap DOM (không phải bảng): rows [{label, a:[ratio], onClick}] */
function heatmap(c, months, rows, ncol) {
  const host = c.querySelector('.pang-cv, .gmi-heat'); host.style.height = 'auto'; host.className = 'gmi-heat';
  const i1 = Math.max(...rows.map(r => lastI(r.a))), i0 = Math.max(0, i1 - ncol + 1), labs = cut(months, i0, i1);
  const col = x => x == null ? 'rgba(138,147,166,.12)' : x >= 0 ? `rgba(39,175,149,${Math.min(1, x / 0.5) * 0.85 + 0.08})` : `rgba(211,47,47,${Math.min(1, -x / 0.5) * 0.85 + 0.08})`;
  host.innerHTML = `<div class="row hd"><div class="rl"></div>${labs.map((m, i) => `<div class="c">${i % 3 === 0 ? mon(m) : ''}</div>`).join('')}</div>` +
    rows.map(r => `<div class="row"><div class="rl">${r.label}</div>${cut(r.a, i0, i1).map((x, i) => `<div class="c" style="background:${col(x)}" title="${r.label} · ${mon(labs[i])}: ${x == null ? 'chưa có' : pc(x, 0)}"></div>`).join('')}</div>`).join('');
}
function spark(a, color = C.navy) {
  const v = a.filter(x => x != null); if (v.length < 2) return '';
  const lo = Math.min(...v), hi = Math.max(...v), w = 100, h = 24;
  const pts = a.map((x, i) => x == null ? null : `${(i / (a.length - 1) * w).toFixed(1)},${(h - 2 - (hi === lo ? 0.5 : (x - lo) / (hi - lo)) * (h - 4)).toFixed(1)}`).filter(Boolean).join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline fill="none" stroke="${color}" stroke-width="1.6" points="${pts}"/></svg>`;
}
function kpi(l, v, unit, d, sp) {
  const e = document.createElement('div'); e.className = 'gmi-kpi';
  e.innerHTML = `<div class="l">${l}</div><div class="v">${v}${unit ? ` <small>${unit}</small>` : ''}</div>${d != null ? `<div class="d ${d >= 0 ? 'up' : 'dn'}">${pc(d, 1)} so cùng kỳ</div>` : ''}${sp || ''}`;
  return e;
}
const el = (cls, html, tag = 'div') => { const e = document.createElement(tag); e.className = cls; if (html != null) e.innerHTML = html; return e; };
function summary(items) { const e = el('gmi-sum', '<h4>Tóm tắt thị trường</h4>'); const u = el('', null, 'ul'); items.filter(Boolean).forEach(t => u.append(el('', t, 'li'))); e.append(u); return e; }
function grid(two, ...cards) { const g = el('gmi-grid' + (two ? ' two' : '')); cards.filter(Boolean).forEach(c => g.append(c)); return g; }

/* ---------- phân tích ---------- */
function seasonDev(a) { // thực tế / trung bình cùng tháng 5 năm trước − 1 (cần ≥3 năm)
  return a.map((x, i) => { if (x == null) return null; const p = []; for (let k = 1; k <= 5; k++) { const y = a[i - 12 * k]; if (y != null && y > 0) p.push(y); } return p.length >= 3 ? x / (p.reduce((s, z) => s + z, 0) / p.length) - 1 : null; });
}
function holidaySeason(a, months, dates, ks) { // chỉ số = tháng quan sát / TB 12 tháng quanh lễ; trục = tháng so với tháng lễ
  const out = [];
  Object.entries(dates).forEach(([y, d]) => {
    const hm = months.indexOf(d.slice(0, 7)); if (hm < 6 || hm + 5 >= a.length) return;
    const win12 = a.slice(hm - 6, hm + 6); if (win12.some(x => x == null)) return;
    const base = win12.reduce((s, x) => s + x, 0) / 12; if (!(base > 0)) return;
    out.push({ y: +y, date: d, vals: ks.map(k => a[hm + k] / base) });
  });
  return out;
}
function seasonCard(tab, c, getA, getMonths, o = {}) {
  let mode = 'dev';
  const draw = () => {
    const a = getA(), months = getMonths(), last = lastI(a), [i0, i1] = win(a.length, last);
    if (mode === 'dev') {
      const dv = seasonDev(a);
      K.draw(c, { data: { labels: cut(months, i0, i1).map(mon), datasets: [barDs('Lệch so với TB cùng tháng 5 năm trước', cut(dv, i0, i1).map(x => x == null ? null : x * 100), cut(dv, i0, i1).map(x => x != null && x < 0 ? C.red : C.teal))] },
        options: { plugins: { tooltip: tipPct, legend: { display: false } }, scales: { x: K.xAxis(), y: K.axis('% so với mùa vụ') } } });
    } else {
      const ly = +months[last].slice(0, 4), yrs = []; for (let y = ly - 5; y < ly; y++) yrs.push(y);
      const at = (y, m) => { const i = months.indexOf(`${y}-${String(m).padStart(2, '0')}`); return i < 0 ? null : a[i]; };
      const stat = m => { const v = yrs.map(y => at(y, m)).filter(x => x != null); return v.length >= 3 ? [Math.min(...v), Math.max(...v), v.reduce((s, x) => s + x, 0) / v.length] : [null, null, null]; };
      const S = Array.from({ length: 12 }, (_, m) => stat(m + 1)), kv = x => x == null ? null : x / 1e6;
      K.draw(c, { data: { labels: Array.from({ length: 12 }, (_, i) => 'T' + (i + 1)), datasets: [
        lineDs('Thấp nhất 5 năm', S.map(s => kv(s[0])), 'rgba(138,147,166,.5)', { borderWidth: 0 }), lineDs('Cao nhất 5 năm', S.map(s => kv(s[1])), 'rgba(138,147,166,.5)', { borderWidth: 0, fill: '-1', backgroundColor: 'rgba(154,165,216,.28)' }),
        lineDs('Trung bình 5 năm', S.map(s => kv(s[2])), C.grey, { borderDash: [4, 3] }), lineDs(`Năm ${ly - 1}`, Array.from({ length: 12 }, (_, m) => kv(at(ly - 1, m + 1))), C.light), lineDs(`Năm ${ly}`, Array.from({ length: 12 }, (_, m) => kv(at(ly, m + 1))), C.navy, { borderWidth: 2.8, pointRadius: 2 })] },
        options: { plugins: { tooltip: { callbacks: { label: x => x.raw == null ? null : `${x.dataset.label}: ${nf(x.raw, 2)} nghìn tấn` } } }, scales: { x: K.xAxis(), y: K.axis('nghìn tấn/tháng', { beginAtZero: true }) } } });
    }
    const dv = seasonDev(a), li = lastI(dv);
    if (li >= 0) { const r3 = roll(a, 3), base = r3.map((x, i) => { const p = []; for (let k = 1; k <= 5; k++) if (r3[i - 12 * k] != null) p.push(r3[i - 12 * k]); return p.length >= 3 && x != null ? x / (p.reduce((s, z) => s + z, 0) / p.length) - 1 : null; }); const l3 = lastI(base);
      K.insight(c, `${mon(months[li])}: sản lượng ${pc(dv[li], 0)} so với trung bình cùng tháng 5 năm trước` + (l3 >= 0 ? `; 3 tháng đến ${mon(months[l3])} ${pc(base[l3], 0)}.` : '.')); }
  };
  K.seg(c, [['dev', 'Độ lệch mùa vụ'], ['range', 'Biên độ theo tháng']], mode, k => { mode = k; draw(); });
  reg(tab, draw);
}
function holidayCard(tab, c, getA, getMonths, dates, ks, name, note) {
  const draw = () => {
    const a = getA(), months = getMonths(), S = holidaySeason(a, months, dates, ks);
    if (!S.length) { K.charts[c.dataset.blockId]?.destroy(); c.querySelector(':scope>.chart-insight')?.remove(); c.querySelector('.pang-cv').textContent = 'Chưa đủ tháng liên tục quanh lễ để dựng chart.'; return; }
    const prior = S.slice(0, -1), avg = ks.map((_, j) => prior.length ? prior.reduce((s, x) => s + x.vals[j], 0) / prior.length : null);
    const recent = S.slice(-3), lab = ks.map(k => k === 0 ? `T (${name})` : `T${k > 0 ? '+' : '−'}${Math.abs(k)}`);
    K.draw(c, { data: { labels: lab, datasets: [
      ...recent.map((s, j) => lineDs(`${s.y} (${s.date.slice(8, 10)}/${s.date.slice(5, 7)})`, s.vals, [C.light, C.gold, C.navy][3 - recent.length + j], { borderWidth: j === recent.length - 1 ? 2.8 : 1.8, pointRadius: 3 })),
      ...(prior.length > 1 ? [lineDs(`TB ${prior.length} năm trước`, avg, C.grey, { borderDash: [4, 3] })] : [])] },
      options: { plugins: { tooltip: { callbacks: { label: x => x.raw == null ? null : `${x.dataset.label}: ${nf(x.raw, 2)}× TB 12 tháng quanh lễ` } } }, scales: { x: K.xAxis(), y: K.axis('× trung bình 12 tháng') } } });
    const L = S.at(-1), peak = L.vals.indexOf(Math.max(...L.vals));
    K.insight(c, `Năm ${L.y}: tháng cao nhất là ${lab[peak].replace(/ \(.*\)/, '')} (${nf(L.vals[peak], 2)}× trung bình)` + (avg[peak] != null ? `, so với ${nf(avg[peak], 2)}× của ${prior.length} năm trước.` : '.') + ` ${note || ''}`.trimEnd());
  };
  reg(tab, draw);
}
const EVPLUGIN = { id: 'gmiEv', afterDatasetsDraw(ch) { const ev = ch.options.gmiEv || []; const {ctx, chartArea: ar, scales: {x}} = ch; ctx.save(); ctx.font = '10px Inter,Arial'; ctx.textAlign = 'center';
  ev.forEach((e, n) => { const px = x.getPixelForValue(e.i); if (px < ar.left || px > ar.right) return; ctx.strokeStyle = 'rgba(134,28,82,.55)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(px, ar.top + 12); ctx.lineTo(px, ar.bottom); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = C.plum; ctx.beginPath(); ctx.arc(px, ar.top + 7, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(String(e.n), px, ar.top + 10.5); }); ctx.restore(); } };
function corr(x, y) { const p = x.map((a, i) => [a, y[i]]).filter(z => z[0] != null && z[1] != null && isFinite(z[0]) && isFinite(z[1])); const n = p.length; if (n < 24) return {r: null, n}; const mx = p.reduce((s, z) => s + z[0], 0) / n, my = p.reduce((s, z) => s + z[1], 0) / n; let sxy = 0, sxx = 0, syy = 0; p.forEach(z => { sxy += (z[0] - mx) * (z[1] - my); sxx += (z[0] - mx) ** 2; syy += (z[1] - my) ** 2; }); return {r: sxx && syy ? sxy / Math.sqrt(sxx * syy) : null, n}; }

/* nhận định ngắn từ chính chuỗi */
function trackInsight(label) {
  return (D, metric, mode) => {
    const s = D.series[0], v3 = roll(s.v, 3), q3 = roll(s.q, 3), i = lastI(v3); if (i < 12) return '';
    const yv = v3[i] / v3[i - 12] - 1, yq = q3[i - 0] / q3[i - 12] - 1, up = (v3[i] / q3[i]) / (v3[i - 12] / q3[i - 12]) - 1;
    if (![yv, yq, up].every(fin)) return '';
    return `${label || s.label}, 3 tháng đến ${mon(D.months[i])}: ${nf(v3[i] / 1e6, 1)} triệu USD (${pc(yv, 0)} YoY), sản lượng ${pc(yq, 0)}, đơn giá ${nf(v3[i] / q3[i], 2)} USD/kg (${pc(up, 0)}).` +
      (Math.abs(yq) > Math.abs(up) ? ' Biến động chủ yếu do sản lượng.' : ' Biến động chủ yếu do đơn giá.');
  };
}

/* ---------- khung nhiều sub-tab ---------- */
const GROUPS = {
  us: ['pang_fillet', 'tilapia', 'pollock', 'cod', 'ictalurus'],
  usLabel: { pang_fillet: 'Cá tra', tilapia: 'Rô phi', pollock: 'Minh thái Alaska', cod: 'Cá tuyết', ictalurus: 'Cá nheo Mỹ' },
  usCol: { pang_fillet: C.navy, tilapia: C.red, pollock: C.gold, cod: C.plum, ictalurus: C.teal }};
const VN_P = mk => mk === 'us' ? ['pang_fillet', 'pang_whole'] : ['h030462', 'h030324'];
const FILLET = mk => mk === 'us' ? 'pang_fillet' : 'h030462';
const ctry = k => k.split('|')[1].slice(2).toLowerCase().replace(/\b\w/g, s => s.toUpperCase());
const levelBadge = r => `<span class="gmi-lv ${r.level}">Level ${r.level}</span>`;
const tabHead = (title, rs, extra) => el('gmi-note', `${rs.map(levelBadge).join('')}<b>${title}</b> — ${rs.map(r => `${r.label}: ${r.species_status}; ${r.valuation}; đến ${mon(r.months[r.last_i])}`).join(' · ')}.${extra ? ' ' + extra : ''}`);

/* ----- Tổng quan toàn cầu ----- */
async function renderOverview(pane) {
  const keys = CORE.available.filter(k => OVM.includes(k)), raws = await Promise.all(keys.map(load));
  const N = Math.max(...raws.map(r => r.n)), months = mlist('2015-01', N);
  const rows = raws.map(r => { const P = VN_P(r.market), F = FILLET(r.market); return { mk: r.market, r, label: CORE.markets[r.market].label, region: CORE.markets[r.market].region, tab: CORE.markets[r.market].tab,
    v: pad(A(r, P, 'VN', 'v'), N), q: pad(A(r, P, 'VN', 'q'), N), fv: pad(A(r, [F], 'VN', 'v'), N), fq: pad(A(r, [F], 'VN', 'q'), N) }; });
  const nObs = a => a.filter(x => x != null).length, newest = Math.max(...rows.map(x => lastI(x.v))), ok = rows.filter(x => nObs(x.v) >= 27 && newest - lastI(x.v) <= 6), pending = rows.filter(x => !ok.includes(x));
  pane.append(el('gmi-note', `<span class="gmi-lv A">A</span><span class="gmi-lv">B</span><b>Nguồn cung Việt Nam theo số nhập khẩu của từng thị trường</b> (Comtrade/NOAA, CIF/customs — không phải xuất khẩu FOB của Việt Nam; xuất khẩu theo tháng từng thị trường chưa có nguồn công khai: Việt Nam không báo cáo Comtrade theo tháng, VASEP chỉ có tổng tháng và thị trường theo năm). Phạm vi: ${ok.map(x => x.label).join(', ')}${pending.length ? `; chưa vào tổng hợp (chậm công bố hoặc đang nạp lịch sử): ${pending.map(x => `${x.label}${lastI(x.v) >= 0 ? ' (đến ' + mon(months[lastI(x.v)]) + ')' : ''}`).join(', ')}` : ''}. Mỹ dùng customs value (không gồm cước, bảo hiểm), các nước còn lại CIF: tỷ trọng giữa các nước lệch khoảng 10% về cơ sở định giá. Giai đoạn 1 chưa có EU27, ASEAN, Trung Đông.`));
  if (!ok.length) return;
  const ref = Math.min(...ok.map(x => lastI(x.v))), agg = f => months.map((_, i) => i <= ref ? ok.reduce((s, x) => s == null || x[f][i] == null ? null : s + x[f][i], 0) : null);
  const V = agg('v'), Q = agg('q'), V3 = roll(V, 3), V12 = roll(V, 12), Q3 = roll(Q, 3);
  const r12 = ok.map(x => roll(x.v, 12)), tot12 = V12[ref], sh = r12.map(a => a[ref] / tot12), top3 = [...sh].sort((a, b) => b - a).slice(0, 3).reduce((s, z) => s + z, 0);
  const kp = el('gmi-kpis'); const y3 = V3[ref] / V3[ref - 12] - 1;
  kp.append(kpi('Kim ngạch 3 tháng', nf(V3[ref] / 1e6, 0), 'triệu USD', y3, spark(cut(V, ref - 23, ref).map(x => x))), kpi('Sản lượng 3 tháng', nf(Q3[ref] / 1e6, 1), 'nghìn tấn', Q3[ref] / Q3[ref - 12] - 1),
    kpi('Đơn giá nhập (Việt Nam)', nf(V3[ref] / Q3[ref], 2), 'USD/kg', (V3[ref] / Q3[ref]) / (V3[ref - 12] / Q3[ref - 12]) - 1), kpi('Rolling 3M YoY', pc(y3, 1), '', null),
    kpi('Rolling 12M kim ngạch', nf(V12[ref] / 1e6, 0), 'triệu USD', V12[ref] / V12[ref - 12] - 1), kpi('Tỷ trọng Top 3 thị trường', nf(top3 * 100, 0) + '%', `(R12M, ${ok.length} thị trường)`, null));
  pane.append(kp);
  const base = months[ref];

  /* 1. Global Market Monitor */
  const mc = newCard('ov', 'Global Market Monitor — nguồn cung Việt Nam theo thị trường', `3 tháng đến ${mon(base)} (kỳ chung của các thị trường) · bấm vào dòng để mở sub-tab thị trường`);
  const COLS = [['val', 'Kim ngạch (triệu USD)'], ['vol', 'Sản lượng (nghìn tấn)'], ['asp', 'Đơn giá (USD/kg)'], ['yoy', 'YoY tháng'], ['r3', 'R3M YoY'], ['sh', 'Tỷ trọng R12M'], ['ct', 'Đóng góp tăng trưởng'], ['sp', 'Sparkline 24T'], ['last', 'Kỳ mới nhất']];
  const stM = { sort: 'val', dir: -1, q: '', region: '', cols: new Set(COLS.map(x => x[0])) };
  const baseTot = ok.reduce((s, x) => s + roll(x.v, 3)[ref - 12], 0);
  const calc = x => { const v3 = roll(x.v, 3), q3 = roll(x.q, 3), y = x.v[ref - 12] > 0 ? x.v[ref] / x.v[ref - 12] - 1 : null;
    return { x, val: v3[ref], vol: q3[ref], asp: q3[ref] > 0 ? v3[ref] / q3[ref] : null, yoy: y, r3: v3[ref - 12] > 0 ? v3[ref] / v3[ref - 12] - 1 : null, sh: roll(x.v, 12)[ref] / tot12, ct: (v3[ref] - v3[ref - 12]) / baseTot, last: lastI(x.v) }; };
  const ctl = el('gmi-ctl');
  ctl.innerHTML = `<input type="search" placeholder="Tìm thị trường" aria-label="Tìm thị trường"><select aria-label="Khu vực"><option value="">Mọi khu vực</option>${[...new Set(ok.map(x => x.region))].map(r => `<option>${r}</option>`).join('')}</select><details><summary style="cursor:pointer;font-size:12px">Cột hiển thị</summary><div>${COLS.map(([k, t]) => `<label style="display:block;font-size:12px"><input type="checkbox" data-c="${k}" checked> ${t}</label>`).join('')}</div></details>`;
  const mon_ = el('gmi-mon'); mc.querySelector('.pang-cv').replaceWith(mon_); mc.querySelector('.pang-ctls').append(ctl);
  const tbl = () => {
    const R = ok.map(calc).filter(r => (!stM.region || r.x.region === stM.region) && r.x.label.toLowerCase().includes(stM.q.toLowerCase())).sort((a, b) => stM.sort === 'name' ? stM.dir * a.x.label.localeCompare(b.x.label) : stM.dir * ((a[stM.sort] ?? -1e18) - (b[stM.sort] ?? -1e18)));
    const cell = { val: r => nf(r.val / 1e6, 1), vol: r => nf(r.vol / 1e6, 2), asp: r => nf(r.asp, 2), yoy: r => `<span class="${r.yoy >= 0 ? 'pos' : 'neg'}">${pc(r.yoy, 0)}</span>`, r3: r => `<span class="${r.r3 >= 0 ? 'pos' : 'neg'}">${pc(r.r3, 0)}</span>`,
      sh: r => nf(r.sh * 100, 1) + '%', ct: r => pp(r.ct), sp: r => `<div style="width:90px">${spark(cut(r.x.v, ref - 23, ref))}</div>`, last: r => mon(months[r.last]) };
    const cs = COLS.filter(([k]) => stM.cols.has(k));
    mon_.innerHTML = `<table><thead><tr><th data-s="name">Thị trường ${levelBadge(ok[0].r).replace(/Level \w/, '')}</th>${cs.map(([k, t]) => `<th data-s="${k}">${t}${stM.sort === k ? (stM.dir < 0 ? ' ▼' : ' ▲') : ''}</th>`).join('')}</tr></thead><tbody>${R.map(r => `<tr class="go" data-m="${r.x.mk}"><td>${r.x.label} <span class="gmi-lv ${r.x.r.level}">${r.x.r.level}</span></td>${cs.map(([k]) => `<td>${cell[k](r)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    mon_.querySelectorAll('th').forEach(h => h.onclick = () => { const k = h.dataset.s; if (k === 'sp') return; stM.dir = stM.sort === k ? -stM.dir : -1; stM.sort = k; tbl(); });
    mon_.querySelectorAll('tr.go').forEach(tr => tr.onclick = () => go(CORE.markets[tr.dataset.m].tab, tr.dataset.m));
  };
  ctl.querySelector('input').oninput = e => { stM.q = e.target.value; tbl(); }; ctl.querySelector('select').onchange = e => { stM.region = e.target.value; tbl(); };
  ctl.querySelectorAll('input[data-c]').forEach(i => i.onchange = () => { i.checked ? stM.cols.add(i.dataset.c) : stM.cols.delete(i.dataset.c); tbl(); });
  tbl();
  const top = ok.map(calc).sort((a, b) => b.val - a.val)[0];
  K.insight(mc, `${top.x.label} dẫn đầu với ${nf(top.sh * 100, 0)}% kim ngạch R12M; tổng ${ok.length} thị trường 3 tháng đến ${mon(base)} ${pc(y3, 0)} so cùng kỳ.`);
  K.src(mc, `${[...new Set(ok.map(x => x.r.source))].join('; ')} · mirror CIF/customs · đến ${mon(base)} · Level A (Mỹ) / B (còn lại)`);
  pane.append(mc);

  /* 2. Heatmap tăng trưởng */
  const hc = newCard('ov', 'Export Growth Heatmap — R3M YoY theo thị trường', `màu: tăng (xanh) / giảm (đỏ) so cùng kỳ; tối đa 36 tháng gần nhất`);
  let hm = 'v';
  const hdraw = () => { const f = x => { const a = hm === 'v' ? roll(x.v, 3) : hm === 'q' ? roll(x.q, 3) : div(roll(x.v, 3), roll(x.q, 3)); return yoy(a.map((z, i) => i <= ref ? z : null)); };
    heatmap(hc, months, ok.map(x => ({ label: x.label, a: f(x) })), Math.min(36, winN()));
    const lead = ok.map(x => ({ x, y: f(x)[ref] })).filter(z => z.y != null).sort((a, b) => b.y - a.y);
    if (lead.length > 1) K.insight(hc, `${mon(base)}: ${lead[0].x.label} tăng nhanh nhất (${pc(lead[0].y, 0)}), ${lead.at(-1).x.label} yếu nhất (${pc(lead.at(-1).y, 0)}).`); };
  K.seg(hc, [['v', 'Kim ngạch'], ['q', 'Sản lượng'], ['p', 'Đơn giá']], 'v', k => { hm = k; hdraw(); }); reg('overview', hdraw);
  K.src(hc, 'tính từ cùng nguồn Monitor · rolling 3 tháng so cùng kỳ'); pane.append(hc);

  /* 3–4. Volume tracker & price */
  const vt = newCard('ov', 'Global Export Volume Tracker', 'sản lượng cá tra/catfish nhập từ Việt Nam theo thị trường');
  tracker('overview', vt, () => ({ months, last: ref, series: ok.map((x, j) => ({ label: x.label, v: x.v, q: x.q, color: PCOL[j % PCOL.length] })) }), { title: 'Nguồn cung Việt Nam', metric: 'q', mode: 'r3', insight: () => { const t = ok.map(x => ({ x, y: yoy(roll(x.q, 3))[ref] })).filter(z => z.y != null).sort((a, b) => b.y - a.y); return t.length > 1 ? `Sản lượng 3 tháng đến ${mon(base)}: ${t[0].x.label} ${pc(t[0].y, 0)}, ${t.at(-1).x.label} ${pc(t.at(-1).y, 0)} so cùng kỳ.` : ''; } });
  K.src(vt, 'Comtrade/NOAA · mirror · đến ' + mon(base));
  const pt = newCard('ov', 'Export Price by Market — phi lê đông lạnh', 'đơn giá = Σ kim ngạch ÷ Σ sản lượng cùng dạng sản phẩm (không lấy trung bình cộng)');
  tracker('overview', pt, () => ({ months, last: ref, series: ok.map((x, j) => ({ label: x.label, v: x.fv, q: x.fq, color: PCOL[j % PCOL.length] })) }), { title: 'Giá phi lê cá tra Việt Nam', metric: 'p', mode: 'r3', metrics: ['p'], insight: () => { const t = ok.map(x => ({ x, p: div(roll(x.fv, 3), roll(x.fq, 3))[ref] })).filter(z => z.p).sort((a, b) => b.p - a.p); return t.length > 1 ? `Đơn giá phi lê 3 tháng đến ${mon(base)}: cao nhất ${t[0].x.label} ${nf(t[0].p, 2)} USD/kg, thấp nhất ${t.at(-1).x.label} ${nf(t.at(-1).p, 2)} USD/kg.` : ''; } });
  K.src(pt, 'Comtrade/NOAA · mirror CIF/customs · Mỹ Level A, còn lại Level B (HS 030462)');
  pane.append(grid(true, vt, pt));

  /* 5–6. Mix & contribution */
  const mx = newCard('ov', 'Geographic Mix Evolution', 'cơ cấu thị trường nguồn cung Việt Nam, % theo sản lượng (R3M)'); let mxm = 'q';
  shareArea('overview', mx, () => ({ months, last: ref, series: ok.map((x, j) => ({ label: x.label, color: PCOL[j % PCOL.length], x: roll(x[mxm], 3) })) }), { insight: (D, tot) => { const i = ref, a = ok.map((x, j) => ({ x, s: D.series[j].x[i] / tot[i], s0: D.series[j].x[i - 12] / tot[i - 12] })).sort((p, q) => q.s - p.s); return `${a[0].x.label} chiếm ${nf(a[0].s * 100, 0)}% ${mxm === 'v' ? 'kim ngạch' : 'sản lượng'} 3 tháng đến ${mon(base)} (${pp(a[0].s - a[0].s0)} so cùng kỳ).`; } });
  const mxDraw = st.redraw.overview.at(-1);
  K.seg(mx, [['q', 'Sản lượng'], ['v', 'Kim ngạch']], 'q', k => { mxm = k; mxDraw(); });
  K.src(mx, 'Comtrade/NOAA · mirror · tỷ trọng trong các thị trường đã nạp');
  const ct = newCard('ov', 'Market Growth Contribution (điểm %)', 'đóng góp vào tăng trưởng kim ngạch R3M YoY = Δ kim ngạch thị trường ÷ tổng kim ngạch kỳ gốc');
  reg('overview', () => { const r3 = ok.map(x => roll(x.v, 3)), [i0, i1] = win(N, ref), idx = []; for (let i = Math.max(i0, 15); i <= i1; i++) if (r3.every(a => a[i] != null && a[i - 12] != null)) idx.push(i);
    const bse = idx.map(i => r3.reduce((s, a) => s + (a[i - 12] || 0), 0));
    const ds = ok.map((x, j) => barDs(x.label, idx.map((i, k) => r3[j][i] != null && r3[j][i - 12] != null && bse[k] > 0 ? (r3[j][i] - r3[j][i - 12]) / bse[k] * 100 : null), PCOL[j % PCOL.length], { stack: 'a' }));
    const tot = idx.map((_, k) => ds.reduce((s, d) => s + (d.data[k] || 0), 0));
    K.draw(ct, { data: { labels: idx.map(i => mon(months[i])), datasets: [...ds, lineDs('Tổng', tot, C.ink, { borderWidth: 1.6, yAxisID: 'y', order: 0 })] }, options: { plugins: { tooltip: { callbacks: { label: x => x.raw == null ? null : `${x.dataset.label}: ${sg(x.raw, 1)} điểm %` } } }, scales: { x: K.xAxis({ stacked: true }), y: K.axis('điểm %', { stacked: true }) } } });
    const k = idx.length - 1, best = ds.map((d, j) => ({ j, v: d.data[k] })).filter(z => z.v != null).sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
    if (best) K.insight(ct, `${mon(months[idx[k]])}: tổng ${sg(tot[k], 1)} điểm %, trong đó ${ok[best.j].label} ${sg(best.v, 1)} điểm %.`); });
  K.src(ct, 'Comtrade/NOAA · mirror · rolling 3 tháng so cùng kỳ');
  pane.append(grid(true, mx, ct));

  /* 7. Volume–Price–Mix bridge (R12M) */
  const br = newCard('ov', 'Volume–Price–Mix Bridge (R12M)', `kim ngạch 12 tháng đến ${mon(base)} so với 12 tháng trước; tổng các bước khớp biến động`);
  const R12v = ok.map(x => roll(x.v, 12)), R12q = ok.map(x => roll(x.q, 12));
  const in0 = ok.map((_, j) => R12q[j][ref - 12] > 0 && R12q[j][ref] > 0), idxs = ok.map((_, j) => j).filter(j => in0[j]);
  const V0 = idxs.reduce((s, j) => s + R12v[j][ref - 12], 0), Q0 = idxs.reduce((s, j) => s + R12q[j][ref - 12], 0), V1 = idxs.reduce((s, j) => s + R12v[j][ref], 0), Q1 = idxs.reduce((s, j) => s + R12q[j][ref], 0);
  const P0 = V0 / Q0, sumQ1P0 = idxs.reduce((s, j) => s + R12q[j][ref] * R12v[j][ref - 12] / R12q[j][ref - 12], 0);
  const vol = (Q1 - Q0) * P0, mixE = sumQ1P0 - Q1 * P0, priceE = V1 - sumQ1P0, T0 = R12v.reduce((s, a) => s + a[ref - 12], 0), T1 = R12v.reduce((s, a) => s + a[ref], 0), other = (T1 - T0) - (V1 - V0);
  const steps = [['12T trước', T0, null], ['Sản lượng', vol], ['Đơn giá', priceE], ['Cơ cấu thị trường', mixE], ['Thị trường mới/ngừng', other], [`12T đến ${mon(base)}`, T1, null]];
  let cum = T0; const fl = steps.map(([l, v, s]) => { if (s === null) return [0, v / 1e6]; const a = cum; cum += v; return [a / 1e6, cum / 1e6]; });
  K.draw(br, { data: { labels: steps.map(s => s[0]), datasets: [barDs('Kim ngạch', fl, steps.map((s, i) => s[2] === null ? C.navy : s[1] >= 0 ? C.teal : C.red))] }, options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: x => `${steps[x.dataIndex][0]}: ${steps[x.dataIndex][2] === null ? nf(steps[x.dataIndex][1] / 1e6, 0) : sg(steps[x.dataIndex][1] / 1e6, 1)} triệu USD` } } }, scales: { x: K.xAxis(), y: K.axis('triệu USD') } } });
  K.insight(br, `Kim ngạch R12M ${sg((T1 / T0 - 1) * 100, 1)}%: sản lượng ${sg(vol / T0 * 100, 1)} điểm %, đơn giá ${sg(priceE / T0 * 100, 1)}, cơ cấu thị trường ${sg(mixE / T0 * 100, 1)}, thị trường mới/ngừng ${sg(other / T0 * 100, 1)}.`);
  K.src(br, 'Comtrade/NOAA · mirror · phân rã: sản lượng = ΔQ×giá kỳ gốc; đơn giá = Σ q₁×Δp; cơ cấu = Σ q₁p₀ − Q₁P₀');

  /* 8. Concentration */
  const cc = newCard('ov', 'Market Concentration Tracker', 'tỷ trọng kim ngạch R12M trong các thị trường đã nạp; HHI (trục phải, 0–10.000)');
  reg('overview', () => { const [i0, i1] = win(N, ref), idx = []; for (let i = Math.max(i0, 11); i <= i1; i++) if (r12.every(a => a[i] != null)) idx.push(i);
    const S = idx.map(i => { const s = r12.map(a => a[i]); const t = s.reduce((x, y) => x + y, 0); return s.map(z => z / t); }), sorted = S.map(s => [...s].sort((a, b) => b - a));
    const find = k => ok.findIndex(x => x.mk === k), cn = [find('cn'), find('hk')].filter(j => j >= 0), us = find('us');
    K.draw(cc, { data: { labels: idx.map(i => mon(months[i])), datasets: [lineDs('Top 3', sorted.map(s => s.slice(0, 3).reduce((x, y) => x + y, 0) * 100), C.navy), lineDs('Top 5', sorted.map(s => s.slice(0, 5).reduce((x, y) => x + y, 0) * 100), C.light), ...(us >= 0 ? [lineDs('Mỹ', S.map(s => s[us] * 100), C.red)] : []), ...(cn.length ? [lineDs('Trung Quốc (+HK)', S.map(s => cn.reduce((x, j) => x + s[j], 0) * 100), C.gold)] : []),
      lineDs('HHI', S.map(s => s.reduce((x, y) => x + (y * 100) ** 2, 0)), C.plum, { yAxisID: 'y1', borderDash: [4, 3], borderWidth: 1.6 })] }, options: { plugins: { tooltip: { callbacks: { label: x => `${x.dataset.label}: ${nf(x.raw, x.dataset.yAxisID === 'y1' ? 0 : 1)}${x.dataset.yAxisID === 'y1' ? '' : '%'}` } } }, scales: { x: K.xAxis(), y: K.axis('% tổng'), y1: K.axis('HHI', { position: 'right', grid: { display: false } }) } } });
    const k = S.length - 1; K.insight(cc, `Top 3 chiếm ${nf(sorted[k].slice(0, 3).reduce((x, y) => x + y, 0) * 100, 0)}% R12M, HHI ${nf(S[k].reduce((x, y) => x + (y * 100) ** 2, 0), 0)} (cùng kỳ năm trước ${k >= 12 ? nf(S[k - 12].reduce((x, y) => x + (y * 100) ** 2, 0), 0) : '—'}); chỉ tính các thị trường đã nạp.`); });
  K.src(cc, 'Comtrade/NOAA · mirror · rolling 12 tháng');
  pane.append(grid(true, br, cc));

  /* tóm tắt */
  const i3 = ref, sp = V3[i3] / Q3[i3], sp0 = V3[i3 - 12] / Q3[i3 - 12], qy = Q3[i3] / Q3[i3 - 12] - 1;
  pane.prepend(summary([`Nhu cầu: nhập khẩu cá tra/catfish từ Việt Nam của ${ok.length} thị trường 3 tháng đến ${mon(base)} ${pc(y3, 0)} YoY (kim ngạch).`,
    `Nguồn tăng trưởng: sản lượng ${pc(qy, 0)}, đơn giá ${pc(sp / sp0 - 1, 0)} — ${Math.abs(qy) > Math.abs(sp / sp0 - 1) ? 'chủ yếu do sản lượng' : 'chủ yếu do đơn giá'}.`,
    `Cơ cấu: Top 3 chiếm ${nf(top3 * 100, 0)}% kim ngạch R12M; thị phần Việt Nam trong tổng nhập khẩu của từng nước xem ở sub-tab thị trường.`]));
}

/* ----- hàm dùng chung cho sub-tab một thị trường ----- */
function vnShare(r, prods, f = 'q') { return div(A(r, prods, 'VN', f), A(r, prods, 'ALL', f)); }
function marketSummary(r, o) {
  const P = o.prods || [FILLET(r.market)], q = A(r, P, 'VN', 'q'), v = A(r, P, 'VN', 'v'), Q = A(r, o.denom || P, 'ALL', 'q'), i = lastI(q);
  if (i < 12) return null;
  const q3 = roll(q, 3), v3 = roll(v, 3), Q3 = roll(Q, 3), sh = div(q3, Q3), L = months => mon(r.months[i]);
  const items = [`Nhu cầu: tổng nhập ${o.basketLabel || 'phi lê đông lạnh'} 3 tháng đến ${L()} ${pc(Q3[i] / Q3[i - 12] - 1, 0)} YoY; riêng từ Việt Nam ${pc(q3[i] / q3[i - 12] - 1, 0)} (sản lượng).`,
    (() => { const yp = (v3[i] / q3[i]) / (v3[i - 12] / q3[i - 12]) - 1, yq = q3[i] / q3[i - 12] - 1; return `Nguồn tăng trưởng kim ngạch (${pc(v3[i] / v3[i - 12] - 1, 0)}): sản lượng ${pc(yq, 0)}, đơn giá ${pc(yp, 0)} → ${Math.abs(yq) > Math.abs(yp) ? 'chủ yếu do sản lượng' : 'chủ yếu do đơn giá'}.`; })(),
    sh[i] != null && sh[i - 12] != null ? `Thị phần: Việt Nam chiếm ${nf(sh[i] * 100, 1)}% sản lượng nhập (${pp(sh[i] - sh[i - 12])} so cùng kỳ) → ${sh[i] > sh[i - 12] ? 'đang giành' : 'đang mất'} thị phần.` : null,
    o.discount ? o.discount() : null];
  const sd = seasonDev(roll(q, 3)); if (sd[i] != null) items.push(`Mùa vụ: sản lượng 3 tháng ${pc(sd[i], 0)} so với trung bình cùng kỳ 5 năm trước → ${sd[i] >= 0 ? 'cao hơn' : 'thấp hơn'} mùa vụ lịch sử.`);
  return items;
}
const sumHost = (pane, items) => { if (!items) return null; const s = summary(items); pane.prepend(s); return s; };
async function contribLine(sumEl, mkKey) {
  try {
    const ks = CORE.available.filter(k => OVM.includes(k)), raws = await Promise.all(ks.map(load)), N = Math.max(...raws.map(r => r.n));
    const all = raws.map(r => ({ mk: r.market, v3: roll(pad(A(r, VN_P(r.market), 'VN', 'v'), N), 3) })), nw = Math.max(...all.map(x => lastI(x.v3))), rows = all.filter(x => x.v3.filter(z => z != null).length >= 25 && nw - lastI(x.v3) <= 6), ref = Math.min(...rows.map(x => lastI(x.v3)));
    const mine = rows.find(x => x.mk === mkKey); if (!mine || ref < 15) return;
    const base = rows.reduce((s, x) => s + x.v3[ref - 12], 0), c = (mine.v3[ref] - mine.v3[ref - 12]) / base, tot = rows.reduce((s, x) => s + x.v3[ref] - x.v3[ref - 12], 0) / base;
    sumEl.querySelector('ul').append(el('', `Đóng góp toàn ngành: ${sg(c * 100, 1)} điểm % trên mức ${sg(tot * 100, 1)}% của ${rows.length} thị trường đã nạp (3 tháng đến ${mon(raws[0].months[Math.min(ref, raws[0].n - 1)])}).`, 'li'));
  } catch (e) { /* bỏ qua */ }
}

/* ----- Mỹ ----- */
async function renderUS(pane) {
  const r = await load('us'), N = r.n, ms = r.months, last = r.last_i;
  pane.append(tabHead('Mỹ', [r], 'Cá tra tách đúng loài từ mã HTS 10 số; cá cạnh tranh là phi lê đông lạnh theo tên sản phẩm NOAA.'));
  const g = (p, pt, f) => A(r, [p], pt, f), G = GROUPS;
  const pf = { v: g('pang_fillet', 'ALL', 'v'), q: g('pang_fillet', 'ALL', 'q') }, vn = { v: g('pang_fillet', 'VN', 'v'), q: g('pang_fillet', 'VN', 'q') };
  const i = lastI(vn.v), vn3 = roll(vn.v, 3), q3 = roll(vn.q, 3), kp = el('gmi-kpis');
  kp.append(kpi('Kim ngạch từ Việt Nam (3T)', nf(vn3[i] / 1e6, 0), 'triệu USD', vn3[i] / vn3[i - 12] - 1, spark(cut(vn.v, i - 35, i))), kpi('Sản lượng (3T)', nf(q3[i] / 1e6, 1), 'nghìn tấn', q3[i] / q3[i - 12] - 1, spark(cut(vn.q, i - 35, i))),
    kpi('Đơn giá phi lê cá tra', nf(vn3[i] / q3[i], 2), 'USD/kg', (vn3[i] / q3[i]) / (vn3[i - 12] / q3[i - 12]) - 1), kpi('Rolling 12M kim ngạch', nf(roll(vn.v, 12)[i] / 1e6, 0), 'triệu USD', roll(vn.v, 12)[i] / roll(vn.v, 12)[i - 12] - 1),
    kpi('Cá tra VN / phi lê cá da trơn nhập (3T)', nf(div(q3, roll(sumArr([pf.q, g('ictalurus', 'ALL', 'q')]), 3))[i] * 100, 0) + '%', '', null));
  pane.append(kp);
  const t1 = newCard('us', 'US Pangasius Import Tracker', 'phi lê cá tra đông lạnh: từ Việt Nam và tổng mọi nước');
  tracker('us', t1, () => ({ months: ms, last, series: [{ label: 'Từ Việt Nam', v: vn.v, q: vn.q, color: C.navy }, { label: 'Mọi nước', v: pf.v, q: pf.q, color: C.light }] }), { title: 'Mỹ nhập phi lê cá tra', insight: trackInsight('Phi lê cá tra từ Việt Nam') }); foot(t1, r);
  pane.append(t1);
  const ser = p => ({ v: g(p, 'ALL', 'v'), q: g(p, 'ALL', 'q') });
  const t2 = newCard('us', 'US Whitefish Demand Tracker', 'phi lê đông lạnh nhập khẩu của Mỹ, mọi nước xuất xứ');
  tracker('us', t2, () => ({ months: ms, last, series: G.us.map(p => ({ label: G.usLabel[p], ...ser(p), color: G.usCol[p] })) }), { title: 'Mỹ nhập cá thịt trắng', metric: 'q', mode: 'r12', insight: (D) => { const a = D.series.map(s => ({ s, y: yoy(roll(s.q, 12))[last] })).filter(z => z.y != null).sort((x, y) => y.y - x.y); return a.length > 1 ? `Sản lượng R12M: ${a[0].s.label} ${pc(a[0].y, 0)}, ${a.at(-1).s.label} ${pc(a.at(-1).y, 0)} so cùng kỳ; cá tra ${nf(roll(ser('pang_fillet').q, 12)[last] / 1e6, 0)} nghìn tấn.` : ''; } }); foot(t2, r);
  const t3 = newCard('us', 'Whitefish Relative Price Tracker', 'đơn giá nhập khẩu phi lê đông lạnh (USD/kg), mọi nước');
  tracker('us', t3, () => ({ months: ms, last, series: G.us.map(p => ({ label: G.usLabel[p], ...ser(p), color: G.usCol[p] })) }), { title: 'Giá nhập cá thịt trắng', metric: 'p', mode: 'r3', metrics: ['p'], insight: D => { const p = D.series.map(s => ({ s, p: div(roll(s.v, 3), roll(s.q, 3))[last] })).filter(z => z.p).sort((a, b) => a.p - b.p); return `3 tháng đến ${mon(ms[last])}: rẻ nhất ${p[0].s.label} ${nf(p[0].p, 2)} USD/kg, đắt nhất ${p.at(-1).s.label} ${nf(p.at(-1).p, 2)} USD/kg.`; } }); foot(t3, r);
  pane.append(grid(true, t2, t3));
  const t4 = newCard('us', 'Pangasius Price Discount vs Tilapia, Pollock, Cod', 'chiết khấu = 1 − đơn giá cá tra ÷ đơn giá sản phẩm cạnh tranh (R3M)');
  const unit3 = p => div(roll(g(p, 'ALL', 'v'), 3), roll(g(p, 'ALL', 'q'), 3)), up = unit3('pang_fillet');
  pctLine('us', t4, () => ({ months: ms, last, series: ['tilapia', 'pollock', 'cod'].map(p => ({ label: `so với ${G.usLabel[p]}`, color: G.usCol[p], a: up.map((x, k) => x != null && unit3(p)[k] ? 1 - x / unit3(p)[k] : null) })) }), { insight: D => `Chiết khấu so với rô phi ${pc(D.series[0].a[last], 0)} (cùng kỳ ${pc(D.series[0].a[last - 12], 0)}), so với minh thái ${pc(D.series[1].a[last], 0)}, cá tuyết ${pc(D.series[2].a[last], 0)}.` }); foot(t4, r);
  const t5 = newCard('us', 'Vietnam Pangasius vs China Tilapia', 'phi lê cá tra từ Việt Nam so với phi lê rô phi từ Trung Quốc');
  const tc = { v: g('tilapia', 'CN', 'v'), q: g('tilapia', 'CN', 'q') };
  tracker('us', t5, () => ({ months: ms, last, series: [{ label: 'Cá tra Việt Nam', v: vn.v, q: vn.q, color: C.navy }, { label: 'Rô phi Trung Quốc', v: tc.v, q: tc.q, color: C.red }] }), { title: 'Cá tra VN vs rô phi TQ', metric: 'q', mode: 'r12', insight: () => { const a = roll(vn.q, 12)[last], b = roll(tc.q, 12)[last], a0 = roll(vn.q, 12)[last - 12], b0 = roll(tc.q, 12)[last - 12]; return `R12M: cá tra Việt Nam bằng ${nf(a / b * 100, 0)}% sản lượng rô phi Trung Quốc (cùng kỳ ${nf(a0 / b0 * 100, 0)}%).`; } }); foot(t5, r);
  pane.append(grid(true, t4, t5));
  const t6 = newCard('us', 'Whitefish Import Mix Evolution', 'cơ cấu sản lượng nhập phi lê cá thịt trắng (R3M)');
  shareArea('us', t6, () => ({ months: ms, last, series: G.us.map(p => ({ label: G.usLabel[p], color: G.usCol[p], x: roll(g(p, 'ALL', 'q'), 3) })) }), { insight: (D, tot) => `Cá tra chiếm ${nf(D.series[0].x[last] / tot[last] * 100, 0)}% sản lượng phi lê nhập (${pp(D.series[0].x[last] / tot[last] - D.series[0].x[last - 12] / tot[last - 12])} so cùng kỳ).` }); foot(t6, r, 'tập 5 loài theo dõi, không phải toàn bộ thịt trắng');
  const supp = (p, firstKey, firstLabel) => { const ks = Object.keys(r.series).filter(k => k.startsWith(p + '|C:')); const base = r.series[p + '|ALL'].q; const parts = [{ label: firstLabel, color: C.navy, x: roll(g(p, firstKey, 'q'), 3) }];
    ks.filter(k => !k.endsWith(firstKey === 'VN' ? 'VIETNAM' : 'CHINA')).sort((a, b) => r.series[b].q.reduce((s, x) => s + (x || 0), 0) - r.series[a].q.reduce((s, x) => s + (x || 0), 0)).slice(0, 6).forEach((k, j) => parts.push({ label: ctry(k), color: PCOL[(j + 1) % PCOL.length], x: roll(r.series[k].q, 3) }));
    const named = parts.map(z => z.x); parts.push({ label: 'Nước khác', color: '#c8cde6', x: roll(base, 3).map((t, i) => t == null || named.some(a => a[i] == null) ? null : Math.max(0, t - named.reduce((s, a) => s + a[i], 0))) }); return parts; };
  const t7 = newCard('us', 'Tilapia Supplier Market Share', 'thị phần sản lượng phi lê rô phi nhập khẩu theo nước xuất xứ (R3M)');
  shareArea('us', t7, () => ({ months: ms, last, series: supp('tilapia', 'CN', 'Trung Quốc') }), { insight: (D, tot) => `Trung Quốc chiếm ${nf(D.series[0].x[last] / tot[last] * 100, 0)}% sản lượng rô phi phi lê nhập vào Mỹ (cùng kỳ ${nf(D.series[0].x[last - 12] / tot[last - 12] * 100, 0)}%).` }); foot(t7, r);
  pane.append(grid(true, t6, t7));
  const t8 = newCard('us', 'Vietnam Pangasius Supplier Share', 'cá tra Việt Nam trong tổng phi lê cá da trơn đông lạnh nhập khẩu (HTS 0304.62), theo sản lượng (R3M)');
  shareArea('us', t8, () => ({ months: ms, last, series: [{ label: 'Cá tra từ Việt Nam', color: C.navy, x: roll(vn.q, 3) }, { label: 'Cá tra từ nước khác', color: C.light, x: roll(pf.q.map((x, k) => x == null || vn.q[k] == null ? null : Math.max(0, x - vn.q[k])), 3) }, { label: 'Cá nheo Mỹ (Ictalurus), mọi nước', color: C.teal, x: roll(g('ictalurus', 'ALL', 'q'), 3) }] }), { insight: (D, tot) => `Cá tra Việt Nam chiếm ${nf(D.series[0].x[last] / tot[last] * 100, 0)}% sản lượng phi lê cá da trơn nhập vào Mỹ (cùng kỳ ${nf(D.series[0].x[last - 12] / tot[last - 12] * 100, 0)}%); gần như toàn bộ cá tra nhập vào Mỹ là hàng Việt Nam.` }); foot(t8, r);
  const t9 = newCard('us', 'Pangasius Import Seasonality', 'sản lượng phi lê cá tra từ Việt Nam: lệch so với mùa vụ lịch sử');
  seasonCard('us', t9, () => vn.q, () => ms); foot(t9, r);
  pane.append(grid(true, t8, t9));
  const t10 = newCard('us', 'Trade Policy Impact Tracker', 'sản lượng phi lê cá tra từ Việt Nam (R3M) và sự kiện thuế/CBPG đã có văn bản gốc — mốc là thời điểm hiệu lực/công bố, không kết luận nhân quả');
  const evs = CORE.events.filter(e => e.market === 'us'), evBox = el('', null, 'ol'); evBox.className = 'gmi-ev';
  reg('us', () => { const [i0, i1] = win(N, last), r3 = roll(vn.q, 3); const E = evs.map((e, n) => ({ n: n + 1, e, i: ms.indexOf(e.date.slice(0, 7)) })).filter(z => z.i >= i0 && z.i <= i1).map(z => ({ n: z.n, i: z.i - i0 }));
    K.draw(t10, { data: { labels: cut(ms, i0, i1).map(mon), datasets: [lineDs('Sản lượng R3M (nghìn tấn)', cut(r3, i0, i1).map(x => x == null ? null : x / 1e6), C.navy, { borderWidth: 2.4 })] }, options: { gmiEv: E, plugins: { tooltip: { callbacks: { label: x => x.raw == null ? null : `Sản lượng 3T: ${nf(x.raw, 1)} nghìn tấn` } } }, scales: { x: K.xAxis(), y: K.axis('nghìn tấn (3 tháng)', { beginAtZero: true }) } }, plugins: [EVPLUGIN] });
    evBox.innerHTML = evs.map((e, n) => ({ e, n: n + 1, i: ms.indexOf(e.date.slice(0, 7)) })).filter(z => z.i >= i0 && z.i <= i1).map(z => `<li value="${z.n}">${z.e.date.split('-').reverse().join('/')} — ${z.e.label} · <a href="${z.e.url}" target="_blank" rel="noopener">${z.e.source}</a></li>`).join('');
    K.insight(t10, `${E.length} sự kiện đã xác minh nằm trong khoảng hiển thị; nhập khẩu còn chịu tác động của giá, tồn kho và nhu cầu nên biểu đồ chỉ để đối chiếu thời điểm.`); });
  t10.append(evBox); foot(t10, r, 'sự kiện: Federal Register, USITC');
  pane.append(t10);
  const sm = sumHost(pane, marketSummary(r, { prods: ['pang_fillet'], denom: ['pang_fillet', 'ictalurus'], basketLabel: 'phi lê cá da trơn', discount: () => { const k = lastI(up); const dv = 1 - up[k] / unit3('tilapia')[k], d0 = 1 - up[k - 12] / unit3('tilapia')[k - 12]; return `Lợi thế giá: cá tra rẻ hơn rô phi ${nf(dv * 100, 0)}% (cùng kỳ ${nf(d0 * 100, 0)}%) → ${dv > d0 ? 'cải thiện' : 'thu hẹp'}.`; } }));
  if (sm) contribLine(sm, 'us');
}

/* ----- Trung Quốc ----- */
async function renderCN(pane) {
  const keys = ['cn', 'hk'].filter(has), raws = await Promise.all(keys.map(load)), N = Math.max(...raws.map(r => r.n)), months = mlist('2015-01', N), R = Object.fromEntries(raws.map(r => [r.market, r]));
  pane.append(tabHead('Trung Quốc & Hồng Kông', raws, 'Hồng Kông là đầu mối chuyển khẩu: theo dõi riêng, mặc định không cộng với đại lục trừ khi chọn "Cả hai". Dữ liệu Comtrade có độ trễ dài; chart 8 (so xuất khẩu Việt Nam với nhập khẩu Trung Quốc) chưa triển khai vì Việt Nam không có xuất khẩu theo thị trường theo tháng.'));
  let scope = keys.includes('cn') && keys.includes('hk') ? 'both' : keys[0];
  const bar = el('gmi-ctl'); if (keys.length > 1) { bar.innerHTML = `<label style="font-size:12px">Phạm vi: <select><option value="both">Đại lục + Hồng Kông</option><option value="cn">Đại lục</option><option value="hk">Hồng Kông</option></select></label>`; pane.append(bar); }
  const pick = () => scope === 'both' ? keys : [scope];
  const S = (prods, partner, f) => { const rs = pick().filter(k => R[k]); return rs.length ? sumArr(rs.map(k => pad(A(R[k], prods, partner, f), N))) : months.map(() => null); };
  const last = () => { const a = S(['h030462', 'h030324'], 'ALL', 'v'); return lastI(a); };
  const holder = el('gmi-pane'); pane.append(holder);
  const cn = R.cn || R.hk, lastAll = () => Math.min(...pick().filter(k => R[k]).map(k => R[k].last_i));
  const vn = () => ({ v: S(['h030462', 'h030324'], 'VN', 'v'), q: S(['h030462', 'h030324'], 'VN', 'q') });
  const kp = el('gmi-kpis'); holder.append(kp);
  const t1 = newCard('cn', 'China Pangasius Import Tracker', 'catfish (HS 030462 + 030324) nhập từ Việt Nam, theo phạm vi đã chọn');
  tracker('cn', t1, () => ({ months, last: lastAll(), series: [{ label: 'Từ Việt Nam', ...vn(), color: C.navy }, { label: 'Mọi nước', v: S(['h030462', 'h030324'], 'ALL', 'v'), q: S(['h030462', 'h030324'], 'ALL', 'q'), color: C.light }] }), { title: 'Trung Quốc nhập cá da trơn', insight: trackInsight('Nhập từ Việt Nam') }); footMulti(t1, raws);
  holder.append(t1);
  const t2 = newCard('cn', 'Whole Fish vs Fillet Mix', 'cơ cấu sản lượng nhập từ Việt Nam: phi lê và nguyên con (R3M)');
  shareArea('cn', t2, () => ({ months, last: lastAll(), series: [{ label: 'Phi lê (030462)', color: C.navy, x: roll(S(['h030462'], 'VN', 'q'), 3) }, { label: 'Nguyên con (030324)', color: C.gold, x: roll(S(['h030324'], 'VN', 'q'), 3) }] }), { insight: (D, tot) => { const l = lastAll(); return `Phi lê chiếm ${nf(D.series[0].x[l] / tot[l] * 100, 0)}% sản lượng cá da trơn nhập từ Việt Nam 3 tháng đến ${mon(months[l])} (cùng kỳ ${nf(D.series[0].x[l - 12] / tot[l - 12] * 100, 0)}%).`; } }); footMulti(t2, raws);
  const t3 = newCard('cn', 'Vietnam Supplier Share', 'Việt Nam ÷ tổng nhập cùng loại sản phẩm, theo sản lượng (R3M)');
  pctLine('cn', t3, () => ({ months, last: lastAll(), series: [['Phi lê (030462)', ['h030462'], C.navy], ['Nguyên con (030324)', ['h030324'], C.gold]].map(([label, p, color]) => ({ label, color, a: div(roll(S(p, 'VN', 'q'), 3), roll(S(p, 'ALL', 'q'), 3)) })) }), { insight: D => { const l = lastAll(), a = D.series[0].a; return `Việt Nam chiếm ${nf(a[l] * 100, 0)}% sản lượng phi lê cá da trơn nhập (${pp(a[l] - a[l - 12])} so cùng kỳ); nguyên con ${nf(D.series[1].a[l] * 100, 0)}%.`; } }); footMulti(t3, raws);
  holder.append(grid(true, t2, t3));
  const WH = [['h030462', 'Cá da trơn phi lê', C.navy], ['h030461', 'Rô phi phi lê', C.red], ['h030471', 'Cá tuyết phi lê', C.plum], ['h030475', 'Minh thái phi lê', C.gold], ['h030324', 'Cá da trơn nguyên con', C.teal], ['h030323', 'Rô phi nguyên con', C.grey]];
  const t4 = newCard('cn', 'China Whitefish Demand Tracker', 'nhập khẩu các loại cá thịt trắng phù hợp thị trường, mọi nước');
  tracker('cn', t4, () => ({ months, last: lastAll(), series: WH.map(([p, label, color]) => ({ label, v: S([p], 'ALL', 'v'), q: S([p], 'ALL', 'q'), color })) }), { title: 'Trung Quốc nhập cá thịt trắng', metric: 'q', mode: 'r12', insight: D => { const l = lastAll(), a = D.series.map(s => ({ s, y: yoy(roll(s.q, 12))[l] })).filter(z => z.y != null).sort((x, y) => y.y - x.y); return a.length > 1 ? `Sản lượng R12M: ${a[0].s.label} ${pc(a[0].y, 0)}, ${a.at(-1).s.label} ${pc(a.at(-1).y, 0)} so cùng kỳ.` : ''; } }); footMulti(t4, raws);
  const t5 = newCard('cn', 'Import Unit Value by Product', 'đơn giá nhập khẩu theo dạng sản phẩm (USD/kg), mọi nước xuất xứ');
  tracker('cn', t5, () => ({ months, last: lastAll(), series: WH.map(([p, label, color]) => ({ label, v: S([p], 'ALL', 'v'), q: S([p], 'ALL', 'q'), color })) }), { title: 'Đơn giá nhập khẩu', metric: 'p', mode: 'r3', metrics: ['p'], insight: D => { const l = lastAll(), a = D.series.map(s => ({ s, p: div(roll(s.v, 3), roll(s.q, 3))[l] })).filter(z => z.p).sort((x, y) => x.p - y.p); return a.length > 1 ? `3 tháng đến ${mon(months[l])}: thấp nhất ${a[0].s.label} ${nf(a[0].p, 2)} USD/kg, cao nhất ${a.at(-1).s.label} ${nf(a.at(-1).p, 2)} USD/kg.` : ''; } }); footMulti(t5, raws);
  holder.append(grid(true, t4, t5));
  const t6 = newCard('cn', 'Lunar New Year Seasonality', 'sản lượng nhập từ Việt Nam theo tháng so với tháng Tết Nguyên đán từng năm (ngày lễ thực tế); trục: T = tháng có Tết');
  holidayCard('cn', t6, () => vn().q, () => months, CORE.holidays.lny, [-4, -3, -2, -1, 0, 1, 2, 3], 'Tết', 'Đỉnh mùa vụ không mặc định ở tháng 1–2: đọc theo vị trí tháng so với Tết.'); footMulti(t6, raws);
  if (keys.length > 1) { const t7 = newCard('cn', 'Mainland China vs Hong Kong', 'nhập từ Việt Nam: đại lục và Hồng Kông'); tracker('cn', t7, () => ({ months, last: Math.min(...keys.map(k => R[k].last_i)), series: keys.map(k => ({ label: k === 'cn' ? 'Đại lục' : 'Hồng Kông', v: pad(A(R[k], ['h030462', 'h030324'], 'VN', 'v'), N), q: pad(A(R[k], ['h030462', 'h030324'], 'VN', 'q'), N), color: k === 'cn' ? C.navy : C.gold })) }), { title: 'Đại lục vs Hồng Kông', metric: 'q', mode: 'r3', insight: D => { const l = D.last, a = roll(D.series[0].q, 3)[l], b = roll(D.series[1].q, 3)[l]; return `3 tháng đến ${mon(months[l])}: Hồng Kông bằng ${nf(b / (a + b) * 100, 0)}% tổng sản lượng hai thị trường.`; } }); footMulti(t7, raws); holder.append(grid(true, t6, t7)); } else holder.append(t6);
  const dr = () => { kp.replaceChildren(); const v = vn(), l = lastAll(), v3 = roll(v.v, 3), q3 = roll(v.q, 3); if (l < 12 || v3[l] == null) return;
    kp.append(kpi('Kim ngạch nhập từ Việt Nam (3T)', nf(v3[l] / 1e6, 0), 'triệu USD', v3[l] / v3[l - 12] - 1, spark(cut(v.v, l - 35, l))), kpi('Sản lượng (3T)', nf(q3[l] / 1e6, 1), 'nghìn tấn', q3[l] / q3[l - 12] - 1), kpi('Đơn giá', nf(v3[l] / q3[l], 2), 'USD/kg', (v3[l] / q3[l]) / (v3[l - 12] / q3[l - 12]) - 1),
      kpi('Rolling 12M kim ngạch', nf(roll(v.v, 12)[l] / 1e6, 0), 'triệu USD', roll(v.v, 12)[l] / roll(v.v, 12)[l - 12] - 1), kpi('Thị phần Việt Nam (phi lê, 3T)', nf(div(roll(S(['h030462'], 'VN', 'q'), 3), roll(S(['h030462'], 'ALL', 'q'), 3))[l] * 100, 0) + '%', '', null)); };
  reg('cn', dr);
  bar.querySelector('select')?.addEventListener('change', e => { scope = e.target.value; (st.redraw.cn || []).forEach(f => { try { f(); } catch (e) { console.error(e); } }); });
  const pr = ['h030462'], l0 = lastAll(), sumEl = sumHost(pane, (() => { const q = S(pr, 'VN', 'q'), Q = S(pr, 'ALL', 'q'), v = S(pr, 'VN', 'v'), i = lastI(q.map((x, k) => k <= l0 ? x : null)); if (i < 12) return null; const q3 = roll(q, 3), v3 = roll(v, 3), Q3 = roll(Q, 3), sh = div(q3, Q3), sd = seasonDev(q3);
    return [`Nhu cầu: tổng nhập phi lê cá da trơn 3 tháng đến ${mon(months[i])} ${pc(Q3[i] / Q3[i - 12] - 1, 0)} YoY; từ Việt Nam ${pc(q3[i] / q3[i - 12] - 1, 0)}.`, `Nguồn tăng trưởng kim ngạch (${pc(v3[i] / v3[i - 12] - 1, 0)}): sản lượng ${pc(q3[i] / q3[i - 12] - 1, 0)}, đơn giá ${pc((v3[i] / q3[i]) / (v3[i - 12] / q3[i - 12]) - 1, 0)}.`,
      sh[i] != null ? `Thị phần Việt Nam ${nf(sh[i] * 100, 0)}% (${pp(sh[i] - sh[i - 12])} so cùng kỳ).` : null, sd[i] != null ? `Mùa vụ: sản lượng 3 tháng ${pc(sd[i], 0)} so trung bình cùng kỳ 5 năm trước.` : null]; })());
  if (sumEl) contribLine(sumEl, 'cn');
}

/* ----- Brazil ----- */
async function renderBR(pane) {
  const r = await load('br'), N = r.n, ms = r.months, last = r.last_i, g = (p, pt, f) => A(r, [p], pt, f);
  pane.append(tabHead('Brazil', [r], 'Nguồn ưu tiên Comex Stat (mã NCM 8 số) chưa nạp; hiện dùng Brazil báo cáo qua UN Comtrade HS6.'));
  const vn = { v: A(r, ['h030462', 'h030324'], 'VN', 'v'), q: A(r, ['h030462', 'h030324'], 'VN', 'q') };
  const fvn = { v: g('h030462', 'VN', 'v'), q: g('h030462', 'VN', 'q') }, i = lastI(vn.v), v3 = roll(vn.v, 3), q3 = roll(vn.q, 3), kp = el('gmi-kpis');
  if (i >= 12) kp.append(kpi('Kim ngạch nhập từ Việt Nam (3T)', nf(v3[i] / 1e6, 0), 'triệu USD', v3[i] / v3[i - 12] - 1, spark(cut(vn.v, i - 35, i))), kpi('Sản lượng (3T)', nf(q3[i] / 1e6, 1), 'nghìn tấn', q3[i] / q3[i - 12] - 1), kpi('Đơn giá', nf(v3[i] / q3[i], 2), 'USD/kg', (v3[i] / q3[i]) / (v3[i - 12] / q3[i - 12]) - 1),
    kpi('Rolling 12M kim ngạch', nf(roll(vn.v, 12)[i] / 1e6, 0), 'triệu USD', roll(vn.v, 12)[i] / roll(vn.v, 12)[i - 12] - 1), kpi('Thị phần Việt Nam (phi lê, 3T)', nf(div(roll(fvn.q, 3), roll(g('h030462', 'ALL', 'q'), 3))[i] * 100, 0) + '%', '', null));
  pane.append(kp);
  const t1 = newCard('br', 'Brazil Pangasius Import Tracker', 'catfish (HS 030462 + 030324) nhập từ Việt Nam và tổng mọi nước');
  tracker('br', t1, () => ({ months: ms, last, series: [{ label: 'Từ Việt Nam', ...vn, color: C.navy }, { label: 'Mọi nước', v: A(r, ['h030462', 'h030324'], 'ALL', 'v'), q: A(r, ['h030462', 'h030324'], 'ALL', 'q'), color: C.light }] }), { title: 'Brazil nhập cá da trơn', insight: trackInsight('Nhập từ Việt Nam') }); foot(t1, r); pane.append(t1);
  const WH = [['h030462', 'Cá da trơn', C.navy], ['h030474', 'Hake', C.red], ['h030461', 'Rô phi', C.teal], ['h030471', 'Cá tuyết', C.plum], ['h030475', 'Minh thái', C.gold], ['h030472', 'Haddock', C.grey]].filter(([p]) => r.series[p + '|ALL']);
  const t2 = newCard('br', 'Brazil Whitefish Demand Tracker', 'phi lê đông lạnh nhập khẩu, mọi nước');
  tracker('br', t2, () => ({ months: ms, last, series: WH.map(([p, label, color]) => ({ label, v: g(p, 'ALL', 'v'), q: g(p, 'ALL', 'q'), color })) }), { title: 'Brazil nhập cá thịt trắng', metric: 'q', mode: 'r12', insight: D => { const a = D.series.map(s => ({ s, y: yoy(roll(s.q, 12))[last] })).filter(z => z.y != null).sort((x, y) => y.y - x.y); return a.length > 1 ? `Sản lượng R12M: ${a[0].s.label} ${pc(a[0].y, 0)}, ${a.at(-1).s.label} ${pc(a.at(-1).y, 0)} so cùng kỳ.` : ''; } }); foot(t2, r);
  const t3 = newCard('br', 'Vietnam Supplier Share', 'Việt Nam ÷ tổng nhập phi lê cá da trơn, theo sản lượng (R3M)');
  pctLine('br', t3, () => ({ months: ms, last, series: [{ label: 'Phi lê (030462)', color: C.navy, a: div(roll(fvn.q, 3), roll(g('h030462', 'ALL', 'q'), 3)) }, { label: 'Nguyên con (030324)', color: C.gold, a: div(roll(g('h030324', 'VN', 'q'), 3), roll(g('h030324', 'ALL', 'q'), 3)) }] }), { insight: D => `Việt Nam chiếm ${nf(D.series[0].a[last] * 100, 0)}% sản lượng phi lê cá da trơn nhập vào Brazil (${pp(D.series[0].a[last] - D.series[0].a[last - 12])} so cùng kỳ).` }); foot(t3, r);
  pane.append(grid(true, t2, t3));
  const t4 = newCard('br', 'Pangasius vs Hake & Other Whitefish Price Tracker', 'đơn giá nhập khẩu phi lê (USD/kg), mọi nước');
  tracker('br', t4, () => ({ months: ms, last, series: WH.slice(0, 5).map(([p, label, color]) => ({ label, v: g(p, 'ALL', 'v'), q: g(p, 'ALL', 'q'), color })) }), { title: 'Giá cá da trơn vs hake và cá khác', metric: 'p', mode: 'r3', metrics: ['p'], insight: D => { const u = p => div(roll(g(p, 'ALL', 'v'), 3), roll(g(p, 'ALL', 'q'), 3)), d = 1 - u('h030462')[last] / u('h030474')[last]; return isFinite(d) ? `Cá da trơn rẻ hơn hake ${nf(d * 100, 0)}% (3 tháng đến ${mon(ms[last])}; cùng kỳ ${nf((1 - u('h030462')[last - 12] / u('h030474')[last - 12]) * 100, 0)}%).` : ''; } }); foot(t4, r);
  const t5 = newCard('br', 'Pangasius Import Penetration', 'tỷ trọng cá da trơn trong rổ phi lê thịt trắng nhập khẩu được theo dõi (theo sản lượng, R3M)');
  pctLine('br', t5, () => { const tot = sumArr(WH.map(([p]) => roll(g(p, 'ALL', 'q'), 3))); return { months: ms, last, series: [{ label: 'Cá da trơn / rổ phi lê', color: C.navy, a: div(roll(g('h030462', 'ALL', 'q'), 3), tot) }] }; }, { insight: D => `Cá da trơn chiếm ${nf(D.series[0].a[last] * 100, 0)}% sản lượng rổ ${WH.length} loại phi lê nhập khẩu (cùng kỳ ${nf(D.series[0].a[last - 12] * 100, 0)}%); rổ không gồm cá tươi, chế biến.` }); foot(t5, r);
  pane.append(grid(true, t4, t5));
  const t6 = newCard('br', 'Import Volume by Product Form', 'cơ cấu sản lượng nhập khẩu catfish theo dạng sản phẩm (mọi nước, R3M)');
  shareArea('br', t6, () => ({ months: ms, last, series: [{ label: 'Phi lê đông lạnh', color: C.navy, x: roll(g('h030462', 'ALL', 'q'), 3) }, { label: 'Nguyên con đông lạnh', color: C.gold, x: roll(g('h030324', 'ALL', 'q'), 3) }] }), { insight: (D, tot) => `Phi lê chiếm ${nf(D.series[0].x[last] / tot[last] * 100, 0)}% sản lượng catfish đông lạnh nhập khẩu.` }); foot(t6, r);
  const t7 = newCard('br', 'Easter Import Seasonality', 'sản lượng nhập từ Việt Nam theo tháng so với tháng Phục sinh từng năm; T = tháng có lễ');
  holidayCard('br', t7, () => vn.q, () => ms, CORE.holidays.easter, [-4, -3, -2, -1, 0, 1], 'Phục sinh', 'Nhu cầu trước lễ đọc từ T−3 đến T−1.'); foot(t7, r);
  pane.append(grid(true, t6, t7));
  const fx = CORE.fx.BRL, fxa = ms.map(m => fx[m] ?? null);
  if (fxa.filter(x => x != null).length > 36) {
    const t8 = newCard('br', 'BRL/USD vs Pangasius Import Volume', 'sản lượng nhập từ Việt Nam (R3M, trục trái) và BRL/USD trung bình tháng (trục phải; tăng = real yếu)');
    reg('br', () => { const [i0, i1] = win(N, last), qa = roll(vn.q, 3);
      K.draw(t8, { data: { labels: cut(ms, i0, i1).map(mon), datasets: [lineDs('Sản lượng 3T (nghìn tấn)', cut(qa, i0, i1).map(x => x == null ? null : x / 1e6), C.navy, { borderWidth: 2.4 }), lineDs('BRL/USD', cut(fxa, i0, i1), C.gold, { yAxisID: 'y1' })] }, options: { scales: { x: K.xAxis(), y: K.axis('nghìn tấn (3 tháng)', { beginAtZero: true }), y1: K.axis('BRL/USD', { position: 'right', grid: { display: false } }) } } });
      K.insight(t8, `BRL/USD ${nf(fxa[last], 2)} tháng ${mon(ms[last])} (cùng kỳ ${nf(fxa[last - 12], 2)}); xem kiểm định độ trễ bên cạnh trước khi suy diễn quan hệ.`); });
    K.src(t8, `${r.source}; Banco Central do Brasil SGS 3698 · đến ${mon(ms[last])} · Level B`);
    const t9 = newCard('br', 'Lead–Lag: BRL/USD và sản lượng nhập', 'tương quan sai phân của log tăng trưởng YoY (đã bỏ xu hướng và mùa vụ), tỷ giá trễ 0–6 tháng so với sản lượng; đường: ngưỡng ±1,96/√n');
    reg('br', () => { const lq = vn.q.map((x, k) => x > 0 && vn.q[k - 12] > 0 ? Math.log(x / vn.q[k - 12]) : null), lf = fxa.map((x, k) => x != null && fxa[k - 12] ? Math.log(x / fxa[k - 12]) : null);
      const d1 = a => a.map((x, k) => x != null && a[k - 1] != null ? x - a[k - 1] : null), dq = d1(lq), df = d1(lf);
      const res = [0, 1, 2, 3, 4, 5, 6].map(L => corr(dq.map((x, k) => k <= last ? x : null), df.map((_, k) => df[k - L] ?? null))), n = Math.min(...res.map(z => z.n)), band = 1.96 / Math.sqrt(Math.max(n, 1));
      K.draw(t9, { data: { labels: res.map((_, L) => `trễ ${L}T`), datasets: [barDs('Hệ số tương quan', res.map(z => z.r), res.map(z => z.r != null && Math.abs(z.r) > band ? C.plum : C.light)), lineDs('+ngưỡng', res.map(() => band), C.grey, { borderDash: [4, 3], borderWidth: 1 }), lineDs('−ngưỡng', res.map(() => -band), C.grey, { borderDash: [4, 3], borderWidth: 1 })] }, options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: x => x.raw == null ? null : `${x.dataset.label}: ${nf(x.raw, 2)}` } } }, scales: { x: K.xAxis(), y: K.axis('tương quan', { min: -1, max: 1 }) } } });
      const sig = res.map((z, L) => ({ z, L })).filter(o => o.z.r != null && Math.abs(o.z.r) > band);
      K.insight(t9, sig.length ? `Độ trễ có |r| vượt ngưỡng (n≈${n}): ${sig.map(o => `${o.L}T (${nf(o.z.r, 2)})`).join(', ')}; tương quan không hàm ý nhân quả.` : `Không độ trễ nào 0–6 tháng có tương quan vượt ngưỡng ±${nf(band, 2)} (n≈${n}); chưa có bằng chứng quan hệ.`); });
    K.src(t9, `${r.source}; BCB SGS 3698 · Level B`);
    pane.append(grid(true, t8, t9));
  }
  sumHost(pane, marketSummary(r, { prods: ['h030462'], basketLabel: 'phi lê cá da trơn', discount: () => { const u = p => div(roll(g(p, 'ALL', 'v'), 3), roll(g(p, 'ALL', 'q'), 3)), k = lastI(u('h030462')); if (!r.series['h030474|ALL'] || k < 12) return null; const d = 1 - u('h030462')[k] / u('h030474')[k], d0 = 1 - u('h030462')[k - 12] / u('h030474')[k - 12]; return isFinite(d) ? `Lợi thế giá: cá da trơn rẻ hơn hake ${nf(d * 100, 0)}% (cùng kỳ ${nf(d0 * 100, 0)}%) → ${d > d0 ? 'cải thiện' : 'thu hẹp'}.` : null; } }));
}

/* ---------- khung điều hướng ---------- */
const RENDER = { overview: renderOverview, cn: renderCN, us: renderUS, br: renderBR };
const NEED = { overview: () => CORE.available.some(k => OVM.includes(k)), cn: () => has('cn') || has('hk'), us: () => has('us'), br: () => has('br') };
let root;
function go(tab, sel) { if (sel) st.sel[tab] = sel; show(tab); root.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
async function show(tab) {
  st.tab = tab;
  CORE.tabs.forEach(t => { const b = st.btn[t.k]; if (b) { b.setAttribute('aria-selected', String(t.k === tab)); b.tabIndex = t.k === tab ? 0 : -1; } const p = st.panes[t.k]; if (p) p.hidden = t.k !== tab; });
  const p = st.panes[tab]; if (!p) return;
  if (!p.dataset.done) {
    p.dataset.done = '1'; p.append(el('gmi-note', 'Đang nạp dữ liệu…'));
    const loading = p.firstChild; const hold = el('gmi-pane'); const tmp = document.createDocumentFragment(); void tmp;
    try { await RENDER[tab](hold); loading.remove(); p.append(...hold.childNodes); st.stale[tab] = false; }
    catch (e) { loading.textContent = 'Không nạp được dữ liệu thị trường này.'; console.error(e); }
    setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
  } else if (st.stale[tab]) { st.stale[tab] = false; (st.redraw[tab] || []).forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
}
function setWin(w) { st.win = w; store.set('gmi-win', w); root.querySelectorAll('.gmi-win button').forEach(b => b.classList.toggle('on', b.dataset.w === w));
  CORE.tabs.forEach(t => { if (t.k === st.tab) (st.redraw[t.k] || []).forEach(f => { try { f(); } catch (e) { console.error(e); } }); else st.stale[t.k] = true; }); }
function mount() {
  root = el('gmi');
  const tabs = CORE.tabs, bar = el('gmi-bar'), nav = el('gmi-nav'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Thị trường xuất khẩu cá tra');
  tabs.forEach((t, j) => { const on = NEED[t.k] && NEED[t.k](); const b = el('', t.t, 'button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false');
    if (!on) { b.disabled = true; b.title = `Giai đoạn ${t.phase}: chưa đủ dữ liệu thu thập — xem báo cáo độ phủ`; } else b.onclick = () => show(t.k);
    b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); let k = j; do { k = (k + d + tabs.length) % tabs.length; } while (nav.children[k].disabled); nav.children[k].click(); nav.children[k].focus(); });
    st.btn[t.k] = b; nav.append(b); });
  const w = el('gmi-win'); w.setAttribute('aria-label', 'Khoảng thời gian'); WINS.forEach(([k]) => { const b = el(k === st.win ? 'on' : '', k, 'button'); b.type = 'button'; b.dataset.w = k; b.onclick = () => setWin(k); w.append(b); });
  bar.append(nav, w); root.append(bar);
  tabs.forEach(t => { const p = el('gmi-tabpane'); p.hidden = true; p.setAttribute('role', 'tabpanel'); st.panes[t.k] = p; root.append(p); });
  root.append(el('gmi-note', `Hệ thống dữ liệu: ${CORE.available.length} thị trường nạp (${CORE.available.map(k => CORE.markets[k].label).join(', ')}) · cập nhật ${CORE.built.slice(0, 10)}. Level A = đúng loài cá tra; B = proxy cá da trơn (HS6); không nội suy, không trộn FOB xuất khẩu với CIF nhập khẩu. Số nhập khẩu không phải tiêu thụ cuối cùng. Chart chưa triển khai và độ phủ: data/pangasius/market/coverage.md.`));
  let started = false; const want = new URL(location.href).searchParams.get('gmi'); const first = tabs.find(t => t.k === want && NEED[t.k] && NEED[t.k]()) || tabs.find(t => NEED[t.k] && NEED[t.k]());
  const start = () => { if (started || !first) return; started = true; show(first.k); };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); start(); } }); io.observe(root); } else start();
  return root;
}
/* Hook cho sub-tab giai đoạn 2/3 (file riêng): PangGMI.register(tabKey, renderFn(pane), needFn()) — renderFn là async, dùng PangGMI.lib. */
function register(k, fn, need) { RENDER[k] = fn; NEED[k] = need; }
window.PangGMI = { mount, go, register, lib: { CORE, K, st, load, has, mlist, A, pad, roll, yoy, div, lastI, sumArr, cut, win, pc, pp, newCard, reg, foot, footMulti, tracker, shareArea, pctLine, heatmap, spark, kpi, el, summary, grid, seasonDev, holidayCard, seasonCard, marketSummary, sumHost, tabHead, lineDs, barDs, tipPct, setTitle, EVPLUGIN, corr, go, PCOL } };
K.section('gmi', [{ q: 'Thị trường nào đang mua cá tra Việt Nam, và Việt Nam đang giành hay mất thị phần?', id: 'sf-q-gmi', meta: 'Global Pangasius Market Intelligence · nhập khẩu do nước nhập báo cáo (Level A/B) · tháng', build: mount }]);
})();
