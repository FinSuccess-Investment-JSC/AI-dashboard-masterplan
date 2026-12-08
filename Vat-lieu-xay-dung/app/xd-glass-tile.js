/* VLXD › Bức tranh ngành › 05 Kính & gạch (08/12/2026, dựng lại theo §42: Đầu vào → Sản xuất → Đầu ra → Cân đối cung cầu → Kết quả).
   Số lấy từ window.XD_GLASS_DASH (data/xd-glass-dash.json, scripts/build_xd_glass_dash.py cắt gọn từ vlxd-trade.json, glass-tile-fin.json,
   glass-tile-data.json, oil-gas.json, plastic-prices.json). Không nội suy, không ffill: kỳ thiếu để trống (spanGaps=false).
   - Comtrade Việt Nam: chỉ trị giá USD (khối lượng là số UN ước tính → không vẽ khối lượng, đơn giá tổng Việt Nam).
   - Mirror (nước xuất khẩu báo cáo): mỗi nước một chuỗi, không cộng thành tổng Việt Nam; chỉ mã usable_as_proxy.
   - VGC theo nhóm sản phẩm: thuyết minh BCTC hợp nhất quý; VIT, VHL là công ty con VGC → so sánh từng pháp nhân, không cộng.
   xd-frame.js (SectorBoot 950) dựng khung tab con và câu hỏi IIP (#xd-glass-s); module này (960) xếp lại toàn bộ tab con. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'construction') return;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const ext = (t, u) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
const qL = p => String(p || '').replace(/^(\d{4})Q([1-4])$/, 'Q$2/$1');
const mL = p => String(p || '').replace(/^(\d{4})-(\d{2})$/, (_, y, m) => 'T' + (+m) + '/' + y);
const r1 = v => fin(v) ? Math.round(v * 10) / 10 : null;
const r2 = v => fin(v) ? Math.round(v * 100) / 100 : null;
const pct = (a, b) => fin(a) && fin(b) && b ? (a / b - 1) * 100 : null;
const yoyArr = (v, lag) => v.map((x, i) => i >= lag ? r1(pct(x, v[i - lag])) : null);
const sub = (a, b) => a.map((x, i) => fin(x) && fin(b[i]) ? r2(x - b[i]) : null);

const SEG = ['glass', 'tile', 'clay_brick', 'sanitary'];
const SEG_NAME = {glass: 'Kính', tile: 'Gạch ốp lát', clay_brick: 'Gạch, ngói nung', sanitary: 'Sứ vệ sinh, sen vòi', other: 'Khác', re: 'BĐS', kcn: 'KCN'};
const SEG_COL = {glass: '#1D2678', tile: '#2938A8', clay_brick: '#59C5C8', sanitary: '#861C52', other: '#c98a00', re: '#8997D6', kcn: '#B3BDE8'};
const CTRY = {'Trung Quốc': '#861C52', 'Malaysia': '#c98a00', 'Indonesia': '#2a9fa3', 'Hàn Quốc': '#1D2678', 'Thái Lan': '#6171C5', 'Nhật Bản': '#3d4653', 'Ấn Độ': '#2938A8',
  'Mỹ': '#8997D6', 'Đài Loan': '#59C5C8', 'Italia': '#B3BDE8', 'Tây Ban Nha': '#D9A441', 'Philippines': '#4354B7', 'Campuchia': '#A36A8A', 'Thổ Nhĩ Kỳ': '#7C8597', 'Bulgaria': '#C9CFDD', 'Đức': '#5B6478'};
const cc = n => CTRY[n] || '#9AA3B5';
const OTHER = '#D9DEF4', NEG = '#C2410C', POS = '#2938A8';
const PEER_COL = {VIT: '#2938A8', VHL: '#59C5C8', TCR: '#c98a00', CVT: '#861C52', TTC: '#8997D6'};
const FILTERS = [['all', 'Toàn ngành'], ['glass', 'Kính xây dựng'], ['tile', 'Gạch ốp lát'], ['clay', 'Gạch xây & ngói'], ['sanitary', 'Sứ vệ sinh']];
const F2SEG = {glass: 'glass', tile: 'tile', clay: 'clay_brick', sanitary: 'sanitary'};

// Vạch đứt tại kỳ có sự kiện đổi phạm vi (thẻ có data-xdg-ev = [{at: nhãn kỳ, label}]), không đổi số.
if (window.Chart && !window.__xdgEv) {
  window.__xdgEv = 1;
  Chart.register({id: 'xdgEvents', afterDatasetsDraw(ch) {
    const host = ch.canvas.closest('[data-xdg-ev]'); if (!host || ch.options.indexAxis === 'y') return;
    let evs; try { evs = JSON.parse(host.dataset.xdgEv); } catch (e) { return; }
    const xs = ch.scales.x, a = ch.chartArea, c = ch.ctx; if (!xs || !a) return;
    c.save(); c.strokeStyle = '#861C52'; c.fillStyle = '#861C52'; c.setLineDash([4, 3]); c.lineWidth = 1; c.font = '600 10.5px Inter,Arial,sans-serif';
    evs.forEach((e, k) => { const i = ch.data.labels.indexOf(e.at); if (i < 0) return; const x = xs.getPixelForValue(i);
      c.beginPath(); c.moveTo(x, a.top); c.lineTo(x, a.bottom); c.stroke(); const w = c.measureText(e.label).width; c.fillText(e.label, x + 4 + w > a.right ? x - w - 4 : x + 4, a.top + 11 + k * 13); });
    c.restore();
  }});
}

let CH = 0;
function build() {
  const D = window.XD_GLASS_DASH, pane = document.getElementById('mt2-xd-glass');
  if (!D || !pane || pane.querySelector('#xdg-filter')) return;
  const T = D.trade || {}, CT = T.comtrade, NS = T.nso, MI = T.mirror || {}, BR = T.broad, FN = D.fin, IN = D.inputs, AP = D.apartments, EN = D.energy;
  const SRC = T.source || {};
  const S_CT = ext('UN Comtrade', SRC.comtrade_vn?.url || 'https://comtradeplus.un.org/') + ' (Việt Nam báo cáo)';
  const S_MI = ext('UN Comtrade', SRC.comtrade_mirror?.url || 'https://comtradeplus.un.org/') + ' (nước xuất khẩu báo cáo, mirror)';
  const S_NSO = ext('Cục Thống kê, cổng xuất nhập khẩu', SRC.nso_annual?.url || 'https://xnkhh.nso.gov.vn/');
  const S_WI = (s, id) => `${ext('WiData', 'https://widata.vn/')} (Hải quan${id ? ', chỉ tiêu ' + id : ''})`;
  const S_VGC = `${ext('BCTC hợp nhất quý VGC', FN?.source?.vgc_url)}, thuyết minh doanh thu, giá vốn theo nhóm; tự tính quý riêng`;
  const S_PEER = `${ext('BCTC quý (VNDirect finfo)', FN?.source?.peers_url || 'https://api-finfo.vndirect.com.vn/v4/financial_statements')}; tự tính`;

  /* ---------- khung thẻ (theo xd-material-prices.js) ---------- */
  const panel = (id, q, nodes, gt, sub) => {
    const s = el('section', 'pp-panel pp-q'); s.id = 'xd-' + id; s.dataset.gt = gt || 'all';
    s.innerHTML = `<header class="pp-ph"><span class="pp-num"></span><div><h3>${esc(q)}</h3>${sub ? `<p class="kc-q-sub">${sub}</p>` : ''}</div></header>`;
    nodes.filter(Boolean).forEach((n, k) => { if (k === 0) { const w = el('div', 'pp-main'); w.append(n); s.append(w); } else if (k === 1) { const w = el('div', 'pp-sup1'); w.append(n); s.append(w); } else { let m = s.querySelector(':scope > .pp-more'); if (!m) { m = el('div', 'pp-sup1 pp-more'); s.append(m); } m.append(n); } });
    const m = s.querySelector(':scope > .pp-more'); if (m && m.children.length > 1) m.className = 'grid two g2 pp-sup pp-more';
    return s;
  };
  const stage = (id, kind, label) => { const h = el('div', 'pp-stage'); h.id = 'xd-st-' + id; h.innerHTML = `<span>${esc(kind)}</span><h3>${esc(label)}</h3>`; return h; };
  const seg = (opts, cur, on) => {
    const w = el('div', 'seg-share-ctl'); w.setAttribute('role', 'group');
    opts.forEach(([v, l]) => { const b = el('button', v === cur ? 'on' : '', esc(l)); b.type = 'button'; b.dataset.v = v; b.setAttribute('aria-pressed', String(v === cur)); w.append(b); });
    w.set = v => w.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x.dataset.v === v); x.setAttribute('aria-pressed', String(x.dataset.v === v)); });
    w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; w.set(b.dataset.v); on(b.dataset.v); });
    return w;
  };
  function chartCard(title, sub, src, opt = {}) {
    const c = el('div', 'card xd-chart xd-mp', `<div class="chart-title">${esc(title)}</div><div class="chart-sub">${esc(sub || '')}</div>`);
    c.dataset.gt = opt.gt || 'all';
    if (opt.controls?.length) { const bar = el('div', 'xd-mp-ctl'); opt.controls.forEach(x => bar.append(x)); c.append(bar); }
    const h = el('div', 'pp-host'); h.id = 'xdg-' + (++CH); c.append(h);
    c.append(el('div', 'pw-src', 'Nguồn: ' + src));
    if (opt.note) { const d = el('details', 'note-icon'); d.innerHTML = `<summary>ⓘ Lưu ý dữ liệu</summary><div>${opt.note}</div>`; c.append(d); }
    if (opt.ev?.length) c.dataset.xdgEv = JSON.stringify(opt.ev);
    c._host = h; return c;
  }
  const setTitle = (c, t, s) => { c.querySelector('.chart-title').textContent = t; if (s != null) c.querySelector('.chart-sub').textContent = s; };
  // ChartTypes: chú giải bật/tắt, Số kỳ, Bảng giống các chart khác của trang; tip(name, i) thêm dòng tooltip.
  function draw(c, model, tip) {
    const old = c._host, h = el('div', 'pp-host'); h.id = old.id; old.replaceWith(h); c._host = h;
    model.series = model.series.filter(s => s.values.some(fin));
    if (!window.ChartTypes || !model.categories.length || !model.series.length) { h.textContent = 'Không có chuỗi số.'; return; }
    ChartTypes.mount(h, model, () => { h.innerHTML = ChartTypes.render(model, model.native); });
    h.addEventListener('ct:render', () => {
      const ch = window.Chart?.getChart(h.querySelector('canvas')); if (!ch) return;
      ch.data.datasets.forEach(d => { d.spanGaps = false; });
      if (tip) ch.options.plugins.tooltip.callbacks.afterLabel = x => { const i = model.categories.indexOf(String(ch.data.labels[x.dataIndex])); return i >= 0 ? tip(x.dataset.label, i) || '' : ''; };
      ch.update('none');
    });
    h.dispatchEvent(new CustomEvent('ct:render'));
  }
  // Thanh ngang tô theo dấu (ChartTypes không tô theo dấu).
  function hbar(c, rows, unit, digits = 1) {
    const old = c._host, h = el('div', 'pp-host'); h.id = old.id; old.replaceWith(h); c._host = h;
    if (!window.Chart || !rows.length) { h.textContent = 'Không có chuỗi số.'; return; }
    h.innerHTML = `<div style="position:relative;height:${Math.max(200, rows.length * 30 + 50)}px"><canvas role="img" aria-label="${esc(c.querySelector('.chart-title')?.textContent || '')}"></canvas></div>`;
    new Chart(h.querySelector('canvas'), {type: 'bar', data: {labels: rows.map(r => r[0]), datasets: [{data: rows.map(r => r[1]), backgroundColor: rows.map(r => r[3] || (r[1] < 0 ? NEG : POS)), borderRadius: 3, maxBarThickness: 18}]},
      options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: {duration: 200}, plugins: {legend: {display: false}, tooltip: {backgroundColor: '#1D2678', padding: 10, cornerRadius: 8, callbacks: {label: x => sg(x.raw, digits) + ' ' + unit, afterLabel: x => rows[x.dataIndex][2] || ''}}},
        scales: {x: {grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B', callback: v => sg(v, 0)}}, y: {grid: {display: false}, ticks: {color: '#334155', font: {size: 11.5}}}}}});
  }
  const lastIdx = v => { for (let i = v.length - 1; i >= 0; i--) if (fin(v[i])) return i; return -1; };
  const firstIdx = list => { const i = Math.min(...list.map(v => v.findIndex(fin)).filter(i => i >= 0)); return Number.isFinite(i) ? i : 0; };
  const monthTip = vals => (n, i) => { const v = vals[n]; if (!v) return ''; const y = pct(v[i], v[i - 12]); return fin(y) ? `so cùng tháng năm trước ${sg(y, 1)}%` : ''; };
  const C = {}; // thẻ theo khóa

  /* ================= 1. Đầu vào ================= */
  if (IN) {
    const P = IN.periods, cats = P.map((p, i) => qL(p) + (i === P.length - 1 && IN.series.soda?.scope?.includes('Q4/2026') ? '*' : '')), S = IN.series;
    if (S.soda) {
      C.soda = chartCard('Giá soda ash giao ngay Trung Quốc, cuối quý (CNY/tấn)', `giá ngày cuối quý · ${cats.at(-1).endsWith('*') ? '* quý chưa kết thúc: giá ngày ' + (S.soda.scope.match(/đến (\d{2}\/\d{2})/)?.[1] || '') : ''}`, `${ext('WiData', 'https://widata.vn/')} (chỉ tiêu ${S.soda.indicator_id})`,
        {gt: 'glass', note: 'Giá tham chiếu Trung Quốc, không phải giá mua của nhà máy kính Việt Nam. Soda ash chiếm khoảng 1/5 phối liệu kính nổi theo khối lượng (cát silica phần lớn còn lại); chưa có chuỗi giá cát silica, đá vôi, dolomite.'});
      draw(C.soda, {key: 'xdg-soda', categories: cats, series: [{name: 'Soda ash Trung Quốc', values: S.soda.values, color: '#1D2678', kind: 'line'}], unit: 'CNY/tấn', digits: 0, native: 'line', zeroBase: false},
        (n, i) => `QoQ ${sg(pct(S.soda.values[i], S.soda.values[i - 1]), 1)}% · YoY ${sg(pct(S.soda.values[i], S.soda.values[i - 4]), 1)}%`);
    }
    const fuel = ['lpg', 'fueloil', 'coal'].filter(k => S[k]);
    if (fuel.length) {
      const base = k => S[k].values[0];
      C.fuelQ = chartCard(`LPG, dầu FO, than nhiệt cuối quý, chỉ số ${qL(P[0])} = 100`, 'giá ngày cuối quý · mỗi chuỗi chia cho giá quý gốc', `${ext('WiData', 'https://widata.vn/')} (chỉ tiêu ${fuel.map(k => S[k].indicator_id).join(', ')})`,
        {gt: 'all', note: `Giá tham chiếu: ${fuel.map(k => `${S[k].name} (${S[k].unit})`).join('; ')}. Không phải giá nhà máy Việt Nam mua; không gộp thành chi phí tổng vì chưa có định mức tiêu hao từng nhà máy.`});
      const COLS = {lpg: '#c98a00', fueloil: '#3d4653', coal: '#861C52'};
      draw(C.fuelQ, {key: 'xdg-fuelq', categories: cats, series: fuel.map(k => ({name: S[k].name, values: S[k].values.map(v => fin(v) && base(k) ? r1(v / base(k) * 100) : null), color: COLS[k], kind: 'line'})), unit: '', digits: 1, native: 'line', zeroBase: false},
        (n, i) => { const k = fuel.find(x => S[x].name === n); return k ? `giá: ${nf(S[k].values[i], 2)} ${S[k].unit}` : ''; });
    }
  }
  if (CT?.hs?.['283620']?.M) {
    C.sodaM = chartCard('Trị giá nhập khẩu soda ash HS 283620 của Việt Nam (triệu USD)', `tháng · CIF · ${mL(CT.months[0])}–${mL(CT.months.at(-1))}`, S_CT,
      {gt: 'glass', note: 'Việt Nam gửi số tháng lên Comtrade chậm, hiện dừng ở 12/2023. Khối lượng của Việt Nam trên Comtrade là số UN ước tính từ trị giá nên không tính đơn giá nhập khẩu. Số năm 2024 của Cục Thống kê: ' + (NS?.hs?.['283620']?.M ? nf(NS.hs['283620'].M.at(-1), 1) + ' triệu USD.' : 'chưa có.')});
    const v = CT.hs['283620'].M;
    draw(C.sodaM, {key: 'xdg-sodam', categories: CT.months.map(mL), series: [{name: 'Nhập khẩu soda ash', values: v, color: '#2938A8'}], unit: 'triệu USD', digits: 1, native: 'bar', zeroBase: true}, monthTip({'Nhập khẩu soda ash': v}));
  }
  const partnerChart = (key, h, f, title, gt, note) => {
    const pt = CT?.partners?.[h]?.[f]; if (!pt) return null;
    const c = chartCard(title, `theo năm · ${pt.rows.length} nước lớn nhất, còn lại gộp "Nước khác"`, S_CT, {gt, note});
    const ser = [...pt.rows.map(r => ({name: r.name, values: r.value.map(r1), color: cc(r.name)})), {name: 'Nước khác', values: pt.other.map(r1), color: OTHER}];
    draw(c, {key, categories: pt.years, series: ser, unit: 'triệu USD', digits: 1, native: 'stack', stackable: true, zeroBase: true},
      (n, i) => { const s = ser.find(x => x.name === n); return s && pt.world[i] ? `tỷ trọng ${nf(s.values[i] / pt.world[i] * 100, 1)}%` : ''; });
    return c;
  };
  C.sodaP = partnerChart('xdg-sodap', '283620', 'M', 'Nhập khẩu soda ash HS 283620 theo nước (triệu USD)', 'glass');
  if (EN) {
    const M = EN.months, ks = ['lng_japan', 'ttf', 'hh_wb', 'brent'].filter(k => EN.series[k]);
    const b24 = k => { const v = M.map((m, i) => m.startsWith('2024') ? EN.series[k].values[i] : null).filter(fin); return v.length === 12 ? v.reduce((a, b) => a + b, 0) / 12 : null; };
    const COLS = {lng_japan: '#1D2678', ttf: '#59C5C8', hh_wb: '#861C52', brent: '#c98a00'};
    const NAMES = {lng_japan: 'LNG nhập khẩu Nhật Bản', ttf: 'Khí châu Âu TTF', hh_wb: 'Khí Mỹ Henry Hub', brent: 'Dầu Brent'};
    C.energy = chartCard('Giá năng lượng tham chiếu quốc tế, chỉ số bình quân 2024 = 100', `bình quân tháng · ${mL(M[0])}–${mL(M.at(-1))}`,
      `${ext('World Bank Pink Sheet', EN.wb_source?.url)} (LNG, khí) · ${ext('IMF qua FRED', EN.brent_source?.url)} (Brent); tự tính chỉ số`,
      {gt: 'all', note: 'Proxy quốc tế cho nhiên liệu lò nấu kính, lò nung gạch (khí, LPG, dầu FO, than); không phải giá nhà máy Việt Nam mua. Chưa có chuỗi giá khí công nghiệp trong nước, giá điện sản xuất theo tháng.'});
    draw(C.energy, {key: 'xdg-energy', categories: M.map(mL), series: ks.map(k => { const b = b24(k); return {name: NAMES[k], values: EN.series[k].values.map(v => fin(v) && b ? r1(v / b * 100) : null), color: COLS[k], kind: 'line'}; }), unit: '', digits: 1, native: 'line', zeroBase: false},
      (n, i) => { const k = ks.find(x => NAMES[x] === n); return k ? `giá: ${nf(EN.series[k].values[i], 2)} ${EN.series[k].unit}` : ''; });
  }

  /* ================= 3. Đầu ra: thương mại ================= */
  // Trị giá tháng hoặc % so cùng tháng năm trước (toggle).
  function flowChart(key, title, src, ser, opt = {}) {
    let mode = 'v';
    const c = chartCard(title, '', src, {gt: opt.gt, note: opt.note, controls: [seg([['v', 'Trị giá'], ['y', '% so cùng kỳ']], 'v', v => { mode = v; go(); })]});
    const cats = opt.months.map(mL);
    const vals = Object.fromEntries(ser.map(s => [s.name, s.values]));
    function go() {
      const y = mode === 'y';
      c.querySelector('.chart-sub').textContent = (y ? '% so cùng tháng năm trước' : opt.sub) || '';
      const S = ser.filter(s => !(y && s.net)).map(s => ({name: s.name, values: y ? yoyArr(s.values, 12) : s.values, color: s.color, kind: s.net || y ? 'line' : undefined, overlay: !y && !!s.net}));
      draw(c, {key: key + (y ? '-y' : ''), categories: cats, series: S, unit: y ? '%' : 'triệu USD', digits: 1, native: y ? 'line' : 'bar', zeroBase: !y}, y ? null : monthTip(vals));
    }
    go(); return c;
  }
  if (BR) {
    const S = BR.series, M = BR.months, lm = mL(M.at(-1));
    if (S.glass_m && S.glass_x) C.brGlass = flowChart('xdg-brglass', 'Trị giá nhập khẩu, xuất khẩu thủy tinh và sản phẩm thủy tinh của Việt Nam (triệu USD)', `${S_WI(S.glass_m, S.glass_m.indicator_id + ', ' + S.glass_x.indicator_id)}`,
      [{name: 'Nhập khẩu', values: S.glass_m.values, color: '#1D2678'}, {name: 'Xuất khẩu', values: S.glass_x.values, color: '#59C5C8'}],
      {months: M, gt: 'glass', sub: `tháng · ${mL(M[0])}–${lm} · nhóm hàng của Hải quan`, note: 'Nhóm hàng "Thủy tinh và sản phẩm thủy tinh" rộng hơn kính xây dựng (gồm đồ thủy tinh, kính ô tô, kính thiết bị điện tử); chỉ có trị giá, chưa có khối lượng. Đây là chuỗi tháng duy nhất cập nhật tới hiện tại; số theo mã HS kính nổi chỉ đến 12/2023.'});
    if (S.ceramic_x) C.brCer = flowChart('xdg-brcer', 'Trị giá xuất khẩu sản phẩm gốm, sứ của Việt Nam (triệu USD)', S_WI(S.ceramic_x, S.ceramic_x.indicator_id),
      [{name: 'Xuất khẩu gốm, sứ', values: S.ceramic_x.values, color: '#2938A8'}],
      {months: M, gt: 'tile clay sanitary', sub: `tháng · ${mL(M[0])}–${lm} · nhóm hàng của Hải quan`, note: 'Nhóm "Sản phẩm gốm, sứ" gồm gạch ốp lát, sứ vệ sinh và gốm sứ gia dụng, mỹ nghệ; chỉ có trị giá.'});
    if (S.glass_m && S.glass_m_cn) {
      const m3 = ['glass_m_cn', 'glass_m_my', 'glass_m_id'].filter(k => S[k]), lab = {glass_m_cn: 'Trung Quốc', glass_m_my: 'Malaysia', glass_m_id: 'Indonesia'};
      const end = Math.min(...m3.map(k => lastIdx(S[k].values))) + 1;
      const other = M.slice(0, end).map((_, i) => { const t = S.glass_m.values[i], p = m3.map(k => S[k].values[i]); return fin(t) && p.every(fin) ? r1(t - p.reduce((a, b) => a + b, 0)) : null; });
      C.brCty = chartCard('Nhập khẩu thủy tinh và sản phẩm thủy tinh theo nước (triệu USD)', `tháng · ${mL(M[0])}–${mL(M[end - 1])} · cùng nhóm hàng Hải quan`, S_WI(S.glass_m, m3.map(k => S[k].indicator_id).join(', ')),
        {gt: 'glass', note: '"Nước khác" = tổng nhóm hàng trừ ba nước (tự tính, cùng nhóm hàng, cùng tháng).'});
      draw(C.brCty, {key: 'xdg-brcty', categories: M.slice(0, end).map(mL), series: [...m3.map(k => ({name: lab[k], values: S[k].values.slice(0, end).map(r1), color: cc(lab[k])})), {name: 'Nước khác', values: other, color: OTHER}], unit: 'triệu USD', digits: 1, native: 'stack', stackable: true, zeroBase: true},
        (n, i) => { const t = S.glass_m.values[i]; const s = n === 'Nước khác' ? other[i] : S[m3.find(k => lab[k] === n)]?.values[i]; return fin(t) && fin(s) && t ? `tỷ trọng ${nf(s / t * 100, 1)}%` : ''; });
    }
  }
  const CT_NOTE = 'Comtrade: Việt Nam báo cáo, số tháng đến 12/2023 (Việt Nam gửi chậm ~3 năm). Chỉ dùng trị giá: khối lượng của Việt Nam là số UN ước tính nên không vẽ khối lượng, đơn giá.';
  // Nhập, xuất theo tháng (Comtrade VN) + cán cân cùng mã.
  function hsMonthly(key, h, title, gt, netName, netSign, extra) {
    const x = CT?.hs?.[h]; if (!x?.M || !x?.X) return null;
    const net = netSign > 0 ? sub(x.X, x.M) : sub(x.M, x.X);
    return flowChart(key, title, S_CT, [{name: 'Nhập khẩu', values: x.M, color: '#1D2678'}, {name: 'Xuất khẩu', values: x.X, color: '#59C5C8'}, {name: netName, values: net, color: '#c98a00', net: true}],
      {months: CT.months, gt, sub: `tháng · ${mL(CT.months[0])}–${mL(CT.months.at(-1))} · nhập CIF, xuất FOB`, note: CT_NOTE + (extra ? ' ' + extra : '')});
  }
  function hsAnnual(key, list, title, gt, note, netOf) {
    if (!NS?.years) return null;
    const ser = list.map(([h, f, name, color]) => ({name, values: (NS.hs[h]?.[f] || []).map(r1), color})).filter(s => s.values.length);
    if (!ser.length) return null;
    if (netOf) { const [h, sign, name] = netOf, a = NS.hs[h]; if (a?.M && a?.X) ser.push({name, values: (sign > 0 ? sub(a.X, a.M) : sub(a.M, a.X)).map(r1), color: '#c98a00', kind: 'line', overlay: true}); }
    const c = chartCard(title, `theo năm · ${NS.years[0]}–${NS.years.at(-1)}`, S_NSO, {gt, note});
    draw(c, {key, categories: NS.years.map(String), series: ser, unit: 'triệu USD', digits: 1, native: 'bar', zeroBase: true}, (n, i) => { const s = ser.find(x => x.name === n); return s && i ? `so năm trước ${sg(pct(s.values[i], s.values[i - 1]), 1)}%` : ''; });
    return c;
  }
  C.floatM = hsMonthly('xdg-7005', '7005', 'Trị giá nhập khẩu, xuất khẩu kính nổi HS 7005 của Việt Nam (triệu USD)', 'glass', 'Nhập ròng', -1);
  C.floatY = hsAnnual('xdg-7005y', [['7005', 'M', 'Nhập khẩu', '#1D2678'], ['7005', 'X', 'Xuất khẩu', '#59C5C8']], 'Kính nổi HS 7005 theo năm: nhập, xuất, nhập ròng (triệu USD)', 'glass',
    'Cổng xuất nhập khẩu của Cục Thống kê có số năm đến 2024 (chỉ trị giá); khớp Comtrade 2019–2023 trong ±0,5%.', ['7005', -1, 'Nhập ròng']);
  C.floatP = partnerChart('xdg-7005p', '7005', 'M', 'Nhập khẩu kính nổi HS 7005 theo nước (triệu USD)', 'glass');
  if (NS?.hs?.['700510']) {
    C.float6 = chartCard('Nhập khẩu kính nổi theo loại HS 6 số (triệu USD)', `theo năm · ${NS.years[0]}–${NS.years.at(-1)}`, S_NSO, {gt: 'glass', note: 'Không vẽ HS 700530 (kính có cốt lưới, trị giá nhỏ). 700510: có lớp phủ hấp thụ, phản chiếu (kính Low-E, phản quang); 700521: nhuộm màu khối, mờ; 700529: kính nổi trong loại khác.'});
    const L = [['700510', 'Có lớp phủ (700510)', '#1D2678'], ['700521', 'Nhuộm màu, mờ (700521)', '#59C5C8'], ['700529', 'Loại khác (700529)', '#c98a00']];
    draw(C.float6, {key: 'xdg-7005hs6', categories: NS.years.map(String), series: L.map(([h, n, col]) => ({name: n, values: (NS.hs[h]?.M || []).map(r1), color: col})), unit: 'triệu USD', digits: 1, native: 'stack', stackable: true, zeroBase: true});
  }
  C.safety = hsAnnual('xdg-7007', [['7007', 'M', 'Nhập khẩu kính an toàn 7007', '#1D2678'], ['7007', 'X', 'Xuất khẩu kính an toàn 7007', '#59C5C8'], ['7008', 'M', 'Nhập khẩu kính hộp 7008', '#861C52'], ['7008', 'X', 'Xuất khẩu kính hộp 7008', '#c98a00']],
    'Kính an toàn HS 7007 và kính hộp HS 7008: nhập, xuất theo năm (triệu USD)', 'glass', 'HS 7007 gồm cả kính cường lực, kính dán cho ô tô và thiết bị điện tử, rộng hơn kính xây dựng.');
  const mirrorCharts = (h, gt, label, keyp) => {
    const m = MI[h]; if (!m) return [];
    const R = Object.entries(m.reporters), i0 = firstIdx(R.map(([, r]) => r.value)), end = Math.max(...R.map(([, r]) => lastIdx(r.value))) + 1, M = m.months.slice(i0, end);
    const cov = Object.entries(m.coverage || {}).map(([y, v]) => `${y}: ${nf(v, 0)}%`).join(', ');
    const note = `Số do nước xuất khẩu báo cáo (xuất sang Việt Nam, FOB), mỗi nước một chuỗi riêng, không cộng thành tổng nhập khẩu Việt Nam; thiếu Đài Loan (không báo cáo Comtrade). Tháng nước đó chưa báo cáo để trống. Mỗi nước báo cáo tới: ${R.map(([, r]) => `${r.name} ${mL(r.latest)}`).join(', ')}.${cov ? ` Trị giá các nước chính so với số Việt Nam báo cáo: ${cov}.` : ''}`;
    const cv = chartCard(`Trị giá xuất khẩu ${label} sang Việt Nam do từng nước báo cáo (triệu USD)`, `tháng · FOB · ${mL(M[0])}–${mL(M.at(-1))}`, S_MI, {gt, note});
    draw(cv, {key: keyp + 'v', categories: M.map(mL), series: R.map(([, r]) => ({name: r.name, values: r.value.slice(i0, end), color: cc(r.name), kind: 'line'})), unit: 'triệu USD', digits: 2, native: 'line', zeroBase: true});
    const PR = R.filter(([, r]) => r.price && r.name !== 'Nhật Bản');
    let cp = null;
    if (PR.length) {
      const j0 = firstIdx(PR.map(([, r]) => r.price.slice(i0, end))) + i0;
      const jp = R.find(([, r]) => r.name === 'Nhật Bản' && r.price);
      cp = chartCard(`Đơn giá FOB ${label} xuất sang Việt Nam theo nước (USD/tấn)`, `tháng · trị giá ÷ khối lượng do nước xuất khẩu báo cáo · ${mL(m.months[j0])}–${mL(M.at(-1))}`, S_MI,
        {gt, note: `Chỉ tháng có khối lượng thực (không ước tính). Malaysia${h === '690721' ? ', Ấn Độ' : ''} không báo khối lượng nên không có đơn giá.${jp ? ' Nhật Bản không vẽ: đơn giá ' + nf(Math.min(...jp[1].price.filter(fin)), 0) + '–' + nf(Math.max(...jp[1].price.filter(fin)), 0) + ' USD/tấn, cao gấp nhiều lần, là kính đặc chủng khác loại.' : ''}`});
      draw(cp, {key: keyp + 'p', categories: m.months.slice(j0, end).map(mL), series: PR.map(([, r]) => ({name: r.name, values: r.price.slice(j0, end), color: cc(r.name), kind: 'line'})), unit: 'USD/tấn', digits: 0, native: 'line', zeroBase: false});
    }
    return [cv, cp];
  };
  [C.mirFloat, C.mirFloatP] = mirrorCharts('7005', 'glass', 'kính nổi HS 7005', 'xdg-mir7005');
  C.tileM = hsMonthly('xdg-6907', '6907', 'Trị giá nhập khẩu, xuất khẩu gạch ốp lát HS 6907 của Việt Nam (triệu USD)', 'tile', 'Xuất ròng', 1,
    T.mirror_caution?.['6907'] ? 'Nhập khẩu gạch Việt Nam báo cáo thấp hơn nhiều so với số các nước xuất khẩu báo cáo (mirror gấp 4,5–10 lần, 2019–2023): có thể do khác phân loại HS, nước xuất xứ; đọc nhập khẩu như cận dưới.' : '');
  if (NS?.hs?.['690721']) {
    let f = 'X';
    const L = [['690721', 'Hút nước ≤0,5% (690721)', '#1D2678'], ['690722', 'Hút nước 0,5–10% (690722)', '#59C5C8'], ['690723', 'Hút nước >10% (690723)', '#2938A8']];
    C.tile6 = chartCard('', '', S_NSO, {gt: 'tile', controls: [seg([['X', 'Xuất khẩu'], ['M', 'Nhập khẩu']], f, v => { f = v; go6(); })], note: '690721 gồm granite, porcelain (độ hút nước thấp); 690723 chủ yếu ceramic ốp tường. HS 6907 theo bản HS2017/HS2022 không đồng nhất hoàn toàn.'});
    const go6 = () => { setTitle(C.tile6, `${f === 'X' ? 'Xuất' : 'Nhập'} khẩu gạch ốp lát theo loại HS 6 số (triệu USD)`, `theo năm · ${NS.years[0]}–${NS.years.at(-1)}`);
      draw(C.tile6, {key: 'xdg-6907hs6-' + f, categories: NS.years.map(String), series: L.map(([h, n, col]) => ({name: n, values: (NS.hs[h]?.[f] || []).map(r1), color: col})), unit: 'triệu USD', digits: 1, native: 'stack', stackable: true, zeroBase: true}); };
    go6();
  }
  if (NS?.country?.['690721']?.M) {
    const L = NS.country['690721'].M, tot = NS.hs['690721'].M, other = tot.map((t, i) => fin(t) && L.every(c => fin(c.values[i])) ? r1(t - L.reduce((a, c) => a + c.values[i], 0)) : null);
    C.tileCty = chartCard('Nhập khẩu gạch ốp lát HS 690721 theo nước (triệu USD)', `theo năm · ${NS.years[0]}–${NS.years.at(-1)} · độ hút nước ≤0,5% (granite, porcelain)`, S_NSO, {gt: 'tile'});
    const ser = [...L.map(c => ({name: c.name, values: c.values.map(r1), color: cc(c.name)})), {name: 'Nước khác', values: other, color: OTHER}];
    draw(C.tileCty, {key: 'xdg-690721c', categories: NS.years.map(String), series: ser, unit: 'triệu USD', digits: 1, native: 'stack', stackable: true, zeroBase: true}, (n, i) => { const s = ser.find(x => x.name === n); return s && tot[i] ? `tỷ trọng ${nf(s.values[i] / tot[i] * 100, 1)}%` : ''; });
  }
  C.tileXP = partnerChart('xdg-6907xp', '6907', 'X', 'Xuất khẩu gạch ốp lát HS 6907 theo thị trường (triệu USD)', 'tile');
  [C.mirTile, C.mirTileP] = mirrorCharts('690721', 'tile', 'gạch ốp lát HS 690721', 'xdg-mir690721');
  C.sanM = hsMonthly('xdg-6910', '6910', 'Trị giá nhập khẩu, xuất khẩu sứ vệ sinh HS 6910 của Việt Nam (triệu USD)', 'sanitary', 'Xuất ròng', 1);
  C.sanY = hsAnnual('xdg-6910y', [['6910', 'M', 'Nhập khẩu', '#1D2678'], ['6910', 'X', 'Xuất khẩu', '#59C5C8']], 'Sứ vệ sinh HS 6910 theo năm: nhập, xuất, xuất ròng (triệu USD)', 'sanitary', '', ['6910', 1, 'Xuất ròng']);
  C.sanXP = partnerChart('xdg-6910xp', '6910', 'X', 'Xuất khẩu sứ vệ sinh HS 6910 theo thị trường (triệu USD)', 'sanitary');

  /* ================= 4. Cân đối cung cầu ================= */
  if (AP) {
    C.apt = chartCard('Căn hộ thương mại hoàn thành trên cả nước (căn)', `theo quý · ${qL(AP.periods[0])}–${qL(AP.periods.at(-1))} · quý không công bố để trống`, `${ext('WiData', 'https://widata.vn/')} (chỉ tiêu ${AP.indicator_id})`,
      {gt: 'all', note: 'Chỉ căn hộ thương mại (không gồm nhà ở riêng lẻ do dân tự xây, phần lớn nhu cầu gạch, sứ); thiếu Q2/2025, Q4/2025. Chưa có diện tích sàn hoàn thành theo quý nên chưa quy ra nhu cầu m² kính, gạch.'});
    draw(C.apt, {key: 'xdg-apt', categories: AP.periods.map(qL), series: [{name: 'Căn hộ hoàn thành', values: AP.values, color: '#2938A8'}], unit: 'căn', digits: 0, native: 'bar', zeroBase: true},
      (n, i) => fin(AP.values[i - 4]) ? `so cùng kỳ ${sg(pct(AP.values[i], AP.values[i - 4]), 1)}%` : '');
  }
  const P = FN?.periods || [], PC = P.map(qL);
  const days = p => { const y = +p.slice(0, 4), q = +p.slice(-1); return [1, 2, 3].reduce((a, k) => a + new Date(y, 3 * (q - 1) + k, 0).getDate(), 0); };
  const peerEv = {VIT: [{at: 'Q2/2026', label: 'VIT nhận sáp nhập 2 công ty'}]};
  if (FN?.peers) {
    const PE = FN.peers, DIOT = ['VIT', 'VHL', 'TCR', 'CVT'].filter(t => PE[t]);
    const dio = t => { const s = PE[t].series, inv = s.inventory_net, cg = s.cogs; return P.map((p, i) => i && fin(inv[i]) && fin(inv[i - 1]) && cg[i] > 0 ? Math.round((inv[i] + inv[i - 1]) / 2 / cg[i] * days(p)) : null); };
    C.dio = chartCard('Số ngày tồn kho theo doanh nghiệp (ngày)', 'tồn kho thuần bình quân đầu, cuối quý ÷ giá vốn quý × số ngày trong quý', S_PEER,
      {gt: 'tile clay', ev: peerEv.VIT, note: `Chỉ tính pháp nhân thuần sản xuất gạch: VIT, TCR, CVT (gạch ốp lát), VHL (gạch, ngói nung). VIT (VGC sở hữu 51%), VHL (50,48%) đã nằm trong số hợp nhất VGC. TTC không tính: doanh thu thu hẹp gần 0 từ 2026. Không tính cho VGC: tồn kho hợp nhất gồm bất động sản dở dang; không có tồn kho theo nhóm sản phẩm theo quý.`});
    const peerFilter = () => { const f = FILT; return t => f === 'all' || (f === 'tile' && PE[t].segment === 'tile') || (f === 'clay' && PE[t].segment === 'clay_brick'); };
    const drawDio = () => DIOT.some(peerFilter()) && draw(C.dio, {key: 'xdg-dio', categories: PC.slice(1), series: DIOT.filter(peerFilter()).map(t => ({name: t, values: dio(t).slice(1), color: PEER_COL[t], kind: 'line'})), unit: 'ngày', digits: 0, native: 'line', zeroBase: false});
    C.inv = chartCard('Tồn kho thuần theo doanh nghiệp (tỷ đồng)', 'số dư cuối quý · sau dự phòng giảm giá', S_PEER, {gt: 'tile clay', ev: peerEv.VIT});
    const drawInv = () => Object.keys(PE).some(peerFilter()) && draw(C.inv, {key: 'xdg-inv', categories: PC, series: Object.keys(PE).filter(peerFilter()).map(t => ({name: t, values: PE[t].series.inventory_net.map(r1), color: PEER_COL[t], kind: 'line'})), unit: 'tỷ đồng', digits: 0, native: 'line', zeroBase: true},
      (n, i) => PE[n]?.series.revenue[i] != null ? `doanh thu quý ${nf(PE[n].series.revenue[i], 0)} tỷ` : '');
    drawDio(); drawInv(); REDRAW.push(drawDio, drawInv);
  }
  if (FN?.consolidated?.inventory_net) {
    C.vgcInv = chartCard('Tồn kho thuần VGC hợp nhất (tỷ đồng)', 'số dư cuối quý · gồm bất động sản dở dang, khu công nghiệp', `${ext('BCTC hợp nhất quý VGC (VNDirect finfo)', FN.source?.peers_url)}`,
      {gt: 'all', ev: [{at: 'Q1/2026', label: 'trình bày lại BĐS dở dang'}], note: (FN.events.find(e => e.id === 'segment-presentation-2026')?.yoy_impact || '') + ' Không tính số ngày tồn kho cho VGC vì không tách được tồn kho vật liệu theo quý.'});
    draw(C.vgcInv, {key: 'xdg-vgcinv', categories: PC, series: [{name: 'Tồn kho thuần VGC', values: FN.consolidated.inventory_net.map(r1), color: '#3d4653'}], unit: 'tỷ đồng', digits: 0, native: 'bar', zeroBase: true});
  }

  /* ================= 5. Kết quả kinh doanh ================= */
  let gSel = 'glass';
  if (FN?.segments) {
    const SG = FN.segments, val = (k, f) => SG[k]?.[f] || P.map(() => null);
    const sumK = (ks, f) => P.map((_, i) => { const v = ks.map(k => val(k, f)[i]); return v.every(fin) ? v.reduce((a, b) => a + b, 0) : null; });
    const VFG = {at: 'Q2/2025', label: 'VFG thành công ty con (05/06/2025)'}, REV = {at: 'Q4/2025', label: 'hoàn nhập 275 tỷ ngoài nhóm'};
    const evTip = (seg, i) => { const e = FN.events.filter(x => (x.segment === seg || seg === 'all') && (x.affected_yoy_periods || []).includes(P[i])); return e.length ? '⚠ so cùng kỳ không cùng phạm vi: ' + e.map(x => x.entity.replace(/^Công ty (TNHH )?/, '')).join('; ') : ''; };
    const matRev = sumK(SEG, 'revenue'), matGp = sumK(SEG, 'gross_profit');
    // 5.x Doanh thu theo nhóm (stacked), toggle VLXD / Hợp nhất.
    let rMode = 'mat';
    C.rev = chartCard('', '', S_VGC, {gt: 'all', ev: [VFG], controls: [seg([['mat', 'Mảng VLXD'], ['all', 'Hợp nhất VGC']], 'mat', v => { rMode = v; goRev(); })],
      note: 'Quý 2–4 = lũy kế kỳ − lũy kế kỳ trước (tự tính). Từ 05/06/2025 mảng kính gồm VFG: tăng trưởng cùng kỳ của kính Q2/2025–Q2/2026 không cùng phạm vi. Nhóm "Khác" (bao bì, bê tông khí, khoáng sản…) đổi phạm vi theo năm nên không so cùng kỳ.'});
    const goRev = () => {
      const mat = rMode === 'mat';
      setTitle(C.rev, mat ? 'Doanh thu VLXD của VGC theo nhóm sản phẩm (tỷ đồng)' : 'Doanh thu VGC hợp nhất theo nhóm (tỷ đồng)', `quý riêng · ${PC[0]}–${PC.at(-1)} · ${mat ? '4 nhóm vật liệu, không gồm KCN, BĐS' : 'đủ các nhóm, cộng lại bằng doanh thu thuần hợp nhất'}`);
      const ser = SEG.map(k => ({name: SEG_NAME[k], values: val(k, 'revenue').map(r1), color: SEG_COL[k]}));
      if (!mat) ser.push({name: SEG_NAME.other, values: val('other', 'revenue').map(r1), color: SEG_COL.other}, {name: SEG_NAME.re, values: val('re_property', 'revenue').map(r1), color: SEG_COL.re}, {name: SEG_NAME.kcn, values: sumK(['kcn_infra', 'kcn_services'], 'revenue').map(r1), color: SEG_COL.kcn});
      draw(C.rev, {key: 'xdg-rev-' + rMode, categories: PC, series: ser, unit: 'tỷ đồng', digits: 0, native: 'stack', stackable: true, zeroBase: true},
        (n, i) => { const k = SEG.find(x => SEG_NAME[x] === n); if (!k) return ''; const v = val(k, 'revenue'); return [`so cùng kỳ ${sg(pct(v[i], v[i - 4]), 1)}%`, evTip(k, i)].filter(Boolean).join('\n'); });
    };
    goRev();
    // Từng nhóm: doanh thu hoặc % so cùng kỳ (chọn nhóm; bộ lọc trên đầu tab chọn sẵn nhóm).
    let yMode = 'v';
    const gCtl = seg(SEG.map(k => [k, SEG_NAME[k]]), gSel, v => { gSel = v; goSeg(); });
    C.segOne = chartCard('', '', S_VGC, {gt: 'all', controls: [gCtl, seg([['v', 'Doanh thu'], ['y', '% so cùng kỳ']], 'v', v => { yMode = v; goSeg(); })]});
    const goSeg = () => {
      const v = val(gSel, 'revenue'), y = yMode === 'y';
      C.segOne.dataset.xdgEv = gSel === 'glass' ? JSON.stringify([VFG]) : '[]';
      setTitle(C.segOne, `${SEG_NAME[gSel]}: ${y ? 'doanh thu so cùng kỳ (%)' : 'doanh thu theo quý (tỷ đồng)'}`, `quý riêng · VGC hợp nhất, nhóm ${(FN.labels[gSel] || '').toLowerCase()}`);
      draw(C.segOne, {key: 'xdg-seg-' + gSel + yMode, categories: y ? PC.slice(4) : PC, series: [{name: SEG_NAME[gSel], values: y ? yoyArr(v, 4).slice(4) : v.map(r1), color: SEG_COL[gSel]}], unit: y ? '%' : 'tỷ đồng', digits: y ? 1 : 0, native: 'bar', zeroBase: true},
        (n, i) => [y ? `doanh thu ${nf(v[i], 0)} tỷ đồng` : `so cùng kỳ ${sg(pct(v[i], v[i - 4]), 1)}%`, evTip(gSel, i)].filter(Boolean).join('\n'));
    };
    goSeg();
    SEGSET.push(k => { gSel = k; gCtl.set(k); goSeg(); });
    // Lợi nhuận gộp theo nhóm (cho phép âm).
    C.gp = chartCard('Lợi nhuận gộp theo nhóm sản phẩm VGC (tỷ đồng)', `quý riêng · doanh thu − giá vốn theo thuyết minh · nhóm lỗ nằm dưới trục 0`, S_VGC,
      {gt: 'all', ev: [VFG, REV], note: 'Giá vốn không phân bổ theo nhóm (dự phòng giảm giá tồn kho; hoàn nhập trích trước sửa chữa lò kính 274,99 tỷ đồng Q4/2025) không cộng vào nhóm nào. Nếu cộng khoản hoàn nhập vào kính thì lợi nhuận gộp kính Q4/2025 cao hơn 274,99 tỷ đồng.'});
    draw(C.gp, {key: 'xdg-gp', categories: PC, series: SEG.map(k => ({name: SEG_NAME[k], values: val(k, 'gross_profit').map(r1), color: SEG_COL[k]})), unit: 'tỷ đồng', digits: 0, native: 'stack', stackable: true, zeroBase: true},
      (n, i) => { const k = SEG.find(x => SEG_NAME[x] === n); return k ? `biên gộp ${nf(val(k, 'gross_profit')[i] / val(k, 'revenue')[i] * 100, 1)}%` : ''; });
    // Đóng góp vào thay đổi lợi nhuận gộp so cùng kỳ (chọn quý).
    const qs = P.map((p, i) => i).filter(i => i >= 4 && fin(matGp[i]) && fin(matGp[i - 4]));
    let qi = qs.at(-1);
    const qSel = el('label', 'xd-mp-sel', 'Quý <select></select>'), qs1 = qSel.querySelector('select');
    qs1.innerHTML = qs.slice().reverse().map(i => `<option value="${i}"${i === qi ? ' selected' : ''}>${PC[i]}</option>`).join('');
    qs1.addEventListener('change', () => { qi = +qs1.value; goWf(); });
    C.wf = chartCard('', '', S_VGC, {gt: 'all', controls: [qSel], note: 'Mỗi thanh = lợi nhuận gộp của nhóm quý chọn − cùng quý năm trước; cộng 4 nhóm bằng thanh "Tổng 4 nhóm". Kính Q2/2025–Q2/2026 khác phạm vi hợp nhất (có VFG).'});
    const goWf = () => {
      const rows = SEG.map(k => { const g = val(k, 'gross_profit'); return [SEG_NAME[k], r1(g[qi] - g[qi - 4]), `${PC[qi - 4]}: ${nf(g[qi - 4], 0)} → ${PC[qi]}: ${nf(g[qi], 0)} tỷ${evTip(k, qi) ? '\n' + evTip(k, qi) : ''}`]; });
      rows.push(['Tổng 4 nhóm', r1(matGp[qi] - matGp[qi - 4]), `${nf(matGp[qi - 4], 0)} → ${nf(matGp[qi], 0)} tỷ`, '#3d4653']);
      setTitle(C.wf, `Thay đổi lợi nhuận gộp ${PC[qi]} so với ${PC[qi - 4]} theo nhóm (tỷ đồng)`, 'đóng góp của từng nhóm vào thay đổi lợi nhuận gộp VLXD');
      hbar(C.wf, rows, 'tỷ đồng', 0);
    };
    goWf();
    // Cơ cấu lợi nhuận gộp VLXD: % trên tổng lợi nhuận gộp của các nhóm có lãi; nhóm lỗ hiện phần âm.
    const posSum = P.map((_, i) => { const v = SEG.map(k => val(k, 'gross_profit')[i]); return v.every(fin) ? v.filter(x => x > 0).reduce((a, b) => a + b, 0) : null; });
    C.gpMix = chartCard('Cơ cấu lợi nhuận gộp VLXD của VGC (%)', 'quý riêng · % trên tổng lợi nhuận gộp của các nhóm có lãi; nhóm lỗ nằm dưới 0', S_VGC, {gt: 'all', ev: [VFG]});
    draw(C.gpMix, {key: 'xdg-gpmix', categories: PC, series: SEG.map(k => ({name: SEG_NAME[k], values: val(k, 'gross_profit').map((g, i) => fin(g) && posSum[i] ? r1(g / posSum[i] * 100) : null), color: SEG_COL[k]})), unit: '%', digits: 1, native: 'stack', stackable: true, zeroBase: true},
      (n, i) => { const k = SEG.find(x => SEG_NAME[x] === n); return k ? `lợi nhuận gộp ${nf(val(k, 'gross_profit')[i], 0)} tỷ đồng` : ''; });
    // Biên gộp: VLXD gộp / từng nhóm / hợp nhất (benchmark).
    let mMode = 'mat';
    const gm = (g, r) => g.map((x, i) => fin(x) && r[i] > 0 ? r1(x / r[i] * 100) : null);
    const consGm = gm(FN.consolidated.gross_profit || [], FN.consolidated.revenue || []), matGm = gm(matGp, matRev);
    C.gm = chartCard('', '', S_VGC, {gt: 'all', ev: [VFG, REV], controls: [seg([['mat', 'Mảng VLXD'], ['seg', 'Từng nhóm'], ['cons', 'Hợp nhất']], 'mat', v => { mMode = v; goGm(); })],
      note: 'Mảng VLXD = lợi nhuận gộp 4 nhóm ÷ doanh thu 4 nhóm (tự tính). Hợp nhất gồm cả KCN, BĐS và giá vốn không phân bổ (hoàn nhập 274,99 tỷ Q4/2025), nên cao hơn biên VLXD khi KCN bàn giao nhiều.'});
    const goGm = () => {
      const T2 = {mat: ['Biên gộp mảng VLXD của VGC (%)', 'lợi nhuận gộp 4 nhóm vật liệu ÷ doanh thu 4 nhóm'], seg: ['Biên gộp theo nhóm sản phẩm VGC (%)', 'lợi nhuận gộp ÷ doanh thu của từng nhóm'], cons: ['Biên gộp VGC hợp nhất so với mảng VLXD (%)', 'hợp nhất gồm KCN, BĐS · đối chiếu với 4 nhóm vật liệu']}[mMode];
      setTitle(C.gm, T2[0], `quý riêng · ${T2[1]}`);
      const ser = mMode === 'seg' ? SEG.map(k => ({name: SEG_NAME[k], values: gm(val(k, 'gross_profit'), val(k, 'revenue')), color: SEG_COL[k], kind: 'line'}))
        : mMode === 'cons' ? [{name: 'VGC hợp nhất', values: consGm, color: '#3d4653', kind: 'line'}, {name: 'Mảng VLXD (4 nhóm)', values: matGm, color: '#2938A8', kind: 'line'}]
        : [{name: 'Mảng VLXD (4 nhóm)', values: matGm, color: '#2938A8', kind: 'line'}];
      draw(C.gm, {key: 'xdg-gm-' + mMode, categories: PC, series: ser, unit: '%', digits: 1, native: 'line', zeroBase: false},
        (n, i) => { const k = SEG.find(x => SEG_NAME[x] === n); return k ? evTip(k, i) : ''; });
    };
    goGm();
  }
  // Doanh nghiệp so sánh (từng pháp nhân, không cộng).
  if (FN?.peers) {
    const PE = FN.peers;
    let pm = 'revenue';
    const M = {revenue: ['Doanh thu thuần', 'tỷ đồng', 0, 'Doanh thu'], growth: ['Doanh thu so cùng kỳ', '%', 1, 'Tăng trưởng'], gm: ['Biên gộp', '%', 1, 'Biên gộp'], npat: ['LNST', 'tỷ đồng', 1, 'LNST'], cfo: ['Dòng tiền kinh doanh', 'tỷ đồng', 1, 'Dòng tiền']};
    C.peer = chartCard('', '', S_PEER, {gt: 'tile clay', ev: peerEv.VIT, controls: [seg(Object.entries(M).map(([k, v]) => [k, v[3]]), pm, v => { pm = v; goPeer(); })],
      note: `Mỗi doanh nghiệp một chuỗi, không cộng: ${Object.entries(PE).map(([t, p]) => `${t} (${p.name.replace('CTCP ', '')}${p.consolidated_in ? ', công ty con của ' + p.consolidated_in : ''})`).join('; ')}. VIT từ Q2/2026 gồm Viglacera Thăng Long, Viglacera Hà Nội (sáp nhập 30/03/2026): không so cùng kỳ được. Biên gộp để trống khi doanh thu quý dưới 5 tỷ đồng (TTC từ 2026).`});
    const goPeer = () => {
      const [nm, u, d] = M[pm], f = FILT;
      const ts = Object.keys(PE).filter(t => f === 'all' || (f === 'tile' && PE[t].segment === 'tile') || (f === 'clay' && PE[t].segment === 'clay_brick'));
      const v = t => { const s = PE[t].series; return pm === 'growth' ? yoyArr(s.revenue, 4) : pm === 'gm' ? s.gross_profit.map((g, i) => fin(g) && s.revenue[i] >= 5 ? r1(g / s.revenue[i] * 100) : null) : s[pm].map(r1); };
      if (!ts.length) return;
      const y = pm === 'growth';
      setTitle(C.peer, `${nm} doanh nghiệp gạch niêm yết theo quý (${u})`, 'quý riêng · BCTC hợp nhất nếu có công ty con, mỗi đường một pháp nhân');
      draw(C.peer, {key: 'xdg-peer-' + pm, categories: y ? PC.slice(4) : PC, series: ts.map(t => ({name: t, values: y ? v(t).slice(4) : v(t), color: PEER_COL[t], kind: 'line'})), unit: u, digits: d, native: pm === 'cfo' || pm === 'npat' ? 'bar' : 'line', zeroBase: pm !== 'gm'});
    };
    goPeer(); REDRAW.push(goPeer);
    // LNST và CFO 4 quý gần nhất: chất lượng lợi nhuận.
    const n = P.length, ttm = (a) => { const v = a.slice(n - 4); return v.every(fin) ? r1(v.reduce((x, y) => x + y, 0)) : null; };
    C.peerCash = chartCard(`LNST và dòng tiền kinh doanh 4 quý ${PC[n - 4]}–${PC[n - 1]} (tỷ đồng)`, 'cộng 4 quý gần nhất của từng doanh nghiệp', S_PEER, {gt: 'tile clay', note: 'Dòng tiền quý = lũy kế kỳ − lũy kế kỳ trước (tự tính). Dòng tiền thấp hơn LNST nhiều kỳ liên tiếp: lãi chưa thu thành tiền (tồn kho, phải thu tăng).'});
    const drawCash = () => { const f = FILT, ts = Object.keys(PE).filter(t => f === 'all' || (f === 'tile' && PE[t].segment === 'tile') || (f === 'clay' && PE[t].segment === 'clay_brick'));
      if (!ts.length) return;
      draw(C.peerCash, {key: 'xdg-peercash', categories: ts, series: [{name: 'LNST', values: ts.map(t => ttm(PE[t].series.npat)), color: '#2938A8'}, {name: 'Dòng tiền kinh doanh', values: ts.map(t => ttm(PE[t].series.cfo)), color: '#59C5C8'}], unit: 'tỷ đồng', digits: 1, native: 'bar', zeroBase: true}); };
    drawCash(); REDRAW.push(drawCash);
  }

  /* ================= Gắn vào tab con ================= */
  const iip = pane.querySelector('#xd-glass-s'); if (iip) { iip.dataset.gt = 'all'; iip.querySelector('.card')?.setAttribute('data-gt', 'all'); }
  pane.querySelector('#xd-glass-e')?.remove(); // bản dự phòng của xd-frame.js (khi chưa có dữ liệu) — thay bằng 5.x Kết quả ở dưới
  const nodes = [
    ['in', 'Đầu vào', 'Nguyên liệu, nhiên liệu', [
      panel('glass-soda', 'Giá soda ash, nguyên liệu chính của kính, đang tăng hay giảm?', [C.soda, C.sodaM, C.sodaP], 'glass'),
      panel('glass-fuel', 'Giá nhiên liệu lò nấu, lò nung đang tăng hay giảm?', [C.energy, C.fuelQ], 'all')]],
    ['sales', 'Sản xuất', 'Sản xuất khoáng phi kim', [iip]],
    ['trade', 'Đầu ra', 'Xuất nhập khẩu', [
      panel('glass-now', 'Xuất nhập khẩu thủy tinh, gốm sứ đến tháng gần nhất đang tăng hay giảm?', [C.brGlass, C.brCer, C.brCty], 'glass tile clay sanitary'),
      panel('glass-float', 'Kính nổi: Việt Nam nhập ròng bao nhiêu và nhập từ đâu?', [C.floatM, C.floatY, C.floatP, C.float6, C.safety], 'glass'),
      panel('glass-mirror', 'Kính nổi từ các nước chính: trị giá và giá FOB đến 2026 ra sao?', [C.mirFloat, C.mirFloatP], 'glass'),
      panel('tile-trade', 'Gạch ốp lát: xuất siêu bao nhiêu, nhập từ đâu?', [C.tileM, C.tile6, C.tileCty, C.tileXP], 'tile'),
      panel('tile-mirror', 'Gạch ốp lát từ các nước chính: trị giá và giá FOB đến 2026 ra sao?', [C.mirTile, C.mirTileP], 'tile'),
      panel('san-trade', 'Sứ vệ sinh: xuất khẩu đang tăng hay giảm, đi đâu?', [C.sanM, C.sanY, C.sanXP], 'sanitary')]],
    ['bal', 'Cân đối cung cầu', 'Nhà ở hoàn thành, tồn kho', [
      panel('glass-demand', 'Nhà ở hoàn thành, nguồn cầu kính, gạch hoàn thiện, đang tăng hay giảm?', [C.apt], 'all'),
      panel('glass-inv', 'Tồn kho doanh nghiệp gạch đang tích lũy hay giải phóng?', [C.dio, C.inv, C.vgcInv], 'all')]],
    ['eff', 'Kết quả', 'Doanh thu, lợi nhuận gộp theo nhóm', [
      panel('glass-rev', 'Doanh thu VLXD của VGC theo nhóm đang tăng hay giảm?', [C.rev, C.segOne], 'all'),
      panel('glass-gp', 'Nhóm nào tạo lợi nhuận gộp, nhóm nào lỗ?', [C.gp, C.wf, C.gpMix], 'all'),
      panel('glass-e', 'Biên gộp từng nhóm đang cải thiện hay thu hẹp?', [C.gm], 'all'),
      panel('glass-peer', 'Doanh nghiệp gạch niêm yết: doanh thu, biên, lợi nhuận, dòng tiền ra sao?', [C.peer, C.peerCash], 'tile clay')]]
  ].map(([id, k, l, ps]) => [id, k, l, ps.filter(p => p && p.querySelector('.card'))]).filter(x => x[3].length);
  // Bỏ khối cũ do xd-frame.js dựng (ô số, thanh khâu, nhãn khâu); câu hỏi IIP được dời vào khâu Sản xuất.
  pane.querySelectorAll(':scope > .pp-kpis, :scope > .pp-flow, :scope > .pp-stage').forEach(n => n.remove());
  const head = pane.querySelector(':scope > .pp-head');
  // Ô số.
  const kpis = el('section', 'grid kpis pp-kpis'), K = [];
  if (BR?.series?.glass_m) { const v = BR.series.glass_m.values, i = lastIdx(v); K.push(['Nhập khẩu thủy tinh, sản phẩm', nf(v[i], 1), 'triệu USD', `${sg(pct(v[i], v[i - 12]), 1)}% so cùng kỳ`, `${mL(BR.months[i])} · Hải quan qua WiData`, 'xd-glass-now']); }
  if (BR?.series?.ceramic_x) { const v = BR.series.ceramic_x.values, i = lastIdx(v); K.push(['Xuất khẩu gốm, sứ', nf(v[i], 1), 'triệu USD', `${sg(pct(v[i], v[i - 12]), 1)}% so cùng kỳ`, `${mL(BR.months[i])} · Hải quan qua WiData`, 'xd-glass-now']); }
  if (FN?.segments) { const r = SEG.map(k => FN.segments[k].revenue), g = SEG.map(k => FN.segments[k].gross_profit), i = P.length - 1, s = (a, j) => a.reduce((x, v) => x + v[j], 0);
    K.push(['Doanh thu VLXD VGC (4 nhóm)', nf(s(r, i), 0), 'tỷ đồng', `${sg(pct(s(r, i), s(r, i - 4)), 1)}% so cùng kỳ`, `${PC[i]} · BCTC hợp nhất, thuyết minh`, 'xd-glass-rev']);
    K.push(['Biên gộp VLXD VGC', nf(s(g, i) / s(r, i) * 100, 1), '%', `${sg(s(g, i) / s(r, i) * 100 - s(g, i - 4) / s(r, i - 4) * 100, 1)} điểm % so cùng kỳ`, `${PC[i]} · tự tính từ 4 nhóm`, 'xd-glass-e']); }
  kpis.innerHTML = K.map(([l, v, u, d, s, id]) => `<div class="kpi pp-kpi xd-db" role="link" tabindex="0" data-xdg-jump="${id}"><div class="label l">${esc(l)}</div><div class="value v">${v}<small> ${esc(u)}</small></div><div class="delta">${d}</div><div class="sub s">${s}</div></div>`).join('');
  const jump = e => { const k = e.target.closest('[data-xdg-jump]'); if (!k || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); document.getElementById(k.dataset.xdgJump)?.scrollIntoView({block: 'start', behavior: 'instant'}); };
  kpis.addEventListener('click', jump); kpis.addEventListener('keydown', jump);
  // Bộ lọc nhóm sản phẩm.
  const fbar = el('div', 'xd-mp-ctl xdg-filter'); fbar.id = 'xdg-filter';
  fbar.append(el('span', 'xd-na', 'Nhóm sản phẩm: '), seg(FILTERS, 'all', v => applyFilter(v)));
  // Thanh khâu.
  const flow = el('nav', 'pp-flow'); flow.setAttribute('aria-label', 'Các khâu');
  nodes.forEach(([id, k, l], i) => { if (i) flow.append(el('span', 'pp-flow-ar', '→')); const b = el('button', 'pp-flow-s', `<small>${esc(k)}</small><b>${esc(l)}</b>`); b.type = 'button'; b.dataset.xdJump = 'xd-st-glass-' + id; flow.append(b); });
  const gaps = el('details', 'note-icon xdg-gaps'); gaps.innerHTML = `<summary>ⓘ Chưa có dữ liệu nên chưa dựng</summary><div>Giá bán kính, gạch trong nước (chưa có chuỗi đủ kỳ); công suất, sản lượng kính, gạch theo năm, theo nhà máy; IIP riêng kính, gạch (VSIC 2310, 2392, 2393 — Cục Thống kê chỉ công bố gộp khoáng phi kim, không có chỉ số gốc); giá điện sản xuất theo tháng; giá cát silica, feldspar, cao lanh. Gạch xây HS 6904, ngói HS 6905: trị giá xuất nhập dưới 10 triệu USD/năm nên không vẽ. Tồn kho VGC theo nhóm sản phẩm chỉ có 6/19 kỳ nên không vẽ.</div>`;
  const after = [kpis.children.length ? kpis : null, fbar, flow].filter(Boolean);
  if (head) head.after(...after); else pane.prepend(...after);
  const body = []; nodes.forEach(([id, k, l, ps]) => { const st = stage('glass-' + id, k, l); body.push(st, ...ps); });
  pane.append(...body, gaps);
  // Số câu hỏi 5.1, 5.2 … theo thứ tự hiện tại (xd-frame.js đã đánh số theo vị trí tab con).
  const pre = (pane.querySelector('.pp-ph .pp-num')?.textContent.match(/^(\d+)\./) || [, String([...pane.parentElement.children].filter(n => n.classList.contains('pp-pane')).indexOf(pane) + 1)])[1];
  [...pane.querySelectorAll('.pp-panel.pp-q')].forEach((p, k) => { p.querySelector('.pp-num').textContent = `${pre}.${k + 1}`; });
  // Ngày dữ liệu mới nhất của tab con: từ chính các chuỗi trong tab.
  const as = pane.querySelector('.pp-asof');
  if (as) { const L = [];
    if (BR) L.push('xuất nhập khẩu ' + mL(BR.months[lastIdx(BR.series.glass_m?.values || [])]));
    const iipT = (window.CONSTRUCTION_PUBLIC?.blocks?.macro?.series?.iip_nonmetal?.records || []).at(-1)?.date; if (iipT) L.push('IIP ' + mL(iipT.slice(0, 7)));
    if (P.length) L.push('BCTC ' + PC.at(-1));
    as.textContent = 'Dữ liệu mới nhất: ' + L.join(' · '); }
  function applyFilter(f) {
    FILT = f;
    const show = n => { const g = (n.dataset.gt || 'all').split(' '); return f === 'all' || g.includes('all') || g.includes(f); };
    pane.querySelectorAll('.pp-panel.pp-q').forEach(p => { let any = false; p.querySelectorAll('.card[data-gt]').forEach(c => { const on = show(c); c.hidden = !on; if (on) any = true; }); p.hidden = !(show(p) && any); });
    pane.querySelectorAll(':scope > .pp-stage').forEach(st => { let n = st.nextElementSibling, any = false; while (n && !n.matches('.pp-stage')) { if (n.matches('.pp-panel') && !n.hidden) any = true; n = n.nextElementSibling; } st.hidden = !any; });
    flow.querySelectorAll('.pp-flow-s').forEach(b => { const st = document.getElementById(b.dataset.xdJump); b.hidden = !!st?.hidden; });
    if (F2SEG[f]) SEGSET.forEach(fn => fn(F2SEG[f]));
    REDRAW.forEach(fn => fn());
    setTimeout(() => { window.dispatchEvent(new Event('resize')); }, 40);
  }
}
let FILT = 'all';
const REDRAW = [], SEGSET = [];
const run = () => { try { build(); } catch (e) { console.error('[xd-glass-tile]', e); } };
if (window.SectorBoot) SectorBoot.add(960, run); else document.addEventListener('DOMContentLoaded', run);
})();
