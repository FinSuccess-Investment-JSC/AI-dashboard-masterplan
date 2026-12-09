/* Xây dựng · VLXD · Đầu tư công — khung theo mẫu trang Điện (26/11/2026, yêu cầu người dùng).
   Ba cấp: tab chính (research-layout.js: Tổng quan ngành #mt1 → Bức tranh ngành #mt2 → Tài chính ngành #mt14 → Chủ đề nóng #mt7)
   → tab con (ov-nav / pp-nav) → nhóm câu hỏi hoặc khâu kinh doanh (.pp-panel, .pp-stage).
   Cách làm: các script cũ (construction-dashboard.js, research-layout.js) vẫn dựng thẻ, chart như trước; module này dời từng thẻ theo
   data-block-id vào khung mới, thêm Bản tin dữ liệu, bảng dự án chính, chính sách, tài chính ngành. Không tạo số: số mới lấy từ
   window.XD_HUB (data/construction/hub.json), window.XD_FIN (BCTC VNDirect), window.XD_SHARE (chuỗi đã có của construction-dashboard.js).
   URL: ?ov=<map|model|forward>#mt1 · ?section=<market|civil|infra|policy (Xây dựng) · industry|cement|stone|asphalt|glass (VLXD)>[&g=<nhóm>]#mt2 ·
   ?fin=<fin|companies>#mt14. Link cũ: #mt3 → Nhà thầu & BOT › chi phí nhà thầu hạ tầng; #mt4 → Chính sách; #mt6 → Doanh nghiệp niêm yết;
   #mt10 → Đầu tư công; #mt8 → danh mục nguồn (mục thu gọn cuối Bức tranh ngành). */
(() => {
'use strict';
if (document.body.dataset.sector !== 'construction') return;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const dmy = s => { if (!s) return '—'; const v = String(s); if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10).split('-').reverse().join('/'); if (/^\d{4}-\d{2}$/.test(v)) return 'T' + (+v.slice(5)) + '/' + v.slice(0, 4); if (/^\d{4}-Q\d$/.test(v)) return v.slice(5) + '/' + v.slice(0, 4); return v; };
const qL = p => String(p || '').replace(/^(\d{4})Q([1-4])$/, 'Q$2/$1');
const ext = (name, url) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a>` : esc(name);
const gap = t => el('p', 'pp-gap data-gap', 'Chưa có dữ liệu: ' + t);
const block = id => document.querySelector(`[data-block-id="${id}"]`);
const refit = root => setTimeout(() => { window.dispatchEvent(new Event('resize')); (root || document).querySelectorAll('canvas').forEach(c => { const ch = window.Chart?.getChart?.(c); if (ch) ch.resize(); }); }, 40);
const H = window.XD_HUB || {projects: [], policies: [], articles: [], events: [], topics: [], stages: {}};
const X = window.XD_SHARE || {}, F = window.XD_FIN, PUB = window.CONSTRUCTION_PUBLIC?.blocks || {};
const ART = new Map((H.articles || []).map(a => [a.id, a]));
const PROJ = new Map((H.projects || []).map(p => [p.id, p]));
/* ---------- Ba dashboard ngành dùng chung bộ mã (26/11/2026, người dùng tách ngành Xây dựng) ----------
   Xay-dung/ (contractor: nhà thầu dân dụng, hạ tầng) · Vat-lieu-xay-dung/ (materials: xi măng, đá cát, nhựa đường, kính gạch) ·
   Dau-tu-cong/ (publicbot) đã gỡ 27/11/2026, chỉ còn trang chuyển hướng; cấu hình publicbot giữ lại nhưng không trang nào dùng. <body data-xd-variant="…">.
   Link tới tab con thuộc trang khác (vd. ?section=cement#mt2 trên trang Xây dựng) tự chuyển sang trang đó. */
const VAR = document.body.dataset.xdVariant || 'contractor';
const PAGES = {contractor: 'Xay-dung/', materials: 'Vat-lieu-xay-dung/'};
// 27/11/2026 người dùng bỏ dashboard Đầu tư công & BOT (dữ liệu không đủ ổn để cập nhật): mục thuộc publicbot không còn trang đích.
const GONE = 'publicbot';
const goneHref = h => { try { const u = new URL(h, location.href); return HOME[u.searchParams.get('section')] === GONE || GROUP_HOME[u.searchParams.get('m')] === GONE; } catch (e) { return false; } };
// 28/11/2026: Chính sách (giao vốn, đấu thầu) về trang Xây dựng; VLXD thêm 01 Toàn ngành.
const HOME = {market: 'contractor', civil: 'contractor', infra: 'contractor', policy: 'contractor', industry: 'materials', cement: 'materials', stone: 'materials', asphalt: 'materials', glass: 'materials', public: 'publicbot', projects: 'publicbot', bot: 'contractor'};
const GROUP_HOME = {civil: 'contractor', infra: 'contractor', materials: 'materials', bot: 'publicbot'};
const CFG = {
  contractor: {name: 'Xây dựng', full: 'xây dựng', groups: ['civil', 'infra'], brief: ['gdp', 'cred', 'disb', 'basket'], models: [0, 1],
    mt2: [['market', 'Toàn thị trường'], ['civil', 'Dân dụng & nhà xưởng'], ['infra', 'Thi công hạ tầng'], ['bot', 'Đầu tư & khai thác BOT'], ['policy', 'Chính sách'], ['bids', 'Trúng thầu']], policyGroups: ['capital', 'bidding'],
    topics: ['contractor-cash', 'rail-airport'], seg: ['Dân dụng & nhà xưởng', 'Thi công hạ tầng'],
    ov: 'Nhà thầu dân dụng, nhà xưởng (CTD, HBC) và nhà thầu hạ tầng (VCG, FCN, DPG, C4G, LCG). Vật liệu ở dashboard <a href="../Vat-lieu-xay-dung/">VLXD</a>, thép ở <a href="../Thep/">Thép</a>.'},
  materials: {name: 'Vật liệu xây dựng', full: 'vật liệu xây dựng', groups: ['materials'], brief: ['cem', 'coal', 'asph', 'stone'], models: [3],
    mt2: [['industry', 'Toàn ngành'], ['cement', 'Xi măng'], ['stone', 'Đá & cát'], ['asphalt', 'Nhựa đường'], ['glass', 'Kính & gạch']],
    topics: ['materials'], seg: ['Xi măng', 'Đá & cát', 'Nhựa đường', 'Kính & gạch'],
    ov: 'Xi măng (HT1, BCC), đá xây dựng (VLB, KSB, DHA), nhựa đường (PLC), kính, gạch, sứ (VGC). Nhà thầu ở dashboard <a href="../Xay-dung/">Xây dựng</a>, thép ở <a href="../Thep/">Thép</a>.'},
  publicbot: {name: 'Đầu tư công & BOT', full: 'đầu tư công & BOT', groups: ['bot'], brief: ['pi', 'disb', 'toll'], models: [2],
    mt2: [['public', 'Đầu tư công'], ['projects', 'Dự án trọng điểm'], ['bot', 'BOT & thu phí'], ['policy', 'Chính sách']],
    topics: ['disbursement', 'rail-airport'], seg: ['Đầu tư công', 'BOT & thu phí'],
    ov: 'Kế hoạch vốn và giải ngân đầu tư công, dự án trọng điểm, nhà đầu tư BOT và thu phí (HHV, CII, HUT). Nhà thầu ở dashboard <a href="../Xay-dung/">Xây dựng</a>, vật liệu ở <a href="../Vat-lieu-xay-dung/">VLXD</a>.'}
}[VAR];
window.XD_VARIANT = {key: VAR, groups: CFG.groups, topics: CFG.topics, seg: CFG.seg, pages: PAGES};
const LOG = msg => { document.documentElement.dataset.xdFrame = (document.documentElement.dataset.xdFrame || '') + msg + ';'; };

/* ---------- Khối dựng chung ---------- */
// Thẻ dời vào: bảo đảm có dòng "Nguồn:" hiện sẵn (quy tắc trang Điện) — lấy từ ghi chú "Nguồn:" có sẵn của thẻ, không đoán.
function srcOf(c) {
  if (!c || c.querySelector(':scope > .pw-src, .pw-src')) return c;
  // chart-cards.js có thể đã dời ghi chú nguồn vào bảng ⓘ của thẻ: lấy lại từ đó.
  const b = c.querySelector('.chart-info-button[aria-controls]'), pn = b && document.getElementById(b.getAttribute('aria-controls'));
  const n = [...c.querySelectorAll('.source-note'), ...(pn ? pn.querySelectorAll('.source-note, .chart-primary-source') : [])].find(x => /Nguồn/i.test(x.textContent) || x.querySelector('a[href]'));
  const d = el('div', 'pw-src');
  if (n) d.innerHTML = 'Nguồn: ' + n.innerHTML.replace(/^\s*Nguồn\s*:\s*/i, '');
  else if (SRC_MANUAL[c.dataset.blockId]) d.innerHTML = 'Nguồn: ' + SRC_MANUAL[c.dataset.blockId];
  else return c;
  c.append(d); return c;
}
// Nguồn ghi tay cho thẻ không có ghi chú nguồn riêng (lấy đúng nguồn đang ghi trong bảng của thẻ).
const SRC_MANUAL = {
  'xd-24': `<a href="https://soxaydung.hanoi.gov.vn/kinh-te-vat-lieu-xay-dung" target="_blank" rel="noopener">Sở Xây dựng Hà Nội · công bố giá vật liệu</a>`,
  'xd-62': 'cột Nguồn từng dòng (Người Quan sát, Tin nhanh Chứng khoán, Nhà đầu tư, Báo Đấu thầu)',
  'xd-71': `<a href="https://thuviennhadat.vn/phap-luat/chi-so-gia-xay-dung-bac-ninh-quy-3-2026-phan-xay-dung-748836.html" target="_blank" rel="noopener">Sở Xây dựng Bắc Ninh · QĐ 913/QĐ-SXD (qua Thư viện Nhà đất)</a>`
};
const take = id => { const n = block(id); if (!n) { LOG('thiếu ' + id); return null; } n.style.marginTop = ''; return srcOf(n); };
// 28/11/2026 (khung chuẩn Điện §42): câu hỏi = chart trả lời chính (.pp-main) → chart phụ (.pp-sup1) → xem thêm (.pp-more).
// Thẻ đầu tiên trong nodes là chart chính, thẻ thứ hai là chart phụ, còn lại vào "xem thêm"; ghi chú, "Chưa có dữ liệu" giữ đúng vị trí.
const isCard = n => n?.nodeType === 1 && (n.classList.contains('card') || !!n.querySelector?.(':scope > .card'));
function panel(id, num, q, nodes, sub) {
  const s = el('section', 'pp-panel pp-q'); s.id = 'xd-' + id;
  s.innerHTML = `<header class="pp-ph"><span class="pp-num">${esc(num)}</span><div><h3>${esc(q)}</h3>${sub ? `<p class="kc-q-sub">${sub}</p>` : ''}</div></header>`;
  const list = [].concat(nodes).flat().filter(Boolean).map(n => typeof n === 'string' ? el('div', '', n) : n);
  let k = 0, more = null;
  list.forEach(n => {
    if (!isCard(n)) { s.append(n); return; }
    if (k === 0) { const w = el('div', 'pp-main'); w.append(n); s.append(w); }
    else if (k === 1) { const w = el('div', 'pp-sup1'); w.append(n); s.append(w); }
    else { if (!more) { more = el('div', 'pp-sup1 pp-more'); s.append(more); } more.append(n); }
    k++;
  });
  if (more && more.children.length > 1) more.className = 'grid two g2 pp-sup pp-more';
  return s;
}
// Thẻ dẫn sang chart đã đặt ở sub-tab khác (dời, không nhân bản).
const thLink = (href, label, where, why) => { const a = el('a', 'th-link', `<small>${esc(where)}</small><b>${esc(label)} →</b>${why ? `<span>${esc(why)}</span>` : ''}`); a.href = href; a.dataset.xdHref = href; return a; };
const grid2 = (...ns) => { const g = el('div', 'grid two g2'); ns.filter(Boolean).forEach(n => g.append(n)); return g.children.length ? g : null; };
const stage = (id, kind, label) => { const h = el('div', 'pp-stage'); h.id = 'xd-st-' + id; h.innerHTML = `<span>${esc(kind)}</span><h3>${esc(label)}</h3>`; return h; };
function flow(items) { // [[id, nhãn nhỏ, tên]]
  const f = el('nav', 'pp-flow'); f.setAttribute('aria-label', 'Các khâu');
  items.forEach(([id, k, l], i) => { if (i) f.append(el('span', 'pp-flow-ar', '→')); const b = el('button', 'pp-flow-s', `<small>${esc(k)}</small><b>${esc(l)}</b>`); b.type = 'button'; b.dataset.xdJump = id; f.append(b); });
  return f;
}
const grpHead = (id, title, sub) => { const h = el('h3', 'xd-grp', `${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}`); h.id = 'xd-g-' + id; return h; };
const go = (label, href) => goneHref(href) ? '' : `<a class="xd-go" href="${esc(href)}" data-xd-href="${esc(href)}">${esc(label)} →</a>`;
const card = (html, cls = '') => el('div', 'card ' + cls, html);
const flowLink = (label, href) => goneHref(href) ? '' : go(label, href);
const note = html => { const d = el('details', 'note-icon'); d.innerHTML = '<summary>ⓘ Lưu ý dữ liệu</summary><div>' + html + '</div>'; return d; };
function sparkSvg(vals) {
  const v = vals.filter(fin); if (v.length < 2) return '';
  const lo = Math.min(...v), hi = Math.max(...v), W = 160, Hh = 34, n = vals.length;
  const pts = vals.map((x, i) => fin(x) ? `${(i / (n - 1) * W).toFixed(1)},${(Hh - 3 - (hi > lo ? (x - lo) / (hi - lo) : .5) * (Hh - 6)).toFixed(1)}` : null).filter(Boolean).join(' ');
  return `<svg class="xd-spark" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="#2938A8" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>`;
}
let CH = 0;
function lineChart(title, sub, cats, series, o = {}) {
  const c = card(`<div class="chart-title">${esc(title)}</div>${sub ? `<div class="chart-sub">${esc(sub)}</div>` : ''}`, 'xd-chart');
  if (o.id) c.dataset.blockId = o.id;
  const h = el('div', 'pp-host'); h.id = 'xd-ch-' + (++CH); c.append(h);
  const m = {key: o.key || h.id, categories: cats, series, unit: o.unit || '', digits: o.digits ?? 0, native: o.native || 'line', zeroBase: o.zeroBase ?? false, stackable: !!o.stackable};
  if (window.ChartTypes && cats.length) ChartTypes.mount(h, m, () => { h.innerHTML = ChartTypes.render(m, m.native); }); else h.append(gap('không có chuỗi số.'));
  if (o.src) c.append(el('div', 'pw-src', 'Nguồn: ' + o.src));
  if (o.note) c.append(el('div', 'pw-src-note', o.note));
  if (o.detail || o.table) c.append(detailBox(o.detail, o.table));
  return c;
}
// 09/12/2026: phương pháp, bảng số gốc, ghi chú dài của chart mới nằm trong mục chi tiết (đóng mặc định); mặt chart chỉ còn tiêu đề, đơn vị, kỳ, chú giải, nguồn.
function detailBox(html, table) {
  const d = el('details', 'dtable xd-detail'); d.innerHTML = '<summary>Phương pháp và bảng số</summary>';
  const b = el('div', 'xd-detail-b'); if (html) b.append(el('p', 'pw-src-note', html));
  if (table) b.append(el('div', 'tablewrap', `<table class="xd-t"><thead><tr>${table[0].map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${table[1].map(r => `<tr>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`));
  d.append(b); return d;
}

/* ---------- Số dùng lại ---------- */
const S = X.series || {};
const ym = d => d.slice(0, 7);
function ytd(rs) { const l = rs.at(-1); if (!l) return null; const y = l.date.slice(0, 4), m = l.date.slice(5, 7);
  const sum = yy => rs.filter(r => r.date.slice(0, 4) === yy && r.date.slice(5, 7) <= m).reduce((a, r) => a + r.value, 0);
  const cur = sum(y), prev = sum(String(+y - 1)); return {y, m: +m, cur, yoy: prev ? (cur / prev - 1) * 100 : null}; }
function sameMonthYoY(rs) { const l = rs.at(-1); if (!l) return null; const p = rs.find(r => ym(r.date) === String(+l.date.slice(0, 4) - 1) + l.date.slice(4, 7)); return p && p.value ? (l.value / p.value - 1) * 100 : null; }
function monthly(rs) { const m = new Map(); rs.forEach(r => m.set(ym(r.date), r.value)); return [...m.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1); }
const SRCN = (k, fallback) => { const v = PUB.commodity?.series?.[k] || PUB.macro?.series?.[k]; return v?.url ? ext(v.source || v.name || fallback, v.url) : esc(fallback); };
const NSO = () => ext('Cục Thống kê', X.SRC?.nso?.[1] || 'https://www.nso.gov.vn/');
const MOF_SRC = ext('Bộ Tài chính qua Thời báo Tài chính Việt Nam 11/11/2026', 'https://thoibaotaichinhvietnam.vn/giai-ngan-dau-tu-cong-tang-toc-trong-tuan-dau-thang-11-206777.html');
const BASKET_W = 'Trọng số rổ: đá 1x2 37,5% · nhựa đường 31,25% · xi măng 18,75% · thép 12,5% (chưa có cát vì chưa có chuỗi tháng). Phạm vi: đá 1x2, xi măng theo công bố giá Sở Xây dựng (qua WiData); thép CB300 Hòa Phát; nhựa đường SHFE (giá tham chiếu quốc tế, CNY/tấn). Bình quân 2024 = 100; tháng thiếu một thành phần thì không tính basket.';
const BASKET_SRC = `Sở Xây dựng qua ${ext('WiData', 'https://widata.vn/')} (đá, xi măng) · Hòa Phát (thép CB300) · ${ext('SHFE', 'https://www.shfe.com.cn/eng/Market/Futures/')} (nhựa đường); tự tính rổ`;

/* ---------- Bản tin dữ liệu (đầu Tổng quan), ô số theo từng dashboard ---------- */
function dataBrief() {
  const cards = [], lead = [];
  const up = v => `<b class="${v >= 0 ? 'up' : 'dn'}">${sg(v, 1)}%</b> so cùng kỳ`;
  const add = o => cards.push(`<div class="db-c card xd-db" role="link" tabindex="0" data-xd-href="${esc(o.go)}" title="Mở phần phân tích"><div class="db-ch">${esc(o.label)}</div><div class="db-v">${o.value}<span class="db-u"> ${esc(o.unit)}</span></div><div class="db-s"><span>${o.yoy || ''}</span> · <span>${esc(o.period)}</span></div><div class="db-sc">${esc(o.scope)}</div><div class="db-spark">${sparkSvg(o.spark || [])}</div><div class="pw-src">Nguồn: ${o.src}</div></div>`);
  const MAC = PUB.macro?.series || {};
  const B = {
    pi() { const pi = S.pi || [], a = ytd(pi); if (!a) return; const mm = monthly(pi).filter(([k]) => k.startsWith(a.y)).map(x => x[1]); let c = 0; const cum = mm.map(v => (c += v));
      add({label: 'Vốn NSNN thực hiện lũy kế', value: nf(a.cur / 1000, 0), unit: 'nghìn tỷ đồng', yoy: fin(a.yoy) ? up(a.yoy) : '', period: `${a.m}T/${a.y}`, scope: 'Vốn đầu tư thực hiện từ NSNN (Trung ương + địa phương); số tháng cuối là ước tính', spark: cum, src: NSO(), go: '?section=public&g=nso#mt2'});
      lead.push(`vốn NSNN thực hiện ${a.m}T/${a.y} đạt <b>${nf(a.cur / 1000, 0)} nghìn tỷ đồng</b>${fin(a.yoy) ? ` (${sg(a.yoy, 1)}% so cùng kỳ)` : ''}`); },
    disb() { const W = X.WEEK || []; if (!W.length) return; const l = W.at(-1);
      add({label: 'Giải ngân / kế hoạch Thủ tướng giao', value: nf(l[2], 1), unit: '% kế hoạch', yoy: 'chưa có số cùng mốc 2025', period: `lũy kế đến ${l[0]}/2026`, scope: `${nf(l[1], 0)} tỷ đồng ÷ kế hoạch ${nf(X.PLAN?.['2026'], 0)} tỷ đồng`, spark: W.map(w => w[2]), src: MOF_SRC, go: VAR === 'contractor' ? '?section=infra&g=infra-pub#mt2' : '?section=public&g=mof#mt2'});
      lead.push(`giải ngân theo kế hoạch đạt <b>${nf(l[2], 1)}%</b> đến ${l[0]}`); },
    cem() { const cem = S.cem || []; if (!cem.length) return; const l = cem.at(-1), y = sameMonthYoY(cem), t = ytd(cem);
      add({label: 'Sản lượng xi măng', value: nf(l.value, 1), unit: 'triệu tấn', yoy: fin(y) ? up(y) + (t && fin(t.yoy) ? ` · lũy kế ${sg(t.yoy, 1)}%` : '') : '', period: 'T' + (+l.date.slice(5, 7)) + '/' + l.date.slice(0, 4), scope: 'Sản lượng sản xuất toàn ngành (gồm phần xuất khẩu), số tháng cuối ước tính', spark: cem.slice(-18).map(r => r.value), src: NSO(), go: '?section=cement&g=cement-output#mt2'});
      lead.push(`sản lượng xi măng T${+l.date.slice(5, 7)} ${nf(l.value, 1)} triệu tấn${fin(y) ? ` (${sg(y, 1)}%)` : ''}`); },
    basket() { const K = X.basket; if (!K) return; const i = K.values.findLastIndex(fin), p = K.months.indexOf(String(+K.months[i].slice(0, 4) - 1) + K.months[i].slice(4)), y = p >= 0 && K.values[p] ? (K.values[i] / K.values[p] - 1) * 100 : null;
      add({label: 'Rổ giá vật liệu nhà thầu đường', value: nf(K.values[i], 0), unit: '(2024 = 100)', yoy: fin(y) ? up(y) : '', period: dmy(K.months[i]), scope: 'Đá 1x2 37,5% · nhựa đường 31,25% · xi măng 18,75% · thép 12,5%', spark: K.values.slice(-18), src: BASKET_SRC, go: '?section=infra&g=infra-cost#mt2'});
      lead.push(`rổ giá vật liệu nhà thầu đường ${dmy(K.months[i])} ở mức ${nf(K.values[i], 0)} (2024 = 100${fin(y) ? `, ${sg(y, 1)}% so cùng kỳ` : ''})`); },
    gdp() { const v = MAC.gdp_construction_nominal, rs = v?.records || []; if (!rs.length) return; const l = rs.at(-1), y = sameMonthYoY(rs);
      add({label: 'GDP ngành xây dựng lũy kế', value: nf(l.value / 1000, 0), unit: 'nghìn tỷ đồng', yoy: fin(y) ? up(y) : '', period: `${+l.date.slice(5, 7)}T/${l.date.slice(0, 4)}`, scope: 'Giá hiện hành, lũy kế từ đầu năm', spark: rs.slice(-12).map(r => r.value), src: ext('Cục Thống kê', v.url), go: '?section=market&g=activity#mt2'});
      lead.push(`GDP ngành xây dựng ${+l.date.slice(5, 7)}T/${l.date.slice(0, 4)} đạt <b>${nf(l.value / 1000, 0)} nghìn tỷ đồng</b>${fin(y) ? ` (${sg(y, 1)}% so cùng kỳ, giá hiện hành)` : ''}`); },
    cred() { const v = MAC.credit_construction, rs = v?.records || []; if (!rs.length) return; const l = rs.at(-1), y = sameMonthYoY(rs);
      add({label: 'Dư nợ tín dụng ngành xây dựng', value: nf(l.value / 1000, 0), unit: 'nghìn tỷ đồng', yoy: fin(y) ? up(y) : '', period: 'T' + (+l.date.slice(5, 7)) + '/' + l.date.slice(0, 4), scope: 'Số dư cuối tháng', spark: rs.slice(-18).map(r => r.value), src: ext('Ngân hàng Nhà nước', v.url), go: '?section=market&g=credit#mt2'});
      lead.push(`dư nợ tín dụng ngành xây dựng ${nf(l.value / 1000, 0)} nghìn tỷ đồng${fin(y) ? ` (${sg(y, 1)}%)` : ''}`); },
    coal() { const l = lastRec(S.coal); if (!l) return; const y = yoyDay(S.coal);
      add({label: 'Than Newcastle', value: nf(l.value, 0), unit: 'USD/tấn', yoy: fin(y) ? up(y) : '', period: dmy(l.date), scope: 'Giá tham chiếu quốc tế, nhiên liệu lò nung clinker', spark: monthly(S.coal).slice(-18).map(x => x[1]), src: SRCN('coal_newcastle', 'ICE Newcastle'), go: '?section=cement&g=cement-input#mt2'});
      lead.push(`than Newcastle ${nf(l.value, 0)} USD/tấn${fin(y) ? ` (${sg(y, 1)}%)` : ''}`); },
    asph() { const l = lastRec(S.asph); if (!l) return; const y = yoyDay(S.asph);
      add({label: 'Nhựa đường SHFE', value: nf(l.value, 0), unit: 'CNY/tấn', yoy: fin(y) ? up(y) : '', period: dmy(l.date), scope: 'Giá tham chiếu quốc tế, không phải giá mua trong nước', spark: monthly(S.asph).slice(-18).map(x => x[1]), src: ext('SHFE', 'https://www.shfe.com.cn/eng/Market/Futures/'), go: '?section=asphalt#mt2'});
      lead.push(`nhựa đường SHFE ${nf(l.value, 0)} CNY/tấn${fin(y) ? ` (${sg(y, 1)}%)` : ''}`); },
    stone() { const l = lastRec(S.stone); if (!l) return; const y = yoyDay(S.stone);
      add({label: 'Đá 1x2 (giá công bố)', value: nf(l.value, 0), unit: 'đồng', yoy: fin(y) ? up(y) : '', period: dmy(l.date), scope: 'Giá công bố của Sở Xây dựng', spark: monthly(S.stone).slice(-18).map(x => x[1]), src: `Sở Xây dựng qua ${ext('WiData', 'https://widata.vn/')}`, go: '?section=stone#mt2'});
      lead.push(`đá 1x2 ${nf(l.value, 0)} đồng${fin(y) ? ` (${sg(y, 1)}%)` : ''}`); },
    toll() { add({label: 'Doanh thu thu phí BOT của HHV', value: nf(1835, 0), unit: 'tỷ đồng', yoy: up(13), period: '9T/2026', scope: '61% doanh thu, 87% lãi gộp của HHV; số doanh nghiệp công bố', spark: [486, 475, null, null, null, 556, null, 656.5, 590.5, 588], src: ext('HHV bản tin IR Q3/2026', 'https://hhv.cdn.vccloud.vn/wp-content/uploads/2026/10/HHV-2026-Q3-Ban-tin-IR-final.pdf'), go: '?section=bot#mt2'});
      lead.push('doanh thu thu phí BOT của HHV 9T/2026 <b>1.835 tỷ đồng</b> (+13%)'); }
  };
  CFG.brief.forEach(k => { try { B[k](); } catch (e) { LOG('brief-' + k + ':' + e.message); } });
  if (!cards.length) return null;
  const s = el('section', 'db card xd-brief'); s.id = 'dataBrief';
  s.innerHTML = `<div class="db-l"><div class="db-k"><span class="db-dot"></span>Bản tin dữ liệu</div><div class="db-tk">${esc(CFG.name)}</div><p class="db-lead">${lead.join('; ').replace(/^./, c => c.toUpperCase())}.</p><p class="xd-na">Các số khác nguồn, khác kỳ: đọc riêng từng ô. Bấm ô để mở phần phân tích.</p></div><div class="db-r">${cards.join('')}</div>`;
  return s;
}

/* ---------- Dự án: bảng chính (Bức tranh › Toàn thị trường) và các bảng trích ---------- */
const STAGES = H.stages || {};
const stChip = k => `<span class="xd-chip xd-st-${esc(k)}" title="${esc(STAGES[k]?.[1] || '')}">${esc(STAGES[k]?.[0] || k)}</span>`;
const artLink = id => { const a = ART.get(id); return a ? ext(`${a.source_name} ${dmy(a.published_at)}`, a.url) : ''; };
const nextTxt = p => { const n = p.next || {}; return `${esc(n.label || '—')}${n.date ? ` <b>${esc(dmy(n.date))}</b>` : ''} <span class="xd-kind">${n.kind === 'expected' ? 'dự kiến' : n.kind === 'actual' ? 'thực tế' : 'chưa có ngày'}</span>`; };
const tickCell = p => p.tickers.length ? p.tickers.map(t => `<span class="xd-tk">${esc(t.code)}</span> ${esc(t.role)}<br><span class="xd-na">căn cứ: ${ext(t.basis, t.url)}</span>`).join('<br>') : '<span class="xd-na">Chưa có doanh nghiệp niêm yết có căn cứ</span>';
const srcCell = p => [...(p.sources || []).map(artLink), ...(p.extra_sources || []).map(([n, u]) => ext(n, u))].filter(Boolean).join('<br>') || '<span class="xd-na">nguồn ở cột doanh nghiệp</span>';
function projectMaster() {
  const c = card('', 'xd-proj'); c.dataset.blockId = 'xd-32'; c.dataset.updateKind = 'document'; c.id = 'xd-proj-master';
  c.innerHTML = `<div class="chart-title">Dự án trọng điểm: luồng vốn → gói thầu → tiến độ → doanh nghiệp liên quan</div><div class="chart-sub">bảng dự án chính của dashboard · mốc công bố gần nhất · bấm tên dự án ở tab khác để về đúng dòng</div>
    <div class="xd-filters"><label>Trạng thái <select data-f="stage"><option value="">Tất cả</option>${Object.entries(STAGES).map(([k, v]) => `<option value="${k}">${esc(v[0])}</option>`).join('')}</select></label>
    <label>Phân khúc <select data-f="seg"><option value="">Tất cả</option>${[...new Set(H.projects.map(p => p.segment))].map(s => `<option>${esc(s)}</option>`).join('')}</select></label>
    <label>Mã <select data-f="tk"><option value="">Tất cả</option>${[...new Set(H.projects.flatMap(p => p.tickers.map(t => t.code)))].sort().map(s => `<option>${s}</option>`).join('')}</select></label></div>
    <div class="tablewrap" data-no-fold><table class="xd-t" data-no-fold data-fs-tl="1"><thead><tr><th>Dự án</th><th>Luồng vốn</th><th>Gói thầu</th><th>Tiến độ · mốc kế tiếp</th><th>Trạng thái</th><th>Doanh nghiệp liên quan</th><th>Nguồn</th></tr></thead><tbody>${H.projects.map(p => `<tr id="xd-proj-${esc(p.id)}" data-stage="${esc(p.stage)}" data-seg="${esc(p.segment)}" data-tk="${esc(p.tickers.map(t => t.code).join(' '))}"><td><b>${esc(p.name)}</b><br><span class="xd-na">${esc(p.scale)}</span></td><td>${esc(p.capital)}</td><td>${esc(p.package)}</td><td>${esc(p.progress)}<br>${nextTxt(p)}</td><td>${stChip(p.stage)}</td><td>${tickCell(p)}</td><td>${srcCell(p)}</td></tr>`).join('')}</tbody></table></div>
    <div class="pw-src">Nguồn: từng dòng ghi bài gốc và ngày đăng; mã doanh nghiệp chỉ gắn khi có căn cứ (bảng doanh nghiệp, công bố của doanh nghiệp)</div>`;
  c.append(note('Số km cao tốc cuối 2025 và kết quả thông xe Vành đai 3 chưa có trong nguồn mở được. Ngày khởi công gói đầu đường sắt Lào Cai – Hà Nội – Hải Phòng (báo nêu "cuối năm 2025") chưa xác nhận. "Dự kiến" là mốc cơ quan, doanh nghiệp công bố; "chưa có ngày" là nguồn chưa nêu.'));
  const fs = $$('[data-f]', c);
  const apply = () => { const v = Object.fromEntries(fs.map(s => [s.dataset.f, s.value])); $$('tbody tr', c).forEach(tr => { tr.hidden = (v.stage && tr.dataset.stage !== v.stage) || (v.seg && tr.dataset.seg !== v.seg) || (v.tk && !tr.dataset.tk.split(' ').includes(v.tk)); }); };
  fs.forEach(s => s.addEventListener('change', apply));
  c._reset = () => { fs.forEach(s => { s.value = ''; }); apply(); };
  return c;
}
// Bảng trích: chỉ tên, mốc, trạng thái, mã; link về dòng của bảng chính.
function projectList(filter, cap) {
  const L = H.projects.filter(filter); if (!L.length) return gap('chưa có dự án có nguồn trong nhóm này.');
  return card(`<div class="tablewrap" data-no-fold><table class="xd-t" data-no-fold data-fs-tl="1"><thead><tr><th>Dự án</th><th>Tiến độ · mốc kế tiếp</th><th>Trạng thái</th><th>Mã</th></tr></thead><tbody>${L.map(p => `<tr><td>${esc(p.name)}<br><span class="xd-na">${esc(p.scale)}</span></td><td>${esc(p.progress)}<br>${nextTxt(p)}</td><td>${stChip(p.stage)}</td><td>${p.tickers.map(t => `<span class="xd-tk">${esc(t.code)}</span>`).join('') || '—'}</td></tr>`).join('')}</tbody></table></div><p class="xd-na">${cap || 'Luồng vốn, gói thầu, căn cứ gắn mã và nguồn ở bảng dự án chính (Đầu tư công & BOT › Dự án trọng điểm).'}</p>`);
}
function milestones(list) {
  const rank = p => p.next?.date ? p.next.date.replace(/-Q(\d)/, (m, q) => '-' + String(q * 3).padStart(2, '0')) : '9999';
  const L = [...(list || H.projects)].sort((a, b) => rank(a).localeCompare(rank(b)));
  const c = card(`<div class="chart-title">Mốc dự án sắp tới</div><div class="chart-sub">sắp theo ngày mốc kế tiếp · dòng "chưa có ngày" ở cuối</div>
    <div class="tablewrap" data-no-fold><table class="xd-t" data-no-fold data-fs-tl="1"><thead><tr><th>Dự án</th><th>Mốc kế tiếp</th><th>Trạng thái</th><th>Doanh nghiệp liên quan</th><th>Căn cứ</th></tr></thead><tbody>${L.map(p => `<tr><td>${esc(p.name)}</td><td>${nextTxt(p)}<br><span class="xd-na">${esc(p.progress)}</span></td><td>${stChip(p.stage)}</td><td>${p.tickers.map(t => `<span class="xd-tk">${esc(t.code)}</span> ${esc(t.role)}`).join('<br>') || '<span class="xd-na">—</span>'}</td><td>${srcCell(p)}</td></tr>`).join('')}</tbody></table></div>
    <div class="pw-src">Nguồn: cột Căn cứ từng dòng (bài gốc)</div>`);
  c.dataset.blockId = 'xd-73';
  const leg = el('div', 'xd-def', Object.entries(STAGES).map(([k, v]) => `<div>${stChip(k)}<br>${esc(v[1])}</div>`).join(''));
  return [c, leg];
}

/* ---------- Bảng doanh nghiệp (xd-60) tách theo nhóm ---------- */
function playersFor(codes, label) {
  const src = X.players; if (!src) return gap('bảng kế hoạch, kết quả, backlog chưa tải được.');
  const c = src.cloneNode(true); c.removeAttribute('data-block-id'); c.removeAttribute('data-update-kind'); c.style.marginTop = '';
  const h = c.querySelector('h3'); if (h) h.textContent = `${label}: kế hoạch, kết quả 6T/2026, backlog, rủi ro`;
  $$('tbody tr', c).forEach(tr => { const t = tr.querySelector('td')?.textContent.trim(); if (!codes.includes(t)) tr.remove(); });
  if (codes.includes('CTD')) c.querySelector('.tablewrap')?.after(el('p', 'xd-na', 'CTD có năm tài chính 1/7–30/6 (NĐTC 2025–26 kết thúc 30/6/2026); các mã khác theo năm dương lịch.'));
  return srcOf(c);
}
function gmChart(codes, title, extra) {
  if (!F) return gap('chưa tải được BCTC quý.');
  const P = F.periods, cols = ['#1D2678', '#2a9fa3', '#c98a00', '#861C52', '#3d4653', '#8997D6'];
  const series = codes.filter(t => F.data[t]).map((t, k) => ({name: t, color: cols[k % cols.length], values: P.map((_, i) => { const d = F.data[t]; return fin(d.gross[i]) && fin(d.revenue[i]) && d.revenue[i] > 0 ? Math.round(d.gross[i] / d.revenue[i] * 1000) / 10 : null; })}));
  const start = P.findIndex(p => p >= '2022Q1');
  return lineChart(title || 'Biên gộp theo quý (%)', 'LN gộp ÷ doanh thu thuần, quý riêng · BCTC hợp nhất', P.slice(start).map(qL), series.map(s => ({...s, values: s.values.slice(start)})), {unit: '%', digits: 1, src: `${ext('BCTC hợp nhất theo quý (VNDirect finfo)', 'https://api-finfo.vndirect.com.vn/v4/financial_statements')}; tự tính`, note: extra || 'Số toàn doanh nghiệp; mã đa ngành gồm cả mảng khác.'});
}

/* ---------- Tổng quan ngành (#mt1) ---------- */
function mapPane(p) {
  const vc = block('xd-01'); if (!vc) { p.append(gap('không có sơ đồ chuỗi giá trị.')); return; }
  vc.closest('.grid')?.classList.remove('grid');
  // 30/11/2026: trang có xd-flow.js (Xây dựng) dùng bản đồ dòng vốn 3 tuyến thay sơ đồ mạng nhiều đường chéo.
  if (window.XdFlow && window.XD_FLOW_CFG) {
    const C = window.XD_FLOW_CFG;
    p.querySelectorAll(':scope > .ov-head .ov-k, :scope > .ov-head p').forEach(n => n.remove()); // không lặp breadcrumb, câu hỏi của mục 0.1
    vc.replaceChildren(window.XdFlow.capitalMap({...C.map, tickers: C.tickers}, {link: flowLink}),
      el('div', 'pw-src', 'Nguồn: cơ chế chung của ngành; vai trò từng mã theo BCTC, báo cáo doanh nghiệp (HHV: ' + ext('bản tin IR Q3/2026', 'https://hhv.cdn.vccloud.vn/wp-content/uploads/2026/10/HHV-2026-Q3-Ban-tin-IR-final.pdf') + ')'));
    vc.classList.add('xf-card');
    p.append(sec('chain', '0.1', 'Dòng vốn đi đâu và doanh nghiệp nào nhận được?', vc));
    return;
  }
  const C = {pub: '#2938A8', civ: '#2a9fa3', bot: '#861C52', mat: '#c98a00', fin: '#5a6682', sub: '#3d4653'};
  const N = [
    ['nsnn', 20, 30, 230, C.pub, 'bank', 'Nhà nước (NSNN)', 'Kế hoạch vốn đầu tư công', 'Bộ Tài chính giải ngân'],
    ['credit', 20, 140, 230, C.fin, 'bank', 'Ngân hàng · trái phiếu', 'Vay dự án, vay vốn lưu động'],
    ['buyer', 20, 250, 230, C.civ, 'home', 'Người mua nhà, khách thuê', 'Nhà ở, nhà xưởng, văn phòng'],
    ['toll', 20, 360, 230, C.bot, 'truck', 'Người đi đường', 'Phí qua trạm BOT'],
    ['pmu', 300, 30, 250, C.pub, 'law', 'Ban QLDA nhà nước', 'Chủ đầu tư công trình công'],
    ['dev', 300, 195, 250, C.civ, 'home', 'Chủ đầu tư tư nhân', 'BĐS, nhà xưởng, KCN, FDI'],
    ['bot', 300, 360, 250, C.bot, 'direct', 'Nhà đầu tư BOT', 'HHV • CII • HUT'],
    ['ginfra', 600, 30, 250, C.pub, 'tool', 'Nhà thầu hạ tầng', 'VCG • FCN • DPG • C4G • LCG'],
    ['gcivil', 600, 195, 250, C.civ, 'tool', 'Tổng thầu dân dụng, nhà xưởng', 'CTD • HBC'],
    ['gbot', 600, 360, 250, C.bot, 'tool', 'Thi công công trình BOT', 'HHV (hầm, cao tốc)'],
    ['sub', 900, 20, 240, C.sub, 'tool', 'Thầu phụ', 'Nền móng, cơ điện, hoàn thiện'],
    ['cement', 900, 112, 240, C.mat, 'factory', 'Xi măng', 'HT1 • BCC'],
    ['stone', 900, 204, 240, C.mat, 'box', 'Đá, cát', 'VLB • KSB • DHA'],
    ['asphalt', 900, 296, 240, C.mat, 'refinery', 'Nhựa đường', 'PLC'],
    ['glass', 900, 388, 240, C.mat, 'factory', 'Kính, gạch, sứ', 'VGC']
  ];
  const E = [['nsnn', 'pmu', C.pub], ['credit', 'dev', C.fin], ['credit', 'bot', C.fin], ['buyer', 'dev', C.civ], ['toll', 'bot', C.bot],
    ['pmu', 'ginfra', C.pub], ['dev', 'gcivil', C.civ], ['bot', 'gbot', C.bot],
    ['ginfra', 'sub', C.sub], ['gcivil', 'sub', C.sub], ['ginfra', 'stone', C.mat], ['ginfra', 'asphalt', C.mat], ['gcivil', 'cement', C.mat], ['gcivil', 'glass', C.mat], ['gbot', 'stone', C.mat]];
  let fig = null;
  N.forEach(n => { n[2] += 30; });
  try { fig = window.ValueChain?.draw({N, E, H: 66, height: 500, lanes: [['NGUỒN VỐN, NGƯỜI TRẢ TIỀN', 0, 270, '#eef3fb', '#1D2678'], ['CHỦ ĐẦU TƯ', 285, 290, '#eefaf9', '#2a9fa3'], ['TỔNG THẦU', 585, 290, '#fbf0f5', '#861C52'], ['THẦU PHỤ, VẬT LIỆU', 885, 280, '#fbf6ea', '#b8801f']],
    labels: [],
    legend: [[C.pub, 'Đầu tư công'], [C.civ, 'Dân dụng, nhà xưởng'], [C.bot, 'BOT, thu phí'], [C.mat, 'Vật liệu'], [C.fin, 'Vốn vay']],
    title: 'Chuỗi giá trị ngành xây dựng', desc: 'Nhà nước, ngân hàng, người mua và người đi đường trả tiền cho chủ đầu tư; chủ đầu tư ký hợp đồng và thanh toán cho tổng thầu theo nghiệm thu; tổng thầu thanh toán cho thầu phụ và nhà cung cấp vật liệu.'}); } catch (e) { LOG('chain:' + e.message); }
  if (fig) { const h = vc.querySelector('h3'); vc.replaceChildren(); if (h) { h.textContent = 'Chuỗi giá trị ngành xây dựng: nguồn vốn → chủ đầu tư → tổng thầu → thầu phụ, vật liệu'; h.classList.add('chart-title'); vc.append(h); } vc.append(fig, el('p', 'xd-na', 'Mũi tên là chiều thanh toán; hợp đồng ký theo chiều ngược lại: chủ đầu tư ký với tổng thầu, tổng thầu ký với thầu phụ và nhà cung cấp. Bấm một khâu để mở phần tương ứng (Xây dựng, VLXD hoặc Đầu tư công & BOT).'), el('div', 'pw-src', 'Nguồn: cơ chế chung của ngành; mã niêm yết theo danh sách 17 doanh nghiệp đang theo dõi')); }
  const MAP = {nsnn: '?section=public#mt2', pmu: '?section=public#mt2', credit: '?section=market&g=credit#mt2', buyer: '?section=market#mt2', dev: '?section=civil#mt2', toll: '?section=bot#mt2', bot: '?section=bot#mt2', gbot: '?section=bot#mt2', ginfra: '?section=infra#mt2', gcivil: '?section=civil#mt2', sub: '?section=civil#mt2', cement: '?section=cement#mt2', stone: '?section=stone#mt2', asphalt: '?section=asphalt#mt2', glass: '?section=glass#mt2'};
  Object.keys(MAP).forEach(k => { if (goneHref(MAP[k])) delete MAP[k]; });
  vc.addEventListener('click', e => { const n = e.target.closest('.vc-node[data-id]'); if (n && MAP[n.dataset.id]) navigate(MAP[n.dataset.id], true); });
  vc.addEventListener('keydown', e => { if (e.key !== 'Enter') return; const n = e.target.closest('.vc-node[data-id]'); if (n && MAP[n.dataset.id]) navigate(MAP[n.dataset.id], true); });
  const roles = el('div', 'xd-def', [
    ['Bên giao vốn', `Nhà nước giao kế hoạch vốn đầu tư công; ngân hàng, trái phiếu cho chủ đầu tư tư nhân và BOT vay. ${go('Đầu tư công', '?section=public#mt2')}`],
    ['Bên ký hợp đồng', `Chủ đầu tư (ban QLDA, chủ đầu tư tư nhân, nhà đầu tư BOT) ký với tổng thầu; tổng thầu ký với thầu phụ, nhà cung cấp. ${go('Dự án trọng điểm', '?section=projects#mt2')}`],
    ['Bên cung cấp vật liệu', `Xi măng, đá, cát, nhựa đường, kính bán cho nhà thầu; giá vật liệu là chi phí của nhà thầu. ${go('Rổ giá vật liệu', '?section=infra&g=infra-cost#mt2')}`],
    ['Bên thu tiền', `Tổng thầu thu theo nghiệm thu (kèm tạm ứng); nhà đầu tư BOT thu phí qua trạm; nhà cung cấp thu khi giao hàng. ${go('Phải thu, ứng trước', '?fin=fin&g=cash#mt14')}`]
  ].map(([t, d]) => `<div><b>${esc(t)}</b>${d}</div>`).join(''));
  p.append(sec('chain', '0.1', 'Vốn, hợp đồng, vật liệu và tiền đi qua những ai?', [vc, roles], 'Chủ đầu tư → tổng thầu → thầu phụ, nhà cung cấp; bốn vai trò dưới sơ đồ dẫn sang phần phân tích.'));
}
function sec(id, num, q, body, sub) {
  const s = el('section', 'ov-sec'); s.id = 'ov-' + id;
  s.innerHTML = `<header class="ov-sh"><span class="ov-num">${esc(num)}</span><div><h3>${esc(q)}</h3>${sub ? `<p>${sub}</p>` : ''}</div></header>`;
  [].concat(body).flat().filter(Boolean).forEach(n => s.append(typeof n === 'string' ? el('div', '', n) : n));
  return s;
}
const MODELS = [
  ['Nhà thầu dân dụng, nhà xưởng', 'CTD • HBC'], ['Nhà thầu hạ tầng', 'VCG • FCN • DPG • C4G • LCG'], ['Chủ đầu tư BOT', 'HHV • CII • HUT'], ['Nhà sản xuất vật liệu', 'HT1 • BCC • VLB • KSB • DHA • PLC • VGC']
];
const MODEL_ROWS = [
  ['Ai trả tiền', 'Chủ đầu tư tư nhân: BĐS, nhà máy FDI, KCN, văn phòng', 'Chủ đầu tư công (ban QLDA) bằng vốn ngân sách; chủ đầu tư PPP', 'Người đi đường trả phí qua trạm; phần xây lắp do dự án BOT trả', 'Nhà thầu, đại lý, người xây nhà; xuất khẩu (xi măng, clinker)'],
  ['Doanh thu ghi nhận khi nào', 'Theo tiến độ hợp đồng xây dựng: phần việc hoàn thành được xác nhận hoặc theo tiến độ kế hoạch (VAS 15)', 'Như nhà thầu dân dụng; khối lượng phụ thuộc giải ngân của chủ đầu tư', 'Doanh thu thu phí khi xe qua trạm; doanh thu xây lắp (nếu tự thi công) theo tiến độ', 'Khi giao hàng'],
  ['Biến số chi phối biên', 'Giá trúng thầu so chi phí vật liệu, nhân công; điều khoản điều chỉnh giá', 'Giá đá, nhựa đường, xi măng, thép so đơn giá hợp đồng (rổ vật liệu)', 'Lưu lượng xe, mức phí; lãi vay trên nợ dự án', 'Giá bán so giá than, điện, clinker (xi măng); giá bán đá so phí cấp quyền khai thác'],
  ['Vốn bị giữ ở khâu nào', 'Phải thu khách hàng, chi phí dở dang (trong hàng tồn kho), bảo lãnh, giữ lại bảo hành', 'Phải thu, dở dang; vốn ứng trước cho thầu phụ, vật liệu', 'Tài sản BOT (XDCB dở dang, TSCĐ) và nợ vay dài hạn đến hết thời gian thu phí', 'Lò nung, mỏ, quyền khai thác (TSCĐ); hàng tồn kho nguyên liệu'],
  ['Xem số liệu', `${go('Dân dụng & nhà xưởng', '?section=civil#mt2')}`, `${go('Thi công hạ tầng', '?section=infra#mt2')}`, `${go('BOT & thu phí', '?section=bot#mt2')}`, `${go('Xi măng', '?section=cement#mt2')} · ${go('Đá & cát', '?section=stone#mt2')}`]
];
// Tên các mô hình hiển thị ở đầu mục 01: trang Xây dựng có 3 mô hình (hạ tầng, dân dụng & nhà xưởng, BOT) theo xd-models.js.
const modelNames = () => VAR === 'contractor' && window.XdModels ? window.XdModels.businessModelLifecycles.map(m => m.label).join(' · ') : CFG.models.map(i => MODELS[i][0]).join(' · ');
function modelPane(p, pane1) {
  const cols = CFG.models;
  if (window.XdModels && VAR === 'contractor') {
    // 03/12/2026 (người dùng): section 01 chỉ còn vòng đời dự án (Gantt, 3 tab) + 3 biểu đồ dòng tiền minh họa; bỏ cơ chế lợi nhuận, thu hồi vốn, công thức, hàng chỉ số.
    p.querySelectorAll(':scope > .ov-head').forEach(n => n.remove());
    const s = el('section', 'ov-sec xf-sec'); s.id = 'ov-models'; s.append(window.XdModels.view({source: 'Nguồn: cơ chế ghi nhận theo ' + ext('VAS 15 – Hợp đồng xây dựng', 'https://thuvienphapluat.vn/van-ban/Ke-toan-Kiem-toan/Quyet-dinh-165-2002-QD-BTC-ban-hanh-cong-bo-sau-chuan-muc-ke-toan-Viet-Nam-dot-3-50001.aspx')})); p.append(s);
    [pane1.querySelector('.business-models'), pane1.querySelector('.research-roadmap')].forEach(n => n?.remove());
    return;
  }
  const tbl = card(`<div class="tablewrap" data-no-fold><table class="xd-t ov-mt" data-no-fold><thead><tr><th></th>${cols.map(i => MODELS[i]).map(([t, c]) => `<th>${esc(t)}<br><span class="xd-na">${esc(c)}</span></th>`).join('')}</tr></thead><tbody>${MODEL_ROWS.map(r => `<tr><th>${esc(r[0])}</th>${cols.map(i => r[i + 1]).map(x => `<td>${r[0] === 'Xem số liệu' ? x : esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="pw-src">Nguồn: cơ chế ghi nhận theo ${ext('VAS 15 – Hợp đồng xây dựng', 'https://thuvienphapluat.vn/van-ban/Ke-toan-Kiem-toan/Quyet-dinh-165-2002-QD-BTC-ban-hanh-cong-bo-sau-chuan-muc-ke-toan-Viet-Nam-dot-3-50001.aspx')}; mã theo danh sách theo dõi</div>`);
  // Doanh nghiệp vừa thi công vừa có BOT: doanh thu xây lắp tách khỏi dòng tiền thu phí (số từ thẻ HHV BOT, bảng doanh nghiệp).
  const bot = card(`<div class="tablewrap" data-no-fold><table class="xd-t" data-no-fold><thead><tr><th>Mã</th><th>Thu phí BOT</th><th>Xây lắp, mảng khác</th><th>Nguồn</th></tr></thead><tbody>
    <tr><td><span class="xd-tk">HHV</span></td><td>Doanh thu thu phí 9T/2026 1.835 tỷ đồng (+13%), 61% doanh thu và 87% lãi gộp; 6T/2026 1.246 tỷ đồng (+17%)</td><td>Phần còn lại: xây lắp hầm, cao tốc (ký mới ~2.000 tỷ đồng)</td><td>${ext('HHV bản tin IR Q3/2026', 'https://hhv.cdn.vccloud.vn/wp-content/uploads/2026/10/HHV-2026-Q3-Ban-tin-IR-final.pdf')} · ${artLink('nhadautu-hhv-0731')}</td></tr>
    <tr><td><span class="xd-tk">CII</span></td><td>Thu phí 6T/2026 1.409 tỷ đồng (+8%)</td><td>BĐS, nước, xây lắp; LNST 6T 96 tỷ đồng, thuộc cổ đông mẹ ~33 tỷ đồng</td><td>${ext('VietnamFinance', 'https://vietnamfinance.vn/doanh-thu-tang-hai-chu-so-vi-sao-loi-nhuan-cii-giam-gan-mot-nua-d146779.html')}</td></tr>
    <tr><td><span class="xd-tk">HUT</span></td><td><span class="xd-na">Chưa có số doanh thu thu phí riêng trong nguồn đã mở</span></td><td>Thu phí không dừng (VETC ~75% thị phần ETC), BĐS, phân phối ô tô</td><td>${ext('Mekong ASEAN', 'https://mekongasean.vn/dhdcd-tasco-doanh-thu-55000-ty-do-ng-phat-ha-nh-3560-ty-do-ng-trai-phieu-chuyen-doi-55102.html')}</td></tr></tbody></table></div>
    <p class="xd-na">Doanh thu xây lắp ghi nhận theo tiến độ công trình; doanh thu thu phí đi theo lưu lượng xe và trả nợ vay dự án. BCTC hợp nhất cộng hai phần: số thu phí riêng chỉ có khi doanh nghiệp công bố (bản tin IR, thuyết minh bộ phận). ${go('Chart thu phí HHV theo quý', '?section=bot#mt2')}</p>`);
  const old = [pane1.querySelector('.business-models'), pane1.querySelector('.research-roadmap')].filter(Boolean);
  let fold = null; if (old.length) { fold = el('details', 'research-fold ov-an', '<summary>Ghi chú mô hình kinh doanh (bản 11/10/2026)</summary>'); old.forEach(n => { n.querySelector(':scope>h2')?.remove(); fold.append(n); }); }
  p.append(sec('models', '1.1', cols.length > 1 ? 'Mỗi mô hình: ai trả tiền, doanh thu ghi nhận khi nào, biến số nào chi phối biên, vốn bị giữ ở đâu?' : 'Ai trả tiền, doanh thu ghi nhận khi nào, biến số nào chi phối biên, vốn bị giữ ở đâu?', tbl, 'Doanh nghiệp đa ngành có số hợp nhất gồm mảng khác.'),
    ...[VAR === 'publicbot' ? sec('bot', '1.2', 'Doanh nghiệp vừa thi công vừa có BOT: doanh thu xây lắp và dòng tiền thu phí tách thế nào?', bot) : null, VAR === 'contractor' ? fold : null].filter(Boolean)); // append(null) in chữ "null" lên trang
}
const CODES = () => (F?.companies || []).filter(c => CFG.groups.includes(c.group)).map(c => c.ticker);
const myProjects = () => VAR === 'publicbot' ? H.projects : H.projects.filter(p => p.tickers.some(t => CODES().includes(t.code)) || (VAR === 'contractor' && CFG.seg.includes(p.segment) && !p.tickers.length));
function forwardPane(p) {
  const mine = myProjects();
  const [m, leg] = mine.length ? milestones(mine) : [gap('chưa có dự án có nguồn gắn với doanh nghiệp của ngành này.'), null];
  const watch = card(`<ul class="pp-ul">${(H.topics || []).filter(t => CFG.topics.includes(t.id)).map(t => `<li><b>${esc(t.title)}</b>: ${esc(t.end_condition || '')}<br><span class="xd-na">Kiểm tra tiếp: ${esc(t.next_check || '')}</span></li>`).join('')}</ul><p class="ov-cap">${go('Diễn biến từng chủ đề ở Chủ đề nóng', '#mt7')}</p>`);
  const cyc = VAR === 'contractor' ? block('xd-02') : null; let fold = null;
  if (cyc) { fold = el('details', 'research-fold ov-an', '<summary>Nhận định chu kỳ (AI, 11/10/2026, rà 09/11/2026)</summary>'); fold.append(cyc); }
  p.append(sec('mile', '2.1', 'Những mốc dự án nào sắp tới?', [m, leg], `Phân biệt quy hoạch/đề xuất, trao thầu, hợp đồng đã ký, thi công, vận hành. ${go('Hồ sơ đầy đủ ở bảng dự án chính', '?section=projects#mt2')}`),
    sec('watch', '2.2', 'Mốc nào kết thúc từng chủ đề đang theo dõi?', watch), ...(fold ? [fold] : []));
}

/* ---------- Bức tranh ngành (#mt2): 8 tab con ---------- */
function kpiTiles(list) { // [label, value, unit, delta, sub, go]
  const g = el('section', 'grid kpis pp-kpis');
  g.innerHTML = list.filter(Boolean).map(([l, v, u, d, s, href]) => `<div class="kpi pp-kpi${href ? ' xd-db' : ''}"${href ? ` role="link" tabindex="0" data-xd-href="${esc(href)}"` : ''}><div class="label l">${esc(l)}</div><div class="value v">${v}${u ? `<small> ${esc(u)}</small>` : ''}</div><div class="delta">${d || ''}</div><div class="sub s">${s}</div></div>`).join('');
  return g.children.length ? g : null;
}
const lastRec = rs => rs?.at(-1);
const kCem = () => { const l = lastRec(S.cem); return l ? ['Sản lượng xi măng', nf(l.value, 1), 'triệu tấn', `${sg(sameMonthYoY(S.cem), 1)}% so cùng kỳ`, `${dmy(ym(l.date))} · Cục Thống kê`, '?section=cement&g=cement-output#mt2'] : null; };
const kCoal = () => { const l = lastRec(S.coal); return l ? ['Than Newcastle', nf(l.value, 0), 'USD/tấn', `${sg(yoyDay(S.coal), 1)}% so cùng kỳ`, `${dmy(l.date)} · ICE`, '?section=cement&g=cement-input#mt2'] : null; };
const kCp = () => { const l = lastRec(S.cp); return l ? ['Xi măng PCB40 Hà Nội', nf(l.value / 1e6, 2), 'triệu đ/tấn', '', `${dmy(l.date)} · Sở Xây dựng Hà Nội`, '?section=stone#mt2'] : null; };
const kAsph = () => { const l = lastRec(S.asph); return l ? ['Nhựa đường SHFE (giá tham chiếu quốc tế)', nf(l.value, 0), 'CNY/tấn', `${sg(yoyDay(S.asph), 1)}% so cùng kỳ`, `${dmy(l.date)} · SHFE`, '?section=asphalt#mt2'] : null; };
const kStone = () => { const l = lastRec(S.stone); return l ? ['Đá 1x2 Hà Nội (giá công bố)', nf(l.value / 1000, 0), 'nghìn đ/m³', 'trung vị các mỏ, bãi; chưa VAT', `${l.period ? dmy(l.period) : dmy(l.date)} · Sở Xây dựng Hà Nội`, '?section=stone#mt2'] : null; };
function yoyDay(rs) { const l = lastRec(rs); if (!l) return null; const t = new Date(l.date); t.setFullYear(t.getFullYear() - 1); const k = t.toISOString().slice(0, 10); const p = [...rs].reverse().find(r => r.date <= k); return p && p.value ? (l.value / p.value - 1) * 100 : null; }
function coalChart() {
  const m = monthly(S.coal || []).slice(-36); if (!m.length) return gap('chưa có chuỗi giá than.');
  return lineChart('Giá than Newcastle, cuối tháng (USD/tấn)', 'phiên cuối mỗi tháng · chi phí nhiên liệu của lò nung clinker', m.map(([k]) => dmy(k)), [{name: 'Than Newcastle', color: '#3d4653', values: m.map(x => x[1])}], {unit: 'USD/tấn', src: SRCN('coal_newcastle', 'ICE Newcastle'), note: 'Giá tham chiếu quốc tế; giá than doanh nghiệp xi măng mua trong nước chưa có chuỗi.'});
}
/* ---------- 28/11/2026 khung chuẩn Điện (§42): ngày dữ liệu, ô số, chart từ BCTC quý cho từng sub-tab ----------
   Mọi số lấy từ chuỗi đã có trên trang (XD_SHARE, CONSTRUCTION_PUBLIC, CONSTRUCTION_WI) và BCTC quý (XD_FIN); không tạo số. */
const mL = d => d ? 'T' + (+String(d).slice(5, 7)) + '/' + String(d).slice(0, 4) : null;
const WIC = window.CONSTRUCTION_WI?.blocks?.commodity?.series || {};
const MACS = () => PUB.macro?.series || {};
const CIV = ['CTD', 'HBC'], INF = ['VCG', 'FCN', 'DPG', 'C4G', 'LCG'], BOT = ['HHV', 'CII', 'HUT'];
const CEM = ['HT1', 'BCC'], STN = ['VLB', 'KSB', 'DHA'], ASP = ['PLC'], GLS = ['VGC'], MAT = [...CEM, ...STN, ...ASP, ...GLS];
const FIN_SRC = `${ext('BCTC hợp nhất theo quý (VNDirect finfo)', 'https://api-finfo.vndirect.com.vn/v4/financial_statements')}; tự tính`;
// Quý BCTC mới nhất có doanh thu của nhóm mã.
function lastQ(codes) { if (!F) return -1; let best = -1; codes.forEach(t => { const d = F.data[t]; if (!d) return; let i = F.periods.length - 1; while (i >= 0 && !fin(d.revenue[i])) i--; best = Math.max(best, i); }); return best; }
// Cộng nhóm mã trong một quý: chỉ khi đủ số của mọi mã (thiếu một mã thì để trống, không cộng thiếu).
function sumQ(codes, key, i) { if (!F || i < 0) return null; const v = codes.filter(t => F.data[t]).map(t => F.data[t][key]?.[i]); return v.length && v.every(fin) ? v.reduce((a, b) => a + b, 0) : null; }
function ttmQ(codes, key, i) { if (i < 3) return null; const v = [0, 1, 2, 3].map(k => sumQ(codes, key, i - k)); return v.every(fin) ? v.reduce((a, b) => a + b, 0) : null; }
const gmQ = (codes, i) => { const g = sumQ(codes, 'gross', i), r = sumQ(codes, 'revenue', i); return fin(g) && fin(r) && r > 0 ? g / r * 100 : null; };
const advQ = (codes, i) => { const a = sumQ(codes, 'adv_customers', i); if (!fin(a)) return null; const lt = codes.filter(t => F.data[t]).reduce((s, t) => s + (F.data[t].adv_customers_lt?.[i] || 0), 0); return a + lt; };
const who = codes => codes.length > 1 ? codes.join(' + ') : codes[0];
const kGm = (codes, label, g) => { const i = lastQ(codes), v = gmQ(codes, i), p = gmQ(codes, i - 4); return fin(v) ? [label || `Biên gộp ${who(codes)}`, nf(v, 1), '%', fin(p) ? `${sg(v - p, 1)} điểm % so cùng kỳ` : '', `${qL(F.periods[i])} · BCTC hợp nhất, quý riêng`, g] : null; };
const kRev = (codes, label, g) => { const i = lastQ(codes), v = sumQ(codes, 'revenue', i), p = sumQ(codes, 'revenue', i - 4); return fin(v) ? [label || `Doanh thu quý ${who(codes)}`, nf(v, 0), 'tỷ đồng', fin(p) && p ? `${sg((v / p - 1) * 100, 1)}% so cùng kỳ` : '', `${qL(F.periods[i])} · BCTC hợp nhất`, g] : null; };
const kRecv = (codes, g) => { const i = lastQ(codes), r = sumQ(codes, 'receivables', i), t = ttmQ(codes, 'revenue', i), r4 = sumQ(codes, 'receivables', i - 4), t4 = ttmQ(codes, 'revenue', i - 4); return fin(r) && t ? ['Phải thu KH ÷ doanh thu TTM', nf(r / t, 2), 'lần', fin(r4) && t4 ? `4 quý trước ${nf(r4 / t4, 2)} lần` : '', `${qL(F.periods[i])} · ${who(codes)} cộng gộp`, g] : null; };
const kAdv = (codes, g) => { const i = lastQ(codes), a = advQ(codes, i), t = ttmQ(codes, 'revenue', i), a4 = advQ(codes, i - 4), t4 = ttmQ(codes, 'revenue', i - 4); return fin(a) && t ? ['Ứng trước của chủ đầu tư ÷ doanh thu TTM', nf(a / t, 2), 'lần', fin(a4) && t4 ? `4 quý trước ${nf(a4 / t4, 2)} lần` : '', `${qL(F.periods[i])} · ${who(codes)} cộng gộp`, g] : null; };
const kPi = () => { const a = ytd(S.pi || []); return a ? ['Vốn NSNN thực hiện lũy kế', nf(a.cur / 1000, 0), 'nghìn tỷ đồng', fin(a.yoy) ? `${sg(a.yoy, 1)}% so cùng kỳ` : '', `${a.m}T/${a.y} · Cục Thống kê`, '?section=infra&g=infra-pub#mt2'] : null; };
const kBasket = () => { const K = X.basket; if (!K) return null; const i = K.values.findLastIndex(fin); if (i < 0) return null; const p = K.months.indexOf(String(+K.months[i].slice(0, 4) - 1) + K.months[i].slice(4)), y = p >= 0 && K.values[p] ? (K.values[i] / K.values[p] - 1) * 100 : null;
  return ['Rổ giá vật liệu nhà thầu đường', nf(K.values[i], 0), '(2024 = 100)', fin(y) ? `${sg(y, 1)}% so cùng kỳ` : '', `${mL(K.months[i])} · đá, nhựa đường, xi măng, thép`, '?section=infra&g=infra-cost#mt2']; };
const kGdp = () => { const rs = MACS().gdp_construction_nominal?.records || [], l = rs.at(-1); if (!l) return null; const y = sameMonthYoY(rs); return ['GDP ngành xây dựng lũy kế', nf(l.value / 1000, 0), 'nghìn tỷ đồng', fin(y) ? `${sg(y, 1)}% so cùng kỳ (giá hiện hành)` : '', `${+l.date.slice(5, 7)}T/${l.date.slice(0, 4)} · Cục Thống kê`, '?section=market&g=activity#mt2']; };
const kCred = () => { const rs = MACS().credit_construction?.records || [], l = rs.at(-1); if (!l) return null; const y = sameMonthYoY(rs); return ['Dư nợ tín dụng ngành xây dựng', nf(l.value / 1000, 0), 'nghìn tỷ đồng', fin(y) ? `${sg(y, 1)}% so cùng kỳ` : '', `${mL(l.date)} · Ngân hàng Nhà nước`, '?section=market&g=credit#mt2']; };
const kCemYtd = () => { const a = ytd(S.cem || []); return a ? ['Sản lượng xi măng lũy kế', nf(a.cur, 1), 'triệu tấn', fin(a.yoy) ? `${sg(a.yoy, 1)}% so cùng kỳ` : '', `${a.m}T/${a.y} · Cục Thống kê`, '?section=cement&g=cement-output#mt2'] : null; };
const kCexpYtd = () => { const a = ytd(S.cexp || []); return a ? ['Xuất khẩu clinker, xi măng lũy kế', nf(a.cur, 0), 'triệu USD', fin(a.yoy) ? `${sg(a.yoy, 1)}% so cùng kỳ` : '', `${a.m}T/${a.y} · Hải quan`, '?section=cement&g=cement-sales#mt2'] : null; };
const kIip = () => { const rs = MACS().iip_nonmetal?.records || [], l = rs.at(-1); return l ? ['IIP khoáng phi kim (xi măng, gạch, kính)', sg(l.value, 1), '%', 'so cùng kỳ', `${mL(l.date)} · Cục Thống kê`, '?section=glass&g=glass-sales#mt2'] : null; };
const kSand = () => { const l = (PUB.commodity?.series?.sand_yellow?.records || []).at(-1); return l ? ['Cát vàng Hà Nội (giá công bố)', nf(l.value / 1000, 0), 'nghìn đ/m³', 'trung vị các bãi; chưa VAT', `${l.period ? dmy(l.period) : dmy(l.date)} · Sở Xây dựng Hà Nội`, '?section=stone#mt2'] : null; };
const kStoneWi = () => { const rs = WIC.stone_1x2?.records || [], l = rs.at(-1); if (!l) return null; const y = sameMonthYoY(rs); return ['Đá 1x2 (Sở Xây dựng, WiData)', nf(l.value, 1), 'nghìn đ/tấn', fin(y) ? `${sg(y, 1)}% so cùng kỳ` : '', `${mL(l.date)} · Sở Xây dựng qua WiData`, '?section=stone&g=stone-price#mt2']; };
// Chart theo quý từ BCTC (từ 2022): biên gộp nhóm, doanh thu, phải thu ÷ doanh thu TTM.
const COLS = ['#1D2678', '#2a9fa3', '#c98a00', '#861C52', '#3d4653', '#8997D6'];
const qStart = () => Math.max(0, F.periods.findIndex(p => p >= '2022Q1'));
function revChart(codes, title, note) {
  if (!F) return gap('chưa tải được BCTC quý.');
  const P = F.periods, s0 = qStart(), end = lastQ(codes) + 1;
  const series = codes.filter(t => F.data[t]).map((t, k) => ({name: t, color: COLS[k % COLS.length], values: P.slice(s0, end).map((_, j) => { const v = F.data[t].revenue[s0 + j]; return fin(v) ? Math.round(v) : null; })}));
  return lineChart(title || 'Doanh thu thuần theo quý (tỷ đồng)', 'quý riêng · BCTC hợp nhất · cột chồng theo mã', P.slice(s0, end).map(qL), series, {unit: 'tỷ đồng', native: 'stack', stackable: true, zeroBase: true, src: FIN_SRC, note});
}
function recvChart(codes, title) {
  if (!F) return gap('chưa tải được BCTC quý.');
  const P = F.periods, s0 = Math.max(qStart(), 3), end = lastQ(codes) + 1;
  const series = codes.filter(t => F.data[t]).map((t, k) => ({name: t, color: COLS[k % COLS.length], values: P.slice(s0, end).map((_, j) => { const i = s0 + j, r = F.data[t].receivables[i], tt = ttmQ([t], 'revenue', i); return fin(r) && tt > 0 ? Math.round(r / tt * 100) / 100 : null; })}));
  return lineChart(title || 'Phải thu khách hàng ÷ doanh thu TTM (lần)', 'số dư phải thu KH ngắn hạn cuối quý ÷ doanh thu 4 quý gần nhất · BCTC hợp nhất', P.slice(s0, end).map(qL), series, {unit: 'lần', digits: 2, src: FIN_SRC, note: 'Không gồm phải thu theo tiến độ hợp đồng xây dựng; số dư cao và tăng nghĩa là tiền thu từ chủ đầu tư chậm hơn doanh thu ghi nhận.'});
}
// Biên gộp và doanh thu theo nhóm vật liệu (cộng các mã trong nhóm, quý riêng).
const SEGS = [['Xi măng (HT1, BCC)', CEM], ['Đá xây dựng (VLB, KSB, DHA)', STN], ['Nhựa đường (PLC)', ASP], ['Kính, gạch, sứ (VGC)', GLS]];
function segChart(kind) {
  if (!F) return gap('chưa tải được BCTC quý.');
  const P = F.periods, s0 = qStart(), end = lastQ(MAT) + 1, cats = P.slice(s0, end).map(qL);
  const series = SEGS.map(([n, c], k) => ({name: n, color: COLS[k], values: P.slice(s0, end).map((_, j) => { const i = s0 + j; if (kind === 'gm') { const v = gmQ(c, i); return fin(v) ? Math.round(v * 10) / 10 : null; } const v = sumQ(c, 'revenue', i); return fin(v) ? Math.round(v) : null; })}));
  return kind === 'gm'
    ? lineChart('Biên gộp theo nhóm vật liệu (%)', 'LN gộp ÷ doanh thu thuần, cộng các mã trong nhóm, quý riêng · BCTC hợp nhất', cats, series, {unit: '%', digits: 1, src: FIN_SRC, note: 'Số toàn doanh nghiệp: VGC gồm khu công nghiệp, PLC gồm dầu nhờn, hóa chất. Quý thiếu số của một mã trong nhóm thì để trống.'})
    : lineChart('Doanh thu thuần theo nhóm vật liệu (tỷ đồng)', 'cộng các mã trong nhóm, quý riêng · BCTC hợp nhất', cats, series, {unit: 'tỷ đồng', native: 'stack', stackable: true, zeroBase: true, src: FIN_SRC, note: 'Số toàn doanh nghiệp, gồm mảng ngoài vật liệu (VGC có khu công nghiệp).'});
}
// Giá thép CB300 và xi măng (thành phần của rổ vật liệu, bình quân 2024 = 100): chi phí chính của nhà thầu dân dụng.
function civilCostChart() {
  const K = X.basket; if (!K?.parts) return gap('chưa có chuỗi giá thép, xi măng theo tháng.');
  const i0 = K.months.findIndex((_, i) => fin(K.parts.steel[i]) || fin(K.parts.cement[i]));
  const ms = K.months.slice(i0);
  return lineChart('Giá thép CB300 và xi măng, chỉ số bình quân 2024 = 100', 'theo tháng · thành phần của rổ vật liệu nhà thầu', ms.map(mL), [{name: 'Thép CB300 Hòa Phát', color: '#3d4653', values: K.parts.steel.slice(i0).map(v => fin(v) ? Math.round(v * 10) / 10 : null)}, {name: 'Xi măng (Sở Xây dựng)', color: '#2a9fa3', values: K.parts.cement.slice(i0).map(v => fin(v) ? Math.round(v * 10) / 10 : null)}],
    {unit: 'chỉ số', digits: 1, src: `Sở Xây dựng qua ${ext('WiData', 'https://widata.vn/')} (xi măng) · Hòa Phát qua WiData (thép CB300); tự tính chỉ số`, note: 'Thép có chuỗi từ 6/2024 nên gốc thép là bình quân 6–12/2024. Chưa có chuỗi giá nhân công, cơ điện; chưa so với đơn giá hợp đồng.'});
}
function stonePriceChart() {
  const rs = WIC.stone_1x2?.records || []; if (!rs.length) return gap('chưa có chuỗi giá đá theo tháng.');
  return lineChart('Giá đá 1x2 công bố theo tháng (nghìn đồng/tấn)', 'Sở Xây dựng qua WiData · giá bán của doanh nghiệp có mỏ', rs.map(r => mL(r.date)), [{name: 'Đá 1x2', color: '#c98a00', values: rs.map(r => r.value)}], {unit: 'nghìn đ/tấn', digits: 1, src: `Sở Xây dựng qua ${ext('WiData', 'https://widata.vn/')} (chỉ tiêu 80968)`, note: 'Phạm vi địa phương theo WiData, khác giá công bố Hà Nội (đồng/m³) ở ô số. Giá đá tại công trình cao hơn giá công bố do phí vận chuyển.'});
}
// Ngày dữ liệu mới nhất của từng sub-tab: lấy từ chính các chuỗi trong sub-tab (không lấy ngày dựng trang).
const qOf = codes => { const i = lastQ(codes); return i >= 0 ? 'BCTC ' + qL(F.periods[i]) : null; };
const lastOf = rs => rs?.length ? rs.at(-1).date : null;
function asofOf(key) {
  const M = MACS(), gdp = lastOf(M.gdp_construction_nominal?.records), K = X.basket, kb = K ? K.months[K.values.findLastIndex(fin)] : null;
  const L = {
    market: [['GDP xây dựng', gdp ? `${+gdp.slice(5, 7)}T/${gdp.slice(0, 4)}` : null], ['tín dụng', mL(lastOf(M.credit_construction?.records))]],
    civil: [['giá thép, xi măng', mL(kb)], ['', qOf(CIV)]],
    infra: [['vốn NSNN', mL(lastOf(S.pi))], ['rổ vật liệu', mL(kb)], ['', qOf(INF)]],
    policy: [['văn bản', window.XD_POLICY?.as_of ? dmy(window.XD_POLICY.as_of) : null]],
    industry: [['sản lượng xi măng', mL(lastOf(S.cem))], ['IIP', mL(lastOf(M.iip_nonmetal?.records))], ['', qOf(MAT)]],
    cement: [['than', lastOf(S.coal) ? dmy(lastOf(S.coal)) : null], ['sản lượng', mL(lastOf(S.cem))], ['', qOf(CEM)]],
    stone: [['giá đá', mL(lastOf(WIC.stone_1x2?.records))], ['', qOf(STN)]],
    asphalt: [['SHFE', lastOf(S.asph) ? dmy(lastOf(S.asph)) : null], ['', qOf(ASP)]],
    glass: [['IIP', mL(lastOf(M.iip_nonmetal?.records))], ['', qOf(GLS)]]
  }[key] || [];
  const t = L.filter(x => x[1]).map(([l, d]) => (l ? l + ' ' : '') + d).join(' · ');
  return t ? 'Dữ liệu mới nhất: ' + t : '';
}
const GOALS = {
  market: 'Nhu cầu xây dựng chung: chuỗi số so cùng kỳ, hoạt động và tín dụng ngành.',
  civil: 'CTD, HBC: giá vật liệu → doanh thu và biên gộp → tiền thu từ chủ đầu tư.',
  infra: 'VCG, FCN, DPG, C4G, LCG: vốn đầu tư công và giá vật liệu → biên gộp → tiền thu từ chủ đầu tư.',
  policy: 'Vốn đầu tư công, đấu thầu và giá hợp đồng tác động thế nào tới doanh thu, biên gộp của nhà thầu và vật liệu.',
  bids: 'Nhà thầu hạ tầng trúng những gói nào, giá trị bao nhiêu, của chủ đầu tư nào — mẫu thu thập từ công bố thông tin, BCTN, báo chí.',
  industry: 'Bốn nhóm vật liệu cùng lúc: chuỗi số so cùng kỳ, doanh thu và biên gộp theo nhóm.',
  cement: 'HT1, BCC: giá than → sản lượng → tiêu thụ nội địa, xuất khẩu → biên gộp.',
  stone: 'VLB, KSB, DHA: công suất mỏ → giá đá → biên gộp.',
  asphalt: 'PLC: giá nhựa đường tham chiếu quốc tế → biên gộp.',
  glass: 'VGC: công suất → sản xuất sản phẩm khoáng phi kim → biên gộp.'
};
// Bảng nhiệt so cùng kỳ (sector-visuals.js dựng ở đầu tab Bức tranh cũ): mục đầu của sub-tab toàn ngành. Đặt trong câu hỏi thì
// sector-visuals.js thấy đã có bảng, không dựng lại thẻ trôi.
function heatPanel(num) {
  const heat = document.querySelector('#pane-mt2 .fsv-heat'); if (!heat) return null;
  if (!heat.querySelector('.pw-src')) heat.append(el('div', 'pw-src', `Nguồn: ${NSO()} (vốn NSNN, xi măng, xuất khẩu) · ICE (than Newcastle) · ${ext('SHFE', 'https://www.shfe.com.cn/eng/Market/Futures/')} (nhựa đường); tự tính so cùng kỳ`));
  return panel('heat', num, 'Chuỗi số nào đang tăng, chuỗi nào giảm so cùng kỳ?', heat, 'Mỗi ô so với cùng tháng năm trước của chính chuỗi đó; các chuỗi khác đơn vị, chỉ đọc chiều.');
}
/* ---------- 09/12/2026 (người dùng): chart time series mới cho Toàn thị trường, Dân dụng, Hạ tầng ----------
   Kỳ thiếu để trống (null), không nội suy, không điền 0. */
const qKey = d => d.slice(0, 4) + 'Q' + Math.ceil(+d.slice(5, 7) / 3);
// GDP xây dựng phát sinh từng quý = lũy kế đến quý − lũy kế quý trước cùng năm (Q1 = lũy kế Q1). Thiếu quý trước cùng năm → trống.
function gdpQuarterly() {
  const rs = MACS().gdp_construction_nominal?.records || []; if (!rs.length) return null;
  const cum = new Map(rs.map(r => [qKey(r.date), r.value]));
  const ks = [...cum.keys()].sort(), out = [];
  for (let y = +ks[0].slice(0, 4), q = +ks[0].slice(-1); `${y}Q${q}` <= ks.at(-1); q === 4 ? (y++, q = 1) : q++) {
    const k = `${y}Q${q}`, c = cum.get(k), prev = q === 1 ? 0 : cum.get(`${y}Q${q - 1}`);
    out.push({k, cum: fin(c) ? c : null, q: fin(c) && fin(prev) ? c - prev : null});
  }
  return out;
}
function gdpQChart() {
  const Q = gdpQuarterly(); if (!Q) return gap('chưa có chuỗi GDP xây dựng.');
  const yoyOf = i => { const a = Q[i]?.q, b = Q[i - 4]?.q; return fin(a) && fin(b) && b ? (a / b - 1) * 100 : null; };
  return lineChart('GDP xây dựng phát sinh từng quý', 'nghìn tỷ đồng · giá hiện hành · quý riêng', Q.map(r => qL(r.k)), [{name: 'GDP xây dựng trong quý', color: '#1D2678', values: Q.map(r => fin(r.q) ? Math.round(r.q / 100) / 10 : null)}],
    {native: 'bar', unit: 'nghìn tỷ đồng', digits: 1, zeroBase: true, src: `${SRCN('gdp_construction_nominal', 'Cục Thống kê')}; tự tính quý riêng`,
      detail: 'Cục Thống kê công bố GDP ngành xây dựng giá hiện hành lũy kế từ đầu năm. Quý riêng = lũy kế đến quý trừ lũy kế quý trước cùng năm; quý 1 = lũy kế quý 1. Thiếu số lũy kế quý trước cùng năm thì để trống. Số lũy kế ở chart "GDP xây dựng lũy kế, % so cùng kỳ" bên dưới. Số công bố lúc đó (sơ bộ), chưa gồm điều chỉnh năm sau; không dùng chuỗi giá so sánh vì năm gốc đổi từ 2026.',
      table: [['Quý', 'Lũy kế (nghìn tỷ)', 'Phát sinh quý (nghìn tỷ)', 'Quý riêng so cùng kỳ'], Q.map((r, i) => [qL(r.k), nf(fin(r.cum) ? r.cum / 1000 : null, 1), nf(fin(r.q) ? r.q / 1000 : null, 1), fin(yoyOf(i)) ? sg(yoyOf(i), 1) + '%' : '—']).reverse()]});
}
// Doanh thu thuần và CFO phát sinh từng quý của rổ mã (cộng các mã; thiếu số một mã thì để trống cả rổ cho chỉ tiêu đó).
// CFO trong XD_FIN là số quý riêng; năm có tổng 4 quý lệch số năm > 5% đã để trống khi dựng dữ liệu (scripts/build_xd_financials.py).
function revCfoChart(codes, title, scopeNote) {
  if (!F) return gap('chưa tải được BCTC quý.');
  const P = F.periods, s0 = qStart(), end = lastQ(codes) + 1, idx = P.slice(s0, end).map((_, j) => s0 + j);
  const rev = idx.map(i => sumQ(codes, 'revenue', i)), cfo = idx.map(i => sumQ(codes, 'cfo', i)), r1 = v => fin(v) ? Math.round(v) : null;
  const miss = codes.filter(t => F.data[t]).map(t => [t, idx.filter(i => !fin(F.data[t].cfo[i])).map(i => qL(P[i]))]).filter(x => x[1].length);
  return lineChart(title, 'tỷ đồng · quý riêng · cộng các mã', P.slice(s0, end).map(qL), [{name: 'Doanh thu thuần', color: '#1D2678', values: rev.map(r1)}, {name: 'CFO (lưu chuyển tiền thuần từ HĐKD)', color: '#2a9fa3', values: cfo.map(r1)}],
    {native: 'bar', unit: 'tỷ đồng', zeroBase: true, src: FIN_SRC, note: scopeNote,
      detail: `Cộng ${who(codes)} theo quý; một mã thiếu số ở quý nào thì cả rổ để trống chỉ tiêu đó ở quý ấy, không cộng thiếu. CFO là số quý riêng: năm có tổng 4 quý lệch số cả năm trên 5% bị để trống khi dựng dữ liệu, không lấy chênh lệch lũy kế khác năm tài chính.${miss.length ? ' Quý thiếu CFO: ' + miss.map(([t, q]) => `${t} ${q.join(', ')}`).join('; ') + '.' : ''}`,
      table: [['Quý', 'Doanh thu thuần (tỷ)', 'CFO (tỷ)', 'CFO ÷ doanh thu'], idx.map((i, j) => [qL(P[i]), nf(rev[j], 0), nf(cfo[j], 0), fin(rev[j]) && fin(cfo[j]) && rev[j] ? nf(cfo[j] / rev[j] * 100, 1) + '%' : '—']).reverse()]});
}
// Tiến độ gói thầu theo ngày công bố (data/xd-pkg-progress.js): trục tháng, tháng không có công bố để trống.
function pkgProgressChart(id) {
  const G = (window.XD_PKG_PROGRESS?.packages || []).find(x => x.id === id); if (!G?.points?.length) return gap('chưa có mốc tiến độ gói thầu có nguồn.');
  const pts = G.points.slice().sort((a, b) => a.date.localeCompare(b.date)), byM = new Map(pts.map(x => [x.date.slice(0, 7), x]));
  const ms = []; for (let k = pts[0].date.slice(0, 7); k <= pts.at(-1).date.slice(0, 7); k = (+k.slice(5) === 12 ? (+k.slice(0, 4) + 1) + '-01' : k.slice(0, 5) + String(+k.slice(5) + 1).padStart(2, '0'))) ms.push(k);
  const c = lineChart(`Tiến độ ${G.name}`, '% giá trị hợp đồng · lũy kế toàn gói · theo ngày công bố', ms.map(mL), [{name: G.name, color: '#2a9fa3', values: ms.map(k => byM.get(k)?.value ?? null)}],
    {native: 'bar', unit: '%', digits: 2, zeroBase: true, src: 'Báo Chính phủ',
      note: 'Giá trị thực hiện lũy kế của toàn gói so với hợp đồng, không phải tiến độ của riêng một nhà thầu trong liên danh.',
      detail: `${esc(G.definition)}. ${esc(G.contractor)}; chủ đầu tư ${esc(G.owner)}. Mỗi mốc lấy ngày công bố bài (bài không ghi ngày số liệu); tháng không có công bố để trống, không nối hay nội suy. Không đưa lên: ${(G.excluded || []).map(x => `${ext(dmy(x.date) + ' ' + nf(x.value, 1) + '%', x.url)} (${esc(x.why)})`).join('; ')}.`,
      table: [['Ngày công bố', '% giá trị hợp đồng', 'Câu gốc', 'Nguồn'], pts.map(x => [dmy(x.date), (x.approx ? '~' : '') + nf(x.value, 2), esc(x.quote), ext(x.source, x.url)]).reverse()]});
  // Mốc và link nguồn từng mốc ngay dưới chart. Thẻ này giữ link ra ngoài (data-fs-keep-links, như khối Trúng thầu)
  // theo yêu cầu 09/12/2026 "lưu đúng ngày và link nguồn từng mốc"; các thẻ khác vẫn gỡ link theo quy định 02/12/2026.
  c.dataset.fsKeepLinks = ''; c.querySelector('.pw-src').after(el('div', 'pw-src-note xd-pkg-src', 'Mốc: ' + pts.map(x => `${dmy(x.date)} ${x.approx ? 'khoảng ' : ''}${nf(x.value, (String(x.value).split('.')[1] || '').length)}% · ${ext('nguồn', x.url)}`).join(' — ')));
  return c;
}
function marketPane(p) {
  // 26/11/2026 (người dùng): bỏ mục "Nguồn cầu nào đang có dữ liệu?" (danh sách dẫn link).
  // 28/11/2026: ô số GDP (giá hiện hành), tín dụng — GDP giá so sánh đổi năm gốc từ 2026 nên không so cùng kỳ; vốn đầu tư công ở Thi công hạ tầng (nguồn việc của nhà thầu hạ tầng), ô số ở đó.
  // 08/12/2026 (người dùng): bỏ bảng nhiệt "Chuỗi số nào đang tăng, chuỗi nào giảm so cùng kỳ?". Giữ thẻ .fsv-heat ẩn trong pane
  // để sector-visuals.js thấy đã có bảng và không dựng lại thẻ trôi khi bấm tab.
  const heat = document.querySelector('#pane-mt2 .fsv-heat'); if (heat) { heat.hidden = true; p.append(heat); }
  p.append(kpiTiles([kGdp(), kCred()]) || '',
    // 09/12/2026 (người dùng): GDP phát sinh từng quý mở nhóm; lũy kế % so cùng kỳ và tín dụng theo tháng theo sau, hai chart GDP tách riêng.
    panel('activity', '1.1', 'Hoạt động xây dựng đang tăng nhanh hay chậm lại?', [gdpQChart(), take('xd-31')]),
    panel('credit', '1.2', 'Tín dụng cho ngành xây dựng tăng bao nhiêu?', take('xd-30')));
}
function projectsPane(p) {
  p.append(panel('projects', '2.1', 'Dự án trọng điểm: vốn từ đâu, gói thầu nào, đang ở bước nào, doanh nghiệp nào liên quan?', projectMaster(), 'Một bảng dự án chính cho cả ba dashboard Xây dựng, VLXD, Đầu tư công & BOT; các trang khác dẫn về đúng dòng.'));
}
function publicPane(p) {
  // 26/11/2026 (người dùng): bỏ mục 2.0 "Hai chuỗi số khác nhau thế nào?"; phạm vi từng chuỗi vẫn ghi ở ô số và ⓘ của từng chart.
  p.append(kpiTiles([(() => { const a = ytd(S.pi || []); return a ? ['Vốn NSNN thực hiện lũy kế', nf(a.cur / 1000, 0), 'nghìn tỷ đồng', `${sg(a.yoy, 1)}% so cùng kỳ`, `${a.m}T/${a.y} · Cục Thống kê`] : null; })(),
    (() => { const l = (X.WEEK || []).at(-1); return l ? ['Giải ngân / kế hoạch', nf(l[2], 1), '%', 'chưa có số cùng mốc 2025', `lũy kế đến ${l[0]}/2026 · Bộ Tài chính`] : null; })()]) || '',
  flow([['xd-st-plan', 'Bước 1', 'Kế hoạch vốn'], ['xd-st-disb', 'Bước 2', 'Vốn thực hiện & giải ngân'], ['xd-st-prog', 'Bước 3', 'Tiến độ dự án, gói thầu']]),
  stage('plan', 'Bước 1', 'Kế hoạch vốn'),
  panel('plan2026', '2.1', 'Kế hoạch vốn 2026 bao nhiêu, đã giải ngân bao nhiêu?', take('xd-42')),
  stage('disb', 'Bước 2', 'Vốn thực hiện & giải ngân'),
  panel('nso', '2.2', 'Vốn NSNN thực hiện theo tháng (Cục Thống kê) tăng bao nhiêu?', grid2(take('xd-40'), take('xd-41'))),
  panel('mof', '2.3', 'Giải ngân theo kế hoạch (Bộ Tài chính) đạt bao nhiêu % so cùng kỳ?', take('xd-43'), 'Đường đua giải ngân: đường Bộ Tài chính là số thực tế theo mốc báo cáo; đường NSO là phép tính tham chiếu.'),
  stage('prog', 'Bước 3', 'Tiến độ dự án, gói thầu'),
  panel('pubproj', '2.4', 'Dự án đầu tư công đang ở bước nào?', projectList(x => /Đầu tư công/.test(x.capital))));
}
// 26/11/2026 (người dùng): bỏ khâu "Ký mới, backlog", "Thi công, nghiệm thu", "Đầu tư dự án BOT"; tách thành 3 tab con ở 2 dashboard.
// 28/11/2026 (khung chuẩn Điện): mỗi phân khúc đi theo luồng Đầu vào → Sản xuất → Đầu ra, câu hỏi nào cũng có chart trả lời chính.
function civilPane(p) {
  p.append(kpiTiles([kRev(CIV, 'Doanh thu quý CTD + HBC', '?section=civil&g=civil-make#mt2'), kGm(CIV, 'Biên gộp CTD + HBC', '?section=civil&g=civil-make#mt2'), kRecv(CIV, '?section=civil&g=civil-out#mt2'), kAdv(CIV, '?section=civil&g=civil-out#mt2')]) || '',
    // 09/12/2026 (người dùng): thứ tự Doanh thu và biên gộp → Giá thép, xi măng → Dòng tiền và phải thu.
    flow([['xd-st-civil-make', 'Kết quả', 'Doanh thu và biên gộp'], ['xd-st-civil-in', 'Chi phí', 'Giá thép, xi măng'], ['xd-st-civil-out', 'Dòng tiền', 'Dòng tiền và phải thu']]),
    stage('civil-make', 'Kết quả', 'Doanh thu và biên gộp'),
    panel('civil-m', '2.1', 'Biên gộp nhà thầu dân dụng đang cải thiện hay thu hẹp?', [gmChart(CIV), revChart(CIV, 'Doanh thu thuần CTD, HBC theo quý (tỷ đồng)', 'CTD có năm tài chính 1/7–30/6; quý theo ngày kết thúc kỳ BCTC.')]),
    stage('civil-in', 'Chi phí', 'Giá thép, xi măng'),
    panel('civil-cost', '2.2', 'Giá thép, xi măng — chi phí chính của nhà thầu dân dụng — đang tăng hay giảm?', civilCostChart()),
    stage('civil-out', 'Dòng tiền', 'Dòng tiền và phải thu'),
    panel('civil-cash', '2.3', 'Tiền thu từ chủ đầu tư có theo kịp doanh thu không?', [revCfoChart(CIV, 'Doanh thu thuần và CFO từng quý, CTD + HBC', 'Số hợp nhất toàn doanh nghiệp. CTD năm tài chính 1/7–30/6, quý căn theo ngày kết thúc kỳ BCTC.'), recvChart(CIV)]));
}
function infraPane(p) {
  const basket = take('xd-72'); if (basket) { basket.querySelector('.pw-src') || basket.append(el('div', 'pw-src', 'Nguồn: ' + BASKET_SRC)); basket.append(el('div', 'pw-src-note', BASKET_W)); }
  block('xd-71')?.remove(); // 26/11/2026 (người dùng): bỏ thẻ chỉ số giá xây dựng Bắc Ninh Q3/2026
  // 28/11/2026: vốn NSNN thực hiện theo tháng (Cục Thống kê, tự cập nhật) là nguồn việc của nhà thầu hạ tầng → khâu Đầu vào.
  // Thẻ kế hoạch so giải ngân, đường đua giải ngân (số Bộ Tài chính nhập tay) vẫn bỏ theo quyết định 27/11/2026.
  p.append(kpiTiles([kPi(), kBasket(), kGm(INF, 'Biên gộp 5 nhà thầu hạ tầng', '?section=infra&g=infra-make#mt2'), kRecv(INF, '?section=infra&g=infra-out#mt2')]) || '',
    // 09/12/2026 (người dùng): Vốn đầu tư công theo tháng → Tiến độ gói thầu → Doanh thu và biên gộp → Chi phí vật liệu → Dòng tiền và phải thu.
    flow([['xd-st-infra-in', 'Nguồn việc', 'Vốn đầu tư công'], ['xd-st-infra-prog', 'Thi công', 'Tiến độ gói thầu'], ['xd-st-infra-make', 'Kết quả', 'Doanh thu, biên gộp, vật liệu'], ['xd-st-infra-out', 'Dòng tiền', 'Dòng tiền và phải thu']]),
    stage('infra-in', 'Nguồn việc', 'Vốn đầu tư công'),
    panel('infra-pub', '3.1', 'Vốn đầu tư công — nguồn việc của nhà thầu hạ tầng — đang tăng hay giảm?', [take('xd-40'), take('xd-41')], 'Vốn NSNN thực hiện (Cục Thống kê), khác phạm vi số giải ngân theo kế hoạch của Bộ Tài chính.'),
    stage('infra-prog', 'Thi công', 'Tiến độ gói thầu'),
    panel('infra-prog', '3.2', 'Gói thầu lớn đang thi công tới đâu?', pkgProgressChart('long-thanh-5-10'), 'Chỉ đưa mốc đúng gói, cùng định nghĩa, có nguồn chủ đầu tư, ban QLDA hoặc Báo Chính phủ.'),
    stage('infra-make', 'Kết quả', 'Doanh thu, biên gộp, vật liệu'),
    panel('infra-m', '3.3', 'Biên gộp nhà thầu hạ tầng đang cải thiện hay thu hẹp?', [gmChart(INF, 'Biên gộp theo quý (%)', 'Số toàn doanh nghiệp; VCG, DPG, LCG gồm mảng ngoài xây lắp.'), revChart(INF, 'Doanh thu thuần 5 nhà thầu hạ tầng theo quý (tỷ đồng)', 'Số toàn doanh nghiệp; VCG, DPG, LCG gồm mảng ngoài xây lắp.')]),
    panel('infra-cost', '3.4', 'Chi phí vật liệu của nhà thầu đường tăng bao nhiêu?', basket, 'Rổ giá vật liệu đặt cạnh biên gộp; chưa so với đơn giá hợp đồng.'),
    stage('infra-out', 'Dòng tiền', 'Dòng tiền và phải thu'),
    panel('infra-cash', '3.5', 'Tiền thu từ chủ đầu tư có theo kịp doanh thu không?', [revCfoChart(INF, 'Doanh thu thuần và CFO từng quý, 5 nhà thầu hạ tầng', 'Số hợp nhất toàn doanh nghiệp: VCG, DPG, LCG gồm mảng ngoài xây lắp (bất động sản, năng lượng).'), recvChart(INF)]));
}
// 03/12/2026 (người dùng): tab 04 Đầu tư & khai thác BOT của trang Xây dựng là BOT Infrastructure Monitor (xd-bot*.js, data/bot-data.js);
// trang Đầu tư công & BOT cũ (variant publicbot) giữ botPane.
function botTabPane(p) { if (VAR === 'contractor' && window.XdBot && window.BOT_DATA) { XdBot.mount(p); return; } botPane(p); }
function botPane(p) {
  p.append(stage('bot-toll', 'Khâu 1', 'Vận hành, thu phí'),
    panel('bot-t', '3.1', 'Doanh thu thu phí và lưu lượng trạm thay đổi thế nào?', take('xd-70')),
    stage('bot-margin', 'Khâu 2', 'Doanh thu và biên'),
    panel('bot-m', '3.2', 'Biên gộp doanh nghiệp BOT đi thế nào?', gmChart(BOT, 'Biên gộp theo quý (%)', 'Số hợp nhất gồm thu phí, xây lắp và mảng khác (CII, HUT có bất động sản).')),
    panel('bot-p', '3.3', 'Dự án BOT đang ở bước nào?', projectList(x => x.segment === 'BOT & thu phí')));
}
// VLXD › 01 Toàn ngành (28/11/2026): bảng nhiệt so cùng kỳ + doanh thu, biên gộp theo bốn nhóm vật liệu (BCTC quý).
function industryPane(p) {
  p.append(kpiTiles([kCemYtd(), kCexpYtd(), kIip(), kGm(MAT, 'Biên gộp 7 doanh nghiệp vật liệu', '?section=industry&g=ind-gm#mt2')]) || '',
    heatPanel('1.1') || '',
    panel('ind-gm', '1.2', 'Nhóm vật liệu nào đang giữ được biên gộp?', segChart('gm')),
    panel('ind-rev', '1.3', 'Doanh thu nhóm vật liệu nào đang tăng, nhóm nào giảm?', segChart('rev')));
}
function cementPane(p) {
  block('xd-23')?.remove(); // 02/12/2026 (người dùng): bỏ chart Cung – cầu xi măng 2025
  block('xd-61')?.remove(); // 26/11/2026 (người dùng): bỏ bảng "Xi măng: công suất, kế hoạch, kết quả 6T/2026"
  p.append(kpiTiles([kCem(), kCoal(), kCp(), kGm(CEM, 'Biên gộp HT1 + BCC', '?section=cement&g=cement-price#mt2')]) || '',
    flow([['xd-st-cement-input', 'Đầu vào', 'Giá than'], ['xd-st-cement-output', 'Sản xuất', 'Sản lượng'], ['xd-st-cement-sales', 'Đầu ra', 'Tiêu thụ nội địa, xuất khẩu'], ['xd-st-cement-price', 'Kết quả', 'Biên gộp']]),
    stage('cement-input', 'Đầu vào', 'Giá than'),
    panel('cement-coal', '2.1', 'Giá than — nhiên liệu chính của lò nung — đang tăng hay giảm?', coalChart()),
    stage('cement-output', 'Sản xuất', 'Sản lượng'),
    panel('cement-out', '2.2', 'Sản lượng xi măng đang tăng hay giảm?', take('xd-20')),
    stage('cement-sales', 'Đầu ra', 'Tiêu thụ nội địa, xuất khẩu'),
    panel('cement-exp', '2.3', 'Xuất khẩu clinker, xi măng đang tăng hay giảm?', take('xd-21'), 'Đơn vị triệu USD.'),
    stage('cement-price', 'Kết quả', 'Biên gộp'),
    panel('cement-m', '2.4', 'Biên gộp HT1, BCC đang cải thiện hay thu hẹp?', [gmChart(CEM, 'Biên gộp HT1, BCC theo quý (%)', 'Số hợp nhất toàn doanh nghiệp.'), revChart(CEM, 'Doanh thu thuần HT1, BCC theo quý (tỷ đồng)')]));
}
function stonePane(p) {
  // 26/11/2026 (người dùng): bỏ khâu "Mỏ, giấy phép" (bảng xd-63); nguồn từng mã của bảng công suất lấy từ cột Nguồn của bảng đó.
  const x63 = block('xd-63'), srcOfTk = t => { const tr = [...(x63?.querySelectorAll('tbody tr') || [])].find(r => r.cells[0]?.textContent.trim() === t); return tr ? tr.cells[tr.cells.length - 1].innerHTML : '<span class="xd-na">—</span>'; };
  const cap = card(`<div class="chart-title">Công suất khai thác được phép và vùng cung ứng</div><div class="chart-sub">theo công bố doanh nghiệp · vùng theo vị trí mỏ</div><div class="tablewrap" data-no-fold><table class="xd-t" data-no-fold><thead><tr><th>Mã</th><th>Công suất khai thác</th><th>Vùng</th><th>Công trình được cung ứng (có nguồn xác nhận)</th><th>Nguồn</th></tr></thead><tbody>
    <tr><td><span class="xd-tk">VLB</span></td><td>5,7 triệu m³/năm; 5 mỏ, trữ lượng trên 86 triệu m³</td><td>Đồng Nai</td><td>Sân bay Long Thành: cấp 1,6 triệu m³</td><td>${srcOfTk('VLB')}</td></tr>
    <tr><td><span class="xd-tk">KSB</span></td><td>Đá 2026 ~4 triệu m³; mỏ Tân Mỹ 2,2 triệu m³/năm; giấy phép mỏ Phước Vĩnh hết 6/2027</td><td>Bình Dương cũ (TP.HCM)</td><td><span class="xd-na">Chưa có nguồn xác nhận quan hệ cung ứng</span></td><td>${srcOfTk('KSB')}</td></tr>
    <tr><td><span class="xd-tk">DHA</span></td><td>3 mỏ 1,606 triệu m³/năm; Tân Cang 3 trữ lượng còn lại ~8,2 triệu m³ (31/12/2024)</td><td>Đồng Nai</td><td><span class="xd-na">Chưa có nguồn xác nhận; nhu cầu đá Long Thành ~18 triệu m³ (số 2025) là nhu cầu dự án, không phải hợp đồng của DHA</span></td><td>${srcOfTk('DHA')} · FPTS 21/08/2025 (trữ lượng)</td></tr></tbody></table></div><div class="pw-src">Nguồn: cột Nguồn từng dòng</div>`);
  x63?.remove();
  // 26/11/2026 (người dùng): bỏ khâu "Giá, chi phí giao tới công trình" (giá công bố Hà Nội xd-24, giá tại công trình phía Nam xd-62,
  // biến động giá T6/2025). Giá đá 1x2, cát vàng Hà Nội vẫn ở ô số đầu tab.
  ['xd-24', 'xd-62'].forEach(id => block(id)?.remove());
  p.append(kpiTiles([kStone(), kSand(), kStoneWi(), kGm(STN, 'Biên gộp VLB + KSB + DHA', '?section=stone&g=stone-m#mt2')]) || '',
    flow([['xd-st-stone-cap', 'Đầu vào', 'Mỏ, công suất được phép'], ['xd-st-stone-price', 'Đầu ra', 'Giá đá công bố'], ['xd-st-stone-eff', 'Kết quả', 'Biên gộp']]),
    stage('stone-cap', 'Đầu vào', 'Mỏ, công suất được phép'),
    panel('stone-c', '3.1', 'Doanh nghiệp đá được phép khai thác bao nhiêu, cung cho vùng nào?', cap, 'Chỉ gắn mỏ với công trình khi có nguồn xác nhận quan hệ cung ứng.'),
    stage('stone-price', 'Đầu ra', 'Giá đá công bố'),
    panel('stone-p', '3.2', 'Giá đá 1x2 đang tăng hay đi ngang?', stonePriceChart()),
    stage('stone-eff', 'Kết quả', 'Biên gộp'),
    panel('stone-m', '3.3', 'Biên gộp VLB, KSB, DHA đang cải thiện hay thu hẹp?', [gmChart(STN, 'Biên gộp VLB, KSB, DHA theo quý (%)', 'Số hợp nhất toàn doanh nghiệp.'), revChart(STN, 'Doanh thu thuần VLB, KSB, DHA theo quý (tỷ đồng)')]));
}
function asphaltPane(p) {
  const x22 = take('xd-22'); if (x22) x22.append(el('div', 'pw-src-note', 'SHFE là giá hợp đồng tương lai nhựa đường sàn Thượng Hải (CNY/tấn), dùng làm giá tham chiếu quốc tế; không phải giá nhà thầu mua trong nước.'));
  // 26/11/2026 (người dùng): bỏ khâu "Giá mua trong nước" (bảng PLC xd-64) và "Chi phí thi công".
  block('xd-64')?.remove();
  p.append(kpiTiles([kAsph(), kRev(ASP, 'Doanh thu quý PLC', '?section=asphalt&g=asph-m#mt2'), kGm(ASP, 'Biên gộp PLC', '?section=asphalt&g=asph-m#mt2')]) || '',
    flow([['xd-st-asph-ref', 'Đầu vào', 'Giá tham chiếu quốc tế'], ['xd-st-asph-eff', 'Kết quả', 'Doanh thu và biên gộp PLC']]),
    stage('asph-ref', 'Đầu vào', 'Giá tham chiếu quốc tế'),
    panel('asph-r', '4.1', 'Giá nhựa đường tham chiếu (SHFE) đang tăng hay giảm?', x22),
    stage('asph-eff', 'Kết quả', 'Doanh thu và biên gộp PLC'),
    panel('asph-m', '4.2', 'Biên gộp PLC có giữ được khi giá nhựa đường tăng không?', [gmChart(ASP, 'Biên gộp PLC theo quý (%)', 'Số hợp nhất toàn doanh nghiệp, gồm dầu nhờn, hóa chất; chưa có số riêng mảng nhựa đường theo quý.'), revChart(ASP, 'Doanh thu thuần PLC theo quý (tỷ đồng)')]));
}
function glassPane(p) {
  p.append(kpiTiles([kIip(), kRev(GLS, 'Doanh thu quý VGC', '?section=glass&g=glass-eff#mt2'), kGm(GLS, 'Biên gộp VGC (hợp nhất)', '?section=glass&g=glass-eff#mt2')]) || '',
    flow([['xd-st-glass-cap', 'Đầu vào', 'Công suất'], ['xd-st-glass-sales', 'Sản xuất', 'Sản xuất khoáng phi kim'], ['xd-st-glass-eff', 'Kết quả', 'Doanh thu và biên gộp VGC']]),
    stage('glass-cap', 'Đầu vào', 'Công suất'),
    panel('glass-c', '5.1', 'VGC có công suất, kế hoạch và kết quả thế nào?', take('xd-65')),
    stage('glass-sales', 'Sản xuất', 'Sản xuất khoáng phi kim'),
    panel('glass-s', '5.2', 'Sản xuất sản phẩm khoáng phi kim đang tăng hay chậm lại?', [take('xd-25'), gap('chưa có giá bán kính, gạch theo kỳ.')], 'IIP gộp xi măng, gạch, kính; không tách riêng kính, gạch.'),
    stage('glass-eff', 'Kết quả', 'Doanh thu và biên gộp VGC'),
    panel('glass-e', '5.3', 'Biên gộp VGC đang cải thiện hay thu hẹp?', [gmChart(GLS, 'Biên gộp VGC theo quý (%)', 'Số hợp nhất gồm cả khu công nghiệp. Số riêng mảng vật liệu chỉ có khi doanh nghiệp công bố: doanh thu kính Q1/2026 792 tỷ đồng (+214%) theo bảng VGC.'), revChart(GLS, 'Doanh thu thuần VGC theo quý (tỷ đồng)', 'Gồm cả khu công nghiệp.'), gap('báo cáo bộ phận theo quý của VGC chưa có trong dữ liệu.')]));
}
// Trúng thầu (sub-tab thêm sau Chính sách, 09/12/2026 người dùng chốt; không đổi số/thứ tự các sub-tab có sẵn): kết quả trúng thầu
// của mã ngành Xây dựng từ Finsuccess Data Center (data/procurement/, chỉ ngành "Xay-dung"). Dựng bằng FSProcurementView dùng chung
// (Dau-thau/app/procurement.js) ở lần đầu mở sub-tab: dữ liệu chỉ tải lúc đó, mọi chart đọc cùng một dataset_version.
// Link nguồn trong khối này bấm được (ngoại lệ §59, xem source-label.js, [data-fs-keep-links]).
let bidsHost = null;
function bidsPane(p) { bidsHost = el('div', 'xd-bids'); p.append(bidsHost); }
function bidsShow() {
  if (!bidsHost) return;
  if (!window.FSProcurementView) { if (!bidsHost.firstChild) bidsHost.append(gap('không tải được trình hiển thị dữ liệu đấu thầu.')); return; }
  FSProcurementView.mount(bidsHost, {sector: 'Xay-dung', base: '../data/procurement/'}).then(P => {
    const as = P && P.asOf && P.asOf(), t = bidsHost.closest('.pp-pane')?.querySelector('.pp-asof');
    if (as && t) t.textContent = 'Dữ liệu mới nhất: ' + dmy(as);
  });
}
// Chính sách (sub-tab cuối): 03/12/2026 theo khuôn Điện. Khối #xd-policy (app/xd-policy.js vẽ từ data/xd-policy.js, nguồn data/construction/policy.json)
// được dời vào đây; 3 nhóm × 6 module, mỗi module một chart. Bảng văn bản cũ (xd-50) đã gỡ; văn bản vẫn ở data/construction/hub.json.
function policyPane(p) {
  const n = document.getElementById('xd-policy');
  if (!n) { LOG('thiếu xd-policy'); return; }
  const b = block('xd-50'); if (b) b.remove();
  n.classList.add('of-wide'); p.append(n);
  const q = new URL(location.href).searchParams;
  const k = q.get('pm') || q.get('policy'); if (k) window.XdPolicy?.open(k); else window.XdPolicy?.open(null);
}

/* ---------- Tài chính ngành (#mt14): 4 tab loại hình doanh nghiệp (26/11/2026, người dùng) ----------
   Cùng một thanh tab ở cả 01 Tài chính ngành và 02 Doanh nghiệp niêm yết; chọn một loại hình là đổi cả hai. URL ?fin=…&m=<nhóm>#mt14. */
const MODEL_TABS = (F?.groups || []).filter(g => CFG.groups.includes(g.id)).map((g, i) => [g.id, String(i + 1).padStart(2, '0'), g.label, g.color]);
let MODEL = MODEL_TABS[0]?.[0] || 'civil';
const BARS = [];
function modelBar() {
  const nav = el('div', 'xd-mtabs'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Loại hình doanh nghiệp');
  MODEL_TABS.forEach(([k, n, l, c]) => { const b = el('button', 'xd-mtab', `<i style="background:${c}"></i><span>${n}</span>${esc(l)}<small>${(F.companies || []).filter(x => x.group === k).length} mã</small>`); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.xdModel = k; nav.append(b); });
  nav.addEventListener('click', e => { const b = e.target.closest('[data-xd-model]'); if (b) navigate(`?fin=${TABS.mt14?.cur || 'fin'}&m=${b.dataset.xdModel}#mt14`, true, true); });
  nav.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; e.preventDefault(); const ks = MODEL_TABS.map(x => x[0]), n = ks[(ks.indexOf(MODEL) + d + ks.length) % ks.length]; navigate(`?fin=${TABS.mt14?.cur || 'fin'}&m=${n}#mt14`, true, true); nav.querySelector(`[data-xd-model="${n}"]`)?.focus(); });
  BARS.push(nav); return nav;
}
const MPANES = {};
function setModel(k) {
  if (!MODEL_TABS.some(x => x[0] === k)) k = MODEL_TABS[0]?.[0];
  MODEL = k;
  BARS.forEach(nav => [...nav.children].forEach(b => { const on = b.dataset.xdModel === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; b.classList.toggle('active', on); }));
  Object.entries(MPANES).forEach(([g, d]) => { d.hidden = g !== k; });
  window.XdFinance?.setGroup(k);
  refit(document.getElementById('pane-mt14')); setTimeout(() => dispatchEvent(new Event('pv:toc')), 120);
}
const BASKET_NOTE = 'Rổ ngành của VNDirect, thành phần khác nhóm loại hình của dashboard';
function basketBlock(codes) {
  const BY = PUB.sector_ratio?.by_sector || {};
  const ks = Object.keys(BY).filter(k => (BY[k].members || []).some(m => codes.includes(m)));
  if (!ks.length) return gap('chưa có rổ định giá ngành chứa các mã này.');
  const cols = ['#1D2678', '#2a9fa3', '#c98a00', '#861C52'];
  const dates = [...new Set(ks.flatMap(k => BY[k].records.map(r => r[0])))].sort().filter((_, i, a) => (a.length - 1 - i) % 5 === 0).slice(-110);
  const ser = ks.map((k, i) => { const m = new Map(BY[k].records.map(r => [r[0], r[2]])); return {name: 'P/B ' + BY[k].name, color: cols[i % cols.length], values: dates.map(d => m.get(d) ?? null)}; });
  const ch = lineChart('P/B rổ ngành theo phiên (lần)', 'mỗi 5 phiên · rổ ngành VNDirect có chứa mã của nhóm', dates.map(dmy), ser, {unit: 'lần', digits: 2, src: ext('VNDirect · chỉ số định giá ngành', PUB.sector_ratio?.url || 'https://www.vndirect.com.vn/'), note: BASKET_NOTE + '; vốn hóa và thành phần ở bảng dưới.'});
  const tbl = card(`<div class="tablewrap" data-no-fold><table class="xd-t" data-no-fold data-fs-tl="1"><thead><tr><th>Rổ ngành</th><th>Thành phần</th><th>P/E</th><th>P/B</th><th>Vốn hóa (tỷ đ)</th><th>Phiên</th></tr></thead><tbody>${ks.map(k => { const l = BY[k].records.at(-1); return `<tr><td><b>${esc(BY[k].name)}</b></td><td>${(BY[k].members || []).map(m => `<span class="xd-tk"${codes.includes(m) ? '' : ' style="opacity:.55"'}>${m}</span>`).join('')}</td><td class="n">${nf(l?.[1], 1)}x</td><td class="n">${nf(l?.[2], 2)}x</td><td class="n">${nf(l?.[3], 0)}</td><td class="n">${dmy(l?.[0])}</td></tr>`; }).join('')}</tbody></table></div><div class="pw-src">Nguồn: ${ext('VNDirect · chỉ số định giá ngành', PUB.sector_ratio?.url || 'https://www.vndirect.com.vn/')}</div><div class="pw-src-note">Mã mờ là mã trong rổ nhưng thuộc nhóm loại hình khác.</div>`);
  return [ch, tbl];
}
function finRows(codes) {
  if (!F) return gap('chưa tải được BCTC quý.');
  const P = F.periods, comps = F.companies.filter(c => codes.includes(c.ticker));
  const row = c => { const d = F.data[c.ticker]; if (!d) return ''; let i = P.length - 1; while (i >= 0 && !fin(d.revenue[i])) i--; const T = k => i >= 3 && d[k].slice(i - 3, i + 1).every(fin) ? d[k].slice(i - 3, i + 1).reduce((a, b) => a + b, 0) : null; const adv = fin(d.adv_customers[i]) ? d.adv_customers[i] + (d.adv_customers_lt[i] || 0) : null, rv = T('revenue');
    return `<tr><td><span class="xd-tk">${c.ticker}${c.mixed ? '*' : ''}</span></td><td>${esc((c.note || '').split(':')[1] || c.note || '')}${c.ticker === 'CTD' ? '<br><span class="xd-na">năm tài chính 1/7–30/6</span>' : ''}</td><td class="n">${qL(P[i])}</td><td class="n">${nf(rv)}</td><td class="n">${nf(T('npat'))}</td><td class="n">${nf(T('npat_parent'))}</td><td class="n">${fin(adv) && rv ? nf(adv / rv, 2) : '—'}</td><td class="n">${fin(d.receivables[i]) && rv ? nf(d.receivables[i] / rv, 2) : '—'}</td></tr>`; };
  return card(`<div class="tablewrap" data-no-fold><table class="xd-t" data-no-fold><thead><tr><th>Mã</th><th>Hoạt động</th><th>Kỳ BCTC</th><th>Doanh thu TTM (tỷ đ)</th><th>LNST hợp nhất TTM</th><th>LNST thuộc cổ đông mẹ TTM</th><th>Ứng trước / Doanh thu TTM (lần)</th><th>Phải thu KH / Doanh thu TTM (lần)</th></tr></thead><tbody>${comps.map(row).join('')}</tbody></table></div>
    <div class="pw-src">Nguồn: ${ext('BCTC hợp nhất theo quý (VNDirect finfo)', 'https://api-finfo.vndirect.com.vn/v4/financial_statements')}; tự tính TTM</div><div class="pw-src-note">LNST hợp nhất gồm lợi ích cổ đông không kiểm soát; LNST thuộc cổ đông công ty mẹ là phần của cổ đông doanh nghiệp. Ứng trước = người mua trả tiền trước ngắn + dài hạn (số dư). Phải thu KH = phải thu khách hàng ngắn hạn (số dư), không gồm phải thu theo tiến độ HĐXD. Dấu * là đa ngành: số gồm mảng khác.</div>`);
}
// Hợp đồng, liên danh, backlog: tách giá trị toàn gói, phần của doanh nghiệp, backlog công bố (từ bảng doanh nghiệp xd-60).
const NA = '<span class="xd-na">chưa công bố</span>';
const CONTRACTS = [['CTD', 'Lego, Nhà hát Opera, sân bay Gia Bình', NA, NA, '~65.000'], ['HBC', 'Hợp đồng nước ngoài 72 triệu USD (2026)', NA, NA, '&gt;15.000'],
  ['VCG', 'Long Thành gói 5.10 (liên danh Vietur)', '&gt;35.000', NA, NA], ['FCN', 'Sân bay Gia Bình', NA, '~1.600', '~10.000'], ['DPG', 'Cầu Trần Hưng Đạo; Vành đai 4', NA, '2.896; 1.221', '&gt;8.000 (xây lắp)'],
  ['C4G', 'Cầu Ninh Cường; ký mới 2025', NA, '~453; &gt;2.700', NA], ['LCG', 'Đường Di sản Hưng Yên; cao tốc Nội Bài – Lào Cai', NA, '1.140; ~1.400', NA], ['HHV', 'Ký mới 2026', NA, '~2.000', NA]];
function contractsFor(codes) {
  const L = CONTRACTS.filter(r => codes.includes(r[0])); if (!L.length) return gap('doanh nghiệp vật liệu không công bố backlog hợp đồng; sản lượng, công suất ở Bức tranh ngành (Xi măng, Đá & cát, Nhựa đường, Kính & gạch).');
  // Nguồn từng mã lấy từ cột Nguồn của bảng kế hoạch/backlog gốc (xd-60, giữ bản sao trong XD_SHARE.players).
  const srcOfTk = t => { const tr = [...(X.players?.querySelectorAll('tbody tr') || [])].find(r => r.cells[0]?.textContent.trim() === t); return tr ? tr.cells[tr.cells.length - 1].innerHTML : '<span class="xd-na">—</span>'; };
  return card(`<div class="tablewrap" data-no-fold><table class="xd-t" data-no-fold><thead><tr><th>Mã</th><th>Hợp đồng, gói thầu</th><th>Giá trị toàn gói (tỷ đ)</th><th>Phần thuộc doanh nghiệp (tỷ đ)</th><th>Backlog công bố (tỷ đ)</th><th>Nguồn</th></tr></thead><tbody>${L.map(r => `<tr><td><span class="xd-tk">${r[0]}</span></td><td>${r[1]}</td>${r.slice(2).map(x => x === NA ? `<td>${x}</td>` : `<td class="n">${x}</td>`).join('')}<td>${srcOfTk(r[0])}</td></tr>`).join('')}</tbody></table></div>
    <div class="pw-src">Nguồn: cột Nguồn từng dòng (báo cáo, bài báo về kết quả kinh doanh 6T/2026 của doanh nghiệp)</div><div class="pw-src-note">Giá trị toàn gói liên danh không phải phần của doanh nghiệp; ô "chưa công bố" là nguồn đã mở chưa nêu. Backlog là số doanh nghiệp tự công bố, kỳ khác nhau.</div>`);
}
// Bảng so sánh tài chính & xu hướng theo quý (financial-comparison.js, company-trend.js) dựng riêng cho từng nhóm: lọc dữ liệu
// chung chỉ trong lúc dựng rồi trả lại.
function comparisonFor(codes, g) {
  if (!window.FinancialComparison) return null;
  const host = el('section', 'financial-comparison'); const cc = window.COMPANY_COMPARISON, cq = window.COMPANY_QUARTERLY;
  try {
    if (cc) window.COMPANY_COMPARISON = {...cc, companies: (cc.companies || []).filter(r => r.sector !== 'construction' || codes.includes(r.symbol))};
    if (cq) window.COMPANY_QUARTERLY = {...cq, companies: (cq.companies || []).filter(r => r.sector !== 'construction' || codes.includes(r.symbol))};
    window.FinancialComparison.mount(host, {sector: 'construction', sources: el('div')});
  } catch (e) { LOG('compare-' + g + ':' + e.message); } finally { window.COMPANY_COMPARISON = cc; window.COMPANY_QUARTERLY = cq; }
  host.querySelectorAll('[id]').forEach(n => { n.id = n.id + '-' + g; });
  host.querySelectorAll('label[for]').forEach(n => { n.htmlFor = n.htmlFor + '-' + g; });
  return host.children.length ? host : null;
}
function rowsOf(src, keep) { if (!src) return null; const c = src.cloneNode(true); c.removeAttribute('data-block-id'); c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(n => n.removeAttribute('id')); let n = 0; c.querySelectorAll('tbody tr').forEach(tr => { if (keep(tr)) n++; else tr.remove(); }); return n ? c : null; }
function companiesPane(p) {
  const V = window.COMPANY_VALUATION?.companies || {};
  const comps = F?.companies || [];
  const bk = block('xd-74'), players = block('xd-04');
  if (bk) { srcOf(bk); bk.querySelector('.pw-src') || bk.append(el('div', 'pw-src', `Nguồn: ${ext('VNDirect finfo · BCTC quý', 'https://api-finfo.vndirect.com.vn/v4/financial_statements')}; tự tính`)); }
  if (players) srcOf(players);
  MODEL_TABS.forEach(([g, num, label]) => {
    const codes = comps.filter(c => c.group === g).map(c => c.ticker);
    const d = el('div', 'xd-mpane'); d.dataset.model = g; d.hidden = true; MPANES[g] = d;
    const quick = card(`<div class="kc-qv">${comps.filter(c => c.group === g).map(c => { const v = V[c.ticker]; return `<div class="kc-qv-t"><span class="xd-tk">${c.ticker}${c.mixed ? '*' : ''}</span><b>${v && fin(v.pe) ? nf(v.pe, 1) + 'x P/E' : 'P/E —'}</b><span>${v && fin(v.pb) ? nf(v.pb, 2) + 'x P/B' : 'P/B —'}</span><small>định giá ${dmy(v?.date)}</small></div>`; }).join('')}</div><div class="pw-src">Nguồn: ${ext('VNDirect (P/E, P/B theo phiên)', 'https://www.vndirect.com.vn/')}</div><div class="pw-src-note">Dấu * là doanh nghiệp đa ngành. EPS, giá trị sổ sách theo BCTC gần nhất VNDirect dùng.</div>`);
    const bkRows = rowsOf(bk, tr => codes.includes(tr.cells[0]?.textContent.replace(/[^A-Z0-9]/g, '')));
    const plRows = rowsOf(players, tr => { const t = tr.cells[1]?.textContent || ''; return codes.some(c => t.includes(c)); });
    const cover = [bkRows, plRows].filter(Boolean);
    d.append(panel('val-' + g, '2.1', `${label}: doanh nghiệp đang được định giá thế nào?`, [quick, basketBlock(codes)], `Định giá theo phiên, ngày ${dmy(window.COMPANY_VALUATION?.latest_observation)}.`),
      panel('model-' + g, '2.2', `${label}: số hợp nhất, thuộc cổ đông mẹ, ứng trước và phải thu từng mã`, finRows(codes)),
      panel('contracts-' + g, '2.3', `${label}: hợp đồng, liên danh và backlog đã công bố`, contractsFor(codes)),
      panel('compare-' + g, '2.4', `${label}: lợi nhuận, nợ vay, định giá từng mã qua các kỳ`, comparisonFor(codes, g) || gap('chưa có bảng so sánh cho nhóm này.')),
      panel('cover-' + g, '2.5', bkRows ? `${label}: ứng trước, phải thu và biến quyết định` : `${label}: biến quyết định`, cover.length ? cover : gap('chưa có bảng biến quyết định cho nhóm này.'), bkRows ? 'Cột "Ứng trước / Doanh thu TTM" là trường backlog_cover của dữ liệu: tiền chủ đầu tư ứng trước ÷ doanh thu 4 quý, không phải tỷ lệ backlog.' : ''));
    p.append(d);
  });
  // Khối gốc đã tách theo nhóm: gỡ bản chung (P/B toàn ngành xd-03, so sánh tài chính toàn ngành, xd-04, xd-74).
  [block('xd-03'), bk, players, ...document.querySelectorAll('#pane-mt1 .financial-comparison')].forEach(n => n?.remove());
}

/* ---------- Bộ tab con dùng chung ---------- */
const TABS = {};
function tabset(pane, major, param, defs, kind) {
  const nav = el('div', kind === 'ov' ? 'ov-nav' : 'pp-nav'); nav.setAttribute('role', 'tablist');
  const P = {}, B = {};
  defs.forEach(([key, num, label, tech]) => {
    const b = el('button', kind === 'ov' ? 'tabbtn ov-tab' : 'tabbtn pp-tab', `<span>${num}</span>${esc(label)}${tech ? `<small>${esc(tech)}</small>` : ''}`); b.type = 'button'; b.id = `${major}-xd-${key}-tab`; b.setAttribute('role', 'tab'); b.dataset.xdTab = key; b.setAttribute('aria-controls', `${major}-xd-${key}`); nav.append(b); B[key] = b;
    const p = el('div', 'pane-subpane ' + (kind === 'ov' ? 'ov-pane' : 'pp-pane')); p.id = `${major}-xd-${key}`; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.hidden = true; P[key] = p;
  });
  const keys = defs.map(d => d[0]);
  const t = {major, param, nav, P, B, keys, cur: keys[0], onShow: null,
    show(key) { if (!keys.includes(key)) key = keys[0]; keys.forEach(k => { const on = k === key; P[k].hidden = !on; B[k].setAttribute('aria-selected', String(on)); B[k].tabIndex = on ? 0 : -1; B[k].classList.toggle('active', on); }); t.cur = key; if (t.onShow) t.onShow(key); refit(P[key]); setTimeout(() => dispatchEvent(new Event('pv:toc')), 80); }};
  nav.addEventListener('click', e => { const b = e.target.closest('[data-xd-tab]'); if (b) navigate(`?${param}=${b.dataset.xdTab}#${major}`, true, true); });
  nav.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; e.preventDefault(); const i = keys.indexOf(t.cur), n = keys[(i + d + keys.length) % keys.length]; navigate(`?${param}=${n}#${major}`, true, true); B[n].focus(); });
  const setTop = () => { const m = $('.majortabs'), cs = m && getComputedStyle(m); nav.style.top = cs && cs.position === 'sticky' ? (innerWidth > 700 ? m.getBoundingClientRect().height + 8 : (parseFloat(cs.top) || 0) + m.getBoundingClientRect().height + 4) + 'px' : '0px'; };
  setTop(); addEventListener('resize', setTop);
  TABS[major] = t; return t;
}

/* ---------- Điều hướng: URL ↔ tab chính, tab con, nhóm ---------- */
const PARAMS = {mt1: 'ov', mt2: 'section', mt14: 'fin'};
const ALL_P = ['ov', 'section', 'fin', 'g', 'm'];
// 28/11/2026: #mt10 (Đầu tư công) → Thi công hạ tầng › vốn đầu tư công; #mt8 (Nguồn dữ liệu) → đầu Bức tranh ngành (nguồn ghi dưới từng chart).
const LEGACY = {mt3: '?section=infra&g=infra-cost#mt2', mt4: '?section=policy#mt2', mt6: '?fin=companies#mt14', mt10: '?section=infra&g=infra-pub#mt2', mt8: `?section=${CFG.mt2[0][0]}#mt2`};
// Tab con cũ (trước khi tách 3 dashboard): Nhà thầu & BOT, Toàn thị trường (bảng dự án).
const OLD_SECTION = (sec, g) => sec === 'contractor' ? (g === 'bot' || /^bot/.test(g || '') ? ['bot', null] : g === 'infra' || /^infra/.test(g || '') ? ['infra', /^infra-/.test(g || '') ? g : null] : ['civil', null]) : sec === 'market' && (g === 'projects' || /^proj-/.test(g || '')) ? ['projects', g === 'projects' ? null : g] : [sec, g];
// Trang đích của một link: null = trang này; chuỗi = URL trang khác.
function elsewhere(u, major) {
  let home = null;
  if (major === 'mt2') home = HOME[u.searchParams.get('section')] || null;
  if (major === 'mt14' && u.searchParams.get('m')) home = GROUP_HOME[u.searchParams.get('m')] || null;
  if (!home || home === VAR || home === GONE) return null;
  const base = new URL('../' + PAGES[home], location.href); ['nc'].forEach(k => u.searchParams.delete(k));
  return base.pathname + u.search + u.hash;
}
function parse(href) { const u = new URL(href, location.href); let major = u.hash.slice(1) || 'mt1'; if (LEGACY[major]) { const l = new URL(LEGACY[major], location.href); u.searchParams.forEach((v, k) => { if (!l.searchParams.has(k) && !['ov', 'section', 'fin', 'g', 'm'].includes(k)) l.searchParams.set(k, v); }); return parse(l.href); }
  if (major === 'mt2' && u.searchParams.get('section')) { const [sec, g] = OLD_SECTION(u.searchParams.get('section'), u.searchParams.get('g')); u.searchParams.set('section', sec); if (g) u.searchParams.set('g', g); else u.searchParams.delete('g'); }
  if (goneHref(u.href)) { u.searchParams.delete('section'); u.searchParams.delete('g'); u.searchParams.delete('m'); }
  return {major, sub: u.searchParams.get(PARAMS[major] || ''), g: u.searchParams.get('g'), m: u.searchParams.get('m'), u, away: elsewhere(new URL(u.href), major)}; }
function canonical(st) { const u = new URL(location.href); ALL_P.forEach(k => u.searchParams.delete(k)); const t = TABS[st.major]; if (t) u.searchParams.set(t.param, st.sub || t.cur); if (st.major === 'mt14') u.searchParams.set('m', st.m || MODEL); if (st.g) u.searchParams.set('g', st.g); u.hash = '#' + st.major; return u.pathname + u.search + u.hash; }
function scrollG(g, major) {
  if (!g) return;
  if (g === 'sources') { const d = $('#xd-sources'); if (d) { d.open = true; setTimeout(() => d.scrollIntoView({block: 'start', behavior: 'instant'}), 120); } return; }
  if (g.startsWith('proj-')) { openProject(g.slice(5), false); return; }
  const pane = document.getElementById('pane-' + major);
  const n = pane && (pane.querySelector(`#xd-st-${CSS.escape(g)}, #xd-g-${CSS.escape(g)}, #xd-${CSS.escape(g)}`) || (g === 'cash' ? $('#pf-sec-cash') : null));
  if (n) setTimeout(() => { n.scrollIntoView({block: 'start', behavior: 'instant'}); n.classList.remove('pv-flash'); void n.offsetWidth; n.classList.add('pv-flash'); }, 160);
}
function apply(st) {
  if (window.showMajorTab && !document.getElementById('pane-' + st.major)?.classList.contains('active')) window.showMajorTab(st.major);
  const t = TABS[st.major]; if (t) t.show(st.sub || t.cur);
  if (st.major === 'mt14') setModel(st.m || MODEL);
  scrollG(st.g, st.major);
}
// push: ghi lịch sử (Back/Forward); keepScroll: đổi tab con không cuộn lên đầu.
function navigate(href, push, keepScroll) {
  const st = parse(href); if (st.away) { location.assign(st.away); return; }
  const url = canonical(st);
  if (push && url !== location.pathname + location.search + location.hash) history.pushState({xd: 1}, '', url); else history.replaceState({xd: 1}, '', url);
  apply(st);
  // Mở tab con: về đầu tab con (dưới thanh tab dính) nếu đang cuộn quá; link không có nhóm (g) thì luôn về đầu tab con.
  if (!st.g) { const t = TABS[st.major], pn = t?.P[t.cur]; if (pn) { const top = pn.getBoundingClientRect().top + scrollY - 150; if (!keepScroll || scrollY > top) scrollTo({top: Math.max(0, top), behavior: 'instant'}); } }
}
function openProject(id, push = true) {
  const href = `?section=projects&g=proj-${id}#mt2`;
  if (VAR !== 'publicbot') return;
  if (push) { history.pushState({xd: 1}, '', canonical(parse(href))); }
  window.showMajorTab?.('mt2'); TABS.mt2?.show('projects');
  const tbl = $('#xd-proj-master'); tbl?._reset?.();
  const tr = document.getElementById('xd-proj-' + id); if (!tr) return;
  setTimeout(() => { tr.scrollIntoView({block: 'center', behavior: 'instant'}); tr.classList.add('xd-hl'); setTimeout(() => tr.classList.remove('xd-hl'), 2600); }, 160);
}

/* ---------- Dựng ---------- */
function build() {
  const p1 = document.getElementById('pane-mt1'), p2 = document.getElementById('pane-mt2'), p14 = document.getElementById('pane-mt14');
  if (!p1 || !p2 || !p14 || p1.querySelector('.ov-nav')) return;
  // Tổng quan: Bản tin dữ liệu thay khối cũ (stock-dom.js dựng từ 6 ô số cũ); ô số cũ ẩn.
  $$('#dataBrief').forEach(n => n.remove());
  const db = dataBrief(); if (db) p1.prepend(db);
  $$('.kpis').forEach(k => { if (!k.closest('.pp-pane, .pf-kpis, .fn-pane') && !k.classList.contains('pp-kpis')) { k.hidden = true; k.style.display = 'none'; } });
  const head1 = p1.querySelector(':scope>.sectionhead, :scope>section>.sectionhead');
  const oldBar = p1.querySelector('.pane-subtabs'), oldPanes = $$(':scope>.pane-subpane', p1);
  if (head1) head1.innerHTML = `<div><h2 class="sec">Tổng quan ngành ${esc(CFG.full)}</h2><p>${CFG.ov}</p></div>`;
  const h1 = $('.research-header h1'); if (h1) h1.textContent = CFG.name;
  const T1 = tabset(p1, 'mt1', 'ov', [['map', '00', 'Bản đồ ngành', 'Chuỗi giá trị ngành'], ['model', '01', 'Chuỗi giá trị theo mô hình', modelNames()], ['forward', '02', 'Triển vọng', 'Mốc dự án sắp tới']], 'ov');
  if (head1 || db) (head1 || db).after(T1.nav); else p1.prepend(T1.nav);
  let anchor = T1.nav;
  [['map', '00 · Chuỗi giá trị ngành', 'Bản đồ ngành', 'Vốn, hợp đồng, vật liệu và tiền đi qua những ai?'], ['model', '01 · ' + modelNames(), 'Chuỗi giá trị theo mô hình', 'Mỗi mô hình kiếm tiền ở khâu nào, vốn bị giữ ở đâu?'], ['forward', '02 · Mốc dự án sắp tới', 'Triển vọng', 'Dự án nào sắp có mốc, ở bước nào?']].forEach(([k, kk, h, q]) => {
    const p = T1.P[k]; p.innerHTML = `<header class="ov-head"><div><span class="ov-k">${esc(kk)}</span><h2>${esc(h)}</h2><p>${esc(q)}</p></div>${k !== 'map' ? '<a href="?ov=map#mt1" data-xd-href="?ov=map#mt1" class="ov-back">← Bản đồ ngành</a>' : ''}</header>`; anchor.after(p); anchor = p; });
  // Tài chính ngành (#mt14)
  p14.append(el('div', 'sectionhead', `<div><h2 class="sec">Tài chính ngành</h2><p>BCTC hợp nhất ${CODES().length} doanh nghiệp niêm yết (${CODES().join(', ')}); doanh nghiệp niêm yết, định giá${VAR === 'materials' ? '' : ', hợp đồng'}.</p></div>`));
  const T14 = tabset(p14, 'mt14', 'fin', [['fin', '01', 'Tài chính ngành'], ['companies', '02', 'Doanh nghiệp niêm yết']], 'pp');
  p14.append(T14.nav);
  [['fin', '01', 'Tài chính ngành', 'Doanh thu & biên → phải thu, ứng trước & dở dang → CFO & chuyển đổi tiền → nợ, lãi vay & dòng tiền tự do.'], ['companies', '02', 'Doanh nghiệp niêm yết', MODEL_TABS.length > 1 ? 'Định giá → số hợp nhất, thuộc cổ đông mẹ → hợp đồng, backlog → lịch sử theo kỳ, cho từng loại hình doanh nghiệp.' : 'Định giá → số hợp nhất, thuộc cổ đông mẹ → hợp đồng, backlog → lịch sử theo kỳ.']].forEach(([k, n, l, g]) => { T14.P[k].innerHTML = `<header class="pp-head"><div><span class="pp-k">${n}</span><h2>${esc(l)}</h2><p>${esc(g)}</p></div></header>`; if (F && MODEL_TABS.length > 1) T14.P[k].append(modelBar()); p14.append(T14.P[k]); });
  let finBuilt = false;
  T14.onShow = k => { if (k === 'fin' && !finBuilt && !p14.hidden) { finBuilt = true; try { if (window.XdFinance) XdFinance.build(T14.P.fin); else T14.P.fin.append(gap('không tải được dữ liệu tài chính ngành.')); } catch (e) { LOG('fin:' + e.message); console.error(e); } setTimeout(() => dispatchEvent(new Event('pv:toc')), 120); } };
  new MutationObserver(() => { if (!p14.hidden) { T14.onShow(T14.cur); refit(T14.P[T14.cur]); } }).observe(p14, {attributes: true, attributeFilter: ['hidden', 'class']});
  // Bức tranh ngành (#mt2)
  const head2 = p2.querySelector('.sectionhead'); if (head2) head2.innerHTML = `<div><h2 class="sec">Bức tranh ngành</h2><p>${CFG.mt2.filter(x => x[0] !== 'bids').map(x => x[1]).join(' → ')}. Mỗi tab con chia theo khâu kinh doanh.</p></div>`;
  const T2 = tabset(p2, 'mt2', 'section', CFG.mt2.map(([k, l], i) => [k, String(i + 1).padStart(2, '0'), l]), 'pp');
  T2.onShow = k => { if (k === 'bids') bidsShow(); };  // Trúng thầu: tải dữ liệu khi mở lần đầu
  const ws = el('div', 'xd-ws'); ws.id = 'xd-workspace'; ws.append(T2.nav);
  const TITLES = Object.fromEntries(CFG.mt2);
  // 28/11/2026 (khung chuẩn Điện): đầu sub-tab = số · tiêu đề · mục tiêu, bên phải "Dữ liệu mới nhất" tính từ chuỗi của chính sub-tab.
  T2.keys.forEach((k, i) => { const as = asofOf(k); T2.P[k].innerHTML = `<header class="pp-head"><div><span class="pp-k">${String(i + 1).padStart(2, '0')}</span><h2>${esc(TITLES[k])}</h2>${GOALS[k] ? `<p>${esc(GOALS[k])}</p>` : ''}</div><span class="pp-asof">${esc(as)}</span></header>`; ws.append(T2.P[k]); });
  (head2 ? head2.after(ws) : p2.prepend(ws));
  // Bảng dự án trọng điểm và timeline cũ (xd-32, xd-73): nội dung đã chuyển vào data/construction/hub.json → bảng dự án chính, mốc sắp tới.
  document.querySelectorAll('[data-block-id="xd-32"], [data-block-id="xd-73"]').forEach(n => n.remove());
  // Nội dung từng tab con (mỗi phần riêng try để một lỗi không làm mất cả trang)
  const run = (name, fn) => { try { fn(); } catch (e) { LOG(name + ':' + e.message); console.error(e); } };
  run('map', () => mapPane(T1.P.map)); run('model', () => modelPane(T1.P.model, p1)); run('forward', () => forwardPane(T1.P.forward));
  const PANES = {market: marketPane, industry: industryPane, civil: civilPane, infra: infraPane, public: publicPane, projects: projectsPane, bot: botTabPane, cement: cementPane, stone: stonePane, asphalt: asphaltPane, glass: glassPane, policy: policyPane, bids: bidsPane};
  T2.keys.forEach(k => run(k, () => PANES[k](T2.P[k])));
  run('companies', () => companiesPane(T14.P.companies));
  // Số mục theo vị trí tab con của trang này (2.1, 2.2 …).
  T2.keys.forEach((k, i) => [...T2.P[k].querySelectorAll('.pp-ph .pp-num')].forEach((n, j) => { n.textContent = `${i + 1}.${j + 1}`; }));
  // Khối không thuộc trang này (thuộc hai dashboard còn lại) gỡ khỏi trang.
  $$('#pane-mt2 > .fsv-heat').forEach(n => n.remove());
  run('model', () => setModel(new URL(location.href).searchParams.get('m') || MODEL));
  // Danh mục nguồn và lịch cập nhật (tab Nguồn dữ liệu cũ #mt8): 28/11/2026 theo trang Điện (bỏ tab Nguồn, nguồn ghi dưới từng chart)
  // → giữ trong mục ẩn details.of-rest (không xóa khỏi trang, vẫn tra được), không còn là thẻ trôi dưới các sub-tab.
  const p8 = document.getElementById('pane-mt8');
  const src = el('details', 'xd-src-fold of-rest'); src.id = 'xd-sources'; src.hidden = true; src.innerHTML = '<summary>Danh mục nguồn và lịch cập nhật</summary>';
  if (p8) { $$('.pane-subpane', p8).forEach(sp => { const t = document.getElementById(sp.getAttribute('aria-labelledby') || '')?.textContent; if (t) src.append(el('h4', '', esc(t))); [...sp.children].forEach(n => src.append(n)); }); $$('.card,[data-block-id]', p8).forEach(n => src.append(n)); }
  else { const x90 = block('xd-90'); if (x90) src.append(x90); }
  p2.append(src);
  // Phần còn lại của khung cũ: gom vào mục "Nội dung khác" (không xóa) và ghi lại để kiểm.
  const left = [...oldPanes.flatMap(w => [...w.children]), ...$$('#supply-world,#supply-vietnam,#supply-trade,#supply-asphalt,#supply-glass,#supply-build', p2).flatMap(w => [...w.querySelectorAll(':scope .card[data-block-id]')])].filter(n => n.matches?.('.card, [data-block-id]') && !n.closest('.ov-pane, .pp-pane'));
  if (left.length) { document.documentElement.dataset.xdLeftover = left.map(n => n.dataset.blockId || n.className).join(','); left.forEach(n => n.remove()); }
  oldPanes.forEach(w => w.remove()); oldBar?.remove();
  // 03/12/2026 (người dùng): hàng nút Đầu tư công · Xi măng · … cuối tab bấm không được → gỡ hẳn (trước chỉ hidden, CSS .sticky-geography display!important vẫn hiện lại).
  $$(':scope>.section>.supply-tabs, .supply-tabs', p2).forEach(n => { if (!n.closest('.pp-pane')) n.parentNode.removeChild(n); });
  $$('#supply-world,#supply-vietnam,#supply-trade,#supply-asphalt,#supply-glass,#supply-build', p2).forEach(n => { n.hidden = true; n.style.display = 'none'; });
  ['mt3', 'mt4', 'mt6', 'mt8', 'mt10'].forEach(k => { const p = document.getElementById('pane-' + k); if (p && p.querySelector('[data-block-id]') && VAR === 'publicbot') LOG('còn khối ở pane-' + k); p?.remove(); }); // khối chính sách cũ (xd-50) chỉ thuộc trang Đầu tư công & BOT
  // Tìm nhanh: mục của Tài chính ngành (dựng khi mở) có trong chỉ mục ngay từ đầu.
  if (window.SectorSmart && window.XdFinance) XdFinance.sections.forEach(([id, t]) => SectorSmart.index.push({t, sub: 'Tài chính ngành', kind: 'Mục', run: () => { navigate('?fin=fin#mt14', true); setTimeout(() => document.getElementById(id)?.scrollIntoView({block: 'start', behavior: 'instant'}), 400); }}));
  // Click dẫn hướng trong trang
  document.addEventListener('click', e => {
    const pj = e.target.closest('[data-xd-proj]'); if (pj) { e.preventDefault(); openProject(pj.dataset.xdProj); return; }
    const a = e.target.closest('[data-xd-href]'); if (a) { e.preventDefault(); navigate(a.dataset.xdHref, true); return; }
    const j = e.target.closest('[data-xd-jump]'); if (j) { e.preventDefault(); const n = document.getElementById(j.dataset.xdJump); if (n) { n.scrollIntoView({block: 'start', behavior: 'instant'}); } return; }
  });
  document.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const a = e.target.closest('[role=link][data-xd-href]'); if (a) { e.preventDefault(); navigate(a.dataset.xdHref, true); } });
  // Tab chính: research-layout đổi hash bằng replaceState; ghi thêm mục lịch sử để Back/Forward quay lại đúng tab, tab con.
  document.addEventListener('click', e => { const b = e.target.closest('.majortabs .majortabbtn'); if (!b) return; const before = location.pathname + location.search + location.hash;
    setTimeout(() => { const st = {major: b.dataset.tab, sub: TABS[b.dataset.tab]?.cur}; const now = canonical(st); history.replaceState({xd: 1}, '', before); if (now !== before) history.pushState({xd: 1}, '', now); apply(st); }, 0); }, true);
  addEventListener('popstate', () => apply(parse(location.href)));
  addEventListener('hashchange', () => { const k = location.hash.slice(1); if (LEGACY[k]) navigate(LEGACY[k], false); });
  // Trạng thái đầu: URL hiện tại (gồm link cũ)
  const st0 = parse(location.href);
  if (st0.away) { location.replace(st0.away); return; }
  Object.values(TABS).forEach(t => t.show(t.major === st0.major && st0.sub ? st0.sub : t.keys[0]));
  if (st0.sub || st0.g || LEGACY[location.hash.slice(1)]) history.replaceState({xd: 1}, '', canonical(st0));
  apply(st0);
  // Trang còn ẩn trong lượt dựng (sector-boot.js): cuộn tới nhóm của link sau khi trang hiện.
  // Trình duyệt không tự khôi phục vị trí cuộn cũ (sẽ đè lên vị trí của link nhóm, dòng dự án).
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (st0.g) addEventListener('sector:ready', () => setTimeout(() => scrollG(st0.g, st0.major), 350), {once: true});
  window.XdFrame = {go: href => navigate(href, true), openProject, tabs: TABS};
  document.documentElement.dataset.xdReady = '1';
}
SectorBoot.add(950, () => { try { build(); } catch (e) { LOG('build:' + e.message); console.error(e); } });
})();
