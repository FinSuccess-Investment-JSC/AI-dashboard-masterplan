/* Sữa · Tổng quan ngành › Bản đồ ngành › sua-01 Chuỗi giá trị (11/12/2026): infographic 4 phân khu
   01 Nguyên liệu → 02 Sản xuất & sản phẩm → 03 Phân phối & tiêu dùng → 04 Động lực lợi nhuận (cây driver + chart 8 quý).
   Mọi số đọc từ window.DAIRY_SUPPLY, DAIRY_MARKET, DAIRY_OVERVIEW, DAIRY_FIN, RETAIL_PUBLIC, DAIRY_CHAIN (data/dairy-chain.js
   ← data/dairy/chain/*.json); thiếu số thì hiện N/A, không nhập tay số nào ở đây. Không có nhận định, chỉ dữ kiện + công thức. */
(() => {
'use strict';
const NA = 'N/A';
const short = p => p.ticker || String(p.name).split(' ')[0];
const dedupe = m => { const seen = new Set(); return [...m].filter(([, n]) => { const k = String(n).split(/[;(]/)[0].trim(); if (seen.has(k)) return false; seen.add(k); return true; }); };
const COL = {s1: '#2938A8', s2: '#861C52', s3: '#4A6FA5', s4: '#1f8f92', s4l: '#59C5C8', gold: '#c29100', grey: '#6b7686', red: '#d1583f', green: '#27af95', dark: '#3D4352', mute: '#9aa3b5'};
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : NA;
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : NA;
const nice = v => !fin(v) ? NA : Math.abs(v) >= 1000 ? nf(v, 0) : Math.abs(v) >= 100 ? nf(v, 0) : Math.abs(v) >= 10 ? nf(v, 1) : nf(v, 2);
const W = () => ({S: window.DAIRY_SUPPLY || {}, M: window.DAIRY_MARKET || {}, O: window.DAIRY_OVERVIEW || {}, F: window.DAIRY_FIN || {}, R: window.RETAIL_PUBLIC?.blocks || {}, C: window.DAIRY_CHAIN || {}});
const TYPE = {actual: 'Số thực', calculated: 'Tính từ số thực', estimate: 'Ước tính'};
const BRAND = [[/vinamilk|vnm/i, '#2938A8'], [/mộc châu|moc chau|mcm/i, '#59C5C8'], [/idp|lof|quốc tế/i, '#861C52'], [/hanoi|hà nội|hnm/i, '#c29100'], [/^th\b|th true/i, '#27af95'],
  [/nutifood/i, '#d1583f'], [/friesland/i, '#6b7686'], [/nestl/i, '#3D4352'], [/abbott/i, '#4A6FA5'], [/mead/i, '#8a6d3b'], [/yakult/i, '#b04a5a']];
const tint = (hex, a) => { const m = /^#([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#f3f5fa'; const n = parseInt(m[1], 16), f = v => Math.round(v * a + 255 * (1 - a)).toString(16).padStart(2, '0'); return '#' + f(n >> 16 & 255) + f(n >> 8 & 255) + f(n & 255); };
const brandColor = (...names) => { for (const n of names) for (const [re, c] of BRAND) if (n && re.test(n)) return c; return '#cfd5e1'; };

/* ---------- Icon 24×24 nét mảnh (inline, không <use> để xuất ảnh không mất) ---------- */
const P = {
  cow: '<path d="M4 9h11v6H4zM15 8l3-2 3 3v4h-4M6 15v5M9 15v5M12 15v5M14 15v5M4 10c-1.5 0-2 1.2-2 3M18 6l1-2M20 7l2-1"/><circle cx="18.5" cy="10.5" r=".6"/>',
  barn: '<path d="M3 20V10l9-6 9 6v10zM9 20v-6h6v6M9 14l6 6M15 14l-6 6"/>',
  tank: '<path d="M6 6a6 3 0 0 1 12 0v12a6 3 0 0 1-12 0zM6 6a6 3 0 0 0 12 0M6 12a6 3 0 0 0 12 0"/>',
  ship: '<path d="M3 15h18l-2 5H5zM6 15V9h12v6M9 9V5h6v4M9 12h6"/>',
  factory: '<path d="M3 20V9l5 3V9l5 3V5h3v15zM7 20v-3M11 20v-3M15 20v-3M18 20h3v-8h-3"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  pack: '<path d="M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9M8 6l8 4"/>',
  pallet: '<path d="M5 12h14v5H5zM8 12V8h8v4M3 20h18M7 17v3M17 17v3M12 8V5"/>',
  truck: '<path d="M2 7h11v9H2zM13 10h5l3 3v3h-8z"/><circle cx="6" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>',
  store: '<path d="M3 9l2-5h14l2 5zM3 9c0 2 4 2 4.5 0 .5 2 4 2 4.5 0 .5 2 4 2 4.5 0 .5 2 4.5 2 4.5 0M4 12v8h16v-8M9 20v-5h6v5"/>',
  liquid: '<path d="M8 3h8l2 4v14H6V7zM6 7h12M10 12h4v4h-4z"/>',
  powder: '<path d="M6 4h12v3H6zM7 7h10v13H7zM7 12h10M10 15h4"/>',
  yogurt: '<path d="M5 7h14l-2 13H7zM5 7c0-2.5 14-2.5 14 0M7 12h10"/>',
  condensed: '<path d="M6 5h12v15H6zM6 9h12M6 16h12M12 10.5c1.8 1.8 1.8 3 0 4.5-1.8-1.5-1.8-2.700 0-4.500z"/>',
  butter_cheese: '<path d="M3 17l18-3V9L3 8zM3 8l18 1M8 13h.01M13 12.5h.01M17 11.500h.01"/>',
  other: '<path d="M10 3h4v4l2 3v11H8V10l2-3zM8 14h8"/>',
  sugar: '<path d="M4 9l8-4 8 4v8l-8 4-8-4zM4 9l8 4 8-4M12 13v8"/>',
  flavor: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
  grain: '<path d="M12 21V8M12 8c-3 0-4-2-4-4 3 0 4 2 4 4zM12 8c3 0 4-2 4-4-3 0-4 2-4 4zM12 14c-3 0-4-2-4-4M12 14c3 0 4-2 4-4"/>',
  infant: '<circle cx="12" cy="8" r="4.5"/><path d="M6 21c0-3.500 2.500-5.500 6-5.500s6 2 6 5.500M10.500 8h.01M13.500 8h.01"/>',
  child: '<circle cx="12" cy="7" r="3.500"/><path d="M6.500 21v-5a5.500 5.500 0 0 1 11 0v5M9 21v-3M15 21v-3"/>',
  adult: '<circle cx="12" cy="5.500" r="3"/><path d="M6.500 21v-8a5.500 5.500 0 0 1 11 0v8M12 13v8"/>',
  senior: '<circle cx="11" cy="5.500" r="3"/><path d="M6 21v-8a5 5 0 0 1 10 0v8M19 10v11M17 10h2"/>',
};
const ico = (n, size, color, x, y) => `<svg ${x == null ? '' : `x="${x}" y="${y}"`} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

/* ---------- Chuỗi số ---------- */
const mLabel = p => /^\d{4}-\d{2}$/.test(p) ? 'T' + Number(p.slice(5)) + '/' + p.slice(0, 4) : String(p);
function series(key) {
  const {S, M, R, C} = W(), mk = (o, pts, extra = {}) => ({title: o.title || o.name || key, unit: o.unit || '', scope: o.scope || o.name || '', src: [o.source_name || o.source || '', o.source_url || o.url || ''], type: o.data_type || 'actual', pts, ...extra});
  const rec = o => o.records.filter(r => fin(r.value)).map(r => [r.date.slice(0, 7), r.value]);
  const cs = C.series?.series?.find(s => s.key === key);
  if (cs) return mk(cs, cs.observations.filter(o => fin(o.value)).map(o => [String(o.period), o.value]));
  if (key === 'usdvnd' && C.fx) return mk(C.fx, C.fx.observations.map(o => [o.period, o.value]));
  const rs = R.commodity?.series?.[key] || R.macro?.series?.[key];
  if (rs) return mk({...rs, data_type: 'actual'}, rec(rs));
  const dem = M.demography?.series?.find(s => s.key === key) || M.consumption?.series?.find(s => s.key === key) || M.market_growth?.series?.find(s => s.key === key) || S.herd_milk?.series?.find(s => s.key === key);
  if (dem) return mk(dem, dem.observations.filter(o => fin(o.value)).map(o => [String(o.period), o.value]), {signed: dem.signed});
  if (key === 'import_total' && S.imports?.total) { const t = S.imports.total; return mk(t, t.observations.filter(o => fin(o.value)).map(o => [o.period, o.value])); }
  if (key === 'births') {
    const cbr = series('cbr'), pop = series('pop'); if (!cbr || !pop) return null;
    const pp = new Map(pop.pts), pts = cbr.pts.filter(([p]) => pp.has(p)).map(([p, v]) => [p, v * pp.get(p) / 1e6]);
    return {title: 'Số trẻ sinh', unit: 'nghìn trẻ', scope: 'tỷ suất sinh thô × dân số / 1.000 (cả nước, theo năm)', src: [cbr.src[0] + '; ' + pop.src[0], cbr.src[1]], type: 'calculated', pts};
  }
  return null;
}
const last = s => s?.pts?.at(-1);
function yoy(s) {
  const l = last(s); if (!l || s.signed) return null; const [p, v] = l, m = /^\d{4}-\d{2}$/.test(p), q = m ? (Number(p.slice(0, 4)) - 1) + p.slice(4) : String(Number(p) - 1);
  const b = s.pts.find(x => x[0] === q); return b && b[1] > 0 ? (v / b[1] - 1) * 100 : null;
}

/* ---------- Tooltip registry ---------- */
const STAGE_SRC = {1: new Map(), 2: new Map(), 3: new Map(), 4: new Map()}, TIP = {};
let tipN = 0;
function tip(stage, o) {
  const id = 't' + (++tipN); TIP[id] = o;
  const src = o.src && o.src[0] && o.src[1] ? [o.src] : (o.srcs || []);
  src.forEach(([n, u]) => { if (u && /^https:\/\//.test(u)) STAGE_SRC[stage].set(u, n); });
  return id;
}
const sTip = (stage, s, extra = {}) => !s ? null : tip(stage, {t: s.title, v: nice(last(s)?.[1]), u: s.unit, p: mLabel(last(s)?.[0] || ''), s: s.scope, src: s.src, d: s.type, ...extra});

/* ---------- Spark + KPI ---------- */
function sparkSvg(pts, color) {
  const v = pts.map(p => p[1]), lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1, n = pts.length;
  const xy = pts.map((p, i) => [n < 2 ? 50 : 2 + i * 96 / (n - 1), 3 + (1 - (p[1] - lo) / r) * 20]);
  return `<svg class="dvc-spk" viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true"><polyline points="${xy.map(a => a.map(x => x.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}
function spark(stage, s, label, color, extra = {}) {
  if (!s || !s.pts.length) return '';
  const l = last(s), y = yoy(s), id = sTip(stage, s, {yoy: y, ...extra}), pts = s.pts.slice(-12);
  return `<div class="dvc-sp" tabindex="0" data-tip="${id}"><span class="dl">${esc(label)}</span><b>${nice(l[1])}<i>${esc(extra.unitShort || s.unit)}</i></b>
    <span class="dvc-yoy${y > 0 ? ' up' : y < 0 ? ' dn' : ''}">${fin(y) ? sg(y, 1) + '% YoY' : mLabel(l[0])}</span>${sparkSvg(pts, color)}</div>`;
}
const kpi = (stage, label, val, unit, tipObj, color) => `<div class="dvc-k" tabindex="0" ${tipObj ? `data-tip="${tip(stage, tipObj)}"` : ''}><span class="dl">${esc(label)}</span><b${color ? ` style="color:${color}"` : ''}>${val}</b><i>${esc(unit)}</i></div>`;

/* ---------- 01 Nguyên liệu ---------- */
function stage1() {
  const {S, O, C} = W(), c = COL.s1;
  const herd = series('herd'), milk = series('milk');
  const hm = new Map((herd?.pts) || []), pr = milk?.pts.filter(([p]) => hm.has(p)).at(-1);
  const hv = pr ? hm.get(pr[0]) : null, mv = pr ? pr[1] : null, prod = fin(hv) && fin(mv) && hv > 0 ? mv / hv : null;
  const note = 'FAOSTAT "milk animals": tổng đàn bò sữa, không phải riêng bò đang vắt sữa';
  const kH = kpi(1, 'Đàn bò sữa', nice(hv), 'nghìn con · ' + (pr ? pr[0] : ''), herd && {t: herd.title, v: nice(hv), u: herd.unit, p: pr?.[0], s: herd.scope, src: herd.src, d: 'actual'}, c);
  const kM = kpi(1, 'Sữa tươi NL', nice(mv), 'nghìn tấn · ' + (pr ? pr[0] : ''), milk && {t: milk.title, v: nice(mv), u: milk.unit, p: pr?.[0], s: milk.scope, src: milk.src, d: 'actual'}, c);
  const kP = kpi(1, 'Năng suất', nice(prod), 'tấn/con/năm · ' + (pr ? pr[0] : ''), herd && milk && {t: 'Năng suất sữa trên đầu bò', v: nice(prod), u: 'tấn/con/năm', p: pr?.[0], s: 'sữa tươi nguyên liệu ÷ đàn bò sữa; ' + note, f: 'sản lượng sữa ÷ đàn bò', srcs: [herd.src, milk.src], d: 'calculated'}, c);
  // Tự cung nội địa vs nhập khẩu
  const ss = S.self_sufficiency?.observations || [], cur = ss.find(o => o.key === 'current'), t30 = ss.find(o => o.key === 't2030');
  let bar = `<div class="dvc-bar dvc-na"><span>${NA}</span></div>`;
  if (cur && fin(cur.low)) {
    const lo = cur.low, hi = cur.high ?? cur.low, imp = 100 - hi, mid = (lo + hi) / 2;
    const id = tip(1, {t: 'Nguyên liệu sữa tươi nội địa / nhập khẩu', v: (lo === hi ? '' : lo + '–') + hi + '%', u: cur.unit, p: cur.period, s: cur.scope, src: [cur.source_name, cur.source_url], d: 'estimate', f: 'nhập khẩu = 100% − nội địa (' + (cur.qualifier || '') + ')'});
    const t30id = t30 && tip(1, {t: 'Mục tiêu nội địa ' + t30.period, v: t30.low + '–' + t30.high + '%', u: t30.unit, p: t30.period, s: t30.scope, src: [t30.source_name, t30.source_url], d: 'estimate'});
    bar = `<div class="dvc-bar" data-tip="${id}" tabindex="0"><span class="dom" style="width:${mid}%;background:${c}"><b>${nf(lo)}${lo === hi ? '' : '–' + nf(hi)}%</b>nội địa</span><span class="imp" style="width:${100 - mid}%"><b>${nf(100 - hi)}%</b>nhập khẩu</span>
      ${t30 ? `<u class="dvc-mark" style="left:${t30.low}%" data-tip="${t30id}" tabindex="0"><em>${nf(t30.low)}–${nf(t30.high)}% · ${esc(t30.period)}</em></u>` : ''}</div>
      <div class="dvc-cap">% nhu cầu chế biến · ${esc(cur.period)} · ${esc(cur.qualifier || '')}</div>`;
  }
  // Doanh nghiệp theo dạng sở hữu / liên kết / thu mua
  const pl = C.players?.players || [];
  let chips = '';
  const sym = (k, col) => k === 'owned' ? `<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="3.6" fill="${col}"/></svg>` : k === 'linked' ? `<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="3.2" fill="none" stroke="${col}" stroke-width="1.5"/></svg>` : `<svg viewBox="0 0 10 10"><path d="M5 1.2l4 7.2H1z" fill="${col}"/></svg>`;
  if (pl.length) {
    chips = pl.filter(p => p.roles && (p.roles.farm_owned || p.roles.farm_linked || p.roles.procurement)).map(p => {
      const col = p.color || brandColor(p.name, p.ticker), r = p.roles;
      const id = tip(1, {t: p.name, v: [r.farm_owned && 'Sở hữu trang trại', r.farm_linked && 'Liên kết nông hộ', r.procurement && 'Thu mua'].filter(Boolean).join(' · '), u: '', s: p.role_note, src: [p.source_name, p.source_url], d: 'actual'});
      return `<span class="dvc-chip" tabindex="0" data-tip="${id}" style="--c:${col};--cb:${tint(col, .1)};--cd:${tint(col, .35)}">${r.farm_owned ? sym('owned', col) : ''}${r.farm_linked ? sym('linked', col) : ''}${r.procurement ? sym('proc', col) : ''}${esc(p.ticker || p.name)}</span>`;
    }).join('');
  } else {
    const nodes = (O.chain?.lanes || []).flatMap(l => l.nodes.filter(n => n.stage === 'farm').map(n => ({...n, lane: l})));
    chips = nodes.map(n => {
      const col = brandColor(n.name, n.ticker, n.lane.label), id = tip(1, {t: n.name, v: fin(n.herd) ? nf(n.herd) : NA, u: 'con (' + (n.herd_q || '') + ', ' + (n.herd_note || '') + ')', s: 'đàn bò của doanh nghiệp, báo cáo thường niên', src: [O.chain.source_name, n.herd_src || O.chain.source_url], d: 'actual'});
      return `<span class="dvc-chip" tabindex="0" data-tip="${id}" style="--c:${col};--cb:${tint(col, .1)};--cd:${tint(col, .35)}">${sym('owned', col)}${esc(n.ticker || n.name)}</span>`;
    }).join('');
  }
  const leg = `<div class="dvc-leg"><span>${sym('owned', COL.dark)}Sở hữu trang trại</span><span>${sym('linked', COL.dark)}Liên kết nông hộ</span><span>${sym('proc', COL.dark)}Thu mua</span></div>`;
  // Sparkline giá đầu vào
  const sp = [['wmp', 'WMP', COL.red], ['smp', 'SMP', COL.s2], ['amf', 'AMF', COL.gold], ['whey', 'Whey', COL.s3], ['corn', 'Ngô', COL.green], ['soymeal', 'Khô đậu nành', COL.gold], ['feed_vn', 'Thức ăn CN (VN)', COL.green], ['usdvnd', 'USD/VND', COL.s1], ['import_total', 'Nhập khẩu sữa & SP sữa', COL.s2]]
    .map(([k, l, col]) => spark(1, series(k), l, col, k === 'corn' ? {unitShort: 'cent/bu'} : k === 'import_total' ? {unitShort: 'tr. USD'} : {})).join('');
  // Nhập khẩu theo nước: tỷ trọng 12 tháng gần nhất trong tổng kim ngạch nhập khẩu sữa và sản phẩm sữa
  let ctry = '';
  { const tot = S.imports?.total?.observations || [], mk = S.imports?.markets || [], l12 = a => a.filter(o => fin(o.value)).slice(-12), tsum = l12(tot).reduce((x, o) => x + o.value, 0);
    const rows = mk.map(m => { const a = l12(m.observations); return {m, v: a.length === 12 ? a.reduce((x, o) => x + o.value, 0) : null, a}; }).filter(r => fin(r.v) && tsum > 0).sort((x, y) => y.v - x.v).slice(0, 5);
    if (rows.length) { const mx = rows[0].v / tsum * 100;
      ctry = `<div class="dvc-sh">Nhập khẩu theo nước · 12T</div><ul class="dvc-ctry">${rows.map(r => { const pc = r.v / tsum * 100, id = tip(1, {t: 'Nhập khẩu sữa và sản phẩm sữa từ ' + r.m.name, v: nf(pc, 1), u: '% kim ngạch nhập khẩu sữa (12 tháng)', p: mLabel(r.a[0].period) + ' – ' + mLabel(r.a.at(-1).period), s: r.m.scope + '; tỷ trọng = kim ngạch từ nước đó ÷ tổng kim ngạch nhập khẩu nhóm hàng', f: nf(r.v, 0) + ' triệu USD ÷ ' + nf(tsum, 0) + ' triệu USD', src: [r.m.source_name, r.m.source_url], d: 'calculated'});
        return `<li data-tip="${id}" tabindex="0"><span>${esc(r.m.name)}</span><u><s style="width:${(pc / mx * 100).toFixed(0)}%"></s></u><b>${nf(pc, 0)}%</b></li>`; }).join('')}</ul>`; } }
  // Cảnh minh họa + hai nhánh
  const pill = (x, y, w, t, id) => `<g class="dvc-pill"${id ? ` data-tip="${id}" tabindex="0"` : ''}><rect x="${x}" y="${y}" width="${w}" height="17" rx="8.5"/><text x="${x + w / 2}" y="${y + 12}" text-anchor="middle">${esc(t)}</text></g>`;
  const sid = k => { const s = series(k); return s && last(s) ? sTip(1, s) : null; };
  const scene = `<svg class="dvc-scene" viewBox="0 0 300 156" role="img" aria-label="Hai nhánh nguyên liệu hội tụ vào nhà máy: sữa tươi nội địa và nhập khẩu">
    <text x="0" y="9" class="dvc-lb" fill="${c}">A · SỮA TƯƠI NỘI ĐỊA</text>
    <path d="M0 62Q40 30 96 54T136 58V70H0z" fill="#e6eaf8"/><path d="M0 68Q50 46 110 64L136 66V70H0z" fill="#d4dbf3"/>
    ${ico('barn', 34, c, 6, 22)}${ico('cow', 30, c, 46, 32)}${ico('tank', 28, c, 92, 24)}
    ${pill(142, 16, 72, 'Trang trại DN')}${pill(218, 16, 68, 'Hộ liên kết')}${pill(142, 38, 72, 'Thức ăn CN', sid('corn') || sid('feed_vn'))}${pill(218, 38, 68, 'Thu mua')}
    <text x="0" y="86" class="dvc-lb" fill="${c}">B · NHẬP KHẨU</text>
    ${ico('ship', 30, c, 4, 90)}
    ${pill(42, 92, 40, 'WMP', sid('wmp'))}${pill(86, 92, 40, 'SMP', sid('smp'))}${pill(130, 92, 40, 'AMF', sid('amf'))}${pill(174, 92, 44, 'Whey', sid('whey'))}${pill(222, 92, 64, 'Khác')}
    <path d="M292 25V101M286 25h6M286 47h6M286 100h6M292 62h8" fill="none" stroke="${c}" stroke-width="1.4"/><path d="M296 58l5 4-5 4z" fill="${c}"/>
    <line x1="0" x2="300" y1="122" y2="122" stroke="#e3e7f2"/>
    ${ico('sugar', 20, c, 0, 128)}<text x="24" y="142" class="dvc-sm"${''}>Đường</text>${ico('pack', 20, c, 74, 128)}<text x="98" y="142" class="dvc-sm">Bao bì</text>${ico('flavor', 20, c, 150, 128)}<text x="174" y="142" class="dvc-sm">Hương liệu</text>
  </svg>`;
  return `${scene}${bar}<div class="dvc-kr">${kH}${kM}${kP}</div>${ctry}<div class="dvc-sps">${sp}</div><div class="dvc-chips">${leg}<div>${chips || `<span class="dvc-nap">${NA}</span>`}</div></div>`;
}

/* ---------- 02 Sản xuất & sản phẩm ---------- */
const PROD = [['liquid', 'Sữa nước', '#2938A8'], ['powder', 'Sữa bột', '#861C52'], ['yogurt', 'Sữa chua', '#59C5C8'], ['condensed', 'Sữa đặc', '#c29100'], ['butter_cheese', 'Bơ, phô mai', '#d1583f'], ['other', 'Khác', '#9aa3b5']];
function donut(vals) {
  const R = 38, Cc = 2 * Math.PI * R; let off = 0, out = '';
  vals.forEach(([v, col]) => { if (!fin(v) || v <= 0) return; const len = Math.min(v, 100 - off) / 100 * Cc; out += `<circle cx="50" cy="50" r="${R}" fill="none" stroke="${col}" stroke-width="15" stroke-dasharray="${len.toFixed(2)} ${(Cc - len).toFixed(2)}" stroke-dashoffset="${(-off / 100 * Cc).toFixed(2)}" transform="rotate(-90 50 50)"/>`; off += v; });
  return out || `<circle cx="50" cy="50" r="${R}" fill="none" stroke="#e3e7f2" stroke-width="15"/><text x="50" y="54" text-anchor="middle" class="dvc-na-t">${NA}</text>`;
}
function stage2() {
  const {C, M} = W(), c = COL.s2, seg = C.product_mix?.segments || [], pl = C.players?.players || [];
  const by = k => seg.find(s => s.key === k);
  const proc = [['tank', 'Thu mua'], ['gear', 'Chế biến'], ['pack', 'Đóng gói'], ['pallet', 'Thành phẩm']];
  const flow = `<svg class="dvc-scene" viewBox="0 0 300 76" role="img" aria-label="Quy trình Thu mua, Chế biến, Đóng gói, Thành phẩm">
    <path d="M0 64h300" stroke="#e3e7f2"/>${proc.map(([ic, t], i) => `${ico(ic, 34, c, 10 + i * 76, 6)}<text x="${27 + i * 76}" y="56" text-anchor="middle" class="dvc-sm">${t}</text>${i < 3 ? `<path d="M${50 + i * 76} 23h22m-5-4l5 4-5 4" fill="none" stroke="${c}" stroke-width="1.4"/>` : ''}`).join('')}${ico('factory', 18, COL.mute, 280, 0)}</svg>`;
  const tot = PROD.reduce((a, [k]) => a + (fin(by(k)?.value) ? by(k).value : 0), 0);
  const dn = seg.find(s => fin(s.value));
  const d = donut(PROD.map(([k, , col]) => [by(k)?.value, col]));
  const dtip = dn && tip(2, {t: 'Cơ cấu doanh thu thị trường sữa', v: nf(tot, 0) + '%', u: dn.unit, p: dn.period, s: dn.scope, src: [dn.source_name, dn.source_url], d: dn.data_type});
  const rows = PROD.map(([k, lb, col]) => {
    const s = by(k), has = s && fin(s.value), g = s?.growth;
    const id = s ? tip(2, {t: lb, v: has ? nf(s.value, 1) : NA, u: s.unit, p: s.period, s: s.scope + (s.basis ? ' · tính theo ' + (s.basis === 'value' ? 'giá trị' : 'sản lượng') : ''), src: [s.source_name, s.source_url], d: s.data_type, yoy: g}) : '';
    const who = pl.filter(p => (p.products || []).includes(k)).map(p => { const cc = p.color || brandColor(p.name, p.ticker); return `<span class="dvc-dn" title="${esc(p.name)}" style="--c:${cc}"><s></s>${esc(short(p))}</span>`; }).join('');
    const gb = fin(g) ? `<span class="dvc-g ${g >= 0 ? 'up' : 'dn'}"><u style="width:${Math.min(100, Math.abs(g) * 4)}%"></u></span><em>${sg(g, 1)}%</em>` : '';
    return `<li ${id ? `data-tip="${id}" tabindex="0"` : ''}><span class="ic">${ico(k, 22, col)}</span><span class="nm">${esc(lb)}</span><span class="vl" style="color:${col}">${has ? nf(s.value, 0) + '<i>%</i>' : NA}</span>${gb || who ? `<span class="sub">${who}${gb ? `<span class="gr">${gb}</span>` : ''}</span>` : ''}</li>`;
  }).join('');
  const dc = `<div class="dvc-mix"><svg viewBox="0 0 100 100" class="dvc-donut" ${dtip ? `data-tip="${dtip}" tabindex="0"` : ''} role="img" aria-label="Cơ cấu doanh thu theo nhóm sản phẩm">${d}<text x="50" y="47" text-anchor="middle" class="dvc-dt">Doanh thu</text><text x="50" y="59" text-anchor="middle" class="dvc-dt2">${dn ? esc(dn.period) : NA}</text></svg>
    <ul class="dvc-prod">${rows}</ul></div><div class="dvc-cap">${dn ? esc(dn.unit) + ' · ' + esc(dn.period) + ' · ' + esc(dn.source_name) : 'Cơ cấu doanh thu toàn thị trường: ' + NA}</div>`;
  // Công suất
  const cap = C.capacity?.items || [], tks = [...new Set(cap.map(i => i.ticker))];
  const capRows = tks.map(t => {
    const rows = cap.filter(i => i.ticker === t), util = rows.filter(i => i.metric === 'utilization').sort((a, b) => String(a.period).localeCompare(String(b.period))).at(-1), plant = i => /nhà máy|\(/i.test(i.entity || ''), pick = m => { const c = rows.filter(i => i.metric === m && fin(i.value)); return (util && c.find(i => i.period === util.period && !plant(i))) || c.filter(i => !plant(i)).sort((a, b) => String(a.period).localeCompare(String(b.period))).at(-1) || c.at(-1); }, g = m => m === 'design_capacity' ? (pick(m) || pick('capacity_target')) : pick(m), cell = (m, lb) => { const i = g(m); if (i && i.metric === 'capacity_target') lb = 'Mục tiêu CS'; if (!i || !fin(i.value)) return `<span><span class="dl">${lb}</span><b>${NA}</b></span>`; const id = tip(2, {t: t + ' · ' + lb, v: nf(i.value, 1), u: i.unit, p: i.period, s: i.scope, src: [i.source_name, i.source_url], d: i.data_type}); return `<span data-tip="${id}" tabindex="0"><span class="dl">${lb}</span><b>${fin(i.value_low) && fin(i.value_high) ? nf(i.value_low, 0) + '–' + nf(i.value_high, 0) : nice(i.value)}<i>${esc(i.unit)} · ${esc(i.period)}</i></b></span>`; };
    return `<div class="dvc-cp" style="--c:${brandColor(t)}"><em>${esc(t)}</em>${cell('design_capacity', 'Công suất')}${cell('actual_output', 'Sản lượng')}${cell('utilization', 'Sử dụng')}</div>`;
  }).join('') || `<div class="dvc-cp"><em>—</em><span><span class="dl">Công suất</span><b>${NA}</b></span><span><span class="dl">Sản lượng</span><b>${NA}</b></span><span><span class="dl">Sử dụng</span><b>${NA}</b></span></div>`;
  // Sản lượng 12T toàn ngành (NSO)
  const o12 = (k, lb, unit) => {
    const s = series(k); if (!s || s.pts.length < 12) return kpi(2, lb, NA, unit, null);
    const a = s.pts.slice(-12), sum = a.reduce((x, p) => x + p[1], 0), b = s.pts.slice(-24, -12), pv = b.length === 12 ? b.reduce((x, p) => x + p[1], 0) : null, g = pv ? (sum / pv - 1) * 100 : null;
    return kpi(2, lb + ' · 12T', nice(sum), `${unit} · ${mLabel(a[0][0])}–${mLabel(a.at(-1)[0])}${fin(g) ? ' · ' + sg(g, 1) + '% YoY' : ''}`, {t: lb + ' 12 tháng', v: nice(sum), u: unit, p: mLabel(a[0][0]) + ' – ' + mLabel(a.at(-1)[0]), s: 'toàn ngành (NSO), cộng 12 tháng gần nhất; không phải sản lượng của một doanh nghiệp', f: 'tổng 12 tháng', src: s.src, d: 'calculated', yoy: g}, c);
  };
  return `${flow}${dc}<div class="dvc-sh">Công suất doanh nghiệp</div>${capRows}<div class="dvc-sh">Sản lượng sản xuất toàn ngành</div><div class="dvc-kr dvc-kr2">${o12('milk_output', 'Sữa tươi', 'triệu lít')}${o12('milkpowder_output', 'Sữa bột', 'nghìn tấn')}</div>`;
}

/* ---------- 03 Phân phối & tiêu dùng ---------- */
const CH = [['gt', 'Truyền thống', '#4A6FA5'], ['mt', 'Hiện đại', '#2938A8'], ['specialty', 'Chuyên biệt', '#59C5C8'], ['ecom', 'TMĐT', '#861C52'], ['b2b', 'B2B', '#c29100'], ['export', 'Xuất khẩu', '#27af95']];
function channelSvg() {
  const {C} = W(), chs = C.channels?.channels || [], pl = C.players?.players || [], by = k => chs.find(x => x.key === k);
  const have = CH.every(([k]) => fin(by(k)?.share)), tot = have ? CH.reduce((a, [k]) => a + by(k).share, 0) : 0;
  const top = 34, H = 150, gap = 6, avail = H - gap * 5, hs = CH.map(([k]) => have && tot > 0 ? Math.max(7, by(k).share / tot * avail) : avail / 6);
  const sum = hs.reduce((a, b) => a + b, 0), sc = avail / sum; let y = top, sy = top, out = '';
  const links = CH.map(([k, lb, col], i) => {
    const h = hs[i] * sc, y1 = sy + h / 2, y2 = y + h / 2; sy += h; y += h + gap;
    const ch = by(k), who = pl.filter(p => (p.channels || []).includes(k));
    const id = tip(3, {t: lb, v: fin(ch?.share) ? nf(ch.share, 1) : NA, u: ch?.unit || '', p: ch?.period || '', s: (ch?.scope || C.channels?.share_scope || '') + (who.length ? ' · doanh nghiệp: ' + who.map(p => p.ticker || p.name).join(', ') : ''), src: ch ? [ch.source_name, ch.source_url] : null, d: ch?.data_type || 'actual'});
    out += `<g class="dvc-ch" data-tip="${id}" tabindex="0"><path d="M26 ${y1.toFixed(1)}C120 ${y1.toFixed(1)} 120 ${y2.toFixed(1)} 196 ${y2.toFixed(1)}" fill="none" stroke="${col}" stroke-opacity=".38" stroke-width="${h.toFixed(1)}"/>
      <rect x="196" y="${(y2 - h / 2).toFixed(1)}" width="6" height="${h.toFixed(1)}" fill="${col}"/><text x="208" y="${(y2 + (h >= 12 ? -1 : 3.5)).toFixed(1)}" class="dvc-sm">${lb}${fin(ch?.share) ? ' · <tspan font-weight="700">' + nf(ch.share, 0) + '%</tspan>' : ''}</text>
       ${h >= 12 ? who.slice(0, 8).map((p, j) => `<circle cx="${211 + j * 8}" cy="${(y2 + 7).toFixed(1)}" r="2.8" fill="${p.color || brandColor(p.name, p.ticker)}"/>`).join('') : ''}</g>`;
    return '';
  }).join('');
  return `<svg class="dvc-scene" viewBox="0 0 300 ${top + H + 2}" role="img" aria-label="Kênh phân phối từ thành phẩm tới khách hàng">
    ${ico('truck', 26, COL.s3, 0, 0)}<text x="30" y="17" class="dvc-lb" fill="${COL.s3}">THÀNH PHẨM</text>${ico('store', 26, COL.s3, 272, 0)}
    <rect x="20" y="${top}" width="6" height="${H}" rx="2" fill="${COL.s3}"/>${out}</svg>${have ? '' : '<div class="dvc-cap">Độ rộng đường bằng nhau: chưa có số chia sẻ đủ cho cả 6 kênh</div>'}`;
}
function pack(items, Wd, Ht) {
  const cs = items.map(it => ({...it, r: Math.sqrt(Math.max(it.v, .01))})).sort((a, b) => b.r - a.r), pl = [];
  cs.forEach((c, i) => {
    if (!i) { c.x = 0; c.y = 0; pl.push(c); return; }
    let done = false;
    for (let rho = c.r + pl[0].r; !done && rho < 400; rho += 1.5) for (let a = 0; a < 360; a += 9) {
      const x = rho * Math.cos(a * Math.PI / 180) * 1.25, y = rho * Math.sin(a * Math.PI / 180);
      if (pl.every(p => Math.hypot(p.x - x, p.y - y) >= p.r + c.r + 1.2)) { c.x = x; c.y = y; pl.push(c); done = true; break; }
    }
  });
  const x0 = Math.min(...pl.map(p => p.x - p.r)), x1 = Math.max(...pl.map(p => p.x + p.r)), y0 = Math.min(...pl.map(p => p.y - p.r)), y1 = Math.max(...pl.map(p => p.y + p.r));
  const k = Math.min((Wd - 8) / (x1 - x0), (Ht - 8) / (y1 - y0));
  return pl.map(p => ({...p, x: (p.x - (x0 + x1) / 2) * k + Wd / 2, y: (p.y - (y0 + y1) / 2) * k + Ht / 2, r: p.r * k}));
}
const SEGN = {all: 'Toàn ngành', liquid: 'Sữa nước', powder: 'Sữa bột', yogurt: 'Sữa chua'};
let shareKey = null;
function bubbles(host) {
  if (!host) return;
  const segs = (W().C.market_share?.segments || []).filter(s => (s.brands || []).some(b => fin(b.value)));
  if (!segs.length) { host.innerHTML = `<svg class="dvc-scene" viewBox="0 0 300 120"><circle cx="150" cy="60" r="50" fill="none" stroke="#e3e7f2" stroke-width="3" stroke-dasharray="4 4"/><text x="150" y="64" text-anchor="middle" class="dvc-na-t">${NA}</text></svg><div class="dvc-cap">Thị phần thương hiệu: ${NA}</div>`; return; }
  if (!segs.some(s => s.key === shareKey)) shareKey = segs[0].key;
  const s = segs.find(x => x.key === shareKey), bs = s.brands.filter(b => fin(b.value) && b.value > 0);
  const circ = pack(bs.map(b => ({b, v: b.value})), 300, 168);
  const tabs = segs.length > 1 ? `<div class="dvc-tabs">${segs.map(x => `<button type="button" data-k="${esc(x.key)}" class="${x.key === shareKey ? 'on' : ''}">${esc(x.label || SEGN[x.key] || x.key)}</button>`).join('')}</div>` : '';
  const svg = circ.map(c => {
    const b = c.b, other = b.calc || /^khác$/i.test(b.brand), col = other ? '#d9deea' : brandColor(b.brand, b.ticker);
    const id = tip(3, {t: b.brand + (b.ticker ? ' (' + b.ticker + ')' : ''), v: nf(b.value, 1), u: '% thị phần ' + (s.basis === 'value' ? 'giá trị' : 'sản lượng'), p: s.period, s: s.scope + ' · phân khúc: ' + (s.label || SEGN[s.key] || s.key), src: [s.source_name, s.source_url], d: b.calc ? 'calculated' : s.data_type, f: b.calc ? '100% − tổng các thương hiệu nêu' : ''});
    const name = b.ticker || String(b.brand).split(' ')[0], big = c.r >= 15, mid = c.r >= 10;
    return `<g class="dvc-bb" data-tip="${id}" tabindex="0"><circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${c.r.toFixed(1)}" fill="${col}" fill-opacity="${other ? 1 : .92}"/>
      ${mid ? `<text x="${c.x.toFixed(1)}" y="${(c.y + (big ? -1 : 3.5)).toFixed(1)}" text-anchor="middle" class="dvc-bt" fill="${other ? COL.dark : '#fff'}">${big ? esc(String(name).slice(0, 9)) : nf(b.value, 0) + '%'}</text>${big ? `<text x="${c.x.toFixed(1)}" y="${(c.y + 11).toFixed(1)}" text-anchor="middle" class="dvc-bt2" fill="${other ? COL.dark : '#fff'}">${nf(b.value, 1)}%</text>` : ''}` : ''}</g>`;
  }).join('');
  host.innerHTML = `${tabs}<svg class="dvc-scene dvc-bub" viewBox="0 0 300 168" role="img" aria-label="Thị phần thương hiệu, diện tích bong bóng tỷ lệ thị phần">${svg}</svg>
    <div class="dvc-cap">Thị phần theo ${s.basis === 'value' ? 'giá trị' : 'sản lượng'} · ${esc(s.period)} · ${esc(s.source_name)}</div>`;
  host.querySelector('.dvc-tabs')?.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { shareKey = b.dataset.k; bubbles(host); refreshSrc(host.closest('.dvc')); } });
}
function stage3() {
  const {M} = W(), c = COL.s3;
  const cons = series('fresh_vnm'), gr = series('dairy_value_growth'), bi = series('births'), p65 = series('pop65'), ex = series('dairy_export');
  const geo = M.vnm_geo?.series?.find(s => s.key === 'overseas');
  const exS = ex || (geo && {title: 'Doanh thu nước ngoài Vinamilk', unit: geo.unit, scope: 'doanh thu thuần hợp nhất của VNM tại khách hàng ngoài Việt Nam, không phải xuất khẩu toàn ngành', src: [geo.source_name, geo.observations.at(-1)?.source_url || geo.source_url], type: 'actual', pts: geo.observations.filter(o => fin(o.value)).map(o => [String(o.period), o.value])});
  const grp = [['infant', 'Trẻ sơ sinh', bi && `${nice(last(bi)[1])}<i>nghìn trẻ sinh · ${last(bi)[0]}</i>`, bi && sTip(3, bi)], ['child', 'Trẻ em'], ['adult', 'Người trưởng thành'], ['senior', 'Người cao tuổi', p65 && `${nice(last(p65)[1])}<i>% dân số ≥65 · ${last(p65)[0]}</i>`, p65 && sTip(3, p65)]];
  const cust = `<div class="dvc-cust">${grp.map(([ic, lb, v, id]) => `<div ${id ? `data-tip="${id}" tabindex="0"` : ''}>${ico(ic, 34, c)}<span>${lb}</span>${v ? `<b>${v}</b>` : ''}</div>`).join('')}</div>`;
  const sp = [spark(3, cons, 'Tiêu thụ sữa tươi/người', COL.s3, {unitShort: 'kg/năm'}), spark(3, gr, 'Tăng trưởng thị trường', COL.s4, {unitShort: '%'}), spark(3, bi, 'Số trẻ sinh', COL.s2, {unitShort: 'nghìn'}), spark(3, p65, 'Dân số ≥65', COL.gold, {unitShort: '%'}), spark(3, exS, exS?.title || 'Xuất khẩu sữa', COL.green)].join('');
  return `${channelSvg()}<div class="dvc-sh">Thị phần thương hiệu</div><div id="dvc-bub"></div><div class="dvc-sh">Nhóm khách hàng</div>${cust}<div class="dvc-sps">${sp}</div>`;
}

/* ---------- 04 Động lực lợi nhuận ---------- */
const TICKERS = ['VNM', 'MCM', 'IDP', 'HNM'];
let tk = 'VNM';
function fn() {
  const {F} = W(), ps = F.periods || [], d = F.data?.[tk]; if (!d || !ps.length) return null;
  const g = (k, i) => { const v = d[k]?.[i]; return fin(v) ? v : null; }, n = ps.length;
  const rec = i => { const rev = g('revenue', i), gross = g('gross', i), sell = g('selling', i), adm = g('admin', i); return {rev, gross, sell, adm, core: [gross, sell, adm].every(fin) ? gross - sell - adm : null}; };
  const ttm = (i, f) => { let s = 0; for (let j = i - 3; j <= i; j++) { if (j < 0) return null; const v = f(j); if (!fin(v)) return null; s += v; } return s; };
  const ic = i => { if (i < 0) return null; const e = g('equity', i), sd = g('st_debt', i), ld = g('lt_debt', i) ?? 0, ca = g('cash', i), si = g('st_invest', i) ?? 0; return [e, sd, ca].every(fin) ? e + sd + ld - ca - si : null; };
  const out = {ps, gm: [], sell: [], core: [], roic: [], fcf: []};
  for (let i = 0; i < n; i++) {
    const r = rec(i); out.gm[i] = fin(r.rev) && fin(r.gross) && r.rev > 0 ? r.gross / r.rev * 100 : null; out.sell[i] = fin(r.rev) && fin(r.sell) && r.rev > 0 ? r.sell / r.rev * 100 : null; out.core[i] = fin(r.rev) && fin(r.core) && r.rev > 0 ? r.core / r.rev * 100 : null;
    const eb = ttm(i, j => rec(j).core), tx = ttm(i, j => g('tax', j)), pb = ttm(i, j => g('pbt', j)), a = ic(i), b = ic(i - 4);
    out.roic[i] = fin(eb) && fin(tx) && fin(pb) && pb > 0 && fin(a) ? (() => { const t = Math.min(.4, Math.max(0, tx / pb)), avg = fin(b) ? (a + b) / 2 : a; return avg > 0 ? eb * (1 - t) / avg * 100 : null; })() : null;
    out.fcf[i] = ttm(i, j => { const cf = g('cfo', j), cx = g('capex', j); return fin(cf) && fin(cx) ? cf - Math.abs(cx) : null; });
  }
  const L = n - 1, q = (k, i = L) => g(k, i);
  const r = rec(L), pbt = q('pbt'), tax = q('tax'), npat = q('npat'), t = fin(pbt) && pbt > 0 && fin(tax) ? Math.min(.4, Math.max(0, tax / pbt)) : null;
  const nopat = fin(r.core) && fin(t) ? r.core * (1 - t) : null, wc = ['chg_receivables', 'chg_inventory', 'chg_payables'].map(k => q(k)), dwc = wc.every(fin) ? -(wc[0] + wc[1] + wc[2]) : null;
  const da = q('da'), cx = q('capex'), fcff = [nopat, da, cx, dwc].every(fin) ? nopat + da - Math.abs(cx) - dwc : null;
  const prev = k => rec(L - 4)[k] ?? null, yy = (a, b) => fin(a) && fin(b) && b > 0 ? (a / b - 1) * 100 : null;
  const cogs = q('cogs');
  out.nodes = {rev: [r.rev, yy(r.rev, prev('rev'))], cogs: [fin(cogs) ? Math.abs(cogs) : null, null], gross: [r.gross, yy(r.gross, prev('gross'))], sell: [r.sell, yy(r.sell, prev('sell'))], adm: [r.adm, yy(r.adm, prev('adm'))], core: [r.core, yy(r.core, prev('core'))],
    fin: [fin(pbt) && fin(r.core) ? pbt - r.core : null, null], tax: [tax, null], npat: [npat, yy(npat, g('npat', L - 4))], nopat: [nopat, null], da: [da, null], capex: [fin(cx) ? Math.abs(cx) : null, null], wc: [dwc, null], fcff: [fcff, null]};
  out.t = t; out.L = L; return out;
}
const NODE = (() => {
  const YS = 1.3, A = (x, y, w, h = 28) => ({x, y: Math.round(y * YS), w, h});
  return {
    mix: {...A(10, 6, 66), l: 'Product mix', k: 'rev', link: null, tr: 'Cơ cấu sản phẩm'}, asp: {...A(10, 46, 66), l: 'ASP', k: 'rev', tr: 'Giá bán bình quân'}, vol: {...A(84, 46, 66), l: 'Volume', k: 'rev', link: '#rf-q-output', tr: 'Sản lượng'},
    rev: {...A(38, 106, 84, 30), l: 'Doanh thu', k: 'rev', fin: 'rev', link: '#rf-q-rev'},
    c1: {...A(170, 6, 74, 26), l: 'Sữa bột nhập', k: 'cost', link: '#rf-q-input', ser: 'wmp'}, c2: {...A(250, 6, 74, 26), l: 'Sữa tươi NL', k: 'cost', link: '#rf-q-input'},
    c3: {...A(170, 38, 74, 26), l: 'USD/VND', k: 'cost', ser: 'usdvnd'}, c4: {...A(250, 38, 74, 26), l: 'Thức ăn CN', k: 'cost', link: '#rf-q-input', ser: 'soymeal'},
    c5: {...A(170, 70, 74, 26), l: 'Bao bì, phụ liệu', k: 'cost', ser: 'sugar'}, c6: {...A(250, 70, 74, 26), l: 'Công suất SD', k: 'cost', link: '#rf-q-output'},
    cogs: {...A(206, 106, 84, 30), l: 'Giá vốn', k: 'cost', fin: 'cogs', link: '#rf-q-lag'},
    gross: {...A(112, 160, 106, 30), l: 'LN gộp', k: 'prof', fin: 'gross', link: '#rf-q-gm'},
    sell: {...A(10, 160, 84), l: 'CP bán hàng', k: 'cost', fin: 'sell', link: '#rf-q-compare'}, adm: {...A(236, 160, 84), l: 'CP quản lý', k: 'cost', fin: 'adm', link: '#rf-q-compare'},
    core: {...A(112, 212, 106, 30), l: 'LN HĐ cốt lõi', k: 'prof', fin: 'core', link: '#rf-q-gm'},
    fin: {...A(10, 264, 70), l: 'TC + khác', k: 'prof', fin: 'fin'}, tax: {...A(250, 264, 70), l: 'Thuế', k: 'cost', fin: 'tax'}, npat: {...A(112, 264, 106, 30), l: 'LNST', k: 'prof', fin: 'npat', link: '#rf-q-rev'},
    nopat: {...A(10, 322, 74, 30), l: 'LN HĐ sau thuế', k: 'cash', fin: 'nopat'}, da: {...A(90, 322, 70, 30), l: '+ Khấu hao', k: 'cash', fin: 'da'}, capex: {...A(166, 322, 70, 30), l: '− CAPEX', k: 'cash', fin: 'capex'}, wc: {...A(242, 322, 78, 30), l: '− ΔVLĐ', k: 'cash', fin: 'wc'},
    fcff: {...A(112, 376, 106, 30), l: 'FCFF', k: 'cash', fin: 'fcff'},
  };
})();
const KC = {rev: ['#e8eefa', COL.s3], cost: ['#f7e8ef', COL.s2], prof: ['#e1f4f4', COL.s4], cash: ['#e8eafa', COL.s1]};
const LINKS = [['mix', 'asp', 'rev'], ['asp', 'rev', 'rev'], ['vol', 'rev', 'rev'], ['rev', 'gross', 'rev', '+'], ['cogs', 'gross', 'cost', '−'], ['gross', 'core', 'prof'], ['sell', 'core', 'cost', '−'], ['adm', 'core', 'cost', '−'], ['core', 'npat', 'prof'], ['fin', 'npat', 'prof', '+'], ['tax', 'npat', 'cost', '−'],
  ['nopat', 'fcff', 'cash'], ['da', 'fcff', 'cash', '+'], ['capex', 'fcff', 'cash', '−'], ['wc', 'fcff', 'cash', '−']];
const NTIP = {
  mix: ['Product mix → ASP', 'Cơ cấu doanh thu theo nhóm sản phẩm là một yếu tố của giá bán bình quân; số cơ cấu ở phân khu 02', null], asp: ['ASP (giá bán bình quân)', 'Doanh thu ÷ sản lượng bán; không có số công bố riêng', null], vol: ['Volume (sản lượng)', 'Sản lượng sữa tươi sản xuất toàn ngành (NSO) là chuỗi đo sản lượng gần nhất', 'milk_output'],
  rev: ['Doanh thu = Volume × ASP', 'Doanh thu thuần, BCTC hợp nhất quý', null], cogs: ['Giá vốn hàng bán', 'Giá vốn hàng bán, BCTC hợp nhất; sáu đầu vào nối vào node này là các khoản mục chi phí/đầu vào theo dõi', null],
  gross: ['LN gộp = Doanh thu − Giá vốn', 'Biên gộp = LN gộp ÷ doanh thu', null], sell: ['Chi phí bán hàng', 'Chi phí bán hàng, BCTC hợp nhất', null], adm: ['Chi phí quản lý', 'Chi phí quản lý doanh nghiệp, BCTC hợp nhất', null],
  core: ['LN hoạt động cốt lõi', 'LN gộp − chi phí bán hàng − chi phí quản lý', null], fin: ['Tài chính + khác', 'LN trước thuế − LN hoạt động cốt lõi (thu nhập tài chính, chi phí tài chính, lãi liên kết, thu nhập khác)', null], tax: ['Thuế TNDN', 'Chi phí thuế thu nhập doanh nghiệp, BCTC hợp nhất', null],
  npat: ['LNST', 'Lợi nhuận sau thuế (gồm lợi ích cổ đông không kiểm soát), BCTC hợp nhất', null], nopat: ['LN hoạt động sau thuế', 'LN hoạt động cốt lõi × (1 − thuế suất hiệu dụng); thuế suất = thuế ÷ LN trước thuế của quý, giới hạn 0–40%', null],
  da: ['Khấu hao', 'Khấu hao và phân bổ trong báo cáo lưu chuyển tiền tệ', null], capex: ['CAPEX', 'Tiền chi mua sắm tài sản cố định (giá trị tuyệt đối)', null], wc: ['ΔVLĐ (tăng vốn lưu động)', 'Tăng vốn lưu động = −(thay đổi phải thu + hàng tồn kho + phải trả theo lưu chuyển tiền tệ); dương là tiền bị giữ lại', null],
  fcff: ['FCFF (quý) = LN HĐ sau thuế + Khấu hao − CAPEX − ΔVLĐ', 'Dòng tiền tự do doanh nghiệp, tính từ số BCTC', null],
  c1: ['Giá sữa bột nhập', 'Giá sữa bột nguyên kem (WMP) nhập khẩu', 'wmp'], c2: ['Sữa tươi nguyên liệu', 'Chưa có chuỗi giá sữa tươi nguyên liệu trong dữ liệu trang', null], c3: ['USD/VND', 'Tỷ giá trung tâm bình quân tháng', 'usdvnd'],
  c4: ['Thức ăn chăn nuôi (khô đậu nành)', 'Giá khô đậu nành, thành phần thức ăn chăn nuôi', 'soymeal'], c5: ['Bao bì, phụ liệu (đường thô)', 'Đường thô là phụ liệu có chuỗi giá công khai; bao bì chưa có chuỗi', 'sugar'], c6: ['Công suất sử dụng', 'Tỷ lệ sử dụng công suất nhà máy', null],
};
function stage4() {
  const {F, C} = W(), f = fn(), c = COL.s4, qlab = f ? 'Q' + f.ps[f.L].slice(-1) + '/' + f.ps[f.L].slice(0, 4) : '';
  const FSRC = [F.source || 'BCTC hợp nhất theo quý', F.url || 'https://api-finfo.vndirect.com.vn/v4/financial_statements'];
  const col = k => KC[k], anchor = (n, side) => side === 'b' ? [n.x + n.w / 2, n.y + n.h] : side === 't' ? [n.x + n.w / 2, n.y] : side === 'l' ? [n.x, n.y + n.h / 2] : [n.x + n.w, n.y + n.h / 2];
  let ls = '', ops = '';
  const mk = (a, b, k, op, bus) => { const A = NODE[a], B = NODE[b], [x1, y1] = anchor(A, 'b'), [x2, y2] = anchor(B, 't'), ym = (y1 + y2) / 2, cc = col(k)[1]; ls += `<path d="M${x1} ${y1}C${x1} ${ym} ${x2} ${ym} ${x2} ${y2}" fill="none" stroke="${cc}" stroke-width="1.5" marker-end="url(#dvc-ar-${k})"/>`; if (op) ops += `<g><circle cx="${(x1 + x2) / 2}" cy="${ym}" r="6.5" fill="#fff" stroke="${cc}"/><text x="${(x1 + x2) / 2}" y="${ym + 3.600}" text-anchor="middle" fill="${cc}" class="dvc-op">${op}</text></g>`; };
  LINKS.forEach(([a, b, k, op]) => {
    // sell/adm/fin/tax đi ngang vào node cùng hàng
    if (['sell', 'adm'].includes(a) || ['fin', 'tax'].includes(a)) { const A = NODE[a], B = NODE[b], right = A.x < B.x, [x1, y1] = anchor(A, right ? 'r' : 'l'), tgt = ['sell', 'adm'].includes(a) ? 't' : (right ? 'l' : 'r');
      if (['fin', 'tax'].includes(a)) { const [x2, y2] = anchor(B, tgt); ls += `<path d="M${x1} ${y1}H${x2}" stroke="${col(k)[1]}" stroke-width="1.5" fill="none" marker-end="url(#dvc-ar-${k})"/>`; if (op) ops += `<g><circle cx="${(x1 + x2) / 2}" cy="${y1}" r="6.5" fill="#fff" stroke="${col(k)[1]}"/><text x="${(x1 + x2) / 2}" y="${y1 + 3.6}" text-anchor="middle" fill="${col(k)[1]}" class="dvc-op">${op}</text></g>`; return; }
      const [x2, y2] = anchor(B, 't'), xe = right ? x2 - 22 : x2 + 22; ls += `<path d="M${A.x + A.w / 2} ${A.y + A.h}C${A.x + A.w / 2} ${y2 - 8} ${xe} ${y2 - 12} ${xe} ${y2}" fill="none" stroke="${col(k)[1]}" stroke-width="1.5" marker-end="url(#dvc-ar-${k})"/>`; if (op) ops += `<g><circle cx="${(A.x + A.w / 2 + xe) / 2}" cy="${(A.y + A.h + y2) / 2}" r="6.5" fill="#fff" stroke="${col(k)[1]}"/><text x="${(A.x + A.w / 2 + xe) / 2}" y="${(A.y + A.h + y2) / 2 + 3.6}" text-anchor="middle" fill="${col(k)[1]}" class="dvc-op">${op}</text></g>`; return; }
    mk(a, b, k, op);
  });
  // bus giá vốn: sáu driver chi phí
  const cg = NODE.cogs, cy = cg.y + cg.h / 2;
  ['c1', 'c3', 'c5'].forEach(k => { const n = NODE[k]; ls += `<path d="M${n.x} ${n.y + n.h / 2}H162V${cy}H${cg.x}" fill="none" stroke="${COL.s2}" stroke-width="1.3" marker-end="url(#dvc-ar-cost)"/>`; });
  ['c2', 'c4', 'c6'].forEach(k => { const n = NODE[k]; ls += `<path d="M${n.x + n.w} ${n.y + n.h / 2}H330V${cy}H${cg.x + cg.w}" fill="none" stroke="${COL.s2}" stroke-width="1.3" marker-end="url(#dvc-ar-cost)"/>`; });
  const core = NODE.core; ls += `<path d="M${core.x} ${core.y + 15}H5V${NODE.nopat.y + 15}H${NODE.nopat.x}" fill="none" stroke="${COL.s4}" stroke-width="1.3" stroke-dasharray="3 3" marker-end="url(#dvc-ar-prof)"/>`;
  // node
  const nodes = Object.entries(NODE).map(([id, n]) => {
    const [fill, st] = col(n.k), nt = NTIP[id], sK = nt?.[2] || n.ser, ser = sK && series(sK);
    let val = null, sub = '', unit = '', tid;
    if (n.fin && f) { const [v, y] = f.nodes[n.fin] || []; val = v; sub = fin(v) ? nf(v, 0) : NA; unit = 'tỷ đồng'; tid = tip(4, {t: nt[0] + ' · ' + tk, v: nf(v, 0), u: 'tỷ đồng', p: qlab, s: nt[1] + ' · ' + tk + ' hợp nhất', src: FSRC, d: ['cogs', 'rev', 'gross', 'sell', 'adm', 'tax', 'npat', 'da'].includes(n.fin) ? 'actual' : 'calculated', yoy: y}); }
    else if (ser && last(ser)) { const y = yoy(ser); sub = fin(y) ? sg(y, 1) + '%' : nice(last(ser)[1]); tid = sTip(4, ser, {yoy: y, s: nt[1] + ' · ' + ser.scope}); }
    else if (id === 'c6') { const u = (C.capacity?.items || []).filter(i => i.metric === 'utilization' && i.ticker === tk).at(-1); if (u && fin(u.value)) { sub = nf(u.value, 0) + '%'; tid = tip(4, {t: nt[0] + ' · ' + tk, v: nf(u.value, 1), u: u.unit, p: u.period, s: u.scope, src: [u.source_name, u.source_url], d: u.data_type}); } }
    if (!tid && nt) tid = tip(4, {t: nt[0], v: NA, u: '', s: nt[1], d: 'calculated'});
    const lbl = n.h < 28 ? `<text x="${n.x + n.w / 2}" y="${n.y + (sub ? 11 : 16)}" text-anchor="middle" class="dvc-nl">${esc(n.l)}</text>${sub ? `<text x="${n.x + n.w / 2}" y="${n.y + 21.5}" text-anchor="middle" class="dvc-nv">${esc(sub)}</text>` : ''}`
      : `<text x="${n.x + n.w / 2}" y="${n.y + (sub ? 12 : 18)}" text-anchor="middle" class="dvc-nl">${esc(n.l)}</text>${sub ? `<text x="${n.x + n.w / 2}" y="${n.y + 24}" text-anchor="middle" class="dvc-nv">${esc(sub)}</text>` : ''}`;
    const body = `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="5" fill="${fill}" stroke="${st}" stroke-width="${n.fin ? 1.4 : 1}"/>${lbl}`;
    return n.link ? `<a href="${n.link}" class="dvc-n" data-tip="${tid}" aria-label="${esc(n.l)}">${body}</a>` : `<g class="dvc-n" data-tip="${tid}" tabindex="0">${body}</g>`;
  }).join('');
  const defs = Object.entries(KC).map(([k, v]) => `<marker id="dvc-ar-${k}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0l8 4-8 4z" fill="${v[1]}"/></marker>`).join('');
  const tree = `<svg class="dvc-tree" viewBox="0 0 336 ${Math.max(...Object.values(NODE).map(n => n.y + n.h)) + 8}" role="img" aria-label="Cây động lực lợi nhuận: doanh thu, giá vốn, lợi nhuận, dòng tiền tự do"><defs>${defs}</defs>${ls}${nodes}${ops}</svg>`;
  return `<div class="dvc-sel" role="group" aria-label="Chọn doanh nghiệp">${TICKERS.map(t => `<button type="button" data-t="${t}" class="${t === tk ? 'on' : ''}" style="--c:${brandColor(t)}">${t}</button>`).join('')}</div>${tree}<div class="dvc-mcs">${microcharts(f, FSRC)}</div>`;
}
function microcharts(f, FSRC) {
  if (!f) return `<div class="dvc-nap">${NA}</div>`;
  const ps = f.ps, i0 = Math.max(0, ps.length - 8), qL = i => 'Q' + ps[i].slice(-1) + '/' + ps[i].slice(2, 4);
  const items = [
    ['Biên gộp', f.gm, '%', 'LN gộp ÷ doanh thu thuần', 'line', 'actual'], ['CPBH / doanh thu', f.sell, '%', 'Chi phí bán hàng ÷ doanh thu thuần', 'line', 'actual'],
    ['Biên LN HĐ cốt lõi', f.core, '%', '(LN gộp − CPBH − CPQL) ÷ doanh thu thuần', 'line', 'calculated'],
    ['ROIC (TTM)', f.roic, '%', 'LN HĐ cốt lõi TTM × (1 − thuế suất hiệu dụng TTM) ÷ vốn đầu tư bình quân đầu–cuối kỳ; vốn đầu tư = vốn chủ + nợ vay − tiền − đầu tư ngắn hạn; thiếu khoản nào tính 0 với nợ dài hạn và đầu tư ngắn hạn', 'line', 'calculated'],
    ['FCF (TTM)', f.fcf, 'tỷ đồng', 'FCF đơn giản = dòng tiền kinh doanh − CAPEX, cộng 4 quý; chưa điều chỉnh lãi vay nên không phải FCFF đầy đủ', 'bar', 'calculated']];
  return items.map(([lb, arr, unit, formula, kind, dtp]) => {
    const pts = []; for (let i = i0; i < ps.length; i++) pts.push([i, arr[i]]);
    const ok = pts.filter(p => fin(p[1])); if (!ok.length) return `<div class="dvc-mc"><span class="dl">${lb}</span><b>${NA}</b></div>`;
    const v = ok.map(p => p[1]), lo = Math.min(0, ...v), hi = Math.max(0, ...v), r = hi - lo || 1, X = i => 4 + (i - i0) * 92 / 7, Y = x => 4 + (1 - (x - lo) / r) * 28;
    const g = kind === 'bar' ? ok.map(p => `<rect x="${(X(p[0]) - 4).toFixed(1)}" y="${Math.min(Y(p[1]), Y(0)).toFixed(1)}" width="8" height="${Math.max(1, Math.abs(Y(p[1]) - Y(0))).toFixed(1)}" fill="${p[1] >= 0 ? COL.s4 : COL.red}"/>`).join('') + `<line x1="0" x2="100" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="#cfd5e1" stroke-width=".6"/>`
      : `<polyline points="${ok.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="${COL.s4}" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` + ok.map(p => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="1.6" fill="${COL.s4}"/>`).join('');
    const l = ok.at(-1), id = tip(4, {t: lb + ' · ' + tk, v: nice(l[1]), u: unit, p: qL(l[0]) + ' (8 quý: ' + qL(i0) + ' – ' + qL(ps.length - 1) + ')', s: formula, src: FSRC, d: dtp});
    return `<div class="dvc-mc" tabindex="0" data-tip="${id}"><span class="dl">${lb}</span><b>${nice(l[1])}<i>${unit === '%' ? '%' : unit}</i></b><svg viewBox="0 0 100 36" preserveAspectRatio="none">${g}</svg></div>`;
  }).join('');
}

/* ---------- Khung chung, tooltip, nguồn ---------- */
const HEAD = [[1, 'NGUYÊN LIỆU', COL.s1], [2, 'SẢN XUẤT & SẢN PHẨM', COL.s2], [3, 'PHÂN PHỐI & TIÊU DÙNG', COL.s3], [4, 'ĐỘNG LỰC LỢI NHUẬN', COL.s4]];
function mount(root) {
  Object.values(STAGE_SRC).forEach(m => m.clear());
  const body = [stage1, stage2, stage3, stage4].map(f => { try { return f(); } catch (e) { console.error('dairy-chain', e); return `<div class="dvc-nap">${NA}</div>`; } });
  root.innerHTML = `<div class="dvc-flow">${HEAD.map(([n, t, c], i) => `<section class="dvc-st dvc-s${n}" style="--sc:${c}"><div class="dvc-h"><b>${String(n).padStart(2, '0')}</b><span>${t}</span></div><div class="dvc-b" id="dvc-b${n}">${body[i]}</div></section>`).join('')}</div>
    <div class="dvc-tip" role="tooltip" hidden></div>`;
  root.dataset.ok = '1';
  const card = root.closest('.card');
  if (card) { card.querySelectorAll(':scope>.pw-src').forEach(n => n.remove()); const sd = document.createElement('div'); sd.className = 'dvc-src'; card.append(sd); }
  bubbles(root.querySelector('#dvc-bub')); refreshSrc(root);
  const rebuild4 = () => { Object.values(STAGE_SRC)[3].clear(); root.querySelector('#dvc-b4').innerHTML = stage4(); refreshSrc(root); };
  root.querySelector('#dvc-b4').addEventListener('click', e => { const b = e.target.closest('.dvc-sel button'); if (b) { tk = b.dataset.t; rebuild4(); } });
  wireTip(root);
}
function refreshSrc(root) {
  const s = (root.closest('.card') || root).querySelector('.dvc-src'); if (!s) return;
  const t = document.createElement('div'); t.innerHTML = [1, 2, 3, 4].map(n => { const m = STAGE_SRC[n]; return m.size ? `<span><em style="background:${HEAD[n - 1][2]}">${String(n).padStart(2, '0')}</em>${dedupe(m).map(([u, nm]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(String(nm).split(/[;(]/)[0].trim() || u)}</a>`).join('; ')}</span>` : ''; }).join('');
  s.innerHTML = '<b>Nguồn:</b>' + t.innerHTML;
}
function wireTip(root) {
  const box = root.querySelector('.dvc-tip'); let hideT = 0, pinned = null;
  const fill = o => {
    const row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
    const src = o.srcs && !o.src ? o.srcs : (o.src ? [o.src] : []);
    const links = src.filter(s => s[0]).map(([n, u]) => u && /^https:\/\//.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>` : esc(n)).join('; ');
    box.innerHTML = `<b>${esc(o.t)}</b><div class="v">${esc(o.v ?? NA)} <i>${esc(o.u || '')}</i>${fin(o.yoy) ? `<span class="${o.yoy >= 0 ? 'up' : 'dn'}"> ${sg(o.yoy, 1)}% YoY</span>` : ''}</div><dl>${row('Kỳ', esc(o.p || ''))}${row('Phạm vi', esc(o.s || ''))}${row('Công thức', esc(o.f || ''))}${row('Loại số liệu', esc(TYPE[o.d] || ''))}${row('Nguồn', links)}</dl>`;
  };
  const show = el => {
    clearTimeout(hideT); const o = TIP[el.dataset.tip]; if (!o) return; fill(o); box.hidden = false;
    const r = root.getBoundingClientRect(), e = el.getBoundingClientRect(), bw = box.offsetWidth, bh = box.offsetHeight;
    let x = e.left - r.left + e.width / 2 - bw / 2, y = e.bottom - r.top + 8;
    x = Math.max(4, Math.min(r.width - bw - 4, x)); if (e.bottom + bh + 12 > innerHeight && e.top - r.top - bh - 8 > 0) y = e.top - r.top - bh - 8;
    box.style.left = x + 'px'; box.style.top = y + 'px';
  };
  const hide = () => { hideT = setTimeout(() => { if (!pinned) box.hidden = true; }, 160); };
  root.addEventListener('mouseover', e => { const el = e.target.closest('[data-tip]'); if (el && root.contains(el)) { pinned = null; show(el); } });
  root.addEventListener('mouseout', e => { if (e.target.closest('[data-tip]')) hide(); });
  root.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el) show(el); });
  root.addEventListener('focusout', hide);
  box.addEventListener('mouseenter', () => clearTimeout(hideT)); box.addEventListener('mouseleave', hide);
  root.addEventListener('click', e => { const el = e.target.closest('[data-tip]'); if (el && !el.closest('a[href^="#"]') && !e.target.closest('.dvc-tabs,.dvc-sel')) { pinned = el; show(el); } else if (!e.target.closest('.dvc-tip')) { pinned = null; box.hidden = true; } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { pinned = null; box.hidden = true; } });
}

/* ---------- Gắn vào host khi trang đã dựng ---------- */
function tryMount() {
  const root = document.getElementById('dvc-root'); if (!root || root.dataset.ok) return !!root?.dataset.ok;
  if (!window.DAIRY_FIN || !window.DAIRY_SUPPLY || !window.DAIRY_MARKET) return false;
  mount(root); return true;
}
let tries = 0;
const loop = () => { if (!tryMount() && tries++ < 80) setTimeout(loop, 250); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loop); else loop();
window.addEventListener('rf:frame', () => setTimeout(tryMount, 50));
window.DVC = {mount: tryMount};
})();
