/* Tài chính ngành › Định giá › "Định giá và xác suất sinh lời" (09/12/2026).
   Số: window.VALUATION_BT[khóa] (data/valuation-backtest/<khóa>.js, scripts/run_valuation_backtest.py, schema vbt-1.0).
   Gắn ngay dưới chart P/E, P/B từng mã (.ov3 của valuation-history-chart.js). Không tự điền số: trường null hiện N/A + lý do từ data_quality.
   Đơn vị: tự nhận (0–1 hay 0–100) hoặc đọc D.config.units = {prob, ret, pct} ('fraction'|'percent'). */
(() => {
'use strict';
const fin = v => typeof v === 'number' && Number.isFinite(v);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : 'N/A';
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const dmy = d => d ? String(d).slice(8, 10) + '/' + String(d).slice(5, 7) + '/' + String(d).slice(0, 4) : '';
const my = d => d ? String(d).slice(5, 7) + '/' + String(d).slice(0, 4) : '';
const REL = {validated: 'Đã kiểm chứng', indicative: 'Gợi ý', insufficient: 'Thiếu dữ liệu', not_supported: 'Không có bằng chứng'};
const RELRANK = {validated: 3, indicative: 2, insufficient: 1, not_supported: 0};
const HZ = [['1', '1T'], ['3', '3T'], ['6', '6T'], ['12', '12T']], WIN = [['36', '3N'], ['60', '5N'], ['120', '10N'], ['exp', 'Toàn bộ']];
const THR = ['5', '10', '15', '20', '30'];
const VALN = {pe: 'P/E', pb: 'P/B'};
// Ngành mà P/E một kỳ không đại diện (theo PROFILES trong assets/peer-valuation.js: bội số đầu tiên là P/B). khóa valuation-daily → lý do.
const PB_FIRST = {
  steel: 'Thép là ngành chu kỳ: P/E thấp ở đỉnh lợi nhuận không có nghĩa là rẻ nên so P/B với lịch sử.',
  kcn: 'Lợi nhuận KCN ghi nhận theo thời điểm bàn giao đất nên P/B ổn định hơn P/E.',
  construction: 'Nhà thầu lợi nhuận mỏng, rủi ro ở công nợ và vốn lưu động nên so P/B.',
  ship: 'Vận tải biển định giá theo tài sản: P/E thấp ở đỉnh cước hoặc khi lãi bán tàu không đại diện.',
  re: 'Lợi nhuận chủ đầu tư ghi nhận theo bàn giao nên P/B ổn định hơn P/E.',
  realestate: 'Lợi nhuận chủ đầu tư ghi nhận theo bàn giao nên P/B ổn định hơn P/E.',
  bank: 'Ngân hàng định giá theo vốn chủ (P/B so ROE).', insurance: 'Bảo hiểm định giá theo vốn chủ (P/B so ROE).', securities: 'Chứng khoán định giá theo vốn chủ (P/B so ROE).'
};

const css = (() => { const s = document.currentScript?.src; if (!s) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = s.replace(/\.js(\?.*)?$/, '.css$1'); document.head.append(l); })();

function build(host) {
  const BT = window.VALUATION_BT || {}, keys = Object.keys(BT), key = keys.find(k => !/_wi$/.test(k)) || keys[0], Db = key && BT[key], Dw = key && BT[key + '_wi'];
  if (!Db || !window.Chart) return false;
  // '<khóa>_wi' là nguồn phụ của '<khóa>' (cùng schema); mặc định nguồn có lịch sử dài hơn.
  const t0 = x => x?.series?.dates?.[0] || '9999';
  let srcSel = Dw && t0(Dw) < t0(Db) ? 'wi' : 'base', D, SNAP, SER, DQ, CFG;
  const setD = () => { D = srcSel === 'wi' ? Dw : Db; SNAP = D.snapshot || {}; SER = D.series || {}; DQ = D.data_quality || {}; CFG = D.config || {}; };
  setD();
  const srcName = x => String(x?.sources?.valuation_inputs || x?.sources?.prices || x?.sources?.wi || Object.values(x?.sources || {})[0] || '').trim().split(/[\s(;,\/]/)[0] || 'dữ liệu engine';
  const SRCN = () => srcName(D);
  const dark = () => document.documentElement.dataset.theme === 'dark';
  const C = () => dark() ? {ink: '#F5F5F5', mut: '#A3A3A3', grid: '#2A2A2A', navy: '#8997D6', blue: '#8997D6', teal: '#59C5C8', gold: '#FFD45D', purple: '#d77aa8', fav: '#4FD69C', risk: '#FF7A8A', gray: '#8A8A8A'}
    : {ink: '#303540', mut: '#596272', grid: '#EEF0F6', navy: '#1D2678', blue: '#2938A8', teal: '#2B8E91', gold: '#c98a00', purple: '#861C52', fav: '#2f9e6b', risk: '#d1495b', gray: '#8a93a8'};
  const SM = innerWidth < 600;
  const alpha = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

  // Đơn vị
  let U; const calcU = () => { U = (() => {
    const u = CFG.units || {};
    const anyRow = (() => { const b = D.buckets?.pe?.['60']?.['6']?.full || []; return b.find(r => fin(r.win)); })();
    const w = fin(SNAP.win6) ? SNAP.win6 : anyRow?.win;
    const fw = (SER.fwd?.['6'] || []).filter(fin), pc = (SER.roll?.pe?.['60']?.pct || []).filter(fin);
    return {
      prob: u.prob ? u.prob === 'percent' : fin(w) ? w > 1 : false,
      ret: u.ret ? u.ret === 'percent' : fw.length ? Math.max(...fw.map(Math.abs)) > 5 : false,
      pct: u.pct ? u.pct === 'percent' : pc.length ? Math.max(...pc) > 1 : fin(SNAP.pe_pct) ? SNAP.pe_pct > 1 : true
    };
  })(); };
  calcU();
  const P = v => fin(v) ? (U.prob ? v : v * 100) : null, R = v => fin(v) ? (U.ret ? v : v * 100) : null, Q = v => fin(v) ? (U.pct ? v : v * 100) : null;
  const pf = (v, d = 0) => fin(v) ? nf(v, d) + '%' : 'N/A', xf = (v, d = 1) => fin(v) ? nf(v, d) + 'x' : 'N/A';
  const missing = f => (DQ.missing_fields || []).find(m => String(m).toLowerCase().includes(f)) || null;
  const naMsg = (f, what) => `N/A: ${esc(what || 'chưa có dữ liệu')}${missing(f) ? ' (' + esc(missing(f)) + ')' : ''}`;

  // Chỉ số mặc định theo ngành
  const defPB0 = () => !!(PB_FIRST[key] || CFG.default_valuation === 'pb'); let defPB = defPB0();
  const valDef = () => CFG.default_valuation === 'pe' ? 'pe' : defPB ? 'pb' : 'pe';
  const S = {val: valDef(), h: '6', win: '60', rel: false, basket: 'full', oos: false, thr: '15', combo: false, ev: null, heat: 'win'};
  let peRef = defPB; // P/E chỉ tham khảo
  const sect = el('section', 'vbt'); sect.dataset.blockId = 'valuation-backtest'; sect.dataset.updateKind = 'derived';
  const tip = el('div', 'vbt-tip'); document.body.append(tip);
  const showTip = (e, html) => { tip.innerHTML = html; tip.style.display = 'block'; const w = tip.offsetWidth; tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, e.clientX + 12)) + 'px'; tip.style.top = Math.min(innerHeight - tip.offsetHeight - 6, e.clientY + 14) + 'px'; };
  const hideTip = () => { tip.style.display = 'none'; };

  const seg = (role, label, items) => `<label>${label}<span class="vbt-seg" data-role="${role}">${items.map(([k, t, x]) => `<button type="button" data-v="${k}" aria-pressed="false"${x ? ` title="${esc(x)}"` : ''}>${t}</button>`).join('')}</span></label>`;
  sect.innerHTML = `<div class="vbt-head"><h3 class="vbt-title">Định giá và xác suất sinh lời</h3>
    <p class="vbt-lead">Khi định giá ngành ở vùng rẻ hay đắt so với lịch sử, xác suất có lãi sau 1–12 tháng thay đổi ra sao? Số từ lịch sử, không phải dự báo; đọc kèm độ tin cậy và số quan sát.</p></div>
    <div class="vbt-notes"></div><div class="vbt-v2"></div><details class="vbt-legacy" open><summary>Kiểm định chi tiết theo bucket P/E, P/B</summary><div class="vbt-ctl">${Dw ? seg('src', 'Nguồn', [['base', `Rổ dashboard (${esc(srcName(Db))}, từ ${esc(t0(Db).slice(0, 4))})`], ['wi', `${esc(/^Ngành/i.test(Dw.label || '') ? Dw.label : 'Ngành ' + (Dw.label || ''))} (${esc(srcName(Dw))}, từ ${esc(t0(Dw).slice(0, 4))})`]]) : ''}${seg('val', 'Định giá', [['pe', peRef ? 'P/E <small>tham khảo</small>' : 'P/E', peRef ? 'P/E một kỳ không đại diện cho ngành này' : ''], ['pb', 'P/B'], ['combo', 'Kết hợp']])}
      ${seg('h', 'Kỳ hạn', HZ.map(([k, t]) => [k, t]))}${seg('win', 'Cửa sổ', WIN.map(([k, t]) => [k, t]))}
      ${seg('rel', 'Lợi suất', [['abs', 'Tuyệt đối'], ['rel', 'So VN-Index']])}${seg('basket', 'Rổ', [['full', 'Toàn ngành'], ['liquid', 'Đủ thanh khoản']])}
      ${seg('mode', 'Chế độ', [['hist', 'Lịch sử'], ['oos', 'Ngoài mẫu']])}${seg('thr', 'Ngưỡng giảm', THR.map(t => [t, t + '%']))}</div>
    <div class="vbt-notes2"></div><div class="vbt-body"></div></details>`;
  const body = sect.querySelector('.vbt-body'), notes = sect.querySelector('.vbt-notes'), notes2 = sect.querySelector('.vbt-notes2'), v2 = sect.querySelector('.vbt-v2'), legacy = sect.querySelector('.vbt-legacy');
  const press = () => {
    const cur = {src: srcSel, val: S.combo ? 'combo' : S.val, h: S.h, win: S.win, rel: S.rel ? 'rel' : 'abs', basket: S.basket, mode: S.oos ? 'oos' : 'hist', thr: S.thr};
    sect.querySelectorAll('.vbt-ctl .vbt-seg').forEach(g => g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(cur[g.dataset.role] === b.dataset.v))));
    const peBtn = sect.querySelector('.vbt-seg[data-role="val"] button[data-v="pe"]');
    if (peBtn) { peBtn.innerHTML = peRef ? 'P/E <small>tham khảo</small>' : 'P/E'; peBtn.title = peRef ? 'P/E một kỳ không đại diện cho ngành này' : ''; }
  };
  sect.querySelectorAll('.vbt-ctl .vbt-seg').forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v, r = g.dataset.role;
    if (r === 'src') { srcSel = v; setD(); calcU(); defPB = defPB0(); peRef = defPB; S.val = valDef(); S.combo = false; S.ev = null; } else if (r === 'val') { S.combo = v === 'combo'; if (!S.combo) S.val = v; } else if (r === 'rel') S.rel = v === 'rel'; else if (r === 'mode') S.oos = v === 'oos'; else S[r] = v;
    press(); if (r === 'src') render(); else renderLegacy(); if (r === 'mode' && S.oos) sect.querySelector('[data-vbt="oos"]')?.scrollIntoView({behavior: 'smooth', block: 'start'});
  }));

  // ---------- dữ liệu theo control ----------
  const V = () => S.val;
  const rowsOf = (val = V(), win = S.win, h = S.h) => { const b = D.buckets?.[val]?.[win]?.[h]; return b?.[S.basket] || (S.basket === 'liquid' ? [] : b?.full) || []; };
  const rollOf = (val = V(), win = S.win) => SER.roll?.[val]?.[win] || null;
  const lastIdx = a => { for (let i = (a || []).length - 1; i >= 0; i--) if (fin(a[i])) return i; return -1; };
  const curPct = (val = V()) => { const r = rollOf(val); const i = lastIdx(r?.pct); return i >= 0 ? Q(r.pct[i]) : (S.win === String(SNAP.window || 60) ? Q(SNAP[val + '_pct']) : null); };
  const curRow = (val = V()) => { const p = curPct(val); if (!fin(p)) return null; const rs = rowsOf(val); const bs = Math.max(...rs.map(r => r.hi).filter(fin)) <= 1 ? 100 : 1; return rs.find(r => fin(r.lo) && fin(r.hi) && p >= r.lo * bs - 1e-9 && p <= r.hi * bs + 1e-9) || null; };
  const w = (r) => S.rel ? r.win_rel : r.win, base = r => S.rel ? r.base_rel : r.base;
  const med = r => S.rel ? r.med_ex : r.med, medci = r => S.rel ? r.med_ex_ci : r.med_ci, lift = r => S.rel ? r.lift_rel : r.lift, liftci = r => S.rel ? r.lift_rel_ci : r.lift_ci;
  const relOf = r => r?.rel || 'insufficient';
  const cap = rel => S.oos && RELRANK[rel] > 2 ? 'indicative' : rel; // toàn mẫu không được gọi là đã kiểm chứng ngoài mẫu
  const badge = rel => `<span class="vbt-badge ${rel}">${REL[rel]}</span>`;
  const unitTxt = () => S.rel ? 'chênh so VN-Index' : 'tuyệt đối';

  // ---------- thẻ ----------
  const charts = [];
  function card(parent, {id, title, how, src, rel, cls = '', h = ''}) {
    const c = el('div', 'card vbt-card ' + cls); c.dataset.blockId = 'vbt-' + id; c.dataset.updateKind = 'derived';
    c.innerHTML = `<div class="chart-title">${title}</div>${how ? `<p class="vbt-how"><b>Cách đọc:</b> ${how}</p>` : ''}<div class="vbt-main"></div>
      <div class="vbt-src">${rel ? badge(rel) : ''}</div><div class="pw-src">Nguồn: ${esc(String(src).replace(/WiData\/VNDirect/g, SRCN()))}</div>`;
    parent.append(c); const main = c.querySelector('.vbt-main'); main.dataset.h = h; return main;
  }
  const hidden = [];
  function na(main, msg, keep) { const c = !keep && main.closest('.vbt-card'); if (c) { hidden.push({t: c.querySelector('.chart-title')?.textContent || '', m: msg}); c.remove(); } else main.innerHTML = `<div class="vbt-na">${msg}</div>`; }
  function cv(main, cls = '') { main.innerHTML = `<div class="vbt-cv ${cls}"><canvas role="img"></canvas></div>`; return main.querySelector('canvas'); }
  function mk(main, cfg, cls, arr = charts) { const cn = cv(main, cls); const ch = new Chart(cn, cfg); arr.push(ch); cn.setAttribute('aria-label', cfg.__label || 'Biểu đồ'); return ch; }
  function gridCard(main, inner) { main.innerHTML = inner + '<svg class="chart" width="0" height="0" aria-hidden="true" style="position:absolute"></svg>'; }
  const baseOpts = (extra = {}) => ({responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false}, ...extra});
  const axis = (o = {}) => ({grid: {color: C().grid}, ticks: {color: C().mut, font: {size: 11}, ...(o.ticks || {})}, border: {display: false}, ...o, ...(o.title ? {title: {display: true, text: o.title, color: C().mut, font: {size: 11}}} : {})});
  const legendOpts = {display: true, position: 'bottom', labels: {color: C().mut, boxWidth: 12, boxHeight: 3, font: {size: 11}, usePointStyle: false}};

  // plugin nền vùng theo thời gian
  const zonePlugin = zone => ({id: 'vbtZone', beforeDatasetsDraw(ch) {
    const {ctx, chartArea: a, scales: {x}} = ch; if (!a || !zone) return; const c = C();
    const ok = evValidated(); // xanh/đỏ chỉ khi đạt tiêu chí OOS đã khóa; chưa thì vùng rẻ/đắt tô xám (mô tả)
    const col = ok ? {fav: alpha(c.fav, .16), risk: alpha(c.risk, .15), neutral: alpha(c.gray, .09), unval: alpha(c.gray, .03)} : {fav: alpha(c.gray, .14), risk: alpha(c.gray, .22), neutral: alpha(c.gray, .05), unval: alpha(c.gray, .03)};
    ctx.save(); let i = 0; const n = zone.length;
    while (i < n) { const z = zone[i]; let j = i; while (j + 1 < n && zone[j + 1] === z) j++;
      if (z && col[z]) { const x0 = Math.max(a.left, x.getPixelForValue(i) - (i ? (x.getPixelForValue(i) - x.getPixelForValue(i - 1)) / 2 : 0)), x1 = Math.min(a.right, x.getPixelForValue(j) + (x.getPixelForValue(Math.min(j + 1, n - 1)) - x.getPixelForValue(j)) / 2); ctx.fillStyle = col[z]; ctx.fillRect(x0, a.top, Math.max(1, x1 - x0), a.bottom - a.top); }
      i = j + 1; }
    ctx.restore(); }});
  const errPlugin = (cis, axisId) => ({id: 'vbtErr', afterDatasetsDraw(ch) {
    const {ctx, scales} = ch, y = scales[axisId], meta = ch.getDatasetMeta(0); ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 1.4;
    meta.data.forEach((bar, i) => { const ci = cis[i]; if (!ci || !fin(ci[0]) || !fin(ci[1])) return; const x = bar.x, y0 = y.getPixelForValue(ci[0]), y1 = y.getPixelForValue(ci[1]);
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.moveTo(x - 4, y0); ctx.lineTo(x + 4, y0); ctx.moveTo(x - 4, y1); ctx.lineTo(x + 4, y1); ctx.stroke(); });
    ctx.restore(); }});

  // ---------- KPI ----------
  function kpis(parent) {
    const val = V(), r = curRow(val), s = SNAP, isDef = S.win === String(s.window || 60) && S.h === '6' && S.basket === 'full';
    const pctNow = curPct(val), pe = s.pe, pb = s.pb;
    const tile = (l, v, sub, tipTxt) => `<div class="vbt-kpi" title="${esc(tipTxt || '')}"><div class="l">${l}</div><div class="v${v === 'N/A' ? ' na' : ''}">${v}</div><div class="s">${sub || ''}</div></div>`;
    const ci = x => Array.isArray(x) && fin(x[0]) && fin(x[1]) ? `CI 95%: ${nf(P(x[0]), 0)}–${nf(P(x[1]), 0)}%` : 'CI: N/A';
    const winV = r ? w(r) : (isDef ? (S.rel ? s.rel6 : s.win6) : null), baseV = r ? base(r) : (isDef ? (S.rel ? s.rel6_base : s.win6_base) : null);
    const mdV = r ? med(r) : null, mdCi = r ? medci(r) : null;
    const th = S.thr, cr = (D.correction?.[val]?.[S.h]?.rows || []).find(x => r && x.b === r.b), ce = cr?.entry?.[th], cb = cr?.base?.[th] ?? (th === '15' && isDef ? s.corr15_base : null);
    const cv = fin(ce) ? ce : (th === '15' && isDef ? s.corr15 : null);
    const rel = cap(r ? relOf(r) : (isDef && s.reliability) || 'insufficient');
    const why = r ? '' : ' (chưa xác định bucket hiện tại)', thin = rel === 'insufficient';
    const thinSub = raw => `${r && fin(r.n) ? 'n=' + nf(r.n, 0) + ', ' : ''}chưa đủ dữ liệu${raw && raw !== 'N/A' ? ' · số thô ' + raw : ''}`;
    parent.innerHTML = `<div class="vbt-kpis">
      ${tile('P/E hiện tại', xf(pe), peRef ? 'tham khảo cho ngành này' : 'gộp Σ vốn hóa ÷ Σ lợi nhuận', 'P/E gộp toàn ngành tại ' + dmy(D.asof))}
      ${tile('P/B hiện tại', xf(pb, 2), 'gộp Σ vốn hóa ÷ Σ vốn chủ', 'P/B gộp toàn ngành tại ' + dmy(D.asof))}
      ${tile('Percentile ' + VALN[val === 'combo' ? 'pe' : val], fin(pctNow) ? 'P' + nf(pctNow, 0) : 'N/A', 'cửa sổ ' + (WIN.find(x => x[0] === S.win)[1]), 'Vị trí so với lịch sử trong cửa sổ, chỉ dùng dữ liệu đến ngày hiện tại')}
      ${tile('Vùng hiện tại', r ? esc(r.b) : 'N/A', r ? `n = ${nf(r.n, 0)} · ${r.ep != null ? nf(r.ep, 0) + ' đợt trạng thái' : ''}` : 'thiếu bucket' , 'Bucket percentile của định giá hiện tại')}
      ${tile(`Win rate ${HZ.find(x => x[0] === S.h)[1]}`, thin ? 'N/A' : pf(P(winV)), thin ? thinSub(pf(P(winV))) + (fin(baseV) ? ' · nền ' + pf(P(baseV)) : '') : `${fin(baseV) ? 'nền ' + pf(P(baseV)) : 'nền N/A'} · ${S.rel ? 'so VN-Index' : 'lãi > 0'}${r && fin(r.n) ? ' · n=' + nf(r.n, 0) : ''}`, `Xác suất lợi suất ${unitTxt()} > 0 khi ở vùng này (${ci(r ? (S.rel ? r.lift_rel_ci : r.lift_ci) : isDef ? s.win6_ci : null)}${r ? '; CI là của chênh lệch so nền' : ''}). Nền = xác suất vô điều kiện cùng cửa sổ.${why}`)}
      ${tile(`Median ${HZ.find(x => x[0] === S.h)[1]}`, !thin && fin(mdV) ? pf(R(mdV), 1) : 'N/A', thin ? thinSub(fin(mdV) ? pf(R(mdV), 1) : '') : Array.isArray(mdCi) && fin(mdCi[0]) ? `CI ${nf(R(mdCi[0]), 1)}…${nf(R(mdCi[1]), 1)}%` : 'CI N/A', 'Trung vị lợi suất ' + unitTxt() + ' từ phiên cuối tháng t tới t+h')}
      ${tile(`Giảm > ${th}% sau vào`, thin ? 'N/A' : pf(P(cv)), thin ? thinSub(fin(cv) ? pf(P(cv)) : '') + (fin(cb) ? ' · nền ' + pf(P(cb)) : '') : fin(cb) ? 'nền ' + pf(P(cb)) : 'nền N/A', `Xác suất tụt hơn ${th}% so với giá vào trong ${HZ.find(x => x[0] === S.h)[1]}`)}
      ${tile('Độ tin cậy', REL[rel], 'theo n, đợt trạng thái, CI và ngoài mẫu', 'Tiêu chí đăng ký trước: win ≥ 65% và lift ≥ 10 đ.p., median > 0, CI sau Holm không chứa 0, ngoài mẫu cùng chiều')}</div>`;
  }

  // ---------- Row 2: regime ----------
  function regime(parent, val) {
    const dates = SER.dates || [], ser = SER[val] || [], r = rollOf(val), zone = SER.zone?.[val] || [], kw = SER.known_win6?.[val] || [], fw = SER.fwd?.[S.h] || [], fx = SER.fwd_ex?.[S.h] || [];
    const m = card(parent, {id: 'regime-' + val, title: `${VALN[val]} đang ở vùng nào so với lịch sử?`, how: 'Đường là định giá; nét đứt là trung vị cửa sổ; dải là P10–P90. ' + (evValidated() ? 'Nền xanh: vùng rẻ đã kiểm chứng, đỏ: vùng đắt/rủi ro, xám: trung tính, nhạt: chưa kiểm chứng được.' : 'Nền xám: vùng rẻ (xám vừa) và vùng đắt (xám đậm) là mô tả lịch sử, chưa kiểm chứng ngoài mẫu.'), src: 'WiData/VNDirect, tính theo dữ liệu đến từng ngày (không nhìn trước)', rel: cap(relOf(curRow(val)))});
    if (!dates.length || !ser.some(fin)) return na(m, naMsg(val, 'thiếu chuỗi ' + VALN[val]));
    const c = C(), n = dates.length, pick = k => r?.[k] ? r[k] : null, d = val === 'pb' ? 2 : 1;
    const ds = [{label: VALN[val], data: ser, borderColor: c.navy, borderWidth: 1.8, pointRadius: 0, tension: 0, order: 1}];
    if (r) {
      [['p10', 'p90', 'P10–P90']].forEach(([lo, hi, t]) => { if (pick(lo) && pick(hi)) { ds.push({label: '_lo', data: r[lo], borderWidth: 0, pointRadius: 0, order: 5}, {label: t, data: r[hi], borderWidth: 0, pointRadius: 0, fill: '-1', backgroundColor: alpha(c.blue, .1), order: 5}); } });
      if (pick('med')) ds.push({label: 'Trung vị', data: r.med, borderColor: c.gray, borderDash: [5, 4], borderWidth: 1.3, pointRadius: 0, order: 2});
    }
    const lastI = lastIdx(ser), mark = ser.map((v, i) => i === lastI ? v : null);
    ds.push({label: 'Hiện tại', data: mark, borderColor: c.gold, backgroundColor: c.gold, pointRadius: mark.map(v => v == null ? 0 : 6), pointHoverRadius: 7, showLine: false, order: 0});
    mk(m, {type: 'line', data: {labels: dates, datasets: ds}, __label: `Đường ${VALN[val]} theo thời gian, nền theo vùng`,
      options: baseOpts({plugins: {legend: {...legendOpts, labels: {...legendOpts.labels, filter: i => !String(i.text).startsWith('_')}}, tooltip: {filter: x => x.datasetIndex === 0,
        callbacks: {title: x => dmy(x[0]?.label), label: x => ` ${VALN[val]}: ${nf(x.parsed.y, d)}x`,
          afterBody: x => { const i = x[0].dataIndex, z = zone[i], zt = (evValidated() ? {fav: 'Vùng rẻ (đã kiểm chứng)', risk: 'Vùng đắt/rủi ro', neutral: 'Trung tính', unval: 'Chưa kiểm chứng'} : {fav: 'Vùng rẻ (vùng mô tả)', risk: 'Vùng đắt (vùng mô tả)', neutral: 'Trung tính', unval: 'Chưa kiểm chứng'})[z] || 'N/A';
            const out = [`Percentile: ${fin(r?.pct?.[i]) ? 'P' + nf(Q(r.pct[i]), 0) : 'N/A'}`, `Vùng: ${zt}`, `Win rate 6T đã biết: ${fin(kw[i]) ? pf(P(kw[i])) : 'N/A'}`];
            const f = (S.rel ? fx : fw)[i]; out.push(`Lợi suất ${HZ.find(q => q[0] === S.h)[1]} sau đó: ${fin(f) ? pf(R(f), 1) : 'chưa hoàn tất'}`); return out; }}}},
        scales: {x: {...axis(), grid: {display: false}, ticks: {color: c.mut, maxTicksLimit: SM ? 4 : 8, maxRotation: 0, callback(v) { return my(this.getLabelForValue(v)); }}}, y: {...axis({beginAtZero: false}), ticks: {color: c.mut, callback: v => nf(v, val === 'pb' ? 1 : 0) + 'x'}}}}),
      plugins: [zonePlugin(zone)]});
    m.insertAdjacentHTML('beforeend', `<div class="vbt-leg">${evValidated() ? `<span><i style="background:${alpha(c.fav, .4)}"></i>Rẻ (đã kiểm chứng)</span><span><i style="background:${alpha(c.risk, .4)}"></i>Đắt/rủi ro</span>` : `<span><i style="background:${alpha(c.gray, .3)}"></i>Rẻ (vùng mô tả)</span><span><i style="background:${alpha(c.gray, .5)}"></i>Đắt (vùng mô tả)</span>`}<span><i style="background:${alpha(c.gray, .25)}"></i>Trung tính</span></div>`);
  }

  // ---------- Row 3: bucket ----------
  function bucket(parent) {
    const val = V() === 'combo' ? 'pe' : V(), rs = rowsOf(val), cur = curRow(val);
    const m = card(parent, {id: 'bucket', cls: 'vbt-wide', title: `Mua ở vùng ${VALN[val]} nào thì xác suất thắng cao hơn bình thường?`, how: 'Cột là median lợi suất; chấm là win rate (trục phải); vạch đen là CI 95% của median; nét đứt là win rate nền. Cột mờ: ít quan sát, đọc thận trọng.', src: 'WiData/VNDirect; bootstrap giữ chuỗi (5.000 lần); percentile chỉ dùng dữ liệu đến từng thời điểm', rel: cap(relOf(cur))});
    const ok = rs.filter(r => fin(med(r)) || fin(w(r)));
    if (!ok.length) return na(m, naMsg('bucket', 'chưa có bảng bucket cho cấu hình này'));
    const c = C(), labels = rs.map(r => r.b), ciA = rs.map(r => { const x = medci(r); return Array.isArray(x) ? [R(x[0]), R(x[1])] : null; });
    const thin = r => relOf(r) === 'insufficient';
    const bars = rs.map(r => R(med(r)));
    mk(m, {type: 'bar', __label: 'Median lợi suất và win rate theo bucket', data: {labels, datasets: [
      {type: 'bar', label: 'Median lợi suất (%)', data: bars, yAxisID: 'y', backgroundColor: rs.map(r => thin(r) ? alpha(c.gray, .35) : (r === cur ? c.gold : alpha(c.blue, .85))), borderColor: rs.map(r => r === cur ? c.gold : 'transparent'), borderWidth: rs.map(r => r === cur ? 2 : 0), borderRadius: 4, order: 3},
      {type: 'line', label: 'Win rate (%)', data: rs.map(r => P(w(r))), yAxisID: 'y1', borderColor: c.teal, backgroundColor: c.teal, pointRadius: 5, borderWidth: 1.5, tension: 0, order: 1, pointBackgroundColor: rs.map(r => thin(r) ? alpha(c.teal, .25) : c.teal), pointBorderColor: c.teal, segment: {borderDash: ctx => (thin(rs[ctx.p0DataIndex]) || thin(rs[ctx.p1DataIndex])) ? [3, 3] : undefined}, spanGaps: false},
      {type: 'line', label: 'Win rate nền (%)', data: rs.map(r => P(base(r))), yAxisID: 'y1', borderColor: c.gray, borderDash: [6, 4], pointRadius: 0, borderWidth: 1.4, order: 2}]},
      options: baseOpts({plugins: {legend: {...legendOpts, labels: {...legendOpts.labels, generateLabels: ch => Chart.defaults.plugins.legend.labels.generateLabels(ch).map(l => l.datasetIndex === 0 ? {...l, fillStyle: alpha(c.blue, .85), strokeStyle: 'transparent', lineWidth: 0} : l)}}, tooltip: {callbacks: {title: x => rs[x[0].dataIndex] ? rs[x[0].dataIndex].b : '',
        afterBody: x => { const r = rs[x[0].dataIndex]; return [`n = ${nf(r.n, 0)} quan sát, ${r.ep != null ? nf(r.ep, 0) : 'N/A'} đợt trạng thái`, `Lift so nền: ${fin(lift(r)) ? nf(P(lift(r)), 1) + ' đ.p.' : 'N/A'}`, `Giảm > ${S.thr}%: ${pf(P(D.correction?.[val]?.[S.h]?.rows?.find(q => q.b === r.b)?.entry?.[S.thr]))}`, 'Độ tin cậy: ' + REL[cap(relOf(r))]]; }}}},
        scales: {x: {...axis(), grid: {display: false}, ticks: {color: c.mut, maxRotation: SM ? 60 : 0, minRotation: SM ? 45 : 0, autoSkip: false, font: {size: 10.5}}}, y: {...axis({title: 'Median (%)', suggestedMin: Math.min(0, ...ciA.flat().filter(fin)), suggestedMax: Math.max(0, ...ciA.flat().filter(fin))}), ticks: {color: c.mut, callback: v => nf(v, 0)}}, y1: {...axis({position: 'right', title: 'Win rate (%)', min: 0, max: 100}), grid: {display: false}, ticks: {color: c.mut, callback: v => nf(v, 0)}}}}),
      plugins: [errPlugin(ciA, 'y')]}, 'tall');
  }

  // ---------- Row 4: heatmap kỳ hạn × bucket ----------
  function heat(parent) {
    const val = V() === 'combo' ? 'pe' : V(), cur = curRow(val), m = card(parent, {id: 'heat', title: `Vùng ${VALN[val]} nào thắng ở kỳ hạn nào?`, how: 'Màu theo chênh lệch với mức nền: xanh hơn nền, đỏ kém nền, xám ít dữ liệu. Ô viền đậm là vùng hiện tại.', src: 'WiData/VNDirect, tính trên chuỗi tháng', rel: cap(relOf(cur))});
    const colsB = rowsOf(val, S.win, S.h).map(r => r.b);
    if (!colsB.length) return na(m, naMsg('bucket', 'chưa có bảng bucket'));
    const metrics = [['win', 'Win rate'], ['med', 'Median'], ['lift', 'Lift']];
    m.innerHTML = `<div class="vbt-btns"><span class="vbt-seg">${metrics.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${S.heat === k}">${t}</button>`).join('')}</span></div><div class="gh"></div>`;
    const draw = () => {
      const c = C(); const cells = []; HZ.forEach(([h, ht]) => { const rs = D.buckets?.[val]?.[S.win]?.[h]?.[S.basket] || []; cells.push({h: ht, rs}); });
      const val1 = r => S.heat === 'win' ? P(w(r)) : S.heat === 'med' ? R(med(r)) : P(lift(r)), dv = r => S.heat === 'win' ? (fin(w(r)) && fin(base(r)) ? P(w(r) - base(r)) : null) : S.heat === 'med' ? R(med(r)) : P(lift(r));
      const sc = 25; const colr = d => { if (!fin(d)) return null; const t = Math.max(-1, Math.min(1, d / sc)); return t >= 0 ? alpha(dark() ? '#4FD69C' : '#2f9e6b', .12 + .6 * t) : alpha(dark() ? '#FF7A8A' : '#d1495b', .12 + .6 * -t); };
      let html = `<div class="vbt-grid" style="grid-template-columns:48px repeat(${colsB.length},minmax(42px,1fr))"><div class="c h"></div>${colsB.map(b => `<div class="c h">${esc(b)}</div>`).join('')}`;
      cells.forEach(({h, rs}) => { html += `<div class="c h">${h}</div>`; colsB.forEach(b => { const r = rs.find(x => x.b === b), v = r ? val1(r) : null, low = !r || relOf(r) === 'insufficient' || !fin(v), bg = low ? null : colr(dv(r)), isCur = cur && b === cur.b && h === HZ.find(q => q[0] === S.h)[1];
        const tx = fin(v) ? nf(v, S.heat === 'win' ? 0 : 1) + '%' : 'N/A';
        html += `<div class="c${low ? ' low' : ''}${isCur ? ' cur' : ''}" ${bg ? `style="background:${bg}"` : ''} data-t="${r ? esc(`${b} · ${h}|n = ${nf(r.n, 0)}|Win ${pf(P(w(r)))} (nền ${pf(P(base(r)))})|Median ${pf(R(med(r)), 1)}|${REL[cap(relOf(r))]}`) : 'N/A: thiếu bucket'}">${tx}<small>${r ? 'n=' + nf(r.n, 0) : ''}</small></div>`; }); });
      m.querySelector('.gh').innerHTML = html + '</div><svg class="chart" width="0" height="0" aria-hidden="true" style="position:absolute"></svg>';
      m.querySelectorAll('.gh .c[data-t]').forEach(c2 => { c2.onmousemove = e => showTip(e, c2.dataset.t.split('|').map(esc).join('<br>')); c2.onmouseleave = hideTip; });
    };
    m.querySelectorAll('.vbt-btns button').forEach(b => b.onclick = () => { S.heat = b.dataset.k; m.querySelectorAll('.vbt-btns button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); });
    draw();
  }

  // ---------- Row 5: scatter + quantile ----------
  function scatter(parent) {
    const val = V() === 'combo' ? 'pe' : V(), pts = D.scatter?.[val]?.[S.h] || [], q = D.qreg?.[val]?.[S.h];
    const m = card(parent, {id: 'scatter', title: `Percentile ${VALN[val]} cao hơn thì lợi suất ${HZ.find(x => x[0] === S.h)[1]} thấp hơn?`, how: 'Mỗi chấm là một tháng. Đường là hồi quy phân vị (P10, trung vị, P90) chỉ vẽ trong vùng có dữ liệu; các chấm chồng lấn nhau nên không coi là độc lập.', src: 'WiData/VNDirect; hồi quy phân vị Koenker–Bassett', rel: 'indicative'});
    const g = p => S.rel ? p[2] : p[1], P2 = pts.filter(p => fin(p[0]) && fin(g(p)));
    if (!P2.length) return na(m, naMsg('scatter', 'chưa có điểm quan sát'));
    const c = C(), curP = curPct(val), data = P2.map(p => ({x: Q(p[0]), y: R(g(p)), d: p[3]}));
    const ds = [{type: 'scatter', label: 'Tháng quan sát', data, backgroundColor: alpha(c.blue, .35), pointRadius: 3, pointHoverRadius: 5}];
    if (q && Array.isArray(q.support)) { const [lo, hi] = q.support.map(Q); [['q10', c.risk, 'P10'], ['q50', c.navy, 'Trung vị'], ['q90', c.teal, 'P90']].forEach(([k, col, t]) => { const ab = q[k]; if (Array.isArray(ab) && fin(ab[0]) && fin(ab[1]) && fin(lo) && fin(hi)) { const f = x => ab[0] + ab[1] * (U.pct ? x : x / 100); ds.push({type: 'line', label: t, data: [{x: lo, y: R(f(lo))}, {x: hi, y: R(f(hi))}], borderColor: col, borderWidth: 2, pointRadius: 0}); } }); }
    if (fin(curP)) ds.push({type: 'line', label: 'Hiện tại', data: [{x: curP, y: Math.min(...data.map(d => d.y))}, {x: curP, y: Math.max(...data.map(d => d.y))}], borderColor: c.gold, borderDash: [4, 3], borderWidth: 2, pointRadius: 0});
    mk(m, {type: 'scatter', data: {datasets: ds}, __label: 'Phân tán percentile và lợi suất', options: baseOpts({interaction: {mode: 'nearest', intersect: true}, plugins: {legend: legendOpts, tooltip: {callbacks: {label: x => x.raw?.d ? ` ${dmy(x.raw.d)}: P${nf(x.raw.x, 0)}, lợi suất ${nf(x.raw.y, 1)}%` : ` ${x.dataset.label}: ${nf(x.raw.y, 1)}% tại P${nf(x.raw.x, 0)}`}}},
      scales: {x: {...axis({title: 'Percentile định giá', min: 0, max: 100}), ticks: {color: c.mut}}, y: {...axis({title: `Lợi suất ${HZ.find(x => x[0] === S.h)[1]} (%)`}), ticks: {color: c.mut, callback: v => nf(v, 0)}}}})});
  }

  // ---------- Row 6: correction ----------
  function correction(parent) {
    const val = V() === 'combo' ? 'pe' : V(), cr = D.correction?.[val]?.[S.h], rows = cr?.rows || [], th = S.thr, cur = curRow(val);
    const m1 = card(parent, {id: 'corr', title: `Vào ở vùng nào thì dễ tụt hơn ${th}%?`, how: `Cột là xác suất giá tụt quá ${th}% so với giá vào trong ${HZ.find(x => x[0] === S.h)[1]}; nét đứt là xác suất nền.`, src: 'WiData/VNDirect, đường giá ngành vốn hóa', rel: cap(relOf(cur))});
    if (!rows.length || !rows.some(r => fin(r.entry?.[th]))) na(m1, naMsg('correction', 'chưa có bảng điều chỉnh'));
    else { const c = C(); mk(m1, {type: 'bar', __label: 'Xác suất giảm theo bucket', data: {labels: rows.map(r => r.b), datasets: [
      {label: `Xác suất giảm > ${th}%`, data: rows.map(r => P(r.entry?.[th])), backgroundColor: rows.map(r => cur && r.b === cur.b ? c.gold : alpha(c.risk, .75)), borderRadius: 4},
      {type: 'line', label: 'Nền', data: rows.map(r => P(r.base?.[th])), borderColor: c.gray, borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5}]},
      options: baseOpts({plugins: {legend: legendOpts, tooltip: {callbacks: {afterBody: x => { const r = rows[x[0].dataIndex]; return [`n = ${nf(r.n, 0)}`, `Tụt từ đỉnh tới đáy > ${th}%: ${pf(P(r.ptt?.[th]))}`, `Mức giảm sâu nhất (median): ${fin(r.mdd_med) ? pf(R(r.mdd_med), 1) : 'N/A'}`, `Thời gian tới ${th}% (median): ${fin(r.t_hit_med?.[th]) ? nf(r.t_hit_med[th], 1) + ' tháng' : 'N/A'}`]; }}}},
        scales: {x: {...axis(), grid: {display: false}, ticks: {color: c.mut, maxRotation: 0, autoSkip: false, font: {size: 10.5}}}, y: {...axis({min: 0}), ticks: {color: c.mut, callback: v => nf(v, 0) + '%'}}}})}); }
    const m2 = card(parent, {id: 'dist', title: 'Giá thường tụt bao nhiêu so với giá vào và so với đỉnh?', how: 'Hai phân phối mức giảm: từ giá vào (đã vào lệnh) và từ đỉnh tới đáy trong kỳ. Cột cao ở mức giảm lớn là rủi ro đuôi.', src: 'WiData/VNDirect, đường giá ngành vốn hóa', rel: 'indicative'});
    const de = cr?.dist?.entry || D.correction?.[val]?.dist?.entry, dp = cr?.dist?.ptt || D.correction?.[val]?.dist?.ptt;
    if (!(de || []).some(fin) && !(dp || []).some(fin)) return na(m2, naMsg('correction', 'chưa có phân phối mức giảm'));
    const c = C(), edges = Array.from({length: 11}, (_, i) => i * 5), hist = a => { const out = edges.slice(0, -1).map(() => 0); let n = 0; (a || []).filter(fin).forEach(v => { const x = Math.abs(R(v)); const k = Math.min(out.length - 1, Math.floor(x / 5)); out[k]++; n++; }); return out.map(v => n ? v / n * 100 : null); };
    mk(m2, {type: 'bar', __label: 'Phân phối mức giảm', data: {labels: edges.slice(0, -1).map((e, i) => `${e}–${edges[i + 1]}%`), datasets: [{label: 'Từ giá vào', data: hist(de), backgroundColor: alpha(c.blue, .8), borderRadius: 3}, {label: 'Từ đỉnh tới đáy', data: hist(dp), backgroundColor: alpha(c.risk, .7), borderRadius: 3}]},
      options: baseOpts({plugins: {legend: legendOpts, tooltip: {callbacks: {label: x => ` ${x.dataset.label}: ${nf(x.parsed.y, 1)}% số lần`}}}, scales: {x: {...axis(), grid: {display: false}, ticks: {color: c.mut, font: {size: 10}, maxRotation: 0}}, y: {...axis({title: '% số lần'}), ticks: {color: c.mut, callback: v => nf(v, 0)}}}})});
  }

  // ---------- Row 7: ma trận 5x5 ----------
  function joint(parent) {
    const J = D.joint?.[S.h], cells = J?.cells, minN = CFG.min_obs || 30;
    const m = card(parent, {id: 'joint', cls: S.combo ? '' : '', title: 'Khi P/E và P/B cùng ở một vùng, xác suất thắng là bao nhiêu?', how: `Hàng là nhóm P/E (rẻ tới đắt), cột là nhóm P/B. Màu theo win rate (${S.rel ? 'so VN-Index' : 'tuyệt đối'}); xám: dưới ${minN} quan sát; viền đậm: vị trí hiện tại.`, src: 'WiData/VNDirect, chia ngũ phân vị bằng dữ liệu đến từng thời điểm', rel: 'indicative'});
    if (!cells || !cells.length) return na(m, naMsg('joint', 'chưa có ma trận P/E × P/B'));
    const cur = J.cur || [], c = C();
    const colr = v => { if (!fin(v)) return null; const t = Math.max(-1, Math.min(1, (P(v) - 50) / 30)); return t >= 0 ? alpha(dark() ? '#4FD69C' : '#2f9e6b', .12 + .6 * t) : alpha(dark() ? '#FF7A8A' : '#d1495b', .12 + .6 * -t); };
    let html = `<div class="vbt-grid" style="grid-template-columns:44px repeat(${cells[0].length},minmax(44px,1fr))"><div class="c h">P/E ↓ P/B →</div>${cells[0].map((_, j) => `<div class="c h">${j + 1}${j === 0 ? ' (rẻ)' : j === cells[0].length - 1 ? ' (đắt)' : ''}</div>`).join('')}`;
    cells.forEach((row, i) => { html += `<div class="c h">${i + 1}${i === 0 ? ' rẻ' : i === cells.length - 1 ? ' đắt' : ''}</div>`; row.forEach((x, j) => { const wv = x ? (S.rel ? x.win_rel : x.win) : null, low = !x || !fin(x.n) || x.n < minN || !fin(wv);
      const ci = x?.ci_win; html += `<div class="c${low ? ' low' : ''}${cur[0] === i && cur[1] === j ? ' cur' : ''}" ${low ? '' : `style="background:${colr(wv)}"`} data-t="${esc(x ? `P/E nhóm ${i + 1} · P/B nhóm ${j + 1}|n = ${nf(x.n, 0)}|Win ${pf(P(wv))}${Array.isArray(ci) && fin(ci[0]) ? ` (CI ${nf(P(ci[0]), 0)}–${nf(P(ci[1]), 0)}%)` : ''}|Median ${pf(R(S.rel ? x.med_ex : x.med), 1)}|Giảm > 15%: ${pf(P(x.corr15))}${low ? '|Ít dữ liệu, không kết luận' : ''}` : 'N/A: thiếu ô')}">${fin(wv) ? nf(P(wv), 0) + '%' : 'N/A'}<small>${x ? 'n=' + nf(x.n, 0) : ''}</small></div>`; }); });
    gridCard(m, html + '</div>'); m.querySelectorAll('.c[data-t]').forEach(c2 => { c2.onmousemove = e => showTip(e, c2.dataset.t.split('|').map(esc).join('<br>')); c2.onmouseleave = hideTip; });
  }

  // ---------- Row 8: event study ----------
  function eventStudy(parent) {
    const val = V() === 'combo' ? 'pe' : V(), E = D.event_study?.[val] || {}, names = Object.keys(E);
    const m = card(parent, {id: 'event', title: 'Sau khi định giá vào vùng này, 12 tháng sau diễn ra thế nào?', how: 'Đường là trung vị lợi suất tích lũy kể từ tháng vào vùng; dải đậm P25–75, dải nhạt P10–90; so với VN-Index cùng kỳ.', src: 'WiData/VNDirect, mỗi đợt vào vùng tính một lần', rel: 'indicative'});
    if (!names.length) return na(m, naMsg('event', 'chưa có nghiên cứu sự kiện'));
    const NM0 = {fav: 'Vùng rẻ', risk: 'Vùng đắt', cheap: 'Vùng rẻ', rich: 'Vùng đắt', neutral: 'Trung tính'};
    const NM = new Proxy(NM0, {get: (o, k) => o[k] || (/^low(\d+)$/.test(k) ? 'Rẻ ≤ P' + k.slice(3) : /^high(\d+)$/.test(k) ? 'Đắt ≥ P' + k.slice(4) : undefined)});
    const hasD = n => (E[n]?.med || []).some(fin);
    if (!names.some(hasD)) return na(m, naMsg('event', 'chưa đủ đợt vào vùng để vẽ'));
    if (!S.ev || !E[S.ev]) S.ev = names.find(hasD) || names[0];
    m.innerHTML = `<div class="vbt-btns"><span class="vbt-seg">${names.map(n => `<button type="button" data-n="${esc(n)}" aria-pressed="${n === S.ev}">${esc(NM[n] || n)}</button>`).join('')}</span></div><div class="ec"></div>`;
    const draw = () => { const e = E[S.ev], ec = m.querySelector('.ec'); if (!e || !(e.t || []).length || !(e.med || []).some(fin)) return na(ec, naMsg('event', 'chưa đủ đợt để vẽ' + (fin(e?.n_ep) ? ` (${nf(e.n_ep, 0)} đợt)` : '')), true); const c = C();
      const ds = []; const add = (lo, hi, a) => { if (e[lo] && e[hi]) ds.push({label: '_' + lo, data: e[lo].map(R), borderWidth: 0, pointRadius: 0}, {label: a[0], data: e[hi].map(R), borderWidth: 0, pointRadius: 0, fill: '-1', backgroundColor: a[1]}); };
      add('p10', 'p90', ['P10–P90', alpha(c.blue, .1)]); add('p25', 'p75', ['P25–P75', alpha(c.blue, .22)]);
      ds.push({label: 'Trung vị ngành', data: e.med.map(R), borderColor: c.navy, borderWidth: 2.2, pointRadius: 2}); if (e.vni_med) ds.push({label: 'VN-Index (trung vị)', data: e.vni_med.map(R), borderColor: c.gold, borderDash: [5, 4], borderWidth: 1.6, pointRadius: 0});
      ec.innerHTML = '<div class="vbt-cv"><canvas role="img" aria-label="Lợi suất tích lũy sau khi vào vùng"></canvas></div>'; const ch = new Chart(ec.querySelector('canvas'), {type: 'line', data: {labels: e.t, datasets: ds}, options: baseOpts({plugins: {legend: {...legendOpts, labels: {...legendOpts.labels, filter: i => !String(i.text).startsWith('_')}}, tooltip: {filter: x => !String(x.dataset.label).startsWith('_'), callbacks: {title: x => `Tháng thứ ${x[0].label}`, label: x => ` ${x.dataset.label}: ${nf(x.parsed.y, 1)}%`, afterBody: () => [`Số đợt trạng thái: ${nf(e.n_ep, 0)}`]}}}, scales: {x: {...axis({title: 'Tháng sau khi vào vùng'}), grid: {display: false}}, y: {...axis({title: 'Lợi suất tích lũy (%)'}), ticks: {color: c.mut, callback: v => nf(v, 0)}}}})}); charts.push(ch); };
    m.querySelectorAll('.vbt-btns button').forEach(b => b.onclick = () => { S.ev = b.dataset.n; m.querySelectorAll('.vbt-btns button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); });
    draw();
  }

  // ---------- Row 9: OOS ----------
  function oos(parent) {
    const O = D.oos, c = C(), dates = O?.wealth?.dates || [];
    const base = {src: 'WiData/VNDirect; walk-forward mở rộng, phí 0,15% mỗi chiều + thuế bán 0,1%', rel: 'indicative'};
    const m1 = card(parent, {...base, id: 'oos-w', title: 'Giả sử làm theo quy tắc định giá, tài sản sẽ ra sao so với mua và giữ?', how: 'Chiến lược nắm ngành khi percentile P/E thấp (ngưỡng chọn trong tập huấn luyện), ngược lại giữ tiền mặt. Chỉ dùng dữ liệu đã có tại từng thời điểm.'});
    if (!O || !dates.length) { na(m1, naMsg('oos', 'chưa có kiểm định ngoài mẫu')); return; }
    const short = dates.length < 12, SH = `ngoài mẫu mới có ${dates.length} tháng, chưa đủ để vẽ`;
    const line = (label, a, col, dash) => a ? {label, data: a, borderColor: col, borderWidth: 1.8, pointRadius: 0, borderDash: dash || []} : null;
    const lab = {type: 'category', ...{}}; const xs = {x: {...axis(), grid: {display: false}, ticks: {color: c.mut, maxTicksLimit: SM ? 4 : 7, maxRotation: 0, callback(v) { return my(this.getLabelForValue(v)); }}}};
    if (short) na(m1, SH); else mk(m1, {type: 'line', data: {labels: dates, datasets: [line('Chiến lược', O.wealth.strat, c.navy), line('Mua và giữ ngành', O.wealth.bh, c.teal), line('VN-Index', O.wealth.vni, c.gold, [5, 4])].filter(Boolean)}, __label: 'Giá trị tài sản chiến lược, mua giữ, VN-Index',
      options: baseOpts({plugins: {legend: legendOpts, tooltip: {callbacks: {title: x => dmy(x[0].label), label: x => ` ${x.dataset.label}: ${nf(x.parsed.y, 1)}`}}}, scales: {...xs, y: {...axis({title: 'Gốc 100'}), ticks: {color: c.mut, callback: v => nf(v, 0)}}}})});
    const m2 = card(parent, {...base, id: 'oos-dd', title: 'Chiến lược có giảm được mức sụt giảm tối đa không?', how: 'Mức sụt từ đỉnh gần nhất của tài sản; càng gần 0 càng tốt.'});
    if (!short && (O.dd?.strat || O.dd?.bh)) mk(m2, {type: 'line', data: {labels: dates, datasets: [line('Chiến lược', O.dd.strat?.map(R), c.navy), line('Mua và giữ ngành', O.dd.bh?.map(R), c.risk)].filter(Boolean)}, __label: 'Sụt giảm từ đỉnh',
      options: baseOpts({plugins: {legend: legendOpts, tooltip: {callbacks: {title: x => dmy(x[0].label), label: x => ` ${x.dataset.label}: ${nf(x.parsed.y, 1)}%`}}}, scales: {...xs, y: {...axis({title: 'Sụt giảm (%)'}), ticks: {color: c.mut, callback: v => nf(v, 0)}}}})}); else na(m2, short ? SH : naMsg('oos', 'thiếu chuỗi sụt giảm'));
    const m3 = card(parent, {...base, id: 'oos-ex', title: 'Chiến lược hơn VN-Index ổn định hay chỉ ở một vài giai đoạn?', how: 'Lợi suất vượt trội so với VN-Index trượt 12 tháng; trên 0 là hơn.'});
    if (!short && O.rolling_ex && O.rolling_ex.some(fin)) mk(m3, {type: 'line', data: {labels: O.rolling_ex_dates || dates, datasets: [{label: 'Vượt trội 12T (đ.p.)', data: O.rolling_ex.map(R), borderColor: c.navy, borderWidth: 1.8, pointRadius: 0, fill: {target: 'origin', above: alpha(c.fav, .18), below: alpha(c.risk, .18)}}]}, __label: 'Vượt trội VN-Index trượt',
      options: baseOpts({plugins: {legend: {display: false}, tooltip: {callbacks: {title: x => dmy(x[0].label), label: x => ` ${nf(x.parsed.y, 1)} điểm %`}}}, scales: {...xs, y: {...axis({title: 'Điểm %'}), ticks: {color: c.mut, callback: v => nf(v, 0)}}}})}); else na(m3, short ? SH : naMsg('rolling', 'thiếu chuỗi vượt trội'));
    const ms = O.metrics?.strat, yrs = O.metrics?.bh?.years ?? ms?.years;
    if (fin(yrs) && yrs < 3) parent.append(el('div', 'vbt-note warn vbt-wide', `Mới có ${nf(yrs, 1)} năm ngoài mẫu${O.start ? ' (từ ' + esc(dmy(O.start)) + ')' : ''}${ms && ms.invested === 0 ? '; chiến lược chưa vào lệnh nào trong giai đoạn này' : ''}. Chưa đủ để kết luận.`));
    const m4 = card(parent, {...base, id: 'oos-m', title: 'Con số tổng kết ngoài mẫu', how: 'CAGR, độ biến động, Sharpe, mức sụt tối đa. Số vòng quay và phí đã tính trong kết quả chiến lược.'});
    const M = O.metrics || {}, f = (k, v) => !fin(v) ? 'N/A' : ['cagr', 'vol', 'mdd'].includes(k) ? pf(R(v), 1) : k === 'cost_bps' ? nf(v, 0) + ' bp' : nf(v, 2);
    const KS = [['cagr', 'CAGR'], ['vol', 'Biến động'], ['sharpe', 'Sharpe (Rf=0)'], ['sortino', 'Sortino (Rf=0)'], ['mdd', 'Sụt tối đa'], ['turnover', 'Vòng quay'], ['cost_bps', 'Phí']];
    if (!(ms && (ms.invested > 0 || ms.turnover > 0))) na(m4, 'chiến lược chưa có giao dịch ngoài mẫu'); else gridCard(m4, `<table class="vbt-tbl"><thead><tr><th></th><th>Chiến lược</th><th>Mua giữ</th><th>VN-Index</th></tr></thead><tbody>${KS.map(([k, t]) => `<tr><td>${t}</td>${['strat', 'bh', 'vni'].map(g => `<td>${f(k, M[g]?.[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
    const mo = D.models2 ? null : O.model;
    if (mo && mo.show !== false && Array.isArray(mo.calib) && mo.calib.length) {
      const m5 = card(parent, {...base, id: 'oos-cal', title: 'Xác suất mô hình dự báo có khớp tần suất thực tế không?', how: 'Chấm gần đường chéo là mô hình hiệu chỉnh tốt. Hiện cả khi mô hình không hơn mức nền ngoài mẫu.' + (mo.beats_baseline === false ? ' <b>Mô hình này kém hơn mức nền (Brier hoặc log loss).</b>' : '')});
      const pts = mo.calib.filter(r => fin(r[0]) && fin(r[1])).map(r => ({x: P(r[0]), y: P(r[1]), n: r[2]}));
      mk(m5, {type: 'scatter', __label: 'Hiệu chỉnh xác suất', data: {datasets: [{label: 'Mô hình', data: pts, backgroundColor: c.navy, pointRadius: pts.map(p => 4 + Math.min(8, Math.sqrt(p.n || 1) / 2))}, {type: 'line', label: 'Lý tưởng', data: [{x: 0, y: 0}, {x: 100, y: 100}], borderColor: c.gray, borderDash: [5, 4], pointRadius: 0}]},
        options: baseOpts({interaction: {mode: 'nearest', intersect: true}, plugins: {legend: legendOpts, tooltip: {callbacks: {label: x => ` dự báo ${nf(x.raw.x, 0)}% → thực tế ${nf(x.raw.y, 0)}%${x.raw.n ? ` (n=${nf(x.raw.n, 0)})` : ''}`}}}, scales: {x: {...axis({title: 'Xác suất dự báo (%)', min: 0, max: 100}), ticks: {color: c.mut}}, y: {...axis({title: 'Tần suất thực tế (%)', min: 0, max: 100}), ticks: {color: c.mut}}}})});
    } else if (mo && mo.show === false) parent.append(el('div', 'vbt-note vbt-wide', 'Mô hình xác suất (logistic) chưa đủ dữ liệu ngoài mẫu để vẽ đường hiệu chỉnh' + (mo.reason ? ' (' + esc(String(mo.reason)) + ')' : '') + '.'));
  }

  // ---------- Row 10: fundamental ----------
  function fundamental(parent) {
    const F = D.fundamental, c = C(); if (!F) return false;
    const sc = (id, title, how, pts, xt, yt, xf, yf) => { const m = card(parent, {id, title, how, src: 'WiData/VNDirect (BCTC theo ngày công bố)', rel: 'indicative'}); const P2 = (pts || []).filter(p => fin(p[0]) && fin(p[1]));
      if (!P2.length) return na(m, naMsg(id, 'chưa có dữ liệu')); const last = P2[P2.length - 1];
      mk(m, {type: 'scatter', __label: title, data: {datasets: [{label: 'Tháng', data: P2.map(p => ({x: p[0], y: p[1], d: p[2]})), backgroundColor: alpha(c.blue, .4), pointRadius: 3}, {label: 'Hiện tại', data: [{x: last[0], y: last[1], d: last[2]}], backgroundColor: c.gold, pointRadius: 7}]},
        options: baseOpts({interaction: {mode: 'nearest', intersect: true}, plugins: {legend: legendOpts, tooltip: {callbacks: {label: x => ` ${x.raw.d ? dmy(x.raw.d) + ': ' : ''}${xt} ${xf(x.raw.x)}, ${yt} ${yf(x.raw.y)}`}}}, scales: {x: {...axis({title: xt}), ticks: {color: c.mut, callback: v => xf(v)}}, y: {...axis({title: yt}), ticks: {color: c.mut, callback: v => yf(v)}}}})}); };
    sc('pb_roe', 'P/B cao có đi cùng ROE cao không?', 'Mỗi chấm là một tháng; chấm vàng là hiện tại. Cao hơn mặt bằng ROE mà P/B không cao: có thể rẻ, nhưng cần kiểm tra ROE có bền.', F.pb_roe?.map(p => [R(p[0]), p[1], p[2]]), 'ROE (%)', 'P/B', v => nf(v, 0) + '%', v => nf(v, 1) + 'x');
    sc('pe_growth', 'P/E có hợp lý so với tăng trưởng lợi nhuận?', 'Mỗi chấm là một tháng. P/E cao khi tăng trưởng thấp là rủi ro điều chỉnh định giá.', F.pe_growth?.map(p => [R(p[0]), p[1], p[2]]), 'Tăng trưởng EPS (%)', 'P/E', v => nf(v, 0) + '%', v => nf(v, 1) + 'x');
    const A = F.attribution, m = card(parent, {id: 'attr', cls: 'vbt-wide', title: 'Vốn hóa ngành tăng nhờ lợi nhuận hay nhờ thị trường trả giá cao hơn?', how: 'Đóng góp lũy kế (theo log) kể từ tháng đầu chuỗi: lợi nhuận (EPS, gồm cả thay đổi số cổ phiếu), thay đổi định giá (re-rating) và cổ tức; cột âm là đóng góp âm. ' + esc(A?.basis || ''), src: 'WiData/VNDirect, phân rã lũy kế theo tháng', rel: 'indicative'});
    if (!A || !(A.dates || []).length) return na(m, naMsg('attribution', 'chưa có phân rã lợi suất'));
    mk(m, {type: 'bar', __label: 'Phân rã lợi suất', data: {labels: A.dates, datasets: [['eps', 'Tăng trưởng EPS', c.navy], ['rerating', 'Đổi định giá', c.teal], ['div', 'Cổ tức', c.gold]].filter(x => A[x[0]]).map(([k, t, col]) => ({label: t, data: A[k].map(R), backgroundColor: col, stack: 's'}))},
      options: baseOpts({plugins: {legend: legendOpts, tooltip: {callbacks: {title: x => dmy(x[0].label), label: x => ` ${x.dataset.label}: ${nf(x.parsed.y, 1)}%`}}}, scales: {x: {...axis(), stacked: true, grid: {display: false}, ticks: {color: c.mut, maxTicksLimit: SM ? 4 : 8, maxRotation: 0, callback(v) { return my(this.getLabelForValue(v)); }}}, y: {...axis({title: 'Đóng góp lũy kế (%)'}), stacked: true, ticks: {color: c.mut, callback: v => nf(v, 0)}}}})});
  }

  // ======================= v2: 6 mục chart-first (khóa mới đều tùy chọn) =======================
  const S2 = {mt: 'rel', md: '15', mh: null, metric: null, range: '5', win: '60', h: '6', mode: 'ex', cyc: false, trig: true, heat: 'ex', ddth: '15', ev: null};
  const charts2 = [], hidden2 = [];
  const MET = {pe: ['P/E', 1, 'x'], pb: ['P/B', 2, 'x'], pe_norm: ['P/E chuẩn hóa', 1, 'x'], pb_resid: ['P/B residual theo ROE', 2, ''], pe_rel: ['P/E so thị trường', 2, 'x'], pb_rel: ['P/B so thị trường', 2, 'x'], pe_ex_top1: ['P/E bỏ mã lớn nhất', 1, 'x'], pb_ex_top1: ['P/B bỏ mã lớn nhất', 2, 'x']};
  const VSN = {very_cheap: 'Rất rẻ', cheap: 'Rẻ', neutral: 'Trung tính', expensive: 'Đắt', very_expensive: 'Rất đắt'};
  const CSN = {recovery: 'Phục hồi', expansion: 'Mở rộng', slowdown: 'Chậm lại', contraction: 'Co hẹp', accel: 'Tăng tốc', accelerating: 'Tăng tốc', stable: 'Ổn định', decel: 'Giảm tốc', decelerating: 'Giảm tốc'};
  const EVL = {'descriptive only': ['Chỉ mô tả', 'insufficient'], 'exploratory': ['Thăm dò', 'indicative'], 'out-of-sample tested': ['Đã thử ngoài mẫu', 'validated'], 'validated': ['Đã kiểm chứng', 'validated'], 'insufficient evidence': ['Chưa đủ bằng chứng', 'not_supported']};
  const MINW = 24, RANGES = [['1', '1N'], ['3', '3N'], ['5', '5N'], ['10', '10N'], ['max', 'Tối đa']];
  const hasV2 = () => !!(D.metric_catalog || D.triggers || D.joint5x4 || D.strategy || D.evidence || D.models2 || D.policy || D.sample_attrition);
  const evNorm = () => String(D.evidence?.class || '').trim().toLowerCase();
  const LAD = {descriptive: ['Mô tả', 'insufficient'], exploratory_retro: ['Thăm dò hồi cứu', 'indicative'], oos_retro: ['Đã đánh giá ngoài mẫu hồi cứu', 'indicative'], oos_criteria: ['Có bằng chứng OOS đáp ứng tiêu chí đã khóa', 'validated'], monitoring: ['Đang theo dõi', 'validated'], insufficient: ['Chưa đủ bằng chứng', 'insufficient']};
  const ladder = () => LAD[D.evidence?.ladder] ? D.evidence.ladder : null;
  const evInfo = () => { const l = ladder(); if (l) return [String(D.evidence.ladder_label_vi || LAD[l][0]), LAD[l][1]]; return EVL[evNorm()] || (D.evidence?.class ? [String(D.evidence.class), 'insufficient'] : ['Chưa có phân loại', 'insufficient']); };
  const evValidated = () => ladder() === 'oos_criteria'; // màu xanh/đỏ đậm CHỈ khi đạt tiêu chí đã khóa
  const evBadge = () => { const [t, c] = evInfo(); return `<span class="vbt-badge ${c}" title="Thang bằng chứng của engine">Bằng chứng: ${esc(t)}</span>`; };
  const pitChip = () => { const p = DQ.pit, g = +p?.grade; if (![1, 2, 3].includes(g)) return '';
    const T = {1: ['xác minh', 'đúng giá trị, vintage và ngày công bố'], 2: ['giả lập', 'độ trễ bảo thủ, ngày công bố ước lượng'], 3: ['chiếu về quá khứ', 'dữ liệu mới nhất chiếu về quá khứ: chỉ để mô tả và độ nhạy']}[g];
    const tt = [`PIT cấp ${g}: ${T[1]}`, p.reason, p.announce_date_quality && 'Ngày công bố: ' + p.announce_date_quality].filter(Boolean).join(' · ');
    return `<span class="vbt-chip ${g === 1 ? '' : g === 2 ? 'gray' : 'warn'}" title="${esc(tt)}">PIT cấp ${g} · ${T[0]}</span>`; };
  const mname = m => (D.metric_catalog || []).find(x => x.id === m)?.label || MET[m]?.[0] || m;
  const mfmt = (m, v) => fin(v) ? nf(v, MET[m]?.[1] ?? 2) + (MET[m]?.[2] ?? '') : 'N/M';
  const hl = h => h + 'T';
  const metricList = () => { const cat = Array.isArray(D.metric_catalog) ? D.metric_catalog : null;
    const ids = cat ? [...new Set(cat.map(c => c.id))] : ['pe', 'pb']; if (cat) ['pe_ex_top1', 'pb_ex_top1'].forEach(x => { if (!ids.includes(x)) ids.push(x); });
    return ids.filter(id => { const c = cat?.find(x => x.id === id); return (!c || c.available !== false) && Array.isArray(SER[id]) && SER[id].some(fin); }); };
  const segH = (role, items, cur) => `<span class="vbt-seg" data-r2="${role}">${items.map(([k, t, x]) => `<button type="button" data-v="${k}" aria-pressed="${String(k) === String(cur)}"${x ? ` title="${esc(x)}"` : ''}>${t}</button>`).join('')}</span>`;
  const toggle = (role, label, on) => `<span class="vbt-seg" data-r2="${role}" data-tg="1"><button type="button" aria-pressed="${!!on}">${label}</button></span>`;
  const wire2 = root => root.querySelectorAll('.vbt-seg[data-r2]').forEach(g => g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const r = g.dataset.r2; if (g.dataset.tg) S2[r] = !S2[r]; else S2[r] = b.dataset.v; renderV2(); }));
  const quant = (s, p) => { const n = s.length; if (!n) return null; const k = (n - 1) * p, f = Math.floor(k), c = Math.ceil(k); return s[f] + (s[c] - s[f]) * (k - f); };
  const winN = (arr, wk) => wk === 'exp' ? arr.length : +wk;
  // percentile cuốn chiếu điểm-thời-gian: tại t chỉ dùng giá trị đến t; N/M (null) không vào mẫu và không nối
  function pitCalc(arr, wk) {
    const n = arr.length, W = winN(arr, wk), o = {pct: Array(n).fill(null), med: Array(n).fill(null), p10: Array(n).fill(null), p90: Array(n).fill(null)};
    for (let i = 0; i < n; i++) { if (!fin(arr[i])) continue; const s = []; for (let j = Math.max(0, i - W + 1); j <= i; j++) if (fin(arr[j])) s.push(arr[j]); if (s.length < Math.min(MINW, W)) continue; s.sort((a, b) => a - b);
      let lt = 0, eq = 0; s.forEach(v => { if (v < arr[i]) lt++; else if (v === arr[i]) eq++; }); o.pct[i] = (lt + eq / 2) / s.length * 100; o.med[i] = quant(s, .5); o.p10[i] = quant(s, .1); o.p90[i] = quant(s, .9); }
    return o; }
  const pitMemo = {};
  function pit(m, wk) { const k = srcSel + m + wk; if (pitMemo[k]) return pitMemo[k]; const r = SER.roll?.[m]?.[wk], own = pitCalc(SER[m], wk);
    return pitMemo[k] = r && Array.isArray(r.pct) && r.pct.some(fin) ? {pct: r.pct.map(Q), med: r.med || own.med, p10: r.p10 || own.p10, p90: r.p90 || own.p90} : own; }
  function thrLine(arr, wk, p) { const W = winN(arr, wk); return arr.map((v, i) => { if (!fin(v)) return null; const s = []; for (let j = Math.max(0, i - W + 1); j <= i; j++) if (fin(arr[j])) s.push(arr[j]); return s.length < Math.min(MINW, W) ? null : quant(s.sort((a, b) => a - b), p / 100); }); }
  const evIndex = (dates, d) => { if (!d) return -1; let i = dates.indexOf(d); if (i >= 0) return i; const ym = String(d).slice(0, 7); return dates.findIndex(x => String(x).slice(0, 7) === ym); };
  const evMetric = () => D.evidence?.metric || CFG.primary_metric || 'pe';
  const lastCycle = () => { const a = SER.cycle || []; for (let i = a.length - 1; i >= 0; i--) if (a[i]) return a[i]; return null; };
  const phaseCols = c => ({recovery: c.teal, expansion: c.blue, slowdown: c.gold, contraction: c.purple, accel: c.teal, accelerating: c.teal, stable: c.blue, decel: c.purple, decelerating: c.purple});
  const hzList = () => ['1', '3', '6', '12', '24'].filter(h => (SER.fwd?.[h] || []).some(fin));
  const J5 = () => D.joint5x4 && D.joint5x4.cells && Array.isArray(D.joint5x4.val_states) && Array.isArray(D.joint5x4.cycle_states) ? D.joint5x4 : null;
  const cellOf = (vs, cs, h) => J5()?.cells?.[vs]?.[cs]?.[h] || null;
  const cellLow = x => !x || x.rel === 'insufficient' || !fin(x.n);
  const relKey = x => ['validated', 'indicative', 'insufficient', 'not_supported'].includes(x?.rel) ? x.rel : null;
  const curVS = pct => { const v = J5()?.val_states; if (!v || !fin(pct)) return null; return v[Math.min(v.length - 1, Math.floor(pct / (100 / v.length)))]; };
  const sec2 = (parent, t) => parent.append(el('div', 'vbt-sec', t));
  const row2 = parent => { const r = el('div', 'vbt-row'); parent.append(r); return r; };
  const na2 = (main, title, msg) => { main.closest('.vbt-card')?.remove(); hidden2.push({t: title, m: msg}); };
  const mk2 = (main, cfg, cls) => mk(main, cfg, cls, charts2);
  const ctl2 = (cardMain, html) => { const b = el('div', 'vbt-btns vbt-bar2', html), c = el('div', 'vbt-c'); cardMain.append(b, c); return [b, c]; };
  const badge2 = main => main.closest('.vbt-card').querySelector('.vbt-src').insertAdjacentHTML('afterbegin', evBadge());
  const dateAxis = c => ({...axis(), grid: {display: false}, ticks: {color: c.mut, maxTicksLimit: SM ? 4 : 9, maxRotation: 0, callback(v) { return my(this.getLabelForValue(v)); }}});

  const MTN = {holm: 'Holm', bh: 'BH', by: 'BY', reality_check: 'Reality Check', rc: 'Reality Check', stambaugh: 'Stambaugh', adf: 'ADF', kpss: 'KPSS'};
  const MTR = {holm: 'xác nhận', bh: 'thăm dò', by: 'thăm dò, bảo thủ', reality_check: 'tìm winner', rc: 'tìm winner', stambaugh: 'chẩn đoán', adf: 'chẩn đoán', kpss: 'chẩn đoán'};
  const ROLEK = {confirmatory: 'holm', confirm: 'holm', exploratory: 'bh', winner_search: 'reality_check', winner: 'reality_check', diagnostic: null, diagnostics: null};
  function mtBlock(parent) {
    const R0 = D.multiple_testing?.roles; if (!R0 || typeof R0 !== 'object') return;
    const items = []; const add = (m, role) => { if (!MTN[m] || items.some(x => x[0] === m)) return; items.push([m, role]); };
    const walk = (k, v) => { const kk = String(k).toLowerCase(); if (MTN[kk]) add(kk, typeof v === 'string' ? v : null); else if (typeof v === 'string' && MTN[v.toLowerCase()]) add(v.toLowerCase(), kk); else if (Array.isArray(v) && (kk in ROLEK || /diag/.test(kk))) v.forEach(x => MTN[String(x).toLowerCase()] && add(String(x).toLowerCase(), kk)); };
    Object.entries(Array.isArray(R0) ? R0.map((v, i) => [i, v]) : R0).forEach(([k, v]) => walk(k, v));
    if (!items.length) return;
    const lbl = ([m, role]) => { const diag = /^(stambaugh|adf|kpss)$/.test(m) || /diag/i.test(role || ''), nr = D.multiple_testing?.[m]?.n_reject;
      return `<span class="vbt-chip gray">${MTN[m]} (${diag ? 'chẩn đoán' : MTR[m]})${fin(nr) ? ' · ' + nf(nr, 0) + ' bác bỏ' : ''}</span>`; };
    parent.append(el('details', 'vbt-dq vbt-mt', `<summary>Đa kiểm định</summary><div class="vbt-chips2">${items.map(lbl).join('')}</div><p class="vbt-chipx">Mỗi kết quả chỉ báo một phương pháp chính; Stambaugh, ADF, KPSS là chẩn đoán, không phải bộ sửa lỗi chung.</p>`));
  }
  function attrition(parent) {
    const A = D.sample_attrition; if (!A || typeof A !== 'object') return;
    const steps = [['Dữ liệu thô', A.raw_months], ['Đạt PIT', A.pit_ok_months], ['Sau warm-up', A.warmup_ok_months], ['Nhãn 6T xong', A.labels_done?.['6']], ['Test OOS', fin(A.oos_points_unique) ? A.oos_points_unique : A.split?.test]].filter(x => fin(x[1]) && x[1] >= 0);
    const mx = Math.max(1, ...steps.map(x => x[1])), ch = [], trio = (o, u) => o && typeof o === 'object' ? Object.keys(o).sort((x, y) => x - y).filter(k => fin(o[k])).map(k => `${k}${u}: ${nf(o[k], 0)}`).join(' · ') : '';
    if (A.split && typeof A.split === 'object') { const t = ['train', 'validation', 'test'].filter(k => fin(A.split[k])).map(k => `${{train: 'Train', validation: 'Validation', test: 'Test'}[k]} ${nf(A.split[k], 0)}`).join(' · '); if (t) ch.push(t); }
    if (fin(A.episodes_state)) ch.push(`${nf(A.episodes_state, 0)} đợt trạng thái`);
    if (fin(A.episodes_signal)) ch.push(`${nf(A.episodes_signal, 0)} đợt tín hiệu (sau loại trùng)`);
    const nw = trio(A.nonoverlap_windows, 'T'); if (nw) ch.push('Cửa sổ không chồng lấn: ' + nw);
    const de = A.down_events && typeof A.down_events === 'object' ? Object.keys(A.down_events).sort((x, y) => x - y).filter(k => fin(A.down_events[k])).map(k => `${k}%: ${nf(A.down_events[k], 0)}${fin(A.down_blocks?.[k]) ? ' (' + nf(A.down_blocks[k], 0) + ' khối lịch)' : ''}`).join(' · ') : ''; if (de) ch.push('Biến cố giảm sâu ' + de);
    const lb = trio(A.labels_done, 'T'); if (lb) ch.push('Nhãn hoàn tất ' + lb);
    if (!steps.length && !ch.length) return;
    parent.append(el('details', 'vbt-dq vbt-attr', `<summary>Hao hụt mẫu${steps.length > 1 ? ` · ${nf(steps[0][1], 0)} → ${nf(steps[steps.length - 1][1], 0)} tháng` : ''}</summary>${steps.length ? `<div class="vbt-fun">${steps.map(([t, v]) => `<div class="vbt-fr"><span class="t">${t}</span><span class="b"><i style="width:${Math.max(1.5, v / mx * 100).toFixed(1)}%"></i></span><span class="n">${nf(v, 0)}</span></div>`).join('')}</div>` : ''}${ch.length ? `<div class="vbt-chips2">${ch.map(t => `<span class="vbt-chip gray">${esc(t)}</span>`).join('')}</div>` : ''}<p class="vbt-chipx">Số điểm dự báo ngoài mẫu tính một lần mỗi thời điểm, không cộng lại qua các lần refit.</p>`));
  }
  function stripV2(parent) {
    const rs = Array.isArray(D.evidence?.reasons) ? D.evidence.reasons : [];
    parent.append(el('div', 'vbt-ev', `${evBadge()}${pitChip()}${evValidated() ? '' : '<span class="vbt-evn">Vùng tô xám là mô tả lịch sử. Màu xanh/đỏ đậm chỉ dùng khi đạt hạng "Có bằng chứng OOS đáp ứng tiêu chí đã khóa".</span>'}${rs.length ? `<details><summary>Lý do (${rs.length})</summary><ul>${rs.map(t => `<li>${esc(typeof t === 'string' ? t : t.text || t.reason || JSON.stringify(t))}</li>`).join('')}</ul></details>` : ''}`));
    attrition(parent); mtBlock(parent);
  }

  // ---------- 1. Hero ----------
  function eventTip(e) {
    const f = e.fwd || {}, em = e.metric || S2.metric;
    const L = [`${e.type} · ${dmy(e.date)}${e.metric ? ' · ' + mname(e.metric) : ''}`, `Bội số ${mfmt(em, e.value)} · ${fin(e.pct) ? 'P' + nf(Q(e.pct), 0) : 'percentile N/A'} · ngưỡng tại ngày ${fin(e.threshold) ? mfmt(em, e.threshold) : 'N/A'}`,
      `Pha: ${CSN[e.cycle] || e.cycle || 'N/A'} · ROE ${fin(e.roe) ? pf(R(e.roe), 1) : 'N/A'} · EPS mom ${fin(e.eps_mom) ? pf(R(e.eps_mom), 1) : 'N/A'} · giá mom ${fin(e.px_mom) ? pf(R(e.px_mom), 1) : 'N/A'}`];
    Object.keys(f).sort((a, b) => a - b).forEach(h => { const x = f[h]; L.push(!x || x.status === 'pending' ? `${hl(h)}: Chờ` : `${hl(h)}: ${fin(x.ret) ? pf(R(x.ret), 1) : 'N/A'} · excess ${fin(x.ex) ? pf(R(x.ex), 1) : 'N/A'} · MDD ${fin(x.mdd) ? pf(R(x.mdd), 1) : 'N/A'}`); });
    L.push('Bằng chứng: ' + (typeof e.evidence === 'string' ? e.evidence : e.evidence?.class || D.evidence?.class || 'N/A')); return L; }
  const concNow = () => { const q = DQ.concentration || {}, sh = q.top1_share_now; return fin(sh) && q.top1_ticker_now ? {t: String(q.top1_ticker_now), s: sh > 1 ? sh / 100 : sh} : null; };
  function heroChips(main, ms) {
    const pm = CFG.primary_metric, rs = typeof CFG.primary_reason === 'string' ? CFG.primary_reason.trim() : '', co = concNow(), h = [];
    if (pm && ms.includes(pm)) h.push(`<button type="button" class="vbt-chip" data-chip="why" aria-expanded="false" title="${esc(rs || 'Chỉ số chính của ngành')}">Chỉ số chính: ${esc(mname(pm))}${rs ? ' <i>(i)</i>' : ''}</button>`);
    if (CFG.descriptive_only === true) h.push('<span class="vbt-chip gray" title="Vùng win rate chỉ để mô tả, chưa đủ cơ sở kiểm định">Chỉ mô tả</span>');
    if (co && co.s >= .4) {
      const ex = ['pe_ex_top1', 'pb_ex_top1'].filter(x => ms.includes(x)), alt = ex.find(x => x.slice(0, 2) === String(S2.metric || pm || '').slice(0, 2)) || ex[0];
      h.push(`<span class="vbt-chip ${co.s >= .5 ? 'warn' : 'gray'}" title="Một mã chiếm tỷ trọng lớn trong vốn hóa rổ nên định giá ngành chủ yếu phản ánh mã này">Ngành ≈ ${esc(co.t)} ${nf(co.s * 100, 0)}% vốn hóa</span>`);
      if (alt && S2.metric !== alt) h.push(`<button type="button" class="vbt-chip act" data-chip="alt" data-m="${esc(alt)}">Xem ${esc(mname(alt))}</button>`);
    }
    if (!h.length) return;
    const row = el('div', 'vbt-chips2', h.join('') + (rs ? `<p class="vbt-chipx" hidden>${esc(rs)}</p>` : ''));
    row.addEventListener('click', e => { const b = e.target.closest('[data-chip]'); if (!b) return;
      if (b.dataset.chip === 'alt') { S2.metric = b.dataset.m; renderV2(); } else { const x = row.querySelector('.vbt-chipx'); if (x) { x.hidden = !x.hidden; b.setAttribute('aria-expanded', String(!x.hidden)); } } });
    main.before(row);
  }
  function hero(parent) {
    const ms = metricList(), c = C(), dates = SER.dates || [];
    const m0 = card(parent, {id: 'v2-hero', cls: 'vbt-wide', title: 'Định giá ngành theo thời gian', how: '', src: 'engine vbt, định giá gộp theo ngày công bố báo cáo; N/M (lợi nhuận ≤ 0) không nối đường', rel: null});
    badge2(m0); heroChips(m0, ms);
    if (!ms.length || !dates.length) return na2(m0, 'Định giá theo thời gian', 'thiếu chuỗi định giá');
    const m = S2.metric, arr = SER[m], n = dates.length, ph = pit(m, S2.win);
    let i0 = 0; if (S2.range !== 'max') { const t = new Date(dates[n - 1]); t.setFullYear(t.getFullYear() - (+S2.range)); const ts = t.toISOString().slice(0, 10); i0 = Math.max(0, dates.findIndex(d => d >= ts)); }
    const sl = a => (a || []).slice(i0), D0 = sl(dates);
    const [bar, cvh] = ctl2(m0, `<label>Chỉ số ${segH('metric', ms.map(id => [id, esc(mname(id))]), m)}</label><label>Khoảng ${segH('range', RANGES, S2.range)}</label><label>Cửa sổ ${segH('win', WIN.map(([k, t]) => [k, t]), S2.win)}</label><label>Lớp phủ ${toggle('cyc', 'Pha chu kỳ', S2.cyc)}${toggle('trig', 'Trigger', S2.trig)}</label>`); wire2(bar);
    const ev = D.evidence || {}, vc = ev.validated_cheap, vx = ev.validated_expensive, vOn = evValidated() && evMetric() === m;
    const q = J5() ? 100 / J5().val_states.length : 20, pct = sl(ph.pct), cyc = sl(SER.cycle);
    const MINN = 8, bkW = (D.buckets?.[m]?.[S2.win]?.[S2.h]?.full || []).filter(r => fin(r.win) && fin(r.lo) && fin(r.hi)), zOf = p => bkW.find(r => p >= r.lo && (p < r.hi || r.hi >= 100)), okB = r => !!r && (r.n || 0) >= MINN;
    const zone = pct.map(p => !fin(p) ? null : vOn && vc && fin(vc.pct) && p <= vc.pct ? 'vfav' : vOn && vx && fin(vx.pct) && p >= vx.pct ? 'vrisk' : okB(zOf(p)) ? 'hist' : null);
    const ds = [{label: mname(m), data: sl(arr), borderColor: c.navy, borderWidth: 2, pointRadius: 0, spanGaps: false, tension: 0, order: 2},
      {label: '_lo', data: sl(ph.p10), borderWidth: 0, pointRadius: 0, order: 6}, {label: 'P10–P90 cuốn chiếu (chỉ dữ liệu đến t)', data: sl(ph.p90), borderWidth: 0, pointRadius: 0, fill: '-1', backgroundColor: alpha(c.blue, .1), order: 6},
      {label: 'Trung vị cuốn chiếu', data: sl(ph.med), borderColor: c.gray, borderDash: [5, 4], borderWidth: 1.3, pointRadius: 0, order: 3}];
    if (vOn && vc && fin(vc.pct)) ds.push({label: `Ngưỡng cheap PIT (P${nf(vc.pct, 0)} cuốn chiếu)`, data: sl(thrLine(arr, S2.win, vc.pct)), borderColor: c.fav, borderDash: [2, 3], borderWidth: 1.3, pointRadius: 0, order: 4});
    const TY = {T1: 'circle', T2: 'triangle', T3: 'rect', T4: 'rectRot'}, TC = {T1: c.teal, T2: c.gold, T3: c.purple, T4: c.blue}, byIdx = {};
    const evs = (D.triggers?.events || []).filter(e => !e.metric || e.metric === m);
    if (S2.trig) ['T1', 'T2', 'T3', 'T4'].forEach(T => { const pts = Array(D0.length).fill(null); let any = false;
      evs.filter(e => e.type === T).forEach(e => { const gi = evIndex(dates, e.date), li = gi - i0; if (gi < 0 || li < 0 || li >= D0.length) return; (byIdx[li] ||= []).push(e); const y = fin(arr[gi]) ? arr[gi] : fin(e.value) ? e.value : null; if (fin(y)) { pts[li] = y; any = true; } });
      if (any) ds.push({label: T, data: pts, showLine: false, pointStyle: TY[T], pointRadius: 5, pointHoverRadius: 7, backgroundColor: TC[T], borderColor: c.ink, borderWidth: 1, order: 1}); });
    const zp = {id: 'vbtZ2', beforeDatasetsDraw(ch) { const {ctx, chartArea: a, scales: {x}} = ch; if (!a) return; const col = {vfav: alpha(c.fav, .3), vrisk: alpha(c.risk, .28), hist: alpha(c.gray, dark() ? .16 : .13)}, nn = zone.length; ctx.save();
      const bw = nn > 1 ? (x.getPixelForValue(1) - x.getPixelForValue(0)) : a.width;
      for (let i = 0; i < nn; i++) { if (!zone[i]) continue; ctx.fillStyle = col[zone[i]]; ctx.fillRect(Math.max(a.left, x.getPixelForValue(i) - bw / 2), a.top, bw + .6, a.bottom - a.top); }
      if (S2.cyc && cyc.some(Boolean)) { const pc = phaseCols(c); for (let i = 0; i < nn; i++) { if (!cyc[i]) continue; ctx.fillStyle = alpha(pc[cyc[i]] || c.gray, .75); ctx.fillRect(Math.max(a.left, x.getPixelForValue(i) - bw / 2), a.bottom - 9, bw + .6, 9); } }
      ctx.restore(); }};
    mk2(cvh, {type: 'line', data: {labels: D0, datasets: ds}, __label: `Đường ${mname(m)} theo thời gian với dải percentile cuốn chiếu và trigger`,
      options: baseOpts({plugins: {legend: {...legendOpts, labels: {...legendOpts.labels, filter: i => !String(i.text).startsWith('_')}}, tooltip: {filter: x => x.datasetIndex === 0, callbacks: {title: x => dmy(x[0]?.label), label: x => ` ${mname(m)}: ${mfmt(m, x.parsed.y)}`,
        afterBody: x => { const i = x[0].dataIndex, L = [`Percentile (${WIN.find(w => w[0] === S2.win)[1]}, PIT): ${fin(pct[i]) ? 'P' + nf(pct[i], 0) : 'N/A'}`, `Vùng: ${{vfav: 'Rẻ, đạt tiêu chí đã khóa', vrisk: 'Đắt, đạt tiêu chí đã khóa', hist: 'Vùng đủ mẫu (mô tả lịch sử, không phải tín hiệu)'}[zone[i]] || 'Mẫu mỏng hoặc chưa có thống kê vùng'}`, `Pha chu kỳ: ${CSN[cyc[i]] || cyc[i] || 'N/A'}`];
          (byIdx[i] || []).forEach(e => L.push('', ...eventTip(e))); return L; }}}},
        scales: {x: dateAxis(c), y: {...axis(), ticks: {color: c.mut, callback: v => nf(v, MET[m]?.[1] ?? 2)}}}}), plugins: [zp]}, 'hero');
    { const base = bkW.find(r => fin(r.base))?.base, now = pct.length ? pct[pct.length - 1] : null, rn = fin(now) ? zOf(now) : null;
      cvh.insertAdjacentHTML('beforeend', `<div class="vbt-leg vbt-win"><span class="vbt-chip gray">mô tả lịch sử</span>${rn && fin(rn.win) ? `<span>Hiện P${nf(now, 0)} (${esc(rn.b)}): win ${hl(S2.h)} ${pf(P(rn.win), 0)}, n=${nf(rn.n, 0)}${fin(rn.ep) ? ', ' + nf(rn.ep, 0) + ' đợt trạng thái' : ''}${okB(rn) ? '' : ' · mẫu mỏng'}</span>` : '<span>Chưa có thống kê vùng hiện tại</span>'}${fin(base) ? `<span>nền ${pf(P(base), 0)}</span>` : ''}<span>Tính trong mẫu, quan sát chồng lấn, không phải tín hiệu</span></div>`); }
    const pcol = phaseCols(c);
    cvh.insertAdjacentHTML('beforeend', `<div class="vbt-leg">${vOn ? `<span><i style="background:${alpha(c.fav, .5)}"></i>Rẻ, đạt tiêu chí đã khóa</span><span><i style="background:${alpha(c.risk, .5)}"></i>Đắt, đạt tiêu chí đã khóa</span>` : ''}<span><i style="background:${alpha(c.gray, .4)}"></i>Vùng percentile đủ mẫu (n≥${MINN}), mô tả lịch sử</span>${S2.cyc ? Object.keys(pcol).map(k => `<span><i style="background:${alpha(pcol[k], .75)}"></i>${CSN[k]}</span>`).join('') : ''}${S2.trig && evs.length ? '<span>● T1 ▲ T2 ■ T3 ◆ T4</span>' : ''}</div>`);
  }

  // ---------- KPI ----------
  function kpis2(parent) {
    const m = S2.metric; if (!m || !SER.dates?.length) return;
    const arr = SER[m], n = arr.length, ph = pit(m, S2.win), pNow = ph.pct[n - 1], vc = D.evidence?.validated_cheap, h = S2.h;
    const tile = (l, v, sub, t) => `<div class="vbt-kpi" title="${esc(t || '')}"><div class="l">${l}</div><div class="v${v === 'N/A' || v === 'N/M' ? ' na' : ''}">${v}</div><div class="s">${sub || ''}</div></div>`;
    const vs = m === evMetric() ? curVS(pNow) : null, cs = lastCycle(), cell = vs && cs ? cellOf(vs, cs, h) : null, low = cellLow(cell);
    const q = cell ? (relKey(cell) ? REL[relKey(cell)] : evInfo()[0]) : '', qn = cell && fin(cell.n) ? `n=${nf(cell.n, 0)}${fin(cell.episodes) ? ', ' + nf(cell.episodes, 0) + ' đợt trạng thái' : ''}` : '';
    const state = vs ? `${VSN[vs] || vs} × ${CSN[cs] || cs || 'N/A'} · ${hl(h)}` : 'chưa có ma trận định giá × pha';
    const rbk = (D.buckets?.[m]?.[S2.win]?.[h]?.full || []).filter(r => fin(r.lo) && fin(r.hi)), rb = fin(pNow) ? rbk.find(r => pNow >= r.lo && (pNow < r.hi || r.hi >= 100)) : null;
    parent.append(el('div', 'vbt-kpis ' + (low || !fin(cell?.mean_ex) ? 'vbt-k4' : 'vbt-k5'), [
      tile(esc(mname(m)) + ' hiện tại', mfmt(m, arr[n - 1]), esc(dmy(SER.dates[n - 1])) + (fin(SER.coverage?.[n - 1]) ? ` · phủ vốn hóa ${pf(P(SER.coverage[n - 1]), 0)}` : '') + (fin(arr[n - 1]) ? '' : ' · không xác định'), 'Bội số gộp tại ngày gần nhất'),
      tile('Percentile', fin(pNow) ? 'P' + nf(pNow, 0) : 'N/A', `cửa sổ ${WIN.find(w => w[0] === S2.win)[1]} · chỉ dữ liệu đến ngày này`, 'Percentile cuốn chiếu điểm-thời-gian'),
      tile(`Win rate ${hl(h)} ở vùng hiện tại`, rb && fin(rb.win) ? pf(P(rb.win), 0) : 'N/A', rb && fin(rb.win) ? `${esc(rb.b)} · n=${nf(rb.n, 0)}${fin(rb.ep) ? ', ' + nf(rb.ep, 0) + ' đợt trạng thái' : ''}${fin(rb.base) ? ' · nền ' + pf(P(rb.base), 0) : ''}${(rb.n || 0) < 8 ? ' · mẫu mỏng' : ''}` : 'chưa có số liệu vùng này', 'Tỷ lệ lần giá tăng sau kỳ hạn đã chọn mỗi khi định giá ở cùng vùng percentile, trong lịch sử (trong mẫu, quan sát chồng lấn)'),
      ...(low || !fin(cell?.mean_ex) ? [tile('Bằng chứng', esc(evInfo()[0]), `${vc && fin(vc.pct) ? 'đã có ngưỡng rẻ P' + nf(vc.pct, 0) : 'chưa có ngưỡng đã kiểm chứng'}${qn ? ' · ô hiện tại ' + qn : ''}${low ? ' · thiếu mẫu' : ''}`, 'Chưa đủ mẫu để coi vùng định giá là tín hiệu; đọc win rate như mô tả lịch sử')]
        : [tile(`Excess có điều kiện ${hl(h)}`, pf(R(cell.mean_ex), 1), `${esc(state)} · ${qn} · ${esc(q)}`, 'Trung bình excess so benchmark, ô hiện tại của ma trận 5×4'),
          tile(`Win rel ${hl(h)}`, fin(cell.win_rel) ? pf(P(cell.win_rel), 0) : 'N/A', `${fin(cell.dd_prob15) ? 'giảm >15%: ' + pf(P(cell.dd_prob15), 0) + ' · ' : ''}${qn}`, 'Xác suất vượt benchmark, kèm xác suất giảm sâu cùng ô')])].join('')));
  }

  // ---------- 2. Return response ----------
  function ret2(parent) {
    const m = S2.metric, h = S2.h, dates = SER.dates || [], ys = SER[S2.mode === 'ex' ? 'fwd_ex' : 'fwd']?.[h], c = C();
    const m0 = card(parent, {id: 'v2-ret', cls: 'vbt-wide', title: 'Định giá càng cao, lợi suất về sau thay đổi ra sao?', how: '', src: 'engine vbt; mỗi chấm là một tháng, các tháng chồng lấn nên CI đã giảm cỡ mẫu theo kỳ hạn', rel: null});
    badge2(m0);
    const [bar, cvh] = ctl2(m0, `<label>Kỳ hạn ${segH('h', hzList().map(k => [k, hl(k)]), h)}</label><label>Lợi suất ${segH('mode', [['ex', 'Excess'], ['abs', 'Tuyệt đối']], S2.mode)}</label>`); wire2(bar);
    if (!m || !ys) return na2(m0, 'Phản ứng lợi suất', 'thiếu chuỗi lợi suất kỳ hạn');
    const ph = pit(m, S2.win), pts = []; dates.forEach((d, i) => { if (fin(ph.pct[i]) && fin(ys[i])) pts.push({x: ph.pct[i], y: R(ys[i]), d}); });
    if (pts.length < 12) return na2(m0, 'Phản ứng lợi suất', 'chưa đủ quan sát có kỳ hạn hoàn tất');
    const hh = +h, mean = a => a.reduce((s, v) => s + v, 0) / a.length, sd = a => { const mu = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - mu) ** 2, 0) / Math.max(1, a.length - 1)); };
    const nb = Math.max(4, Math.min(10, Math.floor(pts.length / 10))), minb = 5, bins = Array.from({length: nb}, () => []);
    pts.forEach(p => bins[Math.min(nb - 1, Math.floor(p.x / (100 / nb)))].push(p.y));
    const bm = bins.map((b, i) => b.length >= minb ? {x: (i + .5) * 100 / nb, y: mean(b), n: b.length, ci: 1.96 * sd(b) / Math.sqrt(Math.max(1, b.length / hh))} : null).filter(Boolean);
    const bw = 100 / nb * .8, sm = [], lo = [], hi = [];
    for (let g = 0; g <= 100; g += 2.5) { let sw = 0, sw2 = 0, sy = 0; pts.forEach(p => { const w = Math.exp(-0.5 * ((p.x - g) / bw) ** 2); sw += w; sw2 += w * w; sy += w * p.y; });
      if (sw < 1e-6) continue; const mu = sy / sw; let v = 0; pts.forEach(p => { const w = Math.exp(-0.5 * ((p.x - g) / bw) ** 2); v += w * (p.y - mu) ** 2; }); v /= sw; const neff = sw * sw / sw2 / hh;
      if (neff < 3) continue; const e = 1.96 * Math.sqrt(v / neff); sm.push({x: g, y: mu}); lo.push({x: g, y: mu - e}); hi.push({x: g, y: mu + e}); }
    const base0 = mean(pts.map(p => p.y)), yv = pts.map(p => p.y), ymin = Math.min(...yv), ymax = Math.max(...yv), pNow = ph.pct[dates.length - 1], ev = D.evidence || {}, vOn = evValidated() && evMetric() === m;
    const ds = [{type: 'scatter', label: 'Tháng quan sát', data: pts, backgroundColor: alpha(c.blue, .16), pointRadius: 2, order: 6},
      {type: 'line', label: '_lo', data: lo, borderWidth: 0, pointRadius: 0, order: 5}, {type: 'line', label: 'CI 95% (xấp xỉ, đã trừ chồng lấn)', data: hi, borderWidth: 0, pointRadius: 0, fill: '-1', backgroundColor: alpha(c.blue, .14), order: 5},
      {type: 'line', label: 'Đường làm trơn', data: sm, borderColor: c.navy, borderWidth: 2.2, pointRadius: 0, order: 2},
      {type: 'scatter', label: 'Trung bình theo nhóm percentile', data: bm, backgroundColor: c.gold, borderColor: c.ink, borderWidth: 1, pointRadius: 5.5, order: 1},
      {type: 'line', label: `Vô điều kiện (${nf(base0, 1)}%)`, data: [{x: 0, y: base0}, {x: 100, y: base0}], borderColor: c.gray, borderDash: [6, 4], borderWidth: 1.4, pointRadius: 0, order: 3}];
    if (fin(pNow)) ds.push({type: 'line', label: `Hiện tại P${nf(pNow, 0)}`, data: [{x: pNow, y: ymin}, {x: pNow, y: ymax}], borderColor: c.gold, borderWidth: 2, pointRadius: 0, order: 4});
    if (vOn && ev.validated_cheap && fin(ev.validated_cheap.pct)) ds.push({type: 'line', label: `Ngưỡng cheap đã kiểm chứng P${nf(ev.validated_cheap.pct, 0)}`, data: [{x: ev.validated_cheap.pct, y: ymin}, {x: ev.validated_cheap.pct, y: ymax}], borderColor: c.fav, borderDash: [3, 3], borderWidth: 1.5, pointRadius: 0, order: 4});
    const errp = {id: 'vbtErr2', afterDatasetsDraw(ch) { const {ctx, scales: {x, y}} = ch; ctx.save(); ctx.strokeStyle = c.ink; ctx.lineWidth = 1.3; bm.forEach(b => { const X = x.getPixelForValue(b.x), a = y.getPixelForValue(b.y - b.ci), z = y.getPixelForValue(b.y + b.ci); ctx.beginPath(); ctx.moveTo(X, a); ctx.lineTo(X, z); ctx.moveTo(X - 4, a); ctx.lineTo(X + 4, a); ctx.moveTo(X - 4, z); ctx.lineTo(X + 4, z); ctx.stroke(); }); ctx.restore(); }};
    mk2(cvh, {type: 'scatter', data: {datasets: ds}, __label: 'Lợi suất kỳ hạn theo percentile định giá', options: baseOpts({interaction: {mode: 'nearest', intersect: true}, plugins: {legend: {...legendOpts, labels: {...legendOpts.labels, filter: i => !String(i.text).startsWith('_')}}, tooltip: {filter: x => !!x.raw && x.dataset.label !== '_lo', callbacks: {title: () => '', label: x => x.raw.d ? ` ${dmy(x.raw.d)}: P${nf(x.raw.x, 0)} → ${nf(x.raw.y, 1)}%` : x.raw.n ? ` Nhóm quanh P${nf(x.raw.x, 0)}: TB ${nf(x.raw.y, 1)}% ± ${nf(x.raw.ci, 1)} (n=${x.raw.n})` : ` ${x.dataset.label}: ${nf(x.raw.y, 1)}% tại P${nf(x.raw.x, 0)}`}}},
      scales: {x: {...axis({title: `Percentile ${mname(m)} (${WIN.find(w => w[0] === S2.win)[1]}, PIT)`, min: 0, max: 100}), ticks: {color: c.mut}}, y: {...axis({title: `${S2.mode === 'ex' ? 'Excess' : 'Lợi suất'} ${hl(h)} (%)`}), ticks: {color: c.mut, callback: v => nf(v, 0)}}}}), plugins: [errp]});
    cvh.insertAdjacentHTML('beforeend', `<div class="vbt-leg"><span>${pts.length} tháng · kỳ hạn ${hl(h)} chồng lấn nên chỉ là mô tả</span>${vOn ? '' : '<span>Chưa có ngưỡng đã kiểm chứng</span>'}</div>`);
  }

  // ---------- 3. Win rel và correction theo vùng ----------
  function zoneStats(m, h) {
    const wk = D.buckets?.[m]?.[S2.win]?.[h] ? S2.win : '60', rows = D.buckets?.[m]?.[wk]?.[h]?.full || [], cr = D.correction?.[m]?.[h]?.rows || [];
    if (rows.some(r => fin(r.win_rel) || fin(r.p_rel))) return {src: 'bucket percentile', labels: rows.map(r => r.b), n: rows.map(r => r.n), ep: rows.map(r => r.ep), win: rows.map(r => fin(r.p_rel) ? r.p_rel : r.win_rel), abs: rows.map(r => fin(r.p_abs) ? r.p_abs : null), absBase: rows.find(r => fin(r.base))?.base ?? null, mw: rows.map(r => fin(r.mean_win) ? r.mean_win : null), ml: rows.map(r => fin(r.mean_loss) ? r.mean_loss : null), mae: rows.map(r => fin(r.mae_median) ? r.mae_median : null), base: rows.find(r => fin(r.base_rel))?.base_rel ?? null,
      dd: rows.map(r => fin(r['p_down' + S2.ddth]) ? r['p_down' + S2.ddth] : cr.find(x => x.b === r.b)?.entry?.[S2.ddth] ?? null), ddb: cr.find(x => fin(x.base?.[S2.ddth]))?.base?.[S2.ddth] ?? null, mdd: rows.map(r => cr.find(x => x.b === r.b)?.mdd_med ?? null), low: rows.map(r => relOf(r) === 'insufficient')};
    const J = J5(); if (!J || m !== evMetric()) return null;
    const key = 'dd_prob' + (['10', '15', '20'].includes(S2.ddth) ? S2.ddth : '15');
    const agg = vs => { const o = {n: 0, w: 0, wn: 0, d: 0, dn: 0}; J.cycle_states.forEach(cs => { const x = cellOf(vs, cs, h); if (cellLow(x)) return; o.n += x.n; if (fin(x.win_rel)) { o.w += x.win_rel * x.n; o.wn += x.n; } if (fin(x[key])) { o.d += x[key] * x.n; o.dn += x.n; } }); return o; };
    const a = J.val_states.map(agg); if (!a.some(x => x.wn)) return null; const sum = k => a.reduce((s, x) => s + x[k], 0);
    return {src: 'ma trận định giá × pha gộp mọi pha (trọng số n)', labels: J.val_states.map(v => VSN[v] || v), n: a.map(x => x.n), ep: a.map(() => null), win: a.map(x => x.wn ? x.w / x.wn : null), base: sum('wn') ? sum('w') / sum('wn') : null, dd: a.map(x => x.dn ? x.d / x.dn : null), ddb: sum('dn') ? sum('d') / sum('dn') : null, mdd: a.map(() => null), low: a.map(x => !x.n), abs: null, mw: null, ml: null, mae: null};
  }
  function zones2(parent) {
    const m = S2.metric, h = S2.h, c = C(), Z = zoneStats(m, h), sr = 'engine vbt' + (Z ? ', ' + Z.src : '');
    const m1 = card(parent, {id: 'v2-win', title: `Xác suất thắng ${hl(h)} theo vùng`, how: '', src: sr, rel: null});
    const m2 = card(parent, {id: 'v2-dd', title: `Xác suất giảm sâu (MAE) và MDD ${hl(h)} theo vùng`, how: '', src: sr, rel: null});
    badge2(m1); badge2(m2);
    if (!Z) { na2(m1, 'Win rate theo vùng', 'chưa có bảng theo vùng'); na2(m2, 'Giảm sâu theo vùng', 'chưa có bảng theo vùng'); return; }
    const wl = i => fin(Z.mw?.[i]) || fin(Z.ml?.[i]) ? `Lời TB khi thắng ${fin(Z.mw[i]) ? pf(R(Z.mw[i]), 1) : 'N/A'} · lỗ TB khi thua ${fin(Z.ml[i]) ? pf(R(Z.ml[i]), 1) : 'N/A'}` : '';
    const tip = i => [`n = ${fin(Z.n[i]) ? nf(Z.n[i], 0) : 'N/A'}${fin(Z.ep[i]) ? ', ' + nf(Z.ep[i], 0) + ' đợt trạng thái' : ''}`, Z.low[i] ? 'Thiếu mẫu, đọc thận trọng' : ''].filter(Boolean);
    const tipW = i => [...tip(i), Z.abs ? 'p_rel: xác suất hơn VN-Index sau phí; p_abs: xác suất lãi tuyệt đối sau phí' : '', wl(i)].filter(Boolean);
    const tipD = i => [...tip(i), fin(Z.mae?.[i]) ? `MAE trung vị ${pf(R(Z.mae[i]), 1)} (đáy trong kỳ, theo đóng cửa)` : '', wl(i)].filter(Boolean);
    const [, c1] = ctl2(m1, ''), [b2, c2] = ctl2(m2, `<label>Ngưỡng giảm ${segH('ddth', THR.filter(t => ['10', '15', '20'].includes(t)).map(t => [t, t + '%']), S2.ddth)}</label>`); wire2(b2);
    const nLab = {id: 'vbtN', afterDatasetsDraw(ch) { const x = ch.ctx, ks = ch.data.datasets.map((d, k) => [d, k]).filter(([d, k]) => (d.type || 'bar') === 'bar' && ch.isDatasetVisible(k)).map(([, k]) => ch.getDatasetMeta(k)); x.save(); x.font = '600 10px Inter,Arial,sans-serif'; x.textAlign = 'center'; x.fillStyle = c.mut;
      Z.n.forEach((n, i) => { if (!fin(n)) return; const bs = ks.map(mt => mt.data[i]).filter(Boolean); if (!bs.length) return; x.fillText('n=' + nf(n, 0) + (Z.low[i] ? ' *' : ''), bs.reduce((q, b) => q + b.x, 0) / bs.length, Math.max(10, Math.min(...bs.map(b => b.y)) - 4)); }); x.restore(); }};
    const fade = a => Z.low.map(l => l ? alpha(a, .3) : alpha(a, .85)), xs = {...axis(), grid: {display: false}, ticks: {color: c.mut, autoSkip: false, maxRotation: SM ? 60 : 0, font: {size: 10.5}}};
    mk2(c1, {type: 'bar', data: {labels: Z.labels, datasets: [{label: Z.abs ? 'p_rel: hơn VN-Index (%)' : 'Win rate tương đối (%)', data: Z.win.map(P), backgroundColor: fade(c.blue), borderRadius: 4}, ...(Z.abs && Z.abs.some(fin) ? [{label: 'p_abs: lãi > 0 (%)', data: Z.abs.map(P), backgroundColor: fade(c.teal), borderRadius: 4}] : []), {type: 'line', label: `Nền p_rel ${fin(Z.base) ? nf(P(Z.base), 0) + '%' : 'N/A'}`, data: Z.labels.map(() => P(Z.base)), borderColor: c.gray, borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5}]}, __label: 'Xác suất thắng theo vùng', plugins: [nLab],
      options: baseOpts({plugins: {legend: legendOpts, tooltip: {callbacks: {afterBody: x => tipW(x[0].dataIndex)}}}, scales: {x: xs, y: {...axis({min: 0, max: 100, title: '%'}), ticks: {color: c.mut, callback: v => nf(v, 0)}}}})});
    if (Z.low.some(Boolean)) [m1, m2].forEach(m => m.insertAdjacentHTML('beforeend', '<div class="vbt-leg"><span>n = số quan sát; cột mờ có dấu * là vùng thiếu mẫu, chưa kiểm chứng, không đọc như xác suất ổn định</span></div>'));
    const hasM = Z.mdd.some(fin);
    mk2(c2, {type: 'bar', data: {labels: Z.labels, datasets: [{label: `Xác suất giảm > ${S2.ddth}% (MAE, %)`, data: Z.dd.map(P), backgroundColor: fade(c.purple), borderRadius: 4, yAxisID: 'y'}, {type: 'line', label: `Nền ${fin(Z.ddb) ? nf(P(Z.ddb), 0) + '%' : 'N/A'}`, data: Z.labels.map(() => P(Z.ddb)), borderColor: c.gray, borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5, yAxisID: 'y'}].concat(hasM ? [{type: 'line', label: 'MDD median (%)', data: Z.mdd.map(R), borderColor: c.risk, backgroundColor: c.risk, pointRadius: 4, borderWidth: 1.5, yAxisID: 'y1'}] : [])}, __label: 'Xác suất giảm sâu và MDD theo vùng', plugins: [nLab],
      options: baseOpts({plugins: {legend: legendOpts, tooltip: {callbacks: {afterBody: x => tipD(x[0].dataIndex)}}}, scales: {x: xs, y: {...axis({min: 0, title: '% xác suất'}), ticks: {color: c.mut, callback: v => nf(v, 0)}}, ...(hasM ? {y1: {...axis({position: 'right', title: 'MDD (%)'}), grid: {display: false}, ticks: {color: c.mut, callback: v => nf(v, 0)}}} : {})}})});
  }

  // ---------- 4. Heatmap ----------
  // Tỷ lệ tháng 'chưa rõ pha' và số lần đổi nhãn pha (từ series.cycle): ô ma trận chỉ có ở tháng có pha rõ.
  const cycNote = () => { const cy = (SER.cycle || []).filter(x => x != null), un = cy.filter(x => x === 'unclear').length, sw = cy.reduce((n, x, i) => n + (i && x !== cy[i - 1] ? 1 : 0), 0);
    return cy.length >= 12 ? `Pha chưa rõ: ${nf(un, 0)}/${nf(cy.length, 0)} tháng (${nf(un / cy.length * 100, 0)}%) không vào ô nào; nhãn pha theo tháng, đổi nhãn ${nf(sw, 0)} lần.` : ''; };
  function heat2(parent) {
    const J = J5(), h = S2.h;
    const m0 = card(parent, {id: 'v2-heat', cls: 'vbt-wide', title: 'Ma trận định giá × pha chu kỳ', how: '', src: 'engine vbt; pha chu kỳ điểm-thời-gian; ô thiếu mẫu để mờ', rel: null});
    badge2(m0);
    const HM = [['ex', 'Excess'], ['abs', 'Absolute'], ['win', 'Win rel'], ['corr', 'Correction'], ['n', 'Sample size']];
    const [bar, g] = ctl2(m0, `<label>Chỉ tiêu ${segH('heat', HM, S2.heat)}</label><label>Kỳ hạn ${segH('h', (J.horizons || hzList()).map(k => [String(k), hl(k)]), h)}</label>${S2.heat === 'corr' ? `<label>Ngưỡng ${segH('ddth', [['10', '10%'], ['15', '15%'], ['20', '20%']], S2.ddth)}</label>` : ''}`); wire2(bar);
    const dk = ['10', '15', '20'].includes(S2.ddth) ? S2.ddth : '15';
    const val = x => S2.heat === 'ex' ? R(x.mean_ex) : S2.heat === 'abs' ? R(x.median_ret) : S2.heat === 'win' ? P(x.win_rel) : S2.heat === 'corr' ? P(x['dd_prob' + dk]) : x.n;
    const fmt = v => !fin(v) ? 'N/A' : S2.heat === 'n' ? nf(v, 0) : nf(v, S2.heat === 'ex' || S2.heat === 'abs' ? 1 : 0) + '%';
    const vals = []; J.val_states.forEach(vs => J.cycle_states.forEach(cs => { const x = cellOf(vs, cs, h); if (!cellLow(x) && fin(val(x))) vals.push(val(x)); }));
    if (!vals.length) { na2(g, 'Ma trận định giá × pha', 'mọi ô thiếu mẫu cho kỳ hạn này' + (cycNote() ? '. ' + cycNote() : '')); return; }
    const div = ['ex', 'abs', 'win'].includes(S2.heat), ctr = S2.heat === 'win' ? 50 : 0, mx = Math.max(...vals.map(v => Math.abs(v - ctr))) || 1, mn = Math.min(...vals), rg = (Math.max(...vals) - mn) || 1;
    const pos = dark() ? '#8997D6' : '#2938A8', neg = dark() ? '#FFB074' : '#d9741a', seq = S2.heat === 'corr' ? (dark() ? '#d77aa8' : '#861C52') : (dark() ? '#59C5C8' : '#2B8E91');
    const bgOf = v => div ? [v >= ctr ? pos : neg, .1 + .62 * Math.min(1, Math.abs(v - ctr) / mx)] : [seq, .1 + .62 * ((v - mn) / rg)];
    const pNow = pit(S2.metric, S2.win).pct.slice(-1)[0], cvs = S2.metric === evMetric() ? curVS(pNow) : null, ccs = lastCycle();
    let html = `<div class="vbt-grid v2g" style="--vc:${J.cycle_states.length};grid-template-columns:76px repeat(${J.cycle_states.length},minmax(0,1fr))"><div class="c h"></div>${J.cycle_states.map(cs => `<div class="c h">${esc(CSN[cs] || cs)}</div>`).join('')}`;
    J.val_states.forEach(vs => { html += `<div class="c h">${esc(VSN[vs] || vs)}</div>`; J.cycle_states.forEach(cs => { const x = cellOf(vs, cs, h), lowc = cellLow(x) || !fin(val(x)), isCur = vs === cvs && cs === ccs;
      const [col, a] = lowc ? [null, 0] : bgOf(val(x)), txt = lowc ? '' : (dark() ? (a > .45 ? '#10131f' : '#F5F5F5') : (a > .45 ? '#fff' : '#1b2133'));
      const t = x ? [`${VSN[vs] || vs} × ${CSN[cs] || cs} · ${hl(h)}`, `n = ${fin(x.n) ? nf(x.n, 0) : 'N/A'}${fin(x.episodes) ? ', ' + nf(x.episodes, 0) + ' đợt trạng thái' : ''}`, `Excess TB ${fin(x.mean_ex) ? pf(R(x.mean_ex), 1) : 'N/A'}${Array.isArray(x.ci_ex) && fin(x.ci_ex[0]) ? ` (CI ${nf(R(x.ci_ex[0]), 1)}…${nf(R(x.ci_ex[1]), 1)})` : ''}`, `Median tuyệt đối ${fin(x.median_ret) ? pf(R(x.median_ret), 1) : 'N/A'}`, `Win rel ${fin(x.win_rel) ? pf(P(x.win_rel), 0) : 'N/A'} · Win tuyệt đối ${fin(x.win_abs) ? pf(P(x.win_abs), 0) : 'N/A'}`, `Giảm >10/15/20%: ${[x.dd_prob10, x.dd_prob15, x.dd_prob20].map(v => fin(v) ? pf(P(v), 0) : 'N/A').join(' / ')}`, lowc ? 'Thiếu mẫu, không kết luận' : (relKey(x) ? REL[relKey(x)] : '')].filter(Boolean).join('|') : 'N/A: thiếu ô';
      html += `<div class="c${lowc ? ' low' : ''}${isCur ? ' cur' : ''}" ${lowc ? '' : `style="background:${alpha(col, a)};color:${txt}"`} data-t="${esc(t)}">${lowc ? 'N/A' : fmt(val(x))}<small>${x && fin(x.n) ? 'n=' + nf(x.n, 0) : ''}</small></div>`; }); });
    g.innerHTML = html + '</div><div class="vbt-leg"><span>' + (div ? `Hai màu theo dấu so với ${ctr === 50 ? '50%' : '0'}, không phải nhận định tốt/xấu` : 'Đậm = giá trị lớn hơn') + '</span><span>Ô viền đậm: trạng thái hiện tại</span>' + (cycNote() ? `<span>${esc(cycNote())}</span>` : '') + '</div>';
    g.querySelectorAll('.c[data-t]').forEach(c2 => { c2.onmousemove = e => showTip(e, c2.dataset.t.split('|').map(esc).join('<br>')); c2.onmouseleave = hideTip; });
  }

  // ---------- 5. Event study trigger ----------
  function trig2(parent) {
    const T = D.triggers, P0 = T?.event_paths || {}, c = C(), names = Object.keys(P0).filter(k => (P0[k]?.months || []).length && [P0[k].median, P0[k].sector].some(a => Array.isArray(a) && a.some(fin)));
    const m0 = card(parent, {id: 'v2-trig', cls: 'vbt-wide', title: 'Sau khi trigger kích hoạt, lợi suất tích lũy diễn ra thế nào?', how: '', src: 'engine vbt; mỗi đợt tín hiệu tính một lần; trigger sát cuối mẫu chưa đủ kỳ hạn nên chưa vào đường', rel: null});
    badge2(m0);
    if (!names.length) return na2(m0, 'Event study trigger', 'chưa có đường sự kiện');
    if (!names.includes(S2.ev)) S2.ev = names[0];
    const rn = k => { const r = T.rules?.[k]; return `${k}${r && (r.name || r.label) ? ' · ' + esc(r.name || r.label) : ''}`; };
    const [bar, cvh] = ctl2(m0, `<label>Trigger ${segH('ev', names.map(k => [k, rn(k), typeof T.rules?.[k]?.definition === 'string' ? T.rules[k].definition : '']), S2.ev)}</label>`); wire2(bar);
    const e = P0[S2.ev], bt = T.by_type?.[S2.ev] || {}, line = (lab, a, col, w, dash) => Array.isArray(a) && a.some(fin) ? {label: lab, data: a.map(R), borderColor: col, borderWidth: w, borderDash: dash || [], pointRadius: 0, spanGaps: false} : null;
    const ds = []; if (e.p25 && e.p75) ds.push({label: '_lo', data: e.p25.map(R), borderWidth: 0, pointRadius: 0}, {label: 'P25–P75 (phân tán)', data: e.p75.map(R), borderWidth: 0, pointRadius: 0, fill: '-1', backgroundColor: alpha(c.blue, .16)});
    [line('Trung vị', e.median, c.navy, 2.4), line('Ngành', e.sector, c.teal, 1.6), line('Benchmark', e.bench, c.gold, 1.6, [5, 4])].forEach(x => x && ds.push(x));
    const nEp = fin(bt.n_episodes) ? bt.n_episodes : null, rules = T.rules?.[S2.ev];
    mk2(cvh, {type: 'line', data: {labels: e.months, datasets: ds}, __label: `Lợi suất tích lũy sau trigger ${S2.ev}`, options: baseOpts({plugins: {legend: {...legendOpts, labels: {...legendOpts.labels, filter: i => !String(i.text).startsWith('_')}}, tooltip: {filter: x => !String(x.dataset.label).startsWith('_'), callbacks: {title: x => `Tháng ${x[0].label} sau trigger`, label: x => ` ${x.dataset.label}: ${nf(x.parsed.y, 1)}%`, afterBody: () => [`${fin(e.n) ? 'n = ' + nf(e.n, 0) : ''}${nEp != null ? ' · ' + nf(nEp, 0) + ' đợt tín hiệu' : ''}`]}}},
      scales: {x: {...axis({title: 'Tháng kể từ ngày trigger'}), grid: {display: false}}, y: {...axis({title: 'Lợi suất tích lũy (%)'}), ticks: {color: c.mut, callback: v => nf(v, 0)}}}})});
    const cls = bt.class, ci = Array.isArray(bt.ci) && fin(bt.ci[0]) ? `CI ${nf(R(bt.ci[0]), 1)}…${nf(R(bt.ci[1]), 1)}%` : '';
    cvh.insertAdjacentHTML('beforeend', `<div class="vbt-leg"><span>n = ${fin(e.n) ? nf(e.n, 0) : 'N/A'} · ${nEp != null ? nf(nEp, 0) : 'N/A'} đợt tín hiệu</span>${fin(bt.median_ex) ? `<span>median excess ${pf(R(bt.median_ex), 1)}${ci ? ' · ' + ci : ''}</span>` : ''}${fin(bt.win_rel) ? `<span>win rel ${pf(P(bt.win_rel), 0)}</span>` : ''}${cls ? `<span>${esc(EVL[String(cls).toLowerCase()]?.[0] || cls)}</span>` : ''}${rules && typeof rules.definition === 'string' ? `<span>${esc(rules.definition)}</span>` : ''}</div>`);
  }

  // ---------- 6. Strategy validation ----------
  function strat2(parent) {
    const St = D.strategy, S0 = St?.series, dates = S0?.dates || [], c = C();
    const defs = [['bh', 'Mua và giữ ngành', c.teal, []], ['val', 'Định giá', c.navy, []], ['val_cycle', '+ Chu kỳ', c.purple, []], ['val_cycle_mom', '+ Động lượng', c.blue, [2, 2]], ['vni', 'VN-Index', c.gold, [5, 4]]].filter(d => Array.isArray(S0?.[d[0]]) && S0[d[0]].some(fin));
    const m1 = card(parent, {id: 'v2-strat', title: 'Làm theo quy tắc định giá, tài sản ra sao?', how: '', src: 'engine vbt; walk-forward, phí và thuế đã tính', rel: null}), m2 = card(parent, {id: 'v2-sdd', title: 'Mức sụt giảm từ đỉnh', how: '', src: 'tính từ chính chuỗi tài sản bên trái', rel: null});
    badge2(m1); badge2(m2);
    if (!dates.length || !defs.length) { na2(m1, 'Strategy validation', 'chưa có chuỗi chiến lược'); na2(m2, 'Sụt giảm', 'chưa có chuỗi chiến lược'); return; }
    mk2(m1, {type: 'line', data: {labels: dates, datasets: defs.map(([k, t, col, d]) => ({label: t, data: S0[k], borderColor: col, borderWidth: k === 'val' ? 2.2 : 1.6, borderDash: d, pointRadius: 0, spanGaps: false}))}, __label: 'Giá trị tài sản các chiến lược',
      options: baseOpts({plugins: {legend: legendOpts, tooltip: {callbacks: {title: x => dmy(x[0].label), label: x => ` ${x.dataset.label}: ${nf(x.parsed.y, 1)}`}}}, scales: {x: dateAxis(c), y: {...axis({title: 'Giá trị tài sản'}), ticks: {color: c.mut, callback: v => nf(v, 0)}}}})});
    const dd = a => { let pk = -Infinity; return a.map(v => { if (!fin(v)) return null; pk = Math.max(pk, v); return (v / pk - 1) * 100; }); };
    mk2(m2, {type: 'line', data: {labels: dates, datasets: defs.map(([k, t, col, d]) => ({label: t, data: dd(S0[k]), borderColor: col, borderWidth: k === 'val' ? 2.2 : 1.6, borderDash: d, pointRadius: 0, spanGaps: false}))}, __label: 'Sụt giảm từ đỉnh các chiến lược',
      options: baseOpts({plugins: {legend: legendOpts, tooltip: {callbacks: {title: x => dmy(x[0].label), label: x => ` ${x.dataset.label}: ${nf(x.parsed.y, 1)}%`}}}, scales: {x: dateAxis(c), y: {...axis({title: 'Sụt giảm (%)'}), ticks: {color: c.mut, callback: v => nf(v, 0)}}}})});
    const M = St.metrics || {}, chips = defs.filter(([k]) => M[k]).map(([k, t]) => { const x = M[k], p = [fin(x.cagr) ? 'CAGR ' + pf(R(x.cagr), 1) : null, fin(x.mdd) ? 'MDD ' + pf(R(x.mdd), 1) : null, fin(x.sharpe) ? 'Sharpe ' + nf(x.sharpe, 2) : null].filter(Boolean); return p.length ? `<span><b>${esc(t)}</b> ${p.join(' · ')}</span>` : ''; }).join('');
    if (chips) m1.insertAdjacentHTML('beforeend', `<div class="vbt-leg vbt-chips">${chips}</div>`);
    const v = St.verdict, vt = typeof v === 'string' ? v : v && (v.text || v.summary || v.label), beats = v && typeof v === 'object' ? (v.beats ?? v.beats_bh ?? v.beats_benchmark) : null;
    if (vt) { const warn = beats === false || /không (thắng|vượt|có)|chưa (thắng|vượt|đủ)/i.test(vt); parent.append(el('div', 'vbt-note vbt-wide' + (warn ? ' warn' : ''), `<b>Kết luận của engine:</b> ${esc(vt)}`)); }
  }

  // ---------- RS ngành (window.VALUATION_RS, nạp riêng; chưa tải thì ẩn) ----------
  const rsOf = () => { const R0 = window.VALUATION_RS, S0 = R0 && R0.sectors; if (!S0 || typeof S0 !== 'object') return null; const k = [D.key, key, String(D.key || key || '').replace(/_wi$/, '')].find(x => x && S0[x]); return k ? {R0, k, x: S0[k]} : null; };
  const svOf = () => { const S = window.VALUATION_SURVIVORSHIP, K = S && S.keys; if (!K) return null; const k = [D.key, key, String(D.key || key || '').replace(/_wi$/, '')].find(x => x && K[x]); return k ? K[k] : null; };
  const SVL = {low: 'thấp', medium: 'trung bình', high: 'cao'};
  const pp = v => fin(v) ? (Math.abs(v) <= 5 ? v * 100 : v) : null, sgn = (v, u) => fin(v) ? (v > 0 ? '+' : '') + nf(v, 1) + u : 'N/A';
  function rsPanel(parent) {
    const o = rsOf(), cur = o && o.x.current; if (!cur || !fin(cur.rs)) return;
    const c = C(), n = fin(cur.n) ? cur.n : o.R0.n_sectors, rs = Math.max(0, Math.min(100, cur.rs)), se = o.x.series || {}, ok = Array.isArray(se.dates) && Array.isArray(se.rs) && se.rs.some(fin);
    const m = card(parent, {id: 'v2-rs', cls: 'vbt-wide', title: 'Sức mạnh tương đối của ngành so với các ngành khác', how: '', src: 'engine RS' + (o.R0.data_last_date ? ', đến ' + dmy(o.R0.data_last_date) : (o.R0.asof ? ', đến tháng ' + o.R0.asof : '')) + '; chỉ số giá, không phải tổng lợi suất', rel: null});
    const ic = o.R0.ic && o.R0.ic['6'], ci = ic && Array.isArray(ic.ci95) && fin(ic.ci95[0]) && fin(ic.ci95[1]) ? ` (CI ${nf(ic.ci95[0], 2)}…${nf(ic.ci95[1], 2)})` : '';
    const st = (l, v, t) => `<div class="vbt-rs-s" title="${esc(t || '')}"><span class="l">${l}</span><span class="v">${v}</span></div>`;
    m.innerHTML = `<div class="vbt-rs${ok ? '' : ' one'}"><div class="vbt-rs-l"><div class="vbt-rs-big">RS ${nf(rs, 0)}<small>${fin(cur.rank) && fin(n) ? ` · hạng ${nf(cur.rank, 0)}/${nf(n, 0)}` : ''}</small></div>
      <div class="vbt-gauge" role="img" aria-label="RS ${nf(rs, 0)} trên thang 0 đến 100"><div class="vbt-g-track"><i style="left:${rs.toFixed(1)}%"></i></div><div class="vbt-g-ax"><span>0</span><span>50</span><span>100</span></div></div>
      <div class="vbt-rs-st">${st('Active return 12–1', sgn(pp(cur.active_12_1), ' đ.p.'), 'Lợi suất 11 tháng (bỏ tháng gần nhất) của ngành trừ VN-Index, theo giá')}${st('Xu hướng tuyệt đối', sgn(pp(cur.abs_12_1), '%'), 'Lợi suất giá 12–1 của chính ngành')}${st('Breadth', fin(cur.breadth) ? nf(cur.breadth <= 1 ? cur.breadth * 100 : cur.breadth, 0) + '%' : 'N/A', 'Tỷ lệ cổ phiếu trong ngành vượt VN-Index cùng cửa sổ')}${fin(cur.rs_ex_top1) ? st('RS bỏ mã lớn nhất', nf(cur.rs_ex_top1, 0), 'RS khi loại cổ phiếu có tỷ trọng lớn nhất') : ''}</div></div>
      ${ok ? '<div class="vbt-rs-r vbt-c"></div>' : ''}</div>
      <div class="vbt-leg">${ic && fin(ic.mean) ? `<span class="vbt-chip gray" title="IC = tương quan hạng (Spearman) hằng tháng giữa RS và excess net 6T; CI bootstrap theo khối thời gian">IC 6T ${nf(ic.mean, 2)}${ci}${fin(ic.n_months) ? ' · ' + nf(ic.n_months, 0) + ' tháng' : ''}</span><span class="vbt-chip warn">Thăm dò hồi cứu</span>` : ''}${(() => { const ir = o.R0.ic_resid && o.R0.ic_resid['6'], tr = o.R0.tail_risk && o.R0.tail_risk['6'] && o.R0.tail_risk['6'].by_sector && o.R0.tail_risk['6'].by_sector[o.k || key], sv = svOf(), out = [];
        if (ir && fin(ir.mean)) out.push(`<span class="vbt-chip gray" title="RS 12–1 sau khi trừ phần beta với VN-Index (beta rolling 36 tháng, chỉ dùng dữ liệu đến t−1)">IC residual 6T ${nf(ir.mean, 2)}${Array.isArray(ir.ci95) && fin(ir.ci95[0]) && fin(ir.ci95[1]) ? ` (CI ${nf(ir.ci95[0], 2)}…${nf(ir.ci95[1], 2)})` : ''}</span>`);
        const cv = tr && tr.status === 'ok' ? tr : null; if (cv && cv.all && fin(cv.all.cvar5)) out.push(`<span class="vbt-chip gray" title="CVaR 5% = trung bình của 5% kết quả excess 6T net tệ nhất. Toàn mẫu${cv.rs_on && fin(cv.rs_on.cvar5) ? '; RS_on ' + nf(cv.rs_on.cvar5, 1) + ' đ.p.' : ''}${cv.n_rs_on != null ? ' (n RS_on = ' + nf(cv.n_rs_on, 0) + ')' : ''}. Chênh lệch có CI chứa 0 thì không có ý nghĩa.">CVaR 5% (6T) ${nf(cv.all.cvar5, 1)} đ.p.</span>`);
        if (sv && sv.flag) out.push(`<span class="vbt-chip ${sv.flag === 'high' ? 'warn' : 'gray'}" title="${esc(sv.note || '')}">Sống sót: ${SVL[sv.flag] || esc(sv.flag)}</span>`);
        return out.join(''); })()}<span>N = số ngành trong phạm vi dashboard, không phải toàn thị trường · RS tính trên giá, không phải RSI</span></div>`;
    if (!ok) return;
    const cv0 = m.querySelector('.vbt-rs-r'), nn = se.dates.length, rk = i => fin(se.rank?.[i]) ? `Hạng ${nf(se.rank[i], 0)}/${fin(se.n?.[i]) ? nf(se.n[i], 0) : fin(n) ? nf(n, 0) : '?'}` : '';
    mk2(cv0, {type: 'line', data: {labels: se.dates, datasets: [{label: 'RS (0–100)', data: se.rs.map(v => fin(v) ? v : null), borderColor: c.navy, borderWidth: 2, pointRadius: 0, spanGaps: false, tension: 0}, {label: 'Trung vị 50', data: se.dates.map(() => 50), borderColor: c.gray, borderDash: [5, 4], borderWidth: 1, pointRadius: 0}]}, __label: 'RS ngành theo thời gian',
      options: baseOpts({plugins: {legend: {display: false}, tooltip: {filter: x => x.datasetIndex === 0, callbacks: {title: x => dmy(x[0]?.label), label: x => ` RS ${nf(x.parsed.y, 0)}`, afterBody: x => [rk(x[0].dataIndex), fin(se.active?.[x[0].dataIndex]) ? 'Active 12–1: ' + sgn(pp(se.active[x[0].dataIndex]), ' đ.p.') : ''].filter(Boolean)}}},
        scales: {x: dateAxis(c), y: {...axis(), min: 0, max: 100, ticks: {color: c.mut, stepSize: 25}}}})}, 'rs');
  }

  // ---------- Mô hình xác suất (D.models2): hiện mọi mô hình, kể cả mô hình thua M0 ----------
  function models2(parent) {
    const M2 = D.models2; if (!M2 || typeof M2 !== 'object') return;
    const byH = M2.horizons && typeof M2.horizons === 'object' ? M2.horizons : null, hks = byH ? Object.keys(byH).sort((a, b) => a - b) : [String(M2.horizon || 6)];
    if (!hks.includes(S2.mh)) S2.mh = hks.includes(String(M2.horizon)) ? String(M2.horizon) : hks[0];
    const TG = (byH ? byH[S2.mh]?.targets : M2.targets) || {}; if (!Object.keys(TG).length) return;
    const hasRel = !!TG.rel, hasDown = !!(TG.down || TG.down10 || TG.down15 || TG.down20);
    if (S2.mt === 'rel' && !hasRel && hasDown) S2.mt = 'down'; if (S2.mt === 'down' && !hasDown && hasRel) S2.mt = 'rel';
    const T = S2.mt === 'down' ? TG['down' + S2.md] || (S2.md === '15' ? TG.down : null) : TG.rel, c = C();
    const m0 = card(parent, {id: 'v2-models', cls: 'vbt-wide', title: 'Mô hình xác suất có dự báo tốt hơn mức nền không?', how: '', src: 'engine vbt; rolling-origin, base rate chỉ từ train, Brier là loss chính', rel: null});
    const [bar, cvh] = ctl2(m0, `<label>Mục tiêu ${segH('mt', [hasRel && ['rel', 'Hơn VN-Index'], hasDown && ['down', 'Giảm sâu (MAE)']].filter(Boolean), S2.mt)}</label>${S2.mt === 'down' ? `<label>Ngưỡng ${segH('md', [['10', '10%'], ['15', '15%'], ['20', '20%']], S2.md)}</label>` : ''}<label>Kỳ hạn ${segH('mh', hks.map(k => [k, hl(k)]), S2.mh)}</label>`); wire2(bar);
    const ms = Array.isArray(T?.models) ? T.models.filter(x => x && x.id !== 'M0') : [];
    if (!T || T.status === 'insufficient' || !ms.length) { cvh.innerHTML = '<div class="vbt-na">Chưa đủ nhãn để so sánh mô hình với mức nền cho mục tiêu và kỳ hạn này</div>'; return; }
    const val = x => fin(x.delta_brier?.mean) && x.status !== 'insufficient' ? x.delta_brier.mean : null;
    const lab = x => `${x.label || x.id}${fin(x.n_test) ? ' (n=' + nf(x.n_test, 0) + ')' : ''}${val(x) == null ? ' · chưa đủ nhãn' : ''}`;
    const whisk = {id: 'vbtWh', afterDatasetsDraw(ch) { const {ctx, scales: {x}} = ch, mt = ch.getDatasetMeta(0); ctx.save(); ctx.strokeStyle = c.ink; ctx.lineWidth = 1.3;
      mt.data.forEach((bar, i) => { const ci = ms[i].delta_brier?.ci95; if (val(ms[i]) == null || !Array.isArray(ci) || !fin(ci[0]) || !fin(ci[1])) return; const y = bar.y, a = x.getPixelForValue(ci[0]), z = x.getPixelForValue(ci[1]); ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(z, y); ctx.moveTo(a, y - 4); ctx.lineTo(a, y + 4); ctx.moveTo(z, y - 4); ctx.lineTo(z, y + 4); ctx.stroke(); }); ctx.restore(); }};
    const xv = ms.flatMap(q => val(q) == null ? [] : [q.delta_brier.mean, ...(Array.isArray(q.delta_brier.ci95) ? q.delta_brier.ci95.filter(fin) : [])]).concat(0), xlo = Math.min(...xv), xhi = Math.max(...xv), xpad = (xhi - xlo) * .08 || .001, xr = [xlo - xpad, xhi + xpad];
    cvh.innerHTML = `<div class="vbt-cv" style="height:${Math.max(170, 56 + ms.length * 40)}px"><canvas role="img"></canvas></div>`;
    const ch = new Chart(cvh.querySelector('canvas'), {type: 'bar', data: {labels: ms.map(lab), datasets: [{label: 'Δ Brier = M0 − mô hình', data: ms.map(val), backgroundColor: alpha(c.gray, .75), borderRadius: 3, barThickness: 18}]}, plugins: [whisk],
      options: baseOpts({indexAxis: 'y', interaction: {mode: 'nearest', intersect: false, axis: 'y'}, plugins: {legend: {display: false}, tooltip: {callbacks: {title: x => ms[x[0].dataIndex].label || ms[x[0].dataIndex].id, label: x => { const d = ms[x.dataIndex].delta_brier || {}, ci = Array.isArray(d.ci95) && fin(d.ci95[0]) ? ` (CI ${nf(d.ci95[0], 4)}…${nf(d.ci95[1], 4)})` : ''; return val(ms[x.dataIndex]) == null ? ' chưa đủ nhãn' : ` Δ Brier ${nf(d.mean, 4)}${ci}`; },
        afterBody: x => { const q = ms[x[0].dataIndex]; return [`Brier ${nf(q.brier, 4)}${fin(q.logloss) ? ' · log loss ' + nf(q.logloss, 4) : ''}`, fin(q.n_test) ? `n test = ${nf(q.n_test, 0)}` : '', Array.isArray(q.features) && q.features.length ? 'Biến: ' + q.features.join(', ') : '', ...(Array.isArray(q.calibration) ? q.calibration.slice(0, 5).filter(b => fin(b.pred) && fin(b.obs)).map(b => `Nhóm ${b.bin ?? ''}: dự báo ${nf(P(b.pred), 0)}% · thực tế ${nf(P(b.obs), 0)}% (n=${fin(b.n) ? nf(b.n, 0) : 'N/A'})`) : [])].filter(Boolean); }}}},
        scales: {x: {...axis({title: 'Δ Brier = M0 − mô hình (dương = tốt hơn M0)'}), min: xr[0], max: xr[1], grid: {color: cx => cx.tick && cx.tick.value === 0 ? c.ink : c.grid}, ticks: {color: c.mut, callback: v => nf(v, 3)}}, y: {...axis(), grid: {display: false}, ticks: {color: c.mut, font: {size: 11}, autoSkip: false}}}})});
    ch.canvas.setAttribute('aria-label', 'Chênh lệch Brier của từng mô hình so với M0'); charts2.push(ch);
    cvh.insertAdjacentHTML('beforeend', `<div class="vbt-leg"><span class="vbt-chip warn">Thăm dò, không xác nhận</span><span>Hiện cả mô hình thua M0 · thanh sai số = CI 95% bootstrap theo khối (2h tháng) · nhãn vượt trội = giá ngành so VN-Index (cùng cơ sở giá) · M0 là base rate chỉ từ train · hiệu chỉnh xem trong tooltip</span></div>`);
  }

  // ---------- Thử nghiệm quy tắc (D.policy) ----------
  function policy2(parent) {
    const Pl = D.policy; if (!Pl || typeof Pl !== 'object') return;
    const sm = Pl.summary || {}, n = fin(sm.n) ? sm.n : Array.isArray(Pl.episodes) ? Pl.episodes.length : null; if (!fin(n) && !Object.keys(sm).length) return;
    const m0 = card(parent, {id: 'v2-policy', cls: 'vbt-wide', title: 'Thử nghiệm quy tắc RS cao và định giá thấp, giữ 6 tháng', how: '', src: 'engine vbt; mỗi đợt tín hiệu một lần, lợi suất net sau phí', rel: null});
    const pd = d => fin(sm.p_down?.[d]) ? sm.p_down[d] : sm['p_down' + d], ex = v => fin(v) ? pf(R(v), 1) : 'N/A', pr = v => fin(v) ? pf(P(v), 0) : 'N/A';
    const tile = (l, v, s, t) => `<div class="vbt-kpi" title="${esc(t || '')}"><div class="l">${l}</div><div class="v${v === 'N/A' ? ' na' : ''}">${v}</div><div class="s">${s || ''}</div></div>`;
    const ci = Array.isArray(sm.ci95) && fin(sm.ci95[0]) && fin(sm.ci95[1]) ? `CI ${nf(R(sm.ci95[0]), 1)}…${nf(R(sm.ci95[1]), 1)}` : '';
    const cmp = (l, x) => { if (x == null) return ''; let t = ''; if (fin(x)) t = ex(x); else if (typeof x === 'object') { const v = ['diff', 'delta', 'mean_diff', 'mean_net_excess', 'mean_excess'].map(k => x[k]).find(fin), p = fin(x.p_rel) ? ` · p_rel ${pr(x.p_rel)}` : ''; if (fin(v)) t = 'Δ ' + ex(v) + p; else if (p) t = p.slice(3); } return t ? `<span class="vbt-chip gray">${l}: ${t}</span>` : ''; };
    const cmps = [cmp('so với mua vô điều kiện cùng ngành', Pl.vs_unconditional), cmp('so với rổ mọi ngành cùng quy tắc', Pl.vs_all_sectors), cmp('so với VN-Index', Pl.vs_vnindex)].join('');
    const df = Pl.definition ? (typeof Pl.definition === 'string' ? Pl.definition : Object.entries(Pl.definition).map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`).join(' · ')) : '';
    const dn = ['10', '15', '20'].filter(d => d !== '15' && fin(pd(d))).map(d => `d=${d}%: ${pr(pd(d))}`).join(' · ');
    m0.innerHTML = `<div class="vbt-chips2">${Pl.criteria_locked === false ? '<span class="vbt-chip warn" title="Ngưỡng δ, d, π_max chưa được người dùng chốt">Tiêu chí chưa khóa</span>' : ''}<span class="vbt-chip gray">Thăm dò hồi cứu</span>${cmps}</div>
      <div class="vbt-kpis vbt-k4">${tile('Số đợt tín hiệu', fin(n) ? nf(n, 0) : 'N/A', 'đã hoàn tất 6 tháng', 'Mỗi ngành một đợt; chưa mở đợt mới khi đợt cũ chưa kết thúc')}${tile('Net excess TB', ex(sm.mean_net_excess), `trung vị ${ex(sm.median)}${ci ? ' · ' + ci : ''}`, 'Lợi suất net ngành trừ VN-Index, điểm %')}${tile('p_rel', pr(sm.p_rel), 'xác suất hơn VN-Index sau phí')}${tile('p_abs', pr(sm.p_abs), 'xác suất lãi tuyệt đối sau phí')}
      ${tile('p_down 15%', pr(pd('15')), dn || 'MAE theo NAV', 'Xác suất đáy trong kỳ thấp hơn giá vào quá 15%')}${tile('Lời TB khi thắng', ex(sm.mean_win), '')}${tile('Lỗ TB khi thua', ex(sm.mean_loss), '')}</div>
      <div class="vbt-leg">${df ? `<span>Định nghĩa: ${esc(df)}</span>` : ''}<span>Kết quả hồi cứu, chưa phải kiểm chứng tiến tới</span></div>`;
  }

  let rsWatch = false;
  function watchRS() { if (rsWatch || window.VALUATION_RS) return; rsWatch = true; let t = 0; const iv = setInterval(() => { if (window.VALUATION_RS) { clearInterval(iv); if (sect.isConnected) renderV2(); } else if (++t > 24) clearInterval(iv); }, 500); }
  function renderV2() {
    watchRS();
    charts2.splice(0).forEach(ch => { try { ch.destroy(); } catch (e) { /* đã hủy */ } });
    const sc = window.scrollY; v2.innerHTML = ''; hidden2.length = 0; hideTip();
    if (!hasV2()) { v2.hidden = true; return; } v2.hidden = false;
    const ms = metricList(); if (!ms.includes(S2.metric)) S2.metric = ms.includes(CFG.primary_metric) ? CFG.primary_metric : ms.includes(evMetric()) ? evMetric() : ms[0] || null;
    const hs = hzList(); if (!hs.includes(S2.h)) S2.h = hs.includes(String(CFG.primary_horizon)) ? String(CFG.primary_horizon) : hs[0] || S2.h;
    if (!WIN.some(w => w[0] === S2.win)) S2.win = '60';
    v2.append(el('div', 'vbt-sec', 'Định giá, chu kỳ và kiểm định')); stripV2(v2);
    const k = el('div'); v2.append(k); kpis2(k);
    let r = rsOf() ? row2(v2) : null; if (r) { rsPanel(r); }
    r = row2(v2); hero(r);
    if (SER.dates?.length && S2.metric) { sec2(v2, 'Phản ứng lợi suất theo percentile'); r = row2(v2); ret2(r); sec2(v2, 'Theo vùng định giá'); r = row2(v2); zones2(r); }
    if (J5()) { sec2(v2, 'Định giá × chu kỳ'); r = row2(v2); heat2(r); }
    if (D.models2) { sec2(v2, 'Mô hình xác suất (thăm dò)'); r = row2(v2); models2(r); }
    if (D.policy) { sec2(v2, 'Thử nghiệm quy tắc'); r = row2(v2); policy2(r); }
    if (D.triggers?.event_paths) { sec2(v2, 'Event study trigger'); r = row2(v2); trig2(r); }
    if (D.strategy?.series) { sec2(v2, 'Strategy validation'); r = row2(v2); strat2(r); }
    v2.querySelectorAll('.vbt-row').forEach(rw => { if (!rw.children.length) { const pv = rw.previousElementSibling; if (pv?.classList.contains('vbt-sec')) pv.remove(); rw.remove(); } });
    if (hidden2.length) v2.append(el('details', 'vbt-dq', `<summary>Chưa có dữ liệu cho ${hidden2.length} mục</summary><ul>${hidden2.map(h => `<li><b>${esc(h.t)}</b>: ${esc(h.m)}</li>`).join('')}</ul>`));
    window.scrollTo(0, sc); window.FinShareImage?.scan?.(v2);
  }

  // ---------- render ----------
  const factors = () => { const f = DQ.factors; const arr = Array.isArray(f) ? f : f && typeof f === 'object' ? Object.entries(f).map(([k, v]) => ({id: k, ...(typeof v === 'object' ? v : {note: v})})) : []; return arr.map(x => typeof x === 'string' ? x : [x.id || x.name, x.note || x.description || x.text || x.limit].filter(Boolean).join(': ')).filter(Boolean); };
  // Cảnh báo P/E thấp nhưng LNST TTM có thể đang cao hơn mức chuẩn hóa (số từ snapshot, không nhập tay): P/E chuẩn hóa = LNST bình quân nhiều năm.
  const peNormWarn = () => { const bm = SNAP.by_metric?.pe_norm, pe = SNAP.pe, pp = Q(SNAP.pe_pct);
    if (!bm || !fin(bm.v) || !fin(pe) || !(pe > 0) || !fin(pp) || pp > 20 || bm.v < pe * 1.2) return '';
    return `P/E ${nf(pe, 1)}x đang ở P${nf(pp, 0)} nhưng P/E chuẩn hóa là ${nf(bm.v, 1)}x${fin(bm.pct) ? ' (P' + nf(Q(bm.pct), 0) + ')' : ''}: LNST 12 tháng gần nhất có thể cao hơn mức bình quân nhiều năm, nên P/E thấp chưa chắc là rẻ. Xem chỉ số P/E chuẩn hóa ở chart bên dưới.`; };
  function renderTop() {
    const pc = DQ.pit_check?.conclusion;
    const dq = [...(DQ.missing_fields || []).map(x => 'Thiếu: ' + x), ...(DQ.engine_warnings || []), pc && 'Kiểm tra điểm-thời-gian: ' + pc, DQ.survivorship && 'Thiên lệch sống sót: ' + DQ.survivorship, (() => { const sv = svOf(); return sv && sv.flag ? 'Kiểm tra sống sót (mức ' + (SVL[sv.flag] || sv.flag) + '): ' + (sv.note || '') + (Array.isArray(sv.known_gaps) && sv.known_gaps.length ? ' Mã đã hủy niêm yết chưa có trong rổ: ' + sv.known_gaps.map(g => g.ticker).join(', ') + '.' : '') : null; })(), DQ.pit_method && 'Điểm-thời-gian: ' + DQ.pit_method, ...(DQ.notes || []), ...factors(), ...(Array.isArray(CFG.universe_notes) ? CFG.universe_notes.filter(x => typeof x === 'string') : [])].filter(Boolean);
    const basket = CFG.basket_note || 'rổ = danh sách mã hiện tại (có thiên lệch sống sót)';
    const pw = peNormWarn();
    notes.innerHTML = (pw ? `<div class="vbt-note warn">${esc(pw)}</div>` : '') + `<details class="vbt-dq vbt-info"><summary>Dữ liệu đến ${esc(dmy(D.asof))} · ${esc(basket)} · ${dq.length} lưu ý về dữ liệu <span class="vbt-more">(bấm để mở)</span></summary><p>Định giá P/E, P/B gộp theo tổng vốn hóa và tổng lợi nhuận/vốn chủ, không lấy trung bình cộng.</p><ul>${dq.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>`;
  }
  let lastHas = null;
  function render() {
    const h2 = hasV2(); if (h2 !== lastHas) { lastHas = h2; legacy.open = !h2; legacy.classList.toggle('plain', !h2); }
    renderTop(); renderV2(); renderLegacy();
  }
  function renderLegacy() {
    if (!legacy.open) return;
    charts.splice(0).forEach(ch => { try { ch.destroy(); } catch (e) { /* đã hủy */ } });
    const sc = window.scrollY; body.innerHTML = ''; hideTip();
    hidden.length = 0;
    const ns = [];
    if (peRef && !S.combo && S.val === 'pb') ns.push(`<div class="vbt-note">Mặc định P/B: ${esc(PB_FIRST[key] || 'P/E một kỳ không đại diện cho ngành này.')} P/E vẫn xem được, chỉ để tham khảo.</div>`);
    if (S.combo) ns.push('<div class="vbt-note">Chế độ Kết hợp: các chart theo bucket dùng P/E; ma trận P/E × P/B ở mục 7 là phần kết hợp hai chỉ số.</div>');
    if (S.oos) ns.push('<div class="vbt-note warn">Chế độ Ngoài mẫu: các mục 3–8 là thống kê toàn mẫu (có thể nhìn trước), nên độ tin cậy không vượt mức Gợi ý; kiểm định ngoài mẫu thật nằm ở mục 9.</div>');
    notes2.innerHTML = ns.join('');
    const V2M = hasV2(), sec = t => body.append(el('div', 'vbt-sec', V2M ? t.replace(/^\d+ · /, '') : t));
    const row = () => { const r = el('div', 'vbt-row'); body.append(r); return r; };
    const k = el('div'); body.append(k); kpis(k);
    sec('2 · Định giá đang ở vùng nào'); let r = row(); regime(r, 'pe'); regime(r, 'pb');
    sec('3 · Xác suất theo vùng định giá'); r = row(); bucket(r);
    sec('4 · Kỳ hạn và vùng định giá'); r = row(); heat(r); scatter(r);
    sec('6 · Rủi ro điều chỉnh'); r = row(); correction(r);
    sec('7 · P/E và P/B cùng lúc'); r = row(); joint(r); eventStudy(r);
    sec('9 · Kiểm định ngoài mẫu'); r = row(); r.dataset.vbt = 'oos'; oos(r);
    if (D.fundamental) { sec('10 · Nền tảng cơ bản'); r = row(); fundamental(r); }
    body.querySelectorAll('.vbt-row').forEach(rw => { if (!rw.children.length) { const pv = rw.previousElementSibling; if (pv?.classList.contains('vbt-sec')) pv.remove(); rw.remove(); } });
    if (hidden.length) body.append(el('details', 'vbt-dq', `<summary>Chưa có dữ liệu cho ${hidden.length} mục</summary><ul>${hidden.map(h => `<li><b>${esc(h.t)}</b>: ${h.m}</li>`).join('')}</ul>`));
    window.scrollTo(0, sc);
    window.FinShareImage?.scan?.(sect);
  }
  new MutationObserver(() => { clearTimeout(build.t); build.t = setTimeout(() => { if (sect.isConnected) render(); }, 60); }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  legacy.addEventListener('toggle', () => { if (legacy.open) renderLegacy(); });
  (host.parentNode && host.parentNode.querySelector(':scope > .pv-wrap, :scope > .of-wide') || host).before(sect); press(); render();
  return true;
}

const mount = () => { const h = document.querySelector('.ov3') || (window.RE_FIN && document.querySelector('#of-mt14-valuation .pv-wrap')); if (!h || document.querySelector('.vbt')) return !!document.querySelector('.vbt'); return build(h); };
const mo = new MutationObserver(() => { if (mount()) mo.disconnect(); });
mo.observe(document.documentElement, {childList: true, subtree: true});
if (document.readyState === 'complete') mount(); else window.addEventListener('load', mount);
})();
