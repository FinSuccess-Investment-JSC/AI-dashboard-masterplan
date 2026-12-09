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
    <div class="vbt-ctl">${Dw ? seg('src', 'Nguồn', [['base', `Rổ dashboard (${esc(srcName(Db))}, từ ${esc(t0(Db).slice(0, 4))})`], ['wi', `${esc(/^Ngành/i.test(Dw.label || '') ? Dw.label : 'Ngành ' + (Dw.label || ''))} (${esc(srcName(Dw))}, từ ${esc(t0(Dw).slice(0, 4))})`]]) : ''}${seg('val', 'Định giá', [['pe', peRef ? 'P/E <small>tham khảo</small>' : 'P/E', peRef ? 'P/E một kỳ không đại diện cho ngành này' : ''], ['pb', 'P/B'], ['combo', 'Kết hợp']])}
      ${seg('h', 'Kỳ hạn', HZ.map(([k, t]) => [k, t]))}${seg('win', 'Cửa sổ', WIN.map(([k, t]) => [k, t]))}
      ${seg('rel', 'Lợi suất', [['abs', 'Tuyệt đối'], ['rel', 'So VN-Index']])}${seg('basket', 'Rổ', [['full', 'Toàn ngành'], ['liquid', 'Đủ thanh khoản']])}
      ${seg('mode', 'Chế độ', [['hist', 'Lịch sử'], ['oos', 'Ngoài mẫu']])}${seg('thr', 'Ngưỡng giảm', THR.map(t => [t, t + '%']))}</div>
    <div class="vbt-notes"></div><div class="vbt-body"></div>`;
  const body = sect.querySelector('.vbt-body'), notes = sect.querySelector('.vbt-notes');
  const press = () => {
    const cur = {src: srcSel, val: S.combo ? 'combo' : S.val, h: S.h, win: S.win, rel: S.rel ? 'rel' : 'abs', basket: S.basket, mode: S.oos ? 'oos' : 'hist', thr: S.thr};
    sect.querySelectorAll('.vbt-seg').forEach(g => g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(cur[g.dataset.role] === b.dataset.v))));
    const peBtn = sect.querySelector('.vbt-seg[data-role="val"] button[data-v="pe"]');
    if (peBtn) { peBtn.innerHTML = peRef ? 'P/E <small>tham khảo</small>' : 'P/E'; peBtn.title = peRef ? 'P/E một kỳ không đại diện cho ngành này' : ''; }
  };
  sect.querySelectorAll('.vbt-seg').forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v, r = g.dataset.role;
    if (r === 'src') { srcSel = v; setD(); calcU(); defPB = defPB0(); peRef = defPB; S.val = valDef(); S.combo = false; S.ev = null; } else if (r === 'val') { S.combo = v === 'combo'; if (!S.combo) S.val = v; } else if (r === 'rel') S.rel = v === 'rel'; else if (r === 'mode') S.oos = v === 'oos'; else S[r] = v;
    press(); render(); if (r === 'mode' && S.oos) sect.querySelector('[data-vbt="oos"]')?.scrollIntoView({behavior: 'smooth', block: 'start'});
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
    c.innerHTML = `<div class="chart-title">${title}</div><p class="vbt-how"><b>Cách đọc:</b> ${how}</p><div class="vbt-main"></div>
      <div class="vbt-src">${rel ? badge(rel) : ''}</div><div class="pw-src">Nguồn: ${esc(String(src).replace(/WiData\/VNDirect/g, SRCN()))}</div>`;
    parent.append(c); const main = c.querySelector('.vbt-main'); main.dataset.h = h; return main;
  }
  const hidden = [];
  function na(main, msg, keep) { const c = !keep && main.closest('.vbt-card'); if (c) { hidden.push({t: c.querySelector('.chart-title')?.textContent || '', m: msg}); c.remove(); } else main.innerHTML = `<div class="vbt-na">${msg}</div>`; }
  function cv(main, cls = '') { main.innerHTML = `<div class="vbt-cv ${cls}"><canvas role="img"></canvas></div>`; return main.querySelector('canvas'); }
  function mk(main, cfg, cls) { const cn = cv(main, cls); const ch = new Chart(cn, cfg); charts.push(ch); cn.setAttribute('aria-label', cfg.__label || 'Biểu đồ'); return ch; }
  function gridCard(main, inner) { main.innerHTML = inner + '<svg class="chart" width="0" height="0" aria-hidden="true" style="position:absolute"></svg>'; }
  const baseOpts = (extra = {}) => ({responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false}, ...extra});
  const axis = (o = {}) => ({grid: {color: C().grid}, ticks: {color: C().mut, font: {size: 11}, ...(o.ticks || {})}, border: {display: false}, ...o, ...(o.title ? {title: {display: true, text: o.title, color: C().mut, font: {size: 11}}} : {})});
  const legendOpts = {display: true, position: 'bottom', labels: {color: C().mut, boxWidth: 12, boxHeight: 3, font: {size: 11}, usePointStyle: false}};

  // plugin nền vùng theo thời gian
  const zonePlugin = zone => ({id: 'vbtZone', beforeDatasetsDraw(ch) {
    const {ctx, chartArea: a, scales: {x}} = ch; if (!a || !zone) return; const c = C();
    const col = {fav: alpha(c.fav, .16), risk: alpha(c.risk, .15), neutral: alpha(c.gray, .09), unval: alpha(c.gray, .03)};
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
      ${tile('Vùng hiện tại', r ? esc(r.b) : 'N/A', r ? `n = ${nf(r.n, 0)} · ${r.ep != null ? nf(r.ep, 0) + ' đợt' : ''}` : 'thiếu bucket' , 'Bucket percentile của định giá hiện tại')}
      ${tile(`Win rate ${HZ.find(x => x[0] === S.h)[1]}`, thin ? 'N/A' : pf(P(winV)), thin ? thinSub(pf(P(winV))) + (fin(baseV) ? ' · nền ' + pf(P(baseV)) : '') : `${fin(baseV) ? 'nền ' + pf(P(baseV)) : 'nền N/A'} · ${S.rel ? 'so VN-Index' : 'lãi > 0'}${r && fin(r.n) ? ' · n=' + nf(r.n, 0) : ''}`, `Xác suất lợi suất ${unitTxt()} > 0 khi ở vùng này (${ci(r ? (S.rel ? r.lift_rel_ci : r.lift_ci) : isDef ? s.win6_ci : null)}${r ? '; CI là của chênh lệch so nền' : ''}). Nền = xác suất vô điều kiện cùng cửa sổ.${why}`)}
      ${tile(`Median ${HZ.find(x => x[0] === S.h)[1]}`, !thin && fin(mdV) ? pf(R(mdV), 1) : 'N/A', thin ? thinSub(fin(mdV) ? pf(R(mdV), 1) : '') : Array.isArray(mdCi) && fin(mdCi[0]) ? `CI ${nf(R(mdCi[0]), 1)}…${nf(R(mdCi[1]), 1)}%` : 'CI N/A', 'Trung vị lợi suất ' + unitTxt() + ' từ phiên cuối tháng t tới t+h')}
      ${tile(`Giảm > ${th}% sau vào`, thin ? 'N/A' : pf(P(cv)), thin ? thinSub(fin(cv) ? pf(P(cv)) : '') + (fin(cb) ? ' · nền ' + pf(P(cb)) : '') : fin(cb) ? 'nền ' + pf(P(cb)) : 'nền N/A', `Xác suất tụt hơn ${th}% so với giá vào trong ${HZ.find(x => x[0] === S.h)[1]}`)}
      ${tile('Độ tin cậy', REL[rel], 'theo n, episode, CI và ngoài mẫu', 'Tiêu chí đăng ký trước: win ≥ 65% và lift ≥ 10 đ.p., median > 0, CI sau Holm không chứa 0, ngoài mẫu cùng chiều')}</div>`;
  }

  // ---------- Row 2: regime ----------
  function regime(parent, val) {
    const dates = SER.dates || [], ser = SER[val] || [], r = rollOf(val), zone = SER.zone?.[val] || [], kw = SER.known_win6?.[val] || [], fw = SER.fwd?.[S.h] || [], fx = SER.fwd_ex?.[S.h] || [];
    const m = card(parent, {id: 'regime-' + val, title: `${VALN[val]} đang ở vùng nào so với lịch sử?`, how: 'Đường là định giá; nét đứt là trung vị cửa sổ; dải là P10–P90. Nền xanh: vùng rẻ đã kiểm chứng, đỏ: vùng đắt/rủi ro, xám: trung tính, nhạt: chưa kiểm chứng được.', src: 'WiData/VNDirect, tính theo dữ liệu đến từng ngày (không nhìn trước)', rel: cap(relOf(curRow(val)))});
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
          afterBody: x => { const i = x[0].dataIndex, z = zone[i], zt = {fav: 'Vùng rẻ (đã kiểm chứng)', risk: 'Vùng đắt/rủi ro', neutral: 'Trung tính', unval: 'Chưa kiểm chứng'}[z] || 'N/A';
            const out = [`Percentile: ${fin(r?.pct?.[i]) ? 'P' + nf(Q(r.pct[i]), 0) : 'N/A'}`, `Vùng: ${zt}`, `Win rate 6T đã biết: ${fin(kw[i]) ? pf(P(kw[i])) : 'N/A'}`];
            const f = (S.rel ? fx : fw)[i]; out.push(`Lợi suất ${HZ.find(q => q[0] === S.h)[1]} sau đó: ${fin(f) ? pf(R(f), 1) : 'chưa hoàn tất'}`); return out; }}}},
        scales: {x: {...axis(), grid: {display: false}, ticks: {color: c.mut, maxTicksLimit: SM ? 4 : 8, maxRotation: 0, callback(v) { return my(this.getLabelForValue(v)); }}}, y: {...axis({beginAtZero: false}), ticks: {color: c.mut, callback: v => nf(v, val === 'pb' ? 1 : 0) + 'x'}}}}),
      plugins: [zonePlugin(zone)]});
    m.insertAdjacentHTML('beforeend', `<div class="vbt-leg"><span><i style="background:${alpha(c.fav, .4)}"></i>Rẻ (đã kiểm chứng)</span><span><i style="background:${alpha(c.risk, .4)}"></i>Đắt/rủi ro</span><span><i style="background:${alpha(c.gray, .25)}"></i>Trung tính</span></div>`);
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
        afterBody: x => { const r = rs[x[0].dataIndex]; return [`n = ${nf(r.n, 0)} quan sát, ${r.ep != null ? nf(r.ep, 0) : 'N/A'} đợt`, `Lift so nền: ${fin(lift(r)) ? nf(P(lift(r)), 1) + ' đ.p.' : 'N/A'}`, `Giảm > ${S.thr}%: ${pf(P(D.correction?.[val]?.[S.h]?.rows?.find(q => q.b === r.b)?.entry?.[S.thr]))}`, 'Độ tin cậy: ' + REL[cap(relOf(r))]]; }}}},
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
      ec.innerHTML = '<div class="vbt-cv"><canvas role="img" aria-label="Lợi suất tích lũy sau khi vào vùng"></canvas></div>'; const ch = new Chart(ec.querySelector('canvas'), {type: 'line', data: {labels: e.t, datasets: ds}, options: baseOpts({plugins: {legend: {...legendOpts, labels: {...legendOpts.labels, filter: i => !String(i.text).startsWith('_')}}, tooltip: {filter: x => !String(x.dataset.label).startsWith('_'), callbacks: {title: x => `Tháng thứ ${x[0].label}`, label: x => ` ${x.dataset.label}: ${nf(x.parsed.y, 1)}%`, afterBody: () => [`Số đợt: ${nf(e.n_ep, 0)}`]}}}, scales: {x: {...axis({title: 'Tháng sau khi vào vùng'}), grid: {display: false}}, y: {...axis({title: 'Lợi suất tích lũy (%)'}), ticks: {color: c.mut, callback: v => nf(v, 0)}}}})}); charts.push(ch); };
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
    const KS = [['cagr', 'CAGR'], ['vol', 'Biến động'], ['sharpe', 'Sharpe'], ['sortino', 'Sortino'], ['mdd', 'Sụt tối đa'], ['turnover', 'Vòng quay'], ['cost_bps', 'Phí']];
    if (!(ms && (ms.invested > 0 || ms.turnover > 0))) na(m4, 'chiến lược chưa có giao dịch ngoài mẫu'); else gridCard(m4, `<table class="vbt-tbl"><thead><tr><th></th><th>Chiến lược</th><th>Mua giữ</th><th>VN-Index</th></tr></thead><tbody>${KS.map(([k, t]) => `<tr><td>${t}</td>${['strat', 'bh', 'vni'].map(g => `<td>${f(k, M[g]?.[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
    const mo = O.model;
    if (mo && mo.show && Array.isArray(mo.calib) && mo.calib.length) {
      const m5 = card(parent, {...base, id: 'oos-cal', title: 'Xác suất mô hình dự báo có khớp tần suất thực tế không?', how: 'Chấm gần đường chéo là mô hình hiệu chỉnh tốt. Chỉ hiện khi mô hình tốt hơn mức nền ngoài mẫu.'});
      const pts = mo.calib.filter(r => fin(r[0]) && fin(r[1])).map(r => ({x: P(r[0]), y: P(r[1]), n: r[2]}));
      mk(m5, {type: 'scatter', __label: 'Hiệu chỉnh xác suất', data: {datasets: [{label: 'Mô hình', data: pts, backgroundColor: c.navy, pointRadius: pts.map(p => 4 + Math.min(8, Math.sqrt(p.n || 1) / 2))}, {type: 'line', label: 'Lý tưởng', data: [{x: 0, y: 0}, {x: 100, y: 100}], borderColor: c.gray, borderDash: [5, 4], pointRadius: 0}]},
        options: baseOpts({interaction: {mode: 'nearest', intersect: true}, plugins: {legend: legendOpts, tooltip: {callbacks: {label: x => ` dự báo ${nf(x.raw.x, 0)}% → thực tế ${nf(x.raw.y, 0)}%${x.raw.n ? ` (n=${nf(x.raw.n, 0)})` : ''}`}}}, scales: {x: {...axis({title: 'Xác suất dự báo (%)', min: 0, max: 100}), ticks: {color: c.mut}}, y: {...axis({title: 'Tần suất thực tế (%)', min: 0, max: 100}), ticks: {color: c.mut}}}})});
    } else if (mo && mo.show === false) parent.append(el('div', 'vbt-note vbt-wide', 'Mô hình xác suất (logistic) không tốt hơn mức nền ngoài mẫu nên không hiển thị đường hiệu chỉnh.'));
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

  // ---------- render ----------
  function render() {
    charts.splice(0).forEach(ch => { try { ch.destroy(); } catch (e) { /* đã hủy */ } });
    const sc = window.scrollY; body.innerHTML = ''; hideTip();
    hidden.length = 0;
    const ns = [];
    if (peRef && !S.combo && S.val === 'pb') ns.push(`<div class="vbt-note">Mặc định P/B: ${esc(PB_FIRST[key] || 'P/E một kỳ không đại diện cho ngành này.')} P/E vẫn xem được, chỉ để tham khảo.</div>`);
    if (S.combo) ns.push('<div class="vbt-note">Chế độ Kết hợp: các chart theo bucket dùng P/E; ma trận P/E × P/B ở mục 7 là phần kết hợp hai chỉ số.</div>');
    if (S.oos) ns.push('<div class="vbt-note warn">Chế độ Ngoài mẫu: các mục 3–8 là thống kê toàn mẫu (có thể nhìn trước), nên độ tin cậy không vượt mức Gợi ý; kiểm định ngoài mẫu thật nằm ở mục 9.</div>');
    const pc = DQ.pit_check?.conclusion;
    const dq = [...(DQ.missing_fields || []).map(x => 'Thiếu: ' + x), ...(DQ.engine_warnings || []), pc && 'Kiểm tra điểm-thời-gian: ' + pc, DQ.survivorship && 'Thiên lệch sống sót: ' + DQ.survivorship, DQ.pit_method && 'Điểm-thời-gian: ' + DQ.pit_method, ...(DQ.notes || [])].filter(Boolean);
    const basket = CFG.basket_note || 'rổ = danh sách mã hiện tại (có thiên lệch sống sót)';
    notes.innerHTML = `<details class="vbt-dq vbt-info"><summary>Dữ liệu đến ${esc(dmy(D.asof))} · ${esc(basket)} · ${dq.length} lưu ý về dữ liệu <span class="vbt-more">(bấm để mở)</span></summary><p>Định giá P/E, P/B gộp theo tổng vốn hóa và tổng lợi nhuận/vốn chủ, không lấy trung bình cộng.</p><ul>${dq.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>` + ns.join('');
    const sec = t => body.append(el('div', 'vbt-sec', t));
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
  host.after(sect); press(); render();
  return true;
}

const mount = () => { const h = document.querySelector('.ov3'); if (!h || document.querySelector('.vbt')) return !!document.querySelector('.vbt'); return build(h); };
const mo = new MutationObserver(() => { if (mount()) mo.disconnect(); });
mo.observe(document.documentElement, {childList: true, subtree: true});
if (document.readyState === 'complete') mount(); else window.addEventListener('load', mount);
})();
