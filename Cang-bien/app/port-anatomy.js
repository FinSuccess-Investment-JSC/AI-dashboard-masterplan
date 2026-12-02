/* Cảng & kho bãi · Tổng quan › 00 Bản đồ ngành: "giải phẫu ngành" bằng 3 sơ đồ (02/12/2026, prompt redesign chuỗi giá trị).
   01 Chuỗi giá trị logistics hàng hải (Xuất khẩu | Nhập khẩu) + dải doanh nghiệp niêm yết (thanh trải theo khâu tham gia)
   02 Mạng lưới cảng biển: 3 tuyến (trực tiếp, qua trung chuyển, nội Á/nội địa) — sơ đồ cấu trúc, không phải tuyến tàu thực tế
   03 Quy trình vận hành cảng container + nhóm dịch vụ + đơn vị đặc trưng.
   Thay bố cục cũ (Bản đồ ngành 3 card, sơ đồ cg-01, card "Doanh nghiệp kiếm tiền như thế nào?"): các khối cũ nằm trong
   details.of-rest ẩn của port-frame.js, không xóa dữ liệu. Không có số liệu trong module này.
   Phạm vi từng mã đối chiếu với data/port/corridors/*.json (bến, ICD, kho, sà lan có nguồn) và danh sách doanh nghiệp trên trang.
   Bấm mã: phát sự kiện 'port:ticker' — sơ đồ cụm cảng (port-corridor.js) lọc tài sản của mã, không cuộn, không mở cửa sổ. */
(() => {
'use strict';
const host = document.querySelector('[data-block-id="cg-70"]'); if (!host) return;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const C = {src: '#94A3B8', log: '#64748B', port: '#315B91', sea: '#388B91', svc: '#527D72', line: '#CBD5E1'};

/* ---------- 01 chuỗi giá trị ---------- */
// it: [nhãn, tùy chọn?] — mục tùy chọn (không phải container nào cũng đi qua) viền nét đứt.
const ST = {
  x: [
    {k: 'src', c: C.src, t: 'Nguồn hàng', tip: 'Nơi hàng được sản xuất và đóng vào container để xuất khẩu.', it: [['Nhà máy sản xuất'], ['Khu công nghiệp'], ['Doanh nghiệp xuất nhập khẩu']]},
    {k: 'log', c: C.log, t: 'Logistics nội địa', tip: 'Đưa container từ chủ hàng ra cảng. ICD, kho, đóng hàng tùy tuyến, không bắt buộc.', it: [['Vận tải đường bộ'], ['Vận tải sà lan'], ['Kho hàng', 1], ['ICD, depot', 1], ['Đóng, rút hàng container', 1]]},
    {k: 'port', c: C.port, t: 'Cảng biển', tip: 'Điểm chuyển giữa vận tải nội địa và tàu biển: nhận, lưu bãi, bốc xếp container.', it: [['Tiếp nhận container'], ['Lưu bãi'], ['Bốc xếp'], ['Xếp hàng lên tàu']]},
    {k: 'sea', c: C.sea, t: 'Vận tải biển', tip: 'Hãng tàu chở container từ cảng Việt Nam ra thị trường, trực tiếp hoặc qua cảng trung chuyển.', it: [['Hãng tàu quốc tế'], ['Tàu feeder'], ['Tàu mẹ'], ['Tuyến nội Á, tuyến đường dài']]},
    {k: 'dst', c: C.src, t: 'Thị trường đích', tip: 'Hàng được dỡ ở cảng nhập khẩu và giao đến người nhận.', it: [['Cảng trung chuyển', 1], ['Cảng nhập khẩu'], ['Logistics tại thị trường đích'], ['Người nhận hàng']]},
  ],
  m: [
    {k: 'dst', c: C.src, t: 'Thị trường xuất xứ', tip: 'Nơi hàng được gửi đi từ nước ngoài.', it: [['Người gửi hàng nước ngoài'], ['Cảng xuất khẩu'], ['Cảng trung chuyển', 1], ['Logistics tại nước xuất khẩu']]},
    {k: 'sea', c: C.sea, t: 'Vận tải biển', tip: 'Hãng tàu chở container về cảng Việt Nam, trực tiếp hoặc qua cảng trung chuyển.', it: [['Hãng tàu quốc tế'], ['Tàu mẹ'], ['Tàu feeder'], ['Tuyến nội Á, tuyến đường dài']]},
    {k: 'port', c: C.port, t: 'Cảng biển', tip: 'Dỡ container từ tàu, lưu bãi và giao cho chủ hàng hoặc đơn vị vận tải.', it: [['Tiếp nhận tàu'], ['Dỡ container'], ['Lưu bãi'], ['Giao container']]},
    {k: 'log', c: C.log, t: 'Logistics nội địa', tip: 'Đưa container từ cảng về người nhận. ICD, kho, rút hàng tùy tuyến, không bắt buộc.', it: [['Vận tải đường bộ'], ['Vận tải sà lan'], ['ICD, depot', 1], ['Kho hàng', 1], ['Rút hàng container', 1]]},
    {k: 'src', c: C.src, t: 'Người nhận hàng', tip: 'Nhà máy, doanh nghiệp nhập khẩu, phân phối nhận hàng.', it: [['Nhà máy sản xuất'], ['Khu công nghiệp'], ['Doanh nghiệp nhập khẩu, phân phối']]},
  ],
};
// Doanh nghiệp niêm yết: khâu tham gia (khóa công đoạn) + phạm vi (theo tài sản có trong dữ liệu trang).
const TK = [
  ['TCL', 'Tân Cảng Logistics', ['log'], 'Giao nhận, kho bãi, ICD, depot sau cảng'],
  ['STG', 'Sotrans', ['log', 'port'], 'ICD Sotrans, kho, sà lan; cảng Long Bình qua công ty con SWC'],
  ['GMD', 'Gemadept', ['log', 'port'], 'Khai thác cảng (Nam Đình Vũ, Gemalink…); ICD Phước Long, kho, sà lan'],
  ['CDN', 'Cảng Đà Nẵng', ['log', 'port'], 'Cảng Tiên Sa; trung tâm logistics Hòa Vang'],
  ['PHP', 'Cảng Hải Phòng', ['port'], 'Cảng Hoàng Diệu Chùa Vẽ, Tân Vũ; góp vốn bến 3–4 Lạch Huyện'],
  ['SGP', 'Cảng Sài Gòn', ['port'], 'Tân Thuận, Hiệp Phước; góp vốn SP-PSA, SSIT, CMIT'],
  ['VSC', 'Viconship', ['port'], 'Cảng Xanh, VIP Greenport, Nam Hải Đình Vũ'],
  ['DVP', 'Cảng Đình Vũ', ['port'], 'Cảng Đình Vũ (Hải Phòng)'],
  ['PDN', 'Cảng Đồng Nai', ['port'], 'Cảng Đồng Nai (Long Bình Tân), Gò Dầu'],
  ['HAH', 'Hải An', ['port', 'sea'], 'Đội tàu container nội Á; cảng Hải An'],
];
let dir = 'x', pin = '';
function chain() {
  const stg = ST[dir], col = k => stg.findIndex(s => s.k === k) + 1;
  // xếp thanh vào các làn không chồng nhau
  // Mã tham gia nhiều khâu: thanh ngang trải qua các khâu (xếp vào làn không chồng nhau); mã một khâu: chip gom trong cột của khâu đó (hàng cuối).
  const lanes = [];
  const all = TK.map(([t, n, ks, d]) => { const cs = ks.map(col), a = Math.min(...cs), b = Math.max(...cs); return {t, n, a, b, d, ks}; });
  const bars = all.filter(x => x.b > x.a).sort((p, q) => (p.a - q.a) || ((q.b - q.a) - (p.b - p.a))), one = all.filter(x => x.b === x.a);
  bars.forEach(x => { let i = lanes.findIndex(l => l.every(y => x.b < y.a || x.a > y.b)); if (i < 0) { lanes.push([]); i = lanes.length - 1; } lanes[i].push(x); x.lane = i + 1; });
  const cols = [...new Set(one.map(x => x.a))];
  const btn = (x, cls, style) => `<button type="button" class="${cls}${pin === x.t ? ' on' : ''}" data-tk="${x.t}" data-ks="${x.ks.join(' ')}"${style ? ` style="${style}"` : ''} data-tip="${esc(`<b>${x.t} · ${x.n}</b><br>${x.d}`)}"><b>${x.t}</b>${cls === 'pa-bar' ? `<span>${esc(x.n)}</span>` : ''}</button>`;
  return `<div class="pa-flow" style="--n:${stg.length}">${stg.map((s, i) => `<div class="pa-node${s.k === 'port' ? ' pa-hub' : ''}" data-st="${s.k}" style="--c:${s.c}" tabindex="0" data-tip="${esc(s.tip)}">
      <div class="pa-nh"><span class="pa-no">${String(i + 1).padStart(2, '0')}</span>${esc(s.t)}</div>
      <ul>${s.it.map(([x, o]) => `<li${o ? ' class="opt"' : ''}>${esc(x)}</li>`).join('')}</ul></div>${i < stg.length - 1 ? `<div class="pa-arr" data-a="${s.k}|${stg[i + 1].k}" aria-hidden="true"><svg viewBox="0 0 24 12"><path d="M0 6H20"/><path d="M15 1.5L21 6L15 10.5"/></svg></div>` : ''}`).join('')}</div>
    <div class="pa-lh"><span>Doanh nghiệp niêm yết</span><i></i><em class="pa-optk"><b></b>Mắt xích tùy tuyến</em></div>
    <div class="pa-lanes" style="--n:${stg.length};--l:${lanes.length}">${bars.map(x => btn(x, 'pa-bar', `grid-column:${2 * x.a - 1} / ${2 * x.b};grid-row:${x.lane}`)).join('')}
      ${cols.map(c => `<div class="pa-chips" style="grid-column:${2 * c - 1} / ${2 * c};grid-row:${lanes.length + 1}">${one.filter(x => x.a === c).map(x => btn(x, 'pa-bar pa-chip')).join('')}</div>`).join('')}</div>`;
}

/* ---------- 02 mạng lưới cảng ---------- */
const R = [
  {k: 'd', c: '#1D2E5A', t: 'Tuyến 01 · Vận chuyển trực tiếp', n: [[1, 'Cảng nước sâu', 'Lạch Huyện · Cái Mép'], [4, 'Tàu mẹ', ''], [5, 'Quốc tế', 'Bắc Mỹ · châu Âu · châu Á']]},
  {k: 't', c: '#388B91', t: 'Tuyến 02 · Qua cảng trung chuyển', n: [[1, 'Cảng feeder', ''], [2, 'Tàu feeder', ''], [3, 'Cảng trung chuyển', 'Singapore · Port Klang · HK'], [4, 'Tàu mẹ', ''], [5, 'Quốc tế', '']]},
  {k: 'r', c: '#7A8CA3', t: 'Tuyến 03 · Nội Á, nội địa', n: [[1, 'Cảng khu vực', ''], [2, 'Tàu container', ''], [5, 'Cảng đích', 'Nội Á · nội địa']]},
];
function network() {
  const W = 860, X0 = 150, CW = 128, G = (W - 8 - X0 - 5 * CW) / 4, NH = 42, RY = [66, 200, 334], H = 380, cx = c => X0 + (c - 1) * (CW + G);
  let s = `<svg class="pa-net" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sơ đồ ba tuyến vận chuyển container"><defs><marker id="pa-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>`;
  // nút nguồn hàng
  const sy = RY[1] - 32;
  s += `<g class="pa-src"><rect x="10" y="${sy}" width="104" height="64" rx="8"/><text x="62" y="${sy + 29}" text-anchor="middle" class="pa-nt">Nguồn hàng</text><text x="62" y="${sy + 46}" text-anchor="middle" class="pa-ns">Việt Nam</text></g>`;
  R.forEach((r, i) => {
    const y = RY[i];
    let g = `<text x="${cx(2)}" y="${y - NH / 2 - 9}" class="pa-rt" fill="${r.c}">${esc(r.t)}</text>`;
    // nhánh từ nguồn: đường vuông góc, trục dọc ở x=132
    const p = i === 1 ? `M114 ${y}H${X0}` : `M114 ${RY[1] + (i ? 14 : -14)}H132V${y}H${X0}`;
    g += `<path class="pa-ln" d="${p}" stroke="${r.c}" marker-end="url(#pa-ah)"/>`;
    r.n.forEach(([c, t, sub], j) => {
      const x = cx(c);
      if (j) { const pc = r.n[j - 1][0]; g += `<path class="pa-ln" d="M${cx(pc) + CW} ${y}H${x}" stroke="${r.c}" marker-end="url(#pa-ah)"/>`; }
      const ship = /^Tàu/.test(t);
      g += `<g class="pa-rn${ship ? ' ship' : ''}"><rect x="${x}" y="${y - NH / 2}" width="${CW}" height="${NH}" rx="7" stroke="${r.c}"/>
        <text x="${x + CW / 2}" y="${y + 5}" text-anchor="middle" class="pa-nt">${esc(t)}</text>${sub ? `<text x="${c === 5 ? x + CW : x + CW / 2}" y="${c === 1 ? y - NH / 2 - 8 : y + NH / 2 + 16}" text-anchor="${c === 5 ? 'end' : 'middle'}" class="pa-ns">${esc(sub)}</text>` : ''}
        ${sub ? `<title>${esc(t + ': ' + sub)}</title>` : ''}</g>`;
    });
    s += `<g class="pa-route" data-r="${r.k}" tabindex="0">${g}</g>`;
  });
  // sà lan nội địa: nét đứt nối cảng khu vực/feeder lên cảng nước sâu (đi trong khe giữa các nút, không xuyên nút)
  const bx = cx(1) + CW / 2;
  s += `<path class="pa-barge" d="M${bx} ${RY[1] - NH / 2}V${RY[0] + NH / 2 + 4}" marker-end="url(#pa-ah)"/><path class="pa-barge" d="M${bx} ${RY[2] - NH / 2}V${RY[1] + NH / 2 + 4}" marker-end="url(#pa-ah)"/>
    <text x="${bx - 7}" y="${(RY[0] + RY[1]) / 2 + 10}" text-anchor="end" class="pa-bl">Sà lan</text>`;
  return s + '</svg>';
}

/* ---------- 03 vận hành cảng container ---------- */
const I = {  // line-art 48×36
  gate: '<path d="M6 32V10h36v22"/><path d="M6 14h36"/><path d="M14 32V18h20v14"/><path d="M14 22h20M14 26h20"/>',
  yard: '<rect x="4" y="22" width="12" height="9"/><rect x="18" y="22" width="12" height="9"/><rect x="32" y="22" width="12" height="9"/><rect x="11" y="12" width="12" height="9"/><rect x="25" y="12" width="12" height="9"/>',
  move: '<path d="M6 31V8M42 31V8M6 8h36"/><rect x="18" y="12" width="12" height="7"/><rect x="10" y="22" width="20" height="7"/><path d="M30 25h7l3 4"/><circle cx="14" cy="31" r="2"/><circle cx="34" cy="31" r="2"/>',
  berth: '<path d="M10 33V6h4v27M10 10h30M14 6l-4 4"/><path d="M30 10v8"/><rect x="26" y="18" width="8" height="5"/><path d="M2 33h44"/>',
  ship: '<path d="M3 24h42l-5 9H8z"/><rect x="10" y="16" width="8" height="8"/><rect x="18" y="16" width="8" height="8"/><rect x="26" y="16" width="8" height="8"/><rect x="14" y="9" width="8" height="7"/><path d="M38 24v-12h4v12"/>',
};
const OPS = [
  ['gate', 'Cổng cảng', ['Tiếp nhận container', 'Kiểm tra chứng từ', 'Giao nhận hàng']],
  ['yard', 'Bãi container', ['Lưu trữ container', 'Sắp xếp container', 'Khu container lạnh']],
  ['move', 'Vận chuyển nội bộ', ['Xe đầu kéo nội bộ', 'Cẩu bãi (RTG)', 'Điều chuyển container']],
  ['berth', 'Cầu bến', ['Tiếp nhận tàu', 'Điều phối cầu bến', 'Cẩu bờ (STS)']],
  ['ship', 'Xếp dỡ hàng hóa', ['Xếp container lên tàu', 'Dỡ container từ tàu', 'Giao nhận container']],
];
const SVC = ['Giao nhận tại cảng', 'Lưu bãi', 'Container lạnh', 'Cầu bến (nếu thuộc phạm vi khai thác)', 'Bốc xếp container', 'Dịch vụ phụ trợ khác'];
const UNIT = [['TEU', 'đơn vị quy đổi sản lượng container'], ['TEU/năm', 'công suất khai thác container'], ['USD/container, VND/container', 'giá dịch vụ container'], ['DWT', 'trọng tải toàn phần của tàu'], ['m', 'chiều dài cầu bến, độ sâu luồng']];
function ops() {
  return `<div class="pa-ops">${OPS.map(([k, t, it], i) => `<div class="pa-op" tabindex="0"><svg viewBox="0 0 48 36" aria-hidden="true">${I[k]}</svg><div class="pa-nh"><span class="pa-no">${String(i + 1).padStart(2, '0')}</span>${esc(t)}</div><ul>${it.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>${i < OPS.length - 1 ? '<div class="pa-arr sm" aria-hidden="true"><svg viewBox="0 0 24 12"><path d="M0 6H20"/><path d="M15 1.5L21 6L15 10.5"/></svg></div>' : ''}`).join('')}</div>
    <div class="pa-strip"><span class="pa-sl">Nhóm dịch vụ thu phí</span>${SVC.map(x => `<span class="pa-svc">${esc(x)}</span>`).join('')}</div>
    <div class="pa-strip pa-units"><span class="pa-sl">Đơn vị đặc trưng</span>${UNIT.map(([u, d]) => `<span><b>${esc(u)}</b> ${esc(d)}</span>`).join('')}</div>`;
}

/* ---------- dựng + tương tác ---------- */
function render() {
  host.classList.add('pa-card');
  host.innerHTML = `<section class="pa-v pa-v1"><header class="pa-vh"><h4><span>01</span>Chuỗi giá trị logistics hàng hải</h4>
      <div class="pa-tog" role="tablist" aria-label="Chiều hàng"><button type="button" role="tab" data-dir="x" aria-selected="${dir === 'x'}">Xuất khẩu</button><button type="button" role="tab" data-dir="m" aria-selected="${dir === 'm'}">Nhập khẩu</button></div></header>
      <div class="pa-chain">${chain()}</div></section>
    <div class="pa-two"><section class="pa-v pa-v2"><header class="pa-vh"><h4><span>02</span>Mạng lưới cảng biển và tuyến vận chuyển</h4></header><div class="pa-netw">${network()}</div>
        <div class="pa-key"><span><i style="background:#1D2E5A"></i>Trực tiếp</span><span><i style="background:#388B91"></i>Qua trung chuyển</span><span><i style="background:#7A8CA3"></i>Nội Á, nội địa</span><span><i class="dash"></i>Sà lan nội địa</span></div></section>
      <section class="pa-v pa-v3"><header class="pa-vh"><h4><span>03</span>Quy trình vận hành tại cảng container</h4></header>${ops()}</section></div>`;
  wire();
}
let tip;
function showTip(e, html) { if (!html) return; tip = tip || Object.assign(document.createElement('div'), {className: 'pa-tipbox'}); if (!tip.isConnected) document.body.append(tip);
  tip.innerHTML = html; tip.hidden = false; const r = e.target.getBoundingClientRect?.() || {left: e.clientX, bottom: e.clientY};
  const x = (e.clientX ?? r.left) + 12, y = (e.clientY ?? r.bottom) + 14; tip.style.left = Math.min(x, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = Math.min(y, innerHeight - tip.offsetHeight - 8) + 'px'; }
const hideTip = () => { if (tip) tip.hidden = true; };
function focusKs(ks) {
  const ch = host.querySelector('.pa-chain'); ch.classList.toggle('pa-focus', !!ks);
  ch.querySelectorAll('.pa-node').forEach(n => n.classList.toggle('lit', !!ks && ks.includes(n.dataset.st)));
  ch.querySelectorAll('.pa-arr').forEach(a => { const [p, q] = a.dataset.a.split('|'); a.classList.toggle('lit', !!ks && ks.includes(p) && ks.includes(q)); });
}
function wire() {
  host.querySelectorAll('[data-dir]').forEach(b => b.addEventListener('click', () => { if (dir === b.dataset.dir) return; dir = b.dataset.dir;
    const ch = host.querySelector('.pa-chain'); ch.style.minHeight = Math.max(ch.offsetHeight, parseFloat(ch.style.minHeight) || 0) + 'px'; ch.classList.add('pa-swap');  // giữ chiều cao khung khi đổi chiều
    setTimeout(() => { ch.innerHTML = chain(); ch.classList.remove('pa-swap'); host.querySelectorAll('[data-dir]').forEach(x => x.setAttribute('aria-selected', x.dataset.dir === dir)); wireChain(); if (pin) focusKs(TK.find(t => t[0] === pin)[2]); }, 160); }));
  wireChain();
  host.querySelectorAll('.pa-route').forEach(g => { const on = () => { host.querySelector('.pa-net').classList.add('pa-rf'); g.classList.add('lit'); }, off = () => { host.querySelector('.pa-net').classList.remove('pa-rf'); g.classList.remove('lit'); };
    g.addEventListener('mouseenter', on); g.addEventListener('mouseleave', off); g.addEventListener('focus', on); g.addEventListener('blur', off); });
  host.querySelectorAll('.pa-op').forEach(o => { o.addEventListener('mouseenter', () => host.querySelector('.pa-ops').classList.add('pa-focus')); o.addEventListener('mouseleave', () => host.querySelector('.pa-ops').classList.remove('pa-focus')); });
  // hiện dần một lần khi cuộn tới
  const reveal = () => host.classList.add('pa-in');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.IntersectionObserver) reveal();
  else { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { reveal(); io.disconnect(); } }, {threshold: 0.15}); io.observe(host); }
}
function wireChain() {
  host.querySelectorAll('.pa-node').forEach(n => { n.addEventListener('mouseenter', e => { focusKs([n.dataset.st]); showTip(e, esc(n.dataset.tip)); }); n.addEventListener('mousemove', e => showTip(e, esc(n.dataset.tip)));
    n.addEventListener('mouseleave', () => { hideTip(); focusKs(pin ? TK.find(t => t[0] === pin)[2] : null); }); });
  host.querySelectorAll('.pa-bar').forEach(b => { const ks = b.dataset.ks.split(' ');
    b.addEventListener('mouseenter', e => { focusKs(ks); showTip(e, b.dataset.tip); }); b.addEventListener('mousemove', e => showTip(e, b.dataset.tip));
    b.addEventListener('mouseleave', () => { hideTip(); focusKs(pin ? TK.find(t => t[0] === pin)[2] : null); });
    b.addEventListener('click', () => { pin = pin === b.dataset.tk ? '' : b.dataset.tk; host.querySelectorAll('.pa-bar').forEach(x => x.classList.toggle('on', x.dataset.tk === pin)); focusKs(pin ? ks : null);
      window.dispatchEvent(new CustomEvent('port:ticker', {detail: pin})); }); });
}
if (window.SectorBoot) SectorBoot.add(1650, render); else document.addEventListener('DOMContentLoaded', render);
})();
