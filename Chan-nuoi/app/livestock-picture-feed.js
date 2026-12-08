/* Chăn nuôi · Bức tranh ngành › 01 Thức ăn chăn nuôi (08/12/2026): chart 1.1–1.9 theo yêu cầu rà soát.
   cn-h2 giá nguyên liệu thế giới (World Bank Pink Sheet) · cn-12 nhập khẩu ngô, đậu tương, lúa mì (Hải quan, lượng + trị giá)
   cn-f3 đơn giá nhập hàm ý · cn-f4 giá thế giới so với đơn giá nhập · cn-f5 cân đối cung cầu USDA PSD
   cn-11 sản lượng thức ăn (NSO) · cn-f1 thức ăn và tổng đàn heo, % so cùng kỳ.
   Phép tính: window.CN_PIC_CALC (livestock-picture-calc.js). Thiếu kỳ để trống: không điền 0, không forward-fill, không nội suy.
   Vẽ bằng ChartTypes.mount (Chart.js của trang), dự phòng barLineChart. Không ô nhận định, không dự báo ở chế độ mặc định. */
(() => {
'use strict';
const D = window.LIVESTOCK_DATA; if (!D || document.body.dataset.pkg !== 'livestock') return;
const C = window.CN_PIC_CALC; if (!C) return;
const $ = id => document.getElementById(id);
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const nf = (v, d = 0) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => Number.isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const my = m => 'T' + Number(m.slice(5, 7)) + '/' + m.slice(2, 4);
const myl = m => 'T' + Number(m.slice(5, 7)) + '/' + m.slice(0, 4);
const COL = {maize: '#c29100', soymeal: '#27af95', soybeans: '#2a9fa3', wheat: '#861C52', feed: '#2938A8', herd: '#2938A8', out: '#c98a00'};
const SRC = {
  wb: ['World Bank Pink Sheet', D.pinksheet?.page || 'https://www.worldbank.org/en/research/commodity-markets'],
  fx: ['NHNN tỷ giá trung tâm', D.fx?.url || 'https://sbv.gov.vn/'],
  cus: [D.feed_trade?.source || 'Cục Hải quan · số liệu thống kê nhanh theo tháng', D.feed_trade?.url || 'https://www.customs.gov.vn/'],
  psd: ['USDA FAS · PSD Online', D.psd?.url || 'https://apps.fas.usda.gov/psdonline/app/index.html#/app/downloads'],
  nso: ['Cục Thống kê (NSO)', 'https://www.nso.gov.vn/category/nong-lam-nghiep-va-thuy-san/']};

/* ---------- tiện ích thẻ (cùng kiểu hog-dashboard.js) ---------- */
function srcLine(id, parts, period, note) {
  const host = $(id); if (!host) return; const card = host.closest('.card'); if (!card) return;
  card.querySelectorAll(':scope>.hd-src,:scope>.hd-note,:scope>.chart-insight').forEach(n => n.remove());
  const n = make('div', 'source-note cadence-note hd-src'); n.append('Nguồn: ');
  parts.filter(Boolean).forEach(([name, url], i) => { if (i) n.append(' · '); const a = make('a', '', name); a.href = url; if (!url.startsWith('#')) { a.target = '_blank'; a.rel = 'noopener'; } n.append(a); });
  if (period) n.append(' · Kỳ mới nhất: ' + period);
  const anchor = card.querySelector(':scope>details.dtable'); anchor ? anchor.before(n) : card.append(n);
  if (note) n.after(make('div', 'source-note method-note hd-note', note));
  card.dataset.refreshStatus = 'loaded';
}
// Xóa nút điều khiển cũ (hog-dashboard.grains, pkg-dashboard) ngay trước host rồi thêm các thanh nút mới.
function clearCtl(id) { const h = $(id); if (!h) return; let p = h.previousElementSibling; while (p && p.matches('.hd-ctl,.rf-ctl')) { const q = p.previousElementSibling; p.remove(); p = q; } }
function seg(id, opts, fn, init) {
  const host = $(id); if (!host) return; const bar = make('div', 'rf-ctl hd-ctl cn-pic-ctl'); host.before(bar);
  const on = init ?? opts[0][0];
  opts.forEach(([v, l]) => { const b = make('button', 'rf-tog' + (v === on ? ' on' : ''), l); b.type = 'button'; b.dataset.v = v; b.addEventListener('click', () => { [...bar.children].forEach(x => x.classList.toggle('on', x === b)); fn(v); }); bar.append(b); });
  return bar;
}
// series: [{name, color, kind, values}] ; stack → cột chồng (Chart.js của trang); key theo chế độ để lựa chọn loại chart không mang sang chế độ khác.
function plot(id, o) {
  const host = $(id); if (!host) return;
  const series = o.series.map(s => ({name: s.name, color: s.color, kind: s.kind || 'line', values: s.values.map(v => Number.isFinite(v) ? v : null), strokeWidth: s.w}));
  const base = () => barLineChart(id, {categories: o.cats, tickLabels: o.ticks, series, unit: o.unit, digits: o.digits ?? 0, height: o.height || 260, zeroBase: o.zero ?? false, rotateLabels: true, stackable: !!o.stack});
  if (!window.ChartTypes) return base();
  ChartTypes.mount(host, {categories: o.cats, tickLabels: o.ticks, series, unit: o.unit, digits: o.digits ?? 0, zeroBase: o.zero ?? false, height: o.height || 260,
    stackable: !!o.stack, native: o.stack ? 'stack' : undefined, aria: o.aria, key: id + ':' + (o.key || 'v')}, base);
}
const rangeFrom = (last, r, first) => { if (r === 'all') return first; const k = C.addM(last, -12 * Number(r) + 1); return k < first ? first : k; };

const FX = C.toMap(D.fx?.points || []);
const fxFirst = C.span(FX)?.first;
const PS = D.pinksheet?.series || {};
const PSN = {maize: 'Ngô', soymeal: 'Khô đậu tương', soybeans: 'Đậu tương', wheat: 'Lúa mì (US HRW)'};
const FT = D.feed_trade?.series || {};
const ftMap = k => C.toMap(FT[k] || []);
const IMP = {corn: {n: 'Ngô', c: COL.maize, ps: 'maize'}, soy: {n: 'Đậu tương', c: COL.soybeans, ps: 'soybeans'}, wheat: {n: 'Lúa mì', c: COL.wheat, ps: 'wheat'}};
const UNIT_PX = Object.fromEntries(Object.keys(IMP).map(k => [k, C.unitPrice(ftMap('imp_' + k), ftMap('imp_' + k + '_q'))]));

/* ---------- 1.1 Giá nguyên liệu thế giới (cn-h2) ---------- */
function grains() {
  const id = 'chGrain'; if (!$(id) || !PS.maize) return;
  const keys = Object.keys(PSN).filter(k => PS[k]?.points?.length), M = Object.fromEntries(keys.map(k => [k, C.toMap(PS[k].points)]));
  const first = keys.map(k => C.span(M[k]).first).sort()[0], last = keys.map(k => C.span(M[k]).last).sort().at(-1);
  const st = {unit: 'usd', tf: 'px', ma: 'off', range: '5'};
  clearCtl(id);
  const draw = () => {
    let from = rangeFrom(last, st.range, first); const clip = st.unit === 'vnd' && fxFirst && from < fxFirst; if (clip) from = fxFirst;
    const ms = C.months(from, last);
    const conv = k => st.unit === 'vnd' ? C.toVndKg(M[k], FX) : M[k];
    const val = (k, mp, m) => {
      if (st.tf === 'mom') return C.mom(mp, m);
      if (st.tf === 'yoy') return C.yoy(mp, m);
      if (st.unit === 'idx') { const b = mp.get(ms[0]); return Number.isFinite(b) && mp.has(m) ? mp.get(m) / b * 100 : null; }
      return mp.has(m) ? mp.get(m) : null;
    };
    const series = [];
    keys.forEach(k => { const mp = conv(k); series.push({name: PSN[k], color: COL[k], values: ms.map(m => val(k, mp, m))});
      if (st.ma === 'on' && st.tf === 'px') { const avg = new Map(); for (const m of ms) { const a = C.ma(mp, m, 12); if (a != null) avg.set(m, a); }
        series.push({name: PSN[k] + ' · BQ 12 tháng', color: COL[k], w: 1, values: ms.map(m => { const a = avg.get(m); if (a == null) return null; if (st.unit !== 'idx') return a; const b = mp.get(ms[0]); return Number.isFinite(b) ? a / b * 100 : null; })}); } });
    const unit = st.tf !== 'px' ? '%' : st.unit === 'usd' ? 'USD/tấn' : st.unit === 'vnd' ? 'đ/kg' : 'chỉ số';
    plot(id, {cats: ms.map(myl), ticks: ms.map(my), series, unit, digits: st.tf !== 'px' || st.unit === 'idx' ? 1 : 0, zero: st.tf !== 'px', key: [st.unit, st.tf, st.ma].join('-'), aria: 'Giá ngô, khô đậu, đậu tương, lúa mì thế giới theo tháng'});
    fillTable('tbl-grain', ['Tháng', ...keys.flatMap(k => [PSN[k] + ' (USD/tấn)', 'MoM %', 'YoY %']), 'USD/VND'],
      ms.slice().reverse().map(m => [myl(m), ...keys.flatMap(k => [nf(M[k].get(m), 1), sg(C.mom(M[k], m)), sg(C.yoy(M[k], m))]), nf(FX.get(m))]));
    srcLine(id, [SRC.wb, ...(st.unit === 'vnd' ? [SRC.fx] : [])], myl(last),
      'Giá tham chiếu thế giới hằng tháng (World Bank, ' + (D.pinksheet.updated || '') + '): ngô Mỹ, khô đậu tương, đậu tương, lúa mì US HRW; không phải giá nhập về Việt Nam (xem 1.3, 1.4).'
      + (st.unit === 'vnd' ? ' VND/kg = USD/tấn × tỷ giá trung tâm bình quân tháng ÷ 1.000; tỷ giá có từ ' + myl(fxFirst) + (clip ? ' nên kỳ hiển thị bắt đầu từ đó.' : '.') : '')
      + (st.unit === 'idx' ? ' Chỉ số = 100 tại tháng đầu của khoảng đang xem (' + myl(ms[0]) + ').' : '')
      + (st.ma === 'on' && st.tf === 'px' ? ' BQ 12 tháng chỉ tính khi đủ 12 tháng có số.' : ''));
  };
  seg(id, [['usd', 'USD/tấn'], ['vnd', 'VND/kg'], ['idx', 'Chỉ số 100']], v => { st.unit = v; draw(); });
  seg(id, [['px', 'Giá'], ['mom', 'MoM'], ['yoy', 'YoY']], v => { st.tf = v; draw(); });
  seg(id, [['off', 'Không BQ'], ['on', 'BQ 12 tháng']], v => { st.ma = v; draw(); });
  seg(id, [['3', '3N'], ['5', '5N'], ['10', '10N'], ['all', 'Từ 2010']], v => { st.range = v; draw(); }, '5');
  draw();
}

/* ---------- 1.2 Nhập khẩu ngô, đậu tương, lúa mì (cn-12) ---------- */
function feedImports() {
  const id = 'chFeedImp'; if (!$(id) || !FT.imp_corn_q) return;
  const Q = Object.fromEntries(Object.keys(IMP).map(k => [k, ftMap('imp_' + k + '_q')])), V = Object.fromEntries(Object.keys(IMP).map(k => [k, ftMap('imp_' + k)]));
  const VF = ftMap('imp_feed');
  const first = C.span(Q.corn).first, last = Object.values(Q).map(m => C.span(m).last).sort().at(-1);
  const st = {mode: 'q', range: '3'};
  clearCtl(id);
  const draw = () => {
    const ms = C.months(rangeFrom(last, st.range, first), last), K = Object.keys(IMP);
    let o, head, rows, note = '';
    if (st.mode === 'ytd') {
      const by = Object.fromEntries(K.map(k => [k, C.ytdByYear(Q[k])])), ys = by.corn.map(r => r.year), M = by.corn[0]?.months;
      o = {cats: ys.map(y => (M === 12 ? '' : M + 'T/') + y), series: K.map(k => ({name: IMP[k].n, color: IMP[k].c, kind: 'bar', values: by[k].map(r => r.value == null ? null : r.value / 1000)})), unit: 'nghìn tấn', digits: 0, stack: true, zero: true};
      head = ['Kỳ', ...K.flatMap(k => [IMP[k].n + ' (nghìn tấn)', 'so cùng kỳ %'])];
      rows = ys.slice().reverse().map((y, j) => { const i = ys.length - 1 - j; return [o.cats[i], ...K.flatMap(k => [nf(by[k][i].value / 1000), sg(by[k][i].yoy)])]; });
      note = 'Lũy kế tháng 1 đến tháng ' + M + ' của từng năm; năm thiếu một tháng thì để trống.';
    } else {
      const cats = ms.map(myl), ticks = ms.map(my);
      if (st.mode === 'q') o = {series: K.map(k => ({name: IMP[k].n, color: IMP[k].c, kind: 'bar', values: ms.map(m => Q[k].has(m) ? Q[k].get(m) / 1000 : null)})), unit: 'nghìn tấn', digits: 0, stack: true, zero: true};
      else if (st.mode === 'v') o = {series: [...K.map(k => ({name: IMP[k].n, color: IMP[k].c, kind: 'bar', values: ms.map(m => V[k].get(m) ?? null)})), {name: 'Thức ăn gia súc & nguyên liệu', color: COL.feed, kind: 'bar', values: ms.map(m => VF.get(m) ?? null)}], unit: 'triệu USD', digits: 0, stack: true, zero: true};
      else if (st.mode === 'yoy') o = {series: K.map(k => ({name: IMP[k].n, color: IMP[k].c, values: ms.map(m => C.yoy(Q[k], m))})), unit: '%', digits: 1, zero: true};
      else o = {series: K.map(k => ({name: IMP[k].n, color: IMP[k].c, values: ms.map(m => { const r = C.roll12(Q[k], m); return r == null ? null : r / 1e6; })})), unit: 'triệu tấn', digits: 2, zero: false};
      o.cats = cats; o.ticks = ticks;
      head = ['Tháng', ...K.flatMap(k => [IMP[k].n + ' (tấn)', 'triệu USD', 'YoY lượng %']), 'TĂGS & NL (triệu USD)'];
      rows = ms.slice().reverse().map(m => [myl(m), ...K.flatMap(k => [nf(Q[k].get(m)), nf(V[k].get(m), 1), sg(C.yoy(Q[k], m))]), nf(VF.get(m), 1)]);
      if (st.mode === 'v') note = '"Thức ăn gia súc & nguyên liệu" là dòng riêng của biểu Hải quan (khô dầu, DDGS, cám…), chỉ có trị giá, không có lượng; bốn dòng là các nhóm hàng khác nhau nên cộng chồng được.';
      if (st.mode === 'roll') note = 'Tổng 12 tháng liền trước; thiếu một tháng thì để trống.';
    }
    plot(id, {...o, key: st.mode, aria: 'Nhập khẩu ngô, đậu tương, lúa mì theo tháng'});
    fillTable('tbl-feedimp', head, rows);
    srcLine(id, [SRC.cus], myl(last), 'Lượng (tấn) và trị giá (USD) đọc cùng dòng của biểu nhập khẩu theo tháng (2N). Lúa mì gồm cả lúa mì làm thực phẩm (bột mì), không chỉ làm thức ăn chăn nuôi. ' + note);
  };
  seg(id, [['q', 'Khối lượng'], ['v', 'Kim ngạch'], ['yoy', 'YoY lượng'], ['ytd', 'Lũy kế cùng kỳ'], ['roll', '12T trượt']], v => { st.mode = v; draw(); });
  seg(id, [['3', '3N'], ['all', 'Từ 2019']], v => { st.range = v; draw(); });
  draw();
}

/* ---------- 1.3 Đơn giá nhập hàm ý (cn-f3) ---------- */
function importPrice() {
  const id = 'chFeedPx'; if (!$(id) || !FT.imp_corn_q) return;
  const K = Object.keys(IMP), first = K.map(k => C.span(UNIT_PX[k])?.first).filter(Boolean).sort()[0], last = K.map(k => C.span(UNIT_PX[k])?.last).filter(Boolean).sort().at(-1);
  const st = {unit: 'usd', range: '5'};
  clearCtl(id);
  const draw = () => {
    let from = rangeFrom(last, st.range, first); const clip = st.unit === 'vnd' && fxFirst && from < fxFirst; if (clip) from = fxFirst;
    const ms = C.months(from, last), mp = Object.fromEntries(K.map(k => [k, st.unit === 'vnd' ? C.toVndKg(UNIT_PX[k], FX) : UNIT_PX[k]]));
    plot(id, {cats: ms.map(myl), ticks: ms.map(my), series: K.map(k => ({name: IMP[k].n, color: IMP[k].c, values: ms.map(m => mp[k].get(m) ?? null)})), unit: st.unit === 'vnd' ? 'đ/kg' : 'USD/tấn', digits: 0, key: st.unit, aria: 'Đơn giá nhập khẩu hàm ý ngô, đậu tương, lúa mì'});
    fillTable('tbl-cn-f3', ['Tháng', ...K.flatMap(k => [IMP[k].n + ' (USD/tấn)', 'YoY %']), 'USD/VND'], ms.slice().reverse().map(m => [myl(m), ...K.flatMap(k => [nf(UNIT_PX[k].get(m)), sg(C.yoy(UNIT_PX[k], m))]), nf(FX.get(m))]));
    srcLine(id, [SRC.cus, ...(st.unit === 'vnd' ? [SRC.fx] : [])], myl(last), 'Đơn giá hàm ý = trị giá ÷ lượng của cùng dòng biểu Hải quan trong tháng; là bình quân cả nhóm hàng nên đổi xuất xứ, chủng loại cũng làm đơn giá đổi. Gồm cước và bảo hiểm (giá CIF).'
      + (st.unit === 'vnd' ? ' VND/kg dùng tỷ giá trung tâm bình quân tháng, có từ ' + myl(fxFirst) + (clip ? ' nên kỳ hiển thị bắt đầu từ đó.' : '.') : ''));
  };
  seg(id, [['usd', 'USD/tấn'], ['vnd', 'VND/kg']], v => { st.unit = v; draw(); });
  seg(id, [['3', '3N'], ['5', '5N'], ['all', 'Từ 2019']], v => { st.range = v; draw(); }, '5');
  draw();
}

/* ---------- 1.4 Giá thế giới so với đơn giá nhập (cn-f4) ---------- */
function worldVsImport() {
  const id = 'chFeedGap'; if (!$(id) || !FT.imp_corn_q) return;
  const st = {com: 'corn', unit: 'usd'};
  clearCtl(id);
  const draw = () => {
    const it = IMP[st.com], W = C.toMap(PS[it.ps]?.points || []), U = UNIT_PX[st.com];
    const first = [C.span(W)?.first, C.span(U)?.first].filter(Boolean).sort().at(-1), last = [C.span(W)?.last, C.span(U)?.last].filter(Boolean).sort().at(-1);
    const ms = C.months(first, last), base = ms.find(m => W.has(m) && U.has(m));
    const tr = mp => st.unit === 'idx' ? C.index100(mp, base) : mp;
    const w = tr(W), u = tr(U);
    plot(id, {cats: ms.map(myl), ticks: ms.map(my), series: [{name: 'Giá thế giới · ' + PSN[it.ps], color: '#6b7686', values: ms.map(m => w.get(m) ?? null)}, {name: 'Đơn giá nhập về Việt Nam · ' + it.n, color: it.c, w: 2.5, values: ms.map(m => u.get(m) ?? null)}],
      unit: st.unit === 'idx' ? 'chỉ số' : 'USD/tấn', digits: st.unit === 'idx' ? 1 : 0, key: st.com + '-' + st.unit, aria: 'Giá thế giới so với đơn giá nhập khẩu ' + it.n});
    fillTable('tbl-cn-f4', ['Tháng', 'Thế giới (USD/tấn)', 'Nhập về VN (USD/tấn)', 'Chênh lệch (USD/tấn)', 'Chênh lệch %'],
      ms.slice().reverse().map(m => { const a = W.get(m), b = U.get(m); return [myl(m), nf(a, 1), nf(b, 0), Number.isFinite(a) && Number.isFinite(b) ? sg(b - a, 0) : '—', sg(C.pct(b, a))]; }));
    srcLine(id, [SRC.wb, SRC.cus], myl(last), 'Giá thế giới: World Bank Pink Sheet (' + PSN[it.ps] + ', giá FOB/giao tại nguồn). Nhập về: trị giá ÷ lượng theo biểu Hải quan, gồm cước, bảo hiểm và cơ cấu xuất xứ, nên chênh lệch không chỉ là cước.'
      + (st.com === 'wheat' ? ' Lúa mì nhập gồm cả loại làm thực phẩm; Pink Sheet là lúa mì Mỹ HRW.' : '') + ' Khô đậu tương không có lượng ở biểu Hải quan nên chưa so được.'
      + (st.unit === 'idx' ? ' Chỉ số = 100 tại ' + myl(base) + '.' : ''));
  };
  seg(id, [['corn', 'Ngô'], ['soy', 'Đậu tương'], ['wheat', 'Lúa mì']], v => { st.com = v; draw(); });
  seg(id, [['usd', 'USD/tấn'], ['idx', 'Chỉ số 100']], v => { st.unit = v; draw(); });
  draw();
}

/* ---------- 1.6 Cân đối cung cầu USDA PSD (cn-f5) ---------- */
const PSD_COM = {corn: 'Ngô', wheat: 'Lúa mì', soybeans: 'Đậu tương', soymeal: 'Khô đậu tương'};
const PSD_GEO = {world: 'Thế giới', us: 'Mỹ', brazil: 'Brazil', argentina: 'Argentina', china: 'Trung Quốc', vietnam: 'Việt Nam'};
const STATUS = {actual: '', estimate: ' (ước tính)', forecast: ' (dự báo)'};
const myLab = y => y + '/' + String((y + 1) % 100).padStart(2, '0');
function psd() {
  const id = 'chPsd', S = D.psd?.series; if (!$(id) || !S) return;
  const st = {com: 'corn', geo: 'world', view: 'bal', fc: 'off'};
  clearCtl(id);
  const draw = () => {
    const unit = (D.psd.units?.[st.com] || '1000 MT') === '1000 MT' ? 'nghìn tấn' : D.psd.units[st.com];
    let rs = (S[st.com]?.[st.geo] || []).filter(r => r.my >= 2010 && (st.fc === 'on' || r.status !== 'forecast'));
    const cats = rs.map(r => myLab(r.my) + STATUS[r.status]), ticks = rs.map(r => myLab(r.my) + (r.status === 'forecast' ? '*' : r.status === 'estimate' ? 'e' : ''));
    let series, u = unit, digits = 0, zero = true;
    if (st.view === 'bal') series = [{name: 'Sản xuất', color: '#2938A8', kind: 'bar', values: rs.map(r => r.production)}, {name: 'Tiêu thụ trong nước', color: '#c29100', kind: 'bar', values: rs.map(r => r.consumption)},
      ...(rs.some(r => Number.isFinite(r.feed_use)) ? [{name: 'Trong đó: làm thức ăn chăn nuôi', color: '#27af95', values: rs.map(r => r.feed_use)}] : []),
      ...(st.geo !== 'world' ? [{name: 'Nhập khẩu', color: '#861C52', values: rs.map(r => r.imports)}, {name: 'Xuất khẩu', color: '#6b7686', values: rs.map(r => r.exports)}] : [])];
    else if (st.view === 'stock') series = [{name: 'Tồn kho cuối niên vụ', color: '#2938A8', kind: 'bar', values: rs.map(r => r.ending_stocks)}];
    else { series = [{name: 'Tồn kho cuối kỳ ÷ tiêu thụ', color: '#861C52', values: rs.map(C.stocksToUse)}]; u = '%'; digits = 1; zero = false; }
    plot(id, {cats, ticks, series, unit: u, digits, zero, key: st.view, aria: 'Cân đối cung cầu ' + PSD_COM[st.com] + ' · ' + PSD_GEO[st.geo]});
    fillTable('tbl-cn-f5', ['Niên vụ', 'Trạng thái', 'Sản xuất', 'Tiêu thụ', 'Làm thức ăn', 'Nhập khẩu', 'Xuất khẩu', 'Tồn kho cuối', 'Tồn kho/tiêu thụ %', 'Bản USDA'],
      (S[st.com]?.[st.geo] || []).filter(r => r.my >= 2010).slice().reverse().map(r => [myLab(r.my), {actual: 'thực hiện', estimate: 'ước tính', forecast: 'dự báo'}[r.status], nf(r.production), nf(r.consumption), nf(r.feed_use), nf(r.imports), nf(r.exports), nf(r.ending_stocks), nf(C.stocksToUse(r), 1), r.release]));
    const rel = rs.map(r => r.release).sort().at(-1);
    srcLine(id, [SRC.psd], rel ? 'bản USDA ' + myl(rel) : '',
      'Số gốc USDA theo niên vụ (' + unit + '). Niên vụ mới nhất là dự báo, liền trước là ước tính (nhãn "e"), còn lại là thực hiện; mặc định không hiện niên vụ dự báo (nút "Gồm dự báo USDA", nhãn "*").'
      + (st.geo === 'world' ? ' Thế giới = tổng các nước trong PSD (không gồm khối cũ EU-15, Liên Xô).' : '') + ' Niên vụ khác nhau giữa các nước (ngô Mỹ: 9–8).');
  };
  seg(id, Object.entries(PSD_COM), v => { st.com = v; draw(); });
  seg(id, Object.entries(PSD_GEO), v => { st.geo = v; draw(); });
  seg(id, [['bal', 'Sản xuất & tiêu thụ'], ['stock', 'Tồn kho cuối kỳ'], ['stu', 'Tồn kho/tiêu thụ']], v => { st.view = v; draw(); });
  seg(id, [['off', 'Không gồm dự báo'], ['on', 'Gồm dự báo USDA']], v => { st.fc = v; draw(); });
  draw();
}

/* ---------- 1.7 Sản lượng thức ăn chăn nuôi (cn-11) ---------- */
const FEED = C.toMap(window.AGRI_PUBLIC?.blocks?.macro?.series?.feed?.records || []);
const FEED_SRC = window.AGRI_PUBLIC?.blocks?.macro?.series?.feed;
function feedOutput() {
  const id = 'chFeed'; if (!$(id) || !FEED.size) return;
  const sp = C.span(FEED), st = {mode: 'm'};
  clearCtl(id);
  const draw = () => {
    let o, note = '';
    if (st.mode === 'season') {
      const y1 = +sp.last.slice(0, 4), ys = [y1 - 4, y1 - 3, y1 - 2, y1 - 1, y1], cols = ['#c9cdd6', '#aab2c4', '#8a94ad', '#59C5C8', COL.out];
      o = {cats: Array.from({length: 12}, (_, i) => 'T' + (i + 1)), series: ys.map((y, i) => ({name: String(y), color: cols[i], w: y === y1 ? 3 : 1.5, values: C.yearRow(FEED, y)})), unit: 'nghìn tấn', digits: 0};
      note = 'Mỗi đường là một năm (T1–T12); tháng chưa có số để trống.';
    } else if (st.mode === 'ytd') {
      const r = C.ytdByYear(FEED), M = r[0]?.months;
      o = {cats: r.map(x => (M === 12 ? '' : M + 'T/') + x.year), series: [{name: 'Lũy kế từ đầu năm', color: COL.out, kind: 'bar', values: r.map(x => x.value)}], unit: 'nghìn tấn', digits: 0, zero: true};
      note = 'Lũy kế tháng 1 đến tháng ' + M + '; năm thiếu một tháng thì để trống.';
    } else {
      const ms = C.months(st.mode === 'm' ? C.addM(sp.last, -35) : C.addM(sp.first, 12), sp.last);
      o = {cats: ms.map(myl), ticks: ms.map(my)};
      if (st.mode === 'm') Object.assign(o, {series: [{name: 'Sản lượng tháng', color: COL.out, kind: 'bar', values: ms.map(m => FEED.get(m) ?? null)}], unit: 'nghìn tấn', digits: 0, zero: true});
      else if (st.mode === 'yoy') Object.assign(o, {series: [{name: 'So cùng kỳ', color: COL.out, values: ms.map(m => C.yoy(FEED, m))}], unit: '%', digits: 1, zero: true});
      else { Object.assign(o, {series: [{name: 'Tổng 12 tháng', color: COL.out, values: ms.map(m => { const r = C.roll12(FEED, m); return r == null ? null : r / 1000; })}], unit: 'triệu tấn', digits: 2}); note = 'Tổng 12 tháng liền trước; thiếu một tháng thì để trống.'; }
    }
    plot(id, {...o, key: st.mode, aria: 'Sản lượng thức ăn gia súc'});
    const all = C.months(sp.first, sp.last).reverse();
    fillTable('tbl-feed', ['Tháng', 'Sản lượng (nghìn tấn)', 'So cùng kỳ %', 'Lũy kế (nghìn tấn)', '12 tháng (nghìn tấn)'], all.map(m => [myl(m), nf(FEED.get(m), 1), sg(C.yoy(FEED, m)), nf(C.ytd(FEED, m)), nf(C.roll12(FEED, m))]));
    srcLine(id, [[FEED_SRC?.source || SRC.nso[0], FEED_SRC?.url || SRC.nso[1]]], myl(sp.last), 'Sản lượng thức ăn gia súc toàn ngành, NSO ước tính theo tháng (số tháng gần nhất có thể được sửa ở kỳ sau). ' + note);
  };
  seg(id, [['m', 'Sản lượng tháng'], ['yoy', 'YoY'], ['season', 'Mùa vụ'], ['ytd', 'Lũy kế'], ['roll', '12T trượt']], v => { st.mode = v; draw(); });
  draw();
}

/* ---------- 1.9 Thức ăn và tổng đàn heo, % so cùng kỳ (cn-f1) ---------- */
function feedVsHerd() {
  const id = 'chHerdF'; if (!$(id) || !FEED.size) return;
  const herd = new Map((D.evidence?.observations || []).filter(o => o.indicator === 'herd_pig_yoy' && /^\d{4}-\d{2}$/.test(o.period) && Number.isFinite(o.value)).map(o => [o.period, o.value]));
  const last = [C.span(FEED)?.last, C.span(herd)?.last].filter(Boolean).sort().at(-1), ms = C.months('2024-01', last);
  clearCtl(id);
  plot(id, {cats: ms.map(myl), ticks: ms.map(my), series: [{name: 'Sản lượng thức ăn gia súc', color: COL.out, values: ms.map(m => C.yoy(FEED, m))}, {name: 'Tổng đàn heo cuối tháng', color: COL.herd, w: 2.5, values: ms.map(m => herd.get(m) ?? null)}],
    unit: '%', digits: 1, zero: true, key: 'v', aria: 'Sản lượng thức ăn và tổng đàn heo, % so cùng kỳ'});
  fillTable('tbl-herdf', ['Tháng', 'Thức ăn gia súc, % so cùng kỳ', 'Tổng đàn heo, % so cùng kỳ'], ms.slice().reverse().map(m => [myl(m), sg(C.yoy(FEED, m)), herd.has(m) ? sg(herd.get(m)) : '—']));
  const hs = C.span(herd);
  srcLine(id, [SRC.nso], myl(last), 'Thức ăn: % so cùng tháng năm trước, tính từ sản lượng tháng NSO. Tổng đàn heo: NSO ước tính số tồn cuối tháng, % so cùng thời điểm năm trước'
    + (hs ? ', có từ ' + myl(hs.first) : '') + '; tháng NSO không công bố số cả nước để trống. Chưa có chuỗi tổng đàn gia cầm theo tháng nên chưa đưa vào.');
}

function run() {
  [grains, feedImports, importPrice, worldVsImport, psd, feedOutput, feedVsHerd].forEach(f => { try { f(); } catch (e) { console.warn('livestock-picture-feed', f.name, e); } });
}
if (window.SectorBoot) SectorBoot.add(1150, run); else run();
})();
