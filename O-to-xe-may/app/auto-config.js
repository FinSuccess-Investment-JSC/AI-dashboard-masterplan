/* Ô tô – Xe máy · cấu hình dashboard (tách khỏi Bán lẻ 26/11/2026). Số tài liệu có dòng trong data/auto/evidence.json. */
(() => {
const C = {navy: '#2938A8', teal: '#59C5C8', plum: '#861C52', gold: '#c29100', grey: '#6b7686', red: '#d1583f', green: '#27af95'};
const VAMA = ['VAMA qua VietnamPlus', 'https://www.vietnamplus.vn/doanh-so-ban-oto-tai-viet-nam-tang-38-xe-hybrid-tang-toc-post1141084.vnp'];
const VF = ['VinFast qua VOV', 'https://vov.vn/o-to-xe-may/doanh-so-vinfast-thang-92026-tang-truong-an-tuong-voi-hon-23000-xe-ban-giao-post1340347.vov'];
const VAMM = ['VAMM qua VietnamPlus', 'https://www.vietnamplus.vn/doanh-so-xe-may-viet-nam-vuot-2-trieu-chiec-xe-xang-van-tang-truong-post1141075.vnp'];
const LPTB = 'https://lsvn.vn/o-to-dien-duoc-ap-dung-le-phi-truoc-ba-lan-dau-0-den-het-nam-2030-a173952.html';
// 28/11/2026 (khung chuẩn Điện): "Dữ liệu mới nhất" đầu sub-tab và ô số biên đại lý, đọc dữ liệu thật trên trang.
const nf = (v, d = 0) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => Number.isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const mlabel = m => 'T' + Number(m.slice(5, 7)) + '/' + m.slice(0, 4);
const lastMonth = keys => { const M = window.RETAIL_PUBLIC?.blocks?.macro?.series || {}, m = keys.map(k => M[k]?.records?.at(-1)?.date).filter(Boolean).sort().at(-1); return m ? mlabel(m) : ''; };
const lastQuarter = syms => { const D = window.COMPANY_QUARTERLY; if (!D?.quarters) return ''; const rows = (D.companies || []).filter(c => syms.includes(c.symbol)); for (let i = D.quarters.length - 1; i >= 0; i--) if (rows.some(c => Number.isFinite(c.gross_margin?.[i]))) return D.quarters[i]; return ''; };
const lastMilestone = id => { const t = new Date().toISOString().slice(0, 10), d = ((window.PKG?.charts || []).find(x => x.id === id)?.items || []).map(x => x.d).filter(x => x <= t).sort().at(-1); return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; };
// Nhóm đại lý (HAX, SVC, CTF) theo window.AUTO_FIN: tổng 4 quý liền, chỉ tính khi đủ 4 quý của cả 3 mã.
const dealerTTM = k => { const D = window.AUTO_FIN; if (!D) return []; const ts = D.companies.filter(c => c.group === 'dealer').map(c => c.ticker);
  return D.periods.map((_, i) => { if (i < 3) return null; let a = 0; for (const t of ts) for (let j = i - 3; j <= i; j++) { const v = D.data[t]?.[k]?.[j]; if (!Number.isFinite(v)) return null; a += v; } return a; }); };
const qName = p => p ? 'Q' + p.slice(-1) + '/' + p.slice(0, 4) : '';
const dealerKpi = mode => { const D = window.AUTO_FIN; if (!D) return null; const rev = dealerTTM('revenue'), x = dealerTTM(mode === 'gm' ? 'gross' : 'npat_parent');
  const v = x.map((a, i) => a == null ? null : mode === 'gm' ? (rev[i] > 0 ? a / rev[i] * 100 : null) : a); let i = v.length - 1; while (i >= 0 && v[i] == null) i--; if (i < 0) return null;
  const sub = qName(D.periods[i]) + ' · HAX, SVC, CTF · ' + (mode === 'gm' ? 'BCTC hợp nhất' : 'LNST cổ đông mẹ, TTM');
  const spark = v.slice(-12).filter(Number.isFinite);
  if (mode === 'gm') return {value: nf(v[i], 1), unit: '%', sub, delta: v[i - 4] != null ? sg(v[i] - v[i - 4], 1) + ' điểm % so cùng kỳ' : '', spark};
  return {value: nf(v[i], 0), unit: 'tỷ đồng', sub, delta: v[i - 4] > 0 ? sg((v[i] / v[i - 4] - 1) * 100, 0) + '% so cùng kỳ' : '', spark}; };
// Số động cho câu quan sát dưới chart / thẻ Chủ đề nóng: lấy từ window.AUTO_FIN (BCTC quý) và window.AUTO_SALES (VAMA), không gõ tay. Thiếu số thì trả null và câu bị bỏ.
const finV = (t, k, p) => { const D = window.AUTO_FIN, i = D ? D.periods.indexOf(p) : -1, v = i >= 0 ? D.data[t]?.[k]?.[i] : null; return Number.isFinite(v) ? v : null; };
const prevQ = p => (Number(p.slice(0, 4)) - 1) + p.slice(4);
const finYo = (t, k, p) => { const a = finV(t, k, p), b = finV(t, k, prevQ(p)); return a != null && b > 0 ? (a / b - 1) * 100 : null; };
const salesQ = (d, p) => { const ms = [1, 2, 3].map(i => p.slice(0, 4) + '-' + String((Number(p[5]) - 1) * 3 + i).padStart(2, '0')); return ms.every(m => Number.isFinite(d?.[m])) ? ms.reduce((a, m) => a + d[m], 0) : null; };
const salesYo = (d, p) => { const a = salesQ(d, p), b = salesQ(d, prevQ(p)); return a && b ? (a / b - 1) * 100 : null; };
const dealerNow = () => { const D = window.AUTO_FIN; if (!D) return null; const rev = dealerTTM('revenue'), gr = dealerTTM('gross'); let i = rev.length - 1;
  while (i >= 4 && [rev[i], gr[i], rev[i - 4], gr[i - 4]].some(x => x == null)) i--; if (i < 4) return null;
  return {p: D.periods[i], gm: gr[i] / rev[i] * 100, gm0: gr[i - 4] / rev[i - 4] * 100, rev: (rev[i] / rev[i - 4] - 1) * 100}; };
const insGM = () => { const d = dealerNow(); return d ? `Biên gộp TTM ba đại lý (HAX, SVC, CTF) đến ${qName(d.p)}: ${nf(d.gm, 1)}% (${sg(d.gm - d.gm0, 1)} điểm % so cùng kỳ), doanh thu TTM ${sg(d.rev, 0)}% so cùng kỳ. Biên đại lý chịu chiết khấu từ hãng và cơ cấu xe nên đọc cùng chart doanh số, không suy ra từ sản lượng.` : ''; };
const insRev = () => { const p = window.AUTO_FIN?.periods.at(-1), S = window.AUTO_SALES?.vama; if (!p || !S) return ''; const sv = finYo('SVC', 'revenue', p), ck = salesYo(S.ckd, p), rp = salesYo(S.reported, p);
  if (sv == null || ck == null || rp == null) return ''; return `${qName(p)}: doanh thu SVC ${sg(sv, 0)}% so cùng kỳ, trong khi doanh số CKD VAMA cùng quý ${sg(ck, 0)}% và VAMA công bố ${sg(rp, 0)}%. Doanh thu HAX từ Q2/2026 gồm đại lý VinFast nên không so cùng phạm vi.`; };
const insPE = () => { const r = (window.RETAIL_PUBLIC?.blocks?.sector_ratio?.by_sector?.['224']?.records || []).filter(x => x[1] > 0 && x[1] < 80).at(-1); if (!r) return '';
  return `P/E TTM rổ HAX và SVC ${nf(r[1], 1)}x (phiên ${r[0].slice(8, 10)}/${r[0].slice(5, 7)}/${r[0].slice(0, 4)}), chỉ là P/E quá khứ: chưa có dự phóng của CTCK cho các mã này. P/E rổ ngành ở tab Định giá gồm cả VEA nên khác con số này.`; };
// Ô số VAMM đọc từ window.MOTO (data/moto.js): quý mới nhất, so cùng quý năm trước, lũy kế các quý của năm đó (chỉ khi đủ cả hai năm).
const vammKpi = () => { const q = window.MOTO?.vamm?.q; if (!q) return null; const ks = Object.keys(q).filter(k => Number.isFinite(q[k])).sort(), l = ks.at(-1); if (!l) return null;
  const y = l.slice(0, 4), n = Number(l.slice(6)), pv = (Number(y) - 1) + l.slice(4), spark = ks.slice(-8).map(k => q[k]);
  const ytd = yy => { let a = 0; for (let i = 1; i <= n; i++) { const v = q[yy + '-Q' + i]; if (!Number.isFinite(v)) return null; a += v; } return a; };
  const a = ytd(y), b = ytd(String(Number(y) - 1)), yo = Number.isFinite(q[pv]) ? (q[l] / q[pv] - 1) * 100 : null;
  return {value: nf(q[l], 0), unit: 'xe', sub: 'Q' + n + '/' + y + ' · thành viên VAMM', spark,
    delta: (yo != null ? sg(yo, 1) + '% so cùng kỳ' : '') + (a != null ? (yo != null ? ' · ' : '') + (3 * n) + 'T/' + y + ': ' + nf(a, 0) + ' xe' + (b ? ' (' + sg((a / b - 1) * 100, 1) + '%)' : '') : '')}; };
const planHax = () => { const D = window.AUTO_FIN; if (!D) return null; const ps = D.periods.filter(p => p.startsWith('2026')), vs = ps.map(p => finV('HAX', 'pbt', p)); if (!ps.length || vs.some(v => v == null)) return null;
  const sum = vs.reduce((a, b) => a + b, 0), q2 = finV('HAX', 'revenue', '2026Q2'), g2 = finYo('HAX', 'revenue', '2026Q2'), lastP = ps.at(-1);
  return ['Kết quả ' + (3 * ps.length) + 'T/2026 · HAX', 'LNTT ' + nf(sum, 1) + ' tỷ', nf(sum / 200 * 100, 0) + '–' + nf(sum / 180 * 100, 0) + '% kế hoạch 180–200 tỷ; ' + qName(lastP) + ' LNTT ' + nf(vs.at(-1), 1) + ' tỷ' + (q2 != null && g2 != null ? '; Q2 doanh thu ' + nf(q2, 0) + ' tỷ (' + sg(g2, 0) + '%, gồm đại lý VinFast)' : '')]; };
window.PKG = {
  key: 'auto', prefix: 'oto', label: 'Ô tô - Xe máy',
  wide: ['oto-01', 'oto-11', 'oto-52', 'oto-60', 'oto-101', 'oto-104', 'oto-105', 'oto-108', 'oto-113'],
  kpis: [
    {spark: 'spk-car', series: 'car_output', unit: 'nghìn chiếc', digits: 1},
    {spark: 'spk-carimp', series: 'car_import', unit: 'triệu USD', digits: 0, note: 'Hải quan; chart nhập khẩu theo nước dùng chuỗi khác'},
    {spark: 'spk-moto', series: 'moto_output', unit: 'nghìn chiếc', digits: 0},
    {spark: 'spk-pe', pe: '224', label: 'Bán lẻ xe'},
    {spark: 'spk-vamm', calc: vammKpi},
    {spark: 'spk-dgm', calc: () => dealerKpi('gm')},
    {spark: 'spk-dnp', calc: () => dealerKpi('npat')},
  ],
  charts: [
    // chAutoChain (oto-01) dựng ở app/auto-chain.js: sơ đồ chuỗi giá trị tương tác. 30/11/2026 bỏ mục Mô hình kiếm tiền (oto-05) theo yêu cầu.
    {id: 'chAutoGM', type: 'margin', syms: [['HAX', C.navy], ['SVC', C.teal], ['CTF', C.plum], ['TMT', C.gold]], table: 'tbl-auto-gm', src: ['cq'],
      method: 'Biên = lãi gộp (lãi ròng) ÷ doanh thu thuần, BCTC hợp nhất quý. HAX hợp nhất đại lý VinFast (Tương Lai Việt) từ cuối Q1/2026 nên cơ cấu doanh thu đổi từ quý này.',
      get insight() { return insGM(); }},
    {id: 'chAutoRev', type: 'revenue', syms: [['HAX', C.navy], ['SVC', C.teal], ['CTF', C.plum], ['TMT', C.gold]], stackable: true, table: 'tbl-auto-rev', src: ['cq'],
      method: 'BCTC hợp nhất quý từng mã. Bốn mã không có quan hệ mẹ – con với nhau nên có thể xếp chồng để xem quy mô rổ. HAX hợp nhất đại lý VinFast (Tương Lai Việt) từ Q2/2026: doanh thu HAX từ quý này không cùng phạm vi với các quý trước.',
      get insight() { return insRev(); }},
    {id: 'autoTimeline', type: 'timeline', items: [
      {d: '2030-12-31', label: 'đến 31/12/2030', name: 'Lệ phí trước bạ ô tô điện 0% (NĐ 51/2025, 202/2026)', st: 'Đã ban hành', what: '0% lần đầu cho ô tô điện chạy pin đến hết 31/12/2030', who: 'HAX (đại lý VinFast) · SVC · CTF', v: 'Cơ cấu xe điện/xe xăng, doanh số', url: LPTB},
      {d: '2026-01-01', name: 'Thuế TTĐB mới (Luật 66/2025/QH15)', st: 'Đã ban hành', what: 'Xe điện chạy pin 3%; xe xăng 9 chỗ trở xuống 35–150% theo dung tích xi-lanh', who: 'HAX · SVC · CTF · TMT', v: 'Giá bán và cơ cấu xe điện/xe xăng', url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Luat-thue-tieu-thu-dac-biet-2025-so-66-2025-QH15-621225.aspx'},
      {d: '2026-01-01', name: 'Lương tối thiểu vùng (NĐ 293/2025)', st: 'Đã ban hành', what: '+7,2%; vùng I 5.310.000 đ/tháng', who: 'Cả ngành (xe máy)', v: 'Sức mua nhóm thu nhập trung bình', url: 'https://nhadautu.vn/chinh-thuc-tang-luong-toi-thieu-vung-tu-1-1-2026-d100632.html'},
      {d: '2026-12-31', label: 'hết 31/12/2026', name: 'Hết giảm 2% VAT (NQ Quốc hội 17/6/2025)', st: 'Đã ban hành', what: 'Từ 1/1/2027 nhiều hàng hóa, dịch vụ trở lại 10%', who: 'Cả ngành', v: 'Giá xe lăn bánh', url: 'https://baodauthau.vn/quoc-hoi-thong-qua-giam-2-thue-vat-voi-nhieu-hang-hoa-dich-vu-den-het-nam-2026-post180339.html'}],
      method: 'Mốc là ngày hiệu lực; với lệ phí trước bạ, mốc ghi là ngày cuối áp dụng. Thuế TTĐB hiện hành (Luật 66/2025/QH15, hiệu lực 01/01/2026: xe điện chạy pin 3%, xe xăng 35–150%) xem sub-tab Chính sách & thuế. Mức TTĐB xe điện tăng từ 3/2027 mới thấy trong bài báo, chưa mở được văn bản gốc nên chưa đưa vào mốc.'},
    {id: 'chAutoPE', type: 'val', ids: [['224', 'Bán lẻ xe (HAX, SVC)', C.navy]], table: 'tbl-auto-pe', src: ['vnd'],
      method: 'Rổ "Bán lẻ xe" của VNDirect (HAX, SVC). P/E = tổng vốn hóa ÷ tổng lợi nhuận 4 quý. Vẽ mỗi 5 phiên.',
      get insight() { return insPE(); }},
    {id: 'chAutoPlan', type: 'tiles', get items() { return [['Kế hoạch 2026 · HAX', 'LNTT 180–200 tỷ', 'gấp 4–5 lần, chưa gồm đại lý VinFast'], planHax() || ['Kết quả 6T/2026 · HAX', 'LNTT 49,8 tỷ', '25% kế hoạch; Q2 doanh thu 1.559 tỷ (+52%)'], ['Kế hoạch 2026 · SVC', '22.094 / ~159 tỷ', 'doanh thu (−21%) / LNST (−68%, nền 2025 có lãi bất thường)'], ['Kết quả 6T/2026 · SVC', '103,5 tỷ lãi ròng', '−30% so cùng kỳ · 65% kế hoạch']]; },
      src: [['HAX qua DNSE', 'https://www.dnse.com.vn/senses/tin-tuc/haxaco-kinh-doanh-ra-sao-sau-khi-mua-cong-ty-phan-phoi-xe-vinfast-35252657'], ['SVC qua Nhà đầu tư', 'https://nhadautu.vn/thi-truong-o-to-tang-toc-doanh-nghiep-nao-huong-loi-d106829.html']], method: 'Số doanh nghiệp công bố, kỳ ghi ở từng ô. HAX: số Q2 hợp nhất (DNSE) khác số công ty mẹ ở một số bài.'},
  ],
  sourceManual: [],
  topics: {'oto-t1': ['Doanh thu, cơ cấu hãng và biên gộp HAX; doanh số đại lý xe xăng (SVC, CTF)', 'Doanh số VinFast và VAMA hằng tháng, biên gộp HAX quý III–IV', [['#rf-q-car', 'Doanh số xe'], ['#rf-q-gm', 'Biên đại lý'], ['#rf-q-policy', 'Lệ phí trước bạ']]]},
  section: {supply: ['mt2', 'all'], demand: ['mt2', 'all'], moto: ['mt2', 'moto'], margin: ['mt2', 'margin'], policy: ['mt2', 'policy'], finance: ['mt14', 'sector'], listed: ['mt14', 'listed'], companies: ['mt14', 'listed'], valuation: ['mt14', 'valuation']},
  alias: {mt4: ['mt2', 'policy'], mt6: ['mt14', 'listed'], mt9: ['mt14', 'sector']},
  // 28/11/2026 (khung chuẩn Điện, DASHBOARD_WORKFLOW §42): Tổng quan .ov-nav 00 Bản đồ ngành (sơ đồ app/auto-chain.js);
  // Bức tranh 01 Ô tô · 02 Xe máy · 03 Biên đại lý · 04 Chính sách & thuế, mỗi sub-tab có ô số, thanh luồng, "Dữ liệu mới nhất";
  // Tài chính 01 Tài chính ngành (số cộng gộp BCTC quý, app/auto-finance.js) · 02 Doanh nghiệp niêm yết (bảng so sánh, doanh thu, kế hoạch, P/E rổ cuối) · 03 Định giá.
  tree: {
    mt1: {title: 'Tổng quan ngành', subs: [
      {k: 'map', t: 'Bản đồ ngành', sub: 'Chuỗi giá trị: hàng đi đâu, tiền về đâu', d: 'Linh kiện → sản xuất, nhập khẩu → phân phối → đại lý → người mua; nhánh hậu mãi, nhánh sở hữu vốn VEA; doanh nghiệp niêm yết nằm ở khâu nào.', items: [
        {q: 'Chuỗi giá trị ngành ô tô – xe máy Việt Nam', id: 'rf-q-map', take: ['oto-01']}]},
    ]},
    mt2: {title: 'Bức tranh ngành', subs: [
      // 02/12/2026: dữ liệu ngành cho phân tích buy-side (app/auto-sales.js, data/auto-sales.js): 6 ô số + nhu cầu → cấu trúc tăng trưởng
      // → nguồn cung, nhập khẩu → truyền dẫn tới doanh nghiệp. Bỏ chart tín dụng toàn nền kinh tế, khung ảnh chụp VAMA/VinFast, heatmap gộp xe máy.
      {k: 'all', t: 'Ô tô', d: 'Doanh số theo nguồn công bố → cấu trúc theo hãng, công nghệ → nguồn cung, nhập khẩu → doanh nghiệp niêm yết.',
        asof: () => { const p = Object.keys(window.AUTO_SALES?.vama?.reported || {}).sort().at(-1); return p ? mlabel(p + '-01') : ''; },
        flow: [['dem', 'Nhu cầu', 'Doanh số, tăng trưởng, mùa vụ'], ['comp', 'Cạnh tranh', 'Hãng, tỷ trọng, công nghệ'], ['sup', 'Nguồn cung', 'Sản xuất, nhập khẩu'], ['co', 'Doanh nghiệp', 'HAX, SVC, CTF, TMT, VEA']], items: [
        {html: () => window.AutoSales ? window.AutoSales.kpis() : document.createElement('div')},
        {stage: 'dem'},
        {q: 'Doanh số ô tô theo nguồn công bố', id: 'rf-q-car', meta: 'VAMA toàn thị trường · Hyundai Thành Công · VinFast giao tại Việt Nam · không gọi là toàn thị trường', take: ['oto-101']},
        {q: 'Tăng trưởng và mùa vụ', id: 'rf-q-growth', meta: 'tổng nhiều tháng so với cùng kỳ, không lấy trung bình các tỷ lệ', take: ['oto-102', 'oto-103']},
        {stage: 'comp'},
        {q: 'Đóng góp tăng trưởng và dịch chuyển tỷ trọng', id: 'rf-q-contrib', meta: 'tập hãng có số ở cả hai kỳ · tổng đóng góp khớp chênh lệch · mỗi chế độ tỷ trọng một mẫu số riêng', take: ['oto-104', 'oto-105']},
        {q: 'Cạnh tranh và công nghệ động cơ', id: 'rf-q-power', take: ['oto-106', 'oto-107']},
        {stage: 'sup'},
        {q: 'Sản xuất, nhập khẩu và doanh số', id: 'rf-q-output', meta: 'số xe · không tính nguồn cung biểu kiến khi phạm vi khác nhau', take: ['oto-108']},
        {q: 'Nguồn gốc xe bán ra và nước xuất xứ nhập khẩu', id: 'rf-q-origin', take: ['oto-109', 'oto-110']},
        {stage: 'co'},
        {q: 'Tăng trưởng ngành và doanh nghiệp', id: 'rf-q-cogrowth', meta: 'quy về quý: doanh số quý = tổng ba tháng', take: ['oto-113']}]},
      // 03/12/2026: dữ liệu ngành xe máy cho phân tích buy-side (app/moto-sales.js, data/moto.js ← scripts/build_motorcycle.py):
      // ô số → nhu cầu → cạnh tranh, xe điện → sản xuất, xuất nhập khẩu → VEA. Bỏ chart sản lượng NSO đơn lẻ và ô số VAMM gõ tay.
      {k: 'moto', t: 'Xe máy', d: 'Doanh số VAMM, Honda Việt Nam → cạnh tranh và xe máy điện → sản xuất, xuất nhập khẩu → VEA.',
        asof: () => { const q = Object.keys(window.MOTO?.vamm?.q || {}).sort().at(-1); return q ? 'Q' + q.slice(6) + '/' + q.slice(0, 4) : ''; },
        flow: [['dem', 'Nhu cầu', 'VAMM, Honda, mùa vụ'], ['comp', 'Cạnh tranh', 'Honda trong VAMM, xe máy điện'], ['sup', 'Nguồn cung', 'Sản xuất, xuất nhập khẩu'], ['co', 'Doanh nghiệp', 'VEA (30% Honda Việt Nam)']], items: [
        {html: () => window.MotoSales ? window.MotoSales.kpis() : document.createElement('div')},
        {stage: 'dem'},
        {q: 'Doanh số xe máy của thành viên VAMM', id: 'rf-q-mvamm', meta: 'thành viên Hiệp hội các nhà sản xuất xe máy · không gồm VinFast, xe điện ngoài hiệp hội · không gọi là toàn thị trường', take: ['oto-121']},
        {q: 'Honda Việt Nam theo tháng và mùa vụ', id: 'rf-q-mhonda', meta: 'bán ra trong nước, không gồm xuất khẩu · năm dương lịch', take: ['oto-122', 'oto-123']},
        {stage: 'comp'},
        {q: 'Honda trong VAMM và xe máy điện VinFast', id: 'rf-q-mcomp', meta: 'tỷ trọng trong VAMM, cùng phạm vi · VinFast công bố riêng, không cộng vào VAMM', take: ['oto-124', 'oto-125']},
        {q: 'Đóng góp tăng trưởng và VinFast toàn cầu', id: 'rf-q-mbridge', take: ['oto-126', 'oto-127']},
        {stage: 'sup'},
        {q: 'Sản xuất và bán ra', id: 'rf-q-mprod', meta: 'hai phạm vi khác nhau, không suy ra tồn kho', take: ['oto-128']},
        {q: 'Xuất khẩu Honda và nhập khẩu xe máy, linh kiện', id: 'rf-q-mtrade', take: ['oto-129', 'oto-130']},
        {stage: 'co'},
        {q: 'VEA: lãi liên doanh, cổ tức nhận và lợi nhuận', id: 'rf-q-mvea', meta: 'tỷ đồng · không cộng các cột', take: ['oto-132']},
        {q: 'Doanh số Honda và lãi liên doanh VEA', id: 'rf-q-mlink', meta: 'thống kê mô tả, không phải quan hệ nhân quả', take: ['oto-131', 'oto-133']}]},
      {k: 'margin', t: 'Biên đại lý', d: 'Sản lượng xe truyền vào lợi nhuận đại lý qua chiết khấu từ hãng, mức giảm giá và dịch vụ hậu mãi.', kpis: ['spk-dgm', 'spk-dnp', 'spk-pe'], asof: () => lastQuarter(['HAX', 'SVC', 'CTF', 'TMT']),
        flow: [['gm', 'Đầu ra', 'Biên gộp, biên ròng đại lý']], items: [
        // 01/12/2026: bỏ câu "Doanh số xe đang tăng ở nhóm nào?" (trùng 1.2 tab Ô tô) cùng thẻ bản sao oto-16, oto-17.
        {stage: 'gm'},
        {q: 'Biên gộp đại lý đang mở rộng hay thu hẹp?', id: 'rf-q-gm', meta: '% · BCTC hợp nhất quý từng mã', take: ['oto-20'],
          after: 'Lợi nhuận đại lý = số xe bán × (giá bán − giá nhập từ hãng) + dịch vụ, phụ tùng. Chỉ báo cần kiểm tiếp: doanh số theo hãng mà HAX, SVC, CTF phân phối (chưa có nguồn công khai theo tháng), tỷ trọng dịch vụ trong lãi gộp, tồn kho xe, chi phí lãi vay.'}]},
      {k: 'policy', t: 'Chính sách & thuế', d: 'Mốc nào có thể đổi giá xe, doanh số hoặc cơ cấu xe điện/xe xăng?', asof: () => window.AUTO_POLICY?.as_of || null, items: [
        {html: () => { const d = document.createElement('div'); d.id = 'auto-policy'; window.OTO_POLICY_MOUNT?.(d); return d; }}]},
    ]},
    mt14: {title: 'Tài chính ngành', subs: [
      {k: 'sector', t: 'Tài chính ngành', d: 'Kết quả kinh doanh, biên, CAPEX, vốn lưu động, nợ vay và tỷ suất sinh lời cộng gộp từ BCTC hợp nhất quý của HAX, SVC, CTF, TMT (bật thêm VEA ở bộ lọc).', items: [
        {html: () => { const h = document.createElement('div'); h.className = 'oto-fin-host rf-wide'; h.id = 'oto-fin-root'; return h; }}]},
      {k: 'listed', t: 'Doanh nghiệp niêm yết', d: 'Bảng so sánh, doanh thu và lợi nhuận theo quý, kế hoạch 2026, P/E rổ bán lẻ xe.', items: [
        {q: 'Doanh nghiệp nào sinh lời tốt hơn, định giá ra sao?', id: 'rf-q-compare', meta: 'số quý, lũy kế hoặc cả năm theo bộ chọn kỳ', take: ['.financial-comparison']},
        {q: 'Doanh thu và lợi nhuận từng doanh nghiệp đi thế nào?', id: 'rf-q-rev', meta: 'nghìn tỷ đồng · hợp nhất quý từng mã', take: ['oto-06']},
        {q: 'Doanh nghiệp đã đi được bao nhiêu so với kế hoạch 2026?', id: 'rf-q-plan', take: ['oto-60']},
        {q: 'Thị trường định giá cổ phiếu đại lý ô tô ở mức nào?', id: 'rf-q-pe', meta: 'lần · rổ "Bán lẻ xe" VNDirect (HAX, SVC)', take: ['oto-03']}]},
    ]},
  },
};
})();
