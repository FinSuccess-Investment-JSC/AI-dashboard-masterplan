/* Dầu khí › Bức tranh ngành › 03 Dầu thô toàn cầu (08/12/2026): NGUỒN CUNG → NHU CẦU → CÂN BẰNG → TỒN KHO → GIÁ & KỲ VỌNG.
   Dựng thẻ vào vùng chờ #oc-stage; oil-frame.js (PICT, mục 'crude') dời từng thẻ vào câu hỏi đánh số. Chart vẽ khi thẻ hiện trên màn hình.
   Dữ liệu:
   · window.OIL_CRUDE (data/oil-crude.js, scripts/build_oil_crude.py): EIA STEO theo tháng (cung theo nước, cầu theo khu vực, Brent),
     các bản STEO lưu trữ (vintage), SPR tuần, sản lượng dầu thô theo bang (PSM), giàn khoan dầu (Baker Hughes qua EIA), CFTC futures-only.
   · window.SECTOR_DAILY (scripts/update_daily.py): Brent, WTI ngày; tồn kho dầu thô thương mại, Cushing, sản lượng dầu Mỹ tuần (EIA).
   Quy tắc: không nội suy, không nối qua khoảng trống; bình quân quý/năm của số thùng/ngày theo số ngày; tháng sau "Last Historical Month"
   của STEO là dự báo, ghi E và vẽ nhạt/nét đứt; không cộng Cushing vào tổng tồn kho thương mại (Cushing là một phần của tổng). */
(() => {
'use strict';
if (!document.querySelector('#chCurve') || window.OilCrude) return;  // chỉ trang Dầu khí
const D = window.OIL_CRUDE || {}, SD = window.SECTOR_DAILY?.sources || {};
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
const nf = (v, d = 1) => v == null || !isFinite(v) ? '—' : v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const sg = (v, d = 2) => v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const link = (u, t) => u ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : t;
const dmy = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
const ymTxt = ym => `${+ym.slice(5, 7)}/${ym.slice(0, 4)}`;
const C = {navy: '#1D2678', blue: '#2938A8', teal: '#59C5C8', purple: '#861C52', gold: '#B8962E', b3: '#6171C5', b4: '#8997D6', green: '#12A5A0',
  red: '#C0504D', gray: '#A3AAC2', ink: '#1F2A5C', pos: '#2E8B6E', neg: '#C0504D'};
const PAL = [C.navy, C.blue, C.teal, C.purple, C.gold, C.b3, C.green, '#D98A3A', C.b4, '#7A5BA8', '#4E8FBF', '#9C6B4E'];
const NAMES = D.names || {};
const STEO_LINK = link('https://www.eia.gov/outlooks/steo/', 'EIA STEO');
const issueTxt = () => D.steo ? `bản ${ymTxt(D.steo.issue)}` : '';
const hexA = (h, a) => h + Math.round(a * 255).toString(16).padStart(2, '0');

/* ---------- kỳ và bình quân ---------- */
const QOF = ym => ym.slice(0, 4) + 'Q' + (Math.floor((+ym.slice(5, 7) - 1) / 3) + 1);
const PK = {m: ym => ym.slice(0, 7), q: ym => QOF(ym), y: ym => ym.slice(0, 4)};
const NEED = {m: 1, q: 3, y: 12};
const LB = {m: k => `T${+k.slice(5, 7)}/${k.slice(2, 4)}`, q: k => `Q${k[5]}/${k.slice(2, 4)}`, y: k => k, d: k => dmy(k), w: k => dmy(k)};
const mdays = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
const prevK = (k, f) => f === 'y' ? String(+k - 1) : (+k.slice(0, 4) - 1) + k.slice(4);
/* Chuỗi tháng STEO → kỳ tháng/quý/năm, bình quân theo số ngày; chỉ kỳ đủ tháng. fc = kỳ có tháng dự báo. */
function steoAgg(arr, f) {
  const S = D.steo, m = new Map();
  S.months.forEach((ym, i) => { const v = arr?.[i]; const k = PK[f](ym); const a = m.get(k) || {s: 0, w: 0, n: 0, miss: 0, fc: false};
    if (v == null) a.miss++; else { const w = mdays(ym); a.s += v * w; a.w += w; a.n++; } if (ym > S.last_hist) a.fc = true; m.set(k, a); });
  const out = new Map(); m.forEach((a, k) => { out.set(k, a.n === NEED[f] && !a.miss ? {v: a.s / a.w, fc: a.fc} : {v: null, fc: a.fc}); });
  return out;
}
/* Chuỗi ngày/tuần {date,value} → bình quân giản đơn theo kỳ (giá: bình quân ngày giao dịch). part = kỳ chưa hết. */
function meanAgg(rows, f) {
  const key = {m: d => d.slice(0, 7), q: d => QOF(d), y: d => d.slice(0, 4)}[f], m = new Map();
  rows.forEach(([d, v]) => { if (v == null || !isFinite(v)) return; const k = key(d); const a = m.get(k) || {s: 0, n: 0, last: d}; a.s += v; a.n++; a.last = d; m.set(k, a); });
  return [...m].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, a]) => ({k, v: a.s / a.n, n: a.n, last: a.last}));
}
const cutoff = (last, years) => { if (!years) return '0000'; const d = new Date(last + 'T00:00:00Z'); d.setUTCFullYear(d.getUTCFullYear() - years); return d.toISOString().slice(0, 10); };
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/* ---------- thẻ, điều khiển, chart ---------- */
let stage;
const ensureStage = () => { if (!stage) { stage = document.getElementById('oc-stage') || el('div'); stage.id = 'oc-stage'; stage.setAttribute('aria-hidden', 'true'); if (!stage.parentNode) document.body.append(stage); } return stage; };
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.target._oc && !e.target.closest('#oc-stage')) { io.unobserve(e.target); e.target._oc.shown = true; e.target._oc.paint(); } }), {rootMargin: '200px 0px'}) : null;
function mkCard(id, o) {
  const c = el('div', 'card of-wide oc-card'); c.id = id; c.dataset.ofAdded = id;
  c.innerHTML = `<div class="chart-title">${o.title}</div><div class="chart-sub" data-sub></div><div class="oc-ctl"></div>
    <div class="ct-canvas" style="position:relative;height:${(o.h || 340) + (window.innerWidth < 640 ? 90 : 0)}px"><canvas id="${id}-cv" role="img" aria-label="${esc(o.title)}"></canvas></div>
    <div class="oc-note">${o.note || ''}</div><div class="pw-src">Nguồn: ${o.src}</div>
    <details class="dtable"><summary>Xem bảng dữ liệu</summary><div class="tablewrap"><table></table></div></details>`;
  ensureStage().append(c); return c;
}
function controls(card, groups, onChange) {
  const box = card.querySelector('.oc-ctl'), val = {}, segs = {};
  groups.forEach(gr => {
    val[gr.g] = gr.def; const w = el('div', 'oc-seg'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', gr.label || gr.g);
    w.innerHTML = (gr.label ? `<span class="oc-seg-l">${gr.label}</span>` : '') + gr.opts.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${k === gr.def}">${t}</button>`).join('');
    w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled || val[gr.g] === b.dataset.k) return; set(gr.g, b.dataset.k); onChange(gr.g); });
    box.append(w); segs[gr.g] = w;
  });
  const set = (g, k) => { val[g] = k; segs[g].querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k))); };
  return {get: g => val[g], set, disable: (g, k, f) => { const b = segs[g]?.querySelector(`[data-k="${k}"]`); if (b) b.disabled = !!f; }, seg: g => segs[g]};
}
/* Đăng ký thẻ: paint() chỉ chạy khi thẻ đã hiện; đổi nút thì vẽ lại ngay. */
function register(card, paint) {
  card._oc = {shown: false, paint: () => { try { paint(); } catch (e) { console.warn('oil-crude', card.id, e); } }};
  if (io) io.observe(card); else { card._oc.shown = true; card._oc.paint(); }
  return () => { if (card._oc.shown) card._oc.paint(); };
}
// Bảng trong <details> đang đóng: chỉ dựng khi mở ra (22/12/2026)
function fillTable(card, labels, ds, maxRows = 160) {
  const t = card.querySelector('table'); if (!t) return; const dt = t.closest('details');
  if (dt && !dt.open) { t._fill = () => fillTable(card, labels, ds, maxRows); if (!dt._lazy) { dt._lazy = 1; dt.addEventListener('toggle', () => { if (dt.open && t._fill) { const f = t._fill; t._fill = null; f(); } }); } return; }
  t._fill = null; const n = labels.length, from = Math.max(0, n - maxRows), cols = ds.filter(d => d.table !== false);
  t.innerHTML = `<thead><tr><th>Kỳ</th>${cols.map(d => `<th>${esc(d.label)}</th>`).join('')}</tr></thead><tbody>${labels.slice(from).map((l, i) => `<tr><td>${esc(l)}</td>${cols.map(d => `<td>${nf(d.data[i + from], d.dig ?? 2)}</td>`).join('')}</tr>`).join('')}</tbody>`
    + (from ? `<caption>Hiển thị ${maxRows} kỳ gần nhất; chart có đủ ${n} kỳ.</caption>` : '');
}
/* ds: [{label,data,color,type,axis,dash,fc(mảng bool),stack,dig,unit,hideLegend,fill,pr,w,colors}] */
function render(card, labels, ds, o = {}) {
  if (!window.Chart) return;
  const many = labels.length > 80, fcAt = (d, i) => d.fc?.[i];
  const sets = ds.map(d => {
    const bar = d.type === 'bar', base = d.colors || null;
    const s = {label: d.label, data: d.data, type: d.type || 'line', yAxisID: d.axis || 'y', order: d.order ?? (bar ? 2 : 1), borderColor: d.color,
      backgroundColor: bar ? (base || d.data.map((_, i) => hexA(d.color, fcAt(d, i) ? .32 : .82))) : (d.fill ? hexA(d.color, .18) : d.color),
      borderWidth: d.w ?? (bar ? 0 : 2), borderDash: d.dash, fill: d.fill || false, pointRadius: d.pr ?? (many ? 0 : 2.2), pointHoverRadius: 4, tension: 0, spanGaps: false,
      borderRadius: bar ? 2 : 0, maxBarThickness: 34, stack: bar ? (d.stack || (o.stacked ? 's' : undefined)) : undefined, _dig: d.dig, _unit: d.unit, hidden: !!d.hidden};
    if (!bar && d.fc) s.segment = {borderDash: c => fcAt(d, c.p1DataIndex) ? [5, 4] : d.dash};
    if (bar && d.fc) { s.borderWidth = d.data.map((_, i) => fcAt(d, i) ? 1.2 : 0); s.borderColor = d.color; }
    return s;
  });
  const zeroGrid = {color: c => c.tick && c.tick.value === 0 ? '#8791B5' : '#EEF0F6', lineWidth: c => c.tick && c.tick.value === 0 ? 1.4 : 1};
  const y = {position: 'left', beginAtZero: !!o.zero, stacked: !!o.stacked, grid: zeroGrid, border: {display: false}, ticks: {color: '#6B7392', font: {size: 12}, callback: v => nf(v, o.yd ?? (Math.abs(v) < 10 && !Number.isInteger(v) ? 1 : 0))},
    title: o.yTitle ? {display: true, text: o.yTitle, color: '#6B7392', font: {size: 12}} : undefined};
  if (o.ymin != null) y.min = o.ymin; if (o.ymax != null) y.max = o.ymax;
  const scales = {x: {stacked: !!o.stacked, grid: {display: false}, ticks: {color: '#6B7392', maxRotation: 0, autoSkip: true, maxTicksLimit: o.xTicks || 10, font: {size: 12}}}, y};
  if (ds.some(d => d.axis === 'y2')) scales.y2 = {position: 'right', beginAtZero: !!o.zero2, grid: {display: false}, border: {display: false}, ticks: {color: '#6B7392', font: {size: 12}, callback: v => nf(v, o.y2d ?? 0)},
    title: o.y2Title ? {display: true, text: o.y2Title, color: '#6B7392', font: {size: 12}} : undefined, ...(o.y2min != null ? {min: o.y2min, max: o.y2max} : {})};
  const cv = card.querySelector('canvas'); window.Chart.getChart(cv)?.destroy();
  new window.Chart(cv, {type: 'bar', data: {labels, datasets: sets}, options: {responsive: true, maintainAspectRatio: false, animation: many ? false : {duration: 250}, interaction: {mode: 'index', intersect: false},
    plugins: {legend: {display: sets.filter(s => !ds[sets.indexOf(s)].hideLegend).length > 1, position: 'bottom', labels: {usePointStyle: true, boxWidth: 8, color: '#3B4256', font: {size: 12.5}, filter: it => !ds[it.datasetIndex]?.hideLegend}},
      tooltip: {backgroundColor: '#1D2678', padding: 10, cornerRadius: 8, filter: it => it.parsed.y != null && !ds[it.datasetIndex]?.hideTip,
        callbacks: {title: it => it[0] ? (o.tipTitle ? o.tipTitle(it[0].dataIndex) : it[0].label) : '', label: c => ` ${c.dataset.label}: ${nf(c.parsed.y, c.dataset._dig ?? o.digits ?? 2)}${(c.dataset._unit ?? o.unit) ? ' ' + (c.dataset._unit ?? o.unit) : ''}`}}}, scales}});
  fillTable(card, labels, ds.filter(d => !d.hideTip));
}
const setSub = (card, h) => { const s = card.querySelector('[data-sub]'); if (s) s.innerHTML = h; };
const setNote = (card, h) => { const s = card.querySelector('.oc-note'); if (s) s.innerHTML = h; };
const RANGE = [['1', '1N'], ['3', '3N'], ['5', '5N'], ['10', '10N']];

/* ================= A. NGUỒN CUNG ================= */
/* 3.1 và 3.5 dùng chung một khuôn: theo nước/khu vực (cột chồng) · theo nhóm · YoY % · đóng góp tăng trưởng. */
function steoMix(o) {
  const S = D.steo; if (!S?.months?.length) return;
  const card = mkCard(o.id, {title: o.title, h: 360, src: `${link(S.source_url, 'EIA STEO')} · ${o.srcTail}; bình quân quý, năm theo số ngày, tự tính`});
  const groups = [{g: 'v', label: 'Xem', def: 'contrib', opts: [['contrib', 'Đóng góp tăng trưởng'], ['stack', o.byLabel], ['grp', o.grpLabel], ['yoy', 'Tăng trưởng (%)']]},
    {g: 'f', label: 'Kỳ', def: 'q', opts: [['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm']]},
    {g: 'fc', label: 'Dự báo EIA', def: 'off', opts: [['off', 'Ẩn'], ['on', 'Hiện']]}];
  if (o.scopes) groups.unshift({g: 's', label: 'Phạm vi', def: o.scopes[0][0], opts: o.scopes.map(s => [s[0], s[1]])});
  const ctl = controls(card, groups, () => repaint());
  const repaint = register(card, paint);
  function paint() {
    const scope = o.scopes ? o.scopes.find(s => s[0] === ctl.get('s')) : null, src = scope ? S[scope[2]] : S[o.data], keys = scope ? scope[3] : o.keys;
    const f = ctl.get('f'), v = ctl.get('v'), showFc = ctl.get('fc') === 'on';
    const A = {}; [...new Set([...keys, ...o.grp, 'WD'])].forEach(k => { if (src[k]) A[k] = steoAgg(src[k], f); });
    let ks = [...A.WD.keys()].filter(k => A.WD.get(k).v != null && (showFc || !A.WD.get(k).fc));
    if (v === 'yoy' || v === 'contrib') ks = ks.filter(k => A.WD.get(prevK(k, f))?.v != null);
    const val = (c, k) => A[c]?.get(k)?.v ?? null, fc = ks.map(k => A.WD.get(k).fc);
    const other = k => { const parts = keys.map(c => val(c, k)); return parts.some(x => x == null) ? null : val('WD', k) - parts.reduce((s, x) => s + x, 0); };
    const chg = (fn, k) => { const a = fn(k), b = fn(prevK(k, f)); return a == null || b == null ? null : a - b; };
    const labels = ks.map(k => LB[f](k) + (A.WD.get(k).fc ? 'E' : ''));
    let ds, opt = {unit: 'tr thùng/ngày', digits: 2};
    if (v === 'stack') {
      ds = keys.map((c, i) => ({label: NAMES[c] || c, data: ks.map(k => val(c, k)), color: PAL[i % PAL.length], type: 'bar', fc}));
      ds.push({label: o.otherLabel, data: ks.map(other), color: C.gray, type: 'bar', fc});
      ds.push({label: 'Tổng thế giới', data: ks.map(k => val('WD', k)), color: C.ink, type: 'line', w: 0, pr: 0, hideLegend: true, fc});
      opt = {...opt, stacked: true, zero: true, yTitle: 'triệu thùng/ngày'};
    } else if (v === 'grp') {
      ds = o.grp.map((c, i) => ({label: NAMES[c] || c, data: ks.map(k => val(c, k)), color: [C.navy, C.teal][i], type: 'bar', fc}));
      opt = {...opt, stacked: true, zero: true, yTitle: 'triệu thùng/ngày'};
    } else if (v === 'yoy') {
      const ls = ['WD', ...o.grp, ...o.yoyKeys.filter(k => keys.includes(k))];
      ds = ls.map((c, i) => ({label: c === 'WD' ? 'Thế giới' : NAMES[c] || c, data: ks.map(k => { const a = val(c, k), b = val(c, prevK(k, f)); return a == null || !b ? null : (a / b - 1) * 100; }),
        color: c === 'WD' ? C.ink : PAL[(i + 1) % PAL.length], w: c === 'WD' ? 3 : 2, fc, unit: '%', dig: 1}));
      opt = {unit: '%', digits: 1, yTitle: '% so cùng kỳ'};
    } else {
      ds = keys.map((c, i) => ({label: NAMES[c] || c, data: ks.map(k => chg(kk => val(c, kk), k)), color: PAL[i % PAL.length], type: 'bar', fc, stack: 'c'}));
      ds.push({label: o.otherLabel, data: ks.map(k => chg(other, k)), color: C.gray, type: 'bar', fc, stack: 'c'});
      ds.push({label: 'Thay đổi tổng thế giới', data: ks.map(k => chg(kk => val('WD', kk), k)), color: C.ink, type: 'line', w: 2.5, pr: 3, fc, order: 0});
      opt = {...opt, stacked: true, yTitle: 'tr thùng/ngày so cùng kỳ'};
    }
    render(card, labels, ds, opt);
    const lastH = [...A.WD.keys()].filter(k => A.WD.get(k).v != null && !A.WD.get(k).fc).at(-1), p = lastH && prevK(lastH, f);
    const tot = lastH && val('WD', lastH), d = p && val('WD', p) != null ? tot - val('WD', p) : null;
    setSub(card, `triệu thùng/ngày · ${o.subLabel}${scope ? ' (' + scope[1].toLowerCase() + ')' : ''} ${LB[f](lastH)}: ${nf(tot, 2)}${d == null ? '' : `, ${sg(d)} so cùng kỳ`} · EIA ${issueTxt()}, số lịch sử đến ${ymTxt(S.last_hist)}`);
    setNote(card, (scope?.[4] || o.note) + ` Kỳ ghi E có tháng dự báo của EIA (cột nhạt, nét đứt), mặc định ẩn. Số lịch sử là ước tính của EIA, có thể được sửa ở bản sau.`);
  }
}
function chartSupply() {
  steoMix({id: 'oc-supply', title: 'Sản lượng dầu toàn cầu theo quốc gia', data: 'supply_liq', grp: ['OPEC', 'NONOPEC'], byLabel: 'Theo nước', grpLabel: 'OPEC / ngoài OPEC', otherLabel: 'Các nước khác', subLabel: 'cung thế giới',
    yoyKeys: ['US', 'RS', 'SA'],
    scopes: [['liq', 'Tổng chất lỏng', 'supply_liq', ['US', 'SA', 'RS', 'CA', 'CH', 'IZ', 'BR', 'AE', 'IR', 'KZ', 'KU', 'NO'],
        'Tổng chất lỏng (petroleum and other liquids) = dầu thô, condensate, NGL, nhiên liệu sinh học, phụ gia lọc dầu; bảng 3a, 3b, 3c. "Các nước khác" = thế giới trừ 12 nước. UAE xếp ngoài OPEC trong STEO 2026.'],
      ['crude', 'Dầu thô', 'supply_crude', ['US', 'RS', 'SA', 'IZ', 'IR', 'KU', 'KZ'],
        'Dầu thô (gồm condensate theo định nghĩa EIA), bảng 3a, 3d: EIA chỉ tách dầu thô cho thế giới, OPEC/ngoài OPEC, Mỹ và các nước OPEC+; "các nước khác" = thế giới trừ 7 nước. Dự báo dầu thô theo nước không có, kỳ dự báo chỉ hiện ở chế độ nhóm.']],
    srcTail: 'bảng 3a–3d (papr_*, copr_*)'});
}
function chartDemand() {
  steoMix({id: 'oc-demand', title: 'Nhu cầu dầu toàn cầu theo khu vực', data: 'demand', keys: ['US', 'CH', 'EU', 'IN', 'ME', 'LA', 'EA', 'AF', 'JA'], grp: ['OECD', 'NONOECD'],
    byLabel: 'Theo khu vực', grpLabel: 'OECD / ngoài OECD', otherLabel: 'Khu vực khác', subLabel: 'cầu thế giới', yoyKeys: ['US', 'CH', 'IN'],
    note: 'Tiêu thụ dầu và nhiên liệu lỏng (bảng 3e, patc_*). Châu Âu gồm OECD và ngoài OECD; Nga & Á-Âu tách riêng; "khu vực khác" = thế giới trừ các nhóm trên (Canada, Mexico, châu Á – Thái Bình Dương khác).',
    srcTail: 'bảng 3e (patc_*)'});
}

/* 3.4 Hoạt động khai thác dầu Mỹ */
function chartUs() {
  const P = SD.us_production?.records, R = D.rigs?.records, U = D.us_regions; if (!P?.length) return;
  const card = mkCard('oc-us', {title: 'Sản lượng dầu thô Mỹ và giàn khoan dầu', h: 340,
    src: `${link(SD.us_production.source_url, 'EIA WPSR')} (WCRFPUS2, tuần) · ${link(U?.source_url, 'EIA Petroleum Supply Monthly')} (theo bang) · ${link(D.rigs?.source_url, 'số giàn Baker Hughes do EIA công bố lại')} (E_ERTRRO_XR0_NUS_C, tháng)`});
  const ctl = controls(card, [{g: 'v', label: 'Xem', def: 'm', opts: [['m', 'Sản lượng + giàn (tháng)'], ['w', 'Sản lượng tuần'], ['st', 'Theo bang (tháng)']]}, {g: 'r', label: 'Khoảng', def: '5', opts: RANGE}], () => repaint());
  if (!R?.length) ctl.disable('v', 'm', true); if (!U?.months?.length) ctl.disable('v', 'st', true);
  const repaint = register(card, paint);
  function paint() {
    const v = ctl.get('v'), yrs = +ctl.get('r'), last = P.at(-1).date, cut = cutoff(last, yrs);
    let labels, ds, opt;
    if (v === 'w') {
      const rows = P.filter(r => r.date >= cut);
      labels = rows.map(r => LB.w(r.date)); ds = [{label: 'Sản lượng dầu thô (tuần)', data: rows.map(r => r.value), color: C.navy, w: 2, unit: 'tr thùng/ngày', dig: 2}];
      opt = {yTitle: 'triệu thùng/ngày', digits: 2};
      setNote(card, 'Số tuần của WPSR là ước tính nhanh, EIA làm tròn đến 0,1 triệu thùng/ngày và hiệu chỉnh theo số tháng (PSM); số giàn không có theo tuần ở nguồn này.');
    } else if (v === 'm') {
      const pm = meanAgg(P.map(r => [r.date, r.value]), 'm').filter(r => r.k >= cut.slice(0, 7)), rig = new Map(R.map(r => [r[0], r[1]]));
      const lastM = P.at(-1).date.slice(0, 7);
      labels = pm.map(r => LB.m(r.k) + (r.k === lastM ? '*' : ''));
      ds = [{label: 'Sản lượng dầu thô, bình quân tuần trong tháng', data: pm.map(r => r.v), color: C.navy, w: 2.4, unit: 'tr thùng/ngày', dig: 2},
        {label: 'Giàn khoan dầu đang hoạt động', data: pm.map(r => rig.get(r.k) ?? null), color: C.gold, type: 'bar', axis: 'y2', unit: 'giàn', dig: 0}];
      opt = {yTitle: 'triệu thùng/ngày', y2Title: 'số giàn', zero2: true, digits: 2};
      setNote(card, 'Sản lượng tháng = bình quân các tuần WPSR trong tháng (* tháng chưa hết). Giàn khoan đang hoạt động là số đo hoạt động khoan, không phải sản lượng tương lai; độ trễ và năng suất giếng thay đổi theo thời gian.');
    } else {
      const ms = U.months.filter(m => m >= cut.slice(0, 7)), idx = ms.map(m => U.months.indexOf(m)), S = U.series;
      const parts = [['TX', 'Texas'], ['NM', 'New Mexico'], ['GOM', 'Vịnh Mexico (liên bang)'], ['ND', 'North Dakota'], ['AK', 'Alaska']];
      labels = ms.map(m => LB.m(m));
      ds = parts.map(([k, n], i) => ({label: n, data: idx.map(i2 => S[k][i2]), color: PAL[i], type: 'bar', unit: 'tr thùng/ngày', dig: 2}));
      ds.push({label: 'Bang khác', data: idx.map(i2 => { const t = S.US[i2], p = parts.map(([k]) => S[k][i2]); return t == null || p.some(x => x == null) ? null : t - p.reduce((s, x) => s + x, 0); }), color: C.gray, type: 'bar', unit: 'tr thùng/ngày', dig: 2});
      opt = {stacked: true, zero: true, yTitle: 'triệu thùng/ngày', digits: 2};
      setNote(card, 'Sản lượng dầu thô (gồm condensate thu tại mỏ) theo bang, số tháng của PSM, trễ khoảng 2 tháng. Vịnh Mexico là vùng biển liên bang (EIA ghi Gulf of America). "Bang khác" = tổng Mỹ trừ các vùng trên.');
    }
    render(card, labels, ds, opt);
    const lr = P.at(-1), ya = P.find(r => r.date >= addDays(lr.date, -364)), rl = R?.at(-1), rp = R?.find(r => r[0] === (+rl[0].slice(0, 4) - 1) + rl[0].slice(4));
    setSub(card, `Tuần ${dmy(lr.date)}: ${nf(lr.value, 2)} triệu thùng/ngày${ya ? `, ${sg(lr.value - ya.value)} so cùng kỳ` : ''}` + (rl ? ` · giàn dầu T${ymTxt(rl[0])}: ${nf(rl[1], 0)}${rp ? ` (cùng kỳ ${nf(rp[1], 0)})` : ''}` : ''));
  }
}

/* ================= C. CÂN BẰNG ================= */
function chartBalance() {
  const S = D.steo; if (!S?.months?.length) return;
  const card = mkCard('oc-balance', {title: 'Cân bằng cung – cầu dầu toàn cầu', h: 360,
    src: `${link(S.source_url, 'EIA STEO')} · bảng 3a: cung (papr_world), cầu (patc_world); cung − cầu, bình quân quý/năm theo số ngày, tự tính`});
  const ctl = controls(card, [{g: 'f', label: 'Kỳ', def: 'q', opts: [['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm']]}, {g: 'fc', label: 'Dự báo EIA', def: 'on', opts: [['on', 'Hiện'], ['off', 'Ẩn']]}], () => repaint());
  const repaint = register(card, paint);
  function paint() {
    const f = ctl.get('f'), sup = steoAgg(S.supply_liq.WD, f), dem = steoAgg(S.demand.WD, f), show = ctl.get('fc') === 'on';
    const ks = [...sup.keys()].filter(k => sup.get(k).v != null && dem.get(k)?.v != null && (show || !sup.get(k).fc));
    const fc = ks.map(k => sup.get(k).fc), bal = ks.map(k => sup.get(k).v - dem.get(k).v), lim = Math.ceil(Math.max(1, ...bal.map(Math.abs)) + .3);
    render(card, ks.map(k => LB[f](k) + (sup.get(k).fc ? 'E' : '')), [
      {label: 'Cung thế giới', data: ks.map(k => sup.get(k).v), color: C.purple, w: 2.4, fc, unit: 'tr thùng/ngày', dig: 2},
      {label: 'Cầu thế giới', data: ks.map(k => dem.get(k).v), color: C.teal, w: 2.4, fc, unit: 'tr thùng/ngày', dig: 2},
      {label: 'Cung − cầu (dư + / thiếu −)', data: bal, type: 'bar', axis: 'y2', color: C.blue, colors: bal.map((b, i) => hexA(b >= 0 ? C.pos : C.neg, fc[i] ? .3 : .7)), fc, unit: 'tr thùng/ngày', dig: 2}],
      {yTitle: 'cung, cầu (tr thùng/ngày)', y2Title: 'cung − cầu', y2min: -lim, y2max: lim, y2d: 1, digits: 2});
    const lastH = ks.filter((k, i) => !fc[i]).at(-1), i = ks.indexOf(lastH), y = String(new Date().getFullYear()), sy = steoAgg(S.supply_liq.WD, 'y').get(y), dy = steoAgg(S.demand.WD, 'y').get(y);
    setSub(card, `triệu thùng/ngày · ${LB[f](lastH)}: cung ${nf(sup.get(lastH).v, 2)}, cầu ${nf(dem.get(lastH).v, 2)} → ${bal[i] >= 0 ? 'dư' : 'thiếu'} ${nf(Math.abs(bal[i]), 2)}` + (sy?.v != null && dy?.v != null ? ` · năm ${y}${sy.fc ? 'E' : ''}: ${sy.v - dy.v >= 0 ? 'dư' : 'thiếu'} ${nf(Math.abs(sy.v - dy.v), 2)}` : ''));
    setNote(card, `Cung − cầu dương là dư cung (tồn kho toàn cầu tăng hàm ý), âm là thiếu cung. Số lịch sử đến ${ymTxt(S.last_hist)} là ước tính của EIA; kỳ ghi E có tháng dự báo (cột nhạt, nét đứt). Quý, năm = bình quân các tháng theo số ngày, không cộng các số thùng/ngày.`);
  }
}
/* 3.8 EIA sửa dự báo qua các bản STEO (vintage) */
function chartRevision() {
  const V = D.steo_vintages; if (!V?.length || V.length < 6) return;
  const card = mkCard('oc-revision', {title: 'Dự báo của EIA thay đổi qua các bản STEO', h: 340,
    src: `${link('https://www.eia.gov/outlooks/steo/outlook.php#archives', 'EIA STEO, các bản lưu trữ')} (${V.length} bản ${ymTxt(V[0].vintage)}–${ymTxt(V.at(-1).vintage)}) · bình quân năm theo số ngày của papr_world, patc_world (3a), BREPUUS (2), tự tính`});
  const years = [...new Set(V.flatMap(v => Object.keys(v.targets)))].filter(y => +y >= 2024 && V.filter(v => v.targets[y]).length >= 3).sort();
  const ctl = controls(card, [{g: 'm', label: 'Chỉ tiêu', def: 'balance', opts: [['balance', 'Cung − cầu'], ['demand', 'Cầu'], ['supply', 'Cung'], ['brent', 'Brent']]}], () => repaint());
  const repaint = register(card, paint);
  function paint() {
    const m = ctl.get('m'), unit = m === 'brent' ? 'USD/thùng' : 'tr thùng/ngày';
    const ds = years.map((y, i) => ({label: `Năm ${y}`, data: V.map(v => v.targets[y]?.[m] ?? null), color: [C.gray, C.teal, C.navy, C.purple, C.gold][i % 5], w: 2.2, unit, dig: 2,
      fcFlags: V.map(v => v.targets[y] && v.targets[y].hist_months < 12)}));
    render(card, V.map(v => LB.m(v.vintage)), ds.map(d => ({...d, fc: d.fcFlags})), {yTitle: unit, digits: 2, tipTitle: i => `Bản STEO ${ymTxt(V[i].vintage)} (hoàn tất phân tích ${dmy(V[i].release_date)})`});
    const lv = V.at(-1), cy = String(new Date().getFullYear()), cur = lv.targets[cy]?.[m], ago = V.at(-4)?.targets[cy]?.[m];
    setSub(card, `${{balance: 'Cung − cầu', demand: 'Cầu', supply: 'Cung', brent: 'Brent'}[m]} năm ${cy} theo bản ${ymTxt(lv.vintage)}: ${nf(cur, 2)} ${unit}` + (ago != null ? ` · bản ${ymTxt(V.at(-4).vintage)}: ${nf(ago, 2)}` : '') + ' · trục ngang là tháng phát hành');
    setNote(card, 'Mỗi điểm là giá trị EIA ghi cho năm mục tiêu trong một bản STEO; không lấy bản mới ghi đè bản cũ. Nét đứt: năm mục tiêu còn tháng dự báo trong bản đó; nét liền: năm đã đủ số lịch sử (vẫn có thể được sửa). Đây là thay đổi dự báo của EIA, không phải nhận định của dashboard.');
  }
}

/* ================= D. TỒN KHO ================= */
const weekMap = rows => new Map(rows.map(r => [r.date, r.value]));
const woy = iso => { const d = new Date(iso + 'T00:00:00Z'), s = Date.UTC(d.getUTCFullYear(), 0, 1); return Math.min(52, Math.floor((d - s) / 864e5 / 7) + 1); };
function chartStocks() {
  const rec = SD.crude_stock?.records; if (!rec?.length) return;
  const card = mkCard('oc-stocks', {title: 'Tồn kho dầu thô thương mại Mỹ', h: 350,
    src: `${link(SD.crude_stock.source_url, 'EIA Weekly Petroleum Status Report')} · WCESTUS1 (không gồm SPR), cuối tuần; thay đổi, YoY, TB 5 năm tự tính`});
  const ctl = controls(card, [{g: 'v', label: 'Xem', def: 'lvl', opts: [['lvl', 'Mức tồn kho'], ['wk', 'Thay đổi tuần'], ['yoy', 'So cùng kỳ'], ['d5', 'So TB 5 năm'], ['sea', 'Mùa vụ']]}, {g: 'r', label: 'Khoảng', def: '3', opts: RANGE}], () => repaint());
  const M = weekMap(rec), avg5 = d => { const xs = [1, 2, 3, 4, 5].map(k => M.get(addDays(d, -364 * k))); return xs.some(x => x == null) ? null : xs.reduce((s, x) => s + x, 0) / 5; };
  const repaint = register(card, paint);
  function paint() {
    const v = ctl.get('v'), last = rec.at(-1).date, rows = rec.filter(r => r.date >= cutoff(last, +ctl.get('r')));
    ctl.seg('r').style.visibility = v === 'sea' ? 'hidden' : '';
    let labels = rows.map(r => LB.w(r.date)), ds, opt = {unit: 'tr thùng', digits: 1};
    if (v === 'lvl') { ds = [{label: 'Tồn kho thương mại', data: rows.map(r => r.value), color: C.navy, w: 2.2, dig: 1}, {label: 'Trung bình 5 năm trước cùng tuần', data: rows.map(r => avg5(r.date)), color: C.gray, dash: [5, 4], w: 1.6, dig: 1}]; opt.yTitle = 'triệu thùng'; }
    else if (v === 'wk') { const ch = rows.map(r => { const p = M.get(addDays(r.date, -7)); return p == null ? null : r.value - p; }); ds = [{label: 'Thay đổi so tuần trước', data: ch, type: 'bar', color: C.blue, colors: ch.map(x => x == null ? C.gray : hexA(x >= 0 ? C.pos : C.neg, .8)), dig: 1}]; opt.yTitle = 'triệu thùng'; }
    else if (v === 'yoy') { const ch = rows.map(r => { const p = M.get(addDays(r.date, -364)); return p == null ? null : r.value - p; }); ds = [{label: 'Chênh lệch so cùng tuần năm trước', data: ch, type: 'bar', color: C.blue, colors: ch.map(x => x == null ? C.gray : hexA(x >= 0 ? C.pos : C.neg, .75)), dig: 1}]; opt.yTitle = 'triệu thùng'; }
    else if (v === 'd5') { const ch = rows.map(r => { const a = avg5(r.date); return a == null ? null : r.value - a; }); ds = [{label: 'Chênh lệch so TB 5 năm trước', data: ch, type: 'bar', color: C.blue, colors: ch.map(x => x == null ? C.gray : hexA(x >= 0 ? C.pos : C.neg, .75)), dig: 1}]; opt.yTitle = 'triệu thùng'; }
    else {
      const Y = +last.slice(0, 4), by = {}; rec.forEach(r => { const y = +r.date.slice(0, 4); if (y < Y - 5) return; (by[y] ||= Array(52).fill(null))[woy(r.date) - 1] = r.value; });
      const prior = [1, 2, 3, 4, 5].map(k => by[Y - k]).filter(Boolean), at = i => prior.map(a => a[i]).filter(x => x != null);
      labels = Array.from({length: 52}, (_, i) => 'Tuần ' + (i + 1));
      const lo = labels.map((_, i) => at(i).length === prior.length ? Math.min(...at(i)) : null), hi = labels.map((_, i) => at(i).length === prior.length ? Math.max(...at(i)) : null);
      ds = [{label: `Thấp nhất ${Y - 5}–${Y - 1}`, data: lo, color: '#C9CFE3', w: 0, pr: 0, hideLegend: true, dig: 1},
        {label: `Biên độ ${Y - 5}–${Y - 1}`, data: hi, color: '#C9CFE3', w: 0, pr: 0, fill: '-1', dig: 1},
        {label: `TB ${Y - 5}–${Y - 1}`, data: labels.map((_, i) => at(i).length === prior.length ? at(i).reduce((s, x) => s + x, 0) / prior.length : null), color: C.gray, dash: [5, 4], w: 1.6, pr: 0, dig: 1},
        {label: String(Y - 1), data: by[Y - 1] || [], color: C.teal, w: 2, pr: 0, dig: 1},
        {label: String(Y), data: by[Y] || [], color: C.navy, w: 2.8, pr: 0, dig: 1}];
      opt = {unit: 'tr thùng', digits: 1, yTitle: 'triệu thùng', xTicks: 13};
    }
    render(card, labels, ds, opt);
    const r = rec.at(-1), p = M.get(addDays(r.date, -7)), a5 = avg5(r.date), ya = M.get(addDays(r.date, -364));
    setSub(card, `Tuần ${dmy(r.date)}: ${nf(r.value, 1)} triệu thùng` + (p != null ? ` · ${sg(r.value - p, 1)} so tuần trước` : '') + (ya != null ? ` · ${sg(r.value - ya, 1)} so cùng kỳ` : '') + (a5 != null ? ` · ${sg(r.value - a5, 1)} so TB 5 năm` : ''));
    setNote(card, 'Tồn kho dầu thô thương mại (không gồm Kho dự trữ chiến lược SPR). Cùng kỳ = cùng tuần cách 52 tuần; TB 5 năm = bình quân 5 năm trước cùng tuần (52 tuần × k), thiếu tuần nào thì để trống. Mùa vụ: tuần thứ n tính từ 1/1, năm hiện tại so biên độ 5 năm trước.');
  }
}
function chartSprCushing() {
  const cus = SD.cushing?.records, com = SD.crude_stock?.records, spr = D.spr?.records; if (!cus?.length || !spr?.length) return;
  const card = mkCard('oc-spr', {title: 'Kho dự trữ chiến lược (SPR) và Cushing', h: 340,
    src: `${link(D.spr.source_url, 'EIA')} WCSSTUS1 (SPR) · ${link(SD.cushing.source_url, 'EIA')} W_EPC0_SAX_YCUOK_MBBL (Cushing) · WCESTUS1 (thương mại); tuần, cuối kỳ`});
  const ctl = controls(card, [{g: 'v', label: 'Xem', def: 'lvl', opts: [['lvl', 'Mức tồn kho'], ['wk', 'Thay đổi tuần'], ['mix', 'Cơ cấu tồn kho dầu thô Mỹ']]}, {g: 'r', label: 'Khoảng', def: '5', opts: RANGE}], () => repaint());
  const SP = new Map(spr), CU = weekMap(cus), CO = weekMap(com || []);
  const repaint = register(card, paint);
  function paint() {
    const v = ctl.get('v'), last = [spr.at(-1)[0], cus.at(-1).date].sort()[0], cut = cutoff(last, +ctl.get('r'));
    const dates = [...new Set([...spr.map(r => r[0]), ...cus.map(r => r.date)])].filter(d => d >= cut).sort();
    const labels = dates.map(d => LB.w(d)); let ds, opt = {unit: 'tr thùng', digits: 1};
    if (v === 'lvl') { ds = [{label: 'SPR (trục trái)', data: dates.map(d => SP.get(d) ?? null), color: C.navy, w: 2.2, dig: 1}, {label: 'Cushing (trục phải)', data: dates.map(d => CU.get(d) ?? null), color: C.gold, w: 2.2, axis: 'y2', dig: 1}]; opt = {...opt, yTitle: 'SPR, triệu thùng', y2Title: 'Cushing, triệu thùng', zero2: true, y2d: 0}; }
    else if (v === 'wk') { const ch = (M, d) => { const a = M.get(d), b = M.get(addDays(d, -7)); return a == null || b == null ? null : a - b; };
      ds = [{label: 'SPR', data: dates.map(d => ch(SP, d)), type: 'bar', color: C.navy, dig: 1}, {label: 'Cushing', data: dates.map(d => ch(CU, d)), type: 'bar', color: C.gold, dig: 1}]; opt.yTitle = 'triệu thùng, so tuần trước'; }
    else { ds = [{label: 'Cushing', data: dates.map(d => CU.get(d) ?? null), type: 'bar', color: C.gold, dig: 1},
        {label: 'Thương mại ngoài Cushing', data: dates.map(d => CO.get(d) != null && CU.get(d) != null ? CO.get(d) - CU.get(d) : null), type: 'bar', color: C.teal, dig: 1},
        {label: 'SPR', data: dates.map(d => SP.get(d) ?? null), type: 'bar', color: C.navy, dig: 1}];
      opt = {...opt, stacked: true, zero: true, yTitle: 'triệu thùng'}; }
    render(card, labels, ds, opt);
    const s = spr.at(-1), sp = SP.get(addDays(s[0], -364)), c = cus.at(-1), cp = CU.get(addDays(c.date, -7));
    setSub(card, `Tuần ${dmy(s[0])}: SPR ${nf(s[1], 1)} triệu thùng${sp != null ? ` (${sg(s[1] - sp, 1)} so cùng kỳ)` : ''} · Cushing ${nf(c.value, 1)}${cp != null ? ` (${sg(c.value - cp, 1)} so tuần trước)` : ''}`);
    setNote(card, v === 'mix' ? 'Cơ cấu: Cushing + thương mại ngoài Cushing = tồn kho thương mại (WCESTUS1); cộng SPR = tồn kho dầu thô Mỹ gồm SPR. Cushing là một phần của tồn kho thương mại nên tách ra trước khi xếp chồng, không cộng thêm.'
      : 'SPR là kho dự trữ của Chính phủ Mỹ, khác phạm vi tồn kho thương mại. Cushing (Oklahoma) là điểm giao hàng của hợp đồng WTI, nằm trong tồn kho thương mại; hai chuỗi khác cỡ nên dùng hai trục.');
  }
}

/* ================= E. GIÁ & KỲ VỌNG ================= */
function chartPrice() {
  const B = SD.brent?.records, W = SD.wti?.records; if (!B?.length || !W?.length) return;
  const card = mkCard('oc-price', {title: 'Giá dầu Brent và WTI', h: 350,
    src: `${link(SD.brent.source_url, 'EIA')} RBRTE (Brent giao ngay, Europe) · ${link(SD.wti.source_url, 'EIA')} RWTC (WTI giao ngay, Cushing); chênh lệch và bình quân kỳ tự tính`});
  const ctl = controls(card, [{g: 'v', label: 'Xem', def: 'px', opts: [['px', 'Giá'], ['sp', 'Chênh lệch Brent − WTI']]}, {g: 'f', label: 'Kỳ', def: 'm', opts: [['d', 'Ngày'], ['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm']]}, {g: 'r', label: 'Khoảng', def: '5', opts: [['1', '1N'], ['3', '3N'], ['5', '5N'], ['0', 'Từ 2010']]}], () => repaint());
  const WM = new Map(W.map(r => [r.date, r.value])), common = B.filter(r => WM.has(r.date)).map(r => [r.date, r.value - WM.get(r.date)]);
  const repaint = register(card, paint);
  function paint() {
    const v = ctl.get('v'), f = ctl.get('f'), last = B.at(-1).date, cut = cutoff(last, +ctl.get('r'));
    let labels, ds, opt = {unit: 'USD/thùng', digits: 2};
    if (f === 'd') {
      const ds0 = [...new Set([...B.map(r => r.date), ...W.map(r => r.date)])].filter(d => d >= cut).sort(), BM = new Map(B.map(r => [r.date, r.value])), SPM = new Map(common);
      labels = ds0.map(d => LB.d(d));
      ds = v === 'px' ? [{label: 'Brent', data: ds0.map(d => BM.get(d) ?? null), color: C.navy, w: 1.8}, {label: 'WTI', data: ds0.map(d => WM.get(d) ?? null), color: C.teal, w: 1.8}]
        : [{label: 'Brent − WTI', data: ds0.map(d => SPM.get(d) ?? null), color: C.purple, w: 1.6}];
    } else {
      const ag = rows => meanAgg(rows.filter(r => r[0] >= cut), f), bA = ag(B.map(r => [r.date, r.value])), wA = new Map(ag(W.map(r => [r.date, r.value])).map(r => [r.k, r.v])), sA = new Map(ag(common).map(r => [r.k, r.v]));
      const curK = {m: last.slice(0, 7), q: QOF(last), y: last.slice(0, 4)}[f];
      labels = bA.map(r => LB[f](r.k) + (r.k === curK ? '*' : ''));
      ds = v === 'px' ? [{label: 'Brent', data: bA.map(r => r.v), color: C.navy, type: f === 'y' ? 'bar' : 'line', w: 2.2}, {label: 'WTI', data: bA.map(r => wA.get(r.k) ?? null), color: C.teal, type: f === 'y' ? 'bar' : 'line', w: 2.2}]
        : [{label: 'Brent − WTI', data: bA.map(r => sA.get(r.k) ?? null), color: C.purple, type: 'bar'}];
      opt.zero = f === 'y';
    }
    opt.yTitle = 'USD/thùng';
    render(card, labels, ds, opt);
    const b = B.at(-1), w = W.at(-1), sp = common.at(-1), ya = B.filter(r => r.date <= addDays(b.date, -365)).at(-1);
    setSub(card, `Ngày ${dmy(b.date)}: Brent ${nf(b.value, 2)}${ya ? ` (${sg((b.value / ya.value - 1) * 100, 0)}% so cùng kỳ)` : ''} · WTI ${nf(w.value, 2)} (${dmy(w.date)}) · chênh lệch ${nf(sp[1], 2)} USD/thùng (${dmy(sp[0])})`);
    setNote(card, 'Giá giao ngay EIA (nguồn Thomson Reuters), USD/thùng. Tháng/quý/năm = bình quân các ngày giao dịch có số; * kỳ chưa hết. Chênh lệch chỉ tính ngày có cả hai giá; WTI giao tại Cushing, Brent tại Biển Bắc nên chênh lệch phản ánh cả chi phí vận chuyển.');
  }
}
function chartCot() {
  const R = D.cftc?.records; if (!R?.length) return;
  const card = mkCard('oc-cot', {title: 'Vị thế managed money hợp đồng WTI', h: 340,
    src: `${link(D.cftc.source_url, 'CFTC Commitments of Traders')} · Disaggregated, futures-only, mã 067651 WTI-Physical (NYMEX); ròng và tỷ lệ trên OI tự tính`});
  const ctl = controls(card, [{g: 'v', label: 'Xem', def: 'ls', opts: [['ls', 'Mua / bán / ròng'], ['pct', 'Ròng ÷ OI'], ['oi', 'Open interest']]}, {g: 'r', label: 'Khoảng', def: '3', opts: [['1', '1N'], ['3', '3N'], ['5', '5N'], ['0', 'Từ 2015']]}], () => repaint());
  const pctAll = R.map(r => (r[1] - r[2]) / r[4] * 100);
  const repaint = register(card, paint);
  function paint() {
    const v = ctl.get('v'), last = R.at(-1)[0], rows = R.filter(r => r[0] >= cutoff(last, +ctl.get('r'))), labels = rows.map(r => LB.w(r[0])), k = 1000;
    let ds, opt;
    if (v === 'ls') { ds = [{label: 'Mua (long)', data: rows.map(r => r[1] / k), type: 'bar', color: C.teal, stack: 'p'}, {label: 'Bán (short)', data: rows.map(r => -r[2] / k), type: 'bar', color: C.purple, stack: 'p'}, {label: 'Ròng (long − short)', data: rows.map(r => (r[1] - r[2]) / k), color: C.navy, w: 2.4, order: 0}];
      opt = {unit: 'nghìn HĐ', digits: 1, stacked: true, yTitle: 'nghìn hợp đồng'}; }
    else if (v === 'pct') { ds = [{label: 'Ròng ÷ open interest', data: rows.map(r => (r[1] - r[2]) / r[4] * 100), color: C.navy, w: 2.2, fill: 'origin'}]; opt = {unit: '%', digits: 1, yTitle: '% open interest'}; }
    else { ds = [{label: 'Open interest (toàn thị trường)', data: rows.map(r => r[4] / k), color: C.blue, w: 2.2}]; opt = {unit: 'nghìn HĐ', digits: 0, yTitle: 'nghìn hợp đồng'}; }
    render(card, labels, ds, opt);
    const r = R.at(-1), p = R.at(-2), net = r[1] - r[2], pc = net / r[4] * 100, rank = pctAll.filter(x => x <= pc).length / pctAll.length * 100;
    setSub(card, `Ngày ${dmy(r[0])}: ròng ${sg(net / k, 1)} nghìn HĐ (${sg((net - (p[1] - p[2])) / k, 1)} so tuần trước) · ${nf(pc, 1)}% OI, phân vị ${nf(rank, 0)} của chuỗi từ ${R[0][0].slice(0, 4)}`);
    setNote(card, 'Managed money = quỹ quản lý tiền (CTA, quỹ phòng hộ). Chỉ báo cáo futures-only, không trộn số futures-and-options combined. Vị thế chốt ngày thứ Ba, CFTC thường công bố thứ Sáu. Open interest là toàn bộ hợp đồng mở của thị trường, không riêng managed money; phân vị tính trên toàn chuỗi tuần hiện có.');
  }
}
/* 3.13 Chênh lệch kỳ hạn: chỉ dựng khi đã tích lũy đủ ảnh chụp đường cong (Yahoo không trả lịch sử hợp đồng đã đáo hạn). */
function chartSpreads() {
  const snaps = D.curve?.snapshots, days = snaps ? Object.keys(snaps).sort() : []; if (days.length < 20) return;
  const card = mkCard('oc-spreads', {title: 'Chênh lệch giá WTI kỳ hạn gần – xa', h: 320,
    src: `${link('https://finance.yahoo.com/quote/CL%3DF/futures/', 'Yahoo Finance (không chính thức)')} · giá đóng cửa từng hợp đồng NYMEX CL cùng ngày, ảnh chụp hằng ngày từ ${dmy(D.curve.first_snapshot)}; không ghép continuous futures`});
  const P = [[1, 'M1 − M2', C.navy], [2, 'M1 − M3', C.teal], [5, 'M1 − M6', C.purple], [11, 'M1 − M12', C.gold]];
  const repaint = register(card, paint); void repaint;
  function paint() {
    const v = d => { const s = snaps[d]; return P.map(([j]) => s[j] && s[0] ? s[0][2] - s[j][2] : null); };
    const vals = days.map(v);
    render(card, days.map(d => LB.d(d)), P.map(([, n, c], i) => ({label: n, data: vals.map(x => x[i]), color: c, w: 2})), {unit: 'USD/thùng', digits: 2, yTitle: 'USD/thùng'});
    const l = days.at(-1), s = snaps[l];
    setSub(card, `Ngày ${dmy(l)}: M1 ${s[0][1].replace('.NYM', '')} ${nf(s[0][2], 2)} · ` + P.map(([j, n], i) => `${n} ${sg(vals.at(-1)[i], 2)}`).join(' · '));
    setNote(card, 'Dương = backwardation (giá gần cao hơn giá xa), âm = contango. M1 là hợp đồng gần nhất còn giao dịch trong từng ảnh chụp; khi hợp đồng gần đáo hạn, M1 chuyển sang tháng kế tiếp nên chuỗi có bước nhảy ở ngày đáo hạn. Giá đóng cửa, không phải giá thanh toán; đường cong kỳ hạn không phải dự báo giá.');
  }
}

/* KPI cân bằng năm hiện tại (dùng ở oil-frame.js makeKpi 'wb'), cùng cách tính chart 3.7 (bình quân theo số ngày). */
function kpi(kind) {
  if (kind !== 'balance' || !D.steo) return null;
  const y = String(new Date().getFullYear()), s = steoAgg(D.steo.supply_liq.WD, 'y').get(y), d = steoAgg(D.steo.demand.WD, 'y').get(y); if (s?.v == null || d?.v == null) return null;
  const b = s.v - d.v, k = el('div', 'kpi dk-kpi');
  k.innerHTML = `<div class="label l">Cung − cầu ${y}${s.fc ? 'E' : ''}</div><div class="value v">${sg(b, 2)}</div><div class="delta">${b >= 0 ? 'dư cung' : 'thiếu cung'}</div><div class="sub s">triệu thùng/ngày, bình quân năm · ${link('https://www.eia.gov/outlooks/steo/', 'EIA STEO ' + issueTxt())}</div>`;
  return k;
}

function build() {
  if (!window.Chart) return;
  [chartSupply, chartUs, chartDemand, chartBalance, chartRevision, chartStocks, chartSprCushing, chartPrice, chartSpreads, chartCot].forEach(fn => { try { fn(); } catch (e) { console.warn('oil-crude', fn.name, e); } });
}
window.OilCrude = {kpi};
build();
})();
