/* Bất động sản · workspace Khu công nghiệp (tab #mt2), 6 sub-tab theo câu hỏi đầu tư.
   Dữ liệu: window.KCN_MARKET (scripts/build_kcn_workbook.py, workbook nghiên cứu KCN); quy tắc: window.KcnInsights.
   Chart vẽ bằng Chart.js của trang: số thiếu để trống (không nối), số ước tính tô gạch chéo, mốc đổi phạm vi khảo sát
   là vạch đứt; tooltip có kỳ, nguồn, loại số. Card cũ của KCN (FDI NSO, IIP, P/B, VDSC) được dời vào đây, không nhân bản.
   Deep-link: Bat-dong-san-KCN/?kcn=<market|demand|supply|rent|landbank|policy>#mt2 */
(() => {
  'use strict';
  const D = window.KCN_MARKET, K = window.KcnInsights;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
  const pf = (v, d = 1, sign = true) => fin(v) ? (sign && v > 0 ? '+' : '') + nf(v * 100, d) + '%' : '—';
  const sg = x => (+x > 0 ? '+' : '') + (+x).toLocaleString('vi-VN'); // '+84' trong ghi chú nguồn → +84
  const ppf = v => fin(v) ? (v > 0 ? '+' : '') + nf(v * 100, 1) + ' điểm %' : '—';
  const QL = p => K.qlabel(p);
  const PL = p => String(p || '').replace(/^(\d{4})Q([1-4])$/, 'Q$2/$1').replace(/^(\d{4})FY$/, 'Năm $1').replace(/^(\d{4})M(\d+)$/, '$2T/$1').replace(/^(\d{4})H1$/, 'H1/$1').replace(/^(\d{4})AGM$/, 'ĐHCĐ $1');
  const REG = {North: 'Bắc', South: 'Nam', Vietnam: 'Cả nước'};
  const C = {navy: '#1D2678', blue: '#2938A8', teal: '#59C5C8', tealD: '#2E8F92', plum: '#861C52', amber: '#c98a00', grey: '#9aa3b5', light: '#D9DEF4', red: '#a1352b', green: '#1b6b3a'};
  const RC = {'C&W:North': C.blue, 'C&W:South': C.teal, 'CBRE:North': C.plum, 'CBRE:South': C.amber};
  const CLS = {ACTUAL: ['Thực tế', 'ok'], ACTUAL_PRIMARY: ['Thực tế', 'ok'], ACTUAL_SECONDARY: ['Thực tế · thứ cấp', 'ok2'], SECONDARY_ACTUAL: ['Thực tế · thứ cấp', 'ok2'], ESTIMATE: ['Ước tính', 'est'],
    DERIVED: ['Phái sinh', 'der'], PROXY: ['Proxy', 'der'], FORECAST: ['Dự phóng', 'fc'], FORECAST_DERIVED: ['Dự phóng phái sinh', 'fc'], PLAN: ['Kế hoạch', 'fc'], COMPANY_PLAN: ['Kế hoạch', 'fc'], LOWER_BOUND: ['Cận dưới', 'est'], REPORTED: ['Nguồn công bố', 'ok2']};
  const chip = (k, t) => `<span class="kc-chip kc-${(CLS[k] || [])[1] || 'nt'}">${esc(t || (CLS[k] || [])[0] || k)}</span>`;
  // Tên hiển thị của nguồn: tên báo cáo, kỳ và đơn vị phát hành (26/11/2026); mã nội bộ (CW_N26Q3, WEB_CBRE_Q3_26N…) chỉ còn là khóa dữ liệu.
  const REGN = {N: 'miền Bắc', S: 'miền Nam'}, CITY = {HN: 'Hà Nội', HCM: 'TP.HCM'};
  const SRC_FIXED = {WEB_CBRE_Q3_26N: 'CBRE quý 3/2026, miền Bắc (qua Doanh nhân – Báo Pháp luật, 21/10/2026)', WEB_CBRE_9M_26S: 'CBRE 9 tháng 2026, miền Nam (qua Thời báo Tài chính Việt Nam, 15/10/2026)',
    VIETCAP26: 'Vietcap, báo cáo ngành KCN 03/11/2026', SSI26: 'SSI Research qua VnEconomy, 11/10/2026 (số CBRE)', MFGHIST: 'Vietnam Briefing, FDI chế biến chế tạo 2016–2025 (số Bộ KH&ĐT)',
    NSO25: 'Cục Thống kê, báo cáo kinh tế – xã hội năm 2025', NSO26: 'Cục Thống kê, báo cáo kinh tế – xã hội 10 tháng 2026', IDICO: 'IDICO, báo cáo thường niên 2025', IDICOIR: 'IDICO, thông cáo báo cáo thường niên 2025',
    HPADMIN: 'UBND TP Hải Phòng', CWDN: 'Ban quản lý các KCN Đồng Nai', VGC: 'Viglacera, ĐHCĐ thường niên 2026', SHINHAN: 'Shinhan Securities, báo cáo SZC', CW_N24: 'C&W MarketBeat công nghiệp miền Bắc Q4/2024', CW_S24: 'C&W MarketBeat công nghiệp miền Nam Q4/2024'};
  function srcLabel(id) {
    if (!id) return ''; if (SRC_FIXED[id]) return SRC_FIXED[id]; let m;
    if ((m = /^(WEB_)?CW_([NS])(\d\d)Q([1-4])(_DATA)?$/.exec(id))) return `C&W MarketBeat công nghiệp ${REGN[m[2]]} Q${m[4]}/20${m[3]}${m[5] ? ' (số trích lại, nguồn thứ cấp)' : ''}`;
    if ((m = /^CBRE([NS])(\d\d)Q([1-4])$/.exec(id))) return `CBRE ${m[1] === 'N' ? 'Hà Nội' : 'TP.HCM'} Figures Q${m[3]}/20${m[2]}`;
    if ((m = /^WEB_CBRE_(HN|HCM)(\d\d)Q([1-4])$/.exec(id))) return `CBRE ${CITY[m[1]]} Figures Q${m[3]}/20${m[2]}`;
    const w = D && D.sources[id] && D.sources[id].what; return w ? w.slice(0, 80) : id;
  }
  const srcA = (id, label) => { const s = D && D.sources[id]; return s && s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener" title="${esc(s.what || '')}">${esc(label || srcLabel(id))}</a>` : esc(label || id); };
  const srcName = id => srcLabel(id);
  const ISSUE = {
    GEOGRAPHY_REBASE: 'C&W đổi phạm vi khảo sát từ Q3/2025 (sáp nhập tỉnh): không so trực tiếp trước/sau mốc.',
    STOCK_REVISIONS: 'Nguồn cung miền Nam Q1–Q3/2026 giảm dù không có KCN mới: điều chỉnh số nền, không phải cung âm.',
    OCCUPANCY_QOQ_CONFLICT: 'C&W ghi lấp đầy miền Nam Q3/2026 +0,03 điểm % so quý trước, không khớp 76,3% → 75,8%: dùng số mức.',
    RENT_CURRENCY_CHANGE: 'Q3/2026 báo giá VND/m²/kỳ thuê, các kỳ trước USD: hai chuỗi tách riêng, không quy đổi.',
    PROVINCE_ABSORPTION_NOT_RECONCILED: 'Hấp thụ 7 tỉnh miền Bắc Q1/2025 cộng 175 ha ≠ số vùng 148 ha: chỉ tham khảo hướng.',
    FDI_UNIT_ANOMALY: 'Góp vốn mua cổ phần 2016 lỗi đơn vị ở nguồn: để trống.',
    MIXED_CBRE_CW: 'CBRE (KCN Tier-1) và C&W khác phạm vi: không cộng, không nối chuỗi.',
    SECONDARY_STOCK_VALUE: 'Nguồn cung miền Bắc Q2/2026 = 25.225 ha từ bản trích thứ cấp (thông cáo C&W ghi >25.200 ha).',
    PROVINCE_OCCUPANCY_REVISION: 'Lấp đầy tỉnh miền Nam có khác biệt giữa các bản tin: chỉ tính thay đổi từ số mức.',
    Q3_CBRE_RESIDUAL_ONLY: 'Hấp thụ CBRE Q3/2026 là phần dư từ số 9T làm tròn: ước tính, không phải số công bố.',
    ABSORPTION_GAPS: 'Nhiều quý C&W không công bố hấp thụ: để trống, không nội suy.',
    PLAN_NOT_ACTUAL: 'IDC 2026 100 ha là kế hoạch, không phải hợp đồng đã ký.',
    ASKING_VS_EXECUTION: 'Giá chào thuê sơ cấp khác giá giao dịch và giá ghi nhận doanh thu.',
    PROJECT_VS_REGIONAL_PIPELINE: 'Cung dự kiến toàn vùng đã gồm một số dự án trong danh sách: không cộng hai loại.',
    FULL_LANDBANK_VS_READY: 'Quỹ đất danh mục (VGC >6.000 ha) không phải đất thương phẩm còn trống.'
  };
  const ISSUE_TITLE = {GEOGRAPHY_REBASE: 'Đổi phạm vi khảo sát', STOCK_REVISIONS: 'Nguồn cung bị điều chỉnh số nền', OCCUPANCY_QOQ_CONFLICT: 'Lấp đầy quý không khớp', RENT_CURRENCY_CHANGE: 'Đổi đơn vị giá thuê',
    PROVINCE_ABSORPTION_NOT_RECONCILED: 'Hấp thụ tỉnh không khớp số vùng', FDI_UNIT_ANOMALY: 'Lỗi đơn vị FDI 2016', MIXED_CBRE_CW: 'Hai nguồn khác phạm vi', SECONDARY_STOCK_VALUE: 'Số nguồn cung thứ cấp',
    PROVINCE_OCCUPANCY_REVISION: 'Lấp đầy tỉnh bị điều chỉnh', Q3_CBRE_RESIDUAL_ONLY: 'CBRE Q3/2026 là số ước tính', ABSORPTION_GAPS: 'Thiếu số hấp thụ theo quý', PLAN_NOT_ACTUAL: 'Kế hoạch, chưa phải thực hiện',
    ASKING_VS_EXECUTION: 'Giá chào ≠ giá giao dịch', PROJECT_VS_REGIONAL_PIPELINE: 'Dự án nằm trong số dự phóng vùng', FULL_LANDBANK_VS_READY: 'Quỹ đất ≠ đất sẵn sàng'};
  const qaRow = k => (D && D.qa || []).find(q => q.issue === k) || {};
  const qaOpen = k => ISSUE[k] && qaRow(k).status !== 'resolved';
  // Nội dung cảnh báo theo số đang có: "thiếu quý" liệt kê đúng các quý còn trống; cảnh báo đã giảm nhẹ ghi cách xử lý.
  function issueText(k) {
    let t = ISSUE[k];
    if (k === 'ABSORPTION_GAPS' && D) {
      const miss = ['North', 'South'].map(r => [REG[r], D.market.filter(m => m.region === r && m.abs_ha == null).map(m => K.qlabel(m.period))]).filter(x => x[1].length);
      t = miss.length ? 'C&W chưa công bố hấp thụ: ' + miss.map(([r, q]) => `${r} ${q.join(', ')}`).join('; ') + '. Để trống, không nội suy.' : 'Đã đủ hấp thụ C&W theo quý trong kỳ dữ liệu.';
    }
    const q = qaRow(k);
    if (q.status === 'mitigated' && q.resolution) t += ' Đã giảm nhẹ: ' + q.resolution;
    return t;
  }
  const STAGE = {NEW_LAUNCH: 'Mới đưa ra thị trường', NEW_PROJECT: 'Dự án mới (chưa rõ trạng thái)', COMBINED_PROJECTS: 'Gộp 2 dự án', COMPANY_PIPELINE: 'Pipeline doanh nghiệp', REGIONAL_FORECAST: 'Dự phóng toàn vùng'};
  const STAGE_C = {NEW_LAUNCH: C.blue, NEW_PROJECT: C.grey, COMBINED_PROJECTS: C.plum, COMPANY_PIPELINE: C.teal};
  const TKC = {KBC: C.navy, IDC: C.blue, BCM: C.plum, SZC: C.teal, VGC: C.amber, LHG: '#6171C5', NTC: C.tealD, D2D: '#8997D6', SIP: C.grey};
  const PROV_NORM = s => { s = String(s || ''); if (/Hồ Chí Minh|HCM/.test(s)) return 'TP.HCM'; if (/Bắc Giang/.test(s)) return 'Bắc Ninh'; return s.replace(/\s*\(.*$/, '').trim(); };
  const TABS = [
    ['overview', 'Tổng quan KCN', 'Ngành đang ở đâu trong chu kỳ: cầu, cung, lấp đầy, giá thuê trong 30 giây.'],
    ['demand', 'Nhu cầu thuê & FDI', 'Cầu thuê đất thực tế đang tăng nhanh đến mức nào, và FDI có xác nhận không?'],
    ['supply', 'Nguồn cung & lấp đầy', 'Nguồn cung có tăng nhanh hơn nhu cầu không?'],
    ['rent', 'Giá thuê & địa phương', 'Khu vực nào có sức mạnh tăng giá, khu vực nào có nguy cơ dư cung?'],
    ['landbank', 'Quỹ đất & doanh nghiệp', 'Doanh nghiệp nào có quỹ đất phù hợp, ai đang chuyển cầu ngành thành hợp đồng mới?'],
    ['data', 'Dữ liệu & phương pháp', 'Số nào là thực tế, số nào ước tính; nguồn, định nghĩa và quy tắc kiểm soát.']
  ];
  const APPLY = {market: [], overview: ['r', 'src', 'from', 'to'], demand: ['r', 'src', 'from', 'to'], supply: ['r', 'from', 'to', 'seg', 'prov', 'stage'], rent: ['r', 'from', 'to', 'seg', 'prov'], landbank: ['co', 'prov'], data: ['r', 'src', 'from', 'to', 'prov', 'co']};
  const MOVE = {rent: ['bds-45']};  // 02/12/2026: bds-46 (đất cao su VDSC) thay bằng mục B dữ liệu Cao su; // 01/12/2026: Nhu cầu bỏ bds-09/10/47, IIP vẽ lại trong Chỉ báo bổ trợ; Quỹ đất bỏ bds-44 (dự phóng 2025F) // bds-41 (định giá) dời sang Tài chính ngành › Doanh nghiệp niêm yết
  const MOVE_TITLE = {demand: 'Chỉ báo cập nhật hằng tháng: FDI chế biến chế tạo, vốn thực hiện, IIP (Cục ĐTNN, NSO) · FDI theo quốc gia (VDSC)', supply: 'Đất cao su chuyển sang KCN (VDSC 01/2026): trình bày theo mốc pháp lý và triển khai; chưa cộng vào cung sẵn sàng khi chưa có trạng thái dự án làm căn cứ',
    rent: 'Giá chào thuê các KCN mở bán 2026 (VDSC 01/2026, nguồn khác C&W): USD/m² cho cả thời hạn thuê còn lại, giá chào chứ không phải giá giao dịch', landbank: 'Ký mới thực tế 2024 và dự phóng 2025–2026 của VDSC: thực hiện và kế hoạch/dự phóng ghi riêng, không ghép'};

  /* ---------- Xem trước ở Tổng quan và Bức tranh ngành (chạy cả khi chưa mở workspace) ---------- */
  function previewHtml() {
    const n = K.latest(D, 'North', 'occ'), s = K.latest(D, 'South', 'occ');
    const nb = n && K.change(D, 'North', 'occ', K.kOf(K.qk(n.period) - 4), n.period), sb = s && K.change(D, 'South', 'occ', K.kOf(K.qk(s.period) - 4), s.period);
    const c9 = D.absorption.find(a => a.period === '2026M9' && a.region === 'Vietnam');
    const yoy9 = c9 && /([+-]?\d+)%\s*YoY/.exec(c9.note || '');
    const pipe = K.pipelineRatios(D);
    const tile = (l, v, sub) => `<div class="kc-pv-t"><span>${l}</span><b>${v}</b><em>${sub}</em></div>`;
    return `<div class="kc-pv-h"><b>Khu công nghiệp</b><span>Workbook nghiên cứu KCN · dữ liệu đến ${esc(D.as_of ? D.as_of.split('-').reverse().join('/') : '')}</span></div><div class="kc-pv-g">` +
      (c9 ? tile('Hấp thụ đất 9T/2026 · CBRE Tier-1', `${nf(c9.value)} ha`, `${yoy9 ? sg(yoy9[1]) + '% so cùng kỳ (nguồn công bố)' : ''}`) : '') +
      (n ? tile(`Lấp đầy miền Bắc ${QL(n.period)}`, pf(n.occ, 1, false), nb && nb.ok ? `${ppf(nb.abs)} so cùng kỳ · C&W` : 'C&W') : '') +
      (s ? tile(`Lấp đầy miền Nam ${QL(s.period)}`, pf(s.occ, 1, false), sb && sb.ok ? `${ppf(sb.abs)} so cùng kỳ · C&W` : 'C&W') : '') +
      (pipe.length ? tile('Cung dự kiến 2026–2028', pipe.map(p => `${REG[p.region]} ${nf(p.pipeline)}`).join(' · ') + ' ha', 'dự phóng C&W, chưa phải đất sẵn sàng') : '') +
      `</div><a class="kc-pv-go" href="?kcn=demand#mt2" data-kcn-go="demand">Mở phân tích chi tiết →</a>`;
  }
  // Câu KCN ở "Vị trí trong chu kỳ" và chủ đề nóng "Quỹ đất KCN": cùng số với workspace, không giữ số tay.
  function regionLine(r) {
    const l = K.latest(D, r, 'occ'); if (!l) return '';
    const base = K.kOf(K.qk(l.period) - 4), oc = K.change(D, r, 'occ', base, l.period), sk = K.change(D, r, 'stock_ha', base, l.period);
    return `lấp đầy miền ${REG[r]} ${QL(l.period)} <b>${pf(l.occ, 1, false)}</b>${oc.ok ? ` (${ppf(oc.abs)} so cùng kỳ)` : ''}${sk.ok ? `, nguồn cung ${pf(sk.rel)}` : ''}`;
  }
  function fillNarrative() {
    const R = K.rules(D), has = id => R.fired.some(f => f.id === id);
    const c9 = D.absorption.find(a => a.period === '2026M9' && a.region === 'Vietnam'), y9 = c9 && /([+-]?\d+)%\s*YoY/.exec(c9.note || '');
    const fn = D.fdi_snap.find(f => f.sector === 'FDI_MFG' && f.ctype === 'registered_new'), yf = fn && /([+-]?\d+)%\s*YoY/.exec(fn.note || '');
    const head = [has('R1') ? 'cầu thuê phục hồi' : 'cầu thuê chưa rõ xu hướng', has('R2') ? 'cung mới vào nhanh hơn' : ''].filter(Boolean).join(', ');
    $$('[data-kcn-cycle]').forEach(n => { n.innerHTML = `<mark class="key-phrase">Khu công nghiệp: ${esc(head)}.</mark> ` +
      [c9 ? `Hấp thụ đất ${PL(c9.period)} (CBRE Tier-1) khoảng <b>${nf(c9.value)} ha</b>${y9 ? ` (${sg(y9[1])}%)` : ''}` : '', fn ? `FDI chế biến chế tạo cấp mới ${PL(fn.period)} <b>${nf(fn.value, 1)} tỷ USD</b>${yf ? ` (${sg(yf[1])}%)` : ''}` : '',
        regionLine('North'), regionLine('South')].filter(Boolean).join('; ') + `. <a href="?kcn=demand#mt2" data-kcn-go="demand">Chi tiết ở tab Bức tranh ngành</a>.`; });
    const pipe = K.pipelineRatios(D);
    $$('[data-kcn-topic="north"]').forEach(n => { const p = pipe.find(x => x.region === 'North'); n.innerHTML = `Miền Bắc: ${regionLine('North')}${p ? `; cung dự kiến 2026–2028 thêm <b>${nf(p.pipeline)} ha</b> (${pf(p.ratio, 0, false)} nguồn cung hiện hữu, dự phóng C&W)` : ''}.`; });
    $$('[data-kcn-topic="south"]').forEach(n => { const pts = K.provincePoints(D).filter(x => x.region === 'South'); n.innerHTML = `Miền Nam ${pts[0] ? QL(pts[0].period) : ''}: ${pts.map(x => `${esc(x.province_vi)} lấp đầy <b>${pf(x.occ, 1, false)}</b>, giá chào thuê ${pf(x.rent_yoy)} so cùng kỳ`).join('; ')} (C&W, địa giới sau sáp nhập).`; });
  }
  function fillPreviews() { $$('[data-kcn-preview]').forEach(n => { n.classList.add('kc-pv'); n.innerHTML = previewHtml(); }); fillNarrative(); }

  /* ---------- Trạng thái và bộ lọc ---------- */
  const QUARTERS = D ? [...new Set(D.market.map(m => m.period).concat(D.cbre.map(c => c.period)))].sort((a, b) => K.qk(a) - K.qk(b)) : [];
  const PROVS = D ? [...new Set(D.province.map(p => p.province_vi).concat(D.pipeline.filter(p => p.province !== 'Regional').map(p => p.province_vi), D.landbank.map(l => PROV_NORM(l.province))))].sort((a, b) => a.localeCompare(b, 'vi')) : [];
  const COS = D ? [...new Set(D.company.map(c => c.ticker).concat(D.coverage.map(c => c.ticker), ((D.lease_history || {}).series || []).map(s => s.ticker)))] : [];
  const st = {tab: 'market', mkR: 'North', mkQ: null, stage: 'all', r: 'both', src: 'all', from: QUARTERS[0], to: QUARTERS[QUARTERS.length - 1], seg: 'land', prov: 'all', co: 'all', unit: 'vnd', side: 'North', mOcc: K && K.TH.m_occ, mRent: K && K.TH.m_rent, ex: {set: 'facts', q: '', src: 'all', reg: 'all', cls: 'all'}};
  const pEnd = p => { const s = String(p || ''); let m; if ((m = /^(\d{4})Q([1-4])$/.exec(s))) return K.qk(s); if ((m = /^(\d{4})(FY|AGM)$/.exec(s))) return K.qk(m[1] + 'Q4'); if ((m = /^(\d{4})H1$/.exec(s))) return K.qk(m[1] + 'Q2'); if ((m = /^(\d{4})M(\d+)$/.exec(s))) return K.qk(m[1] + 'Q' + Math.ceil(+m[2] / 3)); if ((m = /^(\d{4})$/.exec(s))) return K.qk(m[1] + 'Q4'); return null; };
  // Quý: nằm trong khoảng. Kỳ lũy kế (năm, H1, 9T, 10T): giao với khoảng (kỳ bắt đầu từ Q1 cùng năm).
  const inRange = p => { const k = pEnd(p); if (k == null) return true; const q = /^\d{4}Q[1-4]$/.test(String(p)), a = q ? k : Math.floor(k / 4) * 4; return a <= K.qk(st.to) && k >= K.qk(st.from); };
  const regOn = r => st.r === 'both' || st.r === r || r === 'Vietnam';
  const srcOn = rep => st.src === 'all' || (st.src === 'cw' && rep === 'C&W') || (st.src === 'cbre' && rep === 'CBRE');
  const labelsInRange = () => QUARTERS.filter(q => inRange(q));
  // Tham số tab con chỉ đọc khi đang mở #mt2 (tham số của tab lớn khác không đổi đích). #mt2 không có kcn= thì mở Toàn thị trường.
  function readUrl() {
    const u = new URLSearchParams(location.search), mine = location.hash === '#mt2', k = mine ? u.get('kcn') : null;
    st.tab = ['market', 'demand', 'supply', 'rent', 'landbank', 'policy'].includes(k) ? k : 'market';
    if (mine && ['North', 'South'].includes(u.get('mr'))) st.mkR = u.get('mr');
    if (mine && QUARTERS.includes(u.get('mq'))) st.mkQ = u.get('mq');
    if (mine && ['decision', 'infra', 'launch', 'unverified'].includes(u.get('stage'))) st.stage = u.get('stage');
    [['r', ['both', 'North', 'South']], ['src', ['all', 'cw', 'cbre']], ['seg', ['land', 'RBF', 'RBW']]].forEach(([k, ok]) => { if (ok.includes(u.get(k))) st[k] = u.get(k); });
    if (QUARTERS.includes(u.get('from'))) st.from = u.get('from');
    if (QUARTERS.includes(u.get('to'))) st.to = u.get('to');
    if (PROVS.includes(u.get('prov'))) st.prov = u.get('prov');
    if (COS.includes(u.get('co'))) st.co = u.get('co');
  }
  function writeUrl(push) {
    const u = new URLSearchParams(location.search);
    ['ov', 'fin'].forEach(k => u.delete(k)); // tham số của tab lớn khác
    u.set('kcn', st.tab);
    [['r', 'both'], ['src', 'all'], ['seg', 'land'], ['prov', 'all'], ['co', 'all'], ['stage', 'all'], ['from', QUARTERS[0]], ['to', QUARTERS[QUARTERS.length - 1]]].forEach(([k, def]) => { if (st[k] && st[k] !== def) u.set(k, st[k]); else u.delete(k); });
    if (st.tab === 'market') { if (st.mkR !== 'North') u.set('mr', st.mkR); else u.delete('mr'); if (st.mkQ && st.mkQ !== QUARTERS.filter(q => D.market.some(m => m.period === q)).pop()) u.set('mq', st.mkQ); else u.delete('mq'); } else { u.delete('mr'); u.delete('mq'); }
    const url = '?' + u.toString() + '#mt2';
    if (url === location.search + location.hash) return;
    if (push) history.pushState({kcn: st.tab}, '', url); else history.replaceState(history.state, '', url);
  }

  /* ---------- Chart.js ---------- */
  const hatchCache = {};
  function hatch(color) {
    if (hatchCache[color]) return hatchCache[color];
    const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 8, 8); x.strokeStyle = color; x.lineWidth = 2;
    x.beginPath(); x.moveTo(0, 8); x.lineTo(8, 0); x.moveTo(-2, 2); x.lineTo(2, -2); x.moveTo(6, 10); x.lineTo(10, 6); x.stroke();
    return (hatchCache[color] = x.createPattern(c, 'repeat'));
  }
  const markers = {id: 'kcMarkers', afterDatasetsDraw(ch) {
    const items = (ch.options.plugins.kcMarkers || {}).items || []; if (!items.length) return;
    const x = ch.scales.x, a = ch.chartArea, ctx = ch.ctx;
    items.forEach(m => {
      const i = ch.data.labels.indexOf(m.label); if (i <= 0) return;
      const px = (x.getPixelForValue(i) + x.getPixelForValue(i - 1)) / 2;
      const strong = !!(m.left || m.right);
      ctx.save(); ctx.strokeStyle = strong ? '#5a6682' : '#7a8399'; ctx.setLineDash([4, 4]); ctx.lineWidth = strong ? 1.5 : 1; ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = '#5a6682'; ctx.font = '600 10.5px Inter,Arial,sans-serif'; ctx.textBaseline = 'top';
      // Chỉ nhãn mốc hai bên (trước/sau sáp nhập), không ghi nhận định lên chart (27/11/2026).
      if (m.left) { ctx.textAlign = 'right'; ctx.fillText(m.left, px - 6, a.top + 2); }
      if (m.right) { ctx.textAlign = 'left'; ctx.fillText(m.right, px + 6, a.top + 2); }
      ctx.restore();
    });
  }};
  const missing = {id: 'kcMissing', afterDatasetsDraw(ch) {
    const on = (ch.options.plugins.kcMissing || {}).show; if (!on) return;
    const ctx = ch.ctx, y = ch.scales.y; if (!y) return;
    const base = y.getPixelForValue(Math.max(0, y.min));
    ch.data.labels.forEach((_, i) => {
      const anyBar = ch.data.datasets.some(d => d.type !== 'line' && d.kcMissing);
      if (!anyBar) return;
      const hole = ch.data.datasets.filter((d, k) => d.kcMissing && ch.isDatasetVisible(k) && d.data[i] == null);
      hole.forEach(d => {
        const k = ch.data.datasets.indexOf(d), meta = ch.getDatasetMeta(k), p = meta.data[i]; if (!p) return;
        ctx.save(); ctx.strokeStyle = '#9aa3b5'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p.x, base - 5, 3, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      });
    });
  }};
  const valueLabels = {id: 'kcLabels', afterDatasetsDraw(ch) {
    const o = ch.data.kcLabels; if (!o || !o.show) return; // trong data: Chart.js không biến fmt thành tùy chọn scriptable
    const ctx = ch.ctx; ctx.save(); ctx.font = '600 11px Inter,Arial,sans-serif'; ctx.fillStyle = '#303540';
    ch.data.datasets.forEach((d, k) => { if (!ch.isDatasetVisible(k) || (o.only && !o.only.includes(k))) return; ch.getDatasetMeta(k).data.forEach((p, i) => { const v = d.data[i]; const val = typeof v === 'object' && v ? v.y : v; if (!fin(val)) return; const t = o.fmt ? o.fmt(val, i, d) : nf(val); if (ch.options.indexAxis === 'y') { ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, p.x + 4, p.y); } else { ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(t, p.x, p.y - 4); } }); });
    ctx.restore();
  }};
  const quadLines = {id: 'kcQuad', beforeDatasetsDraw(ch) {
    const q = ch.options.plugins.kcQuad; if (!q) return;
    const {x, y} = ch.scales, a = ch.chartArea, ctx = ch.ctx, px = x.getPixelForValue(q.x), py = y.getPixelForValue(q.y);
    ctx.save(); ctx.fillStyle = 'rgba(41,56,168,.05)'; ctx.fillRect(px, a.top, a.right - px, py - a.top); ctx.fillStyle = 'rgba(161,53,43,.05)'; ctx.fillRect(a.left, py, px - a.left, a.bottom - py);
    ctx.strokeStyle = '#7a8399'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.moveTo(a.left, py); ctx.lineTo(a.right, py); ctx.stroke();
    ctx.setLineDash([]); ctx.font = '600 10.5px Inter,Arial,sans-serif'; ctx.fillStyle = '#5a6682';
    ctx.textAlign = 'right'; ctx.fillText('Lấp đầy cao · giá tăng', a.right - 4, a.top + 12); ctx.textAlign = 'left'; ctx.fillText('Lấp đầy thấp · giá yếu', a.left + 4, a.bottom - 6);
    ctx.restore();
  }, afterDatasetsDraw(ch) {
    const q = ch.options.plugins.kcQuad; if (!q) return;
    const ctx = ch.ctx; ctx.save(); ctx.font = '700 11.5px Inter,Arial,sans-serif'; ctx.fillStyle = '#1D2678'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ch.data.datasets.forEach((d, k) => ch.getDatasetMeta(k).data.forEach((p, i) => { const r = d.data[i]; if (r && r.name) ctx.fillText(r.name, p.x + 8, p.y); }));
    ctx.restore();
  }};
  const PLUGINS = [markers, missing, valueLabels, quadLines];

  function tooltipLines(c, unit, fmt) {
    const d = c.dataset, m = (d.kcMeta || [])[c.dataIndex] || {};
    const raw = typeof c.raw === 'object' && c.raw ? c.raw.y : c.raw;
    const out = [`${d.label}: ${fmt ? fmt(raw) : nf(raw, 1)}${unit ? ' ' + unit : ''}`];
    return out;
  }
  function afterLines(c) {
    const m = (c.dataset.kcMeta || [])[c.dataIndex]; if (!m) return [];
    const out = [];
    if (m.period) out.push('Kỳ: ' + PL(m.period));
    if (m.cls) out.push('Loại số: ' + ((CLS[m.cls] || [])[0] || m.cls));
    if (m.src) out.push('Nguồn: ' + srcName(m.src));
    if (m.web) out.push('Bổ sung từ nguồn web (có trích dẫn ở tab Dữ liệu)');
    if (m.replaced != null) out.push(`Thay số ước tính cũ: ${nf(m.replaced)}`);
    if (m.extra) [].concat(m.extra).forEach(t => out.push(t));
    return out;
  }
  function combo(o) {
    const datasets = o.sets.map(s => {
      const base = {label: s.label, data: s.data, yAxisID: s.axis || 'y', kcMeta: s.meta, kcMissing: !!s.missing, hidden: !!s.hidden};
      if (s.type === 'line') {
        const est = s.est || [];
        return {...base, type: 'line', order: 0, borderColor: s.color, backgroundColor: s.color, borderWidth: 2.2, tension: 0, spanGaps: false, borderDash: s.dash || [],
          pointRadius: s.data.map((v, i) => (v == null ? 0 : est[i] ? 4 : 3)), pointHoverRadius: 5, pointBackgroundColor: s.data.map((_, i) => (est[i] ? '#fff' : s.color)), pointBorderColor: s.color,
          segment: {borderDash: ctx => (est[ctx.p1DataIndex] || est[ctx.p0DataIndex] ? [5, 4] : s.dash || undefined)}};
      }
      const est = s.est || [];
      return {...base, type: 'bar', order: 1, stack: s.stack, backgroundColor: s.data.map((_, i) => (est[i] ? hatch(s.color) : s.color)), borderColor: s.color,
        borderWidth: s.data.map((_, i) => (est[i] ? 1.5 : 0)), borderRadius: 3, maxBarThickness: o.horizontal ? 22 : 38};
    });
    const axis = (a, pos) => ({position: pos, beginAtZero: a.zero !== false, min: a.min, max: a.max, stacked: !!o.stacked && pos === 'left', grid: {color: pos === 'left' ? '#EEF0F6' : 'transparent'}, border: {display: false},
      title: {display: !!a.title, text: a.title, color: '#5a6682', font: {size: 11.5, weight: '600'}}, ticks: {color: '#475069', font: {size: 12}, callback: v => (a.tick ? a.tick(v) : nf(v, a.digits || 0))}});
    const cat = {stacked: !!o.stacked, grid: {display: false}, border: {color: '#D6DDE8'}, ticks: {color: '#475069', font: {size: 12}, autoSkip: !o.allTicks, maxRotation: o.horizontal ? 0 : 40}};
    const scales = o.horizontal ? {y: cat, x: axis(o.y, 'left')} : {x: cat, y: axis(o.y, 'left')};
    if (o.y2) scales.y2 = {...axis(o.y2, 'right'), stacked: false};
    if (o.horizontal) { scales.x.position = 'bottom'; }
    return {type: 'bar', data: {labels: o.labels, datasets, kcLabels: o.labelsCfg || {show: false}}, plugins: PLUGINS,
      options: {responsive: true, maintainAspectRatio: false, animation: false, indexAxis: o.horizontal ? 'y' : 'x', interaction: {mode: o.horizontal ? 'nearest' : 'index', intersect: !!o.horizontal},
        layout: {padding: {right: o.horizontal ? 40 : 6, top: 14}}, scales,
        plugins: {legend: {display: false}, kcMarkers: {items: o.markers || []}, kcMissing: {show: !!o.missing},
          tooltip: {backgroundColor: '#1D2678', padding: 10, cornerRadius: 8, filter: c => (typeof c.raw === 'object' && c.raw ? fin(c.raw.y) : fin(c.raw)),
            callbacks: {title: x => (x[0] ? (o.tipTitle ? o.tipTitle(x[0].dataIndex) : x[0].label) : ''), label: c => tooltipLines(c, c.dataset.yAxisID === 'y2' ? (o.y2 && o.y2.unit) : (o.y.unit), c.dataset.yAxisID === 'y2' ? (o.y2 && o.y2.fmt) : o.y.fmt), afterLabel: afterLines}}}}};
  }
  // Vẽ khi khung đã có chiều rộng; khung ẩn thì để chờ, khi hiện ra mới dựng (Chart.js không đo được node ẩn).
  function draw(host, cfg) {
    if (!host || !window.Chart) { if (host) host.innerHTML = '<p class="kc-gap">Không tải được thư viện chart.</p>'; return; }
    $$('canvas', host).forEach(c => Chart.getChart(c) && Chart.getChart(c).destroy());
    host.innerHTML = '<canvas role="img"></canvas>';
    host._kcCfg = cfg;
    if (host.clientWidth > 10) host._kcChart = new Chart(host.firstChild, cfg);
  }
  const refit = root => setTimeout(() => {
    $$('.kc-plot', root).forEach(h => { if (h._kcCfg && h.clientWidth > 10) { const c = h.querySelector('canvas'), ch = c && Chart.getChart(c); if (!ch) h._kcChart = new Chart(c, h._kcCfg); else if (Math.abs(ch.width - h.clientWidth) > 6) ch.resize(); } });
    $$('canvas', root).forEach(c => { if (c.closest('.kc-plot')) return; const old = c.offsetParent && c.clientWidth < 10 && window.Chart && Chart.getChart(c); if (!old) return; const cfg = old.config, keep = {$ctFmt: old.$ctFmt, $ctId: old.$ctId}; old.destroy(); Object.assign(new Chart(c, {type: cfg.type, data: cfg.data, options: cfg.options, plugins: cfg.plugins}), keep); });
  }, 40);

  /* ---------- Khung card ---------- */
  let popo;
  function pop(btn, html) {
    if (!popo) { popo = el('div', 'kc-pop'); popo.setAttribute('role', 'dialog'); document.body.append(popo); document.addEventListener('click', e => { if (popo && !popo.hidden && !popo.contains(e.target) && !e.target.closest('[data-kc-pop]')) popo.hidden = true; }); document.addEventListener('keydown', e => { if (e.key === 'Escape' && popo) popo.hidden = true; }); }
    if (!popo.hidden && popo._for === btn) { popo.hidden = true; return; }
    popo.innerHTML = html; popo.hidden = false; popo._for = btn;
    const r = btn.getBoundingClientRect(), w = Math.min(360, innerWidth - 24);
    popo.style.width = w + 'px'; popo.style.left = Math.max(12, Math.min(r.right - w, innerWidth - w - 12)) + scrollX + 'px'; popo.style.top = r.bottom + 6 + scrollY + 'px';
  }
  function csvOf(t) { const q = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }; return '﻿' + [t.head].concat(t.rows).map(r => r.map(q).join(',')).join('\n'); }
  function download(name, text) { const b = new Blob([text], {type: 'text/csv;charset=utf-8'}), a = el('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  const tableHtml = t => `<div class="tablewrap kc-tw" data-no-fold><table class="kc-t" data-no-fold><thead><tr>${t.head.map(h => `<th>${esc(h === 'Source_ID' ? 'Nguồn' : h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map((c, j) => `<td>${c == null ? '<span class="kc-na">—</span>' : t.head[j] === 'Source_ID' ? srcA(c) : esc(c)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${t.head.length}">Không có dòng nào trong bộ lọc hiện tại.</td></tr>`}</tbody></table></div>`;
  // Một card chart: tiêu đề · đơn vị/kỳ · công cụ (cảnh báo dữ liệu, nguồn, bảng, CSV) · chart · một dòng nhận định.
  // Dòng "Nguồn: …" hiện sẵn dưới mọi thẻ (quy tắc trang Điện, 26/11/2026): gộp mã nguồn của workbook thành tên tổ chức, link tới bản gần nhất.
  const SRC_ORG = [[/^CWDN$/, 'Ban quản lý các KCN Đồng Nai'], [/^(WEB_)?CW/, 'Cushman & Wakefield'], [/CBRE/, 'CBRE'], [/^VIETCAP/, 'Vietcap'], [/^SSI/, 'SSI Research'], [/^MFGHIST$/, 'Vietnam Briefing (số Bộ KH&ĐT)'],
    [/^NSO/, 'Cục Thống kê'], [/^HSC/, 'HSC Research'], [/^IDICO/, 'BCTN IDICO'], [/^VGC$/, 'Viglacera'], [/^SHINHAN$/, 'Shinhan Securities'], [/^HPADMIN$/, 'UBND Hải Phòng']];
  function srcLine(o) {
    const ids = [...new Set((o.srcs || []).filter(Boolean))], by = new Map();
    ids.forEach(id => { const org = (SRC_ORG.find(([re]) => re.test(id)) || [])[1] || id, u = D && D.sources[id] && D.sources[id].url; if (!by.has(org) || u) by.set(org, u || by.get(org)); });
    const txt = [...by].map(([org, u]) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(org)}</a>` : esc(org)).join(' · ');
    if (o.srcHtml) return o.srcHtml;
    return [txt, o.srcText ? esc(o.srcText) : ''].filter(Boolean).join(' · ') || 'BCTN 2025 của doanh nghiệp (workbook nghiên cứu KCN)';
  }
  // Đơn vị: o.unit, nếu không có thì phần đầu của dòng phụ cũ (trước dấu ·), bỏ thẻ HTML.
  const unitOf = o => { if (o.unit != null) return o.unit; const t = String(o.sub || '').replace(/<[^>]+>/g, '').split(' · ')[0].trim(); return t.length <= 60 ? esc(t) : ''; };
  function card(o) {
    const c = el('div', 'card kc-card' + (o.wide ? ' kc-wide' : ''));
    Object.assign(c.dataset, {blockId: o.id, updateKind: o.kind || 'document', cadence: o.cadence || 'quarterly', refreshStatus: 'snapshot'});
    const qa = (o.qa || []).filter(qaOpen);
    c.innerHTML = `<div class="kc-ch"><div class="kc-tt"><div class="chart-title">${esc(o.title)}</div></div><div class="kc-tools">` +
      (qa.length ? `<button type="button" class="kc-tool kc-warn" data-kc-pop="qa" aria-label="Cảnh báo dữ liệu (${qa.length})">⚠ ${qa.length}</button>` : '') +
      (o.srcs && o.srcs.length ? '<button type="button" class="kc-tool" data-kc-pop="src" aria-label="Nguồn">ⓘ Nguồn</button>' : '') +
      (o.table ? '<button type="button" class="kc-tool" data-kc-tbl aria-pressed="false">Bảng</button><button type="button" class="kc-tool" data-kc-csv>CSV</button>' : '') + `</div></div>` +
      (o.controls ? `<div class="kc-ctl" role="group">${o.controls}</div>` : '') +
      (o.body ? `<div class="kc-body">${o.body}</div>` : `<div class="kc-plot" style="height:${o.height || 280}px"></div>`) + (o.legend ? `<div class="kc-legend">${o.legend}</div>` : '') +
      (o.nums && o.take ? `<div class="kc-take kc-nums">${o.take}</div>` : '') + (unitOf(o) ? `<div class="kc-unit">Đơn vị: ${unitOf(o)}</div>` : '') + `<div class="pw-src">Nguồn: ${srcLine(o)}</div>` + '<div class="kc-tblbox" hidden></div>';
    const qb = c.querySelector('[data-kc-pop="qa"]'); if (qb) qb.onclick = () => pop(qb, `<h4>Cảnh báo dữ liệu</h4><ul>${qa.map(k => `<li><b>${esc(ISSUE_TITLE[k] || k)}</b>: ${esc(issueText(k))}</li>`).join('')}</ul>`);
    const sb = c.querySelector('[data-kc-pop="src"]'); if (sb) sb.onclick = () => pop(sb, `<h4>Nguồn</h4><ul>${[...new Set(o.srcs)].map(id => `<li>${srcA(id)} · ${esc((D.sources[id] || {}).what || '')}${(D.sources[id] || {}).checked ? ` <span class="kc-na">· kiểm ${esc(D.sources[id].checked.split('-').reverse().join('/'))}</span>` : ''}</li>`).join('')}</ul>${o.method ? `<p>${o.method}</p>` : ''}`);
    const tb = c.querySelector('[data-kc-tbl]'); if (tb) tb.onclick = () => { const box = c.querySelector('.kc-tblbox'), on = tb.getAttribute('aria-pressed') !== 'true'; tb.setAttribute('aria-pressed', String(on)); box.hidden = !on; if (on) box.innerHTML = tableHtml(o.table()); };
    const cb = c.querySelector('[data-kc-csv]'); if (cb) cb.onclick = () => download(`kcn-${o.id}.csv`, csvOf(o.table()));
    c._draw = o.draw; return c;
  }
  function paint(root) { $$('.kc-card', root).forEach(c => { if (c._draw && !c._drawn) { const h = c.querySelector('.kc-plot'); if (h) { c._drawn = true; try { c._draw(h, c); } catch (e) { h.innerHTML = '<p class="kc-gap">Không vẽ được chart này.</p>'; console.error(e); } } } }); }
  const kpi = o => `<div class="kc-kpi"><span class="kc-kl">${esc(o.label)}</span><b>${o.value}</b>${o.delta ? `<em class="${o.dcls || ''}">${o.delta}</em>` : ''}<small>${o.sub || ''}</small></div>`;
  // 27/11/2026 (người dùng): tắt hàng ô số đầu tab con. 28/11/2026 (người dùng: "lấy DB ngành điện làm tiêu chuẩn", DASHBOARD_WORKFLOW §42):
  // dựng lại hàng 2–4 ô số theo mẫu Điện (.pp-kpis > .kpi), chỉ ở sub-tab Bức tranh ngành; Tổng quan (chu kỳ) và tab Dữ liệu vẫn không hiện.
  let kpiOn = false;
  const kpis = arr => { if (!kpiOn) return ''; const t = arr.filter(Boolean).slice(0, 4); if (t.length < 2) return '';
    return `<section class="grid kpis pp-kpis">${t.map(o => `<div class="kpi pp-kpi"><div class="label l">${esc(o.label)}</div><div class="value v">${o.value}</div><div class="delta ${o.dcls || ''}">${o.delta || ''}</div><div class="sub s">${o.sub || ''}</div></div>`).join('')}</section>`; };
  const section = (num, title, q) => el('div', 'kc-sec-h', `<span class="kc-num">${esc(num)}</span><div><h3>${esc(title)}</h3>${q ? `<p>${q}</p>` : ''}</div>`);
  function insightCard(f) {
    return `<article class="kc-ins kc-ins-${esc(f.id)}"><header><span class="kc-rule">${esc(f.id)}</span><span class="kc-scope">${esc(f.scope)}</span></header><h4>${esc(f.headline)}</h4>` +
      `<ul class="kc-ev">${f.evidence.map(e => `<li>${esc(e)}</li>`).join('')}</ul><dl><dt>Diễn giải</dt><dd>${esc(f.interp)}</dd><dt>Hàm ý đầu tư</dt><dd>${esc(f.implication)}</dd></dl>` +
      `<footer><span>Nguồn: ${f.sources.map(s => srcA(s)).join(', ') || '—'}${f.link ? ` · <a href="${esc(f.link)}" target="_blank" rel="noopener">BCTN ↗</a>` : ''}</span><span class="kc-na" title="Ngưỡng của quy tắc">${esc(f.threshold)}</span>${f.tab && f.tab !== st.tab ? `<button type="button" class="kc-link" data-kcn-go="${esc(f.tab)}">Xem chart →</button>` : ''}</footer></article>`;
  }

  /* ---------- Dữ liệu dùng chung ---------- */
  const SERIES = D ? K.absorptionSeries(D) : [];
  const metaQ = (row, cls, extra) => row ? {period: row.period, cls, src: row.src, extra} : null;
  const latestBy = (r, k) => K.latest(D, r, k);
  function regionsOn() { return ['North', 'South'].filter(regOn); }

  /* ===================== 1. Tổng quan ===================== */
  function absorptionCard(id, opt = {}) {
    const labels = labelsInRange();
    const ser = SERIES.filter(s => regOn(s.region) && srcOn(s.reporter));
    // C&W trước và sau mốc là hai phạm vi; gộp vào một cột theo vùng nhưng tooltip ghi phạm vi và có vạch mốc.
    const groups = {};
    ser.forEach(s => { const k = s.reporter + ':' + s.region; (groups[k] = groups[k] || []).push(s); });
    const sets = Object.entries(groups).map(([k, arr]) => {
      const pts = arr.flatMap(s => s.points.map(p => ({...p, coverage: s.coverage})));
      const at = q => pts.find(p => p.period === q);
      return {label: `${k.split(':')[0]} · ${REG[k.split(':')[1]]}`, type: 'bar', color: RC[k], missing: k.startsWith('C&W'), data: labels.map(q => (at(q) ? at(q).value : null)), est: labels.map(q => (at(q) ? at(q).cls === 'ESTIMATE' : false)),
        meta: labels.map(q => { const p = at(q); return p ? {period: q, cls: p.cls, src: p.src, web: p.web, replaced: p.replaced, extra: [p.coverage === 'C&W_PRE_2025Q3' ? 'Phạm vi: trước sáp nhập' : p.coverage === 'C&W_POST_2025_MERGER' ? 'Phạm vi: sau sáp nhập' : 'Phạm vi: KCN Tier-1 (CBRE)'].concat(p.lower ? [`CBRE gốc ghi ">${nf(p.lower)} ha"`] : [])} : null; })};
    });
    const rolls = ser.map(s => ({s, r: K.rolling4(s)}));
    rolls.filter(x => x.r.ok).forEach(x => sets.push({label: `Rolling 4Q · ${x.s.reporter} ${REG[x.s.region]}`, type: 'line', color: RC[x.s.reporter + ':' + x.s.region], data: labels.map(q => { const v = x.r.values.find(p => p.period === q); return v ? v.value : null; }), est: labels.map(q => !!(x.r.values.find(p => p.period === q) || {}).est)}));
    const noRoll = rolls.filter(x => !x.r.ok);
    const legend = sets.map(s => `<span><i style="background:${s.color}"></i>${esc(s.label)}</span>`).join('') + `<span><i class="kc-hatch"></i>Ước tính</span><span><i class="kc-hole"></i>Quý chưa công bố</span>`;
    const t = () => ({head: ['Kỳ', 'Nguồn', 'Vùng', 'Phạm vi', 'Hấp thụ (ha)', 'Loại số', 'Source_ID', 'Ghi chú'], rows: ser.flatMap(s => s.points.filter(p => inRange(p.period)).map(p => [QL(p.period), s.reporter, REG[s.region], s.coverage, p.value, (CLS[p.cls] || [])[0] || p.cls, p.src, p.note]))});
    return card({id, title: 'Diện tích hấp thụ thuần — theo quý', sub: `ha · ${QL(labels[0])}–${QL(labels[labels.length - 1])} · C&W và CBRE là hai chuỗi riêng, không cộng`, qa: ['MIXED_CBRE_CW', 'GEOGRAPHY_REBASE', 'Q3_CBRE_RESIDUAL_ONLY', 'ABSORPTION_GAPS'],
      srcs: ser.flatMap(s => s.points.map(p => p.src)), table: t, legend, wide: opt.wide, height: opt.height || 290,
      take: noRoll.length && !rolls.some(x => x.r.ok) ? `Rolling 4 quý chưa tính được: ${esc(noRoll[0].r.reason.replace(/^Cần/, 'cần'))}` : '',
      draw: h => draw(h, combo({labels: labels.map(QL), sets, y: {unit: 'ha', title: 'ha'}, markers: K.qk(st.from) < K.qk(D.rebase) && K.qk(st.to) >= K.qk(D.rebase) ? [{label: QL(D.rebase), text: 'Đổi phạm vi C&W'}] : [], missing: true}))});
  }
  function stockOccCard(id, region, opt = {}) {
    const rows = K.marketRows(D, region).filter(m => inRange(m.period));
    const L = rows.map(m => QL(m.period)), m = (m0, cls, extra) => metaQ(m0, cls, extra);
    const sets = [
      {label: 'Đã lấp đầy (proxy)', type: 'bar', stack: 's', color: region === 'North' ? C.blue : C.tealD, data: rows.map(r => r.occupied_proxy), meta: rows.map(r => m(r, 'PROXY', ['= nguồn cung × lấp đầy']))},
      {label: 'Đất trống (proxy)', type: 'bar', stack: 's', color: '#C9D3EE', data: rows.map(r => r.vacant_proxy), meta: rows.map(r => m(r, 'PROXY', ['= nguồn cung × (1 − lấp đầy)', `Nguồn cung: ${nf(r.stock_ha)} ha (${r.precision === 'APPROX' ? 'xấp xỉ' : r.precision === 'EXACT' ? 'chính xác' : 'thứ cấp'})`]))},
      {label: 'Lấp đầy · trước sáp nhập', type: 'line', axis: 'y2', color: C.plum, dash: [2, 3], data: rows.map(r => (r.cohort === 'PRE' ? r.occ * 100 : null)), meta: rows.map(r => m(r, 'ACTUAL'))},
      {label: 'Lấp đầy · sau sáp nhập', type: 'line', axis: 'y2', color: C.plum, data: rows.map(r => (r.cohort === 'POST' ? r.occ * 100 : null)), meta: rows.map(r => m(r, 'ACTUAL'))}
    ];
    const legend = sets.map(s => `<span><i style="background:${s.color}${s.dash ? ';opacity:.6' : ''}"></i>${esc(s.label)}</span>`).join('');
    const t = () => ({head: ['Kỳ', 'Vùng', 'Phạm vi', 'Nguồn cung (ha)', 'Lấp đầy', 'Đã lấp (proxy, ha)', 'Đất trống (proxy, ha)', 'Độ chính xác', 'Source_ID'], rows: rows.map(r => [QL(r.period), REG[region], r.cohort === 'PRE' ? 'Trước sáp nhập' : 'Sau sáp nhập', r.stock_ha, pf(r.occ, 1, false), Math.round(r.occupied_proxy), Math.round(r.vacant_proxy), r.precision, r.src])});
    return card({id, title: `Nguồn cung, đã lấp đầy và đất trống — miền ${REG[region]}`, sub: 'ha (cột) · lấp đầy % (đường, trục phải) · proxy = nguồn cung × lấp đầy, không phải hấp thụ', qa: ['GEOGRAPHY_REBASE'].concat(region === 'South' ? ['STOCK_REVISIONS', 'OCCUPANCY_QOQ_CONFLICT'] : ['SECONDARY_STOCK_VALUE']),
      srcs: rows.map(r => r.src), table: t, legend, controls: opt.controls, height: opt.height || 290,
      draw: h => draw(h, combo({labels: L, sets, stacked: true, y: {unit: 'ha', title: 'ha'}, y2: {unit: '%', fmt: v => nf(v, 1), zero: false, min: 50, max: 90, title: 'lấp đầy %'}, markers: L.includes(QL(D.rebase)) && L.indexOf(QL(D.rebase)) > 0 ? [{label: QL(D.rebase), text: 'Đổi phạm vi C&W'}] : []}))});
  }
  function regimeBlock() {
    const all = ['North', 'South'].filter(regOn).flatMap(r => K.regimes(D, r)).filter(g => inRange(g.to));
    const cls = {demand_exceeds: 'up', supply_faster: 'warn', weak_demand: 'dn', supply_slows: 'nt', abs_up_occ_flat: 'nt', abs_down_occ_flat: 'nt'};
    const rows = all.map(g => `<tr><td>${REG[g.region]}</td><td>${QL(g.from)} → ${QL(g.to)}</td><td>${g.cohort === 'PRE' ? 'Trước sáp nhập' : 'Sau sáp nhập'}</td><td>${nf(g.absFrom)} → ${nf(g.absTo)} ha</td><td>${pf(g.occFrom, 1, false)} → ${pf(g.occTo, 1, false)}</td><td><span class="kc-chip kc-${cls[g.key]}">${esc(K.REGIME_TEXT[g.key])}</span></td></tr>`).join('');
    return `<div class="tablewrap" data-no-fold><table class="kc-t" data-no-fold><thead><tr><th>Vùng</th><th>Hai quý</th><th>Phạm vi</th><th>Hấp thụ C&W</th><th>Lấp đầy C&W</th><th>Trạng thái</th></tr></thead><tbody>${rows || '<tr><td colspan="6">Không có cặp quý hợp lệ trong bộ lọc.</td></tr>'}</tbody></table></div>`;
  }
  function renderOverview(box) {
    const rs = regionsOn(), occ = r => latestBy(r, 'occ'), usd = r => latestBy(r, 'ask_usd'), vnd = r => latestBy(r, 'ask_vnd');
    const occCh = r => { const l = occ(r); return l && K.change(D, r, 'occ', K.kOf(K.qk(l.period) - 4), l.period); };
    const c9 = D.absorption.find(a => a.period === '2026M9' && a.region === 'Vietnam'), y9 = c9 && /([+-]?\d+)%\s*YoY/.exec(c9.note || '');
    const cb = SERIES.filter(s => s.reporter === 'CBRE' && regOn(s.region)), lastAct = cb.map(s => ({s, p: s.points.filter(p => p.cls !== 'ESTIMATE').pop()})).filter(x => x.p);
    const pipe = K.pipelineRatios(D).filter(p => regOn(p.region));
    box.append(el('div', '', kpis([
      c9 && {label: 'Hấp thụ đất 9T/2026 · CBRE Tier-1', value: `${nf(c9.value)} ha`, delta: y9 ? `${sg(y9[1])}% so cùng kỳ` : '', dcls: 'up', sub: `${chip('REPORTED', 'Nguồn công bố')} ${srcA(c9.src)} · xấp xỉ`},
      lastAct.length && {label: `Hấp thụ quý gần nhất · CBRE ${QL(lastAct[0].p.period)}`, value: lastAct.map(x => `${REG[x.s.region]} ${x.p.cls === 'LOWER_BOUND' ? '>' : ''}${nf(x.p.value)}`).join(' · ') + ' ha', sub: lastAct.map(x => `${REG[x.s.region]} ${chip(x.p.cls)}`).join(' ') + (lastAct.some(x => x.p.cls === 'DERIVED') ? ' Nam = 9T − H1' : '')},
      ...rs.map(r => { const l = occ(r), c = occCh(r); return l && {label: `Lấp đầy miền ${REG[r]} ${QL(l.period)}`, value: pf(l.occ, 1, false), delta: c && c.ok ? `${ppf(c.abs)} so ${QL(c.from.period)}` : '', dcls: c && c.ok ? (c.abs < 0 ? 'dn' : 'up') : '', sub: `cùng phạm vi · ${srcA(l.src)}`}; }),
      {label: 'Giá chào thuê đất', value: rs.map(r => { const u = usd(r); return u ? `${REG[r]} ${nf(u.ask_usd, 1)}` : ''; }).join(' · ') + ' USD/m²/kỳ', sub: `${QL((usd(rs[0]) || {}).period)} · ${QL((vnd(rs[0]) || {}).period)} chuyển sang VND: ${rs.map(r => { const v = vnd(r); return v ? `${REG[r]} ${nf(v.ask_vnd / 1e6, 3)}` : ''; }).join(' · ')} triệu đ/m²/kỳ`},
      pipe.length && {label: 'Nguồn cung / cung dự kiến 2026–2028', value: pipe.map(p => `${REG[p.region]} ${nf(p.stock)}`).join(' · ') + ' ha', sub: `Dự kiến thêm ${pipe.map(p => `${REG[p.region]} ${nf(p.pipeline)}`).join(' · ')} ha ${chip('FORECAST')}`}
    ])));
    box.append(section('A', 'Chu kỳ KCN: hấp thụ, nguồn cung, lấp đầy', 'Bốn trạng thái chỉ được gán khi hai quý liền nhau cùng phạm vi khảo sát có đủ hấp thụ và lấp đầy.'));
    const g = el('div', 'kc-grid');
    g.append(absorptionCard('kcn-ov-abs'));
    const side = st.r === 'both' ? st.side : st.r;
    const ctl = st.r === 'both' ? ['North', 'South'].map(r => `<button type="button" data-kc-side="${r}" aria-pressed="${side === r}">${REG[r]}</button>`).join('') : '';
    g.append(stockOccCard('kcn-ov-stock', side, {controls: ctl}));
    box.append(g);
    const rg = card({id: 'kcn-ov-regime', title: 'Trạng thái chu kỳ theo cặp quý', sub: 'C&W · cùng phạm vi khảo sát · lấp đầy đổi dưới 0,3 điểm % xem là đi ngang', body: regimeBlock(), qa: ['ABSORPTION_GAPS', 'GEOGRAPHY_REBASE'], srcs: ['CW_N25Q1', 'CW_S25Q2', 'CW_S26Q1'], kind: 'derived'});
    box.append(rg);
    box.append(section('B', 'Hàm ý đầu tư', 'Quan sát → nguyên nhân khả dĩ → hàm ý. Chỉ hiện khi quy tắc có đủ dữ liệu cùng phạm vi.'));
    const R = K.rules(D, thNow());
    const order = ['R1', 'R2', 'R5', 'R6', 'R4', 'R3'], pick = [];
    order.forEach(id => { const f = R.fired.find(x => x.id === id && !pick.includes(x)); if (f && pick.length < 4) pick.push(f); });
    box.append(el('div', 'kc-insgrid', pick.map(insightCard).join('')));
  }

  /* ===================== 0. Toàn thị trường (26/11/2026) =====================
     Điểm vào mặc định của Bức tranh ngành, tương đương "Toàn hệ thống" của trang Điện: ba khối cạnh nhau cho một vùng và một kỳ:
     cầu thuê thực tế · cung có thể chào thuê · giá chào thuê. Mỗi khối ghi nguồn, kỳ, phạm vi; câu chốt theo vùng chỉ dựa trên
     hai quý cùng phạm vi C&W. Chi tiết ở bốn tab con sau, không lặp lại chart. */
  function lastCum(r) { // số lũy kế CBRE mới nhất của vùng, kèm so cùng kỳ nguồn công bố và cờ chưa hòa giải
    const ys = [...new Set((D.cbre || []).filter(c => c.region === r).map(c => +c.period.slice(0, 4)))].sort();
    for (let i = ys.length - 1; i >= 0; i--) { const c = K.cbreCum(D, r, ys[i]); const k = ['Năm', '9T', 'H1', 'Q1'].find(x => c[x]); if (k) { const y = K.cumYoY(D).find(x => x.region === r && x.year === ys[i] && x.label === k); return {year: ys[i], k, v: c[k], y}; } }
    return null;
  }
  function renderMarket(box) {
    // 01/12/2026 (spec người dùng): bộ lọc vùng/quý → dải 4 chỉ số → hấp thụ theo quý (cả hàng) → cung/lấp đầy và giá chào (hai chart một hàng).
    // Mọi số và chart theo vùng, kỳ đang chọn; chart không vẽ điểm sau quý đang chọn. Hấp thụ: CBRE Tier 1 (số hóa Hình 9 Vietcap 03/11/2026);
    // cung, lấp đầy, giá chào: C&W. Hai nguồn có phạm vi khảo sát riêng. YoY Q3/2026 dùng số C&W công bố (D.reported), không tự tính.
    const qs = QUARTERS.filter(q => D.market.some(m => m.period === q));
    if (!qs.includes(st.mkQ)) st.mkQ = qs[qs.length - 1];
    const r = st.mkR === 'South' ? 'South' : 'North', q = st.mkQ, rows = K.marketRows(D, r).filter(m => K.qk(m.period) <= K.qk(q));
    const row = rows.find(m => m.period === q), yq = K.kOf(K.qk(q) - 4);
    const col = r === 'North' ? C.blue : C.tealD;
    box.append(el('div', 'kc-mk-ctl', `<div role="group" aria-label="Vùng">${['North', 'South'].map(x => `<button type="button" data-kc-mkr="${x}" aria-pressed="${r === x}">Miền ${REG[x]}</button>`).join('')}</div>` +
      `<label>Quý <select data-kc-mkq aria-label="Quý">${qs.slice().reverse().map(x => `<option value="${x}" ${x === q ? 'selected' : ''}>${QL(x)}</option>`).join('')}</select></label>`));
    box.append(section('M', 'Toàn thị trường', ''));
    // YoY: số nguồn công bố của đúng kỳ (C&W) nếu có; nếu không, tính trên hai kỳ cùng phạm vi khảo sát; qua mốc đổi phạm vi thì để trống.
    const rep = m => (D.reported || []).find(x => x.period === q && x.region === r && x.reporter === 'C&W' && x.metric === m);
    const chg = k => K.change(D, r, k, yq, q);
    const yoyTxt = (m, k, fmt) => { const x = rep(m); if (x) return `${fmt(x.value)} so cùng kỳ (C&W công bố)`; const c = chg(k); return c.ok ? `${fmt(k === 'occ' ? c.abs : c.rel)} so ${QL(yq)}` : K.marketRows(D, r).some(m => m.period === yq) ? 'so cùng kỳ: khác phạm vi khảo sát' : 'so cùng kỳ: chưa có kỳ gốc'; };
    // Hấp thụ quý CBRE Tier 1 so với bình quân dài hạn.
    const CB = window.KCN_CBRE_ABS, cbi = CB ? CB.quarters.indexOf(q) : -1, cbv = cbi >= 0 ? CB[r][cbi] : null, avg = CB ? CB.long_term_avg[r] : null;
    const u = row && fin(row.ask_usd) ? row : null, vnd = row && fin(row.ask_vnd) ? row : null;
    const tile = (lbl, val, sub, src) => `<div class="kc-mk-tile"><span class="kc-mk-l">${lbl}</span><b>${val}</b><span class="kc-mk-s">${sub}</span><span class="kc-mk-src">${src}</span></div>`;
    box.append(el('div', 'kc-mk-strip', [
      tile(`Hấp thụ ${QL(q)}`, cbv != null ? `≈ ${nf(cbv)} ha` : '—', avg ? `bình quân dài hạn ${avg} ha/quý` : '', 'CBRE Tier 1 · số hóa ±1 ha'),
      tile(`Nguồn cung hiện hữu ${QL(q)}`, row ? `${nf(row.stock_ha)} ha` : '—', yoyTxt('stock_yoy', 'stock_ha', v => pf(v, 1)), `C&W · ${row && row.cohort === 'PRE' ? 'trước' : 'sau'} sáp nhập`),
      tile(`Lấp đầy ${QL(q)}`, row && fin(row.occ) ? pf(row.occ, 1, false) : '—', yoyTxt('occ_yoy_pp', 'occ', ppf), 'C&W'),
      tile(`Giá chào thuê đất ${QL(q)}`, u ? `${nf(u.ask_usd, 1)} USD` : vnd ? `${nf(vnd.ask_vnd / 1e6, 3)} triệu đ` : '—', `/m²/kỳ thuê còn lại · ${yoyTxt('rent_yoy', 'ask_usd', v => pf(v, 1))}`, 'C&W · giá chào')
    ].join('')));
    // 1. Hấp thụ ròng theo quý (CBRE Tier 1), cả hàng; đến quý đang chọn.
    const g1 = el('div', 'kc-grid kc-mk1');
    if (CB) {
      const n = cbi >= 0 ? cbi + 1 : CB.quarters.length, cq = CB.quarters.slice(0, n), cv = CB[r].slice(0, n);
      const yoyQ = cv.map((v, i) => (i >= 4 && cv[i - 4] ? v / cv[i - 4] - 1 : null)), status = 'Số hóa từ biểu đồ, xấp xỉ ±1 ha';
      g1.append(card({id: 'kcn-mk-demand', title: 'Hấp thụ ròng đất KCN theo quý', unit: `ha/quý · CBRE Tier 1 miền ${REG[r]} · đường đứt: bình quân dài hạn ${avg} ha/quý`, srcs: [],
        srcHtml: 'CBRE', height: 260,
        table: () => ({head: ['Quý', 'Miền', 'Hấp thụ ròng (ha)', 'So cùng kỳ', 'Nguồn', 'Trạng thái'], rows: ['North', 'South'].flatMap(rg => CB.quarters.map((p, i) => [QL(p), REG[rg], CB[rg][i], i >= 4 && CB[rg][i - 4] ? pf(CB[rg][i] / CB[rg][i - 4] - 1, 0) : null, 'CBRE', status]))}),
        draw: h => { const cfg = combo({labels: cq.map(QL), allTicks: true, sets: [
            {label: `Hấp thụ ròng · miền ${REG[r]}`, type: 'bar', color: col, data: cv, meta: cq.map((p, i) => ({period: p, extra: [`${nf(cv[i], 1)} ha`, yoyQ[i] != null ? `So cùng kỳ: ${pf(yoyQ[i], 0)}` : 'So cùng kỳ: chưa có kỳ gốc', 'Nguồn: CBRE', status]}))},
            {label: `Bình quân dài hạn ${avg} ha/quý`, type: 'line', color: col, dash: [6, 4], data: cq.map(() => avg), meta: cq.map(() => ({extra: ['Bình quân quý dài hạn theo Hình 9']}))}],
          y: {unit: 'ha', max: 300, min: Math.min(0, ...CB.North, ...CB.South)}});
          const av = cfg.data.datasets[1]; av.pointRadius = 0; av.pointHoverRadius = 0; av.borderWidth = 1.6; av.segment = undefined;
          draw(h, cfg); }}));
    }
    box.append(g1);
    // 2. Cung/lấp đầy (C&W) chiếm trọn hàng; vạch đứt đánh dấu đổi phạm vi khảo sát Q3/2025.
    const L = rows.map(m => QL(m.period)), mark = L.indexOf(QL(D.rebase)) > 0 ? [{label: QL(D.rebase), text: '', left: 'Trước sáp nhập', right: 'Sau sáp nhập'}] : [];
    // Ngắt đường tại mốc đổi phạm vi (trước/sau sáp nhập tỉnh): không nối hai điểm khác phạm vi khảo sát.
    const cut = (cfg, idx, rs) => { const ds = cfg.data.datasets[idx]; if (ds) ds.segment = {borderColor: c => (rs[c.p0DataIndex] && rs[c.p1DataIndex] && rs[c.p0DataIndex].cohort !== rs[c.p1DataIndex].cohort ? 'rgba(0,0,0,0)' : undefined)}; return cfg; };
    const scope = m => (m.cohort === 'PRE' ? 'Phạm vi C&W trước sáp nhập' : 'Phạm vi C&W sau sáp nhập');
    const g2 = el('div', 'kc-grid kc-mk1');
    g2.append(card({id: 'kcn-mk-supply', title: 'Nguồn cung và lấp đầy', unit: 'ha (cột) · % lấp đầy (đường) · C&W · vạch đứt: sáp nhập tỉnh, đổi phạm vi khảo sát Q3/2025', srcs: rows.map(m => m.src), qa: ['STOCK_REVISIONS', 'GEOGRAPHY_REBASE'], height: 260,
      table: () => ({head: ['Kỳ', 'Vùng', 'Phạm vi', 'Nguồn cung (ha)', 'Lấp đầy', 'Đã lấp đầy ước tính (ha)', 'Đất trống ước tính (ha)', 'Độ chính xác', 'Source_ID'], rows: rows.map(m => [QL(m.period), REG[r], scope(m), m.stock_ha, fin(m.occ) ? pf(m.occ, 1, false) : null, Math.round(m.occupied_proxy), Math.round(m.vacant_proxy), m.precision, m.src])}),
      draw: h => draw(h, cut(combo({labels: L, sets: [{label: 'Nguồn cung', type: 'bar', color: '#C9D3EE', data: rows.map(m => m.stock_ha), meta: rows.map(m => ({period: m.period, cls: 'ACTUAL', src: m.src, extra: [scope(m), `Đất trống ước tính ${nf(m.vacant_proxy)} ha (= cung × (1 − lấp đầy), không phải đất sạch)`]}))}, {label: 'Lấp đầy', type: 'line', axis: 'y2', color: C.plum, data: rows.map(m => fin(m.occ) ? m.occ * 100 : null), meta: rows.map(m => ({period: m.period, src: m.src}))}],
        y: {unit: 'ha'}, y2: {unit: '%', zero: false, min: 50, max: 90, fmt: v => nf(v, 1)}, markers: mark}), 1, rows))}));
    box.append(g2);
  }
  // Tô đậm cột/điểm của kỳ đang chọn (các kỳ khác nhạt đi).
  function hilite(cfg, on) { if (!on.some(Boolean)) return cfg; cfg.data.datasets.forEach(ds => { if (ds.type === 'line') ds.pointRadius = on.map(x => (x ? 5 : 2)); else if (typeof ds.backgroundColor === 'string' && /^#[0-9a-f]{6}$/i.test(ds.backgroundColor)) { const c = ds.backgroundColor; ds.backgroundColor = on.map(x => (x ? c : c + '66')); } }); return cfg; }

  /* ---------- Danh mục dự án dùng chung Nguồn cung, Quỹ đất, Triển vọng (26/11/2026) ----------
     Gộp dự án từ C&W (D.pipeline) và BCTN doanh nghiệp (D.landbank) theo một khóa nhận diện; một dự án có trong cả hai nguồn chỉ
     là một dòng. Nhóm trạng thái: đã có quyết định (chủ trương, phê duyệt) · đang làm hạ tầng · đã đưa ra thị trường chào thuê. */
  const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const projKey = s => fold(s).replace(/^idico\s+/, '').replace(/\beco-ip\b|\bkcn\b|\bip\b/g, '').replace(/[–-]\s*gd\s*\d+|\bphase\s*\d+|\bgd\d+/g, '').replace(/\bextension\b/g, 'mo rong').replace(/[^a-z0-9]+/g, ' ').trim();
  // Trạng thái dự án (26/11/2026): lấy từ văn bản gốc đã xác minh (data/kcn/project-status.json → window.KCN_PROJECT_STATUS), dùng chung cho
  // Triển vọng, Nguồn cung, Quỹ đất. Nhóm theo mốc xa nhất đã có văn bản; dự án chỉ được nhắc tên/diện tích là "Chưa xác minh trạng thái".
  const MILE = {
    policy_approval: ['Chấp thuận chủ trương đầu tư', 'decision', 'Quyết định giao/cho thuê đất, phương án bồi thường'],
    land_allocation: ['Quyết định giao/cho thuê đất', 'decision', 'Tiến độ giải phóng mặt bằng'],
    site_clearance: ['Đang giải phóng mặt bằng', 'infra', 'Khởi công, nghiệm thu hạ tầng'],
    infrastructure: ['Đang làm hạ tầng', 'infra', 'Diện tích đất sạch có hạ tầng sẵn sàng bàn giao'],
    leasing: ['Đã chào thuê', 'launch', 'Diện tích ký mới, giá thuê thực hiện'],
    ready: ['Sẵn sàng bàn giao', 'launch', 'Diện tích bàn giao'],
    unverified: ['Chưa xác minh trạng thái', 'unverified', 'Văn bản chấp thuận chủ trương đầu tư hoặc quyết định cho thuê đất']
  };
  const PSTAGE = {decision: ['Đã có quyết định', 'Đã có văn bản chấp thuận chủ trương hoặc giao/cho thuê đất; chưa có hạ tầng'],
    infra: ['Đang giải phóng mặt bằng, làm hạ tầng', 'Có văn bản hoặc công bố về bồi thường, khởi công hạ tầng; chưa có số đất sạch'],
    launch: ['Đã chào thuê', 'Đã đưa diện tích ra thị trường hoặc ký thuê; chỉ cộng vào cung sẵn sàng khi có diện tích sẵn sàng bàn giao'],
    unverified: ['Chưa xác minh trạng thái', 'Nguồn chỉ nhắc tên dự án hoặc diện tích; chưa tìm được văn bản gốc']};
  const STATUS = (() => { const m = new Map(); ((window.KCN_PROJECT_STATUS || {}).projects || []).forEach(p => m.set(p.key, p)); return m; })();
  const fallbackMile = (lb, pl) => lb ? (/chủ trương|phê duyệt/i.test(lb) ? 'policy_approval' : /động thổ|hạ tầng|triển khai|phát triển/i.test(lb) ? 'infrastructure' : 'unverified') : pl && pl.stage === 'NEW_LAUNCH' ? 'leasing' : 'unverified';
  function withStatus(x, lbStatus, pl) {
    const s = STATUS.get(x.key), mile = s && MILE[s.milestone] ? s.milestone : fallbackMile(lbStatus, pl);
    return {...x, mile, stage: MILE[mile][1], doc: s && s.milestone !== 'unverified' ? {type: s.doc_type, date: s.doc_date, url: s.url, issuer: s.issuer} : null, statusNote: s ? s.note : null,
      ready: s && fin(s.ready_ha) ? {ha: s.ready_ha, basis: s.ready_basis} : null, verified: !!s, developer: x.developer || (s && s.developer) || null};
  }
  function projects() {
    const out = new Map();
    D.landbank.filter(x => x.stage === 'pipeline').forEach(x => {
      const k = projKey(x.project);
      out.set(k, withStatus({key: k, name: x.project, ticker: x.ticker, province: PROV_NORM(x.province), region: null, gross: x.gross_ha, commercial: x.commercial_ha, area: x.gross_ha, areaType: 'Tổng diện tích dự án (gross, BCTN)', status: x.status, qa: x.qa, src: [{label: 'BCTN 2025 ' + x.ticker, url: x.url, page: x.page}], ownership: x.ownership}, x.status, null));
    });
    D.pipeline.filter(p => p.stage !== 'REGIONAL_FORECAST').forEach(p => {
      const k = projKey(p.project), o = out.get(k), src = {id: p.src};
      if (o) { o.region = p.region; o.src.push(src); if (!o.area && p.area_ha) { o.area = p.area_ha; o.areaType = 'Diện tích công bố (C&W)'; } return; }
      const s = STATUS.get(k);
      if (s && s.same_as && s.same_as.length) { // dòng C&W gộp hai dự án: tách theo văn bản từng dự án, không cộng 2.000 ha cho mỗi dự án
        s.same_as.forEach(ck => { const c = STATUS.get(ck); if (!c) return; out.set(ck, withStatus({key: ck, name: c.name, ticker: null, developer: c.developer, province: c.province || p.province_vi, region: p.region, area: c.area_ha, areaType: c.area_type || 'Diện tích theo văn bản', status: null, qa: null, src: [src]}, null, p)); });
        return;
      }
      out.set(k, withStatus({key: k, name: (s && s.name) || p.project, ticker: /^[A-Z]{3}$/.test(p.developer || '') ? p.developer : null, developer: /not specified/i.test(p.developer || '') ? null : p.developer, province: p.province_vi, region: p.region, area: p.area_ha, areaType: p.stage === 'COMBINED_PROJECTS' ? 'Diện tích gộp hai dự án (C&W)' : 'Diện tích công bố (C&W)', status: STAGE[p.stage] || p.stage, qa: p.stage === 'COMBINED_PROJECTS' ? 'GROUPED_IP' : null, src: [src], period: p.period}, null, p));
    });
    const N = ['Bắc Ninh', 'Hải Phòng', 'Ninh Bình', 'Phú Thọ', 'Thái Nguyên', 'Quảng Ninh', 'Hưng Yên', 'Hà Nội'];
    return [...out.values()].map(x => ({...x, region: x.region || (N.some(n => (x.province || '').includes(n)) ? 'North' : 'South')}));
  }
  const projByKey = () => new Map(projects().map(x => [x.key, x]));
  const dmy = s => s ? String(s).split('-').reverse().join('/') : '';
  // Ô trạng thái dùng chung ba nơi: mốc + loại văn bản + ngày + link nguồn.
  function statusCell(x) {
    const d = x.doc;
    return `<span class="kc-chip kc-st-${x.stage}">${esc(MILE[x.mile][0])}</span>` +
      (d ? `<br><span class="kc-na">${d.url ? `<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.type || 'Văn bản')}</a>` : esc(d.type || '')}${d.date ? ` · ${dmy(d.date)}` : ''}${d.issuer ? ` · ${esc(d.issuer)}` : ''}</span>` :
        `<br><span class="kc-na">${x.verified ? 'Chưa tìm được văn bản gốc' : x.mile === 'leasing' ? 'Theo C&W: đã đưa ra thị trường' : esc(x.status || 'Theo nguồn gốc của dòng')}</span>`) +
      (x.ready ? `<br><span class="kc-na">Sẵn sàng bàn giao ${nf(x.ready.ha)} ha${x.ready.basis ? ' · ' + esc(x.ready.basis) : ''}</span>` : '');
  }
  function projectTable(list, opt = {}) {
    const src = x => x.src.map(s => s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener" title="${esc(s.page || '')}">${esc(s.label)} ↗</a>` : srcA(s.id)).join(' · ');
    return `<div class="tablewrap kc-scroll" data-no-fold><table class="kc-t kc-wide-t" data-no-fold><thead><tr><th>Dự án</th><th>Mã / chủ đầu tư</th><th>Vùng · tỉnh</th><th>Diện tích</th><th>Loại diện tích</th><th>Trạng thái đã xác minh</th><th>Mốc kiểm tra tiếp</th><th>Nguồn diện tích</th></tr></thead><tbody>` +
      (list.map(x => `<tr id="kc-p-${esc(x.key.replace(/\s+/g, '-'))}"><td><b>${esc(x.name)}</b>${x.qa === 'PHASE_ONLY' ? ' <span class="kc-chip kc-nt">một giai đoạn</span>' : x.qa === 'GROUPED_IP' ? ' <span class="kc-chip kc-est">gộp 2 dự án</span>' : ''}</td><td>${x.ticker ? `<button type="button" class="pv-chip" data-code="${esc(x.ticker)}">${esc(x.ticker)}</button>` : esc(x.developer || 'Chưa công bố')}</td><td>${REG[x.region]} · ${esc(x.province)}</td>` +
        `<td class="kc-num">${nf(x.area, 0)} ha${fin(x.commercial) ? `<br><span class="kc-na">thương phẩm QH ${nf(x.commercial, 0)} ha</span>` : ''}</td><td>${esc(x.areaType)}</td><td>${statusCell(x)}</td>` +
        `<td>${esc(MILE[x.mile][2])}</td><td class="kc-na">${src(x)}</td></tr>`).join('') || `<tr><td colspan="8">${opt.empty || 'Không có dự án trong bộ lọc.'}</td></tr>`) + '</tbody></table></div>';
  }


  /* ===================== Số từ báo cáo HSC 01/12/2026 (D.hsc) =====================
     Bằng chứng từng khối: data/kcn/evidence.json (status user_pdf, trang PDF). Không có giá mục tiêu, RNAV, dự phóng lợi nhuận (DASHBOARD_WORKFLOW §45).
     Mọi số nhập từ build; chart/bảng chỉ đọc D.hsc, không tự tính. */
  const HSC_SRC = ['HSC_IP_1226'];
  const hscCap = t => `<p class="kc-cap">${t}</p>`;
  const hscCard = (o, h) => card({kind: 'document', cadence: 'quarterly', srcs: HSC_SRC, srcText: `HSC 01/12/2026, trang ${h.page}, ${o.fig}`, unit: o.unit || '', ...o});
  function hscFdiProvince() {
    const h = (D.hsc || {}).fdi_province; if (!h) return null;
    const R = h.rows, nat = h.national, labels = R.map(r => r.name);
    return hscCard({id: 'kcn-de-fdiprov', fig: 'Hình 7', title: 'FDI đăng ký theo tỉnh, 10T/2026', unit: `tỷ USD · vốn đăng ký gồm góp vốn cổ phần · cả nước ${nf(nat.total, 1)} (cấp mới ${nf(nat.new, 1)})`, height: 300,
      legend: `<span><i style="background:${C.navy}"></i>Tổng vốn đăng ký</span><span><i style="background:${C.teal}"></i>Trong đó cấp mới</span>`,
      table: () => ({head: ['Tỉnh/thành', 'Tổng vốn (tỷ USD)', 'Tỷ trọng cả nước (%)', 'Cấp mới (tỷ USD)', 'Dự án neo (tỷ USD)'], rows: R.map(r => [r.name, r.total, r.share, r.new, r.anchors])}),
      draw: x => draw(x, combo({labels, horizontal: true, sets: [{label: 'Tổng vốn đăng ký', type: 'bar', color: C.navy, data: R.map(r => r.total), meta: R.map(r => ({period: '2026M10', src: 'HSC_IP_1226', extra: [`${nf(r.share, 1)}% cả nước`, `Dự án neo: ${r.anchors}`]}))},
        {label: 'Trong đó cấp mới', type: 'bar', color: C.teal, data: R.map(r => r.new), meta: R.map(r => ({period: '2026M10', src: 'HSC_IP_1226'}))}], y: {unit: 'tỷ USD', fmt: v => nf(v, 1)}, labelsCfg: {show: true, fmt: v => nf(v, 1)}}))}, h);
  }
  function hscFdiFlow() {
    const h = (D.hsc || {}).fdi_flow; if (!h) return null;
    const est = h.years.map(y => y >= h.forecast_from), YL = h.years.map((y, i) => est[i] ? y + 'F' : String(y));
    const meta = () => h.years.map((y, i) => ({period: String(y), src: 'HSC_IP_1226', extra: est[i] ? [`Dự phóng ${h.forecast_by}`] : ['Số thực tế (NSO, FIA)']}));
    return hscCard({id: 'kcn-de-fdiflow', fig: 'Hình 11', title: 'FDI đăng ký và thực hiện, 2022–2028F', unit: 'tỷ USD (cột) · thực hiện ÷ đăng ký % (đường, trục phải) · cột gạch chéo: dự phóng HSC Macro', height: 300,
      legend: `<span><i style="background:${C.navy}"></i>Vốn đăng ký</span><span><i style="background:${C.teal}"></i>Vốn thực hiện</span><span><i style="background:${C.amber}"></i>Thực hiện ÷ đăng ký</span>`,
      table: () => ({head: ['Năm', 'Vốn đăng ký (tỷ USD)', 'Vốn thực hiện (tỷ USD)', 'Thực hiện ÷ đăng ký (%)', 'Loại số'], rows: h.years.map((y, i) => [y, h.committed[i], h.implemented[i], h.ratio[i], est[i] ? 'Dự phóng' : 'Thực tế'])}),
      draw: x => draw(x, combo({labels: YL, allTicks: true, sets: [{label: 'Vốn đăng ký', type: 'bar', color: C.navy, data: h.committed, est, meta: meta()}, {label: 'Vốn thực hiện', type: 'bar', color: C.teal, data: h.implemented, est, meta: meta()},
        {label: 'Thực hiện ÷ đăng ký', type: 'line', axis: 'y2', color: C.amber, data: h.ratio, est, meta: meta()}], y: {unit: 'tỷ USD', fmt: v => nf(v, 1)}, y2: {unit: '%', zero: false, min: 40, max: 90, fmt: v => nf(v, 1)}}))}, h);
  }
  function hscFdiTables() {
    const H = D.hsc || {}, out = [];
    if (H.fdi_ip) {
      const h = H.fdi_ip;
      out.push(hscCard({id: 'kcn-de-fdiip', fig: 'Hình 10', title: 'FDI công bố và FDI liên quan đến KCN, 10T/2026', unit: 'tỷ USD', wide: true,
        body: tableHtml({head: ['Chỉ tiêu', '10T/2025', '10T/2026', 'Thay đổi'], rows: h.rows.map(r => [r.k, nf(r.prior, 1), nf(r.cur, 1), r.gtext])}) + hscCap(esc(h.note))}, h));
    }
    if (H.fdi_flow) {
      const h = H.fdi_flow;
      out.push(hscCard({id: 'kcn-de-fdiscen', fig: 'Hình 12', title: 'Hai kịch bản vốn thực hiện năm 2027', unit: 'tỷ USD · tăng trên vốn thực hiện 2026F 31,4 tỷ USD · dự phóng, không phải số thực hiện', wide: true,
        body: tableHtml({head: ['Kịch bản', 'Điều kiện', 'Tăng so cùng kỳ', 'Vốn thực hiện 2027F'], rows: h.scenarios.map(r => [r.k, r.rule, `+${nf(r.g, 1)}%`, nf(r.v, 1)])}) + hscCap('Hai quyết định của Mỹ (Mục 301: điều tra sở hữu trí tuệ và thuế công suất dư thừa) đến hạn trước 11/3/2027. Dự phóng của ' + esc(h.forecast_by) + '.')}, {...h, page: h.page + 1}));
    }
    if (H.anchors) {
      const h = H.anchors;
      out.push(hscCard({id: 'kcn-de-anchor', fig: 'Hình 13', title: 'Khách thuê neo cam kết 2025–2026', unit: '', wide: true,
        body: tableHtml({head: ['Khách thuê', 'Xuất xứ', 'Địa bàn', 'Cam kết', 'Sản phẩm'], rows: h.rows.map(r => [r.tenant, r.origin, r.loc, r.commit, r.product])}) + hscCap('Vốn tập trung vào vài khách thuê neo ở Thái Nguyên, Hải Phòng, Bắc Ninh; nhà cung ứng thường theo sau khi nhà máy neo đi vào sản xuất.')}, h));
    }
    return out;
  }
  function hscTariff() {
    const h = (D.hsc || {}).tariff; if (!h) return null;
    const R = h.rows.slice().sort((a, b) => b.v - a.v);
    return hscCard({id: 'kcn-de-tariff', fig: 'Hình 14', title: 'Thuế hiệu dụng Mỹ theo nhóm hàng xuất khẩu của Việt Nam', unit: `% · ${h.regime}`, height: 300,
      table: () => ({head: ['Nhóm hàng', 'Thuế hiệu dụng (%)', 'Tỷ trọng xuất khẩu sang Mỹ (%)'], rows: R.map(r => [r.k, r.v, r.share])}),
      draw: x => draw(x, combo({labels: R.map(r => r.k), horizontal: true, sets: [{label: 'Thuế hiệu dụng', type: 'bar', color: C.plum, data: R.map(r => r.v), meta: R.map(r => ({period: '2026', src: 'HSC_IP_1226', extra: [`${nf(r.share, 1)}% xuất khẩu sang Mỹ`]}))}], y: {unit: '%', fmt: v => nf(v, 1)}, labelsCfg: {show: true, fmt: v => nf(v, 1) + '%'}}))}, h);
  }
  function hscEff() {
    const h = (D.hsc || {}).peers, e = h && h.eff; if (!e) return null;
    const R = e.rows.slice().sort((a, b) => b.v - a.v);
    return hscCard({id: 'kcn-de-efftariff', fig: 'Hình 16', title: 'Thuế hiệu dụng Mỹ theo thuế công suất dư thừa đề xuất', unit: `% · ước tính của HSC Macro 27/11/2026, không phải số công bố`, height: 300,
      table: () => ({head: ['Nền kinh tế', 'Thuế hiệu dụng (%)'], rows: R.map(r => [r.k, r.v])}),
      draw: x => draw(x, combo({labels: R.map(r => r.k), horizontal: true, sets: [{label: 'Thuế hiệu dụng', type: 'bar', color: C.blue, data: R.map(r => r.v), meta: R.map(() => ({period: '2027', src: 'HSC_IP_1226', extra: ['Ước tính, không phải số công bố']}))}], y: {unit: '%', fmt: v => nf(v, 1)}, labelsCfg: {show: true, fmt: v => nf(v, 1) + '%'}}))}, {...h, page: e.page});
  }
  function hscPeers() {
    const h = (D.hsc || {}).peers; if (!h) return null;
    return hscCard({id: 'kcn-de-peers', fig: 'Hình 15', title: 'Việt Nam so với các nước cạnh tranh thu hút FDI', unit: '', wide: true,
      body: tableHtml({head: ['Chỉ tiêu'].concat(h.cols).concat(['Nguồn']), rows: h.rows.map(r => [r.k].concat(r.v).concat([r.src]))}) + hscCap('Điện tính theo giá kinh doanh tháng 12/2025. Thuế Mục 301 đề xuất là mức USTR công bố 25/11/2026, chưa phải quyết định cuối cùng.')}, h);
  }
  function hscSnapshot() {
    const h = (D.hsc || {}).snapshot; if (!h) return null;
    const mk = r => D.market.filter(m => m.region === r && fin(m.occ)).sort((a, b) => K.qk(a.period) - K.qk(b.period)).pop();
    return hscCard({id: 'kcn-su-snap', fig: 'Hình 3–4', title: 'Lấp đầy và giá thuê 3Q/2026: C&W và CBRE', unit: 'hai nguồn khác phạm vi khảo sát, không cộng và không thay nhau', wide: true,
      body: tableHtml({head: ['Miền', 'Lấp đầy C&W', 'Lấp đầy CBRE cấp 1', 'Tỉnh cao nhất (C&W)', 'Tỉnh thấp nhất (C&W)', 'Giá thuê CBRE (USD/m²)', 'Giá thuê CBRE so cùng kỳ'], rows: h.rows.map(r => {
        const c = mk(r.region);
        return [`Miền ${REG[r.region]}`, c ? pf(c.occ, 1, false) : null, `${nf(r.cbre_occ, 1)}%${r.cbre_occ_yoy_pp != null ? ` (${sg(r.cbre_occ_yoy_pp)} điểm % so cùng kỳ)` : ''}`, r.cw_hi, r.cw_lo, nf(r.cbre_rent), `${sg(r.cbre_rent_yoy)}%`];
      })}) + hscCap(esc(h.note))}, h);
  }
  function hscCompany() {
    const h = (D.hsc || {}).company; if (!h) return null;
    return hscCard({id: 'kcn-lb-hsc', fig: 'Hình 17 và phần tóm tắt từng mã', title: 'Bàn giao và bán trước KCN 3Q–9T/2026 theo HSC', unit: 'số công bố của doanh nghiệp, kỳ ghi theo từng dòng', wide: true,
      body: tableHtml({head: ['Mã', 'Chỉ tiêu', 'Giá trị', 'Ghi chú'], rows: h.rows.map(r => [r.t, r.metric, r.v, r.note])}) + hscCap(esc(h.note))}, h);
  }

  /* ===================== 2. Nhu cầu & FDI ===================== */
  function renderDemand(box) {
    const fdiNew = D.fdi_snap.find(f => f.sector === 'FDI_MFG' && f.ctype === 'registered_new'), fdiAll = D.fdi_snap.find(f => f.sector === 'FDI_MFG' && f.ctype === 'registered_all' && f.period === '2026M9');
    const yy = f => { const m = f && /([+-]?\d+)% YoY/.exec(f.note || ''); return m ? `${sg(m[1])}% so cùng kỳ` : ''; };
    const last = D.fdi[D.fdi.length - 1], prev = D.fdi[D.fdi.length - 2];
    const cb = SERIES.filter(s => s.reporter === 'CBRE' && regOn(s.region));
    box.append(el('div', '', kpis([
      ...cb.map(s => { const p = s.points.filter(x => x.cls !== 'ESTIMATE').pop(); return p && {label: `Hấp thụ CBRE miền ${REG[s.region]} ${QL(p.period)}`, value: `${nf(p.value)} ha`, sub: `${chip(p.cls)} ${srcA(p.src)}`}; }),
      fdiNew && {label: `FDI CBCT cấp mới ${PL(fdiNew.period)}`, value: `${nf(fdiNew.value, 1)} tỷ USD`, delta: yy(fdiNew), dcls: 'up', sub: `vốn cấp mới · ${srcA(fdiNew.src)}`},
      fdiAll && {label: `FDI CBCT đăng ký (mọi loại) ${PL(fdiAll.period)}`, value: `${nf(fdiAll.value, 1)} tỷ USD`, delta: yy(fdiAll), dcls: 'up', sub: `cấp mới + điều chỉnh + góp vốn · ${srcA(fdiAll.src)}`},
      {label: `FDI CBCT cấp mới năm ${last.year}`, value: `${nf(last.new_usd, 2)} tỷ USD`, delta: `${pf(last.new_usd / prev.new_usd - 1)} so ${prev.year}`, dcls: last.new_usd < prev.new_usd ? 'dn' : 'up', sub: `${nf(last.new_n)} dự án · ${srcA(last.src)}`}
    ])));
    // 01/12/2026 (spec người dùng): 1) hấp thụ ròng theo quý — CBRE Tier 1 mặc định (số hóa Hình 9 Vietcap), tùy chọn C&W riêng (bộ lọc Nguồn);
    // 2) lũy kế 9 tháng và tổng trượt 4 quý cạnh nhau; 3) Chỉ báo bổ trợ (FDI CBCT, IIP) mở khi bấm.
    box.append(section('1', 'Hấp thụ đất thực tế', ''));
    const CB = window.KCN_CBRE_ABS, rgs = regionsOn(), useCW = st.src === 'cw';
    const RCOL = {North: C.blue, South: C.tealD}, g1 = el('div', 'kc-grid kc-mk1');
    if (useCW) {
      const qsCW = QUARTERS.filter(q => D.market.some(m => m.period === q)), sets = [];
      rgs.forEach(rg => ['PRE', 'POST'].forEach(co => { const at = q => D.market.find(m => m.period === q && m.region === rg && m.cohort === co); if (!qsCW.some(at)) return;
        sets.push({label: `C&W ${REG[rg]} · ${co === 'PRE' ? 'trước' : 'sau'} sáp nhập`, type: 'bar', color: co === 'PRE' ? (rg === 'North' ? '#8E99D6' : '#8CC9CB') : RCOL[rg], data: qsCW.map(q => { const m = at(q); return m && fin(m.abs_ha) ? m.abs_ha : null; }),
          meta: qsCW.map(q => { const m = at(q); return m && {period: q, cls: 'ACTUAL', src: m.src, extra: [co === 'PRE' ? 'Phạm vi C&W trước sáp nhập' : 'Phạm vi C&W sau sáp nhập']}; })}); }));
      g1.append(card({id: 'kcn-de-abs', title: 'Hấp thụ ròng đất KCN theo quý · C&W', unit: 'ha/quý · C&W · quý không có số để trống · vạch đứt: đổi phạm vi khảo sát Q3/2025', srcs: D.market.map(m => m.src), qa: ['GEOGRAPHY_REBASE', 'ABSORPTION_GAPS'], height: 280,
        table: () => ({head: ['Kỳ', 'Vùng', 'Phạm vi', 'Hấp thụ (ha)', 'Source_ID'], rows: D.market.filter(m => rgs.includes(m.region)).map(m => [QL(m.period), REG[m.region], m.cohort === 'PRE' ? 'Trước sáp nhập' : 'Sau sáp nhập', fin(m.abs_ha) ? m.abs_ha : null, m.src])}),
        draw: h => draw(h, combo({labels: qsCW.map(QL), allTicks: true, sets, y: {unit: 'ha'}, markers: [{label: QL(D.rebase), text: ''}]}))}));
    } else if (CB) {
      const cq = CB.quarters, status = 'Số hóa từ biểu đồ, xấp xỉ ±1 ha';
      const sets = rgs.map(rg => ({label: `CBRE Tier 1 · ${REG[rg]}`, type: 'bar', color: RCOL[rg], data: CB[rg].slice(), meta: cq.map((p, i) => ({period: p, extra: [`${nf(CB[rg][i], 1)} ha`, i >= 4 ? `So cùng kỳ: ${pf(CB[rg][i] / CB[rg][i - 4] - 1, 0)}` : 'So cùng kỳ: chưa có kỳ gốc', 'Nguồn: CBRE', status]}))}))
        .concat(rgs.map(rg => ({label: `Bình quân dài hạn ${REG[rg]} ${CB.long_term_avg[rg]} ha/quý`, type: 'line', color: RCOL[rg], dash: [6, 4], data: cq.map(() => CB.long_term_avg[rg]), meta: cq.map(() => ({extra: ['Bình quân quý dài hạn theo Hình 9']}))})));
      g1.append(card({id: 'kcn-de-abs', title: 'Hấp thụ ròng đất KCN theo quý · CBRE Tier 1', unit: `ha/quý · CBRE Tier 1 · đường đứt: bình quân dài hạn (Bắc ${CB.long_term_avg.North}, Nam ${CB.long_term_avg.South} ha/quý)`, srcs: [], srcHtml: 'CBRE', height: 280,
        legend: rgs.map(rg => `<span><i style="background:${RCOL[rg]}"></i>${REG[rg]}</span>`).join('') + '<span>Số hóa từ biểu đồ, ±1 ha</span>',
        table: () => ({head: ['Quý', 'Vùng', 'Hấp thụ ròng (ha)', 'So cùng kỳ', 'Nguồn', 'Trạng thái'], rows: rgs.flatMap(rg => cq.map((p, i) => [QL(p), REG[rg], CB[rg][i], i >= 4 ? pf(CB[rg][i] / CB[rg][i - 4] - 1, 0) : null, 'CBRE', status]))}),
        draw: h => { const cfg = combo({labels: cq.map(QL), allTicks: true, sets, y: {unit: 'ha', max: 300, min: Math.min(0, ...CB.North, ...CB.South)}});
          cfg.data.datasets.forEach(ds => { if (ds.type === 'line') { ds.pointRadius = 0; ds.pointHoverRadius = 0; ds.borderWidth = 1.6; ds.segment = undefined; } }); draw(h, cfg); }}));
    }
    box.append(g1);
    // Lũy kế 9 tháng: mốc 9T/2025 từ ấn phẩm CBRE Q3/2025 (cũ) tách khỏi nền cộng quý số hóa (Vietcap) và số 9T/2026 công bố.
    const g1b = el('div', 'kc-grid kc-mk2');
    if (CB) {
      const old = rg => (D.absorption.find(a => a.period === '2025M9' && a.region === rg && /CBRE/.test(a.reporter || '')) || {});
      const sum9 = (rg, y) => [1, 2, 3].reduce((t, k) => t + CB[rg][CB.quarters.indexOf(`${y}Q${k}`)], 0);
      const pub = rg => CB.published.find(p => p.period === '2026M9' && p.region === rg) || {};
      const cats = [['North', 'Bắc'], ['South', 'Nam'], ['Total', 'Bắc + Nam Tier 1']];
      const v = {old: cats.map(([k]) => (k === 'Total' ? null : old(k).value ?? null)), dig: cats.map(([k]) => (k === 'Total' ? sum9('North', 2025) + sum9('South', 2025) : sum9(k, 2025))), now: cats.map(([k]) => pub(k).value ?? null)};
      g1b.append(card({id: 'kcn-de-cum', title: 'Hấp thụ lũy kế 9 tháng · CBRE Tier 1', unit: 'ha · 9T/2025 ấn phẩm cũ và cộng quý số hóa là hai số nền khác nhau, chưa hòa giải', srcs: ['WEB_CBRE_HN25Q3', 'WEB_CBRE_HCM25Q3'], srcHtml: 'CBRE', height: 260,
        legend: `<span><i style="background:#C9CDD8"></i>9T/2025 · ấn phẩm CBRE Q3/2025</span><span><i style="background:#9AA3BD"></i>9T/2025 · cộng quý số hóa (Vietcap)</span><span><i style="background:${C.navy}"></i>9T/2026 · công bố</span>`,
        table: () => ({head: ['Phạm vi', '9T/2025 ấn phẩm CBRE cũ (ha)', '9T/2025 cộng quý số hóa (ha)', '9T/2026 công bố (ha)', '9T/2026 so cùng kỳ (công bố)', 'Ghi chú'], rows: cats.map(([k, t], i) => [t, v.old[i], Math.round(v.dig[i] * 10) / 10, v.now[i], pub(k).yoy != null ? pf(pub(k).yoy, 0) : null, 'Khác số nền giữa các ấn phẩm, chưa hòa giải; YoY lấy theo nguồn công bố'])}),
        draw: h => draw(h, combo({labels: cats.map(c => c[1]), sets: [
          {label: '9T/2025 · ấn phẩm CBRE Q3/2025', type: 'bar', color: '#C9CDD8', data: v.old, meta: cats.map(([k]) => ({extra: ['Số gần đúng trong ấn phẩm CBRE Q3/2025']}))},
          {label: '9T/2025 · cộng quý số hóa', type: 'bar', color: '#9AA3BD', data: v.dig, meta: cats.map(() => ({extra: ['Cộng Q1–Q3/2025 số hóa từ Hình 9, xấp xỉ']}))},
          {label: '9T/2026 · công bố', type: 'bar', color: C.navy, data: v.now, meta: cats.map(([k]) => ({extra: [pub(k).yoy != null ? `So cùng kỳ (công bố): ${pf(pub(k).yoy, 0)}` : '']}))}], y: {unit: 'ha'}, labelsCfg: {show: true, fmt: x => nf(x)}}))}));
      // Tổng trượt 4 quý: đúng bốn quý liên tiếp của cùng chuỗi CBRE số hóa; nhãn xấp xỉ.
      const roll = rg => CB[rg].map((_, i) => (i >= 3 ? CB[rg].slice(i - 3, i + 1).reduce((t, x) => t + x, 0) : null));
      g1b.append(card({id: 'kcn-de-roll', title: 'Tổng hấp thụ 4 quý trượt · CBRE Tier 1', unit: 'ha/4 quý · cộng bốn quý liên tiếp số hóa, xấp xỉ', srcs: [], srcHtml: 'CBRE', height: 260,
        // 02/12/2026: bắt đầu từ quý thứ 4 của chuỗi (Q4/2022) — ba quý đầu chưa đủ 4 quý để cộng, không để trục trống đầu chart.
        table: () => ({head: ['Quý cuối', 'Vùng', 'Tổng 4 quý (ha)', 'Trạng thái'], rows: rgs.flatMap(rg => CB.quarters.slice(3).map((p, i) => [QL(p), REG[rg], Math.round(roll(rg)[i + 3] * 10) / 10, 'Cộng số hóa, xấp xỉ']))}),
        draw: h => draw(h, combo({labels: CB.quarters.slice(3).map(QL), allTicks: true, sets: rgs.map(rg => ({label: `${REG[rg]} · 4 quý trượt`, type: 'line', color: RCOL[rg], data: roll(rg).slice(3), meta: CB.quarters.slice(3).map(p => ({period: p, extra: ['Tổng 4 quý liên tiếp đến quý này, số hóa xấp xỉ']}))})), y: {unit: 'ha'}}))}));
    }
    box.append(g1b);
    // 04/12/2026 (người dùng gửi báo cáo HSC 01/12/2026): FDI theo tỉnh, đăng ký/thực hiện, khách thuê neo, thuế quan Mỹ, so với nước cạnh tranh.
    if (D.hsc) {
      box.append(section('2', 'FDI, khách thuê neo và thuế quan Mỹ', 'Vốn đăng ký lớn nhưng không toàn bộ là nhu cầu đất KCN: xem phần không tính TP.HCM, chế biến chế tạo và vốn thực hiện.'));
      const gh = el('div', 'kc-grid kc-mk1'); [hscFdiProvince(), hscFdiFlow()].filter(Boolean).forEach(c => gh.append(c)); box.append(gh);
      const gt = el('div', 'kc-grid'); hscFdiTables().forEach(c => gt.append(c)); box.append(gt);
      const gx = el('div', 'kc-grid kc-mk1'); [hscTariff(), hscEff()].filter(Boolean).forEach(c => gx.append(c)); box.append(gx);
      const gp = el('div', 'kc-grid'); const pc = hscPeers(); if (pc) gp.append(pc); box.append(gp);
    }

    // 3. Chỉ báo bổ trợ (mở khi bấm): FDI chế biến chế tạo theo năm, IIP chế biến chế tạo.
    const fold = el('details', 'kc-fold'); fold.innerHTML = '<summary>Chỉ báo bổ trợ: FDI chế biến chế tạo, IIP</summary>';
    const F = D.fdi, YL = F.map(f => String(f.year)), g2 = el('div', 'kc-grid kc-mk2');
    g2.append(card({id: 'kcn-de-fdi', title: 'FDI chế biến chế tạo cấp mới theo năm', unit: 'tỷ USD (cột) · số dự án (đường, trục phải)', srcs: ['MFGHIST'], cadence: 'annual', height: 260,
      legend: `<span><i style="background:${C.navy}"></i>Vốn cấp mới</span><span><i style="background:${C.amber}"></i>Số dự án cấp mới</span>`,
      table: () => ({head: ['Năm', 'Dự án cấp mới', 'Vốn cấp mới (tỷ USD)', 'Nguồn'], rows: F.map(f => [f.year, f.new_n, f.new_usd, 'Vietnam Briefing (MFGHIST)'])}),
      draw: h => draw(h, combo({labels: YL, sets: [{label: 'Vốn cấp mới', type: 'bar', color: C.navy, data: F.map(f => f.new_usd), meta: F.map(f => ({period: String(f.year), src: f.src}))}, {label: 'Số dự án cấp mới', type: 'line', axis: 'y2', color: C.amber, data: F.map(f => f.new_n), meta: F.map(f => ({period: String(f.year), src: f.src}))}],
        y: {unit: 'tỷ USD', fmt: x => nf(x, 2)}, y2: {unit: 'dự án'}}))}));
    const iip = ((window.REALESTATE_PUBLIC || {}).blocks || {}).macro?.series?.iip_mfg_yoy?.records || [];
    g2.append(card({id: 'kcn-de-iip', title: 'IIP công nghiệp chế biến, chế tạo so cùng kỳ', unit: '% so cùng kỳ · theo tháng', srcs: [], srcHtml: 'Cục Thống kê (NSO)', cadence: 'monthly', height: 260,
      table: () => ({head: ['Tháng', 'IIP CBCT so cùng kỳ (%)'], rows: iip.map(x => [x.date.slice(0, 7), x.value])}),
      draw: h => draw(h, combo({labels: iip.map(x => `${+x.date.slice(5, 7)}/${x.date.slice(2, 4)}`), sets: [{label: 'IIP CBCT so cùng kỳ', type: 'line', color: C.plum, data: iip.map(x => x.value), meta: iip.map(x => ({period: x.date.slice(0, 7)}))}], y: {unit: '%', zero: false, fmt: x => nf(x, 1)}}))}));
    fold.append(g2);
    // Thẻ bảng FDI CBCT 9T/2026 (kcn-de-fdi9) bỏ 02/12/2026 theo yêu cầu người dùng.
    box.append(fold);
  }

  /* ===================== 3. Nguồn cung & lấp đầy ===================== */
  function rbfRows(seg) { return D.rbf.filter(x => x.segment === seg && inRange(x.period)); }
  function renderSupply(box) {
    const rs = regionsOn(), pipe = K.pipelineRatios(D).filter(p => regOn(p.region));
    const ys = rs.map(r => ({r, y: K.yearsOfSupply(D, r)}));
    const dl = rs.map(r => { const l = latestBy(r, 'stock_ha'); return l && {r, l, c: K.change(D, r, 'stock_ha', K.kOf(K.qk(l.period) - 4), l.period)}; }).filter(Boolean);
    // Hàng ô số đầu tab Nguồn cung bỏ 27/11/2026 theo yêu cầu người dùng; 28/11/2026 dựng lại theo khung Điện (đất KCN, kỳ mới nhất).
    if (st.seg === 'land') box.append(el('div', '', kpis([
      ...dl.map(x => ({label: `Nguồn cung đất KCN miền ${REG[x.r]} ${QL(x.l.period)}`, value: `${nf(x.l.stock_ha)} ha`, delta: x.c && x.c.ok ? `${pf(x.c.rel)} so ${QL(x.c.from.period)}` : '', dcls: x.c && x.c.ok && x.c.rel < 0 ? 'dn' : 'up', sub: `${x.l.cohort === 'PRE' ? 'phạm vi C&W trước sáp nhập' : 'phạm vi C&W sau sáp nhập'} · ${srcA(x.l.src)}`})),
      pipe.length && {label: 'Cung dự kiến 2026–2028', value: pipe.map(x => `${REG[x.region]} ${nf(x.pipeline)}`).join(' · ') + ' ha', sub: `${chip('FORECAST')} C&W · bằng ${pipe.map(x => `${REG[x.region]} ${pf(x.ratio, 0, false)}`).join(', ')} nguồn cung hiện hữu`}
    ])));
    box.append(section('A', 'Cung hiện hữu', st.seg === 'land' ? 'Đất KCN trong phạm vi khảo sát C&W. Đổi bộ lọc Phân khúc để xem nhà xưởng, nhà kho xây sẵn.' : `Phân khúc ${st.seg === 'RBF' ? 'nhà xưởng' : 'nhà kho'} xây sẵn (m²), khác thị trường đất.`));
    if (st.seg === 'land' && regOn('North')) box.append(el('p', 'kc-dataline', '<b>Miền Bắc 9T/2026:</b> gần 1.500 ha cung mới từ 9 dự án · C&W MarketBeat công nghiệp miền Bắc Q3/2026 · số gia nhập thị trường theo C&W, khác chênh lệch tồn kho giữa hai kỳ'));
    const g = el('div', 'kc-grid');
    if (st.seg === 'land') {
      const labels = labelsInRange().filter(q => D.market.some(m => m.period === q));
      const sets = rs.map(r => { const rows = labels.map(q => D.market.find(m => m.period === q && m.region === r)); return {label: 'Miền ' + REG[r], type: 'bar', color: r === 'North' ? C.blue : C.teal, data: rows.map(m => m && m.stock_ha), meta: rows.map(m => m && {period: m.period, cls: 'ACTUAL', src: m.src, extra: [...(m.precision === 'APPROX' ? ['Số xấp xỉ theo nguồn'] : []), m.cohort === 'PRE' ? 'Phạm vi trước sáp nhập' : 'Phạm vi sau sáp nhập', m.precision === 'APPROX' ? 'Số xấp xỉ' : m.precision === 'SECONDARY_VERIFIED' ? 'Số thứ cấp đã đối chiếu' : 'Số chính xác', m.note]})}; });
      g.append(card({id: 'kcn-su-stock', title: 'Nguồn cung đất KCN — theo quý', sub: 'ha · trong phạm vi khảo sát C&W',  // 02/12/2026: bỏ cột gạch số xấp xỉ (người dùng: rối); độ chính xác ở bảng và tooltip
        qa: ['GEOGRAPHY_REBASE', 'STOCK_REVISIONS', 'SECONDARY_STOCK_VALUE'], srcs: D.market.map(m => m.src),
        legend: sets.map(s => `<span><i style="background:${s.color}"></i>${s.label}</span>`).join(''),
        table: () => ({head: ['Kỳ', 'Vùng', 'Phạm vi', 'Nguồn cung (ha)', 'Độ chính xác', 'Ghi chú', 'Source_ID'], rows: D.market.filter(m => inRange(m.period) && regOn(m.region)).map(m => [QL(m.period), REG[m.region], m.cohort === 'PRE' ? 'Trước sáp nhập' : 'Sau sáp nhập', m.stock_ha, m.precision, m.note, m.src])}),
        draw: h => draw(h, combo({labels: labels.map(QL), sets, y: {unit: 'ha', title: 'ha'}, markers: labels.indexOf(D.rebase) > 0 ? [{label: QL(D.rebase), text: 'Đổi phạm vi C&W'}] : []}))}));
      const side = st.r === 'both' ? st.side : st.r;
      g.append(stockOccCard('kcn-su-occ', side, {controls: st.r === 'both' ? ['North', 'South'].map(r => `<button type="button" data-kc-side="${r}" aria-pressed="${side === r}">${REG[r]}</button>`).join('') : ''}));
      // Chart "Cầu so cung" (kcn-su-dvs: hấp thụ C&W cạnh thay đổi nguồn cung) bỏ 02/12/2026 theo yêu cầu người dùng.
    } else {
      const seg = st.seg, rows = rbfRows(seg), labels = [...new Set(rows.map(x => x.period))].sort((a, b) => K.qk(a) - K.qk(b));
      const at = (q, r) => rows.find(x => x.period === q && x.region === r);
      const sets = rs.map(r => ({label: 'Miền ' + REG[r], type: 'bar', color: r === 'North' ? C.blue : C.teal, missing: true, data: labels.map(q => { const x = at(q, r); return x ? x.stock_sqm / 1000 : null; }), est: labels.map(q => (at(q, r) || {}).precision === 'APPROX'), meta: labels.map(q => { const x = at(q, r); return x && {period: q, cls: 'ACTUAL', src: x.src, extra: [x.note, x.cohort === 'PRE' ? 'Phạm vi trước sáp nhập' : 'Phạm vi sau sáp nhập']}; })}));
      const occ = rs.map(r => ({label: 'Lấp đầy ' + REG[r], type: 'line', axis: 'y2', color: r === 'North' ? C.plum : C.amber, data: labels.map(q => { const x = at(q, r); return x && fin(x.occ) ? x.occ * 100 : null; }), meta: labels.map(q => { const x = at(q, r); return x && {period: q, src: x.src}; })}));
      g.append(card({id: 'kcn-su-rbf', title: `${seg === 'RBF' ? 'Nhà xưởng' : 'Nhà kho'} xây sẵn: nguồn cung và lấp đầy`, sub: 'nghìn m² (cột) · lấp đầy % (đường, trục phải) · C&W', qa: ['GEOGRAPHY_REBASE'], srcs: rows.map(x => x.src), wide: true,
        legend: sets.concat(occ).map(s => `<span><i style="background:${s.color}"></i>${esc(s.label)}</span>`).join(''),
        table: () => ({head: ['Kỳ', 'Vùng', 'Phân khúc', 'Nguồn cung (m²)', 'Lấp đầy', 'Hấp thụ (m²)', 'Giá USD/m²/tháng', 'Giá VND/m²/tháng', 'Độ chính xác', 'Source_ID'], rows: rows.filter(x => regOn(x.region)).map(x => [QL(x.period), REG[x.region], x.segment, x.stock_sqm, x.occ == null ? null : pf(x.occ, 1, false), x.abs_sqm, x.ask_usd, x.ask_vnd, x.precision, x.src])}),
        draw: h => draw(h, combo({labels: labels.map(QL), sets: sets.concat(occ), y: {unit: 'nghìn m²', title: 'nghìn m²'}, y2: {unit: '%', zero: false, min: 60, max: 100, fmt: v => nf(v, 1), title: 'lấp đầy %'}, missing: true, markers: labels.indexOf('2025Q3') > 0 ? [{label: 'Q3/2025', text: 'Đổi phạm vi'}] : []}))}));
    }
    box.append(g);
    if (st.seg === 'land' && D.hsc) { const sn = hscSnapshot(); if (sn) { const gs = el('div', 'kc-grid'); gs.append(sn); box.append(gs); } }
    // Khối "Số năm đủ cung" (kcn-su-yos) bỏ 26/11/2026 theo yêu cầu người dùng.

    // Bảng "So cùng kỳ do nguồn tự công bố trên cùng phạm vi địa giới" (kcn-su-reported) bỏ 26/11/2026 theo yêu cầu người dùng.

    // 01/12/2026: cung hiện hữu (A) → cung dự kiến (B) → tiến độ dự án (C). Bỏ phễu quy hoạch → thương phẩm → sẵn sàng (các bậc dùng tập dự án khác nhau).
    // Mục B "Cung dự kiến" (kcn-su-pipe + bảng tỉnh phái sinh) bỏ 02/12/2026 theo yêu cầu người dùng.
    // B · Đất cao su chuyển sang KCN (02/12/2026): lấy từ bản đồ ngành Cao su (data/rubber-map.json → data/kcn-rubber-land.js), thay thẻ VDSC bds-46.
    rubberSection(box);
    // Mục C "Tiến độ dự án" (kcn-su-projects) bỏ 02/12/2026 theo yêu cầu người dùng.
  }
  function rubberSection(box) {
    const RL = window.KCN_RUBBER_LAND; if (!RL || !RL.projects.length) return;
    const STL = Object.fromEntries(RL.statuses), order = RL.statuses.map(x => x[0]);
    const P = RL.projects.slice().sort((a, b) => order.indexOf(b.status) - order.indexOf(a.status) || (b.status_date || '').localeCompare(a.status_date || ''));
    box.append(section('B', 'Đất cao su chuyển sang KCN', ''));
    const cnt = order.map(k => P.filter(x => x.status === k).length), used = order.filter((k, i) => cnt[i]);
    const tick = c => (c || []).map(x => x.ticker).filter(Boolean);
    const g = el('div', 'kc-grid kc-mk1');
    g.append(card({id: 'kcn-su-rubber', title: 'Dự án KCN trên đất cao su theo mốc pháp lý', unit: `số dự án · ${P.length} dự án có văn bản; mốc mới nhất theo nguồn`, srcs: [], srcHtml: 'Văn bản dự án, công bố doanh nghiệp cao su (tổng hợp ở bản đồ ngành Cao su)', height: 240,
      table: () => ({head: ['Dự án', 'Doanh nghiệp', 'Tỉnh hiện hành', 'Tỉnh theo nguồn', 'Diện tích dự án (ha)', 'Cao su bị ảnh hưởng (ha)', 'Mốc', 'Ngày', 'Văn bản', 'Nguồn'],
        rows: P.map(x => [x.project_name, tick(x.companies).join(', '), x.current_province_name, x.province_source, x.project_area_ha, x.rubber_area_affected_ha, STL[x.status], x.status_date, x.decision_no, x.source_name])}),
      draw: h => draw(h, combo({labels: used.map(k => STL[k]), horizontal: true, sets: [{label: 'Số dự án', type: 'bar', color: C.amber, data: used.map(k => cnt[order.indexOf(k)]),
        meta: used.map(k => ({extra: P.filter(x => x.status === k).map(x => x.project_name)}))}], y: {unit: 'dự án'}, labelsCfg: {show: true, fmt: x => nf(x)}}))}));
    box.append(g);
    const d = el('details', 'kc-fold');
    d.innerHTML = `<summary>Danh sách ${P.length} dự án</summary>` + P.map(x => `<details class="kc-pj"><summary><b>${esc(x.project_name)}</b>${tick(x.companies).map(t => `<span class="pv-chip">${esc(t)}</span>`).join('')}<span class="kc-na">${esc(x.current_province_name || '')}${x.province_source && x.province_source !== x.current_province_name ? ' (' + esc(x.province_source) + ' cũ)' : ''}</span><span class="kc-na">${esc(STL[x.status] || '')}${x.status_date ? ' · ' + dmy(x.status_date) : ''}</span></summary>` +
      `<dl class="kc-pj-d"><dt>Diện tích dự án</dt><dd>${fin(x.project_area_ha) ? nf(x.project_area_ha, 2) + ' ha' : '<span class="kc-na">Chưa có số</span>'}</dd>` +
      `<dt>Cao su bị ảnh hưởng</dt><dd>${fin(x.rubber_area_affected_ha) ? nf(x.rubber_area_affected_ha, 2) + ' ha' : '<span class="kc-na">Chưa có số</span>'}</dd>` +
      `<dt>Doanh nghiệp</dt><dd>${esc((x.companies || []).map(c => c.ticker + (c.role ? ' (' + c.role + ')' : '')).join('; '))}</dd>` +
      (x.decision_no ? `<dt>Văn bản</dt><dd>${esc(x.decision_no)}</dd>` : '') + (x.timeline ? `<dt>Tiến độ</dt><dd>${esc(x.timeline)}</dd>` : '') +
      (fin(x.compensation_bvnd) ? `<dt>Bồi thường</dt><dd>${nf(x.compensation_bvnd, 1)} tỷ đồng${x.compensation_status ? ' · ' + esc(x.compensation_status) : ''}</dd>` : '') +
      `<dt>Nguồn</dt><dd>${esc(x.source_name || '')}</dd></dl></details>`).join('');
    box.append(d);
  }
  // Màu từng cột theo giai đoạn (một dataset).
  function recolor(h, cols) { if (h._kcCfg) h._kcCfg.data.datasets[0].backgroundColor = cols; const ch = h._kcChart; if (ch) { ch.data.datasets[0].backgroundColor = cols; ch.update('none'); } }

  /* ===================== 4. Giá thuê & địa phương ===================== */
  function thNow() { return {...K.TH, m_occ: st.mOcc, m_rent: st.mRent}; }
  function renderRent(box) {
    const rs = regionsOn();
    const lastUsd = r => latestBy(r, 'ask_usd'), lastVnd = r => latestBy(r, 'ask_vnd');
    const firstPost = r => K.marketRows(D, r).find(m => m.cohort === 'POST' && fin(m.ask_usd));
    const q3 = D.province.filter(p => fin(p.rent_yoy));
    box.append(el('div', '', kpis([
      ...rs.map(r => { const u = lastUsd(r), f = firstPost(r), c = u && f && K.change(D, r, 'ask_usd', f.period, u.period); return u && {label: `Giá chào thuê đất miền ${REG[r]} ${QL(u.period)}`, value: `${nf(u.ask_usd, 1)} USD/m²/kỳ`, delta: c && c.ok && f.period !== u.period ? `${pf(c.rel)} so ${QL(f.period)} (cùng phạm vi)` : '', dcls: 'up', sub: `kỳ USD cuối cùng · ${srcA(u.src)}`}; }),
      ...rs.map(r => { const v = lastVnd(r), ry = v && K.reportedOf(D, r, 'rent_yoy', 'C&W').find(x => x.period === v.period); return v && {label: `Giá chào thuê miền ${REG[r]} ${QL(v.period)}`, value: `${nf(v.ask_vnd / 1e6, 3)} triệu đ/m²/kỳ`, delta: ry ? `${pf(ry.value)} so cùng kỳ (C&W công bố)` : '', dcls: ry && ry.value < 0 ? 'dn' : 'up', sub: `báo giá VND, không nối với chuỗi USD · ${srcA(v.src)}${ry ? ' · ' + srcA(ry.src) : ''}`}; }),
      ...q3.filter(p => st.prov === 'all' || p.province_vi === st.prov).map(p => ({label: `${p.province_vi} · giá so cùng kỳ ${QL(p.period)}`, value: pf(p.rent_yoy), dcls: p.rent_yoy < 0 ? 'dn' : 'up', delta: `lấp đầy ${pf(p.occ, 1, false)}`, sub: `C&W công bố ${srcA(p.src)}`}))
    ])));
    // Mục "Ma trận sức mạnh giá" (kcn-re-matrix: lấp đầy × giá chào so cùng kỳ theo tỉnh) bỏ 02/12/2026 theo yêu cầu người dùng (chỉ 3 tỉnh có đủ số).
    box.append(section('A', 'Xu hướng giá chào thuê theo vùng', 'Đơn vị: đất KCN là USD (hoặc đồng)/m² cho cả thời hạn thuê còn lại, thường đến hết thời hạn dự án, không phải tiền thuê mỗi tháng; nhà xưởng, nhà kho xây sẵn là USD/m²/tháng. Đây là giá chào của C&W, không phải giá giao dịch; giá giao dịch chưa có nguồn công khai. Giá bình quân vùng có thể đổi do cơ cấu dự án trong mẫu (C&W đổi phạm vi từ Q3/2025, thêm tỉnh có giá thấp hơn), không hẳn do giá từng KCN đổi.'));
    const g = el('div', 'kc-grid');
    const unitCtl = ['usd', 'vnd'].map(u => `<button type="button" data-kc-unit="${u}" aria-pressed="${st.unit === u}">${u.toUpperCase()}</button>`).join('');
    if (st.seg === 'land') {
      if (st.unit === 'usd') {
        const L = labelsInRange().filter(q => D.market.some(m => m.period === q && fin(m.ask_usd)));
        const sets = [];
        rs.forEach(r => ['PRE', 'POST'].forEach(co => { const rows = L.map(q => D.market.find(m => m.period === q && m.region === r && m.cohort === co)); if (rows.some(x => x && fin(x.ask_usd))) sets.push({label: `${REG[r]} · ${co === 'PRE' ? 'trước' : 'sau'} sáp nhập`, type: 'line', color: r === 'North' ? C.blue : C.teal, dash: co === 'PRE' ? [3, 3] : undefined, data: rows.map(x => (x && fin(x.ask_usd) ? x.ask_usd : null)), meta: rows.map(x => x && {period: x.period, cls: 'ACTUAL', src: x.src, extra: ['Giá chào sơ cấp, không phải giá giao dịch']})}); }));
        g.append(card({id: 'kcn-re-usd', title: 'Giá chào thuê đất KCN — USD', sub: 'USD/m²/kỳ thuê còn lại · C&W · nét đứt = phạm vi trước sáp nhập', qa: ['RENT_CURRENCY_CHANGE', 'GEOGRAPHY_REBASE', 'ASKING_VS_EXECUTION'], srcs: D.market.map(m => m.src), controls: unitCtl,
          legend: sets.map(s => `<span><i style="background:${s.color}${s.dash ? ';opacity:.55' : ''}"></i>${esc(s.label)}</span>`).join(''),
          take: 'Từ Q3/2026 C&W chỉ báo giá VND, nên chuỗi USD dừng ở Q2/2026; bấm VND để xem kỳ mới.',
          table: () => ({head: ['Kỳ', 'Vùng', 'Phạm vi', 'USD/m²/kỳ', 'Source_ID'], rows: D.market.filter(m => fin(m.ask_usd) && regOn(m.region) && inRange(m.period)).map(m => [QL(m.period), REG[m.region], m.cohort === 'PRE' ? 'Trước sáp nhập' : 'Sau sáp nhập', m.ask_usd, m.src])}),
          draw: h => draw(h, combo({labels: L.map(QL), sets, y: {unit: 'USD/m²', zero: false, fmt: v => nf(v, 1), title: 'USD/m²/kỳ'}, markers: L.indexOf(D.rebase) > 0 ? [{label: QL(D.rebase), text: 'Đổi phạm vi C&W'}] : []}))}));
      } else {
        const items = rs.map(r => lastVnd(r)).filter(Boolean).map(v => ({label: `Miền ${REG[v.region]} (vùng)`, v: v.ask_vnd, period: v.period, src: v.src, c: v.region === 'North' ? C.blue : C.teal}))
          .concat(D.province.filter(p => fin(p.ask_vnd) && regOn(p.region)).map(p => ({label: p.province_vi, v: p.ask_vnd, period: p.period, src: p.src, c: C.tealD, yoy: p.rent_yoy})));
        g.append(card({id: 'kcn-re-vnd', title: 'Giá chào thuê đất KCN — VND', sub: `triệu đ/m²/kỳ thuê còn lại · ${QL(items[0] ? items[0].period : '')} · chưa có kỳ VND trước để so`, qa: ['RENT_CURRENCY_CHANGE', 'ASKING_VS_EXECUTION'], srcs: items.map(i => i.src), controls: unitCtl,
          table: () => ({head: ['Phạm vi', 'Kỳ', 'VND/m²/kỳ', 'So cùng kỳ (C&W công bố)', 'Source_ID'], rows: items.map(i => [i.label, QL(i.period), i.v, i.yoy == null ? null : pf(i.yoy), i.src])}),
          draw: h => { draw(h, combo({labels: items.map(i => i.label), horizontal: true, sets: [{label: 'Giá chào thuê', type: 'bar', color: C.blue, data: items.map(i => i.v / 1e6), meta: items.map(i => ({period: i.period, cls: 'ACTUAL', src: i.src, extra: i.yoy == null ? [] : [`So cùng kỳ (C&W): ${pf(i.yoy)}`]}))}], y: {unit: 'triệu đ/m²', fmt: v => nf(v, 3)}, labelsCfg: {show: true, fmt: v => nf(v, 3)}})); recolor(h, items.map(i => i.c)); }}));
      }
    } else {
      const seg = st.seg, rows = rbfRows(seg).filter(x => regOn(x.region)), L = [...new Set(rows.map(x => x.period))].sort((a, b) => K.qk(a) - K.qk(b));
      const sets = [];
      rs.forEach(r => ['PRE', 'POST'].forEach(co => { const pts = L.map(q => rows.find(x => x.period === q && x.region === r && x.cohort === co && fin(x.ask_usd))); if (pts.some(Boolean)) sets.push({label: `${REG[r]} · ${co === 'PRE' ? 'trước' : 'sau'} sáp nhập`, type: 'line', color: r === 'North' ? C.blue : C.teal, dash: co === 'PRE' ? [3, 3] : undefined, data: pts.map(x => x && x.ask_usd), meta: pts.map(x => x && {period: x.period, cls: 'ACTUAL', src: x.src})}); }));
      const vnd = rows.filter(x => fin(x.ask_vnd));
      g.append(card({id: 'kcn-re-rbf', title: `Giá chào thuê ${seg === 'RBF' ? 'nhà xưởng' : 'nhà kho'} xây sẵn`, sub: `USD/m²/tháng · C&W${vnd.length ? ` · ${QL(vnd[0].period)} báo giá VND: ${vnd.map(x => `${REG[x.region]} ${nf(x.ask_vnd)} đ/m²/tháng`).join(', ')}` : ''}`, qa: ['RENT_CURRENCY_CHANGE', 'GEOGRAPHY_REBASE'], srcs: rows.map(x => x.src), wide: true,
        legend: sets.map(s => `<span><i style="background:${s.color}${s.dash ? ';opacity:.55' : ''}"></i>${esc(s.label)}</span>`).join(''),
        table: () => ({head: ['Kỳ', 'Vùng', 'USD/m²/tháng', 'VND/m²/tháng', 'Source_ID'], rows: rows.map(x => [QL(x.period), REG[x.region], x.ask_usd, x.ask_vnd, x.src])}),
        draw: h => draw(h, combo({labels: L.map(QL), sets, y: {unit: 'USD/m²/tháng', zero: false, fmt: v => nf(v, 2)}, markers: L.indexOf('2025Q3') > 0 ? [{label: 'Q3/2025', text: 'Đổi phạm vi'}] : []}))}));
    }
    // Bảng "Giá chào thuê đặt cạnh lấp đầy, hấp thụ và cung mới" (kcn-re-fund) bỏ 27/11/2026 theo yêu cầu người dùng.
    const sp = D.province.filter(p => p.region === 'South' && fin(p.occ) && inRange(p.period)), SL = [...new Set(sp.map(p => p.period))].sort((a, b) => K.qk(a) - K.qk(b)), pc = {'TP.HCM': C.navy, 'Đồng Nai': C.teal, 'Tây Ninh': C.plum};
    if (regOn('South') && st.seg === 'land') g.append(card({id: 'kcn-re-provocc', title: 'Lấp đầy theo tỉnh — miền Nam', sub: '% · C&W · địa giới sau sáp nhập', qa: ['PROVINCE_OCCUPANCY_REVISION'], srcs: sp.map(p => p.src),
      legend: Object.entries(pc).map(([k, c]) => `<span><i style="background:${c}"></i>${k}</span>`).join(''),
      table: () => ({head: ['Kỳ', 'Tỉnh', 'Lấp đầy', 'Source_ID'], rows: sp.map(p => [QL(p.period), p.province_vi, pf(p.occ, 1, false), p.src])}),
      draw: h => draw(h, combo({labels: SL.map(QL), sets: Object.keys(pc).map(n => ({label: n, type: 'line', color: pc[n], data: SL.map(q => { const p = sp.find(x => x.period === q && x.province_vi === n); return p ? p.occ * 100 : null; }), meta: SL.map(q => { const p = sp.find(x => x.period === q && x.province_vi === n); return p && {period: q, cls: 'ACTUAL', src: p.src}; })})), y: {unit: '%', zero: false, min: 50, max: 100, fmt: v => nf(v, 1)}}))}));
    box.append(g);

    // Mục "Tỉnh nào lấp đầy cao…" (bảng theo tỉnh, kcn-re-heat) bỏ 27/11/2026 theo yêu cầu người dùng.
    // Ma trận lấp đầy × giá chào YoY dời lên đầu tab (01/12/2026).
    // Mục "Hai địa phương khác nhau ở đâu?" (kcn-re-compare) bỏ 27/11/2026 theo yêu cầu người dùng.
    // Mục "Hàm ý theo địa phương" (thẻ nhận định R3–R5) bỏ 27/11/2026 theo yêu cầu người dùng.
  }
  function provRows() {
    const names = [...new Set(D.province.map(p => p.province_vi))];
    return names.map(n => {
      const rows = D.province.filter(p => p.province_vi === n).sort((a, b) => K.qk(a.period) - K.qk(b.period));
      const occ = rows.filter(p => fin(p.occ)).pop(), usd = rows.filter(p => fin(p.ask_usd)).pop(), vnd = rows.filter(p => fin(p.ask_vnd)).pop(), yy = rows.filter(p => fin(p.rent_yoy)).pop();
      const pa = D.pipe_area.find(a => a.province_vi === n), ref = rows.find(p => fin(p.abs_ref_ha));
      const sig = occ && yy && occ.period === yy.period ? K.quadrant(occ.occ, yy.rent_yoy, thNow()) : null;
      return {n, region: rows[0].region, occ, usd, vnd, yy, pa, ref, sig, pre: rows.every(p => /PRE/.test(p.geo || ''))};
    }).filter(x => regOn(x.region));
  }
  function heatCard() {
    const rows = provRows();
    const occBg = v => { const t = Math.max(0, Math.min(1, (v - 0.5) / 0.5)); return `rgba(41,56,168,${(0.08 + t * 0.55).toFixed(2)})`; };
    const yoyBg = v => v >= 0 ? `rgba(27,107,58,${Math.min(0.5, 0.08 + v * 4).toFixed(2)})` : `rgba(161,53,43,${Math.min(0.5, 0.08 - v * 4).toFixed(2)})`;
    const td = (v, txt, tip, bg) => v == null ? `<td class="kc-hm-na" title="Nguồn chưa công bố">—</td>` : `<td class="kc-num" title="${esc(tip)}" style="background:${bg || 'transparent'}">${txt}</td>`;
    const tr = rows.map(x => `<tr class="${st.prov === x.n ? 'kc-hl' : ''}"><td><b>${esc(x.n)}</b>${x.pre ? ' <span class="kc-chip kc-nt" title="Địa giới trước sáp nhập, chỉ tham khảo">trước sáp nhập</span>' : ''}</td><td>${REG[x.region]}</td>` +
      td(x.occ && x.occ.occ, x.occ ? pf(x.occ.occ, 1, false) : '', x.occ ? `${QL(x.occ.period)} · ${srcName(x.occ.src)}` : '', x.occ ? occBg(x.occ.occ) : '') +
      td(x.usd && x.usd.ask_usd, x.usd ? nf(x.usd.ask_usd, 1) : '', x.usd ? `USD/m²/kỳ · ${QL(x.usd.period)} · ${srcName(x.usd.src)}` : '') +
      td(x.vnd && x.vnd.ask_vnd, x.vnd ? nf(x.vnd.ask_vnd / 1e6, 3) : '', x.vnd ? `triệu đ/m²/kỳ · ${QL(x.vnd.period)} · ${srcName(x.vnd.src)}` : '') +
      td(x.yy && x.yy.rent_yoy, x.yy ? pf(x.yy.rent_yoy) : '', x.yy ? `${QL(x.yy.period)} · C&W công bố · ${srcName(x.yy.src)}` : '', x.yy ? yoyBg(x.yy.rent_yoy) : '') +
      td(x.pa && x.pa.implied_ha, x.pa ? `${pf(x.pa.share, 0, false)} · ${nf(x.pa.implied_ha)} ha` : '', x.pa ? `Dự phóng phái sinh ${x.pa.period} · ${srcName(x.pa.src)}` : '') +
      td(x.ref && x.ref.abs_ref_ha, x.ref ? `${nf(x.ref.abs_ref_ha)} / ${nf(x.ref.stock_ref_ha)}` : '', x.ref ? `Hấp thụ / nguồn cung tỉnh ${QL(x.ref.period)}, không khớp số vùng: chỉ tham khảo` : '') +
      `<td>${x.sig ? `<span class="kc-chip kc-q${x.sig}">${esc(K.QUAD_TEXT[x.sig])}</span>` : '<span class="kc-na">Thiếu lấp đầy hoặc giá YoY cùng kỳ</span>'}</td></tr>`).join('');
    return card({id: 'kcn-re-heat', title: 'Thị trường KCN theo tỉnh', sub: 'kỳ mới nhất có số của từng chỉ tiêu · màu: lấp đầy (xanh đậm = cao), giá YoY (xanh lá tăng, đỏ giảm)', wide: true, qa: ['PROVINCE_ABSORPTION_NOT_RECONCILED', 'PROVINCE_OCCUPANCY_REVISION', 'RENT_CURRENCY_CHANGE'], srcs: D.province.map(p => p.src),
      body: `<div class="tablewrap" data-no-fold><table class="kc-t kc-hm" data-no-fold><thead><tr><th>Tỉnh</th><th>Vùng</th><th>Lấp đầy</th><th>Giá USD/m²/kỳ</th><th>Giá triệu đ/m²/kỳ</th><th>Giá so cùng kỳ</th><th>Cung dự kiến 2026–28</th><th>Hấp thụ / cung tỉnh (ha)</th><th>Tín hiệu (ngưỡng ma trận)</th></tr></thead><tbody>${tr}</tbody></table></div>`,
      table: () => ({head: ['Tỉnh', 'Vùng', 'Lấp đầy', 'Kỳ lấp đầy', 'USD/m²/kỳ', 'Kỳ USD', 'VND/m²/kỳ', 'Kỳ VND', 'Giá YoY', 'Tỷ trọng cung mới', 'Cung dự kiến (ha)', 'Tín hiệu'], rows: rows.map(x => [x.n, REG[x.region], x.occ ? x.occ.occ : null, x.occ ? QL(x.occ.period) : null, x.usd ? x.usd.ask_usd : null, x.usd ? QL(x.usd.period) : null, x.vnd ? x.vnd.ask_vnd : null, x.vnd ? QL(x.vnd.period) : null, x.yy ? x.yy.rent_yoy : null, x.pa ? x.pa.share : null, x.pa ? Math.round(x.pa.implied_ha) : null, x.sig ? K.QUAD_TEXT[x.sig] : null])})});
  }
  function compareCard() {
    const rows = provRows(), names = rows.map(r => r.n);
    if (!st.cmp || !names.includes(st.cmp[0])) st.cmp = [names[0], names[1] || names[0]];
    const sel = (i) => `<select data-kc-cmp="${i}">${names.map(n => `<option ${st.cmp[i] === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    const a = rows.find(r => r.n === st.cmp[0]), b = rows.find(r => r.n === st.cmp[1]);
    const line = (lab, f) => `<tr><th>${lab}</th><td>${f(a)}</td><td>${f(b)}</td></tr>`;
    const warn = [];
    const per = x => [x.occ, x.usd, x.vnd, x.yy].filter(Boolean).map(p => p.period);
    if (a && b && (a.pre !== b.pre)) warn.push('Hai tỉnh thuộc hai phiên bản địa giới khác nhau (trước/sau sáp nhập).');
    if (a && b && JSON.stringify([...new Set(per(a))]) !== JSON.stringify([...new Set(per(b))])) warn.push('Các chỉ tiêu của hai tỉnh khác kỳ công bố.');
    if (a && b && a.region !== b.region) warn.push('Hai tỉnh ở hai vùng: số liệu từ hai bản khảo sát C&W khác nhau.');
    const body = a && b ? `<div class="kc-ctl">${sel(0)} <span>so với</span> ${sel(1)}</div><div class="tablewrap" data-no-fold><table class="kc-t kc-cmp" data-no-fold><thead><tr><th></th><th>${esc(a.n)}</th><th>${esc(b.n)}</th></tr></thead><tbody>` +
      line('Lấp đầy', x => (x.occ ? `${pf(x.occ.occ, 1, false)} <span class="kc-na">${QL(x.occ.period)}</span>` : '—')) +
      line('Giá chào thuê', x => [x.usd ? `${nf(x.usd.ask_usd, 1)} USD <span class="kc-na">${QL(x.usd.period)}</span>` : '', x.vnd ? `${nf(x.vnd.ask_vnd / 1e6, 3)} triệu đ <span class="kc-na">${QL(x.vnd.period)}</span>` : ''].filter(Boolean).join('<br>') || '—') +
      line('Giá so cùng kỳ', x => (x.yy ? pf(x.yy.rent_yoy) : '—')) +
      line('Đất trống', () => '<span class="kc-na">Chưa có số cấp tỉnh</span>') +
      line('Cung dự kiến 2026–28', x => (x.pa ? `${nf(x.pa.implied_ha)} ha (${pf(x.pa.share, 0, false)} của vùng)` : '—')) +
      line('Áp lực cạnh tranh', x => (x.sig ? K.QUAD_TEXT[x.sig] + (x.pa && x.pa.share >= K.TH.r5_share ? '; nhận nhiều cung mới' : '') : 'Không đủ dữ liệu')) +
      `</tbody></table></div>${warn.length ? `<p class="kc-warnline">⚠ ${esc(warn.join(' '))} Không kết luận tỉnh nào tốt hơn.</p>` : ''}` : '<p class="kc-gap">Chưa đủ tỉnh để so.</p>';
    return card({id: 'kcn-re-compare', title: 'So sánh hai địa phương', sub: 'mỗi số ghi kèm kỳ', wide: true, kind: 'derived', srcs: D.province.map(p => p.src), body});
  }

  /* ===================== 5. Quỹ đất & doanh nghiệp ===================== */
  /* ---------- 5C · Diện tích cho thuê đất KCN 2023–2025 (29/11/2026, data/kcn/lease-history.json → D.lease_history) ----------
     Một chart cột theo năm cho một dòng (mã/dự án + chỉ tiêu + phạm vi); so sánh nhiều dòng chỉ khi cùng loại chỉ tiêu, cùng cấp phạm vi,
     cùng kỳ cả năm; chi tiết theo dự án (NTC2/NTC3, SIP Phước Đông, các dự án KBC). Bảng độ phủ tính từ đúng các điểm vẽ chart (KcnInsights). */
  const LS = {id: 'ntc-co', metric: 'all', kcn: false, off: false, cmp: false, drill: false, open: {}};
  const LSPAL = [C.navy, C.teal, C.plum, C.amber, '#6171C5', C.tealD, '#8997D6', C.grey];
  const fha = v => fin(v) ? v.toLocaleString('vi-VN', {maximumFractionDigits: 3}) : '—';
  const LSST = {PRIMARY: ['ok', 'Doanh nghiệp công bố'], SECONDARY: ['est', 'Tham khảo – nguồn thứ cấp'], DERIVED: ['der', 'Tính ngược từ công bố'], MISSING: ['nt', 'Chưa có số']};
  const LSLV = {company: 'Toàn công ty', park: 'Một KCN/CCN', portfolio: 'Danh mục KCN', ecosystem: 'Hệ sinh thái (gồm liên doanh)'};
  const lsChip = s => `<span class="kc-chip kc-${(LSST[s] || [])[0] || 'nt'}">${esc((LSST[s] || [])[1] || s)}</span>`;
  const lsShort = p => !p || p.value == null ? 'Chưa có số' : (p.approx ? '~' : '') + fha(p.value) + (p.value === 0 ? ' ha' : '') + (p.period !== 'FY' ? ' (' + (p.period === '9M' ? '9T' : p.period) + ')' : '');
  const lsVal = p => !p || p.value == null ? 'Chưa có số' : (p.approx ? '~' : '') + fha(p.value) + ' ha' + (p.period !== 'FY' ? ` · ${K.periodLabel(p)}` : '');
  const lsName = s => `${s.ticker} · ${s.project}`;
  const lsDocOf = p => p && p.doc ? K.leaseHist(D).docs[p.doc] : null;
  const lsDoc = p => { const d = lsDocOf(p); if (!d) return '<span class="kc-na">—</span>'; return (d.url ? `<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.name)} ↗</a>` : `${esc(d.name)} <span class="kc-na">· chưa có link</span>`) + (p.page ? ` <span class="kc-na">· ${esc(p.page)}</span>` : ''); };
  const lsF = () => ({metric: LS.metric, kcnOnly: LS.kcn, officialOnly: LS.off});
  const lsList = () => K.leaseFilter(D, lsF()).filter(s => coOn(s.ticker));
  const lsBasis = s => (K.leaseHist(D).basis || {})[s.basis] || s.basis;
  const lsMetric = s => ((K.leaseHist(D).metrics || {})[s.metric] || {}).short || s.metric;
  function lsTotal(parent) { // "Tổng các dự án có dữ liệu" (KBC): không phải tổng toàn công ty
    const t = K.leaseProjectsTotal(D, parent, lsF());
    return {id: parent.id + '-sum', ticker: parent.ticker, project: 'Tổng các dự án có dữ liệu', scope: 'Cộng các dự án đã thu thập, không phải toàn danh mục', label: parent.label, metric: parent.metric, level: parent.level, basis: parent.basis,
      points: t.map(x => ({year: x.year, period: 'FY', value: x.value, status: x.value == null ? 'MISSING' : 'DERIVED', note: x.projects.length ? 'Cộng: ' + x.projects.join(', ') : ''}))};
  }
  function lsMode(s, list) {
    if (LS.cmp) { const g = K.leaseComparable(D, s, lsF()).filter(x => coOn(x.ticker)); return {kind: 'cmp', series: g.some(x => x.id === s.id) ? g : [s].concat(g)}; }
    const kids = (s.children || []).map(id => K.leaseById(D, id)).filter(k => k && list.includes(k));
    if (LS.drill && kids.length) return {kind: 'drill', series: [s.points.some(p => p.value != null) ? s : lsTotal(s)].concat(kids)};
    return {kind: 'one', series: [s]};
  }
  function lsCats(series, fyOnly) {
    const extra = [];
    if (!fyOnly) series.forEach(s => s.points.filter(p => p.period !== 'FY' && p.value != null).forEach(p => { const l = K.periodLabel(p); if (!extra.some(e => e.label === l)) extra.push({label: l, year: p.year, period: p.period}); }));
    return K.leaseHist(D).years.map(y => ({label: String(y), year: y, period: 'FY'})).concat(extra);
  }
  function lsSet(s, cats, color) {
    const pts = cats.map(c => K.leasePoint(s, c.year, c.period));
    return {label: lsName(s), type: 'bar', color, missing: true, data: pts.map(p => (p && p.value != null ? p.value : null)), est: pts.map(p => !!p && (p.status === 'SECONDARY' || p.status === 'DERIVED')),
      meta: pts.map((p, i) => { const d = lsDocOf(p); return {short: lsShort(p), txt: lsVal(p), extra: [`Kỳ: ${cats[i].period === 'FY' ? 'Năm ' + cats[i].year : K.periodLabel(cats[i])}`, `Dự án/phạm vi: ${(p && p.project) || s.scope}`, `Chỉ tiêu: ${s.label}`,
        `Trạng thái nguồn: ${(LSST[p ? p.status : 'MISSING'] || [])[1]}`, d ? `Tài liệu: ${d.name}${p.page ? ' · ' + p.page : ''}` : '', d ? (d.url ? 'Link tài liệu: bảng "Nguồn từng năm" dưới chart' : 'Chưa có link tài liệu') : '', p && p.note ? p.note : ''].filter(Boolean)}; })};
  }
  const lsGap = {id: 'kcLsGap', afterDatasetsDraw(ch) {
    const o = ch.options.plugins.kcLsGap; if (!o || !o.show) return;
    const y = ch.scales.y, ctx = ch.ctx, base = y.getPixelForValue(Math.max(0, y.min));
    ctx.save(); ctx.font = '600 10.5px Inter,Arial,sans-serif'; ctx.fillStyle = '#7a8399'; ctx.textAlign = 'center';
    ch.data.datasets.forEach((d, k) => { if (!ch.isDatasetVisible(k)) return; ch.getDatasetMeta(k).data.forEach((p, i) => { if (d.data[i] == null) ctx.fillText('Chưa có số', p.x, base - 14); }); });
    ctx.restore();
  }};
  function lsYoY(s, c) {
    const ch = K.leaseChange(s, c.year, c.period);
    if (!ch.ok) return ch.reason === 'Năm đầu của chuỗi' ? '<span class="kc-na">—</span>' : `<span class="kc-na">— · ${esc(ch.reason)}</span>`;
    const a = `${ch.abs > 0 ? '+' : ''}${fha(ch.abs)} ha`;
    return ch.pct == null ? `${a} <span class="kc-na">· ${esc(ch.reason)}</span>` : `${a} · ${pf(ch.pct)}${ch.reason ? ` <span class="kc-na">· ${esc(ch.reason)}</span>` : ''}`;
  }
  function lsChartCard() {
    const H = K.leaseHist(D), list = lsList();
    if (!list.some(s => s.id === LS.id)) LS.id = (list[0] || {}).id;
    const s = K.leaseById(D, LS.id), byT = {};
    list.forEach(x => (byT[x.ticker] = byT[x.ticker] || []).push(x));
    const opt = Object.entries(byT).map(([t, arr]) => `<optgroup label="${esc(t)}">${arr.map(x => `<option value="${esc(x.id)}" ${x.id === LS.id ? 'selected' : ''}>${esc(lsName(x))}</option>`).join('')}</optgroup>`).join('');
    const hasKids = s && (s.children || []).some(id => list.some(x => x.id === id));
    const controls = `<label>Chỉ tiêu <select data-ls="metric"><option value="all">Tất cả chỉ tiêu</option>${Object.entries(H.metrics).map(([k, m]) => `<option value="${k}" ${LS.metric === k ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}</select></label>` +
      `<label>Mã/Dự án <select data-ls="id">${opt}</select></label>` +
      `<label><input type="checkbox" data-ls="kcn" ${LS.kcn ? 'checked' : ''}> Chỉ KCN</label><label><input type="checkbox" data-ls="off" ${LS.off ? 'checked' : ''}> Chỉ hợp đồng chính thức</label>` +
      (hasKids ? `<label><input type="checkbox" data-ls="drill" ${LS.drill && !LS.cmp ? 'checked' : ''}> Chi tiết theo dự án</label>` : '') + `<label><input type="checkbox" data-ls="cmp" ${LS.cmp ? 'checked' : ''}> So sánh cùng loại</label>`;
    if (!s) return card({id: 'kcn-lb-lease', title: 'Diện tích cho thuê đất KCN theo năm', wide: true, kind: 'document', cadence: 'annual', srcs: [], unit: 'ha', controls, body: '<p class="kc-gap">Không có dòng nào khớp bộ lọc hiện tại.</p>'});
    const mode = lsMode(s, list), cats = lsCats(mode.series, mode.kind === 'cmp');
    const cov = K.leaseCoverage(D, s);
    const flags = [s.def_break ? `Đổi định nghĩa từ ${s.def_break}: ${esc(s.basis_note || '')}` : '', s.flag ? esc(s.flag) + '.' : '', s.overlap_note ? esc(s.overlap_note) : '', s.gap_note ? esc(s.gap_note) : '',
      s.cumulative ? `${esc(s.cumulative.note)}: <b>${fha(s.cumulative.value)} ha</b>.` : ''].filter(Boolean);
    let note = '';
    if (mode.kind === 'cmp') {
      const lvl = LSLV[s.level] || s.level;
      note = mode.series.length > 1 ? `So sánh ${mode.series.length} dòng cùng chỉ tiêu «${esc(lsMetric(s))}», cùng cơ sở «${esc(lsBasis(s))}», cùng cấp phạm vi «${esc(lvl)}», kỳ cả năm. Phạm vi từng dòng vẫn là của doanh nghiệp đó; không cộng các cột.${mode.series.some(x => x.overlaps) ? ' Có dòng chồng lấn phạm vi (ghi trong bảng độ phủ).' : ''}`
        : `Không có dòng nào khác cùng chỉ tiêu «${esc(lsMetric(s))}», cùng cơ sở «${esc(lsBasis(s))}» và cùng cấp phạm vi «${esc(lvl)}» trong bộ lọc hiện tại để so.`;
    } else if (mode.kind === 'drill') note = `Chi tiết theo dự án của ${esc(s.ticker)}.${mode.series[0].id.endsWith('-sum') ? ' Cột đầu là tổng các dự án có dữ liệu, không phải tổng toàn công ty.' : ''}${s.id === 'sip-pf' ? ' Phước Đông giảm 41,4 ha trong 2025, ≈90% mức giảm 45,9 ha của toàn danh mục.' : ''}`;
    const head = `<div class="kc-lsh"><div><b>${esc(s.label)}</b> <span class="kc-chip kc-der">${esc(lsMetric(s))}</span> <span class="kc-chip kc-nt">${esc(lsBasis(s))}</span></div>` +
      `<div class="kc-na">${esc(lsName(s))} · Phạm vi: ${esc(s.scope)} · Nguồn sơ cấp ${cov.primary.length}/${cov.n} năm${cov.ref.length ? ` · tham khảo ${cov.ref.join(', ')}` : ''}${cov.partial.length ? ` · kỳ lẻ ${cov.partial.map(x => x.label).join(', ')}` : ''}</div>` +
      (s.basis_note && !s.def_break ? `<div class="kc-na">${esc(s.basis_note)}</div>` : '') + (flags.length ? `<div class="kc-lsf">⚠ ${flags.join(' ')}</div>` : '') + (note ? `<div class="kc-lsn">${note}</div>` : '') + '</div>';
    const sets = mode.series.map((x, i) => lsSet(x, cats, mode.kind === 'one' ? (TKC[x.ticker] || C.blue) : LSPAL[i % LSPAL.length]));
    const legend = (mode.kind === 'one' ? '' : sets.map(x => `<span><i style="background:${x.color}"></i>${esc(x.label)}</span>`).join('')) +
      `<span><i style="background:${mode.kind === 'one' ? sets[0].color : C.grey}"></i>Doanh nghiệp công bố</span><span><i class="kc-hatch"></i>Tham khảo – thứ cấp / tính ngược</span><span>○ Chưa có số</span>`;
    // Nguồn từng năm: một dòng (chi tiết) hoặc ma trận dòng × năm.
    let src;
    if (mode.kind === 'one') src = `<table class="kc-t kc-lsy" data-no-fold><thead><tr><th>Kỳ</th><th>Diện tích</th><th>So năm trước</th><th>Trạng thái nguồn</th><th>Tài liệu</th><th>Ghi chú</th></tr></thead><tbody>${cats.map(c => { const p = K.leasePoint(s, c.year, c.period);
        return `<tr><td data-th="Kỳ">${esc(c.period === 'FY' ? String(c.year) : c.label)}</td><td data-th="Diện tích" class="kc-num">${p && p.value != null ? lsVal(p) : '<span class="kc-na">Chưa có số</span>'}</td><td data-th="So năm trước">${p && p.value != null ? lsYoY(s, c) : '<span class="kc-na">—</span>'}</td><td data-th="Trạng thái nguồn">${lsChip(p ? p.status : 'MISSING')}</td><td data-th="Tài liệu">${lsDoc(p)}</td><td data-th="Ghi chú">${esc((p && (p.project ? p.project + '. ' : '') + (p.note || '')) || '') || '<span class="kc-na">—</span>'}</td></tr>`; }).join('')}</tbody></table>`;
    else src = `<table class="kc-t kc-lsy" data-no-fold><thead><tr><th>Mã/Dự án</th>${cats.map(c => `<th class="kc-num">${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${mode.series.map(x => `<tr><td data-th="Mã/Dự án"><b>${esc(x.ticker)}</b> · ${esc(x.project)}</td>${cats.map(c => { const p = K.leasePoint(x, c.year, c.period), d = lsDocOf(p);
        return `<td data-th="${esc(c.label)}" class="kc-num">${p && p.value != null ? esc(lsVal(p).replace(/ · .*/, '')) + '<br>' + lsChip(p.status) : '<span class="kc-na">Chưa có số</span>'}${d ? `<br><span class="kc-na">${d.url ? `<a href="${esc(d.url)}" target="_blank" rel="noopener">tài liệu ↗</a>` : 'chưa có link'}</span>` : ''}${p && p.note && x.id.endsWith('-sum') ? `<br><span class="kc-na">${esc(p.note)}</span>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
    const c = card({id: 'kcn-lb-lease', title: 'Diện tích cho thuê đất KCN theo năm', wide: true, kind: 'document', cadence: 'annual', srcs: [], unit: 'ha', controls, height: 300, legend,
      srcText: 'công bố của doanh nghiệp (BCTN, ĐHĐCĐ), Vietcap, báo cáo phân tích; tài liệu từng điểm ở bảng "Nguồn từng năm"',
      table: () => ({head: ['Mã', 'Dự án', 'Năm', 'Kỳ', 'Diện tích (ha)', 'Xấp xỉ', 'Chỉ tiêu', 'Phạm vi', 'Trạng thái nguồn', 'Tài liệu', 'URL', 'Trang/mục', 'Ghi chú'],
        rows: mode.series.flatMap(x => x.points.map(p => [x.ticker, p.project || x.project, p.year, p.period === 'FY' ? 'Cả năm' : K.periodLabel(p), p.value, p.approx ? '~' : '', x.label, x.scope, (LSST[p.status] || [])[1], (lsDocOf(p) || {}).name || '', (lsDocOf(p) || {}).url || '', p.page || '', p.note || '']))}),
      draw: h => { const cfg = combo({labels: cats.map(x => x.label), sets, y: {unit: 'ha', fmt: v => fha(v)}, missing: true, labelsCfg: {show: sets.length <= 4, fmt: (v, i, d) => ((d.kcMeta || [])[i] || {}).short || fha(v)}});
        cfg.plugins = cfg.plugins.concat(lsGap); cfg.options.plugins.kcLsGap = {show: mode.kind === 'one'};
        cfg.options.plugins.tooltip.callbacks.label = x => `${x.dataset.label}: ${((x.dataset.kcMeta || [])[x.dataIndex] || {}).txt || fha(x.raw)}`;
        draw(h, cfg); }});
    c.querySelector('.kc-ctl').insertAdjacentHTML('afterend', head);
    c.querySelector('.pw-src').insertAdjacentHTML('beforebegin', `<details class="kc-lsd" open><summary>Nguồn từng năm</summary><div class="tablewrap" data-no-fold>${src}</div></details>`);
    return c;
  }
  function lsCoverageCard() {
    const list = lsList(), ids = new Set(list.map(s => s.id));
    const tops = list.filter(s => !s.parent || !ids.has(s.parent));
    const row = (s, child) => {
      const cv = K.leaseCoverage(D, s), kids = (s.children || []).filter(id => ids.has(id)), open = !!LS.open[s.id];
      const refT = cv.secondary.map(y => `${y} (thứ cấp)`).concat(cv.derived.map(y => `${y} (tính ngược)`)).concat(cv.partial.map(x => `${x.label} (kỳ lẻ, không vào cột cả năm)`));
      let sum = '';
      if (kids.length && !s.points.some(p => p.value != null)) { const t = K.leaseProjectsTotal(D, s, lsF()); sum = `Tổng các dự án có dữ liệu: ${t.map(x => `${x.year}: ${x.value == null ? '—' : fha(x.value) + ' ha'}`).join(' · ')} (${esc([...new Set(t.flatMap(x => x.projects))].join(', '))}).`; }
      const notes = [s.qa_note, s.gap_note, s.flag, s.overlap_note, cv.missing.length && cv.missing.length < cv.n ? `Thiếu số cả năm: ${cv.missing.join(', ')}` : ''].filter(Boolean).map(esc).concat(sum ? [sum] : []);
      return `<tr class="kc-lsr${child ? ' kc-lsc' : ''}${s.id === LS.id ? ' kc-lsr-on' : ''}" data-ls-row="${esc(s.id)}" tabindex="0" title="Bấm để xem trên chart${kids.length ? ' và mở chi tiết theo dự án' : ''}">` +
        `<td data-th="Mã/Dự án">${kids.length ? `<button type="button" class="kc-lstog" data-ls-tog="${esc(s.id)}" aria-expanded="${open}" aria-label="Mở dự án">${open ? '▾' : '▸'}</button>` : ''}<b>${esc(s.ticker)}</b> · ${esc(s.project)}${s.ptype === 'CCN' ? ' <span class="kc-chip kc-nt">CCN</span>' : s.ptype === 'ECOSYSTEM' ? ' <span class="kc-chip kc-nt">Hệ sinh thái</span>' : ''}</td>` +
        `<td data-th="Chỉ tiêu">${esc(s.label)}<br><span class="kc-chip kc-der">${esc(lsMetric(s))}</span> <span class="kc-chip kc-nt">${esc(lsBasis(s))}</span></td>` +
        `<td data-th="Nguồn sơ cấp" class="kc-num"><b>${cv.primary.length}/${cv.n} năm</b>${cv.primary.length && cv.primary.length < cv.n ? `<br><span class="kc-na">${cv.primary.join(', ')}</span>` : ''}</td>` +
        `<td data-th="Nguồn tham khảo">${refT.length ? esc(refT.join(', ')) : '<span class="kc-na">—</span>'}</td><td data-th="Ghi chú">${notes.join('<br>') || '<span class="kc-na">—</span>'}</td></tr>` +
        (open ? kids.map(id => row(K.leaseById(D, id), true)).join('') : '');
    };
    const body = `<div class="tablewrap" data-no-fold><table class="kc-t kc-lscov" data-no-fold><thead><tr><th>Mã/Dự án</th><th>Chỉ tiêu</th><th>Nguồn sơ cấp</th><th>Nguồn tham khảo</th><th>Ghi chú</th></tr></thead><tbody>${tops.map(s => row(s, false)).join('') || '<tr><td colspan="5">Không có dòng nào khớp bộ lọc hiện tại.</td></tr>'}</tbody></table></div>` +
      `<p class="kc-cap">Độ phủ tính riêng cho từng chỉ tiêu và phạm vi, từ đúng các điểm trên chart: một dự án đủ 3 năm không làm mã đủ 3 năm ở phạm vi toàn công ty. Bấm một dòng để xem trên chart; dòng có ▸ mở chi tiết theo dự án.</p>`;
    return card({id: 'kcn-lb-coverage', title: 'Độ phủ dữ liệu 2023–2025', wide: true, kind: 'derived', cadence: 'annual', srcs: [], unit: '', body,
      srcText: 'tính từ data/kcn/lease-history.json (cùng dữ liệu với chart)'});
  }
  function leaseSection(box, gridA, foldGrid) {
    // 01/12/2026: chart cạnh chart đất chưa lấp đầy (lưới A); bảng độ phủ vào mục thu gọn.
    gridA.append(lsChartCard());  // bảng "Độ phủ dữ liệu" (kcn-lb-coverage) bỏ 02/12/2026 theo yêu cầu người dùng
    const render = () => {
      [['kcn-lb-lease', lsChartCard]].forEach(([id, mk]) => {
        const old = box.querySelector(`[data-block-id="${id}"]`); if (!old) return;
        const n = mk(); old.replaceWith(n); paint(n.parentElement); refit(n.parentElement);
        if (window.FinShareImage) window.FinShareImage.scan(n.parentElement);
      });
    };
    const pick = (id, drill) => { LS.id = id; LS.cmp = false; LS.drill = drill; if (drill) LS.open[id] = true; render(); const cc = box.querySelector('[data-block-id="kcn-lb-lease"]'); if (cc && cc.getBoundingClientRect().top < 0) cc.scrollIntoView({behavior: 'smooth', block: 'start'}); };
    box._lsRender = render; box._lsPick = pick;
    if (box._lsBound) return;
    box._lsBound = true;
    box.addEventListener('change', e => { const t = e.target.closest('[data-ls]'); if (!t) return; const k = t.dataset.ls;
      if (k === 'metric' || k === 'id') LS[k] = t.value; else LS[k] = t.checked;
      if (k === 'id') LS.drill = false; if (k === 'cmp' && t.checked) LS.drill = false; if (k === 'drill' && t.checked) LS.cmp = false; box._lsRender(); });
    box.addEventListener('click', e => {
      const tg = e.target.closest('[data-ls-tog]'); if (tg) { const id = tg.dataset.lsTog; LS.open[id] = !LS.open[id]; if (LS.open[id]) box._lsPick(id, true); else box._lsRender(); return; }
      const r = e.target.closest('[data-ls-row]'); if (r && !e.target.closest('a')) { const s = K.leaseById(D, r.dataset.lsRow); box._lsPick(s.id, !!(s.children || []).length); }
    });
    box.addEventListener('keydown', e => { const r = e.target.closest('[data-ls-row]'); if (r && e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); r.click(); } });
  }

  const coOn = t => st.co === 'all' || st.co === t;
  const provOn = p => st.prov === 'all' || PROV_NORM(p) === st.prov;
  const PREC = {EXACT: ['', 'Số chính xác'], APPROX: ['~', 'Xấp xỉ'], LOWER_BOUND: ['>', 'Cận dưới'], SUM_OF_PROJECTS: ['', 'Cộng gross các dự án'], PROJECT: ['', 'Một dự án'], NONE: ['', 'Không có tổng đồng nhất']};
  function renderLandbank(box) {
    const L = D.landbank, lease = D.lease.filter(l => l.ticker === 'IDC');
    const plan = D.dev.find(d => d.ticker === 'IDC' && d.cls === 'COMPANY_PLAN' && d.metric === 'Land_leased_total');
    const bcm = L.filter(x => x.ticker === 'BCM' && fin(x.commercial_ha));
    box.append(el('div', '', kpis([
      lease.length && (() => { const y = lease[lease.length - 1].year, ch = K.leaseChange(K.leaseById(D, 'idc-co'), y); return {label: `IDC cho thuê đất KCN ${y}`, value: `${nf(lease[lease.length - 1].value_ha)} ha`, delta: ch.ok && ch.pct != null ? `${pf(ch.pct)} so ${y - 1}` : '', dcls: ch.pct < 0 ? 'dn' : 'up', sub: `${chip('ACTUAL')} BCTN 2025 hợp nhất · từ 2024 gồm MOU hoặc hợp đồng`}; })(),
      plan && {label: 'IDC kế hoạch ký mới 2026', value: `${nf(plan.value)} ha`, sub: `${chip('PLAN')} không phải số thực hiện`},
      bcm.length && {label: `BCM · ${bcm.length} KCN đang cho thuê`, value: `${nf(bcm.reduce((s, x) => s + x.unleased_est_ha, 0), 1)} ha`, sub: `chưa lấp đầy ước tính trên ${nf(bcm.reduce((s, x) => s + x.commercial_ha, 0))} ha thương phẩm ${chip('ESTIMATE')}`},
      {label: 'Đất sạch sẵn sàng bàn giao', value: 'Chưa công bố', sub: 'BCTN 2025 không ghi số kèm ngày đo; không suy từ quỹ đất. Tài liệu xác nhận: BCTN/ĐHCĐ ghi diện tích đất sạch và ngày đo'},
      {label: 'Doanh nghiệp trong workbook', value: `${D.company.length} mã`, sub: `${L.length} dòng dự án/giai đoạn · SIP chưa xác minh`}
    ])));
    box.append(section('A', 'Đất chưa lấp đầy và diện tích cho thuê thực hiện', 'Tách diện tích toàn dự án (gross), thương phẩm và phần chưa lấp đầy ước tính; quyền lợi kinh tế của doanh nghiệp ghi riêng khi dự án qua công ty con, liên doanh. Mỗi doanh nghiệp công bố một loại diện tích khác nhau: không xếp hạng chung, không cộng ngang.'));
    const rows = D.company.filter(c => coOn(c.ticker)).map(c => {
      const pr = L.filter(x => x.ticker === c.ticker), own = pr.filter(x => x.qa !== 'OVERLAPS_SZC'), ov = pr.filter(x => x.qa === 'OVERLAPS_SZC'), withC = own.filter(x => fin(x.commercial_ha)), withU = own.filter(x => fin(x.unleased_est_ha));
      const p = PREC[c.precision] || ['', c.precision];
      const vgc7 = c.ticker === 'VGC' && D.dev.find(d => d.ticker === 'VGC' && d.metric === 'Industrial_park_landbank');
      return `<tr><td><b>${esc(c.ticker)}</b><br><span class="kc-na">${esc(c.company)}</span></td><td class="kc-num">${fin(c.value_ha) ? p[0] + nf(c.value_ha, c.value_ha % 1 ? 2 : 0) + ' ha' : '<span class="kc-na">—</span>'}<br><span class="kc-chip kc-nt">${esc(p[1])}</span></td><td>${esc(c.kind || c.value_text || '')}${vgc7 ? `<br><span class="kc-na">ĐHCĐ 2026: >${nf(vgc7.value)} ha, 19 KCN (khác kỳ, cũng là cận dưới)</span>` : ''}</td>` +
        `<td class="kc-num">${withC.length ? nf(withC.reduce((s, x) => s + x.commercial_ha, 0), 1) + ` ha<br><span class="kc-na">${withC.length}/${own.length} dự án có số</span>` : '<span class="kc-na">—</span>'}${ov.length ? `<br><span class="kc-na">+ ${nf(ov[0].commercial_ha, 2)} ha thuê lại trong KCN Châu Đức (SZC), không cộng</span>` : ''}</td>` +
        `<td class="kc-num">${withU.length ? nf(withU.reduce((s, x) => s + x.unleased_est_ha, 0), 1) + ` ha<br><span class="kc-na">${withU.length} dự án · ước tính</span>` : '<span class="kc-na">—</span>'}</td><td class="kc-na">Chưa công bố</td><td class="kc-num">${fin(c.n_parks) ? nf(c.n_parks) : '—'} KCN · ${pr.length} dòng</td><td>${esc(c.compare_note || '')}</td><td>${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">BCTN ↗</a>` : ''}</td></tr>`;
    });
    const sip = D.coverage.find(c => c.ticker === 'SIP');
    if (sip && coOn('SIP')) rows.push(`<tr class="kc-dim"><td><b>SIP</b></td><td class="kc-na" colspan="6">${esc(sip.reason)}</td><td>${esc(sip.upgrade || '')}</td><td></td></tr>`);
    // Bảng "Quỹ đất KCN của doanh nghiệp niêm yết — BCTN 2025" (kcn-lb-company) bỏ 27/11/2026 theo yêu cầu người dùng.

    const g = el('div', 'kc-grid');
    const un = L.filter(x => fin(x.unleased_est_ha) && x.unleased_est_ha > 0 && coOn(x.ticker) && provOn(x.province)).sort((a, b) => b.unleased_est_ha - a.unleased_est_ha);
    g.append(card({id: 'kcn-lb-unleased', title: 'Đất thương phẩm chưa lấp đầy — theo dự án', sub: 'ha · ước tính = thương phẩm − đã thuê lũy kế, hoặc thương phẩm × (1 − lấp đầy) · không phải đất sạch', srcs: [], kind: 'derived', cadence: 'annual', height: Math.max(260, un.length * 26 + 60),
      legend: Object.entries(TKC).filter(([t]) => un.some(x => x.ticker === t)).map(([t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join('') + '<span><i class="kc-hatch"></i>Ước tính</span>',
      take: un.some(x => x.qa === 'OVERLAPS_SZC') ? 'D2D tại Châu Đức là đất thuê lại trong KCN của SZC: thuộc quỹ đất D2D nhưng không cộng thêm vào cung toàn ngành.' : '',
      table: () => ({head: ['Mã', 'Dự án', 'Tỉnh', 'Thương phẩm (ha)', 'Đã thuê lũy kế (ha)', 'Lấp đầy', 'Chưa lấp đầy ước tính (ha)', 'Cách tính', 'QA'], rows: un.map(x => [x.ticker, x.project, x.province, x.commercial_ha, x.leased_ha, x.occ, x.unleased_est_ha, x.unleased_method === 'commercial_minus_leased' ? 'Thương phẩm − đã thuê' : 'Thương phẩm × (1 − lấp đầy)', x.qa])}),
      draw: h => { draw(h, combo({labels: un.map(x => `${x.ticker} · ${x.project}${x.qa === 'OVERLAPS_SZC' ? ' (thuê lại)' : ''}`), horizontal: true, sets: [{label: 'Chưa lấp đầy ước tính', type: 'bar', color: C.blue, data: un.map(x => x.unleased_est_ha), est: un.map(() => true), meta: un.map(x => ({period: '2025', cls: 'ESTIMATE', extra: [x.unleased_method === 'commercial_minus_leased' ? `= ${nf(x.commercial_ha, 2)} − ${nf(x.leased_ha, 2)} ha` : `= ${nf(x.commercial_ha, 2)} × (1 − ${pf(x.occ, 1, false)})`, x.page || '']}))}], y: {unit: 'ha', fmt: v => nf(v, 1)}, labelsCfg: {show: true, fmt: v => nf(v, 1)}})); recolor(h, un.map(x => hatch(TKC[x.ticker] || C.grey))); }}));
    // Cơ cấu từng dự án: chỉ phần có định nghĩa cùng kỳ, cùng phạm vi.
    const comp = L.filter(x => coOn(x.ticker) && provOn(x.province) && (fin(x.commercial_ha) || (fin(x.gross_ha) && x.stage === 'pipeline'))).map(x => {
      const leased = fin(x.leased_ha) ? x.leased_ha : fin(x.commercial_ha) && fin(x.occ) ? x.commercial_ha * x.occ : null;
      const unl = fin(x.unleased_est_ha) ? x.unleased_est_ha : null;
      const planned = x.stage === 'pipeline' && fin(x.commercial_ha) && leased == null ? x.commercial_ha : null;
      const non = fin(x.gross_ha) && fin(x.commercial_ha) && x.qa !== 'OVERLAPS_SZC' ? x.gross_ha - x.commercial_ha : null;
      return {x, leased, unl, planned, non};
    }).filter(r => [r.leased, r.unl, r.planned, r.non].some(fin));
    const full = L.filter(x => x.stage === 'full' && !fin(x.commercial_ha) && coOn(x.ticker) && provOn(x.province));
    const gap = L.filter(x => coOn(x.ticker) && provOn(x.province) && !comp.some(r => r.x === x) && !full.includes(x));
    const foldG = el('div', 'kc-grid kc-mk1');
    foldG.append(card({id: 'kcn-lb-comp', title: 'Cơ cấu diện tích từng dự án', sub: 'ha · đã cho thuê / thương phẩm chưa lấp đầy / thương phẩm quy hoạch / phi thương phẩm (gross − thương phẩm)', srcs: [], kind: 'derived', cadence: 'annual', height: Math.max(280, comp.length * 24 + 70),
      legend: `<span><i style="background:${C.navy}"></i>Đã cho thuê</span><span><i style="background:${C.teal}"></i>Thương phẩm chưa lấp đầy (ước tính)</span><span><i style="background:#B3BDE8"></i>Thương phẩm quy hoạch (đang đầu tư)</span><span><i style="background:#E3E7F0"></i>Phi thương phẩm</span>`,
      take: `${full.length ? `Đã lấp đầy 100%, chưa có số thương phẩm: ${esc(full.map(x => x.ticker + ' ' + x.project).join(', '))}. ` : ''}${gap.length ? `Không vẽ vì chỉ có gross + lấp đầy (không suy đất trống từ gross): ${esc(gap.map(x => x.ticker + ' ' + x.project).join(', '))}.` : ''}`,
      table: () => ({head: ['Mã', 'Dự án', 'Gross (ha)', 'Thương phẩm (ha)', 'Đã thuê (ha)', 'Chưa lấp đầy ước tính (ha)', 'Thương phẩm quy hoạch (ha)', 'Phi thương phẩm (ha)', 'Trạng thái'], rows: comp.map(r => [r.x.ticker, r.x.project, r.x.gross_ha, r.x.commercial_ha, r.leased == null ? null : Math.round(r.leased * 10) / 10, r.unl, r.planned, r.non == null ? null : Math.round(r.non * 10) / 10, r.x.status])}),
      draw: h => draw(h, combo({labels: comp.map(r => `${r.x.ticker} · ${r.x.project}`), horizontal: true, stacked: true, sets: [
        {label: 'Đã cho thuê', type: 'bar', stack: 's', color: C.navy, data: comp.map(r => r.leased), est: comp.map(r => !fin(r.x.leased_ha)), meta: comp.map(r => ({cls: fin(r.x.leased_ha) ? 'ACTUAL' : 'ESTIMATE', extra: [fin(r.x.leased_ha) ? 'Đã thuê lũy kế theo BCTN' : '= thương phẩm × lấp đầy', r.x.page || '']}))},
        {label: 'Thương phẩm chưa lấp đầy', type: 'bar', stack: 's', color: C.teal, data: comp.map(r => r.unl), est: comp.map(() => true), meta: comp.map(() => ({cls: 'ESTIMATE'}))},
        {label: 'Thương phẩm quy hoạch', type: 'bar', stack: 's', color: '#B3BDE8', data: comp.map(r => r.planned), meta: comp.map(r => ({cls: 'PLAN', extra: [r.x.status || '']}))},
        {label: 'Phi thương phẩm', type: 'bar', stack: 's', color: '#E3E7F0', data: comp.map(r => r.non), meta: comp.map(() => ({cls: 'DERIVED', extra: ['= gross − thương phẩm (đường, cây xanh, hạ tầng…)']}))}], y: {unit: 'ha'}}))}));
    box.append(g);
    const fold = el('details', 'kc-fold'); fold.innerHTML = '<summary>Cơ cấu diện tích từng dự án</summary>'; fold.append(foldG);

    // Mục "Dự án của từng doanh nghiệp đang ở giai đoạn nào?" (kcn-lb-explorer) bỏ 27/11/2026 theo yêu cầu người dùng.

    // C · Diện tích cho thuê đất KCN (29/11/2026): thay thẻ IDC (kcn-lb-idc; số IDC nằm trong chart chung) và bảng độ phủ theo 20_COVERAGE_QA.
    g.classList.add('kc-mk2'); leaseSection(box, g, foldG); box.append(fold);

    box.append(section('D', 'Bàn giao', 'Cơ chế: ký mới → thu tiền theo tiến độ hợp đồng → bàn giao → ghi nhận doanh thu theo chính sách kế toán của từng doanh nghiệp. Các bước xảy ra ở thời điểm khác nhau; số liệu tiền nhận trước, doanh thu chưa thực hiện, dòng tiền ở tab Tài chính ngành.'));
        const vn9 = D.absorption.find(a => a.period === '2026M9' && a.region === 'Vietnam');
    const idc25 = D.dev.filter(d => d.ticker === 'IDC' && d.period === '2025FY' && d.cls === 'ACTUAL');
    const kbcNew = L.filter(x => x.ticker === 'KBC' && /Ký mới 2025/.test(x.def_note || '')).map(x => `${x.project} ${(/Ký mới 2025 = ([\d.]+)/.exec(x.def_note) || [])[1]} ha`);
    const steps = [
      ['Hấp thụ thị trường', vn9 ? `CBRE Tier-1 9T/2026: ${nf(vn9.value)} ha` : '—', 'ok'],
      ['Ký mới của doanh nghiệp', [idc25.length ? `IDC 2025: ${idc25.map(d => d.metric === 'Land_leased_total' ? nf(d.value) + ' ha tổng' : d.metric === 'Land_leased_parent' ? nf(d.value) + ' ha mẹ' : d.metric === 'Land_leased_subsidiaries' ? nf(d.value) + ' ha con' : nf(d.value) + ' m² nhà xưởng/kho').join(', ')}` : '', kbcNew.length ? `KBC 2025: ${kbcNew.join(', ')}` : ''].filter(Boolean).join(' · '), 'ok'],
      ['Bàn giao đất', 'Chưa có số toàn ngành; doanh nghiệp công bố riêng trong BCTN, giải trình KQKD', 'gap'],
      ['Tiền nhận trước', 'Người mua trả tiền trước, doanh thu chưa thực hiện: tab Tài chính ngành', 'ok'],
      ['Ghi nhận doanh thu', 'Một lần khi bàn giao hoặc phân bổ theo thời hạn thuê, theo chính sách từng doanh nghiệp', 'ok']
    ];
    const g4 = el('div', 'kc-grid');
    g4.append(card({id: 'kcn-lb-flow', title: 'Chuỗi chuyển hóa: thị trường → doanh nghiệp', sub: 'dữ liệu đang có ở từng khâu', wide: true, kind: 'static', srcs: ['VIETCAP26', 'IDICO'],
      body: `<div class="kc-flow">${steps.map((s, i) => `${i ? '<span class="kc-arr">→</span>' : ''}<div class="kc-node kc-node-${s[2]}"><b>${esc(s[0])}</b><small>${esc(s[1])}</small></div>`).join('')}</div>`}));
    g4.append(el('div', 'kc-mk-go', `<span>Số liệu chi tiết:</span><button type="button" class="kc-link" data-ov-fin="fin"><b>Tài chính ngành →</b><small>doanh thu, tiền nhận trước, doanh thu chưa thực hiện, dòng tiền</small></button><button type="button" class="kc-link" data-ov-fin="companies"><b>Doanh nghiệp niêm yết →</b><small>định giá, biến cần theo dõi từng mã</small></button>`));
    { const hc = hscCompany(); if (hc) g4.append(hc); }
    box.append(g4);
    // Thẻ nhận định ở Quỹ đất bỏ 27/11/2026 theo yêu cầu người dùng.
  }
  function explorerProjects() {
    const PK = projByKey(); // trạng thái đã xác minh, dùng chung với Nguồn cung, Triển vọng
    const f = st.lb || (st.lb = {q: '', status: 'all', sort: 'gross_ha', dir: -1});
    const L = D.landbank.filter(x => coOn(x.ticker) && provOn(x.province) && (f.status === 'all' || x.stage === f.status) && (!f.q || (x.project + ' ' + x.ticker + ' ' + x.province).toLowerCase().includes(f.q.toLowerCase())))
      .sort((a, b) => { const va = a[f.sort], vb = b[f.sort]; if (va == null && vb == null) return 0; if (va == null) return 1; if (vb == null) return -1; return (typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb), 'vi')) * f.dir; });
    const QA = {OVERLAPS_SZC: 'Chồng lấn SZC', PHASE_ONLY: 'Một giai đoạn', GROUPED_IP: 'Gộp 2 KCN', PIPELINE: 'Đang đầu tư', DEFINITION_CHECK: 'Cần kiểm định nghĩa', '2025_LEASE_FACT': 'Có số ký mới 2025'};
    const cols = [['ticker', 'Mã'], ['project', 'Dự án'], ['province', 'Tỉnh'], ['gross_ha', 'Gross (ha)'], ['commercial_ha', 'Thương phẩm (ha)'], ['leased_ha', 'Đã thuê lũy kế (ha)'], ['occ', 'Lấp đầy'], ['unleased_est_ha', 'Chưa lấp đầy ƯT (ha)'], ['ready_ha', 'Sẵn sàng (ha)'], ['ownership', 'Quyền lợi kinh tế'], ['status', 'Tình trạng'], ['url', 'Nguồn']];
    const body = `<div class="kc-ctl"><input type="search" placeholder="Tìm dự án, mã, tỉnh…" value="${esc(f.q)}" data-kc-lbq aria-label="Tìm dự án"><select data-kc-lbs aria-label="Tình trạng">${[['all', 'Mọi tình trạng'], ['operating', 'Đang khai thác'], ['full', 'Đã lấp đầy'], ['pipeline', 'Đang đầu tư / pháp lý']].map(([k, t]) => `<option value="${k}" ${f.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select><span class="kc-na">${L.length} dòng</span></div>` +
      `<div class="tablewrap kc-scroll" data-no-fold><table class="kc-t kc-sort kc-wide-t" data-no-fold><thead><tr>${cols.map(([k, t]) => `<th><button type="button" data-kc-sortby="${k}">${t}${f.sort === k ? (f.dir < 0 ? ' ▾' : ' ▴') : ''}</button></th>`).join('')}</tr></thead><tbody>` +
      L.map(x => `<tr><td><b>${esc(x.ticker)}</b></td><td>${esc(x.project)}${x.qa && QA[x.qa] ? ` <span class="kc-chip kc-${x.qa === 'OVERLAPS_SZC' || x.qa === 'GROUPED_IP' || x.qa === 'DEFINITION_CHECK' ? 'est' : 'nt'}" title="${esc(x.def_note || '')}">${QA[x.qa]}</span>` : ''}</td><td>${esc(x.province)}</td><td class="kc-num">${nf(x.gross_ha, 2)}</td><td class="kc-num">${nf(x.commercial_ha, 2)}</td><td class="kc-num">${nf(x.leased_ha, 2)}</td><td class="kc-num">${x.occ == null ? '—' : pf(x.occ, 1, false)}</td><td class="kc-num">${nf(x.unleased_est_ha, 1)}</td><td class="kc-na" title="Tài liệu xác nhận: BCTN/ĐHCĐ ghi diện tích đất sạch kèm ngày đo">${x.ready_ha == null ? 'Chưa công bố' : nf(x.ready_ha, 1)}</td><td class="kc-na">${esc(x.ownership || 'Chưa ghi')}</td><td>${x.stage === 'pipeline' && PK.get(projKey(x.project)) ? statusCell(PK.get(projKey(x.project))) : esc(x.status || '')}${x.stage === 'pipeline' ? `<br><button type="button" class="kc-link" data-kcn-go="supply" data-kcn-target="kc-p-${esc(projKey(x.project).replace(/\s+/g, '-'))}">Xem ở Nguồn cung →</button>` : ''}</td><td>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener" title="${esc(x.page || '')}">BCTN ↗</a>` : ''}</td></tr>`).join('') + '</tbody></table></div>';
    return card({id: 'kcn-lb-explorer', title: 'Danh mục dự án KCN — BCTN 2025', sub: 'ha · gross, thương phẩm, đã thuê là ba định nghĩa khác nhau', wide: true, kind: 'document', cadence: 'annual', srcs: [], qa: ['FULL_LANDBANK_VS_READY'], body,
      table: () => ({head: cols.map(c => c[1]).concat(['Quan hệ sở hữu', 'Ghi chú định nghĩa', 'Vị trí trong nguồn', 'QA']), rows: L.map(x => cols.map(([k]) => x[k]).concat([x.ownership, x.def_note, x.page, x.qa]))})});
  }

  /* ===================== 6. Dữ liệu & phương pháp ===================== */
  const SETS = () => ({
    facts: ['10 · Bảng fact dài (chuẩn hóa)', D.facts, ['period', 'region', 'geo', 'segment', 'metric', 'value', 'unit', 'coverage', 'quality', 'src', 'table', 'note']],
    market: ['01 · Thị trường theo quý', D.market, ['period', 'region', 'cohort', 'stock_ha', 'occ', 'abs_ha', 'ask_usd', 'ask_vnd', 'occupied_proxy', 'vacant_proxy', 'precision', 'src', 'note']],
    province: ['02 · Theo tỉnh', D.province, ['period', 'region', 'province_vi', 'geo', 'occ', 'ask_usd', 'ask_vnd', 'rent_yoy', 'abs_ref_ha', 'stock_ref_ha', 'src', 'note']],
    absorption: ['03 · Hấp thụ theo nguồn', D.absorption, ['period', 'region', 'reporter', 'coverage', 'ptype', 'value', 'obs', 'precision', 'src', 'note']],
    cbre: ['03B · CBRE 2026', D.cbre, ['period', 'region', 'value', 'status', 'coverage', 'src', 'note']],
    fdi: ['04 · FDI CBCT 2016–2025', D.fdi, ['year', 'new_n', 'new_usd', 'adj_n', 'adj_usd', 'ma_n', 'ma_usd', 'src', 'note']],
    fdi_snap: ['05 · FDI theo kỳ', D.fdi_snap, ['period', 'geo', 'sector', 'ctype', 'value', 'unit', 'agg', 'src', 'note']],
    rbf: ['06 · Nhà xưởng, nhà kho', D.rbf, ['period', 'region', 'segment', 'stock_sqm', 'occ', 'abs_sqm', 'ask_usd', 'ask_vnd', 'precision', 'cohort', 'src', 'note']],
    dev: ['07 · Chỉ tiêu doanh nghiệp', D.dev, ['ticker', 'period', 'cls', 'metric', 'value', 'unit', 'def', 'precision', 'src']],
    pipeline: ['08 · Dự án mới & pipeline', D.pipeline, ['period', 'region', 'province_vi', 'project', 'area_ha', 'stage', 'developer', 'caution', 'src']],
    pipe_area: ['09 · Cung dự kiến theo tỉnh', D.pipe_area, ['period', 'region', 'province_vi', 'share', 'regional_ha', 'implied_ha', 'cls', 'src', 'note']],
    landbank: ['17 · Quỹ đất cấp dự án', D.landbank, ['ticker', 'project', 'province', 'gross_ha', 'commercial_ha', 'leased_ha', 'occ', 'unleased_est_ha', 'unleased_method', 'ready_ha', 'status', 'qa', 'page', 'url']],
    company: ['18 · Quỹ đất cấp doanh nghiệp', D.company, ['ticker', 'period', 'value_ha', 'precision', 'kind', 'n_parks', 'scope', 'compare_note', 'url']],
    lease: ['19 · Ký mới 2023–2025', D.lease, ['ticker', 'year', 'value_ha', 'type', 'complete', 'def', 'qa', 'url']],
    coverage: ['20 · Độ phủ dữ liệu (workbook 12/11/2026)', D.coverage, ['ticker', 'source', 'n_parks', 'lease3y', 'reason', 'risk', 'upgrade']],
    lease_history: ['20B · Diện tích cho thuê đất KCN 2023–2025', ((D.lease_history || {}).series || []).flatMap(s => s.points.map(p => ({ticker: s.ticker, project: p.project || s.project, year: p.year, ky: p.period === 'FY' ? 'Cả năm' : K.periodLabel(p), value_ha: p.value, approx: p.approx ? '~' : '', metric: s.label, scope: s.scope, status: ((D.lease_history.status || {})[p.status]) || p.status, doc: ((D.lease_history.docs || {})[p.doc] || {}).name || '', url: ((D.lease_history.docs || {})[p.doc] || {}).url || '', page: p.page || '', note: p.note || ''}))), ['ticker', 'project', 'year', 'ky', 'value_ha', 'approx', 'metric', 'scope', 'status', 'doc', 'url', 'page', 'note']]
  });
  function classOf(r) { const s = [r.quality, r.obs, r.status, r.cls, r.precision, r.type].filter(Boolean).join(' ').toUpperCase(); return /FORECAST|PLAN/.test(s) ? 'forecast' : /DERIVED|ESTIMATE|PROXY|LOWER_BOUND/.test(s) ? 'derived' : 'actual'; }
  function renderData(box) {
    const ex = st.ex, sets = SETS(), [title, rowsAll, cols] = sets[ex.set] || sets.facts;
    const qaSrc = st.qaFilter ? st.qaFilter.split(',') : null;
    const qaIds = qaSrc ? new Set(D.qa.filter(q => qaSrc.includes(q.issue)).flatMap(q => (q.src || '').split(';').map(s => s.trim()))) : null;
    const rows = rowsAll.filter(r => {
      const per = r.period || null; // chuỗi năm (FDI 2016–2025, ký mới) không lọc theo khoảng quý
      if (per && !inRange(per)) return false;
      if (r.region && !regOn(r.region) && r.region !== 'Region') return false;
      if (st.src !== 'all' && (r.reporter || r.src) && !((st.src === 'cw' && /^CW|Cushman/.test(r.reporter || r.src)) || (st.src === 'cbre' && /CBRE|SSI|VIETCAP/.test((r.reporter || '') + (r.src || ''))))) return false;
      if (st.co !== 'all' && r.ticker && r.ticker !== st.co) return false;
      if (st.prov !== 'all' && (r.province_vi || r.province) && PROV_NORM(r.province_vi || r.province) !== st.prov) return false;
      if (ex.src !== 'all' && r.src !== ex.src) return false;
      if (ex.reg !== 'all' && r.region !== ex.reg) return false;
      if (ex.cls !== 'all' && classOf(r) !== ex.cls) return false;
      if (qaIds && r.src && !qaIds.has(r.src)) return false;
      if (ex.q && !JSON.stringify(r).toLowerCase().includes(ex.q.toLowerCase())) return false;
      return true;
    });
    const srcs = [...new Set(rowsAll.map(r => r.src).filter(Boolean))].sort();
    const show = rows.slice(0, 300);
    const cell = (k, v, r) => k === 'url' && v ? `<a href="${esc(v)}" target="_blank" rel="noopener">↗</a>` : k === 'src' && v ? srcA(v) : v == null ? '<span class="kc-na">—</span>' : typeof v === 'number' ? nf(v, Math.abs(v) < 2 && v % 1 ? 4 : v % 1 ? 2 : 0) : esc(v);
    const exBody = `<div class="kc-ctl"><select data-kc-ex="set" aria-label="Bảng dữ liệu">${Object.entries(sets).map(([k, v]) => `<option value="${k}" ${ex.set === k ? 'selected' : ''}>${esc(v[0])} (${v[1].length})</option>`).join('')}</select>` +
      `<select data-kc-ex="src" aria-label="Nguồn"><option value="all">Mọi nguồn</option>${srcs.map(s => `<option ${ex.src === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>` +
      `<select data-kc-ex="reg" aria-label="Vùng">${[['all', 'Mọi vùng'], ['North', 'Bắc'], ['South', 'Nam'], ['Vietnam', 'Cả nước']].map(([k, t]) => `<option value="${k}" ${ex.reg === k ? 'selected' : ''}>${t}</option>`).join('')}</select>` +
      `<select data-kc-ex="cls" aria-label="Loại số">${[['all', 'Mọi loại số'], ['actual', 'Thực tế'], ['derived', 'Phái sinh / ước tính / proxy'], ['forecast', 'Dự phóng / kế hoạch']].map(([k, t]) => `<option value="${k}" ${ex.cls === k ? 'selected' : ''}>${t}</option>`).join('')}</select>` +
      `<input type="search" data-kc-ex="q" value="${esc(ex.q)}" placeholder="Tìm chỉ tiêu, ghi chú…" aria-label="Tìm"><button type="button" class="kc-tool" data-kc-excsv>Xuất CSV (${rows.length} dòng)</button>${qaSrc ? `<button type="button" class="kc-tool" data-kc-qaclear>Bỏ lọc cảnh báo: ${esc(qaSrc.join(', '))}</button>` : ''}</div>` +
      `<div class="tablewrap kc-scroll" data-no-fold><table class="kc-t kc-ex" data-no-fold><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${show.map(r => `<tr class="kc-cls-${classOf(r)}">${cols.map(c => `<td>${cell(c, r[c], r)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}">Không có dòng nào.</td></tr>`}</tbody></table></div>${rows.length > show.length ? `<p class="kc-na">Hiện 300/${rows.length} dòng; CSV xuất đủ.</p>` : ''}`;
    const exCard = card({id: 'kcn-da-explorer', title: 'Data Explorer', sub: `${esc(title)} · ${rows.length} dòng sau bộ lọc · màu dòng: trắng thực tế, vàng nhạt phái sinh/ước tính, tím nhạt dự phóng/kế hoạch`, wide: true, kind: 'static', srcs: [], body: exBody});
    exCard._csv = () => ({head: cols, rows: rows.map(r => cols.map(c => r[c]))});
    box.append(el('div', '', kpis([
      {label: 'Workbook', value: '23 sheet', sub: `dữ liệu đến ${esc((D.as_of || '').split('-').reverse().join('/'))} · build ${esc((D.built || '').split('-').reverse().join('/'))}`},
      {label: 'Kiểm tra khi build', value: `${D.checks.filter(c => c.ok).length}/${D.checks.length} đạt`, dcls: D.checks.every(c => c.ok) ? 'up' : 'dn'},
      {label: 'Fact dài trùng bảng chuyên đề', value: `${D.facts.length - D.dup.unmatched}/${D.facts.length}`, sub: 'chỉ dùng tra cứu, không cộng thêm'},
      {label: 'Nguồn', value: `${Object.keys(D.sources).length} nguồn`, sub: `${Object.values(D.sources).filter(s => s.cls === 'PRIMARY').length} sơ cấp`}
    ])));
    box.append(section('A', 'Tra cứu dữ liệu gốc', 'Mọi số trên các tab đều lấy từ các bảng này. Bộ lọc chung (vùng, nguồn, kỳ, tỉnh, doanh nghiệp) cũng áp vào đây.'));
    box.append(exCard);
    box.append(section('B', 'Theo dõi chất lượng dữ liệu', 'Cảnh báo từ 13_DATA_QA và độ phủ diện tích cho thuê 2023–2025; mỗi cảnh báo kèm quy tắc dashboard đang áp dụng.'));
    const sev = {HIGH: 'dn', MEDIUM: 'warn', LOW: 'nt'};
    box.append(card({id: 'kcn-da-qa', title: 'Cảnh báo dữ liệu đang áp dụng', sub: `${D.qa.length} cảnh báo · bấm "Xem dữ liệu" để lọc bảng theo nguồn liên quan`, wide: true, kind: 'static', srcs: [],
      body: `<div class="kc-qa">${D.qa.map(q => `<div class="kc-qai"><span class="kc-chip kc-${q.status === 'resolved' ? 'ok' : q.status === 'mitigated' ? 'der' : sev[q.severity] || 'nt'}">${q.status === 'resolved' ? 'ĐÃ XỬ LÝ' : q.status === 'mitigated' ? 'ĐÃ GIẢM NHẸ' : {HIGH: 'CAO', MEDIUM: 'TRUNG BÌNH', LOW: 'THẤP'}[q.severity] || esc(q.severity)}</span><b>${esc(ISSUE_TITLE[q.issue] || q.issue)}</b><span class="kc-na">${esc(q.period)} · ${esc(q.scope)}</span><p>${esc(q.status === 'resolved' ? q.resolution : issueText(q.issue) || q.evidence)}</p><details><summary>Chi tiết</summary><p><b>Bằng chứng:</b> ${esc(q.evidence)}</p><p><b>Quy tắc:</b> ${esc(q.rule)}</p><p>Nguồn: ${(q.src || '').split(';').map(s => srcA(s.trim())).join(', ')}</p></details><button type="button" class="kc-link" data-kc-qa="${esc(q.issue)}">Xem dữ liệu →</button></div>`).join('')}` +
        K.leaseFilter(D).filter(s => !s.parent).map(s => ({s, cv: K.leaseCoverage(D, s)})).filter(x => x.cv.primary.length < x.cv.n).map(({s, cv}) => `<div class="kc-qai"><span class="kc-chip kc-warn">ĐỘ PHỦ</span><b>${esc(s.ticker)} · ${esc(s.project)}</b><span class="kc-na">${esc(s.label)}</span><p>Nguồn sơ cấp ${cv.primary.length}/${cv.n} năm${cv.ref.length ? `; tham khảo ${cv.ref.join(', ')}` : ''}${cv.missing.length ? `; thiếu ${cv.missing.join(', ')}` : ''}${cv.partial.length ? `; kỳ lẻ ${cv.partial.map(x => x.label).join(', ')}` : ''}.</p>${s.gap_note || s.flag ? `<p>${esc(s.gap_note || s.flag)}</p>` : ''}</div>`).join('') + '</div>'}));
    box.append(card({id: 'kcn-da-checks', title: 'Kiểm tra tự động khi build và số trùng nguồn', sub: 'scripts/build_kcn_workbook.py · dừng không ghi file nếu một kiểm tra hỏng', wide: true, kind: 'static', srcs: [],
      body: `<ul class="kc-checks">${D.checks.map(c => `<li class="${c.ok ? 'ok' : 'bad'}">${c.ok ? '✓' : '✗'} <b>${esc(c.name)}</b> <span class="kc-na">${esc(c.detail)}</span></li>`).join('')}</ul>` +
        `<div class="tablewrap" data-no-fold><table class="kc-t" data-no-fold><thead><tr><th>Kỳ</th><th>Phạm vi</th><th>Bảng A</th><th>Bảng B</th><th>Quy tắc chọn</th></tr></thead><tbody>${D.conflicts.map(c => `<tr><td>${esc(PL(c.period))}</td><td>${esc(REG[c.region] || c.region)}</td><td>${esc(c.a.table)}: ${nf(c.a.value)} (${esc(c.a.obs)})</td><td>${esc(c.b.table)}: ${nf(c.b.value)} (${esc(c.b.obs)})</td><td>${esc(c.rule)}</td></tr>`).join('')}</tbody></table></div>`}));
    const SUP = (D.supplement || {}).rows || [];
    if (SUP.length) box.append(card({id: 'kcn-da-web', title: 'Số bổ sung từ nguồn web', sub: `${SUP.length} số tìm thêm ngày ${esc(((D.supplement || {}).checked || '').split('-').reverse().join('/'))} để lấp khoảng trống của workbook · mỗi số kèm đoạn trích nguyên văn (data/kcn/evidence.json)`, wide: true, kind: 'document', srcs: [...new Set(SUP.map(r => r.src))],
      body: `<div class="tablewrap kc-scroll" data-no-fold><table class="kc-t" data-no-fold><thead><tr><th>Bảng</th><th>Kỳ</th><th>Phạm vi</th><th>Số</th><th>Cách ghép</th><th>Trích dẫn</th><th>Nguồn</th></tr></thead><tbody>${SUP.map(r => `<tr><td>${esc(r.table)}</td><td>${esc(PL(r.key.period))}</td><td>${esc(REG[r.key.region] || r.key.region || r.key.province || '')}</td><td class="kc-num">${esc(Object.entries(r.set).filter(([k]) => /value|abs|occ|ask|stock|yoy/.test(k)).map(([, v]) => typeof v === 'number' ? nf(v, v % 1 ? 1 : 0) : v).join(' · '))}</td><td>${{add: 'Thêm quý mới', fill: 'Điền ô trống', replace: 'Thay số ước tính'}[r.mode] || r.mode}</td><td class="kc-na">“${esc(r.quote)}”</td><td>${srcA(r.src)}</td></tr>`).join('')}</tbody></table></div>`}));
    box.append(section('C', 'Quy tắc nhận định và ngưỡng', 'Mỗi nhận định trên dashboard sinh từ một quy tắc dưới đây; không đủ dữ liệu thì không xuất.'));
    const R = K.rules(D, thNow()), T = K.TH;
    const rulesT = [['R1', 'Phục hồi nhu cầu', `Hấp thụ so cùng kỳ ≥ ${pf(T.r1_yoy, 0)} (cùng nguồn, cùng phạm vi) hoặc rolling 4Q tăng 2 kỳ liền; YoY do nguồn công bố được dùng và ghi rõ`],
      ['R2', 'Lấp đầy giảm do cung tăng', `Cùng phạm vi, so cùng kỳ: nguồn cung ≥ ${pf(T.r2_stock, 0)}, lấp đầy ≤ ${ppf(T.r2_occ)}, có quan sát hấp thụ dương (CBRE chỉ xét hướng)`],
      ['R3', 'Áp lực giá', `Lấp đầy < ${pf(T.r3_occ, 0, false)} và giá chào thuê ≤ ${pf(T.r3_rent, 0)} so cùng kỳ, cùng bản khảo sát`],
      ['R4', 'Có thể có sức mạnh giá', `Lấp đầy ≥ ${pf(T.r4_occ, 0, false)} và giá chào thuê ≥ ${pf(T.r4_rent, 0)} so cùng kỳ`],
      ['R5', 'Rủi ro nguồn cung tương lai', `Cung dự kiến 3 năm ≥ ${pf(T.r5_ratio, 0, false)} nguồn cung hiện hữu (cùng C&W); hoặc tỉnh nhận ≥ ${pf(T.r5_share, 0, false)} cung mới của vùng và lấp đầy < ${pf(T.r3_occ, 0, false)}`],
      ['R6', 'Động lực ký mới doanh nghiệp', `Đủ 3 năm số thực hiện liên tục; đổi ≥ ${pf(T.r6_move, 0, false)}/năm cùng chiều 2 năm liền`],
      ['R7', 'Thiếu dữ liệu', 'Không xuất nhận định; liệt kê phép tính bị chặn và lý do']];
    box.append(card({id: 'kcn-da-rules', title: 'Bộ quy tắc (assets/kcn-insights.js)', sub: `${R.fired.length} nhận định đang kích hoạt · ${R.insufficient.length} phép tính bị chặn`, wide: true, kind: 'static', srcs: [],
      body: `<div class="tablewrap" data-no-fold><table class="kc-t" data-no-fold><thead><tr><th>Quy tắc</th><th>Tên</th><th>Điều kiện</th><th>Đang kích hoạt</th></tr></thead><tbody>${rulesT.map(([id, n, c]) => `<tr><td><b>${id}</b></td><td>${esc(n)}</td><td>${esc(c)}</td><td>${esc(R.fired.filter(f => f.id === id).map(f => f.scope).join(', ') || (id === 'R7' ? R.insufficient.length + ' mục' : '—'))}</td></tr>`).join('')}</tbody></table></div>` +
        `<details class="kc-fold" open><summary>Phép tính bị chặn vì thiếu dữ liệu (R7)</summary><ul>${R.insufficient.map(x => `<li><b>${esc(x.id)}</b> ${esc(x.text)}</li>`).join('')}</ul></details>`}));
    box.append(section('D', 'Định nghĩa, nguồn và cách cập nhật', ''));
    const g = el('div', 'kc-grid');
    g.append(card({id: 'kcn-da-dict', title: 'Từ điển chỉ tiêu', sub: '15_DATA_DICTIONARY', kind: 'static', srcs: [],
      body: `<div class="tablewrap" data-no-fold><table class="kc-t" data-no-fold><thead><tr><th>Trường</th><th>Ý nghĩa</th><th>Đơn vị</th><th>Lưu ý</th></tr></thead><tbody>${D.dictionary.map(d => `<tr><td><code>${esc(d.field)}</code></td><td>${esc(d.vi)}<br><span class="kc-na">${esc(d.def)}</span></td><td>${esc(d.unit)}</td><td>${esc(d.caution)}</td></tr>`).join('')}</tbody></table></div>`}));
    g.append(card({id: 'kcn-da-sources', title: 'Danh mục nguồn', sub: `11_SOURCES · ${Object.keys(D.sources).length} nguồn`, kind: 'static', srcs: [],
      body: `<div class="tablewrap kc-scroll" data-no-fold><table class="kc-t" data-no-fold><thead><tr><th>Source_ID</th><th>Nội dung</th><th>Loại</th><th>Kiểm</th></tr></thead><tbody>${Object.entries(D.sources).map(([id, s]) => `<tr><td>${srcA(id)}</td><td>${esc(s.what)}</td><td>${esc(s.cls)}${s.use === 'REFERENCE_ONLY' ? ' · tham khảo' : ''}</td><td>${esc((s.checked || '').split('-').reverse().join('/'))}</td></tr>`).join('')}</tbody></table></div>`}));
    box.append(g);
    box.append(card({id: 'kcn-da-update', title: 'Cập nhật khi có workbook mới', sub: '', wide: true, kind: 'static', srcs: [],
      body: `<ol class="kc-steps"><li>Chép workbook mới đè lên <code>${esc(D.workbook.file)}</code> (giữ tên sheet và tên cột).</li><li>Chạy <code>python scripts/build_kcn_workbook.py</code>: script đọc 23 sheet, kiểm ${D.checks.length} điều kiện (dòng dự án, mã doanh nghiệp, chuỗi IDC 3 năm, cận dưới VGC, cờ ước tính CBRE, proxy = cung × lấp đầy, fact dài trùng bảng chuyên đề…) rồi ghi <code>data/kcn-market.json</code> và <code>.js</code>. Một kiểm tra hỏng thì dừng, không ghi.</li><li>Chạy <code>node tests/kcn-insights.test.cjs</code> và <code>python -m pytest tests/test_kcn_workbook.py</code>.</li><li>Nhận định, KPI, cảnh báo tự tính lại từ số mới; quý mới đủ 4 quý liên tiếp cùng phạm vi thì rolling 4Q và số năm đủ cung tự hiện.</li><li>Chạy <code>scripts/prepare_release.py</code> để đổi <code>?v=</code>, mở PR.</li></ol><p class="kc-na">SHA-256 workbook đang dùng: <code>${esc(D.workbook.sha256.slice(0, 16))}…</code></p>`}));
  }

  /* ---------- Khung workspace ---------- */
  let root, nav, bar, panels = {}, moved = {}, rendered = {}; const ext = {};
  function filterBar() {
    const ap = APPLY[st.tab] || [];
    const dis = k => (ap.includes(k) ? '' : 'disabled title="Không áp dụng ở tab này"');
    const opt = (k, arr) => arr.map(([v, t]) => `<option value="${esc(v)}" ${st[k] === v ? 'selected' : ''}>${esc(t)}</option>`).join('');
    bar.innerHTML = `<label>Vùng <select data-kc-f="r" ${dis('r')}>${opt('r', [['both', 'Bắc + Nam'], ['North', 'Bắc'], ['South', 'Nam']])}</select></label>` +
      `<label>Nguồn <select data-kc-f="src" ${dis('src')}>${opt('src', [['all', 'CBRE Tier 1'], ['cw', 'C&W']])}</select></label>` +
      `<label>Từ <select data-kc-f="from" ${dis('from')}>${opt('from', QUARTERS.map(q => [q, QL(q)]))}</select></label><label>đến <select data-kc-f="to" ${dis('to')}>${opt('to', QUARTERS.map(q => [q, QL(q)]))}</select></label>` +
      `<label>Phân khúc <select data-kc-f="seg" ${dis('seg')}>${opt('seg', [['land', 'Đất KCN'], ['RBF', 'Nhà xưởng xây sẵn'], ['RBW', 'Nhà kho xây sẵn']])}</select></label>` +
      `<label>Tỉnh <select data-kc-f="prov" ${dis('prov')}>${opt('prov', [['all', 'Tất cả']].concat(PROVS.map(p => [p, p])))}</select></label>` +
      `<label>Doanh nghiệp <select data-kc-f="co" ${dis('co')}>${opt('co', [['all', 'Tất cả']].concat(COS.map(c => [c, c])))}</select></label>` +
      (st.tab === 'supply' ? `<label>Trạng thái dự án <select data-kc-f="stage">${opt('stage', [['all', 'Tất cả']].concat(Object.entries(PSTAGE).map(([k, v]) => [k, v[0]])))}</select></label>` : '') +
      `<button type="button" class="kc-reset" data-kc-reset>Đặt lại</button>`;
  }
  /* Câu hỏi của từng mục (khung Điện: số mục + câu hỏi); chữ mô tả cũ của workspace giữ làm dòng phụ. */
  const QMAP = {
    demand: {'1': 'Cầu thuê đất thực tế đang tăng hay chậm lại?', '2': 'FDI chế biến chế tạo có xác nhận xu hướng cầu không?', '3': 'FDI đã chuyển thành nhu cầu đất và sản xuất chưa?'},
    supply: {A: 'Cung hiện hữu và lấp đầy đang thay đổi thế nào?', B: 'Dự án KCN trên đất cao su đang ở mốc pháp lý nào?'},
    rent: {A: 'Giá chào thuê theo vùng đang lên hay đi ngang, và có được lấp đầy, hấp thụ đỡ không?', B: 'Tỉnh nào lấp đầy cao, tỉnh nào còn nhiều đất trống?', C: 'Tỉnh nào có sức mạnh tăng giá, tỉnh nào có nguy cơ dư cung?', D: 'Hai địa phương khác nhau ở đâu?', E: 'Hàm ý theo địa phương là gì?'},
    landbank: {A: 'Đất thương phẩm chưa lấp đầy và diện tích cho thuê theo năm', B: 'Dự án của từng doanh nghiệp đang ở giai đoạn nào?', C: 'Doanh nghiệp đã cho thuê được bao nhiêu ha mỗi năm, đo theo chỉ tiêu nào?', D: 'Ký mới đi đến bàn giao, doanh thu và tiền thế nào?'},
    overview: {A: 'Ngành đang ở đâu trong chu kỳ: hấp thụ, nguồn cung, lấp đầy?', B: 'Dữ liệu hiện tại gợi ý điều gì cho nhà đầu tư?'},
    market: {M: 'Cầu thuê, cung chào thuê và giá chào đang ở đâu, theo từng vùng?'},
    data: {A: 'Số trên trang lấy từ bảng nào?', B: 'Dữ liệu đang có cảnh báo gì?', C: 'Nhận định sinh từ quy tắc nào, ngưỡng bao nhiêu?', D: 'Định nghĩa, nguồn và cách cập nhật'}
  };
  const TITLE = {policy: 'Chính sách ngành KCN', market: 'Toàn thị trường', demand: 'Nhu cầu thuê đất & FDI', supply: 'Nguồn cung & lấp đầy', rent: 'Giá thuê & địa phương', landbank: 'Quỹ đất & doanh nghiệp', finance: 'Tài chính ngành'};
  const SHORT = {policy: 'Chính sách', market: 'Toàn thị trường', demand: 'Nhu cầu', supply: 'Nguồn cung', rent: 'Giá thuê', landbank: 'Quỹ đất', finance: 'Tài chính ngành'};
  const MOVE_Q = {demand: 'Các chỉ báo hằng tháng (FDI đăng ký, vốn thực hiện, IIP) đang nói gì?', supply: 'Đất cao su chuyển đổi đang ở mốc pháp lý nào?', rent: 'Giá chào thuê ở từng dự án mở bán 2026 ra sao?', landbank: 'Doanh nghiệp dự kiến ký mới bao nhiêu (dự phóng, không phải số thực hiện)?'};
  const GOAL = {policy: 'Quy định tác động vào khâu nào của dự án KCN, áp dụng cho chủ đầu tư hạ tầng hay khách thuê thứ cấp, đang áp dụng hay sắp có hiệu lực.', market: 'Cầu thuê, nguồn cung, lấp đầy và giá chào theo vùng; chọn vùng và kỳ để xem.', demand: 'Cầu thuê đất thực tế và các chỉ báo sớm: FDI chế biến chế tạo, vốn thực hiện, IIP.',
    supply: 'Nguồn cung hiện hữu, lấp đầy và cung mới sắp vào thị trường.', rent: 'Giá chào thuê theo vùng, theo tỉnh và theo dự án mở bán.', landbank: 'Quỹ đất có thể giao → ký mới → bàn giao, doanh thu và tiền của doanh nghiệp niêm yết.'};
  // Ngày dữ liệu mới nhất của sub-tab: kỳ quan sát mới nhất của các chuỗi dùng trong sub-tab (không lấy ngày dựng trang).
  function asofKcn(k) {
    if (!D) return '';
    const lastQ = arr => arr.filter(p => /^\d{4}Q[1-4]$/.test(p)).sort((a, b) => K.qk(a) - K.qk(b)).pop();
    const mk = f => lastQ(D.market.filter(f).map(m => m.period)), cb = lastQ(SERIES.filter(s => s.reporter === 'CBRE').flatMap(s => s.points.filter(p => fin(p.value)).map(p => p.period)));
    const mon = p => { const m = /^(\d{4})M(\d+)$/.exec(p || ''); return m ? +m[1] * 100 + +m[2] : 0; };
    const fdi = D.fdi_snap.filter(f => f.sector === 'FDI_MFG').map(f => f.period).sort((a, b) => mon(a) - mon(b)).pop();
    const ly = Math.max(...D.lease.map(l => l.year).filter(fin), 0);
    const L = {market: [['C&W', mk(m => fin(m.occ) || fin(m.stock_ha))], ['CBRE', cb]], demand: [['hấp thụ CBRE', cb], ['FDI chế biến chế tạo', fdi]],
      supply: [['C&W', mk(m => fin(m.stock_ha))]], rent: [['giá chào C&W', mk(m => fin(m.ask_usd) || fin(m.ask_vnd))]], landbank: [['BCTN', ly ? String(ly) : null]]}[k] || [];
    const t = L.filter(x => x[1]).map(([l, p]) => `${l} ${/Q/.test(p) ? QL(p) : PL(p)}`).join(' · ');
    return t ? 'Dữ liệu mới nhất: ' + t : '';
  }
  const BAR_TABS = ['market', 'demand', 'supply', 'rent', 'landbank', 'policy'];  // 02/12/2026: thêm 06 Chính sách (app/kcn-policy.js) // 26/11/2026: thêm Toàn thị trường làm tab con mặc định; Tài chính ngành ở tab lớn #mt14
  // Mỗi đoạn có tiêu đề (kc-sec-h) thành một mục câu hỏi pp-panel; phần trước đoạn đầu (ô số) giữ nguyên.
  function toPanels(box, key, prefix, start = 0) {
    let cur = null, k = start;
    [...box.children].forEach(n => {
      if (n.classList.contains('kc-sec-h')) {
        k += 1;
        const code = ((n.querySelector('.kc-num') || {}).textContent || '').trim(), title = (n.querySelector('h3') || {}).textContent || '', sub = (n.querySelector('p') || {}).innerHTML || '';
        const q = (QMAP[key] || {})[code] || title;
        cur = el('section', 'pp-panel pp-q kc-q'); cur.id = 'kc-' + key + '-' + k;
        cur.innerHTML = `<header class="pp-ph"><span class="pp-num">${prefix}.${k}</span><div><h3>${esc(q)}</h3>${sub ? `<p class="kc-q-sub">${sub}</p>` : ''}</div></header>`;
        n.replaceWith(cur); return;
      }
      if (cur) cur.append(n);
    });
    return k - start;
  }
  /* 28/11/2026 (khung chuẩn Điện §42): mỗi câu hỏi = chart trả lời chính (.pp-main) → chart phụ (.pp-sup1) → xem thêm (.pp-more).
     Thẻ trong lưới kc-grid được xếp lại theo thứ tự: thẻ đầu là chart chính, thẻ thứ hai là chart phụ, còn lại vào "xem thêm".
     Ba khối của Toàn thị trường (kc-mk3) cũng tách: cầu thuê là chart chính, cung là chart phụ, giá chào thuê ở "xem thêm". */
  function mainify(s) {
    const head = s.querySelector(':scope>.pp-ph'), items = [];
    // 01/12/2026: lưới kc-mk2 (hai chart một hàng theo spec Bức tranh v2) giữ nguyên, không tách.
    [...s.children].filter(n => n !== head).forEach(n => { if (n.matches('.kc-grid, .grid.two') && !n.matches('.kc-mk1, .kc-mk2')) items.push(...n.children); else items.push(n); n.remove(); });
    let k = 0, more = null;
    items.forEach(n => {
      if (!n.classList.contains('card')) { s.append(n); return; }
      if (k === 0) { const w = el('div', 'pp-main'); w.append(n); s.append(w); }
      else if (k === 1) { const w = el('div', 'pp-sup1'); w.append(n); s.append(w); }
      else { if (!more) { more = el('div', 'pp-sup1 pp-more'); s.append(more); } more.append(n); }
      k++;
    });
    if (more && more.children.length > 1) more.className = 'grid two g2 pp-sup pp-more';
  }
  // Thanh luồng từng sub-tab (như Điện): khâu → câu hỏi (số thứ tự trong sub-tab; 'm' = câu hỏi chứa thẻ cũ dời vào, đặt sau phần động).
  const FLOWK = {
    demand: [['abs', 'Cầu thực tế', 'Hấp thụ đất', [1]], ['fdi', 'Chỉ báo sớm', 'FDI chế biến chế tạo', [2]], ['mon', 'Hằng tháng', 'FDI, vốn thực hiện, IIP', ['m']]],
    supply: [['now', 'Hiện hữu', 'Nguồn cung và lấp đầy', [1]], ['rub', 'Pháp lý', 'Đất cao su chuyển sang KCN', [2]]],
    rent: [['reg', 'Theo vùng', 'Xu hướng giá chào thuê', [1]], ['proj', 'Theo dự án', 'Giá chào dự án mở bán 2026', ['m']]],
    landbank: [['in', 'Quỹ đất', 'Đất chưa lấp đầy · cho thuê thực hiện', [1]], ['out', 'Đầu ra', 'Bàn giao, doanh thu, tiền', [2]]]
  };
  const stageEl = (key, id, k, t) => { const h = el('div', 'pp-stage', `<span>${esc(k)}</span><h3>${esc(t)}</h3>`); h.id = `mt2-pp-${key}-${id}`; return h; };
  function frameTab(key, box) {
    $$(':scope>.pp-panel', box).forEach(mainify);
    const F = FLOWK[key]; if (!F) return;
    const qs = $$(':scope>.pp-panel', box);
    const live = F.filter(([, , , at]) => at.some(a => a === 'm' ? !!moved[key] : !!qs[a - 1]));
    if (live.length < 2) return;
    const bar = el('nav', 'pp-flow'); bar.setAttribute('aria-label', 'Luồng ' + (SHORT[key] || '').toLowerCase());
    bar.innerHTML = live.map(([id, k, t], i) => `${i ? '<span class="pp-flow-ar" aria-hidden="true">→</span>' : ''}<button type="button" class="pp-flow-s" data-kc-stage="mt2-pp-${key}-${id}"><small>${esc(k)}</small><b>${esc(t)}</b></button>`).join('');
    box.insertBefore(bar, qs[0] || null);
    live.forEach(([id, k, t, at]) => { const first = at.find(a => a !== 'm'); if (first && qs[first - 1]) qs[first - 1].before(stageEl(key, id, k, t)); });
  }
  function renderInto(key, box, prefix, start = 0) {
    box.replaceChildren();
    kpiOn = BAR_TABS.includes(key);
    try { ({market: renderMarket, overview: renderOverview, demand: renderDemand, supply: renderSupply, rent: renderRent, landbank: renderLandbank, data: renderData})[key](box); }
    catch (e) { box.append(el('p', 'kc-gap', 'Không dựng được phần này: ' + esc(e.message))); console.error(e); }
    kpiOn = false;
    const n = toPanels(box, key, prefix, start);
    if (BAR_TABS.includes(key)) frameTab(key, box);
    setTimeout(() => { paint(box); refit(box); if (window.FinShareImage) window.FinShareImage.scan(box); }, 0); // không dùng rAF: tab chạy nền sẽ không vẽ
    setTimeout(() => refit(box), 450); // mở thẳng bằng link #mt2: lưới 3 cột chưa có bề rộng ở lần vẽ đầu
    return n;
  }
  function renderTab(key, force) {
    const p = panels[key]; if (!p) return;
    if (rendered[key] && !force) { refit(p); return; }
    const dyn = p.querySelector('.kc-dyn');
    if (key === 'policy') {
      if (!rendered.policy) { if (window.KcnPolicy) window.KcnPolicy.build(dyn); else dyn.append(el('p', 'kc-gap', 'Không tải được dữ liệu chính sách.')); }
      rendered.policy = true; return;
    }
    if (key === 'finance') {
      if (!rendered.finance) { if (window.KcnFinance) window.KcnFinance.build(dyn); else dyn.append(el('p', 'kc-gap', 'Không tải được dữ liệu tài chính ngành.')); }
      rendered.finance = true; return;
    }
    const n = renderInto(key, dyn, BAR_TABS.indexOf(key) + 1);
    const mv = moved[key]; if (mv) { const num = mv.querySelector('.pp-num'); if (num) num.textContent = `${BAR_TABS.indexOf(key) + 1}.${n + 1}`; }
    rendered[key] = true;
    setTimeout(() => dispatchEvent(new Event('pv:toc')), 60); // mục lục (sector-smart.js) dựng lại theo mục vừa vẽ
  }
  function select(key, push) {
    if (!BAR_TABS.includes(key)) key = 'market';
    st.tab = key;
    $$('[data-kc-tab]', nav).forEach(b => { const on = b.dataset.kcTab === key; b.setAttribute('aria-selected', String(on)); b.classList.toggle('active', on); b.tabIndex = on ? 0 : -1; }); // .active: compact-layout.css tô tab theo lớp này (01/12/2026)
    Object.entries(panels).forEach(([k, p]) => { p.hidden = k !== key; });
    bar.hidden = key === 'market' || key === 'policy';
    filterBar(); renderTab(key); if (push !== false) writeUrl(push === true);
  }
  function rerender() {
    Object.keys(rendered).forEach(k => { if (k !== 'finance' && k !== 'policy') rendered[k] = false; });
    renderTab(st.tab, true);
    Object.entries(ext).forEach(([k, o]) => renderInto(k, o.box, o.prefix, o.start));
    if (location.hash === '#mt2') writeUrl();
  }
  function bindHost(h) {
    h.addEventListener('click', e => {
      const sd = e.target.closest('[data-kc-side]'); if (sd) { st.side = sd.dataset.kcSide; rerender(); return; }
      const mr = e.target.closest('[data-kc-mkr]'); if (mr) { st.mkR = mr.dataset.kcMkr; rerender(); return; }
      const un = e.target.closest('[data-kc-unit]'); if (un) { st.unit = un.dataset.kcUnit; rerender(); return; }
      const sb = e.target.closest('[data-kc-sortby]'); if (sb) { const k = sb.dataset.kcSortby; st.lb.dir = st.lb.sort === k ? -st.lb.dir : -1; st.lb.sort = k; rerender(); return; }
      if (e.target.closest('[data-kc-excsv]')) { const c = e.target.closest('.kc-card'); if (c && c._csv) download(`kcn-${st.ex.set}.csv`, csvOf(c._csv())); return; }
      if (e.target.closest('[data-kc-qaclear]')) { st.qaFilter = null; rerender(); return; }
    });
    h.addEventListener('change', e => {
      const mq = e.target.closest('[data-kc-mkq]'); if (mq) { st.mkQ = mq.value; rerender(); return; }
      const ex = e.target.closest('[data-kc-ex]'); if (ex && ex.tagName === 'SELECT') { st.ex[ex.dataset.kcEx] = ex.value; if (ex.dataset.kcEx === 'set') st.ex.src = 'all'; rerender(); return; }
      const cm = e.target.closest('[data-kc-cmp]'); if (cm) { st.cmp[+cm.dataset.kcCmp] = cm.value; rerender(); return; }
      const ls = e.target.closest('[data-kc-lbs]'); if (ls) { st.lb.status = ls.value; rerender(); return; }
    });
    let tq;
    h.addEventListener('input', e => {
      const th = e.target.closest('[data-kc-th]'); if (th) { st[th.dataset.kcTh] = +th.value / 100; th.nextElementSibling.textContent = th.dataset.kcTh === 'mOcc' ? nf(+th.value, 0) + '%' : pf(+th.value / 100, 1); clearTimeout(tq); tq = setTimeout(rerender, 180); return; }
      const q = e.target.closest('[data-kc-ex="q"],[data-kc-lbq]'); if (q) { clearTimeout(tq); tq = setTimeout(() => { if (q.dataset.kcLbq != null) st.lb.q = q.value; else st.ex.q = q.value; const pos = q.selectionStart; rerender(); const n = $(q.dataset.kcLbq != null ? '[data-kc-lbq]' : '[data-kc-ex="q"]', root); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (err) { /* type=search */ } } }, 250); }
    });
  }
  function build() {
    const pane = $('.majorpane[data-tab="mt2"]'); if (!pane) return;
    const section = pane.querySelector(':scope>.section') || pane;
    root = $('#kcn-workspace', pane) || section.appendChild(el('div', '', '')); root.id = 'kcn-workspace'; root.className = 'kc-ws';
    // Thanh câu hỏi cùng dạng tab Bức tranh ngành của trang Điện (pp-nav).
    nav = el('div', 'pp-nav'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Nhóm câu hỏi phân tích');
    BAR_TABS.forEach((k, i) => {
      const b = el('button', 'tabbtn pp-tab', `<span>${String(i + 1).padStart(2, '0')}</span>${esc(SHORT[k])}`);
      b.type = 'button'; b.dataset.kcTab = k; b.id = 'mt2-pp-' + k + '-tab'; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'mt2-pp-' + k); nav.append(b);
    });
    bar = el('div', 'kc-filters'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Bộ lọc chung');
    root.append(nav, bar);
    const setTop = () => { const t = $('.majortabs'), cs = t && getComputedStyle(t); nav.style.top = cs && cs.position === 'sticky' && innerWidth > 700 ? (t.getBoundingClientRect().height + 8) + 'px' : '0px'; };
    setTop(); addEventListener('resize', setTop);
    BAR_TABS.forEach((k, i) => {
      const p = el('div', 'pane-subpane pp-pane'); p.id = 'mt2-pp-' + k; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', 'mt2-pp-' + k + '-tab'); p.hidden = true;
      // 28/11/2026 (khung chuẩn Điện): đầu sub-tab = số · tiêu đề · mục tiêu, bên phải "Dữ liệu mới nhất" từ chính dữ liệu của sub-tab.
      p.innerHTML = `<header class="pp-head"><div><span class="pp-k">${String(i + 1).padStart(2, '0')}</span><h2>${esc(TITLE[k])}</h2><p>${esc(GOAL[k] || '')}</p></div><span class="pp-asof">${esc(asofKcn(k))}</span></header><div class="kc-dyn"></div>`;
      if (MOVE[k]) {
        const cards = MOVE[k].map(id => document.querySelector(`[data-block-id="${id}"]`)).filter(Boolean);
        if (cards.length) {
          const s = el('section', 'pp-panel pp-q kc-q kc-moved');
          s.innerHTML = `<header class="pp-ph"><span class="pp-num">${i + 1}.·</span><div><h3>${esc(MOVE_Q[k])}</h3><p class="kc-q-sub">${esc(MOVE_TITLE[k])}</p></div></header>`;
          // Thẻ dời vào chưa có dòng nguồn hiện sẵn (bảng, không có chart): lấy từ ghi chú "Nguồn:" có sẵn của thẻ.
          // 02/12/2026: bds-45 ghi gọn nguồn VDSC (dòng ghép tự động bị dính chữ "VDSCCông bố: năm").
          const MSRC = {'bds-45': 'VDSC'};
          cards.forEach(c => { const v = MSRC[c.dataset.blockId]; if (!v) return; c.querySelectorAll('.pw-src').forEach(x => x.remove()); c.append(el('div', 'pw-src kc-msrc', 'Nguồn: ' + v)); });
          cards.forEach(c => { if (c.querySelector('.pw-src')) return; const b = c.querySelector('.chart-info-button[aria-controls]'), pn = b && document.getElementById(b.getAttribute('aria-controls')); const n = c.querySelector('.source-note') || pn?.querySelector('.chart-primary-source, .source-note, a[href]')?.closest('li, p, div') || pn, a = n && n.querySelector('a[href]'); if (!n) return; const d = el('div', 'pw-src'); d.append('Nguồn: '); d.append(a ? a.cloneNode(true) : n.textContent.replace(/^\s*Nguồn\s*:\s*/i, '').split('. ')[0]); c.append(d); });
          const g = el('div', 'grid two g2'); cards.forEach(c => g.append(c)); s.append(g); mainify(s);
          const fs = (FLOWK[k] || []).find(x => x[3].includes('m')); if (fs) p.append(stageEl(k, fs[0], fs[1], fs[2]));
          // 01/12/2026: đất cao su chuyển đổi (Nguồn cung) nằm trong khối mở rộng.
          if (k === 'supply') { const d = el('details', 'kc-fold'); d.innerHTML = '<summary>Xem đất cao su chuyển sang KCN</summary>'; d.append(s); p.append(d); } else p.append(s);
          moved[k] = s;
        }
      }
      panels[k] = p; root.append(p);
    });
    // Khung cũ của Bức tranh ngành (#supply-world / #supply-vietnam, lưới giá) không dùng ở trang này.
    $$('#supply-world, #supply-vietnam, .supply-tabs', pane).forEach(n => { n.hidden = true; n.style.display = 'none'; });
    // 02/12/2026: thẻ cũ đã bỏ khỏi các tab con (MOVE) nhưng còn nằm ở khung chung #pane-mt2, hiện lặp dưới mọi tab con → gỡ hẳn.
    // bds-09/10/11/47: FDI, IIP (vẽ lại trong Nhu cầu › Chỉ báo bổ trợ); bds-44: dự phóng ký mới 2025F.
    ['bds-09', 'bds-10', 'bds-11', 'bds-47', 'bds-44', 'bds-46'].forEach(id => { const c = pane.querySelector(`[data-block-id="${id}"]`); if (!c) return; const g = c.parentElement; c.remove();
      if (g && g !== pane && !g.querySelector('[data-block-id], .card')) { const s = g.closest('.section'); g.remove(); if (s && s.parentElement === pane && !s.querySelector('[data-block-id], .card, canvas')) s.remove(); } });
    nav.addEventListener('click', e => { const b = e.target.closest('[data-kc-tab]'); if (b) select(b.dataset.kcTab, true); });
    root.addEventListener('click', e => { const b = e.target.closest('[data-kc-stage]'); if (!b) return; e.preventDefault(); document.getElementById(b.dataset.kcStage)?.scrollIntoView({block: 'start'}); });
    nav.addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return; const i = BAR_TABS.indexOf(st.tab), j = (i + (e.key === 'ArrowRight' ? 1 : BAR_TABS.length - 1)) % BAR_TABS.length; select(BAR_TABS[j], true); nav.children[j].focus(); });
    // Back/Forward: trạng thái đọc lại từ URL khi quay về #mt2.
    addEventListener('popstate', () => { if (location.hash !== '#mt2') return; readUrl(); rendered = {}; select(st.tab, false); });
    bar.addEventListener('change', e => { const s = e.target.closest('[data-kc-f]'); if (!s) return; st[s.dataset.kcF] = s.value; if (K.qk(st.from) > K.qk(st.to)) [st.from, st.to] = [st.to, st.from]; filterBar(); rerender(); });
    bar.addEventListener('click', e => { if (e.target.closest('[data-kc-reset]')) { Object.assign(st, {r: 'both', src: 'all', from: QUARTERS[0], to: QUARTERS[QUARTERS.length - 1], seg: 'land', prov: 'all', co: 'all', stage: 'all'}); filterBar(); rerender(); } });
    bindHost(root);
    new MutationObserver(() => { if (!pane.hidden) { renderTab(st.tab); refit(panels[st.tab]); } }).observe(pane, {attributes: true, attributeFilter: ['hidden', 'class']});
    readUrl(); select(st.tab, false);
  }
  // Dựng phần chu kỳ (Tổng quan) và Dữ liệu & phương pháp (Nguồn dữ liệu) ở tab khác (kcn-overview.js): cùng trạng thái bộ lọc.
  window.KcnWS = {
    render(key, box, prefix, start = 0) { if (!D || !K) return; ext[key] = {box, prefix, start}; bindHost(box); renderInto(key, box, prefix, start); },
    preview: () => (D && K ? previewHtml() : ''), ready: () => !!(D && K),
    projects: () => (D && K ? projects() : []), projectTable: (l, o) => projectTable(l, o), stages: PSTAGE
  };
  // Link "Mở phân tích chi tiết", nút "Xem chart →" trong nhận định, nút cảnh báo → Dữ liệu.
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-kcn-go]'); if (!a) return;
    e.preventDefault();
    let go = a.dataset.kcnGo; if (go === 'overview' || go === 'data') go = 'market';
    if (!BAR_TABS.includes(go)) { if (go === 'finance' && window.KcnFinTab) window.KcnFinTab.open('fin'); else if (window.showMajorTab) window.showMajorTab('mt1'); return; }
    if (a.dataset.kcnCo && COS.includes(a.dataset.kcnCo)) { st.co = a.dataset.kcnCo; rendered = {}; }
    if (['land', 'RBF', 'RBW'].includes(a.dataset.kcnSeg)) { st.seg = a.dataset.kcnSeg; rendered = {}; }
    if (window.showMajorTab) window.showMajorTab('mt2');
    select(go, true); if (popo) popo.hidden = true;
    const tgt = a.dataset.kcnTarget && document.getElementById(a.dataset.kcnTarget);
    setTimeout(() => (tgt || root) && (tgt || root).scrollIntoView({block: 'start'}), 60);
  });

  function start() {
    if (!D || !K) { $$('[data-kcn-preview]').forEach(n => { n.innerHTML = '<p class="kc-gap">Không tải được dữ liệu KCN.</p>'; }); return; }
    fillPreviews(); build();
  }
  SectorBoot.add(700, start); // sector-boot.js
})();
