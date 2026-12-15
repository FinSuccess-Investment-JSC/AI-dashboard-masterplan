/* VLXD › Bức tranh ngành › 04 Nhựa đường (08/12/2026, dựng lại giao diện theo khung §42).
   Số lấy từ window.XD_ASPHALT_DASH (data/xd-asphalt-dash.json, dựng bởi scripts/build_xd_asphalt_dash.py từ vlxd-trade, asphalt-fin,
   vlxd-domestic-prices, SHFE, Brent, CNY/USD) và vốn NSNN từ window.CONSTRUCTION_PUBLIC (macro.pub_inv).
   Không nội suy, không ffill: kỳ thiếu để trống (spanGaps=false). Khối lượng nhập khẩu của Việt Nam trên Comtrade là số UN ước tính → chỉ vẽ trị giá;
   lượng và đơn giá lấy từ số xuất khẩu của từng nước bán (mirror), mỗi nước một chuỗi riêng, không cộng thành tổng.
   xd-frame.js (asphaltPane) chỉ chừa thẻ SHFE + than cũ (xd-22); module này dựng các câu hỏi và dời thẻ đó xuống làm chart phụ của 4.1. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'construction') return;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const ext = (t, u) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
const mL = p => String(p || '').replace(/^(\d{4})-(\d{2})$/, (_, y, m) => 'T' + (+m) + '/' + y);
const qL = p => String(p || '').replace(/^(\d{4})-?Q([1-4])$/, 'Q$2/$1');
const dmy = s => s ? String(s).slice(0, 10).split('-').reverse().join('/') : '—';
const chg = (a, b) => fin(a) && fin(b) && b ? (a / b - 1) * 100 : null;

const SEG = {asphalt: ['Nhựa đường', '#1D2678'], lubricants: ['Dầu mỡ nhờn', '#2938A8'], chemicals: ['Hóa chất', '#59C5C8'], other: ['Hàng hóa, dịch vụ khác', '#861C52']};
const NEG = '#C2410C', GREY = '#3d4653', CN = '#8997D6';
// Màu cố định theo nước, dùng chung các chart.
const CTY = {702: ['Singapore', '#1D2678'], 764: ['Thái Lan', '#59C5C8'], 458: ['Malaysia', '#861C52'], 410: ['Hàn Quốc', '#c98a00'], 156: ['Trung Quốc', CN]};
const NSO_CTY = {'Xinh-ga-po': ['Singapore', '#1D2678'], 'Thái Lan': ['Thái Lan', '#59C5C8'], 'Ma-lai-xi-a': ['Malaysia', '#861C52'], 'Hàn Quốc': ['Hàn Quốc', '#c98a00'], 'Trung Quốc': ['Trung Quốc', CN],
  'Đài Loan': ['Đài Loan', '#6171C5'], 'Các tiểu VQ ả-rập Thống Nhất': ['UAE', '#2a9fa3'], 'Vùng chưa phân rõ ở nơi nào': ['Chưa phân rõ nước', '#B3BDE8']};

let CH = 0;
function build() {
  const D = window.XD_ASPHALT_DASH, pane = document.getElementById('mt2-xd-asphalt');
  if (!D || !pane || pane.querySelector('#xd-asph-r')) return;
  const I = D.inputs, T = D.trade, DOM = D.domestic, F = D.fin, P = F.periods;

  /* ---------- khung thẻ (cùng lớp với xd-frame.js, xd-material-prices.js) ---------- */
  const panel = (id, q, nodes) => {
    const s = el('section', 'pp-panel pp-q'); s.id = 'xd-' + id;
    s.innerHTML = `<header class="pp-ph"><span class="pp-num"></span><div><h3>${esc(q)}</h3></div></header>`;
    let k = 0, more = null;
    nodes.filter(Boolean).forEach(n => {
      if (!n.classList?.contains('card')) { s.append(n); return; }
      if (k === 0) { const w = el('div', 'pp-main'); w.append(n); s.append(w); }
      else if (k === 1) { const w = el('div', 'pp-sup1'); w.append(n); s.append(w); }
      else { if (!more) { more = el('div', 'pp-sup1 pp-more'); s.append(more); } more.append(n); }
      k++;
    });
    if (more && more.children.length > 1) more.className = 'grid two g2 pp-sup pp-more';
    return s;
  };
  const stage = (id, kind, label) => { const h = el('div', 'pp-stage'); h.id = 'xd-st-' + id; h.innerHTML = `<span>${esc(kind)}</span><h3>${esc(label)}</h3>`; return h; };
  const seg = (opts, cur, on) => {
    const w = el('div', 'seg-share-ctl'); w.setAttribute('role', 'group');
    opts.forEach(([v, l]) => { const b = el('button', v === cur ? 'on' : '', esc(l)); b.type = 'button'; b.dataset.v = v; b.setAttribute('aria-pressed', String(v === cur)); w.append(b); });
    w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; w.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); on(b.dataset.v); });
    return w;
  };
  const info = html => { const d = el('details', 'note-icon'); d.innerHTML = '<summary>ⓘ Lưu ý dữ liệu</summary><div>' + html + '</div>'; return d; };
  function chartCard(title, sub, src, o = {}) {
    const c = el('div', 'card xd-chart xd-mp', `<div class="chart-title">${esc(title)}</div><div class="chart-sub">${esc(sub || '')}</div>`);
    if (o.controls?.length) { const bar = el('div', 'xd-mp-ctl'); o.controls.forEach(x => bar.append(x)); c.append(bar); }
    const h = el('div', 'pp-host'); h.id = 'xd-as-' + (++CH); c.append(h);
    c.append(el('div', 'pw-src', 'Nguồn: ' + src));
    if (o.note) c.append(info(o.note));
    c._host = h; return c;
  }
  // ChartTypes: chú giải bật/tắt, Số kỳ, Bảng, kiểu chart; hook ct:render: kỳ thiếu để trống, dòng tooltip thêm.
  function draw(c, model, tip) {
    const old = c._host, h = el('div', 'pp-host'); h.id = old.id; old.replaceWith(h); c._host = h;
    if (!window.ChartTypes || !model.categories.length) { h.textContent = 'Không có chuỗi số.'; return; }
    ChartTypes.mount(h, model, () => { h.innerHTML = ChartTypes.render(model, model.native); });
    h.addEventListener('ct:render', () => {
      const ch = window.Chart?.getChart(h.querySelector('canvas')); if (!ch) return;
      ch.data.datasets.forEach(d => { d.spanGaps = false;
        // 15/12/2026: kỳ đứng riêng (hai bên trống) vẫn hiện chấm, nếu không đường không vẽ được điểm đó
        if (d.type === 'line' && Array.isArray(d.data) && d.data.some((v, i, a) => fin(v) && !fin(a[i - 1]) && !fin(a[i + 1]))) { const r0 = typeof d.pointRadius === 'number' ? d.pointRadius : 0; d.pointRadius = d.data.map((v, i, a) => fin(v) && !fin(a[i - 1]) && !fin(a[i + 1]) ? 3 : r0); }
        if (model.signColor && d.type === 'bar') d.backgroundColor = d.data.map(v => fin(v) && v < 0 ? NEG : model.series[0].color); });
      if (tip) ch.options.plugins.tooltip.callbacks.afterLabel = x => { const i = model.categories.indexOf(String(ch.data.labels[x.dataIndex])); return i >= 0 ? tip(x.dataset.label, i) || '' : ''; };
      ch.update('none');
    });
    h.dispatchEvent(new CustomEvent('ct:render'));
  }
  const setHead = (c, title, sub) => { c.querySelector('.chart-title').textContent = title; c.querySelector('.chart-sub').textContent = sub; };
  const yoyAt = (v, i, lag) => i >= lag ? chg(v[i], v[i - lag]) : null;

  /* ---------- nguồn ---------- */
  const SRC_SHFE = ext('SHFE', I.src.shfe.url), SRC_BRENT = ext('IMF qua FRED', I.src.brent.url), SRC_CNY = ext('Fed H.10 qua FRED', I.src.cny.url);
  const SRC_EIA = I.src.brent_eia ? ext('EIA qua FRED', I.src.brent_eia.url) : '', SRC_DUB = I.src.dubai ? ext('IMF qua FRED', I.src.dubai.url) : '';
  const BEIA = I.brent_eia || [], DUB = I.dubai || [];
  const SRC_CT = ext('UN Comtrade, Việt Nam báo cáo', T.src.comtrade_vn?.url), SRC_MIR = ext('UN Comtrade, số xuất khẩu của nước bán sang Việt Nam', T.src.comtrade_mirror?.url);
  const SRC_NSO = ext('Cục Thống kê, cổng số liệu xuất nhập khẩu', T.src.nso_annual?.url);
  const SRC_DOM = ext('công bố giá VLXD của Sở Xây dựng Ninh Bình, Hưng Yên, Hải Phòng', DOM.src.url) + (DOM.cv_depots ? `; ${ext('công văn giá PLC chép trong công bố các Sở XD', DOM.cv_depots.src.url)}` : '');
  const SRC_CV = DOM.cv_depots ? ext('công văn giá PLC (CV-PLC.NĐ-TTPC) chép trong công bố của Sở XD Thanh Hóa, Gia Lai, Bình Định, Quảng Ngãi', DOM.cv_depots.src.url) : '';
  const SRC_WITS = T.mirror_annual ? ext('WITS / UN Comtrade, số xuất khẩu năm của nước bán', T.mirror_annual.urls?.[T.mirror_annual.years.at(-1)]) : '';
  const SRC_DEP = ext('công bố giá VLXD của Sở Xây dựng Ninh Bình, Quảng Trị, Khánh Hòa', DOM.src.url);
  const SRC_SEG = ext('PLC, thuyết minh BCTC hợp nhất quý', F.src.segments.url);
  const SRC_CONS = `BCTC hợp nhất quý PLC (${ext('WiData', 'https://widata.vn/')})`;
  const SRC_VOL = 'Báo cáo thường niên PLC (sản lượng thực hiện); 2019, 2022: FPTS (làm tròn nghìn tấn)';
  const SEG_NOTE = 'Nhóm hàng trong thuyết minh doanh thu, giá vốn của BCTC quý, không phải báo cáo bộ phận. Đến 2025, dự phòng giảm giá hàng tồn kho nằm trong giá vốn từng nhóm; từ 2026 PLC tách thành dòng riêng không phân bổ, nên biên 2026 không hoàn toàn cùng cơ sở với các năm trước.';

  /* ---------- 4.1 Đầu vào ---------- */
  const M = I.months, star = i => mL(M[i]) + (I.bu_final[i] ? '' : '*');
  const MC = M.map((_, i) => star(i));
  const base = M.findIndex((_, i) => fin(I.bu[i]) && fin(I.fu[i]) && fin(I.brent[i]));
  const idx = v => v.map(x => fin(x) && fin(v[base]) && v[base] ? x / v[base] * 100 : null);
  const cIdx = chartCard('Nhựa đường SHFE, dầu nhiên liệu SHFE, Brent và Dubai (chỉ số)', `${mL(M[base])} = 100 · theo tháng`, `${SRC_SHFE}; Brent: ${SRC_BRENT}${SRC_EIA ? `, ${SRC_EIA}` : ''}${SRC_DUB ? `; Dubai: ${SRC_DUB}` : ''}`,
    {note: 'SHFE: giá phiên cuối tháng của hợp đồng chính tại thời điểm chốt, không nối giá khi chuyển hợp đồng; * là tháng chưa kết thúc (giá phiên gần nhất). Brent, Dubai là bình quân tháng nên đi chậm hơn giá cuối tháng. Brent có hai chuỗi riêng: IMF (giữ như trước) và giá giao ngay EIA (công bố sớm hơn IMF); không nối, không ghi đè nhau. Tháng chưa kết thúc không có bình quân tháng. Chưa có chuỗi dầu nhiên liệu Singapore (HSFO) hay nhựa đường Singapore, Hàn Quốc theo tháng (giá Platts/Argus mất phí).'});
  draw(cIdx, {key: 'xd-as-idx', categories: MC, series: [
    {name: 'Nhựa đường SHFE (BU)', values: idx(I.bu), color: '#1D2678', kind: 'line'},
    {name: 'Dầu nhiên liệu SHFE (FU)', values: idx(I.fu), color: '#59C5C8', kind: 'line'},
    {name: 'Brent (IMF)', values: idx(I.brent), color: '#861C52', kind: 'line'},
    ...(BEIA.some(fin) ? [{name: 'Brent (EIA)', values: idx(BEIA), color: '#E0A3C0', kind: 'line'}] : []),
    ...(DUB.some(fin) ? [{name: 'Dubai (IMF)', values: idx(DUB), color: '#c98a00', kind: 'line'}] : [])], unit: 'chỉ số', digits: 1, native: 'line', zeroBase: false},
  (n, i) => /BU/.test(n) ? `${nf(I.bu[i])} CNY/tấn · ${I.bu_contract[i] || ''} · ${dmy(I.bu_date[i])}` : /FU/.test(n) ? `${nf(I.fu[i])} CNY/tấn`
    : /EIA/.test(n) ? (fin(BEIA[i]) ? `${nf(BEIA[i], 2)} USD/thùng · giao ngay FOB` : '') : /Dubai/.test(n) ? (fin(DUB[i]) ? `${nf(DUB[i], 2)} USD/thùng` : '') : fin(I.brent[i]) ? `${nf(I.brent[i], 1)} USD/thùng` : '');
  // SHFE quy USD so với đơn giá FOB các nước bán sang Việt Nam (cùng tháng).
  const MM = T.mirror.months, mIdx = Object.fromEntries(MM.map((m, i) => [m, i]));
  const mirAt = (code, key) => M.map(m => mIdx[m] != null ? T.mirror.reporters[code]?.[key]?.[mIdx[m]] ?? null : null);
  const cUsd = chartCard('Nhựa đường SHFE quy USD và giá FOB bán sang Việt Nam (USD/tấn)', 'theo tháng · FOB = trị giá / khối lượng nước bán báo cáo', `${SRC_SHFE}; ${SRC_CNY}; ${SRC_MIR}`,
    {note: 'SHFE quy USD bằng tỷ giá CNY/USD phiên gần cuối tháng nhất; giá SHFE là giá giao kho tại Trung Quốc, khác điều kiện FOB tại cảng nước bán. Đơn giá FOB không vẽ ở tháng nước bán giao dưới 1.000 tấn.'});
  draw(cUsd, {key: 'xd-as-usd', categories: MC, series: [
    {name: 'SHFE BU quy USD', values: I.bu_usd, color: GREY, kind: 'line'},
    {name: 'FOB Singapore → Việt Nam', values: mirAt('702', 'unit_price'), color: CTY[702][1], kind: 'line'},
    {name: 'FOB Thái Lan → Việt Nam', values: mirAt('764', 'unit_price'), color: CTY[764][1], kind: 'line'}], unit: 'USD/tấn', digits: 0, native: 'line', zeroBase: false},
  (n, i) => /SHFE/.test(n) ? `${nf(I.bu[i])} CNY/tấn ÷ ${nf(I.cny_usd[i], 4)} CNY/USD (${dmy(I.cny_date[i])})` : /Singapore/.test(n) ? `${nf(mirAt('702', 'tonnes')[i])} tấn` : `${nf(mirAt('764', 'tonnes')[i])} tấn`);
  const x22 = pane.querySelector('[data-block-id="xd-22"]'); if (x22) x22.hidden = false;

  /* ---------- 4.2 Nhập khẩu: trị giá ---------- */
  const VN = T.vn_monthly, NS = T.nso_annual;
  const cVn = chartCard('', '', SRC_CT, {controls: [seg([['v', 'Trị giá'], ['y', '% so cùng kỳ']], 'v', v => vnMon(v))],
    note: `Chỉ vẽ trị giá: khối lượng nhập khẩu của Việt Nam trên Comtrade là số UN ước tính, nên không vẽ lượng và đơn giá tổng. Comtrade chưa có số Việt Nam từ T1/2024; chưa có nguồn công khai theo tháng cho mã HS 271320 từ 2024.`});
  function vnMon(mode) {
    const y = mode === 'y';
    setHead(cVn, y ? 'Nhập khẩu nhựa đường theo tháng, so cùng kỳ (%)' : 'Nhập khẩu nhựa đường theo tháng (triệu USD)', `HS 271320 · giá CIF · ${mL(VN.months[y ? VN.yoy.findIndex(fin) : 0])}–${mL(VN.months.at(-1))}`);
    const i0 = y ? VN.yoy.findIndex(fin) : 0;
    draw(cVn, {key: 'xd-as-vnm-' + mode, categories: VN.months.slice(i0).map(mL), series: [{name: y ? 'So cùng kỳ' : 'Trị giá nhập khẩu', values: (y ? VN.yoy : VN.value_musd).slice(i0), color: '#1D2678'}], unit: y ? '%' : 'triệu USD', digits: 1, native: 'bar', zeroBase: true, signColor: y},
      (n, i) => y ? `${nf(VN.value_musd[i + i0], 1)} triệu USD` : `so cùng kỳ ${sg(VN.yoy[i], 1)}%`);
  }
  vnMon('v');
  const cNso = chartCard('Nhập khẩu nhựa đường theo năm (triệu USD)', `HS 271320 · ${NS.years[0]}–${NS.years.at(-1)}`, SRC_NSO,
    {note: 'Số năm của Cục Thống kê chỉ có trị giá. So với tổng 12 tháng Comtrade, NSO lệch −0,4% đến +3,7% tùy năm.'});
  draw(cNso, {key: 'xd-as-nso', categories: NS.years, series: [{name: 'Trị giá nhập khẩu', values: NS.value_musd, color: '#1D2678'}], unit: 'triệu USD', digits: 1, native: 'bar', zeroBase: true}, (n, i) => `so năm trước ${sg(NS.yoy[i], 1)}%`);

  /* ---------- 4.3 Nhập từ nước nào ---------- */
  const lastY = NS.years.length - 1;
  const named = NS.countries.filter(c => NSO_CTY[c.name]).sort((a, b) => (b.value_musd[lastY] ?? 0) - (a.value_musd[lastY] ?? 0));
  const restC = NS.countries.filter(c => !NSO_CTY[c.name]);
  const khac = NS.years.map((_, i) => fin(NS.other_musd[i]) ? NS.other_musd[i] + restC.reduce((a, c) => a + (fin(c.value_musd[i]) ? c.value_musd[i] : 0), 0) : null);
  const cMix = chartCard('', '', SRC_NSO, {controls: [seg([['v', 'Triệu USD'], ['p', '% cơ cấu']], 'v', v => mix(v))],
    note: `"Khác" gồm các nước còn lại (${restC.map(c => c.name).join(', ') || 'không có'}) và phần NSO không ghi tên nước. "Chưa phân rõ nước" là dòng NSO ghi "Vùng chưa phân rõ ở nơi nào". Trị giá, không có khối lượng.`});
  function mix(mode) {
    const p = mode === 'p', tot = NS.value_musd;
    const conv = v => v.map((x, i) => fin(x) ? (p ? (tot[i] ? x / tot[i] * 100 : null) : x) : null);
    setHead(cMix, p ? 'Cơ cấu nhập khẩu nhựa đường theo nước (%)' : 'Nhập khẩu nhựa đường theo nước (triệu USD)', `theo trị giá · ${NS.years[0]}–${NS.years.at(-1)}`);
    draw(cMix, {key: 'xd-as-mix-' + mode, categories: NS.years, series: [...named.map(c => ({name: NSO_CTY[c.name][0], values: conv(c.value_musd), color: NSO_CTY[c.name][1]})), {name: 'Khác', values: conv(khac), color: '#D9DEF4'}],
      unit: p ? '%' : 'triệu USD', digits: 1, native: 'stack', stackable: true, zeroBase: true});
  }
  mix('v');

  /* ---------- 4.4 Mirror: giá và lượng theo nước bán ---------- */
  const reps = ['702', '764', '458', '410', '156'].filter(c => T.mirror.reporters[c] && CTY[c]);
  const mi0 = Math.min(...reps.map(c => T.mirror.reporters[c].tonnes.findIndex(fin)).filter(i => i >= 0));
  let miLast = -1; reps.forEach(c => { const t = T.mirror.reporters[c].tonnes; for (let i = t.length - 1; i >= 0; i--) if (fin(t[i])) { miLast = Math.max(miLast, i); break; } });
  const MCat = MM.slice(mi0, miLast + 1).map(mL);
  const lowTxt = reps.map(c => [CTY[c][0], T.mirror.reporters[c].low_volume_months.length]).filter(x => x[1]).map(([n, k]) => `${n} ${k} tháng`).join(', ');
  const MIR_NOTE = `Số nước bán báo cáo với UN Comtrade (xuất sang Việt Nam, giá FOB, khối lượng thật). Mỗi nước một chuỗi riêng, không cộng thành tổng nhập khẩu (Đài Loan không báo cáo Comtrade); tháng nước đó chưa báo cáo để trống. Mới nhất: ${reps.map(c => `${CTY[c][0]} ${mL(T.mirror.reporters[c].latest_month)}`).join(', ')}.`;
  const cMp = chartCard('Giá FOB nhựa đường các nước bán sang Việt Nam (USD/tấn)', `theo số xuất khẩu của nước bán · bỏ tháng dưới ${nf(T.mirror.low_tonnes)} tấn`, SRC_MIR,
    {note: MIR_NOTE + (lowTxt ? ` Tháng giao dưới ${nf(T.mirror.low_tonnes)} tấn không vẽ đơn giá (${lowTxt}).` : '')});
  draw(cMp, {key: 'xd-as-mirp', categories: MCat, series: reps.map(c => ({name: CTY[c][0], values: T.mirror.reporters[c].unit_price.slice(mi0, miLast + 1), color: CTY[c][1], kind: 'line'})), unit: 'USD/tấn', digits: 0, native: 'line', zeroBase: false},
    (n, i) => { const c = reps.find(k => CTY[k][0] === n); return c ? `${nf(T.mirror.reporters[c].tonnes[i + mi0])} tấn` : ''; });
  const cMq = chartCard('Khối lượng các nước bán sang Việt Nam (tấn)', 'theo số xuất khẩu của nước bán · theo tháng', SRC_MIR, {note: MIR_NOTE});
  draw(cMq, {key: 'xd-as-mirq', categories: MCat, series: reps.map(c => ({name: CTY[c][0], values: T.mirror.reporters[c].tonnes.slice(mi0, miLast + 1), color: CTY[c][1], kind: 'line'})), unit: 'tấn', digits: 0, native: 'line', zeroBase: true},
    (n, i) => { const c = reps.find(k => CTY[k][0] === n); const r = c && T.mirror.reporters[c]; if (!r) return ''; const t = r.tonnes[i + mi0]; return fin(t) && t < T.mirror.low_tonnes ? 'khối lượng nhỏ: đơn giá không đại diện' : (fin(r.value_musd[i + mi0]) ? `${nf(r.value_musd[i + mi0], 2)} triệu USD` : ''); });
  const DEC = T.decomp, decRows = DEC?.rows || [];
  const cDec = decRows.length ? chartCard(`${DEC.reporter}: kim ngạch bán sang Việt Nam đổi do lượng hay do giá? (triệu USD)`, 'so với năm trước (năm đủ 12 tháng; kỳ cuối so cùng kỳ)', SRC_MIR,
    {note: 'Phân rã đối xứng: phần do lượng = (Q1 − Q0) × (P0 + P1)/2; phần do giá = (P1 − P0) × (Q0 + Q1)/2; hai phần cộng đúng bằng thay đổi kim ngạch. Chỉ một nước bán, không đại diện cho tổng nhập khẩu.'}) : null;
  if (cDec) draw(cDec, {key: 'xd-as-dec', categories: decRows.map(r => r.label), series: [{name: 'Do khối lượng', values: decRows.map(r => r.volume_musd), color: '#2938A8'}, {name: 'Do giá', values: decRows.map(r => r.price_musd), color: '#59C5C8'}], unit: 'triệu USD', digits: 1, native: 'stack', stackable: true, zeroBase: true},
    (n, i) => { const r = decRows[i]; return `thay đổi kim ngạch ${sg(r.change_musd, 1)} triệu USD\n${nf(r.q0)} → ${nf(r.q1)} tấn · ${nf(r.p0)} → ${nf(r.p1)} USD/tấn`; });

  // 15/12/2026: WITS tổng năm theo nước bán (lấp Trung Quốc 2025 mà chuỗi tháng chưa có); không cộng thành tổng nhập khẩu Việt Nam.
  const MA = T.mirror_annual, maReps = MA ? Object.keys(MA.reporters).filter(c => CTY[c]) : [];
  let cMa = null;
  if (MA && maReps.length) {
    const maTxt = maReps.flatMap(c => MA.years.map((y, j) => { const r = MA.reporters[c], a = r.value_musd[j], s = r.monthly_sum_musd[j]; return fin(a) && !fin(s) ? `${CTY[c][0]} ${y} chưa có số tháng` : ''; })).filter(Boolean).join('; ');
    cMa = chartCard('Đơn giá xuất khẩu bình quân năm của các nước bán sang Việt Nam (USD/tấn)', `tổng năm ${MA.years.join(', ')} · trị giá ÷ khối lượng nước bán báo cáo`, SRC_WITS,
      {note: `Số xuất khẩu năm của từng nước sang Việt Nam (WITS/UN Comtrade), không phải số Việt Nam báo cáo nhập khẩu; chỉ 5 nước, không cộng thành tổng. Cơ sở trị giá chưa xác nhận FOB nên gọi là đơn giá xuất khẩu. Năm nước bán giao dưới ${nf(T.mirror.low_tonnes)} tấn không vẽ đơn giá (Malaysia 2025: 97 tấn). Với các năm có cả số tháng, tổng tháng khớp số năm (lệch Thái Lan 2024 −1,1%, Malaysia 2024 +4,5% do điều chỉnh số liệu)${maTxt ? `; ${maTxt}` : ''}.`});
    draw(cMa, {key: 'xd-as-mirann', categories: maReps.map(c => CTY[c][0]), series: MA.years.map((y, j) => ({name: y, values: maReps.map(c => MA.reporters[c].unit_price[j]), color: j === MA.years.length - 1 ? '#1D2678' : '#8997D6'})), unit: 'USD/tấn', digits: 0, native: 'bar', zeroBase: true},
      (n, i) => { const r = MA.reporters[maReps[i]], j = MA.years.indexOf(n); if (!r || j < 0) return ''; return [fin(r.value_musd[j]) ? `${nf(r.value_musd[j], 1)} triệu USD` : '', fin(r.tonnes[j]) ? `${nf(r.tonnes[j])} tấn` : '', fin(r.monthly_sum_musd[j]) ? `tổng tháng ${nf(r.monthly_sum_musd[j], 1)} triệu USD (${r.monthly_n[j]} tháng có hàng)` : 'chưa có số tháng'].filter(Boolean).join('\n'); });
  }

  /* ---------- 4.5 Giá bán trong nước ---------- */
  const DS = DOM.series, DN = {plc_xa_thuong_ly: ['PLC 60/70 xá, Thượng Lý', '#1D2678'], plc_phuy_thuong_ly: ['PLC 60/70 phuy, Thượng Lý', '#6171C5'],
    plc_xa_thuong_ly_cv: ['PLC xá, Thượng Lý (công văn PLC)', '#2a9fa3'], plc_phuy_thuong_ly_cv: ['PLC phuy, Thượng Lý (công văn PLC)', '#8FD3D5'],
    adco_hy: ['ADCo 60/70 (Sở XD Hưng Yên)', '#861C52'], adco_hp: ['ADCo 60/70 (Sở XD Hải Phòng)', '#c98a00']};
  const nullTxt = Object.entries(DS).filter(([k]) => !k.endsWith('_cv')).flatMap(([k, s]) => Object.entries(s.null_reasons || {}).map(([m, r]) => `${DN[k][0]} ${mL(m)}: ${r}`)).join(' ');
  const cDom = chartCard('Giá công bố nhựa đường 60/70 (đồng/kg)', `chưa VAT · theo tháng · ${mL(DOM.months[0])}–${mL(DOM.months.at(-1))}`, SRC_DOM,
    {note: `Giá công bố của Sở Xây dựng, không phải giá giao dịch. PLC: giá bán tại nhà máy Thượng Lý (Hải Phòng) do Sở XD Ninh Bình công bố; ADCo theo công bố của Hưng Yên và Hải Phòng (Hải Phòng không nêu nơi giao). Mỗi đường một nguồn, không nối với nhau. Giá Thượng Lý 2019–2024 đọc từ ảnh trang công bố của Sở XD Ninh Bình; tháng không có công bố để trống (2019–3/2020 chỉ có giá phuy; 6–12/2023 công bố không ghi kho, vẫn nối vào chuỗi Thượng Lý vì cùng công ty và các kỳ trước, sau đều ghi Thượng Lý; từ 6/2024 Sở bỏ dòng nhựa đường). Hai đường "công văn PLC" là giá theo công văn giá của PLC (ngày áp dụng ghi trên công văn), đọc từ bản chép trong công bố của Sở XD Thanh Hóa, Gia Lai, Bình Định: lấp 9/2024–12/2025; tháng có nhiều công văn lấy công văn muộn nhất; không nối với đường Sở XD Ninh Bình (hai đường trùng giá ở các tháng cùng có số). Phần lớn đọc lớp chữ PDF, chưa kiểm ảnh trang. Thượng Lý 1–3/2024 và 6–8/2024 vẫn chưa có công văn. ${esc(nullTxt)} Chưa tính chênh lệch giá trong nước – giá nhập: giá FOB Singapore mới có tới T3/2026, chỉ trùng 3 tháng.`});
  draw(cDom, {key: 'xd-as-dom', categories: DOM.months.map(mL), series: Object.keys(DN).filter(k => DS[k]).map(k => ({name: DN[k][0], values: DS[k].values, color: DN[k][1], kind: 'line'})), unit: 'đồng/kg', digits: 0, native: 'line', zeroBase: false},
    (n, i) => { const k = Object.keys(DN).find(x => DN[x][0] === n), v = k && DS[k].values; return v && i > 0 ? `so tháng trước ${sg(chg(v[i], v[i - 1]), 1)}%` : ''; });
  const DP = DOM.depots, DPS = DP?.series || {}, DPN = {plc_xa_thuong_ly: ['Thượng Lý (Hải Phòng) · Sở XD Ninh Bình', '#1D2678'], plc_xa_cua_lo_qt: ['Cửa Lò (Nghệ An) · Sở XD Quảng Trị', '#59C5C8'], plc_xa_tho_quang_qt: ['Thọ Quang (Đà Nẵng) · Sở XD Quảng Trị', '#861C52'], plc_xa_cam_ranh_kh: ['Cam Ranh (Khánh Hòa) · Sở XD Khánh Hòa', '#c98a00']};
  const cDep = DP && Object.keys(DPS).length > 1 ? chartCard('Giá PLC 60/70 xá theo kho (đồng/kg)', `chưa VAT · tại kho · ${mL(DP.months[0])}–${mL(DP.months.at(-1))}`, SRC_DEP,
    {note: 'Giá công bố của từng Sở XD cho kho Petrolimex gần tỉnh mình. Mỗi Sở chép thông báo giá PLC với độ trễ khác nhau, nên chênh lệch giữa các kho trong một tháng có thể do ngày áp dụng khác nhau. Tháng 9 của Quảng Trị lấy kỳ giá 21/9 (thông báo tháng có 4 kỳ giá). Miền Nam chưa có chuỗi tháng: chỉ có điểm rời, không đưa lên chart.'}) : null;
  if (cDep) draw(cDep, {key: 'xd-as-dep', categories: DP.months.map(mL), series: Object.keys(DPN).filter(k => DPS[k]).map(k => ({name: DPN[k][0], values: DPS[k].values, color: DPN[k][1], kind: 'line'})), unit: 'đồng/kg', digits: 0, native: 'line', zeroBase: false},
    (n, i) => { const k = Object.keys(DPN).find(x => DPN[x][0] === n), v = k && DPS[k].values; return v && i > 0 ? `so tháng trước ${sg(chg(v[i], v[i - 1]), 1)}%` : ''; });
  // 15/12/2026: công văn giá PLC theo 7 kho (bản vá dữ liệu); trục tháng liên tục, tháng không có công văn để trống.
  const CV = DOM.cv_depots, CVN = {plc_xa_thuong_ly_cv: ['Thượng Lý (Hải Phòng)', '#1D2678'], plc_xa_cua_lo_cv: ['Cửa Lò (Nghệ An)', '#59C5C8'], plc_xa_tho_quang_cv: ['Thọ Quang (Đà Nẵng)', '#861C52'],
    plc_xa_quy_nhon_cv: ['Quy Nhơn (Gia Lai)', '#8997D6'], plc_xa_cam_ranh_cv: ['Cam Ranh (Khánh Hòa)', '#c98a00'], plc_xa_nha_be_cv: ['Nhà Bè (TP.HCM)', '#3d4653'], plc_xa_tra_noc_cv: ['Trà Nóc (Cần Thơ)', '#E0A3C0']};
  const cv0 = CV ? Math.max(0, CV.months.indexOf('2024-09')) : 0, CVM = CV ? CV.months.slice(cv0) : [];
  const cvDates = (k, m) => (CV.series[k].month_detail?.[m] || []).map(d => `${dmy(d.effective_date)}: ${nf(d.value)}`).join(' · ');
  const cCv = CV && CVM.length ? chartCard('Giá PLC 60/70 xá theo 7 kho, theo công văn PLC (đồng/kg)', `chưa VAT · tại kho · giá cuối tháng theo ngày áp dụng · ${mL(CVM[0])}–${mL(CVM.at(-1))}`, SRC_CV,
    {note: `Giá niêm yết theo công văn của PLC, đọc từ bản chép trong công bố giá VLXD của nhiều Sở XD; không phải giá thực hiện bình quân. Tháng có nhiều công văn (ví dụ 9/2026: 01/9 và 21/9) lấy công văn muộn nhất. Đủ 7 kho chỉ ở 9/2024, 6–9/2025, 9/2026 (và 4/2022, ngoài khung chart); 10/2026 chỉ có giá xá Cửa Lò, Quy Nhơn, Trà Nóc; 11/2026 chỉ Thượng Lý, Cửa Lò; chưa có công văn tháng 12/2026. Tháng không có công văn để trống, không nội suy. Phần lớn đọc lớp chữ PDF/HTML, chưa kiểm ảnh trang.`}) : null;
  if (cCv) draw(cCv, {key: 'xd-as-cv', categories: CVM.map(mL), series: Object.keys(CVN).filter(k => CV.series[k]).map(k => ({name: CVN[k][0], values: CV.series[k].values.slice(cv0), color: CVN[k][1], kind: 'line'})), unit: 'đồng/kg', digits: 0, native: 'line', zeroBase: false},
    (n, i) => { const k = Object.keys(CVN).find(x => CVN[x][0] === n); return k ? cvDates(k, CVM[i]) : ''; });
  const lnk = el('a', 'th-link', `<small>01 Toàn ngành</small><b>Giá nhựa đường theo vùng (Viện Kinh tế xây dựng, theo quý) →</b>`);
  lnk.href = '?section=industry&g=mp-region#mt2'; lnk.dataset.xdHref = lnk.href;

  /* ---------- 4.6 Cầu: vốn NSNN ---------- */
  const PI = window.CONSTRUCTION_PUBLIC?.blocks?.macro?.series?.pub_inv;
  const piRec = (PI?.records || []).filter(r => r.date >= '2019-01');
  const piM = piRec.map(r => r.date.slice(0, 7)), piV = piRec.map(r => r.value / 1000), piMap = new Map(piRec.map(r => [r.date.slice(0, 7), r.value]));
  const piY = piM.map(m => { const p = piMap.get(String(+m.slice(0, 4) - 1) + m.slice(4)); const v = piMap.get(m); return fin(p) && p ? (v / p - 1) * 100 : null; });
  const piCat = piM.map((m, i) => mL(m) + (i === piM.length - 1 ? ' (ước)' : ''));
  const cPi = piRec.length ? chartCard('', '', ext(PI.source || 'Cục Thống kê', PI.url), {controls: [seg([['v', 'Nghìn tỷ đồng'], ['y', '% so cùng kỳ']], 'v', v => pubInv(v))],
    note: 'Vốn đầu tư thực hiện từ ngân sách trong tháng (Cục Thống kê), tháng cuối là số ước tính. Đây là cầu chung của xây dựng hạ tầng, không tách riêng phần làm đường.'}) : null;
  function pubInv(mode) {
    const y = mode === 'y';
    setHead(cPi, y ? 'Vốn NSNN thực hiện theo tháng, so cùng kỳ (%)' : 'Vốn NSNN thực hiện theo tháng (nghìn tỷ đồng)', `theo tháng · ${piCat[y ? piY.findIndex(fin) : 0]}–${piCat.at(-1)}`);
    const i0 = y ? piY.findIndex(fin) : 0;
    draw(cPi, {key: 'xd-as-pi-' + mode, categories: piCat.slice(i0), series: [{name: y ? 'So cùng kỳ' : 'Vốn NSNN thực hiện', values: (y ? piY : piV).slice(i0), color: '#2938A8'}], unit: y ? '%' : 'nghìn tỷ đồng', digits: 1, native: 'bar', zeroBase: true, signColor: y},
      (n, i) => y ? `${nf(piV[i + i0], 1)} nghìn tỷ đồng` : `so cùng kỳ ${sg(piY[i], 1)}%`);
  }
  if (cPi) pubInv('v');

  /* ---------- 4.7 Doanh thu theo mảng ---------- */
  const QC = P.map(qL), S = F.segments, SK = Object.keys(SEG);
  const segTot = P.map((_, i) => SK.reduce((a, k) => fin(a) && fin(S[k].revenue[i]) ? a + S[k].revenue[i] : null, 0));
  const cRev = chartCard('', '', SRC_SEG, {controls: [seg([['v', 'Tỷ đồng'], ['p', '% cơ cấu']], 'v', v => revMix(v))], note: SEG_NOTE});
  function revMix(mode) {
    const p = mode === 'p';
    setHead(cRev, p ? 'Cơ cấu doanh thu PLC theo mảng (%)' : 'Doanh thu PLC theo mảng (tỷ đồng)', `quý riêng · ${QC[0]}–${QC.at(-1)}`);
    draw(cRev, {key: 'xd-as-rev-' + mode, categories: QC, series: SK.map(k => ({name: SEG[k][0], values: S[k].revenue.map((v, i) => p ? (fin(v) && segTot[i] ? v / segTot[i] * 100 : null) : v), color: SEG[k][1]})), unit: p ? '%' : 'tỷ đồng', digits: p ? 1 : 0, native: 'stack', stackable: true, zeroBase: true},
      (n, i) => n === SEG.asphalt[0] ? `so cùng kỳ ${sg(yoyAt(S.asphalt.revenue, i, 4), 1)}%` : '');
  }
  revMix('v');
  const aRev = S.asphalt.revenue, aYoy = aRev.map((_, i) => yoyAt(aRev, i, 4));
  const cAr = chartCard('', '', SRC_SEG, {controls: [seg([['v', 'Tỷ đồng'], ['y', '% so cùng kỳ']], 'v', v => aRevDraw(v))]});
  function aRevDraw(mode) {
    const y = mode === 'y';
    setHead(cAr, y ? 'Doanh thu nhựa đường PLC, so cùng kỳ (%)' : 'Doanh thu nhựa đường PLC theo quý (tỷ đồng)', `quý riêng · ${QC[y ? aYoy.findIndex(fin) : 0]}–${QC.at(-1)}`);
    const i0 = y ? aYoy.findIndex(fin) : 0;
    draw(cAr, {key: 'xd-as-arev-' + mode, categories: QC.slice(i0), series: [{name: y ? 'So cùng kỳ' : 'Doanh thu nhựa đường', values: (y ? aYoy : aRev).slice(i0), color: SEG.asphalt[1]}], unit: y ? '%' : 'tỷ đồng', digits: y ? 1 : 0, native: 'bar', zeroBase: true, signColor: y},
      (n, i) => y ? `${nf(aRev[i + i0])} tỷ đồng` : `so cùng kỳ ${sg(aYoy[i], 1)}%`);
  }
  aRevDraw('v');

  /* ---------- 4.8 Biên gộp, lợi nhuận gộp theo mảng ---------- */
  const C = F.consolidated, pc = v => v.map(x => fin(x) ? x * 100 : null);
  const cGm = chartCard('Biên gộp PLC theo mảng (%)', `quý riêng · ${QC[0]}–${QC.at(-1)}`, `${SRC_SEG}; ${SRC_CONS}`, {note: SEG_NOTE + ' Không vẽ biên của nhóm hàng hóa, dịch vụ khác vì doanh thu quá nhỏ (vài tỷ đồng mỗi quý).'});
  draw(cGm, {key: 'xd-as-gm', categories: QC, series: [...SK.filter(k => k !== 'other').map(k => ({name: SEG[k][0], values: pc(S[k].gross_margin), color: SEG[k][1], kind: 'line'})), {name: 'Hợp nhất', values: pc(C.gross_margin), color: '#94A3B8', kind: 'line'}], unit: '%', digits: 1, native: 'line', zeroBase: false},
    (n, i) => { const k = SK.find(x => SEG[x][0] === n); if (!k) return ''; const g = S[k].gross_margin; return `so cùng kỳ ${sg(fin(g[i]) && fin(g[i - 4]) ? (g[i] - g[i - 4]) * 100 : null, 1)} điểm %`; });
  const una = F.unallocated_cogs.map(v => fin(v) ? -v : null);
  const hasUna = una.some(v => fin(v) && v !== 0);
  const cGp = chartCard('Lợi nhuận gộp PLC theo mảng (tỷ đồng)', `quý riêng · ${QC[0]}–${QC.at(-1)}`, SRC_SEG,
    {note: `${SEG_NOTE} Cột "Hoàn nhập dự phòng" là dòng dự phòng giảm giá hàng tồn kho PLC tách riêng từ 2026 (số dương = hoàn nhập, làm tăng lợi nhuận gộp hợp nhất), không cộng vào mảng nhựa đường.`});
  draw(cGp, {key: 'xd-as-gp', categories: QC, series: [...SK.map(k => ({name: SEG[k][0], values: S[k].gross_profit, color: SEG[k][1]})), ...(hasUna ? [{name: 'Hoàn nhập dự phòng (không phân bổ)', values: una, color: NEG}] : [])], unit: 'tỷ đồng', digits: 1, native: 'stack', stackable: true, zeroBase: true},
    (n, i) => { const k = SK.find(x => SEG[x][0] === n); return k ? `biên gộp ${nf(S[k].gross_margin[i] * 100, 1)}%` : ''; });

  /* ---------- 4.9 Theo tấn (năm) ---------- */
  const A = F.annual, yi = A.years.map((y, i) => i).filter(i => i >= A.tonnes.findIndex(fin));
  const AY = yi.map(i => A.years[i]), pick = k => yi.map(i => A[k][i]);
  const volNull = Object.keys(F.volume_null_reasons || {}), volRound = Object.keys(F.volume_precision || {});
  const VOL_NOTE = `Sản lượng chỉ có theo năm (báo cáo thường niên, số thực hiện hợp nhất ngành hàng nhựa đường)${volRound.length ? `; ${volRound.join(', ')} lấy số FPTS làm tròn tới nghìn tấn (BCTN 2019 ghi 195.804 với đơn vị gốc "tấn, m3"; BCTN 2022 chỉ nêu tỷ lệ), nên số/kg và phân rã các năm này sai số khoảng ±0,3%` : ''}${volNull.length ? `; ${volNull.join(', ')} không có số tấn nên để trống` : ''}. Doanh thu, giá vốn năm = tổng 4 quý thuyết minh nhóm hàng nhựa đường; 2026 chưa đủ năm.`;
  const cKg = chartCard('Doanh thu, giá vốn, lợi nhuận gộp trên mỗi kg nhựa đường PLC (đồng/kg)', 'theo năm · số tính = tổng 4 quý / sản lượng năm', `${SRC_SEG}; ${SRC_VOL}`, {note: VOL_NOTE});
  draw(cKg, {key: 'xd-as-kg', categories: AY, series: [{name: 'Doanh thu/kg', values: pick('rev_per_kg'), color: '#1D2678'}, {name: 'Giá vốn/kg', values: pick('cogs_per_kg'), color: '#8997D6'}, {name: 'Lợi nhuận gộp/kg', values: pick('gp_per_kg'), color: '#59C5C8'}], unit: 'đồng/kg', digits: 0, native: 'bar', zeroBase: true},
    (n, i) => fin(A.tonnes[yi[i]]) ? `sản lượng ${nf(A.tonnes[yi[i]])} tấn` : 'không có số sản lượng');
  const cVol = chartCard('Sản lượng nhựa đường PLC (tấn)', 'theo năm · số thực hiện', SRC_VOL, {note: VOL_NOTE});
  draw(cVol, {key: 'xd-as-vol', categories: AY, series: [{name: 'Sản lượng', values: pick('tonnes'), color: '#1D2678'}], unit: 'tấn', digits: 0, native: 'bar', zeroBase: true},
    (n, i) => { const t = A.tonnes, j = yi[i]; return [F.volume_precision?.[A.years[j]] ? 'số FPTS, làm tròn tới nghìn tấn' : '', fin(A.revenue[j]) ? `doanh thu ${nf(A.revenue[j])} tỷ đồng` : '', fin(t[j]) && fin(t[j - 1]) ? `so năm trước ${sg(chg(t[j], t[j - 1]), 1)}%` : ''].filter(Boolean).join('\n'); });
  const DC = F.decomp;
  const cDc = DC.length ? chartCard('', '', `${SRC_SEG}; ${SRC_VOL}`, {controls: [seg([['rev', 'Doanh thu'], ['gp', 'Lợi nhuận gộp']], 'rev', v => decDraw(v))],
    note: 'Phân rã đối xứng giữa hai năm liền kề đều có sản lượng: phần do sản lượng = (Q1 − Q0) × (P0 + P1)/2, phần do giá (hoặc lãi gộp) mỗi kg = (P1 − P0) × (Q0 + Q1)/2; hai phần cộng đúng bằng thay đổi.'}) : null;
  function decDraw(mode) {
    const g = mode === 'gp';
    setHead(cDc, g ? 'Lợi nhuận gộp nhựa đường đổi do sản lượng hay lãi mỗi kg? (tỷ đồng)' : 'Doanh thu nhựa đường đổi do sản lượng hay giá bán? (tỷ đồng)', 'so năm trước · chỉ cặp năm liền kề đều có sản lượng');
    draw(cDc, {key: 'xd-as-dc-' + mode, categories: DC.map(r => r.label), series: [{name: 'Do sản lượng', values: DC.map(r => r[mode].volume), color: '#2938A8'}, {name: g ? 'Do lãi gộp mỗi kg' : 'Do giá bán mỗi kg', values: DC.map(r => r[mode].unit), color: '#59C5C8'}], unit: 'tỷ đồng', digits: 1, native: 'stack', stackable: true, zeroBase: true},
      (n, i) => `thay đổi ${sg(DC[i][mode].change, 1)} tỷ đồng`);
  }
  if (cDc) decDraw('rev');

  /* ---------- 4.10 Vốn lưu động (hợp nhất) ---------- */
  const W = F.wc, WD = F.wc_days;
  const maxCfo = Math.max(...(F.cfo_checks || []).map(x => Math.abs(x.diff)));
  const WC_NOTE = `Số hợp nhất toàn PLC (dầu mỡ nhờn, nhựa đường, hóa chất), không gán riêng cho mảng nhựa đường. Hàng tồn kho đã trừ dự phòng; phải thu, phải trả là phải thu khách hàng, phải trả người bán ngắn hạn.`;
  const cWc = chartCard('Tồn kho, phải thu, phải trả PLC (tỷ đồng)', `cuối quý · ${QC[0]}–${QC.at(-1)}`, SRC_CONS, {note: WC_NOTE});
  draw(cWc, {key: 'xd-as-wc', categories: QC, series: [{name: 'Hàng tồn kho', values: W.inventory_net, color: '#1D2678', kind: 'line'}, {name: 'Phải thu khách hàng', values: W.receivables, color: '#59C5C8', kind: 'line'}, {name: 'Phải trả người bán', values: W.payables, color: '#861C52', kind: 'line'}], unit: 'tỷ đồng', digits: 0, native: 'line', zeroBase: true});
  const cDays = chartCard('Số ngày thu tiền, tồn kho, trả tiền PLC (ngày)', 'bình quân 4 quý gần nhất', SRC_CONS,
    {note: `${WC_NOTE} Số ngày = số dư bình quân 5 cuối quý (quý này và 4 quý trước) / doanh thu (phải thu) hoặc giá vốn (tồn kho, phải trả) 4 quý × 365. Chu kỳ tiền = thu tiền + tồn kho − trả tiền.`});
  const d0 = WD.ccc.findIndex(fin);
  draw(cDays, {key: 'xd-as-days', categories: QC.slice(d0), series: [{name: 'Thu tiền (DSO)', values: WD.dso.slice(d0), color: '#59C5C8', kind: 'line'}, {name: 'Tồn kho (DIO)', values: WD.dio.slice(d0), color: '#1D2678', kind: 'line'}, {name: 'Trả tiền (DPO)', values: WD.dpo.slice(d0), color: '#861C52', kind: 'line'}, {name: 'Chu kỳ tiền (CCC)', values: WD.ccc.slice(d0), color: '#c98a00', kind: 'line'}], unit: 'ngày', digits: 0, native: 'line', zeroBase: true});

  /* ---------- 4.11 Dòng tiền, vay ngắn hạn ---------- */
  const R4 = F.roll4;
  const cCash = chartCard('', '', SRC_CONS, {controls: [seg([['q', 'Từng quý'], ['r', '4 quý cộng dồn']], 'q', v => cash(v))],
    note: `${WC_NOTE} CFO quý là chênh lệch lũy kế giữa các BCTC quý; tổng 4 quý lệch số năm kiểm toán tối đa ${nf(maxCfo, 0)} tỷ đồng (${(F.cfo_checks || []).map(x => `${x.year}: ${sg(x.diff, 0)}`).join(', ')}).`});
  function cash(mode) {
    const r = mode === 'r', i0 = r ? R4.cfo.findIndex(fin) : 0;
    setHead(cCash, r ? 'Lợi nhuận sau thuế và dòng tiền kinh doanh PLC, 4 quý cộng dồn (tỷ đồng)' : 'Lợi nhuận sau thuế và dòng tiền kinh doanh PLC theo quý (tỷ đồng)', `hợp nhất · ${QC[i0]}–${QC.at(-1)}`);
    draw(cCash, {key: 'xd-as-cash-' + mode, categories: QC.slice(i0), series: [{name: 'Lợi nhuận sau thuế', values: (r ? R4.npat : W.npat).slice(i0), color: '#1D2678'}, {name: 'Dòng tiền kinh doanh (CFO)', values: (r ? R4.cfo : W.cfo).slice(i0), color: '#59C5C8'}], unit: 'tỷ đồng', digits: 0, native: 'bar', zeroBase: true});
  }
  cash('q');
  const cDebt = chartCard('Vay ngắn hạn và vốn lưu động thuần PLC (tỷ đồng)', `cuối quý · vốn lưu động thuần = tồn kho + phải thu − phải trả`, SRC_CONS, {note: WC_NOTE});
  draw(cDebt, {key: 'xd-as-debt', categories: QC, series: [{name: 'Vay ngắn hạn', values: W.st_debt, color: '#861C52', kind: 'line'}, {name: 'Vốn lưu động thuần', values: F.nwc, color: '#1D2678', kind: 'line'}], unit: 'tỷ đồng', digits: 0, native: 'line', zeroBase: true},
    (n, i) => fin(W.st_debt[i]) && fin(F.nwc[i]) && F.nwc[i] ? `vay / vốn lưu động thuần ${nf(W.st_debt[i] / F.nwc[i], 2)} lần` : '');

  /* ---------- ô số đầu tab ---------- */
  const lastIdx = v => { for (let i = v.length - 1; i >= 0; i--) if (fin(v[i])) return i; return -1; };
  const kpi = (l, v, u, d, s, go) => `<div class="kpi pp-kpi${go ? ' xd-db' : ''}"${go ? ` role="link" tabindex="0" data-xd-href="${esc(go)}"` : ''}><div class="label l">${esc(l)}</div><div class="value v">${v}${u ? `<small> ${esc(u)}</small>` : ''}</div><div class="delta">${d || ''}</div><div class="sub s">${s}</div></div>`;
  const kb = lastIdx(I.bu), kbY = kb >= 12 ? chg(I.bu[kb], I.bu[kb - 12]) : null;
  const kn = lastIdx(NS.value_musd), kd = lastIdx(DS.plc_xa_thuong_ly.values), dv = DS.plc_xa_thuong_ly.values;
  const kr = lastIdx(aRev), gm = S.asphalt.gross_margin;
  const tiles = [
    kb >= 0 && kpi('Nhựa đường SHFE', nf(I.bu[kb]), 'CNY/tấn', `${sg(kbY, 1)}% so cùng kỳ`, `${dmy(I.bu_date[kb])}${I.bu_final[kb] ? '' : ' (tháng chưa kết thúc)'} · SHFE`, '?section=asphalt&g=asph-r#mt2'),
    kn >= 0 && kpi(`Nhập khẩu nhựa đường ${NS.years[kn]}`, nf(NS.value_musd[kn], 1), 'triệu USD', `${sg(NS.yoy[kn], 1)}% so năm trước`, 'năm · Cục Thống kê', '?section=asphalt&g=asph-imp#mt2'),
    kd >= 0 && kpi('PLC 60/70 xá, Thượng Lý', nf(dv[kd]), 'đồng/kg', `${sg(chg(dv[kd], dv[kd - 1]), 1)}% so tháng trước`, `${mL(DOM.months[kd])} · giá công bố chưa VAT`, '?section=asphalt&g=asph-dom#mt2'),
    kr >= 0 && kpi('Doanh thu nhựa đường PLC', nf(aRev[kr]), 'tỷ đồng', `${sg(aYoy[kr], 1)}% so cùng kỳ`, `${QC[kr]} · BCTC hợp nhất, thuyết minh`, '?section=asphalt&g=asph-fin#mt2'),
    kr >= 4 && kpi('Biên gộp nhựa đường PLC', nf(gm[kr] * 100, 1), '%', `${sg((gm[kr] - gm[kr - 4]) * 100, 1)} điểm % so cùng kỳ`, `${QC[kr]} · BCTC hợp nhất, thuyết minh`, '?section=asphalt&g=asph-m#mt2')
  ].filter(Boolean);
  const kp = el('section', 'grid kpis pp-kpis', tiles.join(''));

  /* ---------- độ phủ dữ liệu ---------- */
  const covRow = (name, c, extra) => c ? `<li><b>${esc(name)}</b>: ${esc(c.start)}–${esc(c.end)}${fin(c.coverage_pct) ? ` · ${nf(c.coverage_pct, 0)}%` : ''}${c.tier ? ` · tier ${esc(c.tier)}` : ''}${extra ? ` · ${esc(extra)}` : ''}</li>` : '';
  const TC = T.coverage, FC = F.coverage, DCv = DOM.coverage;
  const own = c => c?.own_span ? {start: c.own_span.start, end: c.own_span.end, coverage_pct: c.own_span.coverage_pct, tier: c.own_span.tier} : c;
  const cov = el('details', 'note-icon xd-asph-cov'); cov.id = 'xd-asph-cov';
  cov.innerHTML = `<summary>ⓘ Độ phủ dữ liệu của tab</summary><div><ul style="margin:0;padding-left:18px">
    <li><b>SHFE BU, FU</b>: ${esc(mL(M[0]))}–${esc(mL(M.at(-1)))} · cuối tháng${I.bu_final.at(-1) ? '' : ` · ${esc(mL(M.at(-1)))} chưa kết thúc`}</li>
    <li><b>Brent (IMF)</b>: tới ${esc(mL(M[lastIdx(I.brent)]))} · bình quân tháng</li>
    ${BEIA.some(fin) ? `<li><b>Brent (EIA)</b>: tới ${esc(mL(M[lastIdx(BEIA)]))} · bình quân tháng</li>` : ''}
    ${DUB.some(fin) ? `<li><b>Dubai (IMF)</b>: tới ${esc(mL(M[lastIdx(DUB)]))} · bình quân tháng</li>` : ''}
    ${MA ? `<li><b>WITS năm theo nước bán</b>: ${esc(MA.years.join(', '))} · 5 nước</li>` : ''}
    ${covRow('Nhập khẩu VN, Comtrade (trị giá)', {start: VN.months[0], end: VN.months.at(-1), coverage_pct: 100, tier: 'A'}, 'khối lượng là số UN ước tính, không dùng')}
    ${covRow('Nhập khẩu VN, NSO năm (trị giá)', {start: NS.years[0], end: NS.years.at(-1), tier: 'A'})}
    ${reps.map(c => covRow(`Mirror ${CTY[c][0]}`, TC[`mirror:${c}:271320`], `mới nhất ${mL(T.mirror.reporters[c].latest_month)}`)).join('')}
    ${Object.keys(DN).map(k => covRow(DN[k][0], own(DCv[k]), 'trong khoảng riêng của chuỗi')).join('')}
    ${covRow('PLC doanh thu, giá vốn nhựa đường', FC['plc.segments.asphalt.revenue'])}
    ${covRow('PLC dự phòng không phân bổ', FC['plc.unallocated.cogs'], 'chỉ có từ 2025')}
    ${covRow('PLC vốn lưu động, CFO', FC['plc.wc.cfo'])}
    ${covRow('PLC sản lượng năm', FC['plc.volume.annual'], [volRound.length ? `${volRound.join(', ')} làm tròn nghìn tấn` : '', volNull.length ? `thiếu ${volNull.join(', ')}` : ''].filter(Boolean).join(' · '))}
  </ul></div>`;

  /* ---------- gắn vào trang ---------- */
  const flow = el('nav', 'pp-flow'); flow.setAttribute('aria-label', 'Các khâu');
  [['xd-st-asph-in', 'Đầu vào', 'Giá quốc tế'], ['xd-st-asph-imp', 'Nguồn cung', 'Nhập khẩu'], ['xd-st-asph-out', 'Đầu ra', 'Giá trong nước, cầu'], ['xd-st-asph-eff', 'Kết quả', 'PLC theo mảng'], ['xd-st-asph-cash', 'Dòng tiền', 'Vốn lưu động PLC']]
    .forEach(([id, k, l], i) => { if (i) flow.append(el('span', 'pp-flow-ar', '→')); const b = el('button', 'pp-flow-s', `<small>${esc(k)}</small><b>${esc(l)}</b>`); b.type = 'button'; b.dataset.xdJump = id; flow.append(b); });
  const panels = [
    stage('asph-in', 'Đầu vào', 'Giá nhựa đường, dầu quốc tế'),
    panel('asph-r', 'Giá nhựa đường quốc tế đang đi theo giá dầu hay tách ra?', [cIdx, cUsd, x22]),
    stage('asph-imp', 'Nguồn cung', 'Nhập khẩu'),
    panel('asph-imp', 'Việt Nam nhập khẩu nhựa đường nhiều hơn hay ít hơn?', [cVn, cNso]),
    panel('asph-src', 'Nhựa đường nhập từ nước nào?', [cMix]),
    panel('asph-mir', 'Giá và lượng các nước bán sang Việt Nam đang đổi thế nào?', [cMp, cMq, cMa, cDec].filter(Boolean)),
    stage('asph-out', 'Đầu ra', 'Giá trong nước và cầu'),
    panel('asph-dom', 'Giá bán nhựa đường trong nước đang ở mức nào?', [cDom, cDep, cCv, lnk].filter(Boolean)),
    cPi && panel('asph-dem', 'Vốn ngân sách cho hạ tầng đang tăng hay chậm lại?', [cPi]),
    stage('asph-eff', 'Kết quả', 'PLC theo mảng'),
    panel('asph-fin', 'Doanh thu PLC đến từ mảng nào, mảng nhựa đường tăng hay giảm?', [cRev, cAr]),
    panel('asph-m', 'Mảng nhựa đường có giữ được biên gộp không?', [cGm, cGp]),
    panel('asph-unit', 'Mỗi kg nhựa đường PLC bán ra mang về bao nhiêu?', [cKg, cVol, cDc]),
    stage('asph-cash', 'Dòng tiền', 'Vốn lưu động PLC (hợp nhất)'),
    panel('asph-wc', 'Vốn lưu động PLC đang phình ra hay co lại?', [cWc, cDays]),
    panel('asph-cash', 'Lợi nhuận có về thành tiền, vay ngắn hạn đi theo vốn lưu động không?', [cCash, cDebt]),
    cov
  ].filter(Boolean);
  // Gỡ phần cũ do xd-frame.js chừa (nếu còn), giữ header của tab con.
  [...pane.children].forEach(n => { if (!n.matches('.pp-head')) n.remove(); });
  pane.append(kp, flow, ...panels);
  const pre = (pane.querySelector('.pp-head .pp-k')?.textContent || '4').replace(/^0+/, '') || '4';
  let k = 0; pane.querySelectorAll('.pp-panel .pp-num').forEach(n => { n.textContent = `${pre}.${++k}`; });
}
const run = () => { try { build(); } catch (e) { console.error('[xd-asphalt]', e); } };
if (window.SectorBoot) SectorBoot.add(960, run); else document.addEventListener('DOMContentLoaded', run);
})();
