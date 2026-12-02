/* BĐS KCN · Tổng quan › Bản đồ ngành › 0.1 Chuỗi giá trị ngành BĐS khu công nghiệp Việt Nam (thẻ kcn-04).
   02/12/2026 (người dùng): gộp 0.1 (sơ đồ FISC) và 0.2 (kcn-01 "Đất, vốn và khách thuê đi qua những ai?") thành một sơ đồ.
   02/12/2026 vòng 2 (người dùng, sửa layout và mật độ, không thêm dữ liệu):
   - 4 cột Đầu vào 19% · Phát triển KCN 32% · Sản phẩm & dịch vụ 25% · Khách hàng 16% (khe + đường nối ~8%); tiêu đề cột là chữ nhỏ có gạch dưới.
   - Pháp lý là dải ngang thấp 4 nhóm (không phải trình tự cố định); cơ quan và chi tiết ở tooltip, bấm mở tab Chính sách;
     đường pháp lý chỉ hiện ở chế độ Pháp lý.
   - Phát triển KCN: 4 công đoạn xếp dọc cùng cỡ, mũi tên dọc; ngay dưới là khung mã chủ đầu tư hai hàng (đại diện, không phải công đoạn 5).
   - Cơ chế thu tiền nằm ngay trong node sản phẩm (đơn vị tính, hình thức thu); bỏ bảng riêng, chỉ còn một dòng chú thích kế toán.
   - Khách thuê KCN là một node gọn, ba nhóm sản phẩm hội tụ qua một trục; ngành nghề ở tooltip.
   - Đường nối dùng trục chung, không đi xuyên node; bộ lọc Tài sản & hạ tầng (mặc định) · Hợp đồng & dòng tiền · Pháp lý.
   Nguồn nội dung: hai module cũ, data/kcn-financials.json (ghi chú doanh nghiệp), bảng kcn-03, data/kcn/policy.json.
   Không hiển thị tỷ trọng 70–80% tổng mức đầu tư (slide FISC không ghi kỳ và phạm vi thống kê). */
(() => {
'use strict';
if (document.body.dataset.sector !== 'industrial') return;
const host = document.getElementById('kcn-vc'); if (!host || host.dataset.done) return; host.dataset.done = '1';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const CO = {KBC: 'Kinh Bắc: KCN Quang Châu, Tràng Duệ, Nam Sơn Hạp Lĩnh…; kèm bất động sản đô thị', IDC: 'IDICO: KCN Phú Mỹ 2, Phú Mỹ 2 mở rộng, Hựu Thạnh…; điện, nước, xử lý nước thải; có thủy điện, BOT',
  SZC: 'Sonadezi Châu Đức: KCN Châu Đức (Bà Rịa – Vũng Tàu)', SIP: 'Sài Gòn VRG: KCN Phước Đông, Lê Minh Xuân, Đông Nam; kèm điện, nước (tiện ích)', LHG: 'Long Hậu: KCN Long Hậu (Long An); cho thuê đất, nhà xưởng',
  NTC: 'Nam Tân Uyên: KCN Nam Tân Uyên và mở rộng (Bình Dương)', D2D: 'Đô thị Công nghiệp số 2: KCN Nhơn Trạch 2; kèm bất động sản dân cư', TIP: 'Tín Nghĩa: KCN Phú Mỹ 1, Long Đức',
  BCM: 'Becamex IDC: KCN, đô thị, hạ tầng giao thông', VGC: 'Viglacera: KCN và vật liệu xây dựng', PHR: 'Cao su Phước Hòa: chuyển một phần vườn cao su sang KCN', GVR: 'Tập đoàn Công nghiệp Cao su Việt Nam: chuyển một phần vườn cao su sang KCN'};
const tk = t => `<button type="button" class="pv-chip kx-tk" data-code="${t}" title="${esc(t + ' · ' + (CO[t] || ''))}">${t}</button>`;
const tks = a => `<div class="kx-tks">${a.map(tk).join('')}</div>`;
const meta = rows => `<dl class="kx-meta">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

const LAW = [
  ['L1', 'Quy hoạch', 'Cơ quan: UBND cấp tỉnh.\nCó quy hoạch và chủ trương đầu tư thì mới thu hồi, cho thuê đất được.'],
  ['L2', 'Chấp thuận đầu tư', 'Cơ quan có thẩm quyền chấp thuận chủ trương đầu tư; thẩm quyền ghi riêng theo hồ sơ từng dự án.\nQuyết định ghi phạm vi, phân kỳ, chủ thể đầu tư, tiến độ và điều kiện kèm theo.'],
  ['L3', 'Thủ tục đất đai', 'Cơ quan: UBND cấp tỉnh.\nTách riêng bốn mốc: giải phóng mặt bằng, quyết định cho thuê đất, bàn giao thực địa, nghĩa vụ tài chính.'],
  ['L4', 'Xây dựng & môi trường', 'Ban quản lý KCN, cơ quan quản lý chuyên ngành.\nHồ sơ xây dựng, môi trường, xử lý nước thải, PCCC theo phạm vi toàn KCN, phân khu hay công trình; Ban quản lý KCN cấp giấy chứng nhận đăng ký đầu tư cho dự án trong KCN.'],
];
// [id, cột, tông, html, tooltip]
const N = [
  ['land', 1, 'in', `<div class="kx-t">Quỹ đất</div><div class="kx-s">Đất nông nghiệp, đất cao su</div>${tks(['PHR', 'GVR'])}`, 'Quỹ đất phù hợp quy hoạch KCN. Người đang sử dụng đất giao lại đất khi Nhà nước thu hồi, nhận bồi thường và hỗ trợ; doanh nghiệp cao su chuyển một phần vườn cây sang KCN.'],
  ['cap', 1, 'in', `<div class="kx-t">Nguồn vốn</div><div class="kx-s">Vốn chủ sở hữu, vốn vay, vốn đối tác</div>`, 'Ngân hàng giải ngân theo tiến độ dự án và tài sản bảo đảm.'],
  ['epc', 1, 'in', `<div class="kx-t">Nhà thầu</div><div class="kx-s">San lấp, xây dựng hạ tầng</div>`, 'Hạ tầng nghiệm thu thì đất mới bàn giao được cho khách thuê.'],
  ['utilin', 1, 'in', `<div class="kx-t">Nhà cung cấp tiện ích</div><div class="kx-s">Điện, nước</div>`, 'EVN, đơn vị cấp điện và nhà cung cấp nước bán điện, nước sạch cho đơn vị phân phối trong KCN.'],
  ['s1', 2, 'step', `<b class="kx-n">1</b><span>Chuẩn bị quỹ đất</span>`, 'Chủ đầu tư tìm quỹ đất phù hợp quy hoạch.'],
  ['s2', 2, 'step', `<b class="kx-n">2</b><span>Bồi thường, giải phóng mặt bằng</span>`, 'Bồi thường, hỗ trợ tái định cư. Nhận đủ bồi thường và bàn giao mặt bằng thì đất mới thành đất sạch.'],
  ['s3', 2, 'step', `<b class="kx-n">3</b><span>Đầu tư xây dựng hạ tầng</span>`, 'Đường giao thông, hệ thống điện, cấp thoát nước, xử lý nước thải.'],
  ['s4', 2, 'step', `<b class="kx-n">4</b><span>Kinh doanh, vận hành KCN</span>`, 'Cho thuê lại đất, nhà xưởng; cung cấp dịch vụ. Có đất sạch và hạ tầng thì mới ký và bàn giao cho khách thuê.'],
  ['dev', 2, 'dev', `<div class="kx-k">Chủ đầu tư hạ tầng KCN</div><div class="kx-devtks">${['KBC', 'IDC', 'SZC', 'LHG', 'NTC', 'BCM', 'SIP', 'VGC', 'D2D', 'TIP'].map(tk).join('')}</div>`, 'Nhóm doanh nghiệp thực hiện các công đoạn phía trên: thuê đất của Nhà nước, bồi thường, xây hạ tầng rồi cho thuê lại đất có hạ tầng, xây nhà xưởng, cung cấp tiện ích.'],
  ['lease', 3, 'out', `<div class="kx-t">Đất công nghiệp có hạ tầng</div>${meta([['Đơn vị', 'USD/m² hoặc VND/m²'], ['Thu tiền', 'Một lần hoặc định kỳ theo hợp đồng']])}`, 'Cho thuê lại đất trong KCN đến hết thời hạn dự án.'],
  ['rbf', 3, 'out', `<div class="kx-t">Nhà xưởng, kho xây sẵn</div>${meta([['Đơn vị', 'USD/m²/tháng'], ['Thu tiền', 'Định kỳ']])}${tks(['SIP', 'IDC', 'LHG'])}`, 'Nhà xưởng xây sẵn (RBF), kho xây sẵn (RBW); thuê theo tháng, hợp đồng vài năm.'],
  ['util', 3, 'out', `<div class="kx-t">Tiện ích, quản lý KCN</div><div class="kx-uc">${[['Điện', 'VND/kWh'], ['Nước', 'VND/m³'], ['Nước thải', 'VND/m³ hoặc hợp đồng'], ['Quản lý', 'theo diện tích hoặc hợp đồng']].map(([a, b]) => `<span><b>${a}</b> ${b}</span>`).join('')}</div>${tks(['SIP', 'IDC'])}`, 'Điện, nước thu theo tiêu thụ; xử lý nước thải và phí quản lý thu định kỳ. Doanh thu tăng theo số nhà máy đã vận hành, không theo diện tích ký mới.'],
  ['urban', 3, 'aux', `<div class="kx-t">Đô thị, nhà ở quanh KCN</div><div class="kx-s">Hoạt động kinh doanh bổ trợ</div>${tks(['BCM', 'KBC', 'D2D'])}`, 'Khu đô thị, nhà ở, thương mại – dịch vụ phụ trợ; không phải công đoạn bắt buộc của mô hình KCN.'],
  ['ind', 4, 'cust', `<div class="kx-t">Khách thuê KCN</div><ul class="kx-ls"><li>Doanh nghiệp FDI</li><li>Doanh nghiệp trong nước</li><li>Logistics</li></ul>`, 'Ngành đại diện: điện tử, cơ khí, ô tô và linh kiện, dệt may, logistics, sản xuất khác.'],
  ['ucust', 4, 'aux', `<div class="kx-t">Khách hàng đô thị, nhà ở</div><div class="kx-s">Người mua nhà · chuyên gia, người lao động · nhà đầu tư</div>`, ''],
];
// [từ, đến, loại, kiểu, nhãn]. Loại: asset · aux (bổ trợ, nét đứt) · money · legal · link (không vẽ, chỉ để làm nổi).
// Kiểu: h ngang · v dọc · fan (trục chung ở khe sau nguồn) · merge (trục chung ở khe trước đích) · under (vòng dưới cột 2)
// · lane (đi khe giữa cột 1 và 2) · h2 (hai chiều, một đường) · top (vòng rãnh dưới tiêu đề) · law (từ dải pháp lý xuống)
const E = [
  ['land', 's1', 'asset', 'h'], ['cap', 'dev', 'asset', 'h', 'Vốn đầu tư'], ['epc', 's3', 'asset', 'h', 'Thi công hạ tầng'], ['utilin', 'util', 'asset', 'under', 'Điện, nước đầu vào'],
  ['s1', 's2', 'asset', 'v'], ['s2', 's3', 'asset', 'v'], ['s3', 's4', 'asset', 'v'],
  ['s4', 'lease', 'asset', 'fan'], ['s4', 'rbf', 'asset', 'fan'], ['s4', 'util', 'asset', 'fan'], ['s4', 'urban', 'aux', 'fan'],
  ['lease', 'ind', 'asset', 'merge'], ['rbf', 'ind', 'asset', 'merge'], ['util', 'ind', 'asset', 'merge'], ['urban', 'ucust', 'aux', 'h'],
  ['dev', 'land', 'money', 'lane', 'Chủ đầu tư → người đang sử dụng đất: bồi thường, hỗ trợ theo cơ chế áp dụng'],
  ['dev', 'epc', 'money', 'lane', 'Chủ đầu tư → nhà thầu: thanh toán xây dựng hạ tầng'],
  ['cap', 'dev', 'money', 'h2', 'Ngân hàng ⇄ chủ đầu tư: giải ngân vốn vay; trả nợ gốc và lãi'],
  ['ind', 's4', 'money', 'top', 'Khách thuê → chủ đầu tư: tiền thuê đất, nhà xưởng, kho'],
  ['ind', 'util', 'money', 'h', 'Khách thuê → đơn vị cung cấp dịch vụ: phí điện, nước, dịch vụ'],
  ['ucust', 'urban', 'money', 'h', 'Người mua nhà → chủ đầu tư dự án đô thị: tiền mua nhà'],
  ['L1', 'land', 'legal', 'law'], ['L2', 's1', 'legal', 'law'], ['L3', 's2', 'legal', 'law'], ['L4', 's3', 'legal', 'law'],
  ['dev', 's1', 'link'], ['dev', 's2', 'link'], ['dev', 's3', 'link'], ['dev', 's4', 'link'],
];
const COL = {asset: '#1D2678', aux: '#8A94C8', money: '#16898C', legal: '#A8701A'};
const MONEY = E.map((e, i) => e[2] === 'money' ? i : -1).filter(i => i >= 0), MNO = Object.fromEntries(MONEY.map((i, k) => [i, k + 1]));
const FIL = [['asset', 'Tài sản & hạ tầng'], ['money', 'Hợp đồng & dòng tiền'], ['legal', 'Pháp lý']];
const col = c => N.filter(n => n[1] === c).map(([id, , tone, html, tip]) => `<div class="kx-node kx-${tone}" data-id="${id}" tabindex="0"${tip ? ` title="${esc(tip)}"` : ''}>${html}</div>`).join('');

host.dataset.f = 'asset';
host.innerHTML = `<div class="kx-bar">
    <div class="kx-fil" role="group" aria-label="Chế độ xem luồng">${FIL.map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${k === 'asset'}"><i style="--c:${COL[k]}"${k === 'legal' ? ' class="d"' : ''}></i>${t}</button>`).join('')}</div>
    <span class="kx-hint">Rê chuột vào một khâu để làm nổi luồng · bấm mã xem hồ sơ doanh nghiệp</span></div>
  <ol class="kx-mlg">${MONEY.map(i => `<li><b>${MNO[i]}</b>${esc(E[i][4])}</li>`).join('')}</ol>
  <div class="kx-scroll" tabindex="0" aria-label="Sơ đồ chuỗi giá trị khu công nghiệp; có thể cuộn ngang trên màn hình nhỏ"><div class="kx" data-f="asset" role="group" aria-label="Chuỗi giá trị ngành BĐS khu công nghiệp Việt Nam">
    <svg class="kx-svg" aria-hidden="true"></svg>
    <div class="kx-law" role="list" aria-label="Pháp lý và quản lý nhà nước"><span class="kx-law-k">Pháp lý</span>${LAW.map(([id, t, tip]) => `<a href="#mt4" role="listitem" class="kx-lp" data-id="${id}" title="${esc(tip + '\nBấm để mở tab Chính sách.')}">${t}</a>`).join('')}<span class="kx-law-n">Không phải trình tự cố định cho mọi dự án · chi tiết ở tab Chính sách</span></div>
    ${['Đầu vào', 'Phát triển KCN', 'Sản phẩm & dịch vụ', 'Khách hàng'].map((t, i) => `<div class="kx-h kx-h${i + 1}">${t}</div>`).join('')}
    ${[1, 2, 3, 4].map(c => `<div class="kx-col kx-c${c}">${col(c)}</div>`).join('')}
  </div></div>
  <p class="kx-foot">Thời điểm thu tiền theo hợp đồng không đồng nhất với thời điểm ghi nhận doanh thu kế toán.</p>`;

const wrap = host.querySelector('.kx'), svg = wrap.querySelector('svg');
const nodes = Object.fromEntries([...host.querySelectorAll('.kx-node, .kx-lp')].map(n => [n.dataset.id, n]));
host.querySelectorAll('.kx-lp').forEach(a => a.addEventListener('click', e => { const b = document.getElementById('research-tab-mt4'); if (b) { e.preventDefault(); b.click(); document.getElementById('pane-mt4')?.scrollIntoView({behavior: 'smooth', block: 'start'}); } }));

function orth(pts, r = 6) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    const l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1), k = Math.min(r, l1 / 2, l2 / 2);
    if (!k) { d += ` L${x1} ${y1}`; continue; }
    d += ` L${x1 - (x1 - x0) / l1 * k} ${y1 - (y1 - y0) / l1 * k} Q${x1} ${y1} ${x1 + (x2 - x1) / l2 * k} ${y1 + (y2 - y1) / l2 * k}`;
  }
  const [x, y] = pts.at(-1); return d + ` L${x} ${y}`;
}
const curve = (x1, y1, x2, y2) => { const m = (x1 + x2) / 2; return Math.abs(y1 - y2) < 1.5 ? `M${x1} ${y1} L${x2} ${y2}` : `M${x1} ${y1} C${m} ${y1},${m} ${y2},${x2} ${y2}`; };
const mid = (a, b) => (a + b) / 2;

function layout() {
  // Cột khách hàng: khách thuê KCN canh giữa ba sản phẩm cốt lõi, khách hàng đô thị canh theo node đô thị (không kéo dài node).
  const c3 = wrap.querySelector('.kx-c3'), c4 = wrap.querySelector('.kx-c4'), g = id => nodes[id];
  const ctr = n => n.offsetTop + n.offsetHeight / 2;  // .kx-c3, .kx-c4 là khối định vị (position:relative)
  c4.style.height = c3.offsetHeight + 'px';
  const yi = Math.max(0, mid(ctr(g('lease')), ctr(g('util'))) - g('ind').offsetHeight / 2);
  g('ind').style.top = yi + 'px';
  const yu = Math.max(yi + g('ind').offsetHeight + 10, ctr(g('urban')) - g('ucust').offsetHeight / 2);
  g('ucust').style.top = yu + 'px';
  c4.style.height = Math.max(c3.offsetHeight, yu + g('ucust').offsetHeight) + 'px';  // không để node cuối tràn khỏi khung
}
function draw() {
  const W = wrap.clientWidth, H = wrap.clientHeight; if (!W || !H) return;
  layout();
  const o = wrap.getBoundingClientRect(), R = {};
  for (const [id, n] of Object.entries(nodes)) { const b = n.getBoundingClientRect(); R[id] = {l: b.left - o.left, r: b.right - o.left, t: b.top - o.top, b: b.bottom - o.top, cx: (b.left + b.right) / 2 - o.left, cy: (b.top + b.bottom) / 2 - o.top}; }
  const c = s => wrap.querySelector(s).getBoundingClientRect();
  const C1 = c('.kx-c1'), C2 = c('.kx-c2'), C3 = c('.kx-c3'), C4 = c('.kx-c4');
  const g12 = mid(C1.right, C2.left) - o.left, g23 = mid(C2.right, C3.left) - o.left, g34 = mid(C3.right, C4.left) - o.left;
  const hd = c('.kx-h').bottom - o.top, lawB = c('.kx-law').bottom - o.top;
  const bottomY = Math.max(R.dev.b, R.utilin.b) + 9;
  let html = `<defs>${Object.entries(COL).map(([k, cl]) => `<marker id="kx-a-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="${cl}"/></marker>`).join('')}</defs>`;
  let laneK = 0, lawK = 0;
  E.forEach(([a, b, kind, k, label], i) => {
    if (kind === 'link') return;
    const A = R[a], B = R[b]; let d, both = false;
    if (k === 'v') d = `M${A.cx} ${A.b} L${B.cx} ${B.t - 2}`;
    else if (k === 'fan') d = orth([[A.r, A.cy], [g23, A.cy], [g23, B.cy], [B.l - 2, B.cy]]);
    else if (k === 'merge') d = orth([[A.r, A.cy], [g34, A.cy], [g34, B.cy], [B.l - 2, B.cy]]);
    else if (k === 'under') { const x0 = g12 - 5, x1 = g23 - 7, y2 = Math.min(B.b - 10, B.cy + 12); d = orth([[A.r, A.cy], [x0, A.cy], [x0, bottomY], [x1, bottomY], [x1, y2], [B.l - 2, y2]]); }
    else if (k === 'lane') { const x = g12 + 3 + 5 * laneK++, y1 = A.cy + (b === 'land' ? -8 : 4), y2 = B.cy + 8; d = orth([[A.l, y1], [x, y1], [x, y2], [B.r + 2, y2]]); }
    else if (k === 'h2') { both = true; d = curve(A.r + 2, A.cy + 8, B.l - 2, B.cy + 8); }
    else if (k === 'top') { const x = g34 + 6, y = hd + 4; d = orth([[A.l, A.t + 10], [x, A.t + 10], [x, y], [g23 + 6, y], [g23 + 6, B.cy - 6], [B.r + 2, B.cy - 6]]); }
    else if (k === 'law') { const y0 = mid(lawB, hd - 22), ty = B.t + Math.min(12, (B.b - B.t) / 2);
      d = b === 'land' ? orth([[A.cx, A.b], [A.cx, y0], [B.cx, y0], [B.cx, B.t - 2]]) : (() => { const x = g12 - 12 + 6 * lawK++; return orth([[A.cx, A.b], [A.cx, y0], [x, y0], [x, ty], [B.l - 2, ty]]); })(); }
    else { const fw = B.l >= A.r - 1, dy = kind === 'money' ? 8 : 0; d = fw ? curve(A.r, A.cy + dy, B.l - 2, B.cy + dy) : curve(A.l, A.cy + dy, B.r + 2, B.cy + dy); }
    const dash = kind === 'legal' ? ' stroke-dasharray="5 4"' : kind === 'aux' ? ' stroke-dasharray="6 4"' : '';
    html += `<g class="kx-e kx-e-${kind}" data-a="${a}" data-b="${b}" data-i="${i}"><path class="kx-hit" d="${d}"><title>${esc(label || '')}</title></path><path class="kx-ln" d="${d}" stroke="${COL[kind]}" marker-end="url(#kx-a-${kind})"${both ? ` marker-start="url(#kx-a-${kind})"` : ''}${dash}/></g>`;
  });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.innerHTML = html;
  let lab = '';
  svg.querySelectorAll('.kx-e-money').forEach(gr => { const i = +gr.dataset.i, p = gr.querySelector('.kx-ln'), L = p.getTotalLength(), [a, b, , k] = E[i];
    const pt = p.getPointAtLength(L * (k === 'top' ? 0.6 : 0.5));
    lab += `<g class="kx-lb" data-a="${a}" data-b="${b}" data-i="${i}"><circle cx="${pt.x}" cy="${pt.y}" r="8"/><text x="${pt.x}" y="${pt.y + 3.6}" text-anchor="middle">${MNO[i]}</text><title>${esc(E[i][4])}</title></g>`; });
  svg.insertAdjacentHTML('beforeend', lab);
}

/* Làm nổi: khâu đang chọn + chuỗi tài sản thượng/hạ nguồn + các bên nối trực tiếp qua đường đang hiện. */
const VIS = {asset: ['asset', 'aux'], money: ['money'], legal: ['legal']};
const MAIN = new Set(['asset', 'aux', 'link']), dn = {}, up = {};
E.forEach(([a, b, kind]) => { if (MAIN.has(kind)) { (dn[a] ||= []).push(b); (up[b] ||= []).push(a); } });
const walk = (s0, gr) => { const s = new Set(), st = [s0]; while (st.length) (gr[st.pop()] || []).forEach(x => { if (!s.has(x)) { s.add(x); st.push(x); } }); return s; };
let pinned = null, cur = null;
function focus(id) {
  cur = id;
  if (!id) { host.classList.remove('is-focus'); host.querySelectorAll('.on').forEach(x => x.classList.remove('on')); return; }
  const vis = VIS[host.dataset.f], U = new Set([id]);
  if (host.dataset.f === 'asset') { walk(id, up).forEach(x => U.add(x)); walk(id, dn).forEach(x => U.add(x)); }
  E.forEach(([a, b, kind]) => { if (vis.includes(kind) && (a === id || b === id)) { U.add(a); U.add(b); } });
  host.classList.add('is-focus');
  Object.entries(nodes).forEach(([k, n]) => n.classList.toggle('on', U.has(k)));
  svg.querySelectorAll('[data-i]').forEach(p => { const [a, b, kind] = E[+p.dataset.i]; p.classList.toggle('on', vis.includes(kind) && U.has(a) && U.has(b) && (MAIN.has(kind) || a === id || b === id)); });
}
Object.entries(nodes).forEach(([id, n]) => {
  n.addEventListener('mouseenter', () => focus(id)); n.addEventListener('mouseleave', () => focus(pinned));
  n.addEventListener('focus', () => focus(id)); n.addEventListener('blur', () => focus(pinned));
  if (n.classList.contains('kx-node')) n.addEventListener('click', e => { if (e.target.closest('.pv-chip')) return; pinned = pinned === id ? null : id; focus(pinned); });  // chạm: giữ / bỏ giữ
});
host.querySelectorAll('.kx-fil button').forEach(b => b.addEventListener('click', () => {
  wrap.dataset.f = host.dataset.f = b.dataset.f; host.querySelectorAll('.kx-fil button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  focus(cur);
}));

let tm = 0; const redraw = () => { clearTimeout(tm); tm = setTimeout(() => { draw(); if (cur) focus(cur); }, 30); };  // setTimeout, không rAF: rAF đứng khi tab chạy nền
new ResizeObserver(redraw).observe(wrap);
document.fonts?.ready?.then(redraw);
redraw();
})();
