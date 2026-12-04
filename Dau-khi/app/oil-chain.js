/* Dầu khí · Tổng quan › 00 Bản đồ ngành: hai sơ đồ thay chuỗi giá trị cũ (02/12/2026, người dùng giao).
   01 Hệ sinh thái ngành (SVG): dịch vụ phát triển mỏ (trên) → chủ mỏ / nhà điều hành (trái) → dòng dầu, dòng khí, LNG, LPG (trái → phải)
      → vận tải & logistics xuyên chuỗi (dưới). Mã cổ phiếu in đậm ngay tại mắt xích; rê chuột vào mắt xích hoặc mã để sáng các đường nối liên quan.
   02 Vòng đời dự án (HTML/CSS): 5 giai đoạn, thanh hoạt động của PVD, PVS, PVB, PVC, GAS, PVT; mốc First Oil / First Gas.
   Hai khối gắn vào #oc-eco, #oc-life trong index.html (thẻ dau-khi-01, dau-khi-oc-life). Không số liệu định lượng. */
(() => {
'use strict';
if (window.OilChain) return; window.OilChain = true;
const NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const C = {
  oil: {ink: '#1D2678', line: '#1D2678', fill: '#EEF1FB'},
  gas: {ink: '#12807F', line: '#1B9A98', fill: '#E7F5F4'},
  svc: {ink: '#46526E', line: '#6B7691', fill: '#F1F3F7'},
  lpg: {ink: '#8A5F00', line: '#B07D00', fill: '#FFF7E2'},
};
const FONT = 'Inter, system-ui, "Segoe UI", Arial, sans-serif';
let ctx2; const measure = (txt, size, weight) => { ctx2 = ctx2 || document.createElement('canvas').getContext('2d'); ctx2.font = `${weight} ${size}px ${FONT}`; return ctx2.measureText(txt).width; };
const wrap = (txt, size, weight, maxW) => { const out = []; let cur = '';
  String(txt).split(/\s+/).forEach(w => { const t = cur ? cur + ' ' + w : w; if (cur && measure(t, size, weight) > maxW) { out.push(cur); cur = w; } else cur = t; });
  if (cur) out.push(cur); return out; };

/* ---------- Dữ liệu sơ đồ 01 ---------- */
// kind: màu nhóm; imp: nhập khẩu (nền trắng, nhãn "Nhập khẩu"); tk: mã niêm yết (đậm); use: doanh nghiệp tiêu thụ (nhạt, không phải doanh nghiệp trong chuỗi khai thác)
const N = [
  // Lớp dịch vụ phát triển mỏ
  {id: 'pvd', row: 'S', col: 0, kind: 'svc', t: 'Khoan dầu khí', tk: ['PVD'], d: ['Cho thuê giàn khoan · dịch vụ kỹ thuật giếng khoan'],
   tip: ['Giàn khoan, thiết bị và nhân lực khoan', 'Phí thuê giàn theo ngày, phí dịch vụ giếng khoan', 'Giá thuê giàn, tỷ lệ sử dụng giàn']},
  {id: 'pvs', row: 'S', col: 1, kind: 'svc', t: 'Dịch vụ kỹ thuật dầu khí', tk: ['PVS'], d: ['Cơ khí, chế tạo, EPCI · kho nổi FSO/FPSO · vận hành công trình biển'],
   tip: ['Cơ sở chế tạo, tàu và kho nổi FSO/FPSO', 'Hợp đồng EPCI ghi nhận theo tiến độ, phí vận hành và bảo dưỡng', 'Khối lượng công việc đang thực hiện, tiến độ dự án']},
  {id: 'pvb', row: 'S', col: 2, kind: 'svc', t: 'Bọc đường ống', tk: ['PVB'], d: ['Bọc ống dầu khí cho dự án đường ống và phát triển mỏ'],
   tip: ['Nhà máy bọc ống', 'Hợp đồng bọc ống theo dự án', 'Khối lượng ống bọc theo dự án']},
  {id: 'pvc', row: 'S', col: 3, kind: 'svc', t: 'Hóa phẩm dầu khí', tk: ['PVC'], d: ['Hóa phẩm, dung dịch khoan · dịch vụ kỹ thuật liên quan'],
   tip: ['Cơ sở sản xuất hóa phẩm, dung dịch khoan', 'Bán hóa phẩm và dịch vụ kỹ thuật theo hợp đồng', 'Khối lượng cung cấp, số giếng khoan được phục vụ']},
  // Dòng dầu
  {id: 'o_imp', row: 'T', col: 1, cw: 168, kind: 'oil', imp: 1, t: 'Dầu thô nhập khẩu', d: ['Nguyên liệu cho lọc dầu'],
   tip: ['Dầu thô mua từ nước ngoài', 'Do nhà máy lọc dầu và thương nhân nhập khẩu', 'Nguồn nhập, giá dầu thô nhập về']},
  {id: 'o_pet', row: 'T', col: 2, kind: 'oil', t: 'Sản phẩm hóa dầu', d: ['Nguyên liệu cho nhựa, hóa chất'],
   tip: ['Sản phẩm hóa dầu từ nhà máy lọc hóa dầu', 'Bán cho các ngành sử dụng nguyên liệu hóa dầu', 'Sản lượng và giá sản phẩm hóa dầu']},
  {id: 'o_plastic', row: 'T', col: 3, kind: 'oil', t: 'Ngành nhựa và hóa chất', d: ['Dùng sản phẩm hóa dầu làm nguyên liệu'],
   tip: ['Ngành khác sử dụng nguyên liệu từ lọc hóa dầu', 'Không thuộc doanh nghiệp dầu khí', 'Xem dashboard Nhựa, Hóa chất']},
  {id: 'o_ref', row: 'M', col: 1, kind: 'oil', t: 'Lọc hóa dầu', tk: ['BSR'], d: ['Dung Quất · Nghi Sơn (chưa niêm yết)', 'Công suất · hiệu suất · crack spread'],
   tip: ['Nhà máy lọc hóa dầu Dung Quất (BSR) và Nghi Sơn', 'Bán sản phẩm lọc dầu; kết quả phụ thuộc chênh lệch giá sản phẩm so với dầu thô', 'Công suất chạy, hiệu suất vận hành, crack spread']},
  {id: 'o_dist', row: 'M', col: 2, kind: 'oil', t: 'Thương mại và phân phối', tk: ['PLX', 'OIL'], d: ['Đầu mối, kho, bán buôn, bán lẻ', 'OIL: có thêm thương mại dầu thô'],
   tip: ['Kho xăng dầu, cửa hàng bán lẻ, đội xe và tàu vận chuyển; OIL còn kinh doanh dầu thô', 'Bán buôn và bán lẻ xăng dầu, biên theo cơ chế điều hành giá', 'Sản lượng tiêu thụ, số cửa hàng, lãi/lỗ hàng tồn kho']},
  {id: 'o_cust', row: 'M', col: 3, kind: 'oil', t: 'Khách hàng cuối', d: ['Giao thông vận tải · Hàng không', 'Công nghiệp · Người tiêu dùng'],
   tip: ['Người dùng cuối xăng dầu và nhiên liệu bay', 'Mua từ hệ thống phân phối', 'Nhu cầu theo nhóm khách hàng']},
  {id: 'o_exp', row: 'B', col: 1, kind: 'oil', t: 'Xuất khẩu dầu thô', d: ['Dầu thô khai thác trong nước'],
   tip: ['Dầu thô khai thác trong nước', 'Bán cho khách hàng nước ngoài', 'Sản lượng dầu thô xuất khẩu']},
  {id: 'o_impp', row: 'B', col: 2, kind: 'oil', imp: 1, t: 'Xăng dầu thành phẩm nhập khẩu', d: ['Bổ sung nguồn cho phân phối'],
   tip: ['Xăng dầu thành phẩm mua từ nước ngoài', 'Do thương nhân đầu mối nhập khẩu', 'Lượng nhập khẩu thành phẩm']},
  // Dòng khí
  {id: 'g_proc', row: 'G', col: 1, kind: 'gas', t: 'Thu gom, xử lý và vận chuyển khí', tk: ['GAS'], d: ['Đường ống, nhà máy xử lý khí', 'Hạ tầng khí và kinh doanh khí'],
   tip: ['Đường ống dẫn khí, nhà máy xử lý khí, kho LNG', 'Bán khí, LPG, condensate và phí vận chuyển khí', 'Sản lượng khí, khối lượng vận chuyển']},
  {id: 'g_dist', row: 'G', col: 2, kind: 'gas', t: 'Phân phối khí', tk: ['GAS', 'PGD', 'CNG'], d: ['Khí đường ống · khí thấp áp · CNG'],
   tip: ['Mạng đường ống phân phối, trạm nén CNG', 'Bán khí cho khách hàng công nghiệp, dân dụng và phương tiện', 'Sản lượng khí bán ra']},
  {id: 'g_cust', row: 'G', col: 3, kind: 'gas', t: 'Khách hàng', d: ['Nhà máy điện khí · đạm · công nghiệp'], use: 'Doanh nghiệp tiêu thụ khí: POW · NT2 · DPM · DCM',
   tip: ['Nhà máy điện, nhà máy đạm, khách hàng công nghiệp', 'Mua khí làm nhiên liệu hoặc nguyên liệu', 'POW, NT2, DPM, DCM là doanh nghiệp tiêu thụ khí, không khai thác khí']},
  // LNG
  {id: 'l_imp', row: 'L', col: 0, kind: 'gas', imp: 1, t: 'LNG nhập khẩu', d: ['LNG mua từ nước ngoài'],
   tip: ['Hàng LNG nhập bằng tàu chuyên dụng', 'Không đi qua khâu thu gom khí ngoài khơi', 'Lượng LNG nhập, giá LNG nhập về']},
  {id: 'l_term', row: 'L', col: 1, kind: 'gas', t: 'Kho tiếp nhận LNG', tk: ['GAS'], d: ['Kho LNG Thị Vải · tiếp nhận, lưu chứa'],
   tip: ['Kho tiếp nhận LNG Thị Vải', 'Phí tiếp nhận, lưu chứa và tái hóa LNG', 'Công suất tiếp nhận, lượng LNG qua kho']},
  {id: 'l_regas', row: 'L', col: 2, kind: 'gas', t: 'Tái hóa khí', tk: ['GAS'], d: ['Chuyển LNG về dạng khí, vào hệ thống phân phối'],
   tip: ['Hệ thống tái hóa LNG', 'Phí tái hóa và bán khí', 'Lượng khí tái hóa đưa vào hệ thống']},
  {id: 'l_truck', row: 'L', col: 3, kind: 'gas', t: 'LNG lỏng bằng xe bồn', tk: ['GAS', 'CNG'], d: ['Chở từ kho tiếp nhận tới khách hàng hoặc trạm tái hóa khí'],
   tip: ['Xe bồn chở LNG, trạm tái hóa quy mô nhỏ', 'Bán LNG và dịch vụ giao nhận cho khách hàng', 'Lượng LNG giao bằng xe bồn']},
  // LPG
  {id: 'p_src', row: 'P', col: 0, kind: 'lpg', t: 'Nguồn LPG', d: ['Nhà máy xử lý khí · nhà máy lọc dầu', 'LPG nhập khẩu'],
   tip: ['LPG tách ra từ nhà máy xử lý khí, nhà máy lọc dầu hoặc nhập khẩu', 'Bán cho đơn vị kho chứa và phân phối', 'Sản lượng theo từng nguồn']},
  {id: 'p_dist', row: 'P', col: 1, kind: 'lpg', t: 'Kho chứa và phân phối LPG', tk: ['GAS', 'PGC', 'PVG'], d: ['Kho chứa, phân phối LPG'],
   tip: ['Kho chứa, đội phân phối, mạng đại lý', 'Bán LPG chai và LPG rời', 'Sản lượng LPG tiêu thụ']},
  {id: 'p_cust', row: 'P', col: 2, kind: 'lpg', t: 'Dân dụng và công nghiệp', d: ['Hộ dân dụng · khách hàng công nghiệp'],
   tip: ['Hộ dân dụng và cơ sở công nghiệp', 'Mua LPG làm nhiên liệu', 'Nhu cầu LPG theo nhóm khách hàng']},
  // Logistics
  {id: 'log', row: 'LOG', col: 'full', kind: 'svc', t: 'Vận tải và logistics dầu khí · xuyên suốt chuỗi', tk: ['PVT', 'PVP', 'GSP', 'VTO', 'VIP'],
   chips: ['Vận tải dầu thô', 'Vận tải dầu thành phẩm', 'Vận tải LPG', 'Vận tải hóa chất', 'Dịch vụ logistics'],
   d: ['Quy mô đội tàu · trọng tải · cước vận tải · hiệu suất khai thác tàu'], note: 'Mỗi doanh nghiệp phục vụ một số nhóm hàng, không phải tất cả',
   tip: ['Đội tàu dầu, tàu LPG, tàu hóa chất và dịch vụ logistics', 'Cước vận tải theo chuyến hoặc hợp đồng thuê tàu', 'Quy mô đội tàu, trọng tải, cước, hiệu suất khai thác']},
];
const TIES = [['log', 'o_imp'], ['log', 'o_exp'], ['log', 'o_impp'], ['log', 'o_dist'], ['log', 'o_pet'], ['log', 'p_dist']];

/* ---------- Dựng sơ đồ 01 ---------- */
function drawEco(host) {
  const W = 1160, PAD = 12, LH = 14.5;
  const colsF = [{x: 8, w: 200}, {x: 262, w: 236}, {x: 546, w: 236}, {x: 830, w: 322}];
  const colsS = [0, 1, 2, 3].map(i => ({x: 8 + i * 289.5, w: 275}));
  // chiều cao nút theo nội dung
  N.forEach(n => {
    const col = n.col === 'full' ? {x: 8, w: 1144} : n.row === 'S' ? colsS[n.col] : colsF[n.col];
    n.x = col.x; n.w = n.cw || col.w;
    const iw = n.w - PAD * 2 - 6;
    if (n.col === 'full') { n.h = 82; return; }
    n.tl = wrap(n.t, 13, 700, iw);
    // mã cổ phiếu cùng dòng với tên công đoạn nếu vừa chiều ngang (gọn chiều dọc), không thì mã xuống dòng riêng
    n.tkW = n.tk ? n.tk.reduce((s, t) => s + measure(t, 16, 800) + 14, 0) : 0;
    n.inline = !!n.tk && n.tl.length === 1 && n.tkW + measure(n.t, 13, 700) <= iw;
    n.dl = (n.d || []).flatMap(s => wrap(s, 11.5, 400, iw));
    n.ul = n.use ? wrap(n.use, 11, 600, iw) : [];
    n.h = 11 + (n.inline ? 21 : n.tl.length * 16 + (n.tk ? 22 : 0)) + n.dl.length * LH + (n.ul.length ? n.ul.length * LH + 3 : 0) + 11;
  });
  const by = id => N.find(n => n.id === id);
  const rowsDef = [['S', 0], ['T', 36], ['M', 24], ['B', 26], ['G', 30], ['L', 34], ['P', 40], ['LOG', 24]];
  let y = 4; const R = {};
  rowsDef.forEach(([k, gap]) => { y += gap; const ns = N.filter(n => n.row === k); const h = Math.max(...ns.map(n => n.h)); R[k] = {y, h}; y += h; ns.forEach(n => { n.y = y - h + (h - n.h) / 2; }); });
  const H = y + 4;
  // vị trí & kích thước khối chủ mỏ
  const blk = {x: 8, y: R.T.y, w: 200, h: R.G.y + R.G.h - R.T.y + 6};
  const cx = n => n.x + n.w / 2, cy = n => n.y + n.h / 2, L = n => [n.x, cy(n)], Rr = n => [n.x + n.w, cy(n)], Tt = (n, dx = 0) => [cx(n) + dx, n.y], Bt = (n, dx = 0) => [cx(n) + dx, n.y + n.h];
  // bước trong khối chủ mỏ, canh đáy theo hàng B/G
  const stepH = 36, kyc = R.G.y - 12;
  const steps = [{id: 'k_dis', t: 'Thăm dò và thẩm lượng'}, {id: 'k_dev', t: 'Phát triển mỏ'}, {id: 'k_pro', t: 'Khai thác dầu khí'}];
  const gapS = 22; steps.forEach((s, i) => { s.x = blk.x + 14; s.w = blk.w - 28; s.h = stepH; s.y = kyc - stepH / 2 - (2 - i) * (stepH + gapS); });
  const kp = steps[2];
  const oilOut = [kp.x + kp.w, kp.y + 11], gasOut = [kp.x + kp.w, kp.y + stepH - 11];
  const trunkX = 234, gasX = 248;
  // đường nối: p = điểm, k = nhóm màu, from/to = id nút (cho hover), dash = nét đứt
  const E = [];
  const edge = (pts, k, from, to, opt = {}) => E.push({pts, k, from: [].concat(from), to: [].concat(to), ...opt});
  const refN = by('o_ref'), distN = by('o_dist'), cusN = by('o_cust'), impN = by('o_imp'), petN = by('o_pet'), plN = by('o_plastic'), expN = by('o_exp'), imppN = by('o_impp');
  edge([oilOut, [trunkX, oilOut[1]], [trunkX, cy(refN)], L(refN)], 'oil', 'blk', 'o_ref');
  edge([[trunkX, cy(expN)], L(expN)], 'oil', 'blk', 'o_exp', {junction: [trunkX, cy(expN)]});
  edge([Bt(impN, -30), [cx(impN) - 30, refN.y]], 'oil', 'o_imp', 'o_ref');
  edge([[refN.x + refN.w - 16, refN.y], [refN.x + refN.w - 16, cy(petN)], L(petN)], 'oil', 'o_ref', 'o_pet');
  edge([Rr(petN), L(plN)], 'oil', 'o_pet', 'o_plastic');
  edge([Rr(refN), L(distN)], 'oil', 'o_ref', 'o_dist');
  edge([Rr(distN), L(cusN)], 'oil', 'o_dist', 'o_cust');
  edge([Tt(imppN), Bt(distN)], 'oil', 'o_impp', 'o_dist');
  const gP = by('g_proc'), gD = by('g_dist'), gC = by('g_cust'), lI = by('l_imp'), lT = by('l_term'), lR = by('l_regas'), lK = by('l_truck');
  edge([gasOut, [gasX, gasOut[1]], [gasX, cy(gP)], L(gP)], 'gas', 'blk', 'g_proc');
  edge([Rr(gP), L(gD)], 'gas', 'g_proc', 'g_dist');
  edge([Rr(gD), L(gC)], 'gas', 'g_dist', 'g_cust');
  edge([Rr(lI), L(lT)], 'gas', 'l_imp', 'l_term');
  edge([Rr(lT), L(lR)], 'gas', 'l_term', 'l_regas');
  edge([Tt(lR), Bt(gD)], 'gas', 'l_regas', 'g_dist');
  const ty = R.L.y + R.L.h + 16;
  edge([Bt(lT), [cx(lT), ty], [cx(lK), ty], Bt(lK)], 'gas', 'l_term', 'l_truck');
  const pS = by('p_src'), pD = by('p_dist'), pC = by('p_cust');
  edge([Rr(pS), L(pD)], 'lpg', 'p_src', 'p_dist');
  edge([Rr(pD), L(pC)], 'lpg', 'p_dist', 'p_cust');
  // nối nét đứt lớp dịch vụ → khối chủ mỏ: mỗi nút có đoạn ngắn xuống thanh ngang, thanh ngang rẽ xuống khối
  const svcIds = ['pvd', 'pvs', 'pvb', 'pvc'], busY = R.S.y + R.S.h + 18;
  svcIds.forEach(id => { const n = by(id); edge([Bt(n), [cx(n), busY]], 'svc', id, 'blk', {dash: 1, busLine: 1}); });
  edge([[blk.x + blk.w / 2, busY], [cx(by('pvc')), busY]], 'svc', svcIds, 'blk', {dash: 1, busLine: 1});
  edge([[blk.x + blk.w / 2, busY], [blk.x + blk.w / 2, blk.y]], 'svc', svcIds, 'blk', {dash: 1, busDrop: 1});

  // ---------- SVG ----------
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'oc-svg'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Chuỗi giá trị và hệ sinh thái ngành dầu khí Việt Nam: dịch vụ phát triển mỏ, chủ mỏ, dòng dầu, dòng khí, LNG, LPG, vận tải và logistics');
  const mk = (tag, a = {}, parent = svg, txt) => { const e = document.createElementNS(NS, tag); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); if (txt != null) e.textContent = txt; parent.append(e); return e; };
  const defs = mk('defs');
  ['oil', 'gas', 'svc', 'lpg'].forEach(k => { const m = mk('marker', {id: 'oc-ar-' + k, viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse'}, defs); mk('path', {d: 'M1 1.5L9 5L1 8.5z', fill: C[k].line}, m); });
  const rpath = (pts, r = 9) => { let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length - 1; i++) { const [px, py] = pts[i - 1], [x, y2] = pts[i], [nx, ny] = pts[i + 1];
      const l1 = Math.hypot(x - px, y2 - py), l2 = Math.hypot(nx - x, ny - y2), rr = Math.min(r, l1 / 2, l2 / 2);
      const ax = x - (x - px) / l1 * rr, ay = y2 - (y2 - py) / l1 * rr, bx = x + (nx - x) / l2 * rr, by2 = y2 + (ny - y2) / l2 * rr; d += ` L${ax} ${ay} Q${x} ${y2} ${bx} ${by2}`; }
    const last = pts[pts.length - 1]; return d + ` L${last[0]} ${last[1]}`; };
  const gE = mk('g', {class: 'oc-edges'}), gN = mk('g', {class: 'oc-nodes'});
  // khối chủ mỏ
  const gB = mk('g', {class: 'oc-n oc-blk', 'data-id': 'blk', tabindex: 0}, gN);
  mk('rect', {x: blk.x, y: blk.y, width: blk.w, height: blk.h, rx: 10, fill: '#FBFCFE', stroke: '#8A93A8', 'stroke-width': 1.3}, gB);
  mk('text', {x: blk.x + 14, y: blk.y + 24, class: 'oc-t'}, gB, 'Chủ mỏ / Nhà điều hành');
  mk('text', {x: blk.x + 14, y: blk.y + 44, class: 'oc-own'}, gB, 'PVEP · Vietsovpetro');
  mk('text', {x: blk.x + 14, y: blk.y + 61, class: 'oc-d'}, gB, 'Các nhà thầu và liên doanh');
  mk('text', {x: blk.x + 14, y: blk.y + 75, class: 'oc-d'}, gB, 'dầu khí');
  steps.forEach((s, i) => { const f = i === 2 ? C.oil.fill : '#EEF0F5';
    mk('rect', {x: s.x, y: s.y, width: s.w, height: s.h, rx: 7, fill: '#fff', stroke: '#8A93A8', 'stroke-width': 1}, gB);
    wrap(s.t, 12, 600, s.w - 16).forEach((ln, j, a) => mk('text', {x: s.x + s.w / 2, y: s.y + s.h / 2 + 4 + (j - (a.length - 1) / 2) * 14, 'text-anchor': 'middle', class: 'oc-st'}, gB, ln));
    if (i < 2) mk('path', {d: `M${s.x + s.w / 2} ${s.y + s.h + 3} L${s.x + s.w / 2} ${s.y + s.h + gapS - 5}`, stroke: '#8A93A8', 'stroke-width': 1.4, fill: 'none', 'marker-end': 'url(#oc-ar-svc)'}, gB); });
  mk('text', {x: kp.x + kp.w - 4, y: kp.y + 11, 'text-anchor': 'end', class: 'oc-lbl oc-lbl-oil'}, gB, 'dầu');
  mk('text', {x: kp.x + kp.w - 4, y: kp.y + stepH - 4, 'text-anchor': 'end', class: 'oc-lbl oc-lbl-gas'}, gB, 'khí');
  // nút
  const nodeEl = {}; nodeEl.blk = gB;
  N.forEach(n => {
    const c = C[n.kind], g = mk('g', {class: 'oc-n', 'data-id': n.id, tabindex: 0}, gN); nodeEl[n.id] = g;
    mk('rect', {x: n.x, y: n.y, width: n.w, height: n.h, rx: 9, fill: n.imp ? '#fff' : c.fill, stroke: c.line, 'stroke-width': n.imp ? 1.2 : 1.4, 'stroke-dasharray': n.imp ? '' : ''}, g);
    mk('rect', {x: n.x, y: n.y + 6, width: 4, height: n.h - 12, rx: 2, fill: c.line}, g);
    if (n.col === 'full') {
      mk('text', {x: n.x + 20, y: n.y + 25, class: 'oc-t', fill: c.ink}, g, n.t);
      let tx = n.x + 20; n.tk.forEach(t => { mk('text', {x: tx, y: n.y + 54, class: 'oc-tk', fill: c.ink, 'data-tk': t}, g, t); tx += measure(t, 16, 800) + 20; });
      mk('text', {x: n.x + 20, y: n.y + 71, class: 'oc-d'}, g, n.d[0]);
      let px = n.x + 470, py = n.y + 12; n.chips.forEach(ch => { const w = measure(ch, 11.5, 600) + 22; if (px + w > n.x + n.w - 14) { px = n.x + 470; py += 28; }
        mk('rect', {x: px, y: py, width: w, height: 22, rx: 11, fill: '#fff', stroke: c.line, 'stroke-width': 1}, g); mk('text', {x: px + w / 2, y: py + 15, 'text-anchor': 'middle', class: 'oc-chip'}, g, ch); px += w + 8; });
      mk('text', {x: n.x + 470, y: n.y + 58, class: 'oc-note'}, g, n.note);
      return;
    }
    let ty = n.y + 11; const x0 = n.x + PAD + 6, tcol = c.ink === C.svc.ink ? '#2d3652' : '#1c2340';
    if (n.inline) { let tx = x0; n.tk.forEach(t => { mk('text', {x: tx, y: ty + 16, class: 'oc-tk', fill: c.ink, 'data-tk': t}, g, t); tx += measure(t, 16, 800) + 14; });
      mk('text', {x: tx + 2, y: ty + 15, class: 'oc-t', fill: tcol}, g, n.t); ty += 21; }
    else { n.tl.forEach((ln, i) => mk('text', {x: x0, y: ty + 12 + i * 16, class: 'oc-t', fill: tcol}, g, ln)); ty += n.tl.length * 16;
      if (n.tk) { let tx = x0; n.tk.forEach(t => { mk('text', {x: tx, y: ty + 17, class: 'oc-tk', fill: c.ink, 'data-tk': t}, g, t); tx += measure(t, 16, 800) + 14; }); ty += 22; } }
    n.dl.forEach((ln, i) => mk('text', {x: x0, y: ty + 12 + i * LH, class: 'oc-d'}, g, ln)); ty += n.dl.length * LH;
    n.ul.forEach((ln, i) => mk('text', {x: x0, y: ty + 14 + i * LH, class: 'oc-use'}, g, ln));
  });
  // đường nối vẽ sau nút để mũi tên không bị nút che, nhưng nằm dưới nhãn: chèn trước nhóm nút
  E.forEach((e, i) => { e.i = i;
    const p = mk('path', {d: rpath(e.pts), class: 'oc-e' + (e.dash ? ' oc-dash' : ''), stroke: C[e.k].line, 'stroke-width': e.dash ? 1.5 : 2, fill: 'none', 'data-i': i, 'marker-end': e.dash || e.busLine || e.busDrop ? '' : `url(#oc-ar-${e.k})`}, gE);
    if (e.k === 'svc' && e.to.includes('blk') && e.busDrop) p.setAttribute('marker-end', 'url(#oc-ar-svc)');
    e.el = p;
    if (e.junction) mk('circle', {cx: e.junction[0], cy: e.junction[1], r: 3, fill: C.oil.line, class: 'oc-e oc-dot', 'data-i': i}, gE); });
  svg.insertBefore(gE, gN);

  // ---------- Hover ----------
  const nb = {}; const add = (a, b) => { (nb[a] = nb[a] || new Set()).add(b); (nb[b] = nb[b] || new Set()).add(a); };
  E.forEach(e => e.from.forEach(a => e.to.forEach(b => add(a, b)))); TIES.forEach(([a, b]) => add(a, b));
  const clear = () => { svg.classList.remove('oc-hov'); svg.querySelectorAll('.on,.on2').forEach(x => x.classList.remove('on', 'on2')); };
  const show = ids => { clear(); const P = new Set(ids), Nn = new Set(); P.forEach(id => (nb[id] || []).forEach(x => { if (!P.has(x)) Nn.add(x); }));
    svg.classList.add('oc-hov');
    P.forEach(id => nodeEl[id]?.classList.add('on')); Nn.forEach(id => nodeEl[id]?.classList.add('on2'));
    E.forEach(e => { const inc = e.from.some(a => P.has(a)) || e.to.some(b => P.has(b)); if (!inc) return;
      e.el.classList.add('on'); const j = svg.querySelector(`.oc-dot[data-i="${e.i}"]`); j?.classList.add('on'); }); };
  const tip = document.createElement('div'); tip.className = 'oc-tip'; tip.hidden = true; host.append(tip);
  const TIPS = {blk: ['Chủ mỏ / nhà điều hành', ['Quyền lợi tại các lô, mỏ dầu khí', 'Bán dầu thô, khí khai thác theo phần quyền lợi', 'Sản lượng khai thác, trữ lượng, chi phí khai thác'], 'PVEP, Vietsovpetro và các nhà thầu, liên doanh chưa niêm yết trên sàn trong sơ đồ này.']};
  const tipOf = id => { if (TIPS[id]) return TIPS[id]; const n = by(id); return n ? [n.t, n.tip] : null; };
  const place = (ev, id) => { const t = tipOf(id); if (!t) { tip.hidden = true; return; }
    tip.innerHTML = `<b>${esc(t[0])}</b><dl><dt>Tài sản kinh doanh</dt><dd>${esc(t[1][0])}</dd><dt>Cơ chế tạo doanh thu</dt><dd>${esc(t[1][1])}</dd><dt>Chỉ tiêu vận hành</dt><dd>${esc(t[1][2])}</dd></dl>${t[2] ? `<p>${esc(t[2])}</p>` : ''}`;
    tip.hidden = false; const hb = host.getBoundingClientRect(); let x = ev.clientX - hb.left + 16, yy = ev.clientY - hb.top + 18;
    if (x + tip.offsetWidth > hb.width - 6) x = ev.clientX - hb.left - tip.offsetWidth - 14; tip.style.left = Math.max(4, x) + 'px'; tip.style.top = yy + 'px'; };
  svg.addEventListener('pointermove', ev => { const tk = ev.target.closest?.('[data-tk]'), nd = ev.target.closest?.('.oc-n'); if (!nd) { clear(); tip.hidden = true; return; }
    if (tk) { const t = tk.dataset.tk; show(N.filter(n => (n.tk || []).includes(t)).map(n => n.id)); } else show([nd.dataset.id]);
    place(ev, nd.dataset.id); });
  svg.addEventListener('pointerleave', () => { clear(); tip.hidden = true; });
  svg.addEventListener('focusin', ev => { const nd = ev.target.closest?.('.oc-n'); if (nd) { show([nd.dataset.id]); const r = nd.getBoundingClientRect(), hb = host.getBoundingClientRect(); place({clientX: r.left + 20, clientY: r.top + 10}, nd.dataset.id); } });
  svg.addEventListener('focusout', () => { clear(); tip.hidden = true; });
  return {svg, W, H, N, R, blk, steps, by};
}

/* ---------- Dữ liệu sơ đồ 02 ---------- */
const PH = [
  {n: '01', t: 'Thăm dò', a: ['Khảo sát địa chất', 'Địa chấn', 'Khoan thăm dò']},
  {n: '02', t: 'Thẩm lượng', a: ['Khoan đánh giá', 'Xác định trữ lượng', 'Đánh giá tính thương mại']},
  {n: '03', t: 'Phát triển mỏ', a: ['Thiết kế kỹ thuật', 'Khoan phát triển', 'Chế tạo giàn', 'Lắp đặt công trình biển', 'Xây dựng đường ống']},
  {n: '04', t: 'Khai thác thương mại', a: ['Khai thác dầu khí', 'Vận hành và bảo dưỡng', 'Thu gom và vận chuyển', 'Dịch vụ giếng khoan']},
  {n: '05', t: 'Cuối đời mỏ', a: ['Đóng giếng', 'Thu dọn công trình', 'Phục hồi môi trường']},
];
// from/to: số giai đoạn (1–5); alt: nét đứt = tùy phạm vi hoặc hợp đồng
const LIFE = [
  {tk: 'PVD', sub: 'Khoan, dịch vụ giếng', kind: 'svc', bars: [
    {f: 1, t: 1, l: 'Khoan thăm dò'}, {f: 2, t: 2, l: 'Khoan thẩm lượng'}, {f: 3, t: 3, l: 'Khoan phát triển'}, {f: 4, t: 4, l: 'Dịch vụ giếng khoan'}]},
  {tk: 'PVS', sub: 'Dịch vụ kỹ thuật, công trình', kind: 'svc', bars: [
    {f: 1, t: 2, l: 'Khảo sát và dịch vụ kỹ thuật'}, {f: 3, t: 3, l: 'EPCI, chế tạo, lắp đặt công trình'}, {f: 4, t: 4, l: 'FSO/FPSO, vận hành, bảo dưỡng'}, {f: 5, t: 5, l: 'Thu dọn công trình', alt: 'Tùy phạm vi hoạt động'}]},
  {tk: 'PVB', sub: 'Bọc đường ống', kind: 'svc', bars: [{f: 3, t: 3, l: 'Bọc ống dầu khí'}]},
  {tk: 'PVC', sub: 'Hóa phẩm, dung dịch khoan', kind: 'svc', bars: [
    {f: 1, t: 1, l: 'Phục vụ khoan thăm dò'}, {f: 2, t: 2, l: 'Phục vụ khoan thẩm lượng'}, {f: 3, t: 3, l: 'Phục vụ khoan phát triển'}, {f: 4, t: 4, l: 'Hóa phẩm, dịch vụ kỹ thuật khi khai thác', alt: 'Tùy hợp đồng'}]},
  {tk: 'GAS', sub: 'Hạ tầng thu gom, vận chuyển khí', kind: 'gas', bars: [
    {f: 3, t: 3, l: 'Đầu tư đường ống và hạ tầng khí'}, {f: 4, t: 4, l: 'Vận hành thu gom, xử lý, vận chuyển khí'}]},
  {tk: 'PVT', sub: 'Vận tải dầu khí', kind: 'svc', bars: [{f: 4, t: 4, l: 'Vận chuyển dầu khí thương mại', alt: 'Chỉ phần liên quan vòng đời mỏ'}]},
];

function drawLife(host) {
  const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
  const wrapEl = el('div', 'oc-life');
  const grid = el('div', 'oc-lg');
  // dải phân vùng kinh tế + mốc
  grid.append(el('div', 'oc-corner'));
  grid.append(Object.assign(el('div', 'oc-zone oc-zone-a', '<b>Trước khai thác thương mại</b><span>Thăm dò, thẩm lượng và đầu tư phát triển mỏ</span>'), {}));
  grid.append(el('div', 'oc-zone oc-zone-b', '<b>Sau khi bắt đầu khai thác thương mại</b><span>Vận hành, sản xuất, bảo dưỡng và vận chuyển</span>'));
  // trục giai đoạn
  grid.append(el('div', 'oc-corner oc-corner2'));
  PH.forEach((p, i) => { const h = el('div', 'oc-ph ' + (i < 3 ? 'oc-ph-a' : 'oc-ph-b')); h.style.gridColumn = String(i + 2);
    h.innerHTML = `<div class="oc-ph-dot">${p.n}</div><b>${esc(p.t)}</b><ul>${p.a.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`; grid.append(h); });
  // hàng doanh nghiệp
  LIFE.forEach((r, ri) => {
    const lab = el('div', 'oc-rl', `<b class="oc-rk oc-rk-${r.kind}" data-tk="${r.tk}">${esc(r.tk)}</b><span>${esc(r.sub)}</span>`); lab.style.gridRow = String(ri + 3); lab.style.gridColumn = '1'; grid.append(lab);
    for (let c = 2; c <= 6; c++) { const bg = el('div', 'oc-cell' + (c === 5 ? ' oc-cell-mark' : '')); bg.style.gridRow = String(ri + 3); bg.style.gridColumn = String(c); grid.append(bg); }
    r.bars.forEach(b => { const d = el('div', `oc-bar oc-bar-${r.kind}` + (b.alt ? ' oc-bar-alt' : ''), `<span>${esc(b.l)}</span>`);
      d.style.gridRow = String(ri + 3); d.style.gridColumn = `${b.f + 1} / ${b.t + 2}`; d.tabIndex = 0;
      d.title = `${r.tk} · ${b.l}${b.alt ? ' (' + b.alt.toLowerCase() + ')' : ''} · giai đoạn ${PH[b.f - 1].n}${b.t > b.f ? '–' + PH[b.t - 1].n : ''}`; d.dataset.tk = r.tk; grid.append(d); });
  });
  // mốc First Oil / First Gas: vạch dọc ở ranh giới giai đoạn 03 | 04
  const mark = el('div', 'oc-first', '<i></i><span>First Oil / First Gas</span>'); grid.append(mark);
  wrapEl.append(grid);
  const sc = el('div', 'oc-scroll'); sc.append(wrapEl); host.append(sc);
  host.append(el('div', 'oc-foot', 'Phạm vi hoạt động tiêu biểu theo giai đoạn dự án, không theo tỷ lệ thời gian thực tế.'));
  // hover: sáng cùng mã
  grid.addEventListener('pointermove', ev => { const t = ev.target.closest?.('[data-tk]')?.dataset.tk; grid.classList.toggle('oc-hov', !!t); grid.querySelectorAll('[data-tk]').forEach(x => x.classList.toggle('on', !!t && x.dataset.tk === t)); });
  grid.addEventListener('pointerleave', () => { grid.classList.remove('oc-hov'); grid.querySelectorAll('.on').forEach(x => x.classList.remove('on')); });
}

/* ---------- Giao diện ---------- */
function style() {
  if (document.getElementById('oc-style')) return; const st = document.createElement('style'); st.id = 'oc-style';
  st.textContent = `
.oc-host{position:relative}
.oc-leg{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:center;margin:0 0 6px;font:600 12px ${FONT};color:#3d4764}
.oc-leg span{display:inline-flex;align-items:center;gap:6px}.oc-leg i{display:inline-block;width:22px;height:0;border-top:3px solid}
.oc-leg i.d{border-top:2px dashed #6B7691;width:20px}.oc-leg i.im{width:14px;height:10px;border:1.4px solid #6B7691;border-radius:3px;background:#fff}
.oc-scroll{overflow-x:auto;max-width:100%}.oc-scroll>.oc-svg{display:block;width:100%!important;min-width:1040px!important;max-width:none!important;height:auto;max-height:max(82vh,680px)}
.oc-svg text{font-family:${FONT}}
.oc-svg .oc-t{font-size:13px;font-weight:700}.oc-svg .oc-d{font-size:11.5px;fill:#566079}.oc-svg .oc-tk{font-size:16px;font-weight:800;letter-spacing:.02em;cursor:pointer}
.oc-svg .oc-own{font-size:13px;font-weight:700;fill:#2d3652}.oc-svg .oc-st{font-size:12px;font-weight:600;fill:#2d3652}.oc-svg .oc-use{font-size:11px;font-weight:600;fill:#12807F}
.oc-svg .oc-imp{font-size:9.5px;font-weight:700;letter-spacing:.08em;fill:#7a8398}.oc-svg .oc-chip{font-size:11.5px;font-weight:600;fill:#2d3652}.oc-svg .oc-note{font-size:11px;font-style:italic;fill:#6b7691}
.oc-svg .oc-lbl{font-size:10px;font-weight:700}.oc-svg .oc-lbl-oil{fill:#1D2678}.oc-svg .oc-lbl-gas{fill:#12807F}
.oc-svg .oc-n{cursor:default;outline:none;transition:opacity .15s}.oc-svg .oc-e{transition:opacity .15s,stroke-width .15s}
.oc-svg .oc-dash{stroke-dasharray:5 4}
.oc-svg.oc-hov .oc-n{opacity:.3}.oc-svg.oc-hov .oc-e{opacity:.18}
.oc-svg.oc-hov .oc-n.on,.oc-svg.oc-hov .oc-n.on2{opacity:1}.oc-svg.oc-hov .oc-n.on2 rect{stroke-dasharray:none}
.oc-svg.oc-hov .oc-e.on{opacity:1;stroke-width:3}
.oc-svg .oc-n:focus-visible>rect:first-child{stroke-width:2.6}
.oc-tip{position:absolute;z-index:6;width:268px;background:#fff;border:1px solid #d9deea;border-radius:10px;box-shadow:0 6px 22px rgba(20,30,70,.14);padding:10px 12px;font:12px/1.45 ${FONT};color:#2d3652;pointer-events:none}
.oc-tip b{display:block;font-size:13px;margin-bottom:5px;color:#1c2340}.oc-tip dl{margin:0}.oc-tip dt{font-weight:700;font-size:10.5px;letter-spacing:.05em;text-transform:uppercase;color:#7a8398;margin-top:5px}
.oc-tip dd{margin:1px 0 0}.oc-tip p{margin:7px 0 0;color:#6b7691;font-size:11.5px}
.oc-foot,.oc-src{font:12px/1.5 ${FONT};color:#6b7691;margin-top:8px}.oc-src{text-align:right}
/* vòng đời dự án */
.oc-scroll>.oc-life{min-width:980px!important}
.oc-lg{display:grid;grid-template-columns:128px repeat(5,minmax(0,1fr));column-gap:0;font-family:${FONT};position:relative}
.oc-corner{grid-column:1;grid-row:1}.oc-corner2{grid-row:2}
.oc-zone{grid-row:1;padding:7px 12px;border-radius:8px 8px 0 0;font-size:12px;color:#2d3652;display:flex;flex-direction:column;gap:1px}
.oc-zone b{font-size:12.5px}.oc-zone span{color:#5b6478;font-size:11.5px}
.oc-zone-a{grid-column:2 / 5;background:#EEF1FB;border-bottom:3px solid #1D2678}.oc-zone-b{grid-column:5 / 7;background:#E7F5F4;border-bottom:3px solid #1B9A98}
.oc-ph{grid-row:2;padding:12px 10px 10px;position:relative;border-left:1px solid #dfe3ee;background:#FBFCFE}
.oc-ph::before{content:'';position:absolute;left:0;right:0;top:25px;height:2px;background:#9aa3b8}
.oc-ph-dot{position:relative;z-index:1;width:26px;height:26px;border-radius:50%;background:#1D2678;color:#fff;font:700 11.5px/26px ${FONT};text-align:center;margin:-1px 0 7px -2px}
.oc-ph-b .oc-ph-dot{background:#12807F}
.oc-ph b{display:block;font-size:13px;color:#1c2340;margin-bottom:4px}.oc-ph ul{margin:0;padding:0;list-style:none;font-size:11.5px;line-height:1.5;color:#5b6478}.oc-ph li::before{content:'· '}
.oc-rl{display:flex;flex-direction:column;justify-content:center;padding:7px 10px 7px 4px;border-top:1px solid #e4e8f1}
.oc-rl b{font:800 16px ${FONT};letter-spacing:.02em;cursor:default}.oc-rk-svc{color:#46526E}.oc-rk-gas{color:#12807F}.oc-rl span{font-size:11px;color:#5b6478;line-height:1.3}
.oc-cell{border-top:1px solid #e4e8f1;border-left:1px solid #dfe3ee;min-height:50px}.oc-cell-mark{background:transparent}
.oc-bar{align-self:center;margin:6px 4px;padding:7px 10px;border-radius:7px;font:600 11.5px/1.3 ${FONT};color:#fff;display:flex;align-items:center;min-height:36px;z-index:1;transition:opacity .15s;outline:none}
.oc-bar-svc{background:#5A6682}.oc-bar-gas{background:#1B8F8D}
.oc-bar-alt{background:#fff!important;color:#2d3652;border:1.5px dashed #6B7691}.oc-bar-gas.oc-bar-alt{border-color:#1B9A98}
.oc-lg.oc-hov .oc-bar:not(.on),.oc-lg.oc-hov .oc-rl:not(:has(.on)){opacity:.3}
.oc-first{grid-column:5;grid-row:1 / -1;position:relative;pointer-events:none;z-index:2}
.oc-first i{position:absolute;left:-1px;top:0;bottom:0;border-left:2px dashed #B3261E}
.oc-first span{position:absolute;left:-1px;top:-1px;transform:translate(-50%,-100%);background:#B3261E;color:#fff;font:700 10.5px ${FONT};padding:2px 8px;border-radius:999px;white-space:nowrap}
.oc-life .oc-zone{margin-top:0}
.oc-life{padding-top:14px}`;
  document.head.append(st);
}

function mount() {
  const eco = document.getElementById('oc-eco'), life = document.getElementById('oc-life'); if (!eco && !life) return;
  style();
  const go = () => {
    if (eco && !eco.dataset.done) { eco.dataset.done = '1'; eco.classList.add('oc-host');
      const leg = document.createElement('div'); leg.className = 'oc-leg';
      leg.innerHTML = `<span><i style="border-color:#1D2678"></i>Dòng dầu</span><span><i style="border-color:#1B9A98"></i>Dòng khí · LNG</span><span><i style="border-color:#B07D00"></i>LPG</span><span><i style="border-color:#6B7691"></i>Dịch vụ, logistics</span><span><i class="d"></i>Quan hệ cung cấp dịch vụ</span><span><i class="im"></i>Nguồn nhập khẩu</span>`;
      const sc = document.createElement('div'); sc.className = 'oc-scroll'; eco.append(leg, sc);
      const r = drawEco(eco); sc.append(r.svg);
      const src = document.createElement('div'); src.className = 'oc-src'; src.textContent = 'Nguồn: công bố thông tin, báo cáo thường niên của doanh nghiệp; FinSuccess tổng hợp'; eco.append(src); }
    if (life && !life.dataset.done) { life.dataset.done = '1'; life.classList.add('oc-host'); drawLife(life);
      const src = document.createElement('div'); src.className = 'oc-src'; src.textContent = 'Nguồn: công bố thông tin, báo cáo thường niên của doanh nghiệp; FinSuccess tổng hợp'; life.append(src); }
  };
  (document.fonts?.ready || Promise.resolve()).then(go);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
window.addEventListener('oil:frame', () => window.dispatchEvent(new Event('resize')));
})();
