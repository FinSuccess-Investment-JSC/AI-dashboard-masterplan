/* Điện · Tổng quan ngành (#mt1), 5 sub-tab: 00 Bản đồ ngành · 01 Chuỗi giá trị theo công nghệ · 02 Doanh nghiệp niêm yết
   (định giá, hiệu quả, lợi nhuận + bảng so sánh) · 03 Triển vọng (nguồn cung mới, luận điểm, lịch).
   Sub-tab Bức tranh hiện tại đã bỏ 23/11/2026 theo yêu cầu người dùng (trạng thái ngành xem ở tab Bức tranh ngành); khóa cũ ?ov=pulse mở Bản đồ ngành.
   Số liệu và quy tắc dùng chung: window.POWER_CORE (xuất từ assets/power-picture.js). Nội dung định tính, ngưỡng, mã và luận điểm:
   window.POWER_OVERVIEW (data/power-overview.json → scripts/build_power_overview.py). Chính sách: window.POWER_POLICY. Lớp hình ảnh:
   assets/power-overview-visual.js. Không tạo số khi thiếu dữ liệu. Card cũ của tab được DỜI, không xóa.
   Deep-link: Dien/?ov=<map|tech|unit|transmission|forward>[&t=&s=]#mt1. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'power') return;
const P = window.POWER_CORE, O = window.POWER_OVERVIEW;
if (!P || !O) return;
const {rec, fin, sum, mean, nf, sg, pc, pp, esc, el, dm, ml, ms, dim, back, link, block, refit, EVN_URL, SRC, M, PERIODS, CMP, months, monthCmp,
  pmaxYtd, accel, oniLast, oni3, ensoState, H, reservoir5y, resYoY, fmp, fmpLast, fmpPrev, fmpLy, coal3, jkm3, hh3, capItems, pipelineShare,
  shortfallYears, shortfallMw, tariffDates, tariffVals, lastDay, LV, tag, lines, gap, mount, G, thermal, topContrib} = P;
const POL = window.POWER_POLICY || {};
const T = Object.fromEntries(Object.entries(O.thresholds).map(([k, v]) => [k, v.value]));
const GROUP = Object.fromEntries(O.groups.map(g => [g.id, g]));
const SOURCES = ['hydro', 'coal', 'gas', 're'];
const plain = s => String(s ?? '').replace(/\[\[([^\]]+)\]\]/g, '$1');
const stockUrl = t => O.stock_dashboards.paths[t] ? O.stock_dashboards.base + O.stock_dashboards.paths[t] : null;
const chip = (t, title) => { const u = stockUrl(t); return u ? `<a class="ov-tk" href="${u}" target="_blank" rel="noopener" title="${esc(title || 'Mở trang phân tích cổ phiếu ' + t)}">${t}<span aria-hidden="true">↗</span></a>` : `<span class="ov-tk" title="${esc(title || 'Chưa có trang phân tích cổ phiếu')}">${t}</span>`; };
const expo = g => O.companies.flatMap(c => c.exposure.filter(e => e.group === g).map(e => ({t: c.ticker, ...e})));
const NOAA_URL = 'https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml';
const PGV_NOTE = 'FMP: PGV, PV Power, tự tính bình quân tháng';
const ymd = d => d.toISOString().slice(0, 10);
const TODAY = ymd(new Date());

/* ===================== 1. Số liệu riêng của Tổng quan ===================== */
const ytd = CMP.ytd?.ok ? CMP.ytd : null, q3 = CMP.q?.ok ? CMP.q : null, y12 = CMP.y?.ok ? CMP.y : null;
// Tăng trưởng cùng kỳ theo tháng (chỉ tháng có ≥80% ngày đối chiếu).
const yoyMonths = months.filter(m => m.m <= M && monthCmp.get(m.m)?.ok).map(m => ({m: m.m, yoy: monthCmp.get(m.m).yoy, c: monthCmp.get(m.m)}));
// Bình quân ngày theo tháng của một nguồn (hoặc tổng) cho năm hiện tại, năm trước và trung bình các năm trước nữa.
function seasonal(k) {
  const Y = M ? +M.slice(0, 4) : null; if (!Y) return null;
  const val = (y, mm) => { const r = months.find(x => x.m === `${y}-${mm}`); if (!r || r.m > M) return null; return k === 'out' ? (r.days / r.n >= 0.8 ? r.avg : null) : (r.mixDays / r.n >= 0.8 ? r.avgSrc[k] : null); };
  const mmList = Array.from({length: 12}, (_, i) => String(i + 1).padStart(2, '0'));
  const base = [], used = new Set();
  const avg = mmList.map(mm => { const v = []; for (let y = Y - 4; y < Y - 1; y++) { const x = val(y, mm); if (fin(x)) { v.push(x); used.add(y); } } return v.length ? mean(v) : null; });
  return {Y, cats: mmList.map(mm => 'T' + +mm), cur: mmList.map(mm => val(Y, mm)), prev: mmList.map(mm => val(Y - 1, mm)), avg, avgYears: [...used].sort()};
}
const wb = rec('wb_energy_monthly');
const wbYoY = (field, period) => { const a = wb.find(r => r.date.slice(0, 7) === period), b = wb.find(r => r.date.slice(0, 7) === back(period + '-01').slice(0, 7)); return a && b && fin(a[field]) && fin(b[field]) ? (a[field] / b[field] - 1) * 100 : null; };
const fmpYoY = fmpLast && fmpLy ? (fmpLast.fmp / fmpLy.fmp - 1) * 100 : null;
const fmpMoM = fmpLast && fmpPrev ? (fmpLast.fmp / fmpPrev.fmp - 1) * 100 : null;
const tLast = tariffVals?.at(-1), tPrev = tariffVals?.at(-2), tChg = tLast && tPrev ? (tLast / tPrev - 1) * 100 : null;
const mkt = POL.market?.components || [], comp = id => mkt.find(c => c.item.includes(`[[${id}]]`));
const capTotal = capItems ? sum(capItems.map(x => x[1])) : null;
const capRe = capItems?.find(x => /tái tạo/i.test(x[0]))?.[1];
const thQ = thermal('q'), thY = thermal('ytd');

/* ===================== 2. Bộ quy tắc nhận định (Insight Engine) ===================== */
// Mỗi nhận định: quan sát → so sánh → diễn giải → hàm ý → kiểm chứng → nguồn & độ tin cậy. Thiếu dữ liệu thì không kích hoạt.
const INS = [];
const add = o => INS.push({seg: [], conf: 'Trung bình', ...o});
if (ytd) {
  const st = ytd.yoy >= T.demand_strong_pct ? 'support' : ytd.yoy < 0 ? 'risk' : 'note';
  const ac = accel ? accel.now - accel.before : null;
  const acTxt = ac == null ? '' : Math.abs(ac) < T.demand_accel_pp ? 'giữ nhịp' : ac > 0 ? 'tăng tốc' : 'giảm tốc';
  const structural = q3 && y12 && q3.yoy > T.structural_pct && y12.yoy > T.structural_pct;
  add({id: 'demand', kind: st, seg: ['coal', 'gas', 'grid'], lv: 'A', title: 'Phụ tải',
    obs: `Sản lượng hệ thống ${esc(PERIODS.ytd.name)} <b>${pc(ytd.yoy)}</b> so cùng kỳ (${ytd.n}/${ytd.total} ngày đối chiếu).`,
    cmp: accel ? `3 tháng gần nhất ${pc(accel.now)} so với ${pc(accel.before)} của 3 tháng liền trước → <b>${acTxt}</b>${y12 ? `; 12 tháng trượt ${pc(y12.yoy)}` : ''}.` : '',
    interp: structural ? 'Tăng trưởng 3 tháng và 12 tháng cùng dương rõ: xu hướng kéo dài, không chỉ do mùa vụ (so cùng kỳ đã loại phần mùa vụ).' : 'Tăng trưởng 3 tháng và 12 tháng chưa cùng vượt ngưỡng: chưa đủ để gọi là xu hướng cấu trúc.',
    impl: 'Nguồn biên (than, khí) có thêm sản lượng ngoài Qc nếu thủy điện và NLTT không đáp ứng phần tăng thêm; nhu cầu đầu tư nguồn, lưới tăng theo trung hạn.',
    valid: 'Tăng trưởng 3 tháng tới; công suất đỉnh mùa nóng 2027; nguồn nào đóng góp phần tăng thêm.', src: link(EVN_URL, 'EVN · bản tin ngày'), asOf: lastDay, conf: 'Cao'});
}
if (pmaxYtd?.yoy != null && ytd && pmaxYtd.yoy - ytd.yoy > T.peak_gap_pp) add({id: 'peak', kind: 'risk', seg: ['gas', 'hydro', 'grid'], lv: 'B', title: 'Công suất đỉnh',
  obs: `Pmax từ đầu năm ${nf(pmaxYtd.cur.pmax, 0)} MW (${dm(pmaxYtd.cur.date)}), <b>${pc(pmaxYtd.yoy)}</b> so đỉnh cùng khoảng năm trước; điện năng ${pc(ytd.yoy)}.`,
  cmp: `Pmax tăng nhanh hơn điện năng ${pp(pmaxYtd.yoy - ytd.yoy)}.`, interp: 'Áp lực dồn vào công suất giờ cao điểm hơn là tổng điện năng.',
  impl: 'Nguồn điều tiết được giờ cao điểm (thủy điện hồ lớn, khí) và lưới truyền tải chịu áp lực; dự phòng mùa nóng 2027 mỏng hơn.', valid: 'Công suất đỉnh T4–T7/2027; công suất khả dụng (trang chưa có).', src: link(EVN_URL, 'EVN'), asOf: lastDay, conf: 'Trung bình'});
if (resYoY && reservoir5y) {
  const dry = resYoY.med < T.hydro_dry_inflow_pct && reservoir5y.med < 0, wet = resYoY.med > 0 && reservoir5y.med > 0;
  add({id: 'hydro', kind: dry ? 'risk' : wet ? 'support' : 'note', seg: ['hydro'], lv: 'A', title: 'Thủy văn',
    obs: `Nước về hồ ${esc(resYoY.span)} trung vị <b>${pc(resYoY.med, 0)}</b> so cùng kỳ (${resYoY.low}/${resYoY.n} hồ thấp hơn).`,
    cmp: `${ml(reservoir5y.month)}: ${pc(reservoir5y.med, 0)} so trung bình 5 năm, ${reservoir5y.below}/${reservoir5y.n} hồ dưới trung bình.`,
    interp: dry ? 'Nước về thấp hơn cả năm trước lẫn trung bình 5 năm: khả năng phát thủy điện các tháng tới nghiêng về thấp hơn.' : wet ? 'Nước về cao hơn năm trước và trung bình 5 năm: thuận cho sản lượng thủy điện.' : 'Chưa đồng thời lệch một chiều so năm trước và trung bình 5 năm: chưa kết luận thủy văn bất lợi hay thuận lợi.',
    impl: dry ? 'Thủy điện chịu rủi ro sản lượng mùa khô; lợi nhuận thủy điện nhạy với sản lượng vì chi phí gần như cố định.' : 'Theo dõi mực nước cuối mùa tích nước trước khi suy ra sản lượng mùa khô.',
    valid: 'Nước về T12–T2; mực nước hồ lớn so mực nước dâng bình thường.', src: 'EVN · hồ chứa', asOf: H?.last_observation, conf: 'Cao'});
  if (dry) add({id: 'thermal-sub', kind: 'support', seg: ['coal', 'gas'], lv: 'C', title: 'Huy động bù',
    obs: thQ ? `Than + khí 3 tháng gần nhất ${pc(thQ.yoy)} so cùng kỳ.` : 'Chưa đủ ngày đối chiếu than + khí.', cmp: '',
    interp: 'Khi thủy điện thiếu nước, hệ thống thường huy động thêm than rồi khí (quan sát lịch sử, chưa phải quan hệ nhân quả đã kiểm chứng).',
    impl: 'Nhiệt điện có thể tăng sản lượng nếu đáp ứng điều độ, nhiên liệu và tính kinh tế; lợi nhuận còn phụ thuộc Qc, FMP và chi phí nhiên liệu.', valid: 'Sản lượng than, khí các tháng mùa khô; FMP; giá than nhập.', src: link(EVN_URL, 'EVN'), asOf: lastDay});
}
if (oniLast && Math.abs(oniLast.oni) >= 0.5) add({id: 'enso', kind: oniLast.oni >= 0.5 ? 'risk' : 'support', seg: ['hydro'], lv: 'B', title: 'ENSO',
  obs: `ONI ${oniLast.season} ${oniLast.year} <b>${sg(oniLast.oni, 2)} °C</b> (${ensoState(oniLast.oni)})${oni3 ? `, 3 mùa trước ${sg(oni3.oni, 2)}` : ''}.`, cmp: '',
  interp: oniLast.oni >= 0.5 ? 'El Niño thường đi kèm mùa khô ít mưa hơn ở Việt Nam (quan hệ lịch sử); không dùng ONI để dự báo định lượng lưu lượng hồ.' : 'La Niña thường đi kèm mưa nhiều hơn (quan hệ lịch sử).',
  impl: 'Không suy thẳng ONI → lợi nhuận nhiệt điện: cần thêm nước về, huy động thực tế và giá.', valid: 'ONI các mùa tới; nước về hồ.', src: link(NOAA_URL, 'NOAA CPC'), asOf: oniLast.date, conf: 'Cao'});
if (q3) {
  const h = q3.get('hydro'), co = q3.get('coal'), ga = q3.get('gas');
  if (h.dpp <= -T.mix_shift_pp && co.dpp + ga.dpp >= T.mix_shift_pp) add({id: 'mix', kind: 'note', seg: ['hydro', 'coal', 'gas'], lv: 'A', title: 'Cơ cấu huy động',
    obs: `3 tháng gần nhất: tỷ trọng thủy điện ${pp(h.dpp)}, than ${pp(co.dpp)}, khí & dầu ${pp(ga.dpp)} so cùng kỳ.`, cmp: '',
    interp: 'Cơ cấu huy động dịch chuyển từ thủy điện sang nhiệt điện.', impl: 'Cần đối chiếu FMP và chi phí nhiên liệu trước khi đánh giá lợi nhuận nhiệt điện.', valid: 'Tỷ trọng thủy điện khi mùa khô bắt đầu.', src: link(EVN_URL, 'EVN'), asOf: lastDay, conf: 'Cao'});
  else if (h.dpp >= T.mix_shift_pp && co.dpp + ga.dpp <= -T.mix_shift_pp) add({id: 'mix', kind: 'note', seg: ['hydro', 'coal', 'gas'], lv: 'A', title: 'Cơ cấu huy động',
    obs: `3 tháng gần nhất: tỷ trọng thủy điện ${pp(h.dpp)}, than ${pp(co.dpp)}, khí & dầu ${pp(ga.dpp)} so cùng kỳ.`, cmp: '',
    interp: 'Huy động nghiêng về thủy điện (nguồn rẻ) khi nước về thuận.', impl: 'Nhiệt điện bị huy động ít hơn ngoài Qc.', valid: 'Tỷ trọng thủy điện mùa khô.', src: link(EVN_URL, 'EVN'), asOf: lastDay, conf: 'Cao'});
  // Phân kỳ: nhóm nguồn tăng khác hẳn tăng trưởng hệ thống.
  SOURCES.forEach(k => { const x = q3.get(k); if (x?.yoy == null) return; const d = x.yoy - q3.yoy; if (Math.abs(d) < T.divergence_pp) return;
    add({id: 'div-' + k, kind: 'note', seg: [k], lv: 'A', title: 'Phân kỳ với phụ tải', obs: `${esc(GROUP[k].label)} 3 tháng ${pc(x.yoy)} so với hệ thống ${pc(q3.yoy)} (${pp(d)}).`, cmp: '',
      interp: d > 0 ? 'Nhóm nguồn này đáp ứng phần lớn hơn mức tăng của phụ tải.' : 'Nhóm nguồn này giảm vai trò dù phụ tải tăng.', impl: '', valid: 'Đóng góp tăng trưởng theo nguồn (tab Bức tranh ngành › Huy động).', src: link(EVN_URL, 'EVN'), asOf: lastDay, conf: 'Cao'}); });
}
if (fmpYoY != null && Math.abs(fmpYoY) >= T.fmp_move_pct) add({id: 'fmp', kind: fmpYoY > 0 ? 'support' : 'risk', seg: ['hydro', 'coal', 'gas'], lv: 'A', title: 'Giá thị trường',
  obs: `FMP ${ml(fmpLast.period)} <b>${nf(fmpLast.fmp, 0)} đ/kWh</b>, ${pc(fmpYoY)} so cùng kỳ${fmpMoM != null ? `, ${pc(fmpMoM)} so tháng trước` : ''}.`, cmp: '',
  interp: fmpYoY > 0 ? 'Giá thị trường cao hơn cùng kỳ: có lợi cho phần sản lượng bán ngoài Qc.' : 'Giá thị trường thấp hơn cùng kỳ: bất lợi cho phần bán ngoài Qc.',
  impl: 'Chỉ nhà máy tham gia trực tiếp thị trường, có điện năng ngoài Qc đáng kể và FMP vượt chi phí biến đổi mới hưởng/chịu tác động.', valid: 'FMP các tháng mùa khô; Qc 2027.', src: PGV_NOTE, asOf: fmpLast.period, conf: 'Trung bình'});
[['coal', coal3, 'Than Newcastle', 'USD/tấn', 1], ['gas', jkm3, 'LNG JKM', 'USD/MMBtu', 2]].forEach(([k, x, name, unit, d]) => {
  if (!x || Math.abs(x.pct) < T.fuel_move_pct) return;
  add({id: 'fuel-' + k, kind: x.pct > 0 ? 'risk' : 'support', seg: [k], lv: 'C', title: 'Giá nhiên liệu',
    obs: `${name} ${nf(x.now, d)} ${unit} (${dm(x.date)}), <b>${pc(x.pct)}</b> trong ≈3 tháng.`, cmp: '',
    interp: x.pct > 0 ? 'Chi phí biến đổi tham chiếu tăng mạnh.' : 'Chi phí biến đổi tham chiếu giảm mạnh.',
    impl: `Tác động lên biên ${esc(GROUP[k].label.toLowerCase())} tùy mức chuyển ngang chi phí nhiên liệu trong PPA và phần bán ngoài Qc; không mặc định biên giảm tương ứng.`,
    valid: 'Biên gộp quý của nhà máy; FMP; giá nhiên liệu theo hợp đồng.', src: 'ICE (hợp đồng tương lai)', asOf: x.date, conf: 'Trung bình'});
});
// Giá điện và chi phí đầu vào phân kỳ (cùng tháng FMP, so cùng kỳ): FMP và than Úc/LNG Nhật (World Bank) đổi ngược chiều, mỗi bên ≥ ngưỡng FMP.
if (fmpYoY != null) {
  const cy = wbYoY('coal_au', fmpLast.period), ly = wbYoY('lng_japan', fmpLast.period);
  const opp = v => v != null && Math.abs(v) >= T.fmp_move_pct && Math.abs(fmpYoY) >= T.fmp_move_pct && Math.sign(v) !== Math.sign(fmpYoY);
  if (opp(cy) || opp(ly)) add({id: 'spread', kind: fmpYoY > 0 ? 'support' : 'risk', seg: ['coal', 'gas'], lv: 'B', title: 'Giá điện so với chi phí',
    obs: `${ml(fmpLast.period)}: FMP ${pc(fmpYoY)}, than Úc ${pc(cy)}, LNG Nhật ${pc(ly)} so cùng kỳ (World Bank).`, cmp: '',
    interp: fmpYoY > 0 ? 'Giá điện thị trường tăng trong khi chi phí nhiên liệu tham chiếu giảm: chênh lệch giá − chi phí mở rộng.' : 'Giá điện thị trường giảm trong khi chi phí nhiên liệu tham chiếu tăng: chênh lệch thu hẹp.',
    impl: 'Có ý nghĩa với phần bán ngoài Qc của nhà máy nhiệt điện; xem chênh lệch giá điện – chi phí nhiên liệu ước tính ở tab Bức tranh ngành › Giá & biên.', valid: 'Chênh lệch FMP − chi phí nhiên liệu biến đổi.', src: 'PGV, PV Power · World Bank', asOf: fmpLast.period});
}
if (tChg != null && tChg < 0) add({id: 'retail', kind: 'risk', seg: ['hydro', 'coal', 'gas', 're'], lv: 'C', title: 'Giá bán lẻ & EVN',
  obs: `Giá bán lẻ bình quân ${nf(tLast, 2)} đ/kWh từ ${esc(tariffDates.at(-1))}, <b>${pc(tChg)}</b> so mức trước.`, cmp: '',
  interp: 'Doanh thu của EVN giảm theo giá bán lẻ trong khi chi phí mua điện phụ thuộc nhiên liệu và cơ cấu huy động.',
  impl: 'Rủi ro với nhà máy là kỳ thu tiền từ EPTC kéo dài, không phải doanh thu mất đi; trang chưa có dữ liệu phải thu để kiểm chứng.', valid: 'Kết quả tài chính EVN 2026; phải thu tiền điện trong BCTC doanh nghiệp.', src: 'QĐ của EVN/Bộ Công Thương', asOf: null, conf: 'Thấp'});
const insOf = (...ids) => INS.filter(i => ids.includes(i.id) || ids.some(x => x.endsWith('*') && i.id.startsWith(x.slice(0, -1))));

/* ===================== 3. Khung giao diện ===================== */
const KIND = {support: ['Hỗ trợ', 'ov-k-up'], risk: ['Rủi ro', 'ov-k-dn'], note: ['Theo dõi', 'ov-k-nt']};
const insLine = i => `<li><span class="ov-k ${KIND[i.kind][1]}">${KIND[i.kind][0]}</span> ${tag(i.lv)} <b>${esc(i.title)}:</b> ${i.obs}${i.cmp ? ' ' + i.cmp : ''}</li>`;
function insBlock(i) {
  return `<details class="ov-ins"><summary>${insLine(i).slice(4, -5)}</summary><dl>
    ${[['Quan sát', i.obs], ['So sánh', i.cmp], ['Diễn giải', i.interp], ['Hàm ý đầu tư', i.impl], ['Kiểm chứng', i.valid],
      ['Nguồn & độ tin cậy', `${i.src || ''}${i.asOf ? ' · dữ liệu ' + esc(/^\d{4}-\d\d-\d\d$/.test(i.asOf) ? dm(i.asOf) : /^\d{4}-\d\d$/.test(i.asOf) ? ml(i.asOf) : i.asOf) : ''} · độ tin cậy ${esc(i.conf)}`]].filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></details>`;
}
// Khối ngắn đầu mỗi section: Đổi gì? · Vì sao quan trọng? · Theo dõi gì? (mỗi mục 1–3 câu).
// Bản visual-first: bỏ khối chữ "Đổi gì / Vì sao / Theo dõi" hiển thị mặc định (kết luận đã nằm ở takeaway của từng chart).
const wwh = () => document.createDocumentFragment();
function sec(id, num, q, body, opts = {}) {
  const s = el('section', 'ov-sec'); s.id = 'ov-' + id;
  s.innerHTML = `<header class="ov-sh"><span class="ov-num">${esc(num)}</span><div><h3>${esc(q)}</h3>${opts.sub ? `<p>${opts.sub}</p>` : ''}</div></header>`;
  [].concat(body).filter(Boolean).forEach(n => s.append(typeof n === 'string' ? el('div', '', n) : n));
  if (opts.method) s.append(el('details', 'ov-an ov-method', `<summary>Dữ liệu & phương pháp</summary><div>${opts.method}</div>`));
  return s;
}
const card = (id, cls, html) => { const c = el('div', 'card ' + cls, html); if (id) Object.assign(c.dataset, {blockId: id, updateKind: 'public', cadence: 'daily', refreshStatus: 'snapshot'}); return c; };
const goDetail = (key, text = 'Xem phân tích chi tiết') => key ? `<a class="ov-more" href="?section=${key}#mt2" data-pp-go="${key}">${esc(text)} →</a>` : '';
const goPolicy = (g, text = 'Xem ở mục Chính sách') => g ? `<a class="ov-more" href="?section=policy&policy=${g}#mt2" data-ov-policy="${g}">${esc(text)} →</a>` : '';
// Sparkline SVG: đường chính, đường tham chiếu (đứt), vạch 0; không trục, số chi tiết ở dòng chú thích.
function spark(series, o = {}) {
  const W = 260, Hh = 54, all = series.flatMap(s => s.v).filter(fin); if (all.length < 2) return '<span class="muted">Chưa đủ điểm dữ liệu.</span>';
  let lo = Math.min(...all, o.zero ? 0 : Infinity), hi = Math.max(...all, o.zero ? 0 : -Infinity); if (hi === lo) hi = lo + 1;
  const n = Math.max(...series.map(s => s.v.length)), x = i => 4 + i * (W - 8) / Math.max(1, n - 1), y = v => 4 + (hi - v) * (Hh - 8) / (hi - lo);
  const path = v => v.map((p, i) => fin(p) ? `${x(i).toFixed(1)},${y(p).toFixed(1)}` : null).reduce((a, p) => { if (!p) { a.push([]); } else a.at(-1).push(p); return a; }, [[]]).filter(a => a.length).map(a => `<polyline points="${a.join(' ')}"/>`).join('');
  const last = series[0].v.map((v, i) => [v, i]).filter(p => fin(p[0])).at(-1);
  return `<svg class="ov-spark" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" role="img" aria-label="${esc(o.aria || '')}">${o.zero && lo < 0 && hi > 0 ? `<line class="ov-sp-zero" x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}"/>` : ''}` +
    series.map((s, k) => `<g class="ov-sp-${k ? 'ref' : 'main'}" style="--c:${s.c || '#2938A8'}">${path(s.v)}</g>`).join('') + (last ? `<circle cx="${x(last[1])}" cy="${y(last[0])}" r="3" style="fill:${series[0].c || '#2938A8'}"/>` : '') + '</svg>';
}
const kv = (label, value, unit, sub, cls = '') => `<div class="ov-kv"><span>${esc(label)}</span><b class="${cls}">${value}${unit ? `<small> ${esc(unit)}</small>` : ''}</b><em>${sub || ''}</em></div>`;
const cls = (v, th = 0) => v == null ? '' : v > th ? 'up' : v < -th ? 'dn' : '';
const renders = {};

/* ===================== 4. Bối cảnh chung cho lớp hình ảnh ===================== */
const VIS = window.PowerOverviewVisual;
const chips = g => expo(g).map(e => chip(e.t, `${e.t} · ${e.role}: ${e.note}`)).join(' ');
const ctx = {P, O, POL, chip, expo, chips, insLine, insFor: g => INS.filter(i => i.seg.includes(g)), onState: null};
/* ===================== 5. 00 · Bản đồ ngành ===================== */
function mapPane(p) {
  const host = card('dien-ov-map', 'ov-imap', '');
  if (VIS) VIS.map(host, ctx); else host.append(gap('không tải được module hình ảnh.'));
  // 0.2 Sơ đồ chuỗi giá trị và vị trí doanh nghiệp niêm yết (thẻ value-chain-card dùng chung, cùng dạng trang Dầu khí):
  // đưa lại 25/11/2026 theo yêu cầu người dùng, hiện thẳng dưới mục 0.1 (không thu gọn).
  // 02/12/2026: bỏ mục 0.2 "Các doanh nghiệp nằm trên chuỗi giá trị thế nào?" (trùng cấu trúc với 0.1); doanh nghiệp gắn thẳng vào nút phát điện ở 0.1.
  // Thẻ value-chain-card gốc vẫn ở trong trang (không xóa dữ liệu), chỉ không đưa lên Bản đồ ngành.
  const vc = null;
  // Công suất đặt khác sản lượng thực phát
  const PC = window.POWER_COLORS || {};
  const MIX = [['coal', 'Than', PC.coal || '#3d4653'], ['hydro', 'Thủy điện', PC.hydro || '#2938A8'], ['re', 'Gió & mặt trời', PC.wind || '#2a9fa3'], ['gas', 'Khí, dầu & khác', PC.gas || '#b07a1e'], ['imports', 'Nhập khẩu', PC.import || '#9AA3BD']];
  const gm = card('dien-ov-genmix', 'ov-genmix', `<div class="ov-ctl" role="group" aria-label="Kỳ so sánh">${Object.entries(PERIODS).map(([k, x]) => `<button type="button" data-p="${k}" aria-pressed="${k === 'ytd'}">${esc(x.label)}</button>`).join('')}</div><div class="ov-bars"></div><div class="ov-legend">${MIX.map(m => `<span><i style="background:${m[2]}"></i>${m[1]}</span>`).join('')}</div><p class="ov-note"></p>`);
  const bars = gm.querySelector('.ov-bars');
  const bar = (label, parts, sub, unit) => { const t = sum(parts.map(x => x[1] || 0)); return `<div class="ov-gbar"><div class="ov-bar-l"><b>${esc(label)}</b><small>${sub}</small></div><div class="ov-bar-t" role="img" aria-label="${esc(label)}: ${parts.map(x => `${x[0]} ${nf(x[1] / t * 100, 1)}%`).join(', ')}">${parts.filter(x => x[1] > 0).map(x => `<i style="width:${x[1] / t * 100}%;background:${MIX.find(m => m[1] === x[0])[2]}" title="${esc(x[0])}: ${nf(x[1], 0)} ${unit} (${nf(x[1] / t * 100, 1)}%)">${x[1] / t > 0.07 ? nf(x[1] / t * 100, 0) + '%' : ''}</i>`).join('')}</div></div>`; };
  const draw = k => { const r = CMP[k]; gm.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === k)));
    if (!r?.n) { bars.replaceChildren(gap('chưa đủ ngày đối chiếu.')); return; }
    const gen = key => MIX.map(([mk, name]) => [name, mk === 'gas' ? r.get('gas')[key] + r.get('other')[key] : r.get(mk)[key]]);
    bars.innerHTML = (capItems ? bar('Công suất đặt cuối 2025', [['Than', capItems[0][1]], ['Thủy điện', capItems[1][1]], ['Gió & mặt trời', capItems[2][1]], ['Khí, dầu & khác', capItems[3][1]]], `${nf(capTotal, 0)} MW · nhà máy trong nước, không gồm nhập khẩu`, 'MW') : '') +
      bar('Sản lượng ' + PERIODS[k].name, gen('cur'), `${nf(r.curT, 0)} triệu kWh · toàn hệ thống, gồm nhập khẩu`, 'triệu kWh') + bar('Cùng kỳ năm trước', gen('prev'), `${nf(r.prevT, 0)} triệu kWh · cùng ngày đối chiếu`, 'triệu kWh');
  };
  gm.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => draw(b.dataset.p)));
  renders.map.push(() => draw('ytd'));
  p.append(sec('map', '0.1', 'Điện đi từ đâu, tiền đi qua ai, ai quyết định huy động?', host, {sub: 'Ba lớp luồng tách riêng, bật/tắt từng lớp. Bấm một loại hình để mở chuỗi giá trị chi tiết.',
      method: 'Tỷ trọng sản lượng từ đầu năm theo bản tin vận hành ngày EVN (cùng ngày đối chiếu với tab Bức tranh ngành; gió và mặt trời tách từ số EVN, mái nhà là số EVN ước tính). Khí, dầu và LNG gộp trong bản tin EVN. Vai trò các đơn vị theo Luật Điện lực 61/2024, TT 29/2026/TT-BCT và bảng 18 doanh nghiệp.'}),
    techSec(),
    sec('mix', '0.3', 'Công suất đặt khác sản lượng thực phát thế nào?', gm, {method: 'Công suất đặt cuối 2025 theo biểu đồ "Công suất nguồn cuối 2025" (Bức tranh ngành › Cung dài hạn); "Khí, dầu & khác" là phần còn lại của tổng 87.600 MW; nhóm NLTT của công suất đặt có thể gồm sinh khối, điện rác. Sản lượng: các ngày có bản tin đủ nguồn ở cả hai năm.'}));
  // 0.4 Bản đồ phân bổ nguồn điện (26/11/2026, theo yêu cầu người dùng): module power-plant-map.js, dữ liệu data/power-plants.js nạp khi mở mục.
  const pm = card('dien-ov-plantmap', 'ov-plantmap', '');
  renders.map.push(() => { if (window.PowerPlantMap) window.PowerPlantMap.mount(pm); else pm.append(gap('không tải được module bản đồ.')); });
  p.append(sec('plants', '0.4', 'Nhà máy điện phân bổ ở đâu, ai sở hữu?', pm, {method: 'Phạm vi: nhiệt điện than, khí, LNG, dầu và điện gió theo danh sách rà soát từng nhà máy (GEM, EVN, MOIT, QĐ 768/QĐ-TTg, chủ đầu tư); thủy điện, điện mặt trời là nhà máy có trên OpenStreetMap (từ 10 MW, cộng các nhà máy nhỏ hơn đã rà từng dòng), cộng tài sản của doanh nghiệp niêm yết và lớp dữ liệu đối chiếu nguồn (rà soát 11/12/2026). Tổng MW không cộng: bản ghi cụm đã tách thành phần, công suất chưa xác minh, nguồn tự dùng công nghiệp (ghi riêng) và nhà máy chỉ có công suất DC (MWp). Tổng trên bản đồ vì vậy thấp hơn công suất đặt toàn hệ thống (không gồm điện mặt trời mái nhà, thủy điện nhỏ). Sở hữu: BCTN, BCTC hợp nhất 2025 và Q3/2026 của từng mã; tỷ lệ là sở hữu kinh tế, qua công ty trung gian thì nhân theo chuỗi. Nhiều mã cùng sở hữu một nhà máy thì công suất vật lý chỉ tính một lần. Miền theo vùng phục vụ của 3 tổng công ty điện lực EVN (ranh giới 63 tỉnh trước sáp nhập 2025). Một số tọa độ là tâm xã hoặc vị trí cụm, ghi rõ trong chi tiết nhà máy.'}));
}

/* ===================== 6. Chuỗi giá trị theo công nghệ: mục 0.3 của Bản đồ ngành ===================== */
// 30/11/2026 theo yêu cầu người dùng: bỏ sub-tab 01 riêng, đưa lên Bản đồ ngành ngay dưới 0.2 (Các doanh nghiệp nằm trên chuỗi giá trị thế nào?).
let techApi = null;
function techSec() {
  const host = card('dien-ov-tech', 'ov-tech', '');
  renders.map.push(() => { if (!VIS) { host.append(gap('không tải được module hình ảnh.')); return; } const u = new URL(location.href); techApi = VIS.tech(host, ctx, u.searchParams.get('t'), u.searchParams.get('s')); });
  return sec('tech', '0.2', 'Mỗi loại nhà máy tạo doanh thu và tốn chi phí ở khâu nào?', host, {sub: 'Chọn loại nhà máy → bấm công đoạn để đổi ô số và biểu đồ.'});
}

/* ===================== 7. 02 · Doanh nghiệp niêm yết ===================== */
// 23/11/2026: người dùng bỏ các khối chữ (heatmap biến số, bản đồ truyền dẫn, ma trận, độ nhạy); chỉ giữ số liệu doanh nghiệp, làm trực quan.
function transmission(p) {
  const host = card('dien-ov-companies', 'ov-companies', '');
  renders.transmission.push(() => { if (VIS?.companies) VIS.companies(host, ctx); else host.append(gap('không tải được module hình ảnh.')); });
  const fc = document.querySelector('#pane-mt1 .financial-comparison');
  const dn = block('dien-03')?.closest('.section') || block('dien-03');
  const dnFold = dn ? el('details', 'research-fold ov-dnfold', '<summary>Bảng 18 doanh nghiệp: tài sản phát điện, biến lợi nhuận, sự kiện 2025–26</summary>') : null;
  if (dnFold) { dnFold.id = 'ov-companies'; dnFold.append(dn); dn.querySelectorAll(':scope .grid.two').forEach(g => { if (!g.children.length) g.remove(); }); }
  // 03/12/2026 theo yêu cầu người dùng: bảng so sánh chi tiết lên trước, khối 18 doanh nghiệp (định giá, hiệu quả, lợi nhuận) xuống cuối tab.
  p.append(sec('tr-data', '2.1', 'So sánh doanh nghiệp', [fc, dnFold].filter(Boolean)),
    sec('co-dash', '2.2', '18 doanh nghiệp điện: định giá, hiệu quả, lợi nhuận', host, {sub: 'Bấm nhóm để lọc mọi biểu đồ.'}));
}

/* ===================== 8. 05 · Forward Monitor ===================== */
const nextSecondThursday = from => { for (let k = 0; k < 3; k++) { const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + k, 1)); d.setUTCDate(1 + ((4 - d.getUTCDay() + 7) % 7) + 7); if (ymd(d) >= ymd(from)) return ymd(d); } return null; };
function releaseDate(r) {
  const now = new Date(TODAY + 'T00:00:00Z');
  if (r.rule === 'second_thursday') return {date: nextSecondThursday(now)};
  if (r.rule === 'first_week') { const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)); return {date: ymd(d), label: '01–07/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear()}; }
  return r.date ? {date: r.date, end: r.end} : {date: null};
}
const REL = Object.fromEntries(O.releases.map(r => [r.id, {...r, ...releaseDate(r)}]));
// Bảng luận điểm (thesisStatus, THESES, nhận định "Luận điểm bị phản bác") bỏ 23/11/2026 cùng mục 4.2; data/power-overview.json vẫn giữ theses.
// Quy hoạch điện VIII điều chỉnh: dùng ở Tổng quan › Triển vọng 3.1 (window.PowerPlan8; bản ở Bức tranh ngành 1.9 bỏ 01/12/2026 vì trùng).
function plan8Card(id) {
  // 4.1 Quy hoạch điện VIII điều chỉnh (QĐ 768/QĐ-TTg): mục tiêu công suất 2030 theo nguồn. Thay biểu đồ và danh sách dự án (23/11/2026, theo yêu cầu người dùng).
  const Q8 = POL.plan || {}, T8 = (Q8.targets || []).filter(t => fin(t.high)).sort((a, b) => b.high - a.high);
  const max8 = Math.max(...T8.map(t => t.high), 1), pct8 = v => (v / max8 * 100).toFixed(2) + '%';
  const leg8 = (Q8.legend || []).filter(l => !/^\|/.test(l.label));
  const proc8 = (Q8.revisions || []).find(r => /thủ tục/i.test(r.item));
  const ol = card(id, 'ov-q8', T8.length ? `
    <div class="ov-q8-k">${(Q8.headline || []).map(([k, v]) => `<div><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('')}</div>
    <h4>Công suất nguồn mục tiêu năm 2030 theo loại hình (MW)</h4>
    <div class="ov-q8-leg">${leg8.map(l => `<span><i style="background:${l.color}"></i>${esc(l.label)}</span>`).join('')}<span><i class="ov-q8-lo"></i>cận dưới</span><span><i class="ov-q8-hi"></i>đến cận trên</span><span><i class="ov-q8-act"></i>công suất thực tế cuối 2025 (EVN ước)</span></div>
    <div class="ov-q8-bars">${T8.map(t => `<div class="ov-q8-r"><span class="ov-q8-l">${esc(t.source)}${t.year && t.year !== '2030' ? `<small>${esc(t.year)}</small>` : ''}</span>
      <div class="ov-q8-t" title="${esc(t.source)}: ${nf(t.low, 0)}${t.high !== t.low ? ' – ' + nf(t.high, 0) : ''} MW${fin(t.actual) ? ` · cuối 2025: ${nf(t.actual, 0)} MW` : ''}"><i style="width:${pct8(t.low)};background:${t.color}"></i>${t.high > t.low ? `<i class="ov-q8-up" style="left:${pct8(t.low)};width:${pct8(t.high - t.low)};background:${t.color}"></i>` : ''}${fin(t.actual) ? `<em style="left:${pct8(t.actual)}"></em>` : ''}</div>
      <span class="ov-q8-v">${nf(t.low, 0)}${t.high !== t.low ? '–' + nf(t.high, 0) : ''}</span></div>`).join('')}</div>
    ${proc8 ? `<p class="ov-cap">Đang điều chỉnh: ${esc(proc8.proposal)} (${esc(proc8.status)}).</p>` : ''}` : '');
  if (!T8.length) ol.hidden = true;
  return ol;
}
window.PowerPlan8 = plan8Card;
function forward(p) {
  const ol = plan8Card('dien-ov-plan8');
  // Lịch văn bản tác động giá điện (23/11/2026, thay bảng luận điểm và lịch catalyst chung): trần khung giá phát điện, giá bán lẻ,
  // quy tắc thị trường (Qc, CAN, trần SMP), DPPA. Đã ban hành: văn bản tab Policy 12 tháng gần nhất; sắp tới: mốc theo quy định, dự thảo.
  const PRICE_REL = ['retail_next', 'market_plan_2027', 'evn_cost', 'fit_review'];
  const isPrice = x => x.policy_category === 'price' || (x.policy_category === 'market' && (x.financial_drivers || []).includes('revenue'));
  const kindOf = x => /ceiling|transitional/.test(x.policy_id) ? 'Trần giá phát điện' : /retail|tariff/.test(x.policy_id) ? 'Giá bán lẻ' : /dppa/.test(x.policy_id) ? 'Mua bán điện trực tiếp' : /fit/.test(x.policy_id) ? 'Giá FIT' : 'Thị trường điện';
  const DIR = {Positive: ['Tích cực', 'up'], Negative: ['Tiêu cực', 'dn'], Mixed: ['Hai chiều', 'nt'], Uncertain: ['Chưa rõ', 'nt']};
  const first = s => String(s || '').split(/(?<=[.;])\s/)[0].replace(/[.;]$/, '');
  const yr = TODAY.slice(0, 4), since = ymd(new Date(Date.parse(TODAY) - 365 * 864e5));
  const docs = (POL.policies || []).filter(x => isPrice(x) && x.policy_status !== 'Draft').map(x => ({...x, d: x.issue_date || x.effective_date || null}))
    .filter(x => x.d ? x.d >= since && x.d <= TODAY : x.policy_name.includes(yr)).sort((a, b) => (b.d || '').localeCompare(a.d || ''));
  const src = x => x.sources?.[0]?.url || x.primary_source_url;
  const tks = x => [...new Set((x.exposed_companies || []).map(e => e.ticker))].slice(0, 6).map(t => chip(t)).join(' ');
  const doneLi = x => { const dr = DIR[x.direction]; return `<li><span class="ov-tl-d" style="--c:#2938A8">${x.d ? dm(x.d) : 'năm ' + yr}</span><div>
      <span class="ov-pc-k">${esc(kindOf(x))}</span>${dr ? ` <span class="ov-k ov-k-${dr[1]}">${dr[0]}</span>` : ''}<b>${esc(x.short_name || x.policy_name)}</b>
      <p>${esc(first(x.radar_change || x.regulatory_change))}.</p><small>${esc(x.document_number || '')}${x.d ? '' : ' · ngày ban hành chưa ghi'}${src(x) ? ` · <a href="${esc(src(x))}" target="_blank" rel="noopener">nguồn</a>` : ''}</small>${tks(x) ? `<div class="ov-pc-t">${tks(x)}</div>` : ''}</div></li>`; };
  const KIND = {scheduled: ['Có hạn theo quy định', '#2938A8'], earliest: ['Sớm nhất theo quy định', '#861C52'], undated: ['Chưa có ngày', '#7a8399'], draft: ['Dự thảo', '#c98a00'], expected: ['Dự kiến', '#c98a00']};
  const linked = new Set(O.releases.map(r => r.policy_id).filter(Boolean));
  const next = [
    ...PRICE_REL.map(id => REL[id]).filter(Boolean).filter(r => !r.date || r.date >= TODAY).map(r => ({date: r.date, label: r.date ? (r.kind === 'earliest' ? 'từ ' : '') + dm(r.date) : '—', text: r.label, kind: r.kind, note: r.basis, url: r.url})),
    ...(POL.policies || []).filter(x => isPrice(x) && x.policy_status === 'Draft' && !linked.has(x.policy_id)).map(x => ({date: null, label: '—', text: x.policy_name, kind: 'draft', note: first(x.impact_mechanism || x.channel), url: src(x)})),
    ...(POL.pending_frameworks || []).map(t => ({date: null, label: '—', text: 'Khung giá chưa ban hành: ' + first(t.split(':')[0]), kind: 'undated', note: first(t.split(':').slice(1).join(':')) || t, url: null}))
  ].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  const nextLi = e => `<li><span class="ov-tl-d" style="--c:${KIND[e.kind]?.[1] || '#7a8399'}">${e.label}</span><div><b>${esc(e.text)}</b><small>${esc(KIND[e.kind]?.[0] || '')}${e.note ? ' · ' + esc(e.note) : ''}${e.url ? ` · <a href="${esc(e.url)}" target="_blank" rel="noopener">nguồn</a>` : ''}</small></div></li>`;
  const tl = card('dien-ov-timeline', 'ov-tl ov-pcal', `<div class="ov-pc-col"><h4>Đã ban hành <small>12 tháng gần nhất · ${docs.length} văn bản</small></h4><ol class="ov-tl-list">${docs.map(doneLi).join('') || '<li><span></span><div class="muted">Chưa có văn bản trong 12 tháng.</div></li>'}</ol></div>
    <div class="ov-pc-col"><h4>Sắp tới <small>mốc theo quy định, dự thảo, khung giá còn thiếu</small></h4><ol class="ov-tl-list">${next.map(nextLi).join('')}</ol></div>`);
  p.append(sec('fw-supply', '3.1', 'Quy hoạch điện VIII đặt mục tiêu công suất bao nhiêu đến 2030?', ol, {sub: 'Quy hoạch điện VIII điều chỉnh (Quyết định 768/QĐ-TTg ngày 15/04/2025): khoảng công suất mục tiêu năm 2030 theo loại hình nguồn.',
      method: 'Mục tiêu theo Quyết định 768/QĐ-TTg (15/04/2025) phê duyệt điều chỉnh Quy hoạch điện VIII; gió ngoài khơi và điện hạt nhân là mốc 2030–2035. Công suất thực tế cuối 2025 theo EVN ước (chỉ có cho thủy điện và nhiệt điện than).'}),
    sec('fw-cal', '3.2', 'Văn bản nào vừa duyệt hoặc sắp có, tác động tới giá điện?', tl, {sub: `Trần khung giá phát điện, giá bán lẻ, quy tắc thị trường (Qc, CAN, trần SMP), mua bán điện trực tiếp.`}));
}

/* ===================== 9. Dựng tab, điều hướng ===================== */
const SECTIONS = [
  ['map', '00', 'Bản đồ ngành', 'Toàn cảnh ngành', 'Điện, tiền và quyết định huy động đi qua những ai?', mapPane],
  // 02 Doanh nghiệp niêm yết dời sang tab lớn Tài chính ngành (#mt14) 25/11/2026 theo yêu cầu người dùng.
  ['forward', '01', 'Triển vọng', 'Nguồn mới, sự kiện sắp tới', 'Điều gì có thể làm thay đổi luận điểm?', forward]
];
// Khóa cũ (bản 5 sub-tab) vẫn mở đúng chỗ.
// Tab Kinh tế đơn vị bỏ 25/11/2026 theo yêu cầu người dùng: khóa cũ ?ov=unit / economics mở Bản đồ ngành.
const ALIAS = {economics: 'map', unit: 'map', mix: 'map', tech: 'map', pulse: 'map'};  // tech: chuỗi giá trị theo công nghệ nay là mục 0.3 của Bản đồ ngành
renders.transmission = [];
SECTIONS.forEach(s => { renders[s[0]] = []; });
/* ===================== 8b. Bản tin dữ liệu đầu Tổng quan (khung .db dùng chung với các ngành khác) ===================== */
// 25/11/2026 theo yêu cầu người dùng: giữ khối Bản tin dữ liệu nhưng chỉ nói đặc điểm lớn của ngành điện
// (cầu, cơ cấu nguồn, giá thị trường, giá bán lẻ), không nêu mã khuyến nghị. Số lấy từ POWER_CORE; thiếu số thì bỏ vế đó.
function powerBrief(pane) {
  const mk = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; if (text != null) n.textContent = text; return n; };
  let db = document.getElementById('dataBrief');
  if (!db) { db = mk('section', 'db card'); db.id = 'dataBrief'; pane.prepend(db); }
  db.replaceChildren();
  const left = mk('div', 'db-l'), right = mk('div', 'db-r'), k = mk('div', 'db-k');
  k.append(mk('span', 'db-dot'), 'Bản tin dữ liệu');
  const y = CMP.ytd?.ok ? CMP.ytd : null, m = CMP.m?.ok ? CMP.m : null;
  const hy = y?.get('hydro'), cy = y?.get('coal'), cm = m?.get('coal');
  const fmpYoY = fmpLast && fmpLy?.fmp ? (fmpLast.fmp / fmpLy.fmp - 1) * 100 : null;
  const tv = tariffVals || [], td = tariffDates || [], tLast = tv.at(-1), tPrev = tv.at(-2), tChg = fin(tLast) && fin(tPrev) ? (tLast / tPrev - 1) * 100 : null;
  const lead = [
    y ? `Nhu cầu điện ${y.yoy < 0 ? 'giảm' : 'tăng'} ${nf(Math.abs(y.yoy), 1)}% từ đầu năm` : null,
    hy && cy ? `nước về ít làm thủy điện ${hy.yoy < 0 ? 'giảm' : 'tăng'} ${nf(Math.abs(hy.yoy), 1)}%, than gánh ${nf(cy.shareCur, 0)}% sản lượng` : null,
    fin(fmpYoY) ? `giá thị trường (FMP) ${fmpYoY >= 0 ? 'cao gấp ' + nf(fmpLast.fmp / fmpLy.fmp, 1) + ' lần' : 'thấp hơn ' + nf(-fmpYoY, 0) + '%'} cùng kỳ` : null,
    fin(tChg) ? `giá bán lẻ bình quân vừa ${tChg < 0 ? 'giảm' : 'tăng'} ${nf(Math.abs(tChg), 0)}% (${td.at(-1)})` : null
  ].filter(Boolean).join('; ');
  left.append(k, mk('div', 'db-tk', 'Điện'), mk('p', 'db-lead', lead ? lead + '.' : ''));
  const mo = (months || []).filter(x => fin(x.avg));
  const cards = [
    y && {h: 'Sản lượng điện từ đầu năm', v: nf(y.curT / 1000, 1), u: 'tỷ kWh', s: `${pc(y.yoy)} so cùng kỳ · ${PERIODS.ytd?.name || ''}`, sp: mo.map(x => x.avg), c: '#2938A8'},
    cm && {h: 'Tỷ trọng nhiệt điện than', v: nf(cm.shareCur, 1), u: '%', s: `${sg(cm.shareCur - cm.sharePrev, 1)} đ.p. so cùng kỳ · thủy điện ${nf(m.get('hydro').shareCur, 1)}% · ${PERIODS.m?.name || ''}`, sp: mo.map(x => x.share?.coal), c: '#3d4653'},
    fmpLast && {h: 'Giá thị trường điện (FMP)', v: nf(fmpLast.fmp, 0), u: 'đ/kWh', s: `${fin(fmpYoY) ? pc(fmpYoY) + ' so cùng kỳ · ' : ''}${ml(fmpLast.period)}`, sp: (fmp || []).slice(-24).map(r => r.fmp), c: '#c98a00'},
    fin(tLast) && {h: 'Giá bán lẻ bình quân', v: nf(tLast, 0), u: 'đ/kWh', s: `${fin(tChg) ? pc(tChg) + ' từ ' : 'từ '}${td.at(-1) || ''}`, sp: tv, c: '#861C52'}
  ].filter(Boolean);
  cards.forEach(x => {
    const b = mk('div', 'db-c card'), v = mk('div', 'db-v', x.v);
    v.append(mk('span', 'db-u', x.u));
    b.append(mk('div', 'db-ch', x.h), v, mk('div', 'db-s', x.s));
    right.append(b);
    const vals = (x.sp || []).filter(fin);
    if (vals.length > 2 && window.ChartTypes?.spark) { const h = mk('div', 'db-spark'); b.append(h); try { ChartTypes.spark(h, vals, x.c); } catch (e) { h.remove(); } }
  });
  db.append(left, right);
  if (!cards.length && !lead) db.remove();
}

function build() {
  const pane = document.getElementById('pane-mt1'); if (!pane || pane.querySelector('.ov-nav')) return;
  const head = pane.querySelector(':scope>.sectionhead');
  // Gỡ khung sub-tab cũ (Chuỗi giá trị / Mô hình kinh doanh / So sánh tài chính / Doanh nghiệp theo dõi) sau khi dời nội dung.
  const oldBar = pane.querySelector(':scope>.pane-subtabs'), oldPanes = [...pane.querySelectorAll(':scope>.pane-subpane')];
  powerBrief(pane);
  if (head) head.innerHTML = `<div><h2 class="sec">Tổng quan ngành điện</h2><p>Nhìn để hiểu ngành, bấm để phân tích: bản đồ ngành (gồm chuỗi giá trị từng công nghệ) → triển vọng. Doanh nghiệp niêm yết ở tab Tài chính ngành.</p></div>`;
  const nav = el('div', 'ov-nav'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Tổng quan ngành: hai bước');
  head ? head.after(nav) : pane.prepend(nav);
  const panes = {}; let anchor = nav;
  SECTIONS.forEach(([key, num, label, tech, q]) => {
    const b = el('button', 'tabbtn ov-tab', `<span>${num}</span>${esc(label)}<small>${esc(tech)}</small>`); b.type = 'button'; b.id = 'mt1-ov-' + key + '-tab'; b.setAttribute('role', 'tab'); b.dataset.ov = key; nav.append(b);
    const p = el('div', 'pane-subpane ov-pane'); p.id = 'mt1-ov-' + key; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.hidden = true; b.setAttribute('aria-controls', p.id);
    p.innerHTML = `<header class="ov-head"><div><span class="ov-k">${num} · ${esc(tech)}</span><h2>${esc(label)}</h2><p>${esc(q)}</p></div>${key !== 'map' ? '<a href="?ov=map#mt1" data-ov-go="map" class="ov-back">← Bản đồ ngành</a>' : ''}</header>`;
    anchor.after(p); anchor = p; panes[key] = p;
  });
  const fin = finTab();
  // Nội dung: dựng lần lượt từng phần.
  SECTIONS.forEach(([key, , , , , fn]) => { try { fn(panes[key]); } catch (e) { panes[key].append(gap('lỗi dựng phần này: ' + esc(e.message))); document.documentElement.dataset.ovError = (document.documentElement.dataset.ovError || '') + key + ':' + e.message + ';'; console.error(e); } });
  // Bản đồ ngành 3 bước (đã có trong luồng chuỗi giá trị), khối mô hình kinh doanh cũ và khung sub-tab cũ.
  pane.querySelector('.business-models')?.remove();
  pane.querySelector('.research-roadmap')?.remove();
  const left = oldPanes.flatMap(w => [...w.children]);
  if (left.length) { const d = el('details', 'research-fold ov-an', '<summary>Nội dung khác của bản trước</summary>'); left.forEach(n => d.append(n)); (fin?.companies || panes.map).append(d); document.documentElement.dataset.ovLeftover = left.map(n => n.dataset.blockId || n.className).join(','); }
  oldPanes.forEach(w => w.remove()); oldBar?.remove();

  // Thanh trên cùng (trạng thái, ngày dữ liệu, nút Nhà đầu tư/Analyst, Đi tới) đã bỏ 12/11/2026 theo yêu cầu người dùng: trùng thanh giá và tab chính.
  // Không còn ẩn lớp Analyst: các phần chi tiết vẫn nằm trong mục thu gọn (details), mở khi cần.

  const keys = SECTIONS.map(s => s[0]), done = new Set(), btns = [...nav.children];
  const select = (key, push) => {
    if (key === 'transmission' || key === 'companies') { fin?.open('companies', push); return; }
    key = ALIAS[key] || key; if (!keys.includes(key)) key = 'map';
    keys.forEach((k, i) => { const on = k === key; panes[k].hidden = !on; btns[i].setAttribute('aria-selected', String(on)); btns[i].tabIndex = on ? 0 : -1; btns[i].classList.toggle('active', on); });
    if (!done.has(key)) { done.add(key); renders[key].forEach(f => { try { f(); } catch (e) { document.documentElement.dataset.ovError = (document.documentElement.dataset.ovError || '') + key + ':' + e.message + ';'; console.error(e); } }); }
    const u = new URL(location.href);
    if (push && u.searchParams.get('ov') !== key) { u.searchParams.set('ov', key); ['section', 'policy', 'm', ...(key !== 'map' ? ['t', 's'] : [])].forEach(x => u.searchParams.delete(x)); history.pushState({ov: key}, '', u.pathname + u.search + '#mt1'); }
    const b = btns[keys.indexOf(key)]; if (b) nav.scrollLeft = Math.max(0, b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2);
    setTimeout(() => window.dispatchEvent(new Event('resize')), 30); refit(panes[key]);
  };
  btns.forEach((b, i) => {
    b.addEventListener('click', () => select(b.dataset.ov, true));
    b.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1, Home: -i, End: btns.length - 1 - i}[e.key]; if (d == null) return; e.preventDefault(); const n = (i + d + btns.length) % btns.length; btns[n].click(); btns[n].focus(); });
  });
  const fromUrl = () => new URL(location.href).searchParams.get('ov');
  addEventListener('popstate', () => { const s = fromUrl(); if (s && location.hash === '#mt1') { window.showMajorTab?.('mt1'); select(s, false); } });
  const jump = (key, node) => { if (key === 'transmission' || key === 'companies') { fin?.open('companies', true); return; } window.showMajorTab?.('mt1'); select(key, true); setTimeout(() => { if (node?.tagName === 'DETAILS') node.open = true; (node || pane).scrollIntoView({block: 'start'}); refit(panes[key]); }, 40); };
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-ov-go]'); if (a) { e.preventDefault(); jump(a.dataset.ovGo); return; }
    const tt = e.target.closest('[data-ov-tech]'); if (tt) { e.preventDefault(); const u = new URL(location.href); u.searchParams.set('t', tt.dataset.ovTech); u.searchParams.delete('s'); history.replaceState(null, '', u.pathname + u.search + location.hash); jump('map', document.getElementById('ov-tech')); techApi?.show(tt.dataset.ovTech); return; }
    const j = e.target.closest('[data-ov-jump]'); if (j) { e.preventDefault(); fin?.open('companies', true); setTimeout(() => { const n = j.dataset.ovJump === 'companies' ? document.getElementById('ov-companies') : document.querySelector('#pane-mt14 .financial-comparison'); if (n?.tagName === 'DETAILS') n.open = true; n?.scrollIntoView({block: 'start'}); }, 60); return; }
    const m = e.target.closest('[data-ov-main]'); if (m) { e.preventDefault(); window.showMajorTab?.(m.dataset.ovMain); window.scrollTo({top: 0}); return; }
    const g = e.target.closest('[data-ov-policy]'); if (g) { e.preventDefault(); window.showMajorTab?.('mt2'); window.PowerPicture?.select('policy', true); setTimeout(() => { document.getElementById('pp-tabbtn-' + g.dataset.ovPolicy)?.click(); window.scrollTo({top: 0}); }, 30); }
  });
  // Trạng thái công nghệ / khâu đang chọn lưu ở ?t=&s= để link thẳng tới từng sơ đồ.
  ctx.onState = ({t, s}) => { const u = new URL(location.href); const ov = u.searchParams.get('ov'); if (ov && ov !== 'map' && ov !== 'tech') return; if (!u.searchParams.has('t') && !ctx.techTouched) { ctx.techTouched = true; return; } /* lần dựng đầu: không gắn ?t=&s= vào URL */ u.searchParams.set('t', t); u.searchParams.set('s', s); history.replaceState(null, '', u.pathname + u.search + location.hash); };
  const s0 = fromUrl();
  if (s0) { if (!location.hash || location.hash === '#' || location.hash === '#mt1') { history.replaceState(null, '', location.pathname + location.search + '#mt1'); window.showMajorTab?.('mt1'); } }
  select(s0 === 'transmission' ? 'map' : (s0 || 'map'), false);
  if (s0 === 'transmission') fin?.open('companies', false);
  if (s0 === 'tech') setTimeout(() => document.getElementById('ov-tech')?.scrollIntoView({block: 'start'}), 1500);  // link cũ ?ov=tech
  // Dính DƯỚI cả thanh tiêu đề lẫn thanh tab chính (--geography-top do research-layout.js tính, tự cập nhật khi đổi kích thước). Trước đây chỉ cộng chiều cao tab chính nên hàng tab con nằm khuất sau thanh tiêu đề (05/12/2026).
  const setTop = () => { nav.style.top = innerWidth > 700 ? 'calc(var(--geography-top, 0px) + 8px)' : 'var(--of-top, 0px)'; };
  setTop(); addEventListener('resize', setTop);
  document.documentElement.dataset.ovReady = '1';
}
/* ===================== 10. Tab lớn Tài chính ngành (#mt14, 25/11/2026) ===================== */
// Theo yêu cầu người dùng: Tài chính ngành (trước là sub-tab 06 của Bức tranh ngành) lên tab lớn cạnh Bức tranh ngành, thêm sub-tab
// Doanh nghiệp niêm yết (trước ở Tổng quan ngành). URL: ?fin=<fin|companies>#mt14; link cũ ?section=finance#mt2, ?ov=transmission#mt1 tự chuyển.
const FIN_TABS = [
  ['fin', '01', 'Tài chính ngành', 'Lợi nhuận, dòng vốn đầu tư, công nợ và dòng tiền của doanh nghiệp phát điện niêm yết, từ BCTC quý.'],
  ['companies', '02', 'Doanh nghiệp niêm yết', 'Định giá, hiệu quả và lợi nhuận của 18 doanh nghiệp điện; so sánh chi tiết theo quý.'],
  ['rsflow', '04', 'Sức mạnh giá', 'Cổ phiếu điện mạnh hay yếu hơn ngành và thị trường.']
];
function finTab() {
  const mp = document.getElementById('pane-mt14'); if (!mp) return null;
  const S = el('section', 'section'); S.id = 'power-fin-tab'; mp.append(S);
  S.append(el('div', 'sectionhead', '<div><h2 class="sec">Tài chính ngành</h2><p>Số liệu tài chính của doanh nghiệp điện niêm yết: tổng hợp toàn ngành và từng doanh nghiệp.</p></div>'));
  const nav = el('div', 'pp-nav fn-nav'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Tài chính ngành'); S.append(nav);
  const P2 = {}, built = new Set();
  FIN_TABS.forEach(([key, num, label, goal]) => {
    const b = el('button', 'tabbtn pp-tab', `<span>${num}</span>${esc(label)}`); b.type = 'button'; b.id = 'mt14-fn-' + key + '-tab'; b.setAttribute('role', 'tab'); b.dataset.fn = key; nav.append(b);
    const p = el('div', 'pane-subpane pp-pane fn-pane'); p.id = 'mt14-fn-' + key; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.hidden = true; b.setAttribute('aria-controls', p.id);
    p.innerHTML = `<header class="pp-head"><div><span class="pp-k">${num}</span><h2>${esc(label)}</h2><p>${esc(goal)}</p></div></header>`;
    S.append(p); P2[key] = p;
  });
  transmission(P2.companies);
  // Sức mạnh giá luôn đứng cuối (sau Định giá do peer-valuation.js gắn thêm); mọi sub-tab đánh số theo vị trí (Consensus nằm trong Định giá từ 11/12/2026 nên Sức mạnh giá là 04).
  const renum = () => { const rb = nav.querySelector('[data-fn="rsflow"]'); if (rb && rb !== nav.lastElementChild) nav.append(rb);
    [...nav.children].forEach((x, i) => { const sp = x.querySelector('span'); const want = String(i + 1).padStart(2, '0'); if (sp && sp.textContent !== want) sp.textContent = want; }); };
  new MutationObserver(renum).observe(nav, {childList: true}); renum();
  const btns = [...nav.children], keys = FIN_TABS.map(x => x[0]);
  const run = key => { if (built.has(key)) return; built.add(key);
    try { if (key === 'fin') window.PowerFinance?.build(P2.fin); else if (key === 'rsflow') window.RSFlow?.build(P2.rsflow, window.RS_FLOW?.power); else renders.transmission.forEach(f => f()); } catch (e) { document.documentElement.dataset.ovError = (document.documentElement.dataset.ovError || '') + 'fin-' + key + ':' + e.message + ';'; console.error(e); } };
  const show = (key, push) => {
    if (!keys.includes(key)) key = 'fin';
    keys.forEach((k, i) => { const on = k === key; P2[k].hidden = !on; btns[i].setAttribute('aria-selected', String(on)); btns[i].tabIndex = on ? 0 : -1; btns[i].classList.toggle('active', on); });
    if (!mp.hidden) run(key);
    const u = new URL(location.href);
    if (push && (u.searchParams.get('fin') !== key || location.hash !== '#mt14')) { u.searchParams.set('fin', key); ['section', 'ov', 'policy', 'm', 't', 's'].forEach(x => u.searchParams.delete(x)); history.pushState({fin: key}, '', u.pathname + u.search + '#mt14'); }
    setTimeout(() => window.dispatchEvent(new Event('resize')), 30); refit(P2[key]); cur = key; window.dispatchEvent(new Event('pv:toc'));
  };
  let cur = 'fin';
  const open = (key, push) => { window.showMajorTab?.('mt14'); show(key, push); window.scrollTo({top: 0});
    if (!push) { const u = new URL(location.href); u.searchParams.set('fin', key); ['section', 'ov', 'policy', 'm', 't', 's'].forEach(x => u.searchParams.delete(x)); history.replaceState({fin: key}, '', u.pathname + u.search + '#mt14'); } };
  btns.forEach((b, i) => {
    b.addEventListener('click', () => show(b.dataset.fn, true));
    b.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; e.preventDefault(); const n = (i + d + btns.length) % btns.length; btns[n].click(); btns[n].focus(); });
  });
  // Mở tab lớn lần đầu: dựng chart khi pane đã hiện (để đo đúng chiều rộng).
  new MutationObserver(() => { if (!mp.hidden) { run(cur); refit(P2[cur]); window.dispatchEvent(new Event('pv:toc')); } }).observe(mp, {attributes: true, attributeFilter: ['hidden', 'class']});
  addEventListener('popstate', () => { if (location.hash === '#mt14') show(new URL(location.href).searchParams.get('fin') || 'fin', false); });
  // Dính DƯỚI cả thanh tiêu đề lẫn thanh tab chính (--geography-top do research-layout.js tính, tự cập nhật khi đổi kích thước). Trước đây chỉ cộng chiều cao tab chính nên hàng tab con nằm khuất sau thanh tiêu đề (05/12/2026).
  const setTop = () => { nav.style.top = innerWidth > 700 ? 'calc(var(--geography-top, 0px) + 8px)' : 'var(--of-top, 0px)'; };
  setTop(); addEventListener('resize', setTop);
  show(new URL(location.href).searchParams.get('fin') || 'fin', false);
  // Link cũ Bức tranh ngành › Tài chính ngành (?section=finance#mt2).
  if (new URL(location.href).searchParams.get('section') === 'finance') setTimeout(() => open('fin', false), 0);
  const api = {open, companies: P2.companies};
  window.PowerFinTab = api;
  return api;
}
function start() {
  // Sau tab Bức tranh ngành (ppReady): card dùng chung đã về đúng chỗ; nút "Xem phân tích chi tiết" (data-pp-go) dùng điều hướng của tab đó; dien-02 đã được để lại cho Industry Pulse.
  let n = 0; const t = setInterval(() => {
    if (document.documentElement.dataset.ppReady || ++n > 60) { clearInterval(t); try { build(); } catch (e) { document.documentElement.dataset.ovError = 'build:' + e.message; console.error(e); } }
  }, 150);
}
DienBoot.add(800, start); // dien-boot.js
})();
