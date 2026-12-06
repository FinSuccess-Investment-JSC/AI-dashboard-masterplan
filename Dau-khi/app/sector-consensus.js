/* Tab "Định giá · Consensus" dùng chung cho các ngành (03/12/2026), tổng quát hoá từ Dien/app/power-consensus.js theo khuôn tab Consensus CTCK của Bảo hiểm.
   5 thẻ KPI, P/B ngành theo tuần (±1σ, đoạn nét đứt tới P/B tại giá mục tiêu), Upside theo mã, P/E forward, P/B hiện tại so với tại giá mục tiêu,
   P/B theo nhóm, LNST dự phóng so với kế hoạch ĐHĐCĐ, khuyến nghị theo mã, bảng chi tiết thu gọn.
   Dữ liệu: window.SECTOR_CONSENSUS (scripts/build_sector_consensus.py từ WiData co_reports, co_plans và file định giá theo phiên).
   Tab được đăng ký qua window.VALUATION_EXTRA_TABS (peer-valuation.js của ngành đọc danh sách này). Chỉ mô tả số liệu, thiếu số ghi N/A. Chart.js có sẵn trên trang. */
(() => {
'use strict';
const D = window.SECTOR_CONSENSUS;
if (!D?.companies?.length) return;
const fin = v => typeof v === 'number' && Number.isFinite(v);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : 'N/A';
const sg = (v, d = 1, u = '') => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) + u : 'N/A';
const xm = (v, d = 2) => fin(v) ? nf(v, d) + 'x' : 'N/A';
const dmy = s => s ? s.split('-').reverse().join('/') : '';
const median = a => { const v = a.filter(fin).sort((x, y) => x - y); return v.length ? (v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null; };
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const LABEL = D.sector_label || 'ngành';
const GCOL = Object.fromEntries(D.groups.map(g => [g.id, g.color])), GLAB = Object.fromEntries(D.groups.map(g => [g.id, g.label]));
const GREY = '#c4c9d6', LINE = '#6fb4b0', REDL = '#b5402f', GOLD = '#c29100', NAVY = '#1B2150';
const REC = {mua: ['MUA', '#2f7d4f'], trung_lap: ['Trung lập', '#c9a13a'], ban: ['BÁN', '#b5402f']};
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = D.companies.map(c => ({...c, color: c.n_ctck >= 2 ? GCOL[c.group] || GREY : GREY}));
const cov = C.filter(c => c.consensus && fin(c.upside));
const S = D.sector_stats;
const SRCN = D.source_name || 'WiData', HAS_LNST = C.some(c => c.n_lnst > 0);
const SRC = `Nguồn: ${SRCN} · khuyến nghị của CTCK (đến ${dmy(D.as_of)}); giá, P/E, P/B theo phiên ${dmy(D.valuation_date)}; định giá tự tính`;
const font = {family: 'Inter, system-ui, sans-serif', size: 11};
const AX = {ticks: {font, color: '#7a8399'}, grid: {color: '#eceff5'}, border: {display: false}};
const TT = {backgroundColor: NAVY, titleFont: {...font, size: 12, weight: '700'}, bodyFont: {...font, size: 12}, padding: 10, displayColors: false};
const charts = [];
let built = false;

function card(id, title, sub, extra = '') {
  return `<div class="card scn-card" data-block-id="${id}" data-update-kind="public" data-cadence="daily" data-refresh-status="snapshot">
    <div class="chart-title">${esc(title)}</div>${sub ? `<div class="chart-sub">${sub}</div>` : ''}${extra}
    <div class="scn-box"><canvas role="img" aria-label="${esc(title)}"></canvas></div><div class="scn-lg"></div>
    <div class="source-note">${esc(SRC)}</div></div>`;
}
const kpi = (k, v, sub, cls = '') => `<div class="scn-kpi"><small>${esc(k)}</small><b>${esc(v)}</b><span class="${cls}">${esc(sub)}</span></div>`;

function mount(body) {
  body.innerHTML = '';
  const nTarget = C.filter(c => c.n_ctck > 0).length, recAll = C.reduce((a, c) => ({mua: a.mua + c.rec.mua, tl: a.tl + c.rec.trung_lap, ban: a.ban + c.rec.ban}), {mua: 0, tl: 0, ban: 0});
  const pbT = median(cov.map(c => c.pb_target)), pbN = median(cov.map(c => c.pb)), peF = median(C.filter(c => c.n_lnst >= 2).map(c => c.pe_fwd));
  const upM = median(cov.map(c => c.upside));
  const root = document.createElement('section'); root.className = 'scn-wrap';
  root.innerHTML = `
    <div class="sectionhead"><div><h2 class="sec">Consensus CTCK</h2></div></div>
    <div class="scn-kpis">
      ${kpi('Mã có ≥ 2 CTCK định giá', String(cov.length), `trên ${nTarget} mã có giá mục tiêu · ${C.length} mã theo dõi`)}
      ${kpi('Upside trung vị', sg(upM, 1, '%'), 'mã có ≥ 2 giá mục tiêu', upM > 0 ? 'up' : upM < 0 ? 'dn' : '')}
      ${HAS_LNST ? kpi('P/E fwd trung vị', xm(peF, 1), `P/E TTM ngành ${xm(S.pe_ttm, 1)}`) : kpi('P/E TTM ngành', xm(S.pe_ttm, 1), 'tổng vốn hóa ÷ tổng lợi nhuận TTM')}
      ${kpi('P/B tại giá mục tiêu trung vị', xm(pbT), `P/B hiện tại trung vị ${xm(pbN)} · ngành ${xm(S.pb_now)}`)}
      ${kpi('Khuyến nghị', `${recAll.mua} MUA`, `${recAll.tl} trung lập · ${recAll.ban} bán (theo CTCK)`)}
    </div>
    <div class="scn-groups" aria-label="Màu theo nhóm doanh nghiệp">${D.groups.map(g => `<span><i style="background:${esc(g.color)}"></i>${esc(g.label)}</span>`).join('')}<span><i style="background:${GREY}"></i>Mã chỉ có 1 CTCK</span></div>
    ${card('sector-cs-pb', `P/B ngành ${LABEL} theo tuần`, `P/B gộp ${C.length} doanh nghiệp ${esc(LABEL)} niêm yết, quyền số = vốn chủ sở hữu · đường nét đứt vàng = trung bình ±1 độ lệch chuẩn cả chuỗi`,
      `<div class="scn-ranges" role="group" aria-label="Khoảng thời gian">${['1M', '3M', '6M', 'YTD', '1Y', '3Y', 'Tất cả'].map(r => `<button type="button" data-r="${r}" aria-pressed="${r === 'Tất cả'}">${r}</button>`).join('')}</div>`).replace('class="card scn-card"', 'class="card scn-card" hidden')}
    <div class="scn-grid">
      ${card('sector-cs-upside', 'Upside theo giá mục tiêu trung vị', 'Giá mục tiêu trung vị của CTCK so với giá đóng cửa · số trong ngoặc = số CTCK · xám = chỉ 1 CTCK')}
      ${card('sector-cs-pefwd', 'P/E forward theo LNST dự phóng trung vị', 'Vốn hóa ÷ LNST dự phóng trung vị của CTCK · xám = chỉ 1 CTCK có dự phóng')}
    </div>
    <div class="scn-grid">
      ${card('sector-cs-pbtarget', 'Định giá P/B: hiện tại so với tại giá mục tiêu', 'Theo mã: cột = P/B hiện tại, vòng tròn = P/B tại giá mục tiêu trung vị · Theo nhóm: trung vị các mã có ≥ 2 CTCK trong nhóm',
        `<div class="scn-ranges scn-view" role="group" aria-label="Cách xem"><button type="button" data-v="ma" aria-pressed="true">Theo mã</button><button type="button" data-v="nhom" aria-pressed="false">Theo nhóm</button></div>`)
        .replace('<div class="scn-lg"></div>', '<div class="scn-sub" data-block-id="sector-cs-pbgroup" hidden><div class="scn-box"><canvas role="img" aria-label="P/B theo nhóm: hiện tại và tại giá mục tiêu"></canvas></div><div class="scn-lg"></div></div><div class="scn-lg"></div>')}
      ${card('sector-cs-lnst', 'LNST năm nay: dự phóng trung vị và kế hoạch ĐHĐCĐ', 'Tỷ đồng · cột = LNST dự phóng trung vị của CTCK · vòng tròn = kế hoạch LNST 2026 doanh nghiệp công bố')}
    </div>
    <div class="scn-grid" style="grid-template-columns:minmax(0,1fr)">
      ${card('sector-cs-rec', 'Khuyến nghị theo mã', 'Số CTCK theo khuyến nghị trong báo cáo mới nhất của từng CTCK')}
    </div>
    <div class="card scn-card scn-table-card" data-block-id="sector-cs-table" data-update-kind="public" data-cadence="daily" data-refresh-status="snapshot">
      <details class="table-fold scn-fold"><summary><span class="table-fold-label">Chi tiết theo mã</span><span class="table-fold-meta">${C.length} mã</span></summary><div class="table-fold-body">
      <div class="tablewrap"><table class="scn-table" data-no-fold><thead><tr><th>Mã</th><th>CTCK</th><th>MUA / TL / BÁN</th><th>GMT trung vị</th><th>GMT thấp – cao</th><th>Giá</th><th>Upside</th><th>P/B hiện tại</th><th>P/B tại GMT</th><th>LNST dự phóng (tỷ)</th><th>KH LNST 26 (tỷ)</th><th>P/E fwd</th><th>Báo cáo mới nhất</th></tr></thead><tbody></tbody></table></div></div></details>
      <div class="source-note">${esc(SRC)}</div></div>
    <details class="scn-method"><summary>Dữ liệu &amp; phương pháp</summary><div>
      <p>Mỗi CTCK chỉ tính báo cáo mới nhất của từng mã trong ${D.window_days} ngày gần nhất. ${SRCN === 'WiData' ? 'Giá mục tiêu (GMT) dùng bản đã điều chỉnh cổ tức, phát hành thêm nếu có. Nhãn khuyến nghị là nhãn gộp của WiData (MUA, TRUNG LẬP, BÁN); bản không nêu khuyến nghị tính vào "khác" và không đếm.' : 'Khuyến nghị và giá mục tiêu (GMT) lấy từ API công khai finfo (BUY = MUA, HOLD = TRUNG LẬP, SELL = BÁN); nguồn này không có dự phóng LNST nên tab không có chart P/E forward và LNST dự phóng.'}</p>
      <p>Mã "đủ đồng thuận" khi có từ ${D.min_ctck} CTCK cùng có GMT; mã chỉ 1 CTCK vẫn hiện nhưng tô xám và không vào số trung vị. Upside = GMT trung vị ÷ giá đóng cửa − 1. P/B tại GMT = P/B hiện tại × GMT ÷ giá. P/E forward = vốn hóa ÷ LNST năm báo cáo dự phóng trung vị.</p>
      <p>P/B ngành = P/B gộp ${C.length} doanh nghiệp, quyền số là vốn chủ sở hữu hiện tại suy từ vốn hóa ÷ P/B; tuần nào doanh nghiệp chưa niêm yết thì bỏ khỏi tuần đó. P/E TTM ngành = tổng vốn hóa ÷ tổng lợi nhuận TTM của các mã có lãi. Đầu mút nét đứt ở chart đầu là P/B gộp tại GMT của ${S.covered_n} mã đủ đồng thuận (${nf(S.covered_cap_pct, 0)}% vốn hóa), P/B hiện tại của cùng nhóm là ${xm(S.pb_now_covered)}.</p>
      <p>Kế hoạch LNST lấy từ tài liệu đại hội cổ đông và báo cáo thường niên do WiData tổng hợp; doanh nghiệp không có số thì để N/A. Mã chỉ có 1–3 CTCK thì trung vị nhạy với từng báo cáo.</p>
    </div></details>`;
  body.append(root);
  fillTable(root);
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); build(root); } }, {threshold: 0.05}); io.observe(root);
  const iv = setInterval(() => { if (built) return clearInterval(iv); if (root.checkVisibility?.() && root.getBoundingClientRect().height > 0) { clearInterval(iv); build(root); } }, 700);
}

function fillTable(root) {
  const tb = root.querySelector('.scn-table tbody'), rows = [...C].sort((a, b) => b.n_ctck - a.n_ctck || a.ticker.localeCompare(b.ticker));
  tb.innerHTML = rows.map(c => {
    const r = c.reports[0], has = c.reports.length > 0;
    const sub = has ? `<tr class="scn-sub" hidden><td colspan="13"><table class="scn-sub-t"><thead><tr><th>CTCK</th><th>Ngày</th><th>Khuyến nghị</th><th>GMT</th><th>LNST dự phóng</th><th>LNST năm sau</th><th>Tên báo cáo</th></tr></thead><tbody>${c.reports.map(x => `<tr><td>${esc(x.ctck)}</td><td>${dmy(x.date)}</td><td>${esc(x.rec === 'KHÁC' ? 'Không nêu' : x.rec)}</td><td>${fin(x.gmt) ? nf(x.gmt * 1000, 0) : 'N/A'}</td><td>${fin(x.lnst26f) ? nf(x.lnst26f, 0) : 'N/A'}</td><td>${fin(x.lnst27f) ? nf(x.lnst27f, 0) : 'N/A'}</td><td>${esc(x.title || '')}</td></tr>`).join('')}</tbody></table></td></tr>` : '';
    return `<tr><td><b>${esc(c.ticker)}</b>${has ? `<button type="button" class="scn-more" aria-expanded="false">▸ ${c.reports.length} báo cáo</button>` : ''}</td>
      <td>${c.n_ctck || '—'}</td><td>${c.rec.mua + c.rec.trung_lap + c.rec.ban ? `${c.rec.mua} / ${c.rec.trung_lap} / ${c.rec.ban}` : '—'}</td>
      <td>${fin(c.gmt) ? nf(c.gmt * 1000, 0) : '—'}</td><td>${fin(c.gmt_low) ? `${nf(c.gmt_low * 1000, 0)} – ${nf(c.gmt_high * 1000, 0)}` : '—'}</td><td>${fin(c.close) ? nf(c.close * 1000, 0) : '—'}</td>
      <td class="${c.upside > 0 ? 'up' : c.upside < 0 ? 'dn' : ''}">${fin(c.upside) ? sg(c.upside, 1, '%') : '—'}</td><td>${fin(c.pb) ? xm(c.pb) : '—'}</td><td>${fin(c.pb_target) ? xm(c.pb_target) : '—'}</td>
      <td>${fin(c.lnst26f) ? nf(c.lnst26f, 0) : '—'}</td><td>${fin(c.plan_lnst26) ? nf(c.plan_lnst26, 0) : '—'}</td><td>${fin(c.pe_fwd) ? xm(c.pe_fwd, 1) : '—'}</td>
      <td>${r ? `${esc(r.ctck)} · ${dmy(r.date)}` : 'Chưa có'}</td></tr>${sub}`;
  }).join('');
  tb.querySelectorAll('.scn-more').forEach(b => b.addEventListener('click', () => { const row = b.closest('tr').nextElementSibling, on = row.hidden; row.hidden = !on; b.setAttribute('aria-expanded', String(on)); b.textContent = (on ? '▾ ' : '▸ ') + b.textContent.slice(2); }));
}

// Nhãn cuối thanh và vòng tròn đánh dấu, vẽ trên canvas.
const labelPlugin = (id, labelOf, marks) => ({id,
  afterDatasetsDraw(ch) { const {ctx, chartArea: a, scales: {x, y}} = ch, meta = ch.getDatasetMeta(0); ctx.save(); ctx.font = '600 11px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle';
    meta.data.forEach((bar, i) => { const t = labelOf(i); if (t == null) return; const neg = bar.x < x.getPixelForValue(0); ctx.fillStyle = '#3b4256'; ctx.textAlign = neg ? 'right' : 'left'; ctx.fillText(t, neg ? bar.x - 6 : bar.x + 6, bar.y); });
    (marks || []).forEach(m => { const v = m.values; meta.data.forEach((bar, i) => { if (!fin(v[i])) return; const px = x.getPixelForValue(v[i]); if (px < a.left || px > a.right + 2) return; ctx.beginPath(); ctx.arc(px, bar.y, 5, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = m.color; ctx.stroke(); }); });
    (ch.$vlines || []).forEach(l => { if (!fin(l.v)) return; const px = x.getPixelForValue(l.v); ctx.strokeStyle = l.color; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = l.color; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(l.t, px, a.top - 5); ctx.textBaseline = 'middle'; });
    ctx.restore(); }});

const dropCard = (root, id) => { const c = root.querySelector(`[data-block-id="${id}"]`); const g = c?.parentElement; c?.remove(); if (g?.classList.contains('scn-grid') && !g.children.length) g.remove(); };

function hbar(root, id, rows, o) {
  if (!rows.length) { dropCard(root, id); return null; }
  const cv = root.querySelector(`[data-block-id="${id}"] canvas`); if (!cv) return null;
  const h = Math.max(150, rows.length * 30 + 70); cv.parentElement.style.height = h + 'px';
  const ch = new Chart(cv, {type: 'bar', plugins: [labelPlugin('scl-' + id, o.label, o.marks)],
    data: {labels: rows.map(r => `${r.ticker}${o.n && r.n_ctck > 0 ? ` (${r.n_ctck})` : ''}`), datasets: [{data: rows.map(o.value), backgroundColor: rows.map(r => o.color ? o.color(r) : r.color), borderRadius: 3, barThickness: 20}]},
    options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: reduce ? false : {duration: 700}, layout: {padding: {top: o.vlines?.length ? 20 : 4, right: 54}},
      scales: {x: {...AX, min: o.min, suggestedMax: o.max, ticks: {...AX.ticks, callback: o.tick}, title: {display: !!o.unit, text: o.unit, font, color: '#7a8399'}}, y: {...AX, grid: {display: false}, ticks: {...AX.ticks, color: '#3b4256', font: {...font, weight: '600'}}}},
      plugins: {legend: {display: false}, tooltip: {...TT, callbacks: {title: it => rows[it[0].dataIndex].ticker, label: it => o.tip(rows[it.dataIndex])}}}}});
  ch.$vlines = o.vlines || [];
  charts.push(ch); return ch;
}

function build(root) {
  if (built || !window.Chart) return; built = true;
  // 07/12/2026: chart P/B ngành theo tuần ẩn (trùng lịch sử P/E, P/B theo ngày cùng sub-tab Định giá); không dựng.
  const up = C.filter(c => fin(c.upside)).sort((a, b) => b.upside - a.upside);
  hbar(root, 'sector-cs-upside', up, {n: true, value: r => r.upside, label: i => sg(up[i].upside, 0, '%'), tick: v => v + '%', unit: '%', min: Math.floor((Math.min(0, ...up.map(r => r.upside)) - 5) / 10) * 10, max: Math.max(0, ...up.map(r => r.upside)) + 14,
    tip: r => [`Upside ${sg(r.upside, 1, '%')} (${r.n_ctck} CTCK)`, `GMT trung vị ${nf(r.gmt * 1000, 0)} đ · khoảng ${nf(r.gmt_low * 1000, 0)} – ${nf(r.gmt_high * 1000, 0)}`, `Giá ${nf(r.close * 1000, 0)} đ`]});
  const pf = C.filter(c => fin(c.pe_fwd)).sort((a, b) => a.pe_fwd - b.pe_fwd);
  hbar(root, 'sector-cs-pefwd', pf.map(c => ({...c, n_ctck: c.n_lnst, color: c.n_lnst >= 2 ? GCOL[c.group] || GREY : GREY})), {n: true, value: r => r.pe_fwd, label: i => xm(pf[i].pe_fwd, 1), tick: v => v + 'x', unit: 'lần', min: 0, max: Math.max(...pf.map(r => r.pe_fwd), S.pe_ttm || 0) * 1.12,
    vlines: fin(S.pe_ttm) ? [{v: S.pe_ttm, color: REDL, t: `P/E TTM ngành ${xm(S.pe_ttm, 1)}`}] : [], tip: r => [`P/E forward ${xm(r.pe_fwd, 1)}`, `LNST dự phóng trung vị ${nf(r.lnst26f, 0)} tỷ (${r.n_lnst} CTCK)`, `P/E TTM ${xm(r.pe, 1)}`]});
  const pb = C.filter(c => fin(c.pb)).sort((a, b) => (fin(a.pb_target) ? a.pb_target : -1) - (fin(b.pb_target) ? b.pb_target : -1) || a.pb - b.pb).reverse();
  hbar(root, 'sector-cs-pbtarget', pb, {n: false, value: r => r.pb, color: r => r.n_ctck >= 2 ? GCOL[r.group] || GREY : GREY, label: i => xm(pb[i].pb), tick: v => v + 'x', unit: 'lần', min: 0, max: Math.max(...pb.map(r => r.pb_target || r.pb)) * 1.15,
    marks: [{values: pb.map(r => r.pb_target), color: NAVY}], vlines: fin(S.pb_now) ? [{v: S.pb_now, color: REDL, t: `P/B ngành ${xm(S.pb_now)}`}] : [],
    tip: r => [`P/B hiện tại ${xm(r.pb)}`, `P/B tại giá mục tiêu ${xm(r.pb_target)}${r.n_ctck ? ` (${r.n_ctck} CTCK)` : ''}`]});
  buildGroup(root); buildLnst(root); buildRec(root);
  root.querySelectorAll('.scn-lg').forEach(l => { if (!l.children.length) l.remove(); });
  // Gộp "P/B theo mã" và "P/B theo nhóm" thành một thẻ có nút đổi cách xem (07/12/2026).
  const pbc = root.querySelector('[data-block-id="sector-cs-pbtarget"]'), grpBox = pbc?.querySelector('[data-block-id="sector-cs-pbgroup"]'), codeBox = pbc?.querySelector(':scope > .scn-box');
  if (pbc) pbc.querySelectorAll('.scn-view button').forEach(b => b.addEventListener('click', () => { const g = b.dataset.v === 'nhom'; pbc.querySelectorAll('.scn-view button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    if (grpBox) { grpBox.hidden = !g; codeBox.hidden = g; } charts.forEach(c => c.resize()); }));
  if (pbc && !grpBox) pbc.querySelector('.scn-view')?.remove();
  root.querySelectorAll('.scn-grid').forEach(g => { if (g.children.length === 1) g.style.gridTemplateColumns = 'minmax(0,1fr)'; });  // thẻ bị bỏ vì thiếu số: thẻ còn lại trải hết hàng
}

function buildPB(root) {
  const s = S.pb_series; if (!s?.length) { dropCard(root, 'sector-cs-pb'); return; }
  const cv = root.querySelector('[data-block-id="sector-cs-pb"] canvas'), dates = s.map(r => r[0]), vals = s.map(r => r[1]);
  const lastD = new Date(dates.at(-1) + 'T00:00:00Z'), tgtD = new Date(S.target_date + 'T00:00:00Z'), weeks = Math.max(1, Math.round((tgtD - lastD) / 6048e5));
  const fut = Array.from({length: weeks}, (_, k) => { const d = new Date(lastD.getTime() + (k + 1) * 6048e5); return d.toISOString().slice(0, 10); });
  fut[fut.length - 1] = S.target_date;
  const labels = [...dates, ...fut], n = dates.length;
  const mu = mean(vals), sd = Math.sqrt(mean(vals.map(v => (v - mu) ** 2)));
  const hasFwd = fin(S.pb_target_covered);
  const fwd = labels.map((_, i) => i === n - 1 ? vals[n - 1] : i === labels.length - 1 && hasFwd ? S.pb_target_covered : null);
  const main = labels.map((_, i) => i < n ? vals[i] : null);
  let lo = 0, hi = labels.length - 1, hov = null;
  const plug = {id: 'scnPB', beforeDatasetsDraw(ch) { const {ctx, chartArea: a, scales: {y}} = ch; ctx.save(); ctx.font = '500 10.5px Inter, system-ui, sans-serif'; ctx.textBaseline = 'bottom';
      [[mu + sd, `+1σ ${xm(mu + sd)}`, GOLD, [5, 4]], [mu, `TB ${xm(mu)}`, '#8a92a6', [2, 3]], [mu - sd, `−1σ ${xm(mu - sd)}`, GOLD, [5, 4]]].forEach(([v, t, c, d]) => { if (v < y.min || v > y.max) return; const py = y.getPixelForValue(v);
        ctx.strokeStyle = c; ctx.setLineDash(d); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a.left, py); ctx.lineTo(a.right, py); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = c; ctx.textAlign = 'left'; ctx.fillText(t, a.left + 4, py - 2); });
      if (hov != null) { const px = ch.scales.x.getPixelForValue(hov); ctx.strokeStyle = '#c9cfdd'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke(); } ctx.restore(); }};
  const ch = new Chart(cv, {type: 'line', plugins: [plug],
    data: {labels, datasets: [{label: `P/B ngành ${LABEL}`, data: main, borderColor: LINE, backgroundColor: LINE, borderWidth: 1.8, pointRadius: 0, pointHoverRadius: 4, tension: 0.1, spanGaps: false, order: 2},
      {label: 'Tới P/B tại giá mục tiêu', data: fwd, borderColor: REDL, borderWidth: 2, borderDash: [6, 4], pointRadius: ctx => ctx.dataIndex === labels.length - 1 ? 4 : 0, pointBackgroundColor: REDL, tension: 0, spanGaps: true, hidden: !hasFwd, order: 1}]},
    options: {responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false}, layout: {padding: {top: 6, right: 8}},
      onHover: (e, els) => { const i = els.length ? els[0].index : null; if (i !== hov) { hov = i; ch.draw(); } },
      scales: {x: {...AX, grid: {display: false}, ticks: {...AX.ticks, maxTicksLimit: 9, maxRotation: 0, callback(v) { const d = labels[v]; return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4) : ''; }}}, y: {...AX, ticks: {...AX.ticks, callback: v => nf(v, 1) + 'x'}, title: {display: true, text: 'lần', font, color: '#7a8399'}}},
      plugins: {legend: {display: false}, tooltip: {...TT, filter: it => it.raw != null, callbacks: {title: it => dmy(labels[it[0].dataIndex]) + (it[0].dataIndex >= n ? ' (giá mục tiêu)' : ''), label: it => `${it.dataset.label}: ${xm(it.raw)}`}}}}});
  charts.push(ch);
  const fitY = () => { const sl = [...main.slice(lo, Math.min(hi, n - 1) + 1), ...(hi >= n && hasFwd ? [S.pb_target_covered] : []), mu + sd, mu - sd].filter(fin); const a = Math.min(...sl), b = Math.max(...sl), p = (b - a) * 0.08 || 0.1;
    ch.options.scales.y.min = Math.floor((a - p) * 10) / 10; ch.options.scales.y.max = Math.ceil((b + p) * 10) / 10; ch.options.scales.x.min = lo; ch.options.scales.x.max = hi; ch.update('none'); };
  const range = r => { const end = labels.length - 1, last = new Date(dates.at(-1) + 'T00:00:00Z'); const back = d => { const t = new Date(last); t.setUTCDate(t.getUTCDate() - d); return t.toISOString().slice(0, 10); };
    const from = {'1M': back(31), '3M': back(92), '6M': back(183), '1Y': back(365), '3Y': back(1096), 'YTD': `${last.getUTCFullYear()}-01-01`, 'Tất cả': dates[0]}[r];
    lo = Math.max(0, dates.findIndex(d => d >= from)); hi = end; fitY(); };
  root.querySelectorAll('.scn-ranges button').forEach(b => b.addEventListener('click', () => { root.querySelectorAll('.scn-ranges button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); range(b.dataset.r); }));
  range('Tất cả');
  const lg = cv.closest('.card').querySelector('.scn-lg');
  lg.innerHTML = `<span><i style="background:${LINE}"></i>P/B ngành ${esc(LABEL)} (${C.length} mã)</span>${hasFwd ? `<span><i class="scn-dash" style="border-color:${REDL}"></i>Tới P/B tại giá mục tiêu ${xm(S.pb_target_covered)} (${dmy(S.target_date).slice(0, 5)}) · ${S.covered_n} mã đủ đồng thuận, ${nf(S.covered_cap_pct, 0)}% vốn hóa</span>` : ''}`;
}

function buildGroup(root) {
  const gs = D.groups.map(g => { const m = cov.filter(c => c.group === g.id); return {g: g.label, now: median(m.map(c => c.pb)), tgt: median(m.map(c => c.pb_target)), n: m.length}; }).filter(x => x.n);
  if (!gs.length) { dropCard(root, 'sector-cs-pbgroup'); return; }
  const cv = root.querySelector('[data-block-id="sector-cs-pbgroup"] canvas'); cv.parentElement.style.height = '300px';
  const mu = S.pb_series?.length ? mean(S.pb_series.map(r => r[1])) : null;
  const plug = {id: 'scng', afterDatasetsDraw(ch) { const {ctx, chartArea: a, scales: {y}} = ch; ctx.save(); if (fin(mu)) { const py = y.getPixelForValue(mu); ctx.strokeStyle = '#8a92a6'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(a.left, py); ctx.lineTo(a.right, py); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#6b7389'; ctx.font = '500 10.5px Inter, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`TB cả chuỗi ${xm(mu)}`, a.left + 4, py - 5); }
      ch.data.datasets.forEach((d, k) => ch.getDatasetMeta(k).data.forEach((bar, i) => { if (!fin(d.data[i])) return; ctx.fillStyle = '#3b4256'; ctx.font = '600 11px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(xm(d.data[i]), bar.x, bar.y - 6); })); ctx.restore(); }};
  charts.push(new Chart(cv, {type: 'bar', plugins: [plug], data: {labels: gs.map(x => `${x.g} (${x.n})`), datasets: [{label: 'P/B hiện tại (trung vị)', data: gs.map(x => x.now), backgroundColor: '#8a8fc4', borderRadius: 3}, {label: 'P/B tại giá mục tiêu (trung vị)', data: gs.map(x => x.tgt), backgroundColor: '#e3d9aa', borderRadius: 3}]},
    options: {responsive: true, maintainAspectRatio: false, animation: reduce ? false : {duration: 700}, layout: {padding: {top: 18}}, scales: {x: {...AX, grid: {display: false}}, y: {...AX, min: 0, ticks: {...AX.ticks, callback: v => nf(v, 1) + 'x'}, title: {display: true, text: 'lần', font, color: '#7a8399'}}},
      plugins: {legend: {display: true, position: 'bottom', labels: {font, boxWidth: 10, boxHeight: 10, color: '#3b4256'}}, tooltip: {...TT, displayColors: true, callbacks: {label: it => `${it.dataset.label}: ${xm(it.raw)}`}}}}}));
}

function buildLnst(root) {
  if (!HAS_LNST) { dropCard(root, 'sector-cs-lnst'); return; }
  const rows = C.filter(c => fin(c.lnst26f) || fin(c.plan_lnst26)).sort((a, b) => (b.lnst26f ?? b.plan_lnst26) - (a.lnst26f ?? a.plan_lnst26));
  const mx = Math.max(0, ...rows.flatMap(r => [r.lnst26f, r.plan_lnst26]).filter(fin));
  hbar(root, 'sector-cs-lnst', rows.map(r => ({...r, n_ctck: r.n_lnst, color: r.n_lnst >= 2 ? GCOL[r.group] || GREY : GREY})), {n: true, value: r => r.lnst26f, label: i => fin(rows[i].lnst26f) ? nf(rows[i].lnst26f, 0) : null, tick: v => nf(v, 0), unit: 'tỷ đồng', min: 0, max: mx * 1.18,
    marks: [{values: rows.map(r => r.plan_lnst26), color: GOLD}], tip: r => [`LNST dự phóng trung vị ${fin(r.lnst26f) ? nf(r.lnst26f, 0) + ' tỷ (' + r.n_lnst + ' CTCK)' : 'N/A'}`, `Kế hoạch ĐHĐCĐ ${fin(r.plan_lnst26) ? nf(r.plan_lnst26, 0) + ' tỷ' : 'N/A'}`]});
  const lg = root.querySelector('[data-block-id="sector-cs-lnst"] .scn-lg');
  if (lg) lg.innerHTML = `<span><i style="background:#8a8fc4"></i>LNST dự phóng trung vị (màu theo nhóm)</span><span><i class="scn-ring" style="border-color:${GOLD}"></i>Kế hoạch ĐHĐCĐ</span>`;
}

function buildRec(root) {
  const rows = C.filter(c => c.rec.mua + c.rec.trung_lap + c.rec.ban > 0).sort((a, b) => (b.rec.mua + b.rec.trung_lap + b.rec.ban) - (a.rec.mua + a.rec.trung_lap + a.rec.ban) || a.ticker.localeCompare(b.ticker));
  if (!rows.length) { dropCard(root, 'sector-cs-rec'); return; }
  const cv = root.querySelector('[data-block-id="sector-cs-rec"] canvas'); cv.parentElement.style.height = Math.max(150, rows.length * 30 + 90) + 'px';
  const ch = new Chart(cv, {type: 'bar', data: {labels: rows.map(r => r.ticker), datasets: Object.entries(REC).map(([k, [t, c]]) => ({label: t, data: rows.map(r => r.rec[k]), backgroundColor: c, barThickness: 20, stack: 's'}))},
    options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: reduce ? false : {duration: 700}, scales: {x: {...AX, stacked: true, ticks: {...AX.ticks, stepSize: 1, precision: 0}, title: {display: true, text: 'số CTCK', font, color: '#7a8399'}}, y: {...AX, stacked: true, grid: {display: false}, ticks: {...AX.ticks, color: '#3b4256', font: {...font, weight: '600'}}}},
      plugins: {legend: {display: false}, tooltip: {...TT, displayColors: true, callbacks: {label: it => it.raw ? `${it.dataset.label}: ${it.raw} CTCK` : null}}}}});
  charts.push(ch);
  const lg = cv.closest('.card').querySelector('.scn-lg');
  lg.innerHTML = Object.entries(REC).map(([k, [t, c]], i) => `<button type="button" data-i="${i}" aria-pressed="true"><i style="background:${c}"></i>${t}</button>`).join('');
  lg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i, on = !ch.isDatasetVisible(i); ch.setDatasetVisibility(i, on); b.setAttribute('aria-pressed', String(on)); ch.update('none'); }));
}

(window.VALUATION_EXTRA_TABS ||= []).push({sub: 'consensus', label: 'Định giá · Consensus', mount});
})();
