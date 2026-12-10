/* BĐS dân cư › Tài chính ngành › 04 Doanh nghiệp & Quỹ đất — Residential Developer Explorer (10/12/2026).
   Đặc tả: Bat-dong-san/RE_COMPANY_EXPLORER_SPEC.md. Hợp đồng dữ liệu: data/realestate/explorer/SCHEMA.md.
   Dữ liệu: window.RE_EXPLORER.tables.* (data/re-explorer.js, scripts/build_re_explorer.py). Không có số cứng trong file này.
   Luồng: chọn mã → KPI quỹ đất / hàng tồn → bản đồ ↔ cơ cấu đã bán / đã mở bán / chưa mở bán ↔ bảng dự án (cross-highlight)
   → pipeline mở bán (forecast) và mốc pháp lý → doanh số, vận hành theo quý → tài chính → nợ vay → định giá → chỉ số riêng → nguồn, giới hạn.
   Quy tắc: số thiếu hiện "—" (không 0); tổng của mã chỉ cộng dự án direct/subsidiary (jv/associate/bcc/registered_developer tách riêng);
   đếm theo top_id (phân khu không tăng bộ đếm); hấp thụ = đã bán ÷ đã mở bán; province_only không đặt pin (liệt kê "Chưa định vị");
   không vẽ polygon dự án. estimate/forecast luôn có nhãn, không cộng vào số thực tế.
   Danh mục sản phẩm (project_products): mỗi dự án lấy MỘT nhóm dòng mới nhất (period, published, nguồn); phân khu con chỉ dùng khi dự án gốc không có dòng riêng;
   dòng kỳ/phạm vi khác chỉ hiện trong bảng con, không cộng; units_sold theo cơ sở bàn giao không tính là đã bán; còn lại chỉ khi nguồn nêu hoặc tính được từ tổng − đã bán.
   URL: ?sub=explorer&ticker=KDH#mt14 (đổi mã dùng history.replaceState). */
(() => {
'use strict';
const ROOT_ID = 're-explorer';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fin = v => typeof v === 'number' && Number.isFinite(v);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
// số chữ số thập phân của nhãn trục theo bước chia (tránh nhãn 0 0 0 khi giá trị nhỏ)
const axd = t => { const s = t && t.length > 1 ? Math.abs(t[1].value - t[0].value) : 1; return s >= 1 ? 0 : s >= 0.1 ? 1 : 2; };
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const pf = (v, d = 1) => fin(v) ? nf(v * 100, d) + '%' : '—';
const xf = (v, d = 1) => fin(v) ? nf(v, d) + 'x' : '—';
const NA = '<span class="rx-na" title="Chưa có số công bố">—</span>';
const C = {navy: '#1D2678', blue: '#2938A8', teal: '#59C5C8', purple: '#861C52', yellow: '#FFD45D', grey: '#9AA3B2', red: '#B42318', green: '#2E8B57', orange: '#D9822B', ink: '#303540', muted: '#596272'};
const STACK = ['#1D2678', '#2938A8', '#4354B7', '#6171C5', '#8997D6', '#B3BDE8', '#D9DEF4'];
const LEAF = {js: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', jsI: 'sha512-puJW3E/qXDqYp9IfhAI54BJEaWIfloJ7JWs7OeD5i6ruC9JZL1gERT1wjtwXFlh7CjE7ZJ+/vcRZRkIYIb6p4g==',
  css: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css', cssI: 'sha512-h9FcoyWjHcOcmEVkxOfTLnmZFWIH0iZhZT1H2TbOq55xssQGEJHEaIm+PgoUaZbRvQTNTluNOEfb1ZRy6D3BOw=='};
const GEO_SRC = '../data/kcn-parks-geo.js';
const GROUPS = [['mega', 'Đô thị lớn'], ['south', 'Phía Nam, trung/cao cấp'], ['north', 'Phía Bắc'], ['province', 'Tỉnh, đất nền'], ['brokerage', 'Môi giới, dịch vụ'], ['leasing', 'Cho thuê'], ['other', 'Khác']];
// 5 nhóm dự án (mục III) và màu marker (mục IV)
const CATS = [['operating', 'Đang khai thác', C.green], ['legal_ready', 'Đủ pháp lý, chưa mở bán', C.blue], ['legal_pending', 'Đang hoàn thiện / vướng pháp lý', C.red], ['proposed', 'Đề xuất, nghiên cứu, M&A', C.grey], ['jv', 'Liên doanh, liên kết, BCC', C.purple]];
const STATUS = {selling: ['Đang bán / bàn giao', C.green], construction: ['Đang xây dựng', C.orange], legal_ready: ['Đủ pháp lý, chưa mở bán', C.blue], legal_pending: ['Vướng / chờ pháp lý', C.red], proposed: ['Đề xuất', C.grey], historical: ['Lịch sử', '#C9CFDB'], record_only: ['Chỉ hồ sơ', '#C9CFDB']};
const SEG = {apartment: ['Căn hộ', '#1D2678'], lowrise: ['Thấp tầng', '#59C5C8'], township: ['Đô thị tích hợp', '#861C52'], resort: ['Nghỉ dưỡng / condotel', '#D9822B'], social_housing: ['Nhà ở xã hội', '#2E8B57'], mixed: ['Hỗn hợp', '#6171C5'], unknown: ['Chưa phân loại', '#9AA3B2']};
const REL = {direct: 'Trực tiếp', subsidiary: 'Công ty con', jv: 'Liên doanh', associate: 'Liên kết', bcc: 'BCC', registered_developer: 'Đứng tên CĐT (hưởng lợi ích)'};
const OWN_SUM = ['direct', 'subsidiary'];
const PT = {apartment: ['Căn hộ', '#1D2678'], lowrise: ['Thấp tầng, liền kề', '#59C5C8'], villa: ['Biệt thự', '#861C52'], shophouse: ['Shophouse', '#D9822B'], land_plot: ['Đất nền', '#8997D6'], condotel: ['Condotel', '#FFD45D'],
  social_housing: ['Nhà ở xã hội', '#2E8B57'], commercial: ['Thương mại, dịch vụ', '#6171C5'], other: ['Loại khác', '#9AA3B2'], total: ['Tổng (chưa phân loại)', '#D9DEF4']};
const PU = [['units', 'Số căn'], ['nsa', 'NSA (m²)'], ['status', 'Đã bán / Còn lại']];
const MILE = [['investment_policy', 'Chủ trương'], ['master_plan_1_2000', 'QH 1/2000'], ['master_plan_1_500', 'QH 1/500'], ['land_allocation', 'Giao/thuê đất'], ['land_levy', 'Tiền SDĐ'],
  ['construction_permit', 'GPXD'], ['groundbreaking', 'Khởi công'], ['eligible_to_sell', 'Đủ ĐK bán'], ['handover', 'Bàn giao'], ['title_deed', 'Sổ hồng']];
const DT = {actual: 'Thực tế', calculated: 'Tính toán', estimate: 'Ước tính', forecast: 'Dự phóng / kế hoạch'};
const SB = {deposit: 'Đặt cọc / giữ chỗ', spa: 'Đã ký HĐMB', handed_over: 'Đã bàn giao', recognised: 'Đã ghi nhận DT'};
const SEGF = {property_sale: 'Chuyển nhượng BĐS', bulk_sale: 'Bán buôn dự án (bulk sale)', leasing: 'Cho thuê', service: 'Dịch vụ, quản lý', construction: 'Xây dựng', brokerage: 'Môi giới', other: 'Khác'};
const CUSTOM = {VHM: 'Bulk sale, doanh số chưa ghi nhận, lợi ích tại dự án do VIC đứng tên', NVL: 'Nợ trái phiếu đã tái cơ cấu, tiến độ gỡ pháp lý', KDH: 'Quỹ đất TP.HCM, tiền SDĐ đã nộp', NLG: 'Doanh số qua liên doanh, lãi liên doanh/liên kết',
  DXG: 'Doanh thu môi giới, dự án Gem Sky World', PDR: 'Doanh thu chuyển nhượng dự án/cổ phần', DIG: 'Dự án nghỉ dưỡng, vật liệu xây dựng', CEO: 'Quỹ đất Phú Quốc, Hà Nội', HDG: 'Mảng năng lượng',
  VRE: 'Diện tích cho thuê, công suất thuê, doanh thu cho thuê', CRE: 'Số giao dịch, doanh thu môi giới', DXS: 'Số giao dịch, doanh thu môi giới'};
const OPS = [['launch_units', 'Số căn mở bán mới', 'căn', 'bar'], ['presales_bn', 'Doanh số bán (presales)', 'tỷ đồng', 'bar', 'presales_units'], ['handover_units', 'Bàn giao', 'căn', 'bar', 'handover_bn'],
  ['unbilled_bn', 'Doanh số chưa ghi nhận (cuối kỳ)', 'tỷ đồng', 'bar'], ['asp_mn_m2', 'Giá bán bình quân (ASP)', 'triệu đồng/m²', 'line'], ['absorption', 'Tỷ lệ hấp thụ', '%', 'line'],
  ['cash_collected_bn', 'Tiền thu từ khách hàng', 'tỷ đồng', 'bar'], ['land_levy_paid_bn', 'Tiền SDĐ đã nộp', 'tỷ đồng', 'bar']];

const st = {tk: null, basis: 'gross', unit: 'units', pu: 'units', msize: 'land', region: 'all', status: 'all', seg: 'all', q: '', sort: 'land', dir: -1, open: new Set(), hi: null};
let root = null, lmap = null, lay = {}, charts = [], IDX = null, loadingData = null;

/* ---------- Dữ liệu ---------- */
const X = () => window.RE_EXPLORER;
const T = n => (X() && X().tables && X().tables[n]) || [];
const pk = p => { const s = String(p || ''); let m; if ((m = /^(\d{4})-Q([1-4])$/.exec(s))) return +m[1] * 10 + +m[2] * 2; if ((m = /^(\d{4})$/.exec(s))) return +m[1] * 10 + 9; return 0; };
const PL = (p, basis) => { const s = String(p || ''); let m, b = basis && basis !== 'Q' ? ({'9M': ' (9T)', H1: ' (6T)', FY: '', YTD: ' (lũy kế)'}[basis] || '') : '';
  if ((m = /^(\d{4})-Q([1-4])$/.exec(s))) return `Q${m[2]}/${m[1]}${b}`; if ((m = /^(\d{4})$/.exec(s))) return `Năm ${m[1]}`; return s; };
function index() {
  if (IDX) return IDX;
  const by = (name, key) => { const m = new Map(); T(name).forEach(r => { const k = r[key]; if (k == null) return; (m.get(k) || m.set(k, []).get(k)).push(r); }); return m; };
  IDX = {co: new Map(T('companies').map(c => [c.ticker, c])), prj: new Map(T('projects').map(p => [p.project_id, p])), own: by('project_ownership', 'ticker'), snap: by('project_inventory_snapshots', 'project_id'),
    mile: by('project_legal_milestones', 'project_id'), sales: by('project_sales_metrics', 'ticker'), fin: by('company_financials', 'ticker'), seg: by('company_segment_financials', 'ticker'),
    pp: by('project_products', 'project_id'), debt: by('company_debt_schedule', 'ticker'), cm: by('company_custom_metrics', 'ticker'), mkt: by('company_market_metrics', 'ticker'), src: new Map(T('data_sources').map(s => [s.source_id, s])),
    kids: T('projects').reduce((m, p) => { if (p.parent_id) (m.get(p.parent_id) || m.set(p.parent_id, []).get(p.parent_id)).push(p); return m; }, new Map())};
  return IDX;
}
const srcOf = id => index().src.get(id) || null;
const srcA = (id, label) => { const s = srcOf(id); return s && s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(label || s.title || id)}</a>` : esc(label || (s && s.title) || id || ''); };
const srcList = (ids, n = 4) => [...new Set(ids.filter(Boolean))].slice(0, n).map(i => srcA(i)).join(' · ');
const universe = () => { const m = (X() && X().meta) || {}; const u = (m.universe && m.universe.length ? m.universe : T('companies').map(c => c.ticker)); return u.length ? u : []; };

// Snapshot mới nhất của dự án: mỗi chỉ tiêu lấy từ snapshot mới nhất có số đó (không dùng forecast), ghi kỳ từng chỉ tiêu.
const SK = ['units_launched', 'units_sold', 'units_remaining', 'units_unlaunched', 'nsa_sold_m2', 'sold_value_bn', 'asp_mn_m2', 'unbilled_bn', 'handed_over_units'];
function latest(pid) {
  const ss = (index().snap.get(pid) || []).filter(s => s.data_type !== 'forecast').sort((a, b) => pk(b.period) - pk(a.period) || (b.data_type === 'actual') - (a.data_type === 'actual'));
  if (!ss.length) return null;
  const o = {period: ss[0].period, source_id: ss[0].source_id, data_type: ss[0].data_type, sale_basis: ss[0].sale_basis, _p: {}};
  SK.forEach(k => { const r = ss.find(s => fin(s[k])); o[k] = r ? r[k] : null; if (r) o._p[k] = r.period; });
  return o;
}
function rows() {
  const I = index(), seen = new Map();
  (I.own.get(st.tk) || []).forEach(o => { const p = I.prj.get(o.project_id); if (!p) return; const cur = seen.get(p.project_id); if (!cur || (OWN_SUM.includes(o.relation) && !OWN_SUM.includes(cur.o.relation))) seen.set(p.project_id, {p, o}); });
  return [...seen.values()].filter(r => !r.p.is_subproject).map(({p, o}) => {
    const s = latest(p.project_id) || {_p: {}}, sum = OWN_SUM.includes(o.relation), w = st.basis === 'owner' ? (fin(o.interest_pct) ? o.interest_pct / 100 : null) : 1;
    const a = v => (fin(v) && w != null ? v * w : null);
    const cat = ['jv', 'associate', 'bcc'].includes(o.relation) ? 'jv' : (p.category || ({selling: 'operating', construction: 'operating', legal_pending: 'legal_pending', proposed: 'proposed'})[p.status] || null);
    const absorb = fin(s.units_sold) && fin(s.units_launched) && s.units_launched > 0 ? s.units_sold / s.units_launched : null;
    return {p, o, s, sum, cat, w, land: a(p.land_ha), units: a(p.units_total), nsa: a(p.nsa_m2), launched: a(s.units_launched), sold: a(s.units_sold), rem: a(s.units_remaining), unl: a(s.units_unlaunched),
      soldNsa: a(s.nsa_sold_m2), soldVal: a(s.sold_value_bn), unb: a(s.unbilled_bn), handed: a(s.handed_over_units), absorb, asp: s.asp_mn_m2, interest: o.interest_pct,
      landOwn: fin(p.land_ha) && fin(o.interest_pct) ? p.land_ha * o.interest_pct / 100 : null, handYear: p.handover_expected_year};
  });
}

/* ---------- Danh mục sản phẩm (project_products) ---------- */
const sm = (a, k) => { const v = a.map(x => x[k]).filter(fin); return v.length ? v.reduce((x, y) => x + y, 0) : null; };
const pHas = x => [x.units_total, x.units_launched, x.units_sold, x.units_remaining, x.units_unlaunched, x.nsa_m2].some(fin);
// Nhóm dòng mới nhất của một dự án: cùng (period, published, nguồn); nhóm cũ hơn/khác phạm vi chỉ hiển thị trong bảng con.
function pgroup(pid) {
  const rs = (index().pp.get(pid) || []).filter(x => x.data_type !== 'forecast' && pHas(x)); if (!rs.length) return null;
  const gs = new Map(); rs.forEach(x => { const k = [x.period, x.published || '', x.source_id || ''].join('|'); (gs.get(k) || gs.set(k, []).get(k)).push(x); });
  const cnt = g => g.filter(x => fin(x.units_total)).length, act = g => g.some(x => x.data_type === 'actual' || x.data_type === 'calculated') ? 1 : 0;
  const best = [...gs.values()].sort((a, b) => pk(b[0].period) - pk(a[0].period) || String(b[0].published || '').localeCompare(String(a[0].published || '')) || act(b) - act(a) || cnt(b) - cnt(a))[0];
  const tot = best.filter(x => x.product_type === 'total'), typed = best.filter(x => x.product_type !== 'total'), tr = tot.filter(x => fin(x.units_total)).sort((a, b) => b.units_total - a.units_total)[0] || tot[0] || null;
  const types = new Map(); typed.forEach(x => { const c = types.get(x.product_type) || types.set(x.product_type, {units: null, nsa: null, labels: [], price: null}).get(x.product_type);
    if (fin(x.units_total)) c.units = (c.units || 0) + x.units_total; if (fin(x.nsa_m2)) c.nsa = (c.nsa || 0) + x.nsa_m2; if (fin(x.avg_price_mn_m2)) c.price = x.avg_price_mn_m2; c.labels.push(x.product_label || (PT[x.product_type] || [x.product_type])[0]); });
  const pick = k => (tr && fin(tr[k]) ? tr[k] : sm(typed, k)), units = tr && fin(tr.units_total) ? tr.units_total : sm(typed, 'units_total'), tsum = sm(typed, 'units_total');
  const basis = (tr && fin(tr.units_sold) ? tr.sale_basis : (typed.find(x => fin(x.units_sold)) || {}).sale_basis) || null, soldRaw = pick('units_sold'), hand = basis === 'handed_over';
  return {rows: best, others: rs.filter(x => !best.includes(x)).length, period: best[0].period, published: best[0].published, source_id: best[0].source_id, est: best.some(x => x.data_type === 'estimate'),
    units, nsa: pick('nsa_m2'), sold: hand ? null : soldRaw, handed: hand ? soldRaw : null, rem: pick('units_remaining'), unl: pick('units_unlaunched'), basis, types, hasTotal: !!(tr && fin(tr.units_total)),
    mism: tr && fin(tr.units_total) && fin(tsum) && typed.length && Math.abs(tsum - tr.units_total) > 0.5 ? tsum : null, notes: [...new Set(best.map(x => x.note).filter(Boolean))]};
}
// Dự án gốc: dùng dòng riêng; chỉ khi không có thì cộng các phân khu con (mỗi con một nhóm), tuyệt đối không cộng chồng.
function pgroupTop(p) {
  const g = pgroup(p.project_id); if (g) return Object.assign(g, {via: 'own'});
  const ks = (index().kids.get(p.project_id) || []).map(k => ({k, g: pgroup(k.project_id)})).filter(x => x.g); if (!ks.length) return null;
  const gs = ks.map(x => x.g), types = new Map(); gs.forEach(g => g.types.forEach((c, t) => { const m = types.get(t) || types.set(t, {units: null, nsa: null, labels: [], price: null}).get(t);
    if (fin(c.units)) m.units = (m.units || 0) + c.units; if (fin(c.nsa)) m.nsa = (m.nsa || 0) + c.nsa; m.labels.push(...c.labels); }));
  const ps = gs.map(g => g.period).sort((a, b) => pk(b) - pk(a));
  return {rows: gs.flatMap(g => g.rows), others: sm(gs.map(g => ({v: g.others})), 'v') || 0, period: ps[0], published: gs[0].published, source_id: gs[0].source_id, est: gs.some(g => g.est), units: sm(gs, 'units'), nsa: sm(gs, 'nsa'), sold: sm(gs, 'sold'), handed: sm(gs, 'handed'),
    rem: sm(gs, 'rem'), unl: sm(gs, 'unl'), basis: gs.find(g => g.basis) ? gs.find(g => g.basis).basis : null, types, hasTotal: gs.every(g => g.hasTotal), mism: null, via: 'kids', kids: ks.map(x => x.k.name), notes: [...new Set(gs.flatMap(g => g.notes))]};
}
// Còn lại trong rổ: số nguồn nêu (còn lại + chưa mở bán), hoặc tổng − đã bán khi nguồn có cả hai và cùng phạm vi; thiếu thì null.
const remOf = g => (fin(g.rem) || fin(g.unl) ? (g.rem || 0) + (g.unl || 0) : (fin(g.units) && fin(g.sold) && g.sold <= g.units && g.hasTotal ? g.units - g.sold : null));
// Bảng pid → số liệu sản phẩm đã quy về cách tính đang chọn (gross / theo lợi ích); dự án chưa rõ tỷ lệ ở chế độ owner thì bỏ.
function prodMap(list) {
  const m = new Map(); list.forEach(r => { if (['record_only', 'historical'].includes(r.p.status)) return; const g = pgroupTop(r.p); if (!g || r.w == null) return; const a = v => (fin(v) ? v * r.w : null);
    m.set(r.p.project_id, Object.assign({}, g, {units: a(g.units), nsa: a(g.nsa), sold: a(g.sold), handed: a(g.handed), rem: a(g.rem), unl: a(g.unl), remAll: a(remOf(g)), g})); }); return m;
}
const sumK = (list, k) => { const v = list.map(r => r[k]).filter(fin); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
const filtered = list => list.filter(r => (st.region === 'all' || r.p.region === st.region) && (st.status === 'all' || r.p.status === st.status) && (st.seg === 'all' || r.p.segment === st.seg) &&
  (!st.q || [r.p.name, r.p.province, r.p.province_old, r.p.locality, r.o.entity].join(' ').toLowerCase().includes(st.q.toLowerCase())));
const placed = r => fin(r.p.lat) && fin(r.p.lon) && r.p.coord_status !== 'missing';

/* ---------- URL ---------- */
function readUrl() { const u = new URLSearchParams(location.search), t = (u.get('ticker') || '').toUpperCase(), U = universe(); st.tk = U.includes(t) ? t : (U.find(x => (index().own.get(x) || []).length) || U[0] || null); st.basis = u.get('rxa') === 'owner' ? 'owner' : 'gross'; }
function writeUrl() {
  const u = new URL(location.href); if (u.searchParams.get('sub') !== 'explorer') return;
  u.searchParams.set('ticker', st.tk); if (st.basis === 'owner') u.searchParams.set('rxa', 'owner'); else u.searchParams.delete('rxa');
  const next = u.pathname + u.search + u.hash; if (next !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', next);
}

/* ---------- Khung ---------- */
function build(box) {
  if (!box) return; root = box; root.id = ROOT_ID; root.classList.add('rx-root'); root.setAttribute('data-no-fold', '');
  if (!X()) {
    root.replaceChildren(el('p', 'rx-gap kc-gap', 'Đang tải dữ liệu Company Explorer…'));
    if (!loadingData) loadingData = new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../data/re-explorer.js'; s.onload = ok; s.onerror = no; document.head.append(s); }).catch(() => null);
    loadingData.then(() => { if (X()) { IDX = null; start(); } else root.replaceChildren(el('p', 'kc-gap', 'Chưa có dữ liệu Company Explorer (data/re-explorer.js).')); });
    return;
  }
  start();
}
let wired = false;
function start() { readUrl(); if (!wired) { wired = true; root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onChange); document.addEventListener('mouseover', onOver); } render(); }
function render() {
  const y = window.scrollY;
  charts.forEach(c => c.destroy()); charts = []; if (lmap) { lmap.remove(); lmap = null; }
  const list = rows(), co = index().co.get(st.tk) || {ticker: st.tk};
  root.replaceChildren();
  root.append(selector(), header(co), kpis(list), catBreak(list));
  root.append(sec('1', 'Dự án trên bản đồ và cơ cấu bán hàng', 'Bấm bong bóng, thanh hoặc dòng bảng để đánh dấu cùng một dự án.'));
  const g = el('div', 'rx-split'); g.append(mapCard(list), barCard(list)); root.append(g, tableCard(list), productCard(list));
  root.append(sec('2', 'Pipeline mở bán và tiến độ pháp lý', 'Pipeline chỉ lấy theo kế hoạch đã công bố, gắn nhãn forecast; không cộng vào số thực tế.'), pipelineBlock(list), legalBlock(list));
  root.append(sec('3', 'Doanh số và vận hành theo quý', 'Số thực tế công bố; lũy kế (9T, 6T, năm) ghi đúng kỳ, không chia đều cho quý, không nội suy.'), opsBlock());
  root.append(sec('4', 'Tài chính', 'BCTC ' + (co.report === 'separate' ? 'riêng' : 'hợp nhất') + ' theo quý; TTM = 4 quý gần nhất.'), finBlock());
  root.append(sec('5', 'Nợ vay và trái phiếu', 'Lịch đáo hạn theo năm; tách đã gia hạn / tái cơ cấu và đúng hạn.'), debtBlock());
  root.append(sec('6', 'Định giá', 'P/E, P/B từ dữ liệu thị trường; P/RNAV chỉ khi có nguồn CTCK (estimate).'), valBlock());
  root.append(sec('7', 'Chỉ số riêng của doanh nghiệp', CUSTOM[st.tk] || ''), customBlock(co));
  root.append(sec('8', 'Nguồn và giới hạn dữ liệu', ''), sourcesBlock(list, co));
  writeUrl(); window.scrollTo(0, y);
  setTimeout(() => { drawMap(list); if (window.FinShareImage) window.FinShareImage.scan(root); }, 0);
}
const sec = (n, t, sub) => el('div', 'kc-sec-h', `<span class="kc-num">${n}</span><div><h3>${esc(t)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}</div>`);
function card(title, unit, body, src, cls, block) {
  const c = el('div', 'card kc-card rx-card ' + (cls || '')); if (block) c.dataset.rxBlock = block;
  c.innerHTML = `<div class="kc-ch"><div class="kc-tt"><h4 class="rx-h">${title}${unit ? ` <span class="rx-u">(${esc(unit)})</span>` : ''}</h4></div></div>`;
  if (typeof body === 'string') c.insertAdjacentHTML('beforeend', body); else if (body) c.append(body);
  if (src) c.append(el('div', 'pw-src rx-src', 'Nguồn: ' + src));
  return c;
}
/* Thẻ mỏng một dòng cho khối không có số nào (không canvas/placeholder lớn). */
const thin = (title, hint, block, extra) => { const c = el('div', 'rx-thin-card'); if (block) c.dataset.rxBlock = block;
  c.innerHTML = `<b>${title}</b><span class="rx-thin-n">Chưa có số công bố</span>${hint ? `<small>${esc(hint)}</small>` : ''}${extra || ''}`; return c; };
// Thêm thẻ vào lưới: thẻ có số vào lưới chính, thẻ mỏng gom thành một hàng chip ngay dưới.
const addCards = (box, grid, cards) => { const th = cards.filter(c => c.classList.contains('rx-thin-card')); grid.append(...cards.filter(c => !th.includes(c))); if (grid.children.length) box.append(grid); if (th.length) { const row = el('div', 'rx-thinrow'); row.append(...th); box.append(row); } };
const flag = t => t === 'estimate' ? '<span class="rx-flag rx-f-est">estimate</span>' : t === 'forecast' ? '<span class="rx-flag rx-f-fc">forecast</span>' : '';

// Mã có dự án và ít nhất một số bán hàng (mở bán / đã bán / giá trị bán) cấp dự án hoặc công ty.
const hasSales = t => { const I = index(); if (!(I.own.get(t) || []).length) return false;
  if ((I.sales.get(t) || []).some(r => fin(r.value) && r.data_type !== 'forecast' && /presales|launch|sold|unbilled/.test(r.metric))) return true;
  return (I.own.get(t) || []).some(o => (I.snap.get(o.project_id) || []).some(x => fin(x.units_sold) || fin(x.units_launched) || fin(x.sold_value_bn))); };
// Độ phủ dữ liệu của mã đang chọn (chỉ suy từ RE_EXPLORER).
function coverage(list) {
  const I = index(), M = I.mkt.get(st.tk) || [], D = debtRows();
  const inv = list.some(r => fin(r.rem) || fin(r.unl) || fin(r.launched)) || (I.fin.get(st.tk) || []).some(r => fin(r.inventory_bn) || fin(r.inv_wip_bn));
  return [['Dự án', list.length > 0], ['Tọa độ', list.some(placed)], ['Bán hàng', hasSales(st.tk)], ['Pháp lý', list.some(r => (I.mile.get(r.p.project_id) || []).length)], ['Tồn kho', inv], ['Sản phẩm', prodMap(list).size > 0],
    ['Tài chính', (I.fin.get(st.tk) || []).some(r => (r.basis || 'Q') === 'Q')], ['Nợ vay', D.some(r => fin(r.outstanding_bn))], ['Định giá', M.some(r => fin(r.pe_ttm) || fin(r.pb) || fin(r.market_cap_bn))], ['Cổ tức', M.some(r => fin(r.cash_dps_vnd))]];
}
function covBar(list) {
  const c = coverage(list), n = c.filter(x => x[1]).length, w = el('div', 'rx-cov'); w.setAttribute('aria-label', 'Độ phủ dữ liệu');
  w.innerHTML = `<span class="rx-cov-t">Độ phủ dữ liệu <b>${n}/${c.length}</b></span>${c.map(([l, ok]) => `<span class="rx-cov-i ${ok ? 'rx-y' : 'rx-n'}" title="${ok ? 'Có số công bố' : 'Chưa có số công bố'}">${esc(l)} <i>${ok ? '✓' : '—'}</i></span>`).join('')}`; return w;
}
function selector() {
  const U = universe(), co = t => index().co.get(t) || {}, has = t => (index().own.get(t) || []).length || (index().fin.get(t) || []).length, lo = t => !hasSales(t);
  const w = el('div', 'rx-sel'); w.dataset.rxBlock = 'selector'; w.setAttribute('role', 'tablist'); w.setAttribute('aria-label', 'Chọn doanh nghiệp');
  w.innerHTML = GROUPS.map(([g, lab]) => { const ts = U.filter(t => (GROUPS.some(x => x[0] === co(t).group) ? co(t).group : 'other') === g); if (!ts.length) return '';
    return `<span class="rx-grp"><small>${esc(lab)}</small>${ts.map(t => `<button type="button" role="tab" class="rx-tk${has(t) ? '' : ' rx-thin'}${lo(t) ? ' rx-lo' : ''}" data-rx-tk="${esc(t)}" aria-selected="${t === st.tk}" title="${has(t) ? (lo(t) ? 'Ít dữ liệu: chưa có dự án hoặc số bán hàng' : '') : 'Dữ liệu còn mỏng'}">${esc(t)}</button>`).join('')}</span>`; }).join('') || '<span class="rx-gap">Chưa có danh sách doanh nghiệp.</span>';
  return w;
}
function header(co) {
  const per = (X().meta || {}).period_max_actual, h = el('div', 'rx-head');
  h.innerHTML = `<div><span class="rx-tkbig">${esc(st.tk)}</span><b>${esc(co.name || '')}</b>${co.exchange ? `<span class="rx-chip">${esc(co.exchange)}</span>` : ''}${co.parent_ticker ? `<span class="rx-chip">Công ty mẹ: ${esc(co.parent_ticker)}</span>` : ''}
    ${co.scope ? `<p class="rx-note">${esc(co.scope)}</p>` : ''}${co.note ? `<p class="rx-note">${esc(co.note)}</p>` : ''}</div>
    <div class="rx-tools"><span class="rx-seg" role="group" aria-label="Cách tính"><button type="button" data-rx-basis="gross" aria-pressed="${st.basis === 'gross'}">Gross</button><button type="button" data-rx-basis="owner" aria-pressed="${st.basis === 'owner'}" title="Nhân với tỷ lệ lợi ích của ${esc(st.tk)}; dự án chưa rõ tỷ lệ để trống">Ownership-adjusted</button></span>
    ${per ? `<span class="rx-asof">Số thực tế đến ${esc(PL(per))}</span>` : ''}</div>`;
  return h;
}

/* ---------- KPI ---------- */
function kpis(list) {
  const d = list.filter(r => r.sum), oth = list.length - d.length, wrap = el('div', 'rx-kpiwrap'); wrap.dataset.rxBlock = 'kpi';
  const cnt = (arr, k) => `${arr.filter(r => fin(r[k])).length}/${arr.length} dự án có số`;
  const tile = (l, v, sub) => `<div class="rx-kpi"><span>${l}</span><b>${v}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;
  const land = sumK(d, 'land'), landOwn = sumK(d, 'landOwn'), nsa = sumK(d, 'nsa'), gfa = d.map(r => r.p.gfa_m2).filter(fin), units = sumK(d, 'units');
  const gdv = sumK(d.map(r => ({g: r.p.gdv_bn})), 'g');
  const pairs = d.filter(r => fin(r.sold) && fin(r.launched) && r.launched > 0), absorb = pairs.length ? sumK(pairs, 'sold') / sumK(pairs, 'launched') : null;
  const remAll = d.some(r => fin(r.rem) || fin(r.unl)) ? (sumK(d, 'rem') || 0) + (sumK(d, 'unl') || 0) : null;
  const fcL = T('project_sales_metrics').filter(r => r.ticker === st.tk && r.metric === 'launch_units' && r.data_type === 'forecast' && /^20(2[6-9]|30)$/.test(r.period) && fin(r.value));
  const unbCo = (index().sales.get(st.tk) || []).filter(r => r.metric === 'unbilled_bn' && !r.project_id && fin(r.value) && r.data_type !== 'forecast').sort((a, b) => pk(b.period) - pk(a.period))[0];
  const unb = sumK(d, 'unb') ?? (unbCo ? unbCo.value : null);
  const fr = finRows(), lastQ = fr.q.slice(-1)[0], prepay = lastQ && fin(lastQ.buyer_prepay_bn) ? lastQ.buyer_prepay_bn : null;
  const r1 = el('div', 'rx-kpis'), r2 = el('div', 'rx-kpis'), prodTile = productKpi(d);
  r1.innerHTML = [tile('Số dự án (theo top_id)', String(d.length), `${oth ? oth + ' dự án LD-LK-BCC, đứng tên hộ: tách riêng' : 'Không đếm phân khu'}`),
    tile('Tổng diện tích đất', fin(land) ? nf(land) + ' ha' : '—', cnt(d, 'land')), tile('Diện tích theo lợi ích', fin(landOwn) ? nf(landOwn) + ' ha' : '—', 'Σ đất × tỷ lệ lợi ích'),
    tile('Diện tích sàn NSA', fin(nsa) ? nf(nsa) + ' m²' : '—', gfa.length && !fin(nsa) ? `GFA: ${nf(gfa.reduce((a, b) => a + b, 0))} m²` : cnt(d, 'nsa')),
    tile('Tổng số sản phẩm (căn/lô)', fin(units) ? nf(units) : '—', cnt(d, 'units')), tile('GDV ước tính ' + flag('estimate'), fin(gdv) ? nf(gdv / 1000, 1) + ' nghìn tỷ' : '—', fin(gdv) ? `${d.filter(r => fin(r.p.gdv_bn)).length}/${d.length} dự án có GDV (estimate, không cộng vào số thực tế)` : 'Chưa có nguồn GDV công bố'), prodTile].join('');
  r2.innerHTML = [tile('Đã mở bán', fin(sumK(d, 'launched')) ? nf(sumK(d, 'launched')) + ' căn' : '—', cnt(d, 'launched')),
    tile('Đã bán lũy kế', fin(sumK(d, 'sold')) ? nf(sumK(d, 'sold')) + ' căn' : '—', fin(sumK(d, 'soldVal')) ? nf(sumK(d, 'soldVal')) + ' tỷ đồng' : 'Giá trị: chưa có số'),
    tile('Tỷ lệ hấp thụ', pf(absorb), pairs.length ? `Đã bán ÷ đã mở bán, ${pairs.length} dự án đủ hai số` : 'Chưa đủ số cùng kỳ'),
    tile('Còn lại chưa bán', fin(remAll) ? nf(remAll) + ' căn' : '—', `Đã mở bán chưa bán ${nf(sumK(d, 'rem'))} · chưa mở bán ${nf(sumK(d, 'unl'))}`),
    tile('Đã bàn giao', fin(sumK(d, 'handed')) ? nf(sumK(d, 'handed')) + ' căn' : '—', cnt(d, 'handed')),
    tile('Doanh số chưa ghi nhận', fin(unb) ? nf(unb) + ' tỷ đồng' : '—', unbCo && !fin(sumK(d, 'unb')) ? 'Cấp công ty, ' + PL(unbCo.period) : 'Theo công bố doanh nghiệp / CTCK'),
    tile('Người mua trả tiền trước', fin(prepay) ? nf(prepay) + ' tỷ đồng' : '—', lastQ ? 'Số dư BCĐKT ' + PL(lastQ.period) : 'Chưa có BCTC'),
    tile('Pipeline mở bán 2026–2030 ' + flag('forecast'), fcL.length ? nf(fcL.reduce((a, r) => a + r.value, 0)) + ' căn' : '—', fcL.length ? 'Theo kế hoạch đã công bố' : 'Chưa có kế hoạch công bố')].join('');
  wrap.append(covBar(list), r1, r2); return wrap;
}
// KPI "Danh mục sản phẩm": chỉ cộng dự án gốc direct/subsidiary, mỗi dự án một nhóm dòng mới nhất; NOXH được ghi chú; thiếu số thì "—".
function productKpi(d) {
  const P = prodMap(list0(d)), A = d.map(r => P.get(r.p.project_id)).filter(Boolean), U = A.filter(x => fin(x.units));
  const tile = (v, sub, extra) => `<div class="rx-kpi rx-kpi-prod" data-rx-kpi="products"><span>Danh mục sản phẩm${extra || ''}</span><b>${v}</b><em>${sub}</em></div>`;
  if (!U.length) return tile('—', 'Chưa có số công bố theo loại sản phẩm' + (d.length ? ' · Cần: bảng quy mô sản phẩm từ BCTN, bản cáo bạch, báo cáo CTCK' : ''));
  const tot = sm(U, 'units'), est = sm(U.filter(x => x.est), 'units'), act = sm(U.filter(x => !x.est), 'units');
  const soc = U.reduce((a, x) => a + ((x.types.get('social_housing') || {}).units || 0) * (fin(x.units) && x.g && fin(x.g.units) && x.g.units ? x.units / x.g.units : 1), 0);
  const S = A.filter(x => fin(x.sold)), R = A.filter(x => fin(x.remAll)), H = A.filter(x => fin(x.handed));
  const ps = U.map(x => x.period).sort((a, b) => pk(a) - pk(b)), per = ps.length && ps[0] !== ps[ps.length - 1] ? `${PL(ps[0])} – ${PL(ps[ps.length - 1])}` : PL(ps[0]);
  const srcs = srcList(U.map(x => x.source_id), 3), line = [];
  line.push(`Theo quy hoạch, ${U.length}/${d.length} dự án có số · kỳ ${esc(per)}`);
  if (est > 0) line.push(`Thực tế ${act ? nf(act) : '—'} · estimate ${nf(est)} (${U.filter(x => x.est).length} dự án)`);
  line.push(`Đã bán ${S.length ? nf(sm(S, 'sold')) + ` (${S.length} dự án)` : '—'} · Còn lại trong rổ ${R.length ? nf(sm(R, 'remAll')) + ` (${R.length} dự án)` : '—'}`);
  if (H.length) line.push(`Đã bàn giao lũy kế ${nf(sm(H, 'handed'))} (${H.length} dự án, không tính là đã bán)`);
  if (soc > 0) line.push(`Gồm ${nf(soc)} căn NOXH`);
  const via = A.filter(x => x.via === 'kids').length; if (via) line.push(`${via} dự án cộng từ phân khu (dự án gốc chưa có dòng riêng)`);
  if (!R.length) line.push('Chưa có số rổ hàng còn lại, không suy diễn');
  if (srcs) line.push('Nguồn: ' + srcs);
  return tile(nf(tot) + ' <span class="rx-u">căn/lô</span>', line.join('<br>'), est > 0 ? ' ' + flag('estimate') : '');
}
const list0 = d => d;
function catBreak(list) {
  if (!list.length) return thin('Dự án theo 5 nhóm', 'Cần: danh mục dự án từ báo cáo thường niên / thuyết minh');
  const w = el('div', 'rx-st-grid'), uncl = list.filter(r => !r.cat).length;
  w.innerHTML = CATS.map(([k, lab, col]) => { const a = list.filter(r => r.cat === k && (k === 'jv' || r.sum)); const l = sumK(a, 'land');
    return `<div style="--c:${col}"><span>${esc(lab)}</span><b>${a.length}</b><em>${fin(l) ? nf(l) + ' ha' : '—'}${k === 'jv' ? ' · không cộng vào tổng' : ''}</em></div>`; }).join('');
  const c = card('Dự án theo 5 nhóm', 'số dự án · ha đất', '', null, 'rx-wide'); c.append(w, el('p', 'rx-foot', `Không cộng quỹ đất "đề xuất" hoặc M&A chưa xong vào quỹ đất thương phẩm; đất nông nghiệp chưa chuyển mục đích không tính vào diện tích kinh doanh.${uncl ? ` ${uncl} dự án chưa phân nhóm (nguồn chưa đủ căn cứ).` : ''}`)); return c;
}

/* ---------- Bản đồ ---------- */
const MSZ = [['land', 'Diện tích đất'], ['units', 'Số căn'], ['gdv', 'Giá trị đã bán']];
const mval = r => (st.msize === 'units' ? r.units : st.msize === 'gdv' ? r.soldVal : r.land);
function mapCard(list) {
  if (!list.length) return thin('Bản đồ dự án ' + esc(st.tk), 'Cần: danh mục dự án có địa chỉ / tọa độ', 'map');
  const regs = [...new Set(list.map(r => r.p.region).filter(Boolean))], segs = [...new Set(list.map(r => r.p.segment).filter(Boolean))];
  const sts = Object.keys(STATUS).filter(k => list.some(r => r.p.status === k));
  const body = `<div class="rx-mapctl"><label>Vùng <select data-rx-f="region"><option value="all">Tất cả</option>${regs.map(r => `<option value="${r}" ${st.region === r ? 'selected' : ''}>${({N: 'Miền Bắc', C: 'Miền Trung', S: 'Miền Nam'})[r] || r}</option>`).join('')}</select></label>
    <label>Trạng thái <select data-rx-f="status"><option value="all">Tất cả</option>${sts.map(k => `<option value="${k}" ${st.status === k ? 'selected' : ''}>${STATUS[k][0]}</option>`).join('')}</select></label>
    <label>Phân khúc <select data-rx-f="seg"><option value="all">Tất cả</option>${segs.map(k => `<option value="${k}" ${st.seg === k ? 'selected' : ''}>${(SEG[k] || [k])[0]}</option>`).join('')}</select></label>
    <span class="rx-mapseg" role="group" aria-label="Kích thước bong bóng">${MSZ.map(([k, t]) => `<button type="button" data-rx-ms="${k}" aria-pressed="${st.msize === k}">${t}</button>`).join('')}</span>
    <span class="rx-mapbtn"><button type="button" data-rx-map="in" aria-label="Phóng to">+</button><button type="button" data-rx-map="out" aria-label="Thu nhỏ">−</button><button type="button" data-rx-map="fit" title="Vừa danh mục">⤢</button><button type="button" data-rx-map="fs" title="Toàn màn hình">⛶</button></span></div>
    <div class="rx-map" role="region" aria-label="Bản đồ dự án ${esc(st.tk)}"><p class="rx-mapmsg">Đang tải bản đồ…</p></div>
    <div class="rx-legend">${Object.entries({selling: STATUS.selling, legal_ready: STATUS.legal_ready, construction: STATUS.construction, legal_pending: STATUS.legal_pending, proposed: STATUS.proposed}).map(([, [t, c]]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}<span><i class="rx-dash"></i>Tọa độ chưa xác minh</span><span>Viền màu theo phân khúc · diện tích vòng tròn ∝ ${esc(MSZ.find(x => x[0] === st.msize)[1].toLowerCase())}</span></div>
    <div class="rx-unplaced"></div>`;
  return card('Bản đồ dự án ' + esc(st.tk), '', body, 'Tọa độ chỉ đặt khi có nguồn; ranh giới tỉnh Natural Earth, 34 tỉnh theo NQ 202/2025/QH15; nền © OpenStreetMap', 'rx-mapcard', 'map');
}
function loadScript(src, integrity) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; if (integrity) { s.integrity = integrity; s.crossOrigin = 'anonymous'; } s.onload = ok; s.onerror = () => no(new Error('load ' + src)); document.head.append(s); }); }
function loadCss() { if ($('link[data-rx-leaf]') || $('link[href*="leaflet"]')) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = LEAF.css; l.integrity = LEAF.cssI; l.crossOrigin = 'anonymous'; l.dataset.rxLeaf = '1'; document.head.append(l); }
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase();
async function drawMap(list) {
  const box = $('.rx-map', root); if (!box) return;
  const pts = filtered(list), unpl = pts.filter(r => !placed(r)), un = $('.rx-unplaced', root);
  if (un) un.innerHTML = unpl.length ? `<details><summary>Chưa định vị: ${unpl.length} dự án chỉ có vị trí theo tỉnh, không đặt pin</summary><ul>${unpl.map(r => `<li>${esc(r.p.name)}${r.p.province ? ' · ' + esc(r.p.province) : ''}</li>`).join('')}</ul></details>` : '';
  try { loadCss(); await Promise.all([window.L ? null : loadScript(LEAF.js, LEAF.jsI), window.KCN_PARKS_GEO ? null : loadScript(GEO_SRC)]); }
  catch (e) { box.innerHTML = '<p class="rx-mapmsg">Không tải được bản đồ; bảng dự án bên dưới vẫn dùng được.</p>'; return; }
  if (!root.contains(box)) return;
  box.innerHTML = ''; const L = window.L, G = window.KCN_PARKS_GEO;
  lmap = L.map(box, {zoomControl: false, minZoom: 4, maxZoom: 14, zoomSnap: 0.25, attributionControl: true});
  lmap.attributionControl.setPrefix('').addAttribution('Ranh giới: Natural Earth · NQ 202/2025/QH15 · © OpenStreetMap');
  const provSet = new Set(unpl.map(r => fold(r.p.province)).filter(Boolean));
  if (G) {
    L.geoJSON({type: 'FeatureCollection', features: G.land.map(f => ({type: 'Feature', properties: {code: f.code}, geometry: {type: 'MultiPolygon', coordinates: f.polys}}))}, {interactive: false, style: f => ({color: '#b8bfcc', weight: 0.7, fillColor: f.properties.code === 'VNM' ? '#fff' : '#eef0f3', fillOpacity: 1})}).addTo(lmap);
    L.geoJSON({type: 'FeatureCollection', features: G.provinces.map(p => ({type: 'Feature', properties: {name: p.name}, geometry: {type: 'MultiPolygon', coordinates: p.polys}}))},
      {style: f => { const on = provSet.has(fold(f.properties.name)); return {color: on ? '#8997D6' : '#c9cfdb', weight: on ? 1 : 0.6, fillColor: on ? '#E6EAFB' : '#f7f8fc', fillOpacity: 1}; },
       onEachFeature: (f, ly) => ly.bindTooltip(esc(f.properties.name) + (provSet.has(fold(f.properties.name)) ? ' · có dự án chỉ định vị theo tỉnh' : ''), {sticky: true, className: 'rx-tip'})}).addTo(lmap);
    Object.values((G.meta || {}).islands || {}).forEach(i => L.marker(i.at, {interactive: false, icon: L.divIcon({className: 'rx-isl', html: esc(i.name), iconSize: null})}).addTo(lmap));
  }
  lay.pts = pts.filter(placed); lay.group = L.layerGroup().addTo(lmap); lay.byId = new Map();
  const fit = () => { if (lay.pts.length) lmap.fitBounds(L.latLngBounds(lay.pts.map(r => [r.p.lat, r.p.lon])).pad(0.35), {maxZoom: 11}); else lmap.fitBounds([[8.3, 102.1], [23.4, 109.6]]); };
  lay.fit = fit; fit(); drawBubbles(); lmap.on('zoomend', drawBubbles);
  new ResizeObserver(() => lmap && lmap.invalidateSize()).observe(box);
}
const colorOf = r => r.p.category === 'legal_ready' && r.p.status !== 'selling' ? C.blue : (STATUS[r.p.status] || [, C.grey])[1];
function drawBubbles() {
  const L = window.L; if (!lmap || !L) return;
  lay.group.clearLayers(); lay.byId.clear();
  const maxC = Math.max(1, ...lay.pts.map(r => mval(r) || 0)), rad = v => fin(v) && v > 0 ? 6 + 22 * Math.sqrt(v / maxC) : 6;
  const items = lay.pts.map(r => ({r, xy: lmap.latLngToLayerPoint([r.p.lat, r.p.lon]), rr: rad(mval(r))})), used = new Set(), cls = [];
  items.forEach((a, i) => { if (used.has(i)) return; const cl = [a]; used.add(i); items.forEach((b, j) => { if (!used.has(j) && a.xy.distanceTo(b.xy) < Math.max(18, (a.rr + b.rr) * 0.7)) { cl.push(b); used.add(j); } }); cls.push(cl); });
  cls.forEach(cl => {
    if (cl.length === 1) {
      const {r, rr} = cl[0], unv = r.p.coord_status !== 'verified', seg = (SEG[r.p.segment] || SEG.unknown)[1];
      const m = L.circleMarker([r.p.lat, r.p.lon], {radius: rr, color: unv ? C.ink : seg, weight: unv ? 1.5 : 2.2, dashArray: unv ? '3 3' : null, fillColor: colorOf(r), fillOpacity: fin(mval(r)) ? 0.78 : 0.25});
      m.bindPopup(popup(r), {maxWidth: 330, className: 'rx-pop'}); m.bindTooltip(esc(r.p.name), {direction: 'top', className: 'rx-tip'});
      m.on('mouseover', () => hilite(r.p.project_id)); m.on('mouseout', () => hilite(null)); m.on('click', () => hilite(r.p.project_id, true)); m.addTo(lay.group); lay.byId.set(r.p.project_id, m);
    } else {
      const lat = cl.reduce((a, b) => a + b.r.p.lat, 0) / cl.length, lon = cl.reduce((a, b) => a + b.r.p.lon, 0) / cl.length, tot = cl.reduce((a, b) => a + (mval(b.r) || 0), 0);
      const m = L.marker([lat, lon], {icon: L.divIcon({className: 'rx-cl', html: `<span style="--s:${Math.round(Math.max(28, rad(tot) * 1.4))}px">${cl.length}</span>`, iconSize: null})});
      m.bindTooltip(cl.map(x => esc(x.r.p.name)).join('<br>'), {direction: 'top', className: 'rx-tip'}); m.on('click', () => lmap.fitBounds(L.latLngBounds(cl.map(x => [x.r.p.lat, x.r.p.lon])).pad(0.6), {maxZoom: 13}));
      m.addTo(lay.group); cl.forEach(x => lay.byId.set(x.r.p.project_id, m));
    }
  });
  if (st.hi) hilite(st.hi);
}
function popup(r) {
  const p = r.p, s = r.s, row = (l, v) => `<tr><th>${l}</th><td>${v}</td></tr>`;
  return `<b>${esc(p.name)}</b><div class="rx-pop-sub">${esc(p.province || p.locality || '')}${p.province_old && p.province_old !== p.province ? ` (trước 01/07/2025: ${esc(p.province_old)}${p.district_old ? ', ' + esc(p.district_old) : ''})` : ''}</div>
    <table>${row('Chủ đầu tư', `${esc(r.o.entity || '')}${fin(r.o.interest_pct) ? ' · ' + nf(r.o.interest_pct, 1) + '%' : ''} <small>${esc(REL[r.o.relation] || '')}</small>`)}${row('Diện tích đất', fin(p.land_ha) ? nf(p.land_ha, 1) + ' ha' : '—')}${row('Số căn', fin(p.units_total) ? nf(p.units_total) : '—')}
    ${row('Đã mở bán', fin(s.units_launched) ? nf(s.units_launched) : '—')}${row('Đã bán', fin(s.units_sold) ? nf(s.units_sold) : '—')}${row('Hấp thụ', pf(r.absorb))}${row('Giá bán bình quân', fin(s.asp_mn_m2) ? nf(s.asp_mn_m2, 1) + ' triệu đồng/m²' : '—')}
    ${row('Pháp lý', esc((STATUS[p.status] || [p.status_raw || '—'])[0]))}${row('Bàn giao dự kiến', p.handover_expected_year || '—')}${row('Kỳ dữ liệu', s.period ? esc(PL(s.period)) + (s.source_id ? ' · ' + srcA(s.source_id, 'nguồn') : '') : '—')}</table>
    ${p.coord_status !== 'verified' ? '<div class="rx-warn">Tọa độ chưa xác minh</div>' : ''}`;
}

/* ---------- Cơ cấu theo dự án ---------- */
const UNITS = [['units', 'Số căn', 'căn'], ['nsa', 'NSA (m²)', 'm²'], ['gdv', 'Giá trị (tỷ đồng)', 'tỷ đồng']];
function barCard(list) {
  const u = st.unit, L = filtered(list).filter(r => r.sum || r.cat === 'jv');
  const segs = u === 'units' ? [['Đã bán', r => r.sold, C.blue], ['Đã mở bán chưa bán', r => r.rem, C.teal], ['Chưa mở bán', r => r.unl, '#D9DEF4']]
    : u === 'nsa' ? [['Đã bán (NSA)', r => r.soldNsa, C.blue], ['Chưa bán (gồm chưa mở bán)', r => (fin(r.nsa) && fin(r.soldNsa) ? Math.max(0, r.nsa - r.soldNsa) : null), '#D9DEF4']]
    : [['Giá trị đã bán', r => r.soldVal, C.blue]];
  const data = L.filter(r => segs.some(([, f]) => fin(f(r)))).sort((a, b) => segs.reduce((s, [, f]) => s + (f(b) || 0), 0) - segs.reduce((s, [, f]) => s + (f(a) || 0), 0));
  const tog = `<div class="rx-mapctl"><span class="rx-seg" role="group" aria-label="Đơn vị">${UNITS.map(([k, t]) => `<button type="button" data-rx-unit="${k}" aria-pressed="${u === k}">${t}</button>`).join('')}</span></div><div class="rx-plot rx-tall"><canvas></canvas></div>`;
  const c = card('Cơ cấu bán hàng theo dự án', UNITS.find(x => x[0] === u)[2] + (st.basis === 'owner' ? ', theo tỷ lệ lợi ích' : ''), tog, null, 'rx-barcard', 'breakdown');
  const plot = $('.rx-plot', c);
  if (!data.length) { const tc = thin('Cơ cấu bán hàng theo dự án', 'Cần: số đã bán / đã mở bán cấp dự án', 'breakdown', `<span class="rx-seg" role="group" aria-label="Đơn vị">${UNITS.map(([k, t]) => `<button type="button" data-rx-unit="${k}" aria-pressed="${u === k}">${t}</button>`).join('')}</span>`); tc.classList.add('rx-barcard'); return tc; }
  plot.style.height = Math.max(260, data.length * 28 + 70) + 'px';
  later(c, cv => new Chart(cv, {type: 'bar', data: {labels: data.map(r => r.p.name), datasets: segs.map(([lab, f, col]) => ({label: lab, data: data.map(r => f(r)), backgroundColor: col, stack: 's'}))},
    options: {indexAxis: 'y', maintainAspectRatio: false, animation: false, onHover: (e, a) => hilite(a.length ? data[a[0].index].p.project_id : null), onClick: (e, a) => a.length && hilite(data[a[0].index].p.project_id, true),
      plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {filter: t => fin(t.raw), callbacks: {label: t => `${t.dataset.label}: ${nf(t.raw, u === 'gdv' ? 1 : 0)}`, afterBody: it => { const r = data[it[0].dataIndex]; return [`Hấp thụ: ${pf(r.absorb)}`, `Kỳ: ${PL(r.s.period)}`]; }}}},
      scales: {x: {stacked: true, grid: {color: '#EEF0F6'}, ticks: {font: {size: 11}}}, y: {stacked: true, ticks: {font: {size: 11}, color: C.ink}}}}}), data.map(r => r.p.project_id));
  return c;
}

/* ---------- Danh mục sản phẩm theo loại ---------- */
const PUSEG = () => `<span class="rx-seg" role="group" aria-label="Chế độ xem sản phẩm">${PU.map(([k, t]) => `<button type="button" data-rx-pu="${k}" aria-pressed="${st.pu === k}">${t}</button>`).join('')}</span>`;
function productCard(list) {
  const P = prodMap(list), L = filtered(list).filter(r => (r.sum || r.cat === 'jv') && P.get(r.p.project_id));
  const hasSt = L.some(r => { const x = P.get(r.p.project_id); return fin(x.sold) || fin(x.remAll) || fin(x.unl); });
  if (st.pu === 'status' && !hasSt) st.pu = 'units';
  const mode = st.pu, TY = Object.keys(PT).filter(t => L.some(r => P.get(r.p.project_id).types.has(t) || (t === 'total' && !P.get(r.p.project_id).types.size)));
  const tyv = (x, t, k) => t === 'total' ? (x.types.size ? null : (k === 'nsa' ? x.nsa : x.units)) : ((x.types.get(t) || {})[k] ?? null);
  const own = x => x.w != null; void own;
  const scaleOf = r => (st.basis === 'owner' && fin(r.w) ? r.w : 1);
  const segs = mode === 'status' ? [['Đã bán (HĐMB/đặt cọc)', x => x.sold, C.blue], ['Còn lại, đã mở bán', x => (fin(x.rem) ? x.rem : null), C.teal], ['Chưa mở bán', x => x.unl, '#D9DEF4'], ['Còn lại (tổng − đã bán)', x => (!fin(x.rem) && !fin(x.unl) && fin(x.remAll) ? x.remAll : null), '#8997D6']]
    : TY.map(t => [PT[t][0], (x, r) => { const v = tyv(x, t, mode === 'nsa' ? 'nsa' : 'units'); return fin(v) ? v * scaleOf(r) : null; }, PT[t][1]]);
  const data = L.filter(r => segs.some(([, f]) => fin(f(P.get(r.p.project_id), r)))).sort((a, b) => segs.reduce((s, [, f]) => s + (f(P.get(b.p.project_id), b) || 0), 0) - segs.reduce((s, [, f]) => s + (f(P.get(a.p.project_id), a) || 0), 0));
  const head = card('Danh mục sản phẩm theo loại', (mode === 'nsa' ? 'm² NSA' : 'căn / lô') + (mode === 'status' ? ', đã bán / còn lại / chưa mở bán' : ', theo quy hoạch') + (st.basis === 'owner' ? ', theo tỷ lệ lợi ích' : ''), '', null, 'rx-wide rx-prodcard', 'products');
  if (!L.length || !data.length) { const tc = thin('Danh mục sản phẩm theo loại', !L.length ? 'Cần: quy mô sản phẩm theo loại (căn hộ, thấp tầng, biệt thự, NOXH…) từ BCTN, cáo bạch, báo cáo CTCK' : `Cần: số liệu ${mode === 'nsa' ? 'diện tích NSA' : 'đã bán / còn lại'} theo loại sản phẩm`, 'products', L.length ? PUSEG() : ''); tc.classList.add('rx-prodcard'); return tc; }
  head.insertAdjacentHTML('beforeend', `<div class="rx-mapctl">${PUSEG()}</div><div class="rx-plot rx-tall"><canvas></canvas></div>`);
  const plot = $('.rx-plot', head); plot.style.height = Math.max(240, data.length * 30 + 80) + 'px';
  const n = L.length, est = data.filter(r => P.get(r.p.project_id).est).length, noRem = mode === 'status' ? '' : ' Số đã bán / còn lại chưa đủ để vẽ chung; xem chế độ "Đã bán / Còn lại" khi có.';
  head.append(el('p', 'rx-foot', `${data.length}/${n} dự án có số ở chế độ này. Mỗi dự án dùng nhóm dòng mới nhất theo kỳ rồi ngày công bố; dòng kỳ/phạm vi khác chỉ hiện trong bảng con của dự án, không cộng. Phân khu con không cộng chồng với dự án gốc; dự án chỉ hồ sơ / lịch sử không đưa vào. Quy mô quy hoạch dài hạn rất lớn không phải rổ hàng sơ cấp.${est ? ` ${est} dự án là số estimate (CTCK/nguồn thứ cấp), di chuột để xem kỳ và nguồn.` : ''}${mode === 'status' ? ' "Đã bàn giao" không tính là đã bán.' : noRem}`));
  later(head, cv => new Chart(cv, {type: 'bar', data: {labels: data.map(r => r.p.name + (r.sum ? '' : ' (LD-LK)')), datasets: segs.map(([lab, f, col]) => ({label: lab, data: data.map(r => f(P.get(r.p.project_id), r)), backgroundColor: col, stack: 's'}))},
    options: {indexAxis: 'y', maintainAspectRatio: false, animation: false, onHover: (e, a) => hilite(a.length ? data[a[0].index].p.project_id : null), onClick: (e, a) => a.length && hilite(data[a[0].index].p.project_id, true),
      plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {filter: t => fin(t.raw), callbacks: {label: t => `${t.dataset.label}: ${nf(t.raw)}${mode === 'nsa' ? ' m²' : ''}`,
        afterBody: it => { const x = P.get(data[it[0].dataIndex].p.project_id); return [`Kỳ: ${PL(x.period)}${x.est ? ' (estimate)' : ''}`, `Nguồn: ${(srcOf(x.source_id) || {}).title || x.source_id || '—'}`, x.others ? `${x.others} dòng kỳ/phạm vi khác không cộng` : null].filter(Boolean); }}}},
      scales: {x: {stacked: true, grid: {color: '#EEF0F6'}, ticks: {font: {size: 11}}}, y: {stacked: true, ticks: {font: {size: 11}, color: C.ink}}}}}), data.map(r => r.p.project_id));
  return head;
}
// Bảng con theo loại sản phẩm trong dòng mở rộng của dự án (gồm cả phân khu con, đánh dấu dòng nào đang dùng).
function prodDetail(r) {
  const I = index(), id = r.p.project_id, kids = I.kids.get(id) || [], ids = [id, ...kids.map(k => k.project_id)], used = new Set(); const g = pgroupTop(r.p); if (g) g.rows.forEach(x => used.add(x));
  const nm = pid => (I.prj.get(pid) || {}).name || pid, rs = ids.flatMap(pid => (I.pp.get(pid) || []).map(x => ({x, pid}))).sort((a, b) => pk(b.x.period) - pk(a.x.period) || String(b.x.published || '').localeCompare(String(a.x.published || '')) || (a.x.product_type === 'total' ? -1 : 0) - (b.x.product_type === 'total' ? -1 : 0));
  if (!rs.length) return '<p>Chưa có số sản phẩm theo loại — chưa có số công bố.</p>';
  const num = (v, d = 0) => (fin(v) ? nf(v, d) : NA), rem = x => (fin(x.units_remaining) || fin(x.units_unlaunched) ? num((x.units_remaining || 0) + (x.units_unlaunched || 0)) : NA);
  const body = rs.map(({x, pid}) => { const on = used.has(x), t = PT[x.product_type] || [x.product_type];
    return `<tr class="${on ? '' : 'rx-pold'}"><td>${esc(x.product_label || t[0])}${pid !== id ? ` <span class="rx-chip">${esc(nm(pid))}</span>` : ''}<small class="rx-old">${esc(t[0])}${on ? '' : ' · kỳ/phạm vi khác, không cộng'}</small></td><td class="kc-num">${num(x.units_total)}</td>
      <td class="kc-num">${fin(x.units_sold) ? nf(x.units_sold) : NA}${fin(x.units_sold) && x.sale_basis ? `<small class="rx-old">${esc(SB[x.sale_basis] || x.sale_basis)}</small>` : ''}</td><td class="kc-num">${rem(x)}</td><td class="kc-num">${num(x.nsa_m2)}</td><td class="kc-num">${num(x.avg_price_mn_m2, 1)}</td>
      <td>${esc(PL(x.period))}${x.data_type !== 'actual' ? ' ' + flag(x.data_type) : ''}</td><td>${x.source_id ? srcA(x.source_id) : ''}${x.page ? `<small class="rx-old">${esc(x.page)}</small>` : ''}${x.quote ? `<details><summary>Trích</summary><q>${esc(x.quote)}</q></details>` : ''}${x.note ? `<small class="rx-old">${esc(x.note)}</small>` : ''}</td></tr>`; }).join('');
  return `<p><b>Sản phẩm theo loại</b> <small class="rx-old">${g ? `Đang dùng: ${esc(PL(g.period))}${g.via === 'kids' ? ' · cộng từ phân khu ' + esc(g.kids.join(', ')) : ''}${g.mism ? ` · cảnh báo: các loại cộng ${nf(g.mism)} khác tổng nguồn nêu` : ''}` : ''}</small></p>
    <div class="tbl-wrap rx-scroll"><table class="rx-tbl rx-prodtbl"><thead><tr><th>Loại sản phẩm</th><th>Số căn</th><th>Đã bán</th><th>Còn lại</th><th>NSA (m²)</th><th>Giá (tr.đ/m²)</th><th>Kỳ</th><th>Nguồn</th></tr></thead><tbody>${body}</tbody></table></div>`;
}

/* ---------- Bảng dự án ---------- */
const COLS = [['name', 'Dự án'], ['province', 'Địa phương'], ['entity', 'Chủ đầu tư'], ['interest', 'Sở hữu'], ['segment', 'Phân khúc'], ['land', 'Đất (ha)'], ['units', 'Số căn'], ['nsa', 'NSA (m²)'], ['launched', 'Đã mở bán'], ['sold', 'Đã bán'],
  ['absorb', 'Hấp thụ'], ['asp', 'ASP (tr.đ/m²)'], ['unb', 'DS chưa ghi nhận (tỷ)'], ['handYear', 'Bàn giao DK'], ['status', 'Pháp lý'], ['period', 'Kỳ']];
const val = (r, k) => ({name: r.p.name, province: r.p.province, entity: r.o.entity, interest: r.interest, segment: (SEG[r.p.segment] || [''])[0], land: r.land, units: r.units, nsa: r.nsa, launched: r.launched, sold: r.sold, absorb: r.absorb, asp: r.asp, unb: r.unb, handYear: r.handYear,
  status: (STATUS[r.p.status] || [r.p.status_raw])[0], period: pk(r.s.period)})[k];
function tableCard(list) {
  if (!list.length) return thin('Bảng dự án ' + esc(st.tk), 'Cần: danh mục dự án từ báo cáo thường niên / thuyết minh', 'projects');
  const L = filtered(list).slice().sort((a, b) => { const x = val(a, st.sort), y = val(b, st.sort); if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y, 'vi') : x - y) * st.dir; });
  const txt = ['name', 'province', 'entity', 'segment', 'status'];
  const cell = (r, k) => { const v = val(r, k), id = r.p.project_id;
    if (k === 'name') return `<button type="button" class="rx-exp" data-rx-open="${esc(id)}" aria-expanded="${st.open.has(id)}">${st.open.has(id) ? '▾' : '▸'}</button> ${esc(v)}${r.sum ? '' : ` <span class="rx-chip">${esc(REL[r.o.relation] || r.o.relation)}</span>`}`;
    if (k === 'province') return esc(v || r.p.locality || '') + (r.p.province_old && r.p.province_old !== v ? `<small class="rx-old">trước: ${esc(r.p.province_old)}</small>` : '');
    if (k === 'interest') return fin(v) ? nf(v, 1) + '%' : NA; if (k === 'absorb') return fin(v) ? pf(v) : NA; if (k === 'period') return r.s.period ? esc(PL(r.s.period)) + (r.s.data_type && r.s.data_type !== 'actual' ? ' ' + flag(r.s.data_type) : '') : NA;
    if (k === 'status') return `<span class="rx-st" style="--c:${colorOf(r)}">${esc(v || '—')}</span>`; if (k === 'handYear') return v || NA; if (txt.includes(k)) return esc(v || '') || NA;
    return fin(v) ? nf(v, k === 'asp' || k === 'land' ? 1 : 0) : NA; };
  const head = COLS.map(([k, t]) => `<th><button type="button" data-rx-sort="${k}" aria-sort="${st.sort === k ? (st.dir > 0 ? 'ascending' : 'descending') : 'none'}">${t}${st.sort === k ? (st.dir > 0 ? ' ▲' : ' ▼') : ''}</button></th>`).join('');
  const body = L.map(r => `<tr data-rx-pid="${esc(r.p.project_id)}">${COLS.map(([k]) => `<td class="${txt.includes(k) ? '' : 'kc-num'}">${cell(r, k)}</td>`).join('')}</tr>${st.open.has(r.p.project_id) ? `<tr class="rx-detail"><td colspan="${COLS.length}">${detail(r)}</td></tr>` : ''}`).join('');
  const S = L.filter(r => r.sum), tf = k => (fin(sumK(S, k)) ? nf(sumK(S, k), k === 'land' ? 1 : 0) : NA);
  const tot = `<tr class="rx-tot"><td>Tổng (direct/subsidiary)</td><td></td><td></td><td></td><td></td><td class="kc-num">${tf('land')}</td><td class="kc-num">${tf('units')}</td><td class="kc-num">${tf('nsa')}</td><td class="kc-num">${tf('launched')}</td><td class="kc-num">${tf('sold')}</td><td></td><td></td><td class="kc-num">${tf('unb')}</td><td></td><td></td><td></td></tr>`;
  const html = `<div class="rx-tblbar"><input type="search" data-rx-q placeholder="Tìm dự án, tỉnh, chủ đầu tư…" value="${esc(st.q)}" aria-label="Tìm dự án"><span>${L.length} dự án</span></div>
    <div class="tbl-wrap rx-scroll"><table class="rx-tbl rx-proj"><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${COLS.length}" class="kc-gap">Chưa có dự án trong cơ sở dữ liệu cho ${esc(st.tk)} — chưa có số công bố.</td></tr>`}</tbody>${L.length ? `<tfoot>${tot}</tfoot>` : ''}</table></div>
    <p class="rx-foot">"—": chưa có số công bố. Hấp thụ = đã bán ÷ đã mở bán. Dòng LD-LK/BCC/đứng tên hộ hiển thị riêng và không cộng vào tổng.${st.basis === 'owner' ? ' Đang xem theo tỷ lệ lợi ích: dự án chưa rõ tỷ lệ để trống.' : ''}</p>`;
  return card('Bảng dự án ' + esc(st.tk), '', html, null, 'rx-wide', 'projects');
}
function detail(r) {
  const I = index(), id = r.p.project_id, ss = (I.snap.get(id) || []).slice().sort((a, b) => pk(b.period) - pk(a.period)), ms = I.mile.get(id) || [], kids = I.kids.get(id) || [];
  const sn = ss.map(x => `<tr><td>${esc(PL(x.period))}</td><td>${esc(x.definition || '')}</td>${['units_launched', 'units_sold', 'units_remaining', 'units_unlaunched', 'sold_value_bn', 'asp_mn_m2', 'unbilled_bn', 'handed_over_units'].map(k => `<td class="kc-num">${fin(x[k]) ? nf(x[k], k === 'asp_mn_m2' ? 1 : 0) : NA}</td>`).join('')}<td>${esc(DT[x.data_type] || '')}${x.sale_basis ? ' · ' + esc(SB[x.sale_basis] || x.sale_basis) : ''}</td><td>${x.source_id ? srcA(x.source_id) : ''}${x.page ? ' · tr.' + esc(x.page) : ''}${x.quote ? `<details><summary>Trích</summary><q>${esc(x.quote)}</q></details>` : ''}${x.note ? `<small class="rx-old">${esc(x.note)}</small>` : ''}</td></tr>`).join('');
  const mi = ms.map(m => `<li><b>${esc((MILE.find(x => x[0] === m.milestone) || [, m.milestone])[1])}</b> ${esc(m.date || (m.expected_year ? 'dự kiến ' + m.expected_year : ''))} ${mileMark(m.status)}${m.doc_no ? ' · ' + esc(m.doc_no) : ''}${m.source_id ? ' · ' + srcA(m.source_id, 'nguồn') : ''}</li>`).join('');
  const lim = [r.p.note, r.p.coord_status !== 'verified' ? (r.p.coord_status === 'missing' ? 'Chưa có tọa độ xác minh, không đặt pin' : 'Tọa độ chưa xác minh' + (r.p.coord_note ? ': ' + r.p.coord_note : '')) : null, r.p.status_raw ? 'Nhãn gốc của nguồn: ' + r.p.status_raw : null].filter(Boolean);
  return `<div class="rx-det"><p><b>Quan hệ sở hữu:</b> ${(I.own.get(st.tk) || []).filter(o => o.project_id === id).map(o => `${esc(REL[o.relation] || o.relation)}${fin(o.interest_pct) ? ' ' + nf(o.interest_pct, 1) + '%' : ''}${o.entity ? ' (' + esc(o.entity) + ')' : ''}`).join('; ') || '—'}</p>
    ${kids.length ? `<p><b>Phân khu / giai đoạn (không tính vào bộ đếm):</b> ${kids.map(k => esc(k.name)).join(', ')}</p>` : ''}
    ${prodDetail(r)}
    ${lim.length ? `<p class="rx-warn">${lim.map(esc).join(' · ')}</p>` : ''}
    ${sn ? `<div class="tbl-wrap"><table class="rx-tbl"><thead><tr><th>Kỳ</th><th>Định nghĩa</th><th>Đã mở bán</th><th>Đã bán</th><th>Mở bán chưa bán</th><th>Chưa mở bán</th><th>Giá trị bán (tỷ)</th><th>ASP</th><th>DS chưa ghi nhận</th><th>Bàn giao</th><th>Loại số</th><th>Nguồn</th></tr></thead><tbody>${sn}</tbody></table></div>` : '<p>Chưa có snapshot hàng tồn / bán hàng — chưa có số công bố.</p>'}
    ${mi ? `<ul class="rx-miles">${mi}</ul>` : '<p>Chưa có mốc pháp lý.</p>'}</div>`;
}
const mileMark = s => ({done: '●', in_progress: '◐', planned: '○', blocked: '✕'})[s] || '·';

/* ---------- Cross-highlight ---------- */
function hilite(pid, pin) {
  if (pin) st.hi = st.hi === pid ? null : pid; const on = pid || st.hi;
  $$('tr[data-rx-pid]', root).forEach(tr => tr.classList.toggle('rx-on', tr.dataset.rxPid === on));
  if (lay.byId) lay.byId.forEach((m, id) => { if (m.setStyle) m.setStyle({weight: id === on ? 3.5 : 1.5, color: id === on ? C.yellow : (m.options.dashArray ? C.ink : m.options.color)}); });
  charts.forEach(ch => { const ids = ch._rxIds; if (!ids) return; const i = ids.indexOf(on); ch.setActiveElements(i >= 0 ? ch.data.datasets.map((d, k) => ({datasetIndex: k, index: i})).filter(a => fin(ch.data.datasets[a.datasetIndex].data[i])) : []); ch.update('none'); });
  if (pin && on) { const m = lay.byId && lay.byId.get(on); if (m && lmap && m.getLatLng) { lmap.panTo(m.getLatLng()); if (m.openPopup) m.openPopup(); } }
}

/* ---------- Pipeline và pháp lý ---------- */
function pipelineBlock(list) {
  const R = (index().sales.get(st.tk) || []).filter(r => r.metric === 'launch_units' && r.data_type === 'forecast' && fin(r.value) && /^20(2[6-9]|30)$/.test(r.period));
  const yrs = ['2026', '2027', '2028', '2029', '2030'], pids = [...new Set(R.map(r => r.project_id || ''))];
  if (!R.length) return thin(`Pipeline mở bán 2026–2030 ${flag('forecast')}`, 'Cần: kế hoạch mở bán từ ĐHCĐ / báo cáo CTCK', 'pipeline');
  const c = card(`Pipeline mở bán 2026–2030 ${flag('forecast')}`, 'căn, theo kế hoạch đã công bố', '<div class="rx-plot"><canvas></canvas></div>', srcList(R.map(r => r.source_id)), 'rx-wide', 'pipeline');
  const name = pid => pid ? ((index().prj.get(pid) || {}).name || pid) : 'Toàn công ty';
  later(c, cv => new Chart(cv, {type: 'bar', data: {labels: yrs, datasets: pids.map((pid, i) => ({label: name(pid), data: yrs.map(y => { const r = R.find(x => x.period === y && (x.project_id || '') === pid); return r ? r.value : null; }), backgroundColor: STACK[i % STACK.length], stack: 's'}))},
    options: {maintainAspectRatio: false, animation: false, plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {filter: t => fin(t.raw), callbacks: {label: t => `${t.dataset.label}: ${nf(t.raw)} căn (kế hoạch)`}}}, scales: {x: {stacked: true}, y: {stacked: true, grid: {color: '#EEF0F6'}}}}}));
  return c;
}
function legalBlock(list) {
  const I = index(), P = list.filter(r => (I.mile.get(r.p.project_id) || []).length);
  if (!P.length) return thin('Tiến độ pháp lý theo dự án', 'Cần: mốc pháp lý từ thuyết minh BCTC / công bố thông tin', 'legal');
  const c = card('Tiến độ pháp lý theo dự án', '', '', null, 'rx-wide', 'legal');
  const dot = (r, k) => { const m = (I.mile.get(r.p.project_id) || []).filter(x => x.milestone === k).pop(); if (!m) return '<td class="rx-mdot rx-m0" title="Chưa có thông tin">·</td>';
    return `<td class="rx-mdot rx-m-${esc(m.status)}" title="${esc([m.date || (m.expected_year ? 'dự kiến ' + m.expected_year : ''), m.doc_no, m.note].filter(Boolean).join(' · '))}">${mileMark(m.status)}${m.doc_no ? `<small>${esc(m.doc_no)}</small>` : ''}${m.source_id && srcOf(m.source_id) && srcOf(m.source_id).url ? `<small>${srcA(m.source_id, 'link')}</small>` : ''}</td>`; };
  c.insertAdjacentHTML('beforeend', `<div class="tbl-wrap rx-scroll"><table class="rx-tbl rx-prog"><thead><tr><th>Dự án</th>${MILE.map(([, l]) => `<th>${l}</th>`).join('')}</tr></thead><tbody>${P.map(r => `<tr data-rx-pid="${esc(r.p.project_id)}"><td>${esc(r.p.name)}</td>${MILE.map(([k]) => dot(r, k)).join('')}</tr>`).join('')}</tbody></table></div><p class="rx-foot">● xong · ◐ đang làm · ○ kế hoạch · ✕ bị chặn · rê chuột để xem ngày, số văn bản.</p>`);
  return c;
}

/* ---------- Doanh số và vận hành ---------- */
function opsBlock() {
  const R = (index().sales.get(st.tk) || []).filter(r => fin(r.value) && r.data_type !== 'forecast'), w = el('div', 'kc-grid rx-two'), miss = [], box = el('div'); box.dataset.rxBlock = 'operations';
  const series = m => { const a = R.filter(r => r.metric === m), co = a.filter(r => !r.project_id); return co.length ? co : a; };
  OPS.forEach(([m, lab, unit, type, m2]) => {
    const pts = series(m); if (!pts.length) { miss.push(lab); return; }
    const key = r => r.period + '|' + (r.basis || 'Q'), per = [...new Set(pts.map(key))].sort((a, b) => pk(a.split('|')[0]) - pk(b.split('|')[0]) || a.localeCompare(b)), projs = [...new Set(pts.map(r => r.project_id || ''))];
    const mult = m === 'absorption' ? 100 : 1, nm = pid => pid ? (index().prj.get(pid) || {}).name || pid : 'Toàn công ty';
    const find = (rows, k, pid) => rows.find(r => key(r) === k && (r.project_id || '') === pid);
    const sets = projs.map((pid, i) => ({type, label: nm(pid), data: per.map(k => { const r = find(pts, k, pid); return r ? r.value * mult : null; }), backgroundColor: projs.length === 1 ? C.blue : STACK[i % STACK.length], borderColor: projs.length === 1 ? C.blue : STACK[i % STACK.length],
      stack: type === 'bar' && projs.length > 1 ? 's' : undefined, pointRadius: 3, spanGaps: false, kxMeta: per.map(k => find(pts, k, pid))}));
    let y1 = false; const p2 = m2 ? series(m2) : [];
    if (p2.length && projs.length === 1) { y1 = true; sets.push({type: 'line', label: (OPS.find(o => o[0] === m2) || [, m2])[1], yAxisID: 'y1', data: per.map(k => { const r = find(p2, k, projs[0]); return r ? r.value : null; }), borderColor: C.purple, backgroundColor: C.purple, pointRadius: 3, spanGaps: false, kxMeta: per.map(k => find(p2, k, projs[0]))}); }
    const c = card(lab, unit, '<div class="rx-plot"><canvas></canvas></div>', srcList(pts.map(r => r.source_id)));
    later(c, cv => new Chart(cv, {data: {labels: per.map(k => { const [p, b] = k.split('|'); return PL(p, b); }), datasets: sets},
      options: {maintainAspectRatio: false, animation: false, plugins: {legend: {display: sets.length > 1, position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {filter: t => fin(t.raw), callbacks: {label: t => `${t.dataset.label}: ${nf(t.raw, m === 'asp_mn_m2' || m === 'absorption' ? 1 : 0)}${m === 'absorption' ? '%' : ''}`,
        afterLabel: t => { const o = (t.dataset.kxMeta || [])[t.dataIndex]; return o ? [DT[o.data_type] || o.data_type, o.sale_basis ? SB[o.sale_basis] : null, o.note].filter(Boolean) : []; }}}},
        scales: {x: {stacked: type === 'bar' && projs.length > 1, ticks: {maxRotation: 0, autoSkip: true, font: {size: 11}}}, y: {stacked: type === 'bar' && projs.length > 1, beginAtZero: m !== 'asp_mn_m2', grid: {color: '#EEF0F6'}}, ...(y1 ? {y1: {position: 'right', grid: {display: false}}} : {})}}}));
    w.append(c);
  });
  if (w.children.length) box.append(w);
  if (miss.length && w.children.length) { const row = el('div', 'rx-thinrow'); miss.forEach(m => row.append(thin(esc(m), ''))); box.append(row); }
  box.append(el('p', 'rx-foot', miss.length ? `Presales (đặt cọc, HĐMB) không phải doanh thu; số bulk sale ghi chú trong tooltip.` : 'Presales (đặt cọc, HĐMB) không phải doanh thu; số bulk sale ghi chú trong tooltip.'));
  if (!w.children.length) return thin('Doanh số và vận hành theo quý', 'Cần: báo cáo kết quả kinh doanh / bản tin nhà đầu tư', 'operations');
  return box;
}

/* ---------- Tài chính ---------- */
function finRows() {
  const all = (index().fin.get(st.tk) || []).slice().sort((a, b) => pk(a.period) - pk(b.period));
  return {all, q: all.filter(r => (r.basis || 'Q') === 'Q'), ytd: all.filter(r => r.basis === 'YTD'), fy: all.filter(r => r.basis === 'FY')};
}
const ttm = (arr, k, i) => { if (i < 3) return null; const s = arr.slice(i - 3, i + 1).map(r => r[k]); return s.every(fin) ? s.reduce((a, b) => a + b, 0) : null; };
function mkChart(title, unit, labels, sets, opt = {}) {
  if (!sets.some(s => s.data.some(fin))) return thin(title, opt.hint || '');
  const c = card(title, unit, '<div class="rx-plot"><canvas></canvas></div>', opt.src || null);
  later(c, cv => new Chart(cv, {data: {labels, datasets: sets}, options: {maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false},
    plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {filter: t => fin(t.raw), callbacks: {label: t => `${t.dataset.label}: ${opt.pct ? pf(t.raw) : opt.x ? xf(t.raw) : nf(t.raw, opt.d || 0)}`}}},
    scales: {x: {stacked: !!opt.stacked, ticks: {maxRotation: 0, autoSkip: true, font: {size: 11}}}, y: {stacked: !!opt.stacked, grid: {color: '#EEF0F6'}, ticks: {callback: (v, i, ticks) => (opt.pct ? nf(v * 100) + '%' : nf(v, opt.x ? axd(ticks) : 0))}}, ...(opt.y1 ? {y1: {position: 'right', grid: {display: false}, ticks: {callback: v => (opt.y1x ? nf(v, 1) + 'x' : pf(v, 0))}}} : {})}}}));
  return c;
}
const bar = (label, data, color, extra = {}) => ({type: 'bar', label, data, backgroundColor: color, borderColor: color, ...extra});
const line = (label, data, color, extra = {}) => ({type: 'line', label, data, borderColor: color, backgroundColor: color, pointRadius: 0, borderWidth: 2, spanGaps: false, ...extra});
function finBlock() {
  const box = el('div'); box.dataset.rxBlock = 'financials';
  const F = finRows(), Q = F.q.filter(r => r.period >= '2020-Q1'), srcs = srcList(F.all.map(r => r.source_id), 2);
  if (!F.q.length) return thin('Tài chính', 'Cần: BCTC quý (hợp nhất)', 'financials');
  const n = F.q.length - 1, last = F.q[n], yr = last.period.slice(0, 4), ytd = F.ytd.find(r => r.period === last.period) || null;
  const flows = [['revenue_bn', 'Doanh thu thuần'], ['gross_profit_bn', 'Lợi nhuận gộp'], ['npat_parent_bn', 'LNST cổ đông mẹ']];
  const g = (k, i) => (F.q[i] ? F.q[i][k] : null), div = (a, b) => (fin(a) && fin(b) && b !== 0 ? a / b : null);
  const row = (l, a, f = v => nf(v)) => `<tr><th>${l}</th>${a.map(v => `<td class="kc-num">${fin(v) ? f(v) : NA}</td>`).join('')}</tr>`;
  const T3 = k => ttm(F.q, k, n), Y3 = k => (ytd ? ytd[k] : null);
  const debt = (fin(last.debt_bank_bn) || fin(last.debt_bond_bn)) ? (last.debt_bank_bn || 0) + (last.debt_bond_bn || 0) : null, cash = last.cash_bn;
  const snap = `<div class="tbl-wrap"><table class="rx-tbl rx-snap"><thead><tr><th>Chỉ tiêu (tỷ đồng)</th><th>${esc(PL(last.period))}</th><th>Lũy kế ${esc(yr)}</th><th>TTM</th></tr></thead><tbody>
    ${flows.map(([k, l]) => row(l, [last[k], Y3(k), T3(k)])).join('')}${row('Biên gộp (GPM)', [div(last.gross_profit_bn, last.revenue_bn), div(Y3('gross_profit_bn'), Y3('revenue_bn')), div(T3('gross_profit_bn'), T3('revenue_bn'))], v => pf(v))}
    ${row('Biên ròng (NPM)', [div(last.npat_parent_bn, last.revenue_bn), div(Y3('npat_parent_bn'), Y3('revenue_bn')), div(T3('npat_parent_bn'), T3('revenue_bn'))], v => pf(v))}
    <tr><th>ROE · ROA</th><td class="kc-num">${pf(last.roe)} · ${pf(last.roa)}</td><td></td><td></td></tr>
    <tr><th>Tiền và tiền gửi</th><td class="kc-num">${fin(cash) ? nf(cash) : NA}</td><td></td><td></td></tr><tr><th>Nợ vay (NH + TP) · Nợ ròng</th><td class="kc-num">${fin(debt) ? nf(debt) : NA} · ${fin(last.net_debt_bn) ? nf(last.net_debt_bn) : fin(debt) && fin(cash) ? nf(debt - cash) : NA}</td><td></td><td></td></tr>
    <tr><th>Nợ ròng / VCSH</th><td class="kc-num">${xf(div(fin(last.net_debt_bn) ? last.net_debt_bn : fin(debt) && fin(cash) ? debt - cash : null, last.equity_bn), 2)}</td><td></td><td></td></tr>
    <tr><th>Người mua trả tiền trước</th><td class="kc-num">${fin(last.buyer_prepay_bn) ? nf(last.buyer_prepay_bn) : NA}</td><td></td><td></td></tr><tr><th>Hàng tồn kho BĐS</th><td class="kc-num">${fin(last.inventory_bn) ? nf(last.inventory_bn) : NA}</td><td></td><td></td></tr></tbody></table></div>`;
  const top = el('div', 'kc-grid rx-two');
  top.append(card('Tóm tắt tài chính ' + esc(st.tk), 'tỷ đồng', snap, srcs, '', 'financials-snapshot'));
  const lab = Q.map(r => PL(r.period)), s = k => Q.map(r => (fin(r[k]) ? r[k] : null));
  const SF = (index().seg.get(st.tk) || []).filter(r => r.basis === 'Q'), segs = [...new Set(SF.map(r => r.segment))], sper = Q.map(r => r.period).filter(p => SF.some(r => r.period === p));
  const segChart = (title, key) => { if (!sper.length || !SF.some(r => fin(r[key]))) return thin(title, (index().seg.get(st.tk) || []).length ? 'Thuyết minh không tách chỉ tiêu này theo mảng cấp quý' : 'Cần: thuyết minh BCTC theo mảng');
    const c = card(title, 'tỷ đồng, theo quý', '<div class="rx-plot"><canvas></canvas></div>', srcList(SF.map(r => r.source_id), 3));
    later(c, cv => new Chart(cv, {type: 'bar', data: {labels: sper.map(p => PL(p)), datasets: segs.map((sg, i) => ({label: SEGF[sg] || sg, data: sper.map(p => { const r = SF.find(x => x.period === p && x.segment === sg); return r && fin(r[key]) ? r[key] : null; }), backgroundColor: STACK[i % STACK.length], stack: 's'}))},
      options: {maintainAspectRatio: false, animation: false, plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {filter: t => fin(t.raw)}}, scales: {x: {stacked: true}, y: {stacked: true, grid: {color: '#EEF0F6'}}}}})); return c; };
  const rev = s('revenue_bn'), gp = s('gross_profit_bn'), np = s('npat_parent_bn'), mg = (a, b) => a.map((v, i) => (fin(v) && fin(b[i]) && b[i] > 0 ? v / b[i] : null));
  const fcf = Q.map(r => (fin(r.cfo_bn) && fin(r.capex_bn) ? r.cfo_bn - Math.abs(r.capex_bn) : null)), eq = s('equity_bn');
  const nd = Q.map(r => (fin(r.net_debt_bn) ? r.net_debt_bn : fin(r.cash_bn) && (fin(r.debt_bank_bn) || fin(r.debt_bond_bn)) ? (r.debt_bank_bn || 0) + (r.debt_bond_bn || 0) - r.cash_bn : null));
  const hasSplit = Q.some(r => fin(r.inv_wip_bn) || fin(r.inv_finished_bn) || fin(r.inv_land_bn));
  const grid = el('div', 'kc-grid rx-two'), cards = [];
  cards.push(mkChart('Doanh thu và LNST cổ đông mẹ', 'tỷ đồng', lab, [bar('Doanh thu thuần', rev, C.blue), line('LNST cổ đông mẹ', np, C.purple)], {src: srcs}),
    segChart('Cơ cấu doanh thu theo mảng', 'revenue_bn'), segChart('Cơ cấu lợi nhuận gộp theo mảng', 'gross_profit_bn'),
    mkChart('Biên lợi nhuận', '%', lab, [line('Biên gộp', mg(gp, rev), C.navy), line('Biên ròng (cổ đông mẹ)', mg(np, rev), C.purple, {borderDash: [4, 3]})], {pct: true, src: srcs}),
    mkChart('Dòng tiền CFO, CFI và FCF', 'tỷ đồng, trong quý', lab, [bar('CFO', s('cfo_bn'), C.blue), bar('CFI', s('cfi_bn'), C.teal), line('FCF = CFO − capex', fcf, C.purple)], {src: srcs}),
    mkChart('Hàng tồn kho BĐS' + (hasSplit ? ' theo thuyết minh' : ''), 'tỷ đồng', lab, hasSplit ? [bar('BĐS dở dang', s('inv_wip_bn'), C.blue, {stack: 's'}), bar('BĐS hoàn thành', s('inv_finished_bn'), C.teal, {stack: 's'}), bar('Quyền sử dụng đất', s('inv_land_bn'), C.purple, {stack: 's'})] : [bar('Hàng tồn kho', s('inventory_bn'), C.blue)], {stacked: hasSplit, src: srcs}),
    mkChart('Người mua trả tiền trước và doanh thu chưa thực hiện', 'tỷ đồng, số dư', lab, [bar('Người mua trả tiền trước', s('buyer_prepay_bn'), C.blue), bar('Doanh thu chưa thực hiện', s('unearned_rev_bn'), C.teal)], {src: srcs}),
    mkChart('Tiền, nợ vay và nợ ròng', 'tỷ đồng', lab, [bar('Tiền và tiền gửi', s('cash_bn'), C.teal), bar('Nợ vay ngân hàng', s('debt_bank_bn'), C.blue, {stack: 'd'}), bar('Trái phiếu', s('debt_bond_bn'), C.navy, {stack: 'd'}), line('Nợ ròng', nd, C.purple)], {src: srcs}),
    mkChart('Nợ ròng / VCSH', 'lần', lab, [line('Nợ ròng / VCSH', nd.map((v, i) => div(v, eq[i])), C.purple)], {x: true, d: 2, src: srcs}),
    mkChart('ROE, ROA', '', lab, [line('ROE', s('roe'), C.blue), line('ROA', s('roa'), C.teal)], {pct: true, src: srcs}));
  box.append(top); addCards(box, grid, cards); box.append(el('p', 'rx-foot', 'Người mua trả tiền trước, doanh thu chưa thực hiện là số dư bảng cân đối, không phải presales hay doanh số chưa ghi nhận. Quý thiếu để trống, không nội suy.'));
  return box;
}

/* ---------- Nợ vay và trái phiếu ---------- */
function debtRows() { const m = new Map(); (index().debt.get(st.tk) || []).forEach(r => { const k = [r.instrument, r.code, r.maturity_date].join('|'), c = m.get(k); if (!c || pk(r.period) >= pk(c.period)) m.set(k, r); }); return [...m.values()]; }
function debtBlock() {
  const box = el('div'), D = debtRows().filter(r => fin(r.outstanding_bn)), bonds = D.filter(r => r.instrument === 'bond'); box.dataset.rxBlock = 'debt';
  const yrs = ['2026', '2027', '2028', '2029', '2030'], yr = r => String(r.maturity_date || '').slice(0, 4), out = bonds.filter(r => !yrs.includes(yr(r)));
  const g = el('div', 'kc-grid rx-two');
  const c = bonds.length ? card('Lịch đáo hạn trái phiếu 2026–2030', 'tỷ đồng, dư nợ theo năm đáo hạn', '<div class="rx-plot"><canvas></canvas></div>', srcList(bonds.map(r => r.source_id))) : thin('Lịch đáo hạn trái phiếu 2026–2030', 'Cần: danh mục trái phiếu từ HNX / thuyết minh');
  if (bonds.length) {
    const grp = (f) => yrs.map(y => { const a = bonds.filter(r => yr(r) === y && f(r)); return a.length ? a.reduce((s, r) => s + r.outstanding_bn, 0) : null; });
    later(c, cv => new Chart(cv, {type: 'bar', data: {labels: yrs, datasets: [{label: 'Đã gia hạn / tái cơ cấu', data: grp(r => r.restructured === true), backgroundColor: C.purple, stack: 's'}, {label: 'Đúng hạn gốc', data: grp(r => r.restructured === false), backgroundColor: C.blue, stack: 's'}, {label: 'Chưa rõ', data: grp(r => r.restructured == null), backgroundColor: '#D9DEF4', stack: 's'}]},
      options: {maintainAspectRatio: false, animation: false, plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, font: {size: 11}}}, tooltip: {filter: t => fin(t.raw), callbacks: {label: t => `${t.dataset.label}: ${nf(t.raw)} tỷ`}}}, scales: {x: {stacked: true}, y: {stacked: true, grid: {color: '#EEF0F6'}}}}}));
  }
  const tot = a => (a.length ? nf(a.reduce((s, r) => s + r.outstanding_bn, 0)) + ' tỷ' : '—');
  const tbl = `<div class="tbl-wrap rx-scroll"><table class="rx-tbl"><thead><tr><th>Công cụ</th><th>Mã</th><th>Đáo hạn</th><th>Dư nợ (tỷ)</th><th>Tái cơ cấu</th><th>Kỳ</th><th>Nguồn</th></tr></thead><tbody>${D.slice().sort((a, b) => String(a.maturity_date).localeCompare(String(b.maturity_date))).map(r => `<tr><td>${r.instrument === 'bond' ? 'Trái phiếu' : 'Ngân hàng'}</td><td>${esc(r.code || '') || NA}</td><td>${esc(r.maturity_date || '') || NA}</td><td class="kc-num">${nf(r.outstanding_bn)}</td><td>${r.restructured === true ? 'Có' : r.restructured === false ? 'Không' : NA}</td><td>${esc(PL(r.period))}</td><td>${srcA(r.source_id, 'nguồn')}</td></tr>`).join('') || `<tr><td colspan="7" class="kc-gap">Chưa có số công bố.</td></tr>`}</tbody></table></div>
    <p class="rx-foot">Tổng trái phiếu ${tot(bonds)} · Ngân hàng ${tot(D.filter(r => r.instrument === 'bank'))}${out.length ? ` · ngoài 2026–2030: ${tot(out)}` : ''}.</p>`;
  const cap = finRows().q.filter(r => r.period >= '2020-Q1');
  const dcards = [c, D.length ? card('Danh mục nợ vay', '', tbl) : thin('Danh mục nợ vay', 'Cần: thuyết minh vay và trái phiếu'), mkChart('Chi phí vốn hóa lãi vay', 'tỷ đồng', cap.map(r => PL(r.period)), [bar('Lãi vay vốn hóa', cap.map(r => (fin(r.capitalized_interest_bn) ? r.capitalized_interest_bn : null)), C.blue)], {src: srcList(cap.map(r => r.source_id), 2)})];
  if (dcards.every(x => x.classList.contains('rx-thin-card'))) return thin('Nợ vay và trái phiếu', 'Cần: thuyết minh vay, danh mục trái phiếu', 'debt');
  addCards(box, g, dcards); return box;
}

/* ---------- Định giá ---------- */
function valBlock() {
  const box = el('div'), M = (index().mkt.get(st.tk) || []).slice(), vs = M.filter(r => (fin(r.pe_ttm) || fin(r.pb)) && r.as_of).sort((a, b) => a.as_of.localeCompare(b.as_of)), lv = vs[vs.length - 1] || {};
  const rn = M.filter(r => fin(r.p_rnav)).sort((a, b) => String(b.as_of).localeCompare(String(a.as_of)))[0], mc = M.filter(r => fin(r.market_cap_bn)).sort((a, b) => String(b.as_of).localeCompare(String(a.as_of)))[0], dv = M.filter(r => fin(r.cash_dps_vnd));
  box.dataset.rxBlock = 'valuation';
  if (!vs.length && !mc && !rn && !dv.length) return thin('Định giá', 'Cần: giá, EPS, BVPS từ dữ liệu thị trường', 'valuation');
  const my = d => d.slice(5, 7) + '/' + d.slice(0, 4), g = el('div', 'kc-grid rx-two');
  const snap = `<div class="tbl-wrap"><table class="rx-tbl rx-snap"><tbody><tr><th>P/E TTM</th><td class="kc-num">${xf(lv.pe_ttm)}</td></tr><tr><th>P/B</th><td class="kc-num">${xf(lv.pb, 2)}</td></tr><tr><th>Vốn hóa (tỷ đồng)</th><td class="kc-num">${mc ? nf(mc.market_cap_bn) : NA}</td></tr>
    <tr><th>P/RNAV ${flag('estimate')}</th><td class="kc-num">${rn ? xf(rn.p_rnav, 2) + ` <small>${esc(rn.as_of)} · ${srcA(rn.source_id, 'nguồn CTCK')}</small>` : NA}</td></tr><tr><th>Ngày số liệu</th><td class="kc-num">${lv.as_of ? esc(PL(lv.as_of.slice(0, 7) === lv.as_of ? lv.as_of : lv.as_of)) : NA}</td></tr></tbody></table></div>`;
  const cards = [card('Chỉ số định giá ' + esc(st.tk), '', snap, srcList(M.map(r => r.source_id), 3))];
  const ys = [...new Set(dv.map(r => r.dividend_year || String(r.ex_date).slice(0, 4)))].sort(), by = y => dv.filter(r => String(r.dividend_year || String(r.ex_date).slice(0, 4)) === y).reduce((s, r) => s + r.cash_dps_vnd, 0);
  cards.push(mkChart('P/E, P/B lịch sử', 'lần', vs.map(r => my(r.as_of)), [line('P/E TTM', vs.map(r => (fin(r.pe_ttm) && r.pe_ttm > 0 && r.pe_ttm < 200 ? r.pe_ttm : null)), C.blue), line('P/B', vs.map(r => (fin(r.pb) ? r.pb : null)), C.teal, {yAxisID: 'y1'})], {x: true, d: 1, y1: true, y1x: true, src: srcList(vs.map(r => r.source_id), 2)}),
    mkChart('Cổ tức tiền mặt', 'đồng/cổ phiếu, theo năm', ys, ys.length ? [bar('Cổ tức tiền mặt', ys.map(by), C.blue)] : [], {src: srcList(dv.map(r => r.source_id), 2), hint: 'Cần: lịch sử chia cổ tức'}));
  addCards(box, g, cards); return box;
}

/* ---------- Chỉ số riêng ---------- */
function customBlock(co) {
  const box = el('div'), ids = co.custom_metrics || [], CM = (index().cm.get(st.tk) || []).filter(r => fin(r.value) && r.data_type !== 'forecast'); box.dataset.rxBlock = 'custom';
  box.append(el('p', 'rx-foot', `${CUSTOM[st.tk] ? 'Chỉ tiêu riêng theo đặc tả: ' + esc(CUSTOM[st.tk]) + '. ' : ''}${ids.length ? 'Mã chỉ tiêu trong CSDL: ' + ids.map(esc).join(', ') + '.' : ''}`));
  const g = el('div', 'kc-grid rx-two'), groups = new Map();
  CM.forEach(r => { const k = r.metric_key + '|' + (r.basis || 'Q'); (groups.get(k) || groups.set(k, []).get(k)).push(r); });
  groups.forEach(rr => {
    const per = [...new Set(rr.map(r => r.period + '|' + (r.basis || 'Q')))].sort((a, b) => pk(a.split('|')[0]) - pk(b.split('|')[0])), labs = [...new Set(rr.map(r => r.label))], multi = labs.length > 1;
    const title = multi ? labs[0].split(':')[0] : labs[0], pal = [C.blue, C.teal, C.purple, C.orange, C.green, C.grey];
    g.append(mkChart(`${title}${rr[0].basis && rr[0].basis !== 'Q' ? ' (' + ({'9M': 'lũy kế 9T', H1: 'lũy kế 6T', FY: 'cả năm'}[rr[0].basis] || rr[0].basis) + ')' : ''}`, rr[0].unit, per.map(k => PL(...k.split('|'))),
      labs.map((lb, i) => bar(multi ? lb.split(':').slice(1).join(':').trim() : lb, per.map(k => { const r = rr.find(x => x.label === lb && x.period + '|' + (x.basis || 'Q') === k); return r ? r.value : null; }), pal[i % pal.length])), {src: srcList(rr.map(r => r.source_id), 3)}));
  });
  if (st.tk === 'NVL') { const D = debtRows().filter(r => r.instrument === 'bond' && fin(r.outstanding_bn)), rs = D.filter(r => r.restructured === true).reduce((s, r) => s + r.outstanding_bn, 0), all = D.reduce((s, r) => s + r.outstanding_bn, 0);
    g.append(card('Trái phiếu đã tái cơ cấu', 'tỷ đồng', `<div class="tbl-wrap"><table class="rx-tbl rx-snap"><tbody><tr><th>Đã tái cơ cấu</th><td class="kc-num">${D.length ? nf(rs) : NA}</td></tr><tr><th>Tổng dư nợ trái phiếu</th><td class="kc-num">${D.length ? nf(all) : NA}</td></tr><tr><th>Tỷ trọng</th><td class="kc-num">${D.length && all > 0 ? pf(rs / all) : NA}</td></tr></tbody></table></div>`, srcList(D.map(r => r.source_id)))); }
  if (!g.children.length) return thin('Chỉ số riêng của ' + esc(st.tk), CUSTOM[st.tk] ? 'Cần: ' + CUSTOM[st.tk] : '', 'custom');
  addCards(box, g, [...g.children]); return box;
}

/* ---------- Nguồn và giới hạn ---------- */
function sourcesBlock(list, co) {
  const I = index(), ids = new Set(), add = a => (a || []).forEach(r => r && r.source_id && ids.add(r.source_id));
  add(I.own.get(st.tk)); list.forEach(r => { add(I.snap.get(r.p.project_id)); add(I.mile.get(r.p.project_id)); (r.p.source_ids || []).forEach(s => ids.add(s)); add(I.pp.get(r.p.project_id)); (I.kids.get(r.p.project_id) || []).forEach(k => add(I.pp.get(k.project_id))); });
  [I.sales, I.fin, I.seg, I.debt, I.mkt].forEach(m => add(m.get(st.tk)));
  const S = [...ids].map(i => ({id: i, s: srcOf(i)})).sort((a, b) => String((b.s || {}).published || '').localeCompare(String((a.s || {}).published || '')));
  const box = el('div', 'rx-srcbox'); box.dataset.rxBlock = 'sources';
  const sd = list.filter(r => r.sum), noCoord = list.filter(r => !placed(r)).length, noInv = sd.filter(r => !fin(r.s.units_launched) && !fin(r.s.units_sold)).length;
  const nEst = [I.sales, I.mkt, I.debt].reduce((n, m) => n + (m.get(st.tk) || []).filter(r => r.data_type === 'estimate' || r.data_type === 'forecast').length, 0);
  const lim = [`${list.length ? `${noCoord}/${list.length} dự án chưa có tọa độ xác minh (không đặt pin)` : 'Chưa có dự án nào trong CSDL cho mã này'}`, list.length ? `${noInv}/${sd.length} dự án direct/subsidiary chưa có số hàng tồn / bán hàng` : null,
    list.length ? `${prodMap(list).size}/${list.length} dự án có danh mục sản phẩm theo loại; số theo quy hoạch, đã bán/còn lại chỉ khi nguồn nêu (bàn giao không tính là đã bán)` : null,
    nEst ? `${nEst} số estimate/forecast (GDV, RNAV, pipeline) tách riêng, không cộng vào số thực tế` : null, 'Presales ≠ doanh thu; doanh số chưa ghi nhận ≠ người mua trả tiền trước; doanh thu chưa thực hiện ≠ tiền thu trong kỳ',
    'Hấp thụ = đã bán ÷ đã mở bán, không chia cho tổng quy hoạch', co.scope || null, co.note || null].filter(Boolean);
  box.innerHTML = `<div class="card kc-card rx-card"><h4 class="rx-h">Giới hạn dữ liệu</h4><ul class="rx-lim">${lim.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    ${(X().meta || {}).map_reviewed_on ? `<p class="rx-foot">Bản đồ dự án rà soát ${esc((X().meta || {}).map_reviewed_on)}; số thực tế đến ${esc(PL((X().meta || {}).period_max_actual))}.</p>` : ''}</div>
    <div class="card kc-card rx-card"><h4 class="rx-h">Nguồn (${S.length})</h4>${S.length ? `<ul class="rx-lim rx-srclist">${S.map(({id, s}) => `<li>${s && s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || id)}</a>` : esc((s && s.title) || id)}${s ? ` <small>${esc([s.publisher, s.published, s.tier === 'secondary' ? 'nguồn thứ cấp' : null].filter(Boolean).join(' · '))}</small>` : ''}</li>`).join('')}</ul>` : '<p class="kc-gap">Chưa có nguồn cho mã này — chưa có số công bố.</p>'}</div>`;
  return box;
}

/* ---------- Chart vẽ khi hiện ---------- */
function later(c, fn, ids) {
  const cv = c.querySelector('canvas'); if (!cv || !window.Chart) return;
  const go = () => { if (cv._rx) return; cv._rx = 1; try { const ch = fn(cv); ch._rxIds = ids || null; charts.push(ch); } catch (e) { console.error(e); } };
  if (!('IntersectionObserver' in window)) { setTimeout(go, 0); return; }
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); go(); } }, {rootMargin: '200px'}); setTimeout(() => io.observe(cv), 0);
}

/* ---------- Sự kiện ---------- */
function rerenderTable() { const old = $('.rx-proj', root); const c = old && old.closest('.rx-card'); if (c) c.replaceWith(tableCard(rows())); if (st.hi) hilite(st.hi); }
function onClick(e) {
  const tk = e.target.closest('[data-rx-tk]'); if (tk) { st.tk = tk.dataset.rxTk; st.open.clear(); st.hi = null; st.region = 'all'; st.status = 'all'; st.seg = 'all'; st.q = ''; render(); return; }
  const b = e.target.closest('[data-rx-basis]'); if (b) { st.basis = b.dataset.rxBasis; render(); return; }
  const u = e.target.closest('[data-rx-unit]'); if (u) { st.unit = u.dataset.rxUnit; const bc = $('.rx-barcard', root); charts = charts.filter(ch => { if (ch.canvas.closest('.rx-barcard')) { ch.destroy(); return false; } return true; }); bc.replaceWith(barCard(rows())); return; }
  const pu = e.target.closest('[data-rx-pu]'); if (pu) { st.pu = pu.dataset.rxPu; const pc = $('.rx-prodcard', root); charts = charts.filter(ch => { if (ch.canvas.closest('.rx-prodcard')) { ch.destroy(); return false; } return true; }); pc.replaceWith(productCard(rows())); if (st.hi) hilite(st.hi); return; }
  const ms = e.target.closest('[data-rx-ms]'); if (ms) { st.msize = ms.dataset.rxMs; $$('[data-rx-ms]', root).forEach(x => x.setAttribute('aria-pressed', String(x === ms))); drawBubbles(); return; }
  const so = e.target.closest('[data-rx-sort]'); if (so) { const k = so.dataset.rxSort; st.dir = st.sort === k ? -st.dir : (['name', 'province', 'entity', 'segment', 'status'].includes(k) ? 1 : -1); st.sort = k; rerenderTable(); return; }
  const op = e.target.closest('[data-rx-open]'); if (op) { const id = op.dataset.rxOpen; st.open.has(id) ? st.open.delete(id) : st.open.add(id); rerenderTable(); return; }
  const mb = e.target.closest('[data-rx-map]'); if (mb && lmap) { const t = mb.dataset.rxMap; if (t === 'in') lmap.zoomIn(); if (t === 'out') lmap.zoomOut(); if (t === 'fit') lay.fit(); if (t === 'fs') { const c = mb.closest('.rx-mapcard'); if (document.fullscreenElement) document.exitFullscreen(); else c.requestFullscreen && c.requestFullscreen(); setTimeout(() => lmap && lmap.invalidateSize(), 200); } return; }
  const tr = e.target.closest('tr[data-rx-pid]'); if (tr && !e.target.closest('a,button,details')) hilite(tr.dataset.rxPid, true);
}
function onInput(e) { const q = e.target.closest('[data-rx-q]'); if (!q) return; clearTimeout(onInput.t); onInput.t = setTimeout(() => { st.q = q.value; rerenderTable(); const n = $('[data-rx-q]', root); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 200); }
function onChange(e) { const f = e.target.closest('[data-rx-f]'); if (!f) return; st[f.dataset.rxF] = f.value; render(); }
function onOver(e) { if (!root) return; const tr = e.target.closest && e.target.closest('tr[data-rx-pid]'); if (tr && root.contains(tr)) hilite(tr.dataset.rxPid); }

window.ReExplorer = {build, ready: () => !!X(), state: st};
})();
