/* Dầu khí · Tài chính ngành › 02 Doanh nghiệp niêm yết · khối "Đối đầu" (30/11/2026, người dùng: tab 01 so theo khâu,
   tab 02 phải so từng mã với từng mã để chọn cổ phiếu — ví dụ ai có khách trả trước cao hơn so quy mô, biên gộp ai hơn).
   Số từ window.OIL_FIN qua IndustryFin (TTM cho số phát sinh, cuối quý cho số dư, bình quân đầu–cuối cho ROE/ROCE);
   P/E, P/B và trung vị 5 năm từ window.COMPANY_VALUATION. Chỉ tiêu theo mô hình kinh doanh của khâu (cùng khâu mới dùng
   bộ riêng), mọi hàng đã chia cho quy mô. Ô tốt hơn tô xanh theo chiều của hàng; hàng không có chiều (CAPEX/khấu hao…) không tô.
   Không có ô diễn giải; bấm hàng để xem xu hướng của đúng chỉ tiêu đó cho các mã đang chọn. Gắn vào #of-mt14-listed, trên chart xu hướng. */
(() => {
'use strict';
const fin = v => typeof v === 'number' && Number.isFinite(v);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const qL = p => `Q${p.slice(-1)}/${p.slice(0, 4)}`;
const COL = ['#1D2678', '#c98a00', '#2a9fa3', '#861C52'];
const MAX = 4, HIST = 20;  // trung vị 5 năm = 20 quý gần nhất

// Hàng so sánh: num/den = danh sách khoản mục cộng lại (kể cả dẫn xuất của IndustryFin); mode q | ttm; avg = mẫu số bình quân;
// dir: up = cao hơn tốt hơn, down = thấp hơn tốt hơn, null = chỉ mô tả. scale 100 → %, 365 → ngày.
const R = {
  gm:     {t: 'Biên gộp', u: '%', num: ['gross'], den: ['revenue'], mode: 'ttm', scale: 100, dir: 'up'},
  ebitdam:{t: 'Biên EBITDA', u: '%', num: ['ebitda'], den: ['revenue'], mode: 'ttm', scale: 100, dir: 'up'},
  nm:     {t: 'Biên ròng', u: '%', num: ['npat_parent'], den: ['revenue'], mode: 'ttm', scale: 100, dir: 'up'},
  roe:    {t: 'ROE', u: '%', num: ['npat_parent'], den: ['equity'], mode: 'ttm', avg: true, scale: 100, dir: 'up'},
  roce:   {t: 'ROCE (LNTT + lãi vay / vốn chủ + nợ vay)', u: '%', num: ['pbt', 'interest'], den: ['equity', 'debt'], mode: 'ttm', avg: true, scale: 100, dir: 'up'},
  adv:    {t: 'Khách trả trước / doanh thu', u: '%', num: ['adv_customers'], den: ['revenue'], mode: 'ttm', scale: 100, dir: 'up', stockNum: true,
           note: 'người mua trả tiền trước ngắn hạn cuối quý ÷ doanh thu 4 quý: tiền đã nhận trên backlog'},
  dso:    {t: 'Ngày phải thu', u: 'ngày', num: ['receivables'], den: ['revenue'], mode: 'ttm', scale: 365, dir: 'down', stockNum: true},
  dio:    {t: 'Ngày tồn kho', u: 'ngày', num: ['inventory'], den: ['cogs'], mode: 'ttm', scale: 365, dir: 'down', stockNum: true},
  turn:   {t: 'Doanh thu / tổng tài sản', u: 'lần', num: ['revenue'], den: ['total_assets'], mode: 'ttm', avg: true, scale: 1, dir: 'up'},
  capexda:{t: 'CAPEX / khấu hao', u: 'lần', num: ['capex'], den: ['da'], mode: 'ttm', scale: 1, dir: null, note: '> 1: đang mở rộng; < 1: đang thu hoạch tài sản cũ'},
  darev:  {t: 'Khấu hao / doanh thu', u: '%', num: ['da'], den: ['revenue'], mode: 'ttm', scale: 100, dir: null},
  othpbt: {t: 'Lợi nhuận khác / LNTT', u: '%', num: ['other'], den: ['pbt'], mode: 'ttm', scale: 100, dir: null, note: 'lãi bán tàu, thanh lý tài sản: không lặp lại'},
  fcf:    {t: 'FCF / doanh thu', u: '%', num: ['fcf'], den: ['revenue'], mode: 'ttm', scale: 100, dir: 'up'},
  ndebitda:{t: 'Nợ vay ròng / EBITDA', u: 'lần', num: ['net_debt'], den: ['ebitda'], mode: 'ttm', scale: 1, dir: 'down', stockNum: true, note: 'âm = tiền nhiều hơn nợ'},
  nde:    {t: 'Nợ vay ròng / vốn chủ', u: '%', num: ['net_debt'], den: ['equity'], mode: 'q', scale: 100, dir: 'down', note: 'âm = tiền nhiều hơn nợ'},
  cashta: {t: 'Tiền & đầu tư ngắn hạn / tổng tài sản', u: '%', num: ['cash_all'], den: ['total_assets'], mode: 'q', scale: 100, dir: null},
  div:    {t: 'Cổ tức tiền / LNST', u: '%', num: ['dividends'], den: ['npat'], mode: 'ttm', scale: 100, dir: 'up', note: 'cổ tức đã trả 4 quý ÷ LNST 4 quý'},
  pe:     {t: 'P/E so trung vị 5 năm', u: 'lần', val: 'pe', dir: 'down', note: 'thấp hơn trung vị của chính mã = rẻ hơn lịch sử'},
  pb:     {t: 'P/B so trung vị 5 năm', u: 'lần', val: 'pb', dir: 'down'},
};
const COMMON = ['roe', 'roce', 'fcf', 'nde', 'div', 'pe', 'pb'];
const BY_GROUP = {
  upstream: ['gm', 'adv', 'dso', 'capexda', 'cashta'],
  gas: ['gm', 'nm', 'capexda', 'cashta'],
  shipping: ['ebitdam', 'darev', 'ndebitda', 'othpbt', 'capexda'],
  refining: ['gm', 'dio', 'cashta'],
  distribution: ['gm', 'dio', 'turn', 'cashta'],
  other: ['gm', 'dso', 'dio', 'ndebitda'],
};
const PRESETS = [['PVS', 'PVD'], ['PVS', 'PVD', 'PVB'], ['GAS', 'CNG'], ['PVT', 'PVP'], ['PLX', 'OIL'], ['PLC', 'PET'], ['GAS', 'BSR', 'PLX', 'PVS']];

function build(host) {
  const D = window.OIL_FIN; if (!D || !window.IndustryFin || host.querySelector('.h2h')) return;
  const E = IndustryFin.create(D), P = D.periods, n = P.length, V = window.COMPANY_VALUATION?.companies || {};
  const GL = Object.fromEntries(D.groups.map(g => [g.id, g.label])), groupOf = E.groupOf;
  const sum = (ms, t, mode, avg) => { const ss = ms.map(m => E.per(m, [t], mode, avg)[t] || []); return P.map((_, i) => { const v = ss.map(s => s[i]); return v.every(fin) ? v.reduce((a, b) => a + b, 0) : null; }); };
  const cache = {};
  const series = (k, t) => { const key = k + ':' + t; if (cache[key]) return cache[key]; const r = R[k]; let out;
    if (r.val) out = P.map(() => null);
    else { const a = sum(r.num, t, r.stockNum ? 'q' : r.mode, false), b = sum(r.den, t, r.mode, r.avg); out = P.map((_, i) => fin(a[i]) && fin(b[i]) && b[i] ? a[i] / b[i] * r.scale : null); }
    return cache[key] = out; };
  const latest = (k, t) => { const r = R[k]; if (r.val) { const q = V[t]; return q && fin(q[r.val]) ? q[r.val] : null; } const s = series(k, t); for (let i = n - 1; i >= n - 2 && i >= 0; i--) if (fin(s[i])) return s[i]; return null; };
  const median = (k, t) => { const r = R[k]; if (r.val) { const m = V[t]?.median5?.[r.val]; return fin(m) ? m : null; } return E.quantile(series(k, t).slice(-HIST), .5); };

  const card = el('div', 'card of-wide h2h'); card.dataset.blockId = 'dau-khi-h2h'; card.dataset.updateKind = 'derived'; card.dataset.cadence = 'quarterly';
  card.innerHTML = `<div class="chart-title">Đối đầu: so từng mã để chọn cổ phiếu</div>
    <div class="chart-sub">Chọn 2–${MAX} mã. Chỉ tiêu theo mô hình kinh doanh của khâu (cùng khâu mới có bộ riêng), mọi hàng đã chia cho quy mô · số 4 quý đến ${qL(P[n - 1])}, số dư cuối quý · trung vị ${HIST / 4} năm của chính mã in nhỏ · ô tốt hơn tô xanh theo chiều của hàng · bấm hàng để xem xu hướng.</div>
    <div class="h2h-ctl"><div class="h2h-presets"><span>Cặp gợi ý</span></div><div class="h2h-chips"><span>Hoặc chọn</span></div></div>
    <div class="h2h-note" hidden></div>
    <div class="tbl-wrap"><table class="compare-table h2h-tbl"><thead></thead><tbody></tbody></table></div>
    <div class="h2h-chart" hidden><div class="h2h-chart-h"></div><div class="h2h-svg"></div><div class="h2h-legend"></div></div>
    <div class="pw-src">Nguồn: <a href="${esc(D.url || 'https://api-finfo.vndirect.com.vn/v4/financial_statements')}" target="_blank" rel="noopener">BCTC hợp nhất quý (VNDirect finfo)</a> · P/E, P/B và trung vị 5 năm: VNDirect (ngày ${esc(Object.values(V)[0]?.date || '')}). Bộ số cùng tab 01; ROE, ROCE dùng mẫu số bình quân đầu–cuối 4 quý; chưa loại giao dịch mẹ – con khi so GAS với CNG, PVT với PVP, PLX với PLC.</div>`;
  const presets = card.querySelector('.h2h-presets'), chips = card.querySelector('.h2h-chips'), note = card.querySelector('.h2h-note');
  const thead = card.querySelector('thead'), tbody = card.querySelector('tbody'), chartBox = card.querySelector('.h2h-chart');
  const S = {sel: PRESETS[0].slice(), row: null};
  (() => { const q = new URL(location.href).searchParams.get('h2h'); const ts = (q || '').split(',').filter(t => E.tickers.includes(t)); if (ts.length >= 2) S.sel = ts.slice(0, MAX); })();

  PRESETS.forEach(ts => { const b = el('button', 'tabbtn', ts.join(' – ')); b.type = 'button'; b.dataset.ts = ts.join(','); b.addEventListener('click', () => { S.sel = ts.slice(); S.row = null; draw(); }); presets.append(b); });
  E.tickers.forEach(t => { const b = el('button', 'tabbtn h2h-tk', `${t}<small>${esc(GL[groupOf[t]] || '')}</small>`); b.type = 'button'; b.dataset.t = t;
    b.addEventListener('click', () => { const i = S.sel.indexOf(t); if (i >= 0) { if (S.sel.length <= 2) return; S.sel.splice(i, 1); } else { if (S.sel.length >= MAX) S.sel.shift(); S.sel.push(t); } S.row = null; draw(); }); chips.append(b); });

  function rowsFor(sel) { const gs = [...new Set(sel.map(t => groupOf[t]))]; const own = gs.length === 1 ? (BY_GROUP[gs[0]] || []) : []; return {gs, keys: [...own, ...COMMON.filter(k => !own.includes(k))]}; }
  function draw() {
    presets.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ts === S.sel.join(','))));
    chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(S.sel.includes(b.dataset.t))));
    const {gs, keys} = rowsFor(S.sel);
    note.hidden = gs.length === 1; note.textContent = gs.length === 1 ? '' : `Khác khâu (${gs.map(g => GL[g]).join(', ')}): chỉ so bộ chỉ tiêu chung; biên và vòng quay của khâu này không so được với khâu kia.`;
    thead.innerHTML = `<tr><th>Chỉ tiêu</th>${S.sel.map((t, i) => `<th class="n"><i style="background:${COL[i]}"></i>${t}<small>${esc(GL[groupOf[t]] || '')}</small></th>`).join('')}</tr>`;
    tbody.innerHTML = keys.map(k => { const r = R[k], vals = S.sel.map(t => latest(k, t)), meds = S.sel.map(t => median(k, t));
      const ok = vals.map((v, i) => fin(v) && !(r.val && !fin(meds[i])));
      let best = -1; if (r.dir) { const score = vals.map((v, i) => !ok[i] ? null : r.val ? v / meds[i] : v); const c = score.map((s, i) => fin(s) ? [s, i] : null).filter(Boolean); if (c.length >= 2) best = c.reduce((a, b) => (r.dir === 'up' ? b[0] > a[0] : b[0] < a[0]) ? b : a)[1]; }
      return `<tr data-k="${k}" class="${S.row === k ? 'on' : ''}${r.val ? ' h2h-val' : ''}" tabindex="0"><td><b>${esc(r.t)}</b><small>${esc(r.u)}${r.note ? ' · ' + esc(r.note) : ''}</small></td>${S.sel.map((t, i) => `<td class="n${best === i ? ' win' : ''}">${ok[i] ? `<b>${nf(vals[i], r.u === 'ngày' ? 0 : 1)}</b><small>${fin(meds[i]) ? 'trung vị ' + nf(meds[i], r.u === 'ngày' ? 0 : 1) : ''}</small>` : '<span class="h2h-na">—</span>'}</td>`).join('')}</tr>`; }).join('');
    tbody.querySelectorAll('tr').forEach(tr => { const go = () => { S.row = S.row === tr.dataset.k ? null : tr.dataset.k; draw(); }; tr.addEventListener('click', go); tr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
    chart();
    const u = new URL(location.href); if (location.hash === '#mt14') { u.searchParams.set('h2h', S.sel.join(',')); history.replaceState(null, '', u.pathname + u.search + u.hash); }
  }
  function chart() {
    const k = S.row, r = k && R[k]; if (!r || r.val) { chartBox.hidden = true; return; }
    chartBox.hidden = false; const from = Math.max(0, n - HIST), L = P.slice(from), ss = S.sel.map(t => series(k, t).slice(from));
    const all = ss.flat().filter(fin); if (!all.length) { chartBox.querySelector('.h2h-svg').innerHTML = '<p class="data-gap">Chưa có số.</p>'; return; }
    let lo = Math.min(0, ...all), hi = Math.max(0, ...all); if (hi === lo) { hi += 1; lo -= 1; } const pad = (hi - lo) * .08; lo -= pad; hi += pad;
    const W = 720, H = 220, ml = 46, mr = 12, mt = 10, mb = 26, X = i => ml + i / (L.length - 1) * (W - ml - mr), Y = v => mt + (hi - v) / (hi - lo) * (H - mt - mb);
    const step = (() => { const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw)), m = raw / mag; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * mag; })();
    const ticks = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
    const lines = ss.map((s, j) => { let d = '', open = false; s.forEach((v, i) => { if (!fin(v)) { open = false; return; } d += (open ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); open = true; });
      return `<path d="${d}" fill="none" stroke="${COL[j]}" stroke-width="2.2" stroke-linejoin="round"/>${s.map((v, i) => fin(v) ? `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="2.6" fill="${COL[j]}"><title>${S.sel[j]} ${qL(L[i])}: ${nf(v, 1)} ${r.u}</title></circle>` : '').join('')}`; }).join('');
    chartBox.querySelector('.h2h-chart-h').textContent = `${r.t} (${r.u}) · ${r.mode === 'ttm' && !r.stockNum ? '4 quý gộp' : r.stockNum ? 'số dư cuối quý ÷ 4 quý' : 'cuối quý'} · ${qL(L[0])} → ${qL(L[L.length - 1])}`;
    chartBox.querySelector('.h2h-svg').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(r.t)} của ${S.sel.join(', ')}">
      ${ticks.map(v => `<line x1="${ml}" x2="${W - mr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${Math.abs(v) < 1e-9 ? '#9aa3bd' : '#eef0f6'}"/><text x="${ml - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" class="h2h-ax">${nf(v, step < 1 ? 1 : 0)}</text>`).join('')}
      ${L.map((p, i) => (L.length - 1 - i) % 4 === 0 ? `<text x="${X(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" class="h2h-ax">${qL(p)}</text>` : '').join('')}
      ${lines}</svg>`;
    chartBox.querySelector('.h2h-legend').innerHTML = S.sel.map((t, j) => `<span><i style="background:${COL[j]}"></i>${t}</span>`).join('');
  }
  host.prepend(card); draw();
}
const css = `.h2h-ctl{display:flex;flex-wrap:wrap;gap:8px 24px;margin:10px 0 12px}.h2h-presets,.h2h-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.h2h-ctl>div>span{font:600 11px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#64748B;margin-right:2px}
.h2h .tabbtn{font-size:12.5px;padding:5px 10px}.h2h-tk small{display:none}.h2h .tabbtn[aria-pressed=true]{background:#1D2678;color:#fff;border-color:#1D2678}
.h2h-note{margin:0 0 10px;font-size:12.5px;color:#7a5a00;background:#fff7e0;border-radius:8px;padding:8px 12px}
.h2h-tbl th i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;vertical-align:-1px}.h2h-tbl th small{display:block;font-weight:500;color:#7a8399;font-size:11px}
.h2h-tbl td small{display:block;font-weight:400;color:#7a8399;font-size:11px;line-height:1.3}.h2h-tbl td b{font-weight:700;font-size:14px}.h2h-tbl td.n,.h2h-tbl th.n{text-align:right}
.h2h-tbl tbody tr{cursor:pointer}.h2h-tbl tbody tr:hover td{background:#f6f8fe}.h2h-tbl tbody tr.on td{background:#eefaf9}.h2h-tbl tr.h2h-val{cursor:default}
.h2h-tbl td.win{background:#e7f6ee!important}.h2h-tbl td.win b{color:#1b7f4a}.h2h-na{color:#b7bccb}
.h2h-chart{margin:14px 0 4px;padding:12px 12px 8px;border:1px solid #e3e7f2;border-radius:12px}.h2h-chart-h{font:600 13px Inter,sans-serif;color:#243878;margin-bottom:6px}
.h2h-svg svg{width:100%;height:auto;display:block}.h2h-ax{font:11px Inter,sans-serif;fill:#7a8399}.h2h-legend{display:flex;gap:14px;font-size:12px;margin-top:6px}.h2h-legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
html[data-theme=dark] .h2h-tbl td.win{background:#17392a!important}html[data-theme=dark] .h2h-tbl tbody tr.on td{background:#1f3550}html[data-theme=dark] .h2h-note{background:#3a3012;color:#f1d58a}`;
const st = document.createElement('style'); st.textContent = css; document.head.append(st);
function mount() { const host = document.querySelector('#of-mt14-listed .of-body'); if (host) build(host); }
window.addEventListener('oil:frame', mount);
if (document.querySelector('#of-mt14-listed .of-body')) mount();
})();
