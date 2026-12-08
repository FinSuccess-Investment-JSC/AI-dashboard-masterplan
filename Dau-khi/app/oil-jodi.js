/* Dầu khí › Bức tranh ngành · thẻ JODI theo quốc gia (08/12/2026).
   Dữ liệu: data/oil-jodi.js (window.OIL_JODI, scripts/build_oil_jodi.py) — JODI Oil (CSV năm primary/secondary) và JODI Gas.
   Dựng thẻ vào vùng chờ #rf-stage (window.RfKit của app/oil-refinery.js); oil-frame.js (PICT) dời vào câu hỏi đánh số:
     06 Vận tải: #chJdCrudeExp (6.1 xuất khẩu dầu thô), #chJdProdExp (6.2 xuất khẩu sản phẩm), #chJdGasTrade (6.3 xuất khẩu LNG, LPG).
     Đề xuất cho sub-tab khác (điều phối viên đặt): #chJdDemand (3.6), #chJdStocks (3.11) ở Dầu thô toàn cầu;
     #chJdCrudeImp (7.9), #chJdLngImp (7.10), #chJdShift (7.11) ở Dòng chảy thương mại.
   Quy tắc: mỗi ô giữ mã đánh giá JODI (1/2/3, hiện trong tooltip); tháng nước không công bố để trống (spanGaps:false), không gán 0,
   không nội suy; không cộng đơn vị khác nhau; xếp chồng/thị phần chỉ gồm nước có đủ mọi tháng trong khung đang xem. */
(() => {
'use strict';
const K = window.RfKit, J = window.OIL_JODI;
if (!K || !J || !document.querySelector('#chCurve')) return;
const {el, nf, esc, link, mkCard, controls, render, setSub} = K;
const M = J.months, LBm = k => `T${+k.slice(5, 7)}/${k.slice(2, 4)}`;
const NAME = {SA: 'Ả Rập Xê Út', IQ: 'Iraq', AE: 'UAE', KW: 'Kuwait', US: 'Mỹ', RU: 'Nga', CA: 'Canada', BR: 'Brazil', NO: 'Na Uy', KZ: 'Kazakhstan',
  NG: 'Nigeria', AO: 'Angola', MX: 'Mexico', GY: 'Guyana', GB: 'Anh', DZ: 'Algeria', AZ: 'Azerbaijan', MY: 'Malaysia', IR: 'Iran', QA: 'Qatar', OM: 'Oman', LY: 'Libya',
  CN: 'Trung Quốc', IN: 'Ấn Độ', KR: 'Hàn Quốc', JP: 'Nhật Bản', DE: 'Đức', ES: 'Tây Ban Nha', IT: 'Italy', NL: 'Hà Lan', FR: 'Pháp', TH: 'Thái Lan', SG: 'Singapore',
  TW: 'Đài Loan', TR: 'Thổ Nhĩ Kỳ', ID: 'Indonesia', PH: 'Philippines', AU: 'Úc', BN: 'Brunei', VN: 'Việt Nam', BH: 'Bahrain', BE: 'Bỉ', PL: 'Ba Lan', EG: 'Ai Cập',
  HK: 'Hồng Kông', TT: 'Trinidad & Tobago', PE: 'Peru'};
const COL = {SA: '#1D2678', KW: '#59C5C8', IQ: '#861C52', AE: '#B8962E', US: '#2F6FDB', CA: '#C0504D', BR: '#2E8B6E', NO: '#8997D6', KZ: '#7A5BA6', NG: '#6E8CA0',
  RU: '#9C6B3C', MX: '#D08AAE', GY: '#0F766E', GB: '#8A93A8', DZ: '#A3A86B', AO: '#5E6B8A', AZ: '#C99A6B', MY: '#4BA3C7', IR: '#7D8597', QA: '#861C52', OM: '#BFA16A', LY: '#9AA3BD',
  CN: '#C0504D', IN: '#B8962E', JP: '#1D2678', KR: '#59C5C8', DE: '#5E6B8A', ES: '#D08AAE', IT: '#2E8B6E', NL: '#F08C3A', FR: '#2F6FDB', TH: '#7A5BA6', SG: '#0F766E',
  TW: '#9C6B3C', TR: '#A3A86B', ID: '#4BA3C7', PH: '#C99A6B', AU: '#B8962E', BN: '#8A93A8', BH: '#6E8CA0', BE: '#BFA16A', PL: '#9AA3BD', EG: '#7D8597', HK: '#D9A0A0',
  TT: '#7A5BA6', PE: '#A06E9C', EU: '#2938A8'};
const PROD = {TOTPRODS: 'Tổng sản phẩm', GASOLINE: 'Xăng', GASDIES: 'Dầu diesel/gasoil', JETKERO: 'Nhiên liệu bay (jet)', RESFUEL: 'Dầu nhiên liệu (FO)', LPG: 'LPG', NAPHTHA: 'Naphtha'};
const PCOL = {GASOLINE: '#1D2678', GASDIES: '#2938A8', JETKERO: '#4354B7', RESFUEL: '#6171C5', LPG: '#8997D6', NAPHTHA: '#B3BDE8', TOTPRODS: '#B8962E'};
const QTXT = {'1': 'mã JODI 1: so sánh được', '2': 'mã JODI 2: dùng thận trọng', '3': 'mã JODI 3: chưa đánh giá'};
const SRC_OIL = link(J.source.oil.url, 'JODI Oil World Database') + ' · ' + link(J.source.assessment_url, 'mã đánh giá dữ liệu');
const SRC_GAS = link(J.source.gas.url, 'JODI Gas World Database') + ' · ' + link(J.source.assessment_url, 'mã đánh giá dữ liệu');
const ser = (sid, p, cc) => J.datasets[sid]?.series?.[p]?.[cc] || null;
const has = (sid, p, cc) => !!ser(sid, p, cc);
const lastM = s => s ? s.last : null;
const latest = M.at(-1);
const fromIdx = y => Math.max(0, M.indexOf(y + '-01'));
const label = (cc, s) => { const n = NAME[cc] || cc; if (!s) return n; const lag = M.indexOf(latest) - M.indexOf(s.last); return lag > 6 ? `${n} (đến ${LBm(s.last)})` : n; };
const yoyArr = v => v.map((x, i) => i >= 12 && x != null && v[i - 12] ? +((x / v[i - 12] - 1) * 100).toFixed(1) : null);

// Vẽ bằng RfKit rồi chỉnh: không nối qua tháng thiếu, tooltip ghi mã đánh giá JODI của từng ô.
function paintJ(card, labels, ds, o) {
  render(card, labels, ds, o);
  const ch = window.Chart?.getChart(card.querySelector('canvas')); if (!ch) return;
  ch.data.datasets.forEach((d, i) => { d.spanGaps = false; d._q = ds[i].q; });
  const unit = o.unit;
  ch.options.plugins.tooltip.callbacks.label = c => { const d = c.dataset, q = d._q?.[c.dataIndex]; return ` ${d.label}: ${nf(c.parsed.y, d._dig ?? o.digits ?? 1)}${(d._unit ?? unit) ? ' ' + (d._unit ?? unit) : ''}${q && QTXT[q] ? ' · ' + QTXT[q] : ''}`; };
  if (o.animOff) ch.options.animation = false;
  ch.update('none');
}
// Ghi chú dưới chart (thay nội dung .rf-note của thẻ)
const setNote = (card, h) => { let n = card.querySelector('.rf-note'); if (!n) { n = el('div', 'rf-note'); card.querySelector('.pw-src')?.before(n); } n.innerHTML = h; };
// Nước đủ mọi tháng trong [i0, end] của chuỗi đã cắt
const complete = (s, i0, i1) => s && s.v.slice(i0, i1 + 1).every(x => x != null);
const qLatest = (s, i) => s?.q[i] || '.';

/* Bộ dựng chung cho thẻ “nhiều nước”: views line | stack | yoy | contrib | share | season */
function multi(card, o) {
  const groups = o.groups, ctl = controls(card, [
    ...(o.prods ? [{g: 'p', label: 'Sản phẩm', def: o.prods[0], opts: o.prods.map(p => [p, PROD[p]])}] : []),
    {g: 'c', label: o.groupLabel || 'Nhóm nước', def: groups[0][0], opts: groups.map(g => [g[0], g[1]])},
    {g: 'v', label: 'Dạng xem', def: o.views[0][0], opts: o.views},
    {g: 'f', label: 'Từ', def: o.from || '2019', opts: [['2015', '2015'], ['2019', '2019'], ['2023', '2023']]},
  ], () => paint());
  function paint() {
    const p = o.prods ? ctl.get('p') : o.prod, g = groups.find(x => x[0] === ctl.get('c')), v = ctl.get('v'), i0 = fromIdx(ctl.get('f'));
    const all = g[2].filter(cc => has(o.sid, p, cc)), months = M.slice(i0), lb = months.map(LBm), k = o.scale || 1, dg = o.digits ?? 1;
    // nước không có số nào trong khung đang xem thì bỏ khỏi chart, ghi tên trong ghi chú
    const ccs = all.filter(cc => ser(o.sid, p, cc).v.slice(i0).some(x => x != null)), none = all.filter(cc => !ccs.includes(cc));
    const noneTxt = none.length ? ` Không có số từ ${LBm(M[i0])}: ${none.map(cc => label(cc, ser(o.sid, p, cc))).join(', ')}.` : '';
    const vals = cc => ser(o.sid, p, cc).v.slice(i0).map(x => x == null ? null : +(x / k).toFixed(dg + 1));
    const qs = cc => [...ser(o.sid, p, cc).q.slice(i0)];
    if (o.extra?.[v]) { o.extra[v](g, i0); return; }
    let ds, opt, note = '', sub = '';
    const iEnd = M.length - 1;
    if (v === 'line') {
      ds = ccs.map(cc => ({label: label(cc, ser(o.sid, p, cc)), data: vals(cc), q: qs(cc), color: COL[cc] || '#8A93A8', pr: 0, w: 2, dig: dg}));
      opt = {yTitle: o.unitLabel, unit: o.unitLabel, digits: dg, zero: !!o.zero, animOff: true};
    } else if (v === 'stack' || v === 'share') {
      // chỉ nước đủ mọi tháng đến kỳ chung mới nhất trong khung (bỏ tháng cuối nếu chưa nước nào đủ)
      let end = iEnd; while (end > i0 && !ccs.some(cc => complete(ser(o.sid, p, cc), i0, end))) end--;
      const inC = ccs.filter(cc => complete(ser(o.sid, p, cc), i0, end)), out = ccs.filter(cc => !inC.includes(cc));
      const n = end - i0 + 1, lbs = lb.slice(0, n);
      const tot = lbs.map((_, i) => inC.reduce((s, cc) => s + ser(o.sid, p, cc).v[i0 + i], 0));
      ds = inC.map(cc => { const raw = ser(o.sid, p, cc).v.slice(i0, end + 1); return {label: NAME[cc] || cc, type: 'bar', color: COL[cc] || '#8A93A8', q: qs(cc).slice(0, n), dig: v === 'share' ? 1 : dg,
        data: v === 'share' ? raw.map((x, i) => tot[i] ? +(x / tot[i] * 100).toFixed(1) : null) : raw.map(x => +(x / k).toFixed(dg + 1)), unit: v === 'share' ? '%' : o.unitLabel}; });
      paintJ(card, lbs, ds, {stacked: true, zero: true, yTitle: v === 'share' ? '% tổng các nước đang xếp' : o.unitLabel, unit: v === 'share' ? '%' : o.unitLabel, digits: dg, animOff: true});
      if (v === 'share') { const ch = window.Chart.getChart(card.querySelector('canvas')); ch.options.scales.y.max = 100; ch.update('none'); }
      note = `Chỉ xếp các nước có số đủ mọi tháng ${LBm(M[i0])}–${LBm(M[end])}${out.length ? `; không xếp: ${out.map(cc => label(cc, ser(o.sid, p, cc))).join(', ')} (thiếu tháng công bố)` : ''}.`
        + (v === 'share' ? ' Thị phần tính trong tổng các nước đang xếp, không phải thị phần thế giới.' : ' Tổng cột là tổng các nước đang xếp, không phải tổng thế giới.');
      setNote(card, note + ' ' + o.note); setSub(card, o.sub(p, inC.length ? M[end] : latest)); return;
    } else if (v === 'yoy') {
      ds = ccs.map(cc => ({label: label(cc, ser(o.sid, p, cc)), data: yoyArr(ser(o.sid, p, cc).v).slice(i0), q: qs(cc), color: COL[cc] || '#8A93A8', pr: 0, w: 2, dig: 1, unit: '%'}));
      opt = {yTitle: '% so cùng kỳ', unit: '%', digits: 1, animOff: true};
      note = 'YoY = tháng so với cùng tháng năm trước; chỉ tính khi cả hai tháng có số.';
    } else if (v === 'contrib') {
      // bình quân 3 tháng gần nhất có đủ của từng nước so với cùng 3 tháng năm trước (cùng kỳ cho mọi nước: kỳ mới nhất của nước dẫn đầu)
      let end = iEnd; while (end > 0 && ccs.filter(cc => ser(o.sid, p, cc).v[end] != null).length < Math.min(3, ccs.length)) end--;
      const win = [end - 2, end - 1, end], ok = cc => { const s = ser(o.sid, p, cc).v; return win.every(i => s[i] != null && s[i - 12] != null); };
      const inC = ccs.filter(ok), out = ccs.filter(cc => !inC.includes(cc));
      const d = cc => { const s = ser(o.sid, p, cc).v; return +((win.reduce((a, i) => a + s[i] - s[i - 12], 0) / 3) / k).toFixed(dg + 1); };
      const rows = inC.map(cc => [cc, d(cc)]).sort((a, b) => b[1] - a[1]), sum = +rows.reduce((a, r) => a + r[1], 0).toFixed(dg + 1);
      const lbs = [...rows.map(r => NAME[r[0]] || r[0]), 'Tổng các nước trên'];
      ds = [{label: `Thay đổi bình quân ${LBm(M[win[0]])}–${LBm(M[end])} so cùng kỳ`, type: 'bar', data: [...rows.map(r => r[1]), sum], colors: [...rows.map(r => r[1] >= 0 ? '#2E8B6E' : '#C0504D'), '#1F2A5C'], color: '#2938A8', dig: dg}];
      paintJ(card, lbs, ds, {yTitle: o.unitLabel, unit: o.unitLabel, digits: dg, noSkip: true});
      setNote(card, `Đóng góp = chênh lệch bình quân 3 tháng ${LBm(M[win[0]])}–${LBm(M[end])} so với cùng 3 tháng năm trước, đơn vị ${o.unitLabel}.${out.length ? ` Không tính: ${out.map(cc => NAME[cc] || cc).join(', ')} (thiếu tháng).` : ''} ` + o.note);
      setSub(card, o.sub(p, M[end])); return;
    } else if (v === 'season') {
      const cc = ccs[0], s = ser(o.sid, p, cc), y1 = +latest.slice(0, 4), yrs = [y1 - 4, y1 - 3, y1 - 2, y1 - 1, y1];
      const blues = ['#D9DEF4', '#B3BDE8', '#8997D6', '#4354B7', '#C0504D'];
      ds = yrs.map((y, j) => ({label: String(y), data: Array.from({length: 12}, (_, m) => { const i = M.indexOf(`${y}-${String(m + 1).padStart(2, '0')}`); return i < 0 || s.v[i] == null ? null : +(s.v[i] / k).toFixed(dg + 1); }),
        q: Array.from({length: 12}, (_, m) => { const i = M.indexOf(`${y}-${String(m + 1).padStart(2, '0')}`); return i < 0 ? '.' : s.q[i]; }), color: blues[j], w: j === 4 ? 3 : 2, pr: 2, dig: dg}));
      paintJ(card, ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'], ds, {yTitle: o.unitLabel, unit: o.unitLabel, digits: dg, noSkip: true});
      setNote(card, `Mùa vụ: ${NAME[cc]} theo tháng trong 5 năm gần nhất (năm ${y1} màu đỏ). Nhóm nhiều nước chỉ lấy nước đầu tiên. ` + o.note);
      setSub(card, o.sub(p, s.last)); return;
    }
    paintJ(card, lb, ds, opt);
    setNote(card, (note ? note + ' ' : '') + o.note + noneTxt);
    setSub(card, o.sub(p, latest));
  }
  paint();
  return {paint, ctl};
}
// Dòng phụ: số mới nhất của các nước trong nhóm đầu
const latestLine = (sid, p, ccs, k, dg, unit) => {
  const parts = ccs.filter(cc => has(sid, p, cc)).map(cc => { const s = ser(sid, p, cc), i = M.indexOf(s.last); return `${NAME[cc]} ${nf(s.v[i] / k, dg)} (${LBm(s.last)}${s.q[i] === '3' ? ', mã 3' : ''})`; });
  return parts.slice(0, 4).join(' · ') + ` · ${unit}`;
};

/* ===== 6.1 Xuất khẩu dầu thô ===== */
function crudeExp() {
  const card = mkCard('chJdCrudeExp', {title: 'Xuất khẩu dầu thô của các nước xuất khẩu lớn', h: 340, badge: 'JODI Oil',
    note: '', src: SRC_OIL + ' · CRUDEOIL / TOTEXPSB / KBD'});
  const G = [['gulf', 'Vùng Vịnh + Mỹ', ['SA', 'KW', 'IQ', 'AE', 'US']], ['amer', 'Châu Mỹ', ['US', 'CA', 'BR', 'MX', 'GY']], ['other', 'Khác', ['NO', 'KZ', 'NG', 'AO', 'GB', 'DZ', 'AZ', 'MY', 'RU']],
    ['top', 'Top 8 đang công bố', top('crude_exp', 'CRUDEOIL', 8)]];
  multi(card, {sid: 'crude_exp', prod: 'CRUDEOIL', groups: G, views: [['line', 'Đường'], ['stack', 'Cột chồng'], ['yoy', 'YoY'], ['contrib', 'Đóng góp thay đổi']],
    scale: 1000, digits: 2, unitLabel: 'triệu thùng/ngày', zero: true,
    note: 'Xuất khẩu theo JODI là toàn bộ dầu thô qua biên giới, gồm cả đường ống (Canada sang Mỹ, Kazakhstan qua CPC, một phần của Nga), nên không phải khối lượng chở bằng tàu. UAE (từ 2019), Iran, Qatar, Oman, Nga (từ 2022) không công bố số xuất khẩu công khai trong JODI; Iraq dừng sau T3/2024. Mã JODI 3 = số chưa được đánh giá so sánh.',
    sub: p => latestLine('crude_exp', p, ['SA', 'US', 'CA', 'KW'], 1000, 2, 'triệu thùng/ngày')});
}
// Các nước lớn nhất theo bình quân 12 tháng gần nhất, chỉ nước có số trong 3 tháng gần nhất của bộ
function top(sid, p, n) {
  const all = J.datasets[sid]?.series?.[p] || {}, li = M.length - 1;
  return Object.entries(all).filter(([, s]) => M.indexOf(s.last) >= li - 3)
    .map(([cc, s]) => { const xs = s.v.slice(-15).filter(x => x != null); return [cc, xs.reduce((a, b) => a + b, 0) / (xs.length || 1)]; })
    .sort((a, b) => b[1] - a[1]).slice(0, n).map(r => r[0]);
}

/* ===== 6.2 Xuất khẩu sản phẩm lọc dầu ===== */
function prodExp() {
  const card = mkCard('chJdProdExp', {title: 'Xuất khẩu sản phẩm lọc dầu: châu Á, Trung Đông và Mỹ', h: 340, badge: 'JODI Oil',
    note: '', src: SRC_OIL + ' · sản phẩm / TOTEXPSB / KBD'});
  const G = [['me', 'Trung Đông', ['SA', 'KW', 'BH', 'AE']], ['asia', 'Châu Á', ['IN', 'KR', 'SG', 'CN', 'MY', 'JP', 'TW', 'TH']], ['us', 'Mỹ, Hà Lan', ['US', 'NL']]];
  const o = {sid: 'prod_exp', prods: ['TOTPRODS', 'GASDIES', 'GASOLINE', 'JETKERO', 'RESFUEL', 'NAPHTHA'], groups: G,
    views: [['line', 'Đường'], ['stack', 'Cột chồng'], ['yoy', 'YoY'], ['mix', 'Cơ cấu một nước']], digits: 0, unitLabel: 'nghìn thùng/ngày', zero: true,
    note: 'Nhu cầu tàu sản phẩm (tàu sạch MR/LR chở xăng, diesel, jet, naphtha; dầu FO đi tàu bẩn) khác nhu cầu tàu dầu thô. Xuất khẩu gồm cả đường ống và xe bồn qua biên giới. Singapore và Hà Lan là trung tâm trung chuyển nên xuất khẩu gồm cả hàng tái xuất. UAE không công bố từ 2016.',
    sub: p => latestLine('prod_exp', p, ['SA', 'IN', 'KR', 'SG'], 1, 0, 'nghìn thùng/ngày · ' + PROD[p])};
  // Dạng "Cơ cấu một nước": cột chồng theo sản phẩm của nước đầu nhóm, đường tổng sản phẩm (đường nằm ngoài chồng cột)
  o.extra = {mix: (g, i0) => {
    const cc = g[2].find(c => has('prod_exp', 'TOTPRODS', c)), lb = M.slice(i0).map(LBm);
    const ps = ['GASOLINE', 'GASDIES', 'JETKERO', 'RESFUEL', 'NAPHTHA', 'LPG'].filter(p => has('prod_exp', p, cc));
    const ds = ps.map(p => ({label: PROD[p], type: 'bar', data: ser('prod_exp', p, cc).v.slice(i0), q: [...ser('prod_exp', p, cc).q.slice(i0)], color: PCOL[p], dig: 0}));
    const t = ser('prod_exp', 'TOTPRODS', cc); ds.push({label: 'Tổng sản phẩm (gồm sản phẩm khác)', data: t.v.slice(i0), q: [...t.q.slice(i0)], color: '#B8962E', w: 2, pr: 0, dig: 0, order: 0});
    paintJ(card, lb, ds, {stacked: true, zero: true, yTitle: 'nghìn thùng/ngày', unit: 'nghìn thùng/ngày', digits: 0, animOff: true});
    setNote(card, `Cơ cấu của ${NAME[cc]} (nước đầu nhóm đang chọn). Phần chênh giữa đường tổng và cột chồng là sản phẩm khác (dầu hỏa thường, bitum, coke, dầu nhờn...). Tháng một sản phẩm không công bố để trống. ` + o.note);
    setSub(card, `${NAME[cc]} · nghìn thùng/ngày · mới nhất ${LBm(t.last)}`);
  }};
  multi(card, o);
}

/* ===== 6.3 Xuất khẩu LNG và thương mại LPG ===== */
function gasTrade() {
  const card = mkCard('chJdGasTrade', {title: 'Xuất khẩu LNG và thương mại LPG theo quốc gia', h: 340, badge: 'JODI Gas · JODI Oil',
    note: '', src: SRC_GAS + ' · NATGAS / EXPLNG (tách khỏi khí đường ống EXPPIP) · ' + link(J.source.oil.url, 'JODI Oil') + ' · LPG / TOTEXPSB, TOTIMPSB / KTONS'});
  const ctl = controls(card, [
    {g: 's', label: 'Mặt hàng', def: 'lng', opts: [['lng', 'Xuất khẩu LNG'], ['lpgx', 'Xuất khẩu LPG'], ['lpgm', 'Nhập khẩu LPG']]},
    {g: 'v', label: 'Dạng xem', def: 'line', opts: [['line', 'Đường'], ['stack', 'Cột chồng'], ['yoy', 'YoY']]},
    {g: 'f', label: 'Từ', def: '2019', opts: [['2015', '2015'], ['2019', '2019'], ['2023', '2023']]}], () => paint());
  const SETS = {
    lng: {sid: 'lng_exp', p: 'NATGAS', ccs: ['US', 'QA', 'AU', 'MY', 'NG', 'DZ', 'TT', 'NO'], k: 1000, dg: 2, unit: 'tỷ m³/tháng', src: 'gas',
      note: 'JODI Gas ghi LNG theo triệu m³ khí (thể tích khí sau tái hóa, đơn vị M3 của JODI), đổi sang tỷ m³. Malaysia chỉ báo cáo M3 từ 2022 (trước đó nghìn tấn, không ghép). Nga không công bố. Chỉ tính luồng EXPLNG, không cộng khí xuất qua đường ống.'},
    lpgx: {sid: 'lpg_exp', p: 'LPG', ccs: ['US', 'KW', 'NO', 'AU', 'NL', 'CN', 'MY', 'KZ'], k: 1, dg: 0, unit: 'nghìn tấn/tháng', src: 'oil',
      note: 'LPG (propan, butan) theo nghìn tấn/tháng. Ả Rập Xê Út, UAE, Qatar (nhà xuất khẩu LPG lớn) không công bố chuỗi LPG trong JODI. Xuất khẩu gồm cả đường bộ/ống.'},
    lpgm: {sid: 'lpg_imp', p: 'LPG', ccs: ['CN', 'IN', 'JP', 'KR', 'MX', 'US', 'PH', 'TH', 'TW', 'MY'], k: 1, dg: 0, unit: 'nghìn tấn/tháng', src: 'oil',
      note: 'LPG nhập khẩu theo nghìn tấn/tháng. Việt Nam không có chuỗi LPG trong JODI (nhập khẩu LPG Việt Nam xem sub-tab Khí & LNG, nguồn Hải quan).'}};
    function paint() {
    const S = SETS[ctl.get('s')], v = ctl.get('v'), i0 = fromIdx(ctl.get('f')), ccs = S.ccs.filter(cc => has(S.sid, S.p, cc)), lb = M.slice(i0).map(LBm);
    const vals = cc => ser(S.sid, S.p, cc).v.slice(i0).map(x => x == null ? null : +(x / S.k).toFixed(S.dg + 1)), qs = cc => [...ser(S.sid, S.p, cc).q.slice(i0)];
    let note = S.note;
    if (v === 'stack') {
      let end = M.length - 1; while (end > i0 && !ccs.some(cc => complete(ser(S.sid, S.p, cc), i0, end))) end--;
      const inC = ccs.filter(cc => complete(ser(S.sid, S.p, cc), i0, end)), out = ccs.filter(cc => !inC.includes(cc)), n = end - i0 + 1;
      paintJ(card, lb.slice(0, n), inC.map(cc => ({label: NAME[cc], type: 'bar', data: vals(cc).slice(0, n), q: qs(cc).slice(0, n), color: COL[cc], dig: S.dg})), {stacked: true, zero: true, yTitle: S.unit, unit: S.unit, digits: S.dg, animOff: true});
      note = `Chỉ xếp nước đủ mọi tháng ${LBm(M[i0])}–${LBm(M[end])}${out.length ? `; không xếp: ${out.map(cc => label(cc, ser(S.sid, S.p, cc))).join(', ')}` : ''}. Tổng cột không phải tổng thế giới. ` + note;
    } else if (v === 'yoy') {
      paintJ(card, lb, ccs.map(cc => ({label: label(cc, ser(S.sid, S.p, cc)), data: yoyArr(ser(S.sid, S.p, cc).v).slice(i0), q: qs(cc), color: COL[cc], pr: 0, dig: 1, unit: '%'})), {yTitle: '% so cùng kỳ', unit: '%', digits: 1, animOff: true});
      note = 'YoY = tháng so với cùng tháng năm trước. ' + note;
    } else {
      paintJ(card, lb, ccs.map(cc => ({label: label(cc, ser(S.sid, S.p, cc)), data: vals(cc), q: qs(cc), color: COL[cc], pr: 0, dig: S.dg})), {yTitle: S.unit, unit: S.unit, digits: S.dg, zero: true, animOff: true});
    }
    setNote(card, note);
    setSub(card, latestLine(S.sid, S.p, ccs, S.k, S.dg, S.unit));
  }
  paint();
}

/* ===== 3.6 Nhu cầu sản phẩm dầu theo quốc gia (đề xuất: Dầu thô toàn cầu › Nhu cầu) ===== */
function demand() {
  const card = mkCard('chJdDemand', {title: 'Nhu cầu sản phẩm dầu theo quốc gia (định nghĩa JODI)', h: 340, badge: 'JODI Oil',
    note: '', src: SRC_OIL + ' · sản phẩm / TOTDEMO / KBD · ' + link(J.source.manual_url, 'JODI Oil Manual (định nghĩa Demand)')});
  const CC = ['US', 'CN', 'IN', 'JP', 'KR', 'ID', 'TH', 'PH', 'BN'].filter(cc => has('demand', 'TOTPRODS', cc));
  const ctl = controls(card, [
    {g: 'c', label: 'Nước', def: 'CN', opts: CC.map(cc => [cc, NAME[cc]])},
    {g: 'p', label: 'Sản phẩm', def: 'TOTPRODS', opts: ['TOTPRODS', 'GASOLINE', 'GASDIES', 'JETKERO', 'RESFUEL', 'LPG', 'NAPHTHA'].map(p => [p, PROD[p]])},
    {g: 'v', label: 'Dạng xem', def: 'abs', opts: [['abs', 'Tuyệt đối'], ['yoy', 'YoY'], ['season', 'Mùa vụ'], ['mix', 'Cơ cấu sản phẩm']]},
    {g: 'f', label: 'Từ', def: '2019', opts: [['2015', '2015'], ['2019', '2019'], ['2023', '2023']]}], () => paint());
  const DEF = 'Demand của JODI = giao/bán cho thị trường nội địa + nhiên liệu dùng trong nhà máy lọc dầu + nhiên liệu tàu biển và máy bay quốc tế (bunker); không phải tiêu dùng cuối cùng của hộ gia đình và doanh nghiệp. Một số nước chỉ báo cáo bán nội địa. Trung Quốc tính cầu biểu kiến từ sản xuất, xuất nhập khẩu. Đông Nam Á có số: Indonesia, Thái Lan, Philippines, Brunei (Việt Nam, Malaysia, Singapore không công bố).';
  function paint() {
    const cc = ctl.get('c'), p = ctl.get('p'), v = ctl.get('v'), i0 = fromIdx(ctl.get('f')), lb = M.slice(i0).map(LBm), s = ser('demand', p, cc);
    ['TOTPRODS', 'GASOLINE', 'GASDIES', 'JETKERO', 'RESFUEL', 'LPG', 'NAPHTHA'].forEach(x => ctl.disable('p', x, !has('demand', x, cc) || v === 'mix'));
    if (v === 'mix') {
      const ps = ['GASOLINE', 'GASDIES', 'JETKERO', 'RESFUEL', 'LPG', 'NAPHTHA'].filter(x => has('demand', x, cc));
      const ds = ps.map(x => ({label: PROD[x], type: 'bar', data: ser('demand', x, cc).v.slice(i0), q: [...ser('demand', x, cc).q.slice(i0)], color: PCOL[x], dig: 0}));
      const t = ser('demand', 'TOTPRODS', cc); ds.push({label: 'Tổng sản phẩm (gồm sản phẩm khác)', data: t.v.slice(i0), q: [...t.q.slice(i0)], color: '#B8962E', w: 2, pr: 0, dig: 0, order: 0});
      paintJ(card, lb, ds, {stacked: true, zero: true, yTitle: 'nghìn thùng/ngày', unit: 'nghìn thùng/ngày', digits: 0, animOff: true});
      setNote(card, 'Cột chồng sáu nhóm sản phẩm; phần chênh với đường tổng là sản phẩm khác (dầu hỏa thường, bitum, coke, dầu nhờn, dầu thô đốt trực tiếp...). Jet là một phần của nhóm dầu hỏa. ' + DEF);
      setSub(card, `${NAME[cc]} · nghìn thùng/ngày · mới nhất ${LBm(t.last)}: tổng ${nf(t.v[M.indexOf(t.last)], 0)}`);
      return;
    }
    if (!s) { setSub(card, `${NAME[cc]} không công bố ${PROD[p]}`); return; }
    if (v === 'season') {
      const y1 = +s.last.slice(0, 4), yrs = [y1 - 4, y1 - 3, y1 - 2, y1 - 1, y1], blues = ['#D9DEF4', '#B3BDE8', '#8997D6', '#4354B7', '#C0504D'];
      const at = (y, m) => M.indexOf(`${y}-${String(m + 1).padStart(2, '0')}`);
      paintJ(card, ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'], yrs.map((y, j) => ({label: String(y), color: blues[j], w: j === 4 ? 3 : 2, pr: 2, dig: 0,
        data: Array.from({length: 12}, (_, m) => { const i = at(y, m); return i < 0 ? null : s.v[i]; }), q: Array.from({length: 12}, (_, m) => { const i = at(y, m); return i < 0 ? '.' : s.q[i]; })})), {yTitle: 'nghìn thùng/ngày', unit: 'nghìn thùng/ngày', digits: 0, noSkip: true});
      setNote(card, `Mùa vụ: cùng tháng qua 5 năm (năm ${y1} màu đỏ). ` + DEF);
    } else if (v === 'yoy') {
      paintJ(card, lb, [{label: `${PROD[p]} · YoY`, data: yoyArr(s.v).slice(i0), q: [...s.q.slice(i0)], type: 'bar', color: '#2938A8', colors: yoyArr(s.v).slice(i0).map(x => x == null ? '#ccc' : x >= 0 ? '#2E8B6E' : '#C0504D'), dig: 1, unit: '%'}], {yTitle: '% so cùng kỳ', unit: '%', digits: 1});
      setNote(card, 'YoY = tháng so với cùng tháng năm trước. ' + DEF);
    } else {
      const r12 = s.v.map((_, i) => { if (i < 11) return null; const w = s.v.slice(i - 11, i + 1); return w.every(x => x != null) ? +(w.reduce((a, b) => a + b, 0) / 12).toFixed(1) : null; }).slice(i0);
      paintJ(card, lb, [{label: PROD[p], data: s.v.slice(i0), q: [...s.q.slice(i0)], type: 'bar', color: '#2938A8', dig: 0}, {label: 'Bình quân 12 tháng', data: r12, color: '#B8962E', w: 2, pr: 0, dig: 0}], {yTitle: 'nghìn thùng/ngày', unit: 'nghìn thùng/ngày', digits: 0, zero: true});
      setNote(card, 'Bình quân 12 tháng chỉ tính khi đủ 12 tháng có số. ' + DEF);
    }
    const i = M.indexOf(s.last), a = s.v[i - 12];
    setSub(card, `${NAME[cc]} · ${PROD[p]} · ${LBm(s.last)}: ${nf(s.v[i], 0)} nghìn thùng/ngày${a ? ` (${s.v[i] >= a ? '+' : ''}${nf((s.v[i] / a - 1) * 100, 1)}% so cùng kỳ)` : ''}${s.q[i] === '3' ? ' · mã JODI 3' : ''}`);
  }
  paint();
}

/* ===== 3.11 Tồn kho dầu các nước lớn (đề xuất: Dầu thô toàn cầu › Tồn kho) ===== */
function stocks() {
  const card = mkCard('chJdStocks', {title: 'Tồn kho dầu thô và sản phẩm cuối tháng tại các nước lớn', h: 340, badge: 'JODI Oil',
    note: '', src: SRC_OIL + ' · CRUDEOIL, TOTPRODS / CLOSTLV / KBBL · ' + link(J.source.manual_url, 'JODI Oil Manual (định nghĩa Closing stocks)')});
  const ctl = controls(card, [
    {g: 's', label: 'Loại', def: 'crude_stock', opts: [['crude_stock', 'Dầu thô'], ['prod_stock', 'Tổng sản phẩm']]},
    {g: 'c', label: 'Nước', def: 'JP', opts: ['JP', 'KR', 'IN', 'US', 'DE', 'FR', 'SA', 'TW', 'TH'].map(cc => [cc, NAME[cc]])},
    {g: 'v', label: 'Dạng xem', def: 'abs', opts: [['abs', 'Mức tồn kho'], ['chg', 'Thay đổi so cùng kỳ'], ['season', 'Mùa vụ']]},
    {g: 'f', label: 'Từ', def: '2019', opts: [['2015', '2015'], ['2019', '2019'], ['2023', '2023']]}], () => paint());
  const DEF = 'Closing stocks của JODI: tồn kho đầu nguồn cuối tháng trên lãnh thổ quốc gia, gồm kho của nhà nhập khẩu, nhà máy lọc dầu, tổ chức dự trữ và chính phủ; không tách tồn kho thương mại và dự trữ chính phủ, một số nước chỉ báo cáo một phần. Không cùng phạm vi với tồn kho dầu thô thương mại Mỹ của EIA (chart tồn kho Mỹ ở trên); Mỹ trong JODI gồm cả SPR. Trung Quốc không công bố tồn kho.';
  function paint() {
    const sid = ctl.get('s'), p = sid === 'crude_stock' ? 'CRUDEOIL' : 'TOTPRODS', cc = ctl.get('c'), v = ctl.get('v'), i0 = fromIdx(ctl.get('f')), s = ser(sid, p, cc), lb = M.slice(i0).map(LBm);
    if (!s) { setSub(card, `${NAME[cc]} không công bố`); return; }
    const mb = s.v.map(x => x == null ? null : +(x / 1000).toFixed(2));
    if (v === 'season') {
      const y1 = +s.last.slice(0, 4), yrs = [y1 - 4, y1 - 3, y1 - 2, y1 - 1, y1], blues = ['#D9DEF4', '#B3BDE8', '#8997D6', '#4354B7', '#C0504D'], at = (y, m) => M.indexOf(`${y}-${String(m + 1).padStart(2, '0')}`);
      paintJ(card, ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'], yrs.map((y, j) => ({label: String(y), color: blues[j], w: j === 4 ? 3 : 2, pr: 2, dig: 1,
        data: Array.from({length: 12}, (_, m) => { const i = at(y, m); return i < 0 ? null : mb[i]; }), q: Array.from({length: 12}, (_, m) => { const i = at(y, m); return i < 0 ? '.' : s.q[i]; })})), {yTitle: 'triệu thùng', unit: 'triệu thùng', digits: 1, noSkip: true});
      setNote(card, `Mùa vụ: tồn kho cuối tháng qua 5 năm (năm ${y1} màu đỏ). ` + DEF);
    } else if (v === 'chg') {
      const d = mb.map((x, i) => i >= 12 && x != null && mb[i - 12] != null ? +(x - mb[i - 12]).toFixed(2) : null).slice(i0);
      paintJ(card, lb, [{label: 'Thay đổi so cùng kỳ', type: 'bar', data: d, q: [...s.q.slice(i0)], color: '#2938A8', colors: d.map(x => x == null ? '#ccc' : x >= 0 ? '#2E8B6E' : '#C0504D'), dig: 1}], {yTitle: 'triệu thùng', unit: 'triệu thùng', digits: 1});
      setNote(card, 'Thay đổi = tồn kho cuối tháng trừ cùng tháng năm trước. ' + DEF);
    } else {
      paintJ(card, lb, [{label: `${NAME[cc]} · ${sid === 'crude_stock' ? 'dầu thô' : 'tổng sản phẩm'}`, data: mb.slice(i0), q: [...s.q.slice(i0)], color: '#2938A8', w: 2, pr: 0, dig: 1}], {yTitle: 'triệu thùng', unit: 'triệu thùng', digits: 1, animOff: true});
      setNote(card, DEF);
    }
    const i = M.indexOf(s.last), a = mb[i - 12];
    setSub(card, `${NAME[cc]} · cuối ${LBm(s.last)}: ${nf(mb[i], 1)} triệu thùng${a != null ? ` (${mb[i] >= a ? '+' : '−'}${nf(Math.abs(mb[i] - a), 1)} so cùng kỳ)` : ''}${s.q[i] === '3' ? ' · mã JODI 3' : ''}`);
  }
  paint();
}

/* ===== 7.9 Nhập khẩu dầu thô theo nước nhập khẩu (đề xuất: Dòng chảy thương mại › Dòng chảy thực tế) ===== */
function crudeImp() {
  const card = mkCard('chJdCrudeImp', {title: 'Nhập khẩu dầu thô của các nước nhập khẩu lớn', h: 340, badge: 'JODI Oil',
    note: '', src: SRC_OIL + ' · CRUDEOIL / TOTIMPSB / KBD'});
  const G = [['asia', 'Châu Á', ['CN', 'IN', 'KR', 'JP', 'TH', 'SG', 'TW']], ['eu', 'Châu Âu', ['DE', 'ES', 'IT', 'NL', 'FR', 'GB']], ['us', 'Mỹ, Canada', ['US', 'CA']], ['asean', 'Đông Nam Á', ['TH', 'SG', 'MY', 'ID', 'PH']]];
  multi(card, {sid: 'crude_imp', prod: 'CRUDEOIL', groups: G, views: [['line', 'Đường'], ['stack', 'Cột chồng'], ['share', 'Tỷ trọng'], ['yoy', 'YoY']],
    scale: 1000, digits: 2, unitLabel: 'triệu thùng/ngày', zero: true,
    note: 'JODI chỉ có tổng nhập khẩu từng nước, không có nước xuất xứ; không suy ra tuyến hàng hải từ số này. Nhập khẩu gồm cả đường ống (Trung Quốc từ Nga, Kazakhstan; Mỹ từ Canada). Ấn Độ thường công bố chậm vài tháng.',
    sub: p => latestLine('crude_imp', p, ['CN', 'IN', 'KR', 'JP'], 1000, 2, 'triệu thùng/ngày')});
}

/* ===== 7.10 Nhập khẩu LNG theo thị trường (đề xuất: Dòng chảy thương mại › Dòng chảy thực tế) ===== */
const EU8 = ['FR', 'ES', 'NL', 'IT', 'GB', 'BE', 'DE', 'PL'];
function euSum() {  // tổng 8 nước châu Âu, chỉ tháng cả 8 nước có số (số tự cộng)
  const ss = EU8.map(cc => ser('lng_imp', 'NATGAS', cc)); if (ss.some(s => !s)) return null;
  const v = M.map((_, i) => ss.every(s => s.v[i] != null) ? +ss.reduce((a, s) => a + s.v[i], 0).toFixed(1) : null);
  const q = M.map((_, i) => { const qs = ss.map(s => s.q[i]); return qs.includes('.') ? '.' : qs.includes('3') ? '3' : qs.includes('2') ? '2' : '1'; }).join('');
  const idx = v.map((x, i) => x != null ? i : -1).filter(i => i >= 0);
  return {v, q, first: M[idx[0]], last: M[idx.at(-1)], n: idx.length};
}
function lngImp() {
  const card = mkCard('chJdLngImp', {title: 'Nhập khẩu LNG theo thị trường tiêu thụ', h: 340, badge: 'JODI Gas',
    note: '', src: SRC_GAS + ' · NATGAS / IMPLNG (tách khỏi khí đường ống IMPPIP) / M3, KTONS'});
  const eu = euSum(); if (eu) J.datasets.lng_imp.series.NATGAS.EU = eu; NAME.EU = 'Châu Âu (8 nước)';
  const ctl = controls(card, [
    {g: 'c', label: 'Nhóm', def: 'm3', opts: [['m3', 'Nhật, Hàn, Trung, Ấn, châu Âu'], ['eu', 'Châu Âu từng nước'], ['t', 'Đông Á, Đông Nam Á (nghìn tấn)']]},
    {g: 'v', label: 'Dạng xem', def: 'line', opts: [['line', 'Đường'], ['share', 'Tỷ trọng'], ['yoy', 'YoY']]},
    {g: 'f', label: 'Từ', def: '2019', opts: [['2015', '2015'], ['2019', '2019'], ['2023', '2023']]}], () => paint());
  const SETS = {m3: {sid: 'lng_imp', ccs: ['JP', 'CN', 'KR', 'IN', 'EU'], k: 1000, dg: 2, unit: 'tỷ m³/tháng'}, eu: {sid: 'lng_imp', ccs: EU8, k: 1000, dg: 2, unit: 'tỷ m³/tháng'},
    t: {sid: 'lng_imp_t', ccs: ['CN', 'TW', 'TH', 'SG', 'MY', 'PH', 'HK'], k: 1000, dg: 2, unit: 'triệu tấn/tháng'}};
  function paint() {
    const S = SETS[ctl.get('c')], v = ctl.get('v'), i0 = fromIdx(ctl.get('f')), ccs = S.ccs.filter(cc => has(S.sid, 'NATGAS', cc)), lb = M.slice(i0).map(LBm);
    const vals = cc => ser(S.sid, 'NATGAS', cc).v.slice(i0).map(x => x == null ? null : +(x / S.k).toFixed(S.dg + 1)), qs = cc => [...ser(S.sid, 'NATGAS', cc).q.slice(i0)];
    let note = 'Đơn vị JODI Gas: M3 = triệu m³ khí (đổi sang tỷ m³), KTONS = nghìn tấn LNG (đổi sang triệu tấn); hai nhóm đơn vị không cộng, không quy đổi. Đài Loan, Thái Lan, Singapore, Philippines chỉ báo cáo theo tấn. Việt Nam không có chuỗi LNG công khai trong JODI. “Châu Âu (8 nước)” = tổng Pháp, Tây Ban Nha, Hà Lan, Italy, Anh, Bỉ, Đức, Ba Lan, chỉ tháng cả 8 nước có số (tự cộng).';
    if (v === 'share') {
      let end = M.length - 1; while (end > i0 && !ccs.some(cc => complete(ser(S.sid, 'NATGAS', cc), i0, end))) end--;
      const inC = ccs.filter(cc => complete(ser(S.sid, 'NATGAS', cc), i0, end)), n = end - i0 + 1;
      const tot = Array.from({length: n}, (_, i) => inC.reduce((a, cc) => a + ser(S.sid, 'NATGAS', cc).v[i0 + i], 0));
      paintJ(card, lb.slice(0, n), inC.map(cc => ({label: NAME[cc], type: 'bar', color: COL[cc], dig: 1, unit: '%', q: qs(cc).slice(0, n), data: ser(S.sid, 'NATGAS', cc).v.slice(i0, end + 1).map((x, i) => tot[i] ? +(x / tot[i] * 100).toFixed(1) : null)})), {stacked: true, zero: true, yTitle: '% tổng nhóm đang xếp', unit: '%', digits: 1, animOff: true});
      const ch = window.Chart.getChart(card.querySelector('canvas')); ch.options.scales.y.max = 100; ch.update('none');
      note = `Tỷ trọng trong tổng các thị trường đang xếp (đủ mọi tháng ${LBm(M[i0])}–${LBm(M[end])}), không phải thị phần thế giới. ` + note;
    } else if (v === 'yoy') {
      paintJ(card, lb, ccs.map(cc => ({label: label(cc, ser(S.sid, 'NATGAS', cc)), data: yoyArr(ser(S.sid, 'NATGAS', cc).v).slice(i0), q: qs(cc), color: COL[cc], pr: 0, dig: 1, unit: '%'})), {yTitle: '% so cùng kỳ', unit: '%', digits: 1, animOff: true});
    } else {
      paintJ(card, lb, ccs.map(cc => ({label: label(cc, ser(S.sid, 'NATGAS', cc)), data: vals(cc), q: qs(cc), color: COL[cc], pr: 0, dig: S.dg, w: cc === 'EU' ? 3 : 2})), {yTitle: S.unit, unit: S.unit, digits: S.dg, zero: true, animOff: true});
    }
    setNote(card, note);
    setSub(card, latestLine(S.sid, 'NATGAS', ccs.filter(c => c !== 'EU'), S.k, S.dg, S.unit));
  }
  paint();
}

/* ===== 7.11 Dịch chuyển nguồn cung (đề xuất: Dòng chảy thương mại › Dòng chảy thực tế) ===== */
function shift() {
  const card = mkCard('chJdShift', {title: 'Dịch chuyển nguồn cung: tỷ trọng các nước xuất khẩu qua hai giai đoạn', h: 340, badge: 'JODI Oil · JODI Gas',
    note: '', src: SRC_OIL + ' · CRUDEOIL / TOTEXPSB · ' + link(J.source.gas.url, 'JODI Gas') + ' · NATGAS / EXPLNG'});
  const ctl = controls(card, [
    {g: 's', label: 'Bộ số', def: 'crude', opts: [['crude', 'Xuất khẩu dầu thô'], ['lng', 'Xuất khẩu LNG']]},
    {g: 'v', label: 'So sánh', def: 'cmp', opts: [['cmp', 'Hai giai đoạn 12 tháng'], ['share', 'Tỷ trọng theo tháng']]},
    {g: 'b', label: 'Giai đoạn gốc', def: '2', opts: [['1', '1 năm trước'], ['2', '2 năm trước'], ['4', '4 năm trước']]}], () => paint());
  const SETS = {crude: {sid: 'crude_exp', p: 'CRUDEOIL', ccs: ['SA', 'US', 'CA', 'BR', 'NO', 'KZ', 'KW', 'NG', 'IQ', 'MX', 'GY'], unit: 'triệu thùng/ngày', k: 1000},
    lng: {sid: 'lng_exp', p: 'NATGAS', ccs: ['US', 'QA', 'AU', 'MY', 'NG', 'DZ', 'TT', 'NO'], unit: 'tỷ m³/tháng', k: 1000}};
  function paint() {
    const S = SETS[ctl.get('s')], v = ctl.get('v'), back = +ctl.get('b'), ccs = S.ccs.filter(cc => has(S.sid, S.p, cc));
    // kỳ cuối = tháng mới nhất mà ≥ 2/3 số nước có số; chỉ giữ nước đủ cả 24 tháng của hai giai đoạn
    let end = M.length - 1; while (end > 0 && ccs.filter(cc => ser(S.sid, S.p, cc).v[end] != null).length < Math.ceil(ccs.length * 2 / 3)) end--;
    const A = [end - 11, end], B = [end - 11 - 12 * back, end - 12 * back];
    const okIn = (cc, [a, b]) => { const s = ser(S.sid, S.p, cc).v; for (let i = a; i <= b; i++) if (s[i] == null) return false; return true; };
    const inC = ccs.filter(cc => okIn(cc, A) && okIn(cc, B)), out = ccs.filter(cc => !inC.includes(cc));
    const avg = (cc, [a, b]) => ser(S.sid, S.p, cc).v.slice(a, b + 1).reduce((x, y) => x + y, 0) / 12;
    const totA = inC.reduce((x, cc) => x + avg(cc, A), 0), totB = inC.reduce((x, cc) => x + avg(cc, B), 0), per = ([a, b]) => `${LBm(M[a])}–${LBm(M[b])}`;
    ctl.disable('b', '1', v === 'share'); ctl.disable('b', '2', v === 'share'); ctl.disable('b', '4', v === 'share');
    if (v === 'cmp') {
      const rows = inC.map(cc => [cc, avg(cc, B) / totB * 100, avg(cc, A) / totA * 100]).sort((x, y) => y[2] - x[2]);
      paintJ(card, rows.map(r => NAME[r[0]]), [{label: per(B), type: 'bar', data: rows.map(r => +r[1].toFixed(1)), color: '#B3BDE8', dig: 1, unit: '%'}, {label: per(A), type: 'bar', data: rows.map(r => +r[2].toFixed(1)), color: '#2938A8', dig: 1, unit: '%'}], {yTitle: '% tổng các nước so sánh', unit: '%', digits: 1, zero: true, noSkip: true});
      setNote(card, `Tỷ trọng = bình quân 12 tháng của từng nước ÷ tổng các nước có đủ 24 tháng ở hai giai đoạn (${inC.length} nước; tổng ${nf(totB / S.k, 2)} → ${nf(totA / S.k, 2)} ${S.unit}), không phải thị phần thế giới.${out.length ? ` Không tính: ${out.map(cc => label(cc, ser(S.sid, S.p, cc))).join(', ')} (thiếu tháng).` : ''} Không có số song phương nên không thể hiện nước nhập khẩu nào đổi nguồn.`);
      setSub(card, `${ctl.get('s') === 'crude' ? 'Xuất khẩu dầu thô' : 'Xuất khẩu LNG'} · ${per(A)} so với ${per(B)} · % trong nhóm nước so sánh`);
    } else {
      const i0 = end - 47, inS = ccs.filter(cc => okIn(cc, [i0, end])), n = end - i0 + 1;
      const tot = Array.from({length: n}, (_, i) => inS.reduce((a, cc) => a + ser(S.sid, S.p, cc).v[i0 + i], 0));
      paintJ(card, M.slice(i0, end + 1).map(LBm), inS.map(cc => ({label: NAME[cc], type: 'bar', color: COL[cc], dig: 1, unit: '%', q: [...ser(S.sid, S.p, cc).q.slice(i0, end + 1)], data: ser(S.sid, S.p, cc).v.slice(i0, end + 1).map((x, i) => +(x / tot[i] * 100).toFixed(1))})), {stacked: true, zero: true, yTitle: '% tổng nhóm', unit: '%', digits: 1, animOff: true});
      const ch = window.Chart.getChart(card.querySelector('canvas')); ch.options.scales.y.max = 100; ch.update('none');
      setNote(card, `Tỷ trọng theo tháng, 48 tháng đến ${LBm(M[end])}, trong tổng các nước có đủ mọi tháng (${inS.map(cc => NAME[cc]).join(', ')}); không phải thị phần thế giới.`);
      setSub(card, `${ctl.get('s') === 'crude' ? 'Xuất khẩu dầu thô' : 'Xuất khẩu LNG'} · % theo tháng · ${LBm(M[i0])}–${LBm(M[end])}`);
    }
  }
  paint();
}

function build() {
  const safe = f => { try { f(); } catch (e) { console.error('[oil-jodi]', f.name, e); } };
  [crudeExp, prodExp, gasTrade, demand, stocks, crudeImp, lngImp, shift].forEach(safe);
  window.dispatchEvent(new Event('oil:jodi'));
}
if (window.SectorBoot) SectorBoot.add(1592, build);
else if (document.readyState === 'complete') setTimeout(build, 1500); else window.addEventListener('load', () => setTimeout(build, 1500));
})();
