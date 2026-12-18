/* Chăn nuôi · cấu hình dashboard (tách khỏi Nông nghiệp & thực phẩm 26/11/2026). Dữ liệu tháng đọc window.AGRI_PUBLIC
   (scripts/build_sector_public.py: heo hơi WiData, ngô và khô đậu IMF/FRED, thức ăn NSO, nhập khẩu Hải quan, tỷ giá NHNN, P/E rổ VNDirect).
   Số tài liệu có dòng trong data/agri/evidence.json (đã dùng ở trang Nông nghiệp trước khi tách). */
(() => {
const C = {navy: '#2938A8', teal: '#59C5C8', plum: '#861C52', gold: '#c29100', grey: '#6b7686', red: '#d1583f', green: '#27af95'};
const CAFEF_DBC = ['CafeF – Dabaco quý II/2026', 'https://cafef.vn/gia-lon-hoi-giam-keo-lai-rong-quy-ii-2026-cua-dabaco-di-lui-43-188260731094501651.chn'];
const TCCT_BAF = ['Tạp chí Công Thương – BAF 6T/2026', 'https://tapchicongthuong.vn/baf-tang-61--san-luong-heo-6-thang-dau-nam-2026--day-manh-dau-tu-cho-chu-ky-tang-truong-moi-538213.htm'];
const KH_BAF = ['Thị trường Tài chính Tiền tệ – KH 2026 BAF', 'https://thitruongtaichinhtiente.vn/baf-dat-muc-tieu-lai-793-ty-dong-nam-2026-tang-toc-chan-nuoi-cong-nghe-cao-82530.html'];
const MA_HAG = ['MekongAsean – HAG 6T/2026', 'https://mekongasean.vn/hagl-bam-sat-ke-hoach-loi-nhuan-ky-luc-nho-duoc-mien-lai-trai-phieu-57803.html'];
// 28/11/2026 (khung chuẩn Điện): đọc dữ liệu trên trang cho ô số mới và "Dữ liệu mới nhất" của từng sub-tab (gọi lúc dựng khung, sau khi data/*.js đã nạp).
const LD = () => window.LIVESTOCK_DATA || {}, LO = ind => (LD().evidence?.observations || []).filter(o => o.indicator === ind);
const AP = k => { const b = window.AGRI_PUBLIC?.blocks || {}; return b.macro?.series?.[k]?.records || b.commodity?.series?.[k]?.records || []; };
const latest = a => a.filter(Boolean).sort().at(-1) || null;  // 'yyyy-mm' và 'yyyy-mm-dd' so được theo chuỗi
const lastM = rs => rs.at(-1)?.date?.slice(0, 7), lastP = pts => (pts || []).at(-1)?.[0];
const pLab = p => /^\d{4}-\d{2}$/.test(p) ? 'T' + Number(p.slice(5)) + '/' + p.slice(0, 4) : /^\d{4}-\d+M$/.test(p) ? p.slice(5).replace('M', 'T') + '/' + p.slice(0, 4) : /^\d{4}-Q\d$/.test(p) ? p.slice(5) + '/' + p.slice(0, 4) : p;
const nf1 = (v, d) => v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}), sgn = (v, d = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + nf1(Math.abs(v), d);
const TIMELINE = [
  {d: '2025-03-31', name: 'NĐ 73/2025: thuế nhập khẩu MFN ngô, khô đậu về 0%', st: 'Đã ban hành', what: 'Ngô hạt 2% → 0%; khô dầu đậu tương 1–2% → 0%', who: 'DBC · BAF · HAG', v: 'Giá thức ăn chăn nuôi, giá thành heo', url: 'https://tapchicongthuong.vn/giam-thue-nhap-khau-mot-so-mat-hang-tu-31-3-2025-138889.htm'},
  {d: '2026-02-28', label: '2T/2026', name: 'Dịch tả heo châu Phi (ASF)', st: 'Sự kiện', what: '225 ổ dịch tại 23 tỉnh, khoảng 12.700 con phải tiêu hủy trong 2 tháng đầu năm', who: 'DBC · BAF · HAG', v: 'Đàn heo, nguồn cung, chi phí phòng dịch', url: 'https://www.sggp.org.vn/2-thang-dau-nam-2026-ca-nuoc-co-gan-12700-con-heo-chet-buoc-tieu-huy-vi-dich-post840883.html'},
  {d: '2026-12-18', label: 'Năm 2026', name: 'Dịch bệnh năm 2026: ASF giảm, lở mồm long móng tăng', st: 'Sự kiện', what: 'Ổ dịch ASF năm 2026 giảm 40%, heo tiêu hủy giảm 83%; ổ dịch lở mồm long móng tăng 70%, viêm da nổi cục tăng 34% (Hội Chăn nuôi Việt Nam, 18/12/2026)', who: 'DBC · BAF · HAG', v: 'Đàn heo, nguồn cung, chi phí phòng dịch', url: 'https://nhachannuoi.vn/gia-heo-hoi-ngay-18-12-mien-bac-tang-len-53-000-dong-kg-ba-mien-phan-hoa/'}];
const ASOF = {
  // Thức ăn: giá ngô, khô đậu (World Bank tháng), nhập khẩu nguyên liệu (Hải quan tháng), sản lượng thức ăn (NSO tháng).
  feed: () => latest([...['maize', 'soymeal', 'soybeans', 'wheat'].map(k => lastP(LD().pinksheet?.series?.[k]?.points)), ...Object.values(LD().feed_trade?.series || {}).map(lastP), lastM(AP('feed'))]),
  // Chăn nuôi heo: giá heo theo ngày (Báo Hà Tĩnh), heo hơi WiData, tổng đàn, xuất chuồng, thịt nhập khẩu (tháng/quý).
  heo: () => latest([...Object.values(LD().hog?.series || {}).map(x => lastP(x.points)), AP('hog').at(-1)?.date, ...['herd_pig_yoy', 'imp_hs0203_t'].map(i => latest(LO(i).map(o => o.period).filter(p => /^\d{4}-\d\d$/.test(p))))]),
  // Chính sách: mốc mới nhất trên dòng thời gian (nhãn kỳ nếu mốc là kỳ số liệu).
  policy: () => window.LIVESTOCK_POLICY?.as_of || (() => { const t = TIMELINE.slice().sort((a, b) => a.d < b.d ? -1 : 1).at(-1); return t ? (t.label || t.d) : null; })(),
};
// 08/12/2026 (rà soát): giữ link cũ tới câu hỏi đã bỏ (#rf-q-feed-cost, #rf-q-asf, #rf-q-pe) bằng mốc neo trong câu hỏi thay thế.
const anchor = id => () => { const s = document.createElement('span'); s.id = id; s.className = 'rf-anchor'; s.setAttribute('aria-hidden', 'true'); return s; };
window.PKG = {
  key: 'livestock', prefix: 'cn', label: 'Chăn nuôi', dataVar: 'AGRI_PUBLIC',
  ticker: {commodity: ['hog', 'corn', 'soymeal'], ratio: ['240', '235']},
  // 28/11/2026 (người dùng yêu cầu): khung 4 tab theo trang Điện — Tổng quan ngành · Bức tranh ngành · Tài chính ngành · Chủ đề nóng.
  // Bức tranh ngành chia sub-tab theo khâu sản phẩm (01 Thức ăn chăn nuôi · 02 Chăn nuôi heo), mỗi sub-tab có luồng Đầu vào → Sản xuất → Đầu ra;
  // nội dung không thuộc luồng (bản đồ, mô hình kinh doanh, mốc chính sách) về Tổng quan. Bỏ tab Chi phí & biên (#mt11) và Doanh nghiệp (#mt14 đổi tên).
  routes: [['mt1', 'Tổng quan ngành'], ['mt2', 'Bức tranh ngành'], ['mt14', 'Tài chính ngành'], ['mt7', 'Chủ đề nóng']],
  wide: ['cn-01', 'cn-05', 'cn-h1', 'cn-h6', 'cn-h7', 'cn-30', 'cn-21h', 'cn-22h', 'cn-52', 'cn-60', 'cn-d1', 'cn-41', 'cn-f1', 'cn-10', 'cn-h2', 'cn-12', 'cn-11', 'cn-f5', 'cn-h9', 'cn-h10'],
  kpis: [
    // 11/12/2026: ghi ngày phiên khi tháng chưa hết (trước đây ghi "T12/26" và so với giá cuối tháng năm trước như số cả tháng).
    {spark: 'spk-hog', calc: () => { const rs = AP('hog').filter(r => Number.isFinite(r.value)), l = rs.at(-1); if (!l) return null;
      const ym = l.date.slice(0, 7), partial = ym >= new Date().toISOString().slice(0, 7), p = rs.find(r => r.date.slice(0, 7) === (Number(ym.slice(0, 4)) - 1) + ym.slice(4));
      return {value: nf1(l.value, 1), unit: 'nghìn đ/kg', sub: partial ? 'phiên ' + l.date.slice(8, 10) + '/' + l.date.slice(5, 7) + '/' + l.date.slice(0, 4) + ' (tháng chưa hết) · WiData' : pLab(ym) + ' · giá cuối tháng · WiData',
        delta: p ? sgn((l.value / p.value - 1) * 100, 0) + '% so giá cuối ' + pLab(p.date.slice(0, 7)) : '', spark: rs.slice(-12).map(r => r.value), color: C.red}; }},
    {spark: 'spk-feed', series: 'feed', unit: 'nghìn tấn', digits: 0},
    // 11/12/2026: đổi từ IMF/FRED (AGRI_PUBLIC) sang World Bank Pink Sheet để cùng nguồn với chart cn-h2 và chỉ báo khô đậu ở tab Chu kỳ (hai nguồn lệch: T10/2026 IMF 488 vs Pink Sheet 453).
    {spark: 'spk-soy', calc: () => { const pts = LD().pinksheet?.series?.soymeal?.points || [], l = pts.at(-1); if (!l) return null;
      const p = pts.find(x => x[0] === (Number(l[0].slice(0, 4)) - 1) + l[0].slice(4));
      return {value: nf1(l[1], 0), unit: 'USD/tấn', sub: pLab(l[0]) + ' · World Bank Pink Sheet', delta: p ? sgn((l[1] / p[1] - 1) * 100, 0) + '% so cùng kỳ' : '', spark: pts.slice(-12).map(x => x[1]), color: C.green}; }},
    {spark: 'spk-pe', pe: '240', label: 'Chăn nuôi'},
    // 28/11/2026: hai ô số sub-tab Chăn nuôi heo, cùng số NSO với chart cn-21h, cn-22h (LIVESTOCK_DATA.evidence).
    {spark: 'spk-herd', calc: () => { const rs = LO('herd_pig_yoy').sort((a, b) => a.period < b.period ? -1 : 1), l = rs.at(-1); if (!l) return null;
      const p = rs.find(o => o.period === (Number(l.period.slice(0, 4)) - 1) + l.period.slice(4));
      const have = new Set(rs.map(o => o.period)), miss = []; for (let m = rs[0].period; m <= l.period; m = m.slice(5) === '12' ? (Number(m.slice(0, 4)) + 1) + '-01' : m.slice(0, 5) + String(Number(m.slice(5)) + 1).padStart(2, '0')) if (!have.has(m)) miss.push(pLab(m));
      return {value: sgn(l.value) + '%', sub: pLab(l.period) + ' · NSO ước tính, số tồn cuối tháng' + (miss.length ? ' · NSO không công bố ' + miss.join(', ') : ''), delta: p ? 'cùng tháng năm trước ' + sgn(p.value) + '%' : '', spark: rs.slice(-12).map(o => o.value), color: C.navy}; }},
    {spark: 'spk-pigout', calc: () => { const cum = LO('pig_output').filter(o => /M$/.test(o.period)).sort((a, b) => a.period.slice(0, 4) !== b.period.slice(0, 4) ? (a.period < b.period ? -1 : 1) : parseInt(a.period.slice(5)) - parseInt(b.period.slice(5))), l = cum.at(-1); if (!l) return null;
      const q = LO('pig_output').filter(o => /Q\d$/.test(o.period)).sort((a, b) => a.period < b.period ? -1 : 1);
      return {value: nf1(l.value, 0), unit: l.unit, sub: pLab(l.period) + ' · NSO ' + (l.status || ''), delta: Number.isFinite(l.yoy_pct) ? sgn(l.yoy_pct) + '% so cùng kỳ (NSO)' : '', spark: q.slice(-8).map(o => o.value), color: C.plum}; }},
  ],
  charts: [
    // 03/12/2026: bản đồ chuỗi giá trị đa tầng + Corporate Value Chain Footprint vẽ bằng window.CN_DRAW_CHAIN (app/livestock-chain.js) khi Bản đồ ngành dựng xong.
    {id: 'chLiveChain', type: 'html', src: [['FinSuccess tổng hợp từ báo cáo thường niên, BCTC, báo cáo phân tích của doanh nghiệp (từng ô ở Footprint)', '#rf-q-co']],
      render: () => '<div class="cn-vc" id="cnVcHost"></div>'},
    {id: 'chLiveModels', type: 'models', items: [
      ['Chuỗi khép kín thức ăn – giống – heo', 'DBC', 'Thức ăn chăn nuôi, con giống, heo thịt, thịt chế biến; có thêm mảng bất động sản', 'Giá heo hơi; giá ngô, khô đậu nhập (biên thức ăn và giá thành heo); dịch bệnh', [['#rf-q-hog', 'Giá heo hơi'], ['#rf-q-input', 'Giá ngô, khô đậu']]],
      // 28/11/2026 (người dùng sửa): BAF cùng mô hình khép kín với DBC; thêm HPA, MML cho khớp rổ Tài chính ngành.
      ['Chuỗi khép kín thức ăn – giống – heo', 'BAF', 'Thức ăn tự sản xuất, con giống, heo thịt từ trang trại công nghệ cao', 'Giá heo hơi; số đầu heo xuất bán; giá ngô, khô đậu', [['#rf-q-hog', 'Giá heo hơi'], ['#rf-q-co-gm', 'Biên gộp']]],
      ['Chuỗi khép kín thức ăn – giống – heo', 'HPA', 'Thức ăn chăn nuôi, heo giống và heo thịt, bò, trứng gà (công ty con của HPG)', 'Giá heo hơi; giá ngô, khô đậu nhập; giá trứng, giá bò', [['#rf-q-hog', 'Giá heo hơi'], ['#rf-q-input', 'Giá ngô, khô đậu']]],
      ['Chăn nuôi – chế biến thịt', 'MML', 'Trại heo, gà; thịt mát MEATDeli và thịt chế biến (công ty con của MSN; đã bán mảng thức ăn năm 2021)', 'Giá heo hơi (đầu vào khâu chế biến, đầu ra khâu trại); giá bán lẻ thịt mát; sức mua', [['#rf-q-hog', 'Giá heo hơi'], ['#rf-q-import', 'Thịt nhập khẩu']]],
      ['Chăn nuôi heo và cây ăn trái', 'HAG', 'Heo thịt, chuối, sầu riêng và cây ăn trái khác', 'Giá heo hơi; giá và sản lượng trái cây xuất khẩu; chi phí lãi vay', [['#rf-q-hog', 'Giá heo hơi'], ['#rf-q-rev', 'Doanh thu, lợi nhuận']]]],
      src: [['BCTC và báo cáo thường niên doanh nghiệp', '#rf-q-compare']]},
    // 08/12/2026: chHog (cn-10), chFeed (cn-11), chFeedImp (cn-12) vẽ ở app/livestock-picture-feed.js, app/livestock-picture-hog.js (mùa vụ, lũy kế, lượng nhập).
    {id: 'chLiveGM', type: 'margin', syms: [['DBC', C.navy], ['BAF', C.red], ['HAG', C.teal]], table: 'tbl-live-gm', src: ['cq'],
      method: 'Biên = lãi gộp (lãi ròng) ÷ doanh thu thuần, BCTC hợp nhất quý từng mã.'},
    {id: 'liveTimeline', type: 'timeline', items: TIMELINE,
      method: 'Mốc là ngày hiệu lực của văn bản; với dịch bệnh là kỳ số liệu được công bố.'},
    {id: 'chLivePE', type: 'val', ids: [['240', 'Chăn nuôi, chế biến thịt (DBC, HAG, BAF)', C.navy], ['235', 'Thức ăn chăn nuôi (DBC)', C.gold]], table: 'tbl-live-pe', src: ['vnd'],
      method: 'Rổ ngành của VNDirect. P/E = vốn hóa ÷ lợi nhuận 4 quý. Vẽ mỗi 5 phiên.'},
    {id: 'chLiveRev', type: 'revenue', syms: [['DBC', C.navy], ['BAF', C.red], ['HAG', C.teal]], table: 'tbl-live-rev', src: ['cq'],
      method: 'BCTC hợp nhất quý từng mã, không cộng.'},
    {id: 'chLivePlan', type: 'tiles', items: [
      ['Kế hoạch 2026 · DBC', '1.117 tỷ LNST', 'giảm 25% so với 2025'],
      ['Kết quả 6T/2026 · DBC', '8.377 / 663 tỷ', 'doanh thu +13% / LNST −35%'],
      ['Kế hoạch 2026 · BAF', '8.431 / 793 tỷ', 'doanh thu / LNST'],
      ['Kết quả 6T/2026 · BAF', '3.899 tỷ doanh thu', '+55%; xuất bán heo +61%, đàn khoảng 900 nghìn con (theo báo chí); BCTC hợp nhất 6T trong dữ liệu trang: 3.889 tỷ'],
      ['Kết quả 6T/2026 · HAG', '3.707 / 2.299 tỷ', 'doanh thu / LNST theo báo chí, chưa đối chiếu cơ sở; BCTC hợp nhất 6T trong dữ liệu trang: 3.039 / 2.204 tỷ (LNST cổ đông mẹ 2.026); có khoản miễn hơn 1.500 tỷ lãi trái phiếu']],
      src: [CAFEF_DBC, KH_BAF, TCCT_BAF, MA_HAG], method: 'Số doanh nghiệp công bố qua báo chí, kỳ ghi ở từng ô; ô BAF, HAG ghi thêm số BCTC hợp nhất cùng kỳ (data/livestock-financials.json) vì hai nguồn lệch (chưa chọn nguồn chuẩn). Kết quả 9T/2026 xem bảng so sánh tài chính bên trên.'},
  ],
  sourceManual: [[/^Chuỗi giá trị ngành chăn nuôi/, 'FinSuccess tổng hợp']],
  topics: {'cn-t1': ['Giá bán thực nhận và biên gộp mảng heo của BAF, DBC', 'Giá heo BQ 7 ngày ba miền, độ rộng theo tỉnh, xuất chuồng quý IV', [['#rf-q-hog', 'Giá heo ba miền'], ['#rf-q-breadth', 'Độ rộng theo tỉnh'], ['#rf-q-out', 'Heo xuất chuồng']]]},
  // Link cũ: tab lớn (#mtN) và ?section= của bố cục 5 tab; khóa sub-tab cũ ở subAlias ('tab/sub' → [tab, sub]).
  // 28/11/2026 (khung chuẩn Điện): Mốc chính sách & dịch bệnh rời Tổng quan → sub-tab cuối "Chính sách" của Bức tranh ngành (#mt4, ?sub=policy#mt1 cũ về đây).
  alias: {mt3: ['mt2', 'heo'], mt4: ['mt2', 'policy'], mt6: ['mt14', 'sector'], mt9: ['mt14', 'sector'], mt11: ['mt2', 'feed']},
  section: {price: ['mt2', 'heo', 'rf-q-hog'], breadth: ['mt2', 'heo', 'rf-q-breadth'], supply: ['mt2', 'heo', 'rf-st-heo-prod'], import: ['mt2', 'heo', 'rf-q-import'], asf: ['mt2', 'heo', 'rf-q-asf-2025'], policy: ['mt2', 'policy'], input: ['mt2', 'feed'], feed: ['mt2', 'feed'], sim: ['mt2', 'heo'], companies: ['mt14', 'dn'], listed: ['mt14', 'sector']},
  subAlias: {'mt1/gia': ['mt2', 'heo'], 'mt1/rong': ['mt2', 'heo'], 'mt2/dan': ['mt2', 'heo'], 'mt2/nk': ['mt2', 'heo'], 'mt2/asf': ['mt2', 'heo'], 'mt11/nl': ['mt2', 'feed'], 'mt11/sim': ['mt2', 'heo'], 'mt1/policy': ['mt2', 'policy']},
  // cn-h3 (chHerdS) và cn-h4 (chPigOutS) là bản rút gọn của cn-21h, cn-22h (cùng hàm herd()/output(), cùng số NSO) → không dời, nằm ẩn trong .rf-rest.
  tree: {
    // 28/11/2026 (khung chuẩn Điện): thanh .ov-nav 00 Bản đồ ngành · 01 Mô hình kinh doanh (dòng phụ = sub); chính sách chuyển sang Bức tranh ngành.
    mt1: {title: 'Tổng quan ngành', subs: [
      {k: 'map', t: 'Bản đồ ngành', sub: 'Chuỗi ngô, đậu → cám → heo → thịt', d: 'Nguyên liệu nhập → thức ăn → nuôi heo → giết mổ, chế biến; số mới nhất ở từng khâu.', items: [
        {q: 'Heo đi qua những khâu nào trước khi thành lợi nhuận?', id: 'rf-q-map', take: ['cn-01'], after: anchor('rf-q-feed-cost'), build: () => window.CN_DRAW_CHAIN?.()}]},
      {k: 'model', t: 'Mô hình kinh doanh', sub: 'DBC, BAF, HPA, MML, HAG kiếm tiền ở khâu nào', d: 'Năm doanh nghiệp niêm yết: mảng hoạt động, biến quyết định biên và chart cần theo dõi.', items: [
        {q: 'Mỗi doanh nghiệp kiếm tiền từ đâu, biến nào quyết định biên?', id: 'rf-q-model', take: ['cn-05']}]},
    ]},
    mt2: {title: 'Bức tranh ngành', subs: [
      // 14/12/2026 (chuẩn hóa trình bày 16 ngành): 01 Toàn ngành chỉ là điểm vào; nội dung do app/sector-present-config.js dựng, chart gốc ở lại Thức ăn chăn nuôi / Chăn nuôi heo.
      {k: 'all', t: 'Toàn ngành', d: 'Điểm vào của chuỗi thức ăn, chăn nuôi heo và thịt: kết quả, nguyên nhân và truyền dẫn, mỗi mục trỏ tới chart gốc.', items: [
        {html: () => { const d = document.createElement('div'); d.id = 'sp-cn-all'; return d; }}]},
      {k: 'feed', t: 'Thức ăn chăn nuôi', d: 'Ngô, khô đậu nhập khẩu → nhà máy thức ăn → cám cho đàn heo, gia cầm.', asof: ASOF.feed, kpis: ['spk-soy', 'spk-feed'],
        flow: [['in', 'Đầu vào', 'Ngô, khô đậu tương nhập khẩu'], ['prod', 'Sản xuất', 'Sản lượng thức ăn gia súc'], ['out', 'Đầu ra', 'Cám cho đàn heo, gia cầm']], items: [
        // 08/12/2026 (rà soát Chăn nuôi): bỏ cn-f2 (cơ cấu chi phí VCBS 2023, đã có ở bản đồ chuỗi giá trị); cn-f1 thành 1.9 (thức ăn và tổng đàn cùng % so cùng kỳ).
        {stage: 'in'},
        {q: 'Giá ngô, khô đậu tương, đậu tương, lúa mì thế giới đang đi thế nào?', id: 'rf-q-input', meta: 'USD/tấn, VND/kg hoặc chỉ số · World Bank Pink Sheet, tháng từ 2010', take: ['cn-h2']},
        {q: 'Nhập khẩu nguyên liệu thức ăn tăng về lượng hay về tiền?', id: 'rf-q-feedimp', meta: 'nghìn tấn · triệu USD · theo tháng (Hải quan)', take: ['cn-12']},
        {q: 'Nguyên liệu nhập về Việt Nam giá bao nhiêu, so với giá thế giới?', id: 'rf-q-feedpx', meta: 'đơn giá = trị giá ÷ lượng (Hải quan) · so với Pink Sheet', take: ['cn-f3', 'cn-f4']},
        {q: 'Cung cầu ngô, lúa mì, đậu tương thế giới đang dư hay thiếu?', id: 'rf-q-psd', meta: 'nghìn tấn · niên vụ · USDA PSD; mặc định không gồm dự báo', take: ['cn-f5']},
        {stage: 'prod'},
        {q: 'Sản lượng thức ăn chăn nuôi đang tăng hay giảm?', id: 'rf-q-feed', meta: '<b>sản lượng sản xuất</b> toàn ngành (NSO) · tháng, mùa vụ, lũy kế, 12 tháng trượt', take: ['cn-11']},
        {stage: 'out'},
        {q: 'Cầu thức ăn đi theo tổng đàn heo thế nào?', id: 'rf-q-feed-herd', meta: '% so cùng kỳ · sản lượng thức ăn và tổng đàn heo (NSO)', take: ['cn-f1']}]},
      {k: 'heo', t: 'Chăn nuôi heo', d: 'Thức ăn, con giống, dịch bệnh → tổng đàn, xuất chuồng → giá heo hơi, cạnh tranh của thịt nhập khẩu.', asof: ASOF.heo, kpis: ['spk-hog', 'spk-herd', 'spk-pigout'],
        flow: [['prod', 'Sản xuất', 'Tổng đàn và heo xuất chuồng'], ['out', 'Đầu ra', 'Giá heo hơi, thịt nhập khẩu cạnh tranh']], items: [
        // 01/12/2026: bỏ câu giá ngô, khô đậu tương (cn-h0) — trùng 1.1 Thức ăn chăn nuôi (cn-h2), cùng chuỗi World Bank.
        // 08/12/2026 (rà soát Chăn nuôi): ASF về khâu Sản xuất; cn-42 (cơ chế từng loại dịch) bỏ; đối chiếu nguồn giá (cn-h8) thành mục thu gọn "Kiểm tra dữ liệu" dưới 2.4.
        {stage: 'prod'},
        {q: 'Tổng đàn heo cuối kỳ tăng bao nhiêu so với cùng kỳ?', id: 'rf-q-herd', meta: 'số tồn cuối tháng · % so cùng kỳ, NSO ước tính', take: ['cn-21h']},
        {q: 'Sản lượng heo hơi xuất chuồng tăng hay giảm?', id: 'rf-q-out', meta: 'dòng chảy trong kỳ · NSO', take: ['cn-22h']},
        {q: 'Đợt dịch tả heo châu Phi 2025 đã đi vào tổng đàn và giá heo ra sao?', id: 'rf-q-asf-2025', meta: '% so cùng kỳ · tổng đàn NSO, giá heo WiData · số ổ dịch, heo tiêu hủy ở bảng', take: ['cn-41'], after: anchor('rf-q-asf')},
        {stage: 'out'},
        {q: 'Giá heo hơi ba miền đang ở đâu?', id: 'rf-q-hog', meta: 'đ/kg tại chuồng · bình quân 7 ngày, bật giá ngày ở nút trên chart', take: ['cn-h1'], after: anchor('rf-q-ref'),
          // 08/12/2026: đối chiếu các nguồn báo giá cùng ngày là kiểm tra chất lượng dữ liệu → mục thu gọn dưới chart chính (khối #rf-sources của khung không hiển thị trên trang này).
          fold: [['cn-h8', 'Kiểm tra dữ liệu: các nguồn báo giá cùng ngày (đối chiếu, không ghép vào chuỗi chính)']]},
        {q: 'Miền nào đang đắt hơn, chênh lệch nới hay thu hẹp?', id: 'rf-q-spread', meta: 'nghìn đ/kg · chênh lệch bình quân miền theo ngày', take: ['cn-h9']},
        {q: 'Giá hồi ở diện rộng hay chỉ một số tỉnh?', id: 'rf-q-breadth', meta: '% tỉnh tăng / đi ngang / giảm so với 7 ngày trước · bản đồ nhiệt tỉnh × tuần bên dưới', take: ['cn-h7', 'cn-h6']},
        {q: 'Giá hiện tại đứng đâu trong nhiều năm và so với mùa vụ?', id: 'rf-q-long', meta: 'nghìn đ/kg · giá phiên cuối tháng, nguồn khác chuỗi ngày · dải P25–P75 các năm trước', take: ['cn-10']},
        {q: 'Giá heo đi cùng hay ngược giá nguyên liệu thức ăn?', id: 'rf-q-hog-feed', meta: 'chỉ số T1/2023 = 100 · giá heo WiData, đơn giá ngô, đậu tương nhập (Hải quan)', take: ['cn-h10']},
        {q: 'Thịt heo nhập khẩu cạnh tranh bao nhiêu, giá bao nhiêu, từ đâu?', id: 'rf-q-import', meta: 'HS 0203 · tấn và USD/tấn; phụ phẩm, tổng thịt là chuỗi riêng', take: ['cn-30', 'cn-31', 'cn-32']},
        {q: 'Cung protein thay thế (gia cầm) đi thế nào?', id: 'rf-q-poultry', meta: 'NSO · chỉ báo cung, không đo sức mua', take: ['cn-24']}]},
      // 28/11/2026 (khung chuẩn Điện): Chính sách là sub-tab cuối của Bức tranh ngành, như Điện › 06 Chính sách.
      {k: 'policy', t: 'Chính sách', d: 'Văn bản và sự kiện có thể đổi giá thành hoặc nguồn cung của cả chuỗi.', asof: ASOF.policy, items: [
        // 02/12/2026: Chính sách theo flow Điện (3 nhóm, 7 module) từ app/livestock-policy.js; thẻ mốc cn-52 cũ nằm ẩn trong .rf-rest.
        {html: () => { const d = document.createElement('div'); d.id = 'livestock-policy'; window.CN_POLICY_MOUNT?.(d); return d; }}]},
    ]},
    // 28/11/2026 (người dùng yêu cầu, theo chuẩn Điện/Thép/Dược): 01 Tổng quan ngành = chỉ số cộng gộp BCTC quý (app/livestock-finance.js,
    // window.LIVESTOCK_FIN từ scripts/build_livestock_financials.py) · 02 So sánh doanh nghiệp = từng mã · 03 Định giá = app/peer-valuation.js tự thêm.
    // 28/11/2026 (khung chuẩn Điện): đổi tên 01 Tài chính ngành · 02 Doanh nghiệp niêm yết · 03 Định giá; khóa sub-tab (sector, dn) giữ nguyên cho link cũ.
    mt14: {title: 'Tài chính ngành', subs: [
      {k: 'sector', t: 'Tài chính ngành', d: 'Kết quả kinh doanh, biên, CAPEX, vốn lưu động, nợ vay và tỷ suất sinh lời cộng gộp từ BCTC hợp nhất quý của DBC, BAF, HPA, MML, HAG.', items: [
        // 28/11/2026: livestock-finance.js tự dựng câu hỏi 1.1…1.7 trong .cn-fin-host → gắn thẳng vào sub-tab (trước đây bọc trong câu 1.1 nên số câu lặp 1.1).
        {html: () => { const h = document.createElement('div'); h.className = 'cn-fin-host rf-wide'; h.id = 'cn-fin-root'; return h; }}]},
      {k: 'dn', t: 'Doanh nghiệp niêm yết', d: 'Thay đổi giá heo, chi phí đi vào doanh thu, biên của từng doanh nghiệp; bảng so sánh và kế hoạch 2026.', items: [
        {q: 'Doanh thu, biên theo quý từng mã?', id: 'rf-q-rev', meta: 'nghìn tỷ đồng · %, hợp nhất quý từng mã, không cộng', take: ['cn-06', 'cn-22']},
        {q: 'Doanh thu, lợi nhuận và chỉ tiêu vận hành từng doanh nghiệp?', id: 'rf-q-co', meta: 'chọn mã ở nút trên chart · BCTC hợp nhất quý + chỉ tiêu doanh nghiệp công bố', take: ['cn-d1']},
        {q: 'Biên gộp có đi theo giá heo?', id: 'rf-q-co-gm', meta: '% biên gộp · giá heo tham chiếu = trung bình 3 giá cuối tháng của quý, không phải ASP', take: ['cn-d2']},
        {q: 'Doanh nghiệp nào sinh lời tốt hơn, định giá ra sao?', id: 'rf-q-compare', meta: 'số quý, lũy kế hoặc cả năm theo bộ chọn kỳ', take: ['.financial-comparison'], after: anchor('rf-q-pe')},
        {q: 'Doanh nghiệp đã đi được bao nhiêu so với kế hoạch 2026?', id: 'rf-q-plan', take: ['cn-60']}]},
        // 08/12/2026 (rà soát): P/E chỉ giữ ở 03 Định giá (từng mã theo ngày, WiData); cn-03 (rổ VNDirect, mỗi 5 phiên) trùng nên bỏ khỏi bố cục.
      {k: 'rsflow', t: 'Sức mạnh giá', d: 'Cổ phiếu chăn nuôi mạnh hay yếu hơn ngành và thị trường.', items: [
        // 11/12/2026: sub-tab Sức mạnh giá (assets/rs-flow.js), dựng lười khi mở lần đầu; luôn đứng cuối sau Định giá (peer-valuation.js gắn thêm).
        {html: () => { const h = document.createElement('div'); h.className = 'rsflow-host rf-wide'; let done = false;
          const go = () => { const p = h.closest('.pp-pane'); if (!p) return setTimeout(go, 300);
            const run = () => { if (done || p.hidden) return; done = true; try { window.RSFlow?.build(h, window.RS_FLOW?.livestock); } catch (e) { console.error(e); } };
            new MutationObserver(run).observe(p, {attributes: true, attributeFilter: ['hidden']}); run();
            const nav = p.parentElement?.querySelector(':scope > .pp-nav'); if (!nav) return;
            const renum = () => { const rb = nav.querySelector('[data-sub="rsflow"]'); if (rb && rb !== nav.lastElementChild) nav.append(rb);
              [...nav.children].forEach((x, i) => { const sp = x.querySelector('span'), want = String(i + 1).padStart(2, '0'); if (sp && sp.textContent !== want) sp.textContent = want; if (x.dataset.sub === 'rsflow') { const k = p.querySelector('.pp-k'); if (k && k.textContent !== want) k.textContent = want; } }); };
            new MutationObserver(renum).observe(nav, {childList: true}); renum(); };
          setTimeout(go, 0); return h; }}]},
    ]},
  },
};
})();
