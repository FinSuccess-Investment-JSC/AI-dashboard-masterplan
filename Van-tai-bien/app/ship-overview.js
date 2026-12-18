/* Vận tải biển · Tổng quan ngành › 00 Bản đồ ngành (01/12/2026, prompt "Redesign tab Tổng quan" của người dùng).
   Bốn thẻ, chỉ sơ đồ + nhãn ngắn, không đoạn văn:
     vt-80 Chuỗi giá trị (swimlane 5 khâu × 3 phân khúc) · vt-81 Mô hình khai thác tàu (3 sơ đồ giao dịch + ma trận chi phí)
     vt-82 Hệ thống biến số (4 cột; giá trị + sparkline chỉ khi trang đã nạp chuỗi đó, không thì chỉ tên)
     vt-83 Bản đồ đội tàu niêm yết (ma trận heatmap + 3 biểu đồ quy mô + bảng từng tàu; dữ liệu window.SHIP_FLEET từ data/ship-fleet.js,
           build bằng scripts/build_ship_fleet.py từ data/shipping/fleet.json — mỗi số có nguồn; ô thiếu để trống, không coi là 0).
   Thẻ dựng ngay khi DOM sẵn; app/ship-frame.js dời thẻ (không nhân bản) vào các mục 0.1–0.4. Giao diện: app/ship-overview.css. */
(() => {
'use strict';
if (document.body?.dataset.sector !== 'shipping') return;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '';
const COL = {tank: '#0D9488', bulk: '#B48A39', cont: '#537AC4'};
const YEAR = 2026;

/* ---------- Icon SVG đơn giản ---------- */
const I = {
  cargo: '<path d="M4 9h16v10H4z"/><path d="M4 9l3-4h10l3 4M10 13h4"/>',
  port: '<path d="M6 20V6l6-3v17M12 8h6v12M3 20h18M9 9h.01M9 13h.01"/>',
  ship: '<path d="M3 15l2 5h14l2-5H3z"/><path d="M6 15V9h12v6M10 9V5h4v4"/>',
  plant: '<path d="M3 20V10l5 3V10l5 3V6h3v14z"/><path d="M3 20h18M18 20V4h2v16"/>',
  owner: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
};
const icon = (k, c) => `<svg class="vo-ic" viewBox="0 0 24 24" fill="none" stroke="${c || 'currentColor'}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

/* ---------- Danh mục phân khúc dùng chung ---------- */
// Cột ma trận đội tàu; grp = luồng chuỗi giá trị / màu.
const SEG = [
  {k: 'crude', t: 'Dầu thô', grp: 'tank'}, {k: 'product', t: 'Xăng dầu', grp: 'tank'}, {k: 'chemical', t: 'Hóa chất', grp: 'tank'},
  {k: 'lpg', t: 'LPG', grp: 'tank'}, {k: 'bulk', t: 'Hàng rời', grp: 'bulk'}, {k: 'container', t: 'Container', grp: 'cont'},
];
const SEGT = Object.fromEntries(SEG.map(s => [s.k, s]));
const FLEET = () => window.SHIP_FLEET || null;
// Mã có tàu ở từng nhóm (theo dữ liệu đội tàu đã xác minh); chưa có dữ liệu thì dùng danh sách gốc của prompt.
const LANE_FALLBACK = {tank: ['PVT', 'PVP', 'VTO', 'VIP', 'GSP'], bulk: ['PVT', 'VOS', 'VNA'], cont: ['HAH', 'VOS']};
const ORDER = ['PVT', 'PVP', 'VTO', 'VIP', 'GSP', 'VOS', 'VNA', 'HAH'];
function laneTickers(grp) {
  const F = FLEET(); if (!F) return LANE_FALLBACK[grp];
  const set = new Set();
  (F.cells || []).forEach(c => { if (fin(c.value) && c.value > 0 && SEGT[c.segment]?.grp === grp) set.add(c.ticker); });
  const out = [...set].sort((a, b) => (ORDER.indexOf(a) + 99) % 99 - (ORDER.indexOf(b) + 99) % 99);
  return out.length ? out : LANE_FALLBACK[grp];
}
const tag = (t, c) => `<a class="vo-tk" href="#vt-ov-fleet" data-tk="${esc(t)}" style="--c:${c}">${esc(t)}</a>`;

/* ================= MODULE 01 · CHUỖI GIÁ TRỊ ================= */
function chain() {
  const lanes = [
    {g: 'tank', n: 'Tàu dầu & khí', ship: 'Tanker · Gas Carrier', src: 'Dầu thô · xăng dầu · LPG · hóa chất', p1: 'Kho cảng dầu khí', p2: 'Kho cảng dầu khí', cus: 'Lọc dầu · hóa chất · phân phối'},
    {g: 'bulk', n: 'Tàu hàng rời', ship: 'Bulk Carrier', src: 'Than · quặng · ngũ cốc · phân bón', p1: 'Cảng hàng rời', p2: 'Cảng hàng rời', cus: 'Nhiệt điện · thép · xi măng · chế biến'},
    {g: 'cont', n: 'Tàu container', ship: 'Container Ship', src: 'Hàng tiêu dùng · công nghiệp · XNK', p1: 'Cảng container · ICD', p2: 'Cảng container · ICD', cus: 'Nhập khẩu · phân phối · sản xuất'},
  ];
  const head = [['cargo', 'Nguồn hàng'], ['port', 'Cảng xuất phát'], ['ship', 'Vận tải biển'], ['port', 'Cảng đích'], ['plant', 'Khách hàng']];
  const hd = `<div class="vo-ch-row vo-ch-head">${head.map(([k, t], i) => `<div class="vo-ch-h${i === 2 ? ' is-ship' : ''}">${icon(k)}<span>${t}</span></div>`).join('')}</div>`;
  const rows = lanes.map(L => {
    const c = COL[L.g], arr = `<i class="vo-arr" style="--c:${c}" aria-hidden="true"></i>`;
    const cell = (txt, cls = '') => `<div class="vo-ch-c ${cls}" style="--c:${c}">${txt}</div>`;
    return `<div class="vo-ch-row vo-lane" style="--c:${c}">
${cell(`<span class="vo-ch-lane">${L.n}</span><b>${L.src}</b>`, 'is-src')}${arr}
${cell(`<b>${L.p1}</b>`)}${arr}
${cell(`<span class="vo-ch-type">${icon('ship', c)}${L.ship}</span><span class="vo-tks">${laneTickers(L.g).map(t => tag(t, c)).join('')}</span>`, 'is-ship')}${arr}
${cell(`<b>${L.p2}</b>`)}${arr}
${cell(`<b>${L.cus}</b>`)}
</div>`;
  }).join('');
  return `<div class="vo-chain">${hd}${rows}</div>`;
}

/* ================= MODULE 02 · MÔ HÌNH KHAI THÁC ================= */
function models() {
  const M = [
    {k: 'tc', t: 'Time Charter', vi: 'Cho thuê định hạn', a: ['owner', 'Bên thuê tàu'], b: ['ship', 'Chủ tàu'], pay: 'USD/ngày', back: 'Tàu + thuyền viên',
      f: ['Doanh thu', 'Giá thuê/ngày', 'Số ngày thuê']},
    {k: 'vc', t: 'Voyage Charter', vi: 'Thuê theo chuyến', a: ['box', 'Chủ hàng'], b: ['ship', 'Chủ tàu'], pay: 'USD/tấn · USD/chuyến', back: 'Chở lô hàng',
      f: ['Doanh thu', 'Cước/tấn', 'Khối lượng hàng'], alt: 'hoặc giá trọn chuyến theo hợp đồng'},
    {k: 'ln', t: 'Liner Shipping', vi: 'Khai thác tuyến', a: ['box', 'Chủ hàng · Forwarder'], b: ['ship', 'Hãng vận tải'], pay: 'USD/TEU', back: 'Chỗ trên tàu (TEU)',
      f: ['Doanh thu cước', 'Cước/TEU', 'TEU vận chuyển'], alt: 'tàu sở hữu hoặc tàu thuê'},
  ];
  const card = m => `<div class="vo-md">
<div class="vo-md-h"><b>${m.t}</b><span>${m.vi}</span></div>
<div class="vo-md-flow">
  <div class="vo-node">${icon(m.a[0])}<span>${m.a[1]}</span></div>
  <div class="vo-link"><span class="vo-pay">${m.pay}</span><i class="vo-line is-pay"></i><i class="vo-line is-back"></i><span class="vo-back">${m.back}</span></div>
  <div class="vo-node is-recv">${icon(m.b[0])}<span>${m.b[1]}</span></div>
</div>
<div class="vo-fx"><b>${m.f[0]}</b><em>=</em><span>${m.f[1]}</span><em>×</em><span>${m.f[2]}</span></div>
${m.alt ? `<div class="vo-fx-alt">${m.alt}</div>` : ''}
</div>`;
  // Ma trận chi phí: 0 = chủ tàu/chủ sở hữu, 1 = bên thuê/hãng khai thác. tip = khác biệt thường gặp theo hợp đồng.
  const W = ['Chủ tàu', ['Bên thuê', 'Chủ hàng', 'Hãng khai thác']];
  const C = [
    ['Nhiên liệu', [1, 'Bên thuê mua nhiên liệu suốt kỳ thuê'], [0, 'Chủ tàu tính vào cước chuyến'], [1, 'Hãng khai thác; phụ phí nhiên liệu (BAF) thu thêm của chủ hàng']],
    ['Phí cảng', [1, ''], [0, 'Phí bốc dỡ có thể do chủ hàng chịu theo điều khoản FIO'], [1, '']],
    ['Thuyền viên', [0, 'Thuê tàu trần: bên thuê chịu'], [0, ''], [0, 'Hãng dùng tàu sở hữu thì hãng là chủ tàu']],
    ['Bảo dưỡng', [0, 'Thuê tàu trần: bên thuê chịu'], [0, ''], [0, '']],
    ['Bảo hiểm thân tàu', [0, 'Thuê tàu trần: bên thuê chịu'], [0, ''], [0, '']],
    ['Khấu hao tàu', [0, ''], [0, ''], [0, 'Chủ sở hữu tàu; hãng thuê tàu trả tiền thuê thay khấu hao']],
  ];
  const th = M.map((m, j) => `<th colspan="2" class="vo-cm-g">${m.t}</th>`).join('');
  const th2 = M.map((m, j) => `<th class="vo-cm-p is-a">${W[0]}</th><th class="vo-cm-p is-b">${W[1][j]}</th>`).join('');
  const tb = C.map(([name, ...cells]) => `<tr><th scope="row">${name}</th>${cells.map(([w, tip]) => [0, 1].map(s =>
    `<td class="${s === w ? `is-on ${s ? 'is-b' : 'is-a'}` : ''}"${s === w && tip ? ` data-tip="${esc(tip)}" tabindex="0"` : ''}>${s === w ? `<span class="vo-tick">✓</span>${tip ? '<sup>i</sup>' : ''}` : ''}</td>`).join('')).join('')}</tr>`).join('');
  return `<div class="vo-models">${M.map(card).join('')}</div>
<div class="vo-cm-wrap"><table class="vo-cm" data-no-fold><thead><tr><th rowspan="2" class="vo-cm-k">Chi phí</th>${th}</tr><tr>${th2}</tr></thead><tbody>${tb}</tbody></table>
<div class="vo-cm-leg"><span><i class="is-a"></i>Chủ tàu · chủ sở hữu</span><span><i class="is-b"></i>Bên thuê · hãng khai thác</span><span><sup>i</sup> khác theo hợp đồng</span></div></div>`;
}

/* ================= MODULE 03 · BIẾN SỐ ================= */
const SP = () => window.SHIPPING_PUBLIC?.blocks || {}, SD = () => window.SHIPPING_DAILY || {};
const pts = r => (Array.isArray(r) ? r : []).map(x => Array.isArray(x) ? {date: x[0], value: x[1]} : x).filter(x => x && x.date && fin(x.value));
const fmtD = (iso, k) => !iso ? '' : k === 'm' ? `T${+iso.slice(5, 7)}/${iso.slice(0, 4)}` : `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
function spark(r, c) {
  const v = r.map(x => x.value); if (v.length < 3) return '';
  const lo = Math.min(...v), hi = Math.max(...v), w = 84, h = 22, sp = hi - lo || 1;
  const p = v.map((y, i) => `${(i / (v.length - 1) * w).toFixed(1)},${(h - 2 - (y - lo) / sp * (h - 4)).toFixed(1)}`).join(' ');
  const last = p.split(' ').at(-1).split(',');
  return `<svg class="vo-sp" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${p}" fill="none" stroke="${c}" stroke-width="1.4" vector-effect="non-scaling-stroke"/><circle cx="${last[0]}" cy="${last[1]}" r="2" fill="${c}"/></svg>`;
}
// get() → {r: chuỗi, unit, k: 'd'|'m', d: số lẻ, sub: nguồn ngắn}. Không có chuỗi → chỉ tên.
const ser = (o, n, k, d, sub, unit) => () => { const r = pts(o?.records).slice(-n); return r.length ? {r, unit: unit || o.unit, k, d, sub} : null; };
function drivers() {
  const COM = () => SP().commodity?.series || {}, MAC = () => SP().macro?.series || {}, FE = () => SP().fearnleys?.series || {};
  const td3c = () => { const x = (SD().tce?.routes || []).find(r => r.code === 'TD3C'); return x ? {records: x.records, unit: 'USD/ngày'} : null; };
  const G = [
    {t: 'Cầu', en: 'Demand', c: '#2938A8', items: [
      {n: 'Khối lượng hàng', get: () => ser(MAC().sea_freight, 24, 'm', 0, 'Việt Nam, đường biển')(), go: '#vt-q-sea'},
      {n: 'Khoảng cách vận chuyển'}, {n: 'Tấn-dặm'}, {n: 'Sản lượng TEU'}, {n: 'Công suất sử dụng'}]},
    {t: 'Cung', en: 'Supply', c: '#0E7490', items: [
      {n: 'Quy mô đội tàu', go: '#vt-q-sdtanker'}, {n: 'Orderbook', go: '#vt-ov-orderbook'}, {n: 'Tàu bàn giao'}, {n: 'Tàu phá dỡ'}, {n: 'Tốc độ tàu'}]},
    {t: 'Cước', en: 'Freight', c: '#7C3AED', items: [
      {n: 'BDI', get: () => ser({records: SD().bdi?.records, unit: 'điểm'}, 120, 'd', 0, 'Baltic')(), go: '#vt-q-bdi'},
      {n: 'BDTI / BCTI', get: () => { const a = ser(COM().bdti, 60, 'd', 0, 'Baltic')(), b = ser(COM().bcti, 60, 'd', 0)(); return a ? {...a, v2: b?.r.at(-1)?.value} : null; }, go: '#vt-q-bdti'},
      {n: 'SCFI / CCFI'}, {n: 'HARPEX'},
      {n: 'TCE', get: () => { const x = td3c(); return x ? ser(x, 20, 'd', 0, 'VLCC TD3C')() : null; }, go: '#vt-q-tce'}]},
    {t: 'Chi phí', en: 'Cost', c: '#B45309', items: [
      {n: 'VLSFO'},
      {n: 'HSFO', get: () => ser(COM().fuel_oil_cn, 24, 'd', 0, 'SHFE')(), go: '#vt-q-fuel'},
      {n: 'Giá tàu mới', get: () => ser(FE().nb_vlcc, 30, 'd', 0, 'VLCC · Fearnleys')(), go: '#vt-q-shipprice'},
      {n: 'Giá tàu cũ', get: () => ser(FE().sh5_mr, 30, 'd', 0, 'MR 5 tuổi · Fearnleys · chuỗi dừng 23/10/2026 (PDF không có giá MR cũ)')(), go: '#vt-q-mrprice'},
      {n: 'Lãi suất, USD'}]},
  ];
  const row = (it, c) => {
    let x = null; try { x = it.get?.() || null; } catch (_) {}
    const L = x?.r.at(-1);
    const val = L ? `<span class="vo-dv"><b>${nf(L.value, x.d)}${fin(x.v2) ? ` · ${nf(x.v2, x.d)}` : ''}</b><small>${esc(x.unit || '')}</small></span><span class="vo-dm">${esc([x.sub, fmtD(L.date, x.k)].filter(Boolean).join(' · '))}</span>` : '';
    const goOk = !!it.go && (!document.body.dataset.shipFrame || !!document.getElementById(it.go.slice(1)));
    const inner = `<span class="vo-dn">${esc(it.n)}</span>${val}${x ? spark(x.r, c) : ''}`;
    return it.go && goOk ? `<a class="vo-di${L ? ' has-v' : ''}" href="${it.go}">${inner}</a>` : `<div class="vo-di${L ? ' has-v' : ''}">${inner}</div>`;
  };
  return `<div class="vo-drv">${G.map(g => `<div class="vo-dc" style="--c:${g.c}"><div class="vo-dc-h"><b>${g.t}</b><span>${g.en}</span></div>${g.items.map(it => row(it, g.c)).join('')}</div>`).join('')}</div>`;
}

/* ================= MODULE 04 · ĐỘI TÀU NIÊM YẾT ================= */
const OWN = {owned: 'Sở hữu', bareboat_in: 'Thuê trần', time_charter_in: 'Thuê định hạn', jv: 'Liên doanh', managed: 'Quản lý hộ'};
const isOwned = o => o === 'owned';
const BULK = [['Handysize', 0, 40000], ['Handymax / Supramax', 40000, 60000], ['Ultramax', 60000, 65000], ['Panamax / Kamsarmax', 65000, 100000], ['Capesize', 100000, 1e9]];
const TEU = [['Dưới 1.000 TEU', 0, 1000], ['1.000–1.999 TEU', 1000, 2000], ['2.000–2.999 TEU', 2000, 3000], ['3.000–4.999 TEU', 3000, 5000], ['Từ 5.000 TEU', 5000, 1e9]];
const band = (B, x) => fin(x) ? B.find(([, a, b]) => x >= a && x < b)?.[0] : null;
const st = {tk: '', seg: '', age: '', own: ''};
function fleetModel() {
  const F = FLEET(); if (!F) return null;
  const V = (F.vessels || []).filter(v => SEGT[v.segment]);
  // Ô ma trận: đúng con số đã chọn trong data/shipping/fleet.json › cells (phạm vi ghi rõ), không tự cộng các dòng counts chồng phạm vi.
  const cell = new Map(); (F.cells || []).forEach(c => { if (SEGT[c.segment] && fin(c.value)) cell.set(c.ticker + '|' + c.segment, c); });
  const tks = [...new Set([...(F.companies || []).map(c => c.ticker), ...(F.cells || []).map(c => c.ticker)])].sort((a, b) => (ORDER.indexOf(a) + 99) % 99 - (ORDER.indexOf(b) + 99) % 99);
  return {F, V, cell, tks};
}
function heat(n, max, c) { if (!fin(n)) return ''; const a = max ? .14 + .72 * n / max : .14; return `background:color-mix(in srgb, ${c} ${Math.round(a * 100)}%, transparent)!important;${a > .66 ? '--vo-fc:#fff;' : ''}`; }
function matrix(M) {
  let max = 0; M.cell.forEach(c => { max = Math.max(max, c.value); });
  const co = t => (M.F.companies || []).find(c => c.ticker === t) || {};
  const head = `<tr><th class="vo-fm-k">Doanh nghiệp</th>${SEG.map(s => `<th><button type="button" class="vo-fm-seg" data-seg="${s.k}" style="--c:${COL[s.grp]}">${s.t}</button></th>`).join('')}</tr>`;
  const body = M.tks.map(t => `<tr><th scope="row"><button type="button" class="vo-fm-tk" data-tk="${t}">${t}</button>${co(t).label ? `<small>${esc(co(t).label)}</small>` : ''}</th>${SEG.map(s => {
    const c = M.cell.get(t + '|' + s.k); if (!c) return '<td></td>';
    const tip = [`${t} · ${s.t}: ${c.value} tàu`, c.jv ? `+${c.jv} liên doanh` : '', c.scope, c.as_of, c.note].filter(Boolean).join(' · ');
    const derived = /tự trừ|gồm thuê/.test(c.scope || '');
    return `<td class="has-v" style="${heat(c.value, max, COL[s.grp])}"><button type="button" class="vo-fm-c${derived ? ' is-cnt' : ''}" data-tk="${t}" data-seg="${s.k}" title="${esc(tip)}">${c.value}${c.jv ? `<span class="vo-jv">+${c.jv}</span>` : ''}</button></td>`;
  }).join('')}</tr>`).join('');
  return `<div class="vo-fm-wrap"><table class="vo-fm" data-no-fold><thead>${head}</thead><tbody>${body}</tbody></table></div>
<div class="vo-fm-leg"><span><i class="is-full"></i>sở hữu</span><span><i class="is-cnt"></i>nghiêng: tự trừ mẹ – con hoặc gồm tàu thuê</span><span><b>+2</b> tàu liên doanh</span><span>ô trống: chưa có số xác minh</span></div>`;
}
// Quy mô theo phân khúc của từng mã: cộng từng tàu khi danh sách đủ (số tàu khớp ô ma trận, mọi tàu có số); không thì tổng công bố ở ô (cells.dwt/teu); còn lại bỏ trống.
function segSize(M, t, seg, metric) {
  const c = M.cell.get(t + '|' + seg); if (!c) return null;
  const vs = M.V.filter(v => v.owner_ticker === t && v.segment === seg && (seg !== 'container' || v.ownership !== 'jv'));
  if (vs.length === c.value && vs.every(v => fin(v[metric]))) return {vs, sum: vs.reduce((a, v) => a + v[metric], 0)};
  if (fin(c[metric])) return {vs: null, sum: c[metric]};
  // Danh sách tàu đủ số nhưng lệch phạm vi với ô (vd HAH: bảng BSC gồm tàu liên doanh, liên kết): vẽ theo danh sách, tàu liên doanh tách màu.
  const all = M.V.filter(v => v.owner_ticker === t && v.segment === seg);
  if (all.length && all.every(v => fin(v[metric]))) return {vs: all, sum: all.reduce((a, v) => a + v[metric], 0), list: true};
  return null;
}
// Thanh ngang xếp chồng, mỗi doanh nghiệp một thanh. part(t) → [[nhãn, giá trị]].
function bars(M, title, unit, part, c, keys) {
  const rows = [], miss = [];
  M.tks.forEach(t => { const p = part(t); if (p === undefined) return; if (!p) { miss.push(t); return; } rows.push({t, p, sum: p.reduce((a, x) => a + x[1], 0)}); });
  if (!rows.length) return '';
  rows.sort((a, b) => b.sum - a.sum);
  const cls = keys.filter(k => rows.some(r => r.p.some(x => x[0] === k && x[1])));
  const shade = k => { const i = cls.indexOf(k); return `color-mix(in srgb, ${c} ${Math.round(100 - i * (62 / Math.max(1, cls.length - 1)))}%, #fff)`; };
  const mx = Math.max(...rows.map(r => r.sum));
  return `<div class="vo-bc"><div class="vo-bc-h"><b>${title}</b><span>${unit}</span></div>
${rows.map(r => `<div class="vo-bc-r"><button type="button" class="vo-bc-t" data-tk="${r.t}">${r.t}</button><div class="vo-bc-bar">${cls.map(k => { const v = r.p.filter(x => x[0] === k).reduce((a, x) => a + x[1], 0); return v ? `<i style="width:${(v / mx * 100).toFixed(2)}%;background:${shade(k)}" title="${esc(k)}: ${nf(v)} ${unit}"></i>` : ''; }).join('')}</div><span class="vo-bc-v">${nf(r.sum)}</span></div>`).join('')}
<div class="vo-bc-leg">${cls.map(k => `<span><i style="background:${shade(k)}"></i>${esc(k)}</span>`).join('')}${miss.length ? `<span class="vo-bc-miss">chưa có số ${unit}: ${miss.join(', ')}</span>` : ''}</div></div>`;
}
function charts(M) {
  const has = (t, segs) => segs.some(s => M.cell.has(t + '|' + s));
  // Tàu dầu & khí: DWT theo loại (CBM tàu LPG chưa đủ số từng tàu nên dùng DWT cho cả nhóm).
  const T = ['crude', 'product', 'chemical', 'lpg'];
  const tank = t => { if (!has(t, T)) return undefined; const p = []; for (const s of T) { if (!M.cell.has(t + '|' + s)) continue; const z = segSize(M, t, s, 'dwt'); if (!z) return null; p.push([SEGT[s].t, z.sum]); } return p; };
  const banded = (seg, metric, bandOf) => t => { if (!has(t, [seg])) return undefined; const z = segSize(M, t, seg, metric); if (!z) return null; return z.vs ? z.vs.map(v => [v.ownership === 'jv' ? 'Liên doanh, liên kết' : bandOf(v), v[metric]]) : [['Chưa tách cỡ', z.sum]]; };
  const html = [
    bars(M, 'Tàu dầu & khí', 'DWT', tank, COL.tank, T.map(s => SEGT[s].t)),
    bars(M, 'Tàu hàng rời', 'DWT', banded('bulk', 'dwt', v => band(BULK, v.dwt)), COL.bulk, [...BULK.map(b => b[0]), 'Chưa tách cỡ']),
    bars(M, 'Tàu container', 'TEU', banded('container', 'teu', v => band(TEU, v.teu)), COL.cont, [...TEU.map(b => b[0]), 'Liên doanh, liên kết', 'Chưa tách cỡ']),
  ].filter(Boolean);
  return html.length ? `<div class="vo-bcs">${html.join('')}</div>` : '';
}
function filters(M) {
  const opt = (k, list, all) => `<label><span>${all}</span><select data-f="${k}"><option value="">Tất cả</option>${list.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
  return `<div class="vo-ff">${opt('tk', M.tks.filter(t => M.V.some(v => v.owner_ticker === t)).map(t => [t, t]), 'Doanh nghiệp')}${opt('seg', SEG.filter(s => M.V.some(v => v.segment === s.k)).map(s => [s.k, s.t]), 'Phân khúc')}${opt('age', [['0', 'Dưới 10 năm'], ['10', '10–19 năm'], ['20', 'Từ 20 năm']], 'Tuổi tàu')}${opt('own', [['own', 'Sở hữu'], ['in', 'Thuê, liên doanh, quản lý']], 'Hình thức')}</div>`;
}
function table(M) {
  const age = v => fin(v.built) ? YEAR - v.built : null;
  const rows = M.V.filter(v => (!st.tk || v.owner_ticker === st.tk) && (!st.seg || st.seg.split(',').includes(v.segment)) &&
    (!st.age || (fin(age(v)) && (st.age === '0' ? age(v) < 10 : st.age === '10' ? age(v) >= 10 && age(v) < 20 : age(v) >= 20))) &&
    (!st.own || (st.own === 'own' ? isOwned(v.ownership) : !isOwned(v.ownership))));
  const box = $('#voFleetTable'); if (!box) return;
  const on = st.tk || st.seg || st.age || st.own;
  box.hidden = !on; if (!on) return;
  const hd = ['Tên tàu', 'Doanh nghiệp', 'Loại tàu', 'Năm đóng', 'Tuổi tàu', 'DWT', 'TEU', 'CBM', 'Hình thức khai thác'];
  if (!rows.length) { box.innerHTML = `<div class="vo-ft-h"><b>${esc(st.tk || '')} · chưa có danh sách từng tàu đã xác minh</b><button type="button" class="vo-ft-x">Bỏ lọc</button></div>`; return; }
  box.innerHTML = `<div class="vo-ft-h"><b>${rows.length} tàu</b><button type="button" class="vo-ft-x">Bỏ lọc</button></div><div class="vo-ft-wrap"><table class="vo-ft"><thead><tr>${hd.map((h, i) => `<th${i > 2 && i < 8 ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(v => `<tr><td>${esc(v.name)}</td><td>${esc(v.owner_ticker)}</td><td><i class="vo-dot" style="background:${COL[SEGT[v.segment].grp]}"></i>${esc(SEGT[v.segment].t)}${v.class ? ` · ${esc(v.class)}` : ''}</td><td class="num">${v.built || ''}</td><td class="num">${fin(age(v)) ? age(v) : ''}</td><td class="num">${nf(v.dwt)}</td><td class="num">${nf(v.teu)}</td><td class="num">${nf(v.cbm)}</td><td>${esc(OWN[v.ownership] || v.ownership || '')}</td></tr>`).join('')}</tbody></table></div>`;
}
function syncFilters() { $$('.vo-ff select').forEach(s => { const k = s.dataset.f; const v = k === 'seg' && st.seg.includes(',') ? '' : st[k]; if ([...s.options].some(o => o.value === v)) s.value = v; }); }
function fleet() {
  const M = fleetModel();
  if (!M || !M.tks.length) return null;
  const F = M.F;
  return {html: `${matrix(M)}${charts(M)}${M.V.length ? filters(M) + '<div id="voFleetTable" class="vo-ft-box" data-no-fold hidden></div>' : ''}`, M,
    src: `Nguồn: ${F.source_short || 'Báo cáo thường niên, công bố thông tin doanh nghiệp'} · cập nhật ${F.updated_vi || F.updated || ''}`};
}
function wireFleet(card, M) {
  const set = (o) => { Object.assign(st, o); syncFilters(); table(M); $$('.vo-fm-c, .vo-fm-tk, .vo-fm-seg', card).forEach(b => b.classList.toggle('is-sel', (!b.dataset.tk || b.dataset.tk === st.tk) && (!b.dataset.seg || b.dataset.seg === st.seg) && (b.dataset.tk ? !!st.tk : true) && (b.dataset.seg ? !!st.seg : true))); };
  card.addEventListener('click', e => {
    const b = e.target.closest('.vo-fm-c, .vo-fm-tk, .vo-fm-seg, .vo-bc-t, .vo-ft-x'); if (!b) return;
    if (b.matches('.vo-ft-x')) return set({tk: '', seg: '', age: '', own: ''});
    if (b.matches('.vo-bc-t')) return set({tk: b.dataset.tk, seg: ''});
    set({tk: b.dataset.tk || (b.matches('.vo-fm-seg') ? '' : st.tk), seg: b.dataset.seg || (b.matches('.vo-fm-tk') ? '' : st.seg)});
    $('#voFleetTable')?.scrollIntoView({behavior: 'smooth', block: 'nearest'});
  });
  card.addEventListener('change', e => { const s = e.target.closest('.vo-ff select'); if (s) set({[s.dataset.f]: s.value}); });
  // Mã cổ phiếu ở chuỗi giá trị: mở bảng tàu của mã đó.
  document.addEventListener('click', e => { const a = e.target.closest('.vo-tk'); if (!a) return; setTimeout(() => set({tk: a.dataset.tk, seg: ''}), 200); });
}

/* ---------- Dựng ---------- */
function fill(id, html) { const c = $(`[data-block-id="${id}"] .vo-host`); if (c && html) c.innerHTML = html; return c; }
function build() {
  fill('vt-80', chain());
  fill('vt-81', models());
  fill('vt-82', drivers());
  const f = fleet(), host = $('[data-block-id="vt-83"] .vo-host');
  if (host && f) { host.innerHTML = f.html; wireFleet(host, f.M); const s = document.createElement('div'); s.className = 'pw-src'; s.textContent = f.src; host.parentElement.append(s); }
  else $('[data-block-id="vt-83"]')?.remove();  // chưa có dữ liệu đội tàu: không để thẻ trống
}
// Dựng lại cột biến số sau khi khung dời thẻ (link chỉ giữ khi đích tồn tại).
window.addEventListener('ship:frame', () => { const c = $('[data-block-id="vt-82"] .vo-host'); if (c) c.innerHTML = drivers(); });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
window.ShipOverview = {rebuild: build};
})();
