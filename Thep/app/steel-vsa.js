/* Thép › Bức tranh ngành — nhóm chart VSA dựng bằng bộ kit chung SteelChina.kit (07/12/2026).
   Dữ liệu:
     window.STEEL_VSA_PRODUCTS   bảng "Toàn ngành" 5 nhóm sản phẩm theo quý, tấn (data/steel/vsa-products.js; người dùng cung cấp 07/12/2026)
     window.STEEL_HRC_SALES      sản lượng bán hàng HRC toàn ngành (VSA) — dùng để đối chiếu dòng HRC của bảng
     window.STEEL_PUBLIC         sản lượng thép cán / thanh, góc (Cục Thống kê) và sắt, thép thô (WiData)
     window.STEEL_REBAR.meta.vsa sản xuất thép xây dựng theo kỳ của VSA (chỉ kỳ có số)
   Quy tắc: kỳ thiếu = null (khoảng trống trên chart, ô trống trong CSV), không điền 0, không nội suy. Q2/2023 trong bảng gốc chép nhầm số Q4/2023 → tính lại từ số cả năm của VSA (derived).
   Tổng chỉ là "tổng các nhóm có số"; QoQ/YoY của tổng chỉ tính trên rổ nhóm có số ở cả hai kỳ và ghi rõ rổ. Không gọi tổng là nhu cầu thép cuối cùng. */
(() => {
'use strict';
let K = null;
const D = () => window.STEEL_VSA_PRODUCTS;
const QL = p => p.replace(/^(\d{4})-Q(\d)$/, 'Q$2/$1');
const NAME = {rebar: 'Thép xây dựng', hrc: 'HRC', crc: 'CRC', coat: 'Tôn mạ', pipe: 'Ống thép'};
const IDS = {rebar: 'th-34', hrc: 'th-35', crc: 'th-36', coat: 'th-37', pipe: 'th-38'};
const SRC = 'Bảng 5 nhóm sản phẩm do người dùng cung cấp 07/12/2026 (ảnh bảng tính; dòng HRC đối chiếu với VSA); Q2/2023 tính lại từ số cả năm 2023 của VSA (báo cáo thị trường thép năm 2023, VietnamBiz)';
const NOTE_COMMON = 'Số từ bảng "Toàn ngành" người dùng cung cấp 07/12/2026, chưa có link nguồn gốc; chỉ dòng HRC đối chiếu được với số VSA ở th-17. Q2/2023 tính lại = cả năm 2023 (VSA) − Q1 − Q3 − Q4 vì bảng gốc chép nhầm số Q4/2023 sang Q2/2023 (Q4/2023 khớp tổng tháng 10–12/2023 của VSA); ống thép Q2/2023 để trống vì hai cách tính lệch nhau. Ô trống trong bảng gốc (CRC Q3/2026) để trống, không phải 0. Các nhóm nằm ở nhiều công đoạn của chuỗi thép nên tổng không phải nhu cầu thép cuối cùng của Việt Nam.';
const pctTxt = v => (v > 0 ? '+' : '') + v.toLocaleString('vi-VN', {maximumFractionDigits: 1}) + '%';
const fmt = v => v == null ? '' : v.toLocaleString('vi-VN');

const hrcRows = () => { const m = new Map(); (window.STEEL_HRC_SALES?.quarterly || []).forEach(r => m.set(r.period, r)); return m; };
const isBad = (d, i) => !!(d.unverified && d.unverified[d.quarters[i]]);
const val = (d, set, key, i) => isBad(d, i) ? null : (d[set][key][i] ?? null);

/* Trạng thái từng điểm (tooltip, CSV). "VSA xác minh" chỉ khi số HRC khớp số VSA đã công bố ở th-17. */
function status(d, set, key, i) {
  if (isBad(d, i)) return 'Chưa xác nhận (trùng Q2/2023)';
  const v = d[set][key][i];
  const dv = d.derived && d.derived[d.quarters[i]];
  if (dv) return v == null ? 'Để trống: hai cách tính từ số VSA lệch nhau' : 'Tính lại từ số cả năm 2023 của VSA (bảng gốc chép nhầm Q4/2023)';
  if (v == null) return 'Trống trong bảng gốc';
  if (set === 'consumption' && key === 'hrc') {
    const r = hrcRows().get(d.quarters[i]);
    if (r) return r.value === v ? (r.status === 'reported' ? 'VSA xác minh (khớp số công bố ở th-17)' : 'Khớp th-17 (' + ({derived: 'tính từ lũy kế', approximate: 'xấp xỉ'}[r.status] || r.status) + ')')
      : 'Lệch th-17: ' + fmt(r.value) + ' tấn (' + r.status + ')';
  }
  return 'Bảng người dùng cung cấp, chưa đối chiếu';
}

/* Tổng và tăng trưởng trên rổ chung: chỉ cộng các nhóm có số ở cả hai kỳ. */
function basket(d, set, i, lag) {
  if (i - lag < 0 || isBad(d, i) || isBad(d, i - lag)) return null;
  const keys = d.products.map(p => p.key).filter(k => val(d, set, k, i) != null && val(d, set, k, i - lag) != null);
  if (!keys.length) return null;
  const a = keys.reduce((s, k) => s + val(d, set, k, i), 0), b = keys.reduce((s, k) => s + val(d, set, k, i - lag), 0);
  return b ? {g: (a / b - 1) * 100, keys, full: keys.length === d.products.length} : null;
}
const totalOf = (d, set, i) => { if (isBad(d, i)) return null; const vs = d.products.map(p => val(d, set, p.key, i)).filter(v => v != null); return vs.length ? {t: vs.reduce((a, b) => a + b, 0), n: vs.length} : null; };
const basketTxt = (d, b, lagName) => b ? 'So ' + lagName + ' (rổ chung: ' + b.keys.map(k => NAME[k]).join(', ') + (b.full ? '' : '; không phải cả 5 nhóm') + '): ' + pctTxt(b.g) : null;

function csvAll(d) {
  const rows = [['Kỳ', 'Chỉ tiêu', 'Nhóm sản phẩm', 'Số tấn', 'Nguồn', 'Trạng thái']];
  [['consumption', 'Tiêu thụ'], ['exports', 'Xuất khẩu']].forEach(([set, nm]) => d.quarters.forEach((q, i) => d.products.forEach(p =>
    rows.push([q, nm, p.name, val(d, set, p.key, i) ?? '', SRC, status(d, set, p.key, i)]))));
  rows.push([], ['Ghi chú', NOTE_COMMON]);
  return rows;
}
function csvProduct(d, key) {
  const rows = [['Kỳ', 'Chỉ tiêu', 'Nhóm sản phẩm', 'Số tấn', 'Nguồn', 'Trạng thái']];
  d.quarters.forEach((q, i) => [['consumption', 'Tiêu thụ'], ['exports', 'Xuất khẩu']].forEach(([set, nm]) => rows.push([q, nm, NAME[key], val(d, set, key, i) ?? '', SRC, status(d, set, key, i)])));
  return rows;
}

/* Cột chồng 5 nhóm, chọn Tiêu thụ / Xuất khẩu (mặc định Tiêu thụ). */
function consume(host) {
  K = window.SteelChina?.kit; const d = D(); if (!K || !d || !window.Chart || host.dataset.built) return; host.dataset.built = '1';
  // host đã là .cn-grid: thẻ gắn thẳng vào host để .cn-wide trải hết chiều ngang (không lồng thêm một .cn-grid).
  const {bar, body} = K.card(host, {title: 'Tiêu thụ và xuất khẩu theo nhóm sản phẩm', id: 'th-19', wide: true, src: SRC, last: QL(d.quarters.at(-1)), note: NOTE_COMMON});
  let set = 'consumption';
  const draw = () => {
    const opt = K.baseOpts('triệu tấn'); opt.scales.x.stacked = true; opt.scales.y.stacked = true;
    const nm = set === 'consumption' ? 'Tiêu thụ' : 'Xuất khẩu';
    opt.plugins.tooltip.callbacks = {title: x => nm + ' · ' + QL(d.quarters[x[0].dataIndex]),
      label: x => x.dataset.label + ': ' + K.nf(x.raw, 2) + ' triệu tấn',
      afterBody: x => { const i = x[0].dataIndex, out = [], t = totalOf(d, set, i); if (isBad(d, i)) return ['Chưa xác nhận: trùng Q2/2023 ở mọi nhóm'];
        if (t) out.push('Tổng các nhóm có số (' + t.n + '/5): ' + K.nf(t.t / 1e6, 2) + ' triệu tấn' + (t.n < 5 ? ' · chưa đủ 5 nhóm' : ''));
        [basketTxt(d, basket(d, set, i, 4), 'cùng kỳ'), basketTxt(d, basket(d, set, i, 1), 'quý trước')].forEach(s => s && out.push(s));
        return out; }};
    K.mk(K.canvas(body, 340), {type: 'bar', data: {labels: d.quarters.map(QL), datasets: d.products.map(p => ({label: p.name, data: d.quarters.map((_, i) => { const v = val(d, set, p.key, i); return v == null ? null : v / 1e6; }),
      backgroundColor: p.color, borderRadius: 1, stack: 's'}))}, options: opt});
  };
  K.seg(bar, [['consumption', 'Tiêu thụ'], ['exports', 'Xuất khẩu']], set, s => { set = s; draw(); });
  K.csvBtn(bar, 'thep-vsa-nhom-san-pham', () => csvAll(d));
  draw();
}

/* Một nhóm sản phẩm: tiêu thụ và xuất khẩu theo quý (cột nhóm). Dùng lại trong card VSA của tab HRC. */
function renderProduct(body, key, h = 280) {
  // Hàng chart đôi (07/12/2026): Tiêu thụ và Xuất khẩu mỗi bên một chart (trục riêng), thay cho một chart dài cả hàng.
  K = K || window.SteelChina?.kit;
  const d = D();
  body.querySelectorAll('canvas').forEach(c => window.Chart?.getChart(c)?.destroy());
  body.innerHTML = '';
  const pair = K.el('div', 'cn-pair'); body.append(pair);
  [['consumption', 'Tiêu thụ', K.C.NAVY], ['exports', 'Xuất khẩu', K.C.TEAL]].forEach(([set, nm, col]) => {
    const cell = K.el('div', 'cn-pair-c'); cell.append(K.el('div', 'cn-pair-t', nm + ' · triệu tấn'));
    const w = K.el('div', 'cn-cv'); w.style.height = h + 'px'; const cv = document.createElement('canvas'); w.append(cv); cell.append(w); pair.append(cell);
    const opt = K.baseOpts(''); opt.plugins.legend.display = false;
    opt.plugins.tooltip.callbacks = {title: x => QL(d.quarters[x[0].dataIndex]), label: x => nm + ': ' + K.nf(x.raw, 3) + ' triệu tấn',
      afterBody: x => { const i = x[0].dataIndex; if (isBad(d, i)) return ['Chưa xác nhận (trùng Q2/2023)'];
        const v = val(d, set, key, i), p = i >= 4 ? val(d, set, key, i - 4) : null, out = [];
        if (v != null) out.push(fmt(v) + ' tấn' + (p ? ' · ' + pctTxt((v / p - 1) * 100) + ' so cùng kỳ' : ''));
        out.push(status(d, set, key, i)); return out; }};
    K.mk(cv, {type: 'bar', data: {labels: d.quarters.map(QL), datasets: [{label: nm, data: d.quarters.map((_, i) => { const v = val(d, set, key, i); return v == null ? null : v / 1e6; }), backgroundColor: col, borderRadius: 2}]}, options: opt});
  });
}
function product(host, key, o = {}) {
  K = window.SteelChina?.kit; const d = D(); if (!K || !d || !window.Chart || host.dataset.built) return; host.dataset.built = '1';
  const lastQ = i => { for (let j = d.quarters.length - 1; j >= 0; j--) if (val(d, i, key, j) != null) return QL(d.quarters[j]); return '—'; };
  const note = NOTE_COMMON + (key === 'crc' ? ' CRC kết thúc ở Q2/2026.' : '');
  const {bar, body} = K.card(host, {title: (o.title || NAME[key] + ': tiêu thụ và xuất khẩu'), id: IDS[key], wide: true, src: SRC, last: 'tiêu thụ ' + lastQ('consumption') + ' · xuất khẩu ' + lastQ('exports'), note});
  K.csvBtn(bar, 'thep-vsa-' + key, () => csvProduct(d, key));
  renderProduct(body, key);
}

/* Toàn ngành › Sản xuất: sản lượng thép cán (Cục Thống kê), thép thanh/góc (thành phần riêng), sắt thép thô (WiData), VSA thép xây dựng. */
function production(host) {
  K = window.SteelChina?.kit; if (!K || !window.Chart || host.dataset.built) return;
  const B = window.STEEL_PUBLIC?.blocks?.macro?.series || {}, mkPts = k => (B[k]?.records || []).filter(r => K.fin(r.value)).map(r => [r.date.slice(0, 7), r.value]);
  const defs = {rolled: ['Sản lượng thép cán', 'steel_rolled', 'Cục Thống kê (NSO)'], bar: ['Thép thanh, thép góc', 'steel_bar', 'Cục Thống kê (NSO)'], crude: ['Sản lượng sắt, thép thô', 'crude_vn', 'WiData']};
  const S = {}; Object.entries(defs).forEach(([k, [name, src, who]]) => { const pts = mkPts(src); if (pts.length) S[k] = {name, unit: B[src].unit || 'nghìn tấn', source: who + (B[src].source && who === 'Cục Thống kê (NSO)' ? ' · biểu số liệu kinh tế – xã hội hằng tháng' : ''), freq: 'M', pts, status: 'actual', method: src}; });
  const rb = window.STEEL_REBAR?.meta?.vsa?.prod?.quarter;
  host.dataset.built = '1';
  const keys = Object.keys(S); if (!keys.length && !rb) { host.append(K.el('div', 'pw-src cn-src', 'Chưa có chuỗi sản xuất đủ kỳ.')); return; }
  const first = S.rolled ? 'rolled' : keys[0];
  const {bar, body} = K.card(host, {title: 'Sản lượng sản xuất thép', id: 'th-all-prod', wide: true, src: S[first]?.source || 'VSA', last: S[first] ? K.longLab(S[first].pts.at(-1)[0], 'M') : '',
    note: '"Sản lượng thép cán" (Cục Thống kê) và "Thép thanh, thép góc" là hai chỉ tiêu riêng, không cộng với nhau: thanh/góc chỉ là một phần của thép cán. "Sắt, thép thô" là sản lượng thép thô của WiData (chỉ số 82122), khác thép cán. VSA chưa có chuỗi sản xuất theo nhóm sản phẩm đủ kỳ: số sản xuất thép xây dựng của VSA có ở chế độ riêng và ở tab Thép xây dựng.'});
  const modes = [...keys.map(k => [k, S[k].name]), ...(rb ? [['vsa', 'Thép xây dựng (VSA, quý)']] : [])];
  let mode = first, years = 5; const pill = K.el('div', 'pw-src cn-src'); bar.after(pill);
  const draw = () => {
    if (mode === 'vsa') {
      const per = Object.keys(rb).sort(), opt = K.baseOpts('nghìn tấn');
      opt.plugins.tooltip.callbacks = {title: x => QL(per[x[0].dataIndex]), label: x => 'Sản xuất thép xây dựng: ' + K.nf(x.raw, 0) + ' nghìn tấn', afterBody: x => { const o = rb[per[x[0].dataIndex]]; return ['Phạm vi: ' + o.sc, 'Nguồn: ' + o.src]; }};
      K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: per.map(QL), datasets: [{label: 'Sản xuất thép xây dựng (VSA)', data: per.map(p => rb[p].v), backgroundColor: per.map(p => /^VSA tổng hợp/.test(rb[p].sc) ? K.C.NAVY : K.C.NAVY + '88'), borderRadius: 2}]}, options: opt});
      pill.textContent = 'Nguồn: VSA qua VietnamBiz · Phạm vi từng kỳ ghi trong tooltip (cột nhạt = thành viên VSA, không phải tổng hợp) · Kỳ cuối: ' + QL(per.at(-1)) + ' · Chưa có chuỗi sản xuất các nhóm khác đủ kỳ.'; return;
    }
    const s = S[mode], pts = K.cutRange(s.pts, years), yo = K.yoyMap(s), opt = K.baseOpts(s.unit);
    opt.scales.y2 = {position: 'right', grid: {display: false}, border: {display: false}, ticks: {color: K.C.GOLD, font: {size: 11}, callback: v => v + '%'}};
    opt.plugins.tooltip.callbacks = {title: x => K.longLab(pts[x[0].dataIndex][0], 'M'), label: x => x.datasetIndex ? 'So cùng kỳ: ' + K.pct(x.raw) : s.name + ': ' + K.nf(x.raw, 1) + ' ' + s.unit, footer: () => 'Nguồn: ' + s.source};
    K.mk(K.canvas(body, 320), {type: 'bar', data: {labels: pts.map(p => K.lab(p[0], 'M')), datasets: [{label: s.name + ' (' + s.unit + ')', data: pts.map(p => p[1]), backgroundColor: K.C.NAVY, borderRadius: 2, yAxisID: 'y'},
      {type: 'line', label: 'So cùng kỳ (%, trục phải)', data: pts.map(p => yo.get(p[0]) ?? null), borderColor: K.C.GOLD, backgroundColor: K.C.GOLD, pointRadius: 0, borderWidth: 1.6, yAxisID: 'y2', spanGaps: false}]}, options: opt});
    pill.textContent = 'Nguồn: ' + s.source + ' · Kỳ cuối: ' + K.longLab(s.pts.at(-1)[0], 'M') + (mode === 'crude' ? ' · định nghĩa: sắt, thép thô (WiData 82122)' : '');
  };
  K.seg(bar, modes, mode, m => { mode = m; draw(); });
  K.seg(bar, [[3, '3N'], [5, '5N'], [0, 'Tất cả']], years, y => { years = +y; if (mode !== 'vsa') draw(); });
  K.csvBtn(bar, 'thep-san-xuat', () => { const rows = [['Kỳ', 'Chỉ tiêu', 'Giá trị', 'Đơn vị', 'Nguồn']]; keys.forEach(k => S[k].pts.forEach(([p, v]) => rows.push([p, S[k].name, v, S[k].unit, S[k].source])));
    if (rb) Object.keys(rb).sort().forEach(p => rows.push([p, 'Sản xuất thép xây dựng (VSA)', rb[p].v, 'nghìn tấn', rb[p].src + ' · ' + rb[p].sc])); return rows; });
  draw();
}

/* So HRC: bảng 5 nhóm với số VSA ở th-17, đánh dấu chênh. */
function hrcCompare() {
  const d = D(), rows = hrcRows(), out = [];
  if (!d) return out;
  d.quarters.forEach((q, i) => { const a = val(d, 'consumption', 'hrc', i), r = rows.get(q); if (a == null && !r) return;
    out.push({q, table: a, th17: r?.value ?? null, status: r?.status || '', method: r?.method || '', diff: a != null && r && a !== r.value, bad: isBad(d, i)}); });
  return out;
}

window.SteelVSA = {consume, product, production, renderProduct, csvProduct: key => csvProduct(D(), key), hrcCompare, NAME, IDS};
})();
