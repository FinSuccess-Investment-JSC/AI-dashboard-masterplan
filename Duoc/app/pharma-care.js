/* Dược & y tế · Bức tranh ngành › Nhà thuốc & dịch vụ y tế (key care), làm lại 03/12/2026.
   Bốn mục: 4.1 Nhu cầu chăm sóc sức khỏe · 4.2 Bán lẻ dược · 4.3 Tiêm chủng · 4.4 Bệnh viện & khám chữa bệnh.
   Số đọc từ window.PHARMA_CARE (data/pharma-care.js ← scripts/build_pharma_care.py, nguồn chép tay có trích nguyên văn trong data/pharma/care/*.json),
   dùng lại PHARMA_PUBLIC (GDP y tế, NSO), PHARMA_MARKET (World Bank), PHARMA_FIN (BCTC quý của TNH). Chỉ mô tả dữ liệu, mỗi chart có dòng "Nguồn:".
   Chart nào chưa có số xác minh thì KHÔNG dựng (không nội suy). Trong khối tự vẽ dùng div/span (pharma-frame ép cỡ p/li/small/td). */
(() => {
'use strict';
const C = window.PHARMA_CARE;
if (!C || document.body.dataset.sector !== 'pharma') return;
const host = document.getElementById('pharma-care') || (() => { const n = document.createElement('div'); n.id = 'pharma-care'; n.hidden = true; (document.querySelector('.majorpane[data-tab="mt2"]') || document.body).append(n); return n; })();
const CT = window.ChartTypes;
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const r2 = v => fin(v) ? Math.round(v * 100) / 100 : null;
const link = (t, u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
const NAVY = '#2938A8', TEAL = '#59C5C8', GOLD = '#c29100', PLUM = '#861C52', GREY = '#8b95a8', GREEN = '#27af95', RED = '#d1583f', LIGHT = '#aab3e6';
const CH = {LC: ['Long Châu (FRT)', NAVY], AK: ['An Khang (MWG)', TEAL], PC: ['Pharmacity', GOLD], VNVC: ['VNVC', PLUM]};
const obs = {net: C.pharmacy.network, cum: C.pharmacy.revenue.cumulative, psm: C.pharmacy.revenue.per_store_month, akg: C.pharmacy.revenue.an_khang_growth, vac: C.vaccination.centers,
  ins: C.insurance, mk: C.hospitals.market, op: C.hospitals.operating};
const D = C.derived;
const ofs = (list, series, ent) => list.filter(r => r.series_id === series && (!ent || r.entity === ent));

/* ---------- Nhãn kỳ ---------- */
const pk = p => { const m = /^(\d{4})(Q([1-4])|H1|M(\d+))?$/.exec(p); return m ? {y: +m[1], q: m[3] ? +m[3] : null, h: m[2] === 'H1', m: m[4] ? +m[4] : null} : null; };
function pLabel(p) {  // 2024 → "Cuối 2024"; 2025Q3 → "Q3/25"; 2026H1 → "6T/26"; 2026M9 → "9T/26"; 2026-07 → "T7/26"
  const t = pk(p); if (!t) { const m = /^(\d{4})-(\d\d)$/.exec(p); return m ? 'T' + Number(m[2]) + '/' + m[1].slice(2) : p; }
  const yy = String(t.y).slice(2);
  return t.q ? 'Q' + t.q + '/' + yy : t.h ? '6T/' + yy : t.m ? t.m + 'T/' + yy : 'Cuối ' + t.y;
}
const pOrder = p => { const t = pk(p); if (!t) return p; return t.y * 10 + (t.q ? t.q : t.h ? 2 : t.m ? Math.ceil(t.m / 3) : 4); };
const qLabel = per => { const m = /^(\d{4})Q(\d)$/.exec(per); return m ? 'Q' + m[2] + '/' + m[1].slice(2) : per; };

/* ---------- CSS ---------- */
const css = el('style'); css.id = 'pharma-care-style';
css.textContent = `#pharma-care{display:block}#pharma-care .pc-nav{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;margin:0 0 14px}
#pharma-care .pc-nav a{padding:6px 14px;border:1px solid #d6dbe8;border-radius:10px;background:#fff;color:#1F2A5C;font:600 13px Inter,sans-serif;text-decoration:none}#pharma-care .pc-nav a:hover{border-color:#2938A8}
#pharma-care .pc-sec{display:block;margin-top:18px;scroll-margin-top:calc(var(--of-top,120px) + 12px)}
#pharma-care .pc-kpis{display:grid;gap:12px;margin:8px 0 14px;grid-template-columns:repeat(var(--pc-n,4),minmax(0,1fr))}
#pharma-care .pc-kpi{border:1px solid #E3E7F0;border-radius:12px;background:#fff;padding:10px 12px;min-width:0}
#pharma-care .pc-kpi .l{font:600 12px Inter,sans-serif;color:#5b6784}#pharma-care .pc-kpi .v{font:700 22px Inter,sans-serif;color:#1D2678;margin:2px 0}#pharma-care .pc-kpi .v i{font:600 12px Inter,sans-serif;color:#6b7a90;font-style:normal;margin-left:5px}
#pharma-care .pc-kpi .d{font:600 12px Inter,sans-serif;color:#2938A8;min-height:16px}#pharma-care .pc-kpi .s{font:11.5px Inter,sans-serif;color:#7a84a6;margin-top:2px}
#pharma-care .pc-stage{margin:20px 0 10px}#pharma-care .pc-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:stretch;margin:0 0 14px}
#pharma-care .pc-row>.card{margin:0;min-width:0;display:flex;flex-direction:column}#pharma-care .pc-row>.card:only-child{grid-column:1/-1}
#pharma-care .pc-card .pc-host{flex:1 1 auto;min-width:0;min-height:0!important}#pharma-care .pc-ctl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0 8px}
#pharma-care .pc-seg{display:inline-flex;border:1px solid #D5DAEC;border-radius:8px;overflow:hidden}
#pharma-care .pc-seg button{border:0;background:#fff;color:#4a5578;font:600 12px Inter,sans-serif;padding:5px 10px;cursor:pointer}
#pharma-care .pc-seg button+button{border-left:1px solid #D5DAEC}#pharma-care .pc-seg button[aria-pressed="true"]{background:#2938A8;color:#fff}
#pharma-care .pc-bl{display:grid;grid-template-columns:minmax(120px,210px) minmax(0,1fr) 120px;gap:10px;align-items:center;margin:8px 0;font:12.5px Inter,sans-serif;color:#1F2A5C}
#pharma-care .pc-bl .t{height:16px;background:#EEF0F8;border-radius:5px;overflow:hidden}#pharma-care .pc-bl .t i{display:block;height:100%;border-radius:5px}#pharma-care .pc-bl .r{text-align:right;font-weight:600}
#pharma-care .pc-brief{font:12.5px Inter,sans-serif;color:#3b4256;margin:2px 0 6px}
@media (max-width:1100px){#pharma-care .pc-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:900px){#pharma-care .pc-row{grid-template-columns:minmax(0,1fr)}}
@media (max-width:600px){#pharma-care .pc-bl{grid-template-columns:1fr}#pharma-care .pc-bl .r{text-align:left}}`;
document.head.append(css);

/* ---------- Khung thẻ ---------- */
function mkCard(id, title, o = {}) {
  const c = el('section', 'card pc-card');
  Object.assign(c.dataset, {blockId: id, updateKind: o.kind || 'periodic', cadence: o.cadence || 'quarterly', refreshStatus: 'loaded', sourceIds: 'public'});
  c.innerHTML = `<div class="chart-title">${esc(title)}</div><div class="pc-ctl"></div><div class="pc-host" id="${id}-host"></div><div class="pw-src">Nguồn: ${o.src}</div>${o.note ? `<div class="pw-src-note">${o.note}</div>` : ''}${o.info ? `<details class="note-icon"><summary>ⓘ Phạm vi và phương pháp</summary><div>${o.info}</div></details>` : ''}`;
  return {el: c, host: c.querySelector('.pc-host'), ctl: c.querySelector('.pc-ctl'), id, note: c.querySelector('.pw-src-note')};
}
function seg(card, name, opts, init, on) {
  const w = el('div', 'pc-seg'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', name);
  w.innerHTML = opts.map(([k, t]) => `<button type="button" data-k="${esc(k)}" aria-pressed="${k === init}">${esc(t)}</button>`).join('');
  w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; w.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); on(b.dataset.k); });
  card.ctl.append(w); return w;
}
function mount(card, model) {
  model.key = model.key || card.id; model.aria = model.aria || card.id;
  let a = 0; while (a < model.categories.length && model.series.every(s => !fin(s.values[a]))) a++;
  let b = model.categories.length - 1; while (b > a && model.series.every(s => !fin(s.values[b]))) b--;
  if (a > 0 || b < model.categories.length - 1) { model.categories = model.categories.slice(a, b + 1); model.series = model.series.map(s => ({...s, values: s.values.slice(a, b + 1)})); }
  if (!CT) { card.host.textContent = ''; return; }
  CT.mount(card.host, model, () => { card.host.innerHTML = CT.render(model, model.native); });
  return model.categories.at(-1);
}
const row = (...cards) => { const r = el('div', 'pc-row'); cards.filter(Boolean).forEach(c => r.append(c.el)); return r.children.length ? r : null; };
const stage = (n, t, id) => { const d = el('div', 'pp-stage pc-stage', `<span>${esc(n)}</span><h3>${esc(t)}</h3>`); if (id) d.id = id; return d; };
function kpis(list) {
  const t = list.filter(Boolean); if (!t.length) return null;
  const g = el('section', 'pc-kpis'); g.style.setProperty('--pc-n', t.length);
  g.innerHTML = t.map(k => `<div class="pc-kpi" title="${esc(k.tip || '')}"><div class="l">${esc(k.label)}</div><div class="v">${esc(k.value)}${k.unit ? `<i>${esc(k.unit)}</i>` : ''}</div><div class="d">${esc(k.delta || '')}</div><div class="s">${esc(k.sub || '')}</div></div>`).join('');
  return g;
}
const SRC = {
  nso: link('Cục Thống kê (NSO)', 'https://www.nso.gov.vn/'), wb: link('World Bank (WDI)', 'https://data.worldbank.org/country/vietnam'),
  ghed: link('WHO GHED qua World Bank', 'https://apps.who.int/nha/database'), who: link('WHO qua World Bank', 'https://data.worldbank.org/indicator/SH.MED.BEDS.ZS?locations=VN'),
  bhxh: link('BHXH Việt Nam', 'https://baohiemxahoi.gov.vn/'), fin: link('BCTC hợp nhất theo quý (VNDirect finfo)', 'https://api-finfo.vndirect.com.vn/v4/financial_statements'),
};
const urls = (list, n = 6) => [...new Map(list.map(r => [r.source_document, r])).values()].slice(0, n);
const srcLinks = (list, n = 6) => urls(list, n).map(r => link(r.source_document, r.source_url)).join(' · ');
const lastDate = list => list.map(r => r.publication_date).filter(Boolean).sort().at(-1);
const info = (...t) => t.filter(Boolean).map(esc).join(' ');

/* ---------- Dữ liệu dùng lại ---------- */
const WBM = k => (window.PHARMA_MARKET?.worldbank?.[k]?.records || []).filter(r => fin(r[1]));
const gdpRecs = () => (window.PHARMA_PUBLIC?.blocks?.macro?.series?.gdp_health?.records || []).filter(r => fin(r.value));
function gdpQuarterly() {  // lũy kế năm → giá trị từng quý (hiệu hai mốc lũy kế liền nhau cùng năm); tăng trưởng danh nghĩa so cùng quý năm trước
  const r = gdpRecs(), by = new Map(r.map(x => [x.date.slice(0, 7), x.value])), out = [];
  r.forEach(x => { const y = +x.date.slice(0, 4), m = +x.date.slice(5, 7), q = m / 3; const prev = q > 1 ? by.get(y + '-' + String(m - 3).padStart(2, '0')) : 0; if (prev == null) return; out.push({y, q, v: x.value - prev}); });
  const idx = new Map(out.map(x => [x.y + 'Q' + x.q, x.v]));
  return out.map(x => ({...x, label: 'Q' + x.q + '/' + String(x.y).slice(2), yoy: idx.has((x.y - 1) + 'Q' + x.q) ? (x.v / idx.get((x.y - 1) + 'Q' + x.q) - 1) * 100 : null}));
}

/* ================= 4.1 Nhu cầu chăm sóc sức khỏe ================= */
function gdpCard() {
  const q = gdpQuarterly(); if (!q.length) return null;
  const rs = gdpRecs(), l = rs.at(-1);
  const card = mkCard('duoc-c-111', 'GDP ngành y tế theo quý', {src: `${SRC.nso}, biểu số liệu kinh tế – xã hội hằng tháng`, note: `Kỳ mới nhất: ${qLabel(l.date.slice(0, 4) + 'Q' + Number(l.date.slice(5, 7)) / 3)}`,
    info: info('Giá hiện hành (danh nghĩa). Giá trị mỗi quý = hiệu hai mốc lũy kế liền nhau của NSO. Tăng trưởng ở đây là danh nghĩa so cùng quý năm trước, không phải tăng trưởng thực. Đây là giá trị tăng thêm của ngành, không phải doanh thu thị trường y tế.'), kind: 'periodic'});
  let v = 'v';
  const draw = () => mount(card, v === 'v' ? {key: 'duoc-c-111-v', categories: q.map(x => x.label), series: [{name: 'GDP ngành y tế (giá hiện hành)', color: TEAL, values: q.map(x => r2(x.v / 1000))}], unit: 'nghìn tỷ đồng', digits: 1, native: 'bar', zeroBase: true}
    : {key: 'duoc-c-111-g', categories: q.map(x => x.label), series: [{name: 'Tăng so cùng quý năm trước (danh nghĩa)', color: NAVY, values: q.map(x => fin(x.yoy) ? r2(x.yoy) : null)}], unit: '%', digits: 1, native: 'bar', zeroBase: true});
  seg(card, 'Chỉ tiêu', [['v', 'Giá trị quý'], ['g', 'Tăng trưởng danh nghĩa']], v, k => { v = k; draw(); }); draw(); return card;
}
function spendCard() {
  const pc = WBM('SH.XPD.CHEX.PC.CD'), pp = WBM('SH.XPD.CHEX.PP.CD'); if (!pc.length) return null;
  const card = mkCard('duoc-c-112', 'Chi tiêu y tế bình quân đầu người', {src: SRC.ghed, cadence: 'annual', note: `Kỳ mới nhất: ${pc.at(-1)[0]}`, info: info('Chi tiêu y tế hiện hành (công, bảo hiểm, tự chi trả), USD giá hiện hành và USD sức mua tương đương (PPP).')});
  let v = 'usd';
  const draw = () => { const s = v === 'usd' ? pc : pp; mount(card, {key: 'duoc-c-112-' + v, categories: s.map(r => String(r[0])), series: [{name: v === 'usd' ? 'USD/người' : 'USD PPP/người', color: v === 'usd' ? NAVY : TEAL, values: s.map(r => r2(r[1]))}], unit: v === 'usd' ? 'USD/người' : 'USD PPP/người', digits: 0, native: 'bar', zeroBase: true}); };
  seg(card, 'Đơn vị', [['usd', 'USD giá hiện hành'], ['ppp', 'USD PPP']], v, k => { v = k; draw(); }); draw(); return card;
}
function shareCard() {
  const g = WBM('SH.XPD.CHEX.GD.ZS'), o = WBM('SH.XPD.OOPC.CH.ZS'); if (!g.length) return null;
  const ys = g.map(r => r[0]), om = new Map(o.map(r => [r[0], r[1]]));
  const card = mkCard('duoc-c-113', 'Chi tiêu y tế: % GDP và tự chi trả', {src: SRC.ghed, cadence: 'annual', note: `Kỳ mới nhất: ${ys.at(-1)}`, info: info('Tỷ lệ trên GDP là chi tiêu y tế hiện hành. Tự chi trả (OOP) tính trên tổng chi tiêu y tế hiện hành, không phải trên GDP.')});
  mount(card, {key: 'duoc-c-113', categories: ys.map(String), series: [{name: 'Chi tiêu y tế, % GDP', color: NAVY, values: g.map(r => r2(r[1]))}, {name: 'Tự chi trả, % chi tiêu y tế', color: GOLD, values: ys.map(y => r2(om.get(y)))}], unit: '%', digits: 1, native: 'line', zeroBase: false, time: true});
  return card;
}
function popCard() {
  const z = WBM('SP.POP.65UP.TO.ZS'), n = WBM('SP.POP.65UP.TO'); if (!z.length) return null;
  const card = mkCard('duoc-c-114', 'Dân số từ 65 tuổi trở lên', {src: SRC.wb, cadence: 'annual', note: `Kỳ mới nhất: ${z.at(-1)[0]}`, info: info('Dân số từ 65 tuổi trở lên theo ước tính của Liên Hợp Quốc qua World Bank. Chưa có chuỗi dân số từ 60 tuổi từ nguồn cùng chuẩn nên không vẽ.')});
  let v = 'z';
  const draw = () => { const s = v === 'z' ? z.filter(r => r[0] >= 2000) : n.filter(r => r[0] >= 2000);
    mount(card, {key: 'duoc-c-114-' + v, categories: s.map(r => String(r[0])), series: [{name: v === 'z' ? '% tổng dân số' : 'Triệu người', color: v === 'z' ? NAVY : PLUM, values: s.map(r => r2(v === 'z' ? r[1] : r[1] / 1e6))}], unit: v === 'z' ? '%' : 'triệu người', digits: 1, native: 'area', zeroBase: true, time: true}); };
  seg(card, 'Đơn vị', [['z', '% tổng dân số'], ['n', 'Triệu người']], v, k => { v = k; draw(); }); draw(); return card;
}
function bhytAnnual(kind) {
  const isV = kind === 'visits', S = isV ? 'visits' : 'cost_claimed', L = ofs(obs.ins, S).sort((a, b) => a.period < b.period ? -1 : 1); if (!L.length) return null;
  const first = L[0], prev = fin(first.delta_vs_prev) ? {period: String(+first.period - 1), value: r2(first.value - first.delta_vs_prev), derived: true} : null;
  const pts = (prev ? [prev] : []).concat(L.map(r => ({period: r.period, value: r.value, est: r.data_status === 'estimate'})));
  const card = mkCard(isV ? 'duoc-c-115' : 'duoc-c-116', isV ? 'Lượt khám chữa bệnh BHYT theo năm' : 'Chi phí KCB BHYT theo năm', {src: srcLinks(L) + ' · ' + SRC.bhxh, cadence: 'annual', note: `Kỳ mới nhất: ${pts.at(-1).period}${pts.at(-1).est ? ' (ước)' : ''}`,
    info: info(isV ? 'Số lượt khám, không phải số người. Năm 2023 = số 2024 trừ mức tăng BHXH công bố. Kỳ ghi (ước) là số ước của BHXH, chưa phải số chính thức.' : 'Số tiền đề nghị thanh toán (chưa phải số được duyệt hay đã thanh toán). Năm 2023 = số 2024 trừ mức tăng BHXH công bố; kỳ ghi (ước) là số ước. Đây là chi phí của quỹ BHYT, không phải doanh thu bệnh viện.')});
  mount(card, {key: card.id, categories: pts.map(p => p.period + (p.est ? ' (ước)' : '')), series: [{name: isV ? 'Triệu lượt' : 'Tỷ đồng', color: isV ? NAVY : TEAL, values: pts.map(p => r2(p.value))}], unit: isV ? 'triệu lượt' : 'tỷ đồng', digits: isV ? 1 : 0, native: 'bar', zeroBase: true});
  return card;
}
function bhytGrowth() {
  const V = Object.fromEntries(ofs(obs.ins, 'visits_ytd').map(r => [r.part, r])), K = Object.fromEntries(ofs(obs.ins, 'cost_ytd').map(r => [r.part, r])); if (!V.total || !K.total) return null;
  const parts = [['total', 'Tổng'], ['out', 'Ngoại trú'], ['in', 'Nội trú']];
  const card = mkCard('duoc-c-117', 'Tốc độ tăng lượt khám và chi phí BHYT', {src: link('BHXH Việt Nam, tin ngày 15/09/2026', V.total.source_url), cadence: 'monthly', note: 'Kỳ mới nhất: 8T/2026 so với 8T/2025',
    info: info('Mức tăng so cùng kỳ năm trước do BHXH công bố, lũy kế 8 tháng. Tổng chi KCB BHYT là khái niệm của bản tin tháng, khác số "đề nghị thanh toán" cả năm.')});
  mount(card, {key: 'duoc-c-117', categories: parts.map(p => p[1]), series: [{name: 'Lượt khám chữa bệnh', color: NAVY, values: parts.map(p => V[p[0]].yoy_published_pct)}, {name: 'Chi phí khám chữa bệnh', color: GOLD, values: parts.map(p => K[p[0]].yoy_published_pct)}], unit: '%', digits: 1, native: 'bar', zeroBase: true});
  return card;
}
function bhytPerVisit() {
  const L = D.cost_per_visit_2026M8; if (!L?.length) return null;
  const nm = {total: 'Tổng', out: 'Ngoại trú', in: 'Nội trú'};
  const card = mkCard('duoc-c-118', 'Chi phí BHYT bình quân mỗi lượt', {src: link('BHXH Việt Nam, tin ngày 15/09/2026', obs.ins.find(r => r.series_id === 'cost_ytd').source_url), cadence: 'monthly', note: 'Kỳ mới nhất: 8T/2026',
    info: info('= tổng chi KCB BHYT ÷ số lượt KCB BHYT, cùng nguồn và cùng kỳ lũy kế (tính trong scripts/build_pharma_care.py). Chỉ tính cho kỳ có cả hai số cùng phạm vi.')});
  mount(card, {key: 'duoc-c-118', categories: L.map(r => nm[r.part]), series: [{name: 'Nghìn đồng/lượt', color: TEAL, values: L.map(r => r.value)}], unit: 'nghìn đồng/lượt', digits: 0, native: 'bar', zeroBase: true});
  return card;
}

/* ================= 4.2 Bán lẻ dược ================= */
function storeAxis(list) { const ps = [...new Set(list.map(r => r.period))].sort((a, b) => pOrder(a) - pOrder(b)); return ps; }
function storesCard() {
  const L = obs.net; if (!L.length) return null; const ps = storeAxis(L);
  const val = (e, p) => L.find(r => r.entity === e && r.period === p)?.value ?? null;
  const card = mkCard('duoc-c-121', 'Số nhà thuốc theo chuỗi', {src: srcLinks(L), note: `Kỳ mới nhất: ${pLabel(ps.at(-1))} · công bố ${lastDate(L) || ''}`,
    info: info('Số nhà thuốc cuối kỳ do từng chuỗi công bố (Long Châu: FRT; An Khang: MWG; Pharmacity: Mekong Capital). Mốc năm là cuối năm; từ 2025 là cuối quý. Chuỗi thiếu mốc nào thì để trống, không nội suy. Chưa có số xác minh của Trung Sơn Pharma và các chuỗi khác.')});
  mount(card, {key: 'duoc-c-121', categories: ps.map(pLabel), series: ['LC', 'AK', 'PC'].map(e => ({name: CH[e][0], color: CH[e][1], values: ps.map(p => val(e, p))})), unit: 'nhà thuốc', digits: 0, native: 'line', zeroBase: true, time: true});
  return card;
}
function netCard(id, title, adds, color, unit, src, extraInfo) {
  const ents = Object.keys(adds).filter(e => adds[e].length); if (!ents.length) return null;
  const ps = [...new Set(ents.flatMap(e => adds[e].map(r => r.period)))].sort();
  const card = mkCard(id, title, {src, note: `Kỳ mới nhất: ${qLabel(ps.at(-1))}`, info: info('Tăng ròng = số cuối kỳ − số cuối kỳ liền trước, đều do doanh nghiệp công bố. Là mức ròng sau khi trừ cửa hàng đóng; nguồn không tách mở mới và đóng. Chỉ tính cho quý liền kề có đủ hai mốc.', extraInfo)});
  mount(card, {key: id, categories: ps.map(qLabel), series: ents.map(e => ({name: CH[e][0], color: CH[e][1], values: ps.map(p => adds[e].find(r => r.period === p)?.value ?? null)})), unit, digits: 0, native: 'bar', zeroBase: true});
  return card;
}
function storeYoYCard() {
  const y = D.yoy_pharmacy, ents = ['LC', 'AK'].filter(e => y[e].length); if (!ents.length) return null;
  const ps = [...new Set(ents.flatMap(e => y[e].map(r => r.period)))].sort((a, b) => pOrder(a) - pOrder(b));
  const card = mkCard('duoc-c-123', 'Tăng trưởng số nhà thuốc so cùng kỳ', {src: srcLinks(obs.net), note: `Kỳ mới nhất: ${qLabel(ps.at(-1))}`, info: info('Số cuối kỳ ÷ số cuối cùng kỳ năm trước − 1, tính từ số do chuỗi công bố. Chỉ hiện kỳ có đủ hai mốc.')});
  mount(card, {key: 'duoc-c-123', categories: ps.map(p => /Q4$/.test(p) ? 'Cuối ' + p.slice(0, 4) : qLabel(p)), series: ents.map(e => ({name: CH[e][0], color: CH[e][1], values: ps.map(p => y[e].find(r => r.period === p)?.value ?? null)})), unit: '%', digits: 1, native: 'bar', zeroBase: true});
  return card;
}
function mixCard() {
  const p = '2026Q2', L = ['LC', 'AK', 'PC'].map(e => obs.net.find(r => r.entity === e && r.period === p)).filter(Boolean); if (L.length < 2) return null;
  const tot = L.reduce((a, r) => a + r.value, 0);
  const card = mkCard('duoc-c-124', 'Cơ cấu số điểm bán, cuối Q2/2026', {src: srcLinks(L), note: 'Kỳ: cuối Q2/2026', info: info('Tỷ trọng theo số điểm bán của ba chuỗi có số công bố cùng kỳ, không phải thị phần doanh thu và không phải tỷ trọng trong toàn thị trường bán lẻ thuốc (chưa có số nhà thuốc toàn quốc cùng chuẩn).')});
  const mx = Math.max(...L.map(r => r.value));
  card.host.innerHTML = L.map(r => `<div class="pc-bl"><span>${esc(CH[r.entity][0])}</span><div class="t"><i style="width:${(r.value / mx * 100).toFixed(1)}%;background:${CH[r.entity][1]}"></i></div><span class="r">${nf(r.value)} · ${nf(r.value / tot * 100, 1)}%</span></div>`).join('');
  return card;
}
function psmCard() {
  const L = obs.psm; if (!L.length) return null; const ps = storeAxis(L);
  const val = (e, p) => L.find(r => r.entity === e && r.period === p)?.value ?? null;
  const card = mkCard('duoc-c-125', 'Doanh thu bình quân mỗi nhà thuốc mỗi tháng', {src: srcLinks(L), note: `Kỳ mới nhất: ${pLabel(ps.at(-1))}`,
    info: info('Số doanh nghiệp công bố, kỳ ghi theo nguồn (quý hoặc lũy kế từ đầu năm), làm tròn 0,1 tỷ đồng ở phần lớn nguồn (Long Châu quý 1/2026 theo VietTimes là 1,26). Doanh thu Long Châu công bố gồm cả mảng khác ngoài nhà thuốc nên đây không phải doanh thu chia đều số nhà thuốc tự tính. Không phải tăng trưởng cùng cửa hàng (SSSG).')});
  mount(card, {key: 'duoc-c-125', categories: ps.map(pLabel), series: ['LC', 'AK'].map(e => ({name: CH[e][0], color: CH[e][1], values: ps.map(p => val(e, p))})), unit: 'tỷ đồng/nhà thuốc/tháng', digits: 2, native: 'bar', zeroBase: true});
  return card;
}
function lcRevCard() {
  const q = D.lc_revenue_quarterly; if (!q.length) return null;
  const card = mkCard('duoc-c-127', 'Doanh thu chuỗi Long Châu theo quý', {src: srcLinks(obs.cum), note: `Kỳ mới nhất: ${qLabel(q.at(-1).period)}`,
    info: info('FRT công bố doanh thu lũy kế từ đầu năm; doanh thu quý 2, 3, 4 là hiệu hai mốc lũy kế liền nhau (quý 1 là số công bố). Doanh thu chuỗi gồm cả tiêm chủng theo cách một số bài ghi; FRT không tách riêng nhà thuốc. Tăng trưởng tính từ hai số quý nên chỉ có từ quý 1/2026.')});
  let v = 'v';
  const draw = () => mount(card, v === 'v' ? {key: 'duoc-c-127-v', categories: q.map(r => qLabel(r.period)), series: [{name: 'Doanh thu quý', color: NAVY, values: q.map(r => r.value)}], unit: 'tỷ đồng', digits: 0, native: 'bar', zeroBase: true}
    : {key: 'duoc-c-127-g', categories: q.map(r => qLabel(r.period)), series: [{name: 'Tăng so cùng quý năm trước', color: TEAL, values: q.map(r => fin(r.yoy_pct) ? r.yoy_pct : null)}], unit: '%', digits: 1, native: 'bar', zeroBase: true});
  seg(card, 'Chỉ tiêu', [['v', 'Giá trị'], ['g', 'Tăng trưởng']], v, k => { v = k; draw(); }); draw(); return card;
}
function lcCumCard() {
  const c = obs.cum; if (!c.length) return null; const by = Object.fromEntries(c.map(r => [r.period, r.value]));
  const cats = [['Q1', 'Q1'], ['H1', '6 tháng'], ['M9', '9 tháng'], ['', 'Cả năm']];
  const card = mkCard('duoc-c-128', 'Doanh thu lũy kế Long Châu: 2025, 2026', {src: srcLinks(c), note: 'Kỳ mới nhất: 9T/2026', info: info('Doanh thu lũy kế từ đầu năm do FRT công bố, cùng phạm vi chuỗi Long Châu mỗi năm. Cả năm 2026 chưa công bố.')});
  mount(card, {key: 'duoc-c-128', categories: cats.map(x => x[1]), series: [2025, 2026].map((y, i) => ({name: String(y), color: i ? NAVY : LIGHT, values: cats.map(x => by[String(y) + x[0]] ?? null)})), unit: 'tỷ đồng', digits: 0, native: 'bar', zeroBase: true});
  return card;
}
function revGrowthCard() {
  const lc = obs.cum.filter(r => fin(r.yoy_published_pct) && /^2026/.test(r.period)), ak = obs.akg; if (!lc.length || !ak.length) return null;
  const ps = ['2026Q1', '2026H1', '2026M9'];
  const card = mkCard('duoc-c-129', 'Tăng trưởng doanh thu: Long Châu, An Khang', {src: srcLinks(lc.concat(ak)), note: 'Kỳ mới nhất: 9T/2026', info: info('Mức tăng so cùng kỳ năm trước do doanh nghiệp công bố (FRT, MWG). Cả hai là doanh thu chuỗi theo cách doanh nghiệp công bố, chưa chắc cùng phạm vi.')});
  mount(card, {key: 'duoc-c-129', categories: ps.map(pLabel), series: [{name: CH.LC[0], color: CH.LC[1], values: ps.map(p => lc.find(r => r.period === p)?.yoy_published_pct ?? null)}, {name: CH.AK[0], color: CH.AK[1], values: ps.map(p => ak.find(r => r.period === p)?.value ?? null)}], unit: '%', digits: 0, native: 'bar', zeroBase: true});
  return card;
}

/* ================= 4.3 Tiêm chủng ================= */
function vacCentersCard() {
  const L = obs.vac; if (!L.length) return null; const ps = storeAxis(L);
  const card = mkCard('duoc-c-131', 'Số trung tâm tiêm chủng', {src: srcLinks(L), note: `Kỳ mới nhất: ${pLabel(ps.at(-1))}`,
    info: info('Số trung tâm cuối kỳ do Long Châu (FRT) công bố. VNVC chỉ có mốc cuối 2025 ghi "gần 260" (số làm tròn, không phải số đếm). Chưa có số xác minh theo quý của VNVC và Nhi Đồng 315 nên không nối thành chuỗi. Không giả định trung tâm từng khai trương vẫn hoạt động.')});
  mount(card, {key: 'duoc-c-131', categories: ps.map(pLabel), series: ['LC', 'VNVC'].map(e => ({name: e === 'VNVC' ? 'VNVC (gần 260)' : CH[e][0], color: CH[e][1], values: ps.map(p => L.find(r => r.entity === e && r.period === p)?.value ?? null)})), unit: 'trung tâm', digits: 0, native: 'line', zeroBase: true, time: true});
  return card;
}
function vacYoYCard() {
  const y = D.yoy_vaccination.LC; if (!y.length) return null;
  const card = mkCard('duoc-c-133', 'Tăng trưởng trung tâm tiêm chủng Long Châu', {src: srcLinks(obs.vac.filter(r => r.entity === 'LC')), note: `Kỳ mới nhất: ${qLabel(y.at(-1).period)}`, info: info('Số cuối kỳ ÷ số cuối cùng kỳ năm trước − 1, tính từ số FRT công bố; chỉ hiện kỳ có đủ hai mốc.')});
  mount(card, {key: 'duoc-c-133', categories: y.map(r => /Q4$/.test(r.period) ? 'Cuối ' + r.period.slice(0, 4) : qLabel(r.period)), series: [{name: 'Long Châu (FRT)', color: NAVY, values: y.map(r => r.value)}], unit: '%', digits: 1, native: 'bar', zeroBase: true});
  return card;
}
function vacCompareCard() {
  const L = ['LC', 'VNVC'].map(e => obs.vac.find(r => r.entity === e && r.period === '2025')).filter(Boolean); if (L.length < 2) return null;
  const card = mkCard('duoc-c-134', 'Trung tâm tiêm chủng, cuối 2025', {src: srcLinks(L), note: 'Kỳ: cuối 2025', info: info('Số trung tâm, không phải thị phần doanh thu hay lượt tiêm. VNVC ghi "gần 260" nên thanh VNVC là số làm tròn.')});
  mount(card, {key: 'duoc-c-134', categories: L.map(r => r.entity === 'VNVC' ? 'VNVC (gần)' : 'Long Châu'), series: [{name: 'Trung tâm', color: NAVY, values: L.map(r => r.value)}], unit: 'trung tâm', digits: 0, native: 'hbar', zeroBase: true});
  return card;
}


function vaccinePriceCard() {
  const V = C.vaccine_prices; if (!V?.rows?.length) return null;
  const src = link('VNVC, bảng giá vaccine tiêm lẻ', V.source_url), first = V.snapshots[0].date;
  const card = mkCard('duoc-c-135', 'Giá vaccine tiêm lẻ tại VNVC', {src, cadence: 'monthly', note: `Bảng giá áp dụng từ ${V.effective_from?.split('-').reverse().join('/') || '—'} · chụp ngày ${V.snapshot_date.split('-').reverse().join('/')}`,
    info: info(`Giá niêm yết công khai trên website VNVC, VNĐ mỗi liều; "đặt trước" là giá đặt trước theo yêu cầu. Chỉ một hệ thống, nên chưa so được cùng sản phẩm giữa các chuỗi. Lịch sử giá bắt đầu từ snapshot đầu tiên ngày ${first.split('-').reverse().join('/')} (${V.snapshots.length} snapshot), không dựng lịch sử trước đó. Mỗi dòng là một sản phẩm; quy cách là một liều theo bảng giá. Giá niêm yết khác giá khuyến mại và gói.`)});
  let kind = 'listed_price', ctry = '';
  const sel = el('select', 'pc-sel'); sel.setAttribute('aria-label', 'Nước sản xuất'); sel.style.cssText = 'font:600 12px Inter,sans-serif;padding:5px 8px;border:1px solid #D5DAEC;border-radius:8px;color:#4a5578;background:#fff';
  const cs = [...new Set(V.rows.map(r => r.country))].sort((a, b) => a.localeCompare(b, 'vi')); sel.innerHTML = '<option value="">Mọi nước sản xuất</option>' + cs.map(c => `<option>${esc(c)}</option>`).join('');
  const draw = () => { const rows = V.rows.filter(r => !ctry || r.country === ctry).filter(r => fin(r[kind])).sort((a, b) => b[kind] - a[kind]).slice(0, 20);
    mount(card, {key: `duoc-c-135-${kind}-${ctry || 'all'}`, categories: rows.map(r => r.vaccine + ' (' + r.country + ')'), series: [{name: kind === 'listed_price' ? 'Giá tiêm lẻ' : 'Giá đặt trước', color: kind === 'listed_price' ? NAVY : TEAL, values: rows.map(r => r[kind])}], unit: 'VNĐ/liều', digits: 0, native: 'hbar', zeroBase: true}); };
  seg(card, 'Loại giá', [['listed_price', 'Giá ưu đãi tiêm lẻ'], ['preorder_price', 'Giá đặt trước']], kind, k => { kind = k; draw(); }); card.ctl.append(sel); sel.addEventListener('change', () => { ctry = sel.value; draw(); }); draw(); return card;
}
function vaccineOriginCard() {
  const V = C.vaccine_prices; if (!V?.rows?.length) return null; const m = new Map(), nm = c => c.charAt(0).toUpperCase() + c.slice(1).toLowerCase().replace(/(\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase()); V.rows.forEach(r => m.set(nm(r.country), (m.get(nm(r.country)) || 0) + 1));
  const L = [...m].sort((a, b) => b[1] - a[1]);
  const card = mkCard('duoc-c-136', 'Số vaccine trong bảng giá VNVC theo nước sản xuất', {src: link('VNVC, bảng giá vaccine tiêm lẻ', V.source_url), cadence: 'monthly', note: `${V.rows.length} sản phẩm · chụp ngày ${V.snapshot_date.split('-').reverse().join('/')}`, info: info('Đếm số dòng sản phẩm trong bảng giá tiêm lẻ của VNVC theo cột "Nước sản xuất". Là số sản phẩm trong danh mục, không phải doanh số hay lượt tiêm.')});
  mount(card, {key: 'duoc-c-136', categories: L.map(x => x[0]), series: [{name: 'Số vaccine', color: PLUM, values: L.map(x => x[1])}], unit: 'sản phẩm', digits: 0, native: 'hbar', zeroBase: true});
  return card;
}

/* ================= 4.4 Bệnh viện ================= */
function bedsCard() {
  const wb = (C.hospitals.worldbank['SH.MED.BEDS.ZS']?.records || []).filter(r => r[0] >= 2000), mo = ofs(obs.mk, 'beds_per_10k_moh'); if (!wb.length && !mo.length) return null;
  const ys = []; for (let y = Math.min(...wb.map(r => r[0]), ...mo.map(r => +r.period)); y <= Math.max(...wb.map(r => r[0]), ...mo.map(r => +r.period)); y++) ys.push(y);
  const w = new Map(wb.map(r => [r[0], r[1] * 10])), m = new Map(mo.map(r => [+r.period, r.value]));
  const card = mkCard('duoc-c-141', 'Giường bệnh trên 10.000 dân', {src: SRC.who + ' · ' + srcLinks(mo, 2), cadence: 'annual', note: `Kỳ mới nhất: ${Math.max(...mo.map(r => +r.period), ...wb.map(r => r[0]))}`,
    info: info('Hai nguồn khác phạm vi nên vẽ hai chuỗi riêng, không nối: WHO qua World Bank (đến 2017) và Bộ Y tế qua Báo Đại biểu Nhân dân (2020, 2024; theo cách tính của NSO không gồm giường trạm y tế xã). Giường tư nhân khoảng 6% tổng giường (nguồn Bộ Y tế). Cơ sở KCB không đồng nghĩa với bệnh viện.')});
  mount(card, {key: 'duoc-c-141', categories: ys.map(String), series: [{name: 'WHO/World Bank (đến 2017)', color: TEAL, values: ys.map(y => w.has(y) ? r2(w.get(y)) : null)}, {name: 'Bộ Y tế (2020, 2024)', color: NAVY, values: ys.map(y => m.has(y) ? m.get(y) : null)}], unit: 'giường/10.000 dân', digits: 1, native: 'line', zeroBase: true, time: true});
  return card;
}
function doctorsCard() {
  const wb = C.hospitals.worldbank['SH.MED.PHYS.ZS']?.records || []; if (!wb.length) return null; const s = wb.filter(r => r[0] >= 2000);
  const card = mkCard('duoc-c-142', 'Bác sĩ trên 10.000 dân', {src: SRC.who, cadence: 'annual', note: `Kỳ mới nhất: ${s.at(-1)[0]}`, info: info('WHO qua World Bank, quy từ số bác sĩ trên 1.000 dân. Năm thiếu số thì để trống (không nội suy). Chưa có số bác sĩ trên 10.000 dân của Bộ Y tế cho 2024–2025 ở dạng xác minh được.')});
  const ys = []; for (let y = s[0][0]; y <= s.at(-1)[0]; y++) ys.push(y); const m = new Map(s.map(r => [r[0], r[1] * 10]));
  mount(card, {key: 'duoc-c-142', categories: ys.map(String), series: [{name: 'Bác sĩ/10.000 dân', color: PLUM, values: ys.map(y => m.has(y) ? r2(m.get(y)) : null)}], unit: 'bác sĩ/10.000 dân', digits: 1, native: 'line', zeroBase: true, time: true});
  return card;
}
const HOSP = ['TNH Việt Yên', 'BV Quốc tế Thái Nguyên', 'TNH Phổ Yên', 'TNH Lạng Sơn'], HCOL = {'TNH Việt Yên': NAVY, 'BV Quốc tế Thái Nguyên': TEAL, 'TNH Phổ Yên': GOLD, 'TNH Lạng Sơn': PLUM, 'Công ty Dược TNH': GREY};
const TNH_SRC = () => link('TNH, báo cáo truyền thông quý 3/2026', obs.op[0].source_url);
function utilizationCard() {
  const occ = ofs(obs.op, 'bed_occupancy'), out = ofs(obs.op, 'outpatient_per_day'); if (!occ.length) return null;
  const card = mkCard('duoc-c-143', 'Hiệu suất sử dụng bệnh viện TNH', {src: TNH_SRC(), note: 'Kỳ mới nhất: Việt Yên Q3/2026 · Lạng Sơn T10/2026',
    info: info('Số cấp bệnh viện do TNH công bố, đọc từ nhãn biểu đồ. Công suất giường = tỷ lệ lấp đầy giường của bệnh viện, mẫu số là số giường của chính bệnh viện đó; giá trị trên 100% giữ nguyên, không cắt. Lượt khám ngoại trú trung bình mỗi ngày không gồm khám sức khỏe định kỳ. TNH Việt Yên: theo quý từ Q4/2024. TNH Lạng Sơn: theo tháng, hoạt động từ 15/7/2026. Chưa có chuỗi công suất của Bệnh viện Quốc tế Thái Nguyên và TNH Phổ Yên ngoài Q3/2026.')});
  let h = 'TNH Việt Yên', m = 'occ';
  const draw = () => { const L = (m === 'occ' ? occ : out).filter(r => r.entity === h).sort((a, b) => a.period < b.period ? -1 : 1);
    mount(card, {key: `duoc-c-143-${h}-${m}`, categories: L.map(r => /-/.test(r.period) ? pLabel(r.period) : qLabel(r.period)), series: [{name: m === 'occ' ? 'Công suất giường (%)' : 'Lượt khám ngoại trú/ngày', color: HCOL[h], values: L.map(r => r.value)}], unit: m === 'occ' ? '%' : 'lượt/ngày', digits: 0, native: 'bar', zeroBase: true}); };
  seg(card, 'Bệnh viện', [['TNH Việt Yên', 'TNH Việt Yên (quý)'], ['TNH Lạng Sơn', 'TNH Lạng Sơn (tháng)']], h, k => { h = k; draw(); });
  seg(card, 'Chỉ tiêu', [['occ', 'Công suất giường'], ['out', 'Lượt khám ngoại trú/ngày']], m, k => { m = k; draw(); });
  draw(); return card;
}
function volumeCard() {
  const vo = ofs(obs.op, 'outpatient_visits'), ip = ofs(obs.op, 'inpatient_cases'); if (!vo.length) return null;
  const card = mkCard('duoc-c-144', 'Lượt khám và ca nội trú theo bệnh viện', {src: TNH_SRC(), note: 'Kỳ mới nhất: Q3/2026 so với Q3/2025', info: info('Ba bệnh viện đang hoạt động cả hai kỳ (TNH Lạng Sơn mở từ 15/7/2026 nên chưa có kỳ so sánh). Số do TNH công bố, đọc từ nhãn biểu đồ; lượt khám ngoại trú ở bệnh viện, không gồm khám sức khỏe định kỳ.')});
  const hs = ['BV Quốc tế Thái Nguyên', 'TNH Phổ Yên', 'TNH Việt Yên']; let m = 'out';
  const draw = () => { const L = m === 'out' ? vo : ip; mount(card, {key: 'duoc-c-144-' + m, categories: hs, series: ['2025Q3', '2026Q3'].map((p, i) => ({name: qLabel(p), color: i ? NAVY : LIGHT, values: hs.map(e => L.find(r => r.entity === e && r.period === p)?.value ?? null)})), unit: m === 'out' ? 'lượt' : 'ca', digits: 0, native: 'bar', zeroBase: true}); };
  seg(card, 'Chỉ tiêu', [['out', 'Khám ngoại trú'], ['in', 'Nằm nội trú']], m, k => { m = k; draw(); }); draw(); return card;
}
function occCompareCard() {
  const L = ofs(obs.op, 'bed_occupancy').filter(r => r.period === '2026Q3'); if (L.length < 2) return null;
  const card = mkCard('duoc-c-145', 'Công suất giường TNH, Q3/2026', {src: TNH_SRC(), note: 'Kỳ: Q3/2026', info: info('Tỷ lệ lấp đầy giường do TNH công bố; mẫu số là số giường của từng bệnh viện, giá trị trên 100% giữ nguyên. TNH Lạng Sơn chỉ có số theo tháng (xem thẻ hiệu suất sử dụng).')});
  const o = L.slice().sort((a, b) => b.value - a.value);
  mount(card, {key: 'duoc-c-145', categories: o.map(r => r.entity), series: [{name: 'Công suất giường (%)', color: TEAL, values: o.map(r => r.value)}], unit: '%', digits: 0, native: 'hbar', zeroBase: true});
  return card;
}

/* ----- BCTC hợp nhất quý của TNH (PHARMA_FIN) ----- */
const FIN = () => window.PHARMA_FIN;
const tnh = it => { const F = FIN(), v = F?.data?.TNH?.[it]; return v ? v.map(x => fin(x) ? x : null) : null; };
const pLab = F => F.periods.map(qLabel);
const from = (F, it) => { const v = tnh(it); if (!v) return 0; const i = v.findIndex(fin); return i < 0 ? 0 : i; };
function sub(F, items) { let a = 0; items.forEach(it => { a = Math.max(a, from(F, it)); }); return a; }
function finCard(id, title, o) { return mkCard(id, title, {src: SRC.fin, cadence: 'quarterly', ...o}); }
const ttm = (v, i) => i >= 3 && [0, 1, 2, 3].every(k => fin(v[i - k])) ? v[i] + v[i - 1] + v[i - 2] + v[i - 3] : null;
function revCard() {
  const F = FIN(), v = tnh('revenue'); if (!v) return null; const a = sub(F, ['revenue']), L = pLab(F).slice(a);
  const card = finCard('duoc-c-146', 'Doanh thu thuần của TNH theo quý', {note: `Kỳ mới nhất: ${L.at(-1)}`, info: info('BCTC hợp nhất theo quý của Tập đoàn Bệnh viện TNH (bao gồm Công ty Dược TNH). Tăng trưởng so cùng quý năm trước chỉ tính khi có hai số dương.')});
  let m = 'v';
  const yoy = v.map((x, i) => i >= 4 && fin(x) && fin(v[i - 4]) && v[i - 4] > 0 ? (x / v[i - 4] - 1) * 100 : null);
  const draw = () => mount(card, m === 'v' ? {key: 'duoc-c-146-v', categories: L, series: [{name: 'Doanh thu thuần', color: NAVY, values: v.slice(a).map(r2)}], unit: 'tỷ đồng', digits: 1, native: 'bar', zeroBase: true}
    : {key: 'duoc-c-146-g', categories: L, series: [{name: 'Tăng so cùng quý năm trước', color: TEAL, values: yoy.slice(a).map(r2)}], unit: '%', digits: 1, native: 'bar', zeroBase: true});
  seg(card, 'Chỉ tiêu', [['v', 'Giá trị'], ['g', 'Tăng trưởng']], m, k => { m = k; draw(); }); draw(); return card;
}
function revUnitCard() {
  const R = ofs(obs.op, 'revenue_by_unit'); if (!R.length) return null;
  const units = ['BV Quốc tế Thái Nguyên', 'TNH Phổ Yên', 'TNH Việt Yên', 'TNH Lạng Sơn', 'Công ty Dược TNH'], ps = ['2025Q3', '2026Q3', '2025M9', '2026M9'];
  const card = mkCard('duoc-c-147', 'Doanh thu theo đơn vị của TNH', {src: TNH_SRC(), note: 'Kỳ mới nhất: Q3 và 9 tháng 2026', info: info('Doanh thu từng đơn vị TNH công bố trong báo cáo truyền thông, làm tròn tỷ đồng (nhãn biểu đồ gốc theo triệu đồng, làm tròn nghìn). TNH Lạng Sơn hoạt động từ 15/7/2026. Doanh thu các đơn vị cộng lại xấp xỉ doanh thu hợp nhất, chưa trừ loại trừ nội bộ.'), kind: 'periodic'});
  mount(card, {key: 'duoc-c-147', categories: ps.map(p => p.includes('M9') ? '9T/' + p.slice(2, 4) : qLabel(p)), series: units.map(u => ({name: u, color: HCOL[u], values: ps.map(p => R.find(r => r.entity === u && r.period === p)?.value ?? null)})), unit: 'tỷ đồng', digits: 0, native: 'stack', zeroBase: true, stackable: true});
  return card;
}
function grossCard() {
  const F = FIN(), g = tnh('gross'), r = tnh('revenue'); if (!g || !r) return null; const a = sub(F, ['gross', 'revenue']), L = pLab(F).slice(a);
  const card = finCard('duoc-c-148', 'Lợi nhuận gộp và biên gộp của TNH', {note: `Kỳ mới nhất: ${L.at(-1)}`, info: info('Lợi nhuận gộp hợp nhất ÷ doanh thu thuần cùng quý. Biên âm khi giá vốn vượt doanh thu.')});
  let m = 'v';
  const draw = () => mount(card, m === 'v' ? {key: 'duoc-c-148-v', categories: L, series: [{name: 'Lợi nhuận gộp', color: TEAL, values: g.slice(a).map(r2)}], unit: 'tỷ đồng', digits: 1, native: 'bar', zeroBase: true}
    : {key: 'duoc-c-148-m', categories: L, series: [{name: 'Biên lợi nhuận gộp', color: NAVY, values: g.map((x, i) => fin(x) && fin(r[i]) && r[i] > 0 ? x / r[i] * 100 : null).slice(a).map(r2)}], unit: '%', digits: 1, native: 'line', zeroBase: false, time: true});
  seg(card, 'Chỉ tiêu', [['v', 'Lợi nhuận gộp'], ['m', 'Biên gộp']], m, k => { m = k; draw(); }); draw(); return card;
}
function profitCard() {
  const F = FIN(), p = tnh('pbt'), n = tnh('npat'); if (!p || !n) return null; const a = sub(F, ['pbt', 'npat']), L = pLab(F).slice(a);
  const card = finCard('duoc-c-149', 'Lợi nhuận trước và sau thuế của TNH', {note: `Kỳ mới nhất: ${L.at(-1)}`, info: info('Lợi nhuận sau thuế hợp nhất (gồm phần của cổ đông không kiểm soát). Số âm là lỗ.')});
  mount(card, {key: 'duoc-c-149', categories: L, series: [{name: 'Lợi nhuận trước thuế', color: GOLD, values: p.slice(a).map(r2)}, {name: 'Lợi nhuận sau thuế', color: NAVY, values: n.slice(a).map(r2)}], unit: 'tỷ đồng', digits: 1, native: 'bar', zeroBase: true});
  return card;
}
function ebitdaCard() {
  const E = ofs(obs.op, 'ebitda'); if (!E.length) return null; const ps = ['2025Q3', '2026Q3', '2025M9', '2026M9'];
  const card = mkCard('duoc-c-14b', 'EBITDA của TNH do doanh nghiệp công bố', {src: TNH_SRC(), note: 'Kỳ mới nhất: Q3 và 9 tháng 2026', info: info('EBITDA theo báo cáo truyền thông quý 3/2026 của TNH (nhãn biểu đồ gốc theo triệu đồng, làm tròn nghìn). Định nghĩa EBITDA là của doanh nghiệp, không tự tính lại từ BCTC.')});
  mount(card, {key: 'duoc-c-14b', categories: ps.map(p => p.includes('M9') ? '9T/' + p.slice(2, 4) : qLabel(p)), series: [{name: 'EBITDA', color: TEAL, values: ps.map(p => E.find(r => r.period === p)?.value ?? null)}], unit: 'tỷ đồng', digits: 0, native: 'bar', zeroBase: true});
  return card;
}
function costCard() {
  const F = FIN(), it = tnh('interest'), da = tnh('da'); if (!it || !da) return null; const a = sub(F, ['interest', 'da']), L = pLab(F).slice(a);
  const card = finCard('duoc-c-14c', 'Chi phí lãi vay và khấu hao của TNH', {note: `Kỳ mới nhất: ${L.at(-1)}`, info: info('Chi phí lãi vay trong báo cáo kết quả kinh doanh; khấu hao TSCĐ theo báo cáo lưu chuyển tiền tệ. Chưa có số chi phí nhân công riêng trong nguồn BCTC đang dùng.')});
  mount(card, {key: 'duoc-c-14c', categories: L, series: [{name: 'Chi phí lãi vay', color: RED, values: it.slice(a).map(r2)}, {name: 'Khấu hao TSCĐ', color: GREY, values: da.slice(a).map(r2)}], unit: 'tỷ đồng', digits: 1, native: 'bar', zeroBase: true});
  return card;
}
function bridgeCard() {
  const F = FIN(); if (!F || !window.Chart) return null; const items = ['gross', 'selling', 'admin', 'fin_income', 'fin_exp', 'assoc', 'other', 'pbt'].map(k => [k, tnh(k)]); if (items.some(x => !x[1])) return null;
  const D_ = Object.fromEntries(items), P = F.periods, card = finCard('duoc-c-14d', 'Cầu nối lợi nhuận trước thuế của TNH', {note: 'Kỳ mới nhất: quý gần nhất có đủ số', info: info('Lợi nhuận trước thuế (LNTT) = lợi nhuận gộp − chi phí bán hàng − chi phí quản lý + doanh thu tài chính − chi phí tài chính + lãi liên kết + lợi nhuận khác. Mỗi cột là chênh lệch từng khoản giữa hai quý; "Khác" = lãi liên kết + lợi nhuận khác. Tổng khớp BCTC hợp nhất; không phân bổ lỗ cho từng bệnh viện vì chưa có số lỗ cấp cơ sở trừ TNH Lạng Sơn.')});
  card.el.classList.add('cl-wide-src'); let per = P.length - 1, base = 'yoy';
  const sel = el('select', 'pc-sel'); sel.setAttribute('aria-label', 'Kỳ'); sel.style.cssText = 'font:600 12px Inter,sans-serif;padding:4px 6px;border:1px solid #d6dbe8;border-radius:7px';
  card.ctl.append(sel); seg(card, 'So với', [['yoy', 'Cùng quý năm trước'], ['qoq', 'Quý liền trước']], base, k => { base = k; draw(); }); sel.addEventListener('change', () => { per = +sel.value; draw(); });
  card.host.innerHTML = '<div class="pc-brief"></div><div style="position:relative;height:320px"><canvas></canvas></div>';
  const brief = card.host.querySelector('.pc-brief'), cv = card.host.querySelector('canvas');
  const val = (k, i) => D_[k][i]; const need = i => items.every(([k]) => fin(val(k, i)));
  const plug = {id: 'pcBridgeLabels', afterDatasetsDraw(ch) { const {ctx} = ch, d = ch.config.data.datasets[0].labelsText || []; ctx.save(); ctx.font = '600 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#1F2A5C';
    ch.getDatasetMeta(0).data.forEach((bar, i) => { const lo = Math.min(bar.y, bar.base), hi = Math.max(bar.y, bar.base); ctx.fillText(d[i] || '', bar.x, d[i] && d[i].startsWith('−') && i && i < d.length - 1 ? hi + 15 : lo - 6); }); ctx.restore(); }};
  function draw() {
    const j = per - (base === 'yoy' ? 4 : 1);
    sel.innerHTML = P.map((p, i) => i >= (base === 'yoy' ? 4 : 1) && need(i) && need(i - (base === 'yoy' ? 4 : 1)) ? `<option value="${i}">${qLabel(p)}</option>` : '').reverse().join(''); if (![...sel.options].some(o => +o.value === per)) per = +sel.options[0]?.value; sel.value = String(per);
    window.Chart.getChart(cv)?.destroy(); const jj = per - (base === 'yoy' ? 4 : 1);
    if (!(jj >= 0) || !need(per) || !need(jj)) { brief.textContent = ''; return; }
    const d = k => val(k, per) - val(k, jj), steps = [['Lợi nhuận gộp', d('gross')], ['Chi phí bán hàng', -d('selling')], ['Chi phí quản lý', -d('admin')], ['Tài chính (ròng)', d('fin_income') - d('fin_exp')], ['Khác', d('assoc') + d('other')]];
    const start = val('pbt', jj), end = val('pbt', per), recon = steps.reduce((a, s) => a + s[1], 0), resid = end - start - recon; if (Math.abs(resid) > 0.02) steps[4][1] += resid;  // làm tròn BCTC: dồn phần lệch nhỏ vào "Khác" và ghi trong bảng
    let run = start; const bars = [[0, start]]; steps.forEach(s => { bars.push([run, run + s[1]]); run += s[1]; }); bars.push([0, end]);
    const labels = [`LNTT ${qLabel(P[jj])}`, ...steps.map(s => s[0]), `LNTT ${qLabel(P[per])}`], txt = [start, ...steps.map(s => s[1]), end].map((x, i) => i === 0 || i === steps.length + 1 ? nf(x, 1) : (x >= 0 ? '+' : '−') + nf(Math.abs(x), 1));
    brief.innerHTML = `Lợi nhuận trước thuế ${nf(start, 1)} → ${nf(end, 1)} tỷ đồng · doanh thu thuần ${nf(val0('revenue', jj), 1)} → ${nf(val0('revenue', per), 1)} tỷ đồng`;
    new Chart(cv, {type: 'bar', plugins: [plug], data: {labels, datasets: [{data: bars, backgroundColor: bars.map((b, i) => i === 0 || i === bars.length - 1 ? NAVY : (b[1] - b[0] >= 0 ? '#2a9fa3' : RED)), borderRadius: 4, maxBarThickness: 80, labelsText: txt}]},
      options: {responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {top: 22, bottom: 18}}, plugins: {legend: {display: false}, tooltip: {callbacks: {label: c => txt[c.dataIndex] + ' tỷ đồng'}}}, scales: {y: {grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B'}}, x: {grid: {display: false}, ticks: {color: '#334155', font: {size: 12}}}}}});
    card.note.textContent = `Kỳ ${qLabel(P[per])} so với ${base === 'yoy' ? 'cùng quý năm trước' : 'quý liền trước'}${Math.abs(resid) > 0.02 ? ` · phần lệch làm tròn ${nf(resid, 2)} tỷ đồng dồn vào "Khác"` : ''} · tổng các khoản khớp LNTT kỳ nay`;
  }
  const val0 = (k, i) => tnh(k)?.[i];
  draw(); return card;
}
function capexCard() {
  const F = FIN(), cf = tnh('cfo'), cx = tnh('capex'); if (!cf || !cx) return null; const a = sub(F, ['cfo', 'capex']), L = pLab(F).slice(a);
  const card = finCard('duoc-c-14e', 'Dòng tiền và chi đầu tư của TNH', {note: `Kỳ mới nhất: ${L.at(-1)}`, info: info('Dòng tiền hoạt động và tiền chi mua sắm, xây dựng TSCĐ theo báo cáo lưu chuyển tiền tệ quý (số riêng từng quý theo VNDirect). Chi đầu tư vẽ số dương = tiền chi ra.')});
  mount(card, {key: 'duoc-c-14e', categories: L, series: [{name: 'Dòng tiền hoạt động', color: NAVY, values: cf.slice(a).map(r2)}, {name: 'Chi mua sắm, xây dựng TSCĐ', color: GOLD, values: cx.slice(a).map(x => fin(x) ? r2(Math.abs(x)) : null)}], unit: 'tỷ đồng', digits: 1, native: 'bar', zeroBase: true});
  return card;
}
function debtCard() {
  const F = FIN(), sd = tnh('st_debt'), ld = tnh('lt_debt'), cs = tnh('cash'), si = tnh('st_invest'); if (!sd || !ld || !cs) return null; const a = sub(F, ['st_debt', 'lt_debt', 'cash']), L = pLab(F).slice(a);
  const debt = sd.map((x, i) => fin(x) && fin(ld[i]) ? x + ld[i] : null), net = debt.map((x, i) => fin(x) && fin(cs[i]) ? x - cs[i] - (fin(si?.[i]) ? si[i] : 0) : null);
  const card = finCard('duoc-c-14f', 'Nợ vay và nợ vay ròng của TNH', {note: `Kỳ mới nhất: ${L.at(-1)}`, info: info('Nợ vay = vay ngắn hạn + vay dài hạn; nợ vay ròng = nợ vay − tiền − đầu tư tài chính ngắn hạn, cuối quý.')});
  mount(card, {key: 'duoc-c-14f', categories: L, series: [{name: 'Nợ vay', color: PLUM, values: debt.slice(a).map(r2)}, {name: 'Nợ vay ròng', color: TEAL, values: net.slice(a).map(r2)}], unit: 'tỷ đồng', digits: 0, native: 'bar', zeroBase: true});
  return card;
}
function capitalCard() {
  const F = FIN(), rev = tnh('revenue'), ta = tnh('total_assets'), pb = tnh('pbt'), it = tnh('interest'), eq = tnh('equity'), sd = tnh('st_debt'), ld = tnh('lt_debt'), cs = tnh('cash'); if (!rev || !ta || !pb || !it || !eq || !sd || !ld || !cs) return null;
  const n = F.periods.length, avg = (v, i) => fin(v[i]) && fin(v[i - 4]) ? (v[i] + v[i - 4]) / 2 : null;
  const turn = rev.map((_, i) => i >= 4 ? (a => fin(a) && avg(ta, i) ? a / avg(ta, i) : null)(ttm(rev, i)) : null);
  const ic = rev.map((_, i) => fin(eq[i]) && fin(sd[i]) && fin(ld[i]) && fin(cs[i]) ? eq[i] + sd[i] + ld[i] - cs[i] : null);
  const roic = rev.map((_, i) => { if (i < 4) return null; const e = ttm(pb, i), l = ttm(it, i), c = avg(ic, i); return fin(e) && fin(l) && fin(c) && c > 0 ? (e + l) / c * 100 : null; });
  const a = Math.max(0, turn.findIndex(fin)), L = pLab(F).slice(a);
  const card = finCard('duoc-c-14g', 'Hiệu quả sử dụng vốn của TNH', {note: `Kỳ mới nhất: ${L.at(-1)}`, info: info('Tính từ BCTC hợp nhất, trên 4 quý gần nhất (TTM), mẫu số bình quân đầu và cuối kỳ cách 4 quý. Vòng quay tài sản = doanh thu thuần TTM ÷ tổng tài sản bình quân. ROIC trước thuế = (lợi nhuận trước thuế + chi phí lãi vay) TTM ÷ vốn đầu tư bình quân, vốn đầu tư = vốn chủ sở hữu + nợ vay − tiền. Không trừ thuế vì doanh nghiệp đang lỗ.')});
  let m = 'turn';
  const draw = () => mount(card, m === 'turn' ? {key: 'duoc-c-14g-t', categories: L, series: [{name: 'Vòng quay tài sản', color: NAVY, values: turn.slice(a).map(x => fin(x) ? Math.round(x * 1000) / 1000 : null)}], unit: 'vòng', digits: 2, native: 'line', zeroBase: false, time: true}
    : {key: 'duoc-c-14g-r', categories: L, series: [{name: 'ROIC trước thuế', color: PLUM, values: roic.slice(a).map(r2)}], unit: '%', digits: 1, native: 'line', zeroBase: false, time: true});
  seg(card, 'Chỉ tiêu', [['turn', 'Vòng quay tài sản'], ['roic', 'ROIC trước thuế']], m, k => { m = k; draw(); }); draw(); return card;
}
function planCard() {
  const F = FIN(), rev = tnh('revenue'), pl = ofs(obs.op, 'plan_revenue').at(-1), pg = ofs(obs.op, 'plan_progress'); if (!rev || !pl) return null;
  const i = rev.length - 1, y = F.periods[i].slice(0, 4), q = +F.periods[i].slice(5); if (y !== '2026' || q < 1) return null;
  const ytd = [0, 1, 2, 3].slice(0, q).reduce((a, k) => a + (rev[i - k] ?? 0), 0);
  const rows = [{name: 'TNH hợp nhất · doanh thu ' + q * 3 + ' tháng', v: ytd, plan: pl.value, note: `kế hoạch cả năm ${nf(pl.value)} tỷ đồng`}]
    .concat(pg.map(p => { const m = /(\d+)\s*tỷ/.exec(p.unit), plan = m ? +m[1] : null, act = plan ? plan * p.value / 100 : null; return plan ? {name: p.entity + ' · doanh thu 9 tháng', v: act, plan, note: `kế hoạch ${nf(plan)} tỷ đồng`, pct: p.value} : null; })).filter(Boolean);
  const card = mkCard('duoc-c-14h', 'Tiến độ doanh thu so kế hoạch 2026', {src: TNH_SRC() + ' · ' + SRC.fin + ' · ' + link('Vietnamfinance (kế hoạch 2026)', pl.source_url), note: 'Số lũy kế đến Q3/2026; kế hoạch công bố trước đó', cadence: 'quarterly',
    info: info('Thanh tiến độ riêng, không đặt cạnh doanh thu quý. Doanh thu hợp nhất lũy kế lấy từ BCTC; kế hoạch hợp nhất 836 tỷ đồng lấy từ bài báo dẫn kế hoạch kinh doanh 2026 (kế hoạch lợi nhuận sau thuế: lỗ hơn 51 tỷ đồng). Lạng Sơn và Công ty Dược: % hoàn thành do TNH công bố, kế hoạch năm nêu trong cùng báo cáo.')});
  card.host.innerHTML = rows.map(r => { const p = r.pct ?? r.v / r.plan * 100; return `<div class="pc-bl"><span>${esc(r.name)}</span><div class="t"><i style="width:${Math.min(100, p).toFixed(1)}%;background:${NAVY}"></i></div><span class="r">${nf(p, 0)}% · ${esc(r.note)}</span></div>`; }).join('');
  return card;
}

/* ---------- Dựng ---------- */
function section(id, num, title) { const s = el('section', 'pp-panel pp-q pc-sec'); s.id = id; s.style.setProperty('display', 'block', 'important'); s.innerHTML = `<header class="pp-ph"><span class="pp-num">${num}</span><div><h3>${esc(title)}</h3></div></header>`; return s; }
function build() {
  if (host.dataset.built) return; host.dataset.built = '1';
  const root = el('div', 'pc-root');
  const nav = el('nav', 'pc-nav'); nav.setAttribute('aria-label', 'Nhà thuốc và dịch vụ y tế');
  nav.innerHTML = [['pc-s1', '4.1 Nhu cầu chăm sóc sức khỏe'], ['pc-s2', '4.2 Bán lẻ dược'], ['pc-s3', '4.3 Tiêm chủng'], ['pc-s4', '4.4 Bệnh viện']].map(([id, t]) => `<a href="#${id}" data-go="${id}">${t}</a>`).join('');
  nav.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (!a) return; e.preventDefault(); document.getElementById(a.dataset.go)?.scrollIntoView({behavior: 'smooth', block: 'start'}); });
  root.append(nav);
  const add = (s, ...xs) => xs.forEach(x => x && s.append(x));
  const lastOf = (e, list) => list.filter(r => r.entity === e).sort((a, b) => pOrder(a.period) - pOrder(b.period)).at(-1);
  // 4.1
  const s1 = section('pc-s1', '4.1', 'Nhu cầu chăm sóc sức khỏe');
  { const g = gdpRecs(), l = g.at(-1), p = g.find(r => r.date === (+l.date.slice(0, 4) - 1) + l.date.slice(4)), cov = M2('bhyt_coverage'), V = ofs(obs.ins, 'visits_ytd').find(r => r.part === 'total'), K = ofs(obs.ins, 'cost_ytd').find(r => r.part === 'total');
    add(s1, kpis([cov && {label: 'Tỷ lệ dân số tham gia BHYT', value: nf(cov.value, 1) + '%', delta: cov.data_status === 'estimate' ? 'ước' : '', sub: cov.period + ' · BHXH Việt Nam'},
      V && {label: 'Lượt khám chữa bệnh BHYT, 8 tháng/2026', value: nf(V.value, 1), unit: 'triệu lượt', delta: sg(V.yoy_published_pct, 1) + '% so cùng kỳ', sub: 'BHXH Việt Nam'},
      K && {label: 'Chi KCB BHYT, 8 tháng/2026', value: nf(K.value, 0), unit: 'tỷ đồng', delta: sg(K.yoy_published_pct, 1) + '% so cùng kỳ', sub: 'BHXH Việt Nam'}]),
      row(gdpCard(), spendCard()), row(shareCard(), popCard()), row(bhytAnnual('visits'), bhytAnnual('cost')), row(bhytGrowth(), bhytPerVisit())); }
  // 4.2
  const s2 = section('pc-s2', '4.2', 'Bán lẻ dược');
  { const a = lastOf('LC', obs.net), ak2 = lastOf('AK', obs.net), pc = lastOf('PC', obs.net), na = D.net_adds_pharmacy.LC.at(-1), cu = obs.cum.filter(r => r.entity === 'LC').sort((x, y) => pOrder(x.period) - pOrder(y.period)).at(-1);
    const ytd = (a && obs.net.find(r => r.entity === 'LC' && r.period === (a.period.slice(0, 4) - 1) + '')) ? a.value - obs.net.find(r => r.entity === 'LC' && r.period === (a.period.slice(0, 4) - 1) + '').value : null;
    add(s2, kpis([a && {label: 'Nhà thuốc Long Châu', value: nf(a.value), unit: 'nhà thuốc', delta: na ? 'tăng ròng ' + sg(na.value, 0) + ' trong ' + qLabel(na.period) + (ytd != null ? ' · ' + sg(ytd, 0) + ' từ đầu năm' : '') : '', sub: pLabel(a.period) + ' · FRT'},
      ak2 && {label: 'Nhà thuốc An Khang', value: nf(ak2.value), unit: 'nhà thuốc', delta: sg(D.net_adds_pharmacy.AK.at(-1)?.value, 0) + ' trong ' + qLabel(D.net_adds_pharmacy.AK.at(-1)?.period || ''), sub: pLabel(ak2.period) + ' · MWG'},
      pc && {label: 'Nhà thuốc Pharmacity', value: nf(pc.value), unit: 'nhà thuốc', delta: '', sub: pLabel(pc.period) + ' · Mekong Capital'},
      cu && {label: 'Doanh thu chuỗi Long Châu, lũy kế', value: nf(cu.value, 0), unit: 'tỷ đồng', delta: fin(cu.yoy_published_pct) ? sg(cu.yoy_published_pct, 0) + '% so cùng kỳ' : '', sub: pLabel(cu.period) + ' · FRT'}]));
    add(s2, stage('Quy mô', 'Quy mô hoạt động'), row(storesCard(), netCard('duoc-c-122', 'Tăng ròng số nhà thuốc theo quý', D.net_adds_pharmacy, NAVY, 'nhà thuốc', srcLinks(obs.net))),
      row(storeYoYCard(), mixCard()), stage('Hiệu suất', 'Hiệu suất vận hành'), row(psmCard()), stage('Doanh thu', 'Doanh thu'), row(lcRevCard(), lcCumCard()), row(revGrowthCard())); }
  // 4.3
  const s3 = section('pc-s3', '4.3', 'Tiêm chủng');
  { const a = lastOf('LC', obs.vac), na = D.net_adds_vaccination.LC.at(-1), vn = lastOf('VNVC', obs.vac);
    add(s3, kpis([a && {label: 'Trung tâm tiêm chủng Long Châu', value: nf(a.value), unit: 'trung tâm', delta: na ? 'tăng ròng ' + sg(na.value, 0) + ' trong ' + qLabel(na.period) : '', sub: pLabel(a.period) + ' · FRT'},
      vn && {label: 'Trung tâm VNVC', value: 'gần ' + nf(vn.value), unit: 'trung tâm', delta: '', sub: pLabel(vn.period) + ' · số làm tròn theo bài báo'}]),
      stage('Quy mô', 'Quy mô hoạt động'), row(vacCentersCard(), netCard('duoc-c-132', 'Tăng ròng trung tâm tiêm chủng Long Châu', D.net_adds_vaccination, NAVY, 'trung tâm', srcLinks(obs.vac.filter(r => r.entity === 'LC')))), row(vacYoYCard(), vacCompareCard()), stage('Giá', 'Giá vaccine công khai'), row(vaccinePriceCard(), vaccineOriginCard())); }
  // 4.4
  const s4 = section('pc-s4', '4.4', 'Bệnh viện');
  { const F = FIN(), v = F && tnh('revenue'), i = v ? v.length - 1 : -1, occ = ofs(obs.op, 'bed_occupancy').filter(r => r.entity === 'TNH Việt Yên').sort((a, b) => a.period < b.period ? -1 : 1).at(-1), bd = ofs(obs.mk, 'beds_per_10k_moh').at(-1);
    const np = F && tnh('npat');
    add(s4, kpis([occ && {label: 'Công suất giường TNH Việt Yên', value: nf(occ.value, 0) + '%', delta: '', sub: qLabel(occ.period) + ' · TNH'},
      v && fin(v[i]) && {label: 'Doanh thu thuần TNH', value: nf(v[i], 1), unit: 'tỷ đồng', delta: fin(v[i - 4]) ? sg((v[i] / v[i - 4] - 1) * 100, 1) + '% so cùng quý' : '', sub: qLabel(F.periods[i]) + ' · BCTC hợp nhất'},
      np && fin(np[i]) && {label: 'Lợi nhuận sau thuế TNH', value: sg(np[i], 1), unit: 'tỷ đồng', delta: '', sub: qLabel(F.periods[i]) + ' · BCTC hợp nhất'},
      bd && {label: 'Giường bệnh trên 10.000 dân', value: nf(bd.value, 1), unit: 'giường', delta: '', sub: bd.period + ' · Bộ Y tế'}]),
      stage('Nguồn cung', 'Nguồn cung toàn ngành'), row(bedsCard(), doctorsCard()), stage('Hiệu suất', 'Hiệu suất vận hành'), row(utilizationCard()), row(volumeCard(), occCompareCard()),
      stage('Doanh thu', 'Doanh thu'), row(revCard(), revUnitCard()), stage('Lợi nhuận', 'Lợi nhuận'), row(grossCard(), profitCard()), row(ebitdaCard(), costCard()), row(bridgeCard()),
      stage('Vốn', 'Hiệu quả sử dụng vốn'), row(capexCard(), debtCard()), row(capitalCard(), planCard())); }
  root.append(s1, s2, s3, s4); host.append(root); host.hidden = false;
}
function M2(series) { return (window.PHARMA_MARKET?.curated?.bhyt || []).filter(r => r.series_id === series).sort((a, b) => a.period < b.period ? -1 : 1).at(-1); }
const visible = () => host.isConnected && host.offsetParent !== null;
const tryBuild = () => { if (!host.dataset.built && visible() && window.PHARMA_FIN) build(); };
if (window.IntersectionObserver) new IntersectionObserver(() => tryBuild()).observe(host);
window.addEventListener('hashchange', () => setTimeout(tryBuild, 0)); window.addEventListener('pharma:frame', () => setTimeout(tryBuild, 50));
document.addEventListener('click', e => { if (e.target.closest('.pp-tab,[data-tab],.tabbtn')) setTimeout(tryBuild, 0); });
setTimeout(tryBuild, 2400); setTimeout(tryBuild, 4000);
window.PharmaCare = {build};
})();
