/* Cá tra › Bức tranh ngành › 02 Xuất khẩu Việt Nam (02/12/2026): xem app/pang-kit.js.
   Dữ liệu: window.PANG_EXPORT (scripts/build_pangasius_export.py: bài VASEP lưu URL + câu nguyên văn, NOAA FOSS,
   WiData Eurostat, FRED, thị phần doanh nghiệp VASEP, VHC IR News). Nhận định tính từ chính dữ liệu của chart;
   chart nào thiếu dữ liệu thì không tạo card. */
(() => {
'use strict';
if (document.body.dataset.seafoodLine !== 'pang' || !window.PangKit) return;
const D = window.PANG_EXPORT; if (!D) return;
const K = window.PangKit, {C, nf, sg, mon} = K;
const fin = Number.isFinite;
const pct = (a, b) => fin(a) && fin(b) && b ? (a / b - 1) * 100 : NaN;
const pad = n => String(n).padStart(2, '0');
const bar = (label, data, color, extra) => Object.assign({type: 'bar', label, data, backgroundColor: color, borderRadius: 2, yAxisID: 'y', order: 2}, extra || {});
const line = (label, data, color, extra) => Object.assign({type: 'line', label, data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0, spanGaps: false, yAxisID: 'y', order: 1}, extra || {});
const setTitle = (c, t) => { c.querySelector('.chart-title').textContent = t; };
const hbar = {indexAxis: 'y', interaction: {mode: 'nearest', axis: 'y', intersect: false}};
const yCat = () => K.xAxis({ticks: {font: K.font, autoSkip: false}});
const SRC_VASEP = 'VASEP (số liệu Hải quan Việt Nam)';
const items = [];
const q1 = [], q2 = [], q3 = [], q4 = [], q5 = [];

/* ---------- pg-201 Kim ngạch theo tháng ---------- */
const MR = D.monthly?.rows || [];
if (MR.length >= 12) {
  const c = K.card('pg-201', 'Kim ngạch xuất khẩu cá tra theo tháng (triệu USD)', 'toàn ngành · chế độ chuỗi tháng: đường đỏ là % so cùng kỳ VASEP công bố (trục phải)');
  const val = Object.fromEntries(MR.map(r => [r[0], r[1]])), yoy = Object.fromEntries(MR.map(r => [r[0], r[2]]));
  const first = MR[0][0], last = MR.at(-1)[0];
  const months = [];
  for (let y = +first.slice(0, 4), m = +first.slice(5, 7); `${y}-${pad(m)}` <= last; m === 12 ? (y++, m = 1) : m++) months.push(`${y}-${pad(m)}`);
  const years = [...new Set(MR.map(r => r[0].slice(0, 4)))].sort().slice(-3);
  const col = [C.pale, C.light, C.navy].slice(-years.length);
  const tip = {callbacks: {label: x => x.raw == null ? null : `${x.dataset.label}: ${x.dataset.yAxisID === 'y1' ? sg(x.raw, 0) + '%' : nf(x.raw, 0) + ' triệu USD'}`}};
  const render = k => {
    if (k === 'cmp') {
      K.draw(c, {data: {labels: Array.from({length: 12}, (_, i) => 'T' + (i + 1)),
        datasets: years.map((y, i) => bar('Năm ' + y, Array.from({length: 12}, (_, j) => val[`${y}-${pad(j + 1)}`] ?? null), col[i]))},
        options: {plugins: {tooltip: tip}, scales: {x: K.xAxis(), y: K.axis('triệu USD')}}});
    } else {
      K.draw(c, {data: {labels: months.map(mon), datasets: [
        bar('Kim ngạch', months.map(m => val[m] ?? null), C.navy),
        line('% so cùng kỳ', months.map(m => yoy[m] ?? null), C.red, {yAxisID: 'y1', pointRadius: 2, spanGaps: true})]},
        options: {plugins: {tooltip: tip}, scales: {x: K.xAxis(), y: K.axis('triệu USD'), y1: K.axis('%', {position: 'right', grid: {display: false}})}}});
    }
  };
  K.seg(c, [['cmp', 'So cùng tháng'], ['ts', 'Chuỗi tháng']], 'cmp', render); render('cmp');
  K.src(c, SRC_VASEP);
  const y = last.slice(0, 4), cur = MR.filter(r => r[0].startsWith(y)), mm = +last.slice(5, 7);
  let t = `${mon(last)} xuất khẩu cá tra đạt ${nf(val[last], 0)} triệu USD` + (fin(yoy[last]) ? `, ${sg(yoy[last], 0)}% so cùng kỳ` : '');
  if (cur.length > 1 && val[last] >= Math.max(...cur.map(r => r[1]))) t += ', cao nhất từ đầu năm';
  t += '.';
  if (cur.length === mm) t += ` Cộng ${mm} tháng năm ${y}: ${nf(cur.reduce((s, r) => s + r[1], 0), 0)} triệu USD.`;
  K.insight(c, t);
  q1.push('pg-201');
}

/* ---------- pg-202 Kim ngạch theo năm ---------- */
const AN = D.annual || [];
// 02/12: Tổng quan đã có kim ngạch theo năm (pg-501) → không lặp ở đây.
if (AN.length >= 3 && !document.querySelector('[data-block-id="pg-501"]')) {
  const c = K.card('pg-202', 'Kim ngạch xuất khẩu cá tra theo năm (tỷ USD)', 'toàn ngành · đường đỏ: % so năm trước (trục phải)');
  K.draw(c, {data: {labels: AN.map(r => r[0]), datasets: [
    bar('Kim ngạch', AN.map(r => r[1] / 1e3), C.navy),
    line('% so năm trước', AN.map(r => r[2]), C.red, {yAxisID: 'y1', pointRadius: 3})]},
    options: {plugins: {tooltip: {callbacks: {label: x => x.raw == null ? null : `${x.dataset.label}: ${x.dataset.yAxisID === 'y1' ? sg(x.raw, 0) + '%' : nf(x.raw, 2) + ' tỷ USD'}`}}},
      scales: {x: K.xAxis(), y: K.axis('tỷ USD'), y1: K.axis('%', {position: 'right', grid: {display: false}})}}});
  K.src(c, SRC_VASEP + ' · số làm tròn theo bài công bố');
  const L = AN.at(-1), pk = AN.reduce((a, b) => b[1] > a[1] ? b : a);
  K.insight(c, `Năm ${L[0]} xuất khẩu cá tra đạt ${nf(L[1] / 1e3, 2)} tỷ USD` + (fin(L[2]) ? ` (${sg(L[2], 0)}%)` : '') +
    (pk[0] !== L[0] ? `, thấp hơn đỉnh ${nf(pk[1] / 1e3, 2)} tỷ USD năm ${pk[0]}.` : ', cao nhất giai đoạn trên chart.'));
  q2.push('pg-202');
}

/* ---------- pg-203 Thị trường chính theo năm ---------- */
const MF = D.markets_fy;
if (MF?.series?.length >= 2) {
  const c = K.card('pg-203', 'Kim ngạch xuất khẩu cá tra theo thị trường chính (triệu USD)', 'cả năm · khối CPTPP gồm Mexico, Canada, Nhật Bản, Anh… nên không cộng với các nước');
  const COL = [C.red, C.navy, C.gold, C.teal, C.plum, C.light];
  K.draw(c, {data: {labels: MF.years, datasets: MF.series.map((s, i) => bar(s[1], s[2], COL[i % COL.length]))},
    options: {plugins: {tooltip: {callbacks: {label: x => x.raw == null ? null : `${x.dataset.label}: ${nf(x.raw, 0)} triệu USD`}}}, scales: {x: K.xAxis(), y: K.axis('triệu USD')}}});
  K.src(c, SRC_VASEP);
  const n = MF.years.length - 1, ch = MF.series.map(s => [s[1], s[2][n], pct(s[2][n], s[2][n - 1])]).filter(x => fin(x[2]));
  if (ch.length) {
    ch.sort((a, b) => b[2] - a[2]);
    const hi = ch[0], lo = ch.at(-1);
    K.insight(c, `Năm ${MF.years[n]}: ${hi[0]} tăng mạnh nhất (${sg(hi[2], 0)}%, ${nf(hi[1], 0)} triệu USD)` +
      (lo !== hi ? `; ${lo[0]} ${lo[2] < 0 ? 'giảm' : 'tăng'} ${nf(Math.abs(lo[2]), 0)}%, đạt ${nf(lo[1], 0)} triệu USD.` : '.'));
  }
  q2.push('pg-203');
}

/* ---------- pg-204 / pg-205 Thị trường kỳ gần nhất: kim ngạch và tăng trưởng ---------- */
const ML = (D.markets_latest || []).filter(v => v.rows.length >= 3);
if (ML.length) {
  const c = K.card('pg-204', 'Kim ngạch xuất khẩu cá tra theo thị trường (triệu USD)', 'các nước, khối không chồng lấn · tỷ trọng tính trên tổng kim ngạch cùng kỳ');
  const render = k => {
    const v = ML.find(x => x.key === k);
    setTitle(c, `Kim ngạch xuất khẩu cá tra theo thị trường, ${v.label} (triệu USD)`);
    K.draw(c, {data: {labels: v.rows.map(r => r[1]), datasets: [bar('Kim ngạch', v.rows.map(r => r[2]), C.navy)]},
      options: Object.assign({plugins: {legend: {display: false}, tooltip: {callbacks: {label: x => {
        const r = v.rows[x.dataIndex];
        return [`${nf(r[2], 0)} triệu USD · ${nf(r[2] / v.total * 100, 1)}% tổng`, fin(r[3]) ? `${sg(r[3], 0)}% so cùng kỳ` : ''].filter(Boolean);
      }}}}, scales: {x: K.axis('triệu USD'), y: yCat()}}, hbar)});
    const a = v.rows[0], b = v.rows[1];
    K.insight(c, `${v.label}: ${a[1]} chiếm ${nf(a[2] / v.total * 100, 0)}% kim ngạch (${nf(a[2], 0)} triệu USD` + (fin(a[3]) ? `, ${sg(a[3], 0)}%` : '') +
      `), ${b[1]} chiếm ${nf(b[2] / v.total * 100, 0)}%` + (fin(b[3]) ? ` (${sg(b[3], 0)}%)` : '') + `; tổng toàn ngành ${nf(v.total, 0)} triệu USD.`);
  };
  K.seg(c, ML.map(v => [v.key, v.label]), ML[0].key, render); render(ML[0].key);
  K.src(c, SRC_VASEP);
  q3.push('pg-204');

  const G = ML.map(v => Object.assign({}, v, {rows: v.rows.filter(r => fin(r[3])).sort((a, b) => b[3] - a[3])})).filter(v => v.rows.length >= 3);
  if (G.length) {
    const c2 = K.card('pg-205', 'Tăng trưởng xuất khẩu cá tra theo thị trường (%)', '% so cùng kỳ VASEP công bố · cột xanh tăng, đỏ giảm');
    const render2 = k => {
      const v = G.find(x => x.key === k);
      setTitle(c2, `Tăng trưởng xuất khẩu cá tra theo thị trường, ${v.label} (%)`);
      K.draw(c2, {data: {labels: v.rows.map(r => r[1]), datasets: [bar('% so cùng kỳ', v.rows.map(r => r[3]), v.rows.map(r => r[3] >= 0 ? C.teal : C.red))]},
        options: Object.assign({plugins: {legend: {display: false}, tooltip: {callbacks: {label: x => {
          const r = v.rows[x.dataIndex]; return `${sg(r[3], 0)}% · ${nf(r[2], 0)} triệu USD`;
        }}}}, scales: {x: K.axis('%'), y: yCat()}}, hbar)});
      const hi = v.rows[0], lo = v.rows.at(-1);
      K.insight(c2, `${v.label} toàn ngành ${sg(v.total_yoy, 0)}%; ${hi[1]} tăng nhanh nhất (${sg(hi[3], 0)}%)` +
        (lo[3] < 0 ? `, ${lo[1]} giảm sâu nhất (${sg(lo[3], 0)}%).` : `, ${lo[1]} tăng chậm nhất (${sg(lo[3], 0)}%).`));
    };
    K.seg(c2, G.map(v => [v.key, v.label]), G[0].key, render2); render2(G[0].key);
    K.src(c2, SRC_VASEP);
    q3.push('pg-205');
  }
}

/* ---------- pg-206 Cơ cấu sản phẩm ---------- */
const PR = D.products || [];
if (PR.length >= 2) {
  const c = K.card('pg-206', 'Cơ cấu sản phẩm xuất khẩu cá tra (% kim ngạch)', 'tỷ trọng trên tổng ba nhóm mã HS · kỳ lũy kế theo bài công bố · số triệu USD trong chú thích di chuột');
  const NM = [['Phi lê đông lạnh (HS 0304)', C.navy], ['Nguyên con, cắt khúc, khô, bong bóng (HS 03 khác)', C.gold], ['Chế biến, giá trị gia tăng (HS 16)', C.teal]];
  const sh = PR.map(r => { const t = r[1] + r[2] + r[3]; return [r[1] / t * 100, r[2] / t * 100, r[3] / t * 100]; });
  K.draw(c, {data: {labels: PR.map(r => r[0]), datasets: NM.map(([n, col], i) => bar(n, sh.map(s => s[i]), col, {stack: 's'}))},
    options: {plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: ${nf(x.raw, 1)}% · ${nf(PR[x.dataIndex][x.datasetIndex + 1], 0)} triệu USD`}}},
      scales: {x: K.xAxis({stacked: true}), y: K.axis('%', {stacked: true, max: 100})}}});
  K.src(c, SRC_VASEP);
  const a = sh[0], b = sh.at(-1);
  K.insight(c, `${PR.at(-1)[0]}: phi lê đông lạnh chiếm ${nf(b[0], 0)}%, nhóm nguyên con, cắt khúc ${nf(b[1], 0)}%, hàng chế biến ${nf(b[2], 1)}% (${PR[0][0]}: ${nf(a[2], 1)}%).`);
  q4.push('pg-206');
}

/* ---------- pg-207 Giá xuất khẩu bình quân theo thị trường ---------- */
const PU = D.price?.us || [], PE = D.price?.eu || [];
if (PU.length >= 13 && PE.length >= 13) {
  const c = K.card('pg-207', 'Giá xuất khẩu bình quân cá tra theo thị trường (USD/kg)', 'đơn giá hàng Việt Nam tại nước nhập · Mỹ: phi lê cá tra đông lạnh · EU: phi lê cá HS 0304 (phần lớn là cá tra)');
  const us = Object.fromEntries(PU.map(r => [r[0], r])), eu = Object.fromEntries(PE.map(r => [r[0], r]));
  const ms = [...new Set([...PU, ...PE].map(r => r[0]))].sort().slice(-36);
  const render = k => {
    const f = k === 'price' ? r => r && r[2] ? r[1] / r[2] : null : r => r ? r[2] / 1e6 : null;
    const unit = k === 'price' ? 'USD/kg' : 'nghìn tấn';
    setTitle(c, `${k === 'price' ? 'Giá xuất khẩu bình quân cá tra theo thị trường' : 'Khối lượng phi lê cá Việt Nam nhập vào Mỹ và EU'} (${unit})`);
    const ds = [['Mỹ', us, C.navy], ['EU', eu, C.gold]].map(([n, S, col]) => k === 'price'
      ? line(n, ms.map(m => f(S[m])), col, {borderWidth: 2.4})
      : bar(n, ms.map(m => f(S[m])), col));
    K.draw(c, {data: {labels: ms.map(mon), datasets: ds},
      options: {plugins: {tooltip: {callbacks: {label: x => x.raw == null ? null : `${x.dataset.label}: ${nf(x.raw, k === 'price' ? 2 : 1)} ${unit}`}}},
        scales: {x: K.xAxis(), y: K.axis(unit, {beginAtZero: k !== 'price'})}}});
  };
  K.seg(c, [['price', 'Đơn giá'], ['kg', 'Khối lượng']], 'price', render); render('price');
  K.src(c, 'NOAA Fisheries (FOSS), số nhập khẩu của Mỹ; WiData (Eurostat), EU27 nhập từ Việt Nam; FRED (tỷ giá EUR/USD)');
  const p = r => r && r[2] ? r[1] / r[2] : NaN, prev = m => (+m.slice(0, 4) - 1) + m.slice(4);
  const lu = PU.at(-1)[0], le = PE.at(-1)[0];
  const yu = pct(p(us[lu]), p(us[prev(lu)])), ye = pct(p(eu[le]), p(eu[prev(le)]));
  K.insight(c, `${mon(lu)} giá phi lê cá tra vào Mỹ ${nf(p(us[lu]), 2)} USD/kg` + (fin(yu) ? ` (${sg(yu, 1)}% so cùng kỳ)` : '') +
    `; ${mon(le)} giá vào EU ${nf(p(eu[le]), 2)} USD/kg` + (fin(ye) ? ` (${sg(ye, 1)}%)` : '') + '.');
  q4.push('pg-207');
}

/* ---------- pg-208 Thị phần doanh nghiệp ---------- */
const FM = (D.firms || []).filter(v => v.rows.length >= 3);
const VN = {'Vinh Hoan Corp': 'Vĩnh Hoàn', 'Van Duc Tien Giang': 'Vạn Đức Tiền Giang', 'I.D.I Corp': 'I.D.I', 'Nam Viet Corp (Navico)': 'Nam Việt (Navico)',
  'Truong Giang Fisheries (TG Fishery)': 'Trường Giang', 'Dai Thanh': 'Đại Thành', 'Hung Ca': 'Hùng Cá', 'Cat Tuong': 'Cát Tường',
  'Bien Dong Seafood': 'Biển Đông', 'NTSF Seafoods': 'NTSF', 'Go Dang (GODACO)': 'Gò Đàng (GODACO)', 'Cuu Long An Giang': 'Cửu Long An Giang'};
const fname = r => { const n = VN[r[0]] || r[0]; return n + (r[1] ? ` (${r[1]})` : ''); };
if (FM.length) {
  const c = K.card('pg-208', 'Thị phần doanh nghiệp xuất khẩu cá tra (%)', '% kim ngạch cá tra của toàn ngành hoặc sang từng thị trường · kỳ ghi ở tiêu đề · cột đậm: doanh nghiệp niêm yết');
  const render = k => {
    const v = FM.find(x => x.key === k);
    setTitle(c, `Thị phần doanh nghiệp xuất khẩu cá tra, ${v.label.toLowerCase()}, ${v.period} (%)`);
    K.draw(c, {data: {labels: v.rows.map(fname), datasets: [bar('Thị phần', v.rows.map(r => r[2]), v.rows.map(r => r[1] ? C.navy : C.light))]},
      options: Object.assign({plugins: {legend: {display: false}, tooltip: {callbacks: {label: x => `${nf(x.raw, 1)}% kim ngạch`}}},
        scales: {x: K.axis('%'), y: yCat()}}, hbar)});
    const a = v.rows[0], top = v.rows.reduce((s, r) => s + r[2], 0);
    K.insight(c, `${v.period}, ${v.label.toLowerCase()}: ${fname(a)} dẫn đầu với ${nf(a[2], 1)}%; ${v.rows.length} doanh nghiệp VASEP nêu tên chiếm tổng ${nf(top, 1)}%.`);
  };
  K.seg(c, FM.map(v => [v.key, v.label]), FM[0].key, render); render(FM[0].key);
  K.src(c, 'VASEP');
  q5.push('pg-208');
}

/* ---------- pg-209 Vĩnh Hoàn: doanh thu theo khu vực ---------- */
const VH = D.vhc;
// 02/12: chỉ 3 kỳ IR rời rạc, chưa đủ thành chuỗi → chưa vẽ (cần ≥ 12 tháng).
if (VH?.rows?.length >= 12) {
  const c = K.card('pg-209', 'Vĩnh Hoàn: doanh thu theo khu vực (tỷ đồng)', 'doanh thu thuần toàn tập đoàn, mọi sản phẩm, gồm nội địa · số sơ bộ chưa kiểm toán');
  const lab = r => r[0].replace(' (gồm Hồng Kông)', ' (gồm HK)').replace('Phần còn lại của thế giới', 'Thị trường khác');
  K.draw(c, {data: {labels: VH.rows.map(lab), datasets: VH.periods.map((p, i) => bar(p, VH.rows.map(r => r[i + 1]), [C.pale, C.light, C.navy][i]))},
    options: {plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: ${nf(x.raw, 0)} tỷ đồng`}}}, scales: {x: K.xAxis({ticks: {font: K.font, autoSkip: false, maxRotation: 0}}), y: K.axis('tỷ đồng')}}});
  K.src(c, 'Vĩnh Hoàn, bản tin nhà đầu tư tháng 10/2026');
  const n = VH.periods.length, ch = VH.rows.map(r => [lab(r), r[n], pct(r[n], r[1])]).filter(x => fin(x[2])).sort((a, b) => b[2] - a[2]);
  if (ch.length >= 2) K.insight(c, `${VH.periods[n - 1]} so ${VH.periods[0]}: ${ch[0][0]} ${sg(ch[0][2], 0)}% (${nf(ch[0][1], 0)} tỷ đồng), ` +
    `${ch.at(-1)[0]} ${sg(ch.at(-1)[2], 0)}% (${nf(ch.at(-1)[1], 0)} tỷ đồng).`);
  q5.push('pg-209');
}

/* ---------- Câu hỏi ---------- */
const last = MR.length ? mon(MR.at(-1)[0]) : '';
if (q1.length || q2.length) items.push({grp: 'Kim ngạch'});
if (q1.length) items.push({q: 'Xuất khẩu cá tra tháng gần nhất ra sao?', id: 'pg-q-exp-month', meta: `triệu USD · tháng, đến ${last} · toàn ngành`, take: q1});
if (q2.length) items.push({q: 'Quy mô theo năm và các thị trường lớn thay đổi thế nào?', id: 'pg-q-exp-year', meta: 'tỷ USD, triệu USD · cả năm · toàn ngành và thị trường chính', take: q2, pair: q2.length === 2});
if (q3.length) items.push({grp: 'Thị trường'}, {q: 'Thị trường nào đang kéo tăng trưởng?', id: 'pg-q-exp-market', meta: `triệu USD, % · ${ML.map(v => v.label).join(', ')} · các nước, khối không chồng lấn`, take: q3, pair: q3.length === 2});
if (q4.length) items.push({grp: 'Sản phẩm và giá'}, {q: 'Bán sản phẩm gì, giá bao nhiêu?', id: 'pg-q-exp-product', meta: '% kim ngạch · USD/kg · 36 tháng gần nhất', take: q4, pair: q4.length === 2});
if (q5.length) items.push({grp: 'Doanh nghiệp'}, {q: 'Doanh nghiệp nào dẫn đầu xuất khẩu?', id: 'pg-q-exp-firm', meta: '% thị phần · tỷ đồng · kỳ VASEP và Vĩnh Hoàn công bố', take: q5, pair: q5.length === 2});
K.section('export', items);
})();
