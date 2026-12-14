/* Bia · cấu hình dashboard (tách khỏi Bán lẻ 26/11/2026). Số tài liệu có dòng trong data/beer/evidence.json. */
(() => {
const C = {navy: '#2938A8', teal: '#59C5C8', plum: '#861C52', gold: '#c29100', grey: '#6b7686', red: '#d1583f', green: '#27af95'};
const TTDB = ['VnEconomy · Luật Thuế TTĐB 2025', 'https://vneconomy.vn/thue-tieu-thu-dac-biet-ruou-va-bia-tang-den-90-vao-nam-2031.htm'];
const SAB = ['Sabeco qua DN&PL', 'https://doanhnhan.baophapluat.vn/sabeco-sab-thu-hon-2-480-ty-dong-lai-sau-thue-nua-dau-nam-2026-hoan-thanh-50-ke-hoach.html'];
// "Dữ liệu mới nhất" từng sub-tab (28/11/2026, khung chuẩn Điện): đọc kỳ cuối của chính dữ liệu đã nạp trên trang, không lấy ngày build.
// Trả 'yyyy-mm' (tháng), 'yyyy-mm-dd' (ngày) hoặc chuỗi kỳ (Q3/2026, 6T/2026, năm 2025); pkg-frame.js định dạng.
const RP = () => window.RETAIL_PUBLIC?.blocks || {};
// 11/12/2026: chuỗi Khách quốc tế trong retail-public-data ghi "nghìn lượt" nhưng 2018-01..2019-05 ở triệu lượt (1,43) còn từ 2019-06 ở nghìn lượt (1.185).
// Chuẩn hóa tại trang Bia (x1000 cho giá trị < 10 trước 2019-06, khớp bước chuẩn hóa của tab Chu kỳ); file dữ liệu dùng chung giữ nguyên.
(() => { const r = RP().macro?.series?.tourists?.records; if (Array.isArray(r)) r.forEach(x => { if (x.date < '2019-06' && x.value < 10) x.value = Math.round(x.value * 1e6) / 1e3; }); })();
const lastMonth = keys => keys.map(k => (RP().macro?.series?.[k] || RP().commodity?.series?.[k])?.records?.at(-1)?.date).filter(Boolean).sort().at(-1)?.slice(0, 7);
const bmLast = metrics => { const p = (window.BEER_MARKET?.observations || []).filter(o => metrics.includes(o.metric)).map(o => o.period).sort().at(-1); return !p ? '' : /H1$/.test(p) ? '6T/' + p.slice(0, 4) : 'năm ' + p; };
const finLast = key => { const p = window[key]?.periods?.at(-1); return p ? 'Q' + p.slice(-1) + '/' + p.slice(0, 4) : ''; };
const lastMilestone = id => { const d = (window.PKG.charts.find(c => c.id === id)?.items || []).map(x => x.d).sort().at(-1); return d ? 'mốc ' + d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; };
const valDate = () => { const V = window.COMPANY_VALUATION?.companies || {}; return (window.BEER_FIN?.companies || []).map(c => V[c.ticker]?.date).filter(Boolean).sort().at(-1) || ''; };
// Tài chính ngành › 03 Định giá: app/peer-valuation.js (data-auto) tìm #of-mt14-valuation .of-body rồi vẽ 4 chart vào đó.
const valHost = () => { const h = document.createElement('div'); h.id = 'of-mt14-valuation'; h.className = 'rf-wide'; h.innerHTML = '<div class="of-body"></div>'; return h; };
// Ô kế hoạch/kết quả SAB: kế hoạch ĐHĐCĐ (data/beer/overview/plans.json), kết quả lũy kế đọc BEER_FIN; thiếu dữ liệu thì dùng số công bố cũ.
const planTiles = () => {
  const plan = ['Kế hoạch 2026 · SAB', '28.959 / 4.937 tỷ', 'doanh thu / LNST (+8%); cổ tức 5.000 đ/cp'];
  const F = window.BEER_FIN, D = F?.data?.SAB, P = F?.periods || [];
  const last = P.at(-1), y = last?.slice(0, 4), n = Number(last?.slice(-1));
  const sum = (k, yy) => { let s = 0; for (let q = 1; q <= n; q++) { const v = D?.[k]?.[P.indexOf(yy + 'Q' + q)]; if (typeof v !== 'number') return null; s += v; } return s; };
  const f0 = v => v == null ? '—' : v.toLocaleString('vi-VN', {maximumFractionDigits: 0}), f1 = v => v.toLocaleString('vi-VN', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const sg = v => (v > 0 ? '+' : '') + f1(v);
  const rev = sum('revenue', y), rev0 = sum('revenue', String(y - 1)), gp = sum('gross', y), gp0 = sum('gross', String(y - 1)), np = sum('npat', y), np0 = sum('npat', String(y - 1)), pr = sum('npat_parent', y), pr0 = sum('npat_parent', String(y - 1));
  if (!D || [rev, rev0, gp, gp0, np, np0, pr, pr0].some(v => v == null || !v)) return [plan, ['Kết quả 9T/2026 · SAB', '3.761 tỷ LNST (gồm CĐ không kiểm soát)', '+8,9% so cùng kỳ; cổ đông mẹ 3.584 tỷ (+6,6%)'], ['Biên gộp 9T/2026 · SAB', '38%', 'cùng kỳ 35,2%; doanh thu thuần 20.029 tỷ (+5,1%)']];
  const L = n === 4 ? 'năm ' + y : n * 3 + 'T/' + y;
  return [plan,
    ['Kết quả ' + L + ' · SAB', f0(np) + ' tỷ LNST (gồm CĐ không kiểm soát)', sg((np / np0 - 1) * 100) + '% so cùng kỳ; cổ đông mẹ ' + f0(pr) + ' tỷ (' + sg((pr / pr0 - 1) * 100) + '%); so kế hoạch 4.937 tỷ: ' + f0(np / 4937 * 100) + '% (LNST gộp) hoặc ' + f0(pr / 4937 * 100) + '% (cổ đông mẹ)'],
    ['Biên gộp ' + L + ' · SAB', f0(gp / rev * 100) + '%', 'cùng kỳ ' + f1(gp0 / rev0 * 100) + '%; doanh thu thuần ' + f0(rev) + ' tỷ (' + sg((rev / rev0 - 1) * 100) + '%)']];
};
window.PKG = {
  key: 'beer', prefix: 'bia', label: 'Bia',
  wide: ['bia-01', 'bia-05', 'bia-52', 'bia-53', 'bia-60', 'bia-02', 'bia-74', 'bia-82', 'bia-77', 'bia-80'],
  kpis: [
    {spark: 'spk-beer', series: 'beer_output', unit: 'triệu lít', digits: 0},
    {spark: 'spk-iipb', series: 'iip_bev', pct: true, signed: true, note: 'IIP đồ uống so cùng kỳ', color: '#c29100'},
    {spark: 'spk-cpib', series: 'cpi_bev_yoy', pct: true, signed: true, note: 'CPI đồ uống & thuốc lá', color: '#d1583f'},
    {spark: 'spk-pe', pe: '120', label: 'Bia', peText: 'P/E SAB (đại diện ngành)'},
    // 28/11/2026: ô số sub-tab Doanh nghiệp (BCTC hợp nhất quý, cùng nguồn chart biên gộp bia-20).
    {spark: 'spk-gm-sab', cq: 'SAB', field: 'gross_margin', note: 'biên gộp SAB', color: '#c29100'},
    {spark: 'spk-gm-bhn', cq: 'BHN', field: 'gross_margin', note: 'biên gộp BHN'},
    {spark: 'spk-nm-sab', cq: 'SAB', field: 'net_margin', note: 'LNST ÷ doanh thu thuần SAB', color: '#59C5C8'},
  ],
  charts: [
    {id: 'chBeerChain', type: 'html', src: [['FinSuccess tự tổng hợp', '#rf-q-model']],
      method: 'Sơ đồ định tính, không có số liệu toàn ngành. Số nhà máy và công suất là của SAB (2023). Phân loại thương hiệu theo phân khúc là FinSuccess phân loại sơ bộ từ danh mục sản phẩm SABECO (sabeco.com.vn/2023-8), VIR "Vietnamese beer market: foreign giants in control" và báo chí ngành; chưa có chuẩn phân khúc thống nhất toàn ngành. Hình lon/chai chỉ để minh họa, không phải ảnh bao bì thật.',
      render: esc => {
        const I = {
          wheat: '<path d="M12 21V8M12 8c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4zM12 8c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4zM12 14c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4zM12 14c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4z"/>',
          box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',
          bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
          vat: '<path d="M6 4h12v3a6 6 0 0 1-12 0zM6 7v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7M10 20v2M14 20v2"/>',
          flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8"/>',
          pkg: '<path d="M5 9h14v11H5zM8 9V5h8v4M9 14h6"/>',
          tag: '<path d="M3 12V4h8l10 10-8 8zM7.5 7.5h.01"/>',
          truck: '<path d="M2 7h11v9H2zM13 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
          store: '<path d="M4 10h16l-1-5H5zM5 10v10h14V10M9 20v-5h6v5"/>',
          home: '<path d="M3 11l9-7 9 7v10H3zM9 21v-6h6v6"/>',
          glass: '<path d="M7 3h10l-1 17a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1zM7.5 9h9"/>',
          ticket: '<path d="M3 8a2 2 0 0 0 0 8v2h18v-2a2 2 0 0 1 0-8V6H3zM13 6v12"/>',
          fest: '<path d="M12 3l2 5 5 .5-4 3.5 1.5 5L12 14l-4.5 3 1.5-5-4-3.5 5-.5z"/>',
          coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a1.8 1.8 0 0 1 0 3.5h-3a1.8 1.8 0 0 0 0 3.5h4.5"/>',
          sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
          trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
          scale: '<path d="M12 3v18M5 7h14M7 7l-3 7h6zM17 7l-3 7h6zM8 21h8"/>',
          pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"/>',
          pct: '<path d="M19 5L5 19M7 8a2 2 0 1 0 0-.01M17 18a2 2 0 1 0 0-.01"/>',
          users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5a3 3 0 0 1 0 6M18 14c2 .7 3 2.5 3 5"/>',
          factory: '<path d="M3 21V11l5 3v-3l5 3V5h3v16zM3 21h18M18 21V9h3v12"/>'
        };
        const ic = (n, c = '') => `<svg class="bc-i ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
        const can = '<path d="M3 4.5Q8 2.5 13 4.5V6H3zM3 6h10v17Q8 25 3 23z"/>';
        const btl = '<path d="M6.5 2h3v6l2 3v13H4.5V11l2-3z"/>';
        const pk = (k, col) => `<svg class="bc-pk" viewBox="0 0 16 26" fill="${col}" aria-hidden="true">${k === 'can' ? can : btl}</svg>`;
        const tip = t => ` data-tip="${esc(t)}" tabindex="0"`;
        const lab = (icn, t) => `<span class="bc-lab">${ic(icn)}${t}</span>`;
        const im = '<em class="bc-o bc-imp">Nhập khẩu</em>', dm = '<em class="bc-o bc-dom">Nội địa</em>';
        const item = (icn, t, sub, o = '') => `<li>${ic(icn)}<div><b>${t}</b>${o}${sub ? `<small>${sub}</small>` : ''}</div></li>`;
        const chip = (n, own, k, col, ok) => `<span class="bc-chip${ok ? '' : ' bc-unv'}" title="${esc(ok ? 'Có nguồn báo chí/hãng nêu định vị' : 'FinSuccess phân loại sơ bộ, chưa có nguồn xác nhận')}">${pk(k, col)}<b>${n}</b><small>${own}</small></span>`;
        const tier = (cls, vn, en, brands, attrs, note) => `<div class="bc-tier ${cls}"><div class="bc-tn"><b>${vn}</b><small>${en}</small></div><div class="bc-tb"><div class="bc-chips">${brands}</div><div class="bc-at">${attrs.map(a => `<span><i>${a[0]}</i>${a[1]}</span>`).join('')}</div>${note ? `<p class="bc-tnote">${note}</p>` : ''}</div></div>`;
        const head = (n, icn, t, tp) => `<header class="bc-h bc-h${n}"${tip(tp)}><span class="bc-n">${n}</span>${ic(icn)}<b>${t}</b></header>`;
        return `<div class="bc">
  <div class="bc-grid">
    <section class="bc-col bc-c1">${head(1, 'wheat', 'Đầu vào', 'Ba nhóm chi phí đầu vào: nguyên liệu nấu bia, bao bì và năng lượng. Malt, hoa bia, men bia chủ yếu nhập khẩu từ châu Âu, Mỹ, Úc nên giá và tỷ giá đi thẳng vào giá vốn.')}
      <h5>Nguyên liệu nấu bia</h5>
      <ul class="bc-li">${item('wheat', 'Malt đại mạch, hoa bia, men bia', '', im)}${item('wheat', 'Gạo', '', dm)}${item('flask', 'Nước', '', dm)}</ul>
      <h5>Bao bì</h5>
      <ul class="bc-li">${item('pkg', 'Lon nhôm · chai thủy tinh', 'nắp chai, keg, thùng carton')}</ul>
      <h5>Năng lượng &amp; tiện ích</h5>
      <ul class="bc-li">${item('bolt', 'Điện · nhiên liệu · nước công nghiệp', '')}</ul>
      <div class="bc-tags">${lab('trend', 'Giá malt')}${lab('pkg', 'Giá nhôm')}${lab('coin', 'Tỷ giá')}${lab('bolt', 'Năng lượng')}</div>
    </section>
    <section class="bc-col bc-c2">${head(2, 'vat', 'Sản xuất', 'Nấu – lên men – đóng gói là quy trình chung. Đặc điểm kinh tế: chi phí cố định cao nên công suất sử dụng càng cao càng có lợi thế quy mô.')}
      <ol class="bc-steps">
        <li>${ic('vat')}<div><b>Nghiền, đường hóa, nấu</b><small>Malt + gạo → dịch đường</small></div></li>
        <li>${ic('flask')}<div><b>Lên men, ủ, lọc</b><small>Men bia · ủ · lọc trong</small></div></li>
        <li>${ic('pkg')}<div><b>Chiết rót, đóng gói, QC</b><small>Lon · chai · keg</small></div></li>
      </ol>
      <div class="bc-fact"><b>26 nhà máy · 2,4 tỷ lít/năm</b><small>Chỉ riêng SAB, năm 2023; không đại diện toàn ngành</small></div>
      <div class="bc-tags">${lab('factory', 'Công suất thiết kế')}${lab('trend', 'Hiệu suất sử dụng')}${lab('scale', 'Chi phí cố định, quy mô')}${lab('pin', 'Mạng lưới nhà máy')}</div>
    </section>
    <section class="bc-col bc-c3">${head(3, 'tag', 'Thương hiệu &amp; sản phẩm', 'Bản đồ phân khúc theo giá và định vị. Phân loại ở cấp dòng sản phẩm, không mặc định cả thương hiệu cùng một phân khúc. Chấm đặc: có nguồn báo chí/hãng nêu; chấm rỗng: FinSuccess phân loại sơ bộ, cần kiểm chứng.')}
      <div class="bc-tiers">
        ${tier('bc-t4', 'Siêu cao cấp', 'Super Premium', chip('Corona', 'nhập khẩu', 'btl', '#7a1f3d', 0) + chip('Stella Artois', 'nhập khẩu', 'btl', '#7a1f3d', 0), [['Giá', 'rất cao'], ['Độ phủ', 'hẹp, on-trade'], ['Định giá', 'mạnh']], 'Chưa có hãng nội địa chủ lực; chưa có số liệu quy mô.')}
        ${tier('bc-t3', 'Cao cấp', 'Premium', chip('Heineken', 'Heineken VN', 'btl', '#1d6b3a', 1) + chip('Sapporo Premium', 'Sapporo VN', 'can', '#b02a2a', 1) + chip('Budweiser', 'AB InBev', 'btl', '#c0262d', 1) + chip('Saigon Special · Export Premium', 'SAB', 'btl', '#c98a00', 0) + chip('Tiger Crystal', 'Heineken VN', 'can', '#e08a1e', 0), [['Giá', 'cao'], ['Độ phủ', 'đô thị, on-trade, siêu thị'], ['Định giá', 'tốt']], '')}
        ${tier('bc-t2', 'Trung cấp', 'Mainstream', chip('333 · Saigon Lager', 'SAB', 'can', '#c98a00', 0) + chip('Bia Hà Nội', 'BHN', 'can', '#1d2678', 0) + chip('Tiger', 'Heineken VN', 'can', '#e08a1e', 0) + chip('Larue', 'Heineken VN', 'can', '#2d8a4a', 0) + chip('Huda', 'Carlsberg VN', 'can', '#3a6fb0', 0), [['Giá', 'trung bình'], ['Độ phủ', 'toàn quốc'], ['Định giá', 'giới hạn']], 'SAB ghi nhận 97% sản lượng tiêu thụ 2023 ở phân khúc trung cấp. Một số nguồn xếp Tiger vào cao cấp; chưa thống nhất.')}
        ${tier('bc-t1', 'Phổ thông', 'Economy', chip('Bia hơi, bia tươi', 'địa phương', 'btl', '#8d96a8', 0) + chip('Lạc Việt', 'SAB', 'can', '#8d96a8', 0) + chip('Bia Việt', 'Heineken VN', 'can', '#8d96a8', 0), [['Giá', 'thấp'], ['Độ phủ', 'rất rộng'], ['Định giá', 'thấp']], '')}
      </div>
      <div class="bc-leg"><span><i class="bc-dot"></i>Có nguồn nêu định vị</span><span><i class="bc-dot bc-hol"></i>Phân loại sơ bộ, cần kiểm chứng</span><span>Hình lon/chai chỉ minh họa</span></div>
      <div class="bc-tags">${lab('tag', 'Giá bán')}${lab('users', 'Product mix')}${lab('fest', 'Marketing')}</div>
    </section>
    <section class="bc-col bc-c4">${head(4, 'truck', 'Phân phối', 'Hàng đi từ nhà máy qua nhà phân phối khu vực, đại lý bán buôn tới hai nhóm kênh. Một số hãng, điểm bán lớn có thể đi tuyến trực tiếp nên không phải sản phẩm nào cũng qua cùng hệ thống trung gian.')}
      <div class="bc-flow">
        <div class="bc-nd">${ic('factory')}<b>Nhà sản xuất</b></div>
        <span class="bc-ar" aria-hidden="true"></span>
        <div class="bc-nd">${ic('truck')}<b>Nhà phân phối khu vực · đại lý bán buôn</b></div>
        <div class="bc-dir"${tip('Tuyến trực tiếp: một số hãng và điểm bán lớn (chuỗi, khách hàng tổ chức) có thể làm việc trực tiếp, bỏ qua đại lý. Chưa có tỷ trọng công bố.')}>${ic('trend')}<span>Có thể bán trực tiếp tới một số điểm bán lớn</span></div>
        <div class="bc-chn bc-on"><h6>On-trade</h6><ul><li>${ic('glass')}Nhà hàng</li><li>${ic('glass')}Quán ăn, quán nhậu</li><li>${ic('ticket')}Bar, pub</li><li>${ic('home')}Khách sạn</li></ul></div>
        <div class="bc-chn bc-off"><h6>Off-trade</h6><ul><li>${ic('store')}Tạp hóa</li><li>${ic('store')}Siêu thị</li><li>${ic('store')}Cửa hàng tiện lợi</li><li>${ic('store')}Đại lý bán lẻ</li></ul></div>
      </div>
      <div class="bc-tags">${lab('pin', 'Độ phủ điểm bán')}${lab('pct', 'Chiết khấu thương mại')}${lab('fest', 'Marketing')}${lab('truck', 'Logistics')}${lab('box', 'Quản lý tồn kho')}</div>
    </section>
    <section class="bc-col bc-c5">${head(5, 'users', 'Tiêu dùng cuối cùng', 'Người tiêu dùng mua về nhà hoặc uống tại điểm bán. Nhu cầu chịu chi phối bởi thu nhập, mùa vụ, thời tiết, xu hướng và chính sách kiểm soát đồ uống có cồn.')}
      <ul class="bc-li">${item('home', 'Tiêu dùng tại nhà', 'mua mang về')}${item('glass', 'Ăn uống, giao lưu xã hội', '')}${item('ticket', 'Giải trí, sự kiện', '')}${item('fest', 'Lễ hội, dịp Tết', '')}</ul>
      <div class="bc-tags">${lab('coin', 'Thu nhập, sức mua')}${lab('sun', 'Mùa vụ')}${lab('sun', 'Thời tiết')}${lab('trend', 'Xu hướng')}${lab('scale', 'Kiểm soát đồ uống có cồn')}</div>
    </section>
  </div>
  <div class="bc-eco" aria-label="Yếu tố kinh tế theo khâu">
    <div class="bc-ec"><i>Đầu vào</i>Giá malt, nhôm, tỷ giá</div>
    <div class="bc-ec"><i>Sản xuất</i>Công suất, chi phí cố định</div>
    <div class="bc-ec"><i>Thương hiệu</i>Giá bán, product mix, marketing</div>
    <div class="bc-ec"><i>Phân phối</i>Chiết khấu, độ phủ, logistics</div>
    <div class="bc-ec"><i>Tiêu dùng</i>Sức mua, mùa vụ, chính sách</div>
  </div>
  <div class="bc-pol"${tip('Thuế tiêu thụ đặc biệt tác động tới giá bán, nhu cầu và hiệu quả kinh doanh của toàn chuỗi; xem lộ trình tại tab Chính sách.')}>${ic('pct')}<b>Thuế tiêu thụ đặc biệt</b><span>chi phối giá bán, nhu cầu và hiệu quả kinh doanh xuyên suốt chuỗi</span></div>
</div>`;
      }},
    {id: 'chBeerSabSeg', type: 'html', src: [['FinSuccess tự tổng hợp', '#rf-q-model']],
      method: 'Cơ cấu tiêu thụ bia theo phân khúc của SAB năm 2023 (chỉ của SAB, không đại diện toàn ngành). Chuyển từ sơ đồ chuỗi giá trị, giữ nguyên số liệu gốc.',
      render: esc => `<div class="dc-pie-w"><div class="dc-pie" role="img" aria-label="Phân khúc trung cấp 97%, phân khúc cao cấp 3%" style="background:conic-gradient(#C9CDD6 0 3%, #1D2678 3% 100%)"></div>
        <ul class="dc-leg dc-leg-v"><li><i style="background:#1D2678"></i>Phân khúc trung cấp <b>97%</b></li><li><i style="background:#C9CDD6"></i>Phân khúc cao cấp <b>3%</b></li></ul></div>`},
    {id: 'chBeerModels', type: 'models', items: [
      ['Hãng bia lớn, thương hiệu toàn quốc', 'SAB · BHN', 'Bia Sài Gòn, 333 (SAB); Bia Hà Nội (BHN); bán qua đại lý cấp 1 tới nhà hàng, tạp hóa, siêu thị', 'Giá malt, nhôm; thuế TTĐB; giá bán và sản lượng; chi phí bán hàng, quảng cáo', [['#rf-q-output', 'Sản lượng'], ['?sub=policy#mt2', 'Thuế TTĐB'], ['#rf-q-gm', 'Biên gộp']]],
      ['Nhà máy bia vùng', 'SMB · HAD', 'Sản xuất bia theo nhãn của hãng lớn (Bia Sài Gòn, Bia Hà Nội) cho thị trường miền Trung, miền Bắc', 'Sản lượng đặt hàng từ hãng, giá gia công, chi phí nguyên liệu', [['#rf-q-gm', 'Biên gộp'], ['#rf-q-rev', 'Doanh thu, lợi nhuận']]]],
      src: [['BCTC và báo cáo thường niên doanh nghiệp', '#rf-q-compare']]},
    {id: 'chBeer', type: 'series', base: 'beer_output', series: [['Bia', 'beer_output', C.gold, 'bar']], unit: 'triệu lít', tableUnit: 'triệu lít', digits: 0, table: 'tbl-beer', src: ['nso'],
      method: 'Sản lượng sản xuất công nghiệp toàn ngành (NSO), không phải sản lượng bán ra của SAB hay BHN.',
      insight: ({S, yoyAt, ytdYo, nf, signed, mon}) => { const rs = S('beer_output'), l = rs.at(-1); return `${mon(l.date)}: ${nf(l.value, 0)} triệu lít, ${signed(yoyAt(rs, l), 1)}% so cùng kỳ (lũy kế ${signed(ytdYo(rs), 1)}%). Đây là sản lượng sản xuất; DSC và Heineken cảnh báo nhà phân phối tích hàng trước mốc thuế TTĐB 1/1/2027, nên sản lượng cuối năm chưa chắc là cầu tiêu dùng.`; }},
    {id: 'chBeerIip', type: 'series', base: 'iip_bev', series: [['IIP sản xuất đồ uống', 'iip_bev', C.gold, 'line', 'raw'], ['IIP chế biến thực phẩm', 'iip_food', C.navy, 'line', 'raw']], unit: '%', digits: 1, zeroBase: false, table: 'tbl-beer-iip', src: ['nso'],
      method: 'Chỉ số sản xuất công nghiệp, % so cùng kỳ (NSO). Đồ uống gồm bia, nước giải khát, rượu.',
      insight: ({S, nf, signed, mon}) => { const b = S('iip_bev').at(-1), f = S('iip_food').at(-1); return b ? `${mon(b.date)}: IIP đồ uống ${signed(b.value, 1)}%${f ? `, thực phẩm ${signed(f.value, 1)}%` : ''} so cùng kỳ. IIP đo sản lượng sản xuất, không phải doanh thu; nhóm đồ uống gồm cả nước giải khát và rượu nên không thuần bia.` : ''; }},
    {id: 'chBeerCpi', type: 'series', base: 'cpi_bev_yoy', series: [['CPI đồ uống & thuốc lá', 'cpi_bev_yoy', C.red, 'line', 'raw'], ['CPI chung', 'cpi_yoy', C.navy, 'line', 'raw']], unit: '%', digits: 1, zeroBase: true, table: 'tbl-beer-cpi', src: ['nso'],
      method: 'CPI so cùng kỳ (NSO). Nhóm đồ uống & thuốc lá là chỉ báo gián tiếp của giá bán bia, gồm cả hàng khác.',
      insight: ({S, nf, signed, mon}) => { const a = S('cpi_bev_yoy').at(-1), g = S('cpi_yoy').at(-1); return a && g ? `${mon(a.date)}: CPI đồ uống và thuốc lá ${signed(a.value, 1)}%, CPI chung ${signed(g.value, 1)}% so cùng kỳ. Nhóm lẫn thuốc lá và chưa có giá bia riêng, nên chênh lệch này chưa chứng minh doanh nghiệp bia chuyển được thuế vào giá.` : ''; }},
    {id: 'chBeerTourist', type: 'series', base: 'tourists', series: [['Khách quốc tế', 'tourists', C.teal, 'bar', 'raw', 1000]], unit: 'triệu lượt', tableUnit: 'triệu lượt', digits: 2, table: 'tbl-beer-tourist', src: ['nso'],
      method: 'Tổng khách quốc tế đến Việt Nam (NSO). Chỉ báo cầu cho kênh nhà hàng, quán (on-trade).',
      insight: ({S, yoyAt, nf, signed, mon}) => { const rs = S('tourists'), l = rs.at(-1); return l ? `${mon(l.date)}: ${nf(l.value / 1000, 2)} triệu lượt khách quốc tế, ${signed(yoyAt(rs, l), 1)}% so cùng kỳ. Liên hệ với cầu bia qua kênh nhà hàng, quán là giả thuyết; trang chưa có số bán theo kênh để kiểm.` : ''; }},
    {id: 'chBeerGM', type: 'margin', quarters: 23, syms: [['SAB', C.gold], ['BHN', C.navy], ['SMB', C.teal], ['HAD', C.plum]], table: 'tbl-beer-gm', src: ['cq'],
      method: 'Biên = lãi gộp (lãi ròng) ÷ doanh thu thuần, BCTC hợp nhất quý từng mã. Doanh thu bia thường đã trừ thuế TTĐB.',
      insight: ({cq, D, nf, signed}) => { const q = D?.quarters?.length - 1, s = cq('SAB')?.gross_margin, b = cq('BHN')?.gross_margin; if (!s || !(s[q] != null)) return ''; return `${D.quarters[q]}: biên gộp SAB ${nf(s[q], 1)}% (${signed(s[q] - s[q - 4], 1)} điểm % so cùng quý)${b?.[q] != null ? `, BHN ${nf(b[q], 1)}% (${signed(b[q] - b[q - 4], 1)} điểm %)` : ''}. Dữ liệu chưa tách phần do giá bán, giá vốn hay cơ cấu sản phẩm.`; }},
    {id: 'chBeerRev', type: 'revenue', quarters: 23, syms: [['SAB', C.gold], ['BHN', C.navy], ['SMB', C.teal], ['HAD', C.plum]], table: 'tbl-beer-rev', src: ['cq'],
      method: 'BCTC hợp nhất quý từng mã, đặt cạnh nhau, không cộng (các mã có quan hệ sở hữu, sản xuất theo nhãn của nhau).',
      insight: ({cq, D, nf, signed}) => { const q = D?.quarters?.length - 1, r = cq('SAB')?.revenue, n = cq('SAB')?.net_income; if (!r || !n || r[q] == null || n[q] == null || !r[q - 4] || !n[q - 4]) return ''; const gr = (r[q] / r[q - 4] - 1) * 100, gn = (n[q] / n[q - 4] - 1) * 100; return `${D.quarters[q]}: doanh thu SAB ${signed(gr, 1)}%, lợi nhuận sau thuế ${signed(gn, 1)}% so cùng quý. Hai tốc độ lệch nhau nghĩa là lợi nhuận không chỉ đi theo doanh thu (chi phí bán hàng, thu nhập khác).`; }},
    {id: 'chSinTax', type: 'bars', categories: ['2026', '2027', '2028', '2029', '2030', '2031'], series: [['Bia', [65, 70, 75, 80, 85, 90], C.gold]], unit: '%', digits: 0, src: [TTDB], period: '2026–2031',
      method: 'Thuế suất theo Luật Thuế TTĐB 2025 (hiệu lực 1/1/2026): bia 65% năm 2026, tăng 5 điểm %/năm đến 90% năm 2031. Thuế TTĐB tính trên giá bán của cơ sở sản xuất, nên giá bán lẻ cuối cùng tăng ít hơn mức tăng thuế suất.',
      insight: 'Mỗi bậc thuế buộc chọn giữa tăng giá (rủi ro sản lượng) và giữ giá (rủi ro biên); trang chưa có số sau bậc 70%.'},
    {id: 'beerTimeline', type: 'timeline', items: [
      {d: '2026-01-01', name: 'Luật Thuế TTĐB 2025', st: 'Đã ban hành', what: 'Bia 65% năm 2026, +5 điểm %/năm đến 90% năm 2031', who: 'SAB · BHN · SMB · HAD', v: 'Giá bán, sản lượng, biên gộp', url: TTDB[1]},
      {d: '2026-01-01', name: 'Lương tối thiểu vùng (NĐ 293/2025)', st: 'Đã ban hành', what: '+7,2%; vùng I 5.310.000 đ/tháng', who: 'Cả ngành', v: 'Sức mua · chi phí nhân công', url: 'https://nhadautu.vn/chinh-thuc-tang-luong-toi-thieu-vung-tu-1-1-2026-d100632.html'},
      {d: '2026-12-31', label: 'hết 31/12/2026', name: 'Hết giảm 2% VAT (NQ Quốc hội 17/6/2025)', st: 'Đã ban hành', what: 'Từ 1/1/2027 nhiều hàng hóa, dịch vụ trở lại 10%; bia chịu thuế TTĐB không thuộc diện giảm nên VAT bia giữ 10%', who: 'Không áp dụng cho bia', v: 'Không đổi với bia', url: 'https://baodauthau.vn/quoc-hoi-thong-qua-giam-2-thue-vat-voi-nhieu-hang-hoa-dich-vu-den-het-nam-2026-post180339.html'},
      {d: '2027-01-01', name: 'Thuế TTĐB bia bậc 70%', st: 'Đã ban hành', what: 'Bậc thứ hai của lộ trình (65% → 70%)', who: 'SAB · BHN · SMB · HAD', v: 'Giá bán, sản lượng quý I/2027', url: TTDB[1]}],
      method: 'Mốc là ngày hiệu lực; "hết 31/12/2026" là ngày cuối còn hiệu lực.'},
    {id: 'chBeerPE', type: 'val', ids: [['120', 'SAB (đại diện ngành)', C.gold]], table: 'tbl-beer-pe', src: ['vnd'],
      method: 'Rổ "Bia" của VNDirect chỉ gồm SAB (khoảng 85% vốn hóa rổ trong backtest định giá), nên đây là P/E của một mã, không phải trung bình ngành. P/E = vốn hóa ÷ lợi nhuận 4 quý. Vẽ mỗi 5 phiên; chuỗi trong chart từ 2024, lịch sử từ 2018 ở tab Tài chính ngành › Định giá.',
      insight: ({V, nf, short}) => { const s = V?.companies?.SAB; return s?.pe != null && s?.median5?.pe != null ? `P/E SAB ${nf(s.pe, 1)}x (${short(s.date)}), trung vị 5 năm ${nf(s.median5.pe, 1)}x. Đây là P/E trailing của một mã; giá cổ phiếu và định giá chưa phải bằng chứng về lợi nhuận tương lai, và trang chưa có P/E dự phóng.` : ''; }},
    {id: 'chBeerPlan', type: 'tiles', get items() { return planTiles(); },
      // 11/12/2026: ô kết quả đọc BEER_FIN (BCTC hợp nhất quý), không nhập tay; LNST gồm lợi ích cổ đông không kiểm soát, kèm số cổ đông mẹ.
      src: [SAB, ['CafeF', 'https://cafef.vn/sabeco-lai-3761-ty-dong-sau-9-thang-tam-ung-co-tuc-tien-mat-30-188261030165655227.chn']], method: 'Kế hoạch là số ĐHĐCĐ công bố; SAB có hai số kế hoạch 2026 lệch nhau giữa các báo, và cơ sở của số 4.937 tỷ (hợp nhất hay cổ đông mẹ) không được nêu. Kết quả lũy kế tính từ BCTC hợp nhất quý (WiData); LNST là số gồm lợi ích cổ đông không kiểm soát, cổ đông mẹ ghi riêng.'},
  ],
  sourceManual: [[/^Chuỗi giá trị ngành bia/, 'FinSuccess tổng hợp']],
  topics: {'bia-t1': ['Giá bán, sản lượng bia; biên gộp SAB, BHN', 'Giá bán lẻ bia tháng 1/2027, sản lượng tháng 1–2, IIP đồ uống', [['?sub=policy#mt2', 'Lộ trình thuế suất'], ['#rf-q-output', 'Sản lượng bia'], ['#rf-q-gm', 'Biên gộp']]]},
  // 28/11/2026 (khung chuẩn Điện, DASHBOARD_WORKFLOW §42): link cũ của bố cục 6 sub-tab (Tác động tới doanh nghiệp, Biên lợi nhuận gộp thành 04 Doanh nghiệp).
  alias: {mt6: ['mt14', 'listed'], mt9: ['mt14', 'sector']},
  section: {tax: ['mt2', 'policy'], demand: ['mt2', 'all'], margin: ['mt2', 'firm', 'rf-q-gm'], impact: ['mt2', 'firm'], valuation: ['mt14', 'valuation'], pe: ['mt14', 'listed', 'rf-q-pe']},
  subAlias: {'mt2/impact': ['mt2', 'firm'], 'mt2/margin': ['mt2', 'firm'], 'mt14/pe': ['mt14', 'listed']},
  tree: {
    mt1: {title: 'Tổng quan ngành', subs: [
      {k: 'map', t: 'Bản đồ ngành', sub: 'Malt, gạo → nhà máy → kênh bán', d: 'Malt, nhôm → nấu bia → kênh nhà hàng, siêu thị → biên sau thuế TTĐB.', items: [
        {q: 'Bia đi qua những khâu nào trước khi thành lợi nhuận?', id: 'rf-q-map', take: ['bia-01']}]},
      {k: 'model', t: 'Mô hình kiếm tiền', sub: 'Hãng toàn quốc · nhà máy vùng', d: 'Hãng bia lớn và nhà máy vùng kiếm tiền khác nhau thế nào.', items: [
        {q: 'Mỗi nhóm kiếm tiền từ đâu, biến nào quyết định biên?', id: 'rf-q-model', take: ['bia-05']}]},
      {k: 'thesis', t: 'Luận điểm đầu tư', sub: 'Kênh, thị phần, bao bì, thuế', d: 'Kênh tiêu thụ, thị phần, cơ cấu sản phẩm và thuế đi vào sản lượng, biên lợi nhuận doanh nghiệp thế nào.', items: [
        {q: 'Luận điểm chính về ngành bia là gì, cần kiểm gì tiếp?', id: 'rf-q-thesis', take: ['bia-02']}]},
    ]},
    // Bức tranh ngành: 01 Toàn ngành → từng khâu (kênh & bao bì, thị phần, doanh nghiệp) → Chính sách cuối. Ngày dữ liệu đọc kỳ cuối của chính chuỗi trong sub-tab.
    mt2: {title: 'Bức tranh ngành', subs: [
      {k: 'all', t: 'Toàn ngành', d: 'Ngành bia đang sản xuất và bán nhiều hơn hay ít hơn? Sản lượng, chỉ số sản xuất, giá đồ uống và khách quốc tế.', kpis: ['spk-beer', 'spk-iipb', 'spk-cpib', 'spk-pe'],
        asof: () => lastMonth(['beer_output', 'iip_bev', 'cpi_bev_yoy', 'tourists']), items: [
        {q: 'Sản lượng bia đang tăng hay giảm?', id: 'rf-q-output', meta: '<b>sản lượng sản xuất</b> (NSO) toàn ngành · bảng nhiệt % so cùng kỳ · chỉ số sản xuất IIP', main: ['bia-10'], sup: ['bia-11'], more: ['.fsv-heat']},
        {q: 'Giá đồ uống có tăng nhanh hơn giá chung?', id: 'rf-q-demand', meta: 'CPI % so cùng kỳ (NSO) · nhóm đồ uống & thuốc lá là chỉ báo gián tiếp của giá bia', take: ['bia-12']},
        {q: 'Khách quốc tế đang kéo cầu kênh nhà hàng, quán lên hay xuống?', id: 'rf-q-tourist', meta: 'triệu lượt · theo tháng (NSO)', take: ['bia-13']}]},
      // 02/12/2026: Bia/app/beer-input.js điền (giá malt, lúa mạch, nhôm, gạo, tỷ giá → giá vốn → biên).
      {k: 'input', t: 'Đầu vào', d: 'Giá malt, lúa mạch, nhôm lon, gạo, tỷ giá và cơ cấu giá vốn đi vào biên gộp thế nào.', items: []},
      {k: 'channel', t: 'Kênh tiêu thụ', d: 'Bia lon tăng nhanh hơn bia chai, bia hơi bao nhiêu, và người tiêu dùng chuyển từ uống tại chỗ sang mua mang về tới đâu?', kpis: ['spk-off', 'spk-offchg', 'spk-offcagr', 'spk-oncagr'],
        asof: () => bmLast(['production', 'volume']),
        flow: [['prod', 'Sản xuất', 'Bia lon, bia chai, bia hơi'], ['out', 'Đầu ra', 'Uống tại chỗ hay mua mang về'], ['why', 'Kiểm cơ chế', 'Mang về tăng thật hay tại chỗ giảm']], items: [
        {stage: 'prod'},
        {q: 'Bia lon đang tăng nhanh hơn bia chai và bia hơi bao nhiêu?', id: 'rf-q-pack', meta: '<b>sản lượng sản xuất</b> theo chủng loại, lũy kế 6 tháng · không phải tiêu thụ', main: ['bia-74'], sup: ['bia-75'], more: ['bia-76']},
        {stage: 'out'},
        {q: 'Người tiêu dùng chuyển từ uống tại chỗ sang mua mang về tới đâu?', id: 'rf-q-channel', meta: '% và triệu lít · sản lượng tiêu thụ theo kênh, Euromonitor', main: ['bia-70'], sup: ['bia-71']}]},
      // 02/12/2026: Bia/app/beer-demand.js điền.
      {k: 'market', t: 'Thị trường', d: 'Tổng tiêu thụ, bình quân đầu người, phân khúc giá, vùng miền và xuất nhập khẩu bia.', items: []},
      {k: 'share', t: 'Thị phần', d: 'Hãng nào đang giành, hãng nào đang mất thị phần, ở toàn thị trường, ở kênh mua mang về và theo thương hiệu.', kpis: ['spk-cr2', 'spk-cr4', 'spk-gap', 'spk-offsab'],
        asof: () => bmLast(['company_share', 'brand_share']),
        flow: [['all', 'Toàn thị trường', 'Thị phần theo chủ sở hữu thương hiệu'], ['off', 'Kênh mang về', 'Vị thế Sabeco ở siêu thị, tạp hóa'], ['brand', 'Thương hiệu', 'Nhãn đang lên, nhãn đi xuống']], items: [
        {stage: 'all'},
        {q: 'Hãng bia nào đang giành hoặc mất thị phần?', id: 'rf-q-share', meta: '% sản lượng toàn thị trường, theo chủ sở hữu thương hiệu', main: ['bia-77'], sup: [], more: ['bia-79']},
        {stage: 'off'},
        {q: 'Ở kênh mua mang về, Sabeco mất vị thế đến đâu?', id: 'rf-q-offshare', meta: 'chỉ hai mốc có số · không nội suy năm giữa', main: ['bia-80'], sup: []},
        {stage: 'brand'},
        {q: 'Thương hiệu nào đang lên, thương hiệu nào đi xuống?', id: 'rf-q-brand', meta: '% sản lượng toàn thị trường theo thương hiệu', main: ['bia-84'], sup: ['bia-82'], more: ['bia-83']}]},
      // 28/11/2026: gộp hai sub-tab một câu hỏi (Tác động tới doanh nghiệp, Biên lợi nhuận) thành một khâu Doanh nghiệp; ô số biên đọc COMPANY_QUARTERLY như chart bia-20.
      {k: 'firm', t: 'Doanh nghiệp', d: 'Thị phần và kênh đi vào sản lượng, doanh thu của SAB, BHN thế nào, và biên gộp từng hãng đang mở rộng hay thu hẹp?', kpis: ['spk-gm-sab', 'spk-gm-bhn', 'spk-nm-sab'],
        asof: () => window.COMPANY_QUARTERLY?.quarters?.at(-1),
        flow: [['margin', 'Đầu ra', 'Biên gộp, biên ròng từng hãng']], items: [
        {stage: 'margin'},
        {q: 'Biên gộp từng doanh nghiệp đang mở rộng hay thu hẹp?', id: 'rf-q-gm', meta: '% · BCTC hợp nhất quý từng mã', take: ['bia-20']}]},
      // 02/12/2026: Policy Monitor (app/policy-monitor.js + app/beer-policy.js, database data/beer/policy/*.json).
      {k: 'policy', t: 'Chính sách', d: 'Cơ chế chính sách → thông số điều tiết → phạm vi áp dụng → lộ trình hiệu lực. Bấm một nhóm ở 7.1 để lọc cả tab.', items: [{html: () => { const h = document.createElement('div'); h.id = 'rf-pm-root'; h.className = 'rf-wide'; return h; }}]},
    ]},
    // 28/11/2026 (khung chuẩn Điện/Chăn nuôi): 01 Tài chính ngành = chỉ số cộng gộp BCTC quý (app/beer-finance.js, window.BEER_FIN từ scripts/build_beer_financials.py)
    // · 02 Doanh nghiệp niêm yết = từng mã, P/E rổ cuối cùng · 03 Định giá = app/peer-valuation.js gắn vào #of-mt14-valuation.
    mt14: {title: 'Tài chính ngành', subs: [
      {k: 'sector', t: 'Tài chính ngành', d: 'Kết quả kinh doanh, biên, CAPEX, vốn lưu động, nợ vay và tỷ suất sinh lời cộng gộp từ BCTC hợp nhất quý của 12 mã bia niêm yết (loại trùng công ty mẹ – con).',
        asof: () => finLast('BEER_FIN'), items: [{html: () => { const h = document.createElement('div'); h.id = 'bia-fin-root'; h.className = 'bia-fin-host rf-wide'; return h; }}]},
      {k: 'listed', t: 'Doanh nghiệp niêm yết', d: 'Doanh thu, lợi nhuận từng mã; bảng so sánh, kế hoạch và kết quả 2026; định giá rổ bia.', asof: () => window.COMPANY_QUARTERLY?.quarters?.at(-1), items: [
        {q: 'Doanh thu và lợi nhuận từng doanh nghiệp đi thế nào?', id: 'rf-q-rev', meta: 'nghìn tỷ đồng · hợp nhất quý từng mã, không cộng', take: ['bia-06']},
        {q: 'Doanh nghiệp nào sinh lời tốt hơn, định giá ra sao?', id: 'rf-q-compare', meta: 'số quý, lũy kế hoặc cả năm theo bộ chọn kỳ', take: ['.financial-comparison']},
        {q: 'Doanh nghiệp đã đi được bao nhiêu so với kế hoạch 2026?', id: 'rf-q-plan', take: ['bia-60']},
        {q: 'Thị trường định giá cổ phiếu bia ở mức nào?', id: 'rf-q-pe', meta: 'lần · rổ "Bia" VNDirect (SAB)', take: ['bia-03']}]},
      {k: 'valuation', t: 'Định giá', d: 'P/B so với ROE, biên gộp so với ROE, lợi suất lợi nhuận và bội số dòng tiền giữa các mã bia.', asof: () => valDate(), items: [
        {q: 'Mã bia nào đang rẻ hay đắt so với khả năng sinh lời?', id: 'rf-q-val', meta: 'P/E, P/B theo phiên (VNDirect) · số tài chính TTM từ BCTC hợp nhất quý', after: valHost}]},
    ]},
  },
};
})();
