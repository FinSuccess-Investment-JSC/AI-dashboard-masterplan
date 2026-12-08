/* Dầu khí › Bức tranh ngành — thương mại dầu khí Việt Nam theo nước và theo sản phẩm (08/12/2026).
   Dữ liệu: window.OIL_TRADE (data/oil-trade.js ← scripts/build_oil_trade.py): Cục Hải quan biểu 2N/2X (tổng) và 5N/5X (theo nước),
   UN Comtrade HS 6 số (Việt Nam báo cáo; mirror do nước xuất khẩu báo cáo — ghi rõ là mirror).
   Dựng thẻ vào vùng chờ #rf-stage (bộ dựng window.RfKit của app/oil-refinery.js); oil-frame.js (PICT) dời thẻ vào câu hỏi của sub-tab.
   Thẻ: #chTrCrudeExp (Thượng nguồn), #chTrLng + #chTrGasImp (Khí & LNG), #chTrCrudeImp (Lọc dầu), #chTrFuelImp (Phân phối), #chTrVolume (Vận tải).
   Không nội suy, không gán 0 cho tháng thiếu; "Chưa tách theo nước" = tổng 2N/2X − tổng các nước trong 5N/5X. */
(() => {
'use strict';
if (!document.querySelector('#chCurve')) return;
const T = window.OIL_TRADE;
function start() {
const K = window.RfKit; if (!K || !T) return;
const {el, nf, link, LB, mkCard, controls, render, setSub, ensureStage} = K;
const PAL = ['#2938A8', '#2BA5A8', '#B8962E', '#861C52', '#6171C5', '#2E8B6E', '#C0504D', '#7C3AED', '#0F766E', '#D98E04'];
const OTHER = '#8A93A8', RESID = '#C9CED9', INK = '#1F2A5C';
const CUS = link(T.meta?.crude_imp?.url, 'Cục Hải quan');
const yr = m => m.slice(0, 4);
const noGap = card => { const ch = window.Chart?.getChart(card.querySelector('canvas')); if (!ch) return; ch.data.datasets.forEach(d => { d.spanGaps = false; }); ch.update('none'); };
const draw = (card, lb, ds, o) => { render(card, lb, ds, o); noGap(card); };
const MIDEAST = new Set(['Kuwait', 'Ả Rập Xê Út', 'UAE', 'Qatar', 'Iraq', 'Oman', 'Iran', 'Bahrain']);

/* Gom tháng → năm: chỉ năm có đủ 12 tháng trong biểu theo nước; năm cuối chưa đủ thì ghi lũy kế T1–Tn. */
function periods(months, freq) {
  if (freq === 'm') return months.map(m => ({k: m, lb: LB.m(m), ms: [m]}));
  const by = new Map(); months.forEach(m => (by.get(yr(m)) || by.set(yr(m), []).get(yr(m))).push(m));
  return [...by].map(([y, ms]) => ({k: y, lb: ms.length === 12 ? y : `${y} (T1–T${+ms.at(-1).slice(5)})`, ms, part: ms.length < 12}))
    .filter((p, i, a) => !p.part || i === a.length - 1);
}
const sumP = (rec, ms, i) => { let s = 0, n = 0; ms.forEach(m => { const x = rec?.[m]?.[i]; if (x != null) { s += x; n++; } }); return n ? s : null; };

/* ---------- Thẻ theo nước (Hải quan 5N/5X) ---------- */
function byCountryCard(id, key, o) {
  const B = T.by_country?.[key], TOT = T.totals?.[key]; if (!B || !TOT) return null;
  const months = B.months.filter(m => TOT[m]); if (months.length < 24) return null;
  const C = B.countries, R = B.residual || {};
  const recent = months.slice(-36);
  const rank = Object.keys(C).map(c => [c, recent.reduce((s, m) => s + (C[c][m]?.[o.qty ? 0 : 1] || 0), 0)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const top = rank.slice(0, o.top || 6).map(x => x[0]);
  const rest = Object.keys(C).filter(c => !top.includes(c));
  const groups = o.groups ? o.groups(Object.keys(C)) : null;
  const card = mkCard(id, {title: o.title, h: 360, badge: o.badge, note: o.note, src: o.src});
  const opts = [['vol', o.qty ? 'Lượng theo nước' : 'Trị giá theo nước'], ['share', 'Tỷ trọng %'], ...(o.qty ? [['price', 'Đơn giá theo nước']] : [])];
  const groupsCtl = [{g: 'v', label: '', def: 'vol', opts}, {g: 'f', label: 'Kỳ', def: 'm', opts: [['m', 'Tháng'], ['y', 'Năm']]}];
  if (groups) groupsCtl.push({g: 'g', label: 'Nhóm', def: 'c', opts: [['c', 'Từng nước'], ['g', o.groupLabel]]});
  const ctl = controls(card, groupsCtl, () => paint());
  const i = o.qty ? 0 : 1, unit = o.qty ? 'nghìn tấn' : 'triệu USD', sc = o.qty ? 1 / 1000 : 1;
  function series(mode) {
    if (mode === 'g') return groups.map((g, j) => ({label: g.label, color: g.color || PAL[j], rec: m => sumP2(g.list, m)}));
    return [...top.map((c, j) => ({label: c, color: PAL[j], rec: m => C[c][m] || null})),
      ...(rest.length ? [{label: 'Nước khác trong biểu', color: OTHER, rec: m => sumP2(rest, m)}] : [])];
  }
  function sumP2(list, m) { let q = 0, v = 0, n = 0; list.forEach(c => { const x = C[c]?.[m]; if (x) { q += x[0] || 0; v += x[1] || 0; n++; } }); return n ? [q, v] : null; }
  function paint() {
    const v = ctl.get('v'), f = ctl.get('f'), mode = groups ? ctl.get('g') : 'c', P = periods(months, f), lb = P.map(p => p.lb);
    const ser = series(mode);
    const val = (s, p) => { let x = 0, n = 0; p.ms.forEach(m => { const r = s.rec(m); if (r && r[i] != null) { x += r[i]; n++; } }); return n ? x : null; };
    const valQV = (s, p) => { let q = 0, vv = 0, n = 0; p.ms.forEach(m => { const r = s.rec(m); if (r && r[0] && r[1] != null) { q += r[0]; vv += r[1]; n++; } }); return n && q ? vv / q * 1e6 : null; };
    const resid = p => sumP(R, p.ms, i), tot = p => sumP(TOT, p.ms, i);
    let ds, opt;
    if (v === 'price') {
      ds = ser.map(s => ({label: s.label, data: P.map(p => valQV(s, p)), color: s.color, unit: 'USD/tấn', dig: 0, pr: f === 'y' ? 3 : 1.5}));
      ds.push({label: 'Bình quân cả nước', data: P.map(p => { const q = sumP(TOT, p.ms, 0), vv = sumP(TOT, p.ms, 1); return q ? vv / q * 1e6 : null; }), color: INK, w: 3, dash: [5, 4], unit: 'USD/tấn', dig: 0, pr: 0});
      opt = {yTitle: 'USD/tấn', digits: 0};
    } else {
      const share = v === 'share';
      const conv = (x, p) => x == null ? null : share ? (tot(p) ? x / tot(p) * 100 : null) : x * sc;
      ds = ser.map(s => ({label: s.label, data: P.map(p => conv(val(s, p), p)), color: s.color, type: 'bar', unit: share ? '%' : unit, dig: share ? 1 : 0}));
      ds.push({label: 'Chưa tách theo nước', data: P.map(p => conv(resid(p), p)), color: RESID, type: 'bar', unit: share ? '%' : unit, dig: share ? 1 : 0});
      if (!share) ds.push({label: 'Tổng cả nước', data: P.map(p => conv(tot(p), p)), color: INK, w: 0, pr: f === 'y' ? 3 : 1.5, unit, dig: 0});
      opt = {stacked: true, zero: true, yTitle: share ? '% tổng cả nước' : unit, digits: share ? 1 : 0};
    }
    draw(card, lb, ds, opt);
    const last = months.at(-1), lt = TOT[last], prev = TOT[(+yr(last) - 1) + last.slice(4)];
    const lead = ser.map(s => [s.label, s.rec(last)?.[i]]).filter(x => x[1]).sort((a, b) => b[1] - a[1])[0];
    setSub(card, `Tháng ${LB.m(last).slice(1)}: ${o.qty ? nf(lt[0] / 1000, 0) + ' nghìn tấn · ' : ''}${nf(lt[1], 0)} triệu USD${prev && prev[i] ? ` · ${o.qty ? 'lượng' : 'trị giá'} ${lt[i] >= prev[i] ? '+' : ''}${nf((lt[i] / prev[i] - 1) * 100, 0)}% so cùng kỳ` : ''}${lead ? ` · lớn nhất: ${lead[0]} ${nf(lead[1] / (lt[i] || 1) * 100, 0)}%` : ''} · ${months.length} tháng có biểu theo nước`);
  }
  paint(); return card;
}

function crudeExport() {
  byCountryCard('chTrCrudeExp', 'crude_exp', {qty: true, top: 6, title: 'Xuất khẩu dầu thô theo nước nhập khẩu', badge: 'Hải quan',
    note: 'Đơn giá = trị giá ÷ lượng xuất khẩu theo nước, bình quân Hải quan (FOB): không phải giá bán dầu của từng mỏ. "Chưa tách theo nước" = tổng biểu 2X − các nước có dòng dầu thô trong biểu 5X.',
    src: `${CUS} · biểu 2X (tổng) và 5X (xuất khẩu theo nước – mặt hàng chủ yếu), bản tốt nhất mỗi tháng · tỷ trọng, đơn giá tự tính`});
}
function crudeImport() {
  byCountryCard('chTrCrudeImp', 'crude_imp', {qty: true, top: 6, title: 'Nhập khẩu dầu thô theo nước xuất xứ', badge: 'Hải quan',
    groupLabel: 'Kuwait · Trung Đông khác · khác',
    groups: cs => [{label: 'Kuwait', list: cs.filter(c => c === 'Kuwait'), color: PAL[0]}, {label: 'Trung Đông khác', list: cs.filter(c => MIDEAST.has(c) && c !== 'Kuwait'), color: PAL[2]}, {label: 'Nước khác trong biểu', list: cs.filter(c => !MIDEAST.has(c)), color: PAL[1]}],
    note: 'Nước xuất xứ theo khai báo Hải quan, không phải cảng trung chuyển. Biểu không ghi doanh nghiệp nhập khẩu: không suy ra nhà máy (Nghi Sơn, Dung Quất) từ nước xuất xứ. Đơn giá theo nước là bình quân CIF, khác loại dầu và điều kiện giao.',
    src: `${CUS} · biểu 2N (tổng) và 5N (nhập khẩu theo nước – mặt hàng chủ yếu) · tỷ trọng, đơn giá tự tính`});
}
function fuelImport() {
  byCountryCard('chTrFuelImp', 'fuel_imp', {qty: true, top: 7, title: 'Nhập khẩu xăng dầu thành phẩm theo nước', badge: 'Hải quan',
    note: 'Nhóm "Xăng dầu các loại" của Hải quan (xăng, diesel, nhiên liệu bay, dầu FO…), biểu không tách chủng loại. Đơn giá theo nước phản ánh cả cơ cấu sản phẩm khác nhau: không so như giá của cùng một sản phẩm.',
    src: `${CUS} · biểu 2N (tổng) và 5N (theo nước) · tỷ trọng, đơn giá tự tính`});
}

/* ---------- Khí đốt hóa lỏng (HS 2711) theo nước + theo sản phẩm (Comtrade) ---------- */
function gasImport() {
  const card = byCountryCard('chTrGasImp', 'gas_imp', {qty: true, top: 7, title: 'Nhập khẩu khí đốt hóa lỏng (HS 2711) theo nước', badge: 'Hải quan',
    note: 'Nhóm "Khí đốt hóa lỏng" của Hải quan là cả HS 2711: gồm LPG (propan, butan) và từ 7/2023 cả LNG (đã đối chiếu: tổng tháng 7/2023 khớp tổng HS 2711 Việt Nam báo cáo UN Comtrade, trong đó 61,9 nghìn tấn LNG). Không đọc chuỗi này là LPG thuần. Tách propan/butan/LNG: xem thẻ LNG nhập khẩu và chế độ "Theo sản phẩm" bên dưới.',
    src: `${CUS} · biểu 2N (tổng) và 5N (theo nước) · tỷ trọng, đơn giá tự tính`});
  if (!card) return;
  // Chế độ theo sản phẩm (Comtrade, Việt Nam báo cáo) trong thẻ riêng nhỏ gọn: cùng câu hỏi nhưng khác nguồn và kỳ → thẻ phụ.
  const V = T.comtrade?.vn_m; if (!V) return;
  const HS = [['271112', 'Propan', PAL[0]], ['271113', 'Butan', PAL[1]], ['271119', 'Khí hóa lỏng khác (LPG hỗn hợp…)', PAL[2]], ['271111', 'LNG', PAL[3]]];
  const tot = (hs, m) => { const p = V[hs]?.['Thế giới']?.[m]; return p || null; };
  const months = [...new Set(HS.flatMap(([h]) => Object.keys(V[h]?.['Thế giới'] || {})))].sort(); if (months.length < 24) return;
  const c2 = mkCard('chTrGasHs', {title: 'Nhập khẩu HS 2711 theo sản phẩm: propan, butan, LNG', h: 330, badge: 'UN Comtrade',
    note: `Việt Nam báo cáo UN Comtrade (nhập khẩu, CIF), HS 6 số; khối lượng tịnh. Comtrade mới có số tháng của Việt Nam đến ${LB.m(months.at(-1)).slice(1)} (công bố ${T.comtrade.vn_avail?.released || '—'}), nên thẻ này chỉ dùng xem cơ cấu, không thay số Hải quan tháng gần đây.`,
    src: `${link(T.comtrade.url, 'UN Comtrade')} · reporter Việt Nam, partner Thế giới, flow M, HS 271111/271112/271113/271119 · đơn giá tự tính`});
  const ctl = controls(c2, [{g: 'v', label: '', def: 'vol', opts: [['vol', 'Lượng'], ['share', 'Tỷ trọng %'], ['price', 'Đơn giá']]}, {g: 'f', label: 'Kỳ', def: 'y', opts: [['m', 'Tháng'], ['y', 'Năm']]}], () => paint());
  function paint() {
    const v = ctl.get('v'), P = periods(months, ctl.get('f'));
    const q = (h, p) => sumP(V[h]?.['Thế giới'], p.ms, 0), val = (h, p) => sumP(V[h]?.['Thế giới'], p.ms, 1);
    const all = p => HS.reduce((s, [h]) => s + (q(h, p) || 0), 0);
    let ds, o;
    if (v === 'price') { ds = HS.map(([h, n, c]) => ({label: n, data: P.map(p => q(h, p) ? val(h, p) / q(h, p) * 1e6 : null), color: c, unit: 'USD/tấn', dig: 0, pr: 2})); o = {yTitle: 'USD/tấn', digits: 0}; }
    else { const sh = v === 'share'; ds = HS.map(([h, n, c]) => ({label: n, data: P.map(p => { const x = q(h, p); return x == null ? null : sh ? x / all(p) * 100 : x / 1000; }), color: c, type: 'bar', unit: sh ? '%' : 'nghìn tấn', dig: sh ? 1 : 0})); o = {stacked: true, zero: true, yTitle: sh ? '%' : 'nghìn tấn', digits: sh ? 1 : 0}; }
    draw(c2, P.map(p => p.lb), ds, o);
    const ly = periods(months, 'y').filter(p => !p.part).at(-1);
    if (ly) setSub(c2, `Năm ${ly.k}: ${HS.map(([h, n]) => `${n.split(' (')[0]} ${nf((q(h, ly) || 0) / 1000, 0)}`).join(' · ')} nghìn tấn`);
  }
  paint();
  void tot;
}

/* ---------- LNG nhập khẩu (HS 271111): Việt Nam báo cáo + mirror nước xuất khẩu ---------- */
function lng() {
  const CT = T.comtrade; if (!CT) return;
  const A = CT.mir_a?.['271111'] || {}, M = CT.mir_m?.['271111'] || {}, V = CT.vn_m?.['271111'] || {};
  const years = [...new Set(Object.values(A).flatMap(r => Object.keys(r)))].sort().filter(y => y >= '2020');  // trước 2023 chỉ có lô nhỏ Trung Quốc báo cáo (2020–2021)
  if (!years.length) return;
  const exps = Object.keys(A).filter(c => years.some(y => A[c][y]?.[0])).sort((a, b) => years.reduce((s, y) => s + (A[b][y]?.[0] || 0), 0) - years.reduce((s, y) => s + (A[a][y]?.[0] || 0), 0));
  const vnY = y => { let q = 0, v = 0, n = 0; Object.entries(V).forEach(([c, r]) => { if (c === 'Thế giới') return; Object.entries(r).forEach(([m, x]) => { if (m.startsWith(y) && x[0]) { q += x[0]; v += x[1]; n++; } }); }); return n ? [q, v] : null; };
  const monthsM = [...new Set(Object.values(M).flatMap(r => Object.keys(r)))].sort();
  const card = mkCard('chTrLng', {title: 'LNG nhập khẩu Việt Nam theo nước xuất khẩu (HS 271111)', h: 340, badge: 'UN Comtrade',
    note: 'Hải quan Việt Nam không công bố riêng LNG (gộp trong "Khí đốt hóa lỏng" HS 2711). Số ở đây là <b>mirror</b>: lượng nước xuất khẩu báo cáo bán sang Việt Nam (FOB), theo nước xuất khẩu báo cáo, không phải cảng trung chuyển. Năm chỉ gồm các nước đã nộp số năm cho Comtrade; năm gần nhất có thể còn thiếu nước. Chế độ "Tháng" chỉ có các nước nộp số tháng (Qatar, Brunei không có tháng từ 2024) nên không cộng thành tổng tháng. EIA (LNG Mỹ sang Việt Nam) chỉ dùng đối chiếu.',
    src: `${link(CT.url, 'UN Comtrade')} · reporter = nước xuất khẩu, partner Việt Nam (704), flow X, HS 271111; Việt Nam báo cáo (flow M) cho 2023 · đơn giá tự tính`});
  const ctl = controls(card, [{g: 'v', label: '', def: 'vol', opts: [['vol', 'Lượng'], ['val', 'Kim ngạch'], ['share', 'Tỷ trọng %'], ['price', 'Đơn giá']]}, {g: 'f', label: 'Kỳ', def: 'y', opts: [['y', 'Năm (mirror)'], ['m', 'Tháng (nước có số tháng)']]}], () => paint());
  function paint() {
    const v = ctl.get('v'), f = ctl.get('f');
    let lb, ds, o;
    if (f === 'y') {
      lb = years.map(y => y);
      const tot = (y, i) => exps.reduce((s, c) => s + (A[c][y]?.[i] || 0), 0);
      if (v === 'price') { ds = exps.map((c, j) => ({label: c, data: years.map(y => A[c][y]?.[0] ? A[c][y][1] / A[c][y][0] * 1e6 : null), color: PAL[j % PAL.length], unit: 'USD/tấn', dig: 0, pr: 4})); o = {yTitle: 'USD/tấn (FOB)', digits: 0}; }
      else {
        const i = v === 'val' ? 1 : 0, sh = v === 'share', sc = i ? 1 : 1 / 1000;
        ds = exps.map((c, j) => ({label: c, data: years.map(y => { const x = A[c][y]?.[i]; return x == null ? null : sh ? x / tot(y, 0 + (i ? 1 : 0)) * 100 : x * sc; }), color: PAL[j % PAL.length], type: 'bar', unit: sh ? '%' : i ? 'triệu USD' : 'nghìn tấn', dig: sh ? 1 : 0}));
        if (!sh) ds.push({label: 'Việt Nam báo cáo (nhập khẩu, CIF)', data: years.map(y => { const x = vnY(y); return x ? x[i] * sc : null; }), color: INK, w: 0, pr: 5, unit: i ? 'triệu USD' : 'nghìn tấn', dig: 0});
        o = {stacked: true, zero: true, yTitle: sh ? '%' : i ? 'triệu USD' : 'nghìn tấn', digits: sh ? 1 : 0};
      }
    } else {
      lb = monthsM.map(m => LB.m(m));
      const cs = Object.keys(M).filter(c => monthsM.some(m => M[c][m]?.[0]));
      if (v === 'price') { ds = cs.map((c, j) => ({label: c, data: monthsM.map(m => M[c][m]?.[0] ? M[c][m][1] / M[c][m][0] * 1e6 : null), color: PAL[(exps.indexOf(c) + PAL.length) % PAL.length] || PAL[j], unit: 'USD/tấn', dig: 0, pr: 3})); o = {yTitle: 'USD/tấn (FOB)', digits: 0}; }
      else { const i = v === 'val' ? 1 : 0; ds = cs.map((c, j) => ({label: c, data: monthsM.map(m => { const x = M[c][m]?.[i]; return x == null ? null : i ? x : x / 1000; }), color: PAL[(exps.indexOf(c) + PAL.length) % PAL.length] || PAL[j], type: 'bar', unit: i ? 'triệu USD' : 'nghìn tấn', dig: 0})); o = {stacked: true, zero: true, yTitle: i ? 'triệu USD' : 'nghìn tấn', digits: 0}; }
      ctl.disable('v', 'share', true);
    }
    if (f === 'y') ctl.disable('v', 'share', false);
    if (f === 'm' && v === 'share') { ctl.set('v', 'vol'); return paint(); }
    draw(card, lb, ds, o);
    const ly = years.at(-1), q = exps.reduce((s, c) => s + (A[c][ly]?.[0] || 0), 0), n = exps.filter(c => A[c][ly]?.[0]).length;
    const nm = monthsM.filter(m => Object.values(M).some(r => r[m]?.[0])).length;
    const miss = exps.filter(c => A[c][years.at(-2)]?.[0] && !A[c][ly]?.[0]);
    setSub(card, `Năm ${ly} (mirror): ${nf(q / 1000, 0)} nghìn tấn từ ${n} nước báo cáo${miss.length ? ` (chưa có số năm ${ly} của ${miss.join(', ')})` : ''} · ${nm} tháng có lô LNG ghi nhận ở các nước báo cáo số tháng (${monthsM.length ? LB.m(monthsM[0]).slice(1) + '–' + LB.m(monthsM.at(-1)).slice(1) : '—'})`);
  }
  paint();
}

/* ---------- 6.4 Khối lượng thương mại dầu khí (tấn) ---------- */
function volume() {
  const TT = T.totals; if (!TT) return;
  const G = [['crude_imp', 'Nhập khẩu dầu thô', '#6E8CA0'], ['crude_exp', 'Xuất khẩu dầu thô', '#B8962E'], ['fuel_imp', 'Nhập khẩu xăng dầu', '#2938A8'], ['fuel_exp', 'Xuất khẩu xăng dầu', '#6171C5'], ['gas_imp', 'Nhập khẩu khí đốt hóa lỏng (LPG + LNG)', '#2BA5A8']];
  const months = Object.keys(TT.crude_imp || {}).filter(m => G.every(([k]) => TT[k]?.[m]?.[0] != null)).sort();
  if (months.length < 24) return;
  const card = mkCard('chTrVolume', {title: 'Khối lượng thương mại dầu khí liên quan Việt Nam', h: 350, badge: 'Hải quan',
    note: 'Cộng lượng (tấn) của 5 nhóm hàng Hải quan không chồng lấn: dầu thô (HS 2709) nhập/xuất, "Xăng dầu các loại" nhập/xuất, "Khí đốt hóa lỏng" (HS 2711, gồm LPG và LNG) nhập. Đây là khối lượng thương mại tạo nhu cầu vận tải, <b>không phải sản lượng vận tải của PVT</b> (PVT chở cả hàng nội địa và tuyến nước ngoài). Chỉ vẽ tháng có đủ 5 nhóm.',
    src: `${CUS} · biểu 2N/2X hằng tháng (bot dùng chung; tháng bot không đọc được thì đọc lại cùng biểu bằng pdfplumber) · YoY, lũy kế tự tính`});
  const ctl = controls(card, [{g: 'v', label: '', def: 'm', opts: [['m', 'Theo tháng'], ['yoy', 'Tăng trưởng YoY'], ['ytd', 'Lũy kế năm']]}], () => paint());
  const q = (k, m) => TT[k]?.[m]?.[0] ?? null, prev = m => (+yr(m) - 1) + m.slice(4);
  function paint() {
    const v = ctl.get('v'); let lb, ds, o;
    if (v === 'm') { lb = months.map(LB.m); ds = G.map(([k, n, c]) => ({label: n, data: months.map(m => q(k, m) / 1e6), color: c, type: 'bar', unit: 'triệu tấn', dig: 2})); ds.push({label: 'Tổng', data: months.map(m => G.reduce((s, [k]) => s + q(k, m), 0) / 1e6), color: INK, w: 0, pr: 1.5, unit: 'triệu tấn', dig: 2}); o = {stacked: true, zero: true, yTitle: 'triệu tấn', digits: 1}; }
    else if (v === 'yoy') { const ms = months.filter(m => months.includes(prev(m))); lb = ms.map(LB.m); const tot = m => G.reduce((s, [k]) => s + q(k, m), 0);
      ds = [{label: 'Tổng · YoY', data: ms.map(m => (tot(m) / tot(prev(m)) - 1) * 100), color: INK, type: 'bar', unit: '%', dig: 1}]; o = {yTitle: '% so cùng kỳ', digits: 1}; }
    else { const ys = [...new Set(months.map(yr))]; const lastM = +months.at(-1).slice(5);
      const ytd = (k, y) => { let s = 0; for (let i = 1; i <= lastM; i++) { const x = q(k, `${y}-${String(i).padStart(2, '0')}`); if (x == null) return null; s += x; } return s; };
      lb = ys.map(y => `${y} (T1–T${lastM})`); ds = G.map(([k, n, c]) => ({label: n, data: ys.map(y => { const x = ytd(k, y); return x == null ? null : x / 1e6; }), color: c, type: 'bar', unit: 'triệu tấn', dig: 2})); o = {stacked: true, zero: true, yTitle: 'triệu tấn', digits: 1}; }
    draw(card, lb, ds, o);
    const last = months.at(-1), t = G.reduce((s, [k]) => s + q(k, last), 0), p = months.includes(prev(last)) ? G.reduce((s, [k]) => s + q(k, prev(last)), 0) : null;
    setSub(card, `Tháng ${LB.m(last).slice(1)}: ${nf(t / 1e6, 2)} triệu tấn${p ? ` (${t >= p ? '+' : ''}${nf((t / p - 1) * 100, 1)}% so cùng kỳ)` : ''} · ${months.length} tháng đủ 5 nhóm`);
  }
  paint();
}

function build() {
  ensureStage();
  const safe = f => { try { f(); } catch (e) { console.error('[oil-trade]', f.name, e); } };
  [crudeExport, crudeImport, fuelImport, gasImport, lng, volume].forEach(safe);
  window.dispatchEvent(new Event('oil:trade'));
}
build();
}
// Chạy sau oil-refinery.js (1590, tạo RfKit) và trước khi oil-frame.js dựng PICT.
if (window.SectorBoot) SectorBoot.add(1592, start);
else if (document.readyState === 'complete') setTimeout(start, 1600); else window.addEventListener('load', () => setTimeout(start, 1600));
})();
