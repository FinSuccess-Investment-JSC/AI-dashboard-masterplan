/* Cá tra · Tổng quan ngành › Bản đồ ngành › "Chuỗi giá trị và vị trí doanh nghiệp niêm yết" (ts-01), thiết kế lại 04/12/2026 theo yêu cầu người dùng.
   Thay sơ đồ ValueChain.draw cũ bằng: 4 cột (Đầu vào · Nuôi trồng · Chế biến · Thị trường) dựng bằng CSS Grid, đường nối là SVG phủ lên và tự tính lại khi đổi cỡ.
   - Dòng chính (navy): vùng nuôi → nhà máy → xuất khẩu. Đầu vào và phụ phẩm (teal). Thu mua ngoài và nội địa (xám). Không có độ dày luồng theo tỷ trọng.
   - Chỉ hiển thị số có nguồn: giá tuần/tháng từ window.PANG_CHAIN, kim ngạch theo thị trường từ window.PANG_EXPORT (VASEP/Hải quan),
     thông tin doanh nghiệp từ data/pangasius/company_notes.json và data/seafood/evidence.json (BCTN 2025, Shinhan). Các tỷ lệ 84/10/3 và 97/3/1/2 (FinSuccess ước tính, chưa có nguồn xác thực) đã bỏ. */
(() => {
'use strict';
if (document.body.dataset.seafoodLine !== 'pang') return;
const card = document.querySelector('[data-block-id="ts-01"]');
if (!card) return;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = Number.isFinite;
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const dmy = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';

const IC = {
  feed: '<path d="M6 8l1-4h10l1 4"/><path d="M5 8h14l-1 12H6z"/><path d="M9 13h6"/>',
  fry: '<path d="M3 12c3-4 8-5 12-3l5-3v12l-5-3c-4 2-9 1-12-3z"/><circle cx="8" cy="11" r=".8"/>',
  lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M8 15h8"/>',
  factory: '<path d="M3 21V11l5 3v-3l5 3V5h3v16zM3 21h18M18 21V9h3v12"/>',
  truck: '<path d="M2 7h11v9H2zM13 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  ship: '<path d="M3 15l2 5h14l2-5zM6 15V9h12v6M12 9V4M9 6h6"/>',
  home: '<path d="M3 11l9-7 9 7v10H3zM9 21v-6h6v6"/>',
  loop: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',
  pond: '<path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>',
  home2: '<path d="M4 11l8-6 8 6M6 10v9h12v-9"/>',
  store: '<path d="M4 10h16l-1-5H5zM5 10v10h14V10M9 20v-5h6v5"/>',
  food: '<path d="M6 3v7a2 2 0 0 0 2 2v9M10 3v7M8 3v7M17 3c-2 2-2 6 0 8v10"/>',
  dist: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>'
};
const ic = (k, c = '') => `<svg class="pvc-ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

/* ---------- Dữ liệu có nguồn ---------- */
const PC = window.PANG_CHAIN?.blocks || {}, WK = PC.weekly?.weeks || [], WS = PC.weekly?.series || {}, MS = PC.monthly?.months || [];
function lastWeek(key) {
  const a = WS[key] || []; let i = a.length - 1; while (i >= 0 && !fin(a[i])) i--;
  if (i < 0) return null;
  const p = i >= 52 ? a[i - 52] : null;
  return {v: a[i], date: WK[i], yoy: fin(p) && p ? (a[i] / p - 1) * 100 : null};
}
function usFillet() {
  const V = PC.monthly?.us_fillet_usd || [], Q = PC.monthly?.us_fillet_kg || []; let i = V.length - 1;
  while (i >= 0 && !(fin(V[i]) && Q[i])) i--;
  return i < 0 ? null : {v: V[i] / Q[i], m: MS[i]};
}
const mLabel = m => m ? 'T' + Number(m.slice(5, 7)) + '/' + m.slice(0, 4) : '';
function output() {
  const R = PC.output?.rows || [], L = R.at(-1);
  return L ? {t: L[2], yoy: L[3], label: `${L[1]}T/${L[0].slice(0, 4)}`} : null;
}
function markets() {
  const m = (window.PANG_EXPORT?.markets_latest || []).find(x => /T\//.test(x.label || '') && x.total) || (window.PANG_EXPORT?.markets_latest || [])[0];
  if (!m) return null;
  const by = Object.fromEntries(m.rows.map(r => [r[0], r])), tot = m.total;
  const pick = ['USA', 'CHN', 'EU'].map(k => by[k]).filter(Boolean), rest = tot - pick.reduce((s, r) => s + r[2], 0);
  return {label: m.label, total: tot, yoy: m.total_yoy, by, rest, restRows: m.rows.filter(r => !['USA', 'CHN', 'EU'].includes(r[0]))};
}

/* ---------- Doanh nghiệp niêm yết (chỉ thông tin đã có nguồn trong hệ thống) ---------- */
const STAGE_NAME = {feed: 'Thức ăn', fry: 'Con giống', infra: 'Vật tư và hạ tầng', farm: 'Vùng nuôi', plant: 'Nhà máy chế biến', by: 'Tận dụng phụ phẩm', exp: 'Xuất khẩu'};
const SRC_RES = 'Bản nghiên cứu FinSuccess 09/10/2026';
const CO = {
  VHC: {name: 'CTCP Vĩnh Hoàn', stages: ['feed', 'fry', 'farm', 'plant', 'by', 'exp'], rows: [
    ['Phạm vi', 'Khép kín từ giống, thức ăn, nuôi đến chế biến; thêm collagen', SRC_RES],
    ['Tự chủ nguyên liệu', 'Tự nuôi phần lớn, chưa có tỷ lệ cụ thể', SRC_RES],
    ['Sản phẩm chủ lực', 'Phi lê cá tra đông lạnh; collagen; thức ăn', SRC_RES],
    ['Xuất khẩu cá tra FY2025', '240 triệu USD', 'BCTN 2025'],
    ['Thị phần XK cá tra, 10T/2024', '14% toàn ngành', 'VASEP']]},
  ANV: {name: 'CTCP Nam Việt (Navico)', stages: ['feed', 'fry', 'farm', 'plant', 'exp'], rows: [
    ['Phạm vi', 'Khép kín từ giống, thức ăn, nuôi đến chế biến', SRC_RES],
    ['Công suất chế biến', '4 nhà máy, thiết kế 1.360 tấn/ngày; sử dụng thực tế 600–700 tấn/ngày', 'Shinhan Securities, Q2/2026'],
    ['Thức ăn', '800.000 tấn/năm', 'Shinhan Securities, Q2/2026'],
    ['Vùng nuôi', '250 ha + 450 ha nuôi công nghệ cao', 'Shinhan Securities, Q2/2026'],
    ['Tự chủ nguyên liệu', 'Tự nuôi phần lớn, chưa có tỷ lệ cụ thể', SRC_RES]]},
  IDI: {name: 'CTCP Đầu tư và Phát triển Đa Quốc Gia I.D.I', stages: ['plant', 'exp'], rows: [
    ['Phạm vi', 'Chế biến và xuất khẩu cá tra; công ty con của ASM', 'Danh sách doanh nghiệp cá tra'],
    ['Sản phẩm chủ lực', 'Phi lê 85%, sản phẩm khác từ cá tra 15% (theo khối lượng)', 'BCTN 2025'],
    ['Xuất khẩu FY2025', '105,8 triệu USD · 48.933 tấn', 'BCTN 2025']]},
  ACL: {name: 'CTCP XNK Thủy sản Cửu Long An Giang', stages: ['feed', 'plant', 'exp'], rows: [
    ['Phạm vi', 'Thức ăn thủy sản và cá tra phi lê đông lạnh', 'BCTC 2025'],
    ['Xuất khẩu FY2025', '44 triệu USD · 21.170 tấn (chưa tách riêng cá tra)', 'BCTN 2025']]}
};

/* ---------- Biến số kinh tế theo khâu ---------- */
const VARS = [
  ['Đầu vào', 'Chi phí nuôi', ['Giá thức ăn', 'Chất lượng con giống', 'Hệ số chuyển đổi thức ăn (FCR)']],
  ['Nuôi trồng', 'Nguồn cung nguyên liệu', ['Giá cá nguyên liệu', 'Sản lượng thu hoạch', 'Mức độ tự chủ vùng nuôi']],
  ['Chế biến', 'Hiệu quả sản xuất', ['Tỷ lệ thu hồi thành phẩm', 'Công suất sử dụng', 'Giá trị thu hồi phụ phẩm']],
  ['Thị trường', 'Sức cầu và giá bán', ['Giá xuất khẩu (ASP)', 'Nhu cầu nhập khẩu', 'Thuế chống bán phá giá và rào cản thương mại']]
];

const FISH = `<svg class="pvc-fish" viewBox="0 0 240 70" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
  <path class="w" d="M6 50c10-5 20-5 30 0s20 5 30 0 20-5 30 0 20 5 30 0 20-5 30 0 20 5 30 0 20-5 30 0 20 5 30 0"/>
  <path class="w w2" d="M6 60c10-5 20-5 30 0s20 5 30 0 20-5 30 0 20 5 30 0 20-5 30 0 20 5 30 0 20-5 30 0 20 5 30 0"/>
  <path class="b" d="M62 30c18-14 56-16 84-3l30-12v32l-30-12c-28 12-66 10-84-5z"/>
  <path class="f" d="M98 18c8-6 20-7 30-4l-4 9z"/>
  <path class="l" d="M64 30c-9 1-16 5-20 9M64 31c-8-1-14-5-17-10"/>
  <circle class="e" cx="76" cy="28" r="2.2"/>
  <path class="g" d="M90 36c16 4 38 4 60-4"/>
</svg>`;

function build() {
  const heading = card.querySelector('h3');
  [...card.children].filter(e => e !== heading).forEach(e => e.remove());
  card.classList.add('value-chain-card');
  const tk = t => `<button type="button" class="pvc-tk" data-tk="${t}">${t}</button>`;
  const mini = (id, icon, name, lines) => `<div class="pvc-n pvc-mini" data-node="${id}" tabindex="0" style="grid-column:1;grid-row:${{feed: 2, fry: 3, infra: 4}[id]}">
      <div class="pvc-t">${ic(icon, 'in')}<span>${name}</span></div><div class="pvc-s">${lines}</div></div>`;
  card.insertAdjacentHTML('beforeend', `<div class="pvc" role="group" aria-label="Chuỗi giá trị ngành cá tra: đầu vào, nuôi trồng, chế biến, thị trường">
    <div class="pvc-scroll value-chain-scroll" tabindex="0" aria-label="Sơ đồ chuỗi giá trị cá tra; có thể cuộn ngang trên màn hình nhỏ"><div class="pvc-wrap">
      <svg class="pvc-svg" aria-hidden="true"></svg>
      ${[['01', 'Đầu vào'], ['02', 'Nuôi trồng'], ['03', 'Chế biến'], ['04', 'Thị trường']].map(([n, t], i) => `<div class="pvc-h" style="grid-column:${i + 1};grid-row:1"><b>${n}</b><span>${t}</span></div>`).join('')}
      ${mini('feed', 'feed', 'Thức ăn', 'Đậu tương, ngô, bột cá<br>Cấu phần chi phí trọng yếu trong nuôi cá tra')}
      ${mini('fry', 'fry', 'Con giống', 'Cá bột, cá giống<br>Ảnh hưởng tỷ lệ sống và tốc độ tăng trưởng')}
      ${mini('infra', 'lab', 'Vật tư và hạ tầng', 'Thuốc thủy sản, xử lý nước, ao nuôi<br>Ảnh hưởng năng suất và chất lượng cá')}
      <div class="pvc-n pvc-farm" data-node="farm" tabindex="0" style="grid-column:2;grid-row:2 / span 3">
        <div class="pvc-art">${FISH}</div>
        <div class="pvc-t">${ic('pond', 'farm')}<span>Vùng nuôi cá tra</span></div>
        <ul class="pvc-grp">
          <li>${ic('home2', 'farm')}<span>Vùng nuôi tự chủ của doanh nghiệp</span></li>
          <li>${ic('link', 'farm')}<span>Hộ nuôi liên kết</span></li>
          <li>${ic('user', 'farm')}<span>Hộ nuôi độc lập</span></li>
        </ul>
      </div>
      <div class="pvc-n pvc-trader" data-node="trader" tabindex="0" style="grid-column:2;grid-row:5">
        <div class="pvc-t">${ic('truck', 'grey')}<span>Thương lái / thu mua ngoài</span></div><div class="pvc-s">Kênh cung cấp nguyên liệu bổ sung</div>
      </div>
      <div class="pvc-n pvc-plant" data-node="plant" tabindex="0" style="grid-column:3;grid-row:2 / span 3">
        <div class="pvc-ph">${ic('factory', 'wht')}<span>Nhà máy chế biến</span></div>
        <div class="pvc-pb">
          <div class="pvc-prod pvc-prod1"><b>Fillet đông lạnh</b><span class="pvc-tag main">Sản phẩm chủ lực</span></div>
          <div class="pvc-prod"><b>Sản phẩm chế biến sâu</b><span class="pvc-tag">Sản phẩm gia tăng giá trị</span></div>
          <div class="pvc-tks"><em>Doanh nghiệp niêm yết</em><span>${Object.keys(CO).map(tk).join('')}</span></div>
        </div>
      </div>
      <div class="pvc-n pvc-by" data-node="by" tabindex="0" style="grid-column:3 / span 2;grid-row:5">
        <div class="pvc-t">${ic('loop', 'in')}<span>Tận dụng phụ phẩm</span></div>
        <div class="pvc-conv"><span class="pvc-chips"><i>Da cá</i><i>Mỡ cá</i><i>Đầu cá</i><i>Xương cá</i></span><span class="pvc-arrow" aria-hidden="true"></span><span class="pvc-chips out"><i>Dầu cá</i><i>Bột cá</i><i>Collagen</i><i>Gelatin</i></span></div>
      </div>
      <div class="pvc-n pvc-exp" data-node="exp" tabindex="0" style="grid-column:4;grid-row:2 / span 2">
        <div class="pvc-t">${ic('ship', 'navy')}<span>Xuất khẩu</span></div>
        <ul class="pvc-mk">
          ${[['USA', 'US', 'Mỹ'], ['CHN', 'CN', 'Trung Quốc'], ['EU', 'EU', 'EU'], ['OTH', '···', 'Các thị trường khác']].map(([k, c, n]) => `<li data-mk="${k}"><i>${c}</i><span>${n}</span></li>`).join('')}
        </ul>
      </div>
      <div class="pvc-n pvc-dom" data-node="dom" tabindex="0" style="grid-column:4;grid-row:4">
        <div class="pvc-t">${ic('home', 'grey')}<span>Nội địa</span></div>
        <ul class="pvc-dl"><li>${ic('dist', 'grey')}<span>Nhà phân phối</span></li><li>${ic('store', 'grey')}<span>Bán lẻ</span></li><li>${ic('food', 'grey')}<span>Dịch vụ ăn uống</span></li></ul>
      </div>
      <div class="pvc-vt" style="grid-column:1 / -1;grid-row:6">Biến số kinh tế chi phối từng mắt xích</div>
      ${VARS.map(([a, b, l], i) => `<div class="pvc-v" style="grid-column:${i + 1};grid-row:7"><div class="pvc-vh"><b>${a}</b> — ${b}</div><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}
    </div></div>
    <div class="pvc-leg" aria-label="Chú giải"><span><i class="navy"></i>Dòng sản phẩm chính</span><span><i class="teal"></i>Đầu vào và phụ phẩm</span><span><i class="grey"></i>Thu mua bổ sung, nội địa</span><span class="hint">Rê chuột vào khâu hoặc mã để xem luồng liên quan</span></div>
    <div class="pvc-tip" role="tooltip" hidden></div>
  </div>`);
  card.append(Object.assign(document.createElement('div'), {className: 'pw-src', innerHTML: 'Nguồn: VASEP, Hải quan (kim ngạch theo thị trường) · WiData, FRED/IMF (giá) · BCTN, BCTC doanh nghiệp, Shinhan Securities · sơ đồ không biểu thị tỷ trọng giữa các luồng'}));
  wire(card.querySelector('.pvc'));
}

function wire(root) {
  const wrap = root.querySelector('.pvc-wrap'), svg = wrap.querySelector('.pvc-svg'), tip = root.querySelector('.pvc-tip');
  const nodes = Object.fromEntries([...wrap.querySelectorAll('[data-node]')].map(n => [n.dataset.node, n]));
  const COL = {navy: '#303B70', teal: '#55978E', grey: '#98A3B6'};
  // [từ, đến, màu, nhấn mạnh]
  const E = [['feed', 'b1', 'teal'], ['fry', 'b1', 'teal'], ['infra', 'b1', 'teal'], ['b1', 'farm', 'teal'],
    ['farm', 'plant', 'navy', 1], ['farm', 'trader', 'grey'], ['trader', 'plant', 'grey'],
    ['plant', 'exp', 'navy', 1], ['plant', 'dom', 'grey'], ['plant', 'by', 'teal']];
  const dn = {}, up = {};
  E.forEach(([a, b]) => { (dn[a] ||= []).push(b); (up[b] ||= []).push(a); });
  const walk = (s0, g) => { const s = new Set(), st = [s0]; while (st.length) (g[st.pop()] || []).forEach(x => { if (!s.has(x)) { s.add(x); st.push(x); } }); return s; };
  const orth = (pts, r = 7) => {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1), k = Math.min(r, l1 / 2, l2 / 2);
      if (!k) { d += ` L${x1} ${y1}`; continue; }
      d += ` L${x1 - (x1 - x0) / l1 * k} ${y1 - (y1 - y0) / l1 * k} Q${x1} ${y1} ${x1 + (x2 - x1) / l2 * k} ${y1 + (y2 - y1) / l2 * k}`;
    }
    const [x, y] = pts.at(-1); return d + ` L${x} ${y}`;
  };

  function draw() {
    const W = wrap.clientWidth, H = wrap.clientHeight; if (!W || !H) return;
    const o = wrap.getBoundingClientRect(), R = {};
    for (const [id, n] of Object.entries(nodes)) { const b = n.getBoundingClientRect(); R[id] = {l: b.left - o.left, r: b.right - o.left, t: b.top - o.top, b: b.bottom - o.top, cx: (b.left + b.right) / 2 - o.left, cy: (b.top + b.bottom) / 2 - o.top}; }
    const g1 = (R.feed.r + R.farm.l) / 2, g2 = R.farm.r + (R.plant.l - R.farm.r) * .5, g3 = (R.plant.r + R.exp.l) / 2;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const yFarm = R.farm.cy, yE = R.plant.b - 26;
    const out = (to, y2) => { const y1 = clamp(y2, R.plant.t + 16, R.plant.b - 16); return y1 === y2 ? `M${R.plant.r} ${y2} H${R[to].l - 2}` : orth([[R.plant.r, y1], [g3, y1], [g3, y2], [R[to].l - 2, y2]]); };
    const P = {
      'feed>b1': `M${R.feed.r} ${R.feed.cy} H${g1}`, 'fry>b1': `M${R.fry.r} ${R.fry.cy} H${g1}`, 'infra>b1': `M${R.infra.r} ${R.infra.cy} H${g1}`,
      'b1>farm': `M${g1} ${yFarm} H${R.farm.l - 2}`,
      'farm>plant': `M${R.farm.r} ${yFarm} H${R.plant.l - 2}`,
      'farm>trader': `M${R.farm.cx} ${R.farm.b} V${R.trader.t - 2}`,
      'trader>plant': orth([[R.trader.r, R.trader.cy], [g2, R.trader.cy], [g2, yE], [R.plant.l - 2, yE]]),
      'plant>exp': out('exp', R.exp.cy), 'plant>dom': out('dom', R.dom.cy),
      'plant>by': `M${R.plant.cx} ${R.plant.b} V${R.by.t - 2}`
    };
    const noArrow = new Set(['feed>b1', 'fry>b1', 'infra>b1']);
    let h = `<defs>${Object.entries(COL).map(([k, c]) => `<marker id="pvc-a-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L10 5L0 9z" fill="${c}"/></marker>`).join('')}</defs>`;
    h += `<g class="pvc-e" data-a="b1" data-b="b1"><path class="pvc-ln" d="M${g1} ${R.feed.cy} V${R.infra.cy}" stroke="${COL.teal}"/></g>`;
    E.forEach(([a, b, c, strong]) => {
      const k = a + '>' + b;
      h += `<g class="pvc-e" data-a="${a}" data-b="${b}"><path class="pvc-ln${strong ? ' strong' : ''}" d="${P[k]}" stroke="${COL[c]}"${noArrow.has(k) ? '' : ` marker-end="url(#pvc-a-${c})"`}/></g>`;
    });
    ['feed', 'fry', 'infra'].forEach(id => { h += `<circle class="pvc-dot" cx="${g1}" cy="${R[id].cy}" r="2.6" fill="${COL.teal}"/>`; });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.innerHTML = h;
    apply();
  }

  /* ---------- Làm nổi ---------- */
  let set = null;   // null = không focus; Set = các khâu và nút được làm nổi
  function apply() {
    root.classList.toggle('is-focus', !!set);
    Object.entries(nodes).forEach(([k, n]) => n.classList.toggle('on', !!set && set.has(k)));
    svg.querySelectorAll('.pvc-e').forEach(e => e.classList.toggle('on', !!set && set.has(e.dataset.a) && set.has(e.dataset.b)));
    svg.querySelectorAll('.pvc-dot').forEach(e => e.classList.toggle('on', !!set && set.has('b1')));
  }
  const byNode = id => { set = new Set([id]); walk(id, up).forEach(x => set.add(x)); walk(id, dn).forEach(x => set.add(x)); apply(); };
  const byCompany = t => { set = new Set(CO[t].stages); if (set.has('farm') && ['feed', 'fry', 'infra'].some(x => set.has(x))) set.add('b1'); apply(); };
  const none = () => { set = null; apply(); };

  /* ---------- Tooltip ---------- */
  const li = (a, b, s) => `<div class="r"><u>${esc(a)}</u> ${esc(b)}${s ? ` <small>· ${esc(s)}</small>` : ''}</div>`;
  const NODE_TIP = {
    feed: () => {
      const s = lastWeek('soymeal');
      return `<b>Thức ăn</b>${li('Nguyên liệu', 'đậu tương, ngô, bột cá')}${li('Vai trò', 'cấu phần chi phí trọng yếu trong nuôi cá tra')}${li('Biến số', 'giá thức ăn · FCR')}` +
        (s ? li('Bã đậu nành CBOT', `${nf(s.v, 1)} USD/tấn${fin(s.yoy) ? `, ${sg(s.yoy, 1)}% so cùng tuần năm trước` : ''} (tuần từ ${dmy(s.date)})`, 'WiData') : '');
    },
    fry: () => {
      const s = lastWeek('fry');
      return `<b>Con giống</b>${li('Gồm', 'cá bột, cá giống')}${li('Ảnh hưởng', 'tỷ lệ sống và tốc độ tăng trưởng')}${li('Biến số', 'chất lượng con giống')}` +
        (s ? li('Giá cá giống', `${nf(s.v, 1)} nghìn đ/kg${fin(s.yoy) ? `, ${sg(s.yoy, 1)}% so cùng tuần năm trước` : ''} (tuần từ ${dmy(s.date)})`, 'WiData') : '');
    },
    infra: () => `<b>Vật tư và hạ tầng</b>${li('Gồm', 'thuốc thủy sản, xử lý nước, ao nuôi')}${li('Ảnh hưởng', 'năng suất và chất lượng cá')}`,
    farm: () => {
      const s = lastWeek('raw'), o = output();
      return `<b>Vùng nuôi cá tra</b>${li('Ba nhóm', 'vùng tự chủ của doanh nghiệp, hộ nuôi liên kết, hộ nuôi độc lập')}${li('Biến số', 'giá cá nguyên liệu · sản lượng thu hoạch · mức độ tự chủ vùng nuôi')}` +
        (s ? li('Giá cá nguyên liệu', `${nf(s.v, 1)} nghìn đ/kg${fin(s.yoy) ? `, ${sg(s.yoy, 1)}% so cùng tuần năm trước` : ''} (tuần từ ${dmy(s.date)})`, 'WiData') : '') +
        (o ? li(`Sản lượng ${o.label} (lũy kế)`, `${nf(o.t, 1)} nghìn tấn${fin(o.yoy) ? `, ${sg(o.yoy, 1)}% so cùng kỳ` : ''}`, 'Cục Thống kê') : '');
    },
    trader: () => `<b>Thương lái / thu mua ngoài</b>${li('Vai trò', 'kênh cung cấp nguyên liệu bổ sung cho nhà máy')}${li('Lưu ý', 'không phải mắt xích bắt buộc của dòng sản phẩm chính')}`,
    plant: () => {
      const f = usFillet();
      return `<b>Nhà máy chế biến</b>${li('Sản phẩm', 'fillet đông lạnh (chủ lực); sản phẩm chế biến sâu (gia tăng giá trị)')}${li('Biến số', 'tỷ lệ thu hồi thành phẩm · công suất sử dụng · giá trị thu hồi phụ phẩm')}` +
        (f ? li(`Đơn giá phi lê Mỹ nhập từ Việt Nam ${mLabel(f.m)}`, `${nf(f.v, 2)} USD/kg`, 'NOAA Fisheries') : '');
    },
    by: () => `<b>Tận dụng phụ phẩm</b>${li('Đầu vào', 'da cá, mỡ cá, đầu cá, xương cá')}${li('Đầu ra', 'dầu cá, bột cá, collagen, gelatin')}${li('Ý nghĩa', 'tăng giá trị thu hồi trên cùng một đơn vị cá nguyên liệu')}`,
    exp: () => {
      const m = markets();
      return `<b>Xuất khẩu</b>${li('Biến số', 'giá xuất khẩu (ASP) · nhu cầu nhập khẩu · thuế chống bán phá giá, rào cản thương mại')}` +
        (m ? li(`Kim ngạch cá tra ${m.label}`, `${nf(m.total, 0)} triệu USD${fin(m.yoy) ? `, ${sg(m.yoy, 0)}% so cùng kỳ` : ''}`, 'VASEP, Hải quan') : '');
    },
    dom: () => `<b>Nội địa</b>${li('Kênh', 'nhà phân phối, bán lẻ, dịch vụ ăn uống')}${li('Số liệu', 'chưa có số liệu tiêu thụ nội địa có nguồn trong dashboard')}`
  };
  function marketTip(k) {
    const m = markets(); if (!m) return null;
    if (k === 'OTH') {
      return `<b>Các thị trường khác</b>${li(`Kim ngạch ${m.label}`, `${nf(m.rest, 0)} triệu USD, ${nf(m.rest / m.total * 100, 1)}% tổng`, 'tính từ tổng trừ Mỹ, Trung Quốc, EU')}` +
        li('Trong đó có số liệu', m.restRows.map(r => `${r[1]} ${nf(r[2], 0)}`).join(' · ') + ' (triệu USD)', 'VASEP, Hải quan');
    }
    const r = m.by[k]; if (!r) return null;
    return `<b>${esc(r[1])}</b>${li(`Kim ngạch ${m.label}`, `${nf(r[2], 0)} triệu USD, ${nf(r[2] / m.total * 100, 1)}% tổng cá tra xuất khẩu`, 'VASEP, Hải quan')}${fin(r[3]) ? li('So cùng kỳ', sg(r[3], 0) + '%') : ''}`;
  }
  function companyTip(t) {
    const c = CO[t];
    return `<b>${t}</b> · ${esc(c.name)}<div class="r"><u>Tham gia</u> ${c.stages.map(s => STAGE_NAME[s]).join(' · ')}</div>${c.rows.map(r => li(r[0], r[1], r[2])).join('')}`;
  }
  function place(x, y, anchor) {
    tip.hidden = false;
    const o = root.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let L = x - o.left + 14, T = y - o.top + 16;
    if (anchor) { L = anchor.left - o.left + anchor.width / 2 - w / 2; T = anchor.bottom - o.top + 8; }
    if (L + w > o.width) L = (anchor ? o.width : x - o.left - 14) - w;
    if (T + h > root.clientHeight) T = (anchor ? anchor.top - o.top - h - 8 : y - o.top - h - 12);
    tip.style.left = Math.max(0, L) + 'px'; tip.style.top = Math.max(0, T) + 'px';
  }
  const show = (html, ev, el) => { if (!html) { tip.hidden = true; return; } tip.innerHTML = html; place(ev?.clientX ?? 0, ev?.clientY ?? 0, ev && ev.type !== 'mousemove' && ev.type !== 'mouseover' ? el.getBoundingClientRect() : null); };

  const target = ev => {
    const t = ev.target.closest?.('.pvc-tk'); if (t) return {kind: 'tk', key: t.dataset.tk, el: t};
    const m = ev.target.closest?.('[data-mk]'); if (m) return {kind: 'mk', key: m.dataset.mk, el: m};
    const n = ev.target.closest?.('[data-node]'); if (n) return {kind: 'node', key: n.dataset.node, el: n};
    return null;
  };
  let lastKey = '';
  const enter = ev => {
    const t = target(ev); if (!t) return;
    const key = t.kind + t.key;
    if (t.kind === 'tk') byCompany(t.key); else byNode(t.kind === 'mk' ? 'exp' : t.key);
    lastKey = key;
    show(t.kind === 'tk' ? companyTip(t.key) : t.kind === 'mk' ? marketTip(t.key) : NODE_TIP[t.key]?.(), ev, t.el);
  };
  wrap.addEventListener('mouseover', ev => { const t = target(ev); if (!t) return; if (t.kind + t.key !== lastKey) enter(ev); });
  wrap.addEventListener('mousemove', ev => { if (!tip.hidden && !ev.target.closest('.pvc-tk')) place(ev.clientX, ev.clientY); });
  wrap.addEventListener('mouseleave', () => { lastKey = ''; tip.hidden = true; none(); });
  wrap.addEventListener('mouseout', ev => { if (!ev.relatedTarget || !wrap.contains(ev.relatedTarget) || !target({target: ev.relatedTarget})) { lastKey = ''; tip.hidden = true; none(); } });
  wrap.addEventListener('focusin', ev => { lastKey = ''; enter(ev); });
  wrap.addEventListener('focusout', () => { lastKey = ''; tip.hidden = true; none(); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') { tip.hidden = true; none(); } });
  // Bấm mã niêm yết: mở ngăn định giá và tín hiệu có sẵn của dashboard (peer-valuation / sector-smart).
  wrap.querySelectorAll('.pvc-tk').forEach(b => b.setAttribute('data-code', b.dataset.tk));

  let tm = 0; const redraw = () => { clearTimeout(tm); tm = setTimeout(draw, 30); };   // setTimeout, không rAF: rAF đứng khi tab chạy nền
  new ResizeObserver(redraw).observe(wrap);
  document.fonts?.ready?.then(redraw);
  redraw();
}

build();
})();
