/* Dầu khí › Bức tranh ngành › 02 Khí & LNG — khí nội địa, benchmark giá khí/LNG, nhập khẩu khí hóa lỏng (08/12/2026).
   Dựng thẻ vào vùng chờ #rf-stage (window.RfKit của app/oil-refinery.js); oil-frame.js (PICT 'gas') dời vào câu hỏi đánh số.
   Dữ liệu: data/oil-gas.js (window.OIL_GAS: World Bank Pink Sheet tháng, PM3 CAA theo quý của Hibiscus, số năm PV GAS — scripts/build_oil_gas.py),
   JKM/Henry Hub ngày (SECTOR_DAILY), Hải quan nhóm "khí đốt hóa lỏng" (OIL_PUBLIC). Chỉ đọc, không sửa nguồn của module khác.
   Không nội suy, không forward-fill, kỳ thiếu để trống (spanGaps false), không dự báo. */
(() => {
'use strict';
const K = window.RfKit; if (!K || !document.querySelector('#chCurve')) return;
const {el, nf, link, vnd, LB, PK, agg, mkCard, controls, render, setSub} = K;
const OG = window.OIL_GAS || {}, SD = window.SECTOR_DAILY?.sources || {}, P = window.OIL_PUBLIC;
const COL = {dom: '#2938A8', lng: '#2BA5A8', jkm: '#2938A8', hh: '#D4A72C', ttf: '#861C52', jp: '#2BA5A8', lpg: '#59C5C8', ink: '#1F2A5C', up: '#2E8B6E', dn: '#C0504D', plan: '#AEB6D6'};
const yoy = (a, b) => a == null || b == null || !b ? null : +((a / b - 1) * 100).toFixed(1);
const signCols = (data, c) => data.map(x => x == null || x >= 0 ? c + 'D9' : COL.dn + 'D9');
// render() của RfKit nối qua kỳ thiếu; chart của mục này để trống kỳ thiếu (DASHBOARD_WORKFLOW: không nối qua khoảng trống).
function paintNoGap(card, labels, ds, o) { render(card, labels, ds, o); const ch = window.Chart?.getChart(card.querySelector('canvas')); if (ch) { ch.data.datasets.forEach(d => { d.spanGaps = false; }); ch.update('none'); } }
const qLab = k => `Q${k.slice(-1)}/${k.slice(2, 4)}`;  // 2024Q3 → Q3/24

/* ================= A. KHÍ NỘI ĐỊA ================= */
// 2.1 + 2.3 + 2.9: khí ẩm nội địa vào bờ và LNG nhập khẩu (PV GAS, năm): hai chuỗi độc lập, khác khâu → không cộng, không tính tỷ trọng.
function chartLanded() {
  const S = OG.pvgas; if (!S?.wet_gas_landed) return;
  const W = S.wet_gas_landed, L = S.lng_imported;
  const card = mkCard('chGasLanded', {title: 'Khí ẩm nội địa vào bờ và LNG nhập khẩu của PV GAS', h: 320, badge: 'Năm',
    note: 'Hai khâu khác nhau của chuỗi khí nên vẽ cạnh nhau, không cộng: khí ẩm là khí khai thác trong nước đã thu gom và tiếp nhận vào bờ (trước khi xử lý thành khí khô, LPG, condensate); LNG là lượng nhập qua kho Thị Vải, chưa phải lượng tái hóa giao khách hàng. Không tính tỷ trọng LNG trong tổng nguồn cung vì chưa có số tái hóa, xuất kho và tồn kho cùng phạm vi. Kế hoạch 2026 là chỉ tiêu ĐHĐCĐ, mặc định ẩn. Đối chiếu: BCTN GAS 2022 ghi khí ẩm tiếp nhận gần 8 tỷ m³ (khớp 7.994 triệu m³); Petrovietnam công bố 35,21 tỷ m³ khí về bờ 2021–2025 (phạm vi toàn ngành; tổng 5 năm của chuỗi PV GAS là 35,11 tỷ m³), hai số không thay thế cho nhau.',
    src: link(W.source_url, 'PV GAS · Kết quả năm và tài liệu ĐHĐCĐ') + '; ' + link(W.check_urls[0], 'BCTN GAS 2022') + '; ' + link(W.check_urls[1], 'Petrovietnam · Khí về bờ 2021–2025')});
  const ctl = controls(card, [{g: 'v', label: 'Dạng xem', def: 'abs', opts: [['abs', 'Sản lượng'], ['yoy', 'Tăng trưởng YoY']]}, {g: 'p', label: 'Kế hoạch 2026', def: 'off', opts: [['off', 'Ẩn'], ['on', 'Hiện']]}], () => paint());
  const map = s => new Map(s.points.map(p => [p[0], {v: p[1], st: p[2]}]));
  const mw = map(W), ml = map(L);
  function paint() {
    const v = ctl.get('v'), plan = ctl.get('p') === 'on' && v === 'abs';
    ctl.disable('p', 'on', v !== 'abs');
    const yrs = [...new Set([...mw.keys(), ...ml.keys()])].sort().filter(y => plan || [mw.get(y), ml.get(y)].some(x => x && x.st === 'reported'));
    const val = (m, y) => { const x = m.get(y); return !x || (x.st === 'plan' && !plan) ? null : x.v; };
    const rep = (m, y) => { const x = m.get(y); return x && x.st === 'reported' ? x.v : null; };
    const lab = yrs.map(y => [mw.get(y), ml.get(y)].some(x => x && x.st === 'plan') ? y + ' KH' : y);
    let ds;
    if (v === 'abs') ds = [[W, mw, COL.dom], [L, ml, COL.lng]].map(([s, m, c]) => { const d = yrs.map(y => val(m, y)); return {label: s.name.replace(' (PV GAS)', ''), data: d, type: 'bar', color: c, colors: yrs.map(y => m.get(y)?.st === 'plan' ? c + '55' : c + 'D9'), unit: 'triệu m³', dig: 0}; });
    else ds = [[W, mw, COL.dom], [L, ml, COL.lng]].map(([s, m, c]) => { const d = yrs.map((y, i) => i ? yoy(rep(m, y), rep(m, String(+y - 1))) : null); return {label: s.name.replace(' (PV GAS)', '') + ' · YoY', data: d, type: 'bar', color: c, colors: signCols(d, c), unit: '%', dig: 1}; });
    paintNoGap(card, lab, ds, {yTitle: v === 'abs' ? 'triệu m³' : '% so năm trước', zero: true, digits: 0, noSkip: true});
    const ly = W.last, a = rep(mw, ly), b = rep(mw, String(+ly - 1)), la = rep(ml, L.last), lb = rep(ml, String(+L.last - 1));
    setSub(card, `triệu m³/năm · ${ly}: khí ẩm vào bờ ${nf(a, 0)} (${nf(yoy(a, b), 1)}% so ${+ly - 1}), LNG nhập ${nf(la, 0)} (${lb ? (yoy(la, lb) >= 0 ? '+' : '') + nf(yoy(la, lb), 1) + '%' : 'chưa có kỳ gốc'})`);
  }
  paint();
}

// 2.2 + 2.3: PM3 CAA theo quý (Hibiscus) — nguồn khí riêng duy nhất có chuỗi quý công khai; cấp toàn mỏ, gồm cả phần giao Malaysia.
function chartPm3() {
  const S = OG.pm3; if (!S?.records?.length) return;
  const recs = S.records, ks = recs.map(r => r.period.replace('-', '')), by = new Map(recs.map((r, i) => [ks[i], r]));
  const card = mkCard('chGasPm3', {title: 'PM3 CAA: lưu lượng khí xuất bán theo quý', h: 320, badge: 'Quý',
    note: 'Mỏ PM3 CAA nằm ở vùng thỏa thuận thương mại Malaysia – Việt Nam; khí xuất bán đi cả Malaysia và Việt Nam (đường ống PM3 – Cà Mau, cấp cho cụm Khí – Điện – Đạm Cà Mau). Số là lưu lượng toàn mỏ (100% hợp đồng), Hibiscus không công bố phần chia cho từng nước, nên không phải lượng khí Tây Nam Bộ nhận. Đơn vị gốc boe/ngày, không quy đổi sang m³. Bình quân 4 quý chỉ tính khi đủ 4 quý liên tiếp. Năm tài chính Hibiscus kết thúc 30/06, đã quy về quý dương lịch.',
    src: link(S.source_url, 'Hibiscus Petroleum · Corporate Business Update')});
  const ctl = controls(card, [{g: 'v', label: 'Chỉ tiêu', def: 'rate', opts: [['rate', 'Lưu lượng xuất bán'], ['yoy', 'Tăng trưởng YoY'], ['price', 'Giá khí thực hiện']]}], () => paint());
  const prevQ = k => (+k.slice(0, 4) - 1) + k.slice(4);
  function paint() {
    const v = ctl.get('v'), lab = ks.map(qLab), g = k => by.get(k)?.gross_gas_export_rate ?? null;
    let ds, o;
    if (v === 'rate') {
      const r4 = ks.map((k, i) => i >= 3 && ks.slice(i - 3, i + 1).every((x, j, a) => g(x) != null && (!j || +x.slice(0, 4) * 4 + +x.slice(-1) - (+a[j - 1].slice(0, 4) * 4 + +a[j - 1].slice(-1)) === 1)) ? Math.round(ks.slice(i - 3, i + 1).reduce((s, x) => s + g(x), 0) / 4) : null);
      ds = [{label: 'Lưu lượng khí xuất bán toàn mỏ', data: ks.map(g), type: 'bar', color: COL.dom, unit: 'boe/ngày', dig: 0}, {label: 'Bình quân 4 quý', data: r4, color: COL.ink, w: 2.5, pr: 0, unit: 'boe/ngày', dig: 0}];
      o = {yTitle: 'boe/ngày', zero: true, digits: 0};
    } else if (v === 'yoy') {
      const d = ks.map(k => yoy(g(k), g(prevQ(k)))); ds = [{label: 'Lưu lượng xuất bán · YoY', data: d, type: 'bar', color: COL.dom, colors: signCols(d, COL.dom), unit: '%', dig: 1}]; o = {yTitle: '% so cùng quý', digits: 1};
    } else { ds = [{label: 'Giá khí thực hiện bình quân (Hibiscus)', data: ks.map(k => by.get(k)?.realised_gas_price ?? null), color: COL.hh, w: 2.5, pr: 3, unit: 'USD/nghìn ft³', dig: 2}]; o = {yTitle: 'USD/nghìn ft³ (Mscf)', zero: true, digits: 1}; }
    paintNoGap(card, lab, ds, o);
    const k = ks.at(-1), a = g(k), b = g(prevQ(k));
    setSub(card, `${qLab(k)}: ${nf(a, 0)} boe/ngày${b ? ` (${a >= b ? '+' : ''}${nf(yoy(a, b), 1)}% so cùng quý)` : ''} · lưu lượng toàn mỏ, gồm khí giao Malaysia và Việt Nam · giá thực hiện ${nf(by.get(k)?.realised_gas_price, 2)} USD/Mscf`);
  }
  paint();
}

/* ================= B. LNG ================= */
// 2.4: benchmark giá khí và LNG (USD/MMBtu). JKM giữ đúng tên JKM; LNG Nhật của World Bank là giá nhập khẩu bình quân, tên riêng.
function chartBench() {
  const live = SD.lng_jkm?.records || [], hh = SD.henry_hub?.records || [];
  const cut = live[0]?.date || '9999', jkm = [...(SD.lng_jkm_history?.records || []).filter(r => r.date < cut), ...live];
  if (!jkm.length || !hh.length) return;
  const wb = OG.wb?.series || {}, wbMap = s => s ? new Map(s.points.map(([m, v]) => [m, v])) : new Map();
  const TTF = wbMap(wb.ttf), JP = wbMap(wb.lng_japan);
  const wk = d => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); return t.toISOString().slice(0, 10); };
  const PKW = {w: wk, m: PK.m, q: PK.q};
  const avg = (recs, f) => { const m = new Map(); recs.forEach(r => { if (r.value == null) return; const k = PKW[f](r.date); const a = m.get(k) || [0, 0]; a[0] += r.value; a[1]++; m.set(k, a); }); return new Map([...m].map(([k, [s, n]]) => [k, s / n])); };
  const qOfMonths = mm => { const out = new Map(), cnt = new Map(); mm.forEach((v, k) => { const q = PK.q(k + '-01'); out.set(q, (out.get(q) || 0) + v); cnt.set(q, (cnt.get(q) || 0) + 1); }); return new Map([...out].filter(([q]) => cnt.get(q) === 3).map(([q, s]) => [q, s / 3])); };
  const card = mkCard('chGasBench', {title: 'Giá LNG châu Á và các benchmark khí', h: 340, badge: 'USD/MMBtu',
    note: 'JKM là giá LNG giao Nhật – Hàn theo phương pháp Platts (hợp đồng tương lai); Henry Hub là giá khí giao ngay tại Mỹ; TTF là giá khí châu Âu; LNG Nhật Bản (World Bank) là giá LNG nhập khẩu bình quân của Nhật, phần lớn theo hợp đồng dài hạn gắn giá dầu, không phải JKM. Chênh JKM − Henry Hub không phải lợi nhuận xuất khẩu LNG Mỹ vì chưa trừ chi phí hóa lỏng, vận chuyển, tổn thất và tái hóa. Tuần: chỉ JKM và Henry Hub (hai chuỗi ngày); TTF và LNG Nhật có số tháng. Quý chỉ tính khi đủ 3 tháng. JKM dùng dữ liệu biểu đồ công khai của ICE từ 12/2024 (một hợp đồng cố định JKM Platts kỳ hạn tháng 2/2027, không phải chuỗi liên tục; ICE là sàn niêm yết nên được ưu tiên khi có số), đoạn trước là hợp đồng JKM=F liên tục trên Yahoo Finance (không chính thức). Hai đoạn khác định nghĩa hợp đồng nên có bước nhảy tại điểm nối; số Yahoo trong giai đoạn trùng vẫn nằm trong dữ liệu để đối chiếu.',
    src: link(SD.lng_jkm?.source_url, 'ICE · JKM Platts') + '; ' + link(SD.lng_jkm_history?.source_url, 'Yahoo Finance · JKM=F, đoạn trước chuỗi ICE') + '; ' + link('https://www.eia.gov/dnav/ng/hist/rngwhhdd.htm', 'EIA · Henry Hub') + '; ' + link(OG.wb?.source_url, 'World Bank Pink Sheet · TTF, LNG Nhật Bản')});
  const ctl = controls(card, [{g: 'f', label: 'Kỳ', def: 'm', opts: [['w', 'Tuần'], ['m', 'Tháng'], ['q', 'Quý']]}, {g: 'v', label: 'Dạng xem', def: 'abs', opts: [['abs', 'Giá'], ['spr', 'Chênh lệch với JKM'], ['yoy', 'Tăng trưởng YoY']]}, {g: 'r', label: 'Từ', def: '2019', opts: [['2016', '2016'], ['2019', '2019'], ['2022', '2022'], ['2024', '2024']]}], () => paint());
  function series(f) {
    const J = avg(jkm, f), H = avg(hh, f);
    if (f === 'w') return [['jkm', 'JKM (LNG Nhật – Hàn)', COL.jkm, J], ['hh', 'Henry Hub (Mỹ)', COL.hh, H]];
    const T = f === 'm' ? TTF : qOfMonths(TTF), Jp = f === 'm' ? JP : qOfMonths(JP);
    return [['jkm', 'JKM (LNG Nhật – Hàn)', COL.jkm, J], ['hh', 'Henry Hub (Mỹ)', COL.hh, H], ['ttf', 'TTF (châu Âu)', COL.ttf, T], ['jp', 'LNG nhập khẩu Nhật Bản (WB)', COL.jp, Jp]];
  }
  const lb = (f, k) => f === 'w' ? LB.d(k) : f === 'm' ? LB.m(k) : qLab(k);
  const back = (f, k) => f === 'm' ? (+k.slice(0, 4) - 1) + k.slice(4) : f === 'q' ? (+k.slice(0, 4) - 1) + k.slice(4) : null;
  function paint() {
    const f = ctl.get('f'); if (f === 'w' && ctl.get('v') === 'yoy') ctl.set('v', 'abs');
    ctl.disable('v', 'yoy', f === 'w');
    const v = ctl.get('v'), from = ctl.get('r'), S = series(f), J = S[0][3];
    const keys = [...J.keys()].filter(k => k.slice(0, 4) >= from).sort(), lab = keys.map(k => lb(f, k));
    let ds, o;
    if (v === 'abs') { ds = S.map(([, n, c, m]) => ({label: n, data: keys.map(k => m.has(k) ? +m.get(k).toFixed(2) : null), color: c, w: 2, pr: 0, unit: 'USD/MMBtu', dig: 2})); o = {yTitle: 'USD/MMBtu', zero: true, digits: 1}; }
    else if (v === 'spr') { ds = S.slice(1).map(([, n, c, m]) => ({label: 'JKM − ' + n.replace(/ \(.*\)$/, '').replace(' nhập khẩu', ''), data: keys.map(k => m.has(k) && J.has(k) ? +(J.get(k) - m.get(k)).toFixed(2) : null), color: c, w: 2, pr: 0, unit: 'USD/MMBtu', dig: 2})); o = {yTitle: 'USD/MMBtu (JKM trừ benchmark)', digits: 1}; }
    else { ds = S.map(([, n, c, m]) => ({label: n + ' · YoY', data: keys.map(k => yoy(m.get(k), m.get(back(f, k)))), color: c, w: 2, pr: 0, unit: '%', dig: 1})); o = {yTitle: '% so cùng kỳ', digits: 0}; }
    paintNoGap(card, lab, ds, o);
    const k = keys.at(-1), parts = S.map(([id, n, , m]) => { const kk = [...m.keys()].sort().at(-1); return `${n.replace(/ \(.*\)$/, '')} ${nf(m.get(kk), 2)} (${lb(f, kk)})`; });
    setSub(card, `USD/MMBtu · bình quân ${f === 'w' ? 'tuần' : f === 'm' ? 'tháng' : 'quý'} · mới nhất: ${parts.join(', ')}${k && J.get(k) != null && S[1][3].get(k) != null ? ` · JKM − Henry Hub ${nf(J.get(k) - S[1][3].get(k), 2)}` : ''}`);
  }
  paint();
}

/* Giá khí nội địa cấp cho CTNĐ Phú Mỹ (bản tin PGV/EVNGENCO3, tháng) — chuỗi gốc của chỉ báo pgv_gas_price ở tab Chu kỳ (DK-07). Tháng thiếu để trống. */
function chartDomPrice() {
  const GS = window.GAS_SUPPLY, recs = (GS?.records || []).filter(r => r.domestic_gas_price_usd_mmbtu != null); if (!recs.length) return;
  const by = new Map(recs.map(r => [r.period, r.domestic_gas_price_usd_mmbtu])), ks = recs.map(r => r.period).sort();
  const all = []; for (let y = +ks[0].slice(0, 4), m = +ks[0].slice(5); y + '-' + String(m).padStart(2, '0') <= ks.at(-1); m++) { if (m > 12) { m = 1; y++; } all.push(y + '-' + String(m).padStart(2, '0')); }
  const card = mkCard('chGasDomPrice', {title: 'Giá khí nội địa cấp cho Phú Mỹ', h: 300, badge: 'USD/MMBtu',
    note: 'Giá khí nội địa bình quân tháng theo bản tin PGV (EVNGENCO3). Bản tin 2018–2019 ghi "Giá khí" mà không nêu rõ Phú Mỹ. Tháng không có bản tin để trống, không nội suy. Là chuỗi gốc của chỉ báo giá khí nội địa ở tab Chu kỳ.',
    src: link(recs.at(-1).source_url, 'PGV · bản tin nhà đầu tư (EVNGENCO3)')});
  paintNoGap(card, all.map(LB.m), [{label: 'Giá khí nội địa (Phú Mỹ)', data: all.map(k => by.has(k) ? +by.get(k).toFixed(2) : null), color: COL.dom, w: 2.5, pr: 0, unit: 'USD/MMBtu', dig: 2}], {yTitle: 'USD/MMBtu', zero: true, digits: 1});
  const k = ks.at(-1); setSub(card, `USD/MMBtu · mới nhất ${nf(by.get(k), 2)} (${LB.m(k)})`);
}

/* ================= C. NHU CẦU ================= */
// 2.12: nhập khẩu nhóm hàng "khí đốt hóa lỏng" của Hải quan (lượng, kim ngạch, đơn giá) — kỳ thiếu không gộp quý/năm/TTM.
function chartLpg() {
  const C = P?.customs?.series, V = C?.imp_lpg, Q = C?.imp_lpg_q; if (!V || !Q) return;
  const have = Object.keys(V).filter(m => Q[m] != null).sort(); if (!have.length) return;
  const months = []; for (let d = new Date(have[0] + '-01T00:00:00Z'); d.toISOString().slice(0, 7) <= have.at(-1); d.setUTCMonth(d.getUTCMonth() + 1)) months.push(d.toISOString().slice(0, 7));  // tháng thiếu vẫn có nhãn, để trống
  const card = mkCard('chLpgImp', {title: 'Nhập khẩu khí đốt hóa lỏng (LPG, LNG) theo Hải quan', h: 330, badge: 'Hải quan',
    note: 'Nhóm hàng "khí đốt hóa lỏng" trong báo cáo hằng tháng của Hải quan, chủ yếu là LPG. Báo cáo nhóm hàng không tách mã HS 2711 nên từ 2023 nhóm này có thể gồm cả LNG (HS 271111); không tách được propane/butane. Đơn giá = kim ngạch ÷ lượng (tự tính, giá CIF bình quân). Quý, năm, TTM, lũy kế chỉ tính khi đủ tháng; tháng 1/2025 Hải quan không có số tách riêng nên các kỳ chứa tháng này để trống.',
    src: link(P.customs.url, 'Cục Hải quan · Báo cáo 2N hằng tháng')});
  const ctl = controls(card, [{g: 'm', label: 'Chỉ tiêu', def: 'q', opts: [['q', 'Lượng'], ['v', 'Kim ngạch'], ['p', 'Đơn giá']]}, {g: 'f', label: 'Kỳ', def: 'm', opts: [['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm'], ['ytd', 'Lũy kế cùng kỳ'], ['ttm', 'TTM 12 tháng']]}, {g: 'v', label: 'Dạng xem', def: 'abs', opts: [['abs', 'Giá trị'], ['yoy', 'Tăng trưởng YoY']]}], () => paint());
  const ym = (y, m) => `${y}-${String(m).padStart(2, '0')}`, last = months.at(-1), lm = +last.slice(5);
  const sumM = list => list.every(m => V[m] != null && Q[m] != null) ? {v: list.reduce((s, m) => s + V[m], 0), q: list.reduce((s, m) => s + Q[m], 0)} : null;
  function periods(f) {
    const y0 = +months[0].slice(0, 4), y1 = +last.slice(0, 4), out = [];
    if (f === 'm') months.forEach(m => out.push([m, LB.m(m), [m]]));
    else if (f === 'q') for (let y = y0; y <= y1; y++) for (let q = 1; q <= 4; q++) { const ms = [1, 2, 3].map(i => ym(y, (q - 1) * 3 + i)); if (ms[2] <= last) out.push([y + 'Q' + q, `Q${q}/${String(y).slice(2)}`, ms]); }
    else if (f === 'y') for (let y = y0; y <= y1; y++) { const ms = Array.from({length: 12}, (_, i) => ym(y, i + 1)); if (ms[11] <= last) out.push([String(y), String(y), ms]); }
    else if (f === 'ytd') for (let y = y0; y <= y1; y++) out.push([String(y), `${lm}T/${y}`, Array.from({length: lm}, (_, i) => ym(y, i + 1))]);
    else months.forEach((m, i) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1, 1)), ms = Array.from({length: 12}, (_, j) => { const t = new Date(d); t.setUTCMonth(t.getUTCMonth() - 11 + j); return t.toISOString().slice(0, 7); }); if (ms[0] >= months[0]) out.push([m, LB.m(m), ms]); });
    return out;
  }
  const NM = {q: ['Lượng nhập khẩu', 'nghìn tấn', 0], v: ['Kim ngạch nhập khẩu', 'triệu USD', 0], p: ['Đơn giá bình quân', 'USD/tấn', 0]};
  const metric = (s, m) => !s ? null : m === 'q' ? s.q / 1000 : m === 'v' ? s.v : s.q ? s.v * 1e6 / s.q : null;
  function paint() {
    const m = ctl.get('m'), f = ctl.get('f'), v = ctl.get('v'), ps = periods(f), idx = new Map(ps.map((p, i) => [p[0], i]));
    const vals = ps.map(p => metric(sumM(p[2]), m));
    const prevKey = k => f === 'q' || f === 'm' || f === 'ttm' ? (+k.slice(0, 4) - 1) + k.slice(4) : String(+k - 1);
    const [nm, unit, dg] = NM[m], col = m === 'p' ? COL.ink : m === 'v' ? COL.dom : COL.lpg;
    let ds, o;
    if (v === 'abs') { ds = [{label: nm + (f === 'ttm' ? ' · TTM' : f === 'ytd' ? ' · lũy kế' : ''), data: vals.map(x => x == null ? null : +x.toFixed(m === 'q' ? 1 : 0)), type: m === 'p' ? 'line' : 'bar', color: col, w: 2.5, pr: m === 'p' ? (ps.length > 40 ? 0 : 3) : undefined, unit, dig: dg}]; o = {yTitle: unit, zero: m !== 'p', digits: 0}; }
    else { const d = ps.map((p, i) => { const j = idx.get(prevKey(p[0])); return j == null ? null : yoy(vals[i], vals[j]); }); ds = [{label: nm + ' · YoY', data: d, type: 'bar', color: col, colors: signCols(d, col), unit: '%', dig: 1}]; o = {yTitle: '% so cùng kỳ', digits: 0}; }
    paintNoGap(card, ps.map(p => p[1]), ds, o);
    const s = sumM([last]), sp = sumM([(+last.slice(0, 4) - 1) + last.slice(4)]);
    setSub(card, `${LB.m(last).slice(1)}: ${nf(s.q / 1000, 0)} nghìn tấn · ${nf(s.v, 0)} triệu USD · ${nf(s.v * 1e6 / s.q, 0)} USD/tấn${sp ? ` · lượng ${s.q >= sp.q ? '+' : ''}${nf(yoy(s.q, sp.q), 1)}%, kim ngạch ${s.v >= sp.v ? '+' : ''}${nf(yoy(s.v, sp.v), 1)}% so cùng kỳ` : ''}`);
  }
  paint();
}

function build() {
  const safe = f => { try { f(); } catch (e) { console.error('[gas-lng]', f.name, e); } };
  [chartLanded, chartPm3, chartDomPrice, chartBench, chartLpg].forEach(safe);
  window.dispatchEvent(new Event('oil:gas-lng'));
}
if (window.SectorBoot) SectorBoot.add(1592, build);
else if (document.readyState === 'complete') setTimeout(build, 1500); else window.addEventListener('load', () => setTimeout(build, 1500));
})();
