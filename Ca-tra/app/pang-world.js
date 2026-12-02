/* Cá tra › Bức tranh ngành › 01 Thị trường thế giới (02/12/2026): xem app/pang-kit.js.
   Dữ liệu: window.PANG_WORLD (scripts/build_pangasius_world.py: NOAA FOSS nhập khẩu Mỹ, WiData EU 315/316 + Trung Quốc 318,
   FRED tỷ giá). Mọi nhận định tính từ chính dữ liệu của chart; chart nào thiếu dữ liệu thì không tạo card. */
(() => {
'use strict';
if (document.body.dataset.seafoodLine !== 'pang' || !window.PangKit) return;
const D = window.PANG_WORLD; if (!D) return;
const K = window.PangKit, {C, nf, sg, mon} = K;
const N = 36;
const fin = Number.isFinite;
const pct = (a, b) => fin(a) && fin(b) && b ? (a / b - 1) * 100 : NaN;
const prevYear = m => (Number(m.slice(0, 4)) - 1) + m.slice(4);
const ytdLabel = m => Number(m.slice(5, 7)) + 'T/' + m.slice(0, 4);
const byMonth = rows => Object.fromEntries(rows.map(r => [r[0], r]));
/* Cộng cột i từ tháng 1 đến tháng của `last` trong năm của `last`; thiếu tháng nào thì trả NaN. */
function ytd(rows, last, i) {
  const y = last.slice(0, 4), mm = last.slice(5, 7);
  const r = rows.filter(x => x[0].slice(0, 4) === y && x[0].slice(5, 7) <= mm);
  return r.length === Number(mm) ? r.reduce((s, x) => s + (x[i] || 0), 0) : NaN;
}
function setTitle(c, text) { c.querySelector('.chart-title').textContent = text; }
const bar = (label, data, color, extra) => Object.assign({type: 'bar', label, data, backgroundColor: color, borderRadius: 2, yAxisID: 'y', order: 2}, extra || {});
const line = (label, data, color, extra) => Object.assign({type: 'line', label, data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0, spanGaps: false, yAxisID: 'y', order: 1}, extra || {});
const tipFmt = (unit, d) => ({callbacks: {label: x => `${x.dataset.label}: ${nf(x.parsed.y, d)}${x.dataset.yAxisID === 'y1' ? '' : ' ' + unit}`}});
const items = [];

/* ---------- Mỹ: phi lê cá tra Việt Nam ---------- */
const US = D.us?.fillet_by_species, SP = US?.series || {};
const PANG = SP.pang || [];
if (PANG.length >= 13) {
  const c = K.card('pg-101', 'Mỹ nhập khẩu phi lê cá tra Việt Nam theo tháng', 'phi lê cá tra đông lạnh (HTS 0304.62.0020) · hàng từ Việt Nam · đường xám: cùng tháng năm trước');
  const at = byMonth(PANG), ms = PANG.map(r => r[0]).slice(-N), last = ms.at(-1);
  const val = (m, k) => { const r = at[m]; if (!r) return null; return k === 'value' ? r[1] / 1e6 : k === 'kg' ? r[2] / 1e6 : r[2] ? r[1] / r[2] : null; };
  const U = {value: ['triệu USD', 1], kg: ['nghìn tấn', 1], price: ['USD/kg', 2]};
  const render = k => {
    const [unit, d] = U[k];
    setTitle(c, `Mỹ nhập khẩu phi lê cá tra Việt Nam theo tháng (${unit})`);
    const cur = ms.map(m => val(m, k)), prev = ms.map(m => val(prevYear(m), k));
    const ds = k === 'price'
      ? [line('Đơn giá', cur, C.navy, {borderWidth: 2.6}), line('Cùng tháng năm trước', prev, C.grey, {borderDash: [4, 3], borderWidth: 1.6})]
      : [bar(k === 'value' ? 'Kim ngạch' : 'Sản lượng', cur, C.navy), line('Cùng tháng năm trước', prev, C.grey, {borderDash: [4, 3], borderWidth: 1.6})];
    K.draw(c, {data: {labels: ms.map(mon), datasets: ds},
      options: {plugins: {tooltip: tipFmt(unit, d)}, scales: {x: K.xAxis(), y: K.axis(unit, {beginAtZero: k !== 'price'})}}});
  };
  K.seg(c, [['value', 'Kim ngạch'], ['kg', 'Sản lượng'], ['price', 'Đơn giá']], 'value', render); render('value');
  K.src(c, 'NOAA Fisheries (FOSS), số liệu nhập khẩu của Mỹ');
  const v = ytd(PANG, last, 1), q = ytd(PANG, last, 2), pv = ytd(PANG, prevYear(last), 1), pq = ytd(PANG, prevYear(last), 2);
  if (fin(v) && fin(q) && q) {
    let t = `${ytdLabel(last)} Mỹ nhập ${nf(q / 1e6, 1)} nghìn tấn phi lê cá tra Việt Nam, trị giá ${nf(v / 1e6, 0)} triệu USD`;
    if (fin(pq) && pq) t += ` (sản lượng ${sg(pct(q, pq), 1)}%, kim ngạch ${sg(pct(v, pv), 1)}% so cùng kỳ)`;
    t += `; đơn giá bình quân ${nf(v / q, 2)} USD/kg` + (fin(pq) && pq ? ` so với ${nf(pv / pq, 2)} USD/kg cùng kỳ.` : '.');
    K.insight(c, t);
  }
  items.push({grp: 'Mỹ'}, {q: 'Mỹ đang mua bao nhiêu cá tra Việt Nam, giá ra sao?', id: 'pg-q-world-us',
    meta: `triệu USD · nghìn tấn · USD/kg · tháng, đến ${mon(last)} · nhập khẩu của Mỹ`, take: ['pg-101']});
}

/* ---------- Cá thịt trắng cạnh tranh tại Mỹ ---------- */
const ok = g => (SP[g] || []).length >= 13;
const SPEC = [['pang', C.navy], ['tilapia', C.red], ['pollock', C.gold], ['ictalurus', C.teal], ['cod', C.plum]].filter(([g]) => ok(g));  // sản lượng: mọi nước
const SPEC_P = [['pang', C.navy], [ok('tilapia_cn') ? 'tilapia_cn' : 'tilapia', C.red], ['pollock', C.gold], ['ictalurus', C.teal], ['cod', C.plum]].filter(([g]) => ok(g));  // giá: rô phi Trung Quốc
if (SPEC.length >= 2 && PANG.length) {
  const lab = g => US.labels[g] || g, lc = t => t[0].toLowerCase() + t.slice(1);
  const AT = Object.fromEntries([...SPEC, ...SPEC_P].map(([g]) => [g, byMonth(SP[g])]));
  const all = [...new Set(SPEC.flatMap(([g]) => SP[g].map(r => r[0])))].sort(), ms = all.slice(-N), last = ms.at(-1);

  /* pg-111 đơn giá theo loài */
  const c1 = K.card('pg-111', 'Đơn giá nhập khẩu phi lê đông lạnh tại Mỹ theo loài cá (USD/kg)', 'giá trị hải quan ÷ khối lượng · cá tra: hàng Việt Nam; rô phi: hàng Trung Quốc; loài khác: mọi nước xuất xứ · bấm chú thích để bật cá tuyết');
  K.draw(c1, {type: 'line', data: {labels: ms.map(mon), datasets: SPEC_P.map(([g, col]) => line(lab(g), ms.map(m => { const r = AT[g][m]; return r && r[2] ? r[1] / r[2] : null; }), col,
      {borderWidth: g === 'pang' ? 2.8 : 1.8, hidden: g === 'cod'}))},
    options: {plugins: {tooltip: tipFmt('USD/kg', 2)}, scales: {x: K.xAxis(), y: K.axis('USD/kg', {beginAtZero: false})}}});
  K.src(c1, 'NOAA Fisheries (FOSS), số liệu nhập khẩu của Mỹ');
  const avg = g => { const v = ytd(SP[g], last, 1), q = ytd(SP[g], last, 2); return fin(v) && q ? v / q : NaN; };
  const pp = avg('pang'), others = SPEC_P.filter(([g]) => g !== 'pang').map(([g]) => [g, avg(g)]).filter(x => fin(x[1]));
  if (fin(pp) && others.length) {
    const dear = others.filter(x => x[1] <= pp);
    let t = `Bình quân ${ytdLabel(last)}: phi lê cá tra Việt Nam ${nf(pp, 2)} USD/kg; ` + others.map(([g, p]) => `${lc(lab(g))} ${nf(p, 2)}`).join(', ') + ' USD/kg.';
    t += dear.length ? ' Rẻ hơn cá tra: ' + dear.map(([g]) => lc(lab(g))).join(', ') + '.' : ' Cá tra rẻ nhất trong nhóm.';
    K.insight(c1, t);
  }

  /* pg-112 sản lượng 12 tháng trượt + tỷ trọng cá tra */
  const roll = (g, m) => { const i = all.indexOf(m); if (i < 11) return null; let s = 0; for (let j = i - 11; j <= i; j++) { const r = AT[g][all[j]]; if (!r) return null; s += r[2]; } return s; };
  const R = Object.fromEntries(SPEC.map(([g]) => [g, ms.map(m => roll(g, m))]));
  const share = ms.map((m, i) => { const tot = SPEC.reduce((s, [g]) => s + (R[g][i] ?? NaN), 0); return fin(tot) && tot ? R.pang[i] / tot * 100 : null; });
  const c2 = K.card('pg-112', 'Sản lượng nhập khẩu phi lê đông lạnh tại Mỹ, 12 tháng trượt (nghìn tấn)', 'tổng 12 tháng đến tháng ghi trên trục · đường đứt: tỷ trọng cá tra Việt Nam trong 5 loài (%, trục phải)');
  K.draw(c2, {type: 'line', data: {labels: ms.map(mon), datasets: [
      ...SPEC.map(([g, col]) => line(lab(g), R[g].map(v => v == null ? null : v / 1e6), col, {borderWidth: g === 'pang' ? 2.8 : 1.8})),
      line('Tỷ trọng cá tra (%)', share, C.navy, {yAxisID: 'y1', borderDash: [5, 4], borderWidth: 1.6})]},
    options: {plugins: {tooltip: tipFmt('nghìn tấn', 1)}, scales: {x: K.xAxis(), y: K.axis('nghìn tấn', {beginAtZero: true}),
      y1: K.axis('%', {position: 'right', grid: {display: false}, beginAtZero: true})}}});
  K.src(c2, 'NOAA Fisheries (FOSS), số liệu nhập khẩu của Mỹ');
  const iL = ms.length - 1, i12 = ms.indexOf(prevYear(last));
  if (fin(share[iL])) {
    const rank = SPEC.map(([g]) => [g, R[g][iL]]).filter(x => fin(x[1])).sort((a, b) => b[1] - a[1]);
    let t = `12 tháng đến ${mon(last)}, cá tra Việt Nam chiếm ${nf(share[iL], 1)}% sản lượng 5 loài phi lê đông lạnh nhập khẩu`;
    if (i12 >= 0 && fin(share[i12])) t += ` (${sg(share[iL] - share[i12], 1)} điểm % so 12 tháng trước)`;
    t += rank[0][0] === 'pang'
      ? `; cá tra là loài nhập nhiều nhất (${nf(rank[0][1] / 1e6, 1)} nghìn tấn)` + (rank[1] ? `, tiếp theo là ${lc(lab(rank[1][0]))} ${nf(rank[1][1] / 1e6, 1)} nghìn tấn.` : '.')
      : `; nhiều nhất là ${lc(lab(rank[0][0]))} ${nf(rank[0][1] / 1e6, 1)} nghìn tấn, cá tra ${nf(R.pang[iL] / 1e6, 1)} nghìn tấn.`;
    K.insight(c2, t);
  }
  items.push({grp: 'Cá thịt trắng cạnh tranh tại Mỹ'},
    {q: 'Cá tra rẻ hơn các loại cá thịt trắng khác bao nhiêu?', id: 'pg-q-world-whitefish-price', meta: `USD/kg · tháng, đến ${mon(last)} · phi lê đông lạnh nhập khẩu vào Mỹ`, take: ['pg-111']},
    {q: 'Cá tra đang giành hay mất chỗ trong phi lê nhập khẩu của Mỹ?', id: 'pg-q-world-whitefish-vol', meta: `nghìn tấn, 12 tháng trượt · % tỷ trọng · đến ${mon(last)}`, take: ['pg-112']});
}

/* ---------- EU và Trung Quốc ---------- */
const EU = D.eu?.series || {}, EVN = EU.VN || [], EALL = EU.ALL || [];
const CN = D.cn?.series || {}, CVN = CN.VN || [], CRU = CN.RU || [];
const tail = [];
if (EVN.length >= 13 && EALL.length) {
  const c = K.card('pg-121', 'EU nhập khẩu phi lê cá HS 0304 từ Việt Nam', 'HS 0304 = phi lê cá mọi loài (cá tra là phần lớn hàng Việt Nam) · EU27 nhập từ ngoài khối · EUR quy USD theo tỷ giá bình quân tháng');
  const at = {VN: byMonth(EVN), CN: byMonth(EU.CN || []), ALL: byMonth(EALL)}, ms = EVN.map(r => r[0]).slice(-N), last = ms.at(-1);
  const g = (o, m, i) => at[o][m]?.[i] ?? null;
  const render = k => {
    if (k === 'price') {
      setTitle(c, 'Đơn giá EU nhập khẩu phi lê cá HS 0304 theo nước (USD/kg)');
      const p = o => ms.map(m => { const r = at[o][m]; return r && r[2] ? r[1] / r[2] : null; });
      K.draw(c, {data: {labels: ms.map(mon), datasets: [line('Việt Nam', p('VN'), C.navy, {borderWidth: 2.6}), line('Trung Quốc', p('CN'), C.red), line('Bình quân ngoài EU', p('ALL'), C.grey, {borderDash: [4, 3]})]},
        options: {plugins: {tooltip: tipFmt('USD/kg', 2)}, scales: {x: K.xAxis(), y: K.axis('USD/kg', {beginAtZero: false})}}});
      return;
    }
    const i = k === 'value' ? 1 : 2, unit = k === 'value' ? 'triệu USD' : 'nghìn tấn';
    setTitle(c, `EU nhập khẩu phi lê cá HS 0304 từ Việt Nam (${unit})`);
    K.draw(c, {data: {labels: ms.map(mon), datasets: [
        bar(k === 'value' ? 'Kim ngạch từ Việt Nam' : 'Sản lượng từ Việt Nam', ms.map(m => g('VN', m, i) == null ? null : g('VN', m, i) / 1e6), C.navy),
        line('Thị phần Việt Nam (%)', ms.map(m => { const a = g('VN', m, i), b = g('ALL', m, i); return a != null && b ? a / b * 100 : null; }), C.gold, {yAxisID: 'y1', borderWidth: 1.8})]},
      options: {plugins: {tooltip: tipFmt(unit, 1)}, scales: {x: K.xAxis(), y: K.axis(unit, {beginAtZero: true}), y1: K.axis('%', {position: 'right', grid: {display: false}, beginAtZero: true})}}});
  };
  K.seg(c, [['value', 'Kim ngạch'], ['kg', 'Sản lượng'], ['price', 'Đơn giá']], 'value', render); render('value');
  K.src(c, 'WiData (Eurostat); FRED (tỷ giá EUR/USD)');
  const v = ytd(EVN, last, 1), q = ytd(EVN, last, 2), pv = ytd(EVN, prevYear(last), 1), tq = ytd(EALL, last, 2);
  const cn = EU.CN || [], cv = ytd(cn, last, 1), cq = ytd(cn, last, 2);
  if (fin(v) && fin(q) && q) {
    let t = `${ytdLabel(last)} EU nhập ${nf(q / 1e6, 1)} nghìn tấn phi lê cá từ Việt Nam (${nf(v / 1e6, 0)} triệu USD`;
    t += fin(pv) && pv ? `, ${sg(pct(v, pv), 1)}% so cùng kỳ)` : ')';
    if (fin(tq) && tq) t += `, bằng ${nf(q / tq * 100, 1)}% sản lượng HS 0304 EU nhập từ ngoài khối`;
    t += `; đơn giá ${nf(v / q, 2)} USD/kg` + (fin(cv) && cq ? `, hàng Trung Quốc ${nf(cv / cq, 2)} USD/kg.` : '.');
    K.insight(c, t);
  }
  tail.push({q: 'EU mua phi lê cá Việt Nam nhiều hơn hay ít hơn, giá so với Trung Quốc thế nào?', id: 'pg-q-world-eu', meta: `triệu USD · nghìn tấn · USD/kg · tháng, đến ${mon(last)} · HS 0304`, take: ['pg-121']});
}
if (CVN.length >= 13) {
  const c = K.card('pg-122', 'Trung Quốc nhập khẩu phi lê cá HS 0304 theo nước (triệu USD)', 'HS 0304 = phi lê cá mọi loài · số Hải quan Trung Quốc, không gồm Hồng Kông');
  const av = byMonth(CVN), ar = byMonth(CRU), ms = CVN.map(r => r[0]).slice(-N), last = ms.at(-1);
  K.draw(c, {data: {labels: ms.map(mon), datasets: [
      bar('Việt Nam', ms.map(m => av[m] ? av[m][1] / 1e6 : null), C.navy),
      ...(CRU.length ? [bar('Nga', ms.map(m => ar[m] ? ar[m][1] / 1e6 : null), C.light)] : [])]},
    options: {plugins: {tooltip: tipFmt('triệu USD', 1)}, scales: {x: K.xAxis(), y: K.axis('triệu USD', {beginAtZero: true})}}});
  K.src(c, 'WiData (Hải quan Trung Quốc)');
  const v = ytd(CVN, last, 1), pv = ytd(CVN, prevYear(last), 1), r = ytd(CRU, last, 1);
  if (fin(v)) {
    let t = `${ytdLabel(last)} Trung Quốc nhập ${nf(v / 1e6, 1)} triệu USD phi lê cá từ Việt Nam` + (fin(pv) && pv ? ` (${sg(pct(v, pv), 1)}% so cùng kỳ)` : '');
    t += fin(r) && r ? `, gấp ${nf(v / r, 1)} lần hàng từ Nga (${nf(r / 1e6, 1)} triệu USD).` : '.';
    K.insight(c, t);
  }
  tail.push({q: 'Trung Quốc nhập phi lê cá từ Việt Nam đang tăng hay giảm?', id: 'pg-q-world-cn', meta: `triệu USD · tháng, đến ${mon(last)} · HS 0304`, take: ['pg-122']});
}
if (tail.length) items.push({grp: 'EU và Trung Quốc'}, ...tail);
if (items.length) K.section('world', items);
})();
