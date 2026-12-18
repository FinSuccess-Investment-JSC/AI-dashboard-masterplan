/* Sữa · Tổng quan ngành › Bản đồ ngành › sua-01 Chuỗi giá trị (12/12/2026, cùng khung "Bản đồ ngành" của Điện).
   Tầng A: sơ đồ SVG 5 cột Nguồn đầu vào → Chế biến → Sản phẩm → Phân phối → Người tiêu dùng, ba lớp luồng
   (vật lý, giá trị, quan hệ & yếu tố ảnh hưởng). Tầng B: luồng giá trị của một mã (VNM | MCM | IDP | HNM).
   Tầng C: 3 panel (giá đầu vào, thị phần theo giá trị, hiệu quả tài chính 8 quý).
   Mọi số đọc từ window.DAIRY_SUPPLY, DAIRY_MARKET, DAIRY_FIN, RETAIL_PUBLIC, DAIRY_CHAIN (data/dairy-chain.js ← data/dairy/chain/*.json);
   thiếu số thì hiện N/A, không nhập tay số nào ở đây. Không nhận định, chỉ dữ kiện + công thức. */
(() => {
'use strict';
const NA = 'N/A';
const dedupe = m => { const seen = new Set(); return [...m].filter(([, n]) => { const k = String(n).split(/[;(]/)[0].trim(); if (seen.has(k)) return false; seen.add(k); return true; }); };
const COL = {navy: '#2938A8', ink: '#1D2678', plum: '#861C52', slate: '#4A6FA5', teal: '#1f8f92', gold: '#c29100', red: '#d1583f', green: '#27af95', dark: '#3D4352', mute: '#9aa3b5'};
const K = {phy: '#5b6378', val: '#7a3fa0', rel: '#8c6a2e'};
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : NA;
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : NA;
const nice = v => !fin(v) ? NA : Math.abs(v) >= 100 ? nf(v, 0) : Math.abs(v) >= 10 ? nf(v, 1) : nf(v, 2);
const W = () => ({S: window.DAIRY_SUPPLY || {}, M: window.DAIRY_MARKET || {}, F: window.DAIRY_FIN || {}, R: window.RETAIL_PUBLIC?.blocks || {}, C: window.DAIRY_CHAIN || {}});
const TYPE = {actual: 'Số thực', calculated: 'Tính từ số thực', estimate: 'Ước tính'};
const BRAND = [[/vinamilk|vnm/i, '#2938A8'], [/mộc châu|moc chau|mcm/i, '#1f8f92'], [/idp|lof|quốc tế/i, '#861C52'], [/hanoi|hà nội|hnm/i, '#c29100'], [/^th\b|th true/i, '#27af95'],
  [/nutifood/i, '#d1583f'], [/friesland/i, '#6b7686'], [/nestl/i, '#3D4352'], [/abbott/i, '#4A6FA5'], [/mead/i, '#8a6d3b'], [/yakult/i, '#b04a5a']];
const tint = (hex, a) => { const m = /^#([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#f3f5fa'; const n = parseInt(m[1], 16), f = v => Math.round(v * a + 255 * (1 - a)).toString(16).padStart(2, '0'); return '#' + f(n >> 16 & 255) + f(n >> 8 & 255) + f(n & 255); };
const brandColor = (...names) => { for (const n of names) for (const [re, c] of BRAND) if (n && re.test(n)) return c; return '#9aa3b5'; };
// Độ rộng chữ ước lượng (Inter) để cắt nhãn vừa ô.
const CTX = (() => { try { return document.createElement('canvas').getContext('2d'); } catch (e) { return null; } })(), CWC = new Map();
const CW = (t, fs = 10.5, wt = fs >= 12 ? 600 : 500) => { t = String(t); const k = wt + '|' + fs + '|' + t; if (CWC.has(k)) return CWC.get(k);
  let w = t.length * fs * .56; if (CTX) { CTX.font = `${wt} ${fs}px Inter, system-ui, sans-serif`; w = CTX.measureText(t).width; } CWC.set(k, w); return w; };
const fit = (t, px, fs = 10.5) => { t = String(t ?? ''); if (CW(t, fs) <= px) return t; let n = t.length; while (n > 1 && CW(t.slice(0, n) + '…', fs) > px) n--; return t.slice(0, n).trimEnd() + '…'; };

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
const sum12 = k => { const s = series(k); if (!s || s.pts.length < 12) return null; const a = s.pts.slice(-12), b = s.pts.slice(-24, -12), sum = a.reduce((x, p) => x + p[1], 0), pv = b.length === 12 ? b.reduce((x, p) => x + p[1], 0) : null; return {s, sum, g: pv ? (sum / pv - 1) * 100 : null, from: a[0][0], to: a.at(-1)[0]}; };
function imports12() {
  const {S} = W(), T = S.imports?.total, ok = a => (a || []).filter(o => fin(o.value)), t = ok(T?.observations).slice(-12); if (t.length < 12) return null;
  const sum = t.reduce((x, o) => x + o.value, 0), pv = ok(T.observations).slice(-24, -12), pvs = pv.length === 12 ? pv.reduce((x, o) => x + o.value, 0) : null;
  // Tỷ trọng nước tính trên tổng của đúng 12 tháng nước đó có số (số theo nước có thể chậm hơn tổng một kỳ).
  const TM = Object.fromEntries(ok(T.observations).map(o => [o.period, o.value])), tOver = a => a.every(o => fin(TM[o.period])) ? a.reduce((x, o) => x + TM[o.period], 0) : null;
  const top = (S.imports.markets || []).map(m => { const a = ok(m.observations).slice(-12); return {m, v: a.length === 12 ? a.reduce((x, o) => x + o.value, 0) : null, t: a.length === 12 ? tOver(a) : null}; }).filter(r => fin(r.v) && fin(r.t)).sort((a, b) => b.v - a.v).slice(0, 3).map(r => ({name: r.m.name, pc: r.v / r.t * 100}));
  return {sum, g: pvs ? (sum / pvs - 1) * 100 : null, from: t[0].period, to: t.at(-1).period, top, T};
}
function capOf(t) {
  const cap = W().C.capacity?.items || [], rows = cap.filter(i => i.ticker === t), byP = (a, b) => String(a.period).localeCompare(String(b.period));
  const util = rows.filter(i => i.metric === 'utilization' && fin(i.value)).sort(byP).at(-1), plant = i => /nhà máy|\(/i.test(i.entity || '');
  const pick = m => { const c = rows.filter(i => i.metric === m && fin(i.value)); return (util && c.find(i => i.period === util.period && !plant(i))) || c.filter(i => !plant(i)).sort(byP).at(-1) || c.at(-1); };
  return {cap: pick('design_capacity') || pick('capacity_target'), util};
}

/* ---------- Tooltip + nguồn ---------- */
const SRC = {A: new Map(), B: new Map(), C: new Map()}, TIP = {};
let tipN = 0;
function tip(g, o) {
  const id = 't' + (++tipN); TIP[id] = o;
  const src = o.src && o.src[0] && o.src[1] ? [o.src] : (o.srcs || []);
  src.forEach(([n, u]) => { if (u && /^https:\/\//.test(u)) SRC[g].set(u, n); });
  return id;
}
const sTip = (g, s, extra = {}) => !s || !last(s) ? null : tip(g, {t: s.title, v: nice(last(s)[1]), u: s.unit, p: mLabel(last(s)[0]), s: s.scope, src: s.src, d: s.type, yoy: yoy(s), ...extra});

/* ---------- Tầng A: sơ đồ luồng ---------- */
const FLOW = {phy: ['Luồng vật lý', 'nguyên liệu, sản phẩm, hàng hóa'], val: ['Luồng giá trị', 'doanh thu, chi phí, lợi nhuận'], rel: ['Quan hệ & yếu tố ảnh hưởng', 'biến tác động lên biên']};
const PROD = [['liquid', 'Sữa nước', '#2938A8'], ['yogurt', 'Sữa chua', '#1f8f92'], ['powder', 'Sữa bột', '#861C52'], ['condensed', 'Sữa đặc', '#c29100'], ['other', 'Bơ, phô mai', '#9aa3b5']];
const SEG_OF = {p_liquid: 'liquid', p_yogurt: 'yogurt', p_powder: 'powder', p_condensed: 'condensed'};
const CHS = ['ch_gt', 'ch_mt', 'ch_store', 'ch_online', 'ch_export'];
const pname = p => p.ticker || (/^th\b/i.test(p.name) ? 'TH' : /friesland/i.test(p.name) ? 'Friesland' : String(p.name).split(' ')[0]);
let tk = 'VNM';

function chipsSvg(list, x, y, maxW) {
  let cx = x, out = '', shown = 0; const MORE = 28;
  for (const c of list) { const w = Math.round(CW(c.t, 9.5, 700) + 12), rest = list.length - shown - 1; if (cx + w + (rest > 0 ? MORE + 5 : 0) > x + maxW) break;
    out += `<g class="dvm-chip"${c.tid ? ` data-tip="${c.tid}"` : ''}><rect x="${cx}" y="${y}" width="${w}" height="15" rx="4" fill="#fff" stroke="${c.c || '#c9cfdd'}"/><text x="${cx + w / 2}" y="${y + 11}" text-anchor="middle" fill="${c.c || COL.ink}">${esc(c.t)}</text></g>`; cx += w + 5; shown++; }
  if (list.length > shown) out += `<g class="dvm-chip"><rect x="${cx}" y="${y}" width="${MORE}" height="15" rx="4" fill="#EEF1FB" stroke="${COL.navy}"/><text x="${cx + MORE / 2}" y="${y + 11}" text-anchor="middle" fill="${COL.navy}">+${list.length - shown}</text></g>`;
  return out;
}
function boxSvg(n) {
  const row = n.kind === 'prod', fsV = 12;
  let s = `<g class="dvm-n dvm-${n.kind}" data-id="${n.id}"${n.tid ? ` data-tip="${n.tid}"` : ''} tabindex="0" role="button" aria-label="${esc(n.title)}">
    <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="7" fill="${n.fill || '#fff'}" stroke="${n.stroke || '#c9cfdd'}"${n.dash ? ` stroke-dasharray="${n.dash}"` : ''}/>`;
  if (row) {
    const tv = n.val ? CW(n.val, fsV, 700) + 10 : 0, ty = n.y + n.h / 2 + 1;
    s += `<text x="${n.x + 10}" y="${ty}" class="dvm-t">${esc(fit(n.title, n.w - 20 - tv, 12))}</text>`;
    if (n.val) s += `<text x="${n.x + n.w - 10}" y="${ty}" class="dvm-v${n.val === NA ? ' dvm-na' : ''}" text-anchor="end"${n.vc && n.val !== NA ? ` fill="${n.vc}"` : ''}>${esc(n.val)}</text>`;
  } else {
    s += `<text x="${n.x + 10}" y="${n.y + 17}" class="dvm-t">${esc(fit(n.title, n.w - 20, 12))}</text>`;
    if (n.val || n.sub) { const vw = n.val ? CW(n.val, fsV, 700) + 6 : 0;
      s += `<text x="${n.x + 10}" y="${n.y + 33}">${n.val ? `<tspan class="dvm-v${n.val === NA ? ' dvm-na' : ''}"${n.vc && n.val !== NA ? ` fill="${n.vc}"` : ''}>${esc(n.val)}</tspan>` : ''}${n.sub ? `<tspan class="dvm-s" dx="${n.val ? 6 : 0}">${esc(fit(n.sub, n.w - 20 - vw))}</tspan>` : ''}</text>`; }
  }
  if (n.chips) s += chipsSvg(n.chips, n.x + 10, n.y + n.h - 20, n.w - 20);
  if (fin(n.bar)) s += `<rect x="${n.x + 10}" y="${n.y + n.h - 8}" width="${n.w - 20}" height="3" rx="1.5" fill="#eef0f6"/><rect x="${n.x + 10}" y="${n.y + n.h - 8}" width="${((n.w - 20) * Math.min(1, n.bar)).toFixed(1)}" height="3" rx="1.5" fill="${n.stroke}"/>`;
  return s + '</g>';
}
const sn = v => !fin(v) ? NA : Math.abs(v) >= 100 ? nf(v, 0) : nf(v, Number.isInteger(+v.toFixed(1)) ? 0 : 1);

function model() {
  const {S, M, C} = W();
  // ---- số dùng chung ----
  const herd = series('herd'), milk = series('milk'), hm = new Map(herd?.pts || []), pr = milk?.pts.filter(([p]) => hm.has(p)).at(-1);
  const ss = S.self_sufficiency?.observations || [], cur = ss.find(o => o.key === 'current'), t30 = ss.find(o => o.key === 't2030');
  const imp = imports12(), sugar = series('sugar'), soy = series('soymeal'), corn = series('corn'), fx = series('usdvnd'), wmp = series('wmp'), smp = series('smp');
  const farms = S.farms?.observations || [], farm = farms.filter(o => o.key === 'vnm_farm' && fin(o.value)).sort((a, b) => String(a.period).localeCompare(String(b.period))).at(-1);
  const pl = C.players?.players || [], mix = C.product_mix?.segments || [], mixBy = k => mix.find(s => s.key === k);
  const chs = C.channels?.channels || [], chBy = k => chs.find(c => c.key === k), comp = C.channels?.company_scope;
  const nso1 = sum12('milk_output'), nso2 = sum12('milkpowder_output');
  const births = series('births'), pop = series('pop'), gdp = series('gdppc'), cons = series('fresh_vnm'), p65 = series('pop65'), tfr = series('tfr'), cbr = series('cbr');
  const geo = M.vnm_geo?.series?.find(s => s.key === 'overseas'), geoL = geo?.observations?.filter(o => fin(o.value)).at(-1);
  const N = {};
  const add = (id, o) => { N[id] = {id, ...o}; };
  const yy = s => { const y = yoy(s); return fin(y) ? sg(y, 1) + '% svck' : ''; };
  const chip = (p, extra) => { const c = p.color || brandColor(p.name, p.ticker); return {t: pname(p), c, tid: tip('A', {t: p.name, v: extra, u: '', s: p.role_note, src: [p.source_name, p.source_url], d: 'actual'})}; };
  const role = p => [p.roles?.farm_owned && 'sở hữu trang trại', p.roles?.farm_linked && 'liên kết nông hộ', p.roles?.procurement && 'thu mua sữa tươi'].filter(Boolean).join(' · ');
  const prodChips = keys => pl.filter(p => (p.products || []).some(k => keys.includes(k))).map(p => chip(p, 'Sản phẩm: ' + p.products.map(k => (PROD.find(x => x[0] === k) || [, k])[1]).join(', ')));

  // ---- Lớp ảnh hưởng (trên cùng) ----
  add('inf_world', {kind: 'rel', title: 'Giá sữa thế giới', val: wmp && last(wmp) ? 'WMP ' + nf(last(wmp)[1], 0) : NA, sub: wmp ? `USD/t · ${yy(wmp)}` : '', tid: sTip('A', wmp)});
  add('inf_policy', {kind: 'rel', title: 'QĐ 309/QĐ-TTg (2026)', val: t30 ? `${nf(t30.low)}–${nf(t30.high)}%` : NA, sub: t30 ? `tự chủ sữa tươi · ${t30.period}` : '',
    tid: t30 && tip('A', {t: 'Mục tiêu tự chủ sữa tươi ' + t30.period, v: t30.low + '–' + t30.high, u: t30.unit, p: t30.period, s: t30.scope, src: [t30.source_name, t30.source_url], d: 'estimate'})});
  add('inf_demo', {kind: 'rel', title: 'Nhân khẩu học', val: tfr && last(tfr) ? 'TFR ' + nf(last(tfr)[1], 2) : NA, sub: cbr && last(cbr) ? `sinh thô ${nf(last(cbr)[1], 1)}‰ · ${last(cbr)[0]}` : '', tid: sTip('A', tfr)});

  // ---- Cột 1: nguồn đầu vào ----
  const hv = pr ? hm.get(pr[0]) : null, mv = pr ? pr[1] : null;
  add('in_milk', {kind: 'src', title: 'Sữa tươi nội địa', val: fin(mv) ? nf(mv, 0) + ' ng.tấn' : NA, sub: [pr?.[0], cur ? `tự cung ~${nf(cur.low)}%` : ''].filter(Boolean).join(' · '),
    tid: milk && tip('A', {t: 'Sữa tươi nguyên liệu nội địa', v: nice(mv), u: milk.unit, p: pr?.[0], s: milk.scope + (cur ? '; tự cung ~' + cur.low + '% nhu cầu chế biến (' + cur.period + ', ' + cur.source_name + ')' : '') + (fin(hv) ? '; đàn bò sữa ' + nf(hv, 1) + ' nghìn con' : ''), srcs: [milk.src, herd?.src, cur && [cur.source_name, cur.source_url]].filter(Boolean), d: 'actual'})});
  add('in_powder', {kind: 'src', title: 'Sữa bột & SP sữa nhập khẩu', val: imp ? nf(imp.sum, 0) + ' tr.USD' : NA, sub: imp ? '12T' + (imp.top[0] ? ` · ${imp.top[0].name} ${nf(imp.top[0].pc, 0)}%` : '') : '',
    tid: imp && tip('A', {t: 'Nhập khẩu sữa và sản phẩm sữa, 12 tháng', v: nf(imp.sum, 0), u: 'triệu USD', p: mLabel(imp.from) + ' – ' + mLabel(imp.to), s: imp.T.scope + '; thị trường: ' + imp.top.map(r => r.name + ' ' + nf(r.pc, 1) + '%').join(', '), f: 'cộng 12 tháng; tỷ trọng = kim ngạch từ nước đó ÷ tổng', src: [imp.T.source_name, imp.T.source_url], d: 'calculated', yoy: imp.g})});
  add('in_sugar', {kind: 'src', title: 'Đường & phụ liệu', val: sugar && last(sugar) ? nf(last(sugar)[1], 1) + ' ¢/lb' : NA, sub: sugar ? yy(sugar) : '', tid: sTip('A', sugar)});
  add('in_pack', {kind: 'src', title: 'Bao bì', val: NA, sub: 'chưa có chuỗi giá công khai', tid: tip('A', {t: 'Bao bì', v: NA, u: '', s: 'Chưa có chuỗi giá bao bì công khai trong dữ liệu trang', d: 'actual'})});
  add('in_feed', {kind: 'src', title: 'Thức ăn chăn nuôi', val: soy && last(soy) ? nf(last(soy)[1], 0) + ' USD/t' : NA, sub: soy ? 'khô đậu ' + yy(soy) : '', tid: sTip('A', soy)});
  add('in_fx', {kind: 'rel', title: 'Tỷ giá USD/VND', val: fx && last(fx) ? nf(last(fx)[1], 0) : NA, sub: fx ? yy(fx) : '', tid: sTip('A', fx)});

  // ---- Cột 2: chế biến ----
  const farmP = pl.filter(p => p.roles && (p.roles.farm_owned || p.roles.farm_linked || p.roles.procurement));
  add('pr_farm', {kind: 'proc', title: 'Thu mua & vùng nguyên liệu', val: farm ? '~' + nf(farm.value / 1000, 1) + ' ng.con' : NA, sub: farm ? `bò tại trang trại ${farm.entity.replace('Vinamilk + Mộc Châu Milk', 'VNM + MCM')} · ${farm.period}` : '', chips: farmP.map(p => chip(p, role(p))),
    tid: farm && tip('A', {t: 'Đàn bò tại trang trại ' + farm.entity, v: nf(farm.value, 0), u: farm.unit, p: farm.period, s: farm.scope, src: [farm.source_name, farm.source_url], d: 'actual'})});
  const nso = (o, unit) => o ? nf(o.sum, 0) + ' ' + unit : NA, nsoTip = (o, t, unit) => o && tip('A', {t, v: nf(o.sum, 0), u: unit, p: mLabel(o.from) + ' – ' + mLabel(o.to), s: 'Sản lượng sản xuất công nghiệp toàn ngành (NSO), cộng 12 tháng; không phải sản lượng của một doanh nghiệp', f: 'tổng 12 tháng', src: o.s.src, d: 'calculated', yoy: o.g});
  add('pr_liquid', {kind: 'proc', title: 'Nhà máy sữa nước', val: nso(nso1, 'tr.lít'), sub: nso1 ? 'sữa tươi SX toàn ngành 12T' + (fin(nso1.g) ? ' · ' + sg(nso1.g, 1) + '%' : '') : '', chips: prodChips(['liquid']), tid: nsoTip(nso1, 'Sữa tươi sản xuất toàn ngành, 12 tháng', 'triệu lít')});
  add('pr_yc', {kind: 'proc', title: 'Nhà máy sữa chua · sữa đặc', val: NA, sub: 'NSO không tách sản lượng', chips: prodChips(['yogurt', 'condensed']), tid: tip('A', {t: 'Sản lượng sữa chua, sữa đặc', v: NA, u: '', s: 'NSO không công bố riêng chuỗi tháng cho sữa chua, sữa đặc', d: 'actual'})});
  add('pr_powder', {kind: 'proc', title: 'Nhà máy sữa bột · dinh dưỡng', val: nso(nso2, 'ng.tấn'), sub: nso2 ? 'SX toàn ngành 12T' + (fin(nso2.g) ? ' · ' + sg(nso2.g, 1) + '%' : '') : '', chips: prodChips(['powder']), tid: nsoTip(nso2, 'Sữa bột sản xuất toàn ngành, 12 tháng', 'nghìn tấn')});
  const capT = [...new Set((C.capacity?.items || []).map(i => i.ticker))];
  add('pr_cap', {kind: 'proc', title: 'Công suất doanh nghiệp (tổng hợp)', val: '', sub: 'công suất thiết kế · % sử dụng', chips: capT.map(t => { const {cap, util} = capOf(t); if (!cap) return null;
    const tgt = cap.metric === 'capacity_target', u = String(cap.unit).replace(/\/năm$/, '').replace('triệu', 'tr.').replace('tấn sữa/ngày', 't/ngày');
    return {t: `${t} ${tgt ? 'mục tiêu ' : ''}${sn(cap.value)} ${u}${util && util.period === cap.period ? ' · ' + (fin(util.value_low) ? nf(util.value_low) + '–' + nf(util.value_high) : nf(util.value, 0)) + '%' : ''}`, c: brandColor(t),
      tid: tip('A', {t: t + ' · ' + (tgt ? 'mục tiêu công suất' : 'công suất thiết kế'), v: nice(cap.value), u: cap.unit, p: cap.period, s: cap.scope + (util && util.period === cap.period ? '; sử dụng ' + nf(util.value, 1) + '% (' + util.scope + ')' : ''), srcs: [[cap.source_name, cap.source_url], util && util.period === cap.period && [util.source_name, util.source_url]].filter(Boolean), d: cap.data_type})}; }).filter(Boolean)});

  // ---- Cột 3: sản phẩm ----
  const mval = k => k === 'other' ? (() => { const a = [mixBy('butter_cheese')?.value, mixBy('other')?.value].filter(fin); return a.length ? a.reduce((x, y) => x + y, 0) : null; })() : mixBy(k)?.value;
  const mrec = k => mixBy(k === 'other' ? 'butter_cheese' : k) || mixBy('other');
  const mmax = Math.max(1, ...PROD.map(([k]) => mval(k)).filter(fin));
  PROD.forEach(([k, lb, c]) => { const v = mval(k), r = mrec(k);
    add('p_' + k, {kind: 'prod', title: lb, val: fin(v) ? nf(v, 0) + '%' : NA, vc: c, stroke: c, fill: tint(c, .06), bar: fin(v) ? v / mmax : null,
      tid: r ? tip('A', {t: lb + ' · tỷ trọng doanh thu thị trường', v: fin(v) ? nf(v, 1) : NA, u: r.unit, p: r.period || r.period_note, s: r.scope + (r.period_note ? ' · ' + r.period_note : ''), src: [r.source_name, r.source_url], d: r.data_type}) : null}); });

  // ---- Cột 4: phân phối ----
  const ch = (id, key, lb, extraSub) => { const c = chBy(key), v = c?.share;
    add(id, {kind: 'ch', title: lb, val: fin(v) ? nf(v, 1) + '%' : NA, sub: extraSub || (fin(v) ? c.period : ''), bar: fin(v) ? v / 60 : null, stroke: COL.slate, fill: '#fff',
      tid: tip('A', {t: lb, v: fin(v) ? nf(v, 1) : NA, u: c?.unit || '', p: c?.period || '', s: c?.scope || C.channels?.share_scope || '', src: c ? [c.source_name, c.source_url] : null, d: c?.data_type || 'actual'})}); };
  const de = comp?.channels?.find(x => /store|special|ecom|direct/.test(x.key));
  ch('ch_gt', 'gt', 'GT · tạp hóa, đại lý'); ch('ch_mt', 'mt', 'MT · siêu thị, tiện lợi');
  ch('ch_store', 'specialty', 'Cửa hàng riêng', de && fin(de.share) ? `VNM ~${nf(de.share, 1)}% (gồm online)` : '');
  if (de) N.ch_store.tid = tip('A', {t: 'Cửa hàng riêng · Vinamilk', v: nf(de.share, 1), u: de.unit, p: de.period, s: de.scope + '; toàn ngành: chưa có số cùng phạm vi', src: [de.source_name, de.source_url], d: de.data_type});
  ch('ch_online', 'ecom', 'Online · TMĐT');
  ch('ch_export', 'export', 'Xuất khẩu', 'ngành: chưa có số');

  // ---- Cột 5: người tiêu dùng ----
  add('cu_kids', {kind: 'cons', title: 'Trẻ em', val: births && last(births) ? nf(last(births)[1], 0) + ' ng.trẻ' : NA, sub: births ? `trẻ sinh/năm · ${last(births)[0]}` : '', tid: sTip('A', births)});
  add('cu_family', {kind: 'cons', title: 'Gia đình', val: pop && last(pop) ? nf(last(pop)[1] / 1e6, 1) + ' tr.dân' : NA, sub: cons && last(cons) ? `sữa tươi ${nf(last(cons)[1], 1)} kg/người` : '', tid: sTip('A', cons) || sTip('A', pop)});
  add('cu_adult', {kind: 'cons', title: 'Người trưởng thành', val: gdp && last(gdp) ? nf(last(gdp)[1], 0) + ' USD' : NA, sub: gdp ? `GDP/người · ${last(gdp)[0]}` : '', tid: sTip('A', gdp)});
  add('cu_senior', {kind: 'cons', title: 'Người cao tuổi', val: p65 && last(p65) ? nf(last(p65)[1], 1) + '%' : NA, sub: p65 ? `dân số ≥65 tuổi · ${last(p65)[0]}` : '', tid: sTip('A', p65)});
  add('cu_abroad', {kind: 'cons', title: 'Thị trường nước ngoài', val: geoL ? nf(geoL.value, 0) + ' tỷ' : NA, sub: geoL ? `DT nước ngoài VNM · ${geoL.period}` : '',
    tid: geoL && tip('A', {t: 'Doanh thu nước ngoài Vinamilk', v: nf(geoL.value, 0), u: geo.unit, p: geoL.period, s: geo.scope || 'doanh thu thuần hợp nhất VNM tại khách hàng ngoài Việt Nam; không phải xuất khẩu toàn ngành', src: [geo.source_name, geoL.source_url || geo.source_url], d: geoL.status === 'audited' ? 'actual' : 'actual'})});
  return N;
}

/* ---------- Tầng B: luồng giá trị của một mã ---------- */
const TICKERS = ['VNM', 'MCM', 'IDP', 'HNM'];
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
  const L = n - 1, q = (k, i = L) => g(k, i), r = rec(L), pbt = q('pbt'), tax = q('tax'), npat = q('npat'), t = fin(pbt) && pbt > 0 && fin(tax) ? Math.min(.4, Math.max(0, tax / pbt)) : null;
  const nopat = fin(r.core) && fin(t) ? r.core * (1 - t) : null, wc = ['chg_receivables', 'chg_inventory', 'chg_payables'].map(k => q(k)), dwc = wc.every(fin) ? -(wc[0] + wc[1] + wc[2]) : null;
  const da = q('da'), cx = q('capex'), fcff = [nopat, da, cx, dwc].every(fin) ? nopat + da - Math.abs(cx) - dwc : null, prev = rec(L - 4);
  out.now = {...r, revY: fin(r.rev) && fin(prev.rev) && prev.rev > 0 ? (r.rev / prev.rev - 1) * 100 : null, npat, fcff, nopat, da, capex: fin(cx) ? Math.abs(cx) : null, dwc};
  out.L = L; out.q = 'Q' + ps[L].slice(-1) + '/' + ps[L].slice(0, 4); return out;
}
function valueRow(f, FSRC) {
  const wmp = series('wmp'), smp = series('smp'), fx = series('usdvnd'), q = f?.q || '', now = f?.now || {}, L = f?.L;
  const pc = (a, b) => fin(a) && fin(b) && b > 0 ? a / b * 100 : null, cons = (W().F.consolidation || []).find(c => c.child === tk);
  const note = cons ? ` · ${tk} nằm trong hợp nhất của ${cons.parent}, không cộng hai mã` : '';
  const T = (t, v, u, s, d = 'calculated', extra = {}) => tip('B', {t: t + ' · ' + tk, v, u, p: q, s: s + note, src: FSRC, d, ...extra});
  return [
    {id: 'v_input', title: 'Giá nguyên liệu', val: wmp && fin(yoy(wmp)) ? 'WMP ' + sg(yoy(wmp), 1) + '%' : NA, sub: `SMP ${smp && fin(yoy(smp)) ? sg(yoy(smp), 0) + '%' : NA} · FX ${fx && fin(yoy(fx)) ? sg(yoy(fx), 1) + '%' : NA}`, tid: sTip('B', wmp)},
    {id: 'v_rev', title: 'Doanh thu (ASP × sản lượng)', val: fin(now.rev) ? nf(now.rev, 0) + ' tỷ' : NA, sub: fin(now.revY) ? sg(now.revY, 1) + '% svck' : '', tid: T('Doanh thu thuần', nf(now.rev, 0), 'tỷ đồng', 'BCTC hợp nhất quý; ASP và sản lượng bán không công bố riêng', 'actual', {yoy: now.revY})},
    {id: 'v_gm', title: 'Biên gộp', val: fin(f?.gm?.[L]) ? nf(f.gm[L], 1) + '%' : NA, sub: fin(now.gross) ? `LN gộp ${nf(now.gross, 0)} tỷ` : '', tid: T('Biên gộp', nf(f?.gm?.[L], 1), '%', 'LN gộp ÷ doanh thu thuần')},
    {id: 'v_sell', title: 'CP bán hàng / DT', val: fin(f?.sell?.[L]) ? nf(f.sell[L], 1) + '%' : NA, sub: fin(now.sell) ? `${nf(now.sell, 0)} tỷ` : '', tid: T('Chi phí bán hàng / doanh thu', nf(f?.sell?.[L], 1), '%', 'Chi phí bán hàng ÷ doanh thu thuần')},
    {id: 'v_core', title: 'LN HĐ cốt lõi', val: fin(f?.core?.[L]) ? nf(f.core[L], 1) + '%' : NA, sub: fin(now.core) ? `${nf(now.core, 0)} tỷ` : '', tid: T('Biên LN hoạt động cốt lõi', nf(f?.core?.[L], 1), '%', '(LN gộp − CPBH − CPQL) ÷ doanh thu thuần; LNST gồm lợi ích cổ đông không kiểm soát')},
    {id: 'v_fcff', title: 'FCFF (quý)', val: fin(now.fcff) ? nf(now.fcff, 0) + ' tỷ' : NA, sub: fin(f?.fcf?.[L]) ? `TTM ${nf(f.fcf[L], 0)}` : '', tid: T('FCFF', nf(now.fcff, 0), 'tỷ đồng', 'LN HĐ cốt lõi × (1 − thuế suất hiệu dụng) + khấu hao − CAPEX − tăng vốn lưu động (phải thu, tồn kho, phải trả)', 'calculated', {f: `${nf(now.nopat, 0)} + ${nf(now.da, 0)} − ${nf(now.capex, 0)} − ${nf(now.dwc, 0)}`})},
  ];
}

/* ---------- Dựng SVG ---------- */
const PRE = 16, GAP = 30;
const geo = Wd => { const U = Wd - 2 * PRE - 4 * GAP, r = k => Math.round(U * k), X = {a: PRE, aw: r(.18), bw: r(.25), cw: r(.14), dw: r(.19)};
  X.b = X.a + X.aw + GAP; X.c = X.b + X.bw + GAP; X.d = X.c + X.cw + GAP; X.e = X.d + X.dw + GAP; X.ew = Wd - PRE - X.e; return X; };
const REL = {v_input: ['in_milk', 'in_powder', 'in_sugar', 'in_feed', 'in_fx', 'inf_world'], v_rev: ['p_liquid', 'p_yogurt', 'p_powder', 'p_condensed', 'p_other', 'dist'], v_gm: ['pr_farm', 'pr_liquid', 'pr_yc', 'pr_powder', 'pr_cap'], v_sell: ['dist'], v_core: [], v_fcff: ['pr_cap'],
  pr_cap: ['pr_liquid', 'pr_powder', 'pr_yc'], in_fx: ['v_input'], inf_demo: ['cu_kids', 'cu_family', 'cu_adult', 'cu_senior'], ch_export: ['cu_abroad']};
function svgFor(Wd, N, VR) {
  const X = geo(Wd), y0 = 104, HB = 330, yb = y0 + HB, g = 8, E = [], out = [];
  const place = (ids, x, w, top, avail, gap = g) => { const h = (avail - (ids.length - 1) * gap) / ids.length; ids.forEach((id, i) => Object.assign(N[id], {x, y: Math.round(top + i * (h + gap)), w, h: Math.round(h)})); };
  // lớp ảnh hưởng
  Object.assign(N.inf_world, {x: X.a, y: 24, w: X.aw, h: 44}); Object.assign(N.inf_policy, {x: X.b, y: 24, w: Math.round(X.bw * .8), h: 44}); Object.assign(N.inf_demo, {x: X.e, y: 24, w: X.ew, h: 44});
  place(['in_milk', 'in_powder', 'in_sugar', 'in_pack', 'in_feed', 'in_fx'], X.a, X.aw, y0, HB);
  place(['pr_farm', 'pr_liquid', 'pr_yc', 'pr_powder', 'pr_cap'], X.b, X.bw, y0, HB);
  place(['p_liquid', 'p_yogurt', 'p_powder', 'p_condensed', 'p_other'], X.c, X.cw, y0, HB - 34);
  place(CHS, X.d + 8, X.dw - 16, y0 + 24, HB - 32, 6);
  place(['cu_kids', 'cu_family', 'cu_adult', 'cu_senior', 'cu_abroad'], X.e, X.ew, y0, HB);
  Object.values(N).forEach(n => { if (n.kind === 'src') Object.assign(n, {stroke: '#5b6378'}); if (n.kind === 'rel') Object.assign(n, {stroke: K.rel, dash: '2 3', fill: tint('#8c6a2e', .06)}); if (n.kind === 'proc') Object.assign(n, {stroke: COL.navy, fill: tint(COL.navy, .04)}); if (n.kind === 'cons') Object.assign(n, {stroke: '#9fb0bd', fill: tint('#5f7a8c', .05)}); });
  const R = n => n.x + n.w, M = n => n.y + n.h / 2, C = n => n.x + n.w / 2;
  const link = (a, b, t, d) => E.push({a, b, t, d});
  const elbow = (A, B, xm) => { const x1 = R(A), y1 = M(A), x2 = B.x, y2 = M(B); return Math.abs(y1 - y2) < 1 ? `M${x1} ${y1}H${x2 - 2}` : `M${x1} ${y1}H${xm}V${y2}H${x2 - 2}`; };
  // vật lý: đầu vào → chế biến
  const xmA = X.a + X.aw + GAP / 2, xmB = X.b + X.bw + GAP / 2, xmC = X.c + X.cw + GAP / 2;
  [['in_milk', 'pr_farm'], ['in_feed', 'pr_farm'], ['in_powder', 'pr_liquid'], ['in_powder', 'pr_yc'], ['in_powder', 'pr_powder'], ['in_sugar', 'pr_yc'], ['in_sugar', 'pr_liquid'], ['in_pack', 'pr_liquid'], ['in_pack', 'pr_yc'], ['in_pack', 'pr_powder']]
    .forEach(([a, b]) => link(a, b, 'phy', elbow(N[a], N[b], xmA)));
  { const A = N.pr_farm, B = N.pr_liquid, x = A.x + Math.round(A.w * .82); link('pr_farm', 'pr_liquid', 'phy', `M${x} ${A.y + A.h}V${B.y - 2}`); }
  [['pr_liquid', 'p_liquid'], ['pr_liquid', 'p_other'], ['pr_yc', 'p_yogurt'], ['pr_yc', 'p_condensed'], ['pr_powder', 'p_powder']].forEach(([a, b]) => link(a, b, 'phy', elbow(N[a], N[b], xmB)));
  PROD.forEach(([k]) => { const A = N['p_' + k]; link('p_' + k, 'dist', 'phy', `M${R(A)} ${M(A)}H${X.d - 2}`); });
  link('dist', 'cons', 'phy', `M${X.d + X.dw} ${y0 + HB / 2 - 30}H${X.e - 3}`);
  link('ch_export', 'cu_abroad', 'phy', `M${R(N.ch_export)} ${M(N.ch_export)}H${X.d + X.dw + GAP / 2}V${M(N.cu_abroad)}H${X.e - 2}`);
  // quan hệ & ảnh hưởng
  link('inf_world', 'in_powder', 'rel', `M${R(N.inf_world) - 14} 68V${y0 - 12}H${R(N.in_powder) + 7}V${M(N.in_powder)}H${R(N.in_powder) + 2}`);
  link('in_fx', 'in_powder', 'rel', `M${X.a} ${M(N.in_fx)}H${X.a - 9}V${M(N.in_powder)}H${X.a - 2}`);
  link('inf_policy', 'pr_farm', 'rel', `M${X.b + 36} 68V${y0 - 2}`);
  link('inf_demo', 'cu_kids', 'rel', `M${X.e + 22} 68V${y0 - 2}`);
  // luồng tiền (giá trị) dưới các cột
  const L1 = yb + 16, L2 = yb + 32, L3 = yb + 48;
  link('cons', 'dist', 'val', `M${C(N.cu_family)} ${yb}V${L1}H${X.d + X.dw * .75}V${yb + 3}`);
  link('dist', 'pr_cap', 'val', `M${X.d + X.dw * .25} ${yb}V${L2}H${X.b + X.bw * .7}V${yb + 3}`);
  link('pr_cap', 'in_fx', 'val', `M${X.b + X.bw * .3} ${yb}V${L3}H${X.a + X.aw * .5}V${yb + 3}`);
  const labs = [[C(N.cu_family) + 6, L1 - 4, 'tiền mua hàng', 'start'], [X.c + X.cw / 2, L2 - 4, 'giá bán qua kênh (chiết khấu)', 'middle'], [X.a + X.aw * .5 + 8, L3 - 4, 'mua nguyên liệu', 'start'],
    [R(N.inf_world) - 20, 86, 'giá nhập khẩu', 'end'], [X.b + 42, 86, 'mục tiêu ' + (N.inf_policy.sub.match(/\d{4}$/) || [''])[0], 'start'], [X.e + 28, 86, 'cầu theo nhóm tuổi', 'start']];
  // tầng B
  const yv = yb + 86, hv = 46, gv = 26, wv = (Wd - 2 * PRE - 5 * gv) / 6;
  VR.forEach((v, i) => { N[v.id] = {...v, kind: 'val', x: Math.round(PRE + i * (wv + gv)), y: yv, w: Math.round(wv), h: hv, stroke: K.val, dash: '5 3', fill: tint(K.val, .05)}; if (i) link(VR[i - 1].id, v.id, 'val', `M${N[VR[i - 1].id].x + N[VR[i - 1].id].w} ${yv + hv / 2}H${N[v.id].x - 2}`); });
  const H = yv + hv + 8;
  // vẽ
  const defs = Object.entries(K).map(([k, c]) => `<marker id="dvmA-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('');
  const heads = [[X.a + X.aw / 2, 'Nguồn đầu vào'], [X.b + X.bw / 2, 'Chế biến · doanh nghiệp'], [X.c + X.cw / 2, 'Sản phẩm · % DT thị trường'], [X.d + X.dw / 2, 'Phân phối'], [X.e + X.ew / 2, 'Người tiêu dùng']]
    .map(([x, t]) => `<text x="${x}" y="14" class="dvm-col">${t}</text>`).join('');
  // khung phân phối
  const chRec = (W().C.channels?.channels || []).find(c => fin(c.share));
  const distTip = tip('A', {t: 'Kênh bán lẻ ngành sữa', v: '', u: '', p: chRec?.period || '', s: W().C.channels?.share_scope || '', src: chRec ? [chRec.source_name, chRec.source_url] : null, d: 'actual'});
  const dist = `<g class="dvm-n dvm-dist" data-id="dist" data-tip="${distTip}"><rect x="${X.d}" y="${y0}" width="${X.dw}" height="${HB}" rx="9" fill="${tint('#5f7a8c', .05)}" stroke="#9fb0bd"/><text x="${X.d + 10}" y="${y0 + 16}" class="dvm-s dvm-b">Kênh bán lẻ toàn ngành${chRec?.period ? ' · ' + esc(String(chRec.period).match(/\d{4}/)?.[0] || '') : ''}</text></g>`;
  // thanh cơ cấu doanh thu (cột sản phẩm)
  const mixT = PROD.map(([k, , c]) => [k, fin(+String(N['p_' + k].val).replace(',', '.').replace('%', '')) ? +String(N['p_' + k].val).replace('%', '').replace(',', '.') : 0, c]), mt = mixT.reduce((a, b) => a + b[1], 0);
  let sx = X.c, stack = '';
  if (mt > 0) mixT.forEach(([k, v, c]) => { if (!v) return; const w = X.cw * v / mt; stack += `<g class="dvm-seg" data-id="p_${k}" data-tip="${N['p_' + k].tid || ''}"><rect x="${sx.toFixed(1)}" y="${yb - 22}" width="${Math.max(1, w - 1).toFixed(1)}" height="14" fill="${c}"/>${w > 24 ? `<text x="${(sx + w / 2).toFixed(1)}" y="${yb - 11.5}" text-anchor="middle" class="dvm-segt">${nf(v, 0)}</text>` : ''}</g>`; sx += w; });
  else stack = `<rect x="${X.c}" y="${yb - 22}" width="${X.cw}" height="14" fill="#eef0f6"/><text x="${X.c + X.cw / 2}" y="${yb - 11.5}" text-anchor="middle" class="dvm-s">${NA}</text>`;
  const vlab = `<text x="${PRE}" y="${yv - 9}" class="dvm-col" style="text-anchor:start">Luồng giá trị · ${esc(tk)}${VR.q ? ' · ' + esc(VR.q) : ''}</text>`;
  const order = ['phy', 'rel', 'val'];
  out.push(`<svg class="dvm-svg" width="${Wd}" height="${H}" viewBox="0 0 ${Wd} ${H}" role="group" aria-label="Sơ đồ chuỗi giá trị ngành sữa: luồng vật lý, luồng giá trị, yếu tố ảnh hưởng"><defs>${defs}</defs>${heads}${dist}`,
    order.map(t => E.filter(e => e.t === t).map(e => `<path class="dvm-e dvm-e-${t}" data-a="${e.a}" data-b="${e.b}" d="${e.d}" marker-end="url(#dvmA-${t})"/>`).join('')).join(''),
    labs.map(([x, y, t, a], i) => `<text x="${x}" y="${y}" class="dvm-lab ${i < 3 ? 'dvm-lab-val' : 'dvm-lab-rel'}" style="text-anchor:${a}">${esc(t)}</text>`).join(''),
    Object.values(N).filter(n => fin(n.x)).map(boxSvg).join(''), stack, vlab, '</svg>');
  return {svg: out.join(''), E};
}

/* ---------- Tầng C: panel ---------- */
function sparkSvg(pts, color) {
  const v = pts.map(p => p[1]), lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1, n = pts.length;
  const xy = pts.map((p, i) => [n < 2 ? 50 : 2 + i * 96 / (n - 1), 3 + (1 - (p[1] - lo) / r) * 20]);
  return `<svg class="dvm-spk" viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true"><polyline points="${xy.map(a => a.map(x => x.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}
function tile(s, label, color, unitShort) {
  if (!s || !s.pts.length) return `<div class="dvm-tile"><span class="dl">${esc(label)}</span><b class="dvm-na">${NA}</b></div>`;
  const l = last(s), y = yoy(s), id = sTip('C', s);
  return `<div class="dvm-tile" tabindex="0" data-tip="${id}"><span class="dl">${esc(label)}</span><b>${nice(l[1])}<i>${esc(unitShort || s.unit)}</i></b><span class="dvm-yoy${y > 0 ? ' up' : y < 0 ? ' dn' : ''}">${fin(y) ? sg(y, 1) + '% svck' : mLabel(l[0])}</span>${sparkSvg(s.pts.slice(-12), color)}</div>`;
}
function pack(items, Wd, Ht) {
  const cs = items.map(it => ({...it, r: Math.sqrt(Math.max(it.v, .01))})).sort((a, b) => b.r - a.r), pl = [];
  cs.forEach((c, i) => {
    if (!i) { c.x = 0; c.y = 0; pl.push(c); return; }
    let done = false;
    for (let rho = c.r + pl[0].r; !done && rho < 400; rho += 1.5) for (let a = 0; a < 360; a += 9) {
      const x = rho * Math.cos(a * Math.PI / 180) * 1.35, y = rho * Math.sin(a * Math.PI / 180);
      if (pl.every(p => Math.hypot(p.x - x, p.y - y) >= p.r + c.r + 1.5)) { c.x = x; c.y = y; pl.push(c); done = true; break; }
    }
  });
  const x0 = Math.min(...pl.map(p => p.x - p.r)), x1 = Math.max(...pl.map(p => p.x + p.r)), y0 = Math.min(...pl.map(p => p.y - p.r)), y1 = Math.max(...pl.map(p => p.y + p.r));
  const k = Math.min((Wd - 8) / (x1 - x0), (Ht - 8) / (y1 - y0));
  return pl.map(p => ({...p, x: (p.x - (x0 + x1) / 2) * k + Wd / 2, y: (p.y - (y0 + y1) / 2) * k + Ht / 2, r: p.r * k}));
}
const SEGN = {all: 'Toàn ngành', liquid: 'Sữa nước', powder: 'Sữa bột', yogurt: 'Sữa chua', condensed: 'Sữa đặc'};
let shareKey = null;
function bubbles(host) {
  if (!host) return;
  const segs = (W().C.market_share?.segments || []).filter(s => (s.brands || []).some(b => fin(b.value)));
  if (!segs.length) { host.innerHTML = `<div class="dvm-na dvm-pad">${NA}</div>`; return; }
  if (!segs.some(s => s.key === shareKey)) shareKey = segs[0].key;
  const s = segs.find(x => x.key === shareKey), bs = s.brands.filter(b => fin(b.value) && b.value > 0);
  const circ = pack(bs.map(b => ({b, v: b.value})), 340, 150);
  const tabs = `<div class="dvm-tabs" role="group" aria-label="Phân khúc">${segs.map(x => `<button type="button" data-k="${esc(x.key)}" aria-pressed="${x.key === shareKey}">${esc(SEGN[x.key] || x.label || x.key)}</button>`).join('')}</div>`;
  const svg = circ.map(c => {
    const b = c.b, other = b.calc || /^khác$/i.test(b.brand), col = other ? '#d9deea' : brandColor(b.brand, b.ticker), fg = other ? COL.dark : '#fff';
    const id = tip('C', {t: b.brand + (b.ticker ? ' (' + b.ticker + ')' : ''), v: nf(b.value, 1), u: '% thị phần ' + (s.basis === 'value' ? 'giá trị' : 'sản lượng'), p: s.period, s: s.scope + ' · phân khúc: ' + (SEGN[s.key] || s.label || s.key), src: [s.source_name, s.source_url], d: b.calc ? 'calculated' : s.data_type, f: b.calc ? '100% − tổng các thương hiệu nêu' : ''});
    const name = b.ticker || String(b.brand).split(' ')[0], big = c.r >= 17, mid = c.r >= 10;
    return `<g class="dvm-bb" data-tip="${id}" tabindex="0"><circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${c.r.toFixed(1)}" fill="${col}"/>
      ${big ? `<text x="${c.x.toFixed(1)}" y="${(c.y - 1).toFixed(1)}" text-anchor="middle" class="dvm-bt" fill="${fg}">${esc(String(name).slice(0, Math.max(3, Math.floor(c.r * 2 / 6.2))))}</text><text x="${c.x.toFixed(1)}" y="${(c.y + 11).toFixed(1)}" text-anchor="middle" class="dvm-bt2" fill="${fg}">${nf(b.value, 1)}%</text>`
        : mid ? `<text x="${c.x.toFixed(1)}" y="${(c.y + 3.5).toFixed(1)}" text-anchor="middle" class="dvm-bt2" fill="${fg}">${nf(b.value, 0)}%</text>` : ''}</g>`;
  }).join('');
  const legend = bs.filter(b => !(b.calc || /^khác$/i.test(b.brand))).map(b => `<span><i style="background:${brandColor(b.brand, b.ticker)}"></i>${esc(b.ticker || b.brand)} ${nf(b.value, 1)}%</span>`).join('');
  host.innerHTML = `${tabs}<svg class="dvm-bub" viewBox="0 0 340 150" role="img" aria-label="Thị phần thương hiệu, diện tích bong bóng tỷ lệ thị phần">${svg}</svg><div class="dvm-lg">${legend}</div>
    <div class="dvm-cap">% thị phần theo ${s.basis === 'value' ? 'giá trị' : 'sản lượng'} · ${esc(s.period)} · ${esc(s.source_name)}</div>`;
}
function microcharts(f, FSRC) {
  if (!f) return `<div class="dvm-na dvm-pad">${NA}</div>`;
  const ps = f.ps, i0 = Math.max(0, ps.length - 8), qL = i => 'Q' + ps[i].slice(-1) + '/' + ps[i].slice(2, 4);
  const items = [
    ['Biên gộp', f.gm, '%', 'LN gộp ÷ doanh thu thuần', 'line', 'actual'], ['CPBH / doanh thu', f.sell, '%', 'Chi phí bán hàng ÷ doanh thu thuần', 'line', 'actual'],
    ['Biên LN HĐ cốt lõi', f.core, '%', '(LN gộp − CPBH − CPQL) ÷ doanh thu thuần', 'line', 'calculated'],
    ['ROIC (TTM)', f.roic, '%', 'LN HĐ cốt lõi TTM × (1 − thuế suất hiệu dụng TTM) ÷ vốn đầu tư bình quân đầu–cuối kỳ; vốn đầu tư = vốn chủ + nợ vay − tiền − đầu tư ngắn hạn', 'line', 'calculated'],
    ['FCF (TTM)', f.fcf, 'tỷ đồng', 'FCF đơn giản = dòng tiền kinh doanh − CAPEX, cộng 4 quý; chưa điều chỉnh lãi vay nên không phải FCFF đầy đủ', 'bar', 'calculated']];
  return items.map(([lb, arr, unit, formula, kind, dtp]) => {
    const pts = []; for (let i = i0; i < ps.length; i++) pts.push([i, arr[i]]);
    const ok = pts.filter(p => fin(p[1])); if (!ok.length) return `<div class="dvm-tile"><span class="dl">${lb}</span><b class="dvm-na">${NA}</b></div>`;
    const v = ok.map(p => p[1]), lo = kind === 'bar' ? Math.min(0, ...v) : Math.min(...v), hi = kind === 'bar' ? Math.max(0, ...v) : Math.max(...v), r = hi - lo || 1, X = i => 4 + (i - i0) * 92 / 7, Y = x => 3 + (1 - (x - lo) / r) * 22;
    const gph = kind === 'bar' ? ok.map(p => `<rect x="${(X(p[0]) - 4).toFixed(1)}" y="${Math.min(Y(p[1]), Y(0)).toFixed(1)}" width="8" height="${Math.max(1, Math.abs(Y(p[1]) - Y(0))).toFixed(1)}" fill="${p[1] >= 0 ? COL.navy : COL.red}"/>`).join('')
      : `<polyline points="${ok.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="${COL.navy}" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
    const l = ok.at(-1), prev = ok.find(p => p[0] === l[0] - 4), d = prev ? l[1] - prev[1] : null;
    const id = tip('C', {t: lb + ' · ' + tk, v: nice(l[1]), u: unit, p: qL(l[0]) + ' (8 quý: ' + qL(i0) + ' – ' + qL(ps.length - 1) + ')', s: formula, src: FSRC, d: dtp});
    return `<div class="dvm-tile" tabindex="0" data-tip="${id}"><span class="dl">${lb}</span><b>${nice(l[1])}<i>${unit === '%' ? '%' : ' ' + unit}</i></b><span class="dvm-yoy${d > 0 ? ' up' : d < 0 ? ' dn' : ''}">${fin(d) ? (unit === '%' ? sg(d, 1) + ' điểm %' : sg(prev[1] ? d / Math.abs(prev[1]) * 100 : null, 1) + '%') + ' svck' : qL(l[0])}</span><svg class="dvm-spk" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">${gph}</svg></div>`;
  }).join('');
}

/* ---------- Khung, tương tác ---------- */
const GUIDE = 'Bấm một khâu để xem số liệu và các khâu liên quan; bấm một loại sản phẩm để xem cơ cấu doanh thu và thị phần phân khúc; rê chuột để làm nổi luồng liên quan; Esc để bỏ chọn.';
function mount(root) {
  const F = W().F, FSRC = [F.source || 'BCTC hợp nhất theo quý', F.url || 'https://api-finfo.vndirect.com.vn/v4/financial_statements'];
  const st = {off: new Set(), pin: null, W: 0};
  root.innerHTML = `<div class="dvm-ctl" role="group" aria-label="Lớp luồng">${Object.entries(FLOW).map(([k, v]) => `<button type="button" data-layer="${k}" aria-pressed="true"><i class="dvm-k-${k}"></i>${v[0]}<small>${v[1]}</small></button>`).join('')}<button type="button" class="dvm-reset">Đặt lại</button>
      <span class="dvm-sel" role="group" aria-label="Doanh nghiệp ở luồng giá trị và panel tài chính"><small>Luồng giá trị &amp; tài chính</small>${TICKERS.map(t => `<button type="button" data-t="${t}" aria-pressed="${t === tk}">${t}</button>`).join('')}</span></div>
    <div class="dvm-wrap"><div class="dvm-scroll"></div></div>
    <div class="dvm-detail" aria-live="polite"><span class="muted">${GUIDE}</span></div>
    <div class="dvm-panels"><section><h5>Giá &amp; chỉ số đầu vào</h5><div class="dvm-grid3" id="dvm-p1"></div></section><section><h5>Thị phần theo giá trị</h5><div id="dvm-p2"></div></section><section><h5>Hiệu quả tài chính &amp; vận hành · <span id="dvm-tk">${tk}</span></h5><div class="dvm-grid3" id="dvm-p3"></div></section></div>
    <div class="dvc-tip" role="tooltip" hidden></div>`;
  root.dataset.ok = '1';
  const scroll = root.querySelector('.dvm-scroll'), det = root.querySelector('.dvm-detail');
  let s = null, E = [];
  const panels = () => {
    SRC.C.clear();
    root.querySelector('#dvm-p1').innerHTML = [['wmp', 'WMP', COL.red, 'USD/t'], ['smp', 'SMP', COL.plum, 'USD/t'], ['whey', 'Whey', COL.slate, 'USD/lb'], ['corn', 'Ngô', COL.green, '¢/bu'], ['soymeal', 'Khô đậu nành', COL.gold, 'USD/t'], ['usdvnd', 'USD/VND', COL.navy, '']].map(([k, l, c, u]) => tile(series(k), l, c, u)).join('');
    bubbles(root.querySelector('#dvm-p2'));
    root.querySelector('#dvm-p3').innerHTML = microcharts(fn(), FSRC); root.querySelector('#dvm-tk').textContent = tk;
  };
  const render = Wd => {
    st.W = Wd; SRC.A.clear(); SRC.B.clear(); Object.keys(TIP).forEach(k => delete TIP[k]);
    const f = fn(), VR = valueRow(f, FSRC); VR.q = f?.q;
    const r = svgFor(Wd, model(), VR); E = r.E; scroll.innerHTML = r.svg; s = scroll.querySelector('svg');
    st.off.forEach(k => s.classList.add('dvm-off-' + k)); panels(); refreshSrc(root); if (st.pin) applyHl(st.pin);
  };
  const width = () => { const cw = Math.floor(scroll.clientWidth || 0); return cw ? Math.min(2200, Math.max(1040, cw)) : 1280; };
  const fitW = () => { if (!root.isConnected || !scroll.clientWidth) return; const w = width(); if (Math.abs(w - st.W) >= 6) render(w); };
  // highlight
  const nb = id => { const set = new Set([id]);
    const addN = x => { E.forEach(e => { if (e.a === x) set.add(e.b); if (e.b === x) set.add(e.a); }); (REL[x] || []).forEach(y => set.add(y)); Object.entries(REL).forEach(([k, v]) => { if (v.includes(x)) set.add(k); }); };
    addN(id); if (id.startsWith('ch_')) { set.add('dist'); addN('dist'); } if (set.has('dist')) CHS.forEach(c => set.add(c)); if (set.has('cons')) ['cu_kids', 'cu_family', 'cu_adult', 'cu_senior', 'cu_abroad'].forEach(c => set.add(c));
    if (id.startsWith('cu_')) { set.add('dist'); CHS.forEach(c => set.add(c)); } return set; };
  const clearHl = () => { if (!s) return; s.classList.remove('dvm-focus'); s.querySelectorAll('.hl').forEach(n => n.classList.remove('hl')); };
  const applyHl = id => { clearHl(); if (!s || !id) return; const set = nb(id); s.classList.add('dvm-focus');
    s.querySelectorAll('[data-id]').forEach(n => n.classList.toggle('hl', set.has(n.dataset.id)));
    s.querySelectorAll('.dvm-e').forEach(e => e.classList.toggle('hl', (set.has(e.dataset.a) && set.has(e.dataset.b)) || (e.dataset.a === id || e.dataset.b === id) || (id.startsWith('cu_') && e.dataset.b === 'cons') || (id.startsWith('ch_') && (e.dataset.a === 'dist' || e.dataset.b === 'dist')))); };
  const nodeOf = el => el.closest?.('[data-id]');
  scroll.addEventListener('mouseover', e => { const n = nodeOf(e.target); if (n && !st.pin) applyHl(n.dataset.id); });
  scroll.addEventListener('mouseleave', () => { if (!st.pin) clearHl(); });
  scroll.addEventListener('click', e => { const n = nodeOf(e.target); if (!n) { st.pin = null; clearHl(); det.innerHTML = `<span class="muted">${GUIDE}</span>`; return; }
    const id = n.dataset.id; st.pin = st.pin === id ? null : id; applyHl(st.pin);
    if (!st.pin) { det.innerHTML = `<span class="muted">${GUIDE}</span>`; return; }
    const o = TIP[n.dataset.tip]; det.innerHTML = o ? detailHtml(o, nb(id)) : `<span class="muted">${GUIDE}</span>`;
    if (SEG_OF[id] && (W().C.market_share?.segments || []).some(x => x.key === SEG_OF[id])) { shareKey = SEG_OF[id]; bubbles(root.querySelector('#dvm-p2')); refreshSrc(root); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && st.pin) { st.pin = null; clearHl(); det.innerHTML = `<span class="muted">${GUIDE}</span>`; } });
  const detailHtml = (o, set) => { const src = o.srcs && !o.src ? o.srcs : (o.src ? [o.src] : []), links = src.filter(x => x && x[0]).map(([n, u]) => u && /^https:\/\//.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>` : esc(n)).join('; ');
    const rel = [...set].map(x => s.querySelector(`[data-id="${x}"] .dvm-t`)?.textContent).filter(Boolean).slice(1, 9);
    return `<div class="dvm-dh"><b>${esc(o.t)}</b><span>${esc(o.v ?? NA)} ${esc(o.u || '')}${fin(o.yoy) ? ' · ' + sg(o.yoy, 1) + '% svck' : ''}${o.p ? ' · ' + esc(o.p) : ''}</span></div>${o.s ? `<div class="dvm-dl">${esc(o.s)}</div>` : ''}${o.f ? `<div class="dvm-dl">Công thức: ${esc(o.f)}</div>` : ''}${rel.length ? `<div class="dvm-rel">${rel.map(t => `<em>${esc(t)}</em>`).join('')}</div>` : ''}${links ? `<div class="dvm-dl">Nguồn: ${links}${o.d ? ' · ' + esc(TYPE[o.d] || '') : ''}</div>` : ''}`; };
  // điều khiển
  root.querySelectorAll('[data-layer]').forEach(b => b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); on ? st.off.delete(b.dataset.layer) : st.off.add(b.dataset.layer); s?.classList.toggle('dvm-off-' + b.dataset.layer, !on); }));
  root.querySelector('.dvm-reset').addEventListener('click', () => { st.off.clear(); st.pin = null; root.querySelectorAll('[data-layer]').forEach(b => b.setAttribute('aria-pressed', 'true')); Object.keys(FLOW).forEach(k => s?.classList.remove('dvm-off-' + k)); clearHl(); det.innerHTML = `<span class="muted">${GUIDE}</span>`; });
  root.querySelector('.dvm-sel').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (!b) return; tk = b.dataset.t; root.querySelectorAll('.dvm-sel button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); render(st.W || width()); });
  root.querySelector('#dvm-p2').addEventListener('click', e => { const b = e.target.closest('.dvm-tabs button'); if (b) { shareKey = b.dataset.k; bubbles(root.querySelector('#dvm-p2')); refreshSrc(root); } });
  const card = root.closest('.card');
  if (card) { card.querySelectorAll(':scope>.pw-src').forEach(n => n.remove()); if (!card.querySelector(':scope>.dvc-src')) { const sd = document.createElement('div'); sd.className = 'dvc-src'; card.append(sd); } }
  render(width());
  if (window.ResizeObserver) new ResizeObserver(fitW).observe(scroll);
  if (window.IntersectionObserver) new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) fitW(); }).observe(scroll);
  [600, 1800, 4000].forEach(ms => setTimeout(fitW, ms));
  wireTip(root);
}
function refreshSrc(root) {
  const s = (root.closest('.card') || root).querySelector('.dvc-src'); if (!s) return;
  const lab = {A: 'Sơ đồ', B: 'Luồng giá trị', C: 'Panel'};
  s.innerHTML = '<b>Nguồn:</b>' + Object.entries(SRC).map(([k, m]) => m.size ? `<span><em>${lab[k]}</em>${dedupe(m).map(([u, nm]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(String(nm).split(/[;(]/)[0].trim() || u)}</a>`).join('; ')}</span>` : '').join('');
}
function wireTip(root) {
  const box = root.querySelector('.dvc-tip'); let hideT = 0;
  const fill = o => {
    const row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
    const src = o.srcs && !o.src ? o.srcs : (o.src ? [o.src] : []);
    const links = src.filter(x => x && x[0]).map(([n, u]) => u && /^https:\/\//.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>` : esc(n)).join('; ');
    box.innerHTML = `<b>${esc(o.t)}</b><div class="v">${esc(o.v ?? NA)} <i>${esc(o.u || '')}</i>${fin(o.yoy) ? `<span class="${o.yoy >= 0 ? 'up' : 'dn'}"> ${sg(o.yoy, 1)}% svck</span>` : ''}</div><dl>${row('Kỳ', esc(o.p || ''))}${row('Phạm vi', esc(o.s || ''))}${row('Công thức', esc(o.f || ''))}${row('Loại số liệu', esc(TYPE[o.d] || ''))}${row('Nguồn', links)}</dl>`;
  };
  const show = el => {
    clearTimeout(hideT); const o = TIP[el.dataset.tip]; if (!o) return; fill(o); box.hidden = false;
    const r = root.getBoundingClientRect(), e = el.getBoundingClientRect(), bw = box.offsetWidth, bh = box.offsetHeight;
    let x = e.left - r.left + e.width / 2 - bw / 2, y = e.bottom - r.top + 8;
    x = Math.max(4, Math.min(r.width - bw - 4, x)); if (e.bottom + bh + 12 > innerHeight && e.top - r.top - bh - 8 > 0) y = e.top - r.top - bh - 8;
    box.style.left = x + 'px'; box.style.top = y + 'px';
  };
  const hide = () => { hideT = setTimeout(() => { box.hidden = true; }, 160); };
  root.addEventListener('mouseover', e => { const el = e.target.closest('[data-tip]'); if (el && root.contains(el) && el.dataset.tip) show(el); });
  root.addEventListener('mouseout', e => { if (e.target.closest('[data-tip]')) hide(); });
  root.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el && el.dataset.tip) show(el); });
  root.addEventListener('focusout', hide);
  box.addEventListener('mouseenter', () => clearTimeout(hideT)); box.addEventListener('mouseleave', hide);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') box.hidden = true; });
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
