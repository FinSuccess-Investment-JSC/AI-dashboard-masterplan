/* BĐS KCN · Tổng quan › Bản đồ ngành › Chuỗi giá trị ngành BĐS khu công nghiệp Việt Nam (thẻ kcn-04). 02/12/2026, người dùng yêu cầu:
   gộp 0.1 (sơ đồ FISC Đầu vào → Đầu tư dự án → Đầu ra) và 0.2 ("Đất, vốn và khách thuê đi qua những ai?", thẻ kcn-01 cũ) thành MỘT sơ đồ:
   - Tầng trên: thanh pháp lý (4 thủ tục, nhãn cơ quan nhỏ), nối xuống công đoạn chịu tác động bằng nét đứt vàng trầm.
   - Tầng giữa: 4 cột ĐẦU VÀO → PHÁT TRIỂN & VẬN HÀNH KCN → SẢN PHẨM & DỊCH VỤ → KHÁCH HÀNG; mã niêm yết là chip trong khâu
     (nút .pv-chip data-code: bấm mở hồ sơ doanh nghiệp của sector-smart.js; rê chuột xem tên + hoạt động).
   - Ba loại đường: navy liền = tài sản, hạ tầng, dịch vụ · teal liền = hợp đồng, thanh toán (đúng chiều tiền) · vàng trầm đứt = pháp lý.
     Mặc định chỉ hiện tài sản + pháp lý; bộ lọc Tất cả / Tài sản & hạ tầng / Hợp đồng & dòng tiền / Pháp lý làm nổi nhóm tương ứng trên cùng sơ đồ.
   - Tầng dưới: bảng cơ chế thu tiền (không phải bảng giá, không có số giá) + phân biệt tiền thu và doanh thu kế toán (data/kcn/policy.json, t-ghi-nhan).
   Nội dung lấy từ hai module cũ, data/kcn-financials.json (ghi chú doanh nghiệp), bảng kcn-03 và data/kcn/policy.json.
   Bỏ: "Xem slide gốc" (ảnh app/img/kcn-value-chain-fisc.png giữ trong repo, nguồn ghi ở dòng Nguồn), câu định tính về thời gian/giá đền bù,
   tỷ trọng 70–80% tổng mức đầu tư (slide FISC không ghi kỳ và phạm vi thống kê → không hiển thị theo yêu cầu). */
(() => {
'use strict';
if (document.body.dataset.sector !== 'industrial') return;
const host = document.getElementById('kcn-vc'); if (!host || host.dataset.done) return; host.dataset.done = '1'; host.dataset.f = 'asset';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
// Tên + hoạt động: ghi chú doanh nghiệp trong data/kcn-financials.json (KCN_FIN) và bảng kcn-03.
const CO = {KBC: 'Kinh Bắc: KCN Quang Châu, Tràng Duệ, Nam Sơn Hạp Lĩnh…; kèm bất động sản đô thị', IDC: 'IDICO: KCN Phú Mỹ 2, Phú Mỹ 2 mở rộng, Hựu Thạnh…; điện, nước, xử lý nước thải; có thủy điện, BOT',
  SZC: 'Sonadezi Châu Đức: KCN Châu Đức (Bà Rịa – Vũng Tàu)', SIP: 'Sài Gòn VRG: KCN Phước Đông, Lê Minh Xuân, Đông Nam; kèm điện, nước (tiện ích)', LHG: 'Long Hậu: KCN Long Hậu (Long An); cho thuê đất, nhà xưởng',
  NTC: 'Nam Tân Uyên: KCN Nam Tân Uyên và mở rộng (Bình Dương)', D2D: 'Đô thị Công nghiệp số 2: KCN Nhơn Trạch 2; kèm bất động sản dân cư', TIP: 'Tín Nghĩa: KCN Phú Mỹ 1, Long Đức',
  BCM: 'Becamex IDC: KCN, đô thị, hạ tầng giao thông', VGC: 'Viglacera: KCN và vật liệu xây dựng', PHR: 'Cao su Phước Hòa: chuyển một phần vườn cao su sang KCN', GVR: 'Tập đoàn Công nghiệp Cao su Việt Nam: chuyển một phần vườn cao su sang KCN'};
const tk = t => `<button type="button" class="pv-chip kx-tk" data-code="${t}" title="${esc(t + ' · ' + (CO[t] || ''))}">${t}</button>`;
const tags = a => `<div class="kx-tags">${a.map(x => `<span>${esc(x)}</span>`).join('')}</div>`;
const auth = a => `<div class="kx-auth">${a.map(x => `<span>${esc(x)}</span>`).join('')}</div>`;
const SHORT = {KBC: 'Kinh Bắc', IDC: 'IDICO', SZC: 'Sonadezi CĐ', LHG: 'Long Hậu', NTC: 'Nam Tân Uyên', D2D: 'Nhơn Trạch 2', TIP: 'Tín Nghĩa', VGC: 'Viglacera', BCM: 'Becamex IDC', SIP: 'Sài Gòn VRG'};
const DEV = ['KBC', 'IDC', 'SZC', 'LHG', 'NTC', 'D2D', 'TIP', 'VGC', 'BCM', 'SIP'];

// [id, cột lưới, hàng lưới, tông, html, tooltip]
const N = [
  ['L1', '1', '1', 'law', `<div class="kx-t">Quy hoạch, kế hoạch sử dụng đất</div>${auth(['UBND cấp tỉnh'])}`, 'Có quy hoạch và chủ trương đầu tư thì mới thu hồi, cho thuê đất được.'],
  ['L2', '2', '1', 'law', `<div class="kx-t">Chấp thuận chủ trương đầu tư</div><div class="kx-auth"><span title="Cơ quan có thẩm quyền chấp thuận chủ trương đầu tư; thẩm quyền ghi riêng theo hồ sơ từng dự án">Cơ quan có thẩm quyền</span></div>`, 'Quyết định chủ trương đầu tư ghi phạm vi, phân kỳ, chủ thể đầu tư, tiến độ và điều kiện kèm theo. Thẩm quyền từng thủ tục ghi riêng theo hồ sơ.'],
  ['L3', '3', '1', 'law', `<div class="kx-t">Giao đất, cho thuê đất, thủ tục đất đai</div>${auth(['UBND cấp tỉnh'])}`, 'Tách riêng bốn mốc: GPMB, quyết định Nhà nước cho thuê đất, bàn giao thực địa, nghĩa vụ tài chính.'],
  ['L4', '4 / span 2', '1', 'law', `<div class="kx-t">Xây dựng, môi trường, quản lý KCN</div>${auth(['Ban quản lý KCN', 'Cơ quan chuyên ngành'])}`, 'Hồ sơ xây dựng, môi trường, xử lý nước thải, PCCC theo phạm vi toàn KCN, phân khu hay công trình. Ban quản lý KCN cấp giấy chứng nhận đăng ký đầu tư cho dự án đặt trong KCN.'],
  ['land', '1', '3', 'in', `<div class="kx-k">Quỹ đất</div><div class="kx-t">Đất nông nghiệp, đất cao su</div><div class="kx-s">phù hợp quy hoạch KCN · người đang sử dụng đất</div><div class="kx-tks">${tk('PHR')}${tk('GVR')}</div>`, 'Người đang sử dụng đất giao lại đất khi Nhà nước thu hồi, nhận bồi thường và hỗ trợ; doanh nghiệp cao su chuyển một phần vườn cây sang KCN.'],
  ['cap', '1', '4', 'in', `<div class="kx-k">Nguồn vốn</div>${tags(['Vốn chủ sở hữu', 'Vốn góp đối tác', 'Vay ngân hàng'])}`, 'Ngân hàng giải ngân theo tiến độ dự án và tài sản bảo đảm.'],
  ['epc', '1', '5', 'in', `<div class="kx-k">Nhà thầu hạ tầng</div>${tags(['San lấp mặt bằng', 'Đường giao thông', 'Hạ tầng kỹ thuật'])}`, 'Hạ tầng nghiệm thu thì đất mới bàn giao được cho khách thuê.'],
  ['utilin', '1', '6', 'in', `<div class="kx-k">Nhà cung cấp tiện ích</div>${tags(['EVN, đơn vị cấp điện', 'Nhà cung cấp nước'])}`, 'Bán điện, nước sạch cho đơn vị phân phối trong KCN.'],
  ['s1', '2', '3', 'step', `<div class="kx-n">1</div><div class="kx-t">Chuẩn bị quỹ đất</div>`, 'Chủ đầu tư tìm quỹ đất phù hợp quy hoạch.'],
  ['s2', '3', '3', 'step', `<div class="kx-n">2</div><div class="kx-t">Bồi thường, giải phóng mặt bằng</div><div class="kx-s">hỗ trợ tái định cư</div>`, 'Nhận đủ bồi thường và bàn giao mặt bằng thì đất mới thành đất sạch.'],
  ['s3', '4', '3', 'step', `<div class="kx-n">3</div><div class="kx-t">Đầu tư xây dựng hạ tầng</div>${tags(['Đường giao thông', 'Điện', 'Cấp thoát nước', 'Xử lý nước thải'])}`, 'Sau khi hoàn thiện thủ tục pháp lý ban đầu và được cấp phép xây dựng.'],
  ['s4', '5', '3', 'step', `<div class="kx-n">4</div><div class="kx-t">Kinh doanh, vận hành KCN</div><div class="kx-s">cho thuê lại, cung cấp dịch vụ</div>`, 'Có đất sạch và hạ tầng thì mới ký và bàn giao cho khách thuê.'],
  ['dev', '2 / span 4', '4 / span 2', 'dev', `<div class="kx-k">Thực hiện 4 bước phía trên</div><div class="kx-t kx-big">Chủ đầu tư hạ tầng KCN</div><div class="kx-devtks">${DEV.map(t => `<span>${tk(t)}<em>${SHORT[t]}</em></span>`).join('')}</div>`, 'Thuê đất của Nhà nước, bồi thường, xây hạ tầng rồi cho thuê lại đất có hạ tầng, xây nhà xưởng, cung cấp tiện ích.'],
  ['lease', '6', '3', 'out', `<div class="kx-k">Nhánh 1</div><div class="kx-t">Đất công nghiệp có hạ tầng</div><div class="kx-s">cho thuê lại · trả một lần hoặc định kỳ theo hợp đồng</div>`, 'Quyền thuê lại đất trong KCN đến hết thời hạn dự án.'],
  ['rbf', '6', '4', 'out', `<div class="kx-k">Nhánh 2</div><div class="kx-t">Nhà xưởng, kho xây sẵn</div>${tags(['RBF', 'RBW', 'Thuê định kỳ'])}<div class="kx-tks">${['SIP', 'IDC', 'LHG'].map(tk).join('')}</div>`, 'Thuê theo tháng, hợp đồng vài năm; tỷ lệ lấp đầy nhà xưởng và giá thuê theo m² mỗi tháng.'],
  ['util', '6', '5 / span 2', 'out', `<div class="kx-k">Nhánh 3</div><div class="kx-t">Tiện ích, quản lý KCN</div>${tags(['Điện', 'Nước', 'Xử lý nước thải', 'Quản lý, bảo trì hạ tầng'])}<div class="kx-tks">${['SIP', 'IDC'].map(tk).join('')}</div>`, 'Doanh thu tăng theo số nhà máy đã vận hành, không theo diện tích ký mới.'],
  ['urban', '6', '7', 'aux', `<div class="kx-k">Nhánh 4 · bổ trợ</div><div class="kx-t">Đô thị, nhà ở quanh KCN</div>${tags(['Khu đô thị', 'Nhà ở', 'Thương mại, dịch vụ'])}<div class="kx-tks">${['BCM', 'KBC', 'D2D'].map(tk).join('')}</div>`, 'Hoạt động bổ trợ, không phải công đoạn bắt buộc của mô hình KCN.'],
  ['ind', '7', '3 / span 4', 'cust', `<div class="kx-t">Khách thuê công nghiệp</div><ul class="kx-ls"><li>Doanh nghiệp FDI</li><li>Doanh nghiệp sản xuất trong nước</li><li>Doanh nghiệp logistics</li></ul><div class="kx-k kx-k2">Ngành đại diện</div>${tags(['Điện tử', 'Cơ khí', 'Ô tô, linh kiện', 'Dệt may', 'Logistics', 'Sản xuất khác'])}`, 'Có giấy chứng nhận đăng ký đầu tư và được bàn giao đất thì mới xây nhà máy.'],
  ['ucust', '7', '7', 'aux', `<div class="kx-t">Khách hàng đô thị, nhà ở</div>${tags(['Chuyên gia', 'Người lao động', 'Người mua nhà', 'Nhà đầu tư BĐS'])}`, ''],
];
// [từ, đến, loại, kiểu đường, nhãn]. Loại: asset · aux (bổ trợ, nét đứt navy nhạt) · money · legal · link (không vẽ, chỉ để làm nổi khi rê chuột).
// Kiểu: h = ngang (cổng trái/phải) · v = dọc · line = thẳng theo hàng · wrap = vòng qua khe cột · top = vòng rãnh trên vào đỉnh · lr = phải rồi xuống
const E = [
  ['land', 's1', 'asset', 'h', 'Đất phù hợp quy hoạch'], ['s1', 's2', 'asset', 'h'], ['s2', 's3', 'asset', 'h', 'Đất sạch'], ['s3', 's4', 'asset', 'h', 'Đất có hạ tầng'],
  ['epc', 'dev', 'asset', 'h', 'Thi công, bàn giao hạ tầng'], ['utilin', 'util', 'asset', 'line', 'Điện, nước đầu vào'],
  ['s4', 'lease', 'asset', 'h', 'Đất có hạ tầng'], ['s4', 'rbf', 'asset', 'h', 'Nhà xưởng, kho'], ['s4', 'util', 'asset', 'h', 'Dịch vụ tiện ích'], ['s4', 'urban', 'aux', 'h', 'Đất đô thị (bổ trợ)'],
  ['lease', 'ind', 'asset', 'h', 'Bàn giao đất'], ['rbf', 'ind', 'asset', 'h', 'Bàn giao nhà xưởng, kho'], ['util', 'ind', 'asset', 'h', 'Cấp điện, nước, dịch vụ'], ['urban', 'ucust', 'aux', 'h', 'Bàn giao nhà'],
  ['dev', 'land', 'money', 'wrap', 'Bồi thường, hỗ trợ theo cơ chế áp dụng'], ['dev', 'epc', 'money', 'h', 'Thanh toán xây dựng hạ tầng'],
  ['cap', 'dev', 'money', 'h', 'Giải ngân vốn vay'], ['dev', 'cap', 'money', 'h', 'Trả nợ gốc và lãi'],
  ['ind', 's4', 'money', 'top', 'Tiền thuê đất, nhà xưởng, kho'], ['ind', 'util', 'money', 'h', 'Phí điện, nước, dịch vụ'], ['ucust', 'urban', 'money', 'h', 'Tiền mua nhà'],
  ['L1', 'land', 'legal', 'v', 'Quy hoạch là căn cứ thu hồi, cho thuê đất'], ['L2', 's1', 'legal', 'v', 'Chủ trương đầu tư'], ['L3', 's2', 'legal', 'v', 'Thu hồi, bồi thường, cho thuê đất'],
  ['L4', 's3', 'legal', 'v', 'Xây dựng, môi trường'], ['L4', 's4', 'legal', 'v', 'Quản lý KCN'], ['L4', 'ind', 'legal', 'lr', 'Giấy chứng nhận đăng ký đầu tư dự án thứ cấp'],
  ['dev', 's1', 'link'], ['dev', 's2', 'link'], ['dev', 's3', 'link'], ['dev', 's4', 'link'],
];
const MONEY = E.map((e, i) => e[2] === 'money' ? i : -1).filter(i => i >= 0), MNO = Object.fromEntries(MONEY.map((i, k) => [i, k + 1]));
const NAME_OF = {land: 'Người đang sử dụng đất', epc: 'Nhà thầu', cap: 'Ngân hàng', dev: 'Chủ đầu tư', ind: 'Khách thuê', util: 'Đơn vị cung cấp dịch vụ', s4: 'Chủ đầu tư', ucust: 'Người mua nhà', urban: 'Chủ đầu tư dự án đô thị'};
const COL = {asset: '#1D2678', aux: '#8A94C8', money: '#16898C', legal: '#A8701A'};
const HEAD = [['Đầu vào', '1'], ['Phát triển & vận hành KCN', '2 / span 4'], ['Sản phẩm & dịch vụ', '6'], ['Khách hàng', '7']];
const FIL = [['all', 'Tất cả'], ['asset', 'Tài sản & hạ tầng'], ['money', 'Hợp đồng & dòng tiền'], ['legal', 'Pháp lý']];

host.innerHTML = `<div class="kx-bar">
    <div class="kx-fil" role="group" aria-label="Lọc luồng trên sơ đồ">${FIL.map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${k === 'asset'}">${k === 'all' ? '' : `<i style="--c:${COL[k]}"${k === 'legal' ? ' class="d"' : ''}></i>`}${t}</button>`).join('')}</div>
    <ol class="kx-mlg">${MONEY.map(i => `<li data-i="${i}"><b>${MNO[i]}</b>${NAME_OF[E[i][0]]} → ${NAME_OF[E[i][1]]}: ${esc(E[i][4])}</li>`).join('')}</ol>
    <span class="kx-hint">Mặc định: tài sản và pháp lý · rê chuột vào một khâu để làm nổi luồng liên quan · bấm mã để xem hồ sơ doanh nghiệp</span></div>
  <div class="kx-scroll" tabindex="0" aria-label="Sơ đồ chuỗi giá trị khu công nghiệp; có thể cuộn ngang trên màn hình nhỏ"><div class="kx" data-f="asset" role="group" aria-label="Chuỗi giá trị ngành BĐS khu công nghiệp Việt Nam">
    <svg class="kx-svg" aria-hidden="true"></svg>
    <div class="kx-lawband" style="grid-column:1 / -1;grid-row:1"></div>
    <div class="kx-lawcap" style="grid-column:6 / span 2;grid-row:1"><b>Pháp lý & quản lý nhà nước</b><span>Thẩm quyền từng thủ tục ghi riêng theo hồ sơ dự án.</span><a href="#mt4" class="kx-go">Chi tiết ở tab Chính sách →</a></div>
    ${HEAD.map(([t, c], i) => `<div class="kx-h kx-h${i + 1}" style="grid-column:${c};grid-row:2">${t}</div>`).join('')}
    ${N.map(([id, c, r, tone, html, tip]) => `<div class="kx-node kx-${tone}" data-id="${id}" tabindex="0" style="grid-column:${c};grid-row:${r}"${tip ? ` title="${esc(tip)}"` : ''}>${html}</div>`).join('')}
  </div></div>
  <div class="kx-rev">
    <div class="kx-rev-h"><b>Cơ chế thu tiền theo sản phẩm</b><span>Cơ chế kinh doanh, không phải bảng giá thị trường</span></div>
    <div class="tablewrap"><table class="kx-tbl" data-no-fold><thead><tr><th>Sản phẩm</th><th>Cơ sở tính tiền</th><th>Hình thức thu tiền</th></tr></thead><tbody>
      ${[['Đất công nghiệp', 'USD/m² hoặc VND/m²', 'Một lần hoặc định kỳ theo hợp đồng'], ['Nhà xưởng xây sẵn', 'USD/m²/tháng', 'Định kỳ'], ['Kho xây sẵn', 'USD/m²/tháng', 'Định kỳ'],
        ['Điện', 'VND/kWh', 'Theo tiêu thụ'], ['Nước', 'VND/m³', 'Theo tiêu thụ'], ['Xử lý nước thải', 'VND/m³ hoặc theo hợp đồng', 'Định kỳ'], ['Quản lý KCN', 'Theo diện tích hoặc hợp đồng', 'Định kỳ']]
        .map(r => `<tr>${r.map((x, i) => i ? `<td>${x}</td>` : `<td><b>${x}</b></td>`).join('')}</tr>`).join('')}
    </tbody></table></div>
    <p class="kx-acc"><b>Thu tiền ≠ ghi nhận doanh thu.</b> Tiền thực thu và doanh thu kế toán là hai dòng khác nhau: tiền thuê nhận trước của thuê hoạt động được phân bổ theo kỳ; trường hợp khác xử lý theo bản chất giao dịch và chính sách kế toán từng doanh nghiệp. Tiền thuê đất trả Nhà nước, khoản thu từ khách thuê và phí dịch vụ là ba dòng tiền riêng.</p>
  </div>`;

const wrap = host.querySelector('.kx'), svg = wrap.querySelector('svg'), nodes = Object.fromEntries([...wrap.querySelectorAll('.kx-node')].map(n => [n.dataset.id, n]));
host.querySelector('.kx-go').addEventListener('click', e => { const b = document.getElementById('research-tab-mt4'); if (b) { e.preventDefault(); b.click(); document.getElementById('pane-mt4')?.scrollIntoView({behavior: 'smooth', block: 'start'}); } });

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
const curve = (x1, y1, x2, y2) => { const m = (x1 + x2) / 2; return Math.abs(y1 - y2) < 1.5 ? `M${x1} ${y1} L${x2} ${y2}` : `M${x1} ${y1} C${m} ${y1},${m} ${y2},${x2} ${y2}`; };
function draw() {
  const W = wrap.clientWidth, H = wrap.clientHeight; if (!W || !H) return;
  const o = wrap.getBoundingClientRect(), R = {};
  for (const [id, n] of Object.entries(nodes)) { const b = n.getBoundingClientRect(); R[id] = {l: b.left - o.left, r: b.right - o.left, t: b.top - o.top, b: b.bottom - o.top, cx: (b.left + b.right) / 2 - o.left, cy: (b.top + b.bottom) / 2 - o.top}; }
  // Cổng trên cạnh trái/phải: chia đều theo vị trí y của đầu kia (đi rãnh trên xếp đầu), hai đường cùng cặp nằm cạnh nhau.
  const side = {}, put = (node, s, key, oy) => (side[node + s] ||= []).push([key, oy]);
  E.forEach((e, i) => { const [a, b, kind, k] = e; if (kind === 'link' || k === 'v' || k === 'line') return; const key = i;
    if (k === 'top') { put(a, 'L', key, -1e6); return; }
    if (k === 'lr') return;
    if (k === 'wrap') { put(a, 'L', key, R[b].cy - 1e3); put(b, 'R', key, R[a].cy); return; }
    const fw = R[b].l >= R[a].r - 1; put(a, fw ? 'R' : 'L', key, R[b].cy + i * 1e-3); put(b, fw ? 'L' : 'R', key, R[a].cy + i * 1e-3); });
  const port = (node, s, key) => { const ks = (side[node + s] || []).slice().sort((x, y) => x[1] - y[1]).map(x => x[0]), i = ks.indexOf(key), rr = R[node], h = rr.b - rr.t, pad = Math.min(16, h / 4);
    return ks.length < 2 ? rr.cy : rr.t + pad + (h - 2 * pad) * i / (ks.length - 1); };
  const hd = wrap.querySelector('.kx-h').getBoundingClientRect(), topY = hd.top - o.top - 5, gapL = (R.land.r + R.s1.l) / 2, gapR = (R.lease.r + R.ind.l) / 2;
  let html = `<defs>${Object.entries(COL).map(([k, c]) => `<marker id="kx-a-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="${c}"/></marker>`).join('')}</defs>`;
  E.forEach(([a, b, kind, k, label], i) => {
    if (kind === 'link') return;
    const A = R[a], B = R[b]; let d;
    if (k === 'v') { const x = Math.max(A.l + 12, Math.min(A.r - 12, B.cx - (b === 's4' ? 14 : 0))); d = `M${x} ${A.b} L${x} ${B.t - 2}`; }
    else if (k === 'line') { const y = Math.max(B.t + 12, Math.min(B.b - 12, A.cy)); d = `M${A.r} ${y} L${B.l - 2} ${y}`; }
    else if (k === 'lr') { const y = A.b + 6; d = orth([[A.r - 16, A.b], [A.r - 16, y], [B.cx, y], [B.cx, B.t - 2]], 5); }  // đi khe dưới thanh pháp lý, không cắt ô chú thích
    else if (k === 'top') { const y1 = port(a, 'L', i), x2 = B.r - 18; d = orth([[A.l, y1], [gapR, y1], [gapR, topY], [x2, topY], [x2, B.t - 2]], 6); }
    else if (k === 'wrap') { const y1 = port(a, 'L', i), y2 = port(b, 'R', i); d = orth([[A.l, y1], [gapL, y1], [gapL, y2], [B.r + 2, y2]], 6); }
    else { const fw = B.l >= A.r - 1, y1 = port(a, fw ? 'R' : 'L', i), y2 = port(b, fw ? 'L' : 'R', i); d = fw ? curve(A.r, y1, B.l - 2, y2) : curve(A.l, y1, B.r + 2, y2); }
    const dash = kind === 'legal' ? ' stroke-dasharray="5 4"' : kind === 'aux' ? ' stroke-dasharray="6 4"' : '';
    html += `<g class="kx-e kx-e-${kind}" data-a="${a}" data-b="${b}" data-i="${i}"><path class="kx-hit" d="${d}"><title>${esc(label || '')}</title></path><path class="kx-ln" d="${d}" stroke="${COL[kind]}" marker-end="url(#kx-a-${kind})"${dash}/></g>`;
  });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.innerHTML = html;
  // Nhãn chữ chỉ ở đường điện nước đầu vào (khe trống giữa cột 2); dòng tiền dùng số tròn khớp chú giải .kx-mlg (hiện khi lọc Hợp đồng & dòng tiền).
  let lab = '';
  svg.querySelectorAll('.kx-e').forEach(g => { const i = +g.dataset.i, [a, b, kind, k, label] = E[i]; if (!label || !(kind === 'money' || k === 'line')) return;
    const p = g.querySelector('.kx-ln'), L = p.getTotalLength(), pt = p.getPointAtLength(L * (k === 'top' ? 0.55 : k === 'wrap' ? 0.5 : 0.5));
    lab += kind === 'money' ? `<g class="kx-lb kx-lb-money" data-a="${a}" data-b="${b}" data-i="${i}"><circle cx="${pt.x}" cy="${pt.y}" r="8"/><text x="${pt.x}" y="${pt.y + 3.6}" text-anchor="middle">${MNO[i]}</text><title>${esc(label)}</title></g>`
      : `<text class="kx-lb kx-lb-${kind}" data-a="${a}" data-b="${b}" x="${pt.x}" y="${pt.y - 5}" text-anchor="middle">${esc(label)}</text>`; });
  svg.insertAdjacentHTML('beforeend', lab);
}

/* Làm nổi: khâu đang chọn + toàn bộ chuỗi tài sản thượng/hạ nguồn + các bên nối trực tiếp qua đường đang hiện. */
const VIS = {all: ['asset', 'aux', 'money', 'legal'], asset: ['asset', 'aux', 'legal'], money: ['asset', 'aux', 'money'], legal: ['asset', 'aux', 'legal']};
const MAIN = new Set(['asset', 'aux', 'link']), dn = {}, up = {};
E.forEach(([a, b, kind]) => { if (MAIN.has(kind)) { (dn[a] ||= []).push(b); (up[b] ||= []).push(a); } });
const walk = (s0, g) => { const s = new Set(), st = [s0]; while (st.length) (g[st.pop()] || []).forEach(x => { if (!s.has(x)) { s.add(x); st.push(x); } }); return s; };
let pinned = null, cur = null;
function focus(id) {
  cur = id;
  if (!id) { wrap.classList.remove('is-focus'); wrap.querySelectorAll('.on').forEach(x => x.classList.remove('on')); return; }
  const vis = VIS[wrap.dataset.f], U = new Set([id, ...walk(id, up), ...walk(id, dn)]);
  E.forEach(([a, b, kind]) => { if (kind !== 'link' && vis.includes(kind) && (a === id || b === id)) { U.add(a); U.add(b); } });
  wrap.classList.add('is-focus');
  Object.entries(nodes).forEach(([k, n]) => n.classList.toggle('on', U.has(k)));
  svg.querySelectorAll('[data-a]').forEach(p => { const [a, b, kind] = E[+p.dataset.i] || [p.dataset.a, p.dataset.b, p.classList.contains('kx-lb-money') ? 'money' : 'asset'];
    p.classList.toggle('on', U.has(p.dataset.a) && U.has(p.dataset.b) && (MAIN.has(kind) || p.dataset.a === id || p.dataset.b === id)); });
}
Object.entries(nodes).forEach(([id, n]) => {
  n.addEventListener('mouseenter', () => focus(id)); n.addEventListener('mouseleave', () => focus(pinned));
  n.addEventListener('focus', () => focus(id)); n.addEventListener('blur', () => focus(pinned));
  n.addEventListener('click', e => { if (e.target.closest('.pv-chip')) return; pinned = pinned === id ? null : id; focus(pinned); });  // chạm: giữ / bỏ giữ
});
host.querySelectorAll('.kx-fil button').forEach(b => b.addEventListener('click', () => {
  wrap.dataset.f = host.dataset.f = b.dataset.f; host.querySelectorAll('.kx-fil button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  if (cur) focus(cur);
}));

let tm = 0; const redraw = () => { clearTimeout(tm); tm = setTimeout(() => { draw(); if (cur) focus(cur); }, 30); };  // setTimeout, không rAF: rAF đứng khi tab chạy nền
new ResizeObserver(redraw).observe(wrap);
document.fonts?.ready?.then(redraw);
redraw();
})();
