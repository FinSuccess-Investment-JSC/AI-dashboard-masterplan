/* Pharmaceutical Market Monitor · Dược › Bức tranh ngành › Toàn ngành (03/12/2026).
   Dựng từ window.PHARMA_MARKET (data/pharma-market.js ← scripts/build_pharma_market.py): chỉ mô tả dữ liệu, mỗi chart có dòng Nguồn.
   Chart nào thiếu dữ liệu thật thì KHÔNG dựng (không bịa số, không nội suy). Chạy trước pharma-frame.js, đưa kết quả vào #pharma-market;
   khung PICT 'all' của pharma-frame.js lấy khối này và các ô số spk-mk-*. Trong khối tự vẽ dùng div/span (pharma-frame ép cỡ p/li/small/td). */
(() => {
'use strict';
const M = window.PHARMA_MARKET, host = document.getElementById('pharma-market');
if (document.body.dataset.sector !== 'pharma' || !M || !host) return;
const CT = window.ChartTypes;
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const mlab = m => 'T' + Number(m.slice(5, 7)) + '/' + m.slice(2, 4);
const C = {navy: '#2938A8', teal: '#59C5C8', gold: '#c29100', plum: '#861C52', grey: '#8b95a8', green: '#27af95', red: '#d1583f', light: '#aab3e6'};
const SRC = {
  customs: '<a href="https://www.customs.gov.vn/index.jsp?pageId=4&cid=1294" target="_blank" rel="noopener">Cục Hải quan</a>',
  nso: '<a href="https://www.nso.gov.vn/" target="_blank" rel="noopener">Cục Thống kê (NSO)</a>',
  wb: '<a href="https://data.worldbank.org/country/vietnam" target="_blank" rel="noopener">World Bank (WDI)</a>',
  ghed: '<a href="https://apps.who.int/nha/database" target="_blank" rel="noopener">WHO GHED qua World Bank</a>',
  ct: '<a href="https://comtradeapi.un.org/" target="_blank" rel="noopener">UN Comtrade</a>',
};
const link = (t, u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
const mapOf = s => { const o = {}; (s?.records || []).forEach(([k, v]) => { if (fin(v)) o[k] = v; }); return o; };
const cur = n => (M.curated?.[n]) || [];

const css = document.createElement('style'); css.id = 'pharma-market-style';
css.textContent = `#pharma-market{display:block}#pharma-market .pm-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:stretch;margin:0 0 14px}
#pharma-market .pm-row>.card{margin:0;min-width:0;display:flex;flex-direction:column}#pharma-market .pm-row>.card:only-child{grid-column:1/-1}
#pharma-market .pm-card .pm-host{flex:1 1 auto;min-width:0;min-height:0!important}#pharma-market .pm-ctl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0 8px}
#pharma-market .pm-seg{display:inline-flex;border:1px solid #D5DAEC;border-radius:8px;overflow:hidden}
#pharma-market .pm-seg button{border:0;background:#fff;color:#4a5578;font:600 12px Inter,sans-serif;padding:5px 10px;cursor:pointer}
#pharma-market .pm-seg button+button{border-left:1px solid #D5DAEC}#pharma-market .pm-seg button[aria-pressed="true"]{background:#2938A8;color:#fff}
#pharma-market .pm-seg select{border:0;background:#fff;font:600 12px Inter,sans-serif;padding:5px 8px;color:#4a5578}
#pharma-market .pm-bar{display:flex;height:34px;border-radius:8px;overflow:hidden;margin:8px 0 6px}#pharma-market .pm-bar span{display:flex;align-items:center;justify-content:center;color:#fff;font:700 12.5px Inter,sans-serif;white-space:nowrap;overflow:hidden}
#pharma-market .pm-bl{display:grid;grid-template-columns:130px minmax(0,1fr);gap:10px;align-items:center;margin:6px 0}#pharma-market .pm-bl>span{font:600 12.5px Inter,sans-serif;color:#1F2A5C}
#pharma-market .pm-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font:12px Inter,sans-serif;color:#5b6784;margin:6px 0 0}#pharma-market .pm-leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px}
#pharma-market .pm-cr{display:grid;grid-template-columns:104px minmax(0,1fr) 78px 52px 62px;gap:8px;align-items:center;min-height:26px;font:12.5px Inter,sans-serif;color:#1F2A5C}
#pharma-market .pm-cr.pm-ch{font:600 11.5px Inter,sans-serif;color:#7a84a6;min-height:20px}#pharma-market .pm-cr b{font-weight:600}#pharma-market .pm-cr .r{text-align:right}
#pharma-market .pm-track{height:12px;background:#EEF0F8;border-radius:4px;overflow:hidden}#pharma-market .pm-track i{display:block;height:100%;border-radius:4px}
#pharma-market .pm-up{color:#2938A8}#pharma-market .pm-dn{color:#B3303F}
#pharma-market .pm-stage{margin:22px 0 10px}#pharma-market .pm-heat table{border-collapse:separate;border-spacing:2px;width:100%;table-layout:fixed}
#pharma-market .pm-heat th{font:600 11px Inter,sans-serif;color:#6b7392;text-align:center;padding:2px 0;white-space:nowrap}#pharma-market .pm-heat thead th:first-child{width:200px}#pharma-market .pm-heat th[scope=row]{text-align:left;width:200px;white-space:normal;padding-right:8px;color:#1F2A5C;font-size:12px}
#pharma-market .pm-heat td{height:30px;text-align:center;font:600 11px Inter,sans-serif;border-radius:4px;background:var(--c,#E9ECF3);color:var(--t,#1F2A5C);padding:0}
#pharma-market .pm-heat td.na{background:#E9ECF3;color:#9aa3b5}#pharma-market .pm-heat{overflow-x:auto}#pharma-market .pm-heat table{min-width:720px}
@media (max-width:900px){#pharma-market .pm-row{grid-template-columns:minmax(0,1fr)}}@media (max-width:600px){#pharma-market .pm-cr{grid-template-columns:76px minmax(0,1fr) 60px 42px 50px;gap:5px;font-size:11.5px}#pharma-market .pm-bl{grid-template-columns:1fr}}`;
document.head.append(css);

/* ---------- Khung thẻ ---------- */
let seq = 0;
function mkCard(id, title, o = {}) {
  const c = document.createElement('section'); c.className = 'card pm-card';
  Object.assign(c.dataset, {blockId: id, updateKind: o.kind || 'periodic', cadence: o.cadence || 'monthly', refreshStatus: 'loaded', sourceIds: 'public'});
  const hid = 'pm-' + id;
  c.innerHTML = `<div class="chart-title">${esc(title)}</div><div class="pm-ctl"></div><div class="pm-host" id="${hid}"></div><div class="pw-src">Nguồn: ${o.src}</div>${o.note ? `<div class="pw-src-note">${o.note}</div>` : ''}${o.info ? `<details class="note-icon"><summary>ⓘ Phạm vi và phương pháp</summary><div>${o.info}</div></details>` : ''}`;
  return {el: c, host: c.querySelector('.pm-host'), ctl: c.querySelector('.pm-ctl'), id};
}
function seg(card, name, opts, init, on) {
  const w = document.createElement('div'); w.className = 'pm-seg'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', name);
  w.innerHTML = opts.map(([k, t]) => `<button type="button" data-k="${esc(k)}" aria-pressed="${k === init}">${esc(t)}</button>`).join('');
  w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; w.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); on(b.dataset.k); });
  card.ctl.append(w); return w;
}
function mount(card, model) {
  model.key = model.key || card.id; model.aria = model.aria || card.id;
  if (!CT) { card.host.textContent = ''; return; }
  CT.mount(card.host, model, () => { card.host.innerHTML = CT.render(model, model.native); });
}
const row = (...cards) => { const r = document.createElement('div'); r.className = 'pm-row'; cards.filter(Boolean).forEach(c => r.append(c.el)); return r.children.length ? r : null; };
const stage = (n, t) => { const d = document.createElement('div'); d.className = 'pp-stage pm-stage'; d.innerHTML = `<span>${n}</span><h3>${esc(t)}</h3>`; return d; };
const sections = [];
const addSection = (n, t, rows) => { const rs = rows.filter(Boolean); if (rs.length) sections.push(stage(n, t), ...rs); };

/* ---------- Dữ liệu ---------- */
const imp = mapOf(M.customs?.import_drugs), api = mapOf(M.customs?.import_api);
const iip = mapOf(M.nso?.iip_pharma), iipY = mapOf(M.nso?.iip_pharma_ytd), cpiY = mapOf(M.nso?.cpi_health_yoy);
const lastKey = o => Object.keys(o).sort().at(-1);
const prevYear = m => (Number(m.slice(0, 4)) - 1) + m.slice(4);
const allMonths = (a, b) => { const o = []; for (let y = +a.slice(0, 4), m = +a.slice(5, 7); y * 12 + m <= +b.slice(0, 4) * 12 + +b.slice(5, 7);) { o.push(y + '-' + String(m).padStart(2, '0')); if (++m > 12) { m = 1; y++; } } return o; };

/* Gộp chuỗi tháng: quý/năm chỉ khi đủ mọi tháng; YTD = tháng 1 đến tháng cuối của kỳ công bố mới nhất. */
function aggregate(s, mode) {
  const ks = Object.keys(s).sort(); if (!ks.length) return null;
  const first = ks[0], last = ks.at(-1);
  if (mode === 'm') { const ms = allMonths(first, last); return {cats: ms.map(mlab), vals: ms.map(m => s[m] ?? null), prev: ms.map(m => s[prevYear(m)] ?? null), when: ms}; }
  const sumM = (y, ms) => ms.every(m => fin(s[y + '-' + String(m).padStart(2, '0')])) ? ms.reduce((a, m) => a + s[y + '-' + String(m).padStart(2, '0')], 0) : null;
  const y0 = +first.slice(0, 4), y1 = +last.slice(0, 4), lm = +last.slice(5, 7);
  const cats = [], vals = [], prev = [], when = [];
  if (mode === 'q') {
    for (let y = y0; y <= y1; y++) for (let q = 1; q <= 4; q++) { if (y === y1 && q * 3 > lm + 2) break;
      const ms = [q * 3 - 2, q * 3 - 1, q * 3]; cats.push('Q' + q + '/' + y); vals.push(sumM(y, ms)); prev.push(y > y0 ? sumM(y - 1, ms) : null); when.push(y + 'Q' + q); }
  } else if (mode === 'y') {
    for (let y = y0; y <= y1; y++) { cats.push(String(y)); vals.push(sumM(y, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])); prev.push(y > y0 ? sumM(y - 1, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) : null); when.push(String(y)); }
  } else {
    const ms = Array.from({length: lm}, (_, i) => i + 1);
    for (let y = y0; y <= y1; y++) { cats.push(String(y)); vals.push(sumM(y, ms)); prev.push(y > y0 ? sumM(y - 1, ms) : null); when.push(String(y)); }
  }
  let a = 0; while (a < vals.length && vals[a] == null) a++;
  let b = vals.length; while (b > a && vals[b - 1] == null) b--;
  return {cats: cats.slice(a, b), vals: vals.slice(a, b), prev: prev.slice(a, b), when: when.slice(a, b), ytdTo: mode === 'ytd' ? lm : null};
}
const yoyOf = (v, p) => fin(v) && fin(p) && p > 0 ? (v / p - 1) * 100 : null;
const r1 = v => fin(v) ? Math.round(v * 100) / 100 : null;

/* ---------- KPI ---------- */
function kpi(id, value, unit, sub, delta) {
  const t = document.getElementById(id)?.closest('.kpi'); if (!t || value == null) return;
  const ve = t.querySelector('.value'); ve.textContent = value;
  if (unit) { const u = document.createElement('span'); u.className = 'unit'; u.style.cssText = 'font-size:12px;font-weight:600;color:var(--muted,#6b7a90);margin-left:6px;letter-spacing:0'; u.textContent = unit; ve.append(u); }
  t.querySelector('.sub').textContent = sub || ''; t.querySelector('.delta').textContent = delta || '';
}
{
  const sz = cur('market-size').find(r => r.series_id === 'size_imarc'); if (sz) kpi('spk-mk-size', nf(sz.value, 2), 'tỷ USD', sz.period + ' · IMARC, ước tính', '');
  const cp = cur('capita-spend')[0]; if (cp) kpi('spk-mk-capita', nf(cp.value, 1), 'USD/người/năm', cp.period + ' · Cục Quản lý Dược', '');
  const bh = cur('bhyt').filter(r => r.series_id === 'bhyt_coverage').sort((a, b) => a.period < b.period ? -1 : 1).at(-1); if (bh) kpi('spk-mk-bhyt', nf(bh.value, 1) + '%', '', bh.period + ' · BHXH Việt Nam, ' + (bh.data_status === 'actual' ? 'số thực hiện' : 'ước tính'), '');
  const l = lastKey(iip); if (l) { const ly = lastKey(iipY); kpi('spk-mk-iip', sg(iip[l], 1) + '%', '', 'T' + Number(l.slice(5)) + '/' + l.slice(0, 4) + ' so cùng kỳ · NSO', ly ? 'lũy kế ' + sg(iipY[ly], 1) + '%' : ''); }
  const mk = (id, s, lbl) => { const l = lastKey(s); if (!l) return; const p = s[prevYear(l)]; kpi(id, nf(s[l], 0), 'triệu USD', mlab(l) + ' · Hải quan', fin(p) ? sg(yoyOf(s[l], p), 1) + '% so cùng kỳ' : ''); };
  mk('spk-mk-import', imp); mk('spk-mk-api', api);
}

/* ---------- 1.1 Quy mô và cơ cấu thị trường ---------- */
function channelBars() {
  const ch = cur('channel-mix')[0]; if (!ch) return null;
  const card = mkCard('duoc-m-111', 'Cơ cấu thị trường dược theo kênh', {kind: 'document', cadence: 'annual',
    src: link('VDSC, báo cáo ngành dược 01/2024', ch.source_url), info: esc(ch.data_definition) + ' Tỷ trọng theo giá trị, năm ' + esc(ch.period) + '. Cơ cấu theo nguồn cung (sản xuất trong nước/nhập khẩu) và theo nhóm sản phẩm chưa có nguồn công bố đủ tin cậy nên không hiển thị; không dùng kim ngạch nhập khẩu (giá hải quan) để chia quy mô thị trường (giá bán lẻ).'});
  const cols = [C.navy, C.teal, C.gold];
  card.host.innerHTML = `<div class="pm-bl"><span>Theo kênh, giá trị · ${esc(ch.period)}</span><div class="pm-bar" role="img" aria-label="Cơ cấu theo kênh">${ch.parts.map((p, i) => `<span style="width:${p[1]}%;background:${cols[i]}" title="${esc(p[0])}: ${nf(p[1], 0)}% (${esc(p[2])})">${esc(p[0])} ${nf(p[1], 0)}%</span>`).join('')}</div></div>
    <div class="pm-leg">${ch.parts.map((p, i) => `<span><i style="background:${cols[i]}"></i>${esc(p[0])}: ${nf(p[1], 0)}% · ${esc(p[2])}</span>`).join('')}</div>`;
  return card;
}
function sizeChart() {
  const rows = cur('market-size'); if (!rows.length) return null;
  const years = [...new Set(rows.map(r => r.period))].sort();
  const srcs = [['size_press_moh', 'Báo chí tổng hợp (dẫn Bộ Y tế), thực tế/ước tính', C.navy, 'estimate'], ['size_vdsc', 'VDSC (2023)', C.teal, null], ['size_imarc', 'IMARC (2025, ước tính)', C.gold, null], ['size_press_moh', 'Dự báo (báo chí)', C.light, 'forecast']];
  const series = srcs.map(([id, name, color, st]) => ({name, color, values: years.map(y => { const r = rows.find(x => x.series_id === id && x.period === y && (!st || x.data_status === st) && (st !== 'estimate' || x.data_status !== 'forecast')); return r ? r.value : null; })})).filter(s => s.values.some(fin));
  const card = mkCard('duoc-m-112', 'Quy mô thị trường dược Việt Nam', {kind: 'document', cadence: 'annual',
    src: link('PLO/Tuổi Trẻ', cur('market-size')[0].source_url) + ' · ' + link('VDSC', cur('market-size').find(r => r.series_id === 'size_vdsc').source_url) + ' · ' + link('IMARC qua Stockbiz', cur('market-size').find(r => r.series_id === 'size_imarc').source_url),
    info: 'Mỗi nguồn một màu, không nối thành chuỗi liên tục vì phương pháp và mức giá (xuất xưởng, bán buôn, bán lẻ) không được nêu thống nhất. Không nội suy năm thiếu nên chưa tính được tăng trưởng so cùng kỳ. Dự báo màu nhạt; "hơn 10 tỷ USD" vẽ ở mức 10.'});
  mount(card, {categories: years.map(y => y), series, unit: 'tỷ USD', digits: 2, native: 'bar', zeroBase: true, stackable: false});
  return card;
}
addSection('1.1', 'Quy mô và cấu trúc thị trường', [row(channelBars()), row(sizeChart())]);

/* ---------- 1.2 Nền cầu dài hạn ---------- */
const W = M.worldbank || {}, wbm = c => mapOf({records: (W[c]?.records || []).map(([y, v]) => [String(y), v])});
function popChart() {
  const n = wbm('SP.POP.65UP.TO'), z = wbm('SP.POP.65UP.TO.ZS'); if (!Object.keys(n).length || !Object.keys(z).length) return null;
  const ys = Object.keys(z).filter(y => y >= '2000').sort();
  const card = mkCard('duoc-m-121', 'Dân số từ 65 tuổi trở lên', {cadence: 'annual', kind: 'public', src: SRC.wb + ' (SP.POP.65UP.TO, SP.POP.65UP.TO.ZS, SP.POP.TOTL), ' + esc(W['SP.POP.65UP.TO.ZS'].last) + ' là năm cuối',
    info: 'Dân số từ 65 tuổi trở lên theo Liên Hợp Quốc/World Bank; không trộn với nhóm từ 60 tuổi. Số liệu năm gần nhất là ước tính của nguồn gốc.'});
  const draw = k => mount(card, {key: 'duoc-m-121-' + k, categories: ys, series: [k === 'n' ? {name: 'Dân số từ 65 tuổi', color: C.plum, values: ys.map(y => r1(n[y] / 1e6))} : {name: '% tổng dân số', color: C.navy, values: ys.map(y => r1(z[y]))}], unit: k === 'n' ? 'triệu người' : '%', digits: k === 'n' ? 2 : 1, native: 'bar', zeroBase: true});
  seg(card, 'Chỉ tiêu', [['n', 'Triệu người'], ['z', '% dân số']], 'n', draw); draw('n');
  return card;
}
function healthChart() {
  const pc = wbm('SH.XPD.CHEX.PC.CD'), gd = wbm('SH.XPD.CHEX.GD.ZS'), oop = wbm('SH.XPD.OOPC.CH.ZS'), pop = wbm('SP.POP.TOTL'), pp = wbm('SH.XPD.CHEX.PP.CD');
  const modes = [];
  const yrs = o => Object.keys(o).sort();
  if (Object.keys(pc).length) modes.push(['pc', 'USD/người', yrs(pc), y => r1(pc[y]), 'USD/người', 0, 'Chi tiêu y tế hiện hành bình quân đầu người, giá hiện hành']);
  if (Object.keys(pc).length && Object.keys(pop).length) modes.push(['tot', 'Tổng chi tiêu y tế', yrs(pc).filter(y => pop[y]), y => r1(pc[y] * pop[y] / 1e9), 'tỷ USD', 1, 'Tính toán = bình quân đầu người × dân số; giá hiện hành']);
  if (Object.keys(pp).length) modes.push(['pp', 'USD PPP/người', yrs(pp), y => r1(pp[y]), 'USD PPP/người', 0, 'Chi tiêu y tế hiện hành bình quân đầu người, USD PPP giá hiện hành']);
  if (Object.keys(gd).length) modes.push(['gd', '% GDP', yrs(gd), y => r1(gd[y]), '%', 1, 'Chi tiêu y tế hiện hành, % GDP']);
  if (Object.keys(oop).length) modes.push(['oop', 'Tự chi trả (OOP)', yrs(oop), y => r1(oop[y]), '% chi tiêu y tế', 1, 'Chi tiêu tự chi trả của người dân, % chi tiêu y tế hiện hành']);
  if (!modes.length) return null;
  const card = mkCard('duoc-m-122', 'Chi tiêu y tế', {cadence: 'annual', kind: 'public', src: SRC.ghed + ' (SH.XPD.CHEX.PC.CD, SH.XPD.CHEX.GD.ZS, SH.XPD.OOPC.CH.ZS)',
    info: 'Chi tiêu y tế hiện hành gồm cả khu vực công, tư và tự chi trả; không phải chi tiêu cho thuốc, và tự chi trả y tế không đồng nghĩa tự chi trả tiền thuốc. Giá hiện hành, không phải giá cố định.'});
  const draw = k => { const m = modes.find(x => x[0] === k); mount(card, {key: 'duoc-m-122-' + k, categories: m[2], series: [{name: m[1], color: C.teal, values: m[2].map(m[3])}], unit: m[4], digits: m[5], native: 'bar', zeroBase: true}); card.host.dataset.desc = m[6]; };
  seg(card, 'Chỉ tiêu', modes.map(m => [m[0], m[1]]), modes[0][0], draw); draw(modes[0][0]);
  return card;
}
addSection('1.2', 'Nền cầu dài hạn', [row(popChart(), healthChart())]);

/* ---------- 1.3 Sản xuất trong nước ---------- */
function iipChart() {
  const ks = Object.keys(iip).sort(); if (!ks.length) return null;
  const ms = allMonths(ks[0], ks.at(-1));
  const card = mkCard('duoc-m-131', 'IIP sản xuất thuốc, hóa dược và dược liệu', {src: SRC.nso + ' (biểu chỉ số sản xuất công nghiệp hằng tháng)',
    info: 'NSO công bố IIP theo chỉ số "cùng kỳ năm trước = 100", nên chuỗi này là tăng trưởng % so cùng kỳ (chỉ số trừ 100), không phải chỉ số mức theo năm gốc; không dùng để so các tháng với nhau hay vẽ mùa vụ. Lũy kế là cột lũy kế chính thức của NSO, không phải trung bình các tháng.'});
  const draw = k => { const s = k === 'm' ? iip : iipY; const mm = ms.filter(m => fin(s[m]) || m >= ms[0]);
    mount(card, {key: 'duoc-m-131-' + k, categories: mm.map(mlab), series: [{name: k === 'm' ? 'Tăng trưởng so cùng tháng' : 'Lũy kế từ đầu năm so cùng kỳ', color: k === 'm' ? C.navy : C.teal, values: mm.map(m => fin(s[m]) ? r1(s[m]) : null)}], unit: '%', digits: 1, native: 'bar', zeroBase: true}); };
  seg(card, 'Chế độ', [['m', 'Tăng trưởng so cùng tháng'], ['y', 'Lũy kế từ đầu năm']], 'm', draw); draw('m');
  return card;
}
addSection('1.3', 'Sản xuất trong nước', [row(iipChart())]);

/* ---------- 1.4 Nhập khẩu dược phẩm và nguyên liệu ---------- */
function importCard(id, title, s, color, desc) {
  if (!Object.keys(s).length) return null;
  const card = mkCard(id, title, {src: SRC.customs + ' (nhóm hàng ' + desc + ')', info: 'Trị giá nhập khẩu theo nhóm hàng của Hải quan, đơn vị triệu USD. Quý, năm và lũy kế chỉ tính khi đủ mọi tháng của kỳ (tháng 1/2025 chưa có số nên các kỳ chứa tháng đó để trống). Lũy kế = tháng 1 đến tháng gần nhất đã công bố, so cùng kỳ năm trước. Hai chart cùng phạm vi thời gian, trục riêng.'});
  const st = {p: 'm', v: 'val'};
  const draw = () => { const a = aggregate(s, st.p);
    const vals = a.vals.map(r1), yo = a.vals.map((v, i) => yoyOf(v, a.prev[i])).map(r1);
    mount(card, {key: id + '-' + st.p + '-' + st.v, categories: a.cats, series: [st.v === 'val' ? {name: 'Kim ngạch nhập khẩu', color, values: vals} : {name: 'So cùng kỳ', color: C.plum, values: yo}], unit: st.v === 'val' ? 'triệu USD' : '%', digits: st.v === 'val' ? 0 : 1, native: 'bar', zeroBase: true}); };
  seg(card, 'Chu kỳ', [['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm'], ['ytd', 'Lũy kế YTD']], 'm', k => { st.p = k; draw(); });
  seg(card, 'Chỉ tiêu', [['val', 'Giá trị'], ['yoy', 'So cùng kỳ (%)']], 'val', k => { st.v = k; draw(); });
  draw(); return card;
}
const CT_ = M.comtrade || {}, CY = CT_.years || {};
const GROUPS = [['finished', 'Dược phẩm thành phẩm (HS 3004)'], ['active', 'Hoạt chất dược (HS 2936, 2937, 2939, 2941)']];
const ctYears = g => Object.keys(CY).filter(y => CY[y][g + '_M']).sort();
const PAL = ['#2938A8', '#59C5C8', '#c29100', '#861C52', '#27af95', '#d1583f', '#7b61c9', '#4f8fd6', '#8aa63a', '#e08a1e'];
const colorOf = (() => { const m = {}, tot = {};
  GROUPS.forEach(([g]) => ctYears(g).forEach(y => CY[y][g + '_M'].partners.forEach(([n, v]) => { tot[n] = (tot[n] || 0) + v; })));
  Object.entries(tot).sort((a, b) => b[1] - a[1]).forEach(([n], i) => { m[n] = i < PAL.length ? PAL[i] : '#aab1c4'; }); return n => n === 'Khác' ? '#c9cedb' : (m[n] || '#aab1c4'); })();
function topCountries(g, y, k = 10) {
  const d = CY[y]?.[g + '_M']; if (!d) return null;
  const top = d.partners.slice(0, k), rest = d.total - top.reduce((a, p) => a + p[1], 0);
  return {total: d.total, rows: [...top, ...(rest > 0.0005 * d.total ? [['Khác', rest]] : [])]};
}
function countryCard() {
  const gs = GROUPS.filter(([g]) => ctYears(g).length); if (!gs.length) return null;
  const card = mkCard('duoc-m-143', 'Cơ cấu nhập khẩu theo quốc gia', {cadence: 'annual', kind: 'public', src: SRC.ct + ' (Việt Nam báo cáo, HS 4 số, theo năm)',
    info: 'Theo mã HS do Việt Nam báo cáo cho UN Comtrade, khác phạm vi nhóm "dược phẩm" và "nguyên phụ liệu dược phẩm" của Hải quan nên không đối chiếu trực tiếp với hai chart bên trên. Hoạt chất = HS 2936, 2937, 2939, 2941; tá dược và phần lớn hoạt chất khác không tách được khỏi hóa chất dùng ngoài dược. Top 10 quốc gia theo kim ngạch của năm chọn, còn lại gộp "Khác". Tỷ trọng tính trên tổng nhập khẩu theo mã; so cùng kỳ là so với năm liền trước.'});
  const st = {g: gs[0][0], y: ctYears(gs[0][0]).at(-1)};
  const body = document.createElement('div'); card.host.append(body);
  const draw = () => { const t = topCountries(st.g, st.y), pv = topCountries(st.g, String(+st.y - 1), 30), max = Math.max(...t.rows.map(r => r[1]));
    const pvm = {}; if (pv) (CY[String(+st.y - 1)][st.g + '_M'].partners || []).forEach(([n, v]) => { pvm[n] = v; });
    body.innerHTML = `<div class="pm-cr pm-ch"><span>Quốc gia</span><span></span><span class="r">Triệu USD</span><span class="r">Tỷ trọng</span><span class="r">So cùng kỳ</span></div>` + t.rows.map(([n, v]) => {
      const yo = n === 'Khác' ? (pv ? yoyOf(t.total - t.rows.filter(r => r[0] !== 'Khác').reduce((a, r) => a + r[1], 0), pv.total - Object.entries(pvm).filter(([k]) => t.rows.some(r => r[0] === k)).reduce((a, [, x]) => a + x, 0)) : null) : yoyOf(v, pvm[n]);
      return `<div class="pm-cr"><b>${esc(n)}</b><div class="pm-track"><i style="width:${(v / max * 100).toFixed(1)}%;background:${colorOf(n)}"></i></div><span class="r">${nf(v, 1)}</span><span class="r">${nf(v / t.total * 100, 1)}%</span><span class="r ${fin(yo) ? (yo >= 0 ? 'pm-up' : 'pm-dn') : ''}">${fin(yo) ? sg(yo, 0) + '%' : '—'}</span></div>`; }).join('') +
      `<div class="pm-cr"><b>Tổng</b><span></span><span class="r"><b>${nf(t.total, 1)}</b></span><span class="r">100%</span><span class="r"></span></div>`; };
  seg(card, 'Nhóm hàng', gs, st.g, k => { st.g = k; const ys = ctYears(k); if (!ys.includes(st.y)) st.y = ys.at(-1); fill(); draw(); });
  const sel = document.createElement('div'); sel.className = 'pm-seg'; card.ctl.append(sel);
  const fill = () => { sel.innerHTML = `<select aria-label="Năm">${ctYears(st.g).slice().reverse().map(y => `<option value="${y}"${y === st.y ? ' selected' : ''}>Năm ${y}</option>`).join('')}</select>`; sel.querySelector('select').onchange = e => { st.y = e.target.value; draw(); }; };
  fill(); draw(); return card;
}
function shiftCard() {
  const gs = GROUPS.filter(([g]) => ctYears(g).length); if (!gs.length) return null;
  const card = mkCard('duoc-m-144', 'Dịch chuyển cơ cấu nguồn nhập khẩu', {cadence: 'annual', kind: 'public', src: SRC.ct + ' (Việt Nam báo cáo, HS 4 số, theo năm)',
    info: 'Sáu quốc gia có kim ngạch cộng dồn lớn nhất trong cả giai đoạn, phần còn lại gộp "Khác". Màu từng quốc gia giống chart cơ cấu theo quốc gia. Phạm vi mã HS như chart cơ cấu theo quốc gia.'});
  const st = {g: gs[0][0], m: 'val'};
  const draw = () => { const ys = ctYears(st.g), tot = {};
    ys.forEach(y => CY[y][st.g + '_M'].partners.forEach(([n, v]) => { tot[n] = (tot[n] || 0) + v; }));
    const top = Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 6).map(e => e[0]);
    const val = n => ys.map(y => { const d = CY[y][st.g + '_M']; if (n === 'Khác') return d.total - top.reduce((a, t) => a + (d.partners.find(p => p[0] === t)?.[1] || 0), 0); return d.partners.find(p => p[0] === n)?.[1] ?? 0; });
    const names = [...top, 'Khác'], vs = names.map(val), tt = ys.map((y, i) => vs.reduce((a, v) => a + v[i], 0));
    mount(card, {key: 'duoc-m-144-' + st.g + '-' + st.m, categories: ys, series: names.map((n, i) => ({name: n, color: colorOf(n), values: vs[i].map((v, j) => r1(st.m === 'val' ? v : tt[j] ? v / tt[j] * 100 : null))})), unit: st.m === 'val' ? 'triệu USD' : '%', digits: st.m === 'val' ? 0 : 1, native: 'stack', stackable: true, zeroBase: true}); };
  seg(card, 'Nhóm hàng', gs, st.g, k => { st.g = k; draw(); });
  seg(card, 'Chế độ', [['val', 'Kim ngạch'], ['pct', 'Cơ cấu 100%']], 'val', k => { st.m = k; draw(); });
  draw(); return card;
}
function tradeCard() {
  const ys = Object.keys(CY).filter(y => CY[y].finished_M && CY[y].finished_X).sort(); if (ys.length < 2) return null;
  const card = mkCard('duoc-m-145', 'Xuất nhập khẩu thuốc thành phẩm (HS 3004)', {cadence: 'annual', kind: 'public', src: SRC.ct + ' (Việt Nam báo cáo, HS 3004, theo năm)',
    info: 'Cùng mã HS 3004 cho nhập khẩu (giá CIF) và xuất khẩu (giá FOB); cán cân = xuất khẩu trừ nhập khẩu. Không dùng xuất khẩu hóa chất hay nhóm hàng khác thay thế, và không đối chiếu trực tiếp với nhóm "dược phẩm" của Hải quan.'});
  const nk = ys.map(y => r1(CY[y].finished_M.total)), xk = ys.map(y => r1(CY[y].finished_X.total));
  mount(card, {categories: ys, series: [{name: 'Nhập khẩu', color: C.navy, values: nk}, {name: 'Xuất khẩu', color: C.teal, values: xk}, {name: 'Cán cân (xuất − nhập)', color: C.gold, kind: 'line', values: ys.map((_, i) => r1(xk[i] - nk[i]))}], unit: 'triệu USD', digits: 0, native: 'bar', zeroBase: true});
  return card;
}
addSection('1.4', 'Nhập khẩu dược phẩm và nguyên liệu', [
  row(importCard('duoc-m-141', 'Nhập khẩu dược phẩm thành phẩm', imp, C.navy, '"dược phẩm"'), importCard('duoc-m-142', 'Nhập khẩu nguyên phụ liệu dược phẩm', api, C.gold, '"nguyên phụ liệu dược phẩm"')),
  row(countryCard(), shiftCard()), row(tradeCard())]);

/* ---------- 1.5 Động lượng ngành ---------- */
function heat() {
  const ends = [lastKey(imp), lastKey(api), lastKey(iip), lastKey(cpiY)].filter(Boolean).sort(); if (!ends.length) return null;
  const end = ends.at(-1), mm = allMonths(String(+end.slice(0, 4) - 2) + end.slice(4), end).slice(-24);
  const rows = [
    ['IIP sản xuất thuốc, hóa dược, dược liệu', m => iip[m], null, '%', 'NSO'],
    ['Nhập khẩu dược phẩm thành phẩm', m => imp[m], imp, 'triệu USD', 'Hải quan'],
    ['Nhập khẩu nguyên phụ liệu dược', m => api[m], api, 'triệu USD', 'Hải quan'],
    ['CPI thuốc và dịch vụ y tế (gồm giá dịch vụ khám chữa bệnh)', m => cpiY[m], null, '%', 'NSO'],
  ].filter(r => mm.some(m => fin(r[1](m))));
  if (rows.length < 2) return null;
  const card = mkCard('duoc-m-151', 'Động lượng ngành: tăng trưởng so cùng kỳ theo tháng', {src: SRC.nso + ' · ' + SRC.customs,
    info: 'Mỗi ô là tăng trưởng % so cùng tháng năm trước. IIP và CPI là tỷ lệ so cùng kỳ NSO công bố sẵn; nhập khẩu tính từ trị giá tháng này so cùng tháng năm trước. Xanh dương: tăng; đỏ: giảm; xám: chưa có số. Chưa có chuỗi tháng cho xuất khẩu dược phẩm và lượt khám chữa bệnh BHYT nên không có hàng này.'});
  const cell = (r, m) => {
    const v = r[1](m); if (!fin(v)) return '<td class="na" title="Chưa có số">·</td>';
    let y, tip;
    if (r[2]) { const p = r[2][prevYear(m)]; y = yoyOf(v, p); if (!fin(y)) return '<td class="na" title="Thiếu số cùng kỳ năm trước">·</td>'; tip = `${r[0]} · ${mlab(m)}\nKỳ này: ${nf(v, 1)} ${r[3]}\nCùng kỳ: ${nf(p, 1)} ${r[3]}\nSo cùng kỳ: ${sg(y, 1)}%\nNguồn: ${r[4]}`; }
    else { y = v; tip = `${r[0]} · ${mlab(m)}\nSo cùng kỳ: ${sg(y, 1)}% (NSO công bố chỉ số cùng kỳ = 100)\nNguồn: ${r[4]}`; }
    const a = Math.min(1, Math.abs(y) / 40), bg = y >= 0 ? `rgba(41,56,168,${(.10 + a * .75).toFixed(2)})` : `rgba(209,88,63,${(.10 + a * .75).toFixed(2)})`;
    return `<td style="--c:${bg};--t:${a > .5 ? '#fff' : '#1F2A5C'}" title="${esc(tip)}">${nf(Math.abs(y), 0)}</td>`; };
  card.host.innerHTML = `<div class="pm-heat" data-no-fold><table><thead><tr><th></th>${mm.map((m, i) => `<th>${i % 3 === 0 || i === mm.length - 1 ? mlab(m) : ''}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${esc(r[0])}</th>${mm.map(m => cell(r, m)).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="pm-leg"><span><i style="background:rgba(41,56,168,.6)"></i>Tăng</span><span><i style="background:rgba(209,88,63,.6)"></i>Giảm</span><span><i style="background:#E9ECF3"></i>Chưa có số</span><span>Số trong ô: % so cùng tháng năm trước</span></div>`;
  return card;
}
addSection('1.5', 'Động lượng ngành', [row(heat())]);

host.append(...sections);
host.dataset.ready = '1';
})();
