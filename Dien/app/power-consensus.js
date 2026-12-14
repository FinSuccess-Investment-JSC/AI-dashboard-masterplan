/* Điện › Tài chính ngành › Định giá · Consensus (03/12/2026, theo khuôn tab "Định giá · Consensus" của ngành Bảo hiểm).
   Thay nội dung tab Định giá cũ bằng: 5 thẻ KPI, P/B ngành theo tuần (±1σ, đoạn nét đứt tới P/B tại giá mục tiêu), Upside theo mã,
   P/E forward 2026, P/B hiện tại so với tại giá mục tiêu, P/B theo nhóm, LNST 2026 dự phóng so với kế hoạch ĐHĐCĐ, khuyến nghị theo mã, bảng chi tiết.
   Dữ liệu: window.POWER_CONSENSUS (scripts/build_power_consensus.py từ WiData co_reports, co_plans và file định giá theo phiên).
   Tab riêng "Định giá · Consensus" (04), đứng sau tab Định giá; peer-valuation.js đọc window.VALUATION_EXTRA_TABS. Chỉ mô tả số liệu, không kết luận; thiếu số ghi N/A. Chart.js có sẵn trên trang. */
(() => {
'use strict';
const D = window.POWER_CONSENSUS;
if (!D?.companies?.length) return;
const fin = v => typeof v === 'number' && Number.isFinite(v);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : 'N/A';
const sg = (v, d = 1, u = '') => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) + u : 'N/A';
const xm = (v, d = 2) => fin(v) ? nf(v, d) + 'x' : 'N/A';
const dmy = s => s ? s.split('-').reverse().join('/') : '';
const median = a => { const v = a.filter(fin).sort((x, y) => x - y); return v.length ? (v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null; };
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const GCOL = {'Nhiệt điện': '#3d4653', 'Thủy điện & đa ngành': '#2938A8', 'Năng lượng tái tạo': '#2a9fa3', 'Lưới, xây lắp & thiết bị': '#861C52'};
const GNAME = {'Nhiệt điện': 'Nhiệt điện than & khí'};
const GREY = '#c4c9d6', LINE = '#6fb4b0', REDL = '#b5402f', GOLD = '#c29100', NAVY = '#1B2150';
const REC = {mua: ['MUA', '#2f7d4f'], trung_lap: ['Trung lập', '#c9a13a'], ban: ['BÁN', '#b5402f']};
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = D.companies.map(c => ({...c, color: c.n_ctck >= 2 ? GCOL[c.group] || GREY : GREY}));
const cov = C.filter(c => c.consensus && fin(c.upside));
const S = D.sector;
/* LNST cổ đông mẹ lũy kế năm của kỳ BCTC mới nhất (power-financials) để gắn cờ dự phóng cả năm đã bị vượt (không loại số). */
const FIN = window.POWER_FIN, FQ = FIN?.periods?.at(-1) || '', FYR = FQ.slice(0, 4), FQN = +FQ.slice(-1) || 0;
const ytd = tk => { const a = FIN?.data?.[tk]?.npat_parent; if (!a || !FIN.periods) return null; let t = 0, n = 0; FIN.periods.forEach((p, i) => { if (p.slice(0, 4) === FYR && fin(a[i])) { t += a[i]; n++; } }); return n === FQN && n > 0 ? t : null; };
const YT = FQN ? (FQN === 4 ? 'cả năm' : FQN * 3 + 'T') + '/' + FYR : '';
C.forEach(c => { c.ytd = ytd(c.ticker); c.stale = fin(c.ytd) && fin(c.lnst26f) && c.ytd >= c.lnst26f; });
const staleN = C.filter(c => c.stale).length;
const peNote = c => c.stale ? `Dự phóng có thể lỗi thời: LNST mẹ ${YT} thực tế ${nf(c.ytd, 0)} tỷ ≥ dự phóng cả năm` : c.n_lnst < 2 ? 'Chỉ 1 CTCK có LNST dự phóng' : '';
const SRC = `Nguồn: WiData · báo cáo của CTCK (đến ${dmy(D.as_of)}); giá, P/E, P/B theo phiên ${dmy(D.valuation_date)}; định giá tự tính`;
const font = {family: 'Inter, system-ui, sans-serif', size: 11};
const AX = {ticks: {font, color: '#7a8399'}, grid: {color: '#eceff5'}, border: {display: false}};
const TT = {backgroundColor: NAVY, titleFont: {...font, size: 12, weight: '700'}, bodyFont: {...font, size: 12}, padding: 10, displayColors: false};
const charts = [];
let built = false;

function card(id, title, sub, extra = '') {
  return `<div class="card pc-card" data-block-id="${id}" data-update-kind="public" data-cadence="daily" data-refresh-status="snapshot">
    <div class="chart-title">${esc(title)}</div>${sub ? `<div class="chart-sub">${sub}</div>` : ''}${extra}
    <div class="pc-box"><canvas role="img" aria-label="${esc(title)}"></canvas></div><div class="pc-lg"></div>
    <div class="source-note">${esc(SRC)}</div></div>`;
}
const kpi = (k, v, sub, cls = '') => `<div class="pc-kpi"><small>${esc(k)}</small><b>${esc(v)}</b><span class="${cls}">${esc(sub)}</span></div>`;

function mount(body) {
  body.innerHTML = '';
  const nTarget = C.filter(c => c.n_ctck > 0).length, recAll = C.reduce((a, c) => ({mua: a.mua + c.rec.mua, tl: a.tl + c.rec.trung_lap, ban: a.ban + c.rec.ban}), {mua: 0, tl: 0, ban: 0});
  const pbT = median(cov.map(c => c.pb_target)), pbN = median(cov.map(c => c.pb)), peF = median(C.filter(c => c.n_lnst >= 2).map(c => c.pe_fwd));
  const upM = median(cov.map(c => c.upside));
  const root = document.createElement('section'); root.className = 'pc-wrap';
  root.innerHTML = `
    <div class="sectionhead"><div><h2 class="sec">Consensus CTCK</h2></div></div>
    <div class="pc-kpis">
      ${kpi('Mã có ≥ 2 CTCK định giá', String(cov.length), `trên ${nTarget} mã có giá mục tiêu · ${C.length} mã theo dõi`)}
      ${kpi('Upside trung vị', sg(upM, 1, '%'), 'mã có ≥ 2 giá mục tiêu', upM > 0 ? 'up' : upM < 0 ? 'dn' : '')}
      ${kpi('P/E fwd 2026 trung vị', xm(peF, 1), `P/E TTM ngành ${xm(S.pe_ttm, 1)}${staleN ? ` · ${staleN} mã có LNST ${YT} ≥ dự phóng cả năm (xem bảng)` : ''}`)}
      ${kpi('P/B tại giá mục tiêu trung vị', xm(pbT), `P/B hiện tại trung vị ${xm(pbN)} · ngành ${xm(S.pb_now)}`)}
      ${kpi('Khuyến nghị', `${recAll.mua} MUA`, `${recAll.tl} trung lập · ${recAll.ban} bán (theo CTCK)`)}
    </div>
    <div class="pc-groups" aria-label="Màu theo nhóm doanh nghiệp">${D.groups.map(g => `<span><i style="background:${GCOL[g] || GREY}"></i>${esc(GNAME[g] || g)}</span>`).join('')}<span><i style="background:${GREY}"></i>Mã chỉ có 1 CTCK</span></div>
    ${card('dien-cs-pb', 'P/B ngành điện theo tuần', `P/B gộp 18 doanh nghiệp điện niêm yết, quyền số = vốn chủ sở hữu · đường nét đứt vàng = trung bình ±1 độ lệch chuẩn cả chuỗi`,
      `<div class="pc-ranges" role="group" aria-label="Khoảng thời gian">${['1M', '3M', '6M', 'YTD', '1Y', '3Y', 'Tất cả'].map(r => `<button type="button" data-r="${r}" aria-pressed="${r === 'Tất cả'}">${r}</button>`).join('')}</div>`)}
    <div class="pc-grid">
      ${card('dien-cs-upside', 'Upside theo giá mục tiêu trung vị', 'Giá mục tiêu trung vị của CTCK so với giá đóng cửa · số trong ngoặc = số CTCK · xám = chỉ 1 CTCK')}
      ${card('dien-cs-pefwd', 'P/E forward 2026 theo LNST dự phóng trung vị', 'Vốn hóa ÷ LNST 2026 dự phóng trung vị của CTCK · xám = chỉ 1 CTCK có dự phóng')}
    </div>
    <div class="pc-grid">
      ${card('dien-cs-pbtarget', 'Định giá P/B: hiện tại so với tại giá mục tiêu', 'Cột = P/B hiện tại · vòng tròn = P/B tại giá mục tiêu trung vị')}
      ${card('dien-cs-pbgroup', 'P/B theo nhóm: hiện tại và tại giá mục tiêu', 'Trung vị các mã có ≥ 2 CTCK trong nhóm')}
    </div>
    <div class="pc-grid">
      ${card('dien-cs-lnst', 'LNST 2026: dự phóng trung vị và kế hoạch ĐHĐCĐ', 'Tỷ đồng · cột = LNST 2026 dự phóng trung vị của CTCK · vòng tròn = kế hoạch LNST 2026 doanh nghiệp công bố')}
      ${card('dien-cs-rec', 'Khuyến nghị theo mã', 'Số CTCK theo khuyến nghị trong báo cáo mới nhất của từng CTCK')}
    </div>
    <div class="card pc-card pc-table-card" data-block-id="dien-cs-table" data-update-kind="public" data-cadence="daily" data-refresh-status="snapshot">
      <details class="table-fold pc-fold"><summary><span class="table-fold-label">Chi tiết theo mã</span><span class="table-fold-meta">${C.length} mã</span></summary><div class="table-fold-body">
      <div class="tablewrap"><table class="pc-table" data-no-fold><thead><tr><th>Mã</th><th>CTCK</th><th>MUA / TL / BÁN</th><th>GMT trung vị</th><th>GMT thấp – cao</th><th>Giá</th><th>Upside</th><th>P/B hiện tại</th><th>P/B tại GMT</th><th>LNST 26F (tỷ)</th><th>KH LNST 26 (tỷ)</th><th>P/E fwd</th><th>Báo cáo mới nhất</th></tr></thead><tbody></tbody></table></div></div></details>
      <div class="source-note">${esc(SRC)}</div></div>
    <details class="pc-method"><summary>Dữ liệu &amp; phương pháp</summary><div>
      <p>Mỗi CTCK chỉ tính báo cáo doanh nghiệp mới nhất của từng mã trong ${D.window_days} ngày gần nhất. Giá mục tiêu (GMT) dùng bản đã điều chỉnh cổ tức, phát hành thêm nếu có. Nhãn khuyến nghị là nhãn gộp của WiData (MUA, TRUNG LẬP, BÁN); bản không nêu khuyến nghị tính vào "khác" và không đếm.</p>
      <p>Mã "đủ đồng thuận" khi có từ ${D.min_ctck} CTCK cùng có GMT; mã chỉ 1 CTCK vẫn hiện nhưng tô xám và không vào số trung vị. Upside = GMT trung vị ÷ giá đóng cửa − 1. P/B tại GMT = P/B hiện tại × GMT ÷ giá. P/E forward 2026 = vốn hóa ÷ LNST 2026 dự phóng trung vị.</p>
      <p>P/B ngành = P/B gộp 18 doanh nghiệp, quyền số là vốn chủ sở hữu hiện tại suy từ vốn hóa ÷ P/B; tuần nào doanh nghiệp chưa niêm yết thì bỏ khỏi tuần đó. P/E TTM ngành = tổng vốn hóa ÷ tổng lợi nhuận TTM của các mã có lãi. Đầu mút nét đứt ở chart đầu là P/B gộp tại GMT của ${S.covered_n} mã đủ đồng thuận (${nf(S.covered_cap_pct, 0)}% vốn hóa), P/B hiện tại của cùng nhóm là ${xm(S.pb_now_covered)}.</p>
      <p>Kế hoạch LNST 2026 lấy từ tài liệu đại hội cổ đông và báo cáo thường niên do WiData tổng hợp; doanh nghiệp không có số thì để N/A. Phần lớn mã chỉ có 1–3 CTCK nên trung vị nhạy với từng báo cáo.</p>
      <p>Dấu * ở cột P/E fwd: dự phóng LNST cả năm đã thấp hơn hoặc bằng LNST cổ đông mẹ lũy kế thực tế của kỳ BCTC mới nhất (power-financials), hoặc chỉ có 1 CTCK dự phóng; P/E forward của mã đó chưa phản ánh kết quả mới. Số vẫn được giữ nguyên.</p>
      <p>Rổ 18 mã ở đây (và ở tab Tài chính) gồm GEX (đa ngành) và TV2 (xây lắp), chưa gồm PGV và DTK; tab Chu kỳ ngành dùng rổ 18 mã khác (có PGV, DTK; không có TV2, GEX) và tab định giá lịch sử dùng một rổ riêng (có cả công ty mẹ lẫn công ty con), nên P/E tổng hợp giữa các tab không so trực tiếp được.</p>
    </div></details>`;
  body.append(root);
  fillTable(root);
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); build(root); } }, {threshold: 0.05}); io.observe(root);
  const iv = setInterval(() => { if (built) return clearInterval(iv); if (root.checkVisibility?.() && root.getBoundingClientRect().height > 0) { clearInterval(iv); build(root); } }, 700);
}

function fillTable(root) {
  const tb = root.querySelector('.pc-table tbody'), rows = [...C].sort((a, b) => b.n_ctck - a.n_ctck || a.ticker.localeCompare(b.ticker));
  tb.innerHTML = rows.map(c => {
    const r = c.reports[0], has = c.reports.length > 0;
    const sub = has ? `<tr class="pc-sub" hidden><td colspan="13"><table class="pc-sub-t"><thead><tr><th>CTCK</th><th>Ngày</th><th>Khuyến nghị</th><th>GMT</th><th>LNST 2026F</th><th>LNST 2027F</th><th>Tên báo cáo</th></tr></thead><tbody>${c.reports.map(x => `<tr><td>${esc(x.ctck)}</td><td>${dmy(x.date)}</td><td>${esc(x.rec === 'KHÁC' ? 'Không nêu' : x.rec)}</td><td>${fin(x.gmt) ? nf(x.gmt * 1000, 0) : 'N/A'}</td><td>${fin(x.lnst26f) ? nf(x.lnst26f, 0) : 'N/A'}</td><td>${fin(x.lnst27f) ? nf(x.lnst27f, 0) : 'N/A'}</td><td>${esc(x.title || '')}</td></tr>`).join('')}</tbody></table></td></tr>` : '';
    return `<tr><td><b>${esc(c.ticker)}</b>${has ? `<button type="button" class="pc-more" aria-expanded="false">▸ ${c.reports.length} báo cáo</button>` : ''}</td>
      <td>${c.n_ctck || '—'}</td><td>${c.rec.mua + c.rec.trung_lap + c.rec.ban ? `${c.rec.mua} / ${c.rec.trung_lap} / ${c.rec.ban}` : '—'}</td>
      <td>${fin(c.gmt) ? nf(c.gmt * 1000, 0) : '—'}</td><td>${fin(c.gmt_low) ? `${nf(c.gmt_low * 1000, 0)} – ${nf(c.gmt_high * 1000, 0)}` : '—'}</td><td>${fin(c.close) ? nf(c.close * 1000, 0) : '—'}</td>
      <td class="${c.upside > 0 ? 'up' : c.upside < 0 ? 'dn' : ''}">${fin(c.upside) ? sg(c.upside, 1, '%') : '—'}</td><td>${fin(c.pb) ? xm(c.pb) : '—'}</td><td>${fin(c.pb_target) ? xm(c.pb_target) : '—'}</td>
      <td>${fin(c.lnst26f) ? nf(c.lnst26f, 0) : '—'}</td><td>${fin(c.plan_lnst26) ? nf(c.plan_lnst26, 0) : '—'}</td><td${peNote(c) ? ` title="${esc(peNote(c))}"` : ''}>${fin(c.pe_fwd) ? xm(c.pe_fwd, 1) + (peNote(c) ? ' *' : '') : '—'}</td>
      <td>${r ? `${esc(r.ctck)} · ${dmy(r.date)}` : 'Chưa có'}</td></tr>${sub}`;
  }).join('');
  tb.querySelectorAll('.pc-more').forEach(b => b.addEventListener('click', () => { const row = b.closest('tr').nextElementSibling, on = row.hidden; row.hidden = !on; b.setAttribute('aria-expanded', String(on)); b.textContent = (on ? '▾ ' : '▸ ') + b.textContent.slice(2); }));
}

// Nhãn cuối thanh và vòng tròn đánh dấu, vẽ trên canvas.
const labelPlugin = (id, labelOf, marks) => ({id,
  afterDatasetsDraw(ch) { const {ctx, chartArea: a, scales: {x, y}} = ch, meta = ch.getDatasetMeta(0); ctx.save(); ctx.font = '600 11px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle';
    meta.data.forEach((bar, i) => { const t = labelOf(i); if (t == null) return; const neg = bar.x < x.getPixelForValue(0); ctx.fillStyle = '#3b4256'; ctx.textAlign = neg ? 'right' : 'left'; ctx.fillText(t, neg ? bar.x - 6 : bar.x + 6, bar.y); });
    (marks || []).forEach(m => { const v = m.values; meta.data.forEach((bar, i) => { if (!fin(v[i])) return; const px = x.getPixelForValue(v[i]); if (px < a.left || px > a.right + 2) return; ctx.beginPath(); ctx.arc(px, bar.y, 5, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = m.color; ctx.stroke(); }); });
    (ch.$vlines || []).forEach(l => { if (!fin(l.v)) return; const px = x.getPixelForValue(l.v); ctx.strokeStyle = l.color; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = l.color; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(l.t, px, a.top - 5); ctx.textBaseline = 'middle'; });
    ctx.restore(); }});

function hbar(root, id, rows, o) {
  const cv = root.querySelector(`[data-block-id="${id}"] canvas`); if (!cv) return null;
  const h = Math.max(150, rows.length * 30 + 70); cv.parentElement.style.height = h + 'px';
  const ch = new Chart(cv, {type: 'bar', plugins: [labelPlugin('pcl-' + id, o.label, o.marks)],
    data: {labels: rows.map(r => `${r.ticker}${o.n && r.n_ctck > 0 ? ` (${r.n_ctck})` : ''}`), datasets: [{data: rows.map(o.value), backgroundColor: rows.map(r => o.color ? o.color(r) : r.color), borderRadius: 3, barThickness: 20}]},
    options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: reduce ? false : {duration: 700}, layout: {padding: {top: o.vlines?.length ? 20 : 4, right: 54}},
      scales: {x: {...AX, min: o.min, suggestedMax: o.max, ticks: {...AX.ticks, callback: o.tick}, title: {display: !!o.unit, text: o.unit, font, color: '#7a8399'}}, y: {...AX, grid: {display: false}, ticks: {...AX.ticks, color: '#3b4256', font: {...font, weight: '600'}}}},
      plugins: {legend: {display: false}, tooltip: {...TT, callbacks: {title: it => rows[it[0].dataIndex].ticker, label: it => o.tip(rows[it.dataIndex])}}}}});
  ch.$vlines = o.vlines || [];
  charts.push(ch); return ch;
}

function build(root) {
  if (built || !window.Chart) return; built = true;
  buildPB(root);
  // Upside theo mã
  const up = C.filter(c => fin(c.upside)).sort((a, b) => b.upside - a.upside);
  hbar(root, 'dien-cs-upside', up, {n: true, value: r => r.upside, label: i => sg(up[i].upside, 0, '%'), tick: v => v + '%', unit: '%', min: Math.floor((Math.min(0, ...up.map(r => r.upside)) - 5) / 10) * 10, max: Math.max(...up.map(r => r.upside)) + 14,
    tip: r => [`Upside ${sg(r.upside, 1, '%')} (${r.n_ctck} CTCK)`, `GMT trung vị ${nf(r.gmt * 1000, 0)} đ · khoảng ${nf(r.gmt_low * 1000, 0)} – ${nf(r.gmt_high * 1000, 0)}`, `Giá ${nf(r.close * 1000, 0)} đ`]});
  // P/E forward
  const pf = C.filter(c => fin(c.pe_fwd)).sort((a, b) => a.pe_fwd - b.pe_fwd);
  hbar(root, 'dien-cs-pefwd', pf.map(c => ({...c, n_ctck: c.n_lnst, color: c.n_lnst >= 2 ? GCOL[c.group] : GREY})), {n: true, value: r => r.pe_fwd, label: i => xm(pf[i].pe_fwd, 1), tick: v => v + 'x', unit: 'lần', min: 0, max: Math.max(...pf.map(r => r.pe_fwd), S.pe_ttm || 0) * 1.12,
    vlines: [{v: S.pe_ttm, color: REDL, t: `P/E TTM ngành ${xm(S.pe_ttm, 1)}`}], tip: r => [`P/E forward 2026 ${xm(r.pe_fwd, 1)}`, `LNST 2026F trung vị ${nf(r.lnst26f, 0)} tỷ (${r.n_lnst} CTCK)`, `P/E TTM ${xm(r.pe, 1)}`, ...(peNote(r) ? [peNote(r)] : [])]});
  // P/B hiện tại so với tại GMT
  const pb = C.filter(c => fin(c.pb)).sort((a, b) => (fin(a.pb_target) ? a.pb_target : -1) - (fin(b.pb_target) ? b.pb_target : -1) || a.pb - b.pb).reverse();
  hbar(root, 'dien-cs-pbtarget', pb, {n: false, value: r => r.pb, color: r => r.n_ctck >= 2 ? GCOL[r.group] : GREY, label: i => xm(pb[i].pb), tick: v => v + 'x', unit: 'lần', min: 0, max: Math.max(...pb.map(r => r.pb_target || r.pb)) * 1.15,
    marks: [{values: pb.map(r => r.pb_target), color: NAVY}], vlines: [{v: S.pb_now, color: REDL, t: `P/B ngành ${xm(S.pb_now)}`}],
    tip: r => [`P/B hiện tại ${xm(r.pb)}`, `P/B tại giá mục tiêu ${xm(r.pb_target)}${fin(r.n_ctck) && r.n_ctck ? ` (${r.n_ctck} CTCK)` : ''}`]});
  buildGroup(root); buildLnst(root); buildRec(root);
  root.querySelectorAll('.pc-lg').forEach(l => { if (!l.children.length) l.remove(); });
}

function buildPB(root) {
  const cv = root.querySelector('[data-block-id="dien-cs-pb"] canvas'), s = S.pb_series, dates = s.map(r => r.date || r[0]), vals = s.map(r => r[1]);
  const lastD = new Date(dates.at(-1) + 'T00:00:00Z'), tgtD = new Date(S.target_date + 'T00:00:00Z'), weeks = Math.max(1, Math.round((tgtD - lastD) / 6048e5));
  const fut = Array.from({length: weeks}, (_, k) => { const d = new Date(lastD.getTime() + (k + 1) * 6048e5); return d.toISOString().slice(0, 10); });
  fut[fut.length - 1] = S.target_date;  // nhãn cuối đúng ngày mục tiêu (cuối năm)
  const labels = [...dates, ...fut], n = dates.length;
  const mu = mean(vals), sd = Math.sqrt(mean(vals.map(v => (v - mu) ** 2)));
  const fwd = labels.map((_, i) => i === n - 1 ? vals[n - 1] : i === labels.length - 1 && fin(S.pb_target_covered) ? S.pb_target_covered : null);
  const main = labels.map((_, i) => i < n ? vals[i] : null);
  const hasFwd = fin(S.pb_target_covered);
  let lo = 0, hi = labels.length - 1, hov = null;
  const plug = {id: 'pcPB', beforeDatasetsDraw(ch) { const {ctx, chartArea: a, scales: {y}} = ch; ctx.save(); ctx.font = '500 10.5px Inter, system-ui, sans-serif'; ctx.textBaseline = 'bottom';
      [[mu + sd, `+1σ ${xm(mu + sd)}`, GOLD, [5, 4]], [mu, `TB ${xm(mu)}`, '#8a92a6', [2, 3]], [mu - sd, `−1σ ${xm(mu - sd)}`, GOLD, [5, 4]]].forEach(([v, t, c, d]) => { if (v < y.min || v > y.max) return; const py = y.getPixelForValue(v);
        ctx.strokeStyle = c; ctx.setLineDash(d); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a.left, py); ctx.lineTo(a.right, py); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = c; ctx.textAlign = 'left'; ctx.fillText(t, a.left + 4, py - 2); });
      if (hov != null) { const px = ch.scales.x.getPixelForValue(hov); ctx.strokeStyle = '#c9cfdd'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke(); } ctx.restore(); }};
  const ch = new Chart(cv, {type: 'line', plugins: [plug],
    data: {labels, datasets: [{label: 'P/B ngành điện', data: main, borderColor: LINE, backgroundColor: LINE, borderWidth: 1.8, pointRadius: 0, pointHoverRadius: 4, tension: 0.1, spanGaps: false, order: 2},
      {label: 'Tới P/B tại giá mục tiêu', data: fwd, borderColor: REDL, borderWidth: 2, borderDash: [6, 4], pointRadius: ctx => ctx.dataIndex === labels.length - 1 ? 4 : 0, pointBackgroundColor: REDL, tension: 0, spanGaps: true, hidden: !hasFwd, order: 1}]},
    options: {responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false}, layout: {padding: {top: 6, right: 8}},
      onHover: (e, els) => { const i = els.length ? els[0].index : null; if (i !== hov) { hov = i; ch.draw(); } },
      scales: {x: {...AX, grid: {display: false}, ticks: {...AX.ticks, maxTicksLimit: 9, maxRotation: 0, callback(v) { const d = labels[v]; return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4) : ''; }}}, y: {...AX, ticks: {...AX.ticks, callback: v => nf(v, 1) + 'x'}, title: {display: true, text: 'lần', font, color: '#7a8399'}}},
      plugins: {legend: {display: false}, tooltip: {...TT, filter: it => it.raw != null, callbacks: {title: it => dmy(labels[it[0].dataIndex]) + (it[0].dataIndex >= n ? ' (giá mục tiêu)' : ''), label: it => `${it.dataset.label}: ${xm(it.raw)}`}}}}});
  charts.push(ch);
  const fitY = () => { const sl = [...main.slice(lo, Math.min(hi, n - 1) + 1), ...(hi >= n && hasFwd ? [S.pb_target_covered] : []), mu + sd, mu - sd].filter(fin); const a = Math.min(...sl), b = Math.max(...sl), p = (b - a) * 0.08;
    ch.options.scales.y.min = Math.floor((a - p) * 10) / 10; ch.options.scales.y.max = Math.ceil((b + p) * 10) / 10; ch.options.scales.x.min = lo; ch.options.scales.x.max = hi; ch.update('none'); };
  const range = r => { const end = labels.length - 1, last = new Date(dates.at(-1) + 'T00:00:00Z'); const back = d => { const t = new Date(last); t.setUTCDate(t.getUTCDate() - d); return t.toISOString().slice(0, 10); };
    const from = {'1M': back(31), '3M': back(92), '6M': back(183), '1Y': back(365), '3Y': back(1096), 'YTD': `${last.getUTCFullYear()}-01-01`, 'Tất cả': dates[0]}[r];
    lo = Math.max(0, dates.findIndex(d => d >= from)); hi = end; fitY(); };
  root.querySelectorAll('.pc-ranges button').forEach(b => b.addEventListener('click', () => { root.querySelectorAll('.pc-ranges button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); range(b.dataset.r); }));
  range('Tất cả');
  const lg = cv.closest('.card').querySelector('.pc-lg');
  lg.innerHTML = `<span><i style="background:${LINE}"></i>P/B ngành điện (18 mã)</span>${hasFwd ? `<span><i class="pc-dash" style="border-color:${REDL}"></i>Tới P/B tại giá mục tiêu ${xm(S.pb_target_covered)} (${dmy(S.target_date).slice(0, 5)}) · ${S.covered_n} mã đủ đồng thuận, ${nf(S.covered_cap_pct, 0)}% vốn hóa</span>` : ''}`;
}

function buildGroup(root) {
  const gs = D.groups.map(g => { const m = cov.filter(c => c.group === g); return {g, now: median(m.map(c => c.pb)), tgt: median(m.map(c => c.pb_target)), n: m.length}; }).filter(x => x.n);
  const cv = root.querySelector('[data-block-id="dien-cs-pbgroup"] canvas'); cv.parentElement.style.height = '300px';
  const mu = mean(S.pb_series.map(r => r[1]));
  const plug = {id: 'pcg', afterDatasetsDraw(ch) { const {ctx, chartArea: a, scales: {y}} = ch; ctx.save(); const py = y.getPixelForValue(mu); ctx.strokeStyle = '#8a92a6'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(a.left, py); ctx.lineTo(a.right, py); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#6b7389'; ctx.font = '500 10.5px Inter, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`TB cả chuỗi ${xm(mu)}`, a.left + 4, py - 5);
      ch.data.datasets.forEach((d, k) => ch.getDatasetMeta(k).data.forEach((bar, i) => { if (!fin(d.data[i])) return; ctx.fillStyle = '#3b4256'; ctx.font = '600 11px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(xm(d.data[i]), bar.x, bar.y - 6); })); ctx.restore(); }};
  charts.push(new Chart(cv, {type: 'bar', plugins: [plug], data: {labels: gs.map(x => `${GNAME[x.g] || x.g} (${x.n})`), datasets: [{label: 'P/B hiện tại (trung vị)', data: gs.map(x => x.now), backgroundColor: '#8a8fc4', borderRadius: 3}, {label: 'P/B tại giá mục tiêu (trung vị)', data: gs.map(x => x.tgt), backgroundColor: '#e3d9aa', borderRadius: 3}]},
    options: {responsive: true, maintainAspectRatio: false, animation: reduce ? false : {duration: 700}, layout: {padding: {top: 18}}, scales: {x: {...AX, grid: {display: false}}, y: {...AX, min: 0, ticks: {...AX.ticks, callback: v => nf(v, 1) + 'x'}, title: {display: true, text: 'lần', font, color: '#7a8399'}}},
      plugins: {legend: {display: true, position: 'bottom', labels: {font, boxWidth: 10, boxHeight: 10, color: '#3b4256'}}, tooltip: {...TT, displayColors: true, callbacks: {label: it => `${it.dataset.label}: ${xm(it.raw)}`}}}}}));
}

function buildLnst(root) {
  const rows = C.filter(c => fin(c.lnst26f) || fin(c.plan_lnst26)).sort((a, b) => (b.lnst26f ?? b.plan_lnst26) - (a.lnst26f ?? a.plan_lnst26));
  const mx = Math.max(...rows.flatMap(r => [r.lnst26f, r.plan_lnst26]).filter(fin));
  hbar(root, 'dien-cs-lnst', rows.map(r => ({...r, n_ctck: r.n_lnst, color: r.n_lnst >= 2 ? GCOL[r.group] : GREY})), {n: true, value: r => r.lnst26f, label: i => fin(rows[i].lnst26f) ? nf(rows[i].lnst26f, 0) : null, tick: v => nf(v, 0), unit: 'tỷ đồng', min: 0, max: mx * 1.18,
    marks: [{values: rows.map(r => r.plan_lnst26), color: GOLD}], tip: r => [`LNST 2026F trung vị ${fin(r.lnst26f) ? nf(r.lnst26f, 0) + ' tỷ (' + r.n_lnst + ' CTCK)' : 'N/A'}`, `Kế hoạch ĐHĐCĐ ${fin(r.plan_lnst26) ? nf(r.plan_lnst26, 0) + ' tỷ' : 'N/A'}`, ...(fin(r.ytd) ? [`LNST mẹ ${YT} thực tế ${nf(r.ytd, 0)} tỷ`] : []), ...(r.stale ? ['Dự phóng có thể lỗi thời (đã bị lũy kế vượt)'] : [])]});
  const lg = root.querySelector('[data-block-id="dien-cs-lnst"] .pc-lg');
  lg.innerHTML = `<span><i style="background:#8a8fc4"></i>LNST 2026 dự phóng trung vị</span><span><i class="pc-ring" style="border-color:${GOLD}"></i>Kế hoạch ĐHĐCĐ</span>`;
}

function buildRec(root) {
  const rows = C.filter(c => c.rec.mua + c.rec.trung_lap + c.rec.ban > 0).sort((a, b) => (b.rec.mua + b.rec.trung_lap + b.rec.ban) - (a.rec.mua + a.rec.trung_lap + a.rec.ban) || a.ticker.localeCompare(b.ticker));
  const cv = root.querySelector('[data-block-id="dien-cs-rec"] canvas'); cv.parentElement.style.height = Math.max(150, rows.length * 30 + 90) + 'px';
  const ch = new Chart(cv, {type: 'bar', data: {labels: rows.map(r => r.ticker), datasets: Object.entries(REC).map(([k, [t, c]]) => ({label: t, data: rows.map(r => r.rec[k]), backgroundColor: c, barThickness: 20, stack: 's'}))},
    options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: reduce ? false : {duration: 700}, scales: {x: {...AX, stacked: true, ticks: {...AX.ticks, stepSize: 1, precision: 0}, title: {display: true, text: 'số CTCK', font, color: '#7a8399'}}, y: {...AX, stacked: true, grid: {display: false}, ticks: {...AX.ticks, color: '#3b4256', font: {...font, weight: '600'}}}},
      plugins: {legend: {display: false}, tooltip: {...TT, displayColors: true, callbacks: {label: it => it.raw ? `${it.dataset.label}: ${it.raw} CTCK` : null}}}}});
  charts.push(ch);
  const lg = cv.closest('.card').querySelector('.pc-lg');
  lg.innerHTML = Object.entries(REC).map(([k, [t, c]], i) => `<button type="button" data-i="${i}" aria-pressed="true"><i style="background:${c}"></i>${t}</button>`).join('');
  lg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i, on = !ch.isDatasetVisible(i); ch.setDatasetVisibility(i, on); b.setAttribute('aria-pressed', String(on)); ch.update('none'); }));
}

// Đăng ký thành tab riêng sau tab Định giá (peer-valuation.js đọc danh sách này khi dựng sub-tab).
(window.VALUATION_EXTRA_TABS ||= []).push({sub: 'consensus', label: 'Định giá · Consensus', mount});
window.PowerConsensus = {mount};
})();
