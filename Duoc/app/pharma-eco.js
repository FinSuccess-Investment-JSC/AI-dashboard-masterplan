/* Dược & y tế · Tổng quan ngành › 00 Bản đồ ngành (03/12/2026): ba mục dựng trong ba thẻ rỗng của index.html.
   01 (duoc-01)  Chuỗi giá trị và hệ sinh thái: 5 mắt xích Nguyên liệu → Sản xuất → Nhập khẩu & phân phối → Kênh tiêu thụ → Người sử dụng,
                 HTML/CSS Grid + SVG nối vẽ lại theo vị trí node (ResizeObserver); hover sáng luồng liên quan, hover mã sáng mọi vị trí.
   02 (duoc-bm)  5 tab mô hình kinh doanh: sơ đồ 4 bước, biến theo dõi, công thức, chart từ PHARMA_FIN.
   03 (duoc-gmp) Tiêu chuẩn sản xuất → tiếp cận thị trường: chuỗi, 3 thẻ WHO/EU/Japan-GMP, 4 hộp, 2 chart thầu (PHARMA_EXTRA.dav_tenders).
   Chỉ mô tả cấu trúc và dữ liệu; số GMP/đăng ký toàn ngành không có nguồn mở được nên không hiện. Dùng div/span (pharma-frame.js ép cỡ chữ p, li, small trong .card).
   Kiểu ở app/pharma-eco.css. Chạy trước pharma-frame.js (SectorBoot mốc 1000 < 1600) rồi pharma-frame dời ba thẻ vào Tổng quan › 00. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'pharma') return;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const raf = f => requestAnimationFrame(f);

/* ============ Mã niêm yết và ghi chú ============ */
const LISTED = new Set(['DHG', 'IMP', 'DBD', 'TRA', 'DMC', 'DVN', 'FRT', 'TNH', 'TTD', 'MWG']);
const NOTES = {
  MWG: 'Thế Giới Di Động: sở hữu chuỗi nhà thuốc An Khang (mua lại 2017), vẫn đang hoạt động.',
  TTD: 'CTCP Bệnh viện Tim Tâm Đức: doanh nghiệp bệnh viện có cổ phiếu trên thị trường chứng khoán.',
  Pharmacity: 'Chuỗi nhà thuốc Pharmacity: 1.118 nhà thuốc cuối tháng 6/2026 (Viettimes, 31/08/2026).',
  DKSH: 'DKSH Việt Nam: nhà phân phối dược phẩm tại Việt Nam.',
  'Zuellig Pharma': 'Zuellig Pharma Việt Nam: nhà phân phối dược phẩm tại Việt Nam, hoạt động từ 1999.'
};
const noteOf = tk => FIN_NOTE(tk) || NOTES[tk] || '';
function FIN_NOTE(tk) { return window.PHARMA_FIN?.companies?.find(c => c.ticker === tk)?.note || ''; }
const tk = (code, label) => ({code, label: label || code});

/* ============ Mục 01: sơ đồ ============ */
// Nút: col/row là vị trí lưới (cột 1–5, hàng 3–5; hàng 1 = tiêu đề cột, hàng 2 = làn nối trực tiếp).
const NAME = {A: 'Nguyên liệu tân dược', B: 'Nguyên liệu đông dược', C: 'Bao bì và phụ liệu', P1: 'Sản xuất tân dược', P2: 'Sản xuất đông dược', F: 'Nhà sản xuất nước ngoài – thuốc thành phẩm nhập khẩu', X: 'Xuất khẩu dược phẩm', D: 'Nhập khẩu và phân phối', K1: 'Kênh bệnh viện', K2: 'Kênh nhà thuốc', U: 'Bệnh nhân và người tiêu dùng'};
const TIP = {
  frame: 'Bào chế · Đóng gói · Kiểm nghiệm · Kiểm soát chất lượng',
  who: 'WHO-GMP\nThực hành tốt sản xuất thuốc theo khuyến nghị của Tổ chức Y tế Thế giới.',
  eu: 'EU-GMP\nDHG – nhà máy Betalactam (công bố 22/12/2025); nhà máy Non-Betalactam (5/6 dây chuyền EU-GMP/Japan-GMP).\nIMP – 12 dây chuyền tại IMP2, IMP3, IMP4.\nDMC – nhà máy Non-Betalactam 1 (30/07/2026).',
  jp: 'Japan-GMP\nDHG – dây chuyền Non-Betalactam (thuộc 5/6 dây chuyền EU-GMP/Japan-GMP, BCTN 2025); 2 dây chuyền viên nén, viên bao phim được Cục QLD công nhận từ 2020.',
  gacp: 'TRA: 14 vùng trồng dược liệu đạt GACP-WHO (Nhân Dân, 23/11/2026).',
  etc: 'ETC và OTC là cách chia kênh thương mại của báo cáo ngành: ETC là thuốc bán qua bệnh viện, OTC là thuốc bán qua nhà thuốc. Nhà thuốc bán cả thuốc kê đơn và không kê đơn.\nETC chiếm 40% thị trường năm 2023 (VDSC, 01/2024).',
  tnh: 'TNH là dịch vụ khám chữa bệnh (chuỗi bệnh viện tư), không phải sản xuất hay phân phối thuốc ETC.',
  dvn: 'DVN (Vinapharm) là tổng công ty có danh mục đầu tư ở nhiều mắt xích, không phải một nhà máy đơn lẻ: công ty con CPC1 (sản xuất và phân phối), Codupha (phân phối), Dược TW3; liên kết Imexpharm, Danapha, Sanofi Việt Nam, Vimedimex.'
};
const chips = list => list.map(t => `<span class="eco-c">${esc(t)}</span>`).join('');
const tkc = t => `<button type="button" class="eco-tk${LISTED.has(t.code) ? '' : ' un'}" data-tk="${esc(t.code)}"${t.tip ? ` data-tip="${esc(t.tip)}"` : ''}>${esc(t.label)}</button>`;
const tks = list => list.length ? `<span class="eco-tks">${list.map(tkc).join('')}</span>` : '';
const info = tip => `<span class="eco-i" tabindex="0" data-tip="${esc(tip)}" aria-label="Chú thích">i</span>`;
const gmp = (t, label, tip) => `<button type="button" class="eco-g" data-tip="${esc(tip)}" data-go-gmp="1">${label}</button>`;

const NODES = {
  A: {title: NAME.A, go: 'tan', types: ['dom'], body: () => `<span class="eco-cs">${chips(['API', 'Tá dược', 'Nguyên liệu hóa dược'])}</span><span class="eco-cs eco-o">${chips(['Trong nước', 'Nhập khẩu'])}</span>`, tk: []},
  B: {title: NAME.B, go: 'dong', types: ['dom'], body: () => `<span class="eco-cs">${chips(['Dược liệu trong nước', 'Dược liệu nhập khẩu', 'Vùng trồng và thu mua', 'Chiết xuất'])}</span>`, tk: [tk('TRA')]},
  C: {title: NAME.C, types: ['dom'], body: () => `<span class="eco-cs">${chips(['Bao bì cấp 1 (tiếp xúc thuốc)', 'Bao bì cấp 2', 'Phụ liệu'])}</span>`, tk: []},
  P1: {title: NAME.P1, go: 'tan', types: ['dom', 'exp', 'dir'], body: () => `<span class="eco-cs">${chips(['Generic', 'Kháng sinh', 'Chuyên khoa', 'Ung thư', 'Khác'])}</span>`,
    tk: [tk('DHG'), tk('IMP'), tk('DBD'), tk('DMC'), tk('DVN', 'DVN – CPC1')],
    extra: () => `<span class="eco-gs">${gmp('who', 'WHO-GMP', TIP.who)}${gmp('eu', 'EU-GMP', TIP.eu)}${gmp('jp', 'Japan-GMP', TIP.jp)}</span>`},
  P2: {title: NAME.P2, go: 'dong', types: ['dom', 'exp', 'dir'], body: () => `<span class="eco-cs">${chips(['Vùng nguyên liệu', 'Chiết xuất', 'Sản xuất'])}</span>`,
    tk: [tk('TRA')], extra: () => `<span class="eco-gs"><button type="button" class="eco-g gacp" data-tip="${esc(TIP.gacp)}">GACP-WHO</button></span>`},
  F: {title: 'Nhà sản xuất nước ngoài', sub: 'Thuốc thành phẩm nhập khẩu', types: ['imp'], body: () => `<span class="eco-cs">${chips(['Biệt dược gốc', 'Generic nhập khẩu', 'Chuyên khoa', 'Vaccine', 'Sinh phẩm'])}</span>`, tk: []},
  X: {title: NAME.X, types: ['exp'], body: () => '', tk: []},
  D: {title: NAME.D, go: 'pp', types: ['dom', 'imp'], body: () => `<span class="eco-cs">${chips(['Nhà nhập khẩu', 'Nhà phân phối', 'Bán buôn', 'Kho vận', 'Bảo quản và vận chuyển'])}</span>`,
    tk: [tk('DVN', 'DVN', ), tk('DKSH'), tk('Zuellig Pharma')],
    extra: () => `<span class="eco-gs">${['GDP', 'GSP', 'Chuỗi lạnh'].map(t => `<span class="eco-g std">${t}</span>`).join('')}</span>`},
  K1: {title: 'Kênh bệnh viện – ETC', go: 'bv', tip: TIP.etc, types: ['dom', 'imp', 'dir'], body: () => `<span class="eco-cs">${chips(['Bệnh viện công', 'Bệnh viện tư', 'Cơ sở khám chữa bệnh', 'Đấu thầu và mua sắm'])}</span>`,
    tk: [tk('TNH', 'TNH – khám chữa bệnh'), tk('TTD')]},
  K2: {title: 'Kênh nhà thuốc – OTC', go: 'nt', tip: TIP.etc, types: ['dom', 'imp'], body: () => `<span class="eco-cs">${chips(['Chuỗi hiện đại', 'Nhà thuốc độc lập', 'Cơ sở bán lẻ hợp pháp'])}</span>`,
    tk: [tk('FRT', 'FRT – Long Châu'), tk('MWG', 'MWG – An Khang'), tk('Pharmacity')]},
  U: {title: NAME.U, types: ['dom', 'imp'], body: () => '', tk: [],
    extra: () => `<span class="eco-pay"><span class="eco-pay-h">Chi trả</span>${chips(['BHYT', 'Bảo hiểm thương mại', 'Tự chi trả'])}</span>`}
};
// Lưới: [cột, hàng bắt đầu, hàng kết thúc (không gồm)].
const POS = {A: [1, 3, 4], B: [1, 4, 5], C: [1, 5, 6], FR: [2, 3, 5], F: [2, 5, 6], X: [3, 3, 4], D: [3, 4, 6], K1: [4, 3, 5], K2: [4, 5, 6], U: [5, 3, 6]};
const COLS = [['1', 'Nguyên liệu'], ['2', 'Sản xuất dược phẩm'], ['3', 'Nhập khẩu và phân phối'], ['4', 'Kênh tiêu thụ'], ['5', 'Người sử dụng']];
// Cạnh vẽ: từ/đến là id phần tử; g = các cặp đồ thị dùng để sáng luồng khi hover.
const EDGES = [
  {id: 'a', t: ['dom'], from: 'A', to: 'P1', g: [['A', 'P1']]},
  {id: 'b', t: ['dom'], from: 'B', to: 'P2', g: [['B', 'P2']]},
  {id: 'c', t: ['dom'], from: 'C', to: 'FR', low: 16, g: [['C', 'P1'], ['C', 'P2']]},
  {id: 'd', t: ['dom'], from: 'FR', to: 'D', g: [['P1', 'D'], ['P2', 'D']]},
  {id: 'x', t: ['exp'], from: 'FR', to: 'X', g: [['P1', 'X'], ['P2', 'X']]},
  {id: 'f', t: ['imp'], from: 'F', to: 'D', g: [['F', 'D']]},
  {id: 'k1', t: ['dom', 'imp'], from: 'D', to: 'K1', g: [['D', 'K1']]},
  {id: 'k2', t: ['dom', 'imp'], from: 'D', to: 'K2', g: [['D', 'K2']]},
  {id: 'u1', t: ['dom', 'imp'], from: 'K1', to: 'U', g: [['K1', 'U']]},
  {id: 'u2', t: ['dom', 'imp'], from: 'K2', to: 'U', g: [['K2', 'U']]},
  {id: 'dir', t: ['dir'], from: 'FR', to: 'K1', lane: true, g: [['P1', 'K1'], ['P2', 'K1']]}
];
const GRAPH = EDGES.flatMap(e => e.g);
const TYPES = [['dom', 'Thuốc sản xuất nội địa', '#2938A8'], ['imp', 'Thuốc thành phẩm nhập khẩu', '#1E9AA0'], ['exp', 'Xuất khẩu', '#7A6BD1'], ['dir', 'Phân phối trực tiếp', '#B24A86'], ['mgmt', 'Lớp quản lý và tiêu chuẩn', '#6B7392']];
const COLOR = Object.fromEntries(TYPES.map(([k, , c]) => [k, c]));
const edgeColor = e => e.t.length > 1 ? '#1D2678' : COLOR[e.t[0]];
const STD = [
  ['Đăng ký lưu hành', 'Thuốc phải có giấy đăng ký lưu hành do Cục Quản lý Dược cấp trước khi lưu hành trên thị trường.', 'policy'],
  ['GMP – Sản xuất', 'Thực hành tốt sản xuất thuốc. Bấm để xem tiêu chuẩn GMP ở mục 03.', 'gmp'],
  ['GDP – Phân phối', 'Thực hành tốt phân phối thuốc.', ''],
  ['GSP – Bảo quản', 'Thực hành tốt bảo quản thuốc.', ''],
  ['GPP – Nhà thuốc', 'Thực hành tốt cơ sở bán lẻ thuốc.', 'policy'],
  ['Đấu thầu và mua sắm thuốc', 'Cơ sở y tế công lập mua thuốc qua đấu thầu; Thông tư 40/2025/TT-BYT chia gói thầu thuốc generic thành 5 nhóm. Bấm để mở Kênh bệnh viện và đấu thầu.', 'etc'],
  ['BHYT và cơ chế thanh toán', 'Quỹ bảo hiểm y tế chi trả chi phí thuốc và khám chữa bệnh. Bấm để mở Kênh bệnh viện và đấu thầu.', 'etc']
];

function sec(id, num, title) {
  const s = $(`[data-block-id="${id}"]`); if (!s) return null;
  s.className = 'eco-sec of-wide';
  s.innerHTML = `<div class="eco-h"><span class="eco-num">${num}</span><h3>${esc(title)}</h3></div>`;
  return s;
}

function buildEcosystem() {
  const s = sec('duoc-01', '01', 'Chuỗi giá trị và hệ sinh thái ngành Dược'); if (!s) return;
  const on = {dom: true, imp: true, exp: true, dir: true, mgmt: true};
  const legend = el('div', 'eco-legend'); legend.setAttribute('role', 'group'); legend.setAttribute('aria-label', 'Lớp hiển thị');
  legend.innerHTML = TYPES.map(([k, t, c]) => `<button type="button" class="eco-lg" data-t="${k}" aria-pressed="true"><i style="--c:${c}" class="${k === 'dir' ? 'dash' : ''}"></i>${t}</button>`).join('');
  const scroll = el('div', 'eco-scroll'), wrap = el('div', 'eco-wrap'), grid = el('div', 'eco-grid');
  const els = {};
  grid.innerHTML = COLS.map(([n, t], i) => `<div class="eco-colh" style="grid-column:${i + 1};grid-row:1"><span>${n}</span>${t}</div>`).join('') + '<div class="eco-lane" style="grid-column:1/6;grid-row:2"></div>';
  const place = (id, html, cls) => { const [c, r0, r1] = POS[id], d = el('div', 'eco-n ' + (cls || ''), html); d.dataset.id = id; d.style.gridColumn = c; d.style.gridRow = `${r0}/${r1}`; grid.append(d); els[id] = d; return d; };
  const nodeHtml = (id, n) => `<div class="eco-nt">${esc(n.title)}${n.tip ? info(n.tip) : ''}</div>${n.sub ? `<div class="eco-ns">${esc(n.sub)}</div>` : ''}${n.body()}${n.tk.length ? tks(n.tk.map(t => t.code === 'TNH' ? {...t, tip: TIP.tnh} : t.code === 'DVN' && id === 'D' ? {...t, tip: TIP.dvn} : t)) : ''}${n.extra ? n.extra() : ''}`;
  // Khung sản xuất trong nước chứa P1, P2.
  const fr = place('FR', `<div class="eco-nt eco-frt">Sản xuất trong nước${info(TIP.frame)}</div><div class="eco-fr-in"></div>`, 'eco-frame');
  const inner = $('.eco-fr-in', fr);
  ['P1', 'P2'].forEach(id => { const n = NODES[id], d = el('div', 'eco-n eco-sub' + (n.go ? ' go' : ''), nodeHtml(id, n)); d.dataset.id = id; if (n.go) { d.dataset.go = n.go; d.tabIndex = 0; d.setAttribute('role', 'button'); d.setAttribute('aria-label', 'Mở ' + n.title + ' ở mục 02'); } inner.append(d); els[id] = d; });
  const cls = {A: 'raw', B: 'raw', C: 'raw', F: 'imp', X: 'exp', D: 'dist', K1: 'chan', K2: 'chan', U: 'user'};
  ['A', 'B', 'C', 'F', 'X', 'D', 'K1', 'K2', 'U'].forEach(id => { const n = NODES[id], d = place(id, nodeHtml(id, n), cls[id] + (n.go ? ' go' : '')); if (n.go) { d.dataset.go = n.go; d.tabIndex = 0; d.setAttribute('role', 'button'); d.setAttribute('aria-label', 'Mở ' + n.title + ' ở mục 02'); } });
  const mg = el('div', 'eco-mgmt');
  mg.style.gridColumn = '1/6'; mg.style.gridRow = '6';
  grid.style.gridTemplateRows = 'auto 28px auto auto auto auto';
  mg.innerHTML = `<div class="eco-mt">Hệ thống quản lý và tiêu chuẩn ngành</div><div class="eco-ms">${STD.map(([t, tip, go]) => `<button type="button" class="eco-std" data-tip="${esc(tip)}" data-go-sub="${go}">${esc(t)}</button>`).join('')}</div>`;
  grid.append(mg);
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'eco-lines'); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs>${Object.entries(COLOR).map(([k, c]) => `<marker id="eco-ar-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('')}<marker id="eco-ar-mix" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1D2678"/></marker></defs>`;
  const paths = {};
  EDGES.forEach(e => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'eco-e' + (e.t[0] === 'dir' ? ' dash' : '')); p.setAttribute('stroke', edgeColor(e)); p.setAttribute('marker-end', `url(#eco-ar-${e.t.length > 1 ? 'mix' : e.t[0]})`); svg.append(p); paths[e.id] = p; });
  wrap.append(grid, svg); scroll.append(wrap);
  s.append(legend, scroll);

  // --- Vẽ đường nối theo vị trí node ---
  const lane = $('.eco-lane', grid);
  function draw() {
    const rc = wrap.getBoundingClientRect(); if (!rc.width) return;
    svg.setAttribute('width', rc.width); svg.setAttribute('height', rc.height); svg.setAttribute('viewBox', `0 0 ${rc.width} ${rc.height}`);
    const R = id => { const r = els[id].getBoundingClientRect(); return {l: r.left - rc.left, r: r.right - rc.left, t: r.top - rc.top, b: r.bottom - rc.top, w: r.width}; };
    const laneY = (() => { const r = lane.getBoundingClientRect(); return (r.top + r.bottom) / 2 - rc.top; })();
    EDGES.forEach(e => {
      const a = R(e.from), b = R(e.to); let d;
      if (e.lane) { const x1 = a.l + a.w * .86, x2 = b.l + b.w * .5; d = `M${x1} ${a.t}V${laneY}H${x2}V${b.t}`; }
      else if (e.low != null) { const xm = (a.r + b.l) / 2, y1 = (a.t + a.b) / 2, y2 = b.b - e.low; d = `M${a.r} ${y1}H${xm}V${y2}H${b.l}`; }
      else { const lo = Math.max(a.t, b.t), hi = Math.min(a.b, b.b);
        if (hi - lo >= 24) { const y = (lo + hi) / 2; d = `M${a.r} ${y}H${b.l}`; }
        else { const xm = (a.r + b.l) / 2, y1 = (a.t + a.b) / 2, y2 = (b.t + b.b) / 2; d = `M${a.r} ${y1}H${xm}V${y2}H${b.l}`; } }
      paths[e.id].setAttribute('d', d);
    });
  }
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => raf(draw)); ro.observe(wrap); ro.observe(grid); } else window.addEventListener('resize', draw);
  window.addEventListener('pharma:frame', () => raf(draw));
  raf(draw); setTimeout(draw, 400);

  // --- Bật/tắt lớp ---
  const applyTypes = () => {
    EDGES.forEach(e => paths[e.id].classList.toggle('off', !e.t.some(t => on[t])));
    Object.entries(NODES).forEach(([id, n]) => { if (els[id]) els[id].classList.toggle('fade', !n.types.some(t => on[t])); });
    els.FR.classList.toggle('fade', !['P1', 'P2'].some(id => NODES[id].types.some(t => on[t])));
    mg.classList.toggle('off', !on.mgmt);
  };
  legend.addEventListener('click', e => { const b = e.target.closest('.eco-lg'); if (!b) return; const k = b.dataset.t; on[k] = !on[k]; b.setAttribute('aria-pressed', String(on[k])); applyTypes(); });

  // --- Hover: sáng luồng ---
  const walk = (start, dir) => { const seen = new Set(), q = [start]; while (q.length) { const x = q.pop(); GRAPH.forEach(([u, v]) => { const [from, to] = dir > 0 ? [u, v] : [v, u]; if (from === x && !seen.has(to)) { seen.add(to); q.push(to); } }); } return seen; };
  const clear = () => { wrap.classList.remove('hov'); $$('.lit', wrap).forEach(n => n.classList.remove('lit')); };
  const setLit = (nodes, edgesLit) => {
    clear(); wrap.classList.add('hov');
    nodes.forEach(id => els[id]?.classList.add('lit')); if (nodes.has('P1') || nodes.has('P2')) els.FR.classList.add('lit');
    edgesLit.forEach(id => paths[id].classList.add('lit'));
  };
  function flow(id) {
    const anc = walk(id, -1), desc = walk(id, 1); anc.add(id); desc.add(id);
    const nodes = new Set([...anc, ...desc]);
    const lit = EDGES.filter(e => e.g.some(([u, v]) => (anc.has(u) && anc.has(v)) || (desc.has(u) && desc.has(v)))).map(e => e.id);
    setLit(nodes, lit);
  }
  const owners = {}; Object.entries(NODES).forEach(([id, n]) => (n.tk || []).forEach(t => { (owners[t.code] ||= []).includes(id) || owners[t.code].push(id); }));
  function byTicker(code) { setLit(new Set(owners[code] || []), []); $$(`.eco-tk[data-tk="${CSS.escape(code)}"]`, wrap).forEach(b => b.classList.add('lit')); }
  grid.addEventListener('mouseover', e => {
    const t = e.target.closest('.eco-tk'); if (t) { byTicker(t.dataset.tk); return; }
    const n = e.target.closest('.eco-n'); if (n && n.dataset.id && n.dataset.id !== 'FR') flow(n.dataset.id); else if (n && n.dataset.id === 'FR') { clear(); }
  });
  grid.addEventListener('mouseleave', clear);
  grid.addEventListener('focusin', e => { const n = e.target.closest('.eco-n'); if (n?.dataset.id && n.dataset.id !== 'FR') flow(n.dataset.id); });
  grid.addEventListener('focusout', clear);

  // --- Bấm: mở tab mục 02, cuộn tới mục 03, hoặc mở tab Bức tranh ngành ---
  grid.addEventListener('click', e => {
    const t = e.target.closest('.eco-tk'); if (t) { e.stopPropagation(); popover(t, owners); return; }
    if (e.target.closest('.eco-i')) return;
    if (e.target.closest('[data-go-gmp]')) { scrollTo('duoc-gmp'); return; }
    const std = e.target.closest('.eco-std');
    if (std) { const g = std.dataset.goSub; if (g === 'gmp') scrollTo('duoc-gmp'); else if (g) openSub('mt2', g); return; }
    const n = e.target.closest('.eco-n[data-go]'); if (n) { window.PharmaEco?.openTab(n.dataset.go); }
  });
  grid.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.eco-n[data-go]')) { e.preventDefault(); window.PharmaEco?.openTab(e.target.dataset.go); } });
  const pg = el('div', 'pw-src', 'Nguồn: FinSuccess tổng hợp từ BCTN, thông cáo của doanh nghiệp, Cục Quản lý Dược; VDSC (01/2024)');
  s.append(pg);
}

/* ============ Tooltip và popover mã ============ */
let tip = null;
function showTip(t) {
  if (!tip) { tip = el('div', 'eco-tip'); tip.hidden = true; document.body.append(tip); }
  tip.textContent = t.dataset.tip; tip.hidden = false;
  const r = t.getBoundingClientRect(); const w = tip.offsetWidth, h = tip.offsetHeight;
  let x = r.left + r.width / 2 - w / 2, y = r.top - h - 8; if (y < 8) y = r.bottom + 8;
  tip.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px'; tip.style.top = Math.max(8, y) + 'px';
}
const hideTip = () => { if (tip) tip.hidden = true; };
document.addEventListener('mouseover', e => { const t = e.target.closest?.('[data-tip]'); if (t && t.closest('.eco-sec')) showTip(t); else if (!e.target.closest?.('.eco-tip')) hideTip(); });
document.addEventListener('focusin', e => { const t = e.target.closest?.('[data-tip]'); if (t && t.closest('.eco-sec')) showTip(t); });
document.addEventListener('focusout', hideTip);
document.addEventListener('scroll', hideTip, true);

let pop = null;
function popover(btn, owners) {
  closePop(); const code = btn.dataset.tk;
  pop = el('div', 'eco-pop'); pop.setAttribute('role', 'dialog');
  const where = (owners[code] || []).map(id => NAME[id] || id).filter((v, i, a) => a.indexOf(v) === i);
  pop.innerHTML = `<div class="eco-pop-t"><b>${esc(code)}</b><span>${LISTED.has(code) ? 'niêm yết' : 'chưa niêm yết'}</span></div><div class="eco-pop-n">${esc(noteOf(code))}</div>${where.length ? `<div class="eco-pop-w"><span>Có mặt ở</span>${where.map(w => `<i>${esc(w)}</i>`).join('')}</div>` : ''}`;
  document.body.append(pop);
  const r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
  let y = r.bottom + 8; if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 8);
  pop.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; pop.style.top = y + 'px';
}
function closePop() { pop?.remove(); pop = null; }
document.addEventListener('click', e => { if (pop && !pop.contains(e.target) && !e.target.closest('.eco-tk')) closePop(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closePop(); hideTip(); } });

/* ============ Điều hướng ============ */
function scrollTo(id) { const n = $(`[data-block-id="${id}"]`); if (n) n.scrollIntoView({behavior: 'smooth', block: 'start'}); }
function openSub(tab, sub) {
  window.showMajorTab?.(tab);
  setTimeout(() => { document.getElementById(`of-${tab}-${sub}-tab`)?.click(); window.scrollTo({top: 0, behavior: 'smooth'}); }, 40);
}

/* ============ Mục 02: 5 tab mô hình kinh doanh ============ */
let F = null, TEN = null; // gán trong run(): dữ liệu nạp sau file này
const YEARS = ['2019', '2020', '2021', '2022', '2023', '2024', '2025'];
const TC = {DHG: '#1D2678', IMP: '#2a9fa3', DBD: '#c98a00', DMC: '#861C52', TRA: '#2E8B57', TNH: '#c98a00', FRT: '#2a9fa3'};
const qLabel = p => `Q${p.slice(-1)}/${p.slice(0, 4)}`;
const yearSum = (t, k, y) => { const i = F.periods.indexOf(y + 'Q1'); if (i < 0) return null; const a = F.data[t]?.[k]?.slice(i, i + 4); return a && a.length === 4 && a.every(fin) ? a.reduce((s, v) => s + v, 0) : null; };
const r2 = v => fin(v) ? Math.round(v * 100) / 100 : null;
const SRC_FIN = 'Nguồn: BCTC hợp nhất (VNDirect finfo); FinSuccess tính';
const BM = [
  {k: 'tan', t: 'Sản xuất tân dược', tk: ['DHG', 'IMP', 'DBD', 'DMC'],
   steps: [['API và tá dược', ['Giá API', 'Tỷ giá']], ['Sản xuất', ['Công suất', 'Hiệu suất', 'GMP']], ['Đăng ký và thương mại hóa', ['Đăng ký lưu hành', 'Danh mục', 'Giá trúng thầu']], ['Phân phối và tiêu thụ', ['Sản lượng', 'Giá bán', 'Cơ cấu sản phẩm', 'Kênh']]],
   charts: ['rev', 'gm']},
  {k: 'dong', t: 'Đông dược', tk: ['TRA'],
   steps: [['Vùng trồng và thu mua', ['Nguồn cung dược liệu'], '14', 'vùng trồng đạt GACP-WHO', TIP.gacp], ['Chiết xuất và chế biến', ['Chi phí nguyên liệu']], ['Bào chế', ['Công suất', 'GMP']], ['Phân phối', ['Danh mục', 'Chi phí bán hàng và marketing']]],
   charts: ['rev', 'gmsel']},
  {k: 'pp', t: 'Phân phối dược', tk: [tk('DVN', 'DVN – Codupha'), 'DKSH', 'Zuellig Pharma'],
   steps: [['Nhà sản xuất và nhập khẩu', ['Giá mua và chiết khấu']], ['Kho vận', ['Chi phí logistics', 'Tồn kho']], ['Phân phối', ['Độ phủ']], ['Thu tiền', ['Phải thu', 'Vốn lưu động']]],
   formula: ['Chu kỳ chuyển đổi tiền', 'Ngày tồn kho + Ngày phải thu − Ngày phải trả', '='], cash: true, charts: []},
  {k: 'nt', t: 'Chuỗi nhà thuốc', tk: [tk('FRT', 'FRT – Long Châu'), 'Pharmacity', tk('MWG', 'MWG – An Khang')],
   steps: [['Thu mua', ['Giá mua', 'Chiết khấu nhà cung cấp']], ['Kho trung tâm', ['Tồn kho', 'Logistics']], ['Mạng lưới nhà thuốc', ['Số nhà thuốc', 'Doanh thu bình quân/nhà thuốc']], ['Người tiêu dùng', ['Số đơn', 'Giá trị đơn']]],
   formula: ['Doanh thu nhà thuốc', 'Số nhà thuốc bình quân hoạt động × Doanh thu bình quân/nhà thuốc'],
   facts: [['21.448', 'tỷ đồng', 'Doanh thu Long Châu 6T/2026 (+33% so cùng kỳ)'], ['1,3', 'tỷ đồng/nhà thuốc/tháng', 'Doanh thu bình quân Long Châu 6T/2026']], factSrc: 'FRT công bố; báo Pháp luật Doanh nhân',
   charts: ['stores', 'vacc']},
  {k: 'bv', t: 'Bệnh viện', tk: [tk('TNH', 'TNH – khám chữa bệnh'), 'TTD'],
   steps: [['Đầu tư bệnh viện', ['CAPEX', 'Số giường']], ['Bác sĩ và thiết bị', ['Số bác sĩ', 'Thiết bị']], ['Khám và điều trị', ['Công suất giường', 'Lượt ngoại trú', 'Ca nội trú']], ['Thanh toán dịch vụ', ['Doanh thu bình quân/lượt, ca', 'BHYT và bảo hiểm thương mại']]],
   formula: ['Doanh thu', 'Ngoại trú (lượt khám × doanh thu bình quân/lượt) + Nội trú (ca hoặc ngày giường × doanh thu tương ứng) + Dịch vụ khác'],
   facts: [['750', 'giường', 'Quy mô giường toàn hệ thống TNH, cuối 2025 (BCTN 2025)']], factSrc: 'BCTN 2025 của TNH',
   charts: ['tnhrev', 'ebitda', 'capex']}
];
const CASH = `<div class="eco-cash" aria-label="Chu kỳ chuyển đổi tiền"><div class="eco-cash-row"><span class="eco-cash-b inv" style="flex:4">Ngày tồn kho</span><span class="eco-cash-b rec" style="flex:5">Ngày phải thu</span></div><div class="eco-cash-row"><span class="eco-cash-b pay" style="flex:6">Ngày phải trả</span><span class="eco-cash-b ccc" style="flex:3">Chu kỳ chuyển đổi tiền</span></div></div>
<div class="eco-ents">${[['DVN (Vinapharm)', 'Tổng công ty nhà nước, giao dịch trên UPCoM từ 05/2017. Công ty con: CPC1 (sản xuất và phân phối), Codupha (phân phối), Dược TW3. Liên kết: Imexpharm, Danapha, Sanofi Việt Nam, Vimedimex.', 'DVN'], ['DKSH Việt Nam', 'Nhà phân phối dược phẩm; phân phối sản phẩm của Pfizer và Grifols.', 'DKSH'], ['Zuellig Pharma Việt Nam', 'Nhà phân phối dược phẩm, thành lập 1999; phân phối thuốc nhập khẩu.', 'Zuellig Pharma']].map(([n, x, c]) => `<div class="eco-ent"><div class="eco-ent-h"><span class="eco-tk${LISTED.has(c) ? '' : ' un'}" data-tk="${esc(c)}">${esc(c)}</span><b>${esc(n)}</b></div><div class="eco-ent-t">${esc(x)}</div></div>`).join('')}</div>`;
const CHART = {
  rev: tab => {
    const tks = tab.k === 'dong' ? ['TRA'] : ['DHG', 'IMP', 'DBD', 'DMC'];
    return {id: 'rev', title: tab.k === 'dong' ? 'Doanh thu thuần của Traphaco theo năm' : 'Doanh thu thuần theo năm', unit: 'tỷ đồng', digits: 0, native: 'bar', cats: YEARS,
      series: tks.map(t => ({name: t, color: TC[t], values: YEARS.map(y => r2(yearSum(t, 'revenue', y)))})), note: 'Tổng 4 quý, chỉ năm đủ 4 quý', src: SRC_FIN};
  },
  gm: () => ({id: 'gm', title: 'Biên lợi nhuận gộp theo năm', unit: '%', digits: 1, native: 'line', zero: false, cats: YEARS,
    series: ['DHG', 'IMP', 'DBD', 'DMC'].map(t => ({name: t, color: TC[t], values: YEARS.map(y => { const r = yearSum(t, 'revenue', y), g = yearSum(t, 'gross', y); return fin(r) && fin(g) && r ? r2(g / r * 100) : null; })})), note: 'Lợi nhuận gộp ÷ doanh thu thuần', src: SRC_FIN}),
  gmsel: () => ({id: 'gmsel', title: 'Biên gộp và chi phí bán hàng của Traphaco', unit: '%', digits: 1, native: 'line', zero: false, cats: YEARS,
    series: [['Biên gộp', 'gross', '#1D2678'], ['Chi phí bán hàng/doanh thu', 'selling', '#c98a00']].map(([n, k, c]) => ({name: n, color: c, values: YEARS.map(y => { const r = yearSum('TRA', 'revenue', y), v = yearSum('TRA', k, y); return fin(r) && fin(v) && r ? r2(v / r * 100) : null; })})), note: 'Chia cho doanh thu thuần năm', src: SRC_FIN}),
  stores: () => ({id: 'stores', title: 'Số nhà thuốc Long Châu cuối kỳ', unit: 'nhà thuốc', digits: 0, native: 'bar', cats: ['2020', '2021', '2022', '2023', '2024', '2025', '6/2026'],
    series: [{name: 'Nhà thuốc Long Châu', color: '#2a9fa3', values: [200, 400, 937, 1497, 1943, 2417, 2639]}], note: 'Cuối năm; mốc cuối là cuối tháng 6/2026', src: 'Nguồn: FPT Retail (BCTN, thông cáo), BSC, ABS, ACBS, báo Pháp luật Doanh nhân'}),
  vacc: () => ({id: 'vacc', title: 'Số trung tâm tiêm chủng Long Châu cuối kỳ', unit: 'trung tâm', digits: 0, native: 'bar', cats: ['2023', '2024', '2025', '6/2026'],
    series: [{name: 'Trung tâm tiêm chủng', color: '#861C52', values: [10, 126, 223, 236]}], note: 'Tách riêng khỏi nhà thuốc; 2023 là năm bắt đầu mở', src: 'Nguồn: FPT Retail (thông cáo), ACBS, Mekong ASEAN, báo Pháp luật Doanh nhân'}),
  tnhrev: () => { const p = F.periods.filter(x => fin(F.data.TNH.revenue[F.periods.indexOf(x)])); return {id: 'tnhrev', title: 'Doanh thu quý của TNH', unit: 'tỷ đồng', digits: 0, native: 'bar', cats: p.map(qLabel),
    series: [{name: 'Doanh thu thuần', color: '#c98a00', values: p.map(x => r2(F.data.TNH.revenue[F.periods.indexOf(x)]))}], note: 'Quý đơn lẻ, BCTC hợp nhất', src: SRC_FIN}; },
  ebitda: () => { const p = F.periods.filter(x => x >= '2024Q1'), d = F.data.TNH;
    const v = p.map(x => { const i = F.periods.indexOf(x), r = d.revenue[i], b = d.pbt[i], l = d.interest[i], a = d.da[i]; return [r, b, l, a].every(fin) && r > 0 ? r2((b + l + a) / r * 100) : null; });
    return {id: 'ebitda', title: 'Biên EBITDA quý của TNH', unit: '%', digits: 1, native: 'line', zero: false, cats: p.map(qLabel), series: [{name: 'Biên EBITDA', color: '#1D2678', values: v}],
      note: 'EBITDA = EBIT + khấu hao; EBIT ≈ lợi nhuận trước thuế + chi phí lãi vay; chia cho doanh thu thuần', src: SRC_FIN}; },
  capex: () => { const p = F.periods.filter(x => x >= '2024Q1'), d = F.data.TNH;
    return {id: 'capex', title: 'CAPEX quý của TNH', unit: 'tỷ đồng', digits: 0, native: 'bar', cats: p.map(qLabel), series: [{name: 'CAPEX', color: '#861C52', values: p.map(x => r2(d.capex[F.periods.indexOf(x)]))}],
      note: 'Tiền chi mua sắm, xây dựng TSCĐ và tài sản dài hạn khác', src: SRC_FIN}; }
};
function mkChart(spec, tabKey) {
  const id = tabKey === 'gmp' ? `duoc-gmp-${spec.id}` : `duoc-bm-${tabKey}-${spec.id}`;
  const c = el('div', 'card eco-chart'); c.dataset.blockId = id; c.dataset.updateKind = 'public'; c.dataset.cadence = 'quarterly'; c.dataset.refreshStatus = 'snapshot';
  c.innerHTML = `<div class="chart-title">${esc(spec.title)}</div><div class="eco-host" id="${id}-host"></div><div class="pw-src">${esc(spec.src)}</div><div class="pw-src-note">${esc(spec.note)}</div>`;
  return {c, spec, host: $('.eco-host', c)};
}
function mountChart(m) {
  const s = m.spec, model = {key: 'bm-' + s.id, categories: s.cats, series: s.series, unit: s.unit, digits: s.digits, stackable: false, native: s.native, zeroBase: s.zero !== false, aria: s.title};
  if (!window.ChartTypes) return;
  ChartTypes.mount(m.host, model, () => { m.host.innerHTML = ChartTypes.render(model, model.native); });
}
const tkOf = t => typeof t === 'string' ? tk(t) : t;

function buildBM() {
  const s = sec('duoc-bm', '02', 'Chuỗi giá trị theo mô hình kinh doanh'); if (!s) return;
  const bar = el('div', 'eco-tabs'); bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Mô hình kinh doanh');
  const body = el('div', 'eco-bm-body'); body.setAttribute('role', 'tabpanel');
  BM.forEach((t, i) => { const b = el('button', 'eco-tab', `<span>${i + 1}</span>${esc(t.t)}`); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.k = t.k; b.id = 'eco-bm-tab-' + t.k; bar.append(b); });
  s.append(bar, body);
  let cur = null, maxH = 0, built = false;
  function render(k) {
    const t = BM.find(x => x.k === k) || BM[0]; cur = t.k;
    $$('.eco-tab', bar).forEach(b => { const on = b.dataset.k === cur; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    body.setAttribute('aria-labelledby', 'eco-bm-tab-' + cur);
    const steps = t.steps.map(([name, vars, big, bigLab, bigTip], i) => `<div class="eco-step"><div class="eco-step-h"><span>${i + 1}</span>${esc(name)}</div><div class="eco-vars">${vars.map(v => `<span class="eco-var">${esc(v)}</span>`).join('')}</div>${big ? `<div class="eco-fact" data-tip="${esc(bigTip || '')}"><b>${esc(big)}</b><span>${esc(bigLab)}</span></div>` : ''}</div>`).join('');
    const facts = t.facts ? `<div class="eco-facts">${t.facts.map(([v, u, l]) => `<div class="eco-fact2"><b>${esc(v)}</b><span class="eco-u">${esc(u)}</span><span class="eco-l">${esc(l)}</span></div>`).join('')}<span class="eco-fs">Nguồn: ${esc(t.factSrc)}</span></div>` : '';
    const formula = t.formula ? `<div class="eco-formula"><span class="eco-fk">Công thức</span><b>${esc(t.formula[0])}</b><span class="eco-eq">${t.formula[2] || '≈'}</span><span>${esc(t.formula[1])}</span></div>` : '';
    body.innerHTML = `<div class="eco-rep"><span class="eco-rep-l">Doanh nghiệp đại diện</span>${tks(t.tk.map(tkOf))}</div><div class="eco-chev">${steps}</div>${formula}${t.cash ? CASH : ''}${facts}<div class="eco-chs"></div>`;
    const chs = $('.eco-chs', body), ms = t.charts.map(c => mkChart(CHART[c](t), t.k));
    if (!ms.length) chs.remove(); else { ms.forEach(m => chs.append(m.c)); if (ms.length % 2) ms.at(-1).c.classList.add('eco-wide'); ms.forEach(m => mountChart(m)); }
    raf(() => { maxH = Math.max(maxH, body.offsetHeight); body.style.minHeight = maxH + 'px'; });
  }
  bar.addEventListener('click', e => { const b = e.target.closest('.eco-tab'); if (b) render(b.dataset.k); });
  bar.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; e.preventDefault(); const bs = $$('.eco-tab', bar), j = (bs.findIndex(b => b.dataset.k === cur) + d + bs.length) % bs.length; bs[j].click(); bs[j].focus(); });
  body.addEventListener('click', e => { const t = e.target.closest('.eco-tk'); if (t) { e.stopPropagation(); popover(t, ownersOf()); } });
  // Dựng khi thẻ hiện (sub-tab đang đóng thì chờ đến lúc đo được chiều rộng).
  const start = () => { if (built || !s.offsetWidth) return; built = true; render(cur || 'tan'); };
  if (window.ResizeObserver) new ResizeObserver(start).observe(s);
  window.addEventListener('pharma:frame', () => setTimeout(start, 50));
  setTimeout(start, 300);
  window.PharmaEco = Object.assign(window.PharmaEco || {}, {openTab(k) { if (!BM.some(x => x.k === k)) return; built = true; render(k); s.scrollIntoView({behavior: 'smooth', block: 'start'}); }});
}
let _owners = null;
function ownersOf() { if (_owners) return _owners; _owners = {}; Object.entries(NODES).forEach(([id, n]) => (n.tk || []).forEach(t => { (_owners[t.code] ||= []).includes(id) || _owners[t.code].push(id); })); BM.forEach(b => b.tk.map(tkOf).forEach(t => { (_owners[t.code] ||= []); })); return _owners; }

/* ============ Mục 03: tiêu chuẩn sản xuất và tiếp cận thị trường ============ */
const GMP = [
  {k: 'who', t: 'WHO-GMP', d: 'Thực hành tốt sản xuất thuốc theo khuyến nghị của Tổ chức Y tế Thế giới.',
   rows: [], todo: []},  // 03/12/2026: DBD GMP-WHO chỉ thấy qua đoạn trích tìm kiếm, trang nguồn dựng bằng JS không đọc được nguyên văn → không hiện
  {k: 'eu', t: 'EU-GMP', d: 'Thực hành tốt sản xuất thuốc theo hướng dẫn của Liên minh châu Âu.',
   rows: [['DHG', 'Nhà máy Betalactam đạt EU-GMP (công bố 22/12/2025); nhà máy Non-Betalactam: 5/6 dây chuyền EU-GMP/Japan-GMP', 'BCTN 2025, ZNews'], ['IMP', '12 dây chuyền EU-GMP tại IMP2, IMP3, IMP4', 'Imexpharm, 02/2026'], ['DMC', 'Nhà máy Non-Betalactam 1 đạt EU-GMP', 'Diễn đàn Doanh nghiệp, 30/07/2026']],
   todo: [['TRA', 'dự án nhà máy EU-GMP tại Hưng Yên']]},
  {k: 'jp', t: 'Japan-GMP', d: 'Thực hành tốt sản xuất thuốc theo quy định của Nhật Bản.',
   rows: [['DHG', 'Dây chuyền Non-Betalactam (viên nén, viên bao phim) được Cục QLD công nhận từ 2020; thuộc 5/6 dây chuyền EU-GMP/Japan-GMP', 'BCTN 2025, DHG']], todo: []}
];
const FLOW = ['Tiêu chuẩn nhà máy', 'Năng lực sản xuất thuốc', 'Đăng ký lưu hành', 'Tiếp cận thị trường', 'Doanh thu'];
const BOX = [
  ['Năng lực GMP', ['Số dây chuyền chứng nhận'], [['IMP', '12 dây chuyền EU-GMP'], ['DHG', '5/6 dây chuyền Non-Betalactam EU-GMP/Japan-GMP']]],
  ['Hồ sơ và đăng ký thuốc', ['Số thuốc được cấp đăng ký'], 'reg'],
  ['Điều kiện tiếp cận kênh bán', ['Danh mục đủ điều kiện nhóm thầu'], 'groups'],
  ['Doanh thu thực tế', ['Giá trị trúng thầu', 'Sản lượng tiêu thụ'], [['IMP', 'Doanh thu kênh ETC 2025: 1.540,5 tỷ đồng (doanh thu gộp 2.914,3 tỷ)'], ['DBD', 'Doanh thu kênh bệnh viện 2025: 1.173,9 tỷ đồng']]]
];
const QL = q => q.replace(/(\d{4})-Q(\d)/, 'Q$2/$1');
const TCOL = {DHG: '#1D2678', IMP: '#2a9fa3', DBD: '#c98a00', DMC: '#861C52', DVN: '#8997D6', TRA: '#2E8B57'};
function buildGmp() {
  const s = sec('duoc-gmp', '03', 'Tiêu chuẩn sản xuất và khả năng tiếp cận thị trường'); if (!s) return;
  s.insertAdjacentHTML('beforeend', `<div class="eco-flow" aria-label="Chuỗi từ tiêu chuẩn nhà máy đến doanh thu">${FLOW.map((t, i) => `<div class="eco-flow-s"><span>${i + 1}</span>${esc(t)}</div>`).join('')}</div>`);
  // 3.1 ba thẻ GMP
  const cards = el('div', 'eco-gmp3');
  cards.innerHTML = GMP.map(g => `<div class="eco-gc" data-k="${g.k}"><button type="button" class="eco-gc-h" aria-expanded="false"><span class="eco-gc-t">${esc(g.t)}</span><span class="eco-gc-d">${esc(g.d)}</span><span class="eco-gc-tk">${g.rows.map(r => `<span class="eco-tk${LISTED.has(r[0]) ? '' : ' un'}">${esc(r[0])}</span>`).join('')}</span>${g.rows.length ? '<span class="eco-gc-m">Xem danh sách</span>' : ''}</button><div class="eco-gc-l" hidden>${g.rows.map(([c, t, src]) => `<div class="eco-gr"><span class="eco-tk" data-x>${esc(c)}</span><span class="eco-gr-t">${esc(t)}</span><span class="eco-gr-s">${esc(src)}</span></div>`).join('')}${g.todo.length ? `<div class="eco-gr-h">Đang triển khai</div>${g.todo.map(([c, t]) => `<div class="eco-gr"><span class="eco-tk" data-x>${esc(c)}</span><span class="eco-gr-t">${esc(t)}</span></div>`).join('')}` : ''}</div></div>`).join('');
  cards.addEventListener('click', e => { const t = e.target.closest('.eco-tk[data-tk]'); if (t) { e.stopPropagation(); popover(t, ownersOf()); return; } const h = e.target.closest('.eco-gc-h'); if (!h || !$('.eco-gc-m', h)) return; const l = h.nextElementSibling, open = l.hidden; l.hidden = !open; h.setAttribute('aria-expanded', String(open)); $('.eco-gc-m', h).textContent = open ? 'Thu gọn' : 'Xem danh sách'; });
  s.append(cards);
  // 3.2 bốn hộp
  const box = el('div', 'eco-boxes');
  box.innerHTML = BOX.map(([t, vars, rows], i) => `${i ? '<span class="eco-ar" aria-hidden="true">→</span>' : ''}<div class="eco-box"><div class="eco-box-h"><span>${i + 1}</span>${esc(t)}</div><div class="eco-vars">${vars.map(v => `<span class="eco-var">${esc(v)}</span>`).join('')}</div>${rows === 'reg' ? `<div class="eco-bnote">Cục Quản lý Dược cấp giấy đăng ký lưu hành cho từng thuốc trước khi thuốc được bán</div>` : rows === 'groups' ? `<div class="eco-vars">${[1, 2, 3, 4, 5].map(n => `<span class="eco-c">Nhóm ${n}</span>`).join('')}</div><div class="eco-bnote">Thông tư 40/2025/TT-BYT chia gói thầu thuốc generic thành 5 nhóm theo tiêu chí kỹ thuật</div>` : rows.map(([c, x]) => `<div class="eco-brow"><span class="eco-tk" data-x>${esc(c)}</span><span>${esc(x)}</span></div>`).join('')}</div>`).join('');
  s.append(box);
  // 3.3 hai chart thầu
  if (TEN?.by_ticker) {
    const cov = TEN.coverage || {}, qs = Object.keys(TEN.quarters || {}).sort();
    const tkr = Object.keys(TEN.by_ticker);
    const cats = qs.map(QL);
    const val = (o) => fin(o?.value) ? o.value / 1e9 : 0;
    const s1 = tkr.map(t => ({name: t, color: TCOL[t] || '#6b7392', values: qs.map(q => { const g = TEN.by_ticker[t]?.[q]; return g ? r2(Object.values(g).reduce((a, x) => a + val(x), 0)) : null; })}));
    const groups = ['Nhóm 1', 'Nhóm 2', 'Nhóm 3', 'Nhóm 4', 'Nhóm 5'];
    const s2 = [['vn', 'Thuốc trong nước', '#2938A8'], ['foreign', 'Thuốc nhập khẩu', '#1E9AA0']].map(([k, n, c]) => ({name: n, color: c, values: groups.map(g => r2(qs.reduce((a, q) => a + val(TEN.by_group_origin?.[q]?.[g]?.[k]), 0)))}));
    const scope = cov.complete === false ? `Mẫu ${nf(cov.fetched)}/${nf(cov.total_count)} bản ghi công bố ${cov.from?.split('-').reverse().join('/')}–${cov.to?.split('-').reverse().join('/')}` : 'Toàn bộ kết quả công bố';
    const wrap = el('div', 'eco-chs');
    const a = mkChart({id: 'tender', title: 'Giá trị trúng thầu của doanh nghiệp theo quý', unit: 'tỷ đồng', digits: 0, native: 'bar', cats, series: s1, src: 'Nguồn: Cục Quản lý Dược (kết quả lựa chọn nhà thầu thuốc); FinSuccess tổng hợp', note: `${scope}. Q4/2025 tính từ 30/10; Q4/2026 đến 02/10. Mã DVN gồm CPC1, Codupha`}, 'gmp');
    const b = mkChart({id: 'origin', title: 'Thuốc trong nước và nhập khẩu theo nhóm thầu', unit: 'tỷ đồng', digits: 0, native: 'stack', stackable: true, cats: groups, series: s2, src: 'Nguồn: Cục Quản lý Dược (kết quả lựa chọn nhà thầu thuốc); FinSuccess tổng hợp', note: `${scope}; cộng các quý trong mẫu`}, 'gmp');
    b.spec.stackable = true;
    wrap.append(a.c, b.c); s.append(wrap);
    const draw = () => { if (a.host.dataset.done || !s.offsetWidth) return; a.host.dataset.done = '1'; mountChart(a); mountChartStack(b); };
    if (window.ResizeObserver) new ResizeObserver(draw).observe(s); window.addEventListener('pharma:frame', () => setTimeout(draw, 50)); setTimeout(draw, 300);
  }
}
function mountChartStack(m) {
  const s = m.spec, model = {key: 'bm-' + s.id, categories: s.cats, series: s.series, unit: s.unit, digits: s.digits, stackable: true, native: 'stack', zeroBase: true, aria: s.title};
  if (!window.ChartTypes) return; ChartTypes.mount(m.host, model, () => { m.host.innerHTML = ChartTypes.render(model, 'stack'); });
}

function run() {
  if (document.body.dataset.ecoBuilt) return; document.body.dataset.ecoBuilt = '1';
  F = window.PHARMA_FIN; TEN = window.PHARMA_EXTRA?.dav_tenders;
  buildEcosystem(); buildBM(); buildGmp();
  // Chip mã trong thẻ 03 (data-x) dùng chung kiểu mã nhưng không bấm; gắn data-tk để hover/popover cùng cách.
  $$('.eco-sec [data-x]').forEach(n => { n.removeAttribute('data-x'); n.dataset.tk = n.textContent.trim(); n.classList.toggle('un', !LISTED.has(n.dataset.tk)); });
}
window.addEventListener('sector:ready', () => { const u = new URL(location.href); if (u.searchParams.get('sub') === 'chain' && location.hash === '#mt1') setTimeout(() => scrollTo('duoc-bm'), 300); }); // link cũ ?sub=chain
if (window.SectorBoot) SectorBoot.add(1000, run); else window.addEventListener('load', () => setTimeout(run, 300));
})();
