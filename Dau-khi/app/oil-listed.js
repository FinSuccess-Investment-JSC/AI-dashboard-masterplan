/* Dầu khí · Tài chính ngành › 02 Doanh nghiệp niêm yết (01/12/2026, người dùng chốt ba mục đích của tab Tài chính ngành):
   01 cộng gộp theo khâu / cả ngành (oil-finance.js) · 02 so sánh TỪNG DOANH NGHIỆP với nhau bằng bộ chỉ tiêu đặc trưng của ngành
   (tiền ròng, ROE, biên, tồn kho, khách trả trước…; KHÔNG có định giá) · 03 chỉ định giá (peer-valuation.js).
   Khối này thay bảng "So sánh tài chính & định giá" (financial-comparison.js, 6 mã Stock Analysis) và khối "Đối đầu" (30/11, bị lặp).
   Số từ window.OIL_FIN qua IndustryFin: TTM cho số phát sinh, cuối quý cho số dư, mẫu số bình quân đầu–cuối 4 quý cho ROE, ROCE.
   Một bảng: hàng = 12 mã xếp theo khâu, cột = chỉ tiêu; ô tốt nhất trong khâu tô xanh theo chiều của cột; trung vị 5 năm của chính mã in nhỏ.
   Bấm tên cột → chart xu hướng 5 năm của chỉ tiêu đó cho các mã đang hiện (lọc khâu để bớt đường). Không ô diễn giải. */
(() => {
'use strict';
const fin = v => typeof v === 'number' && Number.isFinite(v);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const qL = p => `Q${p.slice(-1)}/${p.slice(0, 4)}`;
const COL = ['#1D2678', '#c98a00', '#2a9fa3', '#861C52', '#3d4653', '#8997D6', '#d1495b', '#5b8c2a', '#7a5af5', '#0f766e', '#b45309', '#64748B'];
const HIST = 20;

// Cột: num/den = khoản mục cộng lại (kể cả dẫn xuất của IndustryFin); mode q | ttm; avg = mẫu số bình quân; stockNum = tử số là số dư cuối quý.
// dir: up = cao hơn tốt, down = thấp hơn tốt, null = chỉ mô tả. d = số lẻ.
const C = [
  {k: 'gm', t: 'Biên gộp', u: '%', num: ['gross'], den: ['revenue'], mode: 'ttm', scale: 100, dir: 'up'},
  {k: 'ebitdam', t: 'Biên EBITDA', u: '%', num: ['ebitda'], den: ['revenue'], mode: 'ttm', scale: 100, dir: 'up'},
  {k: 'roe', t: 'ROE', u: '%', num: ['npat_parent'], den: ['equity'], mode: 'ttm', avg: true, scale: 100, dir: 'up'},
  {k: 'roce', t: 'ROCE', u: '%', num: ['pbt', 'interest'], den: ['equity', 'debt'], mode: 'ttm', avg: true, scale: 100, dir: 'up', note: '(LNTT + lãi vay) ÷ (vốn chủ + nợ vay) bình quân'},
  {k: 'ncash', t: 'Tiền ròng', u: 'tỷ đ', num: ['net_debt'], den: null, mode: 'q', scale: -1, dir: 'up', d: 0, note: 'tiền + đầu tư ngắn hạn − nợ vay; âm = nợ ròng'},
  {k: 'nde', t: 'Tiền ròng / vốn chủ', u: '%', num: ['net_debt'], den: ['equity'], mode: 'q', scale: -100, dir: 'up'},
  {k: 'dio', t: 'Ngày tồn kho', u: 'ngày', num: ['inventory'], den: ['cogs'], mode: 'ttm', scale: 365, dir: 'down', stockNum: true, d: 0},
  {k: 'dso', t: 'Ngày phải thu', u: 'ngày', num: ['receivables'], den: ['revenue'], mode: 'ttm', scale: 365, dir: 'down', stockNum: true, d: 0},
  {k: 'adv', t: 'Khách trả trước / DT', u: '%', num: ['adv_customers'], den: ['revenue'], mode: 'ttm', scale: 100, dir: 'up', stockNum: true, note: 'người mua trả tiền trước cuối quý ÷ doanh thu 4 quý (tiền đã nhận trên backlog)'},
  {k: 'capexda', t: 'CAPEX / khấu hao', u: 'lần', num: ['capex'], den: ['da'], mode: 'ttm', scale: 1, dir: null, note: '> 1 đang mở rộng, < 1 đang thu hoạch'},
  {k: 'fcf', t: 'FCF / DT', u: '%', num: ['fcf'], den: ['revenue'], mode: 'ttm', scale: 100, dir: 'up', note: 'CFO − CAPEX, 4 quý'},
  {k: 'div', t: 'Cổ tức tiền / LNST', u: '%', num: ['dividends'], den: ['npat'], mode: 'ttm', scale: 100, dir: 'up', note: 'cổ tức đã trả 4 quý ÷ LNST 4 quý'},
];

function build(host) {
  const D = window.OIL_FIN; if (!D || !window.IndustryFin || host.querySelector('.ol2')) return;
  const E = IndustryFin.create(D), P = D.periods, n = P.length, GL = Object.fromEntries(D.groups.map(g => [g.id, g.label])), groupOf = E.groupOf;
  const sum = (ms, t, mode, avg) => { const ss = ms.map(m => E.per(m, [t], mode, avg)[t] || []); return P.map((_, i) => { const v = ss.map(s => s[i]); return v.every(fin) ? v.reduce((a, b) => a + b, 0) : null; }); };
  const cache = {};
  const series = (c, t) => { const key = c.k + ':' + t; if (cache[key]) return cache[key];
    const a = sum(c.num, t, c.stockNum ? 'q' : c.mode, false), b = c.den ? sum(c.den, t, c.mode, c.avg) : null;
    return cache[key] = P.map((_, i) => !fin(a[i]) ? null : !c.den ? a[i] * c.scale : fin(b[i]) && b[i] ? a[i] / b[i] * c.scale : null); };
  const latest = (c, t) => { const s = series(c, t); for (let i = n - 1; i >= n - 2 && i >= 0; i--) if (fin(s[i])) return s[i]; return null; };
  const median = (c, t) => E.quantile(series(c, t).slice(-HIST), .5);
  const colorOf = Object.fromEntries(E.tickers.map((t, i) => [t, COL[i % COL.length]]));

  const card = el('div', 'card of-wide ol2'); card.dataset.blockId = 'dau-khi-listed-compare'; card.dataset.updateKind = 'derived'; card.dataset.cadence = 'quarterly';
  card.innerHTML = `<div class="chart-title">So sánh 12 doanh nghiệp theo chỉ tiêu đặc trưng ngành</div>
    <div class="chart-sub">Số 4 quý đến ${qL(P[n - 1])}, số dư cuối quý · trung vị ${HIST / 4} năm của chính mã in nhỏ · ô tốt nhất trong khâu tô xanh theo chiều của cột · bấm tên cột để xem xu hướng. Định giá ở sub-tab 03.</div>
    <div class="ol2-ctl"><span>Khâu</span></div>
    <div class="tbl-wrap"><table class="compare-table ol2-tbl"><thead></thead><tbody></tbody></table></div>
    <div class="ol2-chart" hidden><div class="ol2-chart-h"></div><div class="ol2-svg"></div><div class="ol2-legend"></div></div>
    <div class="pw-src">Nguồn: <a href="${esc(D.url || 'https://api-finfo.vndirect.com.vn/v4/financial_statements')}" target="_blank" rel="noopener">BCTC hợp nhất quý (VNDirect finfo)</a>, cùng bộ số với sub-tab 01 (dựng ${esc((D.built_at || '').slice(0, 10))}). ROE, ROCE dùng mẫu số bình quân đầu–cuối 4 quý; chưa loại giao dịch mẹ – con (GAS – CNG, PVT – PVP, PLX – PLC). Ô trống: thiếu số kỳ đó.</div>`;
  const ctl = card.querySelector('.ol2-ctl'), thead = card.querySelector('thead'), tbody = card.querySelector('tbody'), chartBox = card.querySelector('.ol2-chart');
  const S = {g: 'all', col: null};
  [['all', 'Tất cả'], ...D.groups.map(g => [g.id, g.label])].forEach(([k, t]) => { const b = el('button', 'tabbtn', t); b.type = 'button'; b.dataset.g = k; b.addEventListener('click', () => { S.g = k; draw(); }); ctl.append(b); });
  const visible = () => E.tickers.filter(t => S.g === 'all' || groupOf[t] === S.g);

  function draw() {
    ctl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.g === S.g)));
    thead.innerHTML = `<tr><th>Mã</th>${C.map(c => `<th class="n${S.col === c.k ? ' on' : ''}"><button type="button" data-k="${c.k}" title="${esc(c.note || '')}">${esc(c.t)}<small>${esc(c.u)}</small></button></th>`).join('')}</tr>`;
    thead.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { S.col = S.col === b.dataset.k ? null : b.dataset.k; draw(); }));
    const gs = D.groups.filter(g => S.g === 'all' || g.id === S.g);
    tbody.innerHTML = gs.map(g => { const ts = E.tickers.filter(t => groupOf[t] === g.id);
      const best = Object.fromEntries(C.map(c => { if (!c.dir) return [c.k, null]; const v = ts.map(t => [latest(c, t), t]).filter(x => fin(x[0])); if (v.length < 2) return [c.k, null];
        return [c.k, v.reduce((a, b) => (c.dir === 'up' ? b[0] > a[0] : b[0] < a[0]) ? b : a)[1]]; }));
      return `<tr class="ol2-g"><td colspan="${C.length + 1}"><i style="background:${g.color}"></i>${esc(g.label)}<small>${ts.join(' · ')}</small></td></tr>` + ts.map(t => {
        const c0 = D.companies.find(x => x.ticker === t);
        return `<tr data-t="${t}"><td><b>${t}</b><small title="${esc(c0?.note || '')}">${esc((c0?.note || '').split(':')[0])}</small></td>${C.map(c => { const v = latest(c, t), m = median(c, t), d = c.d ?? 1;
          return `<td class="n${best[c.k] === t ? ' win' : ''}${S.col === c.k ? ' on' : ''}">${fin(v) ? `<b>${nf(v, d)}</b><small>${fin(m) ? nf(m, d) : ''}</small>` : '<span class="ol2-na">—</span>'}</td>`; }).join('')}</tr>`; }).join(''); }).join('');
    chart();
  }
  function chart() {
    const c = C.find(x => x.k === S.col); if (!c) { chartBox.hidden = true; return; }
    chartBox.hidden = false; const ts = visible(), from = Math.max(0, n - HIST), L = P.slice(from), ss = ts.map(t => series(c, t).slice(from));
    const all = ss.flat().filter(fin); if (!all.length) { chartBox.querySelector('.ol2-svg').innerHTML = '<p class="data-gap">Chưa có số.</p>'; return; }
    let lo = Math.min(0, ...all), hi = Math.max(0, ...all); if (hi === lo) { hi += 1; lo -= 1; } const pad = (hi - lo) * .08; lo -= pad; hi += pad;
    const W = 720, H = 230, ml = 52, mr = 30, mt = 10, mb = 26, X = i => ml + i / (L.length - 1) * (W - ml - mr), Y = v => mt + (hi - v) / (hi - lo) * (H - mt - mb);
    const step = (() => { const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw)), m = raw / mag; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * mag; })();
    const ticks = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
    const lines = ss.map((s, j) => { let d = '', open = false; s.forEach((v, i) => { if (!fin(v)) { open = false; return; } d += (open ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); open = true; });
      return `<path d="${d}" fill="none" stroke="${colorOf[ts[j]]}" stroke-width="2" stroke-linejoin="round"/>${s.map((v, i) => fin(v) ? `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="2.4" fill="${colorOf[ts[j]]}"><title>${ts[j]} ${qL(L[i])}: ${nf(v, c.d ?? 1)} ${c.u}</title></circle>` : '').join('')}`; }).join('');
    chartBox.querySelector('.ol2-chart-h').textContent = `${c.t} (${c.u}) · ${S.g === 'all' ? '12 mã' : GL[S.g]} · ${qL(L[0])} → ${qL(L[L.length - 1])}${S.g === 'all' ? ' · lọc một khâu để bớt đường' : ''}`;
    chartBox.querySelector('.ol2-svg').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.t)}">
      ${ticks.map(v => `<line x1="${ml}" x2="${W - mr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${Math.abs(v) < 1e-9 ? '#9aa3bd' : '#eef0f6'}"/><text x="${ml - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" class="ol2-ax">${nf(Math.abs(v) < 1e-9 ? 0 : v, step < 1 ? 1 : 0)}</text>`).join('')}
      ${L.map((p, i) => (L.length - 1 - i) % 4 === 0 ? `<text x="${X(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" class="ol2-ax">${qL(p)}</text>` : '').join('')}
      ${lines}</svg>`;
    chartBox.querySelector('.ol2-legend').innerHTML = ts.map(t => `<span><i style="background:${colorOf[t]}"></i>${t}</span>`).join('');
  }
  host.prepend(card); draw();
  // Bảng "Số vận hành" (OIL_MANUAL) do peer-valuation.js dựng trong sub-tab 03: số vận hành thuộc so sánh doanh nghiệp, không thuộc định giá → dời sang đây.
  const grab = () => { const m = document.querySelector('#of-mt14-valuation .pv-manual, .pv-manual'); if (m && !card.contains(m) && !host.contains(m)) { m.classList.add('of-wide'); card.after(m); } };
  grab(); new MutationObserver(grab).observe(document.body, {childList: true, subtree: true});
}
const css = `.ol2-ctl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:10px 0 12px}.ol2-ctl>span{font:600 11px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#64748B;margin-right:4px}
.ol2 .tabbtn{font-size:12.5px;padding:5px 10px}.ol2 .tabbtn[aria-pressed=true]{background:#1D2678;color:#fff;border-color:#1D2678}
.ol2-tbl th{vertical-align:bottom}.ol2-tbl th button{all:unset;cursor:pointer;font:600 12px Inter,sans-serif;color:#243878;text-align:right;display:block;width:100%}.ol2-tbl th button small{display:block;font-weight:500;color:#7a8399;font-size:11px}
.ol2-tbl th.on button{color:#0f766e;text-decoration:underline}.ol2-tbl td.on{background:#f3fbfa}.ol2-tbl td.n,.ol2-tbl th.n{text-align:right;white-space:nowrap}
.ol2-tbl td small{display:block;font-weight:400;color:#7a8399;font-size:11px;line-height:1.3}.ol2-tbl td b{font-weight:700;font-size:13.5px}
.ol2-tbl tr.ol2-g td{background:#f6f8fe;font-weight:700;color:#1D2678;padding:8px 10px;text-align:left}.ol2-tbl tr.ol2-g i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:8px;vertical-align:-1px}.ol2-tbl tr.ol2-g small{display:inline;margin-left:10px;font-weight:500;color:#7a8399}
.ol2-tbl td.win{background:#e7f6ee!important}.ol2-tbl td.win b{color:#1b7f4a}.ol2-na{color:#b7bccb}
.ol2-chart{margin:14px 0 4px;padding:12px 12px 8px;border:1px solid #e3e7f2;border-radius:12px}.ol2-chart-h{font:600 13px Inter,sans-serif;color:#243878;margin-bottom:6px}
.ol2-svg svg{width:100%;height:auto;display:block}.ol2-ax{font:11px Inter,sans-serif;fill:#7a8399}.ol2-legend{display:flex;flex-wrap:wrap;gap:12px;font-size:12px;margin-top:6px}.ol2-legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
html[data-theme=dark] .ol2-tbl td.win{background:#17392a!important}html[data-theme=dark] .ol2-tbl tr.ol2-g td{background:#1f2a4d;color:#dfe6f7}html[data-theme=dark] .ol2-tbl td.on{background:#15333a}`;
const st = document.createElement('style'); st.textContent = css; document.head.append(st);
function mount() { const host = document.querySelector('#of-mt14-listed .of-body'); if (host) build(host); }
window.addEventListener('oil:frame', mount);
if (document.querySelector('#of-mt14-listed .of-body')) mount();
})();
