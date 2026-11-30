/* Đường · Tổng quan › 00 Bản đồ ngành (30/11/2026, theo slide "Chuỗi giá trị ngành đường Việt Nam" của FinSuccess).
   (A) #sgVc: Đầu vào → Quá trình sản xuất → Đầu ra, 5 khâu: (1) Nguyên vật liệu đầu vào (2) Nhà máy sản xuất (3) Thành phẩm (4) Phụ phẩm (5) Phân phối.
   (B) #sgVcCo: doanh nghiệp niêm yết theo đúng 5 khâu đó; chữ lấy từ phần Bản đồ ngành, Mô hình kinh doanh đã có trên trang.
   Số trên sơ đồ là số của slide (FISC tự tổng hợp); không vẽ ảnh, dùng biểu tượng và donut SVG. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const NAVY = '#1D2678', RED = '#C0232F';
function donut(parts, label) {
  // parts: [[tên, %, màu]] — vòng 100%, nhãn % ngoài vòng
  let a0 = -Math.PI / 2; const R = 40, r = 25, C = 50;
  const arcs = parts.map(([n, v, col]) => { const a1 = a0 + 2 * Math.PI * v / 100, big = a1 - a0 > Math.PI ? 1 : 0, p = (rad, a) => (C + rad * Math.cos(a)).toFixed(2) + ',' + (C + rad * Math.sin(a)).toFixed(2);
    const s = `<path d="M${p(R, a0)}A${R},${R} 0 ${big} 1 ${p(R, a1)}L${p(r, a1)}A${r},${r} 0 ${big} 0 ${p(r, a0)}Z" fill="${col}"><title>${esc(n)}: ${v}%</title></path>`; a0 = a1; return s; }).join('');
  return `<div class="sgv-donut"><svg viewBox="0 0 100 100" role="img" aria-label="${esc(label)}">${arcs}</svg><ul>${parts.map(([n, v, col]) => `<li><i style="background:${col}"></i>${esc(n)}<b>${v}%</b></li>`).join('')}</ul></div>`;
}
const ICON = {
  cane: '<svg viewBox="0 0 24 24"><path d="M7 21V5M12 21V3M17 21V7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M7 9l-3-2M12 7l3-3M17 11l3-2M12 13l-3-2" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
  ship: '<svg viewBox="0 0 24 24"><path d="M3 15h18l-2 5H5zM6 15V9h12v6M9 9V5h6v4" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg>',
  factory: '<svg viewBox="0 0 24 24"><path d="M3 21V11l5 3V11l5 3V5h3v4h2V5h3v16z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg>',
  sugar: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-2 12H7z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/><path d="M9 4h6l1 4H8z" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>',
  drop: '<svg viewBox="0 0 24 24"><path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>',
  bolt: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg>',
  leaf: '<svg viewBox="0 0 24 24"><path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l7-7" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
  store: '<svg viewBox="0 0 24 24"><path d="M4 9l2-5h12l2 5M4 9h16v11H4zM9 20v-6h6v6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg>'};
const ic = k => `<span class="sgv-ic">${ICON[k]}</span>`;

function chain() {
  const host = $('sgVc'); if (!host) return;
  host.innerHTML = `<div class="sgv">
  <div class="sgv-band"><span class="b1">Đầu vào</span><span class="b2">Quá trình sản xuất</span><span class="b3">Đầu ra</span></div>
  <div class="sgv-grid">
    <section class="sgv-box s1" id="sg-k1"><h4><span>1</span>Nguyên vật liệu đầu vào</h4>
      <p class="sgv-lead">Nguyên vật liệu đầu vào chính: mía nguyên liệu và đường thô nhập khẩu.</p>
      <div class="sgv-row"><div class="sgv-kpi">${ic('ship')}<b>~10%</b><small>đầu vào là đường thô</small></div><div class="sgv-kpi">${ic('cane')}<b>10,92 triệu tấn</b><small>mía, niên vụ 2023/24</small></div></div>
      <p class="sgv-h">Tỷ trọng đầu vào</p>${donut([['Mía nguyên liệu', 93, NAVY], ['Đường nhập khẩu', 7, RED]], 'Tỷ trọng đầu vào')}
    </section>
    <span class="sgv-ar a1" aria-hidden="true">→</span>
    <section class="sgv-box s2" id="sg-k2"><h4><span>2</span>Nhà máy sản xuất</h4>
      <div class="sgv-kpi big">${ic('factory')}<b>25 nhà máy đường</b><small>công suất thiết kế 122.200 tấn mía/ngày</small></div>
      <p class="sgv-h">Quy trình sản xuất</p>
      <ol class="sgv-steps"><li>Ép mía</li><li>Làm sạch, bốc hơi nước mía</li><li>Nấu đường</li><li>Kết tinh đường</li><li>Sấy đường</li></ol>
      <p class="sgv-note">Vôi sữa là nguyên liệu dùng để loại bỏ tạp chất trong nước mía.</p>
    </section>
    <div class="sgv-mid">
      <section class="sgv-box s3" id="sg-k3"><h4><span>3</span>Thành phẩm</h4>
        <div class="sgv-row">${ic('sugar')}<p>Đường tinh luyện RE, đường trắng RS</p></div>
        ${donut([['Đường RS', 50, NAVY], ['Đường RE', 50, RED]], 'Cơ cấu thành phẩm')}
      </section>
      <section class="sgv-box s4" id="sg-k4"><h4><span>4</span>Phụ phẩm</h4>
        <ul class="sgv-by"><li>${ic('drop')}<b>Mật rỉ</b><i>→</i><span>Ethanol · nước màu gia vị</span></li><li>${ic('leaf')}<b>Bã mía</b><i>→</i><span>Điện sinh khối · ủ bã bùn</span></li></ul>
      </section>
    </div>
    <span class="sgv-ar a2" aria-hidden="true">→</span>
    <section class="sgv-box s5" id="sg-k5"><h4><span>5</span>Phân phối</h4>
      ${donut([['Chế biến thực phẩm công nghiệp', 55, RED], ['Tiêu dùng trong nước', 45, NAVY]], 'Cơ cấu phân phối')}
      <ul class="sgv-out"><li>${ic('drop')}Xăng, cồn</li><li>${ic('sugar')}Gia vị, xì dầu</li><li>${ic('bolt')}Phát lên lưới điện quốc gia (EVN)</li><li>${ic('leaf')}Phân bón vi sinh</li></ul>
    </section>
  </div>
</div>`;
  const card = host.closest('.card'); if (card && !card.querySelector(':scope>.pw-src')) { const n = document.createElement('div'); n.className = 'pw-src'; n.textContent = 'Nguồn: FISC tự tổng hợp'; n.dataset.tidied = n.innerHTML; card.append(n); }
}

function companies() {
  const host = $('sgVcCo'); if (!host) return;
  const K = [
    ['1', 'Nguyên vật liệu đầu vào', ['SLS', 'LSS', 'KTS', 'SBT'], 'SLS, LSS, KTS: vùng mía và hiệu suất nhà máy. SBT: thêm đường thô nhập khẩu và thương mại.', 'Năng suất mía, chữ đường, giá mía', '#sg-q-caneprice'],
    ['2', 'Nhà máy sản xuất', ['SBT', 'QNS', 'SLS', 'LSS', 'KTS'], 'Cả 5 doanh nghiệp thu mua mía và ép; SBT kết hợp thêm tinh luyện đường thô.', 'Công suất thực chạy, mùa ép, giá mía', '#sg-q-crush'],
    ['3', 'Thành phẩm', ['SBT', 'QNS', 'SLS', 'LSS', 'KTS'], 'Đường RS, RE bán ra; tồn kho và mùa ép làm dòng tiền lệch thời điểm ghi nhận lợi nhuận.', 'Giá bán đường trong nước, tồn kho', '#sg-q-vnprice'],
    ['4', 'Phụ phẩm', ['QNS', 'SLS', 'LSS', 'KTS'], 'Bán đường cùng sản phẩm phụ (mật rỉ, bã mía); QNS còn có mảng thực phẩm, đồ uống nên biên hợp nhất không phải biên riêng mảng đường.', 'Sản lượng ép (lượng phụ phẩm đi theo mía)', '#sg-q-crush'],
    ['5', 'Phân phối', ['SBT'], 'SBT kết hợp phân phối đường; doanh nghiệp còn lại bán cho khách hàng công nghiệp và kênh bán lẻ. Đường nhập khẩu, đường lậu, HFCS cạnh tranh ở khâu này.', 'Cơ cấu khách hàng, đường nhập và đường lậu', '#sg-q-smuggle']];
  host.innerHTML = `<div class="sgv-co">${K.map(([n, t, cos, what, drv, a]) => `<article><header><span>${n}</span><h4>${esc(t)}</h4></header>
    <p class="sgv-tk">${cos.map(c => `<b>${c}</b>`).join('')}</p><p>${esc(what)}</p><dl><dt>Biến quyết định</dt><dd>${esc(drv)}</dd></dl><a href="${a}">Chart liên quan →</a></article>`).join('')}</div>`;
  const card = host.closest('.card'); if (card && !card.querySelector(':scope>.pw-src')) { const n = document.createElement('div'); n.className = 'pw-src'; n.textContent = 'Nguồn: BCTC, báo cáo thường niên doanh nghiệp; FISC tổng hợp'; n.dataset.tidied = n.innerHTML; card.append(n); }
}
chain(); companies();
})();
