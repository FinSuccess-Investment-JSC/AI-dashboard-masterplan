/* Thép · Tổng quan › Bản đồ ngành › Chuỗi giá trị ngành thép Việt Nam (th-05). 02/12/2026, người dùng yêu cầu:
   gộp hai module cũ (th-05 quy trình dạng slide + th-01 "Chuỗi giá trị và vị trí doanh nghiệp niêm yết") thành MỘT sơ đồ 5 cột
   NGUYÊN LIỆU → CÔNG NGHỆ SẢN XUẤT → SẢN PHẨM THÉP → HẠ NGUỒN → THỊ TRƯỜNG TIÊU THỤ, mã niêm yết là chip ngay trong khâu,
   và một hàng 4 biểu đồ thanh ngang cao bằng nhau (chi phí BOF, chi phí EAF, tiêu thụ nội địa, xuất khẩu; thang 0–100%).
   - Khâu là HTML (chữ tự xuống dòng), đường nối là SVG phủ lên, tính lại theo vị trí thật mỗi khi khung đổi cỡ (ResizeObserver,
     kể cả lúc sub-tab đang ẩn được mở). Tuyến BF–BOF màu navy, tuyến EAF màu teal; EAF không nối tiếp BOF.
   - Rê chuột / focus / chạm vào khâu: sáng các khâu thượng nguồn và hạ nguồn liên quan, mờ nhánh khác. Không cần tương tác để đọc.
   - Mã theo cấp nhà máy ở data/steel/capacity/plants.json: HPG lò cao–BOF (Hải Dương, Dung Quất); TVN (Thép Miền Nam, Vina Kyoei),
     VIS, TIS lò điện EAF; POM lò điện theo bảng Doanh nghiệp theo dõi (th-04); tôn mạ HSG, NKG, GDA, HPG (Phố Nối), VGS; ống HPG, HSG,
     NKG, VGS; cán nguội HSG, VGS; thương mại TLH, SMC. Formosa (chưa niêm yết) là chip xám.
   - Số tỷ trọng giữ nguyên từ bản th-05 cũ (FinSuccess tự tổng hợp, không ghi kỳ); không thêm số mới.
   - Bỏ khỏi sơ đồ: thuế phòng vệ (CBPG, Mục 232, CBAM) — đã có ở Bức tranh ngành › 05 Chính sách (data/steel/policy.json). */
(() => {
'use strict';
if (document.body.dataset.sector !== 'steel') return;
const host = document.getElementById('steel-vc'); if (!host || host.dataset.done) return; host.dataset.done = '1';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const NAME = {HPG: 'Tập đoàn Hòa Phát', POM: 'Thép Pomina', TVN: 'Tổng công ty Thép Việt Nam (VNSteel)', VIS: 'Thép Việt Ý', TIS: 'Gang thép Thái Nguyên',
  HSG: 'Tập đoàn Hoa Sen', NKG: 'Thép Nam Kim', GDA: 'Tôn Đông Á', VGS: 'Ống thép Việt Đức VG PIPE', TLH: 'Thép Tiến Lên', SMC: 'Đầu tư Thương mại SMC'};
const TIP = {HPG: {bf: 'Hòa Phát Hải Dương, Dung Quất 1+2: lò cao – BOF', coat: 'Tôn Hòa Phát Phố Nối', pipe: 'Ống thép Hòa Phát'},
  TVN: {eaf: 'Thép Miền Nam, Vina Kyoei (liên doanh): lò điện'}, VIS: {eaf: 'Thép Việt Ý: lò điện'}, TIS: {eaf: 'Gang thép Thái Nguyên: lò điện (theo dữ liệu nhà máy)', long: 'thép xây dựng, thép hình'},
  POM: {eaf: 'Phôi lò điện (bảng Doanh nghiệp theo dõi); không có trong dữ liệu nhà máy'}};
const chip = (t, k) => `<span class="svc-tk" title="${esc(t + ' · ' + (NAME[t] || '') + (TIP[t]?.[k] ? ' — ' + TIP[t][k] : ''))}">${t}</span>`;
const mute = (t, tip) => `<span class="svc-tk svc-tk-x" title="${esc(tip)}">${esc(t)}</span>`;
const tag = t => `<span class="svc-ct">${esc(t)}</span>`;

// [id, cột lưới, hàng lưới (+span), tông, html]
const N = [
  ['ore', 1, '2 / span 2', 'bf', `<div class="svc-k">Nhập khẩu là chính</div><div class="svc-t">Quặng sắt, than luyện cốc</div><div class="svc-tags" title="Chủ yếu nhập khẩu từ Úc, Brazil và một số nước khu vực châu Á">${['Úc', 'Brazil', 'Trung Quốc', 'Nhật Bản'].map(tag).join('')}</div>`],
  ['scrap', 1, '4 / span 2', 'eaf', `<div class="svc-k">Trong nước + nhập khẩu</div><div class="svc-t">Thép phế, điện</div><div class="svc-s"><b>&gt; 50%</b> thép phế nhập khẩu từ các nước phát triển</div><div class="svc-tags">${['Nhật Bản', 'Mỹ', 'Úc', 'Hồng Kông'].map(tag).join('')}</div>`],
  ['bf', 2, '2', 'bf', `<div class="svc-k">Tuyến BF–BOF</div><div class="svc-t">Lò cao (BF)</div><div class="svc-s">ra gang lỏng · trợ dung: đá vôi, dolomit</div><div class="svc-tks">${chip('HPG', 'bf')}${mute('Formosa', 'Formosa Hà Tĩnh — chưa niêm yết')}</div>`],
  ['bof', 3, '2', 'bf', `<div class="svc-k">Tuyến BF–BOF</div><div class="svc-t">Lò thổi oxy (BOF)</div><div class="svc-s">gang lỏng → thép lỏng</div><div class="svc-tks">${chip('HPG', 'bf')}${mute('Formosa', 'Formosa Hà Tĩnh — chưa niêm yết')}</div>`],
  ['eaf', 2, '4', 'eaf', `<div class="svc-k">Tuyến EAF</div><div class="svc-t">Lò hồ quang điện (EAF)</div><div class="svc-tks">${['TVN', 'POM', 'VIS', 'TIS'].map(t => chip(t, 'eaf')).join('')}</div><div class="svc-sub" title="Lò cảm ứng cũng nấu thép phế; các nhà máy IF trong dữ liệu (Vina One, Việt Nhật, VAS Nghi Sơn) chưa niêm yết">+ Lò cảm ứng (IF)</div>`],
  ['liq', 3, '3 / span 2', 'flow', `<div class="svc-t">Thép lỏng</div><div class="svc-s">đúc liên tục thành phôi</div>`],
  ['billet', 4, '2', 'flow', `<div class="svc-t">Phôi vuông, bloom</div><div class="svc-s">cán tiếp hoặc bán ra thị trường</div>`],
  ['slab', 4, '4', 'flow', `<div class="svc-t">Phôi dẹt</div>`],
  ['long', 5, '2', 'flow', `<div class="svc-t">Thép xây dựng, thép hình</div><div class="svc-tks">${['HPG', 'POM', 'TVN', 'VIS', 'TIS'].map(t => chip(t, 'long')).join('')}</div>`],
  ['hrc', 5, '4', 'flow', `<div class="svc-t">Thép cuộn cán nóng (HRC)</div><div class="svc-tks">${chip('HPG', 'hrc')}${mute('Formosa', 'Formosa Hà Tĩnh — chưa niêm yết')}</div>`],
  ['hrcimp', 5, '5', 'imp', `<div class="svc-k">Nguồn cung bổ sung</div><div class="svc-t">HRC nhập khẩu</div><div class="svc-s">chủ yếu Trung Quốc</div>`],
  ['trade', 6, '2', 'flow', `<div class="svc-t">Thương mại, phân phối thép</div><div class="svc-tks">${chip('TLH')}${chip('SMC')}</div>`],
  ['crc', 6, '3', 'flow', `<div class="svc-t">Thép cán nguội (CRC)</div><div class="svc-tks">${chip('HSG')}${chip('VGS')}</div>`],
  ['coat', 6, '4', 'flow', `<div class="svc-t">Tôn mạ kẽm <i class="svc-ar">→</i> tôn mạ màu</div><div class="svc-tks">${['HSG', 'NKG', 'GDA', 'HPG', 'VGS'].map(t => chip(t, 'coat')).join('')}</div>`],
  ['pipe', 6, '5', 'flow', `<div class="svc-t">Ống thép</div><div class="svc-s">từ HRC hoặc CRC</div><div class="svc-tks">${['HPG', 'HSG', 'NKG', 'VGS'].map(t => chip(t, 'pipe')).join('')}</div>`],
  ['dom', 8, '2 / span 2', 'mk', `<div class="svc-t">Nội địa</div><ul class="svc-ls">${['Xây dựng dân dụng', 'Cơ sở hạ tầng', 'Cơ khí, nhà xưởng', 'Ô tô', 'Thiết bị gia dụng'].map(x => `<li>${x}</li>`).join('')}</ul>`],
  ['exp', 8, '4 / span 2', 'mk', `<div class="svc-t">Xuất khẩu</div><ul class="svc-ls">${['ASEAN', 'EU', 'Mỹ', 'Hàn Quốc', 'Thị trường khác'].map(x => `<li>${x}</li>`).join('')}</ul>`],
];
// [từ, đến, loại, kiểu đường, nhãn]; kiểu: h = ngang (phải → trái), v = dọc (dưới → trên hoặc trên → dưới), br = móc bên trái, top/bot = đi rãnh trên/dưới tới bus thị trường, bus = qua bus thị trường
const E = [
  ['ore', 'bf', 'bf', 'h'], ['bf', 'bof', 'bf', 'h'], ['bof', 'liq', 'bf', 'v'],
  ['scrap', 'eaf', 'eaf', 'h'], ['eaf', 'liq', 'eaf', 'h'],
  ['liq', 'billet', 'flow', 'h'], ['liq', 'slab', 'flow', 'h'], ['billet', 'long', 'flow', 'h'], ['slab', 'hrc', 'flow', 'h'],
  ['hrcimp', 'hrc', 'imp', 'v'],
  ['long', 'trade', 'flow', 'h'], ['hrc', 'crc', 'flow', 'h'], ['crc', 'coat', 'flow', 'v'], ['hrc', 'pipe', 'flow', 'h'], ['crc', 'pipe', 'flow', 'br'],
  ...['dom', 'exp'].flatMap(m => [['long', m, 'mk', 'top'], ['trade', m, 'mk', 'bus'], ['coat', m, 'mk', 'bus'], ['pipe', m, 'mk', 'bus'], ['hrc', m, 'mk', 'bot']]),
];
const HEAD = [['Nguyên liệu', '1'], ['Công nghệ sản xuất', '2 / span 2'], ['Sản phẩm thép', '4 / span 2'], ['Hạ nguồn', '6'], ['Thị trường tiêu thụ', '7 / span 2']];
const COL = {bf: '#1D2678', eaf: '#1E9AA0', flow: '#7F8AC4', imp: '#9AA0AB', mk: '#A4ADD8'};

host.innerHTML = `<div class="svc-leg">
    <span><i class="svc-ln" style="--c:${COL.bf}"></i>Tuyến BF–BOF</span><span><i class="svc-ln" style="--c:${COL.eaf}"></i>Tuyến EAF</span>
    <span><i class="svc-ln" style="--c:${COL.flow}"></i>Dòng sản phẩm</span><span><i class="svc-ln svc-ln-d" style="--c:${COL.imp}"></i>Nguồn cung bổ sung</span>
    <span><span class="svc-tk">HPG</span>Mã niêm yết</span><span><span class="svc-tk svc-tk-x">Formosa</span>Chưa niêm yết</span>
    <em>Rê chuột hoặc chạm vào một khâu để làm nổi luồng liên quan · sơ đồ không biểu thị tỷ trọng</em></div>
  <div class="svc-scroll" tabindex="0" aria-label="Sơ đồ chuỗi giá trị ngành thép; có thể cuộn ngang trên màn hình nhỏ"><div class="svc" role="group" aria-label="Chuỗi giá trị ngành thép Việt Nam">
    <svg class="svc-svg" aria-hidden="true"></svg>
    ${HEAD.map(([t, c], i) => `<div class="svc-h svc-h${i + 1}" style="grid-column:${c};grid-row:1">${t}</div>`).join('')}
    ${N.map(([id, c, r, tone, html]) => `<div class="svc-n svc-${tone}" data-id="${id}" tabindex="0" style="grid-column:${c};grid-row:${r}">${html}</div>`).join('')}
  </div></div>`;

const wrap = host.querySelector('.svc'), svg = wrap.querySelector('svg'), nodes = Object.fromEntries([...wrap.querySelectorAll('.svc-n')].map(n => [n.dataset.id, n]));
const NS = 'http://www.w3.org/2000/svg';

/* Đường gấp khúc bo góc qua các điểm. */
function orth(pts, r = 7) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    const l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1), k = Math.min(r, l1 / 2, l2 / 2);
    if (!k) { d += ` L${x1} ${y1}`; continue; }
    d += ` L${x1 - (x1 - x0) / l1 * k} ${y1 - (y1 - y0) / l1 * k} Q${x1} ${y1} ${x1 + (x2 - x1) / l2 * k} ${y1 + (y2 - y1) / l2 * k}`;
  }
  const [x, y] = pts.at(-1); return d + ` L${x} ${y}`;
}
function draw() {
  const W = wrap.clientWidth, H = wrap.clientHeight; if (!W || !H) return;
  const o = wrap.getBoundingClientRect(), R = {};
  for (const [id, n] of Object.entries(nodes)) { const b = n.getBoundingClientRect(); R[id] = {l: b.left - o.left, r: b.right - o.left, t: b.top - o.top, b: b.bottom - o.top, cx: (b.left + b.right) / 2 - o.left, cy: (b.top + b.bottom) / 2 - o.top}; }
  // Cổng ra (phải) / vào (trái): chia đều theo thứ tự y của đầu kia; các đường thị trường của một khâu dùng chung một cổng.
  const outs = {}, ins = {};
  E.forEach(e => { const [a, b, , k] = e; if (k === 'v') return;
    const ok = k === 'br' ? null : (e[2] === 'mk' ? a + ':mk' : a + ':' + b);
    if (ok && k !== 'br') ((outs[a] ||= new Map()).set(ok, k === 'top' ? -1 : k === 'bot' ? 1e6 : e[2] === 'mk' ? 1e5 : R[b].cy));
    if (e[2] !== 'mk') ((ins[b] ||= new Map()).set(a + ':' + b, R[a].cy)); else (ins[b] ||= new Map()).set('mk', 0); });
  const port = (maps, node, key) => { const ks = [...maps[node]?.entries() || []].sort((x, y) => x[1] - y[1]).map(x => x[0]), i = ks.indexOf(key), rr = R[node], h = rr.b - rr.t, pad = Math.min(14, h / 4);
    return ks.length < 2 ? rr.cy : rr.t + pad + (h - 2 * pad) * i / (ks.length - 1); };
  const busX = R.dom.l - 14, gap = (R.trade.l - R.long.r);
  const topY = Math.min(R.trade.t, R.long.t) - 9, botY = Math.max(R.pipe.b, R.hrcimp.b) + 10;
  let html = `<defs>${Object.entries(COL).map(([k, c]) => `<marker id="svc-a-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="${c}"/></marker>`).join('')}</defs>`;
  E.forEach(([a, b, kind, k, label]) => {
    const A = R[a], B = R[b]; let d, lx, ly;
    if (k === 'v') { const down = B.t > A.b, x = (Math.max(A.l, B.l) + Math.min(A.r, B.r)) / 2; d = `M${x} ${down ? A.b : A.t} L${x} ${down ? B.t - 2 : B.b + 2}`; }
    else if (k === 'br') { const y1 = A.b - 12, y2 = port(ins, b, a + ':' + b), x0 = A.l - Math.min(7, gap * 0.25); d = orth([[A.l, y1], [x0, y1], [x0, y2], [B.l - 2, y2]], 5); }
    else if (kind === 'mk') {
      const y1 = port(outs, a, a + ':mk'), y2 = B.cy;
      if (k === 'top') { const gx = A.r + gap / 2; d = orth([[A.r, y1], [gx, y1], [gx, topY], [busX, topY], [busX, y2], [B.l - 2, y2]]); }
      else if (k === 'bot') { const gx = A.r + gap * 0.18; d = orth([[A.r, y1], [gx, y1], [gx, botY], [busX, botY], [busX, y2], [B.l - 2, y2]]); }
      else d = orth([[A.r, y1], [busX, y1], [busX, y2], [B.l - 2, y2]]);
    } else {
      const y1 = port(outs, a, a + ':' + b), y2 = port(ins, b, a + ':' + b), x1 = A.r, x2 = B.l - 2, m = (x1 + x2) / 2;
      if (a === 'hrc' && (b === 'crc' || b === 'pipe')) {
        // Hai tuyến đi riêng trong khe HRC–hạ nguồn, chừa mép trái cho nhánh CRC → ống.
        const lane = x1 + (x2 - x1) * (b === 'crc' ? 0.65 : 0.42);
        d = orth([[x1, y1], [lane, y1], [lane, y2], [x2, y2]], 5);
      } else d = Math.abs(y1 - y2) < 1.5 ? `M${x1} ${y1} L${x2} ${y2}` : `M${x1} ${y1} C${m} ${y1},${m} ${y2},${x2} ${y2}`;
      lx = m; ly = (y1 + y2) / 2 - 6;
    }
    html += `<path class="svc-e svc-e-${kind}" data-a="${a}" data-b="${b}" d="${d}" stroke="${COL[kind]}" marker-end="url(#svc-a-${kind})"${kind === 'imp' ? ' stroke-dasharray="5 4"' : ''}/>`;
    if (label) html += `<text class="svc-el" data-a="${a}" data-b="${b}" x="${lx}" y="${ly}" text-anchor="middle">${label}</text>`;
  });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.innerHTML = html;
}

/* Làm nổi luồng: khâu đang chọn + toàn bộ thượng nguồn + hạ nguồn. */
const down = {}, up = {}; E.forEach(([a, b]) => { (down[a] ||= []).push(b); (up[b] ||= []).push(a); });
const walk = (start, g) => { const s = new Set(), st = [start]; while (st.length) (g[st.pop()] || []).forEach(x => { if (!s.has(x)) { s.add(x); st.push(x); } }); return s; };
let pinned = null, cur = null;
function focus(id) {
  cur = id;
  if (!id) { wrap.classList.remove('is-focus'); wrap.querySelectorAll('.on').forEach(x => x.classList.remove('on')); return; }
  const U = new Set([id, ...walk(id, up), ...walk(id, down)]);
  wrap.classList.add('is-focus');
  Object.entries(nodes).forEach(([k, n]) => n.classList.toggle('on', U.has(k)));
  svg.querySelectorAll('[data-a]').forEach(p => p.classList.toggle('on', U.has(p.dataset.a) && U.has(p.dataset.b)));
}
Object.entries(nodes).forEach(([id, n]) => {
  n.addEventListener('mouseenter', () => focus(id)); n.addEventListener('mouseleave', () => focus(pinned));
  n.addEventListener('focus', () => focus(id)); n.addEventListener('blur', () => focus(pinned));
  n.addEventListener('click', () => { pinned = pinned === id ? null : id; focus(pinned); });  // chạm trên màn hình cảm ứng: giữ / bỏ giữ
});

/* Hàng 4 biểu đồ thanh ngang: cùng thang 0–100%, cùng màu cho cùng một khoản ở hai chart chi phí. */
const MAT = {'Than cốc': '#1D2678', 'Quặng sắt': '#4354B7', 'Thép phế': '#59C5C8', 'Khí gas': '#D9A92B', 'Điện': '#861C52', 'Khác': '#B3BDE8'};
const CH = [
  ['Cơ cấu chi phí lò BOF', 'Lò cao – lò thổi oxy', [['Than cốc', 39], ['Quặng sắt', 20], ['Thép phế', 9], ['Khí gas', 7], ['Điện', 3], ['Khác', 22]], k => MAT[k]],
  ['Cơ cấu chi phí lò EAF', 'Lò hồ quang điện', [['Thép phế', 70], ['Điện', 10], ['Khí gas', 2], ['Khác', 18]], k => MAT[k]],
  ['Cơ cấu tiêu thụ thép nội địa', 'Theo lĩnh vực', [['Xây dựng dân dụng và cơ sở hạ tầng', 52], ['Cơ khí', 16], ['Ô tô', 12], ['Thiết bị gia dụng', 2], ['Lĩnh vực khác', 18]], () => '#2938A8'],
  ['Cơ cấu thị trường xuất khẩu', 'Theo thị trường', [['ASEAN', 32], ['EU', 28], ['Mỹ', 9], ['Hàn Quốc', 6], ['Trung Quốc (Hồng Kông)', 5], ['Đài Loan', 4], ['Khác', 16]], () => '#861C52'],
];
const charts = document.createElement('div'); charts.className = 'svc-charts';
charts.innerHTML = CH.map(([t, s, rows, col]) => `<figure class="svc-ch" role="img" aria-label="${esc(t + ': ' + rows.map(([k, v]) => k + ' ' + v + '%').join(', '))}">
  <figcaption><b>${t}</b><span>${s} · % tổng</span></figcaption>
  <div class="svc-bars">${rows.map(([k, v]) => `<div class="svc-bar"><div class="svc-bl"><span>${k}</span><b>${v}%</b></div><div class="svc-bt"><i style="width:${v}%;background:${col(k)}"></i></div></div>`).join('')}</div>
  <div class="svc-ax" aria-hidden="true"><span>0</span><span>25</span><span>50</span><span>75</span><span>100%</span></div></figure>`).join('');
host.append(charts);

let tm = 0; const redraw = () => { clearTimeout(tm); tm = setTimeout(() => { draw(); if (cur) focus(cur); }, 30); };  // setTimeout thay rAF: rAF đứng khi tab chạy nền
new ResizeObserver(redraw).observe(wrap);
document.fonts?.ready?.then(redraw);
redraw();
})();
