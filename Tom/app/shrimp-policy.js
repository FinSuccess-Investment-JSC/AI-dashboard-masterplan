/* Tôm › Bức tranh ngành › Chính sách (03/12/2026; người dùng: "update theo flow của ngành Điện, có insight, chart visualization thôi").
   3 nhóm theo chỗ chính sách đánh vào doanh nghiệp: CBPG & CVD (Mỹ) → thuế chung của Mỹ so với đối thủ → FTA (EVFTA, CPTPP). 6 module.
   Mỗi module = một card Chart.js: tiêu đề câu hỏi (do seafood-frame.js dựng), một dòng nhận định có số tính từ chính dữ liệu của chart,
   chip hướng tác động · kênh tài chính · mã, phần gập "Giải thích & căn cứ", dòng "Nguồn:" góc dưới phải.
   Dữ liệu: data/shrimp-policy.js (window.SHRIMP_POLICY) build từ data/shrimp/policy.json bằng scripts/build_shrimp_policy.py.
   Card nằm trong #shrimp-holder (ẩn) cho tới khi seafood-frame.js dời vào tab; câu hỏi đăng ký ở ShrimpKit.sections['policy:<nhóm>'].
   Không có dữ liệu thì KHÔNG tạo card. */
(() => {
'use strict';
const B = document.body.dataset;
const D = window.SHRIMP_POLICY;
if (B.sector !== 'seafood' || B.seafoodLine !== 'shrimp' || !D) return;
const C = {navy: '#1D2678', blue: '#2938A8', light: '#9aa5d8', pale: '#c8cde6', red: '#d32f2f', gold: '#c29100', teal: '#27af95', grey: '#8a93a6', plum: '#861C52'};
const font = {family: 'Inter, Arial, sans-serif', size: 11};
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = Number.isFinite;
const nf = (v, d = 2) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: v % 1 ? d : 0, maximumFractionDigits: d}) : '—';
const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v));
const DAY = 864e5;
const T = d => Date.parse(d + 'T00:00:00Z');
const iso = t => new Date(t).toISOString().slice(0, 10);
const dmy = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
const per = p => p.slice(2, 4) + '–' + p.slice(7, 9);          // 2023-2024 → 23–24
const perFull = p => p.replace('-', '–');
const FR = doc => 'https://www.federalregister.gov/d/' + doc;
const TODAY = iso(Date.now());
const charts = {}, sections = {};

/* ---------- Bộ dựng card ---------- */
function holder() { let h = document.getElementById('shrimp-holder'); if (!h) { h = make('div'); h.id = 'shrimp-holder'; h.hidden = true; document.body.append(h); } return h; }
function chip(dir, text) { return `<span class="shp-chip ${dir}"><i>${{up: '▲', down: '▼', flat: '←'}[dir]}</i>${esc(text)}</span>`; }
function card(id, title, sub, cfg) {
  const c = make('div', 'card shp-card'); c.dataset.blockId = id;
  c.append(make('div', 'chart-title', esc(title)));
  if (sub) c.append(make('div', 'chart-sub', sub));
  const row = [...(cfg.effects || []).map(([d, t]) => chip(d, t)), ...(cfg.channels || []).map(t => `<span class="shp-chip chan">${esc(t)}</span>`),
    ...(cfg.tickers || []).map(([k, t]) => `<span class="shp-chip shp-tk ${k}">${esc(t)}</span>`), ...(cfg.badges || []).map(t => `<span class="shp-chip badge">${esc(t)}</span>`)].join('');
  if (row) c.append(make('div', 'shp-chips', row));
  c.append(make('div', 'shp-cv' + (cfg.tall ? ' tall' : '')));
  holder().append(c);
  return c;
}
function draw(c, cfg) {
  if (typeof Chart === 'undefined') return;
  const key = c.dataset.blockId; charts[key]?.destroy();
  const host = c.querySelector('.shp-cv'); let cv = host.querySelector('canvas'); if (!cv) { cv = document.createElement('canvas'); host.append(cv); }
  const o = cfg.options || {};
  cfg.options = Object.assign({responsive: true, maintainAspectRatio: false, interaction: {mode: 'index', intersect: false}}, o, {
    plugins: Object.assign({legend: {position: 'bottom', labels: {boxWidth: 10, boxHeight: 10, font}}, tooltip: {backgroundColor: C.navy, padding: 10, cornerRadius: 8}}, o.plugins || {})});
  charts[key] = new Chart(cv, cfg);
}
const axis = (title, extra) => Object.assign({grid: {color: 'rgba(29,38,120,.07)'}, ticks: {font}, title: {display: !!title, text: title, font}}, extra || {});
const xAxis = extra => Object.assign({grid: {display: false}, ticks: {font, maxRotation: 0, autoSkip: false}}, extra || {});
function finish(c, src, insight, why) {
  c.append(make('div', 'pw-src', 'Nguồn: ' + esc(src)));
  const n = make('div', 'chart-insight'); n.dataset.inputOwner = 'ai'; n.textContent = insight; c.append(n);
  if (why) c.append(make('details', 'shp-why', `<summary>Giải thích &amp; căn cứ</summary><div>${why}</div>`));
}
const docLink = doc => `<a href="${FR(doc)}" target="_blank" rel="noopener">FR ${doc}</a>`;
function timeAxis(t0, t1, every) {
  const ticks = [];
  const s = new Date(t0);
  for (let t = Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + (s.getUTCDate() > 1 ? 1 : 0), 1); t <= t1;) { ticks.push(t); const d = new Date(t); t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + every, 1); }
  const lab = v => { const d = new Date(v); return every >= 12 ? String(d.getUTCFullYear()) : 'T' + (d.getUTCMonth() + 1) + '/' + String(d.getUTCFullYear()).slice(2); };
  return {type: 'linear', min: t0, max: t1, grid: {color: 'rgba(29,38,120,.07)'}, afterBuildTicks: ax => { ax.ticks = ticks.map(value => ({value})); },
    ticks: {font, maxRotation: 0, callback: lab}};
}
const reg = (k, arr) => { (sections[k] = sections[k] || []).push(...arr); };
const P = D.ad_periods, WIDE = D.wide, EX = Object.fromEntries(D.ad_exporters.map(x => [x.k, x]));
const lastP = P.at(-1), prevP = P.at(-2);
const KIND = D.tariff_kinds;

/* =================== 1. CBPG tôm theo kỳ rà soát và doanh nghiệp =================== */
{
  const c = card('ts-cs-01', 'Mức CBPG tôm Việt Nam qua các kỳ rà soát hành chính (%)',
    `lệnh ${D.case} · kết luận cuối từng kỳ (kỳ rà soát 1/2 → 31/1) · kỳ không có cột: doanh nghiệp không được hưởng mức riêng, chịu mức toàn quốc`,
    {effects: [['down', 'Doanh nghiệp có mức riêng cao (Fimex/Sao Ta)'], ['up', 'Doanh nghiệp có mức riêng thấp (STAPIMEX)'], ['flat', 'Minh Phú: tôm tự sản xuất ngoài lệnh']],
      channels: ['Chi phí', 'Biên', 'Doanh thu'], tickers: [['direct', 'FMC'], ['direct', 'CMX'], ['flat', 'MPC']], tall: true});
  const labels = P.map(p => perFull(p.p));
  const pts = k => P.map(p => EX[k].pts[p.p] || null);
  const dsE = (k, col, shape) => ({type: 'line', label: EX[k].name, data: pts(k).map(m => m ? m[0] : null), _m: pts(k), showLine: false, pointRadius: 7, pointHoverRadius: 9,
    pointStyle: shape, backgroundColor: col, borderColor: '#fff', borderWidth: 1.5, order: 1});
  draw(c, {data: {labels, datasets: [
    {type: 'bar', label: 'Nhóm doanh nghiệp có mức riêng', data: P.map(p => p.sep), _p: P, backgroundColor: C.teal, borderRadius: 3, maxBarThickness: 46, order: 3},
    {type: 'line', label: 'Mức toàn quốc', data: P.map(() => WIDE), borderColor: C.red, backgroundColor: C.red, borderDash: [6, 4], borderWidth: 1.6, pointRadius: 0, order: 2},
    dsE('fimex', C.plum, 'rectRot'), dsE('stapimex', C.gold, 'circle'), dsE('thongthuan', C.navy, 'triangle')]},
    options: {plugins: {tooltip: {callbacks: {
      title: x => x.length ? 'Kỳ rà soát ' + perFull(P[x[0].dataIndex].p) : '',
      label: x => {
        const p = P[x.dataIndex], m = x.dataset._m && x.dataset._m[x.dataIndex];
        if (x.dataset.label === 'Mức toàn quốc') return `${x.dataset.label}: ${nf(x.parsed.y)}%`;
        if (m) return `${x.dataset.label}: ${nf(m[0])}% · FR ${m[1]}`;
        if (x.dataset._p) return x.parsed.y == null ? '' : `${x.dataset.label}: ${nf(x.parsed.y)}% · FR ${p.doc} (${dmy(p.date)})`;
        return '';
      }}}}, scales: {x: xAxis(), y: axis('% giá trị', {beginAtZero: true, suggestedMax: 28})}}});
  const none = P.filter(p => p.sep == null).map(p => perFull(p.p));
  const f = EX.fimex.pts[lastP.p][0], s = EX.stapimex.pts[lastP.p][0];
  finish(c, 'Federal Register (Bộ Thương mại Mỹ – ITA), kết quả cuối các kỳ rà soát hành chính lệnh CBPG A-552-802',
    `${none.length} kỳ có kết luận cuối (${none.join(', ')}) không doanh nghiệp nào có mức riêng nên đều chịu ${nf(WIDE)}%; kỳ ${perFull(lastP.p)} (FR ${dmy(lastP.date)}) Fimex/Sao Ta ${nf(f)}%, STAPIMEX ${nf(s)}%, nhóm có mức riêng ${nf(lastP.sep)}%.`,
    `Mức toàn quốc ${nf(WIDE)}% đặt từ khi ra lệnh (2004–2005) và áp cho doanh nghiệp không chứng minh được quyền hưởng mức riêng. Kỳ ${perFull(P[0].p)}: các doanh nghiệp được rà soát đều 0%. Kỳ ${perFull(prevP.p)}: hai bị đơn bắt buộc (STAPIMEX, Thông Thuận) bị áp mức bất lợi ${nf(WIDE)}% vì không hợp tác, nhóm còn lại ${nf(prevP.sep)}%. Minh Phú Hậu Giang sản xuất và xuất khẩu tôm tự sản xuất được loại khỏi lệnh từ 18/07/2016. Kết luận cuối từng kỳ: ${P.map(p => docLink(p.doc)).join(' · ')}.`);
  reg('policy:ad', [{q: 'Mỗi kỳ rà soát, doanh nghiệp tôm Việt Nam chịu mức CBPG bao nhiêu?', id: 'sf-q-shp-ad-hist',
    meta: `% giá trị · lệnh ${D.case} · ${P.length} kỳ có kết luận cuối: ${perFull(P[0].p)} … ${perFull(lastP.p)} · cột: nhóm có mức riêng; chấm: từng doanh nghiệp`, take: ['ts-cs-01']}]);
}

/* =================== 2. Kỳ mới nhất so với kỳ trước =================== */
{
  const prev = prevP.p, now = lastP.p;
  const rows = [
    {n: 'Toàn quốc', a: WIDE, b: WIDE},
    {n: EX.fimex.name, a: EX.fimex.pts[prev]?.[0] ?? null, b: EX.fimex.pts[now][0]},
    {n: EX.thongthuan.name, a: EX.thongthuan.pts[prev][0], b: EX.thongthuan.pts[now][0]},
    {n: 'Nhóm có mức riêng', a: prevP.sep, b: lastP.sep},
    {n: EX.stapimex.name, a: EX.stapimex.pts[prev][0], b: EX.stapimex.pts[now][0]}].sort((x, y) => y.b - x.b);
  const c = card('ts-cs-02', `Kết luận cuối kỳ ${perFull(now)} đổi mức CBPG của từng doanh nghiệp thế nào so với kỳ ${perFull(prev)}? (%)`,
    `kết luận cuối ${dmy(lastP.date)} (FR ${lastP.doc}) so với ${dmy(prevP.date)} (FR ${prevP.doc}) · Fimex/Sao Ta không có mức riêng ở kỳ trước`,
    {effects: [['down', 'Fimex/Sao Ta: mức cao nhất nhóm có mức riêng'], ['up', 'STAPIMEX: giảm mạnh so với mức bất lợi'], ['flat', 'Toàn quốc không đổi']],
      channels: ['Chi phí', 'Biên'], tickers: [['direct', 'FMC'], ['direct', 'CMX']]});
  draw(c, {type: 'bar', data: {labels: rows.map(r => r.n), datasets: [
    {label: `Kỳ ${perFull(prev)}`, data: rows.map(r => r.a), backgroundColor: C.light, borderRadius: 2},
    {label: `Kỳ ${perFull(now)}`, data: rows.map(r => r.b), backgroundColor: C.navy, borderRadius: 2}]},
    options: {indexAxis: 'y', plugins: {tooltip: {callbacks: {label: x => x.parsed.x == null ? '' : `${x.dataset.label}: ${nf(x.parsed.x)}%`}}},
      scales: {x: axis('% giá trị', {beginAtZero: true}), y: xAxis({ticks: {font, autoSkip: false}})}}});
  const st = EX.stapimex.pts, fx = EX.fimex.pts[now][0];
  finish(c, 'Federal Register (Bộ Thương mại Mỹ – ITA), lệnh CBPG A-552-802',
    `STAPIMEX từ ${nf(st[prev][0])}% xuống ${nf(st[now][0])}% (${sg(st[now][0] - st[prev][0])} điểm); nhóm có mức riêng ${nf(prevP.sep)}% → ${nf(lastP.sep)}% (${sg(lastP.sep - prevP.sep)} điểm); Fimex/Sao Ta ${nf(fx)}% cao hơn mức nhóm ${nf(fx - lastP.sep)} điểm.`,
    `Nhóm có mức riêng là các doanh nghiệp đủ điều kiện hưởng mức riêng nhưng không bị chọn làm bị đơn bắt buộc. Nhà nhập khẩu nộp tiền ký quỹ theo mức cuối cùng mới từ ngày đăng kết luận và quyết toán theo mức riêng từng kỳ. Văn bản: ${docLink(lastP.doc)} · ${docLink(prevP.doc)}.`);
  reg('policy:ad', [{q: `Kết luận cuối kỳ ${perFull(now)} đổi mức thuế của từng doanh nghiệp ra sao?`, id: 'sf-q-shp-ad-now',
    meta: `% giá trị · kỳ ${perFull(prev)} so với kỳ ${perFull(now)} · kết luận cuối ${dmy(lastP.date)}`, take: ['ts-cs-02']}]);
}

/* =================== 3. CVD tôm: Việt Nam so với Ecuador, Ấn Độ =================== */
{
  const rows = D.cvd.rows.filter(r => !r.outlier).sort((a, b) => a.v - b.v);
  const out = D.cvd.rows.find(r => r.outlier);
  const COL = {vn: C.navy, ec: C.teal, in: C.gold};
  const c = card('ts-cs-03', 'Thuế chống trợ cấp (CVD) tôm: Việt Nam thấp hay cao hơn Ecuador, Ấn Độ? (% giá trị)',
    `mức trợ cấp trong lệnh CVD ban hành ${dmy(D.cvd.order.date)} · không vẽ Thông Thuận ${nf(out.v)}% để không nén các cột còn lại`,
    {effects: [['up', 'Mức CVD Việt Nam thấp nhất ba nước'], ['down', 'Thông Thuận chịu mức rất cao']], channels: ['Chi phí', 'Biên'], tickers: [['direct', 'FMC'], ['direct', 'CMX'], ['flat', 'MPC']]});
  draw(c, {type: 'bar', data: {labels: rows.map(r => r.name), datasets: [{label: 'Mức CVD', data: rows.map(r => r.v), backgroundColor: rows.map(r => COL[r.c]), borderRadius: 2}]},
    options: {indexAxis: 'y', plugins: {legend: {display: false}, tooltip: {callbacks: {label: x => `${nf(x.parsed.x)}% giá trị`}}},
      scales: {x: axis('% giá trị', {beginAtZero: true}), y: xAxis({ticks: {font, autoSkip: false}})}}});
  const g = (c0, nm) => D.cvd.rows.find(r => r.c === c0 && r.name.includes(nm)).v;
  const vn = g('vn', 'STAPIMEX'), ec = g('ec', 'khác'), ind = g('in', 'khác');
  finish(c, 'Federal Register (Bộ Thương mại Mỹ – ITA): lệnh CVD tôm Ecuador, Ấn Độ, Việt Nam',
    `Mức CVD "doanh nghiệp khác" của Việt Nam ${nf(vn)}% thấp hơn Ecuador ${nf(ec)}% (${sg(vn - ec)} điểm) và Ấn Độ ${nf(ind)}% (${sg(vn - ind)} điểm); riêng Thông Thuận chịu ${nf(out.v)}%.`,
    `Lệnh CVD (ban hành ${dmy(D.cvd.order.date)}) song song với lệnh CBPG, cộng dồn vào tiền ký quỹ. Mức Thông Thuận ${nf(out.v)}% là mức dựa trên dữ kiện bất lợi. Văn bản: ${docLink(D.cvd.order.doc)}.`);
  reg('policy:ad', [{q: 'Thuế chống trợ cấp tôm Việt Nam thấp hay cao hơn Ecuador, Ấn Độ?', id: 'sf-q-shp-cvd', meta: `% giá trị · lệnh CVD ${dmy(D.cvd.order.date)} · theo doanh nghiệp, "khác" = mức chung`, take: ['ts-cs-03']}]);
}

/* =================== 4. Tổng thuế vào Mỹ: Việt Nam so với đối thủ =================== */
const cur = c => D.tariff[c].at(-1);
{
  const R = D.ad_rivals, now = lastP.p;
  const cvdOf = (c0, nm) => D.cvd.rows.find(r => r.c === c0 && r.name.includes(nm)).v;
  const gen = c => cur(c)[1];
  const rows = [
    {n: 'Việt Nam · Fimex/Sao Ta', ad: EX.fimex.pts[now][0], cv: cvdOf('vn', 'STAPIMEX'), g: gen('vn')},
    {n: 'Việt Nam · nhóm có mức riêng', ad: lastP.sep, cv: cvdOf('vn', 'STAPIMEX'), g: gen('vn')},
    {n: 'Ấn Độ · doanh nghiệp không chọn mẫu', ad: R.in.v, cv: cvdOf('in', 'khác'), g: gen('in')},
    {n: 'Indonesia', ad: R.id.v, cv: 0, g: gen('id')},
    {n: 'Ecuador', ad: R.ec.v, cv: cvdOf('ec', 'khác'), g: gen('ec')}].map(r => Object.assign(r, {tot: r.ad + r.cv + r.g})).sort((a, b) => b.tot - a.tot);
  const c = card('ts-cs-04', 'Cộng các lớp thuế hiện hành, tôm vào Mỹ chịu bao nhiêu so với Ấn Độ, Indonesia, Ecuador? (% giá trị)',
    `CBPG + CVD + thuế chung theo nước (Mục 301 từ ${dmy(cur('vn')[0])}) · mức mới nhất đến ${dmy(D.as_of)} · cộng thẳng, chưa gồm thuế MFN`,
    {effects: [['down', 'Việt Nam cao hơn Ecuador, Indonesia'], ['flat', 'Ấn Độ gần với Việt Nam']], channels: ['Chi phí', 'Doanh thu', 'Sản lượng'], tickers: [['direct', 'FMC'], ['direct', 'CMX'], ['direct', 'MPC']], tall: true});
  draw(c, {type: 'bar', data: {labels: rows.map(r => r.n), datasets: [
    {label: 'CBPG', data: rows.map(r => r.ad), backgroundColor: C.navy, stack: 's'},
    {label: 'CVD', data: rows.map(r => r.cv), backgroundColor: C.gold, stack: 's'},
    {label: 'Thuế chung theo nước (Mục 301)', data: rows.map(r => r.g), backgroundColor: C.teal, stack: 's'}]},
    options: {indexAxis: 'y', plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: ${nf(x.parsed.x)}%`, footer: x => x.length ? `Tổng: ${nf(rows[x[0].dataIndex].tot)}%` : ''}}},
      scales: {x: axis('% giá trị', {stacked: true, beginAtZero: true}), y: xAxis({stacked: true, ticks: {font, autoSkip: false}})}}});
  const by = n => rows.find(r => r.n.startsWith(n)), vn = by('Việt Nam · nhóm'), fx = by('Việt Nam · Fimex'), ind = by('Ấn Độ'), id = by('Indonesia'), ec = by('Ecuador');
  finish(c, 'Federal Register (ITA; sắc lệnh Tổng thống Mỹ), USTR, Bộ Công Thương',
    `Doanh nghiệp Việt Nam có mức riêng chịu ${nf(vn.tot)}% (Fimex/Sao Ta ${nf(fx.tot)}%), cao hơn Ấn Độ ${nf(ind.tot)}% ${nf(vn.tot - ind.tot)} điểm, Indonesia ${nf(id.tot)}% ${nf(vn.tot - id.tot)} điểm và Ecuador ${nf(ec.tot)}% ${nf(vn.tot - ec.tot)} điểm.`,
    `CBPG: Việt Nam theo kết luận cuối kỳ ${perFull(now)} (${docLink(lastP.doc)}); Ấn Độ ${nf(R.in.v)}% cho doanh nghiệp không chọn mẫu kỳ ${perFull(R.in.period)} (${docLink(R.in.doc)}); Indonesia ${nf(R.id.v)}% (${docLink(R.id.doc)}); Ecuador không có lệnh CBPG. CVD: ${docLink(D.cvd.order.doc)}. Thuế chung: Mục 301 từ ${dmy(cur('vn')[0])} là 12,5% với Việt Nam, 10% với Ấn Độ, Indonesia, Ecuador, tính theo mức chung của từng nước, chưa trừ các danh mục miễn của USTR. Mức Ấn Độ là doanh nghiệp không chọn mẫu; Devi ${nf(R.in.devi)}%, Sandhya ${nf(R.in.sandhya)}% (CBPG).`);
  reg('policy:tariff', [{q: 'Cộng các lớp thuế, tôm Việt Nam vào Mỹ chịu nhiều hơn đối thủ bao nhiêu?', id: 'sf-q-shp-total',
    meta: '% giá trị · CBPG + CVD + thuế chung hiện hành · từng nước, mức doanh nghiệp tiêu biểu', take: ['ts-cs-04']}]);
}

/* =================== 5. Thuế chung (đối ứng, Mục 122, Mục 301) theo thời gian =================== */
{
  const cs = Object.keys(D.tariff);
  const start = D.tariff[cs[0]][0][0];
  const val = (c0, d) => { let v = 0; D.tariff[c0].forEach(s => { if (s[0] <= d) v = s[1]; }); return v; };
  const seg = (c0, d) => { let r = null; D.tariff[c0].forEach(s => { if (s[0] <= d) r = s; }); return r; };
  const brk = [...new Set(cs.flatMap(c0 => D.tariff[c0].map(s => s[0])).concat(TODAY))].filter(d => d <= TODAY).sort();
  const COL = {vn: C.navy, in: C.gold, id: C.teal, ec: C.grey};
  const c = card('ts-cs-05', 'Thuế chung của Mỹ với tôm Việt Nam, Ấn Độ, Indonesia, Ecuador đã đổi thế nào từ 4/2025? (% giá trị)',
    `thuế đối ứng (IEEPA) → phụ thu Mục 122 → Mục 301 · ngày theo hiệu lực trong văn bản gốc · chưa gồm CBPG, CVD`,
    {effects: [['up', 'Việt Nam giảm từ 20% xuống 12,5%'], ['down', 'Việt Nam cao hơn ba đối thủ từ 24/07/2026']], channels: ['Chi phí', 'Doanh thu', 'Sản lượng'], tickers: [['direct', 'FMC'], ['direct', 'CMX'], ['direct', 'MPC']], tall: true});
  draw(c, {type: 'line', data: {datasets: cs.map(c0 => ({label: D.countries[c0], _c: c0, data: brk.map(d => ({x: T(d), y: val(c0, d)})), stepped: 'after',
      borderColor: COL[c0], backgroundColor: COL[c0], borderWidth: c0 === 'vn' ? 3 : 1.6, pointRadius: 0, pointHitRadius: 6, order: c0 === 'vn' ? 0 : 1}))},
    options: {plugins: {tooltip: {callbacks: {
      title: x => x.length ? 'Từ ' + dmy(iso(x[0].parsed.x)) : '',
      label: x => { const s = seg(x.dataset._c, iso(x.parsed.x)); return s ? `${x.dataset.label}: ${nf(s[1])}% · ${KIND[s[2]]}` : `${x.dataset.label}: 0%`; }}}},
      scales: {x: timeAxis(T(start), Date.now() + 10 * DAY, 2), y: axis('%', {beginAtZero: true, suggestedMax: 55})}}});
  const vnNow = cur('vn')[1], others = cs.filter(k => k !== 'vn').map(k => cur(k)[1]);
  const peak = k => Math.max(...D.tariff[k].map(s => s[1]));
  const vnLow = Math.min(...D.tariff.vn.filter(s => s[0] >= '2026-02-24').map(s => s[1]));
  finish(c, 'Federal Register (sắc lệnh Tổng thống Mỹ 31/07/2025; USTR), Bộ Công Thương Việt Nam, Thomson Reuters',
    `Từ ${dmy(cur('vn')[0])} tôm Việt Nam chịu ${nf(vnNow)}% so với ${nf(Math.max(...others))}% của Ấn Độ, Indonesia, Ecuador (chênh ${nf(vnNow - Math.max(...others))} điểm); đỉnh trước đó: Việt Nam ${nf(peak('vn'))}%, Ấn Độ ${nf(peak('in'))}% (27/08/2025–06/02/2026), Indonesia ${nf(peak('id'))}%, Ecuador ${nf(peak('ec'))}%.`,
    `Mức thuế đối ứng theo sắc lệnh 14326 (31/07/2025, hiệu lực 07/08/2025): Việt Nam 20%, Ấn Độ 25%, Indonesia 19%, Ecuador 15%; trước đó 10% cơ sở từ 05/04/2025. Ấn Độ bị thêm 25% vì mua dầu Nga từ 27/08/2025 (50%), gỡ từ 07/02/2026. Tòa án Tối cao Mỹ ra phán quyết ngày 20/02/2026 rằng thuế IEEPA không hợp lệ; từ 24/02/2026 áp phụ thu Mục 122 mức 10% với mọi nước trong 150 ngày. Từ 24/07/2026 Mục 301 (lao động cưỡng bức) 10% với Ấn Độ, Indonesia, Ecuador và 12,5% với Việt Nam. ${docLink('2025-15010')}.`);
  reg('policy:tariff', [{q: 'Thuế chung của Mỹ với tôm đã đổi thế nào, Việt Nam đang cao hơn đối thủ bao nhiêu?', id: 'sf-q-shp-general',
    meta: '% giá trị · theo ngày hiệu lực · IEEPA → Mục 122 → Mục 301 · không gồm CBPG, CVD', take: ['ts-cs-05']}]);
}

/* =================== 6. EVFTA, CPTPP: thuế vào EU, Nhật Bản, Canada =================== */
{
  const F = D.fta, t0 = T('2019-01-01'), t1 = T('2028-02-01');
  const COL = {a: C.navy, b: C.blue, c: C.plum, d: C.gold};
  const c = card('ts-cs-06', 'EVFTA và CPTPP đưa thuế nhập khẩu tôm Việt Nam vào EU, Nhật Bản, Canada về 0% khi nào? (%)',
    `thuế EU theo biểu cam kết EVFTA (hiệu lực ${dmy(F.evfta_in_force)}) · ${F.cptpp_markets}: 0% ngay khi CPTPP có hiệu lực (${dmy(F.cptpp_in_force)})`,
    {effects: [['up', 'EU: thuế tôm đông lạnh về 0%'], ['up', 'Nhật Bản, Canada: 0% theo CPTPP'], ['flat', 'Tôm chế biến EU còn lộ trình đến 2027']], channels: ['Doanh thu', 'Sản lượng'], tickers: [['direct', 'FMC'], ['direct', 'CMX'], ['direct', 'MPC']], tall: true});
  const ds = [{label: `${F.cptpp_markets} (CPTPP)`, data: [{x: T(F.cptpp_in_force), y: 0}, {x: t1, y: 0}], borderColor: 'rgba(39,175,149,.45)', borderWidth: 8, pointRadius: 0, order: 5, _t: `0% từ ${dmy(F.cptpp_in_force)}`}];
  F.eu.forEach(l => {
    const z = T(l.zero), ev = T(F.evfta_in_force);
    ds.push(l.linear
      ? {label: 'EU · ' + l.name, data: [{x: t0, y: l.from}, {x: ev, y: l.from}, {x: z, y: 0}, {x: t1, y: 0}], borderDash: [6, 4], _t: `cắt dần đều từ ${dmy(F.evfta_in_force)}, về 0% ${dmy(l.zero)}`}
      : {label: 'EU · ' + l.name, data: [{x: t0, y: l.from}, {x: z, y: l.from}, {x: z, y: 0}, {x: t1, y: 0}], _t: `${nf(l.from)}% đến ${dmy(l.zero)}, sau đó 0%`});
    Object.assign(ds.at(-1), {borderColor: COL[l.k], backgroundColor: COL[l.k], borderWidth: 2.2, pointRadius: 0, pointHitRadius: 6, order: 1});
  });
  draw(c, {type: 'line', data: {datasets: ds}, options: {interaction: {mode: 'nearest', intersect: false, axis: 'y'},
    plugins: {tooltip: {callbacks: {title: () => '', label: x => `${x.dataset.label}: ${x.dataset._t}`}}},
    scales: {x: timeAxis(t0, t1, 12), y: axis('% thuế nhập khẩu', {beginAtZero: true, suggestedMax: 22})}}});
  const zero = F.eu.filter(l => !l.linear), last = F.eu.find(l => l.linear);
  const mLeft = Math.max(0, Math.round((T(last.zero) - Date.now()) / DAY / 30.4375));
  finish(c, 'Trung tâm WTO – chuyên san EVFTA ngành thủy sản (VASEP, QII/2021); Trung tâm WTO, VCCI về cam kết thủy sản của CPTPP',
    `${zero.filter(l => l.zero <= TODAY).length}/${zero.length} nhóm dòng thuế tôm đông lạnh đã về 0% ở EU (từ ${dmy(zero[0].zero)} với mức cơ sở ${nf(zero[0].from)}–${nf(zero[1].from)}%, từ ${dmy(zero[2].zero)} với dòng ${nf(zero[2].from)}%); tôm chế biến 1605 21 (cơ sở ${nf(last.from)}%) về 0% ngày ${dmy(last.zero)}${mLeft ? `, còn ${mLeft} tháng` : ''}; Nhật Bản, Canada 0% từ ${dmy(F.cptpp_in_force)}.`,
    `EVFTA có hiệu lực ${dmy(F.evfta_in_force)}. Theo chuyên san, tôm đông lạnh nhóm 12% và 20% về 0% ngay khi hiệp định có hiệu lực, dòng 0306 17 94 (18%) về 0% sau 5 năm, tôm chế biến 1605 21 (20%) về 0% sau 7 năm theo lộ trình cắt đều. Chart chỉ vẽ các dòng tôm có nêu trong chuyên san, thuế quan cơ sở theo biểu EU lúc ký. CPTPP: tôm Việt Nam vào Nhật Bản và Canada 0% ngay khi hiệp định có hiệu lực với Việt Nam. Thuế của Ecuador, Ấn Độ, Indonesia vào EU không đưa vào chart.`);
  reg('policy:fta', [{q: 'EVFTA, CPTPP đưa thuế tôm vào EU, Nhật Bản, Canada về 0% khi nào?', id: 'sf-q-shp-fta',
    meta: '% thuế nhập khẩu · EU theo lộ trình EVFTA · Nhật Bản, Canada theo CPTPP', take: ['ts-cs-06']}]);
}

window.ShrimpKit = {sections, charts};
})();
