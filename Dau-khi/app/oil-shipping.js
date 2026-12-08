/* Dầu khí › Bức tranh ngành › 06 Vận tải · nguồn cung tàu, cước, hiệu quả PVT (08/12/2026).
   Dựng thẻ vào vùng chờ #rf-stage (window.RfKit); oil-frame.js (PICT 'flows') dời vào câu hỏi đánh số:
     #chFlFleet (6.6 đội tàu dầu thế giới, UNCTADstat, số năm) · #chFlPvtFleet (6.8 đội tàu sở hữu PVT theo phân khúc, BCTN)
     #chFlTanker (6.9 BDTI/BCTI: ngày/tháng/quý, YoY, chỉ số 2019 = 100) · #chFlSegRates (6.10 thuê định hạn 12 tháng MR/LR1, TCE theo tuyến)
     #chFlPvt (6.14 kết quả kinh doanh PVT theo quý so với BDTI/BCTI bình quân quý).
   Dữ liệu dùng lại, chỉ đọc: SHIPPING_DAILY (cùng dashboard Vận tải biển), OIL_FIN (BCTC hợp nhất), SHIP_FLEET (đội tàu doanh nghiệp),
   OIL_FLEET (scripts/fetch_unctad_fleet.py). Không nội suy, không dự báo, không gọi BDTI/BCTI là USD/ngày. */
(() => {
'use strict';
const K = window.RfKit;
if (!K || !document.querySelector('#chCurve')) return;
const {el, nf, link, mkCard, controls, render, setSub} = K;
const SD = window.SHIPPING_DAILY || {}, FIN = window.OIL_FIN, FL = window.OIL_FLEET, SF = window.SHIP_FLEET;
const EM_URL = 'https://data.eastmoney.com/cjsj/hyzs_list_EMI00107668.html';
const setNote = (card, h) => { let n = card.querySelector('.rf-note'); if (!n) { n = el('div', 'rf-note'); card.querySelector('.pw-src')?.before(n); } n.innerHTML = h; };
const gapsOff = card => { const ch = window.Chart?.getChart(card.querySelector('canvas')); if (!ch) return null; ch.data.datasets.forEach(d => { d.spanGaps = false; }); ch.update('none'); return ch; };
const qOf = d => d.slice(0, 4) + 'Q' + (Math.floor((+d.slice(5, 7) - 1) / 3) + 1);
const LBq = q => `Q${q[5]}/${q.slice(2, 4)}`, LBm = m => `T${+m.slice(5, 7)}/${m.slice(2, 4)}`, LBd = d => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(2, 4)}`;
const avgBy = (recs, key) => { const m = new Map(); recs.forEach(([d, v]) => { if (v == null) return; const k = key(d), a = m.get(k) || [0, 0]; a[0] += v; a[1]++; m.set(k, a); }); return new Map([...m].map(([k, [s, n]]) => [k, s / n])); };

/* ===== 6.9 Chỉ số cước tàu dầu Baltic ===== */
function tanker() {
  const S = SD.eastmoney?.series; if (!S?.bdti?.records?.length) return;
  const bdti = S.bdti.records, bcti = S.bcti?.records || [];
  const card = mkCard('chFlTanker', {title: 'Chỉ số cước tàu dầu Baltic: BDTI (dầu thô) và BCTI (sản phẩm)', h: 330, badge: 'Baltic Exchange',
    note: '', src: link(EM_URL, 'East Money datacenter (số Baltic Exchange)') + ' · cùng chuỗi dashboard Vận tải biển · bình quân tháng/quý, YoY, chỉ số 2019 = 100 tự tính'});
  const ctl = controls(card, [
    {g: 'p', label: 'Kỳ', def: 'm', opts: [['d', 'Ngày'], ['m', 'Bình quân tháng'], ['q', 'Bình quân quý']]},
    {g: 'v', label: 'Dạng xem', def: 'lvl', opts: [['lvl', 'Điểm chỉ số'], ['yoy', 'YoY'], ['idx', '2019 = 100']]},
    {g: 'f', label: 'Từ', def: '2019', opts: [['2019', '2019'], ['2023', '2023'], ['2025', '2025']]}], () => paint());
  const base = recs => { const xs = recs.filter(r => r[0].startsWith('2019')).map(r => r[1]); return xs.reduce((a, b) => a + b, 0) / xs.length; };
  const b0 = {bdti: base(bdti), bcti: base(bcti)};
  const longAvg = recs => recs.reduce((a, r) => a + r[1], 0) / recs.length;
  function series(recs, p) {
    if (p === 'd') return new Map(recs.map(r => [r[0], r[1]]));
    return avgBy(recs, p === 'm' ? d => d.slice(0, 7) : qOf);
  }
  function paint() {
    const p = ctl.get('p'), v = ctl.get('v'), from = ctl.get('f');
    ctl.disable('p', 'd', v === 'yoy');
    const P = v === 'yoy' && p === 'd' ? 'm' : p;
    const a = series(bdti, P), b = series(bcti, P), keys = [...new Set([...a.keys(), ...b.keys()])].sort();
    const prev = k => P === 'm' ? (+k.slice(0, 4) - 1) + k.slice(4) : P === 'q' ? (+k.slice(0, 4) - 1) + k.slice(4) : null;
    const f = (m, name) => k => { const x = m.get(k); if (x == null) return null; if (v === 'lvl') return +x.toFixed(0); if (v === 'idx') return +(x / b0[name] * 100).toFixed(1); const y = m.get(prev(k)); return y ? +((x / y - 1) * 100).toFixed(1) : null; };
    const ks = keys.filter(k => k >= from), lb = ks.map(P === 'd' ? LBd : P === 'm' ? LBm : LBq);
    const unit = v === 'lvl' ? 'điểm' : v === 'idx' ? '2019 = 100' : '%', dg = v === 'lvl' ? 0 : 1;
    const ds = [{label: 'BDTI · tàu dầu thô', data: ks.map(f(a, 'bdti')), color: '#1D2678', pr: P === 'q' ? 2.5 : 0, dig: dg},
      {label: 'BCTI · tàu sản phẩm', data: ks.map(f(b, 'bcti')), color: '#59C5C8', pr: P === 'q' ? 2.5 : 0, dig: dg}];
    if (v === 'lvl') {
      const ma = longAvg(bdti), mb = longAvg(bcti);
      ds.push({label: `BDTI bình quân 2019–nay (${nf(ma, 0)})`, data: ks.map(() => +ma.toFixed(0)), color: '#1D2678', dash: [5, 4], w: 1.2, pr: 0, dig: 0, hideTip: true},
        {label: `BCTI bình quân 2019–nay (${nf(mb, 0)})`, data: ks.map(() => +mb.toFixed(0)), color: '#59C5C8', dash: [5, 4], w: 1.2, pr: 0, dig: 0, hideTip: true});
    }
    if (v === 'yoy') ds.push({label: '0%', data: ks.map(() => 0), color: '#8791B5', w: 1, pr: 0, hideLegend: true, hideTip: true, table: false});
    render(card, lb, ds, {yTitle: v === 'lvl' ? 'điểm chỉ số' : v === 'idx' ? 'chỉ số, bình quân 2019 = 100' : '% so cùng kỳ', unit, digits: dg, zero: v !== 'yoy'});
    const ch = gapsOff(card); if (ch && P === 'd') { ch.options.animation = false; ch.update('none'); }
    const L = bdti.at(-1), Lc = bcti.at(-1), ya = d => { const t = new Date(d + 'T00:00:00Z'); t.setUTCFullYear(t.getUTCFullYear() - 1); const k = t.toISOString().slice(0, 10); let h = null; for (const r of bdti) { if (r[0] <= k) h = r; else break; } return h; };
    const y = ya(L[0]);
    setSub(card, `điểm chỉ số · ${LBd(L[0])}: BDTI ${nf(L[1], 0)}${y ? ` (${L[1] >= y[1] ? '+' : ''}${nf((L[1] / y[1] - 1) * 100, 0)}% so cùng kỳ)` : ''}, BCTI ${Lc ? nf(Lc[1], 0) : '—'} · ${P === 'd' ? 'số ngày' : P === 'm' ? 'bình quân tháng' : 'bình quân quý'}${v === 'yoy' && p === 'd' ? ' (YoY dùng bình quân tháng)' : ''}`);
    setNote(card, 'BDTI và BCTI là chỉ số tổng hợp từ cước nhiều tuyến tàu dầu thô và tàu sản phẩm của Baltic Exchange, đơn vị điểm; không phải cước USD/ngày hay lợi nhuận chủ tàu. Bình quân tháng/quý tính trên các ngày có số. Bình quân 2019–nay là trung bình mọi ngày có số từ 02/01/2019.');
  }
  paint();
}

/* ===== 6.10 Cước theo phân khúc tàu ===== */
function segRates() {
  const mr = (SD.compass?.mr || []).filter(r => r.tc_mr != null), tce = SD.tce?.routes || [];
  if (!mr.length && !tce.length) return;
  const card = mkCard('chFlSegRates', {title: 'Cước theo phân khúc: thuê định hạn 12 tháng và TCE theo tuyến', h: 330, badge: 'Theo tuần',
    note: '', src: link('https://compassmar.com/', 'Compass Maritime Weekly Report') + ' (thuê định hạn 12 tháng) · ' + link(SD.tce?.url, SD.tce?.source || 'Affinity Tanker Weekly') + ' (TCE) · cùng dữ liệu dashboard Vận tải biển'});
  const ctl = controls(card, [{g: 'm', label: 'Loại cước', def: 'tc', opts: [['tc', 'Thuê định hạn 12 tháng (MR, LR1)'], ['crude', 'TCE tàu dầu thô'], ['prod', 'TCE tàu sản phẩm']]}], () => paint());
  // trục tuần liên tục (bước 7 ngày từ ngày đầu): tuần không có báo cáo để trống, không dồn các kỳ lại gần nhau
  const weeks = dates => { const s = [...dates].sort(), out = [], set = new Set(s); let d = new Date(s[0] + 'T00:00:00Z'); const end = s.at(-1);
    while (d.toISOString().slice(0, 10) <= end) { out.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 7); }
    s.forEach(x => { if (!out.includes(x)) out.push(x); }); return out.sort().filter((x, i, a) => set.has(x) || !a.some(y => y !== x && set.has(y) && Math.abs(Date.parse(y) - Date.parse(x)) < 3 * 864e5)); };
  const RC = ['#1D2678', '#2938A8', '#59C5C8', '#861C52', '#B8962E', '#2E8B6E', '#C0504D', '#8997D6', '#6E8CA0'];
  function paint() {
    const m = ctl.get('m');
    if (m === 'tc') {
      const wk = weeks(mr.map(r => r.date)), by = new Map(mr.map(r => [r.date, r]));
      render(card, wk.map(LBd), [{label: 'MR 47.000 DWT', data: wk.map(d => by.has(d) ? by.get(d).tc_mr / 1000 : null), color: '#1D2678', pr: 2.5, dig: 1}, {label: 'LR1 80.000 DWT', data: wk.map(d => by.get(d)?.tc_lr1 != null ? by.get(d).tc_lr1 / 1000 : null), color: '#59C5C8', pr: 2.5, dig: 1}],
        {yTitle: 'nghìn USD/ngày', unit: 'nghìn USD/ngày', digits: 1, zero: true});
      gapsOff(card);
      const L = mr.at(-1); setSub(card, `nghìn USD/ngày, giá thuê định hạn 12 tháng do môi giới đánh giá · ${LBd(L.date)}: MR ${nf(L.tc_mr / 1000, 1)}, LR1 ${L.tc_lr1 ? nf(L.tc_lr1 / 1000, 1) : '—'} · ${mr.length}/${wk.length} tuần có báo cáo từ ${LBd(mr[0].date)}`);
      setNote(card, 'Time charter 12 tháng (USD/ngày, chủ tàu không chịu chi phí nhiên liệu và cảng phí) là mức giá đánh giá của môi giới Compass Maritime, ngày quan sát là thứ Sáu trước ngày ra báo cáo. Chuỗi bắt đầu 01/2026; tuần không có báo cáo để trống. Không trộn với TCE chuyến hay Worldscale.');
      return;
    }
    const grp = m === 'crude' ? 'Dầu thô' : 'Thành phẩm', rs = tce.filter(r => r.group === grp);
    const ds = weeks([...new Set(rs.flatMap(r => r.records.map(x => x[0])))]);
    render(card, ds.map(LBd), rs.map((r, i) => { const mp = new Map(r.records); return {label: `${r.code} · ${r.name}`, data: ds.map(d => mp.has(d) ? +(mp.get(d) / 1000).toFixed(1) : null), color: RC[i % RC.length], pr: 3, dig: 1}; }),
      {yTitle: 'nghìn USD/ngày', unit: 'nghìn USD/ngày', digits: 1, zero: true});
    gapsOff(card);
    setSub(card, `nghìn USD/ngày, TCE chuyến theo tuyến chuẩn Baltic · tuần ${LBd(ds[0])}–${LBd(ds.at(-1))}`);
    setNote(card, 'TCE (time charter equivalent) = cước chuyến trừ nhiên liệu, cảng phí, quy về USD/ngày; đã loại chi phí chuyến nên không trừ nhiên liệu thêm lần nữa. Số đọc từ bản tin tuần Affinity Tanker Weekly (qua Hellenic Shipping News); ' + (SD.tce?.missing || '') + ' Chuỗi mới từ 10/2026, tuần thiếu để trống.');
  }
  paint();
}

/* ===== 6.6 Đội tàu dầu thế giới (UNCTAD, năm) ===== */
function fleet() {
  if (!FL?.years?.length) return;
  const card = mkCard('chFlFleet', {title: 'Đội tàu dầu thế giới: trọng tải, số tàu và tuổi bình quân', h: 320, badge: 'UNCTAD · năm',
    note: '', src: link(FL.source.url, 'UNCTADstat · Merchant fleet by type of ship') + ' · tăng trưởng, tỷ trọng tự tính'});
  const ctl = controls(card, [{g: 'v', label: 'Chỉ tiêu', def: 'dwt', opts: [['dwt', 'Trọng tải (DWT)'], ['ships', 'Số tàu'], ['share', 'Tỷ trọng trong đội tàu thế giới'], ['age', 'Tuổi bình quân']]},
    {g: 'f', label: 'Từ', def: '2005', opts: [['1980', '1980'], ['2005', '2005'], ['2015', '2015']]}], () => paint());
  const Y = FL.years, O = FL.series.oil_tankers, T = FL.series.total;
  function paint() {
    const v = ctl.get('v'), i0 = Math.max(0, Y.indexOf(+ctl.get('f'))), ys = Y.slice(i0), lb = ys.map(String);
    let ds, o;
    if (v === 'dwt') {
      const d = O.dwt_k.map(x => x == null ? null : +(x / 1000).toFixed(1)), g = O.dwt_k.map((x, i) => i && x != null && O.dwt_k[i - 1] ? +((x / O.dwt_k[i - 1] - 1) * 100).toFixed(1) : null);
      ds = [{label: 'Tàu dầu (triệu DWT)', type: 'bar', data: d.slice(i0), color: '#2938A8', dig: 1}, {label: 'Tăng trưởng (%, trục phải)', data: g.slice(i0), color: '#B8962E', axis: 'y2', pr: 2.5, dig: 1, unit: '%'}];
      o = {yTitle: 'triệu DWT', unit: 'triệu DWT', zero: true, digits: 1, y2Title: '% so năm trước', y2d: 1};
    } else if (v === 'ships') {
      const g = O.ships.map((x, i) => i && x != null && O.ships[i - 1] ? +((x / O.ships[i - 1] - 1) * 100).toFixed(1) : null);
      ds = [{label: 'Số tàu dầu', type: 'bar', data: O.ships.slice(i0), color: '#2938A8', dig: 0, unit: 'tàu'}, {label: 'Tăng trưởng (%, trục phải)', data: g.slice(i0), color: '#B8962E', axis: 'y2', pr: 2.5, dig: 1, unit: '%'}];
      o = {yTitle: 'tàu', unit: 'tàu', zero: true, digits: 0, y2Title: '% so năm trước', y2d: 1};
    } else if (v === 'share') {
      ds = [{label: 'Tàu dầu / tổng đội tàu thế giới (theo DWT)', data: O.dwt_k.map((x, i) => x != null && T.dwt_k[i] ? +(x / T.dwt_k[i] * 100).toFixed(1) : null).slice(i0), color: '#2938A8', pr: 2, dig: 1}];
      o = {yTitle: '% DWT', unit: '%', digits: 1};
    } else {
      ds = [{label: 'Tàu dầu', data: O.age.slice(i0), color: '#2938A8', pr: 2.5, dig: 1}, {label: 'Toàn bộ đội tàu', data: T.age.slice(i0), color: '#8A93A8', pr: 2.5, dig: 1, dash: [4, 3]}];
      o = {yTitle: 'năm', unit: 'năm', digits: 1};
    }
    render(card, lb, ds, o); gapsOff(card);
    const n = Y.length - 1;
    setSub(card, `thế giới, số theo năm · ${Y[n]}: ${nf(O.dwt_k[n] / 1000, 0)} triệu DWT, ${nf(O.ships[n], 0)} tàu dầu, tuổi bình quân ${nf(O.age[n], 1)} năm`);
    setNote(card, 'Phạm vi UNCTAD: tàu buôn tự hành đi biển từ 100 GT, số đầu năm. “Tàu dầu” gồm tàu dầu thô và tàu sản phẩm (UNCTAD không tách hai nhóm); tàu chở LNG, LPG và hóa chất nằm trong nhóm “loại khác” nên không có ở đây. Số tàu và tuổi bình quân chỉ có từ 2011. Bàn giao, tháo dỡ và sổ đặt hàng không có chuỗi công khai miễn phí.');
  }
  paint();
}

/* ===== 6.8 Đội tàu PVT theo phân khúc (BCTN, một thời điểm) ===== */
function pvtFleet() {
  // chỉ dòng hợp nhất PVT, tàu sở hữu (data/ship-fleet.js còn các dòng tách công ty con, thuê trần — phạm vi khác, không cộng)
  const rows = (SF?.counts || []).filter(r => r.ticker === 'PVT' && /^hợp nhất PVT, chỉ tàu SỞ HỮU/.test(r.ownership_scope || '')); if (!rows.length) return;
  const NM = {crude: 'Dầu thô', product: 'Dầu sản phẩm', chemical: 'Hóa chất', lpg: 'LPG', bulk: 'Hàng rời', offshore: 'FSO/FPSO'};
  const COLS = {crude: '#1D2678', product: '#2938A8', chemical: '#6171C5', lpg: '#59C5C8', bulk: '#8A93A8', offshore: '#B3BDE8'};
  const order = ['crude', 'product', 'chemical', 'lpg', 'bulk', 'offshore'].filter(k => rows.some(r => r.segment === k));
  const as = rows[0].as_of, src = rows[0].src, total = order.reduce((a, k) => a + rows.find(r => r.segment === k).value, 0);
  const card = mkCard('chFlPvtFleet', {title: 'Đội tàu sở hữu của PVT theo phân khúc', h: 250, badge: 'BCTN 2025',
    note: '', src: link(src, 'PVTrans · Báo cáo thường niên 2025 (bảng số lượng tàu sở hữu)') + ' · ' + link('https://static.fireant.vn/reports/content/85172', 'Vietcap 14/10/2026') + ' (59 tàu, 1.802 nghìn DWT)'});
  card.querySelector('.rf-ctl').remove();
  render(card, order.map(k => NM[k]), [{label: `Số tàu sở hữu (${as})`, type: 'bar', data: order.map(k => rows.find(r => r.segment === k).value), colors: order.map(k => COLS[k]), color: '#2938A8', dig: 0, unit: 'tàu'}],
    {yTitle: 'tàu', unit: 'tàu', digits: 0, zero: true, noSkip: true});
  setSub(card, `tàu, đếm theo phân khúc · ${as}: ${total} tàu sở hữu (hợp nhất PVT, gồm PVP, GSP; không gồm 9 tàu thuê trần)`);
  setNote(card, `Chỉ có số đếm theo phân khúc tại một thời điểm; BCTN không tách DWT hay m³ theo phân khúc nên không cộng trọng tải tàu dầu (DWT) với dung tích tàu khí (m³). Các mốc khác có phạm vi khác nhau, không ghép thành chuỗi: 65 tàu sở hữu + thuê trần (BCTN 2025); 68 tàu sở hữu và quản lý, gần 2,1 triệu DWT (báo chí 08/2026); 59 tàu, 1.802 nghìn DWT không gồm thuê trần (Vietcap, cuối 9/2026; năm 2020: 725 nghìn DWT).`);
}

/* ===== 6.14 Kết quả kinh doanh PVT theo quý và cước tàu dầu ===== */
function pvt() {
  const pv = FIN?.data?.PVT, PER = FIN?.periods || [], S = SD.eastmoney?.series; if (!pv || !S?.bdti) return;
  const card = mkCard('chFlPvt', {title: 'PVT: kết quả kinh doanh theo quý và cước tàu dầu bình quân quý', h: 340, badge: 'BCTC hợp nhất',
    note: '', src: 'BCTC hợp nhất PVT theo quý (' + link('https://dstock.vndirect.com.vn/', 'VNDirect finfo') + ', chụp ' + FIN.captured + ') · ' + link(EM_URL, 'Baltic Exchange qua East Money') + ' · biên gộp, bình quân quý tự tính'});
  const ctl = controls(card, [
    {g: 'm', label: 'Chỉ tiêu', def: 'gross', opts: [['revenue', 'Doanh thu thuần'], ['gross', 'Lợi nhuận gộp'], ['margin', 'Biên gộp'], ['npat_parent', 'LNST cổ đông mẹ']]},
    {g: 'x', label: 'So với', def: 'bdti', opts: [['bdti', 'BDTI'], ['bcti', 'BCTI'], ['none', 'Không']]}], () => paint());
  const qs = PER.filter(p => p >= '2019Q1'), at = (k, p) => pv[k]?.[PER.indexOf(p)] ?? null;
  const qa = {bdti: avgBy(S.bdti.records, qOf), bcti: avgBy(S.bcti?.records || [], qOf)};
  const NM = {revenue: 'Doanh thu thuần', gross: 'Lợi nhuận gộp', margin: 'Biên gộp', npat_parent: 'LNST cổ đông mẹ'};
  function paint() {
    const m = ctl.get('m'), x = ctl.get('x');
    const val = p => m === 'margin' ? (at('revenue', p) ? +(at('gross', p) / at('revenue', p) * 100).toFixed(1) : null) : (at(m, p) == null ? null : +at(m, p).toFixed(0));
    const ds = [{label: NM[m] + (m === 'margin' ? ' (%)' : ' (tỷ đồng)'), type: m === 'margin' ? 'line' : 'bar', data: qs.map(val), color: '#2938A8', pr: 2.5, dig: m === 'margin' ? 1 : 0, unit: m === 'margin' ? '%' : 'tỷ đồng'}];
    if (x !== 'none') ds.push({label: `${x.toUpperCase()} bình quân quý (điểm, trục phải)`, data: qs.map(p => qa[x].has(p) ? +qa[x].get(p).toFixed(0) : null), color: x === 'bdti' ? '#B8962E' : '#59C5C8', axis: 'y2', pr: 2.5, dig: 0, unit: 'điểm'});
    render(card, qs.map(LBq), ds, {yTitle: m === 'margin' ? '%' : 'tỷ đồng', zero: true, digits: 0, y2Title: x === 'none' ? undefined : 'điểm chỉ số', zero2: true, y2d: 0});
    gapsOff(card);
    const L = qs.at(-1), Y = qs[qs.length - 5];
    setSub(card, `${LBq(L)}: doanh thu ${nf(at('revenue', L), 0)} tỷ đồng, lợi nhuận gộp ${nf(at('gross', L), 0)} tỷ đồng (biên ${nf(at('gross', L) / at('revenue', L) * 100, 1)}%, cùng kỳ ${nf(at('gross', Y) / at('revenue', Y) * 100, 1)}%) · BDTI bình quân quý ${nf(qa.bdti.get(L), 0)} điểm`);
    setNote(card, 'Số hợp nhất toàn PVT, gồm cả mảng thương mại và dịch vụ ngoài vận tải; BCTC quý không tách doanh thu, lợi nhuận gộp riêng mảng vận tải. Cước spot không chuyển ngay thành lợi nhuận: phần lớn đội tàu chạy hợp đồng định hạn hoặc pool (định hướng khoảng 80% pool/định hạn, 20% spot theo ' + link('https://finance.vietstock.vn/downloadedoc/20506', 'BSC 27/05/2026') + '), hợp đồng ký lại theo kỳ, cơ cấu đội tàu thay đổi khi nhận tàu mới. BDTI/BCTI là điểm chỉ số, không phải cước của PVT. Không có dự báo.');
  }
  paint();
}

function build() {
  const safe = f => { try { f(); } catch (e) { console.error('[oil-shipping]', f.name, e); } };
  [tanker, segRates, fleet, pvtFleet, pvt].forEach(safe);
  window.dispatchEvent(new Event('oil:shipping'));
}
if (window.SectorBoot) SectorBoot.add(1593, build);
else if (document.readyState === 'complete') setTimeout(build, 1500); else window.addEventListener('load', () => setTimeout(build, 1500));
})();
